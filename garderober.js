import { mestaSarki, brojSarki } from "./pregled3d.js";
import { slikaSaGodom } from "./linije.js";
import { OP, golaUOkov, snaleCokle, okovMontaze, primeniLed, primeniSpoj, BEZ_CENE, samoBarski, spisakNabavke, postojeciKlizac } from "./okov.js";
// Garderober po meri: raspored korpusa, ploče (model za SketchUp / OpenCutList i krojnu listu), crtež spreda i obračun.
// Jedinice: cm. Koordinate ploče su u okviru zida: x duž zida (od levog kraja), y od zida ka prostoriji, z od poda.
// Pravila korisnika (specifikacija-garderober-boksevi.md): sve mere su predlozi i menjaju se u projektu.
import { KANTOVI, kantStrane, materijaliIKantovi, krojnaLista, zakosi, merePloce, deloviZaMontazu, lajsneSistema } from "./model3d.js";
import { otvaranje, jeGola, mereGole, kutijaGole, razmaciFioka, useciStranice, LAJSNA_TOP, LAJSNA_FIOKE, GERO_TOP, GERO_FIOKE, GEROVANJE, HOD_PUSH, imaHod } from "./hvat.js";
import { napraviOblogu, NAZIV_OZ } from "./obloga.js";
import { imaPod, napraviNiske } from "./nizizid.js";
import { napraviSlobodne, kutijaUOtvoru, klizacZa } from "./slobodan.js";
import { okovSlobodnih, opisNogica } from "./spoljni.js";
import { podeleVanZona } from "./plan.js";
import { spoji, najblize } from "./merenje.js";
import { izbocine, RAZMAK_STUBA, klizacIspred, useciElement, useciPlocu, pomeriOblogu, mestaRasponki, RASPONKA_LEDJA, trakeLesonita } from "./usek.js";
import { OTPAD, zavrsiObracun, saDodatim, dodajDodatePloce, KONSTR, kutijaFioke, visinaStraniceFioke } from "./obracun.js";

export const G = {
    D: 1.8, LES: 0.3,
    zazorZid: 0.7,            // od zida do bočne lajsne/maske (sa svake strane)
    visinaOduzmi: 1,          // visina prostora − 10 mm (osnovno pravilo 19.12.)
    cokla: 10, coklaUvucena: 3,
    lajsnaGore: 20,           // položena gornja deko lajsna (obični), klizni + mehanizam
    // PRAVILO za bočnu deko masku (korisnik 24.12.2026.): vidna strana (nije uz zid) = cela dubina: 3 mm lesonit + korpus + 20 mm vrata, od poda do vrha;
    // strana uz zid = samo 200 mm spreda (vidi se samo prednja strana, šrafi se iznutra); kod kliznih vrata još i prostor za mehanizam
    bocnaLajsna: 15,
    mehanizam: 8,             // klizni: prostor za šine
    kliznoPlice: 6,           // mešano (klizna + obična po korpusu): klizni korpus je 60 mm plići, svi frontovi u istoj ravni
    dubina: 60,               // korpus (izbor i 58)
    gornji: 50,               // gornji korpus sa policom
    sirMin: 40, sirMax: 80,
    jednoKrilo: 50,           // korpus do 500 mm jedno krilo, širi dva
    zazorVrata: 0.2,          // 2 mm u krug
    sarka: 0.2,               // vrata nisu na korpusu: zazor šarke 2 mm (front = korpus + 20 mm)
    preklop: 2.5, kriloSir: 2.6, kriloVis: 4, kriloIspunaMin: 50, kriloIspunaMax: 70,   // klizno krilo: ispuna 500–700 mm
    sipkaProstor: 130, sipkaIspod: 5,
    policaRazmak: 37.5,       // 350–400 mm, jednako raspoređeno
    policaUvucena: 1,
    srednjaVertikala: 60,     // korpus za police širi od 600 mm
    fiokaFront: 18, fiokaRazmak: 3, fiokarUzi: 10, fioke: 3, fiokaZazor: 0.2,   // front fioke: 2 mm zazor sa strane i dole
    lKrak: 100,               // L ugaoni korpus 1000 × 1000
    razmakUgla: 5,
    tvDonja: 50, tvOtvor: 100,
    komad: 270                // lajsne i cokla: komadi do 2700 mm
};
export const VRSTE_KORPUSA = [["sipka", "Šipka + police"], ["police", "Police"], ["dveSipke", "Dve šipke (gore i dole)"], ["sipka-fioke", "Fioke + šipka"], ["fioke-police", "Fioke + police"], ["tv", "TV niša"]];
export const DUBINA_MIN = 30;   // najplići korpus
export const OPCIJE_GARDEROBERA = { vrata: "obicna", oblik: "prav", duzina: 250, duzina2: 200, dubina: 60, levo: "zid", desno: "zid", ugao: "slepi", gornji: true, jednaVrata: false, rucice: true, korpusi: {}, broj: {}, krila: {} };

const r2 = v => Math.round(v * 100) / 100;
export const COKLA_MERE = [4, 25];                                       // dozvoljena visina cokle, cm
export const imaKliznaG = o => (o || {}).vrata === "klizna" || Object.values((o || {}).korpusi || {}).some(n => (n || []).some(k => k && k.vrata === "klizna"));
// bez cokle: korpus stoji na dekorativnim nogicama i maske idu do dna korpusa; klizna vrata uvek imaju coklu i gornju lajsnu, jer nose šine (28.12.)
export const bezCokleG = o => !!(o || {}).bezCokle && !imaKliznaG(o), bezLajsneG = o => !!(o || {}).bezLajsne && !imaKliznaG(o);
export const NOGICE_G = [3, 30], nogiceG = o => { const v = Number((o || {}).nogiceV); return v >= NOGICE_G[0] && v <= NOGICE_G[1] ? v : 10; };
// maska uz zid: širina spreda 150 mm (korisnik 28.12.) ili upisana za tu stranu; garderober složen ranije ostaje na 200 dok se ne promeni
export const dubinaUzZid = (o, k) => { const v = Number((o || {})[k]); return v >= 5 && v <= 80 ? v : !(o || {}).mask150 && G.bocnaLajsna === 15 ? 20 : G.bocnaLajsna; };
export const coklaG = o => { if (bezCokleG(o)) return nogiceG(o); const v = Number((o || {}).cokla); return v >= COKLA_MERE[0] && v <= COKLA_MERE[1] ? v : G.cokla; };   // visina cokle ovog garderobera (podešavanja ili Raspored), inače 100 mm
// Pravilo korisnika 28.12.: krilo običnih vrata je 400–600 mm (i na slepom uglu). o.krila46 = garderober složen po tom pravilu; stariji ostaju kakvi su dok se ne prebace
export const KRILO = [40, 60];
export const MASKE_UGLA_G = [[0, "nema"], [1.8, "18"], [3, "30"], [3.6, "36"], [5, "50"]];   // 30 ostaje samo ranije izabrano
export const maskaUglaG = o => (o || {}).krila46 && MASKE_UGLA_G.some(([v]) => v === o.ugaoMaska) ? o.ugaoMaska : G.razmakUgla;
const TEZINA_BEZ = 1.5;                                                  // klizna vrata i otvorene police nemaju krilo na šarkama: korpus oko 750 mm
// podela zida po krilima: S = slobodna dužina, saUglom = i vrata slepog ugla su jedno krilo; spec(i) = { fiks, krila, bez }
function podelaKrila(S, saUglom, brojK, spec, fiksnih) {
    const ocena = w => (w > KRILO[1] ? (w - KRILO[1]) * 100 : w < KRILO[0] ? (KRILO[0] - w) * 100 : 0) + Math.abs(w - 50);
    const kand = [], ug = saUglom ? 1 : 0, dodaj = l => { const T = l.reduce((a, q) => a + q.t, 0) + ug, S1 = S - l.reduce((a, q) => a + (q.fiks || 0), 0); if (T <= 0) { if (l.length && l.every(q => q.fiks)) kand.push({ l, w: 50, o: Math.abs(S1) }); return; } if (S1 > 0) kand.push({ l, w: S1 / T, o: ocena(S1 / T) + l.length * 0.001 }); };
    const jedan = (i, t) => { const s = spec(i); return s.fiks ? { fiks: s.fiks, t: 0, krila: s.krila || (s.fiks > KRILO[1] ? 2 : 1), bez: s.bez } : s.bez ? { t: TEZINA_BEZ, krila: 2, bez: true } : { t: s.krila || t, krila: s.krila || t }; };
    if (brojK) for (let dva = 0; dva <= brojK; dva++) dodaj(Array.from({ length: brojK }, (_, i) => jedan(i, i < dva ? 2 : 1)));
    else for (let N = 0; N <= 60; N++) { const l = []; let ost = N, i = 0; while ((ost > 0.01 || i < fiksnih) && i < 60) { const q = jedan(i, ost >= 2 ? 2 : 1); if (!q.fiks && ost <= 0.01) q.t = q.t || 1; l.push(q); ost -= q.t; i++; } dodaj(l); }
    return kand.sort((a, b) => a.o - b.o)[0] || { l: [], w: 0 };
}
const svi4 = k => ({ d1: k, d2: k, s1: k, s2: k });
const vidne = (...s) => ({ __strane: s });
const poDuzini = { get d1() { return KANTOVI.abs; }, get d2() { return KANTOVI.abs; } };   // čita se tek pri upotrebi (moduli se uvoze ukrug)

// police između dve ploče: razmak 350–400 mm, jednako raspoređene → visine donjih ivica polica
export const POLICE_MAX = 8;
export function policeIzmedju(zA, zB, broj = null) {                       // broj: koliko polica je korisnik izabrao (28.12.), inače po razmaku; između polica bar 100 mm
    const Hi = zB - zA; if (Hi < 25 && broj == null) return [];
    const n = broj != null ? Math.max(1, Math.min(broj + 1, Math.floor((Hi + G.D) / (10 + G.D)))) : Math.max(1, Math.round(Hi / G.policaRazmak)), s = (Hi - (n - 1) * G.D) / n;
    return Array.from({ length: n - 1 }, (_, k) => r2(zA + (k + 1) * s + k * G.D));
}

