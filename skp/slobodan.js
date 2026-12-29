// ⬜ Element po meri (24.12.): upišu se širina, visina i dubina, broj polica, vrata i fioka, a ploče i frontovi nastaju po postojećim pravilima. Isto za sve vrste projekata.
// p.slobodni = [{ id, sirina, visina, dubina, police, vrata, fioke, visi, zid, x, zOd, cokla }] (cm). Visina i dubina su ukupne (sa coklom / leđima i frontom). Koordinate: x duž zida, y od zida, z od poda.
import { KANTOVI, kantStrane, merePloce } from "./model3d.js";
import { kutijaFioke, visinaStraniceFioke, visineFrontovaFioka, KONSTR } from "./obracun.js";
import { G } from "./garderober.js";
import { HOD_PUSH } from "./hvat.js";
import { jeSank, nazivSanka, sankElementi } from "./sank.js";
import { mestaRasponki, RASPONKA_LEDJA, trakeLesonita } from "./usek.js";
const r2 = v => Math.round(v * 100) / 100, svi4 = k => ({ d1: k, d2: k, s1: k, s2: k });
export const SLOBODAN_PODRAZ = { police: 1, vrata: 0, fioke: 0, visi: false, zOd: 145 };
const FUGA = 0.3, COKLA = 10, NAJ = 279, KLIZACI_CM = [50, 45, 40, 35, 30, 25];
// bez cokle element stoji na dekorativnim nogicama 50 / 80 / 100 mm ili po upisanoj meri (korisnik 28.12.); bez upisa 100 mm
export const NOGICE_DEKO = [5, 8, 10];
export const nogiceSlobodnog = s => s.visi || !s.bezCokle ? 0 : Number(s.nogice) > 0 ? Number(s.nogice) : 10;
export const coklaSlobodnog = s => s.visi ? 0 : s.bezCokle ? nogiceSlobodnog(s) : s.cokla != null && s.cokla !== "" ? Number(s.cokla) : COKLA;   // visina cokle (27.12.), bez upisa 100 mm; ukupna visina ostaje, menja se korpus
export const klizacZa = dub => KLIZACI_CM.find(m => m <= dub - 1) || 0;   // najduži klizač, iza ostaje bar 10 mm
// kutija jedne fioke (4 stranice i dno) iza fronta: xa–xb svetli otvor korpusa, yP prednja ivica kutije, z donja ivica stranica; put(naziv, mat, box, strane kanta, oznaka)
export function kutijaUOtvoru(put, br, xa, xb, yP, z, vis, kl) {
    const D = G.D, sir = xb - xa - 2.6, xc = (xa + xb) / 2, yc = yP - kl / 2, xk = xa + 1.3, kf = kutijaFioke(br, sir, kl, vis), aPZ = kf.delovi[0][1], aB = kf.delovi[1][1], [nDna, aD, bD] = kf.dno, k = ["+z"];
    for (const y of [yP - D, yP - kl]) put(`fioka ${br} – prednja/zadnja`, "korpus", [xc - aPZ / 2, xc + aPZ / 2, y, y + D, z, z + vis], k, br);
    for (const x of [xk, xk + sir - D]) put(`fioka ${br} – bočna`, "korpus", [x, x + D, yc - aB / 2, yc + aB / 2, z, z + vis], k, br);
    const zd = KONSTR.dnoFioke === "utor" ? z + KONSTR.utorOd : z - G.LES;
    put(nDna, "hdf", [xc - aD / 2, xc + aD / 2, yc - bD / 2, yc + bD / 2, zd, zd + G.LES], null, br);
}
// 👟 Cipelar (25.12.): korpus sa policama po meri cipela (svetlo oko 170 mm, dubina 350 mm) ili sa mehanizmom
export const CIPELAR_PODRAZ = { cipelar: true, mask150: true, sirina: 80, visina: 120, dubina: 35, vrata: 2, fioke: 0, visi: false, mehanizam: "" };
export const MEHANIZMI_CIPELARA = [["", "Bez mehanizma", "police"], ["p1", "Preklopni, 1 red", "dubina od 190 mm", 19, 30], ["p2", "Preklopni, 2 reda", "dubina od 260 mm", 26, 36], ["p3", "Preklopni, 3 reda", "dubina od 310 mm", 31, 40], ["izvlacni", "Izvlačni", "dubina od 500 mm", 50], ["rotirajuci", "Rotirajući 360°", "širina od 600, dubina od 400 mm", 40]];
// izvlačni i rotirajući se ne nude (korisnik 28.12.); cipelar na kom su već izabrani ostaje isti
export const ponudaMehanizama = sada => MEHANIZMI_CIPELARA.filter(([v]) => !/^(izvlacni|rotirajuci)$/.test(v) || v === sada);
export const nazivSlobodnog = s => jeSank(s) ? nazivSanka(s) : s.cipelar ? `Cipelar po meri ${Math.round(s.sirina * 10)}×${Math.round(s.visina * 10)}${s.mehanizam ? " – " + (MEHANIZMI_CIPELARA.find(q => q[0] === s.mehanizam) || [, ""])[1].toLowerCase() : ""}` : `${s.visi ? "Viseći element" : "Element"} po meri ${Math.round(s.sirina * 10)}×${Math.round(s.visina * 10)}`;
// 🎭 maske cipelara (28.12.): upisana širina i visina su sve zajedno, korpus se smanji. Vidna strana: ploča 18 mm cele dubine; uz zid: 7 mm zazora i uska ploča spreda (kao garderober).
export const STRANE_MASKE = [["bez", "bez maske"], ["vidna", "vidna strana"], ["zid", "uz zid, 7 mm od zida"]];
export const stranaMaske = (s, k) => s.cipelar && s.maske ? s[k] || "vidna" : "bez", zauzimaMaska = v => v === "vidna" ? G.D : v === "zid" ? r2(G.D + G.zazorZid) : 0;
export const maskeSirina = s => r2(zauzimaMaska(stranaMaske(s, "maskaL")) + zauzimaMaska(stranaMaske(s, "maskaD"))), OD_PLAFONA = 1;
// leva i desna maska se biraju posebno (28.12.); s.maske znači da bar jedna postoji
export const izborMaske = (s, k, v) => { const n = { maskaL: stranaMaske(s, "maskaL"), maskaD: stranaMaske(s, "maskaD"), [k]: v }; return { ...n, maske: n.maskaL !== "bez" || n.maskaD !== "bez", [k + "dub"]: null, mask150: true }; };
// dubina maske: cela = korpus + 3 mm lesonit + 20 mm vrata sa zazorom; plića = 150 mm spreda (ranije 200, stari cipelar ostaje) ili upisana mera. Bez izbora: vidna je cela, uz zid je plića.
export const plicaMaska = s => !s.mask150 && G.bocnaLajsna === 15 ? 20 : G.bocnaLajsna;
export const dubinaMaske = (s, k) => s[k + "dub"] || (stranaMaske(s, k) === "zid" ? "plica" : "cela");
const imaFront = s => (Number(s.vrata) || 0) + (Number(s.fioke) || 0) > 0 || !!s.mehanizam;
export const celaMaska = s => r2(Number(s.dubina) + (imaFront(s) ? 0.2 : 0));
export const DUBINE_MASKE = (s, k) => [...(Number(dubinaMaske(s, k)) ? [[dubinaMaske(s, k), `${Math.round(dubinaMaske(s, k) * 10)} mm`]] : []), ["cela", `cela, ${Math.round(celaMaska(s) * 10)} mm`], ["plica", `plića, ${Math.round(Math.min(plicaMaska(s), celaMaska(s)) * 10)} mm`]];
export const doPlafonaC = s => !!(s.cipelar && s.doPlafona && !s.visi);
// visina cipelara do plafona prati visinu prostora (cm): 10 mm prazno, ispod je položena deko lajsna
export function uskladiPlafon(lista, visina) { for (const s of lista || []) if (doPlafonaC(s) && Number(visina) > 0) s.visina = r2(Number(visina) - OD_PLAFONA); return lista; }
export function slobodanElement(s, rb = 0, opc = {}) {
    const vL = stranaMaske(s, "maskaL"), vD = stranaMaske(s, "maskaD"), mL = zauzimaMaska(vL), mD = zauzimaMaska(vD), lajsna = doPlafonaC(s) ? G.D : 0; if (!mL && !mD && !lajsna) return korpusSlobodnog(s, rb, opc);
    const W = Number(s.sirina), z0 = s.visi ? Number(s.zOd) || 0 : 0, H = Number(s.visina), Dub = celaMaska(s), el = korpusSlobodnog({ ...s, sirina: r2(W - mL - mD), visina: r2(H - lajsna) }, rb, opc), ne = m => { el.slobodan.poruke.push(m); el.slobodan.greska = true; };
    el.naziv = nazivSlobodnog(s) + (rb ? ` (${rb})` : ""); el.sirina = W; if (el.slobodan.greska) return el; if (H > NAJ) { ne("Cipelar je viši od table (2800 mm), pa maska ne može iz jednog dela. Izaberite visinu po meri."); return el; }
    for (const d of el.delovi) { d.box = d.box.map((v, i) => i < 2 ? r2(v + mL) : v); }
    const mat = s.visi && opc.gornji ? "frontGornji" : "front", dod = (naziv, box, kant) => el.delovi.push({ naziv, mat, box: box.map(r2), kant }), duz = { d1: KANTOVI.abs, d2: KANTOVI.abs };
    const maska = (v, x, k) => v !== "bez" && dod(v === "vidna" ? "bočna deko maska" : "bočna deko maska (uz zid)", [x, x + G.D, dubinaMaske(s, k) === "cela" ? 0 : r2(Math.max(0, Dub - (Number(dubinaMaske(s, k)) || plicaMaska(s)))), Dub, z0 + nogiceSlobodnog(s), z0 + H], v === "vidna" ? svi4(KANTOVI.abs) : duz);
    maska(vL, vL === "zid" ? G.zazorZid : 0, "maskaL"); maska(vD, vD === "zid" ? W - G.zazorZid - G.D : W - G.D, "maskaD");
    if (lajsna) dod("gornja deko lajsna", [mL, W - mD, Math.max(0, Dub - G.lajsnaGore), Dub, H - G.D, H], duz);
    return el;
}
export function korpusSlobodnog(s, rb = 0, { gornji = false, hod: pushHod = false } = {}) {
    s = { ...SLOBODAN_PODRAZ, ...(s.cipelar ? { police: null } : {}), ...s }; const meh = s.cipelar && MEHANIZMI_CIPELARA.find(q => q[0] && q[0] === s.mehanizam), preklop = meh && /^p/.test(meh[0]);
    if (meh) s = { ...s, police: 0, fioke: 0, vrata: preklop ? 0 : meh[0] === "izvlacni" ? 1 : s.vrata || 2 };
    else if (s.cipelar && s.police == null) s.police = Math.max(1, Math.round((Number(s.visina) - coklaSlobodnog(s) - 3.6 + 1.8) / 18.8) - 1);
    const D = G.D, L = [], poruke = [], W = Number(s.sirina), nv = Math.min(6, Math.round(Number(s.vrata) || 0)), nf = Math.min(10, Math.round(Number(s.fioke) || 0)), np = Math.min(12, Math.round(Number(s.police) || 0)), ima = nv + nf > 0 || !!preklop;
    const C = coklaSlobodnog(s), z0 = s.visi ? Number(s.zOd) || 0 : C, H = Number(s.visina) - C, hod = pushHod && nf ? r2(HOD_PUSH - (s.cipelar ? G.sarka : 0)) : 0, Dub = r2(Number(s.dubina) - G.LES - (ima ? D : 0) - hod), y0 = G.LES, yF = y0 + Dub, yFr = yF + hod, vrh = z0 + H, sa = KONSTR.korpus === "saStrane" || s.visi, front = s.visi && gornji ? "frontGornji" : "front";
    const put = (naziv, mat, b, strane, fioka) => { const box = b.map(r2); L.push({ naziv, mat, box, kant: Array.isArray(strane) ? kantStrane(box, naziv, strane, KANTOVI.pvc) : { ...(strane || {}) }, ...(fioka ? { fioka: String(fioka) } : {}) }); };
    const el = { naziv: nazivSlobodnog(s) + (rb ? ` (${rb})` : ""), zid: s.zid, x: Number(s.x) || 0, sirina: W, delovi: L, slobodan: { id: s.id, poruke, greska: false } }, ne = m => { poruke.push(m); el.slobodan.greska = true; };   // greska: tako ne može da se napravi
    if (!s.visi && !(C >= 3 && C <= 30)) { ne((s.bezCokle ? "Visina nogica" : "Visina cokle") + " treba da bude od 30 do 300 mm."); return el; }
    if (!(W >= 15 && H >= 15 && Dub >= 10)) { ne("Element je premali: najmanje 150 mm širine, " + Math.round((15 + C) * 10) + " mm visine i oko 120 mm dubine."); return el; }
    if (meh && Number(s.dubina) < meh[3]) ne(`${meh[1]} mehanizam: potrebna je ${meh[2]}.`);
    if (meh && meh[0] === "rotirajuci" && W < 60) ne("Rotirajući mehanizam: širina najmanje 600 mm.");
    if (H > NAJ || W > NAJ) ne("Element je veći od table (2800 mm). Podeli ga na dva elementa.");
    // korpus
    const pa = sa ? D : 0, pb = sa ? W - D : W, kv = sa ? ["+y"] : ["+y", "-x", "+x"];
    put(s.visi ? "dno" : s.bezCokle ? `podnica, nogice ${Math.round(C * 10)} mm` : "podnica", "korpus", [pa, pb, y0, yF, z0, z0 + D], kv); put(s.visi ? "vrh" : "plafon", "korpus", [pa, pb, y0, yF, vrh - D, vrh], kv);
    for (const x of [0, W - D]) put("bočna", "korpus", [x, x + D, y0, yF, sa ? z0 : z0 + D, sa ? vrh : vrh - D], s.visi ? ["+y", "-z", "+z"] : ["+y"]);
    const lm = KONSTR.lesonitManji; if ((s.ledja || "lesonit") === "lesonit") put("leđa", "hdf", [lm, W - lm, 0, G.LES, z0 + lm, vrh - lm], null);
    if (s.ledja === "trake") { const t = trakeLesonita(H); for (const v of t.dna) put("leđa – traka lesonita", "hdf", [lm, W - lm, 0, G.LES, z0 + v, z0 + v + t.b], null); }
    const yP = y0 + (/^(puna|rasponke)$/.test(s.ledja || "") ? D : 0); if (s.ledja === "puna") put("leđa pune (18 mm)", "korpus", [D, W - D, y0, y0 + D, z0 + D, vrh - D], []);
    if (s.ledja === "rasponke") for (const v of mestaRasponki(H - 2 * D)) put("rasponka na leđima", "korpus", [D, W - D, y0, y0 + D, z0 + D + v, z0 + D + v + RASPONKA_LEDJA], ["+z", "-z"]);
    if (C && !s.bezCokle) put("cokla", "front", [0, W, yFr - G.coklaUvucena - D, yFr - G.coklaUvucena, 0, C], { d1: KANTOVI.abs, d2: KANTOVI.abs });
    // srednje vertikale: tri i više vrata (šarke moraju imati na šta), ili element širi od 1000 mm
    const gr = [0]; if (nv > 2) for (let i = 2; i < nv; i += 2) gr.push(i * W / nv); else if (W > 100) gr.push(W / 2); gr.push(W);
    const kol = gr.slice(0, -1).map((a, i) => ({ a, b: gr[i + 1], xa: i ? a + D / 2 : D, xb: i < gr.length - 2 ? gr[i + 1] - D / 2 : W - D }));
    // fioke su dole; same fioke do 900 mm visine dele ceo element kao fiokar u kuhinji, inače su frontovi 180 mm kao u garderoberu
    const poKol = nf >= kol.length ? kol.map((_, i) => Math.floor(nf / kol.length) + (i < nf % kol.length ? 1 : 0)) : null, stub = poKol || [nf], red = Math.max(...stub), sve = nf > 0 && !nv && H <= 90, kl = klizacZa(Dub - (yP - y0));
    let hs = nf ? sve ? H : red * (G.fiokaFront + FUGA) : 0;
    if (nf && !kl) ne("Za fioke treba najmanje 285 mm dubine.");
    if (nf && !sve && H - hs < 20) ne(`${nf} fioka ne staje: iznad fioka mora ostati bar 200 mm.`);
    if (hod && nv) poruke.push("Fioke su na push, pa je ceo korpus uvučen 25 mm. Na vratima podigni šarke za 5 mm.");
    const moze = nf && kl && (sve || H - hs >= 20); if (!moze) hs = 0;
    const deliFioke = nf && !poKol && kol.length > 1;                          // manje fioka nego delova: fioke preko cele širine
    if (deliFioke) poruke.push("Fioke idu preko cele širine elementa. Za uže fioke izaberi bar " + kol.length + ".");
    if (deliFioke && W > 120) ne("Fioka je šira od 1200 mm.");
    let br = 0; const zi = z0 + (moze && !sve ? hs + D / 2 : D);                   // odavde počinje deo sa policama
    if (moze) {
        if (!sve) put("pregrada iznad fioka", "korpus", [D, W - D, yP, yF, z0 + hs - D / 2, z0 + hs + D / 2], ["+y"]);
        stub.forEach((n, i) => { const c = poKol ? kol[i] : { a: 0, b: W, xa: D, xb: W - D }; let v = sve ? visineFrontovaFioka({ drawerCount: n, visina: H, jednakeFioke: n > 4 }) : Array(n).fill(hs / n - FUGA), zg = z0 + hs;
            if (v[v.length - 1] < 12) v = visineFrontovaFioka({ drawerCount: n, visina: H, jednakeFioke: true }); if (Math.min(...v) < 9) ne("Fioke su preniske: smanji broj fioka ili povećaj visinu.");
            v.forEach((hf, j) => { br++; const dno = zg - FUGA / 2 - hf, zk = j === n - 1 ? z0 + D + 1 + G.LES : dno + 2 - FUGA / 2;
                put("front fioke", front, [c.a + FUGA / 2, c.b - FUGA / 2, yFr, yFr + D, dno, dno + hf], svi4(KANTOVI.abs), br); kutijaUOtvoru(put, br, c.xa, c.xb, yFr, zk, visinaStraniceFioke(hf), kl); zg = dno - FUGA / 2; }); });
    }
    if (kol.length > 1 && !(sve && deliFioke)) { const od = !moze || poKol ? z0 + D : zi, delovi = moze && poKol && !sve ? [[z0 + D, z0 + hs - D / 2], [zi, vrh - D]] : [[od, vrh - D]]; for (const c of kol.slice(1)) for (const [a, b] of delovi) if (b - a > 1) put("srednja vertikala", "korpus", [c.a - D / 2, c.a + D / 2, yP, yF, a, b], ["+y"]); }
    if (!sve) for (const c of kol) { const Hi = vrh - D - zi, sv = (Hi - np * D) / (np + 1); if (np && sv < 8) { if (c === kol[0]) ne(`${np} polica ne staje u visinu elementa.`); continue; } for (let i = 0; i < np; i++) { const z = zi + (i + 1) * sv + i * D; put("polica", "korpus", [c.xa + 0.05, c.xb - 0.05, yP, yF - G.policaUvucena, z, z + D], ["+y"]); } }
    else if (np && nf) poruke.push("Element je do vrha sa fiokama, pa police nemaju mesta.");
    if (preklop) { const n = Math.max(1, Math.floor(H / meh[4])), v = H / n; for (let i = 0; i < n; i++) { if (i) put("pregrada cipelara", "korpus", [D, W - D, yP, yF, z0 + i * v - D / 2, z0 + i * v + D / 2], ["+y"]); put("front preklopa", front, [FUGA / 2, W - FUGA / 2, yF, yF + D, z0 + i * v + FUGA / 2, z0 + (i + 1) * v - FUGA / 2], svi4(KANTOVI.abs)); } }
    if (nv) { const w = W / nv, zv = z0 + hs; if (w > 60.05) poruke.push(`Vrata su široka ${Math.round((w - FUGA) * 10)} mm. Bolje je najviše 600 mm, dodaj još jedna vrata.`); if (w < 15) ne("Vrata su preuska: smanji broj vrata."); for (let i = 0; i < nv; i++) put(meh && meh[0] === "izvlacni" ? "front izvlačnog dela" : "vrata", front, [i * w + FUGA / 2, (i + 1) * w - FUGA / 2, yFr, yFr + D, zv + FUGA / 2, vrh - FUGA / 2], svi4(KANTOVI.abs)); }
    return el;
}
// šank stoji u svom okviru: on se dodaje među zidove modela ({ sank: true }), pa ga 3D i SketchUp postave kao i ostalo
export function napraviSlobodne(lista, zidovi, opc) {
    const pravi = zidovi.filter(z => !z.sank); let brS = 0;
    return (lista || []).flatMap((s, i) => { const zid = pravi.find(z => z.kljuc === s.zid) || pravi[0]; if (!jeSank(s) || !zid) return [slobodanElement({ ...s, zid: (zid || {}).kljuc }, i + 1, opc)];
        const q = sankElementi(s, zid, ++brS, opc); if (!zidovi.some(z => z.kljuc === q.zid.kljuc)) zidovi.push(q.zid); return q.elementi; });
}
// prvo slobodno mesto na zidu za element (zauzeto: iz zauzetoNaZidu); kad nema mesta, ide iza poslednjeg i dobija se staje: false
export function mestoNaZidu(s, zauzeto = [], duzina = 0) {
    const a = s.visi ? Number(s.zOd) || 0 : 0, b = s.visi ? a + Number(s.visina) : Number(s.visina), l = zauzeto.filter(q => q.z0 < b - 0.1 && q.z1 > a + 0.1).sort((p, q) => p.x0 - q.x0); let x = 0;
    if (stranaMaske(s, "maskaD") === "zid" && stranaMaske(s, "maskaL") !== "zid" && duzina >= s.sirina) { const d = r2(duzina - s.sirina); if (!l.some(q => q.x1 > d + 0.05)) return { x: d, staje: true }; }   // uska maska desno: cipelar stoji uz desni zid
    for (const q of l) { if (q.x0 - x >= s.sirina - 0.05) break; x = Math.max(x, q.x1); }
    return { x: r2(x), staje: x + Number(s.sirina) <= duzina + 0.1 };
}
// m² i metri kanta po materijalu (za kuhinju, gde se ploče računaju iz rasporeda)
export function merilaSlobodnih(elementi) {
    const o = {}; for (const e of elementi) for (const d of e.delovi) { const q = [...merePloce(d)].sort((a, b) => b - a), k = d.naziv === "cokla" ? "cokla" : d.mat, r = o[k] = o[k] || { m2: 0, pvc: 0, abs: 0 }; r.m2 += q[0] * q[1] / 10000;
        for (const [s, v] of Object.entries(d.kant || {})) if (v) r[/ABS/i.test(v) ? "abs" : "pvc"] += (s[0] === "d" ? q[0] : q[1]) / 100; }
    return o;
}
// delovi u obliku projekta iz SketchUp-a: okov se broji istim pravilima (okovIzDelova)
export const deloviSlobodnih = elementi => elementi.flatMap(e => e.delovi.map(d => { const q = [...merePloce(d)].sort((a, b) => b - a); if (d.box && /^fioka .*bočna/.test(d.naziv)) { const dub = r2(d.box[3] - d.box[2]), i = q.findIndex(v => Math.abs(v - dub) < 0.02); if (i > 0) q.unshift(...q.splice(i, 1)); }   // dužina bočne fioke je njena dubina, i kad je fioka viša nego dublja (po njoj ide klizač)
    return { naziv: d.naziv, element: e.naziv, kol: 1, duzina: q[0], sirina: q[1], debljina: q[2], materijal: d.mat, kant: {} }; }));
