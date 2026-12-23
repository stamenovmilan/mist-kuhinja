// Podešavanja aplikacije (zupčanik na početnom ekranu): čuvaju se samo u ovom telefonu.
// Važe za nove projekte (podrazumevane vrednosti) i za obračun (uvećanje cene, kant, prevoz, kurs evra).
const KLJUC = "mist-podesavanja";
export const PODRAZUMEVANO = {
    geminiKljuc: "",                 // korisnikov besplatni ključ sa njegovog Google naloga (Google AI Studio)
    uvecanje: 0, uvecanjeNa: "ukupno",   // % uvećanja cene (0, 5–100), na ukupnu cenu ili samo na materijal
    procenat: 30, procenat30: true,  // izrada i montaža, % od materijala (podrazumevano 30 %, važi za sve projekte osim ručno promenjenih)
    prevozDinKm: 60, spratCena: 0,   // prevoz po km (×2), cena po spratu bez lifta
    kantPVC: 100, kantABS: 200, kantABS242: 400, kantABS122: 220,   // din po metru (ABS 1/22 dodat 21.12., podrazumevano 220 od 21.12.)
    radnaVisina: 85, razmak: 60, gornjiVisina: "plafon", policeGornji: "auto",   // ergonomija za nove projekte (cm)
    kursEur: null, kursDatum: null, kursRucno: false,   // prodajni kurs evra (NBS) ili ručno upisan
    kontaktPDF: "+381693546820",     // kontakt broj u ponudi i internom obračunu
    napomenaPDF: "Cena obuhvata izradu nameštaja po meri od oplemenjene iverice, kompletan potreban okov, profesionalno kantovanje, kao i samu izradu.\nDodatni troškovi i uslovi:\n\n* Prevoz, unos i montaža: Prevoz se obračunava dodatno, u skladu sa lokacijom i obimom posla (po dogovoru).\n* Avans i početak rada: Pre početka izrade projekta uplaćuje se avans u iznosu od 100 € (u dinarskoj protivvrednosti po srednjem kursu NBS na dan uplate, ili prema dogovoru). Uplaćeni avans se u celosti odbija od konačne cene izrade.\n* Rok izrade: Rok izrade je 30 radnih dana i računa se od konačne potvrde tehničkog nacrta/projekta i uplate avansa za materijal.",
    testera: 4, krajcovanje: 10, mdfDuz: 2800, mdfSir: 1220, radnaDuz: 4100,   // sečenje ploča (mm): širina reza, krajcovanje ukrug, MDF tabla (traženo 23.12.)
    githubRepo: "", githubToken: ""   // sinhronizacija projekata: korisnikov privatni repozitorijum i token (upisuje korisnik)
};
export function podesavanja() {
    try {
        const sacuvano = JSON.parse(localStorage.getItem(KLJUC) || "{}"), s = { ...PODRAZUMEVANO, ...sacuvano };
        if (sacuvano.procenat === 50 && !sacuvano.procenat30) { s.procenat = 30; sacuvajPodesavanja(s); }   // stari podrazumevani 50 % → novi 30 % (jednom; posle se poštuje izbor)
        if (!sacuvano.abs122v220) { s.kantABS122 = 220; s.abs122v220 = true; if (Object.keys(sacuvano).length) sacuvajPodesavanja(s); }   // ABS 1/22: 220 din/m (traženo 21.12., jednom; posle se poštuje izbor)
        if (!sacuvano.radna4100) { if (Number(s.radnaDuz) === 4000) s.radnaDuz = 4100; s.radna4100 = true; if (Object.keys(sacuvano).length) sacuvajPodesavanja(s); }   // radna ploča je 4100 mm (potvrđeno 23.12., jednom; posle se poštuje izbor)
        if (!sacuvano.rok30) { s.napomenaPDF = String(s.napomenaPDF || "").replace("Rok izrade je 60 dana", "Rok izrade je 30 radnih dana"); s.rok30 = true; if (Object.keys(sacuvano).length) sacuvajPodesavanja(s); }   // rok u ponudi isti svuda: 30 radnih dana (izbor korisnika 23.12., jednom; posle se poštuje izbor)
        return s;
    }
    catch (e) { return { ...PODRAZUMEVANO }; }
}
export function sacuvajPodesavanja(p) { localStorage.setItem(KLJUC, JSON.stringify(p)); }

// Prodajni (devizni) kurs evra po kursnoj listi NBS, jednom dnevno; servis kurs.resenje.org prenosi kursnu listu NBS
export async function osveziKurs(sila = false) {
    const p = podesavanja(), danas = new Date().toISOString().slice(0, 10);
    if (p.kursRucno && p.kursEur) return p.kursEur;
    if (!sila && p.kursEur && p.kursDatum === danas) return p.kursEur;
    try {
        const r = await fetch("https://kurs.resenje.org/api/v1/currencies/eur/rates/today", { cache: "no-store" });
        const j = await r.json();
        const k = Number(j.exchange_sell);
        if (k > 0) { p.kursEur = Math.round(k * 10000) / 10000; p.kursDatum = j.date || danas; sacuvajPodesavanja(p); }
    } catch (e) { /* bez interneta: ostaje poslednji poznati kurs */ }
    return p.kursEur;
}