// „Ručice“ (izbor korisnika 24.12.2026.): kod gole i gerovanih vrata visoka vrata su na push, a lajsna / kosina ide samo na vidljive fioke, po istim pravilima kao fioke u kuhinji (hvat.js)
const hvatFioka = o => { const s = otvaranje(o); return jeGola(o) ? { hvat: { top: true, ...(s === "golaAlu" ? { alu: o.golaBoja === "crna" ? "crna" : "alu" } : s === "gero" ? { gero: true } : {}) } } : {}; };
const razmaciVidljivih = (n, o) => razmaciFioka(hvatFioka(o), n, 2 * G.zazorVrata);   // odozgo; bez gole 2 mm gore i dole, kao kod vrata
export const visinaVidljivih = (k, o) => r2(k.vidljive * k.vidVis + razmaciVidljivih(k.vidljive, o).reduce((a, b) => a + b, 0) + G.zazorVrata);
// ---------- Raspored ----------
// Kosina iz merenja (ista pravila kao viseći u kuhinji, korisnik 23.12.2026.): korpus prati kosinu, lajsna ide ukoso, niža strana najmanje 200 mm, dalje prazno sa završnom maskom; klizna vrata staju pre kosine, a ispod nje su obična kosa vrata
const KOSI_MIN = 20;
const linijaK = (l, a, b, deb = 0) => { const t = l.filter(q => q.x1 < b - 0.01 && q.x2 > a + 0.01); return t.length ? x => Math.min(...t.map(q => { const m = (q.h2 - q.h1) / (q.x2 - q.x1); return q.h1 + m * (x - q.x1) - deb * Math.hypot(1, m); })) : null; };
export function planGarderobera(ulaz = {}, visinaProstora = 260) {
    const kos = (ulaz.izMerenja || {}).kosine || {}; let p = osnovniPlan(ulaz, visinaProstora);
    if (!Object.values(kos).some(l => l && l.length)) return p;
    const ispod = (z, k) => { const f = linijaK(kos[z.kljuc] || [], k.x, k.x + k.sirina, G.D); return f && Math.min(f(k.x), f(k.x + k.sirina)) < p.T - 0.05; };
    if (p.zidovi.some(z => z.korpusi.some(k => !k.slepi && k.vrata === "klizna" && ispod(z, k)))) {
        const u = { ...ulaz, korpusi: { ...(ulaz.korpusi || {}) } };
        for (const z of p.zidovi) { const zad = [...(u.korpusi[z.kljuc] || [])]; let ima = false; for (const k of z.korpusi) if (!k.slepi && k.vrata === "klizna" && ispod(z, k)) { zad[k.i] = { ...(zad[k.i] || {}), vrata: "obicna" }; ima = true; } if (ima) { for (let i = 0; i < zad.length; i++) zad[i] = zad[i] || {}; u.korpusi[z.kljuc] = zad; } }
        p = osnovniPlan(u, visinaProstora);
    }
    const dole = v => Math.floor(v * 10 + 1e-6) / 10, z0 = p.cokla; p.porukeKosine = [...(p.porukeKosine || [])];
    for (const z of p.zidovi) { const l = kos[z.kljuc] || []; if (!l.length) continue; z.kosine = l;
        for (const k of [...z.korpusi]) { const f = linijaK(l, k.x, k.x + k.sirina, G.D); if (!f) continue;
            const kT = k.T ?? p.T, vis = x => Math.min(kT, f(x)) - z0; let a = vis(k.x), b = vis(k.x + k.sirina); if (Math.min(a, b) > kT - z0 - 0.05) continue;
            if (Math.min(a, b) < KOSI_MIN - 0.05) {
                if (k.slepi || p.ugaoL) { p.porukeKosine.push(`${z.naziv}: ugaoni korpus ne staje pod kosinu – niža strana bi bila ${Math.max(0, Math.round(Math.min(a, b) * 10))} mm.`); continue; }
                const des = a >= b, x1 = r2(k.x + k.sirina); let w = 0; if (Math.max(a, b) >= KOSI_MIN) while (w + 0.1 <= k.sirina && vis(des ? k.x + w + 0.1 : x1 - w - 0.1) >= KOSI_MIN) w = r2(w + 0.1);
                if (w < 15) { z.korpusi.splice(z.korpusi.indexOf(k), 1); continue; }
                if (!des) k.x = r2(x1 - w); k.sirina = w; if (k.krilaBr) k.krilaBr = w > KRILO[1] ? 2 : 1; a = vis(k.x); b = vis(k.x + w);
            }
            const kv = { l: dole(a), d: dole(b) }, min = Math.min(kv.l, kv.d), h = Math.max(kv.l, kv.d); if (kv.l !== kv.d) k.kos = kv; k.kosMin = min; k.nizi = true;
            if (k.vrsta === "tv" || /sipka/.test(k.vrsta) && min < 150 || /fioke/.test(k.vrsta) && min < k.fioke * (G.fiokaFront + G.fiokaRazmak) + 40) k.vrsta = "police";
            if (k.vidljive) { k.vidljive = 0; p.porukeKosine.push(`${z.naziv}: vidljive fioke ne idu u korpus ispod kosine.`); }
            k.delovi = [{ zOd: z0, h, deo: "ceo", fiksnaPolica: null }];
        }
        const ks = z.korpusi; z.od = ks.length ? ks[0].x : z.a; z.do = ks.length ? r2(ks[ks.length - 1].x + ks[ks.length - 1].sirina) : z.a;
        z.krajL = z.poc !== "ugao" && ks.length && z.od > z.a + 0.1; z.krajD = z.kraj !== "ugao" && ks.length && z.do < z.b - 0.1;
        if (z.krajL || z.krajD) p.porukeKosine.push(`${z.naziv}: ispod niskog dela kosine nema korpusa (${[z.krajL ? `0–${Math.round((z.od - G.D) * 10)}` : null, z.krajD ? `${Math.round((z.do + G.D) * 10)}–${Math.round(z.duzina * 10)}` : null].filter(Boolean).join(", ")} mm od levog kraja), jer bi niža strana bila manja od ${KOSI_MIN * 10} mm.`);
        if (p.ugaoL) { const [a, b] = z.kraj === "ugao" ? [z.duzina - G.lKrak, z.duzina] : [0, G.lKrak], f = linijaK(l, a, b, G.D); if (f && Math.min(f(a), f(b)) < p.T - 0.05) p.porukeKosine.push(`${z.naziv}: L ugaoni korpus ne staje pod kosinu – izaberite slepi korpus.`); }
    }
    return p;
}
// visina jednog korpusa (28.12.): k.visina je ukupna (sa coklom i gornjom lajsnom), niža od garderobera; klizna vrata uvek idu do vrha. k.T = gornja ivica korpusa
export const najnizaVisina = cokla => Math.max(40, r2(cokla + 32));
function spustiKorpus(k, kk, H, z0, poruke, ime, o) {
    if (k.slepi || k.klizna || !(Number(kk.visina) > 0) || kk.visina > H - 0.05) return;
    k.T = r2(Math.max(najnizaVisina(z0), Number(kk.visina)) - (bezLajsneG(o) ? 0 : G.D)); k.nizi = true; k.kosMin = r2(k.T - z0); const gor = o.gornji && !o.jednaVrata && k.kosMin - G.gornji >= 60 ? G.gornji : 0, vid = k.vidljive && k.kosMin - visinaVidljivih(k, o) - (gor || (o.gornji && k.kosMin - G.gornji >= 60 ? G.gornji : 0)) >= 40 ? visinaVidljivih(k, o) : 0, h = r2(k.kosMin - gor - vid), pre = k.vrsta, F = n => n * (G.fiokaFront + G.fiokaRazmak) + 5 * G.D;
    if (/fioke/.test(k.vrsta)) { const n = Math.floor((h - 5 * G.D) / (G.fiokaFront + G.fiokaRazmak)); if (n < 1) k.vrsta = "police"; else { if (n < k.fioke) { poruke.push(`${ime}: u ovu visinu staje ${n} ${n === 1 ? "fioka" : n < 5 ? "fioke" : "fioka"}.`); k.fioke = n; } if (k.vrsta === "sipka-fioke" && k.sipka && h - F(k.fioke) < 90) { k.sipka = false; poruke.push(`${ime}: iznad fioka nema mesta za šipku.`); } } }
    if (k.vrsta === "tv" && k.kosMin < k.tvDonja + k.tvOtvor || /^(sipka|dveSipke)$/.test(k.vrsta) && h < 110) k.vrsta = "police";
    if (k.vrsta !== pre) poruke.push(`${ime}: za ${{ tv: "TV nišu", sipka: "šipku", dveSipke: "dve šipke" }[pre] || "fioke"} je prenizak, zato su police.`);
}
function osnovniPlan(ulaz = {}, visinaProstora = 260) {
    const o = { ...OPCIJE_GARDEROBERA, ...ulaz };
    const glob = o.vrata === "klizna" ? "klizna" : "obicna";                        // vrata za ceo garderober; korpus može da ima svoja (o.korpusi[zid][i].vrata)
    const mesano = Object.values(o.korpusi || {}).some(niz => (niz || []).some(k => k && k.vrata && k.vrata !== glob && (glob === "klizna" || k.vrata === "klizna")));   // „bez“ = otvorene police
    const klizni = glob === "klizna" && !mesano, D = G.D, Dub = Number(o.dubina) || G.dubina;
    const H = r2((Number(visinaProstora) || 260) - G.visinaOduzmi), dL = bezLajsneG(o) ? 0 : D, T = r2(H - dL), cokla = coklaG(o), z0 = cokla;
    const yK = G.LES + Dub, yF = r2(yK + (klizni ? G.mehanizam : G.sarka + D));   // prednja ivica korpusa / ravan vrata (lajsne, maske)
    const L = o.oblik === "L", ugaoL = L && o.ugao === "L" && glob !== "klizna";
    const pr = Number(o.preklop) > 0 ? Number(o.preklop) / 10 : G.preklop;
    // klizna krila za raspon [ka, kb]: širina krila (ispuna) 500–700 mm, broj krila iz raspona i preklopa (preklop se podešava); ako nijedan broj ne odgovara – upozorenje
    const krilaZa = (ka, kb, kljucKrila) => {
        const span = r2(kb - ka), isp = n => r2((span + pr * (n - 1)) / n - G.kriloSir);
        let nk = Number((o.krila || {})[kljucKrila]) || 0;
        if (!nk) { nk = 2; while (isp(nk) > G.kriloIspunaMax && nk < 30) nk++; }
        const krilo = r2((span + pr * (nk - 1)) / nk), sirina = r2(krilo - G.kriloSir);
        const van = sirina > G.kriloIspunaMax || sirina < G.kriloIspunaMin;
        const upozorenje = van ? `Krilo ${Math.round(sirina * 10)} mm je van opsega ${G.kriloIspunaMin * 10}–${G.kriloIspunaMax * 10} mm` + (Number((o.krila || {})[kljucKrila]) ? " – promenite broj krila." : " – nijedan broj krila ne daje krilo u tom opsegu (promenite preklop ili raspon).") : null;
        return { kljucKrila, od: r2(ka), do: r2(kb), span, n: nk, krilo, sirina, preklop: pr, visina: r2(H - 2 * D - G.kriloVis), upozorenje };
    };
    const nova = !!o.krila46, maskaU = klizni ? 0 : maskaUglaG(o), nosac = nova && o.slepiZid === "B" ? "B" : "A";   // nosac: zid na kom je slepi korpus (izbor kao u kuhinji)
    const slepo = r2(yK + (klizni ? G.mehanizam : G.sarka + D) + (nova ? maskaU : 0));   // slepi deo korpusa u uglu (pokriva ga drugi zid); slepi front izlazi koliko i maska ugla, kao u kuhinji
    const pocetakB = klizni ? r2(yF + D) : r2(yF + maskaU);                   // zid B posle slepog ugla: maska (klizni) / razmak 50 mm (obični)
    const zidovi = (L ? [["A", "Levi zid", o.duzina, o.levo, "ugao"], ["B", "Čeoni zid", o.duzina2, "ugao", o.desno]] : [["A", "Zid", o.duzina, o.levo, o.desno]])
        .map(([kljuc, naziv, duz, poc, kraj]) => ({ kljuc, naziv, duzina: Math.max(60, Number(duz) || 0), poc, kraj }));
    for (const z of zidovi) {
        const krajDo = G.zazorZid + D, uUglu = z.poc === "ugao" || z.kraj === "ugao", nosi = uUglu && !ugaoL && z.kljuc === nosac, naPoc = nosi && z.poc === "ugao";
        z.a = z.poc === "ugao" ? (ugaoL ? G.lKrak : nosi ? 0 : pocetakB) : krajDo;
        z.b = z.kraj === "ugao" ? z.duzina - (ugaoL ? G.lKrak : nosi ? 0 : pocetakB) : z.duzina - krajDo;
        z.korpusi = []; z.nosi = nosi;
        const zad = (o.korpusi || {})[z.kljuc] || [], vrataK = k => k.vrata || glob;
        let a = z.a, b = z.b, n = Number((o.broj || {})[z.kljuc]) || 0, sirine, krila = [];
        if (nova && !klizni) {                                          // krilo 400–600 mm: cela dužina se deli po krilima, i vrata slepog ugla
            let S = r2(b - a - (nosi ? slepo : 0)); const spec = i => { const k = zad[i] || {}; return { fiks: Number(k.sirina) || 0, krila: [1, 2].includes(Number(k.krilaBr)) ? Number(k.krilaBr) : 0, bez: /^(klizna|bez)$/.test(vrataK(k)) }; };
            const fiksnih = n ? 0 : zad.reduce((m, k, i) => k && Number(k.sirina) ? i + 1 : m, 0), vidF = nosi ? Number(o.slepiVid) || 0 : 0;
            let r = S < (nosi ? 60 : 30) && !n ? { l: [], w: S } : podelaKrila(S - vidF, nosi && !vidF, n, spec, fiksnih), od = 0;
            if (nosi && r.w > KRILO[1]) { const T = r.l.reduce((q, x) => q + x.t, 0) + (vidF ? 0 : 1); od = r2(Math.min(5, (r.w - KRILO[1]) * T)); r = { ...r, w: r.w - od / T }; }   // slepi se odmakne od ugla do 50 mm da krila ne pređu 600
            n = r.l.length; krila = r.l.map(q => q.krila); sirine = r.l.map(q => r2(q.fiks || q.t * r.w));
            if (nosi) { const vid = r2(vidF || r.w), w = r2(slepo + vid); z.slepi = { x: naPoc ? od : r2(z.duzina - od - w), sirina: w, slepo, odUgla: od }; if (naPoc) a = r2(od + w); else b = z.slepi.x; }
            const visak = r2(b - a - sirine.reduce((q, x) => q + x, 0)), sl = r.l.map((q, i) => q.fiks ? -1 : i).filter(i => i >= 0); if (sl.length && Math.abs(visak) < 1) sirine[sl[sl.length - 1]] = r2(sirine[sl[sl.length - 1]] + visak);   // zaokruživanje: zbir je tačan
        } else {
            // slepi ugaoni korpus (deo iza susednog zida je slep)
            if (nosi) { const w = Number((o.slepiSirina || {})[z.kljuc]) || Math.round(slepo + 45); if (naPoc) a = r2(z.a + w); else b = z.b - w; z.slepi = { x: naPoc ? r2(z.a) : r2(b), sirina: r2(w), slepo }; }
            const run = Math.max(0, b - a);
            if (!n) { n = Math.max(1, Math.ceil(run / G.sirMax - 1e-9)); while (n > 1 && run / n < G.sirMin) n--; }
            if (run < 20) n = 0;                                          // zid prekratak za korpus (npr. ceo zauzet uglom)
            const fiks = Array.from({ length: n }, (_, i) => Number((zad[i] || {}).sirina) || 0), slob = fiks.filter(x => !x).length;
            const ostatak = run - fiks.reduce((q, x) => q + x, 0), w = slob ? ostatak / slob : 0; sirine = fiks.map(x => r2(x || w));
        }
        let x = a;
        for (let i = 0; i < n; i++) {
            const k = zad[i] || {}, sir = sirine[i], vr = vrataK(k);
            z.korpusi.push({ i, x: r2(x), sirina: sir, vrsta: k.vrsta || (i % 2 ? "police" : "sipka"), fioke: Number(k.fioke) || G.fioke, sipka: k.sipka !== false, ledja: k.ledja || null, ogledalo: k.ogledalo || null, vidljive: k.vrsta === "tv" || vr !== "obicna" ? 0 : Math.min(5, Math.max(0, Math.round(Number(k.vidljive) || 0))), vidVis: Number(k.vidVis) >= 10 ? Number(k.vidVis) : G.fiokaFront,
                tvDonja: Number(k.tvDonja) || G.tvDonja, tvOtvor: Number(k.tvOtvor) || G.tvOtvor, rucnaSirina: !!Number(k.sirina), pravacLica: k.pravacLica || null, pravacKorpusa: k.pravacKorpusa || null,
                komad: k.frontKomad, sarke: k.sarke || null, zajVrata: !!k.zajVrata, pregrada: typeof k.pregrada === "boolean" ? k.pregrada : null, vrata: vr, klizna: mesano && vr === "klizna", ...(vr === "bez" ? { otvoren: true } : {}), brPolica: k.brPolica == null || k.brPolica === "" ? null : Math.max(0, Math.min(POLICE_MAX, Math.round(Number(k.brPolica) || 0))), krilaBr: krila[i] || ([1, 2].includes(Number(k.krilaBr)) ? Number(k.krilaBr) : 0) });
            x += sir;
        }
        if (z.slepi) z.korpusi[naPoc ? "unshift" : "push"]({ i: n, x: z.slepi.x, sirina: z.slepi.sirina, vrsta: "police", slepi: true, slepo: z.slepi.slepo, slepiLevo: naPoc, vrata: "obicna", klizna: false });
        { const l = ((o.izMerenja || {}).kosine || {})[z.kljuc] || [], pr = [];   // prelom kosine: najbliža podela ide tačno na njega, da ravni korpusi ostanu ravni
            for (const q of l) { const m = (q.h2 - q.h1) / (q.x2 - q.x1), v = x => q.h1 + m * (x - q.x1) - D * Math.hypot(1, m); if (v(q.x1) < T) pr.push(q.x1); if (v(q.x2) < T) pr.push(q.x2); if (m) { const x = q.x1 + (T - v(q.x1)) / m; if (x > q.x1 && x < q.x2) pr.push(m < 0 ? Math.floor(x * 10) / 10 : Math.ceil(x * 10) / 10); } }
            const ks = z.korpusi, fiksan = k => k.slepi || k.rucnaSirina, sirOd = k => nova && !klizni && k.vrata === "obicna" ? KRILO[0] * brKrila(k) : G.sirMin, sirDo = k => nova && !klizni && k.vrata === "obicna" ? KRILO[1] * brKrila(k) : 2 * G.jednoKrilo, stalne = new Set();
            for (const b of pr.sort((p, q) => p - q)) { const kand = []; for (let i = 1; i < ks.length; i++) { const d = r2(b - ks[i].x), a = ks[i - 1]; if (stalne.has(i) || fiksan(a) || fiksan(ks[i])) continue; if (a.sirina + d >= sirOd(a) && ks[i].sirina - d >= sirOd(ks[i]) && a.sirina + d <= sirDo(a) && ks[i].sirina - d <= sirDo(ks[i])) kand.push([Math.abs(d), i, d]); }
                if (!kand.length) continue; const [, i, d] = kand.sort((p, q) => p[0] - q[0])[0]; ks[i - 1].sirina = r2(ks[i - 1].sirina + d); ks[i].x = r2(ks[i].x + d); ks[i].sirina = r2(ks[i].sirina - d); stalne.add(i); } }
        // crvene zone iz merenja (kao u kuhinji): podela korpusa se pomera, ukupno ostaje isto; ručno upisane širine i slepi ugao se ne diraju
        const zone = ((o.izMerenja || {}).zone || {})[z.kljuc] || [], smeta = q => q.d0 < Dub + G.LES && q.d1 > 0 && q.y1 < T && q.y2 > z0;
        if (zone.length && z.korpusi.length > 1) {
            const zab = spoji(zone.filter(q => q.st && smeta(q)).map(q => [q.x1, q.x2])); const udara = s => { let x = z.korpusi[0].x, b = 0; s.forEach((w, i) => { for (const [q, da] of [[x, i > 0], [x + w - D, i < s.length - 1]]) if (da && zab.some(([c, d]) => q < d - 1e-6 && q + D > c + 1e-6)) b++; x += w; }); return b; }, sada = z.korpusi.map(k => k.sirina);
            const dobra = s => s && s.every((w, i) => z.korpusi[i].slepi || z.korpusi[i].rucnaSirina || w >= 30) ? s : null, podela = naj => dobra(podeleVanZona(z.korpusi, () => zab, k => k.slepi || k.rucnaSirina ? [k.sirina, k.sirina] : nova && !klizni && k.vrata === "obicna" ? [Math.min(k.sirina, KRILO[0] * brKrila(k)), Math.max(k.sirina, KRILO[1] * brKrila(k))] : [Math.min(k.sirina, G.sirMin), Math.max(k.sirina, naj)]));   // uži od 300 mm se ne pravi: bolje upozorenje
            let sir = zab.length && udara(sada) ? podela(G.sirMax) : null; if (zab.length && udara(sir || sada)) { const s = podela(2 * G.jednoKrilo); if (s && udara(s) < udara(sir || sada)) sir = s; }   // do 800 mm; samo ako tako ne može, do 1000 mm (dva krila po 500)
            if (sir) { sir = [...sir]; const ost = r2(z.korpusi.reduce((s, k) => s + k.sirina, 0) - sir.reduce((s, v) => s + v, 0)), j = z.korpusi.findIndex(k => !k.slepi && !k.rucnaSirina); if (j >= 0) sir[j] = r2(sir[j] + ost); let x1 = z.korpusi[0].x; z.korpusi.forEach((k, i) => { k.x = r2(x1); k.sirina = sir[i]; x1 += sir[i]; }); }
        }
        for (const k of z.korpusi) {                                      // šta je iza korpusa: police i pregrade ga zaobilaze; korpus oko bojlera je iz jednog dela, bez leđa
            const l = zone.filter(q => q.po && smeta(q) && q.x1 < k.x + k.sirina - D && q.x2 > k.x + D); if (!l.length) continue;
            k.prepreke = l.map(q => ({ ime: `${q.ime} ${q.o}`, x1: q.x1 - k.x, x2: q.x2 - k.x, y1: q.y1, y2: q.y2, d1: q.d1 }));
            const b = l.find(q => q.tip === "bojler" && k.x + D <= q.x1 + 0.05 && k.x + k.sirina - D >= q.x2 - 0.05); if (b && !k.slepi) { k.bojler = b.o; k.vrsta = "police"; }
        }
        if (klizni) z.klizna = krilaZa(z.poc === "ugao" ? (nosi ? yF : pocetakB) : z.a, z.kraj === "ugao" ? (nosi ? z.duzina - yF : z.b) : z.b, z.kljuc);
        // mešano: uzastopni klizni korpusi čine jedan raspon kliznih vrata; uz obični korpus (ili ugao) ide deko lajsna 18 mm na kojoj krila staju
        if (mesano) {
            z.segmenti = [];
            const ks = z.korpusi.filter(k => !k.slepi);
            for (let i = 0; i < ks.length; i++) {
                if (!ks[i].klizna) continue;
                let j = i; while (j + 1 < ks.length && ks[j + 1].klizna) j++;
                const levaLajsna = i > 0 || z.poc === "ugao", desnaLajsna = j < ks.length - 1 || !!z.slepi || z.kraj === "ugao";
                const x0 = ks[i].x, x1 = r2(ks[j].x + ks[j].sirina);
                z.segmenti.push({ ...krilaZa(x0 + (levaLajsna ? D : 0), x1 - (desnaLajsna ? D : 0), `${z.kljuc}:${i}`), prvi: i, poslednji: j, x0, x1, levaLajsna, desnaLajsna });
                i = j;
            }
        }
    }
    const TG = T, nizVisina = k => { const T = k.T ?? TG, gor = o.gornji && (k.T == null || T - z0 - G.gornji >= 60);                                     // vertikalna podela korpusa: [{zOd, h, deo}]
        if (k.bojler) return [{ zOd: z0, h: r2(T - z0), deo: "ceo", fiksnaPolica: null }];
        if (k.vrsta === "tv") {
            const gornjiOd = z0 + k.tvDonja + k.tvOtvor;
            return [{ zOd: z0, h: k.tvDonja, deo: "donji" }, ...(T - gornjiOd >= 25 ? [{ zOd: gornjiOd, h: r2(T - gornjiOd), deo: "gornji" }] : [])];
        }
        if (k.otvoren) return [{ zOd: z0, h: r2(T - z0), deo: "ceo", fiksnaPolica: null }];   // otvorene police: jedan korpus, bez vrata
        if (k.vidljive && T - z0 - visinaVidljivih(k, o) - (gor ? G.gornji : 0) < 40) k.vidljive = 0, k.vidNeStaje = true;   // iznad fioka mora ostati korpus sa vratima od bar 400 mm
        if (k.vidljive) { const h = visinaVidljivih(k, o), zv = r2(z0 + h), dole = { zOd: z0, h, deo: "vidljive" }, pola = r2((T - zv) / 2);
            if (k.vrsta === "dveSipke") return pola >= 80 && !o.jednaVrata ? [dole, { zOd: zv, h: pola, deo: "donji" }, { zOd: r2(zv + pola), h: r2(T - zv - pola), deo: "gornji" }] : [dole, { zOd: zv, h: r2(T - zv), deo: "ceo", fiksnaPolica: null }];          // 🗄 vidljive fioke: poseban donji korpus, korpus sa vratima stoji na njemu
            return gor && !o.jednaVrata ? [dole, { zOd: zv, h: r2(T - zv - G.gornji), deo: "donji" }, { zOd: r2(T - G.gornji), h: G.gornji, deo: "gornji" }] : [dole, { zOd: zv, h: r2(T - zv), deo: "ceo", fiksnaPolica: gor ? r2(T - G.gornji) : null }]; }
        if (k.vrsta === "dveSipke" && !o.jednaVrata && T - z0 >= 160) { const hD = r2((T - z0) / 2); return [{ zOd: z0, h: hD, deo: "donji" }, { zOd: r2(z0 + hD), h: r2(T - z0 - hD), deo: "gornji" }]; }   // dve šipke: donji i gornji korpus, svaki sa svojom
        if (gor && !o.jednaVrata) return [{ zOd: z0, h: r2(T - z0 - G.gornji), deo: "donji" }, { zOd: r2(T - G.gornji), h: G.gornji, deo: "gornji" }];
        return [{ zOd: z0, h: r2(T - z0), deo: "ceo", fiksnaPolica: gor ? r2(T - G.gornji) : null }];
    };
    const porukeV = []; if (!klizni) for (const z of zidovi) { for (const k of z.korpusi) spustiKorpus(k, ((o.korpusi || {})[z.kljuc] || [])[k.i] || {}, H, z0, porukeV, `${zidovi.length > 1 ? z.naziv + ", k" : "K"}orpus ${k.i + 1}`, o); if (ugaoL && (z.korpusi[0] || {}).T != null) z.deloviL = nizVisina({ vrsta: "police" }); }
    for (const z of zidovi) for (const k of z.korpusi) { k.delovi = nizVisina(k); k.visK = r2((k.T ?? T) + dL); }
    // dubina po korpusu (28.12.): prednja strana ostaje u ravni sa ostalima, korpus se krati pozadi – upisana dubina (k.dubina) ili stub iza njega (o.stubKrati; k.stub: "krati" / "useci")
    const stubovi = izbocine(o.prostor, kl => (zidovi.find(z => z.kljuc === kl) || {}).duzina).filter(p => p.vrsta === "stub");
    for (const z of zidovi) for (const k of z.korpusi) {
        const kk = k.slepi ? {} : ((o.korpusi || {})[z.kljuc] || [])[k.i] || {}, puna = k.klizna ? Dub - G.kliznoPlice : k.otvoren && !klizni ? r2(yF - G.LES) : Dub, moze = s => r2(puna - s) >= DUBINA_MIN - 0.01; let s = Number(kk.dubina) > 0 && kk.dubina < Dub ? r2(Dub - kk.dubina) : 0;
        if (!moze(s)) s = r2(Math.max(0, puna - DUBINA_MIN));
        const st = stubovi.filter(p => p.zid === z.kljuc && p.x < k.x + k.sirina - 0.01 && p.x + p.sirina > k.x + 0.01); k.naStubu = st.length > 0;
        if (st.length && (kk.stub ? kk.stub === "krati" : o.stubKrati)) { const t = r2(Math.max(...st.map(p => p.dubina)) + RAZMAK_STUBA); if (moze(t)) { s = Math.max(s, t); k.kratiStub = true; } else k.stubPlitko = true; }
        k.pozadi = s; k.dubK = r2(Dub - s);
    }
    return { tip: "garderober", opcije: o, klizni, mesano, H, T, Dub, yK, yF, cokla, maskaU, nosac: L && !ugaoL ? nosac : null, zidovi, ugaoL, L, ...(porukeV.length ? { porukeKosine: porukeV } : {}) };
}
// broj krila na šarkama: izbor korisnika ili po širini (stariji garderober: do 500 mm jedno; novo pravilo: do 600 mm jedno)
export const brKrila = k => k.krilaBr || (k.sirina > G.jednoKrilo ? 2 : 1);
export const sirinaVrata = k => r2((k.slepi ? k.sirina - k.slepo : k.sirina) / (k.slepi ? brKrila({ sirina: Math.min(G.jednoKrilo, k.sirina - k.slepo) }) : brKrila(k)));
// dva korpusa jedan iznad drugog mogu imati zajednička vrata (korisnik 28.12.): korpusi ostaju dva, a krilo ide preko oba; duže od table ne može
// pregrada (korisnik 29.12.): vertikala na sredini donjeg dela, gornji deo je nema; bez izbora po starom pravilu (police šire od 600 mm)
export const imaPregradu = k => k.pregrada ?? (/^(police|tv)$/.test(k.vrsta) && k.sirina > G.srednjaVertikala);
export const mozePregrada = k => !k.slepi && !k.bojler && k.vrsta !== "tv" && k.sirina >= 40;
export const mozeZajedno = k => { const l = (k.delovi || []).filter(s => s.deo === "donji" || s.deo === "gornji"); return k.vrata === "obicna" && k.vrsta !== "tv" && !k.slepi && !k.kos && l.length === 2 && l[0].h + l[1].h <= 279; };
export function porukeVrata(plan) {                                        // krila van 400–600 mm (samo garderober po novom pravilu)
    if (!plan.opcije.krila46 || plan.klizni) return [];
    return plan.zidovi.flatMap(z => z.korpusi.filter(k => k.vrata === "obicna").map(k => [k, sirinaVrata(k)]).filter(([, w]) => w < KRILO[0] - 0.05 || w > KRILO[1] + 0.05).map(([k, w]) => `${plan.zidovi.length > 1 ? z.naziv + ", " : ""}${k.slepi ? "ugaoni korpus" : `korpus ${k.i + 1}`}: krilo je ${Math.round(w * 10)} mm, a treba ${KRILO[0] * 10}–${KRILO[1] * 10} mm. ${w > KRILO[1] ? "Dodajte korpus ili drugo krilo." : "Smanjite broj korpusa ili stavite jedno krilo."}`));
}
// svi rasponi kliznih vrata jednog zida (ceo zid kad je garderober klizni, ili delovi kad su vrata mešana)
export const kliznaZida = z => z.segmenti || (z.klizna ? [z.klizna] : []);

