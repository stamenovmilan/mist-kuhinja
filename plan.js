// Plan ravne kuhinje po dužini zida: raspored elemenata (isti format kao elementi iz SketchUp dodatka).
// Kasnije ga AI pravi iz slika (položaj vode, struje, prozora); ovo su pravila za raspored.

import { sudoperaPo, koritaSudopere, bojaSudopere, materijalSudopere } from "./sudopere.js";
import { oznaciFriz } from "./grupe.js";
import { parUgla } from "./ugaol.js";
import { spoji, najblize } from "./merenje.js";
import { klizacFioke } from "./obracun.js";
import { oznaciHvat, povisenje, HOD_PUSH, imaHod } from "./hvat.js";
export const STANDARD = {
    donjiVisina: 76.2, donjiDubina: 56, nogice: 10, radnaDebljina: 3.8,
    gornjiVisina: 72, gornjiDubina: 30, razmak: 60,         // gornji: dubina korpusa 300 mm + front          // razmak radna ploča → gornji elementi
    radnaSirina: 60,                                        // radna ploča: uvek 600 mm (osim ako se u projektu ne upiše drugačije), godovi duž zida
    visokarDubina: 56
};
// Ergonomske mere (podrazumevane; korisnik ih menja u projektu): radna visina 850 mm (ako postoje pločice – prema donjoj ivici pločica),
// razmak radna ploča → gornji 500–650 mm (600), gornji elementi 720 ili 900 mm visine i 300 mm dubine (+ front), prolaz između redova ≥ 1300 mm.
export let MONTAZA_GORE = 1;     // cm (osnovno pravilo 19.12.: 10 mm svuda): razmak od plafona do vrha gornjih elemenata i visokih ormara (za montažu)
export const ERGONOMIJA = { radnaVisina: 85, razmak: 60, gornjiVisina: 72, gornjiDubina: 30, prolaz: 130 };
const ogranici = (v, a, b, d) => { v = Number(v); return isFinite(v) && v > 0 ? Math.min(b, Math.max(a, v)) : d; };
// Boksevi su odmaknuti 50 mm od zida; upisana dubina se meri od zida, pa je korpus 50 mm plići (osnovno pravilo 19.12.)
export let BOKS_OD_ZIDA = 5;
export const BOKS_H_MIN = 15;
// Visina bokseva: 1/3 prostora (300–500 mm), osim kad je prozor u toj zoni – tada donja strana SVIH bokseva dolazi 20 mm + maska 18 mm iznad prozora.
// slob = prostor za viseće + bokseve (bez maske), topovi = gornje ivice prozora iznad kojih ide boks; može i van 300–500 mm (aplikacija upozorava)
export function predlogBoksa(slob, vrhMax, topovi = []) {
    const r = v => Math.round(v * 10) / 10, pod = Math.min(50, Math.max(30, slob / 3)), top = Math.max(0, ...topovi);
    if (!top) return r(pod);
    const mesta = vrhMax - top - PROZOR_GORE - 1.8;                              // najviši boks koji staje iznad prozora
    if (mesta < BOKS_H_MIN || slob - mesta < 30) return r(pod);                  // nema mesta za boks, ili je prozor prenizak: iznad njega ide korpus pa boks
    return r(pod > mesta || mesta - pod < 17.7 ? mesta : pod);                   // previsok boks se smanji; ako između ne staje korpus, boks se spušta do prozora
}
// boks kad je izabrana visina visećih (28.12.): ostatak od pločica do plafona; ako je prozor na putu, boks se zadrži iznad njega
export function boksUzViseci(slob, vrhMax, topovi, viseci) {
    const top = Math.max(0, ...topovi), mesta = vrhMax - top - PROZOR_GORE - 1.8; let b = slob - viseci;
    if (top && mesta >= BOKS_H_MIN && slob - mesta >= 30 && (b > mesta || mesta - b < 17.7)) b = mesta;
    return Math.round(Math.min(Math.max(BOKS_H_MIN, slob - 30), Math.max(BOKS_H_MIN, b)) * 10) / 10;
}
// Najviši boks koji staje iznad svih vrata i prozora (korisnik 1.1.2027.: kad se promeni zazor iznad otvora, svi boksevi zajedno menjaju visinu i ostaju u istoj liniji; prostor ispod njih dobijaju viseći).
// Uz standardni zazor boks se zbog vrata ne spušta ispod 300 mm (preporučena mera), a uz promenjen zazor sme do najmanje mere.
export function najvisiBoks(o, vrhMax, dno) {
    const r = v => Math.round(v * 10) / 10, uz = (l, zid, x) => { for (const [k, v] of Object.entries(l || {})) { const [z, a] = k.replace(/^[VP](?=.*:)/, "").split(":"); if (z === zid && Math.abs(Number(a) - x) <= 4) return v; } return null; }; let max = Infinity;
    const dodaj = (top, zazor, std) => { const b = r(vrhMax - MASKA_BOKSA - top - zazor); if (b >= (Math.abs(zazor - std) > 0.05 ? BOKS_H_MIN : 30) && r(top + zazor - dno) >= 30) max = Math.min(max, b); };
    const tipovi = pre => Object.fromEntries(Object.entries(o.iznadOtvora || {}).filter(([k]) => k.startsWith(pre)));
    for (const s of o.stubovi || []) { if (!s || s.vrsta !== "vrata" || !(s.sirina >= 28) || !boksNaZidu(o, s.zid || "A")) continue; const zid = s.zid || "A", x = s.x - STUB_RAZMAK, tip = uz(tipovi("V"), zid, x);
        if (tip === "viseci" || !(uz(o.iznadVrataM, zid, x) ?? vrataPodrazumevano(o))) continue; dodaj((Number(s.visina) || 205) + (Number(s.odPoda) || 0), Number(uz(o.razmakVrata, zid, x)) || RAZMAK_VRATA, 2); }
    if (Math.abs(PROZOR_GORE - 2) > 0.05) for (const p of o.prozori || []) { if (!p || !(p.sirina > 0) || !boksNaZidu(o, p.zid)) continue; const tip = uz(tipovi("P"), p.zid, p.x), ima = uz(o.iznadProzoraM, p.zid, p.x);
        if (tip ? tip === "boks" : ima ?? boksPrekoProzora(o)) dodaj((Number(p.parapet) || 90) + (Number(p.visina) || 140), PROZOR_GORE, 2); }
    return max;
}
// Niše uređaja (🔌 Uređaji, 21.12.): mere u mm (š × v × d), u = uređaj je u kuhinji. Standard se menja u Uređajima (Sačuvaj kao standard).
export const NISE_STD = [["rerna", "Rerna", 560, 595, 550, "stub"], ["kompaktna", "Kompaktna / parna rerna", 560, 455, 550, "stub"], ["mikro", "Mikrotalasna", 560, 380, 350, "stub"], ["kafa", "Aparat za kafu", 560, 455, 550, "stub"], ["grejna", "Grejna fioka", 560, 140, 550, "stub"],
    ["frizider", "Frižider ugradni", 560, 1780, 550, "visoki"], ["zamrzivac", "Zamrzivač ugradni", 600, 820, 550, "pult"], ["vinska", "Vinska vitrina", 600, 820, 550, "pult"], ["masina", "Mašina za sudove", 600, 820, 550, "pult"], ["ves", "Mašina za veš ugradna", 600, 820, 580, "pult"],
    ["ploca", "Ploča – otvor u radnoj ploči", 560, null, 490, "otvor"], ["sudopera", "Sudopera – otvor u radnoj ploči", 780, null, 480, "otvor"], ["aspirator", "Aspirator – otvor u korpusu", 520, null, 270, "otvor"],
    ["frizSam", "Samostojeći frižider", 600, 1860, 650, "samo"], ["sporet", "Samostojeći šporet", 600, 850, 600, "samo"]];
let NISE = {};
export const niseTek = () => NISE;
export const nisaCm = (k, osa, pod) => { const v = Number(NISE[k] && NISE[k][osa]); return v > 0 ? Math.round(v) / 10 : pod; };   // mera niše u cm (ili podrazumevana)
const STUB_NISE = [["grejna", "grejna fioka"], ["rerna", "rerna"], ["kompaktna", "kompaktna rerna"], ["kafa", "aparat za kafu"], ["mikro", "mikrotalasna"]];   // redosled niša u stubu odozdo
export const dodatneNiseStuba = () => ["kompaktna", "kafa", "grejna"].filter(k => NISE[k] && NISE[k].u);
export function postaviMere(o = {}) {
    NOVA = o.sirenje !== false; V3 = o.sirenje == null || o.sirenje >= 3; V4 = o.sirenje == null || o.sirenje >= 4; V5 = o.sirenje == null || o.sirenje >= 5; V7 = o.sirenje == null || o.sirenje >= 7; V8 = o.sirenje == null || o.sirenje >= 8; V9 = o.sirenje == null || o.sirenje >= 9; GRANICE.fiokar = V4 ? [30, 60] : [40, 60]; UGAO_PLOCA_SIR = V4 ? 5 : 10; [BOKS_MAX, GORNJI_MAX, GORNJI_DELI_PREKO] = NOVA ? [80, 80, 80] : [120, 120, 100];   // viseći i boks 300–800 (korisnik 27.12.); ranije složene kuhinje po starom
    [RAZMAK_UGLA, SLEPI_IZLAZ] = typeof o.ugaoMaska === "number" ? [o.ugaoMaska, o.ugaoMaska] : UGAO_STD;
    NISE = o.nise || {}; OMILJENE = (Array.isArray(o.omiljeneSirine) ? o.omiljeneSirine : []).map(Number).filter(w => w >= 30 && w <= 80).sort((a, b) => b - a);
    STANDARD.zavrsnaMaska = ["cela", "donji"].includes(o.zavrsnaMaska) ? o.zavrsnaMaska : "obe";   // završna maska na kraju kuhinje (izbor korisnika 21.12.): obe (donja + viseća) / cela (od poda do vrha) / donji (samo donja)
    STANDARD.povisenje = povisenje(o);                                          // gola: lajsna prelazi preko mašine i rerne → korpusi viši za visinu lajsne
    STANDARD.nogice = Number(o.cokla) > 0 ? Number(o.cokla) : 10;                // visina cokle (izbor korisnika 28.12.): radna ploča ostaje na svojoj visini, menja se visina korpusa
    const radna = ogranici(o.radnaVisina, 80, 100, ERGONOMIJA.radnaVisina) + STANDARD.povisenje;     // standard 850 mm; prema pločicama 800–1000 mm
    STANDARD.donjiVisina = Math.round((radna - STANDARD.nogice - STANDARD.radnaDebljina) * 10) / 10;   // korpus = radna visina − sokla − ploča
    STANDARD.razmak = ogranici(o.razmak, 30, 100, ERGONOMIJA.razmak);         // standard 600 mm = visina pločica (izmerene pločice: tačno, 300–1000 mm)
    STANDARD.radnaSirina = ogranici(o.radnaSirina, 58, 120, 60);              // radna ploča 600 mm, osim ako nije upisano drugačije
    // gornji elementi: vrh najviše 20 mm ispod plafona (prostor za montažu); „plafon“ = do plafona − 20 mm
    // vrh gornjih = plafon − 20 mm slobodno (montaža) − 18 mm položena deko lajsna
    const dno = STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak, vrhMax = (Number(o.visinaProstora) || 0) - MONTAZA_GORE - DEKO_LAJSNA_DEB;
    // boksevi iznad gornjih (izbor korisnika): gornji ostaju 720 mm (ili upisana visina), boks popunjava do plafona − 20 − 18 lajsna, između njih deko maska 18 mm
    const boks = !!o.boksevi && o.gornji !== false;
    let gv = (o.gornjiVisina ?? "plafon") === "plafon" ? (boks ? ERGONOMIJA.gornjiVisina : vrhMax > 0 ? vrhMax - dno : 90) : ogranici(o.gornjiVisina, 40, 130, ERGONOMIJA.gornjiVisina);
    if (boks && vrhMax > 0) { const slob = vrhMax - dno - MASKA_BOKSA, bh = Number(o.boksVisina) > 0 ? Math.min(Math.max(BOKS_H_MIN, slob - 30), Math.max(BOKS_H_MIN, Number(o.boksVisina)))
        : (tp => o.visecaUzBoks > 0 ? boksUzViseci(slob, vrhMax, tp, o.visecaUzBoks) : predlogBoksa(slob, vrhMax, tp))(boksPrekoProzora(o) ? (o.prozori || []).filter(p => p && p.sirina > 0 && boksNaZidu(o, p.zid)).map(p => (Number(p.parapet) || 90) + (Number(p.visina) || 140)) : []); gv = slob - Math.min(bh, najvisiBoks(o, vrhMax, dno)); }   // boks 1/3 prostora iznad pločica (350–500 mm), viseći ostatak
    if (vrhMax > 0) gv = Math.min(gv, vrhMax - dno);
    STANDARD.gornjiVisina = Math.round(Math.max(30, gv) * 10) / 10;
    const bv = Math.round(((vrhMax > 0 ? vrhMax : dno + STANDARD.gornjiVisina + MASKA_BOKSA + 35) - dno - STANDARD.gornjiVisina - MASKA_BOKSA) * 10) / 10;
    STANDARD.boksevi = boks && bv >= 15;
    STANDARD.boksVisina = STANDARD.boksevi ? bv : 0;
    STANDARD.boksDubina = ogranici(o.boksDubina, 30, 60, 45);
    STANDARD.boksCrevo = Math.min(ogranici(o.boksCrevo, 5, 25, 0), STANDARD.boksDubina - 20);   // boks iznad aspiratora: plići za prolaz creva iza (0 = pun boks)
    STANDARD.boksCrevoStrana = ["levo", "desno"].includes(o.boksCrevoStrana) ? o.boksCrevoStrana : "kraj";   // plići boksevi od aspiratora ka levom / desnom kraju zida (kraj = bliži kraj)
    STANDARD.zubZ = {}; for (const q of o.zubovi || []) if (q && q.dubina > 0) STANDARD.zubZ[q.zid || "A"] = Math.max(STANDARD.zubZ[q.zid || "A"] || 0, q.dubina);   // zubić u zidu: { B: 6.5 }
    STANDARD.gornjiDubina = ogranici(o.gornjiDubina, 28, 40, ERGONOMIJA.gornjiDubina);
    STANDARD.donjiDubina = ogranici(o.donjiDubina, 30, 70, 56);              // dubina donjeg reda (ceo red), standard 560 mm
    STANDARD.umanjenje = Math.min(ogranici(o.umanjenjeDubine, 0, 20, 0), STANDARD.donjiDubina - 30);   // plići donji korpusi (cm): front i radna ploča ostaju, prazan prostor je iza korpusa (izbor korisnika 24.12.)
    STANDARD.hodPush = imaHod(o);
    STANDARD.lesonitSvi = o.lesonitLedja === "svi";                        // lesonit na leđima svih donjih korpusa, i kod sudopere, rerne i instalacija
    STANDARD.dubineZidova = Object.fromEntries(Object.entries(o.dubineZidova || {}).filter(([, v]) => Number(v) >= 30 && Number(v) <= 70).map(([z, v]) => [z, Number(v)]));   // uža strana L/П: dubina radne ploče po zidu (npr. { B: 45 })
    // pločice od poda: donji red (korpusi, radna, cokla, donje maske) odmaknut od zida za debljinu pločica; gornji i visoki uz goli zid
    STANDARD.plociceIza = o.plociceOdPoda && Number(o.plociceDebljina) > 0 ? Math.round(Number(o.plociceDebljina) * 10) / 10 : 0;
    // deko maske frižidera (i frižider između njih) uvek naležu na pločice: odmaknute od zida za debljinu pločica
    STANDARD.plociceFrizider = !o.obloga && Number(o.plociceDebljina) > 0 ? Math.round(Number(o.plociceDebljina) * 10) / 10 : 0;
    // pločice po zidu (iz merenja): { A: { vrsta: "plocice" | "obloga" | "nista", debljina, odPoda } }; bez toga važi isto za sve zidove
    STANDARD.plociceZ = o.plociceZidovi || null;
    return STANDARD;
}
// viseći na zidu sa zubićem (pravilo korisnika 25.12.): osnovna dubina ide od dela koji izlazi, a na dubljem delu su za toliko dublji; front je u jednoj liniji
export const zubZida = k => (STANDARD.zubZ || {})[k] || 0;
const susedZ = (z, n) => zubZida(String.fromCharCode(z.kljuc.charCodeAt(0) + n));   // zidovi su redom A, B, C
export const zubPre = z => susedZ(z, -1), zubPosle = z => susedZ(z, 1);
// ugradna ploča iznad mašine za sudove (korisnik 29.12.): mašina ostaje, a ploča se useca u radnu iznad nje; meri se od prve vertikale (visoki, vrata sobe ili kraj reda)
// e.plocaTanka = { od: "D" | "L" | "S", r: cm }; e.plocaX = { x, w } je mesto ploče na zidu
// ploče za kuvanje se prave pliće i dublje: iznad mašine za sudove ima mesta samo za debljinu radne ploče i ono što je kuhinja viša od 850 mm (korisnik 31.12.). null: ploča nije iznad mašine
export function plitkaPloca(plan) {
    for (const z of plan.zidovi || []) for (const e of z.donjiRed || []) { const p = e.plocaX; if (!p || !(e.masina || z.donjiRed.some(q => q.masina && q.x < p.x + p.w - 1 && q.x + q.sirina > p.x + 1))) continue;
        const radna = STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina, mm = v => Math.round(v * 10), naj = mm(STANDARD.radnaDebljina + Math.max(0, radna - 85.5)), ime = (plan.opcije || {}).plocaTip === "obicna" ? "Ploča za kuvanje" : "Indukciona ploča";
        return { naj, radna: mm(radna), t: `${ime} je iznad mašine za sudove, a kuhinja je visoka ${mm(radna)} mm: ${naj < 60 ? "mora plitka ploča, koja" : "ploča"} ulazi najviše ${naj} mm${naj <= mm(STANDARD.radnaDebljina) ? " (koliko je debela radna ploča)" : ""}. Dublja bi udarila u mašinu.` }; }
    return null;
}
export const SIRINA_PLOCE = o => (o || {}).ploca === "mala" ? 30 : 58;
// sudopera (korisnik 30.12.): po.sudModel = { id, boja, okr } je izabran model, e.sudOdmak je pomeraj od sredine korpusa u cm; e.sudX = mesto i korita, korito uvek ostaje u svom korpusu
export function oznaciSudoperu(plan) {
    const q = (plan.opcije || {}).sudModel, m = sudoperaPo(q);
    for (const z of plan.zidovi) for (const e of z.donjiRed) { delete e.sudX; const od = Number(e.sudOdmak) || 0; if (!e.hasSink || e.prazno || !m && (!od || e.ugao)) continue;
        const slepo = e.ugao ? Number(e.slepoCm) || 60 : 0, lo = e.x + 1.8 + (e.ugao && e.slepoDesno === false ? slepo : 0), hi = e.x + e.sirina - 1.8 - (e.ugao && e.slepoDesno !== false ? slepo : 0), w = m ? m.w / 10 : Math.min(e.sirina - 10, 76), k = m ? koritaSudopere(q) : [[0, w]], a = k[0][0], b = k[k.length - 1][1];
        const kom = komadiRadne(z).find(([p, r]) => p < e.x + 0.5 && r > e.x + e.sirina - 0.5) || [e.x, e.x + e.sirina], sred = (lo + hi) / 2, staje = b - a <= hi - lo + 0.05; let x = sred - (a + b) / 2 + (e.ugao ? 0 : od);
        if (staje) x = Math.max(lo - a, Math.min(hi - b, x)); else x = sred - (a + b) / 2; const x1 = Math.max(kom[0], Math.min(Math.max(kom[0], kom[1] - w), x)), r = v => Math.round(v * 10) / 10;
        e.sudX = { x: r(x1), w, o: r(x1 + (a + b) / 2 - sred), ...(m ? { d: m.d / 10, k, boja: bojaSudopere(q)[2], ...(m.fi ? { fi: true } : {}), ...(m.pod ? { pod: true } : {}), ...(materijalSudopere(m) === "granit" ? { mat: true } : {}), ...(!staje || x1 + a < lo - 0.15 || x1 + b > hi + 0.15 ? { usko: true } : {}) } : {}) }; }
    return plan;
}
// gde ploča za kuvanje širine w sme da stoji: [od, do] za njenu levu ivicu; van sudopere (30 mm) i van slepog dela ugla
export function slobodnoZaPlocu(plan, z, w) {
    const van = []; for (const e of z.donjiRed) { if (e.hasSink) { const s = e.sudX || { x: e.x + e.sirina / 2 - Math.min(e.sirina - 10, 76) / 2, w: Math.min(e.sirina - 10, 76) }; van.push([s.x - 3, s.x + s.w + 3]); }
        if (e.ugaoL) van.push([e.x, e.x + e.sirina]); else if (e.ugao) { const s = Number(e.slepoCm) || 60; van.push(e.slepoDesno === false ? [e.x, e.x + s] : [e.x + e.sirina - s, e.x + e.sirina]); } }
    let l = komadiRadne(z); for (const [a, b] of van) l = l.flatMap(([p, r]) => b <= p || a >= r ? [[p, r]] : [[p, a], [b, r]]);
    return l.filter(([p, r]) => r - p >= w - 0.05).map(([p, r]) => [Math.round(p * 10) / 10, Math.round(Math.max(p, r - w) * 10) / 10]);
}
// mašina za sudove je samo 450 ili 600 mm (korisnik 30.12.); w u cm
export const sirMasineCm = w => (Number(w) || 60) < 52.5 ? 45 : 60;
const masinaS = e => !!e && !!e.masina && !e.uredjajPod;
// stari projekti (npr. mašina 440): mera ide na 450 ili 600, a razliku daje prazno mesto pored, pa najbliži korpus, da ostali korpusi i zid ostanu isti
export function uskladiMasinu(p) {
    const po = p.planOpcije || {}, r = v => Math.round(v * 10) / 10; let bilo = false;
    if (Number(po.masina) > 0 && ![45, 60].includes(Number(po.masina))) { po.masina = sirMasineCm(po.masina); bilo = true; }
    const losa = w => Number(w) > 0 && w !== 45 && w !== 60, st = (p.slaganje || {}).stavke || [];
    for (const z of (p.rucniRaspored || {}).zidovi || []) for (const e of [...z.donjiRed]) { if (!masinaS(e) || !losa(e.sirina)) continue; bilo = true;
        const red = z.donjiRed, i = red.indexOf(e), x0 = red.slice(0, i).reduce((a, q) => a + q.sirina, 0); let d = r(sirMasineCm(e.sirina) - e.sirina);
        promeniSirinu(e, sirMasineCm(e.sirina), true, true); const pom = (od, doX, v) => { for (const s of st) if (s.zid === z.kljuc && s.v !== "masina" && s.x > od && s.x < doX) s.x = r(s.x + v); };
        const prazan = q => q.prazno && (q.praznina || q.uklonjeno || q.maska) && !q.stub, obican = q => q.tip === "DONJI" && !q.prazno && !q.deko && !q.stub && !q.ugao && !q.masina && !q.rerna && !q.ploca && !q.zica, blizu = f => red.map((q, j) => [q, j]).filter(([q, j]) => f(q) && !red.slice(Math.min(i, j), Math.max(i, j)).some(w => w.stub)).sort((a, b) => Math.abs(a[1] - i) - Math.abs(b[1] - i));
        for (const [q, j] of [...blizu(prazan), ...blizu(q => obican(q) && !q.sirinaMoja), ...blizu(q => obican(q) && q.sirinaMoja)]) { if (Math.abs(d) < 0.05) break; const v = d > 0 ? Math.min(d, Math.max(0, r(q.sirina - (prazan(q) ? 0 : q.hasSink ? 60 : 30)))) : d; if (Math.abs(v) < 0.05) continue;
            const xq = red.slice(0, j).reduce((a, w) => a + w.sirina, 0); if (j > i) pom(x0 + 1, xq + 0.5, v); else pom(xq + 1, x0 + 1, -v); if (prazan(q) && q.sirina - v < 0.05) q.sirina = 0; else promeniSirinu(q, r(q.sirina - v), true, true); const s = st.find(s => s.id === q._moj); if (s && s.s) { s.s = q.sirina; if (s.el) { s.el.sirina = q.sirina; s.el.naziv = q.naziv; } } d = r(d - v); }
        z.donjiRed = red.filter(q => !(prazan(q) && q.sirina < 0.05)); }
    for (const l of [st, (p.slaganje || {}).cekaju || []]) for (const s of l) if (s.v === "masina") { if (losa(s.s)) { s.s = sirMasineCm(s.s); bilo = true; } if (s.el && losa(s.el.sirina)) promeniSirinu(s.el, sirMasineCm(s.el.sirina), true, true); }
    return bilo;
}
// ===== Pop-up šuko (korisnik 30.12.): stoji iznad korpusa koji je korisnik izabrao; e.popup = { o } je pomeraj od sredine korpusa u cm, e.popupX = { x } je mesto na zidu =====
export const POPUP_R = 5, POPUP_OD_ZIDA = 14;
// gde sredina pop-up šukoa sme da stoji iznad korpusa e: van sudopere, ploče i slepog dela; prazna lista = ne može
export function mestaPopup(plan, z, e) {
    if (!e || e.tip !== "DONJI" || e.prazno || e.deko || e.stub || e.sporet || e.masina || e.rerna) return [];
    const w = SIRINA_PLOCE(plan.opcije), van = []; for (const q of z.donjiRed) { if (q.hasSink) { const s = q.sudX || { x: q.x + q.sirina / 2 - Math.min(q.sirina - 10, 76) / 2, w: Math.min(q.sirina - 10, 76) }; van.push([s.x - 2, s.x + s.w + 2]); }
        if (q.plocaX) van.push([q.plocaX.x - 4, q.plocaX.x + q.plocaX.w + 4]); else if (q.ploca) { const a = q.plocaStrana === "levo" ? q.x + (q.plocaOdIvice || 0) : q.plocaStrana ? q.x + q.sirina - (q.plocaOdIvice || 0) - w : q.x + (q.sirina - w) / 2; van.push([a - 4, a + w + 4]); }
        if (q.ugaoL) van.push([q.x, q.x + q.sirina]); else if (q.ugao) { const s = Number(q.slepoCm) || 60; van.push(q.slepoDesno === false ? [q.x, q.x + s] : [q.x + q.sirina - s, q.x + q.sirina]); } }
    let l = [[e.x + 1.8, e.x + e.sirina - 1.8]]; for (const [a, b] of van) l = l.flatMap(([p, r]) => b <= p || a >= r ? [[p, r]] : [[p, a], [b, r]]);
    return l.filter(([p, r]) => r - p >= 2 * POPUP_R - 0.05).map(([p, r]) => [Math.round((p + POPUP_R) * 10) / 10, Math.round((r - POPUP_R) * 10) / 10]);
}
export const korpusiZaPopup = plan => plan.zidovi.flatMap((z, zi) => z.donjiRed.map((e, i) => ({ z, zi, e, i })).filter(q => mestaPopup(plan, z, q.e).length));
// vertikalni pop-up se spušta u korpus, pa smeta fiokama i žici
export const popupSmeta = (e, vrsta) => vrsta !== "horizontalni" && !!(e.drawerCount || e.zica) ? (e.zica ? "zalazi u korpus žice" : "zalazi u fioke") : null;
export function oznaciPopup(plan) {
    const da = !!(plan.opcije || {}).popupSuko; let ima = null; delete plan.popupCeka;
    for (const z of plan.zidovi) for (const e of z.donjiRed) { delete e.popupX; if (!da || ima || !e.popup) continue; const m = mestaPopup(plan, z, e); if (!m.length) continue; const s = e.x + e.sirina / 2, x = Math.round(najblizeMesto(m, s + (Number(e.popup.o) || 0)) * 10) / 10; e.popupX = { x, o: Math.round((x - s) * 10) / 10 }; ima = { z, e }; }
    if (da && !ima) plan.popupCeka = true; return plan;
}
export const mestoPopup = plan => { for (const z of plan.zidovi || []) for (const e of z.donjiRed || []) if (e.popupX) return { z, e, x: e.popupX.x }; return null; };
export const najblizeMesto = (l, x) => l.map(([a, b]) => Math.max(a, Math.min(b, x))).sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
// ploča bilo gde na radnoj ploči (korisnik 30.12.): po.plocaNa = { zid, x } je leva ivica; tada nije u svom korpusu, a kad se skine vraća se na staro mesto
export function oznaciPlocu(plan) {
    const N = (plan.opcije || {}).plocaNa, zN = N && !plan.zidovi.some(z => z.donjiRed.some(e => e.sporet)) && plan.zidovi.find(z => z.kljuc === N.zid), wN = SIRINA_PLOCE(plan.opcije), mesto = zN ? najblizeMesto(slobodnoZaPlocu(plan, zN, wN), Number(N.x) || 0) : undefined, slob = mesto !== undefined;
    for (const z of plan.zidovi) for (const e of z.donjiRed) if (slob && e.ploca) { delete e.ploca; e.plocaBila = e.naziv || true; if (e.naziv) e.naziv = e.naziv.replace(/\s*ispod ploče/i, ""); } else if (!slob && e.plocaBila) { e.ploca = true; if (e.plocaBila !== true) e.naziv = e.plocaBila; delete e.plocaBila; }
    if (slob) { const c = mesto + wN / 2, d = e => Math.max(0, e.x - c, c - e.x - e.sirina); for (const z of plan.zidovi) for (const e of z.donjiRed) delete e.plocaX;
        const e = zN.donjiRed.filter(e => e.tip === "DONJI" && !e.prazno && !e.deko).sort((a, b) => d(a) - d(b))[0]; if (e) { e.plocaX = { x: mesto, w: wN, slob: true }; return plan; } }
    for (const z of plan.zidovi) for (const e of z.donjiRed) { delete e.plocaX; const q = e.masina && e.plocaTanka; if (!q) continue;
        const w = SIRINA_PLOCE(plan.opcije), kom = komadiRadne(z).find(([a, b]) => a < e.x + 0.5 && b > e.x + e.sirina - 0.5) || [e.x, e.x + e.sirina], r = Number(q.r) >= 0 ? Number(q.r) : 5;
        const x = q.od === "D" ? kom[1] - r - w : q.od === "L" ? kom[0] + r : e.x + e.sirina / 2 - w / 2; e.plocaX = { x: Math.round(Math.max(kom[0], Math.min(kom[1] - w, x)) * 10) / 10, w }; }
    return plan;
}
// vitrina za flaše (korisnik 29.12.): visoka, plitka kao viseći i uz zid; korpus i police u dezenu donjih frontova, dva staklena vrata u crnom alu ramu (jednaka: korpus sa dvoja vrata jedna iznad drugih deli se na pola, korisnik 30.12.), LED uspravno desno
export const RAZMAK_VITRINE = 35, policeVitrine = h => Math.max(1, Math.round(h / RAZMAK_VITRINE) - 1);
export function oznaciVitrine(plan) {
    for (const z of plan.zidovi) for (const e of z.donjiRed) { if (!e.vitrina) continue;
        if (!e.visinaRucna) e.visina = visinaVisokara(plan.opcije || {}); if (!e.dubinaRucna) e.dubina = STANDARD.gornjiDubina;
        e.podela = Math.round(e.visina * 50) / 100; const n = policeVitrine(e.podela) + policeVitrine(e.visina - e.podela);   // police po korpusu; dodir dva korpusa je već dno gornjeg
        if (e.policeA == null || e.shelfCount === e.policeA) e.shelfCount = n; e.policeA = n; if (e.led) e.ledM = Math.round(e.visina - 2 * 3.6) / 100; }
    for (const z of plan.zidovi) maskeVitrine(z, plan.opcije || {});
    return plan;
}
// Korpus za aspirator (korisnik 31.12.): podnica je UVEK podignuta 140 mm od donje ivice (niša za montažu). Crevo iznad nje pokriva jedno od dva, po izboru majstora:
// „deko“ = umetak: vertikalna ploča uvučena 100 mm, ispred nje srednja vertikala i police levo i desno, šrafljeno otpozadi, 0,5 mm zazora ukrug;
// „stub“ = stub oko creva, unutra 150 × 150 mm: prednja ploča između dve bočne (šrafi se kroz bočne), a pune police imaju usek za stub (CNC).
export const ASP_NISA = 14, ASP_POLICA = 10, ASP_ZAZOR = 0.05, STUB_UNUTRA = 15, POKRIVANJE_CREVA = [["deko", "Deko polica"], ["stub", "Stub oko creva"]];
let POKRIVA_CREVO = "deko", GLODALO = 1.2;
// zazor oko stuba u polici (korisnik 31.12.): glodalo u unutrašnjem uglu useka ostavlja radijus R, a stub ima oštar ugao, pa svaka strana dobija R × (1 − 1/√2) i još 0,5 mm; najmanje 3 mm (korisnik 31.12.)
export const glodaloR = () => GLODALO / 2, ZAZOR_STUBA = 0.3, zazorStuba = () => Math.max(ZAZOR_STUBA, Math.ceil((ASP_ZAZOR + GLODALO / 2 * (1 - Math.SQRT1_2)) * 100 - 1e-6) / 100);
export const imaNisuA = e => !!e && !!e.aspirator && e.tip === "GORNJI" && !e.boks && !e.uStubu && visinaPolica(e) >= ASP_NISA + 2 * DEKO + 5;
export const policeAspiratora = e => imaNisuA(e) && visinaPolica(e) - ASP_NISA < 28 ? 0 : e.shelfCount;      // pune police (stub ili običan korpus): u niskom ih nema
function umetakA(e) {                                                      // prostor iznad podnice; null: preuzak, preplitak ili kos korpus, crevo ostaje otkriveno
    if (!imaNisuA(e) || e.kos) return null;
    const r = v => Math.round(v * 100) / 100, dub = e.dubina || STANDARD.gornjiDubina, od = ASP_NISA + DEKO + ASP_ZAZOR, h = r(e.visina - DEKO - ASP_ZAZOR - od);
    return e.sirina < 30 || dub < 25 ? null : { r, dub, od, h, n: e.policeAsp != null ? Math.min(e.policeAsp, Math.floor(h / 15)) : h >= 48 ? 2 : h >= 24 ? 1 : 0 };
}
export function dekoPolica(e) {
    const u = POKRIVA_CREVO === "deko" && umetakA(e); if (!u) return null;
    const { r, od, h, n } = u, w = r(e.sirina - 2 * DEKO - 2 * ASP_ZAZOR), sv = (h - n * DEKO) / (n + 1);
    return { od, h, w, iza: r(u.dub - ASP_POLICA - DEKO), n, pw: r((w - DEKO) / 2), x: DEKO + ASP_ZAZOR, police: Array.from({ length: n }, (_, i) => r(od + sv * (i + 1) + DEKO * i)) };   // visine od dna korpusa: donja ivica police
}
export function stubAspiratora(e) {
    const u = POKRIVA_CREVO === "stub" && umetakA(e); if (!u) return null;
    const { r, od, h, n } = u, sir = STUB_UNUTRA + 2 * DEKO, dub = STUB_UNUTRA + DEKO, x = r((e.sirina - sir) / 2);
    return { od, h, n, sir, dub, x, usek: [r(x - zazorStuba()), r(x + sir + zazorStuba()), r(dub + zazorStuba())], police: Array.from({ length: n }, (_, i) => r(donjaIvicaPolice(e.visina, n, i, DEKO, ASP_NISA))) };
}
// Vitrina ide iz dva korpusa (donji i gornji, zbog postavljanja), podeljena tamo gde se dodiruju vrata (korisnik 31.12.)
export function deloviVitrine(e) {
    if (!(e && e.vitrina && e.tip === "PLAKAR" && !e.uStubu)) return null;
    const r = v => Math.round(v * 100) / 100, h1 = e.podela || r(e.visina / 2), h2 = r(e.visina - h1), n = Math.round(e.shelfCount || 0), n1 = Math.ceil(n / 2), P = e.policePomak || [];
    const z = { ...e, uStubu: true, stubNaziv: e.naziv, odmak: 0, frontCount: 1 }, deo = (ime, tip, z0, visina, shelfCount, pom) => ({ ...z, vitrinaDeo: ime, naziv: `${e.naziv} – ${ime} korpus`, tip, z0, visina, shelfCount, policePomak: pom, ...(e.led ? { ledM: Math.round(visina - 3.6) / 100 } : {}) });
    return [deo("donji", "PLAKAR", 0, h1, n1, P.slice(0, n1)), deo("gornji", "GORNJI", h1, h2, n - n1, P.slice(n1))];
}
// Deko maske vitrine: duboke kao vitrina sa vratima. Kad je iznad susednih vrata sobe viseći, maska ide do deko lajsne ispod njega, a viseći i lajsna prelaze preko maske do vitrine
function maskeVitrine(z, o) {
    const r = v => Math.round(v * 10) / 10, red = z.donjiRed;
    red.forEach((m, i) => { if (!m.vitrinaMaska) return;
        const levo = red[i + 1] && red[i + 1].vitrina, v = levo ? red[i + 1] : red[i - 1]; if (!v || !v.vitrina) return; const druga = levo ? red[i - 1] : red[i + 1];
        m.dubina = v.dubina; m.visina = r(v.visina + DEKO_LAJSNA_DEB); delete m.doOtvora;
        if (!druga || !druga.stub || druga.prepreka !== "vrata") return;
        const x1 = m.x, x2 = r(m.x + m.sirina), l = (z.gornjiRed || []).filter(g => g.iznadVrata && !g.deko && (levo ? g.x < x1 && g.x + g.sirina > x1 - 0.3 : g.x + g.sirina > x2 && g.x < x2 + 0.3)); if (!l.length) return;
        const g = l[0], dole = r(g.zOd - (g.boks ? MASKA_BOKSA : DEKO)), d = levo ? r(x2 - g.x - g.sirina) : r(g.x - x1);
        if (g.kos || dole - STANDARD.nogice >= m.visina) return;
        m.visina = r(dole - STANDARD.nogice); m.doOtvora = true;
        if (d > 0.05) { if (g.x0 == null) g.x0 = Math.round(g.x); if (!levo) g.x = r(x1); g.sirina = r(g.sirina + d); if (g.naziv) g.naziv = g.naziv.replace(/\d+(\.\d+)?(?!.*\d)/, String(g.sirina)); if (g.led) g.ledM = Math.round(g.sirina) / 100; } });
}
// visoki korpusi stoje sa frontom u ravni deko maski, a vitrina je uz zid
export const odmakVisokog = (e, dub) => e.vitrina ? 0 : odmakDoMaske(dub);
export function dubinaVisecih(plan) {
    for (const z of plan.zidovi) { const d = zubZida(z.kljuc); for (const e of z.gornjiRed) { const pre = e.zubDub || 0, nov = d && !e.iznadFrizidera && !e.bojler && !e.bojlerMaska ? d : 0; if (pre === nov) continue; e.dubina = Math.round(((e.dubina || STANDARD.gornjiDubina) - pre + nov) * 10) / 10; if (nov) e.zubDub = nov; else delete e.zubDub; } }
    return oznaciPopup(oznaciFriz(oznaciPlocu(oznaciSudoperu(oznaciVitrine(plan)))));
}
export const vrstaPlocica = (k, o = {}) => { const q = (o.plociceZidovi || {})[k]; return q ? q.vrsta : o.obloga ? "obloga" : "plocice"; };
export const plociceIzaZida = k => { const q = (STANDARD.plociceZ || {})[k]; return q ? (q.vrsta === "plocice" && q.odPoda ? q.debljina || 0 : 0) : STANDARD.plociceIza || 0; };      // donji red uz lice pločica od poda
export const plociceFrizZida = k => { const q = (STANDARD.plociceZ || {})[k]; return q ? (q.vrsta === "plocice" ? q.debljina || 0 : 0) : STANDARD.plociceFrizider || 0; };
// zid koji se završava pre visećih (parapet): na njemu nema visećih ni bokseva
export const bezVisecih = (o, k) => { const n = (o.niski || {})[k], v = n ? Number(n.visina) : 0; return v > 0 && v < STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak + 20; };
const boksPrekoProzora = o => V9 ? o.boksIznadProzora !== "ne" && o.iznadProzora !== false : o.boksIznadProzora === "da";
export const imaIznadProzora = o => o.iznadProzora !== false;
// Izbor za jedan otvor (korisnik 30.12.): o.iznadOtvora = { "VA:300": "viseci" | "boks", "PA:60": … } (V = vrata, P = prozor); da li ga ima: iznadVrataM / iznadProzoraM, pa opšte podešavanje
const tipOtvora = (o, kl) => (o.iznadOtvora || {})[kl] || null, imaZaProzor = (o, kl) => (o.iznadProzoraM || {})[kl] ?? imaIznadProzora(o);
const boksNaZidu = (o, k) => !bezVisecih(o, k) && (o.bokseviZid && o.bokseviZid !== "svi" ? o.bokseviZid === k : !Array.isArray(o.bokseviZidovi) || !o.bokseviZidovi.length || o.bokseviZidovi.includes(k));
const SIRINE = [60, 50, 45, 40, 30];                       // standardne širine elemenata (cm)

function element(o) {
    return Object.assign({
        naziv: "", vrsta: "", tip: "DONJI", kol: 1, sirina: 60, visina: STANDARD.donjiVisina, dubina: STANDARD.donjiDubina,
        frontCount: 1, drawerCount: 0, shelfCount: 1, klizac: 500, slepiUgao: 0,
        hasSink: false, kanta: false, rerna: false, mikrotalasna: false, aspirator: false, zica: false,
        led: false, ledM: 0, amortizer: false, masina: false, x: 0
    }, o);
}

// Popunjava dužinu standardnim širinama (prednost većim), ostatak < 30 cm postaje maska.
const policeDonjih = o => o && o.policeDonji != null && Number(o.policeDonji) >= 0 ? Math.min(4, Math.round(Number(o.policeDonji))) : 1;   // 🔧 Podešavanja majstora → Police u donjim
function popuni(duzina) {
    const r = [];
    let ostatak = Math.round(duzina);
    while (ostatak >= 30) {
        const s = SIRINE.find(w => w <= ostatak && (ostatak - w === 0 || ostatak - w >= 30)) || SIRINE.find(w => w <= ostatak);
        r.push(s); ostatak -= s;
    }
    return { sirine: r, maska: ostatak };
}

// Ugaoni (slepi) elementi: deo uz ugao je fiksan i pokriven elementima drugog zida – ne broji se kao front.
export const UGAO = { donjiSirina: 100, donjiSlepo: 60, gornjiSirina: 65, gornjiSlepo: 32 };
// Spoj slepog ugla i drugog zida: 50 mm razmaka između slepog fronta i prvog korpusa drugog zida; u razmaku dve maske 50 mm
// (napred u dezenu fronta sa ABS, iza u boji korpusa). Donji red drugog zida počinje od ugla: lesonit + dubina korpusa + front + 50 mm.
export let RAZMAK_UGLA = 5, SLEPI_IZLAZ = 5, RAZMAK_BOKSA = 5; let UGAO_STD = [5, 5];
export let V4 = true;   // o.sirenje 4 (28.12.): slepi front meren od spoja sa maskom, maska 36 i 18 mm dubine 50 mm, fiokar od 300 mm; ranije složene kuhinje ostaju iste dok se ponovo ne slože
export let V3 = true;   // o.sirenje 3 (27.12. uveče): korpus iznad ugradnog frižidera je odvojen, slepi ugaoni ide do 1200 mm, korpus žice sme da bude širi od mehanizma; ranije složene kuhinje ostaju iste dok se ponovo ne slože
export let V5 = true;   // o.sirenje 5 (28.12. uveče): vrata slepog ugla šira od 400 mm su dvoja
export const vrataSlepog = w => w > 40.05 ? 2 : 1;
export let V7 = true;   // o.sirenje 7 (29.12. uveče): korpus ugradnog frižidera pozadi ima trake lesonita sa otvorima umesto celog lesonita, a gore celu ploču umesto dve rasponke; ranije složene kuhinje ostaju iste dok se ponovo ne slože
let OMILJENE = [];   // omiljene širine korpusa sa vratima (cm), iz podešavanja: slaganje ih koristi prve (korisnik 30.12.)
export let V9 = true;   // o.sirenje 9 (30.12. uveče): viseći (do plafona) ili boksevi sami idu i iznad vrata i prozora, a korisnik ih ukloni gde ne želi; ranije složene kuhinje ostaju iste dok se ponovo ne slože
export let V8 = true;   // o.sirenje 8 (30.12.): vrata i stub ostaju tačno na svom mestu, viseći ne prelaze preko vrata, uzani korpusi se spajaju; ranije složene kuhinje ostaju iste dok se ponovo ne slože
let NOVA = true;   // o.sirenje === false: kuhinja složena pre 27.12.2026. ostaje po starim pravilima (sa maskicama) dok je korisnik ponovo ne složi
// maska u uglu (korisnik 27.12.): o.ugaoMaska 1,8 = jedna uspravna ploča 100 mm sa kantom u ravni frontova, 3 ili 5 = dve maske, 0 = bez maske. Slepi front izlazi uvek isto koliko i maska.
export const ugaoPloca = () => RAZMAK_UGLA > 0.05 && RAZMAK_UGLA <= 2 ? 1 : V4 && Math.abs(RAZMAK_UGLA - 3.6) < 0.05 ? 2 : 0;   // broj spojenih ploča okrenutih kantom napred: 18 mm jedna, 36 mm dve; 50 mm je maska u ravni fronta + zadnja (0)
export const slepiDeo = e => e.slepiFront > 0 ? e.slepiFront : (e.slepoCm || 0) + SLEPI_IZLAZ;   // širina slepog fronta, od nje počinju vrata
export let UGAO_PLOCA_SIR = 10;
// Zazor do zida (pravilo korisnika 05.12.): od ukupne mere prostora oduzima se 7 mm sa svake bočne strane koja ide do zida.
// Zid koji počinje od ugla (pocetak > 0) počinje iza spoja ugla, pa zazor ima samo na kraju; ostali zidovi na oba kraja.
export let ZAZOR_ZID = 0.7; 
// pločice od poda utiču samo na dubinu (donji red uz lice pločica); dužina kuhinje = zid − 7 mm na svakom kraju do zida (pravilo korisnika 12.12.)
export const zazorZida = () => ZAZOR_ZID;                                  // luft do bočnog zida je uvek najviše 7 mm (pločice se ne oduzimaju od dužine)
// slepi ugaoni ostaje 1000 mm, a po potrebi se odmakne od ugla do 50 mm (korisnik 27.12.): e.odUgla
const odUgla = (z, levo) => { const e = (z.donjiRed || []).find(q => q.ugao && q.odUgla && (q.slepoDesno === false) === levo); return e ? e.odUgla : 0; };
export const startZida = z => z.sankL > 0 ? z.sankL : (z.pocetak || 0) > 0 ? z.pocetak : (z.frizDoZida ? 0 : zazorZida()) + (z.uzL || 0) + odUgla(z, true);   // ugradni frižider do stuba: od samog zida (izbor korisnika 21.12.)
export const krajZida = z => z.sankD > 0 ? r1(z.duzina - z.sankD) : z.duzina - ((z.krajUgla || 0) > 0 ? z.krajUgla : zazorZida() + (z.uzD || 0) + odUgla(z, false));   // kraj donjeg reda: 7 mm od zida ili pre spoja ugla (slepi korpus je na sledećem zidu)
export const korisnoZida = z => { const d = krajZida(z) - startZida(z); return z.uzL == null ? d : Math.round(d * 10) / 10; };
// Slepi korpus u uglu i (zidovi i, i+1): podrazumevano na prvom zidu; po izboru na drugom (o.slepiAB = "B", o.slepiBC = "C"). Slepi viseći uvek prati donji.
const slepiNaDrugom = (o, i) => (i === 0 ? o.slepiAB === "B" : o.slepiBC === "C");
function postaviUglove(zidovi, o) {
    zidovi.slice(0, -1).forEach((z, i) => { const s = zidovi[i + 1], drugi = slepiNaDrugom(o, i);
        z.krajUgla = drugi ? pocetakUgla(s.kljuc) : 0; z.krajGornji = drugi ? pocetakGornjegUgla(s.kljuc) : null;
        s.pocetak = drugi ? 0 : pocetakUgla(z.kljuc); s.pocetakGornji = drugi ? null : pocetakGornjegUgla(z.kljuc); });
}
// uglovi nacrta: z i s su susedni zidovi; drugi = slepi korpus je na zidu s
export const ugloviPlana = zidovi => zidovi.slice(0, -1).map((z, i) => ({ z, s: zidovi[i + 1], drugi: (z.krajUgla || 0) > 0 }));
// Radna ploča u uglu: koja ide do zida, a koja staje uz nju. Bez izbora do zida ide ona na zidu slepog korpusa; izbor korisnika 25.12.: o.radnaUgao = { AB: "A" | "B", BC: … }
export const radnaDoZida = (o, u) => { const k = (((o || {}).radnaUgao) || {})[u.z.kljuc + u.s.kljuc]; return k === u.z.kljuc || k === u.s.kljuc ? k : (u.drugi ? u.s : u.z).kljuc; };
// ugaoni (slepi) element: slepi deo prati dubinu susednog zida – uži susedni zid (npr. 450) → slepo 450, ugaoni kraći za razliku
function ugaoniEl(sused, desno, zub = 0) {                                 // zub: susedni zid izlazi iz ravni, pa je slepi deo za toliko uži
    const sl = Math.min(UGAO.donjiSlepo, radnaZida(sused)) - zub, w = Math.round((UGAO.donjiSirina - (UGAO.donjiSlepo - sl)) * 10) / 10;
    return element({ naziv: `Ugaoni element (slepi ugao) ${w}`, vrsta: "Donji ugaoni – slepi ugao", sirina: w, frontCount: 1, slepiUgao: 1, slepoCm: sl, shelfCount: 1, ugao: true, slepoDesno: !!desno });
}
// Mašina za sudove ide tik do sudopere, levo ili desno (gledano spreda)
export function postaviMasinu(red, strana) {
    const m = red.find(e => e.masina && !e.uredjajPod), s = red.find(e => e.hasSink); if (!m || !s || !["levo", "desno"].includes(strana)) return red;
    const bez = red.filter(e => e !== m), i = bez.indexOf(s); bez.splice(strana === "levo" ? i : i + 1, 0, m);
    return bez;
}
// uža strana: dubina korpusa zida = dubina radne tog zida − 40 mm (kao 600 → 560); radna ploča zida
export const korpusDubinaZida = k => { const r = (STANDARD.dubineZidova || {})[k]; return r ? Math.round((r - 4) * 10) / 10 : STANDARD.donjiDubina; };
export const radnaZida = k => (STANDARD.dubineZidova || {})[k] || STANDARD.radnaSirina || 60;
// fioke na push (HOD_PUSH): frontovi celog donjeg reda stoje u ravni prednje ivice maske; linija fronta = prednja ivica korpusa sa vratima, mereno od lesonita
export const napredPush = k => STANDARD.hodPush ? Math.max(0, Math.round((maskaDubina({ zid: k }) - DEKO - 0.3 - korpusDubinaZida(k)) * 10) / 10) : 0;
export const linijaFronta = k => Math.round((korpusDubinaZida(k) + napredPush(k)) * 10) / 10;
export const dubinaPush = k => Math.round((linijaFronta(k) - HOD_PUSH) * 10) / 10;   // korpus sa fiokama: maska 600 → 572, maska 500 → 472
export const imaFioke = e => !!e && ((e.drawerCount > 0 && !e.frontCount) || !!(e.rerna && e.tip === "DONJI"));
// koliko je donji korpus odmaknut od zida (iza lesonita) kad je red na push
export const odmakPush = (e, k) => Math.max(0, Math.round((linijaFronta(k) - (e.hod || 0) - (e.dubina || STANDARD.donjiDubina)) * 100) / 100);
function postaviHod(zidovi) {
    for (const z of zidovi) for (const e of z.donjiRed) {
        if (e.hodPre != null) { if (Math.abs(e.dubina - e.hodDub) < 0.01) e.dubina = e.hodPre; delete e.hodPre; delete e.hodDub; } delete e.hod;
        if (!STANDARD.hodPush || e.tip !== "DONJI" || e.kolona || e.prazno || e.deko || e.masina || !imaFioke(e)) continue;
        e.hod = HOD_PUSH; const naj = Math.round((dubinaPush(z.kljuc) - (e.stub ? e.stubDubina || 0 : 0)) * 10) / 10, sada = e.dubina || STANDARD.donjiDubina;
        const d = e.rerna || e.umanjen || e.dubinaRucna || e.stub ? Math.min(sada, naj) : naj;   // rerna (vazduh), plići red i ručno upisana dubina ostaju, samo se odmaknu od zida
        if (Math.abs(d - sada) > 0.01) { e.hodPre = sada; e.dubina = e.hodDub = d; }
    }
}
export const pocetakUgla = (preth) => Math.round((0.3 + linijaFronta(preth) + 1.8 + RAZMAK_UGLA + plociceIzaZida(preth)) * 10) / 10;
// Gornji slepi ugao: fiksni front 20 mm širi od slepog dela (vrata za toliko uža, šarke za slepi ugao); između njega i prvog gornjeg
// na drugom zidu deko maska 18 mm (dubina korpusa + 20, visina gornjeg + lajsna) – gornji red drugog zida počinje iza maske.
export const SLEPI_GORNJI_DODATAK = 2;
export const pocetakGornjegUgla = k => Math.round((0.3 + STANDARD.gornjiDubina + zubZida(k) + 1.8 + DEKO) * 10) / 10;

/**
 * o: { oblik: "ravna"|"L", duzina, duzina2 (L: čeoni zid), visinaProstora,
 *      sudopera: "levo"|"sredina"|"desno" (na svom zidu), sudoperaZid: "A"|"B" (L: A = levi zid, B = čeoni),
 *      masina: 0|45|60, rerna: "donji"|"visokar"|"ne", frizider: "ugradni"|"samostojeci"|"ne",
 *      visokar: bool, led: bool, gornji: bool }
 * L: ugao je na desnom kraju zida A i na levom kraju zida B; ugaoni element stoji na zidu A,
 *    a donji red zida B počinje 60 cm od ugla (gornji 32 cm).
 */
// visoki ormar: vrh u liniji sa gornjim elementima (ukupno 2000–2370 mm), ne viši od prostora
const visinaVisokara = o => Math.round(Math.min(Math.max(190, vrhKuhinje() - STANDARD.nogice), 275, (o.visinaProstora || 260) - STANDARD.nogice - MONTAZA_GORE - DEKO_LAJSNA_DEB) * 10) / 10;
// ===== Raspored po merenju (v2.1): sudopera stoji preko odvoda, ploča uz priključak, a dužina zida ostaje tačna u mm =====
// o.poMerenju = { krajevi: { A: { L, D, gL, gD } }, voda: { zid, od, do }, struja: { zid, x } } (cm od golog levog ugla)
// L / D: koliko bočne pločice (ili kos ugao) uzimaju od zida za donje elemente; gL / gD: isto za viseće (0 = pločice se završavaju ispod njih)
// 🍸 šank od zida (27.12.): red na tom zidu staje kod šanka; ako je na toj strani ugao, ostaje ceo
const krajSanka = (z, s, d) => { delete z.sankL; delete z.sankD; if (!s) return; if (s.kraj === "D" && !(z.krajUgla > 0) && s.x < d) { z.sankD = r1(d - s.x); z.visiD = 0; } if (s.kraj === "L" && !(z.pocetak > 0) && s.x > 0) { z.sankL = s.x; z.visiL = 0; } };
const krajeviSanka = (zidovi, o) => { for (const z of zidovi) if (z.sankL || z.sankD || o.sank) krajSanka(z, (o.sank || []).find(s => s.staje && s.zid === z.kljuc), z.duzina); deoZidaKuhinje(zidovi, o); };
// dokle na zidu ide kuhinja (korisnik 30.12.): o.duzinaReda = { A: { od, do } } u cm od levog ugla; strana koja ide u ugao kuhinje ostaje do ugla
export const slobodniKrajevi = (zidovi, k) => { const i = zidovi.findIndex(z => z.kljuc === k); return { L: i === 0, D: i === zidovi.length - 1 }; };
export const DEO_ZIDA_MIN = 60;
function deoZidaKuhinje(zidovi, o) {
    for (const z of zidovi) { const q = (o.duzinaReda || {})[z.kljuc]; if (!q) continue; const s = slobodniKrajevi(zidovi, z.kljuc), od = s.L ? Number(q.od) || 0 : 0, kr = s.D && q.do > 0 ? Math.min(Number(q.do), z.duzina) : z.duzina;
        if (kr - od < DEO_ZIDA_MIN) continue;
        if (od > ZAZOR_ZID) { z.sankL = r1(Math.max(z.sankL || 0, od)); z.visiL = 0; } if (z.duzina - kr > ZAZOR_ZID) { z.sankD = r1(Math.max(z.sankD || 0, z.duzina - kr)); z.visiD = 0; } }
}
const krajeviMerenja = (zidovi, o) => { const k = o.poMerenju && o.poMerenju.krajevi; for (const z of zidovi) { delete z.uzL; delete z.uzD; delete z.visiL; delete z.visiD; delete z.zubL; delete z.zubD; if (!k || !k[z.kljuc]) continue; const q = k[z.kljuc];
    Object.assign(z, { uzL: q.L || 0, uzD: q.D || 0, visiL: Math.round(((q.L || 0) - (q.gL || 0)) * 10) / 10, visiD: Math.round(((q.D || 0) - (q.gD || 0)) * 10) / 10 }); if (q.zL || q.zD) Object.assign(z, { zubL: q.zL || 0, zubD: q.zD || 0 }); } };
const r1 = v => Math.round(v * 10) / 10;
// širine za popunu tačne dužine: standardne, a ostatak dobija poslednji korpus („proširi neki od korpusa da se uklopi“, korisnik 23.12.)
function sirineZa(g) {
    if (g < 0.05) return [];
    if (g < 60) return [r1(g)];
    const { sirine } = popuni(Math.floor(g + 1e-6)), ost = r1(g - sirine.reduce((a, w) => a + w, 0));
    if (ost > 0) sirine[sirine.length - 1] = r1(sirine[sirine.length - 1] + ost);
    return sirine;
}
const standardno = g => { const s = sirineZa(g); return s.every(w => SIRINE.includes(w)); };
function rasporedPoMerenju(z, blokovi, st, o) {
    const poc = startZida(z), kraj = krajZida(z), mesta = st.length ? stubSaMestom(st, poc, kraj, z) : [];
    const deonice = [...mesta.map((s, i) => [i ? mesta[i - 1].b : poc, s.a]), [mesta.length ? mesta[mesta.length - 1].b : poc, kraj]];
    const stub = mesta.map(s => elementStuba(s, z.kljuc)), zadnja = deonice.length - 1, zbir = l => l.reduce((a, e) => a + e.sirina, 0), proba = { naziv: "", proba: true }, uska = { prazno: true, maska: true, naziv: "", sirina: 1, proba: true };
    const maske = new Map();                                                      // koliko deko maski ide u deonicu zavisi samo od toga šta je na njenim krajevima
    const saMaskama = (i, red) => { const l = [...(i ? [stub[i - 1]] : []), ...red, ...(i < zadnja ? [stub[i]] : [])]; return saDekoMaskama(l, z).filter(e => !e.stub || !stub.includes(e)); };
    const cenaBloka = (b, x) => { let c = 0; for (const e of b.els) { const a = x, d = x + e.sirina; x = d; const t = b.cilj; if (!t) continue;
        if (e.hasSink) c += 20 * (Math.max(0, a - t.od) + Math.max(0, t.do - d)) + (a > t.od + 0.05 || d < t.do - 0.05 ? 50 : 0) + 0.2 * Math.abs((a + d) / 2 - (t.od + t.do) / 2);
        else if (e.ploca) c += 1.5 * (Math.max(0, a - t.od) + Math.max(0, t.do - d)) + 0.05 * Math.abs((a + d) / 2 - (t.od + t.do) / 2); } return c; };
    // jedna deonica: fiksni levo, praznine g[0..n] oko blokova, fiksni desno
    const resi = (i, bl) => {
        const fl = i === 0 ? z.levo : [], fd = i === zadnja ? z.desno : [], [a, b] = deonice[i], len = r1(b - a), fiksno = r1(zbir(fl) + zbir(fd) + bl.reduce((s, q) => s + zbir(q.els), 0)), n = bl.length + 1;
        const maska = g => { const kl = i + "|" + bl.map(q => q.kl).join() + "|" + g.map(v => v > 0 ? v < 15 ? 2 : 1 : 0).join(""); if (!maske.has(kl)) { const l = saMaskama(i, [...fl, ...g.flatMap((v, j) => [...(v > 0 ? [v < 15 ? { ...uska } : element({ ...proba })] : []), ...(bl[j] ? bl[j].els : [])]), ...fd]), prvi = bl[0] && l.indexOf(bl[0].els[0]);
            maske.set(kl, { sve: r1(zbir(l.filter(e => e.deko))), pre: bl[0] ? r1(zbir(l.slice(0, prvi).filter(e => e.deko)) + zbir(fl)) : 0 }); } return maske.get(kl); };
        const slob = r1(len - fiksno); let naj = null;
        if (n === 1 && slob < maska([0]).sve - 0.05) return { cena: 500, g: [0], bl, fl, fd, i, pretesno: true };   // slepi korpus ili frižider ne staje pored vrata/radijatora: ostalo se ipak slaže, uz upozorenje
        const S = [0]; for (let s = 30; s <= slob; s += 5) S.push(s);
        const oceni = (g, k) => {                                                  // g[k] preuzima ostatak
            const obrazac = g.slice(), zauzeto = g.reduce((s, v, j) => j === k ? s : s + v, 0); obrazac[k] = 30; let m = maska(obrazac), ost = r1(slob - m.sve - zauzeto);
            if (ost >= 0.05 && ost < 15) { obrazac[k] = 1; m = maska(obrazac); ost = r1(slob - m.sve - zauzeto); if (ost >= 15) return; }
            if (ost < 0.05) { obrazac[k] = 0; m = maska(obrazac); ost = r1(slob - m.sve - zauzeto); if (Math.abs(ost) > 0.05) return; }
            const c = g.slice(); c[k] = Math.max(0, ost); let cena = 0;
            c.forEach((v, j) => { if (v > 0 && v < 30) cena += v < 15 ? 90 : 35; else if (v > 0 && !standardno(v)) cena += 2;
                if (v < 0.05) { const L = bl[j - 1], D = bl[j]; if (L && D && (L.ploca || D.ploca)) cena += 25; else if ((L && L.ploca && !fd.length) || (D && D.ploca && !fl.length)) cena += 25; else if ((L && L.ploca) || (D && D.ploca)) cena += 40; } });
            let x = a + m.pre; bl.forEach((q, j) => { x += c[j]; cena += cenaBloka(q, x); x += zbir(q.els); });
            if (!naj || cena < naj.cena - 1e-9) naj = { cena, g: c, bl, fl, fd, i };
        };
        if (n === 1) oceni([0], 0);
        else if (n === 2) for (const s of S) { oceni([s, 0], 1); oceni([0, s], 0); }
        else for (const s of S) for (const t of S) { if (s + t > slob) break; oceni([s, t, 0], 2); oceni([0, s, t], 0); }
        return naj;
    };
    // svaki blok u svaku deonicu; dva bloka u istoj deonici u oba redosleda
    const izbori = blokovi.reduce((l, b) => l.flatMap(k => deonice.map((_, i) => [...k, i])), [[]]); let naj = null;
    for (const iz of izbori) { let cena = 0, res = [], ok = true;
        for (let i = 0; i <= zadnja && ok; i++) { const moji = blokovi.filter((_, j) => iz[j] === i), r = [moji, ...(moji.length === 2 ? [[moji[1], moji[0]]] : [])].map(q => resi(i, q)).filter(Boolean).sort((p, q) => p.cena - q.cena)[0];
            if (!r) ok = false; else { res.push(r); cena += r.cena; } }
        if (ok && (!naj || cena < naj.cena - 1e-9)) naj = { cena, res }; }
    if (!naj) return null;
    if (naj.res.some(q => q.pretesno)) z.neStaje = true;
    let imaFiokar = false;
    const korpusi = g => sirineZa(g).flatMap(w => { if (w < 15) return [{ prazno: true, maska: true, naziv: `Deko maska ${Math.round(w * 10)} mm`, sirina: w }];
        if (!imaFiokar && w >= 40 && SIRINE.includes(w)) { imaFiokar = true; return [element({ naziv: `Fiokar ${w}`, vrsta: "Fiokar", sirina: w, frontCount: 0, drawerCount: 4, shelfCount: 0 })]; }
        return [element({ naziv: `Donji element ${w}`, vrsta: w >= 60 ? "Donji dvokrilni" : "Donji jednokrilni", sirina: w, frontCount: w >= 60 ? 2 : 1, shelfCount: policeDonjih(o) })]; });
    return naj.res.flatMap((q, i) => [...saMaskama(i, bezMaskica([...q.fl, ...q.g.flatMap((v, j) => [...korpusi(v), ...(q.bl[j] ? q.bl[j].els : [])]), ...q.fd])), ...(i < zadnja ? [stub[i]] : [])]);
}
// blokovi zida (sudopera sa mašinom, ploča sa žicom) i ciljevi: odvod / priključak, ili strana koju je izabrao korisnik; ako ne staje, prvo otpada uređaj ispod ploče, pa mašina
const ispodProzora = (z, o) => { const p = (o.prozori || []).find(p => p && p.zid === z.kljuc && p.sirina > 0); return p ? { od: p.x + p.sirina / 2, do: p.x + p.sirina / 2 } : { od: z.duzina / 2, do: z.duzina / 2 }; };   // sudopera ispod prozora (korisnik 30.12.)
function redPoMerenju(z, d, st, o) {
    z.neStaje = false;
    const T = o.poMerenju, na = (zona, strana, auto) => strana === auto || !strana ? (zona && zona.zid === z.kljuc ? zona : null) : strana === "prozor" ? ispodProzora(z, o) : strana === "levo" ? { od: 0, do: 0.1 } : strana === "desno" ? { od: z.duzina - 0.1, do: z.duzina } : { od: z.duzina / 2, do: z.duzina / 2 };
    const zS = na(T.voda, o.sudopera, "odvod"), zP = na(T.struja && { ...T.struja, od: T.struja.x, do: T.struja.x }, o.plocaStrana, "struja"), strane = ["levo", "desno"].includes(o.masinaStrana) ? [o.masinaStrana] : ["levo", "desno"];
    const pokusaj = (masina, pod, sir) => {
        z.neStaje = false;
        if (d.sudopera) { d.sudopera.sirina = sir; d.sudopera.naziv = `Element sudopere ${sir}`; }
        const P = d.ploca ? [{ kl: "P", ploca: true, cilj: zP, els: d.zica ? (o.zicaStrana === "desno" ? [d.ploca, d.zica] : [d.zica, d.ploca]) : [d.ploca] }] : [];
        if (!d.sudopera) return rasporedPoMerenju(z, P, st, o);
        let naj = null;                                                             // mašina uz sudoperu: izabrana strana, ili ona sa koje sudopera bolje stoji preko odvoda
        for (const s of masina ? strane : ["desno"]) { const desno = [d.sudopera, ...(masina ? [masina] : []), ...pod], red = rasporedPoMerenju(z, [{ kl: "S" + s, cilj: zS, els: s === "levo" ? desno.slice().reverse() : desno }, ...P], st, o); if (!red) continue;
            let x = startZida(z), a = 0; for (const e of red) { if (e === d.sudopera) a = x; x += e.sirina; } const m = zS ? Math.max(0, a - zS.od) + Math.max(0, zS.do - a - sir) + 0.01 * Math.abs(a + sir / 2 - (zS.od + zS.do) / 2) : 0; if (!naj || m < naj.m - 1e-9) naj = { m, red }; }
        return naj && naj.red;
    };
    const siri = zS ? Math.min(NOVA ? 100 : 120, Math.max(80, Math.ceil((zS.do - zS.od + 4) / 5) * 5)) : 80;
    for (const [m, pod, sir] of [[d.masina, d.pod, siri], [d.masina, [], siri], [d.masina, [], 60], [null, [], siri], [null, [], 60]]) { let red = pokusaj(m, pod, sir); if (red) {
        const van = r => { if (!zS || !r || o.sudopera !== "odvod") return 0; let x = startZida(z), a = 0; for (const e of r) { if (e === d.sudopera) a = x; x += e.sirina; } return Math.max(0, a - zS.od, zS.do - a - d.sudopera.sirina); };
        if (d.sudopera && van(red) > 0.05) { let nasao = 0; for (let w = sir + 5; w <= Math.min(NOVA ? 100 : 120, sir + 30) && !nasao; w += 5) if (van(pokusaj(m, pod, w)) <= 0.05 && pokusaj(m, pod, w)) nasao = w; red = pokusaj(m, pod, nasao || sir); }   // malo širi korpus sudopere ako tako pokriva odvod
        z.bezMasine = !!(d.masina && d.sudopera && !m); return red; } }
    return null;
}
// posle rasporeda: koliko su sudopera i ploča daleko od priključaka (odluka 23.12.: dozvoljeno, uz poruku i napomenu za montažu)
export function porukePoMerenju(plan) {
    const T = plan.opcije && plan.opcije.poMerenju, out = []; if (!T) return out;
    const mm = v => Math.round(v * 10) + " mm", naziv = k => (plan.zidovi.find(z => z.kljuc === k) || {}).naziv || "zid " + k;
    const proveri = (zona, uslov, sta, prikljucak) => { if (!zona) return; const svi = plan.zidovi.flatMap(z => z.donjiRed.filter(uslov).map(e => [z, e])); if (!svi.length) return;
        const isti = svi.filter(([z]) => z.kljuc === zona.zid); if (!isti.length) { out.push(`${sta}: ${naziv(svi[0][0].kljuc)}, a ${prikljucak}: ${naziv(zona.zid)}. Priključak mora da se produži.`); return; }
        const van = Math.min(...isti.map(([, e]) => Math.max(0, e.x - zona.od, zona.do - e.x - e.sirina))); if (van > 0.05) out.push(`${sta} ne pokriva ${prikljucak} – nedostaje ${mm(van)}. Priključak mora da se pomeri ili produži.`); };
    proveri(T.voda, e => e.hasSink, "Sudopera", "odvod");
    proveri(T.struja && { zid: T.struja.zid, od: T.struja.x, do: T.struja.x }, e => e.ploca, "Ploča za kuvanje", "priključak za ploču");
    for (const z of plan.zidovi) { if (z.bezMasine) out.push(`${z.naziv}: za mašinu za sudove nema mesta pored sudopere.`); if (z.neStaje) { const pr = [...new Set((plan.opcije.stubovi || []).filter(s => (s.zid || "A") === z.kljuc).map(s => s.vrsta || "stub"))]; out.push(`${z.naziv}: nema mesta za sve elemente${pr.length ? ` (na zidu: ${pr.join(", ")})` : ""}. Izaberite drugi zid za slepi korpus, frižider ili ploču.`); continue; } const visak = z.donjiRed.reduce((a, e) => Math.max(a, (e.x || 0) + e.sirina), 0) - krajZida(z); if (visak > 0.1) out.push(`${z.naziv}: elementi su ${mm(visak)} duži od slobodnog zida.`); }
    return out;
}
// viseći uz bočni zid čije se pločice završavaju ispod njih: ide preko pločica do 7 mm od golog zida (korisnik 23.12.: „viseći naleže na pločice“)
function visecDoZida(z) {
    if (STANDARD.zavrsnaMaska === "cela") return;
    const obican = g => g && !g.ugao && !g.iznadFrizidera, prvi = z.donjiRed.find(e => !e.deko), posl = [...z.donjiRed].reverse().find(e => !e.deko);
    if (z.visiL > 0 && !(z.pocetak > 0) && prvi) { const g = z.gornjiRed.find(q => !q.deko && Math.abs(q.x - prvi.x) < 0.05); if (obican(g)) { const s = z.visiL; g.x = r1(g.x - s); promeniSirinu(g, g.sirina + s, true, true); g.siriL = s; } }
    if (z.visiD > 0 && !(z.krajUgla > 0) && posl) { const g = z.gornjiRed.find(q => !q.deko && Math.abs(q.x + q.sirina - posl.x - posl.sirina) < 0.05); if (obican(g)) { const s = z.visiD; promeniSirinu(g, g.sirina + s, true, true); g.siriD = s; } }
}
export function napraviPlan(o) {
    const U = o.oblik === "U", L = o.oblik === "L" || U;          // П kuhinja: levi zid A, čeoni B, desni C (dva ugla)
    postaviMere(o);
    // visoki ormar: vrh u liniji sa gornjim elementima (ukupno 2000–2370 mm), ne viši od prostora
    const vVis = visinaVisokara(o);
    const du = v => o.poMerenju ? Math.round(v * 10) / 10 : Math.round(v);   // iz merenja: tačno u mm
    const zidA = { kljuc: "A", naziv: L ? "Levi zid" : "Zid", duzina: Math.max(o.poMerenju ? 60 : 120, du(o.duzina || 300)), levo: [], desno: [], obavezni: [] };
    const zidB = L ? { kljuc: "B", naziv: "Čeoni zid", duzina: Math.max(U ? 180 : 90, du(o.duzina2 || 240)), levo: [], desno: [], obavezni: [] } : null;
    const zidC = U ? { kljuc: "C", naziv: "Desni zid", duzina: Math.max(90, du(o.duzina3 || 240)), levo: [], desno: [], obavezni: [] } : null;
    const zidovi = [zidA, zidB, zidC].filter(Boolean);
    krajeviMerenja(zidovi, o); postaviUglove(zidovi, o); krajeviSanka(zidovi, o); frizDoZida(zidovi, o);
    (o.naziviZidova || []).forEach((n, i) => { if (zidovi[i] && n) zidovi[i].naziv = n; });      // izabrani zidovi (npr. čeoni + desni)

    // Visoki elementi i frižider na slobodne krajeve (kod L: levo na zidu A, desno na zidu B)
    const kraj = U ? zidC : L ? zidB : zidA, zidK = k => zidovi.find(z => z.kljuc === k);
    const naKraj = (zk, strana, podStrana, el, podZid) => { const z = (zk && zidK(zk)) || podZid, s = strana || podStrana; if (s === "levo") z.levo.unshift(el); else z.desno.push(el); };   // izabran zid i kraj zida (iz mera)
    if (o.frizider === "ugradni") naKraj(o.frizZid, o.frizKraj, "desno", element({ naziv: `Visokar za frižider ${sirinaFrizVisokara()}`, vrsta: "Visokar za ugradni frižider", tip: "PLAKAR", sirina: sirinaFrizVisokara(), nisaFrizV: nisaCm("frizider", "v", 178), visina: vVis, frontCount: o.frizVrata === 1 ? 1 : 2, vrataPoVisini: true, shelfCount: 1, ...(V3 ? { frizOdvojen: true } : {}), ...(V7 ? { ledjaVrsta: "trake", frizVrh: true } : {}) }), kraj);   // do linije gornjih, iznad je deko lajsna
    else if (o.frizider === "samostojeci") naKraj(o.frizZid, o.frizKraj, "desno", mestoZaFrizider(o), kraj);
    // Stub (od poda do plafona): ugradna rerna u stubu i/ili ugradna mikrotalasna; ostava (visokar) može pored njega
    const rernaUStubu = o.rerna === "stub" || o.rerna === "visokar", mikroUStubu = o.mikrotalasna === "ugradna" || (o.rerna === "visokar" && o.mikrotalasna == null);
    if (rernaUStubu || mikroUStubu || dodatneNiseStuba().length) naKraj(o.stubZid, o.stubKraj === "desno" ? "desno" : "levo", "levo", stubElement(vVis, rernaUStubu, mikroUStubu, 60, o.mikroNisa > 20 && !(NISE.mikro && NISE.mikro.v) ? { stubMikroNisa: o.mikroNisa } : null), zidA);   // niša mikrotalasne iz mera (380 / 450); zid i kraj iz mera
    if (o.vf === "samostalno" && o.vfVar === "B") { const zv = zidovi.find(x => x.kljuc === (o.vfZid || "A")) || zidA; if (o.vfKraj === "desno") zv.desno.push(vfOdPoda(o)); else zv.levo.unshift(vfOdPoda(o)); }   // vertikalna fioka od dna do vrha na kraju zida
    if (o.visokar) (bezVisecih(o, "A") && zidovi.length > 1 && !bezVisecih(o, kraj.kljuc) ? kraj.desno : zidA.levo).push(element({ naziv: "Visokar 60", vrsta: "Visokar (ostava)", tip: "PLAKAR", sirina: 60, visina: vVis, frontCount: 2, shelfCount: 4 }));
    if (o.vf === "visokar") {                                         // vertikalna fioka u sklopu sa visokarom
        const W = vfSirinaIz(o), desno = o.vfStrana !== "levo", nizovi = zidovi.flatMap(z => [z.levo, z.desno]), stubE = nizovi.flat().find(e => e.kolona), frizE = nizovi.flat().find(e => e.vrataPoVisini);
        const uzStub = o.vfUz !== "friz" && stubE, vis = uzStub ? stubE : frizE;
        if (uzStub && o.vfPod !== "da") {                              // ne od poda: zajednički donji korpus stuba ispod stuba i fioke, bez maske između
            const Wf = Number(o.vfVisina) > 20 || Number(o.vfDubina) > 20 ? W : W;
            stubE.vfSklop = { W: Wf, strana: desno ? "desno" : "levo", visina: Number(o.vfVisina) > 20 ? Number(o.vfVisina) : null, dubina: Number(o.vfDubina) > 20 ? Number(o.vfDubina) : null };
            stubE.sirina = Math.round((stubE.sirina + Wf) * 10) / 10; stubE.naziv = stubE.naziv + ` + vertikalna fioka ${Math.round(Wf * 10)}`;
        } else if (vis) {                                              // od poda: sopstvene nogice, naslonjena na visokar (bez maske između), maska spolja
            const e = vfElement(o, W, vVis, STANDARD.nogice, !desno, desno, desno ? "desno" : "levo", `Vertikalna fioka ${Math.round(W * 10)} (od poda)`, vis.dubinaRucna > 20 ? vis.dubinaRucna : vis.dubina || STANDARD.visokarDubina);
            e.vfSklop = true; e.odPoda = true;
            const niz = nizovi.find(a => a.includes(vis)), i = niz.indexOf(vis);
            niz.splice(desno ? i + 1 : i, 0, e);
        }
    }
    for (const { z, s, drugi } of ugloviPlana(zidovi)) { if (drugi) s.levo.unshift(ugaoniEl(z.kljuc, false, s.zubL)); else z.desno.push(ugaoniEl(s.kljuc, true, z.zubD)); }   // slepi korpus po izabranom zidu

    // Obavezni moduli: sudopera (+ mašina) i ploča/rerna; kod L na različitim zidovima
    const zidSudopere = L && o.sudoperaZid === "B" ? zidB : U && o.sudoperaZid === "C" ? zidC : zidA;
    const zidPloce = (o.plocaZid && zidK(o.plocaZid)) || (o.poMerenju && o.poMerenju.struja && zidK(o.poMerenju.struja.zid)) || (U ? (zidSudopere === zidB ? zidA : zidB) : L ? (zidSudopere === zidA ? zidB : zidA) : zidA);   // ploča: izabran zid (mere) ili naspram sudopere
    const sudopera = element({ naziv: "Element sudopere 80", vrsta: "Element sudopere", sirina: 80, frontCount: 2, shelfCount: 0, hasSink: true });
    const samostojeca = o.masinaTip === "samostojeca";                       // samostojeća mašina: bez fronta i bez cokle, radna ploča ide preko nje
    const masina = o.masina ? element({ naziv: samostojeca ? `Samostojeća mašina za sudove ${o.masina}` : `Mašina za sudove ${o.masina}`, vrsta: samostojeca ? "Mesto za samostojeću mašinu za sudove" : "Front mašine za sudove", sirina: o.masina, frontCount: samostojeca ? 0 : 1, shelfCount: 0, masina: true, ...(samostojeca ? { samostojeca: true } : {}) }) : null;
    const ploca = o.rerna === "sporet"
        ? { prazno: true, sporet: true, ploca: true, naziv: `Mesto za samostojeći šporet ${Math.round(nisaCm("sporet", "s", 60) * 10 + 10)}`, vrsta: "Samostojeći šporet", sirina: Math.round((nisaCm("sporet", "s", 60) + 1) * 10) / 10 }   // šporet 600 mm + po 5 mm zazora sa strane = niša 610 mm, bez radne ploče; aspirator iznad
        : o.rerna === "donji"
        ? element({ naziv: "Element za rernu 60 (ploča iznad)", vrsta: "Element za ugradnu rernu", sirina: 60, dubina: DUBINA_UREDJAJA, frontCount: 0, drawerCount: 1, shelfCount: 0, rerna: true, ploca: true, nisaRerne: nisaCm("rerna", "v", NISA_RERNE) })
        : element({ naziv: "Fiokar ispod ploče 60", vrsta: "Fiokar", sirina: 60, frontCount: 0, drawerCount: 4, shelfCount: 0, ploca: true });
    const podPult = [["zamrzivac", "Ugradni zamrzivač"], ["vinska", "Vinska vitrina"], ["ves", "Ugradna mašina za veš"]].filter(([k]) => NISE[k] && NISE[k].u).map(([k, t]) => { const w = nisaCm(k, "s", 60);
        return element({ naziv: `${t} ${Math.round(w * 10)}`, vrsta: `Front – ${t.toLowerCase()}`, sirina: w, frontCount: 1, shelfCount: 0, masina: true, uredjajPod: k, uredjajNaziv: t }); });   // ugradni ispod radne ploče: samo front (kao mašina za sudove)
    zidSudopere.obavezni.push(sudopera, ...(masina ? [masina] : []), ...podPult);
    const zicaEl = o.zica ? element({ naziv: `Element za žicu ${Number(o.zicaSirina) || 30}`, vrsta: "Element za žicu", sirina: Number(o.zicaSirina) || 30, frontCount: 1, shelfCount: 0, zica: true, rucnoVrata: true }) : null;   // žičani element uvek uz rernu (izbor korisnika 21.12.)
    zidPloce.obavezni.push(ploca, ...(zicaEl ? [zicaEl] : []));

    const delovi = z => { const im = e => e && z.obavezni.includes(e) ? e : null; return { sudopera: im(sudopera), masina: im(masina), pod: podPult.filter(im), ploca: im(ploca), zica: im(zicaEl) }; };
    // ploča ne staje na zid sa priključkom, a nije ručno izabran zid: ide na prvi zid gde staje (uz poruku koliko je priključak daleko)
    if (o.poMerenju && !o.plocaZid && L && !redPoMerenju(zidPloce, delovi(zidPloce), stuboviZida(o, zidPloce), o)) {
        const nosi = [ploca, zicaEl].filter(Boolean); zidPloce.obavezni = zidPloce.obavezni.filter(e => !nosi.includes(e));
        const drugi = zidovi.filter(z => z !== zidPloce).find(z => { z.obavezni.push(...nosi); if (redPoMerenju(z, delovi(z), stuboviZida(o, z), o) && !z.bezMasine) return true; z.obavezni = z.obavezni.filter(e => !nosi.includes(e)); return false; });
        if (!drugi) zidPloce.obavezni.push(...nosi);
    }
    const sve = [];
    for (const z of zidovi) {
        const pocetak = startZida(z);                                // početak reda: iza spoja ugla ili 7 mm od zida
        const fiksno = [...z.levo, ...z.desno].reduce((a, e) => a + e.sirina, 0);
        const stuboviZ = stuboviZida(o, z);
        if (o.poMerenju) { const red = redPoMerenju(z, delovi(z), stuboviZ, o); if (red) { z.donjiRed = srediSirine(red); sve.push(...z.donjiRed); continue; } z.neStaje = true; if (z.obavezni.includes(sudopera)) { sudopera.sirina = 80; sudopera.naziv = "Element sudopere 80"; } }
        let slobodno = korisnoZida(z) - fiksno - z.obavezni.reduce((a, e) => a + e.sirina, 0) - stuboviZ.reduce((a, s) => a + s.sirina + 2 * razmakStuba(s) + 2 * DEKO, 0);
        for (const pp of podPult) if (slobodno < 0 && z.obavezni.includes(pp)) { z.obavezni.splice(z.obavezni.indexOf(pp), 1); slobodno += pp.sirina; }
        if (slobodno < 0 && masina && z.obavezni.includes(masina)) { z.obavezni.splice(z.obavezni.indexOf(masina), 1); slobodno += masina.sirina; }
        if (slobodno < 0 && z.obavezni.includes(sudopera)) { sudopera.sirina = 60; slobodno += 20; }
        const { sirine, maska } = popuni(Math.max(0, slobodno));
        const ostali = sirine.map((w, i) => i === 0 && w >= 40
            ? element({ naziv: `Fiokar ${w}`, vrsta: "Fiokar", sirina: w, frontCount: 0, drawerCount: 4, shelfCount: 0 })
            : element({ naziv: `Donji element ${w}`, vrsta: w >= 60 ? "Donji dvokrilni" : "Donji jednokrilni", sirina: w, frontCount: w >= 60 ? 2 : 1, shelfCount: policeDonjih(o) }));
        const blokS = z.obavezni.filter(e => e === sudopera || e === masina || podPult.includes(e));
        const redS = des => (o.masinaStrana === "levo" || (o.masinaStrana !== "desno" && des)) && blokS.length > 1 ? [...blokS].reverse() : blokS;   // mašina levo ili desno od sudopere (izbor); bez izbora: ka sredini zida
        const blokP = z.obavezni.includes(ploca) ? (zicaEl ? (o.zicaStrana === "desno" ? [ploca, zicaEl] : [zicaEl, ploca]) : [ploca]) : [];   // žica odmah uz rernu, na izabranoj strani
        const red = [];
        const strana = z === zidSudopere ? (o.sudopera === "prozor" ? (u => u < 0.35 ? "levo" : u > 0.65 ? "desno" : "sredina")(ispodProzora(z, o).od / z.duzina) : o.sudopera) : z === zidPloce && o.plocaStrana ? o.plocaStrana : "sredina";   // pozicija ploče na zidu (mere)
        if (blokS.length && blokP.length) {               // ravna kuhinja: sudopera i ploča na istom zidu, razdvojene
            if (strana === "desno") red.push(...ostali.splice(0, 1), ...blokP, ...ostali, ...redS(true));
            else if (strana === "sredina") { const pola = Math.ceil(ostali.length / 2); red.push(...blokP, ...ostali.splice(0, pola), ...redS(false), ...ostali); }
            else red.push(...redS(false), ...ostali.splice(0, 1), ...blokP, ...ostali);
        } else {
            const blok = blokS.length ? redS(strana === "desno") : blokP;
            if (strana === "levo") red.push(...blok, ...ostali);
            else if (strana === "desno") red.push(...ostali, ...blok);
            else { const pola = Math.floor(ostali.length / 2); red.push(...ostali.splice(0, pola), ...blok, ...ostali); }
        }
        // Bočne deko maske na slobodnim krajevima donjeg reda (po 18 mm), pa zid mora tačno da stane:
        // ostatak ide u korpus sa vratima (bez fioka) ili u korpus sudopere – svi korpusi su spojeni, bez razmaka
        if (stuboviZ.length) z.donjiRed = saStubovima([...z.levo, ...red, ...z.desno], stuboviZ, z);   // korpusi zaobilaze stub
        else {
            z.donjiRed = saDekoMaskama([...z.levo, ...red, ...z.desno], z);
            let ostalo = uskladiZid(z.donjiRed, korisnoZida(z)); while (NOVA && ostalo < 0) { const j = z.donjiRed.map(e => sirljiv(e) && !e.hasSink).lastIndexOf(true); if (j < 0) break; z.donjiRed.splice(j, 1); ostalo = uskladiZid(z.donjiRed, korisnoZida(z)); }
            { const s = z.donjiRed.find(e => e.hasSink); if (ostalo < 0 && s && s.sirina > 60) { const m = r1(Math.min(-ostalo, s.sirina - 60)); s.sirina = r1(s.sirina - m); s.naziv = `Element sudopere ${s.sirina}`; ostalo = r1(ostalo + m); } }   // red ne sme van zida: sudopera se sužava do 600 mm (28.12.)
            if (ostalo > 0) popuniSirenjem(z.donjiRed, ostalo, z.donjiRed.length);   // samo ako nema nijednog korpusa sa vratima ni sudopere
        }
        srediSirine(z.donjiRed); sve.push(...z.donjiRed);
    }
    bezFiokaraUzUgao(zidovi); if (NOVA) for (const z of zidovi) upijPrazno(z.donjiRed);
    return zavrsi(zidovi, o);
}

// Stubovi na zidu (iz mera): { zid, x (od levog kraja zida), sirina, dubina } u cm
// Ugradni frižider na levom kraju zida, a stub u zidu bliže od frižider + 7 mm + maske (izbor korisnika 21.12.): visokar ide do samog zida, bez razmaka i bez maski
// ugradni frižider po niši (izbor korisnika 21.12.): unutrašnja širina korpusa = širina niše (stranice 18 mm), npr. niša 560 → korpus 596
const sirinaFrizVisokara = () => Math.round((nisaCm("frizider", "s", 56) + 3.6) * 10) / 10;
function frizDoZida(zidovi, o) {
    const W = Math.max(60, Math.round((nisaCm("frizider", "s", 56) + 2 * DEKO) * 10) / 10);
    for (const z of zidovi) {
        z.frizDoZida = false;
        if (o.frizider !== "ugradni" || o.frizKraj !== "levo" || (o.frizZid || "A") !== z.kljuc || (z.pocetak || 0) > 0) continue;
        const s = stuboviZida(o, z).filter(x => !x.vrsta)[0];
        if (s && s.x >= W - 0.05 && s.x < W + zazorZida() + 2 * DEKO + razmakStuba(s) - 0.05) z.frizDoZida = true;
    }
}
function stuboviZida(o, z) {
    return (o.stubovi || []).filter(s => s && (s.zid || "A") === z.kljuc && s.sirina > 0 && s.x < z.duzina && s.x + s.sirina > (z.pocetak || 0))
        .map(s => { const a = Math.max(z.pocetak || 0, z.sankL || 0, s.x), b = Math.min(s.x + s.sirina, z.duzina - Math.max(z.krajUgla || 0, z.sankD || 0)); return { x: a, sirina: Math.round((b - a) * 10) / 10, dubina: s.vrsta ? 0 : s.dubina || 20, vrsta: s.vrsta || null, visinaP: s.vrsta === "vrata" ? (Number(s.visina) || 205) + (Number(s.odPoda) || 0) : null, ispred: s.vrsta ? null : o.stubIspred, vVis: visinaVisokara(o) }; }).filter(s => s.sirina > 0).sort((a, b) => a.x - b.x);
}
// Element stuba u donjem redu: korpusi ga zaobilaze; radna ploča ide preko i useca se tačno oko stuba.
// Osnovno pravilo 19.12.: sa obe strane stuba deko maske na 10 mm od stuba, ispred stuba korpus smanjene dubine (front u ravni sa ostalima).
// Ako za korpus ostaje manje od 150 mm dubine – maska u ravni frontova; stub dublji od korpusa – prazno.
export let STUB_RAZMAK = 1, VRATA_BOK = 1; export const razmakStuba = s => s.vrsta === "vrata" || s.prepreka === "vrata" ? VRATA_BOK : STUB_RAZMAK; export const STUB_KORPUS_MIN = 15;
function elementStuba(s, k) {
    const r = v => Math.round(v * 10) / 10, ost = r(korpusDubinaZida(k) - s.dubina), w = r(s.b - s.a), mere = `${Math.round(s.sirina * 10)}×${Math.round(s.dubina * 10)}mm`;
    const st = { stub: true, sirina: w, stubDubina: s.dubina, stubSirina: s.sirina, stubX: s.x, prekidRadne: s.dubina > radnaZida(k) - 8 };   // dubok stub: radna ploča se prekida (zid je barijera)
    if (s.vrsta === "vrata") return { ...st, prazno: true, maska: false, prekidRadne: true, prepreka: "vrata", visinaP: s.visinaP, naziv: `Vrata ${Math.round(s.sirina * 10)} (prolaz – slobodno)` };   // Prostor 21.12.: ispred vrata ništa
    if (s.vrsta === "radijator") return { ...st, prazno: true, maska: false, prepreka: "radijator", naziv: `Radijator ${Math.round(s.sirina * 10)} (slobodno ispod radne ploče)` };
    // ispred stuba (pitanje u ⚙ Raspored, 21.12.): otvorene police od poda do plafona, maska u ravni frontova ili plitak korpus (podrazumevano po dubini)
    if (s.ispred === "police" && ost >= STUB_KORPUS_MIN && w >= 15) return element({ ...st, naziv: `Otvorene police ispred stuba ${mere} (od poda do plafona)`, vrsta: "Otvorena polica – visoka", tip: "PLAKAR", otvoren: true, visina: s.vVis || 210, dubina: ost, frontCount: 0, shelfCount: 4 });
    if (s.ispred === "maska") return { ...st, prazno: true, maska: ost >= 0, naziv: `Stub ${mere} (deko maska ispred)` };
    if (ost >= STUB_KORPUS_MIN && w >= 15) return element({ ...st, naziv: `Plitak korpus ispred stuba ${mere}`, vrsta: w >= 60 ? "Donji dvokrilni" : "Donji jednokrilni", dubina: ost, frontCount: w >= 60 ? 2 : 1, shelfCount: 1 });
    return { ...st, prazno: true, maska: ost >= 0, naziv: `Stub ${mere}` + (ost >= 0 ? " (deko maska ispred)" : "") };
}
const stubSaMestom = (st, poc, kraj, z) => st.map((s, i) => { const rs = razmakStuba(s); let a = s.x - rs, b = s.x + s.sirina + rs; if (a - poc < 3) a = poc; if (!i && z && z.frizDoZida) a = s.x; if (kraj - b < 3) b = kraj; return { ...s, a, b }; });   // mesto stuba između deko maski; uz sam kraj zida do kraja
// Raspored oko stubova: korpusi po redu u delove zida između stubova, pa svaki deo tačno usklađen
function saStubovima(elementi, st, z) {
    const poc = startZida(z), granice = [];                                  // 7 mm od zida (ili iza spoja ugla)
    st = stubSaMestom(st, poc, krajZida(z), z);
    st.forEach((s, i) => granice.push([i ? st[i - 1].b : poc, s.a]));
    granice.push([st[st.length - 1].b, krajZida(z)]);
    const delovi = granice.map(() => []), sumy = granice.map(() => 0);
    if (V8 && NOVA) elementi = elementi.filter(e => !(e.prazno && e.maska));      // široka maska kao popuna ne sme da zauzme deo zida ispred vrata ili stuba (30.12.)
    let k = 0;
    for (const e of elementi) {
        while (k < granice.length - 1 && sumy[k] + (V8 && NOVA && e.hasSink && !e._moj && !e.mojE ? Math.min(60, e.sirina) : e.sirina) > granice[k][1] - granice[k][0] - (!k && z.frizDoZida && e.vrataPoVisini ? 0 : 4)) k++;   // 4 cm rezerva za deko maske
        delovi[k].push(e); sumy[k] += e.sirina;
    }
    if (V8 && NOVA) delovi.forEach((d, i) => { const g = okr1(granice[i][1] - granice[i][0] - sumy[i] - 3.6); if (d.length ? g < 30 : g < 15) return; const n = Math.ceil(g / 80 - 1e-6), l = Array.from({ length: n }, (_, j) => korpusSirine(j < n - 1 ? okr1(g / n) : okr1(g - okr1(g / n) * (n - 1)))); if (!d.length) d.push(...l); });
    let red = [];
    delovi.forEach((d, i) => { red.push(...d); if (i < st.length) red.push(elementStuba(st[i], z.kljuc)); });
    red = saDekoMaskama(red, z);
    const out = [];
    let deo = [], i = 0;
    const zatvori = () => {
        const [a, b] = granice[i];
        razlikaUPrazno(deo, b - a);
        let ostalo = uskladiZid(deo, b - a);
        // previše: izbaci običan korpus sa vratima (ne obavezni) i ponovo uskladi
        while (ostalo < 0) { let j = deo.map(e => sirljiv(e) && !e.hasSink && !(NOVA && (e._moj || e.mojE))).lastIndexOf(true); if (j < 0) j = deo.map(e => sirljiv(e) && !e.hasSink).lastIndexOf(true); if (j < 0) break; deo.splice(j, 1); ostalo = uskladiZid(deo, b - a); }
        if (ostalo > 0) popuniSirenjem(deo, ostalo, deo.length, null, false, V8 && ostalo < 18.6);   // između vrata i zida ide nov korpus samo ako staje sa maskama
        out.push(...deo); deo = [];
    };
    for (const e of red) { if (e.stub) { zatvori(); out.push(e); i++; } else deo.push(e); }
    zatvori();
    return out;
}

// Bočna deko maska (18 mm, u dezenu fronta, ispod radne ploče): visina korpusa + cokla, širina bočne stranice + 3 mm lesonit + 20 mm vrata.
// Ide na slobodne krajeve donjeg reda (kraj kuhinje koji nije ugao) i na stranu korpusa do niše za samostojeći frižider.
export const DEKO = 1.8;
export let DEKO_MASKA_DUB = 60;     // cm: dubina svake bočne deko maske (donje, visoke, ram frižidera) – pravilo korisnika 12.12.: uvek 600 mm, kao radna ploča
export const IZNAD_FRIZIDERA = 1.8;   // cm: korpus ugradnog frižidera ide do linije visećih, na njemu između maski deko lajsna (korisnik 25.12.; ranije 188 mm prazno)
export const FRIZ_KRACE = 5;   // cm: sve iznad frižidera je od pozadi kraće 50 mm, za vazduh (korisnik 25.12.: „to uvek“)
export const DEKO_LAJSNA_DEB = 1.8; export let DEKO_LAJSNA_SIR = 10, DEKO_LAJSNA_KOMAD = 270;   // položena deko lajsna na gornjim korpusima: 18 × 100 mm, komadi do 2700 mm
// ===== Stub: grupa korpusa od poda do plafona (pravilo korisnika, 03.12.) =====
// Dole korpus do visine radne ploče (fiokar, dve duboke fioke), iznad korpus sa nišama za ugradnu rernu (595 mm) i/ili
// ugradnu mikrotalasnu (380 mm), na vrhu korpus sa dvoja vrata do linije gornjih (plafon − 20 − 18 lajsna); police po visini kao u visećim, najviše 3 (31.12.; ranije uvek 3, i u korpusu od 418 mm).
// Za svaki korpus u stubu važe ista pravila kao za ostale (podnica, stranice, rasponke, fioke, kant, okov).
export const NISA_MIKRO = 38, NISA_RERNE = 59.5;
// izmene: { stubDonjiH, stubGornjiH, stubMikroNisa, stubFiokar ("A" | "B" | "C"), dubinaRucna } – izbor korpusa u stubu i njegove mere
export function stubElement(vVis, rerna, mikro, sirina = 60, izmene = null) {
    const r = v => Math.round(v * 10) / 10, iz = typeof izmene === "number" ? { stubDonjiH: izmene } : (izmene || {});
    const nisaM = iz.stubMikroNisa > 20 ? iz.stubMikroNisa : nisaCm("mikro", "v", NISA_MIKRO);      // mikrotalasna 380 ili 450 mm (ili mera iz Uređaja)
    const ima = { rerna: !!rerna, mikro: !!mikro }; for (const k of dodatneNiseStuba()) ima[k] = true;
    const lista = STUB_NISE.filter(([k]) => ima[k]).map(([k, t]) => [k, t, k === "mikro" ? nisaM : nisaCm(k, "v", k === "rerna" ? NISA_RERNE : 45.5)]);   // niše odozdo: [ključ, naziv, visina cm]
    sirina = Math.max(sirina, ...lista.map(([k]) => r(nisaCm(k, "s", 56) + 2 * DEKO)));               // šira niša od 564 mm: stub se proširi
    const h2 = r(lista.reduce((a, x) => a + x[2] + DEKO, 0) + DEKO);                                // podnica + niše + pregrade
    let h1 = r(iz.stubDonjiH > 20 ? iz.stubDonjiH : STANDARD.donjiVisina + STANDARD.radnaDebljina);   // vrh u visini radne ploče (ili ručno upisana visina fiokara)
    if (iz.stubGornjiH > 20) h1 = r(Math.max(30, vVis - h2 - iz.stubGornjiH));                      // zadata visina gornjeg: fiokar se prilagodi
    if (h1 + h2 + 30 > vVis) h1 = r(Math.max(30, vVis - h2 - 30));                                    // mnogo niša: fiokar ispod se smanji da stub ne pređe visinu visokih (gornji korpus najmanje 300 mm)
    const h3 = r(Math.max(30, vVis - h1 - h2));
    const fk = iz.stubFiokar || "C";                                                                 // fiokar u stubu: A 150+150+150+duboka, B 150+150+duboka, C 150+150+2 duboke
    const sta = lista.map(x => x[1]).join(" + ") || "niše";
    const sacuvane = Object.fromEntries(["stubDonjiH", "stubGornjiH", "stubMikroNisa", "stubFiokar", "dubinaRucna", "stubDonji", "stubPolice", "vfSklop", "frontKomad"].filter(k => iz[k] != null && iz[k] !== "").map(k => [k, iz[k]]));
    const vfW = iz.vfSklop ? Number(iz.vfSklop.W) || 0 : 0, vrataD = iz.stubDonji === "vrata";   // sklop sa vertikalnom fiokom: stub 600 + fioka; donji korpus: fiokar ili 2 vrata (1 polica)
    return element({ naziv: `Stub ${sirina} (${sta})` + (vfW ? ` + vertikalna fioka ${Math.round(vfW * 10)}` : ""), vrsta: "Stub", tip: "PLAKAR", kolona: true, sirina: r(sirina + vfW), visina: r(h1 + h2 + h3), frontCount: 2, shelfCount: 3, drawerCount: 0, ...sacuvane,
        ...(iz.dubinaRucna > 20 ? { dubina: iz.dubinaRucna } : {}),
        rerna: !!rerna, mikrotalasna: !!mikro,
        delovi: [
            vrataD ? { deo: "donji", naziv: "Stub – donji korpus (2 vrata)", z0: 0, visina: h1, frontCount: 2, drawerCount: 0, shelfCount: 1 }
                : { deo: "donji", naziv: "Stub – donji korpus (fiokar)", z0: 0, visina: h1, frontCount: 0, ...fiokarOpcije(fk), shelfCount: 0 },
            { deo: "nise", naziv: `Stub – korpus za ${lista.length === 2 && rerna && mikro ? "ugradnu rernu i mikrotalasnu" : lista.length === 1 && rerna ? "ugradnu rernu" : lista.length === 1 && mikro ? "ugradnu mikrotalasnu" : "niše: " + sta}`, z0: h1, visina: h2, frontCount: 0, drawerCount: 0, shelfCount: 0, rerna: !!rerna, mikrotalasna: !!mikro, nisaMikro: nisaM, lista: lista.map(([k, t, v]) => ({ k, naziv: t, visina: v })) },
            { deo: "gornji", naziv: "Stub – gornji korpus (2 vrata)", z0: r(h1 + h2), visina: h3, frontCount: 2, shelfCount: iz.stubPolice != null && iz.stubPolice !== "" ? Number(iz.stubPolice) : policePoVisini(h3) }] });
}
// Stub se za obračun, okov, model po pločama i SketchUp deli na svoja tri korpusa (svaki korpus sa svojim frontovima)
const TIP_DELA = { donji: "DONJI", nise: "NISE", gornji: "GORNJI" };
// Visoki elementi između bočnih deko maski (stub, visokar frižidera, ostava): front u ravni sa prednjom ivicom maske (603 mm od zida) –
// korpus ostaje svoje dubine i odmiče se od zida (odmak = razmak iza leđa)
// bočna deko maska prati dubinu reda: uža strana zida ili drugačija dubina donjeg korpusa (standard 560) → maska je isto toliko plića / dublja; visoki ostaju na punoj meri
export const maskaDubina = e => { if (e.vitrinaMaska) return Math.round(((e.dubina || STANDARD.gornjiDubina) + 0.3 + DEKO) * 10) / 10; const z = Number((STANDARD.dubineZidova || {})[e.zid]); return z ? Math.min(DEKO_MASKA_DUB, z) : e.visoki ? DEKO_MASKA_DUB : Math.round((DEKO_MASKA_DUB + STANDARD.donjiDubina - 56) * 10) / 10; };
export const odmakDoMaske = dub => Math.max(0, Math.round((DEKO_MASKA_DUB - DEKO - 0.3 - dub) * 10) / 10);
// Stub sa ugradnom rernom: korpusi ispod i iznad rerne kraći 50 mm (od zida) zbog protoka vazduha; front ostaje u ravni
export const VAZDUH_RERNE = 5;
export const DUBINA_UREDJAJA = 51;                                    // korpus za ugradnu rernu i mikrotalasnu: 510 mm (vazduh iza), front u ravni sa ostalima
export function deloviStuba(e) {
    const dub0 = e.dubina || STANDARD.visokarDubina, odmak0 = odmakDoMaske(dub0);
    const sk = e.vfSklop, vfW = sk ? sk.W : 0, sW = e.sirina - vfW, xS = e.x + (sk && sk.strana === "levo" ? vfW : 0);   // sklop sa vertikalnom fiokom: donji korpus cele širine
    const delovi = (e.delovi || []).map(d => {
        const uredjaj = d.deo === "nise" && (d.rerna || d.mikrotalasna);
        const vazduh = uredjaj ? Math.max(0, dub0 - DUBINA_UREDJAJA) : e.rerna && (d.deo === "donji" || d.deo === "gornji") ? VAZDUH_RERNE : 0;
        return { ...e, ...d, tip: TIP_DELA[d.deo], kolona: false, delovi: null, stubDeo: d.deo, uStubu: true, stubNaziv: e.naziv,
            ...(sk && d.deo !== "donji" ? { sirina: sW, x: xS } : {}),
            ...(STANDARD.hodPush && d.deo === "donji" && d.drawerCount && !d.frontCount ? (() => { const naj = r1(dub0 + odmak0 - HOD_PUSH), dub = e.dubinaRucna > 20 ? Math.min(dub0 - vazduh, naj) : naj - vazduh; return { dubina: r1(dub), odmak: r1(naj - dub), hod: HOD_PUSH }; })()
                : { dubina: dub0 - vazduh, odmak: odmak0 + vazduh }), vazduhRerne: vazduh || 0,
            rerna: d.deo === "nise" && !!d.rerna, mikrotalasna: d.deo === "nise" && !!d.mikrotalasna, led: false, ledM: 0 };
    });
    if (sk) { const d1 = (e.delovi || []).find(d => d.deo === "donji"), z0 = STANDARD.nogice + (d1 ? d1.visina : 0);   // fioka na zajedničkom korpusu, do vrha stuba, bez maske prema stubu
        delovi.push({ ...e, naziv: `Vertikalna fioka ${Math.round(vfW * 10)} (uz stub)`, vrsta: "Vertikalna fioka", tip: "VFIOKA", vertFioka: true, kolona: false, delovi: null, stubDeo: "vf", uStubu: true, stubNaziv: e.naziv,
            sirina: vfW, vfSirina: vfW, x: e.x + (sk.strana === "levo" ? 0 : sW), zOd: z0, visina: sk.visina || Math.round((STANDARD.nogice + e.visina - z0) * 10) / 10, dubina: sk.dubina || dub0, odmak: odmak0,
            vfMaskaL: false, vfMaskaD: false, vfOtvor: sk.strana, frontCount: 0, drawerCount: 0, shelfCount: 0, rerna: false, mikrotalasna: false, led: false, ledM: 0 }); }
    return delovi;
}
// Ugradni frižider (korisnik 27.12.): korpus sa nišom i korpus iznad njega su dva odvojena korpusa, jedan na drugom
export const odvojenFriz = e => { if (!(e && e.frizOdvojen && e.vrataPoVisini && e.tip === "PLAKAR" && !e.kolona && !e.uStubu && e.nisaFrizV > 0)) return null;
    const r = v => Math.round(v * 10) / 10, h1 = r(e.nisaFrizV + 2 * DEKO), h2 = r(e.visina - h1); return h2 >= 15 ? { h1, h2 } : null; };   // iznad nema bar 150 mm: ostaje jedan korpus
export function deloviFriza(e) {
    const m = odvojenFriz(e); if (!m) return null; const dub = e.dubina || STANDARD.visokarDubina, odmak = odmakDoMaske(dub), z = { ...e, frizOdvojen: false, uStubu: true, stubNaziv: e.naziv };
    return [{ ...z, frizDeo: "donji", naziv: "Korpus ugradnog frižidera " + e.sirina, z0: 0, visina: m.h1, shelfCount: 0, odmak },
        { ...z, ...(z.ledjaVrsta === "trake" ? { ledjaVrsta: "" } : {}), frizDeo: "gornji", naziv: "Korpus iznad ugradnog frižidera " + e.sirina, tip: "GORNJI", vrataPoVisini: false, nisaFrizV: 0, z0: m.h1, visina: m.h2, frontCount: e.sirina > 60.05 ? 2 : 1, shelfCount: m.h2 >= 45 ? 1 : 0, dubina: Math.round((dub - FRIZ_KRACE) * 10) / 10, odmak: odmak + FRIZ_KRACE }];
}
export const razlozi = lista => lista.flatMap(e => e && e.kolona ? deloviStuba(e) : deloviFriza(e) || deloviVitrine(e) || [e]);

// ===== Prozor: gornji korpusi do prozora staju 20 mm od bočne strane prozora, iznad prozora korpus 20 mm iznad prozora =====
export let PROZOR_RAZMAK = 2, PROZOR_GORE = 2, PROZOR_DOLE = 0;   // zazor oko prozora: bočno, iznad i ispod (korisnik 1.1.2027.)
export const PROZOR_LAJSNA = 0.9;                                    // korpus iznad prozora: od vrha do deko lajsne 9 mm
const jeDonji = e => e && !e.prazno && e.tip === "DONJI";
// ručna deko maska uz korpus (izbor korisnika 21.12.): „cela“ – od poda do vrha kuhinje, „donja“ – ispod radne ploče do poda (bez gornje maske)
function rucnaDeko(tip, z) {
    const m = { ...dekoMaska(null, z, false), rucna: tip, krajKuhinje: false };
    if (tip === "cela") Object.assign(m, { naziv: "Deko maska (cela visina)", celaMaska: true, visina: Math.round((vrhKuhinje() - STANDARD.nogice + (STANDARD.boksevi ? 0 : DEKO_LAJSNA_DEB)) * 10) / 10 });
    return m;
}
// maska uz visoki korpus: „gore“ stoji na radnoj ploči do plafona, viseći pored se suzi za 18 mm; „dole“ i „ne“: viseći se produži do visokog
function maskeUzVisoki(z) {
    const rr = q => Math.round(q * 10) / 10, red = z.donjiRed.filter(q => !q.deko);
    for (const e of red.filter(q => q.bocneMaske)) for (const [s, v] of Object.entries(e.bocneMaske)) {
        const i = red.indexOf(e); if (!["gore", "dole"].includes(v) || !uzRadnu(red[i + (s === "L" ? -1 : 1)])) continue;
        const iv = s === "L" ? e.x : rr(e.x + e.sirina), uz = z.gornjiRed.filter(g => !g.deko && !g.iznadFrizidera && Math.abs((s === "L" ? g.x + g.sirina : g.x) - iv) < 1.9), sirina = (g, w) => { const d = rr(w - g.sirina); g.sirina = rr(w); if (s === "D") g.x = rr(g.x - d); if (g.naziv) g.naziv = g.naziv.replace(/\d+(\.\d+)?(?!.*\d)/, String(g.sirina)); };
        if (v === "dole") { for (const g of uz) sirina(g, g.sirina + Math.abs((s === "L" ? g.x + g.sirina : g.x) - iv)); continue; }
        if (uz.some(g => g.sirina < 16)) continue;
        for (const g of uz) sirina(g, g.sirina - DEKO);
        const od = rr(STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina), vrh = STANDARD.nogice + e.visina + (e.vrataPoVisini ? IZNAD_FRIZIDERA : e.kolona ? DEKO_LAJSNA_DEB : 0);
        if (z.gornjiRed.some(g => g.prozorMaska && Math.abs(g.x - (s === "L" ? rr(iv - DEKO) : iv)) < DEKO - 0.05)) continue;   // tu već stoji maska prozora
        z.gornjiRed.push({ deko: true, gornjiDeko: true, uzVisoki: true, visoki: true, tip: "DEKO", naziv: "Bočna deko maska (iznad radne ploče)", vrsta: "Bočna deko maska", sirina: DEKO, x: s === "L" ? rr(iv - DEKO) : iv, zid: z.kljuc, zOd: od, visina: rr(vrh - od), dubina: rr(DEKO_MASKA_DUB - 2.3), frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1 });
    }
}
function dekoMaska(visoki, z, kraj) {
    const cela = !visoki && kraj && STANDARD.zavrsnaMaska === "cela", dub = Math.min(STANDARD.donjiDubina, korpusDubinaZida(z && z.kljuc));   // plića strana kuhinje: i maska je plića
    if (!visoki) return { deko: true, tip: "DEKO", naziv: cela ? "Završna deko maska (od poda do vrha)" : "Bočna deko maska", vrsta: "Bočna deko maska", sirina: DEKO, krajKuhinje: !!kraj, celaMaska: cela,
        visina: cela ? Math.round((vrhKuhinje() - STANDARD.nogice + (STANDARD.boksevi ? 0 : DEKO_LAJSNA_DEB)) * 10) / 10 : STANDARD.donjiVisina, dubina: dub, visoki: false,
        frizMaska: false, kolonaMaska: false, sirinaVisokog: 0, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1, x: 0 };
    return { deko: true, tip: "DEKO", naziv: visoki ? "Bočna deko maska (visoki)" : "Bočna deko maska", vrsta: "Bočna deko maska", sirina: DEKO,
        visina: visoki ? visoki.visina + (visoki.vrataPoVisini ? IZNAD_FRIZIDERA : visoki.kolona || visoki.vitrina ? DEKO_LAJSNA_DEB : 0) : STANDARD.donjiVisina, dubina: visoki ? (visoki.vitrina ? visoki.dubina : STANDARD.visokarDubina) : STANDARD.donjiDubina, visoki: !!visoki,   // stub: maske do vrha deko lajsne
        ...(visoki && visoki.vitrina ? { vitrinaMaska: true, naziv: "Bočna deko maska (vitrina)" } : {}), frizMaska: !!(visoki && visoki.vrataPoVisini), kolonaMaska: !!(visoki && (visoki.kolona || visoki.vitrina)), sirinaVisokog: visoki ? visoki.sirina : 0,
        frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1, x: 0 };
}
// visoki korpusi koji uvek imaju vertikalne deko maske sa obe strane: ugradni frižider, ostava i Stub (rerna / mikrotalasna)
const visokiSaMaskama = e => e && e.tip === "PLAKAR" && !e.vitrina && (e.kolona || e.vrataPoVisini || (!e.rerna && !e.mikrotalasna));
const uzRadnu = e => !!e && e.tip === "DONJI" && !e.deko && !e.stub && !(e.prazno && !e.sporet);
export const DEKO_UZ_VISOKI = [["cela", "Cela", "pod–plafon"], ["gore", "Iznad", "radne ploče"], ["dole", "Ispod", "radne ploče"], ["ne", "Bez", "maske"]];
// radna ploča u komadima [[od, do]…] duž zida: prekidaju je vrata sobe, šporet, stub, visoki i frižider; preko uklonjenog korpusa ide samo kad su donji sa obe strane
export function komadiRadne(z) {
    const kom = [], pod = e => (e.tip === "DONJI" && !e.prazno) || e.maska || (e.stub && !e.prekidRadne) || (e.deko && !e.visoki);
    for (const e of z.donjiRed) { const p = kom[kom.length - 1]; if (e.uklonjeno) continue; if (!pod(e) || e.kolona) { if (p) p.kraj = true; continue; }
        const sused = p && !p.kraj && (Math.abs(p[1] - e.x) < 0.5 || z.donjiRed.some(q => q.uklonjeno && q.x > p[1] - 0.5 && q.x + q.sirina < e.x + 0.5) && Math.abs(z.donjiRed.filter(q => q.uklonjeno && q.x > p[1] - 0.5 && q.x < e.x).reduce((s, q) => s + q.sirina, 0) - e.x + p[1]) < 0.5);
        if (sused) p[1] = e.x + e.sirina; else { if (p) p.kraj = true; kom.push([e.x, e.x + e.sirina]); } if (!e.praznina) kom[kom.length - 1].ima = true; }
    return kom.filter(k => k.ima).map(([a, b]) => [a, b]);
}
export const ispodRadne = (z, e) => komadiRadne(z).some(([a, b]) => a < e.x + 0.5 && b > e.x + e.sirina - 0.5);
// mesto sa kog je korisnik uklonio korpus (29.12.): program ga ne popunjava; prvo ono daje ili prima razliku u širini
export const praznoMesto = (w, bilo = null) => ({ prazno: true, uklonjeno: true, mojE: true, ...(bilo ? { bilo } : {}), naziv: `Prazno mesto ${Math.round(w * 10)} mm`, sirina: Math.round(w * 10) / 10 });
function razlikaUPrazno(red, mesto) {
    const l = red.filter(e => e.uklonjeno).sort((a, b) => b.sirina - a.sirina); if (!l.length) { if (V8) izPraznine(red, mesto); return; } let d = okr1(mesto - red.reduce((a, e) => a + e.sirina, 0));
    for (const e of l) { if (Math.abs(d) < 0.05) return; const w = Math.max(0, okr1(e.sirina + d)); d = okr1(d - w + e.sirina); e.sirina = w; e.naziv = `Prazno mesto ${Math.round(w * 10)} mm`; if (w < 0.05) red.splice(red.indexOf(e), 1); }
}
// uska praznina (nijedan korpus nije smeo da se širi) prva ustupa mesto, npr. za deko masku
function izPraznine(red, mesto) { let v = okr1(red.reduce((a, e) => a + e.sirina, 0) - mesto); for (const e of red.filter(q => q.praznina)) { if (v < 0.05) return; const d = okr1(Math.min(v, e.sirina)); v = okr1(v - d); promeniSirinu(e, okr1(e.sirina - d), true, true); if (e.sirina - 0.1 < 0.05) red.splice(red.indexOf(e), 1); } }
export function saDekoMaskama(red, z) {
    const r = red.filter(e => !e.deko), out = [];
    r.forEach((e, i) => {
        const pre = r[i - 1], posle = r[i + 1];
        // samostojeći frižider ima svoj ram i deko stranice – korpus do njega ne dobija posebnu masku
        const slobodanLevo = jeDonji(e) && !e.ugao && !e.stub && (((i === 0 || V8 && i === 1 && pre.praznina) && !(z.pocetak > 0)) || (pre && (pre.vitrina || (pre.stub && pre.tip !== "PLAKAR") || (pre.prazno && !pre.maska && !pre.frizRam))));
        const slobodanDesno = jeDonji(e) && !e.ugao && !e.stub && (((i === r.length - 1 || V8 && i === r.length - 2 && posle.praznina) && !(z.krajUgla > 0)) || (posle && (posle.vitrina || (posle.stub && posle.tip !== "PLAKAR") || (posle.prazno && !posle.maska && !posle.frizRam))));
        const rm = e.rucnaMaska || {}, uDonji = v => v === "cela" || v === "donja";   // ručna deko maska uz korpus (izbor korisnika 21.12.)
        if (uDonji(rm.L)) { const p0 = out[out.length - 1]; if (p0 && p0.deko && !p0.visoki) Object.assign(p0, rucnaDeko(rm.L, z)); else if (!(p0 && p0.deko)) out.push(rucnaDeko(rm.L, z)); }
        else if (slobodanLevo) out.push(dekoMaska(null, z, i === 0));
        if (e.vertFioka) { out.push(e); return; }                    // vertikalna fioka: deko maske su deo elementa (po izboru)
        if (visokiSaMaskama(e)) { const doZ = q => q && z.frizDoZida && q === r[0] && q.vrataPoVisini, bezL = (pre && pre.vertFioka && pre.vfSklop) || doZ(e) || doZ(pre), bezD = (posle && posle.vertFioka && posle.vfSklop) || doZ(e);   // fioka od poda uz visokar: bez maske između
            // izbor po strani (korisnik 27.12.), važi samo pored radne ploče: cela = od poda do plafona, dole = ispod radne, gore = iznad radne do plafona (napraviGornji), ne = bez maske
            const bm = e.bocneMaske || {}, m1 = (s, sus) => { const v = uzRadnu(sus) ? bm[s] : null; return v === "ne" || v === "gore" ? [] : [v === "dole" ? { ...dekoMaska(null, z, false), uzVisoki: true } : dekoMaska(e)]; };
            out.push(...(bezL ? [] : m1("L", pre)), e, ...(bezD ? [] : m1("D", posle))); return; }   // frižider i ostava: maske sa obe strane
        if (e.vitrina) { const ima = out[out.length - 1], ram = q => !!(q && q.frizRam);   // deko maske sa obe strane (korisnik 31.12.); uz visoki sa svojom maskom, i između dve vitrine, dovoljna je jedna
            if (!(ima && ima.deko && ima.visoki) && !ram(pre)) out.push(dekoMaska(e)); out.push(e); if (!visokiSaMaskama(posle) && !ram(posle) && !(posle && posle.vitrina)) out.push(dekoMaska(e)); return; }
        out.push(e);
        if (uDonji(rm.D)) out.push(rucnaDeko(rm.D, z));
        else if (slobodanDesno) out.push(dekoMaska(null, z, i === r.length - 1));
    });
    return out;
}
// Raspored po zidovima → x položaji, gornji red i spisak elemenata (koristi se i za ručno izmenjene širine).
// Pravilo korisnika: korpus ploče odmah pored visokog elementa (stub, visokar, frižider) širi se za 15 cm, a ploča stoji 150 mm od te strane.
// Širina se uzima od maske na istom zidu, pa od korpusa sa vratima (ne užih od 30 cm); zid ostaje iste dužine.
export const PLOCA_OD_VISOKOG = 15;
function plocaOdVisokogStaro(z) {
    const r1 = v => Math.round(v * 10) / 10, visok = e => !!e && (e.tip === "PLAKAR" || !!e.kolona || (!!e.prazno && /frižider/i.test(e.naziv || "")));
    for (const e of z.donjiRed.filter(x => x.ploca && !x.prazno && x.tip === "DONJI" && !x.plocaStrana && !x.plocaMaska)) {
        const i = z.donjiRed.indexOf(e), preko = s => { let j = i + s; while (z.donjiRed[j] && z.donjiRed[j].deko) j += s; return z.donjiRed[j]; };
        const strana = visok(preko(-1)) ? "levo" : visok(preko(1)) ? "desno" : null;
        if (!strana) continue;
        let treba = PLOCA_OD_VISOKOG;
        for (const m of z.donjiRed.filter(x => x.maska && !x.stub && x.sirina > 0)) {
            const uz = Math.min(treba, m.sirina); m.sirina = r1(m.sirina - uz); m.naziv = `Deko maska ${Math.round(m.sirina * 10)} mm`; treba = r1(treba - uz); if (!treba) break; }
        z.donjiRed = z.donjiRed.filter(x => !(x.maska && !x.stub && x.sirina < 0.05));
        for (const k of [...z.donjiRed.filter(x => sirljiv(x) && !x.hasSink), ...z.donjiRed.filter(x => sirljiv(x) && x.hasSink)]) { if (!treba) break;
            const uz = Math.min(treba, Math.max(0, r1(k.sirina - (k.hasSink ? 60 : 30)))); if (uz > 0) { promeniSirinu(k, k.sirina - uz); treba = r1(treba - uz); } }
        const dobio = r1(PLOCA_OD_VISOKOG - treba);
        if (dobio <= 0) continue;
        if (e.rerna) { e.plocaMaska = true; z.donjiRed.splice(strana === "levo" ? i : i + 1, 0, { prazno: true, maska: true, naziv: `Deko maska ${Math.round(dobio * 10)} mm`, sirina: dobio }); continue; }   // korpus rerne ostaje tačno po niši (pravilo 21.12.): umesto širenja maska do visokog
        promeniSirinu(e, e.sirina + dobio); e.plocaStrana = strana; e.plocaOdIvice = dobio;
    }
}
const deoReda = (red, e) => { let a = red.indexOf(e), b = a; while (a > 0 && !red[a - 1].stub) a--; while (b < red.length - 1 && !red[b + 1].stub) b++; return red.slice(a, b + 1); };
function plocaOdVisokog(z) {
    if (!NOVA) return plocaOdVisokogStaro(z);
    const r1 = v => Math.round(v * 10) / 10, visok = e => !!e && (e.tip === "PLAKAR" || !!e.kolona || (!!e.prazno && /frižider/i.test(e.naziv || "")));
    for (const e of z.donjiRed.filter(x => x.ploca && !x.prazno && x.tip === "DONJI" && !x.plocaStrana && !x.plocaMaska)) {
        const i = z.donjiRed.indexOf(e), preko = s => { let j = i + s; while (z.donjiRed[j] && z.donjiRed[j].deko) j += s; return z.donjiRed[j]; };
        const strana = visok(preko(-1)) ? "levo" : visok(preko(1)) ? "desno" : null;
        if (!strana) continue;
        const uDelu = new Set(V8 ? deoReda(z.donjiRed, e) : z.donjiRed);   // samo između ista dva stuba ili vrata: inače bi se stub pomerio
        const zic = z.donjiRed.find(x => uDelu.has(x) && x.zica && !x.mojE && !x._moj);
        if (zic) { z.donjiRed = z.donjiRed.filter(x => x !== zic); z.donjiRed.splice(z.donjiRed.indexOf(e) + (strana === "levo" ? 0 : 1), 0, zic); e.plocaMaska = true; continue; }   // žica prelazi između rerne i visokog
        const pre = z.donjiRed.map(x => [x, x.sirina]);
        let treba = PLOCA_OD_VISOKOG;
        for (const m of z.donjiRed.filter(x => uDelu.has(x) && x.maska && !x.stub && x.sirina > 0)) {
            const uz = Math.min(treba, m.sirina); m.sirina = r1(m.sirina - uz); m.naziv = `Deko maska ${Math.round(m.sirina * 10)} mm`; treba = r1(treba - uz); if (!treba) break; }
        z.donjiRed = z.donjiRed.filter(x => !(x.maska && !x.stub && x.sirina < 0.05));
        for (const k of [...z.donjiRed.filter(x => uDelu.has(x) && sirljiv(x) && !x.sirinaMoja && !x.hasSink), ...z.donjiRed.filter(x => uDelu.has(x) && sirljiv(x) && !x.sirinaMoja && x.hasSink)]) { if (!treba) break;
            const uz = Math.min(treba, Math.max(0, r1(k.sirina - (k.hasSink ? 60 : k.otvoren ? 15 : 30)))); if (uz > 0) { promeniSirinu(k, k.sirina - uz); treba = r1(treba - uz); } }
        const dobio = r1(PLOCA_OD_VISOKOG - treba);
        if (dobio <= 0) continue;
        { e.plocaMaska = true;   // rerna ostaje tačno po niši: između nje i visokog ide žica 150 mm, ne maska (korisnik 27.12.)
            if (dobio < PLOCA_OD_VISOKOG) { z.donjiRed = pre.map(([x, w]) => { if (x.sirina !== w) promeniSirinu(x, w); return x; }); continue; }
            z.donjiRed.splice(z.donjiRed.indexOf(e) + (strana === "levo" ? 0 : 1), 0, element({ naziv: "Element za žicu 15", vrsta: "Element za žicu", sirina: 15, frontCount: 1, shelfCount: 0, zica: true, rucnoVrata: true })); continue; }
    }
}
// ===== Crvene zone iz MIST Merenja (korak 5): o.zone = { A: [{ s, o, ime, tip, x1, x2, y1, y2, d0, d1, st, po, le }] }, cm =====
const ZD = 1.8, STUPA = (q, y0, y1) => q.d0 < y1 && q.d1 > y0;                 // element na zidu i deo korpusa su na istoj dubini
export const zoneZida = (o, k) => (o && o.zone && o.zone[k]) || [];
// od poda, visina i dubina korpusa (y0: prednja strana lesonita, mereno od golog zida)
function telo(e, z) {
    const gornji = e.tip === "GORNJI", Dub = e.dubina || (gornji ? STANDARD.gornjiDubina : STANDARD.donjiDubina), DZ = korpusDubinaZida(z.kljuc), T = gornji || e.tip === "PLAKAR" ? 0 : plociceIzaZida(z.kljuc);
    const odmak = e.tip === "PLAKAR" ? odmakVisokog(e, Dub) + (e.vrataPoVisini ? plociceFrizZida(z.kljuc) : 0) : e.iznadFrizidera && Dub <= 58.5 ? odmakDoMaske(Dub) + plociceFrizZida(z.kljuc) : STANDARD.hodPush && e.tip === "DONJI" ? odmakPush(e, z.kljuc) : e.tip === "DONJI" && (e.rerna || e.stub || e.umanjen) && Dub < DZ ? DZ - Dub : e.odZida || 0;
    const z0 = gornji ? (e.zOd ?? gornjiDno()) : STANDARD.nogice; return { z0, z1: z0 + e.visina, y0: 0.3 + odmak + T, y1: 0.3 + odmak + T + Dub };
}
const imaTelo = e => e && !e.deko && !e.prazno && !e.masina && !e.vertFioka && ["DONJI", "GORNJI", "PLAKAR"].includes(e.tip);
// gde stranica korpusa ne sme (spojeni intervali po x); bojler koji zalazi u viseće važi celom visinom, da ostane u jednom ormariću
// Instalacija na zidu (voda, odvod, struja, gas…) mora cela da bude iza leđa jednog korpusa, najmanje 20 mm od njegove bočne stranice (korisnik 27.12.)
const INST_TIP = new Set(["voda", "uticnica", "duo", "trofazna", "tv", "prekidac", "led", "gas", "cev", "ventilacija", "tabla"]), INST_POLA = 4;   // cm: kad je upisana samo sredina, računa se 40 mm levo i desno
export const INST_RAZMAK = 2;
export function instalacijeZida(o, k) {
    if (!o || o.sirenje === false) return [];
    const l = zoneZida(o, k).filter(q => INST_TIP.has(q.tip)).map(q => ({ ime: q.ime || "instalacija", a: q.i1 ?? q.x1, b: q.i2 ?? q.x2, y1: q.y1, y2: q.y2 })), vec = (a, b) => l.some(q => q.a < b + 1 && q.b > a - 1), V = o.poMerenju && o.poMerenju.voda;
    const dod = (ime, x) => { if (x != null && !vec(x, x)) l.push({ ime, a: r1(x - INST_POLA), b: r1(x + INST_POLA), y1: 10, y2: 80 }); };
    if (V && V.zid === k && V.od != null && !vec(V.od, V.do)) { if (V.do - V.od > 1) l.push({ ime: "voda i odvod", a: V.od, b: V.do, y1: 10, y2: 80 }); else dod("voda i odvod", V.od); }
    for (const t of o.instalacije || []) if (t && t.zid === k) dod("instalacija", t.x);
    return l;
}
const zaInst = (inst, t) => inst.filter(q => q.y1 < t.z1 && q.y2 > t.z0).map(q => [r1(q.a - INST_RAZMAK), r1(q.b + INST_RAZMAK)]);
const zaSve = (l, inst, t, maska) => spoji([...zaStranice(l, t, maska), ...zaInst(inst, t)]);
// bočne stranice koje seku instalaciju ili su joj bliže od 20 mm: [{ e, str, ime, mm }]
export function stranaNaInstalaciji(z, red, o) {
    const inst = instalacijeZida(o, z.kljuc), out = []; if (!inst.length) return out;
    for (const e of red) { if (!imaTelo(e) || e.kolona) continue; const t = telo(e, z);
        for (const q of inst) if (q.y1 < t.z1 && q.y2 > t.z0) for (const [x, str] of [[e.x, "leva"], [e.x + e.sirina - ZD, "desna"]]) { const d = r1(Math.max(q.a - x - ZD, x - q.b)); if (d < INST_RAZMAK - 0.05) out.push({ e, str, ime: q.ime, d }); } }
    return out;
}
const zaStranice = (l, t, maska = 0) => spoji(l.filter(q => q.st && Math.min(q.y1, q.tip === "bojler" && q.y2 > t.z0 ? t.z0 : q.y1) < t.z1 && q.y2 > t.z0 && STUPA(q, t.y0, t.y1)).map(q => q.tip === "bojler" ? [q.x1 - maska, q.x2 + maska] : [q.x1, q.x2]));   // maska: mesto i za deko masku uz ormarić oko bojlera
// pomera podele niza korpusa van crvenih zona; ukupna širina ostaje ista. granice(e) = [najmanje, najviše]; mora(e) = [od, do] koje korpus mora da pokrije. Vraća nove širine ili null (nema šta / ne može bolje)
const pamti = new Map();                                                            // isti zid se računa više puta pri svakom crtanju: rezultat se pamti
export function podeleVanZona(niz, zabrana, granice, mora) {
    const kl = JSON.stringify(niz.map(e => [e.x, e.sirina, zabrana(e), granice(e), mora ? mora(e) : 0]));
    if (!pamti.has(kl)) { if (pamti.size > 60) pamti.clear(); pamti.set(kl, nadjiPodele(niz, zabrana, granice, mora)); }
    return pamti.get(kl);
}
function nadjiPodele(niz, zabrana, granice, mora, usko) {     // usko: tek kad drugačije ne može, korpus od 150 do 300 mm
    const n = niz.length, zb = niz.map(zabrana), b0 = [niz[0].x]; niz.forEach(e => b0.push(r1(b0[b0.length - 1] + e.sirina)));
    const udar = (i, x) => x == null ? 0 : (i > 0 && zb[i - 1].some(([a, b]) => x - ZD < b - 1e-6 && x > a + 1e-6) ? 1 : 0) + (i < n && zb[i].some(([a, b]) => x < b - 1e-6 && x + ZD > a + 1e-6) ? 1 : 0);
    const pre = b0.reduce((a, x, i) => a + (i && i < n ? udar(i, x) : 0), 0); if (!pre) return null;
    const gr = niz.map(e => { const [a, b] = granice(e); return usko && b > a ? [Math.min(a, 15), b] : [a, b]; }), mo = niz.map(e => mora ? mora(e) : null), van = (i, x) => mo[i] ? Math.max(0, x - mo[i][0]) : 0, vanD = (i, x) => mo[i] ? Math.max(0, mo[i][1] - x) : 0;
    const K = 600, N1 = 2 * K + 1, cena = new Float64Array(N1).fill(Infinity), izbor = []; let c = cena; c[K] = 0;   // korak 1 mm, najviše 600 mm od prvobitne podele
    for (let i = 1; i <= n; i++) {                                                    // najjeftinija prethodna podela u dozvoljenom opsegu širine (klizni prozor)
        const w0 = niz[i - 1].sirina, lo = Math.ceil((gr[i - 1][0] - w0) * 10 - 1e-6), hi = Math.floor((gr[i - 1][1] - w0) * 10 + 1e-6), nov = new Float64Array(N1).fill(Infinity), p = new Int32Array(N1).fill(-1), red = [];
        const pc = c.map((v, j) => v + (v < Infinity && mo[i - 1] ? van(i - 1, b0[i - 1] + (j - K) / 10) * 1e6 : 0)); let sled = 0, gl = 0;
        for (let j = 0; j < N1; j++) {
            for (; sled < N1 && sled <= j - lo; sled++) if (pc[sled] < Infinity) { while (red.length > gl && pc[red[red.length - 1]] >= pc[sled]) red.pop(); red.push(sled); }
            while (gl < red.length && red[gl] < j - hi) gl++;
            if (gl >= red.length || (i === n && j !== K)) continue;
            const k = j - K, x = b0[i] + k / 10; nov[j] = pc[red[gl]] + Math.abs(k) + (k ? 20 : 0) + (i < n ? udar(i, x) * 1e5 : 0) + (mo[i - 1] ? vanD(i - 1, x) * 1e6 : 0); p[j] = red[gl];
        }
        izbor.push(p); c = nov;
    }
    if (!(c[K] < Infinity)) return usko ? null : nadjiPodele(niz, zabrana, granice, mora, true);
    const ks = [0]; for (let i = n - 1, j = K; i >= 0; i--) { j = izbor[i][j]; ks.unshift(j - K); }
    const ost = ks.reduce((a, k, i) => a + (i && i < n ? udar(i, b0[i] + k / 10) : 0), 0);
    if (ost && !usko) { const u = nadjiPodele(niz, zabrana, granice, mora, true); if (u) { let x = b0[0], uo = 0; u.forEach((w, i) => { x = r1(x + w); if (i < n - 1) uo += udar(i + 1, x); }); if (uo < ost) return u; } }
    return ost < pre ? niz.map((e, i) => r1(e.sirina + (ks[i + 1] - ks[i]) / 10)) : null;
}
const nizoviSusednih = (red, moze) => red.reduce((a, e) => { const n = a[a.length - 1], p = n && n[n.length - 1]; if (!moze(e)) a.push([]); else if (p && Math.abs(p.x + p.sirina - e.x) < 0.05) n.push(e); else a.push([e]); return a; }, []).filter(n => n.length > 1);
export function zoneDonjih(z, o) {
    const l = zoneZida(o, z.kljuc), inst = instalacijeZida(o, z.kljuc); if (!l.length && !inst.length) return;
    const fiokar = e => e.tip === "DONJI" && !e.prazno && e.drawerCount && !e.frontCount && !e.ploca && !e.rerna && !e.ugao && !e.masina, sirok = e => (sirljiv(e) || fiokar(e)) && !e.spojen;
    const moze = e => !e.deko && !e.ugao && !e.stub && !e.kolona && !e.vertFioka && e.tip !== "PLAKAR" && !(e.prazno && !e.maska && !e.sporet), V = o.poMerenju && o.poMerenju.voda;
    for (const n of nizoviSusednih(z.donjiRed, moze)) {
        const sir = podeleVanZona(n, e => imaTelo(e) ? zaSve(l, inst, telo(e, z)) : [], e => NOVA && (!sirok(e) || !slob0(e)) ? [e.sirina, e.sirina] : NOVA ? [Math.min(e.sirina, GRANICE[klasaSirenja(e)][0]), Math.max(e.sirina, najsire(e))] : sirok(e) ? [Math.min(e.sirina, e.hasSink ? 60 : 30), Math.max(e.sirina, e.hasSink ? 120 : 100)] : [e.sirina, e.sirina],
            e => e.hasSink && V && V.zid === z.kljuc && e.x < V.do && e.x + e.sirina > V.od ? [Math.max(V.od, e.x), Math.min(V.do, e.x + e.sirina)] : null);
        if (!sir) continue; let x = n[0].x;
        n.forEach((e, i) => { if (Math.abs(sir[i] - e.sirina) > 0.04) promeniSirinu(e, sir[i], true, true); e.x = r1(x); x += sir[i]; });
    }
    if (NOVA && inst.length) skloniSaInstalacija(z, o, inst, V);
}
// kad pomeranje spoja nije dovoljno: širina se prebacuje sa jednog korpusa na drugi (sve između se pomeri), susedni korpusi menjaju mesta, a slepi ugaoni se odmiče od ugla do 50 mm
const UGAO_NAJMANJE = 95;   // cm: slepi ugaoni sa vratima od 300 mm
function skloniSaInstalacija(z, o, inst, V) {
    const red = z.donjiRed, sme = e => smeSire(e) && slob0(e) && !e.ugao, tel = new Map(red.map(e => [e, imaTelo(e) && !e.kolona ? zaInst(inst, telo(e, z)) : []])), poc0 = red.length ? red[0].x : 0;
    const zb = l => l.reduce((a, e) => a + e.s, 0), pre = new Map(red.map(e => [e, e.x])), pokriva = (V && V.zid === z.kljuc && V.do - V.od > 1) ? V : null;
    const cena = (l, poc) => { let x = poc, c = 0; for (const { e, s } of l) { const t = tel.get(e), k = r1(x + s); for (const [a, b] of t) { if (x < b - 1e-6 && x + ZD > a + 1e-6) c += 1000 + 100 * Math.min(b - x, x + ZD - a); if (k - ZD < b - 1e-6 && k > a + 1e-6) c += 1000 + 100 * Math.min(b - k + ZD, k - a); }
            const p = Math.abs(x - pre.get(e)); if (e.stub && p > 0.05) return Infinity; if (e._moj) { if (p > 5.05) return Infinity; c += p * 10; } c += p + Math.abs(s - e.sirina) * 0.5;
            if (e.hasSink && pokriva) c += 300 * (Math.max(0, x - Math.max(pokriva.od, pre.get(e))) + Math.max(0, Math.min(pokriva.do, pre.get(e) + e.sirina) - k)); x = k; } return c; };
    let l = red.map(e => ({ e, s: e.sirina, u: e.odUgla || 0 })), poc = poc0, naj = cena(l, poc); if (naj < 1000) return;
    const uzU = (q, i) => (q[i - 1] && q[i - 1].e.ugao) || (q[i + 1] && q[i + 1].e.ugao), fi = e => e.drawerCount && !e.frontCount;
    for (let krug = 0; krug < 6 && naj >= 1000; krug++) { let bolji = null;
        const proba = (q, p) => { const c = cena(q, p); if (c < naj - 0.01 && (!bolji || c < bolji.c)) bolji = { q, p, c }; };
        const redovi = [l]; for (let i = 0; i < l.length - 1; i++) { const a = l[i].e, b = l[i + 1].e; if (!sme(a) || !sme(b) || a.hasSink || b.hasSink || a.ploca || b.ploca || a.instalacija && b.instalacija) continue; const q = l.slice(); q[i] = l[i + 1]; q[i + 1] = l[i]; if (fi(q[i].e) && uzU(q, i) || fi(q[i + 1].e) && uzU(q, i + 1)) continue; redovi.push(q); }
        for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1]; if (!sme(a.e) || !sme(b.e) || klasaSirenja(a.e) !== "vrata" || klasaSirenja(b.e) !== "vrata" || a.s + b.s > 80.05) continue; redovi.push([...l.slice(0, i), { ...a, s: r1(a.s + b.s) }, ...l.slice(i + 2)]); }   // dva uska korpusa sa vratima postaju jedan
        for (const r of redovi) { if (r !== l) proba(r, poc);
            const fl = r.map((q, i) => i).filter(i => sme(r[i].e)), G = r.map(q => sme(q.e) ? granicaE(q.e) : null);
            for (const i of fl) { for (const k of fl) { if (i === k) continue; for (let d = 0.5; d <= 30; d += 0.5) { if (r[i].s - d < G[i][0] - 0.01 || r[k].s + d > G[k][1] + 0.01) break; const q = r.slice(); q[i] = { ...r[i], s: r1(r[i].s - d) }; q[k] = { ...r[k], s: r1(r[k].s + d) }; proba(q, poc); } }
                r.forEach((g, k) => { if (!g.e.ugao || g.e.ugaoL || !slob0(g.e)) return; const L = g.e.slepoDesno === false, uzStub = stubDoUgla(r.map(q => q.e), g.e); for (let d = 0.5; !uzStub && d <= KORAK_UGLA - g.u + 0.01; d += 0.5) { if (r[i].s - d < G[i][0] - 0.01) break; const q = r.slice(); q[i] = { ...r[i], s: r1(r[i].s - d) }; q[k] = { ...g, u: r1(g.u + d) }; proba(q, L ? r1(poc + d) : poc); }
                    for (let d = 0.5; d <= g.s - UGAO_NAJMANJE + 0.01; d += 0.5) { if (r[i].s + d > G[i][1] + 0.01) break; const q = r.slice(); q[i] = { ...r[i], s: r1(r[i].s + d) }; q[k] = { ...g, s: r1(g.s - d) }; proba(q, poc); } }); } }
        if (!bolji) break; l = bolji.q; poc = bolji.p; naj = bolji.c; }
    let x = poc; for (const { e, s, u } of l) { if (Math.abs(s - e.sirina) > 0.04) promeniSirinu(e, s, true, true); if (e.ugao && u !== (e.odUgla || 0)) { e.slepoCm = okr1((e.slepoCm || 60) - (u - (e.odUgla || 0))); e.odUgla = u; } e.x = r1(x); x += s; }
    red.splice(0, red.length, ...l.map(q => q.e));
}
function postaviSirine(z, o, n, sir) {                                    // nove širine niza visećih (ukupno isto), ključevi x0 ostaju
    let x = n[0].x;
    n.forEach((e, i) => { const g = Math.abs(sir[i] - e.sirina) > 0.04 ? gornjiEl(o, sir[i], r1(x), false) : e; if (g !== e) { for (const k of ["zid", "x0", "uzUgao", "doProzora", "spojen", "podeljen"]) if (e[k] !== undefined) g[k] = e[k]; z.gornjiRed.splice(z.gornjiRed.indexOf(e), 1, g); } g.x = r1(x); x += sir[i]; });
}
// ===== Kosina iz MIST Merenja (korak 5b, odluke korisnika 23.12.2026.): viseći prati kosinu, lajsna ide ukoso, niža strana korpusa najmanje 200 mm, boksevi staju pre kosine =====
// o.kosine = { A: [{ o, x1, x2, h1, h2 }] } (cm od poda, razmak uračunat); e.kos = { l, d } = visina korpusa na levoj i desnoj ivici (e.visina = veća)
export const KOSI_MIN = 20;
export const kosineZida = (o, k) => (o && o.kosine && o.kosine[k]) || [];
// linija kosine iznad dela [a, b]: visina od poda u tački x (lajsna: umanjeno za debljinu lajsne); null = tu nema kosine
function linijaKosine(l, a, b, lajsna = true) {
    const t = l.filter(q => q.x1 < b - 0.01 && q.x2 > a + 0.01); if (!t.length) return null;
    return x => Math.min(...t.map(q => { const m = (q.h2 - q.h1) / (q.x2 - q.x1); return q.h1 + m * (x - q.x1) - (lajsna ? DEKO_LAJSNA_DEB * Math.hypot(1, m) : 0); }));
}
// donja ivica police i (od dna korpusa): čist razmak je svuda isti – od podnice do police, između polica i do plafona (29.12.)
export const donjaIvicaPolice = (H, n, i, D = 1.8, od = 0) => od + D + (H - od - 2 * D - n * D) / (n + 1) * (i + 1) + D * i;
export const visinaPolica = e => e.kos ? Math.min(e.kos.l, e.kos.d) : e.visina;   // police samo ispod niže strane
// podela visećih se pomera na prelom (gde kosina počinje da seče), da ravni ostanu ravni
function prelomiKosine(z, o) {
    const l = kosineZida(o, z.kljuc); if (!l.length || o.gornji === false) return;
    const T = z.vrhVisecih || (STANDARD.boksevi && !z.bezB ? vrhKuhinje() : gornjiDno() + STANDARD.gornjiVisina), pr = [];
    for (const q of l) { const m = (q.h2 - q.h1) / (q.x2 - q.x1), k = x => q.h1 + m * (x - q.x1) - DEKO_LAJSNA_DEB * Math.hypot(1, m);
        if (k(q.x1) < T) pr.push(q.x1); if (k(q.x2) < T) pr.push(q.x2); if (m) { const x = q.x1 + (T - k(q.x1)) / m; if (x > q.x1 && x < q.x2) pr.push(m < 0 ? Math.floor(x * 10) / 10 : Math.ceil(x * 10) / 10); } }
    for (const n of nizoviSusednih(z.gornjiRed, menjaSirinuGornjeg)) {
        const s = n.map(e => e.sirina), poc = n[0].x, iv = i => r1(poc + s.slice(0, i).reduce((a, b) => a + b, 0)), stalne = new Set();
        for (const b of pr.sort((a, c) => a - c)) { if (b <= poc + 0.05 || b >= iv(n.length) - 0.05) continue;
            const kand = []; for (let i = 1; i < n.length; i++) { const p = r1(b - iv(i)); if (!stalne.has(i) && s[i - 1] + p >= 29.95 && s[i] - p >= 29.95 && s[i - 1] + p <= GORNJI_MAX && s[i] - p <= GORNJI_MAX) kand.push([Math.abs(p), i, p]); }
            if (!kand.length) continue; const [, i, p] = kand.sort((a, c) => a[0] - c[0])[0]; s[i - 1] = r1(s[i - 1] + p); s[i] = r1(s[i] - p); stalne.add(i); }
        if (stalne.size) postaviSirine(z, o, n, s);
    }
}
// pre bokseva: viseći iznad kojih ceo boks ne staje ostaju bez boksa
function boksDoKosine(z, o) {
    const l = kosineZida(o, z.kljuc); if (!l.length) return;
    for (const g of z.gornjiRed) if (!g.deko && !g.boks) { const k = linijaKosine(l, g.x, g.x + g.sirina); if (k && Math.min(k(g.x), k(g.x + g.sirina)) < vrhKuhinje() - 0.05) g.podKosinom = true; }
}
const novaMaska = (z, x, ost) => ({ deko: true, gornjiDeko: true, tip: "DEKO", naziv: "Bočna deko maska (gornji)", vrsta: "Bočna deko maska", sirina: DEKO, x: r1(x), zid: z.kljuc, zOd: gornjiDno(), dubina: STANDARD.gornjiDubina, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1, ...ost });
function zakosiGornje(z, o, boks) {
    z.porukeKosine = []; const l = kosineZida(o, z.kljuc); if (!l.length) return;
    const dole = v => Math.floor(v * 10 + 1e-6) / 10, praz = [], vise = e => e.zOd ?? gornjiDno(), ob = e => e.oznakaK || e.naziv;
    if (boks) {
        const pod = z.gornjiRed.filter(g => g.podKosinom), menja = g => menjaSirinuGornjeg(g) || g.bojler;
        for (const b of z.gornjiRed.filter(g => g.boks)) {                    // boks ne prelazi iznad visećih ispod kosine
            let del = [[b.x, b.x + b.sirina]]; for (const g of pod) del = del.flatMap(([a, c]) => g.x < c - 0.05 && g.x + g.sirina > a + 0.05 ? [[a, g.x], [g.x + g.sirina, c]].filter(([p, q]) => q - p > 0.05) : [[a, c]]);
            const [a, c] = del.sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0] || [0, 0]; if (c - a < 15) { z.gornjiRed.splice(z.gornjiRed.indexOf(b), 1); continue; }
            if (c - a < b.sirina - 0.05) { b.x = r1(a); b.sirina = r1(c - a); b.naziv = `Boks ${b.sirina}`; }
        }
        for (const g of pod) if (menja(g) && !g.visinaRucna) g.visina = r1(vrhKuhinje() - vise(g));
        for (const g of pod) if (menja(g) && g.sirina > 17) for (const s of ["L", "D"]) {   // vidljiva strana dubljeg boksa: deko maska između boksa i visećeg
            const iv = s === "L" ? g.x : r1(g.x + g.sirina); if (!z.gornjiRed.some(b => b.boks && Math.abs((s === "L" ? b.x + b.sirina : b.x) - iv) < 0.1)) continue;
            z.gornjiRed.push(novaMaska(z, s === "L" ? iv : iv - DEKO, { naziv: "Bočna deko maska (viseći i boks)", visina: r1(vrhKuhinje() - gornjiDno() + DEKO_LAJSNA_DEB), dubina: STANDARD.boksDubina, visinaRucna: 1, bojlerMaska: true })); g.sirina = r1(g.sirina - DEKO); if (s === "L") g.x = r1(g.x + DEKO); g.naziv = g.naziv.replace(/\d+(\.\d+)?(?!.*\d)/, String(g.sirina)); }
    }
    // ostatak uži od 150 mm do mesta gde je niža strana 200 mm preuzima susedni viseći na višoj strani
    for (const g of [...z.gornjiRed]) { if (!menjaSirinuGornjeg(g) || g.bojler) continue; const k = linijaKosine(l, g.x, g.x + g.sirina); if (!k) continue;
        const dno = vise(g), v = x => Math.min(dno + g.visina, k(x)) - dno, a = v(g.x), b = v(g.x + g.sirina); if (Math.min(a, b) >= KOSI_MIN - 0.05 || Math.max(a, b) < KOSI_MIN) continue;
        const des = a >= b; let w = 0; while (w < 15 && v(des ? g.x + w + 0.1 : g.x + g.sirina - w - 0.1) >= KOSI_MIN) w = r1(w + 0.1);
        const s = w > 0.5 && w < 15 && z.gornjiRed.find(q => menjaSirinuGornjeg(q) && !q.bojler && Math.abs(des ? q.x + q.sirina - g.x : g.x + g.sirina - q.x) < 0.1); if (!s || s.sirina + w > GORNJI_MAX) continue;
        s.x0 = s.x0 ?? Math.round(s.x); g.x0 = g.x0 ?? Math.round(g.x); s.sirina = r1(s.sirina + w); if (!des) s.x = r1(s.x - w); g.sirina = r1(g.sirina - w); if (des) g.x = r1(g.x + w);
        if (!s.otvoren) { s.frontCount = s.sirina >= 60 ? 2 : 1; s.naziv = s.naziv.replace(/dvokrilni|jednokrilni/, s.sirina >= 60 ? "dvokrilni" : "jednokrilni"); } s.naziv = s.naziv.replace(/\d+(\.\d+)?(?!.*\d)/, String(s.sirina));
    }
    for (const g of [...z.gornjiRed]) {
        if (g.boks || g.prozorDno) continue;
        const k = linijaKosine(l, g.x, g.x + g.sirina, !g.deko || !!(g.prozorMaska && !g.bojlerMaska)); if (!k) continue;
        const dno = vise(g), T = dno + g.visina, vis = x => Math.min(T, k(x)) - dno, izbaci = () => { z.gornjiRed.splice(z.gornjiRed.indexOf(g), 1); praz.push([g.x, g.x + g.sirina]); };
        let a = vis(g.x), b = vis(g.x + g.sirina); if (Math.min(a, b) > g.visina - 0.05) continue;
        if (g.deko) { if (Math.min(a, b) < 5) { z.gornjiRed.splice(z.gornjiRed.indexOf(g), 1); continue; } }
        else if (Math.min(a, b) < KOSI_MIN - 0.05) {
            if (g.iznadProzora) { izbaci(); continue; }
            if (!menjaSirinuGornjeg(g) || g.bojler) { if (!g.iznadFrizidera) { g.kosinaSmeta = true; z.porukeKosine.push(`${z.naziv}: ${g.naziv} ne staje pod kosinu – niža strana bi bila ${Math.max(0, Math.round(Math.min(a, b) * 10))} mm.`); } else g.kosinaSmeta = true; continue; }
            if (Math.max(a, b) < KOSI_MIN) { izbaci(); continue; }
            let w = 0; const x0 = g.x, x1 = r1(g.x + g.sirina), des = a >= b; while (w + 0.1 <= g.sirina && vis(des ? x0 + w + 0.1 : x1 - w - 0.1) >= KOSI_MIN) w = r1(w + 0.1);   // skraćen tačno do mesta gde je niža strana 200 mm
            if (w < 15) { izbaci(); continue; }
            praz.push(des ? [x0 + w, x1] : [x0, x1 - w]); g.x0 = g.x0 ?? Math.round(x0); g.x = des ? x0 : r1(x1 - w); g.sirina = w; g.frontCount = g.otvoren ? 0 : w >= 60 ? 2 : 1; g.naziv = g.naziv.replace(/dvokrilni|jednokrilni/, w >= 60 ? "dvokrilni" : "jednokrilni").replace(/\d+(\.\d+)?(?!.*\d)/, String(w)); a = vis(g.x); b = vis(g.x + w);
        }
        g.kos = { l: dole(a), d: dole(b) }; g.visina = Math.max(g.kos.l, g.kos.d); if (!g.deko) g.podKosinom = true; if (g.kos.l === g.kos.d) delete g.kos;
        if (!g.deko) { if (g.kos && !/\(kosi\)/.test(g.naziv)) g.naziv += " (kosi)"; g.shelfCount = Math.min(g.shelfCount || 0, Math.max(0, Math.floor((visinaPolica(g) - 1.8) / 21.8) - 1)); }
    }
    // prazno mesto ispod niskog dela kosine: završna maska na vidljivu stranu poslednjeg visećeg, a maske koje više nemaju uz šta da stoje se uklanjaju
    const sp = spoji(praz.sort((p, q) => p[0] - q[0])), uz = (x, q) => !q.deko && !q.boks && (Math.abs(q.x - x) < 0.1 || Math.abs(q.x + q.sirina - x) < 0.1);
    for (const [p, q] of sp) {
        for (const m of z.gornjiRed.filter(m => m.deko && !m.prozorMaska && !m.prozorDno && m.x > p - 2 && m.x + m.sirina < q + 2 && !z.gornjiRed.some(g => uz(m.x, g) || uz(m.x + m.sirina, g)))) z.gornjiRed.splice(z.gornjiRed.indexOf(m), 1);
        for (const [iv, x] of [[p, p], [q, q - DEKO]]) { const g = z.gornjiRed.find(g => uz(iv, g)); if (!g || z.gornjiRed.some(m => m.deko && !m.prozorDno && Math.abs(m.x - x) < 1.7)) continue;
            const k = linijaKosine(l, x, x + DEKO, false), T = g.visina + DEKO_LAJSNA_DEB, m = { l: dole(Math.min(T, (k ? k(x) : 1e9) - vise(g))), d: dole(Math.min(T, (k ? k(x + DEKO) : 1e9) - vise(g))) };
            if (Math.min(m.l, m.d) > 5) z.gornjiRed.push(novaMaska(z, x, { visina: Math.max(m.l, m.d), zOd: vise(g), dubina: g.dubina, bojlerMaska: true, ...(m.l !== m.d ? { kos: m } : {}) })); }
    }
    for (const m of z.gornjiRed.filter(m => m.prozorDno)) { const u = z.gornjiRed.filter(g => g.iznadProzora && !g.deko && !g.boks && g.x < m.x + m.sirina && g.x + g.sirina > m.x);   // donja maska iznad prozora samo ispod visećih koji su ostali
        if (!u.length) { if (sp.length) z.gornjiRed.splice(z.gornjiRed.indexOf(m), 1); continue; }
        if (!sp.length) continue; const a = Math.max(m.x, Math.min(...u.map(g => g.x)) - DEKO), b = Math.min(m.x + m.sirina, Math.max(...u.map(g => g.x + g.sirina)) + DEKO); m.x = r1(a); m.sirina = r1(b - a); }
    z.gornjiRed.sort((p, q) => p.x - q.x);
    if (sp.length) z.porukeKosine.push(`${z.naziv}: ispod niskog dela kosine nema visećih (${sp.map(([p, q]) => `${Math.round(p * 10)}–${Math.round(q * 10)} mm od levog ugla`).join(", ")}), jer bi niža strana bila manja od ${KOSI_MIN * 10} mm.`);
    // donji i visoki se ne seku: samo upozorenje koliko fali
    for (const e of z.donjiRed) { const k = linijaKosine(l, e.x, e.x + e.sirina, false); if (!k || (e.prazno && !e.frizRam && !e.sporet && !e.maska)) continue;
        const vrh = e.frizRam ? vrhKuhinje() + DEKO_LAJSNA_DEB : e.tip === "PLAKAR" || e.visoki || e.kolona ? STANDARD.nogice + e.visina + DEKO_LAJSNA_DEB : STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina, f = vrh - Math.min(k(e.x), k(e.x + e.sirina));
        if (f > 0.05) { e.kosinaSmeta = true; if (!e.deko) z.porukeKosine.push(`${z.naziv}: ${e.naziv} ne staje pod kosinu – fali ${Math.ceil(f * 10)} mm visine.`); } }
}
function zoneGornjih(z, o) {
    const l = zoneZida(o, z.kljuc), inst = instalacijeZida(o, z.kljuc); if (!l.length && !inst.length || o.gornji === false) return;
    for (const n of nizoviSusednih(z.gornjiRed, menjaSirinuGornjeg)) {
        const zabrana = maska => e => { const t = telo(e, z); return zaSve(l, inst, { ...t, z1: Math.max(t.z1, z.vrhVisecih || 0) }, maska); };
        const podela = maska => podeleVanZona(n, zabrana(maska), e => [Math.min(e.sirina, 30), Math.max(e.sirina, GORNJI_MAX)]);
        const smeta = s => { let x = n[0].x, b = 0; n.forEach((e, i) => { const zb = zabrana(0)(e), x2 = r1(x + (s ? s[i] : e.sirina)); for (const [q, da] of [[x, i > 0], [x2 - ZD, i < n.length - 1]]) if (da && zb.some(([c, d]) => q < d - 1e-6 && q + ZD > c + 1e-6)) b++; x = x2; }); return b; };
        let sir = podela(DEKO); if (smeta(sir)) { const bez = podela(0); if (smeta(bez) < smeta(sir)) sir = bez; }   // prvo sa mestom za deko maske; ako tako ne može, bez njega
        if (sir) postaviSirine(z, o, n, sir);
    }
}
// Bojler iza visećih (odluka 10): odmah ormarić oko njega – bez leđa, dna i polica, dovoljno dubok i visok da se bojler sakrije
function ormaricBojlera(z, o) {
    const vrhMax = Number(o.visinaProstora) > 0 ? Number(o.visinaProstora) - MONTAZA_GORE - DEKO_LAJSNA_DEB : Infinity;
    for (const q of zoneZida(o, z.kljuc).filter(e => e.tip === "bojler")) {
        const d = z.donjiRed.find(e => imaTelo(e) && e.tip === "DONJI" && q.y1 < telo(e, z).z1 && q.y2 > telo(e, z).z0 && e.x < q.x2 && e.x + e.sirina > q.x1);
        if (d) { d.instalacija = true; d.shelfCount = 0; d.bojlerIza = q.o; }     // mali bojler iza donjeg korpusa: bez lesonita i polica
        if (q.y2 <= gornjiDno() + 0.05) continue;
        const g = z.gornjiRed.find(e => imaTelo(e) && !e.boks && e.x + ZD <= q.x1 + 0.05 && e.x + e.sirina - ZD >= q.x2 - 0.05);
        if (!g || g.ugao || g.aspirator || g.iznadProzora || g.iznadFrizidera) continue;
        const dno = g.zOd ?? gornjiDno();
        Object.assign(g, { bojler: q.o, shelfCount: 0, led: false, ledM: 0, otvoren: false, staklo: false, odZida: 0, frontCount: g.sirina >= 60 ? 2 : 1, naziv: `Ormarić oko bojlera ${g.sirina}`, vrsta: "Gornji oko bojlera",
            visina: r1(Math.min(vrhMax, Math.max(dno + g.visina, z.vrhVisecih || 0, q.y2 + ZD)) - dno), dubina: r1(Math.max(g.dubina, q.d1 - 0.3, STANDARD.boksevi && !z.bezB ? STANDARD.boksDubina : 0)) });
        g.visinaRucna = g.visina;
        maskeBojlera(z, g, q);
    }
}
// Dublji ormarić oko bojlera: deko maska na svakoj strani koja se vidi pored plićeg suseda (izbor korisnika 23.12.2026.). Postojeća maska na toj strani samo dobija dubinu i visinu ormarića; nova uzima 18 mm od ormarića
function maskeBojlera(z, g, q) {
    const blizu = (a, b) => Math.abs(a - b) < 0.5; g.x0 = g.x0 ?? Math.round(g.x);
    const mere = { zOd: g.zOd ?? gornjiDno(), visina: r1(g.visina + DEKO_LAJSNA_DEB), dubina: g.dubina, visinaRucna: r1(g.visina + DEKO_LAJSNA_DEB), bojlerMaska: true };
    for (const s of ["L", "D"]) {
        const ivica = s === "L" ? g.x : r1(g.x + g.sirina), uz = e => blizu(s === "L" ? e.x + e.sirina : e.x, ivica);
        if (s === "L" ? ivica < 1.5 : ivica > z.duzina - 1.5) continue;                                  // do zida: strana se ne vidi
        if (z.donjiRed.some(e => uz(e) && (e.tip === "PLAKAR" || (e.deko && e.visoki)))) continue;       // visoki element ili maska frižidera već pokriva stranu
        const m = z.gornjiRed.find(e => e.deko && !e.prozorDno && !e.prednjaMaska && uz(e)); if (m) { Object.assign(m, mere); continue; }
        if (z.gornjiRed.some(e => !e.deko && e !== g && uz(e) && e.dubina >= g.dubina - 0.5 && (e.zOd ?? gornjiDno()) <= mere.zOd + 0.5 && (e.zOd ?? gornjiDno()) + e.visina >= mere.zOd + g.visina - 0.5)) continue;   // sused je isto dubok i visok
        const mesta = s === "L" ? q.x1 - ZD - g.x : g.x + g.sirina - ZD - q.x2;
        if (mesta < DEKO - 0.05) { (g.bezMaske = g.bezMaske || []).push([s === "L" ? "leve" : "desne", r1(DEKO - mesta)]); continue; }
        z.gornjiRed.push({ deko: true, gornjiDeko: true, tip: "DEKO", naziv: "Bočna deko maska (gornji)", vrsta: "Bočna deko maska", sirina: DEKO, x: r1(s === "L" ? ivica : ivica - DEKO), zid: z.kljuc, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1, ...mere });
        g.sirina = r1(g.sirina - DEKO); if (s === "L") g.x = r1(g.x + DEKO);
    }
    g.naziv = `Ormarić oko bojlera ${g.sirina}`; g.frontCount = g.sirina >= 60 ? 2 : 1;
    z.gornjiRed.sort((a, b) => a.x - b.x);
}
// rupe u leđima, police i ono što ostaje u crvenoj zoni; sve po konačnom rasporedu (i ručnom). Vraća poruke
function primeniZone(zidovi, o) {
    const out = [], mmT = v => Math.round(v * 10), vise = zidovi.length > 1;
    if (!o.zone) return out;
    for (const z of zidovi) for (const [red, sl] of [[z.donjiRed, "D"], [z.gornjiRed, "G"]]) { const brojni = red.filter(e => !e.deko); for (const e of red) {
        delete e.otvori; delete e.policePomak; delete e.uZoni;
        const l = zoneZida(o, z.kljuc); if (!l.length) continue;
        if (e.kolona || e.vrataPoVisini) { for (const q of l.filter(q => q.x1 < e.x + e.sirina && q.x2 > e.x && q.y1 < STANDARD.nogice + e.visina)) out.push(`${vise ? z.kljuc : ""}${sl}${brojni.indexOf(e) + 1} (${e.naziv}): iza je ${q.ime} ${q.o}, od ${mmT(q.y1)} do ${mmT(q.y2)} mm od poda – proverite uređaj, police i leđa.`); if (e.kolona) continue; }
        if (!imaTelo(e)) continue;
        const ime = `${vise ? z.kljuc : ""}${sl}${brojni.indexOf(e) + 1}`, t = telo(e, z), a = e.x, b = e.x + e.sirina, ima = (q, x1, x2, z1, z2, y0, y1) => q.x1 < x2 - 0.01 && q.x2 > x1 + 0.01 && q.y1 < z2 - 0.01 && q.y2 > z1 + 0.01 && STUPA(q, y0, y1), kaz = q => `${q.ime} ${q.o}`;
        const losa = (tekst, q) => { e.uZoni = true; out.push(`${ime} (${e.naziv}): ${tekst} ${kaz(q)}.`); };
        for (const q of l.filter(q => q.st)) for (const [x, s] of [[a, "leva"], [b - ZD, "desna"]]) if (ima(q, x, x + ZD, t.z0, e.kos ? t.z0 + (s === "leva" ? e.kos.l : e.kos.d) : t.z1, t.y0, t.y1)) { losa(`${s} stranica je u crvenoj zoni –`, q); }
        const bezLedja = e.instalacija || e.bojler || !STANDARD.lesonitSvi && (e.hasSink || e.rerna);
        for (const q of l.filter(q => ima(q, a, b, t.z0, t.z1, t.y0 - 0.3, t.y0) && !bezLedja)) {
            if (q.le === "otvor") (e.otvori = e.otvori || []).push({ o: q.o, ime: q.ime, x1: r1(Math.max(q.x1, a) - a), x2: r1(Math.min(q.x2, b) - a), y1: r1(Math.max(q.y1, t.z0) - t.z0), y2: r1(Math.min(q.y2, t.z1) - t.z0) });
            else if (q.le === "ne" && q.tip !== "bojler") losa("korpus sa leđima ovde ne može, iza je", q);
        }
        // police: dubina ostaje, pomera se samo visina (najbliže slobodno mesto, pri istom rastojanju na gore), najmanje 80 mm od dna, vrha i druge police
        const n = Math.round(e.shelfCount || 0);
        if (n && !(e.drawerCount && !e.frontCount) && !e.vrataPoVisini && !e.rerna && !imaNisuA(e)) {
            const zp = l.filter(q => q.po && q.tip !== "bojler" && ima(q, a + ZD, b - ZD, t.z0, t.z1, t.y0, t.y1)), mesta = [], pom = [];
            if (zp.length) { for (let i = 0; i < n; i++) { const v = t.z0 + donjaIvicaPolice(visinaPolica(e), n, i, ZD), m = najblize([...zp.map(q => [q.y1, q.y2]), ...mesta.map(y => [y - 8, y + ZD + 8])], v, ZD, t.z0 + ZD + 8, t.z0 + visinaPolica(e) - ZD - 8);
                    if (m == null) losa("za policu nema slobodnog mesta, smeta", zp[0]); mesta.push(m ?? v); pom.push(Math.round(((m ?? v) - v) * 100) / 100); }
                if (pom.some(p => p)) { e.policePomak = pom; } }
        }
        if ((e.drawerCount && !e.frontCount) || (e.rerna && e.tip === "DONJI")) { const kraj = t.y1 - klizacFioke(e) / 10, q = l.find(q => ima(q, a + ZD, b - ZD, t.z0 + ZD, t.z1, kraj, t.y1)); if (q) losa("fioka udara u", q); }
        if (e.instalacija && !e.rerna && e.tip === "DONJI") { const q = l.find(q => q.po && ima(q, a + ZD, b - ZD, t.z0 + ZD, t.z0 + ZD + 10, t.y0, t.y0 + ZD)); if (q) losa("rasponka dole pozadi udara u", q); }
        for (const [str, mm] of e.bezMaske || []) out.push(`${ime} (${e.naziv}): nema mesta za deko masku sa ${str} strane (fali ${mmT(mm)} mm).`);
        if (e.bojler) { const q = l.find(x => x.o === e.bojler); if (q.y1 < t.z0 - 0.05) out.push(`${ime} (${e.naziv}): bojler ${q.o} viri ${mmT(t.z0 - q.y1)} mm ispod visećih.`); if (q.y2 + ZD > t.z1 + 0.05) losa(`do plafona nema dovoljno visine (fali ${mmT(q.y2 + ZD - t.z1)} mm) –`, q); }
    } }
    for (const z of zidovi) for (const q of zoneZida(o, z.kljuc).filter(q => q.tip === "bojler" && q.y2 > gornjiDno() + 0.05)) if (o.gornji !== false && !z.gornjiRed.some(g => g.bojler === q.o)) out.push(`${z.naziv}: oko bojlera ${q.o} ne može ormarić u ovom rasporedu.`);
    return [...new Set(out)];
}
// L ugaoni (o.ugaoL = ["d:A|B", "g:A|B", …]): ugaoni korpus dobija ceo L, a korpus na drugom zidu ostaje u redu kao njegov krak (iste mere na oba zida)
function spojiL(zidovi, o) {
    const por = [];
    for (const u of ugloviPlana(zidovi)) for (const red of ["d", "g"]) { if (!(o.ugaoL || []).includes(`${red}:${u.z.kljuc}|${u.s.kljuc}`)) continue;
        const q = parUgla(u, red, o); if (q.razlog) { por.push(`L ugaoni (${u.z.naziv} / ${u.s.naziv}) nije spojen: ${q.razlog}`); continue; }
        const { O, N, desno, ugao: e, krak: k, kraj } = q, T = z => red === "d" ? plociceIzaZida(z.kljuc) : 0, g = desno ? O.duzina - e.x - e.sirina : e.x;
        const nap = red === "d" ? [napredPush(O.kljuc), napredPush(N.kljuc)] : [0, 0], l = { desno, b: r1(kraj - T(O)), ...(nap[0] || nap[1] ? { nap } : {}), krak: r1(0.3 + nap[1] + (k.dubina || (red === "d" ? STANDARD.donjiDubina : STANDARD.gornjiDubina)) + T(N) - g) };
        if (e.sirina - l.krak < 15 || l.b - nap[0] - e.dubina - 2.6 < 15) { por.push(`L ugaoni (${u.z.naziv} / ${u.s.naziv}) nije spojen: vrata bi bila uža od 150 mm.`); continue; }
        const cuvaj = x => ({ naziv: x.naziv, frontCount: x.frontCount, shelfCount: x.shelfCount, drawerCount: x.drawerCount });
        e.ugaoLPre = cuvaj(e); k.ugaoLPre = cuvaj(k);
        e.ugaoL = l; e.naziv = `${red === "g" ? "Gornji L" : "L"} ugaoni ${Math.round(e.sirina * 10)} × ${Math.round(l.b * 10)}`; e.frontCount = 1;
        k.ugaoLKrak = { zid: O.kljuc, b: l.b, ...(l.nap ? { nap: l.nap } : {}), dub: e.dubina, levo: N === u.s }; k.naziv = `Krak L ugaonog ${Math.round(k.sirina * 10)}`; k.frontCount = 1; k.shelfCount = 0; }
    return por;
}
function zavrsi(zidovi, o, rucno) {
    for (const z of zidovi) for (const e of [...z.donjiRed, ...(z.gornjiRed || [])]) { if (e.ugaoLPre) { Object.assign(e, e.ugaoLPre); delete e.ugaoLPre; } delete e.ugaoL; delete e.ugaoLKrak; }   // L ugaoni se svaki put slaže iznova (spojiL)
    for (const z of zidovi) z.donjiRed.forEach(e => { if (e.tip === "DONJI" || e.tip === "PLAKAR") e.kanta = !!(o.kanta && e.hasSink); });   // ugradna kanta za đubre (izbor korisnika): u korpusu sudopere → okov
    for (const z of zidovi) { const dk = korpusDubinaZida(z.kljuc); if (dk < STANDARD.donjiDubina) z.donjiRed.forEach(e => { if (!e.kolona && e.tip !== "PLAKAR" && !e.visoki && !e.vertFioka && (e.dubina || STANDARD.donjiDubina) > dk) e.dubina = dk; }); }   // uža strana: plići korpusi tog zida
    for (const z of zidovi) for (const e of z.donjiRed) { delete e.umanjen; if (!(STANDARD.umanjenje > 0) || e.tip !== "DONJI" || e.kolona || e.stub || e.masina || e.prazno || e.deko || e.vertFioka) continue;
        const d = Math.max(30, r1(korpusDubinaZida(z.kljuc) - STANDARD.umanjenje)); e.umanjen = true; if (!e.dubinaRucna && (e.dubina || STANDARD.donjiDubina) > d) e.dubina = d; }   // ručno upisana dubina ostaje, front je u ravni sa ostalima
    postaviHod(zidovi);
    const L = zidovi.length > 1;
    const bz = o.bokseviZid && o.bokseviZid !== "svi" ? [o.bokseviZid] : Array.isArray(o.bokseviZidovi) && o.bokseviZidovi.length ? o.bokseviZidovi : null;   // izbor u ⚙ Raspored ima prednost nad merama
    const nz = z => bezVisecih(o, z.kljuc), imaBoks = z => !!z && STANDARD.boksevi && !nz(z) && (!bz || bz.includes(z.kljuc));   // boksevi samo na izabranim zidovima
    for (const z of zidovi) for (const q of ["ugaoBezBokseva", "krajBezBokseva", "ugaoBezBoksevaK", "krajBezBoksevaP", "boksDoZida", "boksDoZidaK", "podBoksomPocetak", "podBoksomKraj", "viseciNizi", "boksUgaoP", "boksUgaoK", "ugaoMaskaKratka"]) z[q] = false;
    // susedni zid bez bokseva (izbor o.boksUgao): "ispod" – boksevi idu do zida, svi viseći tog zida ostaju ispod; "ugaoni" – nizak je samo viseći u uglu; "front" – boksevi staju na frontu visećih (do vrha)
    const boksUgao = STANDARD.boksevi && ["ispod", "ugaoni"].includes(o.boksUgao) ? o.boksUgao : "front";
    // po uglu: z i s susedni zidovi; „drugi“ = slepi je na s, pa red zida z staje pre ugla (K = isti slučaj na kraju / početku zida)
    for (const { z, s, drugi } of ugloviPlana(zidovi)) {
        if (nz(z) || nz(s)) { if (imaBoks(z)) z.boksDoZidaK = true; if (imaBoks(s)) s.boksDoZida = true; continue; }   // uz nizak zid red ide do kraja
        // maska ispod bokseva pokriva ugao do susednog zida; ako je tamo prozor uz ugao (visok do bokseva), staje na lice visećih da ne uđe u njegov okvir
        if (imaBoks(z) && okviriProzora(s, o).some(q => q.z1 + DEKO + PROZOR_LAJSNA + 15 > gornjiDno() + STANDARD.gornjiVisina && q.a - DEKO < 0.3 + STANDARD.boksDubina + DEKO)) z.ugaoMaskaKratka = true;
        if (imaBoks(z) && imaBoks(s)) { z.boksUgaoK = true; s.boksUgaoP = true; continue; }   // boksevi na oba zida: bez slepog ugla, u uglu maska 50 mm na oba zida (izbor korisnika 21.12.)
        if (imaBoks(z) === imaBoks(s)) continue;
        if (boksUgao === "front") { if (imaBoks(s)) s[drugi ? "krajBezBoksevaP" : "ugaoBezBokseva"] = true; else z[drugi ? "ugaoBezBoksevaK" : "krajBezBokseva"] = true; }
        else if (imaBoks(s)) { z.podBoksomKraj = true; if (!drugi) s.boksDoZida = true; } else { s.podBoksomPocetak = true; if (drugi) z.boksDoZidaK = true; }
    }
    if (boksUgao === "ispod") for (const z of zidovi) z.viseciNizi = !imaBoks(z);
    for (const z of zidovi) { z.ugaoGornjiBezP = false; z.ugaoGornjiBezK = false; }
    const naUglu = ({ z, s, drugi }) => { const w = drugi ? s : z, d = drugi ? z : s, sir = UGAO.gornjiSirina + 6, dub = (drugi ? z.krajGornji : s.pocetakGornji) || 0, g = q => q.z1 > gornjiDno() + 0.05;   // ugaoni viseći bi stajao u okviru prozora (na svom zidu ili bokom na susednom)
        return okviriProzora(w, o).some(q => g(q) && (drugi ? q.a < sir : q.b > w.duzina - sir)) || okviriProzora(d, o).some(q => g(q) && (drugi ? q.b > d.duzina - dub + 0.05 : q.a < dub - 0.05)); };
    for (const u of ugloviPlana(zidovi)) { const { z, s } = u; if (nz(z) || nz(s) || naUglu(u) || (o.bezUgaonogGornjeg || []).includes(z.kljuc + "|" + s.kljuc)) { z.ugaoGornjiBezK = true; s.ugaoGornjiBezP = true;
        const { drugi } = u, w = drugi ? s : z, d = drugi ? z : s, dub = (drugi ? z.krajGornji : s.pocetakGornji) || 0, g = q => q.z1 > gornjiDno() + 0.05;   // prozor ide u sam ugao: viseći susednog zida ne ide do zida (bio bi ispred prozora), već počinje na uobičajenom mestu, sa maskom ugla
        if (dub && okviriProzora(w, o).some(q => g(q) && (drugi ? q.a - DEKO < dub : q.b + DEKO > w.duzina - dub)) && !okviriProzora(d, o).some(q => g(q) && (drugi ? q.b > d.duzina - dub + 0.05 : q.a < dub - 0.05))) { d[drugi ? "ugaoGornjiBezK" : "ugaoGornjiBezP"] = false; d[drugi ? "krajGornji" : "pocetakGornji"] = r1(pocetakGornjegUgla(w.kljuc) + DEKO + 0.2); } } }   // maska ugla ispred lica maske prozora   // uklonjen ugaoni viseći (izbor korisnika): susedni viseći ide do zida
    const oSvi = o, niskiUgao = new Set(ugloviPlana(zidovi).flatMap(({ z, s }) => nz(z) || nz(s) ? [z.kljuc + "K", s.kljuc + "P"] : []));
    for (const z of zidovi) {
        const o = nz(z) ? { ...oSvi, gornji: false } : { ...oSvi, visecDoP: niskiUgao.has(z.kljuc + "P"), visecDoK: niskiUgao.has(z.kljuc + "K") };   // na niskom zidu nema visećih
        plocaOdVisokog(z);
        let x = startZida(z);                                         // 7 mm od zida (ili iza spoja ugla)
        z.donjiRed.forEach(e => { e.x = Math.round(x * 10) / 10; e.zid = z.kljuc; x += e.sirina; });
        z.zauzeto = x; if (!rucno) zoneDonjih(z, o);
        z.bezB = !imaBoks(z); z.vrhVisecih = z.bezB && STANDARD.boksevi && !z.viseciNizi ? vrhKuhinje() : 0;
        // instalacija iza korpusa (automatski): sudopera, rerna i korpusi iza kojih su po merama voda ili struja → bez lesonita, treća rasponka dole pozadi
        const tacke = (o.instalacije || []).filter(t => t && t.zid === z.kljuc && t.x != null && !zoneZida(o, z.kljuc).some(q => q.x1 <= t.x && q.x2 >= t.x)).map(t => t.x);   // izmereno u MIST Merenju: običan korpus zadržava lesonit, sa otvorom po meri
        z.donjiRed.forEach(e => { if (!e.prazno && e.tip === "DONJI" && !e.masina) e.instalacija = !STANDARD.lesonitSvi && !!(e.hasSink || e.rerna || tacke.some(x => x >= e.x && x <= e.x + e.sirina)); });
        napraviGornji(z, o);
        zameniGornje(z, o, imaBoks(z));                                  // viseći zamenjen otvorenom policom, staklenim vratima ili praznim mestom
        // gornje bočne deko maske: iznad svake donje (niske) deko maske, kad ima gornjih – visine gornjeg + 18 mm (do vrha položene deko lajsne)
        if (o.gornji !== false) z.donjiRed.filter(e => e.deko && !e.visoki && !e.rucna && !e.uzVisoki && !(e.krajKuhinje && STANDARD.zavrsnaMaska !== "obe")).forEach(d => {
            const imaSused = x => z.gornjiRed.some(g => Math.abs(g.x - (x + d.sirina)) < 0.5 || Math.abs(g.x + g.sirina - x) < 0.5), xz = z.visiL > 0 && d === z.donjiRed[0] ? r1(d.x - z.visiL) : z.visiD > 0 && d === z.donjiRed[z.donjiRed.length - 1] ? r1(d.x + z.visiD) : d.x, xm = imaSused(xz) ? xz : d.x;   // viseći preko bočnih pločica: i maska ide do zida
            if (imaSused(xm) && !(V8 && z.gornjiRed.some(g => !g.deko && !g.boks && Math.min(g.x + g.sirina, xm + d.sirina) - Math.max(g.x, xm) > 0.5)) && !okviriProzora(z, o).some(q => q.z1 > gornjiDno() + 0.05 && q.a < xm + DEKO - 0.05 && q.b > xm + 0.05) && !z.gornjiRed.some(g => (g.prozorMaska || NOVA && g.iznadProzora) && Math.min(g.x + DEKO, xm + d.sirina) - Math.max(g.x, xm) > 0.05)) z.gornjiRed.push({ deko: true, gornjiDeko: true, tip: "DEKO", naziv: "Bočna deko maska (gornji)", vrsta: "Bočna deko maska", sirina: DEKO, x: xm, zid: z.kljuc,
                zOd: STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak, visina: STANDARD.gornjiVisina + DEKO_LAJSNA_DEB, dubina: STANDARD.gornjiDubina, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1 });
        });
        if (o.gornji !== false) uzakUzSporet(z, o);
        maskeUzVisoki(z);
        // ručna deko maska samo uz viseći (ili viseći i boks) – viseći iznad tog korpusa se suzi 18 mm, maska ide uz njega (izbor korisnika 21.12.)
        if (o.gornji !== false) z.donjiRed.filter(e => e.rucnaMaska && !e.deko).forEach(e => { for (const [s, v] of Object.entries(e.rucnaMaska)) {
            if (v !== "gornja" && v !== "gornjaBoks") continue;
            const ivica = s === "L" ? e.x : e.x + e.sirina, rr = q => Math.round(q * 10) / 10;
            const g = z.gornjiRed.find(q => !q.deko && !q.boks && (s === "L" ? Math.abs(q.x - ivica) < 0.5 : Math.abs(q.x + q.sirina - ivica) < 0.5)); if (!g || g.sirina < 16) continue;
            g.sirina = rr(g.sirina - DEKO); if (s === "L") g.x = rr(g.x + DEKO); if (g.naziv) g.naziv = g.naziv.replace(/\d+(\.\d+)?(?!.*\d)/, String(g.sirina));
            z.gornjiRed.push({ deko: true, gornjiDeko: true, rucna: v, rucnaStrana: s, tip: "DEKO", naziv: v === "gornjaBoks" ? "Bočna deko maska (viseći i boks)" : "Bočna deko maska (gornji)", vrsta: "Bočna deko maska", sirina: DEKO,
                x: s === "L" ? rr(ivica) : rr(ivica - DEKO), zid: z.kljuc, zOd: gornjiDno(), visina: v === "gornjaBoks" && STANDARD.boksevi ? rr(vrhKuhinje() - gornjiDno()) : rr(STANDARD.gornjiVisina + DEKO_LAJSNA_DEB),
                dubina: STANDARD.gornjiDubina, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1 }); } });
        z.gornjiRed.sort((a, b) => a.x - b.x);
        z.gornjiRed.forEach(g => { const v = !g.deko && (o.ledjaGornjih || {})[z.kljuc + ":" + (g.x0 ?? Math.round(g.x))]; if (v) g.ledjaVrsta = v; });   // leđa visećeg (25.12.)
        z.gornjiRed.forEach(g => { const k = !g.deko && (o.okovGornjih || {})[z.kljuc + ":" + (g.x0 ?? Math.round(g.x))]; if (k) g.okovK = k; });   // ručni okov visećeg (obracun.js, okovKorpusa)
        // vrata gornjih elemenata (izbor korisnika po elementu)
        z.gornjiRed.forEach(g => { const m = (o.gornjiMere || {})[z.kljuc + ":" + (g.x0 ?? Math.round(g.x))];   // ručna visina / dubina jednog gornjeg: dno ostaje u ravni sa ostalima (osnovno pravilo), menja se gornja ivica
            if (m && !g.deko) { if (m.visina > 20) { g.visina = Math.round(Math.min(m.visina, najvisiGornji(z, g, o, imaBoks(z))) * 10) / 10; g.visinaRucna = g.visina; } if (m.dubina > 15) { g.dubina = m.dubina; g.dubinaRucna = m.dubina; } } });
        z.gornjiRed.forEach(g => { const v = (o.vrataGornjih || {})[z.kljuc + ":" + (g.x0 ?? Math.round(g.x))]; if (v && !g.ugao && !g.deko && !g.otvoren && !g.klapna) { g.frontCount = v; if (g.aspirator || g.staklo) return; g.naziv = `Gornji ${v > 1 ? "dvokrilni" : "jednokrilni"} ${g.sirina}`; g.vrsta = v > 1 ? "Gornji dvokrilni" : "Gornji jednokrilni"; } });
        ormaricBojlera(z, o);
        if (imaBoks(z)) boksDoKosine(z, o);
        if (imaBoks(z)) dodajBokseve(z, o); else if (STANDARD.boksevi) { z.bezBokseva = true; if (!z.viseciNizi) gornjiDoVrha(z); }
        zakosiGornje(z, o, imaBoks(z));
        if (niskiUgao.has(z.kljuc + "P")) z.pocetakGornji = null; if (niskiUgao.has(z.kljuc + "K")) z.krajGornji = null;
    }
    const lUgaoni = () => spojiL(zidovi, o);
    dodajVertFioku(zidovi, o);                                         // vertikalna fioka na radnoj ploči (uz visokar ili samostalno)
    oznaciHvat(zidovi, o);                                               // „Ručice“: način otvaranja po elementu
    const porukeZona = [...lUgaoni(), ...primeniZone(zidovi, o), ...zidovi.flatMap(z => z.porukeKosine || [])];
    const sve = zidovi.flatMap(z => z.donjiRed), gornjiSvi = zidovi.flatMap(z => z.gornjiRed);
    // slepi front (28.12.): od spoja sa maskom do vrata mora da bude isto koliko i od spoja do susednog korpusa; računa se od prednje ravni frontova susednog zida
    if (V4) zidovi.forEach((z, i) => z.donjiRed.forEach(e => { if (!e.ugao || e.ugaoL || !e.slepoCm) return; const desno = e.slepoDesno !== false, s = zidovi[desno ? i + 1 : i - 1]; if (!s) { delete e.slepiFront; return; }
        const c = desno ? z.duzina - e.x - e.sirina : e.x; e.slepiFront = Math.round(Math.min(pocetakUgla(s.kljuc) - RAZMAK_UGLA - c + SLEPI_IZLAZ, e.sirina - 15) * 100) / 100; }));   // kad red ne staje na zid, vrata ostaju bar oko 150 mm
    // vrata slepog ugla (korisnik 28.12., o.sirenje 5): šira od 400 mm dele se na dvoja, a krilo do slepog fronta ide na šarke za slepi ugao. Izbor korisnika (jedna / dvoja) je preči
    for (const z of zidovi) { for (const e of z.donjiRed) if (e.ugao && !e.ugaoL && e.slepoCm) { if (e.vrataUgla) e.frontCount = e.vrataUgla; else if (V5) e.frontCount = vrataSlepog(e.sirina - slepiDeo(e)); }
        for (const g of z.gornjiRed) if (g.ugao && !g.ugaoL && g.slepoCm) { const m = (o.vrataGornjih || {})[z.kljuc + ":" + (g.x0 ?? Math.round(g.x))]; if (m) g.frontCount = m; else if (V5) g.frontCount = vrataSlepog(g.sirina - g.slepoCm - SLEPI_GORNJI_DODATAK); } }
    return {
        uloge: Array.isArray(o.ulogeZidova) && o.ulogeZidova.length === zidovi.length ? Object.fromEntries(zidovi.map((z, i) => [z.kljuc, o.ulogeZidova[i]])) : null,
        oblik: zidovi.length > 2 ? "U" : L ? "L" : "ravna", duzina: zidovi[0].duzina, duzina2: L ? zidovi[1].duzina : null, duzina3: zidovi.length > 2 ? zidovi[2].duzina : null, visinaProstora: o.visinaProstora || null, opcije: o,
        zidovi: zidovi.map(z => ({ kljuc: z.kljuc, naziv: z.naziv, duzina: z.duzina, ...(z.sankL > 0 ? { sankL: z.sankL } : {}), ...(z.sankD > 0 ? { sankD: z.sankD } : {}), ...(z.uzL != null ? { ...(z.zubL || z.zubD ? { zubL: z.zubL, zubD: z.zubD } : {}), uzL: z.uzL, uzD: z.uzD, bezMasine: !!z.bezMasine, ...(z.neStaje ? { neStaje: true } : {}) } : {}), pocetak: z.pocetak || 0, frizDoZida: !!z.frizDoZida, ...(NOVA && z.ugaoGornjiBezP ? { ugaoGornjiBezP: true } : {}), ...(NOVA && z.ugaoGornjiBezK ? { ugaoGornjiBezK: true } : {}), ...(z.ugaoMaskaKratka ? { ugaoMaskaKratka: true } : {}), pocetakGornji: z.pocetakGornji, ...(z.krajUgla > 0 ? { krajUgla: z.krajUgla, krajGornji: z.krajGornji } : {}), zauzeto: z.zauzeto, donjiRed: z.donjiRed, gornjiRed: z.gornjiRed, praznaGornja: z.praznaGornja || [], ...(z.bezBokseva ? { bezBokseva: true } : {}), ...(z.ugaoBezBokseva ? { ugaoBezBokseva: true } : {}), ...(z.krajBezBokseva ? { krajBezBokseva: true } : {}), ...Object.fromEntries(["ugaoBezBoksevaK", "krajBezBoksevaP", "boksUgaoP", "boksUgaoK", "boksDoZidaK", "boksDoZida", "podBoksomPocetak", "podBoksomKraj", "viseciNizi"].filter(q => z[q]).map(q => [q, true])) })),
        elementi: [...sve.filter(e => !e.prazno), ...gornjiSvi],
        porukeZona,
        praznine: sve.filter(e => e.prazno),
        donjiRed: sve, gornjiRed: gornjiSvi
    };
}

// Boksevi iznad gornjih (specifikacija): širina prati gornji ispod, bez polica, klapna nagore (2 šarke + 2 amortizera),
// dubina korpusa 400–500 mm + front, pa izlaze ispred gornjih. Ispod njih horizontalna deko maska 18 mm (model3d).
// Zid koji počinje od ugla: prvi boks počinje 50 mm od fronta bokseva susednog zida (razmak pokriva deko maska).
// maska ispod bokseva ide do 50 mm od zida, a iznad vrata i prozora, gde se vidi odozdo, celom dubinom do zida (sa lesonitom, korisnik 31.12.): [[od, do, puna]]
export const deloviMaskeBokseva = (segB, bk) => segB.flatMap(([a, b]) => { const l = [], r = v => Math.round(v * 100) / 100; let x = a;
    for (const e of bk.filter(e => e.iznadVrata || e.iznadProzora)) { const p = Math.max(x, e.x), q = Math.min(b, r(e.x + e.sirina)); if (q - p < 0.05) continue; if (p - x > 0.05) l.push([x, p, false]); const z = l[l.length - 1]; if (z && z[2] && p - z[1] < 0.05) z[1] = q; else l.push([p, q, true]); x = q; }
    if (b - x > 0.05) l.push([x, b, false]); return l; });
export const MASKA_BOKSA = 1.8, BOKS_MIN = 30; export let BOKS_MAX = 80;   // širina boksa: 300–800 mm
export const ravanBokseva = () => Math.round((0.3 + STANDARD.boksDubina + 1.8) * 10) / 10;   // od zida do lica fronta bokseva
export const pocetakBokseva = z => z.boksDoZida ? ZAZOR_ZID : (z.pocetakGornji || 0) > 0 ? Math.round((0.3 + zubPre(z) + (z.ugaoBezBokseva ? STANDARD.gornjiDubina : STANDARD.boksDubina + RAZMAK_BOKSA) + 1.8) * 10) / 10 : 0;   // susedni zid bez bokseva: od fronta njegovih visećih (do vrha)
// kraj reda bokseva kad je slepi korpus na sledećem zidu (isto kao početak, mereno od desnog ugla)
export const krajBokseva = z => z.boksDoZidaK ? z.duzina - ZAZOR_ZID : (z.krajGornji || 0) > 0 ? Math.round((z.duzina - (0.3 + zubPosle(z) + (z.ugaoBezBoksevaK ? STANDARD.gornjiDubina : STANDARD.boksDubina + RAZMAK_BOKSA) + 1.8)) * 10) / 10 : z.krajBezBokseva ? Math.round((z.duzina - (0.3 + zubPosle(z) + STANDARD.gornjiDubina + 1.8)) * 10) / 10 : Infinity;
// zid bez bokseva (boksevi samo na drugom zidu): viseći idu do vrha – do linije vrha bokseva (+ maska), lajsna preko njih
function gornjiDoVrha(z) {
    const r = v => Math.round(v * 10) / 10, vrh = gornjiDno() + STANDARD.gornjiVisina, dod = r(MASKA_BOKSA + STANDARD.boksVisina);
    for (const g of z.gornjiRed) {
        const top = (g.zOd ?? gornjiDno()) + g.visina;
        if (g.visinaRucna) continue;
        if (g.prozorMaska && z.gornjiRed.some(q => q.iznadProzora && q.x < g.x + g.sirina - 0.05 && q.x + q.sirina > g.x + 0.05)) continue;   // iznad maske je korpus iznad prozora
        if ((z.podBoksomPocetak && g.x < ravanBokseva()) || (z.podBoksomKraj && g.x + g.sirina > z.duzina - ravanBokseva())) { z.imaNiske = true; continue; }   // u uglu iznad njega prolaze boksevi susednog zida
        if (g.uzVisoki) continue; if (Math.abs(top - vrh) < 0.5 || (g.gornjiDeko && Math.abs(top - vrh - DEKO_LAJSNA_DEB) < 0.5)) { g.visina = r(g.visina + dod); g.doVrha = true; }
    }
}
// Najveća dozvoljena visina jednog visećeg: do maske ispod bokseva, a gde nema bokseva iznad – do lajsne ispod plafona
function najvisiGornji(z, g, o, ispodBoksa) {
    const dno = g.zOd ?? gornjiDno(), vrhG = gornjiDno() + STANDARD.gornjiVisina, uUglu = (z.podBoksomPocetak && g.x < ravanBokseva()) || (z.podBoksomKraj && g.x + g.sirina > z.duzina - ravanBokseva());
    if (g.iznadFrizidera) return Math.max(15, vrhKuhinje() - dno);                                   // iznad frižidera: do lajsne na maskama frižidera
    if (!g.iznadProzora && (ispodBoksa || uUglu)) return vrhG - dno;
    return Number(o.visinaProstora) > 0 ? Number(o.visinaProstora) - MONTAZA_GORE - DEKO_LAJSNA_DEB - dno : 140;
}
// Zamena visećeg (izbor korisnika): o.zamenaGornjih = { "A:123": "polica" | "staklo" | "aspirator" | "prazno" } (zid + položaj pre izmene).
// polica: otvorena, u dezenu fronta, napred u ravni sa frontovima, pozadi sa lesonitom; staklo: vrata alu ram + staklo;
// prazno: nema korpusa, susedni korpusi dobijaju završnu masku (u praznom mestu, pa širine suseda ostaju iste)
function zameniGornje(z, o, ispodBoksa) {
    const zam = o.zamenaGornjih || {}, r = v => Math.round(v * 10) / 10;
    z.praznaGornja = [];
    for (const g of [...z.gornjiRed]) {
        const v = zam[z.kljuc + ":" + g.x0]; if (!v || !menjaSirinuGornjeg(g) && !(v === "prazno" && !g.ugao && !g.deko && !g.boks)) continue;   // uklanja se svaki viseći, i aspirator i onaj iznad frižidera (29.12.)
        if (v === "polica") Object.assign(g, { otvoren: true, frontCount: 0, dubina: r(STANDARD.gornjiDubina + 0.3 + 1.8), odZida: -0.3, naziv: `Otvorena polica gornja ${g.sirina}`, vrsta: "Otvorena polica – gornja" });
        else if (v === "staklo") Object.assign(g, { staklo: true, naziv: `Gornji sa staklenim vratima ${g.sirina}`, vrsta: "Gornji sa staklenim vratima" });
        else if (v === "aspirator") Object.assign(g, { ...gornjiEl(o, g.sirina, g.x, true), x0: g.x0, zid: g.zid, aspZamena: true });   // viseći za aspirator na izabranom mestu (izbor korisnika 21.12.)
        else if (v === "prazno") { z.gornjiRed.splice(z.gornjiRed.indexOf(g), 1); z.praznaGornja.push({ x: g.x, sirina: g.sirina, x0: g.x0, zOd: gornjiDno(), visina: STANDARD.gornjiVisina, g }); }
    }
    if (V9 && z.praznaGornja.length) z.gornjiRed = z.gornjiRed.filter(m => { if (!m.prozorDno) return true;   // donja maska iznad prozora ide samo dokle ima korpusa iznad nje
        const l = z.gornjiRed.filter(g => !g.deko && !g.stub && g.x < m.x + m.sirina - 0.5 && g.x + g.sirina > m.x + 0.5); if (!l.length) return false;
        const a = Math.max(m.x, Math.min(...l.map(g => g.x))), b = Math.min(m.x + m.sirina, Math.max(...l.map(g => g.x + g.sirina))); m.x = r(a); m.sirina = r(b - a); return true; });
    for (const q of z.praznaGornja) for (const [ivica, x] of [[q.x, q.x], [q.x + q.sirina, q.x + q.sirina - DEKO]]) {
        if (!z.gornjiRed.some(g => !g.deko && !g.iznadFrizidera && Math.abs((ivica === q.x ? g.x + g.sirina : g.x) - ivica) < 0.5)) continue;
        const pr = V9 && q.g && q.g.iznadProzora && q.g.zOd; const uz = pr && z.gornjiRed.find(m => m.prozorMaska && Math.abs(m.x - x) < 2); if (uz) { uz.visina = r(pr + q.g.visina + (ispodBoksa ? 0 : DEKO_LAJSNA_DEB) - (uz.zOd ?? gornjiDno())); continue; }   // iznad prozora: maska je visoka kao korpus koji je tu bio, a uz prozor već stoji jedna
        z.gornjiRed.push({ deko: true, gornjiDeko: true, krajPraznog: true, tip: "DEKO", naziv: "Bočna deko maska (gornji)", vrsta: "Bočna deko maska", sirina: DEKO, x: r(x), zid: z.kljuc,
            zOd: pr || gornjiDno(), visina: r((pr ? q.g.visina : STANDARD.gornjiVisina) + (ispodBoksa ? 0 : DEKO_LAJSNA_DEB)), dubina: STANDARD.gornjiDubina, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1 });
    }
    z.gornjiRed.sort((a, b) => a.x - b.x);
}
// Preklapanje korpusa sa prozorom (dozvoljeno, ali se prikazuje crveno): [{ zid, x0, x1, z0, z1, sta, mm }]
// Okvir prozora (korisnik 28.12.): 20 mm oko prozora sa svih strana mora da ostane slobodno – nijedna maska ni korpus ne ulaze
const okviriProzora = (z, o) => !NOVA ? [] : ((o && o.prozori) || []).filter(p => p && p.zid === z.kljuc && p.sirina > 0).map(p => { const od = Number(p.parapet ?? 90); return { a: r1(p.x - PROZOR_RAZMAK), b: r1(p.x + p.sirina + PROZOR_RAZMAK), z0: od, z1: r1(od + (Number(p.visina) || 140) + PROZOR_GORE) }; });
export function preklapanjaProzora(plan) {
    const out = [], r = v => Math.round(v * 10) / 10, radna = STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina;
    for (const p of ((plan.opcije || {}).prozori || []).filter(q => q && q.sirina > 0)) {
        const z = plan.zidovi.find(q => q.kljuc === p.zid); if (!z) continue;
        const p0 = Number(p.parapet ?? 90), p1 = p0 + (Number(p.visina) || 140), dod = (e, a, b, sta) => {
            const x0 = Math.max(p.x, e.x), x1 = Math.min(p.x + p.sirina, e.x + e.sirina), z0 = Math.max(p0, a), z1 = Math.min(p1, b);
            if (x1 - x0 > 0.2 && z1 - z0 > 0.05) { out.push({ zid: z.kljuc, naziv: z.naziv, x0, x1, z0, z1, sta, mm: Math.round((z1 - z0) * 10) }); return; }
            if (NOVA && PROZOR_DOLE > 0 && x1 - x0 > 0.2 && b <= p0 + 0.05 && b > p0 - PROZOR_DOLE + 0.05) { out.push({ zid: z.kljuc, naziv: z.naziv, x0, x1, z0: p0 - PROZOR_DOLE, z1: b, sta, okvir: true, mm: Math.round((b - p0 + PROZOR_DOLE) * 10) }); return; }   // ispod prozora
            if (!NOVA || sta === "donji red" || sta === "vertikalna fioka") return;   // slobodan okvir sa strane i iznad prozora
            const u0 = Math.max(p.x - PROZOR_RAZMAK, e.x), u1 = Math.min(p.x + p.sirina + PROZOR_RAZMAK, e.x + e.sirina), v0 = Math.max(p0, a), v1 = Math.min(p1 + PROZOR_GORE, b);
            if (u1 - u0 > 0.05 && v1 - v0 > 0.05) out.push({ zid: z.kljuc, naziv: z.naziv, x0: u0, x1: u1, z0: v0, z1: v1, sta, okvir: true, mm: Math.round(Math.min(u1 - u0, v1 - v0) * 10) }); };
        for (const e of z.donjiRed) {
            if (e.vertFioka) dod(e, e.zOd, e.zOd + e.visina, "vertikalna fioka");
            else if (e.prazno && !e.maska && !e.sporet && !e.stub) dod(e, 0, e.frizVisina || 186, "frižider");
            else if (e.tip === "PLAKAR" || e.visoki) dod(e, 0, STANDARD.nogice + e.visina, "visoki element");
            else dod(e, 0, radna, "donji red");
        }
        for (const e of z.gornjiRed) if (!e.deko) dod(e, e.zOd ?? gornjiDno(), (e.zOd ?? gornjiDno()) + e.visina, e.boks ? "boks" : "viseći");
    }
    const spoj = out.sort((a, b) => a.zid.localeCompare(b.zid) || a.sta.localeCompare(b.sta) || a.x0 - b.x0).reduce((a, q) => { const v = a[a.length - 1];   // susedni korpusi iste visine: jedno polje
        if (v && v.zid === q.zid && v.sta === q.sta && !v.okvir === !q.okvir && v.mm === q.mm && Math.abs(v.z0 - q.z0) < 0.1 && q.x0 - v.x1 < 2.5) v.x1 = q.x1; else a.push(q); return a; }, []);
    return spoj.map(q => ({ ...q, x0: r(q.x0), x1: r(q.x1), z0: r(q.z0), z1: r(q.z1) }));
}
// Raspored bokseva po zidu (izbor korisnika): o.boksRed = { A: [[60, 60], [80]] } – nizovi širina, po jedan za svaki neprekinuti deo reda
const nizoviBokseva = lista => lista.reduce((a, b) => { const n = a[a.length - 1], p = n && n[n.length - 1]; if (p && Math.abs(p.x + p.w - b.x) < 0.5) n.push(b); else a.push([b]); return a; }, []);
export const boksRedZida = z => nizoviBokseva(z.gornjiRed.filter(g => g.boks && g.bi != null).sort((a, b) => a.x - b.x).map(g => ({ x: g.x, w: g.sirina }))).map(n => n.map(b => b.w));
// izmene reda: podeli boks na n delova, spoji sa sledećim, ceo niz na n jednakih, nova širina (razliku preuzima sused). Vraća novi red ili null kad ne može (300–1200 mm)
export function izmeniBokseve(red, bi, sta, v) {
    const r = x => Math.round(x * 10) / 10, novi = red.map(n => [...n]); let i = bi;
    const n = novi.find(q => { if (i < q.length) return true; i -= q.length; return false; }); if (!n) return null;
    const deli = (w, k) => { const a = Array(k).fill(r(w / k)); a[k - 1] = r(w - a[0] * (k - 1)); return a; };
    if (sta === "podeli") n.splice(i, 1, ...deli(n[i], v));
    else if (sta === "spoji") { if (n[i + 1] == null) return null; n.splice(i, 2, r(n[i] + n[i + 1])); }
    else if (sta === "jednako") n.splice(0, n.length, ...deli(n.reduce((a, b) => a + b, 0), v));
    else if (sta === "opseg") { const j = i + (v.do - bi); if (j <= i || j >= n.length) return null; n.splice(i, j - i + 1, ...deli(n.slice(i, j + 1).reduce((a, b) => a + b, 0), v.n || 1)); }   // Ctrl + klik: susedni boksevi od bi do v.do (isti niz) spojeni, pa podeljeni na v.n jednakih
    else if (sta === "sirina") { const s = n[i + 1] != null ? i + 1 : i - 1; if (n[s] == null) return null; const d = r(v - n[i]); n[i] = r(v); n[s] = r(n[s] - d); }
    const najvise = sta === "spoji" || sta === "opseg" ? Infinity : Math.max(BOKS_MAX, ...red.flat());   // spajanje: bez gornje granice (izbor korisnika); već spojeni široki boks ne blokira druge izmene
    return n.every(w => w >= 15 - 0.05 && w <= najvise + 0.05) ? novi : null;   // ispod 300 mm: samo napomena u aplikaciji
}
function dodajBokseve(z, o = {}) {
    const r = v => Math.round(v * 10) / 10, zB = r(gornjiDno() + STANDARD.gornjiVisina + MASKA_BOKSA), ravanU = r(0.3 + STANDARD.boksDubina + RAZMAK_BOKSA + 1.8);
    let od = z.krajBezBoksevaP ? r(0.3 + zubPre(z) + STANDARD.gornjiDubina + 1.8) : pocetakBokseva(z);
    if (z.boksUgaoP) od = Math.max(od, r(ravanU + zubPre(z)));
    let kraj = krajBokseva(z); if (z.boksUgaoK) kraj = Math.min(kraj, r(z.duzina - ravanU - zubPosle(z)));   // sledeći zid bez bokseva: boksevi staju na frontu njegovih visećih (do vrha)
    // iznad ovih mesta nema boksa: visok prozor sa okvirom i korpus iznad prozora koji ide do vrha
    const zab = [...okviriProzora(z, o).filter(q => q.z1 > zB - MASKA_BOKSA + 0.05).map(q => [q.a, q.b]), ...(NOVA ? z.gornjiRed.filter(g => !g.boks && (g.iznadProzora || g.prozorDno || g.prozorMaska) && (g.zOd ?? gornjiDno()) + g.visina > zB - MASKA_BOKSA + 0.05).map(g => [g.x, r(g.x + g.sirina)]) : []), ...z.gornjiRed.filter(g => !g.boks && !g.deko && g.iznadVrata).map(g => [g.x, r(g.x + g.sirina)]),
        ...z.donjiRed.filter(e => e.frizider || e.frizRam || e.vertFioka || (e.tip === "PLAKAR" || e.kolona) && STANDARD.nogice + (Number(e.visina) || 210) > zB + 0.05).map(e => [e.x, r(e.x + e.sirina)])];   // boks nikad ne prelazi preko frižidera ni visokog elementa (28.12.)
    const slobodno = (x1, x2) => !zab.some(([a, b]) => a < x2 - 0.05 && b > x1 + 0.05), iseci = () => { for (const [a, b] of zab) for (let i = lista.length - 1; i >= 0; i--) { const q = lista[i]; if (a >= q.x + q.w - 0.05 || b <= q.x + 0.05) continue; const lv = r(a - q.x), ds = r(q.x + q.w - b); lista.splice(i, 1, ...[lv >= 15 ? { ...q, w: lv } : null, ds >= 15 ? { ...q, x: b, w: ds } : null].filter(Boolean)); } };
    const lista = [];
    // boks iznad vrata sobe: tačno po vratima, a do susednog visećeg se produži preko maske
    for (const e of z.donjiRed) { if (!imaIznadVrata(o, z, e) || !boksIznadVrata(o, z, e)) continue; const kr = q => q.x + q.sirina, sus = z.gornjiRed.filter(g => !g.deko && !g.boks), a0 = e.x, b0 = r(e.x + e.sirina);
        const lv = Math.max(od, ...sus.map(kr).filter(x => x <= a0 + 0.05)), ds = Math.min(kraj, z.duzina, ...sus.map(g => g.x).filter(x => x >= b0 - 0.05)); let a = Math.max(a0, od), b = Math.min(b0, kraj, z.duzina); if (a - lv < 20) a = lv; if (ds - b < 20) b = ds;
        for (const [p, q] of zab) { if (p < b - 0.05 && q > a + 0.05) { if (p + q < a + b) a = Math.max(a, q); else b = Math.min(b, p); } } const w = r(b - a); if (w < 30 - 0.05) continue;
        const kl = kljucVrata(z, e), nz = Number((o.boksProzorDelova || {})["V" + kl]), n = nz > 0 && w / nz >= 15 ? nz : Math.max(1, Math.ceil(w / BOKS_MAX - 1e-9)), sir = r(w / n);
        for (let i = 0; i < n; i++) z.gornjiRed.push(element({ naziv: `Boks iznad vrata ${sir}`, vrsta: "Boks (klapna nagore)", tip: "GORNJI", boks: true, amortizer: true, sirina: i < n - 1 ? sir : r(w - sir * (n - 1)), visina: STANDARD.boksVisina, dubina: r(STANDARD.boksDubina - BOKS_OD_ZIDA), odZida: BOKS_OD_ZIDA,
            frontCount: 1, shelfCount: 0, zOd: zB, iznadVrata: true, vrataKljuc: kl, prozorKljuc: "V" + kl, prozorDelova: n, prozorSirina: w, x: r(a + i * sir), zid: z.kljuc })); }
    // preuzak boks (< 400 mm): ceo neprekinuti niz bokseva se deli na jednake (isti broj bokseva, npr. 224 + 478 → 2 × 351); bez suseda ostaje uzak (ispod 150 mm se ne pravi)
    for (const g of [...z.gornjiRed, ...(z.praznaGornja || []).map(q => q.g)].filter(g => (!g.deko || g.prednjaMaska) && !g.boks && !g.podKosinom && !g.iznadFrizidera && (g.zOd ?? gornjiDno()) + g.visina <= gornjiDno() + STANDARD.gornjiVisina + 0.5).sort((a, b) => a.x - b.x)) {   // korpus iznad visokog prozora već ide do vrha – bez boksa
        let x = g.x, w = g.sirina;
        g.podBoksom = true;
        if (x < od || (!lista.length && x > od && ((z.ugaoBezBokseva && x - od < 5) || (z.boksDoZida && x - od < 60)))) { w = r(w - (od - x)); x = od; }   // uz ugao: od fronta bokseva / visećih susednog zida
        if (x + w > kraj) w = r(kraj - x);
        if (w <= 0) continue;
        lista.push({ x, w, g });
    }
    // boks iznad prozora je već postavljen: ostali boksevi ga nikad ne prelaze (posle ručne širine visećih – izbor korisnika 21.12.: ručni boksevi ostaju i uklope se)
    for (const pz of z.gornjiRed.filter(g => g.boks && (g.iznadProzora || g.iznadVrata))) for (let i = lista.length - 1; i >= 0; i--) {
        const b = lista[i], a1 = pz.x, a2 = pz.x + pz.sirina; if (b.x >= a2 - 0.05 || b.x + b.w <= a1 + 0.05) continue;
        const levo = r(a1 - b.x), desno = r(b.x + b.w - a2);
        const delovi = [levo >= 15 ? { ...b, w: levo } : null, desno >= 15 ? { ...b, x: r(a2), w: desno } : null].filter(Boolean);
        lista.splice(i, 1, ...delovi);
    }
    iseci();
    for (const n of nizoviBokseva(lista)) {
        if (!n.some(b => b.w < GORNJI_MIN - 0.05)) continue;
        const uk = r(n.reduce((a, b) => a + b.w, 0)); let k = n.length; while (k > 1 && uk / k < GORNJI_MIN - 0.05) k--;
        const i0 = lista.indexOf(n[0]); let x = n[0].x; const nove = [];
        for (let j = 0; j < k; j++) { const w = j === k - 1 ? r(n[0].x + uk - x) : r(uk / k); nove.push({ x: r(x), w, g: (n.find(b => x >= b.x - 0.05 && x < b.x + b.w - 0.05) || n[0]).g, jed: true }); x += w; }
        lista.splice(i0, n.length, ...nove.filter(b => b.w >= 15));
    }
    // boksevi uz ugao (izbor korisnika 21.12.): u uglu maska 50 mm, a niz bokseva do ugla se deli na jednake (isti broj kao visećih); o.boksPodela = "prati" – iste širine kao viseći
    if ((o.boksPodela || "jednako") === "jednako") {                    // niz uz ugao ide do maske (bez praznog mesta i bez komadića) i deli se na jednake
        const zbir = n => n.reduce((a, b) => a + b.w, 0), jednako = n => { const uk = r(zbir(n)); let k = n.length; while (uk / k > BOKS_MAX + 0.05) k++; const w = r(uk / k), x0 = n[0].x, g = n[0].g; lista.splice(lista.indexOf(n[0]), n.length, ...Array.from({ length: k }, (_, j) => ({ x: r(x0 + j * w), w: j === k - 1 ? r(uk - w * (k - 1)) : w, g: (n.find(b => x0 + j * w >= b.x - 0.05 && x0 + j * w < b.x + b.w - 0.05) || n[0]).g, jed: true }))); };
        if (z.boksUgaoK || (z.krajGornji || 0) > 0 || z.boksDoZidaK) { let s = nizoviBokseva(lista); while (s.length > 1 && zbir(s[s.length - 1]) < GORNJI_MIN) { const m = s.pop(); lista.splice(lista.indexOf(m[0]), m.length); }
            const n = s[s.length - 1], p = n && n[n.length - 1]; if (p && kraj < Infinity && kraj - (p.x + p.w) < 100 && slobodno(p.x + p.w, kraj)) { p.w = r(kraj - p.x); jednako(n); } }
        if (z.boksUgaoP || (z.pocetakGornji || 0) > 0 || z.boksDoZida) { let s = nizoviBokseva(lista); while (s.length > 1 && zbir(s[0]) < GORNJI_MIN) { const m = s.shift(); lista.splice(lista.indexOf(m[0]), m.length); }
            const n = s[0], p = n && n[0]; if (p && p.x - od < 100 && slobodno(od, p.x)) { p.w = r(p.w + p.x - od); p.x = od; jednako(n); } }
    }
    { const p = lista[lista.length - 1], f = p && kraj < Infinity ? r(kraj - p.x - p.w) : 0; if (f > 0 && ((z.ugaoBezBoksevaK && f < 5) || (z.boksDoZidaK && f < 60))) p.w = r(p.w + f); }   // do zida / fronta visećih u desnom uglu
    for (let i = 0; i < lista.length; i++) { const b = lista[i]; if (b.w > BOKS_MAX) { const p = r(b.w / 2); lista.splice(i, 1, { ...b, w: p }, { ...b, x: r(b.x + p), w: r(b.w - p), drugi: true }); } }   // produžen do zida, a širi od 1200 mm: dva boksa
    // ručni raspored bokseva (podela na 2 ili 3 dela, spajanje, širine): važi dok staje u isti niz; posle promene dužine se srazmerno prilagodi
    const rucniRed = (o.boksRed || {})[z.kljuc];
    if (Array.isArray(rucniRed)) { const svi = nizoviBokseva(lista), pre = [...lista]; lista.length = 0;
        svi.forEach((n, j) => { const w = rucniRed[j], uk = r(n.reduce((a, b) => a + b.w, 0)), f = Array.isArray(w) && w.length ? uk / w.reduce((a, b) => a + b, 0) : 0;
            const nove = f ? w.map(q => r(q * f)) : []; if (f) nove[nove.length - 1] = r(uk - nove.slice(0, -1).reduce((a, b) => a + b, 0));
            if (!f || nove.some(q => q < 15 - 0.05)) { lista.push(...n); return; }
            let x = n[0].x; for (const q of nove) { lista.push({ x: r(x), w: q, g: (pre.find(b => x >= b.x - 0.05 && x < b.x + b.w - 0.05) || n[0]).g, rucno: true }); x += q; } }); }
    // ručna širina boksa (izbor korisnika): o.boksSirine = { "A:0": 60 } (zid + redni broj boksa); razliku preuzima susedni boks (desni, pa levi), red ostaje iste dužine
    const ruc = o.boksSirine || {}, uz = (a, b) => a && b && Math.abs(a.x + a.w - b.x) < 0.5;
    if (!Array.isArray(rucniRed)) lista.forEach((b, i) => {
        const zeli = Number(ruc[z.kljuc + ":" + i]); if (!(zeli > 0)) return;
        const des = uz(b, lista[i + 1]) ? lista[i + 1] : null, lev = !des && uz(lista[i - 1], b) ? lista[i - 1] : null, s = des || lev;
        if (!s) return;
        const d = r(Math.max(-(BOKS_MAX - s.w), BOKS_MIN - b.w, Math.min(s.w - BOKS_MIN, BOKS_MAX - b.w, zeli - b.w)));
        b.w = r(b.w + d); s.w = r(s.w - d);
        if (des) des.x = r(des.x + d); else b.x = r(b.x - d);
    });
    // crevo aspiratora iza bokseva: plići boks iznad aspiratora i svi boksevi od njega do kraja zida (ka otvoru)
    const asp = STANDARD.boksCrevo > 0 ? z.gornjiRed.find(g => g.aspirator) : null;
    let strana = STANDARD.boksCrevoStrana || "kraj";
    if (asp && strana === "kraj") strana = asp.x + asp.sirina / 2 < z.duzina / 2 ? "levo" : "desno";
    for (const b of lista) {
        const ispod = asp && b.x < asp.x + asp.sirina - 0.5 && b.x + b.w > asp.x + 0.5;
        const crevo = asp && (ispod || (strana === "levo" && b.x + b.w <= asp.x + 0.5) || (strana === "desno" && b.x >= asp.x + asp.sirina - 0.5)) ? STANDARD.boksCrevo : 0;   // front u ravni, korpus odmaknut od zida
        const stubB = stuboviZida(o, z).filter(s => b.x < s.x + s.sirina && b.x + b.w > s.x).reduce((a, s) => Math.max(a, s.dubina), 0), odZida = Math.max(BOKS_OD_ZIDA, crevo, stubB);   // 50 mm od zida; iza može biti crevo ili stub
        if (STANDARD.boksDubina - odZida < 10) continue;             // stub zauzima celu dubinu boksa
        z.gornjiRed.push(element({ naziv: `Boks ${b.w}${crevo ? " (iza crevo aspiratora)" : ""}`, vrsta: "Boks (klapna nagore)", tip: "GORNJI", boks: true, sirina: b.w, visina: STANDARD.boksVisina, dubina: r(STANDARD.boksDubina - odZida), odZida, ...(crevo ? { crevo } : {}),
            zOd: zB, frontCount: 1, shelfCount: 0, amortizer: true, x: b.x, x0: b.rucno || b.jed ? 20000 + Math.round(b.x) : (b.g.x0 ?? Math.round(b.g.x)) + (b.drugi ? 20000 : 10000), bi: lista.indexOf(b), zid: z.kljuc }));
    }
    spojeniBoksevi(z, o);
}
// Spojeni boksevi (i oni iznad prozora; izbor korisnika, Ctrl + klik → „Spoji u 1“): o.boksSpoj = ["A:123|A:183|A:243"] – položaji (x) bokseva jedan do drugog postaju jedan boks
export const kljucBoksa = g => g.zid + ":" + Math.round(g.x);
function spojeniBoksevi(z, o) {
    for (const grupa of o.boksSpoj || []) {
        const [lista, deloviTxt] = String(grupa).split("#"), delova = Math.max(1, Math.round(Number(deloviTxt) || 1));   // "A:63|A:116#3" = spoji pa podeli na 3 jednaka
        const k = lista.split("|"); if (k.length < 2 || !k[0].startsWith(z.kljuc + ":")) continue;
        const slobodni = () => z.gornjiRed.filter(g => g.boks && !g.boksSpojen), x0 = q => Number(q.split(":")[1]);   // posle promene visećih boks se pomeri: uzima se najbliži (spojeni ostaju spojeni – izbor korisnika 21.12.)
        const bs = k.map(q => slobodni().find(g => kljucBoksa(g) === q) || slobodni().filter(g => Math.abs(g.x - x0(q)) < g.sirina / 2).sort((a, b) => Math.abs(a.x - x0(q)) - Math.abs(b.x - x0(q)))[0]);
        if (bs.some(g => !g) || bs.some((g, j) => j && Math.abs(bs[j - 1].x + bs[j - 1].sirina - g.x) > 0.5)) continue;   // samo boksevi jedan do drugog, istim redom
        const w = Math.round(bs.reduce((a, g) => a + g.sirina, 0) * 10) / 10, odZida = Math.max(...bs.map(g => g.odZida || 0)), dub = Math.min(...bs.map(g => g.dubina));
        const sir = Math.round(w / delova * 10) / 10, nove = Array.from({ length: delova }, (_, j) => { const s = j < delova - 1 ? sir : Math.round((w - sir * (delova - 1)) * 10) / 10;
            return element({ ...bs[0], naziv: `Boks ${s}${bs.some(g => g.iznadProzora) ? " (i iznad prozora)" : ""}`, sirina: s, x: Math.round((bs[0].x + j * sir) * 10) / 10, dubina: dub, odZida, bi: null, prozorKljuc: undefined, boksSpojen: grupa, boksDelova: delova, iznadProzora: bs.some(g => g.iznadProzora) }); });
        z.gornjiRed.splice(z.gornjiRed.indexOf(bs[0]), 1, ...nove); z.gornjiRed = z.gornjiRed.filter(g => !bs.includes(g));
    }
    const uklonjeni = o.boksUkloni || [];                                          // 🗑 uklonjen boks (izbor korisnika): o.boksUkloni = ["A:63"]
    if (uklonjeni.length) z.gornjiRed = z.gornjiRed.filter(g => !(g.boks && uklonjeni.includes(kljucBoksa(g))));
    // boksevi se nikad ne preklapaju (ručni, spojeni i iznad prozora): kasniji se skrati do kraja prethodnog, a ako ne ostane bar 150 mm – ukloni se
    const bk = z.gornjiRed.filter(g => g.boks).sort((a, b) => a.x - b.x || (b.iznadProzora ? 1 : 0) - (a.iznadProzora ? 1 : 0));
    for (let i = 1; i < bk.length; i++) { const pre = bk.slice(0, i).filter(g => z.gornjiRed.includes(g)).pop(), g = bk[i]; if (!pre) continue;
        const kraj = pre.x + pre.sirina; if (g.x >= kraj - 0.5) continue;
        if (g.iznadProzora && !pre.iznadProzora) { const wp = Math.round((g.x - pre.x) * 10) / 10; if (wp < 15) z.gornjiRed.splice(z.gornjiRed.indexOf(pre), 1); else { pre.sirina = wp; pre.naziv = String(pre.naziv || "Boks").replace(/\d+(\.\d+)?/, String(wp)); } continue; }   // boks iznad prozora ostaje, skrati se onaj pre njega
        const w = Math.round((g.x + g.sirina - kraj) * 10) / 10;
        if (w < 15) { z.gornjiRed.splice(z.gornjiRed.indexOf(g), 1); continue; }
        g.x = Math.round(kraj * 10) / 10; g.sirina = w; g.naziv = String(g.naziv || "Boks").replace(/\d+(\.\d+)?/, String(w)); }
}
// Samostojeći frižider: mere frižidera (od korisnika ili po šifri uređaja); niša = širina frižidera + 1 cm sa svake strane
export const FRIZIDER = { sirina: 60, visina: 186, dubina: 65, razmakGore: 3, vazduh: 1, korpusIznadDubina: 51 };   // korpus iznad: širina frižidera + 10 mm, dubina 510 + front (560 − 50 od pozadi, za vazduh)
export const vrhKuhinje = () => STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak + STANDARD.gornjiVisina + (STANDARD.boksevi ? MASKA_BOKSA + STANDARD.boksVisina : 0);   // gornja linija (vrh gornjih, ili vrh bokseva kad ih ima)
// Obloga zida (iverica 18 mm, kad nema pločica): od radne ploče do dna gornjih, duž radne ploče; ne ide iza stuba, visokih i frižidera, ni preko prozora
export const OBLOGA_DEB = 1.8, OBLOGA_KOMAD = 280;
// Ugao (28.12., o.sirenje 6): ploča ide do ugla i na zidu bez slepog korpusa, jer se iznad radne ploče vidi; ranije složene kuhinje ostaju iste dok se ponovo ne slože
export function oblogaZida(z, o = {}, zidovi = null) {
    if (vrstaPlocica(z.kljuc, { ...o, obloga: true }) !== "obloga") return [];
    const i = zidovi && (o.sirenje == null || o.sirenje >= 6) ? zidovi.findIndex(q => q.kljuc === z.kljuc) : -1, pre = i > 0 ? zidovi[i - 1] : null, posle = i >= 0 ? zidovi[i + 1] : null;
    const doUgla = (q, kraj) => { const l = q ? (q.donjiRed || []).filter(e => e.x != null) : [], e = kraj ? l[l.length - 1] : l[0]; return !!e && !e.kolona && !e.stub && e.tip === "DONJI" && !e.prazno && (kraj ? q.duzina - e.x - e.sirina < 5 : e.x < 5); };   // u uglu je donji korpus susednog zida, pa je iznad njega slobodan zid
    const seg = [];
    let tek = null;
    for (const e of z.donjiRed || []) {
        const ide = !e.kolona && !e.stub && ((e.tip === "DONJI" && !e.prazno) || (e.deko && !e.visoki));
        if (!ide) { tek = null; continue; }
        if (tek && Math.abs(tek[1] - e.x) < 0.5) tek[1] = e.x + e.sirina; else seg.push(tek = [e.x, e.x + e.sirina]);
    }
    if (seg.length && z.pocetak > 20 && Math.abs(seg[0][0] - z.pocetak) < 5 && doUgla(pre, true)) seg[0][0] = OBLOGA_DEB;
    if (seg.length && z.krajUgla > 20 && Math.abs(z.duzina - z.krajUgla - seg[seg.length - 1][1]) < 5 && doUgla(posle, false)) seg[seg.length - 1][1] = z.duzina - OBLOGA_DEB;
    const radnaVrh = STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina;
    let out = seg;
    for (const p of (o.prozori || []).filter(p => p && p.zid === z.kljuc && p.sirina > 0 && (Number(p.parapet) || 90) < radnaVrh + STANDARD.razmak)) {
        const a = p.x, b = p.x + p.sirina;
        out = out.flatMap(([x0, x1]) => b <= x0 || a >= x1 ? [[x0, x1]] : [[x0, Math.min(x1, a)], [Math.max(x0, b), x1]].filter(([u, v]) => v - u >= 5));
    }
    return out.map(([a, b]) => [Math.round(a * 10) / 10, Math.round(b * 10) / 10]);
}
function mestoZaFrizider(o) {
    const s = Number(o.frizSirina) || FRIZIDER.sirina, v = Number(o.frizVisina) || FRIZIDER.visina, d = Number(o.frizDubina) || FRIZIDER.dubina;
    // niša = frižider + 10 mm (cirkulacija vazduha) + 2 × 18 mm deko maske – bez W908 stranica (npr. 600 → 646 mm)
    return { prazno: true, frizider: true, frizRam: true, naziv: "Mesto za samostojeći frižider", sirina: Math.round((s + FRIZIDER.vazduh + 2 * DEKO) * 10) / 10, frizSirina: s, frizVisina: v, frizDubina: d };
}
// Korpus iznad samostojećeg frižidera: od vrha frižidera + 3 cm slobodno do gornje linije kuhinje (ako ima bar 15 cm)
function korpusIznadFrizidera(e) {
    const ispod = e.frizRam ? DEKO : 0;                                   // samostojeći: između frižidera i korpusa vodoravna deko maska 18 mm (dezen bočnih maski)
    const od = Math.ceil((e.frizVisina || FRIZIDER.visina) + FRIZIDER.razmakGore) + ispod, h = Math.floor(vrhKuhinje() - od);
    if (h < 15) return null;
    const ram = e.frizRam ? DEKO : 0, sir = Math.round((e.sirina - 2 * ram) * 10) / 10;      // korpus iznad je između deko maski: širina frižidera + 10 mm
    return element({ naziv: `Gornji iznad frižidera ${sir}`, vrsta: "Gornji iznad frižidera", tip: "GORNJI", sirina: sir, visina: h,
        dubina: e.frizRam ? FRIZIDER.korpusIznadDubina : Math.min(60, Math.round(e.frizDubina || FRIZIDER.dubina)) - FRIZ_KRACE, frontCount: sir >= 60 ? 2 : 1, shelfCount: 0, zOd: od, iznadFrizidera: true, maskaIspod: ispod || 0, x: e.x + ram });
}
// donji red od a do b: samo praznine i maske (bez korpusa)
const samoMaske = (z, a, b) => b - a > 0.05 && (l => l.length > 0 && l.every(e => e.maska && !e.stub) && Math.abs(l.reduce((s, e) => s + e.sirina, 0) - (b - a)) < 0.3)(z.donjiRed.filter(e => e.x < b - 0.05 && e.x + e.sirina > a + 0.05));
// PRAVILO „gornji red je uvek spojen“ (korisnik 28.12.): od ugla ili zida do kraja zida, izuzev visokih elemenata, vrata i maski, nema praznog mesta.
// Rupa do 150 mm ide u susedni viseći, a od 150 mm je poseban viseći (uži od 300 mm je otvorena polica).
export function slobodnoGore(z) {                                     // [[od, do]] na zidu gde mora da stoji viseći, a nema ga
    if (!(z.donjiRed || []).length) return [];
    const pun = e => e.deko || e.vertFioka || e.visoki || e.kolona || e.frizRam || e.frizider || e.tip === "PLAKAR" || e.stub || e.ugao || e.prazno && /frižider/i.test(e.naziv || "");
    const a = (z.pocetak || 0) > 0 ? (z.ugaoGornjiBezP ? ZAZOR_ZID : z.pocetakGornji ?? z.pocetak) : startZida(z), b = (z.krajUgla || 0) > 0 ? z.duzina - (z.ugaoGornjiBezK ? ZAZOR_ZID : z.krajGornji || z.krajUgla) : krajZida(z);
    const l = [...z.donjiRed.filter(pun), ...z.gornjiRed.filter(g => !g.boks)].map(e => [e.x, e.x + e.sirina]).sort((p, q) => p[0] - q[0]), out = []; let x = a;
    for (const [p, q] of [...l, [b, b]]) { const k = Math.min(p, b); if (k - x > 0.3) out.push([r1(x), r1(k)]); x = Math.max(x, q); }
    return out;
}
function popuniGornjiRed(z, o) {
    for (const [a, b] of slobodnoGore(z)) {
        const r = z.gornjiRed.filter(g => !g.deko && !g.iznadFrizidera && !g.stub), w = r1(b - a), L = r.find(g => Math.abs(g.x + g.sirina - a) < 0.3), D = r.find(g => Math.abs(g.x - b) < 0.3);
        const s = [L, D].find(g => pomicanGornji(g) && !g.aspirator) || [L, D].find(g => g && g.aspirator) || [L, D].find(g => g && g.ugao);
        if (w >= 15) { const g = gornjiEl(o, w, a, false); g.zid = z.kljuc; if (!L || !D) g.uzUgao = !!((s || {}).uzUgao); z.gornjiRed.push(g); }
        else if (!s) continue;
        else { const x = s === L ? s.x : a, sir = r1(s.sirina + w);
            if (s.ugao) { s.naziv = s.naziv.replace(/[\d.]+$/, String(sir)); s.sirina = sir; s.x = x; if (s.led) s.ledM = (s.ledM || 0) + w / 100; }
            else { const g = gornjiEl(o, sir, x, !!s.aspirator); g.zid = z.kljuc; if (s.aspirator) g.aspSiri = true; if (s.uzUgao) g.uzUgao = true; z.gornjiRed.splice(z.gornjiRed.indexOf(s), 1, g); } }
        z.gornjiRed.sort((p, q) => p.x - q.x);
    }
}
// Viseći iznad vrata sobe (korisnik 29.12.): samo kad viseći idu do plafona; niži korpus u dezenu donjih frontova, 20 mm iznad otvora. o.iznadVrata = sva vrata, o.iznadVrataM = izbor za pojedina
export let RAZMAK_VRATA = 2; export const kljucVrata = (z, e) => `${z.kljuc}:${Math.round(e.stubX != null && Math.abs(e.stubX - VRATA_BOK - e.x) < 0.06 ? e.stubX - STUB_RAZMAK : e.x)}`;   // oznaka vrata ostaje ista i kad se promeni zazor sa strane
// uz boksove iznad vrata ide boks u liniji ostalih, a na zidu bez bokseva (viseći do vrha) viseći do vrha (korisnik 30.12.)
const vrataTop = (o, z, e) => (e.visinaP || 205) + (Number((o.razmakVrata || {})[kljucVrata(z, e)]) || RAZMAK_VRATA), dnoBokseva = () => r1(gornjiDno() + STANDARD.gornjiVisina + MASKA_BOKSA);
const KLAPNA = { klapna: true, amortizer: true, frontCount: 1, shelfCount: 0, vrsta: "Boks (klapna nagore)" };   // boks iznad otvora tamo gde nema reda bokseva: isti prostor, jedan front koji se diže
const vrhVisecihZida = (o, z) => gornjiDno() + STANDARD.gornjiVisina + (STANDARD.boksevi && !z.viseciNizi ? MASKA_BOKSA + STANDARD.boksVisina : 0);
// izabran element iznad otvora kad su viseći niski: do njihovog vrha nema 150 mm, pa ide do plafona
const vrhIznad = (o, vrh, dno, tip) => { const pl = tip && o.visinaProstora > 0 ? r1(o.visinaProstora - MONTAZA_GORE - DEKO_LAJSNA_DEB) : 0; return vrh - dno < 15 && pl - dno >= 15 ? pl : vrh; };
export const boksIznadVrata = (o, z, e) => STANDARD.boksevi && boksNaZidu(o, z.kljuc) && tipOtvora(o, "V" + kljucVrata(z, e)) !== "viseci" && vrataTop(o, z, e) <= dnoBokseva() - MASKA_BOKSA + 0.05;
export const mozeIznadVrata = (o, z, e) => { if (!e || !e.stub || e.prepreka !== "vrata" || e.sirina < 30 || o.gornji === false || bezVisecih(o, z.kljuc)) return false;
    if (tipOtvora(o, "V" + kljucVrata(z, e))) return boksIznadVrata(o, z, e) || (d => vrhIznad(o, vrhVisecihZida(o, z), d, true) - d >= 15)(vrataTop(o, z, e) + DEKO);
    if (STANDARD.boksevi && boksNaZidu(o, z.kljuc)) return boksIznadVrata(o, z, e); return (STANDARD.boksevi ? !z.viseciNizi : !o.boksevi && (o.gornjiVisina ?? "plafon") === "plafon") && vrhVisecihZida(o, z) - (e.visinaP || 205) - RAZMAK_VRATA - DEKO >= 15; };
export const vrataPodrazumevano = o => o.iznadVrata ?? (o.sirenje == null || o.sirenje >= 9);
export const imaIznadVrata = (o, z, e) => mozeIznadVrata(o, z, e) && ((o.iznadVrataM || {})[kljucVrata(z, e)] ?? vrataPodrazumevano(o));
function visecIznadVrata(z, o, e) {
    const g = gornjiEl(o, e.sirina, e.x, false), rz = Number((o.razmakVrata || {})[kljucVrata(z, e)]) || RAZMAK_VRATA, dno0 = r1((e.visinaP || 205) + rz + DEKO), vrh = vrhIznad(o, vrhVisecihZida(o, z), dno0, tipOtvora(o, "V" + kljucVrata(z, e))), zOd = Math.min(dno0, r1(vrh - 15)), br = (o.vrataGornjih || {})[z.kljuc + ":" + Math.round(e.x)] || (e.sirina > 45 ? 2 : 1);
    return Object.assign(g, { zid: z.kljuc, stub: true, iznadVrata: true, maskaDole: true, boksDonji: true, zOd, ...(vrh > vrhVisecihZida(o, z) + 0.05 ? { doPlafona: true } : {}), visina: r1(vrh - zOd), frontCount: br, shelfCount: 0, led: false, ledM: 0, x0: Math.round(e.x), naziv: `Viseći iznad vrata ${e.sirina}`, vrsta: "Viseći iznad vrata" }, tipOtvora(o, "V" + kljucVrata(z, e)) === "boks" ? { ...KLAPNA, naziv: `Boks iznad vrata ${e.sirina}` } : {});
}
// Mesta iznad vrata i prozora za pogled odozgo i meni: { kljuc, zid, vrsta, x, sirina, ima }. Prozor niži od visećih nema svoje mesto: iznad njega idu obični viseći
export function otvoriGore(plan) {
    const o = plan.opcije || {}, l = []; for (const z of plan.zidovi) { const g = z.gornjiRed.filter(e => !e.deko && (e.iznadVrata || e.iznadProzora));
        const mesto = (vrsta, kljuc, x, sirina) => { const e = g.find(e => !!(vrsta === "prozor" ? e.iznadProzora : e.iznadVrata) && e.x < x + sirina - 1 && e.x + e.sirina > x + 1); l.push({ kljuc, zid: z.kljuc, vrsta, x, sirina, ima: e ? e.boks || e.klapna ? "boks" : "viseci" : null }); };
        for (const e of z.donjiRed) if (e.stub && e.prepreka === "vrata" && e.sirina >= 30) mesto("vrata", "V" + kljucVrata(z, e), e.x, e.sirina);
        for (const p of o.prozori || []) if (p && p.zid === z.kljuc && p.sirina > 0 && (Number(p.parapet) || 90) + (Number(p.visina) || 140) + PROZOR_GORE > gornjiDno()) mesto("prozor", "P" + z.kljuc + ":" + Math.round(p.x), p.x, p.sirina); }
    return l;
}
// koliko mm fali da korpusi i zazor oko vrata stanu na zid (0 = staje). Upisana širina korpusa se ne menja sama, pa može da ne stane (1.1.2027.)
// gde korpusi ne staju: po delovima zida između vrata i stubova. mm = koliko je deo duži od mesta, korpusi = redni brojevi koji mogu da se suze i dokle
export function manjkoviZida(plan) {
    const van = [];
    ((plan && plan.zidovi) || []).forEach((z, zi) => {
        if (!z.donjiRed.some(e => e.sirinaMoja) && !z.donjiRed.some(e => e.prepreka === "vrata")) return;
        let od = 0, pom = 0, pre = null; const st = z.donjiRed.map((e, j) => [e, j]).filter(([e]) => e.stub && e.stubX != null);
        const deo = (kraj, mesto, stub) => { const e = z.donjiRed[kraj - 1], k = e ? (e.x || 0) + e.sirina : 0, mm = Math.round((k - mesto - pom) * 10); if (kraj > od && mm > 0) van.push({ zi, zid: z.kljuc, naziv: z.naziv, od, kraj, mm, levo: pre, desno: stub }); pom = Math.max(pom, r1(k - mesto)); };
        for (const [e, j] of st) { const rs = razmakStuba(e); let a = e.stubX - rs; if (a - startZida(z) < 3) a = startZida(z); deo(j, a, e); pom = Math.max(0, r1(e.x - a)); od = j + 1; pre = e; }
        deo(z.donjiRed.length, krajZida(z), null);
    });
    return van;
}
// dokle korpus sme da se suzi kad ga korisnik izabere (cm); null = stalna mera (mašina, rerna, ploča, stub, ugaoni, frižider)
export function najmanjaSirina(e) {
    if (!e || e.prazno || e.deko || e.stub || e.kolona || e.masina || e.rerna || e.mikrotalasna || e.frizider || e.ugao || e.ugaoL || e.ugaoLKrak || e.vertFioka || e.vrataPoVisini || (e.ploca && !e.hasSink) || !(e.tip === "DONJI" || e.tip === "PLAKAR")) return null;
    const [min] = GRANICE[klasaSirenja(e)]; return min < e.sirina - 0.05 ? min : null;
}
export const faliOkoVrata = plan => Math.max(0, ...manjkoviZida(plan).map(q => q.mm));
// otvor na dodirnutom mestu: baš taj, ili najbliži do 300 mm
export const otvorNa = (plan, m) => m && otvoriGore(plan).filter(q => q.zid === m.zid).map(q => ({ q, d: Math.max(0, q.x - m.x, m.x - q.x - q.sirina) })).filter(a => a.d <= 30).sort((a, b) => a.d - b.d).map(a => a.q)[0] || null;
// izmena opcija: tip = "viseci" | "boks" | null (skini). Ranije uklonjen korpus na tom mestu se vraća
export function izmenaOtvora(po, q, tip) {
    const M = q.vrsta === "vrata" ? "iznadVrataM" : "iznadProzoraM", kl = q.kljuc.slice(1), izm = { [M]: { ...(po[M] || {}), [q.vrsta === "vrata" ? kl : q.kljuc]: !!tip } }; if (!tip) return izm;
    izm.iznadOtvora = { ...(po.iznadOtvora || {}), [q.kljuc]: tip }; if (po.gornji === false) izm.gornji = true;
    const tu = k => { const [z, x] = String(k).split(":"), v = parseFloat(x) % 10000; return z === q.zid && v > q.x - 15 && v < q.x + q.sirina + 5; };
    if (po.zamenaGornjih) izm.zamenaGornjih = Object.fromEntries(Object.entries(po.zamenaGornjih).filter(([k, v]) => !(v === "prazno" && tu(k)))); if (po.boksUkloni) izm.boksUkloni = po.boksUkloni.filter(k => !tu(k));
    return izm;
}
// Gornji red iznad donjih (osim iznad visokara i frižidera); iznad ploče aspirator; u uglu gornji slepi element
function napraviGornji(z, o) {
    z.gornjiRed = [];
    for (const e of z.donjiRed) {
        if (e.deko || e.vertFioka) continue;                         // iznad bočne deko maske i vertikalne fioke (od poda) nema gornjeg
        if (o.gornji === false && !e.frizider) continue;            // bez gornjih: ostaje samo korpus iznad frižidera
        if (e.frizider || (e.prazno && /frižider/i.test(e.naziv || ""))) { const k = korpusIznadFrizidera(e); if (k) { k.zid = z.kljuc; z.gornjiRed.push(k); } continue; }
        if (e.stub && e.prepreka === "vrata") { if (imaIznadVrata(o, z, e) && !boksIznadVrata(o, z, e)) z.gornjiRed.push(visecIznadVrata(z, o, e)); continue; }   // iznad vrata samo po izboru
        if (e.stub && e.prepreka === "radijator") { const g = gornjiEl(o, e.sirina, e.x, false); g.zid = z.kljuc; g.stub = true; z.gornjiRed.push(g); continue; }
        if (e.stub) {                                                           // viseći ispred stuba: plitak korpus (najmanje 150 mm) ili maska, front u ravni sa ostalima
            const ost = Math.round((STANDARD.gornjiDubina - (e.stubDubina || 0)) * 10) / 10;
            if (ost >= STUB_KORPUS_MIN && e.sirina >= 15) { const g = gornjiEl(o, e.sirina, e.x, false); Object.assign(g, { zid: z.kljuc, stub: true, dubina: ost, odZida: e.stubDubina, naziv: `Plitak viseći ispred stuba ${e.sirina}` }); z.gornjiRed.push(g); }
            else if (ost >= 0) z.gornjiRed.push({ deko: true, gornjiDeko: true, prednjaMaska: true, tip: "DEKO", naziv: "Deko maska ispred stuba (gornji)", vrsta: "Deko maska ispred stuba", sirina: e.sirina, x: e.x, zid: z.kljuc,
                zOd: gornjiDno(), visina: STANDARD.gornjiVisina, dubina: STANDARD.gornjiDubina, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1 });
            continue;
        }
        if (e.uklonjeno) { if (e.sirina >= 15) { const g = gornjiEl(o, e.sirina, e.x, false); g.zid = z.kljuc; z.gornjiRed.push(g); } continue; }   // uklonjen je samo donji: viseći ostaje dok i njega korisnik ne ukloni
        if ((e.prazno && !e.maska && !e.sporet) || e.tip === "PLAKAR" || e.maska) continue;   // iznad samostojećeg šporeta ide aspirator
        if (e.ugao) {
            // gornji slepi ide do zida u uglu (bez zazora od 7 mm koji ima donji red); dodatni deo ide u vrata
            const levoU = e.slepoDesno === false; if (levoU ? o.visecDoP : o.visecDoK) {   // susedni zid je nizak: običan viseći do kraja zida
                const x1 = levoU ? ZAZOR_ZID : e.x, x2 = levoU ? e.x + e.sirina : z.duzina - ZAZOR_ZID, g = gornjiEl(o, Math.round((x2 - x1) * 10) / 10, x1, false); g.zid = z.kljuc; z.gornjiRed.push(g); continue; }
            const zub = (levoU ? z.zubL : z.zubD) || 0, dZ = (levoU ? zubPre(z) : zubPosle(z)) - zub, gS = UGAO.gornjiSirina + dZ, prag = dZ || zub ? 25 : 30, doZida = Math.round(((levoU ? e.x : z.duzina - (e.x + e.sirina)) - zub) * 10) / 10;
            const w0 = Math.round((gS + (doZida > 0 && doZida < 5 + (e.odUgla || 0) ? doZida : 0)) * 10) / 10, dodatak = Math.round((e.sirina - gS) * 10) / 10, uVrata = dodatak > 0.05 && dodatak < prag ? dodatak : 0, w = Math.round((w0 + uVrata) * 10) / 10;   // premalo za poseban viseći: ide u vrata ugaonog, bez rupe (korisnik 25.12.)
            if (dodatak >= prag && !levoU) { const g = gornjiEl(o, dodatak, e.x, false); g.zid = z.kljuc; z.gornjiRed.push(g); }
            if (!(levoU ? z.ugaoGornjiBezP : z.ugaoGornjiBezK)) z.gornjiRed.push(element({ naziv: `Gornji ugaoni (slepi ugao) ${w}`, vrsta: "Gornji ugaoni – slepi ugao", tip: "GORNJI", sirina: w,
                visina: STANDARD.gornjiVisina, dubina: STANDARD.gornjiDubina, frontCount: 1, slepiUgao: 1, slepoCm: UGAO.gornjiSlepo + dZ, shelfCount: policeGornjih(o), ugao: true, slepoDesno: !levoU,
                led: !!o.led, ledM: o.led ? (w - UGAO.gornjiSlepo - dZ) / 100 : 0, x: levoU ? Math.round((e.x + gS - w0) * 10) / 10 : Math.round((e.x + e.sirina - gS - uVrata) * 10) / 10, zid: z.kljuc }));
            if (dodatak >= prag && levoU) { const g = gornjiEl(o, dodatak, Math.round((e.x + gS) * 10) / 10, false); g.zid = z.kljuc; z.gornjiRed.push(g); }
            continue;
        }
        if (e.ploca && o.aspirator !== false && e.plocaStrana) { const g = gornjiEl(o, e.sirina, e.x, true); g.zid = z.kljuc; g.aspSiri = true; z.gornjiRed.push(g); continue; }   // korpus ploče proširen uz visoki: gornji za aspirator iste širine (pravilo korisnika)
        if (e.ploca && o.aspirator !== false && e.sirina !== ASPIRATOR_SIRINA(o)) {        // aspirator je uvek 60 cm (osim ako se ne traži drugačije); ostatak je običan gornji
            const a = Math.min(e.sirina, ASPIRATOR_SIRINA(o)), ost = e.sirina - a, levo = Math.floor(ost / 2), desno = ost - levo;
            let x = e.x;
            for (const [w, asp] of [[levo, false], [a, true], [desno, false]]) { if (w <= 0) continue; const g = gornjiEl(o, w, x, asp); g.zid = z.kljuc; z.gornjiRed.push(g); x += w; }
            continue;
        }
        const g = gornjiEl(o, e.sirina, e.x, !!e.ploca && o.aspirator !== false);
        g.zid = z.kljuc;
        z.gornjiRed.push(g);
    }
    if (z.pocetakGornji != null && z.donjiRed.length && z.gornjiRed.length && !z.gornjiRed[0].iznadFrizidera && !z.gornjiRed[0].iznadVrata) {   // zid B: gornji red počinje 32 cm od ugla
        // Gornji su uvek iste širine kao donji ispod njih (pravilo korisnika); jedino ugao odstupa:
        // između gornjeg slepog ugla (32 cm) i početka donjeg reda (60 cm) ide poseban uski gornji element (deo ugla).
        // gornji red je uvek spojen (korisnik 28.12.): i kad je između ugla i prvog korpusa praznina ili maska, viseći popunjava sve do prvog
        const prvi = z.gornjiRed[0], pom = samoMaske(z, z.pocetak || 0, prvi.x) ? r1(prvi.x - (z.pocetak || 0)) : 0, razlika = Math.round(((z.pocetak || 0) + pom - (z.ugaoGornjiBezP ? ZAZOR_ZID : z.pocetakGornji)) * 10) / 10;
        if (razlika > 0 && Math.abs(prvi.x - (z.pocetak || 0) - pom) < 0.5) { const g = gornjiEl(o, razlika, prvi.x - razlika, false); g.zid = z.kljuc; g.uzUgao = true; z.gornjiRed.unshift(g); }
    }
    if ((z.krajGornji || 0) > 0 && z.gornjiRed.length) {                       // isto na desnom kraju (slepi je na sledećem zidu)
        const p = z.gornjiRed[z.gornjiRed.length - 1], k = p.x + p.sirina, pom = samoMaske(z, k, krajZida(z)) ? r1(krajZida(z) - k) : 0, razlika = Math.round((z.krajUgla + pom - (z.ugaoGornjiBezK ? ZAZOR_ZID : z.krajGornji)) * 10) / 10;
        if (!p.iznadFrizidera && !p.iznadVrata && razlika > 0 && Math.abs(k + pom - krajZida(z)) < 0.5) { const g = gornjiEl(o, razlika, Math.round(k * 10) / 10, false); g.zid = z.kljuc; g.uzUgao = true; z.gornjiRed.push(g); }
    }
    // maska u donjem redu ne pravi rupu između visećih: susedni običan viseći se produži do sledećeg (korisnik 25.12.)
    for (const d of z.donjiRed.filter(e => e.maska && !e.stub && e.sirina > 0.3)) { const r = z.gornjiRed.filter(g => !g.deko && !g.iznadVrata).sort((p, q) => p.x - q.x), L = r.filter(g => g.x + g.sirina <= d.x + 0.3).pop(), D = r.find(g => g.x >= d.x + d.sirina - 0.3); if (!L || !D) continue;
        const uzF = [L, D].filter(g => g.iznadFrizidera).length * DEKO, rupa = Math.round((D.x - L.x - L.sirina - uzF) * 10) / 10; if (rupa < 0.3 || Math.abs(rupa - d.sirina) > 0.3) continue;   // uz frižider ostaje mesto za njegovu masku 18 mm
        const sire = [L, D].find(g => pomicanGornji(g) && !g.aspirator && g.sirina + rupa <= GORNJI_MAX) || [L, D].find(g => g.ugao && !g.stub) || [L, D].find(g => pomicanGornji(g)); if (!sire) continue;
        const sir = Math.round((sire.sirina + rupa) * 10) / 10, xN = sire === L ? L.x : Math.round((D.x - rupa) * 10) / 10; if (sire.ugao) { sire.naziv = sire.naziv.replace(/[\d.]+$/, String(sir)); Object.assign(sire, { sirina: sir, x: xN, ...(sire.led ? { ledM: (sire.ledM || 0) + rupa / 100 } : {}) }); continue; }
        const n = gornjiEl(o, sir, xN, !!sire.aspirator); if (sire.aspirator) n.aspSiri = true; n.zid = z.kljuc; if (sire.uzUgao) n.uzUgao = true; z.gornjiRed.splice(z.gornjiRed.indexOf(sire), 1, n); }
    if (o.gornji !== false) popuniGornjiRed(z, o);
    if (o.gornji !== false) { visecDoZida(z); okoProzora(z, o); }
    aspirator600(z, o);
    spojiUskeGornje(z, o);
    podeliSirokeGornje(z, o);
    rucniGornji(z, o);
    z.gornjiRed.forEach(g => { g.x0 = g.x0 ?? Math.round(g.x); });   // položaj pre ručnih širina: ključ za ručne izmene gornjeg
    spojeniGornji(z, o);
    podeljeniGornji(z, o);
    spojeniGornji(z, o);                                              // spoj delova posle podele (npr. 202 + 202 iz „Podeli na 2“)
    prelomiKosine(z, o);
    zoneGornjih(z, o);
    rucneSirineGornjih(z, o);
}
// Viseći pomereni bez obzira na donje (traženo 25.12.): o.gornjiRucno = { A: [{ a, b, l: [{ k: ključ, w: širina, asp }] }] } – niz visećih od a do b se slaže po zapisu.
// Kad se dužina niza promeni (drugi visoki korpus, nova mera), razliku uzima poslednji viseći; ako ne može, taj niz opet prati donje.
export const pomicanGornji = g => !!g && !g.deko && !g.boks && !g.stub && !g.ugao && !g.iznadFrizidera && !g.iznadProzora;
function rucniGornji(z, o) {
    const zapis = o.gornji !== false && (o.gornjiRucno || {})[z.kljuc]; if (!Array.isArray(zapis)) return;
    let nizovi = z.gornjiRed.reduce((a, e) => { const n = a[a.length - 1], p = n && n[n.length - 1]; if (!pomicanGornji(e)) a.push([]); else if (p && Math.abs(p.x + p.sirina - e.x) < 0.5) n.push(e); else a.push([e]); return a; }, []).filter(n => n.length);
    for (const s of zapis) {
        const kraj = n => n[n.length - 1].x + n[n.length - 1].sirina, pre = n => Math.min(kraj(n), s.b) - Math.max(n[0].x, s.a), n = nizovi.filter(q => pre(q) > 1).sort((a, b) => pre(b) - pre(a))[0]; if (!n) continue;
        const l = s.l.map(q => ({ ...q })), d = r1(kraj(n) - n[0].x - l.reduce((a, q) => a + q.w, 0));
        if (Math.abs(d) > 0.04) { const q = [...l].reverse().find(q => !q.asp && q.w + d >= 15); if (!q) continue; q.w = r1(q.w + d); }
        let x = n[0].x; const novi = l.map((q, i) => { const g = gornjiEl(o, q.w, r1(x), !!q.asp); Object.assign(g, { zid: z.kljuc, x0: q.k }); if (!i && n[0].uzUgao || i === l.length - 1 && n[n.length - 1].uzUgao) g.uzUgao = true; x += q.w; return g; });
        z.gornjiRed.splice(z.gornjiRed.indexOf(n[0]), n.length, ...novi); nizovi = nizovi.filter(q => q !== n);
    }
}
// Spojeni gornji (izbor korisnika, Ctrl + klik ili 🔗 Spoji): o.gornjiSpoj = ["A:123|A:183"] – dva susedna obična gornja postaju jedan (do 1200 mm), ključ ostaje levi
function spojeniGornji(z, o) {
    for (const par of o.gornjiSpoj || []) {
        const [a, b] = String(par).split("|"); if (!a || !b || !a.startsWith(z.kljuc + ":")) continue;
        const spojiv = g => !g.deko && !g.boks, L = z.gornjiRed.find(g => z.kljuc + ":" + g.x0 === a && spojiv(g)), D = z.gornjiRed.find(g => z.kljuc + ":" + g.x0 === b && spojiv(g));
        if (!L || !D || Math.abs(L.x + L.sirina - D.x) > 0.5) continue;
        const n = gornjiEl(o, Math.round((L.sirina + D.sirina) * 10) / 10, L.x, false); Object.assign(n, { zid: z.kljuc, x0: L.x0, uzUgao: L.uzUgao || D.uzUgao, doProzora: L.doProzora || D.doProzora, spojen: true });
        z.gornjiRed.splice(z.gornjiRed.indexOf(L), 2, n);
    }
}
// Podeljeni gornji (izbor korisnika, ✂ Podeli na 2 / 3): o.gornjiPodela = { "A:123": 2 } – jedan obični gornji postaje n jednakih (svaki najmanje 400 mm).
// Prvi deo zadržava ključ (x0), ostali dobijaju ključ "x0_j" da bi im se posle mogle menjati mere.
export const mozePodelaGornjeg = (g, n) => !!g && !g.deko && !g.boks && g.sirina / n >= 15 - 0.05;   // pravila (400 mm, fiksni korpusi) su samo napomena u aplikaciji
function podeljeniGornji(z, o) {
    for (const [kl, n] of Object.entries(o.gornjiPodela || {})) {
        if (!kl.startsWith(z.kljuc + ":") || !(n >= 2)) continue;
        const g = z.gornjiRed.find(x => z.kljuc + ":" + x.x0 === kl);
        if (!g || !mozePodelaGornjeg(g, n)) continue;
        const delovi = []; let x = g.x;
        for (let j = 0; j < n; j++) {
            const w = j === n - 1 ? Math.round((g.x + g.sirina - x) * 10) / 10 : Math.round(g.sirina / n * 10) / 10;
            const d = gornjiEl(o, w, Math.round(x * 10) / 10, false); Object.assign(d, { zid: z.kljuc, x0: j ? g.x0 + "_" + j : g.x0, uzUgao: g.uzUgao, doProzora: g.doProzora, podeljen: true });
            delovi.push(d); x += w;
        }
        z.gornjiRed.splice(z.gornjiRed.indexOf(g), 1, ...delovi);
    }
}
// Ručna širina gornjeg korpusa (izbor korisnika): o.gornjiSirine = { "A:123": 45 } (ključ = zid + položaj pre izmene, cm).
// Razliku preuzima susedni obični gornji (desni, pa levi), tako da red ostaje iste dužine; nijedan nije uži od 300 mm ni širi od 1200 mm.
export let GORNJI_MAX = 80;
export const menjaSirinuGornjeg = g => !!g && !g.deko && !g.stub && !g.boks && !g.ugao && !g.aspirator && !g.iznadFrizidera && !g.iznadProzora;
function rucneSirineGornjih(z, o) {   // ručna širina se prihvata bez obzira na pravila (izbor korisnika 21.12.): i aspirator, ugao, iznad frižidera; razliku preuzima susedni obični viseći koliko može
    const ruc = o.gornjiSirine || {}, r = v => Math.round(v * 10) / 10;
    const zameni = (stari, sirina, x) => {
        if (!menjaSirinuGornjeg(stari)) { Object.assign(stari, { sirina, x }); if (stari.naziv) stari.naziv = stari.naziv.replace(/\d+(\.\d+)?(?!.*\d)/, String(sirina)); return stari; }   // poseban viseći ostaje iste vrste
        const n = gornjiEl(o, sirina, x, false); Object.assign(n, { zid: z.kljuc, x0: stari.x0, uzUgao: stari.uzUgao, doProzora: stari.doProzora, sirinaRucna: stari.sirinaRucna });
        z.gornjiRed.splice(z.gornjiRed.indexOf(stari), 1, n); return n; };
    for (const pocetni of [...z.gornjiRed]) {
        const kl = pocetni.x0 ?? Math.round(pocetni.x), zeli = Number(ruc[z.kljuc + ":" + kl]);   // i viseći bez x0 (npr. aspirator iznad ploče): ključ po položaju
        const g = z.gornjiRed.includes(pocetni) && !pocetni.deko && !pocetni.boks ? pocetni : z.gornjiRed.find(x => x.x0 != null && x.x0 === pocetni.x0 && !x.deko && !x.boks);
        if (!g || !(zeli > 0)) continue;
        const i = z.gornjiRed.indexOf(g), des = z.gornjiRed[i + 1], lev = z.gornjiRed[i - 1];
        const D = menjaSirinuGornjeg(des) && Math.abs(g.x + g.sirina - des.x) < 0.5 ? des : null;
        const L = menjaSirinuGornjeg(lev) && Math.abs(lev.x + lev.sirina - g.x) < 0.5 ? lev : null;
        const moze = s => !s ? [0, 0] : [Math.max(0, s.sirina - 1), Infinity];   // sused može da da do 10 mm, a da primi koliko god
        const zeljeno = r(zeli - g.sirina);
        if (!zeljeno) { g.sirinaRucna = true; continue; }
        const [dD, pD] = moze(D), [dL, pL] = moze(L);
        const raz = zeljeno > 0 ? Math.min(zeljeno, dD + dL) : -Math.min(-zeljeno, pD + pL);
        const lPrvi = o.smerGornjih === "L", odPrvog = (d, p) => raz > 0 ? Math.min(raz, d) : -Math.min(-raz, p);   // izabrani sused (◀ levi / desni ▶) preuzima razliku prvi (izbor korisnika 21.12.)
        const odL = lPrvi ? odPrvog(dL, pL) : r(raz - odPrvog(dD, pD)), odD = lPrvi ? r(raz - odL) : odPrvog(dD, pD);
        let x = g.x;
        if (odL && L) { zameni(L, r(L.sirina - odL), L.x); x = r(g.x - odL); }
        const n = zameni(g, r(zeli), x); n.sirinaRucna = true;            // širina je tačno upisana, i kad susedi ne mogu sve da preuzmu
        if (odD && D) zameni(D, r(D.sirina - odD), r(n.x + n.sirina));
    }
}
// Korpus za aspirator uvek 600 mm: ako je iznad užeg donjeg korpusa, proširi se na 600 (centrirano), a susedni gornji se suze
function aspirator600(z, o) {
    const obican = g => g && !g.deko && !g.stub && !g.ugao && !g.aspirator && !g.iznadFrizidera && !g.iznadProzora;
    for (const g of z.gornjiRed.filter(x => x.aspirator && !x.aspSiri && !x.sirinaRucna && Math.abs(x.sirina - 60) > 0.05)) {
        const i = z.gornjiRed.indexOf(g), lev = z.gornjiRed[i - 1], des = z.gornjiRed[i + 1];
        let fali = Math.round((60 - g.sirina) * 10) / 10, levo = 0, desno = 0;
        const mozeL = obican(lev) && Math.abs(lev.x + lev.sirina - g.x) < 0.5 ? lev.sirina : 0, mozeD = obican(des) && Math.abs(g.x + g.sirina - des.x) < 0.5 ? des.sirina : 0;
        levo = Math.min(mozeL, fali / 2); desno = Math.min(mozeD, fali - levo); levo = Math.min(mozeL, fali - desno);
        const zamena = (stari, sirina, x) => { const n = gornjiEl(o, sirina, x, false); n.zid = z.kljuc; z.gornjiRed.splice(z.gornjiRed.indexOf(stari), 1, n); };
        if (levo > 0) { if (lev.sirina - levo >= 1) zamena(lev, Math.round((lev.sirina - levo) * 10) / 10, lev.x); else z.gornjiRed.splice(z.gornjiRed.indexOf(lev), 1); }
        if (desno > 0) { if (des.sirina - desno >= 1) zamena(des, Math.round((des.sirina - desno) * 10) / 10, des.x + desno); else z.gornjiRed.splice(z.gornjiRed.indexOf(des), 1); }
        const n = gornjiEl(o, Math.round((g.sirina + levo + desno) * 10) / 10, Math.round((g.x - levo) * 10) / 10, true); n.zid = z.kljuc;
        z.gornjiRed.splice(z.gornjiRed.indexOf(g), 1, n);
    }
}
// Pravilo korisnika: viseći element nije uži od 400 mm – uži se spaja sa susednim običnim gornjim (desnim, inače levim)
export const GORNJI_MIN = 40;
function spojiUskeGornje(z, o) {
    const obican = g => g && !g.deko && !g.stub && !g.ugao && !g.aspirator && !g.iznadFrizidera && !g.iznadProzora;
    for (let i = 0; i < z.gornjiRed.length; i++) {
        const g = z.gornjiRed[i];
        if (!obican(g) || g.sirina >= GORNJI_MIN - 0.05) continue;
        const des = z.gornjiRed[i + 1], lev = z.gornjiRed[i - 1];
        const sused = obican(des) && Math.abs(g.x + g.sirina - des.x) < 0.5 ? des : obican(lev) && Math.abs(lev.x + lev.sirina - g.x) < 0.5 ? lev : null;
        if (!sused) continue;
        const x0 = Math.min(g.x, sused.x), w = Math.round((g.sirina + sused.sirina) * 10) / 10;
        const n = gornjiEl(o, w, x0, false); n.zid = z.kljuc; n.uzUgao = g.uzUgao || sused.uzUgao;
        z.gornjiRed.splice(Math.min(i, z.gornjiRed.indexOf(sused)), 2, n);
        i = -1;
    }
    // front ne sme da bude uži od 297 mm: tako uzak viseći je otvorena polica
    if (NOVA) for (const g of z.gornjiRed) if ((obican(g) || g.iznadProzora && !g.boks) && !g.otvoren && g.sirina < 29.95) Object.assign(g, { otvoren: true, frontCount: 0, dubina: Math.round((STANDARD.gornjiDubina + 2.1) * 10) / 10, odZida: -0.3, naziv: `Otvorena polica gornja ${g.sirina}`, vrsta: "Otvorena polica – gornja" });
}
// Pravilo korisnika: obični gornji širi od 100 cm deli se na jednake korpuse (krilo gornjeg do ~50 cm; npr. 125,4 → 2 × 62,7)
export let GORNJI_DELI_PREKO = 80;
// Samostojeći šporet: mesto 610, aspirator 600 – ostatak od 10 mm nije poseban korpus, već se proširi susedni viseći (korisnik, 23.12.).
// Između šporeta i suseda stoji bočna deko maska: ona se pomera zajedno sa ivicom suseda. Prvo sused do ostatka, pa sa druge strane aspiratora;
// bez suseda (kraj zida, ugao, vrata) korpus aspiratora je širi za ostatak.
function uzakUzSporet(z, o) {
    const obican = g => g && !g.deko && !g.stub && !g.ugao && !g.aspirator && !g.iznadFrizidera && !g.iznadProzora, r = v => Math.round(v * 10) / 10, red = z.gornjiRed;
    const siri = (g, w, x) => { const n = gornjiEl(o, r(g.sirina + w), r(x), !!g.aspirator), krila = /^Gornji (jedno|dvo)krilni/.test(g.naziv || ""); promeniSirinu(g, g.sirina + w, true, true); g.x = r(x); if (g.ledM) g.ledM = n.ledM; if (krila && !g.rucnoVrata) Object.assign(g, { frontCount: n.frontCount, vrsta: n.vrsta, naziv: n.naziv }); };
    const uz = (x, desno, uslov) => red.find(g => !g.boks && uslov(g) && Math.abs(desno ? g.x - x : g.x + g.sirina - x) < 0.05);          // element koji počinje (desno) ili se završava (levo) na x
    const susedi = (x, desno) => { const m = uz(x, desno, g => g.deko && g.sirina <= DEKO + 0.05), s = uz(m ? (desno ? m.x + m.sirina : m.x) : x, desno, g => obican(g) && g.sirina >= 10); return { m, s }; };
    for (const e of z.donjiRed.filter(q => q.sporet)) {
        const u = red.find(g => obican(g) && !g.boks && g.sirina < 10 && g.x > e.x - 0.05 && g.x + g.sirina < e.x + e.sirina + 0.05); if (!u) continue;
        const w = u.sirina, a = red.find(g => g.aspirator && (Math.abs(g.x + g.sirina - u.x) < 0.05 || Math.abs(u.x + w - g.x) < 0.05)), desno = a ? u.x > a.x : u.x + w / 2 > e.x + e.sirina / 2;
        const blize = susedi(desno ? u.x + w : u.x, desno), dalje = a ? susedi(desno ? a.x : a.x + a.sirina, !desno) : {}; let siroki = null;
        red.splice(red.indexOf(u), 1);
        // viseći nikad širi od 800 mm (28.12., o.sirenje 2; ranije složene kuhinje ostaju iste): ostatak ide na drugu stranu aspiratora, a ako ni tamo ne može, viseći se deli na dva
        if (o.sirenje >= 2 && blize.s && blize.s.sirina <= GORNJI_MAX + 0.05 && blize.s.sirina + w > GORNJI_MAX + 0.05) { if (dalje.s && dalje.s.sirina + w <= GORNJI_MAX + 0.05) blize.s = null; else siroki = blize.s; }
        if (blize.s) { if (blize.m) blize.m.x = r(blize.m.x + (desno ? -w : w)); siri(blize.s, w, desno ? blize.s.x - w : blize.s.x); }
        else if (dalje.s) { const p = desno ? w : -w; if (dalje.m) dalje.m.x = r(dalje.m.x + p); siri(dalje.s, w, desno ? dalje.s.x : dalje.s.x - w); a.x = r(a.x + p); }
        else if (a) { siri(a, w, Math.min(a.x, u.x)); a.aspSiri = true; }
        else if (blize.m) red.splice(red.indexOf(blize.m), 1);                    // aspiratora nema zbog prozora, a ni suseda: maska više nema uz šta da stoji
        if (siroki) { podeliSirokeGornje(z, o, siroki); for (const g of red) g.x0 = g.x0 ?? Math.round(g.x); }
    }
}
function podeliSirokeGornje(z, o, samo = null) {
    const obican = g => g && !g.deko && !g.stub && !g.ugao && !g.aspirator && !g.iznadFrizidera && !g.iznadProzora;
    for (const g of [...z.gornjiRed]) {
        if (!obican(g) || samo && g !== samo || g.sirina <= GORNJI_DELI_PREKO + 0.05) continue;
        const n = Math.ceil(g.sirina / GORNJI_DELI_PREKO - 1e-9), novi = [];
        let x = g.x;
        for (let i = 0; i < n; i++) {
            const w = i === n - 1 ? Math.round((g.x + g.sirina - x) * 10) / 10 : Math.round(g.sirina / n * 10) / 10;
            const d = gornjiEl(o, w, Math.round(x * 10) / 10, false); d.zid = z.kljuc; d.uzUgao = g.uzUgao; d.doProzora = g.doProzora;
            novi.push(d); x += w;
        }
        z.gornjiRed.splice(z.gornjiRed.indexOf(g), 1, ...novi);
    }
}
// Prozor na zidu: gornji korpusi koji idu do prozora staju 20 mm od bočne strane prozora (skraćuju se, najmanje 150 mm, inače otpadaju),
// a iznad prozora (ako ima mesta) idu korpusi od 20 mm iznad prozora do linije gornjih, celom širinom između korpusa pored prozora.
// visoki sa svojim maskama je jedan blok (maska i korpus ne smeju da se računaju na suprotne strane prozora)
const blokoviVisokih = z => !NOVA ? z.donjiRed : z.donjiRed.filter(e => e.visoki || e.tip === "PLAKAR" || e.kolona || e.frizRam).sort((p, q) => p.x - q.x).reduce((a, e) => { const v = a[a.length - 1]; if (v && e.x - v.x - v.sirina < 0.5) v.sirina = r1(e.x + e.sirina - v.x); else a.push({ x: e.x, sirina: e.sirina, visoki: true }); return a; }, []);
function okoProzora(z, o) {
    const gDno = gornjiDno(), vrhG = gDno + STANDARD.gornjiVisina, vrhSve = STANDARD.boksevi ? vrhG + MASKA_BOKSA + STANDARD.boksVisina : vrhG;   // visok prozor: korpus iznad ide do vrha kuhinje (linija vrha bokseva)
    for (const p of (o.prozori || []).filter(p => p && p.zid === z.kljuc && p.sirina > 0)) {
        const top = (Number(p.parapet) || 90) + (Number(p.visina) || 140);
        if (top + PROZOR_GORE <= gDno) continue;                                 // prozor je ispod gornjih – ne smeta im
        let a = Math.max(0, p.x - PROZOR_RAZMAK), b = Math.min(z.duzina, p.x + p.sirina + PROZOR_RAZMAK);
        const novi = [], sredina = p.x + p.sirina / 2, a0 = a, b0 = b; let bezAsp = false;
        for (const g of z.gornjiRed) {
            if (g.x + g.sirina <= a0 + 0.05 || g.x >= b0 - 0.05) { novi.push(g); continue; }
            if (g.iznadVrata) { const lv = r1(a0 - g.x), ds = r1(g.x + g.sirina - b0); if ((g.zOd ?? 0) >= top + PROZOR_GORE - 0.05) { novi.push(g); if (g.x + g.sirina / 2 < sredina) a = Math.max(a, g.x + g.sirina); else b = Math.min(b, g.x); } else if (Math.max(lv, ds) >= 15) { if (lv < ds) g.x = r1(b0); g.sirina = Math.max(lv, ds); g.naziv = `${g.klapna ? "Boks" : "Viseći"} iznad vrata ${g.sirina}`; novi.push(g); } continue; }   // viseći iznad vrata uz prozor ostaje iznad vrata
            // ugao i korpus iznad frižidera ostaju; korpus iznad prozora ide samo do njih
            if (g.deko || g.ugao || g.iznadFrizidera) { if (!g.deko) { novi.push(g); if (g.x + g.sirina / 2 < sredina) a = Math.max(a, g.x + g.sirina); else b = Math.min(b, g.x); } continue; }
            const la = NOVA ? a0 : a, db = NOVA ? b0 : b, levo = Math.round((la - g.x) * 10) / 10, desno = Math.round((g.x + g.sirina - db) * 10) / 10;
            if (g.aspirator) bezAsp = true;                                       // ploča ispod prozora: gornji aspirator ne može
            if (levo >= 15) { const n = gornjiEl(o, levo, g.x, false); n.zid = z.kljuc; n.doProzora = true; novi.push(n); }
            if (desno >= 15) { const n = gornjiEl(o, desno, db, false); n.zid = z.kljuc; n.doProzora = true; novi.push(n); }
        }
        for (const g of novi) if (!g.deko && (g.ugao || g.iznadFrizidera)) { const k = g.x + g.sirina; if (g.x + g.sirina / 2 < sredina) { if (k > a - DEKO + 0.05 && k <= a + 0.05) a = k + DEKO; } else if (g.x < b + DEKO - 0.05 && g.x >= b - 0.05) b = g.x - DEKO; }   // ovi se ne sužavaju: maska prozora staje uz njih, ne u njih (27.12.)
        const uL = (z.pocetakGornji || 0) > 0 && !(NOVA && z.ugaoGornjiBezP) ? z.pocetakGornji : 0, uD = (z.krajGornji || 0) > 0 && !(NOVA && z.ugaoGornjiBezK) ? z.duzina - z.krajGornji : z.duzina;   // viseći sa susednog zida: prozor do ugla ne pomera maske u njih (27.12.)
        if (uL && a - DEKO < uL) a = uL + DEKO; if (uD < z.duzina && b + DEKO > uD) b = uD - DEKO; for (const e of blokoviVisokih(z)) if (e.visoki || e.tip === "PLAKAR" || e.kolona || e.frizRam) { const k = e.x + e.sirina; if (e.x + e.sirina / 2 < sredina) { if (k > a - DEKO + 0.05) a = k + DEKO; } else if (e.x < b + DEKO - 0.05) b = e.x - DEKO; }
        const bezL = NOVA && a > a0 + 0.05, bezD = NOVA && b < b0 - 0.05; if (bezL) a -= DEKO; if (bezD) b += DEKO;   // u okviru nema mesta za masku prozora: red iznad prozora ide do suseda
        a = Math.round(a * 10) / 10; b = Math.round(b * 10) / 10; if (b - a < 1) { if (NOVA) z.gornjiRed = novi.sort((x, y) => x.x - y.x); continue; }
        // korpusi do prozora (najbliži sa obe strane): deko maska 18 mm na strani prozora – prozor ostaje slobodan
        // maske prozora: ako iznad prozora ima korpusa – samo do njih (korpusi iznad prozora prelaze preko maski); inače do deko lajsne
        const od = Math.round((top + PROZOR_GORE) * 10) / 10, vrh = vrhIznad(o, od + DEKO + PROZOR_LAJSNA + 15 > vrhG && !z.viseciNizi ? vrhSve : vrhG, od + DEKO + PROZOR_LAJSNA, tipOtvora(o, "P" + z.kljuc + ":" + Math.round(p.x))), h = Math.round((vrh - od - DEKO - PROZOR_LAJSNA) * 10) / 10, kljP = "P" + z.kljuc + ":" + Math.round(p.x), tipP = tipOtvora(o, kljP), iznad = h >= 15 && b - a >= 15 && imaZaProzor(o, kljP);
        const kaoBoks = vrhSve > vrhG && vrh > vrhG && top + PROZOR_GORE + MASKA_BOKSA + BOKS_H_MIN <= vrhSve + 0.05 && b - a >= 15 && (tipP || (o.iznadProzoraM || {})[kljP] != null ? imaZaProzor(o, kljP) && (tipP ? tipP === "boks" : o.boksIznadProzora !== "ne") : boksPrekoProzora(o)) && STANDARD.boksevi && (o.bokseviZid && o.bokseviZid !== "svi" ? o.bokseviZid === z.kljuc : !o.bokseviZidovi || !o.bokseviZidovi.length || o.bokseviZidovi.includes(z.kljuc));   // visok prozor u liniji bokseva: iznad njega boks (pitanje u merama)
        const dubIznad = STANDARD.gornjiDubina, zBoks = Math.round((vrhG + MASKA_BOKSA) * 10) / 10;   // donja strana svih bokseva je u istoj ravni; masku ispod njih crta red bokseva
        const maska = x => ({ deko: true, gornjiDeko: true, prozorMaska: true, tip: "DEKO", naziv: "Bočna deko maska (do prozora)", vrsta: "Bočna deko maska", sirina: DEKO, x: Math.round(x * 10) / 10, zid: z.kljuc,
            zOd: gornjiDno(), ...(kaoBoks ? { podBoksom: true } : {}), visina: iznad && !kaoBoks ? Math.round((od - gornjiDno()) * 10) / 10 : STANDARD.gornjiVisina, dubina: STANDARD.gornjiDubina, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1 });
        const korpusi = novi.filter(g => !g.deko && !g.iznadProzora && !g.iznadFrizidera && !g.iznadVrata && !g.ugao);
        const cvrst = (x1, x2) => novi.some(g => !g.deko && (g.ugao || g.iznadFrizidera) && g.x < x2 - 0.05 && g.x + g.sirina > x1 + 0.05) || z.donjiRed.some(e => (e.tip === "PLAKAR" || e.kolona || e.frizRam || V8 && NOVA && e.prepreka === "vrata") && e.x < x2 - 0.05 && e.x + e.sirina > x1 + 0.05);   // između korpusa i prozora stoji ugaoni ili frižider: korpus se ne širi preko njega
        const L = korpusi.filter(g => g.x + g.sirina <= a + 0.05 && !cvrst(g.x + g.sirina, a)).sort((x, y) => (y.x + y.sirina) - (x.x + x.sirina))[0];
        const R = korpusi.filter(g => g.x >= b - 0.05 && !cvrst(b, g.x)).sort((x, y) => x.x - y.x)[0];
        const zamena = (stari, nov) => { nov.zid = z.kljuc; nov.doProzora = true; novi.splice(novi.indexOf(stari), 1, nov); };
        // maska je 20 mm od prozora, najbliži korpus se proširi / suzi do maske (bez razmaka)
        // deko maske uvek sa obe strane prozora (gde ima mesta do zida); uz masku najbliži korpus se proširi / suzi, a preuzak (< 150 mm) se ukloni
        let mL = false, mD = false;
        // između prozora i vrata nema mesta za viseći: ni maska tu nema uz šta da stoji (30.12.)
        const vr = V8 && NOVA ? z.donjiRed.filter(e => e.prepreka === "vrata") : [], doV = (x1, x2) => { for (let i = novi.length - 1; i >= 0; i--) if (novi[i].deko && !novi[i].prozorMaska && novi[i].x > x1 - 0.05 && novi[i].x + novi[i].sirina < x2 + 0.05) novi.splice(i, 1); };
        const vL = !L && vr.filter(e => e.x + e.sirina <= a + 0.05).pop(), vD = !R && vr.find(e => e.x >= b - 0.05), prazL = !!vL && a - vL.x - vL.sirina < 18.6, prazD = !!vD && vD.x - b < 18.6; if (prazL) doV(vL.x + vL.sirina, a); if (prazD) doV(b, vD.x);
        if (a - DEKO >= -0.05 && !bezL && !prazL) { mL = true;
            if (L && a - DEKO - L.x >= 15) zamena(L, gornjiEl(o, Math.round((a - DEKO - L.x) * 10) / 10, L.x, false)); else if (L && L.x + L.sirina > a - DEKO + 0.05) novi.splice(novi.indexOf(L), 1);
            novi.push(maska(a - DEKO)); }
        if (b + DEKO <= z.duzina + 0.05 && !bezD && !prazD) { mD = true;
            if (R && R.x + R.sirina - b - DEKO >= 15) zamena(R, gornjiEl(o, Math.round((R.x + R.sirina - b - DEKO) * 10) / 10, b + DEKO, false)); else if (R && R.x < b + DEKO - 0.05) novi.splice(novi.indexOf(R), 1);
            novi.push(maska(b)); }
        // iznad prozora: donja deko maska 18 mm (20 mm iznad prozora) preko bočnih maski, na njoj korpusi; od vrha korpusa do deko lajsne 9 mm
        let xa = mL ? a - DEKO : a, w = Math.round(((mD ? b + DEKO : b) - xa) * 10) / 10;
        if (kaoBoks) {
            // bez razmaka između korpusa (osnovno pravilo): boks se produžava do susednog korpusa, visokog elementa ili zida ako je do njih manje od 200 mm
            const xb = xa + w, ivice = [...novi.filter(g => !g.prozorMaska), ...z.donjiRed.filter(e => e.visoki || e.kolona || e.tip === "PLAKAR" || e.frizider || e.frizRam)];
            const des = Math.min(z.duzina - ((z.krajGornji || 0) > 0 ? z.krajGornji : zazorZida()), ...ivice.map(e => e.x).filter(x => x >= xb - 0.05)), lev = Math.max((z.pocetakGornji || 0) > 0 ? z.pocetakGornji : zazorZida(), ...ivice.map(e => e.x + e.sirina).filter(x => x <= xa + 0.05));
            const doD = des - xb > 0.05 && des - xb < 20 ? des : xb, odL = xa - lev > 0.05 && xa - lev < 20 ? lev : xa;
            w = Math.round((doD - odL) * 10) / 10; xa = Math.round(odL * 10) / 10;
            const prozorKljuc = z.kljuc + ":" + Math.round(p.x), nz = Number((o.boksProzorDelova || {})[prozorKljuc]), n = nz > 0 && w / nz >= 15 ? nz : Math.max(1, Math.ceil(w / (NOVA ? BOKS_MAX : 100) - 1e-9)), sir = Math.round(w / n * 10) / 10, dubB = Math.round((STANDARD.boksDubina - BOKS_OD_ZIDA) * 10) / 10;
            for (let i = 0; i < n; i++) novi.push(element({ naziv: `Boks iznad prozora ${sir}`, vrsta: "Boks (klapna nagore)", tip: "GORNJI", boks: true, amortizer: true, sirina: sir, visina: STANDARD.boksVisina, dubina: dubB, odZida: BOKS_OD_ZIDA,
                frontCount: 1, shelfCount: 0, zOd: zBoks, iznadProzora: true, prozorKljuc, prozorDelova: n, prozorSirina: w, nizakProzor: top + PROZOR_GORE + MASKA_BOKSA > zBoks + 0.05, x: Math.round((xa + i * sir) * 10) / 10, zid: z.kljuc }));
        } else if (iznad) {
            novi.push({ deko: true, gornjiDeko: true, prozorDno: true, tip: "DEKO", naziv: "Donja deko maska (iznad prozora)", vrsta: "Donja deko maska", sirina: w, x: Math.round(xa * 10) / 10, zid: z.kljuc,
                zOd: od, visina: DEKO, dubina: dubIznad, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1 });
            const n = NOVA ? Math.max(1, Math.ceil(w / GORNJI_DELI_PREKO - 1e-9)) : w > 100 ? 2 : 1, sir = Math.round(w / n * 10) / 10;          // širi od 1000 mm: dva korpusa
            for (let i = 0; i < n; i++) { const sirI = i < n - 1 ? sir : Math.round((w - sir * (n - 1)) * 10) / 10;   // poslednji dobija ostatak, da zbir bude tačan
                novi.push(element({ naziv: `Gornji iznad prozora ${sirI}`, vrsta: "Gornji iznad prozora", tip: "GORNJI", sirina: sirI, visina: h,
                dubina: dubIznad, frontCount: sir >= 60 ? 2 : 1, shelfCount: h >= 45 ? 1 : 0, zOd: Math.round((od + DEKO) * 10) / 10, iznadProzora: true, bezAspiratora: bezAsp, x: Math.round((xa + i * sir) * 10) / 10, zid: z.kljuc, ...(vrh > vrhSve + 0.05 ? { doPlafona: true } : {}), ...(tipP === "boks" ? { ...KLAPNA, naziv: `Boks iznad prozora ${sirI}` } : {}) })); }
        }
        z.gornjiRed = novi.sort((x, y) => x.x - y.x);
    }
}

// Korpusi koji smeju da se rašire: donji sa vratima (bez fioka, nije mašina, rerna/ploča ni ugao) i korpus sudopere
// Slepi ugaoni donji (izbor korisnika 21.12.): od osnovne širine (1000 mm) do 200 mm šire (1200 mm); širi se deo sa vratima
export const SLEPI_DODATNO = 20;
export const granicaSlepog = e => { const min = Math.round((UGAO.donjiSirina - (UGAO.donjiSlepo - (e.slepoCm ?? UGAO.donjiSlepo) - (e.odUgla || 0))) * 10) / 10; return [min, min + SLEPI_DODATNO]; };
export const sirljiv = e => e && !e.prazno && e.tip === "DONJI" && !e.drawerCount && !e.masina && !e.rerna && !e.ploca && !e.ugao && !e.zica && !e.stub;
// Usklađivanje zida: zbir donjih korpusa = raspoloživa dužina (bez razmaka i bez preklapanja).
// Razlika (višak ili manjak) ide u korpuse sa vratima, pa u sudoperu; granice: vrata 30–100 cm, sudopera 60–120 cm.
// izuzmi: korpus koji je korisnik upravo menjao (ne dira se). Vraća razliku koja nije mogla da se rasporedi (0 = zid je tačan).
// Bez maskica za popunu između korpusa i do zida (korisnik 27.12.): širi se najbliži korpus koji sme, do 1000 mm (sudopera i ugaoni do 1200).
// Ne šire se: mašina, rerna, šporet, frižider, stub, žica. Korpus koji je postavio korisnik samo ako nema drugog, a upisana širina nikad.
export const smeSire = e => !!e && !e.prazno && !e.deko && !e.stub && !e.kolona && !e.masina && !e.rerna && !e.mikrotalasna && !(e.zica && !V3) && !e.vertFioka && !e.frizider && !e.vrataPoVisini && !e.sirinaMoja && !e.ugaoL && !e.ugaoLKrak && (e.tip === "DONJI" || e.tip === "PLAKAR");
// Redosled i granice širenja (korisnik 27.12.): vrata do 800, fiokar 300–600 (28.12.), ploča sa fiokama do 600, sudopera do 1000 (preporučeno 800), slepi ugaoni se odmiče od ugla do 50 mm, polica do 600, ostava do 600.
const okr1 = v => Math.round(v * 10) / 10, KORAK_UGLA = 5;
// Pravilo broj 1 (korisnik 27.12.): širina jednog fronta je od 297 do 597 mm, pa je korpus sa jednim vratima ili fiokama 300–600, a sa dvoja vrata od 600.
export const FRONT_MIN = 29.7, FRONT_MAX = 59.7;
export const GRANICE = { vitrina: [20, 60], vrata: [30, 80], fiokar: [30, 60], ploca: [60, 60], sudopera: [60, 100], ugao: [100, 100], polica: [15, 60], ostava: [40, 60], zica: [15, 49.9] };
// Žica (korisnik 27.12.): korpus sme da bude širi od mehanizma, sve do sledeće mere žice; računa se manji mehanizam (korpus 240 → žica 200, korpus 250 → žica 250)
export const MERE_ZICE = [15, 20, 25, 30, 35, 40, 45];
export const mehanizamZice = w => [...MERE_ZICE].reverse().find(m => m <= Number(w) + 0.05) || MERE_ZICE[0];
const granicaE = e => { const k = klasaSirenja(e); if (k === "zica") { const m = mehanizamZice(e.sirina); return [m, Math.round((m + 4.9) * 10) / 10]; } if (k === "ugao" && V3 && !e.ugaoL) return granicaSlepog(e); return GRANICE[k]; };
export const klasaSirenja = e => e.ugao ? "ugao" : e.zica ? "zica" : e.vitrina ? "vitrina" : e.tip === "PLAKAR" ? "ostava" : e.hasSink ? "sudopera" : e.otvoren ? "polica" : e.ploca ? "ploca" : e.drawerCount && !e.frontCount ? "fiokar" : "vrata";
const REDOSLED = ["vrata", "fiokar", "ploca", "sudopera", "ugao", "zica", "polica", "vitrina", "ostava"], slob0 = e => (!e._moj || e._dm) && (!e.mojE || e.dopM) && !e.sirinaMoja && !e.spojen, najsire = e => granicaE(e)[1], najuze = e => granicaE(e)[0];
const korpusSirine = w => w < 29.95 ? element({ naziv: `Otvorena polica donja ${w}`, vrsta: "Otvorena polica – donja", sirina: w, otvoren: true, uskaPolica: true, frontCount: 0, shelfCount: 1 }) : element({ naziv: `Donji element ${w}`, vrsta: w >= 60 ? "Donji dvokrilni" : "Donji jednokrilni", sirina: w, frontCount: w >= 60 ? 2 : 1, shelfCount: 1 });
const stubDoUgla = (red, u) => { const i = red.indexOf(u); return V8 && i >= 0 && (u.slepoDesno === false ? red.slice(0, i) : red.slice(i + 1)).some(e => e.stub); };   // stub u samom uglu: ugaoni ne može da se odmakne od zida, jer bi gurnuo stub
export function popuniSirenjem(red, ost, i, poruke = null, drziS = false, bezNovog = false) {   // bezNovog: ne ubacuje se nov korpus (sa deko maskama ne bi stao)
    ost = okr1(ost); if (!NOVA) { if (ost > 0) red.push({ prazno: true, maska: true, naziv: `Deko maska ${Math.round(ost * 10)} mm`, sirina: ost }); return 0; }
    if (ost < 0.05) return 0; if (i >= red.length) { i = red.length; while (i > 0 && red[i - 1].deko && !red[i - 1].visoki) i--; }
    while (i > 0 && red[i - 1].ugao && red[i - 1].slepoDesno !== false) i--; while (i < red.length && red[i].ugao && red[i].slepoDesno === false) i++;   // iza ugaonog je samo zid: korpus ide ispred njega
    const ubaci = ws => red.splice(i, 0, ...ws.map(korpusSirine)), deli = (g, n) => Array.from({ length: n }, (_, j) => j < n - 1 ? okr1(g / n) : okr1(g - okr1(g / n) * (n - 1)));
    if (ost >= 30) { ubaci(deli(ost, Math.ceil(ost / 80 - 1e-6))); return 0; }
    // prvo korpusi između kojih i praznog mesta nema nijednog koji je korisnik postavio (da on ostane gde jeste), pa po listi, pa najbliži
    const preko = j => { const [a, b] = j < i ? [j + 1, i] : [i, j]; return red.slice(a, b).some(e => e._moj || e.stub || drziS && (e.hasSink || e.ploca)) ? 1 : 0; };
    const istaDeonica = j => !red.slice(Math.min(i, j), Math.max(i, j + 1)).some(e => e.stub);   // širi se samo korpus sa iste strane stuba
    const lista = fn => red.map((e, j) => ({ e, j, p: preko(j), k: REDOSLED.indexOf(klasaSirenja(e)), d: Math.abs(j + 0.5 - i) })).filter(q => smeSire(q.e) && fn(q.e) && istaDeonica(q.j)).sort((a, b) => a.p - b.p || a.k - b.k || a.d - b.d).map(q => q.e);
    const siri = (l, do80) => { for (const e of l) { if (ost < 0.05) return;
        if (e.ugao && V3 && !e.ugaoL) { const w = okr1(Math.min(ost, najsire(e) - e.sirina)); if (w > 0.04) { promeniSirinu(e, okr1(e.sirina + w)); ost = okr1(ost - w); } }   // prvo se produži do 1200 mm (šira vrata), pa tek onda odmakne od ugla
        if (e.ugao) { if (ost < 0.05) return; if (stubDoUgla(red, e)) continue; const d = okr1(Math.min(ost, KORAK_UGLA - (e.odUgla || 0))); if (d > 0 && !e.ugaoL) { e.odUgla = okr1((e.odUgla || 0) + d); e.slepoCm = okr1((e.slepoCm || 60) - d); ost = okr1(ost - d); } continue; }
        const w = Math.min(ost, okr1((do80 && e.hasSink ? 80 : najsire(e)) - e.sirina)); if (w <= 0) continue; promeniSirinu(e, okr1(e.sirina + w)); ost = okr1(ost - w);
        if (e._moj && poruke) poruke.push(`${e.naziv}: proširen za ${Math.round(w * 10)} mm, jer na zidu nema drugog korpusa koji sme da se širi.`); } };
    const uk = lista(slob0).reduce((s, e) => s + (e.ugao ? (e.ugaoL ? 0 : (stubDoUgla(red, e) ? 0 : KORAK_UGLA - (e.odUgla || 0)) + (V3 ? Math.max(0, najsire(e) - e.sirina) : 0)) : Math.max(0, najsire(e) - e.sirina)), 0);
    if (ost > uk) {   // ne staje u granice: korpus sa vratima (ili fiokar) i ostatak postaju dva korpusa
        const v = lista(slob0).find(e => ["vrata", "fiokar"].includes(klasaSirenja(e)) && e.sirina + ost >= 80 && !e.instalacija);
        if (v) { const T = okr1(v.sirina + ost), f = klasaSirenja(v) === "fiokar", a = f ? Math.min(60, okr1(T - 30)) : okr1(T / Math.ceil(T / 80 - 1e-6)), jj = red.indexOf(v), o = okr1(T - a); promeniSirinu(v, a); if (o >= 30) { red.splice(jj + (jj < i ? 1 : 0), 0, ...deli(o, Math.ceil(o / 80 - 1e-6)).map(korpusSirine)); return 0; } ost = o; } }
    if (ost > uk) { const s = lista(slob0).find(e => e.hasSink && e.sirina > 60 && okr1(e.sirina - 60 + ost) >= 30); if (s) { const n = Math.min(80, Math.max(30, okr1(s.sirina - 80 + ost))); promeniSirinu(s, okr1(s.sirina + ost - n)); if (s.sirina > 100) promeniSirinu(s, 100); ubaci([n]); return 0; } }   // sudopera se vraća ka 800, a pored nje staje još jedan korpus
    siri(lista(slob0), true); siri(lista(slob0));
    if (ost >= 15 && !bezNovog) { ubaci([ost]); return 0; }
    siri(lista(e => !slob0(e)));
    if (ost >= 0.05) red.splice(i, 0, { prazno: true, maska: true, praznina: true, naziv: `Prazno mesto ${Math.round(ost * 10)} mm`, sirina: ost });
    return ost;
}
// korpus koji je složila aplikacija, a širi je ili uži od granice
// susedni korpusi sa vratima koje je složila aplikacija: omiljene širine, ili svi jednaki – bez uzanog pored širokog (korisnik 30.12.)
function podeliLepo(T, n) {
    const jed = Array.from({ length: n }, (_, j) => j < n - 1 ? okr1(T / n) : okr1(T - okr1(T / n) * (n - 1))); if (!OMILJENE.length) return jed;
    let naj = null; const idi = (l, od) => { if (l.length === n - 1) { const o = okr1(T - l.reduce((a, b) => a + b, 0)); if (o < 29.95 || o > 80.05) return; const c = Math.min(...OMILJENE.map(w => Math.abs(w - o))) * 1 + (Math.max(o, ...l) - Math.min(o, ...l)) * 0.5; if (!naj || c < naj.c) naj = { c, l: [...l, o] }; return; } for (let i = od; i < OMILJENE.length; i++) idi([...l, OMILJENE[i]], i); };
    if (n < 6) idi([], 0); return naj ? naj.l : jed;
}
function ujednaci(red) {
    if (!V9) return; const dobar = e => e.tip === "DONJI" && smeSire(e) && slob0(e) && klasaSirenja(e) === "vrata" && !e.uklonjeno && !e.zica && !e.staklo;
    for (let i = 0; i < red.length; i++) { if (!dobar(red[i])) continue; let j = i; while (j + 1 < red.length && dobar(red[j + 1])) j++; const n = red.slice(i, j + 1); i = j; if (n.length < 2) continue;
        const T = okr1(n.reduce((a, e) => a + e.sirina, 0)); if (T / n.length < 29.95 || T / n.length > 80.05) continue; podeliLepo(T, n.length).forEach((w, k) => { if (Math.abs(w - n[k].sirina) > 0.04) promeniSirinu(n[k], w); }); }
}
export function srediSirine(red) { sirineUGranice(red); ujednaci(red); return red; }
function sirineUGranice(red) {
    if (!NOVA) return red;
    // uzana polica koju je dodala aplikacija postaje korpus sa vratima ako sused može da joj ustupi širinu (sudopera do 800, vrata i fiokar do 300)
    const dal = q => klasaSirenja(q) === "sudopera" ? okr1(q.sirina - 80) : ["vrata", "fiokar"].includes(klasaSirenja(q)) ? okr1(q.sirina - najuze(q)) : 0;
    for (const e of red.filter(x => x.otvoren && (x.uskaPolica || x._dop != null) && slob0(x) && x.sirina < 29.95)) { const i = red.indexOf(e), fali = okr1(30 - e.sirina), q = [red[i - 1], red[i + 1], red[i - 2], red[i + 2]].find((q, n) => q && smeSire(q) && slob0(q) && dal(q) >= fali && (n < 2 || !(red[i + (n === 2 ? -1 : 1)]._moj || red[i + (n === 2 ? -1 : 1)].stub || red[i + (n === 2 ? -1 : 1)].hasSink)));
        if (!q) continue; const v = q.hasSink ? Math.min(dal(q), okr1(80 - e.sirina)) : fali; promeniSirinu(q, okr1(q.sirina - v)); red.splice(i, 1, korpusSirine(okr1(e.sirina + v))); }
    for (let krug = 0; krug < 12; krug++) {
        const i = red.findIndex(e => smeSire(e) && slob0(e) && ["vrata", "fiokar"].includes(klasaSirenja(e)) && (e.sirina > najsire(e) + 0.05 || e.sirina < najuze(e) - 0.05)); if (i < 0) break; const e = red[i], max = najsire(e);
        if (e.sirina > max) { const v = okr1(e.sirina - max); if (klasaSirenja(e) === "vrata") { red.splice(i, 1); popuniSirenjem(red, e.sirina, i); } else { promeniSirinu(e, max); popuniSirenjem(red, v, i + 1); } continue; }
        const fali = okr1(najuze(e) - e.sirina), od = red.map((q, j) => ({ q, j, v: q !== e && smeSire(q) && slob0(q) ? klasaSirenja(q) === "sudopera" ? q.sirina - 80 : ["vrata", "fiokar"].includes(klasaSirenja(q)) ? q.sirina - najuze(q) : 0 : 0 })).filter(q => q.v >= fali && !red.slice(Math.min(i, q.j), Math.max(i, q.j)).some(x => x._moj || x.stub || x.hasSink)).sort((a, b) => Math.abs(a.j - i) - Math.abs(b.j - i))[0];
        if (od) { promeniSirinu(od.q, okr1(od.q.sirina - fali)); promeniSirinu(e, najuze(e)); continue; }
        const w = e.sirina; red.splice(i, 1); const pre = red.map(q => [q, q.sirina, q.odUgla, q.slepoCm]);
        if (popuniSirenjem(red, w, i) >= 0.05) { red.splice(0, red.length, ...pre.map(([q, s, u, sl]) => { if (q.sirina !== s) promeniSirinu(q, s); if (u !== q.odUgla) { q.odUgla = u; q.slepoCm = sl; } return q; })); red.splice(i, 0, korpusSirine(Math.max(15, w))); }
    }
    return red;
}
// dva uzana korpusa koja je dopunila aplikacija (front ispod 297 mm), jedan do drugog, postaju jedan (30.12.)
const spojiUzane = red => { for (let i = 0; i < red.length - 1; i++) { const a = red[i], b = red[i + 1], uz = e => e._dm && slob0(e) && !e.instalacija && ["vrata", "fiokar", "polica"].includes(klasaSirenja(e)), w = okr1(a.sirina + b.sirina); if (!uz(a) || !uz(b) || Math.min(a.sirina, b.sirina) >= 29.95 || Math.max(a.sirina, b.sirina) >= 29.95 && w > 60 || w > 80) continue;
    const n = korpusSirine(w); Object.assign(n, { _moj: a._moj, _dm: a._dm, _uz: [...(a._uz || []), ...(b._uz || []), b._moj].filter(Boolean) }); red.splice(i, 2, n); i = -1; } return red; };
const bezMaskica = red => { if (NOVA) for (let i; (i = red.findIndex(e => e.prazno && e.maska && !e.stub && !e.praznina)) >= 0;) { const [m] = red.splice(i, 1); popuniSirenjem(red, m.sirina, i, null, true); } return red; };
function uskladiStaro(red, raspolozivo, izuzmi = null) {
    const slob = x => x !== izuzmi && !x._moj;                         // _moj: korpus koji je korisnik postavio odozgo zadržava širinu
    const zbir = () => red.reduce((a, e) => a + e.sirina, 0);
    let razlika = Math.round((raspolozivo - zbir()) * 100) / 100; if (Math.abs(razlika) < 0.05) return 0;   // zid je već tačan: bez izmena (uzak korpus se ne širi zbog zaokruživanja)
    const kandidati = [...red.filter(e => sirljiv(e) && !e.hasSink && slob(e)), ...red.filter(e => sirljiv(e) && e.hasSink && slob(e))];
    const granica = e => e.hasSink ? [60, 120] : [30, 100];
    for (let krug = 0; krug < 2 && razlika !== 0; krug++) {
        for (const e of kandidati) {
            if (razlika === 0) break;
            const [min, max] = krug === 0 ? granica(e) : [e.hasSink ? 60 : 30, 150];   // drugi krug: preko 100 samo ako baš mora
            const nova = Math.min(max, Math.max(min, e.sirina + razlika));
            if (nova !== e.sirina) { razlika -= nova - e.sirina; promeniSirinu(e, nova); }
        }
    }
    if (razlika !== 0) for (const e of red.filter(x => x && !x.prazno && x.tip === "DONJI" && x.drawerCount && !x.ploca && !x.rerna && !x.ugao && !x.masina && slob(x))) {   // poslednje: fiokar (ne ispod ploče), 30–100 cm
        if (razlika === 0) break;
        const nova = Math.min(100, Math.max(30, e.sirina + razlika));
        if (nova !== e.sirina) { razlika = Math.round((razlika - (nova - e.sirina)) * 10) / 10; promeniSirinu(e, nova); }
    }
    if (razlika !== 0) for (const e of red.filter(x => x && x.ugao && x.tip === "DONJI" && slob(x))) {   // na kraju: slepi ugaoni preuzima višak (1000–1200 mm, slepi deo ostaje isti)
        if (razlika === 0) break;
        const [min, max] = granicaSlepog(e), nova = Math.min(max, Math.max(min, Math.round((e.sirina + razlika) * 10) / 10));
        if (nova !== e.sirina) { razlika = Math.round((razlika - (nova - e.sirina)) * 10) / 10; promeniSirinu(e, nova); }
    }
    // maske koje su ostale od ranije se uklanjaju kad zid može da se uskladi bez njih
    for (let i = red.length - 1; i >= 0; i--) if (red[i].maska && razlika === 0 && raspolozivo === zbir()) { /* zadržana samo ako je bila potrebna */ }
    return Math.abs(razlika) < 0.05 ? 0 : razlika;
}
export function uskladiZid(red, raspolozivo, izuzmi = null, rucno = false) {
    if (!NOVA) return uskladiStaro(red, raspolozivo, izuzmi);
    const slob = x => x !== izuzmi && (!x._moj || x._dm) && !x.sirinaMoja;                         // _moj: korpus koji je korisnik postavio odozgo zadržava širinu
    const zbir = () => red.reduce((a, e) => a + e.sirina, 0);
    let razlika = Math.round((raspolozivo - zbir()) * 100) / 100; if (Math.abs(razlika) < 0.05) return 0;   // zid je već tačan: bez izmena (uzak korpus se ne širi zbog zaokruživanja)
    if (razlika < 0) for (const e of red.filter(x => x.ugao && x.odUgla)) { const d = okr1(Math.min(-razlika, e.odUgla)); e.odUgla = okr1(e.odUgla - d); e.slepoCm = okr1(e.slepoCm + d); razlika = okr1(razlika + d); }   // ugaoni se prvo vraća do ugla
    const kandidati = [...red.filter(e => sirljiv(e) && !e.hasSink && slob(e)), ...red.filter(e => sirljiv(e) && e.hasSink && slob(e))];
    const granica = e => { const [a, b] = GRANICE[klasaSirenja(e)]; return [Math.min(e.sirina, rucno ? V8 && e.hasSink ? 45 : 15 : a), Math.max(e.sirina, rucno && !(V8 && NOVA && e.ploca) ? 150 : e.hasSink && razlika > 0 ? 80 : b)]; };
    {
        for (const e of kandidati) {
            if (razlika === 0) break;
            const [min, max] = granica(e);
            const nova = Math.min(max, Math.max(min, e.sirina + razlika));
            if (nova !== e.sirina) { razlika -= nova - e.sirina; promeniSirinu(e, nova); }
        }
    }
    if (razlika !== 0) for (const e of red.filter(x => x && !x.prazno && x.tip === "DONJI" && x.drawerCount && !x.ploca && !x.rerna && !x.ugao && !x.masina && slob(x))) {   // poslednje: fiokar (ne ispod ploče), 30–100 cm
        if (razlika === 0) break;
        const nova = Math.min(Math.max(rucno ? 100 : 60, e.sirina), Math.max(Math.min(e.sirina, V8 ? GRANICE.fiokar[0] : rucno ? 30 : 40), e.sirina + razlika));
        if (nova !== e.sirina) { razlika = Math.round((razlika - (nova - e.sirina)) * 10) / 10; promeniSirinu(e, nova); }
    }
    if (razlika !== 0) for (const e of red.filter(x => x && x.ugao && x.tip === "DONJI" && slob(x))) {   // na kraju: slepi ugaoni preuzima višak (1000–1200 mm, slepi deo ostaje isti)
        if (razlika === 0) break;
        const [min, m2] = granicaSlepog(e), max = Math.max(e.sirina, rucno || V3 ? m2 : min), nova = Math.min(max, Math.max(min, Math.round((e.sirina + razlika) * 10) / 10));
        if (nova !== e.sirina) { razlika = Math.round((razlika - (nova - e.sirina)) * 10) / 10; promeniSirinu(e, nova); }
    }
    if (V3 && razlika !== 0) for (const e of red.filter(x => x && x.zica && x.tip === "DONJI" && slob(x))) {   // korpus žice: do sledeće mere žice
        const [min, max] = granicaE(e), nova = Math.min(max, Math.max(min, okr1(e.sirina + razlika)));
        if (nova !== e.sirina) { razlika = okr1(razlika - (nova - e.sirina)); promeniSirinu(e, nova); } if (razlika === 0) break;
    }
    // maske koje su ostale od ranije se uklanjaju kad zid može da se uskladi bez njih
    for (let i = red.length - 1; i >= 0; i--) if (red[i].maska && razlika === 0 && raspolozivo === zbir()) { /* zadržana samo ako je bila potrebna */ }
    return Math.abs(razlika) < 0.05 ? 0 : razlika;
}
// Ručni raspored: { zidovi: [{ kljuc, naziv, duzina, pocetak, pocetakGornji, donjiRed: [...] }] } – širine menja korisnik.
// vitrina iz ranijeg rasporeda nije imala deko maske: mesto za njih daje ona sama, ostali korpusi zadržavaju širinu
const maskeUz = (red, e) => { const i = red.indexOf(e); return [red[i - 1], red[i + 1]].filter(q => q && q.deko && q.visoki).length; };
function uzmiOdVitrine(d, naj) {
    for (const e of d.red.filter(q => q.vitrina)) { const v = okr1(Math.min(d.red.reduce((a, q) => a + q.sirina, 0) - d.w, naj(e), e.sirina - 20)); if (v > 0.05) promeniSirinu(e, okr1(e.sirina - v), true, true); }
}
export function planIzRasporeda(raspored, o) {
    postaviMere(o);
    const zidovi = raspored.zidovi.map((z, zi) => ({ ...z, donjiRed: z.donjiRed.map(e => e.kolona || (e.tip === "PLAKAR" && (e.rerna || e.mikrotalasna)) ? (s => e.sirinaRucnaStub ? Object.assign(s, { sirina: e.sirinaRucnaStub }) : s)(Object.assign(stubElement(visinaVisokara(o), e.rerna, e.mikrotalasna, 60, e), { ...(e._moj ? { _moj: e._moj } : {}), ...(e.mojE ? { mojE: true } : {}), ...(e.bocneMaske ? { bocneMaske: e.bocneMaske } : {}) })) : ({ ...e, ...(e.rerna && e.tip === "DONJI" ? { nisaRerne: nisaCm("rerna", "v", NISA_RERNE) } : {}), ...(e.tip === "DONJI" && !e.prazno ? { visina: e.visinaRucna || STANDARD.donjiVisina, dubina: e.dubinaRucna || (e.rerna ? DUBINA_UREDJAJA : STANDARD.donjiDubina) } : e.tip === "PLAKAR" ? { visina: e.visinaRucna && !e.vrataPoVisini ? Math.min(e.visinaRucna, visinaVisokara(o)) : visinaVisokara(o) } : {}),
        })) }));
    for (const z of zidovi) z.donjiRed.forEach(e => { if (e.ploca && !e.prazno && !e.plocaStrana) e.plocaMaska = true; });
    for (const z of zidovi) z.donjiRed.forEach(e => { if (e.vrataPoVisini && e.tip === "PLAKAR") e.nisaFrizV = nisaCm("frizider", "v", 178); });   // i stari ručni raspored: vrata i pregrada po niši   // ručni raspored: maska uz ploču ostaje gde je korisnik ostavi (ne slaže se ponovo – 21.12.)
    for (const z of zidovi) for (const e of [...z.donjiRed, ...(z.gornjiRed || [])]) if (e.naziv) e.naziv = String(e.naziv).replace(/^Maska(?= \d)/, "Deko maska").replace("Završna maska", "Završna deko maska").replace("(maska ispred)", "(deko maska ispred)");   // raniji raspored: isti nazivi kao u novom
    const preUgla = zidovi.slice(1).map(z => !((z.pocetak || 0) > 0));           // gde je slepi bio kad je raspored sačuvan
    krajeviMerenja(zidovi, o); postaviUglove(zidovi, o); krajeviSanka(zidovi, o); frizDoZida(zidovi, o);
    ugloviPlana(zidovi).forEach(({ z, s, drugi }, i) => {                        // promenjen zid slepog korpusa: premesti ga, ostali korpusi ostaju i usklade se
        if (preUgla[i] === drugi) return;
        z.donjiRed = z.donjiRed.filter((e, j) => !(e.ugao && e.slepoDesno !== false && j >= z.donjiRed.length - 2));
        s.donjiRed = s.donjiRed.filter((e, j) => !(e.ugao && e.slepoDesno === false && j <= 1));
        if (drugi) s.donjiRed.unshift(ugaoniEl(z.kljuc, false, s.zubL)); else z.donjiRed.push(ugaoniEl(s.kljuc, true, z.zubD));
        for (const w of [z, s]) {
            w.donjiRed = saDekoMaskama(w.donjiRed.filter(e => !e.deko && !e.stub && !(e.prazno && e.maska)), w);
            let ost = uskladiZid(w.donjiRed, korisnoZida(w));
            while (ost < 0) { const j = w.donjiRed.map(e => sirljiv(e) && !e.hasSink).lastIndexOf(true); if (j < 0) break; w.donjiRed.splice(j, 1); ost = uskladiZid(w.donjiRed, korisnoZida(w)); }
            if (ost > 0.05) popuniSirenjem(w.donjiRed, ost, w.donjiRed.length);
        }
    });
    bezFiokaraUzUgao(zidovi); if (NOVA) for (const z of zidovi) upijPrazno(z.donjiRed);
    for (const z of zidovi) {                                                  // stub: plitak korpus zadržava svoju dubinu; stari raspored (bez razmaka 10 mm) ili pomeren stub slaže se ponovo oko stuba
        const st = stuboviZida(o, z), mesta = st.length ? stubSaMestom(st, startZida(z), krajZida(z), z) : [];
        let x = startZida(z), i = 0, ok = z.donjiRed.filter(e => e.stub).length === st.length;
        for (const e of z.donjiRed) { if (e.stub && mesta[i]) { if (Math.abs(x - mesta[i].a) > 0.3 || Math.abs(e.sirina - (mesta[i].b - mesta[i].a)) > 0.3 || e.stubDubina !== mesta[i].dubina || (() => { const t = elementStuba(mesta[i], z.kljuc); return t.tip !== e.tip || !!t.prazno !== !!e.prazno; })()) ok = false; i++; } x += e.sirina; }
        // promenjen je samo zazor oko vrata ili stuba: svaki korpus ostaje na svojoj strani, a širine se posle usklade po delovima zida (1.1.2027.)
        if (!ok && V8 && NOVA) { const s = z.donjiRed.filter(e => e.stub); if (s.length === st.length && s.every((e, j) => e.stubX != null && Math.abs(e.stubX - mesta[j].x) < 0.06 && Math.abs(e.stubSirina - mesta[j].sirina) < 0.06 && e.stubDubina === mesta[j].dubina && (t => t.tip === e.tip && !!t.prazno === !!e.prazno)(elementStuba(mesta[j], z.kljuc)))) { s.forEach((e, j) => { e.sirina = r1(mesta[j].b - mesta[j].a); }); ok = true; } }
        if (!ok) { const bez = z.donjiRed.filter(e => !e.deko && !e.stub && !(e.prazno && e.maska)); if (st.length) z.donjiRed = saStubovima(bez, st, z); else z.donjiRed = bez; }
        z.donjiRed.forEach(e => { if (e.stub && !e.prazno) e.dubina = Math.round((korpusDubinaZida(z.kljuc) - e.stubDubina) * 10) / 10; });
    }
    // više krugova: ako je u rupu ušao nov korpus, i on dobija svoje maske
    for (const z of zidovi) for (let krug = 0; krug < (V8 ? 3 : 1); krug++) { const maski = krug ? z.donjiRed.filter(e => e.deko).length : -1, imao = z.donjiRed.some(e => e.deko), vm = z.donjiRed.filter(e => e.vitrina).map(e => [e, maskeUz(z.donjiRed, e)]); z.donjiRed = saDekoMaskama(z.donjiRed, z); const noveM = new Map(vm.map(([e, n]) => [e, maskeUz(z.donjiRed, e) - n])); if (krug && z.donjiRed.filter(e => e.deko).length === maski) break; z.donjiRed.forEach((e, i) => { if (!e.deko) return;
            const v = [z.donjiRed[i - 1], z.donjiRed[i + 1]].filter(q => q && !q.deko && (q.tip === "PLAKAR" || q.visoki)), rucne = v.length && v.every(q => q.visinaRucna) ? Math.max(...v.map(q => q.visina)) : 0;   // maska prati ručno promenjenu visinu visokog elementa
            e.visina = e.visoki ? (rucne || visinaVisokara(o)) + (e.kolonaMaska || e.frizMaska ? DEKO_LAJSNA_DEB : 0) : e.celaMaska ? e.visina : STANDARD.donjiVisina; });   // maska cele visine (završna ili ručna) ostaje do vrha
        const st = z.donjiRed.some(e => e.stub) ? stuboviZida(o, z) : [], mesta = st.length ? stubSaMestom(st, startZida(z), krajZida(z), z) : [];
        // sa vratima ili stubom na zidu razlika se rešava samo u tom delu zida, da korpusi sa druge strane i prolaz ostanu na svom mestu (30.12.)
        const delovi = []; let deo = [], od = startZida(z), k = 0; for (const e of z.donjiRed) { if (e.stub && mesta[k]) { delovi.push({ red: deo, w: mesta[k].a - od, stub: e }); od = mesta[k].b; k++; deo = []; } else deo.push(e); } delovi.push({ red: deo, w: krajZida(z) - od });
        const staju = V8 && k === mesta.length && delovi.every(d => d.w > -0.05); if (!staju || !mesta.length) delovi.splice(0, delovi.length, { red: z.donjiRed, w: korisnoZida(z) });
        for (const d of delovi) { uzmiOdVitrine(d, e => (noveM.get(e) || 0) * DEKO); razlikaUPrazno(d.red, d.w); if (V8 && !d.red.length && d.w < 15) continue; if (!imao || Math.abs(d.red.reduce((a, e) => a + e.sirina, 0) - d.w) > 0.05) { let ost = V8 && NOVA ? uskladiZid(d.red, d.w) : 1; if (V8 && NOVA && ost > 0.05 && d.red.some(e => smeSire(e) && slob0(e))) { popuniSirenjem(d.red, ost, d.red.length); ost = 0; } if (ost) ost = uskladiZid(d.red, d.w, null, true); if (NOVA && ost > 0.05) popuniSirenjem(d.red, ost, d.red.length); } if (V8 && NOVA) spojiUzane(d.red); uzmiOdVitrine(d, () => Infinity); }   // stari raspored (bez maski ili bez zazora 7 mm): uskladi
        if (delovi.length > 1) z.donjiRed = delovi.flatMap(d => [...d.red, ...(d.stub ? [d.stub] : [])]); }
    return zavrsi(zidovi, o, true);
}
// Sačuvaj raspored (samo donji red) da bi se širine mogle menjati pojedinačno
export function rasporedIzPlana(plan) {
    return { zidovi: plan.zidovi.map(z => ({ kljuc: z.kljuc, naziv: z.naziv, duzina: z.duzina, ...(z.sankL > 0 ? { sankL: z.sankL } : {}), ...(z.sankD > 0 ? { sankD: z.sankD } : {}), ...(z.uzL != null ? { ...(z.zubL || z.zubD ? { zubL: z.zubL, zubD: z.zubD } : {}), uzL: z.uzL, uzD: z.uzD } : {}), pocetak: z.pocetak, frizDoZida: !!z.frizDoZida, ...(NOVA && z.ugaoGornjiBezP ? { ugaoGornjiBezP: true } : {}), ...(NOVA && z.ugaoGornjiBezK ? { ugaoGornjiBezK: true } : {}), ...(z.ugaoMaskaKratka ? { ugaoMaskaKratka: true } : {}), pocetakGornji: z.pocetakGornji, krajUgla: z.krajUgla || 0, krajGornji: z.krajGornji ?? null,
        donjiRed: z.donjiRed.map(e => { const { x, zid, ...ostalo } = e; return ostalo; }) })) };
}
// Promena širine jednog donjeg elementa (naziv prati širinu)
export function promeniSirinu(e, sirina, bezGornje, bezDonje) {
    if (e.uklonjeno) { e.sirina = Math.max(0, Math.round(sirina * 10) / 10); e.naziv = `Prazno mesto ${Math.round(e.sirina * 10)} mm`; return; }
    if (masinaS(e)) sirina = sirMasineCm(sirina);
    e.sirina = Math.max(bezDonje ? 0.1 : 15, Math.min(bezGornje || e.spojen ? Infinity : 150, Math.round(sirina * 10) / 10));   // spojeni korpus (izbor korisnika): bez gornje granice širine
    if (e.naziv) e.naziv = e.naziv.replace(/\b\d{2,3}(?:\.\d+)*\b(?!.*\b\d{2,3}\b)/, String(e.sirina));   // i stara širina sa decimalom (63.4 → 63.4, ne 63.4.4)
    if (!e.masina && !e.ugao && !e.hasSink && !e.drawerCount && !(NOVA && e.otvoren) && e.tip === "DONJI" && !e.rucnoVrata) { e.frontCount = e.sirina >= 60 ? 2 : 1; e.vrsta = e.sirina >= 60 ? "Donji dvokrilni" : "Donji jednokrilni"; }
    if (e.tip === "PLAKAR" && !e.rucnoVrata) e.frontCount = e.sirina >= 60 ? 2 : 1;
    if (e.maska) e.naziv = `${e.praznina ? "Prazno mesto" : "Deko maska"} ${Math.round(e.sirina * 10)} mm`;
}
// Aspirator: korpus je 4 cm kraći (vrh u liniji sa ostalim gornjim), u tih 4 cm dole ide prednja maska aspiratora
export let MASKA_ASPIRATORA = 4; 
const ASPIRATOR_SIRINA = () => 60;                                   // pravilo korisnika: korpus za aspirator je uvek 600 mm spoljne mere
const gornjiDno = () => STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak;
// ===== Vertikalna fioka (izvlačna polica za tegle i flaše) – pravila korisnika (prompt_vertikalna_fioka.md) =====
// Korpus 18 mm: gornja i donja ploča preko stranica (D × W), stranice (H − 36) × D, HDF (H − 4) × (W − 4), front naležući (H − 3) × (W − 3) ide sa fiokom.
// Fioka: 13 mm od unutrašnjosti korpusa svuda (klizači): Wf = W − 62, Hf = H − 62, Df = D − 10; police tako da je svetla visina pregrade 280–320 mm.
// Uz visokar (stub ili frižider) fioka stoji na radnoj ploči do vrha visećih, ispod je običan donji element; samostalno: na radnoj ploči ili od dna donjih do vrha visećih.
// Deko maska (dezen fronta) na slobodnoj strani – uz visokar uvek, samostalno od poda po izboru (obe, leva, desna).
export const VF = { min: 25, max: 40, pod: 30, dubina: 51, zazor: 1.3, hMin: 28, hMax: 32 };
export function vfPolice(Hu) {                                       // Hu = Hf − 36 mm (cm) → broj polica n i svetla visina pregrade h
    const h = n => (Hu - D18 * n) / (n + 1);
    let best = null;
    for (let n = 0; n <= 12; n++) { const v = h(n); if (v >= VF.hMin && v <= VF.hMax) return { n, h: Math.round(v * 100) / 100, uOpsegu: true };
        const d = v < VF.hMin ? VF.hMin - v : v - VF.hMax; if (!best || d < best.d) best = { n, h: Math.round(v * 100) / 100, d }; }
    return { n: best.n, h: best.h, uOpsegu: false };
}
const D18 = 1.8;
export function vfMere(e) {                                         // mere korpusa i fioke (cm)
    const W = e.vfSirina, H = e.visina, Dk = e.dubina || VF.dubina, Wf = W - 2 * D18 - 2 * VF.zazor, Hf = H - 2 * D18 - 2 * VF.zazor, Df = Dk - 1, Hu = Hf - 2 * D18;
    const p = vfPolice(Hu);
    const police = Array.from({ length: p.n }, (_, i) => Math.round((VF.zazor + 3 * D18 + (i + 1) * p.h + i * D18) * 100) / 100);   // donja ivica police od dna korpusa: 13 + 18 + 18 + i·h + (i − 1)·18
    const klizaci = []; for (let z = 10; z <= Hf - 5; z += 40) klizaci.push(z);   // bočni klizači od dna fioke: 100, 500, 900 … mm
    return { W, H, D: Dk, Wf, Hf, Df, Hu, n: p.n, h: p.h, uOpsegu: p.uOpsegu, police, klizaci };
}
function vfElement(o, W, H, z0, maskaL, maskaD, otvor, naziv, dubina = STANDARD.visokarDubina) {   // dubina kao visokar, front u ravni sa visokarom; ručno upisana visina i dubina imaju prednost
    if (Number(o.vfVisina) > 20) H = Number(o.vfVisina); if (Number(o.vfDubina) > 20) dubina = Number(o.vfDubina);
    const sir = Math.round((W + (maskaL ? D18 : 0) + (maskaD ? D18 : 0)) * 10) / 10;
    return element({ naziv: naziv || `Vertikalna fioka ${Math.round(W * 10)}`, vrsta: "Vertikalna fioka", tip: "VFIOKA", vertFioka: true, sirina: sir, vfSirina: W, visina: Math.round(H * 10) / 10, zOd: z0,
        dubina, frontCount: 0, drawerCount: 0, shelfCount: 0, vfMaskaL: !!maskaL, vfMaskaD: !!maskaD, vfOtvor: otvor });
}
const vfSirinaIz = o => Math.min(VF.max, Math.max(VF.min, Number(o.vfSirina) || VF.pod));
const vrhVisecih = () => gornjiDno() + STANDARD.gornjiVisina + (STANDARD.boksevi ? MASKA_BOKSA + STANDARD.boksVisina : 0);   // ima bokseva: do vrha bokseva (i zid bez bokseva – viseći idu do te linije)
// fioka na radnoj ploči (u gornjem redu): od x0 do x1 zauzima mesto, gornji koji se preklapaju se skraćuju (ili uklanjaju ako ostanu uži od 15 cm)
function vfNaRadnoj(z, e, x0) {
    e.x = Math.round(x0 * 10) / 10; e.zid = z.kljuc;
    const x1 = e.x + e.sirina, ostaju = [];
    for (const g of z.gornjiRed) {
        const a = g.x, b = g.x + g.sirina;
        if (b <= e.x + 0.05 || a >= x1 - 0.05) { ostaju.push(g); continue; }
        const levo = Math.max(0, e.x - a), desno = Math.max(0, b - x1);
        if (g.deko || g.ugao || Math.max(levo, desno) < 15) continue;     // i boks iznad fioke: skraćuje se (fioka ide do vrha bokseva)
        const w = Math.round(Math.max(levo, desno) * 10) / 10;
        if (levo >= desno) g.sirina = w; else { g.x = Math.round(x1 * 10) / 10; g.sirina = w; }
        g.naziv = g.boks ? String(g.naziv || "").replace(/^Boks [\d.]+/, "Boks " + w) : String(g.naziv || "").replace(/\d+(\.\d+)?\s*$/, String(w)); ostaju.push(g);
    }
    z.gornjiRed = [...ostaju, e].sort((p, q) => p.x - q.x);
}
// postavljanje posle gornjeg reda (zavrsi): uz visokar ili samostalno na radnoj ploči
function dodajVertFioku(zidovi, o) {
    if (!o.vf || o.vf === "ne") return;
    const W = vfSirinaIz(o), z0 = STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina;
    if (o.vf === "visokar") return;                                   // uz visokar: sklop sa stubom ili od poda (napraviPlan)
    if (o.vf === "visokar_staro") {
        const jeVisokar = e => o.vfUz === "friz" ? (e.vrataPoVisini || e.frizRam || (e.prazno && /frižider/i.test(e.naziv || ""))) : e.kolona;
        for (const z of zidovi) {
            const i = z.donjiRed.findIndex(jeVisokar); if (i < 0) continue;
            let a = i, b = i;                                             // visokar sa svojim deko maskama
            while (a > 0 && z.donjiRed[a - 1].deko && z.donjiRed[a - 1].visoki) a--;
            while (b < z.donjiRed.length - 1 && z.donjiRed[b + 1].deko && z.donjiRed[b + 1].visoki) b++;
            const desno = o.vfStrana !== "levo", H = vrhVisecih(z) - z0;
            const vis = z.donjiRed[i], e = vfElement(o, W, H, z0, !desno, desno, desno ? "desno" : "levo", null, vis.dubinaRucna > 20 ? vis.dubinaRucna : vis.dubina || STANDARD.visokarDubina);   // maska na slobodnoj strani, otvor suprotno od visokara; dubina kao visokar
            e.uzVisokar = true;
            const x0 = desno ? z.donjiRed[b].x + z.donjiRed[b].sirina : z.donjiRed[a].x - e.sirina;
            vfNaRadnoj(z, e, x0); return;
        }
        return;
    }
    const z = zidovi.find(x => x.kljuc === (o.vfZid || "A")) || zidovi[0];
    if (o.vfVar === "B") return;                                      // od dna do vrha: već u donjem redu (napraviPlan)
    const desniKraj = o.vfKraj === "desno", H = vrhVisecih(z) - z0;
    const e = vfElement(o, W, H, z0, !desniKraj, desniKraj, desniKraj ? "levo" : "desno");   // maska na kraju zida, otvor ka kuhinji
    const red = z.donjiRed.filter(x => !x.prazno || x.maska);
    if (!red.length) return;
    vfNaRadnoj(z, e, desniKraj ? red[red.length - 1].x + red[red.length - 1].sirina - e.sirina : red[0].x);
}
// od dna donjih do vrha visećih (samostalno, varijanta B): element u donjem redu na kraju zida, maske po izboru
function vfOdPoda(o) {
    const W = vfSirinaIz(o), z0 = STANDARD.nogice, H = vrhVisecih() - z0;
    const m = o.vfMaske || "obe", desniKraj = o.vfKraj === "desno";
    const e = vfElement(o, W, H, z0, m === "obe" || m === "levo", m === "obe" || m === "desno", desniKraj ? "levo" : "desno"); e.odPoda = true; return e;   // od poda: sopstvene nogice
}
function gornjiEl(o, sirina, x, asp) {
    sirina = Math.round(sirina * 10) / 10;                         // bez ostataka zaokruživanja u nazivu (npr. 29.2000000001)
    return element({
        ...(asp ? { zOd: gornjiDno() + MASKA_ASPIRATORA, maskaAsp: MASKA_ASPIRATORA } : {}),
        naziv: asp ? `Gornji za aspirator ${sirina}` : `Gornji ${sirina >= 60 ? "dvokrilni" : "jednokrilni"} ${sirina}`,
        vrsta: asp ? "Gornji za aspirator" : sirina >= 60 ? "Gornji dvokrilni" : "Gornji jednokrilni",
        tip: "GORNJI", sirina, visina: STANDARD.gornjiVisina - (asp ? MASKA_ASPIRATORA : 0), dubina: STANDARD.gornjiDubina,
        frontCount: asp ? (sirina > 60.3 ? 2 : 1) : sirina >= 60 ? 2 : 1, shelfCount: asp ? 1 : policeGornjih(o), aspirator: asp,          // korpus za aspirator ima jednu policu
        led: !!o.led && !asp, ledM: o.led && !asp ? sirina / 100 : 0, x
    });
}

// Police u gornjim elementima: izbor korisnika (1–3, važi za sve gornje) ili automatski; police su uvek na jednakom razmaku
export function policeGornjih(o = {}) {
    const izbor = Number(o.policeGornji);
    if ([1, 2, 3].includes(izbor)) return izbor;
    // pravilo korisnika: (visina gornjeg − 36 mm gornja i donja horizontala) / 250 mm, naniže; 720 → 2, 900 → 3
    return policePoVisini(STANDARD.gornjiVisina);
}
export function policePoVisini(visina) { return Math.max(1, Math.min(3, Math.floor((visina - 2 * 1.8) / 25 + 1e-6))); }

// Vrsta donjeg korpusa (izbor korisnika dodirom u nacrtu):
// "vrata" (n = 1 ili 2), "fiokar" (n = 3 ili 4), "sudopera", "rerna".
// Uvek je jedna sudopera i jedna rerna: stara postaje korpus sa vratima. Ploča za kuvanje uvek ide iznad ugradne rerne.
// raspored fioka: "A" 150+150+150+duboka, "B" 150+150+duboka, "C" 150+150+dve duboke, "J2"–"J6" sve jednake (dele visinu korpusa)
export const FIOKE_KOD = /^([ABC]|J[2-6])$/;
export const fiokarOpcije = k => { const m = /^J([2-6])$/.exec(String(k)); return m ? { drawerCount: Number(m[1]), dveDuboke: false, jednakeFioke: true } : { drawerCount: k === "B" ? 3 : 4, dveDuboke: k === "C", jednakeFioke: false }; };
export function promeniVrstu(zidovi, e, vrsta, n) {
    const svi = zidovi.flatMap(z => z.donjiRed);
    const uVrata = (x, br) => {
        if (x.ugao) { Object.assign(x, { hasSink: false, shelfCount: 1 }); return; }   // slepi ugao ostaje slepi ugao
        Object.assign(x, { hasSink: false, rerna: false, zica: false, masina: false, drawerCount: 0, frontCount: br || (x.sirina >= 60 ? 2 : 1), shelfCount: 1, rucnoVrata: !!br });
        x.vrsta = x.frontCount > 1 ? "Donji dvokrilni" : "Donji jednokrilni"; x.naziv = `Donji element ${x.sirina}`;
    };
    const bezZice = x => { x.zica = false; };
    if (vrsta !== "zica") bezZice(e);
    if (vrsta !== "masina") e.masina = false;
    if (vrsta === "vrata") uVrata(e, n === 1 ? 1 : 2);
    else if (vrsta === "zica") {                                     // izvlačna žičana korpa: jedan front, ručica uvek na sredini fronta
        Object.assign(e, { hasSink: false, rerna: false, drawerCount: 0, frontCount: 1, zica: true, shelfCount: 0, rucnoVrata: true });
        e.vrsta = "Element za žicu"; e.naziv = `Element za žicu ${e.sirina}`;
    }
    else if (vrsta === "fiokar") {                                    // n = "A" 150+150+150+duboka, "B" 150+150+duboka (3 fioke), "C" 150+150+dve duboke
        Object.assign(e, { hasSink: false, rerna: false, frontCount: 0, ...fiokarOpcije(n), shelfCount: 0 });
        e.vrsta = "Fiokar"; e.naziv = `Fiokar ${e.sirina}`;
    } else if (vrsta === "sudopera") {
        svi.filter(x => x !== e && x.hasSink).forEach(x => uVrata(x));
        Object.assign(e, { hasSink: true, rerna: false, drawerCount: 0, frontCount: n === 1 || n === 2 ? n : e.sirina >= 60 ? 2 : 1, shelfCount: 0, rucnoVrata: n === 1 || n === 2 });
        e.vrsta = "Element sudopere"; e.naziv = `Element sudopere ${e.sirina}`;
    } else if (vrsta === "rerna") {
        svi.filter(x => x !== e && x.rerna && x.tip === "DONJI").forEach(x => uVrata(x));
        svi.forEach(x => { if (x !== e) x.ploca = false; });          // ploča (i aspirator) prelaze iznad rerne
        Object.assign(e, { hasSink: false, rerna: true, ploca: true, frontCount: 0, drawerCount: 1, shelfCount: 0 });
        e.vrsta = "Element za ugradnu rernu"; e.naziv = `Element za rernu ${e.sirina} (ploča iznad)`;
    } else if (vrsta === "masina") {                                  // mašina za sudove na mestu izabranog korpusa (jedna u kuhinji)
        svi.filter(x => x !== e && x.masina).forEach(x => uVrata(x));
        Object.assign(e, { hasSink: false, rerna: false, ploca: false, zica: false, masina: true, drawerCount: 0, frontCount: 1, shelfCount: 0, rucnoVrata: true });
        e.vrsta = "Front mašine za sudove"; e.naziv = `Mašina za sudove ${e.sirina}`; delete e.popup;
    }
    return e;
}
// Vrsta korpusa za prikaz u editoru
export function vrstaKorpusa(e) {
    if (e.zica) return "zica";
    if (e.masina) return "masina";
    if (e.hasSink) return "sudopera";
    if (e.rerna && e.tip === "DONJI") return "rerna";
    if (e.drawerCount && !e.frontCount) return "fiokar";
    return "vrata";
}

// Da li je korpus na poziciji i uz slepi ugao: sused ugaonog korpusa na istom zidu, ili prvi korpus zida koji počinje od ugla
// Fiokar nikada ne ide uz slepi ugao: korpus do ugla (pored ugaonog na istom zidu i prvi na susednom zidu) postaje korpus sa vratima
// posle promene vrste (fiokar uz ugao postaje sa vratima) prazno mesto možda ipak može da se popuni
function upijPrazno(red) { for (const m of red.filter(e => e.praznina)) { const i = red.indexOf(m); if (!red.some(e => smeSire(e) && !e.ugao && e.sirina < najsire(e) - 0.05)) return; red.splice(i, 1); popuniSirenjem(red, m.sirina, i, null, false, V8 && m.sirina < 30); } }
function bezFiokaraUzUgao(zidovi) {
    for (const z of zidovi) z.donjiRed.forEach((e, i) => { if (uzSlepiUgao(z, i) && e.drawerCount && !e.frontCount && !e.rerna && !e.rucniFiokar) {   // ručno izabran fiokar uz ugao ostaje (izbor korisnika)
        Object.assign(e, { drawerCount: 0, frontCount: e.sirina >= 60 ? 2 : 1, shelfCount: 1 });
        e.vrsta = e.frontCount > 1 ? "Donji dvokrilni" : "Donji jednokrilni"; e.naziv = e.ploca ? `Element ispod ploče ${e.sirina}` : `Donji element ${e.sirina}`;
    } });
}
export function uzSlepiUgao(z, i) {
    const red = z.donjiRed, e = red[i];
    if (!e || e.prazno || e.ugao) return false;
    if ((red[i + 1] && red[i + 1].ugao) || (red[i - 1] && red[i - 1].ugao)) return true;
    const prvi = red.findIndex(x => !x.prazno || x.maska);
    const posl = red.map(x => !x.prazno || !!x.maska).lastIndexOf(true);
    return ((z.pocetak || 0) > 0 && i === prvi) || ((z.krajUgla || 0) > 0 && i === posl);
}
// ===== Jedan korpus (SketchUp: Extensions → Konfirmator → Jedan korpus) – svi postojeći korpusi kuhinje, svaki sa svojim podešavanjima =====
export const VRSTE_JEDNOG = [
    ["donji", "Donji sa vratima"], ["fiokar", "Fiokar"], ["sudopera", "Element sudopere"], ["rerna", "Element za ugradnu rernu"], ["zica", "Element za žicu"],
    ["masina", "Front mašine za sudove"], ["donjiUgao", "Donji ugaoni – slepi ugao"], ["gornji", "Gornji sa vratima"], ["aspirator", "Gornji za aspirator"],
    ["gornjiUgao", "Gornji ugaoni – slepi ugao"], ["boks", "Boks (klapna nagore)"], ["iznadFriz", "Gornji iznad frižidera"], ["visokar", "Visokar (ostava)"],
    ["frizVisokar", "Visokar za ugradni frižider"], ["stub", "Stub (rerna / mikrotalasna)"],
    ["otvorenaG", "Otvorena polica – gornja"], ["otvorenaD", "Otvorena polica – donja"], ["otvorenaV", "Otvorena polica – visoka"], ["vitrina", "Vitrina za flaše (staklena vrata)"]];   // otvorene: bez vrata, ceo korpus u dezenu fronta
// podrazumevane mere po vrsti (cm): širina, visina, dubina
export function mereJednog(vrsta) {
    const S = STANDARD, gornji = ["gornji", "aspirator", "gornjiUgao", "otvorenaG"].includes(vrsta);
    if (vrsta === "donjiUgao") return { sirina: UGAO.donjiSirina, visina: S.donjiVisina, dubina: S.donjiDubina };
    if (vrsta === "gornjiUgao") return { sirina: UGAO.gornjiSirina, visina: S.gornjiVisina, dubina: S.gornjiDubina };
    if (vrsta === "boks") return { sirina: 60, visina: 35, dubina: 45 };
    if (vrsta === "iznadFriz") return { sirina: 60, visina: 40, dubina: FRIZIDER.korpusIznadDubina };
    if (["visokar", "frizVisokar", "stub", "otvorenaV"].includes(vrsta)) return { sirina: 60, visina: 210, dubina: S.visokarDubina };
    if (vrsta === "vitrina") return { sirina: 45, visina: 220, dubina: S.gornjiDubina };
    if (vrsta === "sudopera") return { sirina: 80, visina: S.donjiVisina, dubina: S.donjiDubina };
    return { sirina: 60, visina: gornji ? S.gornjiVisina : S.donjiVisina, dubina: gornji ? S.gornjiDubina : S.donjiDubina };
}
// o: sirina, visina, dubina, vrata (1/2), police, fioke ("A"/"B"/"C"), led, rerna, mikro (stub)
export function jedanKorpus(vrsta, o = {}) {
    const m = { ...mereJednog(vrsta) };
    for (const k of ["sirina", "visina", "dubina"]) if (Number(o[k]) > 0) m[k] = Math.round(Number(o[k]) * 10) / 10;
    if (vrsta === "masina") m.sirina = sirMasineCm(m.sirina);
    const W = m.sirina, vr = Number(o.vrata) === 1 || Number(o.vrata) === 2 ? Number(o.vrata) : (W >= 60 ? 2 : 1);
    const pol = Number.isFinite(Number(o.police)) && o.police !== "" && o.police != null ? Math.max(0, Math.min(8, Number(o.police))) : null;
    const led = !!o.led, base = { sirina: W, visina: m.visina, dubina: m.dubina, x: 0, jedan: true };
    const S = STANDARD, gDno = S.nogice + S.donjiVisina + S.radnaDebljina + S.razmak;
    let e;
    if (vrsta === "donji") e = element({ ...base, naziv: `Donji element ${W}`, vrsta: vr > 1 ? "Donji dvokrilni" : "Donji jednokrilni", frontCount: vr, shelfCount: pol ?? 1 });
    else if (vrsta === "fiokar") { const f = FIOKE_KOD.test(o.fioke) ? o.fioke : "A";
        e = element({ ...base, naziv: `Fiokar ${W}`, vrsta: "Fiokar", frontCount: 0, ...fiokarOpcije(f), shelfCount: 0 }); }
    else if (vrsta === "sudopera") e = element({ ...base, naziv: `Element sudopere ${W}`, vrsta: "Element sudopere", frontCount: vr, shelfCount: 0, hasSink: true });
    else if (vrsta === "rerna") e = element({ ...base, naziv: `Element za rernu ${W}`, vrsta: "Element za ugradnu rernu", frontCount: 0, drawerCount: 1, shelfCount: 0, rerna: true, ploca: true });
    else if (vrsta === "zica") e = element({ ...base, naziv: `Element za žicu ${W}`, vrsta: "Element za žicu", frontCount: 1, shelfCount: 0, zica: true, rucnoVrata: true });
    else if (vrsta === "masina") e = element({ ...base, naziv: `Mašina za sudove ${W}`, vrsta: "Front mašine za sudove", frontCount: 1, shelfCount: 0, masina: true });
    else if (vrsta === "donjiUgao") e = element({ ...base, naziv: `Ugaoni element (slepi ugao) ${W}`, vrsta: "Donji ugaoni – slepi ugao", frontCount: 1, slepiUgao: 1, slepoCm: Math.min(UGAO.donjiSlepo, W - 20), shelfCount: pol ?? 1, ugao: true, slepoDesno: true });
    else if (vrsta === "gornji") e = element({ ...base, naziv: `Gornji ${vr > 1 ? "dvokrilni" : "jednokrilni"} ${W}`, vrsta: vr > 1 ? "Gornji dvokrilni" : "Gornji jednokrilni", tip: "GORNJI", frontCount: vr, shelfCount: pol ?? policeGornjih(), led, ledM: led ? W / 100 : 0, zOd: gDno });
    else if (vrsta === "aspirator") e = element({ ...base, naziv: `Gornji za aspirator ${W}`, vrsta: "Gornji za aspirator", tip: "GORNJI", frontCount: vr, shelfCount: pol ?? 1, ...(pol != null ? { policeAsp: pol } : {}), aspirator: true, zOd: gDno + MASKA_ASPIRATORA, maskaAsp: MASKA_ASPIRATORA });
    else if (vrsta === "gornjiUgao") e = element({ ...base, naziv: `Gornji ugaoni (slepi ugao) ${W}`, vrsta: "Gornji ugaoni – slepi ugao", tip: "GORNJI", frontCount: 1, slepiUgao: 1, slepoCm: Math.min(UGAO.gornjiSlepo, W - 20), shelfCount: pol ?? policeGornjih(), ugao: true, slepoDesno: true, led, ledM: led ? (W - UGAO.gornjiSlepo) / 100 : 0, zOd: gDno });
    else if (vrsta === "boks") e = element({ ...base, naziv: `Boks ${W}`, vrsta: "Boks (klapna nagore)", tip: "GORNJI", boks: true, frontCount: 1, shelfCount: 0, amortizer: true, zOd: gDno + S.gornjiVisina + MASKA_BOKSA });
    else if (vrsta === "iznadFriz") e = element({ ...base, naziv: `Gornji iznad frižidera ${W}`, vrsta: "Gornji iznad frižidera", tip: "GORNJI", frontCount: vr, shelfCount: pol ?? 0, zOd: FRIZIDER.visina + FRIZIDER.razmakGore, iznadFrizidera: true });
    else if (vrsta === "visokar") e = element({ ...base, naziv: `Visokar ${W}`, vrsta: "Visokar (ostava)", tip: "PLAKAR", frontCount: vr, shelfCount: pol ?? 4 });
    else if (vrsta === "frizVisokar") e = element({ ...base, naziv: `Visokar za frižider ${W}`, vrsta: "Visokar za ugradni frižider", tip: "PLAKAR", frontCount: vr, vrataPoVisini: true, shelfCount: pol ?? 1, frizOdvojen: true, ledjaVrsta: "trake", frizVrh: true });
    else if (vrsta === "stub") { const rer = o.rerna !== false, mik = !!o.mikro || !rer;
        e = stubElement(m.visina, rer, mik, W, { dubinaRucna: m.dubina, stubFiokar: FIOKE_KOD.test(o.fioke) ? o.fioke : "C" }); e.x = 0; e.jedan = true; }
    else if (vrsta === "otvorenaG") e = element({ ...base, naziv: `Otvorena polica gornja ${W}`, vrsta: "Otvorena polica – gornja", tip: "GORNJI", otvoren: true, frontCount: 0, shelfCount: pol ?? policeGornjih() });
    else if (vrsta === "otvorenaD") e = element({ ...base, naziv: `Otvorena polica donja ${W}`, vrsta: "Otvorena polica – donja", otvoren: true, frontCount: 0, shelfCount: pol ?? 1 });
    else if (vrsta === "otvorenaV") e = element({ ...base, naziv: `Otvorena polica visoka ${W}`, vrsta: "Otvorena polica – visoka", tip: "PLAKAR", otvoren: true, frontCount: 0, shelfCount: pol ?? 4 });
    else if (vrsta === "vitrina") e = element({ ...base, naziv: `Vitrina za flaše ${W}`, vrsta: "Vitrina za flaše", tip: "PLAKAR", vitrina: true, otvoren: true, rucnoVrata: true, frontCount: 2, shelfCount: pol ?? 2 * policeVitrine(m.visina / 2), policeA: 2 * policeVitrine(m.visina / 2), podela: Math.round(m.visina * 50) / 100, led: o.led !== false, ledM: o.led !== false ? Math.round(m.visina - 2 * 3.6) / 100 : 0 });
    else throw new Error("Nepoznata vrsta korpusa: " + vrsta);
    return e;
}

// ⚙ Podešavanja izrade → maske i razmaci (cm); standard je iz osnovnih pravila (traženo 23.12.)
export function postaviPravilaPlana(p = {}) {
    const v = (k, pod, naj = 0) => Number.isFinite(p[k]) && p[k] >= naj ? p[k] : pod;
    ZAZOR_ZID = v("zidRazmak", 0.7); MONTAZA_GORE = v("plafonRazmak", 1); PROZOR_RAZMAK = v("prozorRazmak", 2); PROZOR_GORE = v("prozorGore", 2); PROZOR_DOLE = v("prozorDole", 0); RAZMAK_VRATA = v("vrataGore", 2); STUB_RAZMAK = v("stubRazmak", 1); VRATA_BOK = v("vrataBok", 1); UGAO_STD = [v("ugaoRazmak", 5, 0.5), v("slepiZazor", 5)]; [RAZMAK_UGLA, SLEPI_IZLAZ] = UGAO_STD; RAZMAK_BOKSA = UGAO_STD[0]; BOKS_OD_ZIDA = v("boksOdZida", 5);
    DEKO_MASKA_DUB = v("maskaDubina", 60, 10); DEKO_LAJSNA_SIR = v("lajsnaSirina", 10, 2); DEKO_LAJSNA_KOMAD = v("lajsnaKomad", 270, 50); MASKA_ASPIRATORA = v("maskaAspirator", 4); GLODALO = v("glodalo", 1.2, 0.1); POKRIVA_CREVO = p.crevoAsp === "stub" ? "stub" : "deko";
}
