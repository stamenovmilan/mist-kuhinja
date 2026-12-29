// Sistemi otvaranja frontova („Ručice“, definisao korisnik 24.12.2026.): ručica, push i gola sistem sa deko lajsnama.
// Mere u cm. Sistem se upisuje na elemente plana (e.hvat, e.hvatG, e.hvatPush), pa obračun, model, krojna lista i nacrti čitaju isto.
//
// Gola sa deko lajsnama (imitacija gole):
// – donji korpusi: u stranicu se useca 50 (visina) × 36 (dubina); pozadi stoji lajsna 18 × 50, ispred nje na dnu 18 × 18 (zašrafljena);
// – u krojnu listu ide JEDAN komad 72 mm (50 + 4 testera + 18) sa ABS-om na obe duže strane, pa se raseca;
// – front je spušten 30 mm; između fioka ista lajsna, jedna za dve fioke (prva se hvata odozgo, 2. odozdo, 3. odozgo);
// – fioka ispod rerne: standardna, donja ivica 5 mm ravno pa 45° (traka na oba dela); viseća vrata 10 mm ispod korpusa; boksevi, visoki i stub: push.
// Gerovana vrata: gornja ivica donjih vrata, svake fioke i maske mašine 5 mm ravno pa 45° ka pozadi (traka na oba dela), kanal 30 mm iznad svakog fronta;
// iza kanala jedna deko lajsna 18 × 50 u ravni prednje ivice korpusa (usek 18 × 50 u stranicama), između fioka gornja ivica lajsne je u ravni donje ivice gornjeg fronta.
import { RAZMAK_UGLA } from "./plan.js";
export const HVAT = { zazor: 3, visina: 5, prednja: 1.8, visecaIspod: 1, testera: 0.4, kosinaRavno: 0.5 };
// pravi gola profili (mere korisnika 24.12.2026.): L ispod radne ploče 57 mm, U između fioka 74 mm, dubina useka 26 mm
export const GOLA_PROFIL = { L: 5.7, U: 7.4, dubina: 2.6, sipka: 400 };
const D = 1.8;
export const OTVARANJA = [["rucica", "Ručica"], ["push", "Push sistem"], ["golaAlu", "Gola sa U i L lajsnama"], ["golaDeko", "Gola sa deko lajsnama"], ["gero", "Gerovana vrata"]];
// push sistem: samo maska ugradne mašine za sudove ima ručicu (kupac bira koju)
export const RUCICE_MASINE = [["ukopana", "Ukopavajuća ručica"], ["preko", "Ručica preko ivice fronta (šrafi se otpozadi)"]];
export const vrstaRuciceMasine = o => (o && o.rucicaMasine === "preko" ? "preko" : "ukopana");
export const GOLA_BOJE = [["alu", "Aluminijum"], ["crna", "Crna"]];
export const LAJSNA_TOP = "gola deko lajsna gornja", LAJSNA_FIOKE = "gola deko lajsna između fioka";
export const GERO_TOP = "gero deko lajsna gornja", GERO_FIOKE = "gero deko lajsna između fioka", GEROVANJE = "Gerovanje (po vratima)";
export const kosinaGera = () => Math.round((D - HVAT.kosinaRavno) * 100) / 100;   // 13 mm (kosi deo je širok 18,4 mm)
export const OPIS_KOSINE = { gore: "gornja ivica: 5 mm ravno, pa kosina 45° ka pozadi – traka i na ravnom delu i na kosini", dole: "donja ivica: 5 mm ravno, pa kosina 45° ka pozadi – traka i na ravnom delu i na kosini" };
export function postaviHvat(p = {}) { const br = (v, d) => (Number(v) > 0 ? Number(v) : d);
    HVAT.zazor = br(p.golaZazor, 3); HVAT.visina = br(p.golaVisina, 5); HVAT.visecaIspod = br(p.visecaIspod, 1);
    GOLA_PROFIL.L = br(p.profilL, 5.7); GOLA_PROFIL.U = br(p.profilU, 7.4); GOLA_PROFIL.dubina = br(p.profilDubina, 2.6); GOLA_PROFIL.sipka = br(p.profilSipka, 400); }
