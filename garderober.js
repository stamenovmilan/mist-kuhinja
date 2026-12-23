// Garderober po meri: raspored korpusa, ploče (model za SketchUp / OpenCutList i krojnu listu), crtež spreda i obračun.
// Jedinice: cm. Koordinate ploče su u okviru zida: x duž zida (od levog kraja), y od zida ka prostoriji, z od poda.
// Pravila korisnika (specifikacija-garderober-boksevi.md): sve mere su predlozi i menjaju se u projektu.
import { KANTOVI, kantStrane, materijaliIKantovi, krojnaLista } from "./model3d.js";
import { OTPAD, zavrsiObracun, KONSTR, kutijaFioke, visinaStraniceFioke } from "./obracun.js";

export const G = {
    D: 1.8, LES: 0.3,
    zazorZid: 0.7,            // od zida do bočne lajsne/maske (sa svake strane)
    visinaOduzmi: 1,          // visina prostora − 10 mm (osnovno pravilo 19.12.)
    cokla: 10, coklaUvucena: 3,
    lajsnaGore: 20,           // položena gornja deko lajsna (obični), klizni + mehanizam
    bocnaLajsna: 10,          // vertikalna deko lajsna uz zid (obični), klizni 20 + mehanizam
    mehanizam: 8,             // klizni: prostor za šine
    kliznoPlice: 6,           // mešano (klizna + obična po korpusu): klizni korpus je 60 mm plići, svi frontovi u istoj ravni
    dubina: 60,               // korpus (izbor i 58)
    gornji: 50,               // gornji korpus sa policom
    sirMin: 40, sirMax: 80,
    jednoKrilo: 50,           // korpus do 500 mm jedno krilo, širi dva
    zazorVrata: 0.2,          // 2 mm u krug
    sarka: 0.2,               // vrata nisu na korpusu: zazor šarke 2 mm (front = korpus + 20 mm)
    preklop: 2.5, kriloSir: 2.6, kriloVis: 4, kriloIspunaMin: 50, kriloIspunaMax: 70,   // klizno krilo: ispuna 500–700 mm
    sipkaProstor: 130, sipkaIspod: 5,
    policaRazmak: 37.5,       // 350–400 mm, jednako raspoređeno
    policaUvucena: 1,
    srednjaVertikala: 60,     // korpus za police širi od 600 mm
    fiokaFront: 18, fiokaRazmak: 3, fiokarUzi: 10, fioke: 3, fiokaZazor: 0.2,   // front fioke: 2 mm zazor sa strane i dole
    lKrak: 100,               // L ugaoni korpus 1000 × 1000
    razmakUgla: 5,
    tvDonja: 50, tvOtvor: 100,
    komad: 270                // lajsne i cokla: komadi do 2700 mm
};
export const VRSTE_KORPUSA = [["sipka", "Šipka + police"], ["police", "Police"], ["sipka-fioke", "Fioke + šipka"], ["fioke-police", "Fioke + police"], ["tv", "TV niša"]];
export const OPCIJE_GARDEROBERA = { vrata: "obicna", oblik: "prav", duzina: 250, duzina2: 200, dubina: 60, levo: "zid", desno: "zid", ugao: "slepi", gornji: true, jednaVrata: false, rucice: true, korpusi: {}, broj: {}, krila: {} };

const r2 = v => Math.round(v * 100) / 100;
const svi4 = k => ({ d1: k, d2: k, s1: k, s2: k });
const vidne = (...s) => ({ __strane: s });
const poDuzini = { d1: KANTOVI.abs, d2: KANTOVI.abs };

// police između dve ploče: razmak 350–400 mm, jednako raspoređene → visine donjih ivica polica
export function policeIzmedju(zA, zB) {
    const Hi = zB - zA; if (Hi < 25) return [];
    const n = Math.max(1, Math.round(Hi / G.policaRazmak)), s = (Hi - (n - 1) * G.D) / n;
    return Array.from({ length: n - 1 }, (_, k) => r2(zA + (k + 1) * s + k * G.D));
}

