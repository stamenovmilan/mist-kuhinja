// 💲 Cenovnik okova i dodataka (VMCene iz obračuna naplate): cena po artiklu, naziv za PDF, jedinica.
// Podrazumevani je u aplikaciji (podaci/cene-okova.json); izmene se čuvaju na uređaju i, ako je uređaj povezan,
// na GitHub-u (cene.json u privatnom repozitorijumu projekata) – isti cenovnik na svim uređajima.
import { podesavanja } from "./podesavanja.js";
const KLJUC = "mist-cenovnik";
let osnovni = null;

async function podrazumevani() {
    if (!osnovni) osnovni = (await (await fetch("podaci/cene-okova.json")).json()).cene;
    return osnovni;
}
const lokalni = () => { try { return JSON.parse(localStorage.getItem(KLJUC) || "null"); } catch (e) { return null; } };
// { cene: { artikal: cena }, nazivi: { artikal: naziv za PDF }, jedinice: { artikal: "kom" | "m" | … }, izmenjeno: ISO }
export async function cenovnik() {
    const l = lokalni() || {};
    return { cene: { ...(await podrazumevani()), ...(l.cene || {}) }, nazivi: l.nazivi || {}, jedinice: l.jedinice || {}, izmenjeno: l.izmenjeno || null };
}
export async function ceneArtikala() { return (await cenovnik()).cene; }
export async function sacuvajCenovnik(c, { naGithub = true } = {}) {
    const l = { cene: c.cene, nazivi: c.nazivi || {}, jedinice: c.jedinice || {}, izmenjeno: new Date().toISOString() };
    localStorage.setItem(KLJUC, JSON.stringify(l));
    if (naGithub) await posaljiNaGithub(l).catch(() => { });
    return l;
}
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
    if (g && g.cene && (!l || !l.izmenjeno || (g.izmenjeno && g.izmenjeno > l.izmenjeno))) { localStorage.setItem(KLJUC, JSON.stringify(g)); return true; }
    if (l && l.izmenjeno && (!g.izmenjeno || l.izmenjeno > g.izmenjeno)) await posaljiNaGithub(l).catch(() => { });
    return false;
}