export const dubinaUseka = () => D + HVAT.prednja;                      // 36 mm
export const sirinaKomada = () => HVAT.visina + HVAT.testera + HVAT.prednja;   // 72 mm

const GOLE = new Set(["golaDeko", "golaAlu", "gero"]);   // sistemi sa spuštenim frontom i usekom u stranici
export const otvaranje = (o = {}) => o && o.rucice === false ? (GOLE.has(o.otvaranje) ? o.otvaranje : "push") : "rucica";
export const jeGero = o => otvaranje(o) === "gero", imaLajsnu = o => ["gero", "golaDeko"].includes(otvaranje(o));
export const jeGola = o => GOLE.has(otvaranje(o));
// mere sistema: L = usek ispod radne ploče, U = usek između fioka, dub = dubina useka; preklop = koliko U ide iza donje ivice gornjeg fronta
const mereSistema = s => s === "golaAlu" ? { L: GOLA_PROFIL.L, U: GOLA_PROFIL.U, dub: GOLA_PROFIL.dubina, preklop: Math.max(0, Math.round((GOLA_PROFIL.U - HVAT.zazor) * 50) / 100) } : { L: HVAT.visina, U: HVAT.visina, dub: s === "gero" ? D : dubinaUseka(), preklop: 0 };
export const mereGole = e => mereSistema(e && e.hvat && e.hvat.alu ? "golaAlu" : e && e.hvat && e.hvat.gero ? "gero" : "golaDeko");
export const geroZid = zidovi => zidovi.some(z => (z.donjiRed || []).some(e => e.hvat && e.hvat.gero));
export const visinaLajsne = o => mereSistema(otvaranje(o)).L;
export const aluBoja = zidovi => { for (const z of zidovi) for (const e of z.donjiRed || []) if (e.hvat) return e.hvat.alu || null; return null; };   // null = nije sistem sa alu profilima
export const postaviOtvaranje = (o, v) => { o.otvaranje = v; o.rucice = v === "rucica"; if (v === "push") o.hodPush = true; else delete o.hodPush; return o; };
// Fioke na push klizačima (korisnik 29.12.): front mora da ima 7 mm hoda, pa je korpus sa fiokama uvučen 25 mm (7 + 18) od prednje ivice maske i ide do lesonita (3 mm).
// o.hodPush: samo kad je „push“ izabran posle uvođenja pravila; ranije složeni projekti ostaju kako su krojeni, dok se push ponovo ne izabere
export const HOD_PUSH = 0.7, imaHod = o => !!(o && o.hodPush) && otvaranje(o) === "push";
// viša kuhinja: lajsna prelazi preko mašine / rerne, korpusi su viši za njenu visinu (izbor kupca)
export const povisenje = o => (jeGola(o) && o.lajsnaPreko === true ? visinaLajsne(o) : 0);

