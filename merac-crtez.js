// Crteži uz merenje (merac.js): soba spreda ili odozgo, crvena linija = šta se meri, žute strelice = odakle i dokle.
// Svaki crtež se pravi po stvarnim merama i elementima zida. M = računica iz merenje/index.html.
const ZID = "#28498f", STRANA = "#1a3470", LIN = "#AFC6FF", ZUTA = "#FFC629", CRV = "#ff5b52", POD = "#8d7450", TAMNO = "#17202E", PLOC = "#9fc6d9";
const el = (t, a, u = "") => `<${t} ${Object.entries(a).filter(([, v]) => v != null).map(([k, v]) => `${k}="${typeof v === "number" ? Math.round(v * 10) / 10 : v}"`).join(" ")}>${u}</${t}>`;
const pr = (x, y, w, h, f, o = {}) => el("rect", { x, y, width: Math.max(w, 0), height: Math.max(h, 0), fill: f, ...o });
const ln = (x1, y1, x2, y2, b = LIN, w = 2, o = {}) => el("line", { x1, y1, x2, y2, stroke: b, "stroke-width": w, "stroke-linecap": "round", ...o });
const pg = (t, f, o = {}) => el("polygon", { points: t.map(q => q.map(v => Math.round(v * 10) / 10).join(",")).join(" "), fill: f, ...o });
const tx = (x, y, s, o = {}) => el("text", { x, y, "font-size": 12, "font-weight": 700, fill: "#fff", "text-anchor": "middle", ...o }, s);
const u = (v, a, b) => Math.max(a, Math.min(b, v));
const slika = (s, opis, z = 1) => `<svg viewBox="0 0 ${350 * z} ${250 * z}" class="merac-crtez" role="img" aria-label="${opis.replace(/[<>"&]/g, "")}">${pr(0, 0, 350 * z, 250 * z, "#0B1C45", { rx: 14 })}${s}</svg>`;

// veliki crtež (28.12.): tamnoplav kao cela aplikacija, prave debljine zidova i kote spolja
const OSN = { LIN, ZUTA, TAMNO, POD, ZID, STRANA }, BELO = { ...OSN, POD: "#24458c" }, PAPIR = "#0B1C45", PLAVO = "#7cc4ff", SIVO = "#B9CCF2";
const oreol = { stroke: PAPIR, "stroke-width": 3, "paint-order": "stroke", "stroke-linejoin": "round" };
const list = (s, opis, w, h, a = "") => `<svg viewBox="0 0 ${w} ${h}" class="merac-crtez belo" role="img" aria-label="${opis}" ${a}>${s}</svg>`;
// kota sa strelicama; b i c su tačke na slici, tekst stoji na sredini
function kota(b, c, t, { fs = 9, boja = SIVO, isp = false } = {}) {
    const D = Math.hypot(c[0] - b[0], c[1] - b[1]); if (D < 3) return ""; const e = [(c[0] - b[0]) / D, (c[1] - b[1]) / D], n = [-e[1], e[0]], sir = t.length * fs * .58 + 4, staje = D > sir + 12, vrh = (q, k) => pg([q, [q[0] + e[0] * 5 * k + n[0] * 1.9, q[1] + e[1] * 5 * k + n[1] * 1.9], [q[0] + e[0] * 5 * k - n[0] * 1.9, q[1] + e[1] * 5 * k - n[1] * 1.9]], boja);
    let ug = Math.atan2(e[1], e[0]) * 180 / Math.PI; if (ug > 90.5) ug -= 180; else if (ug < -89.5) ug += 180; const m = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], crt = q => ln(q[0] - n[0] * 4, q[1] - n[1] * 4, q[0] + n[0] * 4, q[1] + n[1] * 4, boja, .8);
    return ln(b[0], b[1], c[0], c[1], boja, .8, isp ? { "stroke-dasharray": "3 3" } : {}) + crt(b) + crt(c) + (D > 13 ? vrh(b, 1) + vrh(c, -1) : "") + (D < sir * .6 ? "" : `<g transform="translate(${m[0]} ${m[1]}) rotate(${ug})">${tx(0, fs * .35, t, { "font-size": staje ? fs : fs * .85, fill: "#fff", ...oreol })}</g>`);
}

// natpis + strelica koja pokazuje tačno mesto
function strelica(px, py, tekst, x, y) {
    const w = tekst.length * 6.7 + 20; px = u(px, w / 2 + 3, 347 - w / 2); py = u(py, 14, 238);
    const dole = y > py, sx = u(x, px - w / 2 + 12, px + w / 2 - 12), sy = py + (dole ? 11 : -11), dx = x - sx, kx = Math.abs(dx) > 14 ? x : x + (x > 175 ? -16 : 16), ky = sy + (y - sy) * 0.35;
    const a = Math.atan2(y - ky, x - kx), vx = x - Math.cos(a) * 5, vy = y - Math.sin(a) * 5, bx = vx - Math.cos(a) * 9, by = vy - Math.sin(a) * 9;
    return `<g class="strelica"><path d="M${sx} ${sy}Q${kx} ${ky} ${bx} ${by}" fill="none" stroke="${ZUTA}" stroke-width="4.5" stroke-linecap="round"/><path transform="translate(${vx} ${vy}) rotate(${a * 180 / Math.PI})" d="M0 0L-13 -7L-13 7Z" fill="${ZUTA}"/>${pr(px - w / 2, py - 12, w, 23, ZUTA, { rx: 11.5 })}${tx(px, py + 4, tekst, { fill: TAMNO })}</g>`;
}
const zrak = (x1, y1, x2, y2) => ln(x1, y1, x2, y2, CRV, 3, { class: "zrak", "stroke-dasharray": "7 5" });
const mera = (x1, y1, x2, y2) => { const d = Math.hypot(x2 - x1, y2 - y1) || 1, a = (y2 - y1) / d * 8, b = -(x2 - x1) / d * 8; return ln(x1, y1, x2, y2, CRV, 3) + ln(x1 - a, y1 - b, x1 + a, y1 + b, CRV, 3) + ln(x2 - a, y2 - b, x2 + a, y2 + b, CRV, 3); };
const laser = (x, y, ug) => `<g transform="translate(${x} ${y}) rotate(${ug})">${pr(0, -9, 34, 18, "#1d6fa8", { rx: 4, stroke: "#fff", "stroke-width": 1.4 })}${pr(5, -5.5, 14, 11, "#d9f0d0", { rx: 1.5 })}<circle cx="27" cy="0" r="3" fill="${CRV}"/></g>`;

// ---------- pogled spreda ----------
const L0 = 58, D0 = 292, G0 = 32, P0 = 178;
function soba(M, w) {
    const r = M.rz(w), W = Math.max(r.W0, 1), H = Math.max(r.H, 1), X = v => L0 + (D0 - L0) * u(v / W, 0, 1), Y = v => P0 - (P0 - G0) * u(v / H, 0, 1), lev = M.zatv(w, "L"), des = M.zatv(w, "R");
    let s = pg([[L0, P0], [D0, P0], [350, 250], [0, 250]], POD) + pr(L0, G0, D0 - L0, P0 - G0, ZID);
    if (lev) s += pg([[0, 0], [L0, G0], [L0, P0], [0, 250]], STRANA) + ln(0, 0, L0, G0) + ln(L0, P0, 0, 250); else s += pg([[0, 250], [0, P0], [L0, P0]], POD);
    if (des) s += pg([[350, 0], [D0, G0], [D0, P0], [350, 250]], STRANA) + ln(350, 0, D0, G0) + ln(D0, P0, 350, 250); else s += pg([[350, 250], [350, P0], [D0, P0]], POD);
    if (r.t) s += pg([[X(r.X1), Y(r.P1L)], [X(r.X2), Y(r.P1R)], [X(r.X2), Y(r.P2R)], [X(r.X1), Y(r.P2L)]], PLOC, { opacity: .75 });
    s += pr(L0, G0, D0 - L0, P0 - G0, "none", { stroke: LIN, "stroke-width": 1.8 });
    return { s, X, Y, W, H, r, lev, des };
}
export function znakElementa(tip, x, y, w, h, cilj) {
    const o = { stroke: cilj ? ZUTA : LIN, "stroke-width": cilj ? 3 : 1.4 }, cx = x + w / 2, cy = y + h / 2, m = Math.min(w, h);
    if (/^(uticnica|duo|trofazna|tv|prekidac)$/.test(tip)) return pr(x, y, w, h, "#fff", { ...o, rx: 3 }) + `<circle cx="${cx}" cy="${cy}" r="${m * .3}" fill="${tip === "trofazna" ? "#c0392b" : "#cfd6e2"}"/>`;
    if (tip === "prozor") return pr(x, y, w, h, "#bfe0f0", o) + ln(cx, y, cx, y + h, "#fff", 2) + ln(x, cy, x + w, cy, "#fff", 2);
    if (tip === "vrata") return pr(x, y, w, h, "#b98a4a", o) + `<circle cx="${x + w * .85}" cy="${cy}" r="2.4" fill="#fff"/>`;
    if (tip === "otvorz" || tip === "nisa") return pr(x, y, w, h, "#0B1C45", o);
    if (tip === "voda") return pr(x, y, w, h, "#1d8a99", { ...o, "fill-opacity": .35 }) + `<circle cx="${x + w * .25}" cy="${cy - h * .15}" r="${m * .13}" fill="#e05a4a"/><circle cx="${x + w * .75}" cy="${cy - h * .15}" r="${m * .13}" fill="#4f9be0"/><circle cx="${cx}" cy="${cy + h * .22}" r="${m * .17}" fill="#cfd6e2"/>`;
    if (tip === "aspirator") return `<circle cx="${cx}" cy="${cy}" r="${m / 2}" fill="#6b7280" stroke="${o.stroke}" stroke-width="${o["stroke-width"]}"/>`;
    return pr(x, y, w, h, { led: "#f5c542", gas: "#d08a00", bojler: "#dfe8ef", radijator: "#dfe8ef", zidic: "#c7d3ea" }[tip] || "#a59d92", o);
}
// druga ivica još nije izmerena: crta se verovatna veličina, da se vidi šta se meri
function okvir(M, e, a) {
    const b = { ...M.el(e) }, k = e.k, prazna = q => k[q] && !k[q].m.length, sir = { prozor: 1200, vrata: 900, otvorz: 900, stub: 350, radijator: 900, bojler: 450, nisa: 700 }[e.tip] || 350, vis = { prozor: 1200, radijator: 600, bojler: 800, nisa: 900 }[e.tip] || 300;
    if (prazna("R") && k.L && k.L.m.length && b.x2 - b.x1 < sir) { b.x2 = Math.min(a.W, b.x1 + sir); }
    if (prazna("G") && k.D && k.D.m.length && b.y2 - b.y1 < vis) { b.y2 = Math.min(a.H, b.y1 + vis); }
    b.cx = (b.x1 + b.x2) / 2; b.cy = (b.y1 + b.y2) / 2; return b;
}
function elementi(M, S, a, cilj) {
    return M.S().elementi.filter(e => e.zid === S).map(e => {
        const da = e.id === cilj, b = da ? okvir(M, e, a) : M.el(e);
        if (M.T[e.tip].vrsta === "kosina") { const h = q => a.r.H && u((M.val({ k: e.k[q], d: { p: "min" } }) - M.S().pod), 0, a.H); return pg([[a.X(b.x1), a.Y(h("H1"))], [a.X(b.x2), a.Y(h("H2"))], [a.X(b.x2), a.Y(a.H)], [a.X(b.x1), a.Y(a.H)]], STRANA, { stroke: da ? ZUTA : LIN, "stroke-width": da ? 3 : 1.4 }); }
        let x = a.X(b.x1), w = a.X(b.x2) - x, y = a.Y(b.y2), h = a.Y(b.y1) - y; const naj = da ? 22 : 11;
        if (w < naj) { x -= (naj - w) / 2; w = naj; } if (h < naj) { y -= (naj - h) / 2; h = naj; }
        return znakElementa(e.tip, u(x, L0, D0 - w), u(y, G0, P0 - h), w, h, da);
    }).join("");
}
// mera levo-desno na visini y (px)
function vodoravno(x1, x2, y, t1, t2, uz, desno) {
    let s = "";
    if (uz && Math.abs(x2 - x1) > 70) s = zrak(x1, y, x2, y) + laser(desno ? x1 : x1 + 1, y, desno ? 180 : 0); else s = mera(x1, y, x2, y);
    const gore = y > 105, a = gore ? -78 : 78, b = gore ? -46 : 46, sm = desno ? -1 : 1;
    return s + strelica(x1 + 62 * sm, y + a, t1, x1 + (uz ? 14 : 0) * sm, y + (gore ? -11 : 11)) + strelica(Math.abs(x2 - x1) < 70 ? x2 + 70 * sm : x2 - 44 * sm, y + b, t2, x2, y + (gore ? -11 : 11));
}
// mera odozdo nagore na mestu x (px)
function uspravno(x, y1, y2, t1, t2, uz) {
    const kratko = y1 - y2 < 70, s = uz && !kratko ? zrak(x, y1, x, y2) + laser(x, y1, -90) : mera(x, y1, x, y2), st = x > 150 ? -1 : 1, st2 = Math.abs(x - 175) < 60 ? -st : st;
    return s + strelica(x + 88 * st, kratko ? y1 + 38 : y1 - 34, t1, x + 9 * st, y1 - (uz ? 8 : 1)) + strelica(x + 86 * st2, kratko ? y2 - 36 : y2 + 40, t2, x + 8 * st2, y2 + (kratko ? -1 : 3));
}

// mera od plafona nadole
function nadole(x, y1, y2, t1, t2) {
    const kratko = y2 - y1 < 70, st = x > 150 ? -1 : 1, st2 = Math.abs(x - 175) < 60 ? -st : st;
    return mera(x, y1, x, y2) + strelica(x + 88 * st, kratko ? 14 : y1 + 34, t1, x + 9 * st, y1 + 1) + strelica(x + 86 * st2, kratko ? y2 + 38 : y2 - 40, t2, x + 8 * st2, y2 + (kratko ? 1 : -3));
}

// ---------- pogled odozgo ----------
const odozgo = s => s + tx(175, 243, "pogled odozgo", { fill: "#B9CCF2", "font-weight": 500 });
const debeo = d => `<path d="${d}" fill="none" stroke="${LIN}" stroke-width="10" stroke-linejoin="miter"/>`;
function dubina(tip, uZid, t1, t2, ime) {                              // koliko nešto izlazi iz zida ili ulazi u njega
    let s = pr(20, 40, 310, 34, ZID, { stroke: LIN, "stroke-width": 1.8 }) + pr(20, 74, 310, 150, POD, { opacity: .55 });
    if (uZid) { s += pr(125, uZid === "nisa" ? 48 : 40, 100, uZid === "nisa" ? 26 : 34, "#0B1C45", { stroke: ZUTA, "stroke-width": 2.5 }); if (uZid === "prozor") s += pr(125, 44, 100, 7, "#bfe0f0"); const g = uZid === "nisa" ? 48 : uZid === "prozor" ? 51 : 40; s += mera(175, 74, 175, g) + strelica(255, 125, t1, 180, 78) + strelica(80, 18, t2, 169, g); }
    else s += pr(110, 74, 100, 66, tip === "zidic" || tip === "stub" ? "#a59d92" : "#cfd6e2", { stroke: ZUTA, "stroke-width": 2.5 }) + tx(160, 111, ime, { fill: TAMNO, "font-size": 11 }) + mera(232, 74, 232, 140) + strelica(276, 24, t1, 238, 74) + strelica(262, 186, t2, 236, 143);
    return odozgo(s);
}
const debljina = (t, a, b) => pr(135, 30, 80, 180, ZID, { stroke: LIN, "stroke-width": 1.8 }) + (b ? pr(215, 30, 26, 180, PLOC, { stroke: ZUTA, "stroke-width": 2 }) + ln(110, 120, 211, 120, CRV, 0) + mera(215, 120, 241, 120) + strelica(108, 62, a, 214, 112) + strelica(286, 176, b, 243, 127) : mera(135, 120, 215, 120) + strelica(70, 62, a, 134, 112) + strelica(284, 176, t, 217, 127));

