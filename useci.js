// Nacrti stranica sa usecima za gola lajsnu: crtež za CNC (PDF) i DXF (mm, 1:1). Stranica leži: levo zadnja ivica, desno prednja, dole donja.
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
// obris u mm, x od zadnje ivice ka prednjoj, y od donje ivice
export function obrisStranice(q) {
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