// ---------- Raspored ----------
export function planGarderobera(ulaz = {}, visinaProstora = 260) {
    const o = { ...OPCIJE_GARDEROBERA, ...ulaz };
    const glob = o.vrata === "klizna" ? "klizna" : "obicna";                        // vrata za ceo garderober; korpus može da ima svoja (o.korpusi[zid][i].vrata)
    const mesano = Object.values(o.korpusi || {}).some(niz => (niz || []).some(k => k && k.vrata && k.vrata !== glob));
    const klizni = glob === "klizna" && !mesano, D = G.D, Dub = Number(o.dubina) || G.dubina;
    const H = r2((Number(visinaProstora) || 260) - G.visinaOduzmi), T = r2(H - D), z0 = G.cokla;
    const yK = G.LES + Dub, yF = r2(yK + (klizni ? G.mehanizam : G.sarka + D));   // prednja ivica korpusa / ravan vrata (lajsne, maske)
    const L = o.oblik === "L", ugaoL = L && o.ugao === "L" && glob !== "klizna";
    const pr = Number(o.preklop) > 0 ? Number(o.preklop) / 10 : G.preklop;
    // klizna krila za raspon [ka, kb]: širina krila (ispuna) 500–700 mm, broj krila iz raspona i preklopa (preklop se podešava); ako nijedan broj ne odgovara – upozorenje
    const krilaZa = (ka, kb, kljucKrila) => {
        const span = r2(kb - ka), isp = n => r2((span + pr * (n - 1)) / n - G.kriloSir);
        let nk = Number((o.krila || {})[kljucKrila]) || 0;
        if (!nk) { nk = 2; while (isp(nk) > G.kriloIspunaMax && nk < 30) nk++; }
        const krilo = r2((span + pr * (nk - 1)) / nk), sirina = r2(krilo - G.kriloSir);
        const van = sirina > G.kriloIspunaMax || sirina < G.kriloIspunaMin;
        const upozorenje = van ? `Krilo ${Math.round(sirina * 10)} mm je van opsega ${G.kriloIspunaMin * 10}–${G.kriloIspunaMax * 10} mm` + (Number((o.krila || {})[kljucKrila]) ? " – promenite broj krila." : " – nijedan broj krila ne daje krilo u tom opsegu (promenite preklop ili raspon).") : null;
        return { kljucKrila, od: r2(ka), do: r2(kb), span, n: nk, krilo, sirina, preklop: pr, visina: r2(H - 2 * D - G.kriloVis), upozorenje };
    };
    const slepo = r2(yK + (klizni ? G.mehanizam : G.sarka + D));                   // slepi deo korpusa u uglu (pokriva ga drugi zid)
    const pocetakB = klizni ? r2(yF + D) : r2(yF + G.razmakUgla);                   // zid B posle slepog ugla: maska (klizni) / razmak 50 mm (obični)
    const zidovi = (L ? [["A", "Levi zid", o.duzina, o.levo, "ugao"], ["B", "Čeoni zid", o.duzina2, "ugao", o.desno]] : [["A", "Zid", o.duzina, o.levo, o.desno]])
        .map(([kljuc, naziv, duz, poc, kraj]) => ({ kljuc, naziv, duzina: Math.max(60, Number(duz) || 0), poc, kraj }));
    for (const z of zidovi) {
        const krajDo = G.zazorZid + D;
        z.a = z.poc === "ugao" ? (ugaoL ? G.lKrak : pocetakB) : krajDo;
        z.b = z.kraj === "ugao" ? z.duzina - (ugaoL ? G.lKrak : 0) : z.duzina - krajDo;
        z.korpusi = [];
        // slepi ugaoni korpus na kraju zida A (deo iza zida B je slep)
        let b = z.b;
        if (z.kraj === "ugao" && !ugaoL) {
            const w = Number((o.slepiSirina || {})[z.kljuc]) || Math.round(slepo + 45);
            b = z.b - w;
            z.slepi = { x: r2(b), sirina: r2(w), slepo };
        }
        const run = Math.max(0, b - z.a), zad = (o.korpusi || {})[z.kljuc] || [];
        let n = Number((o.broj || {})[z.kljuc]) || 0;
        if (!n) { n = Math.max(1, Math.ceil(run / G.sirMax - 1e-9)); while (n > 1 && run / n < G.sirMin) n--; }
        if (run < 20) n = 0;                                          // zid prekratak za korpus (npr. ceo zauzet uglom)
        const fiks = Array.from({ length: n }, (_, i) => Number((zad[i] || {}).sirina) || 0), slob = fiks.filter(x => !x).length;
        const ostatak = run - fiks.reduce((a, x) => a + x, 0), w = slob ? ostatak / slob : 0;
        let x = z.a;
        for (let i = 0; i < n; i++) {
            const k = zad[i] || {}, sir = r2(fiks[i] || w);
            z.korpusi.push({ i, x: r2(x), sirina: sir, vrsta: k.vrsta || (i % 2 ? "police" : "sipka"), fioke: Number(k.fioke) || G.fioke, sipka: k.sipka !== false,
                tvDonja: Number(k.tvDonja) || G.tvDonja, tvOtvor: Number(k.tvOtvor) || G.tvOtvor, rucnaSirina: !!fiks[i], pravacLica: k.pravacLica || null, pravacKorpusa: k.pravacKorpusa || null,
                vrata: k.vrata || glob, klizna: mesano && (k.vrata || glob) === "klizna" });
            x += sir;
        }
        if (z.slepi) z.korpusi.push({ i: n, x: z.slepi.x, sirina: z.slepi.sirina, vrsta: "police", slepi: true, slepo: z.slepi.slepo, vrata: "obicna", klizna: false });
        // klizna vrata: raspon zida i broj krila (predlog, menja se)
        if (klizni) z.klizna = krilaZa(z.poc === "ugao" ? pocetakB : z.a, z.kraj === "ugao" ? z.duzina - yF : z.b, z.kljuc);
        // mešano: uzastopni klizni korpusi čine jedan raspon kliznih vrata; uz obični korpus (ili ugao) ide deko lajsna 18 mm na kojoj krila staju
        if (mesano) {
            z.segmenti = [];
            const ks = z.korpusi.filter(k => !k.slepi);
            for (let i = 0; i < ks.length; i++) {
                if (!ks[i].klizna) continue;
                let j = i; while (j + 1 < ks.length && ks[j + 1].klizna) j++;
                const levaLajsna = i > 0 || z.poc === "ugao", desnaLajsna = j < ks.length - 1 || !!z.slepi || z.kraj === "ugao";
                const x0 = ks[i].x, x1 = r2(ks[j].x + ks[j].sirina);
                z.segmenti.push({ ...krilaZa(x0 + (levaLajsna ? D : 0), x1 - (desnaLajsna ? D : 0), `${z.kljuc}:${i}`), prvi: i, poslednji: j, x0, x1, levaLajsna, desnaLajsna });
                i = j;
            }
        }
    }
    const nizVisina = k => {                                     // vertikalna podela korpusa: [{zOd, h, deo}]
        if (k.vrsta === "tv") {
            const gornjiOd = z0 + k.tvDonja + k.tvOtvor;
            return [{ zOd: z0, h: k.tvDonja, deo: "donji" }, ...(T - gornjiOd >= 25 ? [{ zOd: gornjiOd, h: r2(T - gornjiOd), deo: "gornji" }] : [])];
        }
        if (o.gornji && !o.jednaVrata) return [{ zOd: z0, h: r2(T - z0 - G.gornji), deo: "donji" }, { zOd: r2(T - G.gornji), h: G.gornji, deo: "gornji" }];
        return [{ zOd: z0, h: r2(T - z0), deo: "ceo", fiksnaPolica: o.gornji ? r2(T - G.gornji) : null }];
    };
    for (const z of zidovi) for (const k of z.korpusi) k.delovi = nizVisina(k);
    return { tip: "garderober", opcije: o, klizni, mesano, H, T, Dub, yK, yF, zidovi, ugaoL, L };
}
// svi rasponi kliznih vrata jednog zida (ceo zid kad je garderober klizni, ili delovi kad su vrata mešana)
export const kliznaZida = z => z.segmenti || (z.klizna ? [z.klizna] : []);

