// Način kantovanja (🔧 Podešavanja majstora, 24.12.2026.): koje ivice delova korpusa se kantuju. Čuva se samo razlika od standarda ({ "podnica.levo": false }),
// pa bez izmena sve ostaje kao do sada. Važi isto za kuhinju, garderober, TV set, jedan korpus i elemente po meri; traka promenjena ručno na ploči je jača od pravila.
// Projekti uvučeni iz SketchUp-a zadržavaju trake iz svog modela.
import { merePloce } from "./model3d.js";
export const KANT_DELOVI = [   // [ključ, naziv, [[ivica, naziv, standard]]]
    ["bocna", "Bočna strana (donji, visoki, garderober)", [["napred", "napred", 1], ["pozadi", "pozadi", 0], ["gore", "gore", 0], ["dole", "dole", 0]]],
    ["bocnaV", "Bočna strana visećih", [["napred", "napred", 1], ["pozadi", "pozadi", 0], ["gore", "gore", 1], ["dole", "dole", 1]]],
    ["podnica", "Podnica cele širine", [["napred", "napred", 1], ["levo", "levo", 1], ["desno", "desno", 1], ["pozadi", "pozadi", 0]]],
    ["plafon", "Plafon cele širine (garderober)", [["napred", "napred", 1], ["levo", "levo", 1], ["desno", "desno", 1], ["pozadi", "pozadi", 0]]],
    ["dno", "Dno između bočnih", [["napred", "napred", 1], ["pozadi", "pozadi", 0]]],
    ["vrh", "Vrh između bočnih", [["napred", "napred", 1], ["pozadi", "pozadi", 0]]],
    ["rasponkaP", "Prednja rasponka", [["napred", "napred", 1], ["pozadi", "pozadi", 0]]],
    ["rasponkaZ", "Zadnja rasponka", [["napred", "napred", 1], ["pozadi", "pozadi", 0]]],
    ["rasponkaV", "Uspravna rasponka (sudopera)", [["vidna", "vidna ivica", 1], ["druga", "druga ivica", 0]]],
    ["polica", "Polica", [["napred", "napred", 1], ["pozadi", "pozadi", 0], ["levo", "levo", 0], ["desno", "desno", 0]]],
    ["pregrada", "Pregrada i srednja vertikala", [["napred", "napred", 1], ["pozadi", "pozadi", 0]]],
    ["fioka", "Stranice fioke", [["gore", "gore", 1], ["dole", "dole", 0], ["krajevi", "krajevi", 0]]]
];
const STANDARD_KANTA = Object.fromEntries(KANT_DELOVI.flatMap(([k, , l]) => l.map(([i, , v]) => [`${k}.${i}`, !!v])));
export const imaKant = (pravilo, kljuc) => (pravilo || {})[kljuc] ?? STANDARD_KANTA[kljuc];
// uključi / isključi ivicu; vrednost ista kao standard se ne čuva
export function okreniKant(pravilo, kljuc) { const n = { ...(pravilo || {}) }, v = !imaKant(n, kljuc); if (v === STANDARD_KANTA[kljuc]) delete n[kljuc]; else n[kljuc] = v; return n; }
export const samoPrednje = () => Object.fromEntries(Object.entries(STANDARD_KANTA).filter(([k, v]) => v && !/\.napred$|^fioka|^rasponkaV/.test(k)).map(([k]) => [k, false]));   // fioka i uspravna rasponka nemaju prednju ivicu: ostaju po standardu
let PRAVILO = {};
export const praviloKanta = () => PRAVILO;
export function postaviKant(x) { PRAVILO = Object.fromEntries(Object.entries(x || {}).filter(([k, v]) => k in STANDARD_KANTA && typeof v === "boolean" && v !== STANDARD_KANTA[k])); return PRAVILO; }
export function bezPravilaKanta(fn) { const p = PRAVILO; PRAVILO = {}; try { return fn(); } finally { PRAVILO = p; } }

