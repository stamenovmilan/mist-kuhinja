// Besplatan AI bez naloga i ključa: Pollinations.ai (tekst/analiza).
// Šalje se samo ono što je potrebno za taj zahtev (opis kuhinje, umanjene slike prostora) – samo kad korisnik klikne.
const TEKST = "https://text.pollinations.ai/openai";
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