// ---------- Ploče jednog korpusa (koordinate u okviru korpusa, x od 0 do W) ----------
function korpusPloce(W, Dub, zOd, h, opc = {}) {
    const D = G.D, L = [], y0 = G.LES, yF = y0 + Dub, top = zOd + h;
    const dodaj = (naziv, mat, b, kant, fioka) => L.push({ naziv, mat, box: b.map(r2), kant: kant && kant.__strane ? kantStrane(b.map(r2), naziv, kant.__strane, KANTOVI.pvc) : (kant || {}), ...(fioka ? { fioka: String(fioka) } : {}) });
    const xa = opc.bezLeve ? 0 : D, xb = opc.bezDesne ? W : W - D;
    const sa = KONSTR.korpus === "saStrane", pa = sa ? xa : 0, pb = sa ? xb : W, kp = sa ? vidne("+y") : vidne("+y", "-x", "+x");   // bočne na podnici ili sa strane (Podešavanja izrade)
    dodaj("podnica", "korpus", [pa, pb, y0, yF, zOd, zOd + D], kp);
    dodaj("plafon", "korpus", [pa, pb, y0, yF, top - D, top], kp);
    if (!opc.bezLeve) dodaj("bočna", "korpus", [0, D, y0, yF, sa ? zOd : zOd + D, sa ? top : top - D], vidne("+y"));
    if (!opc.bezDesne) dodaj("bočna", "korpus", [W - D, W, y0, yF, sa ? zOd : zOd + D, sa ? top : top - D], vidne("+y"));
    const lm = KONSTR.lesonitManji;
    dodaj("leđa", "hdf", [lm, W - lm, 0, G.LES, zOd + lm, top - lm], {});
    const unutraA = zOd + D, unutraB = top - D;
    const police = (xL, xR, zA, zB, naziv = "polica") => policeIzmedju(zA, zB).forEach(z => dodaj(naziv, "korpus", [xL + 0.05, xR - 0.05, y0, yF - G.policaUvucena, z, z + D], vidne("+y")));
    const vrsta = opc.vrsta || "police", info = { sipke: [], fioke: [], police: 0 };
    let zGore = unutraB;
    if (opc.fiksnaPolica) { dodaj("polica (fiksna)", "korpus", [xa, xb, y0, yF - G.policaUvucena, opc.fiksnaPolica - D, opc.fiksnaPolica], vidne("+y")); police(xa, xb, opc.fiksnaPolica, unutraB); zGore = opc.fiksnaPolica - D; }
    if (opc.gornji) police(xa, xb, unutraA, zGore);
    else if (vrsta === "police" || vrsta === "tv") {
        if (W > G.srednjaVertikala) {
            const xm = W / 2;
            dodaj("srednja vertikala", "korpus", [xm - D / 2, xm + D / 2, y0, yF, unutraA, zGore], vidne("+y"));
            police(xa, xm - D / 2, unutraA, zGore); police(xm + D / 2, xb, unutraA, zGore);
        } else police(xa, xb, unutraA, zGore);
    } else {
        let zDno = unutraA;
        if (/fioke/.test(vrsta)) {                                    // fiokar: poseban korpus (ubacuje se naknadno), 100 mm uži od svetle širine korpusa (po 50 mm sa strane za šarke vrata)
            const n = Math.max(1, Math.min(6, opc.fioke || G.fioke)), fa = xa + G.fiokarUzi / 2, fb = xb - G.fiokarUzi / 2, Df = Dub - 2;
            const Hf = n * (G.fiokaFront + G.fiokaRazmak) + 2 * D, yf = y0 + Df;
            const fpa = sa ? fa + D : fa, fpb = sa ? fb - D : fb, kpf = sa ? vidne("+y") : vidne("+y", "-x", "+x");
            dodaj("podnica fiokara", "korpus", [fpa, fpb, y0, yf, zDno, zDno + D], kpf);
            dodaj("plafon fiokara", "korpus", [fpa, fpb, y0, yf, zDno + Hf - D, zDno + Hf], kpf);
            dodaj("bočna fiokara", "korpus", [fa, fa + D, y0, yf, sa ? zDno : zDno + D, sa ? zDno + Hf : zDno + Hf - D], vidne("+y"));
            dodaj("bočna fiokara", "korpus", [fb - D, fb, y0, yf, sa ? zDno : zDno + D, sa ? zDno + Hf : zDno + Hf - D], vidne("+y"));
            const wi = fb - fa - 2 * D, sirK = wi - 2.6, kl = [55, 50, 45, 40, 35, 30, 25].find(m => m <= Df - D - 1) || 25;   // najduži klizač, iza ostaje bar 10 mm
            for (let i = 0; i < n; i++) {
                const zf = zDno + D + G.fiokaZazor + i * (G.fiokaFront + G.fiokaRazmak), br = n - i;   // fioke se broje odozgo; front 2 mm iznad dna fiokara, 30 mm između frontova
                dodaj("front fioke", "front", [fa + D + G.fiokaZazor, fb - D - G.fiokaZazor, yf - D, yf, zf, zf + G.fiokaFront], svi4(KANTOVI.abs), br);   // front u fiokaru, u ravni sa njegovom prednjom ivicom, 2 mm zazor sa strane
                const yb = yf - D, vis = visinaStraniceFioke(G.fiokaFront), zk = zf + G.LES + 0.5, xk = fa + D + 1.3, xc = xk + sirK / 2, yc = yb - kl / 2;
                const kf = kutijaFioke(br, sirK, kl, vis), [, aPZ] = kf.delovi[0], [, aB] = kf.delovi[1], [nDna, aD, bD] = kf.dno;   // sklapanje i dno: Podešavanja izrade
                dodaj(`fioka ${br} – prednja/zadnja`, "korpus", [xc - aPZ / 2, xc + aPZ / 2, yb - D, yb, zk, zk + vis], vidne("+z"), br);
                dodaj(`fioka ${br} – prednja/zadnja`, "korpus", [xc - aPZ / 2, xc + aPZ / 2, yb - kl, yb - kl + D, zk, zk + vis], vidne("+z"), br);
                dodaj(`fioka ${br} – bočna`, "korpus", [xk, xk + D, yc - aB / 2, yc + aB / 2, zk, zk + vis], vidne("+z"), br);
                dodaj(`fioka ${br} – bočna`, "korpus", [xk + sirK - D, xk + sirK, yc - aB / 2, yc + aB / 2, zk, zk + vis], vidne("+z"), br);
                const zd = KONSTR.dnoFioke === "utor" ? zk + KONSTR.utorOd : zk - G.LES;
                dodaj(nDna, "hdf", [xc - aD / 2, xc + aD / 2, yc - bD / 2, yc + bD / 2, zd, zd + G.LES], {}, br);
                info.fioke.push({ klizac: kl * 10 });
            }
            // ploča iznad fiokara (komponenta): između bočnih, spreda u ravni sa bočnim, puna dubina bočne; kant samo napred
            dodaj("ploča iznad fiokara", "korpus", [xa, xb, y0, yF, zDno + Hf, zDno + Hf + D], vidne("+y"));
            zDno = zDno + Hf + D;
        }
        const saSipkom = vrsta === "sipka" || (vrsta === "sipka-fioke" && opc.sipka !== false);
        if (saSipkom) {
            const zSip = zGore - G.sipkaIspod, zPol = zGore - G.sipkaProstor;          // polica ispod prostora za vešanje
            info.sipke.push({ duzina: r2(xb - xa), z: r2(zSip) });
            if (zPol - D - zDno > 20) { dodaj("polica (ispod šipke)", "korpus", [xa, xb, y0, yF - G.policaUvucena, zPol - D, zPol], vidne("+y")); police(xa, xb, zDno, zPol - D); }
        } else police(xa, xb, zDno, zGore);
    }
    info.police = L.filter(d => /^polica$/.test(d.naziv)).length;
    return { delovi: L, info };
}

