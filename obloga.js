// 🧱 Obloge zida (24.12.2026.): ploče iverice ili letvice na podlozi, isto za sve vrste projekata (kuhinja, garderober, TV set, uvučen i posebna stavka).
// Odluke korisnika: merenje-priprema/PLAN-UGRADNJE.md, tačka 3. Jedinice: cm. x = duž zida (od levog kraja), y = od zida ka prostoriji, z = od poda.
// Materijali: "oz:podloga", "oz:letvice", "oz:maskica", "oz:ploce" (dezeni u mat.oz). Traka PVC 0,5 u dezenu dela, kao kod lamela TV seta.
import { KANTOVI, zakosi } from "./model3d.js";

const D = 1.8, r2 = v => Math.round(v * 100) / 100, mm = v => Math.round(v * 10);
export const NAJ_SIR = 205, NAJ_VIS = 278;          // iskoristivo iz table 2800 × 2070 (krajcovanje 10 mm ukrug)
export const MASKICA = 18, NAJMANJE = 15;           // maskica oko utičnice; niži delovi zida od 150 mm se preskaču
export const OBLOGA_PODRAZ = { tip: "letvice", sirina: 5, razmak: 5 };
export const brLetvica = n => `${n} ${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "letvice" : "letvica"}`;
export const jeOblogaEl = el => /^Obloga zida/.test(String((el && el.naziv) || el || ""));

// ravnomerne letvice: širina je tačna, razmak se popravlja. V = vidna dužina, L/R = u uglu ostaje razmak (inače je letvica na kraju)
export function raspodelaLetvica(V, w, g, L = false, R = false) {
    if (!(w > 0) || V < w - 0.01) return { n: 0, razmak: 0, x: [] };
    const k = (L ? 1 : 0) + (R ? 1 : 0) - 1;                              // broj razmaka = n + k
    let n = Math.max(1, Math.round((V - k * g) / (w + g)));
    const raz = q => (q + k > 0 ? (V - q * w) / (q + k) : 0);
    while (n > 1 && raz(n) < Math.min(1, g)) n--;
    if (n + k <= 0) return { n: 1, razmak: 0, x: [(V - w) / 2] };         // mesta ima samo za jednu letvicu
    const s = raz(n);
    return { n, razmak: s, x: Array.from({ length: n }, (_, i) => (L ? s : 0) + i * (w + s)) };
}
// podloga: najmanji broj ploča, spoj uvek na sredini letvice
export function spojeviPodloge(a, b, sredine) {
    const m = sredine.filter(x => x > a + 5 && x < b - 5), W = b - a;
    for (let n = Math.ceil(W / NAJ_SIR - 1e-9); n <= m.length + 1; n++) {
        const s = []; for (let i = 1; i < n; i++) { const c = a + W * i / n, q = m.filter(x => !s.includes(x)).sort((p, r) => Math.abs(p - c) - Math.abs(r - c))[0]; if (q != null) s.push(q); }
        s.sort((p, r) => p - r); const t = [a, ...s, b]; if (t.every((x, i) => !i || x - t[i - 1] <= NAJ_SIR + 0.01)) return s;
    }
    const s = []; for (let i = 1; i < Math.ceil(W / NAJ_SIR - 1e-9); i++) s.push(a + W * i / Math.ceil(W / NAJ_SIR - 1e-9));   // nema letvice na dohvatu
    return s;
}
const spoj = l => { const s = l.filter(q => q[1] > q[0]).sort((a, b) => a[0] - b[0]), o = []; for (const q of s) { const p = o[o.length - 1]; if (p && q[0] <= p[1] + 0.01) p[1] = Math.max(p[1], q[1]); else o.push([...q]); } return o; };
const praznina = (l, a, b) => { const o = []; let z = a; for (const [p, q] of spoj(l)) { if (p > z) o.push([z, Math.min(p, b)]); z = Math.max(z, q); } if (z < b) o.push([z, b]); return o.filter(q => q[1] > q[0]); };
const kantPravougaonika = (w, h, s) => { const k = KANTOVI.abs, r = {}, st = (ime, v) => { if (v) r[ime] = k; };   // d1/d2 duž duže strane, kao krojna lista
    if (w >= h) { st("d1", s.gore); st("d2", s.dole); st("s1", s.desno); st("s2", s.levo); } else { st("d1", s.desno); st("d2", s.levo); st("s1", s.gore); st("s2", s.dole); } return r; };

