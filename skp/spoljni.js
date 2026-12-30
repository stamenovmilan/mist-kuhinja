// Projekat „Iz SketchUp-a / CSV“: kuhinja nacrtana ručno u SketchUp-u ili krojna lista iz OpenCutList-a (CSV).
// Delovi → ploče (m² po materijalu, sa otpadom), kant (m po kant traci), okov po pravilima prepoznavanja (kao obračun naplate).
// delovi: [{ naziv, element, kol, duzina, sirina, debljina (cm), materijal, kant: { d1, d2, s1, s2 } }]
import { OTPAD, zavrsiObracun, saDodatim, dodajDodatePloce, cenaTrake, pushKlizaci, BARSKI, sloziRadnu, opisSlozeneRadne } from "./obracun.js";
import { deloviSlobodnih } from "./slobodan.js";
import { HVAT, OPIS_KOSINE, GEROVANJE, sirinaKomada } from "./hvat.js";
import { OP, golaUOkov, artikalRuciceMasine, brojSarki, snaleCokle, okovMontaze, primeniLed, primeniSpoj, BEZ_CENE, samoBarski, spisakNabavke, dihtKom, postojeciKlizac } from "./okov.js";

// ---------- Pravila prepoznavanja okova po nazivu dela (⚙ Podešavanja → Pravila okova) ----------
export const PRAVILA_OSNOVNA = {
    side: { keyword: "bocna|stranica" },                        // bočne stranice: dve = jedan korpus (šrafovi po korpusu, opšta pravila); više reči: razdvojiti sa |
    front: { keyword: "front|vrata|klapna" },                   // front: šarke po visini vrata i šrafovi 3,5×16 (front fioke, slepi, mašine: bez šarki)
    drawer: { keyword: "fioka bocna|bocna stranica", divisor: 2 },   // bočnica fioke: klizač (par = 2 bočnice), šrafovi po fioci
    shelf: { keyword: "polica" },                       // polica: pinovi
    sink: { keyword: "sudoper" },                                // sudopera: silikon
    bottom: { keyword: "dno donji|podnica" },           // dno donjeg (MiSt: podnica): nogice
    wallBottom: { keyword: "dno viseci" },            // dno visećeg: nosači, šrafovi 6×80, tiple (MiSt: „dno“ u grupi Gornji / Boks)
    aspirator: { keyword: "aspirator" }                          // aspirator: crevo
};
// pinova po polici, nogica i nosača po komadu: opšta pravila (okov.js), osim kad je ovde upisano drugačije samo za uvučene projekte
export const OPIS_PRAVILA = [
    ["side", "Bočna stranica: dve stranice = jedan korpus", [["keyword", "Traženi tekst"]]],
    ["front", "Front: šarke po visini vrata", [["keyword", "Traženi tekst"]]],
    ["drawer", "Bočnica fioke: klizači i šrafovi", [["keyword", "Traženi tekst"], ["divisor", "Bočnica po fioci"]]],
    ["shelf", "Police: pinovi", [["keyword", "Traženi tekst"], ["pins", "Pinova po polici"]]],
    ["sink", "Sudopera: silikon", [["keyword", "Traženi tekst"]]],
    ["bottom", "Donje dno: nogice", [["keyword", "Traženi tekst"], ["legs", "Nogica po komadu"]]],
    ["wallBottom", "Dno visećeg: nosači i šrafovi", [["keyword", "Traženi tekst"], ["factor", "Količina po komadu"]]],
    ["aspirator", "Aspirator: crevo", [["keyword", "Traženi tekst"]]]
];
const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/^﻿/, "").trim().toLowerCase();
const sadrzi = (t, p) => String(p || "").split("|").some(x => { const q = norm(x); return !!q && norm(t).includes(q); });   // više reči: „vrata|klapna“
const broj = s => { const m = String(s ?? "").replace(",", ".").match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : 0; };

// ---------- CSV (OpenCutList izvoz ili krojna lista iz MiSt Kuhinja), separator ; ili , ----------
export function deloviIzCsv(tekst) {
    const linije = String(tekst).replace(/^﻿/, "").split(/\r?\n/).filter(l => l.trim());
    const sep = (linije[0] || "").split(";").length >= (linije[0] || "").split(",").length ? ";" : ",";
    const red = l => { const c = []; let cur = "", q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { c.push(cur); cur = ""; } else cur += ch; } c.push(cur); return c.map(x => x.trim()); };
    const rows = linije.map(red);
    const h = rows.findIndex(r => r.some(c => /^(naziv|name)/.test(norm(c))));
    if (h < 0) throw new Error("u fajlu nema kolone „Naziv“ (krojna lista iz OpenCutList-a)");
    const H = rows[h].map(norm), nadji = (...p) => H.findIndex(x => p.some(q => x.startsWith(q)));
    const iN = nadji("naziv", "name"), iK = nadji("kol", "kom", "qty", "quantity", "count"), iD = nadji("duz", "length", "duž"), iS = nadji("sir", "width", "šir"), iT = nadji("deb", "thick");
    const iM = nadji("materijal", "material"), iE = nadji("element", "parent", "instanc");
    const ivice = H.map((x, i) => /kant|edge|ivica/.test(x) ? i : -1).filter(i => i >= 0).slice(0, 4);   // kant: dužina 1, dužina 2, širina 1, širina 2 (redom)
    const novi = H.findIndex(x => x.startsWith("kant duzina (kom)")) >= 0;                 // krojna lista MiSt: broj ivica + vrsta kanta po meri
    const iDb = H.findIndex(x => x.startsWith("kant duzina (kom)")), iDk = H.findIndex(x => x === "kant duzina"), iSb = H.findIndex(x => x.startsWith("kant sirina (kom)")), iSk = H.findIndex(x => x === "kant sirina");
    if (iN < 0 || iK < 0) throw new Error("nema kolone za naziv ili količinu");
    const mm = v => broj(v) / 10;                               // CSV je u mm, aplikacija u cm
    return rows.slice(h + 1).map(c => {
        const kant = {};
        if (novi) { const dv = String(c[iDk] || "").split(" / "), sv = String(c[iSk] || "").split(" / "); for (let i = 0; i < broj(c[iDb]); i++) kant["d" + (i + 1)] = dv[i] || dv[0]; for (let i = 0; i < broj(c[iSb]); i++) kant["s" + (i + 1)] = sv[i] || sv[0]; }
        else ["d1", "d2", "s1", "s2"].forEach((k, j) => { const v = ivice[j] >= 0 ? c[ivice[j]] || "" : ""; if (v && v !== "-" && v !== "–") kant[k] = v; });
        return { naziv: c[iN] || "", element: iE >= 0 ? c[iE] || "" : "", kol: broj(c[iK]), duzina: iD >= 0 ? mm(c[iD]) : 0, sirina: iS >= 0 ? mm(c[iS]) : 0, debljina: iT >= 0 ? mm(c[iT]) : 1.8, materijal: iM >= 0 ? c[iM] || "" : "", kant };
    }).filter(d => d.naziv && d.kol > 0 && !norm(d.naziv).includes("ivice"));
}