// donja podnica na dekorativnim nogicama: visina je u nazivu, pa je okov i u SketchUp-u prepozna (isto kao cipelar)
const naNogice = (L, h) => { for (const d of L) if (d.naziv === "podnica" && Math.abs(d.box[4] - h) < 0.05) d.naziv = `podnica, nogice ${Math.round(h * 10)} mm`; };
// ---------- Ploče jednog korpusa (koordinate u okviru korpusa, x od 0 do W) ----------
function korpusPloce(W, Dub, zOd, h, opc = {}) {
    const D = G.D, L = [], y0 = G.LES, yF = y0 + Dub, top = zOd + h;
    const dodaj = (naziv, mat, b, kant, fioka) => L.push({ naziv, mat, box: b.map(r2), kant: kant && kant.__strane ? kantStrane(b.map(r2), naziv, kant.__strane, KANTOVI.pvc) : (kant || {}), ...(fioka ? { fioka: String(fioka) } : {}) });
    const xa = opc.bezLeve ? 0 : D, xb = opc.bezDesne ? W : W - D;
    const sa = KONSTR.korpus === "saStrane", pa = sa ? xa : 0, pb = sa ? xb : W, kp = sa ? vidne("+y") : vidne("+y", "-x", "+x");   // bočne na podnici ili sa strane (Podešavanja izrade)
    dodaj("podnica", "korpus", [pa, pb, y0, yF, zOd, zOd + D], kp);
    dodaj("plafon", "korpus", [pa, pb, y0, yF, top - D, top], kp);
    if (!opc.bezLeve) dodaj("bočna", "korpus", [0, D, y0, yF, sa ? zOd : zOd + D, sa ? top : top - D], vidne("+y"));
    if (!opc.bezDesne) dodaj("bočna", "korpus", [W - D, W, y0, yF, sa ? zOd : zOd + D, sa ? top : top - D], vidne("+y"));
    const lm = KONSTR.lesonitManji;
    const LV = opc.ledja || "lesonit", yP = y0 + (/^(puna|rasponke)$/.test(LV) ? D : 0);   // police idu ispred punih leđa i rasponki
    if (!opc.bojler && LV === "puna") dodaj("leđa pune (18 mm)", "korpus", [xa, xb, y0, y0 + D, zOd + D, top - D], {});
    if (!opc.bojler && LV === "rasponke") for (const v of mestaRasponki(h - 2 * D)) dodaj("rasponka na leđima", "korpus", [xa, xb, y0, y0 + D, zOd + D + v, zOd + D + v + RASPONKA_LEDJA], vidne("+z", "-z"));
    if (!opc.bojler && LV === "trake") { const t = trakeLesonita(h); for (const v of t.dna) dodaj("leđa – traka lesonita", "hdf", [lm, W - lm, 0, G.LES, zOd + v, zOd + v + t.b], {}); }
    if (!opc.bojler && LV === "lesonit") dodaj("leđa", "hdf", [lm, W - lm, 0, G.LES, zOd + lm, top - lm], {});
    const unutraA = zOd + D, unutraB = top - D;
    const vrsta = opc.vrsta || "police", info = { sipke: [], fioke: [], police: 0, smeta: [] }, pre = opc.prepreke || [];
    // polica zadržava dubinu i ide na najbliže slobodno mesto (pri istom na gore), 80 mm od dna, vrha i druge police; oko bojlera polica koja nema gde se izostavlja
    const mestoPolice = (xL, xR, zA, zB, z, zauzeto = []) => { const l = pre.filter(q => q.x1 < xR && q.x2 > xL && q.y1 < zB && q.y2 > zA); if (!l.length) return z;
        const m = najblize([...l.map(q => [q.y1, q.y2]), ...zauzeto.map(v => [v - 8, v + D + 8])], z, D, zA + 8, zB - 8); if (m == null && !opc.bojler) info.smeta.push(`za policu nema slobodnog mesta, smeta ${l[0].ime}`); return m == null ? (opc.bojler ? null : z) : m; };
    const BP = opc.brPolica, police = (xL, xR, zA, zB, naziv = "polica", broj = null) => { const mesta = []; policeIzmedju(zA, zB, broj).forEach(v => { const z = mestoPolice(xL, xR, zA, zB, v, mesta); if (z == null) return; mesta.push(z); dodaj(naziv, "korpus", [xL + 0.05, xR - 0.05, yP, yF - G.policaUvucena, z, z + D], vidne("+y")); }); };
    let zGore = opc.kosMin ? zOd + opc.kosMin - D * opc.kosN : unutraB;               // kosi korpus: police samo ispod niže strane
    if (opc.fiksnaPolica) { dodaj("polica (fiksna)", "korpus", [xa, xb, yP, yF - G.policaUvucena, opc.fiksnaPolica - D, opc.fiksnaPolica], vidne("+y")); police(xa, xb, opc.fiksnaPolica, unutraB); zGore = opc.fiksnaPolica - D; }
    // sa pregradom su dva polja, levo i desno, i oba dobijaju isto (šipku i police)
    const saPregradom = !opc.gornji && !opc.bojler && (opc.pregrada ?? (/^(police|tv)$/.test(vrsta) && W > G.srednjaVertikala)); let polja = [[xa, xb]];
    const pregradi = zA => { if (!saPregradom) return; let xm = W / 2; { const l = pre.filter(q => q.y1 < zGore && q.y2 > zA), m = l.length ? najblize(l.map(q => [q.x1, q.x2]), xm - D / 2, D, xa + 15, xb - 15) : xm - D / 2; if (m == null) info.smeta.push(`srednja vertikala udara u ${l[0].ime}`); else xm = m + D / 2; }
        dodaj("srednja vertikala", "korpus", [xm - D / 2, xm + D / 2, yP, yF, zA, opc.kosMin ? unutraB : zGore], vidne("+y")); polja = [[xa, xm - D / 2], [xm + D / 2, xb]]; };
    const sipka = z => { for (const [a, b] of polja) info.sipke.push({ duzina: r2(b - a), z: r2(z), ...(saPregradom ? { x: r2(a) } : {}) }); };
    if (opc.gornji && opc.sipkaGore) info.sipke.push({ duzina: r2(xb - xa), z: r2(zGore - G.sipkaIspod) });   // dve šipke: gornji korpus ima svoju
    else if (opc.gornji) police(xa, xb, unutraA, zGore);
    else if (vrsta === "dveSipke") {
        pregradi(unutraA); sipka(zGore - G.sipkaIspod);
        if (opc.dveUJednom && zGore - unutraA >= 156) { const zP = r2(unutraA + (zGore - unutraA) / 2); for (const [a, b] of polja) dodaj("polica (između šipki)", "korpus", [a, b, yP, yF - G.policaUvucena, zP - D / 2, zP + D / 2], vidne("+y")); sipka(zP - D / 2 - G.sipkaIspod); }
    } else if (vrsta === "police" || vrsta === "tv") {
        pregradi(unutraA); for (const [a, b] of polja) police(a, b, unutraA, zGore, "polica", BP);
    } else {
        let zDno = unutraA;
        if (/fioke/.test(vrsta)) {                                    // fiokar: poseban korpus (ubacuje se naknadno), 100 mm uži od svetle širine korpusa (po 50 mm sa strane za šarke vrata)
            const n = Math.max(1, Math.min(6, opc.fioke || G.fioke)), fa = xa + G.fiokarUzi / 2, fb = xb - G.fiokarUzi / 2, Df = Dub - 2;
            const Hf = n * (G.fiokaFront + G.fiokaRazmak) + 2 * D, yf = y0 + Df;
            const fpa = sa ? fa + D : fa, fpb = sa ? fb - D : fb, kpf = sa ? vidne("+y") : vidne("+y", "-x", "+x");
            dodaj("podnica fiokara", "korpus", [fpa, fpb, yP, yf, zDno, zDno + D], kpf);
            dodaj("plafon fiokara", "korpus", [fpa, fpb, yP, yf, zDno + Hf - D, zDno + Hf], kpf);
            dodaj("bočna fiokara", "korpus", [fa, fa + D, yP, yf, sa ? zDno : zDno + D, sa ? zDno + Hf : zDno + Hf - D], vidne("+y"));
            dodaj("bočna fiokara", "korpus", [fb - D, fb, yP, yf, sa ? zDno : zDno + D, sa ? zDno + Hf : zDno + Hf - D], vidne("+y"));
            const wi = fb - fa - 2 * D, sirK = wi - 2.6, kl = [50, 45, 40, 35, 30, 25].find(m => m <= Math.min(Df - D - 1 - (yP - y0), (opc.klizacMax ?? 999) / 10 - 2)) || 25;   // najduži klizač, iza ostaje bar 10 mm
            for (let i = 0; i < n; i++) {
                const zf = zDno + D + G.fiokaZazor + i * (G.fiokaFront + G.fiokaRazmak), br = n - i;   // fioke se broje odozgo; front 2 mm iznad dna fiokara, 30 mm između frontova
                dodaj("front fioke", "front", [fa + D + G.fiokaZazor, fb - D - G.fiokaZazor, yf - D, yf, zf, zf + G.fiokaFront], svi4(KANTOVI.abs), br);   // front u fiokaru, u ravni sa njegovom prednjom ivicom, 2 mm zazor sa strane
                const yb = yf - D, vis = visinaStraniceFioke(G.fiokaFront), zk = zf + G.LES + 0.5, xk = fa + D + 1.3, xc = xk + sirK / 2, yc = yb - kl / 2;
                const kf = kutijaFioke(br, sirK, kl, vis), [, aPZ] = kf.delovi[0], [, aB] = kf.delovi[1], [nDna, aD, bD] = kf.dno;   // sklapanje i dno: Podešavanja izrade
                dodaj(`fioka ${br} – prednja/zadnja`, "korpus", [xc - aPZ / 2, xc + aPZ / 2, yb - D, yb, zk, zk + vis], vidne("+z"), br);
                dodaj(`fioka ${br} – prednja/zadnja`, "korpus", [xc - aPZ / 2, xc + aPZ / 2, yb - kl, yb - kl + D, zk, zk + vis], vidne("+z"), br);
                dodaj(`fioka ${br} – bočna`, "korpus", [xk, xk + D, yc - aB / 2, yc + aB / 2, zk, zk + vis], vidne("+z"), br);
                dodaj(`fioka ${br} – bočna`, "korpus", [xk + sirK - D, xk + sirK, yc - aB / 2, yc + aB / 2, zk, zk + vis], vidne("+z"), br);
                const zd = KONSTR.dnoFioke === "utor" ? zk + KONSTR.utorOd : zk - G.LES;
                dodaj(nDna, "hdf", [xc - aD / 2, xc + aD / 2, yc - bD / 2, yc + bD / 2, zd, zd + G.LES], {}, br);
                info.fioke.push({ klizac: kl * 10 });
            }
            // ploča iznad fiokara (komponenta): između bočnih, spreda u ravni sa bočnim, puna dubina bočne; kant samo napred
            { const q = pre.find(q => q.d1 > y0 + Df - D - kl && q.y1 < zDno + Hf && q.y2 > zDno && q.x1 < fb && q.x2 > fa); if (q) info.smeta.push(`fioka udara u ${q.ime}`); }
            dodaj("ploča iznad fiokara", "korpus", [xa, xb, yP, yF, zDno + Hf, zDno + Hf + D], vidne("+y"));
            zDno = zDno + Hf + D;
        }
        pregradi(zDno);
        const saSipkom = vrsta === "sipka" || (vrsta === "sipka-fioke" && opc.sipka !== false);
        if (saSipkom) {
            const zSip = zGore - G.sipkaIspod, zPol = zGore - G.sipkaProstor - D - zDno > 20 ? mestoPolice(xa, xb, zDno, zGore, zGore - G.sipkaProstor - D) + D : zGore - G.sipkaProstor;          // polica ispod prostora za vešanje
            sipka(zSip);
            if (zPol - D - zDno > 20 && BP !== 0) for (const [a, b] of polja) { dodaj("polica (ispod šipke)", "korpus", [a, b, yP, yF - G.policaUvucena, zPol - D, zPol], vidne("+y")); police(a, b, zDno, zPol - D, "polica", BP == null ? null : BP - 1); }
        } else for (const [a, b] of polja) police(a, b, zDno, zGore, "polica", BP);
    }
    info.police = L.filter(d => /^polica$/.test(d.naziv)).length;
    return { delovi: L, info };
}

