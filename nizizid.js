// 🧱 Zid niži od ostalih (traženo 25.12.2026.): na njegov gornji deo ide ploča i/ili letvice do plafona. Isto za kuhinju i garderober.
// p.niskiZidovi = { A: { visina, debljina, ploca: { deb: 18|36, kuh, iza, dezen }, letvice: { deb: 18|36, kos, razmak, dezen } } }. Jedinice: cm (deb u mm). x duž zida, y od zida ka prostoriji (zid je od −debljina do 0), z od poda.
import { KANTOVI, kantStrane } from "./model3d.js";
const D = 1.8, NAJ = 278, r2 = v => Math.round(v * 100) / 100, mm = v => Math.round(v * 10), SVE = ["+x", "-x", "+y", "-y", "+z", "-z"];
export const NIZAK_PODRAZ = { visina: 110, debljina: 12 }, LETVICE_PODRAZ = { deb: 36, kos: false, razmak: 10 }, PLOCA_PODRAZ = { deb: 36, kuh: 0, iza: 0 };
export const jeNizak = (n, H) => !!(n && Number(n.visina) > 0 && Number(n.visina) < (Number(H) || 260) - 5);
// letvice od poda do plafona pored zida: n.pod = { L: širina, D: širina, deb, kos, razmak, dezen } (cm)
export const imaPod = n => !!(n && n.pod && (n.pod.L > 0 || n.pod.D > 0));
// raspored letvica: prva na početku, poslednja na kraju zida, između ravnomerno (razmak se malo popravlja)
export function rasporedLetvica(W, sir, razmak) {
    if (W <= sir * 2) return { x: [Math.max(0, (W - sir) / 2)], razmak: 0 };
    const n = Math.max(1, Math.round((W - sir) / (sir + Math.max(1, razmak)))), k = (W - sir) / n;
    return { x: Array.from({ length: n + 1 }, (_, i) => r2(i * k)), razmak: r2(k - sir) };
}
// pregrada od letvica od poda do plafona, levo ili desno od zida: isti račun kao letvice na zidu, samo od poda i pomereno pored zida
function letvicePoda(z, n, s, H) {
    const W = Number(n.pod[s]), dx = s === "L" ? -W : z.duzina, e = napraviNiske({ [z.kljuc]: { visina: 0.001, debljina: n.debljina, letvice: { deb: n.pod.deb, kos: n.pod.kos, razmak: n.pod.razmak } } }, [{ ...z, duzina: W }], H)[0];
    for (const d of e.delovi) { d.box = d.box.map((v, i) => r2(i < 2 ? v + dx : i > 3 && v < 0.01 ? 0 : v)); if (d.rot) d.rot = { ...d.rot, cx: r2(d.rot.cx + dx) }; }
    e.nizak = { ...e.nizak, visina: 0, odPoda: s, letvice: (e.nizak.letvice || []).map(q => q.map(v => v + dx)) };
    return { ...e, naziv: `Letvice od poda ${s === "L" ? "levo" : "desno"} – ${z.naziv || "zid " + z.kljuc}` };
}
export function napraviNiske(niski, zidovi, H) {
    const out = [];
    for (const z of zidovi) { const n = (niski || {})[z.kljuc]; if (imaPod(n)) for (const s of ["L", "D"]) if (n.pod[s] > 0) out.push(letvicePoda(z, n, s, H)); if (!jeNizak(n, H) || !n.ploca && !n.letvice) continue;
        const W = z.duzina, Z0 = Number(n.visina), T = Number(n.debljina) || NIZAK_PODRAZ.debljina, L = [], poruke = [], info = { visina: Z0, debljina: T };
        // vodoravna ploča 18 ili 36 mm (36 = dve ploče od 18 spojene, traka 2/42 posle spajanja), duža od table se nastavlja
        const lezeca = (naziv, mat, y0, y1, z0, deb) => { const kom = Math.max(1, Math.ceil(W / NAJ - 1e-9)), slojeva = deb >= 36 ? 2 : 1; if (kom > 1 && !poruke.length) poruke.push(`Ploče duže od ${mm(NAJ)} mm su iz ${kom} dela.`);
            for (let s = 0; s < slojeva; s++) for (let i = 0; i < kom; i++) { const box = [i * W / kom, (i + 1) * W / kom, y0, y1, z0 + s * D, z0 + (s + 1) * D].map(r2), nz = naziv + (slojeva > 1 ? s ? " – gornja 18, spojiti" : " – donja 18, spojiti" : ""), v = slojeva > 1 ? s ? KANTOVI.absRadna : null : KANTOVI.pvc;
                L.push({ naziv: nz, mat, box, kant: v ? kantStrane(box, nz, SVE, v) : {} }); }
            return z0 + slojeva * D; };
        let zg = Z0;
        if (n.ploca) { const a = Math.max(0, Number(n.ploca.kuh) || 0), b = Math.max(0, Number(n.ploca.iza) || 0); zg = lezeca("ploča na niskom zidu", "oz:nizP_" + z.kljuc, -T - b, a, Z0, n.ploca.deb || 36); info.ploca = { sirina: r2(T + a + b), z: zg }; }
        if (n.letvice) { const q = { ...LETVICE_PODRAZ, ...n.letvice }, mat = "oz:nizL_" + z.kljuc, d = q.deb >= 36 ? 2 * D : D;
            const zd = lezeca("donja ploča letvica", mat, -T, 0, zg, 36); lezeca("gornja ploča letvica", mat, -T, 0, H - 2 * D, 36); const zv = H - 2 * D;
            if (zv - zd < 15) poruke.push("Do plafona nema mesta za letvice."); else {
                // ravno: letvica je široka kao zid; pod 45°: širina tako da okrenuta staje tačno u debljinu zida
                const sir = q.kos ? Math.max(4, r2(T * Math.SQRT2 - d)) : T, zauz = q.kos ? r2((sir + d) / Math.SQRT2) : d, r = rasporedLetvica(W, zauz, Number(q.razmak) || LETVICE_PODRAZ.razmak); Object.assign(info, { letvice: r.x.map(x => [x, x + zauz]), zd, zv, razmak: r.razmak, sirina: sir, deb: d, kos: !!q.kos });
                for (const x of r.x) for (let s = 0; s < (d > D ? 2 : 1); s++) { const c = x + zauz / 2, box = [c - d / 2 + s * D, c - d / 2 + (s + 1) * D, -T / 2 - sir / 2, -T / 2 + sir / 2, zd, zv].map(r2), nz = "letvica do plafona" + (d > D ? s ? " – desna 18, spojiti" : " – leva 18, spojiti" : ""), v = d > D ? s ? KANTOVI.absRadna : null : KANTOVI.pvc;
                    L.push({ naziv: nz, mat, box, kant: v ? kantStrane(box, nz, SVE, v) : {}, ...(q.kos ? { rot: { u: 45, cx: r2(c), cy: r2(-T / 2) } } : {}) }); }
                if (zv - zd > NAJ) poruke.push("Letvica je duža od table (2800 mm)."); } }
        out.push({ naziv: `Nizak zid – ${z.naziv || "zid " + z.kljuc}`, zid: z.kljuc, x: 0, sirina: W, nizak: info, poruke, delovi: L });
    }
    return out;
}
export const napomeneNiskih = elementi => elementi.filter(e => e.nizak).flatMap(e => { const i = e.nizak, t = [];
    if (i.ploca) t.push(`${e.naziv}: ploča na zidu, širina ${mm(i.ploca.sirina)} mm.`);
    if (i.letvice) t.push(`${e.naziv}: ${i.letvice.length} letvica do plafona${i.kos ? " pod uglom 45°" : ""}, ${mm(i.sirina)} × ${mm(i.zv - i.zd)} × ${mm(i.deb)} mm, svetli razmak ${String(Math.round(i.razmak * 100) / 10).replace(".", ",")} mm.`);
    return [...t, ...(e.poruke || []).map(p => `${e.naziv}: ${p}`)]; });
