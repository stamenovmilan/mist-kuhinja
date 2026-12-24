// ⭕ Ogledala, leđa ogledala i drugi delovi sa kružnim ivicama ili otvorima: nacrt za ručni unos na CNC-u (PDF) i DXF (mm, 1:1).
// Kontura dolazi iz modela (lice ploče iz SketchUp-a). SketchUp luk crta kao niz kratkih duži: ovde se vraća u pravi luk (centar i poluprečnik).
const NS = "http://www.w3.org/2000/svg", r1 = v => Math.round(v * 10) / 10 + 0, tx = v => String(r1(v)).replace(".", ","), TOL = 0.12;
const razl = (a, b) => a.map((v, i) => v - b[i]), skal = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), vek = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], duz = a => Math.hypot(...a), jed = a => { const d = duz(a) || 1; return a.map(v => v / d); };
const normala = f => { const n = [0, 0, 0]; f.forEach((a, i) => { const b = f[(i + 1) % f.length], q = vek(a, b); for (let j = 0; j < 3; j++) n[j] += q[j]; }); return jed(n); };
const sredina = f => [0, 1, 2].map(i => f.reduce((s, q) => s + q[i], 0) / f.length);
const JE_OGLEDALO = /mirror|ogledal/i;
export const imeOgledala = x => JE_OGLEDALO.test(x.mat || "") || JE_OGLEDALO.test(String(x.k).split("|")[0]);