// ---------- koji crtež ide uz koju meru ----------
// mere zida i pločica oko crteža, da se pri unosu vidi gde šta treba da bude (korisnik 25.12.)
function mereZida(a) {
    const r = a.r, H = r.H, br = v => String(Math.round(v)), o = { "font-size": 9, fill: "#DCE7FF", "font-weight": 600 }, crt = (x, y) => ln(x - 2.5, y + 2.5, x + 2.5, y - 2.5, LIN, 1.2), ok = v => v > 0 && isFinite(v);
    let h = ln(L0, G0 - 7, D0, G0 - 7, LIN, .9) + crt(L0, G0 - 7) + crt(D0, G0 - 7) + tx(175, G0 - 11, "zid " + br(r.W0), o);
    const st = (x, y1, y2, t, sx) => ln(x, y1, x, y2, LIN, .9) + crt(x, y1) + crt(x, y2) + tx(x + sx, (y1 + y2) / 2 + 3, t, o);
    h += st(L0 - 7, G0, P0, br(H), -14);
    if (r.t && ok(r.P2L - r.P1L)) { const p1 = u(a.Y(r.P1L), G0, P0), p2 = u(a.Y(r.P2L), G0, P0); if (P0 - p1 > 1) h += st(D0 + 7, p1, P0, br(r.P1L), 14); h += st(D0 + 7, p2, p1, br(r.P2L - r.P1L), 14); if (p2 - G0 > 1) h += st(D0 + 7, G0, p2, br(H - r.P2L), 14); }
    return h;
}
// već unete mere ostalih stvari na zidu (i ove koja se unosi) ostaju ispisane na crtežu
function mereUnete(M, w, a, x, sada) {
    const o = { "font-size": 8, fill: "#fff", "font-weight": 700, stroke: "#1B3A7A", "stroke-width": 2.4, "paint-order": "stroke" }, br = v => String(Math.round(v)), zauzeto = [];
    const natpis = (px, py, t) => { const sir = t.length * 4.8; px = u(px, L0 + sir / 2 + 2, D0 - sir / 2 - 2); for (let i = 0; i < 6 && zauzeto.some(q => Math.abs(q[0] - px) < (q[2] + sir) / 2 + 1 && Math.abs(q[1] - py) < 8); i++) py += py > (G0 + P0) / 2 ? -8.5 : 8.5; zauzeto.push([px, py, sir]); return tx(px, py, t, o); };
    return M.S().elementi.filter(e => e.zid === w && M.T[e.tip].vrsta !== "kosina").map(e => {
        const b = M.el(e), k = e.k, ima = q => k[q] && k[q].m.length && !k[q].drag && !(e.id === x.e && q === sada), ds = e.od === "desni", cx = (b.x1 + b.x2) / 2, cy = (b.y1 + b.y2) / 2; let h = "";
        const xi = ima("X") ? cx : ds ? (ima("R") ? b.x2 : ima("L") ? b.x1 : null) : ima("L") ? b.x1 : ima("R") ? b.x2 : null, yi = ima("Y") ? cy : e.gore ? (ima("G") ? b.y2 : ima("D") ? b.y1 : null) : ima("D") ? b.y1 : ima("G") ? b.y2 : null, l = (x1, y1, x2, y2) => ln(x1, y1, x2, y2, "#DCE7FF", .9, { "stroke-dasharray": "3 2" });
        if (xi != null) { const p = a.X(xi), y = a.Y(cy), z = ds ? D0 : L0; h += l(z, y, p, y) + natpis(p + (ds ? 13 : -13), y - 3, br(ds ? a.W - xi : xi)); }
        if (yi != null) { const p = a.X(cx), y = a.Y(yi), z = e.gore ? G0 : P0; h += l(p, z, p, y) + natpis(p + 13, y + (e.gore ? -5 : 11), br(e.gore ? a.H - yi : yi)); }
        if (e.id !== x.e && a.X(b.x2) - a.X(b.x1) > 42 && ima("L") && ima("R") && ima("D") && ima("G")) h += natpis(a.X(cx), a.Y(cy) + 3, `${br(b.x2 - b.x1)}×${br(b.y2 - b.y1)}`);
        return h;
    }).join("");
}
export function crtezMere(M, x, spreda = false) {
    const n = x.p.split("."), z = n[n.length - 1], S = M.S(), e = x.e ? M.nadji(x.e) : null, w = x.w, od = d => d === "desni" ? "R" : "L";
    const kraj = (s, i) => M.zatv(w, s) ? `${i}. ${s === "L" ? "levi" : "desni"} zid` : `${i}. ${s === "L" ? "levi" : "desni"} kraj`;
    if (n[0] === "pr") {
        const pt = (S.prolaz.find(q => q.id === +n[1]) || {}).tip, dub = z === "d" || (pt === "hodnik");
        if (dub) return slika(odozgo(debeo("M60 30V220 M290 30V220") + pr(65, 30, 220, 190, POD, { opacity: .5 }) + (z === "d" ? mera(175, 34, 175, 216) + strelica(265, 60, "1. odavde", 181, 36) + strelica(90, 190, "2. dovde", 169, 214) : mera(66, 125, 284, 125) + strelica(120, 62, "1. odavde", 70, 116) + strelica(240, 190, "2. dovde", 281, 134))), x.d.ime);
        const s = pg([[0, 250], [70, 205], [280, 205], [350, 250]], POD) + pr(40, 18, 270, 187, ZID) + pr(115, 45, 120, 160, "#0B1C45", { stroke: ZUTA, "stroke-width": 3 });
        return slika(s + (/^v/.test(z) ? mera(175, 205, 175, 46) + strelica(265, 228, "1. od poda", 181, 203) + strelica(80, 34, "2. do vrha", 170, 48) : mera(117, 130, 233, 130) + strelica(72, 70, "1. odavde", 117, 121) + strelica(280, 185, "2. dovde", 234, 139)), x.d.ime);
    }
    if (n[0] === "ug") {
        const isto = M.baza(n[1]), a = isto || 600, b = isto || 800, bx = isto ? 190 : 210;
        return slika(odozgo(debeo("M70 215V35H320") + mera(76, 150, bx, 41) + ln(56, 35, 56, 150, ZUTA, 2) + ln(70, 21, bx, 21, ZUTA, 2) + tx(39, 128, `${a}`, { "font-size": 11, fill: ZUTA }) + tx(bx - 24, 15, `${b}`, { "font-size": 11, fill: ZUTA }) + `<circle cx="75" cy="150" r="6" fill="${ZUTA}"/><circle cx="${bx}" cy="40" r="6" fill="${ZUTA}"/>` + tx(40, 100, n[1][0], { "font-size": 20 }) + tx(260, 24, n[1][1], { "font-size": 20 }) + strelica(150, 200, `1. ${a} mm od ugla`, 80, 156) + strelica(270, 90, `2. ${b} mm od ugla`, bx + 5, 47) + tx(176, 116, "3. merite ovo", { fill: "#ffb3ae" })), "Kontrola ugla");
    }
    if (n[0] === "sob" || z === "debz") return slika(odozgo(debljina("2. druga strana", "1. jedna strana")), x.d.ime);
    if (z === "deb" || n[2] === "boc") return slika(tx(175, 20, "zid i pločica, presek", { fill: "#B9CCF2", "font-weight": 500 }) + debljina("", "1. od zida", "2. do lica pločice"), x.d.ime);
    if (z === "s600") return slika(odozgo(debeo("M40 215V35H310V215") + pr(45, 40, 260, 95, "#d2a964", { opacity: .75 }) + tx(175, 80, "radna ploča", { fill: TAMNO }) + ln(284, 42, 284, 143, LIN, 1.6) + tx(262, 118, "600", { fill: TAMNO }) + zrak(80, 146, 304, 146) + laser(46, 146, 0) + strelica(110, 205, kraj("L", 1), 60, 157) + strelica(232, 188, kraj("R", 2), 302, 153)), x.d.ime);
    if (z === "razmak") return slika(odozgo(debeo("M50 215V35H300V215") + mera(56, 200, 294, 200) + tx(30, 120, "A", { "font-size": 20 }) + tx(322, 120, "C", { "font-size": 20 }) + strelica(120, 130, "1. od zida A", 60, 192) + strelica(230, 100, "2. do zida C", 291, 191)), x.d.ime);
    const a = soba(M, w), osn = a.s + elementi(M, w, a, x.e) + (e ? mereZida(a) + mereUnete(M, w, a, x, z) : "");
    if (n[0] === "zid" && n[2] !== "pl") {
        const l = kraj("L", 1).replace("1. levi zid", "1. prislonite ovde"), d = kraj("R", 2).replace("2. desni zid", "2. uperite ovde");
        if (z === "sirina" && M.dz(w) && !spreda) return crtezPlana(M, { novi: w });
        if (z === "sirina") return slika(osn + vodoravno(L0, D0, a.r.t && M.postT(w, "L") + M.postT(w, "R") ? (a.Y(a.r.P1L) + a.Y(a.r.P2L)) / 2 : P0 - 14, l, d, true), x.d.ime);
        if (z === "iznad") return slika(osn + vodoravno(L0, D0, u(a.Y(a.r.P2L) - 14, G0 + 8, P0), l, d, true), x.d.ime);
        if (z === "kuhinja") return slika(osn + pr(L0, P0 - 45, (D0 - L0) * .7, 45, "#d2a964", { opacity: .8 }) + vodoravno(L0, L0 + (D0 - L0) * .7, P0 - 52, "1. levi ugao", "2. kraj kuhinje", false), x.d.ime);
        if (z === "visina") { const niz = M.dz(w) && M.dz(w).niz; return slika(osn + uspravno(175, P0, G0, "1. stavite na pod", niz ? "2. do vrha zidića" : "2. uperite gore", true), x.d.ime); }
    }
    if (n[2] === "pl") {
        const P = z.slice(0, 2), gore = z.endsWith("R"), px = gore ? D0 - 30 : L0 + 88;
        if (P === "P1" || P === "P2") return slika(osn + uspravno(px, P0, a.Y(P === "P1" ? a.r.P1L : a.r.P2L), "1. od poda", P === "P1" ? "2. donja ivica pločica" : "2. gornja ivica pločica", false), x.d.ime);
        const y = (a.Y(a.r.P1L) + a.Y(a.r.P2L)) / 2; return slika(osn + vodoravno(L0, a.X(P === "X1" ? Math.max(a.r.X1, a.W * .12) : Math.min(a.r.X2, a.W * .9)), y, "1. levi zid", P === "X1" ? "2. početak pločica" : "2. kraj pločica", false), x.d.ime);
    }
    if (!e) return slika(osn, x.d.ime);
    const b = okvir(M, e, a), t = M.T[e.tip], ds = e.od === "desni", x0 = ds ? D0 : L0, zid = ds ? "1. od desnog zida" : "1. od levog zida", cy = u(a.Y(b.cy), G0 + 12, P0 - 10), cx = u(a.X(b.cx), L0 + 10, D0 - 10);
    if (/^(duz|od1|od2)$/.test(z)) { const lv = e.smer === "levo", q = v => lv ? 350 - v : v, R = (x1, y1, x2, y2, f, o) => pr(Math.min(q(x1), q(x2)), y1, x2 - x1, y2 - y1, f, o);
        return slika(odozgo(debeo("M20 35H330") + R(60, 40, 115, 130, "#a59d92", { stroke: LIN }) + tx(q(87), 90, "stub", { fill: TAMNO }) + R(115, 75, 250, 100, "#c7d3ea", { stroke: ZUTA, "stroke-width": 2.5 }) + (z === "duz" ? mera(q(115), 115, q(250), 115) + strelica(q(90), 190, "1. od stuba", q(116), 123) + strelica(q(260), 170, "2. kraj zidića", q(249), 124) : mera(q(220), 40, q(220), z === "od1" ? 75 : 100) + strelica(q(290), 62, "1. od zida", q(224), 43) + strelica(q(200), 180, z === "od1" ? "2. bliža strana" : "2. dalja strana", q(220), z === "od1" ? 78 : 103))), x.d.ime); }
    if (z === "viri" || z === "dub") return slika(dubina(e.tip, t.vrsta === "otvor" ? (t.nisa ? "nisa" : e.tip === "prozor" ? "prozor" : "otvor") : null, "1. od zida", t.vrsta === "otvor" ? (t.nisa ? "2. do dna niše" : t.prazan ? "2. druga strana zida" : "2. do rama") : e.tip === "zidic" ? "2. kraj zidića" : "2. prednja strana", M.nazEl(e).split(" ")[0]), x.d.ime);
    if (z === "pre") return slika(osn + strelica(cx < 175 ? 270 : 80, 210, "prečnik cevi", cx, cy + 8), x.d.ime);
    if (z === "L" || z === "R" || z === "X") { const xc = a.X(z === "L" ? b.x1 : z === "R" ? b.x2 : b.cx), y = t.vrsta === "kosina" ? G0 + 60 : u(cy, G0 + 14, P0 - 8); return slika(osn + vodoravno(x0, xc, y, zid, z === "L" ? "2. do leve ivice" : z === "R" ? "2. do desne ivice" : "2. do sredine", false, ds), x.d.ime); }
    if (e.gore && /^(D|G|Y|H1|H2)$/.test(z)) { const jed = z === "D" && M.jedna(e), kos = z[0] === "H"; return slika(osn + nadole(kos ? u(a.X(z === "H1" ? b.x1 : b.x2), L0 + 8, D0 - 8) : z === "G" ? u(a.X(b.x1) - 6, L0 + 6, D0 - 6) : cx, G0, a.Y(kos ? M.val(x) - S.pod : z === "D" && !jed ? b.y1 : z === "Y" ? b.cy : b.y2), "1. od plafona", kos ? "2. do kosine" : z === "Y" ? "2. do sredine" : z === "G" || jed ? "2. do gornje ivice" : "2. do donje ivice"), x.d.ime); }
    if (z === "H1" || z === "H2") return slika(osn + uspravno(u(a.X(z === "H1" ? b.x1 : b.x2), L0 + 8, D0 - 8), P0, a.Y(M.val(x)), "1. od poda", "2. do kosine", false), x.d.ime);
    return slika(osn + uspravno(z === "D" ? cx : u(a.X(b.x1) - 6, L0 + 6, D0 - 6), P0, a.Y(z === "D" ? b.y1 : z === "G" ? b.y2 : b.cy), "1. od poda", z === "D" ? "2. do donje ivice" : z === "G" ? "2. do gornje ivice" : "2. do sredine", false), x.d.ime);
}

// prazan prostor sa svim što se meri (korak Slike dok još ništa nije izmereno)
export const crtezProstora = () => slika(pg([[L0, P0], [D0, P0], [350, 250], [0, 250]], POD) + pr(L0, G0, D0 - L0, P0 - G0, ZID, { stroke: LIN, "stroke-width": 1.8 }) + pg([[0, 0], [L0, G0], [L0, P0], [0, 250]], STRANA) + ln(0, 0, L0, G0) + ln(L0, P0, 0, 250) + pg([[350, 0], [D0, G0], [D0, P0], [350, 250]], STRANA) + ln(350, 0, D0, G0) + ln(D0, P0, 350, 250)
    + znakElementa("prozor", 190, 58, 66, 56) + znakElementa("uticnica", 104, 112, 13, 13) + znakElementa("voda", 128, 146, 30, 18) + zrak(L0, 134, D0, 134) + laser(L0, 134, 0) + mera(84, P0, 84, G0) + strelica(136, 62, "visina zida", 90, 92) + strelica(236, 206, "širina zida", 216, 137) + strelica(150, 96, "utičnice", 118, 114) + strelica(92, 208, "voda i odvod", 138, 167), "Šta se meri: širina i visina zida, prozor, utičnice, voda i odvod");

// ---------- pun zid ----------
// kratka strana k i sused d su jedan zid: d po dužini, k daje debljinu; T = četiri ugla tela odozgo. null = ne može (u istoj su ravni ili je kraća strana duža od 1000 mm)
export function teloZida(pl, w, n) {
    if (!pl[w] || !pl[n]) return null; const [k, d] = pl[w].r.W0 <= pl[n].r.W0 ? [w, n] : [n, w], a = pl[k], b = pl[d], W = a.r.W0, D = b.r.W0, kr = [a.O[0] + a.u[0] * W, a.O[1] + a.u[1] * W], raz = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), bk = [b.O[0] + b.u[0] * D, b.O[1] + b.u[1] * D];
    const smer = Math.min(raz(kr, b.O), raz(kr, bk)) <= Math.min(raz(a.O, b.O), raz(a.O, bk)) ? -1 : 1, t = smer * (a.u[0] * b.n[0] + a.u[1] * b.n[1]) * W; if (W > 1000 || Math.abs(t) < W * .5) return null;
    const v = [b.n[0] * t, b.n[1] * t]; return { k, d, t: Math.abs(t), H: b.r.H, T: [b.O, bk, [bk[0] + v[0], bk[1] + v[1]], [b.O[0] + v[0], b.O[1] + v[1]]] };
}
const tela = (M, pl, l) => M.spojSa ? l.filter(w => M.spojSa(w)).map(w => teloZida(pl, w, M.spojSa(w))).filter(Boolean) : [];

