// Okov po elementu – PRENETO IZ SketchUp dodatka (sketchup-dodatak/mist_elementi/dialog.html: ARTIKLI, okovOsnovni, okovElementa).
// Od 2.7.0 pravila se vode OVDE (izbor korisnika 24.12.): ista za kuhinju, garderober, TV set i projekte iz SketchUp-a.
// Opšta pravila (⚙ Pravila okova → Opšta pravila); visine u mm. Šarke po visini vrata; šnale: osnova za prvi metar cokle + po jedna za svaki sledeći (započeti) metar.
export const OPSTA_PRAVILA = { sarke2: 1000, sarke3: 1600, sarke4: 2200, snaleOsnova: 2, snalePoMetru: 1, s450: 14, s430: 4, s430fioka: 11, s164sarka: 4, s164klizac: 6, s418nogica: 4 };
export const OPIS_OPSTIH = [["sarke2", "2 šarke: vrata do (mm)"], ["sarke3", "3 šarke: vrata do (mm)"], ["sarke4", "4 šarke: vrata do (mm), više = 5"], ["snaleOsnova", "Šnala po cokli (do 1 m)"], ["snalePoMetru", "Šnala za svaki sledeći metar"],
    ["s450", "Šrafova 4×50 po korpusu"], ["s430", "Šrafova 4×30 po korpusu"], ["s430fioka", "Šrafova 4×30 po fioci"], ["s164sarka", "Šrafova 3,5×16 po šarki"], ["s164klizac", "Šrafova 3,5×16 po paru klizača"], ["s418nogica", "Šrafova 4×18 po nogici"]];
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
    ledM: ["LED traka (po m)", "LED traka 12 V, cena po metru (navesti boju i snagu W/m)", "m"],
    ledProfil: ["LED profil (po m)", "Aluminijumski LED profil za nameštaj, cena po metru", "m"],
    ledNapajanje: ["LED napajanje 12V", "LED napajanje 12 V, proveriti snagu u W", "kom"],
    ledDaljinski: ["Daljinska kontrola LED", "LED dimer DC12–24 V", "kom"],
    vfKlizac: ["Klizač vertikalne fioke", "Klizač za vertikalnu izvlačnu fioku (2 na dnu + bočni na 100, 500, 900 … mm)", "kom"]
};
let rucice = true; // „Frontovi imaju ručice“ (pamti se u modelu, ide u fajl, aplikacija ga preuzima)

// Donji element sa rernom: rerna + fioka ispod nje (klizač 500), bez šarki. U visokaru rerna nema fioku, a vrata imaju šarke.
const donjiTip = e => e.tip === "DONJI" || e.tip === "KUHINJA";
const rernaSaFiokom = e => !!e.rerna && donjiTip(e);
// Fioke za obračun: fioka ispod rerne se ne broji posebno – aplikacija je dodaje uz „Ugradna rerna“ (klizač 500).
const fiokeZaObracun = e => Math.max(0, Math.round(Number(e.drawerCount) || 0) - (rernaSaFiokom(e) && Number(e.drawerCount) > 0 ? 1 : 0));

// Jačina amortizera po širini fronta klapne: do 60 cm = 60 N, šire = 80 N (ista granica i u aplikaciji).
const AMORTIZER_GRANICA_CM = 60;
const amortizerSnaga = e => ((Number(e.sirina) || 0) / Math.max(1, Math.round(Number(e.frontCount) || 0))) > AMORTIZER_GRANICA_CM ? 80 : 60;

// Spisak okova za element sa ručnim izmenama iz prozora „Okov“ (okovIzmene: { artikal: količina za 1 kom, 0 = isključeno }).
function okovElementa(e) {
    const k = Math.max(1, Math.round(Number(e.kol) || 1));
    const iz = e.okovIzmene || (e.rucno && e.rucno.okovIzmene) || {};
    return okovOsnovni(e).map(o => (o.artikal in iz) ? { ...o, kol: Math.round(Number(iz[o.artikal]) * k * 100) / 100, izmenjeno: true } : o)
        .filter(o => o.kol > 0);
}

