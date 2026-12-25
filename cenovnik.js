// 💲 Cenovnik okova i dodataka (VMCene iz obračuna naplate): cena po artiklu, naziv za PDF, jedinica.
// Podrazumevani je u aplikaciji (podaci/cene-okova.json); izmene se čuvaju na uređaju i, ako je uređaj povezan,
// na GitHub-u (cene.json u privatnom repozitorijumu projekata) – isti cenovnik na svim uređajima.
import { podesavanja } from "./podesavanja.js";
import { BEZ_CENE } from "./okov.js";
const KLJUC = "mist-cenovnik";
let osnovni = null;

async function podrazumevani() {
    if (!osnovni) osnovni = (await (await fetch("podaci/cene-okova.json")).json()).cene;
    return osnovni;
}
const lokalni = () => { try { return JSON.parse(localStorage.getItem(KLJUC) || "null"); } catch (e) { return null; } };
// { cene: { artikal: cena }, nazivi: { artikal: naziv za PDF }, jedinice: { artikal: "kom" | "m" | … }, izmenjeno: ISO }
// push klizač (fioka bez ručke): dok mu se ne upiše cena, vredi običan klizač iste dužine + push sistem
function saPushKlizacima(cene) {
    for (const [art, c] of Object.entries(cene)) if (/^Klizač \d+ mm \(po paru\)$/.test(art) && cene["Push " + art.replace("K", "k")] == null) cene["Push " + art.replace("K", "k")] = c + (cene["Push sistem za vrata"] || 0);
    return cene;
}
export async function cenovnik() {
    const l = lokalni() || {}, osn = await podrazumevani(), svoje = { ...(l.cene || {}) };
    for (const k of BEZ_CENE) if (svoje[k] === 0 && osn[k] > 0) delete svoje[k];   // sačuvana nula iz vremena kad cena nije bila poznata ne sme da pregazi upisanu cenu
    for (const k of Object.keys(svoje)) if (/^(Push k|K)lizač 550 mm/.test(k)) delete svoje[k];   // ne postoji u ponudi
    return { cene: saPushKlizacima({ ...osn, ...svoje }), nazivi: l.nazivi || {}, jedinice: l.jedinice || {}, samoOvde: l.samoOvde || [], izmenjeno: l.izmenjeno || null };
}
export async function ceneArtikala() { return (await cenovnik()).cene; }
export async function sacuvajCenovnik(c, { naGithub = true } = {}) {
    const l = { cene: c.cene, nazivi: c.nazivi || {}, jedinice: c.jedinice || {}, samoOvde: c.samoOvde || [], izmenjeno: new Date().toISOString() };
    localStorage.setItem(KLJUC, JSON.stringify(l));
    if (naGithub) slanje = slanje.then(() => posaljiNaGithub(lokalni() || l)).catch(() => { });   // u pozadini, jedno po jedno; što ne prođe šalje se pri sledećoj proveri cenovnika
    return l;
}
let slanje = Promise.resolve();
export function vratiPodrazumevani() { localStorage.removeItem(KLJUC); }
export const naziviArtikala = () => (lokalni() || {}).nazivi || {};       // naziv za PDF (sinhrono, za obračun)

// GitHub: cene.json u istom privatnom repozitorijumu kao projekti
function veza() {
    const s = podesavanja(), repo = String(s.githubRepo || "").trim();
    return s.githubToken && /^[\w.-]+\/[\w.-]+$/.test(repo) ? { repo, z: { Authorization: `Bearer ${s.githubToken}`, Accept: "application/vnd.github+json" } } : null;
}
const b64 = t => { const b = new TextEncoder().encode(t); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
async function posaljiNaGithub(l) {
    const v = veza(); if (!v) return;
    const samo = new Set(l.samoOvde || []);                          // novi artikli koje korisnik nije poslao na GitHub ostaju samo na ovom uređaju
    if (samo.size) l = { ...l, cene: Object.fromEntries(Object.entries(l.cene).filter(([k]) => !samo.has(k))), samoOvde: [] };
    const url = `https://api.github.com/repos/${v.repo}/contents/cene.json`;
    const staro = await fetch(url, { headers: v.z }).then(r => r.ok ? r.json() : null).catch(() => null);
    await fetch(url, { method: "PUT", headers: v.z, body: JSON.stringify({ message: "MiSt: cenovnik", content: b64(JSON.stringify(l, null, 1)), ...(staro && staro.sha ? { sha: staro.sha } : {}) }) });
}
// pri pokretanju: ako je cenovnik na GitHub-u noviji, preuzima se
export async function sinhronizujCenovnik() {
    const v = veza(); if (!v) return false;
    const r = await fetch(`https://api.github.com/repos/${v.repo}/contents/cene.json`, { headers: { ...v.z, Accept: "application/vnd.github.raw+json" } });
    if (!r.ok) return false;
    const g = await r.json(), l = lokalni();
    if (g && g.cene && (!l || !l.izmenjeno || (g.izmenjeno && g.izmenjeno > l.izmenjeno))) {
        const samo = (l && l.samoOvde) || [];                         // artikli samo sa ovog uređaja ostaju posle preuzimanja
        for (const k of samo) if (l.cene && k in l.cene) g.cene[k] = l.cene[k];
        localStorage.setItem(KLJUC, JSON.stringify({ ...g, samoOvde: samo })); return true;
    }
    if (l && l.izmenjeno && (!g.izmenjeno || l.izmenjeno > g.izmenjeno)) await posaljiNaGithub(l).catch(() => { });
    return false;
}
export async function posaljiArtikalNaGithub(c, art) { c.samoOvde = (c.samoOvde || []).filter(k => k !== art); return sacuvajCenovnik(c); }
