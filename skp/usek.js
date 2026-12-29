// Useci ploča oko stuba i oko zubića u zidu (traženo 25.12.2026.): prednje mere bira korisnik, a pozadi se samo useca.
// Podnica, plafon i police dobijaju usek (d.izrezi, od zadnje ivice), oko stuba idu vertikalne ploče od iverice od podnice do plafona;
// korpus koji je ceo na plićem delu zida postaje plići. Mere su u cm, x od levog kraja zida, y od (dubljeg) zida ka napred.
import { kantStrane, KANTOVI } from "./model3d.js";
const D = 1.8, RAZ = 0.5, NAJM = 3, r2 = v => Math.round(v * 100) / 100, mm = v => String(Math.round(v * 100) / 10).replace(".", ",");   // RAZ = 5 mm vazduha oko stuba
export const RAZMAK_STUBA = RAZ;

// šta izlazi iz zida: stubovi i zubić (zid koji nije u istoj ravni: jedna strana je dublja). duz(kljuc) = dužina zida
export function izbocine(m, duz, { stubovi = true } = {}) {
    const out = []; if (!m) return out;
    if (stubovi) for (const q of ["stub", "stub2"]) if (m[q + "Sirina"] > 0) out.push({ vrsta: "stub", zid: m[q + "Zid"] || "A", x: Number(m[q + "Od"]) || 0, sirina: Number(m[q + "Sirina"]), dubina: Number(m[q + "Dubina"]) || 20 });
    const z = m.zubZid || "A", L = duz(z), od = Number(m.zubOd) || 0;
    if (m.zubDubina > 0 && L > 0 && od > 0 && od < L) out.push(m.zubDublja === "desno" ? { vrsta: "zub", zid: z, x: 0, sirina: od, dubina: Number(m.zubDubina), granica: od } : { vrsta: "zub", zid: z, x: od, sirina: L - od, dubina: Number(m.zubDubina), granica: od });
    if (m.izMerenja && m.izMerenja.zubovi) out.push(...m.izMerenja.zubovi.map(q => ({ ...q })));   // zid sa više prelaza iz merenja
    return out;
}
// zona useka u okviru elementa: { a, b, y, ceo } – a/b = null kad ide do ivice korpusa; null kad element ne dodiruje stub
export function zonaUseka(p, x, W, pomak = 0) {
    const raz = p.vrsta === "zub" ? RAZ : RAZ; let a = p.x - raz - x, b = p.x + p.sirina + raz - x; if (b <= 0.01 || a >= W - 0.01) return null;
    if (p.x + p.sirina - x <= 0.01 || p.x - x >= W - 0.01) return null;                         // samo vazduh od 5 mm zalazi u susedni korpus
    if (a - D < D + NAJM) a = null; if (b + D > W - D - NAJM) b = null;
    return { a, b, y: r2(p.dubina + raz + pomak), ceo: a == null && b == null };
}
// najveća dužina klizača (mm) iza koje staje stub; null = stub ne smeta fiokama
export function klizacIspred(P, x, W, yF, pomak = 0) {
    const z = P.map(p => zonaUseka(p, x, W, pomak)).filter(Boolean); if (!z.length) return null;
    return Math.max(0, Math.round((yF - Math.max(...z.map(q => q.y + (q.ceo ? 0 : D))) - D - 0.5) * 10));
}
const STR = ["+x", "-x", "+y", "-y", "+z", "-z"];
const saBoxom = (d, box) => {                                             // traka ostaje na istoj strani ploče i kad se promeni njen odnos dužine i širine
    const k = d.kant || {}, str = STR.map(s => [s, k[Object.keys(kantStrane(d.box, d.naziv, [s], 1))[0]]]).filter(([, v]) => v);
    d.box = box.map(r2); d.kant = Object.assign({}, ...str.map(([s, v]) => kantStrane(d.box, d.naziv, [s], v)));
};
const tanka = b => { const t = [b[1] - b[0], b[3] - b[2], b[5] - b[4]]; return t.indexOf(Math.min(...t)); };
const FRONT = /front|vrata|cokla|lajsna|krilo|profil|ispuna|šina/i;

