// 3D pregled elemenata: izabrani element (ili grupa) vidi se ceo, ostali su providni ili sakriveni – nikad ne zaklanjaju.
// Podaci su ploče u prostoru (cm): iz skice aplikacije po SketchUp modelu (tačke ploča iz modela) ili iz modela aplikacije (kuhinja, garderober).
// Srednji (ili levi) taster miša i jedan prst: okretanje · točkić i dva prsta: zum · desni taster ili Shift: pomeranje · dupli klik: početak.
// x desno, y unazad (od posmatrača), z gore.
import { obrisIzreza } from "./usek.js";
import { tamnaBoja } from "./linije.js";
import { brojSarki } from "./okov.js";
import { nogiceElementa, dekoNogice } from "./spoljni.js";

// mere u mm, sa jednom decimalom samo kad nije ceo broj (348,5)
export const mm1 = cm => { const v = Math.round(cm * 100) / 10; return (Number.isInteger(v) ? String(v) : v.toFixed(1)).replace(".", ","); };
const pl = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const raz = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const jed = a => { const d = Math.hypot(...a) || 1; return a.map(v => v / d); };
export const normala = f => {
    const n = [0, 0, 0];
    for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
    return jed(n);
};
// mnogougao → trouglovi (radi i za ploče sa isečenim uglom)
export function trouglovi(f) {
    const n = normala(f), o = [0, 1, 2].sort((a, b) => Math.abs(n[b]) - Math.abs(n[a]))[0], [u, v] = [0, 1, 2].filter(i => i !== o), q = f.map(t => [t[u], t[v]]);
    const kr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const pov = q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0), zn = pov < 0 ? -1 : 1, idx = f.map((_, i) => i), out = [];
    while (idx.length > 3) {
        let nadjen = false;
        for (let i = 0; i < idx.length; i++) {
            const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
            if (kr(q[a], q[b], q[c]) * zn <= 1e-9) continue;
            if (idx.some(j => j !== a && j !== b && j !== c && kr(q[a], q[b], q[j]) * zn > 1e-9 && kr(q[b], q[c], q[j]) * zn > 1e-9 && kr(q[c], q[a], q[j]) * zn > 1e-9)) continue;
            out.push([f[a], f[b], f[c]]); idx.splice(i, 1); nadjen = true; break;
        }
        if (!nadjen) { for (let i = 1; i + 1 < idx.length; i++) out.push([f[idx[0]], f[idx[i]], f[idx[i + 1]]]); return out; }
    }
    if (idx.length === 3) out.push(idx.map(i => f[i]));
    return out;
}
// sve strane ploče: dve velike i bočne po ivicama (izvlačenje velike strane do druge)
export function stranePloce(p) {
    const [A, B] = p.p || [];
    if (!A || A.length < 3) return Object.values(p.iv || {});
    if (!B) return [A, ...Object.values(p.iv || {})];
    const n = normala(A), t = pl(raz(B[0], A[0]), n), C = A.map(q => [q[0] + n[0] * t, q[1] + n[1] * t, q[2] + n[2] * t]);
    return [A, B, ...A.map((a, i) => { const j = (i + 1) % A.length; return [a, A[j], C[j], C[i]]; })];
}
const tackePloca = ploce => ploce.flatMap(x => (x.p || []).flat());