// ---------- Model po pločama (isti oblik kao model kuhinje: SketchUp, OpenCutList, krojna lista) ----------
export function modelGarderobera(plan, mat = {}, ceneKanta = {}) {
    const { klizni, H, T, Dub, yK, yF } = plan, D = G.D, elementi = [], o = plan.opcije;
    const vrataKorpusa = (k, s, L) => {                               // obična vrata: 2 mm u krug, ispred korpusa (zazor šarke 2 mm)
        const W = k.sirina, vis = s.h - 2 * G.zazorVrata, y = [yK + G.sarka, yK + G.sarka + D];
        if (k.slepi) {                                                // slepi ugao: fiksni front preko slepog dela, vrata na vidljivom
            const vid = W - k.slepo, nk = vid > G.jednoKrilo ? 2 : 1, wv = vid / nk - 2 * G.zazorVrata;
            L.push({ naziv: "slepi front (fiksni)", mat: "front", box: [vid, W, ...y, s.zOd + G.zazorVrata, s.zOd + G.zazorVrata + vis].map(r2), kant: svi4(KANTOVI.abs) });
            for (let i = 0; i < nk; i++) L.push({ naziv: "vrata", mat: "front", box: [i * vid / nk + G.zazorVrata, i * vid / nk + G.zazorVrata + wv, ...y, s.zOd + G.zazorVrata, s.zOd + G.zazorVrata + vis].map(r2), kant: svi4(KANTOVI.abs) });
            return;
        }
        const nk = W > G.jednoKrilo ? 2 : 1, wv = W / nk - 2 * G.zazorVrata;
        for (let i = 0; i < nk; i++) L.push({ naziv: "vrata", mat: "front", box: [i * W / nk + G.zazorVrata, i * W / nk + G.zazorVrata + wv, ...y, s.zOd + G.zazorVrata, s.zOd + G.zazorVrata + vis].map(r2), kant: svi4(KANTOVI.abs) });
    };
    for (const z of plan.zidovi) {
        for (const k of z.korpusi) {
            const L = [], info = { sipke: [], fioke: [], police: 0 };
            const DubK = k.klizna ? Dub - G.kliznoPlice : Dub;              // mešano: klizni korpus plići (mesto za šine ispred njega)
            for (const s of k.delovi) {
                const p = korpusPloce(k.sirina, DubK, s.zOd, s.h, { vrsta: s.deo === "gornji" ? null : k.vrsta, gornji: s.deo === "gornji", fiksnaPolica: s.fiksnaPolica, fioke: k.fioke, sipka: k.sipka });
                L.push(...p.delovi); info.sipke.push(...p.info.sipke); info.fioke.push(...p.info.fioke); info.police += p.info.police;
                if (!klizni && !k.klizna) vrataKorpusa(k, s, L);
            }
            if (k.vrsta === "tv" && k.delovi.length) {                    // TV niša: deko maske u krug i leđa, dezen frontova, do ravni vrata
                const zA = k.delovi[0].zOd + k.delovi[0].h, zB = k.delovi[1] ? k.delovi[1].zOd : T, W = k.sirina, yM = k.klizna ? yK - G.kliznoPlice : klizni ? yK : yF;
                L.push({ naziv: "deko maska niše (dno)", mat: "front", box: [0, W, 0, yM, zA, zA + D].map(r2), kant: { d1: KANTOVI.abs } },
                    { naziv: "deko maska niše (vrh)", mat: "front", box: [0, W, 0, yM, zB - D, zB].map(r2), kant: { d1: KANTOVI.abs } },
                    { naziv: "deko maska niše (bočna)", mat: "front", box: [0, D, 0, yM, zA + D, zB - D].map(r2), kant: { d1: KANTOVI.abs } },
                    { naziv: "deko maska niše (bočna)", mat: "front", box: [W - D, W, 0, yM, zA + D, zB - D].map(r2), kant: { d1: KANTOVI.abs } },
                    { naziv: "deko maska niše (leđa)", mat: "front", box: [D, W - D, 0, D, zA + D, zB - D].map(r2), kant: {} });
            }
            L.forEach(d => { const pr = d.mat === "front" ? k.pravacLica : d.mat === "korpus" && !d.fioka ? k.pravacKorpusa : null; if (pr) d.pravac = pr; });   // pravac dezena izabran klikom na korpus
            const naziv = k.slepi ? `Garderober – slepi ugaoni ${Math.round(k.sirina * 10)}` : `Garderober – ${(VRSTE_KORPUSA.find(([v]) => v === k.vrsta) || [, "korpus"])[1].toLowerCase()} ${Math.round(k.sirina * 10)}`;
            elementi.push({ naziv: naziv + (k.klizna ? " (klizna vrata)" : ""), zid: z.kljuc, x: k.x, sirina: k.sirina, delovi: L, kljuc: `${z.kljuc}:g:${k.i}`, info, vrsta: k.vrsta, nogice: k.sirina > 60 ? 6 : 4, visece: k.vrsta === "tv" && k.delovi.length > 1 });
        }
        // L ugaoni korpus: krak na zidu A do zida B, krak na zidu B (od dubine korpusa do 1000 mm); vrata pod 90°
        if (plan.ugaoL) {
            const jeA = z.poc !== "ugao", L = [], W = G.lKrak, x0 = jeA ? z.duzina - W : 0, info = { sipke: [], fioke: [], police: 0 };
            for (const s of (z.korpusi[0] || { delovi: [{ zOd: G.cokla, h: T - G.cokla, deo: "ceo" }] }).delovi) {
                const p = jeA ? korpusPloce(W, Dub, s.zOd, s.h, { vrsta: "police", gornji: s.deo === "gornji" })
                    : korpusPloce(W - yK, Dub, s.zOd, s.h, { vrsta: "police", gornji: s.deo === "gornji", bezLeve: true });
                if (!jeA) p.delovi.forEach(d => { d.box[0] = r2(d.box[0] + yK); d.box[1] = r2(d.box[1] + yK); });
                L.push(...p.delovi); info.police += p.info.police;
                const vis = s.h - 2 * G.zazorVrata, xa = jeA ? 0 : yF, xb = jeA ? W - yF : W;
                L.push({ naziv: "vrata (L ugao)", mat: "front", box: [xa + G.zazorVrata, xb - G.zazorVrata, yK + G.sarka, yK + G.sarka + D, s.zOd + G.zazorVrata, s.zOd + G.zazorVrata + vis].map(r2), kant: svi4(KANTOVI.abs) });
            }
            info.sipke.push({ duzina: r2(W - yK), z: T - D - G.sipkaIspod });
            elementi.push({ naziv: `Garderober – L ugaoni (krak ${z.kljuc})`, zid: z.kljuc, x: r2(x0), sirina: W, delovi: L, kljuc: `${z.kljuc}:L`, info, vrsta: "L", nogice: 6 });
        }
        // bočne deko lajsne / maske, gornja lajsna, cokla, donja lajsna (klizni), klizna krila, spoj ugla
        const L = [], dod = (naziv, m, b, kant) => L.push({ naziv, mat: m, box: b.map(r2), kant });
        const ks = z.korpusi.filter(k => !k.slepi), segs = z.segmenti || [];
        const bocna = (x, kl) => z => z === "vidna"
            ? dod("bočna deko maska", "front", [x, x + D, 0, yF + G.LES * 0, 0, H], svi4(KANTOVI.abs))
            : dod("bočna deko lajsna", "front", [x, x + D, yF - (kl ? 20 + G.mehanizam : G.bocnaLajsna), yF, 0, H], poDuzini);
        if (z.poc !== "ugao") bocna(G.zazorZid, klizni || !!(ks[0] && ks[0].klizna))(z.poc);
        if (z.kraj !== "ugao") bocna(z.duzina - G.zazorZid - D, klizni || !!(!z.slepi && ks.length && ks[ks.length - 1].klizna))(z.kraj);
        const sirL = klizni ? G.lajsnaGore + G.mehanizam : G.lajsnaGore, cF = yK - G.coklaUvucena;
        const pocL = z.poc === "ugao" ? (klizni ? r2(yF + D) : r2(yF - sirL)) : G.zazorZid + D, krajL = z.kraj === "ugao" ? z.duzina - yF : z.duzina - G.zazorZid - D;
        const komadi = (a, b, fn) => { const n = Math.max(1, Math.ceil((b - a) / G.komad - 1e-9)), k = (b - a) / n; for (let i = 0; i < n; i++) fn(a + i * k, i === n - 1 ? b : a + (i + 1) * k); };
        // opseg [a, b] podeljen na delove ispred kliznih rasponа (klizni = true) i ostale
        const poRasponima = (a, b) => { const tacke = [a, b, ...segs.flatMap(s => [s.x0, s.x1])].filter(v => v >= a && v <= b).sort((p, q) => p - q), out = [];
            for (let i = 0; i + 1 < tacke.length; i++) { const p = tacke[i], q = tacke[i + 1]; if (q - p < 0.05) continue; const m = (p + q) / 2; out.push([p, q, segs.some(s => m > s.x0 && m < s.x1)]); }
            return out.reduce((r, d) => { const l = r[r.length - 1]; if (l && l[2] === d[2] && Math.abs(l[1] - d[0]) < 0.05) l[1] = d[1]; else r.push([...d]); return r; }, []); };
        for (const [a, b, kl] of poRasponima(pocL, krajL)) { const s = kl ? G.lajsnaGore + G.mehanizam : sirL;
            komadi(a, b, (p, q) => dod(kl ? "gornja deko lajsna (šina)" : "gornja deko lajsna", "front", [p, q, yF - s, yF, H - D, H], poDuzini)); }
        const pocC = z.poc === "ugao" ? r2(cF - D) : G.zazorZid + D, krajC = z.kraj === "ugao" ? z.duzina - cF : z.duzina - G.zazorZid - D;
        const cFk = cF - G.kliznoPlice;                                   // cokla ispod kliznog korpusa (plići korpus)
        for (const [a, b, kl] of poRasponima(pocC, krajC)) komadi(a, b, (p, q) => dod("cokla", "front", kl ? [p, q, cFk - D, cFk, 0, G.cokla] : [p, q, cF - D, cF, 0, G.cokla], poDuzini));
        for (const s of segs) {                                          // mešano: donja šina, bočne lajsne uz obične korpuse, klizna krila
            const yKs = yK - G.kliznoPlice;
            dod("donja deko lajsna (šina)", "front", [s.x0, s.x1, yKs, yF, 0, D], poDuzini);
            if (s.levaLajsna) { dod("deko lajsna uz klizna vrata", "front", [s.x0, s.x0 + D, yKs, yF, D, H - D], poDuzini); if (s.x0 > pocC + 0.05) dod("cokla (prelaz)", "front", [s.x0, s.x0 + D, cFk, yKs, 0, G.cokla], {}); }
            if (s.desnaLajsna) { dod("deko lajsna uz klizna vrata", "front", [s.x1 - D, s.x1, yKs, yF, D, H - D], poDuzini); if (s.x1 < krajC - 0.05) dod("cokla (prelaz)", "front", [s.x1 - D, s.x1, cFk, yKs, 0, G.cokla], {}); }
            for (let i = 0; i < s.n; i++) {
                const x = s.od + i * (s.krilo - s.preklop) + G.kriloSir / 2, y = i % 2 ? yKs + 1 : yKs + 1 + D + 1.5;
                dod(`klizno krilo ${i + 1} (ispuna)`, "front", [x, x + s.sirina, y, y + D, D + G.kriloVis / 2, D + G.kriloVis / 2 + s.visina], svi4(KANTOVI.abs));
            }
        }
        if (klizni) {
            const pocD = z.poc === "ugao" ? r2(yF + D) : G.zazorZid + D, krajD = z.kraj === "ugao" ? z.duzina - yF : z.duzina - G.zazorZid - D;
            komadi(pocD, krajD, (a, b) => dod("donja deko lajsna (šina)", "front", [a, b, yK, yF, 0, D], poDuzini));
            const kz = z.klizna;
            for (let i = 0; i < kz.n; i++) {
                const x = kz.od + i * (kz.krilo - kz.preklop) + G.kriloSir / 2, y = i % 2 ? yK + 1 : yK + 1 + D + 1.5;
                dod(`klizno krilo ${i + 1} (ispuna)`, "front", [x, x + kz.sirina, y, y + D, D + G.kriloVis / 2, D + G.kriloVis / 2 + kz.visina], svi4(KANTOVI.abs));
            }
            if (z.poc === "ugao") dod("fiksna deko maska ugla", "front", [yF, yF + D, 0, yF, 0, H], poDuzini);
        } else if (z.poc === "ugao" && !plan.ugaoL) {
            dod("deko maska ugla (prednja)", "front", [yF, yF + G.razmakUgla, yK + G.sarka, yF, G.cokla, T], poDuzini);
            dod("rasponka ugla (zadnja)", "korpus", [yF, yF + G.razmakUgla, yK - D, yK, G.cokla, T], {});
        }
        elementi.push({ naziv: `Lajsne, maske i cokla – ${z.naziv}`, zid: z.kljuc, x: 0, sirina: z.duzina, delovi: L, kljuc: null });
    }
    const uloge = plan.L ? { A: "levo", B: "nazad" } : { A: "nazad" };
    const Wz = plan.L ? plan.zidovi[1].duzina : plan.zidovi[0].duzina;
    const zidovi = plan.zidovi.map(z => { const u = uloge[z.kljuc];
        return { kljuc: z.kljuc, naziv: z.naziv, uloga: u, duzina: z.duzina, pocetak: u === "levo" ? [0, z.duzina] : [0, 0], pravac: u === "levo" ? [0, -1] : [1, 0], normala: u === "levo" ? [1, 0] : [0, 1] }; });
    void Wz;
    const { materijali, kantovi } = materijaliIKantovi(elementi, { korpus: mat.korpus, front: mat.front, deko: mat.front, dekoGornji: mat.front, gornji: null, hdf: mat.hdf, kantKorpusa: mat.kantKorpusa || mat.korpus }, ceneKanta);
    return { format: "mist-kuhinja-model", verzija: 2, jedinica: "cm", vrsta: "garderober", zidovi, elementi, materijali, kantovi };
}