// L = delovi elementa (menja se na mestu), P = izbočine tog zida, x = položaj elementa na zidu, W = širina. Vraća poruke.
export function useciElement(L, P, x, W, { pomak = 0, naziv = "", kant = KANTOVI.pvc } = {}) {
    const poruke = [];
    for (const p of P) {
        const z = zonaUseka(p, x, W, pomak); if (!z) continue;
        const ime = p.vrsta === "zub" ? "zubića" : "stuba", kor = L.filter(d => d.box && tanka(d.box) === 2 && !d.fioka && !FRONT.test(d.naziv) && d.mat !== "hdf");
        if (!kor.length) continue;
        const yF = Math.max(...kor.map(d => d.box[3])), bezN = !z.ceo && (z.b == null ? W - D : z.b + D) - (z.a == null ? D : z.a - D) < 5, Y1 = z.ceo || bezN ? z.y : z.y + D; if (Y1 > yF - 8) { poruke.push(`${naziv}: ${p.vrsta === "zub" ? "zubić" : "stub"} je dublji od korpusa – korpus nije usečen.`); continue; }
        const A = z.a == null ? 0 : z.a, B = z.b == null ? W : z.b, xa = z.a == null ? -1 : z.a, xb = z.b == null ? W + 1 : z.b, gornje = [], novi = [], yMin = Math.min(...kor.map(d => d.box[2]));
        const dno = Math.min(...kor.map(d => d.box[4])), vrh = Math.max(...L.filter(d => d.box && d.mat === kor[0].mat).map(d => d.box[5]));
        const fiokar = d => /fiokara$/.test(d.naziv) && !/iznad/.test(d.naziv), udaraF = L.some(d => fiokar(d) && d.box[0] < xb + D && d.box[1] > xa - D);
        for (const d of [...L]) {
            if (udaraF && fiokar(d)) { const b = d.box; if (b[2] < Y1 + 0.2) saBoxom(d, [b[0], b[1], r2(Y1 + 0.2), b[3], b[4], b[5]]); continue; }   // fiokar je poseban korpus: ceo je plići
            if (!d.box || d.fioka || FRONT.test(d.naziv) && !/maska/i.test(d.naziv) || /oko (stuba|zubića)/.test(d.naziv)) continue;
            const b = d.box, t = tanka(b), s = !z.ceo && (t === 2 && b[4] >= dno + 0.05 || t === 1 && d.mat !== "hdf" && /leđa|leđima/i.test(d.naziv)) ? D : 0; if (b[0] >= xb + s - 0.01 || b[1] <= xa - s + 0.01 || b[2] >= Y1 - 0.01 && !(z.ceo && t === 2)) continue;
            if (t === 2) {
                const krajnja = b[4] < dno + 0.05 || (/^(plafon|vrh)$|^gornja ploča/.test(d.naziv)), k = z.ceo || krajnja ? 0 : D + 0.05, y = z.ceo ? z.y + (krajnja ? 0 : Math.max(0, b[2] - yMin)) : krajnja ? z.y : Y1 + 0.05;
                const c0 = Math.max(b[0], xa - k), c1 = Math.min(b[1], xb + k); if (/^rasponka/.test(d.naziv)) { saBoxom(d, [b[0], b[1], Y1, Y1 + b[3] - b[2], b[4], b[5]]); continue; }
                if (c0 <= b[0] + 0.3 && c1 >= b[1] - 0.3) saBoxom(d, [b[0], b[1], y, b[3], b[4], b[5]]);
                else if (y > b[2] + 0.01) (d.izrezi = d.izrezi || []).push({ x0: r2(c0 <= b[0] + 0.3 ? b[0] : c0), x1: r2(c1 >= b[1] - 0.3 ? b[1] : c1), dub: r2(y - b[2]), oko: p.vrsta });
                if (krajnja && b[4] > dno + 1) gornje.push(b[4]);
            } else if (t === 0) saBoxom(d, [b[0], b[1], (b[0] + b[1]) / 2 < D + 0.1 || (b[0] + b[1]) / 2 > W - D - 0.1 ? z.y : Y1, b[3], b[4], b[5]]);
            else if (/leđa|leđima/i.test(d.naziv)) {
                if (z.ceo) { const g = b[3] - b[2]; saBoxom(d, d.mat === "hdf" ? [b[0], b[1], z.y - g, z.y, b[4], b[5]] : [b[0], b[1], z.y, z.y + g, b[4], b[5]]); continue; }
                const o = d.mat === "hdf" ? 0 : D, Ao = A - o, Bo = B + o, lev = z.a != null && Ao - b[0] > 2, des = z.b != null && b[1] - Bo > 2; if (lev && des) { const n = { ...d, kant: { ...d.kant }, box: [...b] }; saBoxom(n, [Bo, b[1], b[2], b[3], b[4], b[5]]); novi.push(n); }
                if (lev) saBoxom(d, [b[0], Ao, b[2], b[3], b[4], b[5]]); else if (des) saBoxom(d, [Bo, b[1], b[2], b[3], b[4], b[5]]); else L.splice(L.indexOf(d), 1);
            } else saBoxom(d, [b[0], b[1], Y1, Y1 + b[3] - b[2], b[4], b[5]]);                                     // rasponke pozadi idu ispred stuba
        }
        if (!z.ceo) {                                                     // ploče oko stuba: stoje na podnici, idu do plafona (ili do vrha korpusa kad plafona nema)
            const zA = dno + D, zB = gornje.length ? Math.max(...gornje) : vrh, m = (kor.find(d => /podnica|dno|plafon|vrh/.test(d.naziv)) || kor[0]).mat, y0 = Math.min(...kor.map(d => d.box[2]));
            const dod = (n, box, str) => { const q = box.map(r2); L.push({ naziv: n, mat: m, box: q, kant: kantStrane(q, n, str, kant) }); };
            const zadnjaL = L.filter(d => d.box && tanka(d.box) === 0 && d.box[0] < 0.05).length ? D : 0, zadnjaD = L.filter(d => d.box && tanka(d.box) === 0 && d.box[1] > W - 0.05).length ? D : 0;
            if (!bezN) dod(`ploča oko ${ime} (napred)`, [z.a == null ? zadnjaL : A - D, z.b == null ? W - zadnjaD : B + D, z.y, z.y + D, zA, zB], [...(z.a == null ? [] : ["-x"]), ...(z.b == null ? [] : ["+x"])]);
            const strD = z.y - y0 >= 3; if (z.a != null && strD) dod(`ploča oko ${ime} (strana)`, [A - D, A, y0, z.y, zA, zB], []);
            if (z.b != null && strD) dod(`ploča oko ${ime} (strana)`, [B, B + D, y0, z.y, zA, zB], []);
        }
        L.push(...novi);
    }
    for (const d of L) if (d.izrezi) opisiIzrez(d);
    return poruke;
}
// dugačka ploča uz zid (radna ploča, bočna maska uz zid): samo usek, bez ploča oko stuba; box je u merama zida
export function useciPlocu(d, P, pomak = 0) {
    for (const p of P) { const b = d.box, a = Math.max(b[0], p.x - RAZ), c = Math.min(b[1], p.x + p.sirina + RAZ), y = r2(p.dubina + RAZ + pomak); if (c - a < 0.05 || p.x >= b[1] - 0.01 || p.x + p.sirina <= b[0] + 0.01 || y <= b[2] + 0.01 || y > b[3] - 5) continue;
        if (a <= b[0] + 0.01 && c >= b[1] - 0.01) saBoxom(d, [b[0], b[1], y, b[3], b[4], b[5]]); else (d.izrezi = d.izrezi || []).push({ x0: r2(a), x1: r2(c), dub: r2(y - b[2]), oko: p.vrsta }); }
    if (d.izrezi) opisiIzrez(d);
}
export function opisiIzrez(d) { d.izrezi.sort((a, b) => a.x0 - b.x0); const n = d.izrezi.find(q => q.napred), zad = d.izrezi.filter(q => !q.napred);
    d.koso = [n ? `usek napred ${n.x0 <= d.box[0] + 0.01 ? "levo" : "desno"} ${mm(n.x1 - n.x0)} × ${mm(n.dub)} mm (L ugaoni), kant na useku` : "", zad.length ? "izrez pozadi " + zad.map(q => `${mm(q.x1 - q.x0)} × ${mm(q.dub)} mm, od leve ivice ${mm(q.x0 - d.box[0])} mm`).join("; ") : ""].filter(Boolean).join("; "); }
