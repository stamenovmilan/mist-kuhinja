// Model kuhinje po pločama (svaka ploča = kvadar sa materijalom i kantom po ivicama) – za SketchUp (OpenCutList) i krojnu listu.
// Jedinice: cm. Koordinate ploče su u okviru zida: x duž zida (od levog kraja), y od zida ka prostoriji, z od poda.
import { dekoPolica, stubAspiratora, imaNisuA, STUB_UNUTRA, ASP_POLICA, ASP_NISA, deloviMaskeBokseva, PROZOR_LAJSNA, FRIZ_KRACE, zazorZida, zubZida, zubPre, zubPosle, STANDARD, BOKS_OD_ZIDA, DEKO_LAJSNA_DEB, DEKO_LAJSNA_SIR, DEKO_LAJSNA_KOMAD, DEKO_MASKA_DUB, maskaDubina, razlozi, NISA_MIKRO, RAZMAK_UGLA, RAZMAK_BOKSA, UGAO_PLOCA_SIR, ugaoPloca, odmakDoMaske, odmakVisokog, oblogaZida, OBLOGA_DEB, OBLOGA_KOMAD, vrhKuhinje, MASKA_BOKSA, pocetakBokseva, krajBokseva, vfMere, korpusDubinaZida, radnaZida, radnaDoZida, linijaFronta, odmakPush, ugloviPlana, komadiRadne, plociceIzaZida, plociceFrizZida, visinaPolica, donjaIvicaPolice } from "./plan.js";
import { napraviOblogu } from "./obloga.js";
import { napraviNiske } from "./nizizid.js";
import { napraviSlobodne } from "./slobodan.js";
import { opisiIzrez, useciElement, useciPlocu, pomeriOblogu, mestaRasponki, trakeLesonita } from "./usek.js";
import { primeniKant } from "./kant.js";
import { deloviUgaoL, iznadNise, delovi, frontovi, visineFrontovaFioka, klizacFioke, nisaRerneE, COKLA, RASPONKA_UGLA, KONSTR } from "./obracun.js";
import { komadModela } from "./komad.js";
import { HVAT, mereGole, kutijaGole, aluBoja, dubinaUseka, sirinaKomada, spustFronta, ispodDna, visinaVrata, razmaciFioka, useciStranice, gornjeLajsne, komadFronta, LAJSNA_TOP, LAJSNA_FIOKE, GERO_TOP, GERO_FIOKE, OPIS_KOSINE, kosinaGera, geroZid } from "./hvat.js";

const D = 1.8, NISA = 59.5, VFZ = 1.3;            // VFZ: razmak vertikalne fioke od korpusa (klizači)
let LES = 0.3, FUGA = 0.3, RASP = 10;                    // menja se u Podešavanjima izrade
export function postaviPravilaModela(p = {}) { const br = (v, d) => (Number.isFinite(Number(v)) && v !== "" && v != null ? Number(v) : d); FUGA = br(p.fuga, 0.3); RASP = br(p.rasponka, 10); LES = br(p.lesonit, 0.3); }
const DONJA_FIOKA = 1;     // cm: donja fioka (i fioka ispod rerne) – dno od lesonita 10 mm iznad podnice
// kantovi (OpenCutList: kant na ivicama dužine 1/2 i širine 1/2)
export const KANTOVI = { pvc: "PVC 0,5 mm (W908)", abs: "ABS 2 mm (u dezenu)", absRadna: "ABS 2 mm (radna ploča)" };
const r2z = v => Math.round(v * 100) / 100;
const svi4 = k => ({ d1: k, d2: k, s1: k, s2: k });
// Kant samo na vidnim ivicama (pravilo korisnika): strane "+y" napred, "-z"/"+z" dole/gore, "-x"/"+x" bočno.
// Ivica → d1/d2 (duž dužine) ili s1/s2 (duž širine) po istom pravilu kao krojna lista i SketchUp dodatak.
export function kantStrane(box, naziv, strane, k) {
    const dim = [box[1] - box[0], box[3] - box[2], box[5] - box[4]].map(v => Math.round(v * 100) / 100);
    const deb = dim.indexOf(Math.min(...dim)), ostale = [0, 1, 2].filter(i => i !== deb);
    const vert = /front|vrata|maska|deko| obloge$/.test(naziv) && deb !== 2;
    const duz = vert ? 2 : (dim[ostale[0]] >= dim[ostale[1]] ? ostale[0] : ostale[1]), sir = ostale.find(i => i !== duz);
    const r = {};
    for (const s of strane) {
        const os = "xyz".indexOf(s[1]), plus = s[0] === "+";
        if (os === sir) r[plus ? "d1" : "d2"] = k;
        else if (os === duz) r[plus ? "s1" : "s2"] = k;
    }
    return r;
}
const vidne = (...strane) => ({ __strane: strane });
// Kosa ploča (kosina): d.kos = [z dole levo, z gore levo, z dole desno, z gore desno]; d.mera = stvarne mere [duž kosine, dubina, debljina] kad ploča leži ukoso (vrh, lajsna); d.koso = napomena za krojenje
export const merePloce = d => d.mera || [d.box[1] - d.box[0], d.box[3] - d.box[2], d.box[5] - d.box[4]];
export const zakosi = (L, e, z0) => {
    const r2 = v => Math.round(v * 100) / 100, m = (e.kos.d - e.kos.l) / e.sirina, n = Math.hypot(1, m), ug = Math.round(Math.atan(Math.abs(m)) * 1800 / Math.PI) / 10, gz = x => z0 + e.kos.l + m * x, mmT = v => Math.round(v * 10), zV = z0 + Math.max(e.kos.l, e.kos.d);
    for (const d of L) { const b = d.box;
        if (/^(dno|polica|podnica|fioka|front fioke|bočna fiokara|plafon fiokara|ploča iznad|maskica)/.test(d.naziv)) continue;
        const duz = () => { const q = merePloce(d), deb = q.indexOf(Math.min(...q)), [i, j] = [0, 1, 2].filter(v => v !== deb); return /front|vrata|maska|deko| obloge$/.test(d.naziv) ? 2 : q[i] >= q[j] ? i : j; }, pre = duz();
        const o = (zV - b[5]) * n;                                       // koliko je gornja ivica ispod vrha korpusa (zazor vrata, leđa ispod plafona…), mereno po kosini
        if (/^(vrh|plafon)$|^gornja ploča police/.test(d.naziv)) { const g = [gz(b[0]) - o, gz(b[1]) - o]; d.kos = [g[0] - D * n, g[0], g[1] - D * n, g[1]].map(r2); d.mera = [(b[1] - b[0]) * n + D * Math.abs(m), b[3] - b[2], D].map(r2); d.koso = `krajevi pod uglom ${ug}°`; }
        else { const g = [gz(b[0]) - o, gz(b[1]) - o].map(v => Math.min(v, b[5]));
            d.kos = [b[4], g[0], b[4], g[1]].map(r2); d.koso = b[1] - b[0] < D + 0.05 ? `gornja ivica pod uglom ${ug}°` : `koso: levo ${mmT(g[0] - b[4])}, desno ${mmT(g[1] - b[4])} mm`; }
        b[4] = Math.min(d.kos[0], d.kos[2]); b[5] = Math.max(d.kos[1], d.kos[3]);
        if (duz() !== pre) { const k = d.kant || {}; d.kant = Object.fromEntries(Object.entries({ d1: k.s1, d2: k.s2, s1: k.d1, s2: k.d2 }).filter(([, v]) => v)); } }   // snižena stranica: dužina je sada druga ivica, traka ostaje na istoj strani
};

