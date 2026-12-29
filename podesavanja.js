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
    kursEur: null, kursDatum: null, kursRucno: false, kursVreme: 0,   // prodajni kurs evra (NBS) ili ručno upisan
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
        if (s.kursRucno && Number(s.kursEur) >= 1000) { while (s.kursEur >= 1000) s.kursEur /= 10; s.kursEur = Math.round(s.kursEur * 10000) / 10000; sacuvajPodesavanja(s); }   // ranije je polje gubilo zarez: 120,5 se pamtilo kao 1205
        return s;
    }
    catch (e) { return { ...PODRAZUMEVANO }; }
}
export const nazivKursa = () => podesavanja().kursRucno ? "ručni kurs" : "kurs NBS";
// upisan kurs: prima i zarez i tačku; null = nije ispravan (kurs evra je između 50 i 500 din)
export const procitajKurs = t => { const v = Number(String(t).trim().replace(/\s/g, "").replace(",", ".")); return v >= 50 && v <= 500 ? Math.round(v * 10000) / 10000 : null; };
// ↶ Vrati / ↷ Ponovi u podešavanjima; kurs i GitHub veza se ne vraćaju
const IST = { l: [], n: [], polje: null }, STALNO = /^(kurs|github|abs122v220|radna4100|rok30|procenat30)/, bitno = s => JSON.stringify(Object.entries({ ...PODRAZUMEVANO, ...JSON.parse(s || "{}") }).filter(([k]) => !STALNO.test(k)).sort((a, b) => a[0] < b[0] ? -1 : 1));
const upisi = s => { localStorage.setItem(KLJUC, s); document.querySelectorAll('[data-vrati="podesavanja"]').forEach(b => b.dispatchEvent(new Event("mist-koraci"))); };
export function sacuvajPodesavanja(p) {
    const pre = localStorage.getItem(KLJUC) || "{}", s = JSON.stringify(p); try { if (bitno(pre) !== bitno(s)) { const a = document.activeElement, e = a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(checkbox|radio|range|button|file)$/.test(a.type) ? a : null; if (!(e && e === IST.polje && IST.l.length)) { IST.l.push(pre); if (IST.l.length > 30) IST.l.shift(); } IST.polje = e; IST.n.length = 0; } } catch (e) { console.error(e); }
    upisi(s);
}
export const korakaPodesavanja = napred => IST[napred ? "n" : "l"].length;
export function premotajPodesavanja(napred) {
    const [iz, u] = napred ? [IST.n, IST.l] : [IST.l, IST.n]; if (!iz.length) return; const sad = localStorage.getItem(KLJUC) || "{}", q = JSON.parse(iz.pop()); u.push(sad); IST.polje = null;
    for (const k of Object.keys(q)) if (STALNO.test(k)) delete q[k]; for (const [k, v] of Object.entries(JSON.parse(sad))) if (STALNO.test(k)) q[k] = v; upisi(JSON.stringify(q));
}

// Prodajni (devizni) kurs evra po kursnoj listi NBS, jednom dnevno; servis kurs.resenje.org prenosi kursnu listu NBS
export async function osveziKurs(sila = false) {
    const p = podesavanja(), danas = new Date().toISOString().slice(0, 10);
    if (p.kursRucno && p.kursEur) return p.kursEur;
    if (!sila && p.kursEur && p.kursDatum === danas) return p.kursEur;
    try {
        const r = await fetch("https://kurs.resenje.org/api/v1/currencies/eur/rates/today", { cache: "no-store" });
        const j = await r.json();
        const k = Number(j.exchange_sell);
        const sad = podesavanja();                                       // dok se kurs preuzimao, korisnik je mogao da upiše svoj: ručni se ne prepisuje
        if (sad.kursRucno && sad.kursEur) return sad.kursEur;
        if (k > 0) { sad.kursEur = Math.round(k * 10000) / 10000; sad.kursDatum = j.date || danas; sacuvajPodesavanja(sad); return sad.kursEur; }
    } catch (e) { /* bez interneta: ostaje poslednji poznati kurs */ }
    return p.kursEur;
}
