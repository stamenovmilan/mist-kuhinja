import { oznaciLinije } from "./linije.js";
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
        const c = typeof platna[i] === "function" ? platna[i]() : platna[i], jpg = new Uint8Array(await (await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.86))).arrayBuffer());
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
    await oznaciLinije(s, { stampa: true }).catch(e => console.error(e));   // na tamnom dezenu bele linije; papir ostaje beo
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
export const slikaIzBloba = blob => new Promise((ok, ne) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ne; i.src = URL.createObjectURL(blob); });

// ---------- Crtanje strane ----------
function novaStrana() {
    const c = document.createElement("canvas"); c.width = A4.w; c.height = A4.h;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    return { c, g, y: M };
}
// ---------- Opšti dokument (ponuda, interni obračun, nabavka, krojna lista, montaža) ----------
// blokovi: { naslov } | { meta: [[oznaka, vrednost]] } | { tekst, okvir, vel } | { slika (Image/Canvas), maxH }
//          | { slike: [Image…], natpisi: [tekst…], maxH } – slike jedna pored druge
//          | { dezeni: [{ gde, sifra, naziv, img }] } – dezeni sa sličicom
//          | { tabela: { zaglavlje: [...], kolone: [[širina px, desno]], redovi: [[...], { podebljano, celije }] } }
// izgled "ponuda" (za kupca): slova iz aplikacije i podeoci metra u zaglavlju; svi dokumenti su crno-beli, boja ide samo na slike (izbor korisnika 24.12.)
const BOJA = { tinta: "#17202E", linija: "#C9D0DB", magla: "#EDF0F4", siva: "#56627A" };
function metarNaPapiru(g, x, y, w, h) {
    g.fillStyle = BOJA.tinta; g.fillRect(x, y + h - 1.5, w, 1.5);          // štampa bez boje (24.12.): samo linija i podeoci, boja ide samo na slike
    for (let i = 1, k = x + 12; k < x + w - 2; i++, k += 12) { const v = i % 5 ? h * 0.4 : h * 0.75; g.fillRect(k, y + h - v, 1.5, v); }
}
async function slova() {
    if (document.fonts) await Promise.race([Promise.all(['400 20px Onest', '600 20px Onest', '700 20px "Bricolage Grotesque"'].map(f => document.fonts.load(f, "Aač").catch(() => null))), new Promise(ok => setTimeout(ok, 4000))]);
}
export async function pdfDokument({ naslov, podnaslov = "", logo = null, blokovi = [], izgled = "" }) {
    const pon = izgled === "ponuda"; if (pon) await slova();
    const SISTEM = 'system-ui, "Segoe UI", Roboto, Arial, sans-serif';
    const strane = [];
    let s = novaStrana();
    const font = (vel, deb = 400) => { s.g.font = pon ? `${deb >= 700 ? 600 : deb} ${vel}px Onest, ${SISTEM}` : `${deb} ${vel}px ${SISTEM}`; };
    const fontN = vel => { if (pon) s.g.font = `700 ${vel}px "Bricolage Grotesque", Onest, ${SISTEM}`; else font(vel, 700); };   // naslovi i cena
    const sir = A4.w - 2 * M;
    function zaglavlje(kratko) {
        if (logo) { const k = (kratko ? 56 : 96) / logo.height; s.g.drawImage(logo, M, s.y, logo.width * k, logo.height * k); }
        const x0 = M + (logo ? (kratko ? 76 : 120) : 0);
        fontN(kratko ? 24 : 40); s.g.fillStyle = BOJA.tinta; s.g.fillText(naslov, x0, s.y + (kratko ? 38 : 48));
        const linije = String(podnaslov || "").split("\n").filter(Boolean);
        if (!kratko) linije.forEach((t, i) => { font(22, i === 0 && linije.length > 1 ? 700 : 400); s.g.fillStyle = i === 0 && linije.length > 1 ? BOJA.tinta : BOJA.siva; s.g.fillText(t, x0, s.y + 84 + i * 30); });
        s.y += kratko ? 72 : 116 + Math.max(0, linije.length - 1) * 30;
        if (pon) { metarNaPapiru(s.g, M, s.y - 10, sir, 16); s.y += 18; } else { s.g.fillStyle = BOJA.tinta; s.g.fillRect(M, s.y - 10, sir, 3); s.g.fillRect(M, s.y - 10, 180, 6); }
    }
    const podnozje = () => { font(18); s.g.fillStyle = pon ? BOJA.siva : "#999"; s.g.fillText(`MiSt Enterijer · ${naslov === "MiSt Enterijer" ? String(podnaslov).split("\n")[0].toLowerCase() : naslov}${String(podnaslov).includes("\n") ? " · " + String(podnaslov).split("\n").slice(naslov === "MiSt Enterijer" ? 1 : 0).join(" · ") : ""} · strana ${strane.length + 1}`, M, A4.h - 40); };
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
        if (b.tabela && b.zajedno) {                                   // kratka tabela (cena) se ne prelama: ide cela, sa naslovom, na sledeću stranu
            const vis = (b.tabela.vel || 20) + 12, uk = (b.naslov ? 90 : 0) + (b.tabela.zaglavlje ? vis + 4 : 0) + b.tabela.redovi.length * vis + 10 + (pon ? 30 : 0);
            if (uk < A4.h - 2 * M - 200) mesto(uk);
        }
        if (b.naslov && b.slika) { const k = Math.min(sir / b.slika.width, (b.maxH || 600) / b.slika.height); mesto(90 + b.slika.height * k + 10); }   // naslov ostaje uz svoju sliku
        if (b.naslov) { mesto(b.uzTabelu ? 230 : 90); s.y += 14; fontN(30); s.g.fillStyle = BOJA.tinta; s.g.fillText(b.naslov, M, s.y + 30); s.y += 42; s.g.fillStyle = BOJA.linija; s.g.fillRect(M, s.y, sir, 2); s.y += 12; }
        if (b.meta) for (const [k, v] of b.meta) { if (v == null || v === "") continue; mesto(32); font(22, 700); s.g.fillStyle = "#333"; s.g.fillText(k + ":", M, s.y + 22); const w = s.g.measureText(k + ": ").width; font(22); s.g.fillText(String(v), M + w, s.y + 22); s.y += 32; }
        if (b.tekst) {
            if (b.okvir) {                                                 // tekst u okviru (napomena, komentar, podsetnik)
                const y0 = s.y; s.y += 10; pisi(b.tekst, b.vel || 20, 400, "#333", M + 14, sir - 28); s.y += 8;
                s.g.strokeStyle = BOJA.linija; s.g.lineWidth = 1.5; s.g.strokeRect(M, y0, sir, s.y - y0); s.y += 10;
            } else pisi(b.tekst, b.vel || 22, b.deb || 400, b.boja || "#222");
        }
        if (b.slike) {                                                       // više slika jedna pored druge (npr. garderober sa vratima i bez vrata)
            const n = b.slike.length, raz = 24, sl = (sir - raz * (n - 1)) / n, maxH = b.maxH || 600;
            const dim = b.slike.map(im => { const k = Math.min(sl / im.width, maxH / im.height); return [im.width * k, im.height * k]; });
            const vis = Math.max(...dim.map(d => d[1])), nat = b.natpisi ? 34 : 0;
            mesto(vis + nat + 14);
            b.slike.forEach((im, i) => {
                const x = M + i * (sl + raz), [iw, ih] = dim[i];
                if (b.natpisi) { font(20, 700); s.g.fillStyle = BOJA.tinta; const t = b.natpisi[i] || ""; s.g.fillText(t, x + (sl - s.g.measureText(t).width) / 2, s.y + 22); }
                s.g.drawImage(im, x + (sl - iw) / 2, s.y + nat + (vis - ih), iw, ih);
            });
            s.y += vis + nat + 14;
        }
        if (b.dezeni) for (const d of b.dezeni) {                        // dezen: sličica + gde se koristi + šifra i naziv
            mesto(84);
            try { if (d.img) s.g.drawImage(await slikaIzBloba(await blobDezena(d.img)), M, s.y, 110, 74); } catch (e) { }
            font(22, 700); s.g.fillStyle = "#222"; s.g.fillText(d.gde || d.sifra || "", M + 130, s.y + 28);   // bez „gde“ (ponuda, 21.12.): šifra krupno, naziv ispod
            font(20); s.g.fillStyle = "#444"; s.g.fillText((d.gde ? `${d.sifra} – ${d.naziv}` : d.naziv || "").slice(0, 80), M + 130, s.y + 58);
            s.y += 84;
        }
        if (b.slika) { const im = b.slika, maxH = b.maxH || 600, k = Math.min(sir / im.width, maxH / im.height), iw = im.width * k, ih = im.height * k; mesto(ih + 10); s.g.drawImage(im, M + (sir - iw) / 2, s.y, iw, ih); s.y += ih + 14; }
        if (b.tabela) {
            const { zaglavlje: zg, kolone, redovi } = b.tabela, vel = b.tabela.vel || 20, vis = vel + 12;
            const celija = (v, i, deb, boja, vel = b.tabela.vel || 20) => { const [w, desno] = kolone[i]; let x = M + kolone.slice(0, i).reduce((a, k) => a + k[0], 0); if (vel > 24) fontN(vel); else font(vel, deb); s.g.fillStyle = boja; let t = String(v ?? ""); while (s.g.measureText(t).width > w - 12 && t.length > 2) t = t.slice(0, -2) + "…"; s.g.fillText(t, desno ? x + w - 6 - s.g.measureText(t).width : x + 6, s.y + vel + 2); };
            const glava = () => { if (!zg) return; mesto(vis + 4); s.g.fillStyle = BOJA.magla; s.g.fillRect(M, s.y, sir, vis + 2); zg.forEach((v, i) => celija(v, i, 700, "#25292d")); s.y += vis + 4; };
            glava();
            for (const r of redovi) {
                const cel = Array.isArray(r) ? r : r.celije, jak = !Array.isArray(r) && r.podebljano;
                if (b.tabela.prelom && !jak) {                              // tekst se prelama u ćeliji (ništa se ne seče); prvi red prve kolone sa tekstom je podebljan
                    const lv = vel + 5, red = cel.map((v, i) => String(v ?? "").split("\n").flatMap((t, j) => { const deb = i === b.tabela.prelom && !j ? 700 : 400; font(vel, deb); const l = []; let q = ""; for (const w of t.split(" ")) { const n = q ? q + " " + w : w; if (q && s.g.measureText(n).width > kolone[i][0] - 14) { l.push([q, deb]); q = w; } else q = n; } l.push([q, deb]); return l; }));
                    const hR = Math.max(...red.map(l => l.length)) * lv + 9; if (s.y + hR > A4.h - M - 40) { nova(); glava(); }
                    red.forEach((l, i) => l.forEach(([t, deb], j) => { font(vel, deb); s.g.fillStyle = "#222"; const x = M + kolone.slice(0, i).reduce((a, k) => a + k[0], 0), w = kolone[i][0]; s.g.fillText(t, kolone[i][1] ? x + w - 6 - s.g.measureText(t).width : x + 6, s.y + vel + 2 + j * lv); }));
                    s.y += hR; s.g.fillStyle = "#DDE2EA"; s.g.fillRect(M, s.y - 1, sir, 1); continue;
                }
                if (s.y + vis > A4.h - M - 40) { nova(); glava(); }
                if (pon && jak && /^UKUPNO Din/.test(cel[0])) {           // ukupna cena: krupno na žutoj traci
                    mesto(60); s.y += 4; s.g.strokeStyle = BOJA.tinta; s.g.lineWidth = 2.5; s.g.strokeRect(M + 1, s.y, sir - 2, 50); s.y += 8; cel.forEach((v, i) => celija(v, i, 700, BOJA.tinta, 28)); s.y += 46; continue;
                }
                if (jak) { s.g.fillStyle = BOJA.magla; s.g.fillRect(M, s.y, sir, vis); }
                cel.forEach((v, i) => celija(v, i, jak ? 700 : 400, "#222"));
                s.y += vis; s.g.fillStyle = "#DDE2EA"; s.g.fillRect(M, s.y - 1, sir, 1);
            }
            s.y += 10;
        }
    }
    podnozje(); strane.push(s.c);
    return pdfIzStranica(strane);
}