// obris ploče u ravni [x, y]: prednja ivica levo → desno, pa zadnja ivica sa usecima nazad
export function obrisIzreza(b, svi) {
    const n = svi.find(q => q.napred), izrezi = svi.filter(q => !q.napred), yn = n && r2(b[3] - n.dub);   // n: usek napred u uglu ploče (L ugaoni)
    const t = !n ? [[b[0], b[3]], [b[1], b[3]]] : n.x0 <= b[0] + 0.01 ? [[b[0], yn], [n.x1, yn], [n.x1, b[3]], [b[1], b[3]]] : [[b[0], b[3]], [n.x0, b[3]], [n.x0, yn], [b[1], yn]], l = [...izrezi].sort((p, q) => q.x1 - p.x1), kraj = l[0] && l[0].x1 >= b[1] - 0.01, poc = l.length && l[l.length - 1].x0 <= b[0] + 0.01;
    if (!kraj) t.push([b[1], b[2]]);
    l.forEach((q, i) => { const y = r2(b[2] + q.dub); if (!(i === 0 && kraj)) t.push([q.x1, b[2]]); t.push([q.x1, y], [q.x0, y]); if (!(i === l.length - 1 && poc)) t.push([q.x0, b[2]]); });
    if (!poc) t.push([b[0], b[2]]);
    return t;
}
// obloga na zidu sa zubićem: delovi na plićoj strani idu napred za dubinu zubića, a deo preko prelaza se deli na dva
export function pomeriOblogu(el, P, re = /./) {
    const x0 = Number(el.x) || 0;
    for (const p of P.filter(q => q.vrsta === "zub")) for (const d of [...el.delovi]) { const b = d.box; if (!b || !re.test(d.naziv) || d.kos) continue; const g = p.granica - x0, des = p.x > 0;
        const napred = q => { q.box = [q.box[0], q.box[1], r2(q.box[2] + p.dubina), r2(q.box[3] + p.dubina), q.box[4], q.box[5]]; };
        if (b[0] < g - 1 && b[1] > g + 1) { const n = { ...d, kant: { ...d.kant }, box: [...b] }; saBoxom(n, [g, b[1], b[2], b[3], b[4], b[5]]); saBoxom(d, [b[0], g, b[2], b[3], b[4], b[5]]); el.delovi.push(n); napred(des ? n : d); }
        else if ((b[0] + b[1]) / 2 > g === des) napred(d); }
}
// 🔲 Leđa korpusa (traženo 25.12.): puna 18 mm, lesonit, rasponke 100 × 18 između bočnih (jedna dole, jedna gore; viši od metra još po jedna na svakih pola metra) ili bez leđa
export const LEDJA = [["puna", "Puna leđa", "iverica 18 mm"], ["lesonit", "Lesonit", "3 mm, ceo"], ["trake", "Trake lesonita", "200 mm, sa otvorima"], ["rasponke", "Rasponke", "100 mm, bez leđa"], ["bez", "Bez leđa", "otvoreno"]];
export const RASPONKA_LEDJA = 10;
// Trake lesonita umesto celih leđa (korisnik 29.12., slika korpusa ugradnog frižidera): 200 mm, jednaki otvori ispod, između i iznad; niša 1780 dobija četiri
export const TRAKA_LESONITA = 20;
// h = visina korpusa spolja (cm); vraća { b, dna }: visina trake i donje ivice od dna korpusa
export function trakeLesonita(h) {
    const b = Math.min(TRAKA_LESONITA, r2(h / 2)), n = Math.max(1, Math.round(h / 45)), g = (h - n * b) / (n + 1);
    return { b, dna: Array.from({ length: n }, (_, i) => r2(g + i * (b + g))) };
}
// h = svetla visina korpusa (cm); vraća donje ivice rasponki od dna svetle visine
export function mestaRasponki(h, { gore = true } = {}) {
    const R = RASPONKA_LEDJA; if (h < 2 * R + 1) return [0]; const vrh = h - R, n = h > 100 ? Math.ceil(vrh / 50 - 1e-9) : 1;
    return Array.from({ length: n + 1 }, (_, i) => r2(vrh * i / n)).filter((_, i) => gore || i < n);
}
