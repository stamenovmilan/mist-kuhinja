// 💾 Izmene se čuvaju tek kad majstor to potvrdi (korisnik 28.12.): pri izlasku iz projekta pita „Sačuvati izmene?“.
// Dok je projekat otvoren, izmene stoje samo na računaru i ne šalju se na GitHub. „Ne čuvaj“ vraća sve na stanje pre ulaska.
// Isto važi za sve vrste projekata, za kupca i za merenje. Stanje pre ulaska je zapisano, pa pitanje stiže i posle gašenja programa.
import { projekti, slike, nadzor } from "./baza.js";
import { zaboraviKorake } from "./alatke.js";
const SAMO_PROGRAM = ["izmenjen", "poslednjiObracun", "potpisCene", "pravilaVerzija", "skpModel", "link3d", "link3dZ", "githubSha", "githubIzm", "github", "krojBolji", "izborId", "izborOd", "izborKupca"];   // upisuje program: nije izmena i ne vraća se unazad
const potpis = p => JSON.stringify(p, (k, v) => SAMO_PROGRAM.includes(k) ? undefined : k === "skice" && p.tvset ? undefined : k === "ceneOpcije" && v ? Object.fromEntries(Object.keys(v).sort().filter(q => q !== "kmRucno" && !(["km", "sprat", "dodatno", "ledDaljinski", "spratCena"].includes(q) && !v[q])).map(q => [q, v[q]])) : v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(q => [q, v[q]])) : v);
let unos = 0; if (typeof window !== "undefined") for (const t of ["input", "change"]) addEventListener(t, () => { unos = Date.now(); }, true);
let S = null, uradi = {}, drugi = false;                                  // S = { glavni, kupac, hash, staro: Map(id → projekat pre ulaska), dodate: [id slike], brisane: [slika] }
// ---------- zapis stanja pre ulaska (posebna mala baza) ----------
const baza = () => new Promise((ok, ne) => { const r = indexedDB.open("mist-izmene", 1); r.onupgradeneeded = () => r.result.createObjectStore("stanje"); r.onsuccess = () => ok(r.result); r.onerror = () => ne(r.error); });
const zapis = async (tip, f) => { const b = await baza(); try { return await new Promise((ok, ne) => { const t = b.transaction("stanje", tip), r = f(t.objectStore("stanje")); t.oncomplete = () => ok(r && r.result); t.onerror = () => ne(t.error); }); } finally { b.close(); } };
let red = Promise.resolve();
const upisi = () => { if (drugi) return red; const v = S && { ...S, staro: [...S.staro] }; red = red.then(() => zapis("readwrite", s => v ? s.put(v, "sada") : s.delete("sada"))).catch(e => console.error(e)); return red; };
const citaj = async () => { const v = await zapis("readonly", s => s.get("sada")).catch(() => null); return v && { ...v, staro: new Map(v.staro) }; };
export async function spremiIzmene(o) {
    uradi = o; if (navigator.locks) drugi = await new Promise(ok => navigator.locks.request("mist-izmene", { ifAvailable: true }, l => { ok(!l); return l ? new Promise(() => { }) : null; }).catch(() => ok(false)));   // drugi otvoren prozor ne dira izmene prvog
    if (!drugi) S = await citaj();
}
// ---------- praćenje ----------
// projekat prelazi na bolje slaganje tabli kad je nov ili kad ga majstor promeni; ono što program sam upiše pri otvaranju nije izmena
let dodir = 0; if (typeof window !== "undefined") { for (const t of ["pointerdown", "keydown", "input", "change"]) addEventListener(t, () => { dodir = Date.now(); }, true); addEventListener("hashchange", () => { dodir = 0; }); }
nadzor.projekat = (p, pre) => { if (!p.krojBolji && p.vrsta !== "kupac" && (pre ? dodir && potpis(pre) !== potpis(p) : !p.poslednjiObracun && !p.zakljucano)) p.krojBolji = 1;
    if (!S || !pre || S.staro.has(p.id) || !(p.id === S.glavni || S.kupac && (p.id === S.kupac || p.kupacId === S.kupac))) return; S.staro.set(p.id, structuredClone(pre)); upisi(); };
