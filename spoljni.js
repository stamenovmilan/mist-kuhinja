// Projekat „Iz SketchUp-a / CSV“: kuhinja nacrtana ručno u SketchUp-u ili krojna lista iz OpenCutList-a (CSV).
// Delovi → ploče (m² po materijalu, sa otpadom), kant (m po kant traci), okov po pravilima prepoznavanja (kao obračun naplate).
// delovi: [{ naziv, element, kol, duzina, sirina, debljina (cm), materijal, kant: { d1, d2, s1, s2 } }]
import { OTPAD, zavrsiObracun } from "./obracun.js";

// ---------- Pravila prepoznavanja okova po nazivu dela (⚙ Podešavanja → Pravila okova) ----------
export const PRAVILA_OSNOVNA = {
    side: { keyword: "bocna", factor: 3 },                       // bočna stranica: šrafovi 4×50
    front: { keyword: "front", hinges: 2, screws: 8 },           // front: šarke i šrafovi 4×18
    drawer: { keyword: "fioka bocna", divisor: 2, screws450: 8, screws430: 3 },   // bočnica fioke: klizač (par = 2 bočnice), šrafovi
    shelf: { keyword: "polica", pins: 4 },                       // polica: pinovi
    sink: { keyword: "sudoper" },                                // sudopera: silikon
    bottom: { keyword: "dno donji", legs: 4 },                   // dno donjeg: nogice
    wallBottom: { keyword: "dno viseci", factor: 2 },            // dno visećeg: nosači, šrafovi 6×80, tiple
    aspirator: { keyword: "aspirator" }                          // aspirator: crevo
};
export const OPIS_PRAVILA = [
    ["side", "Bočna stranica: šrafovi 4×50", [["keyword", "Traženi tekst"], ["factor", "Šrafova po komadu"]]],
    ["front", "Front: šarke i šrafovi 4×18", [["keyword", "Traženi tekst"], ["hinges", "Šarki po frontu"], ["screws", "Šrafova 4×18 po frontu"]]],
    ["drawer", "Bočnica fioke: klizači i šrafovi", [["keyword", "Traženi tekst"], ["divisor", "Delilac količine"], ["screws450", "Šrafova 4×50 po paru"], ["screws430", "Šrafova 4×30 po paru"]]],
    ["shelf", "Police: pinovi", [["keyword", "Traženi tekst"], ["pins", "Pinova po polici"]]],
    ["sink", "Sudopera: silikon", [["keyword", "Traženi tekst"]]],
    ["bottom", "Donje dno: nogice", [["keyword", "Traženi tekst"], ["legs", "Nogica po komadu"]]],
    ["wallBottom", "Dno visećeg: nosači i šrafovi", [["keyword", "Traženi tekst"], ["factor", "Količina po komadu"]]],
    ["aspirator", "Aspirator: crevo", [["keyword", "Traženi tekst"]]]
];
const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/^﻿/, "").trim().toLowerCase();
const sadrzi = (t, p) => { const q = norm(p); return !!q && norm(t).includes(q); };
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
export const jeSpojen = d => Math.abs((Number(d.debljina) || 0) - 3.6) < 0.15;
export const kant242 = mat => ("ABS 2/42 " + String(mat || "").trim()).trim();
const kantSpojenog = d => { const k = {}; for (const [i, v] of Object.entries(d.kant || {})) if (v) k[i] = kant242(d.materijal); return k; };
export const NAPOMENA_SPOJENO = "SPOJITI po 2 kom (2×18 = 36 mm), kant 2/42 posle spajanja";
// zaMasinu: kant se ne šalje mašini za komade od 18 mm (kantuje se spojeni deo)
export function krojnaSpoljnog(delovi, { zaMasinu = false } = {}) {
    return (delovi || []).map(d => jeSpojen(d)
        ? { ...d, naziv: `${d.naziv} – ${NAPOMENA_SPOJENO}`, kol: d.kol * 2, kom: d.kol * 2, debljina: 1.8, kant: zaMasinu ? {} : kantSpojenog(d), spojeno: true }
        : { ...d, kom: d.kol });
}
export function spojeniPregled(delovi) {
    const s = (delovi || []).filter(jeSpojen);
    const kantM = s.reduce((a, d) => a + Object.entries(d.kant || {}).filter(([, v]) => v).reduce((b, [k]) => b + (k[0] === "d" ? d.duzina : d.sirina), 0) * d.kol / 100, 0);
    return { komada: s.reduce((a, d) => a + d.kol, 0), kantM: Math.round(kantM * 100) / 100 };
}

