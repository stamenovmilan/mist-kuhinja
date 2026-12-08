// PDF izveštaj za kupca i za montažu kuhinje: pravi se u telefonu (bez interneta i bez biblioteka).
// Strane se crtaju na platnu (canvas: ćirilica i latinica č ć š ž đ rade), pa se kao JPEG slike spoje u PDF (A4).
const A4 = { w: 1240, h: 1754 };          // 150 dpi
const M = 80;                            // margina

// ---------- PDF (JPEG strane) ----------
export async function pdfIzStranica(platna) {
    const enc = new TextEncoder(), delovi = [], ofseti = [];
    let duz = 0;
    const dodaj = d => { const b = typeof d === "string" ? enc.encode(d) : d; delovi.push(b); duz += b.length; };
    const obj = (n, telo) => { ofseti[n] = duz; dodaj(`${n} 0 obj\n`); telo(); dodaj("\nendobj\n"); };
    dodaj("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    const n = platna.length, kids = platna.map((_, i) => `${3 + i * 3} 0 R`).join(" ");
    obj(1, () => dodaj("<< /Type /Catalog /Pages 2 0 R >>"));
    obj(2, () => dodaj(`<< /Type /Pages /Kids [${kids}] /Count ${n} >>`));
    for (let i = 0; i < n; i++) {
        const c = platna[i], jpg = new Uint8Array(await (await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.86))).arrayBuffer());
        const pg = 3 + i * 3, sad = pg + 1, sl = pg + 2, crt = `q 595.28 0 0 841.89 0 0 cm /Im0 Do Q`;
        obj(pg, () => dodaj(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${sl} 0 R >> >> /Contents ${sad} 0 R >>`));
        obj(sad, () => { dodaj(`<< /Length ${crt.length} >>\nstream\n`); dodaj(crt); dodaj("\nendstream"); });
        obj(sl, () => { dodaj(`<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); dodaj(jpg); dodaj("\nendstream"); });
    }
    const xref = duz, ukupno = 3 + n * 3;
    let x = `xref\n0 ${ukupno}\n0000000000 65535 f \n`;
    for (let i = 1; i < ukupno; i++) x += String(ofseti[i]).padStart(10, "0") + " 00000 n \n";
    dodaj(x + `trailer\n<< /Size ${ukupno} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(delovi, { type: "application/pdf" });
}

// ---------- SVG crtež → slika (dezeni se ugrađuju, da se vide u PDF-u) ----------
const uData = blob => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
// slika dezena: sa sajta proizvođača ne može da se preuzme (CORS) – koristi se mala kopija iz aplikacije (podaci/dezeni-mini)
export const mala = url => "podaci/dezeni-mini/" + String(url).split("?")[0].split("/").pop();
async function blobDezena(url) {
    for (const u of /^https?:/.test(url) && !url.startsWith(location.origin) ? [mala(url), url] : [url]) { try { const r = await fetch(u); if (r.ok) return await r.blob(); } catch (e) { } }
    throw new Error("nema slike");
}
export async function svgUSliku(svgEl, sirina = 1080) {
    const s = svgEl.cloneNode(true);
    const vb = (s.dataset && s.dataset.vb0 ? s.dataset.vb0 : s.getAttribute("viewBox")).split(" ").map(Number);
    s.setAttribute("viewBox", vb.join(" "));
    s.setAttribute("xmlns", "http://www.w3.org/2000/svg"); s.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
    s.setAttribute("width", sirina); s.setAttribute("height", Math.round(sirina * vb[3] / vb[2]));
    const kes = new Map();
    for (const im of s.querySelectorAll("image")) {
        const href = im.getAttribute("href") || im.getAttribute("xlink:href");
        if (!href || href.startsWith("data:")) continue;
        try { if (!kes.has(href)) kes.set(href, await uData(await blobDezena(href))); im.setAttribute("href", kes.get(href)); im.removeAttribute("xlink:href"); } catch (e) { /* bez slike dezena */ }
    }
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(s)], { type: "image/svg+xml" }));
    try { return await new Promise((ok, ne) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ne; i.src = url; }); }
    finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
}
const slikaIzBloba = blob => new Promise((ok, ne) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ne; i.src = URL.createObjectURL(blob); });

// ---------- Crtanje strane ----------
function novaStrana() {
    const c = document.createElement("canvas"); c.width = A4.w; c.height = A4.h;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    return { c, g, y: M };
}
export async function napraviIzvestaj({ naslov, podnaslov, logo, slike3d = [], bezVrata = [], spreda, renderBlob, dezeni = [], mere = [], elementi = [], stavke = [], ukupno, napomene = [], napomenaPonude, montaza = [] }) {
    const strane = [];
    let s = novaStrana();
    const font = (vel, deb = 400) => { s.g.font = `${deb} ${vel}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`; };
    const nova = () => { podnozje(); strane.push(s.c); s = novaStrana(); zaglavlje(true); };
    const mesto = h => { if (s.y + h > A4.h - M - 40) nova(); };
    const tekst = (t, vel = 26, deb = 400, boja = "#222", x = M, sir = A4.w - 2 * M) => {
        font(vel, deb); s.g.fillStyle = boja;
        const reci = String(t).split(/\s+/); let red = "";
        const lin = vel * 1.32;
        for (const r of reci) { const pr = red ? red + " " + r : r; if (s.g.measureText(pr).width > sir && red) { mesto(lin); s.g.fillText(red, x, s.y + vel); s.y += lin; red = r; } else red = pr; }
        if (red) { mesto(lin); s.g.fillText(red, x, s.y + vel); s.y += lin; }
    };
    const naslovOdeljka = t => { mesto(80); s.y += 18; font(34, 700); s.g.fillStyle = "#6b4a2b"; s.g.fillText(t, M, s.y + 34); s.y += 46; s.g.fillStyle = "#c9a27a"; s.g.fillRect(M, s.y, A4.w - 2 * M, 3); s.y += 16; };
    const visinaSlike = (img, maxH) => Math.min((A4.w - 2 * M) / img.width, maxH / img.height) * img.height;
    const odeljakSaSlikom = (naslov, img, maxH) => { mesto(visinaSlike(img, maxH) + 100); naslovOdeljka(naslov); slika(img, maxH); };
    const slika = (img, maxH = 760) => { const w = A4.w - 2 * M, k = Math.min(w / img.width, maxH / img.height), iw = img.width * k, ih = img.height * k; mesto(ih + 10); s.g.drawImage(img, M + (w - iw) / 2, s.y, iw, ih); s.y += ih + 14; };
    const tabela = (redovi, kolone) => {
        font(22); for (const r of redovi) {
            mesto(34); let x = M;
            r.forEach((v, i) => { const [sir, desno] = kolone[i]; font(22, r.podebljano ? 700 : 400); s.g.fillStyle = "#222"; let t = String(v ?? ""); while (s.g.measureText(t).width > sir - 10 && t.length > 3) t = t.slice(0, -2) + "…"; s.g.fillText(t, desno ? x + sir - 8 - s.g.measureText(t).width : x, s.y + 24); x += sir; });
            s.y += 32; s.g.fillStyle = "#eee"; s.g.fillRect(M, s.y - 3, A4.w - 2 * M, 1);
        }
    };
    function zaglavlje(kratko) {
        if (logo) { const k = (kratko ? 60 : 110) / logo.height; s.g.drawImage(logo, M, s.y, logo.width * k, logo.height * k); }
        font(kratko ? 26 : 44, 700); s.g.fillStyle = "#3a2a1c"; s.g.fillText(naslov, M + (kratko ? 90 : 160), s.y + (kratko ? 40 : 56));
        if (!kratko) { font(24); s.g.fillStyle = "#666"; s.g.fillText(podnaslov, M + 160, s.y + 96); }
        s.y += kratko ? 80 : 140;
    }
    function podnozje() { font(18); s.g.fillStyle = "#999"; s.g.fillText(`MiSt Enterijer · ${naslov} · strana ${strane.length + 1}`, M, A4.h - 40); }
    zaglavlje(false);
    // 1. 3D prikaz i (ako postoji) realistični render
    naslovOdeljka("3D prikaz kuhinje");
    for (const sv of slike3d) { try { slika(await svgUSliku(sv), 700); } catch (e) { /* preskoči */ } }
    if (renderBlob) { try { odeljakSaSlikom("Realistični render (ilustracija)", await slikaIzBloba(renderBlob), 640); } catch (e) { } }
    if (spreda) { try { odeljakSaSlikom("Nacrt spreda sa merama", await svgUSliku(spreda, 1080), 820); } catch (e) { } }
    for (const [i, sv] of bezVrata.entries()) { try { odeljakSaSlikom(i ? "Raspored unutra – nacrt spreda bez frontova" : "Raspored unutra – bez frontova", await svgUSliku(sv, 1080), 760); } catch (e) { } }   // za mušteriju: police i fioke
    // 2. dezeni
    if (dezeni.length) {
        naslovOdeljka("Dezeni");
        for (const d of dezeni) {
            mesto(110);
            try { if (d.img) { const im = await slikaIzBloba(await blobDezena(d.img)); s.g.drawImage(im, M, s.y, 140, 96); } } catch (e) { }
            font(24, 700); s.g.fillStyle = "#222"; s.g.fillText(d.gde, M + 160, s.y + 32);
            font(22); s.g.fillStyle = "#444"; s.g.fillText(`${d.sifra} – ${d.naziv}`.slice(0, 80), M + 160, s.y + 66);
            s.y += 110;
        }
    }
    // 3. mere prostora i elementi (za montažu)
    if (mere.length) { naslovOdeljka("Mere prostora"); tabela(mere, [[620, false], [460, true]]); }
    if (elementi.length) { naslovOdeljka("Elementi (redom, s leva na desno)"); tabela(elementi, [[140, false], [560, false], [200, true], [180, true]]); }
    if (montaza.length) { naslovOdeljka("Napomene za izradu i montažu"); montaza.forEach(t => tekst("• " + t, 22)); }
    // 4. ponuda
    if (stavke.length) {
        naslovOdeljka("Ponuda");
        tabela(stavke, [[700, false], [180, true], [200, true]]);
        s.y += 10; tekst(ukupno, 32, 700, "#3a2a1c");
    }
    if (napomene.length) { s.y += 6; napomene.forEach(t => tekst(t, 20, 400, "#555")); }
    if (napomenaPonude) { s.y += 6; tekst("ℹ " + napomenaPonude, 20, 400, "#555"); }
    podnozje(); strane.push(s.c);
    return pdfIzStranica(strane);
}

// ---------- Opšti dokument (ponuda, interni obračun, trebovanje, krojna lista, okov, uređaji) ----------
// blokovi: { naslov } | { meta: [[oznaka, vrednost]] } | { tekst, okvir, vel } | { slika (Image/Canvas), maxH }
//          | { slike: [Image…], natpisi: [tekst…], maxH } – slike jedna pored druge
//          | { tabela: { zaglavlje: [...], kolone: [[širina px, desno]], redovi: [[...], { podebljano, celije }] } }
export async function pdfDokument({ naslov, podnaslov = "", logo = null, blokovi = [] }) {
    const strane = [];
    let s = novaStrana();
    const font = (vel, deb = 400) => { s.g.font = `${deb} ${vel}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`; };
    const sir = A4.w - 2 * M;
    function zaglavlje(kratko) {
        if (logo) { const k = (kratko ? 56 : 96) / logo.height; s.g.drawImage(logo, M, s.y, logo.width * k, logo.height * k); }
        const x0 = M + (logo ? (kratko ? 76 : 120) : 0);
        font(kratko ? 24 : 40, 700); s.g.fillStyle = "#3a2a1c"; s.g.fillText(naslov, x0, s.y + (kratko ? 38 : 48));
        const linije = String(podnaslov || "").split("\n").filter(Boolean);
        if (!kratko) linije.forEach((t, i) => { font(22, i === 0 && linije.length > 1 ? 700 : 400); s.g.fillStyle = i === 0 && linije.length > 1 ? "#3a2a1c" : "#666"; s.g.fillText(t, x0, s.y + 84 + i * 30); });
        s.y += kratko ? 72 : 116 + Math.max(0, linije.length - 1) * 30;
        s.g.fillStyle = "#c9a27a"; s.g.fillRect(M, s.y - 10, sir, 3);
    }
    const podnozje = () => { font(18); s.g.fillStyle = "#999"; s.g.fillText(`MiSt Enterijer · ${naslov === "MiSt Enterijer" ? String(podnaslov).split("\n")[0].toLowerCase() : naslov}${String(podnaslov).includes("\n") ? " · " + String(podnaslov).split("\n").slice(naslov === "MiSt Enterijer" ? 1 : 0).join(" · ") : ""} · strana ${strane.length + 1}`, M, A4.h - 40); };
    const nova = () => { podnozje(); strane.push(s.c); s = novaStrana(); zaglavlje(true); };
    const mesto = h => { if (s.y + h > A4.h - M - 40) nova(); };
    const pisi = (t, vel = 22, deb = 400, boja = "#222", x = M, sirina = sir) => {
        font(vel, deb); s.g.fillStyle = boja; const lin = vel * 1.35;
        for (const pasus of String(t).split("\n")) {
            let red = "";
            for (const r of pasus.split(/\s+/)) { const pr = red ? red + " " + r : r; if (s.g.measureText(pr).width > sirina && red) { mesto(lin); s.g.fillText(red, x, s.y + vel); s.y += lin; red = r; } else red = pr; }
            mesto(lin); if (red) s.g.fillText(red, x, s.y + vel); s.y += lin;
        }
    };
    zaglavlje(false);
    for (const b of blokovi) {
        if (b.novaStrana) { nova(); continue; }                       // npr. krojna lista uvek na posebnom papiru
        if (b.naslov && b.slika) { const k = Math.min(sir / b.slika.width, (b.maxH || 600) / b.slika.height); mesto(90 + b.slika.height * k + 10); }   // naslov ostaje uz svoju sliku
        if (b.naslov) { mesto(90); s.y += 14; font(30, 700); s.g.fillStyle = "#6b4a2b"; s.g.fillText(b.naslov, M, s.y + 30); s.y += 42; s.g.fillStyle = "#e3d3c0"; s.g.fillRect(M, s.y, sir, 2); s.y += 12; }
        if (b.meta) for (const [k, v] of b.meta) { if (v == null || v === "") continue; mesto(32); font(22, 700); s.g.fillStyle = "#333"; s.g.fillText(k + ":", M, s.y + 22); const w = s.g.measureText(k + ": ").width; font(22); s.g.fillText(String(v), M + w, s.y + 22); s.y += 32; }
        if (b.tekst) {
            if (b.okvir) {                                                 // tekst u okviru (napomena, komentar, podsetnik)
                const y0 = s.y; s.y += 10; pisi(b.tekst, b.vel || 20, 400, "#333", M + 14, sir - 28); s.y += 8;
                s.g.strokeStyle = "#c9b9a6"; s.g.lineWidth = 1.5; s.g.strokeRect(M, y0, sir, s.y - y0); s.y += 10;
            } else pisi(b.tekst, b.vel || 22, b.deb || 400, b.boja || "#222");
        }
        if (b.slike) {                                                       // više slika jedna pored druge (npr. garderober sa vratima i bez vrata)
            const n = b.slike.length, raz = 24, sl = (sir - raz * (n - 1)) / n, maxH = b.maxH || 600;
            const dim = b.slike.map(im => { const k = Math.min(sl / im.width, maxH / im.height); return [im.width * k, im.height * k]; });
            const vis = Math.max(...dim.map(d => d[1])), nat = b.natpisi ? 34 : 0;
            mesto(vis + nat + 14);
            b.slike.forEach((im, i) => {
                const x = M + i * (sl + raz), [iw, ih] = dim[i];
                if (b.natpisi) { font(20, 700); s.g.fillStyle = "#6b4a2b"; const t = b.natpisi[i] || ""; s.g.fillText(t, x + (sl - s.g.measureText(t).width) / 2, s.y + 22); }
                s.g.drawImage(im, x + (sl - iw) / 2, s.y + nat + (vis - ih), iw, ih);
            });
            s.y += vis + nat + 14;
        }
        if (b.slika) { const im = b.slika, maxH = b.maxH || 600, k = Math.min(sir / im.width, maxH / im.height), iw = im.width * k, ih = im.height * k; mesto(ih + 10); s.g.drawImage(im, M + (sir - iw) / 2, s.y, iw, ih); s.y += ih + 14; }
        if (b.tabela) {
            const { zaglavlje: zg, kolone, redovi } = b.tabela, vel = b.tabela.vel || 20, vis = vel + 12;
            const celija = (v, i, deb, boja) => { const [w, desno] = kolone[i]; let x = M + kolone.slice(0, i).reduce((a, k) => a + k[0], 0); font(vel, deb); s.g.fillStyle = boja; let t = String(v ?? ""); while (s.g.measureText(t).width > w - 12 && t.length > 2) t = t.slice(0, -2) + "…"; s.g.fillText(t, desno ? x + w - 6 - s.g.measureText(t).width : x + 6, s.y + vel + 2); };
            const glava = () => { if (!zg) return; mesto(vis + 4); s.g.fillStyle = "#ecebe7"; s.g.fillRect(M, s.y, sir, vis + 2); zg.forEach((v, i) => celija(v, i, 700, "#25292d")); s.y += vis + 4; };
            glava();
            for (const r of redovi) {
                const cel = Array.isArray(r) ? r : r.celije, jak = !Array.isArray(r) && r.podebljano;
                if (s.y + vis > A4.h - M - 40) { nova(); glava(); }
                if (jak) { s.g.fillStyle = "#f3efe8"; s.g.fillRect(M, s.y, sir, vis); }
                cel.forEach((v, i) => celija(v, i, jak ? 700 : 400, "#222"));
                s.y += vis; s.g.fillStyle = "#e6e2dc"; s.g.fillRect(M, s.y - 1, sir, 1);
            }
            s.y += 10;
        }
    }
    podnozje(); strane.push(s.c);
    return pdfIzStranica(strane);
}
