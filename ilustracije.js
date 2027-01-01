// Ilustracije pitanja (pravilo korisnika: svako pitanje u aplikaciji je ilustrovano).
// ilu(kljuc, vrednost, opts) → <svg class="ilu"> za izabranu vrednost pitanja (ili null ako pitanje nema sliku).
// Veličina se podešava u stil.css (u dugmetu ~2em, uz padajući izbor ~ 7vh, veliki crtež uz meru ~ 28vh) – crtež ne gura tekst.
import { najvisiBoks, predlogBoksa, boksUzViseci, BOKS_H_MIN, MONTAZA_GORE } from "./plan.js";
const DRVO = "#d2a964", IVICA = "#6b4f2a", RADNA = "#8a8f96", ZID = "#b4b2a9", APARAT = "#5f5e5a", ISTAK = "#d2322d", SVETLO = "#f5c542", BELO = "#f4f1ea", METAL = "#c9ccd1";
const r = (x, y, w, h, f = DRVO, s = IVICA, ext = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${s}" stroke-width=".8" ${ext}/>`;
const l = (x1, y1, x2, y2, s = IVICA, w = 1, ext = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" ${ext}/>`;
const c = (x, y, rr, f = "none", s = IVICA, w = 1) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`;
const t = (x, y, s, size = 7, f = ISTAK, a = "middle") => `<text x="${x}" y="${y}" font-size="${size}" font-family="Segoe UI,Arial,sans-serif" font-weight="700" fill="${f}" text-anchor="${a}">${s}</text>`;
const p = (d, f = "none", s = IVICA, w = 1) => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
// kota: crvena linija sa krajevima
const kota = (x1, y1, x2, y2) => l(x1, y1, x2, y2, ISTAK, 1.3) + (x1 === x2 ? l(x1 - 2, y1, x1 + 2, y1, ISTAK, 1.3) + l(x2 - 2, y2, x2 + 2, y2, ISTAK, 1.3) : l(x1, y1 - 2, x1, y1 + 2, ISTAK, 1.3) + l(x2, y2 - 2, x2, y2 + 2, ISTAK, 1.3));
const precrtano = l(8, 6, 56, 38, ISTAK, 2.2) + l(56, 6, 8, 38, ISTAK, 2.2);
const kvacica = p("M44 30 l4 4 l8 -9", "none", "#2e8b57", 2.4);
const mm = v => Number(v) > 0 ? Math.round(Number(v) * 10) + "" : "";
const da = v => v === true || v === "true" || v === "da";

// garderober odozgo: zid pozadi i sa strane, korpus, front napred (dole) i bočna deko maska; x preslikava levu stranu u desnu
const bocnaMaska = (v, x) => { const q = (a, y, w, h, ...o) => r(x(a, w), y, w, h, ...o), uz = v === "zid";
    return q(2, 1, 60, 3, ZID, ZID) + (uz ? q(2, 1, 4, 42, ZID, ZID) : "") + q(12, 5, 48, 30, BELO) + q(12, 36, 48, 5, DRVO, IVICA) + q(7, uz ? 27 : 5, 4.5, uz ? 14 : 36, ISTAK, ISTAK); };
// ---------- kuhinja: bočni presek (zid levo) ----------
function presek({ boks = false, gornji = true, plafon = false, isticanje = null, vrednost = "", plocice = null, led = false } = {}) {
    let s = l(3, 43, 62, 43, ZID, 1.2) + r(1, 1, 3, 42, ZID, ZID);                                     // pod i zid
    if (plocice === "od poda") s += r(4, 10, 1.6, 33, "#9fc6d9", "#5b8aa3");
    if (plocice === "iznad") s += r(4, 10, 1.6, 12, "#9fc6d9", "#5b8aa3");
    s += r(5.6, 25, 22, 15) + r(5.6, 40, 20, 3, APARAT, APARAT) + r(4, 22, 26, 3, RADNA, "#5d6167") + r(27.6, 25.5, 1.4, 14, DRVO);   // donji, cokla, radna, front
    if (gornji) { const gy = plafon ? 1.5 : 8; s += r(5.6, gy, 11, 14.5 - gy) + r(16.6, gy, 1.2, 14.5 - gy); }
    if (boks) s += r(5.6, 1.2, 15, 5.3, "#e9c77f") + r(20.6, 1.2, 1.2, 5.3);
    if (led && gornji) s += p("M7 15 l-3 6 M11 15 v6 M15 15 l3 6", "none", SVETLO, 1.4);
    if (isticanje === "radna") s += kota(36, 22, 36, 43) + t(46, 35, vrednost || "850");
    if (isticanje === "razmak") s += kota(24, 14.5, 24, 22) + t(40, 20, vrednost || "600");
    if (isticanje === "gornji") s += kota(22, plafon ? 1.5 : 8, 22, 14.5) + t(38, 13, vrednost || (plafon ? "plafon" : "720"));
    if (isticanje === "gornjiDub") s += kota(5.6, 17, 17.8, 17) + t(32, 19, vrednost || "300");
    if (isticanje === "boks") s += kota(26, 1.2, 26, 6.5) + t(40, 7, vrednost);
    if (isticanje === "boksDub") s += kota(5.6, 3.9, 21.8, 3.9) + t(36, 7, vrednost || "450");
    return s;
}
// ---------- kuhinja: pogled spreda (mali niz korpusa) ----------
const donjiSpreda = (x, w, ruc = true) => r(x, 24, w, 15) + (ruc ? l(x + w - 3, 27, x + w - 3, 31, "#3d2b14", 1.4) : "");
const radnaSpreda = (x, w) => r(x, 21.5, w, 2.5, RADNA, "#5d6167");
const gornjiSpreda = (x, w, ruc = true) => r(x, 4, w, 10) + (ruc ? l(x + w - 3, 10, x + w - 3, 13, "#3d2b14", 1.4) : "");
const pod = l(2, 41.5, 62, 41.5, ZID, 1.2) + r(4, 39, 56, 2.5, APARAT, APARAT);
// ---------- osnova (pogled odozgo) ----------
function osnova(oblik, istakniZid = null, sudopera = null) {
    const zid = (d, k) => p(d, "none", istakniZid === k ? ISTAK : ZID, istakniZid === k ? 3 : 2.2), kor = d => p(d, DRVO, IVICA, .8);
    let s = "";
    if (oblik === "ravna" || oblik === "prav") { s += zid("M6 8 H58", "A") + kor("M8 9 H56 V20 H8 Z"); }
    if (oblik === "L") { s += zid("M6 40 V6 H58", null) + kor("M7 38 V7 H18 V38 Z") + kor("M18 7 H56 V18 H18 Z"); if (istakniZid) s += p(istakniZid === "A" ? "M6 40 V6" : "M6 6 H58", "none", ISTAK, 3); }
    if (oblik === "U") { s += zid("M6 40 V6 H58 V40", null) + kor("M7 38 V7 H18 V38 Z") + kor("M18 7 H46 V18 H18 Z") + kor("M46 7 H57 V38 H46 Z"); if (istakniZid) s += p(istakniZid === "A" ? "M6 40 V6" : istakniZid === "B" ? "M6 6 H58" : "M58 6 V40", "none", ISTAK, 3); }
    if (sudopera) { const x = { levo: 12, sredina: 27, desno: 42 }[sudopera] ?? 27; s += r(x, 11, 10, 7, METAL, "#6d7178") + c(x + 5, 14.5, 1.4, "#6d7178", "#6d7178"); }
    return s;
}
const ringle = (n, ind) => (n === 4 ? [[22, 13], [34, 13], [22, 25], [34, 25]] : [[28, 13], [28, 25]]).map(([x, y]) => ind ? c(x, y, 4, "none", "#222", 1.2) + c(x, y, 2, "none", "#222", .8) : c(x, y, 4, "#b33", "#822", 1.2)).join("");
const korpusGarderobera = (x, w, vrsta) => {
    let s = r(x, 3, w, 36, BELO);
    if (vrsta === "sipka" || vrsta === "sipka-fioke") s += l(x + 2, 12, x + w - 2, 12, "#777", 1.6) + p(`M${x + w / 2 - 4} 14 l4 -2 l4 2 v10 h-8 z`, "#9fc6d9", "#5b8aa3", .7);
    if (vrsta === "dveSipke") s += [[9, 11], [27, 29]].map(([a, b]) => l(x + 2, a, x + w - 2, a, "#777", 1.6) + p(`M${x + w / 2 - 4} ${b} l4 -2 l4 2 v8 h-8 z`, "#9fc6d9", "#5b8aa3", .7)).join("") + l(x + 1, 21, x + w - 1, 21, IVICA, 1.4);
    if (vrsta === "police" || vrsta === "sipka") [26, 32].forEach(y => (s += l(x + 1, y, x + w - 1, y, IVICA, 1)));
    if (vrsta === "police") [10, 16, 21].forEach(y => (s += l(x + 1, y, x + w - 1, y, IVICA, 1)));
    if (vrsta === "sipka-fioke" || vrsta === "fioke-police") [27, 31, 35].forEach(y => (s += r(x + 1, y, w - 2, 3.6, DRVO)));
    if (vrsta === "fioke-police") [10, 16, 21].forEach(y => (s += l(x + 1, y, x + w - 1, y, IVICA, 1)));
    if (vrsta === "tv") s += r(x + 2, 15, w - 4, 9, "#222", "#222") + [10, 30].map(y => l(x + 1, y, x + w - 1, y, IVICA, 1)).join("");
    return s;
};
const garderoberSpreda = ({ klizna = false, delovi = 2, ruc = true, gornji = true } = {}) => {
    let s = l(2, 42, 62, 42, ZID, 1.2) + r(10, 39, 44, 3, APARAT, APARAT);
    if (klizna) return s + r(10, 2, 44, 1.6, APARAT, APARAT) + r(10, 4, 24, 35) + r(30, 4, 24, 35, "#c39650") + p("M17 22 h7 m-2 -2 l2 2 l-2 2 M47 22 h-7 m2 -2 l-2 2 l2 2", "none", "#3d2b14", 1.2);
    if (gornji && delovi === 2) s += r(10, 3, 22, 9) + r(32, 3, 22, 9) + (ruc ? l(30, 8, 30, 11, "#3d2b14", 1.4) + l(34, 8, 34, 11, "#3d2b14", 1.4) : "");
    const z0 = gornji && delovi === 2 ? 12.5 : 3;
    s += r(10, z0, 22, 39 - z0) + r(32, z0, 22, 39 - z0) + (ruc ? l(30, 22, 30, 28, "#3d2b14", 1.4) + l(34, 22, 34, 28, "#3d2b14", 1.4) : "");
    return s;
};
// ---------- slike po pitanju ----------
const SLIKE = {
    // ispred stuba u zidu (21.12.): plitak korpus / otvorene police od poda do plafona / maska u ravni frontova – spreda, stub sivo iza
    stubIspred: v => l(2, 44, 62, 44, ZID, 1.2) + r(22, 3, 20, 41, "#d9d4cc", "#7b7369", 'stroke-dasharray="3 2"')
        + (v === "police" ? r(20, 4, 24, 40) + [12, 20, 28, 36].map(y => l(21, y, 43, y, IVICA, .8)).join("")
            : v === "maska" ? r(20, 26, 24, 18, BELO) + r(18, 23, 28, 3, RADNA, "#5d6167")
            : r(20, 26, 24, 18) + r(18, 23, 28, 3, RADNA, "#5d6167") + l(32, 26, 32, 44) + l(28, 30, 30, 30, IVICA, 1.4) + l(34, 30, 36, 30, IVICA, 1.4))
        + t(54, 14, v === "police" ? "police" : v === "maska" ? "deko" : "korpus", 6, ISTAK),
    // deko maska uz korpus (meni korpusa, 21.12.): crvena maska – cela visina / ispod radne do poda / uz viseći / uz viseći i boks
    dekoKorpusa: v => r(14, 2, 30, 6, "#e8dcc4") + r(14, 9, 30, 13) + r(12, 27, 34, 2.5, RADNA, "#5d6167") + r(14, 30, 30, 13) + l(2, 43.5, 62, 43.5, ZID, 1.2)
        + (v === "cela" ? r(44, 2, 3, 41.5, ISTAK, ISTAK) : v === "donja" ? r(44, 27, 3, 16.5, ISTAK, ISTAK) : v === "gornja" ? r(44, 9, 3, 13, ISTAK, ISTAK) : v === "gornjaBoks" ? r(44, 2, 3, 20, ISTAK, ISTAK) : ""),
    // žičani element uz rernu (Mere, 21.12.): uski korpus sa korpom pored rerne; strana levo/desno
    zica: v => r(4, 14, 56, 3, RADNA, "#5d6167") + r(28, 17, 26, 26, BELO) + r(31, 21, 20, 12, "none", IVICA) + t(41, 39, "rerna", 5)
        + (v === "da" || v === true ? r(17, 17, 11, 26, DRVO, ISTAK) + [24, 30, 36].map(y => l(19, y, 26, y, IVICA, .8)).join("") : r(6, 17, 22, 26)),
    zicaSirina: v => r(4, 14, 56, 3, RADNA, "#5d6167") + r(20, 17, Math.max(5, Number(v) / 2), 26, DRVO, ISTAK) + t(32, 10, `${Number(v) * 10} mm`, 6, ISTAK),
    zicaStrana: v => r(4, 14, 56, 3, RADNA, "#5d6167") + r(22, 17, 20, 26, BELO) + r(25, 21, 14, 12, "none", IVICA)
        + (v === "desno" ? r(42, 17, 9, 26, DRVO, ISTAK) : r(13, 17, 9, 26, DRVO, ISTAK)),
    // ugradni frižider – vrata niše (Mere, 21.12.): 1 vrata ili 2 (zamrzivač dole), iznad pregrade gornja vrata
    frizVrata: v => r(22, 2, 22, 41) + l(22, 10, 44, 10, IVICA, 1.4) + (Number(v) === 1 ? "" : l(22, 29, 44, 29, ISTAK, 1.4))
        + t(54, 7, "gornja", 5) + t(54, Number(v) === 1 ? 27 : 20, Number(v) === 1 ? "niša" : "friž.", 5) + (Number(v) === 1 ? "" : t(54, 37, "zamrz.", 5)),
    // mere i raspored kuhinje
    radnaDubina: v => l(6, 4, 6, 42, ZID, 2.4) + r(8, 18, 40, 4, RADNA, "#5d6167") + r(8, 22, 35, 20) + l(8, 11, 48, 11, ISTAK, 1.4) + l(8, 8, 8, 14, ISTAK, 1.2) + l(48, 8, 48, 14, ISTAK, 1.2) + t(28, 8, mm(v), 7, ISTAK),
    radnaVisina: v => presek({ isticanje: "radna", vrednost: mm(v) }),
    razmak: v => presek({ isticanje: "razmak", vrednost: mm(v) }),
    boksVisina: v => v > 0 ? presek({ boks: true, isticanje: "boks", vrednost: mm(v) }) : null,
    gornjiVisina: v => presek({ isticanje: "gornji", plafon: v === "plafon", vrednost: v === "plafon" ? "plafon" : mm(v) }),
    gornjiDubina: v => presek({ isticanje: "gornjiDub", vrednost: mm(v) }),
    boksevi: v => presek({ boks: da(v) }) + (da(v) ? kvacica : l(32, 2, 60, 2, ZID, 1) + t(46, 9, "bez boksa", 6, ISTAK)),
    boksDubina: v => presek({ boks: true, isticanje: "boksDub", vrednost: mm(v) }),
    plociceOdPoda: v => presek({ plocice: v === "da" ? "od poda" : "iznad" }) + t(48, 12, v === "da" ? "od poda" : "iznad radne", 6, "#5b8aa3"),
    plocice: () => presek({ plocice: "iznad" }),
    oblik: v => osnova(v),
    sudoperaZid: v => osnova(v === "C" ? "U" : "L", v),
    zid: (v, o) => osnova(o && o.oblik === "U" ? "U" : "L", v),
    sudopera: v => osnova("ravna", null, v) + (v === "odvod" ? c(32, 8, 3, "#2f7fd0", "#fff") + t(32, 34, "odvod", 7, "#2f7fd0") : ""),
    bezPlocica: v => pod + radnaSpreda(4, 56) + donjiSpreda(4, 28) + donjiSpreda(32, 28) + gornjiSpreda(4, 28) + gornjiSpreda(32, 28) + (v === "obloga" ? r(4, 14, 56, 6, DRVO) : v === "plocice" ? r(4, 14, 56, 6, "#dfe9ee", "#5b8aa3") + [12, 20, 28, 36, 44, 52].map(x => l(x, 14, x, 20, "#5b8aa3", .7)).join("") : ""),
    masina: v => pod + radnaSpreda(4, 56) + donjiSpreda(4, 18) + (Number(v) ? r(22, 24, Number(v) === 45 ? 11 : 15, 15, METAL, "#6d7178") + t(Number(v) === 45 ? 27.5 : 29.5, 34, Number(v) * 10, 5, "#333") + donjiSpreda(Number(v) === 45 ? 33 : 37, Number(v) === 45 ? 27 : 23) : donjiSpreda(22, 38) + l(28, 28, 52, 36, ISTAK, 1.6) + l(52, 28, 28, 36, ISTAK, 1.6)),
    rerna: v => v === "stub" ? pod + r(4, 3, 16, 36) + r(6, 18, 12, 9, "#2b2b2b", "#111") + l(7, 19.5, 17, 19.5, METAL, 1) + radnaSpreda(20, 40) + donjiSpreda(20, 20) + donjiSpreda(40, 20) + r(26, 20, 12, 1.5, "#222", "#222")
        : v === "sporet" ? pod + radnaSpreda(4, 20) + donjiSpreda(4, 20) + r(24, 21, 16, 18, BELO, "#888") + r(26, 27, 12, 8, "#2b2b2b") + [27, 30, 33, 36].map(x => c(x, 23.5, .8, "#444", "#444")).join("") + radnaSpreda(40, 20) + donjiSpreda(40, 20)
        : v === "ne" ? pod + radnaSpreda(4, 56) + donjiSpreda(4, 28) + donjiSpreda(32, 28) + r(14, 20, 14, 1.5, "#222", "#222")
        : pod + radnaSpreda(4, 56) + donjiSpreda(4, 18) + r(22, 24, 18, 15, "#2b2b2b", "#111") + l(24, 26.5, 38, 26.5, METAL, 1.2) + donjiSpreda(40, 20) + r(24, 20, 14, 1.5, "#222", "#222"),
    kuvanje: v => SLIKE.rerna(v),
    mikrotalasna: v => pod + r(18, 3, 22, 36) + (v === "ugradna" || da(v) ? r(21, 9, 16, 8, "#2b2b2b", "#111") + r(33, 10, 3, 6, "#555", "#555") : r(21, 9, 16, 8, DRVO) + t(29, 30, "bez", 6)) + r(21, 20, 16, 9, "#2b2b2b", "#111"),
    mikro: v => SLIKE.mikrotalasna(v),
    kanta: v => pod + radnaSpreda(4, 56) + donjiSpreda(4, 56) + (da(v) ? r(20, 21, 24, 3, "#5d6167", "#444") + r(21, 24, 22, 14, "#8a8f96", "#555", 'rx="1.5"') + l(26, 27, 26, 35, "#6d7178", 1) + l(32, 27, 32, 35, "#6d7178", 1) + l(38, 27, 38, 35, "#6d7178", 1) : precrtano),   // ugradna kanta za đubre u korpusu sudopere
    popupSuko: v => r(6, 26, 52, 5, RADNA, "#5d6167") + (da(v) ? r(28, 14, 8, 12, "#eee", "#777") + c(32, 19, 2.2, "#ccc", "#777") + p("M32 6 v5 m-2 -2 l2 -3 l2 3", "none", ISTAK, 1.2) : precrtano),
    frizider: v => v === "ugradni" ? r(18, 3, 26, 38) + l(18, 16, 44, 16) + l(40, 7, 40, 12, "#3d2b14", 1.4) + l(40, 20, 40, 28, "#3d2b14", 1.4) + r(15, 3, 3, 38, DRVO) + r(44, 3, 3, 38, DRVO)
        : v === "samostojeci" ? r(20, 4, 22, 37, METAL, "#6d7178", 'rx="2"') + l(20, 17, 42, 17, "#6d7178") + l(38, 8, 38, 13, "#444", 1.4) + l(38, 21, 38, 29, "#444", 1.4)
        : r(20, 4, 22, 37, METAL, "#6d7178", 'rx="2"') + precrtano,
    frizVrata: v => r(18, 3, 26, 38) + (Number(v) === 2 ? l(18, 16, 44, 16) + l(40, 7, 40, 12, "#3d2b14", 1.4) + l(40, 20, 40, 28, "#3d2b14", 1.4) : l(40, 14, 40, 26, "#3d2b14", 1.4)),
    ploca: v => r(12, 6, 40, 26, "#1d1d1d", "#000", 'rx="2"') + ringle(v === "mala" ? 2 : 4, true),
    plocaTip: v => r(12, 6, 40, 26, "#1d1d1d", "#000", 'rx="2"') + ringle(4, v === "indukciona") + (v === "indukciona" ? t(32, 41, "indukcija", 6, "#333") : t(32, 41, "staklokeramika", 6, "#333")),
    visokar: v => pod + radnaSpreda(24, 36) + donjiSpreda(24, 18) + donjiSpreda(42, 18) + gornjiSpreda(24, 36) + (da(v) ? r(4, 3, 20, 36) + l(14, 3, 14, 39) + l(12, 18, 12, 24, "#3d2b14", 1.4) + l(16, 18, 16, 24, "#3d2b14", 1.4) : r(4, 3, 20, 36, "none", ZID, 'stroke-dasharray="2 2"')),
    gornji: v => pod + radnaSpreda(4, 56) + donjiSpreda(4, 28) + donjiSpreda(32, 28) + (da(v) ? gornjiSpreda(4, 28) + gornjiSpreda(32, 28) : r(4, 4, 56, 10, "none", ZID, 'stroke-dasharray="2 2"')),
    rucice: v => pod + radnaSpreda(4, 56) + donjiSpreda(4, 28, da(v)) + donjiSpreda(32, 28, da(v)) + gornjiSpreda(4, 28, da(v)) + gornjiSpreda(32, 28, da(v)) + (da(v) ? "" : t(32, 19.5, "push", 6, ISTAK)),
    // sistem otvaranja (24.12.): presek gornje ivice donjeg korpusa – radna ploča, front, ono za šta se hvata
    otvaranje: v => { const tamno = "#3a2a17", bela = "#f4f1ea", pl = r(6, 6, 46, 6, RADNA, "#5d6167");
        if (v === "golaAlu") return pl + p("M8 12 H30 V28 H38 V42 H8 Z", bela, IVICA, .9) + p("M38 13 H31 V27 H38 V25", "none", "#8d9499", 2.2) + r(39, 20, 6, 22) + p("M56 12 C54 15 50 15 42 16 M42 16 l4 -2.4 M42 16 l4 2.4", "none", ISTAK, 1.8);
        if (v === "golaDeko") return pl + p("M8 12 H26 V26 H38 V42 H8 Z", bela, IVICA, .9) + r(26, 12, 5, 14) + r(31, 21, 6, 5) + r(39, 20, 6, 22) + p("M56 12 C54 15 50 15 42 15 M42 15 l4 -2.4 M42 15 l4 2.4", "none", ISTAK, 1.8);
        if (v === "gero") return pl + p("M8 12 H32 V26 H38 V42 H8 Z", bela, IVICA, .9) + r(32, 12, 6, 14) + p("M39 26 L43.5 20 H45.5 V42 H39 Z", DRVO, IVICA, .9) + p("M58 12 C56 17 51 17 44 19 M44 19 l3.6 -3 M44 19 l4.4 1.4", "none", ISTAK, 1.8);
        return pl + r(8, 12, 29, 30, bela, IVICA) + r(39, 12.5, 6, 29.5) + (v === "push" ? r(27, 17, 10, 3.4, METAL, "#6d7178") + p("M59 19 H47 M47 19 l4 -2.6 M47 19 l4 2.6", "none", ISTAK, 1.8) : p("M45 18 h5 v9 h-5", "none", tamno, 2.2)); },
    rucicaMasine: v => r(4, 6, 56, 5, RADNA, "#5d6167") + r(10, 13, 44, 27, DRVO, IVICA) + (v === "preko" ? r(20, 11.6, 24, 3.6, METAL, "#6d7178") + p("M20 15.2 h24 l-1.5 2 h-21 z", "#00000033", "none") : r(20, 17, 24, 7, METAL, "#6d7178", 'rx="1.5"') + r(21.6, 18.6, 20.8, 3.8, "#2b2d30", "none")),
    golaBoja: v => pod + r(8, 10, 48, 4, RADNA, "#5d6167") + r(10, 14, 44, 5, v === "crna" ? "#1e2022" : "#c4c8cb", "#6d7178") + r(10, 19, 21.5, 20) + r(32.5, 19, 21.5, 20),
    lajsnaPreko: v => pod + r(4, da(v) ? 15 : 18.5, 56, 2.5, RADNA, "#5d6167") + (da(v) ? r(4, 17.5, 56, 3.5, "#8a6636", IVICA) : r(4, 21, 18, 3, "#8a6636", IVICA) + r(42, 21, 18, 3, "#8a6636", IVICA)) + r(4, 24, 18, 15) + r(22, da(v) ? 21 : 21, 20, 18, "#cfd3d6", "#6d7178") + t(32, 32, "mašina", 5, "#333") + r(42, 24, 18, 15),
    led: v => pod + radnaSpreda(4, 56) + donjiSpreda(4, 28) + donjiSpreda(32, 28) + gornjiSpreda(4, 28) + gornjiSpreda(32, 28)
        + (v === "nema" || v === false || v === "false" ? "" : p("M8 14.5 l-3 6 M18 14.5 v6 M28 14.5 l2 6 M36 14.5 l-2 6 M46 14.5 v6 M56 14.5 l3 6", "none", SVETLO, 1.5))
        + (v === "prekidac" ? r(54, 26, 5, 7, "#eee", "#777") + l(56.5, 28, 56.5, 31, "#777", 1.2) : v === "nema" || v === false || v === "false" ? l(8, 17, 56, 17, ISTAK, 1.6) : ""),
    ledDaljinski: v => da(v) ? r(24, 6, 16, 32, "#333", "#111", 'rx="4"') + c(32, 14, 3.5, SVETLO, SVETLO) + c(28, 24, 1.6, "#999", "#999") + c(36, 24, 1.6, "#999", "#999") + c(32, 30, 1.6, "#999", "#999") : r(24, 6, 16, 32, "#333", "#111", 'rx="4"') + precrtano,
    aspirator: v => pod + radnaSpreda(4, 56) + donjiSpreda(4, 56) + gornjiSpreda(4, 18) + gornjiSpreda(42, 18) + (da(v) ? r(22, 4, 20, 8) + p("M23 12 h18 l-3 3 h-12 z", METAL, "#6d7178") + p("M27 17 v2 M32 17 v2 M37 17 v2", "none", "#bbb", 1) : gornjiSpreda(22, 20)),
    policeGornji: v => r(16, 3, 32, 38) + (v === "auto" ? [16, 28].map(y => l(17, y, 47, y, IVICA, 1.2, 'stroke-dasharray="2 2"')).join("") + t(32, 24, "auto", 7) : Array.from({ length: Number(v) || 0 }, (_, i) => l(17, 3 + 38 * (i + 1) / ((Number(v) || 0) + 1), 47, 3 + 38 * (i + 1) / ((Number(v) || 0) + 1), IVICA, 1.4)).join("")),
    police: v => v === "" || v == null ? SLIKE.policeGornji("auto") : SLIKE.policeGornji(Number(v)),
    strujaFaza: v => r(22, 8, 20, 20, "#eee", "#777", 'rx="3"') + (v === "ne" ? t(32, 23, "?", 13, "#777") : (v === "tro" ? ["#7a4a1c", "#222", "#888", "#2f6fd0", "#3c9a3c"] : ["#7a4a1c", "#2f6fd0", "#3c9a3c"]).map((b, i, a) => l(32 - (a.length - 1) * 2.5 + i * 5, 28, 32 - (a.length - 1) * 2.5 + i * 5, 41, b, 2)).join("") + t(32, 21, v === "tro" ? "400V" : "230V", 6, "#333")),
    // garderober
    vrata: v => v === "klizna" ? garderoberSpreda({ klizna: true }) : v === "obicna" ? garderoberSpreda({ delovi: 1 }) : v === "" ? r(20, 4, 24, 36) + t(32, 25, "auto", 7) : r(20, 4, 24, 36) + (Number(v) === 2 ? l(32, 4, 32, 40) + l(30, 19, 30, 25, "#3d2b14", 1.4) + l(34, 19, 34, 25, "#3d2b14", 1.4) : l(40, 19, 40, 25, "#3d2b14", 1.4)),
    jednaVrata: v => garderoberSpreda({ delovi: da(v) ? 1 : 2 }),
    gornjiG: v => garderoberSpreda({ gornji: da(v), delovi: 2 }),
    gornjiNacin: v => v === "ne" ? garderoberSpreda({ gornji: false }) : v === "jednaVrata" ? garderoberSpreda({ gornji: false }) + l(10, 12.5, 54, 12.5, "#3d2b14", 1, 'stroke-dasharray="2 1.5"') : garderoberSpreda({ gornji: true, delovi: 2 }),
    dubina: v => r(8, 6, 48, 2, ZID, ZID) + r(10, 8, 44, Number(v) === 58 ? 26 : 28, BELO) + r(10, Number(v) === 58 ? 34 : 36, 44, 2.5) + kota(58, 8, 58, Number(v) === 58 ? 34 : 36) + t(46, 24, mm(v), 7),
    // pogled odozgo (front dole): uz zid = uska maska samo napred, u ravni sa frontom; vidna = cela dubina (25.12.)
    levo: v => bocnaMaska(v, x => x),
    desno: v => bocnaMaska(v, (x, w) => 64 - x - w),
    ugao: v => p("M6 40 V6 H58", "none", ZID, 2.2) + (v === "L" ? p("M7 38 V7 H32 V18 H18 V38 Z", BELO) + t(42, 32, "L", 9) : p("M7 38 V7 H18 V38 Z", BELO) + p("M18 7 H56 V18 H18 Z", BELO) + r(7, 7, 11, 11, "#ddd", "#999", 'stroke-dasharray="2 1.5"') + t(40, 32, "slepi", 7)),
    gornjiKorpus: v => garderoberSpreda({ gornji: da(v) }),
    grupa: v => v === "garderober" ? korpusGarderobera(18, 28, "sipka") : pod + radnaSpreda(14, 36) + donjiSpreda(14, 36) + gornjiSpreda(14, 36),
    gVrsta: v => korpusGarderobera(18, 28, v),
    fioke: v => r(16, 4, 32, 36) + (v === "B" ? [[4, 9], [13, 9], [22, 18]] : v === "C" ? [[4, 9], [13, 9], [22, 8.8], [31, 8.8]] : [[4, 9], [13, 9], [22, 9], [31, 9]]).map(([y, h]) => r(17, y + .3, 30, h - .6) + l(28, y + 2.5, 36, y + 2.5, "#3d2b14", 1.2)).join(""),
    gFioke: v => r(18, 3, 28, 36, BELO) + Array.from({ length: Number(v) || 3 }, (_, i) => r(19, 39 - (i + 1) * 5.6, 26, 5)).join(""),
    fiokeR: v => v === "J" ? r(16, 4, 32, 36) + [0, 1, 2, 3].map(i => r(17, 4.3 + i * 9, 30, 8.4) + l(28, 6.8 + i * 9, 36, 6.8 + i * 9, "#3d2b14", 1.2)).join("") + t(32, 44, "=", 6, "#333") : SLIKE.fioke(v),
    fiokeBroj: v => { const n = Number(v) || 4, hh = 36 / n; return r(16, 4, 32, 36) + Array.from({ length: n }, (_, i) => r(17, 4.3 + i * hh, 30, hh - .6) + l(28, 4 + i * hh + hh / 2, 36, 4 + i * hh + hh / 2, "#3d2b14", 1.2)).join(""); },
    kantKorpusa: v => r(12, 6, 40, 30, v === "front" ? DRVO : v === "korpus" ? "#efe9dd" : BELO, "#999") + r(12, 6, 40, 3, v === "front" ? "#b5893f" : v === "korpus" ? "#cfc3ad" : "#fff", "#666") + t(32, 26, v === "front" ? "dezen" : v === "korpus" ? "korpus" : "W908", 7, "#333"),
    // dužine zidova (osnova, istaknut zid koji se meri)
    duzina: (v, o = {}) => osnova(o.oblik === "L" || o.oblik === "U" ? o.oblik : "ravna", "A") + (o.oblik === "L" || o.oblik === "U" ? "" : kota(6, 30, 58, 30) + t(32, 40, mm(v), 7)),
    duzina2: (v, o = {}) => osnova(o.oblik === "U" ? "U" : "L", "B"),
    duzina3: () => osnova("U", "C"),
    // frižider i mere jednog korpusa (kota na kutiji)
    frizSirina: v => r(20, 4, 22, 34, METAL, "#6d7178", 'rx="2"') + kota(20, 41, 42, 41) + t(52, 24, mm(v), 7),
    frizVisina: v => r(20, 4, 22, 34, METAL, "#6d7178", 'rx="2"') + kota(48, 4, 48, 38) + t(56, 24, mm(v), 6),
    frizDubina: v => r(8, 6, 3, 34, ZID, ZID) + r(11, 8, 34, 30, METAL, "#6d7178", 'rx="2"') + kota(11, 41, 45, 41) + t(54, 26, mm(v), 7),
    sirina: v => p("M12 12 l6 -6 h30 v28 l-6 6 Z", "#e9dcc6") + r(12, 12, 30, 28) + kota(12, 43, 42, 43) + t(54, 26, mm(v) || "auto", 6),
    visina: v => p("M12 12 l6 -6 h30 v28 l-6 6 Z", "#e9dcc6") + r(12, 12, 30, 28) + kota(6, 12, 6, 40) + t(54, 26, mm(v) || "auto", 6),
    dubina3d: v => p("M12 12 l6 -6 h30 v28 l-6 6 Z", "#e9dcc6") + r(12, 12, 30, 28) + kota(43, 41, 49, 35) + t(56, 26, mm(v) || "auto", 6),
    kolicina: v => [0, 1, 2].map(i => r(10 + i * 14, 10 + i * 2, 16, 26)).join("") + t(54, 40, "×" + (Number(v) || 1), 8),
    dezen: () => r(10, 6, 44, 32, DRVO) + p("M10 14 q11 -4 22 0 t22 0 M10 24 q11 -4 22 0 t22 0 M10 33 q11 -4 22 0 t22 0", "none", "#b5893f", .8),
    nogice: v => { const n = Math.min(Math.max(Number(v) || 10, 3), 22) * 1.2; return l(4, 42, 60, 42, ZID, 1.2) + r(14, 6, 36, 36 - n) + [17, 45].map(x => r(x, 42 - n, 2.5, n, APARAT, APARAT)).join("") + kota(56, 42 - n, 56, 42) + t(32, 24 - n / 2, mm(v) || "100", 8, "#333"); },
    cokla: v => l(4, 42, 60, 42, ZID, 1.2) + r(14, 6, 36, 24) + [17, 45].map(x => r(x, 30, 2.5, 12, APARAT, APARAT)).join("") + (da(v) ? r(13, 31, 38, 10, DRVO) + t(32, 39, "cokla", 6, "#333") : t(32, 39, "bez", 6)),
    dekoStrana: v => r(18, 6, 28, 34, BELO, "#999") + r(22, 10, 20, 26) + (v === "levo" || v === "obe" ? r(13, 4, 5, 38, DRVO, IVICA, 'stroke-width="1.4"') : "") + (v === "desno" || v === "obe" ? r(46, 4, 5, 38, DRVO, IVICA, 'stroke-width="1.4"') : "") + (v === "ne" || !v ? precrtano : ""),
    dubinaMeri: v => r(8, 10, 34, 26, BELO, "#999") + (v === "lesonit" ? r(6, 10, 2, 26, "#b9b2a6", "#777") : "") + (v === "front" || v === "lesonit" ? r(43.5, 10, 3, 26, DRVO) : "") + kota(v === "lesonit" ? 6 : 8, 40, v === "front" || v === "lesonit" ? 46.5 : 42, 40) + t(56, 26, v === "lesonit" ? "+23" : v === "front" ? "+20" : "0", 7),
    korpusDezen: () => r(12, 6, 40, 32, "#efe9dd", "#999") + l(12, 18, 52, 18, "#999", 1) + l(12, 28, 52, 28, "#999", 1) + p("M14 10 q9 -3 18 0 t18 0", "none", "#b5893f", .8) + t(32, 36, "korpus", 6, "#333"),
    sarke: v => r(10, 8, 4, 28, BELO, "#777") + r(50, 8, 4, 28, BELO, "#777") + r(14, 8, 36, 2, "#d9d4c9", "#999") + (v === "koleno" ? r(15, 32, 34, 4, DRVO) : r(9, 36, 46, 4, DRVO)) + t(32, 24, v === "koleno" ? "u korpusu" : "preko", 6, "#333"),
    dekoVisina: v => l(4, 42, 60, 42, ZID, 1.2) + r(20, 6, 26, 26) + [23, 41].map(x => r(x, 32, 2.5, 10, APARAT, APARAT)).join("") + r(13, 6, 5, v === "korpus" ? 26 : 36, DRVO, IVICA, 'stroke-width="1.4"') + r(48, 6, 5, v === "korpus" ? 26 : 36, DRVO, IVICA, 'stroke-width="1.4"'),
    dekoGore: v => r(16, 12, 32, 28) + (da(v) ? r(13, 7, 38, 5, "#e9c77f", IVICA, 'stroke-width="1.4"') : precrtano),
    // podešavanja
    formatMasine: v => r(14, 4, 26, 34, "#fff", "#777") + p("M32 4 v8 h8", "#eee", "#777") + [16, 22, 28].map(y => l(18, y, 36, y, "#999", 1.2)).join("") + t(27, 35, v === "opsti" ? "CSV" : v === "optiplanning" ? "OP" : v === "bnest" ? "bN" : "TAB", 7, "#2f6fd0") + r(44, 18, 16, 14, APARAT, "#333") + l(52, 32, 52, 38, "#333", 1.5),
    uvecanje: v => p("M10 22 L26 6 H52 V38 H26 Z", "#fff3d6", "#b5893f") + c(20, 22, 2.5, "#fff", "#b5893f") + t(40, 26, Number(v) ? "+" + v + "%" : "0%", 9),
    uvecanjeNa: v => c(32, 22, 16, v === "materijal" ? "#eee" : "#f5c4b3", "#993c1d") + (v === "materijal" ? p("M32 22 L32 6 A16 16 0 0 1 47 27 Z", "#f5c4b3", "#993c1d") : "") + t(32, 25, v === "materijal" ? "mat." : "sve", 7, "#712b13"),
    procenat: v => r(8, 34 - 26, 18, 26, "#c9ccd1", "#6d7178") + r(36, 34 - Math.min(30, 26 * (Number(v) || 0) / 100), 18, Math.min(30, 26 * (Number(v) || 0) / 100), DRVO) + l(4, 34, 60, 34, "#777", 1) + t(17, 41, "mat.", 6, "#333") + t(45, 41, (Number(v) || 0) + "%", 6, ISTAK),
    zidMera: (v, o) => SLIKE.zid(v, o),
    stubDeo: v => r(20, 3, 24, 37) + l(20, 16, 44, 16) + l(20, 26, 44, 26) + r(20, v === "gornji" ? 3 : v === "nise" ? 16 : 26, 24, v === "gornji" ? 13 : 10, "none", ISTAK, 'stroke-width="2"')
};
// sinonimi ključeva (isto pitanje na više mesta)
// mere frižidera (crvena kota na meri koja se upisuje), niša mikrotalasne, boksevi samo na jednom zidu
const frizMera = (koja, v) => { let s = l(2, 42, 62, 42, ZID, 1.2) + r(16, 6, 3, 36, DRVO) + r(45, 6, 3, 36, DRVO) + r(16, 3, 32, 3, DRVO) + r(20, 9, 24, 33, METAL, "#6d7178", 'rx="2"') + l(20, 20, 44, 20, "#6d7178");
    if (koja === "sirina") s += kota(20, 7.5, 44, 7.5) + t(32, 5.5, mm(v) || "600", 5.5);
    if (koja === "visina") s += kota(53, 9, 53, 42) + t(58, 27, mm(v) || "1860", 5, ISTAK, "middle");
    if (koja === "dubina") s = l(2, 42, 62, 42, ZID, 1.2) + r(2, 2, 3, 40, ZID, ZID) + r(8, 9, 30, 33, METAL, "#6d7178", 'rx="2"') + kota(8, 6, 38, 6) + t(23, 4.5, mm(v) || "650", 5.5);
    return s; };
Object.assign(SLIKE, {
    frizSirina: v => frizMera("sirina", v), frizVisina: v => frizMera("visina", v), frizDubina: v => frizMera("dubina", v),
    mikroNisa: v => pod + r(18, 3, 22, 36) + r(21, 8, 16, Number(v) === 45 ? 11 : 9, "#2b2b2b", "#111") + kota(44, 8, 44, Number(v) === 45 ? 19 : 17) + t(53, 15, (Number(v) || 38) * 10, 5.5) + r(21, 22, 16, 9, "#2b2b2b", "#111"),
    bokseviZid: (v, o) => osnova(o && o.oblik === "U" ? "U" : "L", v === "svi" ? null : v) + t(32, 42, v === "svi" ? "boksevi: svi zidovi" : "boksevi: samo ovaj zid", 5.5)
});
// boks iznad aspiratora (presek sa strane): zid levo, plafon gore; plići boks odmaknut od zida, crevo prolazi iza
SLIKE.boksCrevo = v => { const c = Number(v) || 0, k = c ? 1 + c * 0.55 : 0;
    return r(2, 2, 3, 40, ZID, ZID) + l(5, 3, 62, 3, ZID, 1.2) + r(5 + k, 5, 26 - k, 11, DRVO) + r(31, 5, 1.6, 11, DRVO) + r(5, 18, 20, 13, DRVO) + r(25, 18, 1.6, 13, DRVO)
        + r(12, 31, 14, 3, METAL, "#6d7178") + r(15, 34, 8, 3, "#3a3d42", "#2a2c30")
        + (c ? r(5.8, 3.5, k - 1.6, 24, "#9aa0a8", "#6d7178", 'rx="1"') + kota(5, 2.2, 5 + k, 2.2) + t(5 + k + 2, 10, c * 10 + " mm", 5, ISTAK) : t(47, 12, "pun boks", 5))
        + t(44, 26, c ? "crevo iza boksa" : "crevo kroz boks", 4.6); };
const ALIAS = { rernaJedan: "rerna", uzaZid: "zid" };
export function ilu(kljuc, vrednost, opts = {}) {
    const f = SLIKE[ALIAS[kljuc] || kljuc];
    if (!f) return null;
    let telo; try { telo = f(vrednost, opts); } catch (e) { return null; }
    if (!telo) return null;
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 64 44"); svg.setAttribute("class", "ilu" + (opts.klasa ? " " + opts.klasa : "")); svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = telo;
    return svg;
}
// ugao odozgo: L = levi ugao (levi i čeoni zid), D = desni ugao (čeoni i desni zid); drugi = slepi korpus je na drugom zidu ugla
function slepiOdozgo(ugao, drugi, U) {
    const x0 = 5, x1 = 59, g = 5, d = 11, S = "#e8b9a5", z = r(2, 2, 60, 3, ZID, ZID) + (ugao === "L" || U ? r(2, 2, 3, 40, ZID, ZID) : "") + (ugao === "D" || U ? r(59, 2, 3, 40, ZID, ZID) : "");
    const naCeonom = ugao === "L" ? drugi : !drugi, lev = ugao === "L", bx = lev ? x0 : x1 - d, drugaS = lev ? x1 - d : x0;
    const ceo = naCeonom ? [lev ? x0 : x1 - 20, 20] : [lev ? x0 + d + 1 : x1 - d - 21, 20], boc = naCeonom ? [g + d + 1, 14] : [g, 20];
    const ost = lev ? [ceo[0] + ceo[1], U ? x1 - d : x1] : [U ? x0 + d : x0, ceo[0]];
    return z + r(ost[0], g, Math.max(2, ost[1] - ost[0]), d) + r(bx, boc[0] + boc[1], d, 40 - boc[0] - boc[1]) + (U ? r(drugaS, g + (ugao ? 0 : 0), d, 35, DRVO, IVICA) : "")
        + r(ceo[0], g, ceo[1], d, naCeonom ? S : DRVO, naCeonom ? ISTAK : IVICA) + r(bx, boc[0], d, boc[1], naCeonom ? DRVO : S, naCeonom ? IVICA : ISTAK) + t(naCeonom ? ceo[0] + (lev ? 13 : 7) : bx + (lev ? 17 : -6), naCeonom ? 23 : 22, "slepi", 5.5);
}
// dodatne slike za jedan korpus i garderober (vrednosti true/false)
Object.assign(SLIKE, {
    stubRerna: v => SLIKE.rerna(da(v) ? "stub" : "ne"),
    gRucice: v => garderoberSpreda({ delovi: 2, ruc: da(v) }) + (da(v) ? "" : t(32, 25, "push", 7))
});
// ===== Crteži u razmeri (pitanja u merama): presek zida i frižider po upisanim merama =====
// visine iz mera: radna, dno visećih (gornja ivica pločica), boks = 1/3 slobodnog prostora iznad pločica (300–500 mm), viseći = ostatak
export function visineIzMera(m = {}) {
    const r = v => Math.round(v * 10) / 10, H = Number(m.visina) || 260, radna = m.radnaVisina ?? m.plocice ?? 85;
    const dno = m.plocice ? m.plocice + (m.plociceVisina || 60) : radna + 60;
    const vrhMax = H - MONTAZA_GORE - 1.8, slob = vrhMax - dno;                       // plafon − 10 mm − 18 mm deko lajsna
    if (m.boksevi === "da") { const s = slob - 1.8,
        topovi = m.boksIznadProzora === "ne" ? [] : ["", "2", "3"].filter((sf, i) => Number(m["prozor" + sf + "Sirina"]) > 0 && (i === 0 || (Number(m.prozora) || 1) > i) && m["boksZid" + (m["prozor" + sf + "Zid"] || "A")] !== "ne")
            .map(sf => (Number(m["prozor" + sf + "Parapet"]) || 90) + (Number(m["prozor" + sf + "Visina"]) || 140)),
        naj = najvisiBoks({ stubovi: (m.vrata || []).filter(q => q && q.sirina > 0 && m["boksZid" + (q.zid || "A")] !== "ne").map(q => ({ zid: q.zid, x: q.od || 0, sirina: q.sirina, vrsta: "vrata", visina: q.visina, odPoda: q.odPoda })) }, vrhMax, dno),
        auto = Math.min(naj, m.visecaUzBoks > 0 ? boksUzViseci(s, vrhMax, topovi, m.visecaUzBoks) : predlogBoksa(s, vrhMax, topovi)), boks = m.boksVisina > 0 ? Math.min(naj, Math.max(BOKS_H_MIN, s - 30), Math.max(BOKS_H_MIN, m.boksVisina)) : auto; return { H, radna, dno, boks, boksAuto: auto, gornji: r(s - boks), slob: r(s) }; }
    return { H, radna, dno, boks: 0, boksAuto: 0, gornji: m.gornjiVisina ?? 72, slob: r(slob) };
}
const RAZMERA = new Set(["visina", "radnaDubina", "radnaVisina", "gornjiVisina", "boksVisina", "boksDubina", "boksevi", "plocice", "plociceVisina", "plociceVrh", "plociceDebljina", "frizSirina", "frizVisina", "frizDubina", "frizider"]);
const kotaV = (x, z1, z2, tekst, crvena, vel) => { const c = crvena ? ISTAK : "#8a8780", w = crvena ? vel / 6 : vel / 10;
    return l(x, z1, x, z2, c, w) + l(x - vel / 3, z1, x + vel / 3, z1, c, w) + l(x - vel / 3, z2, x + vel / 3, z2, c, w) + t(x + vel * 0.5, (z1 + z2) / 2 + vel * 0.35, tekst, crvena ? vel * 1.25 : vel * 0.85, c, "start"); };
const kotaH = (x1, x2, y, tekst, crvena, vel) => { const c = crvena ? ISTAK : "#8a8780", w = crvena ? vel / 6 : vel / 10;
    return l(x1, y, x2, y, c, w) + l(x1, y - vel / 3, x1, y + vel / 3, c, w) + l(x2, y - vel / 3, x2, y + vel / 3, c, w) + t((x1 + x2) / 2, y - vel * 0.5, tekst, crvena ? vel * 1.25 : vel * 0.85, c); };
const mmR = v => Math.round(v * 10) + "";
function presekURazmeri(kljuc, m) {
    const v = visineIzMera(m), H = v.H, Y = z => H - z, vel = H / 17, s = vel / 10;
    const odPoda = m.plociceOdPoda === "da", pl = m.plocice ? (odPoda ? [0, v.dno] : [m.plocice, v.dno]) : null;
    const gD = 35, bD = (m.boksDubina || 45) + 2, zG = v.dno, zB = zG + v.gornji + 1.8;
    const pr = ["", "2", "3"].map(sf => ({ sf, pp: Number(m["prozor" + sf + "Parapet"]), pv: Number(m["prozor" + sf + "Visina"]) })).filter((q, i) => m["prozor" + q.sf + "Sirina"] > 0 && q.pp >= 0 && q.pv > 0);
    const odP = m.plociceOdPoda === "da" && m.plocice, xPl = 250, xPr = odP ? 400 : 250, sirP = Math.max(1, pr.length), xV = xPr + (pr.length ? 150 * sirP : 0) + (odP || pr.length ? 30 : 132);   // kote u kolonama (bez preklapanja): pločice, prozori, plafon
    let o = r(-8, 0, 8, H, ZID, ZID) + l(-8, H, xV + 3, H, ZID, s * 4) + l(-8, 0, xV + 3, 0, ZID, s * 4);                 // zid, pod, plafon
    if (pl) o += r(0, Y(pl[1]), 1.6, pl[1] - pl[0], "#9ec3d8", "#5b8aa3");
    const rd = Number(m.radnaDubina) || 60;
    o += r(0, Y(v.radna - 4), rd - 2, v.radna - 14, DRVO, IVICA) + r(0, Y(v.radna), rd + 2, 4, RADNA, "#5f646b") + r(4, Y(10), 50, 10, "#3a3d42", "#2a2c30");   // donji, radna, cokla
    if (m.gornji !== false) o += r(0, Y(zG + v.gornji), gD, v.gornji, DRVO, IVICA);
    if (v.boks) o += r(0, Y(zB - 1.8), gD, 1.8, DRVO, IVICA) + r(5, Y(zB + v.boks), bD - 5, v.boks, DRVO, IVICA);   // boks 50 mm od zida
    o += r(0, Y((v.boks ? zB + v.boks : zG + v.gornji) + 1.8), (v.boks ? bD : gD) + 2, 1.8, DRVO, IVICA);       // deko lajsna
    const akt = { plociceVisina: "plocice", plociceVrh: "plocice", plociceDebljina: "plocice", boksevi: "boksVisina", boksDubina: "boksDub" }[kljuc] || kljuc;
    // kota sa nazivom (npr. „viseći 779“): izabrana mera crvena, deblja i veća
    const kota = (x, z1, z2, naziv, k) => { const a = k === akt, c = a ? ISTAK : "#8a8780", w = a ? vel / 4 : vel / 10, ym = (Y(z1) + Y(z2)) / 2;
        return l(x, Y(z2), x, Y(z1), c, w) + l(x - vel / 3, Y(z2), x + vel / 3, Y(z2), c, w) + l(x - vel / 3, Y(z1), x + vel / 3, Y(z1), c, w)
            + (naziv ? t(x + vel * 0.7, ym + vel * (a ? 0.42 : 0.3), naziv + " " + mmR(z2 - z1), a ? vel * 1.15 : vel * 0.8, c, "start") : ""); };
    const x = 74;
    o += kota(x, 0, v.radna, "radna ploča", "radnaVisina");
    if (pl && !odPoda) o += kota(x, pl[0], pl[1], "razmak (pločice)", "plocice"); else o += kota(x, v.radna, zG, "razmak", "razmak");
    if (m.gornji !== false) o += kota(x, zG, zG + v.gornji, "viseći", "gornjiVisina");
    if (v.boks) o += kota(x, zB, zB + v.boks, "boks", "boksVisina");
    if (pl && odPoda) o += kota(xPl, pl[0], pl[1], "pločice", "plocice");
    const pp = Number(m.prozorParapet), pv = Number(m.prozorVisina);
    pr.forEach((q, i) => {                                                                            // prozori na zidu: od poda do prozora i visina prozora, svaki u svojoj koloni
        o += r(-8, Y(Math.min(H, q.pp + q.pv)), 8, Math.min(q.pv, H - q.pp), "#cfe6f3", "#5b8aa3");
        const xp = xPr + i * 150, n = q.sf ? " " + q.sf : "";
        o += kota(xp, 0, q.pp, "do prozora" + n, "prozor" + q.sf + "Parapet") + kota(xp, q.pp, Math.min(H, q.pp + q.pv), "prozor" + n, "prozor" + q.sf + "Visina");
    });
    // dubine korpusa (bez fronta): donji ispod poda, viseći i boks unutar korpusa
    const kotaD = (y, d, naziv, k) => { const a = k === akt, c = a ? ISTAK : "#8a8780", w = a ? vel / 4 : vel / 10;
        return l(0, y, d, y, c, w) + l(0, y - vel / 3, 0, y + vel / 3, c, w) + l(d, y - vel / 3, d, y + vel / 3, c, w) + t(d + vel * 0.4, y + vel * 0.3, naziv + " " + mmR(d), a ? vel * 1.15 : vel * 0.8, c, "start"); };
    o += kotaD(H + vel * 1.1, rd, "dubina radne ploče", "radnaDubina");
    const kotaU = (y, d, k) => { const a = k === akt, c = a ? ISTAK : "#5d4520", w = a ? vel / 4 : vel / 10;   // dubina unutar korpusa (viseći, boks): linija i mera iznad nje
        return l(0.5, y, d - 0.5, y, c, w) + t(d / 2, y - vel * 0.35, mmR(d), a ? vel * 1.05 : vel * 0.75, c); };
    if (m.gornji !== false) o += kotaU(Y(zG) - vel * 0.5, m.gornjiDubina || 30, "gornjiDubina");
    o += kota(xV, 0, H, "", "visina") + t(xV - 10, Y(H) - vel * 0.5, "plafon " + mmR(H), akt === "visina" ? vel * 1.15 : vel * 0.8, akt === "visina" ? ISTAK : "#8a8780", "middle");
    if (v.boks) o += kotaU(Y(zB) - vel * 0.5, bD - 2, "boksDub");                              // dubina boksa (bez fronta)
    return { vb: `-12 -${vel * 1.8} ${xV + 28} ${H + vel * 3.6}`, telo: o };
}
function frizURazmeri(kljuc, m) {
    const w = m.frizSirina || 60, h = m.frizVisina || 186, d = m.frizDubina || 65, vel = h / 15, Y = z => h - z, x2 = w + vel * 5.5;
    let o = l(-6, h, x2 + d + 10, h, ZID, vel / 6) + r(0, 0, w, h, METAL, "#6d7178", `rx="${w / 20}"`) + l(0, Y(h * 0.62), w, Y(h * 0.62), "#6d7178", vel / 8)
        + r(x2, 0, d, h, METAL, "#6d7178", `rx="${w / 25}"`) + r(x2 - 6, 0, 3, h, ZID, ZID)
        + t(w / 2, h + vel * 1.6, "spreda", vel * 0.8, "#8a8780") + t(x2 + d / 2, h + vel * 1.6, "sa strane", vel * 0.8, "#8a8780");
    o += kotaH(0, w, -vel * 0.8, mmR(w), kljuc === "frizSirina", vel) + kotaV(w + 6, Y(h), Y(0), mmR(h), kljuc === "frizVisina", vel) + kotaH(x2, x2 + d, -vel * 0.8, mmR(d), kljuc === "frizDubina", vel);
    return { vb: `-10 -${vel * 2.6} ${x2 + d + 24} ${h + vel * 5}`, telo: o };
}
export function iluURazmeri(kljuc, m, klasa = "ilu-velika") {
    if (!RAZMERA.has(kljuc) || !m) return null;
    let c; try { c = /^friz/.test(kljuc) ? frizURazmeri(kljuc, m) : presekURazmeri(kljuc, m); } catch (e) { console.error(e); return null; }
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", c.vb); svg.setAttribute("class", "ilu " + klasa); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.innerHTML = c.telo; return svg;
}
// crevo aspiratora iza bokseva (spreda): plići boks iznad aspiratora i svi boksevi od njega ka izabranom kraju zida
SLIKE.boksCrevoStrana = v => { const s = v === "levo" ? -1 : 1, b = [4, 18, 32, 46];
    return b.map(x => r(x, 4, 14, 9, ((s < 0 && x <= 18) || (s > 0 && x >= 18)) ? "#f0997b" : DRVO)).join("") + b.map(x => r(x, 15, 14, 12, DRVO)).join("")
        + r(18, 27, 14, 3, METAL, "#6d7178") + l(25, 27, 25, 9, ISTAK, 1.4) + l(25, 9, s < 0 ? 2 : 62, 9, ISTAK, 1.4) + t(32, 40, v === "levo" ? "← ka levom kraju" : v === "desno" ? "ka desnom kraju →" : "ka bližem kraju", 5.5); };
// mašina za sudove: ugradna (front u dezenu, cokla) ili samostojeća (aparat ispod radne ploče, bez fronta i cokle)
SLIKE.masinaTip = v => { const sam = v === "samostojeca";
    return pod + radnaSpreda(4, 56) + donjiSpreda(4, 18) + donjiSpreda(42, 18)
        + (sam ? r(22.3, 24, 19.4, 17.5, "#e9e6e1", "#8a8780") + r(22.3, 24, 19.4, 3.5, "#cfcac2", "#8a8780") + l(27, 25.8, 37, 25.8, "#6d7178", 1.2) + t(32, 35, "aparat", 4.6, "#555")
            : donjiSpreda(22, 20, false) + l(27, 26.5, 37, 26.5, "#3d2b14", 1.4) + t(32, 35, "front", 4.6, "#3d2b14"))
        + t(32, 14, sam ? "samostojeća" : "ugradna", 6); };
// ===== vertikalna fioka (tegle, flaše): spreda – visokar (siv), fioka (narandžasta), maska (tamnije drvo), radna ploča, viseći =====
const VFB = "#f0997b", VFS = "#993c1d";
const vfScena = ({ uz = null, strana = "desno", var_ = "A", kraj = "levo", maske = "obe", nema = false } = {}) => {
    let o = l(2, 42, 62, 42, ZID, 1.2) + r(4, 26, 56, 15, DRVO) + r(3, 24, 58, 2, RADNA, "#5f646b") + r(4, 3, 56, 11, DRVO);   // donji, radna, viseći
    if (nema) return o + t(32, 21, "nema", 6);
    const vf = (x, y0, h, mL, mD) => (mL ? r(x - 2, y0, 2, h, "#b8894a") : "") + r(x, y0, 8, h, VFB, VFS) + l(x + (strana === "levo" ? 2 : 6), y0 + 4, x + (strana === "levo" ? 2 : 6), y0 + 9, VFS, 1.2) + (mD ? r(x + 8, y0, 2, h, "#b8894a") : "");
    if (uz) { const xs = strana === "levo" ? 46 : 4; o += r(xs, 3, 14, 38, "#e9e6e1", APARAT) + t(xs + 7, 24, uz === "friz" ? "friž." : "stub", 4.5, APARAT);
        o += strana === "levo" ? vf(36, 3, 21, true, false) : vf(20, 3, 21, false, true); return o; }
    const y0 = var_ === "B" ? 3 : 3, h = var_ === "B" ? 38 : 21, x = kraj === "desno" ? 52 : 4;
    if (var_ === "B") o = l(2, 42, 62, 42, ZID, 1.2) + r(14, 26, 46, 15, DRVO) + r(13, 24, 48, 2, RADNA, "#5f646b") + r(14, 3, 46, 11, DRVO);
    const xb = var_ === "B" ? (kraj === "desno" ? 50 : 4) : x;
    return o + vf(xb + (maske === "obe" || maske === "levo" ? 2 : 0), y0, h, var_ === "B" ? (maske === "obe" || maske === "levo") : kraj !== "desno", var_ === "B" ? (maske === "obe" || maske === "desno") : kraj === "desno");
};
Object.assign(SLIKE, {
    vf: v => v === "visokar" ? vfScena({ uz: "stub" }) : v === "samostalno" ? vfScena({}) : vfScena({ nema: true }),
    vfUz: v => vfScena({ uz: v }),
    vfStrana: v => vfScena({ uz: "stub", strana: v }),
    vfVar: v => vfScena({ var_: v }),
    vfZid: (v, o) => SLIKE.zid(v, o),
    vfKraj: v => vfScena({ kraj: v }),
    boksZidA: v => SLIKE.boksevi(v), boksZidB: v => SLIKE.boksevi(v), boksZidC: v => SLIKE.boksevi(v),
    // pogled odozgo: crveno = slepi korpus; prvi ili drugi zid ugla (uloge zidova: levo / nazad / desno)
    slepiAB: (v, o = {}) => slepiOdozgo((o.uloge || [])[0] === "nazad" ? "D" : "L", v === "B", o.oblik === "U"),
    slepiBC: v => slepiOdozgo("D", v === "C", true),
    masinaStrana: v => v === "odvod" ? pod + radnaSpreda(4, 56) + r(8, 23, 14, 17, "none", ISTAK, 'stroke-dasharray="2 2"') + r(22, 23, 20, 17) + r(42, 23, 14, 17, "none", ISTAK, 'stroke-dasharray="2 2"') + c(32, 31, 3, "#2f7fd0", "#fff") : pod + radnaSpreda(4, 56) + (v === "levo" ? r(12, 23, 18, 17, "#e8b9a5", ISTAK) + r(30, 23, 22, 17) : r(12, 23, 22, 17) + r(34, 23, 18, 17, "#e8b9a5", ISTAK))
        + t(v === "levo" ? 21 : 43, 33, "maš.", 5) + t(v === "levo" ? 41 : 23, 33, "sudop.", 5, IVICA),
    zamenaGornjeg: v => { const m = v === "aspirator" ? r(24, 8, 16, 14, DRVO, ISTAK) + l(32, 8, 32, 22) + `<path d="M26 22 H38 L41 28 H23 Z" fill="${APARAT}" stroke="${ISTAK}"/>` : r(24, 8, 16, 20, v === "polica" ? "#efe6d4" : v === "staklo" ? "#d3e6ee" : DRVO, ISTAK);   // srednji viseći: šta je na njegovom mestu (aspirator: kraći korpus + napa ispod)
        return r(6, 8, 18, 20) + r(40, 8, 18, 20) + (v === "prazno" ? '<rect x="25.5" y="8" width="13" height="20" fill="none" stroke="' + ISTAK + '" stroke-dasharray="2 2"/>' + r(24, 7, 1.5, 21, ISTAK, ISTAK) + r(38.5, 7, 1.5, 21, ISTAK, ISTAK)
            : m + (v === "polica" ? l(24, 15, 40, 15) + l(24, 21, 40, 21) : v === "staklo" ? l(24, 15, 40, 15, "#8fa9b5") + l(24, 21, 40, 21, "#8fa9b5") + l(28, 18, 35, 10, "#fff", 1.6) : l(32, 8, 32, 28))) + pod; },
    umanjenje: v => { const k = Number(v) > 0 ? 8 : 0;                     // bočni presek: plići korpus, prazno iza, front i radna na mestu
        return l(2, 43, 62, 43, ZID, 1.2) + r(5, 2, 4, 41, ZID, ZID) + r(9, 7, 48, 4, RADNA, "#5d6167") + (k ? r(9, 11, k, 27, "#fff", ISTAK, 'stroke-dasharray="2 2"') : "") + r(9 + k, 11, 42 - k, 27) + r(51, 11, 3, 27, "#e9c77f") + r(12 + k, 38, 36 - k, 5, APARAT, APARAT) + (k ? kota(9, 25, 17, 25) : ""); },
    lesonitLedja: v => { const L = (x, da) => r(x, 8, 16, 30, da ? "#c79a5b" : BELO, da ? ISTAK : IVICA) + (da ? "" : r(x, 8, 16, 5) + r(x, 33, 16, 5));   // tri korpusa otpozadi: srednji je sudopera
        return pod + L(6, true) + L(24, v === "svi") + L(42, true) + c(32, 23, 3, "#2f7fd0", "#fff"); },
    frontKomad: v => { const y = [6, 18, 30], jed = v === "jedan";   // tri fioke: god prekinut po fioci ili teče preko svih
        return y.map((q, i) => r(14, q, 36, 11, DRVO, IVICA) + [0, 1, 2, 3].map(j => { const x = 20 + j * 8 + (jed ? 0 : [0, 3, -2][i]); return l(x, q + 0.8, x + (jed ? 0 : 1.5), q + 10.2, "#9a6b34", 1); }).join("")).join("") + (jed ? '<rect x="11.5" y="4" width="41" height="39.5" fill="none" stroke="' + ISTAK + '" stroke-width="1.4" stroke-dasharray="3 2"/>' : ""); },
    anker: oblik => {                                                     // SketchUp: gde se klikne (levi donji ugao kuhinje na podu, uz zid)
        const L = oblik === "L" || oblik === "U", x = 18, tacka = c(x, 30, 3.4, ISTAK, "#fff", 1.2) + c(x, 30, 6, "none", ISTAK, 1);
        return (L ? p("M18 3 L3 9 V42 L18 30 Z", "#e9e4da", ZID, .8) : "") + p("M18 3 H61 V30 H18 Z", "#f3efe8", ZID, .8)
            + p("M18 30 H61 V42 H" + (L ? 3 : 18) + " Z", "#e2d6c0", ZID, .6)
            + p("M18 20 H58 V30 H18 Z", DRVO, IVICA, .8) + l(31, 20, 31, 30) + l(44, 20, 44, 30) + p("M18 18.5 H58 V20 H18 Z", RADNA, "#5d6167", .5)
            + (L ? p("M18 20 L7 27.5 V38.8 L18 30 Z", DRVO, IVICA, .8) + p("M18 18.5 L7 26 V27.5 L18 20 Z", RADNA, "#5d6167", .5) : "")
            + tacka + p("M19.5 31.5 L19.5 41 L22 38.8 L23.6 42.2 L25.2 41.4 L23.6 38.2 L26.8 38 Z", "#fff", "#111", .9); },
    zavrsnaMaska: v => l(2, 43, 62, 43, ZID, 1.2) + r(6, 26, 40, 15) + r(6, 41, 38, 2, APARAT, APARAT) + r(5, 23, 43, 3, RADNA, "#5d6167") + r(6, 5, 40, 12) + l(26, 5, 26, 17) + l(26, 26, 26, 41)   // kraj kuhinje spreda, maska desno (crveno)
        + (v === "cela" ? r(46, 5, 3, 38, "#e8b9a5", ISTAK) : r(46, 23, 3, 20, "#e8b9a5", ISTAK) + (v === "donji" ? "" : r(46, 5, 3, 12, "#e8b9a5", ISTAK))),
    boksPodela: v => r(2, 2, 2, 40, ZID, ZID) + r(4, 4, 3, 30, "#e8b9a5", ISTAK) + r(7, 15, 24, 19) + r(31, 15, 12, 19) + r(43, 15, 18, 19)   // ugao levo: maska 50 mm, ispod viseći različitih širina
        + (v === "prati" ? r(7, 4, 24, 10, "#e9c77f", ISTAK) + r(31, 4, 12, 10, "#e9c77f", ISTAK) + r(43, 4, 18, 10, "#e9c77f", ISTAK) : r(7, 4, 18, 10, "#e9c77f", ISTAK) + r(25, 4, 18, 10, "#e9c77f", ISTAK) + r(43, 4, 18, 10, "#e9c77f", ISTAK)),
    boksDelovi: v => { const n = Math.max(1, Number(v) || 1), w = 52 / n; let s = r(6, 22, 52, 14, "#efe6d4"); for (let i = 0; i < n; i++) s += r(6 + i * w, 8, w, 13, "#e9c77f", ISTAK) + l(6 + i * w + w / 2 - 3, 18.5, 6 + i * w + w / 2 + 3, 18.5, "#3d2b14", 1.4); return s; },
    boksUgao: v => r(2, 2, 60, 40, "#f3efe8", "#cfc6b8") + r(2, 2, 2, 40, ZID, ZID) + (v === "front" ? r(4, 4, 14, 30) + r(18, 4, 16, 30) + r(34, 4, 14, 30) + r(18, 4, 30, 9, "#e8b9a5", ISTAK)
        : v === "ugaoni" ? r(4, 4, 44, 9, "#e8b9a5", ISTAK) + r(4, 15, 14, 19) + r(48, 4, 14, 30) : r(4, 4, 44, 9, "#e8b9a5", ISTAK) + r(4, 15, 14, 19) + r(48, 15, 14, 19)),
    boksIznadProzora: v => r(2, 2, 60, 40, "#f3efe8", "#cfc6b8") + r(22, 17, 20, 24, "#cfe6f5", "#7aa7c4") + r(4, 4, 16, 10) + r(44, 4, 16, 10) + r(4, 15, 16, 18) + r(44, 15, 16, 18)
        + (v === "da" ? r(21, 4, 22, 10, "#e9d3a8") + l(23, 12, 41, 12, "#3d2b14", 1.2) + t(32, 10.5, "boks", 5) : r(21, 4, 22, 11) + l(32, 4, 32, 15, "#3d2b14", .8) + t(32, 10.5, "vrata", 5)),
    frizZid: (v, o) => SLIKE.zid(v, o), stubZid: (v, o) => SLIKE.zid(v, o), plocaZid: (v, o) => v ? SLIKE.zid(v, o) : osnova(o && o.oblik === "U" ? "U" : "L"),
    frizKraj: v => vfScena({ kraj: v }), stubKraj: v => vfScena({ kraj: v }), plocaStrana: v => osnova("ravna", null, v) + (v === "struja" ? c(32, 8, 3, "#e08a00", "#fff") + t(32, 34, "struja", 7, "#e08a00") : ""),
    vfMaske: v => vfScena({ var_: "B", maske: v })
});
// vertikalna fioka uz stub: na zajedničkom korpusu (ispod stuba i fioke isti donji korpus) ili od poda (svoje nogice)
SLIKE.vfPod = v => { let o = l(2, 42, 62, 42, ZID, 1.2) + r(4, 3, 2, 38, "#b8894a") + r(6, 3, 22, 22, "#e9e6e1", APARAT) + t(17, 15, "stub", 4.5, APARAT);
    if (v === "da") return o + r(6, 25, 22, 15, DRVO) + r(28, 3, 10, 37, VFB, VFS) + r(38, 3, 2, 38, "#b8894a") + r(6, 40, 32, 2, "#444441", "#444441");
    return o + r(28, 3, 10, 22, VFB, VFS) + r(38, 3, 2, 38, "#b8894a") + r(6, 25, 32, 15, DRVO) + l(6, 30, 38, 30, IVICA, .6) + l(6, 35, 38, 35, IVICA, .6) + r(6, 40, 32, 2, "#444441", "#444441"); };
// dezeni: boksevi u dezenu gornjih ili donjih; kant korpusa W908 ili u dezenu fronta tog korpusa
const TAMNO = "#5f5e5a";
SLIKE.boksBoja = v => r(6, 3, 52, 8, v === "donji" ? TAMNO : v === "poseban" ? DRVO : BELO, IVICA) + r(6, 12, 52, 12, BELO, IVICA) + l(2, 27, 62, 27, ZID, .8) + r(6, 28, 52, 13, TAMNO, IVICA) + l(2, 42, 62, 42, ZID, 1.2);
// uvučen projekat, promena širine korpusa: na koju stranu raste (desno = leva ivica ostaje, levo = desna ostaje, obe = sredina ostaje)
SLIKE.sidroSirine = v => { const x = v === "levo" ? 26 : v === "sredina" ? 20 : 14, d = v === "sredina" ? 6 : 12; return r(x, 8, 24, 30, BELO, IVICA) + (v !== "levo" ? r(x + 24, 8, d, 30, DRVO, IVICA) : "") + (v !== "desno" ? r(x - d, 8, d, 30, DRVO, IVICA) : "") + l(2, 40, 62, 40, ZID, 1.2); };
// 📺 TV set (21.12.): širina zida, veličina TV-a (inči) i vrste elemenata
SLIKE.tvZid = () => l(4, 40, 60, 40, ZID, 1.2) + r(6, 30, 52, 8, DRVO, IVICA) + r(18, 8, 28, 16, "#2b2b2b", IVICA) + l(6, 4, 58, 4, ISTAK, 1) + l(6, 2, 6, 6, ISTAK, 1) + l(58, 2, 58, 6, ISTAK, 1);
SLIKE.oblogaTip = v => l(4, 41, 60, 41, ZID, 1.2) + (v === "letvice" ? r(8, 4, 48, 36, BELO, IVICA) + [0, 1, 2, 3, 4, 5].map(i => r(8 + i * 8.7, 4, 4.5, 36, DRVO, IVICA)).join("") : v === "ploce" ? r(8, 4, 16, 36) + r(24, 4, 16, 36) + r(40, 4, 16, 36) : r(8, 4, 48, 36, "#eceae4", ZID));
SLIKE.oblogaSirina = () => r(4, 4, 56, 28, BELO, IVICA) + r(14, 4, 14, 28) + r(42, 4, 14, 28) + l(14, 37, 28, 37, ISTAK, 1.4) + l(14, 34, 14, 40, ISTAK, 1.4) + l(28, 34, 28, 40, ISTAK, 1.4);
SLIKE.oblogaRazmak = () => r(4, 4, 56, 28, BELO, IVICA) + r(10, 4, 14, 28) + r(40, 4, 14, 28) + l(24, 37, 40, 37, ISTAK, 1.4) + l(24, 34, 24, 40, ISTAK, 1.4) + l(40, 34, 40, 40, ISTAK, 1.4);
SLIKE.oblogaVisina = () => l(4, 41, 60, 41, ZID, 1.2) + r(14, 12, 42, 28) + l(8, 12, 8, 40, ISTAK, 1.4) + l(5, 12, 11, 12, ISTAK, 1.4) + l(5, 40, 11, 40, ISTAK, 1.4);
SLIKE.oblogaKrajL = () => r(10, 6, 46, 32) + l(10, 4, 10, 40, ISTAK, 2.4) + r(56, 2, 5, 40, ZID, ZID);
SLIKE.oblogaKrajD = () => r(8, 6, 46, 32) + l(54, 4, 54, 40, ISTAK, 2.4) + r(3, 2, 5, 40, ZID, ZID);
SLIKE.oblogaPloca = () => r(8, 6, 16, 32) + r(24, 6, 16, 32) + r(40, 6, 16, 32) + t(16, 25, "1", 9) + t(32, 25, "2", 9) + t(48, 25, "3", 9);
SLIKE.oblogaUticnica = () => r(4, 2, 56, 40, BELO, IVICA) + r(8, 2, 6, 40) + r(50, 2, 6, 40) + r(20, 10, 24, 24, "#fff", IVICA) + r(26, 16, 12, 12, "#fff", APARAT) + `<circle cx="30" cy="22" r="1.2" fill="${APARAT}"/><circle cx="34" cy="22" r="1.2" fill="${APARAT}"/>`;
SLIKE.tvInci = () => r(10, 6, 44, 26, "#2b2b2b", IVICA) + l(12, 30, 52, 8, ISTAK, 1.2) + t(32, 41, "inči", 6, IVICA);
SLIKE.tvVrsta = v => l(4, 41, 60, 41, ZID, 1.2) + (v === "boks" ? r(6, 28, 52, 10, DRVO, IVICA) + l(32, 28, 32, 38, IVICA, .6) : v === "polica" ? r(24, 4, 16, 34, DRVO, IVICA) + l(24, 14, 40, 14, IVICA, .6) + l(24, 24, 40, 24, IVICA, .6) : v === "maska" ? r(10, 8, 44, 24, BELO, IVICA) + r(16, 12, 32, 16, "#2b2b2b", "#2b2b2b") : [0, 1, 2, 3, 4, 5].map(i => r(18 + i * 5, 4, 3, 34, DRVO, IVICA)).join(""));
SLIKE.kantKorpusa = v => { const G = "#c9a06a", w = v === "front";   // viseći (front svetao drvo) gore, donji (tamni front) dole; debela ivica = kant korpusa
    const k = (x, y, W, H, f) => `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${BELO}" stroke="${w ? f : "#d8d4ca"}" stroke-width="2.4"/>` + r(x + W + 1.5, y, 2.5, H, f, IVICA);
    return k(10, 4, 34, 15, G) + t(27, 13, "viseći", 4.5, IVICA) + l(2, 27, 62, 27, ZID, .8) + k(10, 28, 34, 13, TAMNO) + t(27, 36, "donji", 4.5, IVICA) + l(2, 42, 62, 42, ZID, 1.2); };
// stub: donji korpus – fiokar ili 2 vrata (1 polica)
SLIKE.stubDonji = v => { let o = l(2, 42, 62, 42, ZID, 1.2) + r(20, 3, 24, 12, BELO, IVICA) + r(20, 15, 24, 10, APARAT, APARAT) + r(20, 25, 24, 15, DRVO, IVICA) + r(20, 40, 24, 2, "#444441", "#444441");
    return o + (v === "vrata" ? l(32, 25, 32, 40, IVICA, .8) + l(30, 27, 30, 31, IVICA, .9) + l(34, 27, 34, 31, IVICA, .9) : l(20, 29, 44, 29, IVICA, .6) + l(20, 33, 44, 33, IVICA, .6) + l(20, 37, 44, 37, IVICA, .6)); };
// 🔧 Podešavanja majstora: način izrade i zazori
Object.assign(SLIKE, {
    izradaKorpus: v => v === "saStrane" ? r(14, 4, 5, 36, "#e8b9a5", ISTAK) + r(45, 4, 5, 36, "#e8b9a5", ISTAK) + r(19, 35, 26, 5) : r(14, 4, 5, 31, "#e8b9a5", ISTAK) + r(45, 4, 5, 31, "#e8b9a5", ISTAK) + r(14, 35, 36, 5),
    izradaSpoj: v => { const pl = r(20, 24, 40, 12, BELO, IVICA) + r(8, 4, 12, 36, "#e8b9a5", IVICA);   // stranica (levo) i podnica: kako vijak ulazi u ivicu
        return pl + (v === "ekscentar" ? r(14, 28.6, 20, 2.8, "#444441", "#444441") + `<circle cx="36" cy="30" r="5" fill="${BELO}" stroke="${ISTAK}" stroke-width="2"/>` + l(33, 30, 39, 30, ISTAK, 1.6) : v === "konfirmat" ? r(8, 26, 4, 8, ISTAK, ISTAK) + r(12, 28, 28, 4, ISTAK, ISTAK) : r(8, 27.6, 2, 4.8, "#444441", "#444441") + l(10, 30, 40, 30, "#444441", 1.8)); },
    izradaFioka: v => v === "bocneCele" ? r(12, 4, 5, 36, "#e8b9a5", ISTAK) + r(47, 4, 5, 36, "#e8b9a5", ISTAK) + r(17, 4, 30, 5) + r(17, 35, 30, 5) : r(12, 9, 5, 26) + r(47, 9, 5, 26) + r(12, 4, 40, 5, "#e8b9a5", ISTAK) + r(12, 35, 40, 5, "#e8b9a5", ISTAK),
    izradaDno: v => r(10, 8, 6, 28) + r(48, 8, 6, 28) + (v === "utor" ? r(13, 28, 38, 2.6, "#e8b9a5", ISTAK) : r(10, 36, 44, 2.6, "#e8b9a5", ISTAK)),
    fuga: () => r(6, 5, 23, 34) + r(35, 5, 23, 34) + kota(29, 22, 35, 22),
    slepiZazor: () => p("M4 40 V4 H60", "none", ZID, 2.2) + r(6, 6, 15, 34) + r(29, 6, 31, 14) + kota(21, 13, 29, 13),
    ugaoRazmak: () => p("M4 40 V4 H60", "none", ZID, 2.2) + r(6, 6, 15, 34) + r(29, 6, 31, 14) + r(21, 20, 8, 3, "#e8b9a5", ISTAK) + kota(21, 28, 29, 28),
    zidRazmak: () => r(3, 3, 4, 38, ZID, ZID) + r(16, 8, 42, 32) + kota(7, 24, 16, 24),
    plafonRazmak: () => r(3, 2, 58, 4, ZID, ZID) + r(12, 15, 40, 26) + kota(32, 6, 32, 15),
    maskaDubina: () => r(6, 12, 44, 28, "#e8b9a5", ISTAK) + r(4, 9, 48, 3, RADNA, "#5d6167") + kota(6, 26, 50, 26),
    lajsnaSirina: () => r(6, 16, 52, 24) + r(6, 6, 52, 9, "#e8b9a5", ISTAK) + kota(32, 6, 32, 15)
});