// ---------- Spojeni delovi: debljina 36 mm = dve iverice od 18 mm slepljene ----------
// Krojna lista: 2 komada × 18 mm sa napomenom „SPOJITI“. Kant: ivice koje u modelu imaju kant dobijaju ABS 2/42 u dezenu iverice
// (kantuje se posle spajanja, pa se računa jednom po spojenom delu).
export const jeOgledalo = d => /mirror|ogledal/i.test(String(d.materijal || ""));   // materijal „Mirror“ iz SketchUp-a: posebna stavka, ne kroji se
export const jePloca = d => !jeOgledalo(d) && !(Number(d.debljina) > 6) && !(!d.materijal && !Object.values(d.kant || {}).some(v => /pvc|abs/i.test(v)));   // zid, pod, prostorija (debelo, bez materijala ploče) nisu ploče
export const jeSpojen = d => Math.abs((Number(d.debljina) || 0) - 3.6) < 0.15;
export const kant242 = mat => { const s = String(mat || "").split(" - ")[0].trim(); return s ? s + " ABS 2/42" : "ABS 2/42"; };   // isti naziv kao u SketchUp-u: „šifra ABS 2/42“
const kantSpojenog = d => { const k = {}; for (const [i, v] of Object.entries(d.kant || {})) if (v) k[i] = v; return k; };   // traka tačno iz nacrta (boja i vrsta)
// donja (skrivena) ploča spoja u drugom dezenu (d.donja = naziv materijala iz projekta); prazno = obe ploče su isti dezen
export const donjaPloca = d => jeSpojen(d) && d.donja && d.donja !== d.materijal ? d.donja : "";
export const NAPOMENA_SPOJENO = "SPOJITI po 2 kom (2×18 = 36 mm), kant posle spajanja";
// god po crvenoj osi komada iz SketchUp-a (gx, kao OpenCutList): kad leži po kraćoj strani, dužina i širina (i trake) se zamene – dužina je uvek u pravcu goda
// gxR = pravac koji je korisnik okrenuo u aplikaciji (↻), gxV = široki front koji stoji uspravno (klapna, front fioke, boks): god ide uspravno, po kraćoj meri (traženo 24.12.), gx = crvena osa iz SketchUp-a
export const godS = d => !!d && (d.gxR || d.gxV || d.gx) === "s";
const SIROK_FRONT = n => { const t = String(n || "").replace(/\([^)]*\)/g, ""); return /front|klapn|vrata/i.test(t) && !/bočn|bocn|zadnj|dno|leđ|ledj|mask|lajsn|cokl|korpus/i.test(t); };
export function postaviGod(p) {
    if (!p || p.zakljucano || !Array.isArray(p.delovi) || !p.delovi.length) return p;
    const kl = d => [d.naziv + (d.raz ? "¦" + d.raz : ""), Math.round(d.duzina * 10), Math.round(d.sirina * 10), Math.round(d.debljina * 10)].join("|"), p3 = (p.skice && p.skice.p3) || [], po = new Map(p.delovi.map(d => [kl(d), d])), uspravno = new Map();
    // gxS: ploča iz Konfirmatora – njena crvena osa JE god iz aplikacije, pa se ništa ne pretpostavlja (30.12.)
    for (const x of p3) { if (x.gxS) { uspravno.set(x.k, ""); continue; } const t = String(x.k).split("|"); if (!SIROK_FRONT(t.slice(0, -3).join("|"))) continue;
        const z = [...(x.p || []), ...Object.values(x.iv || {})].flat().map(q => q[2]); if (!z.length) continue;
        const [a, b] = x.m ? x.m.map(Number) : t.slice(-3).map(v => v / 10), v = Math.max(...z) - Math.min(...z);
        if (Math.abs(v - b) < 0.3 && a - b > 0.3) uspravno.set(x.k, "s"); else if (!uspravno.has(x.k)) uspravno.set(x.k, ""); }
    for (const d of p.delovi) { const u = uspravno.get(kl(d)), s = u === undefined ? !p3.length && !d.gxS && SIROK_FRONT(d.naziv) && /klapn|fiok/i.test(d.naziv) && d.duzina - d.sirina > 0.3 : u === "s"; if (s) d.gxV = "s"; else delete d.gxV; }
    for (const x of p3) { const d = po.get(x.k); for (const q of ["gxV", "gxR"]) if (d && d[q]) x[q] = d[q]; else delete x[q]; }
    return p;
}
export const poGodu = d => { if (!godS(d)) return d; const k = d.kant || {}, n = {}; for (const [a, b] of [["d1", "s1"], ["d2", "s2"], ["s1", "d1"], ["s2", "d2"]]) if (k[b]) n[a] = k[b]; return { ...d, duzina: d.sirina, sirina: d.duzina, kant: n, godPoSirini: !d.gxV && !d.gxR && !d.gxS }; };
// zaMasinu: kant se ne šalje mašini za komade od 18 mm (kantuje se spojeni deo)
export function krojnaSpoljnog(delovi, { zaMasinu = false } = {}) {
    delovi = golaZaKroj((delovi || []).filter(jePloca)).map(poGodu);
    return (delovi || []).flatMap(d => donjaPloca(d)
        ? [{ ...d, naziv: `${d.naziv} – GORNJA ploča, SPOJITI sa donjom (${donjaPloca(d)}), kant posle spajanja`, kratko: `GORNJA SPOJ ${d.naziv}`, kom: d.kol, debljina: 1.8, kant: zaMasinu ? {} : kantSpojenog(d), spoj: "gornja" },
            { ...d, naziv: `${d.naziv} – DONJA ploča za spajanje, bez kanta`, kratko: `DONJA SPOJ ${d.naziv}`, kom: d.kol, debljina: 1.8, kant: {}, materijal: donjaPloca(d), spoj: "donja", mat2: undefined, matSU: undefined }]
        : jeSpojen(d)
        ? { ...d, naziv: `${d.naziv} – ${NAPOMENA_SPOJENO}`, kol: d.kol * 2, kom: d.kol * 2, debljina: 1.8, kant: zaMasinu ? {} : kantSpojenog(d), spojeno: true }
        : { ...d, kom: d.kol });
}
export function spojeniPregled(delovi) {
    const s = (delovi || []).filter(jeSpojen);
    const kantM = s.reduce((a, d) => a + Object.entries(d.kant || {}).filter(([, v]) => v).reduce((b, [k]) => b + (k[0] === "d" ? d.duzina : d.sirina), 0) * d.kol / 100, 0);
    return { komada: s.reduce((a, d) => a + d.kol, 0), kantM: Math.round(kantM * 100) / 100 };
}