// krug kroz tri tačke
function krug3(a, b, c) {
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])); if (Math.abs(d) < 1e-6) return null;
    const A = a[0] ** 2 + a[1] ** 2, B = b[0] ** 2 + b[1] ** 2, C = c[0] ** 2 + c[1] ** 2, x = (A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / d, y = (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / d;
    return { c: [x, y], r: Math.hypot(a[0] - x, a[1] - y) };
}
const ugao = (o, a, b) => Math.atan2((a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), (a[0] - o[0]) * (b[0] - o[0]) + (a[1] - o[1]) * (b[1] - o[1]));   // od a do b oko o, sa znakom
const KORAK = 40 * Math.PI / 180;                                    // jedna duž luka je najviše 40°: šestougao i kvadrat nisu krug
// kriva ivica, i kad nije deo kruga (elipsa, slobodna linija): bar dva uzastopna mala skretanja na istu stranu
export function jeKriva(t0) {
    const t = t0.filter((q, i) => { const b = t0[(i + 1) % t0.length]; return Math.hypot(q[0] - b[0], q[1] - b[1]) > 0.02; }), n = t.length, sk = t.map((q, i) => { const a = t[(i + n - 1) % n], b = t[(i + 1) % n], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]]; return Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]); });
    return n > 4 && sk.some((s, i) => { const d = sk[(i + 1) % n]; return s * d > 0 && [s, d].every(x => Math.abs(x) > 0.012 && Math.abs(x) <= KORAK); });
}
// t: zatvorena kontura [[x, y]] u mm → { krug } ili niz delova { t: "L" | "A", a, b, c, r, kut }
export function prepoznajLukove(t0) {
    let t = t0.filter((q, i) => Math.hypot(q[0] - t0[(i + 1) % t0.length][0], q[1] - t0[(i + 1) % t0.length][1]) > 0.02);
    t = t.filter((q, i) => { const a = t[(i + t.length - 1) % t.length], b = t[(i + 1) % t.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return d < 0.02 || Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / d > 0.005; });   // tačke na pravoj liniji
    const n = t.length, T = i => t[i % n];
    const luk = (i, j) => { const k = krug3(T(i), T(i + ((j - i) >> 1)), T(j)); if (!k || k.r > 20000) return null; let kut = 0, z = 0; for (let q = i; q < j; q++) { const u = ugao(k.c, T(q), T(q + 1)); if (Math.abs(Math.hypot(T(q)[0] - k.c[0], T(q)[1] - k.c[1]) - k.r) > TOL || Math.abs(u) > KORAK || z && Math.sign(u) !== z) return null; z = Math.sign(u); kut += u; } return { ...k, kut }; };
    if (n >= 9) { const k = krug3(T(0), T(Math.floor(n / 3)), T(Math.floor(2 * n / 3))); if (k && t.every((q, i) => Math.abs(Math.hypot(q[0] - k.c[0], q[1] - k.c[1]) - k.r) <= TOL && Math.abs(ugao(k.c, q, T(i + 1))) <= KORAK)) return { krug: k }; }
    const od = s => { const out = []; let i = s; while (i < s + n) { let j = Math.min(i + 3, s + n), naj = null; while (j <= s + n && j - i >= 3) { const k = luk(i, j); if (!k) break; naj = { t: "A", a: T(i), b: T(j), ...k, do: j }; j++; } if (naj) { out.push(naj); i = naj.do; } else { out.push({ t: "L", a: T(i), b: T(i + 1) }); i++; } } return out; };
    let naj = null; for (let s = 0; s < n; s++) { const o = od(s); if (!naj || o.length < naj.length) naj = o; }   // početak koji daje najmanje delova (luk se ne seče na dva)
    return { delovi: naj || [] };
}
const okvirK = k => { if (k.krug) { const { c, r } = k.krug; return [c[0] - r, c[1] - r, c[0] + r, c[1] + r]; }
    const o = [1e9, 1e9, -1e9, -1e9], dod = q => { o[0] = Math.min(o[0], q[0]); o[1] = Math.min(o[1], q[1]); o[2] = Math.max(o[2], q[0]); o[3] = Math.max(o[3], q[1]); };
    for (const s of k.delovi) { dod(s.a); dod(s.b); if (s.t === "A") for (let m = 0; m < 4; m++) { const u = m * Math.PI / 2, q = [s.c[0] + s.r * Math.cos(u), s.c[1] + s.r * Math.sin(u)]; let d = ugao(s.c, s.a, q); if (s.kut > 0 && d < 0) d += 2 * Math.PI; if (s.kut < 0 && d > 0) d -= 2 * Math.PI; if (Math.abs(d) <= Math.abs(s.kut)) dod(q); } } return o; };
const pomeri = (k, dx, dy) => { const p = q => [q[0] + dx, q[1] + dy]; return k.krug ? { krug: { ...k.krug, c: p(k.krug.c) } } : { delovi: k.delovi.map(s => ({ ...s, a: p(s.a), b: p(s.b), ...(s.c ? { c: p(s.c) } : {}) })) }; };
const imaLuk = k => !!k.krug || k.delovi.some(s => s.t === "A");
// najniža leva tačka je prva, obilazak suprotno od kazaljke
function sredi(k) { if (k.krug) return k; let d = k.delovi; const P = d.reduce((s, q) => s + q.a[0] * q.b[1] - q.a[1] * q.b[0] + (q.t === "A" ? q.r * q.r * (q.kut - Math.sin(q.kut)) : 0), 0); if (P < 0) d = [...d].reverse().map(s => ({ ...s, a: s.b, b: s.a, ...(s.t === "A" ? { kut: -s.kut } : {}) }));
    let i0 = 0; d.forEach((s, i) => { const m = d[i0].a; if (s.a[1] < m[1] - 0.05 || Math.abs(s.a[1] - m[1]) <= 0.05 && s.a[0] < m[0]) i0 = i; }); return { delovi: [...d.slice(i0), ...d.slice(0, i0)] }; }
export const obimK = k => k.krug ? 2 * Math.PI * k.krug.r : k.delovi.reduce((a, s) => a + (s.t === "A" ? s.r * Math.abs(s.kut) : Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1])), 0);

