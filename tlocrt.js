import { zumSlike } from "./merac-crtez.js";
// Izgled korpusa gledano odozgo (korisnik 27.12. uveče): bočne stranice, leđa, rasponke, front i ono što je u korpusu – bez radne ploče.
// Isti crtež koriste „Složi odozgo“ za kuhinju (slaganje.js) i za ostale vrste izrade (odozgo.js).
const D = 1.8, NS = "http://www.w3.org/2000/svg", r1 = v => Math.round(v * 10) / 10;
/**
 * u – grupa u koju se crta; T(x, d) – tačka u crtežu (x duž zida, d od zida)
 * o: { a, b – levo i desno; d1 – prednja ivica fronta; dubina – samo korpus; pozadi – najmanje od zida; vrsta, vrata, fioke, otvoren, vrh (zatvoren odozgo),
 *      slepo: { od, do } – slepi front, otvor: [od, do] – gde su vrata, klizna, sipka, bezBoka: "L" | "D" }
 */
export function korpusOdozgo(u, T, o) {
    const e = (t, a) => { const x = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) if (v != null) x.setAttribute(k, v); u.append(x); return x; };
    const q = (x0, x1, d0, d1, c) => x1 - x0 > 0.05 && d1 - d0 > 0.05 && e("polygon", { points: [T(x0, d0), T(x1, d0), T(x1, d1), T(x0, d1)].map(p => p.map(r1).join(",")).join(" "), class: c });
    const l = (x0, d0, x1, d1, c = "sl-crta") => { const p = T(x0, d0), s = T(x1, d1); e("line", { x1: r1(p[0]), y1: r1(p[1]), x2: r1(s[0]), y2: r1(s[1]), class: c }); };
    const k = (x, d, r, c = "sl-crta") => { const p = T(x, d); e("circle", { cx: r1(p[0]), cy: r1(p[1]), r: r1(r), class: c }); };
    const { a, b, d1, vrsta } = o, W = b - a, front = !o.otvoren, y1 = front ? d1 - (o.klizna ? 5 : 2.1) : d1, y0 = Math.max(o.pozadi || 0.5, o.dubina > 0 ? y1 - o.dubina : 0), dub = y1 - y0, u0 = a + D, u1 = b - D;
    if (vrsta === "ploca") { q(a, b, y0, d1, "sl-dno"); return; }
    if (vrsta === "uredjaj") {                                                     // samostojeći frižider, šporet, mašina: uređaj, ne korpus
        q(a, b, y0, d1, "sl-dno"); q(a + 0.8, b - 0.8, y0, d1 - 6, "sl-uredjaj"); q(a + 0.8, b - 0.8, d1 - 5, d1, "sl-front");
        if (o.ringle) for (const x of [0.28, 0.72]) for (const y of [0.2, 0.7]) k(a + W * x, y0 + dub * y, Math.min(9, W * 0.15));
        return; }
    q(a, b, y0, y1, "sl-dno");                                                     // dno korpusa (vidi se jer nema radne ploče)
    if (o.vrh) q(u0, u1, y0, y1, "sl-vrhk"); else if (dub > 30 && vrsta !== "ladica") {   // rasponke napred i pozadi, 100 mm
        q(u0, u1, y1 - (vrsta === "sudopera" ? D : 10), y1, "sl-daska"); if (vrsta !== "sudopera" && !o.uredjajUgradni) q(u0, u1, y0, y0 + 10, "sl-daska"); }
    if (o.bezBoka !== "L") q(a, a + D, y0, y1, "sl-bok"); if (o.bezBoka !== "D") q(b - D, b, y0, y1, "sl-bok");
    l(a, y0, b, y0, "sl-ledja");
    if (vrsta === "sudopera") { q(a + W * 0.16, b - W * 0.16, y0 + dub * 0.22, y0 + dub * 0.84, "sl-uredjaj"); k(a + W / 2, y0 + dub * 0.53, 2.5); k(a + W / 2, y0 + dub * 0.1, 2); l(a + W / 2, y0 + dub * 0.1, a + W / 2, y0 + dub * 0.3); }
    if (o.uredjajUgradni) q(u0 + 0.8, u1 - 0.8, y0 + 5, y1, "sl-uredjaj");           // ugradna rerna, mašina ili frižider u korpusu
    if (vrsta === "fioke") { for (const x of [u0 + 1.3, u1 - 1.3]) l(x, y0 + 4, x, y1); l(u0 + 1.3, y0 + 4, u1 - 1.3, y0 + 4); }
    if (vrsta === "zica") { for (let x = u0 + 2; x < u1 - 1; x += 3) l(x, y0 + 5, x, y1 - 1); for (const d of [0.12, 0.4, 0.68, 0.95]) l(u0 + 1, y0 + dub * d, u1 - 1, y0 + dub * d); }
    if (vrsta === "aspirator") k(a + W / 2, y0 + dub * 0.5, Math.min(7, dub * 0.3));
    if (o.sipka) { const y = y0 + dub / 2; l(u0, y, u1, y, "sl-sipka"); for (let x = u0 + 5; x < u1 - 3; x += 7) l(x, y - dub * 0.3, x, y + dub * 0.3); }
    if (o.polica && !o.vrh) l(u0, y1 - 1, u1, y1 - 1);
    if (!front) return;
    if (o.slepo) q(o.slepo[0], o.slepo[1], d1 - D, d1, "sl-slepi");
    const [f0, f1] = o.otvor || [a, b], n = Math.max(1, o.vrata || 1), w = (f1 - f0) / n;
    if (o.klizna) { const s = (b - a) / 2; q(a, a + s + 1, d1 - 4.6, d1 - 2.8, "sl-front"); q(a + s - 1, b, d1 - D, d1, "sl-front"); return; }
    for (let i = 0; i < n; i++) q(f0 + i * w + 0.25, f0 + (i + 1) * w - 0.25, d1 - D, d1, "sl-front");
}
// dok se korpus vuče, na zidu se vidi gde će stati (korisnik 28.12.): isprekidan okvir na praznom mestu, a deblja crta između dva korpusa kad se ubacuje među njih
export function pokaziMesto(svg, t = null, l = [], [od, do_] = [0, 0], c = 0, w = 60, d = 60) {
    svg.querySelectorAll(".sl-meta").forEach(e => e.remove()); if (!t) return;
    const red = [...l].sort((a, b) => a.x - b.x), sred = e => e.x + e.sirina / 2, pre = red.filter(e => sred(e) <= c).pop(), posle = red.find(e => sred(e) > c), a = pre ? pre.x + pre.sirina : od, b = posle ? posle.x : do_, staje = b - a >= w - 0.1;
    let x = Math.max(a, Math.min(b - w, c - w / 2)); if (x - a < 15) x = a; else if (b - x - w < 15) x = b - w;
    const [p, q] = staje ? [x, x + w] : [(a + b) / 2 - 2.5, (a + b) / 2 + 2.5], v = staje ? 0 : 6, e = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    e.setAttribute("class", "sl-meta" + (staje ? "" : " izmedju")); e.setAttribute("points", [t(p, -v), t(q, -v), t(q, d + v), t(p, d + v)].map(k => k.map(n => n.toFixed(1)).join(",")).join(" ")); (svg.okret || svg).append(e);
}