// ---------- Okov iz delova po pravilima (isto kao „analiza CSV-a“ u obračunu naplate) ----------
const klizac = d => { const x = d * 10 + 36; for (const m of [500, 450, 400, 350, 300, 250, 200]) if (x >= m) return m; return 200; };
export function okovIzDelova(delovi, pravila = {}, sifre = []) {
    const P = {}; for (const k of Object.keys(PRAVILA_OSNOVNA)) P[k] = { ...PRAVILA_OSNOVNA[k], ...(pravila[k] || {}) };
    const ima = (k, n) => !P[k].iskljuceno && sadrzi(n, P[k].keyword);
    const r = { sarke: 0, front: 0, fioka: 0, polica: 0, s450: 0, s430: 0, s418: 0, sil: 0, nog: 0, s680: 0, tipl: 0, nos: 0 }, kl = {};
    let visecaDno = 0, radna = 0, asp = false;
    for (const d of delovi) {
        const n = d.naziv, kol = d.kol;
        if (ima("side", n) && !sadrzi(n, P.drawer.keyword)) r.s450 += (+P.side.factor || 0) * kol;
        if (ima("front", n)) { r.front += kol; r.sarke += (+P.front.hinges || 0) * kol; r.s418 += (+P.front.screws || 0) * kol; }
        if (ima("drawer", n)) { const par = kol / (+P.drawer.divisor || 1); r.fioka += par; r.s450 += (+P.drawer.screws450 || 0) * par; r.s430 += (+P.drawer.screws430 || 0) * par; const m = klizac(d.duzina); kl[m] = (kl[m] || 0) + par; }
        if (ima("shelf", n)) r.polica += kol;
        if (ima("sink", n)) r.sil += kol;
        if (ima("bottom", n)) r.nog += (+P.bottom.legs || 0) * kol;
        if (ima("wallBottom", n)) { const f = +P.wallBottom.factor || 0; r.s680 += f * kol; r.tipl += f * kol; r.nos += f * kol; visecaDno += d.duzina * kol; }
        if (sadrzi(n, "radna")) radna += d.duzina * kol;
        if (ima("aspirator", n)) asp = true;
    }
    const C = Math.ceil, fr = r.front + r.fioka, out = [];
    const dodaj = (artikal, kol, jed = "kom") => { if (kol > 0) out.push({ artikal, kol: Math.round(kol * 100) / 100, jed }); };
    dodaj("Klap šarka ravna", C(r.sarke)); dodaj("Ručica", C(fr)); dodaj("Šraf za ručicu", C(fr * 2));
    Object.keys(kl).sort((a, b) => a - b).forEach(m => dodaj(`Klizač ${m} mm (po paru)`, C(kl[m]), "par"));
    dodaj("Pinovi za police", C(r.polica * (+P.shelf.pins || 0))); dodaj("Silikon sanitarni", C(r.sil)); dodaj("Nogica PVC 100mm", C(r.nog));
    dodaj("Nosač viseći", C(r.nos)); dodaj("Šraf 6x80", C(r.s680)); dodaj("DuoPower tipla 10×80", C(r.tipl));
    dodaj("Šraf 4x50", C(r.s450)); dodaj("Šraf 4x30", C(r.s430)); dodaj("Šraf 4x18", C(r.s418));
    if (visecaDno > 0) { const m = Math.round(visecaDno / 100 * 1.25 * 10) / 10; dodaj("LED traka (po m)", m, "m"); dodaj("LED profil (po m)", m, "m"); }
    if (radna > 0) dodaj("Ugaona lajsna za radnu ploču 4m", C(radna / 100 / 4));
    if (asp) { dodaj("Crevo za aspirator", 1); dodaj("Reducir za crevo aspiratora", 1); }
    // pravila po šifri dela: { code: tekst u nazivu, stavke: [{ artikal, mult }] }
    for (const s of sifre || []) {
        if (!norm(s.code)) continue;
        const ukupno = delovi.filter(d => sadrzi(d.naziv, s.code)).reduce((a, d) => a + d.kol, 0);
        for (const x of s.stavke || []) if (x.artikal) dodaj(x.artikal, C(ukupno * (Number(x.mult) || 0) - 1e-9));
    }
    return out;
}