// ogledalo stoji na tačno izabranim vratima (29.12.): og.vrata = ["d0", "g1"] – donja / gornja, 0 levo, 1 desno. Stariji projekti: krilo i gore
// promena broja krila ili zajednička vrata ne brišu ogledalo: ide na krilo koje je ostalo
export function imaOgledalo(og, krilo, nk = 2, zajedno = false) {
    if (!og) return false; const gore = krilo[0] === "g", i = Number(krilo[1]);
    if (og.vrata) return og.vrata.some(q => (zajedno || q[0] === krilo[0]) && (nk < 2 || Number(q[1]) === i));
    return (!gore || !!og.gore) && (og.krilo == null || nk < 2 || og.krilo === i);
}
export const imeKrila = (krilo, sva) => [new Set(sva.map(q => q[0])).size > 1 ? (krilo[0] === "g" ? "gornja" : "donja") : "", sva.filter(q => q[0] === krilo[0]).length > 1 ? (krilo[1] === "0" ? "leva" : "desna") : ""].filter(Boolean).join(" ");
// sva ogledala garderobera sa mestom i merama (za štampu)
export const ogledalaModela = model => model.elementi.flatMap(e => e.delovi.filter(d => d.mat === "ogledalo").map(d => { const sva = [...new Set(e.delovi.filter(q => q.naziv === "vrata" && q.krilo).map(q => q.krilo))]; return { e, d, vrata: d.krilo ? imeKrila(d.krilo, sva) : "klizno krilo", s: d.box[1] - d.box[0], v: d.box[5] - d.box[4], deb: d.box[3] - d.box[2] }; }));

