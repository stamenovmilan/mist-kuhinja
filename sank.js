// 🍸 Šank i ostrvo (korisnik 27.12.): 1–4 korpusa jedan do drugog, zadnja strana 18 mm u dezenu fronta (oduzima se od dubine), gornja ploča od iverice 36 mm.
// Šank je stavka u p.slobodni ({ sank: true }), ali stoji u svom okviru: početak, pravac i normala kao kod zida. Zato krojna lista, okov, cena, 3D i SketchUp rade isto kao za ostale elemente.
// { sank, vrsta: "zid" | "ostrvo", spoj: "staje" | "iza", zid, od: "L" | "D", mesto, odZida, pravac: "uz" | "od", gleda: "kuhinja" | "soba", sirina (dužina šanka), visina (do vrha ploče), ploca, dubina, cokla, broj, korpusi: [{ v, fioke, police, sirina }] } (cm)
import { KANTOVI } from "./model3d.js";
import { korpusSlobodnog } from "./slobodan.js";
import { G } from "./garderober.js";
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, mm = v => Math.round(v * 10), svi4 = k => ({ d1: k, d2: k, s1: k, s2: k });
export const SANK_PODRAZ = { sank: true, vrsta: "zid", spoj: "staje", mesto: 200, odZida: 180, pravac: "uz", gleda: "kuhinja", sirina: 180, visina: 95, ploca: 60, dubina: 60, cokla: 10, broj: null, korpusi: [{ v: "fiokar" }] };
export const VRSTE_SANKA = [["zid", "šank od zida"], ["ostrvo", "ostrvo, sa svih strana slobodno"]], SPOJ_SANKA = [["staje", "kuhinja staje kod šanka"], ["iza", "donji red ide i iza šanka"]], DUBINE_SANKA = [[60, "600 mm, do ivice ploče"], [30, "300 mm, a 300 mm slobodno za stolice"]], KORPUSI_SANKA = [["vrata", "vrata i polica"], ["fiokar", "fiokar"], ["police", "otvorene police"]];
export const PLOCA_SANKA = 3.6, SLEPO_SANKA = 5;   // dve ploče od 18 mm; prvi korpus počinje 50 mm posle donjeg reda, da vrata i fioke mogu da se otvore
export const jeSank = s => !!(s && s.sank);
export const nazivSanka = s => `${s.vrsta === "ostrvo" ? "Ostrvo" : "Šank"} ${mm(s.sirina)} × ${mm(s.ploca)}`;
export const stajeKuhinja = s => jeSank(s) && s.vrsta !== "ostrvo" && s.spoj !== "iza";
// red: dubina donjeg reda na tom zidu (cm), 0 kad reda nema
const krajevi = (s, red) => { const o = s.vrsta === "ostrvo", slepo = stajeKuhinja(s) && s.gleda !== "soba" && red > 0 ? r1(red + SLEPO_SANKA) : 0; return { slepo, poc: o ? G.D : slepo || (s.spoj === "iza" ? 0.2 : G.zazorZid), kraj: G.D }; };
export function podelaSanka(s, red = 0) {
    const { poc, kraj } = krajevi(s, red), W = r1(Number(s.sirina) - poc - kraj), auto = Math.min(4, Math.max(1, Math.ceil(W / 60 - 0.02))), n = Number(s.broj) || auto, l = Array.from({ length: n }, (_, i) => ({ v: "vrata", ...((s.korpusi || [])[i] || {}) }));
    const upis = l.reduce((a, k) => a + (Number(k.sirina) || 0), 0), bez = l.filter(k => !k.sirina), jed = bez.length ? Math.floor((W - upis) / bez.length * 10) / 10 : 0; let ost = r1(W - upis - jed * bez.length), x = poc;
    if (!bez.length) ost = r1(W - upis);
    return { auto, W, ostatak: bez.length ? 0 : ost, l: l.map(k => { let w = Number(k.sirina) || jed; if (!k.sirina && k === bez[bez.length - 1]) w = r1(w + ost); const q = { ...k, w, x: r1(x), rucno: !!k.sirina }; x += w; return q; }) };
}
// gde šank stoji: početak, pravac i normala kao kod zida (normala = kuda gledaju vrata), x = 0 je na početku pravca
export function okvirSanka(s, z, { T = 0, red = 0 } = {}) {
    const d = z.pravac, n = z.normala, L = Number(s.sirina), B = Number(s.ploca), W = z.duzina, D = s.od === "D", uz = s.vrsta === "ostrvo" && s.pravac !== "od", o = s.vrsta === "ostrvo";
    const m = Number(s.mesto) || 0, X = uz ? (D ? W - m - L : m) : D ? W - m : m, y0 = o ? Number(s.odZida) || 0 : s.spoj === "iza" ? Math.max(red, T) : T;
    const a = uz ? d : n, k = uz ? [-n[0], -n[1]] : D ? d : [-d[0], -d[1]], soba = s.gleda === "soba", N = soba ? [-k[0], -k[1]] : k, P = [N[1], -N[0]], E = [z.pocetak[0] + d[0] * X + n[0] * y0, z.pocetak[1] + d[1] * X + n[1] * y0];
    let O = soba ? E : [E[0] - k[0] * B, E[1] - k[1] * B]; const obrnut = P[0] * a[0] + P[1] * a[1] < 0; if (obrnut) O = [O[0] + a[0] * L, O[1] + a[1] * L];
    const c = v => r2(v) + 0; return { pocetak: O.map(c), pravac: P.map(c), normala: N.map(c), obrnut, X: r1(X), kraj: r1(uz ? X + L : D ? X + B : X - B) };
}
/** opc: { gornji (dvobojna), sank: { ploca, front } (materijal „dz:šifra“), dub: { A: dubina reda }, T: { A: pločice } } */
export function sankElementi(s, z, rb, opc = {}) {
    s = { ...SANK_PODRAZ, ...s }; const red = ((opc.dub || {})[z.kljuc]) || 0, T = ((opc.T || {})[z.kljuc]) || 0, ok = okvirSanka(s, z, { T, red }), { pocetak, pravac, normala, obrnut } = ok, zid = { kljuc: "sank" + rb, naziv: s.vrsta === "ostrvo" ? "ostrvo" : "šank", uloga: "sank", sank: true, duzina: Number(s.sirina), pocetak, pravac, normala }, osa = { pocetak, pravac, normala };
    const poruke = [], L = Number(s.sirina), H = Number(s.visina), B = Number(s.ploca), K = Number(s.dubina), C = Number(s.cokla) || 10, D = G.D, vis = r2(H - PLOCA_SANKA), ime = (s.vrsta === "ostrvo" ? "Ostrvo" : "Šank") + (rb > 1 ? " " + rb : ""), sl = { id: s.id, poruke, greska: false }, ne = m => { poruke.push(m); sl.greska = true; };
    const mF = (opc.sank || {}).front || "front", mP = (opc.sank || {}).ploca || (opc.gornji ? "frontGornji" : mF), out = [], u = (a, b) => obrnut ? [r2(L - b), r2(L - a)] : [r2(a), r2(b)];
    if (!(L >= 60 && L <= 280)) ne("Dužina šanka: od 600 do 2800 mm (jedna tabla)."); if (!(H >= 85 && H <= 100)) ne("Visina šanka: od 850 do 1000 mm."); if (!(B >= 40 && B <= 120)) ne("Širina ploče: od 400 do 1200 mm."); if (!(K >= 30 && K <= B + 0.01)) ne("Dubina korpusa: od 300 mm, a najviše koliko je široka ploča.");
    const pod = podelaSanka(s, red), { slepo, kraj } = krajevi(s, red);
    if (!sl.greska) { if (pod.l.some(k => k.w < 15)) ne("Korpusi šanka su preuski: smanjite broj korpusa ili povećajte dužinu."); if (Math.abs(pod.ostatak) > 0.05) ne(pod.ostatak > 0 ? `Upisane širine korpusa su za ${mm(pod.ostatak)} mm manje od šanka. Jednu širinu ostavite na „automatski“.` : `Upisane širine korpusa su za ${mm(-pod.ostatak)} mm veće od šanka.`); }
    const zaj = []; if (sl.greska) return { zid, elementi: [{ naziv: ime, zid: zid.kljuc, osa, x: 0, sirina: L, delovi: zaj, slobodan: sl }] };
    pod.l.forEach((k, i) => { const nf = k.v === "fiokar" ? Number(k.fioke) || 4 : 0, nv = k.v === "vrata" ? (k.w > 60.05 ? 2 : 1) : 0;
        if (nf && k.w < 29.95) poruke.push(`Fiokar je širok ${mm(k.w)} mm. Najmanje je 300 mm.`); if (nf && k.w > 60.05) poruke.push(`Fiokar je širok ${mm(k.w)} mm. Najbolje je do 600 mm.`); if (nv && k.w < 29.95) poruke.push(`Vrata šanka su uža od 300 mm.`);
        // leđa korpusa je zadnja strana šanka (18 mm); korpus zato nema lesonit, a front je u ravni ivice ploče. Otvorene police su isto do te ravni
        const e = korpusSlobodnog({ sirina: k.w, visina: vis, dubina: r2(K - D + G.LES), police: nf ? 0 : k.police ?? 1, vrata: nv, fioke: nf, cokla: C, ledja: "bez" }, 0, {});
        if (e.slobodan.greska) sl.greska = true; for (const m of e.slobodan.poruke) if (!poruke.includes(m)) poruke.push(m);
        const [x0] = u(k.x, k.x + k.w), dy = B - K + D - G.LES, delovi = e.delovi.filter(d => d.naziv !== "cokla"); for (const d of delovi) { d.box = d.box.map((v, j) => j === 2 || j === 3 ? r2(v + dy) : v); if (d.mat === "front") d.mat = mF; }
        out.push({ naziv: `${ime} – ${{ vrata: "korpus sa vratima", fiokar: "fiokar", police: "otvorene police" }[k.v]} ${mm(k.w)}`, zid: zid.kljuc, osa, x: x0, sirina: k.w, delovi, slobodan: { id: s.id, poruke: [], greska: e.slobodan.greska, korpus: i } }); });
    const put = (naziv, mat, b, kant) => zaj.push({ naziv, mat, box: b.map(r2), kant: kant || {}, ...(/^(gornja ploča|cokla)/.test(naziv) ? { pravac: "h" } : {}) }), duz = { d1: KANTOVI.abs, d2: KANTOVI.abs }, y1 = B - K, o = s.vrsta === "ostrvo", od = o ? D : s.spoj === "iza" ? 0.2 : G.zazorZid, prvi = pod.l[0], zad = pod.l[pod.l.length - 1], kr = r2(zad.x + zad.w);
    put("zadnja strana šanka", mF, [...u(od, L - kraj), y1, y1 + D, 0, vis], duz);
    if (o) put("bočna deko maska", mF, [...u(0, D), y1, B, 0, vis], svi4(KANTOVI.abs));
    put("bočna deko maska", mF, [...u(L - D, L), y1, B, 0, vis], svi4(KANTOVI.abs));
    if (slepo) put("maska iza donjeg reda", mF, [...u(od, r2(slepo - 0.15)), B - D, B, 0, vis], duz);   // zatvara deo šanka uz donji red
    const yc = B - (pod.l.some(k => k.v !== "police") ? D : 0) - G.coklaUvucena; put("cokla", mF, [...u(prvi.x, kr), yc - D, yc, 0, C], duz);
    for (const [t, a] of [["donji sloj", vis], ["gornji sloj", r2(vis + D)]]) put(`gornja ploča šanka (${t})`, mP, [0, L, 0, B, a, a + D], svi4(KANTOVI.abs));
    out.push({ naziv: `${ime} – ploča, zadnja strana i maske`, zid: zid.kljuc, osa, x: 0, sirina: L, delovi: zaj, slobodan: sl });
    return { zid, elementi: out };
}
// šta ne valja sa mestom šanka: prolaz, kraj zida, zaklonjen donji red
export function porukeMesta(s, zidovi, dub = {}) {
    s = { ...SANK_PODRAZ, ...s }; const z = zidovi.find(q => q.kljuc === s.zid) || zidovi[0], out = []; if (!z) return out; const red = dub[z.kljuc] || 0, uz = s.vrsta === "ostrvo" && s.pravac !== "od", X = Number(s.mesto) || 0, zauzima = uz ? Number(s.sirina) : 0;
    if (X + zauzima > z.duzina + 0.05) out.push(`Šank izlazi preko kraja zida (zid je ${mm(z.duzina)} mm).`);
    const uglovi = ugaoniZid(z, zidovi, s.od), prolaz = (v, sta) => { if (v < 90) out.push(`Prolaz ${sta} je ${mm(Math.max(0, v))} mm. Treba bar 900, a najbolje 1200 mm.`); };
    if (s.vrsta === "ostrvo") { if (uz) prolaz((Number(s.odZida) || 0) - red, "između kuhinje i ostrva"); else if (uglovi) prolaz(X - (dub[uglovi.kljuc] || 0), "između kuhinje i ostrva"); }
    else { if (uglovi) prolaz(X - (dub[uglovi.kljuc] || 0), "između kuhinje i šanka"); if (s.spoj === "iza" && red) out.push(`Donji red iza šanka je zaklonjen u širini od ${mm(s.ploca)} mm: tu vrata i fioke ne mogu da se otvore.`); }
    return out;
}
// zid koji sa ovim pravi ugao na kraju „L“ ili „D“
export function ugaoniZid(z, zidovi, kraj) { const t = kraj === "D" ? [z.pocetak[0] + z.pravac[0] * z.duzina, z.pocetak[1] + z.pravac[1] * z.duzina] : z.pocetak; return zidovi.find(w => w !== z && !w.sank && [0, w.duzina].some(x => Math.hypot(w.pocetak[0] + w.pravac[0] * x - t[0], w.pocetak[1] + w.pravac[1] * x - t[1]) < 1)) || null; }
// za raspored kuhinje: dokle ide red na zidu na kome je šank, i gde se šank vidi u nacrtu spreda
export function sankZaPlan(lista, duzina) {
    return (lista || []).filter(s => jeSank(s) && s.vrsta !== "ostrvo").map(q => { const s = { ...SANK_PODRAZ, ...q }, W = Number(duzina(s.zid)) || 0, m = Number(s.mesto), D = s.od === "D", X = D ? W - m : m; return { zid: s.zid, kraj: D ? "L" : "D", staje: stajeKuhinja(s), x: r1(X), x0: r1(D ? X - s.ploca : X), x1: r1(D ? X : X + Number(s.ploca)), visina: Number(s.visina) }; });
}
// tlocrt: šank u svom okviru, korpusi se crtaju istim crtežom kao u kuhinji
export function crtajSankOdozgo(S, korpusOdozgo, svg, s, zidovi, opc = {}, at = {}) {
    s = { ...SANK_PODRAZ, ...s }; const z = zidovi.find(q => q.kljuc === s.zid) || zidovi[0]; if (!z) return []; const red = (opc.dub || {})[z.kljuc] || 0, o = okvirSanka(s, z, { red, T: (opc.T || {})[z.kljuc] || 0 }), L = Number(s.sirina), B = Number(s.ploca), t = (x, y) => [o.pocetak[0] + o.pravac[0] * x + o.normala[0] * y, o.pocetak[1] + o.pravac[1] * x + o.normala[1] * y], ug = [t(0, 0), t(L, 0), t(L, B), t(0, B)], g = S("g", { class: "sl-el sl-sank", ...at }, svg);
    S("polygon", { points: ug.map(q => q.map(r1).join(",")).join(" ") }, g);
    for (const k of podelaSanka(s, red).l) { const a = o.obrnut ? L - k.x - k.w : k.x; korpusOdozgo(g, t, { a, b: a + k.w, pozadi: B - Number(s.dubina), d1: B, vrsta: k.v === "fiokar" ? "fioke" : "vrata", otvoren: k.v === "police", polica: k.v !== "fiokar", vrata: k.w > 60.05 ? 2 : 1 }); }
    const [cx, cy] = t(L / 2, B - Number(s.dubina) >= 20 ? (B - Number(s.dubina)) / 2 : B / 2), usp = Math.abs(o.pravac[1]) > 0.5; S("text", { x: r1(cx), y: r1(cy + 4), "font-size": 12, "text-anchor": "middle", transform: usp ? `rotate(-90 ${r1(cx)} ${r1(cy)})` : null }, g, `${s.vrsta === "ostrvo" ? "Ostrvo" : "Šank"} ${mm(L)}`);
    return ug;
}

// šank uvek ima ispravno mesto: zid koji postoji; kad zid ima jedan ugao, meri se od ugla; kad ugla ima na oba kraja, red ne može da stane
export function uskladiSank(s, zidovi) {
    const z = zidovi.find(q => q.kljuc === s.zid) || zidovi[zidovi.length - 1], L = !!ugaoniZid(z, zidovi, "L"), D = !!ugaoniZid(z, zidovi, "D"); s.zid = z.kljuc;
    if (L !== D && s.vrsta !== "ostrvo") s.od = D ? "D" : "L"; else if (s.od !== "L" && s.od !== "D") s.od = D && !L ? "D" : "L"; if (L && D && s.vrsta !== "ostrvo") s.spoj = "iza"; return { z, biraKraj: L === D || s.vrsta === "ostrvo", biraSpoj: !(L && D), ugao: L !== D };
}
// svi delovi šanka u jednom okviru (sličica u spisku)
export const deloviSanka = s => sankElementi(s, { kljuc: "A", duzina: 400, pocetak: [0, 0], pravac: [1, 0], normala: [0, 1] }, 1).elementi.flatMap(e => e.delovi.map(d => ({ ...d, box: d.box.map((v, i) => i < 2 ? v + e.x : v) })));
