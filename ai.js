// AI: za razvoj lokalni most (Gemini CLI na računaru), kasnije posrednik sa Gemini API ključem.
// Šalju se samo slike i podaci ovog projekta, samo kad korisnik klikne; ništa se ne čuva na serveru.
// Na računaru (razvoj): lokalni most; na telefonu (objavljena aplikacija): AI posrednik na Cloudflare-u (ključ je tajna u posredniku)
export const AI_URL = location.hostname === "localhost" || location.hostname === "127.0.0.1" ? "http://127.0.0.1:8768" : "https://mist-ai.stamenovmilan.workers.dev";

const uDataUrl = blob => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });

import { podesavanja } from "./podesavanja.js";
import { direktno, model } from "./ai-direktno.js";
import { renderBesplatno } from "./ai-besplatno.js";
// Provera korisnikovog ključa: vraća ime modela koji će se koristiti
export async function proveriKljuc(kljuc) { if (!kljuc) throw new Error("ključ nije upisan"); return model(kljuc); }
async function posalji(put, telo) {
    const kljuc = podesavanja().geminiKljuc;
    return direktno(put, telo, kljuc || null);                         // korisnikov besplatni Gemini, a bez ključa besplatni AI (Pollinations)
}
async function posaljiMostu(put, telo) {                               // stari lokalni most / posrednik (više se ne koristi)
    let r;
    try { r = await fetch(AI_URL + put, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(telo) }); }
    catch (e) { throw new Error(AI_URL.includes("127.0.0.1") ? "AI most nije pokrenut na računaru" : "AI nije dostupan – proverite internet"); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.greska || ("AI greška " + r.status));
    return j;
}
export async function aiDostupan() {
    return true;                                                        // besplatni AI je uvek dostupan (uz internet)
    if (!AI_URL) return false;
    try { const r = await fetch(AI_URL + "/ai/status", { cache: "no-store" }); return r.ok; } catch (e) { return false; }
}
const odgovoriTekst = p => Object.fromEntries(Object.entries((p.ai && p.ai.odgovori) || {}).map(([id, v]) => [((p.ai.pitanjaTekst || {})[id]) || id, v]));
// AI-ju se šalju manje slike (najviše 1024 px, JPEG 0.7) – brže slanje i brži odgovor; u telefonu ostaju originali
async function zaAi(blob, max = 1024, kvalitet = 0.7) {
    try {
        const bmp = await createImageBitmap(blob);
        const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
        const c = document.createElement("canvas"); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); bmp.close && bmp.close();
        return c.toDataURL("image/jpeg", kvalitet);
    } catch (e) { return uDataUrl(blob); }
}
const slikeZaAi = async lista => Promise.all(lista.slice(0, 8).map(s => zaAi(s.blob)));

export const ai = {
    analiza: async (p, slike) => posalji("/ai/analiza", { zidovi: (p.zidoviKuhinje || []).map(k => ({ levi: "levi", ceoni: "čeoni (naspram ulaza)", desni: "desni", prednji: "zid iza posmatrača" }[k])), visina: p.visina, odgovori: odgovoriTekst(p), slike: await slikeZaAi(slike) }),
    // drugi prolaz (korak 4): slike + potvrđene mere (+ prostor iz SketchUp-a) → priključci, pitanja, preporuke
    analizaMere: async (p, slike) => posalji("/ai/analiza-mere", { zidovi: (p.zidoviKuhinje || []).map(k => ({ levi: "levi", ceoni: "čeoni (naspram ulaza)", desni: "desni", prednji: "zid iza posmatrača" }[k])), visina: p.visina,
        mere: analizaSaMerama(p).izmereneMere || null, prostor: p.prostor || null, odgovori: odgovoriTekst(p), slike: await slikeZaAi(slike) }),
    predlozi: async (p, slike) => posalji("/ai/predlozi", { visina: p.visina, analiza: analizaSaMerama(p), odgovori: odgovoriTekst(p), slike: await slikeZaAi(slike.slice(0, 3)) }),
    uredjaji: lista => posalji("/ai/uredjaji", { uredjaji: lista.map(u => ({ vrsta: u.vrsta, sifra: u.sifra })) }),
    izmena: (predlog, tekst) => posalji("/ai/izmena", { predlog, tekst }),
    render: async (opis, o) => ({ blob: await renderBesplatno(opis, o) }),    // besplatni render (Pollinations), crta po opisu kuhinje i dezena
    dezeni: async (p, slike) => posalji("/ai/dezeni", { analiza: p.ai && p.ai.analiza, slike: await slikeZaAi(slike.slice(0, 2)) })
};