// Upisuje sistem na elemente (posle rasporeda). e.hvat: front spušten, usek u stranici; e.hvat.top: iznad elementa ide lajsna
export function oznaciHvat(zidovi, o) {
    const gola = jeGola(o), preko = povisenje(o) > 0, alu = otvaranje(o) === "golaAlu" ? { alu: o.golaBoja === "crna" ? "crna" : "alu" } : jeGero(o) ? { gero: true } : {};
    for (const z of zidovi) {
        for (const e of [...z.donjiRed, ...z.gornjiRed]) { delete e.hvat; delete e.hvatG; delete e.hvatPush; delete e.nadRernom; delete e.rucMas; if (otvaranje(o) === "push" && e.masina && !e.samostojeca) e.rucMas = vrstaRuciceMasine(o); }
        if (!gola) continue;
        const maskeDole = z.gornjiRed.filter(q => q.prozorDno || q.prednjaMaska);
        for (const e of z.donjiRed) {
            if (e.deko || e.samostojeca || (e.prazno && !e.maska)) continue;
            if (e.tip === "PLAKAR" || e.kolona || e.vertFioka) { e.hvatPush = true; continue; }
            if (e.rerna) { e.hvat = { rerna: true, top: preko, ...alu }; if (preko) e.nadRernom = povisenje(o); }
            else e.hvat = { top: !e.masina || preko, ...alu };
        }
        for (const e of z.gornjiRed) {
            if (e.deko || e.otvoren || e.prazno) continue;
            const ispodMaska = maskeDole.some(m => m.x < e.x + e.sirina - 0.5 && m.x + m.sirina > e.x + 0.5);
            if (e.boks || e.vertFioka || e.aspirator || e.iznadFrizidera || e.bojler || e.maskaDole || ispodMaska) e.hvatPush = true;   // ispod je maska ili aspirator: vrata ne mogu da se spuste
            else e.hvatG = true;
        }
    }
}
export const nacinOkova = (e, rucice) => e.hvatPush ? "push" : e.hvat || e.hvatG ? "nista" : rucice ? "rucica" : "push";
// front donjeg elementa: koliko je spušten od vrha korpusa (30 mm), inače pola fuge
export const spustFronta = (e, fuga) => e.hvat && !e.hvat.rerna ? HVAT.zazor : fuga / 2;
export const ispodDna = e => (e.hvatG ? HVAT.visecaIspod : 0);
export const visinaVrata = (e, fuga) => e.visina - (e.hvat || e.hvatG ? spustFronta(e, fuga) + (e.hvatG ? -HVAT.visecaIspod : fuga / 2) : fuga);
// razmak iznad svake fioke, odozgo: 1. fioka ispod gornje lajsne; lajsna između fioka služi za dve (2. odozdo, 3. odozgo)
export function razmaciFioka(e, n, fuga) {
    const r = Array.from({ length: n }, (_, i) => (i ? fuga : fuga / 2));
    if (!e.hvat || e.hvat.rerna || !n) return r;
    r[0] = HVAT.zazor;
    for (let i = 1; i < n; i++) if (e.hvat.gero || i % 2 === 0 || i === n - 1) r[i] = HVAT.zazor;
    return r;
}
// kutija fioke: donja je niža da prođe ispod lajsne; iznad U profila se kutija podiže jer profil ide iza donje ivice fronta
export function kutijaGole(e, i, n, fuga) {
    if (!e.hvat || e.hvat.rerna) return { digni: 0, manje: 0 };
    if (i === n - 1) return { digni: 0, manje: 0.7 };
    const p = mereGole(e).preklop, d = p > 0 && razmaciFioka(e, n, fuga)[i + 1] === HVAT.zazor ? Math.round(Math.max(0, p - 1.5) * 100) / 100 : 0;   // dno kutije je inače 20 mm iznad ivice fronta: ostaje 5 mm do profila
    return { digni: d, manje: d };
}
// vidljivi kanali na nacrtu: [{ od, do, lajsna }] od vrha korpusa (cm); lajsna = false kad je prekinuta (vidi se mašina)
export function kanali(e, visine, fuga) {
    if (!e.hvat) return [];
    if (e.hvat.rerna) return e.hvat.top ? [{ od: 0, do: mereGole(e).L, lajsna: true, alu: e.hvat.alu }] : [];
    const alu = e.hvat.alu, k = [{ od: 0, do: HVAT.zazor, lajsna: e.hvat.top, alu }];
    if (visine && visine.length) { let y = 0; razmaciFioka(e, visine.length, fuga).forEach((g, i) => { if (i && g === HVAT.zazor && g !== fuga) k.push({ od: y, do: y + g, lajsna: true, alu }); y += g + visine[i]; }); }
    return k;
}
// useci u stranici donjeg korpusa: [{ od, do }] visine od VRHA korpusa (cm); dubina: mereGole(e).dub
export function useciStranice(e, visine, fuga) {
    if (!e.hvat || e.masina || e.maska) return [];
    const M = mereGole(e), u = e.hvat.top ? [{ od: 0, do: M.L, gornja: true }] : [];
    if (visine && visine.length) { let y = 0; razmaciFioka(e, visine.length, fuga).forEach((g, i) => { if (i && g === HVAT.zazor && g !== fuga) u.push({ od: y - M.preklop, do: y - M.preklop + M.U, fioka: i + 1 }); y += g + visine[i]; }); }
    return u;
}
// gornja lajsna po zidu, u celini preko više korpusa; duža od table se nastavlja na spoju dva korpusa. Vraća [[od, do]] po x
export function gornjeLajsne(z, najduza = aluBoja([z]) ? GOLA_PROFIL.sipka : 273) {
    const l = [], red = z.donjiRed || [], ug = aluBoja([z]) ? RAZMAK_UGLA : 0;   // profil koji ide u ugao duži je za masku razmaka: i sa njom mora da stane u šipku
    const uUglu = x => (z.pocetak || 0) > 0 && Math.abs(x - z.pocetak) < 0.5 || (z.krajUgla || 0) > 0 && Math.abs(x - (z.duzina - z.krajUgla)) < 0.5 ? ug : 0;
    red.forEach((e, i) => {
        if (!e.hvat || !e.hvat.top) return;
        const p = l[l.length - 1], a = e.x, b = e.x + e.sirina;
        if (p && p.i === i - 1 && Math.abs(p.b - a) < 0.5 && b - p.a + uUglu(p.a) + uUglu(b) <= najduza + 0.001) { p.b = b; p.i = i; } else l.push({ a, b, i });
    });
    // u uglu: preko maske razmaka, do linije korpusa susednog zida
    if (l.length && (z.pocetak || 0) > 0 && Math.abs(l[0].a - z.pocetak) < 0.5) l[0].a -= RAZMAK_UGLA;
    const k = l[l.length - 1]; if (k && (z.krajUgla || 0) > 0 && Math.abs(k.b - (z.duzina - z.krajUgla)) < 0.5) k.b += RAZMAK_UGLA;
    return l.map(q => [q.a, q.b]);
}
// frontovi fioka iz jednog parčeta (drvo): visina celog komada = zbir + testera; opis rasecanja ide u krojnu listu
export const komadFronta = visine => visine.reduce((s, h) => s + h, 0) + HVAT.testera * (visine.length - 1);

