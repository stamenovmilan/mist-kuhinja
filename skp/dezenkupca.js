// 🎨 Kupac bira dezene u 3D pregledu (29.12.): klik na donja vrata menja sva donja, svaki deo nameštaja za sebe.
// Slika dezena se učita tek kad se dezen izabere i ostaje na uređaju. Izbor se čuva na uređaju kupca i može da se pošalje majstoru.
// U izboru su samo šifre dezena: bez imena, telefona i cena.
const nz = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "dj");
export const NAZIVI = { donja: "Donja vrata i cokla", gornja: "Vrata visećih", boks: "Boksevi", maske: "Deko maske", lajsne: "Deko lajsne", friz: "Frižider", vf: "Vertikalna fioka", stub: "Stub", radna: "Radna ploča", obloga: "Obloga zida", sank: "Šank", tvram: "Ram TV boksa", tvpolica: "TV polica", lamele: "Lamele" };
const RED = Object.keys(NAZIVI);
const gdeJe = (e, n) => /friz/.test(e) ? "friz" : /vertikalna fioka/.test(e) || /^vf /.test(n) ? "vf" : /stub/.test(e) ? "stub" : /boks/.test(e) && !/^tv/.test(e) ? "boks" : /gornj|visec/.test(e) ? "gornja" : "donja";
// kom delu nameštaja pripada ploča; x = { naziv, element (nazivi svih sklopova u kojima je), vrsta, dezen }
function sektorDela(x) {
    const n = nz(x.naziv), e = nz(x.element); if (/^tv polica/.test(e) && /stranica police|ledja police|ploca police/.test(n)) return "tvpolica"; if (/^ledja/.test(n) && /dezen fronta/.test(n)) return gdeJe(e, n);
    if (/^(ledja|staklo|ogledalo|alu)/.test(x.vrsta || "") || /^(ledja|gola profil|ogledalo|maskica uticnice)/.test(n)) return null;
    if (/ obloge$|^obloga zida/.test(n) || /^obloga zida/.test(e)) return "obloga"; if (/radna plo/.test(n) || x.vrsta === "radna") return "radna";
    if (/^(sank|ostrvo)/.test(e) && /front|vrata|mask|lajsn|cokl|gornja ploca sanka|dezen fronta/.test(n)) return "sank";
    if (/^tv lamel|lamel/.test(e) && !/podloga|letva/.test(n)) return "lamele"; if (/^tv boks/.test(e) && /rama boksa|ploca boksa/.test(n)) return "tvram";
    const gde = () => gdeJe(e, n);
    if (/cokl/.test(n)) return "donja";                                       // cokla uvek ide sa donjim vratima
    if (/lajsn/.test(n)) return "lajsne"; if (/rasponka ugla.*prednja|maska ugla/.test(n)) return "donja";
    if (/mask/.test(n)) return /dezen korpusa/.test(n) ? null : "maske";
    if (x.vrsta === "front" || /^(vrata|klapna|slepi front|front|vf front)|(^| )front$|dezen fronta/.test(n)) return gde();
    return x.vrsta === "maska" ? "maske" : null;
}
// ceo spisak odjednom: ploča korpusa u dezenu vrata (npr. dno visećeg) ide sa vratima svog elementa; inače korpus ostaje kakav jeste
export function sektori(l) {
    const s = l.map(sektorDela), glavni = f => { const c = new Map(); l.forEach((x, i) => { if (f(x, i) && x.dezen) c.set(x.dezen, (c.get(x.dezen) || 0) + 1); }); return ([...c].sort((a, b) => b[1] - a[1])[0] || [])[0]; }, korpus = glavni((x, i) => !s[i] && x.vrsta !== "ledja"), poS = new Map();
    l.forEach((x, i) => { if (s[i] || !x.dezen || x.dezen === korpus || /^(ledja|staklo|ogledalo|alu)/.test(x.vrsta || "") || /dezen korpusa/.test(nz(x.naziv))) return; const kao = sektorDela({ naziv: "vrata", element: x.element, vrsta: "front" }); if (!poS.has(kao)) poS.set(kao, glavni((y, j) => s[j] === kao)); if (poS.get(kao) === x.dezen) s[i] = kao; });
    return s;
}
const lanac = (g, po) => { const l = []; for (let q = g, i = 0; q && i < 6; q = q.rod != null ? po.get(q.rod) : null, i++) l.push(q.naziv || ""); return l.filter(t => !/^mist kuhinja|^kuhinja$/i.test(t)).join(" / "); };
export function sektoriModela(podaci, dezenZa) {
    const po = new Map(podaci.grupe.map(g => [g.id, g])), l = podaci.ploce.map(x => ({ naziv: x.naziv, element: lanac(po.get(x.g), po).replace(/^mist – /i, ""), vrsta: x.vrsta, dezen: (dezenZa(x) || {}).s })), s = sektori(l);
    return new Map(podaci.ploce.map((x, i) => [x, s[i]]));
}
const kuhinja = ima => ["gornja", "boks", "radna"].some(k => ima.has(k));
export const nazivSektora = (k, ima) => k === "donja" && !kuhinja(ima) ? ima.has("tvram") || ima.has("tvpolica") ? "Vrata" : "Vrata i cokla" : NAZIVI[k] || k;