// ⟲ ⟳ okretanje i zum nacrta u „Složi odozgo“ (korisnik 29.12.): dugmad su u samom prozoru sa nacrtom, okret po 90° sa obe strane, zum točkićem, dugmadima ili sa dva prsta. Pogled ostaje i posle svake izmene.
const POGLED_ODOZGO = new Map();
function okreniNacrt(svg, a) {   // svg.okret: grupa u kojoj je ceo crtež; natpisi ostaju čitljivi
    if (!a) return; const NS = "http://www.w3.org/2000/svg", g = document.createElementNS(NS, "g"); g.append(...svg.childNodes); svg.append(g); g.setAttribute("transform", `rotate(${a})`); svg.okret = g;
    for (const t of g.querySelectorAll("text")) { const tr = /rotate\(\s*(-?[\d.]+)/.exec(t.getAttribute("transform") || ""), sv = tr ? Number(tr[1]) : 0; let u = (((sv + a) % 360) + 360) % 360; if (u <= 90.1 || u >= 269.9) continue;
        const v = Number(t.getAttribute("font-size")) || 9, x = Number(t.getAttribute("x")), y = Number(t.getAttribute("y")); t.setAttribute("transform", `${t.getAttribute("transform") || ""} rotate(180 ${x} ${(y - v * 0.35).toFixed(1)})`.trim()); }
    const [x, y, w, h] = svg.getAttribute("viewBox").split(/[ ,]+/).map(Number), c = Math.round(Math.cos(a * Math.PI / 180)), s = Math.round(Math.sin(a * Math.PI / 180)), l = [[x, y], [x + w, y + h]].map(([p, q]) => [p * c - q * s, p * s + q * c]);
    svg.setAttribute("viewBox", [Math.min(l[0][0], l[1][0]), Math.min(l[0][1], l[1][1]), Math.abs(l[0][0] - l[1][0]), Math.abs(l[0][1] - l[1][1])].join(" "));
}
/** okvir oko nacrta; crtaj() pravi nov crtež. Vraća nacrtaj() → svg u okviru, sa okretom i zumom. Poziva se pre ostalih osluškivača na okviru. */
export function pogledOdozgo(okvir, id, crtaj) {
    const P = POGLED_ODOZGO.get(id) || POGLED_ODOZGO.set(id, { a: 0, zum: {} }).get(id), zum = zumSlike(okvir, { vuci: true, pamti: P.zum, nemoj: "[data-sl], [data-el], [data-sank]" });
    const dugme = (znak, ime, za, klasa) => { const b = document.createElement("button"); b.type = "button"; b.className = "okret-dugme " + klasa; b.title = ime; b.setAttribute("aria-label", ime); b.innerHTML = `${znak}<small>90°</small>`; for (const v of ["pointerdown", "pointerup", "contextmenu"]) b.addEventListener(v, e => e.stopPropagation()); b.addEventListener("click", e => { e.stopPropagation(); P.a = (P.a + za + 360) % 360; zum.vrati(); P.naOkret(); }); return b; };
    const levo = dugme("⟲", "Okreni nacrt ulevo za 90°", -90, "levo"), desno = dugme("⟳", "Okreni nacrt udesno za 90°", 90, "desno");
    // kuhinja je uvek najveća moguća (korisnik 30.12.): crtež se seče na ono što je nacrtano, a dugmad za okret stoje tamo gde ima mesta (gore, ili sa strane)
    const uklopi = () => { const svg = okvir.querySelector("svg"), r = svg && svg.getBoundingClientRect(); if (!r || r.width < 20 || r.height < 20) return; const b = svg.getBBox(); if (!(b.width > 1 && b.height > 1)) return;
        const m = Math.max(b.width, b.height) * 0.008 + 1, UZ = 58; let w = b.width + 2 * m, v = b.height + 2 * m; const k = Math.min(r.width / w, r.height / v), gore = okvir.clientHeight - v * k >= 2 * UZ + 12 || matchMedia("(max-width: 899px)").matches;
        if (!gore) w = Math.max(w, (b.width + 2 * m) * r.width / Math.max(40, r.width - 2 * UZ));   // sa strane: mesto za dugmad
        okvir.classList.toggle("okret-gore", gore); svg.dataset.vb = [b.x + b.width / 2 - w / 2, b.y + b.height / 2 - v / 2, w, v].map(q => q.toFixed(2)).join(" "); zum.osvezi(); };
    if (typeof ResizeObserver !== "undefined") { let sir = 0, vis = 0; new ResizeObserver(() => { const w = okvir.clientWidth, v = okvir.clientHeight; if (Math.abs(w - sir) < 2 && Math.abs(v - vis) < 2) return; sir = w; vis = v; uklopi(); }).observe(okvir); }
    const nacrtaj = () => { const svg = crtaj(); okreniNacrt(svg, P.a); okvir.replaceChildren(svg, levo, desno); zum.osvezi(); uklopi(); return svg; };
    return { nacrtaj, naOkret: f => { P.naOkret = f; } };
}
