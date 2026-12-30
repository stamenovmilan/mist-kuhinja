// Radi i bez interneta: cela aplikacija je sačuvana na uređaju (jedna verzija u celini), slike dezena u posebnom kešu koji ostaje i posle nove verzije.
// Nova verzija se preuzima u pozadini; tek kad je ceo skup fajlova stigao, zamenjuje staru.
const VERZIJA = "2.95.0", KES = "mist-kuhinja-" + VERZIJA, SLIKE = "mist-slike-2";   // -2: male slike dezena okrenute (god levo-desno, 22.12.) – stari keš se briše
const OSNOVA = ["./", "index.html", "stil.css", "app.js", "grupe.js", "sudopere.js", "diht.js", "busenje.js", "uredjaji3d.js", "ledboja.js", "dezenkupca.js", "instkupac.js", "podaci/dezeni-kupac.json", "uredjaji.js", "podaci/uredjaji.json", "izmene.js", "racun.js", "razmak.js", "izbor.js", "struja.js", "tvset.js", "obloga.js", "slaganje.js", "pametni.js", "odozgo.js", "tlocrt.js", "pojmovi.js", "prvastrana.js", "trimere.js", "zvuk.js", "sank.js", "zelje.js", "rucice.js", "slobodan.js", "linije.js", "baza.js", "merac.js", "sada.js", "izvoz3d.js", "alatke.js", "merac-crtez.js", "okov.js", "hvat.js", "komad.js", "krug.js", "useci.js", "usek.js", "ugaol.js", "nizizid.js", "cnc.js", "plan.js", "pravila.js", "crtez.js", "obracun.js", "tabla.js", "brzo.js", "selco.js", "excel.js", "lokacija.js", "ai.js", "ai-direktno.js", "ai-upiti.js", "podesavanja.js", "ai-besplatno.js", "izvestaj.js", "model3d.js", "github.js", "linkovi.js", "laser.js", "merenje.js", "merenje/index.html", "merenje-prikaz.js", "cenovnik.js", "spoljni.js", "garderober.js", "ilustracije.js", "izrada.js", "kant.js", "pregled3d.js", "kupac3d.js", "investitor.js", "provera.js", "provera.html", "investitor.html", "podaci/cene-okova.json", "manifest.webmanifest", "podaci/dezeni.json", "ikone/logo.png", "ikone/dezeni-traka.jpg", "slova/bricolage.woff2", "slova/bricolage-ext.woff2", "slova/onest.woff2", "slova/onest-ext.woff2", "ikone/konfirmator-192.png", "ikone/konfirmator-512.png"];
const ADRESE = new Set(OSNOVA.map(u => new URL(u, self.registration.scope).pathname));

// ?v= da se ne dobije stari fajl iz međukeša; ako app.js još nije iz ove verzije, uvođenje se prekida i pokušava ponovo kasnije
async function uzmi(u) {
    const r = await fetch(new Request(u + "?v=" + VERZIJA, { cache: "reload" }));
    if (!r.ok) throw new Error(u + " " + r.status);
    const b = await r.blob();
    if (u === "app.js" && !(await b.text()).includes(`"${VERZIJA}"`)) throw new Error("app.js nije verzija " + VERZIJA);
    return new Response(b, { headers: { "Content-Type": r.headers.get("Content-Type") || b.type } });
}
self.addEventListener("install", e => e.waitUntil((async () => {
    const svi = await Promise.all(OSNOVA.map(async u => [u, await uzmi(u)])), c = await caches.open(KES);
    for (const [u, r] of svi) await c.put(u, r);
    await self.skipWaiting();
})()));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== KES && x !== SLIKE && x !== "mist-dezeni-kupac").map(x => caches.delete(x)))).then(() => self.clients.claim())));

// slike: iz keša, a prvi put sa interneta; bez interneta mala slika dezena
async function slika(zahtev, mala) {
    const c = await caches.open(SLIKE), ima = await c.match(zahtev, { ignoreVary: true });
    if (ima) return ima;
    try { const r = await fetch(zahtev); if (r.ok || r.type === "opaque") c.put(zahtev, r.clone()).catch(() => { }); return r; }
    catch (g) { const m = mala && await c.match(mala); if (m) return m; throw g; }
}
self.addEventListener("fetch", e => {
    const url = new URL(e.request.url);
    if (e.request.method !== "GET") return;
    const mala = () => new URL("podaci/dezeni-mini/" + url.pathname.split("/").pop(), self.registration.scope).href;
    if (url.hostname.endsWith("pinoles.com") && /\/wp-content\/uploads\//.test(url.pathname)) { e.respondWith(slika(e.request, mala())); return; }
    if (url.origin !== location.origin) return;
    if (/\/podaci\/dezeni-/.test(url.pathname)) { e.respondWith(slika(e.request, /dezeni-slike/.test(url.pathname) ? mala() : null)); return; }
    if (ADRESE.has(url.pathname) && !url.searchParams.has("v")) e.respondWith((async () => (await (await caches.open(KES)).match(e.request, { ignoreSearch: true, ignoreVary: true })) || fetch(e.request))());
});