// element na dekorativnim nogicama: visina je u nazivu podnice („podnica, nogice 80 mm“); vraća mm ili 0
export const dekoNogice = naziv => Number((/^podnica, nogice (\d+) mm/i.exec(naziv || "") || [])[1]) || 0;
// nogica ispod jednog dna (cm): isto za okov i za 3D prikaz; garderober se broji po elementu (nogicaGarderobera)
function nogicaIspod(b, naziv, element, duz, slepi) {
    const n = norm(naziv), el = norm(element); if (b.iskljuceno || !sadrzi(n, b.keyword) || /gornja podnica|fiokara/.test(n) || /^garderober/.test(el) || /stub/.test(el) && !/donji/.test(el)) return 0;
    return (+b.legs || 0) + (slepi && duz > 60 || /po meri/.test(el) && duz > 90 ? OP.nogiceSrednje : 0);
}
const sirinaGarderobera = el => Number((norm(el).match(/(\d{3,4})(?!.*\d{3})/) || [])[1]) / 10 || 0;
// 3D prikaz: { naziv, element, ploce: [{ naziv, duz, z }] } → [[redni broj ploče-dna, broj nogica]]
export function nogiceElementa({ element, ploce }, pravila = {}) {
    const b = { ...PRAVILA_OSNOVNA.bottom, ...(pravila.bottom || {}) }; if (b.keyword === "dno donji") b.keyword = PRAVILA_OSNOVNA.bottom.keyword; b.legs ??= OP.nogice;
    if (/^garderober/.test(norm(element))) { if (b.iskljuceno) return []; let naj = -1; ploce.forEach((p, i) => { if (/^(dno|podnica)/.test(norm(p.naziv)) && !/fiok/.test(norm(p.naziv)) && (naj < 0 || p.z < ploce[naj].z - 0.1 || Math.abs(p.z - ploce[naj].z) <= 0.1 && p.duz > ploce[naj].duz)) naj = i; }); return naj < 0 ? [] : [[naj, (+b.legs || 0) + (sirinaGarderobera(element) > 60 ? OP.nogiceSrednje : 0)]]; }
    const slepi = ploce.some(p => /^slepi/.test(norm(p.naziv)));
    return ploce.map((p, i) => [i, nogicaIspod(b, p.naziv, element, p.duz, slepi)]).filter(q => q[1] > 0);
}
// ---------- Okov iz delova po pravilima (isto kao „analiza CSV-a“ u obračunu naplate) ----------
const klizac = d => { const x = d * 10 + 36; for (const m of [500, 450, 400, 350, 300, 250, 200]) if (x >= m) return m; return 200; };
export function okovIzDelova(delovi, pravila = {}, sifre = []) {
    delovi = (delovi || []).filter(jePloca);
    const STARE = { side: "bocna", front: "front", drawer: "fioka bocna", bottom: "dno donji" };   // sačuvana stara osnovna reč → nova osnovna (sa MiSt nazivima)
    const P = {}; for (const k of Object.keys(PRAVILA_OSNOVNA)) { const s = { ...(pravila[k] || {}) }; if (s.keyword === STARE[k]) delete s.keyword; P[k] = { ...PRAVILA_OSNOVNA[k], ...s }; }
    P.shelf.pins ??= OP.pinovi; P.bottom.legs ??= OP.nogice; P.wallBottom.factor ??= OP.nosaci;
    const ima = (k, n) => !P[k].iskljuceno && sadrzi(n, P[k].keyword);
    const r = { sarke: 0, slepe: 0, front: 0, fioka: 0, polica: 0, sil: 0, nog: 0, nogD: 0, s680: 0, tipl: 0, nos: 0, korpusa: 0, snale: 0, zica: 0, sipkaM: 0, sipki: 0, vertikala: 0, krila: 0, sina: 0, led: 0 }, kl = {};
    let radna = 0, asp = false, frontFioke = false;
    const sudopere = new Set(), viseci = el => /gornji|boks|viseci|iznad/.test(norm(el)) && !/stub|visokar/.test(norm(el));   // MiSt: delovi nose naziv grupe (elementa)
    const naziviEl = new Map(); for (const d of delovi) { const k = d.element || ""; if (!naziviEl.has(k)) naziviEl.set(k, []); naziviEl.get(k).push(d); }
    const duz = d => Math.max(Number(d.duzina) || 0, Number(d.sirina) || 0);
    const bocnicaFioke = n => !/^vf |fiokara/.test(n) && (sadrzi(n, P.drawer.keyword) && /fiok|bocna stranica/.test(n) || /fiok/.test(n) && /bocn|stranic/.test(n));
    const stranicaK = n => ima("side", n) && !bocnicaFioke(n) && !/mask|deko|lajsn|^vf |rama/.test(n);
    for (const [el, l] of naziviEl) {                                         // po elementu: korpusi (dve stranice = jedan), nogice garderobera, šipka
        const s = l.filter(d => stranicaK(norm(d.naziv))), kom = a => a.reduce((x, d) => x + d.kol, 0); r.korpusa += Math.ceil(kom(s) / 2 - 1e-9);
        if (/^garderober/.test(norm(el))) {                                   // gornji korpus i fiokar ne stoje na podu: nogice samo na najvišem (donjem)
            const veliki = s.filter(d => !/fiokar/.test(norm(d.naziv))), vis = Math.max(0, ...veliki.map(duz)), donjih = Math.round(kom(veliki.filter(d => duz(d) > vis - 1)) / 2), W = Number((el.match(/(\d{3,4})(?!.*\d{3})/) || [])[1]) / 10 || 0;
            if (!P.bottom.iskljuceno) { const n = donjih * ((+P.bottom.legs || 0) + (W > 60 ? OP.nogiceSrednje : 0)), v = l.map(d => dekoNogice(d.naziv)).find(Boolean); r[v ? "nogD" : "nog"] += n; if (v) poVisini(r, v, n); }
            if (/sipka/.test(norm(el)) && W > 10) { r.sipkaM += Math.ceil(W - 3.6) / 100 * donjih; r.sipki += donjih; }
        }
    }
    const uFiokaru = delovi.some(d => /fiokara/.test(norm(d.naziv)));
    const slepiEl = new Map([...naziviEl].map(([k, l]) => [k, l.reduce((a, d) => a + (/^slepi/.test(norm(d.naziv)) ? d.kol : 0), 0)]).filter(([, n]) => n));   // koliko slepih frontova: toliko krila ide na šarke za slepi ugao, ostala na obične
    for (const d of delovi) {
        const n = norm(d.naziv), el = norm(d.element), kol = d.kol, zica = /\bzic/.test(el), bezSarki = zica || /fiok|slepi|masin|^vf |preklop|izvlacnog/.test(n);   // front fioke, slepi (fiksni), mašine, vertikalne fioke, žičani element: bez šarki
        const otvorena = /otvoren/.test(el) && !/^(vrata|front|klapn)/.test(n), jeF = !otvorena && ima("front", n.replace(/\(?(u )?dezenu? fronta\)?/g, "")) && !/^le(đ|dj)a/.test(n);   // „(dezen fronta)“ je boja ploče, a ne vrata: otvorena polica nema vrata, ručice ni šarke
        const naDole = !otvorena && /front|vrata|klapn/.test(n) && !/fiok/.test(n) && /obara|obaraj|na ?dole|barsk|\bbar\b|\btv (vrata|front|klapn)|(vrata|front|klapna) tv\b/.test(n + " " + el.replace(/\btv\b|\bbar\b/g, ""));   // vrata koja se obaraju na dole: 2 barska amortizera
        if (jeF && !/^slepi|rasponk|mask|lajsn|cokl/.test(n)) { if (/fiok/.test(n)) frontFioke = true; if (!(uFiokaru && /fiok/.test(n) && !/vidljiv/.test(n) && !/po meri/.test(el))) { r.front += kol; (r.frontovi = r.frontovi || []).push(d); if (/masin/.test(n)) r.masina = (r.masina || 0) + kol; }   // fioke u fiokaru garderobera su iza vrata: bez ručica (hvat u razmaku)

            if (!bezSarki) { const ns = naDole || /^klapna/.test(n) ? 2 : brojSarki(duz(d)); const ns0 = Math.min(kol, slepiEl.get(d.element || "") || 0); if (ns0) slepiEl.set(d.element || "", slepiEl.get(d.element || "") - ns0); r.slepe += ns * ns0; r.sarke += ns * (kol - ns0); } }   // vrata pored slepog fronta: šarke za slepi ugao
        if (!P.sink.iskljuceno && !sadrzi(n, P.sink.keyword) && sadrzi(d.element, P.sink.keyword)) sudopere.add(d.element);
        const dnoV = ima("wallBottom", n) || !P.wallBottom.iskljuceno && n === "dno" && viseci(d.element);
        if (dnoV) { const f = +P.wallBottom.factor || 0; r.s680 += f * kol; r.tipl += f * kol; r.nos += f * kol;
            if (!/boks|iznad|bojler|po meri/.test(el) && !sadrzi(d.element, P.aspirator.keyword)) { const sl = (naziviEl.get(d.element || "") || []).find(x => /^slepi/.test(norm(x.naziv)));   // LED: tačna širina elementa, bez aspiratora i bez slepog dela
                r.led += Math.max(0, duz(d) + 3.6 - (sl ? Math.min(sl.duzina, sl.sirina) - 2 : 0)) * kol; } }
        if (!P.aspirator.iskljuceno && (sadrzi(d.element, P.aspirator.keyword) || ima("aspirator", n))) asp = true;
        if (!P.drawer.iskljuceno && bocnicaFioke(n)) { const par = kol / (+P.drawer.divisor || 1); r.fioka += par; const m = klizac(d.duzina); kl[m] = (kl[m] || 0) + par; }
        if (ima("shelf", n) && !/^vf /.test(n) && !/ispod sipke/.test(n)) r.polica += kol;   // police vertikalne fioke i polica ispod šipke su fiksne (bez pinova)
        if (ima("sink", n) && !sadrzi(d.element, P.sink.keyword)) r.sil += kol;   // MiSt: sudopera po grupi (gore)
        const nogD = dekoNogice(d.naziv), nogN = nogicaIspod(P.bottom, d.naziv, d.element, duz(d), slepiEl.has(d.element || "")) * kol; if (nogD) poVisini(r, nogD, nogN);
        r[nogD ? "nogD" : "nog"] += nogN;   // slepi donji širi od 60 cm: + 2 srednje
        if (naDole) r.barski = (r.barski || 0) + OP.barski * kol;
        else if (/^klapna/.test(n)) { const a = d.duzina > OP.granicaAmort / 10 ? "am80" : "am60"; r[a] = (r[a] || 0) + OP.amortizer * kol; }   // klapna (boks): 2 gasna amortizera, širi od 60 cm = 80 N
        if (zica && ima("front", n)) { r.zica += kol; r.zicaS = (r.zicaS || new Set()).add(Math.round(Math.min(d.duzina, d.sirina) + 0.3)); }
        if (/^cokla/.test(n) && !/prelaz/.test(n)) r.snale += snaleCokle(duz(d)) * kol;
        if (/vertikala/.test(n)) r.vertikala += kol;
        if (/klizno krilo/.test(n)) r.krila += kol;
        if (/lajsna \(sina\)/.test(n)) r.sina += Math.ceil(duz(d) / 100 - 0.05) * kol;
        if (/led po kantovima/.test(n)) r.led += 2 * (d.duzina + d.sirina) * kol; else if (/zleb za led/.test(n)) r.led += duz(d) * kol;   // TV set: maska (obim) i polica (žleb u stranicama)
        if (sadrzi(n, "radna")) radna += d.duzina * kol;
    }
    r.sil += sudopere.size;                                               // sudopera prepoznata po grupi (elementu): jednom po elementu
    const C = Math.ceil, fr = r.front + (frontFioke ? 0 : r.fioka), out = [];   // ručice: frontovi; fioke samo ako nema posebnih frontova fioka
    const dodaj = (artikal, kol, jed = "kom") => { if (!(kol > 0)) return; const p = out.find(x => x.artikal === artikal); if (p) p.kol = Math.round((p.kol + kol) * 100) / 100; else out.push({ artikal, kol: Math.round(kol * 100) / 100, jed }); };
    dodaj("Klap šarka ravna", C(r.sarke)); dodaj("Klap šarka slepi ugao", C(r.slepe)); dodaj("Ručica", C(fr)); dodaj("Šraf za ručicu", C(fr * OP.srucica)); out.masina = r.masina || 0; out.frontovi = r.frontovi || []; out.skriveneFioke = uFiokaru;
    Object.keys(kl).sort((a, b) => a - b).forEach(m => dodaj(`Klizač ${m} mm (po paru)`, C(kl[m]), "par"));
    dodaj("Pinovi za police", C(r.polica * (+P.shelf.pins || 0))); dodaj("Silikon sanitarni", C(r.sil)); dodaj("Nogica PVC 100mm", C(r.nog)); dodaj("Šnale za coklu", r.snale);
    dodaj("Dekorativne nogice", C(r.nogD)); if (r.nogD > 0) out[out.length - 1].dodatak = opisNogica(out[out.length - 1].visine = r.nogDv);
    dodaj("Žičana korpa za korpus", r.zica); if (r.zicaS && out.length && r.zica > 0) out[out.length - 1].dodatak = ` · za korpus širine ${[...r.zicaS].sort((a, b) => a - b).join(" i ")} cm`;
    dodaj("Garderoberna šipka (po m)", r.sipkaM, "m"); dodaj("Nosač garderoberne šipke", OP.sipkaNosac * r.sipki); dodaj("Šraf 4x18", OP.sipkaNosac * r.sipki * OP.s418sipka);
    dodaj("Gornja šina 1m", r.sina); dodaj("Donja šina 1m", r.sina); dodaj("Vertikalna lajsna za vrata 2,7m", 2 * r.krila); dodaj("Usporivači", r.krila);
    dodaj("Amortizer 60N", C(r.am60 || 0)); dodaj("Amortizer 80N", C(r.am80 || 0)); dodaj(BARSKI, C(r.barski || 0));
    dodaj("Nosač viseći", C(r.nos)); dodaj("Šraf 6x80", C(r.s680)); dodaj("DuoPower tipla 10×80", C(r.tipl));
    dodaj("Šraf 4x50", C(r.korpusa * OP.s450 + r.vertikala * OP.s450vertikala + r.fioka * OP.s450fioka)); dodaj("Šraf 4x30", C(r.korpusa * OP.s430 + r.fioka * OP.s430fioka)); dodaj("Šraf 3,5x16", C((r.sarke + r.slepe) * OP.s164sarka + r.fioka * OP.s164klizac)); dodaj("Šraf 4x18", C(r.nog * OP.s418nogica));
    if (r.led > 0) { const m = Math.round(r.led) / 100; dodaj("LED traka (po m)", m, "m"); dodaj("LED profil (po m)", m, "m"); }
    for (const x of okovMontaze(delovi)) dodaj(x.artikal, x.kol, x.jed);   // vinkle, TV na zid, obloga, maske, radna ploča
    for (const [el, l] of naziviEl) if (/^cipelar/.test(norm(el))) { const e = norm(el), kom = f => l.filter(d => f.test(norm(d.naziv))).reduce((a, d) => a + d.kol, 0);   // 👟 mehanizmi cipelara
        for (const [t, a] of [["1 red", "Preklopni mehanizam cipelara, 1 red"], ["2 reda", "Preklopni mehanizam cipelara, 2 reda"], ["3 reda", "Preklopni mehanizam cipelara, 3 reda"]]) if (e.includes("preklopni") && e.includes(t)) dodaj(a, kom(/^front preklopa/));
        if (/izvlacni/.test(e)) dodaj("Izvlačni mehanizam cipelara", kom(/^front izvlacnog/)); if (/rotirajuci/.test(e)) dodaj("Rotirajući mehanizam cipelara 360°", kom(/^podnica/)); }
    if (radna > 0) dodaj("Ugaona lajsna za radnu ploču 4m", dihtKom(delovi));   // zadnja ivica + bočne strane
    if (asp) { dodaj("Crevo za aspirator", 1); dodaj("Reducir za crevo aspiratora", 1); }
    // pravila po šifri dela: { code: tekst u nazivu, stavke: [{ artikal, mult }] }
    for (const s of sifre || []) {
        if (!norm(s.code)) continue;
        const ukupno = delovi.filter(d => sadrzi(d.naziv, s.code)).reduce((a, d) => a + d.kol, 0);
        for (const x of s.stavke || []) if (x.artikal) dodaj(postojeciKlizac(x.artikal), C(ukupno * (Number(x.mult) || 0) - 1e-9));
    }
    return out;
}