// ---------- podaci ----------
// ploče iz modela aplikacije: kutije po zidu → prostor (isti račun kao u SketchUp dodatku: početak zida + pravac · x + normala · y)
export function podaciModela(model, vrstaPloce) {
    const ploce = [], grupe = [];
    (model.elementi || []).forEach((el, i) => {
        const z = (model.zidovi || []).find(q => q.kljuc === el.zid) || {}, po = z.pocetak || [0, 0], pr = z.pravac || [1, 0], no = z.normala || [0, 1], g = "e" + i, ex = model.zidovi ? Number(el.x) || 0 : 0;
        const T = (x, y, zz) => [po[0] + pr[0] * (ex + x) + no[0] * y, -(po[1] + pr[1] * (ex + x) + no[1] * y), zz];
        const ima = (el.delovi || []).filter(d => d.box);
        if (!ima.length) return;
        grupe.push({ id: g, naziv: el.naziv, rod: null, el, front: [no[0], -no[1]] });
        const fioke = new Set();                                             // fioka = podgrupa korpusa (kao „Fioka N“ u SketchUp-u)
        const T0 = T;
        for (const d of ima) { const ro = d.rot, co = ro ? Math.cos(ro.u * Math.PI / 180) : 1, si = ro ? Math.sin(ro.u * Math.PI / 180) : 0, T = ro ? (x, y, zz) => T0(ro.cx + (x - ro.cx) * co - (y - ro.cy) * si, ro.cy + (x - ro.cx) * si + (y - ro.cy) * co, zz) : T0;   // letvica pod uglom
            if (d.fioka && !fioke.has(d.fioka)) { fioke.add(d.fioka); grupe.push({ id: g + ":" + d.fioka, naziv: "Fioka " + d.fioka, rod: g, el, front: [no[0], -no[1]] }); }
            const b = d.box, dim = d.mera || [b[1] - b[0], b[3] - b[2], b[5] - b[4]], deb = dim.indexOf(Math.min(...dim)), vert = /front|vrata|maska|deko| obloge$/.test(d.naziv) && deb !== 2, ost = [0, 1, 2].filter(q => q !== deb);
            const duz = vert ? 2 : dim[ost[0]] >= dim[ost[1]] ? ost[0] : ost[1], sir = ost.find(q => q !== duz);
            const strana = (os, plus) => {
                const c = b[os * 2 + (plus ? 1 : 0)], [a, q] = [0, 1, 2].filter(w => w !== os);
                return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => { const r = [0, 0, 0]; r[os] = c; r[a] = b[a * 2 + s]; r[q] = b[q * 2 + t]; if (d.kos) r[2] = d.kos[(r[0] === b[1] ? 2 : 0) + ((os === 2 ? plus : q === 2 && t) ? 1 : 0)]; return T(...r); });   // kosa ploča (kosina): uglovi po obrisu
            };
            // usek za gola lajsnu: obris stranice sa zarezima na prednjoj ivici; traka prednje ivice stoji na najdužem ravnom delu
            const obris = plus => { const U = [...d.useci].sort((a, c) => a.z0 - c.z0), x = b[plus ? 1 : 0], t = [[b[2], b[4]], [b[3], b[4]]]; for (const u of U) { t.push([b[3], u.z0], [b[3] - u.dub, u.z0], [b[3] - u.dub, u.z1]); if (u.z1 < b[5] - 0.01) t.push([b[3], u.z1]); } if (U[U.length - 1].z1 < b[5] - 0.01) t.push([b[3], b[5]]); t.push([b[2], b[5]]); return t.map(([y, zz]) => T(x, y, zz)); };
            const saUsekom = d.useci && d.useci.length && deb === 0 && !d.kos, prednja = () => { let z0 = b[4], naj = [b[4], b[4]]; for (const u of [...d.useci].sort((a, c) => a.z0 - c.z0)) { if (u.z0 - z0 > naj[1] - naj[0]) naj = [z0, u.z0]; z0 = u.z1; } if (b[5] - z0 > naj[1] - naj[0]) naj = [z0, b[5]]; return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => T(b[s], b[3], naj[t])); };
            const ivica = (os, plus) => (saUsekom && os === 1 && plus ? prednja() : strana(os, plus));
            // gerovan front: 5 mm ravno, pa 45° ka pozadi (gore ili dole) – zadnja strana je kraća, ivica ima ravan i kosi deo
            const kos = d.kosina && deb === 1 && d.kosinaMera ? d.kosinaMera : 0, G = d.kosina === "gore", zk = G ? b[5] : b[4], zz = G ? zk - kos : zk + kos, ym = b[2] + kos, Q = (...t) => t.map(q => T(...q)), bok = x => G ? Q([x, b[2], b[4]], [x, b[3], b[4]], [x, b[3], zk], [x, ym, zk], [x, b[2], zz]) : Q([x, b[2], b[5]], [x, b[3], b[5]], [x, b[3], zk], [x, ym, zk], [x, b[2], zz]);
            if (kos && duz === 2) { const zad = Q([b[0], b[2], G ? b[4] : zz], [b[1], b[2], G ? b[4] : zz], [b[1], b[2], G ? zz : b[5]], [b[0], b[2], G ? zz : b[5]]), rav = Q([b[0], ym, zk], [b[1], ym, zk], [b[1], b[3], zk], [b[0], b[3], zk]), nak = Q([b[0], b[2], zz], [b[1], b[2], zz], [b[1], ym, zk], [b[0], ym, zk]);
                ploce.push({ g: d.fioka ? g + ":" + d.fioka : g, p: [strana(1, true), zad], iv: { d1: bok(b[1]), d2: bok(b[0]), s1: G ? rav : strana(2, true), s2: G ? strana(2, false) : rav, koso: nak }, naziv: d.naziv, kant: d.kant || {}, mere: [dim[duz], dim[sir], dim[deb]], vrsta: vrstaPloce(d), src: d }); continue; }
            // usek pozadi (stub, zubić u zidu): obris podnice, plafona, police ili radne ploče; ivica useka je bez trake
            const zadI = (d.izrezi || []).filter(q => !q.napred), nap = (d.izrezi || []).find(q => q.napred), yN = nap ? b[3] - nap.dub : b[3], napL = nap && nap.x0 <= b[0] + 0.01;
            const saIzrezom = d.izrezi && d.izrezi.length && deb === 2 && !d.kos, zadnja = () => { let x = b[0], naj = [b[0], b[0]]; for (const q of zadI) { if (q.x0 - x > naj[1] - naj[0]) naj = [x, q.x0]; x = q.x1; } if (b[1] - x > naj[1] - naj[0]) naj = [x, b[1]]; return naj; };
            if (saIzrezom) { const ob = obrisIzreza(b, d.izrezi), n = ob.length, [za, zb] = zadnja(), yL = zadI[0] && zadI[0].x0 <= b[0] + 0.01 ? b[2] + zadI[0].dub : b[2], qk = zadI[zadI.length - 1], yD = qk && qk.x1 >= b[1] - 0.01 ? b[2] + qk.dub : b[2];
                const iv = (os, plus) => os === 1 ? (plus ? (nap ? [[napL ? nap.x1 : b[0], b[4]], [napL ? b[1] : nap.x0, b[4]], [napL ? b[1] : nap.x0, b[5]], [napL ? nap.x1 : b[0], b[5]]].map(([x, zz]) => T(x, b[3], zz)) : strana(1, true)) : [[za, b[4]], [zb, b[4]], [zb, b[5]], [za, b[5]]].map(([x, zz]) => T(x, b[2], zz))) : [[plus ? yD : yL, b[4]], [nap && plus !== !!napL ? yN : b[3], b[4]], [nap && plus !== !!napL ? yN : b[3], b[5]], [plus ? yD : yL, b[5]]].map(([y, zz]) => T(plus ? b[1] : b[0], y, zz));
                const usek = {}; for (let i = 0; i < n; i++) { const A = ob[i], B = ob[(i + 1) % n]; if ((Math.max(A[1], B[1]) < b[3] - 0.01 || nap && Math.abs(A[1] - B[1]) > 0.01) && (Math.min(A[1], B[1]) > b[2] + 0.01 || Math.abs(A[1] - B[1]) > 0.01) && !(Math.abs(A[0] - B[0]) < 0.01 && (Math.abs(A[0] - b[0]) < 0.01 || Math.abs(A[0] - b[1]) < 0.01))) usek["usek" + i] = [T(A[0], A[1], b[4]), T(B[0], B[1], b[4]), T(B[0], B[1], b[5]), T(A[0], A[1], b[5])]; }
                ploce.push({ g: d.fioka ? g + ":" + d.fioka : g, p: [ob.map(([x, y]) => T(x, y, b[5])), ob.map(([x, y]) => T(x, y, b[4]))], iv: { d1: iv(sir, true), d2: iv(sir, false), s1: iv(duz, true), s2: iv(duz, false), ...usek }, naziv: d.naziv, kant: d.kant || {}, mere: [dim[duz], dim[sir], dim[deb]], vrsta: vrstaPloce(d), src: d }); continue; }
            ploce.push({ g: d.fioka ? g + ":" + d.fioka : g, p: saUsekom ? [obris(true), obris(false)] : [strana(deb, true), strana(deb, false)], iv: { d1: ivica(sir, true), d2: ivica(sir, false), s1: ivica(duz, true), s2: ivica(duz, false) }, naziv: d.naziv, kant: d.kant || {},
                mere: [dim[duz], dim[sir], dim[deb]], vrsta: vrstaPloce(d), src: d });
        }
    });
    return { ploce, grupe };
}
// grupe bez podatka o nadgrupi (stariji dodatak): grupa čiji je okvir ceo unutar većeg okvira druge grupe je njen deo (fioka u korpusu)
function roditeljiPoOkviru(grupe, ploce) {
    const ok = new Map(grupe.map(g => { const t = tackePloca(ploce.filter(x => x.g === g.id)); return [g, t.length ? [0, 1, 2].flatMap(i => [Math.min(...t.map(q => q[i])), Math.max(...t.map(q => q[i]))]) : null]; }));
    const zap = b => (b[1] - b[0]) * (b[3] - b[2]) * (b[5] - b[4]), T = 0.5;
    for (const g of grupe) {
        const b = ok.get(g); if (!b || g.rod) continue;
        const k = grupe.filter(o => { const c = ok.get(o); return o !== g && c && zap(c) > zap(b) * 1.05 && [0, 2, 4].every(i => c[i] - T <= b[i] && c[i + 1] + T >= b[i + 1]); }).sort((a, c) => zap(ok.get(a)) - zap(ok.get(c)));
        if (k[0]) g.rod = k[0].id;
    }
}
// skica iz SketchUp-a: ploce = [{ g, p, iv, k, m }], nazivi = { id: ime }, roditelji = { id: id nadgrupe } (dodatak 1.38.0+)
export function podaciSkice(p3, nazivi = {}, roditelji = null, opisPloce = () => ({})) {
    const ploce = p3.map(x => {
        const [n, a, b, c] = String(x.k).split("|");
        return { g: String(x.g || 0), p: x.p, iv: x.iv || {}, naziv: n.split("¦")[0], kant: {}, mere: (x.m || [a / 10, b / 10, c / 10]).map(Number), vrsta: "korpus", src: x, ...opisPloce(x) };
    });
    const ids = new Set(ploce.map(x => x.g));
    if (roditelji) for (const id of [...ids]) { let r = roditelji[id]; while (r && !ids.has(String(r))) { ids.add(String(r)); r = roditelji[r]; } }
    const grupe = [...ids].map(id => ({ id, naziv: id === "0" ? "Ploče van grupa" : nazivi[id] || "element", rod: roditelji && roditelji[id] ? String(roditelji[id]) : null }));
    if (!roditelji) roditeljiPoOkviru(grupe, ploce);
    return { ploce, grupe };
}
// Vrata sama određuju gde je napred (28.12.): pozadi je strana na kojoj odmah iza njih počinju police, bočne i dno. Važi i kad je ugaoni ormar jedna grupa,
// gde sredina grupe ništa ne govori. Bez korpusa iza vrata vraća null (tada odlučuje osaGrupe).
export function smerVrata(x, ploce) {
    if (!x.p || !x.p[0]) return null; const n = normala(x.p[0]); if (Math.abs(n[2]) > 0.3) return null;
    const f = jed([n[0], n[1], 0]), u = [-f[1], f[0], 0], opseg = (y, v) => { const q = y.p.flat().map(t => pl(t, v)); return [Math.min(...q), Math.max(...q)]; }, op = y => [opseg(y, u), opseg(y, f), opseg(y, [0, 0, 1])], sece = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]);
    const [A, B, Z] = op(x); let napred = 0, nazad = 0;
    for (const y of ploce) { if (y === x || y.vrsta === "front" || !y.p || !y.p[0]) continue; const [a, b, z] = op(y), dub = Math.min(60, b[1] - b[0]), w = Math.max(0, sece(A, a)) * Math.max(0, sece(Z, z)) * dub; if (dub < 8 || w <= 0) continue;
        if (b[0] > B[1] - 0.5 && b[0] < B[1] + 8) napred += w; else if (b[1] < B[0] + 0.5 && b[1] > B[0] - 8) nazad += w; }
    return napred === nazad ? null : napred > nazad ? f.map(v => -v || 0) : f;
}
// smer fronta (ka posmatraču) i mere po osama elementa: širina po u, dubina po f, visina po z – tačno i kad je element zaokrenut u prostoru
function osaGrupe(ploce, zadat) {
    const t = tackePloca(ploce);
    if (!t.length) return { f: [0, -1, 0], u: [1, 0, 0], ok: [0, 0, 0, 0, 0, 0] };
    let f = zadat ? jed([zadat[0], zadat[1], 0]) : null, nagadjano = false;
    if (!f) {
        const c = [0, 1].map(i => (Math.min(...t.map(q => q[i])) + Math.max(...t.map(q => q[i]))) / 2), zbir = [];
        const glas = (poly, tez, smer) => {
            const n = normala(poly); if (Math.abs(n[2]) > 0.3) return;
            if (smer) { const z = zbir.find(q => pl(q.n, smer) > 0.999); if (z) z.w += tez; else zbir.push({ n: smer, w: tez }); return; }
            const s = [0, 1].map(i => poly.reduce((a, q) => a + q[i], 0) / poly.length), zn = (s[0] - c[0]) * n[0] + (s[1] - c[1]) * n[1] < 0 ? -1 : 1, m = jed([n[0] * zn, n[1] * zn, 0]);
            const z = zbir.find(q => q.n[0] * m[0] + q.n[1] * m[1] > 0.999); if (z) z.w += tez; else zbir.push({ n: m, w: tez });
        };
        for (const x of ploce) {
            if (x.vrsta === "front" && x.p && x.p[0]) glas(x.p[0], 1000 + x.mere[0] * x.mere[1], x.smerV);
            else for (const [s, v] of Object.entries(x.iv || {})) if (x.kant[s]) glas(v, x.mere[0]);
        }
        zbir.sort((a, b) => b.w - a.w);
        if (zbir[0]) f = zbir[0].n;
        else {                                                              // bez frontova i kanta: najduža vodoravna ivica daje osu, lice je strana bliža posmatraču
            let naj = [0, 1, 0]; nagadjano = true;
            for (const x of ploce) for (const q of (x.p || []).slice(0, 1)) q.forEach((a, i) => { const b = q[(i + 1) % q.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Math.abs(b[2] - a[2]) < 0.01 && d > naj[0]) naj = [d, b[0] - a[0], b[1] - a[1]]; });
            f = jed([naj[2], -naj[1], 0]);
            if (Math.abs(f[1]) < Math.abs(f[0])) f = [f[1], -f[0], 0];
            if (f[1] > 0) f = f.map(v => -v);
        }
    }
    f = f.map(v => Math.abs(v) < 1e-6 ? 0 : v);
    const u = [-f[1], f[0], 0], op = o => { const v = t.map(q => pl(q, o)); return [Math.min(...v), Math.max(...v)]; };
    const z = op([0, 0, 1]); for (const x of ploce) { const n = dekoNogice(x.naziv) / 10; if (n) z[0] = Math.min(z[0], Math.min(...tackePloca([x]).map(q => q[2])) - n); }   // dekorativne nogice ulaze u ukupnu visinu
    return { f, u, ok: [...op(u), ...op(f), ...z], nagadjano };
}
// spisak: ploče svake grupe sa podgrupama, nivo, smer fronta i mere; omotač cele kuhinje (jedna grupa oko svih) se preskače
export function stablo({ ploce, grupe }) {
    const G = new Map(grupe.map(g => [g.id, g]));
    for (const g of grupe) { const bilo = new Set([g.id]); let r = G.get(g.rod); while (r) { if (bilo.has(r.id)) { g.rod = null; break; } bilo.add(r.id); r = G.get(r.rod); } if (g.rod && !G.has(g.rod)) g.rod = null; }
    const deca = id => grupe.filter(g => g.rod === id), skupi = g => [...ploce.filter(x => x.g === g.id), ...deca(g.id).flatMap(skupi)];
    for (const x of ploce) x.smerV = x.vrsta === "front" ? smerVrata(x, ploce) : null;
    for (const g of grupe) { g.ploce = skupi(g); Object.assign(g, osaGrupe(g.ploce, g.front)); }
    // element bez frontova i kanta (otvorene police): lice je strana okrenuta ka sredini kuhinje (prostoriji), ne zidu
    const sveT = tackePloca(ploce), C = sveT.length ? [0, 1].map(i => sveT.reduce((a, q) => a + q[i], 0) / sveT.length) : [0, 0];
    for (const g of grupe) if (g.nagadjano && g.ploce.length) {
        let naj = [0, 1, 0]; for (const x of g.ploce) for (const q of (x.p || []).slice(0, 1)) q.forEach((a, i) => { const b = q[(i + 1) % q.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (Math.abs(b[2] - a[2]) < 0.01 && d > naj[0]) naj = [d, b[0] - a[0], b[1] - a[1]]; });
        let f = jed([naj[2], -naj[1], 0]); const t = tackePloca(g.ploce), s = [0, 1].map(i => t.reduce((a, q) => a + q[i], 0) / t.length), k = f[0] * (C[0] - s[0]) + f[1] * (C[1] - s[1]);   // širina duž najduže vodoravne ivice
        if (Math.abs(k) > 15 ? k < 0 : f[1] > 0) f = f.map(x => -x); Object.assign(g, osaGrupe(g.ploce, f)); }
    let vrh = grupe.filter(g => !g.rod && g.ploce.length);
    // omotač (cela kuhinja u jednoj grupi, i kad su pored nje drugi elementi) nije element: u spisku su njegovi elementi, a ploče direktno u njemu (radna, cokla, maske) svaka za sebe
    const omotac = g => { const d = deca(g.id).filter(x => x.ploce.length && !/fiok/i.test(x.naziv)); if (d.length && /^(Cokle|Radne ploče|Deko lajsne|Deko maske ispod bokseva)$/.test(g.naziv)) return true; if (d.length < 2) return false;   // zbirne grupe iz aplikacije (2.56): svaki zid posebno
        return /^mist |kuhinj|prostorij/i.test(g.naziv) || d.filter(x => x.ploce.length > 2).length > 1 && Math.max(g.ok[1] - g.ok[0], g.ok[3] - g.ok[2], g.ok[5] - g.ok[4]) > 130; };
    const raspusti = g => !omotac(g) ? [g] : [...deca(g.id).filter(x => x.ploce.length).flatMap(raspusti), ...ploce.filter(x => x.g === g.id).map(x => { const s = { id: "p" + ploce.indexOf(x), naziv: x.naziv, rod: null, ploce: [x] }; return Object.assign(s, osaGrupe(s.ploce)); })];
    vrh = vrh.flatMap(raspusti);
    // front koji je sam za sebe (nije u grupi sa korpusom): lice je strana suprotna od korpusa iza njega, da se vrata otvaraju ka napred
    for (const g of vrh) if (!g.front && g.ploce.length && g.ploce.every(x => x.vrsta === "front" && !x.smerV)) {
        const [a0, a1, b0, b1, z0, z1] = g.ok, sr = (b0 + b1) / 2; let zbir = 0;
        for (const x of ploce) { if (x.vrsta === "front") continue; const t = (x.p || []).flat(); if (!t.length) continue; const op = v => { const q = t.map(p => pl(p, v)); return [Math.min(...q), Math.max(...q)]; }, A = op(g.u), B = op(g.f), Z = op([0, 0, 1]);
            if (A[1] < a0 - 3 || A[0] > a1 + 3 || Z[1] < z0 - 3 || Z[0] > z1 + 3) continue; const d = (B[0] + B[1]) / 2 - sr; if (Math.abs(d) < 75) zbir += d; }
        if (zbir > 0) Object.assign(g, osaGrupe(g.ploce, g.f.map(v => -v))); }
    const smer = g => Math.round(Math.atan2(g.f[0], -g.f[1]) * 10), red = (a, b) => smer(a) - smer(b) || (a.ok[4] > 100) - (b.ok[4] > 100) || a.ok[0] - b.ok[0];   // po zidu, donji pa gornji, sleva nadesno
    const lista = [], uredi = (l, nivo) => { for (const g of l) { g.nivo = nivo; lista.push(g); uredi(deca(g.id).filter(x => x.ploce.length), nivo + 1); } };
    uredi(vrh.some(g => g.el) ? vrh : [...vrh].sort(red), 0);
    // frižider i korpus iznad njega (28.12.): šarke do zida, ručica do kuhinje; kuhinja je tamo gde ima više elemenata sa frontovima na istom zidu, a ako je sam na zidu, tamo gde je ostatak
    const osn = lista.filter(g => !g.nivo), F = osn.filter(g => /fri[zž]/i.test(g.naziv || "") && !/mask|lajsn|zamrziva/i.test(g.naziv || "")), ost = F.length ? osn.filter(g => !/fri[zž]/i.test(g.naziv || "") && g.ploce.some(x => x.vrsta === "front")) : [];
    for (const g of F) { const sr = q => [0, 1].map(i => q.u[i] * (q.ok[0] + q.ok[1]) / 2 + q.f[i] * (q.ok[2] + q.ok[3]) / 2), c = sr(g), od = q => { const p = sr(q); return [0, 1].reduce((s, i) => s + (p[i] - c[i]) * g.u[i], 0); }, w = q => Math.min(150, q.ok[1] - q.ok[0]) * Math.sign(od(q)), isti = ost.filter(q => pl(q.f, g.f) > 0.9 && Math.abs(q.ok[2] - g.ok[2]) < 40), z = l => l.reduce((s, q) => s + w(q), 0), a = z(isti), k = Math.abs(a) > 1 ? a : z(ost); if (Math.abs(k) > 1) g.sarkeF = k < 0 ? "desno" : "levo"; }
    for (const g of osn) { const s = (g.el || g.elM || {}).sarke; if (s) g.sarkeF = s; }   // smer koji je izabrao korisnik
    return lista;
}

// ---------- vrata: gde su šarke i kako se otvaraju (isto pravilo za prikaz ploča i prikaz za kupca) ----------
const kosV = o => o.x.src && o.x.src.kos;
// frontovi elementa u njegovim osama: a = po širini, b = po dubini (b1 lice), z = visina
// L ugaoni ima vrata na dve strane: druga strana je ista grupa gledana sa drugog zida
export function straneGrupe(g) {
    if (g.drugaStrana) return [g];
    if (!g.front && !g.el) {                                          // uvezen iz SketchUp-a: u istoj grupi mogu biti vrata na više strana (ugaoni ormar)
        const smerovi = []; for (const x of g.ploce) if (x.vrsta === "front" && x.smerV && pl(x.smerV, g.f) < 0.9 && !smerovi.some(f => pl(f, x.smerV) > 0.9)) smerovi.push(x.smerV);
        if (smerovi.length) { const t = tackePloca(g.ploce), op = v => { const q = t.map(p => pl(p, v)); return [Math.min(...q), Math.max(...q)]; };
            return [g, ...smerovi.map(f => { const u = [-f[1], f[0], 0]; return { ...g, f, u, ok: [...op(u), ...op(f), g.ok[4], g.ok[5]], drugaStrana: true }; })]; } }
    if (!/L ugaoni/.test(g.naziv || "")) return [g];
    const F = frontoviGrupe(g); if (!F.length) return [g];
    const z = (F[0].a0 + F[0].a1) / 2 < (g.ok[0] + g.ok[1]) / 2 ? -1 : 1, f = g.u.map(v => v * z), u = g.f.map(v => v * -z), t = tackePloca(g.ploce), op = v => { const q = t.map(p => pl(p, v)); return [Math.min(...q), Math.max(...q)]; };
    return [g, { ...g, f, u, ok: [...op(u), ...op(f), g.ok[4], g.ok[5]], drugaStrana: true }];
}
export function frontoviGrupe(g) {
    const otvorena = /otvoren/i.test(g.naziv || "");                  // otvorena polica: ceo korpus je u dezenu fronta, ali vrata nema
    return g.ploce.filter(x => (x.vrsta === "front" || x.vrsta === "staklo" && /^staklena vrata/i.test(x.naziv)) && (!otvorena || /^(vrata|front|klapn)/i.test(x.naziv)) && x.p && x.p[0] && !/fiksn|slepi|mask|lajsn|cokl|rasponk|pregrad|leđ|ledj/i.test(x.naziv) && Math.abs(normala(x.p[0])[2]) < 0.3).map(x => {
        if (Math.abs(pl(normala(x.p[0]), g.f)) < 0.9 || !g.front && !g.el && x.smerV && pl(x.smerV, g.f) < 0.9) return null;
        const t = x.p.flat(), op = v => { const q = t.map(p => pl(p, v)); return [Math.min(...q), Math.max(...q)]; }, [a0, a1] = op(g.u), [b0, b1] = op(g.f), [z0, z1] = op([0, 0, 1]);
        return b1 - b0 > 4 ? null : { x, a0, a1, b0, b1, z0, z1 }; }).filter(Boolean);
}
// "klizno" | "fioka" | "masina" (šarke dole) | "klapna" (šarke gore) | "levo" / "desno" = strana na kojoj su šarke, gledano spreda
export function otvaranjeFronta(q, F, g) {
    if (/klizn/i.test(q.x.naziv)) return "klizno";
    if (/L ugaoni/.test(g.naziv || "")) return (q.a0 + q.a1) / 2 < (g.ok[0] + g.ok[1]) / 2 ? "levo" : "desno";   // šarke na spoljnoj strani, vrata se otvaraju od ugla
    if (!/fiok/i.test(q.x.naziv)) { if (/na ?dole|obara/i.test(q.x.naziv)) return "masina"; if (/^klapn/i.test(q.x.naziv)) return "klapna"; }   // piše u nazivu: klapna TV boksa na dole, klapna boksa na gore
    const kv = kosV(q), W = q.a1 - q.a0, H = kv ? Math.min(kv[1] - kv[0], kv[3] - kv[2]) : q.z1 - q.z0, n = `${q.x.naziv} ${g.naziv}`, gore = g.ok[4] > 110, sr = (q.a0 + q.a1) / 2;
    if (/\bVF\b|vertikalna fioka|fiok/i.test(q.x.naziv) || !gore && H < 45 && W > H * 1.15 && !/mašin/i.test(n)) return "fioka";
    if (/mašin|žic/i.test(n) && !/zamrziva|vinsk|ma[sš]in\S* za ve[sš]/i.test(g.naziv || "") && !gore) return /žic/i.test(n) ? "fioka" : "masina";
    if (gore && !kv && (/boks/i.test(n) || !((g.el || g.elM) && (g.sarkeF || /^(gornji|viseći)/i.test(g.naziv || ""))) && W > H * 1.2)) return "klapna";   // viseći iz programa se otvara u stranu, na izabrane šarke, i kad je širi nego viši (30.12.)
    const par = F.filter(o => o !== q && Math.abs(o.z0 - q.z0) < 1 && (Math.abs(o.z1 - q.z1) < 1 || kosV(o) && kv));   // par krila: levo levo, desno desno; jedna kosa vrata: šarke na višoj strani
    if (!par.length && g.sarkeF) return g.sarkeF;                      // frižider: šarke do zida
    return par.some(o => o.a1 <= q.a0 + 1.5) && !par.some(o => Math.abs(o.a0 - q.a1) < 1.5) || par.length > 1 && (par.filter(o => o.a0 < q.a0).length % 2 === 1) || !par.length && /ugaon|slepi/i.test(g.naziv) && sr < (g.ok[0] + g.ok[1]) / 2 - 2 || !par.length && kv && kv[1] < kv[3] ? "desno" : "levo";
}
// linija otvaranja: iz oba ugla na strani šarki do sredine ivice gde je ručica; T = [ugao, vrh, ugao] u osama elementa (a, z)
export function linijaOtvaranja(q, o) {
    const { a0, a1, z0, z1 } = q, am = (a0 + a1) / 2, zm = (z0 + z1) / 2, kv = kosV(q), zl = kv ? kv[1] : z1, zd = kv ? kv[3] : z1;
    return { levo: [[a0, z0], [a1, zm], [a0, zl]], desno: [[a1, z0], [a0, zm], [a1, zd]], klapna: [[a0, z1], [am, z0], [a1, z1]], masina: [[a0, z0], [am, z1], [a1, z0]] }[o] || null;
}
// sve linije otvaranja jednog prikaza, kao tačke u prostoru: [{ g, q, o, T }] – za skice spreda, bočno i PDF
export function linijeOtvaranja(vrhovi) {
    return vrhovi.flatMap(straneGrupe).flatMap(g => { const F = frontoviGrupe(g); return F.map(q => { const o = otvaranjeFronta(q, F, g), l = linijaOtvaranja(q, o); return l && { g, q, o, T: l.map(([a, z]) => [g.u[0] * a + g.f[0] * q.b1, g.u[1] * a + g.f[1] * q.b1, z]) }; }).filter(Boolean); });
}
// broj šarki kao u okovu (okov.js: po visini vrata); mesta od donje ivice (cm), 100 mm od krajeva
export { brojSarki };
export const mestaSarki = (duz, n) => { const k = Math.min(10, duz * 0.2); return Array.from({ length: n }, (_, i) => k + (duz - 2 * k) * i / (n - 1)); };

// 🦶 nogice ispod korpusa (traženo 24.12.): broj po istom pravilu kao u okovu; [{ dno: ploča, a, b, z0, z1, g }] u osama elementa
export function nogiceModela(ploce, grupe, vrhovi, pravila) {
    const ime = new Map(grupe.map(g => [g.id, g.naziv])), out = [], zP = x => { const z = (x.p || []).flat().map(q => q[2]); return [Math.min(...z), Math.max(...z)]; };
    const pod = Math.min(...ploce.filter(x => x.p && x.p[0]).map(x => zP(x)[0])), po = new Map();
    for (const x of ploce) if (x.p && x.p[0]) { if (!po.has(x.g)) po.set(x.g, []); po.get(x.g).push(x); }
    for (const [id, l] of po) for (const [i, n] of nogiceElementa({ element: ime.get(id) || "", ploce: l.map(x => ({ naziv: x.naziv, duz: Math.max(x.mere[0], x.mere[1]), z: zP(x)[0] })) }, pravila)) {
        const x = l[i], g = vrhovi.find(v => v.ploce.includes(x)); if (!g) continue;
        const t = x.p.flat(), op = v => { const q = t.map(p => pl(p, v)); return [Math.min(...q), Math.max(...q)]; }, [a0, a1] = op(g.u), [b0, b1] = op(g.f), z1 = zP(x)[0], svoj = Math.min(...g.ploce.map(q => zP(q)[0]));
        const h = dekoNogice(x.naziv) / 10 || [z1 - svoj, z1 - pod].find(v => v >= 3 && v <= 30) || 10, ua = Math.min(6, (a1 - a0) / 4), uz = Math.min(5, (b1 - b0) / 4), up = Math.min(10, (b1 - b0) / 3);   // napred iza cokle
        const usek = x.src && (x.src.izrezi || []).find(q => q.napred) || /L ugaoni/.test(g.naziv || "") && x.p[0].length === 6;
        if (usek) {                                                      // L ugaoni: nogica u svakom od 6 uglova, nijedna ispod useka
            const T = x.p[0].map(p => [pl(p, g.u), pl(p, g.f)]), P2 = T.reduce((s, p, i) => { const r = T[(i + 1) % T.length]; return s + p[0] * r[1] - r[0] * p[1]; }, 0);
            T.forEach((p, i) => { const A = T[(i + T.length - 1) % T.length], B = T[(i + 1) % T.length], n1 = v => { const d = Math.hypot(...v) || 1; return [v[0] / d, v[1] / d]; }, k = P2 > 0 ? 1 : -1, d1 = n1([p[0] - A[0], p[1] - A[1]]), d2 = n1([B[0] - p[0], B[1] - p[1]]);
                out.push({ dno: x, g, a: p[0] + k * -(d1[1] + d2[1]) * 6, b: p[1] + k * (d1[0] + d2[0]) * 6, z0: z1 - h, z1 }); });
            continue;
        }
        const red = [Math.ceil(n / 2), Math.floor(n / 2)];
        red.forEach((k, r) => { for (let j = 0; j < k; j++) out.push({ dno: x, g, a: k === 1 ? (a0 + a1) / 2 : a0 + ua + (a1 - a0 - 2 * ua) * j / (k - 1), b: r ? b0 + uz : b1 - up, z0: z1 - h, z1 }); });
    }
    return out;
}
// ---------- crtanje (WebGL, jedan za sve prikaze; bez WebGL-a: obično crtanje po dubini) ----------
let GLX;
function glx() {
    if (GLX !== undefined) return GLX;
    try {
        const c = document.createElement("canvas"), gl = c.getContext("webgl", { antialias: true, alpha: true, preserveDrawingBuffer: true });
        if (!gl) return GLX = null;
        const prog = (v, f, at) => {
            const p = gl.createProgram();
            for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
            at.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
            return { p, u: n => gl.getUniformLocation(p, n) };
        };
        const boja = "precision mediump float;uniform vec4 c;varying float s;void main(){gl_FragColor=vec4(c.rgb*s,c.a);}";
        const lice = prog("attribute vec3 a;attribute vec3 n;uniform mat4 m;uniform vec3 l;uniform float pom;varying float s;void main(){gl_Position=m*vec4(a,1.);gl_Position.z+=pom;s=.70+.30*abs(dot(n,l));}", boja, ["a", "n"]);
        const lin = prog("attribute vec3 a;attribute vec3 b;attribute vec2 t;uniform mat4 m;uniform vec2 v;uniform float w;varying float s;void main(){vec4 p=m*vec4(a,1.),q=m*vec4(b,1.);vec2 d=(q.xy-p.xy)*v;float L=length(d);d=L>0.?d/L:vec2(1.,0.);gl_Position=mix(p,q,t.x);gl_Position.xy+=(vec2(-d.y,d.x)*t.y+d*(t.x*2.-1.)*.5)*w/v;gl_Position.z-=.0007;s=1.;}", boja, ["a", "b", "t"]);
        c.addEventListener("webglcontextlost", e => { e.preventDefault(); GLX = undefined; });
        GLX = { c, gl, lice, lin, bl: gl.createBuffer(), bv: gl.createBuffer(), cija: null };
    } catch (e) { console.error(e); GLX = null; }
    return GLX;
}
const BOJE = { front: "#2F62BE", polica: "#24509F", ledja: "#1D4389", radna: "#3A6CC4", maska: "#2B59AE", korpus: "#24509F", ogledalo: "#bfd8e4", staklo: "#bfe0ea", alu: "#c4c8cb", aluCrna: "#1e2022" };
const bojaPloce = x => x.boja || BOJE[x.vrsta] || BOJE.korpus;
const svetlaLin = x => !x.boja || tamnaBoja(x.boja);                       // svetle linije: tamni dezen ili plava ploča bez dezena
const rgb = (h, a = 1) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).concat(a);
const elem = (t, a = {}, ...d) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) if (v != null) { if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); } e.append(...d.filter(x => x != null)); return e; };
const POCETAK = { yaw: 0.5, pitch: 0.36, zum: 1, px: 0, py: 0 };

