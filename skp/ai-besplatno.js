// Besplatan AI bez naloga i ključa: Pollinations.ai (tekst/analiza i slike za render).
// Šalje se samo ono što je potrebno za taj zahtev (opis kuhinje, umanjene slike prostora) – samo kad korisnik klikne.
const TEKST = "https://text.pollinations.ai/openai";
const SLIKA = "https://image.pollinations.ai/prompt/";
const pauza = ms => new Promise(r => setTimeout(r, ms));

// slike: [{ mime, b64 }]
export async function pitajBesplatno(prompt, slike = [], { json = true } = {}) {
    const content = [{ type: "text", text: prompt }, ...slike.map(s => ({ type: "image_url", image_url: { url: `data:${s.mime};base64,${s.b64}` } }))];
    let poslednja;
    for (let pokusaj = 0; pokusaj < 3; pokusaj++) {
        try {
            const r = await fetch(TEKST, { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ model: "openai", messages: [{ role: "user", content }], ...(json ? { response_format: { type: "json_object" } } : {}), temperature: 0.4 }) });
            const j = await r.json().catch(() => ({}));
            if (r.ok) {
                const t = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
                if (t) return t;
                poslednja = new Error("besplatni AI nije vratio odgovor");
            } else poslednja = new Error(r.status === 429 ? "Besplatni AI je zauzet – pokušajte za minut." : "Besplatni AI greška " + r.status);
            if (r.status && ![429, 500, 502, 503, 504].includes(r.status) && !r.ok) throw poslednja;
        } catch (e) { poslednja = e; }
        await pauza(4000 * (pokusaj + 1));
    }
    throw poslednja;
}

// Reči iz naziva dezena → engleski (model za slike bolje razume)
const RECI = [[/hrast/i, "oak"], [/orah/i, "walnut"], [/jasen/i, "ash wood"], [/bukv/i, "beech"], [/tre[sš]nj/i, "cherry wood"], [/bel[aoi]/i, "white"], [/crn[aoi]/i, "black"],
    [/siv[aoi]/i, "grey"], [/antracit/i, "anthracite"], [/beton/i, "concrete"], [/mermer/i, "marble"], [/kamen/i, "stone"], [/granit/i, "granite"], [/sjaj/i, "high gloss"], [/\bmat\b/i, "matt"],
    [/be[žz]/i, "beige"], [/zelen/i, "green"], [/plav/i, "blue"], [/krem/i, "cream"], [/ka[sš]mir/i, "cashmere"], [/taupe|tope/i, "taupe"], [/metal|alu/i, "metal"], [/prirodn/i, "natural"], [/tamn/i, "dark"], [/svetl/i, "light"]];
export const engleski = naziv => { const n = String(naziv || ""), r = RECI.filter(([re]) => re.test(n)).map(([, e]) => e); return (r.length ? r.join(" ") : "") + (n ? ` (${n.replace(/^(Univer|Radna ploča|Compact|MDF|Iverica)\s*\d*(,\d)?\s*mm\s*/i, "").slice(0, 40)})` : ""); };

// Realistični render: slika po opisu (ne menja fotografiju prostora – crta novu sliku iste kuhinje)
export async function renderBesplatno(opis, { sirina = 1024, visina = 768, seed } = {}) {
    const prompt = `Photorealistic interior photo of a new custom made kitchen, ${opis}. Natural daylight, realistic materials, sharp details, wide angle, professional interior photography, no people, no text.`.slice(0, 1800);
    const url = SLIKA + encodeURIComponent(prompt) + `?width=${sirina}&height=${visina}&nologo=true&model=flux&seed=${seed ?? Math.floor(Math.random() * 1e6)}`;
    let poslednja;
    for (let pokusaj = 0; pokusaj < 2; pokusaj++) {
        try {
            const r = await fetch(url);
            if (r.ok && /^image\//.test(r.headers.get("content-type") || "")) return await r.blob();
            poslednja = new Error("render servis greška " + r.status);
        } catch (e) { poslednja = new Error("render servis nije dostupan – proverite internet"); }
        await pauza(5000);
    }
    throw poslednja;
}
