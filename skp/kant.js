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
    ["boksB", "Bočna strana boksa", [["napred", "napred", 1], ["pozadi", "pozadi", 0], ["gore", "gore", 1], ["dole", "dole", 1]]],
    ["boksD", "Dno boksa", [["napred", "napred", 1], ["pozadi", "pozadi", 0]]],
    ["boksV", "Vrh boksa", [["napred", "napred", 1], ["pozadi", "pozadi", 0]]],
    ["fiokaP", "Prednja i zadnja stranica fioke", [["gore", "gore", 1], ["dole", "dole", 0], ["krajevi", "krajevi", 0]]],
    ["fioka", "Bočna stranica fioke", [["gore", "gore", 1], ["dole", "dole", 0], ["krajevi", "krajevi", 0]]]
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
function vrstaDela(d, ima, boks) {
    const n = d.naziv;
    if (/^(deko|oz:|radna|alu|hdf|staklo|ogledalo)/.test(d.mat) || /maska|lajsna|front|vrata|cokla/i.test(n)) return null;
    if (/^fioka .*(prednja|zadnja)/.test(n)) return "fiokaP"; if (/^fioka .*bočna/.test(n)) return "fioka";
    if (boks) { if (/^(stranica|bočna)/.test(n)) return "boksB"; if (/^(podnica|dno)/.test(n)) return "boksD"; if (/^(plafon|vrh)/.test(n)) return "boksV"; }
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
        if (!d.box || !d.mat) continue; const ima = s => { const m = mesto(d, s); return !!(m && d.kant && d.kant[m]); }, v = vrstaDela(d, ima, e.boks); if (!v) continue;
        const kant = { ...(d.kant || {}) }, traka = d.mat === "korpus" ? pvc : abs;
        for (const [k, on] of Object.entries(PRAVILO)) { const [vr, iv] = k.split("."); if (vr !== v) continue;
            const strane = iv === "krajevi" ? (d.box[1] - d.box[0] > d.box[3] - d.box[2] ? ["-x", "+x"] : ["-y", "+y"]) : iv === "vidna" ? [ima("+z") ? "+z" : "-z"] : iv === "druga" ? [ima("+z") ? "-z" : "+z"] : [SMER[iv]];
            for (const s of strane) { const m = mesto(d, s); if (!m) continue; if (on) kant[m] = kant[m] || traka; else delete kant[m]; } }
        d.kant = kant;
    }
}