// strana ploče („+y“ napred, „-x“ levo, „+z“ gore) → d1/d2/s1/s2, isto kao kantStrane, i za kose ploče
function mesto(d, strana) {
    const q = merePloce(d).map(v => Math.round(v * 100) / 100), deb = q.indexOf(Math.min(...q)), ost = [0, 1, 2].filter(i => i !== deb), duz = q[ost[0]] >= q[ost[1]] ? ost[0] : ost[1], os = "xyz".indexOf(strana[1]), plus = strana[0] === "+";
    return os === deb ? null : os === duz ? (plus ? "s1" : "s2") : plus ? "d1" : "d2";
}
const SMER = { napred: "+y", pozadi: "-y", levo: "-x", desno: "+x", gore: "+z", dole: "-z" };
function vrstaDela(d, ima) {
    const n = d.naziv;
    if (/^(deko|oz:|radna|alu|hdf|staklo|ogledalo)/.test(d.mat) || /maska|lajsna|front|vrata|cokla/i.test(n)) return null;
    if (/^fioka .*(prednja|zadnja|bočna)/.test(n)) return "fioka";
    if (/^(VF )?(stranica|bočna)/.test(n)) return ima("+z") && ima("-z") ? "bocnaV" : "bocna";
    const cela = () => ima("-x") && ima("+x");
    if (/^(podnica|dno( korpusa| ?$)|VF donja ploča)/.test(n)) return cela() ? "podnica" : "dno";
    if (/^(plafon|vrh|VF gornja ploča)/.test(n)) return cela() ? "plafon" : "vrh";
    if (/^rasponka prednja/.test(n)) return "rasponkaP"; if (/^rasponka zadnja/.test(n)) return "rasponkaZ";
    if (/^rasponka (\(vertikalna|dole pozadi)/.test(n)) return "rasponkaV";
    if (/^polica/.test(n)) return "polica";
    if (/^(pregrada|srednja vertikala|ploča iznad fiokara|gornja podnica)/.test(n)) return "pregrada";
    return null;
}
export function primeniKant(elementi, pvc, abs) {
    if (!Object.keys(PRAVILO).length) return;
    for (const e of elementi || []) for (const d of e.delovi || []) {
        if (!d.box || !d.mat) continue; const ima = s => { const m = mesto(d, s); return !!(m && d.kant && d.kant[m]); }, v = vrstaDela(d, ima); if (!v) continue;
        const kant = { ...(d.kant || {}) }, traka = d.mat === "korpus" ? pvc : abs;
        for (const [k, on] of Object.entries(PRAVILO)) { const [vr, iv] = k.split("."); if (vr !== v) continue;
            const strane = iv === "krajevi" ? (d.box[1] - d.box[0] > d.box[3] - d.box[2] ? ["-x", "+x"] : ["-y", "+y"]) : iv === "vidna" ? [ima("+z") ? "+z" : "-z"] : iv === "druga" ? [ima("+z") ? "-z" : "+z"] : [SMER[iv]];
            for (const s of strane) { const m = mesto(d, s); if (!m) continue; if (on) kant[m] = kant[m] || traka; else delete kant[m]; } }
        d.kant = kant;
    }
}

// ---------- crtež: razmaknut korpus, svaka ivica je dugme ----------
export const KANT_CRTEZI = [["donji", "Donji i visoki"], ["viseci", "Viseći"], ["garderober", "Garderober"]];
const P = (x, y, z) => [x - y * 0.5, y * 0.6 - z], W = 150, DB = 100, H = 130;
function ploca(k, naziv, c, ivice, natpis) {   // c: četiri tačke [x, y]; ivice: [[ivica, i, j]]
    return { k, naziv, c, ivice, natpis: natpis || c.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]) };
}
const bok = (k, x, t = "bočna") => ploca(k, t, [P(x, 0, 0), P(x, DB, 0), P(x, DB, H), P(x, 0, H)], [["dole", 0, 1], ["napred", 1, 2], ["gore", 2, 3], ["pozadi", 3, 0]]);
const lez = (k, x0, x1, y0, y1, z, t, strane = true) => ploca(k, t, [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)], [["pozadi", 0, 1], ...(strane ? [["desno", 1, 2], ["levo", 3, 0]] : []), ["napred", 2, 3]]);
const ravna = (k, x, y, w, h, t, iv) => ploca(k, t, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], iv);
export function crtezKanta(sta, pravilo, saStrane = false) {
    const l = [], dno = (z) => saStrane || sta === "viseci" ? lez("dno", 0, W, 0, DB, z, "dno", false) : lez("podnica", -18, W + 18, 0, DB, z, "podnica");
    if (sta === "viseci") l.push(lez("vrh", 0, W, 0, DB, H + 85, "vrh", false));
    else if (sta === "garderober") l.push(saStrane ? lez("vrh", 0, W, 0, DB, H + 85, "plafon", false) : lez("plafon", -18, W + 18, 0, DB, H + 85, "plafon"));
    else l.push(lez("rasponkaZ", 0, W, -20, 28, H + 85, "zadnja rasponka", false), lez("rasponkaP", 0, W, 66, 114, H + 85, "prednja rasponka", false));
    const b = sta === "viseci" ? "bocnaV" : "bocna";
    l.push(bok(b, -72), lez("polica", 0, W, 0, DB, H / 2 + 6, "polica"), bok(b, W + 72), dno(-90));
    const y = 192;
    l.push(ravna("fioka", -122, y, 150, 44, "stranica fioke", [["gore", 0, 1], ["krajevi", 1, 2], ["dole", 2, 3], ["krajevi", 3, 0]]));
    if (sta === "donji") l.push(ravna("rasponkaV", 62, y, 158, 44, "uspravna rasponka", [["druga", 0, 1], ["vidna", 2, 3]]));
    else l.push(ravna("pregrada", 62, y, 158, 44, "pregrada / vertikala", [["pozadi", 0, 1], ["napred", 2, 3]]));
    const t = q => q.map(v => Math.round(v * 10) / 10).join(","), esc = s => s.replace(/"/g, "&quot;");
    const ivica = (p, [iv, i, j]) => { const kl = p.k + "." + iv, on = imaKant(pravilo, kl), [a, q] = [p.c[i], p.c[j]], kr = `x1="${a[0]}" y1="${a[1]}" x2="${q[0]}" y2="${q[1]}"`;
        return `<g class="ki${on ? " ima" : ""}" data-kant="${kl}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(`${p.naziv}, ${iv}`)}"><title>${esc(`${p.naziv}: ${iv} – ${on ? "kantuje se" : "bez kanta"}`)}</title><line class="ki-meta" ${kr}/><line class="ki-traka" ${kr}/></g>`; };
    return `<svg class="kant-crtez" viewBox="-136 -232 372 476" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Kantovanje korpusa">` +
        l.map(p => `<polygon class="ki-ploca" points="${p.c.map(t).join(" ")}"/><text class="ki-ime" x="${p.natpis[0]}" y="${p.natpis[1] + 4}" text-anchor="middle">${p.naziv}</text>`).join("") + l.flatMap(p => p.ivice.map(i => ivica(p, i))).join("") +
        `<text class="ki-ime ki-napred" x="57" y="168" text-anchor="middle">▲ prednja strana</text></svg>`;
}
