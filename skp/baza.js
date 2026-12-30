// Čuvanje u telefonu (IndexedDB): projekti i slike. Ništa ne ide na internet.
const IME = "mist-kuhinja", VERZIJA = 1;
let dbObecanje = null;

function otvori() {
    if (dbObecanje) return dbObecanje;
    dbObecanje = new Promise((ok, greska) => {
        const r = indexedDB.open(IME, VERZIJA);
        r.onupgradeneeded = () => {
            const db = r.result;
            if (!db.objectStoreNames.contains("projekti")) db.createObjectStore("projekti", { keyPath: "id" });
            if (!db.objectStoreNames.contains("slike")) db.createObjectStore("slike", { keyPath: "id" }).createIndex("projekat", "projekatId");
        };
        r.onsuccess = () => ok(r.result);
        r.onerror = () => greska(r.error);
    });
    return dbObecanje;
}
async function radnja(prodavnice, tip, fn) {
    const db = await otvori();
    return new Promise((ok, greska) => {
        const t = db.transaction(prodavnice, tip);
        let rezultat;
        Promise.resolve(fn(t)).then(v => rezultat = v);
        t.oncomplete = () => ok(rezultat);
        t.onerror = () => greska(t.error);
        t.onabort = () => greska(t.error || new Error("prekinuto"));
    });
}
const zahtev = r => new Promise((ok, greska) => { r.onsuccess = () => ok(r.result); r.onerror = () => greska(r.error); });

export const noviId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const nadzor = {};                                               // izmene.js: šta je bilo pre izmene, da može da se vrati
export const projekti = {
    sve: () => radnja(["projekti"], "readonly", t => zahtev(t.objectStore("projekti").getAll()))
        .then(l => l.sort((a, b) => (b.izmenjen || "").localeCompare(a.izmenjen || ""))),
    uzmi: id => radnja(["projekti"], "readonly", t => zahtev(t.objectStore("projekti").get(id))),
    sacuvaj: p => { if (p.__probno) return Promise.resolve(p.id); p.izmenjen = new Date().toISOString(); return radnja(["projekti"], "readwrite", async t => { const q = t.objectStore("projekti"), pre = nadzor.projekat && await zahtev(q.get(p.id)); if (nadzor.projekat) nadzor.projekat(p, pre); return zahtev(q.put(p)); }).then(r => { dispatchEvent(new Event("mist-sacuvano")); return r; }); },
    // posle preračuna: vreme izmene se menja samo ako je korisnik nešto promenio, inače stara kopija sa ovog uređaja izgleda novija i pregazi onu sa drugog (30.12.)
    sacuvajObracun: p => { if (p.__probno) return Promise.resolve(p.id); return radnja(["projekti"], "readwrite", async t => { const q = t.objectStore("projekti"), pre = await zahtev(q.get(p.id)), isto = !!(pre && pre.izmenjen && nadzor.isto && nadzor.isto(pre, p)); p.izmenjen = isto ? pre.izmenjen : new Date().toISOString(); if (nadzor.projekat) nadzor.projekat(p, pre); return zahtev(q.put(p)); }).then(r => { dispatchEvent(new Event("mist-sacuvano")); return r; }); },
    // bez promene vremena izmene (sinhronizacija: projekat sa drugog uređaja zadržava svoje vreme)
    sacuvajTiho: p => p.__probno ? Promise.resolve(p.id) : radnja(["projekti"], "readwrite", t => zahtev(t.objectStore("projekti").put(p))),
    obrisi: id => radnja(["projekti", "slike"], "readwrite", async t => {
        if (nadzor.obrisan) nadzor.obrisan(id);
        t.objectStore("projekti").delete(id);
        const kljucevi = await zahtev(t.objectStore("slike").index("projekat").getAllKeys(id));
        kljucevi.forEach(k => t.objectStore("slike").delete(k));
    })
};

export const slike = {
    zaProjekat: projekatId => radnja(["slike"], "readonly", t => zahtev(t.objectStore("slike").index("projekat").getAll(projekatId)))
        .then(l => l.sort((a, b) => a.datum.localeCompare(b.datum))),
    dodaj: (projekatId, blob) => {
        const s = { id: noviId(), projekatId, blob, datum: new Date().toISOString() };
        return radnja(["slike"], "readwrite", t => zahtev(t.objectStore("slike").put(s))).then(() => { if (nadzor.dodata) nadzor.dodata(s); return s; });
    },
    vrati: s => radnja(["slike"], "readwrite", t => zahtev(t.objectStore("slike").put(s))),
    obrisi: id => radnja(["slike"], "readwrite", async t => { const q = t.objectStore("slike"), pre = nadzor.brisana && await zahtev(q.get(id)); if (pre) nadzor.brisana(pre); return zahtev(q.delete(id)); })
};

// Smanjuje sliku pre čuvanja (najduža strana 1600 px, JPEG 82%), da telefon ne napuni memoriju.
export async function smanji(fajl, max = 1600, kvalitet = 0.82) {
    const bmp = await createImageBitmap(fajl, { imageOrientation: "from-image" }).catch(() => null);
    if (!bmp) return fajl;
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close && bmp.close();
    return new Promise(ok => c.toBlob(b => ok(b || fajl), "image/jpeg", kvalitet));
}