// Spisak okova po pravilima (ukupno za količinu kol): [{ artikal, naziv, kol, jedinica }]
function okovOsnovni(e) {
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
        if (rucice) { dodaj("rucice", fr * k); dodaj("srucica", fr * 2 * k); }
        return L;
    }
    // Vertikalna fioka: 2 klizača na dnu + bočni na 100, 500, 900 … mm od dna fioke (Hf = H − 62 mm); front ide sa fiokom (1 ručica)
    if (e.vertFioka) {
        const Hf = (Number(e.visina) || 0) - 6.2, bocni = Hf > 15 ? Math.floor((Hf - 15) / 40) + 1 : 0;
        dodaj("vfKlizac", (2 + bocni) * k);
        if (rucice) { dodaj("rucice", k); dodaj("srucica", 2 * k); } else dodaj("push", k);
        if (e.odPoda) { dodaj("nogice", 4 * k); dodaj("s418", 4 * OP.s418nogica * k); }      // od poda: sopstvene nogice
        dodaj("s450", 14 * k); dodaj("s430", 15 * k); dodaj("s164", (2 + bocni) * 6 * k);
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
    dodaj("pinovi", po * 4 * k);
    if (rucice) { dodaj("rucice", (fr + fioke) * k); dodaj("srucica", (fr + fioke) * 2 * k); }
    else dodaj("push", (fr + fioke) * k);
    if (e.tip === "DONJI" || e.tip === "KUHINJA") { const ng = 4 + (Number(e.slepiUgao) && Number(e.sirina) > 60 ? 2 : 0); dodaj("nogice", ng * k); dodaj("s418", ng * OP.s418nogica * k); } // slepi korpus širi od 60 cm: + 2 srednje nogice // 4 nogice, po 4 šrafa 4×18
    if (e.tip === "PLAKAR" && !e.uStubu && !e.deko) { dodaj("nogice", 4 * k); dodaj("s418", 4 * OP.s418nogica * k); }   // visokar i ugradni frižider stoje na nogicama
    if ((e.tip === "GORNJI" && !e.uStubu) || e.aspirator) { dodaj("nosaci", 2 * k); dodaj("tipl1080", 2 * k); dodaj("s680", 2 * k); }
    if (e.aspirator) { dodaj("aspirator", k); dodaj("crevo", k); dodaj("reducir", k); }
    if (e.zica) {
        dodaj("zica", k);
        L[L.length - 1].naziv += " " + Math.round(Number(e.sirina) || 0) + " cm"; // širina žičanog elementa
    }
    if (e.hasSink) { dodaj("sudopera", k); dodaj("silikon", k); }
    if (e.kanta) dodaj("kanta", k); // ugradna kanta je izbor, ne ide automatski uz sudoperu
    // Gasni amortizeri: uvek u paru – 2 po klapni; front do 60 cm = 60 N, širi = 80 N.
    if (e.amortizer) {
        const klapni = Math.max(1, fr);
        dodaj(amortizerSnaga(e) === 80 ? "amortizer80" : "amortizer60", 2 * klapni * k);
    }
    if (e.led) {
        const m = (Number(e.ledM) || 0) * k;
        dodaj("ledM", m, false); dodaj("ledProfil", m, false); // napajanje i daljinski: jednom za celu kuhinju (zbir ispod tabele)
    }
    // Šrafovi: 4×50 – 14 po elementu (spajanje stranica); 4×30 – 4 po elementu (spajanje elemenata)
    // + po fioci 8 + 3 za vezivanje fronta; 3,5×16 – 4 po šarki + 6 po paru klizača (3 po klizaču).
    dodaj("s450", OP.s450 * k);
    dodaj("s430", (OP.s430 + fioke * OP.s430fioka) * k);
    dodaj("s164", (sarki * OP.s164sarka + fioke * OP.s164klizac) * k);
    return L;
}


export function postaviRucice(v) { rucice = !!v; }
export { ARTIKLI, okovOsnovni, okovElementa, rernaSaFiokom, fiokeZaObracun, AMORTIZER_GRANICA_CM };
