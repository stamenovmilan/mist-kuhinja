// Okov po elementu – PRENETO IZ SketchUp dodatka (sketchup-dodatak/mist_elementi/dialog.html: ARTIKLI, okovOsnovni, okovElementa).
// Od 2.7.0 pravila se vode OVDE (izbor korisnika 24.12.): ista za kuhinju, garderober, TV set i projekte iz SketchUp-a.
// Opšta pravila (⚙ Pravila okova → Opšta pravila); visine u mm. Šarke po visini vrata; šnale: osnova za prvi metar cokle + po jedna za svaki sledeći (započeti) metar.
import { nacinOkova } from "./hvat.js";
export const GRUPE_OPSTIH = [
    ["Šarke", [["sarke2", 1000, "2 šarke: vrata do (mm)"], ["sarke3", 1600, "3 šarke: vrata do (mm)"], ["sarke4", 2200, "4 šarke: vrata do (mm), više = 5"], ["s164sarka", 4, "Šrafova 3,5×16 po šarki"]]],
    ["Cokla i nogice", [["snaleOsnova", 2, "Šnala po cokli (do 1 m)"], ["snalePoMetru", 1, "Šnala za svaki sledeći metar"], ["nogice", 4, "Nogica po korpusu"], ["nogiceSrednje", 2, "Dodatnih nogica: garderober i slepi ugao širi od 600 mm"], ["s418nogica", 4, "Šrafova 4×18 po nogici"]]],
    ["Korpus i fioke", [["s450", 14, "Šrafova 4×50 po korpusu"], ["s430", 4, "Šrafova 4×30 po korpusu"], ["s450vertikala", 4, "Šrafova 4×50 po srednjoj vertikali"], ["s430fioka", 11, "Šrafova 4×30 po fioci"], ["s450fioka", 0, "Šrafova 4×50 po fioci"], ["s164klizac", 6, "Šrafova 3,5×16 po paru klizača"], ["pinovi", 4, "Pinova po polici"], ["srucica", 2, "Šrafova po ručici"]]],
    ["Viseći, klapne i šipka", [["nosaci", 2, "Nosača, tipli i šrafova 6×80 po visećem"], ["amortizer", 2, "Gasnih amortizera po klapni"], ["granicaAmort", 600, "Amortizer 60N do širine (mm), šire 80N"], ["barski", 2, "Barskih amortizera po klapni na dole"], ["sipkaNosac", 2, "Nosača po garderobnoj šipki"], ["s418sipka", 2, "Šrafova 4×18 po nosaču šipke"]]],
    ["Učvršćivanje na zid", [["vinkle", 2, "Vinkli po visokom korpusu (preko 1,5 m i stub)"], ["vinklaZid", 1, "Šrafova 6×80 i tipli po vinkli"], ["vinkla418", 2, "Šrafova 4×18 po vinkli"], ["tvRazmak", 600, "TV set: šraf 6×80 i tipla na svakih (mm)"]]],
    ["Obloga, maske, radna ploča i LED", [["kitM2", 2, "Montaž kit: jedan na (m²) obloge zida"], ["letvicaRazmak", 500, "Letvice i lamele: šraf 4×30 na svakih (mm)"], ["maska", 4, "Šrafova 4×30 po deko maski i lajsni (do 1 m)"], ["maskaMetar", 2, "Šrafova 4×30 za svaki sledeći metar maske"], ["radnaMetar", 6, "Šrafova 4×30 po metru radne ploče"], ["tLajsna", 1, "T lajsni po spoju radne ploče (ugao ili nastavak)"]]],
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
    srucica: ["Šraf za ručicu", "Spojni šraf za nameštaj i ručicu, proveriti dužinu", "kom"],
    push: ["Push sistem za vrata", "Push-to-open mehanizam za nameštajska vrata sa magnetom", "kom"],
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
        const n = fr ? (e.sarki ?? fr * brojSarki(Number(e.visina) || 0)) / fr : 0, sl = Math.min(fr, Math.round(Number(e.slepiUgao) || 0));
        dodaj("sarke", (fr - sl) * n * k);
        dodaj("slepi", sl * n * k);
        sarki = fr * n;
    }
    Object.keys(kliz).sort((a, b) => a - b).forEach(d => L.push({ artikal: "Klizač " + d + " mm (po paru)", naziv: "GTV klizač za fioku sa usporivačem " + d + " mm, par", kol: kliz[d], jedinica: "par" }));
    dodaj("pinovi", po * OP.pinovi * k);
    if (nacin === "rucica") { dodaj("rucice", (fr + fioke) * k); dodaj("srucica", (fr + fioke) * OP.srucica * k); }
    else if (nacin === "push") dodaj("push", (fr + fioke) * k);
    if (e.tip === "DONJI" || e.tip === "KUHINJA") { const ng = OP.nogice + (Number(e.slepiUgao) && Number(e.sirina) > 60 ? OP.nogiceSrednje : 0); dodaj("nogice", ng * k); dodaj("s418", ng * OP.s418nogica * k); } // slepi korpus širi od 60 cm: + 2 srednje nogice // 4 nogice, po 4 šrafa 4×18
    if (e.tip === "PLAKAR" && !e.uStubu && !e.deko) { dodaj("nogice", OP.nogice * k); dodaj("s418", OP.nogice * OP.s418nogica * k); }   // visokar i ugradni frižider stoje na nogicama
    if ((e.tip === "GORNJI" && !e.uStubu) || e.aspirator) { for (const q of ["nosaci", "tipl1080", "s680"]) dodaj(q, OP.nosaci * k); }
    if (e.aspirator) { dodaj("aspirator", k); dodaj("crevo", k); dodaj("reducir", k); }
    if (e.zica) {
        dodaj("zica", k);
        L[L.length - 1].naziv += " " + Math.round(Number(e.sirina) || 0) + " cm"; // širina žičanog elementa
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
        else if (/mask|deko lajsna/.test(n) && !/maskica|maska iza|zadnja|\(sina\)|front/.test(n.replace("dezen fronta", ""))) r.s430 += (OP.maska + OP.maskaMetar * Math.max(0, Math.ceil(L / 100 - 0.001) - 1)) * kol;
        else if (/radna/.test(n) && !/lajsn/.test(n)) { r.radna += L * kol; nastavaka += Math.max(0, Math.ceil((L - 0.051) / najRadna) - 1) * kol; const z = el.match(/(levi|desni|ceoni) zid/); if (z) zidoviRadne.add(z[1]); }
        else if (/stranica|^bocna/.test(n) && !/fiok|lajsn|^vf |rama/.test(n) && !/^tv /.test(el) && (L >= 150 || /^stub . gornji/.test(el))) r.vinkla += OP.vinkle / 2 * kol;   // dve stranice = jedan korpus
    }
    const v = Math.ceil(r.vinkla - 1e-9); r.s680 += v * OP.vinklaZid; r.s418 += v * OP.vinkla418; r.s430 += Math.ceil(r.radna / 100 * OP.radnaMetar - 0.01);
    return [["kit", OP.kitM2 > 0 ? Math.ceil(r.kit / OP.kitM2 - 0.001) : 0], ["vinkla", v], ["s680", r.s680], ["tipl1080", r.s680], ["s418", r.s418], ["s430", r.s430], ["tLajsna", (Math.max(0, zidoviRadne.size - 1) + nastavaka) * OP.tLajsna]]
        .filter(([, k]) => k > 0).map(([k, kol]) => ({ artikal: ARTIKLI[k][0], naziv: ARTIKLI[k][1], kol, jed: ARTIKLI[k][2] }));
}
// 💡 LED rasveta (izbor korisnika 24.12.): ista pravila za sve vrste projekata. Izbor je u p.ceneOpcije.ledO = { boja, bojaTekst, upravljanje, kol, metara (garderober) }.
export const LED_BOJE = [["", "nije izabrana"], ["3000", "topla bela 3000K"], ["4000", "neutralna bela 4000K"], ["6000", "hladna bela 6000K"], ["rgb", "RGB (menja boje)"], ["druga", "druga (upiši)"]];
export const LED_UPRAVLJANJE = [["prekidac", "običan prekidač"], ["daljinski", "daljinski"], ["pokret", "senzor pokreta"], ["vrata", "senzor na otvaranje vrata"]];
const LED_ARTIKAL = { daljinski: "Daljinska kontrola LED", pokret: "Senzor pokreta za LED", vrata: "Senzor na vrata za LED" }, SNAGE = [20, 30, 40, 60, 75, 100, 150, 200, 250, 300], LED_T = "LED traka (po m)", LED_RGB = "LED traka RGB (po m)";
export const golaArtikal = (vrsta, boja) => `Gola profil ${vrsta} ${boja === "crna" ? "crni" : "aluminijum"} (po m)`;
export const BEZ_CENE = new Set([golaArtikal("L"), golaArtikal("U"), golaArtikal("L", "crna"), golaArtikal("U", "crna"), "Montaž kit", LED_RGB, "RGB kontroler sa daljinskim", LED_ARTIKAL.pokret, LED_ARTIKAL.vrata]);   // u cenovniku su sa 0 dok se cena ne upiše
export const ledIzbor = o => { const l = o.ledO || {}; return { ...l, boja: l.boja || "", upravljanje: l.upravljanje || (o.ledDaljinski ? "daljinski" : "prekidac"), kol: Math.max(1, Math.round(Number(l.kol) || 1)) }; };
// okov: Map artikal → { kol, jed, naziv? }. Dodaje kabal, napajanje i upravljanje uz LED traku; vraća { kupac, izrada } (tekst) ili null kad LED-a nema
export function primeniLed(okov, o = {}) {
    const t = okov.get(LED_T), l = ledIzbor(o); if (!t || !(t.kol > 0)) return null;
    const rgb = l.boja === "rgb", art = rgb ? LED_RGB : LED_T, izm = (o.okovIzmene || {})[art], m = izm != null ? Number(izm) || 0 : t.kol; if (!(m > 0)) return null;
    const boja = l.boja === "druga" ? String(l.bojaTekst || "").trim() : l.boja ? (rgb ? "RGB" : LED_BOJE.find(q => q[0] === l.boja)[1]) : "", stavi = (artikal, kol, jed = "kom", dodatak = "") => { if (kol > 0) okov.set(artikal, { artikal, naziv: artikal, kol, jed, dodatak }); };
    if (rgb) { okov.delete(LED_T); okov.set(LED_RGB, { ...t, artikal: LED_RGB, naziv: "LED traka RGB 12 V, cena po metru" }); } else t.dodatak = boja ? ` · ${boja}` : "";
    const W = m * OP.ledWm * (1 + OP.ledRezerva / 100), naj = SNAGE[SNAGE.length - 1], kom = Math.max(1, Math.ceil(W / naj - 1e-9)), sn = SNAGE.find(s => s >= W / kom - 1e-9) || naj;
    stavi("LED napajanje 12V", kom, "kom", ` · najmanje ${sn} W`); stavi(ARTIKLI.ledKabal[0], OP.ledKabal, "m");
    const daljinski = l.upravljanje === "daljinski";
    if (rgb) stavi("RGB kontroler sa daljinskim", 1);
    if (l.upravljanje !== "prekidac" && !(rgb && daljinski)) stavi(LED_ARTIKAL[l.upravljanje], daljinski ? 1 : l.kol);
    const up = LED_UPRAVLJANJE.find(q => q[0] === l.upravljanje)[1] + (/pokret|vrata/.test(l.upravljanje) && l.kol > 1 ? ` (${l.kol} kom)` : ""), kupac = [`${String(Math.round(m * 100) / 100).replace(".", ",")} m`, boja, up].filter(Boolean).join(", ");
    return { kupac, izrada: `LED rasveta: ${kupac}${boja ? "" : " (boja trake nije izabrana)"}; napajanje 12 V najmanje ${sn} W${kom > 1 ? ` × ${kom}` : ""}.` };
}

export function postaviRucice(v) { rucice = !!v; }
export { ARTIKLI, okovOsnovni, okovElementa, rernaSaFiokom, fiokeZaObracun };
