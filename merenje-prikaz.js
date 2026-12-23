// Crtež zida iz MIST Merenja (pogled spreda, mere u mm). Isprekidano žuto = nije potvrđeno.
import { elementiZida } from "./merenje.js";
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