// ---------- Model po pločama (isti oblik kao model kuhinje: SketchUp, OpenCutList, krojna lista) ----------
export function modelGarderobera(plan, mat = {}, ceneKanta = {}) {
    const { klizni, H, T, Dub, yK, yF, cokla } = plan, D = G.D, elementi = [], o = plan.opcije;
    const izb = izbocine(o.prostor, kl => (plan.zidovi.find(z => z.kljuc === kl) || {}).duzina), naZ = z => izb.filter(p => p.zid === z.kljuc);   // stub i zubić u zidu: pozadi se useca (25.12.)
    // ogledalo na vratima (traženo 25.12.): manje od vrata za odmak sa svake strane (standard 2 mm), 4 mm debelo; ne kroji se
    const ogledaloNa = (d, off = 0.2) => { const b = d.box, o = Math.max(0, Number(off ?? 0.2)); return { naziv: "ogledalo", mat: "ogledalo", bezKroja: true, kant: {}, box: [b[0] + o, b[1] - o, b[3], b[3] + 0.4, b[4] + o, b[5] - o].map(r2) }; };
    const vrataKorpusa = (k, s0, L) => {                               // obična vrata: 2 mm u krug, ispred korpusa (zazor šarke 2 mm)
        const zaj = k.zajVrata && mozeZajedno(k) && /^(donji|gornji)$/.test(s0.deo); if (zaj && s0.deo === "gornji") return;   // krilo je već nacrtano uz donji korpus
        const s = zaj ? { ...s0, h: r2(s0.h + k.delovi.find(q => q.deo === "gornji").h) } : s0, W = k.sirina, vis = s.h - 2 * G.zazorVrata, y = [yK + G.sarka, yK + G.sarka + D];
        if (k.slepi) {                                                // slepi ugao: fiksni front preko slepog dela, vrata na vidljivom
            const vid = W - k.slepo, nk = vid > (o.krila46 ? KRILO[1] + 0.05 : G.jednoKrilo) ? 2 : 1, wv = vid / nk - 2 * G.zazorVrata, xv = k.slepiLevo ? k.slepo : 0;
            L.push({ naziv: "slepi front (fiksni)", mat: "front", box: [k.slepiLevo ? 0 : vid, k.slepiLevo ? k.slepo : W, ...y, s.zOd + G.zazorVrata, s.zOd + G.zazorVrata + vis].map(r2), kant: svi4(KANTOVI.abs) });
            for (let i = 0; i < nk; i++) L.push({ naziv: "vrata", mat: "front", box: [xv + i * vid / nk + G.zazorVrata, xv + i * vid / nk + G.zazorVrata + wv, ...y, s.zOd + G.zazorVrata, s.zOd + G.zazorVrata + vis].map(r2), kant: svi4(KANTOVI.abs) });
            return;
        }
        const nk = brKrila(k), wv = W / nk - 2 * G.zazorVrata;
        const nivo = s.deo === "gornji" ? "g" : "d";
        for (let i = 0; i < nk; i++) L.push({ naziv: "vrata", krilo: nivo + i, mat: "front", box: [i * W / nk + G.zazorVrata, i * W / nk + G.zazorVrata + wv, ...y, s.zOd + G.zazorVrata, s.zOd + G.zazorVrata + vis].map(r2), kant: svi4(KANTOVI.abs) });
        if (k.ogledalo && !k.kos) for (const v of L.filter(d => d.krilo && d.krilo[0] === nivo)) if (imaOgledalo(k.ogledalo, v.krilo, nk, zaj)) L.push({ ...ogledaloNa(v, k.ogledalo.off), krilo: v.krilo });
    };
    for (const z of plan.zidovi) {
        for (const k of z.korpusi) {
            const L = [], info = { sipke: [], fioke: [], police: 0 };
            const DubK = k.klizna ? Dub - G.kliznoPlice : k.otvoren && !klizni ? r2(yF - G.LES) : Dub;              // mešano: klizni korpus plići (mesto za šine ispred njega)
            const poz = k.pozadi || 0, korpus = (zOd, h, opc) => { const p = korpusPloce(k.sirina, r2(DubK - poz - (opc.hod || 0)), zOd, h, poz && opc.prepreke ? { ...opc, prepreke: opc.prepreke.filter(q => q.d1 > poz).map(q => ({ ...q, d1: q.d1 - poz })) } : opc); if (poz) for (const d of p.delovi) { d.box[2] = r2(d.box[2] + poz); d.box[3] = r2(d.box[3] + poz); } return p; };   // poz: koliko je korpus kraći pozadi
            const Pz = naZ(z).filter(p => !(p.vrsta === "stub" && poz >= p.dubina + RAZMAK_STUBA - 0.01)), klMax = klizacIspred(Pz, k.x, k.sirina, G.LES + DubK), usek = (l, s) => { const t = useciElement(l, Pz, k.x, k.sirina, { naziv: "Korpus" }); if (t.length) (info.smeta = info.smeta || []).push(...t.map(q => [s, q.replace(/^Korpus: |\.$/g, "")])); return l; };
            const tesno = klMax != null && klMax < 290 && /fioke/.test(k.vrsta), vrstaK = tesno ? { "sipka-fioke": "sipka", "fioke-police": "police" }[k.vrsta] || k.vrsta : k.vrsta;   // ispred dubokog stuba fioke ne mogu: ostaju police
            if (tesno) (info.smeta = info.smeta || []).push([k.delovi[0], "ispred stuba nema mesta za fioke (klizač bi bio kraći od 250 mm) – umesto fioka su police"]);
            if (klMax != null && klMax < 250 && k.vidljive) (info.smeta = info.smeta || []).push([k.delovi[0], "ispred stuba nema mesta za vidljive fioke (klizač bi bio kraći od 250 mm) – isključite ih ili pomerite podelu"]);
            for (const s of k.delovi) {
                if (s.deo === "vidljive") {
                    const hod = imaHod(o) ? r2(HOD_PUSH - G.sarka) : 0;   // vidljive fioke na push: njihov korpus je 5 mm plići (front 7 mm ispred njega), a frontovi ostaju u ravni sa vratima
                    const p = usek(korpus(s.zOd, s.h, { gornji: true, ledja: k.ledja, hod }).delovi.filter(d => !/^polica/.test(d.naziv)), s), kl = Math.min(klizacZa(DubK - poz - hod - (/^(puna|rasponke)$/.test(k.ledja || "") ? D : 0)), klMax == null ? 99 : Math.max(25, Math.floor(klMax / 50) * 5)), W = k.sirina, vf = k.vidVis, br0 = /fioke/.test(k.vrsta) ? k.fioke : 0; L.push(...p);
                    const n = k.vidljive, hv = hvatFioka(o), gola = !!hv.hvat, M = mereGole(hv), top = r2(s.zOd + s.h), rz = razmaciVidljivih(n, o), useci = useciStranice(hv, Array(n).fill(vf), 2 * G.zazorVrata);
                    if (gola) for (const d of p) { if (/^bočna/.test(d.naziv)) d.useci = useci.map(u => ({ z0: r2(top - u.do), z1: r2(Math.min(d.box[5], top - u.od)), dub: M.dub, ...(u.fioka ? { fioka: u.fioka } : {}) })); else if (d.naziv === "plafon") d.box[3] = r2(d.box[3] - M.dub); }   // plafon je kraći za lajsnu
                    const put = (naziv, mat, b, strane, fioka) => { const box = b.map(r2); L.push({ naziv, mat, box, kant: strane ? kantStrane(box, naziv, strane, KANTOVI.pvc) : {}, fioka: String(fioka) }); };
                    for (let i = 0; i < k.vidljive; i++) { const br = br0 + n - i, odozgo = n - 1 - i, zf = r2(top - rz.slice(0, odozgo + 1).reduce((a, b) => a + b, 0) - (odozgo + 1) * vf), ku = kutijaGole(hv, odozgo, n, 2 * G.zazorVrata);
                        L.push({ naziv: "front fioke (vidljiva)", mat: "front", box: [G.zazorVrata, W - G.zazorVrata, yK + G.sarka, yK + G.sarka + D, zf, zf + vf].map(r2), kant: svi4(KANTOVI.abs), fioka: String(br) });
                        kutijaUOtvoru(put, br, D, W - D, yK, i ? zf + (gola ? 2 + ku.digni : 2.5) : s.zOd + D + 1 + G.LES, visinaStraniceFioke(vf) - ku.manje, kl); info.fioke.push({ klizac: kl * 10, vidljiva: true }); }
                    if (gola) {
                        const { golaProfil, golaLajsna, geroLajsna, geruj } = lajsneSistema("front", hv.hvat.alu === "crna" ? "aluCrna" : "alu");
                        if (hv.hvat.gero) L.filter(d => /\(vidljiva\)/.test(d.naziv)).forEach(d => geruj(d, "gore"));
                        for (const u of useci) L.push(...hv.hvat.gero ? geroLajsna(u.fioka ? GERO_FIOKE : GERO_TOP, 0, W, yK, top - u.od, !!u.fioka) : hv.hvat.alu ? golaProfil(u.fioka ? "U" : "L", 0, W, yK, top - u.od) : golaLajsna(u.fioka ? LAJSNA_FIOKE : LAJSNA_TOP, 0, W, yK, top - u.od));
                    }
                    if (k.prepreke && k.prepreke.some(q => q.y1 < s.zOd + s.h && q.y2 > s.zOd && q.d1 > yK - kl)) (info.smeta = info.smeta || []).push([s, "fioka udara u ono što je na zidu"]);
                    continue;
                }
                const p = korpus(s.zOd, s.h, { vrsta: s.deo === "gornji" ? null : vrstaK, gornji: s.deo === "gornji", fiksnaPolica: k.vrsta === "dveSipke" ? null : s.fiksnaPolica, fioke: k.fioke, sipka: k.sipka, brPolica: k.brPolica, pregrada: k.pregrada, ledja: k.ledja, sipkaGore: k.vrsta === "dveSipke", dveUJednom: k.vrsta === "dveSipke" && !k.delovi.some(q => q.deo === "gornji"), ...(klMax == null ? {} : { klizacMax: klMax }), ...(k.kos ? { kosMin: k.kosMin, kosN: Math.hypot(1, (k.kos.d - k.kos.l) / k.sirina) } : {}), bojler: k.bojler, prepreke: k.prepreke && k.prepreke.filter(q => q.y1 < s.zOd + s.h && q.y2 > s.zOd) });
                if (p.info.smeta.length) (info.smeta = info.smeta || []).push(...p.info.smeta.map(t => [s, t]));
                L.push(...usek(p.delovi, s)); info.sipke.push(...p.info.sipke); info.fioke.push(...p.info.fioke); info.police += p.info.police;
                if (!klizni && !k.klizna && !k.otvoren) vrataKorpusa(k, s, L);
            }
            if (k.kos) zakosi(L, k, k.delovi[0].zOd);
            if (k.vrsta === "tv" && k.delovi.length) {                    // TV niša: deko maske u krug i leđa, dezen frontova, do ravni vrata
                const zA = k.delovi[0].zOd + k.delovi[0].h, zB = k.delovi[1] ? k.delovi[1].zOd : k.T ?? T, W = k.sirina, yM = k.klizna ? yK - G.kliznoPlice : klizni ? yK : yF;
                const N = []; N.push({ naziv: "deko maska niše (dno)", mat: "front", box: [0, W, poz, yM, zA, zA + D].map(r2), kant: { d1: KANTOVI.abs } },
                    { naziv: "deko maska niše (vrh)", mat: "front", box: [0, W, poz, yM, zB - D, zB].map(r2), kant: { d1: KANTOVI.abs } },
                    { naziv: "deko maska niše (bočna)", mat: "front", box: [0, D, poz, yM, zA + D, zB - D].map(r2), kant: { d1: KANTOVI.abs } },
                    { naziv: "deko maska niše (bočna)", mat: "front", box: [W - D, W, poz, yM, zA + D, zB - D].map(r2), kant: { d1: KANTOVI.abs } },
                    { naziv: "deko maska niše (leđa)", mat: "front", box: [D, W - D, poz, poz + D, zA + D, zB - D].map(r2), kant: {} }); L.push(...usek(N, k.delovi[0]));
            }
            if (bezCokleG(o)) naNogice(L, cokla);
            L.forEach(d => { const pr = /^(gola|gero) /.test(d.naziv) ? null : d.mat === "front" ? k.pravacLica : d.mat === "korpus" && !d.fioka ? k.pravacKorpusa : null; if (pr) d.pravac = pr; });   // pravac dezena izabran klikom na korpus
            const naziv = k.slepi ? `Garderober – slepi ugaoni ${Math.round(k.sirina * 10)}` : `Garderober – ${(k.bojler ? "oko bojlera" : (VRSTE_KORPUSA.find(([v]) => v === k.vrsta) || [, "korpus"])[1].toLowerCase())} ${Math.round(k.sirina * 10)}`;
            elementi.push({ naziv: naziv + (k.vidljive ? " + vidljive fioke" : "") + (k.klizna ? " (klizna vrata)" : k.otvoren ? " (otvoren)" : "") + (k.kos ? " (kosi)" : ""), zid: z.kljuc, x: k.x, sirina: k.sirina, delovi: L, kljuc: `${z.kljuc}:g:${k.i}`, ...(k.komad == null ? {} : { komad: k.komad }), ...(k.sarke && brKrila(k) === 1 ? { sarke: k.sarke } : {}), info, vrsta: k.vrsta, nogice: k.sirina > 60 ? 6 : 4, visece: k.vrsta === "tv" && k.delovi.length > 1 });
        }
        // L ugaoni korpus: krak na zidu A do zida B, krak na zidu B (od dubine korpusa do 1000 mm); vrata pod 90°
        if (plan.ugaoL) {
            const jeA = z.poc !== "ugao", L = [], W = G.lKrak, x0 = jeA ? z.duzina - W : 0, info = { sipke: [], fioke: [], police: 0 };
            if (naZ(z).some(p => p.x < x0 + W && p.x + p.sirina > x0)) info.smeta = [[{ deo: "ceo" }, "stub je iza L ugaonog korpusa – izaberite slepi korpus ili usecite ručno"]];
            for (const s of (z.deloviL && { delovi: z.deloviL } || z.korpusi[0] || { delovi: [{ zOd: cokla, h: T - cokla, deo: "ceo" }] }).delovi) {
                const p = jeA ? korpusPloce(W, Dub, s.zOd, s.h, { vrsta: "police", gornji: s.deo === "gornji" })
                    : korpusPloce(W - yK, Dub, s.zOd, s.h, { vrsta: "police", gornji: s.deo === "gornji", bezLeve: true });
                if (!jeA) p.delovi.forEach(d => { d.box[0] = r2(d.box[0] + yK); d.box[1] = r2(d.box[1] + yK); });
                L.push(...p.delovi); info.police += p.info.police;
                const vis = s.h - 2 * G.zazorVrata, xa = jeA ? 0 : yF, xb = jeA ? W - yF : W;
                L.push({ naziv: "vrata (L ugao)", mat: "front", box: [xa + G.zazorVrata, xb - G.zazorVrata, yK + G.sarka, yK + G.sarka + D, s.zOd + G.zazorVrata, s.zOd + G.zazorVrata + vis].map(r2), kant: svi4(KANTOVI.abs) });
            }
            if (bezCokleG(o)) naNogice(L, cokla);
            info.sipke.push({ duzina: r2(W - yK), z: T - D - G.sipkaIspod });
            elementi.push({ naziv: `Garderober – L ugaoni (krak ${z.kljuc})`, zid: z.kljuc, x: r2(x0), sirina: W, delovi: L, kljuc: `${z.kljuc}:L`, info, vrsta: "L", nogice: 6 });
        }
        // bočne deko lajsne / maske, gornja lajsna, cokla, donja lajsna (klizni), klizna krila, spoj ugla
        const L = [], dod = (naziv, m, b, kant) => L.push({ naziv, mat: m, box: b.map(r2), kant: { ...kant } });   // kopija: naziv trake se posle upisuje po dezenu, zajednički podatak ne sme da se menja
        const ks = z.korpusi.filter(k => !k.slepi), segs = z.segmenti || [];
        const yFm = klizni && o.maskaRavno ? r2(Math.min(yF, yK + 1 + D + 1.5 + D)) : yF;   // maska uz zid u ravni spoljnih kliznih vrata (korisnik 27.12.); bez toga je 19 mm ispred
        const zM = bezCokleG(o) ? cokla : 0, bezL = bezLajsneG(o), dL = bezL ? 0 : D;
        const bocna = (x, kl, dub) => z => z === "vidna"
            ? dod("bočna deko maska", "front", [x, x + D, 0, yF + G.LES * 0, zM, H], svi4(KANTOVI.abs))
            : dod("bočna deko maska (uz zid)", "front", [x, x + D, r2(Math.max(0, yFm - (kl ? dub + G.mehanizam : dub))), yFm, zM, H], poDuzini);
        const kl = z.kosine || [], raw = (a, b) => linijaK(kl, a, b), poslednja = () => L[L.length - 1];
        const krajnja = (x, klz, vrsta, kr, dub) => { bocna(x, klz, dub)(vrsta); const f = raw(x, x + D), d = poslednja(), H = kr && kr.T != null ? r2(kr.T + dL) : plan.H; d.box[5] = H; if (!f) return; const g = [Math.min(H, f(x)), Math.min(H, f(x + D))]; if (Math.min(...g) > H - 0.05) return; if (Math.min(...g) < 10) { L.pop(); return; }
            d.kos = [0, g[0], 0, g[1]].map(r2); d.box[5] = r2(Math.max(...g)); d.koso = "gornja ivica pod uglom kosine"; };
        if (z.poc !== "ugao") krajnja(z.krajL ? r2(z.od - D) : G.zazorZid, klizni || !!(ks[0] && ks[0].klizna), z.krajL ? "vidna" : z.poc, z.korpusi[0], dubinaUzZid(o, "maskaLdub"));
        if (z.kraj !== "ugao") krajnja(z.krajD ? z.do : z.duzina - G.zazorZid - D, klizni || !!(!z.slepi && ks.length && ks[ks.length - 1].klizna), z.krajD ? "vidna" : z.kraj, z.korpusi[z.korpusi.length - 1], dubinaUzZid(o, "maskaDdub"));
        const sirL = klizni ? G.lajsnaGore + G.mehanizam : G.lajsnaGore, cF = yK - G.coklaUvucena;
        const uz = (nosiV, neV) => r2(z.nosi || plan.ugaoL && z.kljuc === "A" ? nosiV : neV), pocL = z.poc === "ugao" ? uz(yF, klizni ? yF + D : yF - sirL) : z.krajL ? z.od : G.zazorZid + D, krajL = z.kraj === "ugao" ? r2(z.duzina - uz(yF, klizni ? yF + D : yF - sirL)) : z.krajD ? z.do : z.duzina - G.zazorZid - D;
        const komadi = (a, b, fn) => { const n = Math.max(1, Math.ceil((b - a) / G.komad - 1e-9)), k = (b - a) / n; for (let i = 0; i < n; i++) fn(a + i * k, i === n - 1 ? b : a + (i + 1) * k); };
        // opseg [a, b] podeljen na delove ispred kliznih rasponа (klizni = true) i ostale
        const poRasponima = (a, b) => { const tacke = [a, b, ...segs.flatMap(s => [s.x0, s.x1])].filter(v => v >= a && v <= b).sort((p, q) => p - q), out = [];
            for (let i = 0; i + 1 < tacke.length; i++) { const p = tacke[i], q = tacke[i + 1]; if (q - p < 0.05) continue; const m = (p + q) / 2; out.push([p, q, segs.some(s => m > s.x0 && m < s.x1)]); }
            return out.reduce((r, d) => { const l = r[r.length - 1]; if (l && l[2] === d[2] && Math.abs(l[1] - d[0]) < 0.05) l[1] = d[1]; else r.push([...d]); return r; }, []); };
        const nizi = z.korpusi.filter(k => k.nizi), ravno = (a, b) => nizi.reduce((r, k) => r.flatMap(([p, q]) => k.x >= q - 0.05 || k.x + k.sirina <= p + 0.05 ? [[p, q]] : [[p, k.x], [k.x + k.sirina, q]].filter(([u, v]) => v - u > 0.05)), [[a, b]]);
        // viši korpus pored nižeg: vidljiv deo njegove strane pokriva deko maska koja stoji na nižem (28.12.)
        const vrhK = k => k ? (k.kos ? null : k.nizi ? r2(cokla + k.kosMin) : T) : null, uzVisi = new Map(), nizaMaska = (k, visi, s) => { const a = vrhK(k); if (k.T == null || a == null || visi == null || visi - a < 5) return; uzVisi.set(k, { ...(uzVisi.get(k) || {}), [s]: D }); const x = s === "L" ? k.x : r2(k.x + k.sirina - D); dod("bočna deko maska (iznad nižeg korpusa)", "front", [x, x + D, 0, yF, a, visi + dL], svi4(KANTOVI.abs)); };
        z.korpusi.forEach((k, i) => { nizaMaska(k, i ? vrhK(z.korpusi[i - 1]) : plan.ugaoL && z.poc === "ugao" ? T : null, "L"); nizaMaska(k, i < z.korpusi.length - 1 ? vrhK(z.korpusi[i + 1]) : plan.ugaoL && z.kraj === "ugao" ? T : null, "D"); });
        if (!bezL) for (const k of nizi) { const uv = uzVisi.get(k) || {}, zv = k.delovi[0].zOd, { l, d } = k.kos || { l: k.kosMin, d: k.kosMin }, m = (d - l) / k.sirina, n = Math.hypot(1, m), t = D * n, kv = [zv + l, zv + l + t, zv + d, zv + d + t].map(r2);   // lajsna ukoso preko kosih korpusa
            dod(k.kos ? "gornja deko lajsna (kosa)" : "gornja deko lajsna", "front", [r2(k.x + (uv.L || 0)), r2(k.x + k.sirina - (uv.D || 0)), yF - G.lajsnaGore, yF, Math.min(kv[0], kv[2]), Math.max(kv[1], kv[3])], poDuzini);
            if (k.kos) Object.assign(poslednja(), { kos: kv, mera: [k.sirina * n + D * Math.abs(m), G.lajsnaGore, D].map(r2), koso: `krajevi pod uglom ${Math.round(Math.atan(Math.abs(m)) * 1800 / Math.PI) / 10}°` }); }
        if (!bezL) for (const [a0, b0, kl] of poRasponima(pocL, krajL)) for (const [a, b] of ravno(a0, b0)) { const s = kl ? G.lajsnaGore + G.mehanizam : sirL;
            komadi(a, b, (p, q) => dod(kl ? "gornja deko lajsna (šina)" : "gornja deko lajsna", "front", [p, q, yF - s, yF, H - D, H], poDuzini)); }
        const pocC = z.poc === "ugao" ? uz(cF, cF - D) : z.krajL ? z.od : G.zazorZid + D, krajC = z.kraj === "ugao" ? r2(z.duzina - uz(cF, cF - D)) : z.krajD ? z.do : z.duzina - G.zazorZid - D;
        const cFk = cF - G.kliznoPlice;                                   // cokla ispod kliznog korpusa (plići korpus)
        if (!bezCokleG(o)) for (const [a, b, kl] of poRasponima(pocC, krajC)) komadi(a, b, (p, q) => dod("cokla", "front", kl ? [p, q, cFk - D, cFk, 0, cokla] : [p, q, cF - D, cF, 0, cokla], poDuzini));
        for (const s of segs) {                                          // mešano: donja šina, bočne lajsne uz obične korpuse, klizna krila
            const yKs = yK - G.kliznoPlice;
            dod("donja deko lajsna (šina)", "front", [s.x0, s.x1, yKs, yF, 0, D], poDuzini);
            if (s.levaLajsna) { dod("deko lajsna uz klizna vrata", "front", [s.x0, s.x0 + D, yKs, yF, D, H - D], poDuzini); if (s.x0 > pocC + 0.05) dod("cokla (prelaz)", "front", [s.x0, s.x0 + D, cFk, yKs, 0, cokla], {}); }
            if (s.desnaLajsna) { dod("deko lajsna uz klizna vrata", "front", [s.x1 - D, s.x1, yKs, yF, D, H - D], poDuzini); if (s.x1 < krajC - 0.05) dod("cokla (prelaz)", "front", [s.x1 - D, s.x1, cFk, yKs, 0, cokla], {}); }
            for (let i = 0; i < s.n; i++) {
                const x = s.od + i * (s.krilo - s.preklop) + G.kriloSir / 2, y = i % 2 ? yKs + 1 : yKs + 1 + D + 1.5;
                dod(`klizno krilo ${i + 1} (ispuna)`, "front", [x, x + s.sirina, y, y + D, D + G.kriloVis / 2, D + G.kriloVis / 2 + s.visina], svi4(KANTOVI.abs));
            }
        }
        const naSpoju = !plan.ugaoL && !z.nosi && (z.poc === "ugao" || z.kraj === "ugao"), spoj = s => z.poc === "ugao" ? [yF, yF + s] : [z.duzina - yF - s, z.duzina - yF];   // maska ugla je na zidu bez slepog korpusa
        if (klizni) {
            const pocD = z.poc === "ugao" ? uz(yF, yF + D) : G.zazorZid + D, krajD = z.kraj === "ugao" ? r2(z.duzina - uz(yF, yF + D)) : z.duzina - G.zazorZid - D;
            komadi(pocD, krajD, (a, b) => dod("donja deko lajsna (šina)", "front", [a, b, yK, yF, 0, D], poDuzini));
            const kz = z.klizna;
            for (let i = 0; i < kz.n; i++) {
                const x = kz.od + i * (kz.krilo - kz.preklop) + G.kriloSir / 2, y = i % 2 ? yK + 1 : yK + 1 + D + 1.5;
                dod(`klizno krilo ${i + 1} (ispuna)`, "front", [x, x + kz.sirina, y, y + D, D + G.kriloVis / 2, D + G.kriloVis / 2 + kz.visina], svi4(KANTOVI.abs));
            }
            if (naSpoju) dod("fiksna deko maska ugla", "front", [...spoj(D), 0, yF, 0, H], poDuzini);
        } else if (naSpoju && plan.maskaU > 2) {
            dod("deko maska ugla (prednja)", "front", [...spoj(plan.maskaU), yK + G.sarka, yF, cokla, T], poDuzini);
            dod("rasponka ugla (zadnja)", "korpus", [...spoj(plan.maskaU), yK - D, yK, cokla, T], {});
        } else if (naSpoju && plan.maskaU > 0.05) dod("deko maska ugla (uspravna)", "front", [...spoj(D), yF - 10, yF, cokla, T], svi4(KANTOVI.abs));   // 18 mm: jedna ploča, kant u ravni vrata (kao u kuhinji)
        for (const k of z.korpusi) if (k.ogledalo && (klizni || k.klizna)) {      // klizna vrata: ogledalo ide na krilo ispred tog korpusa
            const c = k.x + k.sirina / 2, kr = L.filter(d => /^klizno krilo/.test(d.naziv)).sort((p, q) => Math.abs((p.box[0] + p.box[1]) / 2 - c) - Math.abs((q.box[0] + q.box[1]) / 2 - c))[0]; if (kr && !L.some(d => d.mat === "ogledalo" && Math.abs(d.box[0] - kr.box[0]) < 5)) L.push(ogledaloNa(kr, k.ogledalo.off)); }
        for (const p of naZ(z)) for (const d of L) if (/^bočna deko maska/.test(d.naziv)) useciPlocu(d, [p]);
        elementi.push({ naziv: `Deko lajsne, deko maske i cokla – ${z.naziv}`, zid: z.kljuc, x: 0, sirina: z.duzina, delovi: L, kljuc: null });
    }
    const uloge = plan.L ? { A: "levo", B: "nazad" } : { A: "nazad" };
    const Wz = plan.L ? plan.zidovi[1].duzina : plan.zidovi[0].duzina;
    const zidovi = plan.zidovi.map(z => { const u = uloge[z.kljuc];
        return { kljuc: z.kljuc, naziv: z.naziv, uloga: u, duzina: z.duzina, pocetak: u === "levo" ? [0, z.duzina] : [0, 0], pravac: u === "levo" ? [0, -1] : [1, 0], normala: u === "levo" ? [1, 0] : [0, 1] }; });
    void Wz;
    if (mat.slobodni) elementi.push(...napraviSlobodne(mat.slobodni, zidovi, { hod: imaHod(plan.opcije) }));   // ⬜ elementi po meri
    if (mat.niskiZidovi) elementi.push(...napraviNiske(mat.niskiZidovi, zidovi, H + G.visinaOduzmi));   // zid niži od ostalih
    if (mat.oblogeZida) { const l = napraviOblogu(mat.oblogeZida, zidovi, elementi); for (const el of l) pomeriOblogu(el, izb.filter(p => p.zid === el.zid)); elementi.push(...l); }   // 🧱 obloge zida (24.12.)
    const { materijali, kantovi } = materijaliIKantovi(elementi, { korpus: mat.korpus, front: mat.front, deko: mat.front, dekoGornji: mat.front, gornji: null, hdf: mat.hdf, kantKorpusa: mat.kantKorpusa || mat.korpus, oz: mat.oz }, ceneKanta);
    return { format: "mist-kuhinja-model", verzija: 2, jedinica: "cm", vrsta: "garderober", zidovi, elementi, materijali, kantovi, ...(mat.frontKomad ? { frontKomad: true } : {}) };
}

