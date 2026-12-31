// Okov po elementu – PRENETO IZ SketchUp dodatka (sketchup-dodatak/mist_elementi/dialog.html: ARTIKLI, okovOsnovni, okovElementa).
// Od 2.7.0 pravila se vode OVDE (izbor korisnika 24.12.): ista za kuhinju, garderober, TV set i projekte iz SketchUp-a.
// Opšta pravila (⚙ Pravila okova → Opšta pravila); visine u mm. Šarke po visini vrata; šnale: osnova za prvi metar cokle + po jedna za svaki sledeći (započeti) metar.
import { nacinOkova, GEROVANJE, sipkeProfila, opisSipki } from "./hvat.js";
import { mehanizamZice, dekoPolica, stubAspiratora, policeAspiratora } from "./plan.js";
export const GRUPE_OPSTIH = [
    ["Šarke", [["sarke2", 1000, "2 šarke: vrata do (mm)"], ["sarke3", 1600, "3 šarke: vrata do (mm)"], ["sarke4", 2200, "4 šarke: vrata do (mm), više = 5"], ["s164sarka", 4, "Šrafova 3,5×16 po šarki"]]],
    ["Cokla i nogice", [["snaleOsnova", 2, "Šnala po cokli (do 1 m)"], ["snalePoMetru", 1, "Šnala za svaki sledeći metar"], ["nogice", 4, "Nogica po korpusu"], ["nogiceSrednje", 2, "Dodatnih nogica: garderober i slepi ugao širi od 600 mm"], ["s418nogica", 4, "Šrafova 4×18 po nogici"]]],
    ["Korpus i fioke", [["s450", 14, "Vijaka za spajanje po korpusu"], ["s430", 4, "Šrafova 4×30 po korpusu"], ["s450vertikala", 4, "Šrafova 4×50 po srednjoj vertikali"], ["s430fioka", 11, "Šrafova 4×30 po fioci"], ["s450fioka", 0, "Šrafova 4×50 po fioci"], ["s164klizac", 6, "Šrafova 3,5×16 po paru klizača"], ["pinovi", 4, "Pinova po polici"], ["srucica", 2, "Šrafova po ručici"]]],
    ["Viseći, klapne i šipka", [["nosaci", 2, "Nosača, tipli i šrafova 6×80 po visećem"], ["amortizer", 2, "Gasnih amortizera po klapni"], ["granicaAmort", 600, "Amortizer 60N do širine (mm), šire 80N"], ["barski", 2, "Barskih amortizera po klapni na dole"], ["sipkaNosac", 2, "Nosača po garderobnoj šipki"], ["s418sipka", 2, "Šrafova 4×18 po nosaču šipke"]]],
    ["Učvršćivanje na zid", [["vinkle", 2, "Vinkli po visokom korpusu (preko 1,5 m i stub)"], ["vinklaZid", 1, "Šrafova 6×80 i tipli po vinkli"], ["vinkla418", 2, "Šrafova 4×18 po vinkli"], ["tvRazmak", 600, "TV set: šraf 6×80 i tipla na svakih (mm)"]]],
    ["Obloga, deko maske, radna ploča i LED", [["kitM2", 2, "Montaž kit: jedan na (m²) obloge zida"], ["letvicaRazmak", 500, "Letvice i lamele: šraf 4×30 na svakih (mm)"], ["maska", 4, "Šrafova 4×30 po deko maski i deko lajsni (do 1 m)"], ["maskaMetar", 2, "Šrafova 4×30 za svaki sledeći metar deko maske"], ["radnaMetar", 6, "Šrafova 4×30 po metru radne ploče"], ["tLajsna", 1, "T lajsni po spoju radne ploče (ugao ili nastavak)"]]],
    ["LED rasveta", [["ledKabal", 5, "Kabla za LED po projektu (m)"], ["ledWm", 10, "Snaga LED trake (W po metru)"], ["ledRezerva", 20, "Rezerva napajanja (%)"]]]
];   // [grupa, [[ključ, ugrađena vrednost, opis]]]
export const OPSTA_PRAVILA = Object.fromEntries(GRUPE_OPSTIH.flatMap(([, l]) => l.map(([k, v]) => [k, v])));
export const OP = { ...OPSTA_PRAVILA };
export function postaviOpsta(x) { Object.assign(OP, OPSTA_PRAVILA); for (const [k, v] of Object.entries(x || {})) if (k in OP && v !== "" && Number(v) >= 0) OP[k] = Number(v); }
export const brojSarki = H => { const mm = Math.round(H * 10); return mm <= OP.sarke2 ? 2 : mm <= OP.sarke3 ? 3 : mm <= OP.sarke4 ? 4 : 5; };   // H u cm
export const snaleCokle = L => L > 0 ? OP.snaleOsnova + OP.snalePoMetru * Math.max(0, Math.ceil(Math.round(L * 10) / 1000) - 1) : 0;       // L = dužina jedne cokle u cm
const ARTIKLI = {
    sarke: ["Klap šarka ravna", "GTV Klap šarka RAVNA sa usporivačem (soft close)", "kom"],
    slepi: ["Klap šarka slepi ugao", "GTV Klap šarka SLEPI UGAO sa usporivačem (soft close)", "kom"],
    pinovi: ["Pinovi za police", "Fah nosač police F5 (metal/plastika)", "kom"],
    rucice: ["Ručica", "Nameštajska ručica za kuhinjski element, proveriti model i razmak rupa", "kom"],
    rucMasukopana: ["Ručica za mašinu – ukopavajuća", "Ukopavajuća ručica za deko masku mašine za sudove", "kom"],
    rucMaspreko: ["Ručica za mašinu – preko ivice", "Ručica preko ivice fronta za deko masku mašine za sudove, šrafi se otpozadi", "kom"],
    srucica: ["Šraf za ručicu", "Spojni šraf za nameštaj i ručicu, proveriti dužinu", "kom"],
    push: ["Push sistem za vrata", "Häfele push, utapajući, za vrata bez ručica", "kom"],
    kucicaPush: ["Kućica za push", "Häfele kućica za push, šrafi se u korpus pa se push ne utapa", "kom"],
    nogice: ["Nogica PVC 100mm", "PVC podesiva nogica za kuhinjski element 100 mm", "kom"],
    nosaci: ["Nosač viseći", "Metalni zidni nosač za viseći kuhinjski element", "kom"],
    tipl1080: ["DuoPower tipla 10×80", "TIPL DuoPower tipla 10×80 mm", "kom"],
    s680: ["Šraf 6x80", "Šraf 6×80 mm za tiplu, pocinkovan", "kom"], // za DuoPower tiple – 6×80 (ne 5×80)
    s164: ["Šraf 3,5x16", "Šraf za ivericu 3,5×16 mm, pocinkovan", "kom"], // 4×16 ne postoji – koristi se 3,5×16
    s418: ["Šraf 4x18", "Šraf za ivericu 4×18 mm, pocinkovan", "kom"],
    s430: ["Šraf 4x30", "Šraf za ivericu 4×30 mm, pocinkovan", "kom"],
    s450: ["Šraf 4x50", "Šraf za ivericu 4×50 mm, pocinkovan", "kom"],
    silikon: ["Silikon sanitarni", "Sanitarni silikon protiv buđi, patrona 280–300 ml", "patrona"],
    sudopera: ["Sudopera", "Kuhinjska sudopera, proveriti dimenzije, materijal i broj korita", "kom"],
    kanta: ["Kanta za đubre", "Ugradna kanta za đubre Green-line Slide 12 l, u korpusu sudopere", "kom"],
    zica: ["Žičana korpa za korpus", "Žičana izvlačna korpa za kuhinjski element", "kom"], // + širina elementa (npr. „15 cm“)
    amortizer60: ["Amortizer 60N", "Gasni amortizer za podizna vrata 60 N", "kom"],
    amortizer80: ["Amortizer 80N", "Gasni amortizer za podizna vrata 80 N", "kom"],
    aspirator: ["Aspirator PIO 650 2MIX", "Aspirator PIO 650 2MIX", "kom"],
    crevo: ["Crevo za aspirator", "Crevo za aspirator F120, 1,5 m", "kom"],
    reducir: ["Reducir za crevo aspiratora", "Reducir za crevo aspiratora", "kom"],
    snale: ["Šnale za coklu", "Šnala (štipaljka) za coklu, na nogicu", "kom"],
    ledM: ["LED traka (po m)", "LED traka 12 V, cena po metru", "m"],
    ledProfil: ["LED profil (po m)", "Aluminijumski LED profil za nameštaj, cena po metru", "m"],
    ledNapajanje: ["LED napajanje 12V", "LED napajanje 12 V, proveriti snagu u W", "kom"],
    ledDaljinski: ["Daljinska kontrola LED", "LED dimer DC12–24 V", "kom"],
    kit: ["Montaž kit", "Montaž kit (montažni lepak), kartuša", "kom"],
    vinkla: ["Vinkla", "Vinkla za učvršćivanje visokog korpusa uz zid", "kom"],
    tLajsna: ["T lajsna za radnu ploču", "T lajsna za spoj radne ploče", "kom"],
    ledKabal: ["Kabal za LED 2x0.35 (po m)", "Kabal za LED 2×0,35, po metru", "m"],
    vfKlizac: ["Klizač vertikalne fioke", "Klizač za vertikalnu izvlačnu fioku (2 na dnu + bočni na 100, 500, 900 … mm)", "kom"]
};
let rucice = true; // „Frontovi imaju ručice“ (pamti se u modelu, ide u fajl, aplikacija ga preuzima)

