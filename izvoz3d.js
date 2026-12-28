// ⬆ Izvezi projekat uvezen iz SketchUp-a u trenutnom stanju (28.12.): ploče iz skice (tačke u cm, front ka −y) → oblik u osama ploče + položaj u osama nacrta.
// Dodatak 2.12.0 (nacrtaj_ploce) ih crta. Nacrt: x udesno → −X, front → +Y, početak = levi zadnji ugao na podu (isto kao kuhinja iz aplikacije).
const oduzmi = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], duz = a => Math.hypot(...a), jed = a => { const d = duz(a); return d > 1e-9 ? a.map(v => v / d) : null; };
const sred = f => [0, 1, 2].map(i => f.reduce((s, q) => s + q[i], 0) / f.length), z4 = v => { const r = Math.round(v * 1e4) / 1e4; return r === 0 ? 0 : r; }, z3 = v => { const r = Math.round(v * 1e3) / 1e3; return r === 0 ? 0 : r; };
const normala = f => { const n = [0, 0, 0]; for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); } return jed(n); };
const povrsina = l => l.reduce((s, a, i) => { const b = l[(i + 1) % l.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

// jedna ploča: { p: [lice, lice], iv: { d1, d2, s1, s2 }, r: [otvori] }; kant = trake po ivicama; godS = god ide po širini. null = nije ravna ploča
export function oblikPloce({ p, iv = {}, r = [] }, kant = {}, godS = false) {
    const [A, B] = p || []; if (!A || !B || A.length < 3 || B.length < 3) return null;
    const nA = normala(A), nB = normala(B); if (!nA || !nB || Math.abs(dot(nA, nB)) < 0.9995) return null;
    let Z = nA, t = dot(oduzmi(B[0], A[0]), Z); if (t < 0) { Z = Z.map(v => -v); t = -t; } if (t < 0.01) return null;
    const uRavni = v => { const k = dot(v, Z); return jed(v.map((q, i) => q - k * Z[i])); };
    const izmedju = (a, b) => iv[a] && iv[b] && iv[a].length && iv[b].length ? uRavni(oduzmi(sred(iv[b]), sred(iv[a]))) : null;
    // pravac dužine: najduža ivica velikog lica koja ide od kratke do kratke strane (s1 → s2); bez ivica – najduža ivica
    const ivice = A.map((a, i) => oduzmi(A[(i + 1) % A.length], a)).sort((a, b) => duz(b) - duz(a)), s = izmedju("s1", "s2"), d = izmedju("d1", "d2");
    const prati = v => { const e = ivice.map(uRavni).find(q => q && Math.abs(dot(q, v)) > 0.9999); return e ? (dot(e, v) < 0 ? e.map(q => -q) : e) : v; };
    let L = s ? prati(s) : d ? cross(prati(d), Z) : uRavni(ivice[0]); if (!L) return null;
    const X = godS ? cross(Z, L) : L, Y = cross(Z, X);
    const u2 = q => { const v = oduzmi(q, A[0]); return [dot(v, X), dot(v, Y)]; };
    let a = A.map(u2), b = B.map(u2);
    const okreni = l => povrsina(l) < 0 ? [...l].reverse() : l; a = okreni(a); b = okreni(b);
    if (b.length === a.length) { let naj = null; for (let k = 0; k < b.length; k++) { const q = a.map((_, i) => b[(i + k) % b.length]), g = q.reduce((m, v, i) => m + Math.hypot(v[0] - a[i][0], v[1] - a[i][1]), 0); if (!naj || g < naj.g) naj = { g, q }; } b = naj.q; } else b = a;
    const rupe = r.map(f => f.map(u2)).map(l => povrsina(l) > 0 ? [...l].reverse() : l);
    const mn = [0, 1].map(i => Math.min(...a.map(q => q[i]), ...b.map(q => q[i]))), pom = l => l.map(q => [z3(q[0] - mn[0]), z3(q[1] - mn[1])]);
    // traka: ivica obrisa pripada strani iz modela čija je sredina na njoj
    const k = a.map(() => null);
    for (const st of ["d1", "d2", "s1", "s2"]) { if (!kant[st] || !iv[st]) continue; const c = u2(sred(iv[st])); let naj = null;
        a.forEach((q, i) => { const w = a[(i + 1) % a.length], e = [(q[0] + w[0] + b[i][0] + b[(i + 1) % a.length][0]) / 4, (q[1] + w[1] + b[i][1] + b[(i + 1) % a.length][1]) / 4], g = Math.hypot(e[0] - c[0], e[1] - c[1]); if (!naj || g < naj.g) naj = { g, i }; }); k[naj.i] = kant[st]; }
    a = pom(a); b = pom(b);
    return { a, ...(JSON.stringify(a) === JSON.stringify(b) ? {} : { b }), t: z3(t), ...(rupe.length ? { r: rupe.map(pom) } : {}), k, o: A[0].map((v, i) => z4(v + X[i] * mn[0] + Y[i] * mn[1])), X, Y };
}

// ploce: [{ g, naziv, mat, kant, godS, p, iv, r }] (cm, front ka −y), grupe: { id: naziv }, rod: { id: id nadgrupe }
export function modelIzPloca(ploce, grupe = {}, rod = {}) {
    const sve = ploce.flatMap(x => (x.p || []).flat()), mn = i => Math.min(...sve.map(q => q[i])), mx = i => Math.max(...sve.map(q => q[i]));
    if (!sve.length) return null;
    const x0 = mn(0), y1 = mx(1), pod = mn(2) >= -0.05 && mn(2) <= 250 ? 0 : mn(2), uNacrt = ([x, y, z]) => [x0 - x, y1 - y, z - pod], lica = l => l.map(uNacrt);
    const out = []; let nije = 0;
    for (const x of ploce) {
        const o = oblikPloce({ p: (x.p || []).map(lica), iv: Object.fromEntries(Object.entries(x.iv || {}).map(([s, f]) => [s, lica(f)])), r: (x.r || []).map(lica) }, x.kant, x.godS);
        if (o) out.push({ g: String(x.g || ""), naziv: x.naziv, mat: x.mat, ...o }); else nije++;
    }
    if (!out.length) return null;
    // samo grupe u kojima ima ploča, sa svojim nadgrupama; jedna grupa oko svega (cela kuhinja) se ne ponavlja, jer dodatak pravi svoju
    const treba = new Set(); for (const x of out) { let g = x.g, n = 0; while (g && grupe[g] !== undefined && !treba.has(g) && n++ < 50) { treba.add(g); g = String(rod[g] || ""); } if (grupe[x.g] === undefined) x.g = ""; }
    let gr = [...treba].map(id => ({ id, naziv: grupe[id], rod: treba.has(String(rod[id] || "")) ? String(rod[id]) : "" }));
    for (;;) { const vrh = gr.filter(g => !g.rod); if (vrh.length !== 1 || out.some(x => !x.g || x.g === vrh[0].id)) break; const id = vrh[0].id; gr = gr.filter(g => g.id !== id).map(g => g.rod === id ? { ...g, rod: "" } : g); }
    // okvir svakog elementa: obris uz miš dok se bira anker tačka (x udesno, y od zida, z od poda)
    const vrhG = id => { let g = gr.find(q => q.id === id); while (g && g.rod) g = gr.find(q => q.id === g.rod); return g || { id: "", naziv: "ploče" }; }, okviri = new Map();
    out.forEach(x => { const g = vrhG(x.g), Z = cross(x.X, x.Y), o = okviri.get(g.id) || { naziv: g.naziv, b: [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity] };
        for (const h of [0, x.t]) for (const q of x.a) { const T = [0, 1, 2].map(i => x.o[i] + x.X[i] * q[0] + x.Y[i] * q[1] + Z[i] * h); [-T[0], T[1], T[2]].forEach((v, i) => { o.b[2 * i] = Math.min(o.b[2 * i], z3(v)); o.b[2 * i + 1] = Math.max(o.b[2 * i + 1], z3(v)); }); }
        okviri.set(g.id, o); });
    return { format: "mist-ploce-model", verzija: 1, jedinica: "cm", zidovi: [{ kljuc: "A", uloga: "nazad", pocetak: [0, 0], pravac: [1, 0], normala: [0, 1] }],
        elementi: [...okviri.values()].map((o, i) => ({ naziv: o.naziv, kljuc: "A:p:" + i, zid: "A", x: 0, delovi: [{ naziv: o.naziv, box: o.b }] })), grupe: gr, ploce: out, preskoceno: nije };
}
