import { sudoperaPo, tekstSudopere } from "./sudopere.js";
import { dihtPo } from "./diht.js";
import { deloviL, vrataL } from "./ugaol.js";
import { merilaSlobodnih } from "./slobodan.js";
import { okovSlobodnih } from "./spoljni.js";
import { primeniTable, REZ, OKRAJAK } from "./tabla.js";
// Obračun kuhinje iz plana: ploče (m²), kant (m), okov, radna ploča, LED, izrada i montaža, prevoz.
// Pravila korisnika: korpus W908 18 mm + PVC kant samo na vidnim ivicama (100 din/m); frontovi izabrani dezen + ABS (200 din/m);
// ABS 2/42 (400 din/m) samo kad dizajn traži; izrada i montaža = % od svih materijala (25–100 %, korak 5);
// prevoz Kragujevac → mesto, km × 2 × 60 din + dodatne naplate.
import { mestaRasponki, RASPONKA_LEDJA, trakeLesonita } from "./usek.js";
import { merilaObloge, NAZIV_OZ } from "./obloga.js";
import { okovOsnovni, postaviRucice, brojSarki, snaleCokle, okovMontaze, primeniLed, primeniSpoj, postaviNajRadnu, BEZ_CENE, golaUOkov, samoBarski, spisakNabavke, dihtKom, postojeciKlizac } from "./okov.js";
import { glodaloR, zazorStuba, plitkaPloca, dekoPolica, stubAspiratora, policeAspiratora, imaNisuA, STUB_UNUTRA, ASP_POLICA, ASP_NISA, deloviMaskeBokseva, mestoPopup, popupSmeta, ispodRadne, komadiRadne, FRIZ_KRACE, STANDARD, BOKS_OD_ZIDA, RAZMAK_UGLA, RAZMAK_BOKSA, SLEPI_IZLAZ as SLEPI_ZAZOR, UGAO_PLOCA_SIR, ugaoPloca, slepiDeo, niseTek, DEKO_LAJSNA_SIR, DEKO_LAJSNA_KOMAD, DEKO_MASKA_DUB, maskaDubina, SLEPI_GORNJI_DODATAK, razlozi, odvojenFriz, NISA_RERNE as NISA_STUB, NISA_MIKRO, oblogaZida, OBLOGA_KOMAD, vrhKuhinje, pocetakBokseva, krajBokseva, ugloviPlana, radnaZida, radnaDoZida, vfMere, plociceIzaZida } from "./plan.js";

import { HVAT, mereGole, kutijaGole, aluBoja, spustFronta, visinaVrata, razmaciFioka, gornjeLajsne, sirinaKomada, ispodDna, geroZid, GEROVANJE } from "./hvat.js";

export const KANT = { pvc: 100, abs: 200, abs242: 400, abs122: 220 };       // din po metru (kant + kantovanje)
export const PREVOZ_DIN_KM = 60;
export const OTPAD = 0.15;                                      // otpad pri krojenju ploča (15 %)
export const BARSKI = "Amortizer barski";                        // za vrata koja se obaraju na dole (TV setovi, bar)
const UREDJAJI = new Set(["Aspirator PIO 650 2MIX"]);           // uređaj, ne okov: samo u napomeni
const D = 1.8;                                                // debljina ploče (cm)

// ===== Pravila izrade korpusa (korisnik, 30.11.) =====
// Donji korpus: podnica cele širine; bočne stranice stoje na podnici do vrha; gore dve rasponke 100 mm (napred i pozadi, između stranica);
// lesonit (HDF leđa) manji 2 mm u krug. Instalacija iza (voda/struja) → nema lesonita, nego treća rasponka dole pozadi.
// Sudopera: obe gornje rasponke stoje vertikalno (ista mera 100 mm, drugačija montaža).
// Rerna: odozgo 59,5 cm niša za rernu (bez gornjih rasponki), pa gornja podnica (između stranica, 50 mm kraća – protok vazduha), fioka i donja podnica na dnu; bez treće rasponke;
//        visina stranice fioke = razmak između podnica − 3 cm.
// Frontovi: 3 mm uži i niži od korpusa (1,5 mm sa svake strane), razmak između fioka 3 mm.
// Fiokar: uvek 4 fioke – A: 100 + 150 + 150 + duboka; B: 100 + 150 + dve jednake duboke (duboka = ostatak visine). Mere fioka (kutija) – definišu se kasnije.
let RASPONKA = 10, FUGA = 0.3; const NISA_RERNE = 59.5;   // menja se u Podešavanjima izrade
export const COKLA = 9.5;        // cm, visina cokle ispod donjih korpusa
let LESONIT = 0.3;               // debljina lesonita (HDF) na dnu fioke, cm
let POLICA_SIRE = 0.1, POLICA_DUB = 1;   // polica: 1 mm uža od raspona između stranica, 10 mm kraća od slobodne dubine
const FIOKA_RERNE = 50;          // cm, dubina fioke ispod rerne (klizač 500 mm)
// dužina klizača (= dubina kutije fioke) prati dubinu korpusa: najduži standardni klizač iza koga ostaje bar 10 mm slobodno (front upušten – puno koleno – oduzima svoju debljinu)
// bez ručki: fioka dobija push klizač umesto običnog (iste dužine), a push magnet za nju se ne računa – ostaje samo za vrata
export function pushKlizaci(okov) {
    let fioka = 0;
    for (const [art, r] of [...okov]) { const m = /^Klizač (\d+) mm \(po paru\)$/.exec(art); if (!m || !(r.kol > 0)) continue;
        okov.delete(art); okov.set(`Push klizač ${m[1]} mm (po paru)`, { ...r, artikal: `Push klizač ${m[1]} mm (po paru)`, naziv: `Push klizač za fioku (bez ručke) ${m[1]} mm, par` }); fioka += r.kol; }
    const p = okov.get("Push sistem za vrata"); if (p && fioka) { p.kol = Math.max(0, p.kol - fioka); if (!p.kol) okov.delete("Push sistem za vrata"); }
}
export const KLIZACI = [500, 450, 400, 350, 300, 250];   // mm; klizač od 550 ne postoji u ponudi, najduži je 500 (24.12.)
export const klizacFioke = e => { const slobodno = Math.min(e.klizacMax ?? 9999, ((Number(e.dubina) || 56) - (Number(e.uvucenFront) || 0) - 1 - (/^(puna|rasponke)$/.test(e.ledjaVrsta || "") ? D : 0)) * 10); return KLIZACI.find(k => k <= slobodno + 1e-6) || 250; };
let KLIZAC_ZAZOR = 2.6;          // kutija fioke je uža od unutrašnjosti korpusa za klizače (2 × 13 mm)
// Podešavanja izrade (zupčanik → Podešavanja izrade): način sklapanja i zazori; važe za sve projekte (kuhinja i garderober)
// korpus: "naPodnici" (bočne stoje na podnici cele širine) | "saStrane" (bočne do dna, podnica između njih)
// fioka: "prednjaCela" (prednja i zadnja celom širinom, bočne između) | "bocneCele" (bočne celom dubinom, prednja i zadnja između)
// dnoFioke: "odozdo" (lesonit se kuca odozdo, manji u krug) | "utor" (lesonit u žlebu urezanom u sve četiri stranice)
export const KONSTR = { korpus: "naPodnici", fioka: "prednjaCela", dnoFioke: "odozdo", utorDub: 0.8, utorOd: 1, utorZazor: 0.1, lesonitManji: 0.2, fiokaNiza: 5 };
export function postaviPravilaObracuna(p = {}) {
    const br = (v, d) => (Number.isFinite(Number(v)) && v !== "" && v != null ? Number(v) : d);
    FUGA = br(p.fuga, 0.3); RASPONKA = br(p.rasponka, 10); LESONIT = br(p.lesonit, 0.3); POLICA_SIRE = br(p.policaUza, 0.1); POLICA_DUB = br(p.policaKraca, 1);
    KLIZAC_ZAZOR = br(p.klizacZazor, 2.6);
    Object.assign(KONSTR, { korpus: p.korpus === "saStrane" ? "saStrane" : "naPodnici", fioka: p.fioka === "bocneCele" ? "bocneCele" : "prednjaCela", dnoFioke: p.dnoFioke === "utor" ? "utor" : "odozdo",
        utorDub: br(p.utorDub, 0.8), utorOd: br(p.utorOd, 1), utorZazor: br(p.utorZazor, 0.1), lesonitManji: br(p.lesonitManji, 0.2), fiokaNiza: br(p.fiokaNiza, 5) });
}
// podnica i bočne stranice korpusa (donji, visoki): po izabranom načinu sklapanja
const podnicaIStranice = (W, H, Dub) => KONSTR.korpus === "saStrane" ? [["podnica", W - 2 * D, Dub, 1], ["stranica", H, Dub, 2]] : [["podnica", W, Dub, 1], ["stranica", H - D, Dub, 2]];
// kutija fioke spolja sir × dub: delovi (prednja/zadnja, bočne) i dno od lesonita
export function kutijaFioke(oznaka, sir, dub, hStranice) {
    const bc = KONSTR.fioka === "bocneCele", utor = KONSTR.dnoFioke === "utor", m = KONSTR.lesonitManji, u = 2 * (KONSTR.utorDub - KONSTR.utorZazor);
    return { delovi: [[`fioka ${oznaka} – prednja/zadnja`, bc ? sir - 2 * D : sir, hStranice, 2], [`fioka ${oznaka} – bočna stranica`, bc ? dub : dub - 2 * D, hStranice, 2]],
        dno: [`fioka ${oznaka} – dno (lesonit${utor ? ", u utoru" : ""})`, utor ? sir - 2 * D + u : sir - 2 * m, utor ? dub - 2 * D + u : dub - 2 * m, 1] };
}
export const visinaStraniceFioke = hf => Math.max(3, hf - KONSTR.fiokaNiza - (KONSTR.dnoFioke === "utor" ? 0 : LESONIT));
export function visineFrontovaFioka(e) {                        // cm, odozgo nadole
    const n = Math.round(e.drawerCount || 0), H = e.visina;
    if (!n) return [];
    if (e.hvat) {                                               // gola: iznad 1. fioke i kod lajsni 30 mm, ostale fuge kao inače; mere fioka po istom pravilu
        const slob = Math.round((H - FUGA / 2 - razmaciFioka(e, n, FUGA).reduce((a, x) => a + x, 0)) * 100) / 100, r = v => Math.round(v * 20) / 20;
        if (e.jednakeFioke) { const d = Math.floor(slob / n * 20) / 20; return Array(n).fill(d); }
        const f = n >= 4 && !e.dveDuboke ? [15, 15, 15] : n >= 3 ? [15, 15] : n === 2 ? [15] : [], ost = slob - f.reduce((a, x) => a + x, 0);
        if (n >= 4 && e.dveDuboke) { const d = r(ost / 2); return [...f, d, r(ost - d)]; }
        return [...f, r(ost)];
    }
    if (e.jednakeFioke) { const d = Math.floor((H - n * FUGA) / n * 20) / 20; return Array(n).fill(d); }   // sve fioke jednake (na 0,5 mm): dele visinu korpusa
    // fiokar (pravilo korisnika 03.12.): prva i druga fioka uvek 150 mm
    // A = 150 + 150 + 150 + duboka (4 fioke); B = 150 + 150 + duboka (3 fioke); C (dveDuboke) = 150 + 150 + dve jednake duboke (4 fioke)
    if (n >= 4 && e.dveDuboke) {
        const ostatak = H - FUGA - 30 - FUGA * 3;
        const d = Math.round(ostatak / 2 * 10) / 10;
        return [15, 15, d, Math.round((ostatak - d) * 10) / 10];
    }
    const fiksne = n >= 4 ? [15, 15, 15] : n === 3 ? [15, 15] : n === 2 ? [15] : [];
    const duboka = H - FUGA - fiksne.reduce((a, x) => a + x, 0) - FUGA * fiksne.length;
    return [...fiksne, Math.round(duboka * 10) / 10];
}
// niša rerne od vrha korpusa: 595 mm, a kad gola lajsna prelazi iznad rerne još i visina lajsne
export const nisaRerneE = e => (e.nisaRerne || NISA_RERNE) + (e.nadRernom || 0);
const parL = () => ({ fuga: FUGA, les: LESONIT, manji: KONSTR.lesonitManji, policaUza: POLICA_SIRE, policaKraca: POLICA_DUB });
export const deloviUgaoL = e => deloviL(e, parL());
function delovi(e) { if (e.ugaoLKrak) return { korpus: [], ledja: [] };   // krak L ugaonog: sve ploče su u ugaonom
    if (e.ugaoL) { const mera = d => [d.box[1] - d.box[0], d.box[3] - d.box[2], d.box[5] - d.box[4]].map(v => Math.round(v * 100) / 100).sort((a, b) => b - a), l = v => deloviUgaoL(e).filter(d => d.vrsta === v).map(d => [d.naziv, mera(d)[0], mera(d)[1], 1]); return { korpus: l("korpus"), ledja: l("hdf") }; }
    const r = osnovniDelovi(e), q = e.ledjaVrsta && imaLedja(e) ? saLedjima(r, e) : r; return iznadNise(e) ? kraceIznadFrizidera(q, e) : q; }