// pogled po projektu (dok je aplikacija otvorena): ponovno crtanje ekrana ne vraća zum i položaj
const POGLEDI = new Map();
// Prikaz. prati: pogled se sam namešta na izabrani element (samo mala skica korpusa); inače zum i položaj menja samo korisnik. podaci: { ploce, grupe }; naIzbor(grupa ili null), naPlocu(ploca ili null, klik), bojaKanta(traka, ploca) → "#rrggbb", uvecaj(id grupe)
// vraća element; el.v3 = { lista, izaberi(id), istakni(ploca ili null), nadji(uslov), osvezi(), stanje }
export function pregled3d(podaci, { naIzbor = () => { }, naPlocu = null, bojaKanta = () => "#e24b4a", pocetni = null, klasa = "", uvecaj = null, zaKupca = null, prati = false, pamti = null } = {}) {
    const ploce = podaci.ploce, lista = stablo(podaci), vrhovi = lista.filter(g => g.nivo === 0), sve = { id: null, naziv: "Sve zajedno", ploce, nivo: 0, ...osaGrupe(ploce, [0, -1]) };
    const ugaoSve = vrhovi.reduce((s, g) => s + (g.f[0] > 0.7 ? g.ploce.length : g.f[0] < -0.7 ? -g.ploce.length : 0), 0) < 0 ? -0.5 : 0.5;   // cela kuhinja: pogled iz prostorije, da se vide frontovi na oba zida
    const S = { g: sve, istaknuta: null, okolina: "providno", frontovi: true, mere: true, ...POCETAK, yaw: ugaoSve, ...(POGLEDI.get(pamti) || {}) };
    const vrhPloce = x => vrhovi.find(g => g.ploce.includes(x));
    // trouglovi i ivice svih ploča u jednom nizu; svaka ploča pamti svoj deo
    const V = [], L = [];
    for (const x of ploce) {
        const str = stranePloce(x), lice = fs => { const od = V.length / 6; for (const f of fs) { const n = normala(f); for (const t of trouglovi(f)) for (const q of t) V.push(...q, ...n); } return [od, V.length / 6 - od]; };
        x._s = str; x._v = lice(str); x._k = Object.fromEntries(Object.entries(x.iv || {}).map(([s, f]) => [s, lice([f])]));
        const od = L.length / 8, bilo = new Set(), kl = q => q.map(v => Math.round(v * 20)).join(",");
        for (const f of str) f.forEach((a, i) => {
            const b = f[(i + 1) % f.length], k = [kl(a), kl(b)].sort().join(";"); if (bilo.has(k)) return; bilo.add(k);
            for (const [t, s] of [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]]) L.push(...a, ...b, t, s); });
        x._l = [od, L.length / 8 - od];
    }
    const NOG = nogiceModela(ploce, podaci.grupe, vrhovi, podaci.pravilaOkova).map(o => {
        const P = (r, z, i) => { const w = i / 10 * 2 * Math.PI, a = o.a + r * Math.cos(w), b = o.b + r * Math.sin(w); return [o.g.u[0] * a + o.g.f[0] * b, o.g.u[1] * a + o.g.f[1] * b, z]; }, kr = (r, z) => Array.from({ length: 10 }, (_, i) => P(r, z, i)), pl3 = Math.min(1, (o.z1 - o.z0) / 4), str = [], od = V.length / 6, odL = L.length / 8;
        for (const [r0, r1, q0, q1] of [[2.6, 2.6, o.z0, o.z0 + pl3], [1.7, 1.7, o.z0 + pl3, o.z1 - pl3], [3.4, 3.4, o.z1 - pl3, o.z1]]) { const A = kr(r0, q0), B = kr(r1, q1); str.push(A, B); A.forEach((a, i) => { const j = (i + 1) % 10; str.push([a, A[j], B[j], B[i]]); if (r0 !== 1.7) for (const [m, k] of [[a, A[j]], [B[i], B[j]]]) for (const [t, s] of [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]]) L.push(...m, ...k, t, s); }); }
        for (const f of str) { const n = normala(f); for (const t of trouglovi(f)) for (const q of t) V.push(...q, ...n); }
        return { x: o.dno, vrsta: "nogica", boja: "#6b7280", _s: str, _v: [od, V.length / 6 - od], _l: [odL, L.length / 8 - odL] }; });
    // vrata: isprekidane linije otvaranja na licu i šarke (vide se kad su frontovi providni)
    const LIN = { otvaranje: [], sarke: [] };
    const duzi = (x, l, isp) => { const od = L.length / 8; for (const [A, B] of l) { const d = Math.hypot(...raz(B, A)), k = isp ? Math.max(1, Math.round(d / 7)) : 1; for (let i = 0; i < k; i++) { const T = t => A.map((v, j) => v + (B[j] - v) * t), a = T(i / k), b = T(isp ? (i + 0.58) / k : 1); for (const [t, s] of [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]]) L.push(...a, ...b, t, s); } } return { x, _l: [od, L.length / 8 - od] }; };
    for (const g of vrhovi.flatMap(straneGrupe)) { const F = frontoviGrupe(g), P = (a, b, z) => [g.u[0] * a + g.f[0] * b, g.u[1] * a + g.f[1] * b, z];
        for (const q of F) { const o = otvaranjeFronta(q, F, g); if (/klizno|fioka/.test(o)) continue;
            const { a0, a1, z0, z1 } = q, b = q.b1 + 0.08;
            const [s, vrhT, e] = linijaOtvaranja(q, o), T = t => P(t[0], b, t[1]);
            LIN.otvaranje.push(duzi(q.x, [[T(s), T(vrhT)], [T(vrhT), T(e)]], true));
            const uspravno = o === "levo" || o === "desno", H = (uspravno ? e[1] - s[1] : a1 - a0), zn = o === "levo" ? 1 : -1, bk = q.b0 - 0.1, l = [];
            for (const m of mestaSarki(H, uspravno ? brojSarki(H) : 2)) {   // čašica Ø35 u vratima + ruka i pločica na stranici
                const C = uspravno ? (p, d, h) => P((o === "levo" ? a0 : a1) + zn * p, bk - d, s[1] + m + h) : (p, d, h) => P(a0 + m + h, bk - d, (o === "klapna" ? z1 : z0) + (o === "klapna" ? -1 : 1) * p);
                const kr = Array.from({ length: 12 }, (_, i) => { const u = i / 6 * Math.PI; return C(3.9 + 1.75 * Math.cos(u), 0, 1.75 * Math.sin(u)); });
                kr.forEach((A, i) => l.push([A, kr[(i + 1) % 12]])); for (const h of [-0.7, 0.7]) l.push([C(3.9, 0, h), C(2.1, 1, h)], [C(2.1, 1, h), C(2.1, 7, h)]); l.push([C(2.1, 7, -0.7), C(2.1, 7, 0.7)], [C(2.1, 4.5, -2.4), C(2.1, 4.5, 2.4)]); }
            LIN.sarke.push(duzi(q.x, l, false)); } }
    // linije goda na pločama čiji dezen ima pravac (x.god = "d" po dužini, "s" po širini; postavlja obojPloce kad se zna dezen)
    let god = [];
    function linijeGoda() {
        L.length = duzinaL; god = [];
        for (const x of ploce) { if (!x.god || !x.p || !x.p.length) continue; const iv = x.iv || {}, sr = f => [0, 1, 2].map(i => f.reduce((a, q) => a + q[i], 0) / f.length), [A, B] = x.god === "s" ? [iv.d1, iv.d2] : [iv.s1, iv.s2]; if (!A || !B) continue;
            const n0 = normala(x.p[0]), g0 = raz(sr(A), sr(B)), kos = pl(g0, n0), g = jed(g0.map((v, j) => v - n0[j] * kos)) /* u ravni lica, i kad je ivica gerovana */, c = sr(x.p.flat()), l = [];
            for (const f of x.p.slice(0, 2)) { if (f.length < 3) continue; let n = normala(f); if (pl(n, raz(sr(f), c)) < 0) n = n.map(v => -v);
                const h = jed([n[1] * g[2] - n[2] * g[1], n[2] * g[0] - n[0] * g[2], n[0] * g[1] - n[1] * g[0]]), T = f.map(q => [pl(q, g), pl(q, h)]), h0 = Math.min(...T.map(t => t[1])), h1 = Math.max(...T.map(t => t[1])), br = Math.max(1, Math.min(40, Math.round((h1 - h0) / 5))), dn = pl(f[0], n) + 0.06;
                for (let i = 0; i < br; i++) { const v = h0 + (h1 - h0) * (i + 0.5 + 0.28 * Math.sin(i * 2.4 + 1)) / br, u = [];   // blago nejednak razmak; linija se seče po obrisu ploče (usek, kosina)
                    T.forEach((a, k) => { const b = T[(k + 1) % T.length]; if ((a[1] > v) !== (b[1] > v)) u.push(a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1])); }); u.sort((a, b) => a - b);
                    for (let k = 0; k + 1 < u.length; k += 2) if (u[k + 1] - u[k] > 1) l.push([u[k] + 0.2, u[k + 1] - 0.2].map(w => [0, 1, 2].map(j => g[j] * w + h[j] * v + n[j] * dn))); } }
            if (l.length) god.push(duzi(x, l, false)); }
        La = new Float32Array(L); moje = {}; osvezi();
    }
    const duzinaL = L.length, Va = new Float32Array(V); let La = new Float32Array(L), moje = {}; const sveTacke = tackePloca(ploce);
    const platno = elem("canvas", { class: "p3-platno", tabindex: "0", "aria-label": "3D pregled elementa" }), okvir = elem("div", { class: "p3-okvir" }, platno);
    let K = null;
    // razmera cele skice je stalna: ne zavisi od izabranog elementa, kota ni ugla (staje i spreda i iz početnog ugla)
    const C0 = [0, 1, 2].map(i => { let a = Infinity, b = -Infinity; for (const q of sveTacke) { if (q[i] < a) a = q[i]; if (q[i] > b) b = q[i]; } return (a + b) / 2; });
    const opseg = [0, ugaoSve].reduce((o, y) => { const a = Math.atan2(sve.u[1], sve.u[0]) + y, c = Math.cos(a), s = Math.sin(a), cp = Math.cos(POCETAK.pitch), sp = Math.sin(POCETAK.pitch);
        for (const q of sveTacke) { const v = [q[0] - C0[0], q[1] - C0[1], q[2] - C0[2]]; o = [Math.max(o[0], Math.abs(pl(v, [c, s, 0]))), Math.max(o[1], Math.abs(pl(v, [-s * sp, c * sp, cp])))]; } return o; }, [1, 1]);
    function kamera(W, H) {
        if (!prati) {
            const ug = Math.atan2(sve.u[1], sve.u[0]) + S.yaw, c = Math.cos(ug), s = Math.sin(ug), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch), r = [c, s, 0], d = [-s * cp, c * cp, -sp], g = [-s * sp, c * sp, cp];
            const sk = Math.min((W / 2 - Math.min(58, W * 0.13)) / opseg[0], (H / 2 - 42) / opseg[1]) * S.zum, cx = pl(C0, r), cy = pl(C0, g); let z0 = Infinity, z1 = -Infinity; for (const q of sveTacke) { const w = pl(q, d); if (w < z0) z0 = w; if (w > z1) z1 = w; }
            return { r, d, g, sk, W, H, cx, cy, z0, zr: Math.max(1, z1 - z0), P: q => [W / 2 + S.px + (pl(q, r) - cx) * sk, H / 2 + S.py - (pl(q, g) - cy) * sk, pl(q, d)] };
        }
        const ug = Math.atan2(S.g.u[1], S.g.u[0]) + S.yaw, c = Math.cos(ug), s = Math.sin(ug), cp = Math.cos(S.pitch), sp = Math.sin(S.pitch);
        const r = [c, s, 0], d = [-s * cp, c * cp, -sp], g = [-s * sp, c * sp, cp];                                                   // desno, pravac gledanja, gore
        const t = S.g === sve ? [...sveTacke] : tackePloca(S.g.ploce), { u, f, ok } = S.g, op = (l, v) => { let a = Infinity, b = -Infinity; for (const q of l) { const w = pl(q, v); if (w < a) a = w; if (w > b) b = w; } return [a, b]; };
        if (S.mere) for (const a of [0, 1]) for (const q of [2, 3]) for (const z of [4, 5]) t.push([u[0] * ok[a] + f[0] * ok[q], u[1] * ok[a] + f[1] * ok[q], ok[z]]);   // i kote staju u okvir
        const [x0, x1] = op(t, r), [y0, y1] = op(t, g), mx = S.mere ? Math.min(58, W * 0.13) : 14, my = S.mere ? 42 : 14;
        const sk = Math.min((W - 2 * mx) / Math.max(1, x1 - x0), (H - 2 * my) / Math.max(1, y1 - y0)) * S.zum, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, [z0, z1] = op(sveTacke, d);
        return { r, d, g, sk, W, H, cx, cy, z0, zr: Math.max(1, z1 - z0), P: q => [W / 2 + S.px + (pl(q, r) - cx) * sk, H / 2 + S.py - (pl(q, g) - cy) * sk, pl(q, d)] };
    }
    // okretanje oko izabranog elementa: on ostaje na svom mestu na ekranu
    const osaOkretanja = () => { if (prati || S.g === sve) return null; const { u, f, ok } = S.g, a = (ok[0] + ok[1]) / 2, b = (ok[2] + ok[3]) / 2; return [u[0] * a + f[0] * b, u[1] * a + f[1] * b, (ok[4] + ok[5]) / 2]; };
    const tamno = () => true;   // svi ekrani su plavi; podloga i mrežica su u stil.css (.p3-okvir)
    function crtajGl(X, k, dpr) {
        const { gl, c, lice, lin } = X, tm = tamno(), W = platno.width, H = platno.height;
        if (c.width < W || c.height < H) { c.width = Math.max(c.width, W); c.height = Math.max(c.height, H); }
        if (X.cija !== moje) { gl.bindBuffer(gl.ARRAY_BUFFER, X.bv); gl.bufferData(gl.ARRAY_BUFFER, Va, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, X.bl); gl.bufferData(gl.ARRAY_BUFFER, La, gl.STATIC_DRAW); X.cija = moje; }
        gl.viewport(0, c.height - H, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const a = 2 * k.sk / k.W, b = 2 * k.sk / k.H, e = 1.9 / k.zr, r = k.r, g = k.g, d = k.d;
        const M = new Float32Array([r[0] * a, g[0] * b, d[0] * e, 0, r[1] * a, g[1] * b, d[1] * e, 0, r[2] * a, g[2] * b, d[2] * e, 0, -k.cx * a + 2 * S.px / k.W, -k.cy * b - 2 * S.py / k.H, -k.z0 * e - 0.95, 1]);
        const svetlo = jed([d[0] * 0.75 + r[0] * 0.45, d[1] * 0.75 + r[1] * 0.45, d[2] * 0.75 - 0.55]);
        const strane = (delovi, bj, pom = 0) => {                           // delovi: [[od, koliko], ploča]
            gl.useProgram(lice.p); gl.bindBuffer(gl.ARRAY_BUFFER, X.bv); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.disableVertexAttribArray(2);
            gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
            gl.uniformMatrix4fv(lice.u("m"), false, M); gl.uniform3fv(lice.u("l"), svetlo); gl.uniform1f(lice.u("pom"), pom);
            const uc = lice.u("c"); for (const [ods, x] of delovi) { gl.uniform4fv(uc, bj(x)); gl.drawArrays(gl.TRIANGLES, ods[0], ods[1]); } };
        const ivice = (pls, bj, w) => {
            gl.useProgram(lin.p); gl.bindBuffer(gl.ARRAY_BUFFER, X.bl); [0, 1, 2].forEach(i => gl.enableVertexAttribArray(i));
            gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
            gl.uniformMatrix4fv(lin.u("m"), false, M); gl.uniform2f(lin.u("v"), W / 2, H / 2); gl.uniform1f(lin.u("w"), w * dpr / 2); gl.uniform4fv(lin.u("c"), bj);
            for (const x of pls) gl.drawArrays(gl.TRIANGLES, x._l[0], x._l[1]); };
        const ug = new Set(S.g.ploce), ost = S.g === sve ? [] : ploce.filter(x => !ug.has(x)), po = l => l.map(x => [x._v, x]), bj = al => x => rgb(bojaPloce(x), al), ist = S.istaknuta, ivicePo = (l, al, w) => { ivice(l.filter(svetlaLin), rgb("#FFFFFF", al), w); ivice(l.filter(x => !svetlaLin(x)), rgb("#101B33", al), w); };   // ivice: tamne na svetlom dezenu, svetle na tamnom i na plavoj ploči bez dezena
        if (ost.length && S.okolina === "sve") { strane(po(ost), x => [...rgb(bojaPloce(x)).slice(0, 3).map(v => v * 0.32 + 0.1), 1]); ivice(ost, rgb("#7FA3E6"), 1); }
        else if (ost.length && S.okolina === "providno") { gl.disable(gl.DEPTH_TEST); gl.depthMask(false); strane(po(ost), () => rgb("#b9b2a4", 0.035)); ivice(ost, tm ? rgb("#AEB9CB", 0.26) : rgb("#8f887b", 0.22), 1); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); }
        const providni = S.g.ploce.filter(x => x !== ist && (ist && ug.has(ist) || !S.frontovi && (x.vrsta === "front" || /^cokla/i.test(x.naziv)) || x.vrsta === "staklo")), puni = S.g.ploce.filter(x => x !== ist && !providni.includes(x));
        strane(po(puni), bj(1)); ivicePo(S.g === sve && S.frontovi ? puni.filter(x => !/^(polica|ledja)$/.test(x.vrsta) && (x.vrsta === "front" || !/fiok|polic|dno|podnic/i.test(x.naziv))) : puni, 1, 1.2);   // cela kuhinja: bez ivica unutrašnjih ploča
        { const l = NOG.filter(o => ug.has(o.x)); if (l.length) { strane(po(l), bj(1)); ivice(l, rgb("#101B33", 0.9), 1); } }
        if (god.length) { const P = new Set(puni), l = god.filter(o => P.has(o.x)); ivice(l.filter(o => svetlaLin(o.x)), rgb("#FFFFFF", 0.3), 1); ivice(l.filter(o => !svetlaLin(o.x)), rgb("#3a220c", 0.45), 1); }
        const isti = ist ? (S.isti || []).filter(x => S.okolina !== "sakrij" || ug.has(x)) : [];
        if (isti.length) { strane(po(isti), () => rgb("#87c8ff", 0.5)); ivice(isti, rgb("#1f63b0", 0.7), 1.4); }
        if (ist) {
            strane([[ist._v, ist]], () => rgb("#87c8ff")); ivice([ist], rgb(tm ? "#FFC629" : "#1f63b0"), 2.4);
            for (const [s, t] of Object.entries(ist.kant || {})) if (t && ist._k[s]) strane([[ist._k[s], ist]], () => rgb(bojaKanta(t, ist)), -0.001);
        }
        const vid = l => l.filter(o => ug.has(o.x));
        if (S.frontovi && !ist) for (const sv of [true, false]) ivice(vid(LIN.otvaranje).filter(o => svetlaLin(o.x) === sv), rgb(sv ? "#FFFFFF" : "#101B33", 0.95), 1.2);
        if (!S.frontovi || ist) { gl.disable(gl.DEPTH_TEST); ivice(vid(LIN.sarke).filter(o => !ist || o.x === ist), rgb("#FFC629"), 1.3); gl.enable(gl.DEPTH_TEST); if (!ist) ivice(vid(LIN.otvaranje), rgb("#A9C6FF", 0.6), 1); }
        if (providni.length) { gl.depthMask(false); strane(po(providni), bj(ist ? 0.13 : 0.16)); ivice(providni, rgb("#C9DBFF", ist ? 0.42 : 0.6), 1); gl.depthMask(true); }
        for (const [l, boja, al] of [[S.svetloCrveno, "#ff8a7c", 0.3], [S.crveno, "#e5140e", 0.6]]) if (l && l.length) {   // 🔴 udar pri otvaranju: front se vidi i kad je iza drugih ploča
            gl.disable(gl.DEPTH_TEST); strane(po(l), () => rgb(boja, al)); ivice(l, rgb(boja, 0.9), 2); gl.enable(gl.DEPTH_TEST); strane(po(l), () => rgb(boja), -0.001); ivice(l, rgb("#5c0400"), 1.6); }
        if ((S.pod || []).length) {   // ploča ispod miša (u listi ili na crtežu): tamno zeleno, nazire se i kad je iza drugih ploča
            gl.disable(gl.DEPTH_TEST); strane(po(S.pod), () => rgb("#0b7a36", 0.45)); ivice(S.pod, rgb("#0b7a36", 0.9), 2); gl.enable(gl.DEPTH_TEST); strane(po(S.pod), () => rgb("#0b7a36"), -0.001); ivice(S.pod, rgb("#FFFFFF"), 1.8); }
        const x = platno.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.drawImage(c, 0, 0, W, H, 0, 0, W, H); x.setTransform(dpr, 0, 0, dpr, 0, 0);
        return x;
    }
    function crtaj2d(k, dpr) {
        const x = platno.getContext("2d"), ug = new Set(S.g.ploce), ist = S.istaknuta;
        x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, k.W, k.H);
        const red = (l, alfa, linija) => {
            const s = l.flatMap(p => p._s.map(f => ({ f, p, z: f.reduce((a, q) => a + pl(q, k.d), 0) / f.length }))).sort((a, b) => b.z - a.z);
            for (const { f, p } of s) { x.beginPath(); f.forEach((q, i) => { const [a, b] = k.P(q); if (i) x.lineTo(a, b); else x.moveTo(a, b); }); x.closePath(); x.globalAlpha = alfa(p); x.fillStyle = p === ist || ist && (S.isti || []).includes(p) ? "#87c8ff" : bojaPloce(p); x.fill(); x.globalAlpha = linija; x.strokeStyle = svetlaLin(p) ? "#FFFFFF" : "#101B33"; x.lineWidth = 0.9; x.stroke(); }
            x.globalAlpha = 1; };
        if (S.g !== sve && S.okolina !== "sakrij") red(ploce.filter(p => !ug.has(p)), () => S.okolina === "sve" ? 0.6 : 0.04, S.okolina === "sve" ? 0.5 : 0.2);
        red([...S.g.ploce.filter(p => p !== ist), ...NOG.filter(o => ug.has(o.x))], p => ist || !S.frontovi && p.vrsta === "front" ? 0.15 : 1, ist ? 0.45 : 1);
        if (ist && (S.isti || []).length) red(S.isti.filter(p => S.okolina !== "sakrij" || ug.has(p)), () => 0.45, 0.7);
        if (ist) red([ist], () => 1, 1);
        for (const [l, boja] of [[S.svetloCrveno, "#ff8a7c"], [S.crveno, "#e5140e"], [S.pod, "#0b7a36"]]) for (const p of l || []) for (const f of p._s) { x.beginPath(); f.forEach((q, i) => { const [a, b] = k.P(q); if (i) x.lineTo(a, b); else x.moveTo(a, b); }); x.closePath(); x.globalAlpha = 0.8; x.fillStyle = boja; x.fill(); x.globalAlpha = 1; x.strokeStyle = "#5c0400"; x.stroke(); }
        return x;
    }
    // kote izabranog elementa: širina i dubina dole (strana bliža oku), visina na krajnjoj levoj ivici
    function kote(x, k) {
        const tm = tamno(), kz = "#FFFFFF", { u, f, ok } = S.g, T = (a, b, c) => k.P([u[0] * a + f[0] * b, u[1] * a + f[1] * b, c]);
        const fb = T(ok[0], ok[3], ok[4])[2] <= T(ok[0], ok[2], ok[4])[2] ? ok[3] : ok[2], ub = T(ok[1], ok[2], ok[4])[2] <= T(ok[0], ok[2], ok[4])[2] ? ok[1] : ok[0];
        const zb = S.pitch >= 0 ? ok[4] : ok[5], sr = T((ok[0] + ok[1]) / 2, (ok[2] + ok[3]) / 2, (ok[4] + ok[5]) / 2);
        const kota = (A, B, tekst) => {
            const dx = B[0] - A[0], dy = B[1] - A[1], duz = Math.hypot(dx, dy); if (duz < 14) return;
            let n = [-dy / duz, dx / duz]; if (((A[0] + B[0]) / 2 - sr[0]) * n[0] + ((A[1] + B[1]) / 2 - sr[1]) * n[1] < 0) n = n.map(v => -v);
            const a = [A[0] + n[0] * 16, A[1] + n[1] * 16], b = [B[0] + n[0] * 16, B[1] + n[1] * 16];
            x.strokeStyle = kz; x.lineWidth = 1.3; x.beginPath(); x.moveTo(...a); x.lineTo(...b);
            for (const [p, q] of [[A, a], [B, b]]) { x.moveTo(p[0] + n[0] * 3, p[1] + n[1] * 3); x.lineTo(q[0] + n[0] * 5, q[1] + n[1] * 5); }
            x.stroke(); x.font = "700 13px system-ui, 'Segoe UI', Arial, sans-serif";
            const w = x.measureText(tekst).width, cx = Math.max(w / 2 + 3, Math.min(k.W - w / 2 - 3, (a[0] + b[0]) / 2 + n[0] * (Math.abs(n[0]) * w / 2 + 9))), cy = Math.max(10, Math.min(k.H - 10, (a[1] + b[1]) / 2 + n[1] * 13));
            x.fillStyle = tm ? "rgba(15,47,115,.88)" : "rgba(251,250,247,.88)"; x.fillRect(cx - w / 2 - 2, cy - 8, w + 4, 16); x.fillStyle = kz; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(tekst, cx, cy + 0.5);
        };
        kota(T(ok[0], fb, zb), T(ok[1], fb, zb), "Š " + mm1(ok[1] - ok[0])); kota(T(ub, ok[2], zb), T(ub, ok[3], zb), "D " + mm1(ok[3] - ok[2]));
        const iv = [[ok[0], ok[2]], [ok[0], ok[3]], [ok[1], ok[2]], [ok[1], ok[3]]].map(([a, b]) => [T(a, b, ok[4]), T(a, b, ok[5])]).sort((a, b) => a[0][0] - b[0][0])[0];
        kota(iv[0], iv[1], "V " + mm1(ok[5] - ok[4]));
    }
    function crtaj() {
        const W = platno.clientWidth, H = platno.clientHeight, dpr = Math.min(3, window.devicePixelRatio || 1);
        if (!W || !H) return;
        if (platno.width !== Math.round(W * dpr) || platno.height !== Math.round(H * dpr)) { platno.width = Math.round(W * dpr); platno.height = Math.round(H * dpr); }
        if (uklopi) { uklopi = false; uKrupniPlan(W, H); }
        K = kamera(W, H); if (pamti) POGLEDI.set(pamti, { yaw: S.yaw, pitch: S.pitch, zum: S.zum, px: S.px, py: S.py });
        const X = glx(), x = X ? crtajGl(X, K, dpr) : crtaj2d(K, dpr);
        if (S.mere) kote(x, K);
    }
    // izabran element: krupno preko celog prozora (front ka posmatraču); „Sve“ vraća celu skicu
    let uklopi = false;
    function uKrupniPlan(W, H) {
        Object.assign(S, { zum: 1, px: 0, py: 0 }); if (S.g === sve) return;
        const pr = Math.atan2(S.g.u[1], S.g.u[0]) - Math.atan2(sve.u[1], sve.u[0]), raz1 = Math.atan2(Math.sin(S.yaw - pr), Math.cos(S.yaw - pr)); if (Math.abs(raz1) > 0.9) S.yaw = pr + (raz1 < 0 ? -0.5 : 0.5);
        const k = kamera(W, H), { u, f, ok } = S.g, T = []; for (const a of [0, 1]) for (const b of [2, 3]) for (const z of [4, 5]) T.push(k.P([u[0] * ok[a] + f[0] * ok[b], u[1] * ok[a] + f[1] * ok[b], ok[z]]));
        const x0 = Math.min(...T.map(t => t[0])), x1 = Math.max(...T.map(t => t[0])), y0 = Math.min(...T.map(t => t[1])), y1 = Math.max(...T.map(t => t[1])), mx = S.mere ? Math.min(74, W * 0.16) : 16, my = S.mere ? 44 : 16;
        S.zum = Math.max(0.4, Math.min(14, Math.min((W - 2 * mx) / Math.max(1, x1 - x0), (H - 2 * my) / Math.max(1, y1 - y0)))); S.px = -((x0 + x1) / 2 - W / 2) * S.zum; S.py = -((y0 + y1) / 2 - H / 2) * S.zum;
    }
    let zakazano = false;
    const osvezi = () => { if (zakazano) return; zakazano = true; requestAnimationFrame(() => { zakazano = false; crtaj(); }); };
    new ResizeObserver(osvezi).observe(platno);
    // ploča ispod tačke: zrak kroz ekran, najbliža vidljiva strana
    function podTackom(cx, cy, medju = S.g.ploce, iSkriveni = false) {
        if (!K) return null;
        const b = platno.getBoundingClientRect(), X = cx - b.left, Y = cy - b.top, s = (X - K.W / 2 - S.px) / K.sk + K.cx, v = -(Y - K.H / 2 - S.py) / K.sk + K.cy, o = [0, 1, 2].map(i => K.r[i] * s + K.g[i] * v);
        let naj = null;
        for (const x of medju) {
            if (!S.frontovi && !iSkriveni && x.vrsta === "front") continue;
            for (const f of x._s || []) {
                const n = normala(f), q = pl(n, K.d); if (Math.abs(q) < 1e-6) continue;
                const t = pl(raz(f[0], o), n) / q; if (naj && t >= naj.t) continue;
                const P = f.map(K.P); let un = false;
                for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > Y) !== (P[j][1] > Y) && X < (P[j][0] - P[i][0]) * (Y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) un = !un;
                if (un) naj = { t, x };
            }
        }
        return naj && naj.x;
    }
    // miš i prsti
    const prsti = new Map(); let poc = null, pomereno = false, dodir = 0, dodirG = [0, 0], ceka = false, pod = null;
    const javiPlocu = (x, klik) => { if (!naPlocu || x === pod && !klik) return; pod = x; naPlocu(x, klik); };
    const kreni = o => { poc = { t: [...prsti.values()].map(q => [...q]), yaw: S.yaw, pitch: S.pitch, zum: S.zum, px: S.px, py: S.py, ...o }; };
    const naZum = (z, X, Y, od) => { const n = Math.max(0.4, Math.min(14, z)), k = n / od.zum, cx = X - platno.clientWidth / 2, cy = Y - platno.clientHeight / 2; return { zum: n, px: cx - (cx - od.px) * k, py: cy - (cy - od.py) * k }; };
    const tac = e => { const b = platno.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const pocetak = () => { Object.assign(S, POCETAK, S.g === sve || !prati ? { yaw: ugaoSve } : {}); osvezi(); };
    platno.addEventListener("mousedown", e => { if (e.button === 1) e.preventDefault(); });                                          // srednji taster: bez klizanja strane
    platno.addEventListener("auxclick", e => e.preventDefault()); platno.addEventListener("contextmenu", e => e.preventDefault());
    platno.addEventListener("pointerdown", e => {
        try { platno.setPointerCapture(e.pointerId); } catch (g) { }
        if (!prsti.size) pomereno = false;
        prsti.set(e.pointerId, tac(e)); kreni({ pan: e.button === 2 || e.shiftKey, taster: e.button });
    });
    platno.addEventListener("pointermove", e => {
        if (!prsti.has(e.pointerId)) {
            if (!naPlocu || e.pointerType !== "mouse" || ceka) return;
            ceka = true; const [x, y] = [e.clientX, e.clientY];
            requestAnimationFrame(() => { ceka = false; if (!prsti.size && platno.isConnected) javiPlocu(podTackom(x, y), false); });
            return;
        }
        prsti.set(e.pointerId, tac(e)); const t = [...prsti.values()];
        if (t.length === 1 && poc.t.length === 1) {
            const dx = t[0][0] - poc.t[0][0], dy = t[0][1] - poc.t[0][1]; if (!pomereno && Math.hypot(dx, dy) < 5) return;
            if (!pomereno) javiPlocu(null, false);
            pomereno = true;
            if (poc.pan) { S.px = poc.px + dx; S.py = poc.py + dy; } else { S.yaw = poc.yaw - dx * 0.009; S.pitch = Math.max(-1.55, Math.min(1.55, poc.pitch + dy * 0.008));
                const c = osaOkretanja(); if (c) { const W = platno.clientWidth, H = platno.clientHeight, b = { yaw: S.yaw, pitch: S.pitch }; Object.assign(S, { yaw: poc.yaw, pitch: poc.pitch, px: poc.px, py: poc.py }); const p0 = kamera(W, H).P(c); Object.assign(S, b); const p1 = kamera(W, H).P(c); S.px += p0[0] - p1[0]; S.py += p0[1] - p1[1]; } }
        } else if (t.length >= 2 && poc.t.length >= 2) {
            pomereno = true; const [a, b] = t, [c, d] = poc.t, r0 = Math.hypot(c[0] - d[0], c[1] - d[1]), r1 = Math.hypot(a[0] - b[0], a[1] - b[1]); if (r0 < 8) return;
            Object.assign(S, naZum(poc.zum * r1 / r0, (c[0] + d[0]) / 2, (c[1] + d[1]) / 2, poc)); S.px += (a[0] + b[0] - c[0] - d[0]) / 2; S.py += (a[1] + b[1] - c[1] - d[1]) / 2;
        }
        osvezi();
    });
    const pusti = e => {
        if (!prsti.has(e.pointerId)) return;
        prsti.delete(e.pointerId); if (prsti.size) { kreni({ pan: false, taster: poc.taster }); return; }
        if (pomereno || e.type !== "pointerup" || poc.taster !== 0) return;
        const sad = Date.now(); if (sad - dodir < 320 && Math.hypot(e.clientX - dodirG[0], e.clientY - dodirG[1]) < 12) { dodir = 0; pocetak(); return; } dodir = sad; dodirG = [e.clientX, e.clientY];   // dupli klik samo na istom mestu
        const x = podTackom(e.clientX, e.clientY);
        if (x && S.g === sve && vrhovi.length > 1) { izaberi(vrhPloce(x).id); return; }                                              // klik na element u celoj kuhinji: prikaži samo njega
        // izabran je jedan element, a kliknut je drugi (providan ili vidljiv): odmah se prelazi na njega, bez vraćanja na „Sve“
        if (!x && !prati && (S.okolina === "sakrij" || !podTackom(e.clientX, e.clientY, ploce))) { if (S.g !== sve) izaberi(null); javiPlocu(null, true); return; }   // klik na prazno (belo): sve ploče i sve liste
        if (S.g !== sve && !prati && S.okolina !== "sakrij") { const y = S.okolina === "sve" ? podTackom(e.clientX, e.clientY, ploce) : x || podTackom(e.clientX, e.clientY, ploce);
            if (y && !S.g.ploce.includes(y)) { const g = vrhPloce(y); if (g && g !== S.g) { izaberi(g.id); return; } } }
        javiPlocu(x, true);
    };
    platno.addEventListener("pointerup", pusti); platno.addEventListener("pointercancel", pusti);
    platno.addEventListener("pointerleave", () => { if (!prsti.size) javiPlocu(null, false); });
    platno.addEventListener("wheel", e => { e.preventDefault(); const [X, Y] = tac(e); Object.assign(S, naZum(S.zum * Math.exp(-Math.sign(e.deltaY) * Math.min(120, Math.abs(e.deltaY)) * 0.0015), X, Y, S)); osvezi(); }, { passive: false });
    platno.addEventListener("keydown", e => { const s = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (s) { e.preventDefault(); korak(s); } });
    // izbor elementa: pogled ostaje gde ga je korisnik ostavio (samo mala skica korpusa – prati – namešta se na element)
    let rb = 0;
    const izborEl = elem("select", { class: "p3-izbor", "aria-label": "Element", onchange: e => izaberi(e.target.value || null) }, elem("option", { value: "" }, `▦ ${sve.naziv} (${vrhovi.length} elemenata)`),
        ...lista.map(g => elem("option", { value: g.id }, g.nivo ? "\u00a0".repeat(g.nivo * 4) + "└ " + g.naziv : `${++rb}. ${g.naziv}`)));
    // isti spisak kao stubac levo od crteža (široki prikaz): ništa ne pada preko skice
    const stavke = new Map(); let rs = 0;
    const stubac = elem("div", { class: "p3-stubac", role: "listbox", "aria-label": "Elementi" }, ...[sve, ...lista].map(g => { const b = elem("button", { type: "button", class: "p3-stavka" + (g.nivo ? " pod" : ""), title: g.naziv, onclick: () => izaberi(g.id) }, g === sve ? `▦ Sve (${vrhovi.length})` : g.nivo ? "└ " + g.naziv : `${++rs}. ${g.naziv}`); stavke.set(g, b); return b; }));
    const opis = elem("div", { class: "p3-mere" }), info = elem("div", { class: "p3-info" }, opis);   // podaci o ploči idu ispod crteža, ne preko njega
    okvir.infoTraka = info;
    function izaberi(id, { tiho = false } = {}) {
        const g = id == null ? sve : lista.find(q => q.id === String(id));
        if (!g || g === S.g) return g || null;
        if (!prati) uklopi = true;
        Object.assign(S, { g, istaknuta: null }, prati ? { zum: 1, px: 0, py: 0, yaw: POCETAK.yaw * 0.6, pitch: POCETAK.pitch } : {}); pod = null; stanje(); osvezi();   // mala skica: front uvek ka posmatraču
        if (!tiho) naIzbor(g === sve ? null : g);
        return g;
    }
    const korak = s => { const l = [sve, ...lista], i = l.indexOf(S.g); izaberi(l[(i + s + l.length) % l.length].id); };
    const dug = (t, f, n) => elem("button", { type: "button", class: "p3-dugme", title: n, "aria-label": n, onclick: f }, t);
    const okl = [["providno", "Providno", "Ostali elementi providni"], ["sakrij", "Samo on", "Vidi se samo izabrani element"], ["sve", "Sve", "Svi elementi vidljivi"]].map(([v, t, n]) => { const b = dug(t, () => { S.okolina = v; stanje(); osvezi(); }, n); b.dataset.v = v; return b; });
    const fr = dug("Frontovi", () => { S.frontovi = !S.frontovi; stanje(); osvezi(); }, "Frontovi: vidljivi ili providni (vidi se unutrašnjost)"), me = dug("Mere", () => { S.mere = !S.mere; stanje(); osvezi(); }, "Mere na crtežu");
    function stanje() {
        const ok = S.g.ok; izborEl.value = S.g.id == null ? "" : S.g.id;
        for (const [g, b] of stavke) { const a = g === S.g; b.classList.toggle("aktivan", a); b.setAttribute("aria-selected", a); if (a && b.isConnected && stubac.clientHeight && (b.offsetTop < stubac.scrollTop || b.offsetTop + b.offsetHeight > stubac.scrollTop + stubac.clientHeight)) stubac.scrollTop = b.offsetTop - stubac.clientHeight / 2; }
        opis.textContent = `${S.g.naziv}: širina ${mm1(ok[1] - ok[0])} × visina ${mm1(ok[5] - ok[4])} × dubina ${mm1(ok[3] - ok[2])} mm · ploča: ${S.g.ploce.filter(x => !(x.src && x.src.bezKroja)).length}${(n => n ? ` · nogica: ${n}` : "")(NOG.filter(o => S.g.ploce.includes(o.x)).length)}`;
        okl.forEach(b => b.classList.toggle("aktivan", S.okolina === b.dataset.v)); fr.dataset.uTraci = "1"; fr.classList.toggle("aktivan", S.frontovi); me.classList.toggle("aktivan", S.mere);
    }
    const omot = elem("div", { class: "p3 " + klasa },
        elem("div", { class: "p3-red p3-biraj" }, dug("‹", () => korak(-1), "Prethodni element"), izborEl, dug("›", () => korak(1), "Sledeći element"), uvecaj ? dug("⤢", () => uvecaj(S.g.id), "Preko celog ekrana") : null),
        elem("div", { class: "p3-red p3-alati" }, dug("3D", pocetak, "Početni pogled: cela skica"), elem("span", { class: "p3-razmak" }), ...okl, elem("span", { class: "p3-razmak" }), fr, me, zaKupca ? elem("span", { class: "p3-razmak" }) : null, zaKupca ? elem("button", { type: "button", class: "p3-dugme p3-kupac", title: "Prikaz za kupca: samo 3D, sa dezenima, uređajima i prostorijom", onclick: () => zaKupca() }, "👤 Za kupca") : null),
        elem("div", { class: "p3-sredina" }, stubac, okvir), info);
    if (pocetni != null) { const g = lista.find(q => q.id === String(pocetni)); if (g) { S.g = g; if (!prati && !POGLEDI.has(pamti)) uklopi = true; } }
    stanje();
    omot.v3 = { frontovi: da => { S.frontovi = !!da; stanje(); osvezi(); }, uvecaj: f => { if (!f) { pocetak(); return; } Object.assign(S, naZum(S.zum * f, platno.clientWidth / 2, platno.clientHeight / 2, S)); osvezi(); },   // traka slike u Rasporedu
        podTackom, vrhPloce, lista, sve, linijeGoda, stanje: S, izaberi, osvezi, crtaj, okvir, platno,
        oboji(crveno, svetlo) { if (!crveno.length && !svetlo.length && !(S.crveno || []).length) return; S.crveno = crveno; S.svetloCrveno = svetlo.filter(x => !crveno.includes(x)); osvezi(); },
        podMisem(uslov) { const l = !uslov ? [] : (q => q.length ? q : ploce.filter(uslov))(S.g.ploce.filter(uslov)), b = S.pod || []; if (l.length === b.length && l.every((x, i) => x === b[i])) return; S.pod = l; osvezi(); },
        // istakni ploču (skok: prikaži element kome pripada); vraća njenu sredinu u px platna – za strelicu prozorčića
        istakni(x, { skok = true, isti = null } = {}) {
            if (x && skok && (S.g === sve ? vrhovi.length > 1 : !S.g.ploce.includes(x))) { const g = vrhPloce(x); if (g) izaberi(g.id, { tiho: true }); }
            S.isti = x && isti ? ploce.filter(q => q !== x && isti(q)) : [];                                                          // ista ploča u drugim elementima: svetlije plavo
            if (!x) { if (S.istaknuta) { S.istaknuta = null; osvezi(); } return null; }
            S.istaknuta = x; crtaj(); if (!K) return null;
            const t = x.p.flat(), c = [0, 1, 2].map(i => t.reduce((a, q) => a + q[i], 0) / t.length), [X, Y] = K.P(c); return { x: X, y: Y };
        },
        // element kome pripada ploča (klik na skici spreda / bočno); ponovljen klik vraća sve
        izaberiKod(uslov) { const x = ploce.find(uslov), g = x && vrhPloce(x); if (g) izaberi(g === S.g ? null : g.id); return g || null; },
        nadji: uslov => S.g.ploce.find(uslov) || ploce.find(uslov) || null };
    return omot;
}