// ---------- dezeni ----------
let katalog = null;
export const ucitajKatalog = () => katalog || (katalog = fetch(new URL("podaci/dezeni-kupac.json", import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => j.dezeni).catch(e => { katalog = null; throw e; }));
const otisak = t => { let h = 5381; for (const c of String(t)) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36).slice(0, 4); };
export const kljucDezena = d => `${d.s}|${otisak(d.n)}`;                    // ista šifra postoji i kao univer i kao MDF, pa ide i otisak naziva
export const nadjiDezen = (svi, k) => { const [s, o] = String(k).split("|"); return svi.find(d => d.s === s && (!o || otisak(d.n) === o)) || null; };
export const kratakNaziv = d => String(d.n || "").replace(d.s, "").replace(/^(univer|mdf|radna ploča|fenix mdf)\s*/i, "").replace(/\b\d+(,\d+)?\s*mm\b/gi, "").replace(/\s+/g, " ").trim();
const opisD = d => `${d.s} ${kratakNaziv(d)}`.trim();
// ove slike proizvođača imaju god položeno, a boje su skoro iste u oba pravca, pa automatika to ne prepozna (provera 29.12.)
export const POLOZEN_GOD = /^K35[456] PW$/;
// slika izabranog dezena ostaje na uređaju: sledeći put se ne preuzima
export async function slikaSaUredjaja(src) {
    try { const c = await caches.open("mist-dezeni-kupac"); let r = await c.match(src); if (!r) { r = await fetch(src); if (!r.ok) return src; await c.put(src, r.clone()); } return URL.createObjectURL(await r.blob()); } catch (e) { return src; }
}
// ---------- izbor kao kratak tekst: u linku, na uređaju i u bazi ----------
const uB = t => btoa(String.fromCharCode(...new TextEncoder().encode(t))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), izB = t => new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)));
export const uKod = izbori => uB(JSON.stringify(izbori));                     // [[broj projekta u linku, deo, dezen], …]
export function izKoda(t) { try { const l = JSON.parse(izB(String(t || ""))); return Array.isArray(l) ? l.filter(q => Array.isArray(q) && Number.isInteger(q[0]) && NAZIVI[q[1]] && typeof q[2] === "string" && q[2].length < 40).slice(0, 200) : []; } catch (e) { return []; } }
export const tekstIzbora = (izbor, ima, svi) => RED.filter(k => izbor[k]).map(k => { const d = nadjiDezen(svi, izbor[k]); return `${nazivSektora(k, ima)}: ${d ? opisD(d) : izbor[k].split("|")[0]}`; });