// jedna ploča (red iz skice: p = dva velika lica, r = otvori) → kontura u ravni ploče, 0,0 dole levo; vid = strana sa koje se gleda
function konturaPloce(x, vid) {
    const f = x.p[0]; if (!f || f.length < 3) return null; let n = normala(f); if (skal(n, vid) < 0) n = n.map(v => -v);
    let v = Math.abs(n[2]) < 0.7 ? jed(razl([0, 0, 1], n.map(q => q * n[2]))) : null;
    if (!v) { let naj = [0, 0, 0]; f.forEach((a, i) => { const e = razl(f[(i + 1) % f.length], a); if (duz(e) > duz(naj) * 1.01) naj = e; }); const L = f.length > 8 && duz(naj) < 8 ? [1, 0, 0] : naj; const u0 = jed(razl(L, n.map(q => q * skal(L, n)))); v = vek(n, u0); }   // ležeći deo: najduža prava ivica vodoravno
    const u = vek(v, n), u2 = q => [skal(q, u) * 10, skal(q, v) * 10], sp = prepoznajLukove(f.map(u2)), ot = (x.r || []).map(l => prepoznajLukove(l.map(u2)));
    if (!sp.krug && !sp.delovi.length) return null; const o = okvirK(sp), pom = k => sredi(pomeri(k, -o[0], -o[1]));
    return { spolja: pom(sp), kriva: jeKriva(f.map(u2)), otvori: ot.map(pom).sort((a, b) => okvirK(a)[0] - okvirK(b)[0]), W: r1(o[2] - o[0]), H: r1(o[3] - o[1]) };
}
// svi delovi projekta za CNC: oni sa lukom ili otvorom, i uz njih sva ogledala i leđa ogledala. kljuc(d) = isti ključ kao u skici
export function cncOblici(p, kljuc) {
    const red = (p.skice && p.skice.p3) || []; if (!red.length) return []; const deo = new Map(), ost = new Map(); for (const d of p.delovi || []) { const k = kljuc(d); if (d.bezKroja) continue; if (!deo.has(k)) deo.set(k, d); ost.set(k, (ost.get(k) || 0) + (Number(d.kol) || 1)); }
    const van = new Set(); for (const d of p.izostavljeni || []) { const k = kljuc(d), deb = d.debljina * 10; if (deo.has(k) || deb < 2.5 || deb > 40 || Math.min(d.duzina, d.sirina) < 10) continue; van.add(k); deo.set(k, d); ost.set(k, Number(d.kol) || 1); }   // kružna ploča bez dezena iz ponude nije u krojnoj listi, ali nacrt za nju postoji
    const l = red.filter(x => { const m = String(x.k).split("|").slice(1).map(Number); if (!deo.has(x.k) || !(x.p || [])[0] || m[2] > 60 || m[1] < 50 || !(ost.get(x.k) > 0)) return false; ost.set(x.k, ost.get(x.k) - 1); return true; });   // cevi, ručke i nogice nisu ploče; obrisani komadi se ne broje
    const og = l.filter(x => JE_OGLEDALO.test(x.mat || "")).map(x => ({ x, c: sredina(x.p[0]), n: normala(x.p[0]) }));
    const vid = x => { const c = sredina(x.p.flat()), n = normala(x.p[0]), jeO = JE_OGLEDALO.test(x.mat || ""); let naj = null;   // vidljiva strana: ogledalo gleda od svojih leđa, leđa ka ogledalu
        for (const y of jeO ? l.filter(q => !JE_OGLEDALO.test(q.mat || "")).map(q => ({ x: q, c: sredina(q.p.flat()), n: normala(q.p[0]) })) : og) { if (y.x === x || Math.abs(skal(n, y.n)) < 0.99) continue; const d = razl(y.c, c), h = skal(d, n), bok = duz(razl(d, n.map(q => q * h))); if (Math.abs(h) < 6 && Math.abs(h) > 0.05 && bok < 60 && (!naj || Math.abs(h) < Math.abs(naj.h))) naj = { h }; }
        if (naj) return n.map(q => q * Math.sign(naj.h) * (jeO ? -1 : 1)); return Math.abs(n[2]) > 0.7 ? [0, 0, 1] : Math.abs(n[1]) > 0.05 ? [0, -1, 0] : [1, 0, 0]; };
    const svi = l.map(x => { try { return { x, k: konturaPloce(x, vid(x)) }; } catch (e) { return { x, k: null }; } }).filter(q => q.k), zaCnc = q => q.k.kriva || imaLuk(q.k.spolja) || q.k.otvori.length > 0;
    const m = new Map();
    for (const { x, k } of svi.filter(q => zaCnc(q) || (!van.has(q.x.k) && imeOgledala(q.x)))) {   // svako ogledalo i leđa ogledala, i kad su ravni
        const d = deo.get(x.k), db = String(x.k).split("|").map(Number)[3], potpis = s => s.krug ? ["K", ...s.krug.c, s.krug.r].map(v => typeof v === "number" ? Math.round(v * 5) : v) : s.delovi.map(q => [q.t, ...q.a, q.r || 0].map(v => typeof v === "number" ? Math.round(v * 5) : v)), kl = JSON.stringify([d.naziv, d.materijal, db, potpis(k.spolja), k.otvori.map(potpis)]);
        const q = m.get(kl) || { ...k, naziv: d.naziv, element: new Set(), materijal: d.materijal || "", deb: r1(d.debljina * 10), ogledalo: JE_OGLEDALO.test(x.mat || d.materijal || ""), uzOgledalo: imeOgledala(x), van: van.has(x.k), slobodna: k.kriva && !imaLuk(k.spolja), lista: [r1(d.duzina * 10), r1(d.sirina * 10)], kom: 0 };
        q.kom++; if (d.element) q.element.add(d.element); m.set(kl, q);
    }
    return [...m.values()].sort((a, b) => b.ogledalo - a.ogledalo || b.uzOgledalo - a.uzOgledalo || a.naziv.localeCompare(b.naziv, "sr", { numeric: true })).map((q, i) => ({ ...q, element: [...q.element], oznaka: "C" + (i + 1),
        manje: Math.max(q.W, q.H) - Math.max(...q.lista) > 0.6 || Math.min(q.W, q.H) - Math.min(...q.lista) > 0.6 }));   // krojna lista ima manju meru od stvarnog kruga (stari dodatak je merio duži umesto luka)
}
const tacke = (q) => { let br = 0; return [q.spolja, ...q.otvori].map((k, i) => ({ k, ime: i ? `Otvor ${i}` : "Spoljna kontura", t: k.krug ? [] : k.delovi.map(s => ({ ...s, br: ++br })) })); };
// tabela za ručni unos: [oznaka, X, Y, sledeća linija]
export function redoviOblika(q) {
    return tacke(q).flatMap(({ k, ime, t }) => k.krug ? [[ime, tx(k.krug.c[0]), tx(k.krug.c[1]), `CEO KRUG: centar X ${tx(k.krug.c[0])} Y ${tx(k.krug.c[1])}, R ${tx(k.krug.r)} (prečnik ${tx(2 * k.krug.r)})`]]
        : t.map((s, i) => [(i ? "" : ime + " · ") + "T" + s.br, tx(s.a[0]), tx(s.a[1]), (s.t === "A" ? `LUK do T${t[(i + 1) % t.length].br}: R ${tx(s.r)}, centar X ${tx(s.c[0])} Y ${tx(s.c[1])}, ${s.kut > 0 ? "suprotno od kazaljke (G3)" : "u smeru kazaljke (G2)"}` : `prava do T${t[(i + 1) % t.length].br}, ${tx(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]))} mm`)]));
}
export function crtezOblika(q) {
    const s = document.createElementNS(NS, "svg"), M = Math.max(q.W, q.H), f = M / 42, L = f * 6, G = f * 3, W = q.W + L + f * 5, H = q.H + G + f * 6; s.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const el = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); if (txt != null) e.textContent = txt; s.append(e); }, X = x => L + x, Y = y => G + q.H - y, C = "#000", sw = f / 22;
    const li = (x1, y1, x2, y2, a = {}) => el("line", { x1, y1, x2, y2, stroke: C, "stroke-width": sw, ...a }), T = (x, y, t, a = {}) => el("text", { x, y, "font-size": f, "font-family": "Arial,sans-serif", fill: C, "text-anchor": "middle", stroke: "#fff", "stroke-width": f / 5, "paint-order": "stroke", ...a }, t);
    el("rect", { x: 0, y: 0, width: W, height: H, fill: "#fff" });
    const put = k => k.krug ? `M${X(k.krug.c[0] - k.krug.r)} ${Y(k.krug.c[1])}a${k.krug.r} ${k.krug.r} 0 1 0 ${2 * k.krug.r} 0a${k.krug.r} ${k.krug.r} 0 1 0 ${-2 * k.krug.r} 0Z` : `M${X(k.delovi[0].a[0])} ${Y(k.delovi[0].a[1])}` + k.delovi.map(d => d.t === "A" ? `A${d.r} ${d.r} 0 ${Math.abs(d.kut) > Math.PI ? 1 : 0} ${d.kut > 0 ? 0 : 1} ${X(d.b[0])} ${Y(d.b[1])}` : `L${X(d.b[0])} ${Y(d.b[1])}`).join("") + "Z";
    el("path", { d: [q.spolja, ...q.otvori].map(put).join(""), fill: "#fff", "fill-rule": "evenodd", stroke: C, "stroke-width": sw * 3 });
    const krst = c => { const k = f * 0.7; li(X(c[0]) - k, Y(c[1]), X(c[0]) + k, Y(c[1])); li(X(c[0]), Y(c[1]) - k, X(c[0]), Y(c[1]) + k); }, sred = [q.W / 2, q.H / 2], zauzeto = [];
    const opis = (x, y, t, a = {}) => { while (zauzeto.some(z => Math.abs(z[0] - x) < f * (t.length + z[2]) * 0.28 && Math.abs(z[1] - y) < f * 1.05)) y += f * 1.1; zauzeto.push([x, y, t.length]); T(x, y, t, a); };
    for (const { k, t } of tacke(q)) {
        if (k.krug) { const { c, r } = k.krug, u = -Math.PI / 4; krst(c); li(X(c[0]), Y(c[1]), X(c[0] + r * Math.cos(u)), Y(c[1] + r * Math.sin(u)), { "stroke-dasharray": `${f / 3} ${f / 5}` }); { const sp = k === q.spolja && q.otvori.length, uz = r * 0.72; opis(X(c[0] + (sp ? uz * Math.cos(u) : 0)), Y(c[1] + (sp ? uz * Math.sin(u) : 0)) - (sp ? 0 : Math.max(f * 1.1, k === q.spolja ? 0 : Math.min(r, f * 3) + f * 0.6)), `R ${tx(r)}  Ø ${tx(2 * r)}`, { "font-weight": 700 }); } if (k !== q.spolja) opis(X(c[0]), Y(c[1]) + Math.max(f * 1.9, Math.min(r, f * 3) + f * 1.3), `X ${tx(c[0])}  Y ${tx(c[1])}`); continue; }
        for (const d of t) { const m = d.a, v = jed([m[0] - sred[0], m[1] - sred[1]]), un = k === q.spolja ? -1 : 1; el("circle", { cx: X(m[0]), cy: Y(m[1]), r: f / 5, fill: C }); opis(X(m[0] + un * (Math.abs(v[0]) < 0.05 ? 0 : Math.sign(v[0])) * f * 1.4), Y(m[1] + un * (Math.abs(v[1]) < 0.05 ? 0 : Math.sign(v[1])) * f * 1.3) + f * 0.35, "T" + d.br, { "font-size": f * 0.85 });
            if (d.t === "A") { const u = Math.atan2(d.a[1] - d.c[1], d.a[0] - d.c[0]) + d.kut / 2, q1 = [d.c[0] + d.r * Math.cos(u), d.c[1] + d.r * Math.sin(u)], uk = Math.min(d.r, M * 0.16), q0 = [q1[0] - uk * Math.cos(u), q1[1] - uk * Math.sin(u)]; li(X(q0[0]), Y(q0[1]), X(q1[0]), Y(q1[1]), { "stroke-dasharray": `${f / 3} ${f / 5}` }); if (d.c[0] >= 0 && d.c[0] <= q.W && d.c[1] >= 0 && d.c[1] <= q.H) krst(d.c); opis(X(q0[0]), Y(q0[1]) + f * 0.35, `R ${tx(d.r)}`, { "font-weight": 700 }); } }
    }
    const yk = Y(0) + f * 3, xk = X(0) - f * 3, c = f / 3; li(X(0), yk, X(q.W), yk); li(X(0), Y(0) + f / 2, X(0), yk + c); li(X(q.W), Y(0) + f / 2, X(q.W), yk + c); T(X(q.W / 2), yk + f * 1.3, tx(q.W), { "font-size": f * 1.2 });
    li(xk, Y(0), xk, Y(q.H)); li(X(0) - f / 2, Y(0), xk - c, Y(0)); li(X(0) - f / 2, Y(q.H), xk - c, Y(q.H)); T(xk - f * 0.5, Y(q.H / 2), tx(q.H), { "font-size": f * 1.2, transform: `rotate(-90 ${xk - f * 0.5} ${Y(q.H / 2)})` });
    li(X(0), Y(0), X(0) + f * 2, Y(0), { "stroke-width": sw * 4 }); li(X(0), Y(0), X(0), Y(0) - f * 2, { "stroke-width": sw * 4 }); T(X(0) - f * 1.2, Y(0) + f * 1.4, "0,0", { "font-weight": 700 });
    return s;
}
// DXF R12 u mm: pravi lukovi i krugovi; svaki oblik jednom, jedan pored drugog. Slojevi: KONTURA (spolja), OTVOR (iznutra), TEKST (samo opis)
export function dxfOblika(lista) {
    const o = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "4", "0", "ENDSEC", "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", "3"], br = v => String(Math.round(v * 100) / 100 + 0);
    for (const [n, b] of [["KONTURA", 7], ["OTVOR", 1], ["TEKST", 3]]) o.push("0", "LAYER", "2", n, "70", "0", "62", String(b), "6", "CONTINUOUS");
    o.push("0", "ENDTAB", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES"); let x0 = 0;
    const ascii = t => t.replace(/đ/g, "dj").replace(/Đ/g, "Dj").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "-");
    for (const q of lista) {
        [q.spolja, ...q.otvori].forEach((k, i) => { const sl = i ? "OTVOR" : "KONTURA";
            if (k.krug) { o.push("0", "CIRCLE", "8", sl, "10", br(x0 + k.krug.c[0]), "20", br(k.krug.c[1]), "30", "0", "40", br(k.krug.r)); return; }
            o.push("0", "POLYLINE", "8", sl, "66", "1", "10", "0", "20", "0", "30", "0", "70", "1");
            for (const s of k.delovi) o.push("0", "VERTEX", "8", sl, "10", br(x0 + s.a[0]), "20", br(s.a[1]), "30", "0", ...(s.t === "A" ? ["42", String(Math.round(Math.tan(s.kut / 4) * 1e8) / 1e8)] : []));
            o.push("0", "SEQEND", "8", sl); });
        o.push("0", "TEXT", "8", "TEKST", "10", br(x0), "20", "-40", "30", "0", "40", "20", "1", ascii(`${q.oznaka} ${q.naziv} ${q.W}x${q.H} deb. ${q.deb} - ${q.kom} kom`)); x0 += Math.ceil(q.W) + 250;
    }
    o.push("0", "ENDSEC", "0", "EOF"); return o.join("\r\n") + "\r\n";
}