// šta nameštaj zauzima na svakom zidu: [{x0,x1,z0,z1}] po ključu zida. elementi sa ključem ceo korpus, ostali po ploči
export function zauzetoNaZidu(elementi, zidovi, { razmakRadne = 0 } = {}) {
    const poZ = new Map(zidovi.map(z => [z.kljuc, z])), kutije = [];
    for (const el of elementi) { if (jeOblogaEl(el)) continue; const z = el.osa || poZ.get(el.zid) || zidovi[0]; if (!z) continue; const ex = Number(el.x) || 0;
        const l = (el.delovi || []).filter(d => d.box).map(d => ({ b: d.box, radna: d.mat === "radna" })); if (!l.length) continue;
        const u = b => { const t = [[b[0], b[2]], [b[1], b[3]]].map(([x, y]) => [z.pocetak[0] + z.pravac[0] * (ex + x) + z.normala[0] * y, z.pocetak[1] + z.pravac[1] * (ex + x) + z.normala[1] * y]); return [Math.min(t[0][0], t[1][0]), Math.max(t[0][0], t[1][0]), Math.min(t[0][1], t[1][1]), Math.max(t[0][1], t[1][1]), b[4], b[5]]; };
        if (el.kljuc || el.slobodan) kutije.push({ k: u([0, 1, 2, 3, 4, 5].map(i => (i % 2 ? Math.max : Math.min)(...l.map(q => q.b[i])))) });
        else kutije.push(...l.map(q => ({ k: u(q.b), radna: q.radna }))); }
    const naZid = (z, k) => { const t = [[k[0], k[2]], [k[1], k[3]]].map(([x, y]) => { const a = x - z.pocetak[0], b = y - z.pocetak[1]; return [a * z.pravac[0] + b * z.pravac[1], a * z.normala[0] + b * z.normala[1]]; }); return { x0: Math.min(t[0][0], t[1][0]), x1: Math.max(t[0][0], t[1][0]), y0: Math.min(t[0][1], t[1][1]), y1: Math.max(t[0][1], t[1][1]), z0: k[4], z1: k[5] }; };
    return Object.fromEntries(zidovi.map(z => [z.kljuc, kutije.flatMap(q => { const r = naZid(z, q.k); if (r.y0 > 15 || r.y1 < 0.5) return []; return [r, ...(q.radna && razmakRadne > 0 ? [{ ...r, z0: r.z1, z1: r.z1 + razmakRadne }] : [])]; })]));   // iznad radne ploče: pločice ili kuhinjska obloga (ostaje kako jeste)
}
// slobodni delovi zida: pravougaonici { x0, x1, z0, z1, vrh (dodiruje plafon/kosinu), levo/desno: šta je pored }
export function slobodniDelovi(D0, H, zauzeto, kosine = []) {
    const kh = x => Math.min(H, ...kosine.filter(k => x >= k.x1 - 0.01 && x <= k.x2 + 0.01).map(k => k.h1 + (k.h2 - k.h1) * (x - k.x1) / (k.x2 - k.x1)));
    const occ = zauzeto.map(q => ({ ...q, x0: Math.max(0, q.x0), x1: Math.min(D0, q.x1) })).filter(q => q.x1 - q.x0 > 0.3);
    const X = [...new Set([0, D0, ...occ.flatMap(q => [q.x0, q.x1]), ...kosine.flatMap(k => [k.x1, k.x2])].filter(x => x >= 0 && x <= D0).map(x => Math.round(x * 10) / 10))].sort((a, b) => a - b), out = [];
    let otv = [];
    for (let i = 1; i < X.length; i++) { const a = X[i - 1], b = X[i], c = (a + b) / 2; if (b - a < 0.05) continue;
        const kos = kosine.findIndex(k => c > k.x1 && c < k.x2), top = Math.max(kh(a + 0.02), kh(b - 0.02)), naj = Math.min(kh(a + 0.02), kh(b - 0.02));
        const l = praznina(occ.filter(q => q.x0 < c && q.x1 > c).map(q => [q.z0, q.z1]), 0, top).map(([z0, z1]) => ({ z0, z1, vrh: z1 >= top - 0.01, kos: z1 >= top - 0.01 ? kos : -1 })).filter(q => (q.vrh ? naj : q.z1) - q.z0 >= NAJMANJE);
        const nove = []; for (const q of l) { const p = otv.find(p => Math.abs(p.z0 - q.z0) < 0.05 && p.vrh === q.vrh && p.kos === q.kos && (q.kos >= 0 || Math.abs(p.z1 - q.z1) < 0.05)); if (p) { p.x1 = b; p.z1 = Math.max(p.z1, q.z1); nove.push(p); } else { const n = { x0: a, x1: b, ...q }; out.push(n); nove.push(n); } }
        otv = nove; }
    const uskoSam = q => q.x1 - q.x0 < 10 && !out.some(p => p !== q && p.x1 - p.x0 >= 10 && (Math.abs(p.x0 - q.x1) < 0.1 || Math.abs(p.x1 - q.x0) < 0.1) && Math.min(p.z1, q.z1) - Math.max(p.z0, q.z0) > 0.1);   // uska rupa između korpusa (ugao, lajsna) nije zid koji se oblaže
    return { delovi: out.filter(q => q.x1 - q.x0 >= 1 && !uskoSam(q)).map(q => (q.kos >= 0 ? { ...q, kos: { l: kh(q.x0 + 0.02), d: kh(q.x1 - 0.02) } } : { ...q, kos: null })), visina: kh };
}
// sadrzi = isključeni deo (tačka u sredini dela)
const uDelu = (q, t) => t[0] > q.x0 - 0.1 && t[0] < q.x1 + 0.1 && t[1] > q.z0 - 0.1 && t[1] < q.z1 + 0.1;