// stub i zidić su puno telo kao i zid (25.12.): { w, x1, x2, od, do, H }
const stubovi = (M, l, z) => ((z && z.elementi) || M.elementi || (M.S ? M.S().elementi.map(e => ({ ...M.el(e), zid: e.zid, tip: e.tip })) : [])).filter(e => (e.tip === "stub" || e.tip === "zidic") && l.includes(e.zid)).map(e => ({ w: e.zid, x1: e.x1, x2: e.x2, od: e.od_zida ?? e.od ?? 0, do: e.viri || 0, H: e.y2 })).filter(q => q.x2 - q.x1 > 1 && q.do - q.od > 1);

// zidići od 600 mm na krajevima zida „do zida“: { w, s, a, b, n, H }
export const DUB_ZIDICA = 600;
const bocni = (M, pl, l) => !M.krajZ ? [] : l.flatMap(w => ["L", "R"].filter(s => !M.sused(w, s) && M.krajZ(w, s) === "zid").map(s => { const p = pl[w], x = s === "L" ? 0 : p.r.W0, k = s === "L" ? 1 : -1, a = [p.O[0] + p.u[0] * x, p.O[1] + p.u[1] * x]; return { w, s, a, b: [a[0] + p.n[0] * DUB_ZIDICA, a[1] + p.n[1] * DUB_ZIDICA], n: [p.u[0] * k, p.u[1] * k], H: p.r.H }; }));
// ---------- plan stana odozgo ----------
// dodir na zid: naZid(w); krugovi sa „＋“: kraj zida { w, s } ili ugao { w, n }
const SIR_ZIDA = 13;                                                     // širina plave trake koja predstavlja zid (u njoj piše mera)
const SITNO = { uticnica: "#fff", duo: "#fff", prekidac: "#fff", tv: "#fff", trofazna: "#ffd9d4", led: "#f5c542", voda: "#8fe0ea", gas: "#ffc766", aspirator: "#cfd6e2", ventilacija: "#cfd6e2", bojler: "#dfe8ef", radijator: "#dfe8ef", tabla: "#ffe08a" };
const naPlanu = (M, l) => (M.elementi || (M.S ? M.S().elementi.map(e => ({ ...M.el(e), zid: e.zid, tip: e.tip, oznaka: e.oz, par: e.par })) : [])).filter(e => l.includes(e.zid) && !/^(stub|zidic|kosina|greda)$/.test(e.tip) && e.x2 >= e.x1);
// ime prostorije se vidi tek kad ga korisnik upiše
const imeSobe = (M, q) => { const id = q.id ?? +String(q.sifra || "").replace(/^SOBA-/, ""), i = (M.imena || (M.S && M.S().imena) || {})[id]; return i && q.ime ? String(q.ime).replace(/[<>&"]/g, "") : ""; };
export const crtezPlana = (M, o) => M.brzo ? M.brzo(() => plan2d(M, o)) : plan2d(M, o);
function plan2d(M, { plus = [], izabran = null, novi = null, zraci = null, izvor = null, cilj = null, cosak = null, zum = 1, odabran = null, opis = null, parovi = [], razmak = null, belo = false, kadar = [350, 250], rucke = [], pogled = null } = {}) {
    const { LIN, ZUTA, TAMNO, POD } = belo ? BELO : OSN, [K0, K1] = belo ? kadar : [350, 250];
    // zumirano (28.12.): crtež je veći, a trake, plusevi i slova ostaju iste veličine na ekranu; zid je sve tanja linija
    let SIR = SIR_ZIDA * Math.pow(zum, -.45); const KX = K0 * zum, KY = K1 * zum;
    const pl = M.plan(), l = M.lz().filter(w => pl[w]), t = l.flatMap(w => { const p = pl[w]; return [[p.O[0], p.O[1]], [p.O[0] + p.u[0] * p.r.W0, p.O[1] + p.u[1] * p.r.W0]]; }), bz = bocni(M, pl, l); t.push(...bz.map(q => q.b)); if (cosak && cosak.P) t.push(cosak.P); if (cosak && cosak.strane) t.push(...cosak.strane.map(q => q.P)); for (const q of M.prostorije()) if (!q.bezPoda) t.push(...q.tacke);
    const x0 = Math.min(...t.map(q => q[0])), x1 = Math.max(...t.map(q => q[0])), y0 = Math.min(...t.map(q => q[1])), y1 = Math.max(...t.map(q => q[1])), s = pogled ? pogled.s * zum : Math.min((K0 - (zraci ? 180 : 120)) / Math.max(x1 - x0, 500), (K1 - (zraci ? 150 : belo ? 110 : 90)) / Math.max(y1 - y0, 500)) * zum, sx = pogled ? pogled.x : (x0 + x1) / 2, sy = pogled ? pogled.y : (y0 + y1) / 2, X = q => KX / 2 + (q[0] - sx) * s, Y = q => (K1 / 2 - 3) * zum - (q[1] - sy) * s;
    if (belo) SIR = Math.max(5, 100 * s);
    let h = M.prostorije().filter(q => !q.bezPoda && (!belo || q.zatvoren && q.povrsina)).map(q => pg(q.tacke.map(p => [X(p), Y(p)]), POD, { opacity: .5 })).join("");
    const tl = tela(M, pl, l), kr = new Set(tl.map(q => q.k)); plus = plus.map(q => q.n && (kr.has(q.n) || kr.has(q.w)) ? null : q);
    for (const q of tl) h += `<g data-zid="${q.k}" data-spojen="1" style="cursor:pointer">` + pg(q.T.map(p => [X(p), Y(p)]), LIN, { stroke: LIN, "stroke-width": SIR, "stroke-linejoin": "miter" }) + "</g>";
    // zidovi su oštre, spojene trake (28.12.): dva lica istog zida su jedna traka po sredini, a u uglu se trake seku u špic
    const goli = (w, s) => { const p = pl[w]; return s === "L" ? p.O : [p.O[0] + p.u[0] * p.r.W0, p.O[1] + p.u[1] * p.r.W0]; }, pom = {}, zl = l.filter(w => !kr.has(w));
    zl.forEach((w, i) => zl.slice(i + 1).forEach(v => { const a = pl[w], b = pl[v], c = a.n[0] * b.n[0] + a.n[1] * b.n[1], D = (a.O[0] - b.O[0]) * a.n[0] + (a.O[1] - b.O[1]) * a.n[1]; if (c > -.9995 || D < 1 || D > 600 || !belo && D * s / zum > SIR_ZIDA || pom[w] && pom[v]) return;
        const na = t => (t[0] - a.O[0]) * a.u[0] + (t[1] - a.O[1]) * a.u[1], q = [na(goli(v, "L")), na(goli(v, "R"))]; if (Math.min(a.r.W0, Math.max(...q)) - Math.max(0, Math.min(...q)) < 100) return;
        const du = pom[w] ? pom[w][0] * -a.n[0] + pom[w][1] * -a.n[1] : pom[v] ? D - (pom[v][0] * a.n[0] + pom[v][1] * a.n[1]) : D / 2; pom[w] = [-a.n[0] * du, -a.n[1] * du]; pom[v] = [a.n[0] * (D - du), a.n[1] * (D - du)]; }));
    const debM = w => pom[w] ? Math.max(1, Math.hypot(...pom[w])) : Math.max(5 / s, M.debZ ? M.debZ(w) : 100), sirZ = w => belo ? debM(w) * s : SIR, sred = w => belo ? pl[w].n.map(k => -k * debM(w) / 2) : pom[w] || [0, 0];
    const krajevi = zl.flatMap(w => ["L", "R"].map(s => ({ w, s, t: goli(w, s), v: pl[w].u.map(k => s === "L" ? k : -k) }))), spojevi = [], crtani = {};
    krajevi.forEach((a, i) => krajevi.slice(i + 1).forEach(b => { if (a.w !== b.w && Math.hypot(a.t[0] - b.t[0], a.t[1] - b.t[1]) < 60 && a.v[0] * b.v[0] + a.v[1] * b.v[1] < .97) spojevi.push([a, b]); }));
    for (const a of krajevi) { const m = sred(a.w), P = [a.t[0] + m[0], a.t[1] + m[1]], dr = spojevi.filter(q => q.includes(a)).map(q => q[0] === a ? q[1] : q[0]).map(b => ({ b, k: a.v[0] * b.v[1] - a.v[1] * b.v[0] })).filter(q => Math.abs(q.k) > .1).sort((x, y) => !!pom[y.b.w] - !!pom[x.b.w])[0]; let C = P;
        if (dr) { const { b, k } = dr, n = sred(b.w), t = ((b.t[0] + n[0] - P[0]) * b.v[1] - (b.t[1] + n[1] - P[1]) * b.v[0]) / k; if (Math.abs(t) < 700) C = [P[0] + a.v[0] * t, P[1] + a.v[1] * t];
            if (belo) { const A = [a.t[0] + 2 * m[0], a.t[1] + 2 * m[1]], g = ((b.t[0] + 2 * n[0] - A[0]) * b.v[1] - (b.t[1] + 2 * n[1] - A[1]) * b.v[0]) / k; if (Math.abs(g) < 900) a.sp = [A[0] + a.v[0] * g, A[1] + a.v[1] * g]; } }
        if (belo && !a.sp) a.sp = [a.t[0] + 2 * m[0], a.t[1] + 2 * m[1]];
        a.c = C; (crtani[a.w] = crtani[a.w] || {})[a.s] = C; }
    const pocetak = w => (crtani[w] || {}).L || goli(w, "L"), kraj = w => (crtani[w] || {}).R || goli(w, "R");
    const traka = (x1, y1, x2, y2, b, o = {}) => ln(x1, y1, x2, y2, b, SIR, { "stroke-linecap": "butt", ...o }), ugaoT = (c, a, b) => `<path d="M${X(c) + a[0] * 7} ${Y(c) - a[1] * 7}L${X(c)} ${Y(c)}L${X(c) + b[0] * 7} ${Y(c) - b[1] * 7}" fill="none" stroke="${LIN}" stroke-width="${SIR}" stroke-linejoin="miter" stroke-miterlimit="4" pointer-events="none"/>`;
    // beli crtež: zid je telo prave debljine, unutrašnja ivica je izmerena, a uglovi se spajaju u špic
    const teloZ = w => { const [a, b] = ["L", "R"].map(k => krajevi.find(q => q.w === w && q.s === k)); return [a.t, b.t, b.sp, a.sp].map(c => [X(c), Y(c)]); };
    const st = stubovi(M, l).map(q => { const p = pl[q.w], T = (x, d) => { const c = [p.O[0] + p.u[0] * x + p.n[0] * d, p.O[1] + p.u[1] * x + p.n[1] * d]; return [X(c), Y(c)]; }; return [T(q.x1, q.od), T(q.x2, q.od), T(q.x2, q.do), T(q.x1, q.do)]; });
    // ---- raspored natpisa: plusevi, mere i slova traže slobodno mesto, ništa ne sme da prekrije nešto drugo (25.12.) ----
    const trake = zl.map(w => [X(pocetak(w)), Y(pocetak(w)), X(kraj(w)), Y(kraj(w))]).concat(bz.map(q => [X(q.a), Y(q.a), X(q.b), Y(q.b)]), tl.flatMap(q => q.T.map((t, i) => { const n = q.T[(i + 1) % 4]; return [X(t), Y(t), X(n), Y(n)]; })), st.map(q => [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2, (q[2][0] + q[3][0]) / 2, (q[2][1] + q[3][1]) / 2]));
    const doTrake = ([x1, y1, x2, y2], x, y) => { const L = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / L)); return Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1)); };
    const najbolji = (l, f) => { let n = null, k = 1e9; for (const q of l) { const v = f(q); if (v < k - .01) { n = q; k = v; } } return n && { q: n, v: k }; }, mnogo = l.length > 7, rP = mnogo ? 5.8 : 6.5, fN = mnogo ? 12 : 15;
    const preklop = (a, b) => Math.max(0, (a[2] + b[2]) / 2 + 1.5 - Math.abs(a[0] - b[0])) * Math.max(0, (a[3] + b[3]) / 2 + 1 - Math.abs(a[1] - b[1])), naDuzi = (d, b, r) => { const L = Math.hypot(d[2] - d[0], d[3] - d[1]), n = Math.max(1, Math.ceil(L / 3)); let k = 0; for (let i = 0; i <= n; i++) if (Math.abs(d[0] + (d[2] - d[0]) * i / n - b[0]) < b[2] / 2 + r && Math.abs(d[1] + (d[3] - d[1]) * i / n - b[1]) < b[3] / 2 + r) k++; return k; };
    // na plusu piše slovo zida (na uglu oba slova), a crtica ga vezuje za tačan kraj (28.12.)
    const imeP = q => q.el || belo ? "" : q.n ? `${q.w}${q.n}` : q.w, sirP = q => q.el ? 11 : rP * 2 + 1 + imeP(q).length * (mnogo ? 5.6 : 6.4), sidro = q => q.n ? pocetak(q.n) : q.s === "L" ? pocetak(q.w) : kraj(q.w), kutP = (q, k) => [k[0], k[1], sirP(q), rP * 2 + 1];
    const mesta = []; for (const q of plus) { const p = q && pl[q.n || q.w]; if (!p) { mesta.push(null); continue; }
        if (q.el) { const m = pom[q.w] || [0, 0], c = M.mestoP(q, pl), d = plus.find(k => k && k.el === q.el && k.iv !== q.iv), D = d ? Math.hypot(...M.mestoP(d, pl).map((t, i) => t - c[i])) * s : 99, v = Math.max(0, 12 - D) / 2 * (q.iv === "R" ? 1 : -1); mesta.push([X([c[0] + m[0], 0]) + p.u[0] * v, Y([0, c[1] + m[1]]) - p.u[1] * v, 0]); continue; }   // ivica vrata ili prozora: plus je na samoj ivici (28.12.)
        if (belo) { const c = sidro(q); mesta.push([X(c), Y(c), 0]); continue; }   // na računaru je plus tačno na kraju zida, bez slova (28.12.)
        const c = sidro(q), v = q.n && pl[q.w] ? [pl[q.w].n[0] + p.n[0], pl[q.w].n[1] + p.n[1]] : null, dv = v ? Math.hypot(v[0], v[1]) : 0, d = q.n ? dv > .3 ? [(belo ? 1 : -1) * v[0] / dv, (belo ? -1 : 1) * v[1] / dv] : [-.7, -.7] : [p.u[0] * (q.s === "L" ? -1 : 1), -p.u[1] * (q.s === "L" ? -1 : 1)], a0 = Math.atan2(d[1], d[0]), rx = sirP(q) / 2 + 11, kand = [];
        for (const r of [0, 6, 14]) for (let i = 0; i < 12; i++) kand.push([X(c) + Math.cos(a0 + i * Math.PI / 6) * (rx + r), Y(c) + Math.sin(a0 + i * Math.PI / 6) * (18 + r), Math.min(i, 12 - i) * .8 + r * .3 + (i ? 3 : 0)]);
        mesta.push(najbolji(kand, k => { const b = kutP(q, k); return k[2] + trake.reduce((s, t) => s + naDuzi(t, b, SIR / 2), 0) * 4 + mesta.reduce((s, m, i) => s + (m ? preklop(b, kutP(plus[i], m)) : 0), 0) * 3 + (b[0] - b[2] / 2 < 2 || b[0] + b[2] / 2 > KX - 2 || k[1] < 9 || k[1] > KY - 18 ? 60 : 0); }).q); }
    const kutije = mesta.map((q, i) => q && kutP(plus[i], q)).filter(Boolean).concat([[KX / 2, KY - 6, 90, 12]]), duzi = [];   // [sredina x, y, širina, visina]; poslednja je natpis „pogled odozgo“
    const seku = (a, b) => { const o = (p, q, r, s, x, y) => (r - p) * (y - q) - (s - q) * (x - p); return o(a[0], a[1], a[2], a[3], b[0], b[1]) * o(a[0], a[1], a[2], a[3], b[2], b[3]) < 0 && o(b[0], b[1], b[2], b[3], a[0], a[1]) * o(b[0], b[1], b[2], b[3], a[2], a[3]) < 0; };
    const cenaKutije = b => kutije.reduce((s, q) => s + preklop(b, q), 0) * 2 + trake.reduce((s, t) => s + naDuzi(t, b, SIR / 2), 0) * 12 + duzi.reduce((s, t) => s + naDuzi(t, b, 1.5), 0) * 15;
    let natpisi = ""; const zaNatpis = [];
    // vrata, prozori, struja, voda… (27.12.): vrata sa lukom otvaranja, prozor svetloplav, sitno je sličica uz zid sa unutrašnje strane
    const pun = w => w === izabran || w === novi;
    let stvari = ""; const znakovi = [], stv = naPlanu(M, l).filter(e => !kr.has(e.zid) && !(e.par && pom[e.zid]));
    for (const e of stv) { const p = pl[e.zid], pm = sred(e.zid), T = (x, d) => [X([p.O[0] + pm[0] + p.u[0] * x, 0]) + p.n[0] * d, Y([0, p.O[1] + pm[1] + p.u[1] * x]) - p.n[1] * d], a = T(e.x1, 0), b = T(e.x2, 0), D = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (/^(prozor|vrata|otvorz)$/.test(e.tip)) { const k = sirZ(e.zid) / 2, q = [T(e.x1, k), T(e.x2, k), T(e.x2, -k), T(e.x1, -k)];
            stvari += `<g data-na-planu="${e.tip}">` + pg(q, belo ? PAPIR : e.tip === "prozor" ? "#4aa8e8" : "#0B1C45", { stroke: belo ? e.tip === "prozor" ? PLAVO : "#d8a15c" : e.tip === "prozor" ? "#e8f5ff" : "#d8a15c", "stroke-width": belo ? 1 : 1.4 }) + (e.tip === "prozor" ? ln(a[0], a[1], b[0], b[1], belo ? PLAVO : "#e8f5ff", belo ? 1 : 1.4) : "") + (e.tip === "vrata" && !e.par ? (() => { const o = T(e.x1, k), v = T(e.x1, k + D), r = T(e.x2, k), sm = (r[0] - o[0]) * (v[1] - o[1]) - (r[1] - o[1]) * (v[0] - o[0]) > 0 ? 0 : 1; return ln(o[0], o[1], v[0], v[1], "#d8a15c", 2.4) + `<path d="M${v[0]} ${v[1]}A${D} ${D} 0 0 ${1 - sm} ${r[0]} ${r[1]}" fill="none" stroke="${"#d8a15c"}" stroke-width="1.2" stroke-dasharray="3 3"/>`; })() : "") + "</g>";
            const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; kutije.push([c[0], c[1], Math.abs(b[0] - a[0]) + 6, Math.abs(b[1] - a[1]) + 6]); znakovi.push({ e, c, n: [p.n[0], -p.n[1]], u: [p.u[0], -p.u[1]], veliko: true }); }
        else znakovi.push({ e, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n: [p.n[0], -p.n[1]], u: [p.u[0], -p.u[1]] }); }
    for (const q of znakovi.sort((a, b) => !!a.veliko - !!b.veliko)) { const { e, c, n, u: v } = q, ime = String(e.oznaka || "").replace(/[<>&"]/g, ""), w = q.veliko ? ime.length * 5.4 + 3 : 15, vv = q.veliko ? 9 : 15, kand = [];
        const iv = SIR / 2 + 3 + (Math.abs(n[0]) * w + Math.abs(n[1]) * vv) / 2; for (const d of q.veliko ? [-iv, iv, iv + 6] : [15, 31, 47]) for (const t of [0, 16, -16, 32, -32]) kand.push([c[0] + n[0] * d + v[0] * t, c[1] + n[1] * d + v[1] * t, w, vv, (belo && q.veliko && d > 0 === !!pom[e.zid] ? 60 : 0) + Math.abs(t) * .4 + (d < 0 ? 0 : Math.abs(d) - 11) * .5]);
        const m = najbolji(kand, k => k[4] + kutije.reduce((s, b) => s + preklop(k, b), 0) + trake.reduce((s, t) => s + naDuzi(t, k, SIR / 2), 0) * 8 + (k[0] < 10 || k[0] > KX - 10 || k[1] < 10 || k[1] > KY - 20 ? 300 : 0)).q; kutije.push(m);
        if (q.veliko) stvari += belo && !pun(e.zid) ? "" : tx(m[0], m[1] + 3.2, ime, { "font-size": 9, fill: belo ? e.tip === "prozor" ? PLAVO : "#f0c48b" : e.tip === "prozor" ? "#a9dcff" : "#f0c48b", ...(belo ? oreol : {}) });
        else { const ik = (NA_ZID.find(k => k[0] === e.tip) || NA_ZID[NA_ZID.length - 1])[2]; stvari += `<g data-na-planu="${e.tip}">` + ln(c[0] + n[0] * SIR / 2, c[1] + n[1] * SIR / 2, m[0], m[1], belo ? SIVO : "#fff", 1, { opacity: .7 }) + pr(m[0] - 7, m[1] - 7, 14, 14, SITNO[e.tip] || "#fff", { rx: 3.5, stroke: TAMNO, "stroke-width": .8 }) + `<g transform="translate(${m[0] - 5.4} ${m[1] - 5.4}) scale(.6)" fill="none" stroke="${TAMNO}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ik}</g></g>`; } }
    for (const q of M.prostorije()) { const m2 = belo && !q.bezPoda && q.zatvoren && q.povrsina > 1 ? q.povrsina.toFixed(1).replace(".", ",") + " m²" : "", ime = q.bezPoda ? "" : [imeSobe(M, q), m2].filter(Boolean).join(" · "); if (!ime) continue; const t = q.tacke.map(p => [X(p), Y(p)]), mx = (Math.min(...t.map(p => p[0])) + Math.max(...t.map(p => p[0]))) / 2, my = (Math.min(...t.map(p => p[1])) + Math.max(...t.map(p => p[1]))) / 2, fs = Math.max(8, Math.min(12, (Math.max(...t.map(p => p[0])) - Math.min(...t.map(p => p[0])) - 24) / (ime.length * .6))), sw = ime.length * fs * .6;
        const m = najbolji([[0, 0], [0, 14], [0, -14], [0, 28], [0, -28], [20, 0], [-20, 0]].map(([a, b]) => [mx + a, my + b, sw, fs, Math.hypot(a, b) * .3]), k => k[4] + kutije.reduce((s, b) => s + preklop(k, b), 0)).q; kutije.push(m); stvari += `<g data-ime-sobe="1">${tx(m[0], m[1] + fs * .35, ime, { "font-size": fs, ...(belo ? { fill: SIVO, ...oreol } : {}) })}</g>`; }
    for (const q of bz) h += ugaoT(q.a, [(q.b[0] - q.a[0]) / DUB_ZIDICA, (q.b[1] - q.a[1]) / DUB_ZIDICA], pl[q.w].u.map(k => q.s === "L" ? k : -k));
    if (!belo) for (const [a, b] of spojevi) h += ugaoT(a.c, a.v, b.v);
    // beli crtež: slovo je na samom zidu, a kote su spolja (kod zida između dve prostorije unutra)
    const kotaT = v => String(Math.round(v)), koteZ = (w, na, duz, A, B) => { const p = pl[w], k = pom[w] ? 1 : -1, v = [p.n[0] * k, -p.n[1] * k], pol = sirZ(w) / 2, ot = stv.filter(e => e.zid === w && /^(prozor|vrata|otvorz)$/.test(e.tip)).sort((a, b) => a.x1 - b.x1), px = x => { const c = [p.O[0] + p.u[0] * x + sred(w)[0], p.O[1] + p.u[1] * x + sred(w)[1]]; return [X(c), Y(c)]; }, kot = (x1, x2, d, t, o) => { const a = px(x1), b = px(x2); return kota([a[0] + v[0] * d, a[1] + v[1] * d], [b[0] + v[0] * d, b[1] + v[1] * d], t, o); }, ima = izmZ(w), d1 = pol + 12, d2 = pol + (ot.length ? 26 : 14);
        if (ot.length) { const x = [...new Set([0, ...ot.flatMap(e => [e.x1, e.x2]), p.r.W0].map(q => Math.round(u(q, 0, p.r.W0))))].sort((a, b) => a - b); for (let i = 0; i < x.length - 1; i++) if (x[i + 1] - x[i] > 5) natpisi += `<g pointer-events="none">${kot(x[i], x[i + 1], d1, kotaT(x[i + 1] - x[i]), { fs: 7.5 })}</g>`; }
        natpisi += `<g data-mera="${w}" pointer-events="none">` + kot(0, p.r.W0, d2, (ima ? "" : "≈ ") + kotaT(p.r.W0), { fs: mnogo ? 8.5 : 9.5, boja: w === izabran || w === novi ? ZUTA : SIVO, isp: !ima }) + "</g>";
        const c = najbolji([.5, .4, .6, .3, .7, .2, .8, .1, .9].map(t => [...na(t), 15, 15, Math.abs(t - .5) * 6]), q => q[4] + kutije.reduce((s, b) => s + preklop(q, b), 0)).q; kutije.push(c); natpisi += `<g data-zid="${w}" data-natpis="1" style="cursor:pointer"><circle cx="${c[0]}" cy="${c[1]}" r="${mnogo ? 6.5 : 7.5}" fill="${w === izabran ? ZUTA : TAMNO}" stroke="${w === izabran ? TAMNO : ZUTA}" stroke-width="1.2"/>${tx(c[0], c[1] + 3.4, w, { "font-size": mnogo ? 8.5 : 9.5, fill: w === izabran ? TAMNO : ZUTA })}</g>`;
        if (w === izabran) natpisi += teloZ(w).map(c => pr(c[0] - 2.6, c[1] - 2.6, 5.2, 5.2, "#fff", { stroke: ZUTA, "stroke-width": 1.2, "pointer-events": "none" })).join(""); };
    // zid koji nije izabran ima samo jednu oznaku, slovo i dužinu; ako nema mesta samo slovo, a ostalo se vidi kad se zumira ili klikne (28.12.)
    const oznakaZ = (w, na) => { if (zraci) return; const p = pl[w], t = (izmZ(w) ? "" : "≈ ") + kotaT(p.r.W0), fs = mnogo ? 9 : 10, v = [p.n[0], -p.n[1]], moja = [X(pocetak(w)), Y(pocetak(w)), X(kraj(w)), Y(kraj(w))], proba = (sir, vis) => najbolji([.5, .42, .58, .34, .66, .26, .74, .18, .82].flatMap(k => [0, 1, -1].map(q => { const c = na(k), d = q * (SIR / 2 + 3 + (Math.abs(v[0]) * sir + Math.abs(v[1]) * vis) / 2); return [c[0] + v[0] * d, c[1] + v[1] * d, sir, vis, Math.abs(k - .5) * 8 + (q ? 5 : 0)]; })), q => q[4] + kutije.reduce((s, b) => s + preklop(q, b), 0) + trake.reduce((s, d) => s + (Math.hypot(d[0] - moja[0], d[1] - moja[1]) + Math.hypot(d[2] - moja[2], d[3] - moja[3]) < 1 ? 0 : naDuzi(d, q, SIR / 2)), 0) * 4 + (q[0] - q[2] / 2 < 2 || q[0] + q[2] / 2 > KX - 2 || q[1] < 9 || q[1] > KY - 9 ? 200 : 0));
        const vis = fs + 6, sir = 16 + t.length * fs * .6 + 5; let r = proba(sir, vis), ceo = r.v < 30; if (!ceo) r = proba(vis, vis); if (r.v > 45) return; const c = r.q; kutije.push(c);
        natpisi += `<g data-zid="${w}" data-natpis="1" ${ceo ? `data-mera="${w}"` : ""} style="cursor:pointer">` + pr(c[0] - c[2] / 2, c[1] - vis / 2, c[2], vis, TAMNO, { rx: vis / 2, stroke: LIN, "stroke-width": .8 }) + (ceo ? tx(c[0] - sir / 2 + 5, c[1] + fs * .36, w, { "font-size": fs, "text-anchor": "start", fill: ZUTA }) + tx(c[0] + sir / 2 - 6, c[1] + fs * .36, t, { "font-size": fs, "text-anchor": "end" }) : tx(c[0], c[1] + fs * .36, w, { "font-size": fs, fill: ZUTA })) + "</g>"; };
    let istaknut = ""; const izmZ = w => !M.S || M.S().zidovi[w].sirina.m.length > 0;
    for (const w of [...l].sort((a, b) => pl[b].r.W0 - pl[a].r.W0)) { if (kr.has(w)) continue; const p = pl[w], a = pocetak(w), b = kraj(w), ax = X(a), ay = Y(a), bx = X(b), by = Y(b), na = t => [ax + (bx - ax) * t, ay + (by - ay) * t], duz = p.r.W0 * s;
        const ist = w === izabran || w === novi, dv = pom[w] ? [p.n[0] * 8, -p.n[1] * 8] : null, g = `<g data-zid="${w}" style="cursor:pointer">` + (dv ? ln(ax + dv[0], ay + dv[1], bx + dv[0], by + dv[1], "transparent", 16) : ln(ax, ay, bx, by, "transparent", 26)) + (belo ? pg(teloZ(w), ist ? ZUTA : LIN, { stroke: ist ? ZUTA : LIN, "stroke-width": ist ? 1 : .6, ...(izmZ(w) ? {} : { opacity: .55 }) }) : traka(ax, ay, bx, by, ist ? ZUTA : LIN, dv ? { "pointer-events": "none" } : {})) + "</g>";   // zid sa dva lica: dodir sa svoje strane bira svoje lice
        if (ist) istaknut += g; else h += g;
        if (belo && !pun(w)) { oznakaZ(w, na); continue; }
        if (belo) { koteZ(w, na, duz, [ax, ay], [bx, by]); continue; }
        // mera piše u samoj traci zida: vodoravan zid vodoravno, uspravan odozgo nadole; ako tu nema čistog mesta, slovo i mera stoje pored
        const izm = w !== novi && (!M.S || M.S().zidovi[w].sirina.m.length > 0), br = izm ? String(Math.round(p.r.W0)) : "", fs = Math.min(9.5, SIR * .74, (duz - 4) / (br.length * .62 || 1)), pola = br.length * .31 * fs; let ug = Math.atan2(-p.u[1], p.u[0]) * 180 / Math.PI, staje = false; if (ug > 90.5) ug -= 180; else if (ug < -89.5) ug += 180;
        if (br && fs >= 8) { const ux = (bx - ax) / duz, uy = (by - ay) / duz, krug = t => [-1, 0, 1].map(k => { const c = na(t); return [c[0] + ux * k * pola * .66, c[1] + uy * k * pola * .66, Math.abs(ux) * pola * .7 + 8, Math.abs(uy) * pola * .7 + 8]; }), nadji = najbolji([.5, .42, .58, .34, .66, .27, .73, .2, .8].filter(t => t === .5 || Math.min(t, 1 - t) * duz > pola + 4), t => krug(t).reduce((s, q) => s + kutije.reduce((s, k) => s + preklop(q, k), 0), 0) + Math.abs(t - .5));
            if (nadji && nadji.v < 6) { staje = true; const [x, y] = na(nadji.q); kutije.push(...krug(nadji.q)); natpisi += `<g data-mera="${w}" transform="translate(${x} ${y}) rotate(${ug})" pointer-events="none">` + tx(0, fs * .36, br, { "font-size": fs, "font-weight": 700, fill: TAMNO }) + "</g>"; } }
        zaNatpis.push({ w, p, na, duz, ime: staje || !br ? w : `${w} ${br}`, mali: !staje && duz < 40 }); }
    for (const { w, p, na, ime, mali } of zaNatpis.sort((a, b) => b.mali - a.mali || a.duz - b.duz)) { const sir = ime.length * fN * .6, vis = fN * .8, kand = [], nx = p.n[0], ny = -p.n[1], ext = Math.abs(nx) * sir / 2 + Math.abs(ny) * vis / 2;
        if (!mali) for (const t of [.5, .35, .65, .2, .8, .08, .92]) for (const k of [-1, 1]) for (const v of [4, 9]) { const c = na(t), d = (SIR / 2 + v + ext) * k; kand.push({ b: [c[0] + nx * d, c[1] + ny * d, sir, vis], c: Math.abs(t - .5) * 8 + (k > 0 ? 3 : 0) + (v - 4) * .5 }); }
        for (const t of [.5, .25, .75]) for (const r of [30, 40, 52, 66, 82]) for (let i = 0; i < 24; i++) { const c = na(t), g = i * Math.PI / 12, e = [Math.cos(g), Math.sin(g)], m = [c[0] + e[0] * r, c[1] + e[1] * r], o = Math.min(sir / 2 / (Math.abs(e[0]) || .01), vis / 2 / (Math.abs(e[1]) || .01)) + 2; if (r - o - SIR / 2 < 9) continue; kand.push({ b: [m[0], m[1], sir, vis], c: 14 + r * .35 + (t === .5 ? 0 : 3), s: [m[0] - e[0] * o, m[1] - e[1] * o, c[0] + e[0] * (SIR / 2 + 1), c[1] + e[1] * (SIR / 2 + 1)] }); }
        const { q } = najbolji(kand, q => q.c + cenaKutije(q.b) + (q.b[0] - sir / 2 < 2 || q.b[0] + sir / 2 > KX - 2 || q.b[1] - vis / 2 < 2 || q.b[1] + vis / 2 > KY - 12 ? 500 : 0) + (q.s ? kutije.reduce((s, k) => s + naDuzi(q.s, k, 1.5), 0) * 15 + duzi.reduce((s, d) => s + (seku(q.s, d) ? 60 : 0), 0) + trake.reduce((s, t) => s + (seku(q.s, t) ? 45 : 0), 0) : 0)); kutije.push(q.b);
        if (q.s) { duzi.push(q.s); const [x1, y1, x2, y2] = q.s, D = Math.hypot(x2 - x1, y2 - y1) || 1, e = [(x2 - x1) / D, (y2 - y1) / D], k2 = [x2 - e[0] * 6, y2 - e[1] * 6]; natpisi += `<g data-strelica="${w}" pointer-events="none">` + ln(x1, y1, k2[0], k2[1], ZUTA, 1.6) + pg([[x2, y2], [k2[0] - e[1] * 3.5, k2[1] + e[0] * 3.5], [k2[0] + e[1] * 3.5, k2[1] - e[0] * 3.5]], ZUTA) + "</g>"; }
        natpisi += `<g data-zid="${w}" data-natpis="1" style="cursor:pointer">` + tx(q.b[0], q.b[1] + fN * .35, ime, { "font-size": fN, fill: ZUTA }) + "</g>"; }
    h += istaknut;
    // oznaka između dva naspramna zida: razmak se meri u tri tačke (28.12.)
    for (const q of parovi) { const [A, B] = [q.T[1].A, q.T[1].B].map(p => [X(p), Y(p)]), D = Math.hypot(B[0] - A[0], B[1] - A[1]); if (D < 46) continue; const t = `${q.d ? "✓" : "↔"} ${q.a}–${q.b}`, sir = t.length * 5.6 + 12, m = najbolji([.5, .4, .6, .3, .7, .2, .8].map(k => { const c = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k]; return [c[0], c[1], sir, 16, Math.abs(k - .5) * 10]; }), k => k[4] + kutije.reduce((s, b) => s + preklop(k, b), 0) + trake.reduce((s, z) => s + naDuzi(z, k, SIR / 2), 0) * 6).q; kutije.push(m);
        natpisi = `<g data-razmak="${q.a}:${q.b}" class="zrak-zida" style="cursor:pointer">` + ln(A[0], A[1], B[0], B[1], "transparent", 14) + ln(A[0], A[1], B[0], B[1], belo ? SIVO : "#fff", 1, { "stroke-dasharray": "2 4", opacity: .55 }) + pr(m[0] - sir / 2, m[1] - 8, sir, 16, TAMNO, { rx: 8, stroke: q.d ? "#9FD6A8" : "#fff", "stroke-width": 1.1 }) + tx(m[0], m[1] + 3.4, t, { "font-size": 9.5, fill: q.d ? "#9FD6A8" : "#fff" }) + "</g>" + natpisi; }
    // zumirano: slovo zida se ponavlja na samoj liniji, da se uvek vidi koji je zid
    if (zum > 1.3 && !belo) for (const { w, na, duz } of zaNatpis) { const n = Math.max(1, Math.round(duz / 120)); for (let i = 0; i < n; i++) { const [x, y] = na((i + .5) / n), b = [x, y, 13, 13]; if (kutije.some(k => preklop(b, k) > 0)) continue; kutije.push(b); natpisi += `<g data-zid="${w}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="7" fill="${TAMNO}" stroke="${ZUTA}" stroke-width="1.2"/>${tx(x, y + 3.3, w, { "font-size": 9, fill: ZUTA })}</g>`; } }
    for (const q of st) h += pg(q, LIN, { stroke: LIN, "stroke-width": 3, "stroke-linejoin": "miter", "data-stub": 1, "pointer-events": "none" });
    for (const q of bz) h += `<g data-boc="${q.w}:${q.s}">` + ln(X(q.a), Y(q.a), X(q.b), Y(q.b), "transparent", 20) + traka(X(q.a), Y(q.a), X(q.b), Y(q.b), LIN) + "</g>";
    h += `<g pointer-events="none">${stvari}</g>` + natpisi;
    // kraj zida na koji plus pokazuje: deo zida do tog kraja (na uglu oba zida), za isticanje
    const delovi = q => q.el ? [] : (q.n ? [[q.w, "R"], [q.n, "L"]] : [[q.w, q.s]]).filter(([w]) => pl[w]).map(([w, s]) => { const a = s === "L" ? pocetak(w) : kraj(w), b = s === "L" ? kraj(w) : pocetak(w), A = [X(a), Y(a)], D = [X(b) - A[0], Y(b) - A[1]], L = Math.hypot(...D) || 1, k = Math.min(L * .45, 62) / L; return [A[0], A[1], A[0] + D[0] * k, A[1] + D[1] * k]; });
    const istakni = (q, boja) => q.el ? (c => `<circle cx="${X(c)}" cy="${Y(c)}" r="9" fill="none" stroke="${boja}" stroke-width="2.4"/>`)(M.mestoP(q, pl)) : delovi(q).map(t => ln(...t, boja, SIR + 2, { "stroke-linecap": "butt" })).join("") + (c => `<circle cx="${X(c)}" cy="${Y(c)}" r="4.5" fill="${CRV}" stroke="#fff" stroke-width="1.4"/>`)(sidro(q));
    if (odabran && (odabran.el ? pl[odabran.w] : pl[odabran.w] && (!odabran.n || pl[odabran.n]))) h += `<g data-odabran="1" pointer-events="none">${istakni(odabran, ZUTA)}</g>`;
    let gde = "";
    mesta.forEach((q, i) => { if (!q) return; const p = plus[i], b = kutP(p, q), ime = imeP(p), moze = izvor != null || !!(cilj && cilj(p)), iz = i === izvor;
        if (!p.el && !belo) { const c = sidro(p); h += `<g pointer-events="none">` + ln(X(c), Y(c), q[0], q[1], iz ? CRV : ZUTA, 1.8) + `<circle cx="${X(c)}" cy="${Y(c)}" r="2.8" fill="${iz ? CRV : ZUTA}" stroke="${TAMNO}" stroke-width=".9"/></g>`; }
        const okvir = (d, o) => pr(b[0] - b[2] / 2 - d, b[1] - b[3] / 2 - d, b[2] + 2 * d, b[3] + 2 * d, "none", { rx: b[3] / 2 + d, ...o });
        if (iz) h += `<g data-izvor="1">` + okvir(3, { stroke: "#fff", "stroke-width": 1.6 }) + pr(b[0] - b[2] / 2, b[1] - b[3] / 2, b[2], b[3], CRV, { rx: b[3] / 2 }) + tx(b[0], b[1] + 3.6, ime ? "1 " + ime : "1", { "font-size": mnogo ? 9 : 10 }) + "</g>";
        else if (belo && !p.el && !p.s && !moze) h += `<g data-plus="${i}" style="cursor:pointer"><circle cx="${q[0]}" cy="${q[1]}" r="9" fill="transparent"/><circle cx="${q[0]}" cy="${q[1]}" r="3.2" fill="${ZUTA}" stroke="${TAMNO}" stroke-width="1"/></g>`;   // ćošak: mala tačka, slobodan kraj zida: plus
        else if (p.el || belo) h += `<g data-plus="${i}" ${p.el ? `data-ivica="${p.iv}"` : ""} style="cursor:pointer"><circle cx="${q[0]}" cy="${q[1]}" r="8" fill="transparent"/>${moze ? `<circle class="plus-cilj" cx="${q[0]}" cy="${q[1]}" r="8" fill="none" stroke="${ZUTA}" stroke-width="1.4"/>` : ""}<circle cx="${q[0]}" cy="${q[1]}" r="5.4" fill="${ZUTA}" stroke="${TAMNO}" stroke-width="1"/>${tx(q[0], q[1] + 3.2, "+", { "font-size": 9.5, fill: TAMNO })}</g>`;
        else h += `<g data-plus="${i}" style="cursor:pointer"><circle cx="${q[0]}" cy="${q[1]}" r="11" fill="transparent"/>${moze ? okvir(3, { stroke: ZUTA, "stroke-width": 1.6, class: "plus-cilj" }) : ""}${pr(b[0] - b[2] / 2, b[1] - b[3] / 2, b[2], b[3], ZUTA, { rx: b[3] / 2 })}${tx(b[0] - b[2] / 2 + rP + .5, b[1] + 3.8, "+", { "font-size": 11, fill: TAMNO })}${tx(b[0] + rP * .72, b[1] + 3.4, ime, { "font-size": mnogo ? 8.5 : 9.5, "font-weight": 800, fill: TAMNO })}</g>`;
        const o = opis && opis(p); if (o) { const w = o.length * 5.2 + 14, dole = !p.el && q[1] > Y(sidro(p)) + 4 || q[1] < 30, uz = dole && q[1] > KY - 40, y = uz ? q[1] : dole ? q[1] + 19 : q[1] - 19, x = uz ? q[0] + (q[0] + b[2] / 2 + w + 8 < KX ? 1 : -1) * (b[2] / 2 + w / 2 + 5) : u(q[0], w / 2 + 3, KX - w / 2 - 3); gde += `<g class="plus-gde" data-gde="${i}" pointer-events="none">${iz ? "" : istakni(p, ZUTA)}${pr(x - w / 2, y - 8.5, w, 17, "#fff", { rx: 6, stroke: TAMNO, "stroke-width": .8 })}${tx(x, y + 3.6, o, { "font-size": 9.5, fill: TAMNO })}</g>`; } });
    h += gde;
    if (razmak) razmak.T.forEach((q, i) => {                            // tri mere između dva zida: početak, sredina, kraj
        const A = [X(q.A), Y(q.A)], B = [X(q.B), Y(q.B)], D = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, v = [(B[0] - A[0]) / D, (B[1] - A[1]) / D], sad = i === razmak.i, ima = razmak.d[i]; h += ln(A[0] + v[0] * SIR / 2, A[1] + v[1] * SIR / 2, B[0] - v[0] * SIR / 2, B[1] - v[1] * SIR / 2, sad ? CRV : ima ? "#9FD6A8" : belo ? SIVO : "#fff", sad ? 3 : 1.6, { "stroke-dasharray": "7 5", ...(sad ? { class: "zrak" } : { opacity: .75 }) });
        if (sad) h += laser(A[0] + v[0] * (SIR / 2 + 2), A[1] + v[1] * (SIR / 2 + 2), Math.atan2(v[1], v[0]) * 180 / Math.PI); const c = [A[0] - v[0] * (SIR / 2 + 11), A[1] - v[1] * (SIR / 2 + 11)]; h += `<circle cx="${c[0]}" cy="${c[1]}" r="8" fill="${sad ? CRV : ZUTA}" stroke="${sad ? "#fff" : TAMNO}" stroke-width="1.2"/>` + tx(c[0], c[1] + 4, String(i + 1), { "font-size": 11, fill: sad ? "#fff" : TAMNO });
        if (ima) { const t = String(Math.round(ima)), k = [.5, .38, .62][i], m = [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k]; h += pr(m[0] - t.length * 3.2 - 4, m[1] - 8, t.length * 6.4 + 8, 16, TAMNO, { rx: 5, opacity: .9 }) + tx(m[0], m[1] + 4, t, { "font-size": 10.5 }); } });
    if (cosak && cosak.strane) {                                       // na kojoj strani od mesta 1 i 2 je ćošak (28.12.)
        const A = [X(cosak.A), Y(cosak.A)], B = [X(cosak.B), Y(cosak.B)], S = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], D = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; h += ln(A[0], A[1], B[0], B[1], "#B9CCF2", 1.6, { "stroke-dasharray": "3 4" });
        for (const q of cosak.strane) { const P = [X(q.P), Y(q.P)], z = Math.sign((P[0] - S[0]) * -(B[1] - A[1]) + (P[1] - S[1]) * (B[0] - A[0])) || 1, v = [-(B[1] - A[1]) / D * z, (B[0] - A[0]) / D * z], n = [-v[1], v[0]], a = [S[0] + v[0] * 9, S[1] + v[1] * 9], b = [S[0] + v[0] * 40, S[1] + v[1] * 40], t = [u(S[0] + v[0] * 66, 48, KX - 48), u(S[1] + v[1] * 62, 14, KY - 24)];
            h += `<g data-strana="${q.str}" class="zrak-zida" style="cursor:pointer">` + pg([A, B, [B[0] + v[0] * 52, B[1] + v[1] * 52], [A[0] + v[0] * 52, A[1] + v[1] * 52]], ZUTA, { opacity: .16 }) + ln(a[0], a[1], b[0], b[1], ZUTA, 6) + pg([[b[0] + v[0] * 11, b[1] + v[1] * 11], [b[0] + n[0] * 9, b[1] + n[1] * 9], [b[0] - n[0] * 9, b[1] - n[1] * 9]], ZUTA) + pr(t[0] - 44, t[1] - 9, 88, 18, ZUTA, { rx: 9 }) + tx(t[0], t[1] + 4, "ćošak je ovde", { "font-size": 11, fill: TAMNO }) + "</g>"; }
        [[A, 1], [B, 2]].forEach(([c, i]) => { h += `<circle cx="${c[0]}" cy="${c[1]}" r="8" fill="${ZUTA}" stroke="${TAMNO}" stroke-width="1.2"/>` + tx(c[0], c[1] + 4, String(i), { "font-size": 11, fill: TAMNO }); });
    } else if (cosak) {                                                       // ćošak meren iz dva ugla: 1 i 2 su mesta merenja, crveno je ćošak koji se traži (28.12.)
        const T = q => [X(q), Y(q)], A = T(cosak.A), B = T(cosak.B), P = cosak.P ? T(cosak.P) : null, gotovo = cosak.gotov;
        if (P) { [[A, 1], [B, 2]].forEach(([c, i]) => { const zid = gotovo && (cosak.z === "oba" || cosak.z === String(i)); h += zid ? traka(c[0], c[1], P[0], P[1], ZUTA, { opacity: .85 }) : ln(c[0], c[1], P[0], P[1], i === cosak.i ? CRV : "#ffb3ae", i === cosak.i ? 3 : 1.6, { "stroke-dasharray": "7 5", ...(i === cosak.i ? { class: "zrak" } : { opacity: .55 }) }); });
            if (gotovo && cosak.E) { const e = T(cosak.E); h += traka(e[0], e[1], P[0], P[1], ZUTA, { opacity: .85 }); }
            const c = cosak.i === 1 ? A : cosak.i === 2 ? B : null; if (c) h += laser(c[0], c[1], Math.atan2(P[1] - c[1], P[0] - c[0]) * 180 / Math.PI);
            [[A, cosak.da], [B, cosak.db]].forEach(([c, d]) => { if (!d) return; const m = [(c[0] + P[0]) / 2, (c[1] + P[1]) / 2], t = String(Math.round(d)); h += pr(m[0] - t.length * 3.2 - 4, m[1] - 8, t.length * 6.4 + 8, 16, TAMNO, { rx: 5, opacity: .85 }) + tx(m[0], m[1] + 4, t, { "font-size": 10.5 }); });
            h += `<circle cx="${P[0]}" cy="${P[1]}" r="8.5" fill="${CRV}" stroke="#fff" stroke-width="1.6"/>` + tx(P[0], P[1] + 4, gotovo ? "✓" : "?", { "font-size": 11 }); }
        [[A, 1], [B, 2]].forEach(([c, i]) => { if (i === cosak.i && P) { const D = Math.hypot(P[0] - c[0], P[1] - c[1]) || 1; c = [c[0] - (P[0] - c[0]) / D * 12, c[1] - (P[1] - c[1]) / D * 12]; } h += `<circle cx="${c[0]}" cy="${c[1]}" r="8" fill="${ZUTA}" stroke="${TAMNO}" stroke-width="1.2"/>` + tx(c[0], c[1] + 4, String(i), { "font-size": 11, fill: TAMNO }); });
    }
    // kvadratić na kraju neizmerenog zida: povuci mišem
    for (const q of rucke) { if (!pl[q.w]) continue; const p = pl[q.w], c = q.s === "L" ? pocetak(q.w) : kraj(q.w), x = X(c), y = Y(c), v = [p.u[0], -p.u[1]].map(k => q.s === "L" ? -k : k), n = [-v[1], v[0]], st = (z, d) => pg([[x + z[0] * (d + 6), y + z[1] * (d + 6)], [x + z[0] * d + z[1] * 3.4, y + z[1] * d - z[0] * 3.4], [x + z[0] * d - z[1] * 3.4, y + z[1] * d + z[0] * 3.4]], ZUTA); h += `<g data-rucka="${q.w}" style="cursor:grab"><circle cx="${x}" cy="${y}" r="13" fill="transparent"/>${st(v, 8)}${st(n, 8)}${st([-n[0], -n[1]], 8)}${pr(x - 5, y - 5, 10, 10, "#fff", { rx: 2, stroke: ZUTA, "stroke-width": 2 })}</g>`; }
    if (zraci) {                                                       // pravci novog zida iz plusa; „rucka“ = zid pod uglom koji se okreće
        const cx = X(zraci.c), cy = Y(zraci.c), dug = 50; h += `<g data-osa="${cx},${cy}"></g>`; if (zraci.osnova) h += ln(cx, cy, cx + zraci.osnova[0] * dug, cy - zraci.osnova[1] * dug, "#B9CCF2", 1.5, { "stroke-dasharray": "3 4" });
        for (const z of zraci.l) { const v = [z.v[0], -z.v[1]], a = [cx + v[0] * 9, cy + v[1] * 9], b = [cx + v[0] * dug, cy + v[1] * dug], n = [-v[1], v[0]], sir = z.ime.length * 6.2 + 14, t = [u(cx + v[0] * (dug + 9 + Math.abs(v[0]) * sir / 2), sir / 2 + 4, KX - 4 - sir / 2), u(cy + v[1] * (dug + 14), 14, KY - 14)];
            h += `<g data-zrak="${z.id}" class="zrak-zida" style="cursor:${z.rucka ? "grab" : "pointer"}">` + ln(a[0], a[1], b[0], b[1], "transparent", 22) + (z.rucka ? ln(cx, cy, b[0], b[1], ZUTA, 7) : ln(a[0], a[1], b[0], b[1], ZUTA, 3, { "stroke-dasharray": "6 5" })) + pg([[b[0] + v[0] * 8, b[1] + v[1] * 8], [b[0] + n[0] * 6, b[1] + n[1] * 6], [b[0] - n[0] * 6, b[1] - n[1] * 6]], ZUTA) + pr(t[0] - sir / 2, t[1] - 9, sir, 18, z.rucka ? TAMNO : ZUTA, { rx: 9, stroke: ZUTA }) + tx(t[0], t[1] + 4, z.ime, { "font-size": 11, fill: z.rucka ? ZUTA : TAMNO }) + "</g>"; }
        h += `<circle cx="${cx}" cy="${cy}" r="5" fill="${CRV}" stroke="#fff" stroke-width="1.5"/>`;
        if (zraci.dod && zraci.dod.length) {                               // uz pravce stoje i „Pronađi ćošak“ i „Spoji pluseve“, na najbližem slobodnom mestu (28.12.)
            const vis = 22, W2 = 128, H2 = zraci.dod.length * vis, zauz = zraci.l.map(z => { const v = [z.v[0], -z.v[1]], sir = z.ime.length * 6.2 + 14; return [u(cx + v[0] * (dug + 9 + Math.abs(v[0]) * sir / 2), sir / 2 + 4, KX - 4 - sir / 2), u(cy + v[1] * (dug + 14), 14, KY - 14), sir + 4, 22]; }), kand = [];
            for (const r of [62, 78, 96, 118]) for (let i = 0; i < 24; i++) { const g = Math.PI / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12; kand.push([cx + Math.cos(g) * (r + 24), cy + Math.sin(g) * r, W2, H2, r * .3 + i * .4]); }
            const m = najbolji(kand, k => k[4] + zauz.reduce((s, b) => s + preklop(k, b), 0) + zraci.l.reduce((s, z) => s + naDuzi([cx, cy, cx + z.v[0] * dug, cy - z.v[1] * dug], k, 4), 0) * 20 + (k[0] - W2 / 2 < 3 || k[0] + W2 / 2 > KX - 3 || k[1] - H2 / 2 < 3 || k[1] + H2 / 2 > KY - 3 ? 900 : 0)).q;
            zraci.dod.forEach((d, i) => { const y = m[1] - H2 / 2 + vis * (i + .5); h += `<g data-zrak="${d.id}" class="zrak-zida" style="cursor:pointer">` + pr(m[0] - W2 / 2, y - 9.5, W2, 19, TAMNO, { rx: 9.5, stroke: ZUTA, "stroke-width": 1.4 }) + tx(m[0], y + 4, d.ime, { "font-size": 11, fill: ZUTA }) + "</g>"; }); }
    }
    if (novi && pl[novi]) {                                            // laser stoji u uglu postojećeg zida i gađa duž novog zida (25.12.)
        const p = pl[novi], A = p.O, B = [A[0] + p.u[0] * p.r.W0, A[1] + p.u[1] * p.r.W0], uz = t => l.some(w => { if (w === novi) return false; const q = pl[w]; return [q.O, [q.O[0] + q.u[0] * q.r.W0, q.O[1] + q.u[1] * q.r.W0]].some(c => Math.hypot(c[0] - t[0], c[1] - t[1]) < 160); });
        const [o, c] = uz(A) || !uz(B) ? [A, B] : [B, A], od = [p.n[0] * 18, -p.n[1] * 18], x1 = X(o) + od[0], y1 = Y(o) + od[1], x2 = X(c) + od[0], y2 = Y(c) + od[1];
        h += zrak(x1, y1, x2, y2) + `<circle cx="${x2}" cy="${y2}" r="4" fill="${CRV}"/>` + laser(x1, y1, Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI);
    }
    if (belo) {
        let ko = 100; while (ko * s < 9) ko *= ko === 100 ? 5 : 2; const o = [X([0, 0]), Y([0, 0])], g = ko * s, g5 = g * (ko === 100 ? 10 : ko === 500 ? 2 : 5), sara = (id, k, b, w) => `<pattern id="${id}" width="${k}" height="${k}" patternUnits="userSpaceOnUse" x="${o[0] % k}" y="${o[1] % k}"><path d="M${k} 0H0V${k}" fill="none" stroke="${b}" stroke-width="${w}"/></pattern>`;
        const m = 1000 * s, razm = zum < 1.02 ? `<g pointer-events="none">` + ln(12, KY - 12, 12 + m, KY - 12, SIVO, 1.6) + ln(12, KY - 15, 12, KY - 9, SIVO, 1.2) + ln(12 + m, KY - 15, 12 + m, KY - 9, SIVO, 1.2) + tx(12 + m / 2, KY - 16, "1 m", { "font-size": 8.5, fill: "#fff", ...oreol }) + "</g>" : "";
        return list(`<defs>${sara("mr1", g, "#12275a", .6)}${sara("mr5", g5, "#1b3673", .8)}</defs>` + pr(0, 0, KX, KY, PAPIR) + pr(0, 0, KX, KY, "url(#mr1)") + pr(0, 0, KX, KY, "url(#mr5)") + h + razm, "Tlocrt prostora", KX, KY, `data-mapa="${[KX / 2, (K1 / 2 - 3) * zum, s, sx, sy, zum].join()}"`);
    }
    return slika(odozgo(h, zum), novi ? "Laser iz ugla ka novom zidu " + novi : "Plan prostora odozgo", zum);
}
// ---------- prostor u 3D ----------
// a: ugao gledanja (radijani); zid okrenut ka nama je pun, zid koji zaklanja pogled je samo providna ivica, ali i on može da se izabere
export const najboljiUgao = (M, zid) => { const pl = M.plan(); let naj = [0, -1e9]; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12 + .35, v = M.lz().filter(w => pl[w]).reduce((s, w) => { const p = pl[w], k = -(p.n[0] * Math.sin(a) + p.n[1] * Math.cos(a)); return s + p.r.W0 * (k > .15 ? 1 + k * .3 : -.2) + (w === zid ? k > .35 ? 1e6 : k > .15 ? 5e5 : 0 : 0); }, 0); if (v > naj[1] + 1e-6) naj = [a, v]; } return naj[0]; };
// osnove zidova odozgo sa debljinom i popunjenim uglovima: { w, H, h, p: konveksan mnogougao (prva ivica je lice), boc, telo } – isto pravilo kao za SketchUp (osnoveZidova u merenje/index.html)
function osnove3(M, pl, l, puna, z) {
    const T = (p, x, d) => [p.O[0] + p.u[0] * x + p.n[0] * d, p.O[1] + p.u[1] * x + p.n[1] * d], tl = tela(M, pl, l), kr = new Set(tl.map(q => q.k)), uT = new Set(tl.flatMap(q => [q.k, q.d])), o = [];
    // debljina 100 mm, a kad je odmah iza drugi zid (susedna prostorija) pola razmaka
    const de = {}; for (const w of l) { const p = pl[w]; let t = M.debZ ? M.debZ(w) : 100; for (const q of l) { const b = pl[q]; if (q === w || p.n[0] * b.n[0] + p.n[1] * b.n[1] > -.98) continue; const g = -((b.O[0] - p.O[0]) * p.n[0] + (b.O[1] - p.O[1]) * p.n[1]), x = [[0, 0], [b.r.W0, 0]].map(([k]) => T(b, k, 0)).map(k => (k[0] - p.O[0]) * p.u[0] + (k[1] - p.O[1]) * p.u[1]); if (g > 1 && g < 2 * t && Math.min(...x) < p.r.W0 - 5 && Math.max(...x) > 5) t = Math.min(t, g / 2); } de[w] = t; }
    const vis = w => puna(w) || uT.has(w) ? pl[w].r.H : Math.min(pl[w].r.H, 500);
    const spoj = (a, b) => { const p = pl[a], q = pl[b], k = p.u[0] * q.n[0] + p.u[1] * q.n[1]; return Math.abs(k) < .02 ? null : { k, a: (-de[b] + de[a] * (p.n[0] * q.n[0] + p.n[1] * q.n[1])) / k }; }, S = (w, s) => { const n = M.sused(w, s); return n && pl[n] ? n : null; };
    const dodir = w => { const c = T(pl[w], pl[w].r.W0, 0); return l.find(q => q !== w && !S(q, "L") && Math.hypot(pl[q].O[0] - c[0], pl[q].O[1] - c[1]) < 100) || null; };
    for (const w of l) { if (kr.has(w)) continue; const p = pl[w], t = de[w], W = p.r.W0, n = S(w, "R") || dodir(w), m = S(w, "L") || l.find(q => !S(q, "R") && dodir(q) === w) || null; let x1 = 0, x2 = W, s;
        if (n && (s = spoj(w, n)) && s.k > 0 && s.a < 0 && -s.a < W / 2) x2 = W + s.a;
        if (m && (s = spoj(m, w)) && s.k > 0) { const q = pl[m], x = (q.O[0] + q.u[0] * (q.r.W0 + s.a) - q.n[0] * de[m] - p.O[0]) * p.u[0] + (q.O[1] + q.u[1] * (q.r.W0 + s.a) - q.n[1] * de[m] - p.O[1]) * p.u[1]; if (x > 0 && x < W / 2) x1 = x; }
        if (!uT.has(w)) o.push({ w, H: p.r.H, h: vis(w), lice: true, p: [T(p, 0, 0), T(p, W, 0), T(p, x2, -t), T(p, x1, -t)] });
        if (n && !kr.has(n) && (s = spoj(w, n)) && s.k < 0) { const q = pl[n], C = T(p, W, 0), P = [C]; if (Math.hypot(q.O[0] - C[0], q.O[1] - C[1]) > .5) P.push(T(q, 0, 0)); P.push(T(q, 0, -de[n])); if (s.a < Math.max(t, de[n]) * 4) P.push(T(p, W + s.a, -t)); P.push(T(p, W, -t)); o.push({ w, H: p.r.H, h: Math.min(Math.max(vis(w), vis(n)), p.r.H, q.r.H), p: P }); }
        for (const q of bocni(M, pl, [w])) { const a = q.s === "L" ? 0 : W, b = q.s === "L" ? -100 : W + 100, h = puna(w, q.n) ? p.r.H : Math.min(p.r.H, 500); o.push({ w, boc: q.s, H: p.r.H, h, p: [T(p, a, DUB_ZIDICA), T(p, a, 0), T(p, b, 0), T(p, b, DUB_ZIDICA)] }, { w, H: p.r.H, h: Math.max(h, vis(w)), p: [T(p, a, 0), T(p, a, -t), T(p, b, -t), T(p, b, 0)] }); } }
    // niža prostorija uz višu: zid između je do više visine sa obe strane
    for (const q of o) if (q.lice) { const p = pl[q.w], b = l.map(w => pl[w]).find(k => k !== p && p.n[0] * k.n[0] + p.n[1] * k.n[1] < -.98 && Math.abs(-((k.O[0] - p.O[0]) * p.n[0] + (k.O[1] - p.O[1]) * p.n[1]) - 2 * de[q.w]) < 2 && k.r.H > p.r.H + 1 && (() => { const x = [0, k.r.W0].map(t => (k.O[0] + k.u[0] * t - p.O[0]) * p.u[0] + (k.O[1] + k.u[1] * t - p.O[1]) * p.u[1]); return Math.min(p.r.W0, Math.max(...x)) - Math.max(0, Math.min(...x)) > p.r.W0 * .9; })()); if (b && q.h > 500) { q.H = q.h = b.r.H; } }
    for (const q of tl) o.push({ w: q.d, telo: q, H: q.H, h: q.H, p: q.T });
    for (const q of stubovi(M, l, z)) { const p = pl[q.w], x1 = Math.max(0, q.x1), x2 = Math.min(p.r.W0, q.x2), H = Math.min(q.H, p.r.H); if (x2 - x1 > 1) o.push({ w: q.w, stub: true, H, h: Math.min(H, vis(q.w)), p: [T(p, x1, q.do), T(p, x2, q.do), T(p, x2, q.od), T(p, x1, q.od)] }); }
    for (const q of o) { const P = q.p; if (P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) < 0) { q.p = [P[1], P[0], ...P.slice(2).reverse()]; } }   // uvek isti smer; prva ivica ostaje lice
    return o;
}
// sve što je uneto na zidu, u 3D (korisnik 25.12.): pločice sa fugama, pa sličice elemenata; t(x, v) = tačka zida na slici
function naZidu3(z, w, W, H, t) {
    const S = (x, v) => t(Math.max(0, Math.min(W, x)), Math.max(0, Math.min(H, v))), pol = (l, f, o) => pg(l.map(q => S(q[0], q[1])), f, o), cet = (a, b, c, d, f, o = {}) => pol([[a, c], [b, c], [b, d], [a, d]], f, { stroke: TAMNO, "stroke-width": .8, ...o }), lin = (a, b, c, d, boja, sir) => { const p = S(a, b), q = S(c, d); return ln(p[0], p[1], q[0], q[1], boja, sir); };
    const krug = (x, v, r, f) => pol(Array.from({ length: 12 }, (_, i) => [x + r * Math.cos(i * Math.PI / 6), v + r * Math.sin(i * Math.PI / 6)]), f);
    const pl = ((z.zidovi || {})[w] || {}).plocice; let h = "";
    if (pl && pl.x2 - pl.x1 > 1) { const D = pl.x2 - pl.x1, g = x => (x - pl.x1) / D, dn = x => pl.p1_levo + (pl.p1_desno - pl.p1_levo) * g(x), gr = x => pl.p2_levo + (pl.p2_desno - pl.p2_levo) * g(x); let m = "";
        for (let x = pl.x1 + 300; x < pl.x2 - 20; x += 300) m += dn(x) < H ? lin(x, dn(x), x, gr(x), "#5f8f9f", .6) : "";
        for (let v = 300; v < Math.max(gr(pl.x1), gr(pl.x2)) - dn(pl.x1) - 20; v += 300) if (dn(pl.x1) + v < H) m += lin(pl.x1, dn(pl.x1) + v, pl.x2, dn(pl.x2) + v, "#5f8f9f", .6);
        if (Math.min(dn(pl.x1), dn(pl.x2)) < H) h += `<g data-na-zidu="plocice">${pol([[pl.x1, dn(pl.x1)], [pl.x2, dn(pl.x2)], [pl.x2, gr(pl.x2)], [pl.x1, gr(pl.x1)]], "#a7ccd8", { stroke: "#5f8f9f", "stroke-width": .8 })}${m}</g>`; }
    const veliki = e => e.tip === "prozor" || e.tip === "vrata" || e.tip === "otvorz";
    for (const e of z.elementi.filter(x => x.zid === w && x.tip !== "stub" && x.tip !== "zidic").sort((a, b) => veliki(b) - veliki(a))) {
        let { x1, x2, y1, y2 } = e; if (y1 >= H) continue; const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, naj = 130; let s = "";   // sitno se crta malo veće, da se vidi
        if (x2 - x1 < naj) { x1 = cx - naj / 2; x2 = cx + naj / 2; } if (y2 - y1 < naj) { y1 = cy - naj / 2; y2 = cy + naj / 2; }
        const b = x2 - x1, v = y2 - y1, m = Math.min(b, v);
        if (e.tip === "kosina" && e.zona && e.zona.tacke) s = pol(e.zona.tacke, STRANA, { stroke: LIN, "stroke-width": .8 });
        else if (e.tip === "prozor") s = cet(x1, x2, y1, y2, "#8fc7ee") + lin(cx, y1, cx, y2, "#fff", 1.4) + lin(x1, cy, x2, cy, "#fff", 1.4);
        else if (e.tip === "vrata") s = cet(x1, x2, y1, y2, "#b98a55") + (H > 1000 ? krug(x2 - b * .12, y1 + v * .5, 35, "#fff") : "");
        else if (e.tip === "otvorz" || e.tip === "nisa") s = cet(x1, x2, y1, y2, "#5d6b85");
        else if (/^(uticnica|duo|trofazna|tv|prekidac)$/.test(e.tip)) s = cet(x1, x2, y1, y2, "#fff") + krug(cx, cy, m * .28, e.tip === "trofazna" ? "#c0392b" : TAMNO);
        else if (e.tip === "voda") s = cet(x1, x2, y1, y2, "#1d8a99") + krug(x1 + b * .25, y1 + v * .65, m * .15, "#ff6a58") + krug(x1 + b * .75, y1 + v * .65, m * .15, "#7cc0ff") + krug(cx, y1 + v * .28, m * .18, "#e6ebf5");
        else s = cet(x1, x2, y1, y2, { bojler: "#dfe8ef", radijator: "#dfe8ef", gas: "#d08a00", aspirator: "#6b7280" }[e.tip] || ZUTA) + (e.tip === "radijator" ? [.2, .4, .6, .8].map(q => lin(x1 + b * q, y1 + v * .12, x1 + b * q, y2 - v * .12, "#7f8da3", .8)).join("") : "");
        h += `<g data-na-zidu="${e.tip}">${s}</g>`; }
    return h;
}
// mera koja se sada uzima, kao dve tačke u prostoru [x, y, visina]; null = nije na zidu
export function mera3(M, x, v = null) {
    const n = x.p.split("."), z = n[n.length - 1], pl = M.plan(), w = x.w, p = pl[w], T = (q, d, h, o = 0) => [q.O[0] + q.u[0] * d + q.n[0] * o, q.O[1] + q.u[1] * d + q.n[1] * o, h];
    if (n[0] === "ug") { const A = pl[n[1][0]], B = pl[n[1][1]], b = M.baza(n[1]) || 0; return A && B ? [T(A, A.r.W0 - (b || 600), 1000), T(B, b || 800, 1000)] : null; }
    if (!p || n[0] === "pr" || n[0] === "sob") return null; const W = p.r.W0, H = p.r.H;
    if (!x.e) return z === "visina" ? [T(p, W / 2, 0), T(p, W / 2, H)] : z === "s600" ? [T(p, 0, 900, 600), T(p, W, 900, 600)] : z === "kuhinja" ? [T(p, 0, 900), T(p, W * .7, 900)] : /^(sirina|iznad)$/.test(z) ? [T(p, 0, H * .38), T(p, W, H * .38)] : null;
    const e = M.nadji(x.e), b = M.el(e), ds = e.od === "desni", c = v == null ? M.val(x) : v;
    if (/^[LRX]$/.test(z)) return [T(p, ds ? W : 0, b.cy), T(p, z === "L" ? b.x1 : z === "R" ? b.x2 : b.cx, b.cy)];
    if (/^(D|G|Y|H1|H2)$/.test(z)) { const q = z === "H1" ? b.x1 : z === "H2" ? b.x2 : b.cx, g = z === "G" ? b.y2 : z === "D" ? e.gore && M.jedna(e) ? b.y2 : b.y1 : z === "Y" ? b.cy : c - M.S().pod; return [T(p, q, e.gore ? H : 0), T(p, q, g)]; }
    return /^(viri|dub|duz|od1|od2)$/.test(z) ? [T(p, b.cx, b.cy), T(p, b.cx, b.cy, Math.max(b.viri || 0, 300))] : null;
}
export const crtez3D = (M, z, a, o) => M.brzo ? M.brzo(() => prostor3d(M, z, a, o)) : prostor3d(M, z, a, o);
function prostor3d(M, z, a, { izabran = null, mera: mr = null, nema = [], slovo = 1, belo = false, kadar = [350, 250], nagib = null } = {}) {
    const { LIN, POD, ZID, STRANA } = belo ? BELO : OSN, [K0, K1] = belo ? kadar : [350, 250], kv = nagib == null ? .88 : Math.cos(nagib), kd = nagib == null ? .47 : Math.sin(nagib);
    const pl = M.plan(), l = M.lz().filter(w => pl[w]), si = Math.sin(a), co = Math.cos(a), dub = (x, y) => x * si + y * co, P = (x, y, v) => [x * co - y * si, -(v * kv + dub(x, y) * kd)], kaNama = n => -(n[0] * si + n[1] * co) > .02, pun = n => -(n[0] * si + n[1] * co) > -.14;   // zid gledan skoro sa ivice ništa ne zaklanja, pa ostaje pune visine (bez rupe do suseda)
    const O = osnove3(M, pl, l, (w, n) => pun(n || pl[w].n), z), T = O.flatMap(q => q.p.flatMap(t => [P(t[0], t[1], 0), P(t[0], t[1], q.H)])), x0 = Math.min(...T.map(t => t[0])), x1 = Math.max(...T.map(t => t[0])), y0 = Math.min(...T.map(t => t[1])), y1 = Math.max(...T.map(t => t[1])), s = Math.min((K0 - (belo ? 70 : 34)) / Math.max(x1 - x0, 1), (K1 - (belo ? 70 : 34)) / Math.max(y1 - y0, 1)), E = t => [K0 / 2 + (t[0] - (x0 + x1) / 2) * s, K1 / 2 + (t[1] - (y0 + y1) / 2) * s], E3 = (t, v) => E(P(t[0], t[1], v)), na = (p, x, v) => E3([p.O[0] + p.u[0] * x, p.O[1] + p.u[1] * x], v);
    let h = M.prostorije().filter(q => !q.bezPoda).map(q => pg(q.tacke.map(t => E3(t, 0)), POD, { opacity: .55 })).join("");
    const unutra = (Q, x, y) => Q.every((c, i) => { const d = Q[(i + 1) % Q.length]; return (d[0] - c[0]) * (y - c[1]) - (d[1] - c[1]) * (x - c[0]) > -1e-6 * Math.hypot(d[0] - c[0], d[1] - c[1]); });
    // vidljivi delovi strana: gde je uz stranu drugi zid, tu nema ni lica ni linije, pa su zidovi spojeni kao u pogledu odozgo
    const strane = O.map(q => q.p.map((c, i) => { const d = q.p[(i + 1) % q.p.length], L = Math.hypot(d[0] - c[0], d[1] - c[1]); if (L < .5) return []; const u = [(d[0] - c[0]) / L, (d[1] - c[1]) / L], n = [u[1], -u[0]], rez = new Set([0, L]);
        for (const r of O) if (r !== q) r.p.forEach((e, k) => { const f = r.p[(k + 1) % r.p.length], g = t => [(t[0] - c[0]) * u[0] + (t[1] - c[1]) * u[1], (t[0] - c[0]) * n[0] + (t[1] - c[1]) * n[1]], A = g(e), B = g(f); if (Math.abs(A[1]) < 1) rez.add(A[0]); if ((A[1] - .5) * (B[1] - .5) < 0) rez.add(A[0] + (B[0] - A[0]) * (A[1] - .5) / (A[1] - B[1])); });
        const R = [...rez].filter(x => x >= 0 && x <= L).sort((x, y) => x - y), out = [];
        for (let k = 0; k < R.length - 1; k++) { if (R[k + 1] - R[k] < .8) continue; const x = (R[k] + R[k + 1]) / 2, m = [c[0] + u[0] * x + n[0] * .5, c[1] + u[1] * x + n[1] * .5], dole = O.reduce((v, r) => r !== q && unutra(r.p, m[0], m[1]) ? Math.max(v, r.h) : v, 0); if (dole >= q.h - 50) continue; const pre = out[out.length - 1]; if (pre && Math.abs(pre.x2 - R[k]) < 1 && pre.dole === dole) pre.x2 = R[k + 1]; else out.push({ x1: R[k], x2: R[k + 1], dole }); }
        return out.map(o => ({ ...o, A: [c[0] + u[0] * o.x1, c[1] + u[1] * o.x1], B: [c[0] + u[0] * o.x2, c[1] + u[1] * o.x2], u, n, h: q.h, i })); }).flat());
    const sve = strane.flat(), blizu = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 2, nastavlja = (f, t) => sve.some(g => g !== f && g.n[0] * f.n[0] + g.n[1] * f.n[1] > .9995 && Math.abs(g.h - f.h) < 51 && Math.abs(g.dole - f.dole) < 51 && (blizu(g.A, t) || blizu(g.B, t)));
    // redosled crtanja: ono što je iza ide prvo
    const eks = O.map(q => q.p.map(t => [t[0] * co - t[1] * si, dub(t[0], t[1])])), dubina = (Q, x) => { let mn = 1e12, mx = -1e12; Q.forEach((c, i) => { const d = Q[(i + 1) % Q.length]; if ((c[0] - x) * (d[0] - x) > 0) return; const v = Math.abs(d[0] - c[0]) < 1e-6 ? [c[1], d[1]] : [c[1] + (d[1] - c[1]) * (x - c[0]) / (d[0] - c[0])]; mn = Math.min(mn, ...v); mx = Math.max(mx, ...v); }); return (mn + mx) / 2; };
    const iza = (i, j) => { const A = eks[i], B = eks[j], od = Math.max(Math.min(...A.map(t => t[0])), Math.min(...B.map(t => t[0]))), DO = Math.min(Math.max(...A.map(t => t[0])), Math.max(...B.map(t => t[0]))); if (DO - od < 1) return false; const x = (od + DO) / 2; return dubina(A, x) > dubina(B, x) + .01; };
    const ost = O.map((q, i) => i), red = [], sred = i => eks[i].reduce((v, t) => v + t[1], 0) / eks[i].length; while (ost.length) { let k = ost.find(i => !ost.some(j => j !== i && iza(j, i))); if (k == null) k = ost.reduce((x, i) => sred(i) > sred(x) ? i : x); red.push(k); ost.splice(ost.indexOf(k), 1); }
    const VRH = "#5577c4", crta = (p, q) => ln(p[0], p[1], q[0], q[1], LIN, belo ? 1 : 1.4, { "stroke-linecap": "round" });
    for (const i of red) { const q = O[i], F = strane[i].filter(f => kaNama(f.n)); h += `<g ${q.boc ? `data-boc="${q.w}:${q.boc}"` : `data-zid="${q.w}" style="cursor:pointer"`}>`;
        for (const f of F) { const lice = Math.abs(f.n[0] * pl[q.w].n[0] + f.n[1] * pl[q.w].n[1]) > .5, boja = q.w === izabran && !q.boc && !q.stub ? lice ? "#c8932a" : "#94691a" : nema.includes(q.w) ? "#1c2f5e" : lice ? ZID : STRANA; h += pg([E3(f.A, f.dole), E3(f.B, f.dole), E3(f.B, f.h), E3(f.A, f.h)], boja, { stroke: boja, "stroke-width": .5 }); }
        const w = q.w, p = pl[w], W = p.r.W0, cet = (b, c, d, e, boja, o) => pg([[b, d], [c, d], [c, e], [b, e]].map(t => na(p, t[0], t[1])), boja, o);
        if ((q.lice || q.telo) && kaNama(p.n)) h += naZidu3(z, w, W, q.h, (x, v) => na(p, x, v));
        h += pg(q.p.map(t => E3(t, q.h)), VRH, { stroke: VRH, "stroke-width": .5 });
        for (const f of F) { h += crta(E3(f.A, f.dole), E3(f.B, f.dole)); for (const t of [f.A, f.B]) if (!nastavlja(f, t)) h += crta(E3(t, f.dole), E3(t, f.h)); }
        for (const f of strane[i]) h += crta(E3(f.A, f.h), E3(f.B, f.h));
        h += "</g>"; }
    // zid koji bi zaklonio pogled je snižen, a njegova puna visina je isprekidana
    for (const w of l) if (!pun(pl[w].n) && O.some(q => q.w === w && q.lice)) { const p = pl[w]; h += pg([[0, 0], [p.r.W0, 0], [p.r.W0, p.r.H], [0, p.r.H]].map(t => na(p, t[0], t[1])), "none", { stroke: LIN, "stroke-width": .8, "stroke-dasharray": "4 3", opacity: .45, "pointer-events": "none" }) + `<g opacity=".5" pointer-events="none">${naZidu3(z, w, p.r.W0, p.r.H, (x, v) => na(p, x, v))}</g>`; }
    if (mr) { const [A, B] = mr.map(t => E3([t[0], t[1]], t[2])), L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, k = [-(B[1] - A[1]) / L * 7, (B[0] - A[0]) / L * 7]; h += `<g data-mera3="1" pointer-events="none">` + ln(A[0], A[1], B[0], B[1], "#0B1C45", 7) + [A, B].map(t => ln(t[0] - k[0], t[1] - k[1], t[0] + k[0], t[1] + k[1], CRV, 4)).join("") + ln(A[0], A[1], B[0], B[1], CRV, 4) + `<circle cx="${B[0]}" cy="${B[1]}" r="5" fill="${CRV}" stroke="#fff" stroke-width="1.5"/></g>`; }
    // kote u 3D: dužina svakog zida uz njegovu gornju ivicu (kod sniženog zida uz pod), i jedna visina
    if (belo) { let vis = null; for (const w of l) { if (!O.some(q => q.w === w && q.lice) || l.length > 6 && w !== izabran) continue; const p = pl[w], g = pun(p.n), v = g ? p.r.H : 0, a = na(p, 0, v), b = na(p, p.r.W0, v), D = Math.hypot(b[0] - a[0], b[1] - a[1]); if (D < 24) continue; let n = [-(b[1] - a[1]) / D, (b[0] - a[0]) / D]; if ((n[1] < 0) !== g) n = [-n[0], -n[1]]; const d = g ? 13 : 12; h += `<g pointer-events="none">${kota([a[0] + n[0] * d, a[1] + n[1] * d], [b[0] + n[0] * d, b[1] + n[1] * d], (M.S && !M.S().zidovi[w].sirina.m.length ? "≈ " : "") + Math.round(p.r.W0), { fs: 8.5 })}</g>`;
        if (g) for (const x of [0, p.r.W0]) { const c = na(p, x, 0); if (!vis || c[0] < vis.c[0]) vis = { c, v: na(p, x, p.r.H), H: p.r.H }; } }
        if (vis && kv > .3) h += `<g pointer-events="none">${kota([vis.c[0] - 14, vis.c[1]], [vis.v[0] - 14, vis.v[1]], String(Math.round(vis.H)), { fs: 8.5 })}</g>`; }
    const mesta = [];
    for (const q of O.filter(q => q.lice || q.telo)) { const p = pl[q.w], c4 = q.telo ? [0, 1].map(k => q.p.reduce((v, t) => v + t[k], 0) / q.p.length) : null; let c = q.telo && !kaNama(p.n) ? E3(c4, q.h * .5) : na(p, p.r.W0 / 2, q.h * .5); for (let k = 0; k < 12 && mesta.some(m => Math.hypot(m[0] - c[0], m[1] - c[1]) < 19 * slovo); k++) c = [c[0], c[1] + 6]; mesta.push(c);
        h += `<g data-zid="${q.w}" style="cursor:pointer"><circle cx="${c[0]}" cy="${c[1]}" r="${9 * slovo}" fill="${TAMNO}"/>` + tx(c[0], c[1] + 4.5 * slovo, q.w, { "font-size": 13 * slovo, fill: ZUTA }) + "</g>"; }
    if (belo) return list(pr(0, 0, K0, K1, PAPIR) + h, "Prostor u 3D, dodirnite zid", K0, K1); return `<svg viewBox="0 0 350 250" role="img" aria-label="Prostor u 3D, dodirnite zid">${h}</svg>`;
}
// ista slika iz sačuvanog zapisa (kod kupca), bez motora merenja
export function motorZapisa(z) {
    const l = (z.redosled_zidova || Object.keys(z.zidovi)).filter(w => z.zidovi[w]), pl = Object.fromEntries(l.map(w => { const q = z.zidovi[w]; return [w, { O: q.pocetak, u: q.pravac, n: q.normala, r: { W0: q.sirina_goli_zid, H: q.visina } }]; }));
    const M = { elementi: z.elementi, imena: (z.merenje || {}).imena, plan: () => pl, lz: () => l, spojSa: w => z.zidovi[w].spojen_sa || null, sused: (w, s) => z.zidovi[w][s === "L" ? "levo_zid" : "desno_zid"] || null, krajZ: (w, s) => z.zidovi[w][s === "L" ? "levi_kraj" : "desni_kraj"], prostorije: () => (z.prostorije || []).filter(q => (q.tacke || []).length > 2) };
    return M;
}
export function slikaZapisa(z) { const M = motorZapisa(z); return crtez3D(M, z, najboljiUgao(M)).replace("Prostor u 3D, dodirnite zid", "Izmereni prostor"); }
// mali plan pored naslova: koji zid se sada meri
export function maliPlan(M, w) {
    const pl = M.plan(), l = M.lz().filter(q => pl[q]); if (l.length < 2 || !pl[w]) return "";
    const K = l.map(q => { const p = pl[q]; return [q, p.O[0], p.O[1], p.O[0] + p.u[0] * p.r.W0, p.O[1] + p.u[1] * p.r.W0]; }), xs = K.flatMap(k => [k[1], k[3]]), ys = K.flatMap(k => [k[2], k[4]]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = Math.min(56 / Math.max(x1 - x0, 1), 40 / Math.max(y1 - y0, 1)), X = v => 40 + (v - (x0 + x1) / 2) * s, Y = v => 30 - (v - (y0 + y1) / 2) * s;
    const p = pl[w], k = K.find(q => q[0] === w), mx = X((k[1] + k[3]) / 2) + p.n[0] * 12, my = Y((k[2] + k[4]) / 2) - p.n[1] * 12;
    return `<svg viewBox="0 0 80 60" class="merac-koji" role="img" aria-label="Zid ${w} na planu">${K.sort((a, b) => (a[0] === w) - (b[0] === w)).map(q => ln(X(q[1]), Y(q[2]), X(q[3]), Y(q[4]), q[0] === w ? ZUTA : LIN, q[0] === w ? 7 : 4, { "stroke-linecap": "square" })).join("")}${tx(mx, my + 5, w, { "font-size": 15, fill: ZUTA })}</svg>`;
}
// male slike za izbor
const mala = s => `<svg viewBox="0 0 100 70" class="merac-mala" aria-hidden="true">${s}</svg>`, zidP = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="4"/>`, kuh = d => `<path d="${d}" fill="none" stroke="${ZUTA}" stroke-width="11"/>`, novi = d => `<path d="${d}" fill="none" stroke="${ZUTA}" stroke-width="5" stroke-linecap="round"/>`;
// novi zid i laser iz ugla ka njemu
const noviL = (x1, y1, x2, y2) => novi(`M${x1} ${y1}L${x2} ${y2}`) + ln(x1, y1, x2, y2, CRV, 1.8, { "stroke-dasharray": "4 3" }) + `<g transform="translate(${x1} ${y1}) rotate(${Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI}) scale(.55)">${laser(0, 0, 0)}</g>`;
const okvirZ = s => pr(15, 6, 70, 56, ZID, { stroke: "currentColor", "stroke-width": 2 }) + s;
export const SLICICE = {
    ravna: mala(zidP("M8 12H92") + kuh("M16 21H84")), "G-levo": mala(zidP("M12 66V10H92") + kuh("M20 60V19H86")), "G-desno": mala(zidP("M8 10H88V66") + kuh("M14 19H79V60")), P: mala(zidP("M12 66V10H88V66") + kuh("M20 60V19H80V60")),
    drugacije: mala(zidP("M10 60V34H36V10H90V44") + novi("M62 52v16M54 60h16")),
    nema: mala(okvirZ("")), pojas: mala(okvirZ(pr(16, 26, 68, 15, PLOC))), "od poda": mala(okvirZ(pr(16, 24, 68, 37, PLOC))), "do plafona": mala(okvirZ(pr(16, 7, 68, 54, PLOC))),
    zid: mala(zidP("M20 10H94") + zidP("M20 10V64")), slobodan: mala(zidP("M20 10H94") + novi("M20 24V60M12 50L20 60L28 50")),
    "90": mala(zidP("M8 14H72") + noviL(72, 14, 72, 62)), "270": mala(zidP("M8 56H60") + noviL(60, 56, 60, 8)), "180": mala(zidP("M8 35H50") + noviL(50, 35, 92, 35)), kosi: mala(zidP("M8 14H52") + noviL(52, 14, 88, 60)), zat: mala(zidP("M12 60V10H88V60") + noviL(88, 60, 12, 60)),
    a: mala(zidP("M8 40H50V8") + noviL(50, 40, 92, 40)), b: mala(zidP("M8 30H50V62") + noviL(50, 30, 50, 4)), z: mala(zidP("M8 14H92") + noviL(50, 14, 50, 62)), u: mala(zidP("M8 40H50V8") + noviL(50, 40, 84, 66)),
    napred: mala(zidP("M8 8H92") + pr(38, 10, 24, 22, "#a59d92") + novi("M50 34V64")), levo: mala(zidP("M8 8H92") + pr(38, 10, 24, 22, "#a59d92") + novi("M36 21H10")), desno: mala(zidP("M8 8H92") + pr(38, 10, 24, 22, "#a59d92") + novi("M64 21H90")), izzida: mala(zidP("M8 8H92") + novi("M50 12V62")),
    vrata: mala(pr(34, 8, 32, 56, "#b98a4a", { stroke: "currentColor", "stroke-width": 2 })), lift: mala(pr(26, 8, 48, 56, ZID, { stroke: "currentColor", "stroke-width": 2 }) + ln(50, 8, 50, 64, "currentColor", 2)), stepenice: mala(zidP("M12 62H30V48H48V34H66V20H86")), podest: mala(pr(20, 22, 60, 30, POD, { stroke: "currentColor", "stroke-width": 2 })), hodnik: mala(zidP("M12 14H88V64 M12 40H60V64"))
};
// šta se prevlači na zid u pregledu merenja: [tip, ime, sličica]; isti tipovi i sličice kao T u merenje/index.html
export const NA_ZID = [
    ["uticnica", "Utičnica", '<rect x="2" y="2" width="14" height="14" rx="2"/><circle cx="9" cy="9" r="3.5"/>'],
    ["voda", "Voda i odvod", '<path d="M9 2c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z"/>'],
    ["prozor", "Prozor", '<rect x="2" y="2" width="14" height="14"/><path d="M9 2v14M2 9h14"/>'],
    ["vrata", "Vrata", '<path d="M4 17V1h10v16"/><circle cx="11.5" cy="9" r=".8"/>'],
    ["prekidac", "Prekidač", '<rect x="3" y="2" width="12" height="14" rx="2"/><path d="M6 9h6M9 5v8"/>'],
    ["aspirator", "Odvod aspiratora", '<circle cx="9" cy="9" r="7"/><path d="M9 2v14M2 9h14"/>'],
    ["trofazna", "Trofazna", '<circle cx="9" cy="9" r="7"/><circle cx="9" cy="6" r=".8"/><circle cx="6" cy="11" r=".8"/><circle cx="12" cy="11" r=".8"/>'],
    ["led", "LED 220", '<path d="M6 12a5 5 0 1 1 6 0v2H6zM7 16.5h4"/>'],
    ["tv", "TV i internet", '<rect x="2" y="3" width="14" height="10"/><path d="M6 16h6"/>'],
    ["tabla", "Razvodna tabla", '<rect x="2" y="2" width="14" height="14"/><path d="M10 4L7 9h4l-3 5"/>'],
    ["gas", "Gas", '<path d="M9 2c1 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 2 2 2 1-2 0-4 1-7z"/>'],
    ["bojler", "Bojler", '<rect x="4" y="1" width="10" height="13" rx="3"/><path d="M7 14v3M11 14v3"/>'],
    ["ventilacija", "Ventilacija", '<rect x="2" y="2" width="14" height="14"/><path d="M4 6h10M4 9h10M4 12h10"/>'],
    ["otvorz", "Otvor u zidu", '<path d="M1 2h16v15h-4V6H5v11H1z"/>'],
    ["nisa", "Niša", '<rect x="1" y="1" width="16" height="16"/><path d="M5 5h8v8H5zM1 1l4 4M17 1l-4 4M1 17l4-4M17 17l-4-4"/>'],
    ["radijator", "Radijator", '<rect x="2" y="4" width="14" height="10"/><path d="M6 4v10M9 4v10M12 4v10"/>'],
    ["stub", "Stub", '<path d="M5 2h8M5 16h8M6 2v14M12 2v14"/>'],
    ["greda", "Greda", '<rect x="1" y="4" width="16" height="6"/>'],
    ["kosina", "Kosina", '<path d="M2 16V9L16 2v14z"/>'],
    ["cev", "Cev", '<path d="M7 1v16M11 1v16"/>'],
    ["zidic", "Zidić", '<path d="M2 16V8h10l4-3v8l-4 3zM12 8v8"/>'],
    ["drugo", "Drugo", '<circle cx="4" cy="9" r="1.2"/><circle cx="9" cy="9" r="1.2"/><circle cx="14" cy="9" r="1.2"/>'],
];
// zumiranje crteža (25.12.): točkić miša približava oko strelice, na telefonu dva prsta; osvezi() posle svakog novog crtanja. Poziva se pre ostalih osluškivača.
// crtaj(k): crtež ume da se nacrta za dato uvećanje (pogled odozgo) – tada se samo razmiče, a linije ostaju tanke (28.12.); pamti: pogled posle novog crtanja ostaje
export function zumSlike(d, { vuci = false, crtaj = null, pamti = null } = {}) {
    const dug = document.createElement("div"); dug.className = "zum-dugmad"; d.classList.add("ima-zum");
    for (const [t, ime, f] of [["＋", "Približi", 1.5], ["−", "Udalji", 1 / 1.5], ["⤢", "Cela slika", 0]]) { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.title = ime; b.setAttribute("aria-label", ime); b.onclick = ev => { ev.stopPropagation(); if (!f) { k = 1; cx = cy = .5; } else k = Math.max(1, Math.min(8, k * f)); osvezi(); }; dug.append(b); }
    for (const v of ["pointerdown", "pointerup", "contextmenu"]) dug.addEventListener(v, e => e.stopPropagation());
    let k = pamti && pamti.k || 1, cx = pamti && pamti.k ? pamti.cx : .5, cy = pamti && pamti.k ? pamti.cy : .5, osnova = null, dva = null, kc = 1;
    const osvezi = () => { let s = d.querySelector("svg"); if (!s) return;
        if (crtaj && !dva && Math.abs(kc - k) > .001) { const n = document.createElement("div"); n.innerHTML = crtaj(k); s.replaceWith(n.firstElementChild); s = d.querySelector("svg"); kc = k; }   // dok su dva prsta na slici crtež se samo uvećava, pa se nacrta kad se podignu
        if (!s.dataset.vb) s.dataset.vb = s.getAttribute("viewBox"); osnova = s.dataset.vb.split(/[ ,]+/).map(Number); const [x, y, w, h] = osnova, W = w / k, H = h / k; cx = Math.max(.5 / k, Math.min(1 - .5 / k, cx)); cy = Math.max(.5 / k, Math.min(1 - .5 / k, cy)); s.setAttribute("viewBox", `${x + cx * w - W / 2} ${y + cy * h - H / 2} ${W} ${H}`); if (dug.parentNode !== d) d.append(dug); dug.classList.toggle("uvecano", k > 1.01); if (pamti) Object.assign(pamti, { k, cx, cy }); };
    const oko = (px, py, n) => { const s = d.querySelector("svg"), q = s && s.getScreenCTM(); if (!q || !osnova) return; const t = new DOMPoint(px, py).matrixTransform(q.inverse()), fx = (t.x - osnova[0]) / osnova[2], fy = (t.y - osnova[1]) / osnova[3], z = Math.max(1, Math.min(8, n)); cx = fx + (cx - fx) * k / z; cy = fy + (cy - fy) * k / z; k = z; osvezi(); };
    d.addEventListener("wheel", e => { e.preventDefault(); osvezi(); oko(e.clientX, e.clientY, k * Math.exp(-Math.sign(e.deltaY) * Math.min(120, Math.abs(e.deltaY)) * .0016)); }, { passive: false });
    const raz = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    d.addEventListener("touchstart", e => { if (e.touches.length === 2) { osvezi(); dva = { r: raz(e.touches), k }; } }, { passive: true });
    d.addEventListener("touchmove", e => { if (!dva || e.touches.length !== 2) return; e.preventDefault(); const t = e.touches; oko((t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2, dva.k * raz(t) / dva.r); }, { passive: false });
    for (const v of ["touchend", "touchcancel"]) d.addEventListener(v, e => { if (!e.touches.length) setTimeout(() => { const b = dva; dva = null; if (b) osvezi(); }, 0); });
    for (const v of ["pointermove", "pointerup"]) d.addEventListener(v, e => { if (dva) e.stopImmediatePropagation(); });      // dva prsta ne okreću i ne biraju zid
    // uvećana slika se pomera prevlačenjem, a posle prevlačenja klik ne bira ništa
    if (vuci) { let p = null, pomeren = false; d.addEventListener("pointerdown", e => { pomeren = false; p = k > 1.01 && !e.button ? [e.clientX, e.clientY] : null; }); d.addEventListener("pointermove", e => { if (!p || dva) return; if (!pomeren && Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 7) return; const s = d.querySelector("svg"), m = s && s.getScreenCTM(); if (!m) return; cx -= (e.clientX - p[0]) / m.a / osnova[2]; cy -= (e.clientY - p[1]) / m.d / osnova[3]; p = [e.clientX, e.clientY]; pomeren = true; osvezi(); });
        for (const v of ["pointerup", "pointercancel", "pointerleave"]) d.addEventListener(v, () => { p = null; }); d.addEventListener("click", e => { if (pomeren) { pomeren = false; e.stopImmediatePropagation(); } }, true); }
    osvezi(); return { osvezi, uvecanje: () => kc, vrati: () => { k = 1; cx = cy = .5; osvezi(); } };
}
// zid sa pločicama i tri visine: od poda do pločica, visina pločica, od pločica do plafona
export function visinePlocica(d, t, H) {
    const G = 12, P = 168, Y = v => P - (P - G) * v / H, br = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, "."); let s = pr(20, G, 130, P - G, ZID, { stroke: LIN, "stroke-width": 1.8 }) + pr(20, Y(t), 130, Y(d) - Y(t), PLOC, { opacity: .8 }) + ln(8, P, 170, P, POD, 5);
    const red = [[t, H, "do plafona"], [d, t, "pločice"], [0, d, "od poda do pločica"]].filter(q => q[1] - q[0] > .5), y = red.map(([a, b]) => (Y(a) + Y(b)) / 2); for (let i = 1; i < y.length; i++) y[i] = Math.max(y[i], y[i - 1] + 19); for (let i = y.length - 1, m = 168; i >= 0; i--, m -= 19) y[i] = Math.min(y[i], m);
    red.forEach(([a, b, ime], i) => { s += ln(166, Y(a), 166, Y(b), ZUTA, 2) + ln(161, Y(a), 171, Y(a), ZUTA, 2) + ln(161, Y(b), 171, Y(b), ZUTA, 2) + ln(170, (Y(a) + Y(b)) / 2, 180, y[i], ZUTA, 1) + `<text x="185" y="${y[i] + 5}" fill="#fff" font-size="15"><tspan font-weight="800">${br(b - a)}</tspan><tspan font-size="12" fill="#B9CCF2"> ${ime}</tspan></text>`; });
    return `<svg viewBox="0 0 350 180" role="img" aria-label="Pločice: ${red.map(([a, b, i]) => `${i} ${br(b - a)} mm`).join(", ")}">${pr(0, 0, 350, 180, "#0B1C45", { rx: 14 })}${s}</svg>`;
}