// Kantovi po uzoru korisnikovog OpenCutList-a („ABS Drvo dezen“: kant 2 × 22 mm, rolna 75 m, cena po metru):
// ABS 2/22 u dezenu svakog fronta, PVC 0.5/22 u dezenu deko obloga (maske, lajsne, cokla) i korpusa, ABS 2/42 za radnu ploču. Naziv: „<šifra> ABS 2/22“.
// trake dezena – ISKLJUČIVO tri, naziv „<šifra> PVC 0.5/22“, „<šifra> ABS 2/22“, „<šifra> ABS 2/42“; cena po metru iz baze (d.trake), inače iz ⚙ podešavanja
export function trakeDezena(d, cene = {}) {
    if (!d || !d.s || d.m === "H" || /\bHDF\b/i.test(d.n || "") || (d.d && d.d <= 5)) return [];   // HDF 3 mm (leđa) nema traka
    const iz = (v, sir, deb, rez) => { const l = (d.trake || []).filter(t => t.v === v && Math.abs((t.sir || 22) - sir) <= 2);
        return (l.find(t => Math.abs((t.deb ?? deb) - deb) < 0.3) || (deb === 1 ? null : l[0]) || {}).c || rez; };   // ABS 1/22 nema u katalogu: cena iz Podešavanja (ne od 2/22)
    return [["PVC", 0.5, 22, Number(cene.pvc) || 100], ["ABS", 1, 22, Number(cene.abs122) || 220], ["ABS", 2, 22, Number(cene.abs) || 200], ["ABS", 2, 42, Number(cene.abs242) || 400]]   /* redosled (traženo 21.12.): PVC 0.5/22, ABS 1/22, ABS 2/22, ABS 2/42 – trake se biraju po debljini, ne po mestu */
        .map(([vrsta, debljina, sirina, rez]) => ({ ime: `${d.s} ${vrsta} ${debljina}/${sirina}`, vrsta, debljina, sirina, rolna: 50, cena: iz(vrsta, sirina, debljina, rez), sifra: d.s }));
}
// lajsne i profili sistema otvaranja: isto za kuhinju i vidljive fioke garderobera
export function lajsneSistema(lajsnaMat, aluMat) {
    const D = 1.8, US = dubinaUseka();
    // alu gola profil (L ispod radne ploče, U između fioka): lim 2 mm, usek ga pokriva u celini; ne kroji se iz ploče, naplaćuje se u okovu po celoj šipki
    const golaProfil = (vrsta, x0, x1, yF, zv) => { const M = mereGole({ hvat: { alu: true } }), v = M[vrsta], r2 = q => Math.round(q * 100) / 100, t = 0.2, y = yF - M.dub, d = (n, ...b) => ({ naziv: `gola profil ${vrsta}${n}`, mat: aluMat, box: [x0, x1, ...b].map(r2), kant: {}, pravac: "h", bezKroja: true });
        return [d("", y, y + t, zv - v, zv), d(" – donja ivica", y + t, yF, zv - v, zv - v + t), d(" – gornja ivica", y + t, yF, zv - t, zv)]; };
    // gola lajsna (18 × 50 pozadi + 18 × 18 ispred, dole): u krojnu listu ide jedan komad 72 mm koji se raseca; yF = prednja ivica korpusa, zv = gornja ivica
    const golaLajsna = (naziv, x0, x1, yF, zv, oznaka, sirina) => { const r2 = v => Math.round(v * 100) / 100, mm = v => String(Math.round(v * 10)), y = yF - US, k = { d1: KANTOVI.abs, d2: KANTOVI.abs };
        return [{ naziv, mat: lajsnaMat, box: [x0, x1, y, y + D, zv - HVAT.visina, zv].map(r2), kant: { ...k }, pravac: "h", mera: [x1 - x0, D, sirinaKomada()].map(r2), koso: `raseca se po dužini na ${mm(HVAT.visina)} + ${mm(HVAT.prednja)} mm (testera ${mm(HVAT.testera)} mm)` },
            { naziv: naziv + " – prednja 18 × 18", mat: lajsnaMat, box: [x0, x1, y + D, yF, zv - HVAT.visina, zv - HVAT.visina + HVAT.prednja].map(r2), kant: { d1: KANTOVI.abs }, pravac: "h", bezKroja: true }]; };
    // gerovana vrata: jedna lajsna 18 × 50 u ravni prednje ivice korpusa; traka na donjoj ivici, između fioka i na gornjoj
    const geroLajsna = (naziv, x0, x1, yF, zv, fioke) => [{ naziv, mat: lajsnaMat, box: [x0, x1, yF - D, yF, zv - HVAT.visina, zv].map(v => Math.round(v * 100) / 100), kant: { ...(fioke ? { d1: KANTOVI.abs } : {}), d2: KANTOVI.abs }, pravac: "h" }];
    const geruj = (d, gde) => { d.kosina = gde; d.kosinaMera = kosinaGera(); d.koso = OPIS_KOSINE[gde]; };
    return { golaProfil, golaLajsna, geroLajsna, geruj };
}
export function modelKuhinje(plan, mat, ceneKanta = {}) {
    const NOG = STANDARD.nogice, GDNO = NOG + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak;
    const elementi = [], dzEl = {};
    plan.zidovi.forEach(z => [...z.donjiRed, ...z.gornjiRed].forEach(e => { if (e.dezenLica) dzEl[e.dezenLica.s] = e.dezenLica; }));
    if (Object.keys(dzEl).length) mat = { ...mat, dz: { ...(mat.dz || {}), ...dzEl } };
    for (const d of Object.values(mat.sankDz || {})) mat = { ...mat, dz: { ...(mat.dz || {}), [d.s]: d } };   // 🍸 dezen šanka
    if (mat.lajsna) mat = { ...mat, dz: { ...(mat.dz || {}), [mat.lajsna.s]: mat.lajsna } };
    const lajsnaMat = mat.lajsna ? "dz:" + mat.lajsna.s : "front", gero = geroZid(plan.zidovi), golaAlu = aluBoja(plan.zidovi), aluMat = golaAlu === "crna" ? "aluCrna" : "alu";
    const { golaProfil, golaLajsna, geroLajsna, geruj } = lajsneSistema(lajsnaMat, aluMat);
    for (const z of plan.zidovi) {
        // svaki korpus sa svojim frontovima je jedan element (u SketchUp-u posebna grupa); korpusi stuba imaju zajedničku grupu „Stub“
        // pločice od poda: donji red (korpusi, mašina, maske, donje deko maske) stoji uz lice pločica – pomeren od zida za debljinu pločica
        const T = plociceIzaZida(z.kljuc), TF = plociceFrizZida(z.kljuc);   // TF: maske frižidera naležu na pločice
        const DZ = linijaFronta(z.kljuc);                                   // dubina donjeg reda ovog zida (uža strana L/П)
        const pomeri = (lista, t) => t && lista.forEach(d => { d.box[2] = Math.round((d.box[2] + t) * 100) / 100; d.box[3] = Math.round((d.box[3] + t) * 100) / 100; });
        const uzPlocice = e => T > 0 && !e.uStubu && !e.vertFioka && e.tip !== "PLAKAR" && e.tip !== "GORNJI" && !(e.deko && (e.visoki || e.gornjiDeko));
        const ploce = (e, lista) => (uzPlocice(e) && lista.forEach(d => { d.box[2] = Math.round((d.box[2] + T) * 100) / 100; d.box[3] = Math.round((d.box[3] + T) * 100) / 100; }), elementi.push({ naziv: e.naziv || e.vrsta || "Element", zid: z.kljuc, x: e.x || 0, sirina: e.sirina, delovi: lista, kf: e.tip === "GORNJI" && !e.uStubu && mat.gornji && !e.boksDonji ? "frontGornji" : "front", ...(e.hvat && !mat.kantDonjihKorpus ? { kantMat: mat.kantDonjih ? "dz:" + mat.kantDonjih.s : e.dezenLica ? "dz:" + e.dezenLica.s : "front" } : {}), kljuc: e.__kljuc || null, ...(e.frontKomad == null ? {} : { komad: e.frontKomad }), ...(e.boks ? { boks: true } : {}), ...(e.sarke ? { sarke: e.sarke } : {}), ...(e.uStubu ? { grupa: e.stubNaziv || "Stub", deoStuba: e.stubDeo } : {}) }));
        // oznaka korpusa (zid:red:indeks) – po njoj se korpus prepoznaje u SketchUp-u i bira u aplikaciji (d = donji red, g = gornji red)
        const svi = [...z.donjiRed.map((x, i) => [x, `${z.kljuc}:d:${i}`]), ...z.gornjiRed.map((x, i) => [x, `${z.kljuc}:g:${i}`])]
            .flatMap(([x, kl]) => razlozi([x]).map(y => { y.__kljuc = kl; return y; }));
        for (const e of svi) {
            if (e.prazno && !e.maska || e.praznina || e.ugaoLKrak) continue;                 // krak L ugaonog je deo ugaonog
            const L = [], gornji = e.tip === "GORNJI" && !e.uStubu, dekoMat = (gornji && !e.boksDonji) || e.gornjiDeko ? "dekoGornji" : "deko", frontMat = e.staklo ? "staklo" : gornji && mat.gornji && !e.boksDonji ? "frontGornji" : "front";
            // fioka: delovi jedne fioke (kutija + dno + front) nose oznaku fioke → u SketchUp-u jedna grupa „Fioka N“ u grupi korpusa
            const oznakaFioke = naziv => { if (/^fioka ispod rerne/.test(naziv)) return "ispod rerne"; const m = String(naziv).match(/^fioka (\d+)/); return m ? m[1] : null; };
            // dezen i pravac izabrani klikom na element: lice (front, deko maska) u dezenu elementa; pravac korpusa važi za korpus bez fioka
            const dodaj = (naziv, m, x0, x1, y0, y1, z0, z1, kant, fioka) => { const box = [x0, x1, y0, y1, z0, z1].map(v => Math.round(v * 100) / 100);
                const fi = fioka ?? oznakaFioke(naziv), lice = /^(front|frontGornji|deko|dekoGornji)$/.test(m), pr = lice ? e.pravacLica : m === "korpus" && !fi ? e.pravacKorpusa : null;
                L.push({ naziv, mat: lice && e.dezenLica ? "dz:" + e.dezenLica.s : m, box, kant: kant && kant.__strane ? kantStrane(box, naziv, kant.__strane, KANTOVI.pvc) : (kant || {}), ...(fi ? { fioka: String(fi) } : {}), ...(pr ? { pravac: pr } : {}) }); };
            const W = e.sirina, H = e.visina || 0, Dub = e.dubina || (gornji ? STANDARD.gornjiDubina : STANDARD.donjiDubina), kaoGornji = e.tip === "GORNJI";   // gornji korpus stuba: građen kao gornji (dno i vrh između stranica)
            if (e.maska) { dodaj(e.stub ? "deko maska ispred stuba" : "deko maska", "front", 0, W, DZ + LES, DZ + LES + D, NOG, NOG + STANDARD.donjiVisina - (e.hvat ? HVAT.zazor : 0), svi4(KANTOVI.abs)); ploce(e, L); continue; }
            if (e.prozorDno) {                                                  // donja deko maska iznad prozora: vodoravna, između bočnih maski, njihove dubine
                dodaj(e.naziv, dekoMat, 0, W, 0, Dub + LES + 2, e.zOd, e.zOd + D, svi4(KANTOVI.abs)); ploce(e, L); continue;
            }
            if (e.prednjaMaska) { dodaj(e.naziv, dekoMat, 0, W, LES + Dub, LES + Dub + D, e.zOd, e.zOd + e.visina, svi4(KANTOVI.abs)); ploce(e, L); continue; }   // ispred stuba: maska u ravni visećih frontova
            if (e.deko) {                                                       // bočna deko maska: vertikalna ploča u ravni bočne strane
                const z0 = e.gornjiDeko ? e.zOd : NOG - COKLA, h = e.gornjiDeko ? e.visina : e.visina + COKLA;
                dodaj(e.naziv || "bočna deko maska", dekoMat, 0, D, 0, e.gornjiDeko ? Dub + LES + 2 : maskaDubina(e), z0, z0 + h, svi4(KANTOVI.abs));   // plića strana kuhinje: i maska je plića
                if (e.kos) zakosi(L, e, z0);
                if (e.frizMaska) pomeri(L, TF);                                 // maske ugradnog frižidera naležu na pločice
                ploce(e, L); continue;
            }
            if (e.vertFioka) {                                                  // vertikalna fioka: korpus, fioka sa policama i ogradicama, front na fioci, deko maske
                const v = vfMere(e), z0 = e.zOd, vrh = z0 + v.H, kx = e.vfMaskaL ? D : 0, odm = odmakDoMaske(v.D), y0 = LES + odm, yK = y0 + v.D, kn = vidne("+y");   // front u ravni sa visokarom (kao maske)
                const slobL = !e.vfMaskaL, slobD = !e.vfMaskaD, bocne = [...(slobL ? ["-x"] : []), ...(slobD ? ["+x"] : [])];
                dodaj("VF donja ploča", "korpus", kx, kx + v.W, y0, yK, z0, z0 + D, vidne("+y", ...bocne));
                dodaj("VF gornja ploča", "korpus", kx, kx + v.W, y0, yK, vrh - D, vrh, vidne("+y", ...bocne));
                dodaj("VF stranica", "korpus", kx, kx + D, y0, yK, z0 + D, vrh - D, kn);
                dodaj("VF stranica", "korpus", kx + v.W - D, kx + v.W, y0, yK, z0 + D, vrh - D, kn);
                dodaj("VF leđa (HDF)", "hdf", kx + 0.2, kx + v.W - 0.2, odm, odm + LES, z0 + 0.2, vrh - 0.2, {});
                // fioka: 13 mm od unutrašnjosti korpusa u krug, napred u ravni sa korpusom, pozadi 10 mm pre leđa
                const fx0 = kx + D + VFZ, fx1 = fx0 + v.Wf, fz0 = z0 + D + VFZ, fz1 = fz0 + v.Hf, yf = yK, yb = yK - v.Df, sv = svi4(KANTOVI.pvc), FI = "vertikalna";
                const otvorD = e.vfOtvor !== "levo";                            // otvorena strana fioke (ogradice); zatvorena uz visokar
                dodaj("VF fioka – donja ploča", "korpus", fx0, fx1, yb, yf, fz0, fz0 + D, sv, FI);
                dodaj("VF fioka – gornja ploča", "korpus", fx0, fx1, yb, yf, fz1 - D, fz1, sv, FI);
                dodaj("VF fioka – prednja ploča (nosač fronta)", "korpus", fx0, fx1, yf - D, yf, fz0 + D, fz1 - D, vidne(otvorD ? "+x" : "-x"), FI);
                dodaj("VF fioka – zadnja ploča", "korpus", fx0, fx1, yb, yb + D, fz0 + D, fz1 - D, vidne("-x", "+x"), FI);
                const bx = otvorD ? fx0 : fx1 - D;                              // bočna stranica na zatvorenoj strani
                dodaj("VF fioka – bočna stranica", "korpus", bx, bx + D, yb + D, yf - D, fz0 + D, fz1 - D, {}, FI);
                const px0 = otvorD ? fx0 + D : fx0, px1 = otvorD ? fx1 : fx1 - D, ox = otvorD ? fx1 - D : fx0;
                for (const zp of [fz0 + D - D, ...v.police.map(p => z0 + p)]) {   // dno fioke i police: na svakoj ogradica 50 mm na otvorenoj strani
                    if (zp > fz0) dodaj("VF polica", "korpus", px0, px1, yb + D, yf - D, zp, zp + D, vidne(otvorD ? "+x" : "-x"), FI);
                    const zo = zp + D;
                    dodaj("VF ogradica", "korpus", ox, ox + D, yb + D, yf - D, zo, zo + 5, vidne("+z"), FI);
                }
                dodaj("VF front", frontMat, kx + FUGA / 2, kx + v.W - FUGA / 2, yK, yK + D, z0 + FUGA / 2, vrh - FUGA / 2, svi4(KANTOVI.abs), FI);   // front naležući, ide sa fiokom
                const dm = (x) => dodaj("VF deko maska", dekoMat, x, x + D, 0, DEKO_MASKA_DUB, z0, vrh, svi4(KANTOVI.abs));
                if (e.vfMaskaL) dm(0); if (e.vfMaskaD) dm(e.sirina - D);
                ploce(e, L); continue;
            }
            if (e.ugaoL) {                                                     // L ugaoni: korpus na oba zida, dvoja vrata
                const zL = gornji ? (e.zOd ?? GDNO) : NOG;
                for (const d of deloviUgaoL(e)) { const b = d.box; dodaj(d.naziv, d.vrsta === "front" ? frontMat : d.vrsta, b[0], b[1], b[2], b[3], zL + b[4], zL + b[5], d.vrsta === "front" ? svi4(KANTOVI.abs) : vidne(...(d.strane || []))); const q = L[L.length - 1];
                    if (d.izrezi) { q.izrezi = d.izrezi.map(x => ({ ...x })); opisiIzrez(q); } if (d.front) q.front = d.front; }
                ploce(e, L); continue;
            }
            if (e.masina && e.samostojeca) continue;                          // samostojeća mašina: nema delova (samo mesto ispod radne ploče)
            if (e.masina) { dodaj("front mašine za sudove", frontMat, FUGA / 2, W - FUGA / 2, DZ + LES, DZ + LES + D, NOG + FUGA / 2, NOG + (e.jedan && e.visina || STANDARD.donjiVisina) - spustFronta(e, FUGA), svi4(KANTOVI.abs)); if (e.hvat && e.hvat.gero) geruj(L[L.length - 1], "gore"); ploce(e, L); continue; }
            // visoki između deko maski: front u ravni sa maskom; frižider (visokar i korpus iznad samostojećeg) – maske naležu na pločice
            const odmak = e.uStubu ? (e.odmak || 0) + (e.frizDeo ? TF : 0) : e.tip === "PLAKAR" ? odmakVisokog(e, Dub) + (e.vrataPoVisini ? TF : 0) : e.iznadFrizidera && Dub <= 58.5 ? odmakDoMaske(Dub) + TF
                : STANDARD.hodPush && e.tip === "DONJI" && !e.jedan ? odmakPush(e, z.kljuc) : (e.rerna || e.umanjen) && e.tip === "DONJI" && Dub < DZ ? DZ - Dub : e.stub && e.tip === "DONJI" ? Math.max(0, DZ - Dub) : e.odZida || 0;   // plitak korpus ispred stuba: front u ravni; boks: 50 mm od zida; boks iznad aspiratora: prostor za crevo iza   // donji za rernu (510 mm): odmaknut od zida, front u ravni
            const z0 = e.uStubu ? NOG + e.z0 : gornji ? (e.zOd ?? GDNO) : NOG, vrh = z0 + H, y0 = LES + odmak, yF = y0 + Dub, yFr = yF + (e.hod || 0);   // yFr: zadnja strana fronta (push fioke: 7 mm hoda ispred korpusa)
            const { korpus, ledja } = delovi(e), krF = iznadNise(e) || e.frizDeo === "donji" ? FRIZ_KRACE : 0, yP = y0 + (/^(puna|rasponke)$/.test(e.ledjaVrsta || "") ? D : 0) + krF;   // police stoje ispred punih leđa i rasponki
            // gola: useci u stranicama i mesto za lajsnu; prednja rasponka ide iza lajsne
            const vF = e.drawerCount && !e.frontCount && !(e.rerna && e.tip === "DONJI") ? visineFrontovaFioka(e) : [], useci = useciStranice(e, vF, FUGA), usD = mereGole(e).dub, izaL = e.hvat && e.hvat.top ? usD : 0;
            const rz = razmaciFioka(e, vF.length, FUGA), dnoF = i => vrh - rz.slice(0, i + 1).reduce((s, g) => s + g, 0) - vF.slice(0, i + 1).reduce((s, h) => s + h, 0);   // donja ivica i-tog fronta
            const dnoKutije = i => e.hvat && !e.rerna ? dnoF(i) + 2 + kutijaGole(e, i, vF.length, FUGA).digni : vrh - visineFrontovaFioka(e).slice(0, i + 1).reduce((s, h) => s + h + FUGA, 0) + 2;
            for (const [naziv, a, b, n] of korpus) {
                const kn = vidne("+y");                                         // kant samo na vidnim ivicama: napred
                if (/^stranica/.test(naziv)) for (let i = 0; i < n; i++) { const x = i ? W - D : 0, zs = vrh - a; dodaj(naziv, "korpus", x, x + D, y0, y0 + b, zs, zs + a, kaoGornji ? vidne("+y", "-z", "+z") : kn); if (useci.length) L[L.length - 1].useci = useci.map(u => ({ z0: Math.round((vrh - u.do) * 100) / 100, z1: Math.round((vrh - u.od) * 100) / 100, dub: usD, ...(u.fioka ? { fioka: u.fioka } : {}) })); L[L.length - 1].strana = i ? "desna" : "leva"; }
                else if (/^podnica$/.test(naziv)) dodaj(naziv, "korpus", (W - a) / 2, (W + a) / 2, y0, y0 + b, z0, z0 + D, a < W - 0.01 ? kn : vidne("+y", "-x", "+x"));   // cela širina ili između bočnih
                else if (/^vrh$/.test(naziv)) dodaj(naziv, "korpus", D, W - D, y0 + krF, y0 + krF + b, vrh - D, vrh, kn);
                else if (/^dno i vrh/.test(naziv)) { const zD = z0 + (imaNisuA(e) ? ASP_NISA : 0); dodaj("dno", "korpus", D, W - D, y0, y0 + b, zD, zD + D, kn); dodaj("vrh", "korpus", D, W - D, y0, y0 + b, vrh - D, vrh, kn); }
                else if (/^rasponka \(vertikalna/.test(naziv)) { dodaj(naziv, "korpus", D, W - D, yF - izaL - D, yF - izaL, vrh - RASP, vrh, vidne("-z")); dodaj(naziv, "korpus", D, W - D, y0, y0 + D, vrh - RASP, vrh, vidne("-z")); }
                else if (/^rasponka dole pozadi/.test(naziv)) dodaj(naziv, "korpus", D, W - D, y0, y0 + D, z0 + D, z0 + D + RASP, vidne("+z"));
                else if (/^rasponka$/.test(naziv)) { dodaj("rasponka prednja", "korpus", D, W - D, yF - izaL - RASP, yF - izaL, vrh - D, vrh, kn); dodaj("rasponka zadnja", "korpus", D, W - D, y0 + krF, y0 + krF + RASP, vrh - D, vrh, kn); }
                else if (/^leđa pune/.test(naziv)) dodaj(naziv, "korpus", D, W - D, y0, y0 + D, z0 + D, z0 + D + b, {});
                else if (/^rasponka na leđima/.test(naziv)) { const uspr = korpus.some(q => /^rasponka \(vertikalna/.test(q[0])); for (const v of mestaRasponki(H - (kaoGornji || !uspr ? 2 * D : D + RASP), { gore: !uspr })) dodaj(naziv, "korpus", D, W - D, y0, y0 + D, z0 + D + v, z0 + D + v + b, vidne("+z", "-z")); }
                else if (/^deko polica/.test(naziv)) { const p = dekoPolica(e), yP = yF - ASP_POLICA, xs = (W - D) / 2, za = z0 + p.od, zb = za + p.h;   // umetak: ploča iza, spreda vertikala i police
                    if (/vertikalna/.test(naziv)) dodaj(naziv, "korpus", p.x, p.x + p.w, yP - D, yP, za, zb, {});
                    else if (/vertikala/.test(naziv)) dodaj(naziv, "korpus", xs, xs + D, yP, yF, za, zb, kn);
                    else for (const v of p.police) for (const x of [p.x, xs + D]) dodaj(naziv, "korpus", x, x + p.pw, yP, yF, z0 + v, z0 + v + D, kn); }
                else if (/^stub aspiratora/.test(naziv)) { const p = stubAspiratora(e), za = z0 + p.od, zb = za + p.h, x1 = p.x + p.sir;   // stub oko creva: uz leđa, prednja ploča između bočnih
                    if (/bočna/.test(naziv)) for (const x of [p.x, x1 - D]) dodaj(naziv, "korpus", x, x + D, y0, y0 + p.dub, za, zb, kn); else dodaj(naziv, "korpus", p.x + D, x1 - D, y0 + STUB_UNUTRA, y0 + STUB_UNUTRA + D, za, zb, {}); }
                else if (/^polica \(usek/.test(naziv)) { const p = stubAspiratora(e); for (const v of p.police) { dodaj(naziv, "korpus", D + 0.05, W - D - 0.05, yP, yP + b, z0 + v, z0 + v + D, kn); const d = L[L.length - 1]; d.izrezi = [{ x0: p.usek[0], x1: p.usek[1], dub: Math.round((y0 + p.usek[2] - yP) * 100) / 100, oko: "aspirator" }]; opisiIzrez(d); } }
                else if (/^polica/.test(naziv)) for (let i = 0; i < n; i++) { const zz = e.vrataPoVisini && e.nisaFrizV && !i && e.nisaFrizV + 2 * D < H ? z0 + D + e.nisaFrizV : z0 + (e.vrataPoVisini && e.nisaFrizV && i && e.nisaFrizV + 2 * D < H ? donjaIvicaPolice(H, n - 1, i - 1, D, D + e.nisaFrizV) : donjaIvicaPolice(e.kos ? visinaPolica(e) : H, n, i, D, imaNisuA(e) ? ASP_NISA : 0)) + ((e.policePomak || [])[i] || 0);   /* ugradni frižider: pregrada tačno na visini niše */ dodaj(naziv, "korpus", D + 0.05, W - D - 0.05, yP, yP + b, zz, zz + D, kn); }
                else if (/^gornja podnica/.test(naziv)) { const zz = vrh - nisaRerneE(e) - D; dodaj(naziv, "korpus", D, W - D, yP, yP + b, zz, zz + D, kn); }
                else if (/^pregrada niše/.test(naziv) && e.tip === "NISE") { let zc = z0 + D; for (const [ima, vis] of e.lista ? e.lista.map(x => [true, x.visina]) : [[e.rerna, NISA], [e.mikrotalasna, e.nisaMikro || NISA_MIKRO]]) if (ima) { zc += vis; dodaj(naziv, "korpus", D, W - D, y0, y0 + b, zc, zc + D, kn); zc += D; } }
                else if (/^pregrada niše/.test(naziv)) for (let i = 0; i < n; i++) { const zz = vrh - 60 * (i + 1) - D * i; dodaj(naziv, "korpus", D, W - D, yP, yP + b, zz - D, zz, kn); }
                else if (/^rasponka ugla/.test(naziv)) { /* crta se u spoju ugla na drugom zidu (razmak 50 mm) */ }
                else if (/^ploča ugla/.test(naziv)) { /* zamenjena deko maskom gornjeg ugla (na drugom zidu) */ }
                else if (/^fioka/.test(naziv)) {                                // kutije fioka: složene odozgo, prema visinama frontova
                    const i = Math.max(0, (Number((naziv.match(/fioka (\d+)/) || [])[1]) || 1) - 1);
                    const vis = visineFrontovaFioka(e), zf = e.rerna || i === vis.length - 1 ? z0 + D + DONJA_FIOKA + LES : dnoKutije(i);   // donja fioka: dno 10 mm iznad podnice
                    const sir = W - 2 * D - 2.6, xL = D + 1.3, dub = klizacFioke(e) / 10, yP = yFr;   // kutija fioke odmah iza fronta (bez razmaka)
                    const kg = vidne("+z"), xa = (W - a) / 2, yc = yP - dub / 2;   // kutija fioke: gornja ivica; delovi centrirani (sklapanje po Podešavanjima izrade)
                    if (/prednja\/zadnja/.test(naziv)) { dodaj(naziv, "korpus", xa, xa + a, yP - D, yP, zf, zf + b, kg); dodaj(naziv, "korpus", xa, xa + a, yP - dub, yP - dub + D, zf, zf + b, kg); }
                    else if (/bočna/.test(naziv)) { dodaj(naziv, "korpus", xL, xL + D, yc - a / 2, yc + a / 2, zf, zf + b, kg); dodaj(naziv, "korpus", xL + sir - D, xL + sir, yc - a / 2, yc + a / 2, zf, zf + b, kg); }
                } else dodaj(naziv, "korpus", D, D + a, y0, y0 + D, z0 + D, z0 + D + b, {});
            }
            for (const [naziv, a, b, n] of ledja) {
                if (/^leđa – traka/.test(naziv)) { for (const v of trakeLesonita(iznadNise(e) ? e.nisaFrizV + 2 * D : H).dna) dodaj(naziv, "hdf", (W - a) / 2, (W + a) / 2, odmak, odmak + LES, z0 + v, z0 + v + b, {}); }
                else if (krF && /^leđa/.test(naziv)) { const gore = /iznad/.test(naziv), m = KONSTR.lesonitManji; dodaj(naziv, "hdf", (W - a) / 2, (W + a) / 2, gore ? y0 + krF - LES : odmak, gore ? y0 + krF : odmak + LES, gore ? vrh - m - b : z0 + m, gore ? vrh - m : z0 + m + b, {}); }
                else if (/^leđa/.test(naziv)) dodaj(naziv, "hdf", (W - a) / 2, (W + a) / 2, odmak, odmak + LES, z0 + (H - b) / 2, z0 + (H + b) / 2, {});
                else {                                                          // dno fioke (lesonit): ispod kutije svoje fioke, 2 mm manje u krug
                    const i = Math.max(0, (Number((naziv.match(/fioka (\d+)/) || [])[1]) || 1) - 1);
                    const vis = visineFrontovaFioka(e), zf = e.rerna || i === vis.length - 1 ? z0 + D + DONJA_FIOKA + LES : dnoKutije(i);   // donja fioka: dno 10 mm iznad podnice
                    const dub = klizacFioke(e) / 10, yc = yFr - dub / 2, zd = KONSTR.dnoFioke === "utor" ? zf + KONSTR.utorOd : zf - LES;   // odozdo ispod kutije, ili u utoru iznad donje ivice
                    dodaj(naziv, "hdf", (W - a) / 2, (W + a) / 2, yc - b / 2, yc + b / 2, zd, zd + LES, {});
                }
            }
            if (e.otvoren) for (const d of L) {                             // otvorena polica: ceo korpus u dezenu fronta (ABS kant), leđa 18 mm između stranica, police kraće za leđa
                const r2 = v => Math.round(v * 100) / 100;
                if (d.mat === "korpus") { d.mat = frontMat; d.kant = Object.fromEntries(Object.entries(d.kant || {}).map(([s, v]) => [s, v === KANTOVI.pvc ? KANTOVI.abs : v])); if (/^polica/.test(d.naziv)) d.box[2] = r2(d.box[2] + D); }
                else if (/^leđa/.test(d.naziv)) { d.naziv = "leđa (dezen fronta)"; d.mat = frontMat; d.box = [D, W - D, y0, y0 + D, z0 + D, vrh - D].map(r2); d.kant = {}; }
                if (e.tip === "PLAKAR" && /^rasponka prednja/.test(d.naziv)) { d.naziv = "vrh"; d.box[2] = r2(y0); }   // visoka otvorena: pun vrh umesto rasponki (vidi se)
            }
            if (e.otvoren && e.tip === "PLAKAR") L.splice(0, L.length, ...L.filter(d => !/^rasponka zadnja/.test(d.naziv)));
            // frontovi u ravni ispred korpusa
            const f = frontovi(e), yf0 = yFr, yf1 = yFr + D, kf = e.staklo || e.vitrina ? {} : svi4(KANTOVI.abs);   // staklena vrata (alu ram + staklo): bez kanta
            const vrata = f.length && f.every(([, b]) => Math.abs(b - visinaVrata(e, FUGA)) < 0.6), zV = z0 + (e.hvatG ? -HVAT.visecaIspod : FUGA / 2);   // gola: viseća vrata 10 mm ispod korpusa
            if (e.slepoCm && !kaoGornji && f.length >= 2) {                            // slepi ugao: vrata + slepi front + prednja rasponka ugla
                const [sl, vr] = f, xs = e.slepoDesno ? W - sl[0] : 0, xv = e.slepoDesno ? FUGA / 2 : sl[0] + FUGA / 2;
                dodaj("slepi front", frontMat, xs, xs + sl[0], yf0, yf1, z0, z0 + sl[1], kf);
                for (let i = 0; i < vr[2]; i++) dodaj("vrata", frontMat, xv + i * (vr[0] + FUGA), xv + i * (vr[0] + FUGA) + vr[0], yf0, yf1, zV, zV + vr[1], kf);
                /* prednja maska ugla (dezen fronta) se crta u spoju ugla na drugom zidu */
            } else if (e.slepoCm && kaoGornji && f.length >= 2) {                     // gornji slepi: fiksni front (slepi deo + 20 mm) + vrata sa šarkama za slepi ugao
                const [fx, vr] = f, xs = e.slepoDesno ? W - fx[0] : 0, xv = e.slepoDesno ? FUGA / 2 : fx[0] + FUGA / 2;
                dodaj("slepi front (fiksni)", frontMat, xs, xs + fx[0], yf0, yf1, z0 - ispodDna(e), z0 - ispodDna(e) + fx[1], kf);
                for (let i = 0; i < vr[2]; i++) dodaj("vrata", frontMat, xv + i * (vr[0] + FUGA), xv + i * (vr[0] + FUGA) + vr[0], yf0, yf1, zV, zV + vr[1], kf);
            } else if (vrata && !e.vitrina) {                                                       // vrata jedna pored drugih
                let x = FUGA / 2; for (const [a, b, n] of f) for (let i = 0; i < n; i++) { dodaj(e.boks || e.klapna ? "klapna" : e.staklo ? "staklena vrata (alu ram)" : "vrata", frontMat, x, x + a, yf0, yf1, zV, zV + b, kf); x += a + FUGA; }
            } else {                                                                  // fioke / vrata po visini: odozgo nadole
                let zt = e.rerna && e.tip === "DONJI" && f[0] ? z0 + FUGA / 2 + f[0][1] : vrh - spustFronta(e, FUGA), br = 0;   /* fioka ispod rerne: front dole (rerna je gore) */ for (const [a, b, n] of f) for (let i = 0; i < n; i++) { br++; dodaj(e.vitrina ? "staklena vrata (crni alu ram)" : e.drawerCount ? "front fioke" : "vrata", e.vitrina ? "staklo" : frontMat, FUGA / 2, FUGA / 2 + a, yf0, yf1, zt - b, zt, kf, e.drawerCount && !e.frontCount ? (e.rerna ? "ispod rerne" : br) : null);
                    if (e.hvat && e.hvat.rerna) geruj(L[L.length - 1], "dole");
                    zt -= b + (e.hvat && vF.length ? rz[br] ?? FUGA : FUGA); }
            }
            if (e.hvat && e.hvat.gero && !e.hvat.rerna) for (const d of L) if (/^(vrata|front fioke)/.test(d.naziv)) geruj(d, "gore");
            for (const u of useci) if (u.fioka) L.push(...e.hvat.gero ? geroLajsna(GERO_FIOKE, 0, W, yF, vrh - u.od, true) : e.hvat.alu ? golaProfil("U", 0, W, yF, vrh - u.od) : golaLajsna(LAJSNA_FIOKE, 0, W, yF, vrh - u.od));
            if (e.maskaDole) dodaj("deko maska ispod visećeg", dekoMat, 0, W, 0, yFr + D, z0 - D, z0, svi4(KANTOVI.abs));   // iznad vrata sobe se vidi odozdo: cela dubina sa frontom, u dezenu (korisnik 30.12.)
            if (e.kos) zakosi(L, e, z0);
            ploce(e, L);
        }
        // gola: gornja lajsna u celini preko korpusa, do dužine table (sastav na spoju dva korpusa); u uglu do linije korpusa susednog zida
        for (const [a, b] of gornjeLajsne(z)) elementi.push({ naziv: `${golaAlu ? "Gola profil L" : gero ? "Gero deko lajsna gornja" : "Gola deko lajsna gornja"} (${z.naziv})`, zid: z.kljuc, x: a, sirina: b - a, delovi: golaAlu ? golaProfil("L", 0, b - a, LES + DZ + T, NOG + STANDARD.donjiVisina) : gero ? geroLajsna(GERO_TOP, 0, b - a, LES + DZ + T, NOG + STANDARD.donjiVisina) : golaLajsna(LAJSNA_TOP, 0, b - a, LES + DZ + T, NOG + STANDARD.donjiVisina) });
        // radna ploča, cokla i deko lajsna po zidu
        const donji = z.donjiRed.filter(e => (e.tip === "DONJI" && !e.prazno) || e.maska || (e.stub && !e.prekidRadne) || (e.deko && !e.visoki));
        const L = [], dod = (naziv, m, b, kant) => L.push({ naziv, mat: m, box: b.map(v => Math.round(v * 100) / 100), kant });
        if (donji.length || (plan.opcije || {}).samoVisoki) {   // samoVisoki: jedan visoki korpus za SketchUp (cokla i bez donjih)
            const zr = NOG + STANDARD.donjiVisina, delRadne = komadiRadne(z);   // u komadima: prekida je šporet, stub, visoki, frižider i vrata
            const zr0 = plan.zidovi.indexOf(z), zPre = plan.zidovi[zr0 - 1], zPos = plan.zidovi[zr0 + 1];   // radne ploče u uglu se dodiruju (osnovno pravilo): do ivice ploče susednog zida
            const ugl = ugloviPlana(plan.zidovi), uL = zPre && ugl.find(u => u.s === z), uD = zPos && ugl.find(u => u.z === z), r1c = v => Math.round(v * 100) / 100, prviU = z.donjiRed[0], zadU = z.donjiRed[z.donjiRed.length - 1];
            if (delRadne.length && uL && ((z.pocetak || 0) > 0 ? Math.abs(delRadne[0][0] - z.pocetak) < 0.5 : prviU.ugao && Math.abs(delRadne[0][0] - prviU.x) < 0.5)) {
                if (radnaDoZida(plan.opcije, uL) !== z.kljuc) delRadne[0][0] = radnaZida(zPre.kljuc) + plociceIzaZida(zPre.kljuc); else if ((z.pocetak || 0) > 0) delRadne[0][0] = r1c(zazorZida() + (z.uzL || 0)); }
            if (delRadne.length && uD) { const d = delRadne[delRadne.length - 1]; if ((z.krajUgla || 0) > 0 ? Math.abs(d[1] - (z.duzina - z.krajUgla)) < 0.5 : zadU.ugao && Math.abs(d[1] - zadU.x - zadU.sirina) < 0.5) {
                if (radnaDoZida(plan.opcije, uD) !== z.kljuc) d[1] = z.duzina - radnaZida(zPos.kljuc) - plociceIzaZida(zPos.kljuc); else if ((z.krajUgla || 0) > 0) d[1] = r1c(z.duzina - zazorZida() - (z.uzD || 0)); } }
            if (delRadne.length && prviU && prviU.ugao && prviU.odUgla && prviU.slepoDesno === false && Math.abs(delRadne[0][0] - prviU.x) < 0.5) delRadne[0][0] = r1c(delRadne[0][0] - prviU.odUgla);   // ugaoni odmaknut od ugla: radna ploča ide do zida
            if (delRadne.length && zadU && zadU.ugao && zadU.odUgla && zadU.slepoDesno !== false) { const d = delRadne[delRadne.length - 1]; if (Math.abs(d[1] - zadU.x - zadU.sirina) < 0.5) d[1] = r1c(d[1] + zadU.odUgla); }
            for (const [xa, xb] of delRadne) dod("radna ploča", "radna", [xa, xb, T, radnaZida(z.kljuc) + T, zr, zr + STANDARD.radnaDebljina], { d1: KANTOVI.absRadna });   // uz lice pločica (pločice od poda)
            const delCokle = []; let tek = null;
            for (const e of z.donjiRed) {
                if ((e.tip === "DONJI" && !e.prazno && !e.samostojeca) || e.maska) { if (tek && Math.abs(tek[1] - e.x) < 0.5) tek[1] = e.x + e.sirina; else if (e.praznina && !(sl => sl && ((sl.tip === "DONJI" && !sl.prazno && !sl.samostojeca) || sl.maska || sl.deko && !sl.visoki))(z.donjiRed[z.donjiRed.indexOf(e) + 1])) tek = null; else delCokle.push(tek = [e.x, e.x + e.sirina]); }   // usko prazno mesto samo za sebe nema coklu (30.12.)
                else { tek = null; if (e.tip === "PLAKAR" || (e.vertFioka && e.odPoda)) delCokle.push([e.x, e.x + e.sirina, e.vitrina ? e.dubina - DZ - T : odmakDoMaske(e.dubina || STANDARD.visokarDubina) - T - (DZ - korpusDubinaZida(z.kljuc)) + (e.vrataPoVisini ? TF : 0)]); }     // visoki (stub, frižider, ostava): svoja cokla, pomerena sa korpusom
            }
            const yC = DZ - 4 + T, zi = plan.zidovi.indexOf(z), sledeci = plan.zidovi[zi + 1], prethodni = plan.zidovi[zi - 1];
            const yCp = prethodni ? linijaFronta(prethodni.kljuc) - 4 + plociceIzaZida(prethodni.kljuc) : yC, yCs = sledeci ? linijaFronta(sledeci.kljuc) - 4 + plociceIzaZida(sledeci.kljuc) : yC;   // linija cokle susednog zida (uža strana)
            if (delCokle.length && (z.pocetak || 0) > 0 && delCokle[0][0] <= (z.pocetak || 0) + 0.5) delCokle[0][0] = yCp;                  // počinje od ugla: do zadnje strane cokle prethodnog zida
            if (delCokle.length && sledeci && !delCokle[delCokle.length - 1][2] && delCokle[delCokle.length - 1][1] > z.duzina - (yCs + D)) delCokle[delCokle.length - 1][1] = z.duzina - (yCs + D);   // ide do ugla (i kad zid ne ide do kraja, npr. 239,3): staje na liniji cokle sledećeg zida
            if (delCokle.length && (z.krajUgla || 0) > 0 && Math.abs(delCokle[delCokle.length - 1][1] - (z.duzina - z.krajUgla)) < 0.5) delCokle[delCokle.length - 1][1] = z.duzina - yCs;   // slepi je na sledećem zidu: do zadnje strane njegove cokle
            if (delCokle.length && prethodni && !((z.pocetak || 0) > 0) && !delCokle[0][2] && delCokle[0][0] < yCp + D) delCokle[0][0] = yCp + D;   // slepi je na ovom zidu (levi ugao): staje na liniji cokle prethodnog
            for (const [ca, cb, odm = 0] of delCokle) {            // cokla duža od 2700 mm: dužina se deli na jednake komade (kao deko lajsna)
                const n = Math.max(1, Math.ceil((cb - ca) / DEKO_LAJSNA_KOMAD - 1e-9)), k = (cb - ca) / n;
                for (let i = 0; i < n; i++) dod("cokla", "front", [ca + i * k, i === n - 1 ? cb : ca + (i + 1) * k, yC + odm, yC + D + odm, NOG - COKLA, NOG].map(v => Math.round(v * 100) / 100), { d1: KANTOVI.abs, d2: KANTOVI.abs }); }
        }
        for (const e of z.donjiRed.filter(x => x.kolona || x.vitrina || (x.tip === "PLAKAR" && x.vrataPoVisini))) {   // stub i ugradni frižider: položena deko lajsna 100 mm na vrhu, u ravni fronta, između bočnih maski
            const top = NOG + e.visina, yf = LES + odmakVisokog(e, e.dubina || STANDARD.visokarDubina) + (e.dubina || STANDARD.visokarDubina) + D + (e.kolona || e.vitrina ? 0 : TF);   // u ravni sa frontom (ivica maske)
            dod(e.vitrina ? "deko lajsna (vitrina)" : e.kolona ? "deko lajsna (stub)" : "deko lajsna (frižider)", "deko", [e.x, e.x + e.sirina, yf - DEKO_LAJSNA_SIR, yf, top, top + DEKO_LAJSNA_DEB], { d1: KANTOVI.abs, d2: KANTOVI.abs });
        }
        // deko lajsna ukoso preko kosih visećih (ispod kosine); susedni komadi u istoj liniji idu iz jednog dela
        { const kl = [], r2 = v => Math.round(v * 100) / 100; for (const e of z.gornjiRed.filter(e => e.kos && !e.podBoksom && (!e.deko || (e.prozorMaska && !e.bojlerMaska && !z.gornjiRed.some(q => q.iznadProzora && !q.deko && q.x <= e.x + 0.15 && q.x + q.sirina >= e.x + e.sirina - 0.15)))).sort((a, b) => a.x - b.x)) { const d0 = e.zOd ?? GDNO, m = (e.kos.d - e.kos.l) / e.sirina, p = kl[kl.length - 1], y = LES + (e.dubina || STANDARD.gornjiDubina) + D;
                if (p && Math.abs(p.b - e.x) < 0.1 && Math.abs(p.zb - d0 - e.kos.l) < 0.15 && Math.abs(p.m - m) < 0.01 && Math.abs(p.y - y) < 0.05 && (e.x + e.sirina - p.a) * Math.hypot(1, m) <= DEKO_LAJSNA_KOMAD) { p.b = e.x + e.sirina; p.zb = d0 + e.kos.d; } else kl.push({ a: e.x, b: e.x + e.sirina, za: d0 + e.kos.l, zb: d0 + e.kos.d, m, y }); }
            for (const q of kl) { const m = (q.zb - q.za) / (q.b - q.a), n = Math.hypot(1, m), t = DEKO_LAJSNA_DEB * n, kos = [q.za, q.za + t, q.zb, q.zb + t].map(r2);
                dod("deko lajsna (kosa)", "dekoGornji", [q.a, q.b, q.y - DEKO_LAJSNA_SIR, q.y, Math.min(kos[0], kos[2]), Math.max(kos[1], kos[3])], { d1: KANTOVI.abs, d2: KANTOVI.abs });
                Object.assign(L[L.length - 1], { kos, mera: [(q.b - q.a) * n + DEKO_LAJSNA_DEB * Math.abs(m), DEKO_LAJSNA_SIR, DEKO_LAJSNA_DEB].map(r2), koso: `krajevi pod uglom ${Math.round(Math.atan(Math.abs(m)) * 1800 / Math.PI) / 10}°` }); } }
        // deko lajsna: preko gornjih korpusa i preko maski prozora (one idu do lajsne); iznad samostojećeg frižidera posebna lajsna u dezenu maski frižidera
        const frizRam = z.donjiRed.some(x => x.prazno && x.frizRam);
        const g = z.gornjiRed.filter(e => !e.kos && (!e.deko || (e.prozorMaska && !e.bojlerMaska && !z.gornjiRed.some(q => q.iznadProzora && !q.deko && q.x <= e.x + 0.15 && q.x + q.sirina >= e.x + e.sirina - 0.15)) || e.prednjaMaska) && !(frizRam && e.iznadFrizidera) && !e.podBoksom).sort((a, b) => a.x - b.x), seg = [];   // ispod bokseva umesto lajsne ide deko maska
        const zubO = zubZida(z.kljuc), zubP = zubPre(z), zubN = zubPosle(z), dubL = STANDARD.boksevi && !z.bezBokseva ? STANDARD.boksDubina : STANDARD.gornjiDubina, dubE = e => e.bojler || e.podKosinom ? e.dubina : null;   // zid bez bokseva: lajsna u ravni gornjih
        for (const e of g) { const p = seg[seg.length - 1], top = (e.zOd ?? GDNO) + e.visina + (e.iznadProzora && !e.boks && !e.visinaRucna ? PROZOR_LAJSNA : 0); if (p && p[4] === dubE(e) && p[5] === !!e.iznadVrata && e.x - p[1] < 0.5 && !((z.bezBokseva || e.doPlafona || p[6]) && Math.abs(p[2] - top) > 10) && !((e.visinaRucna || e.podKosinom || p[3]) && Math.abs(p[2] - top) > 0.5)) { p[1] = Math.max(p[1], e.x + e.sirina); p[2] = Math.max(p[2], top); } else seg.push([e.x, e.x + e.sirina, top, !!e.visinaRucna, dubE(e), !!e.iznadVrata, !!e.doPlafona]); }   // ručno niži / viši viseći: svoja lajsna
        const rb = LES + STANDARD.boksDubina + D;                               // ugao ispod bokseva susednog zida: lajsna počinje / staje na licu bokseva
        if (z.podBoksomPocetak && seg.length) seg[0][0] = Math.max(seg[0][0], rb + zubP);
        if (z.podBoksomKraj && seg.length) seg[seg.length - 1][1] = Math.min(seg[seg.length - 1][1], z.duzina - rb - zubN);
        if (seg.length && !seg[0][3] && !z.boksDoZida && !z.podBoksomPocetak && (z.pocetakGornji || 0) > 0 && (Math.abs(seg[0][0] - z.pocetakGornji) < 0.5 || (STANDARD.boksevi && Math.abs(seg[0][0] - pocetakBokseva(z)) < 0.5))) seg[0][0] = LES + zubP + (z.ugaoBezBokseva ? STANDARD.gornjiDubina : dubL) + D;   // preko maske ugla, do lajsne susednog zida
        if (seg.length && !seg[seg.length - 1][3] && !z.boksDoZidaK && !z.podBoksomKraj && (z.krajGornji || 0) > 0) { const p = seg[seg.length - 1];   // isto u desnom uglu
            if (Math.abs(p[1] - (z.duzina - z.krajGornji)) < 0.5 || (STANDARD.boksevi && Math.abs(p[1] - krajBokseva(z)) < 0.5)) p[1] = z.duzina - (LES + zubN + (z.ugaoBezBoksevaK ? STANDARD.gornjiDubina : dubL) + D); }
        const bkL = z.gornjiRed.filter(e => e.boks), matLajsne = STANDARD.boksevi && !z.bezBokseva && bkL.length ? (bkL.some(e => e.boksDonji) || !mat.gornji ? "front" : "frontGornji") : "dekoGornji";   // pravilo korisnika: gornja deko lajsna iznad bokseva uvek u dezenu fronta boksa
        // duža od 2700 mm: potrebna dužina se deli na jednake komade (npr. 3200 → 2 × 1600)
        for (const [a, b, top, , dB, iV] of seg.filter(q => q[1] - q[0] > 1)) { const n = Math.max(1, Math.ceil((b - a) / DEKO_LAJSNA_KOMAD - 1e-9)), k = (b - a) / n;
            for (let i = 0; i < n; i++) {
                const yf = (dB ?? dubL + zubO) + LES + D, x = a + i * k;
                dod("deko lajsna", iV ? "deko" : matLajsne, [x, i === n - 1 ? b : x + k, yf - DEKO_LAJSNA_SIR, yf, top, top + DEKO_LAJSNA_DEB].map(v => Math.round(v * 100) / 100), { d1: KANTOVI.abs, d2: KANTOVI.abs });
            } }
        // boksevi: horizontalna deko maska 18 mm između gornjih i bokseva – od prednje ivice fronta bokseva do 50 mm od zida; komadi do 2700 mm
        const bk = z.gornjiRed.filter(e => e.boks).sort((a, b) => a.x - b.x), segB = [];
        for (const e of bk) { const p = segB[segB.length - 1]; if (p && e.x - p[1] < 0.5) p[1] = e.x + e.sirina; else segB.push([e.x, e.x + e.sirina]); }
        { const rU = 0.3 + STANDARD.boksDubina + RAZMAK_BOKSA + 1.8;           // ugao sa boksevima na oba zida (izbor korisnika 21.12.): maska ispod bokseva pokriva rupu u uglu
            if (z.boksUgaoK && segB.length && Math.abs(segB[segB.length - 1][1] - (z.duzina - rU - zubN)) < 0.5) segB[segB.length - 1][1] = z.ugaoMaskaKratka ? z.duzina - LES - zubN - STANDARD.gornjiDubina - 2 * D - PROZOR_LAJSNA : z.duzina - BOKS_OD_ZIDA - (z.zubD || 0);   // do 50 mm od susednog zida
            if (z.boksUgaoP && segB.length && Math.abs(segB[0][0] - rU - zubP) < 0.5) segB[0][0] = rU + zubP - RAZMAK_BOKSA; }   // do lica fronta susednog zida
        for (const [a, b, puna] of deloviMaskeBokseva(segB, bk)) { const n = Math.max(1, Math.ceil((b - a) / DEKO_LAJSNA_KOMAD - 1e-9)), k = (b - a) / n, zB = bk[0].zOd;
            for (let i = 0; i < n; i++) { const box = [a + i * k, i === n - 1 ? b : a + (i + 1) * k, puna ? 0 : 5, LES + STANDARD.boksDubina + zubO + D, zB - MASKA_BOKSA, zB].map(v => Math.round(v * 100) / 100);
                dod("deko maska ispod bokseva", bk.some(e => e.boksDonji) ? "deko" : "dekoGornji", box, kantStrane(box, "deko maska", ["+y", ...(i === 0 ? ["-x"] : []), ...(i === n - 1 ? ["+x"] : [])], KANTOVI.abs)); } }
        // boksevi u uglu: razmak 50 mm do fronta bokseva susednog zida, napred deko maska (dezen gornjih)
        const bkP = bk[bk.length - 1], ugB = [];
        const ravanU = 0.3 + STANDARD.boksDubina + RAZMAK_BOKSA + 1.8;   // boksevi na oba zida (izbor korisnika 21.12.): maska 50 mm u ravni fronta na oba zida, bez slepog ugla
        if (bk.length && (z.boksUgaoP ? Math.abs(bk[0].x - ravanU - zubP) < 0.5 : (z.pocetakGornji || 0) > 0 && !z.ugaoBezBokseva && !z.boksDoZida && Math.abs(bk[0].x - pocetakBokseva(z)) < 0.5)) ugB.push(bk[0].x);
        if (bk.length && (z.boksUgaoK ? Math.abs(bkP.x + bkP.sirina - (z.duzina - ravanU - zubN)) < 0.5 : (z.krajGornji || 0) > 0 && !z.ugaoBezBoksevaK && !z.boksDoZidaK && Math.abs(bkP.x + bkP.sirina - krajBokseva(z)) < 0.5)) ugB.push(-(bkP.x + bkP.sirina + RAZMAK_BOKSA));   // negativno = kraj zida: ta strana se produžava
        for (const xs of ugB) {                                         // maska u uglu: prednja (dezen fronta) + iza nje zadnja (dezen korpusa), 50 mm, kant sa sve 4 strane (izbor korisnika 21.12.)
            const xb = Math.abs(xs), prod = xs < 0 && z.boksUgaoK ? 2 * D : 0, yF = LES + STANDARD.boksDubina + zubO, zB = bk[0].zOd, r2 = v => Math.round(v * 100) / 100;   // jedna strana produžena 36 mm (dve ploče drugog zida) da se maske spoje
            const fM = bk.some(e => e.boksDonji) ? "front" : mat.gornji ? "frontGornji" : "front", x0 = xb - RAZMAK_BOKSA, x1 = xb + prod, nad = segB.some(([a, b]) => a < x1 - 0.05 && b > x0 + 0.05), zz = [nad ? zB : zB - MASKA_BOKSA, zB + STANDARD.boksVisina];   // gde vodoravna maska pokriva ugao, uspravne stoje na njoj (28.12.)
            elementi.push({ naziv: `Deko maska bokseva u uglu (${z.naziv})`, zid: z.kljuc, x: 0, sirina: RAZMAK_BOKSA, delovi: [
                { naziv: "deko maska bokseva u uglu – prednja (dezen fronta)", mat: fM, box: [x0, x1, yF, yF + D, ...zz].map(r2), kant: svi4(KANTOVI.abs) },
                { naziv: "maska bokseva u uglu – zadnja (dezen korpusa)", mat: "korpus", box: [x0, x1, yF - D, yF, ...zz].map(r2), kant: svi4(KANTOVI.abs) }] });
        }
        // samostojeći frižider: samo dve deko maske sa strana do vrha lajsne (bez W908 stranica); između njih korpus iznad frižidera (širina frižidera + 10 mm)
        for (const e of z.donjiRed.filter(x => x.prazno && x.frizRam)) {
            const vrhK = vrhKuhinje(), x0 = e.x, x1 = e.x + e.sirina;
            const kd = svi4(KANTOVI.abs), r2 = v => Math.round(v * 100) / 100;
            // maske naležu na pločice (odmaknute od zida za debljinu pločica)
            elementi.push({ naziv: `Deko maske frižidera ${Math.round(e.sirina * 10)}`, zid: z.kljuc, x: 0, sirina: e.sirina, kljuc: null, delovi: [
                { naziv: "bočna deko maska (frižider)", mat: "deko", box: [x0, x0 + D, TF, TF + DEKO_MASKA_DUB, 0, vrhK + DEKO_LAJSNA_DEB].map(r2), kant: kd },
                { naziv: "bočna deko maska (frižider)", mat: "deko", box: [x1 - D, x1, TF, TF + DEKO_MASKA_DUB, 0, vrhK + DEKO_LAJSNA_DEB].map(r2), kant: kd },
                // deko lajsna iznad frižidera: u dezenu maski frižidera, između maski, u ravni sa prednjom ivicom maski
                { naziv: "deko lajsna (frižider)", mat: "deko", box: [x0 + D, x1 - D, TF + DEKO_MASKA_DUB - DEKO_LAJSNA_SIR, TF + DEKO_MASKA_DUB, vrhK, vrhK + DEKO_LAJSNA_DEB].map(r2), kant: { d1: KANTOVI.abs, d2: KANTOVI.abs } },
                ...z.gornjiRed.filter(g => g.iznadFrizidera && g.maskaIspod && g.x >= x0 - 0.5 && g.x < x1).map(g => { const bm = [x0 + D, x1 - D, TF + FRIZ_KRACE, TF + DEKO_MASKA_DUB, g.zOd - g.maskaIspod, g.zOd].map(r2);   // vodoravna deko maska između frižidera i korpusa iznad
                    return { naziv: "deko maska iznad frižidera", mat: "deko", box: bm, kant: kantStrane(bm, "deko maska", ["+y"], KANTOVI.abs) }; })] });
        }
        // gornji ugao: deko maska 18 mm između gornjeg slepog (susedni zid) i prvog gornjeg ovog zida – dubina korpusa + 20, visina gornjeg + lajsna
        for (const [xb, podB] of [(z.pocetakGornji || 0) > 0 && !z.ugaoGornjiBezP ? [z.pocetakGornji, z.podBoksomPocetak] : null, (z.krajGornji || 0) > 0 && !z.ugaoGornjiBezK ? [z.duzina - z.krajGornji + D, z.podBoksomKraj] : null].filter(Boolean)) {
            if (!z.gornjiRed.some(g => !g.deko)) break;
            if (z.gornjiRed.some(g => g.ugaoLKrak && Math.min(Math.abs(g.x - xb), Math.abs(g.x + g.sirina - xb + D)) < 1)) continue;   // L ugaoni: bez maske
            const gh = STANDARD.gornjiVisina + (z.bezBokseva && !z.viseciNizi && !podB ? MASKA_BOKSA + STANDARD.boksVisina : 0);                // do vrha korpusa – deko lajsna ide preko maske
            elementi.push({ naziv: `Deko maska gornjeg ugla (${z.naziv})`, zid: z.kljuc, x: 0, sirina: D, delovi: [
                { naziv: "deko maska gornjeg ugla", mat: "dekoGornji", box: [xb - D, xb, 0, LES + STANDARD.gornjiDubina + zubO + D, GDNO, GDNO + gh].map(v => Math.round(v * 100) / 100), kant: svi4(KANTOVI.abs) }] });
        }
        // spoj sa slepim uglom (zid koji počinje od ugla): razmak 50 mm, napred maska u dezenu fronta (ABS), iza maska u boji korpusa (PVC)
        for (const xb of [(z.pocetak || 0) > 0 ? z.pocetak : 0, (z.krajUgla || 0) > 0 ? z.duzina - z.krajUgla + RAZMAK_UGLA : 0].filter(x => x > 0)) {
            if (RAZMAK_UGLA < 0.05 || !z.donjiRed.some(e => !e.prazno)) break;   // bez maske u uglu
            if (z.donjiRed.some(e => e.ugaoLKrak && Math.min(Math.abs(e.x - xb), Math.abs(e.x + e.sirina - xb + RAZMAK_UGLA)) < 1)) continue;   // L ugaoni: bez spoja
            const yF = LES + DZ + T, xa = xb - RAZMAK_UGLA, gl = z.donjiRed.some(e => e.hvat), zz = [NOG, NOG + STANDARD.donjiVisina - (gl ? HVAT.zazor : 0)], zzP = [NOG, NOG + STANDARD.donjiVisina - (gl ? mereGole(z.donjiRed.find(e => e.hvat)).L : 0)];
            elementi.push({ naziv: `Spoj ugla – razmak ${RAZMAK_UGLA * 10} mm (${z.naziv})`, zid: z.kljuc, x: 0, sirina: RAZMAK_UGLA, delovi: ugaoPloca() ? Array.from({ length: ugaoPloca() }, (_, i) => ({ naziv: "maska ugla (uspravna, dezen fronta)", mat: "front", box: [xa + i * D, i === ugaoPloca() - 1 ? xb : xa + (i + 1) * D, yF + D - UGAO_PLOCA_SIR, yF + D, ...zz].map(v => Math.round(v * 100) / 100), kant: svi4(KANTOVI.abs) })) : [
                { naziv: "rasponka ugla – prednja (dezen fronta)", mat: "front", box: [xa, xb, yF, yF + D, ...zz].map(v => Math.round(v * 100) / 100), kant: svi4(KANTOVI.abs) },
                { naziv: "rasponka ugla – zadnja (boja korpusa)", mat: "korpus", box: [xa, xb, yF - D, yF, ...zzP].map(v => Math.round(v * 100) / 100), kant: {} }] });
        }
        // obloga zida (nema pločica): iverica 18 mm uz zid, od vrha radne ploče do dna gornjih; komadi do 2800 mm
        if (mat.obloga && plan.opcije && plan.opcije.obloga) {
            const zo = NOG + STANDARD.donjiVisina + STANDARD.radnaDebljina;
            for (const [a, b] of oblogaZida(z, plan.opcije, plan.zidovi)) {
                const n = Math.max(1, Math.ceil((b - a) / OBLOGA_KOMAD - 1e-9)), k = (b - a) / n;
                for (let i = 0; i < n; i++) dod("obloga zida", "obloga", [a + i * k, i === n - 1 ? b : a + (i + 1) * k, 0, OBLOGA_DEB, zo, zo + STANDARD.razmak], { d1: KANTOVI.abs, d2: KANTOVI.abs, s1: KANTOVI.abs, s2: KANTOVI.abs });
            }
        }
        if (L.length) elementi.push({ naziv: `Radna ploča, cokla i deko lajsne – ${z.naziv}`, zid: z.kljuc, x: 0, sirina: z.duzina, delovi: L });
    }
    // zidovi: početak i pravac (pogled odozgo: zadnji zid duž x, levi duž −y, desni duž +y)
    const uloge = plan.uloge || Object.fromEntries(plan.zidovi.map((z, i) => [z.kljuc, plan.zidovi.length === 1 ? "nazad" : plan.zidovi.length === 2 ? ["levo", "nazad"][i] : ["levo", "nazad", "desno"][i]]));
    const duz = k => (plan.zidovi.find(z => z.kljuc === k) || {}).duzina || 0;
    const kZad = Object.keys(uloge).find(k => uloge[k] === "nazad"), Wz = kZad ? duz(kZad) : 300, kLevo = Object.keys(uloge).find(k => uloge[k] === "levo");
    const zidovi = plan.zidovi.map(z => { const u = uloge[z.kljuc] || "nazad";
        return { kljuc: z.kljuc, naziv: z.naziv, uloga: u, duzina: z.duzina, pocetak: u === "levo" ? [0, z.duzina] : u === "desno" ? [Wz, 0] : [0, 0], pravac: u === "levo" ? [0, -1] : u === "desno" ? [0, 1] : [1, 0], normala: u === "levo" ? [1, 0] : u === "desno" ? [-1, 0] : [0, 1] }; });
    const zubovi = (plan.opcije || {}).zubovi || [], porukeUseka = [];         // zubić u zidu: mere idu od dublje strane, na plićoj se pozadi useca (25.12.)
    if (zubovi.length) for (const el of elementi) { const P = zubovi.filter(q => q.zid === el.zid); if (!P.length) continue;
        const T = plociceIzaZida(el.zid), pom = T > 0 && el.delovi.length && el.delovi.every(d => !d.box || d.box[2] >= T - 0.01) && Math.min(...el.delovi.filter(d => d.box).map(d => d.box[4])) < 100 ? T : 0;
        if (el.kljuc) { if (el.delovi.some(d => d.mat === "korpus")) porukeUseka.push(...useciElement(el.delovi, P, el.x, el.sirina, { pomak: pom, naziv: el.naziv })); else el.delovi.filter(d => /maska/.test(d.naziv) && d.box[1] - d.box[0] < D + 0.1).forEach(d => { const b = d.box; d.box = [b[0] + el.x, b[1] + el.x, ...b.slice(2)]; useciPlocu(d, P, pom); d.box = [r2z(d.box[0] - el.x), r2z(d.box[1] - el.x), ...d.box.slice(2)]; }); }
        else { pomeriOblogu(el, P, /^obloga zida$/); for (const d of el.delovi) if (/^radna ploča|^deko maska ispod bokseva|^bočna deko maska|^deko maska/.test(d.naziv)) useciPlocu(d, P, d.mat === "radna" ? T : 0); } }
    if (mat.slobodni) elementi.push(...napraviSlobodne(mat.slobodni, zidovi, { gornji: !!mat.gornji, hod: STANDARD.hodPush, sank: mat.sankMat, dub: Object.fromEntries(plan.zidovi.map(z => [z.kljuc, dubinaRedaS(z)])), T: Object.fromEntries(plan.zidovi.map(z => [z.kljuc, plociceIzaZida(z.kljuc)])) }));   // ⬜ elementi po meri
    if (mat.niskiZidovi) elementi.push(...napraviNiske(mat.niskiZidovi, zidovi, (plan.opcije || {}).visinaProstora || 260));   // zid niži od ostalih: ploča i letvice do plafona
    if (mat.oblogeZida) {                                                    // 🧱 obloge zida (24.12.): samo slobodan deo zida; prazna mesta (frižider, šporet) se preskaču
        const nise = Object.fromEntries(plan.zidovi.map(z => [z.kljuc, (z.donjiRed || []).filter(e => e.prazno && !e.maska).map(e => ({ x0: e.x, x1: e.x + e.sirina, z0: 0, z1: e.frizRam || e.frizider || /friž/i.test(e.naziv || "") ? (Number(e.frizVisina) || 186) + 5 : 86 }))]));
        elementi.push(...napraviOblogu({ ...mat.oblogeZida, razmakRadne: STANDARD.razmak, nise }, zidovi, elementi));
        for (const el of elementi) if (el.obloga) pomeriOblogu(el, zubovi.filter(q => q.zid === el.zid));
    }
    const { materijali, kantovi } = materijaliIKantovi(elementi, mat, ceneKanta);
    return { format: "mist-kuhinja-model", verzija: 2, jedinica: "cm", ...(porukeUseka.length ? { porukeUseka } : {}), zidovi, elementi, materijali, kantovi, ...(mat.frontKomad ? { frontKomad: true } : {}) };
}
// Materijali (dezeni) i kant trake modela: svaka ploča dobija kant u dezenu svog materijala (front, deko: PVC u dezenu), korpus PVC, radna ABS 2/42.
// Zajedničko za kuhinju i garderober (menja d.kant u imena kant traka).
// zidovi u prostoru: početak, pravac i normala (gledano odozgo)
export function zidoviPlana(plan) {
    const uloge = plan.uloge || Object.fromEntries(plan.zidovi.map((z, i) => [z.kljuc, plan.zidovi.length === 1 ? "nazad" : plan.zidovi.length === 2 ? ["levo", "nazad"][i] : ["levo", "nazad", "desno"][i]])), duz = k => (plan.zidovi.find(z => z.kljuc === k) || {}).duzina || 0, kZad = Object.keys(uloge).find(k => uloge[k] === "nazad"), Wz = kZad ? duz(kZad) : 300;
    return plan.zidovi.map(z => { const u = uloge[z.kljuc] || "nazad"; return { kljuc: z.kljuc, naziv: z.naziv, uloga: u, duzina: z.duzina, pocetak: u === "levo" ? [0, z.duzina] : u === "desno" ? [Wz, 0] : [0, 0], pravac: u === "levo" ? [0, -1] : u === "desno" ? [0, 1] : [1, 0], normala: u === "levo" ? [1, 0] : u === "desno" ? [-1, 0] : [0, 1] }; });
}
export const dubinaRedaS = z => (z.donjiRed || []).length ? (Number((STANDARD.dubineZidova || {})[z.kljuc]) || 60) + plociceIzaZida(z.kljuc) : 0;   // dokle od zida ide donji red (ivica radne ploče)
export function materijaliIKantovi(elementi, mat, ceneKanta = {}) {
    const slikaUrl = u => { if (!u) return null; try { return new URL(u, typeof location !== "undefined" ? location.href : "https://stamenovmilan.github.io/mist-kuhinja/").href; } catch (e) { return u; } };   // SketchUp dodatak skida sliku sa pune adrese (i za uzorke iz aplikacije)
    const slikaD = d => slikaUrl(d && (d.slika ? d.slika + "?god=1" : d.img));   // slika dezena (?god=1: okrenuta, god levo-desno – SketchUp skida novu) sa GitHub-a (1024 px), a ako je nema – sa Pinoles-a
    const ocl = d => d && d.tabla ? { tabla: d.tabla, gustina: d.gust || 0, opis: d.opis || "", url: d.u || "" } : {};
    const m = (k, d, deb, tip) => d ? { sifra: d.s, naziv: nazivDezena(d), debljina: deb ?? (d.d || 18) / 10, cena: d.c, jedinica: d.j, slika: slikaD(d), tip: tip || "ploca", vrstaDezena: d.v || "", grain: imaPravac(d) ? 1 : 0, ...ocl(d) } : null;
    const materijali = { korpus: m("korpus", mat.korpus, 1.8), front: m("front", mat.front, 1.8), frontGornji: m("frontGornji", mat.gornji || mat.front, 1.8), deko: m("deko", mat.deko || mat.front, 1.8),
        dekoGornji: m("dekoGornji", mat.dekoGornji || mat.gornji || mat.front, 1.8), radna: m("radna", mat.radna, STANDARD.radnaDebljina), hdf: m("hdf", mat.hdf, 0.3), alu: { sifra: "ALU", naziv: "Gola profil aluminijum", debljina: 0.2, cena: 0, jedinica: "m", slika: null, tip: "alu", boja: "#c4c8cb", vrstaDezena: "", grain: 0 }, aluCrna: { sifra: "ALU-C", naziv: "Gola profil crni", debljina: 0.2, cena: 0, jedinica: "m", slika: null, tip: "alu", boja: "#1e2022", vrstaDezena: "", grain: 0 }, ogledalo: { sifra: "OGLEDALO", naziv: "Ogledalo 4 mm", debljina: 0.4, cena: 0, jedinica: "m²", slika: null, tip: "staklo", boja: "#dfe9ee", vrstaDezena: "", grain: 0 }, staklo: { sifra: "STAKLO", naziv: "Alu ram sa staklom", debljina: 1.8, cena: 0, jedinica: "m²", slika: null, tip: "staklo", vrstaDezena: "", grain: 0 }, ...(mat.obloga ? { obloga: m("obloga", mat.obloga, 1.8) } : {}),
        ...Object.fromEntries(Object.entries(mat.dz || {}).map(([s, d]) => ["dz:" + s, m("dz", d, 1.8)])),
        ...Object.fromEntries(Object.entries(mat.oz || {}).map(([s, d]) => ["oz:" + s, m("oz", d, 1.8)])) };   // dezen izabran za pojedinačni element (klik u nacrtu)
    // kantovi u dezenu: svaka ploča dobija kant u dezenu svog materijala (front, gornji front, deko), korpus PVC, radna ploča ABS 2/42
    const cK = { pvc: Number(ceneKanta.pvc) || 100, abs: Number(ceneKanta.abs) || 200, abs242: Number(ceneKanta.abs242) || 400 };
    const kantovi = {}, dodajKant = (ime, o) => { if (ime && !kantovi[ime]) kantovi[ime] = o; return ime; };
    // traka iz baze (tačan naziv iz .skm), a ako dezen u bazi nema takvu traku – stari naziv „PVC <šifra> <dezen>“
    const kantU = (d, vrsta, sirina, cena, rezerva) => {                 // samo tri trake po dezenu (trakeDezena), bez dezena – rezervni naziv
        const t = trakeDezena(d, cK).find(x => x.vrsta === vrsta && x.sirina === sirina && x.debljina === (vrsta === "PVC" ? 0.5 : 2));   // osnovne trake: PVC 0,5 i ABS 2 (ABS 1/22 samo kad se izabere)
        if (t) return dodajKant(t.ime, { vrsta, debljina: t.debljina, sirina, rolna: t.rolna, cena: t.cena, sifra: t.sifra, dezen: d && (d.s || d.sifra), slika: slikaD(d) });
        return dodajKant(rezerva, { vrsta, debljina: vrsta === "PVC" ? 0.5 : 2, sirina, rolna: 50, cena });
    };
    const kk = mat.kantKorpusa || mat.korpus;                                // kant korpusa: W908, u dezenu korpusa ili u dezenu fronta
    const pvc = kantU(kk, "PVC", 22, cK.pvc, "PVC W908");
    const dezenZa = k => (/^oz:/.test(k) && (mat.oz || {})[k.slice(3)]) || (/^dz:/.test(k) && (mat.dz || {})[k.slice(3)]) || { front: mat.front, frontGornji: mat.gornji || mat.front, deko: mat.deko || mat.front, dekoGornji: mat.dekoGornji || mat.gornji || mat.front, obloga: mat.obloga || mat.front }[k] || mat.front;
    const absZa = k => kantU(dezenZa(k), "ABS", 22, cK.abs, "ABS");
    const pvcZa = k => kantU(dezenZa(k), "PVC", 22, cK.pvc, "PVC");
    const jeDeko = d => !/^(gola|gero) (deko )?lajsna/.test(d.naziv) && (/^deko|^obloga|^oz:/.test(d.mat) || /maska|lajsna|cokla/i.test(d.naziv));      // deko obloge: PVC 0,5 u dezenu; frontovi: ABS 2 u dezenu
    const absRadna = () => kantU(mat.radna, "ABS", 42, cK.abs242, "ABS 2/42");
    primeniKant(elementi, KANTOVI.pvc, KANTOVI.abs);                          // način kantovanja iz 🔧 Podešavanja majstora
    for (const el of elementi) for (const d of el.delovi) for (const s of ["d1", "d2", "s1", "s2"]) {
        const v = d.kant && d.kant[s]; if (!v) continue;
        d.kant[s] = v === KANTOVI.pvc ? (el.kantMat && !d.fioka ? pvcZa(el.kantMat) : mat.kantPoFrontu && el.kf ? pvcZa(el.kf) : pvc) : v === KANTOVI.absRadna ? (/^oz:niz/.test(d.mat) ? kantU(dezenZa(d.mat), "ABS", 42, cK.abs242, "ABS 2/42") : absRadna()) : v === KANTOVI.abs ? (jeDeko(d) ? pvcZa(d.mat) : absZa(d.mat)) : v;
    }
    const koriscen = new Set(elementi.flatMap(el => el.delovi.map(d => d.mat)));      // u SketchUp idu samo dezeni koji su stvarno u modelu
    for (const k of Object.keys(materijali)) if (!materijali[k] || !koriscen.has(k)) delete materijali[k];
    return { materijali, kantovi };
}

// Krojna lista iz modela: iste ploče se spajaju; dužina = duža strana (frontovi i deko: visina = smer dezena), kant po ivicama
// Naziv dela u krojnoj listi: deo + kome pripada + širina korpusa (npr. „bočna sudopere 80“, „dno fiokara 60“, „bočna fioke – fiokar 60“)
const KOME = [[/sudoper/i, "sudopere"], [/^Stub – donji korpus \(fiokar/i, "fiokara stuba"], [/^Stub – donji/i, "donjeg stuba"], [/^Stub – korpus za/i, "niša stuba"], [/^Stub – gornji/i, "gornjeg stuba"], [/fiokar/i, "fiokara"],
    [/rernu|rerne/i, "rerne"], [/Gornji ugaoni|gornji.*slep/i, "gornjeg slepog"], [/Ugaoni|slep/i, "slepog"], [/aspirator/i, "aspiratora"], [/iznad frižidera/i, "iznad frižidera"],
    [/iznad prozora/i, "iznad prozora"], [/^Gornji/i, "gornjeg"], [/Visokar za frižider/i, "visokara frižidera"], [/Visokar/i, "visokara"], [/Mašina/i, "mašine"], [/^Donji/i, "donjeg"]];
const DEO = [[/^fioka (\d+|ispod rerne) – prednja\/zadnja/i, "prednja/zadnja fioke"], [/^fioka (\d+|ispod rerne) – bočna/i, "bočna fioke"], [/^fioka (\d+|ispod rerne) – dno/i, "dno fioke"],
    [/^stranica/i, "bočna"], [/^podnica/i, "dno"], [/^gornja podnica/i, "gornje dno"], [/^rasponka (prednja|zadnja|\(vertikalna)/i, "rasponka"], [/^front fioke/i, "front fioke"]];
export function nazivDela(deo, element, sirina) {
    const kome = (KOME.find(([re]) => re.test(element || "")) || [])[1];
    if (!kome) return deo;                                             // radna ploča, cokla, lajsne, deko maske, ram frižidera: naziv dela
    const d = (DEO.find(([re]) => re.test(deo)) || [null, deo])[1], w = String(Math.round(sirina * 10) / 10).replace(".", ",");
    const nom = { fiokara: "fiokar", donjeg: "donji", sudopere: "sudopera", rerne: "rerna", slepog: "slepi", visokara: "visokar" };   // fioka: „bočna fioke – fiokar 60“
    return / fioke$/.test(d) ? `${d} – ${kome.replace(/^\S+/, s => nom[s] || s)} ${w}` : `${d} ${kome} ${w}`;
}
// Pravac dezena (Grain): dezen sa vidljivim pravcem – drvo (D), kamen i metalik (K), tekstil i platno (T) – dobija Grain 1, jednobojni (J) 0.
// Grain 1: prva mera (dužina) ide u pravcu goda. Podrazumevano: frontovi, maske i bočne lajsne od poda ka plafonu; ležeći delovi
// (maska iznad prozora, police, dno, vrh) od zida ka prostoru; ležeća deko lajsna po dužoj strani; cokla naviše (po kraćoj strani). d.pravac = "v" / "h" menja pravac (klik u nacrtu).
// Naziv dezena bez šifre (šifra se uvek piše posebno, npr. „K689 PW - Univer 18mm natural canella strata“); bezDebljine: i bez „18mm“ (debljina posebno)
const NAZIVI = new Map();   // isti naziv se traži hiljadama puta pri svakom prikazu: računa se jednom
export function nazivDezena(d, bezDebljine = false) {
    if (!d) return "";
    const k = `${d.s || d.sifra || ""}\u0001${d.n || d.naziv || ""}\u0001${bezDebljine ? 1 : 0}`; let v = NAZIVI.get(k);
    if (v === undefined) { if (NAZIVI.size > 20000) NAZIVI.clear(); NAZIVI.set(k, v = izracunajNaziv(d, bezDebljine)); }
    return v;
}
function izracunajNaziv(d, bezDebljine) {
    const s = String(d.s || d.sifra || "").trim();
    let n = String(d.n || d.naziv || "");
    if (s && n.trim().toLowerCase() !== s.toLowerCase()) n = n.replace(new RegExp(`\\s*(-\\s*)?\\(?(?<![\\w])${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s*")}(?![\\w])\\)?`, "gi"), "");
    if (bezDebljine) n = n.replace(/\s*\b\d+(,\d+)?\s*mm\b/gi, "");
    return n.replace(/\s*-\s*$/, "").replace(/^\s*-\s*/, "").replace(/\s{2,}/g, " ").trim() || s;
}
export const imaPravac = d => !!d && ["D", "K", "T"].includes(d.v || d.vrstaDezena);
export const TABLA = [280, 207];                                        // cm: ploča za krojenje 2800 × 2070, god duž 2800
export const tablaMaterijala = mt => mt && Array.isArray(mt.tabla) && mt.tabla[0] > 0 && mt.tabla[1] > 0 ? [Math.max(...mt.tabla) / 10, Math.min(...mt.tabla) / 10] : TABLA;   // prava tabla dezena (cm)
export function osaGoda(d, dim) {
    const deb = dim.indexOf(Math.min(...dim));
    if (d.mat === "radna") return dim[0] >= dim[1] ? 0 : 1;             // radna ploča: duž zida
    const h = d.pravac === "h";
    if (deb === 2 && /lajsna/i.test(d.naziv) && d.pravac !== "v") return dim[0] >= dim[1] ? 0 : 1;   // ležeća deko lajsna: god po dužoj strani
    if (deb === 2) return h ? 0 : 1;                                   // ležeći: od zida ka prostoru (h: duž zida)
    if (deb === 0) return h ? 1 : 2;                                   // bočni (u ravni bočne strane): naviše (h: po dubini)
    return h ? 0 : 2;                                                  // okrenut napred (front, maska): naviše (h: duž zida)
}
// Kratka oznaka elementa za nalepnicu: zid + red (D donji, G gornji) + redni broj, npr. „AD4“, „BG2“
export const oznakaElementa = el => { const m = String(el.kljuc || "").match(/^([A-Z]+):([dg]):(\d+)$/); return m ? `${m[1]}${m[2].toUpperCase()}${+m[3] + 1}` : (el.zid || ""); };
// Kratak naziv za nalepnicu: „Bočna - sudopera“, „Dno - donji“, „Rasponka - rerna“
const NOM = { fiokara: "fiokar", donjeg: "donji", sudopere: "sudopera", rerne: "rerna", slepog: "slepi", visokara: "visokar", "gornjeg slepog": "gornji slepi", gornjeg: "gornji", aspiratora: "aspirator",
    "mašine": "mašina", "visokara frižidera": "frižider", "fiokara stuba": "stub", "niša stuba": "stub", "gornjeg stuba": "stub" };
export function kratakNaziv(deo, element) {
    const kome = (KOME.find(([re]) => re.test(element || "")) || [])[1], d = (DEO.find(([re]) => re.test(deo)) || [null, deo])[1];
    const FI = { "prednja/zadnja fioke": "Fioka pred/zad", "bočna fioke": "Fioka bočna", "dno fioke": "Fioka dno" };
    const t = FI[d] || (kome ? `${d} - ${NOM[kome] || kome}` : d);
    return t.charAt(0).toUpperCase() + t.slice(1);
}
export const deloviZaMontazu = model => model.elementi.filter(e => !e.slobodan).flatMap(e => (e.delovi || []).filter(d => d.box && !d.bezKroja).map(d => { const q = [...merePloce(d)].sort((a, b) => b - a); return { naziv: d.naziv, element: e.naziv, duzina: q[0], sirina: q[1], kol: 1 }; }));   // za pravila okova (okovMontaze)
// ide li god po kraćoj meri iz osePloce (isto pravilo i okretanje zbog table kao u krojnaLista) – za listu ploča i skice
export function godPoKracoj(d, mt = {}, duz) {
    if (!(mt.grain ?? imaPravac(mt)) || d.mat === "radna") return false;
    const osa = osaGodaTabla(d, mt); return osa !== null && osa !== duz;
}
// JEDINO pravilo za smer goda (30.12.): raspored, Ploče 3D, render, krojna lista i SketchUp (kuhinja.rb: osa_goda) crtaju po njemu
export function osaGodaTabla(d, mt = {}) {
    const dim = merePloce(d), deb = dim.indexOf(Math.min(...dim)); let osa = osaGoda(d, dim); if (osa === deb) return null; if (d.mat === "radna") return osa;
    const druga = [0, 1, 2].find(i => i !== osa && i !== deb), tb = tablaMaterijala(mt); if ((dim[osa] > tb[0] || dim[druga] > tb[1]) && dim[druga] <= tb[0] && dim[osa] <= tb[1]) osa = druga;
    return osa;
}
export function krojnaLista(model, { poElementu = false } = {}) {
    const mapa = new Map(), r20 = v => { const t = Math.round(v * 100) / 100; return Math.round(t * 100) % 10 === 5 ? t : Math.round(t * 10) / 10; };   // mere u mm; tačno pola mm ostaje (npr. 348,5)
    for (const el of model.elementi) for (const d of (el.komad ?? model.frontKomad) ? komadModela(el.delovi, model.materijali, tablaMaterijala) : el.delovi) {   // frontovi fioka iz jednog komada
        if (d.mat === "staklo" || d.bezKroja) continue;                               // staklena vrata se ne kroje
        const dim = merePloce(d).map(r20);
        const debI = dim.indexOf(Math.min(...dim)), deb = dim[debI], ostale = [0, 1, 2].filter(i => i !== debI);
        // osa dužine po starom pravilu (po njoj su zadati kantovi d1/d2 i s1/s2): frontovi i deko naviše, ostalo duža strana
        const vert = /front|vrata|maska|deko| obloge$/.test(d.naziv) && debI !== 2;
        const osaK = vert ? 2 : (dim[ostale[0]] >= dim[ostale[1]] ? ostale[0] : ostale[1]);
        const mt = model.materijali[d.mat] || {};
        const grain = mt.grain ?? (["D", "K", "T"].includes(mt.vrstaDezena) ? 1 : 0);
        let osa = grain ? osaGoda(d, dim) : osaK, napomena = "", okrenut = false;
        if (osa === debI) osa = osaK;
        if (grain && d.mat !== "radna") {                               // staje li na tablu u pravcu goda? ako ne – okreni i javi (radna ploča je posebna ploča, ne kroji se iz table)
            const druga = ostale.find(i => i !== osa);
            const tb = tablaMaterijala(mt);                             // MDF: 2800 × 1220
            if (dim[osa] > tb[0] || dim[druga] > tb[1]) {
                if (dim[druga] <= tb[0] && dim[osa] <= tb[1]) { osa = druga; okrenut = true; napomena = "po godu ne staje na tablu"; }
                else napomena = `ne staje na tablu ${Math.round(tb[0] * 10)} × ${Math.round(tb[1] * 10)}`;
            }
        }
        let k = d.kant || {};
        if (osa !== osaK) k = Object.fromEntries(Object.entries({ d1: k.s1, d2: k.s2, s1: k.d1, s2: k.d2 }).filter(([, v]) => v));   // dužina je sada druga ivica: kant d ↔ s
        const duzina = dim[osa], sirina = dim[ostale.find(i => i !== osa)];
        const naziv = nazivDela(d.naziv, el.naziv, el.sirina) + (d.komada ? ` – ${d.komada} kom iz jednog komada` : "");
        const oznaka = poElementu ? oznakaElementa(el) : "";
        const kljuc = [mt.sifra, naziv, duzina, sirina, deb, k.d1, k.d2, k.s1, k.s2, grain, napomena, oznaka, d.koso || ""].join("|");
        const r = mapa.get(kljuc) || { element: el.naziv, naziv, ...(poElementu ? { oznaka, kratko: kratakNaziv(d.naziv, el.naziv), sifra: mt.sifra || d.mat, nazivMat: mt.naziv || d.mat, ...(d.mat === "radna" ? { radna: true } : {}) } : {}), materijal: mt.sifra ? `${mt.sifra} ${mt.naziv}` : d.mat, kom: 0, duzina, sirina, debljina: deb, kant: k, grain, ...(napomena ? { napomena } : {}) };
        if (d.koso) r.koso = d.koso;                                     // kosi rez: kroji se pravougaonik, pa se seče po ovoj meri
        if (okrenut) r.okrenutDeo = true;                                // majstor bira: okreni god ili podeli na dva
        r.kom++; mapa.set(kljuc, r);
    }
    return [...mapa.values()].sort((a, b) => a.materijal.localeCompare(b.materijal) || b.duzina - a.duzina);
}
export const mmKroj = v => Math.round(v * 20) / 2;                     // cm → mm na 0,5 mm
export const mmTekst = v => String(mmKroj(v)).replace(".", ",");
// CSV (Excel, ;) u stilu OpenCutList izvoza: mere u mm, kant na ivicama dužine 1/2 i širine 1/2
// Kant po meri dela: broj kantovanih ivica (0, 1, 2) i vrsta trake (ako su različite: „A / B“)
export function kantMere(k = {}) {
    const d = [k.d1, k.d2].filter(Boolean), s = [k.s1, k.s2].filter(Boolean);
    return { dBr: d.length, dKant: [...new Set(d)].join(" / "), sBr: s.length, sKant: [...new Set(s)].join(" / ") };
}
// Krojna lista (CSV, ;): Rb. | naziv dela | materijal | dužina | kant dužine (kom) | kant dužine | širina | kant širine (kom) | kant širine | količina
export function krojnaCsv(lista) {
    const z = v => `"${String(v ?? "").replace(/"/g, '""')}"`, mm = mmTekst;
    const red = ["Rb.", "Naziv dela", "Materijal", "Dužina (mm)", "Kant dužina (kom)", "Kant dužina", "Širina (mm)", "Kant širina (kom)", "Kant širina", "Količina", "Grain", "Napomena"].map(z).join(";");
    return "\uFEFF" + [red, ...lista.map((r, i) => { const k = kantMere(r.kant); return [i + 1, r.naziv, r.materijal, mm(r.duzina), k.dBr, k.dKant, mm(r.sirina), k.sBr, k.sKant, r.kom, r.grain ?? "", [r.napomena, r.koso].filter(Boolean).join("; ")].map(z).join(";"); })].join("\r\n");
}
// Krojna lista za mašinu (Selco SK4 – Wintable, ili CSV za Biesse programe): format po izboru u ⚙ Podešavanjima.
export const FORMATI_MASINE = [["wintable", "Maretta Wintable – Selco SK4 (jedan .TAB za projekat)"], ["bnest", "Biesse B_Nest / bSolid (CSV)"], ["optiplanning", "Biesse OptiPlanning (CSV)"], ["opsti", "Opšti CSV za CNC (mm)"]];
export function krojnaZaMasinu(lista, format = "bnest") {
    const mm = mmKroj, z = v => { const s = String(v ?? ""); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const smer = r => r.grain ?? (/front|vrata|maska|deko|lajsna|cokla| obloge$/i.test(r.naziv) ? 1 : 0);      // Grain: 1 = dužina u pravcu goda (dezen sa pravcem), 0 = jednobojni
    const ivice = r => [r.kant.d1, r.kant.d2, r.kant.s1, r.kant.s2].map(k => k || "");
    let zag, redovi;
    if (format === "optiplanning") {
        zag = ["PartNumber", "Description", "Material", "Length", "Width", "Thickness", "Quantity", "Grain", "EdgeLength1", "EdgeLength2", "EdgeWidth1", "EdgeWidth2", "Info"];
        redovi = lista.map((r, i) => [i + 1, r.naziv, r.materijal, mm(r.duzina), mm(r.sirina), mm(r.debljina), r.kom, smer(r), ...ivice(r), r.element || ""]);
    } else if (format === "opsti") {
        zag = ["Rb", "Naziv", "Materijal", "Duzina", "Sirina", "Debljina", "Kolicina", "Smer", "KantD1", "KantD2", "KantS1", "KantS2"];
        redovi = lista.map((r, i) => [i + 1, r.naziv, r.materijal, mm(r.duzina), mm(r.sirina), mm(r.debljina), r.kom, smer(r), ...ivice(r)]);
    } else {
        zag = ["Code", "Name", "Material", "Length", "Width", "Thickness", "Quantity", "Grain", "Edge1", "Edge2", "Edge3", "Edge4", "Note"];
        redovi = lista.map((r, i) => [`P${String(i + 1).padStart(3, "0")}`, r.naziv, r.materijal, mm(r.duzina), mm(r.sirina), mm(r.debljina), r.kom, smer(r), ...ivice(r), r.element || ""]);
    }
    return [zag, ...redovi].map(x => x.map(z).join(";")).join("\r\n");
}

// ── Maretta Wintable (Biesse Selco SK4 / OSI): WTINPUT .TAB, binarni fajl, jedan po dezenu (materijalu) ──
// Raspored po primeru WTINPUT fajlova: zaglavlje 1421 bajt, delovi po 79 bajtova, pa tabela kant traka (debljina kao Delphi Real48).
// Mere su GOTOVE (sa kantom) – Wintable sam oduzima debljinu trake. Tekst u Windows-1250 (č ć š ž đ).
const CP1250 = { "č": 0xE8, "ć": 0xE6, "š": 0x9A, "ž": 0x9E, "đ": 0xF0, "Č": 0xC8, "Ć": 0xC6, "Š": 0x8A, "Ž": 0x8E, "Đ": 0xD0, "–": 0x96, "—": 0x97, "×": 0xD7, "„": 0x84, "“": 0x93, "”": 0x94, "°": 0xB0 };
const cp1250 = t => [...String(t ?? "")].map(c => c.charCodeAt(0) < 128 ? c.charCodeAt(0) : (CP1250[c] ?? 0x3F));
function pascal(b, od, tekst, max) { const x = cp1250(tekst).slice(0, max); b[od] = x.length; x.forEach((v, i) => { b[od + 1 + i] = v; }); }
// ── Wintable 3.30: JEDAN .TAB za ceo projekat, isto kao fajl iz programa za sečenje (primer „Francuz kuhinja (7045UMUM).TAB“) ──
// Zaglavlje 1421 bajt (verzija 3.30, naziv projekta, broj delova, traka i tabli), delovi po 79 bajtova (deo → broj table na +50),
// zatim 3 trake programa (uvek iste, bajt po bajt kao u programu, da ih prepozna) i table po 120 bajtova (mere, debljina, cena, naziv, šifra).
const TRAKE_PROGRAMA = "AQAEMTIzNAAAAAAAAAAAAAAAAAAAAAAQUFZDIDIyLzA1IFUgQk9KSQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAh6AaL10lhwAAAABIgwAAAAAguODbAQIABDIyMjMAAAAAAAAAAAAAAAAAAAAAD0FCUyAyMi8yIFUgQk9KSQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAISsHFpke4gAAAAAPoIAAAAAAEDp2wEDAAQ0Mi8yAAAAAAAAAAAAAAAAAAAAAA9BQlMgNDIvMiBVIEJPSkkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACJAAAAAC+CAAAAAAAAAAAA";
// traka → broj trake u programu: 1 = 1234 PVC 22/05 U BOJI, 2 = 2223 ABS 22/2 U BOJI, 3 = 42/2 ABS 42/2 U BOJI
export function trakaPrograma(ime, kantovi = {}) {
    const k = kantovi[ime] || {}, t = String(ime || "");
    if (Number(k.sirina) >= 40 || /(^|[^\d])2\s*\/\s*42(?!\d)|(^|[^\d])42\s*\/\s*2(?!\d)/.test(t)) return 3;
    if (/ABS/i.test(k.vrsta || "") || /ABS|(^|[^\d.,])[12]\s*\/\s*22/i.test(t)) return 2;   // i ABS 1/22 se u Wintable-u računa kao 2/22 (traženo 23.12.)
    return 1;
}
// prava traka za nalepnicu dela: vrsta, debljina/širina i šifra boje; nepoznat naziv se piše kakav jeste
function pravaTraka(ime, kantovi = {}) {
    const t = String(ime || "").trim(), k = kantovi[ime] || {}, br = trakaPrograma(ime, kantovi);
    if (br === 1 && !/PVC/i.test(t + (k.vrsta || "")) && !/0[.,]5/.test(t)) return { sf: t, vr: "", br };
    const pre = /\b(PVC|ABS)\b/i.test(t) ? t.replace(/\s*[-–]?\s*\b(PVC|ABS)\b.*$/i, "").trim() : "";
    const sf = pre || k.dezen || t.replace(/\b(PVC|ABS)\b/gi, "").replace(/\d+([.,]\d+)?\s*[\/x]\s*\d+([.,]\d+)?/g, "").replace(/\s{2,}/g, " ").trim();
    const jedan = br === 2 && (Number(k.debljina) === 1 || /(^|[^\d.,])1\s*[\/x]\s*22(?!\d)|(^|\D)22\s*[\/x]\s*1(?![\d.,])/i.test(t));
    return { sf, vr: br === 3 ? "ABS 2/42" : br === 1 ? "PVC 0.5/22" : jedan ? "ABS 1/22" : "ABS 2/22", br };
}
// tekst na nalepnici dela (polje ima 25 znakova): prvo trake, pa oznaka i naziv koliko stane.
// jasno = false: trake ne staju cele, ili dve različite trake imaju isti broj u Wintable-u (ne vidi se koja je na kojoj ivici)
export function tekstNalepnice(kant, kantovi = {}, naziv = "", max = 25) {
    const m = new Map();
    for (const s of ["d1", "d2", "s1", "s2"]) if (kant && kant[s]) { const x = pravaTraka(kant[s], kantovi); m.set(x.sf + "|" + x.vr, x); }
    const l = [...m.values()];
    if (!l.length) return { tekst: naziv, jasno: true };
    // prvo vrsta trake, pa šifra boje: „PVC0.5/22 W908 SM“ (traženo 23.12.); dve trake iste boje: „ABS1/22+ABS2/22 539“
    const zbij = x => x.replace(/\s+/g, ""), prva = x => x.split(/\s+/)[0];
    const spoj = (f, g) => l.map((x, i) => `${g(zbij(x.vr))} ${l[i + 1] && l[i + 1].sf === x.sf ? "" : f(x.sf)}`.trim()).join("+");
    const kratko = v => v.replace("0.5/22", "0.5"), sifre = [...new Set(l.map(x => x.sf))];
    const oblici = [spoj(x => x, x => x), spoj(zbij, x => x), spoj(zbij, kratko)];
    if (new Set(sifre.map(prva)).size === sifre.length) oblici.push(spoj(prva, kratko));   // bez oznake obrade (W908 SM → W908) samo kad se šifre i tako razlikuju
    if (!oblici.some(x => x.length <= max)) return { tekst: oblici[oblici.length - 1].slice(0, max), jasno: false };
    // napomena (28.12.): prvo traka, uvek cela i što kraća, pa koji je deo. Naziv boje se ne piše (dezen ploče je već na nalepnici).
    // Oznaka obrade (W908 SM) ostaje dok i deo staje ceo; „Bočna - sudopera“ se po potrebi skrati na „Bočna“.
    const jasno = new Set(l.map(x => x.br)).size === l.length, nazivi = [...new Set([naziv, naziv.split(" - ")[0]].map(x => x.trim()).filter(Boolean))];
    for (const nz of nazivi) for (const t of oblici) if (t.length + 1 + nz.length <= max) return { tekst: `${t} ${nz}`, jasno };
    const trake = oblici.filter(x => x.length <= max).reduce((a, x) => x.length < a.length ? x : a), ost = max - trake.length - 1, nz = nazivi[nazivi.length - 1] || "";
    const reci = nz.slice(0, ost).replace(/\s+\S*$/, "") || nz.slice(0, ost), kraj = nz.length <= ost ? nz : reci;   // ne seče se usred reči kad ne mora
    return { tekst: ost >= 3 && kraj ? `${trake} ${kraj}` : trake, jasno };
}
export function wintableProjekat(lista, { projekat = "", kantovi = {}, dezen = () => null, dezenZa = null, meraTable = null } = {}) {
    // tabla = dezen + debljina; dezen se prepoznaje po šifri iz kataloga, pa isti dezen pod različitim imenima iz SketchUp-a
    // („W908 SM - Univer…“, „W908 SM Univer…“, „5981 BS - 2199 RSD/m² - …“) ide na istu tablu, a debljina je debljina table iz kataloga
    const grupe = new Map(), dz = new Map();
    for (const r of lista) {
        const d = dezenZa ? dezenZa(r) : null, k = d ? `${d.s}|${d.d || 18}|${d.m || ""}` : `${r.sifra || r.materijal}|${mmKroj(r.debljina)}`;
        if (!grupe.has(k)) { grupe.set(k, []); dz.set(k, d); } grupe.get(k).push(r);
    }
    const table = [...grupe.entries()].map(([kl, rr]) => {
        const r0 = rr[0], dk = dz.get(kl), sif = dk ? dk.s : r0.sifra || String(r0.materijal || "").split(" - ")[0], d = dk || dezen(sif, mmKroj(r0.debljina)) || null, radna = rr.some(r => r.radna) || /radna/i.test(r0.naziv || "");
        const mr = meraTable && rr.map(meraTable).find(Boolean);         // ploča iz reslova: mera upisana u pregledu krojne liste
        const t = mr || (d && Array.isArray(d.tabla) && d.tabla[0] > 0 ? d.tabla : radna ? [4100, 650] : [2800, 2070]);
        return { redovi: rr, sif, naziv: (d ? `${sif} ${nazivDezena(d, true)}` : (r0.nazivMat || r0.materijal || sif)) + (mr ? ` RESLOV ${mr[0]}x${mr[1]}` : ""), duzina: Math.max(...t), sirina: Math.min(...t), debljina: dk && dk.d ? dk.d : mmKroj(r0.debljina),
            grain: rr.some(r => r.grain) || imaPravac(d), cena: d && d.j === "m²" ? Number(d.c) || 0 : 0 };   // dezen sa godom (drvo…): i kad delovi iz SketchUp-a nemaju smer
    });
    // iste ploče (ista tabla, mera, smer dezena i trake po ivicama) = jedan red sa količinom; različit naziv → zajednički (bez brojeva), inače prvi
    // traka: samo tri broja programa (1 = PVC, 2 = ABS, 3 = 2/42), i za druge boje; prava traka piše na nalepnici dela (traženo 23.12.)
    const traka = ime => trakaPrograma(ime, kantovi);
    const ivTr = r => ["d1", "d2", "s1", "s2"].map(s => { if (!r.kant || !r.kant[s]) return "0"; const x = pravaTraka(r.kant[s], kantovi); return x.sf + " " + x.vr; }).join(",");   // delovi sa različitim pravim trakama se ne spajaju
    const spojeni = table.map((tb, ti) => {
        const m = new Map();
        for (const r0 of tb.redovi) {
            const r = tb.grain && r0.grain == null ? { ...r0, grain: 1 } : r0;   // deo iz SketchUp-a (OCL): dužina je u pravcu goda
            const k = [Math.round(mmKroj(r.duzina)), Math.round(mmKroj(r.sirina)), r.grain ? 1 : 0, ivTr(r)].join("|"), nz = r.kratko || r.naziv || "";
            const x = m.get(k);
            if (!x) { m.set(k, { ...r, kratko: nz, kom: r.kom, tabla: ti + 1, nazivi: new Set([nz]), oznake: new Set([r.oznaka || ""]) }); continue; }
            x.kom += r.kom; x.nazivi.add(nz); x.oznake.add(r.oznaka || "");
        }
        return [...m.values()].map(x => {
            const bezBr = new Set([...x.nazivi].map(n => n.replace(/\s*\d+\s*/g, " ").replace(/\s{2,}/g, " ").trim())), osnova = new Set([...x.nazivi].map(n => n.split(" - ")[0].trim()));   // „Bočna - donji“ i „Bočna - sudopera“ → „Bočna“
            return { ...x, kratko: x.nazivi.size === 1 ? x.kratko : bezBr.size === 1 ? [...bezBr][0] : osnova.size === 1 ? [...osnova][0] : x.kratko, oznaka: x.oznake.size === 1 ? [...x.oznake][0] : "" };
        });
    });
    const delovi = [], nejasne = [];
    for (const rr of spojeni) for (const r of rr) { let n = r.kom; while (n > 0) { const k = Math.min(n, 255); delovi.push({ ...r, kom: k }); n -= k; } }
    const trake = Uint8Array.from(atob(TRAKE_PROGRAMA), c => c.charCodeAt(0));
    const nTr = 3, t = 1421 + 79 * delovi.length, s0 = t + 100 * nTr + 22;
    const b = new Uint8Array(s0 + 120 * table.length), dv = new DataView(b.buffer);
    pascal(b, 0, "DAT6.4", 6); pascal(b, 7, "TABDTA", 6); pascal(b, 14, "3.30", 4); b[20] = 6;
    dv.setUint16(23, delovi.length, true); b[25] = nTr;                 // uvek 3 trake programa
    pascal(b, 32, projekat, 80);
    const glavna = [...table].sort((a, b) => b.redovi.reduce((s, r) => s + r.kom, 0) - a.redovi.reduce((s, r) => s + r.kom, 0))[0];   // u zaglavlju: tabla sa najviše delova
    if (glavna) { pascal(b, 421, glavna.naziv, 50); pascal(b, 472, glavna.sif, 20); }
    b[527] = 1; b[531] = table.length;
    delovi.forEach((r, i) => {
        const o = 1421 + 79 * i;
        dv.setInt32(o, Math.round(mmKroj(r.duzina)), true); dv.setInt32(o + 4, Math.round(mmKroj(r.sirina)), true);
        if (r.grain) b[o + 29] = 1;
        dv.setUint16(o + 31, r.kom, true);
        ["d1", "d2", "s1", "s2"].forEach((s, j) => { const k = r.kant && r.kant[s]; if (k) b[o + 43 + j] = traka(k); });
        b[o + 50] = r.tabla;
        const np = tekstNalepnice(r.kant, kantovi, r.kratko || r.naziv || "", 25);   // bez oznake korpusa (AD4): samo traka i naziv ploče (28.12.)
        if (!np.jasno) nejasne.push(r);
        if (r.kant && ["d1", "d2", "s1", "s2"].some(s => r.kant[s])) { pascal(b, o + 53, np.tekst, 25); return; }
        const nz = r.kratko || r.naziv || "";
        pascal(b, o + 53, nz.length > 25 && / - /.test(nz) ? nz.split(" - ")[0] : nz, 25);
    });
    b.set(trake, t);
    table.forEach((tb, j) => {
        const s = s0 + 120 * j;
        dv.setInt32(s, tb.duzina, true); dv.setInt32(s + 4, tb.sirina, true); dv.setFloat32(s + 8, tb.debljina, true);
        b[s + 12] = tb.grain ? 1 : 0; dv.setFloat64(s + 13, tb.cena, true);
        pascal(b, s + 25, tb.naziv, 40); pascal(b, s + 66, tb.sif.replace(/\s+/g, ""), 10); b[s + 117] = 1;
    });
    return { podatak: b, table: table.length, delova: delovi.reduce((a, r) => a + r.kom, 0), nejasne };
}
