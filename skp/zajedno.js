// 👁 Svi projekti jednog kupca u istom 3D prikazu (korisnik 28.12.): svaki se okrene ka napred i stane jedan do drugog, uz isti zid.
// Rezultat je običan prikaz za kupca, pa ga otvara postojeća stranica za linkove (investitor.html) bez ikakve izmene.
import { stablo } from "./pregled3d.js";
const POLJE = 60, RAZMAK = 26;                                               // cm: zid pored nameštaja; razmak kad se dodiruju bočni zidovi dva prostora
const cist = v => Math.abs(v - Math.round(v)) < 1e-6 ? Math.round(v) : v, okreni = (c, s) => q => [cist(q[0] * c - q[1] * s), cist(q[0] * s + q[1] * c), q[2] || 0];
const pomeren = (v, d) => [v[0] + d[0], v[1] + d[1], v[2] + d[2]];

// zidovi jednog modela u istom obliku kao prostor iz SketchUp-a: { P0, u, n, duzina, visina, otvori, plocice, k (stari ključ), kz (slovo za boju), pom }
function zidoviModela(prostor, vrh) {
    if (!prostor) return [];
    if (prostor.skica && prostor.skica.length) return prostor.skica.map((z, i) => ({ ...z, otvori: z.otvori || [], k: z.kljuc, kz: String.fromCharCode(65 + i), pom: 0, izb: [] }));
    const l = (prostor.zidovi || []).filter(z => z.pocetak), H = Math.max(prostor.visina || 260, vrh + 1);
    return l.map(z => { const u = [z.pravac[0], -z.pravac[1], 0], n = [z.normala[0], -z.normala[1], 0], ugao = s => l.some(w => w !== z && Math.abs(w.normala[0] * u[0] - w.normala[1] * u[1] - s) < 0.1), pre = ugao(1) ? 0 : POLJE, posle = ugao(-1) ? 0 : POLJE, visina = (prostor.niski || {})[z.kljuc] || H;
        const pl = (prostor.plocice || []).find(q => q.zid === z.kljuc);
        return { k: z.kljuc, kz: z.kljuc, pom: pre, P0: [z.pocetak[0] - u[0] * pre, -z.pocetak[1] - u[1] * pre, 0], u, n, duzina: z.duzina + pre + posle, visina, boja: null,
            otvori: (prostor.prozori || []).filter(p => p && p.zid === z.kljuc && p.sirina > 0).map(p => { const a = Number(p.parapet) || 90; return { x0: p.x + pre, x1: p.x + p.sirina + pre, z0: a, z1: Math.min(visina - 5, a + (Number(p.visina) || 140)) }; }),
            plocice: pl ? { x0: pl.od + pre, x1: pl.do + pre, od: pl.z0, do: pl.z1, debljina: pl.deb } : null, izb: (prostor.izbocine || []).filter(q => q.zid === z.kljuc).map(q => ({ ...q, x: q.x + pre })) }; });
}
// modeli = [{ r: { iz: { podaci, dezenZa }, opcije }, n, ime }] → isti oblik { iz, opcije } za ceo niz
export function spojModele(modeli) {
    const ploce = [], grupe = [], skica = [], planZ = [], uredjZ = [], boje = {}, izvor = new Map(); let X = 0, bocni = false, imaPlan = null, uvezeni = [];
    modeli.forEach(({ r }, br) => {
        const o = r.opcije || {}, bezRucki = o.rucke === false || o.ruckeVidljive === false || ((o.plan && o.plan.opcije || o.uredjaji || {}).rucice === false),   // svaki projekat zadržava svoje otvaranje (push, gola…)
            P = r.iz.podaci, lista = stablo(P), svi = P.ploce.flatMap(x => (x.p || []).flat()); if (!svi.length) return;
        let zid = zidoviModela(o.prostor, Math.max(...svi.map(q => q[2])));
        // glavni pravac: najduži zid, a bez zidova strana ka kojoj gleda najviše nameštaja
        const smer = new Map(); if (zid.length) zid.forEach(z => { const k = z.n.slice(0, 2).map(v => v.toFixed(2)).join(); smer.set(k, { n: z.n, m: ((smer.get(k) || {}).m || 0) + z.duzina }); });
        else lista.filter(g => g.nivo === 0 && g.ploce.length > 2).forEach(g => { const k = g.f.slice(0, 2).map(v => v.toFixed(2)).join(); smer.set(k, { n: g.f, m: ((smer.get(k) || {}).m || 0) + g.ok[1] - g.ok[0] }); });
        const gl = ([...smer.values()].sort((a, b) => b.m - a.m)[0] || { n: [0, -1] }).n, d = Math.hypot(gl[0], gl[1]) || 1, rot = okreni(cist(-gl[1] / d), cist(-gl[0] / d));   // glavni pravac postaje [0, -1]
        const tac = svi.map(rot), naj = (l, i) => [Math.min(...l.map(q => q[i])), Math.max(...l.map(q => q[i]))], [x0, x1] = naj(tac, 0), [y0, y1] = naj(tac, 1), [z0, z1] = naj(tac, 2);
        zid = zid.map(z => ({ ...z, P0: rot(z.P0), u: rot(z.u), n: rot(z.n) }));
        if (!zid.length) {                                                   // prostor nije poznat: zid iza nameštaja, i sa strane ako tamo nešto stoji uz zid
            const kaX = s => lista.some(g => g.nivo === 0 && g.ploce.length > 2 && rot(g.f)[0] * s > 0.95), L = kaX(1), D = kaX(-1), a = x0 - (L ? 0.1 : POLJE), b = x1 + (D ? 0.1 : POLJE), H = Math.max(260, z1 - z0 + 12), z = (P0, u, n, duzina, kz) => ({ P0, u, n, duzina, visina: H, otvori: [], plocice: null, boja: null, kz, pom: 0, izb: [] });
            zid = [z([a, y1 + 0.1, z0], [1, 0, 0], [0, -1, 0], b - a, "A"), ...(L ? [z([a, y0 - POLJE, z0], [0, 1, 0], [1, 0, 0], y1 - y0 + POLJE, "B")] : []), ...(D ? [z([b, y1, z0], [0, -1, 0], [-1, 0, 0], y1 - y0 + POLJE, "C")] : [])];
        }
        const kraj = zid.flatMap(z => [z.P0, [0, 1, 2].map(i => z.P0[i] + z.u[i] * z.duzina)]), [a0, a1] = naj([...kraj, ...tac], 0), pozadi = Math.max(...kraj.map(q => q[1])), pod = Math.min(z0, ...zid.map(z => z.P0[2]));
        const uz = v => zid.some(z => Math.abs(z.u[1]) > 0.5 && Math.abs(z.P0[0] - v) < 15), pomak = [X - a0 + (ploce.length && (bocni || uz(a0)) ? RAZMAK : 0), -pozadi, -pod]; X = a1 + pomak[0]; bocni = uz(a1);
        const T = q => pomeren(rot(q), pomak), id = g => `m${br}_${g}`, kl = k => `m${br}${k}`;
        for (const g of P.grupe) grupe.push({ id: id(g.id), naziv: g.naziv, rod: g.rod ? id(g.rod) : null, front: rot(g.f || g.front || [0, -1]).slice(0, 2), ...(bezRucki ? { bezRucki } : {}), ...(g.el ? { el: { ...g.el, kljuc: g.el.kljuc ? kl(g.el.kljuc) : "" } } : {}) });
        for (const x of P.ploce) { const n = { ...x, g: id(x.g), p: (x.p || []).map(f => f.map(T)), iv: {} }; delete n.smerV; delete n.r; ploce.push(n); izvor.set(n, { x, r, rot }); }
        for (const z of zid) { const { k, kz, pom, izb, ...ost } = z, b = o.bojeZidova && (o.bojeZidova[kz] || o.bojeZidova.svi); if (b) boje[String.fromCharCode(65 + skica.length)] = b; skica.push({ ...ost, ...(k ? { kljuc: kl(k) } : { kljuc: undefined }), P0: pomeren(z.P0, pomak) });
            izb.forEach((q, i) => { const g = `m${br}_stub${kz}${i}`, t = (a, c) => v => pomeren([0, 1, 2].map(j => z.P0[j] + z.u[j] * a + z.n[j] * c + (j === 2 ? v : 0)), pomak), lice = v => [t(q.x, 0)(v), t(q.x + q.sirina, 0)(v), t(q.x + q.sirina, q.dubina)(v), t(q.x, q.dubina)(v)]; grupe.push({ id: g, naziv: "Stub u zidu", rod: null, front: z.n.slice(0, 2) });
                ploce.push({ g, naziv: "stub u zidu", vrsta: "zid", p: [lice(0), lice(z.visina)], iv: {}, kant: {}, mere: [z.visina, q.sirina, q.dubina], src: {} }); }); }
        const pl = o.plan || o.uredjajiPlan, po = new Map(zid.map(z => [z.k, z.pom])); if (pl) for (const z of pl.zidovi || []) (o.plan ? planZ : uredjZ).push({ ...z, kljuc: kl(z.kljuc), donjiRed: (z.donjiRed || []).map(e => ({ ...e, x: (Number(e.x) || 0) + (po.get(z.kljuc) || 0) })) });
        if (o.plan) imaPlan = imaPlan || o.plan; else uvezeni.push([br, lista]);
    });
    // uz kuhinju iz aplikacije prikaz ploču za kuvanje crta samo po planu: uvezena kuhinja dobija svoju stavku u planu
    if (imaPlan) for (const [br, lista] of uvezeni) { const g = lista.find(g => g.nivo === 0 && (/ploč/i.test(g.naziv || "") && !/radn/i.test(g.naziv || "") || /rern/i.test(g.naziv || "") && !/stub|visokar|korpus za/i.test(g.naziv || ""))), q = g && grupe.find(x => x.id === `m${br}_${g.id}`); if (!q) continue; q.el = { ...(q.el || {}), kljuc: `m${br}u:d:0` }; planZ.push({ kljuc: `m${br}u`, donjiRed: [{ x: 0, sirina: 0, ploca: true }] }); }
    const op = modeli.map(m => m.r.opcije || {}), od = x => izvor.get(x);
    return { iz: { podaci: { ploce, grupe }, dezenZa: x => { const q = od(x); return q ? q.r.iz.dezenZa(q.x) : null; } },
        opcije: { naziv: "Sve zajedno", prostor: { skica }, plan: imaPlan ? { ...imaPlan, opcije: { ...imaPlan.opcije, rucice: true }, zidovi: [...planZ, ...uredjZ] } : null, uredjajiPlan: !imaPlan && uredjZ.length ? { zidovi: uredjZ } : null, uredjaji: { ...(op.find(q => q.uredjaji) || {}).uredjaji, rucice: true }, rucke: op.some(q => q.rucke !== false), ruckeVidljive: op.some(q => q.ruckeVidljive !== false), ruckaMasine: (op.find(q => q.ruckaMasine) || {}).ruckaMasine || null, bojeZidova: Object.keys(boje).length ? boje : null,
            godPloce: x => { const q = od(x), g = q && q.r.opcije && q.r.opcije.godPloce && q.r.opcije.godPloce(q.x); return g ? q.rot(g) : null; } } };
}