// ---------- Obračun projekta iz delova (isti oblik rezultata kao obracunaj, za ponudu i PDF-ove) ----------
export function obracunSpoljni(delovi, baza, cene, o = {}) {
    const st = [], dodaj = (grupa, naziv, kol, jed, cena, artikal) => { if (kol > 0) st.push({ grupa, naziv, artikal, kol: Math.round(kol * 100) / 100, jed, cena, iznos: kol * cena }); };
    const nemaCene = [];
    // ploče po materijalu: dezen se prepoznaje po šifri iz naziva materijala (npr. „1715 BS …“, „W908 SM …“)
    const dezenZa = ime => { const n = norm(ime); return (baza || []).filter(d => d.s && n.includes(norm(d.s))).sort((a, b) => b.s.length - a.s.length)[0] || null; };
    const poMat = new Map();
    for (const d of delovi) { const k = d.materijal || "(bez materijala)"; poMat.set(k, (poMat.get(k) || 0) + d.duzina * d.sirina * d.kol * (jeSpojen(d) ? 2 : 1) / 10000); }
    for (const [mat, m2] of poMat) {
        const dz = dezenZa(mat);
        if (!dz) { nemaCene.push("ploča: " + mat); dodaj("Ploče", mat, m2 * (1 + OTPAD), "m²", 0); continue; }
        if (dz.j === "m" || dz.m === "R" || dz.m === "C") { const m = delovi.filter(d => (d.materijal || "(bez materijala)") === mat).reduce((a, d) => a + d.duzina * d.kol / 100, 0); dodaj("Radna ploča", `${dz.s} ${dz.n}`, Math.ceil(m * 10) / 10, dz.j || "m", dz.c); }
        else dodaj("Ploče", `${dz.s} ${dz.n}`, m2 * (1 + OTPAD), "m²", dz.c);
    }
    // kant po traci: ivice dužine (d1, d2) = dužina dela, ivice širine (s1, s2) = širina dela
    const kant = new Map();
    for (const d of delovi) for (const [k, v] of Object.entries(jeSpojen(d) ? kantSpojenog(d) : d.kant || {})) if (v) kant.set(v, (kant.get(v) || 0) + (k[0] === "d" ? d.duzina : d.sirina) * d.kol / 100);
    const KN = o.kant || {};
    for (const [ime, m] of kant) { const n = norm(ime), cena = /pvc/.test(n) ? (KN.pvc || 100) : /2\/42|42/.test(n) ? (KN.abs242 || 400) : (KN.abs || 200); dodaj("Kant", ime, m, "m", cena); }
    // okov po pravilima + ručne izmene i dodatni artikli (🔩 Okov)
    const okov = new Map(okovIzDelova(delovi, o.pravilaOkova, o.pravilaSifre).map(x => [x.artikal, { ...x }]));
    for (const [art, kol] of Object.entries(o.okovIzmene || {})) { const r = okov.get(art); if (r) { r.kol = Math.max(0, Number(kol) || 0); r.rucno = true; } }
    for (const x of o.dodatniOkov || []) { if (!x || !x.artikal || !(Number(x.kol) > 0)) continue; const r = okov.get(x.artikal) || { artikal: x.artikal, kol: 0, jed: x.jed || "kom" }; r.kol += Number(x.kol); r.rucno = true; okov.set(x.artikal, r); }
    for (const [art, r] of okov) { const c = cene[art]; if (c == null) { nemaCene.push(art); continue; } if (r.kol > 0) st.push({ grupa: "Okov", naziv: (o.naziviArtikala || {})[art] || art, artikal: art, kol: r.kol, jed: r.jed, cena: c, iznos: r.kol * c, rucno: !!r.rucno }); }
    if (o.tableZa && !o.table) try { o = { ...o, table: o.tableZa(krojnaSpoljnog(delovi), []) }; } catch (e) { console.error(e); }
    const { materijal, procenat, izrada, km, prevoz, dodatno, izradaProjekta, ukupno, kurs, uv, fin } = zavrsiObracun(st, o);
    const sp = spojeniPregled(delovi), napomeneIzrade = sp.komada ? [`Spojeni delovi 36 mm: ${sp.komada} kom (svaki od 2 iverice po 18 mm – u krojnoj listi duplo). Kant ABS 2/42 u dezenu iverice: ${String(sp.kantM).replace(".", ",")} m.`] : [];
    return { stavke: st, nemaCene, uredjaji: [], napomeneIzrade, materijal, procenat, izrada, km, prevoz, dodatno, izradaProjekta, ukupno, kurs, ukupnoEur: kurs ? ukupno / kurs : null, fin,
        uvecanje: uv * 100, raspon: [Math.round(ukupno * 0.95 / 1000) * 1000, Math.round(ukupno * 1.15 / 1000) * 1000], table: o.table || [] };
}