// ---------- „Ručice“ u projektu iz delova: sistem otvaranja menja okov, a ploče ostaju tačno kao u modelu ----------
// dekorativne nogice po visini (mm → komada): jedna visina samo meru, više visina i koliko kojih
const poVisini = (r, v, n) => { if (!(n > 0)) return; r.nogDv = r.nogDv || new Map(); r.nogDv.set(Number(v), (r.nogDv.get(Number(v)) || 0) + n); };
export const opisNogica = m => { const l = [...(m || [])].sort((a, b) => a[0] - b[0]); return !l.length ? "" : l.length === 1 ? ` · visina ${l[0][0]} mm` : " · " + l.map(([v, n]) => `${Math.ceil(n)} × ${v} mm`).join(", "); };
export const sistemS = o => (o && ["push", "golaAlu", "golaDeko", "gero"].includes(o.otvaranje) ? o.otvaranje : "rucica");
export const golaS = o => ["golaAlu", "golaDeko", "gero"].includes(sistemS(o));
// gde je front (kao u kuhinji iz aplikacije): "dole" – hvata se za lajsnu ili kosinu; "gore" – viseća vrata, hvataju se odozdo; "push" – boks, aspirator, visoki i stub
export function mestoFronta(d) {
    const n = norm(d.naziv), el = norm(d.koren || d.element);   // koren: ceo element (fioka je u svojoj podgrupi)
    if (/garderob/.test(el) && /fiok.*vidljiv/.test(n)) return "dole";   // garderober: lajsna ili kosina ide samo na vidljive fioke, visoka vrata su na push
    if (/^vf |vertikalna fioka/.test(n + " " + el) || /visokar|\bstub\b|frizider|garderob|plakar|ormar/.test(el) || /boks|aspirator|bojler/.test(el)) return "push";
    if (/gornji|viseci/.test(el)) return "gore";
    return !/fiok/.test(n) && Math.max(Number(d.duzina) || 0, Number(d.sirina) || 0) > 100 ? "push" : "dole";
}
const jeFrontS = d => { const n = norm(d.naziv).replace(/\(?(u )?dezenu? fronta\)?/g, ""); return /^(front|vrata|klapna)/.test(n) && !/mask|lajsn|cokl|rasponk/.test(n) && !/ledja/.test(n) && !(/otvoren/.test(norm(d.element)) && !/^(vrata|front|klapn)/.test(n)); };
const sirinaFronta = d => (/fiok/.test(norm(d.naziv)) ? Math.max(d.duzina, d.sirina) : Math.min(d.duzina, d.sirina));   // fioka leži, vrata stoje
// kosina na frontu: gerovana vrata na gornjoj ivici; fioka ispod rerne na donjoj (i kod gole)
export const kosinaS = (d, o) => { if (!golaS(o) || !jeFrontS(d) || mestoFronta(d) !== "dole") return null; return /fiok/.test(norm(d.naziv)) && /rern/.test(norm(d.element + " " + (d.koren || ""))) ? "dole" : sistemS(o) === "gero" ? "gore" : null; };
// deo iz modela dobija naziv celog elementa; isti deo u više elemenata deli se na redove samo ako se drugačije otvara
export function saKorenom(delovi, koreni, o) {
    if (!golaS(o)) return delovi || [];
    return (delovi || []).flatMap(d => { const m = koreni(d); if (!m || !m.size) return [d]; if (!jeFrontS(d)) return [{ ...d, koren: [...m][0][0] }];
        const po = new Map(); for (const [koren, n] of m) { const x = { ...d, koren }, k = mestoFronta(x) + "|" + (kosinaS(x, o) || ""), q = po.get(k); if (q) q.kol += n; else po.set(k, { ...x, kol: n }); }
        const l = [...po.values()], zbir = l.reduce((a, x) => a + x.kol, 0); l[0].kol += d.kol - zbir; return l[0].kol > 0 ? l : [{ ...d, koren: l[0].koren }]; });
}
export const saKosinom = (delovi, o) => golaS(o) ? (delovi || []).map(d => { const k = kosinaS(d, o); return k ? { ...d, koso: OPIS_KOSINE[k] } : d; }) : delovi;
// gola sa deko lajsnama: u modelu su dva komada (50 + 18), a kroji se jedan od 72 mm koji se raseca
const golaZaKroj = delovi => (delovi || []).filter(d => !/^gola (deko )?lajsna .*prednja 18/.test(norm(d.naziv))).map(d => { if (!/^gola (deko )?lajsna/.test(norm(d.naziv)) || Math.abs(Math.min(d.duzina, d.sirina) - HVAT.visina) > 0.15) return d;
    const k = d.kant || {}, t = Object.values(k).find(Boolean), lezi = d.duzina >= d.sirina, mm = v => String(Math.round(v * 10)); return { ...d, ...(lezi ? { sirina: sirinaKomada() } : { duzina: sirinaKomada() }), kant: t ? (lezi ? { d1: t, d2: t } : { s1: t, s2: t }) : {}, koso: `raseca se po dužini na ${mm(HVAT.visina)} + ${mm(HVAT.prednja)} mm (testera ${mm(HVAT.testera)} mm)` }; });
