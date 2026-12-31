// Crteži kuhinje (SVG), u stilu tehničke skice i 3D rendera:
//  • crtajSpreda   – pogled spreda po zidovima, sa kotama (bez uređaja)
//  • crtajBocno    – bočni presek sa visinama
//  • crtajPerspektiva(…, "skica")  – perspektiva kao tehnički crtež: svetla pozadina, crvene kote, bez uređaja
//  • crtajPerspektiva(…, "render") – 3D render: senčenje, uređaji (sudopera, ploča, rerna, aspirator, frižider), pločice, bela pozadina
import { imaPod, jeNizak, napraviNiske } from "./nizizid.js";
import { dekoPolica, stubAspiratora, imaNisuA, policeAspiratora, donjaIvicaPolice, ASP_NISA, deloviVitrine, POPUP_R, POPUP_OD_ZIDA, komadiRadne, ispodRadne, napredPush, dubinaPush, slepiDeo, ugloviPlana, radnaDoZida, STANDARD, MONTAZA_GORE, postaviMere, preklapanjaProzora, DEKO_MASKA_DUB, maskaDubina, oblogaZida, OBLOGA_DEB, vrhKuhinje, vfMere, deloviStuba, vrstaPlocica, plociceIzaZida, plociceFrizZida, zoneZida, kosineZida, visinaPolica } from "./plan.js";
const imaOblogu = (plan, opts) => !!(opts && opts.obloga && plan.opcije && plan.opcije.obloga);   // nema pločica: obloga zida od iverice
import { mestaSarki, brojSarki } from "./pregled3d.js";
import { slikaSaGodom } from "./linije.js";
import { visineFrontovaFioka, vrataFrizidera } from "./obracun.js";
import { visineIzMera } from "./ilustracije.js";
import { kanali, ispodDna, razmaciFioka, spustFronta } from "./hvat.js";
const FUGA_C = 0.3, kanaliE = e => kanali(e, e.drawerCount && !e.frontCount && !e.rerna ? visineFrontovaFioka(e) : null, FUGA_C), nisaE = e => 59.5 + (e.nadRernom || 0);   // gola: kanal iznad fronta; niša rerne ispod lajsne
const KANAL = k => (k.lajsna && k.alu ? (k.alu === "crna" ? "#1e2022" : "#b4b9bd") : k.lajsna ? "rgba(20,18,16,.42)" : "#8f9397");
// granice frontova fioka (cm od vrha korpusa, sredina fuge 3 mm) i vrhovi frontova
const graniceFioka = e => { const hs = visineFrontovaFioka(e), rz = razmaciFioka(e, hs.length, FUGA_C); let y = rz[0] || 0.15; const g = [], vrh = []; hs.forEach((h, i) => { vrh.push(y); y += h; if (i < hs.length - 1) { g.push(y + 0.15); y += rz[i + 1]; } }); return { hs, g, vrh }; };

const NS = "http://www.w3.org/2000/svg";
const B = {
    papir: "#fbfaf7", linija: "#3a3530", tanka: "#8d867e", kota: "#d2322d", korpus: "#f4f2ee", unutra: "#e6e1d8", nogice: "#4a4540",
    zidZad: "#eeebe6", zidLevo: "#e6e2dc", pod: "#e9e5df", plocice: "#f1efeb", fuga: "#d9d4cc", led: "#ffe9a8",
    staklo: "#1f2326", celik: "#b9bcbf", celikTamno: "#8f9397", crno: "#141618"
};
// visine zavise od izabranih ergonomskih mera projekta (postaviMere u plan.js) – računaju se pri svakom crtanju
let RADNA_VIS, RADNA_VRH, GORNJI_DNO;
function osveziVisine() {
    RADNA_VIS = STANDARD.nogice + STANDARD.donjiVisina;                    // vrh korpusa
    RADNA_VRH = RADNA_VIS + STANDARD.radnaDebljina;                         // radna visina (~900 mm)
    GORNJI_DNO = RADNA_VRH + STANDARD.razmak;                               // dno gornjih elemenata
}
osveziVisine();
const DEZEN_CM = 80;    // slika dezena (Pinoles) prikazuje oko 80 cm ploče – crta se u toj razmeri, verno slici

export const imaDezen = d => !!(d && !d.privremen);                   // privremen = dezen još nije izabran (cena ide sa W908): na ekranu je ploča plava
function svg(sir, vis, pozadina = B.papir) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", `0 0 ${Math.ceil(sir)} ${Math.ceil(vis)}`); s.setAttribute("class", "plan-svg");
    const defs = document.createElementNS(NS, "defs"); s.append(defs);
    s.defs = defs;
    s.el = (t, a, txt, roditelj = s) => { const e = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); if (txt != null) e.textContent = txt; roditelj.append(e); return e; };
    s.el("rect", { x: 0, y: 0, width: Math.ceil(sir), height: Math.ceil(vis), fill: pozadina });
    let n = 0;
    // dezen „zalepljen“ za ploču u 3D: slika dezena se preslikava na lice (p0 → p1 duž ploče, p0 → p3 naviše), pa se okreće zajedno sa pločom
    s.uzorakLice = (d, p0, p1, p3, L1, L2) => {
        const id = (d && d.privremen ? "pr" : "l") + (++n) + Math.random().toString(36).slice(2, 6);
        const p = document.createElementNS(NS, "pattern");
        const m = [(p1[0] - p0[0]) / L1, (p1[1] - p0[1]) / L1, (p3[0] - p0[0]) / L2, (p3[1] - p0[1]) / L2, p0[0], p0[1]].map(v => (isFinite(v) ? v : 0).toFixed(4));
        p.setAttribute("id", id); p.setAttribute("patternUnits", "userSpaceOnUse"); p.setAttribute("width", DEZEN_CM); p.setAttribute("height", DEZEN_CM);
        p.setAttribute("patternTransform", `matrix(${m.join(" ")})`);
        const im = slikaDezena(document.createElementNS(NS, "image"), d, DEZEN_CM);
        p.append(im); defs.append(p); return `url(#${id})`;
    };
    s.uzorak = (d, rezerva = "#c9b48f", vel = 120, okreni = false) => {   // okreni: dezen vodoravno (pravac „h“)
        if (!d || !d.img) return rezerva;
        const id = (d && d.privremen ? "pr" : "u") + (++n) + Math.random().toString(36).slice(2, 6);
        const p = document.createElementNS(NS, "pattern");
        p.setAttribute("id", id); p.setAttribute("patternUnits", "userSpaceOnUse"); p.setAttribute("width", vel); p.setAttribute("height", vel); if (okreni) p.setAttribute("patternTransform", "rotate(90)");
        const im = slikaDezena(document.createElementNS(NS, "image"), d, vel);
        p.append(im); defs.append(p); return `url(#${id})`;
    };
    return s;
}
// Slika dezena u uzorku: kad je slika proizvođača fotografija prostorije, d.isecak = [x, y, š, v] (delovi slike) bira čist deo ploče
// Uzorak je uvek sa godom NAVIŠE (naša slika je levo-desno, pa se okrene); „okreni“ / h ga položi. Isto pravilo kao Ploče 3D, render, krojna lista i SketchUp (30.12.)
function slikaDezena(im, d, vel) {
    const nasa = slikaSaGodom(d); im.setAttribute("href", nasa || d.img); if (nasa) { im.setAttribute("data-izvor", d.img); im.setAttribute("transform", `rotate(90 ${vel / 2} ${vel / 2})`); }
    if (Array.isArray(d.isecak)) { const [x, y, w, h] = d.isecak; im.setAttribute("x", -x * vel / w); im.setAttribute("y", -y * vel / h); im.setAttribute("width", vel / w); im.setAttribute("height", vel / h); im.setAttribute("preserveAspectRatio", "none"); }
    else { im.setAttribute("width", vel); im.setAttribute("height", vel); im.setAttribute("preserveAspectRatio", "xMidYMid slice"); }
    return im;
}
// Sve mere se prikazuju u milimetrima, bez zareza (npr. 1122mm)
const STAKLO_F = "#d3e6ee";                                            // staklena vrata visećih
export const mm = cm => Math.round(cm * 10) + "mm";
const dim = cm => String(Math.round(cm * 10));
// Šifre dezena se NE pišu po frontovima (smetaju) – prikazuju se u traci ispod nacrta (app.js: trakaDezena)
const NATPISI_NA_FRONTOVIMA = false;
const DEKO_CM = 1.8;
// Visine polica (cm od dna korpusa): jednak razmak između donje i gornje horizontale (debljina 1,8 cm); donji korpus: od podnice do rasponki
function visinePolica(e) {
    if (e.vitrina && !e.vitrinaDeo) return (deloviVitrine(e) || []).flatMap(d => visinePolica(d).map(v => v + d.z0));   // dva korpusa, svaki sa svojim policama
    if (imaNisuA(e)) { const p = dekoPolica(e) || stubAspiratora(e), n = policeAspiratora(e) || 0; return [ASP_NISA + 0.9, ...(p ? p.police : Array.from({ length: n }, (_, i) => donjaIvicaPolice(visinaPolica(e), n, i, 1.8, ASP_NISA))).map(v => v + 0.9)]; }   // podnica iznad niše i police umetka
    const n = Math.round(e.shelfCount || 0);
    if (!n || e.drawerCount && !e.frontCount || e.hasSink || e.masina || e.bojler) return [];
    const D = 1.8, dno = D, vrh = visinaPolica(e) - D, prazno = (vrh - dno - n * D) / (n + 1);
    return Array.from({ length: n }, (_, i) => dno + prazno * (i + 1) + D * i + D / 2 + ((e.policePomak || [])[i] || 0));
}
const ruciceDa = plan => !plan.opcije || plan.opcije.rucice !== false;

// Leđa jednog korpusa sa otvorima za utičnice i cevi (korak 5): mere od donjeg levog ugla korpusa, gledano spreda
// strana ručice kod jednih vrata; L ugaoni: šarke su spolja, a ručica do ugla
const ruckaLevo = (e, slepoDesno) => e.sarkeF ? e.sarkeF === "desno" : e.ugaoL ? !e.ugaoL.desno : e.ugaoLKrak ? !!e.ugaoLKrak.levo : slepoDesno;
export function crtajOtvore(e, ime) {
    const W = e.sirina, H = e.visina, S = Math.min(230 / W, 190 / H), sir = Math.max(W * S + 92, 270), x0 = (sir - W * S) / 2, y0 = 26, s = svg(sir, H * S + 40 + e.otvori.length * 16), X = v => x0 + v * S, Y = v => y0 + (H - v) * S, m = v => String(Math.round(v * 10));
    const T = (x, yy, t, a = {}) => s.el("text", { x, y: yy, "font-size": 10, "text-anchor": "middle", fill: B.kota, "font-family": "system-ui, sans-serif", ...a }, t);
    T(X(W / 2), 14, `${ime} · leđa ${m(W)} × ${m(H)}`, { "font-size": 12, "font-weight": 700, fill: B.linija });
    s.el("rect", { x: X(0), y: Y(H), width: W * S, height: H * S, fill: "#efe7d8", stroke: B.linija, "stroke-width": 1.4 });
    e.otvori.forEach((q, i) => { const lin = (x1, y1, x2, y2) => s.el("line", { x1, y1, x2, y2, stroke: B.kota, "stroke-width": .8, "stroke-dasharray": "3 2" });
        lin(X(0), Y(q.y1), X(q.x1), Y(q.y1)); lin(X(q.x1), Y(0), X(q.x1), Y(q.y1));
        s.el("rect", { x: X(q.x1), y: Y(q.y2), width: (q.x2 - q.x1) * S, height: (q.y2 - q.y1) * S, fill: "#fff", stroke: B.kota, "stroke-width": 1.6 });
        T(X((q.x1 + q.x2) / 2), Y((q.y1 + q.y2) / 2) + 4, q.o, { "font-weight": 700, "font-size": 9 });
        T(X(W / 2), Y(0) + 18 + i * 16, `${q.o}: levo ${m(q.x1)}, dole ${m(q.y1)}, otvor ${m(q.x2 - q.x1)} × ${m(q.y2 - q.y1)}`, { fill: B.linija }); });
    return s;
}

// Kosi viseći (kosina, korak 5b): spoljne mere korpusa, nagib i kosi rez – za radionicu i montažu
export function crtajKosi(e, ime) {
    const W = e.sirina, H = e.visina, S = Math.min(200 / W, 170 / H), sir = Math.max(W * S + 120, 230), x0 = (sir - W * S) / 2, y0 = 30, s = svg(sir, H * S + 62), X = v => x0 + v * S, Y = v => y0 + (H - v) * S, m = v => String(Math.round(v * 10)), n = (e.kos.d - e.kos.l) / W;
    const T = (x, yy, t, a = {}) => s.el("text", { x, y: yy, "font-size": 11, "text-anchor": "middle", fill: B.kota, "font-family": "system-ui, sans-serif", ...a }, t);
    T(X(W / 2), 14, `${ime} · nagib ${String(Math.round(Math.atan(Math.abs(n)) * 1800 / Math.PI) / 10).replace(".", ",")}°`, { "font-size": 12, "font-weight": 700, fill: B.linija });
    s.el("polygon", { points: `${X(0)},${Y(0)} ${X(W)},${Y(0)} ${X(W)},${Y(e.kos.d)} ${X(0)},${Y(e.kos.l)}`, fill: "#efe7d8", stroke: B.linija, "stroke-width": 1.4 });
    T(X(0) - 8, Y(e.kos.l / 2), m(e.kos.l), { "text-anchor": "end" }); T(X(W) + 8, Y(e.kos.d / 2), m(e.kos.d), { "text-anchor": "start" });
    T(X(W / 2), Y(0) + 16, m(W)); T(X(W / 2), Y(0) + 30, `koso ${m(W * Math.hypot(1, n))}`, { fill: B.linija });
    return s;
}

