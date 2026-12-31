// 3D prikaz za kupca: prava perspektiva, slike dezena, meke senke, zidovi, pod, prozori, uređaji, ručke i otvaranje vrata i fioka.
// Samo za gledanje – ništa ne menja u projektu, krojnoj listi ni ceni.
// Bez spoljnih biblioteka (radi i bez interneta). Ploče su iste kao u 3D pregledu (cm: x desno, y unazad, z gore).
import { svetloLed, birajLed } from "./ledboja.js";
import { lajsna3d } from "./diht.js";
const POPUP_OD_ZIDA = 14;                                                   // cm od zida do sredine pop-up šukoa, isto kao u plan.js
import { sarkeFriza } from "./grupe.js";
import { sektoriModela, izborDezena, slikaSaUredjaja, POLOZEN_GOD } from "./dezenkupca.js";
import { godS } from "./spoljni.js";
import { uredjaji as napraviUredjaje, MU } from "./uredjaji3d.js";
import { straneGrupe, normala, trouglovi, stranePloce, stablo, linijeOtvaranja, frontoviGrupe, otvaranjeFronta, brojSarki, mestaSarki } from "./pregled3d.js";

const sk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const zb = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const vek = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const jed = a => { const d = Math.hypot(...a) || 1; return a.map(v => v / d); };
const sredina = t => [0, 1, 2].map(i => t.reduce((s, q) => s + q[i], 0) / t.length);
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const SOBA = 420;                                                          // cm: koliko se zid nastavlja pored nameštaja
const SLIKA_CM = 80;                                                       // slika dezena prikazuje oko 80 cm ploče (kao na nacrtu)