// ---------- mala baza (Google Firestore): izbor stiže pravo u projekat ----------
const DOK = (baza, id) => `https://firestore.googleapis.com/v1/projects/${baza}/databases/(default)/documents/izbori/${id}`;
export const ISPRAVNA_BAZA = /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/, ISPRAVAN_ID = /^[a-z0-9]{24}$/;
export const noviIdIzbora = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), v => "abcdefghijklmnopqrstuvwxyz0123456789"[v % 36]).join("");
export const PRAVILA = `rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /izbori/{id} {
      allow get, delete: if id.matches('^[a-z0-9]{24}$');
      allow create, update: if id.matches('^[a-z0-9]{24}$')
        && request.resource.data.keys().hasOnly(['k', 't'])
        && request.resource.data.k is string && request.resource.data.k.size() < 6000
        && request.resource.data.t is int;
    }
  }
}`;
const zahtev = async (u, o = {}) => { const k = new AbortController(), t = setTimeout(() => k.abort(), 12000); try { return await fetch(u, { cache: "no-store", ...o, signal: k.signal }); } finally { clearTimeout(t); } };
export async function posaljiUBazu(baza, id, kod) {
    const r = await zahtev(DOK(baza, id), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: { k: { stringValue: kod }, t: { integerValue: String(Date.now()) } } }) });
    if (!r.ok) throw new Error(r.status === 403 ? "pravila baze ne dozvoljavaju upis" : r.status === 404 ? "baza ne postoji" : r.status === 429 ? "baza je danas puna" : "greška " + r.status);
}
export async function primiIzBaze(baza, id) { const r = await zahtev(DOK(baza, id)); if (r.status === 404) { const t = await r.text(); if (/database/i.test(t) && /does not exist/i.test(t)) throw new Error("baza ne postoji"); return null; } if (!r.ok) throw new Error(r.status === 403 ? "pravila baze ne dozvoljavaju čitanje" : "greška " + r.status); const f = (await r.json()).fields || {}; return f.k ? { kod: f.k.stringValue || "", vreme: Number((f.t || {}).integerValue) || Date.now() } : null; }
export async function obrisiIzBaze(baza, id) { const r = await zahtev(DOK(baza, id), { method: "DELETE" }); if (!r.ok && r.status !== 404) throw new Error("greška " + r.status); }

