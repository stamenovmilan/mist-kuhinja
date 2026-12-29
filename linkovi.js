// 🔗 Kratak link za investitora (traženo 24.12.): mala stranica po projektu u javnom repozitorijumu <vlasnik>/mist-3d (GitHub Pages).
// Na njoj su samo 3D model i njegova slika: bez cena, imena kupca, telefona i adrese. Kad se projekat završi, stranica se briše.
import { podesavanja } from "./podesavanja.js";
const API = "https://api.github.com", REPO = "mist-3d", APLIKACIJA = "https://stamenovmilan.github.io/mist-kuhinja/skp/";   // kupac vidi isti prikaz kao program (28.12.); stari linkovi i dalje rade na staroj adresi
const vlasnik = () => { const r = String(podesavanja().githubRepo || "").trim().replace(/^https?:\/\/github\.com\//, "").split("/")[0]; return /^[\w-]+$/.test(r) ? r : ""; };
export const imaVezu = () => !!(podesavanja().githubToken && vlasnik());
export const adresa3d = id => `https://${vlasnik().toLowerCase()}.github.io/${REPO}/${id}/`;
// bez uključenog GitHub Pages-a na mist-3d (traženo 24.12.): link vodi na stranicu ove aplikacije, a model se čita iz javnog repozitorijuma; slika uz link je tada ista za sve projekte
export const adresaBez = id => `${APLIKACIJA}3d/#${id}`;
const izvorBez = id => `https://raw.githubusercontent.com/${vlasnik()}/${REPO}/main/${id}/`;
export async function imaPages() { try { return (await fetch(`https://${vlasnik().toLowerCase()}.github.io/${REPO}/robots.txt?t=${Date.now()}`, { cache: "no-store" })).ok; } catch (e) { return false; } }
// kratak link bez GitHub-a (traženo 24.12.): ceo model je u adresi, a javni servis za skraćivanje čuva samo tu adresu (oblik i dezeni, bez cena i podataka kupca). Bez ključa; ako jedan servis ne radi, ide sledeći.
export const adresaSaKodom = kod => `${APLIKACIJA}3d/#k=${kod}`;
export const adresaProvere = kod => `${APLIKACIJA}provera.html#k=${kod}`;
export const SKRACIVACI = [["is.gd", u => ["https://is.gd/create.php", { format: "simple", url: u }]], ["v.gd", u => ["https://v.gd/create.php", { format: "simple", url: u }]], ["da.gd", u => ["https://da.gd/s", { url: u }]]];
// spoo.me (korisnik 25.12., stari servisi odbijaju dugačke adrese): bez ključa, prima do 8192 znaka, slanje u telu zahteva pa dužina ne smeta
export const NAJDUZA_ADRESA = 8192;
async function prekoSpoo(dug) {
    if (dug.length > NAJDUZA_ADRESA) return null;
    for (const alias of ["mist-" + noviId3d(), undefined]) try {               // lep naziv: spoo.me/mist-…; ako ga ne prihvati, naziv bira servis
        const r = await fetch("https://spoo.me/api/v1/shorten", { method: "POST", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ long_url: dug, alias }), ...(typeof AbortSignal !== "undefined" && AbortSignal.timeout ? { signal: AbortSignal.timeout(15000) } : {}) });
        const j = await r.json().catch(() => ({})), t = String(j.short_url || "");
        if (r.ok && /^https?:\/\/spoo\.me\/[\w-]+$/.test(t)) return t.replace(/^http:/, "https:");
        console.warn("skraćivanje spoo.me", r.status, JSON.stringify(j).slice(0, 160)); if (r.status === 429) break;
    } catch (e) { console.warn("skraćivanje spoo.me", e); break; }
    return null;
}
export async function skrati(dug) {
    const s = await prekoSpoo(dug); if (s) return s;
    for (const [ime, zahtev] of SKRACIVACI) try {
        const [adresa, polja] = zahtev(dug), r = await fetch(`${adresa}?${new URLSearchParams(polja)}`, { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", ...(typeof AbortSignal !== "undefined" && AbortSignal.timeout ? { signal: AbortSignal.timeout(12000) } : {}) }), t = (await r.text()).trim();
        if (r.ok && t.length < 60 && new RegExp(`^https?://${ime.replace(".", "\\.")}/[\\w-]+$`).test(t)) return t.replace(/^http:/, "https:");
        console.warn("skraćivanje", ime, r.status, t.slice(0, 120));
    } catch (e) { console.warn("skraćivanje", ime, e); }
    return null;
}
export const noviId3d = () => { const A = "abcdefghjkmnpqrstuvwxyz23456789"; return Array.from(crypto.getRandomValues(new Uint8Array(8)), v => A[v % A.length]).join(""); };
export class NemaPristupa extends Error { }

async function gh(put, o = {}) {
    const r = await fetch(`${API}/repos/${vlasnik()}/${REPO}${put}`, { cache: "no-store", ...(typeof AbortSignal !== "undefined" && AbortSignal.timeout ? { signal: AbortSignal.timeout(60000) } : {}), ...o, headers: { Authorization: `Bearer ${podesavanja().githubToken}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" } });
    if (r.status === 404 && o.prazno404) return null;
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw [401, 403, 404].includes(r.status) ? new NemaPristupa(j.message || "GitHub " + r.status) : new Error(j.message || "GitHub " + r.status); }
    return r.status === 204 ? null : r.json();
}
const post = (put, telo, method = "POST") => gh(put, { method, body: JSON.stringify(telo) });
export async function proveriPristup() { await gh("/git/ref/heads/main"); return { javan: (await gh("")).private === false }; }
// jedan upis za sve fajlove; upis nema prethodnika, da obrisani modeli ne ostaju u istoriji. Ako je drugi uređaj u međuvremenu upisao svoje, kreće se ponovo.
async function upisi(napravi) {
    for (let i = 0; i < 4; i++) {
        const glava = (await gh("/git/ref/heads/main")).object.sha, stablo = (await gh("/git/commits/" + glava)).tree.sha, fajlovi = await napravi();
        if (!fajlovi.length) return;
        const t = await post("/git/trees", { base_tree: stablo, tree: fajlovi.map(f => ({ mode: "100644", type: "blob", ...f })) }), c = await post("/git/commits", { message: "3D linkovi", tree: t.sha, parents: [] });
        if ((await gh("/git/ref/heads/main")).object.sha !== glava) continue;
        await post("/git/refs/heads/main", { sha: c.sha, force: true }, "PATCH"); return;
    }
    throw new Error("drugi uređaj upravo upisuje – pokušajte ponovo");
}
const esc = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
export function stranica(id, naslov, verzija) {
    const u = adresa3d(id), n = esc(`${naslov} – 3D prikaz`), o = "MiSt Enterijer – okrećite nameštaj u 3D i otvorite vrata dodirom.", s = `${u}slika.jpg?v=${verzija}`;
    return `<!DOCTYPE html><html lang="sr" prefix="og: https://ogp.me/ns#"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="robots" content="noindex"><title>${n}</title><meta name="description" content="${o}">
<meta property="og:type" content="website"><meta property="og:site_name" content="MiSt Enterijer"><meta property="og:title" content="${n}"><meta property="og:description" content="${o}"><meta property="og:url" content="${u}"><meta property="og:image" content="${s}"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${s}">
<style>html,body{margin:0;height:100%;overflow:hidden;background:#0c1d47}iframe{border:0;width:100%;height:100vh;height:100dvh;display:block}</style></head><body><iframe src="${APLIKACIJA}investitor.html#m=${id}&amp;v=${verzija}" title="${n}" allow="fullscreen"></iframe></body></html>
`;
}
// kod = spakovan 3D model, slika = JPEG (base64). Isti id: link ostaje isti, a sadržaj se zameni.
export async function objavi3d(id, { kod, slika, naslov }) {
    const verzija = Date.now().toString(36);
    await upisi(async () => [{ path: `${id}/index.html`, content: stranica(id, naslov, verzija) }, { path: `${id}/m.txt`, content: kod }, { path: `${id}/slika.jpg`, sha: (await post("/git/blobs", { content: slika, encoding: "base64" })).sha }]);
    return verzija;
}
// stranica je na internetu tek kad je GitHub izgradi (obično oko minut)
export async function sacekaj3d(id, kod, dokle = 240000, aktivno = () => true, bezPages = false) {
    for (const kraj = Date.now() + dokle; Date.now() < kraj && aktivno();) {
        try { const r = await fetch(`${bezPages ? izvorBez(id) : adresa3d(id)}m.txt?t=${Date.now()}`, { cache: "no-store" }); if (r.ok && (await r.text()).trim() === kod) return true; } catch (e) { }
        await new Promise(ok => setTimeout(ok, 5000));
    }
    return false;
}
export async function ugasi3d(ids) {
    await upisi(async () => { const f = []; for (const id of ids) for (const x of await gh("/contents/" + id, { prazno404: true }) || []) f.push({ path: x.path, sha: null }); return f; });
}
