// Crtež zida iz MIST Merenja (pogled spreda, mere u mm). Isprekidano žuto = nije potvrđeno.
import { elementiZida } from "./merenje.js";
import { teloZida } from "./merac-crtez.js";
const NS = "http://www.w3.org/2000/svg";
const BOJE = { otvor: "#8fb7cf", struja: "#e0b040", voda_gas: "#4fa3b5", prepreka: "#a59d92" };
// o: { biraj: [šifre koje mogu da se dodirnu], izabran: { šifra: "natpis" }, naIzbor(sifra) }
export function crtajZidMerenja(p, kljuc, o = {}) {
    const z = p.zidovi[kljuc], W = z.sirina_goli_zid, H = z.visina, f = Math.max(W, H * 1.4) / 26, L = f * 3.2, D = f * 2.6;
    const s = document.createElementNS(NS, "svg");
    const el = (t, a, tekst, u = s) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) if (v != null) e.setAttribute(k, v); if (tekst != null) e.textContent = tekst; u.append(e); return e; };
    const Y = y => H - y, T = (x, y, t, a = {}, u = s) => el("text", { x, y, "font-size": f, "text-anchor": "middle", fill: "#4a4038", ...a }, t, u);
    s.setAttribute("viewBox", `${-L} ${-f} ${W + L + f} ${H + D + f}`); s.setAttribute("class", "zid-merenja"); s.setAttribute("role", "img"); s.setAttribute("aria-label", `Zid ${kljuc}, ${Math.round(W)} × ${Math.round(H)} mm`);
    el("rect", { x: 0, y: 0, width: W, height: H, fill: "#f6f1e9", stroke: z.potvrdjeno ? "#5a4e42" : "#d08a00", "stroke-width": f / 8, "stroke-dasharray": z.potvrdjeno ? null : `${f / 2} ${f / 3}` });
    if (z.plocice) { const t = z.plocice; el("polygon", { points: [[t.x1, t.p1_levo], [t.x2, t.p1_desno], [t.x2, t.p2_desno], [t.x1, t.p2_levo]].map(([x, y]) => `${x},${Y(y)}`).join(" "), fill: "#dfe6e8", stroke: "#9fb0b5", "stroke-width": f / 14 }); }
    for (const e of elementiZida(p, kljuc)) {
        const bira = (o.biraj || []).includes(e.sifra), natpis = (o.izabran || {})[e.sifra], g = el("g", { "data-sifra": e.sifra, style: bira ? "cursor:pointer" : null, opacity: o.biraj && !bira ? 0.35 : null });
        const w = Math.max(e.x2 - e.x1, f / 2), h = Math.max(e.y2 - e.y1, f / 2), a = { fill: natpis ? "#d2a964" : BOJE[e.grupa] || "#a59d92", "fill-opacity": 0.75, stroke: natpis ? "#7a4a00" : e.potvrdjeno ? "#3d352d" : "#d08a00", "stroke-width": natpis ? f / 5 : f / 10, "stroke-dasharray": e.potvrdjeno || natpis ? null : `${f / 3} ${f / 4}` };
        if (e.tip === "kosina" && e.zona && e.zona.tacke) el("polygon", { ...a, points: e.zona.tacke.map(([x, y]) => `${x},${Y(y)}`).join(" ") }, null, g);
        else el("rect", { ...a, x: e.x1, y: Y(e.y2), width: w, height: h }, null, g);
        T(e.x1 + w / 2, h > f * 1.6 ? Y(e.y1 + h / 2) + f * 0.35 : Y(e.y2) - f * 0.3, e.oznaka, { "font-weight": 700 }, g);
        if (natpis) T(e.x1 + w / 2, natpis === "voda" ? Y(e.y2) - f * (h > f * 1.6 ? 0.3 : 1.35) : Y(e.y1) + f * 1.05, natpis, { "font-weight": 700, fill: "#7a4a00" }, g);
        el("title", {}, `${e.ime}: ${Math.round(e.x1)}–${Math.round(e.x2)} mm od levog ugla, ${Math.round(e.y1)}–${Math.round(e.y2)} mm od poda${e.potvrdjeno ? "" : " (nije potvrđeno)"}`, g);
        if (bira) { el("rect", { x: e.x1 - f, y: Y(e.y2) - f, width: w + 2 * f, height: h + 2 * f, fill: "transparent" }, null, g); g.addEventListener("click", ev => o.naIzbor(najblizi(ev, e.sifra))); }
    }
    for (const d of o.delovi || []) { const w = Math.max(0, d.do - d.od), i = (o.delovi || []).indexOf(d); el("rect", { x: d.od, y: 0, width: w, height: H, fill: d.boja, "fill-opacity": d.nov ? 0.28 : 0.4, stroke: d.boja, "stroke-width": f / (d.nov ? 3 : 6) }); T(d.od + w / 2, f * (1.5 + 1.3 * (d.nov ? 0 : i + 1)), d.nov ? `${Math.round(w)} mm` : d.ime, { "font-weight": 700, fill: "#fff" }); }   // Ceo prostor: šta već stoji i novi deo
    // okviri mogu da budu blizu ili jedan preko drugog: važi onaj čija je sredina najbliža dodiru
    function najblizi(ev, sifra) {
        const m = s.getScreenCTM(); if (!m || !ev.isTrusted && !ev.clientX) return sifra;
        const t = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
        return elementiZida(p, kljuc).filter(e => o.biraj.includes(e.sifra)).map(e => [Math.hypot((e.x1 + e.x2) / 2 - t.x, Y((e.y1 + e.y2) / 2) - t.y), e.sifra]).sort((a, b) => a[0] - b[0])[0][1];
    }
    T(W / 2, H + f * 1.5, `Zid ${kljuc} · ${Math.round(W)} mm`, { "font-weight": 700, fill: "#d2a964" });
    T(-f * 0.3, H / 2, Math.round(H), { "text-anchor": "end", fill: "#d2a964" });
    return s;
}
// Tlocrt izmerenog prostora: zid se bira dodirom, nameštaj je pravougaonik svoje dubine. o: { zidovi, izabrani: { A: [od, do] }, zauzeto: [{ zid, od, do, dub, boja, ime }], naZid(k) }
export function crtajPlanProstora(p, o) {
    const s = document.createElementNS(NS, "svg"), el = (t, a, tekst, u = s) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) if (v != null) e.setAttribute(k, v); if (tekst != null) e.textContent = tekst; u.append(e); return e; };
    const T = (k, x, d) => { const z = p.zidovi[k], v = z.pocetak, u = z.pravac, n = z.normala; return [v[0] + u[0] * x + n[0] * d, -(v[1] + u[1] * x + n[1] * d)]; }, W = k => p.zidovi[k].sirina_goli_zid, tacke = l => l.map(q => q.map(v => Math.round(v * 10) / 10).join(",")).join(" ");
    const sve = o.zidovi.flatMap(k => [T(k, 0, 0), T(k, W(k), 0), T(k, 0, 300), T(k, W(k), 300)]), xs = sve.map(q => q[0]), ys = sve.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), B = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0, 1500), f = B / 22, m = f * 2.6;
    s.setAttribute("viewBox", `${x0 - m} ${y0 - m} ${Math.max(...xs) - x0 + 2 * m} ${Math.max(...ys) - y0 + 2 * m}`); s.setAttribute("role", "group"); s.setAttribute("aria-label", "Tlocrt prostora");
    const deo = (k, a, b, d, boja, nov) => el("polygon", { points: tacke([T(k, a, 0), T(k, b, 0), T(k, b, d), T(k, a, d)]), fill: boja, "fill-opacity": nov ? 0.45 : 0.75, stroke: boja, "stroke-width": f / 8, "stroke-dasharray": nov ? `${f / 2} ${f / 3}` : null });
    for (const k of Object.keys(p.zidovi)) { const n = p.zidovi[k].spojen_sa; if (!n || !p.zidovi[n]) continue; const g = w => { const z = p.zidovi[w]; return { O: z.pocetak, u: z.pravac, n: z.normala, r: { W0: z.sirina_goli_zid, H: z.visina } }; }, t = teloZida({ [k]: g(k), [n]: g(n) }, k, n); if (t) el("polygon", { points: tacke(t.T.map(([x, y]) => [x, -y])), fill: "#e9eefb" }); }   // spojeni zidovi: pun zid
    for (const q of o.zauzeto) deo(q.zid, q.od, q.do, q.dub, q.boja);
    for (const [k, [a, b]] of Object.entries(o.izabrani)) deo(k, a, b, 600, "#ffc629", true);
    for (const k of o.zidovi) {
        const izb = !!o.izabrani[k], g = el("g", { "data-plan-zid": k, style: "cursor:pointer", role: "button", tabindex: 0, "aria-label": `Zid ${k}, ${Math.round(W(k))} mm`, "aria-pressed": String(izb) }), lin = (a, b, boja, sir, d = 0) => { const [x1, y1] = T(k, a, d), [x2, y2] = T(k, b, d); el("line", { x1, y1, x2, y2, stroke: boja, "stroke-width": sir, "stroke-linecap": "round" }, null, g); };
        lin(0, W(k), izb ? "#ffc629" : "#e9eefb", f * 0.45, -f * 0.22);
        for (const e of elementiZida(p, k)) if (["vrata", "prozor", "otvorz"].includes(e.tip)) lin(Math.max(0, e.x1), Math.min(W(k), e.x2), e.tip === "prozor" ? "#6fc3ff" : "#8a5a2b", f * 0.45, -f * 0.22);
        const [tx, ty] = T(k, W(k) / 2, -f * 1.45); el("text", { x: tx, y: ty + f * 0.35, "font-size": f, "text-anchor": "middle", "font-weight": 700, fill: izb ? "#ffc629" : "#e9eefb" }, `${k}`, g);
        lin(0, W(k), "transparent", f * 3.4, 0); g.addEventListener("click", () => o.naZid(k)); g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); o.naZid(k); } });
    }
    const pisano = new Set();                                                      // projekat preko ugla: naziv jednom, na dužem delu
    for (const q of [...o.zauzeto].sort((a, b) => b.do - b.od - a.do + a.od)) { if (pisano.has(q.ime)) continue; pisano.add(q.ime); const [x, y] = T(q.zid, (q.od + q.do) / 2, q.dub / 2), u = p.zidovi[q.zid].pravac, uspravno = Math.abs(u[1]) > Math.abs(u[0]); el("text", { x, y: y + f * 0.3, transform: uspravno ? `rotate(-90 ${x} ${y})` : null, "font-size": f * 0.8, "text-anchor": "middle", "font-weight": 700, fill: "#fff", "pointer-events": "none" }, q.ime.length > 14 ? q.ime.slice(0, 13) + "…" : q.ime); }
    return s;
}