// ---------- Obračun: ploče (m² po materijalu, sa otpadom), kant po traci, okov ----------
export function obracunGarderobera(plan, model, mat, cene = {}, o = {}) {
    const st = [], nemaCene = [], dodaj = (grupa, naziv, kol, jed, cena, x) => { if (kol > 0) st.push({ grupa, naziv, kol: r2(kol), jed, cena, iznos: kol * cena, ...x }); };
    const m2 = {}, kant = {};
    for (const el of model.elementi) for (const d of el.delovi) {
        const [x0, x1, y0, y1, z0, z1] = d.box, dim = [x1 - x0, y1 - y0, z1 - z0].sort((a, b) => b - a);
        m2[d.mat] = (m2[d.mat] || 0) + dim[0] * dim[1] / 10000;
        for (const [s, v] of Object.entries(d.kant || {})) if (v) kant[v] = (kant[v] || 0) + (s[0] === "d" ? dim[0] : dim[1]) / 100;
    }
    const naziv = { korpus: "Korpus", front: "Frontovi, maske, lajsne i cokla", hdf: "Leđa i dno fioka" };
    for (const [k, v] of Object.entries(m2)) { const d = mat[k]; if (!d) continue; dodaj("Ploče", `${naziv[k] || k}: ${d.n}`, v * (1 + OTPAD), "m²", d.c, { sifra: d.s }); }
    const KN = o.kant || {};
    for (const [ime, m] of Object.entries(kant)) { const c = /\bPVC\b/i.test(ime) ? (KN.pvc || 100) : (KN.abs || 200); dodaj("Kant", ime, m, "m", c); }
    // okov
    const okov = new Map(), plus = (art, kol, jed = "kom") => { if (kol > 0) { const r = okov.get(art) || { kol: 0, jed }; r.kol += kol; okov.set(art, r); } };
    const korpusi = model.elementi.filter(e => e.kljuc), vrata = model.elementi.flatMap(e => e.delovi.filter(d => /^vrata/.test(d.naziv)));
    for (const v of vrata) { const vis = v.box[5] - v.box[4]; const n = vis <= 100 ? 2 : vis <= 160 ? 3 : vis <= 220 ? 4 : 5; plus("Klap šarka ravna", n); plus("Šraf 4x18", n * 4); if (o.rucice === false) plus("Push sistem za vrata", 1); else { plus("Ručica", 1); plus("Šraf za ručicu", 2); } }   // push (bez ručica): izbor korisnika
    for (const e of korpusi) {
        if (e.visece) { plus("Nosač viseći", 2); plus("Šraf 6x80", 2); plus("DuoPower tipla 10×80", 2); }
        plus("Nogica PVC 100mm", e.nogice || 4); plus("Šnale za coklu", 2);
        plus("Šraf 4x50", e.delovi.filter(d => /^(podnica|plafon)/.test(d.naziv)).length * 4 + e.delovi.filter(d => /vertikala/.test(d.naziv)).length * 4);
        plus("Pinovi za police", e.delovi.filter(d => /^polica$/.test(d.naziv)).length * 4);
        for (const s of e.info?.sipke || []) { plus("Garderoberna šipka (po m)", Math.ceil(s.duzina) / 100, "m"); plus("Nosač garderoberne šipke", 2); }
        for (const f of e.info?.fioke || []) { plus(`Klizač ${f.klizac} mm (po paru)`, 1, "par"); plus("Šraf 4x30", 8); }
    }
    for (const z of plan.zidovi) for (const k of kliznaZida(z)) {
        plus("Gornja šina 1m", Math.ceil(k.span / 100), "kom"); plus("Donja šina 1m", Math.ceil(k.span / 100), "kom");
        plus("Vertikalna lajsna za vrata 2,7m", 2 * k.n); plus("Usporivači", k.n);
    }
    for (const [art, kol] of Object.entries(o.okovIzmene || {})) { const r = okov.get(art); if (r) { r.kol = Math.max(0, Number(kol) || 0); r.rucno = true; } }
    for (const x of o.dodatniOkov || []) { if (!x || !x.artikal || !(Number(x.kol) > 0)) continue; const r = okov.get(x.artikal) || { kol: 0, jed: x.jed || "kom" }; r.kol += Number(x.kol); r.rucno = true; okov.set(x.artikal, r); }
    for (const [art, r] of okov) { const c = cene[art]; if (c == null) { nemaCene.push(art); continue; } if (r.kol > 0) st.push({ grupa: "Okov", naziv: (o.naziviArtikala || {})[art] || art, artikal: art, kol: r2(r.kol), jed: r.jed, cena: c, iznos: r.kol * c, rucno: !!r.rucno }); }
    if (o.tableZa && !o.table) try { o = { ...o, table: o.tableZa(krojnaLista(model), Object.values(mat).filter(x => x && x.s), {}, { podela: o.podela, uracunaj: !!o.uracunajVelike }) }; } catch (e) { console.error(e); }
    const { materijal, procenat, izrada, km, prevoz, dodatno, izradaProjekta, ukupno, kurs, uv, fin } = zavrsiObracun(st, o);
    const napomeneIzrade = plan.zidovi.flatMap(z => kliznaZida(z).map(k => `Klizna vrata (${z.naziv}${k.prvi != null ? `, korpus ${k.prvi + 1}${k.poslednji > k.prvi ? "–" + (k.poslednji + 1) : ""}` : ""}): ${k.n} krila po ${Math.round(k.krilo * 10)} mm (preklop ${Math.round(k.preklop * 10)} mm), ispuna ${Math.round(k.sirina * 10)} × ${Math.round(k.visina * 10)} mm.` + (k.upozorenje ? ` ⚠ ${k.upozorenje}` : "")));
    if (plan.mesano) napomeneIzrade.push(`Mešana vrata: korpusi sa kliznim vratima su ${G.kliznoPlice * 10} mm plići (dubina ${Math.round((plan.Dub - G.kliznoPlice) * 10)} mm), da bi klizna krila i obična vrata bila u istoj ravni.`);
    return { stavke: st, nemaCene, uredjaji: [], napomeneIzrade, materijal, procenat, izrada, km, prevoz, dodatno, izradaProjekta, ukupno, kurs, ukupnoEur: kurs ? ukupno / kurs : null, fin,
        uvecanje: uv * 100, raspon: [Math.round(ukupno * 0.95 / 1000) * 1000, Math.round(ukupno * 1.15 / 1000) * 1000], table: o.table || [] };
}

