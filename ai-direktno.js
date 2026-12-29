// AI direktno sa telefona, ključem korisnika (njegov besplatni Gemini sa Google naloga – Google AI Studio).
// Isti upiti kao most i Cloudflare posrednik (ai-upiti.js se pravi iz most/upiti.mjs alatom posrednik-ai/spoji.mjs).
import { upitAnaliza, upitAnalizaSaMerama, upitPredlozi, upitIzmena, upitDezeni } from "./ai-upiti.js";
import { pitajBesplatno } from "./ai-besplatno.js";

const API = "https://generativelanguage.googleapis.com/v1beta";
let izabraniModel = null, rezervni = [], kesKljuc = null;
const pauza = ms => new Promise(r => setTimeout(r, ms));

export async function model(kljuc) {
    if (izabraniModel && kesKljuc === kljuc) return izabraniModel;
    const r = await fetch(`${API}/models?pageSize=200`, { headers: { "x-goog-api-key": kljuc } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || ("Gemini " + r.status));
    const lista = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes("generateContent"))
        .map(m => m.name.replace(/^models\//, "")).filter(n => /^gemini-\d+(\.\d+)?-flash$/.test(n));
    const v = n => parseFloat(n.match(/^gemini-(\d+(?:\.\d+)?)/)[1]);
    lista.sort((a, b) => v(b) - v(a));
    rezervni = lista.slice(1, 4); izabraniModel = lista[0] || "gemini-flash-latest"; kesKljuc = kljuc;
    return izabraniModel;
}
// bez Gemini ključa (ili kad je dnevna Gemini kvota potrošena): besplatni AI (Pollinations)
async function pitaj(kljuc, prompt, slike = [], o = {}) {
    if (!kljuc) return pitajBesplatno(prompt, slike, { json: !o.pretraga });
    try { return await pitajGemini(kljuc, prompt, slike, o); }
    catch (e) { if (e.status === 429 || e.status === 503) return pitajBesplatno(prompt, slike, { json: !o.pretraga }); throw e; }
}
async function pitajGemini(kljuc, prompt, slike = [], { pretraga = false } = {}) {
    const glavni = await model(kljuc);
    let poslednja;
    for (const m of [glavni, ...rezervni]) {
        for (let pokusaj = 0; pokusaj < 2; pokusaj++) {
            const delovi = [...slike.map(s => ({ inline_data: { mime_type: s.mime, data: s.b64 } })), { text: prompt }];
            const telo = pretraga
                ? { contents: [{ role: "user", parts: delovi }], tools: [{ google_search: {} }], generationConfig: { temperature: 0.2 } }
                : { contents: [{ role: "user", parts: delovi }], generationConfig: { responseMimeType: "application/json", temperature: 0.4 } };
            const r = await fetch(`${API}/models/${m}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": kljuc }, body: JSON.stringify(telo) });
            const j = await r.json().catch(() => ({}));
            if (r.ok) {
                const tekst = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(p => p.text || "").join("");
                if (tekst) return tekst;
                poslednja = new Error("Gemini nije vratio odgovor"); break;
            }
            poslednja = Object.assign(new Error(r.status === 429 ? "Dnevna besplatna kvota je potrošena – pokušajte sutra." : ((j.error && j.error.message) || ("Gemini " + r.status))), { status: r.status });
            if (![429, 500, 503].includes(r.status)) throw poslednja;
            await pauza(1500 * (pokusaj + 1));
        }
    }
    throw poslednja;
}
const json = t => { const s = String(t).replace(/```(?:json)?/g, "").trim(), a = s.indexOf("{"), b = s.lastIndexOf("}"); if (a < 0 || b < a) throw new Error("AI nije vratio JSON"); return JSON.parse(s.slice(a, b + 1)); };
const slike = l => (l || []).slice(0, 8).map(u => ({ mime: (String(u).match(/^data:([^;,]+)/) || [])[1] || "image/jpeg", b64: String(u).replace(/^data:[^,]+,/, "") }));
function ocisti(p) {
    const pl = p.plan || {}, jedno = (v, d, pod) => d.includes(v) ? v : pod, broj = (v, a, b, pod) => Number.isFinite(Number(v)) ? Math.min(b, Math.max(a, Math.round(Number(v)))) : pod;
    p.plan = { oblik: jedno(pl.oblik, ["ravna", "L", "U"], "ravna"), duzina: broj(pl.duzina, 120, 800, 300), duzina2: pl.oblik === "L" || pl.oblik === "U" ? broj(pl.duzina2, 90, 800, 240) : null, duzina3: pl.oblik === "U" ? broj(pl.duzina3, 90, 800, 240) : null,
        sudoperaZid: jedno(pl.sudoperaZid, ["A", "B", "C"], "A"), sudopera: jedno(pl.sudopera, ["levo", "sredina", "desno"], "levo"), masina: [0, 45, 60].includes(Number(pl.masina)) ? Number(pl.masina) : 60,
        rerna: jedno(pl.rerna, ["donji", "visokar", "ne"], "donji"), frizider: jedno(pl.frizider, ["samostojeci", "ugradni", "ne"], "samostojeci"), visokar: !!pl.visokar,
        gornji: pl.gornji !== false, led: pl.led !== false, ploca: jedno(pl.ploca, ["velika", "mala"], "velika"), plocaTip: jedno(pl.plocaTip, ["indukciona", "obicna"], "indukciona"), rucice: pl.rucice !== false };
    delete p.dezeni; return p;
}
let DEZENI = null;
async function katalog() { if (!DEZENI) DEZENI = (await (await fetch("podaci/dezeni.json")).json()).dezeni; return DEZENI; }

// isti „putevi“ kao most i posrednik
export async function direktno(put, b, kljuc) {
    if (put === "/ai/analiza") return json(await pitaj(kljuc, upitAnaliza({ visina: b.visina, odgovori: b.odgovori, brojSlika: (b.slike || []).length, zidovi: b.zidovi || [] }), slike(b.slike)));
    if (put === "/ai/analiza-mere") return json(await pitaj(kljuc, upitAnalizaSaMerama({ visina: b.visina, mere: b.mere, prostor: b.prostor, odgovori: b.odgovori, brojSlika: (b.slike || []).length, zidovi: b.zidovi || [] }), slike(b.slike)));
    if (put === "/ai/predlozi") { const r = json(await pitaj(kljuc, upitPredlozi({ analiza: b.analiza, visina: b.visina, odgovori: b.odgovori }), slike(b.slike))); r.predlozi = (r.predlozi || []).slice(0, 3).map(ocisti); return r; }
    if (put === "/ai/izmena") { const r = json(await pitaj(kljuc, upitIzmena({ predlog: b.predlog, tekst: b.tekst }))); if (r.predlog) ocisti(r.predlog); return r; }
    if (put === "/ai/dezeni") {
        const d = await katalog(), kat = d.filter(x => x.m === "F").map(x => `${x.s} | ${x.n} | ${x.v} | ${x.p || "-"} | ${x.m} | ${Math.round(x.c)}/${x.j}`).join("\n");
        const r = json(await pitaj(kljuc, upitDezeni({ analiza: b.analiza, katalog: kat }), slike(b.slike)));
        r.dezeni = (r.dezeni || []).filter(s => d.some(x => x.s === s && x.m === "F")).slice(0, 10); return r;
    }
    if (put === "/ai/uredjaji") {
        const lista = (b.uredjaji || []).filter(u => u && u.sifra).slice(0, 8);
        const upit = `Ti si pomoćnik stolara koji pravi kuhinje po meri. Za svaki kućni uređaj iz liste pronađi na internetu TAČNE mere po šifri modela, i za ugradne mere niše.
Lista (vrsta, šifra): ${JSON.stringify(lista)}
Vrati SAMO JSON: {"uredjaji":[{"sifra":"...","vrsta":"...","proizvodjac":"...","naziv":"...","ugradni":true,"sirinaCm":0,"visinaCm":0,"dubinaCm":0,"nisaSirinaCm":null,"nisaSirinaDoCm":null,"nisaVisinaCm":null,"nisaVisinaDoCm":null,"nisaDubinaCm":null,"brojVrata":null,"brojRingli":null,"indukciona":null,"izvor":"","pouzdano":true}]}
Mere u cm. Niša: najmanja i najveća (Do) širina i visina, a dubina je najmanja potrebna. Ako nije sigurno: "pouzdano": false i null – NIKAD ne izmišljaj.`;
        if (!kljuc) throw new Error("za pretragu interneta treba Google ključ");   // besplatni AI bez pretrage izmišlja mere
        return json(await pitajGemini(kljuc, upit, [], { pretraga: true }));
    }
    throw new Error("nepoznat AI zahtev");
}
