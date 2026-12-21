// TV set (Jedan korpus → TV set): delovi po modelu korisnika iz SketchUp-a (Mica Seka BG, 21.12.2026.).
// Jedinice: cm. x = širina (od leve ivice), y = od zida ka prostoriji, z = od poda.
// Dezeni: "deko" = hrast (ram, polica, lamele; PVC traka u dezenu), "korpus" = belo (korpusi, klapne, police, maske).
import { KANTOVI } from "./model3d.js";

export const TV_VRSTE = [["boks", "Donji boks sa klapnama"], ["polica", "Vertikalna polica (LED)"], ["maska", "Maska iza TV-a (LED)"], ["lamele", "Lamele sa utičnicom"]];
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
    const delovi = [], info = [];
    if (vrsta === "boks") {
        // ram u hrastu (bočne 18 + gornja ploča 36 = 2 × 18), unutra beli korpusi sa leđima 18, montažna letva pozadi, klapne na dole u ramu
        const Hs = H - 2 * D, n = Math.max(1, Math.round(Number(o.korpusa) || Math.ceil((W - 2 * D) / 140))), kw = (W - 2 * D) / n, kd = Dub - D - 2;   // korpus: od letve do klapne (klapna 18 + 2)
        delovi.push(hrast("bočna rama boksa levo", [0, D, 0, Dub, Z, Z + Hs]), hrast("bočna rama boksa desno", [W - D, W, 0, Dub, Z, Z + Hs]),
            hrast("gornja ploča boksa (donji sloj)", [0, W, 0, Dub, Z + Hs, Z + Hs + D]), hrast("gornja ploča boksa (gornji sloj)", [0, W, 0, Dub, Z + Hs + D, Z + H]),
            belo("montažna letva (na zid)", [D, W - D, 0, D, Z + Hs - 20, Z + Hs], { d1: KANTOVI.pvc, d2: KANTOVI.pvc }));
        for (let i = 0; i < n; i++) {
            const x0 = D + i * kw, x1 = x0 + kw, y0 = D, y1 = D + kd, sr = (x0 + x1) / 2, kw2 = (kw - 0.6) / 2;
            delovi.push(belo(`dno korpusa ${i + 1}`, [x0, x1, y0, y1, Z, Z + D], { d1: KANTOVI.pvc, s1: KANTOVI.pvc, s2: KANTOVI.pvc }),
                belo(`vrh korpusa ${i + 1}`, [x0, x1, y0, y1, Z + Hs - D, Z + Hs], { d1: KANTOVI.pvc, s1: KANTOVI.pvc, s2: KANTOVI.pvc }),
                belo(`stranica korpusa ${i + 1} levo`, [x0, x0 + D, y0, y1, Z + D, Z + Hs - D], { d1: KANTOVI.pvc }),
                belo(`stranica korpusa ${i + 1} desno`, [x1 - D, x1, y0, y1, Z + D, Z + Hs - D], { d1: KANTOVI.pvc }),
                belo(`leđa korpusa ${i + 1}`, [x0 + D, x1 - D, y0, y0 + D, Z + D, Z + Hs - D]),
                belo(`pregrada korpusa ${i + 1}`, [sr - D / 2, sr + D / 2, y0 + D, y1, Z + D, Z + Hs - D], { d1: KANTOVI.pvc }),
                belo(`klapna ${2 * i + 1} (otvara se na dole)`, [x0 + 0.2, x0 + 0.2 + kw2, y1, y1 + D, Z + 0.2, Z + Hs - 0.2]),
                belo(`klapna ${2 * i + 2} (otvara se na dole)`, [x1 - 0.2 - kw2, x1 - 0.2, y1, y1 + D, Z + 0.2, Z + Hs - 0.2]));
        }
        info.push(`${n} korpusa × 2 klapne na dole (okov za klapne: ${2 * n} kom)`);
    } else if (vrsta === "polica") {
        // hrast: dve stranice, leđa, gornja ploča 36 mm (2 × 18); bele police; LED u žlebu napred u obe stranice (izbor korisnika 21.12., B)
        const Hs = H - 2 * D, n = Math.max(0, Math.round(o.police === "" || o.police == null ? 4 : Number(o.police))), raz = (Hs - n * D) / (n + 1);
        delovi.push(hrast("stranica police levo (žleb za LED napred)", [0, D, 0, Dub, Z, Z + Hs]), hrast("stranica police desno (žleb za LED napred)", [W - D, W, 0, Dub, Z, Z + Hs]),
            hrast("leđa police", [D, W - D, 0, D, Z, Z + Hs]),
            hrast("gornja ploča police (donji sloj)", [0, W, 0, Dub, Z + Hs, Z + Hs + D]), hrast("gornja ploča police (gornji sloj)", [0, W, 0, Dub, Z + Hs + D, Z + H]));
        for (let i = 1; i <= n; i++) { const z = Z + i * raz + (i - 1) * D; delovi.push(belo(`polica ${i}`, [D, W - D, D, Dub - 1.2, z, z + D])); }
        info.push(`LED: 2 trake × ${Math.round(Hs * 10)} mm u žlebu napred u stranicama`);
    } else if (vrsta === "maska") {
        // maska u dezenu spreda; iza nje zidna maska manja za offset sa svih strana, šrafi se na zid, LED traka po njenim kantovima (izbor korisnika 21.12.)
        const of = Number(o.offset) >= 0 && o.offset !== "" && o.offset != null ? Number(o.offset) : 5, w2 = W - 2 * of, h2 = H - 2 * of;
        delovi.push(belo("zidna maska (šrafi se na zid, LED po kantovima)", [of, W - of, 0, D, Z + of, Z + H - of]), belo("maska iza TV-a", [0, W, D, 2 * D, Z, Z + H]));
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
    const naziv = { boks: "TV boks", polica: "TV polica", maska: "TV maska", lamele: "TV lamele" }[vrsta] + " " + Math.round(W * 10);
    return { naziv, sirina: W, visina: H, dubina: Dub, delovi, info };
}