// ---------- Obračun: ploče (m² po materijalu, sa otpadom), kant po traci, okov ----------
export function obracunGarderobera(plan, model, mat, cene = {}, o = {}) {
    const st = [], nemaCene = [], dodaj = (grupa, naziv, kol, jed, cena, x) => { if (kol > 0) st.push({ grupa, naziv, kol: r2(kol), jed, cena, iznos: kol * cena, ...x }); };
    const m2 = {}, kant = {};
    for (const el of model.elementi) for (const d of el.delovi) {
        if (d.bezKroja) continue;
        const dim = [...merePloce(d)].sort((a, b) => b - a);
        m2[d.mat] = (m2[d.mat] || 0) + dim[0] * dim[1] / 10000;
        for (const [s, v] of Object.entries(d.kant || {})) if (v) kant[v] = (kant[v] || 0) + (s[0] === "d" ? dim[0] : dim[1]) / 100;
        if (d.kosina && Object.values(d.kant || {})[0]) { const v = d.kant.d1 || Object.values(d.kant)[0]; kant[v] = (kant[v] || 0) + (d.box[1] - d.box[0]) / 100; }   // gerovana ivica: traka i na kosini
    }
    const naziv = { korpus: "Korpus", front: "Frontovi, deko maske, deko lajsne i cokla", hdf: "Leđa i dno fioka" };
    for (const [k, v] of Object.entries(m2)) { const drugi = /^dz:/.test(k) && (mat.dz || {})[k.slice(3)], d = mat[k] || drugi || (/^oz:/.test(k) && (mat.oz || {})[k.slice(3)]) || (/^(deko|dekoGornji|frontGornji)$/.test(k) && mat.front); if (!d) { if ((model.materijali[k] || {}).tip === "ploca") console.error("Ploča bez cene: " + k); continue; } dodaj("Ploče", `${drugi ? "Ploče u drugom dezenu" : naziv[k] || NAZIV_OZ[k] || (/^(deko|front)/.test(k) ? naziv.front : k)}: ${d.n}`, v * (1 + OTPAD), "m²", d.c, { sifra: d.s }); }   // dz: ploče kojima je promenjen dezen (24.12.: ranije nisu ulazile u cenu)
    const KN = o.kant || {};
    for (const [ime, m] of Object.entries(kant)) { const c = /\bPVC\b/i.test(ime) ? (KN.pvc || 100) : /2\/42|\b42\b/.test(ime) ? (KN.abs242 || 400) : (KN.abs || 200); dodaj("Kant", ime, m, "m", c); }
    const ogl = model.elementi.flatMap(e => e.delovi.filter(d => d.mat === "ogledalo")).map(d => [d.box[1] - d.box[0], d.box[5] - d.box[4]]), oglMere = [...new Set(ogl.map(q => q.map(v => Math.round(v * 10)).join(" × ")))].map(t => { const n = ogl.filter(q => q.map(v => Math.round(v * 10)).join(" × ") === t).length; return `${n} kom ${t}`; }).join(", ");
    if (ogl.length) st.push({ grupa: "Ostali materijali", naziv: "Staklo i ogledala", kol: r2(ogl.reduce((a, q) => a + q[0] * q[1] / 10000, 0)), jed: "m²", cena: (Number(o.ogledaloEur) || 56) * (Number(o.kurs) || 117.2), iznos: ogl.reduce((a, q) => a + q[0] * q[1] / 10000, 0) * (Number(o.ogledaloEur) || 56) * (Number(o.kurs) || 117.2), opis: `Ogledalo: ${oglMere} mm` });
    // okov
    const okov = new Map(), plus = (art, kol, jed = "kom") => { if (kol > 0) { const r = okov.get(art) || { kol: 0, jed }; r.kol += kol; okov.set(art, r); } };
    const korpusi = model.elementi.filter(e => e.kljuc), vrata = model.elementi.filter(e => !e.slobodan).flatMap(e => e.delovi.filter(d => /^vrata/.test(d.naziv)).map(d => ({ ...d, slepi: e.delovi.some(q => /^slepi/.test(q.naziv)) })));
    const sis = otvaranje({ ...(plan.opcije || {}), rucice: o.rucice });
    for (const v of vrata) { const vis = v.box[5] - v.box[4]; const n = brojSarki(vis); plus(v.slepi ? "Klap šarka slepi ugao" : "Klap šarka ravna", n); plus("Šraf 3,5x16", n * OP.s164sarka); if (o.rucice === false) plus("Push sistem za vrata", 1); else { plus("Ručica", 1); plus("Šraf za ručicu", OP.srucica); } }   // push (bez ručica): izbor korisnika
    for (const e of korpusi) {
        if (e.visece) { for (const q of ["Nosač viseći", "Šraf 6x80", "DuoPower tipla 10×80"]) plus(q, OP.nosaci); }
        const ng = OP.nogice + (e.nogice > 4 ? OP.nogiceSrednje : 0); plus(bezCokleG(plan.opcije) ? "Dekorativne nogice" : "Nogica PVC 100mm", ng); plus("Šraf 4x18", ng * OP.s418nogica);
        const kor = Math.max(1, e.delovi.filter(d => /^podnica/.test(d.naziv)).length);   // korpusa u elementu: donji + gornji + fiokar
        plus("Šraf 4x50", kor * OP.s450 + e.delovi.filter(d => /vertikala/.test(d.naziv)).length * OP.s450vertikala); plus("Šraf 4x30", kor * OP.s430);
        plus("Šraf 4x30", e.delovi.filter(d => /^ploča oko /.test(d.naziv)).length * 4);
        plus("Pinovi za police", e.delovi.filter(d => /^polica$/.test(d.naziv)).length * OP.pinovi);
        for (const s of e.info?.sipke || []) { plus("Garderoberna šipka (po m)", Math.ceil(s.duzina) / 100, "m"); plus("Nosač garderoberne šipke", OP.sipkaNosac); plus("Šraf 4x18", OP.sipkaNosac * OP.s418sipka); }
        for (const f of e.info?.fioke || []) { const push = f.vidljiva && sis === "push"; plus(`${push ? "Push klizač" : "Klizač"} ${f.klizac} mm (po paru)`, 1, "par"); if (f.vidljiva && sis === "rucica") { plus("Ručica", 1); plus("Šraf za ručicu", OP.srucica); } plus("Šraf 4x30", OP.s430fioka); plus("Šraf 4x50", OP.s450fioka); plus("Šraf 3,5x16", OP.s164klizac); }
    }
    const sviD = model.elementi.filter(e => !e.slobodan).flatMap(e => e.delovi); plus(GEROVANJE, sviD.filter(d => d.kosina).length);
    const komG = v => sviD.filter(d => d.naziv === "gola profil " + v).map(d => d.box[1] - d.box[0]); golaUOkov(okov, { L: komG("L"), U: komG("U") }, plan.opcije.golaBoja, cene);
    for (const d of model.elementi.filter(e => !e.slobodan).flatMap(e => e.delovi).filter(d => d.naziv === "cokla")) plus("Šnale za coklu", snaleCokle(merePloce(d).reduce((a, b) => Math.max(a, b), 0)));   // po svakom komadu cokle
    for (const z of plan.zidovi) for (const k of kliznaZida(z)) {
        plus("Gornja šina 1m", Math.ceil(k.span / 100), "kom"); plus("Donja šina 1m", Math.ceil(k.span / 100), "kom");
        plus("Vertikalna lajsna za vrata 2,7m", 2 * k.n); plus("Usporivači", k.n);
    }
    const visNog = new Map(bezCokleG(plan.opcije) && okov.has("Dekorativne nogice") ? [[Math.round(plan.cokla * 10), okov.get("Dekorativne nogice").kol]] : []);   // visine nogica garderobera i cipelara uz njega
    for (const x of okovSlobodnih(model.elementi.filter(e => e.slobodan), { push: o.rucice === false })) if (x.artikal !== "Ugaona lajsna za radnu ploču 4m") { plus(x.artikal, x.kol, x.jed); if (x.artikal === "Dekorativne nogice") for (const [v, n] of x.visine || []) visNog.set(v, (visNog.get(v) || 0) + n); }   // diht lajsna: samo kuhinja
   
    plus("Kućica za push", (okov.get("Push sistem za vrata") || {}).kol || 0);   // garderober: push ide u kućicu koja se šrafi, ne utapa se (korisnik 29.12.)
    for (const x of okovMontaze(deloviZaMontazu(model))) plus(x.artikal, x.kol, x.jed);   // vinkle, maske i lajsne, montaž kit za oblogu
    const ledM = Math.max(0, Number((o.ledO || {}).metara) || 0); plus("LED traka (po m)", ledM, "m"); plus("LED profil (po m)", ledM, "m"); primeniSpoj(okov); const ledOpis = primeniLed(okov, o);   // LED u garderoberu: dužina se upisuje u koraku Okov
    for (const [art, kol] of Object.entries(o.okovIzmene || {})) { const r = okov.get(art); if (r) { r.kol = Math.max(0, Number(kol) || 0); r.rucno = true; } }
    for (const x of (o.dodatniOkov || []).map(q => q && q.artikal ? { ...q, artikal: postojeciKlizac(q.artikal) } : q)) { if (!x || !x.artikal || !(Number(x.kol) > 0)) continue; const r = okov.get(x.artikal) || { kol: 0, jed: x.jed || "kom" }; r.kol += Number(x.kol); r.rucno = true; okov.set(x.artikal, r); }
    if (okov.has("Dekorativne nogice") && visNog.size) okov.get("Dekorativne nogice").dodatak = opisNogica(visNog);
    samoBarski(okov);
    for (const [art, r] of okov) { const c = cene[art]; if (c == null) { nemaCene.push(art); continue; } if (c === 0 && BEZ_CENE.has(art)) nemaCene.push(art); if (r.kol > 0) st.push({ grupa: "Okov", naziv: ((o.naziviArtikala || {})[art] || art) + (r.dodatak || ""), artikal: art, kol: r2(r.kol), jed: r.jed, cena: c, iznos: r.kol * c, rucno: !!r.rucno }); }
    dodajDodatePloce(st, o);
    if (o.tableZa && !o.table) try { o = { ...o, table: o.tableZa(saDodatim(krojnaLista(model), o, o.imeDezena), [...Object.values(mat), ...Object.values(mat.dz || {})].filter(x => x && x.s), {}, { podela: o.podela, uracunaj: !!o.uracunajVelike }) }; } catch (e) { console.error(e); }
    const { materijal, procenat, izrada, km, prevoz, dodatno, izradaProjekta, ukupno, kurs, uv, fin } = zavrsiObracun(st, o);
    const napomeneIzrade = [...(bezCokleG(plan.opcije) ? [`Bez cokle: dekorativne nogice ${Math.round(plan.cokla * 10)} mm.`] : Math.abs(plan.cokla - 10) > 0.05 ? [`Cokla je ${Math.round(plan.cokla * 10)} mm: nogice moraju biti te visine (u cenovniku je nogica 100 mm).`] : []), ...plan.zidovi.flatMap(z => kliznaZida(z).map(k => `Klizna vrata (${z.naziv}${k.prvi != null ? `, korpus ${k.prvi + 1}${k.poslednji > k.prvi ? "–" + (k.poslednji + 1) : ""}` : ""}): ${k.n} krila po ${Math.round(k.krilo * 10)} mm (preklop ${Math.round(k.preklop * 10)} mm), ispuna ${Math.round(k.sirina * 10)} × ${Math.round(k.visina * 10)} mm.` + (k.upozorenje ? ` ⚠ ${k.upozorenje}` : "")))];
    if (ogl.length) napomeneIzrade.push(`Ogledalo na vratima (4 mm): ${oglMere} mm.`);
    if (ledOpis) napomeneIzrade.push(ledOpis.izrada);
    if (plan.mesano) napomeneIzrade.push(`Mešana vrata: korpusi sa kliznim vratima su ${G.kliznoPlice * 10} mm plići (dubina ${Math.round((plan.Dub - G.kliznoPlice) * 10)} mm), da bi klizna krila i obična vrata bila u istoj ravni.`);
    return { ledOpis, stavke: st, nabavkaOkova: spisakNabavke(okov), nemaCene, uredjaji: [], napomeneIzrade, materijal, procenat, izrada, km, prevoz, dodatno, izradaProjekta, ukupno, kurs, ukupnoEur: kurs ? ukupno / kurs : null, fin,
        uvecanje: uv * 100, raspon: [Math.round(ukupno * 0.95 / 1000) * 1000, Math.round(ukupno * 1.15 / 1000) * 1000], table: o.table || [] };
}