// Donji element sa rernom: rerna + fioka ispod nje (klizač 500), bez šarki. U visokaru rerna nema fioku, a vrata imaju šarke.
const donjiTip = e => e.tip === "DONJI" || e.tip === "KUHINJA";
const rernaSaFiokom = e => !!e.rerna && donjiTip(e);
// Fioke za obračun: fioka ispod rerne se ne broji posebno – aplikacija je dodaje uz „Ugradna rerna“ (klizač 500).
const fiokeZaObracun = e => Math.max(0, Math.round(Number(e.drawerCount) || 0) - (rernaSaFiokom(e) && Number(e.drawerCount) > 0 ? 1 : 0));

// Jačina amortizera po širini fronta klapne: do 60 cm = 60 N, šire = 80 N (ista granica i u aplikaciji).
const amortizerSnaga = e => ((Number(e.sirina) || 0) / Math.max(1, Math.round(Number(e.frontCount) || 0))) > OP.granicaAmort / 10 ? 80 : 60;

// Spisak okova za element sa ručnim izmenama iz prozora „Okov“ (okovIzmene: { artikal: količina za 1 kom, 0 = isključeno }).
function okovElementa(e) {
    const k = Math.max(1, Math.round(Number(e.kol) || 1));
    const iz = e.okovIzmene || (e.rucno && e.rucno.okovIzmene) || {};
    return okovOsnovni(e).map(o => (o.artikal in iz) ? { ...o, kol: Math.round(Number(iz[o.artikal]) * k * 100) / 100, izmenjeno: true } : o)
        .filter(o => o.kol > 0);
}

