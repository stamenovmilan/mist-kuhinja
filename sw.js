// Radi i bez interneta: osnova aplikacije iz keša, slike dezena se keširaju kad se prvi put prikažu.
const KES = "mist-kuhinja-1.55.0";
const OSNOVA = ["./", "index.html", "stil.css", "app.js", "baza.js", "okov.js", "plan.js", "crtez.js", "obracun.js", "tabla.js", "ai.js", "ai-direktno.js", "ai-upiti.js", "podesavanja.js", "ai-besplatno.js", "izvestaj.js", "model3d.js", "github.js", "laser.js", "cenovnik.js", "spoljni.js", "garderober.js", "ilustracije.js", "izrada.js", "podaci/cene-okova.json", "manifest.webmanifest", "podaci/dezeni.json", "ikone/logo.png", "ikone/ikona-192.png", "ikone/ikona-512.png"];

self.addEventListener("install", e => { e.waitUntil(caches.open(KES).then(c => c.addAll(OSNOVA.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
    e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== KES).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
    const url = new URL(e.request.url);
    if (e.request.method !== "GET") return;
    // Slike dezena sa Pinolesa: iz keša, a prvi put sa interneta
    if (url.hostname.endsWith("pinoles.com") && /\/wp-content\/uploads\//.test(url.pathname)) {
        e.respondWith(caches.open(KES + "-slike").then(async c => (await c.match(e.request)) ||
            fetch(e.request).then(r => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()); return r; })));
        return;
    }
    // Aplikacija: prvo internet (nova verzija), bez interneta iz keša
    if (url.origin === location.origin) {
        e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { if (r.ok) caches.open(KES).then(c => c.put(e.request, r.clone())); return r; })   // uvek proveri novu verziju
            .catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
    }
});