// o: { zidovi:{A:{tip,sirina,razmak,visina,brojPloca,iskljuceni:[[x,z]],uticnice:[{x,z}],maskica}}, visina, prepreke:{A:[{x0,x1,z0,z1,vrsta}]}, uticnice:{A:[{x,z,ime}]}, kosine:{A:[…]}, slobodni:{A:{L,D}}, zauzeto, razmakRadne }
export function napraviOblogu(o, zidovi, elementi = []) {
    const zauz = o.zauzeto || zauzetoNaZidu(elementi, zidovi, o), H0 = Number(o.visina) || 260, stanje = {}, out = [];
    for (const z of zidovi) { const s = (o.zidovi || {})[z.kljuc]; if (!s || !s.tip) continue;
        const W = z.duzina, pre = (o.prepreke || {})[z.kljuc] || [], H = Math.min(H0, Number(s.visina) > 0 ? Number(s.visina) : H0), sl = slobodniDelovi(W, H, [...(zauz[z.kljuc] || []), ...((o.nise || {})[z.kljuc] || []), ...pre], (o.kosine || {})[z.kljuc] || []);
        const svi = sl.delovi, delovi = svi.filter(q => !(s.iskljuceni || []).some(t => uDelu(q, t)));
        stanje[z.kljuc] = { z, s: { ...OBLOGA_PODRAZ, ...s }, W, H, H0, svi, delovi, pre, visinaNa: sl.visina, namestaj: [...(zauz[z.kljuc] || []), ...((o.nise || {})[z.kljuc] || [])] }; }
    // unutrašnji uglovi: kraj jednog zida ↔ početak drugog (podloga prvog zida ide do ugla, druga naleže na nju)
    for (const za of zidovi) for (const zb of zidovi) { const a = stanje[za.kljuc], b = stanje[zb.kljuc]; if (za === zb || !a || !b || Math.hypot(...[0, 1].map(j => za.pocetak[j] + za.pravac[j] * za.duzina - zb.pocetak[j])) > 5) continue;
        const ka = a.delovi.some(q => q.x1 > a.W - 0.1), kb = b.delovi.some(q => q.x0 < 0.1); if (ka && kb) { a.ugaoD = true; b.ugaoL = true; } }
    for (const st of Object.values(stanje)) out.push(oblogaZidaEl(st, o));
    return out.filter(Boolean);
}
function oblogaZidaEl(st, o) {
    const { z, s, W, H, H0 } = st, let_ = s.tip === "letvice", w = Number(s.sirina) || 5, g = Number(s.razmak) || 5, L = [], poruke = [], info = { tip: s.tip, svi: st.svi, delovi: st.delovi, pre: st.pre, namestaj: st.namestaj, W, H, H0, letvice: [], ploce: [], maskice: [], razmaci: [], poruke }, slob = (o.slobodni || {})[z.kljuc] || {};
    const el = { naziv: `Obloga zida – ${z.naziv || "zid " + z.kljuc}`, zid: z.kljuc, x: 0, sirina: W, obloga: info, delovi: L };
    if (!st.delovi.length) { poruke.push("Na ovom zidu nema slobodnog mesta za oblogu."); return el; }
    // celine po dužini (delovi koji se nastavljaju jedan na drugi): letvice se raspoređuju preko cele celine
    const cel = spoj(st.delovi.map(q => [q.x0, q.x1])).map(([a, b]) => ({ a, b, uL: st.ugaoL && a < 0.1, uD: st.ugaoD && b > W - 0.1 }));
    const kosiDeo = (d, x0, x1, dole, kos) => { const [hl, hd] = kos; if (Math.abs(hl - hd) < 0.05) { d.box[5] = r2(hl); return d; } d.box = [0, x1 - x0, d.box[2], d.box[3], dole, Math.max(hl, hd)]; zakosi([d], { kos: { l: hl - dole, d: hd - dole }, sirina: x1 - x0 }, dole); d.box[0] = r2(x0); d.box[1] = r2(x1); return d; };
    const dodaj = (naziv, mat, x0, x1, y, z0, z1, strane, kos) => {                 // duže od table: nastavlja se iznad; sve obloge se kantuju u krug, traka se kasnije menja po ploči (traženo 25.12.)
        strane = { levo: 1, desno: 1, gore: 1, dole: 1 };
        if (x1 - x0 < 0.5 || z1 - z0 < 0.5) return; const vis = kos ? Math.max(...kos) - z0 : z1 - z0, niz = [];
        if (vis > NAJ_VIS + 0.01) { const pr = Math.min(NAJ_VIS, vis - 30); niz.push([z0, z0 + pr, null, { ...strane, gore: true }], [z0 + pr, z1, kos, { ...strane, dole: true }]); if (!poruke.some(t => /nastavljaju/.test(t))) poruke.push(`Viši delovi od ${mm(NAJ_VIS)} mm se nastavljaju (tabla je 2800 mm).`); }
        else niz.push([z0, z1, kos, strane]);
        for (const [a, b, k, sv] of niz) { const d = { naziv, mat, box: [x0, x1, y, y + D, a, b].map(r2), kant: kantPravougaonika(x1 - x0, b - a, sv) }; L.push(k ? kosiDeo(d, x0, x1, a, k) : d); }
    };
    const uP = q => (o.uticnice || {})[z.kljuc] && !s.bezMerenih ? q.concat(o.uticnice[z.kljuc]) : q, ut = uP([...(s.uticnice || [])]), M = Number(s.maskica) > 0 ? Number(s.maskica) : MASKICA;
    const vidna = (q, strana) => { const x = strana === "levo" ? q.x0 : q.x1;                     // ivica se kantuje samo ako se vidi: slobodan kraj zida, prozor, vrata
        if (strana === "levo" ? x < 0.1 : x > W - 0.1) return !!slob[strana === "levo" ? "L" : "D"];
        if (!let_ && st.delovi.some(p => p !== q && Math.abs((strana === "levo" ? p.x1 : p.x0) - x) < 0.1 && p.z0 < q.z1 - 0.1 && p.z1 > q.z0 + 0.1)) return true;   // spoj dve ploče bez letvica
        return st.pre.some(p => /prozor|vrata/.test(p.vrsta || "") && Math.abs((strana === "levo" ? p.x1 : p.x0) - x) < 0.15 && p.z0 < q.z1 && p.z1 > q.z0); };
    const vidnaV = (q, zz, gore) => gore && q.vrh ? H < H0 - 0.5 && !q.kos : !gore && zz < 0.1 ? false : st.pre.some(p => /prozor|vrata/.test(p.vrsta || "") && Math.abs((gore ? p.z0 : p.z1) - zz) < 0.15 && p.x0 < q.x1 && p.x1 > q.x0);
    for (const c of cel) {
        const pa = c.a + (c.uL ? D : 0), pb = c.b, va = c.a + (c.uL ? D : 0), vb = c.b - (c.uD ? D : 0), del = st.delovi.filter(q => q.x0 >= c.a - 0.1 && q.x1 <= c.b + 0.1).map(q => ({ ...q, x0: Math.max(q.x0, pa), x1: Math.min(q.x1, pb), lv: vidna(q, "levo"), dv: vidna(q, "desno") }));
        let sredine = [];
        if (let_) {
            const r = raspodelaLetvica(vb - va, w, g, c.uL, c.uD); if (r.razmak > 0) info.razmaci.push({ od: va, do: vb, n: r.n, razmak: r.razmak });
            if ((c.uL || c.uD) && r.razmak < D + 0.1 && r.n) poruke.push(`U uglu treba bar ${mm(D) + 1} mm razmaka da letvice sa dva zida ne udare jedna u drugu.`);
            const mask = ut.map(u => ({ ...u, x0: u.x - M / 2, x1: u.x + M / 2, z0: u.z - M / 2, z1: u.z + M / 2 })).filter(u => u.x > va && u.x < vb && del.some(q => uDelu(q, [u.x, u.z])));
            for (const u of mask) { const q = del.find(q => uDelu(q, [u.x, u.z])), px = Math.max(va, Math.min(vb - M, u.x0)), pz = Math.max(q.z0, Math.min(q.z1 - M, u.z0));
                if (Math.abs(px - u.x0) > 0.1 || Math.abs(pz - u.z0) > 0.1) poruke.push(`Maskica utičnice je pomerena da stane (utičnica na ${mm(u.x)} mm).`);
                Object.assign(u, { x0: px, x1: px + M, z0: pz, z1: pz + M }); info.maskice.push(u); dodaj("maskica obloge", "oz:maskica", px, px + M, D, pz, pz + M, { levo: 1, desno: 1, gore: 1, dole: 1 }); }
            sredine = r.x.map(x => va + x + w / 2);
            for (const x of r.x) { const a = va + x, b = a + w, pod = del.filter(q => q.x0 < b - 0.05 && q.x1 > a + 0.05).sort((p, q) => p.x0 - q.x0); if (!pod.length) continue;
                const pokr = spoj(pod.map(q => [q.x0, q.x1])); if (pokr.length > 1 || pokr[0][0] > a + 0.1 || pokr[0][1] < b - 0.1) continue;   // letvica bi virila preko prozora ili nameštaja
                const xs = [...new Set(pod.map(q => q.x0).concat(a))].filter(v => v < b); let intv = null;                     // visina koja je slobodna preko cele širine letvice
                for (const v of xs) { const c2 = Math.max(a, v) + 0.06, l = pod.filter(q => q.x0 < c2 && q.x1 > c2).map(q => [q.z0, q.vrh ? 9999 : q.z1]); intv = intv ? intv.flatMap(([p, q]) => l.map(([r1, s1]) => [Math.max(p, r1), Math.min(q, s1)])).filter(([p, q]) => q > p) : l; }
                for (const m of mask) if (m.x0 < b - 0.05 && m.x1 > a + 0.05) intv = intv.flatMap(([p, q]) => (m.z1 <= p || m.z0 >= q ? [[p, q]] : [[p, m.z0], [m.z1, q]].filter(([u, v]) => v > u)));
                for (const [p, q] of intv) { const vrh = q > 9000, kl = st.visinaNa(a), kd = st.visinaNa(b), g1 = vrh ? Math.max(kl, kd) : q; if ((vrh ? Math.min(kl, kd) : q) - p < 5) continue;
                    dodaj("letvica obloge", "oz:letvice", a, b, D, p, g1, { levo: 1, desno: 1, gore: 1, dole: 1 }, vrh ? [kl, kd] : null); info.letvice.push([a, b, p, g1, vrh ? kl : g1, vrh ? kd : g1]); } }
        }
        const sirP = Math.max(...del.map(q => q.x1 - q.x0));
        for (const q of del) { const W1 = q.x1 - q.x0; if (W1 < 0.5) continue;
            const najm = Math.ceil(W1 / NAJ_SIR - 1e-9), n = let_ ? 0 : Math.max(najm, Number(s.brojPloca) > 1 ? Math.round(Number(s.brojPloca) * W1 / sirP) : 1), sp = let_ ? spojeviPodloge(q.x0, q.x1, sredine) : Array.from({ length: n - 1 }, (_, i) => q.x0 + W1 * (i + 1) / n), t = [q.x0, ...sp, q.x1];
            const kh = x => (q.kos ? q.kos.l + (q.kos.d - q.kos.l) * (x - q.x0) / W1 : q.z1);
            for (let i = 1; i < t.length; i++) { const prva = i === 1, zad = i === t.length - 1, str = { levo: prva ? q.lv : !let_, desno: zad ? q.dv : !let_, gore: vidnaV(q, q.z1, true), dole: vidnaV(q, q.z0, false) };   // spoj ploča bez letvica: obe ivice sa trakom; podloga samo vidne ivice
                const ks = q.kos ? [kh(t[i - 1]), kh(t[i])] : null, z1 = ks ? Math.max(...ks) : q.z1;
                dodaj(let_ ? "podloga obloge" : "ploča obloge", let_ ? "oz:podloga" : "oz:ploce", t[i - 1], t[i], 0, q.z0, z1, str, ks); info.ploce.push([t[i - 1], t[i], q.z0, z1, ks ? ks[0] : z1, ks ? ks[1] : z1]); } }
        info.izrezi = (info.izrezi || []).concat(ut.filter(u => del.some(q => uDelu(q, [u.x, u.z]))));
    }
    if (let_ && !info.letvice.length) poruke.push("Letvica je šira od slobodnog dela zida.");
    return el;
}
// spisak za majstora (PDF montaže i ekran): mere utičnica i razmak letvica, mm
export function napomeneObloge(elementi) {
    return elementi.filter(e => e.obloga).flatMap(e => { const i = e.obloga, ime = e.naziv, out = [];
        for (const r of i.razmaci) out.push(`${ime}: ${brLetvica(r.n)}, razmak ${String(Math.round(r.razmak * 100) / 10).replace(".", ",")} mm (od ${mm(r.od)} do ${mm(r.do)} mm od levog kraja zida).`);
        if ((i.izrezi || []).length) out.push(`${ime}: izrez za utičnice u ${i.tip === "letvice" ? "podlozi i maskici" : "ploči"}, sredina od levog kraja / od poda: ${i.izrezi.map(u => `${mm(u.x)} / ${mm(u.z)}`).join(", ")} mm.`);
        return [...out, ...i.poruke.map(t => `${ime}: ${t}`)]; });
}
// crtež zida spreda sa oblogom; naDeo(q): dodir na slobodan deo ga uključi / isključi
export function crtajOblogu(el, { boje = {}, naDeo = null } = {}) {
    const i = el.obloga, NS = "http://www.w3.org/2000/svg", { W, H0 } = i, m = Math.max(W, H0) * 0.09, f = Math.max(W, H0) * 0.038, svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `${-m * 1.5} ${-m * 0.5} ${W + m * 2} ${H0 + m * 2}`); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", el.naziv + ", pogled spreda");
    const e = (n, a, t) => { const x = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) x.setAttribute(k, v); if (t != null) x.textContent = t; svg.append(x); return x; }, y = v => H0 - v, sw = Math.max(W, H0) / 500;
    const pov = ([a, b, z0, , gl, gd], fill) => e("polygon", { points: `${a},${y(z0)} ${b},${y(z0)} ${b},${y(gd)} ${a},${y(gl)}`, fill, stroke: "#5b4630", "stroke-width": sw });
    e("rect", { x: 0, y: 0, width: W, height: H0, fill: "#eceae4", stroke: "#8a8f96", "stroke-width": sw * 2 });
    for (const q of i.ploce) pov(q, i.tip === "letvice" ? boje.podloga || "#f4f1ea" : boje.ploce || "#d2a964");
    for (const q of i.letvice) pov(q, boje.letvice || "#b48a55");
    for (const u of i.maskice) pov([u.x0, u.x1, u.z0, u.z1, u.z1, u.z1], boje.maskica || "#ffffff");
    for (const u of i.izrezi || []) { e("rect", { x: u.x - 4, y: y(u.z + 4), width: 8, height: 8, rx: 1, fill: "#fff", stroke: "#374151", "stroke-width": sw * 1.5 }); e("circle", { cx: u.x, cy: y(u.z), r: 2, fill: "#374151" }); }
    for (const q of i.namestaj) { const a = Math.max(0, q.x0), b = Math.min(W, q.x1); if (b > a) e("rect", { x: a, y: y(Math.min(H0, q.z1)), width: b - a, height: Math.max(0, Math.min(H0, q.z1) - Math.max(0, q.z0)), fill: "#cfd3d8", stroke: "#8a8f96", "stroke-width": sw }); }
    for (const q of i.pre) e("rect", { x: q.x0, y: y(Math.min(H0, q.z1)), width: q.x1 - q.x0, height: Math.min(H0, q.z1) - Math.max(0, q.z0), fill: "#cfe3ee", stroke: "#5b8db3", "stroke-width": sw * 1.5 });
    for (const q of i.svi) { const ima = i.delovi.includes(q); if (!ima) { e("rect", { x: q.x0, y: y(q.z1), width: q.x1 - q.x0, height: q.z1 - q.z0, fill: "none", stroke: "#d2322d", "stroke-width": sw * 2, "stroke-dasharray": `${sw * 8} ${sw * 6}` }); e("text", { x: (q.x0 + q.x1) / 2, y: y((q.z0 + q.z1) / 2), "font-size": f * 0.8, "text-anchor": "middle", fill: "#d2322d", "font-weight": 700 }, "bez obloge"); }
        if (naDeo) { const k = e("rect", { x: q.x0, y: y(q.z1), width: q.x1 - q.x0, height: q.z1 - q.z0, fill: "transparent", style: "cursor:pointer" }); k.addEventListener("click", () => naDeo(q)); } }
    const kota = (x1, y1, x2, y2, t, vert) => { e("line", { x1, y1, x2, y2, stroke: "#d2322d", "stroke-width": sw * 1.4 }); const c = sw * 7; for (const [a, b] of [[x1, y1], [x2, y2]]) e("line", vert ? { x1: a - c, y1: b, x2: a + c, y2: b, stroke: "#d2322d", "stroke-width": sw * 1.4 } : { x1: a, y1: b - c, x2: a, y2: b + c, stroke: "#d2322d", "stroke-width": sw * 1.4 });
        const mx = vert ? x1 - f * 0.4 : (x1 + x2) / 2, my = vert ? (y1 + y2) / 2 : y1 + f * 1.15; e("text", { x: mx, y: my, "font-size": f, "text-anchor": "middle", fill: "#d2322d", "font-weight": 700, ...(vert ? { transform: `rotate(-90 ${mx} ${my})` } : {}) }, t); };
    kota(0, H0 + m * 0.35, W, H0 + m * 0.35, `${mm(W)} mm`); kota(-m * 0.4, y(i.H), -m * 0.4, y(0), `${mm(i.H)} mm`, true);
    return svg;
}
// površina (m²) i traka (m) obloge po materijalu, za obračun kuhinje (garderober, TV set i uvučeni računaju iz ploča)
export function merilaObloge(elementi) {
    const o = {}; for (const e of elementi.filter(x => x.obloga || x.nizak)) for (const d of e.delovi) { const q = [...(d.mera || [d.box[1] - d.box[0], d.box[3] - d.box[2], d.box[5] - d.box[4]])].sort((a, b) => b - a), r = o[d.mat] = o[d.mat] || { m2: 0, kant: 0, kant242: 0 };
        r.m2 += q[0] * q[1] / 10000; for (const [s, v] of Object.entries(d.kant || {})) if (v) r[/42\b/.test(v) ? "kant242" : "kant"] += (s[0] === "d" ? q[0] : q[1]) / 100; }
    return o;
}
export const NAZIV_OZ = { "oz:letvice": "Obloga zida, letvice", "oz:podloga": "Obloga zida, podloga", "oz:maskica": "Obloga zida, maskice", "oz:ploce": "Obloga zida, ploče", ...Object.fromEntries([..."ABC"].flatMap(z => [["oz:nizL_" + z, `Letvice do plafona, zid ${z}`], ["oz:nizP_" + z, `Ploča na niskom zidu ${z}`]])) };