// komadi L i U profila (cm): iz modela ako su nacrtani, inače po širini donjih frontova i broju fioka
export function komadiProfila(delovi, izostavljeni = []) {
    const L = v => [...(delovi || []), ...(izostavljeni || [])].filter(d => norm(d.naziv) === "gola profil " + v).flatMap(d => Array(Math.round(d.kol || 1)).fill(Math.max(d.duzina, d.sirina))), l = L("l"), u = L("u");
    if (l.length || u.length) return { L: l, U: u };
    const po = new Map(); const zl = [], zu = [], put = (l, w, n) => { for (let i = 0; i < n; i++) l.push(w); };
    for (const d of delovi || []) { const ime = d.koren || d.element || "", q = po.get(ime) || { st: 0, f: 0, w: 0 }, n = norm(d.naziv); po.set(ime, q);
        if (/^(bocna )?stranica/.test(n) && !/fiok/.test(n)) q.st += d.kol; if (/garderob/.test(norm(ime)) && /^bocna$/.test(n)) (q.boc = q.boc || []).push(d); if (!jeFrontS(d) || mestoFronta(d) !== "dole" || /masin/.test(n) || /rern/.test(norm(d.element + " " + (d.koren || "")))) continue;
        if (/fiok/.test(n)) { q.f += d.kol; q.h = Math.min(d.duzina, d.sirina); q.w = Math.max(q.w, sirinaFronta(d) + 0.3); } else put(zl, sirinaFronta(d) + 0.3, d.kol); }
    for (const q of po.values()) if (q.f) { if (q.boc) q.st = q.boc.filter(d => { const v = Math.max(d.duzina, d.sirina), w = Math.min(d.duzina, d.sirina); return [v, w].some(m => [1, 2, 3, 4, 5].some(i => [0, 3.6].some(t => Math.abs(m + t - i * (q.h + 0.4)) < 0.15))); }).reduce((a, d) => a + d.kol, 0);   // garderober: samo korpus vidljivih fioka
        const k = Math.max(1, Math.round(q.st / 2)), n = Math.round(q.f / k); put(zl, q.w, k); for (let i = 1; i < n; i++) if (i % 2 === 0 || i === n - 1) put(zu, q.w, k); }
    return { L: zl, U: zu };
}
// push klizač dobija samo onoliko fioka koliko ih ima vidljiv front na push (fioke iza vrata ostaju na običnim)
function pushZaFioke(okov, n) {
    for (const [art, r] of [...okov]) { const m = /^Klizač (\d+) mm \(po paru\)$/.exec(art), k = m ? Math.min(n, r.kol) : 0; if (!k) continue; n -= k; r.kol -= k; if (!r.kol) okov.delete(art);
        const a = `Push klizač ${m[1]} mm (po paru)`, q = okov.get(a); if (q) q.kol += k; else okov.set(a, { artikal: a, kol: k, jed: "par" }); }
}
function okovOtvaranja(okov, izD, o = {}) {
    const sis = sistemS(o); if (sis === "rucica") return;
    const fr = (okov.get("Ručica") || {}).kol || 0, F = izD.frontovi || [], zb = f => F.filter(f).reduce((a, d) => a + d.kol, 0), fioka = d => /fiok/.test(norm(d.naziv)) && !/^vf |vertikaln/.test(norm(d.naziv)), stavi = (a, kol) => { if (kol > 0) okov.set(a, { artikal: a, kol, jed: "kom" }); };
    okov.delete("Ručica"); okov.delete("Šraf za ručicu");
    if (sis === "push") {                                                      // mašina za sudove ima ručicu koju je kupac izabrao
        const m = Math.min(fr, izD.masina || 0), f = zb(fioka);
        if (!izD.skriveneFioke) { stavi("Push sistem za vrata", fr - m); pushKlizaci(okov); } else { stavi("Push sistem za vrata", fr - m - f); pushZaFioke(okov, f); }
        if (!m) return; stavi(artikalRuciceMasine(o.rucicaMasine), m);
        if (o.rucicaMasine === "preko") { const s = okov.get("Šraf 3,5x16") || { artikal: "Šraf 3,5x16", kol: 0, jed: "kom" }; okov.set("Šraf 3,5x16", { ...s, kol: s.kol + OP.srucica * m }); }
        return;
    }
    const naPush = d => mestoFronta(d) === "push"; stavi("Push sistem za vrata", zb(d => naPush(d) && !fioka(d))); pushZaFioke(okov, zb(d => naPush(d) && fioka(d)));
    if (sis === "gero") { const n = zb(d => !!kosinaS(d, o)); if (n) okov.set(GEROVANJE, { artikal: GEROVANJE, kol: n, jed: "kom" }); }
}
// ⬜ okov elemenata po meri u kuhinji i garderoberu: ista pravila kao za projekat iz SketchUp-a; push umesto ručica po izboru projekta
export function okovSlobodnih(elementi, { push = false, rucicaMasine } = {}) {
    if (!elementi.length) return []; const izD = okovIzDelova(deloviSlobodnih(elementi)), okov = new Map(izD.map(x => [x.artikal, x]));
    const upusten = e => { const f = e.delovi.filter(d => /vrata|front/i.test(d.naziv) && !/fiok|mask|deko|cokl/i.test(d.naziv)), s = e.delovi.filter(d => /stranica|bočna/i.test(d.naziv) && !d.fioka && !/mask|deko/i.test(d.naziv)); return f.length && s.length && f.every(d => s.some(q => Math.abs(q.box[3] - d.box[3]) < 0.35)); };   // front u ravni sa stranicama: šarka puno koleno
    let kolena = 0; for (const e of elementi) if (e.delovi && e.delovi.every(d => d.box) && upusten(e)) kolena += (okovIzDelova(deloviSlobodnih([e])).find(x => x.artikal === "Klap šarka ravna") || {}).kol || 0;
    if (kolena) { const r = okov.get("Klap šarka ravna"); r.kol -= kolena; if (r.kol <= 0) okov.delete("Klap šarka ravna"); okov.set("Klap šarka koleno", { artikal: "Klap šarka koleno", kol: kolena, jed: "kom" }); }
    if (push) okovOtvaranja(okov, izD, { otvaranje: "push", rucicaMasine });
    return [...okov.values()];
}
// ---------- Obračun projekta iz delova (isti oblik rezultata kao obracunaj, za ponudu i PDF-ove) ----------
export function obracunSpoljni(delovi, baza, cene, o = {}) {
    const ogledala = (delovi || []).filter(jeOgledalo);
    delovi = golaZaKroj((delovi || []).filter(jePloca));
    const rucne = o.ceneRucne || {};   // cene dezena i traka upisane pre uvlačenja iz SketchUp-a (izbor korisnika 21.12.), po nazivu stavke
    const st = [], dodaj = (grupa, naziv, kol, jed, cena, artikal, x) => { if (["Ploče", "Radna ploča", "Kant"].includes(grupa) && Number(rucne[naziv]) >= 0 && rucne[naziv] !== "" && rucne[naziv] != null) cena = Number(rucne[naziv]); if (kol > 0) st.push({ grupa, naziv, artikal, kol: Math.round(kol * 100) / 100, jed, cena, iznos: kol * cena, ...x }); };   // x.sifra: šifra dezena (obračun po dezenima)
    const nemaCene = [];
    // ploče po materijalu: dezen se prepoznaje po šifri iz naziva materijala (npr. „1715 BS …“, „W908 SM …“)
    const debMat = new Map(); for (const d of delovi) { const k = d.materijal || "(bez materijala)"; debMat.set(k, Math.max(debMat.get(k) || 0, jeSpojen(d) ? 1.8 : Number(d.debljina) || 0)); }
    const dezenZa = ime => { const n = norm(ime), db = debMat.get(ime) || 1.8, tip = db >= 2.5 ? "R" : db <= 1.3 ? "C" : "F";   // ista šifra kao univer i kao radna ploča: bira se po debljini dela, pa po punom nazivu
        const k = (baza || []).filter(d => d.s && n.includes(norm(d.s))), poz = d => (d.n && n.includes(norm(d.n)) ? 4 : 0) + ((tip === "F" ? d.m !== "R" && d.m !== "C" : d.m === tip) ? 2 : 0);
        return k.sort((a, b) => poz(b) - poz(a) || b.s.length - a.s.length)[0] || null; };
    const poMat = new Map();
    for (const d of delovi) { const k = d.materijal || "(bez materijala)", dno = donjaPloca(d), m2 = d.duzina * d.sirina * d.kol / 10000;
        poMat.set(k, (poMat.get(k) || 0) + m2 * (jeSpojen(d) && !dno ? 2 : 1)); if (dno) poMat.set(dno, (poMat.get(dno) || 0) + m2); }
    for (const [mat, m2] of poMat) {
        const dz = dezenZa(mat);
        if (!dz) { nemaCene.push("ploča: " + mat); dodaj("Ploče", mat, m2 * (1 + OTPAD), "m²", 0); continue; }
        if (dz.j === "m" || dz.m === "R" || dz.m === "C") { const m = delovi.filter(d => (d.materijal || "(bez materijala)") === mat).reduce((a, d) => a + d.duzina * d.kol / 100, 0); { const radna = dz.m === "R" || dz.m === "C", mm = Math.ceil(m * 10) / 10, slaz = radna ? sloziRadnu(delovi.filter(d => (d.materijal || "(bez materijala)") === mat).flatMap(d => Array(d.kol || 1).fill(Math.max(d.duzina, d.sirina)))) : null, n0 = st.length; dodaj("Radna ploča", `${dz.s} ${dz.n}`, radna ? slaz.m : mm, dz.j || "m", dz.c, undefined, { sifra: dz.s }); if (radna && st.length > n0) st[st.length - 1].naziv += ` (${opisSlozeneRadne(slaz)})`; } }   // radna: pola ili cela ploča od 4 m (stvarni komadi na ploče, 23.12.)
        else dodaj("Ploče", dz.n, m2 * (1 + OTPAD), "m²", dz.c, undefined, { sifra: dz.s });
    }
    const oglM2 = ogledala.reduce((a, d) => a + d.duzina * d.sirina * d.kol / 10000, 0);   // ogledalo po m² (cena u € iz podešavanja, 56 €/m²)
    if (oglM2 > 0) dodaj("Ostali materijali", "Staklo i ogledala", oglM2, "m²", (Number(o.ogledaloEur) || 56) * (Number(o.kurs) || 117.2), undefined,
        { opis: "Ogledalo: " + ogledala.map(d => `${d.kol > 1 ? d.kol + " × " : ""}${Math.round(d.duzina * 10)}×${Math.round(d.sirina * 10)}`).join(", ") });
    // kant po traci: ivice dužine (d1, d2) = dužina dela, ivice širine (s1, s2) = širina dela
    const kant = new Map();
    for (const d of delovi) for (const [k, v] of Object.entries(jeSpojen(d) ? kantSpojenog(d) : d.kant || {})) if (v) { const kk = v + "\u0001" + ((dezenZa(d.materijal || "") || {}).s || ""); kant.set(kk, (kant.get(kk) || 0) + (k[0] === "d" ? d.duzina : d.sirina) * d.kol / 100); }   // traka po ploči na kojoj je (kao Wintable)
    for (const d of delovi) if (kosinaS(d, o.opcijeS)) { const v = Object.values(d.kant || {}).find(Boolean); if (v) { const kk = v + "\u0001" + ((dezenZa(d.materijal || "") || {}).s || ""); kant.set(kk, (kant.get(kk) || 0) + sirinaFronta(d) * d.kol / 100); } }   // kosina ima svoju traku
    const KN = o.kant || {};
    for (const [kk, m] of kant) { const [ime, sfP] = kk.split("\u0001"), dzP = sfP ? { s: sfP } : null, n = norm(ime), cena = cenaTrake(n, KN); dodaj("Kant", ime, m, "m", cena, undefined, dzP ? { sifra: dzP.s } : undefined); }
    // okov po pravilima + ručne izmene i dodatni artikli (🔩 Okov)
    const izD = okovIzDelova(delovi, o.pravilaOkova, o.pravilaSifre), okov = new Map(izD.map(x => [x.artikal, { ...x }]));
    // opcije projekta (⚙ Opcije): push umesto ručica, LED, aspirator, sudopera, pop-up šuko – pre ručnih izmena okova
    const opc = o.opcijeS || {}, postavi = (art, kol, jed = "kom") => { if (kol > 0) okov.set(art, { artikal: art, kol, jed }); else okov.delete(art); };
    okovOtvaranja(okov, izD, opc);
    if (o.garderober) postavi("Kućica za push", (okov.get("Push sistem za vrata") || {}).kol || 0);   // u garderoberu push ide u kućicu
    if (sistemS(opc) === "golaAlu") golaUOkov(okov, komadiProfila(delovi, o.izostavljeni), opc.golaBoja, cene);
    if (opc.led === "ne") { postavi("LED traka (po m)", 0); postavi("LED profil (po m)", 0); }
    else if (Number(opc.led) > 0) { postavi("LED traka (po m)", Number(opc.led), "m"); postavi("LED profil (po m)", Number(opc.led), "m"); }
    primeniSpoj(okov); const ledOpis = primeniLed(okov, { ...o, ledDaljinski: o.ledDaljinski || opc.ledDaljinski });   // kabal, napajanje (W), boja i upravljanje
    if (opc.aspirator === "ne") { postavi("Crevo za aspirator", 0); postavi("Reducir za crevo aspiratora", 0); }
    else if (opc.aspirator === "da" && !okov.has("Crevo za aspirator")) { postavi("Crevo za aspirator", 1); postavi("Reducir za crevo aspiratora", 1); }
    const sud = opc.sudopera === "ne" ? 0 : opc.sudopera === "da" ? 1 : ((okov.get("Silikon sanitarni") || {}).kol > 0 ? 1 : 0);   // automatski: kad je sudopera prepoznata u modelu
    postavi("Sudopera", sud);
    if (opc.popupSuko) postavi("Pop up šuko utičnica", 1);
    if (opc.kanta === true || opc.kanta === "auto" && (sud || (okov.get("Silikon sanitarni") || {}).kol > 0)) postavi("Kanta za đubre", 1);                                            // ugradna kanta za đubre (izbor korisnika)
    for (const [art, kol] of Object.entries(o.okovIzmene || {})) { const r = okov.get(art); if (r) { r.kol = Math.max(0, Number(kol) || 0); r.rucno = true; } }
    for (const x of (o.dodatniOkov || []).map(q => q && q.artikal ? { ...q, artikal: postojeciKlizac(q.artikal) } : q)) { if (!x || !x.artikal || !(Number(x.kol) > 0)) continue; const r = okov.get(x.artikal) || { artikal: x.artikal, kol: 0, jed: x.jed || "kom" }; r.kol += Number(x.kol); r.rucno = true; okov.set(x.artikal, r); }
    samoBarski(okov);
    for (const [art, r] of okov) { const c = cene[art] ?? (/^Amortizer \d+N$/.test(art) ? cene["Amortizer"] : undefined); if (c == null) { nemaCene.push(art); continue; } if (c === 0 && BEZ_CENE.has(art)) nemaCene.push(art); if (r.kol > 0) st.push({ grupa: "Okov", naziv: ((o.naziviArtikala || {})[art] || art) + (r.dodatak || ""), artikal: art, kol: r.kol, jed: r.jed, cena: c, iznos: r.kol * c, rucno: !!r.rucno }); }
    dodajDodatePloce(st, o);
    if (o.tableZa && !o.table) try { o = { ...o, table: o.tableZa(saDodatim(krojnaSpoljnog(o.zaKroj ? o.zaKroj(delovi) : delovi), o, o.imeDezena), [], {}, { podela: o.podela, uracunaj: !!o.uracunajVelike }) }; } catch (e) { console.error(e); }
    const { materijal, procenat, izrada, km, prevoz, dodatno, izradaProjekta, ukupno, kurs, uv, fin } = zavrsiObracun(st, o);
    const sp = spojeniPregled(delovi), napomeneIzrade = sp.komada ? [`Spojeni delovi 36 mm: ${sp.komada} kom (svaki od 2 iverice po 18 mm – u krojnoj listi duplo). Kant ABS 2/42 u dezenu iverice: ${String(sp.kantM).replace(".", ",")} m.`, ...delovi.filter(donjaPloca).map(d => `Donja ploča spoja u drugom dezenu: ${d.naziv} ${Math.round(d.duzina * 10)}×${Math.round(d.sirina * 10)} mm, ${d.kol} kom – gornja ${d.materijal}, donja ${donjaPloca(d)} (bez kanta).`)] : [];
    const dm = cm => cm ? String(Math.round(cm * 10)) : "?";
    const uredjaji = (o.uredjajiSifre || []).filter(u => u && u.sifra).map(u => `${u.oznaka || u.vrsta}: ${u.proizvodjac ? u.proizvodjac + " " : ""}${u.sifra}` + (u.sirinaCm ? ` – ${dm(u.sirinaCm)} × ${dm(u.visinaCm)} × ${dm(u.dubinaCm)} mm` : "") + (u.nisaSirinaCm ? `, niša ${dm(u.nisaSirinaCm)} × ${dm(u.nisaVisinaCm)} × ${dm(u.nisaDubinaCm)} mm` : ""));
    if (ledOpis) napomeneIzrade.push(ledOpis.izrada);
    return { ledOpis, stavke: st, nabavkaOkova: spisakNabavke(okov), nemaCene, uredjaji, napomeneIzrade, materijal, procenat, izrada, km, prevoz, dodatno, izradaProjekta, ukupno, kurs, ukupnoEur: kurs ? ukupno / kurs : null, fin,
        uvecanje: uv * 100, raspon: [Math.round(ukupno * 0.95 / 1000) * 1000, Math.round(ukupno * 1.15 / 1000) * 1000], table: o.table || [] };
}