// ---------- prikaz ----------
const el = (t, k, ...d) => { const e = document.createElement(t); if (k) e.className = k; e.append(...d.filter(x => x != null)); return e; };
const dugme = (t, k, f, n) => { const b = el("button", k, t); b.type = "button"; b.addEventListener("click", f); if (n) { b.title = n; b.setAttribute("aria-label", n); } return b; };
const uspravna = d => d.v === "D" ? " uspravno" : "";                          // male slike su položene (god levo-desno)
const uzorak = d => { const s = el("span", "kd-uzorak" + (d && d.mini ? uspravna(d) : "")); if (!d) return s; const i = new Image(); i.loading = "lazy"; i.alt = ""; i.src = d.mini ? new URL(d.mini, import.meta.url).href : d.slika ? new URL(d.slika, import.meta.url).href : d.img || ""; s.append(i); return s; };
/** o: { ima: Set sektora, sada: sektor → dezen iz projekta, zameni(sektor, dezen|null) → bool, istakni(sektor), kljuc, pocetni, posalji({ izbor, svi, ima }), naPromenu, naOtvaranje(da) } */
export function izborDezena(o) {
    const L = "mist-izbor-dezena:" + (o.kljuc || ""), panel = el("aside", "kd-panel"); panel.setAttribute("aria-label", "Izbor dezena"); panel.hidden = true;
    let svi = null, deo = null, grupa = "", trazi = "", izbor = {}, nazad = [], napred = [], radi = Promise.resolve(), stanje = "";
    const upamti = () => { if (o.kljuc) try { if (Object.keys(izbor).length) localStorage.setItem(L, JSON.stringify(izbor)); else localStorage.removeItem(L); } catch (e) { } if (o.naPromenu) o.naPromenu({ ...izbor }); };
    const postavi = nov => { const pre = izbor; izbor = nov; crtaj(); return radi = radi.then(async () => { for (const k of new Set([...Object.keys(pre), ...Object.keys(nov)])) if (pre[k] !== nov[k]) { const d = nov[k] ? nadjiDezen(svi, nov[k]) : null; if (nov[k] && !d) continue; stanje = d ? "Učitavam " + d.s + "…" : ""; pisiStanje(); if (!await o.zameni(k, d)) { stanje = `⚠ Slika dezena ${d.s} nije učitana. Proverite internet, pa ga izaberite ponovo.`; if (izbor[k] === nov[k]) { izbor = { ...izbor }; if (pre[k]) izbor[k] = pre[k]; else delete izbor[k]; upamti(); crtaj(); } pisiStanje(); return; } } stanje = ""; pisiStanje(); }).catch(e => console.error(e)); };
    const promeni = nov => { nazad.push(izbor); if (nazad.length > 50) nazad.shift(); napred = []; const r = postavi(nov); upamti(); return r; };
    const korak = (iz, u) => { if (!iz.length) return; u.push(izbor); postavi(iz.pop()); upamti(); };
    const red = el("p", "kd-stanje"); red.setAttribute("role", "status"); const pisiStanje = () => { red.textContent = stanje; red.hidden = !stanje; };
    const uKatalogu = (d, k) => d && svi && (svi.find(x => x.s === d.s && (x.m === "R") === (k === "radna")) || svi.find(x => x.s === d.s)) || d, sadaD = k => izbor[k] && svi ? nadjiDezen(svi, izbor[k]) : uKatalogu(o.sada(k), k), mreza = el("div", "kd-mreza");
    const kartica = d => { const k = kljucDezena(d), b = dugme("", "kd-dezen" + (izbor[deo] === k || !izbor[deo] && (o.sada(deo) || {}).s === d.s ? " aktivan" : ""), () => promeni({ ...izbor, [deo]: k }), opisD(d)); b.append(uzorak(d), el("b", "", d.s), el("small", "", kratakNaziv(d))); return b; };
    const puniMrezu = () => { if (!svi || !deo) { mreza.replaceChildren(); return; } const t = nz(trazi).split(/\s+/).filter(Boolean), l = svi.filter(d => (deo === "radna" ? d.m === "R" : deo === "obloga" || d.m === "F") && (!grupa || d.k === grupa) && t.every(q => nz(d.s + " " + d.n).includes(q)));
        mreza.replaceChildren(...(l.length ? l.map(kartica) : [el("p", "kd-opis", "Nema takvog dezena. Obrišite pretragu ili izaberite drugu grupu.")])); };
    const polje = el("input", "kd-trazi"); polje.type = "search"; polje.placeholder = "Traži šifru ili naziv…"; polje.setAttribute("aria-label", "Traži dezen"); polje.addEventListener("input", () => { trazi = polje.value; puniMrezu(); });
    function crtaj() {
        const delovi = RED.filter(k => o.ima.has(k)), vrh = el("div", "kd-vrh", el("b", "", "🎨 Izbor dezena"), dugme("↶", "kd-mali", () => korak(nazad, napred), "Vrati korak"), dugme("↷", "kd-mali", () => korak(napred, nazad), "Ponovi korak"), dugme("✕", "kd-mali", () => otvori(false), "Zatvori izbor dezena"));
        vrh.children[1].disabled = !nazad.length; vrh.children[2].disabled = !napred.length;
        const dl = el("div", "kd-delovi", ...delovi.map(k => { const b = dugme("", k === deo ? "aktivan" : "", () => izaberi(k)); b.append(uzorak(sadaD(k)), el("span", "", nazivSektora(k, o.ima))); if (izbor[k]) b.append(el("i", "", "●")); return b; }));
        if (!deo) { panel.replaceChildren(vrh, el("p", "kd-opis", "Kliknite na deo nameštaja na slici ili ga izaberite ovde. Menjaju se svi takvi delovi odjednom."), dl, red, dno()); return; }
        const grupe = svi ? [...new Set(svi.filter(d => deo === "radna" ? d.m === "R" : deo === "obloga" || d.m === "F").map(d => d.k))] : [], uP = svi ? [...new Map(delovi.map(sadaD).filter(Boolean).map(d => [d.s, d])).values()].map(d => svi.find(x => x === d) || svi.find(x => x.s === d.s && (deo === "radna") === (x.m === "R"))).filter(d => d && (deo === "radna" ? d.m === "R" : deo === "obloga" || d.m === "F")) : [];
        const s = sadaD(deo), skrol = mreza.scrollTop; puniMrezu();
        panel.replaceChildren(...[el("div", "kd-glava", vrh, el("div", "kd-izabran", dugme("‹ Delovi", "kd-mali", () => izaberi(null)), uzorak(s), el("span", "", el("b", "", nazivSektora(deo, o.ima)), el("small", "", s ? s.n ? opisD(s) : s.s : "")), izbor[deo] ? dugme("↺ Vrati", "kd-mali kd-vrati", () => { const n = { ...izbor }; delete n[deo]; promeni(n); }, "Vrati dezen iz projekta") : "")), red, el("div", "kd-filter", polje,
            grupe.length > 1 ? el("div", "kd-grupe", ...["", ...grupe].map(g => dugme(g || "Sve", g === grupa ? "aktivan" : "", () => { grupa = g; const f = panel.querySelector(".kd-filter"), x = f ? f.scrollLeft : 0; crtaj(); mreza.scrollTop = 0; const n = panel.querySelector(".kd-filter"); if (n) n.scrollLeft = x; }))) : "", uP.length ? el("div", "kd-uprojektu", el("small", "", "Iz projekta"), ...uP.slice(0, 5).map(d => { const b = dugme("", "kd-mini", () => promeni({ ...izbor, [deo]: kljucDezena(d) }), opisD(d)); b.append(uzorak(d)); return b; })) : ""), ...(svi ? [mreza] : [el("p", "kd-opis", "Učitavam dezene…")]), dno()].filter(Boolean));
        mreza.scrollTop = skrol;
    }
    const dno = () => { const n = Object.keys(izbor).length; return el("div", "kd-dno", o.posalji ? Object.assign(dugme(o.tekst || "📤 Pošalji majstoru", "kd-glavno", () => radi.then(() => o.posalji({ izbor: { ...izbor }, svi, ima: o.ima }))), { disabled: !n }) : null, n ? dugme("↺ Sve kao u projektu", "", () => promeni({})) : null); };
    const izaberi = k => { deo = k; if (grupa && k && (k === "radna") !== (grupa === "Radne ploče")) grupa = ""; crtaj(); if (k) o.istakni(k); };
    const ucitaj = () => svi ? Promise.resolve() : ucitajKatalog().then(l => { svi = l; crtaj(); }, () => { stanje = "⚠ Dezeni nisu učitani. Proverite internet, pa otvorite izbor ponovo."; pisiStanje(); });
    const otvori = da => { if (panel.hidden === !da) return; panel.hidden = !da; if (da) { crtaj(); ucitaj(); } if (o.naOtvaranje) o.naOtvaranje(da); };
    const gotovo = (async () => { let z = o.pocetni || null; if (!z && o.kljuc) try { z = JSON.parse(localStorage.getItem(L)); } catch (e) { } z = Object.fromEntries(Object.entries(z || {}).filter(([k, v]) => o.ima.has(k) && typeof v === "string")); if (Object.keys(z).length) { await ucitaj(); if (svi) { for (const k of Object.keys(z)) if (!nadjiDezen(svi, z[k])) delete z[k]; await postavi(z); } } })();   // ranije izabrano se samo vrati
    pisiStanje(); return { panel, otvori, izaberi, otvoren: () => !panel.hidden, izbor: () => ({ ...izbor }), gotovo, mir: () => radi };
}