// Spisak okova po pravilima (ukupno za količinu kol): [{ artikal, naziv, kol, jedinica }]
function okovOsnovni(e) {
    const nacin = nacinOkova(e, rucice);                            // ručica | push | nista (gola: hvata se za lajsnu)
    const k = Math.max(1, Math.round(Number(e.kol) || 1));
    const fr = Math.round(Number(e.frontCount) || 0), fi = fiokeZaObracun(e), po = Math.round(Number(e.shelfCount) || 0);
    const fioke = fi + (rernaSaFiokom(e) ? 1 : 0);
    const L = [];
    const dodaj = (kljuc, n, zaokruzi = true) => {
        if (!(n > 0)) return;
        const [artikal, naziv, jedinica] = ARTIKLI[kljuc];
        L.push({ artikal, naziv, kol: zaokruzi ? Math.ceil(n - 1e-9) : Math.round(n * 100) / 100, jedinica });
    };
    // Mašina za sudove: samo front (bez elementa) – ručica sa 2 šrafa, ako kuhinja ima ručice.
    if (e.masina) {
        if (nacin === "rucica") { dodaj("rucice", fr * k); dodaj("srucica", fr * OP.srucica * k); }
        else if (e.rucMas) { dodaj("rucMas" + e.rucMas, fr * k); if (e.rucMas === "preko") dodaj("s164", OP.srucica * fr * k); }   // push sistem: ručicu ima samo mašina
        return L;
    }
    // Vertikalna fioka: 2 klizača na dnu + bočni na 100, 500, 900 … mm od dna fioke (Hf = H − 62 mm); front ide sa fiokom (1 ručica)
    if (e.vertFioka) {
        const Hf = (Number(e.visina) || 0) - 6.2, bocni = Hf > 15 ? Math.floor((Hf - 15) / 40) + 1 : 0;
        dodaj("vfKlizac", (2 + bocni) * k);
        if (nacin === "rucica") { dodaj("rucice", k); dodaj("srucica", OP.srucica * k); } else if (nacin === "push") dodaj("push", k);
        if (e.odPoda) { dodaj("nogice", OP.nogice * k); dodaj("s418", OP.nogice * OP.s418nogica * k); }      // od poda: sopstvene nogice
        dodaj("s450", (OP.s450 + OP.s450fioka) * k); dodaj("s430", (OP.s430 + OP.s430fioka) * k); dodaj("s164", (2 + bocni) * OP.s164klizac * k);
        return L;
    }
    const kliz = {};
    if (fi > 0) kliz[Number(e.klizac) || 500] = fi * k;
    if (rernaSaFiokom(e)) kliz[500] = (kliz[500] || 0) + k;

    // Šarke po visini vrata (e.sarki: zbir za element iz mera frontova, obracun.js); frontovi na slepom uglu dobijaju šarke za slepi ugao, ostali ravne.
    // Element sa žicom, i donji element sa rernom, nema šarke.
    let sarki = 0; // ukupno šarki (ravne + slepi ugao) za 1 element
    if (!e.zica && !rernaSaFiokom(e)) {
        const n = e.klapna ? 2 : fr ? (e.sarki ?? fr * brojSarki(Number(e.visina) || 0)) / fr : 0, sl = e.ugaoL ? 0 : Math.min(fr, Math.round(Number(e.slepiUgao) || 0));   // L ugaoni: obična vrata
        dodaj("sarke", (fr - sl) * n * k);
        dodaj("slepi", sl * n * k);
        sarki = fr * n;
    }
    Object.keys(kliz).sort((a, b) => a - b).forEach(d => L.push({ artikal: "Klizač " + d + " mm (po paru)", naziv: "GTV klizač za fioku sa usporivačem " + d + " mm, par", kol: kliz[d], jedinica: "par" }));
    const dp = dekoPolica(e), st = stubAspiratora(e); if (dp) dodaj("s450", (3 + 4 * dp.n) * k); else dodaj("pinovi", (st ? st.n : e.aspirator ? Math.round(Number(policeAspiratora(e)) || 0) : po) * OP.pinovi * k); if (st) dodaj("s450", 10 * k);   // stub: prednja ploča kroz bočne 6, stub za podnicu i vrh 4.   // deko polica aspiratora: police i vertikala se šrafe otpozadi
    if (nacin === "rucica") { dodaj("rucice", (fr + fioke) * k); dodaj("srucica", (fr + fioke) * OP.srucica * k); }
    else if (nacin === "push") dodaj("push", (fr + fioke) * k);
    if (e.ugaoLKrak) { dodaj("s164", sarki * OP.s164sarka * k); if (e.led) { const m = (Number(e.ledM) || 0) * k; dodaj("ledM", m, false); dodaj("ledProfil", m, false); } return L; }   // drugi krak L ugaonog: samo okov vrata, korpus je već uračunat
    if (e.tip === "DONJI" || e.tip === "KUHINJA") { const ng = OP.nogice + (e.ugaoL ? 2 : Number(e.slepiUgao) && Number(e.sirina) > 60 ? OP.nogiceSrednje : 0); dodaj("nogice", ng * k); dodaj("s418", ng * OP.s418nogica * k); } // slepi korpus širi od 60 cm: + 2 srednje nogice // 4 nogice, po 4 šrafa 4×18
    if (e.tip === "PLAKAR" && (!e.uStubu || e.frizDeo || e.vitrinaDeo) && !e.deko) { dodaj("nogice", OP.nogice * k); dodaj("s418", OP.nogice * OP.s418nogica * k); }   // visokar i ugradni frižider stoje na nogicama
    if ((e.tip === "GORNJI" && !e.uStubu) || e.aspirator) { for (const q of ["nosaci", "tipl1080", "s680"]) dodaj(q, OP.nosaci * k); }
    if (e.aspirator) { dodaj("aspirator", k); dodaj("crevo", k); dodaj("reducir", k); }
    if (e.zica) {
        dodaj("zica", k);
        L[L.length - 1].naziv += " " + mehanizamZice(e.sirina) + " cm"; // mera žice: korpus sme da bude širi, do sledeće mere
    }
    if (e.hasSink) { dodaj("sudopera", k); dodaj("silikon", k); }
    if (e.kanta) dodaj("kanta", k); // standard uz sudoperu (24.12.), može da se isključi u ⚙ Raspored
    // Gasni amortizeri: uvek u paru – 2 po klapni; front do 60 cm = 60 N, širi = 80 N.
    if (e.amortizer) {
        const klapni = Math.max(1, fr);
        dodaj(amortizerSnaga(e) === 80 ? "amortizer80" : "amortizer60", OP.amortizer * klapni * k);
    }
    if (e.led) {
        const m = (Number(e.ledM) || 0) * k;
        dodaj("ledM", m, false); dodaj("ledProfil", m, false); // napajanje i daljinski: jednom za celu kuhinju (zbir ispod tabele)
    }
    // Šrafovi: 4×50 – 14 po elementu (spajanje stranica); 4×30 – 4 po elementu (spajanje elemenata)
    // + po fioci 8 + 3 za vezivanje fronta; 3,5×16 – 4 po šarki + 6 po paru klizača (3 po klizaču).
    dodaj("s450", (OP.s450 + fioke * OP.s450fioka) * k);
    dodaj("s430", (OP.s430 + fioke * OP.s430fioka) * k);
    dodaj("s164", (sarki * OP.s164sarka + fioke * OP.s164klizac) * k);
    return L;
}