nadzor.isto = (a, b) => potpis(a) === potpis(b);
nadzor.obrisan = id => { if (S && S.staro.delete(id)) upisi(); };
const nasa = id => S && !String(id).includes("#") && S.staro.has(id);     // renderi nisu izmena projekta
nadzor.dodata = s => { if (nasa(s.projekatId)) { S.dodate.push(s.id); upisi(); } };
nadzor.brisana = s => { if (!s || !nasa(s.projekatId)) return; if (S.dodate.includes(s.id)) S.dodate = S.dodate.filter(x => x !== s.id); else S.brisane.push(s); upisi(); };
const menjani = async () => { const l = []; if (S) for (const [id, st] of S.staro) { const n = await projekti.uzmi(id); if (n && (potpis(n) !== potpis(st) || S.brisane.some(s => s.projekatId === id) || S.dodate.length && (await slike.zaProjekat(id)).some(s => S.dodate.includes(s.id)))) l.push(n); } return l; };
export const imaIzmena = async () => (await menjani()).length > 0;
// projekti koji se još ne šalju i ne preuzimaju
export async function cekajuPotvrdu() { const s = drugi ? await citaj() : S; return new Set([...(s ? s.staro.keys() : []), ...(S ? S.staro.keys() : [])]); }
// ---------- ulazak i izlazak ----------
const cilj = h => { const [, put, a, b] = (h || "#/").split("/"); return put === "korpus" ? { put, id: b || null, kupac: a || null } : { put, id: put === "p" || put === "k" || put === "prostor" ? a : null }; };
async function unutra(h) {
    const c = cilj(h); if (c.put === "prostor") return c.id === S.kupac || c.id === S.glavni; if (c.put === "k") return c.id === S.glavni;
    if (c.put === "korpus") { if (c.id || c.kupac) return c.id ? c.id === S.glavni || S.glavni === c.kupac : c.kupac === S.glavni; try { return (JSON.parse(sessionStorage.getItem("mistKorpusZa")) || {}).pid === S.glavni; } catch (e) { return false; } }
    if (c.put !== "p") return false; if (c.id === S.glavni) return true; const p = S.glavni === S.kupac && await projekti.uzmi(c.id); return !!(p && p.kupacId === S.kupac);   // od kupca u njegov projekat: pita se jednom, na izlazu
}
export async function usao(p) {
    if (!p || p.__probno) return; if (S && S.glavni === p.id) { S.hash = location.hash; upisi(); return; }
    if (S && cilj(location.hash).put === "prostor" && p.id === S.kupac) { if (!S.staro.has(p.id)) S.staro.set(p.id, structuredClone(p)); S.hash = location.hash; upisi(); return; }
    if (!S) S = { staro: new Map(), dodate: [], brisane: [] };
    S.glavni = p.id; S.kupac = p.vrsta === "kupac" ? p.id : p.kupacId || null; S.hash = location.hash; if (!S.staro.has(p.id)) S.staro.set(p.id, structuredClone(p)); upisi();
}
const kraj = () => { S = null; return upisi(); };
export const sacuvajSve = async () => { if (!S) return; const g = await projekti.uzmi(S.glavni), z = S; await kraj(); if (g) { await usao(g); S.hash = z.hash; upisi(); } };   // „Sačuvaj“ usred rada: od ovog stanja se dalje pamti
async function vratiSve() {
    const s = S; for (const [id, st] of s.staro) { const n = await projekti.uzmi(id); if (!n) continue; const p = structuredClone(st); for (const k of SAMO_PROGRAM) if (!["izmenjen", "poslednjiObracun", "potpisCene", "krojBolji"].includes(k)) { if (n[k] === undefined) delete p[k]; else p[k] = n[k]; }
        if (["link3d", "link3dZ", "skpModel"].some(k => JSON.stringify(n[k]) !== JSON.stringify(st[k]))) p.izmenjen = n.izmenjen; await projekti.sacuvajTiho(p); zaboraviKorake(id); }
    await kraj(); for (const id of s.dodate) await slike.obrisi(id); for (const x of s.brisane) await slike.vrati(x);
}
const mesto = () => window.navigation && navigation.currentEntry ? navigation.currentEntry.index : null; let naMestu = null;
export const zapamtiMesto = () => { naMestu = mesto(); };
function naStaro(h) { const m = mesto(); if (m != null && naMestu != null && m > naMestu) history.go(naMestu - m); else if (m != null && naMestu != null && m < naMestu) history.pushState(null, "", h); else history.replaceState(null, "", h); }
let pita = null;
export const pitaSe = () => !!pita;
// pre prikaza druge strane: true = sme dalje, false = ostaje se u projektu
export function izlaz() {
    if (!S || pita) return pita ? Promise.resolve(false) : null; const c = cilj(location.hash); if (c.id && c.id === S.glavni && c.put !== "korpus") return null;   // ostaje se u istom projektu
    pita = (async () => {
        if (await unutra(location.hash)) return true; await new Promise(r => setTimeout(r, Math.max(80, 900 - (Date.now() - unos))));                    // poslednje polje stigne da se upiše
        const l = await menjani(); if (!l.length) { await kraj(); uradi.posle(false); return true; }
        const h = S.hash, naslov = await uradi.ime(l), izbor = await pitanje(naslov, uradi.povezan(), !document.querySelector("#ekran") || uradi.prazno());
        if (izbor === "ostani") { if (uradi.prazno()) { history.replaceState(null, "", h); return true; } naStaro(h); return false; }
        if (izbor === "cuvaj") { await kraj(); uradi.posle(true); uradi.poruka(uradi.povezan() ? "💾 Sačuvano. Šaljem na GitHub u pozadini." : "💾 Sačuvano na ovom računaru."); }
        else { uradi.zatvori([...S.staro.keys()]); await vratiSve(); uradi.posle(false); uradi.poruka("↩ Vraćeno na prethodno stanje." + (uradi.uModelu(l) ? " Za SketchUp uđite u projekat i kliknite „Osveži u SKP“." : "")); }
        return true;
    })().catch(e => { console.error(e); uradi.poruka("Izmene nisu obrađene: " + e.message); return true; }).finally(() => { pita = null; });
    return pita;
}
function pitanje(imena, povezan, posleGasenja) {
    return new Promise(ok => {
        const d = document.createElement("dialog"), e = (t, k, x) => { const q = document.createElement(t); if (k) q.className = k; q.textContent = x; return q; }, b = (x, v, k) => { const q = e("button", k, x); q.type = "button"; q.dataset.izmene = v; q.onclick = () => { d.close(); d.remove(); ok(v); }; return q; };
        d.className = "pitanje-izmene"; d.addEventListener("cancel", ev => { ev.preventDefault(); d.querySelector("[data-izmene=ostani]").click(); });
        const dug = document.createElement("div"); dug.className = "pitanje-dugmad"; dug.append(b("💾 Sačuvaj izmene", "cuvaj", "glavno"), b("↩ Ne čuvaj, vrati na prethodno", "vrati", ""), b(posleGasenja ? "Otvori projekat" : "Ostani u projektu", "ostani", "tiho"));
        d.append(e("h2", "", "Da li želite da sačuvate izmene?"), e("p", "pitanje-ime", imena), e("p", "opis", povezan ? "Ako sačuvate, izmene se šalju na GitHub i vide se na svim računarima." : "Izmene su samo na ovom računaru."), dug); document.body.append(d); d.showModal(); dug.firstChild.focus();
    });
}