// ugradni frižider: pregrada, police i leđa iznad niše su od pozadi kraći 50 mm, da vazduh ide uz zid (korisnik 25.12.)
export const iznadNise = e => !!e && e.tip === "PLAKAR" && !!e.vrataPoVisini && !odvojenFriz(e) && !e.otvoren && !!e.shelfCount && !!e.nisaFrizV && e.visina - e.nisaFrizV - 2 * 1.8 >= 10;
function kraceIznadFrizidera(r, e) {
    const m = KONSTR.lesonitManji, doN = 1.8 + e.nisaFrizV;
    r.korpus = r.korpus.map(q => /^polica/.test(q[0]) ? [q[0], q[1], q[2] - FRIZ_KRACE, q[3]] : q);
    if (r.ledja.some(q => /^leđa/.test(q[0]))) r.ledja = [r.ledja.find(q => /traka/.test(q[0])) || ["leđa", e.sirina - 2 * m, doN + 0.9 - m, 1], ["leđa iznad frižidera", e.sirina - 2 * 1.8 - 0.2, e.visina - doN - m, 1], ...r.ledja.filter(q => !/^leđa/.test(q[0]))];
    return r;
}
// korpus kome se leđa biraju (kružni meni „Leđa“, 25.12.)
export const imaLedja = e => !!e && !e.deko && !e.masina && !e.maska && !(e.prazno && !e.stub) && !e.vertFioka && !e.bojler && !e.otvoren && e.tip !== "NISE" && ["DONJI", "GORNJI", "PLAKAR"].includes(e.tip);
function saLedjima(r, e) {
    const L = e.ledjaVrsta, unutra = e.sirina - 2 * D, uspravna = r.korpus.some(q => /^rasponka \(vertikalna/.test(q[0])), h = e.visina - (e.tip === "GORNJI" || !uspravna ? 2 * D : D + RASPONKA);   // svetla visina iza: do plafona ili do gornje rasponke
    r.korpus = r.korpus.filter(q => !/^rasponka dole pozadi/.test(q[0])).map(q => /^(puna|rasponke)$/.test(L) && /^(polica|pregrada niše|gornja podnica)/.test(q[0]) ? [q[0], q[1], q[2] - D, q[3]] : q);
    r.ledja = r.ledja.filter(q => !/^leđa/.test(q[0]));
    if (L === "lesonit") r.ledja.unshift(["leđa", e.sirina - 2 * KONSTR.lesonitManji, e.visina - 2 * KONSTR.lesonitManji, 1]);
    else if (L === "trake") { const t = trakeLesonita(iznadNise(e) ? e.nisaFrizV + 2 * D : e.visina); r.ledja.unshift(["leđa – traka lesonita", e.sirina - 2 * KONSTR.lesonitManji, t.b, t.dna.length]); }
    else if (L === "puna") r.korpus.push(["leđa pune (18 mm)", unutra, h, 1]);
    else if (L === "rasponke") r.korpus.push(["rasponka na leđima", unutra, RASPONKA_LEDJA, mestaRasponki(h, { gore: !uspravna }).length]);
    return r;
}
function osnovniDelovi(e) {
    const W = e.sirina, H = e.visina, Dub = e.dubina, unutra = W - 2 * D;
    if (e.masina || e.deko) return { korpus: [], ledja: [] };
    if (e.vertFioka) {                                                // vertikalna fioka: korpus + fioka (police, ogradice), sve u dezenu korpusa
        const v = vfMere(e);
        return { korpus: [["VF gornja/donja ploča", v.D, v.W, 2], ["VF stranica", v.H - 2 * D, v.D, 2],
            ["VF fioka – gornja/donja ploča", v.Df, v.Wf, 2], ["VF fioka – prednja ploča (nosač fronta)", v.Hf - 2 * D, v.Wf, 1], ["VF fioka – zadnja ploča", v.Hf - 2 * D, v.Wf, 1],
            ["VF fioka – bočna stranica", v.Hf - 2 * D, v.Df - 2 * D, 1], ["VF polica", v.Df - 2 * D, v.Wf - D, v.n], ["VF ogradica", v.Df - 2 * D, 5, v.n + 1]],
            ledja: [["VF leđa (HDF)", v.W - 0.4, v.H - 0.4, 1]] };
    }
    const k = [];
    // Stub – korpus sa nišama: podnica cele širine, stranice na njoj, pregrada iznad svake niše (rerna 595 mm, mikrotalasna 380 mm); bez leđa (vazduh)
    if (e.tip === "NISE") { k.push(...podnicaIStranice(W, H, Dub), ["pregrada niše", unutra, Dub, e.lista ? e.lista.length : (e.rerna ? 1 : 0) + (e.mikrotalasna ? 1 : 0)]); return { korpus: k, ledja: [] }; }
    let ledja = [["leđa", W - 2 * KONSTR.lesonitManji, H - 2 * KONSTR.lesonitManji, 1]];
    // spoj slepog korpusa sa korpusom na drugom zidu: dupla rasponka 50 mm od dna do vrha – zadnja u dezenu korpusa (šrafi se između korpusa)
    // gornji slepi: umesto rasponki – ploča veličine bočne stranice + 2 cm (širina vrata), šrafi se između gornjeg slepog i susednog korpusa
    if ((e.ugao || e.slepiUgao) && e.tip === "DONJI" && RAZMAK_UGLA > 2 && !ugaoPloca()) k.push(["rasponka ugla (zadnja, vertikalno, dezen korpusa)", RAZMAK_UGLA, e.hvat ? H - mereGole(e).L : H, 1]);
    if (e.tip === "GORNJI") {
        if (e.bojler) return { korpus: [["stranica", H, Dub, 2], ["vrh", unutra, Dub, 1]], ledja: [] };   // ormarić oko bojlera: bez leđa, dna i polica
        k.push(["stranica", H, Dub, 2], ["dno i vrh", unutra, Dub, 2]); const dp = dekoPolica(e), st = stubAspiratora(e), np = st ? st.n : policeAspiratora(e);
        if (st) k.push(["stub aspiratora – bočna", st.h, st.dub, 2], ["stub aspiratora – prednja ploča", st.h, STUB_UNUTRA, 1]);
        if (dp) { k.push(["deko polica – vertikalna ploča", dp.h, dp.w, 1], ["deko polica – srednja vertikala", dp.h, ASP_POLICA, 1]); if (dp.n) k.push(["deko polica – polica", dp.pw, ASP_POLICA, 2 * dp.n]); }
        else if (np) k.push([st ? "polica (usek za stub)" : "polica", unutra - POLICA_SIRE, Dub - POLICA_DUB, np]);
    } else if (e.tip === "PLAKAR") {                                   // visoki ormar: kao donji – podnica cele širine, stranice na njoj, gore dve rasponke
        k.push(...podnicaIStranice(W, H, Dub), e.vitrinaDeo ? ["vrh", unutra, Dub, 1] : e.frizVrh && e.frizDeo === "donji" ? ["vrh", unutra, Dub - FRIZ_KRACE, 1] : ["rasponka", unutra, RASPONKA, 2]);   // gore dve rasponke 100 mm, kao kod donjih; ugradni frižider: cela ploča, od pozadi kraća 50 mm za vazduh (korisnik 29.12.)
        if (e.shelfCount) k.push(["polica", unutra - POLICA_SIRE, Dub - POLICA_DUB, e.shelfCount]);
        if (e.rerna) k.push(["pregrada niše", unutra, Dub, 2]);
    } else {
        k.push(...podnicaIStranice(W, H, Dub));
        if (e.rerna) {
            const prostor = H - nisaRerneE(e) - 2 * D;                      // između gornje i donje podnice
            k.push(["gornja podnica (ispod rerne, kraća 50 mm za protok vazduha)", unutra, Dub - 5, 1]);
            k.push(...kutijaFioke("ispod rerne", unutra - KLIZAC_ZAZOR, Math.min(FIOKA_RERNE, klizacFioke(e) / 10), Math.max(5, prostor - 3)).delovi);
        } else k.push([e.hasSink ? "rasponka (vertikalna, sudopera)" : Dub < 2 * RASPONKA + 1 ? "rasponka (vertikalna, plitak korpus)" : "rasponka", unutra, RASPONKA, 2]);
        if (e.instalacija) { if (!e.rerna) k.push(["rasponka dole pozadi (instalacija)", unutra, RASPONKA, 1]); ledja = []; }   // rerna: bez treće rasponke
        if (e.shelfCount) k.push(["polica", unutra - POLICA_SIRE, Dub - POLICA_DUB, e.shelfCount]);
        // Kutije fioka: visina stranice + lesonit na dnu (odozdo) = front − 5 cm; lesonit dna manji 2 mm u krug
        if (!e.rerna && e.drawerCount && !e.frontCount) visineFrontovaFioka(e).forEach((hf, i) => {
            // širina kutije = korpus − 36 mm (stranice) − 26 mm (klizači 2 × 13); dubina = dužina klizača;
            // prednja i zadnja idu celom širinom kutije, bočne stranice su između njih
            const kf = kutijaFioke(i + 1, unutra - KLIZAC_ZAZOR, klizacFioke(e) / 10, visinaStraniceFioke(hf - kutijaGole(e, i, Math.round(e.drawerCount), FUGA).manje));   // gola: donja kutija 7 mm niža, da prođe ispod lajsne; način sklapanja i dno: Podešavanja izrade
            k.push(...kf.delovi); ledja.push(kf.dno);
        });
    }
    if (e.rerna && e.tip === "DONJI") {                                   // fioka ispod rerne: dno od lesonita, 2 mm manje u krug
        ledja.push(kutijaFioke("ispod rerne", unutra - KLIZAC_ZAZOR, Math.min(FIOKA_RERNE, klizacFioke(e) / 10), 0).dno);
    }
    return { korpus: k, ledja };
}
// Frontovi: komadi [a, b, kom] (cm)
export { RAZMAK_UGLA as RASPONKA_UGLA } from "./plan.js";   // cm, dupla rasponka između slepog korpusa i korpusa na drugom zidu
export { SLEPI_IZLAZ as SLEPI_ZAZOR } from "./plan.js";      // cm: vidljiva vrata slepog korpusa uža (otvaranje), slepi front širi za isto
// Pravilo korisnika: vrata gornjeg za aspirator po težini – jedna vrata najviše 600 mm širine, šire se deli na dvoja
const ASP_JEDNA_VRATA_MAX = 60;
// Ugradni frižider po niši (izbor korisnika 21.12.): pregrada tačno na visini niše; vrata niše (1, ili 2: zamrzivač dole 42 %) do sredine pregrade, iznad pregrade gornja vrata.
// Visine frontova od dna naviše (cm); null = korpus bez mere niše ili prenizak za gornja vrata (staro: vrata jednako po visini).
export function vrataFrizidera(e) {
    const nv = Number(e && e.nisaFrizV) || 0; if (!nv) return null;
    const dva = (r, h) => Math.max(1, Math.round(e.frontCount || 1)) > 1 ? [r(h * 0.42), r(h - r(h * 0.42) - FUGA)] : [h], r0 = v => Math.round(v * 10) / 10, m = odvojenFriz(e);
    if (e.frizDeo === "donji") return dva(r0, r0(e.visina - FUGA));              // odvojen korpus frižidera: vrata po njegovoj visini
    if (m) return [...dva(r0, r0(m.h1 - FUGA)), r0(m.h2 - FUGA)];                // ceo visoki sklop (crteži)
    const r1 = v => Math.round(v * 10) / 10, D = 1.8, H = e.visina - FUGA, nf = r1(D + nv + D / 2 - FUGA), gore = r1(H - nf - FUGA);
    if (gore < 10) return null;
    if (Math.max(1, Math.round(e.frontCount || 1)) > 1) { const d = r1(nf * 0.42); return [d, r1(nf - d - FUGA), gore]; }
    return [nf, gore];
}
function frontovi(e) {
    if (e.ugaoL) return [[...vrataL(e, FUGA, LESONIT)[0], 1]];
    if (e.ugaoLKrak) return [[...vrataL({ ...e, dubina: e.ugaoLKrak.dub, ugaoL: { b: e.ugaoLKrak.b, krak: 0, nap: e.ugaoLKrak.nap } }, FUGA, LESONIT)[1], 1]];   // druga vrata L ugaonog
    // bočna deko maska: u dezenu fronta, visina korpusa + cokla, širina bočne stranice + 3 mm lesonit + 20 mm vrata
    if (e.vertFioka) { const v = vfMere(e), nm = (e.vfMaskaL ? 1 : 0) + (e.vfMaskaD ? 1 : 0);   // front (fuga 1,5 mm u krug) + vertikalne deko maske (visina H, do ravni fronta)
        return [[v.W - FUGA, v.H - FUGA, 1], ...(nm ? [[DEKO_MASKA_DUB, v.H, nm]] : [])]; }
    if (e.prozorDno) return [[e.sirina, e.dubina + 0.3 + 2, 1]];          // donja deko maska iznad prozora: širina × dubina bočnih maski
    if (e.deko) return [[e.gornjiDeko ? e.dubina + 0.3 + 2 : maskaDubina(e), e.gornjiDeko ? e.visina : e.visina + COKLA, 1]];   // donja i visoka: 603 mm   // gornja: visina gornjeg + lajsna
    const slepo = !e.slepoCm ? 0 : e.tip === "DONJI" ? slepiDeo(e) : e.slepoCm;
    const W = e.sirina - slepo - FUGA, H = Math.round(visinaVrata(e, FUGA) * 100) / 100, HF = Math.round((e.visina - (e.hvat ? HVAT.zazor : 0) + ispodDna(e)) * 100) / 100;               // ugaoni: vrata samo na vidljivom delu
    const krila = (w, uk) => Math.round(Number(e.frontCount) || 0) === 2 ? [Math.round((uk / 2 - FUGA) * 100) / 100, H, 2] : [w, H, 1];   // slepi ugao: jedna ili dvoja vrata
    if (slepo && e.tip === "DONJI") return [[slepo, HF, 1], krila(W, e.sirina - slepo), ...(RAZMAK_UGLA > 0.05 ? [[ugaoPloca() ? UGAO_PLOCA_SIR : RAZMAK_UGLA, HF, ugaoPloca() || 1]] : [])];   // slepi front (fiksan, puna visina korpusa) + vrata + prednja rasponka ugla (dezen fronta)
    if (slepo) { const fiks = slepo + SLEPI_GORNJI_DODATAK; return [[fiks, HF, 1], krila(e.sirina - fiks - FUGA, e.sirina - fiks)]; }   // gornji slepi: fiksni front (slepi deo + 20 mm, puna visina) + vrata (šarke za slepi ugao)
    if (e.aspirator && e.tip === "GORNJI") return (e.frontCount || (W > ASP_JEDNA_VRATA_MAX ? 2 : 1)) > 1 ? [[Math.round((e.sirina / 2 - FUGA) * 100) / 100, H, 2]] : [[W, H, 1]];   // aspirator: po izboru, inače po težini (jedna vrata do 600 mm)
    const r = [];
    const fi = Math.round(e.drawerCount || 0), fr = Math.round(e.frontCount || 0);
    if (e.rerna && e.tip === "DONJI") { r.push([W, Math.round((e.visina - nisaRerneE(e) - FUGA) * 100) / 100, 1]); return r; }   // front fioke ispod rerne
    if (e.vitrinaDeo) return [[W, Math.round((e.visina - FUGA) * 100) / 100, 1]];
    if (e.vitrina) { const p = e.podela || e.visina / 2; return [e.visina - p, p].map(h => [W, Math.round((h - FUGA) * 100) / 100, 1]); }   // vitrina: gornja i donja staklena vrata
    if (fi && !fr) { visineFrontovaFioka(e).forEach(h => r.push([W, h, 1])); return r; }
    if (e.rerna && e.tip === "PLAKAR") { const h = H - 60 - 45; r.push([W / Math.max(1, fr), h, Math.max(1, fr)]); return r; } // vrata ispod i iznad niša
    if (fr && e.vrataPoVisini) { const v = vrataFrizidera(e); if (v) { [...v].reverse().forEach(h => r.push([W, h, 1])); return r; } r.push([W, H / fr, fr]); return r; }     // ugradni frižider: vrata jedna iznad drugih, cela širina (po niši: odozgo nadole)
    if (fr) r.push([fr > 1 ? Math.round((e.sirina / fr - FUGA) * 100) / 100 : W, H, fr]);   // više vrata jedno pored drugih: svako = širina modula / broj − 3 mm (razmak između njih 3 mm)
    return r;
}// ukupno šarki za element, po visini svakog fronta (slepi front je fiksan)
export function sarkiElementa(e) {
    const fr = Math.round(Number(e.frontCount) || 0); if (!fr || e.deko || e.vertFioka || e.masina) return undefined;
    let l = frontovi(e); if (e.slepoCm && !e.ugaoL) l = l.slice(1, 2);
    const n = l.reduce((a, q) => a + q[2], 0); return n ? l.reduce((a, [, h, k]) => a + k * brojSarki(h), 0) / n * fr : undefined;
}
const m2 = l => l.reduce((a, [, x, y, n]) => a + x * y * n, 0) / 10000;
const m2f = l => l.reduce((a, [x, y, n]) => a + x * y * n, 0) / 10000;
// Kant korpusa samo na vidnim ivicama (pravilo korisnika): podnica napred i bočno, stranice napred (gornji korpus i dole i gore),
// dno, vrh, police, rasponke i pregrade napred, kutije fioka gore; rasponka ugla (zadnja) bez kanta. Isto kao u model3d (kantStrane).
const kantDelova = (l, e) => l.reduce((s, [naziv, a, b, n]) => {
    let m = a;
    if (/^podnica$/.test(naziv)) m = a + 2 * b;
    else if (/^stranica/.test(naziv)) m = e.tip === "GORNJI" ? a + 2 * b : a;
    else if (/^rasponka ugla|^deko polica – vertikalna|^stub aspiratora – prednja/.test(naziv)) m = 0;
    return s + m * n;
}, 0) / 100;
const obimFrontova = l => l.reduce((a, [x, y, n]) => a + 2 * (x + y) * n, 0) / 100;

/**
 * plan: iz napraviPlan; mat: { korpus, front, gornji, radna, hdf } (dezeni sa cenom c i jedinicom j);
 * cene: cenovnik okova; o: { rucice, procenat, km, sprat, spratCena, dodatno, abs242m, ledDaljinski }
 */
// Okov jednog korpusa (traženo 25.12.): spisak po pravilima; ručne izmene su na samom korpusu – e.okovK = { izmene: { artikal: kol }, dodatno: [{ artikal, kol }] }.
// Montaža, šnale za coklu i lajsna radne ploče računaju se za celu kuhinju i nisu ovde.
export function okovKorpusa(e, { gola = false, rucice = true } = {}) {
    const ok = new Map(), pu = new Map();
    for (const x of razlozi([e]).filter(q => !q.deko).map(q => q.vrataPoVisini && !q.kolona && Number(q.frontCount) ? { ...q, frontCount: frontovi(q).reduce((n, w) => n + w[2], 0) } : q)) for (const s of okovOsnovni({ ...x, klizac: klizacFioke(x), sarki: sarkiElementa(x) })) {
        const u = gola && x.hvatPush ? pu : ok, r = u.get(s.artikal) || { naziv: s.naziv, kol: 0, jed: s.jedinica }; r.kol += s.kol; u.set(s.artikal, r); }
    if (gola) { pushKlizaci(pu); for (const [k, r] of pu) { const q = ok.get(k); if (q) q.kol += r.kol; else ok.set(k, r); } } else if (rucice === false) pushKlizaci(ok);
    return ok;
}
export const imaGola = plan => plan.elementi.some(e => e.hvat || e.hvatG || e.hvatPush);
export function obracunaj(plan, mat, cene, o = {}) {
    postaviRucice(o.rucice !== false);
    const st = [];                                     // stavke: { grupa, naziv, kol, jed, cena, iznos }
    const dodaj = (grupa, naziv, kol, jed, cena, x) => { if (kol > 0) st.push({ grupa, naziv, kol: Math.round(kol * 100) / 100, jed, cena, iznos: kol * cena, ...x }); };
    let korpusM2 = 0, ledjaM2 = 0, korpusKant = 0, frontDonjiM2 = 0, frontGornjiM2 = 0, frontKant = 0, dekoKant = 0, dekoM2 = 0, dekoGornjiM2 = 0;   // frontKant: ABS u dezenu (frontovi); dekoKant: PVC 0,5 u dezenu (deko maske, lajsne, cokla)
      // deko donji / gornji: u dezenu izabranog fronta
    const poElementu = {}; let stakloM2 = 0;
    const KN = { pvc: (o.kant && o.kant.pvc) || KANT.pvc, abs: (o.kant && o.kant.abs) || KANT.abs, abs242: (o.kant && o.kant.abs242) || KANT.abs242, abs122: (o.kant && o.kant.abs122) || KANT.abs122 };
    for (const e of razlozi(plan.elementi)) {                        // stub: svaki njegov korpus posebno
        const d = delovi(e), f = frontovi(e);
        if (e.kos && !e.deko) { const n = Math.hypot(1, (e.kos.d - e.kos.l) / e.sirina);   // kosi viseći: stranice različite visine, vrh duži za nagib
            d.korpus = d.korpus.flatMap(([a, x, y, k]) => a === "stranica" ? [[a, e.kos.l, y, 1], [a, e.kos.d, y, 1]] : a === "dno i vrh" ? [["dno", x, y, 1], ["vrh", x * n, y, 1]] : a === "vrh" ? [[a, x * n, y, k]] : [[a, x, y, k]]); }
        if (e.otvoren) { const om2 = (m2(d.korpus) + m2(d.ledja)) * e.kol; if (e.tip === "GORNJI" && mat.gornji) frontGornjiM2 += om2; else frontDonjiM2 += om2; frontKant += kantDelova(d.korpus, e) * e.kol; }   // otvorena polica: korpus u dezenu fronta, ABS kant
        else { korpusM2 += m2(d.korpus) * e.kol; ledjaM2 += m2(d.ledja) * e.kol; korpusKant += (kantDelova(d.korpus, e) + (e.ugaoL ? deloviUgaoL(e).reduce((a, q) => a + (q.kantUseka || 0), 0) / 100 : 0)) * e.kol; }
        const fm2 = m2f(f) * e.kol;
        if (e.staklo || e.vitrina) stakloM2 += fm2;                                  // staklena vrata (alu ram + staklo): bez ploče za front
        else if (e.dezenLica) { const k = e.dezenLica.s; (poElementu[k] = poElementu[k] || { d: e.dezenLica, m2: 0 }).m2 += fm2; }   // dezen izabran klikom na element: posebna stavka
        else if (e.deko && e.gornjiDeko) dekoGornjiM2 += fm2;            // gornje bočne maske
        else if (e.deko) dekoM2 += fm2;                              // donje i visoke bočne maske
        else if (e.tip === "GORNJI" && mat.gornji && !e.uStubu && !e.boksDonji) frontGornjiM2 += fm2; else frontDonjiM2 += fm2;   // stub je u dezenu donjih frontova
        if (e.ugao && !e.ugaoL && e.tip === "GORNJI") {                            // deko maska između gornjeg slepog i prvog gornjeg na drugom zidu: 18 mm, dubina + 20, visina + lajsna
            const mD = (e.dubina || STANDARD.gornjiDubina) + 0.3 + 1.8, mH = e.visina;   // maska do vrha korpusa, deko lajsna ide preko nje
            dekoGornjiM2 += mD * mH / 10000 * e.kol; dekoKant += 2 * (mD + mH) / 100 * e.kol;
        }
        if (e.deko) dekoKant += obimFrontova(f) * e.kol; else if (!e.staklo && !e.vitrina) frontKant += obimFrontova(f) * e.kol;
    }
    // Cokla: visina 9,5 cm, celom dužinom donjeg reda svakog zida (ispod donjih korpusa i visokih ormara), u dezenu frontova + ABS kant
    // U uglu se cokle spajaju: cokla jednog zida staje na liniji cokle drugog (dubina korpusa od zida), a jedna prelazi preko druge za 18 mm.
    // Po uglu: zid uz ugao gubi dubinu korpusa (56), drugi zid dobija (početak − 56) do linije, plus preklop 1,8 cm.
    const zidoviPlana = plan.zidovi || [], uglova = Math.max(0, zidoviPlana.length - 1), DUB = STANDARD.donjiDubina;
    const ug0 = ugloviPlana(zidoviPlana)[0], pocetakUgla = (ug0 && (ug0.drugi ? ug0.z.krajUgla : ug0.s.pocetak)) || 60;
    let coklaM = zidoviPlana.reduce((a, z) => a + z.donjiRed.filter(e => !e.prazno || e.maska && !e.praznina).reduce((s, e) => s + e.sirina, 0), 0);
    coklaM = Math.max(0, coklaM - uglova * (DUB - (pocetakUgla - DUB) - D)) / 100;
    if (coklaM > 0) { frontDonjiM2 += coklaM * COKLA / 100; dekoKant += coklaM * 2; }
    // Deko lajsna: položena preko vrha svih gornjih korpusa, 100 mm, u dezenu (gornjih) frontova, do bočnih deko maski; komadi do 2700 mm
    let lajsnaM = 0, lajsnaKom = 0, maskaBoksM = 0, maskaBoksKom = 0;
    for (const z of zidoviPlana) {
        const frizRam = (z.donjiRed || []).some(x => x.prazno && x.frizRam);
        const g = (z.gornjiRed || []).filter(e => !(frizRam && e.iznadFrizidera) && !e.podBoksom && !e.krajPraznog && !(e.deko && !e.prozorMaska && (e.visoki || /frižider/i.test(e.naziv || "")))).sort((a, b) => a.x - b.x), seg = [];
        for (const e of g) { const p = seg[seg.length - 1]; if (p && e.x - p[1] < 0.5) p[1] = Math.max(p[1], e.x + e.sirina); else seg.push([e.x, e.x + e.sirina]); }
        const rb = 0.3 + STANDARD.boksDubina + D;                   // ugao ispod bokseva susednog zida: lajsna samo do lica bokseva
        if (z.podBoksomPocetak && seg.length) seg[0][0] = Math.max(seg[0][0], rb);
        if (z.podBoksomKraj && seg.length) seg[seg.length - 1][1] = Math.max(seg[seg.length - 1][0], Math.min(seg[seg.length - 1][1], z.duzina - rb));
        seg.forEach(([a, b]) => { const d = b - a; lajsnaM += d; lajsnaKom += Math.ceil(d / DEKO_LAJSNA_KOMAD - 1e-9); });
        for (const e of g) if (e.kos && !e.deko) lajsnaM += e.sirina * (Math.hypot(1, (e.kos.d - e.kos.l) / e.sirina) - 1);   // lajsna po kosini je duža
        for (const e of z.gornjiRed || []) if (e.maskaDole) { const sd = (e.dubina || STANDARD.gornjiDubina) + 0.3 + D; dekoM2 += e.sirina * sd / 10000; dekoKant += 2 * (e.sirina + sd) / 100; }   // viseći iznad vrata sobe: maska odozdo
        // boksevi: horizontalna deko maska ispod bokseva (od fronta bokseva do 50 mm od zida) + deko maska razmaka u uglu
        const bk = (z.gornjiRed || []).filter(e => e.boks).sort((a, b) => a.x - b.x), segB = [];
        for (const e of bk) { const p = segB[segB.length - 1]; if (p && e.x - p[1] < 0.5) p[1] = e.x + e.sirina; else segB.push([e.x, e.x + e.sirina]); }
        const sirM0 = 0.3 + STANDARD.boksDubina + D - BOKS_OD_ZIDA;
        const bD = bk.some(e => e.boksDonji);                       // boksevi u dezenu donjih: i njihove deko maske
        deloviMaskeBokseva(segB, bk).forEach(([a, b, puna]) => { const d = b - a, sirM = sirM0 + (puna ? BOKS_OD_ZIDA : 0), n = Math.max(1, Math.ceil(d / DEKO_LAJSNA_KOMAD - 1e-9)); if (bD) dekoM2 += d * sirM / 10000; else dekoGornjiM2 += d * sirM / 10000; dekoKant += (d + 2 * sirM) / 100; maskaBoksM += d; maskaBoksKom += n; });
        if (bk.length && (z.pocetakGornji || 0) > 0 && !z.ugaoBezBokseva && !z.boksDoZida && Math.abs(bk[0].x - pocetakBokseva(z)) < 0.5) { const h = STANDARD.boksVisina + 1.8; if (bD) dekoM2 += RAZMAK_BOKSA * h / 10000; else dekoGornjiM2 += RAZMAK_BOKSA * h / 10000; dekoKant += 2 * (5 + h) / 100; }
        if (bk.length && (z.krajGornji || 0) > 0 && !z.ugaoBezBoksevaK && !z.boksDoZidaK && Math.abs(bk[bk.length - 1].x + bk[bk.length - 1].sirina - krajBokseva(z)) < 0.5) { const h = STANDARD.boksVisina + 1.8; if (bD) dekoM2 += RAZMAK_BOKSA * h / 10000; else dekoGornjiM2 += RAZMAK_BOKSA * h / 10000; dekoKant += 2 * (5 + h) / 100; }
    }
    let lajsnaFriz = 0;
    (plan.praznine || []).filter(p => p.frizRam).forEach(p => { lajsnaFriz += p.sirina - 2 * 1.8; lajsnaKom += 1; });   // lajsna iznad samostojećeg frižidera: dezen maski frižidera (deko donji)
    plan.elementi.filter(e => e.tip === "PLAKAR" && (e.vrataPoVisini || e.kolona || e.vitrina)).forEach(e => { lajsnaFriz += e.sirina; lajsnaKom += 1; });   // lajsna između maski ugradnog frižidera i na vrhu stuba (deko donji)
    if (lajsnaFriz > 0) { dekoM2 += lajsnaFriz * DEKO_LAJSNA_SIR / 10000; dekoKant += 2 * lajsnaFriz / 100; }
    if (lajsnaM > 0) {
        const dubL = STANDARD.boksevi ? STANDARD.boksDubina : STANDARD.gornjiDubina, pocG = !ug0 ? 32 : ug0.drugi ? (STANDARD.boksevi ? ug0.z.duzina - krajBokseva(ug0.z) : ug0.z.krajGornji ?? 32) : STANDARD.boksevi ? pocetakBokseva(ug0.s) : ug0.s.pocetakGornji ?? 32;
        lajsnaM = Math.max(0, lajsnaM - Math.max(0, uglova - ugloviPlana(zidoviPlana).filter(u => u.z.podBoksomKraj || u.s.podBoksomPocetak).length) * (dubL - (pocG - dubL)));   // spoj u uglu, kao kod cokle
        dekoGornjiM2 += lajsnaM * DEKO_LAJSNA_SIR / 10000;             // deko lajsna na gornjima: deko gornji
        dekoKant += 2 * lajsnaM / 100;                                // PVC u dezenu po obe duže ivice
    }
    // Gola sa deko lajsnama: komad 72 mm (raseca se na 50 + 18), ABS na obe duže strane; gornja po zidu u celini, između fioka u širini korpusa; kosina fioke ispod rerne ima traku i na kosom delu
    let golaM = 0, golaU = 0, gerovano = 0; const komL = [], komU = []; const gero = geroZid(zidoviPlana), golaAlu = aluBoja(zidoviPlana);   // alu profili: L i U u okovu (cele šipke), ne u ploči
    for (const z of zidoviPlana) for (const [a, b] of gornjeLajsne(z)) { golaM += b - a; komL.push(b - a); }
    for (const e of plan.elementi) { if (!e.hvat) continue;
        if (e.hvat.rerna) { frontKant += (e.sirina - FUGA) / 100 * (e.kol || 1); if (gero) gerovano += e.kol || 1; continue; }
        if (gero && !e.deko && !e.maska) { let f = frontovi(e); if (e.slepoCm) f = f.slice(1, 2); for (const [a, , n] of f) { gerovano += n * (e.kol || 1); frontKant += a * n / 100 * (e.kol || 1); } }   // svaki gerovan front (vrata, fioka, maska mašine): 500 din i traka na kosini
        if (e.drawerCount && !e.frontCount) { const n = razmaciFioka(e, Math.round(e.drawerCount), FUGA).filter((g, i) => i && g === HVAT.zazor && g !== FUGA).length * (e.kol || 1); golaU += n * e.sirina; for (let i = 0; i < n; i++) komU.push(e.sirina); } }
    const golaL = golaM; golaM = golaAlu ? 0 : golaM + golaU;
    const golaM2 = golaM * (gero ? HVAT.visina : sirinaKomada()) / 10000; if (golaM > 0) frontKant += (gero ? golaL + 2 * golaU : 2 * golaM) / 100;   // gero: gornja lajsna ima traku samo dole
    // Samostojeći frižider: samo dve deko maske sa strana (bez W908 stranica) i deko lajsna preko vrha
    const vrhK = vrhKuhinje();
    (plan.praznine || []).filter(p => p.frizRam).forEach(p => {
        const dekoStr = [[DEKO_MASKA_DUB, vrhK + 1.8, 2], [DEKO_MASKA_DUB - FRIZ_KRACE, p.sirina - 2 * 1.8, 1]];   // + vodoravna maska između frižidera i korpusa iznad
        dekoM2 += m2f(dekoStr); dekoKant += obimFrontova(dekoStr);
    });
    // Obloga zida (nema pločica): iverica 18 mm od radne ploče do dna gornjih, duž radne ploče; kant PVC u dezenu na gornjoj ivici i krajevima
    let oblogaM2 = 0;
    if (mat.obloga && plan.opcije && plan.opcije.obloga) for (const z of zidoviPlana) for (const [a, b] of oblogaZida(z, plan.opcije, zidoviPlana)) {
        const n = Math.max(1, Math.ceil((b - a) / OBLOGA_KOMAD - 1e-9));
        oblogaM2 += (b - a) * STANDARD.razmak / 10000; dekoKant += ((b - a) + 2 * n * STANDARD.razmak) / 100;
    }
    const oz = {}; if ((mat.oblogeZida || mat.niskiZidovi) && o.oblogaKuhinje) try { Object.assign(oz, merilaObloge(o.oblogaKuhinje(plan, mat))); } catch (e) { console.error(e); }   // 🧱 obloge zida (24.12.)
    let slob = []; if (mat.slobodni && o.slobodniKuhinje) try { slob = o.slobodniKuhinje(plan, mat); } catch (e) { console.error(e); }   // ⬜ elementi po meri
    { const q = merilaSlobodnih(slob), v = (k, s) => (q[k] || {})[s] || 0; korpusM2 += v("korpus", "m2"); ledjaM2 += v("hdf", "m2"); frontDonjiM2 += v("front", "m2"); if (q.frontGornji) frontGornjiM2 += q.frontGornji.m2; dekoM2 += v("cokla", "m2");
        korpusKant += v("korpus", "pvc"); frontKant += v("front", "abs") + v("frontGornji", "abs"); dekoKant += v("cokla", "pvc") + v("cokla", "abs");
        for (const [k, w] of Object.entries(q)) if (/^dz:/.test(k)) { const d = Object.values(mat.sankDz || {}).find(x => x.s === k.slice(3)); if (!d) continue; (poElementu[d.s] = poElementu[d.s] || { d, m2: 0 }).m2 += w.m2; frontKant += w.abs; dekoKant += w.pvc; } }
    // ploče izbačene iz liste (🗑) i ploče u drugom dezenu (🎨 samo taj deo): m² po materijalu modela (kuhinja, 21.12.)
    const pd = o.plocaDelta || {}, nn = v => Math.max(0, v);
    for (const [k, v] of Object.entries(pd)) { if (k === "dodatno" || !v) continue;
        if (k === "korpus") korpusM2 = nn(korpusM2 + v); else if (k === "hdf") ledjaM2 = nn(ledjaM2 + v); else if (k === "front") frontDonjiM2 = nn(frontDonjiM2 + v);
        else if (k === "frontGornji") { if (mat.gornji) frontGornjiM2 = nn(frontGornjiM2 + v); else frontDonjiM2 = nn(frontDonjiM2 + v); }
        else if (k === "deko") dekoM2 = nn(dekoM2 + v); else if (k === "dekoGornji") dekoGornjiM2 = nn(dekoGornjiM2 + v); else if (k === "obloga") oblogaM2 = nn(oblogaM2 + v);
        else if (oz[k]) oz[k].m2 = nn(oz[k].m2 + v);
        else if (/^dz:/.test(k) && poElementu[k.slice(3)]) poElementu[k.slice(3)].m2 = nn(poElementu[k.slice(3)].m2 + v); }
    const sOtpadom = x => x * (1 + OTPAD);
    dodaj("Ploče", `Korpus: ${mat.korpus.n}`, sOtpadom(korpusM2), "m²", mat.korpus.c, { sifra: mat.korpus.s });
    // deko obloge su u dezenu frontova: donje (maske, ram frižidera) i gornje (maske, lajsna) posebno, prema izboru
    const naFront = (d, m2x) => { if (!(m2x > 0)) return; if (mat.gornji && d && d.s === mat.gornji.s && d.m === mat.gornji.m) frontGornjiM2 += m2x; else if (!d || (d.s === mat.front.s && d.m === mat.front.m)) frontDonjiM2 += m2x; else dodaj("Ploče", `Deko obloge: ${d.n}`, sOtpadom(m2x), "m²", d.c, { sifra: d.s }); };
    naFront(mat.lajsna || mat.front, golaM2); naFront(mat.deko || mat.front, dekoM2); naFront(mat.dekoGornji || mat.gornji || mat.deko || mat.front, dekoGornjiM2);
    if (oblogaM2 > 0) dodaj("Ploče", `Obloga zida: ${mat.obloga.n}`, sOtpadom(oblogaM2), "m²", mat.obloga.c, { sifra: mat.obloga.s });
    for (const [k, q] of Object.entries(oz)) { const d = (mat.oz || {})[k.slice(3)]; if (d) dodaj("Ploče", `${NAZIV_OZ[k]}: ${d.n}`, sOtpadom(q.m2), d.j || "m²", d.c, { sifra: d.s }); }
    dodaj("Ploče", `Frontovi${mat.gornji ? " – donji" : ""}: ${mat.front.n}`, sOtpadom(frontDonjiM2), "m²", mat.front.c, { sifra: mat.front.s });
    if (mat.gornji) dodaj("Ploče", `Frontovi – gornji: ${mat.gornji.n}`, sOtpadom(frontGornjiM2), "m²", mat.gornji.c, { sifra: mat.gornji.s });
    for (const { d, m2: m2x } of Object.values(poElementu)) dodaj("Ploče", `Frontovi i deko maske izabranih elemenata: ${d.n}`, sOtpadom(m2x), "m²", d.c, { sifra: d.s });
    if (mat.hdf) dodaj("Ploče", `Leđa i dno fioka: ${mat.hdf.n}`, sOtpadom(ledjaM2), "m²", mat.hdf.c, { sifra: mat.hdf.s });
    for (const { d, kol } of Object.values(pd.dodatno || {})) dodaj("Ploče", `Ploče u drugom dezenu: ${d.n}`, sOtpadom(kol), d.j || "m²", d.c, { sifra: d.s });
    // ručne izmene traka po pločama (dodata / uklonjena traka): metri po vrsti kanta se dodaju ili oduzimaju
    const kd = o.kantDelta || {}; let a242 = o.abs242m || 0;
    if (kd.pvc) { korpusKant += kd.pvc; if (korpusKant < 0) { dekoKant = Math.max(0, dekoKant + korpusKant); korpusKant = 0; } }
    if (kd.abs) frontKant = Math.max(0, frontKant + kd.abs);
    if (kd.abs242) a242 = Math.max(0, a242 + kd.abs242);
    dodaj("Kant", "PVC kant korpusa (vidne ivice)", korpusKant, "m", KN.pvc, { sifra: mat.korpus.s });
    dodaj("Kant", "ABS kant frontova 2 mm (u dezenu)", frontKant, "m", KN.abs, { sifra: mat.front.s });
    dodaj("Kant", "PVC kant deko obloga 0,5 mm (deko maske, deko lajsne, cokla)", dekoKant, "m", KN.pvc, { sifra: mat.front.s });
    for (const [k, q] of Object.entries(oz)) { const d = (mat.oz || {})[k.slice(3)]; if (d) dodaj("Kant", `PVC kant: ${NAZIV_OZ[k].toLowerCase()} (u dezenu)`, q.kant, "m", KN.pvc, { sifra: d.s }); if (d && q.kant242) dodaj("Kant", `ABS 2/42: ${NAZIV_OZ[k].toLowerCase()} (u dezenu)`, q.kant242, "m", KN.abs242 || 400, { sifra: d.s }); }
    if (a242) dodaj("Kant", "ABS 2/42 (po dizajnu)", a242, "m", KN.abs242);

    // Radna ploča: dužina donjeg reda (bez visokara), zaokruženo na 10 cm
    const donjaDuz = plan.elementi.filter(e => e.tip === "DONJI" || (e.deko && !e.visoki)).reduce((a, e) => a + e.sirina * e.kol, 0)
        + (plan.praznine || []).filter(p => p.maska && !p.praznina || (p.stub && !p.prekidRadne) || p.uklonjeno && (plan.zidovi || []).some(z => z.donjiRed.includes(p) && ispodRadne(z, p))).reduce((a, p) => a + p.sirina, 0)
        + ugloviPlana(plan.zidovi || []).reduce((a, u) => a + Math.max(0, (u.drugi ? u.z.krajUgla - radnaZida(u.s.kljuc) : (u.s.pocetak || 0) - radnaZida(u.z.kljuc)) - plociceIzaZida((u.drugi ? u.s : u.z).kljuc)) + (k => k === (u.drugi ? u.s : u.z).kljuc ? 0 : radnaZida((u.drugi ? u.s : u.z).kljuc) - radnaZida(k))(radnaDoZida(plan.opcije, u)), 0);   // do ploče susednog zida; radna ploča ide i preko stuba (useca se oko njega)
    const radnaM = Math.max(0, Math.ceil((donjaDuz + (pd.radna || 0) * 100) / 10) / 10);   // pd.radna: izbačena radna ploča (m)
    if (mat.radna) {
        let slaz = null;                                                   // komadi radne iz krojne liste (isti kao u nacrtu); bez nje zbir dužina
        if (o.krojnaKuhinje) try { const l = o.krojnaKuhinje(plan, mat).filter(r => r.radna || /^radna plo/i.test(r.naziv || "")).flatMap(r => Array(r.kom || 1).fill(Math.max(r.duzina, r.sirina))); if (l.length) slaz = sloziRadnu(l); } catch (e) { console.error(e); }
        const naplM = slaz ? slaz.m : naplataRadne(radnaM), kolR = mat.radna.j === "m²" ? naplM * 0.6 : naplM;   // komad 4 m: naplaćuje se pola (2 m) ili cela – zbir svih zidova (izbor korisnika 21.12.)
        dodaj("Radna ploča", `Radna ploča: ${mat.radna.n} (${slaz ? opisSlozeneRadne(slaz) : opisRadne(radnaM)})`, kolR, mat.radna.j, mat.radna.c, { sifra: mat.radna.s });
    }

    // Okov po pravilima iz SketchUp dodatka i aplikacije
    const okov = new Map(), okovPush = new Map(), gola = plan.elementi.some(e => e.hvat || e.hvatG || e.hvatPush);
    for (const e of razlozi(plan.elementi).filter(x => !x.deko).map(x => x.vrataPoVisini && !x.kolona && Number(x.frontCount) ? { ...x, frontCount: frontovi(x).reduce((n, q) => n + q[2], 0) } : x)) for (const s of okovOsnovni({ ...e, klizac: klizacFioke(e), sarki: sarkiElementa(e) })) {   // klizač po dubini korpusa; ugradni frižider: stvaran broj vrata (uz boksove ih je troje)
        const kljuc = s.artikal;
        const u = gola && e.hvatPush ? okovPush : okov, r = u.get(kljuc) || { naziv: s.naziv, kol: 0, jed: s.jedinica };
        r.kol += s.kol; u.set(kljuc, r);
    }
    if (gola) { pushKlizaci(okovPush); for (const [k, r] of okovPush) { const q = okov.get(k); if (q) q.kol += r.kol; else okov.set(k, r); } }   // stub i visoki: push klizači, donje fioke obični
    else if (o.rucice === false) pushKlizaci(okov);
    {   // šnale za coklu: po svakom komadu cokle iz krojne liste
        let kom = []; if (o.krojnaKuhinje) try { kom = o.krojnaKuhinje(plan, mat).filter(r => /^cokla/i.test(r.naziv || "")).flatMap(r => Array(r.kom || 1).fill(Math.max(r.duzina, r.sirina))); } catch (e) { console.error(e); }
        if (!kom.length && coklaM > 0) kom = [coklaM * 100];
        const n = kom.reduce((a, L) => a + snaleCokle(L), 0); if (n) okov.set("Šnale za coklu", { naziv: "Šnala za coklu", kol: n, jed: "kom" });
    }
    {   // montaža i učvršćivanje (vinkle, montaž kit, maske, radna ploča, T lajsna) iz svih delova modela; kabal za LED
        const l = []; if (o.deloviKuhinje) try { l.push(...okovMontaze(o.deloviKuhinje(plan, mat))); } catch (e) { console.error(e); }
        l.push(...okovSlobodnih(slob, { push: o.rucice === false, rucicaMasine: (plan.opcije || {}).rucicaMasine }).filter(x => x.artikal !== "Šnale za coklu"));   // šnale su već izbrojane gore, iz krojne liste
        for (const x of l) if (x.kol > 0) { const r = okov.get(x.artikal) || { naziv: (x.naziv || x.artikal) + (x.artikal === "Dekorativne nogice" ? x.dodatak || "" : ""), kol: 0, jed: x.jed }; r.kol += x.kol; okov.set(x.artikal, r); }
    }
    if (gerovano > 0) okov.set(GEROVANJE, { naziv: "Gerovanje frontova", kol: gerovano, jed: "kom" });
    if (golaAlu) golaUOkov(okov, { L: komL, U: komU }, golaAlu, cene);
    if ((plan.opcije || {}).popupSuko) okov.set("Pop up šuko utičnica", { naziv: `Pop-up šuko utičnica u radnoj ploči${plan.opcije.popupVrsta ? ` (${plan.opcije.popupVrsta})` : ""}`, kol: 1, jed: "kom" });
    let dihtN = 0; if (o.deloviKuhinje) try { dihtN = dihtKom(o.deloviKuhinje(plan, mat)); } catch (e) { console.error(e); }
    if (!dihtN && donjaDuz > 0) dihtN = Math.ceil((donjaDuz + 120) / 400);   // bez nacrta: dužina + dve strane od 60 cm
    const dV = dihtPo((plan.opcije || {}).diht);   // izabrana diht lajsna (30.12.); bez izbora ostaje standardna aluminijumska
    const napRadna = [];   // napomene za diht i sudoperu, idu uz ostale napomene za izradu
    if (dV && dihtN > 0 && dV.id !== "kosa-alu") napRadna.push(dV.o === "silikon" ? "Spoj radne ploče i zida: bez diht lajsne, samo silikon." : `Diht lajsna: ${dV.t}. Cena u obračunu je za standardnu aluminijumsku, proveriti cenu izabrane.`);
    if (dihtN > 0 && !(dV && dV.o === "silikon")) okov.set("Ugaona lajsna za radnu ploču 4m", dV ? { naziv: `Diht lajsna za radnu ploču 4 m (${dV.t.toLowerCase()})`, kol: dihtN, jed: "kom", dodatak: ` · ${dV.t.toLowerCase()}` } : { naziv: "Al diht lajsna za radnu ploču 4 m", kol: dihtN, jed: "kom" });
    const sM = (plan.opcije || {}).sudModel, sI = sudoperaPo(sM), sO = sI && okov.get("Sudopera"); if (sO) { sO.naziv = `Sudopera ${tekstSudopere(sM)}`; sO.dodatak = ` · ${tekstSudopere(sM)}`; napRadna.push(`Sudopera: ${tekstSudopere(sM)}. Cena u obračunu je opšta stavka „Sudopera“, proveriti cenu modela.`);
        for (const z of plan.zidovi || []) for (const e of z.donjiRed) if (e.sudX) { const q = e.sudX, k = komadiRadne(z).find(([a, b]) => a < q.x + 0.5 && b > q.x + q.w - 0.5); napRadna.push(`Otvor za sudoperu seći po šablonu proizvođača.${k ? ` Sudopera je ${Math.round((q.x - k[0]) * 10)} mm od leve i ${Math.round((k[1] - q.x - q.w) * 10)} mm od desne ivice radne ploče.` : ""}${q.usko ? ` ⚠ Korito ne staje ceo u korpus ${Math.round(e.sirina * 10)} mm, uzeti širi korpus ili manju sudoperu.` : ""}`); } }
    primeniSpoj(okov); const ledOpis = primeniLed(okov, o);                              // kabal, napajanje (W), boja i upravljanje
    for (const e of plan.elementi) { const k = e.okovK; if (!k) continue;   // ručne izmene okova pojedinih korpusa: razlika u odnosu na pravila
        const auto = okovKorpusa(e, { gola, rucice: o.rucice }), n = Math.max(1, Math.round(Number(e.kol) || 1)), promeni = (art, d, r0) => { if (!d) return; const r = okov.get(art) || { naziv: (r0 || {}).naziv || art, kol: 0, jed: (r0 || {}).jed || "kom" }; r.kol = Math.max(0, r.kol + d); r.rucno = true; okov.set(art, r); };
        for (const [art, kol] of Object.entries(k.izmene || {})) if (auto.has(art)) promeni(art, (Number(kol) || 0) - auto.get(art).kol, auto.get(art));
        for (const x of k.dodatno || []) if (x && x.artikal) promeni(x.artikal, (Number(x.kol) || 0) * n); }
    // ručne izmene okova u projektu (🔩 Okov u koraku 6): ispravljena količina automatskog artikla (0 = bez njega) i dodatni artikli iz cenovnika
    for (const [art, kol] of Object.entries(o.okovIzmene || {})) { const r = okov.get(art); if (r) { r.kol = Math.max(0, Number(kol) || 0); r.rucno = true; } }
    for (const x of (o.dodatniOkov || []).map(q => q && q.artikal ? { ...q, artikal: postojeciKlizac(q.artikal) } : q)) {
        if (!x || !x.artikal || !(Number(x.kol) > 0)) continue;
        const r = okov.get(x.artikal) || { naziv: x.artikal, kol: 0, jed: x.jed || "kom" };
        r.kol += Number(x.kol); r.dodatno = true; okov.set(x.artikal, r);
    }
    samoBarski(okov);
    const nemaCene = [];
    if (stakloM2 > 0) { const eur = Number(o.stakloEur) || 0;                 // cena po m² iz obračuna projekta; dok nije upisana, stavka je u spisku „bez cene“
        if (eur > 0) dodaj("Ostali materijali", "Staklo i ogledala", stakloM2, "m²", eur * (Number(o.kurs) || 117.2), { opis: "Staklena vrata: alu ram + staklo" });
        else nemaCene.push(`Staklena vrata – alu ram + staklo ${stakloM2.toFixed(2).replace(".", ",")} m² (upišite cenu u Obračunu)`); }
    for (const [art, r] of okov) {
        if (UREDJAJI.has(art)) continue;               // uređaji idu samo u napomenu, ne u cenu
        const c = cene[art] ?? cene[art.replace(/ \(po paru\)$/, " (po paru)")] ?? (/^Amortizer \d+N$/.test(art) ? cene["Amortizer"] : undefined);   // amortizer 60N / 80N: cena „Amortizer“ iz cenovnika
        if (c == null) { nemaCene.push(art); continue; } if (c === 0 && BEZ_CENE.has(art)) nemaCene.push(art);
        if (r.kol > 0) st.push({ grupa: "Okov", naziv: ((o.naziviArtikala || {})[art] || r.naziv) + (r.dodatak || ""), artikal: art, kol: Math.round(r.kol * 100) / 100, jed: r.jed, cena: c, iznos: r.kol * c, rucno: !!(r.rucno || r.dodatno) });
    }

    dodajDodatePloce(st, o);
    if (o.tableZa && o.krojnaKuhinje && !o.table) try { o = { ...o, table: o.tableZa(saDodatim(o.krojnaKuhinje(plan, mat), o, o.imeDezena), [...Object.values(mat), ...Object.values(mat.dz || {})].filter(x => x && x.s), {}, { podela: o.podela, uracunaj: !!o.uracunajVelike }) }; } catch (e) { console.error(e); }
    const { materijal, procenat, izrada, km, prevoz, dodatno, izradaProjekta, ukupno, kurs, uv, fin } = zavrsiObracun(st, o);
    // Uređaji: samo napomena sa merama (ne ulaze u cenu)
    const ima = f => plan.elementi.some(f);
    const uredjaji = [];
    const mas = plan.elementi.find(e => e.masina && !e.uredjajPod);
    if (mas) uredjaji.push(`Mašina za sudove ugradna ${mas.sirina * 10}mm`);
    if (ima(e => e.rerna)) uredjaji.push("Ugradna rerna standardne mere");
    const sporet = (plan.praznine || []).find(p => p.sporet);
    if (sporet) uredjaji.push(`Samostojeći šporet 600mm (niša ${Math.round(sporet.sirina * 10)}mm – po 5mm zazora sa strane, bez radne ploče iznad)`);
    else uredjaji.push("Ugradna ploča za kuvanje " + (o.plocaTip === "obicna" ? "obična (staklokeramička)" : "indukciona") + ", " + (o.ploca === "mala" ? "2 ringle, 300mm" : "4 ringle, 600mm") + (ima(e => e.rerna && e.tip !== "PLAKAR") ? " (iznad ugradne rerne)" : ""));
    // niše iz 🔌 Uređaji (mm): š × v × d
    const NS = niseTek(), mmN = k => { const n = NS[k] || {}; return [n.s, n.v, n.d].filter(v => Number(v) > 0).join(" × "); };
    const stubN = plan.elementi.filter(e => e.kolona).flatMap(e => (e.delovi || []).filter(d => d.lista).flatMap(d => d.lista));
    if (ima(e => e.mikrotalasna)) uredjaji.push(`Ugradna mikrotalasna (niša ${mmN("mikro") || Math.round((stubN.find(x => x.k === "mikro") || {}).visina * 10 || NISA_MIKRO * 10) + "mm"})` + (ima(e => e.kolona && e.mikrotalasna) ? " u stubu" : ""));
    for (const x of stubN.filter(x => !["rerna", "mikro"].includes(x.k))) uredjaji.push(`Ugradni uređaj u stubu – ${x.naziv} (niša ${mmN(x.k) || Math.round(x.visina * 10) + "mm"})`);
    for (const e of plan.elementi.filter(e => e.uredjajPod)) uredjaji.push(`${e.uredjajNaziv} – ugradni ispod radne ploče (niša ${mmN(e.uredjajPod) || Math.round(e.sirina * 10) + "mm"}), front u dezenu`);
    const asp = plan.elementi.find(e => e.aspirator);
    if (asp) uredjaji.push(`Aspirator ${asp.sirina * 10}mm`);
    // Sudopera nije u napomeni: računa se u ceni (kao okov u GitHub aplikaciji).
    const fz = (plan.praznine || []).find(p => p.frizider || /frižider/i.test(p.naziv));
    if (ima(e => /frižider/i.test(e.naziv) && !e.iznadFrizidera && !e.deko)) uredjaji.push(`Frižider ugradni, niša ${NS.frizider && NS.frizider.v ? mmN("frizider") : Math.round((Number((plan.opcije || {}).frizVisina) || 178) * 10) + "mm"}`);
    else if (fz) { const m = v => Math.round(v * 10), v = fz.frizVisina || 186; uredjaji.push(`Frižider samostojeći ${m(fz.frizSirina || 60)} × ${m(v)} × ${m(fz.frizDubina || 65)} mm (š × v × d), mesto za njega ${m(fz.sirina - (fz.frizRam ? 2 * D : 0))} × ${m(Math.ceil(v + 3))} mm (š × v)`); }   // mesto između deko maski, 30 mm iznad
    // uređaji uneti po šifri (mere pronađene po modelu), mere u mm
    const d = cm => cm ? String(Math.round(cm * 10)) : "?";
    for (const u of (o.uredjajiSifre || [])) if (u && u.sifra) uredjaji.push(`${u.oznaka || u.vrsta}: ${u.proizvodjac ? u.proizvodjac + " " : ""}${u.sifra}` + (u.sirinaCm ? ` – ${d(u.sirinaCm)} × ${d(u.visinaCm)} × ${d(u.dubinaCm)} mm` : "") + (u.nisaSirinaCm ? `, niša ${d(u.nisaSirinaCm)} × ${d(u.nisaVisinaCm)} × ${d(u.nisaDubinaCm)} mm` : ""));
    // Napomene za izradu (radionica)
    const napomeneIzrade = [...(ledOpis ? [ledOpis.izrada] : []), ...napRadna];
    if (Math.abs(STANDARD.nogice - 10) > 0.05) napomeneIzrade.push(`Cokla je ${Math.round(STANDARD.nogice * 10)} mm: nogice moraju biti te visine (u cenovniku je nogica 100 mm). Donji korpus je ${Math.round(STANDARD.donjiVisina * 10)} mm.`);
    // stubovi: radna ploča se useca tačno oko stuba; gornji elementi i korpusi ga zaobilaze
    [...(plan.praznine || []), ...plan.elementi.filter(e => e.tip === "DONJI")].filter(p => p.stub).map(p => ({ ...p, sirina: p.stubSirina ?? p.sirina, x: p.stubX ?? p.x })).forEach(p => napomeneIzrade.push(`Stub ${Math.round(p.sirina * 10)}×${Math.round(p.stubDubina * 10)}mm (${p.zid === "B" ? "zid B" : p.zid === "C" ? "zid C" : "zid A"}, od ${Math.round(p.x * 10)}mm): ${p.prekidRadne ? "radna ploča se prekida kod stuba" : `radna ploča se useca tačno oko stuba (izrez ${Math.round(p.sirina * 10)}×${Math.round(p.stubDubina * 10)}mm)`}${plan.elementi.some(e => e.boks && (e.zid || "A") === (p.zid || "A") && e.x < p.x + p.sirina && e.x + e.sirina > p.x) ? ", a isto tako i deko maska ispod bokseva" : ""}; deko maske korpusa su na 10 mm od stuba` + (p.maska ? `; ispred stuba deko maska ${Math.round(p.sirina * 10)}mm sa coklom.` : ".")));
    for (const z of plan.zidovi || []) for (const e of z.donjiRed) if (e.plocaX) { const k = komadiRadne(z).find(([a, b]) => a < e.plocaX.x + 0.5 && b > e.plocaX.x + e.plocaX.w - 0.5); napomeneIzrade.push(`${e.masina || (z.donjiRed.some(q => q.masina && q.x < e.plocaX.x + e.plocaX.w - 1 && q.x + q.sirina > e.plocaX.x + 1)) ? `${(plitkaPloca(plan) || {}).t || ""} U uputstvu ploče i mašine proveriti dubinu ugradnje i da li smeju jedna iznad druge.` : "Ploča za kuvanje je usečena u radnu ploču: ispod nje ostaviti prostor i vazduh po uputstvu, a ako prelazi preko bočne stranice korpusa, stranicu useći."}${k ? ` Ploča širine ${Math.round(e.plocaX.w * 10)} mm: ${Math.round((e.plocaX.x - k[0]) * 10)} mm od leve i ${Math.round((k[1] - e.plocaX.x - e.plocaX.w) * 10)} mm od desne ivice radne ploče.` : ""}`); }
    const po = plan.opcije || {}, strujaFaza = o.strujaFaza || po.strujaFaza, ledDovod = o.ledDovod || po.ledDovod;
    if (strujaFaza) napomeneIzrade.push(strujaFaza === "tro" ? "Struja za ploču: trofazni priključak 400 V (ploča pune snage)." : strujaFaza === "mono" ? "Struja za ploču: monofazni priključak 230 V – ploča do 7,4 kW (proveriti osigurač)." : "Struja za ploču: vrsta priključka nije poznata – proveriti na licu mesta.");
    if (ledDovod && ledDovod !== "nema") napomeneIzrade.push(ledDovod === "prekidac" ? "LED trake ispod gornjih: postoji dovod iznad pločica sa prekidačem – LED se vezuje na prekidač." : "LED trake ispod gornjih: dovod iznad pločica bez prekidača – LED sa senzorom ili daljinskim.");
    plan.elementi.filter(e => e.kolona).forEach(e => napomeneIzrade.push(`${e.naziv}: stub od poda do plafona (vrh ${Math.round((STANDARD.nogice + e.visina) * 10)}mm) – tri korpusa: ` + e.delovi.map(d => `${d.naziv.replace(/^Stub – /, "")} ${Math.round(d.visina * 10)}mm`).join(", ") + `. Niše: ${[e.rerna && `rerna ${NISA_STUB * 10}mm`, e.mikrotalasna && `mikrotalasna ${((e.delovi[1] || {}).nisaMikro || NISA_MIKRO) * 10}mm`].filter(Boolean).join(", ")}; korpus sa nišama bez leđa (vazduh).`));
    if ((plan.opcije || {}).popupSuko) { const m = mestoPopup(plan), k = m && komadiRadne(m.z).find(([a, b]) => a < m.x && b > m.x); napomeneIzrade.push(m ? `Pop-up šuko je iznad korpusa „${m.e.naziv}“ (${m.z.naziv}): otvor u radnoj ploči po šablonu proizvođača${k ? `, sredina ${Math.round((m.x - k[0]) * 10)} mm od leve i ${Math.round((k[1] - m.x) * 10)} mm od desne ivice radne ploče` : ""}. Dovod struje je na zidu iza tog korpusa.${popupSmeta(m.e, plan.opcije.popupVrsta) ? " ⚠ Vertikalni pop-up " + popupSmeta(m.e, plan.opcije.popupVrsta) + "." : ""}` : "⚠ Pop-up šuko: korpus iznad koga stoji još nije izabran."); }
    for (const [k, t] of [["ploca", "Otvor za ploču za kuvanje u radnoj ploči"], ["sudopera", "Otvor za sudoperu u radnoj ploči"], ["aspirator", "Mera aspiratora u niši gornjeg korpusa"]]) if (!(k === "sudopera" && sI) && NS[k] && NS[k].u !== false && NS[k].s && NS[k].d) napomeneIzrade.push(`${t}: ${NS[k].s} × ${NS[k].d} mm (š × d, proveriti po šablonu uređaja).`);
    (plan.zidovi || []).forEach(z => { const g = z.gornjiRed.filter(x => x.iznadProzora); if (!g.length) return;
        napomeneIzrade.push(`Prozor (${z.naziv}): gornji korpusi pored prozora staju 20mm od bočne strane prozora; iznad prozora ${g.length > 1 ? g.length + " korpusa" : "korpus"} ${g.map(x => `${Math.round(x.sirina * 10)}×${Math.round(x.visina * 10)}mm`).join(" + ")}, 20mm iznad prozora.`
            + (g.some(x => x.bezAspiratora) ? " Ploča za kuvanje je ispod prozora – nema mesta za gornji aspirator (predlog: aspirator u ploči ili zidni pored prozora)." : "")); });
    plan.elementi.filter(e => e.aspirator && e.tip === "GORNJI").forEach(e => { const dp = dekoPolica(e), st = stubAspiratora(e), mm = v => String(Math.round(v * 100) / 10).replace(".", ",");
        if (imaNisuA(e)) napomeneIzrade.push(`Gornji za aspirator ${mm(e.sirina)}mm: podnica je podignuta ${ASP_NISA * 10}mm od donje ivice (niša za aspirator, proveriti visinu motora). Otvor Ø130mm za crevo F120 kroz podnicu i vrh${dp ? `, iza deko police (iza nje ima ${mm(dp.iza)}mm)` : st ? `, na sredini stuba (sredina ${mm(STUB_UNUTRA / 2)}mm od zadnje ivice)` : policeAspiratora(e) ? " i kroz police" : ""}.`);
        if (st) { napomeneIzrade.push(`Stub oko creva aspiratora: unutra ${STUB_UNUTRA * 10} × ${STUB_UNUTRA * 10}mm. Prednja ploča ${mm(STUB_UNUTRA)} × ${mm(st.h)}mm stoji između dve bočne ${mm(st.dub)} × ${mm(st.h)}mm i šrafi se kroz bočne.${st.n ? ` Police (${st.n}) imaju pozadi na sredini usek ${mm(st.usek[1] - st.usek[0])} × ${mm(st.usek[2])}mm, radi se na CNC-u glodalom Ø${mm(2 * glodaloR())}mm. Zazor oko stuba je ${mm(zazorStuba())}mm, jer u uglu useka ostaje radijus ${mm(glodaloR())}mm (crtež i DXF: „Usečene ploče“).` : ""}`);
            if (plan.elementi.some(x => x.led)) napomeneIzrade.push("Preporuka: LED napajanje i spojeve smestiti u korpus aspiratora, pored stuba, zbog pristupačnosti (vidi se čim se otvore vrata)."); }
        if (dp) { napomeneIzrade.push(`Deko polica za aspirator: ploča ${mm(dp.w)} × ${mm(dp.h)}mm uvučena ${ASP_POLICA * 10}mm od prednje ivice, srednja vertikala i ${2 * dp.n} police se šrafe otpozadi pre ugradnje. Umetak ima 0,5mm zazora ukrug i ugrađuje se ceo, posle montaže aspiratora i creva.`);
        if (plan.elementi.some(x => x.led)) napomeneIzrade.push("Preporuka: LED napajanje i spojeve smestiti u korpus aspiratora, iza deko police, zbog pristupačnosti (umetak se vadi)."); }
        if (!imaNisuA(e)) napomeneIzrade.push(`Gornji za aspirator ${Math.round(e.sirina * 10)}mm: otvor Ø130mm za crevo aspiratora F120 kroz policu i gornju horizontalu (iznad motora aspiratora).`); });
    return { table: o.table || [],
        ledOpis, stavke: st, nabavkaOkova: spisakNabavke(okov), nemaCene, uredjaji, napomeneIzrade,
        cokla: coklaM, lajsna: { m: Math.round(lajsnaM) / 100, komada: lajsnaKom }, povrsine: { korpusM2, frontDonjiM2, frontGornjiM2, ledjaM2, korpusKant, frontKant, dekoKant, radnaM, ledM: plan.elementi.reduce((a, e) => a + (e.led ? e.ledM * e.kol : 0), 0) },
        materijal, procenat, izrada, km, prevoz, dodatno, izradaProjekta, ukupno, kurs, ukupnoEur: kurs ? ukupno / kurs : null, uvecanje: uv * 100, fin,
        raspon: [Math.round(ukupno * 0.95 / 1000) * 1000, Math.round(ukupno * 1.15 / 1000) * 1000]
    };
}

// ---------- ➕ Ručno dodate ploče (krojna lista → „Dodaj ploču“, traženo 24.12.): ulaze u krojnu listu i u cenu (ploča i traka), isto za sve vrste projekata ----------
// ceneOpcije.dodatePloce: [{ id, naziv, dz: dezen, duzina, sirina (cm, dužina je u pravcu goda), kom, kant: { d1, d2, s1, s2 }, napomena }]
export const cenaTrake = (ime, KN = {}) => { const n = String(ime || "").toLowerCase(); return /pvc/.test(n) ? (KN.pvc || 100) : /42/.test(n) ? (KN.abs242 || 400) : /\b1\s*[\/x]\s*22\b/.test(n) ? (KN.abs122 || 150) : (KN.abs || 200); };
// redovi krojne liste; isti dezen i debljina koji su već u projektu idu na istu tablu
export function redoviDodatih(ploce, lista = [], imeDezena = d => d.n) {
    return (ploce || []).filter(x => x && x.dz && x.duzina > 0 && x.sirina > 0 && x.kom > 0).map(x => {
        const d = x.dz, deb = (Number(d.d) || 18) / 10, ime = `${d.s} ${imeDezena(d)}`, mog = (lista || []).filter(r => !r.radna && !/radna plo/i.test(r.materijal || "") && Math.abs((Number(r.debljina) || 1.8) - deb) < 0.1);
        const ist = mog.find(r => r.materijal === ime) || mog.find(r => String(r.materijal || "").startsWith(d.s + " "));
        return { element: "Dodato ručno", naziv: x.naziv || "Dodata ploča", kratko: x.naziv || "Dodata ploča", sifra: d.s, nazivMat: imeDezena(d), materijal: ist ? ist.materijal : ime, kom: x.kom, kol: x.kom, duzina: x.duzina, sirina: x.sirina, debljina: deb,
            kant: Object.fromEntries(Object.entries(x.kant || {}).filter(([, v]) => v)), grain: ["D", "K", "T"].includes(d.v) ? 1 : 0, dodata: x.id, ...(x.napomena ? { napomena: x.napomena } : {}) };
    });
}
export const saDodatim = (lista, o = {}, imeDezena) => (o.dodatePloce || []).length ? [...(lista || []), ...redoviDodatih(o.dodatePloce, lista, imeDezena)] : lista;
// stavke cene: m² po dezenu (sa otpadom, pa se kao i ostale preračunaju po tablama) i metri po traci
export function dodajDodatePloce(st, o = {}) {
    const rucne = o.ceneRucne || {}, cenaIz = (naziv, c) => rucne[naziv] != null && rucne[naziv] !== "" && Number(rucne[naziv]) >= 0 ? Number(rucne[naziv]) : c, r2 = v => Math.round(v * 100) / 100;
    const ploce = new Map(), trake = new Map();
    for (const x of redoviDodatih(o.dodatePloce)) {
        const d = o.dodatePloce.find(q => q.id === x.dodata).dz, k = d.s + "|" + d.n, z = ploce.get(k) || { d, m2: 0 };
        z.m2 += x.duzina * x.sirina * x.kom / 10000; ploce.set(k, z);
        for (const [s, ime] of Object.entries(x.kant)) { const kt = ime + "|" + d.s, t = trake.get(kt) || { ime, s: d.s, m: 0 }; t.m += (s[0] === "d" ? x.duzina : x.sirina) * x.kom / 100; trake.set(kt, t); }
    }
    for (const { d, m2 } of ploce.values()) { const kol = m2 * (1 + OTPAD), c = cenaIz(d.n, d.j === "tabla" && d.tabla ? d.c / (d.tabla[0] * d.tabla[1] / 1e6) : d.c) || 0; st.push({ grupa: "Ploče", naziv: `Dodate ploče: ${d.n}`, kol: r2(kol), jed: "m²", cena: c, iznos: kol * c, sifra: d.s }); }
    for (const t of trake.values()) { const c = cenaIz(t.ime, cenaTrake(t.ime, o.kant)), ima = st.find(s => s.grupa === "Kant" && s.naziv === t.ime && s.sifra === t.s && s.cena === c);
        if (ima) { ima.kol = r2(ima.kol + t.m); ima.iznos += t.m * c; } else st.push({ grupa: "Kant", naziv: t.ime, kol: r2(t.m), jed: "m", cena: c, iznos: t.m * c, sifra: t.s }); }
}

// Kraj obračuna (isti za kuhinju i spoljni projekat) – po principu obračuna naplate:
// Finansije 1–8: pločasti materijali sa kantom (auto ili ručno), zbir okova (+%, auto ili ručno), staklo, metal, plastifikacija, tapacirani, izrada projekta, prevoz (auto iz km i spratova ili ručno).
// Zarada (%) se računa na materijal (pločasti + okov + staklo, metal, plastifikacija, tapacirani); prevoz i izrada projekta su bez zarade.
// Ručni iznos važi svuda (ekran, ponuda, PDF-ovi): stavke grupe se srazmerno preračunaju da im zbir bude upisani iznos.
// Radna ploča dolazi u komadu od 4 m; prodaje se pola (2 m) ili cela. Sve dužine kuhinje se saberu, pa se zaokruži naviše na pola ploče:
// 3,5 m → 1 ploča (4 m), 4,5 m → 1,5 ploča (6 m) – pravilo korisnika 21.12.
export const RADNA_KOMAD = 4;
export const naplataRadne = m => m > 0 ? Math.ceil(m / (RADNA_KOMAD / 2) - 1e-9) * (RADNA_KOMAD / 2) : 0;
export const opisRadne = m => { const n = naplataRadne(m), br = v => String(Math.round(v * 100) / 100).replace(".", ","); return `${br(m)} m → naplata ${br(n / RADNA_KOMAD)} × ploča od ${RADNA_KOMAD} m`; };
// Stvarni komadi iz nacrta (cm) se slažu na ploče od 4100 mm sa rezom testere; svaka ploča se naplaćuje kao pola (2050 mm) ili cela (traženo 23.12.).
// Komad duži od ploče se nastavlja. Traži se raspored sa najmanjom naplatom. Vraća { m: naplata u metrima, ploce: [{ komadi, pola }], duzina }
let RADNA_DUZ = 410;
export const postaviRadnuDuz = mm => { RADNA_DUZ = Number(mm) >= 1000 ? Number(mm) / 10 : 410; postaviNajRadnu(RADNA_DUZ - 2 * OKRAJAK); };
export function sloziRadnu(duzine) {
    const L = RADNA_DUZ - 2 * OKRAJAK, POLA = RADNA_DUZ / 2 - 2 * OKRAJAK, kom = [], T = 0.051;   // krajcovanje sa oba kraja: od 4100 ostaje 4080, od pola ploče 2030 (traženo 23.12.)
    for (let d of duzine) { d = Math.round(d * 100) / 100; if (!(d > 0)) continue; while (d > L + T) { kom.push(L); d = Math.round((d - L) * 100) / 100; } if (d > 0.5) kom.push(d); }
    kom.sort((a, b) => b - a);
    const cena = z => z <= POLA + T ? 1 : 2; let naj = null, koraka = 0;
    const trazi = (i, pl) => { const c = pl.reduce((s, p) => s + cena(p.z), 0); if (naj && c >= naj.c || koraka++ > 60000) return; if (i === kom.length) { naj = { c, pl: pl.map(p => ({ z: p.z, k: [...p.k] })) }; return; }
        const vid = new Set(); for (const p of pl) { const z = p.z + REZ + kom[i], kl = Math.round(p.z * 100); if (z > L + T || vid.has(kl)) continue; vid.add(kl); const pre = p.z; p.z = z; p.k.push(kom[i]); trazi(i + 1, pl); p.k.pop(); p.z = pre; }
        pl.push({ z: kom[i], k: [kom[i]] }); trazi(i + 1, pl); pl.pop(); };
    trazi(0, []);
    return { m: (naj ? naj.c : 0) * RADNA_KOMAD / 2, duzina: kom.reduce((a, b) => a + b, 0) / 100, ploce: (naj ? naj.pl : []).map(p => ({ komadi: p.k, pola: cena(p.z) === 1 })) };
}
export const opisSlozeneRadne = r => { const br = v => String(Math.round(v * 100) / 100).replace(".", ","), mm = v => Math.round(v * 10); return `${br(r.duzina)} m → naplata ${br(r.m / RADNA_KOMAD)} × ploča od ${br(RADNA_DUZ / 100)} m: ${r.ploce.map((p, i) => `${i + 1}. ${p.pola ? "pola" : "cela"} (${p.komadi.map(mm).join(" + ")})`).join(", ")}`; };
export const PROCENTI_ZARADE = [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100];
export function zavrsiObracun(st, o = {}) {
    // ručni iznosi (ploče, okov, prevoz) važe samo za kupca: obračun je uvek stvaran, a cena za kupca ide uz njega (fin.kupac)
    const imaRucno = ["rucnoPlocasti", "rucnoOkov", "rucnoPrevoz"].some(k => o[k] != null && o[k] !== "" && isFinite(Number(o[k])));
    const samo = !!o.samoProjekat, nacrt = o.nacrt || null;           // samo projekat: kupac plaća nacrt, bez nameštaja
    let kupac = null;
    if (imaRucno && !o.zaKupca && !samo) { const k = zavrsiObracun(st.map(s => ({ ...s })), { ...o, zaKupca: true }); kupac = { ukupno: k.ukupno, materijal: k.materijal, izrada: k.izrada, prevoz: k.prevoz, fin: k.fin }; o = { ...o, rucnoPlocasti: null, rucnoOkov: null, rucnoPrevoz: null }; }
    if (o.table) primeniTable(st, o.table);                         // ploče po broju tabli 2800 × 2070 (višak > pola table se ne naplaćuje)
    dodajFinansije(st, o);                                          // uvećanje okova i ostali materijali (staklo, metal, …)
    // Uvećanje cene (podešavanja): na ukupnu cenu ili samo na materijal; kupac vidi samo konačne iznose
    const uv = Math.min(100, Math.max(0, Number(o.uvecanje) || 0)) / 100, naMat = o.uvecanjeNa === "materijal";
    if (uv) st.forEach(s => { s.cena *= 1 + uv; s.iznos *= 1 + uv; });
    const k2 = uv && !naMat ? 1 + uv : 1;                            // ukupno: uvećavaju se i prevoz i dodatno
    const jePlocasti = s => s.grupa !== "Okov" && s.grupa !== "Ostali materijali";
    const zbirG = f => st.filter(f).reduce((a, s) => a + s.iznos, 0);
    const postavi = (f, rucno, naziv, grupa) => {                   // ručni iznos grupe: srazmerno preračunate stavke
        const auto = zbirG(f), v = Number(rucno);
        if (rucno == null || rucno === "" || !isFinite(v) || Math.abs(v - auto) < 0.5) return auto;
        if (auto > 0) { const k = v / auto; st.filter(f).forEach(s => { s.cena *= k; s.iznos *= k; s.rucno = true; }); }
        else if (v > 0) st.push({ grupa, naziv, kol: 1, jed: "pauš.", cena: v, iznos: v, rucno: true });
        return auto;
    };
    const autoPlocasti = postavi(jePlocasti, o.rucnoPlocasti, "Pločasti materijali sa kantom", "Ploče");
    const autoOkov = postavi(s => s.grupa === "Okov", o.rucnoOkov, "Okov", "Okov");
    const materijal = samo ? 0 : st.reduce((a, s) => a + s.iznos, 0);
    const procenat = Math.min(100, Math.max(20, Math.round((o.procenat ?? 30) / 5) * 5));
    const izrada = materijal * procenat / 100;
    const km = o.km || 0;
    const autoPrevoz = (km * 2 * (Number(o.prevozDinKm) || PREVOZ_DIN_KM) + (o.sprat || 0) * (o.spratCena || 0)) * k2;   // prevoz = put + spratovi bez lifta
    const prevoz = samo ? 0 : o.rucnoPrevoz != null && o.rucnoPrevoz !== "" && isFinite(Number(o.rucnoPrevoz)) ? Number(o.rucnoPrevoz) : autoPrevoz;
    const dodatno = samo ? 0 : (Number(o.dodatno) || 0) * k2;
    const izradaProjekta = (Number(o.izradaProjekta) || 0) * k2 + (nacrt ? nacrt.iznos : 0);      // izrada projekta: ranije upisan iznos + nacrt po satima (bez zarade i uvećanja)
    const ukupno = materijal + izrada + prevoz + dodatno + izradaProjekta;
    const kurs = Number(o.kurs) || 0;
    const ost = n => zbirG(s => s.grupa === "Ostali materijali" && s.naziv === n);
    const fin = { plocasti: zbirG(jePlocasti), okov: zbirG(s => s.grupa === "Okov"), staklo: ost("Staklo i ogledala"), metal: ost("Metalne konstrukcije"), plast: ost("Plastifikacija"),
        tapacirani: ost("Tapacirani elementi"), izradaProjekta, prevoz, dodatno, autoPlocasti, autoOkov, autoPrevoz };
    if (samo) for (const k of ["plocasti", "okov", "staklo", "metal", "plast", "tapacirani", "autoPlocasti", "autoOkov", "autoPrevoz"]) fin[k] = 0;
    fin.samoProjekat = samo; fin.nacrt = nacrt;
    fin.ostalo = fin.staklo + fin.metal + fin.plast + fin.tapacirani + prevoz + dodatno + izradaProjekta;
    fin.materijalZbirno = fin.plocasti + fin.okov + fin.ostalo;      // materijal zbirno bez zarade (kao u obračunu naplate)
    if (kupac && Math.abs(kupac.ukupno - ukupno) >= 1) fin.kupac = kupac;
    return { materijal, procenat, izrada, km, prevoz, dodatno, izradaProjekta, ukupno, kurs, uv, fin };
}
// ✏️ Izrada nacrta (28.12.): sati nacrta, merenje i put po gradu × satnica + gorivo i ispravke; van Kragujevca se dodaje vreme puta tamo i nazad.
export const NACRT = { nacrtSati: 1, nacrtSatnica: 1500, nacrtMerenje: 2, nacrtGrad: 1, nacrtGorivo: 1000, nacrtBrzina: 80 }, NACRT_GRAD_KM = 15;   // do 15 km se računa kao grad
export function cenaNacrta(co = {}, km = null) {
    const v = k => co[k] != null && co[k] !== "" && isFinite(Number(co[k])) ? Math.max(0, Number(co[k])) : NACRT[k], S = v("nacrtSatnica"), dolazak = co.nacrtDolazak !== false;
    const red = (kljuc, naziv, sati) => ({ kljuc, naziv, sati, iznos: Math.round(sati * S) }), redovi = [red("nacrt", "Izrada nacrta", v("nacrtSati"))];
    const van = dolazak && Number(km) > NACRT_GRAD_KM;
    if (dolazak) { redovi.push(red("merenje", "Merenje", v("nacrtMerenje")), red("grad", "Put po gradu", v("nacrtGrad")), { kljuc: "gorivo", naziv: "Gorivo i ispravke", iznos: Math.round(v("nacrtGorivo")) });
        if (van) redovi.push(red("put", "Put van Kragujevca", Number(km) * 2 / (v("nacrtBrzina") || NACRT.nacrtBrzina))); }
    return { redovi, dolazak, van, km: van ? Number(km) : 0, iznos: redovi.reduce((a, r) => a + r.iznos, 0) };
}
// Iz obračuna naplate (🛠 u koraku 6): uvećanje okova u % i ostali materijali (paušalni iznosi) – ulaze u osnovicu za izradu (zaradu)
export function dodajFinansije(st, o = {}) {
    // uvećanje pločastih i kant trake u % (kao kod okova, traženo 21.12.): posebna stavka u svojoj grupi
    const plocProc = Number(o.plocProc) || 0, kantProc = Number(o.kantProc) || 0;
    if (plocProc > 0) { const zb = st.filter(s => s.grupa === "Ploče" || s.grupa === "Radna ploča").reduce((a, s) => a + s.iznos, 0); if (zb > 0) st.push({ grupa: "Ploče", naziv: `Uvećanje pločastih (${plocProc} %)`, kol: 1, jed: "pauš.", cena: zb * plocProc / 100, iznos: zb * plocProc / 100 }); }
    if (kantProc > 0) { const zb = st.filter(s => s.grupa === "Kant").reduce((a, s) => a + s.iznos, 0); if (zb > 0) st.push({ grupa: "Kant", naziv: `Uvećanje kant trake (${kantProc} %)`, kol: 1, jed: "pauš.", cena: zb * kantProc / 100, iznos: zb * kantProc / 100 }); }
    const okovProc = Number(o.okovProc) || 0;
    if (okovProc > 0) { const zb = st.filter(s => s.grupa === "Okov").reduce((a, s) => a + s.iznos, 0); if (zb > 0) st.push({ grupa: "Okov", naziv: `Uvećanje okova (${okovProc} %)`, kol: 1, jed: "pauš.", cena: zb * okovProc / 100, iznos: zb * okovProc / 100 }); }
    for (const [k, naziv] of [["staklo", "Staklo i ogledala"], ["metal", "Metalne konstrukcije"], ["plast", "Plastifikacija"], ["tapacirani", "Tapacirani elementi"]]) {
        const v = Number(o[k]) || 0; if (v > 0) st.push({ grupa: "Ostali materijali", naziv, kol: 1, jed: "pauš.", cena: v, iznos: v });
    }
}
// Dužina puta (km) od Kragujevca do lokacije – javni servis za rute (OSRM). Šalju se samo koordinate.
export async function kmPutem(od, doLok) {
    const url = `https://router.project-osrm.org/route/v1/driving/${od.lon},${od.lat};${doLok.lon},${doLok.lat}?overview=false`;
    const r = await fetch(url);
    if (!r.ok) throw new Error("servis za rute nije dostupan (" + r.status + ")");
    const j = await r.json();
    if (!j.routes || !j.routes[0]) throw new Error("put nije pronađen");
    return Math.round(j.routes[0].distance / 100) / 10;
}
// za proveru i spisak delova
export { delovi, frontovi };