let najRadna = 408;                                                   // iskoristiva dužina radne ploče (cm); duži komad se nastavlja
export function postaviNajRadnu(cm) { najRadna = cm > 50 ? cm : 408; }
// Montaža i učvršćivanje (izbor korisnika 24.12.): računa se iz spiska delova, ista funkcija za kuhinju, garderober, TV set i uvučene projekte.
// delovi: [{ naziv, element, duzina, sirina, kol }] u cm. Vraća [{ artikal, naziv, kol, jed }].
export function okovMontaze(delovi) {
    const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase(), r = { kit: 0, s430: 0, s418: 0, s680: 0, vinkla: 0, radna: 0 }, zidoviRadne = new Set(); let nastavaka = 0;
    const naSvakih = (L, mm) => (mm > 0 ? Math.ceil(L * 10 / mm - 0.01) : 0);
    for (const d of delovi || []) {
        const n = norm(d.naziv), el = norm(d.element), kol = Number(d.kol) || 1, L = Math.max(Number(d.duzina) || 0, Number(d.sirina) || 0), W = Math.min(Number(d.duzina) || 0, Number(d.sirina) || 0), m2 = L * W / 10000 * kol;
        if (/^obloga zida|^podloga lamela/.test(n) || /^obloga zida/.test(el) && /^(podloga|ploca)/.test(n)) r.kit += m2;                       // lepi se na zid ili pločice
        else if (/^(letvica|lamela)/.test(n)) r.s430 += Math.max(OP.letvicaRazmak > 0 ? 2 : 0, naSvakih(L, OP.letvicaRazmak)) * kol;             // na podlogu, sa zadnje strane
        else if (/montazna letva|^zidna maska/.test(n) || /^tv polica/.test(el) && /^ledja|^leda/.test(n)) r.s680 += (OP.tvRazmak > 0 ? (naSvakih(L, OP.tvRazmak) + 1) * (W > 60 ? 2 : 1) : 0) * kol;   // široka maska: dva reda
        else if (/mask|deko lajsna/.test(n) && !/^(gola|gero) /.test(n) && !/maskica|maska iza|zadnja|\(sina\)|front/.test(n.replace("dezen fronta", ""))) r.s430 += (OP.maska + OP.maskaMetar * Math.max(0, Math.ceil(L / 100 - 0.001) - 1)) * kol;
        else if (/radna/.test(n) && !/lajsn/.test(n)) { r.radna += L * kol; nastavaka += Math.max(0, Math.ceil((L - 0.051) / najRadna) - 1) * kol; const z = el.match(/(levi|desni|ceoni) zid/); if (z) zidoviRadne.add(z[1]); }
        else if (/stranica|^bocna/.test(n) && !/fiok|lajsn|^vf |rama/.test(n) && !/^tv /.test(el) && (L >= 150 || /^stub . gornji/.test(el))) r.vinkla += OP.vinkle / 2 * kol;   // dve stranice = jedan korpus
    }
    const v = Math.ceil(r.vinkla - 1e-9); r.s680 += v * OP.vinklaZid; r.s418 += v * OP.vinkla418; r.s430 += Math.ceil(r.radna / 100 * OP.radnaMetar - 0.01);
    return [["kit", OP.kitM2 > 0 ? Math.ceil(r.kit / OP.kitM2 - 0.001) : 0], ["vinkla", v], ["s680", r.s680], ["tipl1080", r.s680], ["s418", r.s418], ["s430", r.s430], ["tLajsna", (Math.max(0, zidoviRadne.size - 1) + nastavaka) * OP.tLajsna]]
        .filter(([, k]) => k > 0).map(([k, kol]) => ({ artikal: ARTIKLI[k][0], naziv: ARTIKLI[k][1], kol, jed: ARTIKLI[k][2] }));
}
// Diht lajsna za radnu ploču (izbor korisnika 24.12.): zadnja ivica + obe bočne strane svakog komada; samo za radnu ploču kuhinje (ne šank, sto, garderober ni TV set); u uglu se dva komada radne ploče sastavljaju, pa ta jedna strana nema lajsnu. Vraća cm.
export const DIHT_SIPKA = 400;
export function dihtDuzina(delovi) {
    const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), l = (delovi || []).filter(d => { const n = norm(d.naziv); return /radna/.test(n) && !/lajsn/.test(n) && !/\b(sank|ostrvo|bar|pult|tv|garderober|sto)\b|pisaci/.test(n + " " + norm(d.element)); }), zidovi = new Set(); let uk = 0, W0 = 0;
    for (const d of l) { const L = Math.max(d.duzina, d.sirina), W = Math.min(d.duzina, d.sirina), z = norm(d.element).match(/(levi|desni|ceoni) zid/); uk += (L + 2 * W) * (Number(d.kol) || 1); W0 = Math.max(W0, W); if (z) zidovi.add(z[1]); }
    return Math.max(0, uk - Math.max(0, zidovi.size - 1) * W0);
}
export const dihtKom = delovi => Math.ceil(dihtDuzina(delovi) / DIHT_SIPKA - 0.001);
// 💡 LED rasveta (izbor korisnika 24.12.): ista pravila za sve vrste projekata. Izbor je u p.ceneOpcije.ledO = { boja, bojaTekst, upravljanje, kol, metara (garderober) }.
export const LED_BOJE = [["", "nije izabrana"], ["3000", "topla bela 3000K"], ["4000", "neutralna bela 4000K"], ["6000", "hladna bela 6000K"], ["rgb", "RGB (menja boje)"], ["druga", "druga (upiši)"]];
export const LED_UPRAVLJANJE = [["prekidac", "običan prekidač"], ["daljinski", "daljinski"], ["pokret", "senzor pokreta"], ["vrata", "senzor na otvaranje vrata"]];
const LED_ARTIKAL = { daljinski: "Daljinska kontrola LED", pokret: "Senzor pokreta za LED", vrata: "Senzor na vrata za LED" }, SNAGE = [20, 30, 40, 60, 75, 100, 150, 200, 250, 300], LED_T = "LED traka (po m)", LED_RGB = "LED traka RGB (po m)";
export const artikalRuciceMasine = v => ARTIKLI["rucMas" + (v === "preko" ? "preko" : "ukopana")][0];
export const golaArtikal = (vrsta, boja, duzina = 4) => `Gola profil ${vrsta} ${boja === "crna" ? "crni" : "aluminijum"} ${duzina} m`;
// L i U profili u okov: cele šipke od 4 i 3 m, sa planom sečenja; komadi u cm, isto za sve vrste projekata
export function golaUOkov(okov, komadi, boja, cene = {}) {
    for (const v of ["L", "U"]) for (const s of sipkeProfila(komadi[v] || [], cene[golaArtikal(v, boja, 4)], cene[golaArtikal(v, boja, 3)])) { const a = golaArtikal(v, boja, s.duzina); okov.set(a, { artikal: a, naziv: a, kol: s.kol, jed: "kom", dodatak: opisSipki(s.rez) }); }
}
export const BEZ_CENE = new Set(["Montaž kit", "Preklopni mehanizam cipelara, 1 red", "Preklopni mehanizam cipelara, 2 reda", "Preklopni mehanizam cipelara, 3 reda", "Izvlačni mehanizam cipelara", "Rotirajući mehanizam cipelara 360°", "Klizač vertikalne fioke", artikalRuciceMasine("ukopana"), artikalRuciceMasine("preko"), LED_RGB, "RGB kontroler sa daljinskim", LED_ARTIKAL.pokret, LED_ARTIKAL.vrata]);   // u cenovniku su sa 0 dok se cena ne upiše
export const ledIzbor = o => { const l = o.ledO || {}; return { ...l, boja: l.boja || "", upravljanje: l.upravljanje || (o.ledDaljinski ? "daljinski" : "prekidac"), kol: Math.max(1, Math.round(Number(l.kol) || 1)) }; };
// okov: Map artikal → { kol, jed, naziv? }. Dodaje kabal, napajanje i upravljanje uz LED traku; vraća { kupac, izrada } (tekst) ili null kad LED-a nema
export function primeniLed(okov, o = {}) {
    if (o.rucicaOpis) for (const [k, x] of okov) if (k === ARTIKLI.rucice[0]) x.dodatak = ` · ${o.rucicaOpis}`;   // izabran model ručice ide u naziv (nabavka i obračun)
    const t = okov.get(LED_T), l = ledIzbor(o); if (!t || !(t.kol > 0)) return null;
    const rgb = l.boja === "rgb", art = rgb ? LED_RGB : LED_T, izm = (o.okovIzmene || {})[art], m = izm != null ? Number(izm) || 0 : t.kol; if (!(m > 0)) return null;
    const boja = l.boja === "druga" ? String(l.bojaTekst || "").replace(/\s*#[0-9a-f]{6}/i, "").trim() : l.boja ? (rgb ? "RGB" : LED_BOJE.find(q => q[0] === l.boja)[1]) : "", stavi = (artikal, kol, jed = "kom", dodatak = "") => { if (kol > 0) okov.set(artikal, { artikal, naziv: artikal, kol, jed, dodatak }); };
    if (rgb) { okov.delete(LED_T); okov.set(LED_RGB, { ...t, artikal: LED_RGB, naziv: "LED traka RGB 12 V, cena po metru" }); } else t.dodatak = boja ? ` · ${boja}` : "";
    const W = m * OP.ledWm * (1 + OP.ledRezerva / 100), naj = SNAGE[SNAGE.length - 1], kom = Math.max(1, Math.ceil(W / naj - 1e-9)), sn = SNAGE.find(s => s >= W / kom - 1e-9) || naj;
    stavi("LED napajanje 12V", kom, "kom", ` · najmanje ${sn} W`); stavi(ARTIKLI.ledKabal[0], OP.ledKabal, "m");
    const daljinski = l.upravljanje === "daljinski";
    if (rgb) stavi("RGB kontroler sa daljinskim", 1);
    if (l.upravljanje !== "prekidac" && !(rgb && daljinski)) stavi(LED_ARTIKAL[l.upravljanje], daljinski ? 1 : l.kol);
    const up = LED_UPRAVLJANJE.find(q => q[0] === l.upravljanje)[1] + (/pokret|vrata/.test(l.upravljanje) && l.kol > 1 ? ` (${l.kol} kom)` : ""), kupac = [`${String(Math.round(m * 100) / 100).replace(".", ",")} m`, boja, up].filter(Boolean).join(", ");
    return { kupac, izrada: `LED rasveta: ${kupac}${boja ? "" : " (boja trake nije izabrana)"}; napajanje 12 V najmanje ${sn} W${kom > 1 ? ` × ${kom}` : ""}.` };
}

// ---------- 📦 Nabavka okova: pun opis svake stavke za poručivanje (traženo 24.12.) ----------
// [grupa, opis, čemu služi, šta treba proveriti jer mera ili model nisu upisani]. Isti opis za kuhinju, garderober, TV set i projekte iz SketchUp-a.
export const GRUPE_NABAVKE = ["Šarke, ručice i otvaranje vrata", "Klizači za fioke", "Nogice, cokla i police", "Vešanje i učvršćivanje na zid", "Šrafovi", "LED rasveta", "Kuhinjska oprema i radna ploča", "Garderober i klizna vrata", "Ostalo"];
const SAR = GRUPE_NABAVKE[0], KLZ = GRUPE_NABAVKE[1], NOG = GRUPE_NABAVKE[2], ZID = GRUPE_NABAVKE[3], SRF = GRUPE_NABAVKE[4], LEDG = GRUPE_NABAVKE[5], KUH = GRUPE_NABAVKE[6], GARD = GRUPE_NABAVKE[7];
const NABAVKA = {
    "Klap šarka ravna": [SAR, "GTV, ravna (front preko stranice), SA USPORIVAČEM (soft close)", "vrata i klapne", "podloška (pločica) uz šarku"],
    "Klap šarka polu koleno": [SAR, "polu koleno (dva fronta na istoj stranici)", "vrata", "sa usporivačem ili bez"],
    "Klap šarka koleno": [SAR, "puno koleno (front upušten u korpus)", "upuštena vrata", "sa usporivačem ili bez"],
    "Klap šarka slepi ugao": [SAR, "GTV, za slepi ugao, SA USPORIVAČEM (soft close)", "vrata pored slepog fronta", "podloška (pločica) uz šarku"],
    "Klap šarka žaba": [SAR, "žaba", "vrata", "tip i ugao otvaranja"],
    "Ručica": [SAR, "nameštajska ručica", "po jedna na svaki front", "model, boja i razmak rupa (mm)"],
    "Ručica za mašinu – ukopavajuća": [SAR, "ukopavajuća ručica, upušta se u lice fronta", "samo deko maska mašine za sudove, ostalo je na push", "model, boja i mere otvora za glodanje"],
    "Ručica za mašinu – preko ivice": [SAR, "ručica preko gornje ivice fronta, viri napred, šrafi se otpozadi", "samo deko maska mašine za sudove, ostalo je na push", "model, boja i dužina"],
    "Šraf za ručicu": [SRF, "spojni šraf za ručicu", "2 po ručici, front 18 mm", "dužina prema modelu ručice"],
    "Push sistem za vrata": [SAR, "Häfele push, utapajući, otvaranje na pritisak", "vrata bez ručica, po jedan na svako krilo"],
    "Kućica za push": [SAR, "Häfele kućica (nosač) za push, šrafi se u korpus, pa push ne mora da se utapa", "garderober, po jedna uz svaki push"],
    "Amortizer 60N": [SAR, "gasni amortizer 60 N, za podizanje", "klapne na gore širine do 600 mm, 2 po klapni"],
    "Amortizer 80N": [SAR, "gasni amortizer 80 N, za podizanje", "klapne na gore šire od 600 mm, 2 po klapni"],
    "Amortizer": [SAR, "gasni amortizer", "klapne", "snaga u N (60 ili 80)"],
    "Amortizer barski": [SAR, "barski amortizer, za klapnu koja se obara na dole", "2 po klapni", "nosivost i strana (levi / desni)"],
    "Usporivači": [GARD, "usporivač za klizna vrata", "po jedan na krilo", "nosivost prema težini krila"],
    "Pinovi za police": [NOG, "Fah nosač police F5, prečnik 5 mm, metal/plastika", "4 po polici"],
    "Nogica PVC 100mm": [NOG, "PVC podesiva nogica, visina 100 mm", "donji i visoki korpusi"],
    "Nogica štelujuća 10mm": [NOG, "štelujuća nogica 10 mm", "korpus na podu"],
    "Dekorativne nogice": [NOG, "dekorativna nogica", "vidne nogice", "visina, boja i model"],
    "Šnale za coklu": [NOG, "PVC štipaljka za coklu, za nogicu 100 mm", "kačenje cokle na nogice"],
    "PVC cokla H100, 4 m": [NOG, "PVC cokla, visina 100 mm, dužina 4 m", "cokla", "boja"],
    "PVC ugaoni konektor": [NOG, "PVC ugaoni konektor za coklu", "ugao cokle", "boja i visina kao cokla"],
    "Nosač viseći": [ZID, "metalni zidni nosač za viseći korpus", "2 po visećem korpusu", "levi / desni i nosivost"],
    "DuoPower tipla 10×80": [ZID, "Fischer DuoPower tipla, prečnik 10 mm, dužina 80 mm", "ide sa šrafom 6×80"],
    "Vinkla": [ZID, "metalna vinkla (ugaonik)", "visoki korpus uz zid", "mere krakova (mm)"],
    "Montaž kit": [ZID, "montažni lepak, kartuša", "obloga zida"],
    "Šraf 6x80": [SRF, "6 × 80 mm, pocinkovan", "u DuoPower tiplu 10×80"],
    "Šraf 3,5x16": [SRF, "za ivericu 3,5 × 16 mm, pocinkovan", "šarke i klizači"],
    "Šraf 4x18": [SRF, "za ivericu 4 × 18 mm, pocinkovan", "nogice, vinkle i nosači šipke"],
    "Šraf 4x30": [SRF, "za ivericu 4 × 30 mm, pocinkovan", "spajanje korpusa, deko maske, frontovi fioka, radna ploča"],
    "Konfirmat 7x50": [SRF, "konfirmat 7 × 50 mm, za ivericu", "sklapanje korpusa", "boja kapica"],
    "Ekscentar 15 mm sa vijkom": [SRF, "ekscentar prečnika 15 mm za ploču 18 mm, sa vijkom (bušenje 34 mm od ivice)", "sklapanje korpusa bez vidljivih vijaka", "dubina bušenja prema proizvođaču"],
    "Drvena tipla 8x30": [SRF, "drvena tipla 8 × 30 mm, rebrasta", "uz ekscentar, sklapanje korpusa"],
    "Šraf 4x50": [SRF, "za ivericu 4 × 50 mm, pocinkovan", "sklapanje korpusa"],
    "Dvonavojna matica": [SRF, "dvonavojna matica", "spajanje", "navoj i dužina"],
    "LED traka (po m)": [LEDG, () => `12 V DC, ${OP.ledWm} W po metru, jednobojna`, "u LED profil", "IP zaštita"],
    "LED traka RGB (po m)": [LEDG, () => `RGB, 12 V DC, računato ${OP.ledWm} W po metru`, "u LED profil", "IP zaštita"],
    "LED profil (po m)": [LEDG, "aluminijumski, za LED traku 12 V", "ispod visećih, u žleb ili po ivici", "ugradni ili nadgradni, širina, boja, difuzor (poklopac)"],
    "LED napajanje 12V": [LEDG, "LED napajanje 230 V / 12 V DC", "za LED traku"],
    "RGB kontroler sa daljinskim": [LEDG, "RGB kontroler 12 V DC sa daljinskim", "za RGB traku"],
    "Daljinska kontrola LED": [LEDG, "LED dimer DC 12–24 V sa daljinskim", "paljenje i jačina svetla"],
    "Senzor pokreta za LED": [LEDG, "senzor pokreta za LED, 12 V DC", "paljenje na pokret"],
    "Senzor na vrata za LED": [LEDG, "senzor na otvaranje vrata za LED, 12 V DC", "paljenje na otvaranje"],
    "Kabal za LED 2x0.35 (po m)": [LEDG, "kabal 2 × 0,35 mm²", "od napajanja do LED trake"],
    "Kabal 220V 3x1.5 (po m)": [LEDG, "kabal 3 × 1,5 mm², 230 V", "napajanje"],
    "Crevo za aspirator": [KUH, "fleksibilno, prečnik 120 mm (F120), dužina 1,5 m", "odvod aspiratora"],
    "Crevo za aspirator F100": [KUH, "fleksibilno, prečnik 100 mm (F100)", "odvod aspiratora", "dužina"],
    "Reducir za crevo aspiratora": [KUH, "reducir za crevo F120", "spoj creva sa otvorom u zidu", "prečnik otvora u zidu (mm)"],
    "Sudopera": [KUH, "kuhinjska sudopera", "ugradnja u radnu ploču", "model, spoljne mere, broj korita, sifon"],
    "Silikon sanitarni": [KUH, "sanitarni, protiv buđi, patrona 280–300 ml", "sudopera i radna ploča", "boja (providan ili beli)"],
    "Kanta za đubre": [KUH, "Green-line Slide, 12 l, ugradna na izvlačenje", "u korpusu sudopere"],
    "Žičana korpa za korpus": [KUH, "žičana izvlačna korpa", "donji korpus"],
    "Ugaona lajsna za radnu ploču 4m": [KUH, "aluminijumska diht lajsna, dužina 4 m", "zadnja ivica i obe bočne strane radne ploče", "boja, ugaoni i završni čepovi"],
    "T lajsna za radnu ploču": [KUH, "T lajsna za spoj radne ploče", "ugao ili nastavak radne ploče", "debljina ploče i boja"],
    "Pop up šuko utičnica": [KUH, "pop-up šuko utičnica, na izvlačenje iz radne ploče", "radna ploča", "prečnik otvora i boja"],
    "Garderoberna šipka (po m)": [GARD, "garderoberna šipka", "seče se po meri korpusa", "profil (okrugla ili ovalna) i boja"],
    "Nosač garderoberne šipke": [GARD, "bočni nosač garderoberne šipke", "2 po šipki", "da odgovara profilu šipke"],
    "Gornja šina 1m": [GARD, "gornja šina za klizna vrata, računato po 1 m", "klizna vrata", "boja; tražiti u celim dužinama"],
    "Donja šina 1m": [GARD, "donja šina za klizna vrata, računato po 1 m", "klizna vrata", "boja; tražiti u celim dužinama"],
    "Vertikalna lajsna za vrata 2,7m": [GARD, "vertikalna lajsna (rukohvat) za klizno krilo, dužina 2,7 m", "2 po krilu", "boja"]
};
// marka i usporivač iz 🔧 Podešavanja majstora: menjaju opis u porudžbini (cena je u cenovniku)
export const MARKE_OKOVA = ["GTV", "Blum", "Hettich", "Häfele", "Grass", "FGV", "Samet", "Salice", "Titus"];   // brendovi za padajući meni; ostali se upisuju
let MARKA = "GTV", USPORIVAC = true;
export function primeniMarku(m = {}) { MARKA = (m && m.marka) || "GTV"; USPORIVAC = !(m && m.usporivac === "ne"); }
const poMarki = t => { const r = String(t || "").replace(/\bGTV\b/g, () => MARKA); return USPORIVAC ? r : r.replace(/SA USPORIVAČEM \(soft close\)/g, "BEZ USPORIVAČA"); };
export function opisNabavke(x, nazivi = {}) {
    const a = x.artikal || x.naziv || "", dod = String(x.dodatak || "").replace(/^ · /, ""), m = /^(Push k|K)lizač (\d+) mm/.exec(a), g = /^Gola profil (L|U) (\S+) (\d) m$/.exec(a), e = /^Dodatak za escajg K(\d+)/.exec(a);
    let [grupa, opis, gde, proveri] = NABAVKA[a] || (m ? [KLZ, m[1] === "K" ? `GTV klizač za fioku, dužina ${m[2]} mm, SA USPORIVAČEM (soft close), par = levi + desni` : `push klizač za fioku, dužina ${m[2]} mm, otvaranje na pritisak, bez ručke, par = levi + desni`, "fioka"]
        : a === "Klizač vertikalne fioke" ? [KLZ, "klizač za vertikalnu izvlačnu fioku", "2 na dnu i bočni na 100, 500, 900 … mm", "dužina prema dubini korpusa i nosivost"]
        : g ? [SAR, `gola profil ${g[1]}, ${g[2]}, ŠIPKA ${g[3]} m, visina ${g[1] === "L" ? 57 : 74} mm, dubina 26 mm`, g[1] === "L" ? "ispod radne ploče" : "između dve fioke", "završni čepovi i nosači"]
        : e ? [KUH, `uložak za escajg za fioku korpusa ${e[1]} mm`, "fioka", "boja"] : ["Ostalo", "", "", "mere i model"]);
    if (typeof opis === "function") opis = opis(); const bez = /\(po m\)$/.test(a);
    if (/^LED traka \(/.test(a) && !dod) proveri = "boja svetla nije izabrana (3000 / 4000 / 6000 K), " + proveri;
    if (a === "Ugaona lajsna za radnu ploču 4m" && dod) { opis = "diht lajsna, dužina 4 m"; proveri = "ugaoni i završni čepovi"; } if (a === "Sudopera" && dod) proveri = "sifon i slavina";
    if (a === "Žičana korpa za korpus" && !dod) proveri = "širina korpusa";
    if (a === "LED napajanje 12V" && !dod) proveri = "snaga u W";
    const naziv = String(nazivi[a] || a).replace(/ \((po m|po paru)\)$/, "").replace(/(\d)x(?=\d)/g, "$1×");
    return { grupa, naziv, opis: [poMarki(opis), dod].filter(Boolean).join(" · "), gde: gde || "", proveri: proveri || "", jed: bez ? "m" : x.jed || "kom" };
}
// klizač od 550 mm ne postoji u ponudi: ručno dodat u starijem projektu poručuje se kao najduži koji postoji, 500 mm
export const postojeciKlizac = a => String(a || "").replace(/^(Push k|K)lizač 550 mm/, "$1lizač 500 mm");
// spisak svega što se poručuje (i artikli koji još nemaju cenu u cenovniku); aspirator je uređaj, a gerovanje usluga
export const spisakNabavke = okov => [...okov].filter(([a, r]) => r.kol > 0 && a !== ARTIKLI.aspirator[0] && a !== GEROVANJE).map(([a, r]) => ({ artikal: a, kol: Math.round(r.kol * 100) / 100, jed: r.jed || "kom", dodatak: r.dodatak || (a === ARTIKLI.zica[0] && /(\d+ cm)$/.test(r.naziv || "") ? ` · mera žice ${RegExp.$1}` : "") }));
// klapne na dole (TV set, bar) idu samo na barske amortizere: običan „Amortizer“ (ručno dodat ili iz pravila po šifri) se ne poručuje uz njih (izbor korisnika 24.12.)
// sistem sklapanja korpusa (korisnik 30.12.): "vijak" (4×50, kao do sada) | "konfirmat" | "ekscentar"; broj vijaka je po pravilu okova, a na 14 vijaka dolazi 8 ekscentara i 8 tipli
export let SPOJ = "vijak";
export function postaviSpoj(v) { SPOJ = /^(konfirmat|ekscentar)$/.test(v) ? v : "vijak"; }
export function primeniSpoj(okov) {
    const r = okov.get("Šraf 4x50"); if (SPOJ === "vijak" || !r || !(r.kol > 0)) return; okov.delete("Šraf 4x50");
    const stavi = (artikal, kol) => okov.set(artikal, { artikal, naziv: artikal, kol, jed: "kom" });
    if (SPOJ === "konfirmat") stavi("Konfirmat 7x50", r.kol); else { const n = Math.ceil(r.kol * 8 / 14 - 1e-9); stavi("Ekscentar 15 mm sa vijkom", n); stavi("Drvena tipla 8x30", n); }
}
export function samoBarski(okov) { const ima = a => ((okov.get(a) || {}).kol || 0) > 0; if (ima("Amortizer barski") && !ima("Amortizer 60N") && !ima("Amortizer 80N")) okov.delete("Amortizer"); }

export function postaviRucice(v) { rucice = !!v; }
export { ARTIKLI, okovOsnovni, okovElementa, rernaSaFiokom, fiokeZaObracun };
