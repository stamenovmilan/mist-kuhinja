// 🕳 Plan bušenja (30.12.2026.): za svaku ploču korpusa i fronta crtež i lista rupa. Isto za kuhinju, garderober, TV set i projekte iz SketchUp-a:
// ulaz su ploče iz 3D prikaza (stablo), pa su rupe uvek po stvarnom rasporedu. Računa se u mm.
// Spajanje korpusa (Podešavanja izrade → Sistem sklapanja): "vijak" 4×50 | "konfirmat" 7×50 | "ekscentar" 15 mm sa drvenim tiplama 8×30
import { straneGrupe, frontoviGrupe, otvaranjeFronta, brojSarki, mestaSarki } from "./pregled3d.js";

export const SISTEMI = [["vijak", "Vijak za drvo"], ["konfirmat", "Konfirmat"], ["ekscentar", "Ekscentar"]];
export const imeSistema = s => (SISTEMI.find(q => q[0] === s) || SISTEMI[0])[1];
export const OPIS_SISTEMA = {
    vijak: "Vijak 4×50 mm: Ø4 prolazna kroz ploču i Ø2,5 u ivicu druge ploče. Glava se vidi spolja.",
    konfirmat: "Konfirmat 7×50 mm: Ø7 prolazna kroz ploču, upušteno Ø10 za glavu, i Ø5 u ivicu druge ploče. Glava se pokriva kapicom.",
    ekscentar: "Ekscentar 15 mm sa vijkom i drvena tipla 8×30 mm. Spolja se ne vidi ništa."
};
// presek spoja za podešavanja: stranica (levo) i podnica, sa rupama i merama
export function crtezSpoja(v) {
    const t = (x, y, s, a = "middle") => `<text x="${x}" y="${y}" font-size="15" fill="#fff" text-anchor="${a}">${s}</text>`, r = (x, y, w, h, f, o = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`, D = "#d9b98a", I = 'stroke="#6b5636" stroke-width="1.5"', C = "#8d949c";
    const pl = r(90, 30, 54, 190, D, I) + r(144, 98, 300, 54, D, I) + t(117, 22, "stranica") + t(360, 90, "podnica");
    const s = v === "konfirmat" ? r(90, 110, 9, 30, C) + r(99, 114.5, 45, 21, C) + r(144, 117.5, 96, 15, C) + t(80, 128, "Ø10", "end") + t(117, 240, "Ø7 kroz") + t(200, 176, "Ø5, dubina 40")
        : v === "ekscentar" ? r(111, 117.5, 33, 15, C) + r(144, 119, 80, 12, C) + `<circle cx="246" cy="125" r="22.5" fill="#fff" stroke="${C}" stroke-width="5"/><path d="M234 125h24M246 113v24" stroke="${C}" stroke-width="4"/>` + t(117, 240, "Ø5, dubina 11") + t(246, 176, "Ø15, dubina 13,5") + `<path d="M144 200v-40M246 200v-14M144 196h102" stroke="#fff" stroke-width="1.2" fill="none"/>` + t(195, 214, "34 mm")
        : r(90, 113, 8, 24, C) + r(98, 119, 46, 12, C) + `<path d="M144 119h86l16 6-16 6h-86z" fill="${C}"/>` + t(80, 128, "glava", "end") + t(117, 240, "Ø4 kroz") + t(206, 176, "Ø2,5, dubina 35");
    return `<svg viewBox="0 0 470 256" xmlns="http://www.w3.org/2000/svg" font-family="Arial,sans-serif">${pl}${s}</svg>`;
}
const r1 = v => Math.round(v * 10) / 10 + 0, r5 = v => Math.round(v * 2) / 2 + 0, tx = v => String(r1(v)).replace(".", ","), sk = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const OD_IVICE = 37, KRAJ = 50, K_CASICE = 22.5;                            // sistem 32: 37 mm od prednje ivice; čašica: 5 mm drveta do ivice vrata

// mesta spoja duž dodira (mm od početka): kratak 1–2, ploča 560 mm ima 3
const mestaSpoja = L => { if (L < 60) return [L / 2]; if (L < 200) return [L / 4, 3 * L / 4]; const n = Math.max(2, Math.ceil((L - 2 * KRAJ) / 300 - 0.02) + 1); return Array.from({ length: n }, (_, i) => KRAJ + (L - 2 * KRAJ) * i / (n - 1)); };
// ekscentar: [mesto ekscentra, mesto tiple]
const mestaEksc = L => { if (L < 60) return [[L / 2, null]]; if (L < 200) return [[L / 2 - 16, L / 2 + 16]]; const n = Math.max(2, Math.ceil((L - 2 * KRAJ) / 600 - 0.02) + 1); return Array.from({ length: n }, (_, i) => { const m = KRAJ + (L - 2 * KRAJ) * i / (n - 1); return [m, i === n - 1 ? m - 32 : m + 32]; }); };

const HDF = 10;
// ploča u osama elementa: [a0, a1, b0, b1, z0, z1] u mm; a sleva nadesno gledano spreda, b od zida ka licu, z od poda
function ploceElementa(g, lista) {
    const fiok = new Set(lista.filter(q => q.nivo > 0 && /fiok/i.test(q.naziv || "")).map(q => q.id));
    return g.ploce.filter(x => x.p && x.p[0]).map(x => { const t = x.p.flat(), op = v => { const q = t.map(p => sk(p, v) * 10); return [Math.min(...q), Math.max(...q)]; }, b = [...op(g.u), ...op(g.f), ...op([0, 0, 1])], dim = [b[1] - b[0], b[3] - b[2], b[5] - b[4]], tanka = dim.indexOf(Math.min(...dim));
        return { x, g, b, dim, tanka, deb: dim[tanka], naziv: String(x.naziv || "ploča"), fioka: fiok.has(x.g) || !!(x.src && x.src.fioka) || /^fiok|bo[čc]na .*fiok/i.test(x.naziv || ""), rupe: [], kosa: !!(x.src && x.src.kos) }; });
}
const NIJE_KORPUS = /mask|lajsn|cokl|nogic|radna|profil|ogledal|staklo|šipk|sipk|le[đd]a.*(lesonit|hdf)/i;
const jeFiksna = n => /fiksn|ispod šipke|između šipki/i.test(n), jePolica = p => /^polic/i.test(p.naziv) && !jeFiksna(p.naziv);

export function planBusenja(lista, { sistem = "vijak", rucica = null, imaRucice = true, casica = [48, 6] } = {}) {
    const elementi = [], upoz = new Set(), zbir = {}; const broj = (k, n = 1) => { zbir[k] = (zbir[k] || 0) + n; };
    for (const g of lista.filter(q => !q.nivo)) {
        const P = ploceElementa(g, lista), G = g.ok.map(v => v * 10), srA = (G[0] + G[1]) / 2, srB = (G[2] + G[3]) / 2, visok = G[4] > 1100;
        const K = P.filter(p => /^(korpus|polica)$/.test(p.x.vrsta) && p.deb > HDF && p.deb < 26.5 && !NIJE_KORPUS.test(p.naziv)), korpus = K.filter(p => !p.fioka), kut = K.filter(p => p.fioka);
        // rupa: lice = [osa, ±1] strana ploče, m = mesto [a, b, z]; dub null = kroz ploču; upust = prečnik upuštanja sa te strane
        const rupa = (p, os, zn, m, d, dub, vrsta, sta, x = {}) => p.rupe.push({ os, zn, m: m.map(r1), d, dub, vrsta, sta, ...x });
        const spoj = (A, B, os, sis) => {                                  // kraj ploče B naleže na lice ploče A
            const t = B.tanka, v = [0, 1, 2].find(i => i !== os && i !== t), v0 = Math.max(A.b[v * 2], B.b[v * 2]), v1 = Math.min(A.b[v * 2 + 1], B.b[v * 2 + 1]), L = v1 - v0, plus = B.b[os * 2] > (A.b[os * 2] + A.b[os * 2 + 1]) / 2 - 1;   // B je sa veće strane
            const licA = plus ? 1 : -1, krajB = plus ? -1 : 1, zA = A.b[os * 2 + (plus ? 1 : 0)], zB = B.b[os * 2 + (plus ? 0 : 1)], sr = (B.b[t * 2] + B.b[t * 2 + 1]) / 2, u = `${B.naziv}`, na = `${A.naziv}`, mk = (o, w) => { const m = [0, 0, 0]; m[os] = o; m[t] = sr; m[v] = v0 + w; return m; };
            const zauzeto = w => A.rupe.some(h => h.os === os && h.dub == null && Math.abs(h.m[v] - v0 - w) < 14 && Math.abs(h.m[t] - sr) < 14);
            if (sis === "ekscentar") {
                const cen = [srA, srB, (G[4] + G[5]) / 2], lic = t === 2 ? (visok ? 1 : sr > cen[2] && G[5] - B.b[5] < 60 ? 1 : -1) : sr < cen[t] ? 1 : -1;   // ekscentar je na strani koja se manje vidi: iznutra, a na dnu ispod
                for (let [m, tip] of mestaEksc(L)) {
                    // ekscentri i njihove rupe na istoj ploči ne smeju da se preklope (npr. ugao rasponke): pomeri ka sredini
                    const bl = w => { const q = mk(zB + (plus ? 34 : -34), w); return B.rupe.some(h => h.vrsta === "ekscentar" && Math.hypot(h.m[os] - q[os], h.m[v] - q[v]) < 32); }, smerM = m < L / 2 ? 16 : -16;
                    const suprotno = w => A.rupe.some(h => h.os === os && h.zn === -licA && h.dub != null && Math.abs(h.m[t] - sr) < 14 && Math.abs(h.m[v] - v0 - w) < 14);   // ista visina sa druge strane iste ploče: razmakni, da se rupe ne sretnu
                    if (suprotno(m) || tip != null && suprotno(tip)) { const o = [64, -64, 96, -96].find(d => [m, tip ?? m].every(w => w + d > 20 && w + d < L - 20 && !suprotno(w + d))); if (o) { m += o; if (tip != null) tip += o; } else upoz.add(`${g.naziv}: na ploču „${A.naziv}“ dolazi ploča sa obe strane na istom mestu, pa se rupe za ekscentar sreću. Razmaknite ih na licu mesta.`); }
                    if (bl(m)) for (let n = 1; n < 8; n++) { const w = m + smerM * n; if (w > 20 && w < L - 20 && !bl(w)) { if (tip != null) { tip += smerM * n; if (tip < 12 || tip > L - 12) tip = w - Math.sign(tip - w) * 32; } m = w; break; } }
                    rupa(A, os, licA, mk(zA, m), 5, 11, "vijak ekscentra", `vijak ekscentra → ${u}`); rupa(B, os, krajB, mk(zB, m), 8, 34, "vijak ekscentra", `vijak ekscentra → ${na}`);
                    const c = mk(zB + (plus ? 34 : -34), m); c[t] = B.b[t * 2 + (lic > 0 ? 1 : 0)]; rupa(B, t, lic, c, 15, 13.5, "ekscentar", "ekscentar"); broj("Ekscentar sa vijkom");
                    if (tip != null) { rupa(A, os, licA, mk(zA, tip), 8, 12, "tipla", `tipla 8×30 → ${u}`); rupa(B, os, krajB, mk(zB, tip), 8, 20, "tipla", `tipla 8×30 → ${na}`); broj("Drvena tipla 8×30"); }
                }
                return;
            }
            const kon = sis === "konfirmat";
            for (let m of mestaSpoja(L)) { if (zauzeto(m)) { m += m + 32 < L - 15 ? 32 : -32; upoz.add(`${g.naziv}: na ploču „${A.naziv}“ dolazi ploča sa obe strane na istoj visini. Rupe su razmaknute 32 mm, ali proverite da li možete da zavrnete drugi vijak.`); }
                rupa(A, os, -licA, mk(zA, m), kon ? 7 : 4, null, sis, `${kon ? "konfirmat" : "vijak"} → ${u}`, { upust: kon ? 10 : 8 }); rupa(B, os, krajB, mk(zB, m), kon ? 5 : 2.5, kon ? 40 : 35, sis, `${kon ? "konfirmat" : "vijak"} ← ${na}`); broj(kon ? "Konfirmat 7×50" : "Vijak 4×50"); }
        };
        const spoji = (l, sis) => { for (const A of l) for (const B of l) { if (A === B || B.tanka === A.tanka || jePolica(A) || jePolica(B)) continue; const os = A.tanka, t = B.tanka, v = [0, 1, 2].find(i => i !== os && i !== t), tol = jeFiksna(B.naziv) ? 2 : 0.8;
            if (Math.min(Math.abs(B.b[os * 2] - A.b[os * 2 + 1]), Math.abs(B.b[os * 2 + 1] - A.b[os * 2])) > tol) continue;
            if (Math.min(A.b[t * 2 + 1], B.b[t * 2 + 1]) - Math.max(A.b[t * 2], B.b[t * 2]) < B.deb * 0.9 || Math.min(A.b[v * 2 + 1], B.b[v * 2 + 1]) - Math.max(A.b[v * 2], B.b[v * 2]) < 40) continue;
            if (A.kosa || B.kosa) { upoz.add(`${g.naziv}: kose ploče (${A.kosa ? A.naziv : B.naziv}) nisu u planu, te rupe izmerite na licu mesta.`); continue; } spoj(A, B, os, sis); } };
        spoji(korpus, sistem);
        const grF = new Map(); for (const p of kut) { const k = (p.naziv.match(/\d+/) || [""])[0] + "|" + p.x.g; (grF.get(k) || grF.set(k, []).get(k)).push(p); } for (const l of grF.values()) spoji(l, "vijak");   // kutije fioka su uvek na vijak

        // vodoravne ploče i police: gde šarka ne sme
        const vod = korpus.filter(p => p.tanka === 2), stran = korpus.filter(p => p.tanka === 0);
        // nosači polica Ø5: 37 mm od prednje ivice stranice i 37 mm od zadnje ivice police
        for (const p of korpus.filter(q => jePolica(q) && q.tanka === 2)) for (const [kraj, zn] of [[p.b[0], 1], [p.b[1], -1]]) {
            const s = stran.find(q => Math.abs((zn > 0 ? q.b[1] : q.b[0]) - kraj) < 4 && q.b[4] < p.b[4] && q.b[5] > p.b[5] && Math.min(q.b[3], p.b[3]) - Math.max(q.b[2], p.b[2]) > 80); if (!s) { upoz.add(`${g.naziv}: ${p.naziv} nema stranicu na kraju, nosači nisu ucrtani.`); continue; }
            for (const b of [Math.min(s.b[3] - OD_IVICE, p.b[3] - 15), Math.max(s.b[2], p.b[2]) + OD_IVICE]) { rupa(s, 0, zn, [zn > 0 ? s.b[1] : s.b[0], b, p.b[4] - 2.5], 5, 12, "polica", `nosač police (donja ivica police ${tx(p.b[4] - s.b[4])} mm od dna ploče)`); broj("Nosač police"); } }
        // klizači: osa klizača na sredini stranice fioke; prva rupa 37 mm od prednje ivice, ostale u rasteru 32
        for (const k of kut.filter(p => p.tanka === 0 && p.dim[1] > 200)) { const levo = (k.b[0] + k.b[1]) / 2 < srA, z = (k.b[4] + k.b[5]) / 2;
            const s = stran.filter(q => q.b[4] < z && q.b[5] > z).map(q => ({ q, r: Math.min(Math.abs(q.b[1] - k.b[0]), Math.abs(q.b[0] - k.b[1])) })).filter(o => o.r < 30).sort((a, b) => a.r - b.r)[0]; if (!s) continue;
            const zn = s.q.b[1] <= k.b[0] + 1 ? 1 : -1; for (const d of k.dim[1] >= 290 ? [37, 261] : [37, 165]) rupa(s.q, 0, zn, [zn > 0 ? s.q.b[1] : s.q.b[0], s.q.b[3] - d, z], 2.5, 10, "klizač", "klizač, osa"); broj("Par klizača", 0.5); }

        // frontovi: čašice, pločice šarki i ručice
        for (const s of straneGrupe(g)) { const F = frontoviGrupe(s), isti = Math.abs(sk(s.f, g.f)) > 0.9, os = isti ? 0 : 1;
            for (const q of F) { const p = P.find(o => o.x === q.x); if (!p || p.x.vrsta === "staklo" || p.kosa) { if (p && p.x.vrsta === "staklo") upoz.add(`${g.naziv}: staklena vrata buši proizvođač vrata, a pločice šarki su ucrtane u korpus.`); if (!p || p.kosa) continue; }
                const o = otvaranjeFronta(q, F, s), staklo = p.x.vrsta === "staklo", W = p.dim[os], H = p.dim[2], dub = os ? 0 : 1, sm = sk(s.f, os ? g.u : g.f) > 0 ? 1 : -1, iza = p.b[dub * 2 + (sm > 0 ? 0 : 1)], lic = p.b[dub * 2 + (sm > 0 ? 1 : 0)], uz = sk(s.u, os ? g.f : g.u) > 0 ? 1 : -1, tac = (h, w, y) => { const m = [0, 0, 0]; m[os] = h; m[dub] = w; m[2] = y; return m; };
                if (o === "levo" || o === "desno" || o === "klapna") { const usp = o !== "klapna", mala = (o === "levo") === (uz > 0), ziv = usp ? p.b[os * 2 + (mala ? 0 : 1)] : p.b[5], un = usp ? mala ? 1 : -1 : -1, duz = usp ? H : W, poc = usp ? p.b[4] : p.b[os * 2];
                    // ploča korpusa na koju ide pločica šarke
                    const nos = korpus.filter(k => k.tanka === (usp ? os : 2)).map(k => { const c0 = k.b[(usp ? os : 2) * 2], c1 = k.b[(usp ? os : 2) * 2 + 1], spolja = Math.abs((un > 0 ? c0 : c1) - ziv), kr = k.b[dub * 2 + (sm > 0 ? 1 : 0)]; return { k, r: ziv > c0 - 6 && ziv < c1 + 6 ? 0 : spolja, kr, bl: Math.abs(kr - iza) }; }).filter(n => n.r < 12 && n.bl < 45 && (usp ? Math.min(n.k.b[5], p.b[5]) - Math.max(n.k.b[4], p.b[4]) > 60 : true)).sort((a, b) => a.r - b.r || a.bl - b.bl);
                    if (!nos.length) upoz.add(/slepi|ugaon/i.test(g.naziv) ? `${g.naziv}: vrata su na šarkama za slepi ugao. Pločica ide na poleđinu slepog fronta, pa njene rupe izmerite po uputstvu te šarke.` : `${g.naziv}: ${p.naziv} – nije nađena stranica za pločice šarki, ucrtane su samo rupe u vratima.`);
                    const smeta = z => usp && (vod.some(k => k.b[4] - 28 < z && k.b[5] + 28 > z && Math.min(k.b[os * 2 + 1], p.b[os * 2 + 1]) - Math.max(k.b[os * 2], p.b[os * 2]) > 40) || nos.slice(0, 1).some(n => n.k.rupe.some(h => h.os === os && h.vrsta === "klizač" && Math.abs(h.m[2] - z) < 26)));
                    for (const c of mestaSarki(duz / 10, usp ? brojSarki(duz / 10) : 2)) { let z = poc + c * 10; if (smeta(z)) for (let d = 5; d <= 90; d += 5) { const l = [z + d, z - d].find(y => y > poc + 70 && y < poc + duz - 70 && !smeta(y)); if (l != null) { z = l; break; } }
                        const naV = (od, duzO, d, dubina, v, t) => rupa(p, dub, -sm, usp ? tac(ziv + un * od, iza, z + duzO) : tac(z + duzO, iza, ziv + un * od), d, dubina, v, t);
                        if (!staklo) { naV(K_CASICE, 0, 35, 13, "čašica", "čašica šarke"); for (const e of [-1, 1]) naV(K_CASICE + casica[1], e * casica[0] / 2, 2.5, 10, "šarka", "šraf čašice 3,5×16"); } broj("Šarka");
                        const n = nos.find(n => !usp || n.k.b[4] < z - 20 && n.k.b[5] > z + 20); if (!n) continue; const t = usp ? os : 2, lk = un, zk = n.k.b[t * 2 + (lk > 0 ? 1 : 0)], dd = n.kr - sm * OD_IVICE;
                        for (const e of [-16, 16]) { const m = [0, 0, 0]; m[t] = zk; m[dub] = dd; m[usp ? 2 : os] = z + e; rupa(n.k, t, lk, m, 2.5, 10, "šarka", "pločica šarke, šraf 3,5×16"); } } }
                if (staklo || !imaRucice || o === "klizno") continue;
                // ručica: isto mesto kao na 3D prikazu za kupca
                if (!rucica) { upoz.add("Rupe za ručice nisu ucrtane, jer model ručice nije izabran. Izaberite ga u koraku Okov."); continue; }
                if (rucica.ukopna) { upoz.add("Ukopavajuća ručica traži glodanje, pa nije u planu. Mere otvora su u uputstvu za ručicu."); continue; }
                const c0 = p.b[os * 2], c1 = p.b[os * 2 + 1], sr = (c0 + c1) / 2, raz = Number(rucica.rupe) || 0, dugme = !raz && /dugme|kocka/.test(rucica.tip || "") || rucica.tip === "tdugme", vf = /\bVF\b|vertikalna fioka/i.test(p.naziv);
                if (!raz && !dugme) { upoz.add(`Za ručicu ${rucica.marka} ${rucica.model} nije poznat razmak rupa, pa rupe nisu ucrtane.`); continue; }
                let c, usprav = false; if (vf) { c = [sr, (p.b[4] + p.b[5]) / 2]; usprav = true; } else if (/^(fioka|klapna|masina)$/.test(o)) c = [sr, o === "klapna" ? p.b[4] + 40 : p.b[5] - Math.min(50, H / 2)];
                else { const mala = (o === "levo") === (uz > 0), L = Math.min(260, H * 0.4), z0 = g.ok[4] > 110 || q.z0 > 110 ? p.b[4] + 50 : H > 1250 ? Math.max(p.b[4] + 50, Math.min(p.b[5] - L - 50, 920)) : p.b[5] - 50 - L; usprav = true; c = [mala ? c1 - 40 : c0 + 40, z0 + L / 2]; if (dugme) c[1] = z0 > p.b[4] + 60 ? p.b[5] - 50 : p.b[4] + 50; }
                const duzR = usprav ? H : W; if (raz > duzR - 40) { upoz.add(`${g.naziv}: ${p.naziv} je manji od ručice (${raz} mm), rupe za nju nisu ucrtane.`); continue; }
                for (const e of dugme ? [0] : [-raz / 2, raz / 2]) rupa(p, dub, sm, usprav ? tac(c[0], lic, c[1] + e) : tac(c[0] + e, lic, c[1]), 5, null, "ručica", `ručica ${rucica.marka} ${rucica.model}`); broj("Ručica"); } }
        // rupe na istom mestu sa obe strane ploče (srednja vertikala): pliće, da se ne sretnu
        for (const p of P) for (const h of p.rupe) for (const k of p.rupe) if (h.zn > 0 && k.zn < 0 && h.os === p.tanka && k.os === h.os && h.dub != null && k.dub != null && h.dub + k.dub > p.deb - 1 && Math.hypot(...h.m.map((v, i) => i === h.os ? 0 : v - k.m[i])) < (h.d + k.d) / 2) h.dub = k.dub = Math.floor(p.deb - 1) / 2;
        const l = P.filter(p => p.rupe.length); if (l.length) elementi.push({ g, naziv: g.naziv || "Element", sr: [srA, srB, (G[4] + G[5]) / 2], ploce: l });
    }
    return { sistem, elementi, upozorenja: [...upoz], zbir };
}

// ---------- pogledi: ploča gledana sa strane sa koje se buši; X od leve, Y od donje ivice crteža ----------
const OSE = { 0: [1, 2], 1: [0, 2], 2: [0, 1] }, OBRNI = { LEVO: "DESNO", DESNO: "LEVO", PREDNJA: "ZADNJA", ZADNJA: "PREDNJA" };
const OSE_G = [(q, g) => sk(q, g.u), (q, g) => sk(q, g.f), q => q[2]];
export const debljinaTrake = t => { const m = String(t).replace(",", ".").match(/(\d+(?:\.\d+)?)\s*[\/x×]\s*(\d+(?:\.\d+)?)/); return m ? Math.min(Number(m[1]), Number(m[2])) : /ABS/i.test(t) ? 2 : 0.5; };
export function pogledPloce(p, zn, sr) {
    const t = p.tanka, [h, v] = OSE[t], b = p.b, W = b[h * 2 + 1] - b[h * 2], H = b[v * 2 + 1] - b[v * 2];
    const ogl = t === 0 ? zn > 0 : zn < 0, X = m => r1(ogl ? b[h * 2 + 1] - m[h] : m[h] - b[h * 2]), Y = m => r1(t === 2 ? b[v * 2 + 1] - m[v] : m[v] - b[v * 2]);   // pod i police: prednja ivica je dole
    const L0 = t === 0 ? "ZADNJA" : "LEVO", iv = { levo: ogl ? OBRNI[L0] : L0, desno: ogl ? L0 : OBRNI[L0], dole: t === 2 ? "PREDNJA" : "DOLE", gore: t === 2 ? "ZADNJA" : "GORE" };
    const rupe = [], kant = [];
    for (const q of p.rupe) { if (q.os === t) { if (q.dub == null || q.zn === zn) rupe.push({ x: X(q.m), y: Y(q.m), d: q.d, dub: q.dub, upust: q.zn === zn ? q.upust : null, upustPozadi: q.zn !== zn ? q.upust : null, vrsta: q.vrsta, sta: q.sta }); }
        else { const naH = q.os === h, veca = q.zn > 0, strana = naH ? (veca !== ogl ? "desno" : "levo") : (t === 2 ? !veca : veca) ? "gore" : "dole"; kant.push({ strana, duz: naH ? Y(q.m) : X(q.m), d: q.d, dub: q.dub, vrsta: q.vrsta, sta: q.sta }); } }
    const fr = p.x.vrsta === "front", lice = fr ? (zn * (sr[t] < (b[t * 2] + b[t * 2 + 1]) / 2 ? 1 : -1) > 0 ? "lice" : "zadnja strana") : t === 2 ? (zn > 0 ? "gornja strana" : "donja strana") : (zn > 0) === (sr[t] > (b[t * 2] + b[t * 2 + 1]) / 2) ? "unutrašnja strana" : "spoljna strana";
    // debljina trake po ivici crteža (za konturu bez trake u DXF-u)
    const traka = {}, kn = p.x.kant || {}; for (const [k, l] of Object.entries(p.x.iv || {})) if (kn[k] && l && l.length) { const c = OSE_G.map(f => l.reduce((a, q) => a + f(q, p.g), 0) / l.length * 10), d = [["levo", X(c)], ["desno", W - X(c)], ["dole", Y(c)], ["gore", H - Y(c)]].sort((a, q) => Math.abs(a[1]) - Math.abs(q[1]))[0]; if (Math.abs(d[1]) < 3) traka[d[0]] = debljinaTrake(kn[k]); }
    return { zn, traka, W: r1(W), H: r1(H), iv, lice, rupe: rupe.sort((a, c) => a.y - c.y || a.x - c.x), kant: kant.sort((a, c) => a.strana.localeCompare(c.strana) || a.duz - c.duz) };
}
// jednake ploče (iste mere, dezen i rupe) su jedan crtež sa brojem komada
export function listaPloca(plan, dezen = () => "") {
    const m = new Map();
    plan.elementi.forEach((e, ei) => { for (const p of e.ploce) {
        const slepe = zn => p.rupe.some(q => q.os === p.tanka && q.zn === zn && q.dub != null), sve = [1, -1].filter(slepe), kroz = p.rupe.filter(q => q.os === p.tanka && q.dub == null), zn = sve.length ? sve : [kroz.length ? kroz[0].zn : 1];
        const pog = zn.map(z => pogledPloce(p, z, e.sr)), dz = dezen(p.x), kl = JSON.stringify([p.naziv.replace(/\s*\d+(\s|$)/, "$1"), dz, r5(p.deb), pog.map(q => [q.lice, r5(q.W), r5(q.H), q.rupe.map(o => [r5(o.x), r5(o.y), o.d, o.dub]), q.kant.map(o => [o.strana, r5(o.duz), o.d, o.dub])])]);
        const q = m.get(kl) || { naziv: p.naziv, dezen: dz, deb: r1(p.deb), W: pog[0].W, H: pog[0].H, pogledi: pog, kom: 0, el: new Map(), red: ei, strana: p.tanka === 0 && p.x.vrsta !== "front" ? ((p.b[0] + p.b[1]) / 2 < e.sr[0] - 20 ? "leva" : (p.b[0] + p.b[1]) / 2 > e.sr[0] + 20 ? "desna" : "") : "" };
        q.kom++; q.el.set(e.naziv, (q.el.get(e.naziv) || 0) + 1); m.set(kl, q); } });
    return [...m.values()].sort((a, b) => a.red - b.red).map((q, i) => ({ ...q, oznaka: "B" + (i + 1) }));
}
export const naslovPloce = q => `${q.oznaka} · ${q.naziv}${q.strana && !/lev|desn/i.test(q.naziv) ? " " + q.strana : ""} · ${tx(q.W)} × ${tx(q.H)} × ${tx(q.deb)} mm · ${q.kom} kom`;
const RUBOVI = { levo: "ivica levo", desno: "ivica desno", dole: "ivica dole", gore: "ivica gore" };
// tabela rupa: iste rupe u jednom redu [rupa, dubina, mesta, kom, čemu služi]
export function redoviRupa(q) {
    const red = new Map(), dodaj = (k, r, m) => { const o = red.get(k) || { ...r, m: [] }; o.m.push(m); red.set(k, o); };
    q.pogledi.forEach((g, i) => { for (const o of g.rupe) { if (i && o.dub == null) continue; const up = o.upust || o.upustPozadi; dodaj(["L", g.zn, o.d, o.dub, o.sta, o.upust].join("|"), { rupa: `Ø${tx(o.d)}`, dub: o.dub == null ? "kroz" + (up ? `, upust Ø${tx(up)} ${o.upust ? "sa ove strane" : "sa druge strane"}` : "") : `${tx(o.dub)} mm`, gde: g.lice, sta: o.sta }, `${tx(o.x)} × ${tx(o.y)}`); } });
    for (const o of q.pogledi[0].kant) dodaj(["K", o.strana, o.d, o.dub, o.sta].join("|"), { rupa: `Ø${tx(o.d)}`, dub: `${tx(o.dub)} mm`, gde: RUBOVI[o.strana], sta: o.sta }, tx(o.duz));
    return [...red.values()].map(o => [o.rupa, o.dub, o.gde, o.m.join("; "), String(o.m.length), o.sta]);
}
const BOJE = { konfirmat: "#c0392b", vijak: "#c0392b", ekscentar: "#c0392b", "vijak ekscentra": "#c0392b", tipla: "#8a5a18", polica: "#1f6f43", "klizač": "#6b3fa0", "čašica": "#1f5fbf", "šarka": "#1f5fbf", "ručica": "#b8860b" };
export const LEGENDA = [["#c0392b", "spajanje"], ["#8a5a18", "tipla"], ["#1f6f43", "nosač police"], ["#6b3fa0", "klizač"], ["#1f5fbf", "šarka"], ["#b8860b", "ručica"]];
export function crtezPogleda(q, g, { maxW = 760, maxH = 560 } = {}) {
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), k = Math.min(maxW / g.W, maxH / g.H), L = 140, G0 = 74, D = 118, R = 84, w = Math.max(g.W * k, 60), hh = Math.max(g.H * k, 30), VW = Math.max(w + L + R, 560), VH = hh + G0 + D, x0 = L + (VW - L - R - w) / 2, X = x => x0 + x * w / g.W, Y = y => G0 + hh - y * hh / g.H;
    s.setAttribute("viewBox", `0 0 ${r1(VW)} ${r1(VH)}`); s.setAttribute("class", "crtez-rupa");
    const el = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const [n, v] of Object.entries(a)) e.setAttribute(n, typeof v === "number" ? r1(v) : v); if (txt != null) e.textContent = txt; s.append(e); return e; }, T = (x, y, t, a = {}) => el("text", { x, y, "font-size": 18, "font-family": "Arial,sans-serif", fill: "#111", "text-anchor": "middle", ...a }, t), li = (a, b, c, d, st = {}) => el("line", { x1: a, y1: b, x2: c, y2: d, stroke: "#777", "stroke-width": 1, ...st });
    el("rect", { x: 0, y: 0, width: VW, height: VH, fill: "#fff" }); T(VW / 2, 24, g.lice.toUpperCase(), { "font-weight": 700, "font-size": 20 }); el("rect", { x: X(0), y: Y(g.H), width: w, height: hh, fill: "#fbf6ec", stroke: "#111", "stroke-width": 2.5 });
    T(X(g.W / 2), G0 - 12, g.iv.gore, { "font-size": 14, fill: "#555" }); T(X(g.W / 2), VH - 10, `${g.iv.dole} · ${tx(g.W)} mm`, { "font-size": 17, "font-weight": 700 });
    T(X(g.W) + 22, Y(g.H / 2), g.iv.desno, { "font-size": 14, fill: "#555", transform: `rotate(90 ${r1(X(g.W) + 22)} ${r1(Y(g.H / 2))})` }); T(20, Y(g.H / 2), `${g.iv.levo} · ${tx(g.H)} mm`, { "font-size": 17, "font-weight": 700, transform: `rotate(-90 20 ${r1(Y(g.H / 2))})` });
    // kote od leve i donje ivice; brojevi koji bi se preklopili idu u sledeći red
    const xs = [...new Set([...g.rupe.map(o => o.x), ...g.kant.filter(o => /dole|gore/.test(o.strana)).map(o => o.duz)])].sort((a, b) => a - b), ys = [...new Set([...g.rupe.map(o => o.y), ...g.kant.filter(o => /levo|desno/.test(o.strana)).map(o => o.duz)])].sort((a, b) => a - b), kraj = [-99, -99, -99];
    for (const x of xs) { const t = tx(x), sir = t.length * 8.6 + 6; let r = kraj.findIndex(v => X(x) - sir / 2 > v); if (r < 0) r = kraj.indexOf(Math.min(...kraj)); kraj[r] = X(x) + sir / 2; li(X(x), Y(0), X(x), Y(0) + 8 + r * 19, { stroke: "#999" }); T(X(x), Y(0) + 24 + r * 19, t, { "font-size": 15 }); }
    let zy = 1e9; for (const y of ys) { const py = Math.min(Y(y), zy - 15); zy = py; li(X(0), Y(y), X(0) - 14, py, { stroke: "#999" }); T(X(0) - 18, py + 5, tx(y), { "font-size": 15, "text-anchor": "end" }); }
    for (const o of g.kant) { const c = BOJE[o.vrsta] || "#111", d = Math.max(o.d * k, 2.5), l = Math.min(o.dub * k, (/levo|desno/.test(o.strana) ? w : hh) / 2), [ax, ay, bx, by] = o.strana === "levo" ? [X(0), Y(o.duz), X(0) + l, Y(o.duz)] : o.strana === "desno" ? [X(g.W), Y(o.duz), X(g.W) - l, Y(o.duz)] : o.strana === "dole" ? [X(o.duz), Y(0), X(o.duz), Y(0) - l] : [X(o.duz), Y(g.H), X(o.duz), Y(g.H) + l]; li(ax, ay, bx, by, { stroke: c, "stroke-width": d, "stroke-dasharray": "5 3", opacity: .75 }); }
    for (const o of g.rupe) { const c = BOJE[o.vrsta] || "#111", r = Math.max(o.d * k / 2, 3.2); if (o.upust) el("circle", { cx: X(o.x), cy: Y(o.y), r: Math.max(o.upust * k / 2, r + 2.5), fill: "none", stroke: c, "stroke-width": 1.2 }); el("circle", { cx: X(o.x), cy: Y(o.y), r, fill: o.dub == null ? "#fff" : c, "fill-opacity": o.d > 14 ? .25 : 1, stroke: c, "stroke-width": 1.8 }); if (o.d > 14) { li(X(o.x) - 5, Y(o.y), X(o.x) + 5, Y(o.y), { stroke: c }); li(X(o.x), Y(o.y) - 5, X(o.x), Y(o.y) + 5, { stroke: c }); } }
    return s;
}
// ---------- DXF R12, mm 1:1 ----------
// Sloj po alatu: LICE_D7_KROZ, LICE_D15_T13_5, DRUGA_STRANA_…, KANT_D5_T40 (rupa u ivici, crta = osa i dubina), KONTURA = gotova mera, KONTURA_BEZ_TRAKE = mera za sečenje
const ascii = t => String(t).replace(/đ/g, "dj").replace(/Đ/g, "Dj").replace(/Ø/g, "D").replace(/×/g, "x").replace(/·/g, "-").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "-");
function dxf() {
    const e = [], slojevi = new Map([["KONTURA", 7], ["TEKST", 3]]), br = v => String(Math.round(v * 100) / 100 + 0), sl = (n, b) => { if (!slojevi.has(n)) slojevi.set(n, b); return n; }, nz = (p, d, t) => `${p}_D${tx(d).replace(",", "_")}_${t == null ? "KROZ" : "T" + tx(t).replace(",", "_")}`;
    const li = (n, [a, b], [c, d]) => e.push("0", "LINE", "8", n, "10", br(a), "20", br(b), "30", "0", "11", br(c), "21", br(d), "31", "0"), krug = (n, [x, y], d) => e.push("0", "CIRCLE", "8", n, "10", br(x), "20", br(y), "30", "0", "40", br(d / 2));
    const okvir = (n, m, a, b, c, d) => { const t = [[a, b], [c, b], [c, d], [a, d]].map(m); t.forEach((p, i) => li(n, p, t[(i + 1) % 4])); }, tekst = ([x, y], v, t) => e.push("0", "TEXT", "8", "TEKST", "10", br(x), "20", br(y), "30", "0", "40", br(v), "1", ascii(t));
    return { sl, okvir, tekst,
        // g = pogled koji je gore, drugi = pogled sa druge strane (slepe rupe u svom sloju), m = [x, y] ploče → [X, Y] crteža
        pogled(g, m, drugi = null) {
            okvir("KONTURA", m, 0, 0, g.W, g.H); const t = g.traka || {}; if (Object.keys(t).length) okvir(sl("KONTURA_BEZ_TRAKE", 8), m, t.levo || 0, t.dole || 0, g.W - (t.desno || 0), g.H - (t.gore || 0));
            for (const o of g.rupe) { krug(sl(nz("LICE", o.d, o.dub), 1), m([o.x, o.y]), o.d); if (o.upust) krug(sl(`UPUST_D${o.upust}`, 6), m([o.x, o.y]), o.upust); if (o.upustPozadi) krug(sl(`DRUGA_STRANA_UPUST_D${o.upustPozadi}`, 4), m([o.x, o.y]), o.upustPozadi); }
            for (const o of drugi ? drugi.rupe : []) if (o.dub != null) krug(sl(nz("DRUGA_STRANA", o.d, o.dub), 4), m([g.W - o.x, o.y]), o.d);
            for (const o of g.kant) { const n = sl(nz("KANT", o.d, o.dub), 5), [a, b] = o.strana === "levo" ? [[0, o.duz], [o.dub, o.duz]] : o.strana === "desno" ? [[g.W, o.duz], [g.W - o.dub, o.duz]] : o.strana === "dole" ? [[o.duz, 0], [o.duz, o.dub]] : [[o.duz, g.H], [o.duz, g.H - o.dub]]; li(n, m(a), m(b)); } },
        kraj() { const o = ["0", "SECTION", "2", "HEADER", "9", "$ACADVER", "1", "AC1009", "9", "$INSUNITS", "70", "4", "0", "ENDSEC", "0", "SECTION", "2", "TABLES", "0", "TABLE", "2", "LAYER", "70", String(slojevi.size)];
            for (const [n, b] of slojevi) o.push("0", "LAYER", "2", n, "70", "0", "62", String(b), "6", "CONTINUOUS");
            return [...o, "0", "ENDTAB", "0", "ENDSEC", "0", "SECTION", "2", "ENTITIES", ...e, "0", "ENDSEC", "0", "EOF"].join("\r\n") + "\r\n"; } };
}
const imeF = t => ascii(t).replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 44);
// po komadu: svaka različita ploča svoj fajl, a ploča koja se buši sa obe strane ima dva (drugi je pogled sa druge strane)
export const dxfKomadi = lista => lista.flatMap(q => q.pogledi.map((g, i) => { const d = dxf(); d.pogled(g, p => p); d.tekst([0, -40], 18, `${naslovPloce(q)} - ${g.lice}, dole ${g.iv.dole.toLowerCase()}`);
    return { ime: `${q.oznaka}_${imeF(q.naziv + " " + q.strana)}_${Math.round(q.W)}x${Math.round(q.H)}_${q.kom}kom${q.pogledi.length > 1 ? `_strana-${i ? "B" : "A"}` : ""}.dxf`, tekst: d.kraj() }; }));
// cele table: ploče na mestima iz rasporeda krojenja, sa svojim rupama; strana sa više slepih rupa je gore. table = [{ materijal, tabla cm, raspored: [[{x, y, a, b, naziv} cm]], ime }]
export function dxfTable(lista, table) {
    const ceka = lista.flatMap(q => Array.from({ length: q.kom }, () => ({ q }))), slepih = g => g.rupe.filter(o => o.dub != null).length, fajlovi = [], isto = (a, b) => Math.abs(a - b) < 0.6;
    for (const t of table) t.raspored.forEach((delovi, i) => { const d = dxf(), L = t.tabla[0] * 10, S = t.tabla[1] * 10; d.okvir(d.sl("TABLA", 9), p => p, 0, 0, L, S); d.tekst([0, -60], 30, `${t.ime} - tabla ${i + 1} od ${t.raspored.length} - ${Math.round(L)} x ${Math.round(S)} mm`);
        for (const k of delovi) { const x = k.x * 10, y = k.y * 10, a = k.a * 10, b = k.b * 10, ide = ({ q }) => q.dezen === t.dezenIme && (isto(q.W, a) && isto(q.H, b) || isto(q.W, b) && isto(q.H, a)), istoIme = ({ q }) => String(k.naziv || "").includes(q.naziv);
            let n = ceka.findIndex(o => ide(o) && istoIme(o)); if (n < 0) n = ceka.findIndex(ide); if (n < 0) { d.okvir("KONTURA", ([u, v]) => [x + u, y + v], 0, 0, a, b); d.tekst([x + 12, y + 12], 14, k.naziv || ""); continue; }
            const [{ q }] = ceka.splice(n, 1), p = [...q.pogledi].sort((u, v) => slepih(v) - slepih(u)), g = p[0], pravo = isto(g.W, a) && isto(g.H, b);
            d.pogled(g, pravo ? ([u, v]) => [x + u, y + v] : ([u, v]) => [x + g.H - v, y + u], p[1]); d.tekst([x + 12, y + b / 2], 14, `${q.oznaka} ${q.naziv} - gore ${g.lice}`); }
        fajlovi.push({ ime: `${imeF(t.ime)}_tabla-${i + 1}-od-${t.raspored.length}.dxf`, tekst: d.kraj() }); });
    const van = new Map(); for (const { q } of ceka) van.set(q, (van.get(q) || 0) + 1);
    return { fajlovi, van: [...van].map(([q, n]) => `${q.oznaka} ${q.naziv} ${tx(q.W)} × ${tx(q.H)} mm (${n} kom)`) };
}
// ZIP bez sabijanja, da svaka ploča i tabla ostanu poseban fajl
export function zip(fajlovi) {
    const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), enc = new TextEncoder(), delovi = [], spisak = []; let mesto = 0;
    const zag = (duz, polja) => { const v = new DataView(new ArrayBuffer(duz)); for (const [o, b, x] of polja) b === 4 ? v.setUint32(o, x, true) : v.setUint16(o, x, true); return new Uint8Array(v.buffer); };
    for (const f of fajlovi) { const ime = enc.encode(f.ime), b = enc.encode(f.tekst); let c = 0xFFFFFFFF; for (const x of b) c = T[(c ^ x) & 255] ^ c >>> 8; c = (c ^ 0xFFFFFFFF) >>> 0; const DAT = 0x5D9E;
        const z = zag(30, [[0, 4, 0x04034b50], [4, 2, 20], [12, 2, DAT], [14, 4, c], [18, 4, b.length], [22, 4, b.length], [26, 2, ime.length]]); delovi.push(z, ime, b);
        spisak.push(zag(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [14, 2, DAT], [16, 4, c], [20, 4, b.length], [24, 4, b.length], [28, 2, ime.length], [42, 4, mesto]]), ime); mesto += 30 + ime.length + b.length; }
    const sv = spisak.reduce((a, q) => a + q.length, 0); return new Blob([...delovi, ...spisak, zag(22, [[0, 4, 0x06054b50], [8, 2, fajlovi.length], [10, 2, fajlovi.length], [12, 4, sv], [16, 4, mesto]])], { type: "application/zip" });
}

// ---------- program za Biesse (BiesseWorks i bSolid): .cix, jedna ploča = jedan fajl ----------
// Strane po Biesse uputstvu: 0 gore, 1 leva, 2 prednja, 3 desna, 4 zadnja. Ugao 1 je zadnji levi: X ide udesno, Y ka radniku. Rupe u ivici su na sredini debljine (MD=YES).
// od = od koje ivice mašina meri X na bočnoj strani; razlikuje se po verziji i zato se proverava probnim programom (korisnikova mašina: Rover A 3.30)
export const CIX_OD = { 1: "zadnja", 2: "leva", 3: "prednja", 4: "desna" }, CIX_IVICE = { 1: ["Leva ivica", "zadnja", "prednja"], 2: ["Prednja ivica", "leva", "desna"], 3: ["Desna ivica", "zadnja", "prednja"], 4: ["Zadnja ivica", "leva", "desna"] };
export const BIESSE_POLJE = [3060, 1260];
const br3 = v => String(Math.round(v * 1000) / 1000 + 0);
function cixRupa(n, i, { side, x, y = 0, dp, dia, kroz = false }) {
    const v = [["SIDE", side], ["CRN", '"1"'], ["X", br3(x)], ["Y", br3(y)], ["Z", 0], ["DP", br3(dp)], ["DIA", br3(dia)], ["THR", kroz ? "YES" : "NO"], ["RTY", "rpNO"], ["DX", 32], ["DY", 32], ["R", 50], ["A", 0], ["DA", 45], ["NRP", 0], ["ISO", '""'], ["OPT", "YES"], ["AZ", 0], ["AR", 0], ["AP", "NO"], ["CKA", "azrNO"], ["XRC", 0], ["YRC", 0], ["ARP", 0], ["LRP", 0], ["ER", "YES"], ["MD", side ? "YES" : "NO"], ["COW", "NO"], ["A21", 0], ["TOS", "NO"], ["VTR", 0], ["S21", -1], ["ID", `"P${1001 + i}"`], ["AZS", 0], ["MAC", '""'], ["TNM", '""'], ["TTP", kroz ? 1 : 0], ["TCL", 0], ["RSP", 0], ["IOS", 0], ["WSP", 0], ["SPI", '""'], ["DDS", 3], ["DSP", 1500], ["BFC", "NO"], ["SHP", 0], ["EA21", "NO"], ["CEN", '""'], ["AGG", '""'], ["LAY", `"${n}"`], ["PRS", "NO"], ["ETB", "NO"], ["KDT", "NO"], ["DTAS", "NO"], ["RMD", "rmdAuto"], ["DQT", 0], ["ERDW", "NO"], ["DFW", 0]];
    return ["BEGIN MACRO", `\tNAME=${n}`, ...v.map(([a, b]) => `\tPARAM,NAME=${a},VALUE=${b}`), "END MACRO", ""];
}
function cixProgram(L, S, D, rupe) {
    return ["BEGIN ID CID3", "\tREL= 5.0", "END ID", "", "BEGIN MAINDATA", `\tLPX=${br3(L)}`, `\tLPY=${br3(S)}`, `\tLPZ=${br3(D)}`, '\tORLST="1"', "\tSIMMETRY=1", "\tTLCHK=0", '\tTOOLING=""', '\tCUSTSTR=""', "\tFCN=1.000000", "\tXCUT=0", "\tYCUT=0", "\tJIGTH=0", "\tCKOP=0", "\tUNIQUE=0", '\tMATERIAL="wood"', '\tPUTLST=""', "\tOPPWKRS=0", "\tUNICLAMP=0", "\tCHKCOLL=0", "\tWTPIANI=0", "\tCOLLTOOL=0", "\tCALCEDTH=0", "\tENABLELABEL=0", "\tLOCKWASTE=0", "\tLOADEDGEOPT=0", "\tITLTYPE=0", "\tRUNPAV=0", "\tFLIPEND=0", "END MAINDATA", "",
        ...rupe.flatMap((r, i) => cixRupa(r.side ? "BH" : "BV", i, r))].join("\r\n") + "\r\n";
}
// pogled ploče (X od leve, Y od donje ivice crteža) → rupe na mašini; duža strana ide po X
export function cixPogled(g, deb, od = CIX_OD, saIvicama = true) {
    const okr = g.H > g.W + 0.01, L = okr ? g.H : g.W, S = okr ? g.W : g.H, T = (x, y) => okr ? [g.H - y, x] : [x, y], OKR = { desno: "gore", gore: "levo", levo: "dole", dole: "desno" }, STR = { levo: 1, dole: 2, desno: 3, gore: 4 };
    const rupe = g.rupe.filter(o => saIvicama || o.dub != null).map(o => { const [x, y] = T(o.x, o.y); return { side: 0, x, y: S - y, dp: o.dub == null ? 3 : o.dub, dia: o.d, kroz: o.dub == null }; });   // kod prolazne DP = koliko burgija izađe ispod ploče
    if (saIvicama) for (const o of g.kant) { const [px, py] = o.strana === "levo" ? [0, o.duz] : o.strana === "desno" ? [g.W, o.duz] : o.strana === "dole" ? [o.duz, 0] : [o.duz, g.H], [x, y] = T(px, py), side = STR[okr ? OKR[o.strana] : o.strana];
        rupe.push({ side, x: { leva: x, desna: L - x, prednja: y, zadnja: S - y }[od[side] || CIX_OD[side]], dp: o.dub, dia: o.d }); }
    return { L, S, okr, rupe };
}
export function cixPloce(lista, od = CIX_OD) {
    const f = [], velike = [];
    for (const q of lista) q.pogledi.forEach((g, i) => { const c = cixPogled(g, q.deb, od, !i); if (!c.rupe.length) return; if (c.L > BIESSE_POLJE[0] || c.S > BIESSE_POLJE[1]) velike.push(`${q.oznaka} ${q.naziv} ${tx(c.L)} × ${tx(c.S)} mm`);
        const gore = c.okr ? { nazad: g.iv.desno, levo: g.iv.gore } : { nazad: g.iv.gore, levo: g.iv.levo };
        const strana = q.pogledi.length > 1 ? (i ? "B" : "A") : "", ime = `${q.oznaka}_${imeF(q.naziv + " " + q.strana)}_${Math.round(c.L)}x${Math.round(c.S)}_${q.kom}kom${strana && "_strana-" + strana}.cix`; f.push({ ime, tekst: cixProgram(c.L, c.S, q.deb, c.rupe), rupa: c.rupe.length, red: [ime, String(q.kom), g.lice, `${gore.nazad.toLowerCase()} / ${gore.levo.toLowerCase()}`] }); });
    return { fajlovi: f, velike };
}
export const cixSpisak = (f, velike) => "\ufeff" + ["PLOCE I PROGRAMI (Biesse, .cix)", "Strana koja pise ide gore, a uz zadnji i levi granicnik idu ivice koje pisu.", "Upustanje za glavu vijka nije u programu.", "", ...f.map(q => `${q.red[0]} | ${q.red[1]} kom | gore: ${q.red[2]} | zadnja / leva ivica: ${q.red[3]}`), "", ...velike.map(t => `Prevelika za masinu 3060 x 1260: ${t}`)].join("\r\n");
// proba 600 × 400 × 18: Ø15 obeležava zadnji levi ugao, u svaku ivicu po jedna Ø8 na X = 100
export const cixProba = () => cixProgram(600, 400, 18, [{ side: 0, x: 50, y: 50, dp: 10, dia: 15 }, ...[1, 2, 3, 4].map(side => ({ side, x: 100, dp: 20, dia: 8 }))]);
