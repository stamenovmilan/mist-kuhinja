// Boja linija na crtežima prema dezenu ispod njih: na svetlom dezenu tamne, na tamnom svetle (traženo 24.12.).
// Na ekranu se dodaje klasa (.na-tamnom / .na-svetlom, boje su u stil.css); u štampi se menjaju samo linije na tamnom dezenu, papir i ostalo ostaju isti.
const osvetljenost = ([r, g, b]) => { const f = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const PRAG = 0.2;                                                       // ispod ovoga se bela linija vidi bolje nego tamnoplava (jednak kontrast)
const uRgb = t => { let m = /^#([0-9a-f]{6})$/i.exec(t || ""); if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)); m = /^#([0-9a-f]{3})$/i.exec(t || ""); if (m) return [...m[1]].map(c => parseInt(c + c, 16));
    m = /^rgba?\(([^)]+)\)/.exec(t || ""); if (!m) return null; const v = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return v[3] != null && v[3] < 0.6 ? null : v.slice(0, 3); };   // providno: gleda se ono ispod
export const tamnaBoja = t => { const c = uRgb(t); return !!c && osvetljenost(c) < PRAG; };

// mala slika dezena iz aplikacije (slike koje su već u aplikaciji ostaju kakve su)
// slika sa sajta proizvođača → naša sa GitHub-a, uvek sa godom levo-desno (puni app.js iz dezeni.json). Proizvođačima je god negde uspravan, negde položen, pa se za crtanje goda koristi samo naša (30.12.)
export const SLIKE_GODA = new Map();
export const slikaSaGodom = d => { if (!d || Array.isArray(d.isecak)) return null; const u = SLIKE_GODA.get(String(d.img)) || (/^podaci\//.test(d.slika || "") ? d.slika : null); return u ? new URL(u, import.meta.url).href : null; };
export const malaSlika = u => /dezeni-uzorci/.test(u) ? u : "podaci/dezeni-mini/" + String(u).split("?")[0].split("/").pop();
const proseci = new Map();
// prosečna boja dela slike koji se vidi u uzorku; null kad slika nije dostupna
function prosek(url, [x, y, w, h] = [0, 0, 1, 1]) {
    const k = [url, x, y, w, h].join("|");
    if (!proseci.has(k)) proseci.set(k, (async () => { try {
        const im = new Image(); im.src = /^data:/.test(url) ? url : malaSlika(url); await im.decode(); const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement("canvas"); c.width = c.height = 1;
        const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(im, x * W, y * H, w * W, h * H, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
    } catch (e) { proseci.delete(k); return null; } })());
    return proseci.get(k);
}
const LINIJE = new Set(["#3a3530", "#5a4a3a", "#7a5a32", "#8d867e", "#bbb", "#5b4630"]);   // linije ploča; kote, upozorenja, uređaji i izbor zadržavaju svoju boju
const br = (e, a) => Number(e.getAttribute(a)) || 0;
const tacke = e => (e.getAttribute("points") || "").trim().split(/\s+/).map(q => q.split(",").map(Number));
const okvir = t => { const a = t.map(q => q[0]), b = t.map(q => q[1]); return [Math.min(...a), Math.min(...b), Math.max(...a), Math.max(...b)]; };
const unutra = (p, x, y) => { let u = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) u = !u; return u; };
// tri tačke na liniji (sama sredina ume da padne u razmak između dva krila)
function tackeLinije(e) {
    if (e.tagName === "g") return e.firstElementChild ? tackeLinije(e.firstElementChild) : [];
    if (e.tagName === "circle") return [[br(e, "cx"), br(e, "cy")]];
    const na = (a, b) => [0.3, 0.5, 0.7].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    if (e.tagName === "line") return na([br(e, "x1"), br(e, "y1")], [br(e, "x2"), br(e, "y2")]);
    const o = e.tagName === "rect" ? [br(e, "x"), br(e, "y"), br(e, "x") + br(e, "width"), br(e, "y") + br(e, "height")] : okvir(tacke(e));
    return na([o[0], o[1]], [o[2], o[3]]);
}
export async function oznaciLinije(svg, { stampa = false } = {}) { (await izmeriLinije(svg, stampa))(); return svg; }
// samo čita; vraća funkciju koja upisuje klase – tako se za mnogo crteža prvo sve pročita, pa sve upiše (pregledač ne računa stilove iznova za svaki)
async function izmeriLinije(svg, stampa) {
    const el = [...svg.querySelectorAll("rect, polygon, polyline, line, circle, g.sarka")].filter(e => !e.closest("defs") && !(e.tagName !== "g" && e.closest("g.sarka")));
    const uzorci = new Map(); await Promise.all([...svg.querySelectorAll("pattern")].map(async p => { const im = p.querySelector("image"); if (!im) return; const u = im.getAttribute("data-izvor") || im.getAttribute("href"), w = br(p, "width"), h = br(p, "height"), iw = br(im, "width") || w, ih = br(im, "height") || h;
        uzorci.set(p.id, u && await prosek(u, [-br(im, "x") / iw, -br(im, "y") / ih, Math.min(1, w / iw), Math.min(1, h / ih)])); }));
    const ploce = [], posao = [];                                       // ploče do sada nacrtane; [linija, tamno ispod?]
    const ispod = s => { for (let i = ploce.length - 1; i >= 0; i--) { const { o, t, tamna } = ploce[i]; if (s[0] >= o[0] && s[0] <= o[2] && s[1] >= o[1] && s[1] <= o[3] && (!t || unutra(t, ...s))) return tamna; } return null; };
    for (const e of el) {
        const fA = e.getAttribute("fill"), rucka = e.tagName === "rect" && e.getAttribute("rx") === "1.5" && fA === "#3a3530" || e.tagName === "line" && e.getAttribute("stroke-linecap") === "round";
        const linija = e.matches(".otvaranje, .sarka") || LINIJE.has(e.getAttribute("stroke")), povrs = !rucka && (e.tagName === "rect" || e.tagName === "polygon") && fA !== "none" && fA !== "transparent";
        let svoja = null;
        if (povrs) { const f = stampa ? fA : getComputedStyle(e).fill, m = /url\(["']?#([^"')]+)/.exec(f || ""), c = m ? uzorci.get(m[1]) : uRgb(f);
            if (c) { const t = e.tagName === "rect" ? null : tacke(e), o = t ? okvir(t) : [br(e, "x"), br(e, "y"), br(e, "x") + br(e, "width"), br(e, "y") + br(e, "height")]; svoja = { o, t, tamna: osvetljenost(c) < PRAG }; ploce.push(svoja); } }
        if (!linija && !(rucka && stampa)) continue;
        let tamna = svoja ? svoja.tamna : null;
        if (!svoja) { const g = tackeLinije(e).map(ispod), da = g.filter(x => x === true).length, ne = g.filter(x => x === false).length; if (da || ne) tamna = da >= ne; }
        posao.push([e, tamna, rucka]);
    }
    return () => { for (const [e, t, rucka] of posao) {
        if (stampa) { if (t) { if (e.getAttribute("stroke") && e.getAttribute("stroke") !== "none") e.setAttribute("stroke", "#ffffff"); if (rucka && e.tagName === "rect") e.setAttribute("fill", "#ffffff"); } }
        else { e.classList.toggle("na-tamnom", t !== false); e.classList.toggle("na-svetlom", t === false); }   // van ploča je plava podloga crteža
    } };
}
// svaki crtež koji se pojavi na ekranu
const CRTEZI = ":is(.crtez, .crtez-jedan, .crtez-omot, .skica-3d-red, .skica-kontejner, .p3-okvir) svg:not(.ilu)";
export function pratiCrteze(koren = document.body) {
    const red = new Set(); let ceka = false;
    const obradi = async () => { ceka = false; const l = [...red].filter(s => s.isConnected && s.matches(CRTEZI)); red.clear();
        const upis = await Promise.all(l.map(s => izmeriLinije(s, false).catch(e => { console.error(e); return () => { }; }))); for (const f of upis) f(); };
    new MutationObserver(m => { for (const x of m) for (const n of x.addedNodes) { if (n.nodeType !== 1) continue; if (n.tagName === "svg") red.add(n); else if (n.firstElementChild) n.querySelectorAll("svg").forEach(s => red.add(s)); } if (red.size && !ceka) { ceka = true; queueMicrotask(obradi); } }).observe(koren, { childList: true, subtree: true });
}
