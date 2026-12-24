// Sinhronizacija projekata preko korisnikovog PRIVATNOG GitHub repozitorijuma (fascikla projekti/, fajlovi <id>.mist).
// Isti repozitorijum čitaju aplikacija na telefonu, GitHub (web) aplikacija i SketchUp dodatak.
// Token (fine-grained, samo taj repozitorijum, Contents: Read and write) upisuje korisnik u ⚙ Podešavanja – čuva se samo u ovom uređaju.
import { podesavanja } from "./podesavanja.js";
const API = "https://api.github.com";
const FASCIKLA = "projekti";

function veza() {
    const s = podesavanja(), repo = String(s.githubRepo || "").trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/+$/, "");
    if (!s.githubToken || !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("upišite GitHub token i repozitorijum (vlasnik/ime) u ⚙ Podešavanja");
    return { repo, zaglavlje: { Authorization: `Bearer ${s.githubToken}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" } };
}
const b64 = tekst => { const b = new TextEncoder().encode(tekst); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
async function zahtev(put, o = {}) {
    const { repo, zaglavlje } = veza();
    // prekid kad veza „visi“ (loš signal), da sledeća sinhronizacija ne čeka
    const prekid = typeof AbortSignal !== "undefined" && AbortSignal.timeout ? { signal: AbortSignal.timeout(o.method === "PUT" || o.sirovo ? 180000 : 30000) } : {};
    const r = await fetch(`${API}/repos/${repo}${put}`, { cache: "no-store", ...prekid, ...o, headers: { ...zaglavlje, ...(o.headers || {}) } });   // uvek svež odgovor (inače zapamćen „ne postoji“ → upis bez sha)
    if (r.status === 404 && o.prazno404) return null;
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(r.status === 401 ? "token nije ispravan" : r.status === 404 ? "repozitorijum nije pronađen (ili token nema pristup)" : (j.message || "GitHub " + r.status)); }
    return o.sirovo ? r.text() : r.json();
}
export async function proveriGithub() { const { repo } = veza(); const j = await zahtev(""); return `${repo}${j.private ? " (privatni)" : " – PAŽNJA: repozitorijum je javni!"}`; }
// spisak projekata na GitHub-u: [{ id, ime, sha, velicina }]
export async function listaNaGithubu() {
    const l = await zahtev(`/contents/${FASCIKLA}`, { prazno404: true }) || [];
    return l.filter(f => f.type === "file" && f.name.endsWith(".mist")).map(f => ({ id: f.name.replace(/\.mist$/, ""), ime: f.name, sha: f.sha, velicina: f.size }));
}
export async function preuzmiSaGithuba(id) {
    return JSON.parse(await zahtev(`/contents/${FASCIKLA}/${encodeURIComponent(id)}.mist`, { sirovo: true, headers: { Accept: "application/vnd.github.raw+json" } }));
}
export async function obrisiSaGithuba(id) {
    const put = `/contents/${FASCIKLA}/${encodeURIComponent(id)}.mist`, staro = await zahtev(put, { prazno404: true });
    if (staro && staro.sha) await zahtev(put, { method: "DELETE", body: JSON.stringify({ message: `MiSt: obrisan projekat ${id}`, sha: staro.sha }) });
}
// spisak obrisanih (projekti/obrisani.json: { id: datum }) – svaki uređaj briše te projekte kod sebe i ne vraća ih na GitHub
const OBRISANI = `/contents/${FASCIKLA}/obrisani.json`;
const izB64 = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/\s/g, "")), c => c.charCodeAt(0))));
export async function citajObrisane() {
    const f = await zahtev(OBRISANI, { prazno404: true });
    return f ? { lista: izB64(f.content) || {}, sha: f.sha } : { lista: {}, sha: null };
}
// dodaje id-jeve u spisak (ako je fajl u međuvremenu menjan na drugom uređaju, čita se ponovo)
export async function dodajObrisane(novi) {
    for (let pokusaj = 0; pokusaj < 3; pokusaj++) {
        const { lista, sha } = await citajObrisane();
        const dodati = Object.entries(novi).filter(([id]) => !lista[id]);
        if (!dodati.length) return lista;
        for (const [id, d] of dodati) lista[id] = d;
        try { await zahtev(OBRISANI, { method: "PUT", body: JSON.stringify({ message: `MiSt: obrisano ${dodati.length}`, content: b64(JSON.stringify(lista)), ...(sha ? { sha } : {}) }) }); return lista; }
        catch (e) { if (pokusaj === 2) throw e; }
    }
}
// kurs evra isti na svim uređajima (projekti/kurs.json: { kurs, rucno, vreme }) – važi poslednji upisan
const KURS = `/contents/${FASCIKLA}/kurs.json`;
export async function citajKurs() { const f = await zahtev(KURS, { prazno404: true }); return f ? { ...izB64(f.content), sha: f.sha } : null; }
export const upisiKurs = (k, sha) => zahtev(KURS, { method: "PUT", body: JSON.stringify({ message: "MiSt: kurs evra", content: b64(JSON.stringify(k)), ...(sha ? { sha } : {}) }) });
export async function posaljiNaGithub(paket) {
    const id = paket.projekat.id, put = `/contents/${FASCIKLA}/${encodeURIComponent(id)}.mist`;
    const staro = await zahtev(put, { prazno404: true });
    return zahtev(put, { method: "PUT", body: JSON.stringify({ message: `MiSt: ${paket.projekat.naziv || id} (${new Date().toLocaleString("sr-RS")})`, content: b64(JSON.stringify(paket)), ...(staro && staro.sha ? { sha: staro.sha } : {}) }) });
}

// ===== Povezivanje drugog uređaja jednim kodom (bez PIN-a, za početak) =====
// Kod nosi repozitorijum i token: MIST-<base64url JSON>. Vredi kao lozinka – šalje se samo sebi (Viber, mejl sebi…).
export const PREFIKS_KODA = "MIST-";
export function kodPovezivanja() {
    const s = podesavanja();
    if (!s.githubToken || !s.githubRepo) throw new Error("ovaj uređaj još nije povezan sa GitHub-om");
    return PREFIKS_KODA + b64(JSON.stringify({ r: String(s.githubRepo).trim(), t: String(s.githubToken).trim() })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function procitajKod(kod) {
    const k = String(kod || "").replace(/\s+/g, "");
    if (!k.toUpperCase().startsWith(PREFIKS_KODA)) throw new Error("to nije kod za povezivanje (počinje sa MIST-)");
    let b = k.slice(PREFIKS_KODA.length).replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "=";
    let j; try { const s = atob(b); j = JSON.parse(new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0)))); } catch (e) { throw new Error("kod nije ceo – kopirajte ga ponovo"); }
    if (!j || !j.t || !/^[\w.-]+\/[\w.-]+$/.test(j.r || "")) throw new Error("kod nije ispravan");
    return { repo: j.r, token: j.t };
}