// ---------- crtež: sastavljen korpus; dodir na ploču otvara tu ploču, a na njoj je svaka ivica dugme ----------
export const KANT_CRTEZI = [["donji", "Donji"], ["sudopera", "Sudopera"], ["viseci", "Viseći"], ["boks", "Boks"], ["fiokar", "Fiokar"], ["fioka", "Fioka"], ["garderober", "Garderober"]];
const esc = s => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;"), zaok = v => Math.round(v * 10) / 10;
export const nazivPloce = k => (KANT_DELOVI.find(q => q[0] === k) || ["", ""])[1];
const KRATKO = { bocna: "Bočna strana", bocnaV: "Bočna strana", podnica: "Podnica", plafon: "Plafon", dno: "Dno", vrh: "Vrh", rasponkaP: "Prednja rasponka", rasponkaZ: "Zadnja rasponka", rasponkaV: "Uspravna rasponka", polica: "Polica", pregrada: "Pregrada", boksB: "Bočna strana", boksD: "Dno", boksV: "Vrh", fiokaP: "Prednja i zadnja", fioka: "Bočna fioke" };
const W = 240, DUB = 150, DEB = 11;            // y: 0 = pozadi, DUB = napred
const T = (x, y, z) => [zaok(x + (DUB - y) * 0.55), zaok(-z - (DUB - y) * 0.4)];
// ploče sastavljenog korpusa redom od zadnje ka prednjoj: [ključ, x0, x1, y0, y1, z0, z1]
function plocePoRedu(sta, saStrane) {
    const D = DEB, bx = sta === "boks", H = sta === "garderober" ? 330 : sta === "viseci" ? 250 : bx ? 150 : sta === "fioka" ? 90 : 270, p = [], v = sta === "viseci" || bx, b = bx ? "boksB" : v ? "bocnaV" : "bocna", g = sta === "garderober";
    const izmedju = v || saStrane, z0 = izmedju ? 0 : D, z1 = g && !saStrane ? H - D : H, sred = 130;
    if (sta === "fioka") return { p: [["fiokaP", 0, W, 0, D, 0, H], ["fioka", 0, D, D, DUB - D, 0, H], ["fioka", W - D, W, D, DUB - D, 0, H], ["fiokaP", 0, W, DUB - D, DUB, 0, H]], H };   // sama fioka: četiri stranice, dno je lesonit
    p.push([b, 0, D, 0, DUB, z0, z1], izmedju ? [bx ? "boksD" : "dno", D, W - D, 0, DUB, 0, D] : ["podnica", 0, W, 0, DUB, 0, D]);
    if (sta === "sudopera") p.push(["rasponkaV", D, W - D, 0, D, D, D + 44], ["rasponkaV", D, W - D, 0, D, H - 44, H]);
    const kutija = (x0, x1, zd, zg) => p.push(["fiokaP", x0, x1, 14, 14 + 8, zd, zg], ["fioka", x0, x0 + 8, 22, DUB - 14, zd, zg], ["fioka", x1 - 8, x1, 22, DUB - 14, zd, zg], ["fiokaP", x0, x1, DUB - 14, DUB - 6, zd, zg]);
    if (g) { p.push(["polica", D, sred, 0, DUB - 4, 165, 165 + D]); p.push(["pregrada", sred, sred + D, 0, DUB, D, H - D]); kutija(sred + D + 5, W - D - 5, D + 12, D + 72); p.push(["polica", sred + D, W - D, 0, DUB - 4, 165, 165 + D]); }
    else { if (sta === "fiokar") for (const [zd, zg] of [[24, 84], [106, 160], [182, 222]]) kutija(D + 6, W - D - 6, zd, zg); else if (sta !== "sudopera" && !bx) p.push(["polica", D, W - D, 0, DUB - 4, v ? 120 : 140, (v ? 120 : 140) + D]); }
    if (v) p.push([bx ? "boksV" : "vrh", D, W - D, 0, DUB, H - D, H]);
    else if (g) { if (saStrane) p.push(["vrh", D, W - D, 0, DUB, H - D, H]); }
    else if (sta === "sudopera") p.push(["rasponkaV", D, W - D, DUB - D, DUB, H - 44, H]);
    else p.push(["rasponkaZ", D, W - D, 0, 46, H - D, H], ["rasponkaP", D, W - D, DUB - 46, DUB, H - D, H]);
    p.push([b, W - D, W, 0, DUB, z0, z1]);
    if (g && !saStrane) p.push(["plafon", 0, W, 0, DUB, H - D, H]);
    return { p, H };
}
export const plocaNaCrtezu = (sta, saStrane, k) => plocePoRedu(sta, saStrane).p.some(q => q[0] === k);
export const kratkoIme = k => KRATKO[k] || "";
export function crtezKanta(sta, pravilo, saStrane = false, mala = false) {   // mala: sličica za izbor vrste korpusa
    const { p, H } = plocePoRedu(sta, saStrane), ima = (k, iv) => { const kl = `${k}.${iv}`; return kl in STANDARD_KANTA && imaKant(pravilo, kl); };
    const strana = (klasa, kant, ...t) => `<polygon class="${klasa}${kant ? " kp-kant" : ""}" points="${t.map(q => T(...q).join(",")).join(" ")}"/>`;
    const telo = p.map(([k, x0, x1, y0, y1, z0, z1]) => {
        const stoji = x1 - x0 <= DEB, uspravna = !stoji && y1 - y0 <= DEB, gore = uspravna || stoji;       // koja je strana ivica (debljina), a koja lice ploče
        const uFioci = /^fioka/.test(k), kGore = uFioci ? ima(k, "gore") : k === "rasponkaV" ? ima(k, "vidna") : gore && ima(k, "gore");
        const kNapred = !uspravna && !uFioci && ima(k, "napred"), kDesno = k === "fiokaP" ? ima(k, "krajevi") : !stoji && !uspravna && ima(k, "desno");
        return (mala ? `<g class="kp">` : `<g class="kp" data-ploca="${k}" role="button" tabindex="0" aria-label="${esc(nazivPloce(k))}"><title>${esc(nazivPloce(k))}</title>`) + strana(gore ? "kp-ivica" : "kp-gore", kGore, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]) +
            strana(stoji ? "kp-bok" : "kp-ivica", kDesno, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]) + strana(uspravna ? "kp-lice" : "kp-ivica", kNapred, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]) + "</g>";
    }).join("");
    const [dx, dy] = [DUB * 0.55, DUB * 0.4], m = 8;
    return `<svg class="${mala ? "kant-mala" : "kant-crtez"}"${mala ? ' aria-hidden="true"' : ""} viewBox="${-m} ${zaok(-H - dy - m)} ${zaok(W + dx + 2 * m)} ${zaok(H + dy + 2 * m)}" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Sastavljen korpus: dodirnite ploču">${telo}</svg>`;
}
// jedna ploča: raspored ivica na crtežu [gornja, desna, donja, leva]
const IVICE_PLOCE = { bocna: ["gore", "napred", "dole", "pozadi"], bocnaV: ["gore", "napred", "dole", "pozadi"], boksB: ["gore", "napred", "dole", "pozadi"], fiokaP: ["gore", "krajevi", "dole", "krajevi"], pregrada: [null, "napred", null, "pozadi"], fioka: ["gore", "krajevi", "dole", "krajevi"], rasponkaV: ["druga", null, "vidna", null] };
export function crtezPloce(k, pravilo) {
    const iv = IVICE_PLOCE[k] || ["pozadi", "desno", "napred", "levo"], v = /^(bocna|pregrada)/.test(k), w = v ? 130 : 200, h = v ? 190 : /^(raspon|fioka)/.test(k) ? 80 : 130, x0 = 180 - w / 2, y0 = 34, x1 = x0 + w, y1 = y0 + h;
    const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], nat = [[180, y0 - 14, "middle"], [x1 + 14, y0 + h / 2 + 4, "start"], [180, y1 + 24, "middle"], [x0 - 14, y0 + h / 2 + 4, "end"]];
    const ime = i => (((KANT_DELOVI.find(q => q[0] === k) || [])[2] || []).find(q => q[0] === i) || ["", i])[1];
    const ivica = (i, n) => { const kl = `${k}.${i}`; if (!i || !(kl in STANDARD_KANTA)) return ""; const on = imaKant(pravilo, kl), a = c[n], q = c[(n + 1) % 4], kr = `x1="${a[0]}" y1="${a[1]}" x2="${q[0]}" y2="${q[1]}"`;
        return `<g class="ki${on ? " ima" : ""}" data-kant="${kl}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${esc(`${KRATKO[k]}, ${ime(i)}: ${on ? "kantuje se" : "bez kanta"}`)}"><line class="ki-meta" ${kr}/><line class="ki-traka" ${kr}/><text class="ki-ime" x="${nat[n][0]}" y="${nat[n][1]}" text-anchor="${nat[n][2]}">${esc(ime(i))}</text></g>`; };
    return `<svg class="kant-crtez" viewBox="0 0 360 ${y1 + 36}" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${esc(KRATKO[k])}: ivice"><rect class="ki-ploca" x="${x0}" y="${y0}" width="${w}" height="${h}"/><text class="ki-naziv" x="180" y="${y0 + h / 2 + 4}" text-anchor="middle">${esc(KRATKO[k])}</text>${iv.map(ivica).join("")}</svg>`;
}
