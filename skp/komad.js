// Frontovi fioka iz jednog komada (definisao korisnik 24.12.2026.): kod dezena drveta frontovi istog stuba fioka kroje se kao jedna ploča,
// pa se raseca – god teče preko svih fioka. Visina komada = zbir visina frontova + 4 mm po rezu; svaki front se posle rasecanja kantuje u krug.
// Važi za sve sisteme ručica i sve vrste projekata; menja samo krojnu listu i table (nacrt, 3D, SketchUp, okov i metri trake ostaju po frontovima).
import { HVAT, komadFronta } from "./hvat.js";
const JE = n => { const t = String(n || "").toLowerCase(); return /^front.*fiok/.test(t) && !/vertik|^vf |zadnj|bočn|bocn|dno/.test(t); };
const mm = v => String(Math.round(v * 10 * 2) / 2).replace(".", ",");
// l: [{ x, box: [x0, x1, y0, y1, z0, z1], isto }] → stubovi [[odozgo … nadole], …], bar dva fronta iste širine, u istoj ravni, sa razmakom do 40 mm
export function stuboviFioka(l) {
    const po = new Map(), e = v => Math.round(v * 5);
    for (const q of l) { const b = q.box; if (Math.max(b[1] - b[0], b[3] - b[2]) < 5) continue; const k = [...b.slice(0, 4).map(e), q.isto || ""].join("|"); if (!po.has(k)) po.set(k, []); po.get(k).push(q); }
    const out = [];
    for (const g of po.values()) { g.sort((a, b) => b.box[5] - a.box[5]); let s = [];
        for (const q of g) { const p = s[s.length - 1], r = p && p.box[4] - q.box[5]; if (p && (r < -0.05 || r > 4)) { out.push(s); s = []; } s.push(q); }
        out.push(s); }
    return out.filter(s => s.length > 1);
}
export const opisKomada = (visine, traka, koso) => `raseca se po visini, odozgo: ${visine.map(mm).join(" + ")} mm (gotove mere, testera ${mm(HVAT.testera)} mm); posle rasecanja svaki front kantovati u krug${traka ? ": " + traka : ""}, obeležiti redosled${koso ? "; " + koso : ""}`;
const trakaFronta = l => [...new Set(l.flatMap(d => Object.values(d.kant || {}).filter(Boolean)))].join(" / ");
const kosoSvih = l => [...new Set(l.map(d => d.koso).filter(Boolean))].map(k => { const n = l.map((d, i) => d.koso === k ? i + 1 : 0).filter(Boolean); return n.length === l.length ? k : `${n.join(". i ")}. odozgo – ${k}`; }).join("; ");
const staje = (H, W, tb, okr) => H <= tb[0] - 1 && W <= tb[1] - 1 || okr && W <= tb[0] - 1 && H <= tb[1] - 1;

// ploče jednog elementa modela aplikacije (kuhinja, garderober): stub fioka zamenjen jednim komadom
export function komadModela(delovi, materijali = {}, tablaZa = () => [280, 207]) {
    const l = (delovi || []).filter(d => JE(d.naziv) && d.box && !d.kos && !d.mera && !d.bezKroja && (materijali[d.mat] || {}).vrstaDezena === "D").map(d => ({ x: d, box: d.box, isto: d.mat + "|" + (d.pravac || "") }));
    const van = new Set(), novi = [];
    for (const s of stuboviFioka(l)) { const D = s.map(q => q.x), v = s.map(q => q.box[5] - q.box[4]), H = komadFronta(v), a = D[0], b = a.box;
        if (!staje(H, Math.max(b[1] - b[0], b[3] - b[2]), tablaZa(materijali[a.mat]), true)) continue;
        D.forEach(d => van.add(d));
        novi.push({ ...a, box: [...b.slice(0, 4), b[5] - H, b[5]], kant: {}, kosina: undefined, koso: opisKomada(v, trakaFronta(D), kosoSvih(D)), komada: D.length }); }
    return van.size ? [...delovi.filter(d => !van.has(d)), ...novi] : delovi;
}
// projekat iz delova (SketchUp, TV set): stubovi se prepoznaju po položaju ploča u skici (p3); kljuc(d) = ključ ploče u skici, jeDrvo(materijal)
export function komadDelova(delovi, p3, kljuc, jeDrvo, tablaZa = () => [280, 207], zaGrupu = () => true) {   // zaGrupu(g): izbor po korpusu (kružni meni)
    const po = new Map(); for (const d of delovi || []) if (JE(d.naziv) && d.materijal && jeDrvo(d.materijal) && Math.abs(d.debljina - 1.8) < 0.15) { const k = kljuc(d); if (!po.has(k)) po.set(k, []); po.get(k).push(d); }
    if (!po.size) return { delovi, stubova: 0 };
    const l = []; for (const x of p3 || []) { const r = po.get(x.k); if (!r || !zaGrupu(x.g)) continue; const t = [...(x.p || []), ...Object.values(x.iv || {})].flat(); if (!t.length) continue;
        const o = i => t.map(q => q[i]), box = [0, 1, 2].flatMap(i => [Math.min(...o(i)), Math.max(...o(i))]); if (Math.min(box[1] - box[0], box[3] - box[2]) > 3) continue;   // ukoso postavljen element: bez spajanja
        l.push({ x: r, box, isto: r[0].materijal }); }
    const ostalo = new Map(), kol = d => ostalo.has(d) ? ostalo.get(d) : d.kol, novi = new Map(); let stubova = 0;
    for (const s of stuboviFioka(l)) {
        const D = [], uzeto = new Map(); for (const q of s) { const d = q.x.find(d => kol(d) - (uzeto.get(d) || 0) > 0); if (!d) break; uzeto.set(d, (uzeto.get(d) || 0) + 1); D.push(d); }
        if (D.length !== s.length) continue;
        const v = s.map((q, i) => { const h = q.box[5] - q.box[4]; return Math.abs(D[i].sirina - h) < Math.abs(D[i].duzina - h) ? D[i].sirina : D[i].duzina; }), a = D[0], W = v[0] === a.sirina ? a.duzina : a.sirina, H = komadFronta(v);
        const uspravno = D.map(d => { const poKracoj = (d.gxR || d.gxV || d.gx) === "s", visinaJeSirina = Math.abs(d.sirina - v[D.indexOf(d)]) < 0.06; return poKracoj === visinaJeSirina; });   // da li god ide naviše
        if (new Set(uspravno).size > 1 || !staje(H, W, tablaZa(a.materijal), false) && !staje(W, H, tablaZa(a.materijal), false)) continue;
        for (const [d, n] of uzeto) ostalo.set(d, kol(d) - n);
        stubova++;
        const r2 = x => Math.round(x * 100) / 100, x = { ...a, naziv: `${a.naziv} – ${D.length} kom iz jednog komada`, kol: 1, duzina: r2(uspravno[0] ? H : W), sirina: r2(uspravno[0] ? W : H), kant: {}, koso: opisKomada(v, trakaFronta(D), kosoSvih(D)), komada: D.length };
        delete x.gx; delete x.gxR; delete x.gxV; delete x.raz;
        const k = [x.naziv, x.element, x.materijal, x.duzina, x.sirina, x.koso].join("|"), q = novi.get(k); if (q) q.kol++; else novi.set(k, x);
    }
    return { stubova, delovi: stubova ? [...delovi.flatMap(d => !ostalo.has(d) ? [d] : ostalo.get(d) > 0 ? [{ ...d, kol: ostalo.get(d) }] : []), ...novi.values()] : delovi };
}