// ---------- Crtež spreda (po zidu): korpusi, police, fioke, šipke; vrata kao obris (ili popunjena) ----------
export function crtajGarderober(plan, model, { saVratima = false, boje = {}, naKlik = null, izabran = null, mereElemenata = false } = {}) {   // naKlik(zid, i): izbor korpusa klikom u nacrtu spreda
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg");
    const el = (tag, a, txt) => { const x = document.createElementNS(NS, tag); for (const k in a) x.setAttribute(k, a[k]); if (txt != null) x.textContent = txt; s.append(x); return x; };
    const razmak = 30, sir = plan.zidovi.reduce((a, z) => a + z.duzina, 0) + razmak * (plan.zidovi.length - 1), H = plan.H + G.visinaOduzmi;
    const dodH = mereElemenata ? 22 : 0;                                   // PDF montaže: ispod svakog korpusa oznaka i mere š × v (mm)
    s.setAttribute("viewBox", `-10 -14 ${sir + 20} ${H + 50 + dodH}`); s.setAttribute("class", "crtez-garderobera");
    const fr = boje.front || "#d9c4a0", ko = boje.korpus || "#f4f1ec";
    el("rect", { x: -10, y: -14, width: sir + 20, height: H + 50 + dodH, fill: "#fbfaf7" });   // papir (čitljivo i na tamnoj temi)
    let ox = 0;
    for (const z of plan.zidovi) {
        const Y = v => H - v;
        el("rect", { x: ox, y: Y(H), width: z.duzina, height: H, fill: "#eee", stroke: "#bbb", "stroke-width": 0.4 });
        el("text", { x: ox + z.duzina / 2, y: -4, "text-anchor": "middle", "font-size": 7, fill: "#555" }, `${z.naziv} · ${Math.round(z.duzina * 10)} mm`);
        const deli = model.elementi.filter(e => e.zid === z.kljuc).flatMap(e => e.delovi.map(d => ({ d, x: e.x })));
        deli.sort((a, b) => a.d.box[3] - b.d.box[3]);
        for (const { d, x } of deli) {
            const [x0, x1, , , z0, z1] = d.box, jeVrata = /^vrata|klizno|slepi front|^front fioke/.test(d.naziv);   // svi frontovi (i fioka): bez frontova se vidi samo obris
            if (d.mat === "hdf" && !/leđa/.test(d.naziv)) continue;
            if (jeVrata && !saVratima) { el("rect", { x: ox + x + x0, y: Y(z1), width: x1 - x0, height: z1 - z0, fill: "none", stroke: "#7a5a32", "stroke-width": 0.5, "stroke-dasharray": "3 2" }); continue; }
            const boja = d.mat === "front" ? fr : d.mat === "hdf" ? "#e8e2d8" : ko;
            el("rect", { x: ox + x + x0, y: Y(z1), width: x1 - x0, height: z1 - z0, fill: boja, stroke: "#5a4a3a", "stroke-width": 0.3 });
            if (jeVrata && /^vrata/.test(d.naziv)) {                       // ručica: uz ivicu koja se otvara (ka sredini korpusa)
                const sred = deli.filter(o => o.x === x && /^vrata/.test(o.d.naziv) && o.d.box[4] === z0).length > 1, el0 = model.elementi.find(e => e.zid === z.kljuc && e.x === x);
                const desno = sred ? (x0 + x1) / 2 < (el0 ? el0.sirina / 2 : 0) : true, xr = ox + x + (desno ? x1 - 3 : x0 + 3);
                const zc = z0 > 150 ? z0 + 12 : Math.min(z1 - 12, Math.max(z0 + 12, 110)), dz = Math.min(10, (z1 - z0) / 4);
                el("line", { x1: xr, x2: xr, y1: Y(zc + dz), y2: Y(zc - dz), stroke: "#3a3530", "stroke-width": 1.2, "stroke-linecap": "round" });
            }
        }
        if (!saVratima) for (const e of model.elementi.filter(e => e.zid === z.kljuc && e.info)) for (const sp of e.info.sipke) {
            el("line", { x1: ox + e.x + 3, x2: ox + e.x + e.sirina - 3, y1: Y(sp.z), y2: Y(sp.z), stroke: "#666", "stroke-width": 1.4, "stroke-linecap": "round" });
        }
        if (mereElemenata) z.korpusi.forEach((k, j) => { const x0 = ox + k.x + 0.6, x1 = ox + k.x + k.sirina - 0.6, yy = H + 6, kz = "#d2322d";
            const el0 = model.elementi.find(e => e.zid === z.kljuc && e.x === k.x), v = el0 ? Math.max(...el0.delovi.filter(d => d.box && d.mat !== "hdf").map(d => d.box[5])) : plan.H;
            el("line", { x1: x0, x2: x1, y1: yy, y2: yy, stroke: kz, "stroke-width": 0.4 }); [x0, x1].forEach(x => el("line", { x1: x, x2: x, y1: yy - 2, y2: yy + 2, stroke: kz, "stroke-width": 0.4 }));
            el("text", { x: (x0 + x1) / 2, y: yy + 9, "text-anchor": "middle", "font-size": Math.min(6.5, k.sirina / 5), "font-weight": 700, fill: kz }, `${plan.zidovi.length > 1 ? z.kljuc : ""}${j + 1}` + (k.klizna ? " ↔" : ""));
            el("text", { x: (x0 + x1) / 2, y: yy + 17, "text-anchor": "middle", "font-size": Math.min(5.5, k.sirina / 6.5), fill: kz }, `${Math.round(k.sirina * 10)}×${Math.round(v * 10)}`); });
        else for (const k of z.korpusi) el("text", { x: ox + k.x + k.sirina / 2, y: H + 12, "text-anchor": "middle", "font-size": 6, fill: "#333" }, String(Math.round(k.sirina * 10)) + (k.klizna ? " ↔" : ""));   // ↔ = korpus sa kliznim vratima
        if (naKlik) for (const k of z.korpusi) { const r = el("rect", { x: ox + k.x, y: 0, width: k.sirina, height: H, fill: "transparent", stroke: izabran === z.kljuc + ":" + k.i ? "#c0392b" : "none", "stroke-width": 1.5, style: "cursor:pointer" }); const zk = z.kljuc; r.addEventListener("click", () => naKlik(zk, k.i)); }
        ox += z.duzina + razmak;
    }
    return s;
}
