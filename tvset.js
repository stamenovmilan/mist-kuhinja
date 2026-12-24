// TV set (Jedan korpus → TV set): delovi po modelu korisnika iz SketchUp-a (Mica Seka BG, 21.12.2026.).
// Jedinice: cm. x = širina (od leve ivice), y = od zida ka prostoriji, z = od poda.
// Dezeni: "deko" = hrast (ram, polica, lamele; PVC traka u dezenu), "korpus" = belo (korpusi, klapne, police, maske).
import { KANTOVI, zakosi } from "./model3d.js";
import { podeleVanZona } from "./plan.js";
import { spoji, najblize } from "./merenje.js";

export const TV_VRSTE = [["boks", "Donji boks sa klapnama"], ["polica", "Vertikalna polica (LED)"], ["maska", "Deko maska iza TV-a (LED)"], ["lamele", "Lamele sa utičnicom"]];
// podrazumevane mere (iz modela korisnika)
export const TV_MERE = {
    boks: { sirina: 268.2, visina: 40, dubina: 36.3, odPoda: 20 },
    polica: { sirina: 50, visina: 202, dubina: 36.3, odPoda: 60 },
    maska: { sirina: 180, visina: 110, dubina: 3.6, odPoda: 94.5 },
    lamele: { sirina: 65, visina: 202, dubina: 3.6, odPoda: 60 }
};
const D = 1.8, r2 = v => Math.round(v * 100) / 100;
const K4 = k => ({ d1: k, d2: k, s1: k, s2: k });
const hrast = (naziv, box) => ({ naziv, mat: "deko", box: box.map(r2), kant: K4(KANTOVI.abs) });          // PVC 0,5 u dezenu hrasta
const belo = (naziv, box, kant = K4(KANTOVI.pvc)) => ({ naziv, mat: "korpus", box: box.map(r2), kant });