// ======================= 1. SPREDA =======================
const podSirina = (plan, s) => Math.max(0, ...plan.zidovi.map(z => { const n = ((plan.opcije || {}).niski || {})[z.kljuc]; return imaPod(n) ? Number(n.pod[s]) || 0 : 0; }));   // mesto za letvice od poda pored zida
export function crtajSpreda(plan, front, gornji, opts = {}) {
    if (plan.opcije) postaviMere(plan.opcije); osveziVisine();
    const podL = podSirina(plan, "L"), podD = podSirina(plan, "D"), S = 1.3, razmak = 50 + podL + podD, H = Math.max(240, Math.ceil(vrhKuhinje() + 30)), dole = opts.mereElemenata ? 105 : 85;   // gore: kote gornjih korpusa + dužina zida
    const ukupno = plan.zidovi.reduce((a, z) => a + z.duzina, 0) + razmak * (plan.zidovi.length - 1);
    const s = svg((ukupno + podL + podD) * S + 60, H * S + dole + 30); if (imaDezen(front)) s.classList.add("ima-dezen");
    const fD = s.uzorak(front, undefined, DEZEN_CM * S), fG = gornji ? s.uzorak(gornji, undefined, DEZEN_CM * S) : fD, fK = s.uzorak(opts.deko || front, undefined, DEZEN_CM * S), fKG = opts.dekoGornji ? s.uzorak(opts.dekoGornji, undefined, DEZEN_CM * S) : fK;   // deko donji / gornji
    const fKh = s.uzorak(opts.deko || front, undefined, DEZEN_CM * S, true), fKGh = opts.dekoGornji ? s.uzorak(opts.dekoGornji, undefined, DEZEN_CM * S, true) : fKh;   // deko lajsne: god po dužini
    const fE = (e, d0, f0) => e.dezenLica || e.pravacLica === "h" ? s.uzorak(e.dezenLica || d0, undefined, DEZEN_CM * S, e.pravacLica === "h") : f0;   // dezen / pravac izabran klikom na element
    const y = cm => H * S + 20 - cm * S;
    const kotaH = (x1, x2, yy, tekst, vel = 11) => {
        s.el("line", { x1, x2, y1: yy, y2: yy, stroke: B.kota, "stroke-width": 1 });
        [x1, x2].forEach(x => s.el("line", { x1: x, x2: x, y1: yy - 5, y2: yy + 5, stroke: B.kota, "stroke-width": 1 }));
        s.el("text", { x: (x1 + x2) / 2, y: yy - 4, "text-anchor": "middle", "font-size": vel, fill: B.kota, "font-family": "system-ui, sans-serif" }, tekst);
    };
    const bezV = !!opts.bezVrata;                                  // bez vrata: unutrašnjost korpusa (police), za mušteriju
    const rucica = (x, yy, w, h, vodoravno) => { if (!ruciceDa(plan) || bezV) return;
        if (vodoravno) s.el("rect", { x: x - w / 2, y: yy - 1.5, width: w, height: 3, rx: 1.5, fill: B.linija });
        else s.el("rect", { x: x - 1.5, y: yy - h / 2, width: 3, height: h, rx: 1.5, fill: B.linija }); };
    // smer otvaranja vrata: isprekidano od šarki ka strani koja se otvara; isto na ekranu i u PDF-u
    const otvara = (x0, y0, w, h, kraj, naziv) => { if (w < 12) return; const L = [x0, y0, x0 + w, y0 + h], T = kraj === "desno" ? [[L[0], L[1]], [L[2], (L[1] + L[3]) / 2], [L[0], L[3]]] : kraj === "levo" ? [[L[2], L[1]], [L[0], (L[1] + L[3]) / 2], [L[2], L[3]]] : kraj === "gore" ? [[L[0], L[3]], [(L[0] + L[2]) / 2, L[1]], [L[2], L[3]]] : [[L[0], L[1]], [(L[0] + L[2]) / 2, L[3]], [L[2], L[1]]];
        s.el("polyline", { class: "otvaranje", points: T.map(q => q.join(",")).join(" "), fill: "none", stroke: B.linija, "stroke-width": 0.9, "stroke-dasharray": "6 4", opacity: .8, "pointer-events": "none" });
        if (!bezV || kraj === "gore") return;                                           // bez frontova = vrata otvorena: skica šarki (čašica Ø35, ruka i pločica) na strani na kojoj su
        const usp = kraj !== "dole", D = usp ? h : w, zn = kraj === "desno" ? 1 : -1, r = 1.75 * S;
        for (const m of mestaSarki(D / S, usp ? brojSarki(D / S) : 2)) { const g = s.el("g", { class: "sarka", stroke: B.linija, fill: "none", "stroke-width": 1.1, "pointer-events": "none" });
            const [cx, cy] = usp ? [(zn > 0 ? L[0] : L[2]) + zn * 5.5 * S, L[3] - m * S] : [L[0] + m * S, L[1] + 5.5 * S];
            s.el("circle", { cx, cy, r }, null, g);
            if (usp) { const a = zn > 0 ? L[0] + 1.8 * S : L[2] - 1.8 * S; s.el("rect", { x: Math.min(a, cx - zn * r), y: cy - S, width: Math.abs(cx - zn * r - a), height: 2 * S }, null, g); s.el("line", { x1: a, x2: a, y1: cy - 3 * S, y2: cy + 3 * S, "stroke-width": 2 }, null, g); }
            else { const a = L[1] + 1.8 * S; s.el("rect", { x: cx - S, y: a, width: 2 * S, height: cy - r - a }, null, g); s.el("line", { x1: cx - 3 * S, x2: cx + 3 * S, y1: a, y2: a, "stroke-width": 2 }, null, g); } } };
    // natpisi dezena (crtaju se na kraju, preko svega)
    const radna = opts.radna || null, fR = s.uzorak(radna, "#9a948c", DEZEN_CM * S, true);
    const natpisi = [];
    const natpis = (x, yy, d) => { if (NATPISI_NA_FRONTOVIMA && d && d.s) natpisi.push([x, yy, d.s]); };
    // vertikalna fioka: deko maske (dezen fronta) + front preko cele visine; isprekidano police iza fronta; ručica uz otvorenu stranu
    const crtajVF = (X, e) => {
        const z0 = e.zOd, vrh = z0 + e.visina, kx = e.vfMaskaL ? 1.8 : 0, W = e.vfSirina, d = 1.8 * S;
        if (e.vfMaskaL) s.el("rect", { x: X(e.x), y: y(vrh), width: d, height: e.visina * S, fill: fE(e, opts.deko || front, fK), stroke: B.linija, "stroke-width": 1 });
        if (e.vfMaskaD) s.el("rect", { x: X(e.x + e.sirina - 1.8), y: y(vrh), width: d, height: e.visina * S, fill: fE(e, opts.deko || front, fK), stroke: B.linija, "stroke-width": 1 });
        const fx = X(e.x + kx + 0.15), fw = (W - 0.3) * S, fy = y(vrh - 0.15), fh = (e.visina - 0.3) * S;
        if (z0 < RADNA_VRH) s.el("rect", { x: X(e.x), y: y(STANDARD.nogice), width: e.sirina * S, height: STANDARD.nogice * S, fill: fD, stroke: B.linija, "stroke-width": .5 });   // cokla (od poda)
        s.el("rect", { x: fx, y: fy, width: fw, height: fh, fill: bezV ? B.unutra : fE(e, front, fD), stroke: B.linija, "stroke-width": 1.4 });
        if (bezV) vfMere(e).police.forEach(p => { const yy = y(z0 + p); s.el("line", { x1: fx + 3, x2: fx + fw - 3, y1: yy, y2: yy, stroke: B.linija, "stroke-width": 2 }); });
        rucica(e.vfOtvor === "levo" ? fx + 8 : fx + fw - 8, fy + Math.min(fh / 2, 60), 0, 40, false);
        if (fw > 20) natpis(fx + fw / 2, fy + fh * .5, front);
    };
    let ox = 30 + podL * S;
    for (const z of plan.zidovi) {
        const X = cm => ox + cm * S;
        // zid i pločice
        if (imaOblogu(plan, opts) && vrstaPlocica(z.kljuc, plan.opcije) === "obloga") {                               // bez pločica: obloga od iverice (komadi do 2800 mm)
            const fO = s.uzorak(opts.obloga, "#d8d2c8", DEZEN_CM * S);
            for (const [a, b] of oblogaZida(z, plan.opcije, plan.zidovi)) s.el("rect", { x: X(a), y: y(GORNJI_DNO), width: (b - a) * S, height: (GORNJI_DNO - RADNA_VRH) * S, fill: fO, stroke: B.linija, "stroke-width": .8 });
        } else if (vrstaPlocica(z.kljuc, { plociceZidovi: (plan.opcije || {}).plociceZidovi }) === "plocice") {
        s.el("rect", { x: X(0), y: y(GORNJI_DNO), width: z.duzina * S, height: (GORNJI_DNO - RADNA_VRH) * S, fill: B.plocice, stroke: "none" });
        for (let c = 0; c < z.duzina; c += 20) s.el("line", { x1: X(c), x2: X(c), y1: y(GORNJI_DNO), y2: y(RADNA_VRH), stroke: B.fuga, "stroke-width": .6 });
        // visine od poda (iste idu u SketchUp): gornji počinju na vrhu pločica, radna ploča na donjoj ivici
        if (z === plan.zidovi[0] && !opts.instalacije) natpisi.push([X(z.duzina / 2), (y(GORNJI_DNO) + y(RADNA_VRH)) / 2 + 4, `gornji od ${mm(GORNJI_DNO)} · radna ${mm(RADNA_VRH)} (od poda)`]);
        for (let v = RADNA_VRH; v < GORNJI_DNO; v += 10) s.el("line", { x1: X(0), x2: X(z.duzina), y1: y(v), y2: y(v), stroke: B.fuga, "stroke-width": .6 });
        }
        s.el("line", { x1: X(0) - 10, x2: X(z.duzina) + 10, y1: y(0), y2: y(0), stroke: B.linija, "stroke-width": 1.5 });
        const niz = ((plan.opcije || {}).niski || {})[z.kljuc], HP = Number((plan.opcije || {}).visinaProstora) || 260;   // zid niži od ostalih: gornja ivica, ploča i letvice
        if (jeNizak(niz, HP)) s.el("line", { x1: X(0), x2: X(z.duzina), y1: y(niz.visina), y2: y(niz.visina), stroke: "#7b5a32", "stroke-width": 2.5, "stroke-dasharray": "10 5", "pointer-events": "none" });
        if (jeNizak(niz, HP) || imaPod(niz)) for (const e of napraviNiske({ [z.kljuc]: niz }, [z], HP)) for (const d of e.delovi) { const b = d.box, w = d.rot ? (e.nizak.letvice[0][1] - e.nizak.letvice[0][0]) : b[1] - b[0], xa = d.rot ? d.rot.cx - w / 2 : b[0]; s.el("rect", { x: X(xa), y: y(Math.min(H, b[5])), width: w * S, height: (Math.min(H, b[5]) - b[4]) * S, fill: "#c9a97c", stroke: B.linija, "stroke-width": .5, "pointer-events": "none" }); }
        if (jeNizak(niz, HP)) natpisi.push([X(z.duzina / 2), y(niz.visina) + 14, `zid do ${mm(niz.visina)}`]);
        for (const p of ((plan.opcije || {}).prozori || []).filter(p => p && p.zid === z.kljuc && p.sirina > 0)) {     // prozor (iza korpusa)
            const p0 = Number(p.parapet) || 90, p1 = Math.min(H - 5, p0 + (Number(p.visina) || 140));
            s.el("rect", { x: X(p.x), y: y(p1), width: p.sirina * S, height: (p1 - p0) * S, fill: "#dcecf7", stroke: "#5b8db3", "stroke-width": 1.5 });
            s.el("line", { x1: X(p.x + p.sirina / 2), x2: X(p.x + p.sirina / 2), y1: y(p1), y2: y(p0), stroke: "#5b8db3" });
        }
        for (const p of ((plan.opcije || {}).stubovi || []).filter(p => p && p.vrsta && (p.zid || "A") === z.kljuc && p.sirina > 0)) {   // vrata i radijator (Prostor): iza korpusa, isprekidano
            const p0 = p.vrsta === "vrata" ? 0 : Number(p.odPoda ?? 15), p1 = p.vrsta === "vrata" ? Math.min(H, p.visina || 205) : p0 + (p.visina || 60);
            s.el("rect", { x: X(p.x), y: y(p1), width: p.sirina * S, height: (p1 - p0) * S, fill: p.vrsta === "vrata" ? "rgba(201,167,122,.35)" : "rgba(242,242,240,.8)", stroke: p.vrsta === "vrata" ? "#6b4f2a" : "#8a8f96", "stroke-width": 1.2, "stroke-dasharray": "6 3" });
            natpisi.push([X(p.x + p.sirina / 2), y((p0 + p1) / 2), `${p.vrsta} ${mm(p.sirina)}`]);
        }
        for (const q of ((plan.opcije || {}).sank || []).filter(q => q.zid === z.kljuc)) {   // 🍸 šank od zida: gledano spreda vidi se njegov kraj
            const a = Math.max(0, q.x0), b = Math.min(z.duzina, q.x1); if (b - a < 2) continue; s.el("rect", { x: X(a), y: y(q.visina), width: (b - a) * S, height: q.visina * S, fill: "rgba(255,198,41,.22)", stroke: "#b88a00", "stroke-width": 1.4, "stroke-dasharray": q.staje ? null : "6 3" });
            s.el("line", { x1: X(a), x2: X(b), y1: y(q.visina - 3.6), y2: y(q.visina - 3.6), stroke: "#b88a00", "stroke-width": 1 }); natpisi.push([X((a + b) / 2), y(q.staje ? q.visina / 2 : q.visina + 8), `šank ${mm(q.visina)}`]); }
        for (const p of ((plan.opcije || {}).stubovi || []).filter(p => p && !p.vrsta && (p.zid || "A") === z.kljuc && p.sirina > 0)) {   // stub u zidu (od poda do plafona, iza korpusa): sivo, šrafirano
            s.el("rect", { x: X(p.x), y: y(H), width: p.sirina * S, height: H * S, fill: "#d9d4cc", stroke: "#7b7369", "stroke-width": 1.2, "stroke-dasharray": "6 3" });
            for (let c = 10; c < H + p.sirina; c += 18) { const x0 = Math.max(0, c - H), x1 = Math.min(p.sirina, c); if (x1 > x0) s.el("line", { x1: X(p.x + x0), y1: y(c - x0), x2: X(p.x + x1), y2: y(c - x1), stroke: "#b5ada2", "stroke-width": .7 }); }
            natpisi.push([X(p.x + p.sirina / 2), y(H * 0.62), `stub ${mm(p.sirina)}×${mm(p.dubina || 20)}`]);
        }
        for (const p of ((plan.opcije || {}).zubovi || []).filter(p => p.zid === z.kljuc)) {   // zubić u zidu: plića strana
            s.el("rect", { x: X(p.x), y: y(H), width: p.sirina * S, height: H * S, fill: "rgba(120,105,80,.13)" }); s.el("line", { x1: X(p.granica), x2: X(p.granica), y1: y(H), y2: y(0), stroke: "#7b7369", "stroke-width": 1.4, "stroke-dasharray": "7 4" });
            natpisi.push([X(p.x + p.sirina / 2), y(H * 0.97), `zid plići ${mm(p.dubina)}`]);
        }
        for (const e of z.donjiRed) {
            const x = X(e.x), w = e.sirina * S;
            if (e.vertFioka) { crtajVF(X, e); continue; }
            if (e.kolona) s.el("rect", { x: X(e.x), y: y(STANDARD.nogice + e.visina + 1.8), width: e.sirina * S, height: 1.8 * S, fill: fKh, stroke: B.linija, "stroke-width": .8 });   // deko lajsna na vrhu stuba
            if (e.tip === "PLAKAR" && (e.vrataPoVisini || e.vitrina)) s.el("rect", { x: X(e.x), y: y(STANDARD.nogice + e.visina + 1.8), width: e.sirina * S, height: 1.8 * S, fill: fKh, stroke: B.linija, "stroke-width": .8 });   // lajsna iznad frižidera
            if (e.deko) {                                              // bočna deko maska: od poda do ispod radne ploče, dezen fronta
                const vD = e.visoki || e.celaMaska ? e.visina + STANDARD.nogice : RADNA_VIS;          // visoka maska: do vrha visokog korpusa
                s.el("rect", { x, y: y(vD), width: Math.max(2, w), height: vD * S, fill: fE(e, opts.deko || front, fK), stroke: B.linija, "stroke-width": 1 });
                continue;
            }
            if (e.prazno && !e.maska && e.frizRam) {                  // samostojeći frižider: samo deko maske sa strana do vrha lajsne (bez W908 stranica)
                const vrhK = vrhKuhinje(), d = DEKO_CM * S;
                [[0, fK, vrhK + 1.8], [e.sirina - DEKO_CM, fK, vrhK + 1.8]].forEach(([a, boja, h]) =>
                    s.el("rect", { x: x + a * S, y: y(h), width: d, height: h * S, fill: boja, stroke: B.linija, "stroke-width": .8 }));
                s.el("rect", { x: x + d, y: y(vrhK + 1.8), width: w - 2 * d, height: 1.8 * S, fill: fKh, stroke: B.linija, "stroke-width": .8 });   // deko lajsna preko vrha
            }
            if (e.sporet) {                                            // samostojeći šporet: niša 600 mm, bez radne ploče
                const sv = 85, sw = (e.sirina - 0.4) * S;
                s.el("rect", { x: x + 0.2 * S, y: y(sv), width: sw, height: (sv - 1) * S, fill: "#e9e6e1", stroke: B.tanka, "stroke-dasharray": "6 5" });
                s.el("rect", { x: x + 0.2 * S, y: y(sv), width: sw, height: 4 * S, fill: B.crno });
                s.el("rect", { x: x + 6, y: y(sv - 12), width: sw - 12, height: 38 * S, fill: "none", stroke: B.tanka });
                s.el("text", { x: x + w / 2, y: y(sv / 2) + 20, "text-anchor": "middle", "font-size": 11, fill: B.tanka }, "šporet");
                continue;
            }
            if (e.prepreka) continue;                                 // vrata i radijator (Prostor): crtaju se iza, iz opcija
            if (e.praznina) { s.el("rect", { x, y: y(RADNA_VIS), width: w, height: RADNA_VIS * S, fill: "none", stroke: "#c62828", "stroke-dasharray": "5 4" }); continue; }
            if (e.uklonjeno) {                                         // korisnik je uklonio korpus: isprekidan okvir, klik daje „Dodaj“ i „Popuni“
                if (ispodRadne(z, e)) s.el("rect", { x: x - 1, y: y(RADNA_VRH), width: w + 2, height: STANDARD.radnaDebljina * S, fill: fR, stroke: B.linija, "stroke-width": .8 });
                if (opts.naKlik) { s.el("rect", { x: x + 2, y: y(RADNA_VIS), width: Math.max(1, w - 4), height: RADNA_VIS * S, fill: "none", stroke: B.tanka, "stroke-dasharray": "6 5" }); if (w > 34) s.el("text", { x: x + w / 2, y: y(RADNA_VIS / 2), "text-anchor": "middle", "font-size": 11, fill: B.tanka }, "prazno"); }
                continue;
            }
            if (e.prazno && !e.maska) {
                const fv = e.frizVisina || 186, fs = (e.frizSirina || e.sirina - 2) * S;   // frižider na sredini niše
                s.el("rect", { x: x + (w - fs) / 2, y: y(fv), width: fs, height: fv * S, fill: "none", stroke: B.tanka, "stroke-dasharray": "6 5" });
                s.el("text", { x: x + w / 2, y: y(fv / 2), "text-anchor": "middle", "font-size": 11, fill: B.tanka }, "frižider");
                s.el("text", { x: x + w / 2, y: y(fv / 2) + 14, "text-anchor": "middle", "font-size": 10, fill: B.tanka }, `${Math.round((e.frizSirina || e.sirina - 2) * 10)}×${Math.round(fv * 10)}`);
                continue;
            }
            if (e.masina && e.samostojeca) {                           // samostojeća mašina za sudove: aparat ispod radne ploče, bez fronta i cokle
                const mh = RADNA_VIS - 0.5, mw = (e.sirina - 0.4) * S;
                s.el("rect", { x: x + 0.2 * S, y: y(mh), width: mw, height: mh * S, fill: "#e9e6e1", stroke: B.tanka, "stroke-dasharray": "6 5" });
                s.el("rect", { x: x + 0.2 * S, y: y(mh), width: mw, height: 10 * S, fill: "#cfcac2", stroke: B.tanka });
                s.el("text", { x: x + w / 2, y: y(mh / 2), "text-anchor": "middle", "font-size": 11, fill: B.tanka }, "mašina");
                s.el("rect", { x: x - 1, y: y(RADNA_VRH), width: w + 2, height: STANDARD.radnaDebljina * S, fill: fR, stroke: B.linija, "stroke-width": .8 });
                continue;
            }
            const vH = e.tip === "PLAKAR" ? e.visina + STANDARD.nogice : RADNA_VIS;
            // slepi korpus: slepi front (fiksan) je 50 mm širi od slepog dela, a vrata za toliko uža (otvaranje)
            const slepo = e.ugaoL ? e.ugaoL.krak * S : e.slepoCm ? (e.tip === "DONJI" ? slepiDeo(e) : e.slepoCm) * S : 0, ugaoDesno = !!slepo && (e.slepoDesno ?? e.zid === "A");   // jedna vrata: šarke levo; pored slepog ugla do zida – kao u 3D
            const ruckaL = ruckaLevo(e, ugaoDesno);
            if (slepo) s.el("rect", { x: ugaoDesno ? x + w - slepo : x, y: y(vH), width: slepo, height: (vH - STANDARD.nogice) * S, fill: bezV ? B.unutra : e.tip === "DONJI" ? fE(e, front, fD) : B.korpus, stroke: B.linija, "stroke-width": 1.4 });
            const fx = ugaoDesno ? x : x + slepo, fw = w - slepo, fy = y(vH), fh = (vH - STANDARD.nogice) * S;
            s.el("rect", { x: fx, y: fy, width: fw, height: fh, fill: bezV ? B.unutra : fE(e, front, fD), stroke: B.linija, "stroke-width": 1.4 });
            if (e.otvoren) {                                            // otvorena polica (donja, visoka): ram u dezenu, unutra se vide police; bez vrata, ručica i šarki
                s.el("rect", { x: fx, y: fy, width: fw, height: fh, fill: fE(e, front, fD), stroke: B.linija, "stroke-width": 1.4 });
                s.el("rect", { x: fx + 1.8 * S, y: fy + 1.8 * S, width: Math.max(1, fw - 3.6 * S), height: Math.max(1, fh - 3.6 * S), fill: B.unutra, stroke: B.linija, "stroke-width": .8 });
            }
            if (!e.maska && !e.otvoren && fw > 20) natpis(fx + fw / 2, fy + fh * .62, front);
            s.el("rect", { x, y: y(STANDARD.nogice), width: w, height: STANDARD.nogice * S, fill: fD, stroke: B.linija, "stroke-width": .5 });   // cokla u dezenu donjeg fronta
            if (e.tip !== "PLAKAR") s.el("rect", { x: x - 1, y: y(RADNA_VRH), width: w + 2, height: STANDARD.radnaDebljina * S, fill: fR, stroke: B.linija, "stroke-width": .8 });
            for (const k of kanaliE(e)) s.el("rect", { class: "kanal", x, y: y(vH - k.od), width: w, height: (k.do - k.od) * S, fill: KANAL(k), stroke: B.linija, "stroke-width": .8, "pointer-events": "none" });
            if (e.maska) continue;
            if (!e.rerna && !e.vrataPoVisini && !e.kolona) visinePolica(e).forEach(cm => { const yy = fy + fh - cm * S; s.el("line", { x1: fx + 3, x2: fx + fw - 3, y1: yy, y2: yy, stroke: B.linija, "stroke-width": bezV || e.otvoren ? 2 : 1, "stroke-dasharray": bezV || e.otvoren ? "none" : "5 4", opacity: bezV || e.otvoren ? 1 : .75, "pointer-events": "none" }); });
            if (e.vitrina) {                                            // vitrina: LED desno, pa staklena vrata u crnom ramu, police se vide kroz staklo
                if (e.led) s.el("rect", { class: "vitrina-led", x: fx + fw - 3.2 * S, y: fy + 2.4 * S, width: Math.max(2, 1 * S), height: fh - 4.8 * S, fill: B.led, stroke: "#c99a2e", "stroke-width": .5, "pointer-events": "none" });
                const pp = e.podela * S; if (!bezV) for (const [ya, hh] of [[fy, fh - pp], [fy + fh - pp, pp]]) { s.el("rect", { x: fx + 1, y: ya + 1, width: fw - 2, height: hh - 2, fill: STAKLO_F, "fill-opacity": .35, stroke: "#1e2022", "stroke-width": Math.max(2.5, 2 * S), "pointer-events": "none" }); }
                for (const [ya, hh, dole] of [[fy, fh - pp, true], [fy + fh - pp, pp, false]]) { otvara(fx, ya, fw, hh, ruckaL ? "levo" : "desno", ""); rucica(ruckaL ? fx + 8 : fx + fw - 8, dole ? ya + hh - 26 : ya + 26, 0, 26, false); }
                continue;
            }
            if (e.otvoren) continue;   // police (isprekidano; bez vrata pune)
            if (e.kolona) {                                             // Stub: tri korpusa – dole fiokar, u sredini niše (rerna, mikrotalasna), gore dvoja vrata
                const zz = cm => y(STANDARD.nogice + cm), [d1, d2, d3] = e.delovi;
                const sk = e.vfSklop, sfw = sk ? fw - sk.W * S : fw, sfx = sk && sk.strana === "levo" ? fx + sk.W * S : fx;   // sklop sa vertikalnom fiokom: niše i gornji samo u širini stuba
                s.el("line", { x1: fx, x2: fx + fw, y1: zz(d2.z0), y2: zz(d2.z0), stroke: B.linija, "stroke-width": 2 }); s.el("line", { x1: sfx, x2: sfx + sfw, y1: zz(d3.z0), y2: zz(d3.z0), stroke: B.linija, "stroke-width": 2 });
                const y1 = zz(d1.visina), { g, vrh } = graniceFioka({ ...e, ...d1 });
                if (d1.frontCount === 2) { otvara(fx, y1, fw / 2, zz(0) - y1, "desno", ""); otvara(fx + fw / 2, y1, fw / 2, zz(0) - y1, "levo", ""); s.el("line", { x1: fx + fw / 2, x2: fx + fw / 2, y1, y2: zz(0), stroke: B.linija, "stroke-width": 1.2 }); rucica(fx + fw / 2 - 8, y1 + 4, 0, 26, false); rucica(fx + fw / 2 + 8, y1 + 4, 0, 26, false); }   // donji korpus stuba sa 2 vrata
                else g.forEach(cm => s.el("line", { x1: fx, x2: fx + fw, y1: y1 + cm * S, y2: y1 + cm * S, stroke: B.linija, "stroke-width": 1.2 }));
                if (d1.frontCount !== 2) vrh.forEach(cm => rucica(fx + fw / 2, y1 + (cm + 4) * S, Math.min(60, fw * .45), 0, true));
                let zc = d2.z0 + 1.8;
                for (const [ima, vis, t] of d2.lista ? d2.lista.map(x => [true, x.visina, x.naziv]) : [[d2.rerna, 59.5, "rerna"], [d2.mikrotalasna, d2.nisaMikro || 38, "mikrotalasna"]]) if (ima) {
                    s.el("rect", { x: sfx + 3, y: zz(zc + vis), width: sfw - 6, height: vis * S, fill: B.korpus, stroke: B.tanka, "stroke-dasharray": "4 4" });
                    s.el("text", { x: sfx + sfw / 2, y: zz(zc + vis / 2) + 4, "text-anchor": "middle", "font-size": 10, fill: B.tanka }, t);
                    zc += vis + 1.8;
                }
                const yt = zz(d3.z0 + d3.visina), yb = zz(d3.z0);
                s.el("line", { x1: sfx + sfw / 2, x2: sfx + sfw / 2, y1: yt, y2: yb, stroke: B.linija, "stroke-width": 1.2 });
                otvara(sfx, yt, sfw / 2, yb - yt, "desno", ""); otvara(sfx + sfw / 2, yt, sfw / 2, yb - yt, "levo", "");
                rucica(sfx + sfw / 2 - 8, yb - 22, 0, 26, false); rucica(sfx + sfw / 2 + 8, yb - 22, 0, 26, false);
                if (sk) { const vfD = deloviStuba(e).find(d => d.vertFioka); if (vfD) crtajVF(X, vfD); }   // vertikalna fioka na zajedničkom korpusu
            } else if (e.drawerCount && !e.frontCount && !(e.rerna && e.tip === "DONJI")) {   // fiokar: frontovi 100 / 150 / (150) / duboka (rerna ima jednu fioku, crta se ispod)
                const { g, vrh } = graniceFioka(e);
                g.forEach(cm => s.el("line", { x1: fx, x2: fx + fw, y1: fy + cm * S, y2: fy + cm * S, stroke: B.linija, "stroke-width": 1.2 }));
                vrh.forEach(cm => rucica(fx + fw / 2, fy + (cm + 4) * S, Math.min(60, fw * .45), 0, true));
            } else if (e.rerna && e.tip === "DONJI") {                  // niša rerne 595 mm odozgo, ispod front fioke
                const fH = e.visina - nisaE(e), dn = (e.nadRernom || 0) * S;
                s.el("line", { x1: fx, x2: fx + fw, y1: y(STANDARD.nogice + fH), y2: y(STANDARD.nogice + fH), stroke: B.linija, "stroke-width": 1.2 });
                s.el("rect", { x: fx + 3, y: fy + dn + 3, width: fw - 6, height: fh - dn - fH * S - 6, fill: "none", stroke: B.tanka, "stroke-dasharray": "4 4" });
                s.el("text", { x: fx + fw / 2, y: fy + (fh - fH * S) / 2 + 4, "text-anchor": "middle", "font-size": 10, fill: B.tanka, "pointer-events": "none" }, "rerna");
                rucica(fx + fw / 2, y(STANDARD.nogice + fH - 5), Math.min(60, fw * .45), 0, true);
            } else if (e.vrataPoVisini) {                       // ugradni frižider: vrata po visini (zamrzivač dole, frižider gore)
                const xr = ruckaL ? fx + 8 : fx + fw - 8;
                const vfz = vrataFrizidera(e);
                if (vfz) { let c = 0; vfz.forEach((hh, i) => { const y0f = fy + fh - c * S, y1f = fy + fh - (c + hh) * S; if (i) s.el("line", { x1: fx, x2: fx + fw, y1: y0f, y2: y0f, stroke: B.linija, "stroke-width": 1.2 }); otvara(fx, y1f, fw, y0f - y1f, ruckaL ? "levo" : "desno", "visokar"); rucica(xr, i === vfz.length - 1 ? y0f - 22 : y1f + 22, 0, 30, false); c += hh + 0.3; }); }   // po niši: zamrzivač, frižider, gornja vrata
                else if ((e.frontCount || 1) > 1) {
                    const ys = fy + fh * .58;
                    s.el("line", { x1: fx, x2: fx + fw, y1: ys, y2: ys, stroke: B.linija, "stroke-width": 1.2 });
                    otvara(fx, fy, fw, ys - fy, ruckaL ? "levo" : "desno", "visokar"); otvara(fx, ys, fw, fy + fh - ys, ruckaL ? "levo" : "desno", "visokar");
                    rucica(xr, ys - 22, 0, 30, false); rucica(xr, ys + 22, 0, 30, false);
                } else { otvara(fx, fy, fw, fh, ruckaL ? "levo" : "desno", "visokar"); rucica(xr, fy + fh / 2, 0, 40, false); }
            } else {
                const n = Math.max(1, e.frontCount || 1);
                for (let i = 1; i < n; i++) s.el("line", { ...(bezV ? { class: "otvaranje" } : {}), x1: fx + fw * i / n, x2: fx + fw * i / n, y1: fy, y2: fy + fh, stroke: B.linija, "stroke-width": 1.2 });
                if (e.masina) otvara(fx, fy, fw, fh, "gore", ""); else if (!e.zica && !e.maska) for (let i = 0; i < n; i++) otvara(fx + fw * i / n, fy, fw / n, fh, n === 1 ? (ruckaL ? "levo" : "desno") : i % 2 === 0 ? "desno" : "levo", e.naziv || e.tip);
                if (e.rucMas && !bezV) { const w = Math.min(60, fw * .5), a = fx + fw / 2 - w / 2;                 // push: samo mašina ima ručicu
                    if (e.rucMas === "preko") s.el("rect", { x: a, y: fy - 1, width: w, height: 4, fill: B.linija });
                    else s.el("rect", { x: a, y: fy + 7, width: w, height: 7, rx: 1.5, fill: "none", stroke: B.linija, "stroke-width": 1.4 }); }
                else if (e.masina || e.zica) rucica(fx + fw / 2, fy + 10, Math.min(60, fw * .5), 0, true);       // mašina i žica: ručica na sredini fronta
                else for (let i = 0; i < n; i++) { const xr = n === 1 ? (ruckaL ? fx + 8 : fx + fw - 8) : (i === 0 ? fx + fw / n - 8 : fx + fw * i / n + 8); rucica(xr, fy + 22, 0, 26, false); }
            }
        }
        for (const e of z.donjiRed) if (e.plocaX) {                    // ugradna ploča iznad mašine za sudove: na radnoj ploči, sa merom do vertikale
            const q = e.plocaX, kom = komadiRadne(z).find(([a, b]) => a < q.x + 0.5 && b > q.x + q.w - 0.5) || [q.x, q.x + q.w], [a, b] = (e.plocaTanka || {}).od === "L" && !q.slob ? [kom[0], q.x] : [q.x + q.w, kom[1]];
            s.el("rect", { x: X(q.x), y: y(RADNA_VRH + 1), width: q.w * S, height: Math.max(3, 1.6 * S), fill: B.crno, stroke: B.linija, "stroke-width": .8, class: "ploca-iznad" }); s.el("rect", { x: X(q.x + 1.5), y: y(RADNA_VRH - 0.4), width: (q.w - 3) * S, height: Math.max(2, 3 * S), fill: "none", stroke: B.tanka, "stroke-width": .8, "stroke-dasharray": "3 2" });
            natpisi.push([X(q.x + q.w / 2), y(RADNA_VRH + 1) - 6, "ploča " + Math.round(q.w * 10)]); if (b - a > 1) natpisi.push([X((a + b) / 2), y(RADNA_VRH + 1) - 20, String(Math.round((b - a) * 10))]); if (q.slob && q.x - kom[0] > 1) natpisi.push([X((q.x + kom[0]) / 2), y(RADNA_VRH + 1) - 20, String(Math.round((q.x - kom[0]) * 10))]);
        }
        for (const e of z.donjiRed) if (e.popupX) {                   // pop-up šuko (30.12.): prirubnica na radnoj ploči i telo ispod nje
            const x = e.popupX.x, hor = plan.opcije.popupVrsta === "horizontalni", w = 2 * POPUP_R; s.el("rect", { x: X(x - w / 2), y: y(RADNA_VRH + 0.6), width: w * S, height: Math.max(2.5, 1.1 * S), fill: "#8b9096", stroke: B.linija, "stroke-width": .8, class: "popup-na-ploci" });
            s.el("rect", { x: X(x - w / 2 + 1), y: y(RADNA_VRH - 0.4), width: (w - 2) * S, height: (hor ? 5 : 19) * S, fill: "none", stroke: B.tanka, "stroke-width": .8, "stroke-dasharray": "3 2" });
            if (!hor) s.el("rect", { x: X(x - w / 2 + 1), y: y(RADNA_VRH + 18), width: (w - 2) * S, height: 17.4 * S, rx: 2, fill: "#e4e7ea", stroke: "#6f7377", "stroke-width": 1 }); for (const h of hor ? [] : [14, 8.5]) s.el("circle", { cx: X(x), cy: y(RADNA_VRH + h), r: 2 * S, fill: "#fff", stroke: "#6f7377", "stroke-width": .8 });
            natpisi.push([X(x), y(RADNA_VRH + (hor ? 1 : 18)) - 6, "pop-up šuko"]);
        }
        for (const e of z.donjiRed) if (e.sudX) {                     // izabrana ili pomerena sudopera (30.12.)
            const q = e.sudX, k = q.k || [[0, q.w]], c = X(q.x + (k[0][0] + k[0][1]) / 2); s.el("rect", { x: X(q.x), y: y(RADNA_VRH + 0.6), width: q.w * S, height: Math.max(2.5, 1.1 * S), fill: q.boja || "#c9cdd0", stroke: B.linija, "stroke-width": .8, class: "sudopera-na-ploci" });
            for (const [a, b] of k) s.el("rect", { x: X(q.x + a), y: y(RADNA_VRH - 0.4), width: (b - a) * S, height: Math.max(2, 3 * S), fill: "none", stroke: B.tanka, "stroke-width": .8, "stroke-dasharray": "3 2" });
            s.el("polyline", { points: `${c},${y(RADNA_VRH + 0.6)} ${c},${y(RADNA_VRH + 22)} ${c + 3 * S},${y(RADNA_VRH + 26)} ${c + 8 * S},${y(RADNA_VRH + 25)} ${c + 9 * S},${y(RADNA_VRH + 20)}`, fill: "none", stroke: "#6f7377", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" });
            natpisi.push([X(q.x + q.w * (z.donjiRed.some(o => o.plocaX) ? 0.5 : 0.68)), y(RADNA_VRH + 1) - (z.donjiRed.some(o => o.plocaX) ? 34 : 6), "sudopera " + Math.round(q.w * 10)]);
        }
        for (const e of z.gornjiRed) {
            if (e.vertFioka) { crtajVF(X, e); continue; }
            const kosT = (a, b, dz = 0) => { const v = q => (e.zOd ?? GORNJI_DNO) + e.kos.l + (e.kos.d - e.kos.l) * q / e.sirina + dz; return [[a, v(a)], [b, v(b)]].map(([q, h]) => [X(e.x + q), y(h)]); };   // tačke kosog vrha
            if (e.kos && e.deko) { const g = kosT(0, e.sirina), d = y(e.zOd); s.el("polygon", { points: [[X(e.x), d], ...g, [X(e.x + e.sirina), d]].map(q => q.join(",")).join(" "), fill: fE(e, opts.dekoGornji || opts.deko || front, fKG), stroke: B.linija, "stroke-width": 1 }); continue; }
            if (e.kos) {                                                       // kosi viseći: korpus, vrata i lajsna prate kosinu
                const g = kosT(0, e.sirina), lt = 1.8 * Math.hypot(1, (e.kos.d - e.kos.l) / e.sirina), gl = kosT(0, e.sirina, lt), d = y(e.zOd ?? GORNJI_DNO), n = e.aspirator ? 1 : Math.max(1, e.frontCount || 1), P = l => l.map(q => q.join(",")).join(" ");
                s.el("polygon", { points: P([g[0], gl[0], gl[1], g[1]]), fill: fKG, stroke: B.linija, "stroke-width": .8 });
                s.el("polygon", { points: P([[X(e.x), d], ...g, [X(e.x + e.sirina), d]]), fill: e.staklo && !bezV ? STAKLO_F : bezV || e.otvoren ? B.unutra : fE(e, gornji || front, fG), stroke: B.linija, "stroke-width": e.otvoren ? 3 : 1.4 });
                if (!bezV && !e.otvoren) for (let i = 1; i < n; i++) { const [q] = kosT(e.sirina * i / n, e.sirina * i / n); s.el("line", { x1: q[0], x2: q[0], y1: q[1], y2: d, stroke: B.linija, "stroke-width": 1.2 }); }
                if (!e.otvoren) for (let i = 0; i < n; i++) { const kraj = n === 1 ? (e.kos.l < e.kos.d ? "levo" : "desno") : i % 2 === 0 ? "desno" : "levo", dw = e.sirina / n, [hq] = kosT((i + (kraj === "levo" ? 1 : 0)) * dw, e.sirina); otvara(X(e.x + i * dw), hq[1], dw * S, d - hq[1], kraj, ""); }
                if (!e.otvoren) for (let i = 0; i < n; i++) { const w = e.sirina * S, xr = X(e.x) + (n === 1 ? (e.kos.l < e.kos.d ? 8 : w - 8) : i === 0 ? w / n - 8 : w * i / n + 8); rucica(xr, d - 22, 0, 26, false); }   // jedna vrata: šarke na višoj strani, ručica na nižoj
                if (e.led) s.el("rect", { x: X(e.x) + 4, y: y(GORNJI_DNO), width: Math.max(0, e.sirina * S - 8), height: 3, fill: B.led });
                visinePolica(e).forEach(cm => s.el("line", { x1: X(e.x) + 3, x2: X(e.x + e.sirina) - 3, y1: d - cm * S, y2: d - cm * S, stroke: B.linija, "stroke-width": bezV || e.otvoren ? 2 : 1, "stroke-dasharray": bezV || e.otvoren ? "none" : "5 4", opacity: .8, "pointer-events": "none" }));
                continue;
            }
            if (e.deko) { s.el("rect", { x: X(e.x), y: y(e.zOd + e.visina), width: Math.max(2, e.sirina * S), height: e.visina * S, fill: fE(e, opts.dekoGornji || opts.deko || front, fKG), stroke: B.linija, "stroke-width": 1 }); continue; }
            const top = (e.zOd ?? GORNJI_DNO) + e.visina;
            s.el("rect", { x: X(e.x), y: y(top + 1.8), width: e.sirina * S, height: 1.8 * S, fill: e.iznadVrata ? fKh : fKGh, stroke: B.linija, "stroke-width": .8 });   // deko lajsna (položena, u ravni fronta)
            if (e.maskaDole) s.el("rect", { x: X(e.x), y: y(e.zOd), width: e.sirina * S, height: 1.8 * S, fill: fKh, stroke: B.linija, "stroke-width": .8 });   // maska odozdo
            const x = X(e.x), w = e.sirina * S, slepo = (e.ugaoL ? e.ugaoL.krak : e.slepoCm || 0) * S, ugaoDesno = !!slepo && (e.slepoDesno ?? e.zid === "A");
            const ruckaL = ruckaLevo(e, ugaoDesno), fy = y((e.zOd ?? GORNJI_DNO) + e.visina), fh0 = e.visina * S, fh = fh0 + ispodDna(e) * S;   // gola: vrata 10 mm ispod korpusa
            const sf = slepo ? slepo + 2 * S : 0;                       // gornji slepi: fiksni front 20 mm širi od slepog dela (u dezenu gornjih)
            if (sf) s.el("rect", { x: ugaoDesno ? x + w - sf : x, y: fy, width: sf, height: fh, fill: bezV ? B.unutra : e.boksDonji ? fE(e, front, fD) : fE(e, gornji || front, fG), stroke: B.linija, "stroke-width": 1.4 });
            const fx = ugaoDesno ? x : x + sf, fw = w - sf;
            s.el("rect", { x: fx, y: fy, width: fw, height: fh, fill: bezV && !e.otvoren ? B.unutra : e.boksDonji ? fE(e, front, fD) : fE(e, gornji || front, fG), stroke: B.linija, "stroke-width": 1.4 });
            if (e.otvoren) s.el("rect", { x: fx + 1.8 * S, y: fy + 1.8 * S, width: Math.max(1, fw - 3.6 * S), height: Math.max(1, fh - 3.6 * S), fill: B.unutra, stroke: B.linija, "stroke-width": .8 });   // otvorena polica: ram u dezenu, unutra se vidi
            if (e.staklo && !bezV) for (let i = 0, k = Math.max(1, e.frontCount || 1); i < k; i++) { const sx = fx + fw * i / k + 2 * S, sw = fw / k - 4 * S;   // staklena vrata: uski alu ram + staklo
                s.el("rect", { x: fx + fw * i / k, y: fy, width: fw / k, height: fh, fill: "#b9bec2", stroke: B.linija, "stroke-width": 1.2 });
                s.el("rect", { x: sx, y: fy + 2 * S, width: sw, height: fh - 4 * S, fill: STAKLO_F, stroke: B.linija, "stroke-width": .6 });
                s.el("line", { x1: sx + sw * .2, y1: fy + fh * .45, x2: sx + sw * .6, y2: fy + fh * .15, stroke: "#fff", "stroke-width": 2 }); }
            if (fw > 20) natpis(fx + fw / 2, fy + fh * .45, gornji || front);
            const n = e.aspirator ? 1 : Math.max(1, e.frontCount || 1);
            for (let i = 1; i < n; i++) s.el("line", { ...(bezV ? { class: "otvaranje" } : {}), x1: fx + fw * i / n, x2: fx + fw * i / n, y1: fy, y2: fy + fh, stroke: B.linija, "stroke-width": 1.2 });
            if (!e.otvoren) { if (e.boks || e.klapna) otvara(fx, fy, fw, fh, "dole", ""); else for (let i = 0; i < n; i++) otvara(fx + fw * i / n, fy, fw / n, fh, n === 1 ? (ruckaL ? "levo" : "desno") : i % 2 === 0 ? "desno" : "levo", e.naziv || e.tip); }
            if (e.otvoren) { } else if (e.boks || e.klapna) rucica(fx + fw / 2, fy + fh - 8, Math.min(60, fw * .45), 0, true);           // boks: klapna nagore, ručica vodoravno dole
            else for (let i = 0; i < n; i++) { const xr = n === 1 ? (ruckaL ? fx + 8 : fx + fw - 8) : (i === 0 ? fx + fw / n - 8 : fx + fw * i / n + 8); rucica(xr, fy + fh - Math.min(22, fh / 2), 0, Math.min(26, fh * .5), false); }
            if (e.led) s.el("rect", { x: x + 4, y: y(GORNJI_DNO), width: Math.max(0, w - 8), height: 3, fill: B.led });
            visinePolica(e).forEach(cm => { const yy = fy + fh0 - cm * S; s.el("line", { x1: fx + 3, x2: fx + fw - 3, y1: yy, y2: yy, stroke: B.linija, "stroke-width": bezV || e.otvoren ? 2 : 1, "stroke-dasharray": bezV || e.otvoren || e.staklo ? "none" : "5 4", opacity: bezV || e.otvoren ? 1 : .75, "pointer-events": "none" }); });   // police (isprekidano; bez vrata, u otvorenoj polici i iza stakla pune)
            { const dp = dekoPolica(e), st = stubAspiratora(e), u = dp || st; if (u) for (const o of dp ? [0] : [-st.sir / 2, st.sir / 2]) s.el("line", { x1: fx + fw / 2 + o * S, x2: fx + fw / 2 + o * S, y1: fy + 1.8 * S, y2: fy + fh0 - u.od * S, stroke: B.linija, "stroke-width": bezV ? 2 : 1, "stroke-dasharray": bezV ? "none" : "5 4", opacity: bezV ? 1 : .75, "pointer-events": "none" }); }   // srednja vertikala deko police ili bočne stuba
            if (e.aspirator && e.maskaAsp) s.el("rect", { x: fx + 1, y: y(e.zOd), width: fw - 2, height: e.maskaAsp * S, fill: B.celik, stroke: B.linija, "stroke-width": 1 });   // maska aspiratora
        }
        // prazno mesto umesto visećeg: isprekidan okvir, dodir otvara izbor (vrati viseći)
        (z.praznaGornja || []).forEach((q, i) => { const iz = opts.izabranGornji === z.kljuc + ":P" + i; if (!opts.naKlikGornji) return;
            s.el("rect", { x: X(q.x), y: y(q.zOd + q.visina), width: q.sirina * S, height: q.visina * S, fill: iz ? "rgba(210,50,45,.10)" : "none", stroke: iz ? B.kota : B.tanka, "stroke-width": iz ? 3 : 1, "stroke-dasharray": "6 5" });
            s.el("text", { x: X(q.x + q.sirina / 2), y: y(q.zOd + q.visina / 2), "text-anchor": "middle", "font-size": 11, fill: B.tanka }, "prazno");
            s.el("rect", { x: X(q.x), y: y(q.zOd + q.visina), width: q.sirina * S, height: q.visina * S, fill: "transparent", style: "cursor:pointer" }).addEventListener("click", () => opts.naKlikGornji(z.kljuc, "P" + i)); });
        // natpis radne ploče (jednom po zidu, iznad ploče)
        const dr = z.donjiRed.filter(e => (!e.prazno && e.tip !== "PLAKAR" && !e.visoki) || e.maska);
        if (NATPISI_NA_FRONTOVIMA && radna && dr.length) natpisi.push([X((Math.min(...dr.map(e => e.x)) + Math.max(...dr.map(e => e.x + e.sirina))) / 2), y(RADNA_VRH) - 9, "radna: " + radna.s]);
        for (const q of kosineZida(plan.opcije, z.kljuc)) {                    // kosina iz MIST Merenja (sa razmakom 20 mm); crveno kad nešto ne staje ispod nje
            const a = Math.max(0, q.x1), b = Math.min(z.duzina, q.x2), v = x => Math.min(H, q.h1 + (q.h2 - q.h1) * (x - q.x1) / (q.x2 - q.x1)), smeta = [...z.donjiRed, ...z.gornjiRed].some(e => e.kosinaSmeta && e.x < b && e.x + e.sirina > a); if (b <= a) continue;
            const xt = q.h1 === q.h2 ? b : q.x1 + (H - q.h1) * (q.x2 - q.x1) / (q.h2 - q.h1), sred = xt > a && xt < b ? [[xt, H]] : [];
            s.el("polygon", { points: [[a, v(a)], ...sred, [b, v(b)], [b, H], [a, H]].map(([x, h]) => `${X(x)},${y(h)}`).join(" "), fill: smeta ? "rgba(220,30,30,.22)" : "rgba(120,110,98,.35)", stroke: smeta ? "#c01818" : "#7d7364", "stroke-width": 1.2, "pointer-events": "none" });
            const xn = q.h1 < q.h2 ? a + (b - a) * .15 : b - (b - a) * .15; s.el("text", { x: X(xn), y: y((v(xn) + H) / 2) + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: smeta ? "#c01818" : "#4a4238", "paint-order": "stroke", stroke: "#fff", "stroke-width": 3, "pointer-events": "none" }, q.o); }
        if (opts.zone) for (const q of zoneZida(plan.opcije, z.kljuc)) {      // iz MIST Merenja: element sa razmakom (isprekidano), crveno kad nešto smeta
            const smeta = [...z.donjiRed, ...z.gornjiRed].some(e => e.uZoni && e.x < q.x2 && e.x + e.sirina > q.x1) || (q.tip === "bojler" && ![...z.donjiRed, ...z.gornjiRed].some(e => e.bojler === q.o || e.bojlerIza === q.o)), yb = Math.min(q.y2, H);
            s.el("rect", { x: X(q.x1), y: y(yb), width: (q.x2 - q.x1) * S, height: Math.max(3, (yb - q.y1) * S), fill: smeta ? "rgba(220,30,30,.22)" : "rgba(31,95,168,.10)", stroke: smeta ? "#c01818" : "#1f5fa8", "stroke-width": 1.4, "stroke-dasharray": "5 3", "pointer-events": "none" });
            s.el("text", { x: X((q.x1 + q.x2) / 2), y: y((yb + q.y1) / 2) + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: smeta ? "#c01818" : "#1f5fa8", "paint-order": "stroke", stroke: "#fff", "stroke-width": 3, "pointer-events": "none" }, q.o); }
        if (opts.preklapanje) for (const q of preklapanjaProzora(plan).filter(q => q.zid === z.kljuc)) {      // korpus prelazi u prozor: crveno (dozvoljeno)
            s.el("rect", { x: X(q.x0), y: y(q.z1), width: (q.x1 - q.x0) * S, height: Math.max(3, (q.z1 - q.z0) * S), fill: "rgba(220,30,30,.45)", stroke: "#c01818", "stroke-width": 2, "pointer-events": "none" });
            if (q.x1 - q.x0 > 25) s.el("text", { x: X((q.x0 + q.x1) / 2), y: y(q.z1) - 4, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#c01818", "paint-order": "stroke", stroke: "#fff", "stroke-width": 3, "pointer-events": "none" }, `${q.mm}mm u prozoru`); }
        if (opts.linije) {                                              // linije donje i gornje ivice donjih, visećih i bokseva – celom dužinom zida
            const gd = GORNJI_DNO, gv = gd + STANDARD.gornjiVisina, imaG = z.gornjiRed.some(e => !e.deko), imaB = z.gornjiRed.some(e => e.boks);
            [[STANDARD.nogice, "#2f7d32"], [RADNA_VRH, "#2f7d32"], ...(imaG ? [[gd, "#1f5fa8"], [gv, "#1f5fa8"]] : []), ...(imaB ? [[gv + 1.8, "#b25a00"], [gv + 1.8 + STANDARD.boksVisina, "#b25a00"]] : [])].forEach(([cm, boja], i) => {
                s.el("line", { x1: X(0) - 8, x2: X(z.duzina) + 8, y1: y(cm), y2: y(cm), stroke: boja, "stroke-width": 1.6, "stroke-dasharray": "9 4", "pointer-events": "none" });
                if (i !== 4) s.el("text", { x: X(z.duzina) + 10, y: y(cm) + 4, "font-size": 11, "font-weight": 600, fill: boja }, String(Math.round(cm * 10))); }); }
        if (opts.naKlik) s.el("rect", { x: X(0), y: y(H), width: z.duzina * S, height: H * S, fill: "transparent", "data-krug": `${z.kljuc}:z`, "data-mera": S });
        if (opts.naKlik) s.el("rect", { x: X(-podL) - 26, y: y(10), width: (z.duzina + podL + podD) * S + 52, height: 10 * S + 12, fill: "transparent", "data-krug": `${z.kljuc}:z` });   // pod uz zid i pored njega
        if (opts.naKlik) for (const [q, a, b] of [["L", -podL, 0], ["D", z.duzina, z.duzina + podD]]) if (b - a > 0) s.el("rect", { x: X(a), y: y(H), width: (b - a) * S, height: H * S, fill: "transparent", "data-krug": `${z.kljuc}:z` });   // slobodan deo zida: meni zida (desni klik ili dug dodir)
        // klik na korpus: izbor za izmenu širine; izabrani je obeležen
        z.donjiRed.forEach((e, i) => {
            if (e.deko) return;
            const x = X(e.x), w = e.sirina * S, vH = e.tip === "PLAKAR" ? e.visina + STANDARD.nogice : RADNA_VRH;
            if (opts.izabran === z.kljuc + ":" + i) {
                s.el("rect", { x: x - 2, y: y(vH) - 2, width: w + 4, height: vH * S + 4, fill: "rgba(210,50,45,.10)", stroke: B.kota, "stroke-width": 3, "pointer-events": "none" });
                s.el("text", { x: x + w / 2, y: y(vH) - 8, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: B.kota }, mm(e.sirina));
            }
            if (opts.naKlik) {
                const r = s.el("rect", { x, y: y(vH), width: w, height: vH * S, fill: "transparent", style: "cursor:pointer", "data-krug": `${z.kljuc}:d:${i}` });
                r.addEventListener("click", ev => opts.naKlik(z.kljuc, i, ev));
            }
        });
        if (opts.naKlik) for (const e of z.donjiRed.filter(q => q.tip === "DONJI" && !q.prazno || q.maska)) s.el("rect", { x: X(e.x), y: y(RADNA_VRH) - 3, width: e.sirina * S, height: STANDARD.radnaDebljina * S + 6, fill: "transparent", "data-krug": `${z.kljuc}:r`, "data-x0": e.x, "data-w": e.sirina });   // radna ploča: svoj kružni meni
        // dodir na gornji element: izbor (vrata 1 ili 2)
        z.gornjiRed.forEach((e, i) => {
            if (e.deko) return;                                              // i boks: dodir otvara širinu boksa
            const x = X(e.x), w = e.sirina * S, z0 = e.zOd ?? GORNJI_DNO, gy = y(z0 + e.visina), gh = e.visina * S;
            if (e.boks && (opts.oznaceniBoksevi || []).includes(z.kljuc + ":" + i)) s.el("rect", { x: x - 2, y: gy - 2, width: w + 4, height: gh + 4, fill: "rgba(210,50,45,.45)", stroke: B.kota, "stroke-width": 3, "pointer-events": "none" });   // Ctrl + klik: označeni boksevi za spajanje (crveno)
            if (opts.izabranGornji === z.kljuc + ":" + i) {
                s.el("rect", { x: x - 2, y: gy - 2, width: w + 4, height: gh + 4, fill: "rgba(210,50,45,.10)", stroke: B.kota, "stroke-width": 3, "pointer-events": "none" });   // širina: u koti iznad (veća)
                if (e.boks) s.el("text", { x: x + w / 2, y: gy + gh / 2 + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: B.kota, "pointer-events": "none" }, mm(e.sirina));
            }
            if (e.boks && opts.naKlikGornji && opts.izabranGornji !== z.kljuc + ":" + i) s.el("text", { x: x + w / 2, y: gy + gh / 2 + 4, "text-anchor": "middle", "font-size": 10, fill: B.kota, "paint-order": "stroke", stroke: "#fff", "stroke-width": 2.5, "pointer-events": "none" }, String(Math.round(e.sirina * 10)));   // širina svakog boksa
            if (opts.naKlikGornji) {
                const r = s.el("rect", { x, y: gy, width: w, height: gh, fill: "transparent", style: "cursor:pointer", "data-krug": `${z.kljuc}:g:${i}` });
                r.addEventListener("click", ev => opts.naKlikGornji(z.kljuc, i, ev));
            }
        });
        // kote ispod: širina svakog korpusa, pa ukupno; iznad: dužina zida
        const me = !!opts.mereElemenata;                                    // PDF montaže: ispod svakog elementa oznaka i mere š × v (mm)
        z.donjiRed.forEach((e, i) => { if (e.deko) return; kotaH(X(e.x), X(e.x + e.sirina), y(0) + 22, String(Math.round(e.sirina * 10)), opts.izabran === z.kljuc + ":" + i ? 13 : 10);
            if (me) { const oz = `${plan.zidovi.length > 1 ? z.kljuc : ""}D${z.donjiRed.filter(q => !q.deko).indexOf(e) + 1}`, v = e.tip === "PLAKAR" || e.visoki ? e.visina + STANDARD.nogice : RADNA_VRH, w = e.sirina * S;
                s.el("text", { x: X(e.x + e.sirina / 2), y: y(0) + 37, "text-anchor": "middle", "font-size": Math.min(10, w / 5.5), "font-weight": 700, fill: B.kota }, oz);
                s.el("text", { x: X(e.x + e.sirina / 2), y: y(0) + 49, "text-anchor": "middle", "font-size": Math.min(9, w / 6.5), fill: B.kota }, `${Math.round(e.sirina * 10)}×${Math.round(v * 10)}`); } });
        const zbir = z.donjiRed.reduce((a, e) => a + e.sirina, 0) + (z.pocetak || 0) + (z.krajUgla || 0);
        kotaH(X(0), X(z.duzina), y(0) + (me ? 70 : 46), zbir === z.duzina ? `ukupno ${mm(z.duzina)}` : `ukupno ${mm(zbir)} (zid ${mm(z.duzina)})`, 12);
        const kraj = z.donjiRed.reduce((a, e) => Math.max(a, (e.x || 0) + e.sirina), 0) - z.duzina;   // korpusi prelaze kraj zida (npr. stub, vrata ili radijator ne ostavljaju dovoljno mesta)
        if (kraj > 0.5) s.el("text", { x: X(z.duzina / 2), y: y(115), "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: "#c01818", "paint-order": "stroke", stroke: "#fff", "stroke-width": 4 }, `⚠ fali ${mm(kraj)} mesta`);
        if (me) z.gornjiRed.forEach(e => { if (e.deko) return; const oz = `${plan.zidovi.length > 1 ? z.kljuc : ""}G${z.gornjiRed.filter(q => !q.deko).indexOf(e) + 1}`, dno = e.zOd ?? GORNJI_DNO, w = e.sirina * S, yy = y(dno) + 4;
            kotaH(X(e.x), X(e.x + e.sirina), yy + 6, "", 10);
            s.el("text", { x: X(e.x + e.sirina / 2), y: yy + 19, "text-anchor": "middle", "font-size": Math.min(10, w / 5.5), "font-weight": 700, fill: B.kota }, oz);
            s.el("text", { x: X(e.x + e.sirina / 2), y: yy + 30, "text-anchor": "middle", "font-size": Math.min(9, w / 6.5), fill: B.kota }, `${Math.round(e.sirina * 10)}×${e.kos ? `${Math.round(e.kos.l * 10)}/${Math.round(e.kos.d * 10)}` : Math.round(e.visina * 10)}`); });
        // kote iznad gornjih: širina svakog gornjeg korpusa (ručno menjana širina podebljana), pa dužina zida
        const vrhG = Math.max(GORNJI_DNO + STANDARD.gornjiVisina, ...z.gornjiRed.filter(e => !e.deko).map(e => (e.zOd ?? GORNJI_DNO) + e.visina)) + 1.8;
        z.gornjiRed.forEach((e, i) => { if (!e.deko && !e.boks) kotaH(X(e.x), X(e.x + e.sirina), y(vrhG) - 8, String(Math.round(e.sirina * 10)) + (e.sirinaRucna ? "*" : ""), opts.izabranGornji === z.kljuc + ":" + i ? 13 : 10); });
        kotaH(X(0), X(z.duzina), y(vrhG) - (z.gornjiRed.some(e => !e.deko) ? 32 : 10), mm(z.duzina), 13);
        if (plan.zidovi.length > 1) s.el("text", { x: X(z.duzina / 2), y: y(0) + (me ? 88 : 68), "text-anchor": "middle", "font-size": 12, fill: B.tanka }, z.naziv);
        ox += (z.duzina + razmak) * S;
    }
    // visine (levo)
    const kx = 14;
    const zBoks = GORNJI_DNO + STANDARD.gornjiVisina + 1.8;
    [[0, RADNA_VRH, String(Math.round(RADNA_VRH * 10))], [GORNJI_DNO, GORNJI_DNO + STANDARD.gornjiVisina, String(STANDARD.gornjiVisina * 10)],
     ...(STANDARD.boksevi ? [[zBoks, zBoks + STANDARD.boksVisina, "boks " + Math.round(STANDARD.boksVisina * 10)]] : [])].forEach(([a, b, t]) => {
        s.el("line", { x1: kx, x2: kx, y1: y(a), y2: y(b), stroke: B.kota, "stroke-width": 1 });
        s.el("text", { x: kx + 3, y: (y(a) + y(b)) / 2, "font-size": 10, fill: B.kota, transform: `rotate(-90 ${kx + 3} ${(y(a) + y(b)) / 2})`, "text-anchor": "middle" }, t);
    });
    crtajNatpise(s, natpisi, 10);
    s.mera = { S, x0: 30 + podL * S, y0: y(0) };
    s.uZid = (cx, cy) => { const m = s.getScreenCTM(); if (!m) return null; const p = new DOMPoint(cx, cy).matrixTransform(m.inverse()); if (p.y < 0 || p.y > y(0) + 30) return null; let o = 30 + podL * S; for (const z of plan.zidovi) { const x = (p.x - o) / S; if (x >= -10 && x <= z.duzina + 10) return { zid: z.kljuc, x: Math.max(0, Math.min(z.duzina, x)) }; o += (z.duzina + razmak) * S; } return null; };   // za providnu podlogu instalacija
    return s;
}
// Natpis dezena na frontu: šifra na beloj pločici, da se čita preko teksture
function crtajNatpise(s, natpisi, vel) {
    for (const [x, yy, t] of natpisi) {
        const w = t.length * vel * .58 + 8;
        s.el("rect", { x: x - w / 2, y: yy - vel * .85, width: w, height: vel * 1.25, rx: 3, fill: "rgba(255,255,255,.85)", stroke: "rgba(0,0,0,.25)", "stroke-width": .6, "pointer-events": "none" });
        s.el("text", { x, y: yy + vel * .1, "text-anchor": "middle", "font-size": vel, "font-weight": 600, fill: "#2a2622", "font-family": "system-ui, sans-serif", "pointer-events": "none" }, t);
    }
}

// ======================= 2. BOČNO =======================
export function crtajBocno(plan, front, gornji, radna, opts = {}) {
    if (plan.opcije) postaviMere(plan.opcije); osveziVisine();
    const S = 1.35, H = Math.max(plan.visinaProstora || 260, 230), D = 120;
    const s = svg(D * S + 290, H * S + 30); if (imaDezen(front)) s.classList.add("ima-dezen");
    s.setAttribute("style", "max-height:460px;width:auto;max-width:100%;margin:0 auto");
    const x = cm => 30 + cm * S, y = cm => H * S + 15 - cm * S;
    const fD = s.uzorak(front, "#c9b48f", DEZEN_CM * S), fG = gornji ? s.uzorak(gornji, "#c9b48f", DEZEN_CM * S) : fD, fR = s.uzorak(radna, "#9a948c", DEZEN_CM * S, true);
    s.el("rect", { x: x(0) - 10, y: y(H), width: 10, height: H * S, fill: "#d8d3cc" });
    s.el("line", { x1: x(0) - 10, x2: x(D), y1: y(0), y2: y(0), stroke: B.linija, "stroke-width": 2 });
    s.el("line", { x1: x(0) - 10, x2: x(D), y1: y(H), y2: y(H), stroke: B.tanka, "stroke-width": 1.5, "stroke-dasharray": "8 6" });
    const ima = f => plan.elementi.some(f);
    if (ima(e => e.tip === "PLAKAR")) {
        const vis = Math.max(...plan.elementi.filter(e => e.tip === "PLAKAR").map(e => e.visina));
        s.el("rect", { x: x(DEKO_MASKA_DUB - 1.8 - STANDARD.visokarDubina), y: y(vis + STANDARD.nogice), width: (STANDARD.visokarDubina + 1.8) * S, height: vis * S, fill: "none", stroke: B.tanka, "stroke-dasharray": "5 4" });   // visoki: front u ravni sa maskom (603 mm)
        s.el("text", { x: x(DEKO_MASKA_DUB) + 4, y: y(vis + STANDARD.nogice) + 12, "font-size": 11, fill: B.tanka }, `visoki ${Math.round((vis + STANDARD.nogice) * 10)}mm`);
    }
    const T = STANDARD.plociceIza || 0;                                    // pločice od poda: donji red uz lice pločica
    if (T > 0) s.el("rect", { x: x(0), y: y(RADNA_VRH), width: Math.max(2, T * S), height: RADNA_VRH * S, fill: B.plocice, stroke: B.linija, "stroke-width": 1 });
    s.el("rect", { x: x(T + 4), y: y(STANDARD.nogice), width: (STANDARD.donjiDubina - 8) * S, height: STANDARD.nogice * S, fill: B.nogice });
    const um = STANDARD.umanjenje || 0;                                    // plići korpus: prazno iza njega, front i radna na svom mestu
    const zB = (plan.zidovi[0] || {}).kljuc, nP = napredPush(zB);          // push: frontovi su u ravni maske, korpus sa vratima je za toliko odmaknut od zida
    s.el("rect", { x: x(T + um + nP), y: y(RADNA_VIS), width: (STANDARD.donjiDubina - um) * S, height: STANDARD.donjiVisina * S, fill: B.korpus, stroke: B.linija, "stroke-width": 1.5 });
    s.el("rect", { x: x(T + STANDARD.donjiDubina + nP), y: y(RADNA_VIS), width: 1.8 * S, height: STANDARD.donjiVisina * S, fill: fD, stroke: B.linija });
    s.el("rect", { x: x(T), y: y(RADNA_VRH), width: 60 * S, height: STANDARD.radnaDebljina * S, fill: fR, stroke: B.linija });
    // pločice (sa lepkom) na zidu od radne ploče do gornjih: gornji stoje uz zid, dno im naleže na gornju ivicu pločica
    const debP = plan.opcije && plan.opcije.plociceDebljina;
    if (debP > 0 && plan.gornjiRed.length) {
        s.el("rect", { x: x(0), y: y(GORNJI_DNO), width: Math.max(2, debP * S), height: (GORNJI_DNO - RADNA_VRH) * S, fill: B.plocice, stroke: B.linija, "stroke-width": 1 });
        s.el("text", { x: x(debP) + 4, y: (y(GORNJI_DNO) + y(RADNA_VRH)) / 2, "font-size": 10, fill: B.kota }, `pločice ${Math.round(debP * 10)}mm${T > 0 ? " (od poda)" : ""}`);
    }
    if (imaOblogu(plan, opts)) {                                       // bez pločica: obloga 18 mm od radne do gornjih, gornji u ravni sa donjima (uz zid)
        s.el("rect", { x: x(0), y: y(GORNJI_DNO), width: OBLOGA_DEB * S, height: (GORNJI_DNO - RADNA_VRH) * S, fill: s.uzorak(opts.obloga, "#d8d2c8", DEZEN_CM * S), stroke: B.linija, "stroke-width": 1 });
        s.el("text", { x: x(OBLOGA_DEB) + 4, y: (y(GORNJI_DNO) + y(RADNA_VRH)) / 2, "font-size": 10, fill: B.kota }, `obloga ${Math.round(OBLOGA_DEB * 10)}mm ${opts.obloga.s || ""}`);
    }
    if (plan.gornjiRed.length) {
        s.el("rect", { x: x(0), y: y(GORNJI_DNO + STANDARD.gornjiVisina), width: STANDARD.gornjiDubina * S, height: STANDARD.gornjiVisina * S, fill: B.korpus, stroke: B.linija, "stroke-width": 1.5 });
        s.el("rect", { x: x(STANDARD.gornjiDubina), y: y(GORNJI_DNO + STANDARD.gornjiVisina), width: 1.8 * S, height: STANDARD.gornjiVisina * S, fill: fG, stroke: B.linija });
        if (ima(e => e.led)) s.el("rect", { x: x(3), y: y(GORNJI_DNO), width: (STANDARD.gornjiDubina - 6) * S, height: 3, fill: B.led });
        if (STANDARD.boksevi) {                                                     // boks iznad gornjih: deko maska 18 mm, korpus dubine 400–500 mm, klapna napred
            const zb = GORNJI_DNO + STANDARD.gornjiVisina, bd = STANDARD.boksDubina, bv = STANDARD.boksVisina;
            s.el("rect", { x: x(5), y: y(zb + 1.8), width: (bd + 2.1 - 5) * S, height: 1.8 * S, fill: fG, stroke: B.linija, "stroke-width": .8 });
            s.el("rect", { x: x(0), y: y(zb + 1.8 + bv), width: bd * S, height: bv * S, fill: B.korpus, stroke: B.linija, "stroke-width": 1.5 });
            s.el("rect", { x: x(bd), y: y(zb + 1.8 + bv), width: 1.8 * S, height: bv * S, fill: fG, stroke: B.linija });
            s.el("text", { x: x(bd + 1.8) + 6, y: y(zb + 1.8 + bv / 2) + 4, "font-size": 11, fill: B.kota }, `boks ${Math.round(bv * 10)}mm, dubina ${Math.round(bd * 10)}mm (klapna)`);
        }
    }
    const Q = opts.kljucevi || {}, klik = (kl, x0, w, z0, h) => kl && s.el("rect", { x: x(x0), y: y(z0 + h), width: w * S, height: h * S, fill: kl === opts.izabranKl ? "rgba(140,225,140,.30)" : "transparent", style: "cursor:pointer", "data-krug": kl });   // klik na korpus: isto kao u ostalim pogledima
    if (Q.visoki) klik(Q.visoki, 0, DEKO_MASKA_DUB, STANDARD.nogice, Math.max(...plan.elementi.filter(e => e.tip === "PLAKAR").map(e => e.visina)));
    klik(Q.donji, T, STANDARD.donjiDubina + 1.8, STANDARD.nogice, STANDARD.donjiVisina); if (plan.gornjiRed.length) { klik(Q.gornji, 0, STANDARD.gornjiDubina + 1.8, GORNJI_DNO, STANDARD.gornjiVisina); if (STANDARD.boksevi) klik(Q.boks, 0, STANDARD.boksDubina + 1.8, GORNJI_DNO + STANDARD.gornjiVisina + 1.8, STANDARD.boksVisina); }
    const kota = (cm1, cm2, xx, tekst) => {
        s.el("line", { x1: xx, x2: xx, y1: y(cm1), y2: y(cm2), stroke: B.kota, "stroke-width": 1 });
        [cm1, cm2].forEach(c => s.el("line", { x1: xx - 4, x2: xx + 4, y1: y(c), y2: y(c), stroke: B.kota, "stroke-width": 1 }));
        s.el("text", { x: xx + 6, y: (y(cm1) + y(cm2)) / 2 + 4, "font-size": 11, fill: B.kota }, tekst);
    };
    const kx = x(D) + 8;
    kota(0, RADNA_VRH, kx, `${Math.round(RADNA_VRH * 10)}mm radna ploča`);
    if (plan.gornjiRed.length) {
        kota(RADNA_VRH, GORNJI_DNO, kx + 50, `${STANDARD.razmak * 10}mm razmak`);
        kota(GORNJI_DNO, GORNJI_DNO + STANDARD.gornjiVisina, kx, `${STANDARD.gornjiVisina * 10}mm gornji`);
    }
    kota(0, H, kx + 120, `${Math.round(H * 10)}mm plafon`);
    const kotaV = (x1, x2, yy, t) => { s.el("line", { x1: x(x1), x2: x(x2), y1: yy, y2: yy, stroke: B.kota }); s.el("text", { x: (x(x1) + x(x2)) / 2, y: yy - 4, "text-anchor": "middle", "font-size": 10, fill: B.kota }, t); };
    kotaV(um + nP, STANDARD.donjiDubina + nP, y(0) + 14, String(Math.round((STANDARD.donjiDubina - um) * 10)));
    if (STANDARD.hodPush && !um && ima(e => e.hod && !e.rerna)) s.el("text", { x: x(STANDARD.donjiDubina + nP) + 10, y: y(0) + 14, "font-size": 10, fill: B.kota }, `sa push fiokama ${Math.round(dubinaPush(zB) * 10)}`);
    if (um) kotaV(0, um, y(0) + 14, String(Math.round(um * 10)));
    if (plan.gornjiRed.length) kotaV(0, STANDARD.gornjiDubina, y(GORNJI_DNO + STANDARD.gornjiVisina) - 6, String(STANDARD.gornjiDubina * 10));
    return s;
}

// Brojevi kota se ne preklapaju: ako je mesto zauzeto, broj ide na najbliže slobodno (računa se sa stvarnom veličinom slova, i posle uvećanja na telefonu)
export function razmestiKote(svgEl) {
    const zauzeto = [];
    svgEl.querySelectorAll("text[data-kota]").forEach(t => {
        const [x0, y0] = t.getAttribute("data-kota").split(" ").map(Number), vel = Number(t.getAttribute("font-size")) || 12, w = t.textContent.length * vel * 0.56 + vel * 0.15, h = vel * 0.95;
        const mesta = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) mesta.push([i * w / 3, j * h / 2]);
        mesta.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
        const [dx, dy] = mesta.find(([dx, dy]) => !zauzeto.some(z => Math.abs(z.x - x0 - dx) < (z.w + w) / 2 && Math.abs(z.y - y0 - dy) < (z.h + h) / 2)) || [0, 0];
        zauzeto.push({ x: x0 + dx, y: y0 + dy, w, h }); t.setAttribute("x", (x0 + dx).toFixed(1)); t.setAttribute("y", (y0 + dy).toFixed(1));
    });
}

// ======================= 3. PERSPEKTIVA (skica / render) =======================
// Prostor: čeoni zid duž X (Y = 0), levi zid duž Y (X = 0), Z naviše; posmatrač spreda-desno, malo odozgo.
export function crtajPerspektiva(plan, front, gornji, radna, nacin = "skica", opts = {}) {
    if (plan.opcije) postaviMere(plan.opcije); osveziVisine();
    const render = nacin === "render";
    // Položaj zidova u prostoru (gledano sa ulaza): "levo" (front ka +X), "nazad" (čeoni, front ka +Y), "desno" (front ka −X).
    // Podrazumevano: ravna = nazad; L = levo + nazad; П = levo + nazad + desno. Izbor korisnika (npr. čeoni + desni) dolazi u plan.uloge.
    const pod = plan.oblik === "U" ? { A: "levo", B: "nazad", C: "desno" } : plan.oblik === "L" ? { A: "levo", B: "nazad" } : { A: "nazad" };
    const uloge = plan.uloge || pod, uloga = z => uloge[z.kljuc] || pod[z.kljuc];
    const zidA = plan.zidovi.find(z => uloga(z) === "levo") || null, zidC = plan.zidovi.find(z => uloga(z) === "desno") || null, zidN = plan.zidovi.find(z => uloga(z) === "nazad") || null;
    const L = !!zidA, U = !!zidC;                                         // L: postoji levi zid; U: postoji desni zid
    const Bd = zidN ? zidN.duzina : 0;
    const D = STANDARD.donjiDubina, GD = STANDARD.gornjiDubina;
    const kutije = [];
    const TPz = z => z ? plociceIzaZida(z.kljuc) : 0, TFz = z => plociceFrizZida(z.kljuc);                                   // pločice od poda: donji red pomeren od zida za debljinu pločica
    const klE = (e, z, gore) => `${z.kljuc}:${gore ? "g" : "d"}:${(gore ? z.gornjiRed : z.donjiRed).indexOf(e)}`;   // oznaka korpusa kao u modelu (zid:red:indeks)
    const dodaj = (e, z, gore) => {
        const pom = gore ? (e.iznadFrizidera && e.dubina <= 58.5 ? TFz(z) + DEKO_MASKA_DUB - e.dubina : 0)        // korpus iznad frižidera: front u ravni sa maskama
            : (e.vrataPoVisini || e.frizMaska) ? TFz(z)                                                          // ugradni frižider i njegove maske naležu na pločice
            : TPz(z) > 0 && e.tip !== "PLAKAR" && !(e.deko && e.visoki) ? TPz(z) : 0;
        const dub = e.vertFioka ? DEKO_MASKA_DUB : gore ? (e.boks ? e.dubina + (e.odZida || 0) : e.iznadFrizidera || e.bojler ? e.dubina : e.uzVisoki ? DEKO_MASKA_DUB : e.gornjiDeko ? (e.bojlerMaska ? e.dubina : GD + (e.zubDub || 0)) + 2.3 : GD + (e.zubDub || 0)) : e.vitrina ? e.dubina + 2.1 : e.tip === "PLAKAR" ? DEKO_MASKA_DUB : e.deko ? maskaDubina(e) : D;   // visoki: front u ravni sa prednjom ivicom deko maski
        const z0 = e.vertFioka ? e.zOd : gore ? (e.zOd ?? GORNJI_DNO) : e.deko ? 0 : STANDARD.nogice, z1 = e.vertFioka ? e.zOd + e.visina : gore ? (e.zOd ?? GORNJI_DNO) + e.visina : e.tip === "PLAKAR" || (e.deko && e.visoki) ? STANDARD.nogice + e.visina : RADNA_VIS;
        if (L && z === zidA) {
            const y1 = z.duzina - e.x;
            const y0 = y1 - e.sirina;                                   // slepi ugao ide u dubinu do zida (lesonita susednog korpusa)
            kutije.push({ e, x0: pom, x1: dub + pom, y0, y1, z0, z1, frontX: true, gore, kl: klE(e, z, gore), ...kosiVrh(e, z0) });
        } else if (z === zidC) {
            const y0 = e.x, y1 = e.x + e.sirina;
            kutije.push({ e, x0: Bd - dub - pom, x1: Bd - pom, y0, y1, z0, z1, frontXm: true, gore, kl: klE(e, z, gore), ...kosiVrh(e, z0) });
        } else {
            const x1 = e.x + e.sirina;                                  // slepi ugao ide do zida (lesonita susednog korpusa)
            kutije.push({ e, x0: e.x, x1, y0: pom, y1: dub + pom, z0, z1, frontX: false, gore, kl: klE(e, z, gore), ...kosiVrh(e, z0) });
        }
    };
    // kosi vrh kutije (kosina): visina gornje ivice na levom i desnom kraju elementa, gledano spreda
    const kosiVrh = (e, z0, dz = 0) => e.kos ? { kv: [z0 + e.kos.l + dz, z0 + e.kos.d + dz] } : {};
    const uKutiji = (b, i, j) => b.frontX ? 1 - j : b.frontXm ? j : i;              // 0 = levi, 1 = desni kraj elementa
    const gz = (b, i, j) => b.kv ? b.kv[uKutiji(b, i, j)] : b.z1, dz = (b, i, j) => b.kd ? b.kd[uKutiji(b, i, j)] : b.z0;
    const frizideri = [];
    for (const z of plan.zidovi) {
        for (const e of z.donjiRed) {
            if (e.vitrina) { const c = { e: { maskaPloca: true }, z0: 0, z1: 9.5, gore: false }, a = e.dubina - 4, b = a + 1.8, x1 = e.x + e.sirina;   // cokla vitrine ide sa njom (plići red)
                kutije.push(uloga(z) === "levo" ? { ...c, x0: a, x1: b, y0: z.duzina - x1, y1: z.duzina - e.x, frontX: true } : uloga(z) === "desno" ? { ...c, x0: Bd - b, x1: Bd - a, y0: e.x, y1: x1, frontXm: true } : { ...c, x0: e.x, x1, y0: a, y1: b, frontX: false }); }
            if (!e.prazno) dodaj(e, z, false);
            else if (e.praznina) continue;
            else if (e.maska) {
                if (L && z === zidA) { const y1 = z.duzina - e.x; kutije.push({ e: { ...e, maskaPloca: true }, x0: D - 2, x1: D, y0: y1 - e.sirina, y1, z0: STANDARD.nogice, z1: RADNA_VIS, frontX: true, gore: false }); }
                else if (z === zidC) kutije.push({ e: { ...e, maskaPloca: true }, x0: Bd - D, x1: Bd - D + 2, y0: e.x, y1: e.x + e.sirina, z0: STANDARD.nogice, z1: RADNA_VIS, frontXm: true, gore: false });
                else kutije.push({ e: { ...e, maskaPloca: true }, x0: e.x, x1: e.x + e.sirina, y0: D - 2, y1: D, z0: STANDARD.nogice, z1: RADNA_VIS, frontX: false, gore: false });
            } else if (e.frizider || /frižider/i.test(e.naziv)) {
                if (e.frizRam) {                                                    // ram od W908 i deko stranice (spolja), od poda do vrha kuhinje
                    const vrhK = vrhKuhinje(), w = e.sirina;
                    [[0, DEKO_CM, 62.3, vrhK + 1.8, { deko: true }], [DEKO_CM, 2 * DEKO_CM, 60, vrhK, { ramFrizidera: true }],
                     [w - 2 * DEKO_CM, w - DEKO_CM, 60, vrhK, { ramFrizidera: true }], [w - DEKO_CM, w, 62.3, vrhK + 1.8, { deko: true }]].forEach(([a, b2, dub, zv, ee]) => {
                        if (L && z === zidA) { const y1 = z.duzina - e.x; kutije.push({ e: ee, x0: TFz(z), x1: dub + TFz(z), y0: y1 - b2, y1: y1 - a, z0: 0, z1: zv, frontX: true, gore: false }); }
                        else if (z === zidC) kutije.push({ e: ee, x0: Bd - dub - TFz(z), x1: Bd - TFz(z), y0: e.x + a, y1: e.x + b2, z0: 0, z1: zv, frontXm: true, gore: false });
                        else kutije.push({ e: ee, x0: e.x + a, x1: e.x + b2, y0: TFz(z), y1: dub + TFz(z), z0: 0, z1: zv, gore: false });
                    });
                }
                const ram = e.frizRam ? 2 * DEKO_CM : 0;
                const fs = e.frizSirina || e.sirina - 2 - 2 * ram, m = (e.sirina - fs) / 2, fd = e.frizDubina || 65, fv = e.frizVisina || 186;
                if (L && z === zidA) { const y1 = z.duzina - e.x; frizideri.push({ x0: 0, x1: fd, y0: y1 - e.sirina + m, y1: y1 - m, z1: fv, frontX: true }); }
                else if (z === zidC) frizideri.push({ x0: Bd - fd, x1: Bd, y0: e.x + m, y1: e.x + m + fs, z1: fv, frontXm: true });
                else frizideri.push({ x0: e.x + m, x1: e.x + m + fs, y0: 0, y1: fd, z1: fv });
            }
        }
        for (const e of z.donjiRed.filter(x => x.tip === "PLAKAR" && (x.vrataPoVisini || x.kolona || x.vitrina))) {     // ugradni frižider: lajsna između maski, na korpusu; stub: lajsna na vrhu
            const top = STANDARD.nogice + e.visina + 1.8, yf = e.vitrina ? e.dubina + 2.1 : DEKO_MASKA_DUB + (e.vrataPoVisini ? TFz(z) : 0), la = { e: { maskaPloca: true, lajsna: true, donji: true }, z0: top - 1.8, z1: top, gore: true };
            if (uloga(z) === "levo") { const y1 = z.duzina - e.x; kutije.push({ ...la, x0: yf - 10, x1: yf, y0: y1 - e.sirina, y1, frontX: true }); }
            else if (uloga(z) === "desno") kutije.push({ ...la, x0: Bd - yf, x1: Bd - yf + 10, y0: e.x, y1: e.x + e.sirina, frontXm: true });
            else kutije.push({ ...la, x0: e.x, x1: e.x + e.sirina, y0: yf - 10, y1: yf });
        }
        for (const e of z.gornjiRed) {
            dodaj(e, z, true);
            if (e.deko) continue;
            // deko lajsna u ravni fronta; ispod boksa umesto lajsne horizontalna deko maska (od fronta boksa do 50 mm od zida)
            const top = (e.zOd ?? GORNJI_DNO) + e.visina, yf = (e.boks || e.podBoksom ? STANDARD.boksDubina : e.bojler ? e.dubina : GD) + (e.zubDub || 0) + 2, sl = e.podBoksom ? yf - 5 : 10, la = { e: { maskaPloca: true, lajsna: true, ...(e.iznadVrata ? { donji: true } : {}) }, z0: top, z1: top + 1.8, gore: true, ...(e.kos ? { kd: kosiVrh(e, e.zOd ?? GORNJI_DNO).kv, kv: kosiVrh(e, e.zOd ?? GORNJI_DNO, 1.8 * Math.hypot(1, (e.kos.d - e.kos.l) / e.sirina)).kv } : {}) };
            if (uloga(z) === "levo") { const y1 = z.duzina - e.x; kutije.push({ ...la, x0: yf - sl, x1: yf, y0: y1 - e.sirina, y1, frontX: true }); }
            else if (uloga(z) === "desno") kutije.push({ ...la, x0: Bd - yf, x1: Bd - yf + sl, y0: e.x, y1: e.x + e.sirina, frontXm: true });
            else kutije.push({ ...la, x0: e.x, x1: e.x + e.sirina, y0: yf - sl, y1: yf });
            if (e.maskaDole || e.boks && (e.iznadVrata || e.iznadProzora)) { const md = { e: { maskaPloca: true, lajsna: true, donji: true }, z0: e.zOd - 1.8, z1: e.zOd, gore: true }, y1 = z.duzina - e.x;
                kutije.push(uloga(z) === "levo" ? { ...md, x0: 0, x1: yf, y0: y1 - e.sirina, y1, frontX: true } : uloga(z) === "desno" ? { ...md, x0: Bd - yf, x1: Bd, y0: e.x, y1: e.x + e.sirina, frontXm: true } : { ...md, x0: e.x, x1: e.x + e.sirina, y0: 0, y1: yf }); }
        }
    }
    if (L && zidN) {
        kutije.push({ e: { maskaPloca: true }, x0: D, x1: DEKO_MASKA_DUB, y0: D - 2, y1: D, z0: STANDARD.nogice, z1: RADNA_VIS, frontX: false, gore: false });
        kutije.push({ e: { maskaPloca: true }, x0: D - 2, x1: D, y0: D, y1: DEKO_MASKA_DUB, z0: STANDARD.nogice, z1: RADNA_VIS, frontX: true, gore: false });
        if (plan.gornjiRed.length) kutije.push({ e: { maskaPloca: true }, x0: GD - 2, x1: GD, y0: GD - 2, y1: GD, z0: GORNJI_DNO, z1: GORNJI_DNO + STANDARD.gornjiVisina, frontX: true, gore: true });
    }
    if (U && zidN) {                                                     // ugao čeoni / desni zid
        kutije.push({ e: { maskaPloca: true }, x0: Bd - DEKO_MASKA_DUB, x1: Bd - D, y0: D - 2, y1: D, z0: STANDARD.nogice, z1: RADNA_VIS, frontX: false, gore: false });
        kutije.push({ e: { maskaPloca: true }, x0: Bd - D, x1: Bd - D + 2, y0: D, y1: DEKO_MASKA_DUB, z0: STANDARD.nogice, z1: RADNA_VIS, frontXm: true, gore: false });
        if (plan.gornjiRed.length) kutije.push({ e: { maskaPloca: true }, x0: Bd - GD, x1: Bd - GD + 2, y0: GD - 2, y1: GD, z0: GORNJI_DNO, z1: GORNJI_DNO + STANDARD.gornjiVisina, frontXm: true, gore: true });
    }
    const radne = [], doZ = i => { const u = ugloviPlana(plan.zidovi)[i]; return u ? radnaDoZida(plan.opcije, u) : null; };   // radna u uglu: koja ide do zida
    for (const z of plan.zidovi) {
        for (const [od, do_] of komadiRadne(z)) {   // svaki komad za sebe: ploča ne prelazi preko vrata sobe ni visokih (29.12.)
        if (L && z === zidA) radne.push({ x0: TPz(z), x1: 60 + TPz(z), y0: zidN && z.duzina - do_ < 75 ? (doZ(0) === z.kljuc ? TPz(zidN) : 60 + TPz(zidN)) : z.duzina - do_, y1: z.duzina - od, z0: RADNA_VIS, z1: RADNA_VRH, radna: true, zid: z });
        else if (z === zidC) radne.push({ x0: Bd - 60 - TPz(z), x1: Bd - TPz(z), y0: zidN && od < 75 ? (doZ(1) === z.kljuc ? TPz(zidN) : 60 + TPz(zidN)) : od, y1: do_, z0: RADNA_VIS, z1: RADNA_VRH, radna: true, zid: z });
        else radne.push({ x0: L && od < 75 ? TPz(zidA) + (doZ(0) === z.kljuc ? 0 : 60) : od, x1: U && do_ > Bd - 75 ? Bd - TPz(zidC) - (doZ(1) === z.kljuc ? 0 : 60) : do_, y0: TPz(z), y1: 60 + TPz(z), z0: RADNA_VIS, z1: RADNA_VRH, radna: true, zid: z });
        }
    }

    // Projekcija: ravna i L – kosa projekcija (spreda-desno); П – prava perspektiva sa kamerom spreda (vide se oba bočna zida iznutra)
    const sirX = Math.max(...kutije.map(b => b.x1), ...frizideri.map(f => f.x1), 100), sirY = Math.max(...kutije.map(b => b.y1), 60);
    // Kamera: П uvek, ostali oblici kad aplikacija zada opts.kamera { ugao (rad, okretanje oko kuhinje), visina (cm) } – kretanje prstima
    const kk = opts.kamera || null;
    let kam = null;
    if (U || kk) {
        const sirina = U ? Bd : sirX, cx = sirina / 2, cy = sirY / 2;
        const ugao = kk ? Math.max(-1.15, Math.min(1.15, kk.ugao || 0)) : 0, R = sirY / 2 + Math.max(260, sirina * 0.9);
        kam = { x: cx + R * Math.sin(ugao), y: cy + R * Math.cos(ugao), z: kk && kk.visina ? kk.visina : 175, f: 700, ugao,
            fx: -Math.sin(ugao), fy: -Math.cos(ugao), rx: Math.cos(ugao), ry: -Math.sin(ugao) };
    }
    const P = kam ? (X, Y, Z) => { const dx = X - kam.x, dy = Y - kam.y, d = Math.max(40, dx * kam.fx + dy * kam.fy); return [(dx * kam.rx + dy * kam.ry) * kam.f / d, -(Z - kam.z) * kam.f / d]; }
        : (X, Y, Z) => [X - Y * 0.5, -Z + Y * 0.3];
    // koje strane kutije se vide
    const vidi = b => kam ? { gore: kam.z > b.z1, dole: kam.z < b.z0, x1: kam.x > b.x1, x0: kam.x < b.x0 } : { gore: true, dole: false, x1: true, x0: false };
    const vrh = Math.max(...kutije.map(b => b.z1), 200) + (render ? 10 : 40);
    const tacke = [];
    [...kutije, ...radne].forEach(b => [[b.x0, b.y0, b.z0], [b.x1, b.y1, b.z1], [b.x0, b.y1, 0], [b.x1, b.y0, vrh]].forEach(t => tacke.push(P(...t))));
    if (kam) { const sw = U ? Bd : sirX; tacke.push(P(-10, sirY + 30, 0), P(sw + 10, sirY + 30, 0), P(-10, 0, vrh), P(sw + 10, 0, vrh)); }
    else tacke.push(P(-10, sirY + 60, 0), P(sirX + 40, 0, vrh), P(sirX + 40, D + 60, 0), P(-30, 0, vrh));
    const minX = Math.min(...tacke.map(t => t[0])) - 20, maxX = Math.max(...tacke.map(t => t[0])) + 20;
    const minY = Math.min(...tacke.map(t => t[1])) - 20, maxY = Math.max(...tacke.map(t => t[1])) + 20;
    const S = 1.5;
    const s = svg((maxX - minX) * S, (maxY - minY) * S, render ? "#ffffff" : B.papir); if (imaDezen(front)) s.classList.add("ima-dezen");
    const T = (X, Y, Z) => { const [a, b] = P(X, Y, Z); return [((a - minX) * S), ((b - minY) * S)]; };
    const tp = pts => pts.map(p => T(...p).map(v => v.toFixed(1)).join(",")).join(" ");
    const duz3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || 1;
    const poli = (pts, fill, extra = {}) => {
        if (opts.instalacije) return s.el("polygon", { points: tp(pts), fill: "#b9c7da", "fill-opacity": .1, stroke: "#5b6b82", "stroke-width": .8, "stroke-opacity": .55, "stroke-linejoin": "round" });   // providna kuhinja: vide se instalacije iza korpusa
        if (fill && fill.dezen) fill = pts.length < 4 ? fill.rezerva : fill.h ? s.uzorakLice(fill.dezen, T(...pts[0]), T(...pts[3]), T(...pts[1]), duz3(pts[0], pts[3]), duz3(pts[0], pts[1])) : s.uzorakLice(fill.dezen, T(...pts[0]), T(...pts[1]), T(...pts[3]), duz3(pts[0], pts[1]), duz3(pts[0], pts[3]));   // h: dezen vodoravno
        return s.el("polygon", { points: tp(pts), fill, stroke: render ? "rgba(0,0,0,.35)" : B.linija, "stroke-width": render ? .6 : 1.1, "stroke-linejoin": "round", ...extra });
    };
    const senka = (pts, a) => { if (render && a) s.el("polygon", { points: tp(pts), fill: a > 0 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${-a})`, stroke: "none" }); };
    const linija = (a, b, boja = B.linija, w = 1.1) => s.el("line", { x1: T(...a)[0], y1: T(...a)[1], x2: T(...b)[0], y2: T(...b)[1], stroke: boja, "stroke-width": w });
    const DZ = (d, rezerva) => d && d.img ? { dezen: d, rezerva } : rezerva;
    const fD = DZ(front, "#c9b48f"), fG = gornji ? DZ(gornji, "#c9b48f") : fD, fR = DZ(radna, "#8f8a84"), fK = DZ(opts.deko || front, "#c9b48f"), fKG = opts.dekoGornji ? DZ(opts.dekoGornji, "#c9b48f") : fK;   // deko obloge donji / gornji
    if (render) {
        const f = s.el("filter", { id: "mekaSenka", x: "-20%", y: "-20%", width: "140%", height: "140%" }, null, s.defs);
        s.el("feGaussianBlur", { stdDeviation: 9 }, null, f);
    }

    // Zidovi sa pločicama (između radne ploče i gornjih) i pod
    const zidZ = render ? Math.max(GORNJI_DNO + STANDARD.gornjiVisina, ...kutije.map(b => b.z1)) : vrh;
    if (!render) {
        poli([[-2, 0, 0], [(U ? Bd : sirX + 30), 0, 0], [(U ? Bd : sirX + 30), 0, zidZ], [-2, 0, zidZ]], B.zidZad, { stroke: B.tanka, "stroke-width": .8 });
        if (L) poli([[0, 0, 0], [0, 0, zidZ], [0, sirY + (U ? 20 : 50), zidZ], [0, sirY + (U ? 20 : 50), 0]], B.zidLevo, { stroke: B.tanka, "stroke-width": .8 });
        if (U) poli([[Bd, 0, 0], [Bd, 0, zidZ], [Bd, sirY + 20, zidZ], [Bd, sirY + 20, 0]], B.zidLevo, { stroke: B.tanka, "stroke-width": .8 });
    } else {
        // meka senka na podu ispod kuhinje
        const tlo = [...kutije.filter(b => !b.gore), ...frizideri.map(f => ({ ...f, z0: 0 }))];
        tlo.forEach(b => s.el("polygon", { points: tp([[b.x0 - 4, b.y0, 0], [b.x1 + 8, b.y0, 0], [b.x1 + 8, b.y1 + 10, 0], [b.x0 - 4, b.y1 + 10, 0]]), fill: "rgba(0,0,0,.16)", filter: "url(#mekaSenka)" }));
    }
    // pločice iza radne ploče
    const plocice = (pts, korak, duz) => {
        poli(pts, B.plocice, { stroke: "none" });
        return korak;
    };
    // pločice su debljine DP od zida (sa lepkom); samo iza radne ploče – stub i visoki elementi stoje uz goli zid
    const DP = Math.max(0.2, Number(plan.opcije && plan.opcije.plociceDebljina) || 0.2);
    const fO = imaOblogu(plan, opts) ? DZ(opts.obloga, "#d8d2c8") : null, OD = OBLOGA_DEB;   // bez pločica: obloga zida 18 mm (iverica)
    for (const z of plan.zidovi) {
        const vrZ = vrstaPlocica(z.kljuc, plan.opcije); if (vrZ === "nista") continue;
        if (fO && vrZ === "obloga") {
            for (const [a, b] of oblogaZida(z, plan.opcije, plan.zidovi)) {
                if (L && z === zidA) {
                    const ya = z.duzina - b, yb = z.duzina - a;
                    poli([[OD, ya, RADNA_VRH], [OD, yb, RADNA_VRH], [OD, yb, GORNJI_DNO], [OD, ya, GORNJI_DNO]], fO);
                    poli([[0, ya, GORNJI_DNO], [OD, ya, GORNJI_DNO], [OD, yb, GORNJI_DNO], [0, yb, GORNJI_DNO]], B.fuga);
                } else if (z === zidC) {
                    const xz = Bd - OD;
                    poli([[xz, a, RADNA_VRH], [xz, b, RADNA_VRH], [xz, b, GORNJI_DNO], [xz, a, GORNJI_DNO]], fO);
                    poli([[Bd, a, GORNJI_DNO], [xz, a, GORNJI_DNO], [xz, b, GORNJI_DNO], [Bd, b, GORNJI_DNO]], B.fuga);
                } else {
                    poli([[a, OD, RADNA_VRH], [b, OD, RADNA_VRH], [b, OD, GORNJI_DNO], [a, OD, GORNJI_DNO]], fO);
                    poli([[a, 0, GORNJI_DNO], [b, 0, GORNJI_DNO], [b, OD, GORNJI_DNO], [a, OD, GORNJI_DNO]], B.fuga);
                }
            }
            continue;
        }
        const d = z.donjiRed.filter(e => (!e.prazno && e.tip !== "PLAKAR" && !e.visoki) || e.maska);
        if (!d.length) continue;
        const od = Math.min(...d.map(e => e.x)), do_ = Math.max(...d.map(e => e.x + e.sirina));
        if (L && z === zidA) {
            const ya = Math.max(0, z.duzina - do_), yb = z.duzina - od;
            plocice([[DP, ya, RADNA_VRH], [DP, yb, RADNA_VRH], [DP, yb, GORNJI_DNO], [DP, ya, GORNJI_DNO]]);
            if (DP > 0.5) poli([[0, ya, GORNJI_DNO], [DP, ya, GORNJI_DNO], [DP, yb, GORNJI_DNO], [0, yb, GORNJI_DNO]], B.fuga, { stroke: "none" });   // gornja ivica pločica (na nju naležu gornji)
            for (let yy = ya; yy <= yb; yy += 15) linija([DP, yy, RADNA_VRH], [DP, yy, GORNJI_DNO], B.fuga, .6);
            for (let zz = RADNA_VRH; zz <= GORNJI_DNO; zz += 7.5) linija([DP, ya, zz], [DP, yb, zz], B.fuga, .6);
        } else if (z === zidC) {
            const ya = 0, yb = do_, xz = Bd - DP;
            plocice([[xz, ya, RADNA_VRH], [xz, yb, RADNA_VRH], [xz, yb, GORNJI_DNO], [xz, ya, GORNJI_DNO]]);
            if (DP > 0.5) poli([[Bd, ya, GORNJI_DNO], [xz, ya, GORNJI_DNO], [xz, yb, GORNJI_DNO], [Bd, yb, GORNJI_DNO]], B.fuga, { stroke: "none" });
            for (let yy = ya; yy <= yb; yy += 15) linija([xz, yy, RADNA_VRH], [xz, yy, GORNJI_DNO], B.fuga, .6);
            for (let zz = RADNA_VRH; zz <= GORNJI_DNO; zz += 7.5) linija([xz, ya, zz], [xz, yb, zz], B.fuga, .6);
        } else {
            const vr = z.donjiRed.filter(e => e.prepreka === "vrata" && e.x > od && e.x < do_), gr = [L ? 0 : od, ...vr.flatMap(e => [e.x, e.x + e.sirina]), do_];   // pločice ne idu preko vrata sobe
            for (let i = 0; i < gr.length; i += 2) { const xa = gr[i], xb = gr[i + 1];
            plocice([[xa, DP, RADNA_VRH], [xb, DP, RADNA_VRH], [xb, DP, GORNJI_DNO], [xa, DP, GORNJI_DNO]]);
            if (DP > 0.5) poli([[xa, 0, GORNJI_DNO], [xb, 0, GORNJI_DNO], [xb, DP, GORNJI_DNO], [xa, DP, GORNJI_DNO]], B.fuga, { stroke: "none" });
            for (let xx = xa; xx <= xb; xx += 15) linija([xx, DP, RADNA_VRH], [xx, DP, GORNJI_DNO], B.fuga, .6);
            for (let zz = RADNA_VRH; zz <= GORNJI_DNO; zz += 7.5) linija([xa, DP, zz], [xb, DP, zz], B.fuga, .6); }
        }
    }
    // prozor (tačna pozicija i mere iz modela): crta se preko pločica – pločice se ne vide u otvoru prozora; korpusi ga posle prekrivaju
    for (const p of ((plan.opcije || {}).prozori || []).filter(p => p && p.sirina > 0)) {
        const z = plan.zidovi.find(w => w.kljuc === p.zid); if (!z) continue;
        const p0 = Number(p.parapet) || 90, p1 = Math.min(zidZ, p0 + (Number(p.visina) || 140)), e = DP + 0.1;
        const tacka = (u, v) => L && z === zidA ? [e, z.duzina - u, v] : z === zidC ? [Bd - e, u, v] : [u, e, v];
        poli([tacka(p.x, p0), tacka(p.x + p.sirina, p0), tacka(p.x + p.sirina, p1), tacka(p.x, p1)], "#dcecf7", { stroke: "#5b8db3", "stroke-width": 1.5 });
        linija(tacka(p.x + p.sirina / 2, p0), tacka(p.x + p.sirina / 2, p1), "#5b8db3", 1);
        linija(tacka(p.x, p0 - 2), tacka(p.x + p.sirina, p0 - 2), "#5b8db3", 1);          // prozorska daska / ivica parapeta
    }

    // ručice, podela frontova i uređaji na prednjoj strani kutije
    const naFrontu = (b, u, z9) => { const zz = b.kv ? Math.min(z9, b.kv[0] + (b.kv[1] - b.kv[0]) * u) : z9; return b.frontX ? [b.x1 + 0.1, b.y1 - u * (b.y1 - b.y0), zz] : b.frontXm ? [b.x0 - 0.1, b.y0 + u * (b.y1 - b.y0), zz] : [b.x0 + u * (b.x1 - b.x0), b.y1 + 0.1, zz]; };
    const ruc = (b, u, z1, u2, z2) => { if (!ruciceDa(plan) || opts.bezVrata) return;
        s.el("line", { x1: T(...naFrontu(b, u, z1))[0], y1: T(...naFrontu(b, u, z1))[1], x2: T(...naFrontu(b, u2, z2))[0], y2: T(...naFrontu(b, u2, z2))[1],
            stroke: render ? "#2b2d30" : B.linija, "stroke-width": render ? 3 : 2.4, "stroke-linecap": "round" }); };
    // smer otvaranja: isprekidano iz uglova na strani šarki do sredine ivice sa ručicom
    const lomi = (b, l) => { if (opts.bezVrata) return; s.el("polyline", { class: "otvaranje", points: tp(l.map(([u, z]) => naFrontu(b, u, z))), fill: "none", stroke: B.linija, "stroke-width": .9, "stroke-dasharray": "6 4", opacity: .8 }); };
    const otvara = (b, ua, ub, z0, z1, desno) => { const h = desno ? ub : ua, k = desno ? ua : ub; lomi(b, [[h, z0], [k, (z0 + z1) / 2], [h, z1]]); };
    const panel = (b, u1, u2, za, zb, fill, extra = {}) => poli([naFrontu(b, u1, za), naFrontu(b, u2, za), naFrontu(b, u2, zb), naFrontu(b, u1, zb)], fill, extra);
    const detalji = b => {
        if (b.e.vitrina) { const e = b.e, l = (e.sarkeF || "levo") === "levo", u = l ? 1 - 4 / e.sirina : 4 / e.sirina, zp = b.z0 + e.podela; for (const [a, c] of [[b.z0, zp], [zp, b.z1]]) otvara(b, 0, 1, a, c, !l); ruc(b, u, zp - 20, u, zp - 6); ruc(b, u, zp + 6, u, zp + 20); return; }
        if (b.e.otvoren) return;                                                    // otvorena polica: bez vrata i ručica
        const e = b.e, sir = b.frontX || b.frontXm ? (b.y1 - b.y0) : (b.x1 - b.x0), dz = b.z1 - b.z0, rel = cm => cm / sir;
        if (e.maskaPloca) return;
        const fH = e.visina - nisaE(e), nR = e.nadRernom || 0;                                                 // front fioke ispod rerne (niša 595 mm odozgo)
        if (!b.gore) for (const k of kanaliE(e)) panel(b, 0, 1, b.z1 - k.do, b.z1 - k.od, KANAL(k), { "stroke-width": .8 });   // gola: kanal za prste i lajsna
        if (render && e.rerna && e.tip === "DONJI") {                               // rerna ispod ploče
            panel(b, rel(1), 1 - rel(1), b.z0 + fH + 1, b.z1 - nR - 1, B.staklo);
            panel(b, rel(1), 1 - rel(1), b.z1 - nR - 9, b.z1 - nR - 1, B.celik);
            panel(b, rel(6), 1 - rel(6), b.z0 + fH + 6, b.z1 - nR - 14, "#30363a", { stroke: "none" });
            ruc(b, rel(10), b.z1 - nR - 12, 1 - rel(10), b.z1 - nR - 12);
            linija(naFrontu(b, 0, b.z0 + fH), naFrontu(b, 1, b.z0 + fH));
            ruc(b, .3, b.z0 + fH - 5, .7, b.z0 + fH - 5);
            return;
        }
        if (e.rerna && e.tip === "DONJI") {                                         // skica: fioka ispod niše za rernu
            linija(naFrontu(b, 0, b.z0 + fH), naFrontu(b, 1, b.z0 + fH));
            panel(b, rel(2), 1 - rel(2), b.z0 + fH + 2, b.z1 - nR - 2, "none", { "stroke-dasharray": "4 4", stroke: B.tanka });
            ruc(b, .3, b.z0 + fH - 5, .7, b.z0 + fH - 5);
            return;
        }
        if (e.kolona) {                                                             // Stub: granice tri korpusa, fioke dole, niše, dvoja vrata gore
            const [d1, d2, d3] = e.delovi, zN = cm => b.z0 + cm;
            linija(naFrontu(b, 0, zN(d2.z0)), naFrontu(b, 1, zN(d2.z0))); linija(naFrontu(b, 0, zN(d3.z0)), naFrontu(b, 1, zN(d3.z0)));
            const { g, vrh } = graniceFioka({ ...e, ...d1 });
            g.forEach(cm => linija(naFrontu(b, 0, zN(d1.visina - cm)), naFrontu(b, 1, zN(d1.visina - cm))));
            vrh.forEach(cm => { const zz = zN(d1.visina - cm - 4); ruc(b, .3, zz, .7, zz); });
            let zc = d2.z0 + 1.8;
            for (const [ima, vis, mikro] of d2.lista ? d2.lista.map(x => [true, x.visina, x.k !== "rerna"]) : [[d2.rerna, 59.5, false], [d2.mikrotalasna, d2.nisaMikro || 38, true]]) if (ima) {
                const a = zN(zc), c = zN(zc + vis);
                if (render) { panel(b, rel(1), 1 - rel(1), a, c, B.staklo); if (mikro) panel(b, .72, 1 - rel(2), a + 3, c - 3, B.celik); else { panel(b, rel(1), 1 - rel(1), c - 9, c, B.celik); ruc(b, rel(10), c - 12, 1 - rel(10), c - 12); } }
                else panel(b, rel(1), 1 - rel(1), a, c, "none", { "stroke-dasharray": "4 4", stroke: B.tanka });
                zc += vis + 1.8;
            }
            linija(naFrontu(b, .5, zN(d3.z0)), naFrontu(b, .5, b.z1));
            otvara(b, 0, .5, zN(d3.z0), b.z1, false); otvara(b, .5, 1, zN(d3.z0), b.z1, true);
            ruc(b, .5 - rel(6), zN(d3.z0) + 6, .5 - rel(6), zN(d3.z0) + 26); ruc(b, .5 + rel(6), zN(d3.z0) + 6, .5 + rel(6), zN(d3.z0) + 26);
            return;
        }
        if (e.tip === "PLAKAR" && e.rerna) {                                        // visokar: rerna + mikrotalasna
            const zO = STANDARD.nogice + 80, zM = zO + 62;
            if (render) {
                panel(b, rel(1), 1 - rel(1), zO, zO + 59, B.staklo); panel(b, rel(1), 1 - rel(1), zO + 50, zO + 59, B.celik);
                panel(b, rel(1), 1 - rel(1), zM, zM + 38, B.staklo); panel(b, .72, 1 - rel(2), zM + 3, zM + 35, B.celik);
                ruc(b, rel(10), zO + 46, 1 - rel(10), zO + 46);
            } else {
                panel(b, rel(1), 1 - rel(1), zO, zO + 59, "none", { "stroke-dasharray": "4 4", stroke: B.tanka });
                panel(b, rel(1), 1 - rel(1), zM, zM + 38, "none", { "stroke-dasharray": "4 4", stroke: B.tanka });
            }
            linija(naFrontu(b, 0, zO), naFrontu(b, 1, zO)); linija(naFrontu(b, 0, zM + 40), naFrontu(b, 1, zM + 40));
            ruc(b, .5, zO - 18, .5, zO - 4); ruc(b, .5, zM + 44, .5, zM + 58);
            return;
        }
        if (e.drawerCount && !e.frontCount) {                                      // fiokar: stvarne visine frontova
            const { g, vrh } = graniceFioka(e);
            g.forEach(cm => linija(naFrontu(b, 0, b.z1 - cm), naFrontu(b, 1, b.z1 - cm)));
            vrh.forEach(cm => { const zz = b.z1 - cm - 4; ruc(b, .3, zz, .7, zz); });
            return;
        }
        if (e.masina) lomi(b, [[0, b.z0], [.5, b.z1], [1, b.z0]]);
        if (e.rucMas) { if (!opts.bezVrata) { if (e.rucMas === "preko") poli([naFrontu(b, .25, b.z1 - 1.2), naFrontu(b, .75, b.z1 - 1.2), naFrontu(b, .75, b.z1), naFrontu(b, .25, b.z1)], B.linija);
            else poli([naFrontu(b, .25, b.z1 - 8), naFrontu(b, .75, b.z1 - 8), naFrontu(b, .75, b.z1 - 4.5), naFrontu(b, .25, b.z1 - 4.5)], "none"); } return; }   // push: samo mašina ima ručicu
        if (e.masina || e.zica) { ruc(b, .25, b.z1 - 6, .75, b.z1 - 6); return; }                // ručica na sredini fronta
        if (e.vrataPoVisini) {                                                     // ugradni frižider: vrata po visini
            const rl = e.sarkeF === "desno", u = rl ? rel(6) : 1 - rel(6);
            const vfz = vrataFrizidera(e);
            { let zo = b.z0; const vis = vfz || ((e.frontCount || 1) > 1 ? [dz * .42, dz * .58] : [dz]); vis.forEach((hh, i) => { const zk = i === vis.length - 1 ? b.z1 : zo + hh; otvara(b, 0, 1, zo, zk, rl); zo = zk + (vfz ? 0.3 : 0); }); }
            if (vfz) { let c = 0; vfz.slice(0, -1).forEach(hh => { c += hh + 0.3; const zs = b.z0 + c; linija(naFrontu(b, 0, zs), naFrontu(b, 1, zs)); ruc(b, u, zs - 30, u, zs - 6); }); ruc(b, u, b.z0 + c + 6, u, b.z0 + c + 24); }   // po niši
            else if ((e.frontCount || 1) > 1) {
                const zs = b.z0 + dz * .42;
                linija(naFrontu(b, 0, zs), naFrontu(b, 1, zs));
                ruc(b, u, zs + 6, u, zs + 30); ruc(b, u, zs - 30, u, zs - 6);
            } else ruc(b, u, b.z0 + dz * .4, u, b.z0 + dz * .6);
            return;
        }
        if ((e.boks || e.klapna) && b.gore) { lomi(b, [[0, b.z1], [.5, b.z0], [1, b.z1]]); ruc(b, .4, b.z0 + 6, .6, b.z0 + 6); return; }        // boks: klapna nagore, ručica vodoravno dole
        const n = e.aspirator && b.gore ? 1 : Math.max(1, e.frontCount || 1);
        for (let i = 1; i < n; i++) linija(naFrontu(b, i / n, b.z0), naFrontu(b, i / n, b.z1));
        const slepoD = !!e.slepoCm && (e.slepoDesno ?? e.zid === "A"), ks = e.slepoCm ? Math.min(.8, rel(e.ugaoL ? e.ugaoL.krak : e.slepoCm)) : 0, ruckaL = ruckaLevo(e, slepoD);   // jedna vrata: šarke levo; pored slepog ugla do njega (kao spreda i u 3D)
        for (let i = 0; i < n; i++) { const [ua, ub] = n === 1 ? (slepoD ? [0, 1 - ks] : [ks, 1]) : [i / n, (i + 1) / n]; otvara(b, ua, ub, b.z0, b.z1, n === 1 ? ruckaL : i % 2 === 1); }
        const zr1 = b.gore ? b.z0 + 6 : b.z1 - 30, zr2 = b.gore ? b.z0 + 26 : b.z1 - 8;
        for (let i = 0; i < n; i++) {
            const u = n === 1 ? (e.ugaoL ? (ruckaL ? ks + rel(6) : 1 - ks - rel(6)) : ruckaL ? rel(6) : 1 - rel(6)) : (i === 0 ? 1 / n - rel(6) : i / n + rel(6));
            ruc(b, u, zr1, u, zr2);
        }
        if (e.aspirator && b.gore) {                                                // aspirator: prednja maska (vizir) u 4 cm ispod skraćenog korpusa
            const t = b.frontX ? { x0: b.x0, x1: b.x1 + 3, y0: b.y0 + 2, y1: b.y1 - 2 } : b.frontXm ? { x0: b.x0 - 3, x1: b.x1, y0: b.y0 + 2, y1: b.y1 - 2 } : { x0: b.x0 + 2, x1: b.x1 - 2, y0: b.y0, y1: b.y1 + 3 };
            poli([[t.x0, t.y1, b.z0 - 4], [t.x1, t.y1, b.z0 - 4], [t.x1, t.y1, b.z0], [t.x0, t.y1, b.z0]], B.celik);
            poli([[t.x1, t.y0, b.z0 - 4], [t.x1, t.y1, b.z0 - 4], [t.x1, t.y1, b.z0], [t.x1, t.y0, b.z0]], B.celikTamno);
        }
    };

    // uređaji na radnoj ploči (samo render): sudopera i ploča za kuvanje
    const naRadnoj = (e, z) => {
        if (L && z === zidA) { const y1 = z.duzina - e.x; return (u, v) => [v, y1 - u * e.sirina, RADNA_VRH + 0.2]; }   // u: duž zida, v: dubina
        if (z === zidC) return (u, v) => [Bd - v, e.x + u * e.sirina, RADNA_VRH + 0.2];
        return (u, v) => [e.x + u * e.sirina, v, RADNA_VRH + 0.2];
    };
    const elipsa = (f, cu, cv, ru, rv, boja, obod) => {
        const pts = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; pts.push(f(cu + Math.cos(a) * ru, cv + Math.sin(a) * rv)); }
        s.el("polygon", { points: tp(pts), fill: boja, stroke: obod || "none", "stroke-width": .8 });
    };
    const uredjajiNaRadnoj = (samoZid) => {
        if (!render) return;
        for (const z of plan.zidovi.filter(z => !samoZid || z === samoZid)) for (const e of z.donjiRed) {
            if (e.prazno) continue;
            const f = naRadnoj(e, z), ru = 1 / e.sirina;
            if (e.popupX) { const u = (e.popupX.x - e.x) * ru; elipsa(f, u, POPUP_OD_ZIDA, POPUP_R * ru, POPUP_R, "#c8cbce", "#5d6268"); elipsa(f, u, POPUP_OD_ZIDA, 3.4 * ru, 3.4, "#eef0f1", "#8f9397"); }
            if (e.hasSink && e.sudX) {
                const q = e.sudX, u = x => (x - e.x) * ru, k = q.k || (q.w > 62 ? [[1.5, q.w / 2 - 1], [q.w / 2 + 1, q.w - 1.5]] : [[1.5, q.w - 1.5]]), v0 = 5, v1 = v0 + (q.d || 44), tam = q.mat ? "#00000045" : "#9ea2a6", c = u(q.x + (k[0][0] + k[0][1]) / 2);
                if (q.fi) { elipsa(f, u(q.x + q.w / 2), (v0 + v1) / 2, q.w / 2 * ru, q.w / 2, q.boja, "#7d8185"); elipsa(f, c, (v0 + v1) / 2, (k[0][1] - k[0][0]) / 2 * ru, (k[0][1] - k[0][0]) / 2, tam, "#7d8185"); }
                else { if (!q.pod) s.el("polygon", { points: tp([f(u(q.x), v0), f(u(q.x + q.w), v0), f(u(q.x + q.w), v1), f(u(q.x), v1)]), fill: q.boja || "#c8cbce", stroke: "#8f9397", "stroke-width": .8 });
                    k.forEach(([a, b]) => { const pp = tp([f(u(q.x + a), v0 + 7), f(u(q.x + b), v0 + 7), f(u(q.x + b), v1 - 4), f(u(q.x + a), v1 - 4)]); if (q.pod) s.el("polygon", { points: pp, fill: q.boja }); s.el("polygon", { points: pp, fill: tam, stroke: "#7d8185", "stroke-width": .8 }); }); }
                s.el("polyline", { points: tp([[c, 5, 0], [c, 5, 26], [c, 14, 30], [c, 20, 24]].map(([a, v, h]) => { const t = f(a, v); return [t[0], t[1], t[2] + h]; })), fill: "none", stroke: "#6f7377", "stroke-width": 3.2, "stroke-linecap": "round", "stroke-linejoin": "round" });
            } else if (e.hasSink) {
                const vid = e.sirina - (e.slepoCm || 60), wk = e.ugao ? Math.min(e.sirina - 12, vid >= 80 ? 80 : 60) : 0, k0 = !e.ugao ? 0 : e.slepoDesno === false ? 1 - (4 + wk) / e.sirina : 4 / e.sirina, kr = e.ugao ? wk / e.sirina : 1, f = (u, v) => naRadnoj(e, z)(k0 + u * kr, v), ru = 1 / (e.ugao ? wk : e.sirina);   // u slepom uglu korito je na strani vrata (28.12.)
                const p = [f(ru * 8, 8), f(1 - ru * 8, 8), f(1 - ru * 8, 50), f(ru * 8, 50)];
                s.el("polygon", { points: tp(p), fill: "#c8cbce", stroke: "#8f9397", "stroke-width": .8 });
                const korita = (wk || e.sirina) >= 80 ? [[ru * 11, .5 - ru * 2], [.5 + ru * 2, 1 - ru * 11]] : [[ru * 11, 1 - ru * 11]];
                korita.forEach(([a, b2]) => s.el("polygon", { points: tp([f(a, 12), f(b2, 12), f(b2, 46), f(a, 46)]), fill: "#9ea2a6", stroke: "#7d8185", "stroke-width": .8 }));
                const xs = .5, slavina = [[xs, 5, 0], [xs, 5, 26], [xs, 14, 30], [xs, 20, 24]].map(([u, v, h]) => { const q = f(u, v); return [q[0], q[1], q[2] + h]; });
                s.el("polyline", { points: tp(slavina), fill: "none", stroke: "#6f7377", "stroke-width": 3.2, "stroke-linecap": "round", "stroke-linejoin": "round" });
            }
            if (e.ploca || e.plocaX) {
                const mala = plan.opcije && plan.opcije.ploca === "mala", w = mala ? 30 : 58, c = e.plocaX ? (e.plocaX.x + w / 2 - e.x) * ru : e.plocaStrana ? (e.plocaStrana === "levo" ? e.plocaOdIvice + w / 2 : e.sirina - e.plocaOdIvice - w / 2) * ru : .5, a = c - w / 2 * ru, b2 = c + w / 2 * ru;   /* ploča 150 mm od visokog elementa */
                s.el("polygon", { points: tp([f(a, 5), f(b2, 5), f(b2, 52), f(a, 52)]), fill: B.crno, stroke: "#3a3d40", "stroke-width": .8 });
                const ind = !plan.opcije || plan.opcije.plocaTip !== "obicna";
                const pozicije = mala ? [[c, 16], [c, 40]] : [[c - 15 * ru, 16], [c + 14 * ru, 18], [c - 15 * ru, 40], [c + 14 * ru, 39]];
                pozicije.forEach(([u, v], i) => elipsa(f, u, v, (i % 3 === 0 ? 9 : 7) * ru, i % 3 === 0 ? 9 : 7, "none", ind ? "#7a7f84" : "#b5472f"));
            }
        }
    };

    const natpisi3d = [];
    // Redosled: donji/visoki → radna ploča (+ uređaji na njoj) → gornji; dalje pa bliže
    // ugaoni (slepi) korpusi i bočne deko maske se crtaju prvi – korpusi i njihovi frontovi preko njih uvek ostaju vidljivi
    const prvi = b => (b.e && (b.e.ugao || b.e.deko)) ? 1 : 0;
    const red = l => kam
        ? l.sort((a, b) => prvi(b) - prvi(a) || Math.hypot((b.x0 + b.x1) / 2 - kam.x, kam.y - (b.y0 + b.y1) / 2) - Math.hypot((a.x0 + a.x1) / 2 - kam.x, kam.y - (a.y0 + a.y1) / 2))   // dalje pa bliže kameri
        : l.sort((a, b) => prvi(b) - prvi(a) || (a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2 || (a.x0 - b.x0));
    // Vidljive strane kutije: [tačke, vrsta]; prednja strana je "y1" (čeoni zid), "x1" (levi zid) ili "x0" (desni zid kod П)
    const prednja = b => b.frontX ? "x1" : b.frontXm ? "x0" : "y1";
    const lica = b => {
        const { x0, x1, y0, y1, z0, z1 } = b, v = vidi(b), l = [];
        if (v.gore) l.push([[[x0, y0, gz(b, 0, 0)], [x1, y0, gz(b, 1, 0)], [x1, y1, gz(b, 1, 1)], [x0, y1, gz(b, 0, 1)]], "gore"]);
        if (v.dole) l.push([[[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], "dole"]);
        if (v.x0) l.push([[[x0, y0, dz(b, 0, 0)], [x0, y1, dz(b, 0, 1)], [x0, y1, gz(b, 0, 1)], [x0, y0, gz(b, 0, 0)]], "x0"]);
        if (v.x1) l.push([[[x1, y0, dz(b, 1, 0)], [x1, y1, dz(b, 1, 1)], [x1, y1, gz(b, 1, 1)], [x1, y0, gz(b, 1, 0)]], "x1"]);
        l.push([[[x0, y1, dz(b, 0, 1)], [x1, y1, dz(b, 1, 1)], [x1, y1, gz(b, 1, 1)], [x0, y1, gz(b, 0, 1)]], "y1"]);
        return l;
    };
    const senkaLica = { gore: -.05, dole: .2, y1: 0, x1: .16, x0: .16 };
    // svaki deo korpusa na skici zna čiji je: klik i desni klik rade kao u ostalim pogledima (korisnik 28.12.)
    const crtajKutiju = b => { const n0 = s.childNodes.length; crtajKutiju0(b); const kl = b.radna ? b.zid.kljuc + ":r" : b.kl && !/-1$/.test(b.kl) ? b.kl : null; if (kl && opts.naKlik) for (let i = n0; i < s.childNodes.length; i++) s.childNodes[i].setAttribute("data-krug", kl); };
    const poDuzini = (f, b, k) => f && f.dezen ? { ...f, h: k === "gore" || k === "dole" ? b.x1 - b.x0 >= b.y1 - b.y0 : true } : f;   // radna ploča i lajsne: god duž komada, i na bočnim zidovima
    const crtajKutiju0 = b => {
        const { x0, x1, y0, y1, z0, z1 } = b, e = b.e;
        if (b.radna) {
            for (const [pts, k] of lica(b)) { poli(pts, poDuzini(fR, b, k)); senka(pts, k === "gore" ? -.1 : k === "y1" ? .12 : .2); }
            uredjajiNaRadnoj(b.zid);                                                   // sudopera i ploča odmah na svojoj radnoj ploči
            if (NATPISI_NA_FRONTOVIMA && !render && radna && radna.s) natpisi3d.push([...T((x0 + x1) / 2, (y0 + y1) / 2, z1), "radna: " + radna.s]);
            return;
        }
        const dzE = (d0, f0) => { const d = e.dezenLica || d0; return (e.dezenLica || e.pravacLica === "h") && d && d.img ? { dezen: d, rezerva: "#c9b48f", h: e.pravacLica === "h" } : f0; };   // dezen / pravac izabran klikom na element
        const f = b.gore && !e.boksDonji ? dzE(gornji || front, fG) : dzE(front, fD);
        if (e.lajsna) { for (const [pts, k] of lica(b)) poli(pts, poDuzini((b.gore || e.gornjiDeko) && !e.donji ? fKG : fK, b, k)); return; }      // deko lajsna (dezen deko obloga): i gornja strana se vidi
        if (e.ramFrizidera) { for (const [pts] of lica(b)) poli(pts, B.korpus); return; }   // ram samostojećeg frižidera (W908)
        if (e.maskaPloca || e.deko) {                                             // maske: sve vidljive strane u dezenu fronta
            for (const [pts, k] of lica(b)) if ((k !== "gore" && k !== "dole") || e.prozorDno) poli(pts, e.gornjiDeko || (e.deko && b.gore) ? dzE(opts.dekoGornji || opts.deko || front, fKG) : e.deko ? dzE(opts.deko || front, fK) : dzE(front, fD));
            return;
        }
        if (e.masina && e.samostojeca) {                                         // samostojeća mašina: aparat (bela), bez fronta u dezenu
            for (const [pts, k] of lica(b)) { poli(pts, "#e9e6e1"); senka(pts, k === prednja(b) ? 0 : senkaLica[k]); }
            linija(naFrontu(b, 0, b.z1 - 10), naFrontu(b, 1, b.z1 - 10)); ruc(b, .25, b.z1 - 5, .75, b.z1 - 5);
            return;
        }
        const pr = prednja(b);                                                    // cokla se crta posebno (traka po zidu, samo vidljivi deo)
        const bezV = !!opts.bezVrata;                                                // bez frontova: vidi se unutrašnjost (fioke samo kao linije)
        for (const [pts, k] of lica(b)) { poli(pts, k === pr ? (bezV ? B.unutra : f) : e.vitrina ? f : B.korpus); senka(pts, k === pr ? (pr === "y1" ? (bezV ? .12 : 0) : .1) : senkaLica[k]); }
        if ((e.otvoren || (e.staklo && !bezV)) && vidi(b)[pr] !== false) { const sir = b.frontX || b.frontXm ? y1 - y0 : x1 - x0, k = e.otvoren ? 1 : Math.max(1, e.frontCount || 1), o = e.otvoren ? 1.8 : 2;   // otvorena polica: unutrašnjost; staklena vrata: alu ram + staklo
            for (let i = 0; i < k; i++) { if (e.staklo) panel(b, i / k, (i + 1) / k, z0, z1, "#b9bec2"); panel(b, i / k + o / sir, (i + 1) / k - o / sir, z0 + o, z1 - o, e.otvoren ? B.unutra : STAKLO_F, { "stroke-width": .7 }); } }
        if (e.vitrina && vidi(b)[pr] !== false) { const sir = b.frontX || b.frontXm ? y1 - y0 : x1 - x0, zp = z0 + e.podela; if (e.led) panel(b, 1 - 3.4 / sir, 1 - 2.3 / sir, z0 + 2.4, z1 - 2.4, B.led, { "stroke-width": .4 });
            if (!bezV) for (const [za, zb] of [[z0, zp], [zp, z1]]) { panel(b, 0, 1, za, zb, "rgba(211,230,238,.35)", { stroke: "#1e2022", "stroke-width": 3 }); } }
        if (b.gore && e.led) s.el("polygon", { points: tp([[x0 + 2, y1 - 2, z0], [x1 - 2, y1 - 2, z0], [x1 - 2, y1 - 5, z0], [x0 + 2, y1 - 5, z0]]), fill: B.led });
        const vidiSe = bezV || e.otvoren || e.staklo;                                // police se vide: bez vrata, u otvorenoj polici i iza stakla
        if ((vidiSe || !render) && !e.rerna && !e.vrataPoVisini) visinePolica(e).forEach(cm => {                         // skica: police isprekidano; bez vrata: pune
            const [a1, a2] = [T(...naFrontu(b, 0.03, b.z0 + cm)), T(...naFrontu(b, 0.97, b.z0 + cm))];
            s.el("line", { x1: a1[0], y1: a1[1], x2: a2[0], y2: a2[1], stroke: B.linija, "stroke-width": vidiSe ? 2 : .9, "stroke-dasharray": vidiSe ? "none" : "5 4", opacity: vidiSe ? 1 : .7 });
        });
        if (!bezV || (e.drawerCount && !e.frontCount)) detalji(b);
        if (NATPISI_NA_FRONTOVIMA && !render && !e.maskaPloca) {                      // natpis dezena na frontu
            const d = b.gore ? (gornji || front) : front;
            if (d && d.s && (b.frontX || b.frontXm ? y1 - y0 : x1 - x0) > 25) natpisi3d.push([...T(...naFrontu(b, .5, z0 + (z1 - z0) * (b.gore ? .45 : .4))), d.s]);
        }
    };
    // Cokla: jedna traka po zidu, uvučena 5 cm od frontova, samo vidljivi deo – u uglu staje na liniji cokle susednog zida
    const Dc = D - 5, hC = 9.5;
    for (const z of plan.zidovi) {
        const el = z.donjiRed.filter(e => (!e.prazno || e.maska) && !e.deko && !e.vitrina).sort((a, b) => a.x - b.x);
        const seg = [];
        for (const e of el) { const p = seg[seg.length - 1]; if (p && Math.abs(p[1] - e.x) < 0.5) p[1] = e.x + e.sirina; else seg.push([e.x, e.x + e.sirina]); }
        const ul = uloga(z);
        for (let [a, b2] of seg) {
            if (ul === "levo") {                                                   // levi zid: y = dužina − x; do linije cokle čeonog zida
                const ya = zidN && z.duzina - b2 < 75 ? Dc : z.duzina - b2, yb = z.duzina - a;
                if (yb > ya) poli([[Dc, ya, 0], [Dc, yb, 0], [Dc, yb, hC], [Dc, ya, hC]], fD, { stroke: B.linija, "stroke-width": .5 });
            } else if (ul === "desno") {                                           // desni zid: x = čeoni − dubina
                const ya = zidN && a < 75 ? Dc : a, yb = b2;
                if (yb > ya) poli([[Bd - Dc, ya, 0], [Bd - Dc, yb, 0], [Bd - Dc, yb, hC], [Bd - Dc, ya, hC]], fD, { stroke: B.linija, "stroke-width": .5 });
            } else {                                                               // čeoni / ravna
                if (L && a < 75) a = Dc;                       // spaja se sa coklom levog zida
                if (U && b2 > Bd - 75) b2 = Bd - Dc;                              // i desnog
                if (b2 > a) poli([[a, Dc, 0], [b2, Dc, 0], [b2, Dc, hC], [a, Dc, hC]], fD, { stroke: B.linija, "stroke-width": .5 });
            }
        }
    }
    // Samostojeći frižider (uređaj): obris u skici, čelik u renderu
    const crtajFrizider = fr => {
        const { x0, x1, y0, y1, z1 } = fr, zs = z1 * .63, b = { ...fr, z0: render ? 2 : 0 }, pr = prednja(fr);
        if (!render) {
            for (const [pts, k] of lica(b)) poli(pts, k === "gore" ? "#eeece7" : k === pr ? "#f3f1ec" : "#e6e3dd", { "stroke-dasharray": "5 4", stroke: B.tanka });
            const [tx, ty] = T(...naFrontu(b, .5, z1 / 2));
            s.el("text", { x: tx, y: ty, "text-anchor": "middle", "font-size": 12, fill: B.tanka, "font-family": "system-ui, sans-serif" }, "frižider");
            return;
        }
        for (const [pts, k] of lica(b)) poli(pts, k === "gore" ? "#d6d9dc" : k === pr ? B.celik : B.celikTamno);
        linija(naFrontu(b, 0, zs), naFrontu(b, 1, zs), "#7d8185", 1);
        const ur = pr === "x1" ? .08 : .92;
        linija(naFrontu(b, ur, zs + 7), naFrontu(b, ur, zs + 47), "#55595d", 2.5); linija(naFrontu(b, ur, zs - 38), naFrontu(b, ur, zs - 6), "#55595d", 2.5);
    };
    // Redosled crtanja: za svake dve kutije koje se na slici preklapaju, ona bliža posmatraču (po osi po kojoj su razdvojene) crta se kasnije.
    // Tako se nikad ne vidi deo korpusa kroz front ili stranicu koja je ispred njega.
    const svi = [...kutije, ...radne, ...frizideri.map(f => ({ ...f, z0: 0, friz: true }))];
    const KV = kam || { x: 1e7, y: 1e7, z: 1e7 };                   // kosa projekcija: posmatrač daleko desno, napred i gore
    const E = 0.05;
    const ispred = (a, b) => {                                        // 1: a je ispred b; −1: b je ispred a; 0: ne zna se po ovoj osi
        for (const [p, q] of [["x0", "x1"], ["y0", "y1"], ["z0", "z1"]]) {
            const os = p[0], k = KV[os];
            if (a[p] >= b[q] - E) { if (k >= a[p]) return 1; if (k <= b[q]) return -1; }
            if (b[p] >= a[q] - E) { if (k >= b[p]) return -1; if (k <= a[q]) return 1; }
        }
        return 0;
    };
    const okvir = b => { const t = [[b.x0, b.y0, b.z0], [b.x1, b.y1, b.z1], [b.x0, b.y1, b.z0], [b.x1, b.y0, b.z1], [b.x0, b.y0, b.z1], [b.x1, b.y1, b.z0], [b.x0, b.y1, b.z1], [b.x1, b.y0, b.z0]].map(p => T(...p));
        return [Math.min(...t.map(p => p[0])), Math.min(...t.map(p => p[1])), Math.max(...t.map(p => p[0])), Math.max(...t.map(p => p[1]))]; };
    const ok = svi.map(okvir), n = svi.length, iza = svi.map(() => new Set());   // iza[i]: kutije koje moraju pre i
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const A = ok[i], Bq = ok[j];
        if (A[2] <= Bq[0] || Bq[2] <= A[0] || A[3] <= Bq[1] || Bq[3] <= A[1]) continue;   // ne preklapaju se na slici
        const r = ispred(svi[i], svi[j]);
        if (r === 1) iza[i].add(j); else if (r === -1) iza[j].add(i);
    }
    const daljina = b => Math.hypot((b.x0 + b.x1) / 2 - KV.x, (b.y0 + b.y1) / 2 - KV.y, (b.z0 + b.z1) / 2 - KV.z);
    const nacrtan = new Array(n).fill(false);
    for (let k = 0; k < n; k++) {
        let izbor = -1;
        for (let i = 0; i < n; i++) if (!nacrtan[i] && [...iza[i]].every(j => nacrtan[j]) && (izbor < 0 || daljina(svi[i]) > daljina(svi[izbor]))) izbor = i;
        if (izbor < 0) for (let i = 0; i < n; i++) if (!nacrtan[i] && (izbor < 0 || daljina(svi[i]) > daljina(svi[izbor]))) izbor = i;   // krug: najdalja prva
        nacrtan[izbor] = true;
        const b = svi[izbor];
        if (b.friz) { const n0 = s.childNodes.length; crtajFrizider(b); if (b.kl && opts.naKlik) for (let i = n0; i < s.childNodes.length; i++) s.childNodes[i].setAttribute("data-krug", b.kl); } else crtajKutiju(b);
    }
    // Kote (samo skica): ukupne dužine zidova, širine donjih elemenata, visine
    if (!render) {
        const kota = (a, b, tekst, vel = 11) => {
            const [ax, ay] = T(...a), [bx, by] = T(...b);
            s.el("line", { x1: ax, y1: ay, x2: bx, y2: by, stroke: B.kota, "stroke-width": 1 });
            [[ax, ay], [bx, by]].forEach(([x, y]) => s.el("circle", { cx: x, cy: y, r: 1.8, fill: B.kota }));
            const tx = (ax + bx) / 2, ty = (ay + by) / 2 - 5;
            s.el("text", { x: tx, y: ty, "data-kota": `${tx} ${ty}`, "text-anchor": "middle", "font-size": vel, fill: B.kota, "font-family": "system-ui, sans-serif", "paint-order": "stroke", stroke: B.papir, "stroke-width": 3 }, tekst);
        };
        const gornjaZ = vrhKuhinje() + 14;
        for (const z of plan.zidovi) {
            if (z === zidC) {
                kota([Bd, 0, gornjaZ], [Bd, z.duzina, gornjaZ], mm(z.duzina), 17);
                for (const e of [...z.donjiRed].reverse()) if (!e.deko) kota([Bd - D - 16, e.x + (e.ugao ? e.slepoCm || 0 : 0), 0], [Bd - D - 16, e.x + e.sirina, 0], String(Math.round(e.sirina * 10)), 14);
            } else if (L && z === zidA) {
                kota([0, z.duzina, gornjaZ], [0, 0, gornjaZ], mm(z.duzina), 17);
                for (const e of z.donjiRed) { if (e.deko) continue; const y1 = z.duzina - e.x, vid = e.ugao ? e.sirina - (e.slepoCm || 0) : e.sirina;   // ugao: kota samo na vidljivom delu
                    kota([D + 16, y1, 0], [D + 16, y1 - vid, 0], String(Math.round(e.sirina * 10)), 14); }
            } else {
                kota([0, 0, gornjaZ], [z.duzina, 0, gornjaZ], mm(z.duzina), 17);
                for (const e of z.donjiRed) { if (e.deko) continue; const lev = e.ugao && e.slepoDesno === false ? e.slepoCm || 0 : 0, vid = e.ugao && U && !lev ? e.sirina - (e.slepoCm || 0) : e.sirina;
                    kota([e.x + lev, D + 16, 0], [e.x + vid, D + 16, 0], String(Math.round(e.sirina * 10)), 14); }
            }
        }
        const zB = zidN || plan.zidovi[plan.zidovi.length - 1], kx = U ? Bd / 2 : zB.duzina + 14;
        const rv = String(Math.round(RADNA_VRH * 10));
        if (U) kota([kx, D + 4, 0], [kx, D + 4, RADNA_VRH], rv, 14);
        else kota([kx, D, 0], [kx, D, RADNA_VRH], rv, 14);
        if (plan.gornjiRed.length && !U) kota([kx, GD, GORNJI_DNO], [kx, GD, GORNJI_DNO + STANDARD.gornjiVisina], String(STANDARD.gornjiVisina * 10), 14);
        const tall = kutije.filter(b => b.e && b.e.tip === "PLAKAR");
        if (tall.length) { const t = tall[0]; kota([t.frontX ? t.x1 + 4 : t.x1 + 4, t.y1, 0], [t.frontX ? t.x1 + 4 : t.x1 + 4, t.y1, t.z1], String(Math.round(t.z1 * 10)), 14); }
        razmestiKote(s);
        crtajNatpise(s, natpisi3d.map(([x, yy, t]) => [x, yy, t]), 13);
    }
    // 🔌 instalacije preko providne kuhinje: zeleno je u redu, crveno smeta korpusu ili frontu; opts.instalacije = [{ id, zid, x, z, br, naziv, stanje, kl }]
    if (opts.instalacije) {
        const crveni = new Set(opts.instalacije.filter(q => q.stanje === "lose" && q.kl).map(q => q.kl));
        for (const b of kutije) if (b.kl && crveni.has(b.kl)) for (const [pts, k] of lica(b)) s.el("polygon", { points: tp(pts), "data-smeta": b.kl, fill: "#dc2626", "fill-opacity": k === prednja(b) ? .2 : .07, stroke: "#dc2626", "stroke-width": 1.6, "stroke-linejoin": "round" });
        const r0 = Math.max(9, (maxX - minX) * S / 88) * (opts.krupno || 1), stavljeno = [];
        for (const q of opts.instalacije) {
            const z = plan.zidovi.find(w => w.kljuc === q.zid); if (!z) continue;
            const [x, y] = T(...(z === zidA ? [0, z.duzina - q.x, q.z] : z === zidC ? [Bd, q.x, q.z] : [q.x, 0, q.z])); let X = x, Y = y;
            for (let i = 0; i < 8 && stavljeno.some(p => Math.hypot(p[0] - X, p[1] - Y) < r0 * 2.05); i++) { X = x + r0 * 2.1 * (i % 2 ? -1 : 1) * (1 + (i >> 1)); }   // brojevi se ne preklapaju; crtica vodi do tačnog mesta
            stavljeno.push([X, Y]); const boja = q.stanje === "lose" ? "#dc2626" : "#15803d", g = s.el("g", { class: "znak-instalacije", "data-struja": q.id, "data-stanje": q.stanje, style: "cursor:pointer" });
            if (X !== x) s.el("line", { x1: x, y1: y, x2: X, y2: Y, stroke: boja, "stroke-width": 1.5 }, null, g); s.el("circle", { cx: x, cy: y, r: 2.5, fill: boja }, null, g);
            s.el("circle", { cx: X, cy: Y, r: r0, fill: boja, stroke: opts.izabranaInst === q.id ? "#17202E" : "#fff", "stroke-width": opts.izabranaInst === q.id ? 4 : 2 }, null, g);
            s.el("text", { x: X, y: Y + r0 * .38, "text-anchor": "middle", "font-size": r0 * 1.1, "font-weight": 700, fill: "#fff", "font-family": "system-ui, sans-serif" }, q.br ? String(q.br) : "•", g);
            s.el("title", {}, q.naziv, g);
        }
    }
    // obeležavanje korpusa (prelaz preko ploče u listi „Ploče po dezenu i kant“): skriven zeleni okvir svakog korpusa, prikazuje se po data-kl
    for (const b of kutije) if (b.kl && !/-1$/.test(b.kl)) {
        const g = s.el("g", { "data-kl": b.kl, style: b.kl === opts.izabranKl ? "" : "display:none", "pointer-events": "none" });
        const { x0, x1, y0, y1, z0, z1 } = b;
        for (const f of [[[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
            [[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]])
            s.el("polygon", { points: tp(f), fill: "rgba(140,225,140,.30)", stroke: "#3c9a3c", "stroke-width": 2, "stroke-linejoin": "round" }, null, g);
    }
    s.mistT = T; s.mistKutije = kutije;                                      // za isticanje ploče u aplikaciji (lista ploča u Dezenima)
    return s;
}

// ======================= 0. PROSTOR (mere pre predloga) =======================
// Zamišljeni prostor sa merama (procena sa slika ili izmereno). m: { visina, oblik, duzina, duzina2, voda, vodaZid, struja, strujaZid,
// prozorOd, prozorSirina, prozorParapet, prozorZid }; aktivna: ključ mere koja se upravo unosi (obeležena); potvrdjene: Set ključeva.
// nazivi kota na crtežima u merama (npr. „do prozora 900“)
const NAZIV_KOTE = { visina: "visina", duzina: "zid", duzina2: "zid", duzina3: "zid", prozorOd: "do prozora", prozorSirina: "širina prozora", prozorParapet: "do prozora", prozorVisina: "visina prozora",
    prozor2Od: "do prozora 2", prozor2Sirina: "širina", prozor2Parapet: "parapet", prozor2Visina: "prozor 2", prozor3Od: "do prozora 3", prozor3Sirina: "širina", prozor3Parapet: "parapet", prozor3Visina: "prozor 3",
    plocice: "pločice od", plociceVisina: "pločice", voda: "voda", struja: "struja", aspirator: "aspirator", aspiratorVisina: "aspirator", stubOd: "stub", stubSirina: "širina stuba", stub2Od: "stub", stub2Sirina: "širina stuba", ledOd: "LED" };
const sNazivom = (k, t, mesto = 1e9) => (NAZIV_KOTE[k] && (NAZIV_KOTE[k].length + t.length + 1) * 7 < mesto ? NAZIV_KOTE[k] + " " : "") + t;   // naziv samo ako staje uz kotu
const plociceNaZidu = (m, k) => { const q = m.izMerenja && m.izMerenja.plociceZidovi && m.izMerenja.plociceZidovi[k]; return !q || q.vrsta === "plocice"; };   // iz merenja: pločice po zidu
export function crtajProstor(m, aktivna = null, potvrdjene = new Set()) {
    const samoVisine = ["radnaVisina", "gornjiVisina", "boksVisina"].includes(aktivna);                // podešavanje visina: bez ostalih kota, da se linije jasno vide
    if (samoVisine) m = { ...m, voda: null, struja: null, aspirator: null, led: "nema" };
    const S = 1.15, razmak = 60, H = Math.max(200, m.visina || 260);
    const vise = m.oblik === "L" || m.oblik === "U";
    const nz = m.nazivi || [];
    const zidovi = [{ k: "A", naziv: nz[0] || (vise ? "Levi zid" : "Zid"), duzina: m.duzina || 300 }];
    if (vise) zidovi.push({ k: "B", naziv: nz[1] || "Čeoni zid", duzina: m.duzina2 || 240 });
    if (m.oblik === "U") zidovi.push({ k: "C", naziv: nz[2] || "Desni zid", duzina: m.duzina3 || 240 });
    const ukupno = zidovi.reduce((a, z) => a + z.duzina, 0) + razmak * (zidovi.length - 1);
    const s = svg(ukupno * S + (samoVisine ? 420 : 330), H * S + 120);                         // desno: visine elemenata (radna, viseći, boks)
    s.setAttribute("data-s", S);
    const y = cm => 50 + (H - cm) * S;
    const boja = k => k === aktivna ? B.kota : potvrdjene.has(k) ? "#2f7d32" : B.tanka;
    const tekstMere = (k, v) => (potvrdjene.has(k) || k === aktivna ? "" : "≈ ") + mm(v);
    const kotaH = (x1, x2, yy, k, v) => {
        if (samoVisine && !/^duzina/.test(k)) return;
        const c = boja(k), w = k === aktivna ? 2.4 : 1;
        if (k === aktivna) s.el("rect", { x: Math.min(x1, x2) - 4, y: yy - 20, width: Math.abs(x2 - x1) + 8, height: 28, rx: 5, fill: "rgba(210,50,45,.10)" });
        s.el("line", { x1, x2, y1: yy, y2: yy, stroke: c, "stroke-width": w });
        [x1, x2].forEach(x => s.el("line", { x1: x, x2: x, y1: yy - 6, y2: yy + 6, stroke: c, "stroke-width": w }));
        s.el("text", { x: (x1 + x2) / 2, y: yy - 5, "text-anchor": "middle", "font-size": k === aktivna ? 15 : 12, "font-weight": k === aktivna ? 700 : 400, fill: c, "font-family": "system-ui, sans-serif" }, sNazivom(k, tekstMere(k, v), Math.abs(x2 - x1)));
    };
    const kotaV = (xx, cm1, cm2, k, v) => {
        if (samoVisine && k !== "visina") return;
        const c = boja(k), w = k === aktivna ? 2.4 : 1;
        if (k === aktivna) s.el("rect", { x: xx - 22, y: y(cm2) - 4, width: 30, height: (cm2 - cm1) * S + 8, rx: 5, fill: "rgba(210,50,45,.10)" });
        s.el("line", { x1: xx, x2: xx, y1: y(cm1), y2: y(cm2), stroke: c, "stroke-width": w });
        [cm1, cm2].forEach(cc => s.el("line", { x1: xx - 6, x2: xx + 6, y1: y(cc), y2: y(cc), stroke: c, "stroke-width": w }));
        const ty = (y(cm1) + y(cm2)) / 2;
        s.el("text", { x: xx - 6, y: ty, "text-anchor": "middle", "font-size": k === aktivna ? 15 : 12, "font-weight": k === aktivna ? 700 : 400, fill: c, transform: `rotate(-90 ${xx - 6} ${ty})`, "font-family": "system-ui, sans-serif" }, sNazivom(k, tekstMere(k, v), Math.abs(cm2 - cm1) * S));
    };
    let ox = 70;
    zidovi.forEach((z, i) => {
        const X = cm => ox + cm * S;
        s.el("rect", { x: X(0), y: y(H), width: z.duzina * S, height: H * S, fill: B.zidZad, stroke: B.linija, "stroke-width": 1.5 });
        s.el("line", { x1: X(0) - 12, x2: X(z.duzina) + 12, y1: y(0), y2: y(0), stroke: B.linija, "stroke-width": 2.5 });
        s.el("text", { x: X(z.duzina / 2), y: y(0) + 50, "text-anchor": "middle", "font-size": 13, fill: B.linija, "font-weight": 600 }, z.naziv);
        kotaH(X(0), X(z.duzina), y(H) - 18, z.k === "A" ? "duzina" : z.k === "B" ? "duzina2" : "duzina3", z.duzina);
        if (i === 0) kotaV(X(0) - 28, 0, H, "visina", H);
        const naZidu = zk => (vise ? (zk || "A") : "A") === z.k;
        // pločice: od donje ivice (mera) 60 cm naviše, i kota od poda
        if (m.plocice && plociceNaZidu(m, z.k)) {
            const odPoda = m.plociceOdPoda === "da", vrh = m.plocice + (m.plociceVisina || 60), dno = odPoda ? 0 : m.plocice, pv = vrh - dno;
            s.el("rect", { x: X(0), y: y(vrh), width: z.duzina * S, height: pv * S, fill: "#e4ecef", stroke: "#a9b8bf", "stroke-width": .8 });
            for (let c = 0; c < z.duzina; c += 20) s.el("line", { x1: X(c), x2: X(c), y1: y(vrh), y2: y(dno), stroke: "#c3cfd4", "stroke-width": .6 });
            if (z.k === "A") { if (odPoda) kotaV(X(0) + 14, 0, vrh, "plocice", vrh); else { kotaV(X(0) + 14, 0, m.plocice, "plocice", m.plocice); kotaV(X(0) + 34, m.plocice, vrh, "plociceVisina", pv); } }
            for (const sf of ["", "2", "3"]) { const P = q => m["prozor" + sf + q]; if (P("Sirina") > 0 && naZidu(P("Zid"))) {   // prozori ostaju preko pločica (u otvoru nema pločica)
                const p0 = P("Parapet") || 90, p1 = Math.min(H - 25, p0 + (P("Visina") || 140)), o = P("Od") || 0;
                s.el("rect", { x: X(o), y: y(p1), width: P("Sirina") * S, height: (p1 - p0) * S, fill: "#dcecf7", stroke: "#5b8db3", "stroke-width": 1.5 });
                s.el("line", { x1: X(o + P("Sirina") / 2), x2: X(o + P("Sirina") / 2), y1: y(p1), y2: y(p0), stroke: "#5b8db3" });
            } }
        }
        // prozor
        for (const sf of ["", "2", "3"]) { const P = q => m["prozor" + sf + q], K = q => "prozor" + sf + q; if (P("Sirina") > 0 && naZidu(P("Zid"))) {   // prozori (do 3)
            const p0 = P("Parapet") || 90, p1 = Math.min(H - 25, p0 + (P("Visina") || 140)), o = P("Od") || 0, w = P("Sirina");
            s.el("rect", { x: X(o), y: y(p1), width: w * S, height: (p1 - p0) * S, fill: "#dcecf7", stroke: "#5b8db3", "stroke-width": 1.5, "data-el": K("") });
            s.el("line", { x1: X(o + w / 2), x2: X(o + w / 2), y1: y(p1), y2: y(p0), stroke: "#5b8db3" });
            s.el("text", { x: X(o + w / 2), y: y(p1) - 4, "text-anchor": "middle", "font-size": 11, fill: "#5b8db3" }, "prozor" + (sf ? " " + sf : ""));
            kotaH(X(0), X(o), y((p0 + p1) / 2), K("Od"), o);
            kotaH(X(o), X(o + w), y(p0) + 18, K("Sirina"), w);
            kotaV(X(o + w) + 30, 0, p0, K("Parapet"), p0);
            kotaV(X(o + w) + 30, p0, p1, K("Visina"), p1 - p0);
        } }
        // visine: linije radne ploče, visećih i bokseva; gde prelaze u prozor – crveno (dozvoljeno)
        if (["radnaVisina", "gornjiVisina", "boksVisina"].includes(aktivna)) {
            const ve = visineIzMera(m), gv = ve.dno + ve.gornji, imaB = ve.boks > 0 && m["boksZid" + z.k] !== "ne";
            for (const sf of ["", "2", "3"]) { const P = q => m["prozor" + sf + q]; if (!(P("Sirina") > 0 && naZidu(P("Zid")))) continue;
                const p0 = Number(P("Parapet") ?? 90), p1 = p0 + (P("Visina") || 140), o = P("Od") || 0;
                for (const [a, b, sta] of [[0, ve.radna, "donji"], ...(imaB && m.boksIznadProzora !== "ne" && p1 + 3.8 <= H - MONTAZA_GORE - 1.8 - 15 ? [[gv + 1.8, gv + 1.8 + ve.boks, "boks"]] : [])]) { const c = Math.max(a, p0), d = Math.min(b, p1); if (d - c < 0.05) continue;
                    s.el("rect", { x: X(o), y: y(d), width: P("Sirina") * S, height: Math.max(3, (d - c) * S), fill: "rgba(220,30,30,.45)", stroke: "#c01818", "stroke-width": 2 });
                    s.el("text", { x: X(o + P("Sirina") / 2), y: y(d) - 5, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#c01818", "paint-order": "stroke", stroke: "#fff", "stroke-width": 3 }, `${sta} ${mm(d - c)} u prozoru`); } }
            [[ve.radna, "#2f7d32"], ...(m.gornji !== false ? [[ve.dno, "#1f5fa8"], [gv, "#1f5fa8"]] : []), ...(imaB ? [[gv + 1.8, "#b25a00"], [gv + 1.8 + ve.boks, "#b25a00"]] : [])].forEach(([cm, c]) =>
                s.el("line", { x1: X(0) - 8, x2: X(z.duzina) + 8, y1: y(cm), y2: y(cm), stroke: c, "stroke-width": 1.8, "stroke-dasharray": "9 4" }));
        }
        // voda i odvod
        if (m.voda != null && naZidu(m.vodaZid)) {
            s.el("circle", { cx: X(m.voda), cy: y(Number(m.vodaVisina ?? 50)), r: 7, fill: "#2b7bd1", stroke: "#fff", "stroke-width": 2, "data-el": "voda" });
            s.el("text", { x: X(m.voda), y: y(Number(m.vodaVisina ?? 50)) - 12, "text-anchor": "middle", "font-size": 11, fill: "#2b7bd1" }, "voda");
            kotaH(X(0), X(m.voda), y(28), "voda", m.voda);
        }
        // izvod za aspirator (na upisanoj visini od poda, inače pri vrhu zida)
        if (m.aspirator != null && naZidu(m.aspiratorZid)) {
            const za = m.aspiratorVisina > 0 ? Math.min(m.aspiratorVisina, H - 5) : H - 45;
            s.el("circle", { cx: X(m.aspirator), cy: y(za), r: 9, fill: "#6d6f73", stroke: "#fff", "stroke-width": 2, "data-el": "aspirator" });
            s.el("text", { x: X(m.aspirator), y: y(za) - 13, "text-anchor": "middle", "font-size": 11, fill: "#55575b" }, "aspirator");
            kotaH(X(0), X(m.aspirator), y(za - 20), "aspirator", m.aspirator);
            if (m.aspiratorVisina > 0) kotaV(X(m.aspirator) - 36, 0, za, "aspiratorVisina", m.aspiratorVisina);
        }
        // jaka struja (ploča)
        if (m.struja != null && naZidu(m.strujaZid)) {
            s.el("rect", { x: X(m.struja) - 7, y: y(Number(m.strujaVisina ?? 60)) - 7, width: 14, height: 14, rx: 2, fill: "#e8912d", stroke: "#fff", "stroke-width": 2, "data-el": "struja" });
            s.el("text", { x: X(m.struja), y: y(Number(m.strujaVisina ?? 60)) - 12, "text-anchor": "middle", "font-size": 11, fill: "#c06d12" }, "struja");
            kotaH(X(0), X(m.struja), y(75), "struja", m.struja);
        }
        // vrata i radijatori (Prostor, 21.12.): raspored ih zaobilazi – ispred vrata ništa, ispod radijatora prazno (radna ploča ide preko)
        (m.vrata || []).forEach((v, i) => { if (!(v && v.sirina > 0 && naZidu(v.zid))) return;
            const o = v.od || 0, w = v.sirina, vh = Math.min(H, v.visina || 205);
            s.el("rect", { x: X(o), y: y(vh), width: w * S, height: vh * S, fill: "#c9a77a", stroke: "#6b4f2a", "stroke-width": 1.5, "data-el": "vrata:" + i });
            s.el("rect", { x: X(o + 6), y: y(vh - 6), width: (w - 12) * S, height: (vh - 6) * S, fill: "none", stroke: "#8a6a3f", "stroke-width": .8 });
            s.el("circle", { cx: X(o + w - 10), cy: y(100), r: 3, fill: "#6b4f2a" });
            s.el("text", { x: X(o + w / 2), y: y(vh) - 4, "text-anchor": "middle", "font-size": 11, fill: "#6b4f2a" }, "vrata");
            kotaH(X(0), X(o), y(vh / 2), "vrata" + i + "Od", o);
            kotaH(X(o), X(o + w), y(vh) + 18, "vrata" + i + "Sirina", w);
        });
        (m.radijatori || []).forEach((v, i) => { if (!(v && v.sirina > 0 && naZidu(v.zid))) return;
            const o = v.od || 0, w = v.sirina, p0 = Number(v.odPoda ?? 15), p1 = p0 + (v.visina || 60);
            s.el("rect", { x: X(o), y: y(p1), width: w * S, height: (p1 - p0) * S, rx: 3, fill: "#f2f2f0", stroke: "#8a8f96", "stroke-width": 1.5, "data-el": "radijator:" + i });
            for (let c = 5; c < w; c += 6) s.el("line", { x1: X(o + c), x2: X(o + c), y1: y(p1) + 3, y2: y(p0) - 3, stroke: "#b5b9be", "stroke-width": .8 });
            s.el("text", { x: X(o + w / 2), y: y(p1) - 4, "text-anchor": "middle", "font-size": 11, fill: "#5d6167" }, "radijator");
            kotaH(X(0), X(o), y(p0) + 14, "radijator" + i + "Od", o);
        });
        // stubovi (spreda: šrafirani pravougaonik od poda do plafona, kota položaja, širine i dubine)
        ["stub", "stub2"].filter(q => m[q + "Sirina"] > 0 && naZidu(m[q + "Zid"])).forEach(q => {
            const o = m[q + "Od"] || 0, w = m[q + "Sirina"], d = m[q + "Dubina"] || 20;
            s.el("rect", { x: X(o), y: y(H), width: w * S, height: H * S, fill: "#d9d1c4", stroke: B.linija, "stroke-width": 1.2, "data-el": q });
            for (let c = 10; c < H; c += 18) s.el("line", { x1: X(o), x2: X(o + w), y1: y(c), y2: y(c + Math.min(18, w)), stroke: "#a89b88", "stroke-width": .7 });
            s.el("text", { x: X(o + w / 2), y: y(H / 2), "text-anchor": "middle", "font-size": 11, fill: B.linija, transform: `rotate(-90 ${X(o + w / 2)} ${y(H / 2)})` }, `stub ${dim(w)}×${dim(d)}`);
            kotaH(X(0), X(o), y(150), q + "Od", o);
            kotaH(X(o), X(o + w), y(130), q + "Sirina", w);
            if (aktivna === q + "Dubina") s.el("text", { x: X(o + w / 2), y: y(110), "text-anchor": "middle", "font-size": 15, "font-weight": 700, fill: B.kota }, "dubina " + mm(d));
        });
        if (m.zubDubina > 0 && naZidu(m.zubZid || "A")) {                   // zubić: plića strana zida je tamnija (izlazi ka prostoru)
            const o = m.zubOd || 0, Lz = z.duzina, des = m.zubDublja === "desno", a = des ? 0 : o, b = des ? o : Lz;
            if (b > a) s.el("rect", { x: X(a), y: y(H), width: (b - a) * S, height: H * S, fill: "rgba(120,105,80,.22)", stroke: "none", "data-el": "zub" });
            s.el("line", { x1: X(o), x2: X(o), y1: y(H), y2: y(0), stroke: "#d2322d", "stroke-width": 2, "stroke-dasharray": "7 4", "data-el": "zub" });
            s.el("text", { x: X((a + b) / 2), y: y(H * .7), "text-anchor": "middle", "font-size": 11, fill: "#5a4630" }, `zubić: ovde je pliće ${mm(m.zubDubina)}`); kotaH(X(0), X(o), y(170), "zubOd", o);
        }
        // LED dovod iznad pločica
        if (m.led && m.led !== "nema" && m.ledOd != null && naZidu(m.ledZid)) {
            const hh = (m.plocice || 85) + (m.plociceVisina || 60) + 3;
            s.el("rect", { x: X(m.ledOd) - 6, y: y(hh) - 6, width: 12, height: 12, rx: 2, fill: "#d4a017", stroke: "#fff", "stroke-width": 2, "data-el": "led" });
            s.el("text", { x: X(m.ledOd), y: y(hh) - 10, "text-anchor": "middle", "font-size": 11, fill: "#9a7410" }, m.led === "prekidac" ? "LED + prekidač" : "LED");
            kotaH(X(0), X(m.ledOd), y(hh + 14), "ledOd", m.ledOd);
        }
        ox += (z.duzina + razmak) * S;
    });
    // desno od zidova: visine elemenata sa nazivima (radna ploča, razmak, viseći, boks) do plafona
    const ve = visineIzMera(m), xe = ox - razmak * S + 34, kotaE = (cm1, cm2, naziv, k) => { if (m.bezVisina) return;   // garderober: bez visina kuhinje
        const c = k === aktivna ? B.kota : B.tanka, w = k === aktivna ? 2.4 : 1;
        s.el("line", { x1: xe, x2: xe, y1: y(cm1), y2: y(cm2), stroke: c, "stroke-width": w });
        [cm1, cm2].forEach(cc => s.el("line", { x1: xe - 6, x2: xe + 6, y1: y(cc), y2: y(cc), stroke: c, "stroke-width": w }));
        s.el("text", { x: xe + 9, y: (y(cm1) + y(cm2)) / 2 + 4, "font-size": k === aktivna ? 15 : 12, "font-weight": k === aktivna ? 700 : 400, fill: c, "font-family": "system-ui, sans-serif" }, naziv + " " + mm(cm2 - cm1));
    };
    kotaE(0, ve.radna, "radna ploča", "radnaVisina");
    kotaE(ve.radna, ve.dno, "razmak", "plocice");
    if (m.gornji !== false) kotaE(ve.dno, ve.dno + ve.gornji, "viseći", "gornjiVisina");
    if (ve.boks) kotaE(ve.dno + ve.gornji + 1.8, ve.dno + ve.gornji + 1.8 + ve.boks, "boks", "boksVisina");
    s.el("text", { x: xe - 4, y: y(H) - 6, "font-size": 12, fill: B.tanka, "font-family": "system-ui, sans-serif" }, "plafon " + mm(H));
    let ux = 70;
    zidovi.slice(0, -1).forEach(z => { ux += (z.duzina + razmak) * S; s.el("text", { x: ux - razmak / 2 * S, y: y(H / 2), "text-anchor": "middle", "font-size": 11, fill: B.tanka }, "ugao"); });
    return s;
}

// 3D prostor (pre predloga): pod i zidovi u perspektivi, prozor, voda, struja i kote; aktivna mera je crvena, potvrđene zelene.
export function crtajProstor3D(m, aktivna = null, potvrdjene = new Set(), kamera = null) {
    const U = m.oblik === "U", vise = m.oblik === "L" || U, H = Math.max(200, m.visina || 260);
    const ulP = Array.isArray(m.uloge) && m.uloge.length ? m.uloge : U ? ["levo", "nazad", "desno"] : vise ? ["levo", "nazad"] : ["nazad"];
    const duzP = [m.duzina || 300, m.duzina2 || 240, m.duzina3 || 240];
    const W = ulP.includes("nazad") ? duzP[ulP.indexOf("nazad")] : 300;
    const Dl = ulP.includes("levo") ? duzP[ulP.indexOf("levo")] : 0, Dr = ulP.includes("desno") ? duzP[ulP.indexOf("desno")] : 0;
    const dub = Math.max(Dl, Dr, 160);
    const kam = { x: W / 2, y: dub + Math.max(260, W * 0.85), z: H * 0.62, f: 700 };
    if (kamera) { const u = Math.max(-1.15, Math.min(1.15, kamera.ugao || 0)), R = kam.y - dub / 2; Object.assign(kam, { u, x: W / 2 + R * Math.sin(u), y: dub / 2 + R * Math.cos(u), z: kamera.visina || kam.z }); }   // okretanje prostora prstom ili mišem (28.12.)
    const cu = Math.cos(kam.u || 0), su = Math.sin(kam.u || 0);
    const P = (X, Y, Z) => { const dx = X - kam.x, dy = Y - kam.y, d = Math.max(40, -dx * su - dy * cu); return [(dx * cu - dy * su) * kam.f / d, -(Z - kam.z) * kam.f / d]; };
    // zidovi: s = udaljenost od levog kraja zida (gledano iz prostora), h = visina
    // zidovi po ulozi (levo / nazad / desno), redom A, B, C; dužina svakog zida iz mera
    const duzine = [m.duzina || 300, m.duzina2 || 240, m.duzina3 || 240];
    const ul = Array.isArray(m.uloge) && m.uloge.length ? m.uloge : U ? ["levo", "nazad", "desno"] : vise ? ["levo", "nazad"] : ["nazad"];
    const kljucevi = ["A", "B", "C"];
    const zidovi = ul.map((u, i) => {
        const duz = duzine[i], k = kljucevi[i];
        return u === "levo" ? { k, duz, n: [1, 0], t: (s, h) => [0, duz - s, h] } : u === "desno" ? { k, duz, n: [-1, 0], t: (s, h) => [W, s, h] } : { k, duz, n: [0, 1], t: (s, h) => [s, 0, h] };
    });
    const tacke = [];
    zidovi.forEach(z => [[0, 0], [z.duz, 0], [0, H], [z.duz, H]].forEach(([a, b]) => tacke.push(P(...z.t(a, b)))));
    tacke.push(P(0, dub, 0), P(W, dub, 0));
    const minX = Math.min(...tacke.map(p => p[0])) - 50, maxX = Math.max(...tacke.map(p => p[0])) + 50;
    const minY = Math.min(...tacke.map(p => p[1])) - 40, maxY = Math.max(...tacke.map(p => p[1])) + 30;
    const S = 1.2;
    const s = svg((maxX - minX) * S, (maxY - minY) * S);
    const T = (X, Y, Z) => { const [a, b] = P(X, Y, Z); return [(a - minX) * S, (b - minY) * S]; };
    const tp = pts => pts.map(p => T(...p).map(v => v.toFixed(1)).join(",")).join(" ");
    const boja = k => k === aktivna ? B.kota : potvrdjene.has(k) ? "#2f7d32" : B.tanka;
    const tekst = (k, v) => (potvrdjene.has(k) || k === aktivna ? "" : "≈ ") + mm(v);
    const kota = (a, b, k, v, pomak = -6) => {
        const c = boja(k), w = k === aktivna ? 2.6 : 1.1;
        const [ax, ay] = T(...a), [bx, by] = T(...b);
        s.el("line", { x1: ax, y1: ay, x2: bx, y2: by, stroke: c, "stroke-width": w });
        [[ax, ay], [bx, by]].forEach(([x, y]) => s.el("circle", { cx: x, cy: y, r: k === aktivna ? 3.5 : 2, fill: c }));
        s.el("text", { x: (ax + bx) / 2, y: (ay + by) / 2 + pomak, "text-anchor": "middle", "font-size": k === aktivna ? 16 : 12, "font-weight": k === aktivna ? 700 : 400,
            fill: c, "font-family": "system-ui, sans-serif", "paint-order": "stroke", stroke: B.papir, "stroke-width": 4 }, sNazivom(k, tekst(k, v)));
    };
    // pod
    s.el("polygon", { points: tp([[0, 0, 0], [W, 0, 0], [W, dub, 0], [0, dub, 0]]), fill: B.pod, stroke: B.tanka, "stroke-width": .8 });
    // zidovi (bočni pa čeoni)
    const zid = z => { const zv = z.t(0, 0)[1] !== 0 || z.t(z.duz, 0)[1] !== 0; s.el("polygon", { points: tp([z.t(0, 0), z.t(z.duz, 0), z.t(z.duz, H), z.t(0, H)]), fill: zv ? B.zidLevo : B.zidZad, stroke: B.linija, "stroke-width": 1.2, ...(kamera && zv && (kam.x < 0 && z.n[0] > 0 || kam.x > W && z.n[0] < 0) ? { "fill-opacity": .25 } : {}) }); };   // zid između posmatrača i prostora je providan
    zidovi.filter(z => z.t(0, 0)[1] !== 0 || z.t(z.duz, 0)[1] !== 0).forEach(zid);
    zidovi.filter(z => !(z.t(0, 0)[1] !== 0 || z.t(z.duz, 0)[1] !== 0)).forEach(zid);
    const naZidu = zk => zidovi.find(z => z.k === (vise ? (zk || "A") : "A"));
    // prozor
    for (const sf of ["", "2", "3"]) { const P = q => m["prozor" + sf + q], K = q => "prozor" + sf + q; if (P("Sirina") > 0) {   // prozori (do 3)
        const z = naZidu(P("Zid")), o = P("Od") || 0, w = P("Sirina"), p0 = P("Parapet") || 90, p1 = Math.min(H - 25, p0 + (P("Visina") || 140));
        s.el("polygon", { points: tp([z.t(o, p0), z.t(o + w, p0), z.t(o + w, p1), z.t(o, p1)]), fill: "#dcecf7", stroke: "#5b8db3", "stroke-width": 1.5 });
        kota(z.t(0, (p0 + p1) / 2), z.t(o, (p0 + p1) / 2), K("Od"), o);
        kota(z.t(o, p0 - 10), z.t(o + w, p0 - 10), K("Sirina"), w, 16);
        kota(z.t(o + w + 10, 0), z.t(o + w + 10, p0), K("Parapet"), p0);
        kota(z.t(o + w + 10, p0), z.t(o + w + 10, p1), K("Visina"), p1 - p0);
    } }
    const tacka = (z, x, hh, fill, natpis) => {
        const [cx, cy] = T(...z.t(x, hh));
        s.el("circle", { cx, cy, r: 7, fill, stroke: "#fff", "stroke-width": 2 });
        s.el("text", { x: cx, y: cy - 11, "text-anchor": "middle", "font-size": 11, fill, "font-family": "system-ui, sans-serif" }, natpis);
    };
    if (m.plocice) zidovi.filter(z => plociceNaZidu(m, z.k)).forEach((z, i) => {                                       // pločice: traka od donje ivice 60 cm naviše
        const odPoda = m.plociceOdPoda === "da", vrh = m.plocice + (m.plociceVisina || 60), dno = odPoda ? 0 : m.plocice, pv = vrh - dno;
        s.el("polygon", { points: tp([z.t(0, dno), z.t(z.duz, dno), z.t(z.duz, vrh), z.t(0, vrh)]), fill: "#e4ecef", stroke: "#a9b8bf", "stroke-width": .8 });
        if (i === 0) { if (odPoda) kota(z.t(z.duz / 2, 0), z.t(z.duz / 2, vrh), "plocice", vrh); else { kota(z.t(z.duz / 2, 0), z.t(z.duz / 2, m.plocice), "plocice", m.plocice); kota(z.t(z.duz / 2 + 25, m.plocice), z.t(z.duz / 2 + 25, vrh), "plociceVisina", pv); } }
    });
    if (m.plocice) for (const sf of ["", "2", "3"]) { const P = q => m["prozor" + sf + q]; if (P("Sirina") > 0) {   // prozori ostaju preko pločica (u otvoru nema pločica)
        const z = naZidu(P("Zid")), o = P("Od") || 0, w = P("Sirina"), p0 = P("Parapet") || 90, p1 = Math.min(H - 25, p0 + (P("Visina") || 140));
        s.el("polygon", { points: tp([z.t(o, p0), z.t(o + w, p0), z.t(o + w, p1), z.t(o, p1)]), fill: "#dcecf7", stroke: "#5b8db3", "stroke-width": 1.5 });
    } }
    if (m.voda != null) { const z = naZidu(m.vodaZid); tacka(z, m.voda, Number(m.vodaVisina ?? 50), "#2b7bd1", "voda"); kota(z.t(0, 25), z.t(m.voda, 25), "voda", m.voda, 16); }
    if (m.struja != null) { const z = naZidu(m.strujaZid); tacka(z, m.struja, Number(m.strujaVisina ?? 80), "#e8912d", "struja"); kota(z.t(0, 100), z.t(m.struja, 100), "struja", m.struja); }
    if (m.aspirator != null) { const z = naZidu(m.aspiratorZid), za = m.aspiratorVisina > 0 ? Math.min(m.aspiratorVisina, H - 5) : H - 45; tacka(z, m.aspirator, za, "#6d6f73", "aspirator"); kota(z.t(0, za - 20), z.t(m.aspirator, za - 20), "aspirator", m.aspirator, 16); }
    // stubovi: kvadar od poda do plafona, izlazi iz zida za dubinu stuba
    ["stub", "stub2"].filter(q => m[q + "Sirina"] > 0).forEach(q => {
        const z = naZidu(m[q + "Zid"]), o = m[q + "Od"] || 0, w = m[q + "Sirina"], d = m[q + "Dubina"] || 20;
        const tn = (sx, hh, dd) => { const p = z.t(sx, hh); return [p[0] + z.n[0] * dd, p[1] + z.n[1] * dd, p[2]]; };
        s.el("polygon", { points: tp([tn(o, 0, 0), tn(o, 0, d), tn(o, H, d), tn(o, H, 0)]), fill: "#cfc6b8", stroke: B.linija, "stroke-width": 1 });
        s.el("polygon", { points: tp([tn(o + w, 0, 0), tn(o + w, 0, d), tn(o + w, H, d), tn(o + w, H, 0)]), fill: "#cfc6b8", stroke: B.linija, "stroke-width": 1 });
        s.el("polygon", { points: tp([tn(o, 0, d), tn(o + w, 0, d), tn(o + w, H, d), tn(o, H, d)]), fill: "#ddd5c8", stroke: B.linija, "stroke-width": 1.2 });
        kota(tn(0, 140, d), tn(o, 140, d), q + "Od", o);
        kota(tn(o, 120, d), tn(o + w, 120, d), q + "Sirina", w, 16);
        kota(tn(o + w, 100, 0), tn(o + w, 100, d), q + "Dubina", d);
    });
    // vrata i radijatori u 3D
    (m.vrata || []).filter(v => v && v.sirina > 0).forEach(v => { const z = naZidu(v.zid), o = v.od || 0, w = v.sirina, vh = Math.min(H, v.visina || 205);
        s.el("polygon", { points: tp([z.t(o, 0), z.t(o + w, 0), z.t(o + w, vh), z.t(o, vh)]), fill: "#c9a77a", stroke: "#6b4f2a", "stroke-width": 1.5 });
        const [tx, ty] = T(...z.t(o + w / 2, vh + 6)); s.el("text", { x: tx, y: ty, "text-anchor": "middle", "font-size": 11, fill: "#6b4f2a", "font-family": "system-ui, sans-serif" }, "vrata"); });
    (m.radijatori || []).filter(v => v && v.sirina > 0).forEach(v => { const z = naZidu(v.zid), o = v.od || 0, w = v.sirina, p0 = Number(v.odPoda ?? 15), p1 = p0 + (v.visina || 60);
        s.el("polygon", { points: tp([z.t(o, p0), z.t(o + w, p0), z.t(o + w, p1), z.t(o, p1)]), fill: "#f2f2f0", stroke: "#8a8f96", "stroke-width": 1.5 });
        const [tx, ty] = T(...z.t(o + w / 2, p1 + 4)); s.el("text", { x: tx, y: ty, "text-anchor": "middle", "font-size": 11, fill: "#5d6167", "font-family": "system-ui, sans-serif" }, "radijator"); });
    // LED dovod iznad pločica
    if (m.led && m.led !== "nema" && m.ledOd != null) { const z = naZidu(m.ledZid), hh = (m.plocice || 85) + (m.plociceVisina || 60) + 3; tacka(z, m.ledOd, hh, "#d4a017", m.led === "prekidac" ? "LED + prekidač" : "LED"); kota(z.t(0, hh + 8), z.t(m.ledOd, hh + 8), "ledOd", m.ledOd); }
    // dužine zidova (pri vrhu) i visina (u uglu levo)
    zidovi.forEach(z => kota(z.t(0, H - 12), z.t(z.duz, H - 12), z.k === "A" ? "duzina" : z.k === "B" ? "duzina2" : "duzina3", z.duz, 18));
    const zv = zidovi[0];
    kota(zv.t(vise ? 0 : 0, 0), zv.t(0, H), "visina", H);
    return s;
}
