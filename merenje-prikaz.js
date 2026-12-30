// Crtež zida iz MIST Merenja (pogled spreda, mere u mm). Isprekidano žuto = nije potvrđeno.
import { elementiZida } from "./merenje.js";
import { teloZida } from "./merac-crtez.js";
const NS = "http://www.w3.org/2000/svg";
const BOJE = { otvor: "#8fb7cf", struja: "#e0b040", voda_gas: "#4fa3b5", prepreka: "#a59d92" };
// o: { biraj: [šifre koje mogu da se dodirnu], izabran: { šifra: "natpis" }, naIzbor(sifra) }
export function crtajZidMerenja(p, kljuc, o = {}) {
    const z = p.zidovi[kljuc], W = z.sirina_goli_zid, H = z.visina, f = Math.max(W, H * 1.4) / 26, L = f * 3.2, D = f * 2.6, K = o.izabran || o.delovi ? null : koteZida(p, kljuc, f);
    const s = document.createElementNS(NS, "svg");
    const el = (t, a, tekst, u = s) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) if (v != null) e.setAttribute(k, v); if (tekst != null) e.textContent = tekst; u.append(e); return e; };
    const Y = y => H - y, T = (x, y, t, a = {}, u = s) => el("text", { x, y, "font-size": f, "text-anchor": "middle", fill: "#4a4038", ...a }, t, u);
    s.setAttribute("viewBox", `${-L} ${-f} ${W + L + (K ? Math.max(f, K.desno) : f)} ${H + D + f + (K ? K.dole : 0)}`); s.setAttribute("class", "zid-merenja"); s.setAttribute("role", "img"); s.setAttribute("aria-label", `Zid ${kljuc}, ${Math.round(W)} × ${Math.round(H)} mm`);
    el("rect", { x: 0, y: 0, width: W, height: H, fill: "#f6f1e9", stroke: z.potvrdjeno ? "#5a4e42" : "#d08a00", "stroke-width": f / 8, "stroke-dasharray": z.potvrdjeno ? null : `${f / 2} ${f / 3}` });
    if (z.plocice) { const t = z.plocice, pg = el("polygon", { "data-plocice": o.naPlocice ? 1 : null, style: o.naPlocice ? "cursor:pointer" : null, points: [[t.x1, t.p1_levo], [t.x2, t.p1_desno], [t.x2, t.p2_desno], [t.x1, t.p2_levo]].map(([x, y]) => `${x},${Y(y)}`).join(" "), fill: "#dfe6e8", stroke: "#9fb0b5", "stroke-width": f / 14 }); if (o.naPlocice) pg.addEventListener("click", o.naPlocice); }
    for (const e of elementiZida(p, kljuc)) {
        const bira = (o.biraj || []).includes(e.sifra), natpis = (o.izabran || {})[e.sifra], g = el("g", { "data-sifra": e.sifra, style: bira ? "cursor:pointer" : null, opacity: o.biraj && !bira ? 0.35 : null });
        const w = Math.max(e.x2 - e.x1, f / 2), h = Math.max(e.y2 - e.y1, f / 2), a = { fill: natpis ? "#d2a964" : BOJE[e.grupa] || "#a59d92", "fill-opacity": 0.75, stroke: natpis ? "#7a4a00" : e.potvrdjeno ? "#3d352d" : "#d08a00", "stroke-width": natpis ? f / 5 : f / 10, "stroke-dasharray": e.potvrdjeno || natpis ? null : `${f / 3} ${f / 4}` };
        if (e.tip === "kosina" && e.zona && e.zona.tacke) el("polygon", { ...a, points: e.zona.tacke.map(([x, y]) => `${x},${Y(y)}`).join(" ") }, null, g);
        else el("rect", { ...a, x: e.x1, y: Y(e.y2), width: w, height: h }, null, g);
        T(e.x1 + w / 2, h > f * 1.6 ? Y(e.y1 + h / 2) + f * 0.35 : Y(e.y2) - f * 0.3, e.oznaka, { "font-weight": 700 }, g);
        if (natpis) T(e.x1 + w / 2, natpis === "voda" ? Y(e.y2) - f * (h > f * 1.6 ? 0.3 : 1.35) : Y(e.y1) + f * 1.05, natpis, { "font-weight": 700, fill: "#7a4a00" }, g);
        el("title", {}, `${e.ime}: ${Math.round(e.x1)}–${Math.round(e.x2)} mm od levog ugla, ${Math.round(e.y1)}–${Math.round(e.y2)} mm od poda${e.potvrdjeno ? "" : " (nije potvrđeno)"}`, g);
        if (bira) { el("rect", { x: e.x1 - f, y: Y(e.y2) - f, width: w + 2 * f, height: h + 2 * f, fill: "transparent" }, null, g); g.addEventListener("click", ev => o.naIzbor(najblizi(ev, e.sifra), ev)); }
    }
    for (const d of o.delovi || []) { const w = Math.max(0, d.do - d.od), i = (o.delovi || []).indexOf(d); el("rect", { x: d.od, y: 0, width: w, height: H, fill: d.boja, "fill-opacity": d.nov ? 0.28 : 0.4, stroke: d.boja, "stroke-width": f / (d.nov ? 3 : 6) }); T(d.od + w / 2, f * (1.5 + 1.3 * (d.nov ? 0 : i + 1)), d.nov ? `${Math.round(w)} mm` : d.ime, { "font-weight": 700, fill: "#fff" }); }   // Ceo prostor: šta već stoji i novi deo
    if (K) K.crtaj(el, T);
    // okviri mogu da budu blizu ili jedan preko drugog: važi onaj čija je sredina najbliža dodiru
    function najblizi(ev, sifra) {
        const m = s.getScreenCTM(); if (!m || !ev.isTrusted && !ev.clientX) return sifra;
        const t = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
        return elementiZida(p, kljuc).filter(e => o.biraj.includes(e.sifra)).map(e => [Math.hypot((e.x1 + e.x2) / 2 - t.x, Y((e.y1 + e.y2) / 2) - t.y), e.sifra]).sort((a, b) => a[0] - b[0])[0][1];
    }
    T(W / 2, H + f * 1.5 + (K ? K.dole : 0), `Zid ${kljuc} · ${Math.round(W)} mm` + (K && z.plocice && z.plocice.debljina > 0 ? ` · pločice debele ${Math.round(z.plocice.debljina)} mm` : ""), { "font-weight": 700, fill: "#d2a964" });
    T(-f * 0.3, H / 2, Math.round(H), { "text-anchor": "end", fill: "#d2a964" });
    return s;
}
// Sve unete mere kao tanke, svetle linije (korisnik 25.12.): vodoravno od bližeg ugla ispod zida, uspravno od poda do elementa, pločice desno pored zida
function koteZida(p, kljuc, f) {
    const z = p.zidovi[kljuc], W = z.sirina_goli_zid, H = z.visina, t = z.plocice, R = f * 0.95, vod = [], usp = [], n = v => String(Math.round(v)), Y = y => H - y;
    const stavke = elementiZida(p, kljuc).map(e => ({ x1: Math.max(0, e.x1), x2: Math.min(W, e.x2), y1: Math.max(0, e.y1), y2: Math.min(H, e.y2), kos: e.tip === "kosina", desno: e.mereno_od === "desni", strana: e.mereno_od, gore: e.od_plafona, sred: e.mereno_do ? e.mereno_do === "sredina" : /^(led|gas)$/.test(e.tip) }));
    if (t && (t.x1 > 1 || t.x2 < W - 1)) stavke.push({ x1: t.x1, x2: t.x2, y1: 0, y2: H, ploc: true });
    for (const e of stavke) {
        const w = e.x2 - e.x1, h = e.y2 - e.y1, tacka = w <= 200 && h <= 200, levo = e.strana ? !e.desno : (e.x1 + e.x2) / 2 <= W / 2, cx = (e.x1 + e.x2) / 2, cy = (e.y1 + e.y2) / 2, xk = e.sred ? cx : levo ? e.x1 : e.x2, yk = e.sred ? cy : e.gore ? e.y2 : e.y1;   // kota ide dotle dokle je korisnik merio: do ivice ili do sredine
        // sitno (utičnica, voda) do mesta merenja, veliko (prozor, vrata, stub) do ivice i svoja širina
        const seg = (tacka ? (levo ? [[0, xk]] : [[xk, W]]) : levo ? [[0, e.x1], [e.x1, e.x2]] : [[e.x1, e.x2], [e.x2, W]]).filter(q => q[1] - q[0] > 1);
        if (seg.length) vod.push({ seg, od: seg[0][0], do: seg[seg.length - 1][1], s: tacka ? [xk] : seg.flat().filter(x => x > 1 && x < W - 1), y: tacka ? yk : e.y1 });
        if (e.ploc || e.kos) continue;
        if (tacka) usp.push({ x: xk, seg: [e.gore ? [yk, H] : [0, yk]] }); else { const s = (e.gore ? [[e.y1, e.y2], [e.y2, H]] : [[0, e.y1], [e.y1, e.y2]]).filter(q => q[1] - q[0] > 1 && q[1] - q[0] < H - 1); if (s.length) usp.push({ x: levo ? e.x2 - f * 0.45 : e.x1 + f * 0.45, seg: s, veliko: true }); }
    }
    // redovi ispod zida: kraće bliže zidu, od levog i desnog ugla u isti red kad se ne sudaraju
    const redovi = []; for (const q of vod.sort((a, b) => a.do - a.od - b.do + b.od)) { let i = redovi.findIndex(r => r.every(s => q.od >= s.do + f || q.do <= s.od - f)); if (i < 0) i = redovi.push([]) - 1; redovi[i].push(q); q.red = i; }
    const razl = t && (Math.abs(t.p1_levo - t.p1_desno) > 1 || Math.abs(t.p2_levo - t.p2_desno) > 1);
    return { dole: redovi.length * R + (redovi.length ? f * 0.35 : 0), desno: t ? f * 2.6 : f, crtaj(el, T) {
        const g = el("g", { class: "kote-zida", "pointer-events": "none" }), C = "#a9b8d8", tanko = { stroke: C, "stroke-width": f / 22 }, L = (x1, y1, x2, y2, o = {}) => el("line", { x1, y1, x2, y2, ...tanko, ...o }, null, g), v = f * 0.66;
        const c = (x, y) => L(x - f * 0.16, y + f * 0.16, x + f * 0.16, y - f * 0.16);
        const pisi = (x, y, s, boja, o = {}) => T(x, y, s, { "font-size": v, fill: boja, ...o }, g);
        for (const q of vod) { const y = H + f * 0.55 + q.red * R + R * 0.35;
            for (const x of q.s) L(x, Y(q.y), x, y + f * 0.2, { "stroke-dasharray": `${f / 6} ${f / 6}`, "stroke-opacity": 0.6 });
            for (const [a, b] of q.seg) { const s = n(b - a), sir = s.length * v * 0.6 + f * 0.25, m = (a + b) / 2; c(a, y); c(b, y); if (b - a > sir + f * 0.5) { L(a, y, m - sir / 2, y); L(m + sir / 2, y, b, y); pisi(m, y + v * 0.35, s, "#c9d6f2"); } else { L(a, y, b, y); const naL = q.od <= 1 && b === q.do || q.od > 1 && a !== q.od; pisi(naL ? q.do + f * 0.3 : q.od - f * 0.3, y + v * 0.35, s, "#c9d6f2", { "text-anchor": naL ? "start" : "end" }); } } }
        const zauz = [], broj = (x, a, b, veliko) => { const s = n(b - a), sir = s.length * v * 0.6, m = (a + b) / 2; let y = m; for (const k of [0, 1, -1, 2, -2]) { const q = m + k * (sir + f * 0.3); if (q - sir / 2 < a || q + sir / 2 > b) continue; if (!zauz.some(w => Math.abs(w.x - x) < v * 1.05 && Math.abs(w.y - q) < (w.sir + sir) / 2)) { y = q; break; } }
            zauz.push({ x, y, sir }); const X = x - v * 0.25; pisi(X, Y(y), s, "#c9d6f2", { transform: `rotate(-90 ${X} ${Y(y)})` }); };
        for (const q of usp) for (const [a, b] of q.seg) { L(q.x, Y(a), q.x, Y(b)); c(q.x, Y(a)); c(q.x, Y(b)); broj(q.x, a, b); }
        if (t) for (const [x, p1, p2, st] of [[W + f * 0.9, t.p1_desno, t.p2_desno, 1], ...(razl ? [[f * 0.9, t.p1_levo, t.p2_levo, 0]] : [])]) { const boja = st ? "#c9d6f2" : "#c9d6f2", kr = st ? W : 0;
            const s = [[0, p1], [p1, p2], [p2, H]].filter(q => q[1] - q[0] > 1); for (const y of [p1, p2]) L(kr, Y(y), x + f * 0.25, Y(y), { "stroke-opacity": 0.6 }); for (const [a, b] of s) { L(x, Y(a), x, Y(b)); c(x, Y(a)); c(x, Y(b)); const X = x + v * 0.95, m = Y((a + b) / 2); pisi(X, m, n(b - a), boja, { transform: `rotate(-90 ${X} ${m})` }); } }
    } };
}
// Tlocrt izmerenog prostora: zid se bira dodirom, nameštaj je pravougaonik svoje dubine. o: { zidovi, izabrani: { A: [od, do] }, zauzeto: [{ zid, od, do, dub, boja, ime }], naZid(k) }
export function crtajPlanProstora(p, o) {
    const s = document.createElementNS(NS, "svg"), el = (t, a, tekst, u = s) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) if (v != null) e.setAttribute(k, v); if (tekst != null) e.textContent = tekst; u.append(e); return e; };
    const T = (k, x, d) => { const z = p.zidovi[k], v = z.pocetak, u = z.pravac, n = z.normala; return [v[0] + u[0] * x + n[0] * d, -(v[1] + u[1] * x + n[1] * d)]; }, W = k => p.zidovi[k].sirina_na_planu ?? p.zidovi[k].sirina_goli_zid, tacke = l => l.map(q => q.map(v => Math.round(v * 10) / 10).join(",")).join(" ");
    const sve = o.zidovi.flatMap(k => [T(k, 0, 0), T(k, W(k), 0), T(k, 0, 300), T(k, W(k), 300)]), xs = sve.map(q => q[0]), ys = sve.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), B = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0, 1500), f = B / 22, m = f * 2.6;
    s.setAttribute("viewBox", `${x0 - m} ${y0 - m} ${Math.max(...xs) - x0 + 2 * m} ${Math.max(...ys) - y0 + 2 * m}`); s.setAttribute("role", "group"); s.setAttribute("aria-label", "Tlocrt prostora");
    const deo = (k, a, b, d, boja, nov) => el("polygon", { points: tacke([T(k, a, 0), T(k, b, 0), T(k, b, d), T(k, a, d)]), fill: boja, "fill-opacity": nov ? 0.45 : 0.75, stroke: boja, "stroke-width": f / 8, "stroke-dasharray": nov ? `${f / 2} ${f / 3}` : null });
    for (const k of Object.keys(p.zidovi)) { const n = p.zidovi[k].spojen_sa; if (!n || !p.zidovi[n]) continue; const g = w => { const z = p.zidovi[w]; return { O: z.pocetak, u: z.pravac, n: z.normala, r: { W0: z.sirina_na_planu ?? z.sirina_goli_zid, H: z.visina } }; }, t = teloZida({ [k]: g(k), [n]: g(n) }, k, n); if (t) el("polygon", { points: tacke(t.T.map(([x, y]) => [x, -y])), fill: "#e9eefb" }); }   // spojeni zidovi: pun zid
    for (const q of o.zauzeto) deo(q.zid, q.od, q.do, q.dub, q.boja);
    for (const [k, [a, b]] of Object.entries(o.izabrani)) deo(k, a, b, 600, "#ffc629", true);
    for (const k of o.zidovi) {
        const izb = !!o.izabrani[k], g = el("g", { "data-plan-zid": k, style: "cursor:pointer", role: "button", tabindex: 0, "aria-label": `Zid ${k}, ${Math.round(p.zidovi[k].sirina_goli_zid)} mm`, "aria-pressed": String(izb) }), lin = (a, b, boja, sir, d = 0) => { const [x1, y1] = T(k, a, d), [x2, y2] = T(k, b, d); el("line", { x1, y1, x2, y2, stroke: boja, "stroke-width": sir, "stroke-linecap": "round" }, null, g); };
        lin(0, W(k), izb ? "#ffc629" : "#e9eefb", f * 0.45, -f * 0.22);
        for (const e of elementiZida(p, k)) if (["vrata", "prozor", "otvorz"].includes(e.tip)) lin(Math.max(0, e.x1), Math.min(W(k), e.x2), e.tip === "prozor" ? "#6fc3ff" : "#8a5a2b", f * 0.45, -f * 0.22);
        const [tx, ty] = T(k, W(k) / 2, -f * 1.45); el("text", { x: tx, y: ty + f * 0.35, "font-size": f, "text-anchor": "middle", "font-weight": 700, fill: izb ? "#ffc629" : "#e9eefb" }, `${k}`, g);
        lin(0, W(k), "transparent", f * 3.4, 0); g.addEventListener("click", () => o.naZid(k)); g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); o.naZid(k); } });
    }
    const pisano = new Set();                                                      // projekat preko ugla: naziv jednom, na dužem delu
    for (const q of [...o.zauzeto].sort((a, b) => b.do - b.od - a.do + a.od)) { if (pisano.has(q.ime)) continue; pisano.add(q.ime); const [x, y] = T(q.zid, (q.od + q.do) / 2, q.dub / 2), u = p.zidovi[q.zid].pravac, uspravno = Math.abs(u[1]) > Math.abs(u[0]); el("text", { x, y: y + f * 0.3, transform: uspravno ? `rotate(-90 ${x} ${y})` : null, "font-size": f * 0.8, "text-anchor": "middle", "font-weight": 700, fill: "#fff", "pointer-events": "none" }, q.ime.length > 14 ? q.ime.slice(0, 13) + "…" : q.ime); }
    return s;
}