// o: { sirina, visina, dubina, odPoda, korpusa, police, offset, utičnica, preklop… } – prazno = mera iz modela
export function tvElement(vrsta, o = {}) {
    const m = TV_MERE[vrsta] || TV_MERE.boks, br = (k, pod) => Number(o[k]) > 0 ? Number(o[k]) : pod;
    const W = br("sirina", m.sirina), H = br("visina", m.visina), Dub = br("dubina", m.dubina), Z = o.odPoda === 0 || o.odPoda === "0" ? 0 : br("odPoda", m.odPoda);
    const delovi = [], info = [], smeta = [], zone = (o.zone || []).filter(q => q.x1 < W && q.x2 > 0 && q.y1 < Z + H && q.y2 > Z);   // iz merenja: x od leve ivice elementa, y od poda
    // kosina iz merenja (o.kosine: x od leve ivice elementa): polica i lamele je prate, boks i maska TV-a samo upozoravaju; niža strana najmanje 200 mm
    let kos = null; { const l = (o.kosine || []).filter(q => q.x1 < W && q.x2 > 0), v = x => Math.min(Z + H, ...l.map(q => q.h1 + (q.h2 - q.h1) * (x - q.x1) / (q.x2 - q.x1))) - Z, a = l.length ? v(0) : H, b = l.length ? v(W) : H;
        if (Math.min(a, b) < H - 0.05) { if ((vrsta === "polica" || vrsta === "lamele") && Math.min(a, b) >= 20) kos = { l: Math.floor(a * 10) / 10, d: Math.floor(b * 10) / 10 }; else smeta.push(`ne staje pod kosinu ${l[0].o} – fali ${Math.round((H - Math.min(a, b)) * 10)} mm visine`); } }
    const kosN = kos ? Math.hypot(1, (kos.d - kos.l) / W) : 1;
    if (vrsta === "boks") {
        // ram u hrastu (bočne 18 + gornja ploča 36 = 2 × 18), unutra beli korpusi sa leđima 18, montažna letva pozadi, klapne na dole u ramu
        const Hs = H - 2 * D, n = Math.max(1, Math.round(Number(o.korpusa) || Math.ceil((W - 2 * D) / 140))), kw = (W - 2 * D) / n, kd = Dub - D - 2;   // korpus: od letve do klapne (klapna 18 + 2)
        delovi.push(hrast("bočna rama boksa levo", [0, D, 0, Dub, Z, Z + Hs]), hrast("bočna rama boksa desno", [W - D, W, 0, Dub, Z, Z + Hs]),
            hrast("gornja ploča boksa (donji sloj)", [0, W, 0, Dub, Z + Hs, Z + Hs + D]), hrast("gornja ploča boksa (gornji sloj)", [0, W, 0, Dub, Z + Hs + D, Z + H]),
            belo("montažna letva (na zid)", [D, W - D, 0, D, Z + Hs - 20, Z + Hs], { d1: KANTOVI.pvc, d2: KANTOVI.pvc }));
        // polja klapni (po dva u korpusu): vertikale se pomeraju van crvenih zona, ukupna širina ostaje ista
        const polja = Array.from({ length: 2 * n }, (_, i) => ({ x: D + i * kw / 2, sirina: kw / 2 })), zab = spoji(zone.filter(q => q.st && q.y1 < Z + Hs && q.d1 > D).map(q => [q.x1, q.x2]));
        const sirine = zab.length && 2 * n > 1 && podeleVanZona(polja, () => zab, () => [Math.min(kw / 2, 30), Math.max(kw / 2, 90)]); if (sirine) { let x = D; polja.forEach((p, i) => { p.x = x; p.sirina = sirine[i]; x += sirine[i]; }); }
        for (let i = 0; i < n; i++) {
            const x0 = polja[2 * i].x, sr = polja[2 * i + 1].x, x1 = i === n - 1 ? W - D : polja[2 * i + 2].x, y0 = D, y1 = D + kd;
            delovi.push(belo(`dno korpusa ${i + 1}`, [x0, x1, y0, y1, Z, Z + D], { d1: KANTOVI.pvc, s1: KANTOVI.pvc, s2: KANTOVI.pvc }),
                belo(`vrh korpusa ${i + 1}`, [x0, x1, y0, y1, Z + Hs - D, Z + Hs], { d1: KANTOVI.pvc, s1: KANTOVI.pvc, s2: KANTOVI.pvc }),
                belo(`stranica korpusa ${i + 1} levo`, [x0, x0 + D, y0, y1, Z + D, Z + Hs - D], { d1: KANTOVI.pvc }),
                belo(`stranica korpusa ${i + 1} desno`, [x1 - D, x1, y0, y1, Z + D, Z + Hs - D], { d1: KANTOVI.pvc }),
                belo(`leđa korpusa ${i + 1}`, [x0 + D, x1 - D, y0, y0 + D, Z + D, Z + Hs - D]),
                belo(`pregrada korpusa ${i + 1}`, [sr - D / 2, sr + D / 2, y0 + D, y1, Z + D, Z + Hs - D], { d1: KANTOVI.pvc }),
                belo(`klapna ${2 * i + 1} (otvara se na dole)`, [x0 + 0.2, sr - 0.1, y1, y1 + D, Z + 0.2, Z + Hs - 0.2]),
                belo(`klapna ${2 * i + 2} (otvara se na dole)`, [sr + 0.1, x1 - 0.2, y1, y1 + D, Z + 0.2, Z + Hs - 0.2]));
        }
        info.push(`${n} korpusa × 2 klapne na dole (okov za klapne: ${2 * n} kom)`);
    } else if (vrsta === "polica") {
        // hrast: dve stranice, leđa, gornja ploča 36 mm (2 × 18); bele police; LED u žlebu napred u obe stranice (izbor korisnika 21.12., B)
        const Hs = H - 2 * D, n = Math.max(0, Math.round(o.police === "" || o.police == null ? 4 : Number(o.police))), HsP = kos ? Math.min(kos.l, kos.d) - 2 * D * kosN : Hs, raz = (HsP - n * D) / (n + 1);
        delovi.push(hrast("stranica police levo (žleb za LED napred)", [0, D, 0, Dub, Z, Z + Hs]), hrast("stranica police desno (žleb za LED napred)", [W - D, W, 0, Dub, Z, Z + Hs]),
            hrast("leđa police", [D, W - D, 0, D, Z, Z + Hs]),
            hrast("gornja ploča police (donji sloj)", [0, W, 0, Dub, Z + Hs, Z + Hs + D]), hrast("gornja ploča police (gornji sloj)", [0, W, 0, Dub, Z + Hs + D, Z + H]));
        const pz = zone.filter(q => q.po && q.d1 > D && q.x1 < W - D && q.x2 > D), mesta = [];
        for (let i = 1; i <= n; i++) { let z = Z + i * raz + (i - 1) * D; if (pz.length) { const m = najblize([...pz.map(q => [q.y1, q.y2]), ...mesta.map(v => [v - 8, v + D + 8])], z, D, Z + 8, Z + HsP - 8); if (m == null) smeta.push(`za policu nema slobodnog mesta, smeta ${pz[0].ime} ${pz[0].o}`); else z = m; mesta.push(z); } delovi.push(belo(`polica ${i}`, [D, W - D, D, Dub - 1.2, z, z + D])); }
        info.push(`LED: 2 trake × ${Math.round(Hs * 10)} mm u žlebu napred u stranicama`);
    } else if (vrsta === "maska") {
        // maska u dezenu spreda; iza nje zidna maska manja za offset sa svih strana, šrafi se na zid, LED traka po njenim kantovima (izbor korisnika 21.12.)
        const of = Number(o.offset) >= 0 && o.offset !== "" && o.offset != null ? Number(o.offset) : 5, w2 = W - 2 * of, h2 = H - 2 * of;
        delovi.push(belo("zidna maska (šrafi se na zid, LED po kantovima)", [of, W - of, 0, D, Z + of, Z + H - of]), belo("deko maska iza TV-a", [0, W, D, 2 * D, Z, Z + H]));
        info.push(`LED traka po kantovima zidne maske: ${Math.round(2 * (w2 + h2) * 10)} mm`);
    } else {
        // lamele 50 mm na 100 mm, na beloj podlozi; utičnica (bela maskica 180 × 180) prekida lamele; maska TV-a preko lamela ih prekida
        delovi.push(belo("podloga lamela", [0, W, 0, D, Z, Z + H]));
        const ut = o.uticnica !== false ? { x0: br("utX", 38.7), z0: br("utZ", 38.5) } : null, pr = o.preklop === false ? null : { x1: br("prX", 36.8), z0: br("prZ0", 34.5), z1: br("prZ1", 144.5) };
        if (ut) delovi.push(belo("maskica utičnice", [ut.x0, ut.x0 + 18, D, 2 * D, Z + ut.z0, Z + ut.z0 + 18]));
        let i = 0;
        for (let x = 0; x + 5 <= W + 0.01; x += 10) {
            i++; let delovi1 = [[0, H]];
            const seci = (a, b) => { delovi1 = delovi1.flatMap(([p, q]) => b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([u, v]) => v - u > 0.5)); };
            if (ut && x < ut.x0 + 18 && x + 5 > ut.x0) seci(ut.z0, ut.z0 + 18);
            if (pr && x < pr.x1) seci(pr.z0, pr.z1);
            delovi1.forEach(([p, q], j) => delovi.push(hrast(`lamela ${i}` + (delovi1.length > 1 ? (j ? " gore" : " dole") : ""), [x, x + 5, D, 2 * D, Z + p, Z + q])));
        }
        info.push(`${i} lamela 50 mm na razmaku 100 mm` + (ut ? " · utičnica" : ""));
    }
    if (kos) { const vr = Math.max(kos.l, kos.d) - H; for (const d of delovi) if (vr && d.box[5] > Z + H - 2 * D - 0.01) { d.box[5] += vr; if (/^gornja ploča/.test(d.naziv)) d.box[4] += vr; }   // vrh elementa na višu stranu kosine, pa kosi rez
        const gor = x => Z + kos.l + (kos.d - kos.l) * x / W; for (let i = delovi.length - 1; i >= 0; i--) { const d = delovi[i]; if (/^(lamela|maskica)/.test(d.naziv) && Math.min(gor(d.box[0]), gor(d.box[1])) < d.box[4] + 5) delovi.splice(i, 1); else if (/^lamela .* dole$/.test(d.naziv)) d.box[5] = r2(Math.min(d.box[5], gor(d.box[0]), gor(d.box[1]))); else if (/^maskica/.test(d.naziv) && Math.min(gor(d.box[0]), gor(d.box[1])) < d.box[5]) { smeta.push("maskica utičnice zalazi u kosinu"); delovi.splice(i, 1); } }
        if (kos.l !== kos.d) zakosi(delovi.filter(d => !/^lamela .* dole$/.test(d.naziv)), { kos, sirina: W }, Z); }
    const naziv = { boks: "TV boks", polica: "TV polica", maska: "TV deko maska", lamele: "TV lamele" }[vrsta] + " " + Math.round(W * 10);
    if (zone.length && vrsta !== "lamele" && vrsta !== "maska") for (const q of zone.filter(q => q.st && q.d1 > D)) for (const [x, s] of [[0, "leva"], [W - D, "desna"]]) if (q.x1 < x + D && q.x2 > x) smeta.push(`${s} stranica je u crvenoj zoni – ${q.ime} ${q.o}`);
    return { naziv, sirina: W, visina: H, dubina: Dub, odPoda: Z, kos: kos && kos.l !== kos.d ? kos : null, delovi, info, smeta };
}