// ---------- Crtež spreda (po zidu): korpusi, police, fioke, šipke; vrata kao obris (ili popunjena) ----------
let brojUzorka = 0;
export function crtajGarderober(plan, model, { saVratima = false, boje = {}, naKlik = null, izabran = null, mereElemenata = false, dezen = null } = {}) {   // naKlik(zid, i): izbor korpusa klikom u nacrtu spreda
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg");
    const el = (tag, a, txt) => { const x = document.createElementNS(NS, tag); for (const k in a) x.setAttribute(k, a[k]); if (txt != null) x.textContent = txt; s.append(x); return x; };
    const podS = s => Math.max(0, ...plan.zidovi.map(z => { const n = (plan.opcije.niski || {})[z.kljuc]; return imaPod(n) ? Number(n.pod[s]) || 0 : 0; })), podL = podS("L"), podD = podS("D"), razmak = 30 + podL + podD, sir = podL + podD + plan.zidovi.reduce((a, z) => a + z.duzina, 0) + razmak * (plan.zidovi.length - 1), H = plan.H + G.visinaOduzmi;
    const dodH = mereElemenata ? 22 : 0;                                   // PDF montaže: ispod svakog korpusa oznaka i mere š × v (mm)
    s.setAttribute("viewBox", `-10 -14 ${sir + 20} ${H + 50 + dodH}`); s.setAttribute("class", "crtez-garderobera" + (dezen ? " ima-dezen" : ""));
    if (dezen && dezen.img) { const df = document.createElementNS(NS, "defs"), p = document.createElementNS(NS, "pattern"), im = document.createElementNS(NS, "image"); for (const [k, v] of Object.entries({ id: "gf" + (++brojUzorka), patternUnits: "userSpaceOnUse", width: 80, height: 80 })) p.setAttribute(k, v); for (const [k, v] of Object.entries({ ...(slikaSaGodom(dezen) ? { href: slikaSaGodom(dezen), "data-izvor": dezen.img, transform: "rotate(90 40 40)" } : { href: dezen.img }), width: 80, height: 80, preserveAspectRatio: "xMidYMid slice" })) im.setAttribute(k, v); p.append(im); df.append(p); s.append(df); boje = { ...boje, front: `url(#${p.id})` }; }   // samo na ekranu, kad je dezen izabran
    const fr = boje.front || "#d9c4a0", ko = boje.korpus || "#f4f1ec";
    el("rect", { x: -10, y: -14, width: sir + 20, height: H + 50 + dodH, fill: "#fbfaf7" });   // papir (čitljivo i na tamnoj temi)
    let ox = podL;
    for (const z of plan.zidovi) {
        const Y = v => H - v;
        el("rect", { x: ox, y: Y(H), width: z.duzina, height: H, fill: "#eee", stroke: "#bbb", "stroke-width": 0.4 });
        el("text", { x: ox + z.duzina / 2, y: -4, "text-anchor": "middle", "font-size": 7, fill: "#555" }, `${z.naziv} · ${Math.round(z.duzina * 10)} mm`);
        const deli = model.elementi.filter(e => e.zid === z.kljuc).flatMap(e => e.delovi.map(d => ({ d, x: e.x })));
        const niz = (plan.opcije.niski || {})[z.kljuc]; if (niz && Number(niz.visina) > 0 && niz.visina < H - 5) { el("rect", { x: ox, y: 0, width: z.duzina, height: H - niz.visina, fill: "#fbfaf7", stroke: "#7b7369", "stroke-width": 0.6, "stroke-dasharray": "4 3" }); el("text", { x: ox + z.duzina / 2, y: Y(niz.visina) + 8, "text-anchor": "middle", "font-size": 6, fill: "#5a4630" }, `zid do ${Math.round(niz.visina * 10)} mm`); }
        deli.sort((a, b) => a.d.box[3] - b.d.box[3]);
        const naKraju = [];                                                 // linije otvaranja i šarke idu preko svih ploča
        const krilo = (d, x, zid) => {                                      // vraća true kad je ručica desno (šarke levo)
            const [x0, x1, , , z0, z1] = d.box, sred = deli.filter(o => o.x === x && /^vrata/.test(o.d.naziv) && o.d.box[4] === z0).length > 1, el0 = model.elementi.find(e => e.zid === zid && e.x === x);
            const desno = sred ? (x0 + x1) / 2 < (el0 ? el0.sirina / 2 : 0) : el0 && el0.sarke ? el0.sarke !== "desno" : !(d.kos && d.kos[1] < d.kos[3]), h = desno ? x0 : x1, k = desno ? x1 : x0, vh = d.kos ? (desno ? d.kos[1] : d.kos[3]) : z1, zn = desno ? 1 : -1, X = q => ox + x + q, sk = { "pointer-events": "none", fill: "none" };
            naKraju.push(() => { el("polyline", { ...sk, class: "otvaranje", points: [[h, vh], [k, (z0 + z1) / 2], [h, z0]].map(([q, v]) => `${X(q)},${Y(v)}`).join(" "), stroke: "#3a3530", "stroke-width": 0.5, "stroke-dasharray": "3 2", opacity: .8 });
                if (!saVratima) for (const m of mestaSarki(vh - z0, brojSarki(vh - z0))) { const a = h + zn * 1.8, c = h + zn * 5.5, v = Y(z0 + m), o = { ...sk, class: "sarka", stroke: "#3a3530", "stroke-width": 0.7 };
                    el("circle", { ...o, cx: X(c), cy: v, r: 1.75 }); el("rect", { ...o, x: X(Math.min(a, c - zn * 1.75)), y: v - 1, width: Math.abs(c - zn * 1.75 - a), height: 2 }); el("line", { ...o, "stroke-width": 1.2, x1: X(a), x2: X(a), y1: v - 3, y2: v + 3 }); } });
            return desno; };
        for (const { d, x } of deli) {
            const [x0, x1, , , z0, z1] = d.box, jeVrata = /^vrata|klizno|slepi front|^front fioke|^ogledalo/.test(d.naziv);   // svi frontovi (i fioka): bez frontova se vidi samo obris
            if (d.mat === "hdf" && !/leđa/.test(d.naziv)) continue;
            if (d.kos) { const t = [[x0, d.kos[0]], [x1, d.kos[2]], [x1, d.kos[3]], [x0, d.kos[1]]].map(([q, v]) => `${ox + x + q},${Y(v)}`).join(" "), sam = jeVrata && !saVratima;   // kosa ploča (kosina)
                el("polygon", { points: t, fill: sam ? "none" : d.mat === "front" ? fr : d.mat === "hdf" ? "#e8e2d8" : ko, stroke: sam ? "#7a5a32" : "#5a4a3a", "stroke-width": sam ? 0.5 : 0.3, ...(sam ? { "stroke-dasharray": "3 2" } : {}) });
                if (sam && /^vrata/.test(d.naziv)) krilo(d, x, z.kljuc); if (sam || !jeVrata) continue; }
            else if (jeVrata && !saVratima) { el("rect", { x: ox + x + x0, y: Y(z1), width: x1 - x0, height: z1 - z0, fill: "none", stroke: "#7a5a32", "stroke-width": 0.5, "stroke-dasharray": "3 2" }); if (/^vrata/.test(d.naziv)) krilo(d, x, z.kljuc); continue; }
            const boja = d.mat === "ogledalo" ? "#cfe0e8" : /^oz:/.test(d.mat) ? "#c9a97c" : d.mat === "front" ? fr : d.mat === "hdf" ? "#e8e2d8" : ko;
            if (!d.kos) el("rect", { x: ox + x + x0, y: Y(z1), width: x1 - x0, height: z1 - z0, fill: boja, stroke: "#5a4a3a", "stroke-width": 0.3 });
            if (jeVrata && /^vrata/.test(d.naziv)) {                       // ručica: uz ivicu koja se otvara (ka sredini korpusa); push: bez ručice
                const desno = krilo(d, x, z.kljuc); if ((plan.opcije || {}).rucice === false) continue; const xr = ox + x + (desno ? x1 - 3 : x0 + 3);
                const zc = z0 > 150 ? z0 + 12 : Math.min(z1 - 12, Math.max(z0 + 12, 110)), dz = Math.min(10, (z1 - z0) / 4);
                el("line", { x1: xr, x2: xr, y1: Y(zc + dz), y2: Y(zc - dz), stroke: "#3a3530", "stroke-width": 1.2, "stroke-linecap": "round" });
            }
        }
        naKraju.forEach(f => f());
        if (!saVratima) for (const e of model.elementi.filter(e => e.zid === z.kljuc && e.info)) for (const sp of e.info.sipke) {
            el("line", { x1: ox + e.x + (sp.x ?? 0) + (sp.x == null ? 3 : 1), x2: ox + e.x + (sp.x == null ? e.sirina - 3 : sp.x + sp.duzina - 1), y1: Y(sp.z), y2: Y(sp.z), stroke: "#666", "stroke-width": 1.4, "stroke-linecap": "round" });
        }
        for (const p of izbocine(plan.opcije.prostor, kl => (plan.zidovi.find(q => q.kljuc === kl) || {}).duzina).filter(p => p.zid === z.kljuc)) { if (saVratima) continue;   // stub i zubić iza korpusa, isprekidano
            el("rect", { x: ox + p.x, y: 0, width: p.sirina, height: H, fill: p.vrsta === "zub" ? "rgba(120,105,80,.10)" : "rgba(120,105,80,.25)", stroke: "#7b7369", "stroke-width": 0.6, "stroke-dasharray": "4 3", "pointer-events": "none" });
            el("text", { x: ox + p.x + p.sirina / 2, y: Y(H - 8), "text-anchor": "middle", "font-size": 5.5, "font-weight": 700, fill: "#5a4630", "pointer-events": "none" }, p.vrsta === "zub" ? `zid plići ${Math.round(p.dubina * 10)}` : `stub ${Math.round(p.sirina * 10)}×${Math.round(p.dubina * 10)}`); }
        const izM = plan.opcije.izMerenja || {};                              // iz MIST Merenja (kao u kuhinji): kosina i elementi na zidu, isprekidano
        for (const q of (izM.kosine || {})[z.kljuc] || []) { const a = Math.max(0, q.x1), b = Math.min(z.duzina, q.x2), v = t => Math.min(H, q.h1 + (q.h2 - q.h1) * (t - q.x1) / (q.x2 - q.x1)), xt = q.h1 === q.h2 ? b : q.x1 + (H - q.h1) * (q.x2 - q.x1) / (q.h2 - q.h1); if (b <= a) continue;
            el("polygon", { points: [[a, v(a)], ...(xt > a && xt < b ? [[xt, H]] : []), [b, v(b)], [b, H], [a, H]].map(([t, w]) => `${ox + t},${Y(w)}`).join(" "), fill: "rgba(120,110,98,.35)", stroke: "#7d7364", "stroke-width": 0.5, "pointer-events": "none" }); const xn = q.h1 < q.h2 ? a + (b - a) * .12 : b - (b - a) * .12;
            el("text", { x: ox + xn, y: Y((v(xn) + H) / 2) + 2, "text-anchor": "middle", "font-size": 6, "font-weight": 700, fill: "#4a4238", "pointer-events": "none" }, q.o); }
        for (const q of (izM.zone || {})[z.kljuc] || []) { const smeta = z.korpusi.some(k => [k.x, k.x + k.sirina - G.D].some(t => q.st && q.x1 < t + G.D - 0.01 && q.x2 > t + 0.01)), c = smeta ? "#c01818" : "#1f5fa8", yb = Math.min(q.y2, H);
            el("rect", { x: ox + q.x1, y: Y(yb), width: q.x2 - q.x1, height: Math.max(2, yb - q.y1), fill: smeta ? "rgba(220,30,30,.22)" : "rgba(31,95,168,.10)", stroke: c, "stroke-width": 0.8, "stroke-dasharray": "3 2", "pointer-events": "none" }); el("text", { x: ox + (q.x1 + q.x2) / 2, y: Y((yb + q.y1) / 2) + 2, "text-anchor": "middle", "font-size": 6, "font-weight": 700, fill: c, "pointer-events": "none" }, q.o); }
        if (mereElemenata) z.korpusi.forEach((k, j) => { const x0 = ox + k.x + 0.6, x1 = ox + k.x + k.sirina - 0.6, yy = H + 6, kz = "#d2322d";
            const el0 = model.elementi.find(e => e.zid === z.kljuc && e.x === k.x), v = el0 ? Math.max(...el0.delovi.filter(d => d.box && d.mat !== "hdf").map(d => d.box[5])) : plan.H;
            el("line", { x1: x0, x2: x1, y1: yy, y2: yy, stroke: kz, "stroke-width": 0.4 }); [x0, x1].forEach(x => el("line", { x1: x, x2: x, y1: yy - 2, y2: yy + 2, stroke: kz, "stroke-width": 0.4 }));
            el("text", { x: (x0 + x1) / 2, y: yy + 9, "text-anchor": "middle", "font-size": Math.min(6.5, k.sirina / 5), "font-weight": 700, fill: kz }, `${plan.zidovi.length > 1 ? z.kljuc : ""}${j + 1}` + (k.klizna ? " ↔" : ""));
            el("text", { x: (x0 + x1) / 2, y: yy + 17, "text-anchor": "middle", "font-size": Math.min(5.5, k.sirina / 6.5), fill: kz }, `${Math.round(k.sirina * 10)}×${Math.round(v * 10)}`); });
        else for (const k of z.korpusi) el("text", { x: ox + k.x + k.sirina / 2, y: H + 12, "text-anchor": "middle", "font-size": 6, fill: "#333" }, String(Math.round(k.sirina * 10)) + (k.klizna ? " ↔" : ""));   // ↔ = korpus sa kliznim vratima
        if (naKlik) el("rect", { x: ox, y: 0, width: z.duzina, height: H, fill: "transparent", "data-krug": `${z.kljuc}:z` });
        if (naKlik) el("rect", { x: ox - podL - 10, y: H - 8, width: z.duzina + podL + podD + 20, height: 16, fill: "transparent", "data-krug": `${z.kljuc}:z` });   // pod uz zid i pored njega; slobodan deo zida: meni zida
        if (naKlik) for (const k of z.korpusi) { const r = el("rect", { x: ox + k.x, y: 0, width: k.sirina, height: H, fill: "transparent", stroke: izabran === z.kljuc + ":" + k.i ? "#c0392b" : "none", "stroke-width": 1.5, style: "cursor:pointer", "data-krug": `${z.kljuc}:g:${k.i}` }); const zk = z.kljuc; r.addEventListener("click", ev => naKlik(zk, k.i, ev)); }
        ox += z.duzina + razmak;
    }
    return s;
}