// Gola profili se naplaćuju po celoj šipki (korisnik 24.12.2026.): 4 m i 3 m. Komadi (cm) se slažu u šipke tako da ukupna cena bude najmanja; po rezu 4 mm.
// Vraća [{ duzina: 4 | 3, kol, rez: [[mm, …], …] }]
export const SIPKE = [4, 3];
export function sipkeProfila(komadi, cena4 = 4000, cena3 = 3000) {
    const c4 = Number(cena4) > 0 ? Number(cena4) : 4000, c3 = Number(cena3) > 0 ? Number(cena3) : 3000, T = Math.round(HVAT.testera * 10), l = [];
    for (const k of komadi) { let v = Math.round(k * 10); while (v > 4000) { l.push(4000); v -= 4000; } if (v > 0) l.push(v); }
    if (!l.length) return [];
    l.sort((a, b) => b - a);
    const C = z => (z <= 3000 && c3 <= c4 ? c3 : c4), po = Math.min(c3 / 3000, c4 / 4000), donja = l.reduce((a, b) => a + b, 0) * po; let naj = null, najC = Infinity, koraka = 0;
    const g = [], idi = (i, cena) => {                                 // najduži komad prvo; staje u otvorenu šipku ili otvara novu
        if (cena >= najC - 0.001 || najC <= donja + 0.001 || koraka++ > 150000 && naj) return;
        if (i === l.length) { najC = cena; naj = g.map(q => [...q.k]); return; }
        const bilo = new Set(), red = g.map((q, n) => n).sort((a, b) => g[b].z - g[a].z);
        for (const n of red) { const q = g[n], z = q.z + T + l[i]; if (z > 4000 || bilo.has(q.z)) continue; bilo.add(q.z); const pre = q.z; q.k.push(l[i]); q.z = z; idi(i + 1, cena - C(pre) + C(z)); q.k.pop(); q.z = pre; }
        g.push({ z: l[i], k: [l[i]] }); idi(i + 1, cena + C(l[i])); g.pop();
    };
    idi(0, 0);
    const zb = k => k.reduce((a, b) => a + b, 0) + T * (k.length - 1), u3 = k => zb(k) <= 3000 && c3 <= c4;
    return SIPKE.map(d => { const rez = naj.filter(k => u3(k) === (d === 3)); return { duzina: d, kol: rez.length, rez }; }).filter(x => x.kol);
}
export const opisSipki = rez => " · seče se: " + rez.map(k => k.join(" + ")).join(" | ") + " mm";