// ---------- materijali koji nisu dezeni ----------
const platno2d = (w, h, crtaj) => { const c = document.createElement("canvas"); c.width = w; c.height = h; crtaj(c.getContext("2d"), w, h); return c; };
const slucajno = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const slikaPoda = () => platno2d(1024, 1024, (x, W, H) => {
    const r = slucajno(77), red = H / 8;
    for (let i = 0; i < 8; i++) { const pom = (i * 0.37 % 1) * W;
        for (let k = -1; k < 2; k++) { const x0 = pom + k * W * 0.75 - W * 0.4, t = 200 + r() * 13; x.fillStyle = `rgb(${t},${t * 0.885},${t * 0.75})`; x.fillRect(x0, i * red, W * 0.75, red);
            for (let g = 0; g < 46; g++) { x.fillStyle = `rgba(${110 + r() * 40},${84 + r() * 30},${56 + r() * 20},${0.03 + r() * 0.06})`; x.fillRect(x0 + r() * W * 0.5, i * red + r() * red, W * (0.1 + r() * 0.3), 1 + r() * 2); }
            x.fillStyle = "rgba(70,50,34,.55)"; x.fillRect(x0, i * red, 1.6, red); }
        x.fillStyle = "rgba(70,50,34,.55)"; x.fillRect(0, i * red, W, 1.6); }
});
const slikaPlocica = boja => platno2d(600, 400, (x, W, H) => {               // 30 × 10 cm, pomereno za pola
    x.fillStyle = "#cfcac1"; x.fillRect(0, 0, W, H); x.fillStyle = boja || "#f4f2ed";
    for (let i = 0; i < 2; i++) for (let k = -1; k < 2; k++) x.fillRect(k * W + (i ? W / 2 : 0) + 2, i * H / 2 + 2, W - 4, H / 2 - 4);
});
// 🔥 uključena ringla (korisnik 28.12.): klik na nju, pa pocrveni kao užareni krug
const RINGLE = mala => mala ? [[150, 130, 90], [150, 340, 72]] : [[150, 130, 92], [430, 130, 72], [150, 345, 72], [430, 345, 92]];
const slikaZara = () => platno2d(256, 256, x => { x.clearRect(0, 0, 256, 256); const g = x.createRadialGradient(128, 128, 4, 128, 128, 126); g.addColorStop(0, "rgba(255,70,24,.95)"); g.addColorStop(0.8, "rgba(236,34,10,.95)"); g.addColorStop(0.9, "rgba(200,20,6,.6)"); g.addColorStop(1, "rgba(160,10,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.strokeStyle = "rgba(255,150,70,.75)"; x.lineWidth = 3; for (let r = 16; r < 108; r += 11) { x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); } });
const slikaPloce = (mala, indukcija) => platno2d(mala ? 300 : 580, 510, (x, W, H) => {
    x.fillStyle = "#0b0c0e"; x.fillRect(0, 0, W, H); x.lineWidth = 3;
    const krug = ([a, b, r]) => { x.strokeStyle = indukcija ? "#8d9399" : "#a2543d"; x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); if (!indukcija) { x.lineWidth = 1.5; x.beginPath(); x.arc(a, b, r * 0.62, 0, 7); x.stroke(); x.lineWidth = 3; } else { x.beginPath(); x.moveTo(a - 9, b); x.lineTo(a + 9, b); x.moveTo(a, b - 9); x.lineTo(a, b + 9); x.stroke(); } };
    RINGLE(mala).forEach(krug);
    x.fillStyle = "#9aa0a6"; for (let i = 0; i < 6; i++) x.fillRect(W / 2 - 66 + i * 24, H - 34, 12, 4);
});
const MAT = {
    alu: { boja: "#b9bdc0", metal: 0.35, sjaj: 0.55 }, aluCrna: { boja: "#202224", metal: 0.3, sjaj: 0.5 },
    zid: { boja: "#d8d2c8" }, pod: { slika: slikaPoda, vel: [160, 160], ponovi: true, sjaj: 0.22, pod: true }, plocice: { slika: slikaPlocica, vel: [30, 20], ponovi: true, sjaj: 0.45 },
    sobna: { boja: "#ece7dd", sjaj: 0.3 }, siva: { boja: "#b9bcbf", sjaj: 0.2 }, crveno: { boja: "#c22a20", sjaj: 0.3 }, plavo: { boja: "#2166b8", sjaj: 0.3 }, okvir: { boja: "#f7f7f5", sjaj: 0.3 }, dan: { boja: "#e8f2fb", svetli: 1.25, dan: true }, celik: { boja: "#e2e4e5", metal: 0.6, sjaj: 0.7 }, hrom: { boja: "#dfe2e5", metal: 1, sjaj: 1 },
    korito: { boja: "#a9adb1", metal: 0.45, sjaj: 0.5 }, crnoStaklo: { boja: "#0c0e11", sjaj: 1 }, tamno: { boja: "#1b1d20", sjaj: 0.4 }, rucka: { boja: "#26282b", metal: 0.35, sjaj: 0.7 }, lampa: { boja: "#fff3d8", svetli: 1.6 }, plafon: { boja: "#efece6", plafon: true }, lajsna: { boja: "#f4f2ee", sjaj: 0.25 },
    staklo: { boja: "#d5e6ea", alfa: 0.2, sjaj: 1 }, stakloV: { boja: "#dfe9ec", alfa: 0.07, sjaj: 0.6 }, ogledalo: { boja: "#eef3f5", metal: 1, sjaj: 1 }, uredjaj: { boja: "#e9e9e7", sjaj: 0.45 }, hdf: { boja: "#f1efea" }, bez: { boja: "#e7e0d3" }, sifon: { boja: "#4a4d50", metal: 0.5, sjaj: 0.4 }
};

// zid ispred posmatrača se ne vidi; kratak izmeren deo (stub, niša) se sklanja zajedno sa zidom na kome stoji
const izaZida = (z, oko) => sk(zb(oko, z.P(0, 0, 0), -1), z.n) < 0, zidSkriven = (z, oko) => izaZida(z, oko) || (z.uz || []).some(v => izaZida(v, oko));
// ---------- scena ----------
// telo = { mat, v: [x, y, z, nx, ny, nz, u, v …], pokret, senka, zid }
function napraviScenu(podaci, { dezenZa = () => null, godPloce = null, prostor = null, plan = null, rucke = true, uredjaji = {}, uredjajiPlan = null, bojeZidova = null, ruckaMasine = null, detalji = false , odvod, projekat, push = false, ledBoja = null, diht = null } = {}) {
    const izModela = prostor && prostor.skica && prostor.skica.length ? prostor.skica : null, podModela = izModela ? Math.min(...izModela.map(z => z.P0[2])) : 0;   // prostor nacrtan u SketchUp-u
    const lista = stablo(podaci), vrhovi = lista.filter(g => g.nivo === 0), tela = [], pokreti = [], poMat = new Map();
    const dezenMat = d => { if (!poMat.has(d)) poMat.set(d, { dezen: d, boja: "#e7e0d3", sjaj: /gloss|sjaj|\bPG\b|\bHG\b|high/i.test(`${d.s} ${d.n}`) ? 0.9 : 0.16 }); return poMat.get(d); };
    const telo = (mat, ost = {}) => { const t = { mat, v: [], pokret: null, senka: true, ...ost }; tela.push(t); return t; };
    // LED traka u izabranoj boji (28.12.): isto svetli i sama traka i svetlo koje daje; bez izbora topla bela
    const LB = Array.isArray(ledBoja) && ledBoja.length === 3 ? ledBoja.map(v => Math.max(0, Math.min(1, Number(v) || 0))) : [1, 0.79, 0.5], matLed = { l: LB.map(v => 0.35 + 0.65 * v), svetli: 1.6, led: true };
    // lice sa slikom po stvarnoj meri: god ide po vektoru „god“
    const lice = (t, f, god = [0, 0, 1], uv = null, pom = [0, 0], uklopi = null) => {
        const n = normala(f); let g = god; if (Math.abs(sk(n, g)) > 0.8) g = Math.abs(n[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1];
        const b = jed(zb(g, n, -sk(g, n))), a = jed(vek(b, t.mat.url && t.zid && Math.abs(sk(n, t.zid.n)) > 0.9 ? t.zid.n : n)), [vu, vv] = t.mat.vel || [SLIKA_CM, SLIKA_CM], T = q => uv ? uv[f.indexOf(q)] : [sk(q, a) / vu + pom[0], sk(q, b) / vv + pom[1]];
        if (uklopi != null && !uv) { const l = f.map(q => sk(q, a) / vu), m = Math.min(...l), d = Math.max(...l) - m; if (d <= 1) pom = [uklopi * (1 - d) - m, pom[1]]; }   // slika se ne preslikava kao u ogledalu usred ploče
        for (const tr of trouglovi(f)) for (const q of tr) t.v.push(...q, ...n, ...T(q));
    };
    const kutija = (t, P, a0, a1, b0, b1, z0, z1, god) => {
        const q = (i, k, l) => P(i ? a1 : a0, k ? b1 : b0, l ? z1 : z0);
        for (const f of [[[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]]) lice(t, f.map(x => q(...x)), god);
        return t;
    };
    const cev = (t, put, r, N = 10) => {                                            // cev po putanji (slavina, ručka, šipka)
        const prst = put.map((p, i) => { const d = jed(zb(put[Math.min(i + 1, put.length - 1)], put[Math.max(i - 1, 0)], -1)), a = jed(vek(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), b = vek(d, a);
            return Array.from({ length: N }, (_, k) => { const u = k / N * Math.PI * 2, n = zb(a.map(v => v * Math.cos(u)), b, Math.sin(u)); return { p: zb(p, n, r), n }; }); });
        const d = q => t.v.push(...q.p, ...q.n, 0, 0);
        for (let i = 0; i + 1 < prst.length; i++) for (let k = 0; k < N; k++) { const m = (k + 1) % N, A = prst[i], B = prst[i + 1]; [A[k], A[m], B[m], A[k], B[m], B[k]].forEach(d); }
        for (const [l, s] of [[prst[0], put[0]], [prst[prst.length - 1], put[put.length - 1]]]) for (let k = 0; k < N; k++) { const n = jed(zb(l[k].p, s, -1)); [l[k], l[(k + 1) % N], { p: s, n }].forEach(d); }
        return t;
    };
    // oduzmi pravougaonike (otvori za prozore i sudoperu): vraća preostale pravougaonike
    const oduzmi = (r, rupe) => rupe.reduce((l, [a, b, c, d]) => l.flatMap(([x0, x1, y0, y1]) => {
        const p = Math.max(a, x0), q = Math.min(b, x1), s = Math.max(c, y0), t = Math.min(d, y1); if (p >= q || s >= t) return [[x0, x1, y0, y1]];
        return [[x0, p, y0, y1], [q, x1, y0, y1], [p, q, y0, s], [p, q, t, y1]].filter(([m, n, o, w]) => n - m > 0.02 && w - o > 0.02); }), [r]);

    const imaLice = g => g.ploce.some(x => x.vrsta === "front") || /otvoren/i.test(g.naziv || "");   // otvorena polica nema vrata, ali ima lice
    // koordinate elementa: a duž lica (sleva nadesno), b od zida ka posmatraču
    const okvirG = g => (a, b, z) => [g.u[0] * a + g.f[0] * b, g.u[1] * a + g.f[1] * b, z];
    const gornja = (c, z0) => gornjaV(c, z0, x => x.vrsta === "radna") || gornjaV(c, z0, x => { const t = x.p.flat().map(q => q[2]), z = Math.max(...t); return z - z0 > 40 && z - z0 < 90; });   // nema radne u listi: vodoravna ploča na visini radne
    const gornjaV = (c, z0, uslov) => podaci.ploce.filter(x => x.p && x.p[0] && uslov(x) && x.p[0] && Math.abs(normala(x.p[0])[2]) > 0.9).map(x => { const t = x.p.flat(), i = k => [Math.min(...t.map(q => q[k])), Math.max(...t.map(q => q[k]))], [x0, x1] = i(0), [y0, y1] = i(1), z = i(2)[1]; return { x, z, u: c[0] > x0 && c[0] < x1 && c[1] > y0 && c[1] < y1 }; }).filter(q => q.u && q.z > z0).sort((a, b) => a.z - b.z)[0] || null;
    const rupe = new Map();

    // ---------- uređaji ----------
    const lampe = [];                                                      // reflektori u plafonu i lampa aspiratora: [položaj, jačina]
    const zauzeto = [];                                                    // sudopera i ploča za kuvanje: tu ne staju detalji
    const oznake = [], oznaci = (naziv, tacka) => { if (!oznake.some(o => o.naziv === naziv && Math.hypot(...o.tacka.map((v, i) => v - tacka[i])) < 40)) oznake.push({ naziv, tacka }); };   // natpisi ugradnih elemenata na slici za ponudu
    const puno = [];                                                       // prostor koji zauzimaju uređaji: tu ne staju detalji
    const U = napraviUredjaje({ telo, kutija, cev, pokreti, oznaci, detalji, mesto: (P, a0, a1, b0, b1, z0, z1) => { const t = [P(a0, b0, z0), P(a1, b1, z1)]; puno.push([0, 1, 2].flatMap(i => [Math.min(t[0][i], t[1][i]), Math.max(t[0][i], t[1][i])])); } }), { rerna, mikrotalasna, frizider } = U;
    const ploca = (P, s, b, z, mala, ind) => { oznaci("Ploča za kuvanje", P(s, b + 25, z)); zauzeto.push({ c: P(s, b + 25, z), r: mala ? 28 : 37 });
        const w = mala ? 30 : 58, t = telo(MAT.crnoStaklo); kutija(t, P, s - w / 2, s + w / 2, b, b + 51, z, z + 0.5);
        const ringle = RINGLE(mala).map(([x, y, r]) => { const c = [s - w / 2 + x / (mala ? 300 : 580) * w, b + y / 10], R = r / 10, p = { vrsta: "voda", t: 0, cilj: 0, traje: 1.3 }; pokreti.push(p);
            lice(telo({ slika: slikaZara, vel: [1, 1], svetli: 1.15, alfa: 0.98, boja: "#ffffff", kljuc: "zar", zar: p }, { pokret: p, senka: false, vodaOd: 0 }), [P(c[0] - R, c[1] + R, z + 0.6), P(c[0] + R, c[1] + R, z + 0.6), P(c[0] + R, c[1] - R, z + 0.6), P(c[0] - R, c[1] - R, z + 0.6)], [0, 0, 1], [[0, 1], [1, 1], [1, 0], [0, 0]]); return { c: P(c[0], c[1], z), r: R + 1.5, p }; });
        lice(telo({ slika: () => slikaPloce(mala, ind), vel: [1, 1], sjaj: 0.9, kljuc: `ploca${mala}${ind}` }, { ringle }), [P(s - w / 2, b + 51, z + 0.53), P(s + w / 2, b + 51, z + 0.53), P(s + w / 2, b, z + 0.53), P(s - w / 2, b, z + 0.53)], [0, 0, 1], [[0, 1], [1, 1], [1, 0], [0, 0]]);
    };
    const sudopera = (P, u, f, s, w, b0, z, pl, podK = null) => { oznaci("Sudopera", P(s, b0 + 21, z)); zauzeto.push({ c: P(s, b0 + 18, z), r: w / 2 + 4, voda: true });
        const a0 = s - w / 2, a1 = s + w / 2, b1 = b0 + 42, dno = z - 17, voda = { vrsta: "voda", t: 0, cilj: 0 }, ob = telo(MAT.celik, { klik: voda }), k = telo(MAT.korito, { klik: voda }); pokreti.push(voda);
        if (!rupe.has(pl.x)) rupe.set(pl.x, []); rupe.get(pl.x).push({ c: P(s, (b0 + b1) / 2, z), u, f, w: w / 2 + 0.4, d: 21.4 });
        for (const [x0, x1, y0, y1] of [[a0 - 1.2, a1 + 1.2, b0 - 1.2, b0], [a0 - 1.2, a1 + 1.2, b1, b1 + 1.2], [a0 - 1.2, a0, b0, b1], [a1, a1 + 1.2, b0, b1]]) kutija(ob, P, x0, x1, y0, y1, z, z + 0.3);
        for (const [x0, x1] of w > 62 ? [[a0, s - 1], [s + 1, a1]] : [[a0, a1]]) {
            lice(k, [P(x0, b0, dno), P(x1, b0, dno), P(x1, b1, dno), P(x0, b1, dno)]); lice(k, [P(x0, b0, dno), P(x1, b0, dno), P(x1, b0, z), P(x0, b0, z)]); lice(k, [P(x0, b1, dno), P(x1, b1, dno), P(x1, b1, z), P(x0, b1, z)]);
            lice(k, [P(x0, b0, dno), P(x0, b1, dno), P(x0, b1, z), P(x0, b0, z)]); lice(k, [P(x1, b0, dno), P(x1, b1, dno), P(x1, b1, z), P(x1, b0, z)]);
            cev(telo(MAT.sifon, { klik: k.klik }), [P((x0 + x1) / 2, (b0 + b1) / 2, dno), P((x0 + x1) / 2, (b0 + b1) / 2, dno + 0.3)], 4); if (podK != null) U.sifon(P, (x0 + x1) / 2, (b0 + b1) / 2, dno, podK, b0 - 6);
        }
        if (w > 62) kutija(ob, P, s - 1, s + 1, b0, b1, z - 4, z + 0.3);
        const izl = w > 62 ? 9 : 0, h = telo(MAT.hrom, { klik: voda }), b = b0 - 3.2, luk = Array.from({ length: 9 }, (_, i) => { const q = Math.PI * i / 8, k = (1 - Math.cos(q)) / 2; return P(s + izl * k, b + 16 * k, z + 26 + 8 * Math.sin(q)); });   // dva korita: izliv je okrenut nad jedno, ne nad pregradu
        cev(h, [P(s, b, z), P(s, b, z + 1)], 2.5); cev(h, [P(s, b, z), P(s, b, z + 26), ...luk.slice(1), P(s + izl, b + 16, z + 20)], 1.1); cev(h, [P(s + 1, b, z + 6), P(s + 7, b, z + 8.5)], 0.6);
        // klik na sudoperu ili slavinu: teče voda (28.12.)
        const vm = { boja: "#bfe3f2", alfa: 0.55, sjaj: 1 }, mlaz = telo(vm, { pokret: voda, senka: false, vodaOd: z + 20 }), n = 14; cev(mlaz, Array.from({ length: n + 1 }, (_, i) => P(s + izl + 0.12 * Math.sin(i * 1.9), b + 16 + 0.12 * Math.cos(i * 2.3), z + 20 - (z + 20 - dno - 1.2) * i / n)), 0.75, 12);
        const [k0, k1] = w > 62 ? [s + 1, a1] : [a0, a1]; lice(telo(vm, { pokret: voda, senka: false, vodaOd: dno }), [P(k0 + 0.1, b0 + 0.1, dno + 1.2), P(k1 - 0.1, b0 + 0.1, dno + 1.2), P(k1 - 0.1, b1 - 0.1, dno + 1.2), P(k0 + 0.1, b1 - 0.1, dno + 1.2)]);
        const kr = telo({ boja: "#ffffff", alfa: 0.75, sjaj: 0.6 }, { pokret: voda, senka: false, vodaOd: dno }); for (const r of [1.7, 3.2, 5]) for (let i = 0; i < 20; i++) { const u = i / 20 * Math.PI * 2, v = (i + 1) / 20 * Math.PI * 2, q = (g, d) => P(s + izl + Math.cos(g) * d, b + 16 + Math.sin(g) * d, dno + 1.3); lice(kr, [q(u, r - 0.18), q(v, r - 0.18), q(v, r + 0.18), q(u, r + 0.18)]); }
    };
    // izabran model (30.12.): spoljna mera, korita, oceđivač i boja; q = e.sudX, x0 = leva ivica u koordinatama elementa
    const sudoperaM = (P, u, f, x0, b0, z, pl, q, podK) => { const w = q.w, d = q.d, b1 = b0 + d, s = x0 + w / 2, sB = b0 + d / 2, dno = z - 19; oznaci("Sudopera", P(s, sB, z)); zauzeto.push({ c: P(s, sB, z), r: w / 2 + 4, voda: true });
        const voda = { vrsta: "voda", t: 0, cilj: 0 }, vel = q.mat ? { sjaj: 0.22 } : { metal: 0.55, sjaj: 0.65 }, tam = "#" + [1, 3, 5].map(i => Math.round(parseInt(q.boja.slice(i, i + 2), 16) * 0.82).toString(16).padStart(2, "0")).join(""), ob = telo({ boja: q.boja, ...vel }, { klik: voda }), kM = telo({ boja: tam, ...vel }, { klik: voda }); pokreti.push(voda);
        const rp = rupe.get(pl.x) || rupe.set(pl.x, []).get(pl.x), rupa = (a0, a1, c0, c1) => rp.push({ c: P((a0 + a1) / 2, (c0 + c1) / 2, z), u, f, w: (a1 - a0) / 2, d: (c1 - c0) / 2 }), vrh = q.pod ? z - 3.8 : z + 0.3, K = q.k.map(([a, b]) => [x0 + a, x0 + b]), y0 = b0 + (q.pod ? 1.5 : 7), y1 = b1 - (q.pod ? 1.5 : 4);
        if (q.fi) { const R = w / 2 - 0.4, r = (K[0][1] - K[0][0]) / 2, N = 40, t = (R0, i) => [s + Math.cos(i / N * Math.PI * 2) * R0, sB + Math.sin(i / N * Math.PI * 2) * R0];
            for (let i = 0; i < 24; i++) { const a = -r + 2 * r * i / 24, b = a + r / 12, h = Math.sqrt(Math.max(0, r * r - Math.min(a * a, b * b) * (a * b < 0 ? 0 : 1))); rupa(s + a, s + b, sB - h, sB + h); }
            for (let i = 0; i < N; i++) { const a = t(R, i), b = t(R, i + 1), c = t(r, i + 1), e = t(r, i); lice(ob, [P(...a, z + 0.4), P(...b, z + 0.4), P(...c, z + 0.4), P(...e, z + 0.4)]); lice(ob, [P(...a, z), P(...b, z), P(...b, z + 0.4), P(...a, z + 0.4)]); lice(kM, [P(...e, dno), P(...c, dno), P(...c, z + 0.4), P(...e, z + 0.4)]); lice(kM, [P(s, sB, dno), P(...e, dno), P(...c, dno)]); } }
        else { if (q.pod) for (const [a, b] of K) rupa(a, b, y0, y1); else { rupa(x0 + 0.5, x0 + w - 0.5, b0 + 0.5, b1 - 0.5);
                const g = [x0, ...K.flat(), x0 + w]; kutija(ob, P, x0, x0 + w, b0, y0, z - 0.2, vrh); kutija(ob, P, x0, x0 + w, y1, b1, z - 0.2, vrh); for (let i = 0; i < g.length; i += 2) kutija(ob, P, g[i], g[i + 1], y0, y1, z - 0.2, vrh);
                for (const [a, b] of [[x0, K[0][0]], [K[K.length - 1][1], x0 + w]]) if (b - a > 14) for (let v = a + 4; v < b - 3; v += 3.2) kutija(kM, P, v, v + 0.9, y0 + 2, y1 - 2, vrh, vrh + 0.12); }
            for (const [a, b] of K) { lice(kM, [P(a, y0, dno), P(b, y0, dno), P(b, y1, dno), P(a, y1, dno)]); lice(kM, [P(a, y0, dno), P(b, y0, dno), P(b, y0, vrh), P(a, y0, vrh)]); lice(kM, [P(a, y1, dno), P(b, y1, dno), P(b, y1, vrh), P(a, y1, vrh)]); lice(kM, [P(a, y0, dno), P(a, y1, dno), P(a, y1, vrh), P(a, y0, vrh)]); lice(kM, [P(b, y0, dno), P(b, y1, dno), P(b, y1, vrh), P(b, y0, vrh)]); } }
        for (const [a, b] of K) { cev(telo(MAT.sifon, { klik: voda }), [P((a + b) / 2, sB + 1, dno), P((a + b) / 2, sB + 1, dno + 0.3)], 4); if (podK != null) U.sifon(P, (a + b) / 2, sB + 1, dno, podK, b0); }
        const c = (K[0][0] + K[0][1]) / 2, h = telo(MAT.hrom, { klik: voda }), b = q.fi || q.pod ? b0 - 1.5 : b0 + 3.4, iz = Math.max(16, y0 + 9 - b), luk = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * i / 8; return P(c, b + iz * (1 - Math.cos(a)) / 2, z + 26 + 8 * Math.sin(a)); });
        cev(h, [P(c, b, z), P(c, b, z + 1.2)], 2.5); cev(h, [P(c, b, z), P(c, b, z + 26), ...luk.slice(1), P(c, b + iz, z + 20)], 1.1); cev(h, [P(c + 1, b, z + 6), P(c + 7, b, z + 8.5)], 0.6);
        const vm = { boja: "#bfe3f2", alfa: 0.55, sjaj: 1 }; cev(telo(vm, { pokret: voda, senka: false, vodaOd: z + 20 }), Array.from({ length: 15 }, (_, i) => P(c, b + iz, z + 20 - (z + 20 - dno - 1.2) * i / 14)), 0.75, 12); if (!q.fi) lice(telo(vm, { pokret: voda, senka: false, vodaOd: dno }), [P(K[0][0] + 0.1, y0 + 0.1, dno + 1.2), P(K[0][1] - 0.1, y0 + 0.1, dno + 1.2), P(K[0][1] - 0.1, y1 - 0.1, dno + 1.2), P(K[0][0] + 0.1, y1 - 0.1, dno + 1.2)]);
    };
    const aspirator = (P, a0, a1, b0, b1, z) => { oznaci("Aspirator", P((a0 + a1) / 2, b1, z - 2)); const o1 = P(0, 1, 0), o0 = P(0, 0, 0), p = { vrsta: "fioka", smer: jed(zb(o1, o0, -1)), duz: 20, t: 0, cilj: 0, asp: [P(a0, b1, z), P(a1, b1, z)] }; pokreti.push(p);   // klik: izvuče se, otvore se i vrata iznad (cev)
        kutija(telo(MAT.celik, { klik: p }), P, a0 + 0.3, a1 - 0.3, b0 + 2, b1, z - 3.6, z - 0.1); kutija(telo(MAT.celik, { pokret: p }), P, a0 + 0.3, a1 - 0.3, b1, b1 + 1.6, z - 3.6, z + 1.2); kutija(telo(MAT.tamno, { pokret: p }), P, a0 + 1.5, a1 - 1.5, b1 - 20.5, b1, z - 3, z - 2.4); for (const q of [0.27, 0.73]) { const a = a0 + (a1 - a0) * q, w = (a1 - a0) * 0.2, f = telo(MAT.uredjaj, { pokret: p }); for (let i = 0; i < 7; i++) kutija(f, P, a - w, a + w, b1 - 18 + i * 2.4, b1 - 16.8 + i * 2.4, z - 3.15, z - 3); }
        for (const q of [0.3, 0.7]) { const a = a0 + (a1 - a0) * q; kutija(telo(MAT.lampa), P, a - 3, a + 3, b1 - 8, b1 - 4, z - 3.75, z - 3.6); } };
    // samostojeći frižider popuni svoju nišu (korisnik 28.12.): po 5 mm sa strane i 30 mm iznad, prema stvarnim pločama oko njega
    const uNisu = (P, x0, x1, e, sarke) => { const o = P(0, 0, 0), u = jed(zb(P(1, 0, 0), o, -1)), f = jed(zb(P(0, 1, 0), o, -1)), c = (x0 + x1) / 2, pod = o[2]; let L = x0, D = x1, V = 1e9;
        for (const x of podaci.ploce) { if (!x.p || !x.p[0]) continue; const t = x.p.flat().map(q => zb(q, o, -1)), op = v => { const l = t.map(q => sk(q, v)); return [Math.min(...l), Math.max(...l)]; }, [a, b] = op(u), [m, n] = op(f), [z, w] = op([0, 0, 1]); if (n < 15 || m > 55 || b < x0 - 1 || a > x1 + 1) continue;
            if (z < 60 && w > 120 && b - a < 6) { if ((a + b) / 2 < c) L = Math.max(L, b); else D = Math.min(D, a); } else if (z > 120 && a < c + 5 && b > c - 5) V = Math.min(V, z); }
        const w = Math.max(45, Math.min(100, D - L - 1)), v = V < 240 ? V - 3 : Number(e && e.frizVisina) || 186, m = (L + D) / 2; frizider(P, m - w / 2, m + w / 2, 3, Math.max(53, Math.min(83, (Number(e && e.frizDubina) || 65) + 1)), Math.max(80, v), sarke); };
    // zid po ključu (A, B, C): iz rasporeda aplikacije ili iz prostora koji je aplikacija poslala u SketchUp
    const zidT = z => (a, b, v) => [z.pocetak[0] + z.pravac[0] * a + z.normala[0] * b, -(z.pocetak[1] + z.pravac[1] * a + z.normala[1] * b), v];
    const zidPo = k => { if (izModela) { const z = izModela.find(q => q.kljuc === k); return z ? (a, b, v) => [0, 1, 2].map(i => z.P0[i] + z.u[i] * a + z.n[i] * b + (i === 2 ? v : 0)) : null; }
        const w = prostor && prostor.zidovi && prostor.zidovi.find(q => q.kljuc === k); return w && w.pocetak ? zidT(w) : null; };
    // sudopera: element sa „sudoper“ u nazivu; inače položaj iz aplikacije, pa donji element ispod prozora (2 vrata, 55–105 cm)
    const sredG = g => [0, 1].map(i => g.u[i] * (g.ok[0] + g.ok[1]) / 2 + g.f[i] * (g.ok[2] + g.ok[3]) / 2);
    let sudoperaG = null, sudE = null;
    // sudopera u slepom uglu (28.12.): korito je na strani vrata, a slepi deo ostaje slobodan
    const uUgluSud = (g, e) => { if (!(e && e.hasSink && (e.ugao || /slep|ugaon/i.test(g.naziv || "")))) return null; const [a0, a1] = g.ok, desno = e.slepoDesno !== false, vid = a1 - a0 - (e.slepoCm || 60), w = Math.min(a1 - a0 - 12, vid >= 80 ? 76 : 56); return { w, s: desno ? a0 + 6 + w / 2 : a1 - 6 - w / 2, v0: desno ? a0 : a1 - vid, v1: desno ? a0 + vid : a1 }; };
    if (!vrhovi.some(g => /sudoper/i.test(g.naziv || "")) && uredjaji.sudopera !== "ne") {
        const dno0 = Math.min(...podaci.ploce.flatMap(x => (x.p || []).flat().map(q => q[2]))), donji = vrhovi.filter(g => g.ok[4] - dno0 < 25 && g.ok[5] - g.ok[4] > 55 && g.ok[5] - g.ok[4] < 100 && g.ok[1] - g.ok[0] > 54 && g.ok[1] - g.ok[0] < 106 && g.ok[3] - g.ok[2] > 45 && !/rern|plo[čc]|ma[sš]in|fiok|ugao|ugaon|slep/i.test(g.naziv || "") && g.ploce.some(x => x.vrsta === "front"));
        const tac = []; if (uredjajiPlan) for (const z of uredjajiPlan.zidovi || []) { const P = zidPo(z.kljuc); if (P) for (const e of z.donjiRed || []) if (e.hasSink) { const t = P(e.x + e.sirina / 2, 30, 0); tac.push(t); if (e.ugao) { const g = vrhovi.filter(g => /slep|ugaon/i.test(g.naziv || "") && g.ok[4] - dno0 < 25 && g.ok[5] - g.ok[4] < 100).map(g => [g, Math.hypot(sredG(g)[0] - t[0], sredG(g)[1] - t[1])]).filter(q => q[1] < 60).sort((a, b) => a[1] - b[1])[0]; if (g) { sudoperaG = g[0]; sudE = e; } } } }
        if (!tac.length && izModela) for (const z of izModela) for (const o of z.otvori || []) if (o.z0 > 60) tac.push([0, 1].map(i => z.P0[i] + z.u[i] * (o.x0 + o.x1) / 2 + z.n[i] * 30));
        const bl = (g, t) => Math.hypot(sredG(g)[0] - t[0], sredG(g)[1] - t[1]);
        if (tac.length && !sudoperaG) sudoperaG = donji.map(g => [g, Math.min(...tac.map(t => bl(g, t)))]).filter(([, d]) => d < 90).sort((a, b) => a[1] - b[1]).map(([g]) => g)[0] || null;
        if (!sudoperaG && uredjaji.sudopera === "da") sudoperaG = [...donji].sort((a, b) => (b.ok[1] - b.ok[0]) - (a.ok[1] - a.ok[0]))[0] || null;
    }
    const og = plan && plan.opcije || uredjaji, jeMala = og.ploca === "mala", ind = og.plocaTip !== "obicna", planEl = new Map(); let imaPlocu = false;
    if (plan) for (const z of plan.zidovi || []) (z.donjiRed || []).forEach((e, i) => planEl.set(`${z.kljuc}:d:${i}`, e));
    // pod: iz prostora; u SketchUp modelu bez zidova je pod na nuli i kad je namještaj odignut na nogice (28.12.)
    const najmZ = Math.min(...podaci.ploce.flatMap(x => (x.p || []).flat().map(q => q[2]))), najnize = izModela ? podModela : prostor && prostor.zidovi || najmZ > 2.9 && najmZ < 20.1 ? 0 : najmZ;
    // nogice ispod svakog dna koje je 30–200 mm od poda, a ispod njega nema druge ploče
    { const vod = podaci.ploce.filter(x => x.p && x.p[0] && x.p[0].length > 2).map(x => { const t = x.p.flat(), i = k => [Math.min(...t.map(q => q[k])), Math.max(...t.map(q => q[k]))]; return { x, o: [i(0), i(1), i(2)], v: Math.abs(normala(x.p[0])[2]) > 0.9 }; }), uObl = (a, F) => { let r = false; for (let i = 0, j = F.length - 1; i < F.length; j = i++) if ((F[i][1] > a[1]) !== (F[j][1] > a[1]) && a[0] < (F[j][0] - F[i][0]) * (a[1] - F[i][1]) / (F[j][1] - F[i][1]) + F[i][0]) r = !r; return r; };
        for (const { x, o, v } of vod) { const h = o[2][0] - najnize; if (!v || h < 2.9 || h > 20.1 || o[0][1] - o[0][0] < 12 || o[1][1] - o[1][0] < 12 || /^radna$/.test(x.vrsta)) continue; const F = x.p[0].map(q => [q[0], q[1]]), osa = k => { const [m, n] = o[k], L = n - m, u = Math.min(L > 40 ? 6 : 3.5, L / 4), b = L > 90 ? Math.ceil(L / 80) : 1; return Array.from({ length: b + 1 }, (_, i) => m + u + (L - 2 * u) * i / b); };
            for (const a of osa(0)) for (const b of osa(1)) if (uObl([a, b], F) && !vod.some(q => q.x !== x && q.o[2][0] < o[2][0] - 1 && a > q.o[0][0] - 1 && a < q.o[0][1] + 1 && b > q.o[1][0] - 1 && b < q.o[1][1] + 1)) { cev(telo(MAT.tamno), [[a, b, najnize], [a, b, najnize + 0.6]], 2.4, 16); cev(telo(MAT.tamno), [[a, b, najnize + 0.6], [a, b, o[2][0]]], 1.7, 16); } } }
    const naRadnu = (g, b) => { const P = okvirG(g), s = (g.ok[0] + g.ok[1]) / 2; return gornja(P(s, g.ok[2] + b, 0), g.ok[4] + 20); };
    const led = [];                                                        // LED trake: [početak, kraj]
    const popupi = [];                                                     // pop-up šuko iznad izabranog korpusa (30.12.)
    const korita = [];                                                     // elementi sudopere: kanta i pop-up šuko idu uz njih
    for (const g of lista) {
        const P = okvirG(g), [a0, a1, b0, b1, z0, z1] = g.ok, n = g.naziv || "", e = g.el && planEl.get(g.el.kljuc), W = a1 - a0, s = (a0 + a1) / 2, bf = g.ploce.some(x => x.vrsta === "front") ? b1 : b1 + 2;
        if (g.ploce.length < 2 && !e) continue;
        const uu = uUgluSud(g, e && e.hasSink ? e : g === sudoperaG ? sudE : null);
        if (e && e.popupX) { const r = naRadnu(g, POPUP_OD_ZIDA); if (r) popupi.push({ P, a: a0 + e.popupX.x - e.x, b: b0 + POPUP_OD_ZIDA, z: r.z }); }
        if ((/sudoper/i.test(n) || g === sudoperaG || uu) && W > 35 && b1 - b0 > 45) { const qS = (e && e.hasSink ? e : sudE || {}).sudX, eS = e && e.hasSink ? e : sudE, qk = qS && qS.k ? qS : null, xS = qS ? a0 + qS.x - eS.x : 0, sk0 = qS ? xS + qS.w / 2 : uu ? uu.s : s, ws = qS ? qS.w : uu ? uu.w : Math.min(W - 10, 76), r = uu ? gornja(P(sk0, b0 + 30, 0), z0 + 20) || naRadnu(g, 30) : naRadnu(g, 30);
            if (r) { if (qk) sudoperaM(P, g.u, g.f, xS, b0 + (qk.pod || qk.fi ? 8 : 5), r.z, r, qk, z0 + 1.8); else sudopera(P, g.u, g.f, sk0, ws, b0 + 9.5, r.z, r, z0 + 1.8); korita.push({ g, P, z: r.z, x: r.x, s: sk0, w: ws, b0, e: e || sudE, a0: uu ? uu.v0 : a0, a1: uu ? uu.v1 : a1 });
                if (uu || qS) for (const a of [sk0 - ws / 2, sk0 + ws / 2]) { const d = gornja(P(a, b0 + 30, 0), z0 + 20), rp = rupe.get(r.x); if (d && d.x !== r.x && Math.abs(d.z - r.z) < 1) { if (!rupe.has(d.x)) rupe.set(d.x, []); rupe.get(d.x).push(...(qk ? rp : rp.slice(-1))); } } } }
        if (/korpus za (ugradn|niše)/i.test(n)) {                            // niše stuba odozdo nagore, visina po pregradama
            const l = /niše:/i.test(n) ? n.split(/niše:/i)[1].split("+").map(t => t.trim()) : [/rern/i.test(n) && "rerna", /mikro/i.test(n) && "mikrotalasna"].filter(Boolean);
            const pr = g.ploce.filter(x => x.vrsta !== "front" && x.p && x.p[0] && Math.abs(normala(x.p[0])[2]) > 0.9).map(x => { const t = x.p.flat().map(q => q[2]), u = x.p.flat().map(q => sk(q, g.u)); return [Math.min(...t), Math.max(...t), Math.max(...u) - Math.min(...u)]; }).filter(q => q[1] - q[0] < 5 && q[2] > W * 0.7).sort((a, b) => a[0] - b[0]), otv = []; for (let i = 0; i + 1 < pr.length; i++) if (pr[i + 1][0] - pr[i][1] > 9) otv.push([pr[i][1], pr[i + 1][0]]);
            if (otv.length < l.length) { let z = z0 + 1.8; otv.length = 0; for (const t of l) { const v = t === "rerna" ? 59.5 : l.indexOf(t) === l.length - 1 ? z1 - 1.8 - z : 45.5; otv.push([z, z + v]); z += v + 1.8; } }
            l.forEach((t, i) => { const [d, v] = otv[i], A = a0 + 1.8, B = a1 - 1.8; if (v - d < 9) return; (/mikro/i.test(t) ? mikrotalasna : /kaf/i.test(t) ? U.kafa : /grejn/i.test(t) ? U.grejna : rerna)(P, A, B, bf, d, v); });
        } else if (/rern/i.test(n) && !/^stub|visokar/i.test(n) && z1 - z0 > 62 && z1 < 115 && !g.ploce.some(x => x.vrsta === "front" && Math.max(...x.p.flat().map(q => q[2])) > z1 - 40)) rerna(P, a0, a1, bf, z1 - 59.5 - (e && e.nadRernom || 0), z1 - (e && e.nadRernom || 0));
        if (e ? e.ploca || e.plocaX : !plan && !imaPlocu && W > 35 && (/ploč/i.test(n) && !/radn/i.test(n) || /rern/i.test(n) && !/stub|visokar|korpus za/i.test(n))) {
            const r = naRadnu(g, e && e.plocaX ? b1 - b0 - 30 : 30), w = jeMala ? 30 : 58; if (r) { imaPlocu = true; ploca(P, e && e.plocaX ? a0 + e.plocaX.x - e.x + w / 2 : e && e.plocaStrana ? e.plocaStrana === "levo" ? a0 + e.plocaOdIvice + w / 2 : a1 - e.plocaOdIvice - w / 2 : s, e && e.plocaX ? b1 - 54 : Math.max(b0 + 5, Math.min(b0 + 7, b1 - 54)), r.z, jeMala, ind); }
        }
        if (/za aspirator/i.test(n)) { aspirator(P, a0, a1, b0, b1, z0); lampe.push({ p: P(s, b1 - 6, z0 - 4), jac: 0.16, asp: true }); }
        if (og.led !== false && /^(?!.*maska).*\bvitrina/i.test(n) && !(e && e.led === false)) { kutija(telo(matLed, { senka: false }), P, a1 - 2.6, a1 - 1.9, b1 - 5, b1 - 3.8, z0 + 2.2, z1 - 2.2); led.push([P(a1 - 4, b1 - 6, z0 + 6), P(a1 - 4, b1 - 6, z1 - 6)]); }   // uspravna LED traka desno u vitrini
        if (og.led !== false && g.nivo === 0 && z0 - najnize > 120 && z0 - najnize < 175 && W > 20 && imaLice(g)) { kutija(telo(MAT.celik, { senka: false }), P, a0 + 0.2, a1 - 0.2, b0 + 0.1, b0 + 1.7, z0 - 1.7, z0); const l = telo(matLed, { senka: false }), q = (a, b, z) => P(a, b0 + b, z0 + z);
            lice(l, [q(a0 + 0.3, 0.15, -1.85), q(a1 - 0.3, 0.15, -1.85), q(a1 - 0.3, 1.85, -0.15), q(a0 + 0.3, 1.85, -0.15)]); lice(l, [q(a0 + 0.3, 0.15, -1.75), q(a1 - 0.3, 0.15, -1.75), q(a1 - 0.3, 0.15, -1.85), q(a0 + 0.3, 0.15, -1.85)]);
            led.push([P(a0 + 1, b0 + 4, z0 - 2.2), P(a1 - 1, b0 + 4, z0 - 2.2)]); }   // LED profil u uglu između pločica i dna visećih (korisnik 28.12.), svetli koso na zid i radnu ploču
        if (g.nivo === 0 && /fri[zž]id/i.test(n) && !g.ploce.some(x => x.vrsta === "front") && W > 50 && !uredjajiPlan && !(plan && (plan.zidovi || []).some(z => (z.donjiRed || []).some(q => q.prazno && /frižider/i.test(q.naziv || ""))))) { const o = okvirG(g); uNisu((a, b, z) => o(a, b0 + b, najnize + z), a0, a1, null, g.sarkeF); }   // niša frižidera iz SketchUp-a
        for (const q of (g.el && g.el.info && g.el.info.sipke) || []) if (g.nivo === 0) { const d = Math.min(q.duzina, W - 3.6), ls = q.x != null ? a0 + q.x : q.duzina < W - 8 ? a0 + 1.8 : s - d / 2; cev(telo(MAT.hrom), [P(ls, b0 + 28, q.z), P(ls + d, b0 + 28, q.z)], 1.3); }
    }
    // samostojeći uređaji iz rasporeda (nemaju ploče)
    const planU = plan || uredjajiPlan;
    if (planU && (izModela || prostor && prostor.zidovi)) for (const z of planU.zidovi || []) { const P = zidPo(z.kljuc); if (!P) continue;
        for (const e of z.donjiRed || []) { const x0 = e.x + 0.5, x1 = e.x + e.sirina - 0.5, c = (x0 + x1) / 2;
            if (e.masina && !e.samostojeca) oznaci(e.uredjajNaziv || "Mašina za sudove", P((x0 + x1) / 2, 58, 45));
            if (e.sporet) { U.ljuska(MAT.uredjaj, P, x0, x1, 3, 57.9, 1, 85, 0.6); kutija(telo(MAT.uredjaj), P, x0 + 0.3, x1 - 0.3, 58, 60, 2, 13.6); U.drska(P, c - 14, c + 14, 62.6, 10.5, null); rerna(P, x0, x1, 60, 14, 84); ploca(P, c, 5, 85, false, ind); }
            else if (e.prazno && /frižider/i.test(e.naziv || "")) uNisu(P, e.x, e.x + e.sirina, e, e.sarke || sarkeFriza(planU.zidovi, z, e));
            else if (e.masina && e.samostojeca) { oznaci("Mašina za sudove", P(c, 60, 45)); U.ljuska(MAT.uredjaj, P, x0, x1, 3, 57.8, 1, 85, 0.6); const v = U.naDole(P, 60, 9, { a0: x0, a1: x1, z0: 9, z1: 84 }), m = { pokret: v }; kutija(telo(MAT.uredjaj, m), P, x0 + 0.2, x1 - 0.2, 57.9, 60, 9, 84); kutija(telo(MAT.tamno, m), P, x0 + 2, x1 - 2, 60, 60.2, 76, 81); for (let i = 0; i < 4; i++) kutija(telo(MU.plavo, m), P, c + 6 + i * 3, c + 7.4 + i * 3, 60.2, 60.25, 78, 79.2); U.drska(P, x0 + 12, x1 - 12, 62.7, 72, v); U.masina(P, x0 + 0.6, x1 - 0.6, 3.6, 57.8, 1.6, 84.2, v); }
        } }

    // ---------- vrata i fioke koje se otvaraju ----------
    const poPloci = new Map(), fiokaG = g => g && /fiok/i.test(g.naziv || "") && g.nivo > 0;
    const bezRucki = new Set(podaci.grupe.filter(g => g.bezRucki).map(g => g.id));   // zajednički prikaz: projekti bez ručica
    const saFrontom = [];                                                  // [element, front, pokret]: iza ovih frontova ide uređaj
    const pokretFioke = new Map(); for (const g of lista) if (fiokaG(g)) { const p = { vrsta: "fioka", smer: g.f, duz: 40, t: 0, cilj: 0 }; pokreti.push(p); pokretFioke.set(g, p); for (const x of g.ploce) poPloci.set(x, p); }
    for (const g of vrhovi.flatMap(straneGrupe)) {
        const F = frontoviGrupe(g);
        const P = okvirG(g), gore = g.ok[4] > 110, spojene = new Map();
        for (const q of F) {
            const kv = q.x.src && q.x.src.kos;                 // kosa vrata ispod kosine: par i kad visine nisu iste; jedna vrata imaju šarke na višoj strani
            const W = q.a1 - q.a0, H = kv ? Math.min(kv[1] - kv[0], kv[3] - kv[2]) : q.z1 - q.z0, n = `${q.x.naziv} ${g.naziv}`, fp = poPloci.get(q.x), vf = /\bVF\b|vertikalna fioka/i.test(q.x.naziv);
            let p = fp, r = null; const sr = (q.a0 + q.a1) / 2, dr = Math.min(32, W * 0.4) / 2;
            if (/klizn/i.test(q.x.naziv)) { const kr = F.filter(e => /klizn/i.test(e.x.naziv)).sort((a, b) => a.a0 - b.a0), sve = kr.map(e => Number((e.x.naziv.match(/(\d+)/) || [])[1]) || 1), j = kr.indexOf(q); let od = j, kraj = j; while (od > 0 && sve[od] > sve[od - 1]) od--; while (kraj < kr.length - 1 && sve[kraj + 1] > sve[kraj]) kraj++; const i = j - od, n1 = kraj - od; p = { vrsta: "klizno", krila: kr[od], svi: i % 2 === 0 && i < n1, smer: g.u.map(v => v * (i % 2 || i === n1 ? -1 : 1)), duz: W - 6, t: 0, cilj: 0 }; pokreti.push(p); poPloci.set(q.x, p); spojene.set(q, null); continue; }   // krilo ide iza ili ispred susednog, nikad van garderobera
            if (vf && !p) { p = { vrsta: "fioka", smer: g.f, duz: 42, t: 0, cilj: 0 }; pokreti.push(p); for (const x of g.ploce) if (/^VF/i.test(x.naziv) && !/maska|korpus|ploča|leđ|stranic/i.test(x.naziv)) poPloci.set(x, p); poPloci.set(q.x, p); }
            if (!p) {
                const o = otvaranjeFronta(q, F, g), obrt = (O, osa, ugao, ost = {}) => ({ vrsta: "obrt", o: O, osa, ugao, t: 0, cilj: 0, ...ost });   // svi se okreću ka napred (ka posmatraču)
                if (o === "fioka") p = { vrsta: "fioka", smer: g.f, duz: 40, t: 0, cilj: 0 };
                else if (o === "masina") p = obrt(P(0, q.b1, q.z0), g.u, 1.45, { masina: true });
                else if (o === "klapna") p = obrt(P(0, q.b1, q.z1), g.u, -1.4, { klapna: true });
                else p = obrt(P(o === "desno" ? q.a1 : q.a0, q.b1, 0), [0, 0, 1], o === "desno" ? 1.75 : -1.75, { desno: o === "desno" });
                if (p.vrsta === "obrt") {                                    // šarke: čašica u vratima (ide sa vratima), ruka i pločica na korpusu
                    const usp = p.osa[2] > 0.5, H0 = usp ? q.z1 - q.z0 : W, Hs = usp && kv ? (p.desno ? kv[3] : kv[1]) - q.z0 : H0, zn = p.desno ? -1 : 1, bk = q.b0;
                    for (const m of mestaSarki(Hs, usp ? brojSarki(Hs) : 2)) {
                        const C = usp ? (r, d, h) => P((p.desno ? q.a1 : q.a0) + zn * r, bk - d, q.z0 + m + h) : (r, d, h) => P(q.a0 + m + h, bk - d, p.klapna ? q.z1 - r : q.z0 + r);
                        const cas = telo(MAT.celik, { pokret: p }); cev(cas, [C(3.9, 0.35, 0), C(3.9, -0.05, 0)], 1.75);
                        const ruka = telo(MAT.celik); kutija(ruka, C, 2, 2.9, 1.2, 7, -0.8, 0.8); kutija(ruka, C, 1.85, 2.3, 3.4, 5.2, -2.4, 2.4); }
                    if (p.klapna && H > 14) { const k = Math.min(1, H / 36);                          // gasni amortizeri: cilindar na stranici, klip na klapni (28.12.)
                        for (const a of [q.a0 + 2.9, q.a1 - 2.9]) { const S0 = P(a, bk - 3.2, q.z1 - 26 * k), F0 = P(a, bk - 1, q.z1 - 10 * k), v = zb(F0, S0, -1), L = Math.hypot(...v), n = jed(v), str = d => ({ pokret: p, strut: { S0, F0, d } });
                            cev(telo(MAT.tamno, str("S")), [S0, zb(S0, n, L * 0.72)], 0.85, 14); cev(telo(MAT.hrom, str("F")), [zb(F0, n, -L * 0.9), F0], 0.42, 10); const s1 = a < sr ? -1 : 1;
                            kutija(telo(MAT.celik), P, a - 0.4 + s1 * 0.7, a + 0.4 + s1 * 0.7, bk - 4.4, bk - 2, q.z1 - 26 * k - 1.3, q.z1 - 26 * k + 1.3); kutija(telo(MAT.celik, { pokret: p }), P, a - 1, a + 1, bk - 1.4, bk, q.z1 - 10 * k - 1.3, q.z1 - 10 * k + 1.3); } }
                    if (push && !p.masina) { const w = telo(MAT.uredjaj), z = p.klapna ? q.z0 + 1.6 : g.ok[4] > 110 || q.z0 > 110 ? q.z0 + 2.6 : q.z1 - 2.6, a = p.klapna ? sr : p.desno ? q.a0 + 2.9 : q.a1 - 2.9;   // push: mehanizam u korpusu i magnetna pločica na vratima, vidi se kad se otvori
                        cev(w, [P(a, bk - 8.2, z), P(a, bk - 0.7, z)], 0.6, 14); kutija(w, P, a - 0.9, a + 0.9, bk - 6.5, bk - 3, z - 0.9, z + 0.9); cev(telo(MAT.tamno), [P(a, bk - 0.7, z), P(a, bk - 0.15, z)], 0.42, 12); cev(telo(MAT.celik, { pokret: p }), [P(a, bk - 0.12, z), P(a, bk + 0.02, z)], 0.75, 16); } }
                pokreti.push(p); poPloci.set(q.x, p);
            }
            if (!p.lica) p.lica = []; p.lica.push({ ...q, P, g }); saFrontom.push({ g, q, p, P });
            if (ruckaMasine && p.masina && (!bezRucki.size || bezRucki.has(q.x.g))) {                                   // push sistem: ručicu ima samo maska mašine za sudove
                const t = telo(MAT.rucka, { pokret: p, rucka: true });
                if (ruckaMasine === "preko") { kutija(t, P, sr - dr, sr + dr, q.b1 - 1.8, q.b1 + 2.2, q.z1, q.z1 + 0.15); kutija(t, P, sr - dr, sr + dr, q.b1 + 2.05, q.b1 + 2.2, q.z1 - 1.4, q.z1); }
                else { const z = q.z1 - 7; for (const [a, b, c, d] of [[-dr, dr, -2, -1.6], [-dr, dr, 1.6, 2], [-dr, -dr + 0.4, -2, 2], [dr - 0.4, dr, -2, 2]]) kutija(t, P, sr + a, sr + b, q.b1 - 0.1, q.b1 + 0.2, z + c, z + d); kutija(telo(MAT.tamno, { pokret: p, rucka: true }), P, sr - dr + 0.4, sr + dr - 0.4, q.b1 - 0.1, q.b1 + 0.05, z - 1.6, z + 1.6); }
                continue; }
            if (!rucke || og.rucice === false || bezRucki.has(q.x.g)) continue;
            if (vf) r = [[sr, (q.z0 + q.z1) / 2 - 16], [sr, (q.z0 + q.z1) / 2 + 16]];
            else if (p.vrsta === "fioka" || p.vrsta === "obrt" && p.osa[2] < 0.5) { const z = p.klapna ? q.z0 + 4 : q.z1 - Math.min(5, H / 2); r = [[sr - dr, z], [sr + dr, z]]; }
            else { const a = p.desno ? q.a0 + 4 : q.a1 - 4, L = Math.min(26, H * 0.4), z = gore || q.z0 > 110 ? q.z0 + 5 : H > 125 ? Math.max(q.z0 + 5, Math.min(q.z1 - L - 5, 92)) : q.z1 - 5 - L; r = [[a, z], [a, z + L]]; }
            p.lica[p.lica.length - 1].ruc = [Math.min(r[0][0], r[1][0]) - 0.5, Math.max(r[0][0], r[1][0]) + 0.5, Math.min(r[0][1], r[1][1]) - 0.5, Math.max(r[0][1], r[1][1]) + 0.5];   // ručica ulazi u proveru sudara
            const t = telo(MAT.rucka, { pokret: p, rucka: true }), d = [r[1][0] - r[0][0], r[1][1] - r[0][1]], L = Math.hypot(...d) || 1, k = i => [r[i][0] + d[0] / L * (i ? -2 : 2), r[i][1] + d[1] / L * (i ? -2 : 2)];
            cev(t, [P(r[0][0], q.b1 + 3, r[0][1]), P(r[1][0], q.b1 + 3, r[1][1])], 0.55); for (const i of [0, 1]) { const [a, z] = k(i); cev(t, [P(a, q.b1 - 0.1, z), P(a, q.b1 + 3, z)], 0.45); }
        }
    }

    // ---------- šta je iza fronta: mašina, frižider, žičana korpa, kanta ----------
    for (const { g, q, p, P } of saFrontom) { const n = `${q.x.naziv} ${g.naziv}`, x0 = q.a0 + 0.1, x1 = q.a1 - 0.1, zad = q.b0 - 0.1, dole = q.z0 > najnize + 40 ? null : q.z0;
        if (dole == null) continue;
        if (p.masina && /ma[sš]in/i.test(n)) U.masina(P, x0, x1, zad - 55, zad, q.z0, q.z1, p);
        else if (p.vrsta === "obrt" && /ma[sš]in\S* za ve[sš]/i.test(n)) U.zaVes(P, x0, x1, zad - 55, zad - 5, q.z0, q.z1, p);
        else if (p.vrsta === "obrt" && /zamrziva|vinsk/i.test(n)) U.hladnjak(P, x0 + 0.4, x1 - 0.4, zad - 55, zad - 0.6, q.z0, q.z1, [{ z0: q.z0, z1: q.z1, a0: q.a0, a1: q.a1, b: zad, p, zam: /zamrziva/i.test(n) }]);
        else if (p.vrsta === "fioka" && /[žz]ič?c?an|za [žz]icu/i.test(n)) { const s = g.ploce.filter(x => x !== q.x && x.p && x.p[0] && Math.abs(sk(normala(x.p[0]), g.u)) > 0.9).length > 1 ? 2.6 : 1; U.zicana(P, g.ok[0] + s, g.ok[1] - s, Math.max(g.ok[2] + 3, zad - 50), zad, q.z0 + 2, q.z1 - 4, p); } }
    for (const g of vrhovi) if (/visokar\S* za .*fri[zž]|ugradn\S* fri[zž]/i.test(g.naziv || "") && !/iznad/i.test(g.naziv)) {   // ugradni frižider u visokaru: najveći otvor između polica
        const l = saFrontom.filter(o => o.g.id === g.id && o.p.vrsta === "obrt" && o.p.osa[2] > 0.5), P = okvirG(g), W = g.ok[1] - g.ok[0]; if (!l.length || W < 45) continue;
        const pol = g.ploce.filter(x => x.vrsta !== "front" && x.p && x.p[0] && Math.abs(normala(x.p[0])[2]) > 0.9).map(x => { const t = x.p.flat(), a = t.map(q => sk(q, g.u)), b = t.map(q => sk(q, g.f)), c = t.map(q => q[2]); return { a: Math.max(...a) - Math.min(...a), b: Math.max(...b) - Math.min(...b), z0: Math.min(...c), z1: Math.max(...c) }; }).filter(q => q.a > W * 0.7 && q.b > 6).sort((a, b) => a.z0 - b.z0);
        let naj = null; for (let i = 0; i + 1 < pol.length; i++) { const d = pol[i + 1].z0 - pol[i].z1; if (!naj || d > naj.d) naj = { d, z: pol[i].z1 }; } if (!naj || naj.d < 80) continue;
        const z0 = naj.z + 0.2, z1 = z0 + Math.min(naj.d - 0.6, 178), bf = l[0].q.b0 - 0.1, vr = l.filter(o => o.q.z1 > z0 + 10 && o.q.z0 < z1 - 25).sort((a, b) => a.q.z0 - b.q.z0); if (!vr.length) continue;
        const nz = new Set(vr.map(o => Math.round(o.q.z0))).size; oznaci("Ugradni frižider", P((g.ok[0] + g.ok[1]) / 2, g.ok[3], (z0 + z1) / 2));
        U.hladnjak(P, g.ok[0] + 1.9, g.ok[1] - 1.9, Math.max(g.ok[2] + 3, bf - 55), bf - 0.6, z0, z1, vr.map((o, i) => ({ z0: Math.max(z0, o.q.z0), z1: Math.min(z1, o.q.z1), a0: o.q.a0 + 0.4, a1: o.q.a1 - 0.4, b: bf, p: o.p, zam: nz > 1 && i === 0 && o.q.z1 - z0 < 115 }))); }
    if (planU) for (const k of korita) {                                    // kanta za đubre: samo ako je izabrana u projektu
        let e = k.e; if (!e) { const c = P0 => k.P(k.s, 30, 0).reduce((s, v, i) => s + (i < 2 ? (v - P0[i]) ** 2 : 0), 0); for (const z of planU.zidovi || []) { const P = zidPo(z.kljuc); if (P) for (const q of z.donjiRed || []) if (q.hasSink && c(P(q.x + q.sirina / 2, 30, 0)) < 3600) e = q; } }
        const l = saFrontom.filter(o => o.g.id === k.g.id && o.p.vrsta === "obrt" && o.p.osa[2] > 0.5); if (e && e.kanta && l.length) U.kanta(k.P, k.a0 + 1.9, k.a1 - 1.9, k.g.ok[2] + 3, l[0].q.b0 - 0.2, k.g.ok[4] + 1.8, k.z - 18, { p: l[l.length - 1].p, a0: l[l.length - 1].q.a0, a1: l[l.length - 1].q.a1 }); }
    for (const q of popupi) { U.popup(q.P, q.a, q.b, q.z, true); zauzeto.push({ c: q.P(q.a, q.b, q.z), r: 8 }); }
    if (planU && (planU.opcije || {}).popupSuko && !planU.popupCeka && !popupi.length && korita[0]) {   // stari linkovi, bez izabranog korpusa
        const k = korita[0], t = k.x.p.flat(), g = [0, 1].flatMap(i => [Math.min(...t.map(q => q[i])) + 9, Math.max(...t.map(q => q[i])) - 9]);   // pop-up šuko: pored sudopere, gde ima mesta
        for (const d of [22, -22, 32, -32, 45, -45, 60, -60]) { const a = k.s + Math.sign(d) * (k.w / 2 + Math.abs(d)), c = k.P(a, k.b0 + 14, k.z); if (c[0] < g[0] || c[0] > g[1] || c[1] < g[2] || c[1] > g[3] || zauzeto.some(o => Math.hypot(o.c[0] - c[0], o.c[1] - c[1]) < o.r + 7)) continue; U.popup(k.P, a, k.b0 + 14, k.z); zauzeto.push({ c, r: 8 }); break; } }
    // u fiokama: escajg i posuđe (kuhinja), odnosno složena garderoba – vidi se uz 🍾 Detalje
    if (detalji && detalji !== "cipelar") { const kuh = zauzeto.length > 0 || podaci.ploce.some(x => x.vrsta === "radna"), poRodu = new Map(); for (const g of pokretFioke.keys()) poRodu.set(g.rod, Math.max(poRodu.get(g.rod) ?? -1e9, g.ok[5]));
        for (const [g, p] of pokretFioke) { const P = okvirG(g), dn = g.ploce.filter(x => x.p && x.p[0] && Math.abs(normala(x.p[0])[2]) > 0.9).map(x => Math.max(...x.p.flat().map(q => q[2]))), z = dn.length ? Math.min(...dn) : g.ok[4] + 1, fr = g.ploce.find(x => x.vrsta === "front"), a0 = g.ok[0] + 3, a1 = g.ok[1] - 3, b0 = g.ok[2] + 3, b1 = g.ok[3] - (fr ? 6 : 3), o = { pokret: p, detalj: true }, W = a1 - a0, D = b1 - b0; if (W < 14 || D < 20 || W > 160) continue;
            const kr = (m, a, b, r, z0, z1) => cev(telo(m, o), [P(a, b, z0), P(a, b, z1)], r, 24), H = Math.max(5, g.ok[5] - z - 4);
            if (kuh && Math.abs(g.ok[5] - poRodu.get(g.rod)) < 1 && W > 22) { const t = telo(MU.siva, o), n = Math.max(3, Math.min(6, Math.floor(W / 8))); kutija(t, P, a0, a1, b0, b1, z, z + 0.4); for (let i = 0; i <= n; i++) { const a = a0 + W * i / n; kutija(t, P, a - 0.3, a + 0.3, b0, b1, z, z + 4.2); } for (const b of [b0, b1 - 0.6]) kutija(t, P, a0, a1, b, b + 0.6, z, z + 4.2);
                for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = a0 + W * (i + 0.28 + k * 0.15) / n, c = telo(MU.zica, o); cev(c, [P(a, b0 + 6 + k * 0.6, z + 1 + k * 0.4), P(a, b0 + 20 + k * 0.6, z + 1 + k * 0.4)], 0.35, 6); kutija(c, P, a - 0.9, a + 0.9, b0 + 20, b0 + 26, z + 0.9 + k * 0.4, z + 1.2 + k * 0.4); } }
            else if (kuh) { const n = Math.max(1, Math.floor(W / 27)); for (let i = 0; i < n; i++) { const a = a0 + W * (i + 0.5) / n, r = Math.min(12, W / n / 2 - 1); if ((i + Math.round(g.ok[4])) % 2) { for (let k = 0; k < Math.min(7, Math.floor(H / 1.4)); k++) kr(MU.tanjir, a, b1 - r - 2, r, z + k * 1.3, z + k * 1.3 + 0.7); } else { const h = Math.min(13, H); kr(MU.celik, a, b1 - r - 2, r - 1, z, z + h); kr(MU.crna, a, b1 - r - 2, r - 0.8, z + h, z + h + 0.6); if (h + 3 < H + 3) kr(MU.crna, a, b1 - r - 2, 1.6, z + h + 0.6, z + h + 2.4); } if (D > 44) kr(MU.tanjir, a, b0 + 9, 7.5, z, z + Math.min(8, H)); } }
            else { const n = Math.max(1, Math.round(W / 26)), B = [DM.t1, DM.t2, DM.t3, DM.t4]; for (let i = 0; i < n; i++) for (let k = 0; k < Math.max(1, Math.min(4, Math.floor(H / 3))); k++) kutija(telo(B[(i + k) % 4], o), P, a0 + W * i / n + 0.8, a0 + W * (i + 1) / n - 0.8, b0 + 2, b0 + 2 + Math.min(34, D - 4), z + k * 3, z + k * 3 + 2.7); } } }

    // ogledalo na vratima ide sa vratima (28.12.)
    for (const x of podaci.ploce) if (x.vrsta === "ogledalo" && !poPloci.has(x) && x.p && x.p[0]) { const c = sredina(x.p.flat()); for (const { q, p, P } of saFrontom) { const o = P(0, 0, 0), u = jed(zb(P(1, 0, 0), o, -1)), f = jed(zb(P(0, 1, 0), o, -1)), d = zb(c, o, -1), a = sk(d, u), b = sk(d, f); if (a > q.a0 && a < q.a1 && c[2] > q.z0 && c[2] < q.z1 && Math.abs(b - q.b1) < 1.2) { poPloci.set(x, p); break; } } }
    // ---------- ploče ----------
    for (const x of podaci.ploce) {
        const m = [...x.mere].sort((a, b) => a - b), d = dezenZa(x), blok = m[0] > 8;
        const mat = x.vrsta === "alu" ? MAT.alu : x.vrsta === "aluCrna" ? MAT.aluCrna : x.vrsta === "staklo" ? (/crni alu ram/i.test(x.naziv) ? MAT.stakloV : MAT.staklo) : x.vrsta === "ogledalo" ? MAT.ogledalo : d ? dezenMat(d) : blok ? (/^(tv\b|televizor)/i.test(x.naziv) ? MAT.crnoStaklo : /fri[zž]|rern|ma[sš]in|[sš]poret/i.test(x.naziv + " " + (lista.find(g => g.id === x.g) || {}).naziv) ? MAT.celik : MAT.uredjaj) : x.vrsta === "ledja" ? MAT.hdf : MAT.bez;
        const iv = x.iv || {}; let god = godPloce && godPloce(x);
        if (!god) { const gx = x.gx || (godS(x.src) ? "s" : "d");   // god po crvenoj osi komada iz SketchUp-a (dodatak 1.46+): "s" = po kraćoj strani
            if (gx === "s" && iv.d1 && iv.d2) god = jed(zb(sredina(iv.d1), sredina(iv.d2), -1)); else if (iv.s1 && iv.s2) god = jed(zb(sredina(iv.s1), sredina(iv.s2), -1)); else { const A = (x.p && x.p[0]) || [], kr = gx === "s"; let naj = kr ? Infinity : 0; A.forEach((q, i) => { const w = zb(A[(i + 1) % A.length], q, -1), l = Math.hypot(...w); if (l > 0.01 && (kr ? l < naj : l > naj)) { naj = l; god = jed(w); } }); god = god || [0, 0, 1]; } }
        const i = [0, 1, 2].sort((a, b) => Math.abs(god[b]) - Math.abs(god[a]))[0]; if (god[i] < 0) god = god.map(v => -v);
        const t = telo(mat, { pokret: poPloci.get(x) || null, ploca: x }), R = rupe.get(x), A = x.p && x.p[0];
        if (R && A && A.length === 4 && x.p[1]) {                           // radna ploča sa otvorom za sudoperu
            const O = A[0], v1 = zb(A[1], O, -1), v2 = zb(A[3], O, -1), L1 = Math.hypot(...v1), L2 = Math.hypot(...v2), e1 = jed(v1), e2 = jed(v2), dz = x.p[1][0][2] - O[2];
            const rr = R.map(r => { const c = zb(r.c, O, -1), poU = Math.abs(sk(r.u, e1)) > 0.99, p1 = poU ? r.w : r.d, p2 = poU ? r.d : r.w, s = sk(c, e1), q = sk(c, e2); return [s - p1, s + p1, q - p2, q + p2]; });
            for (const [a, b, c, e] of oduzmi([0, L1, 0, L2], rr)) kutija(t, (p, q, z) => zb(zb(zb(O, e1, p), e2, q), [0, 0, 1], z), a, b, c, e, Math.min(0, dz), Math.max(0, dz), god);
        } else {
            if (x.vrsta === "staklo" && /crni alu ram/i.test(x.naziv) && A && A.length === 4 && x.p[1]) {   // vitrina: crni alu ram 20 mm oko stakla
                const O = A[0], v1 = zb(A[1], O, -1), v2 = zb(A[3], O, -1), L1 = Math.hypot(...v1), L2 = Math.hypot(...v2), e1 = jed(v1), e2 = jed(v2), c1 = sredina(x.p[1]), n0 = zb(c1, sredina(A), -1), dn = Math.hypot(...n0), en = dn > 0.01 ? jed(n0) : [0, 0, 1], ram = telo(MAT.aluCrna, { pokret: poPloci.get(x) || null, ploca: x });
                for (const [a, b, c, e] of [[0, L1, 0, 2], [0, L1, L2 - 2, L2], [0, 2, 2, L2 - 2], [L1 - 2, L1, 2, L2 - 2]]) kutija(ram, (p, q, z) => zb(zb(zb(O, e1, p), e2, q), en, z), a, b, c, e, -0.05, dn + 0.05);
            }
            // svaki front u redu ima svoj deo slike (bez ponavljanja iste šare), a fioke jedna ispod druge zajednički
            const c = sredina(x.p && x.p.length ? x.p.flat() : [[0, 0, 0]]), h = Math.abs(Math.sin(Math.round(c[0] / 4) * 12.9898 + Math.round(c[1] / 4) * 78.233) * 43758.5453) % 1, pom = god[2] > 0.9 && /front|maska/.test(x.vrsta) ? [h * 2, (h * 7.3) % 2] : [0, 0];
            for (const f of stranePloce(x)) lice(t, f, god, null, pom, h);
        }
    }

    // ---------- prostorija ----------
    const tacke = podaci.ploce.flatMap(x => (x.p || []).flat()), op = (v, l = tacke) => { let a = Infinity, b = -Infinity; for (const q of l) { const s = sk(q, v); if (s < a) a = s; if (s > b) b = s; } return [a, b]; };
    const [X0, X1] = op([1, 0, 0]), [Y0, Y1] = op([0, 1, 0]), [Z0, Z1] = op([0, 0, 1]), dno = Math.min(Z0, najnize), zidovi = [];

    const MR0 = prostor && prostor.mereno, ostaliZ = (H, dole) => { for (const [x, y, ux, uy, nx, ny, d, h, l] of (MR0 && MR0.z) || []) zidovi.push({ P: (a, b, v) => [x + ux * a + nx * b, y + uy * a + ny * b, v + dole], n: [nx, ny, 0], a0: 0, a1: d, H: !h || Math.abs(h - H) < 4 ? H : h, prozori: [], mer: true, sta: l }); };   // ostali izmereni zidovi iste prostorije (31.12.)
    if (izModela) {
        for (const z of izModela) zidovi.push({ P: (a, b, v) => [0, 1, 2].map(i => z.P0[i] + z.u[i] * a + z.n[i] * b + (i === 2 ? v : 0)), n: z.n, a0: MR0 && MR0.r && MR0.r[z.kljuc] ? MR0.r[z.kljuc][0] : 0, a1: MR0 && MR0.r && MR0.r[z.kljuc] ? MR0.r[z.kljuc][1] : z.duzina, H: z.visina, boja: z.boja, prozori: z.otvori.map(o => [o.x0, o.x1, o.z0, o.z1, o.vrsta]),
            pl: z.plocice && z.plocice.do > z.plocice.od ? z.plocice : null });
        ostaliZ(izModela[0].visina, podModela);
    } else if (prostor && prostor.zidovi && prostor.zidovi[0] && prostor.zidovi[0].pocetak) {
        const H = Math.max(prostor.visina || 260, Z1 + 1), MR = prostor.mereno || null;
        for (const z of prostor.zidovi) { const pz = (prostor.prozori || []).filter(p => p && p.zid === z.kljuc && p.sirina > 0).map(p => { const a = Number(p.parapet) || 90; return [p.x, p.x + p.sirina, a, Math.min(H - 5, a + (Number(p.visina) || 140))]; });
            const u = [z.pravac[0], -z.pravac[1], 0], t = q => prostor.zidovi.some(w => w !== z && Math.abs(sk([w.normala[0], -w.normala[1], 0], u) - q) < 0.1);   // slobodan kraj zida: zid se nastavlja (prostorija), u uglu staje
            zidovi.push({ P: zidT(z), n: [z.normala[0], -z.normala[1], 0], a0: MR && MR.r && MR.r[z.kljuc] ? MR.r[z.kljuc][0] : t(1) ? 0 : -SOBA, a1: MR && MR.r && MR.r[z.kljuc] ? MR.r[z.kljuc][1] : t(-1) ? z.duzina : z.duzina + SOBA, H: (prostor.niski || {})[z.kljuc] || H, izb: (prostor.izbocine || []).filter(q => q.zid === z.kljuc), prozori: pz, kljuc: z.kljuc }); }
        ostaliZ(H, 0);
    } else {                                                                // prostor nije poznat (SketchUp): zid iza elemenata svakog pravca, ako iza njega nema ničega
        const pr = [];
        for (const g of vrhovi) if (imaLice(g)) { const q = pr.find(w => sk(w.f, g.f) > 0.99); if (q) { q.b = Math.min(q.b, g.ok[2]); q.n++; } else pr.push({ f: g.f, u: g.u, b: g.ok[2], n: 1 }); }
        const gl = [...pr].sort((a, b) => b.n - a.n)[0];                   // zidovi samo duž glavnog reda i pod pravim uglom na njega
        const ok = pr.filter(w => op(w.f)[0] > w.b - 4 && (Math.abs(sk(w.f, gl.f)) > 0.99 || Math.abs(sk(w.f, gl.f)) < 0.02)).map(w => ({ ...w, b: Math.min(w.b, op(w.f)[0]) - 0.1 }));
        for (const w of ok) { const l = tacke, [s0, s1] = op(w.u, l); let a0 = s0 - SOBA, a1 = s1 + SOBA;
            for (const o of ok) if (Math.abs(sk(o.f, w.f)) < 0.05) { const p = o.b * sk(o.f, w.u); if (sk(o.f, w.u) > 0) a0 = Math.max(a0, p); else a1 = Math.min(a1, p); }
            zidovi.push({ P: (a, b, z) => [w.u[0] * a + w.f[0] * (w.b + b), w.u[1] * a + w.f[1] * (w.b + b), z + dno], n: w.f, a0, a1, H: Math.max(260, Z1 - dno + 12), prozori: [] }); }
    }
    if (izModela) izModela.forEach((z, i) => { zidovi[i].kljuc = z.kljuc; });
    for (const w of zidovi) if (w.mer && w.a1 < 80) { const kr = v => [v.P(v.a0, 0, 0), v.P(v.a1, 0, 0)]; w.uz = zidovi.filter(v => v !== w && kr(v).some(a => kr(w).some(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < 6))); }
    for (const w of zidovi) {                                               // izmereno na zidu: otvori se seku iz zida, ostalo se crta na njemu
        if (!w.sta) w.sta = w.kljuc && prostor && prostor.mereno && (prostor.mereno.k || {})[w.kljuc] || [];
        for (const [tip, a, b, c, d] of w.sta) if (/^(vrata|prozor|otvorz)$/.test(tip) && b - a > 5) { const q = [Math.max(a, w.a0), Math.min(b, w.a1), Math.max(0, c < 15 && tip !== "prozor" ? 0 : c), Math.min(d, w.H - 1), tip], isti = w.prozori.find(p => Math.min(p[1], q[1]) - Math.max(p[0], q[0]) > 5 && Math.min(p[3], q[3]) - Math.max(p[2], q[2]) > 5); if (isti) isti[4] = isti[4] || tip; else if (q[1] - q[0] > 5) w.prozori.push(q); }
    }
    zidovi.forEach((w, i) => { w.kz = w.mer ? "mereno" : w.kljuc || String.fromCharCode(65 + i); });   // slovo zida za izbor boje (isto za sve vrste projekata)
    const matZida = w => { const b = bojeZidova && (bojeZidova[w.kz] || bojeZidova.svi); if (!b) return w.boja ? { ...MAT.zid, boja: w.boja } : MAT.zid;
        return { boja: /^#[0-9a-f]{6}$/i.test(b.boja || "") ? b.boja : MAT.zid.boja, ...(/^data:image\//.test(b.slika || "") ? { url: b.slika, vel: [b.cm || 200, (b.cm || 200) * (b.odnos || 1)] } : {}) }; };
    for (const w of zidovi) {
        const t = telo(matZida(w), { senka: false, zid: w }); for (const [a, b, c, d] of oduzmi([w.a0, w.a1, 0, w.H], w.prozori)) kutija(t, w.P, a, b, -12, -0.05, c, d);
        for (const q of w.izb || []) kutija(t, w.P, q.x, q.x + q.sirina, -0.05, q.dubina, 0, w.H);   // stub i zubić u zidu
        for (const [a, b, c, d, sta] of w.prozori) {                             // prozor: okvir, krila, staklo, daska i dnevno svetlo iza
            if (sta === "otvorz") continue;                                 // otvor bez vrata: samo rupa u zidu
            if (c < 15 && sta !== "prozor") { const v = telo(MAT.okvir, { zid: w, senka: false }); kutija(v, w.P, a, b, -9, -5, c, d); for (const [p, q, r] of [[a - 7, a, d], [b, b + 7, d]]) kutija(v, w.P, p, q, -0.05, 1.5, c, r + 7); kutija(v, w.P, a, b, -0.05, 1.5, d, d + 7);
                if (sta === "vrata") { const kr = telo(MAT.sobna, { zid: w, senka: false }), W = b - a, dva = W > 125, l = dva ? [[a, (a + b) / 2 - 0.3], [(a + b) / 2 + 0.3, b]] : [[a, b]];   // zatvoreno sobno krilo sa poljima i kvakom
                    l.forEach(([p, q], i) => { const s = q - p, V = d - c, U = c + 0.6; kutija(kr, w.P, p + 0.3, q - 0.3, -5, -1.2, U, d - 0.3);
                        for (const [z0, z1] of [[U + V * 0.07, U + V * 0.42], [U + V * 0.5, U + V * 0.93]]) for (const [e, f, g, h] of [[p + s * 0.16, q - s * 0.16, z0, z0 + 1.6], [p + s * 0.16, q - s * 0.16, z1 - 1.6, z1], [p + s * 0.16, p + s * 0.16 + 1.6, z0, z1], [q - s * 0.16 - 1.6, q - s * 0.16, z0, z1]]) kutija(kr, w.P, e, f, -1.2, -0.5, g, h);
                        if (dva && !i) return; const x = dva ? p + 6 : q - 6, y = Math.min(105, V * 0.52), k = telo(MAT.celik, { zid: w, senka: false }); kutija(k, w.P, x - 2, x + 2, -1.2, -0.7, y - 11, y + 5); cev(k, [w.P(x, -0.8, y), w.P(x, 3.6, y)], 0.8, 12); cev(k, [w.P(x, 3.4, y), w.P(x + (dva ? 11 : -11), 3.4, y)], 0.8, 12); }); }
                continue; }   // vrata
            const o = telo(MAT.okvir, { zid: w, senka: false }), k = (p, q, r, s) => kutija(o, w.P, p, q, -9, -4, r, s), m = (a + b) / 2;
            k(a, b, c, c + 5); k(a, b, d - 5, d); k(a, a + 5, c, d); k(b - 5, b, c, d); if (b - a > 80) k(m - 4, m + 4, c, d); kutija(o, w.P, a - 3, b + 3, -5, 2.5, c - 2.5, c);
            lice(telo(MAT.dan, { zid: w, senka: false }), [w.P(a, -8, c), w.P(b, -8, c), w.P(b, -8, d), w.P(a, -8, d)]);
        }
        if (w.pl) { const T = telo(w.pl.boja ? { ...MAT.plocice, slika: () => slikaPlocica(w.pl.boja), kljuc: "plocice" + w.pl.boja } : MAT.plocice, { zid: w, senka: false });
            for (const [p, q, r, s] of oduzmi([w.pl.x0, w.pl.x1, w.pl.od, w.pl.do], w.prozori.map(([i, j, l, v]) => [i - 3, j + 3, l - 2.5, v]))) kutija(T, w.P, p, q, 0, Math.max(0.6, w.pl.debljina), r, s, [0, 0, 1]); }
        if (prostor && prostor.plocice) for (const [a, b, z] of prostor.plocice.filter(q => q.zid === w.kljuc).map(q => [q.od, q.do, q])) { const T = telo(MAT.plocice, { zid: w, senka: false });
            for (const [p, q, r, s] of oduzmi([a, b, z.z0, z.z1], w.prozori.map(([i, j, l, v]) => [i - 3, j + 3, l - 2.5, v]))) kutija(T, w.P, p, q, 0, Math.max(0.6, z.deb), r, s, [0, 0, 1]); }
    }
    // diht lajsna: na svakoj ivici radne ploče koja ide uz zid, u izabranom obliku i boji (31.12.)
    const DL = lajsna3d(diht), osnovaZida = (w, s, z) => Math.max(0, ...(w.izb || []).filter(q => s > q.x && s < q.x + q.sirina).map(q => q.dubina), w.pl && s > w.pl.x0 && s < w.pl.x1 && z > w.pl.od && z < w.pl.do ? Math.max(0.6, w.pl.debljina) : 0, ...((prostor && prostor.plocice) || []).filter(q => q.zid === w.kljuc && s > q.od && s < q.do && z > q.z0 && z < q.z1).map(q => Math.max(0.6, q.deb)));
    if (DL) for (const x of podaci.ploce) if (x.vrsta === "radna" && x.p && x.p[0] && x.p[1] && Math.abs(normala(x.p[0])[2]) > 0.9) {
        const F = x.p[0][0][2] > x.p[1][0][2] ? x.p[0] : x.p[1], vrh = F[0][2], dz = dezenZa(x), mat = DL.dezen ? (dz ? dezenMat(dz) : MAT.bez) : DL.mat;
        for (const w of zidovi) { const O = w.P(0, 0, 0), u = jed(zb(w.P(1, 0, 0), O, -1)), h = vrh - O[2]; if (h > w.H) continue;
            F.forEach((A, i) => { const a = zb(A, O, -1), b = zb(F[(i + 1) % F.length], O, -1), da = sk(a, w.n), db = sk(b, w.n), s0 = Math.max(w.a0, Math.min(sk(a, u), sk(b, u))), s1 = Math.min(w.a1, Math.max(sk(a, u), sk(b, u))); if (Math.abs(da - db) > 0.5 || s1 - s0 < 3) return;
                const zidB = osnovaZida(w, (s0 + s1) / 2, h + 1), e = (da + db) / 2; if (e < zidB - 1.5 || e > zidB + 2.4) return;                       // ivica nije uz ovaj zid
                const b0 = Math.max(zidB, e - 0.4), t = telo(mat, { zid: w, senka: false, ...(DL.dezen ? { ploca: x } : {}) }), T = (s, [p, q]) => w.P(s, b0 + p, h + q), K = DL.oblik;
                for (const [p, q] of oduzmi([s0, s1, h, h + 3], w.prozori)) { K.forEach((k, j) => { if (j) lice(t, [T(p, K[j - 1]), T(q, K[j - 1]), T(q, k), T(p, k)], u); }); for (const s of [p, q]) lice(t, K.map(k => T(s, k)), u); } }); }
    }
    // priključci i prepreke tačno gde su izmereni (31.12.)
    for (const w of zidovi) for (const [tip, a, b, c, d, viri] of w.sta) {
        const T = (m, o = {}) => telo(m, { zid: w, senka: false, ...o }), W = b - a, V = d - c, s = (a + b) / 2, z = (c + d) / 2, r0 = Math.min(W, V) / 2;
        const pl = w.pl && s > w.pl.x0 && s < w.pl.x1 && z > w.pl.od && z < w.pl.do ? Math.max(0.6, w.pl.debljina) : Math.max(0, ...((prostor && prostor.plocice) || []).filter(q => q.zid === w.kljuc && s > q.od && s < q.do && z > q.z0 && z < q.z1).map(q => Math.max(0.6, q.deb)));
        if (/^(vrata|prozor|otvorz|kosina)$/.test(tip) || a > w.a1 || b < w.a0 || c > w.H) continue;
        const rupa = (x, y, r, m = MAT.tamno) => cev(T(m), [w.P(x, pl + 0.9, y), w.P(x, pl + 1.06, y)], r, 24);
        if (/^(uticnica|duo|trofazna|tv|prekidac)$/.test(tip)) { kutija(T(MAT.okvir), w.P, a, b, pl, pl + 1, c, d); const n = tip === "trofazna" || tip === "tv" ? 1 : Math.max(1, Math.round((W - 1) / 7));
            for (let i = 0; i < n; i++) { const x = a + W * (i + 0.5) / n, k = Math.min(W / n, V) / 2;
                if (tip === "prekidac") { kutija(T(MAT.uredjaj), w.P, x - W / n * 0.42, x + W / n * 0.42, pl + 1, pl + 1.5, z - k * 0.72, z + k * 0.72); continue; }
                rupa(x, z, k * (tip === "tv" ? 0.3 : 0.62), tip === "trofazna" ? MAT.tamno : MAT.siva); if (tip !== "tv") for (const e of [-1, 1]) cev(T(MAT.tamno), [w.P(x + e * k * 0.24, pl + 1.02, z), w.P(x + e * k * 0.24, pl + 1.14, z)], k * 0.08 + 0.1, 10); } }
        else if (tip === "voda") { for (const e of [-1, 1]) { const x = s + e * Math.min(7.5, W * 0.3), y = z + V * 0.15; cev(T(MAT.hrom), [w.P(x, 0, y), w.P(x, pl + 4.5, y)], 1.3, 14); cev(T(e < 0 ? MAT.crveno : MAT.plavo), [w.P(x, pl + 4.5, y), w.P(x, pl + 5.1, y)], 1.5, 14); } cev(T(MAT.siva), [w.P(s, 0, z - V * 0.25), w.P(s, pl + 3, z - V * 0.25)], 2.5, 20); }
        else if (tip === "odvod") { cev(T(MAT.siva), [w.P(s, 0, z), w.P(s, pl + 3, z)], 2.5, 20); }
        else if (tip === "aspirator") { cev(T(MAT.okvir), [w.P(s, 0, z), w.P(s, pl + 1, z)], r0 + 1, 32); cev(T(MAT.tamno), [w.P(s, pl + 1, z), w.P(s, pl + 1.1, z)], r0, 32); }
        else if (tip === "ventilacija") { kutija(T(MAT.okvir), w.P, a, b, pl, pl + 1, c, d); const m = T(MAT.siva); for (let y = c + 2; y < d - 1.5; y += 2) kutija(m, w.P, a + 1.5, b - 1.5, pl + 1, pl + 1.2, y, y + 0.8); }
        else if (tip === "led") cev(T(MAT.okvir), [w.P(s, 0, z), w.P(s, pl + 3, z), w.P(s, pl + 5, z - 6)], 0.45, 8);
        else if (tip === "radijator") { const D = Math.max(6, Math.min(25, viri || 10)), m = T(MAT.okvir), n = Math.max(3, Math.round(W / 8)); for (let i = 0; i < n; i++) kutija(m, w.P, a + W * i / n + 0.4, a + W * (i + 1) / n - 0.4, 2.5, D, c, d); kutija(m, w.P, a, b, 3.5, D - 1.5, c + 2, c + 5); kutija(m, w.P, a, b, 3.5, D - 1.5, d - 5, d - 2); }
        else if (tip === "bojler" && viri > 15) { const r = Math.min(W, viri) / 2, m = T(MAT.okvir); cev(m, [w.P(s, r + 0.5, c + 2), w.P(s, r + 0.5, d - 2)], r, 40); }
        else if (tip === "cev" && viri > 0) cev(T(MAT.okvir), V >= W ? [w.P(s, viri - r0, c), w.P(s, viri - r0, d)] : [w.P(a, viri - r0, z), w.P(b, viri - r0, z)], r0, 16);
        else if (tip === "stub") { if (!(w.izb || []).some(q => Math.min(q.x + q.sirina, b) - Math.max(q.x, a) > 3)) kutija(T(matZida(w)), w.P, a, b, -0.05, viri || 20, c, Math.min(d, w.H)); }
        else if (viri > 0) kutija(T(MAT.uredjaj), w.P, a, b, pl, Math.max(pl + 1, viri), c, d);
    }
    const R = Math.max(X1 - X0, Y1 - Y0, 200), C0 = [(X0 + X1) / 2, (Y0 + Y1) / 2]; lice(telo(MAT.pod, { senka: false }), [[X0 - R * 4, Y0 - R * 4, dno], [X1 + R * 4, Y0 - R * 4, dno], [X1 + R * 4, Y1 + R * 4, dno], [X0 - R * 4, Y1 + R * 4, dno]], [1, 0, 0]);
    const kosPlafon = podaci.ploce.some(x => x.src && x.src.kos) || prostor && prostor.kosina, HP = zidovi.length ? Math.min(...zidovi.filter(w => !w.mer).map(w => w.P(0, 0, w.H)[2])) : 0;
    if (zidovi.length && !kosPlafon && zidovi.every(w => w.mer || Math.abs(w.P(0, 0, w.H)[2] - HP) < 1) && HP > Z1 - 1) {   // plafon sa reflektorima: vidi se samo kad se gleda odozdo, kroz njega se ne gleda
        const pf = { P: (a, b, v) => [C0[0] + a, C0[1] + b, HP + 0.05 - v], n: [0, 0, -1], a0: 0, a1: 1, H: 1, prozori: [], kz: "plafon", plafon: true };
        lice(telo(MAT.plafon, { senka: false, zid: pf }), [[X0 - R * 4, Y0 - R * 4, HP + 0.05], [X1 + R * 4, Y0 - R * 4, HP + 0.05], [X1 + R * 4, Y1 + R * 4, HP + 0.05], [X0 - R * 4, Y1 + R * 4, HP + 0.05]], [1, 0, 0]);
        for (const w of zidovi) { const u = jed(zb(w.P(1, 0, 0), w.P(0, 0, 0), -1)), o = w.P(0, 0, 0), uz = tacke.map(q => zb(q, o, -1)).map(q => [sk(q, u), sk(q, w.n)]).filter(([a, b]) => b > -3 && b < 75 && a > w.a0 - 2 && a < w.a1 + 2); if (!uz.length) continue;
            const m = Math.min(...uz.map(q => q[0])), M = Math.max(...uz.map(q => q[0])), d = Math.max(...uz.map(q => q[1])), n = Math.max(1, Math.min(4, Math.round((M - m) / 105)));
            for (let i = 0; i < n; i++) { const p = w.P(m + (M - m) * (i + 0.5) / n, d + 48, 0); p[2] = HP - 1; if (lampe.some(l => !l.asp && Math.hypot(l.p[0] - p[0], l.p[1] - p[1]) < 75) || zidovi.some(v => { const q = zb(p, v.P(0, 0, 0), -1), a = sk(q, jed(zb(v.P(1, 0, 0), v.P(0, 0, 0), -1))); return a > v.a0 - 5 && a < v.a1 + 5 && Math.abs(sk(q, v.n)) < 40; }) || tacke.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 25)) continue;
                lampe.push({ p, jac: 1 }); } }
        for (let l = lampe.filter(q => !q.asp); l.length > 9; l = lampe.filter(q => !q.asp)) { let m = [1e9, null]; l.forEach((a, i) => l.forEach((b, j) => { const d = i < j ? Math.hypot(...zb(a.p, b.p, -1)) : 1e9; if (d < m[0]) m = [d, b]; })); lampe.splice(lampe.indexOf(m[1]), 1); }   // najviše devet: izostavi one najbliže jedna drugoj
        for (const { p, asp } of lampe) if (!asp) { const K = (x, y, z) => [p[0] + x, p[1] + y, HP - z]; cev(telo(MAT.celik, { senka: false, zid: pf }), [K(0, 0, 0), K(0, 0, 0.5)], 5, 28); cev(telo(MAT.lampa, { senka: false, zid: pf }), [K(0, 0, 0.5), K(0, 0, 0.6)], 3.7, 28); }
    }
    // cev aspiratora (28.12.): na gore do plafona, a kad je zadato mesto odvoda, kroz sve elemente do njega; iza plićih bokseva ide do kraja reda
    for (const g of lista) if (/za aspirator/i.test(g.naziv || "")) {
        const P = okvirG(g), [a0, a1, b0, b1, z0, z1] = g.ok, s = (a0 + a1) / 2, W3 = (a, b, v) => P(a, b, v), odv = odvod !== undefined ? odvod : odvodAspiratora((projekat || {}).mere), Pe = odv && zidPo(odv.zid);
        let r = 6, b = b0 + Math.min(7.8, (b1 - b0) / 2), l = [];
        const crevo = vrhovi.filter(q => /crevo aspiratora/i.test(q.naziv || "") && sk(q.f, g.f) > 0.9 && Math.abs(q.ok[3] - g.ok[3]) < 45);
        if (Pe) {
            const E = Pe(odv.x, 0, 0), n = jed(zb(Pe(odv.x, 1, 0), E, -1)), zE = Math.max(z0 + 22, odv.z > 0 ? odv.z + (izModela ? podModela : 0) : z1 - 12), na = (a, bb) => W3(a, bb, zE), aE = sk(E, g.u);
            if (sk(n, g.f) > 0.9 && Math.abs(sk(E, g.f) - b0) < 25) l = [na(s, b), na(aE, b), na(aE, sk(E, g.f))];
            else if (Math.abs(sk(n, g.f)) < 0.2) { const k = zb([E[0], E[1], zE], n, r + 5), ak = sk(k, g.u); l = [na(s, b), na(ak, b), k, [E[0], E[1], zE]]; }
        }
        if (!l.length && crevo.length) { const bz = Math.min(...crevo.map(q => q.ok[2])), gap = Math.max(4, bz - b0), k0 = Math.min(...crevo.map(q => q.ok[0])), k1 = Math.max(...crevo.map(q => q.ok[1])), z = crevo.reduce((q, c) => q + (c.ok[4] + c.ok[5]) / 2, 0) / crevo.length; r = Math.min(6, gap / 2 - 0.4); b = b0 + gap / 2; l = [W3(s, b, z), W3(s - k0 > k1 - s ? k0 : k1, b, z)]; }
        if (!l.length) l = [W3(s, b, Math.max(z1, Math.min(HP || z1, z1 + 160)))];
        const put = [W3(s, b, z0 + 10), ...l].filter((q, i, n) => !i || Math.hypot(...zb(q, n[i - 1], -1)) > 1), m = telo(MAT.korito), kr = [put[0]];
        kutija(telo(MAT.celik), P, s - 14, s + 14, Math.max(b0 + 2, b - 12), b + 12, z0, z0 + 9);                       // motor
        for (let i = 1; i < put.length; i++) { const A = put[i - 1], B = put[i], C = put[i + 1]; if (!C) { kr.push(B); break; } const d1 = zb(B, A, -1), d2 = zb(C, B, -1), R = Math.min(r * 1.7, Math.hypot(...d1) / 2, Math.hypot(...d2) / 2), p1 = zb(B, jed(d1), -R), p2 = zb(B, jed(d2), R); for (let k = 0; k <= 6; k++) { const t = k / 6; kr.push([0, 1, 2].map(j => (1 - t) ** 2 * p1[j] + 2 * t * (1 - t) * B[j] + t * t * p2[j])); } }   // blaga krivina
        cev(m, kr, r, 20); for (let i = 1; i < kr.length; i++) { const d = zb(kr[i], kr[i - 1], -1), D = Math.hypot(...d), n = Math.max(1, Math.round(D / 2.6)); for (let k = 0; k < n; k++) { const c = zb(kr[i - 1], d, (k + 0.5) / n), e = zb(c, jed(d), 0.7); cev(m, [c, e], r + 0.35, 20); } }   // rebrasto crevo
    }
    for (const w of zidovi) { const o = w.P(0, 0, 0), u = jed(zb(w.P(1, 0, 0), o, -1)), t = telo(MAT.lajsna, { senka: false, zid: w }), z0 = o[2];   // lajsna uz pod, tamo gde nema nameštaja
        const r = podaci.ploce.filter(x => x.p && x.p[0]).map(x => x.p.flat().map(q => zb(q, o, -1))).filter(l => Math.min(...l.map(q => q[2])) < 9 && Math.min(...l.map(q => sk(q, w.n))) < 8 && Math.max(...l.map(q => sk(q, w.n))) > -2).map(l => [Math.min(...l.map(q => sk(q, u))) - 0.2, Math.max(...l.map(q => sk(q, u))) + 0.2, 0, 8]);
        for (const [a, b, c, , q] of w.prozori) if (c < 15) r.push(q === "otvorz" ? [a, b, 0, 8] : [a - 7, b + 7, 0, 8]); for (const q of w.izb || []) r.push([q.x, q.x + q.sirina, 0, 8]); for (const [a, b, c, d] of oduzmi([w.a0, w.a1, 0, 7], r)) kutija(t, w.P, a, b, -0.05, 1.4, c, d); }
    // vrata i fioke ne prolaze kroz zid ni susedni red (traženo 23.12.): ugao, odnosno hod se smanji dok ne bude slobodno
    const prepreke = podaci.ploce.filter(x => x.p && x.p[0]).map(x => { const t = x.p.flat(), g = [0, 1, 2].flatMap(i => [Math.min(...t.map(q => q[i])) + 0.4, Math.max(...t.map(q => q[i])) - 0.4]); return { p: poPloci.get(x), g }; });
    const slobodno = (p, tac) => tac.every(c => prepreke.every(o => o.p === p || c[0] < o.g[0] || c[0] > o.g[1] || c[1] < o.g[2] || c[1] > o.g[3] || c[2] < o.g[4] || c[2] > o.g[5])
        && zidovi.every(w => { const o = w.P(0, 0, 0), d = zb(c, o, -1), e = zb(w.P(1, 0, 0), o, -1), a = sk(d, e); return a < w.a0 || a > w.a1 || sk(d, w.n) > 0.5 || sk(d, w.n) < -30; }));
    for (const p of pokreti) { if (!p.lica) continue;
        if (p.vrsta === "fioka") { const tac = h => p.lica.flatMap(q => [0.05, 0.5, 0.95].flatMap(k => [0.2, 0.8].map(v => zb(q.P(q.a0 + (q.a1 - q.a0) * k, q.b1 + 0.6, q.z0 + (q.z1 - q.z0) * v), p.smer, h)))); while (p.duz > 12 && ![0.35, 0.7, 1].every(k => slobodno(p, tac(p.duz * k)))) p.duz -= 4; }
        else if (p.vrsta === "obrt" && p.osa[2] > 0.5) { const q = p.lica[0], zn = Math.sign(p.ugao), W = q.a1 - q.a0;
            const tac = u => [0.35, 0.7, 1].flatMap(k => [0.1, 0.5, 0.9].map(v => { const d = zb(q.P(p.desno ? q.a1 - W * k : q.a0 + W * k, q.b1, q.z0 + (q.z1 - q.z0) * v), p.o, -1), c = Math.cos(u), s = Math.sin(u); return [p.o[0] + d[0] * c - d[1] * s, p.o[1] + d[0] * s + d[1] * c, p.o[2] + d[2]]; }));
            const naj = [1.75, 1.66, 1.57, 1.48, 1.31, 1.13].find(u => slobodno(p, tac(u * zn))); p.ugao = (naj || 1.48) * zn; }
    }
    // susedi se otvaraju istovremeno (28.12.): vrata sa šarkama na istoj ivici ne prolaze jedna kroz drugu ni kroz tuđu ručicu, a uz fioku ili mašinu ne prelaze preko njih
    const usp = pokreti.filter(p => p.lica && p.vrsta === "obrt" && p.osa[2] > 0.5), opseg = p => { const l = p.lica.flatMap(q => [q.P(q.a0, q.b1, q.z0), q.P(q.a1, q.b1, q.z1)]); return [0, 1, 2].map(i => [Math.min(...l.map(c => c[i])), Math.max(...l.map(c => c[i]))]); };
    const opsezi = new Map(pokreti.filter(p => p.lica).map(p => [p, opseg(p)])), vis = (a, b) => Math.min(opsezi.get(a)[2][1], opsezi.get(b)[2][1]) - Math.max(opsezi.get(a)[2][0], opsezi.get(b)[2][0]) > 1;
    // fioka iza vrata (garderober, 28.12.): prvo se otvore vrata ispred nje, a kad se vrata zatvaraju, prvo se uvuče fioka
    for (const p of pokreti) if (p.vrsta === "fioka" && p.lica && !p.iza && !p.uredjaj) { const q = p.lica[0], O = q.P(0, 0, 0), u = jed(zb(q.P(1, 0, 0), O, -1)), f = jed(zb(q.P(0, 1, 0), O, -1)); const l = usp.filter(r => !r.uredjaj && vis(p, r) && r.lica.some(v => { const A = zb(v.P(v.a0, v.b1, 0), O, -1), B = zb(v.P(v.a1, v.b1, 0), O, -1), a = [sk(A, u), sk(B, u)], b = [sk(A, f), sk(B, f)]; return Math.abs(b[0] - b[1]) < 1 && b[0] > q.b1 + 1 && b[0] < q.b1 + 25 && Math.min(Math.max(...a), q.a1) - Math.max(Math.min(...a), q.a0) > 3; })); if (l.length) { p.iza = l; p.sam = false; p.unutra = true; } }
    for (const p of usp) { const q = p.lica[0], W = q.a1 - q.a0; let naj = Math.abs(p.ugao);
        for (const r of pokreti) { if (r === p || !r.lica || !vis(p, r)) continue; const o = opsezi.get(r);
            if (r.vrsta === "obrt" && r.osa[2] > 0.5) { if (r.desno !== p.desno && Math.hypot(r.o[0] - p.o[0], r.o[1] - p.o[1]) < 8) naj = Math.min(naj, pokreti.some(x => x.iza && x.iza.includes(p)) || !rucke ? 1.54 : Math.acos(Math.min(0.24, 3.6 / Math.max(12, W - 5)))); }
            else if (!r.iza && [0, 1].every(i => p.o[i] > o[i][0] - 3 && p.o[i] < o[i][1] + 3)) naj = Math.min(naj, 1.53); }
        p.ugao = naj * Math.sign(p.ugao); }
    // sudaranje u pokretu (28.12.): otvorena vrata i fioke kao kutije u prostoru; ko prvi udari u drugoga, vraća se
    for (const p of pokreti) if (p.asp) p.uz = saFrontom.filter(o => { const c = [0, 1].map(i => (p.asp[0][i] + p.asp[1][i]) / 2), d = o.P((o.q.a0 + o.q.a1) / 2, o.q.b1, 0); return o.p.vrsta !== "fioka" && Math.hypot(d[0] - c[0], d[1] - c[1]) < 45 && o.q.z0 > p.asp[0][2] - 6 && o.q.z0 < p.asp[0][2] + 12; }).map(o => o.p);
    const RUC = 3.6, telaP = (p, e) => p.lica.flatMap(q => { const o = q.P(0, 0, 0), u = jed(zb(q.P(1, 0, 0), o, -1)), f = jed(zb(q.P(0, 1, 0), o, -1)), k = (a, b) => { const c = q.P(a, b, 0); return [c[0], c[1]]; }, a0 = q.a0 + 0.3, a1 = q.a1 - 0.3, b0 = q.b0 ?? q.b1 - 1.8, H = q.z1 - q.z0;
        const R = q.ruc, kr = (x, y) => [k(R[0], x), k(R[1], x), k(R[1], y), k(R[0], y)];
        if (p.vrsta === "fioka") return [...(R ? [{ k: kr(q.b1, q.b1 + RUC + p.duz * e), z: [R[2], R[3]], rucka: true }] : []), e < 0.004 ? { k: [k(a0, b0 + 0.3), k(a1, b0 + 0.3), k(a1, q.b1 - 0.1), k(a0, q.b1 - 0.1)], z: [q.z0, q.z1] } : { k: [k(a0, q.b1 + 0.3), k(a1, q.b1 + 0.3), k(a1, q.b1 + 0.3 + p.duz * e), k(a0, q.b1 + 0.3 + p.duz * e)], z: [q.z0, q.z1] }];
        const ug = p.ugao * e; if (p.osa[2] > 0.5) { const c = Math.cos(ug), s = Math.sin(ug), r = ([x, y]) => { const d = [x - p.o[0], y - p.o[1]]; return [p.o[0] + d[0] * c - d[1] * s, p.o[1] + d[0] * s + d[1] * c]; }; return [...(R ? [{ k: kr(q.b1, q.b1 + RUC).map(r), z: [R[2], R[3]], rucka: true }] : []), { k: [k(a0, b0 + 0.3), k(a1, b0 + 0.3), k(a1, q.b1 - 0.1), k(a0, q.b1 - 0.1)].map(r), z: [q.z0, q.z1] }]; }
        const van = Math.max(0.4, H * Math.sin(Math.abs(ug))), c = Math.cos(ug); return [...(R && e < 0.004 ? [{ k: kr(q.b1, q.b1 + RUC), z: [R[2], R[3]], rucka: true }] : []), { k: [k(a0, q.b1 + 0.3), k(a1, q.b1 + 0.3), k(a1, q.b1 + van), k(a0, q.b1 + van)], z: p.klapna ? [q.z1 - H * Math.max(0, c), q.z1 + H * Math.max(0, -c)] : [q.z0 - H * Math.max(0, -c), q.z0 + H * Math.max(0, c)] }]; });
    const seku = (A, B) => { if (Math.min(A.z[1], B.z[1]) - Math.max(A.z[0], B.z[0]) < 0.6) return false; for (const F of [A.k, B.k]) for (let i = 0; i < 4; i++) { const a = F[i], b = F[(i + 1) % 4], n = [b[1] - a[1], a[0] - b[0]], d = Math.hypot(...n); if (d < 0.05) continue; const op = K => { const l = K.map(q => (q[0] * n[0] + q[1] * n[1]) / d); return [Math.min(...l), Math.max(...l)]; }, x = op(A.k), y = op(B.k); if (Math.min(x[1], y[1]) - Math.max(x[0], y[0]) < 0.3) return false; } return true; };
    const meko = t => t * t * t * (t * (t * 6 - 15) + 10), vezani = (a, b) => a.iza && a.iza.includes(b) || b.iza && b.iza.includes(a);
    // zatvoren front na susednom zidu u uglu: i njegova ručica smeta (korisnik 28.12.); na istom zidu se vrata i fioke mimoilaze
    const kutije0 = new Map(), zatv = r => kutije0.get(r) || kutije0.set(r, telaP(r, 0)).get(r), pravac = p => { const q = p.lica[0]; return jed(zb(q.P(0, 1, 0), q.P(0, 0, 0), -1)); }, parovi = new Map();
    const popreko = (p, r) => { let m = parovi.get(p); if (!m) parovi.set(p, m = new Map()); if (!m.has(r)) m.set(r, Math.abs(sk(pravac(p), pravac(r))) < 0.9 && !zatv(p).some(a => zatv(r).some(b => seku(a, b)))); return m.get(r); };
    // greške rasporeda: šta ne može da se otvori kad je sve ostalo zatvoreno; dokle = koliko se otvori (0–1), rucka = udar je u ručicu ili svojom ručicom
    const smetaju = () => { const l = []; for (const p of pokreti) { if (!p.lica || p.vrsta === "klizno" || p.vrsta === "voda" || p.uredjaj) continue; for (const r of pokreti) { if (r === p || !r.lica || r.uredjaj || r.vrsta === "klizno" || vezani(p, r) || !popreko(p, r)) continue; const B = zatv(r);
        for (let i = 1; i <= 40; i++) { const e = i / 40, par = telaP(p, e).flatMap(a => B.filter(b => seku(a, b)).map(b => a.rucka || b.rucka)); if (par.length) { l.push({ p, r, dokle: (i - 1) / 40, rucka: par.some(Boolean) }); break; } } } } return l; };
    const udara = (p, t) => { if (!p.lica || p.vrsta === "klizno") return null; const e = meko(t); if (e < 0.004) return null; const A = telaP(p, e);
        for (const r of pokreti) { if (r === p || !r.lica || r.vrsta === "klizno" || vezani(p, r) || r.t < 0.02 && !popreko(p, r)) continue; const B = r.t < 0.02 ? zatv(r) : telaP(r, meko(r.t)); if (A.some(a => B.some(b => seku(a, b)))) return r; } return null; };
    // 🧱 obloga zida (24.12.): kad se zid ispred posmatrača sakrije, sakrije se i obloga na njemu (dugme „Zidovi“ je ne gasi)
    const zO = new Map(zidovi.map(w => [w, { ...w, obloga: true }]));
    for (const t of tela) if (t.ploca && / obloge$/.test(t.ploca.naziv || "")) { const tt = t.ploca.p.flat(), raz = w => Math.max(...tt.map(q => Math.abs(sk(zb(q, w.P(0, 0, 0), -1), w.n)))), l = zidovi.filter(w => raz(w) < 8 && tt.every(v => { const s = sk(zb(v, w.P(w.a0, 0, 0), -1), jed(zb(w.P(1, 0, 0), w.P(0, 0, 0), -1))); return s > -3 && s < w.a1 - w.a0 + 3; })).sort((a, b) => raz(a) - raz(b)); if (l[0]) t.zid = zO.get(l[0]); }
    for (const t of tela) if (t.zid) t.n = t.zid.n;
    if (detalji) { const od = tela.length; staviDetalje({ podaci, lista, zidovi, zauzeto, puno, telo, kutija, cev, lice, cipelar: detalji === "cipelar", pokretna: x => poPloci.has(x) }); for (const t of tela.slice(od)) { t.detalj = true; for (let i = 0; i < t.v.length; i += 8) if (t.v[i + 2] > Z1 + 1) tacke.push([t.v[i], t.v[i + 1], t.v[i + 2] + 3]); } }   // i ono što stoji na vrhu staje u sliku
    const levo = zidovi.some(w => w.n[0] > 0.7), desno = zidovi.some(w => w.n[0] < -0.7);
    // LED trake jedna do druge su jedna linija svetla
    const trake = []; for (const [a, b] of led) { const q = trake.find(l => Math.abs(l[1][2] - a[2]) < 2 && [[1, a, b], [0, b, a]].some(([i, x]) => Math.hypot(...zb(l[i], x, -1)) < 6) && Math.abs(sk(jed(zb(l[1], l[0], -1)), jed(zb(b, a, -1)))) > 0.99); if (!q) trake.push([a, b]); else { const T = [q[0], q[1], a, b]; let n = [0, 0, -1]; for (const x of T) for (const y of T) { const d = Math.hypot(...zb(x, y, -1)); if (d > n[2]) n = [x, y, d]; } q[0] = n[0]; q[1] = n[1]; } }
    return { ledBoja: LB, matLed, udara, smetaju, lampe: [...lampe.filter(l => !l.asp), ...lampe.filter(l => l.asp)].slice(0, 10), trake: trake.sort((a, b) => Math.hypot(...zb(b[0], b[1], -1)) - Math.hypot(...zb(a[0], a[1], -1))).slice(0, 6), otvaranja: linijeOtvaranja(vrhovi).map(l => l.T), tela, pokreti, zidovi, tacke, oznake, ok: [X0, X1, Y0, Y1, dno, Z1], yaw: levo && desno ? 0.12 : desno ? -0.55 : 0.55 };
}

// ---------- 🍾 detalji za render (28.12.): čaše, flaše, voće, biljke, knjige… samo za sliku; stoje na slobodnim mestima, ne ulaze u projekat ni u cenu ----------
const DM = { boca: { boja: "#1c3322", sjaj: 1 }, etiketa: { boja: "#efe9da" }, kapa: { boja: "#6d1f24", sjaj: 0.5 }, casa: { boja: "#dfeaec", alfa: 0.26, sjaj: 1 }, vino: { boja: "#4a0d18", sjaj: 0.8 }, bela: { boja: "#f3f1ec", sjaj: 0.5 }, siva: { boja: "#8d8f8e", sjaj: 0.3 }, crna: { boja: "#25272a", sjaj: 0.4 },
    glina: { boja: "#b9785a", sjaj: 0.1 }, zemlja: { boja: "#3b2c20" }, list: { boja: "#4f7a3a", sjaj: 0.25 }, list2: { boja: "#6f9a4c", sjaj: 0.25 }, limun: { boja: "#e8c63a", sjaj: 0.4 }, jabuka: { boja: "#b3322b", sjaj: 0.6 }, zelena: { boja: "#8fae3c", sjaj: 0.6 }, drvo: { boja: "#b98a57", sjaj: 0.2 }, tamnoDrvo: { boja: "#7d5635", sjaj: 0.2 },
    ulje: { boja: "#a99a2e", sjaj: 1 }, sapun: { boja: "#7a5a3a", sjaj: 0.9 }, k1: { boja: "#31465f" }, k2: { boja: "#c9b79c" }, k3: { boja: "#8c3f35" }, k4: { boja: "#dcd8cf" }, papir: { boja: "#f4efe3" }, t1: { boja: "#dcd6cb" }, t2: { boja: "#8f9db0" }, t3: { boja: "#4b5566" }, t4: { boja: "#c5a48c" }, metal: { boja: "#d8dbde", metal: 0.85, sjaj: 1 } };
function staviDetalje({ podaci, lista, zidovi, zauzeto, puno, telo, kutija, cev, lice, cipelar, pokretna }) {
    const R0 = slucajno(4711), N = 28;
    // obrtno telo po profilu [[poluprečnik, visina], …]; glatke ivice
    const obrt = (t, Q, pr, a = 0, b = 0) => { const n = pr.map((p, i) => { const A = pr[Math.max(0, i - 1)], B = pr[Math.min(pr.length - 1, i + 1)], x = B[1] - A[1], y = A[0] - B[0], d = Math.hypot(x, y) || 1; return [x / d, y / d]; }), O = Q(a, b, 0), U = zb(Q(a + 1, b, 0), O, -1), V = zb(Q(a, b + 1, 0), O, -1);
        const v = (i, k) => { const u = k / N * Math.PI * 2, c = Math.cos(u), q = Math.sin(u), s = zb(U.map(z => z * c), V, q); return [...zb(zb(O, s, pr[i][0]), [0, 0, 1], pr[i][1]), ...jed(zb(s.map(z => z * n[i][0]), [0, 0, 1], n[i][1])), 0, 0]; };
        for (let i = 0; i + 1 < pr.length; i++) for (let k = 0; k < N; k++) for (const [x, y] of [[i, k], [i, k + 1], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i + 1, k]]) t.v.push(...v(x, y)); return t; };
    const lopta = (t, Q, a, b, z, r, s = 1) => obrt(t, Q, Array.from({ length: 13 }, (_, i) => { const u = Math.PI * i / 12; return [Math.max(0.01, Math.sin(u) * r), z + r * s - Math.cos(u) * r * s]; }), a, b);
    const listovi = (Q, m, n, r, h, z0, sir) => { for (let i = 0; i < n; i++) { const u = i * 2.39996 + R0() * 0.5, k = 0.35 + 0.65 * R0(), d = [Math.cos(u), Math.sin(u)], p = [-d[1], d[0]], q = (t, w, v) => Q(d[0] * t * r * k + p[0] * w, d[1] * t * r * k + p[1] * w, z0 + v), H = h * (1.15 - k * 0.55), w = sir * (0.7 + R0() * 0.5), t = telo(i % 3 ? m[0] : m[1]);
        const T = [[0.1, 0.12, 0], [0.45, 1, H * 0.7], [0.8, 0.85, H], [1.15, 0.05, H * 0.92]]; for (let j = 0; j < 3; j++) { const [a, b, c] = T[j], [e, f, g] = T[j + 1]; for (const zn of [-1, 1]) for (const tr of [[q(a, 0, c), q(e, 0, g), q(e, zn * w * f, g + 0.6)], [q(a, 0, c), q(e, zn * w * f, g + 0.6), q(a, zn * w * b, c + 0.6)]]) lice(t, tr); } } };
    const vaza = (Q, a, b, m = DM.bela, k = 1) => obrt(telo(m), Q, [[0.01, 0], [4 * k, 0], [6.2 * k, 5 * k], [6.4 * k, 9 * k], [4.4 * k, 15 * k], [2.6 * k, 19 * k], [3.2 * k, 22 * k], [2.7 * k, 22 * k], [2.1 * k, 19 * k]], a, b);
    const flasa = (Q, a, b, m, k = 1, e = DM.etiketa) => { obrt(telo(m), Q, [[0.01, 0], [3.6 * k, 0], [3.7 * k, 0.6], [3.7 * k, 18 * k], [3 * k, 20.5 * k], [1.5 * k, 23 * k], [1.35 * k, 29 * k], [1.5 * k, 29.2 * k], [1.5 * k, 30 * k], [0.01, 30 * k]], a, b); if (e) obrt(telo(e), Q, [[3.76 * k, 7 * k], [3.76 * k, 15 * k]], a, b); obrt(telo(DM.kapa), Q, [[1.62 * k, 25 * k], [1.62 * k, 30.2 * k], [0.01, 30.2 * k]], a, b); };
    const casaV = (Q, a, b, vino) => { obrt(telo(DM.casa), Q, [[0.01, 0], [3.3, 0.1], [3.3, 0.3], [0.45, 0.8], [0.4, 8], [1.4, 9], [3.6, 12], [4, 14.5], [3.4, 19.5]], a, b); if (vino) obrt(telo(DM.vino), Q, [[0.3, 8.9], [1.3, 9.3], [3.4, 12.1], [3.65, 13.2], [0.01, 13.2]], a, b); };
    const casa = (Q, a, b) => obrt(telo(DM.casa), Q, [[0.01, 0.2], [2.9, 0.2], [3.5, 12], [3.3, 12], [2.7, 0.9], [0.01, 0.9]], a, b);
    const knjige = (Q, n, a0 = -8) => { let a = a0; const m = [DM.k1, DM.k2, DM.k3, DM.k4, DM.siva]; for (let i = 0; i < n; i++) { const w = 2 + R0() * 2.2, h = 18 + R0() * 6; kutija(telo(m[i % 5]), Q, a, a + w, -7, 7, 0, h); kutija(telo(DM.papir), Q, a + 0.3, a + w - 0.3, -7.05, 6.7, 0.4, h + 0.05); a += w + 0.1; } return a; };
    const gomila = Q => { const m = [DM.t1, DM.t2, DM.t3, DM.t4]; let z = 0; const n = 4 + Math.floor(R0() * 2), p = Math.floor(R0() * 4); for (let i = 0; i < n; i++) { const w = 12.5 - R0() * 0.8, d = 14 - R0(), h = 3 + R0() * 1.2, t = telo(m[(i + p) % 4]); for (const [k, z0, z1] of [[0.6, 0, 0.5], [0, 0.5, h - 0.7], [0.7, h - 0.7, h - 0.1]]) kutija(t, Q, -w + k, w - k, -d + k, d - k, z + z0, z + z1); z += h; } };
    // cipela: poprečni preseci od pete do prstiju [dužina, pola širine, visina]
    const cipela = (Q, a, m, g) => { const P = [[-13, 0.6, 5.5], [-12.5, 2.9, 8.2], [-9, 3.4, 8.8], [-5, 3.3, 8], [0, 3.6, 6.4], [5, 4.3, 5], [9, 4.2, 4.2], [12, 3, 3.2], [13.4, 0.7, 2]], n = 12, tk = (i, k) => { const u = Math.PI * k / n; return Q(a - Math.cos(u) * P[i][1], P[i][0], 1.4 + Math.pow(Math.sin(u), 0.7) * (P[i][2] - 1.4)); }, t = telo(m), d = telo(g);
        for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < n; k++) { lice(t, [tk(i, k), tk(i, k + 1), tk(i + 1, k + 1)]); lice(t, [tk(i, k), tk(i + 1, k + 1), tk(i + 1, k)]); const s = k ? 1 : -1; if (k < 2) { const q = (j, z) => Q(a + s * (P[j][1] + 0.25), P[j][0], z); lice(d, [q(i, 0), q(i + 1, 0), q(i + 1, 1.6)]); lice(d, [q(i, 0), q(i + 1, 1.6), q(i, 1.6)]); } }
        const e = P.length - 1, q = (s, j, z) => Q(a + s * (P[j][1] + 0.25), P[j][0], z); for (const [j, w] of [[e, 0], [0, 0]]) lice(d, [q(-1, j, w), q(1, j, w), q(1, j, 1.6), q(-1, j, 1.6)]);
        for (let i = 1; i < 4; i++) for (let k = 3; k < 9; k++) { const u = v => [v[0], v[1], v[2] + 0.12], c = telo(m === DM.crna ? DM.siva : DM.crna); lice(c, [u(tk(i, k)), u(tk(i, k + 1)), u(tk(i + 1, k + 1))]); lice(c, [u(tk(i, k)), u(tk(i + 1, k + 1)), u(tk(i + 1, k))]); } };
    const PAR = [[DM.bela, DM.bela], [DM.crna, DM.crna], [DM.k1, DM.bela], [DM.tamnoDrvo, DM.crna], [DM.t4, DM.bela], [DM.siva, DM.bela]]; let parova = 0; const par = Q => { const [m, g] = PAR[parova++ % PAR.length]; cipela(Q, -5, m, g); cipela(Q, 5, m, g); };
    // [širina od sredine, dubina od sredine, visina, crtanje]
    const KUHINJA = [
        [15, 11, 31, Q => { obrt(telo(DM.tamnoDrvo), Q, [[0.01, 0], [13.5, 0], [14, 0.6], [14, 1.6], [13.4, 1.6], [13.2, 0.9], [0.01, 0.9]]); const T = (a, b, z) => Q(a, b, z + 0.9); flasa(T, -5, -4, DM.boca); casaV(T, 5.5, -3, true); casaV(T, 1, 6.5, true); }],
        [15, 13, 15, Q => { obrt(telo(DM.bela), Q, [[0.01, 0], [5, 0], [5, 1], [10, 4], [14, 9], [14.4, 9.4], [13.6, 9.2], [9.5, 4.8], [0.01, 2.6]]); [[-5, -3, DM.jabuka], [4.5, -5, DM.zelena], [-1, 5, DM.limun], [6.5, 3.5, DM.jabuka], [-7.5, 4, DM.zelena]].forEach(([a, b, m]) => lopta(telo(m), Q, a, b, 5, 3.8, 0.94)); lopta(telo(DM.limun), Q, 0, -0.5, 9.5, 3.5, 0.9); }],
        [10, 10, 32, Q => { obrt(telo(DM.glina), Q, [[0.01, 0], [5, 0], [6.6, 10], [7.2, 10], [7.2, 11.6], [6.4, 11.6], [6.3, 10.6]]); obrt(telo(DM.zemlja), Q, [[6.35, 10.4], [0.01, 10.8]]); listovi(Q, [DM.list, DM.list2], 46, 10, 18, 10, 2); }],
        [16, 6, 36, Q => { const kosa = (a, b, z) => Q(a, b + 3 - z * 0.17, z); kutija(telo(DM.drvo), kosa, -14, 7, -1, 1, 0, 34); const k2 = (a, b, z) => Q(a, b + 5.4 - z * 0.17, z); kutija(telo(DM.tamnoDrvo), k2, -5, 13, -0.9, 0.9, 0, 24); }],
        [15, 7, 24, Q => { [[-10, 21], [0, 17], [9.5, 13.5]].forEach(([a, h]) => { obrt(telo(DM.bela), Q, [[0.01, 0], [4.5, 0], [4.7, 0.6], [4.7, h - 2.4], [0.01, h - 2.4]], a, 0); obrt(telo(DM.drvo), Q, [[4.75, h - 2.4], [4.75, h - 0.3], [4.4, h], [0.01, h]], a, 0); }); }],
        [11, 9, 27, Q => { flasa(Q, -6, -2, DM.ulje, 0.85, null); obrt(telo(DM.crna), Q, [[0.01, 0], [2.5, 0], [2.2, 9], [2.6, 14], [1.6, 16.5], [0.01, 17]], 1.5, 0); obrt(telo(DM.drvo), Q, [[0.01, 0], [2.5, 0], [2.2, 7], [2.6, 11], [1.6, 13], [0.01, 13.4]], 7.5, 1); }],
        [12, 8, 13, Q => { casa(Q, -7, -2); casa(Q, 1, 1.5); casa(Q, 8, -2.5); }]];
    const VODA = [6, 5, 20, Q => { obrt(telo(DM.sapun), Q, [[0.01, 0], [3.1, 0], [3.2, 0.6], [3.2, 12], [2.4, 13.4], [1.1, 13.8], [1.1, 15.5], [0.01, 15.5]]); const c = telo(DM.crna); cev(c, [Q(0, 0, 15.4), Q(0, 0, 18)], 0.45); cev(c, [Q(0, 0, 18), Q(0, 4.6, 17.6)], 0.5); }];
    const POLICA = [[13, 9, 26, Q => { const a = knjige(Q, 6, -12); if (a < 6) lopta(telo(DM.siva), Q, 9, 0, 0, 3.6); }], [9, 9, 44, Q => { vaza(Q, 0, 0); listovi((a, b, z) => Q(a, b, z), [DM.list, DM.list2], 18, 9, 20, 21, 1.7); }], [10, 8, 23, Q => { vaza(Q, -4, 0, DM.crna, 0.75); vaza(Q, 5, 1, DM.glina, 0.9); }],
        [13, 10, 13, Q => { let z = 0; [DM.k1, DM.k4, DM.k3].forEach((m, i) => { kutija(telo(m), Q, -12 + i, 11 - i, -8 + i * 0.4, 8 - i * 0.4, z, z + 2.8); z += 2.8; }); obrt(telo(DM.bela), Q, [[0.01, z], [2.6, z], [4.2, z + 4], [4, z + 4], [2.2, z + 0.8], [0.01, z + 0.8]]); }], [10, 10, 32, KUHINJA[2][3]], [9, 6, 24, Q => { const k = (a, b, z) => Q(a, b + 2 - z * 0.14, z); kutija(telo(DM.crna), k, -8, 8, -0.7, 0.7, 0, 22); kutija(telo(DM.papir), k, -6.8, 6.8, 0.7, 0.8, 1.2, 20.8); kutija(telo(DM.t2), k, -4, 4, 0.8, 0.85, 5, 17); }]];
    // ravne vodoravne površine: [ploča, granice, visina]
    const okv = x => { const t = x.p.flat(), g = i => [Math.min(...t.map(q => q[i])), Math.max(...t.map(q => q[i]))]; return [...g(0), ...g(1), ...g(2)]; };
    const ploce = podaci.ploce.filter(x => x.p && x.p[0]).map(x => ({ x, g: okv(x), front: x.vrsta === "front" })), uUredjaju = k => puno.some(g => sece(g, k));
    const ravne = ploce.filter(q => !q.front && !pokretna(q.x) && q.x.vrsta !== "ledja" && q.g[5] - q.g[4] < 8 && q.g[1] - q.g[0] > 22 && q.g[3] - q.g[2] > 16 && q.x.p[0].every((c, i, A) => { const d = zb(A[(i + 1) % A.length], c, -1); return Math.abs(d[0]) < 0.2 || Math.abs(d[1]) < 0.2; }));
    const radne = ravne.filter(q => q.x.vrsta === "radna"), kuhinja = radne.length > 0 || zauzeto.length > 0, dno = Math.min(...ploce.map(q => q.g[4])), visok = Math.max(...ploce.map(q => q.g[5])) - dno > 150;
    const poG = new Map(lista.map(g => [g.id, g])), smer = q => { let g = poG.get(q.x.g); const c = [(q.g[0] + q.g[1]) / 2, (q.g[2] + q.g[3]) / 2, q.g[5]]; const w = zidovi.map(z => [z, sk(zb(c, z.P(0, 0, 0), -1), z.n)]).filter(([, d]) => d > -1 && d < 70).sort((a, b) => a[1] - b[1])[0]; return q.x.vrsta === "radna" && w ? w[0].n : g && g.f ? g.f : w ? w[0].n : [0, -1, 0]; };
    // mesto je slobodno kad u kvadru iznad površine nema ničega i kad ceo predmet stoji na ploči
    const sece = (g, k) => g[0] < k[1] && g[1] > k[0] && g[2] < k[3] && g[3] > k[2] && g[4] < k[5] && g[5] > k[4];
    const mesta = (q, W, D, H, nazad) => { const f = [...smer(q).slice(0, 2), 0], poX = Math.abs(f[0]) < 0.5, u = poX ? [1, 0, 0] : [0, 1, 0], [g0, g1, h0, h1] = q.g, zn = poX ? f[1] : f[0], A = poX ? [g0, g1] : [h0, h1], B = poX ? [h0, h1] : [g0, g1], l = [], iza = zn > 0 ? B[0] : B[1], z = q.g[5];
        const dub = B[1] - B[0]; if (dub < D * 2 + 1) return l; const b = iza + Math.sign(zn) * Math.min(D + (nazad ? 3 : 1), dub - D - 0.5) * 1, bs = nazad ? [b] : [(B[0] + B[1]) / 2];
        for (let a = A[0] + W + 1; a <= A[1] - W - 1; a += 5) for (const bb of bs) { const c = poX ? [a, bb, z] : [bb, a, z], k = [c[0] - (poX ? W : D), c[0] + (poX ? W : D), c[1] - (poX ? D : W), c[1] + (poX ? D : W), z + 0.3, z + H + 0.5];
            if (uUredjaju(k) || ploce.some(p => p !== q && sece(p.g, k)) || zauzeto.some(o => Math.abs(o.c[2] - z) < 12 && Math.hypot(o.c[0] - c[0], o.c[1] - c[1]) < o.r + Math.min(W, 12))) continue;
            const napred = [...k]; const i = poX ? 2 : 0; if (zn > 0) napred[i + 1] += 70; else napred[i] -= 70; l.push({ c, k, u, f, zatv: ploce.some(p => p.front && sece(p.g, napred)), q }); }
        return l; };
    const zauzmi = (m, d) => { d[3]((a, b, z) => zb(zb(zb(m.c, m.u, a), m.f, b), [0, 0, 1], z)); zauzeto.push({ c: m.c, r: Math.max(d[0], d[1]) + 2, detalj: true }); };
    const razmak = m => Math.min(130, ...zauzeto.filter(o => o.detalj && Math.abs(o.c[2] - m.c[2]) < 60).map(o => Math.hypot(...zb(o.c, m.c, -1))));
    const naj = (l, ocena) => l.map(m => [m, ocena(m)]).sort((a, b) => b[1] - a[1])[0];
    if (kuhinja) {
        const gde = radne.length ? radne : ravne.filter(q => q.g[5] - dno > 70 && q.g[5] - dno < 115), voda = zauzeto.find(o => o.voda);
        if (voda) { const m = naj(gde.flatMap(q => mesta(q, VODA[0], VODA[1], VODA[2], true)), m => -Math.hypot(...zb(m.c, voda.c, -1))); if (m && m[1] > -90) zauzmi(m[0], VODA); }
        for (const d of KUHINJA) { const m = naj(gde.flatMap(q => mesta(q, d[0], d[1], d[2], true)).filter(m => !m.zatv), m => razmak(m) + R0() * 14); if (m && m[1] > 34) zauzmi(m[0], d); }
    }
    for (const q of ploce) if (/iza tv/i.test(q.x.naziv)) {                 // televizor ispred deko maske
        const f = [...smer(q).slice(0, 2), 0].map(v => Math.round(v)), u = [f[1] ? 1 : 0, f[0] ? 1 : 0, 0], [a, b, c, d, z0, z1] = q.g, sir = f[1] ? b - a : d - c, W = Math.min(146, sir * 0.8, (z1 - z0) * 0.85 / 0.575), H = W * 0.575, O = [f[0] > 0 ? b : f[0] < 0 ? a : (a + b) / 2, f[1] > 0 ? d : f[1] < 0 ? c : (c + d) / 2, (z0 + z1) / 2 - H / 2], P = (x, y, z) => zb(zb(zb(O, u, x), f, y), [0, 0, 1], z);
        if (!f[0] === !f[1]) continue; kutija(telo(DM.crna), P, -W * 0.3, W * 0.3, 0, 3, H * 0.25, H * 0.75); kutija(telo(DM.crna), P, -W / 2, W / 2, 3, 5.4, 0, H); kutija(telo({ boja: "#07090c", sjaj: 1 }), P, -W / 2 + 0.7, W / 2 - 0.7, 5.4, 5.5, 1.4, H - 0.7);
        ploce.push({ x: { vrsta: "tv" }, g: [Math.min(P(-W / 2, 0, 0)[0], P(W / 2, 6, 0)[0]), Math.max(P(-W / 2, 0, 0)[0], P(W / 2, 6, 0)[0]), Math.min(P(-W / 2, 0, 0)[1], P(W / 2, 6, 0)[1]), Math.max(P(-W / 2, 0, 0)[1], P(W / 2, 6, 0)[1]), O[2], O[2] + H] }); break; }
    // otvorene police i komode: knjige, vaze, biljka; u visokom ormaru iza vrata složen veš (vidi se kad se vrata otvore)
    const uVitrini = new Set(lista.filter(g => /^(?!.*maska).*\bvitrina/i.test(g.naziv || "")).map(g => g.id)), otv = ravne.filter(q => !uVitrini.has(q.x.g) && q.x.vrsta !== "radna" && (!kuhinja || q.g[5] - dno > 125)); let i = 0, ves = 0;
    for (const q of ravne) if (uVitrini.has(q.x.g) && !/vrh|lajsn/i.test(q.x.naziv)) {   // vitrina: flaše u redu na svakoj polici, desno je mesto za LED
        const g = poG.get(q.x.g), P = (a, b, z) => [g.u[0] * a + g.f[0] * b, g.u[1] * a + g.f[1] * b, z], [a0, a1, b0, b1] = g.ok, n = Math.floor((a1 - a0 - 10) / 8.6), M = [DM.boca, DM.vino, DM.ulje, DM.boca, DM.vino];
        for (let k = 0; k < n; k++) flasa((a, b, z) => P(a0 + 7 + (k + 0) * (a1 - a0 - 15) / Math.max(1, n - 1) + a, (b0 + b1) / 2 + b, q.g[5] + z), 0, 0, M[(k + Math.round(q.g[5] / 36)) % 5], 0.93 - (k % 3) * 0.05); }
    for (const q of otv.sort((a, b) => b.g[5] - a.g[5])) { if (q.g[5] - dno > 205 || q.g[5] - dno < 12) continue; const duz = Math.max(q.g[1] - q.g[0], q.g[3] - q.g[2]), kom = Math.min(4, Math.max(1, Math.round(duz / 65)));
        for (let k = 0; k < kom && i < 14; k++) for (let p = 0; p < POLICA.length; p++) { const d = POLICA[(i + p) % POLICA.length], m = naj(mesta(q, d[0], d[1], d[2], false).filter(m => !m.zatv), m => razmak(m) + R0() * 10); if (m && m[1] > 30) { zauzmi(m[0], d); i += p + 1; break; } }
        if (cipelar || !kuhinja && visok) for (let k = 0; k < 4 && ves < 24; k++) { const d = cipelar ? [10, 13.6, 10, par] : [14, 15, 23, gomila], m = naj(mesta(q, ...d.slice(0, 3), false).filter(m => m.zatv), m => razmak(m) - Math.abs(R0())); if (m && m[1] > (cipelar ? 23 : 32)) { zauzmi(m[0], d); ves++; } else break; } }
}

// zidovi kako ih prikaz vidi (tlocrt za izbor boje): slovo, krajevi i pravac u sobu; ok = okvir nameštaja
export function zidoviPrikaza(podaci, opcije = {}) { const s = napraviScenu(podaci, opcije); return { ok: s.ok, zidovi: s.zidovi.filter(w => !w.mer).map(w => ({ kljuc: w.kz, a: w.P(w.a0, 0, 0), b: w.P(w.a1, 0, 0), n: w.n })) }; }

// ---------- crtanje ----------
const VS = `#version 300 es
layout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in vec2 t;
uniform mat4 m,ms;uniform vec2 pom;out vec3 w,N;out vec2 T;out vec4 S;
void main(){w=a;N=n;T=t;S=ms*vec4(a,1.);gl_Position=m*vec4(a,1.);gl_Position.xy+=pom*gl_Position.w;}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;precision highp sampler2DArrayShadow;
in vec3 w,N;in vec2 T;in vec4 S;out vec4 o;
uniform sampler2D slika;uniform sampler2DShadow senke,senkeD;uniform sampler2DArrayShadow senkeL;uniform mat4 ms,mD,mL[10];uniform vec4 pL[10];uniform vec3 cL,cD,La[6],Lb[6],amb,poD;uniform int nL,nD;uniform vec2 mek;
uniform vec3 oko,L,bl,boja,poz;uniform vec4 s;uniform vec3 pod;uniform float ima,svetli,zivo;uniform sampler2D odraz,ogSl;uniform vec4 ekr,klip,ogR;uniform vec2 ogE;
float vid(vec3 p,vec3 n){vec4 q=ms*vec4(p+n*.45+L*.25,1.);vec3 c=q.xyz*.5+.5;if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.))))return 1.;float k=1./2048.,v=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)v+=texture(senke,vec3(c.xy+vec2(i,j)*k,c.z-.0006));return v/9.;}
vec3 okolina(vec3 r){float g=smoothstep(-.35,.65,r.z);vec3 c=mix(vec3(.30,.26,.22),vec3(.95,.95,.94),g);float a=smoothstep(.82,.9,dot(normalize(r),normalize(vec3(-.55,-.7,.42))));return (c+a*vec3(1.5,1.5,1.4))*zivo;}
// reflektori u plafonu: svaki ima svoju mapu senki, ivica senke je meka jer se tačka uzorkovanja pomera
vec3 lampe(vec3 p,vec3 n,vec3 V,out vec3 sp){float z=0.,q=0.;for(int i=0;i<nL;i++){vec3 d=pL[i].xyz-p;float r=length(d);if(r>460.)continue;d/=r;float a=dot(n,d);if(a<=0.||d.z<=.35)continue;vec4 c=mL[i]*vec4(p+n*(.5+r*.008*(1.-a))+d*.5,1.);if(c.w<=0.)continue;vec3 k=c.xyz/c.w;k.xy+=mek*(1.+2.*fract(float(i)*.618));k=k*.5+.5;
if(any(lessThan(k.xy,vec2(0.)))||any(greaterThan(k.xy,vec2(1.))))continue;float v=texture(senkeL,vec4(k.xy,float(i),min(k.z-.00012,1.)))*pL[i].w*smoothstep(.4,.93,d.z)*40000./(r*r+900.)*(1.-smoothstep(380.,460.,r));z+=a*v;q+=pow(max(dot(reflect(-V,n),d),0.),220.)*v;}sp=cL*q;return cL*z;}
// LED traka: svetlo duge linije ispod visećih elemenata
vec3 traka(vec3 p,vec3 n){float e=0.;for(int i=0;i<nD;i++){vec3 u=Lb[i]-La[i];float l=length(u);u/=l;vec3 a=La[i]-p;if(a.z<=.05||a.z>75.)continue;float t=dot(a,u);vec3 r=a-u*t;float d=length(r);r/=d;float x=t/sqrt(t*t+d*d),y=(t+l)/sqrt((t+l)*(t+l)+d*d);e+=max(dot(n,r),0.)*(.4+.6*max(r.z,0.))*(y-x)*22./(d+5.)*(1.-smoothstep(58.,75.,a.z));}
if(e<=0.)return vec3(0.);float v=1.;vec4 c=mD*vec4(p+n*min(1.4,.4+distance(p,poD)*.012),1.);if(c.w>0.&&distance(p,poD)<110.){vec3 k=c.xyz/c.w*.5+.5;if(all(greaterThan(k.xy,vec2(0.)))&&all(lessThan(k.xy,vec2(1.))))v=mix(.25,1.,texture(senkeD,vec3(k.xy,k.z-.0004)));}return cD*e*v;}
void main(){if(dot(w,klip.xyz)<klip.w)discard;vec3 V=normalize(oko-w),n=normalize(N);if(dot(n,V)<0.)n=-n;vec3 n0=n;
vec4 tx=texture(slika,T);vec3 al=ima>.5?pow(tx.rgb,vec3(2.2)):boja;float a=s.z,h=1.;
if(svetli>0.){o=vec4(al*svetli,a<1.?a*(ima>.5?tx.a:1.):1.);return;}
if(ima>.5){h=dot(tx.rgb,vec3(.333));vec3 x=dFdx(w),y=dFdy(w),r1=cross(y,n),r2=cross(n,x);float d=dot(x,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*.045;if(abs(d)>1e-9)n=normalize(abs(d)*n-g);h=.6+.65*h;}
float nl=max(dot(n,L),0.),v=dot(n0,L)>0.?vid(w,n0):0.;vec3 sj;vec3 la=lampe(w,n,V,sj);
vec3 c=al*(amb*mix(vec3(.94,.80,.66),vec3(1.12,1.14,1.17),n.z*.5+.5)+bl*nl*v+la+traka(w,n)+s.w);
float nv=max(dot(n,V),0.),F=.04+.96*pow(1.-nv,5.);vec3 e=okolina(reflect(-V,n));
if(pod.z>0.&&ekr.x>0.){float d=length(w.xy-pod.xy)/pod.z;vec3 r=texture(odraz,gl_FragCoord.xy/ekr.xy+ekr.zw+(n.xy-n0.xy)*.06).rgb;c=mix(c,r,(.07+.45*pow(1.-nv,3.))*h*(1.-smoothstep(.45,1.1,d)));}
else c+=(e*F*(.45+.55*v)+sj*.5)*s.x*h;c=mix(c,al*e*(.55+.45*v)+al*la*.35,s.y);
if(a<1.)a=clamp(a+F*s.x,0.,1.);
if(pod.z<0.)c=al*(vec3(.60,.585,.56)*zivo+cL*.10);if(pod.z!=0.){float d=length(w.xy-pod.xy)/abs(pod.z);c=mix(c,poz,smoothstep(.55,1.25,d));}
if(ogE.x>0.&&abs(dot(w,ogR.xyz)-ogR.w)<.25&&abs(dot(n0,ogR.xyz))>.995)c=texture(ogSl,gl_FragCoord.xy/ogE).rgb*vec3(.9,.93,.93);
o=vec4(c,a);}`;
const VSS = `#version 300 es
layout(location=0) in vec3 a;uniform mat4 m;void main(){gl_Position=m*vec4(a,1.);}`;
// slika u pokretu (29.12.): sva svetla odjednom, jedno crtanje umesto šest; discard samo u ogledalu (inače telefon crta i ono što se ne vidi)
const zam = (s, l) => { for (const [a, b] of l) { if (!s.includes(a)) throw new Error("šejder: " + a.slice(0, 40)); s = s.replace(a, b); } return s; };
const KLIP = "if(dot(w,klip.xyz)<klip.w)discard;", FS0 = zam(FS, [[KLIP, ""]]);
const VSB = `#version 300 es
invariant gl_Position;layout(location=0) in vec3 a;layout(location=1) in vec3 n;layout(location=2) in vec2 t;
uniform mat4 m;out vec3 w,N;out vec2 T;void main(){w=a;N=n;T=t;gl_Position=m*vec4(a,1.);}`;
const VSD = `#version 300 es
invariant gl_Position;layout(location=0) in vec3 a;uniform mat4 m;void main(){gl_Position=m*vec4(a,1.);}`;
const FSBK = zam(FS, [["in vec4 S;", ""], ["uniform sampler2DShadow senke,senkeD;", "uniform sampler2DArrayShadow senke,senkeD;uniform mat4 mB[6],mDB[6];uniform vec3 LB[6],bB[6],poB[6];uniform float slB[6];uniform int nB;"],
    [/float vid\([^]*?return v\/9\.;\}/.exec(FS)[0], "float vid(int i,vec3 p,vec3 n){vec4 q=mB[i]*vec4(p+n*.55+LB[i]*.3,1.);vec3 c=q.xyz*.5+.5;if(any(lessThan(c,vec3(0.)))||any(greaterThan(c,vec3(1.))))return 1.;float k=.75/1024.,z=c.z-.0009;return .25*(texture(senke,vec4(c.xy+vec2(-k,-.4*k),slB[i],z))+texture(senke,vec4(c.xy+vec2(.4*k,-k),slB[i],z))+texture(senke,vec4(c.xy+vec2(k,.4*k),slB[i],z))+texture(senke,vec4(c.xy+vec2(-.4*k,k),slB[i],z)));}"],
    [/float v=1\.;vec4 c=mD[^]*?return cD\*e\*v;\}/.exec(FS)[0], "float v=0.;for(int i=0;i<nB;i++){float r=1.,d=distance(p,poB[i]);if(d<110.){vec4 c=mDB[i]*vec4(p+n*min(1.6,.6+d*.012),1.);if(c.w>0.){vec3 k=c.xyz/c.w*.5+.5;if(all(greaterThan(k.xy,vec2(0.)))&&all(lessThan(k.xy,vec2(1.))))r=mix(.25,1.,texture(senkeD,vec4(k.xy,slB[i],k.z-.0006)));}}v+=r;}return cD*e*v/float(nB);}"],
    ["float nl=max(dot(n,L),0.),v=dot(n0,L)>0.?vid(w,n0):0.;", "float v=0.;vec3 sB=vec3(0.);for(int i=0;i<nB;i++)if(dot(n0,LB[i])>0.){float q=vid(i,w,n0);v+=q;sB+=bB[i]*max(dot(n,LB[i]),0.)*q;}v/=float(nB);"], ["bl*nl*v", "sB"]]), FSB = zam(FSBK, [[KLIP, ""]]);