// Analiza sa merama koje je korisnik izmerio i potvrdio (one važe umesto procena sa slika)
function analizaSaMerama(p) {
    const a = { ...((p.ai && p.ai.analiza) || {}) }, m = p.mere;
    const am = p.ai && p.ai.analizaMere;                              // drugi prolaz (posle mera) važi ispred brze procene
    if (am) { for (const k of ["tipProstora", "prikljucci", "postojece", "stil", "preporuke", "napomena"]) if (am[k] != null) a[k] = am[k]; delete a.mereNaSlikama; delete a.pitanja; }
    if (!m || !m.potvrdjeno) return a;
    a.duzinaZidaCm = m.duzina; a.oblik = m.oblik; a.duzinaZida2Cm = m.oblik !== "ravna" ? m.duzina2 : null; a.duzinaZida3Cm = m.oblik === "U" ? m.duzina3 : null;
    a.pouzdanostDuzine = "izmereno metrom (tačno)";
    a.izmereneMere = { visinaCm: p.visina, oblik: m.oblik, duzinaZidaCm: m.duzina, duzinaZida2Cm: m.oblik !== "ravna" ? m.duzina2 : null, duzinaZida3Cm: m.oblik === "U" ? m.duzina3 : null,
        vodaOdLevogUglaCm: m.voda ?? null, strujaZaPlocuOdLevogUglaCm: m.struja ?? null, izvodAspiratoraOdLevogUglaCm: m.aspirator ?? null, zidVode: m.vodaZid || "A", zidStruje: m.strujaZid || "A", zidAspiratora: m.aspiratorZid || "A", prozor: m.prozorSirina ? { odLevogUglaCm: m.prozorOd, sirinaCm: m.prozorSirina, parapetCm: m.prozorParapet } : null,
        stubovi: ["stub", "stub2"].filter(q => m[q + "Sirina"] > 0).map(q => ({ zid: m[q + "Zid"] || "A", odLevogUglaCm: m[q + "Od"] || 0, sirinaCm: m[q + "Sirina"], dubinaCm: m[q + "Dubina"] })),
        strujaFaza: m.strujaFaza === "tro" ? "trofazna" : m.strujaFaza === "mono" ? "monofazna" : "nepoznato", ledDovod: m.led ? { postoji: m.led !== "nema", prekidac: m.led === "prekidac", odLevogUglaCm: m.ledOd ?? null, zid: m.ledZid || "A" } : null,
        napomena: "OVO SU STVARNE MERE – rasporedi moraju tačno da ih poštuju" };
    return a;
}
// Iz analize: predlog opcija plana (dužina zida, strana sudopere)
export function planIzAnalize(a) {
    const o = {};
    if (a && a.duzinaZidaCm > 100) o.duzina = Math.round(a.duzinaZidaCm / 5) * 5;
    if (a && a.oblik === "U" && a.duzinaZida2Cm > 80 && a.duzinaZida3Cm > 80) { o.oblik = "U"; o.duzina2 = Math.round(a.duzinaZida2Cm / 5) * 5; o.duzina3 = Math.round(a.duzinaZida3Cm / 5) * 5; }
    else if (a && a.oblik === "L" && a.duzinaZida2Cm > 80) { o.oblik = "L"; o.duzina2 = Math.round(a.duzinaZida2Cm / 5) * 5; }
    else if (a && a.oblik === "ravna") o.oblik = "ravna";
    const poz = (a && ((a.postojece || []).find(x => /sudoper/i.test(x.sta)) || {}).poz) ?? (a && a.prikljucci && a.prikljucci.voda && a.prikljucci.voda.poz);
    if (poz != null) o.sudopera = poz < 35 ? "levo" : poz > 65 ? "desno" : "sredina";
    const fr = a && (a.postojece || []).find(x => /fri[žz]ider/i.test(x.sta));
    if (fr) o.frizider = "samostojeci";
    return o;
}
