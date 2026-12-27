// Nacrti stranica sa usecima za gola lajsnu: crtež za CNC (PDF) i DXF (mm, 1:1). Stranica leži: levo zadnja ivica, desno prednja, dole donja.
import { obrisIzreza } from "./usek.js";
const NS = "http://www.w3.org/2000/svg", mm = cm => Math.round(cm * 100) / 10, tx = v => String(v).replace(".", ",");
// iste stranice jednom sa brojem komada; leva i desna su isti komad (okrene se)
export function stranicePoObliku(model) {
    const m = new Map();
    for (const el of model.elementi || []) for (const d of el.delovi || []) {
        if (!(d.useci || []).length || !d.box) continue;
        const b = d.box, S = mm(b[3] - b[2]), V = mm(b[5] - b[4]), useci = d.useci.map(u => ({ z0: mm(u.z0 - b[4]), z1: mm(u.z1 - b[4]), dub: mm(u.dub), fioka: u.fioka })).sort((a, c) => a.z0 - c.z0);
        const mt = (model.materijali || {})[d.mat] || {}, k = d.kant || {}, kljuc = JSON.stringify([S, V, useci.map(u => [u.z0, u.z1, u.dub]), d.mat, k]);
        const q = m.get(kljuc) || { S, V, useci, dezen: mt.sifra ? `${mt.sifra} ${mt.naziv || ""}`.trim() : d.mat, kant: k, kom: 0, el: new Map() };
        q.kom++; q.el.set(el.naziv, (q.el.get(el.naziv) || 0) + 1); m.set(kljuc, q);
    }
    return [...m.values()].map((q, i) => ({ ...q, oznaka: "S" + (i + 1) }));
}
// projekat iz SketchUp-a: stranice sa usecima i gerovani frontovi iz skice (p3 u cm, z = visina); kosina(naziv, element, mere) → "gore" | "dole" | null
export function modelIzSkice(p3, g3, kosina, kant = () => ({})) {
    const el = new Map(), r1 = v => Math.round(v * 100) / 100;
    for (const x of p3 || []) {
        const naziv = String(x.k).split("|").slice(0, -3).join("|").replace(/¦.*$/, ""), element = String((g3 || {})[x.g] || ""), t = (x.p || []).flat(); if (!t.length) continue;
        const d = { naziv, mat: x.mat || "", kant: kant(x) || {} }, zz = t.map(q => q[2]), z0 = Math.min(...zz), z1 = Math.max(...zz), osa = Math.max(...t.map(q => q[0])) - Math.min(...t.map(q => q[0])) >= Math.max(...t.map(q => q[1])) - Math.min(...t.map(q => q[1])) ? 0 : 1, hh = t.map(q => q[osa]), h0 = Math.min(...hh), h1 = Math.max(...hh);
        if (/stranica|^bočna(?! deko)/i.test(naziv) && !/fiok/i.test(naziv) && x.p[0].length > 4) {
            const un = x.p[0].filter(q => q[osa] > h0 + 0.3 && q[osa] < h1 - 0.3).sort((a, b) => a[2] - b[2]); if (!un.length || un.length % 2) continue;
            const desno = h1 - un[0][osa] < un[0][osa] - h0, dub = q => (desno ? h1 - q[osa] : q[osa] - h0); if (un.some(q => Math.abs(dub(q) - dub(un[0])) > 0.05)) continue;
            d.box = [0, 1.8, 0, h1 - h0, z0, z1].map(r1); d.useci = []; for (let i = 0; i < un.length; i += 2) d.useci.push({ z0: r1(un[i][2]), z1: r1(un[i + 1][2]), dub: r1(dub(un[0])) });
        } else { const k = kosina(naziv, element, x.m || [], x.g); if (!k) continue; d.box = [0, h1 - h0, 0, 1.8, z0, z1].map(r1); d.kosina = k; d.kosinaMera = 1.3; }
        const e = el.get(x.g) || { naziv: element.replace(/^mist\s*[–-]?\s*/i, "") || "element", delovi: [] }; e.delovi.push(d); el.set(x.g, e);
    }
    return { materijali: {}, elementi: [...el.values()] };
}
// obris u mm, x od zadnje ivice ka prednjoj, y od donje ivice
export function obrisStranice(q) {
    if (q.obris) return q.obris;
    const t = [[0, 0], [q.S, 0]];
    for (const u of q.useci) { t.push([q.S, u.z0], [q.S - u.dub, u.z0], [q.S - u.dub, u.z1]); if (u.z1 < q.V - 0.05) t.push([q.S, u.z1]); }
    if (q.useci[q.useci.length - 1].z1 < q.V - 0.05) t.push([q.S, q.V]);
    t.push([0, q.V]); return t;
}
export function crtezStranice(q) {
    const s = document.createElementNS(NS, "svg"), L = 150, G = 70, W = q.S + L + 230 + q.useci.length * 80, H = q.V + G + 110; s.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const el = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (txt != null) e.textContent = txt; s.append(e); }, X = x => L + x, Y = y => G + q.V - y, C = "#000";
    const T = (x, y, t, a = {}) => el("text", { x, y, "font-size": 25, "font-family": "Arial,sans-serif", fill: C, "text-anchor": "middle", ...a }, t), li = (x1, y1, x2, y2, a = {}) => el("line", { x1, y1, x2, y2, stroke: C, "stroke-width": 1.2, ...a });
    const kotaV = (x, a, b, t, st = "start") => { li(x, Y(a), x, Y(b)); li(x - 7, Y(a), x + 7, Y(a)); li(x - 7, Y(b), x + 7, Y(b)); if (st === "rot") T(x - 10, (Y(a) + Y(b)) / 2, t, { transform: `rotate(-90 ${x - 10} ${(Y(a) + Y(b)) / 2})` }); else T(x + 10, (Y(a) + Y(b)) / 2 + 7, t, { "text-anchor": "start" }); };
    el("rect", { x: 0, y: 0, width: W, height: H, fill: "#fff" });
    el("polygon", { points: obrisStranice(q).map(([x, y]) => `${X(x)},${Y(y)}`).join(" "), fill: "#fff", stroke: C, "stroke-width": 3 });
    T(X(q.S / 2), Y(q.V) - 34, "gore"); T(X(q.S / 2), Y(0) + 28, "dole");
    T(X(26), Y(q.V / 2), "zadnja ivica", { transform: `rotate(-90 ${X(26)} ${Y(q.V / 2)})` }); T(X(q.S - 175), Y(q.V / 2), "PREDNJA IVICA", { transform: `rotate(-90 ${X(q.S - 175)} ${Y(q.V / 2)})`, "font-weight": 700 });
    li(X(0), Y(0) + 55, X(q.S), Y(0) + 55); li(X(0), Y(0) + 47, X(0), Y(0) + 63); li(X(q.S), Y(0) + 47, X(q.S), Y(0) + 63); T(X(q.S / 2), Y(0) + 82, tx(q.S));
    kotaV(X(0) - 45, 0, q.V, tx(q.V), "rot");
    let od = 0; q.useci.forEach((u, i) => { if (u.z0 - od > 0.05) kotaV(X(q.S) + 40, od, u.z0, tx(Math.round((u.z0 - od) * 10) / 10)); kotaV(X(q.S) + 40, u.z0, u.z1, `${tx(Math.round((u.z1 - u.z0) * 10) / 10)} usek`); od = u.z1;
        const y = Y(u.z0) + 26; li(X(q.S - u.dub), y, X(q.S), y); li(X(q.S - u.dub), Y(u.z0), X(q.S - u.dub), y + 7, { "stroke-width": .7 }); T(X(q.S - u.dub) - 8, y + 7, "dub. " + tx(u.dub), { "text-anchor": "end" });
        kotaV(X(q.S) + 190 + i * 80, 0, u.z0, tx(u.z0)); });
    if (q.V - od > 0.05) kotaV(X(q.S) + 40, od, q.V, tx(Math.round((q.V - od) * 10) / 10));
    return s;
}
// gerovani frontovi za radionicu: [{ naziv, W, H (mm), gde, dezen, kom }]
export function gerovaniFrontovi(model) {
    const m = new Map();
    for (const el of model.elementi || []) for (const d of el.delovi || []) { if (!d.kosinaMera) continue; const b = d.box, mt = (model.materijali || {})[d.mat] || {}, x = { naziv: `${d.naziv} – ${el.naziv}`, W: mm(b[1] - b[0]), H: mm(b[5] - b[4]), gde: d.kosina === "gore" ? "gornja ivica" : "donja ivica", dezen: mt.sifra ? `${mt.sifra} ${mt.naziv || ""}`.trim() : d.mat }, k = JSON.stringify(x), q = m.get(k) || { ...x, kom: 0 }; q.kom++; m.set(k, q); }
    return [...m.values()];
}
// presek gerovane ivice (gore): 18 mm debljina, 5 mm ravno, 13 mm kosina, kosi deo 18,4 mm; levo lice fronta
export function crtezGera() {
    const s = document.createElementNS(NS, "svg"), K = 14; s.setAttribute("viewBox", "0 0 900 520");
    const el = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (txt != null) e.textContent = txt; s.append(e); }, C = "#000", x0 = 320, y0 = 110, X = v => x0 + v * K, Y = v => y0 + v * K;
    const T = (x, y, t, a = {}) => el("text", { x, y, "font-size": 24, "font-family": "Arial,sans-serif", fill: C, "text-anchor": "middle", ...a }, t), li = (x1, y1, x2, y2) => el("line", { x1, y1, x2, y2, stroke: C, "stroke-width": 1.4 });
    el("rect", { x: 0, y: 0, width: 900, height: 520, fill: "#fff" }); el("path", { d: `M${X(0)} ${Y(24)}V${Y(0)}H${X(5)}L${X(18)} ${Y(13)}V${Y(24)}`, fill: "none", stroke: C, "stroke-width": 3 });
    el("path", { d: `M${X(0)} ${Y(0) - 5}H${X(5) + 2}L${X(18) + 4} ${Y(13) - 4}`, fill: "none", stroke: C, "stroke-width": 7 });   // traka
    el("path", { d: `M${X(0)} ${Y(24)}l60 -12 l60 24 l60 -24 L${X(18)} ${Y(24)}`, fill: "none", stroke: C, "stroke-width": 1.2 });
    li(X(0), Y(0) - 34, X(5), Y(0) - 34); li(X(0), Y(0) - 42, X(0), Y(0) - 14); li(X(5), Y(0) - 42, X(5), Y(0) - 14); T(X(2.5), Y(0) - 46, "5");
    li(X(5), Y(0) - 34, X(18), Y(0) - 34); li(X(18), Y(0) - 42, X(18), Y(13) - 14); T(X(11.5), Y(0) - 46, "13");
    li(X(18) + 60, Y(0), X(18) + 60, Y(13)); li(X(5) + 14, Y(0), X(18) + 68, Y(0)); li(X(18) + 12, Y(13), X(18) + 68, Y(13)); T(X(18) + 84, Y(6.5) + 8, "13");
    li(X(0), Y(24) + 46, X(18), Y(24) + 46); li(X(0), Y(24) + 10, X(0), Y(24) + 54); li(X(18), Y(24) + 10, X(18), Y(24) + 54); T(X(9), Y(24) + 74, "18");
    T(X(9), Y(14), "45°", { "font-weight": 700 }); T(X(0) - 16, Y(14), "LICE FRONTA", { "text-anchor": "end", "font-weight": 700 }); T(X(18) + 16, Y(19), "zadnja strana", { "text-anchor": "start" });
    T(X(18) + 116, Y(5) + 4, "kosi deo 18,4 mm", { "text-anchor": "start", "font-size": 20 }); T(X(18) + 116, Y(5) + 30, "traka ABS 2/22", { "text-anchor": "start", "font-size": 20 });
    return s;
}
// DXF R12: svaki oblik jednom, jedan pored drugog; sloj KONTURA je za glodanje, TEKST samo opis
export function dxfStranica(lista) {
    const o = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "4", "0", "ENDSEC", "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", "2"];
    for (const [n, b] of [["KONTURA", 7], ["TEKST", 3]]) o.push("0", "LAYER", "2", n, "70", "0", "62", String(b), "6", "CONTINUOUS");
    o.push("0", "ENDTAB", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES"); let x0 = 0;
    const ascii = t => t.replace(/[čć]/g, "c").replace(/[ČĆ]/g, "C").replace(/š/g, "s").replace(/Š/g, "S").replace(/ž/g, "z").replace(/Ž/g, "Z").replace(/đ/g, "dj").replace(/Đ/g, "Dj").replace(/[^\x20-\x7e]/g, "-");
    for (const q of lista) {
        o.push("0", "POLYLINE", "8", "KONTURA", "66", "1", "10", "0", "20", "0", "30", "0", "70", "1");
        for (const [x, y] of obrisStranice(q)) o.push("0", "VERTEX", "8", "KONTURA", "10", String(Math.round((x0 + x) * 10) / 10), "20", String(y), "30", "0");
        o.push("0", "SEQEND", "8", "KONTURA");
        o.push("0", "TEXT", "8", "TEKST", "10", String(x0), "20", "-40", "30", "0", "40", "20", "1", ascii(`${q.oznaka} ${q.V}x${q.S} ${q.kom} kom`)); x0 += Math.ceil(q.S) + 250;
    }
    o.push("0", "ENDSEC", "0", "EOF"); return o.join("\r\n") + "\r\n";
}
// 📐 Podnice, plafoni, police i radne ploče sa usekom pozadi (stub ili zubić u zidu, 25.12.): pogled odozgo, prednja ivica dole; levo je leva strana gledano spreda
export function plocePoIzrezu(model) {
    const m = new Map(), r1 = v => Math.round(v * 10) / 10;
    for (const el of model.elementi || []) for (const d of el.delovi || []) { if (!(d.izrezi || []).length || !d.box) continue;
        const b = d.box, S = mm(b[1] - b[0]), V = mm(b[3] - b[2]), useci = d.izrezi.map(q => ({ od: mm(q.x0 - b[0]), do: mm(q.x1 - b[0]), dub: mm(q.dub), ...(q.napred ? { napred: true } : {}) })), mt = (model.materijali || {})[d.mat] || {}, k = d.kant || {}, kljuc = JSON.stringify([d.naziv, S, V, useci, d.mat, k]);
        const q = m.get(kljuc) || { naziv: d.naziv, S, V, izrezi: useci, obris: obrisIzreza([0, S, 0, V], useci.map(q => ({ x0: q.od, x1: q.do, dub: q.dub, napred: q.napred }))).map(([x, y]) => [r1(x), r1(V - y)]), dezen: mt.sifra ? `${mt.sifra} ${mt.naziv || ""}`.trim() : d.mat, kant: k, kom: 0, el: new Map() };
        q.kom++; q.el.set(el.naziv, (q.el.get(el.naziv) || 0) + 1); m.set(kljuc, q); }
    const red = q => (/^podnica|^dno/.test(q.naziv) ? 0 : /^plafon|^vrh/.test(q.naziv) ? 1 : /^radna/.test(q.naziv) ? 2 : 3);
    return [...m.values()].sort((a, b) => red(a) - red(b)).map((q, i) => ({ ...q, oznaka: "U" + (i + 1) }));
}
export function crtezIzreza(q) {
    const s = document.createElementNS(NS, "svg"), k = 1000 / Math.max(q.S, q.V * 1.4), L = 150, G = 130, W = q.S * k + L + 190, H = q.V * k + G + 150; s.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const C = "#000", el = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const [n, v] of Object.entries(a)) e.setAttribute(n, v); if (txt != null) e.textContent = txt; s.append(e); }, X = x => L + x * k, Y = y => G + (q.V - y) * k;
    const T = (x, y, t, a = {}) => el("text", { x, y, "font-size": 25, "font-family": "Arial,sans-serif", fill: C, "text-anchor": "middle", ...a }, t), li = (x1, y1, x2, y2, a = {}) => el("line", { x1, y1, x2, y2, stroke: C, "stroke-width": 1.2, ...a }), t1 = v => tx(Math.round(v * 10) / 10);
    const kH = (a, b, y) => { if (b - a < 0.05) return; li(X(a), y, X(b), y); li(X(a), y - 7, X(a), y + 7); li(X(b), y - 7, X(b), y + 7); T((X(a) + X(b)) / 2, y - 9, t1(b - a), (b - a) * k < 60 ? { "font-size": 19 } : {}); };
    const kV = (x, a, b, desno) => { li(x, Y(a), x, Y(b)); li(x - 7, Y(a), x + 7, Y(a)); li(x - 7, Y(b), x + 7, Y(b)); const y = (Y(a) + Y(b)) / 2; if (desno) T(x + 10, y + 8, t1(b - a), { "text-anchor": "start" }); else T(x - 12, y, t1(b - a), { transform: `rotate(-90 ${x - 12} ${y})` }); };
    el("rect", { x: 0, y: 0, width: W, height: H, fill: "#fff" });
    el("polygon", { points: q.obris.map(([x, y]) => `${X(x)},${Y(y)}`).join(" "), fill: "#fff", stroke: C, "stroke-width": 3 });
    T(X(q.S / 2), 30, "ZADNJA IVICA (uz zid)", { "font-size": 22 }); T(X(q.S / 2), Y(0) + 32, "PREDNJA IVICA", { "font-weight": 700 });
    const nap = q.izrezi.find(u => u.napred), zadI = q.izrezi.filter(u => !u.napred);
    if (nap) { const lev = nap.od < 0.05, xi = lev ? nap.do : nap.od; kH(nap.od, nap.do, Y(0) + 60); kH(lev ? nap.do : 0, lev ? q.S : nap.od, Y(0) + 60); if (lev) kV(X(0) - 95, 0, nap.dub); else kV(X(q.S) + 40, 0, nap.dub, true); T(X((nap.od + nap.do) / 2), Y(nap.dub / 2), "usek", { "font-size": 22 }); T(X((nap.od + nap.do) / 2), Y(nap.dub) - 12, "kant", { "font-size": 18 }); li(X(xi), Y(0), X(xi), Y(0) + 60, { "stroke-width": .6 }); }
    let od = 0; for (const u of zadI) { kH(od, u.od, G - 45); kH(u.od, u.do, G - 45); od = u.do;
        const sred = X((u.od + u.do) / 2); li(sred, Y(q.V), sred, Y(q.V - u.dub), { "stroke-width": 1 }); T(sred + 8, (Y(q.V) + Y(q.V - u.dub)) / 2 + 8, t1(u.dub), { "text-anchor": "start", ...(u.dub * k < 30 ? { "font-size": 19 } : {}) }); T(sred, Y(q.V - u.dub) + 26, "usek", { "font-size": 20 }); }
    kH(od, q.S, G - 45); kH(0, q.S, Y(0) + 85); kV(X(0) - 45, 0, q.V); const zad = zadI[zadI.length - 1]; if (zad && zad.do >= q.S - 0.05) kV(X(q.S) + 40, 0, q.V - zad.dub, true);
    return s;
}