const FSS = `#version 300 es
precision mediump float;void main(){}`;
const VSP = `#version 300 es
out vec2 t;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);t=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FSZ = `#version 300 es
precision highp float;in vec2 t;out vec4 o;uniform sampler2D x;void main(){o=vec4(texture(x,t).rgb,1.);}`;
const FSK = `#version 300 es
precision highp float;in vec2 t;out vec4 o;uniform sampler2D x,y,sj;uniform float n,ny,mz;
vec3 sl(float l,vec2 q){vec3 c=vec3(0.);if(mz>0.)c+=textureLod(x,q,l).rgb*(mz/n);if(mz<1.)c+=textureLod(y,q,l).rgb*((1.-mz)/ny);return c;}
void main(){vec3 c=sl(0.,t)*1.06;c+=texture(sj,t).rgb;vec3 h=.55+.45*(1.-exp(-(c-.55)/.45));c=mix(c,h,step(.55,c));vec3 q=pow(c,vec3(1./2.2));q=mix(q,q*q*(3.-2.*q),.22);vec2 k=(t-.5)*vec2(1.,.9);q*=1.-.16*smoothstep(.25,.75,dot(k,k)*2.);o=vec4(q,1.);}`;
const FSJ = `#version 300 es
precision highp float;in vec2 t;out vec4 o;uniform sampler2D x,y;uniform float n,ny,mz;uniform vec2 e;
vec3 sl(float l,vec2 q){vec3 c=vec3(0.);if(mz>0.)c+=textureLod(x,q,l).rgb*(mz/n);if(mz<1.)c+=textureLod(y,q,l).rgb*((1.-mz)/ny);return c;}
void main(){vec3 b=vec3(0.);for(float l=2.;l<5.5;l+=1.)for(int i=0;i<4;i++)b+=max(sl(l,t+e*exp2(l)*(vec2(i&1,i>>1)-.5)*1.4)-1.05,0.);o=vec4(min(b,vec3(4.))*.05,1.);}`;   // sjaj oko svetla: računa se u maloj slici
const POZADINA = [0.80, 0.775, 0.735], VECE = [0.10, 0.088, 0.078];
const mnozi = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
const gledaj = (o, c, g = [0, 0, 1]) => { const z = jed(zb(o, c, -1)), x = jed(vek(Math.abs(z[2]) > 0.995 ? [0, 1, 0] : g, z)), y = vek(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -sk(x, o), -sk(y, o), -sk(z, o), 1]); };
const PROVERA = () => { try { const gl = document.createElement("canvas").getContext("webgl2"); const ok = !!(gl && gl.getExtension("EXT_color_buffer_float")); gl && gl.getExtension("WEBGL_lose_context")?.loseContext(); return ok; } catch (e) { return false; } };

// mesto odvoda aspiratora iz mera prostora: { zid, x, z } ili null
export const odvodAspiratora = m => m && typeof m.aspirator === "number" ? { zid: m.aspiratorZid || "A", x: m.aspirator, z: Number(m.aspiratorVisina) || 0 } : null;
// Vraća element; el.k3 = { otvoriSve(da), slika() → Blob, zatvori(), stanje }
export function prikazKupca(podaci, opcije = {}) {
    const omot = document.createElement("div"); omot.className = "k3";
    if (!PROVERA()) { omot.innerHTML = `<p class="opis">Ovaj uređaj ne podržava prikaz za kupca (WebGL 2). Otvorite ga na drugom računaru ili telefonu.</p>`; omot.k3 = { otvoriSve() { }, slika: async () => null, gotovaSlika: async () => null, zatvori() { }, stanje: {} }; return omot; }
    const sc = napraviScenu(podaci, opcije), platno = document.createElement("canvas"); platno.className = "k3-platno"; platno.tabIndex = 0; platno.setAttribute("aria-label", "3D prikaz za kupca"); omot.append(platno);
    const gl = platno.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true }); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear");
    const an = gl.getExtension("EXT_texture_filter_anisotropic");
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; return { p, u: n => n in u ? u[n] : u[n] = gl.getUniformLocation(p, n) }; };
    const lenj = (v, f) => { let p = null; return () => p || (p = prog(v, f)); }, G0 = prog(VS, FS0), GK = lenj(VS, FS), GB = prog(VSB, FSB), GBK = lenj(VSB, FSBK), DU = lenj(VSD, FSS), SE = prog(VSS, FSS), ZB = prog(VSP, FSZ), KR = prog(VSP, FSK), SJ = prog(VSP, FSJ), sj = { t: gl.createTexture(), f: gl.createFramebuffer() };
    const [X0, X1, Y0, Y1, Z0, Z1] = sc.ok, C = [(X0 + X1) / 2, (Y0 + Y1) / 2, (Z0 + Z1) / 2], Rs = Math.hypot(X1 - X0, Y1 - Y0, Z1 - Z0) / 2 + 12;
    const POC = { yaw: opcije.yaw ?? sc.yaw, pitch: opcije.pitch ?? 0.16, zum: 1, cilj: [C[0], C[1], Z0 + (Z1 - Z0) * 0.47] }, S = { ...POC, cilj: [...POC.cilj], rucke: opcije.ruckeVidljive !== false, detalji: opcije.detaljiVidljivi !== false };

    // slike dezena → teksture (dok se slika ne učita: jednobojno)
    const tek = new Map(), prazna = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, prazna); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    let mrtav = false, dezeniP = null; const cekaSlike = [], sekt = opcije.dezeniKupca && opcije.dezenZa ? sektoriModela(podaci, opcije.dezenZa) : new Map();
    const uTeksturu = (c, ponovi) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !ponovi); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, ponovi ? gl.REPEAT : gl.MIRRORED_REPEAT);   // ogledalo: bez vidljivog spoja slike
        if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); return t; };
    const ucitaj = src => new Promise((ok, ne) => { const i = new Image(); if (/^https?:/.test(src) && new URL(src).origin !== location.origin) i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = ne; i.src = src; });
    // neke slike proizvođača imaju god položeno: prepoznaje se po tome gde se boja više menja, pa se slika uspravi
    const godPolozen = c => { const N = 96, p = platno2d(N, N, q => q.drawImage(c, 0, 0, N, N)).getContext("2d").getImageData(0, 0, N, N).data, s = (x, y) => p[(y * N + x) * 4] + p[(y * N + x) * 4 + 1] + p[(y * N + x) * 4 + 2]; let dx = 0, dy = 0;
        for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { dx += Math.abs(s(x + 1, y) - s(x, y)); dy += Math.abs(s(x, y + 1) - s(x, y)); } return dy > dx * 1.2; };
    async function tekstura(m) {
        if (tek.has(m)) return; tek.set(m, null);
        if (m.slika) { tek.set(m, uTeksturu(m.slika(), m.ponovi || !!m.kljuc)); return; }
        if (m.url) { try { const i = await ucitaj(m.url); if (mrtav) return; tek.set(m, uTeksturu(platno2d(1024, 1024, q => q.drawImage(i, 0, 0, 1024, 1024)), false)); iznova(); } catch (e) { } return; }   // slika na zidu
        const d = m.dezen, ime = String(d.slika || d.img || "").split("/").pop();
        for (const src of [...new Set([m.lokal, d.slika, d.img, ime && "podaci/dezeni-mini/" + ime])].filter(Boolean)) try {
            const i = await ucitaj(src); if (i.naturalWidth < 8) continue; if (mrtav) return;
            const [x, y, w, h] = Array.isArray(d.isecak) ? d.isecak : [0, 0, 1, 1], W = i.naturalWidth * w, H = i.naturalHeight * h, a = Array.isArray(d.isecak) ? null : Math.min(W, H);
            const c = platno2d(1024, 1024, q => a ? q.drawImage(i, (W - a) / 2, (H - a) / 2, a, a, 0, 0, 1024, 1024) : q.drawImage(i, i.naturalWidth * x, i.naturalHeight * y, W, H, 0, 0, 1024, 1024));
            if (d.v === "J") { const q = platno2d(1, 1, z => z.drawImage(c, 256, 256, 512, 512, 0, 0, 1, 1)).getContext("2d").getImageData(0, 0, 1, 1).data; m.l = [q[0], q[1], q[2]].map(v => Math.pow(v / 255, 2.2)); iznova(); return; }   // jednobojni: čista boja, bez ivica slike
            tek.set(m, uTeksturu(godPolozen(c) || POLOZEN_GOD.test(d.s) ? platno2d(1024, 1024, q => { q.translate(1024, 0); q.rotate(Math.PI / 2); q.drawImage(c, 0, 0); }) : c, false)); iznova(); return;
        } catch (e) { }
    }
    // tela istog materijala u jednom crtanju; providna poslednja
    let red = []; const poredaj = () => {
    const grupe = new Map(); for (const t of sc.tela) { const k = t.zid ? t.zid : t.senka ? "n" : "p", r = grupe.get(t.mat) || grupe.set(t.mat, new Map()).get(t.mat); if (!r.has(k)) r.set(k, []); r.get(k).push(t); if (t.mat.slika || t.mat.dezen || t.mat.url) cekaSlike.push(tekstura(t.mat)); }
    red = [...grupe].flatMap(([mat, r]) => [...r].map(([k, l]) => ({ mat, l, zid: typeof k === "object" ? k : null, senka: k === "n" && !(mat.alfa < 1) }))).sort((a, b) => (b.senka - a.senka) || ((a.mat.alfa || 1) < 1) - ((b.mat.alfa || 1) < 1)); };
    poredaj();
    const bafer = gl.createBuffer(); const sveze = new Set(); let sveV = new Float32Array(sc.tela.reduce((s, t) => s + t.v.length, 0)), brSenke = 0;
    for (const t of sc.tela) if (!(t.v instanceof Float32Array)) t.v = new Float32Array(t.v);
    // vrata u pokretu: računa se i šalje samo ono što se pomera, a ne ceo nameštaj
    function pomeriGeometriju() {
        if (!red.length || sc.tela.some(t => t.pokret && t.pokret.vrsta === "voda" && t.eB !== undefined && t.eB !== t.pokret.t)) return sloziGeometriju();
        gl.bindBuffer(gl.ARRAY_BUFFER, bafer); for (const r of red) for (const t of r.l) if (t.pokret && t.eB !== undefined && t.eB !== t.pokret.t) { const od = t.od; upisi(t, od); gl.bufferSubData(gl.ARRAY_BUFFER, od * 4, sveV, od, t.do - od); }
        lampeStare = true; sveze.clear(); }
    function upisi(t, i) {

                const p = t.pokret; t.eB = p ? p.t : 0; const e = p ? p.t * p.t * p.t * (p.t * (p.t * 6 - 15) + 10) : 0;
                if (p && p.vrsta === "voda") { t.od = i; if (e) { const v = t.v; for (let j = 0; j < v.length; j += 8) { for (let k = 0; k < 8; k++) sveV[i + k] = v[j + k]; if (!t.mat.zar) sveV[i + 2] = t.vodaOd - (t.vodaOd - v[j + 2]) * e; i += 8; } } t.do = i; return i; }   // meko kreće i meko staje (kao šarka i klizač sa usporivačem)
               
                if (!e) { sveV.set(t.v, i); t.od = i; i += t.v.length; t.do = i; return i; }
                const v = t.v, ug = p.vrsta === "obrt" ? p.ugao * e : 0, c = Math.cos(ug), s = Math.sin(ug), k = p.osa, ob = q => { const x = vek(k, q), d = sk(k, q) * (1 - c); return [q[0] * c + x[0] * s + k[0] * d, q[1] * c + x[1] * s + k[1] * d, q[2] * c + x[2] * s + k[2] * d]; };
                t.od = i;
                if (t.strut) { const { S0, F0, d } = t.strut, F1 = zb(ob(zb(F0, p.o, -1)), p.o), v0 = jed(zb(F0, S0, -1)), v1 = jed(zb(F1, S0, -1)), c1 = sk(v0, v1), s1 = sk(vek(v0, v1), k), A0 = d === "S" ? S0 : F0, A1 = d === "S" ? S0 : F1, o2 = q => { const x = vek(k, q), y = sk(k, q) * (1 - c1); return [q[0] * c1 + x[0] * s1 + k[0] * y, q[1] * c1 + x[1] * s1 + k[1] * y, q[2] * c1 + x[2] * s1 + k[2] * y]; };
                    for (let j = 0; j < v.length; j += 8) { sveV.set(zb(o2(zb([v[j], v[j + 1], v[j + 2]], A0, -1)), A1), i); sveV.set(o2([v[j + 3], v[j + 4], v[j + 5]]), i + 3); i += 8; } t.do = i; return i; }
                for (let j = 0; j < v.length; j += 8) { let a = [v[j], v[j + 1], v[j + 2]], n = [v[j + 3], v[j + 4], v[j + 5]]; if (ug) { a = zb(ob(zb(a, p.o, -1)), p.o); n = ob(n); } else a = zb(a, p.smer, p.duz * e); sveV.set(a, i); sveV.set(n, i + 3); sveV[i + 6] = v[j + 6]; sveV[i + 7] = v[j + 7]; i += 8; }
                t.do = i;  return i; }
    function sloziGeometriju() {
        let i = 0; brSenke = 0; for (const t of sc.tela) t.eB = undefined;
        for (const r of red) { r.od = i / 8; for (const t of r.l) if (!(t.rucka && !S.rucke || t.detalj && !S.detalji)) i = upisi(t, i);
            r.n = i / 8 - r.od; if (r.senka) brSenke = i / 8; }
        gl.bindBuffer(gl.ARRAY_BUFFER, bafer); gl.bufferData(gl.ARRAY_BUFFER, sveV, gl.DYNAMIC_DRAW); lampeStare = true; sveze.clear();
    }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, bafer); [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); });
    // mapa senki
    const VSEN = 2048, VLAM = 1024, tS = gl.createTexture(), fS = gl.createFramebuffer(), tD = gl.createTexture(), fD = gl.createFramebuffer(), tL = gl.createTexture(), fL = gl.createFramebuffer(), LAMPE = sc.lampe, TRAKE = sc.trake;
    const zaSenke = (vrsta, t) => { for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(vrsta, p, v); };
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tL); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, VLAM, VLAM, Math.max(1, LAMPE.length)); zaSenke(gl.TEXTURE_2D_ARRAY);
    gl.bindTexture(gl.TEXTURE_2D, tD); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, VLAM, VLAM); zaSenke(gl.TEXTURE_2D); gl.bindFramebuffer(gl.FRAMEBUFFER, fD); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tD, 0); gl.drawBuffers([gl.NONE]);
    // pogled lampe na dole: široka kupa
    const izLampe = (p, ugao, blizu) => { const f = 1 / Math.tan(ugao / 2), n = blizu, d = 900; return mnozi(new Float32Array([f, 0, 0, 0, 0, f, 0, 0, 0, 0, (d + n) / (n - d), -1, 0, 0, 2 * d * n / (n - d), 0]), gledaj(p, zb(p, [0, 0, 1], -100))); };
    const mL = new Float32Array(16 * 10), pL = new Float32Array(4 * 10); LAMPE.forEach((l, i) => { mL.set(izLampe(l.p, 2.32, 6), i * 16); pL.set([...l.p, l.jac], i * 4); }); let lampeStare = true;
    function senkeLampi() { lampeStare = false; if (!LAMPE.length) return; gl.bindFramebuffer(gl.FRAMEBUFFER, fL); gl.drawBuffers([gl.NONE]); gl.viewport(0, 0, VLAM, VLAM); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.useProgram(SE.p);
        LAMPE.forEach((l, i) => { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, tL, 0, i); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(SE.u("m"), false, mL.subarray(i * 16, i * 16 + 16)); gl.drawArrays(gl.TRIANGLES, 0, brSenke); }); gl.disable(gl.POLYGON_OFFSET_FILL); }
    gl.bindTexture(gl.TEXTURE_2D, tS); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, VSEN, VSEN);
    for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fS); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tS, 0); gl.drawBuffers([gl.NONE]);
    const cilj = () => ({ t: gl.createTexture(), f: gl.createFramebuffer() }), A = cilj(), O = cilj(); const Z = cilj(); const dub = gl.createRenderbuffer(), dubO = gl.createRenderbuffer(); let vel = "";
    // 🪞 ogledalo (28.12.): prava slika prostora – ista scena iz ogledane tačke; važi najveća ravan ogledala, a ogledalo na otvorenim vratima dobija samo sjaj
    const OG = (() => { const l = []; for (const t of sc.tela) if (t.mat === MAT.ogledalo) for (let i = 0; i < t.v.length; i += 24) { const a = t.v.slice(i, i + 3), b = t.v.slice(i + 8, i + 11), c = t.v.slice(i + 16, i + 19), v = vek(zb(b, a, -1), zb(c, a, -1)), pov = Math.hypot(...v); if (pov < 40) continue; let n = v.map(x => x / pov); if (n[0] + n[1] * 1.7 + n[2] * 2.3 < 0) n = n.map(x => -x); const d = sk(n, a), q = l.find(o => sk(o.n, n) > 0.999 && Math.abs(o.d1 - d) < 2.5); if (q) { q.pov += pov; q.d0 = Math.min(q.d0, d); q.d1 = Math.max(q.d1, d); } else l.push({ n, d0: d, d1: d, pov }); } return l.sort((a, b) => b.pov - a.pov)[0] || null; })(), Q = OG ? { t: gl.createTexture(), f: gl.createFramebuffer() } : null;
    const ogRavan = oko => !OG ? null : sk(oko, OG.n) > OG.d1 + 1 ? { n: OG.n, d: OG.d1 } : sk(oko, OG.n) < OG.d0 - 1 ? { n: OG.n.map(v => -v), d: -OG.d0 } : null;
    function velicina() {
        const dpr = Math.min(2, window.devicePixelRatio || 1), W = S.vel ? S.vel[0] : Math.round(platno.clientWidth * dpr), H = S.vel ? S.vel[1] : Math.round(platno.clientHeight * dpr); if (!W || !H) return false;
        if (vel === W + "x" + H) return true; vel = W + "x" + H; platno.width = W; platno.height = H;
        for (const c of [A, Z]) { gl.bindTexture(gl.TEXTURE_2D, c.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, c !== A ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
            gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.t, 0); }
        gl.bindRenderbuffer(gl.RENDERBUFFER, dub); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dub);
        if (Q) { gl.bindTexture(gl.TEXTURE_2D, Q.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.bindFramebuffer(gl.FRAMEBUFFER, Q.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, Q.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dub); }
        {   // odraz u podu: pola rezolucije
            const w = Math.max(1, W >> 1), h = Math.max(1, H >> 1); gl.bindTexture(gl.TEXTURE_2D, O.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
            gl.bindRenderbuffer(gl.RENDERBUFFER, dubO); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, O.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, O.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dubO); }
        sj.W = Math.max(1, W >> 2); sj.H = Math.max(1, H >> 2); gl.bindTexture(gl.TEXTURE_2D, sj.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, sj.W, sj.H, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v); gl.bindFramebuffer(gl.FRAMEBUFFER, sj.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sj.t, 0);
        uzorak = 0; brziVazi = false; return true;
    }
    // svetla: svaki treći uzorak je sunce kroz prozor (malo pomereno – meka senka), ostali su svetlo neba, a svaki šesti svetlo odbijeno od poda; uz svaki uzorak svetle i reflektori i LED
    const SUNCE = jed([sc.yaw >= 0 ? 0.35 : -0.35, -0.75, 0.72]), svetlo = i => {
        const r = (k, b) => { let f = 1, v = 0; for (k++; k > 0; k = Math.floor(k / b)) { f /= b; v += f * (k % b); } return v; };
        if (i % 3 === 0) { const k = i / 3; return [jed([SUNCE[0] + (r(k, 2) - 0.5) * 0.3, SUNCE[1] + (r(k, 3) - 0.5) * 0.3, SUNCE[2] + (r(k, 5) - 0.5) * 0.22]), S.vece ? [0.10, 0.13, 0.20] : [1.86, 1.70, 1.46]]; }
        if (i % 6 === 5) { const k = (i - 5) / 6, f = r(k, 2) * Math.PI * 2, z = -0.3 - 0.65 * r(k, 3), q = Math.sqrt(1 - z * z); return [[q * Math.cos(f), q * Math.sin(f), z], S.vece ? [0.34, 0.27, 0.19] : [0.62, 0.53, 0.43]]; }
        for (let k = i, n = 0; ; k += 211, n++) { const z = -0.1 + 1.08 * r(k, 2), f = r(k, 3) * Math.PI * 2, q = Math.sqrt(Math.max(0, 1 - z * z)), d = [q * Math.cos(f), q * Math.sin(f), z]; if (n > 40 || z < 1 && sc.zidovi.every(w => sk(d, w.n) > -0.12)) return [d, S.vece ? [0.17, 0.20, 0.28] : [0.95, 0.99, 1.05]]; } };
    const nasumicnaTraka = i => { if (!TRAKE.length) return null; const l = TRAKE.map(t => Math.hypot(...zb(t[1], t[0], -1))), u = l.reduce((a, b) => a + b, 0); let x = (i * 0.618034 + 0.31) % 1 * u, k = 0; while (k < l.length - 1 && x > l[k]) x -= l[k++]; return zb(TRAKE[k][0], zb(TRAKE[k][1], TRAKE[k][0], -1), Math.min(1, x / l[k])); };
    const svetla = []; let uzorak = 0, UZORAKA = 180;
    const kamera = () => { const cp = Math.cos(S.pitch), d = [Math.sin(S.yaw) * cp, -Math.cos(S.yaw) * cp, Math.sin(S.pitch)], W = platno.clientWidth, H = platno.clientHeight, fy = Math.tan(0.3), fx = fy * W / H;
        if (!S.dal || S.velK !== W + "x" + H) { S.velK = W + "x" + H; const v = POC, dd = [Math.sin(v.yaw) * Math.cos(v.pitch), -Math.cos(v.yaw) * Math.cos(v.pitch), Math.sin(v.pitch)], r = jed(vek([0, 0, 1], dd)), g = vek(dd, r); let D = 100, o = [...POC.cilj];   // ceo nameštaj staje u sliku i stoji u sredini
            for (let k = 0; k < 4; k++) { D = 100; let a = [9, -9, 9, -9]; for (const t of sc.tacke) { const q = zb(t, o, -1), z = sk(q, dd); D = Math.max(D, z + Math.abs(sk(q, r)) / fx, z + Math.abs(sk(q, g)) / fy); }
                for (const t of sc.tacke) { const q = zb(t, o, -1), z = D - sk(q, dd), x = sk(q, r) / z, y = sk(q, g) / z; a = [Math.min(a[0], x), Math.max(a[1], x), Math.min(a[2], y), Math.max(a[3], y)]; } o = zb(zb(o, r, (a[0] + a[1]) / 2 * D), g, (a[2] + a[3]) / 2 * D); }
            const isto = S.cilj.every((v, i) => v === POC.cilj[i]); POC.cilj = o; if (isto) S.cilj = [...o]; S.dal = D * 1.1; }
        const D = S.dal / S.zum, oko = zb(S.cilj, d, D), n = Math.min(8, Math.max(1.5, D * 0.03)), f = D + Rs * 14, M = gledaj(oko, S.cilj), P = new Float32Array([1 / fx, 0, 0, 0, 0, 1 / fy, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
        return { oko, d, D, fx, fy, M: mnozi(P, M), r: jed(vek([0, 0, 1], d)) }; };
    let zbirU = 0;                                                         // koliko uzoraka je u slici Z (tokom pokreta stara slika postepeno bledi)
    // Slika dok se nešto pomera (okretanje, zum, vrata): uvek ista svetla, pa ništa ne treperi; kad se stane, čista slika se polako pretopi preko nje (28.12.)
    let brziVazi = false, nivo = 6, spori = 0; const BRZI = { 6: [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1]], 3: [[0, 1], [1, 1.5], [5, 0.5]], 1: [[0, 1 / 3, 0.2]] };
    const svetlaU = (u, dodaj) => { gl.uniform1i(u("nL"), S.bezSvetla ? 0 : LAMPE.length); gl.uniformMatrix4fv(u("mL"), false, mL); gl.uniform4fv(u("pL"), pL); gl.uniform3fv(u("cL"), S.vece ? [0.95, 0.80, 0.60] : [0.42, 0.37, 0.29]); gl.uniform1i(u("nD"), S.bezSvetla ? 0 : TRAKE.length); if (TRAKE.length) { gl.uniform3fv(u("La"), TRAKE.flatMap(t => t[0])); gl.uniform3fv(u("Lb"), TRAKE.flatMap(t => t[1])); }
        gl.uniform3fv(u("cD"), sc.ledBoja.map(v => v * (S.vece ? 1.25 : 0.78))); gl.uniform3fv(u("amb"), (S.vece ? [0.062, 0.058, 0.056] : [0.125, 0.124, 0.123]).map(v => v + dodaj * (S.vece ? 0.26 : 1))); gl.uniform1f(u("zivo"), S.vece ? 0.34 : 1); };
    function delovi(u, og, OR, oko2, K, W, H) {
        for (const r of red) {
            if (!r.n || r.zid && (S.bezZidova && !r.zid.obloga || zidSkriven(r.zid, og === 2 ? oko2 : K.oko))) continue;                         // zid ispred posmatrača se ne vidi
            const m = r.mat, t = tek.get(m); if (og === 1 && m.pod || S.bezSvetla && m === MAT.lampa && r.zid) continue; gl.bindTexture(gl.TEXTURE_2D, t || prazna); gl.uniform1f(u("ima"), t ? 1 : 0); gl.uniform3fv(u("boja"), m.l || (m.l = lin(m.boja || "#e7e0d3"))); gl.uniform4f(u("s"), m.sjaj || 0, m.metal || 0, m.zar ? m.alfa * m.zar.t : m.alfa || 1, m.sija || 0); gl.uniform1f(u("svetli"), (m.svetli || 0) * (m.dan && S.vece ? 0.09 : (m === MAT.lampa || m === MU.lampa || m.led) && S.bezSvetla ? 0.35 : 1));
            gl.uniform2f(u("ogE"), m === MAT.ogledalo && OR && !og ? W : 0, H); gl.uniform3f(u("pod"), C[0], C[1], m.pod ? Rs * 2.6 : m.plafon ? -Rs * 2.6 : 0);
            if (m.alfa < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
            gl.drawArrays(gl.TRIANGLES, r.od, r.n); if (m.alfa < 1) { gl.disable(gl.BLEND); gl.depthMask(true); }
        }
    }
    function jedan(K, i, brisi = i === 0, jac = 1, dodaj = 0) {
        const [L, bl0] = svetla[i] || (svetla[i] = svetlo(i)), bl = jac === 1 ? bl0 : bl0.map(v => v * jac), MS = mnozi(new Float32Array([1 / Rs, 0, 0, 0, 0, 1 / Rs, 0, 0, 0, 0, -1 / (Rs * 2), 0, 0, 0, -1, 1]), gledaj(zb(C, L, Rs * 2), C));
        gl.bindVertexArray(vao); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fS); gl.viewport(0, 0, VSEN, VSEN); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.useProgram(SE.p); gl.uniformMatrix4fv(SE.u("m"), false, MS); gl.drawArrays(gl.TRIANGLES, 0, brSenke); gl.disable(gl.POLYGON_OFFSET_FILL);
        if (lampeStare) senkeLampi();
        const PD = nasumicnaTraka(i), MD = PD ? izLampe(PD, 2.6, 1.5) : null; if (PD) { gl.bindFramebuffer(gl.FRAMEBUFFER, fD); gl.viewport(0, 0, VLAM, VLAM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.useProgram(SE.p); gl.uniformMatrix4fv(SE.u("m"), false, MD); gl.drawArrays(gl.TRIANGLES, 0, brSenke); gl.disable(gl.POLYGON_OFFSET_FILL); }
        const W = platno.width, H = platno.height, POZ = S.vece ? VECE : POZADINA;
        // odraz: ista scena u ogledalu poda (z → 2·pod − z), pa pogled odozgo; mutnoća nastaje pomeranjem po uzorcima
        const imaOdraz = K.oko[2] > Z0 + 1;
        const OR = ogRavan(K.oko), oko2 = OR && zb(K.oko, OR.n, -2 * (sk(K.oko, OR.n) - OR.d));
        for (const og of [imaOdraz && 1, OR && 2, 0].filter(v => v || v === 0)) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, og === 2 ? Q.f : og ? O.f : A.f); gl.viewport(0, 0, og === 1 ? Math.max(1, W >> 1) : W, og === 1 ? Math.max(1, H >> 1) : H); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearColor(...POZ, 1); 
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, og ? prazna : O.t); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const GG = og === 2 ? GK() : G0; gl.useProgram(GG.p); const u = GG.u; gl.uniformMatrix4fv(u("m"), false, og === 2 ? mnozi(K.M, new Float32Array([0, 1, 2].flatMap(j => [0, 1, 2].map(i => (i === j ? 1 : 0) - 2 * OR.n[i] * OR.n[j]).concat(0)).concat(OR.n.map(v => 2 * OR.d * v), 1))) : og ? mnozi(K.M, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 2 * Z0, 1])) : K.M); gl.uniformMatrix4fv(u("ms"), false, MS); gl.uniform4fv(u("klip"), og === 2 ? [...OR.n, OR.d + 0.15] : [0, 0, 0, -1]); gl.uniform4fv(u("ogR"), OR ? [...OR.n, OR.d] : [0, 0, 0, 0]); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, OR && !og ? Q.t : prazna); gl.uniform1i(u("ogSl"), 5); gl.uniform3fv(u("oko"), og === 2 ? oko2 : og ? [K.oko[0], K.oko[1], 2 * Z0 - K.oko[2]] : K.oko);
        gl.uniform1i(u("odraz"), 2); { const m = (i * 0.618034) % 1 * Math.PI * 2, q = Math.sqrt((i * 0.754877 + 0.3) % 1) * 0.009; gl.uniform4f(u("ekr"), og || !imaOdraz ? 0 : W, H, Math.cos(m) * q * 0.5, Math.sin(m) * q * 1.6); } gl.uniform3fv(u("L"), L); gl.uniform3fv(u("bl"), bl); gl.uniform3fv(u("poz"), POZ);
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tL); gl.uniform1i(u("senkeL"), 3); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tD); gl.uniform1i(u("senkeD"), 4);
        gl.uniform1i(u("nL"), S.bezSvetla ? 0 : LAMPE.length); gl.uniformMatrix4fv(u("mL"), false, mL); gl.uniform4fv(u("pL"), pL); gl.uniform3fv(u("cL"), S.vece ? [0.95, 0.80, 0.60] : [0.42, 0.37, 0.29]); gl.uniform1i(u("nD"), S.bezSvetla ? 0 : TRAKE.length); if (TRAKE.length) { gl.uniform3fv(u("La"), TRAKE.flatMap(t => t[0])); gl.uniform3fv(u("Lb"), TRAKE.flatMap(t => t[1])); gl.uniformMatrix4fv(u("mD"), false, MD); gl.uniform3fv(u("poD"), PD); }
        gl.uniform3fv(u("cD"), sc.ledBoja.map(v => v * (S.vece ? 1.25 : 0.78))); gl.uniform3fv(u("amb"), (S.vece ? [0.062, 0.058, 0.056] : [0.125, 0.124, 0.123]).map(v => v + dodaj * (S.vece ? 0.26 : 1))); gl.uniform1f(u("zivo"), S.vece ? 0.34 : 1); { const m = (i * 0.618034 + 0.2) % 1 * Math.PI * 2, q = Math.sqrt((i * 0.754877 + 0.1) % 1) * 0.011; gl.uniform2f(u("mek"), Math.cos(m) * q, Math.sin(m) * q); }
        const a = (i * 0.754877) % 1, b = (i * 0.56984) % 1; gl.uniform2f(u("pom"), (a - 0.5) * 2 / W, (b - 0.5) * 2 / H);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tS); gl.uniform1i(u("senke"), 1); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u("slika"), 0);
        delovi(u, og, OR, oko2, K, W, H);
        }
        gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, Z.f); gl.viewport(0, 0, W, H); if (brisi) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); zbirU = 0; } zbirU++;
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(ZB.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(ZB.u("x"), 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    }
    // ---------- brza slika dok se nešto pomera (29.12.): jedno crtanje, sva svetla odjednom, senke se pamte dok nameštaj miruje ----------
    const DODIR = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches), VB = 1024, VT = 512, KOR = [[6, 1], [6, 0.75], [3, 0.75], [3, 0.6], [1, 0.5]];   // stepenice: koliko svetala i kolika slika
    let stepen = (() => { let s = 0; try { s = Number(sessionStorage.getItem("mist-3d-brzina")) || 0; } catch (e) { } return Math.max(DODIR ? 2 : 0, Math.min(KOR.length - 1, s)); })();
    nivo = KOR[stepen][0];
    const tB = gl.createTexture(), tT = gl.createTexture(), fB = gl.createFramebuffer(), mB = new Float32Array(96), mDB = new Float32Array(96), pB = new Float32Array(18);
    for (const [x, v] of [[tB, VB], [tT, VT]]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, x); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, x === tT && !TRAKE.length ? 1 : v, x === tT && !TRAKE.length ? 1 : v, 6); zaSenke(gl.TEXTURE_2D_ARRAY); }
    const suncevaM = (L, r) => mnozi(new Float32Array([1 / Rs, 0, 0, 0, 0, 1 / Rs, 0, 0, 0, 0, -1 / (Rs * 2), 0, 0, 0, -1, 1]), gledaj(zb(C, L, Rs * 2), C));
    function senkeBrze(l) {
        const f = l.filter(([i]) => !sveze.has(i)); if (!f.length) return;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fB); gl.drawBuffers([gl.NONE]); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); gl.useProgram(SE.p);
        const crt = (x, i, v, m) => { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, x, 0, i); gl.viewport(0, 0, v, v); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(SE.u("m"), false, m); gl.drawArrays(gl.TRIANGLES, 0, brSenke); };
        for (const [i] of f) { sveze.add(i); const m = suncevaM((svetla[i] || (svetla[i] = svetlo(i)))[0]); mB.set(m, i * 16); crt(tB, i, VB, m); const P = nasumicnaTraka(i); if (P) { const q = izLampe(P, 2.6, 1.5); mDB.set(q, i * 16); pB.set(P, i * 3); crt(tT, i, VT, q); } }
        gl.disable(gl.POLYGON_OFFSET_FILL); }
    // slike za brzi prikaz: glavna (meke ivice), odraz u podu, ogledalo
    const B = { vel: "", f: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer(), r: { t: gl.createTexture(), f: gl.createFramebuffer() }, o: { t: gl.createTexture(), f: gl.createFramebuffer(), d: gl.createRenderbuffer() }, q: OG ? { t: gl.createTexture(), f: gl.createFramebuffer(), d: gl.createRenderbuffer() } : null };
    const VRSTA = DODIR ? [gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT] : [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT], MEKO = Math.min(4, ...[Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, VRSTA[0], gl.SAMPLES) || [0]))]);
    function velicinaB(raz) {
        const W = Math.max(1, Math.round(platno.width * raz)), H = Math.max(1, Math.round(platno.height * raz)); if (B.vel === W + "x" + H) return; B.vel = W + "x" + H; B.W = W; B.H = H;
        const sl = (x, w, h, d) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.texImage2D(gl.TEXTURE_2D, 0, VRSTA[0], w, h, 0, VRSTA[1], VRSTA[2], null); for (const [p, v] of [[gl.TEXTURE_MIN_FILTER, x === B.r ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
            gl.bindFramebuffer(gl.FRAMEBUFFER, x.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x.t, 0); x.W = w; x.H = h; if (d) { gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } };
        sl(B.r, W, H); sl(B.o, Math.max(1, W >> 1), Math.max(1, H >> 1), B.o.d); if (B.q) sl(B.q, Math.max(1, Math.round(W * 0.75)), Math.max(1, Math.round(H * 0.75)), B.q.d);
        gl.bindRenderbuffer(gl.RENDERBUFFER, B.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MEKO, VRSTA[0], W, H); gl.bindRenderbuffer(gl.RENDERBUFFER, B.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, MEKO, gl.DEPTH_COMPONENT24, W, H);
        gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, B.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, B.d); }
    let parni = 0;
    function brza(K) {
        const l = BRZI[nivo], raz = S.stalanNivo ? 1 : KOR[stepen][1], dodaj = l[0][2] || 0; velicinaB(raz); gl.bindVertexArray(vao);
        if (nivo === 6 || !pomera || !(parni++ % 2) || sveze.size === 0 && !imaSenke) { senkeBrze(l); if (lampeStare) senkeLampi(); imaSenke = true; }   // slabiji uređaj: dok se vrata otvaraju, senke u svakom drugom kadru
        const POZ = S.vece ? VECE : POZADINA, imaOdraz = K.oko[2] > Z0 + 1, OR = ogRavan(K.oko), oko2 = OR && zb(K.oko, OR.n, -2 * (sk(K.oko, OR.n) - OR.d));
        for (const og of [imaOdraz && sc.tela.some(t => t.mat.pod) && 1, OR && 2, 0].filter(v => v || v === 0)) {
            const c = og === 2 ? B.q : og ? B.o : B, M = og === 2 ? mnozi(K.M, new Float32Array([0, 1, 2].flatMap(j => [0, 1, 2].map(i => (i === j ? 1 : 0) - 2 * OR.n[i] * OR.n[j]).concat(0)).concat(OR.n.map(v => 2 * OR.d * v), 1))) : og ? mnozi(K.M, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 2 * Z0, 1])) : K.M;
            gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, og ? prazna : B.o.t); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, OR && !og ? B.q.t : prazna); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, prazna);
            gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, c.W, c.H); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clearColor(...POZ, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            const vidi = r => r.n && !(r.zid && (S.bezZidova && !r.zid.obloga || zidSkriven(r.zid, og === 2 ? oko2 : K.oko)));
            if (!DODIR && og !== 2) { const D = DU(); gl.useProgram(D.p); gl.uniformMatrix4fv(D.u("m"), false, M); gl.colorMask(false, false, false, false); for (const r of red) if (!(r.mat.alfa < 1) && vidi(r) && !(og === 1 && r.mat.pod)) gl.drawArrays(gl.TRIANGLES, r.od, r.n); gl.colorMask(true, true, true, true); gl.depthFunc(gl.LEQUAL); }   // prvo samo dubina: skupo svetlo se računa jednom po tački
            const P = og === 2 ? GBK() : GB, u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u("m"), false, M); if (og === 2) gl.uniform4fv(u("klip"), [...OR.n, OR.d + 0.15]); gl.uniform4fv(u("ogR"), OR ? [...OR.n, OR.d] : [0, 0, 0, 0]); gl.uniform1i(u("ogSl"), 5); gl.uniform1i(u("odraz"), 2);
            gl.uniform3fv(u("oko"), og === 2 ? oko2 : og ? [K.oko[0], K.oko[1], 2 * Z0 - K.oko[2]] : K.oko); gl.uniform4f(u("ekr"), og || !imaOdraz ? 0 : c.W, c.H, 0, 0); gl.uniform3fv(u("poz"), POZ);
            gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tB); gl.uniform1i(u("senke"), 1); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tT); gl.uniform1i(u("senkeD"), 4); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tL); gl.uniform1i(u("senkeL"), 3);
            const sv = l.map(([i, j]) => [i, svetla[i] || (svetla[i] = svetlo(i)), j]), po = (a, k) => new Float32Array(l.flatMap(([i]) => [...a.subarray(i * k, i * k + k)]));
            gl.uniform1i(u("nB"), l.length); gl.uniform1fv(u("slB"), l.map(q => q[0])); gl.uniform3fv(u("LB"), sv.flatMap(q => q[1][0])); gl.uniform3fv(u("bB"), sv.flatMap(q => q[1][1].map(v => v * q[2] / l.length))); gl.uniformMatrix4fv(u("mB"), false, po(mB, 16)); gl.uniformMatrix4fv(u("mDB"), false, po(mDB, 16)); gl.uniform3fv(u("poB"), po(pB, 3));
            svetlaU(u, dodaj); gl.uniform2f(u("mek"), 0, 0); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u("slika"), 0);
            delovi(u, og, OR, oko2, K, c.W, c.H); gl.depthFunc(gl.LESS);
        }
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, B.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, B.r.f); gl.blitFramebuffer(0, 0, B.W, B.H, 0, 0, B.W, B.H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.r.t); gl.generateMipmap(gl.TEXTURE_2D); uzorak = 0; brziVazi = true;
    }
    // grafička kartica dobija nov posao tek kad završi prethodni: prst i miš se zato odmah vide
    let straza = null, poslato = 0, brzoJe = false, prvih = 6, imaSenke = false, pomera = false, mirno = 0;
    const gotovo = sad => { if (!straza) return true; const s = gl.clientWaitSync(straza, 0, 0); if (s === gl.TIMEOUT_EXPIRED && sad - poslato < 1500) return false; gl.deleteSync(straza); straza = null; const ms = sad - poslato;
        if (brzoJe) { if (prvih > 0) prvih--; else { spori = ms > 40 ? spori + (ms > 90 ? 2 : 1) : Math.max(0, spori - 1); if (spori > 3 && !S.stalanNivo && stepen < KOR.length - 1) { stepen++; nivo = KOR[stepen][0]; spori = 0; prvih = 2; try { sessionStorage.setItem("mist-3d-brzina", stepen); } catch (e) { } } } }
        else if (ms > 45) { if (poKadru > 1) poKadru >>= 1; else if (ms > 110 && UZORAKA === 180) UZORAKA = 72; } else if (ms < 22 && poKadru < 6) poKadru++;
        return true; };
    let zakazano = 0, poKadru = DODIR ? 1 : 2, proslo = 0;
    function kadar(sad) {
        zakazano = 0; if (mrtav) return; if (!platno.isConnected) { if (S.bio) zatvori(); else zakazi(); return; } S.bio = true;
        if (!S.vel && !S.odmah && !gotovo(sad)) { zakazi(); return; }
        const dt = proslo ? sad - proslo : 16; proslo = sad; let mice = false;
        for (const p of sc.pokreti) if (p.t !== p.cilj) { mice = true; if (p.ceka > 0) { p.ceka -= Math.min(50, dt); continue; } const k = Math.min(0.05, dt / 1000) / (p.vrsta === "obrt" ? 0.95 : p.traje || (p.vrsta === "voda" ? 0.4 : 0.75)); const n = p.cilj > p.t ? Math.min(p.cilj, p.t + k) : Math.max(p.cilj, p.t - k); const ud = n > p.t && sc.udara(p, n); if (ud) { if (ud.t < 0.02 && !ud.cilj) p.cilj = Math.max(0, p.t - 0.1); else postavi(p, false); p.ceka = 0; javi(); } else p.t = n; mice = true; }   // udari u otvorena vrata ili fioku: vrati se; ručica zatvorenog fronta u uglu: udari, malo se odbije i tu stane
        pomera = mice; if (mice || S.slozi) { if (S.slozi) { S.slozi = false; sloziGeometriju(); } else pomeriGeometriju(); uzorak = 0; brziVazi = false; }
        if (!velicina()) { proslo = 0; return; }
        if (uzorak >= UZORAKA) { proslo = 0; return; }
        const K = kamera();
        if (!brziVazi && !S.vel) {
            brza(K); brzoJe = true; mirno = sad;
        } else { if (!S.vel && !S.odmah && sad - mirno < 140) { zakazi(); return; } brzoJe = false; for (let i = 0; i < poKadru && uzorak < UZORAKA; i++) jedan(K, uzorak++); }   // čista slika se računa tek kad se stane
        const x = S.vel ? 1 : Math.max(0, Math.min(1, (uzorak - 6) / Math.min(60, UZORAKA - 20))), mz = zbirU ? x * x * (3 - 2 * x) : 0;
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, mz < 1 ? B.r.t : prazna); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, mz > 0 ? Z.t : prazna); if (mz > 0) gl.generateMipmap(gl.TEXTURE_2D);
        for (const q of [SJ, KR]) { gl.bindFramebuffer(gl.FRAMEBUFFER, q === SJ ? sj.f : null); gl.viewport(0, 0, q === SJ ? sj.W : platno.width, q === SJ ? sj.H : platno.height); gl.useProgram(q.p); gl.uniform1i(q.u("x"), 0); gl.uniform1i(q.u("y"), 1); gl.uniform1f(q.u("n"), Math.max(1, zbirU)); gl.uniform1f(q.u("ny"), 1); gl.uniform1f(q.u("mz"), mz);
            if (q === SJ) gl.uniform2f(q.u("e"), 1 / platno.width, 1 / platno.height); else { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, sj.t); gl.uniform1i(q.u("sj"), 2); } gl.drawArrays(gl.TRIANGLES, 0, 3); }
        if (!S.vel && !S.odmah) { straza = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); poslato = performance.now(); }
        zakazi();
    }
    const zakazi = () => { if (!zakazano && !mrtav) zakazano = requestAnimationFrame(kadar); };
    const kreniP = () => { if (uzorak >= UZORAKA) uzorak = UZORAKA - 1; zakazi(); };   // pokret vrata: kadar sam vidi šta se pomera
    function iznova() { uzorak = 0; brziVazi = false; zakazi(); }
    const nizak = () => { omot.classList.toggle("k3-nizak", omot.clientHeight > 0 && (omot.clientHeight < 520 || omot.clientWidth <= 640)); omot.classList.toggle("k3-polozen", omot.clientHeight < 520 && omot.clientWidth > 640); };
    const ro = new ResizeObserver(() => { nizak(); iznova(); }); ro.observe(platno);
    function zatvori() { if (mrtav) return; mrtav = true; ro.disconnect(); cancelAnimationFrame(zakazano); gl.getExtension("WEBGL_lose_context")?.loseContext(); }

    // ---------- miš i prsti ----------
    const prsti = new Map(); let poc = null, pomereno = false, dodir = 0;
    const tac = e => { const b = platno.getBoundingClientRect(); return omot.classList.contains("k3-okrenut") ? [e.clientY - b.top, b.right - e.clientX] : [e.clientX - b.left, e.clientY - b.top]; };   // okrenut ekran: levo-desno na slici je gore-dole na telefonu
    const kreni = o => { poc = { t: [...prsti.values()].map(q => [...q]), yaw: S.yaw, pitch: S.pitch, zum: S.zum, cilj: [...S.cilj], ...o }; };
    const pomeri = (dx, dy) => { const K = kamera(), k = 2 * K.D * K.fy / platno.clientHeight, g = vek(K.d, K.r), c = zb(zb(poc.cilj, K.r, -dx * k), g, dy * k); S.cilj = [Math.max(X0 - 100, Math.min(X1 + 100, c[0])), Math.max(Y0 - 100, Math.min(Y1 + 100, c[1])), Math.max(Z0, Math.min(Z1 + 40, c[2]))]; };
    // otvori ili zatvori jedan deo: korpe, fioke i kanta iza vrata čekaju vrata, a vrata čekaju njih
    const CEKA = 820, zavisni = p => sc.pokreti.filter(q => q.iza && q.iza.includes(p));
    function postavi(p, da, pocni = 0) { if (da && p.iza) { let c = pocni; for (const v of p.iza) { if (!v.cilj) { v.ceka = pocni; v.cilj = 1; } if (v.t < 1) c = Math.max(c, pocni + CEKA * (1 - v.t)); } p.ceka = c; } else p.ceka = pocni;
        if (da) { for (const q of zavisni(p)) if (q.sam && !q.cilj) { q.cilj = 1; q.ceka = pocni + CEKA * (1 - p.t); } } else { let m = 0; for (const q of zavisni(p)) { if (q.t > 0) m = Math.max(m, q.t); if (q.cilj || q.t) postavi(q, false, pocni); } if (m) p.ceka = pocni + CEKA * m * 0.9; }
        p.cilj = da ? 1 : 0; }
    let mestoKlika = null;
    function podTackom(x, y) {
        mestoKlika = null;
        const K = kamera(), g = vek(K.d, K.r), a = (x / platno.clientWidth * 2 - 1) * K.fx, b = (1 - y / platno.clientHeight * 2) * K.fy, z = zb(zb(K.d.map(v => -v), K.r, a), g, b); let naj = null;
        for (const t of sc.tela) { if (t.zid || t.mat.pod || (t.rucka && !S.rucke || t.detalj && !S.detalji)) continue;
            for (let i = t.od; i < t.do; i += 24) { const A = [sveV[i], sveV[i + 1], sveV[i + 2]], e1 = zb([sveV[i + 8], sveV[i + 9], sveV[i + 10]], A, -1), e2 = zb([sveV[i + 16], sveV[i + 17], sveV[i + 18]], A, -1), p = vek(z, e2), d = sk(e1, p); if (Math.abs(d) < 1e-9) continue;
                const s = zb(K.oko, A, -1), u = sk(s, p) / d; if (u < 0 || u > 1) continue; const q = vek(s, e1), v = sk(z, q) / d; if (v < 0 || u + v > 1) continue; const w = sk(e2, q) / d; if (w > 0 && (!naj || w < naj.w)) naj = { w, t }; } }
        if (naj) mestoKlika = zb(K.oko, z, naj.w); if (naj && naj.t.ringle) { const q = naj.t.ringle.find(q => Math.hypot(...zb(q.c, mestoKlika, -1)) < q.r); naj.t.klik = q && q.p; }
        return naj && naj.t;
    }
    platno.addEventListener("mousedown", e => { if (e.button === 1) e.preventDefault(); }); for (const d of ["auxclick", "contextmenu"]) platno.addEventListener(d, e => e.preventDefault());
    platno.addEventListener("pointerdown", e => { try { platno.setPointerCapture(e.pointerId); } catch (g) { } if (!prsti.size) pomereno = false; prsti.set(e.pointerId, tac(e)); kreni({ pan: e.button === 2 || e.shiftKey, taster: e.button }); });
    platno.addEventListener("pointermove", e => {
        if (!prsti.has(e.pointerId)) return; prsti.set(e.pointerId, tac(e)); const t = [...prsti.values()];
        if (t.length === 1 && poc.t.length === 1) { const dx = t[0][0] - poc.t[0][0], dy = t[0][1] - poc.t[0][1]; if (!pomereno && Math.hypot(dx, dy) < 5) return; pomereno = true; if (poc.pan) pomeri(dx, dy); else { S.yaw = poc.yaw - dx * 0.006; S.pitch = Math.max(-0.02, Math.min(1.45, poc.pitch + dy * 0.005)); } }
        else if (t.length >= 2 && poc.t.length >= 2) { pomereno = true; const [a, b] = t, [c, d] = poc.t, r0 = Math.hypot(c[0] - d[0], c[1] - d[1]); if (r0 < 8) return; S.zum = Math.max(0.5, Math.min(8, poc.zum * Math.hypot(a[0] - b[0], a[1] - b[1]) / r0)); pomeri((a[0] + b[0] - c[0] - d[0]) / 2, (a[1] + b[1] - c[1] - d[1]) / 2); }
        iznova();
    });
    let kazao = 0; platno.addEventListener("mousemove", e => { if (e.buttons || Date.now() - kazao < 90) return; kazao = Date.now(); const t = podTackom(...tac(e)); platno.style.cursor = t && (t.pokret || t.klik || dezeniP && dezeniP.otvoren() && t.ploca && sekt.get(t.ploca)) ? "pointer" : ""; });   // ruka: ovo se otvara
    const pusti = e => { if (!prsti.has(e.pointerId)) return; prsti.delete(e.pointerId); if (prsti.size) { kreni({ pan: false, taster: poc.taster }); return; } if (pomereno || e.type !== "pointerup" || poc.taster !== 0) return;
        const t = podTackom(...tac(e)); if (dezeniP && dezeniP.otvoren() && t && t.ploca && sekt.get(t.ploca)) { dezeniP.izaberi(sekt.get(t.ploca)); return; }   // bira se dezen: klik na deo, a ne otvaranje
        const kp = t && (t.pokret || t.klik); if (kp) { postavi(kp, !kp.cilj); for (const v of kp.uz || []) if (!!v.cilj !== !!kp.cilj) postavi(v, !!kp.cilj); if (kp.krila && kp.cilj) for (const q of sc.pokreti) if (q !== kp && q.krila === kp.krila) q.cilj = 0;   // na šini je mesta za jedno otvoreno krilo
             javi(); kreniP(); return; }
        const sad = Date.now(); if (sad - dodir < 320) { dodir = 0; pocetak(); } else dodir = sad; };
    platno.addEventListener("pointerup", pusti); platno.addEventListener("pointercancel", pusti);
    // točkić: zumira ka mestu gde je miš (28.12.) – cela kamera se približi tački pod mišem, pa ona ostaje na istom mestu
    let zumM = null; platno.addEventListener("wheel", e => { e.preventDefault(); const nov = Math.max(0.5, Math.min(14, S.zum * Math.exp(-Math.sign(e.deltaY) * Math.min(120, Math.abs(e.deltaY)) * 0.0013))); if (nov === S.zum) return;
        const [x, y] = tac(e), sad = Date.now(); if (!zumM || sad - zumM.sad > 500 || Math.hypot(x - zumM.x, y - zumM.y) > 4) { podTackom(x, y); let T = mestoKlika; if (!T) { const K = kamera(), g = vek(K.d, K.r), a = (x / platno.clientWidth * 2 - 1) * K.fx, b = (1 - y / platno.clientHeight * 2) * K.fy; T = zb(zb(zb(K.oko, K.d, -K.D), K.r, a * K.D), g, b * K.D); } zumM = { x, y, T }; } zumM.sad = sad;
        const k = S.zum / nov; let c = zb(zumM.T, zb(S.cilj, zumM.T, -1), k); if (k > 1 && nov < 1.6) c = zb(c, zb(POC.cilj, c, -1), nov <= 1 ? 0.5 : 0.18);   // odzumirano do kraja: ceo nameštaj opet u sredini
        S.zum = nov; S.cilj = [Math.max(X0 - 150, Math.min(X1 + 150, c[0])), Math.max(Y0 - 150, Math.min(Y1 + 150, c[1])), Math.max(Z0 - 5, Math.min(Z1 + 60, c[2]))]; iznova(); }, { passive: false });
    const pocetak = () => { Object.assign(S, { yaw: POC.yaw, pitch: POC.pitch, zum: 1, cilj: [...POC.cilj] }); iznova(); };

    // ---------- dugmad (malo, dole) ----------
    const dug = (t, n, f) => { const b = document.createElement("button"); b.type = "button"; b.className = "p3-dugme"; b.textContent = t; b.title = n; b.setAttribute("aria-label", n); b.addEventListener("click", f); return b; };
    const otvoriSve = da => { const mesto = p => p.lica && p.lica[0] ? p.lica[0].a0 + (p.lica[0].z0 > 100 ? 40 : 0) : 0, l = sc.pokreti.filter(p => (!p.iza || p.unutra) && p.vrsta !== "voda" && !p.popup).sort((a, b) => mesto(a) - mesto(b)); l.forEach((p, i) => { const q = da && (!p.krila || p.svi); if (p.cilj !== (q ? 1 : 0)) postavi(p, q, Math.min(900, l.length * 55) * i / l.length); }); javi(); kreniP(); }, otvoreno = () => sc.pokreti.some(p => p.cilj && p.vrsta !== "voda" && !p.popup);
    const bO = dug("🚪 Otvori sve", "Otvori ili zatvori sva vrata i fioke", () => otvoriSve(!otvoreno())), bR = dug("Ručke", "Prikaži ili sakrij ručke", () => { S.rucke = !S.rucke; S.slozi = true; javi(); iznova(); }), bD = dug("🍾 Detalji", "Prikaži ili sakrij čaše, flaše, voće i ostale detalje", () => { S.detalji = !S.detalji; S.slozi = true; javi(); iznova(); }), bV = dug("🌙 Veče", "Dnevno svetlo ili veče sa upaljenim svetlima", () => { S.vece = !S.vece; if (S.vece) S.bezSvetla = false; svetla.length = 0; javi(); iznova(); }), bL = dug("💡 Svetla", "Uključi ili isključi LED trake i reflektore", () => { S.bezSvetla = !S.bezSvetla; javi(); iznova(); }), bZ = dug("Zidovi", "Prikaži ili sakrij zidove", () => { S.bezZidova = !S.bezZidova; javi(); iznova(); });
    const javi = () => { bO.textContent = otvoreno() ? "🚪 Zatvori sve" : "🚪 Otvori sve"; bO.classList.toggle("aktivan", otvoreno()); bR.classList.toggle("aktivan", S.rucke); bD.classList.toggle("aktivan", S.detalji); bZ.classList.toggle("aktivan", !S.bezZidova); bV.classList.toggle("aktivan", !!S.vece); bL.classList.toggle("aktivan", !S.bezSvetla); };
    const slika = () => new Promise(ok => platno.toBlob(ok, "image/jpeg", 0.93));
    // ponuda: natpis sa linijom do svakog ugradnog elementa (izbor korisnika 21.12., opcija B)
    const slikaSaOznakama = () => { const K = kamera(), W = platno.width, H = platno.height;
        const ekran = t => { const v = [...t, 1], q = [0, 1, 2, 3].map(i => v.reduce((s, x, k) => s + K.M[k * 4 + i] * x, 0)); return q[3] > 0 ? [(q[0] / q[3] + 1) / 2 * W, (1 - q[1] / q[3]) / 2 * H] : null; };
        const ok = sc.tacke.map(ekran).filter(Boolean), bx = [Math.min(...ok.map(q => q[0])), Math.max(...ok.map(q => q[0]))], sred = (bx[0] + bx[1]) / 2;   // gde je nameštaj na slici
        const ek = sc.oznake.map(o => { const q = ekran(o.tacka); return q && q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H ? { ...o, x: q[0], y: q[1] } : null; }).filter(Boolean).sort((a, b) => a.y - b.y);
        const fs = Math.round(H / 34), pad = fs * 0.45, h = fs + pad * 1.4, raz = fs, mer = document.createElement("canvas").getContext("2d"); mer.font = `700 ${fs}px Segoe UI, Arial, sans-serif`;
        for (const o of ek) { o.w = mer.measureText(o.naziv).width + pad * 2; o.levo = o.x < sred; }
        const sir = s => Math.max(0, ...ek.filter(o => o.levo === s).map(o => o.w));
        const dodL = Math.max(0, Math.ceil(sir(true) + raz * 2 - Math.max(0, bx[0]))), dodD = Math.max(0, Math.ceil(sir(false) + raz * 2 - Math.max(0, W - bx[1])));   // pravilo korisnika: natpisi ne prekrivaju skicu – ako nema mesta sa strane, slika se proširi
        const c = document.createElement("canvas"); c.width = W + dodL + dodD; c.height = H; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, H); g.drawImage(platno, dodL, 0);
        g.font = mer.font; g.textBaseline = "middle";
        for (const s of [true, false]) { const l = ek.filter(o => o.levo === s); let y = 8;
            for (const o of l) { o.ly = Math.max(y, Math.min(H - h - 8, o.y - h / 2)); y = o.ly + h + 8; }
            for (let i = l.length - 1, d = H - 8; i >= 0; i--) { l[i].ly = Math.min(l[i].ly, d - h); d = l[i].ly - 8; }   // ne izlazi ispod slike
            for (const o of l) { const x = s ? dodL + Math.max(0, bx[0]) - raz - o.w : dodL + Math.min(W, bx[1]) + raz, px = o.x + dodL, kx = s ? x + o.w : x, ky = o.ly + h / 2;
                g.strokeStyle = "#d2322d"; g.lineWidth = Math.max(2, fs / 9); g.beginPath(); g.moveTo(px, o.y); g.lineTo(kx, ky); g.stroke();
                g.fillStyle = "#d2322d"; g.beginPath(); g.arc(px, o.y, fs / 4, 0, Math.PI * 2); g.fill();
                g.fillStyle = "#fff"; g.fillRect(x, o.ly, o.w, h); g.strokeRect(x, o.ly, o.w, h); g.fillStyle = "#b3201c"; g.fillText(o.naziv, x + pad, ky); } }
        return new Promise(r => c.toBlob(r, "image/jpeg", 0.93)); };
    // za štampu: sačeka slike dezena i nacrta do kraja (i kad prikaz nije na ekranu)
    // montaža (21.12.): broj u krugu na svakom elementu (tačke u prostoru → na slici)
    const slikaSaBrojevima = brojevi => { const K = kamera(), W = platno.width, H = platno.height;
        const ekran0 = t => { const v = [...t, 1], q = [0, 1, 2, 3].map(i => v.reduce((s, x, k) => s + K.M[k * 4 + i] * x, 0)); return q[3] > 0 ? [(q[0] / q[3] + 1) / 2 * W, (1 - q[1] / q[3]) / 2 * H] : null; };
        const ok = sc.tacke.map(ekran0).filter(Boolean), mx = Math.round(W * 0.04), x0 = Math.max(0, Math.min(...ok.map(q => q[0])) - mx), x1 = Math.min(W, Math.max(...ok.map(q => q[0])) + mx), y0 = Math.max(0, Math.min(...ok.map(q => q[1])) - mx), y1 = Math.min(H, Math.max(...ok.map(q => q[1])) + mx);   // isečeno oko nameštaja
        const c = document.createElement("canvas"); c.width = Math.round(x1 - x0); c.height = Math.round(y1 - y0); const g = c.getContext("2d"); g.drawImage(platno, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
        const ekran = t => { const q = ekran0(t); return q ? [q[0] - x0, q[1] - y0] : null; };
        const r = Math.round(Math.max(c.width, c.height) / 38); g.font = `700 ${Math.round(r * 1.15)}px Segoe UI, Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        g.lineCap = "round"; g.setLineDash([r * 0.7, r * 0.6]);       // smer otvaranja vrata: isprekidano od šarki do ručice (svetla podloga da se vidi i na tamnom dezenu)
        for (const T of sc.otvaranja) { const q = T.map(ekran); if (q.some(v => !v)) continue; g.beginPath(); q.forEach((v, i) => i ? g.lineTo(...v) : g.moveTo(...v)); g.strokeStyle = "rgba(255,255,255,.6)"; g.lineWidth = Math.max(3, r / 5); g.stroke(); g.strokeStyle = "#17202e"; g.lineWidth = Math.max(1.5, r / 10); g.stroke(); }
        g.setLineDash([]);
        for (const b of brojevi) { const q = ekran(b.tacka); if (!q) continue; g.fillStyle = "#fff"; g.strokeStyle = "#d2322d"; g.lineWidth = Math.max(2, r / 7); g.beginPath(); g.arc(q[0], q[1], r, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = "#d2322d"; g.fillText(String(b.br), q[0], q[1] + 1); }
        return new Promise(ok => c.toBlob(ok, "image/jpeg", 0.93)); };
    const gotovaSlika = async ({ sOznakama = false, brojevi = null } = {}) => {
        await Promise.race([Promise.allSettled(cekaSlike), new Promise(ok => setTimeout(ok, 15000))]); UZORAKA = 90; uzorak = 0; S.odmah = true; try {   // za štampu je dovoljno manje uzoraka (brže)
        for (let i = 0; i < 400 && !mrtav && (uzorak < UZORAKA || S.slozi); i++) { cancelAnimationFrame(zakazano); kadar(performance.now()); await new Promise(ok => setTimeout(ok)); } } finally { S.odmah = false; }
        return mrtav || uzorak < UZORAKA ? null : brojevi && brojevi.length ? slikaSaBrojevima(brojevi) : sOznakama && sc.oznake.length ? slikaSaOznakama() : slika();
    };
    // 🎨 render (28.12.): isti pogled u visokoj rezoluciji, do kraja izračunato svetlo; vrata ostaju kako stoje
    const render = async ({ duza = 3840, napredak = null } = {}) => {
        const w = platno.clientWidth, v = platno.clientHeight; if (!w || !v || mrtav || S.vel) return null; const k = Math.min(duza, gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)) / Math.max(w, v);
        S.vel = [Math.round(w * k), Math.round(v * k)]; omot.classList.add("radi");
        try {
            await Promise.race([Promise.allSettled(cekaSlike), new Promise(ok => setTimeout(ok, 15000))]); UZORAKA = 420; uzorak = 0; const rok = Date.now() + 300000;
            while (!mrtav && Date.now() < rok && (uzorak < UZORAKA || S.slozi || sc.pokreti.some(p => p.t !== p.cilj))) { cancelAnimationFrame(zakazano); kadar(performance.now()); if (napredak) napredak(Math.min(1, uzorak / UZORAKA)); await new Promise(ok => setTimeout(ok)); }
            return mrtav || uzorak < 120 || gl.getError() ? null : await new Promise(ok => platno.toBlob(ok, "image/jpeg", 0.95));
        } finally { S.vel = null; UZORAKA = 180; omot.classList.remove("radi"); iznova(); }
    };
    const bS = dug("📷 Slika", "Sačuvaj sliku za kupca", async () => { const b = await slika(); if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `${String(opcije.naziv || "kuhinja").replace(/[\\/:*?"<>|]+/g, " ").trim()} - 3D.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); });
    // 🎨 boja i ton LED trake (28.12.): vidi se odmah; u aplikaciji ostaje u projektu, a kupac na linku samo proba
    let ledPanel = null; const ledSada = { l: opcije.led0 || null }, primeniLed = l => { const c = svetloLed(l) || [1, 0.79, 0.5]; c.forEach((v, i) => { sc.ledBoja[i] = v; sc.matLed.l[i] = 0.35 + 0.65 * v; }); if (S.bezSvetla) { S.bezSvetla = false; javi(); } iznova(); };
    const bK = dug("🎨 LED boja", "Promeni boju i ton LED trake", () => { const zatvori = () => { ledPanel.remove(); ledPanel = null; bK.classList.remove("aktivan"); }, uzmi = l => { ledSada.l = l; primeniLed(l); if (opcije.naLed) opcije.naLed(l); }; if (ledPanel) { zatvori(); return; } ledPanel = birajLed(ledSada.l, uzmi, primeniLed, l => { uzmi(l); zatvori(); }); ledPanel.classList.add("k3-led"); omot.append(ledPanel); bK.classList.add("aktivan"); });
    // 🎨 kupac bira dezene (29.12.): svaki deo nameštaja dobije svoj materijal, pa se menja samo on; tačna slika se učita tek za izabrani dezen
    let bB = null; const poDezenu = new Map();
    if (opcije.dezeniKupca && sekt.size) {
        const O = opcije.dezeniKupca, ima = new Set([...sekt.values()].filter(Boolean)), delovi = k => sc.tela.filter(t => t.ploca && sekt.get(t.ploca) === k && (t.mat0 || t.mat).dezen), glavni = new Map();
        for (const k of [...ima]) { const c = new Map(); for (const t of delovi(k)) c.set(t.mat.dezen, (c.get(t.mat.dezen) || 0) + 1); const g = [...c].sort((a, b) => b[1] - a[1])[0]; if (g) glavni.set(k, g[0]); else ima.delete(k); }
        const osvezi = () => { poredaj(); S.slozi = true; iznova(); };
        const zameni = async (k, d) => { if (!d) { for (const t of delovi(k)) if (t.mat0) { t.mat = t.mat0; } osvezi(); return true; }
            const kl = k + "|" + d.s + "|" + d.n; let m = poDezenu.get(kl); if (!m) { m = { dezen: d, boja: "#e7e0d3", sjaj: /gloss|sjaj|\bPG\b|\bHG\b|high/i.test(`${d.s} ${d.n}`) ? 0.9 : 0.16, lokal: d.slika ? await slikaSaUredjaja(d.slika) : null }; await tekstura(m); if (mrtav) return true; if (!tek.get(m) && !m.l) { tek.delete(m); return false; } poDezenu.set(kl, m); }
            for (const t of delovi(k)) { t.mat0 = t.mat0 || t.mat; t.mat = m; } osvezi(); return true; };
        let treper = 0; const istakni = k => { const moj = ++treper, l = delovi(k), pre = l.map(t => t.mat), kop = new Map(); if (S.bljesak) S.bljesak(); l.forEach(t => { if (!kop.has(t.mat)) { const c = { ...t.mat, svetli: 0.3 }; if (tek.has(t.mat)) tek.set(c, tek.get(t.mat)); kop.set(t.mat, c); } t.mat = kop.get(t.mat); });   // izabrani deo kratko zasvetli
            S.bljesak = () => { S.bljesak = null; l.forEach((t, i) => { if (t.mat === kop.get(pre[i])) t.mat = pre[i]; }); for (const c of kop.values()) tek.delete(c); osvezi(); }; osvezi(); setTimeout(() => { if (treper === moj && S.bljesak) S.bljesak(); }, 450); };
        dezeniP = izborDezena({ ...O, ima, sada: k => glavni.get(k) || null, zameni: (k, d) => { if (S.bljesak) S.bljesak(); return zameni(k, d); }, istakni, naOtvaranje: da => { omot.classList.toggle("kd-otvoren", da); bB.classList.toggle("aktivan", da); } });
        bB = dug("🎨 Dezeni", "Izaberite dezen vrata, bokseva, maski i ostalih delova", () => dezeniP.otvori(!dezeniP.otvoren())); bB.classList.add("k3-glavno"); omot.append(dezeniP.panel);
    }
    const bI = opcije.instalacije && opcije.instalacije.z.length ? dug("🔌 Instalacije", "Trenutne i potrebne instalacije, sa merama", async () => { const m = await import("./instkupac.js"); omot.append(m.prozorInstalacija(opcije.instalacije, { naziv: opcije.naziv })); }) : null; if (bI) bI.classList.add("k3-glavno");
    // 🔄 okreni ekran (29.12.): telefon se drži uspravno, a slika je položena. Gde telefon to sam ume, okreće se ceo ekran; inače se okrene samo prikaz
    const okrenut = () => omot.classList.contains("k3-okrenut") || document.fullscreenElement === omot, pisiOkret = () => { bE.textContent = okrenut() ? "🔄 Vrati ekran" : "🔄 Okreni ekran"; bE.classList.toggle("aktivan", okrenut()); iznova(); };
    const bE = dug("🔄 Okreni ekran", "Gledajte položeno, preko celog ekrana", async () => {
        if (okrenut()) { omot.classList.remove("k3-okrenut"); if (document.fullscreenElement === omot) { try { screen.orientation.unlock(); } catch (e) { } await document.exitFullscreen().catch(() => { }); } pisiOkret(); return; }
        try { await omot.requestFullscreen(); await screen.orientation.lock("landscape"); } catch (e) { if (document.fullscreenElement === omot) await document.exitFullscreen().catch(() => { }); if (innerHeight > innerWidth) omot.classList.add("k3-okrenut"); else await omot.requestFullscreen().catch(() => { }); } pisiOkret(); });
    omot.addEventListener("fullscreenchange", () => { if (document.fullscreenElement !== omot) try { screen.orientation.unlock(); } catch (e) { } pisiOkret(); });
    const naOkret = () => { if (!omot.isConnected) { removeEventListener("resize", naOkret); return; } if (innerWidth > innerHeight && omot.classList.contains("k3-okrenut")) { omot.classList.remove("k3-okrenut"); pisiOkret(); } }; addEventListener("resize", naOkret);   // telefon je stvarno okrenut
    const traka = document.createElement("div"); traka.className = "k3-traka"; traka.append(...[bB, bI, sc.pokreti.length ? bO : null, sc.tela.some(t => t.rucka) ? bR : null, sc.tela.some(t => t.detalj) ? bD : null, sc.zidovi.length ? bZ : null, bV, LAMPE.length || TRAKE.length ? bL : null, TRAKE.length ? bK : null, dug("↺ Početak", "Početni pogled", pocetak), bS, matchMedia("(pointer: coarse)").matches || innerHeight > innerWidth ? bE : null].filter(Boolean)); omot.append(traka); javi();
    S.slozi = true; zakazi();
    omot.k3 = { otvoriSve, slika, gotovaSlika, render, zatvori, pocetak, dezeni: dezeniP, sektori: sekt, stanje: S, scena: sc, brzina: n => { if (n) { nivo = n; S.stalanNivo = true; } return nivo; }, uzorci: () => uzorak, iznova };
    return omot;
}

// ⚠ sudari za Raspored (28.12.): vrata i fioke koje ne mogu cele da se otvore jer udaraju u ručicu ili front na susednom zidu; [{ t: tekst, a: ploče koje udaraju, b: ploče u koje udaraju }]
export function sudariModela(podaci, opcije = {}) {
    const sc = napraviScenu(podaci, { ...opcije, detalji: false }), ime = p => { const q = p.lica[0], g = q.g, f = (podaci.grupe || []).find(x => x.id === q.x.g), fi = p.vrsta === "fioka"; return { el: (g.naziv || "element").trim(), deo: fi ? (f && f.naziv && f.id !== g.id ? f.naziv.trim() : "fioka") : p.klapna ? "klapna" : "vrata", fi }; }, m = new Map();
    for (const { p, r, dokle, rucka } of sc.smetaju()) { const a = ime(p), b = ime(r), k = a.el + "|" + a.fi + "|" + b.el + "|" + rucka, x = m.get(k) || m.set(k, { a, b, rucka, pA: new Set(), pB: new Set(), delovi: new Set(), dokle: 1, duz: p.duz, ugao: Math.abs(p.ugao || 0) }).get(k); for (const q of p.lica) x.pA.add(q.x); for (const q of r.lica) x.pB.add(q.x); x.delovi.add(a.deo); x.dokle = Math.min(x.dokle, dokle); }
    const elG = new Map((podaci.grupe || []).map(g => [g.id, g.el])), opis = l => [...l].map(q => ({ p: q.p, src: q.src, el: elG.get(q.g) || null })), po = new Map();
    for (const x of m.values()) { const d = [...x.delovi], fi = x.a.fi, sve = d.every(t => /^fioka \d+$/i.test(t)) && d.length > 1 ? "Fioke " + d.map(t => t.replace(/\D+/, "")).join(", ") : d.join(", ").replace(/^./, c => c.toUpperCase()), vise = d.length > 1 || d[0] === "vrata"; const t = `${x.a.el}: ${sve} ${vise ? "udaraju" : "udara"} u ${x.rucka ? "ručicu" : "front"} (${x.b.el}), ${vise ? "otvaraju" : "otvara"} se samo ${fi ? Math.round(x.dokle * x.duz) * 10 + " mm" : "do " + Math.round(x.dokle * x.ugao * 180 / Math.PI) + "°"}.`, w = po.get(t) || po.set(t, { t, a: [], b: [] }).get(t); w.a.push(...opis(x.pA)); w.b.push(...opis(x.pB)); }
    return [...po.values()];
}
