// 📍 Adresa → mesto na mapi (traženo 25.12.): kad lokacija telefona ne radi, upišu se grad i ulica.
// Javni servis Nominatim (OpenStreetMap), najviše jedan upit u sekundi. Šalju se samo ulica i grad, bez imena i telefona.
const bezKvacica = t => String(t || "").toLowerCase().replace(/đ/g, "dj").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
let poslednji = 0;
async function upit(parametri) {
    const cekaj = poslednji + 1100 - Date.now(); if (cekaj > 0) await new Promise(r => setTimeout(r, cekaj)); poslednji = Date.now();
    const prekid = new AbortController(), t = setTimeout(() => prekid.abort(), 12000);
    try {
        const r = await fetch("https://nominatim.openstreetmap.org/search?" + new URLSearchParams({ format: "jsonv2", limit: "5", addressdetails: "1", "accept-language": "sr-Latn,sr,en", ...parametri }), { signal: prekid.signal });
        if (!r.ok) throw new Error("mapa trenutno nije dostupna (" + r.status + ")");
        return await r.json();
    } catch (e) { throw /^mapa/.test(e.message) ? e : new Error("nema veze sa mapom"); } finally { clearTimeout(t); }
}
const mesto = (x, tacnost) => ({ lat: Number(x.lat), lon: Number(x.lon), nadjeno: String(x.display_name || "").split(",").map(q => q.trim()).filter(q => !/^\d{5}$/.test(q)).slice(0, 4).join(", "), nivo: tacnost });
// { lat, lon, nadjeno, nivo: "kuća" | "ulica" | "grad" } ili null; pogodak u drugom gradu se ne prihvata
export async function nadjiAdresu(grad, ulica) {
    grad = String(grad || "").trim(); ulica = String(ulica || "").trim(); if (!grad) return null;
    const g = bezKvacica(grad), uGradu = l => (l || []).filter(x => bezKvacica(x.display_name).includes(g)), saUlicom = l => uGradu(l).find(x => (x.address || {}).road || (x.address || {}).house_number);
    if (ulica) {
        const x = saUlicom(await upit({ street: ulica, city: grad, countrycodes: "rs" })) || saUlicom(await upit({ q: `${ulica}, ${grad}`, countrycodes: "rs" }));
        if (x) return mesto(x, (x.address || {}).house_number ? "kuća" : "ulica");
    }
    const m = (await upit({ city: grad, countrycodes: "rs" }))[0] || uGradu(await upit({ q: grad, countrycodes: "rs" }))[0];
    return m ? mesto(m, "grad") : null;
}
