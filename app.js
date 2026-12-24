// MiSt Enterijer – nameštaj po meri (probna verzija, korak 1)
// Projekti, slike, visina prostora, lokacija i izbor dezena. Sve ostaje u telefonu.
import { projekti, slike, noviId, smanji } from "./baza.js";
import { porukePoMerenju, napraviPlan, MONTAZA_GORE, PROZOR_RAZMAK, NISE_STD, boksRedZida, izmeniBokseve, kljucBoksa, preklapanjaProzora, postaviMasinu, planIzRasporeda, rasporedIzPlana, promeniSirinu, uskladiZid, promeniVrstu, vrstaKorpusa, policeGornjih, uzSlepiUgao, STANDARD, korisnoZida, vrhKuhinje, IZNAD_FRIZIDERA, DEKO_MASKA_DUB, menjaSirinuGornjeg, GORNJI_MIN, GORNJI_MAX, BOKS_MIN, BOKS_MAX, jedanKorpus, mereJednog, VRSTE_JEDNOG, granicaSlepog, mozePodelaGornjeg } from "./plan.js";
import { crtajSpreda, crtajOtvore, crtajKosi, crtajBocno, crtajPerspektiva, crtajProstor, crtajProstor3D, razmestiKote } from "./crtez.js";
import { saDodatim, postaviRadnuDuz, obracunaj, kmPutem, BARSKI, OTPAD, PROCENTI_ZARADE } from "./obracun.js";
import { engleski } from "./ai-besplatno.js";
import { ai, planIzAnalize, proveriKljuc } from "./ai.js";
import { podesavanja, sacuvajPodesavanja, osveziKurs, procitajKurs, nazivKursa } from "./podesavanja.js";
import { primeniIzradu, NACINI_IZRADE, ZAZORI_IZRADE, IZRADA_PODRAZUMEVANO } from "./izrada.js";
import * as Mer from "./merenje.js";
import { crtajZidMerenja } from "./merenje-prikaz.js";
import { poveziLaser, laserPodrzan, laserPovezan, naMeru, primiMeru, poznatLaser } from "./laser.js";
import { deloviIzCsv, okovIzDelova, obracunSpoljni, OPIS_PRAVILA, PRAVILA_OSNOVNA, jeSpojen, donjaPloca, jePloca, jeOgledalo, krojnaSpoljnog, spojeniPregled, kant242, godS, poGodu, postaviGod } from "./spoljni.js";
import { cenovnik, ceneArtikala, sacuvajCenovnik, vratiPodrazumevani, sinhronizujCenovnik, naziviArtikala, posaljiArtikalNaGithub } from "./cenovnik.js";
import { tvElement } from "./tvset.js";
import { slobodanElement, napraviSlobodne, mestoNaZidu, nazivSlobodnog, SLOBODAN_PODRAZ } from "./slobodan.js";
import { zauzetoNaZidu, napraviOblogu, crtajOblogu, napomeneObloge, OBLOGA_PODRAZ, brLetvica } from "./obloga.js";
import { G, VRSTE_KORPUSA, OPCIJE_GARDEROBERA, planGarderobera, modelGarderobera, obracunGarderobera, crtajGarderober } from "./garderober.js";
import { ilu, iluURazmeri, visineIzMera } from "./ilustracije.js";
import { modelKuhinje as modelKuhinjeT, krojnaLista as krojnaListaT, deloviZaMontazu } from "./model3d.js";
import { tablePoMaterijalu, opisTable, postaviMinVisak, postaviSecenje, opisNeStaje, stajeNaTablu, kljucPodele, primeniPodelu, prepolovi } from "./tabla.js";
import { trakeDezena, nazivDezena, osaGoda, merePloce, godPoKracoj } from "./model3d.js";
import { postaviOpsta, OPSTA_PRAVILA, GRUPE_OPSTIH, OP, LED_BOJE, LED_UPRAVLJANJE, ledIzbor, opisNabavke, GRUPE_NABAVKE } from "./okov.js";
import { malaSlika, oznaciLinije, pratiCrteze } from "./linije.js";
import { OTVARANJA, otvaranje, jeGola, postaviOtvaranje, GOLA_BOJE, visinaLajsne, povisenje } from "./hvat.js";
import { pregled3d, podaciModela, podaciSkice, mm1, stablo, linijeOtvaranja } from "./pregled3d.js";
// padajući izbor / polje sa sličicom koja prati izabranu vrednost (sličica desno od pitanja, ne gura tekst)
const iluMesto = (kljuc, v, opts) => { const el = h("span", { class: "ilu-mesto" }, ilu(kljuc, v, opts)); el.osvezi = nv => el.replaceChildren(...bez(ilu(kljuc, nv, opts))); return el.firstChild ? el : null; };
const saIlu = (labela, mesto) => { if (mesto) { labela.classList.add("sa-ilu"); labela.append(mesto); } return labela; };
primeniIzradu(podesavanja().izrada);   // pravila izrade iz podešavanja važe od starta, za sve projekte
let laserCilj = null;
// 📡 Bosch laser: na telefonu i laptopu direktno preko Bluetooth-a; u SketchUp-u preko dodatka „Bosch GLM Bridge“ (laser drži samo jednu vezu)
const laserUSketchupu = () => !!(window.sketchup && window.sketchup.mist_laser), imaLaser = () => laserUSketchupu() || laserPodrzan();
async function ukljuciLaser() { if (laserUSketchupu()) { window.sketchup.mist_laser(""); return "GLM Bridge"; } return poveziLaser(t => poruka(t)); }
window.mistLaserMera = mm => primiMeru(Number(mm));

const VERZIJA = "2.17.0";
const KRAGUJEVAC = { lat: 44.0128, lon: 20.9114 };
const $ = s => document.querySelector(s);
const ekran = $("#ekran");
// širok prozor (Windows, SketchUp, laptop): isti uslov kao @media u stil.css
const SIROKO = matchMedia("(min-width: 1000px) and (min-height: 520px)");
$("#verzija").textContent = "v" + VERZIJA;

// slike dezena sa sajta proizvođača kod kojih god ide uspravno (u dezeni.json „ig“: 1) – sve slike dezena se prikazuju sa godom levo-desno
const GOD_USP = new Map();   // slika sa sajta proizvođača → naša sa GitHub-a (podaci/dezeni-slike, god levo-desno); mala kopija kad velika nije isti uzorak (traženo 22.12.)
const h = (tag, attrs = {}, ...deca) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
        if (k === "class") e.className = v;
        else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
        else if (v === true) e.setAttribute(k, "");
        else if (v !== false && v != null) e.setAttribute(k, v);
    }
    if (tag === "img" && attrs && GOD_USP.has(String(attrs.src))) e.src = GOD_USP.get(String(attrs.src));   // slika sa sajta proizvođača: prikazuje se naša sa GitHub-a, god levo-desno (traženo 22.12.)
    deca.flat().forEach(d => d != null && e.append(d instanceof Node ? d : document.createTextNode(d)));
    return e;
};
let porukaTajmer;
function poruka(t) {
    const p = $("#poruka"); p.textContent = t; p.hidden = false;
    clearTimeout(porukaTajmer); porukaTajmer = setTimeout(() => p.hidden = true, 3200);
}
const bez = (...a) => a.filter(x => x != null && x !== false);
// List preko celog ekrana (sporedna podešavanja), da glavni ekran ostane bez skrolovanja
// Prozor preko ekrana. Otvaranje dodaje korak u istoriju, pa „Nazad“ (dugme gore, telefon, pregledač) prvo zatvori prozor.
let brojListe = 0, stanjeIst = history.state;
function otvoriList(naslov, ...sadrzaj) {
    const vecOtvoren = document.querySelector(".list");
    document.querySelectorAll(".list").forEach(l => l.remove());
    const l = h("div", { class: "list" },
        h("div", { class: "list-vrh" }, h("b", {}, naslov), h("button", { onclick: () => { l.remove(); if (l.zatvori) l.zatvori(); } }, "✓ Gotovo")),
        h("div", { class: "list-telo" }, ...sadrzaj.flat().filter(x => x != null)));
    document.body.append(l);
    const st = { mistList: ++brojListe, h: location.hash };
    if (history.state && history.state.mistList && history.state.h === location.hash) history.replaceState(st, ""); else history.pushState(st, "");   // prozor umesto prozora (ili posle zatvorenog): isti korak
    stanjeIst = st;
    return l;
}
// prozor u prozoru (🧮 Obračun → Pločasti, Kant, Okov – traženo 21.12.): „‹ Nazad“ vraća na prethodni prozor, „✓ Gotovo“ zatvara oba
function otvoriPodList(naslov, ...sadrzaj) {
    const rod = [...document.querySelectorAll(".list")].pop();
    if (!rod) return otvoriList(naslov, ...sadrzaj);
    rod.style.display = "none";
    const l = h("div", { class: "list" },
        h("div", { class: "list-vrh" }, h("button", { onclick: () => { l.remove(); rod.style.display = ""; } }, "‹ Nazad"), h("b", {}, naslov),
            h("button", { onclick: () => { for (let q = l; q; q = q.roditelj) { q.remove(); if (q !== l && q.zatvori) q.zatvori(); } } }, "✓ Gotovo")),
        h("div", { class: "list-telo" }, ...sadrzaj.flat().filter(x => x != null)));
    l.roditelj = rod; document.body.append(l);
    return l;
}
window.addEventListener("popstate", () => {
    const bilo = stanjeIst; stanjeIst = history.state;
    const l = [...document.querySelectorAll(".list")].pop();
    if (l && l.roditelj) { l.remove(); l.roditelj.style.display = ""; const st = { mistList: ++brojListe, h: location.hash }; history.pushState(st, ""); stanjeIst = st; return; }   // Nazad iz prozora u prozoru: prethodni prozor
    if (l) { l.remove(); if (l.zatvori) l.zatvori(); return; }                       // Nazad zatvara otvoren prozor
    if (bilo && bilo.mistList && bilo.h === location.hash && !(history.state && history.state.mistList)) history.back();   // prozor je već zatvoren: korak preskočiti
});
// dugme „‹ Nazad“ u gornjoj traci: prethodna stranica (prozor se prvo zatvori); bez istorije – na projekte
let kretaoSe = false;                                                    // bilo je kretanja unutar aplikacije (inače „Nazad“ ne izlazi iz nje)
window.addEventListener("hashchange", () => { kretaoSe = true; });
function nazad() {
    if (kretaoSe || (history.state && history.state.mistList)) { history.back(); return; }
    location.hash = "#/";
}
document.getElementById("nazad")?.addEventListener("click", nazad);
// Stranice (umesto skrolovanja): niz elemenata, po n na stranu, strelice ‹ ›
function stranice(lista, n, napravi, klasa, stanje = { s: 0 }) {
    const omot = h("div", { class: "stranice-omot" });
    const crtaj = () => {
        const ukupno = Math.max(1, Math.ceil(lista.length / n));
        stanje.s = Math.min(stanje.s, ukupno - 1);
        const deo = lista.slice(stanje.s * n, stanje.s * n + n);
        omot.replaceChildren(...bez(h("div", { class: klasa }, ...deo.map(napravi)),
            ukupno > 1 ? h("div", { class: "strelice" },
                h("button", { disabled: stanje.s === 0, onclick: () => { stanje.s--; crtaj(); } }, "‹"),
                h("span", { class: "broj" }, `${stanje.s + 1} / ${ukupno}`),
                h("button", { disabled: stanje.s >= ukupno - 1, onclick: () => { stanje.s++; crtaj(); } }, "›")) : null));
    };
    crtaj();
    prevlacenje(omot, () => { if (stanje.s < Math.ceil(lista.length / n) - 1) { stanje.s++; crtaj(); } }, () => { if (stanje.s > 0) { stanje.s--; crtaj(); } });
    return omot;
}
// Prevlačenje prstom levo / desno (sledeća / prethodna)
function prevlacenje(el, sledeca, prethodna) {
    let x0 = null, y0 = 0;
    el.addEventListener("touchstart", e => { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } else x0 = null; }, { passive: true });
    el.addEventListener("touchend", e => {
        if (x0 == null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) (dx < 0 ? sledeca : prethodna)();
    }, { passive: true });
}
// Slike preko celog ekrana: prevlačenje levo / desno za sledeću sliku
function galerijaPreko(elementi, i = 0) {
    const mesto = h("div", { class: "galerija-slika" }), broj = h("span", { class: "broj" });
    const l = h("div", { class: "galerija-preko" }, mesto,
        h("div", { class: "galerija-dno" }, h("button", { onclick: () => idi(-1) }, "‹"), broj, h("button", { onclick: () => idi(1) }, "›"), h("button", { onclick: () => l.remove() }, "✕")));
    const idi = d => { i = Math.max(0, Math.min(elementi.length - 1, i + d)); const k = elementi[i].cloneNode(true); k.onclick = null; mesto.replaceChildren(k); broj.textContent = `${i + 1} / ${elementi.length}`; };
    prevlacenje(l, () => idi(1), () => idi(-1));
    document.body.append(l); idi(0);
}
const din = n => Math.round(n).toLocaleString("sr-RS") + " RSD";
const eur = n => Math.round(n).toLocaleString("sr-RS") + " €";
// iznos u RSD i (≈) u evrima po prodajnom kursu NBS
const dinEur = (n, kurs) => din(n) + (kurs ? ` (≈ ${eur(n / kurs)})` : "");
// parametri obračuna iz podešavanja aplikacije
function obracunIzPodesavanja() {
    const s = podesavanja(); postaviOpsta((s.pravilaOkova || {}).opsta); postaviRadnuDuz(s.radnaDuz); postaviSecenje(s.testera, s.krajcovanje); postaviMdf();
    return { kant: { pvc: s.kantPVC, abs: s.kantABS, abs242: s.kantABS242, abs122: s.kantABS122 }, prevozDinKm: s.prevozDinKm, uvecanje: s.uvecanje, uvecanjeNa: s.uvecanjeNa, kurs: s.kursEur, ogledaloEur: s.cenaOgledalaEur, stakloEur: s.cenaStaklaEur, naziviArtikala: naziviArtikala(),
        imeDezena: nazivDezena, tableZa: tableIzKrojne, krojnaKuhinje: (plan, mat) => krojnaListaT(modelKuhinjeT(plan, mat, {})), oblogaKuhinje: (plan, mat) => modelKuhinjeT(plan, mat, {}).elementi.filter(e => e.obloga), slobodniKuhinje: (plan, mat) => modelKuhinjeT(plan, mat, {}).elementi.filter(e => e.slobodan), deloviKuhinje: (plan, mat) => deloviZaMontazu(modelKuhinjeT(plan, mat, {})) };   // ploče po tablama 2800 × 2070 (višak > pola table se ne naplaćuje)
}
// iskorišćenost tabli iz krojne liste: dezen se prepoznaje po „šifra naziv“ iz izabranih materijala, a ako ga nema – po šifri iz baze
function tableIzKrojne(krojna, materijali = [], mere = {}, opc = {}) {
    const svi = (DEZENI && DEZENI.dezeni) || [], norm = t => String(t || "").toLowerCase().replace(/\s+/g, " ").trim();
    const dezenZa = (ime, deb) => {
        const n = norm(ime), ploca = d => d && d.t !== "R" && d.m !== "R";             // delovi iz table nikad nisu radna ploča
        const tacan = materijali.find(d => ploca(d) && (norm(`${d.s} ${d.n}`) === n || norm(`${d.s} - ${d.n}`) === n || norm(`${d.s} - ${nazivDezena(d)}`) === n)) || svi.find(d => ploca(d) && (norm(`${d.s} - ${d.n}`) === n || norm(`${d.s} - ${nazivDezena(d)}`) === n));
        if (tacan) return tacan;
        const kand = [...materijali, ...svi].filter(d => ploca(d) && d.s && n.includes(norm(d.s)));
        const ocena = d => (n.includes(norm(d.n)) || n.includes(norm(nazivDezena(d))) ? 0 : 100) + (deb ? Math.abs((d.d || 18) / 10 - deb) * 10 : 0) - d.s.length / 100;
        return kand.sort((a, b) => ocena(a) - ocena(b))[0] || null;
    };
    const sp = podesavanja(); postaviMinVisak(Number(sp.visakMinDuz) || 60, Number(sp.visakMinSir) || 100);   // korisni višak (cm)
    postaviSecenje(sp.testera, sp.krajcovanje); postaviMdf();
    try { return tablePoMaterijalu(krojna, dezenZa, mere, opc); } catch (e) { console.error(e); return []; }
}
const datum = iso => new Date(iso).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" });

// ---------- Dezeni (baza iz foldera korisnika + Pinoles) ----------
let DEZENI = null;
const VRSTE = { J: "Jednobojni", D: "Drvo", K: "Kamen, beton, metal", T: "Tekstil", S: "Visoki sjaj" };
async function dezeni() {
    if (!DEZENI) DEZENI = (await (await fetch("podaci/dezeni.json")).json());
    if (!GOD_USP.size) for (const d of DEZENI.dezeni || []) if (d.img && /^https?:/.test(d.img) && (d.slika || d.ig)) GOD_USP.set(d.img, d.ig === "m" || d.im || !d.slika ? "podaci/dezeni-mini/" + String(d.img).split("?")[0].split("/").pop() : d.slika);
    for (const d of DEZENI.dezeni || []) if (d.j === "tabla" && d.tabla && d.tabla[0] > 0) Object.assign(d, { poTabli: d.c, c: Math.round(d.c / (d.tabla[0] * d.tabla[1] / 1e6)), j: "m²" });   // cena cele table (0720 Fenix) → cena po m², kao svi ostali dezeni (traženo 24.12.)
    postaviMdf();
    return DEZENI;
}
// MDF table: podrazumevano 2800 × 1220 (⚙ Podešavanja → Sečenje ploča, traženo 23.12.); važi za obračun, raspored i .TAB. Dezen koji se kupuje na celu tablu (cena po tabli) ostaje kako je u katalogu.
function postaviMdf() {
    const s = podesavanja(), a = Number(s.mdfDuz) > 0 ? Number(s.mdfDuz) : 2800, b = Number(s.mdfSir) > 0 ? Number(s.mdfSir) : 1220, t = [Math.max(a, b), Math.min(a, b)];
    for (const d of (DEZENI && DEZENI.dezeni) || []) if (d.m === "F" && !d.poTabli && tipPloce(d) === "M") d.tabla = t;
}
const zaFront = d => d.m === "F";
const zaRadnu = d => d.m === "R" || d.m === "C";
const vrstaDezena = d => d.p === "S" ? "S" : d.v;
const mesaj = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 10 nasumičnih dezena, mešano po vrstama (AI će kasnije birati po slici prostora)
function desetPredloga(svi, iskljuci = new Set()) {
    const front = svi.filter(d => zaFront(d) && d.img && !iskljuci.has(d.s));
    const uzmi = (vrsta, n) => mesaj(front.filter(d => vrstaDezena(d) === vrsta)).slice(0, n);
    return mesaj([...uzmi("J", 3), ...uzmi("D", 4), ...uzmi("K", 2), ...uzmi("S", 1)]);
}

// Čitljivi natpisi na crtežima: kad se crtež smanji na ekran telefona, tekst se uveća da bude bar 9 px na ekranu
const MIN_TEKST = 9;
function citljivCrtez(svgEl) {
    const vb = (svgEl.dataset.vb0 || svgEl.getAttribute("viewBox") || "").split(" ").map(Number);
    const sir = svgEl.clientWidth || svgEl.getBoundingClientRect().width;
    if (!vb[2] || !sir) return;
    const r = svgEl.getBoundingClientRect(), skala = Math.min(r.width / vb[2], r.height / vb[3] || Infinity);
    if (!isFinite(skala) || skala <= 0 || svgEl.dataset.skala === skala.toFixed(3)) return;
    svgEl.dataset.skala = skala.toFixed(3);
    svgEl.querySelectorAll("text").forEach(t => {
        const izv = Number(t.dataset.fs || t.getAttribute("font-size") || 12); t.dataset.fs = izv;
        t.setAttribute("font-size", Math.max(izv, MIN_TEKST / skala).toFixed(1));
    });
    razmestiKote(svgEl);
}
// Zum i pomeranje nacrta prstima: dva prsta – zum, jedan prst – pomeranje, dupli dodir – početni prikaz (miš: točkić i prevlačenje)
function zumCrteza(s) {
    if (s.dataset.zum || !s.getAttribute("viewBox")) return;
    s.dataset.zum = "1";
    const vb0 = (s.dataset.vb0 || s.getAttribute("viewBox")).split(" ").map(Number);
    let vb = s.getAttribute("viewBox").split(" ").map(Number), start = null, pomereno = false, poslednjiDodir = 0;
    const ptr = new Map(), nosac = s.parentElement;
    // 3D: zum se pamti na mestu crteža (relativno), da ostane isti i posle okretanja
    const postavi = () => { s.setAttribute("viewBox", vb.map(v => v.toFixed(2)).join(" ")); if (s.dataset.rotacija && nosac) nosac._zum = [(vb[0] - vb0[0]) / vb0[2], (vb[1] - vb0[1]) / vb0[3], vb[2] / vb0[2]]; };
    const mera = v => { const r = s.getBoundingClientRect(), k = Math.min(r.width / v[2], r.height / v[3]); return { r, k, ox: r.left + (r.width - v[2] * k) / 2, oy: r.top + (r.height - v[3] * k) / 2 }; };
    const uSvg = (x, y, v) => { const m = mera(v); return [v[0] + (x - m.ox) / m.k, v[1] + (y - m.oy) / m.k]; };
    const ogranici = w => Math.min(vb0[2] * 1.2, Math.max(vb0[2] / 8, w));
    const pocni = () => { start = { vb: [...vb], ptr: new Map(ptr) }; };
    s.addEventListener("pointerdown", e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); pocni(); if (ptr.size === 1) pomereno = false; });
    s.addEventListener("pointermove", e => {
        if (!ptr.has(e.pointerId) || !start) return;
        ptr.set(e.pointerId, [e.clientX, e.clientY]);
        const t = [...ptr.values()], p0 = [...start.ptr.values()];
        if (t.length === 1 && p0.length === 1) {
            if (s.dataset.rotacija) return;                          // 3D: jedan prst okreće (rotacija3D), ne pomera
            const dx = t[0][0] - p0[0][0], dy = t[0][1] - p0[0][1];
            if (!pomereno && Math.hypot(dx, dy) < 8) return;
            pomereno = true;
            const k = mera(start.vb).k;
            vb[0] = start.vb[0] - dx / k; vb[1] = start.vb[1] - dy / k; postavi();
        } else if (t.length >= 2 && p0.length >= 2) {
            pomereno = true;
            const d0 = Math.hypot(p0[0][0] - p0[1][0], p0[0][1] - p0[1][1]), d1 = Math.hypot(t[0][0] - t[1][0], t[0][1] - t[1][1]);
            if (d0 < 10 || d1 < 10) return;
            const s0 = [(p0[0][0] + p0[1][0]) / 2, (p0[0][1] + p0[1][1]) / 2], s1 = [(t[0][0] + t[1][0]) / 2, (t[0][1] + t[1][1]) / 2];
            const tacka = uSvg(s0[0], s0[1], start.vb);
            const w = ogranici(start.vb[2] * d0 / d1), h = w * start.vb[3] / start.vb[2];
            const nov = [0, 0, w, h], m = mera(nov);
            nov[0] = tacka[0] - (s1[0] - m.ox) / m.k; nov[1] = tacka[1] - (s1[1] - m.oy) / m.k;
            vb = nov; postavi();
        }
    });
    const kraj = e => {
        if (!ptr.has(e.pointerId)) return;
        ptr.delete(e.pointerId);
        if (ptr.size) { pocni(); return; }
        start = null;
        if (!pomereno && e.type === "pointerup") {
            const sad = Date.now();
            if (sad - poslednjiDodir < 320) { vb = [...vb0]; postavi(); if (nosac) nosac._zum = null; poslednjiDodir = 0; } else poslednjiDodir = sad;
        }
    };
    ["pointerup", "pointercancel", "pointerleave"].forEach(t => s.addEventListener(t, kraj));
    // posle pomeranja ne sme da se računa kao dodir korpusa
    s.addEventListener("click", e => { if (pomereno) { e.stopPropagation(); e.preventDefault(); pomereno = false; } }, true);
    s.addEventListener("wheel", e => {
        e.preventDefault();
        const tacka = uSvg(e.clientX, e.clientY, vb), f = e.deltaY > 0 ? 1.15 : 1 / 1.15;
        const w = ogranici(vb[2] * f), h = w * vb[3] / vb[2], nov = [0, 0, w, h], m = mera(nov);
        nov[0] = tacka[0] - (e.clientX - m.ox) / m.k; nov[1] = tacka[1] - (e.clientY - m.oy) / m.k;
        vb = nov; postavi();
    }, { passive: false });
}
// 3D: okretanje prstom (jedan prst: levo-desno okreće, gore-dole menja visinu pogleda; dva prsta: zum i pomeranje; dupli dodir: početak)
const KAMERA3D = { aktivna: false, ugao: 0.45, visina: 175 };
function rotacija3D(mesto, crtaj) {
    let start = null, zakazano = false;
    // novi crtež posle okretanja dobija isti zum i položaj (mesto._zum)
    const saZumom = s => { s.dataset.rotacija = "1"; const z = mesto._zum, v = (s.getAttribute("viewBox") || "").split(" ").map(Number);
        if (z && v.length === 4) { s.dataset.vb0 = v.join(" "); s.setAttribute("viewBox", [v[0] + z[0] * v[2], v[1] + z[1] * v[3], z[2] * v[2], z[2] * v[3]].map(x => x.toFixed(2)).join(" ")); } return s; };
    const osvezi = () => { if (zakazano) return; zakazano = true; requestAnimationFrame(() => { zakazano = false; mesto.replaceChildren(saZumom(crtaj(KAMERA3D.aktivna ? KAMERA3D : null))); }); };
    mesto.replaceChildren(saZumom(crtaj(KAMERA3D.aktivna ? KAMERA3D : null)));
    const prstiji = new Set();
    mesto.addEventListener("mousedown", e => { if (e.button === 1) e.preventDefault(); });   // srednji taster okreće (bez klizanja strane)
    mesto.addEventListener("pointerdown", e => { prstiji.add(e.pointerId); start = prstiji.size === 1 ? { x: e.clientX, y: e.clientY, ugao: KAMERA3D.ugao, visina: KAMERA3D.visina } : null; });
    mesto.addEventListener("pointermove", e => {
        if (!start || prstiji.size !== 1) return;
        const dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.hypot(dx, dy) < 6) return;
        KAMERA3D.aktivna = true;
        KAMERA3D.ugao = Math.max(-1.15, Math.min(1.15, start.ugao - dx * 0.006));
        KAMERA3D.visina = Math.max(60, Math.min(420, start.visina + dy * 1.2));
        osvezi();
    });
    const kraj = e => { prstiji.delete(e.pointerId); if (!prstiji.size) start = null; };
    ["pointerup", "pointercancel", "pointerleave"].forEach(t => mesto.addEventListener(t, kraj));
    mesto.addEventListener("dblclick", () => { mesto._zum = null; KAMERA3D.aktivna = false; KAMERA3D.ugao = 0.45; KAMERA3D.visina = 175; osvezi(); });
}
let citljivoZakazano = false;
new MutationObserver(() => { if (citljivoZakazano) return; citljivoZakazano = true;
    requestAnimationFrame(() => { citljivoZakazano = false; document.querySelectorAll(".crtez svg").forEach(s => { citljivCrtez(s); zumCrteza(s); }); }); })
    .observe(document.body, { childList: true, subtree: true });
window.addEventListener("resize", () => document.querySelectorAll(".crtez svg").forEach(s => { delete s.dataset.skala; citljivCrtez(s); }));

// ===== Jedan korpus: izbor bilo kog postojećeg korpusa (kuhinja i garderober), sva podešavanja, pregled i ubacivanje u SketchUp =====
const TRAKE_KORPUSA = ["PVC 0.5/22", "ABS 1/22", "ABS 2/22"];
const JEDAN_KLJUC = "mist_jedan_korpus", COKLA_UVUCENA_JEDAN = 2;   // lice cokle 20 mm iza prednje ivice korpusa (traženo 24.12.)
function pregledKorpusa(delovi, kote = false, dubinaPrikaz = null, bezNogica = false, odPoda = false) {   // odPoda: visina se meri od poda, sa nogicama i coklom. Kosa projekcija: spreda, malo sa desne strane i odozgo
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    if (!delovi.length) return svg;
    const Ym = Math.max(...delovi.map(d => d.box[3])), k = 0.5, P = (x, y, z) => [x + (Ym - y) * k * 0.8, -z - (Ym - y) * k * 0.55];
    const boja = d => /^(front|frontGornji|deko|dekoGornji)$|^dz:/.test(d.mat) ? "#d2a964" : d.mat === "hdf" || /ledj|lesonit/i.test(d.naziv) ? "#b9b2a6" : "#f1eee8";
    const sv = [...delovi].sort((a, b) => a.box[3] - b.box[3] || a.box[0] - b.box[0] || a.box[4] - b.box[4]);
    let mx = [1e9, 1e9, -1e9, -1e9];
    const poli = (pts, fill) => { const p = pts.map(([x, y, z]) => P(x, y, z)); p.forEach(([a, b]) => { mx = [Math.min(mx[0], a), Math.min(mx[1], b), Math.max(mx[2], a), Math.max(mx[3], b)]; });
        const e = document.createElementNS(NS, "polygon"); e.setAttribute("points", p.map(q => q.join(",")).join(" ")); e.setAttribute("fill", fill); e.setAttribute("stroke", "#5b4630"); e.setAttribute("stroke-width", "0.25"); e.setAttribute("stroke-linejoin", "round"); return e; };
    for (const d of sv) {
        const [x0, x1, y0, y1, z0, z1] = d.box, c = boja(d), [ld, lg, dd, dg] = d.kos || [z0, z1, z0, z1];
        svg.append(poli([[x0, y1, ld], [x1, y1, dd], [x1, y1, dg], [x0, y1, lg]], c),          // lice
            poli([[x0, y1, lg], [x1, y1, dg], [x1, y0, dg], [x0, y0, lg]], c),                   // gore
            poli([[x1, y1, dd], [x1, y0, dd], [x1, y0, dg], [x1, y1, dg]], c));                  // desno
        svg.lastChild.setAttribute("fill-opacity", "0.8"); [...svg.children].slice(-3).forEach(x => x.setAttribute("data-mat", d.mat));
    }
    if (kote) {                                                         // mere (mm) na crtežu: širina dole, visina levo, dubina desno, nogice (od poda do dna korpusa)
        const g = delovi.reduce((a, d) => [Math.min(a[0], d.box[0]), Math.max(a[1], d.box[1]), Math.min(a[2], d.box[2]), Math.max(a[3], d.box[3]), Math.min(a[4], d.box[4]), Math.max(a[5], d.box[5])], [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]); if (odPoda) g[4] = 0;
        const vel = Math.max(g[1] - g[0], g[5] - g[4], g[3] - g[2]), o = vel * 0.07, fs = Math.max(3.2, vel * 0.045), mmT = v => String(Math.round(v * 10));
        const kota = (a, b, tekst, dx, dy, anchor = "middle") => {
            const [x1, y1] = P(...a), [x2, y2] = P(...b), ln = document.createElementNS(NS, "line");
            [["x1", x1], ["y1", y1], ["x2", x2], ["y2", y2], ["stroke", "#d2322d"], ["stroke-width", String(fs * 0.12)], ["marker-start", "url(#kv)"], ["marker-end", "url(#kv)"]].forEach(([k, v]) => ln.setAttribute(k, v));
            const tx = document.createElementNS(NS, "text"), cx = (x1 + x2) / 2 + dx, cy = (y1 + y2) / 2 + dy;
            [["x", cx], ["y", cy], ["font-size", fs], ["font-family", "Segoe UI,Arial,sans-serif"], ["font-weight", "700"], ["fill", "#d2322d"], ["text-anchor", anchor], ["paint-order", "stroke"], ["stroke", "#fff"], ["stroke-width", String(fs * 0.25)]].forEach(([k, v]) => tx.setAttribute(k, v));
            tx.textContent = tekst; svg.append(ln, tx);
            const dt = fs * 0.62 * tekst.length; mx[0] = Math.min(mx[0], anchor === "end" ? cx - dt : cx - dt / 2); mx[2] = Math.max(mx[2], anchor === "start" ? cx + dt : cx + dt / 2);   // ceo natpis u okviru
            [[x1, y1], [x2, y2], [cx, cy]].forEach(([a1, b1]) => { mx = [Math.min(mx[0], a1 - fs * 2.2), Math.min(mx[1], b1 - fs), Math.max(mx[2], a1 + fs * 2.2), Math.max(mx[3], b1 + fs * 0.4)]; });
        };
        const defs = document.createElementNS(NS, "defs");
        defs.innerHTML = `<marker id="kv" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M5 0 V10" stroke="#d2322d" stroke-width="2"/></marker>`;
        svg.prepend(defs);
        kota([g[0], g[3], g[4] - o], [g[1], g[3], g[4] - o], "Š " + mmT(g[1] - g[0]), 0, fs * 1.1);
        kota([g[0] - o, g[3], g[4]], [g[0] - o, g[3], g[5]], "V " + mmT(g[5] - g[4]), -fs * 0.4, 0, "end");
        kota([g[1] + o, g[3], g[4]], [g[1] + o, g[2], g[4]], "D " + mmT(dubinaPrikaz ?? g[3] - g[2]), fs * 0.5, fs * 0.9, "start");
        const korpus = delovi.filter(d => d.mat === "korpus"), zk = korpus.length ? Math.min(...korpus.map(d => d.box[4])) : 0;
        if (!bezNogica && zk > 0.5 && zk < 40 && !delovi.some(d => /cokla/i.test(d.naziv))) [[g[0] + 4, g[3] - 4], [g[1] - 4, g[3] - 4], [g[1] - 4, g[2] + 6]].forEach(([x, y]) => {   // nogice (siva) do poda
            const [a1, b1] = P(x, y, 0), [, b2] = P(x, y, zk), n = document.createElementNS(NS, "rect");
            [["x", a1 - 1.2], ["y", b2], ["width", 2.4], ["height", b1 - b2], ["fill", "#555"]].forEach(([k2, v2]) => n.setAttribute(k2, v2)); svg.append(n);
        });
        if (zk > 0.5 && zk < 40) kota([g[0] - o * 2.6, g[3], 0], [g[0] - o * 2.6, g[3], zk], (bezNogica ? "od poda " : "nogice ") + mmT(zk), -fs * 0.4, 0, "end");   // levo, ispod kote visine: ne preklapa dubinu
    }
    const m = 4; svg.setAttribute("viewBox", `${mx[0] - m} ${mx[1] - m} ${mx[2] - mx[0] + 2 * m} ${mx[3] - mx[1] + 2 * m}`);
    svg.setAttribute("style", "width:100%;max-height:52vh;background:#fff;border-radius:8px"); svg.mistP = P; return svg;
}
async function ekranKorpus() {
    const pl = await import("./plan.js"), m3 = await import("./model3d.js"), tv = await import("./tvset.js");
    const standard = () => { pl.postaviMere({}); pl.STANDARD.gornjiVisina = pl.ERGONOMIJA.gornjiVisina; };   // mere kao u novom projektu, gornji 720 mm
    standard();
    const baza = await dezeni(), uProj = new Set();   // svi dezeni iz kataloga (univer, MDF… – bez radnih ploča i HDF); oni iz projekata prvi (izbor korisnika 21.12.)
    try { for (const pr of await projekti.sve()) { for (const d of pr.delovi || []) { const x = baza.dezeni.find(q => q.s && String(d.materijal || "").startsWith(q.s)); if (x) uProj.add(x.s + "|" + x.m); } for (const v of Object.values(pr.dezeni || {})) if (v && v.s) uProj.add(v.s + "|" + v.m); } } catch (e) { }
    const fronti = baza.dezeni.filter(d => d.s && !["R", "C", "H"].includes(d.m)).sort((a, b) => (uProj.has(b.s + "|" + b.m) ? 1 : 0) - (uProj.has(a.s + "|" + a.m) ? 1 : 0) || String(a.n || a.s).localeCompare(String(b.n || b.s)));
    const GORNJE = ["gornji", "aspirator", "gornjiUgao", "boks", "iznadFriz", "otvorenaG"];
    let s; try { s = JSON.parse(localStorage.getItem(JEDAN_KLJUC)) || {}; } catch (e) { s = {}; }
    s = { grupa: "kuhinja", vrsta: "donji", gVrsta: "sipka", vrata: "", police: "", fioke: "A", gFioke: G.fioke, led: false, rucice: true, rerna: true, mikro: false, gornjiG: true, sipka: true, kolicina: 1, front: "W908 SM|F", korpus: "W908 SM|F", kantKorpusa: "w908", trakaKorpusa: "PVC 0.5/22", kantOtvorene: "front", trakaOtvorene: "ABS 2/22", gPloca: "ne", gpDezen: "", gpKant: "isti", gpKantDezen: "", gpTraka: "ABS 2/22", gpStrane: "tri", nogice: 10, cokla: false, deko: "ne", dekoVisina: "nogice", dekoGore: false, sarke: "ravne", dubinaMeri: "korpus", ...s };
    if (!s.gornjiNacin) s.gornjiNacin = s.gornjiG === false ? "ne" : "odvojen";
    if (!s.fiokeR) { s.fiokeR = /^J/.test(s.fioke) ? "J" : s.fioke || "A"; s.fiokeBroj = Number(String(s.fioke).slice(1)) || 4; }
    // otvoren iz uvučenog projekta (📦 Dodaj korpus / Zameni vrstu): mere izabranog korpusa, dugme šalje korpus u model pored njega ili umesto njega
    let zaProjekat = null; try { zaProjekat = JSON.parse(sessionStorage.getItem("mistKorpusZa")); } catch (e) { }
    if (zaProjekat && zaProjekat.mere) { s.grupa = "kuhinja"; s.kolicina = 1; for (const k of ["sirina", "visina", "dubina"]) if (zaProjekat.mere[k] > 0) s[k] = zaProjekat.mere[k] / 10; s.visSaNog = !!zaProjekat.saNog; }
    // upisana visina je ukupna, od poda (24.12.); ranije sačuvana i visina iz modela su samo korpus, pa im se dodaju nogice
    if (!s.visSaNog) { if (Number(s.visina) > 0 && s.grupa === "kuhinja" && !GORNJE.includes(s.vrsta)) s.visina = Math.round((Number(s.visina) + (Number(s.nogice) || 10)) * 100) / 100; s.visSaNog = true; }
    // preporučeni dezeni: projekat za koji se korpus pravi, inače poslednji menjan projekat koji ima dezene
    let izProjekta = { naziv: "", dezeni: [] };
    try { const l = zaProjekat && zaProjekat.pid ? [await projekti.uzmi(zaProjekat.pid)] : await projekti.sve(); for (const pr of l) { const d = pr && pr.vrsta !== "kupac" ? dezeniProjekta(pr, baza.dezeni).filter(x => fronti.includes(x)) : []; if (d.length) { izProjekta = { naziv: pr.naziv || "", dezeni: d }; break; } } } catch (e) { console.error(e); }
    const stanje = s, sacuvaj = () => localStorage.setItem(JEDAN_KLJUC, JSON.stringify(s));
    // pločice korpusa: svaki korpus ima svoju sliku (pogled kao u pregledu, podrazumevane mere, izabrani dezen)
    const slicice = new Map();
    const slicica = (grupa, k) => {
        const kl = [grupa, k, s.front, s.korpus, s.kantKorpusa, s.nogice].join("|");
        if (!slicice.has(kl)) {
            const st = { ...s, grupa, sirina: "", visina: "", dubina: "", vrata: "", police: "", cokla: false, deko: "ne", dekoGore: false, gPloca: "ne", ...(grupa === "kuhinja" ? { vrsta: k } : grupa === "tv" ? { tVrsta: k } : { gVrsta: k }) };
            let svg; try { svg = pregledKorpusa(napravi(st).elementi.flatMap(e => e.delovi)); } catch (er) { svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); }
            svg.removeAttribute("style"); svg.classList.add("slicica-korpusa"); slicice.set(kl, svg);
        }
        return slicice.get(kl).cloneNode(true);
    };
    const plocice = (naslov, grupa, kljuc, lista, posle) => h("div", { class: "jedan-korpusi" }, h("span", { class: "sitno" }, naslov),
        h("div", { class: "korpus-plocice" }, ...lista.map(([k, t]) => h("button", { type: "button", class: "korpus-plocica" + (s[kljuc] === k ? " aktivan" : ""), title: t, "aria-pressed": String(s[kljuc] === k),
            onclick: () => { if (s[kljuc] === k) return; s[kljuc] = k; if (posle) posle(); crtajFormu(); } }, slicica(grupa, k), h("span", {}, t)))));
    const pregled = h("div", { class: "crtez-jedan" }), info = h("p", { class: "sitno" }), forma = h("div", {}), listaJedan = h("div", { class: "jedan-ploce" });
    const izaberiDezen = kl => { const [sf, mf] = String(kl).split("|"); return baza.dezeni.find(d => d.s === sf && d.m === mf); };
    // dubina: upisana mera je samo korpus, korpus + front (18 mm + 2 mm razmak šarki = 20) ili korpus + lesonit 3 mm + front
    const DUB_DODATAK = { korpus: 0, front: 2, lesonit: 2.3 };
    const podni = st => st.grupa === "kuhinja" && !GORNJE.includes(st.vrsta);
    const brojMaski = st => st.deko === "obe" ? 2 : st.deko === "levo" || st.deko === "desno" ? 1 : 0;
    const naPodu = st => st.grupa === "garderober" || podni(st);                       // ima nogice / coklu
    const imaLajsnu = st => st.grupa === "garderober" || [...GORNJE, "visokar", "frizVisokar", "stub", "otvorenaV"].includes(st.vrsta);   // gornja deko lajsna: gornji i visoki (donji imaju radnu ploču)
    // ploča iznad korpusa (traženo 24.12.): 18 mm ili 36 mm (dve spojene po 18), preko celog korpusa; upisana ukupna visina je zajedno sa njom. Umesto gornje deko lajsne.
    const plocaGore = st => st.grupa === "tv" && !["boks", "polica"].includes(st.tVrsta || "boks") ? 0 : { 18: 1.8, 36: 3.6 }[st.gPloca] || 0;
    const saLajsnom = st => imaLajsnu(st) && !!st.dekoGore && !plocaGore(st);
    function dodajPlocuGore(r, s) {
        const deb = plocaGore(s), dz = izaberiDezen(s.gpDezen || s.front) || izaberiDezen("W908 SM|F"); if (!deb || !dz || !r.elementi.length) return r;
        const sviD = r.elementi.flatMap(e => e.delovi), b = granice(sviD), r2 = v => Math.round(v * 100) / 100, box = [b[0], b[1], b[2], b[3], b[5], b[5] + deb].map(r2), mat = "dz:" + dz.s, z = dezenZaSketchup(dz);
        const dT = s.gpKant === "bez" ? null : s.gpKant === "w908" ? izaberiDezen("W908 SM|F") : s.gpKant === "drugi" ? izaberiDezen(s.gpKantDezen || s.front) : dz, sve = dT ? dezenZaSketchup(dT).kantovi : {}, vr = deb > 2 ? "ABS 2/42" : s.gpTraka || "ABS 2/22", ime = Object.keys(sve).find(k => k.endsWith(" " + vr));
        r.model.materijali[mat] = r.model.materijali[mat] || { ...z.materijal, tip: "ploca", vrstaDezena: dz.v || "" }; if (ime) r.model.kantovi[ime] = r.model.kantovi[ime] || sve[ime];
        // ploča ide preko bočnih deko maski, a maske staju u visini korpusa (izbor korisnika 24.12.)
        const strane = s.gpStrane === "sve" ? ["+y", "-y", "-x", "+x"] : ["+y", "-x", "+x"];
        const d = { naziv: "gornja ploča", mat, box, kant: ime ? m3.kantStrane(box, "gornja ploča", strane, ime) : {} };
        r.elementi = r.elementi.map((e, i) => i ? e : { ...e, delovi: [...e.delovi, d] }); return r;
    }
    const granice = L => L.reduce((a, d) => [Math.min(a[0], d.box[0]), Math.max(a[1], d.box[1]), Math.min(a[2], d.box[2]), Math.max(a[3], d.box[3]), Math.min(a[4], d.box[4]), Math.max(a[5], d.box[5])], [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]);
    // nogice menjaju visinu korpusa (radna ostaje 850): privremeno za ovaj korpus, posle se vraća standard (100 mm)
    const saNogicama = (st, fn) => { const nog = Number(st.nogice) || 10; try { pl.STANDARD.nogice = nog; standard(); return fn(); } finally { pl.STANDARD.nogice = 10; standard(); } };
    function napravi(s = stanje) {
        const w908 = izaberiDezen("W908 SM|F"), fr = izaberiDezen(s.front) || w908, kor = izaberiDezen(s.korpus) || w908;
        const kk = s.kantKorpusa === "front" ? fr : s.kantKorpusa === "korpus" ? kor : w908;
        // upisana dubina = cela dubina u SketchUp-u (lesonit + korpus + front kad je preko korpusa): prvo se napravi sa upisanom merom, izmeri ukupno, pa se korpus smanji za višak
        if (s.grupa !== "tv" && Number(s.dubina) > 0 && s._dubKor == null) { const E = Number(s.dubina), t = granice(napravi({ ...s, _dubKor: E }).elementi.flatMap(e => e.delovi)); return napravi({ ...s, _dubKor: Math.round((2 * E - (t[3] - t[2])) * 10) / 10 }); }
        if (s.grupa === "tv") {                                            // TV set: delovi po modelu korisnika, upisane mere su konačne
            const e = tv.tvElement(s.tVrsta, { sirina: s.sirina, visina: plocaGore(s) ? (Number(s.visina) || tv.TV_MERE[s.tVrsta || "boks"].visina) - plocaGore(s) : s.visina, dubina: s.dubina, odPoda: s.odPoda, korpusa: s.tvKorpusa, police: s.police, offset: s.tvOffset, uticnica: s.tvUticnica !== false, preklop: s.tvPreklop !== false }), elementi = [{ naziv: e.naziv, kljuc: "A:tv", zid: "A", x: 0, sirina: e.sirina, delovi: e.delovi }];
            const mat = { korpus: kor, front: fr, deko: fr, kantKorpusa: kk }, { materijali, kantovi } = m3.materijaliIKantovi(elementi, mat, obracunIzPodesavanja().kant || {});
            const r = { model: { format: "mist-kuhinja-model", verzija: 2, jedinica: "cm", zidovi: [], elementi, materijali, kantovi }, elementi, ostali: [], naziv: e.naziv, nogice: 0, tvInfo: e.info }; dodajPlocuGore(r, s);
            if (s.kantIzmene) primeniKantIzmene({ elementi: r.elementi, kantovi: r.model.kantovi }, s.kantIzmene);
            return r;
        }
        const dub = Number(s._dubKor) > 0 ? Number(s._dubKor) : "";
        let r;
        if (s.grupa === "garderober") {
            // upisane mere su konačne mere prostora: bočne deko maske i gornja lajsna ulaze u njih (korpus je uži / niži za njih)
            const nMaski = brojMaski(s);
            const W = Math.round(((Number(s.sirina) || 60) - nMaski * 1.8) * 100) / 100, Hp = (Number(s.visina) || 260) + G.visinaOduzmi + (saLajsnom(s) ? 0 : G.D) - plocaGore(s), Dub = dub || G.dubina;   // upisana visina = ukupna visina elementa (vrh korpusa ili gornje lajsne), bez zazora do plafona
            const o = { oblik: "prav", duzina: W + 2 * (G.zazorZid + G.D), levo: "zid", desno: "zid", dubina: Dub, gornji: !!s.gornjiG, rucice: s.rucice !== false,
                broj: { A: 1 }, korpusi: { A: [{ vrsta: s.gVrsta, sirina: W, fioke: Number(s.gFioke) || G.fioke, sipka: s.sipka !== false }] } };
            // nogice (podnožje) i visina gornjeg korpusa: privremeno za ovaj korpus, posle se vraća standard
            const stari = { cokla: G.cokla, gornji: G.gornji };
            let model;
            try {
                G.cokla = Number(s.nogice) || stari.cokla; G.gornji = Number(s.gVisGornji) > 0 ? Number(s.gVisGornji) : stari.gornji;
                const plan = planGarderobera(o, Hp), mat = { ...materijalGarderobera({ dezeni: { front: fr ? { s: fr.s, m: fr.m } : null } }, baza), korpus: kor, kantKorpusa: kk };
                model = modelGarderobera(plan, mat, obracunIzPodesavanja().kant || {});
            } finally { Object.assign(G, stari); }
            // dva korpusa (donji + gornji), jedna vrata: vrata donjeg se produže do vrha vrata gornjeg, vrata gornjeg se uklanjaju
            if (s.gornjiNacin === "jednaVrata") {
                const vrata = model.elementi.flatMap(e => e.delovi.filter(d => d.naziv === "vrata")), ukloni = new Set();
                for (const g of vrata) {
                    const ispod = vrata.filter(d => d !== g && !ukloni.has(d) && Math.abs(d.box[0] - g.box[0]) < 0.5 && Math.abs(d.box[1] - g.box[1]) < 0.5 && d.box[5] <= g.box[4] + 0.01).sort((a, b) => b.box[5] - a.box[5])[0];
                    if (ispod && !ukloni.has(g)) { ispod.box = [...ispod.box.slice(0, 5), g.box[5]]; ispod.naziv = "vrata (preko oba korpusa)"; ukloni.add(g); }
                }
                model.elementi = model.elementi.map(e => ({ ...e, delovi: e.delovi.filter(d => !ukloni.has(d)) }));
            }
            const jeKorpus = e => e.kljuc && e.kljuc.startsWith("A:g:");
            r = { model, elementi: model.elementi.filter(jeKorpus), ostali: model.elementi.filter(e => !jeKorpus(e)).flatMap(e => e.delovi), nogice: Number(s.nogice) || 10, naziv: (VRSTE_KORPUSA.find(v => v[0] === s.gVrsta) || [, "Korpus"])[1] + " " + W };
        } else r = saNogicama(s, () => {
            const sirK = Number(s.sirina) > 0 ? Math.round((Number(s.sirina) - brojMaski(s) * 1.8) * 100) / 100 : "", visK = Number(s.visina) > 0 ? Math.round((Number(s.visina) - (podni(s) ? pl.STANDARD.nogice : 0) - (saLajsnom(s) ? pl.DEKO_LAJSNA_DEB : 0) - plocaGore(s)) * 100) / 100 : "";   // upisane mere su konačne: nogice (cokla), deko maske i gornja lajsna ulaze u njih
            const e = pl.jedanKorpus(s.vrsta, { sirina: sirK, visina: visK, dubina: dub, vrata: s.vrata, police: s.police, fioke: s.fioke, led: s.led, rerna: s.rerna, mikro: s.mikro });
            if (s.sarke === "koleno") e.uvucenFront = 1.8;                    // front u korpusu: fioke kraće za debljinu fronta (klizač)
            const plan = { zidovi: [{ kljuc: "A", naziv: "Jedan korpus", duzina: e.sirina + 2, pocetak: 0, donjiRed: e.tip === "GORNJI" ? [] : [e], gornjiRed: e.tip === "GORNJI" ? [e] : [] }], opcije: { samoVisoki: podni(s) && e.tip !== "DONJI" } };
            const mat = { ...materijal({ dezeni: { front: fr ? { s: fr.s, m: fr.m } : null } }, baza), korpus: kor, kantKorpusa: kk };
            const model = m3.modelKuhinje(plan, mat, obracunIzPodesavanja().kant || {});
            return { model, elementi: model.elementi.filter(x => x.kljuc), ostali: model.elementi.filter(x => !x.kljuc).flatMap(x => x.delovi), naziv: e.naziv, e, nogice: pl.STANDARD.nogice };
        });
        // šarke puno koleno: front upušten između stranica (u ravni sa korpusom, fuga 2 mm); fioke i police idu nazad za debljinu fronta
        if (s.sarke === "koleno") r.elementi = r.elementi.map(el => {
            const jeFront = d => /^(front|frontGornji)$|^dz:/.test(d.mat) && /front|vrata/i.test(d.naziv) && !/maska|deko|cokla/i.test(d.naziv);
            const kor = el.delovi.filter(d => d.mat === "korpus" && !d.fioka), fr = el.delovi.filter(jeFront);
            if (!kor.length || !fr.length) return el;
            const k = granice(kor), f = granice(fr), F = 1.8, FUGA = 0.2;
            const ix = [k[0] + F + FUGA, k[1] - F - FUGA], iz = [k[4] + F + FUGA, k[5] - F - FUGA];
            const mapa = (v, a0, a1, b0, b1) => b0 + (v - a0) * (b1 - b0) / ((a1 - a0) || 1), r2 = v => Math.round(v * 100) / 100;
            return { ...el, delovi: el.delovi.map(d => {
                const b = d.box;
                if (jeFront(d)) return { ...d, box: [mapa(b[0], f[0], f[1], ...ix), mapa(b[1], f[0], f[1], ...ix), k[3] - (b[3] - b[2]), k[3], mapa(b[4], f[4], f[5], ...iz), mapa(b[5], f[4], f[5], ...iz)].map(r2) };
                if (d.fioka || /polica/i.test(d.naziv)) return { ...d, box: [b[0], b[1], b[2] - (d.fioka ? F : 0), b[3] - F, b[4], b[5]].map(r2) };
                return d;
            }) };
        });
        // cokla (ispred nogica) i bočne deko obloge – dodaju se korpusu
        const svi = r.elementi.flatMap(e => e.delovi), bx = granice(svi), dodatni = [];
        if (!svi.length) return r;
        const kantDeko = (r.ostali.find(d => /cokla|deko/i.test(d.naziv) && d.kant && d.kant.d1) || svi.find(d => /^(front|frontGornji)$/.test(d.mat) && d.kant && d.kant.d1) || {}).kant;
        const k4 = kantDeko ? { d1: kantDeko.d1, d2: kantDeko.d1, s1: kantDeko.d1, s2: kantDeko.d1 } : {};
        {   // traka na korpusu: izabrani dezen i vrsta (kutije fioka, frontovi, maske i cokla zadržavaju svoju)
            const otv = /^otvorena/.test(s.vrsta) && s.grupa === "kuhinja", vr = (otv ? s.trakaOtvorene : s.trakaKorpusa) || (otv ? "ABS 2/22" : "PVC 0.5/22"), dT = otv ? (s.kantOtvorene === "w908" ? izaberiDezen("W908 SM|F") : izaberiDezen(s.front)) : { front: izaberiDezen(s.front), korpus: izaberiDezen(s.korpus) }[s.kantKorpusa] || izaberiDezen("W908 SM|F");
            if (dT && (otv ? vr !== "ABS 2/22" || s.kantOtvorene === "w908" : vr !== "PVC 0.5/22")) { const sve = dezenZaSketchup(dT).kantovi, ime = Object.keys(sve).find(k => k.endsWith(" " + vr));
                if (ime) { let ima = false; for (const d of svi) if (!d.fioka && (otv ? d.mat !== "hdf" : d.mat === "korpus")) for (const k of Object.keys(d.kant || {})) if (d.kant[k]) { d.kant[k] = ime; ima = true; } if (ima) r.model.kantovi[ime] = sve[ime]; } } }
        const strB = svi.filter(d => /^(stranica|bočna)$/i.test(d.naziv)), licePred = strB.length ? Math.max(...strB.map(d => d.box[3])) : bx[2], yCok = Math.round((licePred - COKLA_UVUCENA_JEDAN) * 100) / 100;   // prednja ivica korpusa (bez vrata); front mašine nema korpus, pa se meri od poleđine fronta
        if (naPodu(s) && s.cokla) for (const d of r.ostali.filter(d => /^cokla/i.test(d.naziv)).slice(0, 1)) dodatni.push({ ...d, box: [bx[0], bx[1], Math.round((yCok - 1.8) * 100) / 100, yCok, 0.5, bx[4]] });   // cokla iza prednje ivice korpusa, od 5 mm iznad poda do dna korpusa (visina prati nogice)
        const z0 = naPodu(s) && s.dekoVisina !== "korpus" ? 0 : bx[4], matDeko = r.model.materijali && r.model.materijali.deko ? "deko" : "front";
        if (s.deko === "levo" || s.deko === "obe") dodatni.push({ naziv: "bočna deko maska levo", mat: matDeko, box: [bx[0] - 1.8, bx[0], bx[2], bx[3], z0, bx[5]].map(v => Math.round(v * 100) / 100), kant: k4 });
        if (s.deko === "desno" || s.deko === "obe") dodatni.push({ naziv: "bočna deko maska desno", mat: matDeko, box: [bx[1], bx[1] + 1.8, bx[2], bx[3], z0, bx[5]].map(v => Math.round(v * 100) / 100), kant: k4 });
        if (saLajsnom(s)) {                                 // gornja deko lajsna kao u kuhinji: položena 18 × 100 mm na vrhu, u ravni fronta, preko bočnih obloga
            const x0 = s.deko === "levo" || s.deko === "obe" ? bx[0] - 1.8 : bx[0], x1 = s.deko === "desno" || s.deko === "obe" ? bx[1] + 1.8 : bx[1];
            const kl = (r.ostali.find(d => /^deko lajsna/i.test(d.naziv)) || {}).kant || (k4.d1 ? { d1: k4.d1, d2: k4.d1 } : {});
            dodatni.push({ naziv: "deko lajsna", mat: r.model.materijali && r.model.materijali.dekoGornji ? "dekoGornji" : matDeko, box: [x0, x1, bx[3] - pl.DEKO_LAJSNA_SIR, bx[3], bx[5], bx[5] + pl.DEKO_LAJSNA_DEB].map(v => Math.round(v * 100) / 100), kant: kl });
        }
        if (dodatni.length) r.elementi = r.elementi.map((e, i) => i === 0 ? { ...e, delovi: [...e.delovi, ...dodatni] } : e);
        dodajPlocuGore(r, s);
        if (s.kantIzmene) { primeniKantIzmene({ elementi: r.elementi, kantovi: r.model.kantovi }, s.kantIzmene); }   // kant promenjen po ploči (✎ Trake ispod pregleda)
        return r;
    }
    function osvezi() {
        sacuvaj();
        const niska = naPodu(s) && Number(s.visina) > 0 && Number(s.visina) - (Number(s.nogice) || 10) - plocaGore(s) < 15;
        if (niska) { pregled.replaceChildren(h("p", { class: "opis upozorenje" }, `⚠ Ukupna visina ${Math.round(s.visina * 10)} mm je premala: nogice su ${Math.round((Number(s.nogice) || 10) * 10)} mm, a korpus mora imati bar 150 mm.`)); info.replaceChildren(); listaJedan.replaceChildren(); return null; }
        let r; try { r = napravi(); } catch (er) { console.error(er); pregled.replaceChildren(h("p", {}, "Greška: " + er.message)); return null; }
        const svi = r.elementi.flatMap(e => e.delovi);
        const korD = svi.filter(d => d.mat === "korpus" && !d.fioka), dPrikaz = null;
        pregled.replaceChildren(pregledKorpusa(svi, true, dPrikaz, s.grupa === "tv", naPodu(s)));
        const crtez = pregled.querySelector("svg"), poMat = new Map(); crtez.querySelectorAll("[data-mat]").forEach(x => { const m = x.getAttribute("data-mat"); poMat.set(m, [...(poMat.get(m) || []), x]); });
        Promise.all([...poMat].map(async ([m, l]) => { const sf = ((r.model.materijali || {})[m] || {}).sifra, dz = sf && (baza.dezeni.find(d => d.s === sf && tipPloce(d) !== "R") || null), b = dz && await bojaDezena(dz).catch(() => null); if (b) l.forEach(x => x.setAttribute("fill", b)); })).then(() => { if (crtez.isConnected) oznaciLinije(crtez); }).catch(er => console.error(er));   // svaka ploča u boji svog dezena
        listaJedan.replaceChildren(...[listaPlocaModela({ elementi: r.elementi, materijali: r.model.materijali, kantovi: r.model.kantovi }, { svi: baza.dezeni, izmene: s.kantIzmene || {}, naSkici: x => plocaModelaNaCrtezu(pregled, x, { materijali: r.model.materijali }),
            izmeni: async (kl, v) => { s.kantIzmene = s.kantIzmene || {}; if (v) s.kantIzmene[kl] = v; else delete s.kantIzmene[kl]; sacuvaj(); if (!v) osvezi(); } })].filter(Boolean));
        const bx = granice(svi), mm = v => Math.round(v * 10), e0 = s.grupa === "kuhinja" ? r.e : null, gore = plocaGore(s) ? "ploča iznad" : "lajsna";
        const red1 = `${r.naziv} · ${svi.length} ploča · gabarit ${mm(bx[1] - bx[0])} × ${mm(naPodu(s) ? Math.max(bx[5], e0 ? r.nogice + e0.visina : 0) : bx[5] - bx[4])} × ${mm(dPrikaz ?? bx[3] - bx[2])} mm (š × v × d)` + (bx[4] > 0.5 && !naPodu(s) ? ` · od poda ${mm(bx[4])} mm` : "");
        const e = r.e, dod = DUB_DODATAK[s.dubinaMeri] || 0;
        const red2 = e && podni(s) ? `Visina ukupno ${mm(Math.max(bx[5], r.nogice + e.visina))} mm = nogice ${mm(r.nogice)} + ${s.vrsta === "masina" ? "front" : "korpus"} ${mm(e.visina)}` + (bx[5] - r.nogice - e.visina > 0.1 ? ` + ${gore} ${mm(bx[5] - r.nogice - e.visina)}` : "") + (["donji", "fiokar", "sudopera", "rerna", "zica", "masina", "donjiUgao", "otvorenaD"].includes(s.vrsta) && !plocaGore(s) ? ` · sa radnom pločom ${mm(pl.STANDARD.radnaDebljina)} = ${mm(r.nogice + e.visina + pl.STANDARD.radnaDebljina)} mm` : "") : "";
        const korS = korD.filter(d => /^(stranica|bočna)$/i.test(d.naziv)), kgD = korS.length ? granice(korS) : korD.length ? granice(korD) : bx, lesD = kgD[2] - bx[2], frD = bx[3] - kgD[3];   // korpus = bočne stranice; front = ostatak (2 mm šarke + 18)
        const red3 = `Dubina ukupno ${mm(bx[3] - bx[2])} mm = ` + [lesD > 0.05 ? `lesonit ${mm(lesD)}` : "", `korpus ${mm(kgD[3] - kgD[2])}`, frD > 0.05 ? `front ${mm(frD)}` : ""].filter(Boolean).join(" + ");
        const korG = svi.filter(d => d.mat === "korpus"), kg = korG.length ? granice(korG) : bx;
        const redG = s.grupa === "garderober" ? `Konačne mere: širina ${mm(bx[1] - bx[0])} = korpus ${mm(kg[1] - kg[0])}` + (bx[1] - bx[0] - (kg[1] - kg[0]) > 0.1 ? ` + deko maske ${mm(bx[1] - bx[0] - (kg[1] - kg[0]))}` : "")
            + ` · visina ${mm(bx[5])} = nogice ${mm(kg[4])} + korpus ${mm(kg[5] - kg[4])}` + (bx[5] - kg[5] > 0.1 ? ` + ${gore} ${mm(bx[5] - kg[5])}` : "") : "";
        const redK = s.grupa === "kuhinja" && (bx[1] - bx[0] - (kg[1] - kg[0]) > 0.1 || bx[5] - kg[5] > 0.1 && !podni(s)) ? `Konačne mere: širina ${mm(bx[1] - bx[0])} = korpus ${mm(kg[1] - kg[0])}` + (bx[1] - bx[0] - (kg[1] - kg[0]) > 0.1 ? ` + deko maske ${mm(bx[1] - bx[0] - (kg[1] - kg[0]))}` : "") + (bx[5] - kg[5] > 0.1 && !podni(s) ? ` · visina ${mm(bx[5] - kg[4])} = korpus ${mm(kg[5] - kg[4])} + ${gore} ${mm(bx[5] - kg[5])}` : "") : "";
        info.replaceChildren(...[red1, redG, redK, red2, s.grupa === "tv" ? null : red3, ...(r.tvInfo || [])].filter(Boolean).flatMap((t, i) => i ? [h("br"), t] : [t]));
        return r;
    }
    const polje = (naslov, kljuc, skala = 1, attrs = {}) => { const sl = iluMesto({ dubina: "dubina3d" }[kljuc] || kljuc, s[kljuc], { klasa: "ilu-mala" }); return h("label", { class: "polje-jedan" }, h("span", { class: "sitno naslov-ilu" }, sl, naslov),
        h("input", { type: "number", inputmode: "decimal", value: s[kljuc] === "" || s[kljuc] == null ? "" : Math.round(s[kljuc] * skala * 10) / 10, ...attrs, oninput: e => { s[kljuc] = e.target.value === "" ? "" : Number(e.target.value) / skala; if (sl) sl.osvezi(s[kljuc]); osvezi(); } })); };
    const mmPolje = (naslov, kljuc, pod) => polje(naslov + " (mm)", kljuc, 10, { placeholder: String(Math.round(pod * 10)) });
    const izbor = (naslov, kljuc, opcije, posle) => h("div", { class: "deko-red jedan-izbor", style: `--n:${opcije.length}` }, h("span", { class: "sitno" }, naslov),
        ...opcije.map(([v, t]) => h("button", { class: "cip" + (String(s[kljuc]) === String(v) ? " aktivan" : ""), onclick: () => { s[kljuc] = v; if (posle) posle(); crtajFormu(); } }, ilu({ rerna: "stubRerna", rucice: "gRucice", deko: "dekoStrana", kantOtvorene: "kantKorpusa" }[kljuc] || kljuc, v), t)));
    // dezen sa pretragom (šifra ili naziv): ukucano suzi listu, izbor iz liste menja dezen
    const dezenBiraj = (naslov, kljuc, iluKljuc) => {
        const sel = h("select", { onchange: e => { if (!e.target.value) return; s[kljuc] = e.target.value; osvezi(); } });
        const puni = q => {
            const reci = q.trim().toLowerCase().split(/\s+/).filter(Boolean), tekst = d => `${d.s} ${d.n || ""}`.toLowerCase();
            const l = fronti.filter(d => reci.every(w => tekst(d).includes(w))), ima = l.some(d => d.s + "|" + d.m === s[kljuc]);
            sel.replaceChildren(...(ima ? [] : [h("option", { value: "" }, l.length ? `— izaberite (${l.length} nađeno) —` : "— nema dezena za tu pretragu —")]),
                ...l.slice(0, 600).map(d => h("option", { value: d.s + "|" + d.m, selected: d.s + "|" + d.m === s[kljuc] }, (uProj.has(d.s + "|" + d.m) ? "⭐ " : "") + (d.n && d.n !== d.s ? `${nazivDezena(d)} (${d.s})` : d.s))));
        };
        puni("");
        const preporuka = izProjekta.dezeni.length ? h("div", { class: "preporuceni" }, h("span", { class: "sitno" }, `⭐ Iz projekta${izProjekta.naziv ? ` „${izProjekta.naziv}“` : ""}`),
            h("div", { class: "cipovi" }, ...izProjekta.dezeni.slice(0, 10).map(d => h("button", { type: "button", class: "cip cip-dezen" + (s[kljuc] === d.s + "|" + d.m ? " aktivan" : ""), title: nazivDezena(d), onclick: () => { s[kljuc] = d.s + "|" + d.m; crtajFormu(); } }, h("img", { src: malaSlika(d.img || d.slika || "ikone/logo.png"), alt: "" }), "⭐ " + d.s)))) : null;
        return h("div", { class: "polje-jedan" }, h("span", { class: "sitno naslov-ilu" }, ilu(iluKljuc, null, { klasa: "ilu-mala" }), naslov), preporuka,
            h("input", { type: "search", "aria-label": naslov, placeholder: "🔎 traži dezen (šifra ili naziv)", oninput: e => puni(e.target.value) }), sel);
    };
    const poljaPloceGore = () => [
        izbor("Ploča iznad korpusa", "gPloca", [["ne", "bez"], ["18", "18 mm"], ["36", "36 mm (2 × 18)"]], () => { if (s.gPloca !== "ne" && !s.gpDezen) s.gpDezen = s.front; }),
        ...(plocaGore(s) ? [dezenBiraj("Dezen ploče iznad", "gpDezen", "dezen"),
            izbor("Traka na ploči iznad", "gpKant", [["isti", `u dezenu ploče (${String(s.gpDezen).split("|")[0]})`], ["w908", "W908 (belo)"], ["drugi", "drugi dezen"], ["bez", "bez trake"]], () => { if (s.gpKant === "drugi" && !s.gpKantDezen) s.gpKantDezen = s.front; }),
            s.gpKant === "drugi" ? dezenBiraj("Dezen trake na ploči iznad", "gpKantDezen", "dezen") : null,
            s.gpKant === "bez" ? null : s.gPloca === "36" ? h("p", { class: "sitno" }, "Traka je ABS 2/42, jer su dve iverice spojene u 36 mm.") : izbor("Vrsta trake na ploči iznad", "gpTraka", TRAKE_KORPUSA.map(t => [t, t.replace(".", ",").replace("/22", " mm")])),
            s.gpKant === "bez" ? null : izbor("Koje ivice", "gpStrane", [["tri", "napred i sa strane"], ["sve", "sve četiri"]])] : [])];
    function crtajFormu() {
        if (s.grupa === "tv") return crtajTv();
        const kuh = s.grupa === "kuhinja", v = s.vrsta;
        const pod = kuh ? saNogicama(s, () => pl.mereJednog(v)) : { sirina: 60, visina: 260, dubina: G.dubina };
        pod.dubina += s.sarke === "koleno" ? 0.3 : 2.3;                        // predlog = cela dubina (lesonit 3 + korpus + front 20)

        if (kuh) { pod.sirina += brojMaski(s) * 1.8; if (saLajsnom(s)) pod.visina += pl.DEKO_LAJSNA_DEB; pod.visina += plocaGore(s); if (podni(s)) pod.visina += Number(s.nogice) || 10; }   // prazna polja = konačne mere sa maskama i lajsnom
        const otv = kuh && /^otvorena/.test(v);                     // otvorena polica: bez vrata i šarki, ceo korpus u dezenu fronta
        const imaVrata = kuh && ["donji", "sudopera", "gornji", "aspirator", "iznadFriz", "visokar", "frizVisokar"].includes(v);
        const imaPolice = kuh && ["donji", "donjiUgao", "gornji", "aspirator", "gornjiUgao", "iznadFriz", "visokar", "frizVisokar", "otvorenaG", "otvorenaD", "otvorenaV"].includes(v);
        const novaVrsta = () => { s.sirina = ""; s.visina = ""; s.dubina = ""; s.vrata = ""; s.police = ""; s.kantIzmene = {}; };   // nova vrsta korpusa: kant opet kao u nacrtu
        forma.replaceChildren(...bez(
            izbor("Nameštaj", "grupa", [["kuhinja", "Kuhinja"], ["garderober", "Garderober"], ["tv", "TV set"]], () => { novaVrsta(); naTv(); }),
            kuh ? plocice("Korpus", "kuhinja", "vrsta", pl.VRSTE_JEDNOG, novaVrsta) : plocice("Korpus", "garderober", "gVrsta", VRSTE_KORPUSA),
            h("div", { class: "red-jedan" }, mmPolje("Širina", "sirina", pod.sirina), mmPolje(kuh ? (podni(s) ? "Ukupna visina, računajući i nogice" : "Visina gornjeg korpusa") : "Ukupna visina, računajući i nogice", "visina", pod.visina), mmPolje("Dubina ukupno (lesonit + korpus + front)", "dubina", pod.dubina)),
            otv ? null : izbor("Šarke (frontovi)", "sarke", [["ravne", "ravne – front preko korpusa"], ["koleno", "puno koleno – front u korpusu"]]),
            naPodu(s) ? h("div", { class: "red-jedan" }, h("label", { class: "polje-jedan" }, h("span", { class: "sitno naslov-ilu" }, ilu("nogice", s.nogice, { klasa: "ilu-mala" }), "Nogice – upiši visinu (mm)"),
                h("input", { type: "number", inputmode: "decimal", min: 20, max: 300, value: Math.round((Number(s.nogice) || 10) * 10), onchange: e => { const n = Number(e.target.value); if (n >= 20 && n <= 300) s.nogice = n / 10;   /* ukupna visina ostaje, korpus se smanji ili poveća */ crtajFormu(); } }))) : null,
            naPodu(s) ? izbor("Cokla", "cokla", [[false, "bez cokle"], [true, "sa coklom"]]) : null,
            izbor("Deko obloga sa strane", "deko", [["ne", "bez"], ["levo", "levo"], ["desno", "desno"], ["obe", "obe strane"]]),
            s.deko !== "ne" && naPodu(s) ? izbor("Visina deko obloge", "dekoVisina", [["nogice", "korpus + nogice (do poda)"], ["korpus", "samo visina korpusa"]]) : null,
            plocaGore(s) ? null : imaLajsnu(s) ? izbor("Gornja deko lajsna", "dekoGore", [[false, "bez"], [true, "sa lajsnom (kao u kuhinji)"]]) : null,
            imaVrata ? izbor("Vrata", "vrata", [["", "auto"], [1, "1 krilo"], [2, "2 krila"]]) : null,
            imaPolice ? izbor("Police", "police", [["", "auto"], [0, "0"], [1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]]) : null,
            kuh && (v === "fiokar" || v === "stub") ? izbor("Fioke", "fiokeR", [["A", "A: 150+150+150+duboka"], ["B", "B: 150+150+duboka"], ["C", "C: 150+150+2 duboke"], ["J", "sve jednake"]], () => { s.fioke = s.fiokeR === "J" ? "J" + (s.fiokeBroj || 4) : s.fiokeR; }) : null,
            kuh && (v === "fiokar" || v === "stub") && s.fiokeR === "J" ? izbor("Broj fioka", "fiokeBroj", [[2, "2"], [3, "3"], [4, "4"], [5, "5"], [6, "6"]], () => { s.fioke = "J" + s.fiokeBroj; }) : null,
            kuh && v === "stub" ? izbor("Niše", "rerna", [[true, "rerna"], [false, "bez rerne"]]) : null,
            kuh && v === "stub" ? izbor("Mikrotalasna", "mikro", [[false, "ne"], [true, "da"]]) : null,
            kuh && ["gornji", "gornjiUgao"].includes(v) ? izbor("LED ispod", "led", [[false, "ne"], [true, "da"]]) : null,
            !kuh && /fioke/.test(s.gVrsta) ? izbor("Broj fioka (sve jednake)", "gFioke", [[2, "2"], [3, "3"], [4, "4"], [5, "5"], [6, "6"]]) : null,
            !kuh ? izbor("Gornji korpus", "gornjiNacin", [["ne", "bez gornjeg"], ["odvojen", "odvojen – posebna vrata"], ["jednaVrata", "odvojen – jedna vrata preko oba"]], () => { s.gornjiG = s.gornjiNacin !== "ne"; }) : null,
            !kuh && s.gornjiG ? h("div", { class: "red-jedan" }, mmPolje("Visina gornjeg korpusa", "gVisGornji", G.gornji)) : null,
            !kuh ? izbor("Otvaranje vrata", "rucice", [[true, "ručice"], [false, "push (bez ručica)"]]) : null,
            dezenBiraj(otv ? "Dezen (ceo korpus otvorene police)" : "Dezen fronta", "front", "dezen"),
            otv ? null : dezenBiraj("Dezen korpusa (i police)", "korpus", "korpusDezen"),
            otv ? izbor("Traka na korpusu", "kantOtvorene", [["front", `u dezenu police (${s.front.split("|")[0]})`], ["w908", "W908 (belo)"]]) : izbor("Traka na korpusu", "kantKorpusa", [["w908", "W908 (belo)"], ["korpus", `u dezenu korpusa (${s.korpus.split("|")[0]})`], ["front", `u dezenu fronta (${s.front.split("|")[0]})`]]),
            izbor("Vrsta trake", otv ? "trakaOtvorene" : "trakaKorpusa", TRAKE_KORPUSA.map(t => [t, t.replace(".", ",").replace("/22", " mm")])),
            ...(s.grupa === "tv" && !["boks", "polica"].includes(s.tVrsta || "boks") ? [] : poljaPloceGore()),
            h("div", { class: "red-jedan" }, polje("Količina (komada)", "kolicina", 1, { min: 1, step: 1 }))));
        osvezi();
    }
    // TV set: dezeni kao u modelu korisnika (hrast K003 PW, belo 8685 BS) kad se prvi put izabere; kant belih ploča u dezenu korpusa
    const naTv = () => { if (s.grupa !== "tv") return; s.tVrsta = s.tVrsta || "boks"; s.kantKorpusa = "korpus"; s.odPoda = "";
        const ok = d => !["R", "H", "C"].includes(d.m), nadji = (tacno, re) => baza.dezeni.find(d => d.s === tacno && ok(d)) || baza.dezeni.find(d => re.test(String(d.s)) && ok(d)); const h1 = nadji("K003 PW", /^K003\b/), b1 = nadji("8685 BS", /^8685\b/);
        if (h1) s.front = h1.s + "|" + h1.m; if (b1) s.korpus = b1.s + "|" + b1.m; };
    function crtajTv() {
        const v = s.tVrsta || "boks", pod = tv.TV_MERE[v], nova = () => { s.sirina = ""; s.visina = ""; s.dubina = ""; s.odPoda = ""; s.police = ""; s.kantIzmene = {}; };
        const odPoda = h("label", { class: "polje-jedan" }, h("span", { class: "sitno" }, "Od poda do dna (mm)"), h("input", { type: "number", inputmode: "decimal", placeholder: String(Math.round(pod.odPoda * 10)), value: s.odPoda === "" || s.odPoda == null ? "" : Math.round(s.odPoda * 10), oninput: e => { s.odPoda = e.target.value === "" ? "" : Number(e.target.value) / 10; osvezi(); } }));
        forma.replaceChildren(...bez(
            izbor("Nameštaj", "grupa", [["kuhinja", "Kuhinja"], ["garderober", "Garderober"], ["tv", "TV set"]], () => { nova(); naTv(); }),
            plocice("Deo TV seta", "tv", "tVrsta", tv.TV_VRSTE, nova),
            h("div", { class: "red-jedan" }, mmPolje("Širina", "sirina", pod.sirina), mmPolje("Visina", "visina", pod.visina), ["boks", "polica"].includes(v) ? mmPolje("Dubina", "dubina", pod.dubina) : null, odPoda),
            v === "boks" ? izbor("Broj korpusa (svaki sa 2 klapne)", "tvKorpusa", [["", "auto"], [1, "1"], [2, "2"], [3, "3"], [4, "4"]]) : null,
            v === "polica" ? izbor("Police", "police", [["", "auto (4)"], [2, "2"], [3, "3"], [4, "4"], [5, "5"], [6, "6"]]) : null,
            v === "maska" ? h("div", { class: "red-jedan" }, mmPolje("Zidna maska manja sa svake strane", "tvOffset", 5)) : null,
            v === "lamele" ? izbor("Utičnica među lamelama", "tvUticnica", [[true, "da (180 × 180)"], [false, "ne"]]) : null,
            v === "lamele" ? izbor("Maska TV-a prelazi preko lamela", "tvPreklop", [[true, "da (lamele prekinute)"], [false, "ne"]]) : null,
            dezenBiraj("Dezen hrast (ram, polica, lamele)", "front", "dezen"),
            dezenBiraj("Dezen belo (korpusi, klapne, police, maske)", "korpus", "korpusDezen"),
            izbor("Kant belih ploča", "kantKorpusa", [["korpus", "u dezenu belih ploča"], ["w908", "W908 (belo)"]]),
            ...(s.grupa === "tv" && !["boks", "polica"].includes(s.tVrsta || "boks") ? [] : poljaPloceGore()),
            h("div", { class: "red-jedan" }, polje("Količina (komada)", "kolicina", 1, { min: 1, step: 1 }))));
        osvezi();
    }
    const posalji = () => {
        const r = osvezi(); if (!r || !r.elementi.length) { poruka("Korpus nije napravljen."); return; }
        const elementi = r.elementi.map(e => ({ ...e, x: 0, zid: "A" }));
        const pk = { format: "mist-jedan-korpus", verzija: 1, aplikacija: VERZIJA, naziv: r.naziv, kolicina: Math.max(1, Math.round(Number(s.kolicina) || 1)),
            model: { ...r.model, elementi, zidovi: [{ kljuc: "A", pocetak: [0, 0], pravac: [1, 0], normala: [0, 1] }] } };
        if (zaProjekat) {   // uvučen projekat: korpus ide levo / desno od izabranog ili na njegovo mesto, pa nazad u projekat
            projekti.uzmi(zaProjekat.pid).then(pr => { if (!pr) { poruka("Projekat nije nađen."); return; }
                if (posaljiKorpusUSketchup(pr, { radnja: zaProjekat.radnja, grupa: zaProjekat.grupa, model: pk.model, naziv: pk.naziv })) { sessionStorage.removeItem("mistKorpusZa"); location.hash = zaProjekat.povratak || `#/p/${pr.id}/raspored`; } });
            return;
        }
        if (window.sketchup && window.sketchup.ubaci_korpus) { window.sketchup.ubaci_korpus(JSON.stringify(pk)); poruka("Korpus je poslat u SketchUp – pomerite miš i kliknite gde da ga spusti."); }
        else { const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify(pk)], { type: "application/json" })), download: (r.naziv || "korpus").replace(/[^\w\-]+/g, "_") + ".mist-korpus.json" }); a.click(); poruka("Nema veze sa SketchUp-om – sačuvan je fajl korpusa."); }
    };
    ekran.replaceChildren(h("div", { class: "ekran-telo" }, h("div", { class: "karta jedan-korpus" },
        h("h2", {}, "📦 Jedan korpus"),
        zaProjekat ? h("p", { class: "opis upozorenje" }, `📦 Za projekat: ${{ dodaj_levo: "novi korpus levo od", dodaj_desno: "novi korpus desno od", zameni: "nova vrsta umesto" }[zaProjekat.radnja] || ""} „${zaProjekat.ime || "korpus"}“. Mere su preuzete iz modela – izaberite vrstu, pa „Ubaci u projekat“. `,
            h("button", { class: "kroj-dugme", onclick: () => { const nazad = zaProjekat.povratak; sessionStorage.removeItem("mistKorpusZa"); location.hash = nazad || "#/"; } }, "✕ Odustani"))
            : h("p", { class: "opis" }, "Izaberite korpus (slika), podesite mere i opcije, pa „Ubaci u SketchUp“: korpus prati miš, klik ga spušta."),
        h("div", { class: "jedan-raspored" }, h("div", { class: "jedan-forma" }, forma), h("div", { class: "jedan-pregled" }, pregled, info, listaJedan)))),
        h("div", { class: "donji-red" }, h("a", { class: "dugme", href: zaProjekat ? zaProjekat.povratak || "#/" : "#/", onclick: () => sessionStorage.removeItem("mistKorpusZa") }, zaProjekat ? "‹ Projekat" : "‹ Projekti"),
            h("button", { class: "glavno", onclick: posalji }, zaProjekat ? "⬇ Ubaci u projekat (SketchUp)" : window.sketchup && window.sketchup.ubaci_korpus ? "⬇ Ubaci u SketchUp" : "⬇ Sačuvaj korpus (fajl)")));
    crtajFormu();
}

// ---------- Birač dezena (zajednički): vrsta ploče → vrsta dezena → debljina, pretraga; uz svaki dezen slika, šifra, debljina, cena i broj traka ----------
const TIPOVI_PLOCE = [["U", "Univer"], ["M", "MDF"], ["R", "Radne ploče"], ["C", "Kompakt"], ["H", "HDF leđa"]];
const tipPloce = d => d.t || (d.m === "R" ? "R" : d.m === "C" ? "C" : d.m === "H" ? "H" : /\bMDF\b/i.test(d.n) ? "M" : "U");
const VRSTA_PLOCE = { U: "Univer", M: "MDF", R: "Radna ploča", C: "Kompakt", H: "HDF" };   // oznaka na kartici dezena (pretraga ide kroz sve vrste)
const debljinaTekst = d => d && d.d ? `${String(d.d).replace(".", ",")} mm` : "";
const kratakNaziv = d => nazivDezena(d).replace(/^(Univer|Radna ploča|Radna ploca|Compact( radna ploča| radna ploca)?|MDF|HDF|Lakirana iverica( ps)?|Iverica)\s*\d*(,\d)?\s*mm\s*/i, "");
// isti dezen kao radna ploča i kao iverica (univer / MDF): po šifri bez oznake strukture (H1180 ST37 ↔ H1180 ST37, K545 PW ↔ K545)
const osnovaSifre = s => String(s || "").trim().split(/\s+/)[0].toUpperCase();
let PAROVI = null;
function parDezena(d, svi) {
    if (!PAROVI || PAROVI.svi !== svi) { PAROVI = { svi, radna: new Map(), iverica: new Map() };
        for (const x of svi) { const g = ["R", "C"].includes(tipPloce(x)) ? PAROVI.radna : ["U", "M"].includes(tipPloce(x)) ? PAROVI.iverica : null; if (!g) continue; const k = osnovaSifre(x.s); if (!g.has(k)) g.set(k, []); g.get(k).push(x); } }
    const k = osnovaSifre(d.s), radna = ["R", "C"].includes(tipPloce(d));
    return ((radna ? PAROVI.iverica : PAROVI.radna).get(k) || []).filter(x => x !== d);
}
function karticaDezenaKratka(d, izabran, naKlik, oznaka, svi = null) {
    const par = svi ? parDezena(d, svi) : [], radna = ["R", "C"].includes(tipPloce(d));
    return h("button", { class: "dezen" + (izabran ? " izabran" : ""), onclick: () => naKlik(d) },
        oznaka ? h("span", { class: "oznaka" }, oznaka) : null,
        h("img", { src: d.img || d.slika || "ikone/logo.png", alt: d.n, loading: "lazy" }),
        h("div", { class: "tekst" }, h("b", {}, d.s), kratakNaziv(d),
            h("span", { class: "sitno", style: "display:block" }, [VRSTA_PLOCE[tipPloce(d)], debljinaTekst(d)].filter(Boolean).join(" · ")),
            par.length ? h("span", { class: "sitno", style: "display:block;color:var(--zeleno)", title: par.map(x => `${x.s} – ${nazivDezena(x)}`).join("\n") }, radna ? `🔗 ima i iverica (${par.map(x => VRSTA_PLOCE[tipPloce(x)] + " " + debljinaTekst(x)).join(", ")})` : `🔗 ima i radna ploča (${par.map(x => debljinaTekst(x)).join(", ")})`)
                : svi && !radna && ["U", "M"].includes(tipPloce(d)) ? h("span", { class: "sitno nema-radne", style: "display:block" }, "✖ nema radnu ploču") : null,
            cenaDezena(d)));
}
// biracDezena({ svi, tipovi: ["U","M"], izabran: d, naIzbor: d => …, predlog: [d…] }) → element sa karticama, pretragom i filterima
// dezeni koji su već u projektu (izabrani, iz palete i sa ploča): u listi stoje na vrhu, sa zvezdicom (traženo 24.12.)
function dezeniProjekta(p, svi) {
    const l = new Map(), dod = d => { if (d && d.s) l.set(d.s + "|" + d.m, d); }, dz = (p && p.dezeni) || {}, nadji = v => svi.find(d => d.s === v.s && d.m === v.m);
    for (const v of [...Object.values(dz), ...(dz.paleta || [])]) if (v && v.s) dod(nadji(v));
    for (const n of new Set(((p && p.delovi) || []).map(d => d.materijal).filter(Boolean))) dod(dezenPoImenu(n, svi));
    return [...l.values()];
}
function biracDezena({ svi, tipovi = TIPOVI_PLOCE.map(([k]) => k), izabran = null, naIzbor, predlog = [], naslovPredloga = "Predlog", uProjektu = [] }) {
    const st = { tip: predlog.length ? "predlog" : (izabran && tipovi.includes(tipPloce(izabran)) ? tipPloce(izabran) : tipovi[0]), vrsta: "", deb: "", q: "" };
    const koren = h("div", { class: "birac-dezena" }), red1 = h("div", { class: "cipovi" }), red2 = h("div", { class: "cipovi" }), mreza = h("div");
    const ulaz = h("input", { type: "search", placeholder: "🔎 šifra ili naziv (npr. K545, hrast, antracit)", oninput: e => { st.q = e.target.value.trim().toLowerCase(); crtaj(); } });
    const cip = (tekst, aktivan, klik) => h("button", { class: "cip" + (aktivan ? " aktivan" : ""), onclick: klik }, tekst);
    // prikaz (pamti se u ovom uređaju): broj kolona, veličina slike, samo dezeni koji imaju i radnu ploču
    const PR = (() => { try { return JSON.parse(localStorage.getItem("mistPrikazDezena")) || {}; } catch (e) { return {}; } })();
    const sacuvajPrikaz = () => { try { localStorage.setItem("mistPrikazDezena", JSON.stringify(PR)); } catch (e) { } };
    const imaRadnu = d => ["R", "C"].includes(tipPloce(d)) || parDezena(d, svi).some(x => ["R", "C"].includes(tipPloce(x)));
    const red0 = h("div", { class: "cipovi prikaz-dezena" });
    function crtaj() {
        const uTipu = svi.filter(d => tipovi.includes(tipPloce(d)));
        red1.replaceChildren(...bez(predlog.length ? cip("⭐ " + naslovPredloga, st.tip === "predlog", () => { st.tip = "predlog"; crtaj(); }) : null,
            ...TIPOVI_PLOCE.filter(([k]) => tipovi.includes(k)).map(([k, t]) => cip(`${t} (${uTipu.filter(d => tipPloce(d) === k).length})`, st.tip === k, () => { st.tip = k; st.vrsta = ""; st.deb = ""; crtaj(); }))));
        let l = st.q ? uTipu.filter(d => `${d.s} ${d.n}`.toLowerCase().includes(st.q)) : st.tip === "predlog" ? predlog : uTipu.filter(d => tipPloce(d) === st.tip);
        const izb = (naslov, vr, opc, klik) => h("label", { class: "sitno prikaz-izbor" }, naslov, h("select", { onchange: e => klik(e.target.value) }, ...opc.map(([v, t]) => h("option", { value: v, selected: String(v) === String(vr) }, t))));
        let filt = [];
        if (!st.q && st.tip !== "predlog") {
            const vrste = Object.keys(VRSTE).filter(v => l.some(d => vrstaDezena(d) === v));
            const debljine = [...new Set(l.map(d => d.d).filter(Boolean))].sort((a, b) => a - b);
            filt = [vrste.length > 1 ? izb("vrsta", st.vrsta, [["", "sve"], ...vrste.map(v => [v, VRSTE[v]])], v => { st.vrsta = v; crtaj(); }) : null,
                debljine.length > 1 ? izb("debljina", st.deb, [["", "sve"], ...debljine.map(b => [b, `${String(b).replace(".", ",")} mm`])], v => { st.deb = v === "" ? "" : Number(v); crtaj(); }) : null];
            if (st.vrsta) l = l.filter(d => vrstaDezena(d) === st.vrsta);
            if (st.deb) l = l.filter(d => d.d === st.deb);
            l = [...l].sort((a, b) => a.s.localeCompare(b.s, "sr", { numeric: true }));
        }
        red2.replaceChildren();
        const kol = PR.kolone || "auto", vel = PR.slika || "velika", ivericaUListi = tipovi.some(t => ["U", "M"].includes(t));
        red0.replaceChildren(...bez(...filt), izb("▦ kolone", kol, [["auto", "auto"], ...[2, 3, 4, 5, 6].map(v => [v, String(v)])], v => { PR.kolone = v === "auto" ? "auto" : Number(v); sacuvajPrikaz(); crtaj(); }),
            izb("🖼 slika", vel, [["mala", "mala"], ["srednja", "srednja"], ["velika", "velika"]], v => { PR.slika = v; sacuvajPrikaz(); crtaj(); }),
            ivericaUListi ? cip("🔗 samo sa radnom pločom", !!PR.saRadnom, () => { PR.saRadnom = !PR.saRadnom; sacuvajPrikaz(); crtaj(); }) : null);
        if (ivericaUListi && PR.saRadnom) l = l.filter(imaRadnu);
        const zv = new Set(uProjektu.filter(d => tipovi.includes(tipPloce(d)) && (!st.q || `${d.s} ${d.n}`.toLowerCase().includes(st.q)))); l = [...zv, ...l.filter(d => !zv.has(d))];   // ⭐ iz projekta prvi, u svakoj vrsti
        mreza.replaceChildren(l.length ? h("div", { class: "dezeni-skrol slika-" + vel, style: kol === "auto" ? "" : `grid-template-columns:repeat(${kol}, minmax(0, 1fr))` }, ...l.slice(0, 1000).map(d => karticaDezenaKratka(d, izabran && izabran.s === d.s && izabran.n === d.n, naIzbor, zv.has(d) ? "⭐ u projektu" : null, svi)))
            : h("p", { class: "opis" }, PR.saRadnom ? "Nema dezena sa radnom pločom za ovaj izbor (isključite „🔗 samo sa radnom pločom“)." : "Nema dezena za ovaj izbor."));
    }
    crtaj();
    koren.append(h("label", { class: "polje" }, ulaz), red1, red0, mreza);
    return koren;
}
// dezen + sve njegove trake u obliku koji SketchUp dodatak razume (isti zapis kao .skm)
function dezenZaSketchup(d) {
    const slika = u => u ? new URL(u, location.href).href + (/^podaci\/dezeni-slike\//.test(u) ? "?god=1" : "") : null;   // ?god=1: slike okrenute (god levo-desno) – SketchUp skida novu sliku
    return {
        materijal: { sifra: d.s, naziv: nazivDezena(d), debljina: (d.d || 18) / 10, cena: d.c, jedinica: d.j, slika: slika(d.slika || d.img), grain: ["D", "K", "T"].includes(d.v) ? 1 : 0, tabla: d.tabla, gustina: d.gust, opis: d.opis, url: d.u },
        kantovi: Object.fromEntries(trakeDezena(d, obracunIzPodesavanja().kant).map(t => [t.ime, { vrsta: t.vrsta, debljina: t.debljina, sirina: t.sirina, rolna: t.rolna, cena: t.cena, sifra: t.sifra, slika: slika(d.slika || d.img) }]))
    };
}
// 🎨 #/dezeni – prozor dugmeta „Ubaci dezen“ u SketchUp-u (i pregled baze u aplikaciji)
async function ekranDezeni() {
    const svi = (await dezeni()).dezeni, uSketchupu = !!(window.sketchup && window.sketchup.ubaci_dezen);
    const detalj = h("div");
    function prikaziDetalj(d) {
        const trakeD = trakeDezena(d, obracunIzPodesavanja().kant), cekT = trakeD.map(() => h("input", { type: "checkbox", checked: true }));
        // cene pre ubacivanja u SketchUp (traženo 21.12.): dezen Din/m² (ili Din/m) i svaka traka Din/m – menja se samo ono što ide u SketchUp
        const cenaPolje = v => h("input", { type: "number", inputmode: "decimal", min: "0", step: "1", value: v ?? "", style: "width:7em;text-align:right" });
        const cenaD = cenaPolje(d.c), cenaT = trakeD.map(t => cenaPolje(t.cena));
        detalj.replaceChildren(h("div", { class: "karta" },
            h("div", { style: "display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap" },
                h("img", { src: d.slika || d.img, alt: d.n, style: "width:160px;height:120px;object-fit:cover;border-radius:10px" }),
                h("div", { style: "flex:1;min-width:200px" }, h("b", {}, `${d.s} – ${nazivDezena(d)}`),
                    h("p", { class: "sitno" }, [TIPOVI_PLOCE.find(([k]) => k === tipPloce(d))?.[1], debljinaTekst(d), d.tabla ? `tabla ${d.tabla[0]} × ${d.tabla[1]} mm` : "", cenaDezenaTekst(d)].filter(Boolean).join(" · ")),
                    h("p", { class: "sitno" }, d.opis || ""),
                    h("label", { style: "display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px" }, h("span", {}, "Cena dezena:"), cenaD, h("span", { class: "sitno" }, `Din/${d.j === "m" ? "m" : "m²"}`)))),
            h("h3", {}, trakeD.length ? `Trake uz ovaj dezen (${trakeD.length}) – čekirajte koje ulaze u SketchUp` : "Ovaj dezen nema trake (HDF leđa)"),
            h("table", { class: "stavke" }, h("tbody", {}, ...trakeD.map((t, i) => h("tr", {}, h("td", {}, h("label", { class: "cek-red" }, cekT[i], " " + t.ime)), h("td", { style: "white-space:nowrap" }, cenaT[i], " Din/m"))))),
            h("p", { class: "sitno" }, "Cene možete promeniti pre ubacivanja – u SketchUp ide upisana cena."),
            uSketchupu ? h("button", { class: "glavno", onclick: () => { const pk = dezenZaSketchup(d), br = (el, st) => { const v = Number(el.value); return el.value !== "" && v >= 0 ? v : st; };
                pk.materijal.cena = br(cenaD, pk.materijal.cena); trakeD.forEach((t, i) => { if (pk.kantovi[t.ime]) pk.kantovi[t.ime].cena = br(cenaT[i], pk.kantovi[t.ime].cena); });
                trakeD.forEach((t, i) => { if (!cekT[i].checked) delete pk.kantovi[t.ime]; }); window.sketchup.ubaci_dezen(JSON.stringify(pk)); poruka(`🎨 ${d.s} i ${Object.keys(pk.kantovi).length} trake poslato u SketchUp`); } }, "🎨 Ubaci u SketchUp (dezen + čekirane trake)")
                : h("p", { class: "sitno" }, "Dugme „Ubaci u SketchUp“ radi u prozoru dodatka (ikonica „Ubaci dezen“ na traci MiSt Nameštaj).")));
        detalj.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    ekran.replaceChildren(h("div", { class: "karta" }, h("h1", {}, "🎨 Dezeni i trake"),
        h("p", { class: "opis" }, `${svi.length} dezena. Izaberite vrstu ploče, vrstu dezena i debljinu ili ukucajte šifru. Dezen ulazi u SketchUp sa tačno tri trake: „šifra PVC 0.5/22“, „šifra ABS 2/22“ i „šifra ABS 2/42“ – OpenCutList ih ima na listi materijala.`),
        detalj, biracDezena({ svi, naIzbor: prikaziDetalj })), h("div", { class: "donji-red" }, h("a", { class: "dugme", href: "#/" }, "‹ Projekti")));
}
// ---------- Ruter ----------
// svi ekrani su plavi (izbor korisnika 24.12.); ploča je na nacrtu plava dok joj se ne izabere dezen, posle je u dezenu; isto za sve vrste projekata
function postaviTemu() {
    document.body.classList.add("tamno");
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = "#0B1C45";
}
async function prikazi() {
    const [, put, id, korak] = (location.hash || "#/").split("/");
    window.scrollTo(0, 0);
    postaviTemu();
    const dn = document.getElementById("nazad"); if (dn) dn.hidden = !put;                // na početnoj nema „Nazad“
    document.querySelectorAll(".list").forEach(l => l.remove());
    try {
        if (put === "korpus") await ekranKorpus();
        else if (put === "dezeni") await ekranDezeni();
        else if (put === "p" && id) await ekranProjekat(id, korak || "podaci");
        else if (put === "k" && id) await ekranKupac(id);
        else await ekranProjekti();
    } catch (e) { console.error(e); ekran.replaceChildren(h("div", { class: "karta" }, "Greška: " + e.message)); }
    postaviTemu();                                                       // korak je možda preusmeren (npr. prvo slike)
}
window.addEventListener("hashchange", prikazi);
// ===== SketchUp: projekti u modelu, izbor korpusa i ponovno crtanje posle izmene =====
const izborIzSketchupa = { primeni: null, projekat: null, ceka: null };
const projektiUModelu = new Set();
window.mistModelProjekti = ids => { projektiUModelu.clear(); (ids || []).forEach(x => projektiUModelu.add(String(x))); };
// Anker tačka: dodatak traži klik u SketchUp-u (levi donji ugao kuhinje); slika pokazuje gde, a prozor se zatvara kad se klikne ili odustane
function cekajAnker(p) {
    if (!(window.sketchup && window.sketchup.anker)) return;                  // stariji dodatak: kuhinja se crta bez klika
    const oblik = p.vrsta === "garderober" ? (p.garderober || {}).oblik : (p.planOpcije || {}).oblik, ugao = oblik === "L" || oblik === "U";
    const l = otvoriList("📍 Kliknite anker tačku u SketchUp-u", ilu("anker", oblik, {}) ? h("div", { class: "anker-slika" }, ilu("anker", oblik)) : null,
        h("p", {}, "Kliknite ", h("b", {}, "levi donji ugao"), ugao ? " na podu, gde se sastaju levi i čeoni zid." : " na podu, uz zid, gde kuhinja počinje sa leve strane."),
        h("p", { class: "opis" }, "Visina nogica je uračunata. Strelice ← → okreću kuhinju za 90°, Esc odustaje. Kasnije izmene iz aplikacije se crtaju od iste tačke."));
    l.classList.add("anker-list"); cekajAnker.pid = String(p.id);
}
window.mistAnker = (pid, stanje) => {
    if (cekajAnker.pid !== String(pid)) return;
    cekajAnker.pid = null; document.querySelectorAll(".anker-list").forEach(l => { const b = l.querySelector(".list-vrh button"); if (b) b.click(); else l.remove(); });
    poruka(stanje === "postavljeno" ? "✓ Anker tačka je postavljena." : "Klik je prekinut – SketchUp model nije promenjen.");
};
const premestiAnker = p => { cekajAnker(p); window.sketchup.anker(String(p.id)); };
window.mistIzaberiKorpus = (kljuc, pid) => {
    const naRasporedu = location.hash === `#/p/${pid}/raspored`;
    if (naRasporedu && izborIzSketchupa.primeni && izborIzSketchupa.projekat === pid) izborIzSketchupa.primeni(kljuc);
    else if (pid) { izborIzSketchupa.ceka = { pid, kljuc }; location.hash = `#/p/${pid}/raspored`; }
};
let tajmerSU = null;
// ✅ pre ubacivanja u SketchUp: spisak dezena i traka sa kvačicama – u model ulazi samo čekirano (izbor se pamti u projektu)
const ULOGE_MAT = { korpus: "korpus", front: "frontovi", gornji: "gornji frontovi", deko: "deko maske", dekoGornji: "deko gornji", radna: "radna ploča", hdf: "leđa (HDF)", obloga: "obloga zida" };
// svaki dezen u modelu dobija sve tri trake (PVC 0,5/22, ABS 2/22, ABS 2/42) – i one koje model ne koristi, da budu u SketchUp-u
function dopuniTrake(m) {
    m.kantovi = m.kantovi || {};
    const cene = obracunIzPodesavanja().kant || {};
    for (const d of Object.values(m.materijali || {})) {
        if (!d || !d.sifra || (d.debljina && d.debljina <= 0.5) || /\bHDF\b/i.test(d.naziv || "")) continue;   // HDF 3 mm (leđa): bez traka
        for (const t of trakeDezena({ s: d.sifra }, cene)) if (!m.kantovi[t.ime]) m.kantovi[t.ime] = { vrsta: t.vrsta, debljina: t.debljina, sirina: t.sirina, rolna: t.rolna, cena: t.cena, sifra: t.sifra, dezen: d.sifra, slika: d.slika };
            else if (!m.kantovi[t.ime].dezen) m.kantovi[t.ime].dezen = d.sifra;
    }
}
function filtrirajZaSketchup(p, pk) {
    const isk = p.sketchupIskljuceno || {}, m = pk && pk.model;
    if (!m) return pk;
    dopuniTrake(m);
    if (m.materijali) for (const [k, d] of Object.entries(m.materijali)) if (d && (isk.mat || []).includes(d.sifra || k)) delete m.materijali[k];
    if (m.kantovi) for (const [ime, t] of Object.entries(m.kantovi)) if ((isk.trake || []).includes(ime) || (t && t.dezen && (isk.mat || []).includes(t.dezen))) delete m.kantovi[ime];   // traka nečekiranog dezena ne ide
    return pk;
}
function odobriZaSketchup(p, pk) {
    return new Promise(ok => {
        const m = pk.model || {}, isk = p.sketchupIskljuceno || { mat: [], trake: [] }, cek = {};
        dopuniTrake(m);
        const mats = [], trake = Object.keys(m.kantovi || {});   // jedan red po dezenu (isti dezen za frontove i deko maske = jedan red)
        for (const [k, d] of Object.entries(m.materijali || {})) { if (!d) continue; const s = d.sifra || k, x = mats.find(([, y]) => (y.sifra || "") === s); if (x) x[2].push(ULOGE_MAT[k] || k); else mats.push([k, d, [ULOGE_MAT[k] || k]]); }
        const red = (kljuc, slika, naslov, opis, ukljucen, klasa = "") => { const c = h("input", { type: "checkbox", checked: ukljucen }); cek[kljuc] = c;
            const sl = !slika ? h("span", { class: "traka-uzorak" }) : klasa.includes("odobri-traka") ? h("span", { class: "traka-sl" }, h("img", { src: slika, alt: "" })) : h("img", { src: slika, alt: "" });   // traka: tanka, god položen (slika sa Pinolesa se okreće)
            return h("label", { class: "cek-red odobri-red" + klasa }, c, sl, h("span", {}, h("b", {}, naslov), h("span", { class: "sitno", style: "display:block" }, opis))); };
        // trake idu ispod svog dezena i nude se samo dok je dezen čekiran; trake bez dezena (npr. W908) posebno
        const opisT = ime => `${m.kantovi[ime].vrsta || ""} ${m.kantovi[ime].debljina || ""}/${m.kantovi[ime].sirina || ""}`.trim();
        const sifre = new Set(mats.map(([k, d]) => d.sifra || k)), trakeOd = s => trake.filter(t => m.kantovi[t].dezen === s), ostale = trake.filter(t => !sifre.has(m.kantovi[t].dezen));
        const grupe = mats.map(([k, d, uloge]) => {
            const s = d.sifra || k, redD = red("m:" + s, d.slika, `${d.sifra || ""} ${d.naziv || ""}`.trim(), uloge.join(", "), !(isk.mat || []).includes(s));
            const pod = h("div", { class: "odobri-trake" }, ...trakeOd(s).map(t => red("t:" + t, m.kantovi[t].slika, "└ traka " + t, opisT(t), !(isk.trake || []).includes(t), " odobri-traka")));
            const osvezi = () => { pod.hidden = !cek["m:" + s].checked; };
            cek["m:" + s].addEventListener("change", osvezi); osvezi();
            return h("div", {}, redD, pod);
        });
        let gotovo = false;
        const l = otvoriList("✅ Šta ulazi u SketchUp",
            h("p", { class: "opis" }, "Čekirajte dezene koje želite u modelu – ispod svakog su njegove trake. Kad odčekirate dezen, ne ubacuju se ni njegove trake. Izbor se pamti za ovaj projekat."),
            h("h2", {}, `Dezeni i trake (${mats.length})`), ...grupe,
            ostale.length ? [h("h2", {}, `Ostale trake (${ostale.length})`), ...ostale.map(t => red("t:" + t, null, t, opisT(t), !(isk.trake || []).includes(t)))] : null,
            h("div", { class: "red" },
                h("button", { onclick: () => Object.values(cek).forEach(c => { c.checked = true; c.dispatchEvent(new Event("change")); }) }, "☑ Sve"),
                h("button", { class: "glavno rasiri", onclick: async () => {
                    p.sketchupIskljuceno = { mat: mats.map(([k, d]) => d.sifra || k).filter(s => !cek["m:" + s].checked), trake: trake.filter(t => !cek["t:" + t].checked) };
                    await projekti.sacuvaj(p); gotovo = true; l.remove(); ok(filtrirajZaSketchup(p, pk)); } }, "⬇ Ubaci čekirano u SketchUp")));
        const zatvori = setInterval(() => { if (!document.body.contains(l)) { clearInterval(zatvori); if (!gotovo) ok(null); } }, 400);
    });
}
function osveziUSketchupu(p, kljuc) {
    if (!window.sketchup || !window.sketchup.uvezi || !projektiUModelu.has(String(p.id))) return;
    const otisak = JSON.stringify([p.rucniRaspored, p.planOpcije, p.dezeni, p.mere && p.mere.visina, p.kantIzmene]);
    if (otisak === osveziUSketchupu.zadnji[p.id]) return;
    const prvi = osveziUSketchupu.zadnji[p.id] === undefined;
    osveziUSketchupu.zadnji[p.id] = otisak;
    if (prvi) return;                                                        // prvo otvaranje: model je već nacrtan
    clearTimeout(tajmerSU);
    tajmerSU = setTimeout(async () => {
        try { const pk = await paketProjekta(p, { saSlikama: false }); if (!pk.model) return; pk.zameni = true; pk.izaberi = kljuc(); window.sketchup.uvezi(JSON.stringify(filtrirajZaSketchup(p, pk))); }
        catch (e) { poruka("SketchUp: " + e.message); }
    }, 700);
}
osveziUSketchupu.zadnji = {};
setTimeout(() => { try { if (window.sketchup && window.sketchup.spreman) window.sketchup.spreman(""); } catch (e) { } }, 800);
// SketchUp: aplikacija u prozoru SketchUp-a i dodatak dele GitHub vezu – ko je ima, daje je drugom (upisuje se samo jednom)
function javiSketchupu(novi = false) {                                   // novi: token je upravo upisan ovde – dodatak ga preuzima
    try { if (window.sketchup && window.sketchup.github_veza) { const s = podesavanja(); window.sketchup.github_veza(s.githubToken && s.githubRepo ? JSON.stringify({ repo: s.githubRepo, token: s.githubToken, novi }) : ""); } } catch (e) { }
}
window.mistGithubIzSketchupa = (repo, token) => {
    const s = podesavanja();
    // u SketchUp-u važi veza iz dodatka (Extensions → MiSt Kuhinja → GitHub): ispravljen token u dodatku zamenjuje stari u aplikaciji
    if (token && repo && (s.githubToken !== token || s.githubRepo !== repo)) { s.githubRepo = repo; s.githubToken = token; sacuvajPodesavanja(s); poruka("✓ Povezano sa GitHub-om (iz SketchUp-a)."); setTimeout(() => autoSinhronizacija({ tiho: false }), 500); }
};
setTimeout(javiSketchupu, 600);
SIROKO.addEventListener("change", () => { if (!document.querySelector(".list")) prikazi(); });   // prozor promenjen iz uskog u širok (ili obrnuto)

// ---------- Lista projekata ----------
async function ekranProjekti() {
    const podnaslov = document.querySelector(".brend small"); if (podnaslov) podnaslov.textContent = "nameštaj po meri";
    const svi = await projekti.sve();
    const rokZa = p => p.vrsta === "kupac" ? (imaMontazu(p) ? p.montaza.datum : rokKupca(p)) || "9999" : "9999";
    const lista = svi.filter(p => p.vrsta === "kupac" || !p.kupacId || !svi.some(k => k.id === p.kupacId))   // kupci (stavke su u kupcu)
        .map((p, i) => ({ p, i })).sort((a, b) => (a.p.zavrsen ? 1 : 0) - (b.p.zavrsen ? 1 : 0) || rokZa(a.p).localeCompare(rokZa(b.p)) || a.i - b.i).map(x => x.p);   // prvo najbliža montaža / rok, završeni na kraju
    const kupci = lista.filter(p => p.vrsta === "kupac"), opisStavki = k => svi.filter(x => x.kupacId === k.id).map(x => x.naziv || ikonaStavke(x)).join(", ");
    const kartice = await Promise.all(lista.map(async p => {
        const stavke = p.vrsta === "kupac" ? svi.filter(x => x.kupacId === p.id) : [p];
        let s = null; for (const x of stavke) { s = (await slike.zaProjekat(x.id))[0]; if (s) break; }
        const sl = s ? h("img", { src: URL.createObjectURL(s.blob), alt: "" }) : h("div", { class: "bez-slike" }, p.vrsta === "kupac" ? "👤" : "📷");
        const opis = p.vrsta === "kupac" ? (stavke.length ? stavke.map(x => x.naziv || ikonaStavke(x)).join(", ") : "još nema stavki") : (p.visina ? "visina " + Math.round(p.visina * 10) + "mm" : "");
        return h("a", { class: "projekat", href: p.vrsta === "kupac" ? `#/k/${p.id}` : `#/p/${p.id}` }, sl,
            h("div", {}, h("b", {}, p.naziv || "Bez naziva"),
                h("span", { class: "sitno" }, (opis ? opis + " · " : "") + (p.napravljen && p.vrsta !== "kupac" ? "kreiran " + datum(p.napravljen) + " · " : "") + "izmenjen " + datum(p.izmenjen)), p.vrsta === "kupac" ? null : dugmadSketchup(p, { malo: true }),
                p.vrsta === "kupac" ? napredakKupca(p) : null),
            h("button", { class: "obrisi-projekat", "aria-label": "Obriši projekat", onclick: async e => {
                e.preventDefault(); e.stopPropagation();
                if (!confirm(`Obrisati „${p.naziv || "Bez naziva"}“${stavke.length > 1 ? ` (${stavke.length} stavke)` : ""} i sve slike? Ovo ne može da se vrati.` + (podesavanja().githubToken ? " Briše se i sa GitHub-a – nestaje sa svih povezanih uređaja." : ""))) return;
                await obrisiProjekat(p.id); prikazi();
            } }, "🗑"));
    }));
    const uRadu = lista.filter(p => !p.zavrsen).length, gotovi = lista.length - uRadu, naStrani = SIROKO.matches ? 8 : 6;
    ekran.replaceChildren(h("div", { class: "ekran-telo pocetna" },
        h("div", { class: "poc-levo" }, karticaMontaze(kupci, opisStavki), nedeljniKalendar(kupci)),
        h("div", { class: "poc-desno" },
            podesavanja().githubToken ? null : nijePovezan(),
            h("div", { class: "kal-vrh" }, h("h1", {}, "U radu"), h("span", { class: "sitno" }, `${uRadu} ${uRadu % 100 > 10 && uRadu % 100 < 20 ? "projekata" : uRadu % 10 === 1 ? "projekat" : uRadu % 10 >= 2 && uRadu % 10 <= 4 ? "projekta" : "projekata"}`)),
            lista.length ? (uRadu ? stranice(kartice.slice(0, uRadu), naStrani, k => k, "lista-projekata") : h("p", { class: "opis" }, "Svi projekti su završeni."))
                : h("div", { class: "karta prazno" }, h("p", {}, "Još nemate projekat."),
                    h("button", { class: "glavno", onclick: noviKupac }, "＋ Novi projekat (kupac)"),
                    h("p", { class: "opis" }, "Prvo upišite kupca (ime, telefon, lokacija), pa u njemu dodajte šta radite: kuhinju, garderober, TV set – i više puta. Sve ostaje samo u ovom uređaju (i na vašem GitHub-u, ako je povezan).")),
            gotovi ? h("details", { class: "detalji zavrseni" }, h("summary", {}, `✅ Završeni (${gotovi})`), stranice(kartice.slice(uRadu), naStrani, k => k, "lista-projekata")) : null,
            podesavanja().githubToken ? h("button", { onclick: e => sinhronizujGithub(e.currentTarget) }, "☁ Sinhronizuj sa GitHub-om (telefon · SketchUp · web)") : null,
            lista.length ? h("button", { class: "opasno tiho", onclick: async () => {
                if (!confirm(`Obrisati SVE projekte (${lista.length}) i sve njihove slike iz telefona?` + (podesavanja().githubToken ? " Brišu se i sa GitHub-a – nestaju sa svih povezanih uređaja." : ""))) return;
                if (!confirm("Sigurno? Obrisani projekti ne mogu da se vrate.")) return;
                for (const p of lista) await obrisiProjekat(p.id);
                poruka("Svi projekti su obrisani."); prikazi();
            } }, "🗑 Obriši sve projekte") : null,
            h("p", { class: "opis", style: "text-align:center" }, "🔒 Slike i podaci se čuvaju samo u ovom telefonu."))), donjaTraka());
}
// metar kod kupca: koliko je roka isporuke prošlo (od uplate avansa do 30. radnog dana)
function napredakKupca(k) {
    if (k.zavrsen) return h("div", { class: "napredak" }, h("span", { class: "znacka zelena" }, "✅ završen" + (k.zavrsenDatum ? " " + kratakDatum(k.zavrsenDatum) : "")));
    const rok = rokKupca(k), m = imaMontazu(k) ? `montaža ${kratakDatum(k.montaza.datum)}${k.montaza.sat ? " u " + k.montaza.sat : ""}` : "";
    if (!rok) return h("div", { class: "napredak" }, metar(0), h("span", { class: "napredak-tekst" }, h("span", {}, m || "bez avansa")));
    const n = danaDo(rok), svega = Math.max(1, (odIso(rok) - odIso(k.avansDatum)) / 86400000);
    return h("div", { class: "napredak" }, metar(1 - n / svega, n < 0 ? "kasni" : ""), h("span", { class: "napredak-tekst" + (n < 0 ? " upozorenje" : "") }, h("span", {}, m || `rok ${kratakDatum(rok)}`), h("b", {}, m ? `rok ${kratakDatum(rok)}` : zaDana(n))));
}
// ⬇ projekat iz SketchUp-a: u SketchUp-u dodatak odmah čita otvoreni model (ili izbor); na telefonu/računaru se bira fajl koji je dodatak izvezao
// ＋ Drugo (kod kupca): element koji nije kuhinja ni garderober – korpus sastavljen u SketchUp-u od MiSt komponenti → stavka ovog kupca
let UVOZ_ZA = null;                                                         // { kupacId, naziv } – sledeći uvoz iz SketchUp-a ide ovom kupcu, bez pitanja
const SLIKA_DRUGO = '<svg viewBox="0 0 64 44" class="ilu ilu-velika" aria-hidden="true"><rect x="4" y="6" width="22" height="30" fill="#d2a964" stroke="#6b4f2a" stroke-width=".8"/><line x1="15" y1="6" x2="15" y2="36" stroke="#6b4f2a" stroke-width=".8"/><line x1="12" y1="18" x2="12" y2="24" stroke="#3a3d42" stroke-width="1.2"/><line x1="18" y1="18" x2="18" y2="24" stroke="#3a3d42" stroke-width="1.2"/><text x="15" y="42" font-size="5" text-anchor="middle" fill="#8a8780" font-family="Segoe UI,Arial">SketchUp</text><path d="M29 21h10" stroke="#d2322d" stroke-width="1.6"/><path d="M37 17l4 4-4 4" fill="none" stroke="#d2322d" stroke-width="1.6"/><rect x="44" y="8" width="16" height="26" rx="2" fill="#f4f1ea" stroke="#6b4f2a" stroke-width=".8"/><line x1="47" y1="14" x2="57" y2="14" stroke="#8a8780"/><line x1="47" y1="18" x2="57" y2="18" stroke="#8a8780"/><line x1="47" y1="22" x2="54" y2="22" stroke="#8a8780"/><text x="52" y="42" font-size="5" text-anchor="middle" fill="#8a8780" font-family="Segoe UI,Arial">kupac</text></svg>';
function dodajDrugo(k) {
    const ime = h("input", { type: "text", placeholder: "npr. Komoda, TV element, Kupatilo, Polica", autocomplete: "off" });
    const slika = h("div", { class: "crtez" }); slika.innerHTML = SLIKA_DRUGO;
    const pripremi = async () => { await projekti.sacuvaj(k); UVOZ_ZA = { kupacId: k.id, naziv: ime.value.trim() }; };
    const fajl = h("input", { type: "file", accept: ".json,.csv,application/json", onchange: async e => { await pripremi(); l.remove(); uveziFajl(e.target.files[0]); } });
    const uSketchupu = !!(window.sketchup && typeof window.sketchup.prepoznaj_model === "function");
    const l = otvoriList("＋ Drugo – iz SketchUp-a", slika,
        h("p", { class: "opis" }, `Za kupca „${k.naziv || "Bez naziva"}“: nameštaj koji nije kuhinja ni garderober. U SketchUp-u sastavite korpus od MiSt komponenti, izaberite ga (ili ništa – ceo model), pa ga uvucite ovde. Dobija se krojna lista, okov, ponuda i skica.`),
        h("label", { class: "polje" }, "Naziv stavke", ime),
        uSketchupu ? h("button", { class: "glavno", onclick: async () => { await pripremi(); l.remove(); poruka("⬇ Čitam izabrani korpus iz SketchUp-a…"); window.sketchup.prepoznaj_model(""); } }, "⬇ Uvuci izabrano iz SketchUp-a")
            : h("label", { class: "dugme glavno" }, "📂 Izaberi fajl iz SketchUp-a (.json / .csv)", fajl),
        uSketchupu ? null : h("p", { class: "sitno" }, "U SketchUp-u: Extensions → MiSt Nameštaj → „Izvezi model za aplikaciju“, pa ovde izaberite taj fajl."));
    setTimeout(() => ime.focus(), 50);
}
function uvuciIzSketchupa() {
    if (window.sketchup && typeof window.sketchup.prepoznaj_model === "function") { poruka("⬇ Čitam model iz SketchUp-a (ploče, skica, mere)…"); window.sketchup.prepoznaj_model(""); return; }
    const fajl = h("input", { type: "file", accept: ".json,application/json", onchange: e => { const l = document.querySelector(".list"); if (l) l.remove(); uveziFajl(e.target.files[0]); } });
    otvoriList("⬇ Projekat iz SketchUp-a",
        h("p", { class: "opis" }, window.sketchup ? "Ovaj SketchUp ima stariji MiSt dodatak. Ažurirajte ga: Extensions → MiSt dodatak → Ažuriraj dodatak, pa dodirnite ponovo." : "U SketchUp-u: Extensions → MiSt Nameštaj → „Izvezi model za aplikaciju (.json – telefon, Windows)…“. Fajl prebacite ovde (Viber, e-pošta, USB) i izaberite ga:"),
        h("label", { class: "dugme glavno" }, "📂 Izaberi fajl iz SketchUp-a (.json)", fajl),
        h("p", { class: "opis" }, "Aplikacija pravi projekat sa krojnom listom, okovom, ponudom i skicom (3D, spreda, odozgo sa merama). Kupca birate sa liste ili upišete novog."));
}
// ⚙ Podešavanja aplikacije (pre pokretanja projekta): Gemini ključ, uvećanje cene, cene, ergonomija, kurs evra
function otvoriPodesavanja() {
    const s = podesavanja();
    const sacuvaj = () => sacuvajPodesavanja(s);
    const izbor = (naslov, kljuc, vrednosti) => { const sl = iluMesto(kljuc, s[kljuc]);
        return saIlu(h("label", { class: "polje" }, naslov, h("select", { onchange: e => { const v = e.target.value; s[kljuc] = isNaN(Number(v)) ? v : Number(v); if (sl) sl.osvezi(s[kljuc]); sacuvaj(); } },
            ...vrednosti.map(([v, t]) => h("option", { value: String(v), selected: String(s[kljuc]) === String(v) }, t)))), sl); };
    const broj = (naslov, kljuc, attrs = {}) => h("label", { class: "polje" }, naslov, h("input", { type: "number", inputmode: "decimal", value: s[kljuc] ?? "", ...attrs,
        onchange: e => { s[kljuc] = e.target.value === "" ? null : Number(e.target.value); sacuvaj(); } }));
    const status = h("p", { class: "opis" }, s.geminiKljuc ? "✓ Ključ je upisan (čuva se samo u ovom telefonu)." : "Ključ nije upisan – koristi se besplatni AI (Pollinations, bez naloga). Gemini ključ je opcija za tačniju analizu.");
    const kljuc = h("input", { type: "password", value: s.geminiKljuc || "", placeholder: "nalepite ključ (počinje sa AIza…)", autocomplete: "off",
        onchange: e => { s.geminiKljuc = e.target.value.trim(); sacuvaj(); status.textContent = s.geminiKljuc ? "✓ Ključ je upisan." : "Ključ nije upisan."; } });
    const kursTxt = h("p", { class: "opis" }, s.kursEur ? `${s.kursRucno ? "Kurs evra" : "Prodajni kurs evra (NBS)"}: ${String(s.kursEur).replace(".", ",")} – ${s.kursDatum || ""}${s.kursRucno ? " (ručno)" : ""}` : "Kurs još nije preuzet.");
    const pre = JSON.stringify(podesavanja()), prozor = otvoriList("⚙ Podešavanja",
        h("h2", {}, "🤖 AI (Gemini) – vaš Google nalog"),
        h("p", { class: "opis" }, "1) Dodirnite „Napravi besplatni ključ“ i prijavite se svojim Google nalogom. 2) Na stranici Google AI Studio dodirnite „Create API key“. 3) Kopirajte ključ i nalepite ga ovde. Aplikacija tada koristi vašu besplatnu Gemini kvotu."),
        h("button", { onclick: () => window.open("https://aistudio.google.com/apikey", "_blank", "noopener") }, "🔑 Napravi besplatni ključ (Google)"),
        h("label", { class: "polje" }, "Gemini ključ", kljuc),
        h("button", { onclick: async e => { e.target.disabled = true; status.textContent = "Proveravam…"; try { const m = await proveriKljuc(s.geminiKljuc); status.textContent = "✓ Ključ radi – model " + m; } catch (er) { status.textContent = "Ključ ne radi: " + er.message; } e.target.disabled = false; } }, "Proveri ključ"),
        status,
        h("h2", {}, "☁ GitHub – projekti svuda (telefon, SketchUp, web)"),
        h("p", { class: "opis" }, "Napravite PRIVATNI repozitorijum na GitHub-u (npr. mist-projekti) i token: GitHub → Settings → Developer settings → Fine-grained tokens → samo taj repozitorijum, Contents: Read and write. Token upisujete vi – čuva se samo u ovom uređaju."),
        h("button", { onclick: () => window.open("https://github.com/settings/personal-access-tokens/new", "_blank", "noopener") }, "🔑 Napravi GitHub token"),
        h("label", { class: "polje" }, "Repozitorijum (vlasnik/ime)", h("input", { type: "text", value: s.githubRepo || "", placeholder: "npr. stamenovmilan/mist-projekti", autocomplete: "off", onchange: e => { s.githubRepo = e.target.value.trim(); sacuvaj(); javiSketchupu(true); } })),
        h("label", { class: "polje" }, "GitHub token", h("input", { type: "password", value: s.githubToken || "", placeholder: "github_pat_…", autocomplete: "off", onchange: e => { s.githubToken = e.target.value.trim(); sacuvaj(); javiSketchupu(true); } })),
        (() => { const st = h("p", { class: "opis" }); return [h("button", { onclick: async e => { e.target.disabled = true; st.textContent = "Proveravam…"; try { const g = await import("./github.js"); st.textContent = "✓ Povezano: " + await g.proveriGithub(); } catch (er) { st.textContent = "Ne radi: " + er.message; } e.target.disabled = false; } }, "Proveri vezu"), st]; })(),
        h("h2", {}, "🔗 Poveži uređaje"),
        h("p", { class: "opis" }, "Telefon, laptop, Windows aplikacija i SketchUp na isti GitHub – bez kucanja tokena. Na povezanom uređaju prikažite kod, na novom ga nalepite."),
        ...(() => {
            const mesto = h("div");
            const daj = h("button", { onclick: async () => {
                try {
                    const g = await import("./github.js"), kod = g.kodPovezivanja();
                    const polje = h("textarea", { readonly: true, rows: 3, style: "width:100%;font-family:monospace;font-size:.75rem" }); polje.value = kod;
                    const kopiraj = async () => { try { await navigator.clipboard.writeText(kod); } catch (e) { polje.select(); document.execCommand("copy"); } poruka("📋 Kod je kopiran."); };
                    mesto.replaceChildren(h("p", { class: "opis" }, "Prenesite ovaj kod na drugi uređaj (pošaljite ga sebi) i tamo ga nalepite u „🔗 Poveži sa postojećim uređajem“. ⚠ Kod vredi kao lozinka – šaljite ga samo sebi."),
                        polje, h("div", { class: "red" }, h("button", { onclick: kopiraj }, "📋 Kopiraj"),
                            navigator.share ? h("button", { onclick: () => navigator.share({ title: "MiSt – kod za povezivanje", text: kod }).catch(() => { }) }, "📤 Pošalji sebi") : null));
                } catch (er) { mesto.replaceChildren(h("p", { class: "opis" }, "Ne može: " + er.message + ". Prvo upišite repozitorijum i token iznad (ili nalepite kod sa drugog uređaja).")); }
            } }, "🔗 Poveži drugi uređaj (prikaži kod)");
            const primi = h("button", { onclick: () => {
                const polje = h("textarea", { rows: 3, placeholder: "MIST-…", style: "width:100%;font-family:monospace;font-size:.75rem" }), st = h("p", { class: "opis" });
                mesto.replaceChildren(h("p", { class: "opis" }, "Nalepite kod sa uređaja koji je već povezan (⚙ → 🔗 Poveži drugi uređaj)."), polje,
                    h("button", { class: "glavno", onclick: async () => {
                        try {
                            const g = await import("./github.js"), { repo, token } = g.procitajKod(polje.value);
                            s.githubRepo = repo; s.githubToken = token; sacuvaj(); javiSketchupu(true);
                            st.textContent = "Proveravam…"; const r = await g.proveriGithub();
                            poruka("✓ Uređaj je povezan: " + r); otvoriPodesavanja(); autoSinhronizacija().then(() => prikazi()).catch(() => { });   // odmah preuzmi kupce sa GitHub-a
                        } catch (er) { st.textContent = "Ne radi: " + er.message; }
                    } }, "✓ Poveži"), st);
                polje.focus();
            } }, "🔗 Poveži sa postojećim uređajem (nalepi kod)");
            return [daj, primi, mesto];
        })(),
        h("h2", {}, "🪚 Formatizer (Selco SK4) – krojna lista"),
        izbor("Format izvoza krojne liste za mašinu", "formatMasine", [["wintable", "Maretta Wintable – Selco SK4 (jedan .TAB za projekat)"], ["bnest", "Biesse B_Nest / bSolid (CSV)"], ["optiplanning", "Biesse OptiPlanning (CSV)"], ["opsti", "Opšti CSV za CNC (mm)"]]),
        h("p", { class: "opis" }, "Wintable: jedan .TAB fajl za ceo projekat, isti kao iz programa za sečenje (verzija 3.30) – svi dezeni kao table, svaki deo vezan za svoju tablu, gotove mere (sa kantom), količine, smer dezena i kant po ivicama (trake programa: 1234 PVC 22/05, 2223 ABS 22/2, 42/2 ABS 42/2 U BOJI; ABS 1/22 se računa kao 2/22); na nalepnici prava traka za taj deo, pa dezen trake koliko stane (npr. „ABS1/22 539 bela visoki sjaj“). Tabla je upisana u fajl (mera table iz kataloga dezena, inače 2800 × 2070, radna 4100 × 650), pa magacin u Wintable-u nije potreban. Wintable sam optimizuje i šalje na Selco. CSV formati: mere u mm, kolone se jednom upare pri prvom uvozu."),
        h("h2", {}, "📐 Sečenje ploča"),
        h("div", { class: "dve" },
            broj("Krajcovanje table ukrug (mm)", "krajcovanje", { min: "0", step: "1", placeholder: "10" }),
            broj("Širina testere (mm)", "testera", { min: "0", step: "0.1", placeholder: "4" }),
            broj("Radna ploča – dužina (mm), naplata pola ili cela", "radnaDuz", { min: "1000", step: "10", placeholder: "4100" }),
            broj("MDF tabla – dužina (mm)", "mdfDuz", { min: "100", step: "10", placeholder: "2800" }),
            broj("MDF tabla – širina (mm)", "mdfSir", { min: "100", step: "10", placeholder: "1220" })),
        h("p", { class: "opis" }, "Po ovome se slažu delovi na table i računa cena ploča. Krajcovanje važi i za radnu ploču: skida se sa oba kraja. Mera MDF table ide i u fajl za Wintable. Krajcovanje i širina testere ne postoje u .TAB fajlu – iste vrednosti upišite i u samom Wintable-u."),
        h("h2", {}, "🔧 Podešavanja izrade"),
        h("p", { class: "opis" }, "Način sklapanja korpusa i fioka, dno fioke (odozdo ili u utor) i svi zazori. Važe za sve projekte (krojna lista, model, obračun)."),
        h("button", { onclick: () => otvoriPodesavanjaIzrade() }, "🔧 Otvori podešavanja izrade"),
        h("h2", {}, "💲 Cenovnik okova i dodataka"),
        h("p", { class: "opis" }, "Cene i nazivi artikala (okov, LED, dodaci). Izmene važe za sve projekte; sa GitHub vezom isti cenovnik je na svim uređajima."),
        h("button", { onclick: () => otvoriCenovnik() }, "💲 Otvori cenovnik"),
        h("h2", {}, "🧾 Ponuda i PDF"),
        h("label", { class: "polje" }, "Podaci firme u ponudi (adresa, PIB, matični broj, tekući račun, e-pošta)", h("textarea", { rows: 4, style: "width:100%", onchange: e => { s.firmaPDF = e.target.value; sacuvaj(); } }, s.firmaPDF || "")),
        h("label", { class: "polje" }, "Kontakt broj u PDF-u", h("input", { type: "tel", value: s.kontaktPDF || "", autocomplete: "off", onchange: e => { s.kontaktPDF = e.target.value.trim(); sacuvaj(); } })),
        h("label", { class: "polje" }, "Napomena za PDF (štampa se u ponudi i internom obračunu)", h("textarea", { rows: 7, style: "width:100%", onchange: e => { s.napomenaPDF = e.target.value; sacuvaj(); } }, s.napomenaPDF || "")),
        h("h2", {}, "💰 Cena"),
        h("div", { class: "dve" },
            izbor("Uvećanje cene", "uvecanje", [[0, "bez uvećanja"], ...Array.from({ length: 20 }, (_, i) => [(i + 1) * 5, `+${(i + 1) * 5}%`])]),
            izbor("Uvećanje se primenjuje na", "uvecanjeNa", [["ukupno", "ukupnu cenu"], ["materijal", "samo materijal"]]),
            izbor("Izrada i montaža (svi projekti, osim ručno promenjenih)", "procenat", Array.from({ length: 17 }, (_, i) => [20 + i * 5, `${20 + i * 5}% od materijala`])),
            broj("Prevoz (din po km, ×2)", "prevozDinKm", { min: "0", step: "1" }),
            broj("Korisni višak – najmanja dužina duž table (cm, ne naplaćuje se)", "visakMinDuz", { min: "1", step: "1", placeholder: "60" }),
            broj("Korisni višak – najmanja širina preko table (cm)", "visakMinSir", { min: "1", step: "1", placeholder: "100" }),
            broj("Ogledalo – cena po m² (€, materijal „Mirror“ iz SketchUp-a)", "cenaOgledalaEur", { min: "0", step: "1", placeholder: "56" }),
            broj("Staklena vrata visećih – alu ram + staklo, cena po m² (€)", "cenaStaklaEur", { min: "0", step: "1", placeholder: "upišite cenu" }),
            broj("Cena po spratu bez lifta (din)", "spratCena", { min: "0", step: "100" }),
            broj("PVC kant korpusa (din/m)", "kantPVC", { min: "0", step: "10" }),
            broj("ABS kant frontova (din/m)", "kantABS", { min: "0", step: "10" }),
            broj("ABS 2/42 (din/m)", "kantABS242", { min: "0", step: "10" }),
            broj("ABS 1/22 (din/m)", "kantABS122", { min: "0", step: "10" })),
        h("h2", {}, "💶 Kurs evra (NBS, prodajni)"),
        kursTxt,
        h("div", { class: "red" },
            h("button", { onclick: async e => { const rucni = e.target.parentNode.querySelector("input"); if (rucni.value.trim() && !confirm(`Obrisati ručni kurs ${rucni.value.trim()} i računati po kursu NBS?`)) return; rucni.value = ""; s.kursRucno = false; s.kursVreme = Date.now(); sacuvaj(); kursTxt.textContent = "Preuzimam kurs…"; const k = await osveziKurs(true); Object.assign(s, podesavanja()); kursTxt.textContent = k ? `Prodajni kurs evra (NBS): ${String(k).replace(".", ",")} – ${s.kursDatum}` : "Kurs nije preuzet (nema interneta)."; uskladiKurs(); } }, "↻ Vrati kurs NBS"),
            h("label", { class: "polje", style: "flex:1;margin:0" }, h("input", { type: "text", inputmode: "decimal", placeholder: "ručno, npr. 117,2", value: s.kursRucno ? String(s.kursEur).replace(".", ",") : "",
                oninput: e => { const v = procitajKurs(e.target.value); if (v) { s.kursEur = v; s.kursRucno = true; s.kursDatum = new Date().toISOString().slice(0, 10); s.kursVreme = Date.now(); sacuvaj(); } },   // pamti se već dok se kuca
                onchange: async e => { const t = e.target.value.trim(), v = procitajKurs(t);
                    if (t && !v) { kursTxt.textContent = `⚠ „${t}“ nije ispravan kurs. Upišite npr. 117,2. Važi i dalje: ${String(s.kursEur || "–").replace(".", ",")}`; return; }
                    if (v) { s.kursEur = v; s.kursRucno = true; s.kursDatum = new Date().toISOString().slice(0, 10); s.kursVreme = Date.now(); sacuvaj(); uskladiKurs(); kursTxt.textContent = `✓ Ručno upisan kurs: ${String(v).replace(".", ",")} – važi u svim obračunima`; return; }
                    if (!s.kursRucno) return; s.kursRucno = false; s.kursVreme = Date.now(); sacuvaj(); uskladiKurs(); kursTxt.textContent = "Ručni kurs obrisan, preuzimam kurs NBS…"; const k = await osveziKurs(true); Object.assign(s, podesavanja()); kursTxt.textContent = `Prodajni kurs evra (NBS): ${String(k || "–").replace(".", ",")}`; } }))),
        h("h2", {}, "📐 Mere za nove projekte"),
        h("div", { class: "dve" },
            izbor("Radna visina", "radnaVisina", [[85, "850mm"], [86, "860mm"], [88, "880mm"], [90, "900mm"], [92, "920mm"], [95, "950mm"]]),
            izbor("Razmak radna – gornji", "razmak", [[50, "500mm"], [55, "550mm"], [60, "600mm"], [65, "650mm"]]),
            izbor("Visina gornjih", "gornjiVisina", [["plafon", "do plafona (−20 slobodno −18 lajsna)"], [72, "720mm"], [90, "900mm"]]),
            izbor("Police u gornjim", "policeGornji", [["auto", "automatski"], [1, "1"], [2, "2"], [3, "3"]])),
        h("p", { class: "opis" }, "Podešavanja se čuvaju samo u ovom uređaju, osim kursa evra: on je isti na svim povezanim uređajima. Mere važe za nove projekte; u projektu se menjaju u ⚙ Raspored."));
    prozor.zatvori = () => { if (JSON.stringify(podesavanja()) !== pre) prikazi(); };   // promenjen kurs ili cena: otvoren ekran (npr. kupac) odmah računa novo
}
// kurs evra isti na svim uređajima povezanim sa GitHub-om (telefon, računar, SketchUp prozor): važi poslednji upisan
let kursUToku = false;
async function uskladiKurs() {
    if (kursUToku || !podesavanja().githubToken) return; kursUToku = true;
    try {
        const g = await import("./github.js"), d = await g.citajKurs(), s = podesavanja(), moj = Number(s.kursVreme) || (s.kursRucno ? Date.parse(s.kursDatum) || 1 : 0), dv = d ? Number(d.vreme) || 0 : 0;
        if (moj > dv) await g.upisiKurs({ kurs: s.kursRucno ? s.kursEur : null, rucno: !!s.kursRucno, vreme: moj }, d && d.sha);
        else if (dv > moj) { const bio = s.kursEur; s.kursVreme = dv; s.kursRucno = !!d.rucno && procitajKurs(d.kurs) > 0; if (s.kursRucno) { s.kursEur = procitajKurs(d.kurs); s.kursDatum = new Date(dv).toISOString().slice(0, 10); } sacuvajPodesavanja(s); if (!s.kursRucno) await osveziKurs(true);
            const sad = podesavanja().kursEur; if (sad !== bio) { poruka(`💶 Kurs evra sa drugog uređaja: ${String(sad).replace(".", ",")}`); if (!document.querySelector(".list")) prikazi(); } }
    } catch (e) { console.warn("kurs", e); } finally { kursUToku = false; }
}
// 🔧 Podešavanja izrade: način sklapanja i zazori (mm); važe za sve projekte
function otvoriPodesavanjaIzrade() {
    const s = podesavanja(), iz = { ...IZRADA_PODRAZUMEVANO, ...(s.izrada || {}) };
    const sacuvaj = () => { s.izrada = { ...iz }; sacuvajPodesavanja(s); primeniIzradu(s.izrada); };
    const nacin = n => h("div", { class: "karta", style: "padding:8px;margin:6px 0" }, h("b", {}, n.naziv),
        h("div", { class: "cipovi" }, ...n.izbor.map(([v, t]) => h("button", { class: "cip" + (iz[n.kljuc] === v ? " aktivan" : ""), onclick: () => { iz[n.kljuc] = v; sacuvaj(); otvoriPodesavanjaIzrade(); } }, t))));
    const grupe = [...new Set(ZAZORI_IZRADE.map(z => z[3]))];
    const polje = ([k, naziv, pod]) => h("label", { class: "polje jedinica" }, naziv + (Number(iz[k]) !== pod ? ` (standard ${pod} mm)` : ""),
        h("input", { type: "number", inputmode: "decimal", min: "0", step: "0.5", value: iz[k], onchange: e => { const v = Number(e.target.value); if (e.target.value !== "" && v >= 0) iz[k] = v; else e.target.value = iz[k]; sacuvaj(); } }), h("span", {}, "mm"));
    otvoriList("🔧 Podešavanja izrade",
        h("p", { class: "opis" }, "Izmene važe odmah za sve projekte: kuhinja i garderober (krojna lista, model za SketchUp, obračun)."),
        h("h2", {}, "Način izrade"), ...NACINI_IZRADE.map(nacin),
        ...grupe.flatMap(g => [h("h2", {}, g), h("div", { class: "dve" }, ...ZAZORI_IZRADE.filter(z => z[3] === g).map(polje))]),
        h("button", { onclick: () => { if (!confirm("Vratiti sva pravila izrade i zazore na standardne?")) return; delete s.izrada; sacuvajPodesavanja(s); primeniIzradu({}); otvoriPodesavanjaIzrade(); } }, "↺ Vrati standardna pravila"));
}
// Uređaj bez GitHub veze: upozorenje na početnom ekranu i povezivanje kodom sa drugog uređaja (spisak kupaca isti svuda)
function nijePovezan() {
    const mesto = h("div"), polje = h("textarea", { rows: 2, placeholder: "MIST-…", style: "width:100%;font-family:monospace;font-size:.75rem" }), st = h("p", { class: "opis" });
    return h("div", { class: "karta upozorenje-github" },
        h("b", {}, "⚠ Ovaj uređaj nije povezan sa GitHub-om"),
        h("p", { class: "opis", style: "margin:4px 0" }, "Kupci sa drugih uređaja se ovde ne vide, a obrisani ovde se ne brišu na drugim uređajima. Na povezanom uređaju: ⚙ → „🔗 Poveži drugi uređaj (prikaži kod)“, pa kod nalepite ovde."),
        h("button", { class: "glavno", onclick: () => { mesto.replaceChildren(polje, h("button", { class: "glavno", onclick: async () => {
            try {
                const g = await import("./github.js"), { repo, token } = g.procitajKod(polje.value), s = podesavanja();
                s.githubRepo = repo; s.githubToken = token; sacuvajPodesavanja(s); javiSketchupu(true);
                st.textContent = "Proveravam…"; const r = await g.proveriGithub();
                poruka("✓ Uređaj je povezan: " + r + " – preuzimam kupce…");
                await autoSinhronizacija({ tiho: false }); prikazi();
            } catch (er) { st.textContent = "Ne radi: " + er.message; }
        } }, "✓ Poveži"), st); polje.focus(); } }, "🔗 Poveži ovaj uređaj (nalepi kod)"), mesto);
}
// Brisanje projekta zajedno sa njegovim slikama i renderima
async function obrisiProjekat(id, { lokalno = false } = {}) {
    const p = await projekti.uzmi(id);
    if (p && p.vrsta === "kupac" && !lokalno) for (const x of (await projekti.sve()).filter(x => x.kupacId === id)) await obrisiProjekat(x.id);   // kupac: brišu se i sve njegove stavke
    for (const k of [id, id + "#render"]) for (const s of await slike.zaProjekat(k)) await slike.obrisi(s.id);
    await projekti.obrisi(id);
    if (lokalno) return;
    if (p && p.link3d) { localStorage.setItem(KLJ_GASI, JSON.stringify([...zaGasenje(), p.link3d.id])); ugasiLinkove(); }
    // brisanje svuda: id ide u spisak obrisanih (u telefonu, pa na GitHub) – nestaje sa svih uređaja i ne vraća se ni kad je obrisan bez interneta
    const ob = lokalniObrisani(); ob[id] = new Date().toISOString(); sacuvajObrisane(ob);
    if (podesavanja().githubToken) { try { const g = await import("./github.js"); await g.obrisiSaGithuba(id); await g.dodajObrisane({ [id]: ob[id] }); } catch (e) { /* bez interneta: šalje se pri sledećoj sinhronizaciji */ } }
}
const KLJUC_OBRISANI = "mist-obrisani";
function lokalniObrisani() { try { return JSON.parse(localStorage.getItem(KLJUC_OBRISANI) || "{}") || {}; } catch (e) { return {}; } }
function sacuvajObrisane(o) { localStorage.setItem(KLJUC_OBRISANI, JSON.stringify(o)); }
// ===== Rok isporuke: 30 radnih dana od uplate avansa 70% (bez subote, nedelje i državnih praznika Srbije) =====
const ROK_TEKST = "30 radnih dana od dana uplate avansa od 70%";
const RADNIH_DANA = 30;
function pravoslavniUskrs(g) {                                        // julijanski Uskrs + 13 dana (gregorijanski kalendar)
    const a = g % 4, b = g % 7, c = g % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7, mesec = Math.floor((d + e + 114) / 31), dan = ((d + e + 114) % 31) + 1;
    return new Date(g, mesec - 1, dan + 13);
}
const kljucDana = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
function prazniciSrbije(g) {
    const u = pravoslavniUskrs(g), pomeri = n => new Date(u.getFullYear(), u.getMonth(), u.getDate() + n);
    const l = [[0, 1], [0, 2], [0, 7], [1, 15], [1, 16], [4, 1], [4, 2], [10, 11]].map(([m, d]) => new Date(g, m, d));
    l.push(pomeri(-2), pomeri(-1), u, pomeri(1));                       // Veliki petak, subota, Uskrs, Uskršnji ponedeljak
    // praznik u nedelju → sledeći ponedeljak je neradni (Nova godina, Sretenje, 1. maj, Dan primirja)
    for (const [m, d] of [[0, 1], [0, 2], [1, 15], [1, 16], [4, 1], [4, 2], [10, 11]]) { const x = new Date(g, m, d); if (x.getDay() === 0) l.push(new Date(g, m, d + (l.some(y => kljucDana(y) === kljucDana(new Date(g, m, d + 1))) ? 2 : 1))); }
    return new Set(l.map(kljucDana));
}
function datumIsporuke(odIso, radnih = RADNIH_DANA) {
    if (!odIso) return null;
    const d = new Date(odIso); d.setHours(12, 0, 0, 0);
    let n = 0, praznici = prazniciSrbije(d.getFullYear()), god = d.getFullYear();
    while (n < radnih) {
        d.setDate(d.getDate() + 1);
        if (d.getFullYear() !== god) { god = d.getFullYear(); praznici = prazniciSrbije(god); }
        if (d.getDay() !== 0 && d.getDay() !== 6 && !praznici.has(kljucDana(d))) n++;
    }
    return d;
}
const kljucIso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// ===== Početna: montaže, kalendar i napredak roka (izbor korisnika 23.12.: „B – i montaže“). Montaža stoji kod kupca: k.montaza = { datum: "2026-12-28", sat: "10:00" } =====
const odIso = s => { const [g, m, d] = s.split("-").map(Number); return new Date(g, m - 1, d, 12); };
const danaDo = s => Math.round((odIso(s) - odIso(danasIso())) / 86400000);
const imaMontazu = k => !!(k && k.montaza && k.montaza.datum);
const montazeRedom = kupci => kupci.filter(imaMontazu).sort((a, b) => (a.montaza.datum + (a.montaza.sat || "99")).localeCompare(b.montaza.datum + (b.montaza.sat || "99")));
const sledecaMontaza = kupci => montazeRedom(kupci).find(k => !k.zavrsen && k.montaza.datum >= danasIso()) || null;
const rokKupca = k => k.avansUplacen && k.avansDatum ? kljucIso(datumIsporuke(k.avansDatum)) : null;
const kratakDatum = s => { const [, m, d] = s.split("-").map(Number); return `${d}.${m}.`; };
const zaDana = n => n === 0 ? "danas" : n === 1 ? "sutra" : n > 1 ? `za ${n} ${n % 10 === 1 && n % 100 !== 11 ? "dan" : "dana"}` : `kasni ${-n} ${-n % 10 === 1 && -n % 100 !== 11 ? "dan" : "dana"}`;
const DANI = ["pon", "uto", "sre", "čet", "pet", "sub", "ned"], MESECI = ["januar", "februar", "mart", "april", "maj", "jun", "jul", "avgust", "septembar", "oktobar", "novembar", "decembar"];
const znak = (put, v = 23) => { const s = h("span", { class: "znak", "aria-hidden": "true" }); s.innerHTML = `<svg width="${v}" height="${v}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${put}</svg>`; return s; };
const ZN = { kuca: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', kalendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>', plus: '<path d="M12 5v14M5 12h14"/>', dezen: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 9c5-2 9 2 16 0M4 14c6-2 9 2 16 0"/>',
    podesi: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', telefon: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', kupac: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', fajl: '<path d="M3 19V6h6l2 3h10v10z"/>', uvuci: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>' };
const linkPoziva = k => (k.telefon || "").replace(/[^\d+]/g, "").length >= 6 ? "tel:" + k.telefon.replace(/[^\d+]/g, "") : null;
const metar = (udeo, klasa = "") => h("div", { class: "metar " + klasa, "aria-hidden": "true" }, h("i", { style: `width:${Math.round(Math.max(0, Math.min(1, udeo)) * 100)}%` }));
function karticaMontaze(kupci, opisStavki) {
    const k = sledecaMontaza(kupci);
    if (!k) return h("section", { class: "montaza-karta prazna" }, h("div", { class: "mk-telo" }, h("span", { class: "mk-gore" }, "Montaže"), h("b", { class: "mk-veliko mk-tekst" }, "Nema zakazane"), h("span", {}, "Datum i sat montaže upisujete kod kupca.")), metar(0, "podeoci"));
    const n = danaDo(k.montaza.datum), blizu = n <= 1, tel = linkPoziva(k);
    return h("section", { class: "montaza-karta" }, h("div", { class: "mk-telo" },
        h("div", { class: "mk-red" }, h("span", { class: "mk-gore" }, n === 0 ? "Montaža danas" : n === 1 ? "Montaža sutra" : "Sledeća montaža"), h("span", {}, blizu ? kratakDatum(k.montaza.datum) : zaDana(n))),
        h("div", { class: "mk-red" }, h("b", { class: "mk-veliko" }, blizu && k.montaza.sat ? k.montaza.sat : kratakDatum(k.montaza.datum)), tel ? h("a", { class: "mk-poziv", href: tel, "aria-label": "Pozovi kupca " + (k.naziv || ""), title: "Pozovi " + k.telefon }, znak(ZN.telefon)) : null),
        h("a", { class: "mk-kupac", href: `#/k/${k.id}` }, h("b", {}, k.naziv || "Bez naziva"), [!blizu && k.montaza.sat ? "u " + k.montaza.sat : "", opisStavki(k)].filter(Boolean).map(t => " · " + t).join(""))), metar(0, "podeoci"));
}
const redMontaze = k => { const tel = linkPoziva(k); return h("div", { class: "montaza-red" }, h("a", { href: `#/k/${k.id}` }, h("b", {}, k.naziv || "Bez naziva"), h("small", {}, `montaža ${kratakDatum(k.montaza.datum)}${k.montaza.sat ? " u " + k.montaza.sat : ""}${k.zavrsen ? " · završeno" : ""}`)), tel ? h("a", { class: "mk-poziv malo", href: tel, "aria-label": "Pozovi kupca " + (k.naziv || "") }, znak(ZN.telefon, 18)) : null); };
const redRoka = k => h("div", { class: "montaza-red" }, h("a", { href: `#/k/${k.id}` }, h("b", {}, k.naziv || "Bez naziva"), h("small", { class: "rok" }, `rok isporuke ${kratakDatum(rokKupca(k))}`)));
// dugme jednog dana: žuto danas, tačka = montaža, plava crta = rok isporuke
function danKalendara(d, kupci, izabran, klik, saImenom) {
    const s = kljucIso(d), m = kupci.filter(k => imaMontazu(k) && k.montaza.datum === s).length, r = kupci.filter(k => !k.zavrsen && rokKupca(k) === s).length;
    return h("button", { class: "dan" + (s === danasIso() ? " danas" : "") + (s === izabran ? " izabran" : ""), "aria-pressed": String(s === izabran), "aria-label": `${d.getDate()}. ${MESECI[d.getMonth()]}${m ? `, montaža: ${m}` : ""}${r ? `, rok isporuke: ${r}` : ""}`, onclick: () => klik(s) },
        saImenom ? h("small", {}, DANI[(d.getDay() + 6) % 7]) : null, h("b", {}, String(d.getDate())), h("span", { class: "dan-znaci" }, m ? h("i", { class: "dm" }) : null, r ? h("i", { class: "dr" }) : null));
}
const stavkeDana = (kupci, uslov) => [...montazeRedom(kupci).filter(k => uslov(k.montaza.datum)).map(redMontaze), ...kupci.filter(k => !k.zavrsen && rokKupca(k) && uslov(rokKupca(k))).map(redRoka)];
function nedeljniKalendar(kupci) {
    const omot = h("section", { class: "karta kalendar" }), st = { pomak: 0, dan: null };
    const crtaj = () => {
        const p = odIso(danasIso()); p.setDate(p.getDate() - (p.getDay() + 6) % 7 + st.pomak * 7);
        const dani = DANI.map((_, i) => { const d = new Date(p); d.setDate(p.getDate() + i); return d; }), od = kljucIso(dani[0]), do_ = kljucIso(dani[6]);
        const redovi = stavkeDana(kupci, s => st.dan ? s === st.dan : s >= od && s <= do_);
        omot.replaceChildren(h("div", { class: "kal-vrh" }, h("h2", {}, st.pomak === 0 ? "Ova nedelja" : st.pomak === 1 ? "Sledeća nedelja" : `${kratakDatum(od)} – ${kratakDatum(do_)}`),
                h("button", { "aria-label": "Prethodna nedelja", onclick: () => { st.pomak--; st.dan = null; crtaj(); } }, "‹"), h("button", { "aria-label": "Sledeća nedelja", onclick: () => { st.pomak++; st.dan = null; crtaj(); } }, "›")),
            h("div", { class: "dani" }, ...dani.map(d => danKalendara(d, kupci, st.dan, s => { st.dan = st.dan === s ? null : s; crtaj(); }, true))),
            ...(redovi.length ? redovi : [h("p", { class: "opis" }, st.dan ? "Tog dana nema montaže ni roka." : "Ove nedelje nema montaže ni roka.")]));
    };
    crtaj(); return omot;
}
async function otvoriKalendar() {
    const kupci = (await projekti.sve()).filter(p => p.vrsta === "kupac"), d0 = odIso(danasIso()), st = { g: d0.getFullYear(), m: d0.getMonth(), dan: null }, telo = h("div", { class: "kalendar" });
    const crtaj = () => {
        const prvi = new Date(st.g, st.m, 1, 12), pre = (prvi.getDay() + 6) % 7, ukupno = new Date(st.g, st.m + 1, 0).getDate(), mes = `${st.g}-${String(st.m + 1).padStart(2, "0")}`;
        const pomeri = n => { const d = new Date(st.g, st.m + n, 1); st.g = d.getFullYear(); st.m = d.getMonth(); st.dan = null; crtaj(); }, redovi = stavkeDana(kupci, s => st.dan ? s === st.dan : s.startsWith(mes));
        telo.replaceChildren(h("div", { class: "kal-vrh" }, h("h2", {}, `${MESECI[st.m]} ${st.g}.`), h("button", { "aria-label": "Prethodni mesec", onclick: () => pomeri(-1) }, "‹"), h("button", { "aria-label": "Sledeći mesec", onclick: () => pomeri(1) }, "›")),
            h("div", { class: "dani mesec" }, ...DANI.map(t => h("small", {}, t)), ...Array.from({ length: pre }, () => h("span")), ...Array.from({ length: ukupno }, (_, i) => danKalendara(new Date(st.g, st.m, i + 1, 12), kupci, st.dan, s => { st.dan = st.dan === s ? null : s; crtaj(); }, false))),
            h("p", { class: "sitno kal-legenda" }, h("i", { class: "dm" }), " montaža  ", h("i", { class: "dr" }), " rok isporuke"),
            ...(redovi.length ? redovi : [h("p", { class: "opis" }, st.dan ? "Tog dana nema montaže ni roka." : "Ovog meseca nema montaže ni roka.")]));
    };
    crtaj(); otvoriList("📅 Kalendar montaža", telo);
}
function otvoriPlus() {
    const fajl = h("input", { type: "file", accept: ".mist,.json,.csv,application/json,text/csv", onchange: e => { const f = e.target.files[0]; l.remove(); if (l.zatvori) l.zatvori(); uveziFajl(f); } });
    const red = (z, t, o) => [znak(z, 26), h("span", {}, h("b", {}, t), h("small", {}, o))];
    const l = otvoriList("＋ Novi projekat", h("div", { class: "plus-izbor" },
        h("button", { class: "glavno", onclick: () => { l.remove(); noviKupac(); } }, ...red(ZN.kupac, "Novi projekat (kupac)", "ime, telefon, lokacija, pa kuhinja, garderober, TV set…")),
        h("button", { onclick: () => { l.remove(); uvuciIzSketchupa(); } }, ...red(ZN.uvuci, "Uvuci projekat iz SketchUp-a", "gotov model: krojna lista, okov i ponuda")),
        h("label", { class: "dugme" }, ...red(ZN.fajl, "Otvori fajl", "sačuvan projekat (.mist) ili krojna lista (.csv)"), fajl)));
}
const donjaTraka = () => h("nav", { class: "donja-traka", "aria-label": "Glavni meni" },
    h("a", { href: "#/", class: "aktivna", "aria-current": "page" }, znak(ZN.kuca), h("small", {}, "Projekti")), h("button", { onclick: otvoriKalendar }, znak(ZN.kalendar), h("small", {}, "Kalendar")),
    h("button", { class: "plus", "aria-label": "Novi projekat", onclick: otvoriPlus }, znak(ZN.plus, 26)),
    h("a", { href: "#/dezeni" }, znak(ZN.dezen), h("small", {}, "Dezeni")), h("button", { onclick: otvoriPodesavanja }, znak(ZN.podesi), h("small", {}, "Podešavanja")));
const danasIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
// 🔒 završen projekat: stavke kupca se zaključaju (cena, krojna lista i model po pravilima te verzije); nezavršeni posle svakog update-a rade po novim pravilima
async function zakljucajKupca(k) {
    const zapamtiKurs = x => { if (x.avansValuta === "eur") x.avansKurs = kursAvansa({ ...x, zavrsen: false }) || null; };   // od završetka avans ostaje po ovom kursu
    if (k.zavrsen) zapamtiKurs(k);
    for (const p of await stavkeKupca(k.id)) {
        if (k.zavrsen && !p.zakljucano) zapamtiKurs(p);
        if (k.zavrsen) { if (!p.zakljucano) try { const pk = await paketProjekta(p, { saSlikama: false }); p.zakljucano = { verzija: VERZIJA, datum: new Date().toISOString(), ponuda: pk.ponuda, krojnaLista: pk.krojnaLista, ukupno: p.poslednjiObracun ? p.poslednjiObracun.ukupno : (pk.ponuda && pk.ponuda.ukupno) }; } catch (e) { console.error(e); } }
        else delete p.zakljucano;
        await projekti.sacuvaj(p);
    }
    if (k.zavrsen) { if (k.link3d) { localStorage.setItem(KLJ_GASI, JSON.stringify([...zaGasenje(), k.link3d.id])); delete k.link3d; } await projekti.sacuvaj(k); ugasiLinkove(); }   // link za investitora se gasi (traženo 24.12.)
}
const bannerZakljucan = p => p && p.zakljucano ? h("div", { class: "info-par" }, `🔒 Projekat je završen i zaključan ${datum(p.zakljucano.datum)} (pravila v${p.zakljucano.verzija}${p.zakljucano.ukupno ? `, cena ${din(p.zakljucano.ukupno)}` : ""}). Nova pravila iz kasnijih update-a se na njega ne primenjuju – prikaz ispod je samo pregled; za izmene skinite oznaku „✅ Projekat završen“ kod kupca.`) : null;
// posle update-a: svi nezavršeni projekti (kuhinje, garderoberi, elementi) dobijaju nova pravila; javi koliko ih je
async function primeniNovaPravila() {
    const KLJ = "mist-pravila-verzija", bilo = localStorage.getItem(KLJ);
    if (bilo === VERZIJA) return;
    localStorage.setItem(KLJ, VERZIJA);
    if (!bilo) return;                                                         // prvo pokretanje: nema starih projekata za poruku
    const svi = await projekti.sve(), zavrseni = new Set(svi.filter(x => x.vrsta === "kupac" && x.zavrsen).map(x => x.id));
    let n = 0;
    for (const p of svi) { if (p.vrsta === "kupac" || p.zakljucano || zavrseni.has(p.kupacId)) continue; p.pravilaVerzija = VERZIJA; await projekti.sacuvaj(p); n++; }
    if (n) poruka(`🔄 Nova pravila (v${VERZIJA}) su primenjena na ${n} ${n === 1 ? "nezavršen projekat" : "nezavršenih projekata"} – završeni ostaju zaključani.`);
}
// kartica „Avans i isporuka“: avans 70% uplaćen (datum), datum isporuke, projekat završen
function karticaIsporuke(k, sacuvaj) {
    const telo = h("div");
    const crtaj = () => {
        const isp = k.avansDatum ? datumIsporuke(k.avansDatum) : null;
        telo.replaceChildren(
            h("label", { class: "cek-red" }, h("input", { type: "checkbox", checked: !!k.avansUplacen, onchange: e => { k.avansUplacen = e.target.checked; if (k.avansUplacen && !k.avansDatum) k.avansDatum = danasIso(); sacuvaj(); crtaj(); } }), " 💶 Avans 70% uplaćen"),
            k.avansUplacen ? h("label", { class: "polje" }, "Datum uplate avansa", h("input", { type: "date", value: k.avansDatum || "", onchange: e => { k.avansDatum = e.target.value; sacuvaj(); crtaj(); } })) : "",
            h("div", { class: "obr-red" }, h("span", {}, "📦 Datum isporuke"), h("b", {}, isp ? datum(isp.toISOString()) : "posle uplate avansa")),
            h("p", { class: "sitno" }, `Računa se ${RADNIH_DANA} radnih dana od uplate avansa (bez subote, nedelje i državnih praznika). Kupcu u izveštajima piše samo: „${ROK_TEKST}“.`),
            h("div", { class: "montaza-unos" }, h("b", {}, "🔧 Montaža"), h("div", { class: "dve" },
                h("label", { class: "polje" }, "Datum montaže", h("input", { type: "date", value: (k.montaza || {}).datum || "", onchange: e => { k.montaza = e.target.value ? { ...(k.montaza || {}), datum: e.target.value } : null; sacuvaj(); crtaj(); } })),
                h("label", { class: "polje" }, "Sat", h("input", { type: "time", step: "900", value: (k.montaza || {}).sat || "", disabled: !(k.montaza || {}).datum, onchange: e => { k.montaza = { ...k.montaza, sat: e.target.value }; sacuvaj(); } }))),
                isp && k.montaza && k.montaza.datum > kljucIso(isp) ? h("p", { class: "opis upozorenje" }, "⚠ Montaža je posle roka isporuke.") : null),
            h("label", { class: "cek-red" }, h("input", { type: "checkbox", checked: !!k.zavrsen, onchange: async e => { k.zavrsen = e.target.checked; k.zavrsenDatum = k.zavrsen ? danasIso() : null; await zakljucajKupca(k); sacuvaj(); crtaj(); } }), " ✅ Projekat završen" + (k.zavrsen && k.zavrsenDatum ? ` (${datum(k.zavrsenDatum)})` : "")));
    };
    crtaj();
    return h("section", { class: "karta" }, h("h2", {}, "💶 Avans, isporuka i montaža"), telo);
}
// ===== 💶 Dat avans i ostatak za plaćanje: svaka stavka (kuhinja, garderober…) ima svoj avans; kod kupca se sabiraju, uz moguć zajednički avans =====
// kurs avansa u evrima: ručno upisan kurs važi i za već upisane avanse (traženo 24.12.); bez ručnog – kurs NBS na dan upisa; završen projekat zadržava svoj kurs
const kursAvansa = k => { const s = podesavanja(), sad = Number(s.kursEur) || 0, dan = Number(k.avansKurs) || 0; return (k.zakljucano || k.zavrsen) && dan ? dan : s.kursRucno && sad ? sad : dan || sad; };
const avansDin = k => { const i = Number(k && k.avansIznos) || 0; return k && k.avansValuta === "eur" ? i * kursAvansa(k) : i; };
const opisAvansa = k => k.avansValuta === "eur" ? `${Math.round(k.avansIznos).toLocaleString("sr-RS")} € × ${String(kursAvansa(k) || "?").replace(".", ",")}` : "";
const avansSvega = (k, stavke) => ({ avansIznos: avansDin(k) + stavke.reduce((a, x) => a + avansDin(x), 0) });   // svi avansi stavki + zajednički
// avans kupca je jedan za sve projekte (traženo 23.12.): čuva se kod kupca; ako kupac ima samo jedan projekat, čuva se u tom projektu
const POLJA_AVANSA = ["avansIznos", "avansValuta", "avansKurs"];
function zbirniAvans(k, stavke) { const ima = [k, ...stavke].filter(x => Number(x.avansIznos) > 0);
    return ima.length === 1 ? Object.fromEntries(POLJA_AVANSA.map(f => [f, ima[0][f]])) : ima.length ? { avansIznos: Math.round(avansDin(avansSvega(k, stavke))), avansValuta: "din", avansKurs: null } : {}; }
async function sacuvajZbirniAvans(k, stavke, z) { const cilj = stavke.length === 1 ? stavke[0] : k;
    for (const x of [k, ...stavke]) { const imao = POLJA_AVANSA.some(f => x[f] != null); for (const f of POLJA_AVANSA) delete x[f]; if (x === cilj) for (const f of POLJA_AVANSA) x[f] = z[f] ?? null; if (imao || x === cilj) await projekti.sacuvaj(x); } }
function avansPolja(k, ukupno, sacuvaj, { naslov = "💶 Dat avans (koliko je kupac već platio)", samoUnos = false } = {}) {
    const ostatak = h("div"), kurs = Number(podesavanja().kursEur) || 0, n0 = v => Math.round(v || 0).toLocaleString("sr-RS");
    const crtaj = () => { if (samoUnos) return; const a = avansDin(k), o = ukupno - a; ostatak.replaceChildren(
        a > 0 ? h("div", { class: "obr-red" }, h("span", {}, "Dat avans", h("small", {}, [opisAvansa(k), ukupno > 0 ? `${Math.round(a / ukupno * 100)} % cene` : ""].filter(Boolean).join(" · "))), h("b", {}, "− " + n0(a) + " Din")) : "",
        h("div", { class: "obr-ukupno obr-ostalo" + (a > 0 && Math.round(o) <= 0 ? " placeno" : "") }, ...[["Din", o], ...(kurs ? [["Eur", o / kurs]] : [])].map(([v, x]) => h("div", {}, h("span", {}, (o < -0.5 ? "PREPLAĆENO " : a > 0 && o < 0.5 ? "PLAĆENO, ostalo " : "OSTALO ") + v), h("b", {}, n0(Math.abs(x))))))); };
    const upisi = () => { k.avansIznos = iznos.value === "" ? null : Math.max(0, Number(iznos.value) || 0); k.avansValuta = valuta.value; k.avansKurs = valuta.value === "eur" ? kurs || null : null; sacuvaj(); crtaj(); };
    const iznos = h("input", { type: "number", inputmode: "numeric", min: "0", value: k.avansIznos ?? "", placeholder: "0", onchange: upisi });
    const valuta = h("select", { "aria-label": "Valuta avansa", onchange: upisi }, ...[["din", "Din"], ["eur", "€"]].map(([v, t]) => h("option", { value: v, selected: (k.avansValuta || "din") === v }, t)));
    crtaj();
    return h("div", { class: "avans-deo" }, h("label", { class: "polje" }, naslov, h("div", { class: "red avans-unos" }, iznos, valuta)), ostatak);
}
// u 🧮 Obračunu: avans samo te stavke (isti iznos se vidi i kod kupca)
const ukupnoZaKupca = r => r ? (r.fin && r.fin.kupac ? r.fin.kupac.ukupno : r.ukupno) : 0;   // avans i ostatak duga idu od cene za kupca (sa ručnim iznosima)
const avansStavke = (p, r) => { const el = h("section", { class: "karta" }, h("h2", {}, "Avans i ostatak"), avansPolja(p, ukupnoZaKupca(r), () => projekti.sacuvaj(p)));
    if (p.kupacId) stavkeKupca(p.kupacId).then(l => { if (l.length > 1 && !(avansDin(p) > 0)) el.replaceChildren(h("h2", {}, "Avans i ostatak"),
        h("p", { class: "opis" }, "💶 Avans je zajednički za sve projekte ovog kupca i upisuje se kod kupca, u „Zbirna ponuda“."), h("a", { class: "dugme", href: `#/k/${p.kupacId}`, onclick: () => document.querySelectorAll(".list").forEach(x => x.remove()) }, "Otvori kupca ›")); }).catch(() => { });
    return el; };
// redovi za PDF (samo kad je avans upisan)
const redoviAvansa = (k, ukupno, kurs, naziv = "Dat avans") => { const a = avansDin(k), o = ukupno - a; if (!(a > 0)) return [];
    return [[naziv + (opisAvansa(k) ? ` (${opisAvansa(k)})` : ""), "- " + din0(a) + " Din"],
        { podebljano: true, celije: [o < -0.5 ? "PREPLAĆENO" : o < 0.5 ? "SVE PLAĆENO" : "OSTALO ZA PLAĆANJE", din0(Math.abs(o)) + " Din" + (kurs ? ` (~ ${din0(Math.abs(o) / kurs)} €)` : "")] }]; };
// ===== Kupac (projekat): ime, telefon, lokacija, rok – i stavke: kuhinje, garderoberi (više puta) =====
const KUPAC_POLJA = ["telefon", "rok", "lokacija"];
const ikonaStavke = p => p.vrsta === "garderober" ? "Garderober" : jeSamoObloga(p) ? "Obloga zida" : p.tvset ? "TV set" : p.vrsta === "spoljni" ? "Iz SketchUp-a" : "Kuhinja";
const naslovStavke = p => p.kupacNaziv ? `${p.kupacNaziv} · ${p.naziv || ikonaStavke(p)}` : (p.naziv || (p.vrsta === "garderober" ? "Nov garderober" : "Nova kuhinja"));
// zaglavlje (aplikacija i PDF): naziv kupca, ispod naziv projekta
const linijeNaslova = p => [p.kupacNaziv || (p.vrsta === "kupac" ? p.naziv : ""), p.vrsta === "kupac" ? "" : (p.naziv || ikonaStavke(p))].filter(Boolean);
function postaviPodnaslov(p) {
    const el = document.querySelector(".brend small"); if (!el) return;
    const [a, b] = linijeNaslova(p);
    el.replaceChildren(a || "", ...(b ? [h("span", { class: "podnaslov-projekat" }, b)] : []));
}
const podnaslovPdf = (p, prefiks = "") => [prefiks, ...linijeNaslova(p)].filter(Boolean).join("\n");
const nazadNaKupca = p => p.kupacId ? `#/k/${p.kupacId}` : "#/";
// 💰 cena uvek sveža: posle svakog čuvanja stavke (dezen, trake, okov, opcije, uređaji…) cena se preračuna i osveži svuda gde je na ekranu
const sacuvajProjekat = projekti.sacuvaj, cenaTajmeri = new Map();
projekti.sacuvaj = async p => { const r = await sacuvajProjekat(p); if (p && p.id && p.vrsta !== "kupac") { clearTimeout(cenaTajmeri.get(p.id)); cenaTajmeri.set(p.id, setTimeout(() => osveziCenu(p.id), 250)); } return r; };
async function osveziCenu(id) {
    if (!document.querySelector(`[data-cena="${id}"]`)) return;
    const p = await projekti.uzmi(id), r = p && await obracunStavke(p).catch(() => null); if (!r) return;
    for (const e of document.querySelectorAll(`[data-cena="${id}"]`)) if (e === cenaGore) upisiCenuGore(r); else e.textContent = din(r.ukupno);
    for (const e of document.querySelectorAll(`[data-cena-kupac="${id}"]`)) e.textContent = tekstZaKupca(r);
    for (const e of document.querySelectorAll(`[data-cena-eur="${id}"]`)) e.textContent = r.kurs ? `≈ ${eur(r.ukupno / r.kurs)} · ${nazivKursa()} ${String(r.kurs).replace(".", ",")}` : "";
}
// cena otvorene stavke gore desno (pored oblačića): uvek sveža, menja se posle svake izmene
const cenaGore = h("span", { id: "cena-gore", class: "cena-gore", hidden: true, title: "Orijentaciona cena ove stavke (osvežava se posle svake izmene)" });
$("#mreza")?.before(cenaGore);
// ručni iznosi (ploče, okov, prevoz) važe samo za kupca: gore se tada vide dve cifre – za kupca i stvarna
function upisiCenuGore(r) { const k = r.fin && r.fin.kupac; cenaGore.classList.toggle("dve-cene", !!k);
    if (k) cenaGore.replaceChildren(h("span", { class: "cg-red", title: "Cena za kupca (sa ručno upisanim iznosima)" }, "👤 ", h("b", {}, din(k.ukupno))), h("span", { class: "cg-red cg-stvarno", title: "Stvarna cena (obračun bez ručnih iznosa)" }, "✓ ", h("b", {}, din(r.ukupno))));
    else cenaGore.textContent = din(r.ukupno); }
const tekstZaKupca = r => r && r.fin && r.fin.kupac ? `👤 za kupca (ručni iznosi): ${din(r.fin.kupac.ukupno)}` : "";
async function postaviCenuGore() {
    const id = (location.hash.match(/^#\/p\/([^/]+)/) || [])[1], p = id && await projekti.uzmi(decodeURIComponent(id));
    if (!p || p.vrsta === "kupac") { cenaGore.hidden = true; cenaGore.removeAttribute("data-cena"); return; }
    const novo = cenaGore.dataset.cena !== p.id;
    cenaGore.dataset.cena = p.id; const r = await obracunStavke(p).catch(() => null);
    if (cenaGore.dataset.cena !== p.id) return;
    cenaGore.hidden = !r; if (r) upisiCenuGore(r);
    // provera cene pri svakom otvaranju projekta: ako se cena promenila (cenovnik, dezeni, trake, pravila), zapamti novu i javi
    if (novo && r) { const staro = p.poslednjiObracun && p.poslednjiObracun.ukupno, sada = Math.round(r.ukupno);
        if (staro != null && Math.abs(staro - sada) >= 1) poruka(`💰 Cena proverena i osvežena: ${din(staro)} → ${din(sada)}`);
        if (staro == null || Math.abs(staro - sada) >= 1) { p.poslednjiObracun = { ...(p.poslednjiObracun || {}), ukupno: sada, raspon: r.raspon || (p.poslednjiObracun || {}).raspon, datum: new Date().toISOString() }; await projekti.sacuvajTiho(p); } }
}
window.addEventListener("hashchange", () => setTimeout(postaviCenuGore, 300)); setTimeout(postaviCenuGore, 800);
const stavkeKupca = async id => (await projekti.sve()).filter(x => x.kupacId === id).sort((a, b) => (a.napravljen || "").localeCompare(b.napravljen || ""));
// podaci kupca se prepisuju u svaku stavku (ponuda, PDF-ovi, prevoz), da stavka radi i sama (SketchUp, drugi uređaj)
function podaciKupcaUStavku(k, p) { p.kupacId = k.id; p.kupacNaziv = k.naziv || ""; for (const f of KUPAC_POLJA) p[f] = k[f] ?? null; }
async function noviKupac() {
    const s = podesavanja();
    const k = { id: noviId(), vrsta: "kupac", naziv: "", telefon: "", rok: ROK_TEKST, lokacija: null, napravljen: new Date().toISOString(), ceneOpcije: { spratCena: s.spratCena } };
    await projekti.sacuvaj(k);
    location.hash = `#/k/${k.id}`;
}
// uvoz (SketchUp, CSV) i promena kupca: postojeći kupac sa liste ili novi; zatvaranje bez izbora = null
function izaberiKupca(predlog, trenutni = null) {
    return new Promise(async ok => {
        const kupci = (await projekti.sve()).filter(x => x.vrsta === "kupac").sort((a, b) => (a.naziv || "").localeCompare(b.naziv || "", "sr"));
        let l = null, gotovo = false;
        const kraj = k => { if (gotovo) return; gotovo = true; if (l) l.remove(); ok(k); };
        const meni = h("select", {}, h("option", { value: "" }, "— izaberite kupca —"), ...kupci.map(k => h("option", { value: k.id, selected: k.id === trenutni }, k.naziv || "Bez naziva")));
        const ime = h("input", { type: "text", placeholder: "npr. Petrović", autocomplete: "off" });
        l = otvoriList("👤 Kupac",
            h("p", { class: "opis" }, `„${predlog}“ – izaberite postojećeg kupca sa liste ili upišite novog.`),
            kupci.length ? [h("h2", {}, "Postojeći kupac"), h("label", { class: "polje" }, "Kupac", meni),
                h("button", { class: "glavno", onclick: () => { const k = kupci.find(x => x.id === meni.value); if (k) kraj(k); else poruka("Izaberite kupca iz menija."); } }, "✓ Izaberi kupca")] : null,
            h("h2", {}, "＋ Novi kupac"), h("label", { class: "polje" }, "Ime i prezime kupca", ime),
            h("button", { class: "glavno", onclick: async () => {
                const s = podesavanja(), k = { id: noviId(), vrsta: "kupac", naziv: ime.value.trim() || predlog, telefon: "", rok: ROK_TEKST, lokacija: null, napravljen: new Date().toISOString(), ceneOpcije: { spratCena: s.spratCena } };
                await projekti.sacuvaj(k); kraj(k); } }, "＋ Napravi novog kupca"));
        l.zatvori = () => kraj(null);
    });
}
// novi projekat iz uvoza: kupac se bira (ili pravi); bez izbora – novi kupac sa imenom projekta
// ime iz SketchUp-a je ime fajla modela – često samo oznaka (npr. 7bd8d6fd-7e98-…): tada se ne koristi ni za kupca ni za projekat
const jeOznakaFajla = s => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(s || "").trim()) || /^(untitled|bez naslova|model)\d*$|^Kuhinja( – prostor| iz SketchUp-a)$/i.test(String(s || "").trim());
async function kupacZaUvoz(p) {
    const za = UVOZ_ZA; UVOZ_ZA = null;
    if (za) { const k = await projekti.uzmi(za.kupacId); if (k) { p.naziv = za.naziv || await sledeciNaziv(k, "Element iz SketchUp-a"); podaciKupcaUStavku(k, p); return; } }   // ＋ Drugo kod kupca: bez pitanja za kupca
    const bezImena = !p.naziv || jeOznakaFajla(p.naziv);
    const osnova = p.vrsta === "spoljni" ? "Kuhinja iz SketchUp-a" : "Kuhinja";
    let k = await izaberiKupca(bezImena ? osnova + " iz SketchUp-a" : p.naziv);
    if (!k) { const s = podesavanja(); k = { id: noviId(), vrsta: "kupac", naziv: bezImena ? "Novi kupac" : p.naziv, telefon: "", rok: ROK_TEKST, lokacija: null, napravljen: new Date().toISOString(), ceneOpcije: { spratCena: s.spratCena } }; await projekti.sacuvaj(k); }
    if (bezImena) p.naziv = await sledeciNaziv(k, osnova);           // naziv: „Kupac“ + „Kuhinja“, „Kuhinja 2“… (ne ime fajla)
    podaciKupcaUStavku(k, p);
}
// ime koje je samo oznaka fajla (507ee5b5-dd71-…, untitled): za svako se pita pravo ime (jedno po jedno, sa sličicom)
const jeImeFajla = s => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(s || "").trim()) || /^(untitled|bez naslova|model)\d*$/i.test(String(s || "").trim());
const SLIKA_IME = '<svg viewBox="0 0 64 44" class="ilu ilu-velika" aria-hidden="true"><rect x="3" y="8" width="26" height="28" rx="2" fill="#f4f1ea" stroke="#6b4f2a" stroke-width=".8"/><text x="16" y="20" font-size="4.2" text-anchor="middle" fill="#d2322d" font-family="Consolas,monospace">507ee5b5</text><text x="16" y="26" font-size="4.2" text-anchor="middle" fill="#d2322d" font-family="Consolas,monospace">-dd71-…</text><path d="M32 22h9" stroke="#d2a964" stroke-width="1.6"/><path d="M39 18l4 4-4 4" fill="none" stroke="#d2a964" stroke-width="1.6"/><rect x="45" y="8" width="16" height="28" rx="2" fill="#f4f1ea" stroke="#6b4f2a" stroke-width=".8"/><text x="53" y="21" font-size="4.6" text-anchor="middle" fill="#3a3d42" font-family="Segoe UI,Arial">Tanja</text><text x="53" y="28" font-size="4.2" text-anchor="middle" fill="#3a3d42" font-family="Segoe UI,Arial">Kuhinja</text><path d="M50 38l8-8 2 2-8 8h-2z" fill="#d2a964" stroke="#6b4f2a" stroke-width=".5"/></svg>';
const preskocenaImena = new Set();
let pitamImena = false;
async function pitajZaImena() {
    if (pitamImena || document.querySelector(".list")) return;
    const svi = await projekti.sve(), zavrseni = new Set(svi.filter(x => x.vrsta === "kupac" && x.zavrsen).map(x => x.id));
    const red = svi.filter(x => jeImeFajla(x.naziv) && !preskocenaImena.has(x.id) && !x.zakljucano && !zavrseni.has(x.id) && !zavrseni.has(x.kupacId));
    if (!red.length) return;
    pitamImena = true;
    try {
        for (const [i, x] of red.entries()) {
            const kupac = x.vrsta === "kupac", vlasnik = kupac ? null : svi.find(k => k.id === x.kupacId);
            const predlozi = kupac ? [] : ["Kuhinja", "Kuhinja iz SketchUp-a", "Garderober", "Element iz SketchUp-a"];
            const novo = await new Promise(ok => {
                let gotovo = false; const kraj = v => { if (gotovo) return; gotovo = true; l.remove(); ok(v); };
                const ime = h("input", { type: "text", value: "", placeholder: kupac ? "npr. Petrović" : "npr. Kuhinja", autocomplete: "off" });
                const slika = h("div", { class: "crtez" }); slika.innerHTML = SLIKA_IME;
                const l = otvoriList(`✏️ Pravo ime (${i + 1} od ${red.length})`, slika,
                    h("p", { class: "opis" }, kupac ? `Kupac se zove po fajlu iz SketchUp-a: „${x.naziv}“. Upišite ime i prezime kupca.`
                        : `Projekat${vlasnik ? ` kupca „${vlasnik.naziv || "bez imena"}“` : ""} se zove po fajlu iz SketchUp-a: „${x.naziv}“. Upišite pravo ime projekta.`),
                    h("label", { class: "polje" }, kupac ? "Ime kupca" : "Ime projekta", ime),
                    predlozi.length ? h("div", { class: "red" }, ...predlozi.map(v => h("button", { onclick: () => { ime.value = v; ime.focus(); } }, v))) : null,
                    h("div", { class: "red" },
                        h("button", { class: "glavno", onclick: () => { const v = ime.value.trim(); if (!v) { poruka("Upišite ime ili kliknite „Preskoči“."); ime.focus(); return; } kraj(v); } }, "✓ Sačuvaj ime"),
                        h("button", { onclick: () => kraj(null) }, "Preskoči")));
                l.zatvori = () => kraj(null);
                setTimeout(() => ime.focus(), 50);
            });
            if (!novo) { preskocenaImena.add(x.id); continue; }
            x.naziv = novo; await projekti.sacuvaj(x);
            if (kupac) for (const s of svi.filter(s => s.kupacId === x.id)) { s.kupacNaziv = novo; await projekti.sacuvaj(s); }
        }
    } finally { pitamImena = false; }
    if (!location.hash || location.hash === "#/" || location.hash.startsWith("#/k/")) prikazi();
}
async function sledeciNaziv(k, osnova) { const n = (await stavkeKupca(k.id)).filter(x => (x.naziv || "").startsWith(osnova)).length; return n ? `${osnova} ${n + 1}` : osnova; }
async function noviProjekat(k) {
    const s = podesavanja();                             // podrazumevane vrednosti iz podešavanja (zupčanik)
    const p = { id: noviId(), naziv: k ? await sledeciNaziv(k, "Kuhinja") : "", visina: null, lokacija: null, dezeni: { tip: "jednobojna", front: null, gornji: null, radna: null }, napravljen: new Date().toISOString(),
        planOpcije: { radnaVisina: s.radnaVisina, razmak: s.razmak, gornjiVisina: s.gornjiVisina, policeGornji: s.policeGornji },
        ceneOpcije: { procenat: s.procenat, spratCena: s.spratCena } };
    if (k) podaciKupcaUStavku(k, p);
    await projekti.sacuvaj(p);
    location.hash = `#/p/${p.id}/podaci`;
}
async function noviGarderober(k) {
    const s = podesavanja();
    const p = { id: noviId(), vrsta: "garderober", naziv: await sledeciNaziv(k, "Garderober"), visina: null, napravljen: new Date().toISOString(),
        garderober: JSON.parse(JSON.stringify(OPCIJE_GARDEROBERA)), dezeni: { front: null, kantKorpusa: "w908" }, ceneOpcije: { procenat: s.procenat } };
    podaciKupcaUStavku(k, p);
    await projekti.sacuvaj(p);
    location.hash = `#/p/${p.id}/podaci`;
}
// Stari projekti (pre kupaca): svaki postaje kupac sa jednom stavkom. Id kupca je izveden iz id-ja projekta – isti na svim uređajima.
async function pretvoriUKupce() {
    const svi = await projekti.sve();
    for (const p of svi.filter(x => x.vrsta !== "kupac" && !x.kupacId)) {
        const kid = "k-" + p.id;
        let k = svi.find(x => x.id === kid);
        if (!k) {
            const co = p.ceneOpcije || {};
            k = { id: kid, vrsta: "kupac", naziv: p.naziv || "Bez naziva", telefon: p.telefon || "", rok: p.rok || "", lokacija: p.lokacija || null, napravljen: p.napravljen || new Date().toISOString(),
                ceneOpcije: { km: co.km ?? null, kmRucno: !!co.kmRucno, kmLok: co.kmLok || null, sprat: co.sprat || 0, spratCena: co.spratCena || 0, rucnoPrevoz: co.rucnoPrevoz ?? null } };
            await projekti.sacuvaj(k); svi.push(k);
        }
        podaciKupcaUStavku(k, p);
        p.naziv = ikonaStavke(p);
        await projekti.sacuvaj(p);
    }
}
// Prevoz stavki kupca (izbor A, 21.12.): prvi projekat kupca nosi prevoz – njegove km su km kupca (isto polje), prevoz je u njegovoj stavci „Prevoz“
// i u njegovom UKUPNO; kod kupca se ne dodaje još jednom. Ostali projekti kupca nemaju prevoz.
const POLJA_PREVOZA = ["km", "sprat", "spratCena", "rucnoPrevoz"];
async function postaviNosiocaPrevoza(kupacId) {
    if (!kupacId) return null;
    const k = await projekti.uzmi(kupacId); if (!k) return null;
    const kco = k.ceneOpcije || {}, stavke = (await projekti.sve()).filter(x => x.kupacId === kupacId && x.vrsta !== "kupac").sort((a, b) => String(a.napravljen || "").localeCompare(String(b.napravljen || "")));
    for (const [i, x] of stavke.entries()) {
        const nosi = i === 0, co = x.ceneOpcije = x.ceneOpcije || {}; let izm = !!x.nosiPrevoz !== nosi; x.nosiPrevoz = nosi;
        if (nosi) for (const f of POLJA_PREVOZA) if ((co[f] ?? null) !== (kco[f] ?? null)) { co[f] = kco[f] ?? null; izm = true; }
        if (izm) await sacuvajProjekat0(x);
    }
    return stavke[0] || null;
}
// km upisane u projektu koji nosi prevoz idu i kupcu (jedno mesto za prevoz)
async function prevozUKupca(p) {
    try { const k = await projekti.uzmi(p.kupacId); if (!k) return; const kco = k.ceneOpcije = k.ceneOpcije || {}, co = p.ceneOpcije || {}; let izm = false;
        for (const f of POLJA_PREVOZA) if ((kco[f] ?? null) !== (co[f] ?? null)) { kco[f] = co[f] ?? null; izm = true; }
        if (izm) await sacuvajProjekat0(k); } catch (e) { console.error(e); }
}
// 🛣 prevoz u Obračunu projekta (kuhinja kupca, SketchUp projekat, garderober, TV set): iznos se računa dok se kucaju km i upisuje u stavku „Prevoz“
function pomocPrevozaStavke(p, co, posle) {
    if (p.kupacId && !p.nosiPrevoz) return h("p", { class: "opis" }, "🛣 Prevoz je u prvom projektu ovog kupca (računa se jednom za ceo posao).");
    const uz = h("p", { class: "opis" }, tekstPrevoza(co));
    const br = (naslov, k) => h("label", { class: "polje" }, naslov, h("input", { type: "number", inputmode: "numeric", min: "0", value: co[k] ?? "",
        oninput: e => { co[k] = e.target.value === "" ? null : Number(e.target.value); uz.textContent = tekstPrevoza(co); },
        onchange: e => { co[k] = e.target.value === "" ? null : Number(e.target.value); if (k === "km") co.kmRucno = e.target.value !== ""; posle(); } }));
    return h("details", { class: "detalji", open: true }, h("summary", {}, "🛣 Prevoz (km, spratovi)" + (p.kupacId ? " – zajednički za ceo posao kupca" : "")),
        h("div", { class: "dve" }, br("Kilometara (u jednom pravcu)", "km"), br("Spratova bez lifta", "sprat"), br("Cena po spratu (din)", "spratCena"), p.kupacId ? null : br("Ostale naplate (din)", "dodatno")), uz);
}
// iznos prevoza dok se kucaju km (traženo 21.12.): „= 7.200 Din (60 km × 2 × 60 din)“
function tekstPrevoza(co) { const pr = prevozKupca({ ceneOpcije: co }); return `Prevoz = ${din(pr)} (${String(co.km || 0).replace(".", ",")} km × 2 × ${podesavanja().prevozDinKm || 60} din${Number(co.sprat) ? ` + ${co.sprat} sprat × ${co.spratCena || 0} din` : ""})`; }
// Prevoz se računa jednom po kupcu (lokacija kupca): km × 2 × din/km + spratovi bez lifta (ili ručno upisan iznos)
function prevozKupca(k, zaKupca = false) {
    const co = k.ceneOpcije || {}, s = podesavanja();
    if (zaKupca && co.rucnoPrevoz != null && co.rucnoPrevoz !== "" && isFinite(Number(co.rucnoPrevoz))) return Number(co.rucnoPrevoz);
    const uv = Math.min(100, Math.max(0, Number(s.uvecanje) || 0)) / 100, k2 = uv && s.uvecanjeNa !== "materijal" ? 1 + uv : 1;
    return ((Number(co.km) || 0) * 2 * (Number(s.prevozDinKm) || 60) + (Number(co.sprat) || 0) * (Number(co.spratCena) || 0)) * k2;
}
// obračun jedne stavke (kuhinja, garderober, iz SketchUp-a) – bez prevoza (prevoz je kod kupca)
async function obracunStavke(p, zaKupca = false) {
    const baza = await dezeni();
    if (p.vrsta === "garderober") return (await podaciGarderobera(p, zaKupca)).r;
    if (p.vrsta === "spoljni") return obracunSpoljnog(p, zaKupca);
    if (!(p.ai && p.ai.izabran)) return null;                              // kuhinja još nema raspored
    return (await podaciStampe(p, materijal(p, baza), null, zaKupca)).r;
}
async function ekranKupac(id) {
    const k = await projekti.uzmi(id);
    if (!k || k.vrsta !== "kupac") { location.hash = "#/"; return; }
    const podnaslov = document.querySelector(".brend small"); if (podnaslov) podnaslov.textContent = k.naziv || "Novi kupac";
    let tajmer;
    const sacuvaj = () => { clearTimeout(tajmer); tajmer = setTimeout(async () => {
        await projekti.sacuvaj(k);
        for (const x of await stavkeKupca(k.id)) { podaciKupcaUStavku(k, x); await projekti.sacuvaj(x); }   // podaci kupca važe za sve stavke
        if (podnaslov) podnaslov.textContent = k.naziv || "Novi kupac";
    }, 400); };
    const co = k.ceneOpcije || (k.ceneOpcije = {});
    const unos = (naslov, f, attrs = {}) => h("label", { class: "polje" }, naslov, h("input", { type: "text", value: k[f] || "", autocomplete: "off", ...attrs, oninput: e => { k[f] = e.target.value; sacuvaj(); } }));
    const lok = h("div", { class: "lokacija opis" }, opisLokacije(k.lokacija) + (co.km != null ? ` · put ${String(co.km).replace(".", ",")} km` : ""));
    const dugmeLok = h("button", { onclick: () => {
        if (!navigator.geolocation) { poruka("Ovaj uređaj ne daje lokaciju."); return; }
        dugmeLok.disabled = true; lok.textContent = "Tražim lokaciju…";
        navigator.geolocation.getCurrentPosition(async pos => {
            k.lokacija = { lat: pos.coords.latitude, lon: pos.coords.longitude, tacnost: Math.round(pos.coords.accuracy), datum: new Date().toISOString() };
            lok.textContent = opisLokacije(k.lokacija); dugmeLok.disabled = false;
            if (!co.kmRucno) try { co.km = await kmPutem(KRAGUJEVAC, k.lokacija); co.kmLok = kljucLokacije(k.lokacija); lok.textContent += ` · put ${String(co.km).replace(".", ",")} km – upisano u prevoz`; } catch (e) { }
            sacuvaj(); crtajCenu();
        }, err => { lok.textContent = "Lokacija nije dobijena: " + (err.code === 1 ? "niste dozvolili pristup lokaciji." : err.message); dugmeLok.disabled = false; },
        { enableHighAccuracy: true, timeout: 15000 });
    } }, "📍 Uzmi lokaciju");
    await postaviNosiocaPrevoza(k.id);   // prvi projekat kupca nosi prevoz (izbor A, 21.12.)
    const stavke = await stavkeKupca(k.id), nosilac = stavke.find(x => x.nosiPrevoz) || null;
    if (stavke.length === 1 && Number(k.avansIznos) > 0 && !(Number(stavke[0].avansIznos) > 0)) {   // avans upisan kod kupca dok je avans bio samo zajednički: kupac ima jednu stavku, pa pripada njoj
        for (const f of ["avansIznos", "avansValuta", "avansKurs"]) { stavke[0][f] = k[f]; delete k[f]; }
        await projekti.sacuvaj(stavke[0]); await projekti.sacuvaj(k); }
    if (stavke.length > 1 && stavke.some(x => Number(x.avansIznos) > 0)) await sacuvajZbirniAvans(k, stavke, zbirniAvans(k, stavke));   // avansi upisani po projektima: zbir ide u zajednički avans kupca
    const cenaEl = h("div"), listaEl = h("div", { class: "lista-projekata" });
    const kartica = async x => {
        const s = (await slike.zaProjekat(x.id))[0], iznos = h("span", { class: "sitno" }, "računam…");
        const el = h("a", { class: "projekat", href: `#/p/${x.id}` }, s ? h("img", { src: URL.createObjectURL(s.blob), alt: "" }) : h("div", { class: "bez-slike" }, x.vrsta === "garderober" ? "🚪" : "🍳"),
            h("div", {}, h("b", {}, x.naziv || ikonaStavke(x)), h("span", { class: "sitno", style: "display:block" }, "📅 kreiran " + (x.napravljen ? datum(x.napravljen) : "–")), iznos, dugmadSketchup(x, { malo: true })),
            h("button", { class: "obrisi-projekat", "aria-label": "Obriši stavku", onclick: async e => {
                e.preventDefault(); e.stopPropagation();
                if (!confirm(`Obrisati „${x.naziv || ikonaStavke(x)}“ iz projekta? Ovo ne može da se vrati.`)) return;
                await obrisiProjekat(x.id); prikazi(); } }, "🗑"));
        return { el, iznos };
    };
    const kartice = await Promise.all(stavke.map(kartica));
    listaEl.replaceChildren(...kartice.map(x => x.el));
    // prevoz se računa dok se kuca (traženo 21.12.): iznos odmah u redu „Prevoz“ i u UKUPNO; meni ostaje otvoren
    const uzivo = {}, prevozOtvoren = { v: false };
    const pisiPrevoz = () => { const pr = prevozKupca(k), rn = nosilac ? rezultati[stavke.indexOf(nosilac)] : null, zbir = rezultati.reduce((a, r) => a + (r ? r.ukupno : 0), 0) - (rn ? rn.prevoz || 0 : 0), kurs = podesavanja().kursEur;   // prevoz je u UKUPNO projekta koji ga nosi
        if (uzivo.prevoz) uzivo.prevoz.textContent = din(pr); if (uzivo.km) uzivo.km.textContent = co.km ? `${String(co.km).replace(".", ",")} km` : "";
        if (uzivo.zbirna) uzivo.zbirna.textContent = din(zbir + pr); if (uzivo.ukDin) uzivo.ukDin.textContent = din(zbir + pr).replace(" RSD", ""); if (uzivo.ukEur) uzivo.ukEur.textContent = kurs ? eur((zbir + pr) / kurs) : "–";
        if (uzivo.pomoc) uzivo.pomoc.textContent = `= ${din(pr)} (${String(co.km || 0).replace(".", ",")} km × 2 × ${podesavanja().prevozDinKm || 60} din${Number(co.sprat) ? ` + ${co.sprat} sprat × ${co.spratCena || 0} din` : ""})`; };
    const broj = (naslov, f, attrs = {}) => h("label", { class: "polje" }, naslov, h("input", { type: "number", inputmode: "numeric", min: "0", value: co[f] ?? "", ...attrs,
        oninput: e => { co[f] = e.target.value === "" ? null : Number(e.target.value); if (f === "km") co.kmRucno = e.target.value !== ""; pisiPrevoz(); },
        onchange: e => { co[f] = e.target.value === "" ? null : Number(e.target.value); if (f === "km") co.kmRucno = e.target.value !== ""; sacuvaj(); if (nosilac) { const nco = nosilac.ceneOpcije = nosilac.ceneOpcije || {}; for (const q of POLJA_PREVOZA) nco[q] = co[q] ?? null; sacuvajProjekat0(nosilac); rezultati = []; } crtajCenu(); } }));
    let rezultati = [];
    const crtajCenu = async () => {
        if (nosilac) { const nco = nosilac.ceneOpcije = nosilac.ceneOpcije || {}; let r0 = false; for (const q of POLJA_PREVOZA) if ((nco[q] ?? null) !== (co[q] ?? null)) { nco[q] = co[q] ?? null; r0 = true; } if (r0) { await sacuvajProjekat0(nosilac); rezultati = []; } }   // km kupca (i iz lokacije) → projekat koji nosi prevoz
        if (!rezultati.length) rezultati = await Promise.all(stavke.map(x => obracunStavke(x).catch(() => null)));
        rezultati.forEach((r, i) => { kartice[i].iznos.textContent = r ? `${ikonaStavke(stavke[i])} · ${din(r.ukupno)}` : `${ikonaStavke(stavke[i])} · još nije završena`; });
        const prevozSve = prevozKupca(k), prevoz = nosilac ? 0 : prevozSve, zbir = rezultati.reduce((a, r) => a + (r ? r.ukupno : 0), 0), kurs = podesavanja().kursEur, svegaAvans = avansDin(avansSvega(k, stavke)), ost = rezultati.reduce((a, r) => a + ukupnoZaKupca(r), 0) + (nosilac ? 0 : prevozKupca(k, true)) - svegaAvans;   // prevoz je već u projektu koji ga nosi
        cenaEl.replaceChildren(h("section", { class: "karta" }, h("h2", {}, "Ponude i avansi"),
            // zbirna ponuda u istom okviru kao stavke (traženo 23.12.)
            h("div", { class: "stavka-ponuda stavka-zbirna" },
                h("div", { class: "obr-red" }, h("span", {}, "Zbirna ponuda", h("small", {}, `svi projekti (${stavke.length}) sa prevozom`)), uzivo.zbirna = h("b", {}, din(zbir + prevoz))),
                (() => { const z = zbirniAvans(k, stavke); return avansPolja(z, 0, async () => { await sacuvajZbirniAvans(k, stavke, z); crtajCenu(); }, { naslov: "💶 Avans za sve projekte", samoUnos: true }); })(),
                h("div", { class: "red stavka-ostalo" }, h("span", {}, svegaAvans > 0 && Math.abs(ost) < 0.5 ? "✅ Sve plaćeno" : ost < 0 ? "Preplaćeno: " : "Ostalo: ", Math.abs(ost) >= 0.5 ? h("b", {}, din(Math.abs(ost)) + (kurs ? ` · ${eur(Math.abs(ost) / kurs)}` : "")) : null),
                    h("button", { class: "kroj-dugme", onclick: async e => { const b = e.currentTarget; b.disabled = true; poruka("🧾 Pravim zbirnu ponudu…"); try { await stampaZbirne(k, stavke, rezultati, prevoz); } catch (er) { poruka("PDF nije uspeo: " + er.message); } b.disabled = false; } }, "🧾 Zbirna ponuda (PDF)"))),
            h("div", { class: "obr-red" }, h("span", {}, nosilac ? `Prevoz (u stavci „${nosilac.naziv || ikonaStavke(nosilac)}“)` : "Prevoz (jednom za ceo projekat)", uzivo.km = h("small", {}, co.km ? `${String(co.km).replace(".", ",")} km` : "")), uzivo.prevoz = h("b", {}, din(prevozSve))),
            h("div", { class: "obr-ukupno" }, h("div", {}, h("span", {}, "UKUPNO Din"), uzivo.ukDin = h("b", {}, din(zbir + prevoz).replace(" RSD", ""))), h("div", {}, h("span", {}, "UKUPNO Eur"), uzivo.ukEur = h("b", {}, kurs ? eur((zbir + prevoz) / kurs) : "–"))),
            kurs ? h("p", { class: "sitno" }, `${podesavanja().kursRucno ? "Ručno upisan kurs" : "Kurs NBS (prodajni)"} ${String(kurs).replace(".", ",")}`) : null,
            (() => { const zk = rezultati.reduce((a, r) => a + (r ? (r.fin && r.fin.kupac ? r.fin.kupac.ukupno : r.ukupno) : 0), 0) + (nosilac ? 0 : prevozKupca(k, true)); return Math.abs(zk - zbir - prevoz) >= 1 ? h("div", { class: "obr-ukupno obr-kupac", title: "Sa ručno upisanim iznosima – ide samo u štampu za kupca" }, h("div", {}, h("span", {}, "👤 ZA KUPCA Din"), h("b", {}, din(zk).replace(" RSD", ""))), h("div", {}, h("span", {}, "👤 ZA KUPCA Eur"), h("b", {}, kurs ? eur(zk / kurs) : "–"))) : null; })(),
            svegaAvans > 0 ? h("div", { class: "obr-red" }, h("span", {}, "Dat avans ukupno"), h("b", {}, "− " + din(svegaAvans))) : null,
            svegaAvans > 0 ? h("div", { class: "obr-ukupno obr-ostalo" + (Math.round(ost) <= 0 ? " placeno" : "") }, ...[[ost < -0.5 ? "PREPLAĆENO Din" : "OSTALO Din", din(Math.abs(ost)).replace(" RSD", "")], [ost < -0.5 ? "PREPLAĆENO Eur" : "OSTALO Eur", kurs ? eur(Math.abs(ost) / kurs) : "–"]].map(([t, v]) => h("div", {}, h("span", {}, t), h("b", {}, v)))) : null,
            h("details", { class: "detalji", open: prevozOtvoren.v, ontoggle: e => { prevozOtvoren.v = e.target.open; } }, h("summary", {}, "🛣 Prevoz (km, spratovi)"),
                h("div", { class: "dve" }, broj("Kilometara (u jednom pravcu)", "km"), broj("Spratova bez lifta", "sprat"), broj("Cena po spratu (din)", "spratCena"), broj("Prevoz ručno za kupca (din, prazno = automatski)", "rucnoPrevoz")),
                uzivo.pomoc = h("p", { class: "opis" })),
            h("button", { class: "glavno", onclick: () => otvoriObracunKupca(k, stavke, rezultati, prevoz, novi => { rezultati = novi; crtajCenu(); }) }, "🧮 Obračun za sve projekte"),
            karticaZbirneStampe(k, stavke, () => rezultati, () => prevoz)));
        pisiPrevoz();
    };
    ekran.replaceChildren(h("button", { class: "zupcanik", "aria-label": "Podešavanja", onclick: otvoriPodesavanja }, "⚙"), h("div", { class: "ekran-telo", "data-korak": "kupac" },
        h("section", { class: "karta" }, h("h2", {}, "👤 Kupac"),
            unos("Ime i prezime kupca / naziv projekta", "naziv", { placeholder: "npr. Petrović" }),
            h("div", { class: "dve" }, unos("Telefon kupca", "telefon", { type: "tel", placeholder: "npr. 064 123 4567" }), unos("Rok isporuke (piše u izveštajima)", "rok", { placeholder: ROK_TEKST })),
            h("div", { class: "red" }, dugmeLok), lok),
        karticaIsporuke(k, sacuvaj),
        karticaMerenja(k),
        h("section", { class: "karta" }, h("h2", {}, "Šta radimo"),
            h("div", { class: "red" },
                h("button", { class: "glavno", onclick: async () => { await projekti.sacuvaj(k); noviProjekat(k); } }, "＋ Kuhinja"),
                h("button", { class: "glavno", onclick: async () => { await projekti.sacuvaj(k); noviGarderober(k); } }, "＋ Garderober"),
                h("button", { class: "glavno", onclick: async () => { await projekti.sacuvaj(k); noviTvSet(k); } }, "＋ TV set"),   // TV set kao poseban projekat (21.12.)
                h("button", { class: "glavno", onclick: async () => { await projekti.sacuvaj(k); novaObloga(k); } }, "＋ Obloga zida"),   // obloga kao posebna stavka (24.12.)
                h("button", { class: "glavno", onclick: () => dodajDrugo(k) }, "＋ Drugo (iz SketchUp-a)")),
            stavke.length ? listaEl : h("p", { class: "opis" }, "Dodajte kuhinju, garderober ili nešto drugo iz SketchUp-a (može više puta, npr. dva garderobera i kuhinja).")),
        cenaEl),
        h("div", { class: "dno-omot" }, h("div", { class: "donji-red" }, h("a", { class: "dugme", href: "#/" }, "‹ Projekti"), h("span"))));
    if (stavke.length) crtajCenu();
}
async function stampaZbirne(k, stavke, rezultati, prevoz, saPrikazom = false) {   // saPrikazom: i 3D slika, dezeni i cena po stavkama za svaki projekat (traženo 24.12.)
    rezultati = await Promise.all(stavke.map(x => obracunStavke(x, true).catch(() => null))); prevoz = prevozKupca(k, true);   // štampa za kupca: sa ručnim iznosima
    // prevoz je već u ceni projekta koji ga nosi: piše ispod tog projekta i NE dodaje se još jednom (izbor korisnika 23.12.)
    const nosi = stavke.findIndex((x, i) => x.nosiPrevoz && rezultati[i]), kmTekst = k.ceneOpcije && k.ceneOpcije.km ? ` (${String(k.ceneOpcije.km).replace(".", ",")} km)` : "", imaPrevoz = prevoz > 0;
    if (nosi >= 0) prevoz = 0;
    const { pdfDokument } = await import("./izvestaj.js");
    const logo = await ucitajLogo(), s = podesavanja(), datumT = new Date().toLocaleDateString("sr-RS");
    const b = [...(saPrikazom ? [blokIzvodjaca(s)] : []), metaKupca({ ...k, kupacNaziv: null }, datumT)];
    if (saPrikazom) { let prvi = true; for (const x of stavke) { if (!rezultati[stavke.indexOf(x)]) continue; if (!prvi) b.push({ novaStrana: true }); prvi = false; b.push({ naslov: x.naziv || ikonaStavke(x) }, ...(await blokoviPonude(x, await materijalStavke(x), null, false, true)).b); } b.push({ novaStrana: true }); }
    const nap = [s.napomenaPDF ? "Napomena: " + s.napomenaPDF : "", s.kontaktPDF ? "Kontakt: " + s.kontaktPDF : ""].filter(Boolean).join("\n");
    if (nap && !saPrikazom) b.push({ tekst: nap, okvir: true, vel: 18 });
    const zbir = rezultati.reduce((a, r) => a + (r ? r.ukupno : 0), 0), kurs = Number(s.kursEur) || 0;
    b.push({ naslov: saPrikazom ? "Ukupno za sve projekte" : "Stavke" }, { tabela: { kolone: [[800, false], [280, true]], redovi: [
        ...stavke.flatMap((x, i) => { const a = avansDin(x), r = rezultati[i]; return [[x.naziv || ikonaStavke(x), r ? din0(r.ukupno) + " Din" : "nije završena"],
            ...(i === nosi && imaPrevoz ? [[`    sa prevozom${kmTekst}`, ""]] : []),
            ...(a > 0 ? [[`    dat avans${opisAvansa(x) ? ` (${opisAvansa(x)})` : ""}${r ? `, ostalo ${din0(Math.max(0, r.ukupno - a))} Din` : ""}`, "- " + din0(a) + " Din"]] : [])]; }),
        ...(nosi < 0 ? [[`Prevoz${kmTekst}`, din0(prevoz) + " Din"]] : []),
        { podebljano: true, celije: ["UKUPNO Din", din0(zbir + prevoz) + " Din"] },
        ...(kurs ? [{ podebljano: true, celije: ["UKUPNO Eur (orijentaciono)", `~ ${din0((zbir + prevoz) / kurs)} € (kurs ${String(kurs).replace(".", ",")})`] }] : []), ...(avansDin(k) > 0 && stavke.some(x => avansDin(x) > 0) ? [[`Zajednički avans${opisAvansa(k) ? ` (${opisAvansa(k)})` : ""}`, "- " + din0(avansDin(k)) + " Din"]] : []), ...redoviAvansa(avansSvega(k, stavke), zbir + prevoz, kurs, "Dat avans ukupno")] } });
    if (saPrikazom) { if (k.komentar) b.push({ naslov: "Komentar" }, { tekst: k.komentar, okvir: true }); b.push(blokNapomenePonude(s)); }
    else b.push(...blokTabli(rezultati.flatMap(r => (r && r.table) || []), { kupac: true }));
    sacuvajBlob(await pdfDokument({ naslov: "MiSt Enterijer", podnaslov: podnaslovPdf(k, "ZBIRNA PONUDA ZA KUPCA"), izgled: "ponuda", logo, blokovi: b }), imeFajla(k, "pdf", "Zbirna ponuda"));
   
}

const materijalStavke = async x => x.vrsta === "spoljni" || x.vrsta === "garderober" ? null : materijal(x, await dezeni());
// 📊 zbirni interni obračun i nabavka: isti materijal i okov iz svih projekata u jednom redu, pa obračun po projektima i ukupno
async function stampaZbirnogObracuna(k, stavke) {
    const { pdfDokument } = await import("./izvestaj.js"), s = podesavanja(), datum = new Date().toLocaleDateString("sr-RS"), l = [];
    for (const x of stavke) { const r = await obracunStavke(x).catch(() => null); if (r) l.push({ x, ime: x.naziv || ikonaStavke(x), r, n: await nabavkaSaIzmenama(x, r) }); }
    if (!l.length) throw new Error("nijedan projekat još nema obračun");
    const mapa = new Map(); for (const { n } of l) for (const q0 of n.stavke) { const q = q0.grupa === "Okov" ? { ...q0, naziv: punNazivOkova(q0) } : q0, kl = [q.grupa, q.naziv, q.jed, Math.round(q.cena * 100)].join("|"), m = mapa.get(kl); if (m) { m.kol += q.kol; m.iznos += q.iznos; } else mapa.set(kl, { ...q }); }
    const red = [...mapa.values()], grupe = [...new Set(red.map(q => q.grupa))], zb = f => l.reduce((a, q) => a + (Number(f(q)) || 0), 0), kurs = Number(s.kursEur) || 0;
    const b = [metaKupca({ ...k, kupacNaziv: null }, datum), { tekst: "Projekti: " + l.map(q => q.ime).join(" · "), vel: 18 },
        ...blokoviNabavke({ stavke: grupe.flatMap(g => red.filter(q => q.grupa === g)), materijal: zb(q => q.n.materijal), razlikaKroja: zb(q => q.n.razlikaKroja), nemaCene: [...new Set(l.flatMap(q => q.n.nemaCene || []))] })];
    const nosi = l.some(q => q.x.nosiPrevoz), prevoz = nosi ? 0 : prevozKupca(k), prevozK = nosi ? 0 : prevozKupca(k, true), ukupno = zb(q => q.r.ukupno) + prevoz, fz = f => zb(q => (q.r.fin || {})[f]), zaK = zb(q => ukupnoZaKupca(q.r)) + prevozK, din = v => din0(v) + " Din";
    b.push({ naslov: "Obračun po projektima", zajedno: true, tabela: { zaglavlje: ["Projekat", "Materijal", "Zarada", "Ukupno"], kolone: [[450, false], [210, true], [210, true], [210, true]], redovi: l.map(({ ime, r }) => [ime, din((r.fin || {}).materijalZbirno ?? r.materijal), `${din(r.izrada)} (${r.procenat}%)`, din(r.ukupno)]) } });
    b.push({ naslov: "Obračun – svi projekti", zajedno: true, tabela: { kolone: [[800, false], [280, true]], redovi: [
        ["1. Pločasti materijali sa kantom", din(fz("plocasti"))], ["2. Zbir okova", din(fz("okov"))], ["3. Staklo i ogledala", din(fz("staklo"))], ["4. Metalne konstrukcije", din(fz("metal"))], ["5. Plastifikacija", din(fz("plast"))], ["6. Tapacirani elementi", din(fz("tapacirani"))], ["7. Izrada projekta", din(fz("izradaProjekta"))],
        [`8. Prevoz${k.ceneOpcije && k.ceneOpcije.km ? ` (${String(k.ceneOpcije.km).replace(".", ",")} km)` : ""}`, din(fz("prevoz") + prevoz)], ...(fz("dodatno") ? [["Ostale naplate", din(fz("dodatno"))]] : []),
        { podebljano: true, celije: ["Materijal zbirno", din(fz("materijalZbirno") + prevoz)] }, ["Zarada", din(zb(q => q.r.izrada))], { podebljano: true, celije: ["UKUPNO Din", din(ukupno)] },
        ...(Math.abs(zaK - ukupno) >= 1 ? [{ podebljano: true, celije: ["UKUPNO za kupca (sa ručnim iznosima)", din(zaK)] }] : []),
        ...(kurs ? [{ podebljano: true, celije: ["UKUPNO Eur", `${din0(ukupno / kurs)} € (kurs ${String(kurs).replace(".", ",")})`] }] : []), ...redoviAvansa(avansSvega(k, stavke), zaK, kurs, "Dat avans ukupno")] } });
    try { const sve = await sveKrojne(l.map(q => q.x), false), t = tableIzKrojne(sve.flatMap(q => q.lista), [], spojiMereTabli(l.map(q => q.x), sve.kan)); b.push({ tekst: "Table ispod su kad se svi projekti kroje zajedno (zbirna krojna lista). Cene iznad su po obračunu svakog projekta.", vel: 18 }, ...blokTabli(t)); } catch (e) { console.error(e); }
    const pods = [[null, k.podsetnik], ...l.map(q => [q.ime, q.x.podsetnik])].filter(q => q[1]); if (pods.length) b.push({ naslov: "Podsetnik" }, { tekst: pods.map(([i, t]) => (i ? i + ": " : "") + t).join("\n"), okvir: true });
    sacuvajBlob(await pdfDokument({ naslov: "MiSt Enterijer", podnaslov: podnaslovPdf(k, "ZBIRNI INTERNI OBRAČUN I NABAVKA"), logo: await ucitajLogo(), blokovi: b }), imeFajla(k, "pdf", "Zbirni obračun i nabavka"));
}
const bezPrazneStrane = b => { while (b.length && b[0].novaStrana) b.shift(); return b; };   // projekat bez skice: naslov ne ostaje sam na strani
// 🛠 zbirna montaža: svaki projekat od nove strane, isti nacrti kao u montaži jednog projekta
async function stampaZbirneMontaze(k, stavke) {
    const { pdfDokument } = await import("./izvestaj.js"), b = [metaMontaze({ ...k, kupacNaziv: null }, new Date().toLocaleDateString("sr-RS"))], ima = [], bez = [];
    for (const x of stavke) { const ime = x.naziv || ikonaStavke(x); if (!await obracunStavke(x).catch(() => null)) { bez.push(ime); continue; } if (ima.length) b.push({ novaStrana: true }); ima.push(x); b.push({ naslov: `PROJEKAT: ${ime}` }, ...(spoljneMere(x) ? [{ tekst: "Spoljne mere: " + spoljneMere(x), vel: 18 }] : []), ...bezPrazneStrane((await blokoviMontaze(x, await materijalStavke(x), null, true)).b)); }
    if (!ima.length) throw new Error("nijedan projekat još nije završen"); if (bez.length) poruka("Bez montaže (projekat nije završen): " + bez.join(", "));
    b.push(...await blokSklapanja(ima));
    sacuvajBlob(await pdfDokument({ naslov: "Montaža – zbirno", podnaslov: podnaslovPdf(k, "ZBIRNA MONTAŽA"), logo: await ucitajLogo(), blokovi: b }), imeFajla(k, "pdf", "Zbirna montaža"));
}
// 🖨 iste opcije kao u Štampi jednog projekta, za sve projekte kupca zajedno (traženo 24.12.)
function karticaZbirneStampe(k, stavke, rez, prevoz) {
    const dok = (ikona, naslov, opis, fn, uToku = true) => h("button", { style: "justify-content:flex-start;text-align:left", onclick: async e => { const b = e.currentTarget; b.disabled = true; if (uToku) poruka(`${ikona} Pravim – ${naslov}…`); try { await fn(); } catch (er) { console.error(er); poruka("Nije uspelo: " + er.message); } b.disabled = false; } }, h("span", {}, `${ikona} ${naslov}`), h("small", { class: "sitno", style: "display:block" }, opis));
    const polje = (t, f) => h("label", { class: "polje" }, t, h("textarea", { rows: 3, style: "width:100%", oninput: e => { k[f] = e.target.value; projekti.sacuvaj(k); } }, k[f] || ""));
    return h("section", { class: "zbirna-stampa" }, h("h2", {}, "🖨 Zbirno – svi projekti"), h("h2", {}, "Za kupca"),
        dok("🧾", "Zbirna ponuda za kupca", "3D slika, dezeni i cena za svaki projekat, na kraju ukupno, komentar i napomena", () => stampaZbirne(k, stavke, rez(), prevoz(), true)),
        dok("🔗", "Link za investitora", "jedan link: 3D prikaz svih projekata, bez cena", () => otvoriLinkInvestitora(k, stavke), false),
        h("h2", {}, "Interno i radionica"),
        dok("📊", "Zbirni obračun i nabavka", "materijal i okov iz svih projekata zajedno, obračun po projektima, ukupno, podsetnik", () => stampaZbirnogObracuna(k, stavke)),
        dok("📋", "Pregled zbirne krojne liste i raspored tabli", "delovi po dezenu, dodavanje ploče, deo na drugu ploču, crtež svake table", () => pregledKrojne(null, "", { stavke }), false),
        dok("📐", "Zbirna krojna lista (PDF)", "ploče po materijalu sa merama i kant trakama, sa nazivom projekta", () => stampaZbirneKrojne(k, stavke), false),
        dok("🪚", "Zbirna krojna lista za formatizer", "jedan fajl za sve projekte (format se menja u ⚙)", () => zbirnaZaMasinu(k, stavke), false),
        dok("🔩", "Zbirna štampa okova za poručivanje (PDF)", "sve stavke sa merama i opisom, količine po projektu, bez cena", () => stampaOkova(k, stavke)),
        dok("🛠", "Zbirna montaža", "nacrti sa merama, elementi redom i napomene, za svaki projekat", () => stampaZbirneMontaze(k, stavke)),
        h("h2", {}, "Komentar i podsetnik"), polje("💬 Komentar (ide u zbirnu ponudu za kupca)", "komentar"), polje("📌 Podsetnik (zbirni obračun i nabavka)", "podsetnik"));
}

// ===== zbirni dokumenti kupca: krojna lista (PDF), krojna lista za formatizer, okov – svi projekti kupca zajedno =====
async function krojnaStavke(x, zaMasinu = false) {
    if (x.vrsta === "spoljni") { const l = primeniIzmeneKroja(saRucnim(await krojnaSpoljnogApp(x.delovi || [], zaMasinu ? { zaMasinu: true } : undefined), x), x.krojnaIzmene, x.krojnaTrake, podelaDelova(x)); return { lista: l, poEl: l, kantovi: {} }; }
    const pk = await paketProjekta(x, { saSlikama: false }); if (!pk.model) return null;
    const lista = primeniIzmeneKroja(pk.krojnaLista || [], x.krojnaIzmene, x.krojnaTrake, podelaDelova(x));
    let poEl = lista; if (zaMasinu) { const { krojnaLista } = await import("./model3d.js"); poEl = primeniIzmeneKroja(saRucnim(krojnaLista(pk.model, { poElementu: true }), x), x.krojnaIzmene, x.krojnaTrake, podelaDelova(x)); }
    return { lista, poEl, kantovi: pk.model.kantovi || {} };
}
// isti dezen je u kuhinji „šifra naziv“, a u projektu iz SketchUp-a „šifra - naziv“: u zbirnim listama je to jedan materijal (prvi naziv na koji se naiđe)
function jedanNazivDezena() {
    const svi = (DEZENI && DEZENI.dezeni) || [], n = t => String(t || "").toLowerCase().replace(/\s+-\s+/g, " ").replace(/\s+/g, " ").trim(), prvi = new Map(), kes = new Map();
    // skraćen naziv („W908 SM - Univer 18mm“): po šifri, debljini i vrsti ploče, samo kad je to jedan jedini dezen
    const poSifri = k => { const mm = Number(((k.match(/(\d+(?:[.,]\d+)?)\s*mm/) || [])[1] || "").replace(",", ".")); if (!mm) return null;
        const l = svi.filter(d => d.s && (k === n(d.s) || k.startsWith(n(d.s) + " "))), duz = Math.max(0, ...l.map(d => d.s.length)), v = /radna/.test(k) ? "R" : /\bmdf\b/.test(k) ? "M" : /\bhdf\b/.test(k) ? "H" : "U", q = l.filter(d => d.s.length === duz && tipPloce(d) === v && Math.abs((d.d || 18) - mm) < 0.6); return q.length === 1 ? q[0] : null; };
    return ime => { if (kes.has(ime)) return kes.get(ime); const k = n(ime), d = svi.find(d => k === n(`${d.s} ${d.n}`) || k === n(`${d.s} ${nazivDezena(d)}`)) || poSifri(k), kl = d || k; if (!prvi.has(kl)) prvi.set(kl, ime); kes.set(ime, prvi.get(kl)); return prvi.get(kl); };
}
const spojiMereTabli = (l, kan) => Object.assign({}, ...l.map(x => Object.fromEntries(Object.entries(x.krojnaTable || {}).map(([m, v]) => [kan(m), v]))));
async function sveKrojne(stavke, zaMasinu) {
    const out = [], bez = [];
    for (const x of stavke) { const r = await krojnaStavke(x, zaMasinu).catch(() => null); if (r && r.lista.length) out.push({ x, ime: x.naziv || ikonaStavke(x), ...r }); else bez.push(x.naziv || ikonaStavke(x)); }
    if (bez.length) poruka("Bez krojne liste (projekat nije završen): " + bez.join(", "));
    if (!out.length) throw new Error("nijedan projekat još nema krojnu listu");
    await dezeni(); const kan = jedanNazivDezena(), jedan = l => l.map(r => r.materijal ? { ...r, materijal: kan(r.materijal) } : r); out.kan = kan;
    for (const o of out) { const isto = o.poEl === o.lista; o.lista = jedan(o.lista); o.poEl = isto ? o.lista : jedan(o.poEl); }
    return out;
}
// isti pregled kao kod jednog projekta (dodavanje ploče, trake, druga ploča, crteži tabli), za sve projekte kupca zajedno
async function zbirniPregled(stavke, dugme) {
    const provera = async () => { for (const x of stavke) if (!await resiVelikeDelove(x)) return false; return true; };
    try { for (const x of stavke) if (!await proveriNepotvrdjeno(x)) return false; return await provera() && await pregledKrojne(null, dugme, { stavke }) && await provera(); }
    finally { if (podeljenDeo) { podeljenDeo = false; setTimeout(prikazi, 0); } }
}
async function stampaZbirneKrojne(k, stavke) {
    if (!await zbirniPregled(stavke, "Sačuvaj krojnu listu (PDF)")) return;
    poruka("📐 Pravim zbirnu krojnu listu…");
    const { pdfDokument } = await import("./izvestaj.js"), { kantMere, mmTekst: mm } = await import("./model3d.js");
    const sve = await sveKrojne(stavke, false), redovi = sve.flatMap(s => s.lista.map(r => ({ ...r, _pr: s.ime })));
    const kantovi = [...new Set(redovi.flatMap(x => [x.kant.d1, x.kant.d2, x.kant.s1, x.kant.s2]).filter(Boolean))], oz = q => q ? "K" + (kantovi.indexOf(q) + 1) : "–";
    const b = [metaKupca({ ...k, kupacNaziv: null }, new Date().toLocaleDateString("sr-RS"), true), { tekst: "Projekti: " + sve.map(s => `${s.ime} (${s.lista.reduce((a, r) => a + r.kom, 0)} kom)`).join(" · "), vel: 18 },
        ...await blokNepotvrdjenog(sve.map(s => s.x)), { naslov: "Kant trake" }, { tabela: { kolone: [[110, false], [970, false]], redovi: kantovi.map(q => [oz(q), q]) } }];
    let rb = 0, prvi = true;
    for (const mat of [...new Set(redovi.map(x => x.materijal))]) {
        const red = redovi.filter(x => x.materijal === mat), deb = red[0] && red[0].debljina ? ` · ${String(Math.round(red[0].debljina * 100) / 10).replace(".", ",")} mm` : "";
        if (prvi) prvi = false; else b.push({ novaStrana: true });   // svaki dezen na novom papiru
        b.push({ naslov: `${mat}${deb} (${red.reduce((a, x) => a + x.kom, 0)} kom)` });
        b.push({ tabela: { vel: 17, zaglavlje: ["Rb.", "Naziv dela", "Projekat", "Dužina", "kom", "Kant", "Širina", "kom", "Kant", "Kol."],
            kolone: [[55, false], [250, false], [140, false], [85, true], [60, true], [150, false], [85, true], [60, true], [140, false], [55, true]],
            redovi: red.map(x => { const q = kantMere(x.kant), kr = t => t.split(" / ").map(n => n.split(" ").slice(0, 3).join(" ")).join(" / ");
                return [++rb, x.naziv + (x.napomena ? " ⚠ " + x.napomena : "") + (x.koso ? ` (${x.koso})` : ""), x._pr, mm(x.duzina), q.dBr, kr(q.dKant), mm(x.sirina), q.sBr, kr(q.sKant), x.kom]; }) } });
    }
    b.push({ tekst: "Mere u mm. „kom“ = broj kantovanih ivica po dužini / širini (0, 1 ili 2), „Kant“ = vrsta kant trake (puni nazivi u tabeli Kant trake). Kolona Projekat = iz kog projekta kupca je deo.", vel: 18, boja: "#555" });
    sacuvajBlob(await pdfDokument({ naslov: "Krojna lista – zbirno", podnaslov: podnaslovPdf(k, "ZBIRNA KROJNA LISTA"), logo: await ucitajLogo(), blokovi: b }), imeFajla(k, "pdf", "Zbirna krojna lista"));
}
async function zbirnaZaMasinu(k, stavke) {
    if (!await zbirniPregled(stavke, "Sačuvaj krojnu listu za formatizer")) return;
    poruka("🪚 Pripremam zbirnu krojnu listu za formatizer…");
    const sve = await sveKrojne(stavke, true), tag = (s, r) => ({ ...r, naziv: `${s.ime} · ${r.naziv}` });
    const zb = { lista: sve.flatMap(s => s.lista.map(r => tag(s, r))), poEl: sve.flatMap(s => s.poEl.map(r => tag(s, r))), kantovi: Object.assign({}, ...sve.map(s => s.kantovi)), krojnaTable: spojiMereTabli(sve.map(s => s.x), sve.kan) };
    await izveziZaMasinu({ ...k, kupacNaziv: null }, zb);
}
// 🔩 okov za poručivanje, BEZ CENA (traženo 24.12.): pun opis, mere, čemu služi i šta treba proveriti; isto za jedan projekat i zbirno za kupca
async function stampaOkova(vl, stavke) {
    poruka("🔩 Pravim spisak okova za poručivanje…");
    const { pdfDokument } = await import("./izvestaj.js"), nazivi = naziviArtikala(), mapa = new Map(), uredjaji = [], bez = [], zbirno = stavke.length > 1;
    const nz0 = stavke.map(x => x.naziv || ikonaStavke(x)), imena = nz0.map((n, i) => nz0.filter(q => q === n).length > 1 ? `${n} ${nz0.slice(0, i + 1).filter(q => q === n).length}` : n);   // dva projekta istog naziva: Kuhinja 1, Kuhinja 2
    for (const [i, x] of stavke.entries()) { const ime = imena[i], r = await obracunStavke(x).catch(() => null); if (!r) { bez.push(ime); continue; }
        for (const q of r.nabavkaOkova || []) { const kl = q.artikal + "|" + (q.dodatak || ""), m = mapa.get(kl) || { ...opisNabavke(q, nazivi), kol: 0, po: [] }; m.kol += q.kol; m.po.push(`${ime}: ${kol2(q.kol)}`); mapa.set(kl, m); }   // drugačija snaga, boja ili širina = posebna stavka
        for (const u of r.uredjaji || []) uredjaji.push((zbirno ? ime + ": " : "") + u); }
    if (!mapa.size) throw new Error("nema obračunatog okova");
    const l = [...mapa.values()], b = [metaKupca({ ...vl, ...(vl.vrsta === "kupac" ? { kupacNaziv: null } : {}) }, new Date().toLocaleDateString("sr-RS"), true)]; let rb = 0;
    if (bez.length) b.push({ tekst: "Bez okova (projekat još nema obračun): " + bez.join(", "), vel: 18 });
    for (const g of GRUPE_NABAVKE) { const st = l.filter(m => m.grupa === g).sort((a, c) => a.naziv.localeCompare(c.naziv, "sr", { numeric: true })); if (!st.length) continue;
        b.push({ naslov: g, uzTabelu: true }, { tabela: { vel: 18, prelom: 1, zaglavlje: ["Rb.", "Artikal i opis za poručivanje", zbirno ? "Po projektima" : "Namena", "Količina"], kolone: [[60, false], [610, false], [270, false], [140, true]],
            redovi: st.map(m => [++rb, [m.naziv, m.opis, zbirno && m.gde ? "Namena: " + m.gde : "", m.proveri ? "Proveriti pre poručivanja: " + m.proveri : ""].filter(Boolean).join("\n"), zbirno ? m.po.join("\n") : m.gde, `${kol2(m.kol)} ${m.jed}`]) } }); }
    if (uredjaji.length) b.push({ naslov: "Uređaji u projektu (mere i šifre)" }, { tekst: uredjaji.join("\n"), vel: 18 });
    sacuvajBlob(await pdfDokument({ naslov: "Okov za poručivanje", podnaslov: podnaslovPdf(vl, zbirno ? "ZBIRNI SPISAK OKOVA" : "SPISAK OKOVA"), logo: await ucitajLogo(), blokovi: b }), imeFajla(vl, "pdf", zbirno ? "Zbirni okov" : "Okov"));
}

// ---------- Projekat ----------
// Koraci idu redom: svaki prikazuje samo ono što je tada potrebno (cena tek na kraju)
const KORACI = [["podaci", "1. Projekat"], ["slike", "2. Slike"], ["mere", "3. Mere prostora"], ["raspored", "4. Raspored"], ["dezeni", "5. Dezeni"], ["okov", "6. Okov"], ["ponuda", "7. Ponuda"]];
const UPUTSTVO_KORAKA = {
    podaci: "Unesite naziv, visinu prostora i lokaciju.", slike: "Dodajte slike i izaberite zidove za kuhinju.", mere: "Proverite i potvrdite mere prostora.",
    raspored: "Izaberite jedan od predloženih rasporeda.", dezeni: "Izaberite dezen frontova i radnu ploču.", okov: "Proverite okov (ručice, količine, dodatni artikli).", ponuda: ""
};
function gotov(p, k, brSlika) {
    if (k === "podaci") return true;                                    // visina se pita u koraku Mere
    if (k === "slike") { const o = oblikIzZidova(p.zidoviKuhinje); return (brSlika > 0 || !!p.prostor || !!p.merenje || !!p.merenjeRucno) && !!o && !o.greska; }   // prostor iz SketchUp-a: slike nisu potrebne
    if (k === "mere") return !!(p.mere && p.mere.potvrdjeno);
    if (k === "raspored") return !!(p.ai && p.ai.izabran);
    if (k === "dezeni") return !!(p.dezeni && p.dezeni.front && p.dezeni.radna);
    if (k === "okov") return true;                                      // okov se računa sam – korak je za proveru i izmene
    if (k === "ponuda") return !!p.poslednjiObracun;
    return false;
}
async function ekranProjekat(id, korak) {
    const p0 = await projekti.uzmi(id); if (p0 && p0.kupacId) await postaviNosiocaPrevoza(p0.kupacId);   // prvi projekat kupca nosi prevoz (izbor A, 21.12.)
    const p = await projekti.uzmi(id);
    if (!p) { location.hash = "#/"; return; }
    if (p.vrsta === "spoljni") return ekranSpoljni(p, korak);
    if (p.vrsta === "garderober") return ekranGarderober(p, korak);
    const trakaPromene = await pratiMerenje(p).catch(e => { console.error(e); return null; });   // nova revizija merenja kod kupca (korak 7)
    const sl = await slike.zaProjekat(id);
    if (korak === "predlog") korak = "raspored";                       // stara adresa
    if (!KORACI.some(([k]) => k === korak)) korak = "podaci";
    // dozvoljen je samo korak do kog su svi prethodni urađeni
    const dostupan = KORACI.map((_, i) => KORACI.slice(0, i).every(([k]) => gotov(p, k, sl.length)));
    let i = KORACI.findIndex(([k]) => k === korak);
    if (!dostupan[i]) { i = dostupan.lastIndexOf(true); korak = KORACI[i][0]; history.replaceState(null, "", `#/p/${id}/${korak}`); }
    postaviPodnaslov(p);
    const okvir = napraviOkvir(p, sl, korak);
    // osveži korake na vrhu i dugme Dalje čim se nešto upiše (bez ponovnog crtanja ekrana)
    osveziKorake = async () => {
        const p2 = await projekti.uzmi(id), sl2 = await slike.zaProjekat(id);
        if (!p2 || location.hash.split("/")[2] !== id) return;
        const nov = napraviOkvir(p2, sl2, korak);
        okvir.nav.replaceWith(nov.nav); okvir.dalje.replaceWith(nov.dalje);
        okvir.nav = nov.nav; okvir.dalje = nov.dalje;
        postaviPodnaslov(p2);
    };
    const telo = korak === "slike" ? korakSlike(p, sl) : korak === "mere" ? korakMere(p, sl)
        : korak === "dezeni" ? await korakDezeni(p) : korak === "raspored" ? await korakPredlog(p, sl, "raspored")
        : korak === "okov" ? await korakOkovKuhinje(p) : korak === "ponuda" ? await korakPredlog(p, sl, "ponuda") : korakPodaci(p);
    // Okov i Ponuda: levo ista 3D skica kao u Rasporedu i Dezenima (traženo 21.12.); u Ponudi je nacrt / render na dugmetu „✏ Nacrt kuhinje“
    if ((korak === "okov" || korak === "ponuda") && !telo.kaoSpoljni && p.ai && p.ai.izabran) try {
        const v = await kuhinjaKaoSpoljni(p), nacrt = korak === "ponuda" ? telo.querySelector(":scope > .rasiri") : null;
        if (nacrt) nacrt.remove();
        telo.prepend(levoKuhinjeKarta(v, nacrt, false)); telo.kaoSpoljni = true;
    } catch (e) { console.error(e); }
    telo.classList.add("ekran-telo");
    telo.dataset.korak = telo.kaoSpoljni ? "spoljni" : korak;           // Raspored i Dezeni kuhinje: isti raspored ekrana kao projekat iz SketchUp-a; za širok prikaz (Windows / SketchUp): raspored po koraku u stil.css
    ekran.replaceChildren(okvir.nav, ...bez(bannerZakljucan(p), trakaPromene), ...bez(dugmadSketchup(p)), telo, okvir.dalje);
}// posle izbora zidova: ponovo nacrtaj korake i donji red (Dalje) bez gubitka ekrana
function prikaziDalje(p, brSlika) { prikazi(); }
let osveziKorake = () => {};
// koraci na vrhu i donji red (Nazad / Dalje) za dati korak
// koraci kao metar, isti za sve vrste projekata: žuto do trenutnog koraka; na telefonu ispod piše samo trenutni korak, na laptopu svi nazivi
function metarKoraka(koraci, korak, adresa, dostupan = () => true, gotovo = () => true) {
    const i = koraci.findIndex(([k]) => k === korak), ime = t => t.replace(/^\d+\.\s*/, "");
    return h("nav", { class: "koraci", "aria-label": `Koraci: ${koraci[i] ? koraci[i][1] : ""}`, style: `--n:${koraci.length}` },
        ...koraci.map(([k, t], j) => { const tekst = [h("b", {}, String(j + 1)), h("small", {}, ime(t))], klasa = j <= i ? "predjen " : ""; return dostupan(j)
            ? h("a", { href: adresa(k), title: t, "aria-label": t, "aria-current": k === korak ? "step" : "false", class: klasa + (k === korak ? "aktivan " : "") + (gotovo(k) ? "gotovo" : "") }, tekst)
            : h("span", { class: klasa + "zakljucan", title: "Prvo završite prethodni korak" }, tekst); }),
        h("div", { class: "korak-ime", "aria-hidden": "true" }, koraci[i] ? `${i + 1}. ${ime(koraci[i][1])}` : ""));
}
function napraviOkvir(p, sl, korak) {
    const id = p.id;
    const dostupan = KORACI.map((_, i) => KORACI.slice(0, i).every(([k]) => gotov(p, k, sl.length)));
    const i = KORACI.findIndex(([k]) => k === korak);
    const nav = metarKoraka(KORACI, korak, k => `#/p/${id}/${k}`, j => dostupan[j], k => gotov(p, k, sl.length));
    const spreman = gotov(p, korak, sl.length);
    const dalje = h("div", { class: "donji-red" },
        i > 0 ? h("a", { class: "dugme", href: `#/p/${id}/${KORACI[i - 1][0]}` }, "‹ Nazad") : h("a", { class: "dugme", href: nazadNaKupca(p) }, p.kupacId ? "‹ Kupac" : "‹ Projekti"),
        i < KORACI.length - 1 ? (spreman ? h("a", { class: "dugme glavno", href: `#/p/${id}/${KORACI[i + 1][0]}` }, "Dalje ›")
            : h("span", { class: "sitno dalje-uputstvo" }, UPUTSTVO_KORAKA[korak])) : h("span"));
    // mali baner na dnu (klizi zdesna nalevo): šta je sledeći korak
    const SLEDECE = { podaci: "unesite naziv, visinu prostora i lokaciju", slike: "slikajte prostor i dodirom izaberite zidove kuhinje", mere: "izmerite i potvrdite mere (može i Bluetooth laser)",
        raspored: "izaberite raspored, dodirom na korpus menjate vrstu i širinu", dezeni: "izaberite dezen frontova i radne ploče", ponuda: "pregledajte ponudu, sačuvajte PDF izveštaj ili izvezite krojnu listu" };
    const tekstBanera = spreman && i < KORACI.length - 1 ? `✓ Korak ${i + 1} je gotov · Sledeći korak: ${KORACI[i + 1][1].replace(/^\d+\.\s*/, "")} – dodirnite „Dalje ›“` : `👉 Sada: ${SLEDECE[korak] || UPUTSTVO_KORAKA[korak]}`;
    const omot = h("div", { class: "dno-omot" }, dalje, h("div", { class: "baner-koraka" }, h("span", {}, tekstBanera)));
    return { nav, dalje: omot };
}

// Korak 1: naziv, visina prostora, lokacija
function korakPodaci(p) {
    const sacuvaj = () => projekti.sacuvaj(p).then(() => osveziKorake());
    const naziv = h("input", { type: "text", value: p.naziv || "", placeholder: "npr. Kuhinja – Petrović", oninput: e => { p.naziv = e.target.value; sacuvaj(); } });
    // visina u mm (čuva se u cm), npr. 2600
    const visina = h("input", { type: "number", inputmode: "numeric", min: "2000", max: "4000", step: "1", value: p.visina ? Math.round(p.visina * 10) : "", placeholder: "npr. 2600",
        oninput: e => { const v = Number(e.target.value); p.visina = v >= 2000 && v <= 4000 ? v / 10 : v >= 200 && v <= 400 ? v : null; sacuvaj(); } });
    const lok = h("div", { class: "lokacija opis" }, opisLokacije(p.lokacija));
    const dugmeLok = h("button", { onclick: async () => {
        if (!navigator.geolocation) { poruka("Ovaj telefon ne daje lokaciju."); return; }
        dugmeLok.disabled = true; lok.textContent = "Tražim lokaciju…";
        navigator.geolocation.getCurrentPosition(async pos => {
            p.lokacija = { lat: pos.coords.latitude, lon: pos.coords.longitude, tacnost: Math.round(pos.coords.accuracy), datum: new Date().toISOString() };
            await sacuvaj(); lok.textContent = opisLokacije(p.lokacija); dugmeLok.disabled = false;
            izracunajPut(p).then(() => { if (p.ceneOpcije && p.ceneOpcije.km != null) lok.textContent = opisLokacije(p.lokacija) + ` · put ${String(p.ceneOpcije.km).replace(".", ",")} km – upisano u prevoz`; }).catch(() => { });
        }, err => { lok.textContent = "Lokacija nije dobijena: " + (err.code === 1 ? "niste dozvolili pristup lokaciji." : err.message); dugmeLok.disabled = false; },
        { enableHighAccuracy: true, timeout: 15000 });
    } }, "📍 Uzmi lokaciju");
    if (p.kupacId) {                                                    // stavka kupca: kupac, telefon i lokacija su kod kupca
        naziv.placeholder = p.vrsta === "garderober" ? "npr. Garderober – spavaća soba" : "npr. Kuhinja";
        return h("div", {},
            h("section", { class: "karta" },
                h("p", { class: "opis" }, `👤 Kupac: ${p.kupacNaziv || "–"} · telefon: ${p.telefon || "–"} · ${opisLokacije(p.lokacija)}`, " ", h("a", { href: `#/k/${p.kupacId}` }, "izmeni kod kupca")),
                h("button", { onclick: async () => { const k = await izaberiKupca(p.naziv || ikonaStavke(p), p.kupacId); if (!k || k.id === p.kupacId) return; podaciKupcaUStavku(k, p); await projekti.sacuvaj(p); poruka(`👤 Stavka je prebačena kod kupca „${k.naziv}“.`); prikazi(); } }, "👤 Promeni kupca (izaberi sa liste)"),
                h("label", { class: "polje" }, p.vrsta === "garderober" ? "Naziv garderobera" : "Naziv stavke", naziv),
                p.vrsta === "garderober" ? h("label", { class: "polje jedinica" }, "Visina prostora za garderober (od poda do plafona)", visina, h("span", {}, "mm")) : null,   // kuhinja: visina se pita u koraku Mere
                h("p", { class: "opis" }, p.vrsta === "garderober" ? "Garderober je visok kao prostor − 10 mm (gornja deko lajsna je položena na vrhu)." : "Visinu prostora i ostale mere upisujete u koraku 3 – Mere (metrom ili laserom).")));
    }
    return h("div", {},
        h("section", { class: "karta" },
            h("label", { class: "polje" }, "Naziv projekta / kupac", naziv),
            h("div", { class: "dve" },
                h("label", { class: "polje" }, "Telefon kupca", h("input", { type: "tel", value: p.telefon || "", placeholder: "npr. 064 123 4567", autocomplete: "off", oninput: e => { p.telefon = e.target.value; sacuvaj(); } })),
                h("label", { class: "polje" }, "Rok isporuke / izrade", h("input", { type: "text", value: p.rok || "", placeholder: "npr. 30 radnih dana ili 15.02.2027.", oninput: e => { p.rok = e.target.value; sacuvaj(); } }))),
            h("p", { class: "opis" }, "Visinu prostora i ostale mere upisujete u koraku 3 – Mere (metrom ili laserom).")),
        h("section", { class: "karta" },
            h("h2", {}, "Lokacija za prevoz"),
            h("p", { class: "opis" }, "Prevoz se računa od Kragujevca do mesta izrade. Lokacija ostaje u telefonu."),
            h("div", { class: "red" }, dugmeLok), lok));
}
function opisLokacije(l) {
    if (!l) return "Lokacija još nije uzeta.";
    const km = vazdusnoKm(KRAGUJEVAC, l);
    return `📍 ${l.lat.toFixed(5)}, ${l.lon.toFixed(5)} (±${l.tacnost} m) · vazdušnom linijom od Kragujevca oko ${Math.round(km)} km (put se računa sam i ulazi u prevoz)`;
}
function vazdusnoKm(a, b) {
    const r = x => x * Math.PI / 180, R = 6371;
    const d = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lon - a.lon) / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(d));
}

// Korak 2: slike prostora (sve na jednom ekranu: dugmad, slike po stranicama, AI analiza sa pitanjima jedno po jedno)
// Korak 2 „Slike“ za garderober i projekat iz SketchUp-a (isti koraci svuda – pravilo korisnika 21.12.): slike prostora, nisu obavezne
function slikeProstora(p, lista, sta = "nameštaj") {
    const dodaj = async fajlovi => { for (const f of fajlovi) if (f.type.startsWith("image/")) await slike.dodaj(p.id, await smanji(f)); await projekti.sacuvaj(p); prikazi(); };
    const kamera = h("input", { type: "file", accept: "image/*", capture: "environment", onchange: e => dodaj([...e.target.files]) });
    const galerija = h("input", { type: "file", accept: "image/*", multiple: true, onchange: e => dodaj([...e.target.files]) });
    const slika = s => h("div", { class: "slika" },
        h("img", { src: URL.createObjectURL(s.blob), alt: "", onclick: () => otvoriList("Slika", h("img", { src: URL.createObjectURL(s.blob), alt: "", style: "width:100%;border-radius:10px" })) }),
        h("button", { "aria-label": "Obriši sliku", onclick: async () => { await slike.obrisi(s.id); prikazi(); } }, "✕"));
    return h("div", {},
        h("div", { class: "red" }, h("label", { class: "dugme glavno rasiri" }, "📷 Slikaj", kamera), h("label", { class: "dugme" }, "🖼 Galerija", galerija)),
        lista.length ? stranice(lista, SIROKO.matches ? 8 : 4, slika, "slike-traka")
            : h("p", { class: "opis" }, `Slikajte prostor gde ide ${sta}: ceo zid sa podom i plafonom, uglove, prozor, stub, utičnice i radijator. Slike nisu obavezne – možete odmah na „Dalje ›“.`));
}
function korakSlike(p, lista) {
    const dodaj = async fajlovi => {
        for (const f of fajlovi) { if (f.type.startsWith("image/")) await slike.dodaj(p.id, await smanji(f)); }
        await projekti.sacuvaj(p);
        prikazi();
    };
    const kamera = h("input", { type: "file", accept: "image/*", capture: "environment", onchange: e => dodaj([...e.target.files]) });
    const galerija = h("input", { type: "file", accept: "image/*", multiple: true, onchange: e => dodaj([...e.target.files]) });
    const saveti = () => otvoriList("Šta slikati",
        h("ul", { class: "saveti" },
            h("li", {}, "Ceo zid gde ide kuhinja, sa podom i plafonom."),
            h("li", {}, "Levi i desni ugao, i prozor ako postoji."),
            h("li", {}, "Priključke izbliza: vodu, odvod, utičnice, izvod za aspirator."),
            h("li", {}, "Ako postoji stara kuhinja: sudoperu, šporet i frižider.")));
    const slika = s => h("div", { class: "slika" },
        h("img", { src: URL.createObjectURL(s.blob), alt: "", onclick: () => otvoriList("Slika", h("img", { src: URL.createObjectURL(s.blob), alt: "", style: "width:100%;border-radius:10px" })) }),
        h("button", { "aria-label": "Obriši sliku", onclick: async () => { await slike.obrisi(s.id); prikazi(); } }, "✕"));
    return h("div", {},
        h("div", { class: "red" },
            h("label", { class: "dugme glavno rasiri" }, "📷 Slikaj", kamera),
            h("label", { class: "dugme" }, "🖼 Galerija", galerija),
            h("button", { onclick: saveti, "aria-label": "Šta slikati" }, "ℹ")),
        trakaMerenja(p),
        // u prozoru SketchUp-a: prostor (zidovi, prozori, natpisi instalacija) iz aktivnog modela umesto slika
        window.sketchup && window.sketchup.analiziraj_prostor ? h("div", { class: "red analiza-prostora" },
            h("button", { class: p.prostor ? "" : "glavno", style: "flex:1", onclick: e => { e.currentTarget.disabled = true; poruka("📐 Analiziram prostor iz SketchUp modela…"); try { window.sketchup.analiziraj_prostor(p.id); } catch (er) { poruka("SketchUp: " + er.message); } } },
                p.prostor ? "📐 Ponovo analiziraj prostor iz SketchUp modela" : "📐 Analiziraj prostor iz SketchUp modela")) : null,
        p.prostor ? h("p", { class: "opis" }, `📐 Prostor iz SketchUp-a: ${Object.keys(p.prostor.zidovi || {}).length} zida, visina ${Math.round((p.prostor.visina || 0) * 10)}mm` + (Object.values(p.prostor.zidovi || {}).some(z => (z.otvori || []).length) ? ", sa otvorima" : "") + `, natpisa ${Object.values(p.prostor.zidovi || {}).reduce((a, z) => a + (z.oznake || []).length, 0)}. Dodirnite zidove za kuhinju.`) : null,
        lista.length ? stranice(lista, SIROKO.matches ? 8 : 4, slika, "slike-traka") : p.prostor ? null : h("p", { class: "opis" }, "Slikajte prostor u kome se radi kuhinja: prazan prostor ili staru kuhinju. ℹ – šta slikati."),
        lista.length || p.prostor || p.merenjeRucno ? izborZidova(p, () => prikaziDalje(p, lista.length)) : null);
}

// Brojač sekundi dok AI radi (da korisnik vidi da se nešto dešava): vraća funkciju za zaustavljanje
function brojac(el, tekst) {
    const start = Date.now(), staro = el.textContent;
    const crtaj = () => { const s = Math.round((Date.now() - start) / 1000); el.textContent = `${tekst}… ${s} s ${"◐◓◑◒"[s % 4]}`; };
    crtaj(); const t = setInterval(crtaj, 1000);
    return () => { clearInterval(t); if (el.tagName === "BUTTON") el.textContent = staro; };
}
// Izbor zidova za kuhinju (dodirom na tlocrt prostora): levi, čeoni, desni, prednji (gledano sa ulaza)
const ZIDOVI_PROSTORA = [["levi", "Levi zid"], ["ceoni", "Čeoni zid"], ["desni", "Desni zid"], ["prednji", "Zid iza vas"]];
// iz izabranih zidova: oblik i redosled zidova (A, B, C idu u krug, ugao na desnom kraju A)
function oblikIzZidova(z = []) {
    const red = ["levi", "ceoni", "desni", "prednji"];
    const izabr = red.filter(k => z.includes(k));
    if (izabr.length === 0) return null;
    if (izabr.length === 4) return { greska: "Kuhinja na sva četiri zida nije podržana – izaberite do tri zida." };
    if (izabr.length === 2 && (red.indexOf(izabr[1]) - red.indexOf(izabr[0])) === 2) return { greska: "Dvoredna kuhinja (dva naspramna zida) još nije podržana – izaberite susedne zidove." };
    // poređaj u krug tako da zidovi budu uzastopni (npr. prednji + levi → prednji, levi)
    let niz = izabr;
    for (let i = 0; i < 4; i++) { const r = red.slice(i).concat(red.slice(0, i)).filter(k => izabr.includes(k)); if (r.every((k, j) => j === 0 || (red.indexOf(k) - red.indexOf(r[j - 1]) + 4) % 4 === 1)) { niz = r; break; } }
    // položaj svakog zida u crtežu (gledano sa ulaza): levo, nazad (čeoni), desno; zid iza posmatrača se crta kao čeoni
    const ULOGA = { levi: "levo", ceoni: "nazad", desni: "desno", prednji: "nazad" };
    const uloge = niz.includes("prednji") ? null : niz.map(k => ULOGA[k]);
    return { oblik: niz.length === 1 ? "ravna" : niz.length === 2 ? "L" : "U", zidovi: niz, uloge, nazivi: niz.map(k => ZIDOVI_PROSTORA.find(([x]) => x === k)[1]) };
}
function izborZidova(p, posle) {
    const NS = "http://www.w3.org/2000/svg";
    const omot = h("div", { class: "karta izbor-zidova" });
    const crtaj = () => {
        const z = p.zidoviKuhinje || [];
        const o = oblikIzZidova(z);
        const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", "0 0 200 150"); s.setAttribute("class", "tlocrt");
        const el = (t, a, txt) => { const e = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); if (txt) e.textContent = txt; s.append(e); return e; };
        el("rect", { x: 40, y: 20, width: 120, height: 110, fill: "var(--karta2)", stroke: "none" });
        el("text", { x: 100, y: 80, "text-anchor": "middle", "font-size": 9, fill: "var(--mu)" }, "prostor (pogled odozgo)");
        el("text", { x: 100, y: 146, "text-anchor": "middle", "font-size": 8, fill: "var(--mu)" }, "▲ ulaz / vi stojite ovde");
        const zidovi = { levi: [40, 20, 40, 130], ceoni: [40, 20, 160, 20], desni: [160, 20, 160, 130], prednji: [40, 130, 160, 130] };
        for (const [k, [x1, y1, x2, y2]] of Object.entries(zidovi)) {
            const da = z.includes(k);
            if (da) {                                                     // elementi kuhinje uz zid
                const d = 14, r = k === "levi" ? [x1, y1, d, y2 - y1] : k === "desni" ? [x1 - d, y1, d, y2 - y1] : k === "ceoni" ? [x1, y1, x2 - x1, d] : [x1, y1 - d, x2 - x1, d];
                el("rect", { x: r[0], y: r[1], width: r[2], height: r[3], fill: "rgba(255,198,41,.45)" });
            }
            el("line", { x1, y1, x2, y2, stroke: da ? "#FFC629" : "#8792A6", "stroke-width": da ? 7 : 5, "stroke-linecap": "round" });
            const dodir = el("line", { x1, y1, x2, y2, stroke: "transparent", "stroke-width": 26, style: "cursor:pointer" });
            dodir.addEventListener("click", async () => {
                p.zidoviKuhinje = da ? z.filter(x => x !== k) : [...z, k];
                if (p.prostor && !imaUneteMere(p)) p.mere = null;                    // prostor iz SketchUp-a: mere se ponovo uzimaju iz crteža za izabrane zidove
                const n = oblikIzZidova(p.zidoviKuhinje);
                if (n && !n.greska) { p.planOpcije = { ...(p.planOpcije || {}), oblik: n.oblik }; if (!imaUneteMere(p)) p.mere = null; }
                await projekti.sacuvaj(p); crtaj(); if (posle) posle();
            });
            const tx = (x1 + x2) / 2 + (k === "levi" ? -22 : k === "desni" ? 22 : 0), ty = (y1 + y2) / 2 + (k === "ceoni" ? -6 : k === "prednji" ? 0 : 3);
            if (k !== "prednji") el("text", { x: tx, y: ty, "text-anchor": "middle", "font-size": 9, fill: da ? "var(--istak)" : "var(--mu)", "font-weight": da ? 700 : 400 }, ZIDOVI_PROSTORA.find(([x]) => x === k)[1].replace(" zid", ""));
        }
        omot.replaceChildren(h("div", { class: "listanje" }, h("b", { style: "font-size:.9rem" }, "Na kojim zidovima želite kuhinju?"),
                h("span", { class: "sitno" }, o ? (o.greska ? "" : o.oblik === "U" ? "П kuhinja" : o.oblik === "L" ? "L kuhinja" : "ravna") : "dodirnite zid")),
            ...bez(s, o && o.greska ? h("p", { class: "opis upozorenje", style: "margin:0" }, o.greska) : null));
    };
    crtaj();
    return omot;
}
// Pitanja sa ponuđenim odgovorima – jedno po jedno (odgovori se pamte u p.ai.odgovori i idu AI-ju za raspored)
function pitanjaJednoPoJedno(p, pitanja, posle) {
    const omot = h("div", { class: "karta" });
    let br = Math.max(0, pitanja.findIndex(q => !p.ai.odgovori[q.id]));
    const crtaj = () => {
        if (!pitanja.length) { omot.replaceChildren(); return; }
        const q = pitanja[Math.min(br, pitanja.length - 1)];
        const ostalo = pitanja.filter(x => !p.ai.odgovori[x.id]).length;
        omot.replaceChildren(...bez(
            h("p", { style: "margin:0 0 4px" }, "❓ " + q.pitanje + (p.ai.odgovori[q.id] ? " ✓" : "")),
            h("div", { class: "cipovi" }, (q.ponudjeni || []).map(o => h("button", { class: "cip" + (p.ai.odgovori[q.id] === o ? " aktivan" : ""),
                onclick: async () => { p.ai.odgovori[q.id] = o; p.ai.pitanjaTekst = { ...(p.ai.pitanjaTekst || {}), [q.id]: q.pitanje }; await projekti.sacuvaj(p);
                    if (br < pitanja.length - 1) br++; crtaj(); if (posle) posle(); } }, o))),
            pitanja.length > 1 ? h("div", { class: "strelice" },
                h("button", { disabled: br === 0, onclick: () => { br--; crtaj(); } }, "‹"),
                h("span", { class: "broj" }, `pitanje ${br + 1} od ${pitanja.length}` + (ostalo ? "" : " · sve odgovoreno ✓")),
                h("button", { disabled: br >= pitanja.length - 1, onclick: () => { br++; crtaj(); } }, "›")) : null));
    };
    crtaj();
    return omot;
}
window.mistProstorNacrtan = () => poruka("📐 Prostor je nacrtan u SketchUp-u (pored postojećeg crteža) i izabran.");
// 🧱 Prostor (21.12., po principu kuhinje): elementi na zidovima – stub, prozor, vrata, voda, struja, aspirator, radijator, LED.
// Dodaju se dugmetom, menjaju upisom (mm) ili prevlačenjem na crtežu zida; raspored ih zaobilazi. m: mere (cm), zidovi: [[kljuc, naziv, duzina]].
const TIPOVI_PROSTORA = [["stub", "🧱", "Stub"], ["prozor", "🪟", "Prozor"], ["vrata", "🚪", "Vrata"], ["voda", "💧", "Voda i odvod"], ["struja", "⚡", "Struja"], ["aspirator", "🌀", "Aspirator"], ["radijator", "♨️", "Radijator"], ["led", "💡", "LED dovod"]];
function elementiProstora(m) {
    const A = (o, k) => ({ get: () => o[k], set: v => { o[k] = v; } });
    const out = [], ik = t => (TIPOVI_PROSTORA.find(x => x[0] === t) || [])[1];
    ["stub", "stub2"].forEach((q, i) => { if (m[q + "Sirina"] > 0) out.push({ tip: "stub", el: q, ik: ik("stub"), naziv: i ? "Stub 2" : "Stub", zid: A(m, q + "Zid"), od: A(m, q + "Od"), sirina: m[q + "Sirina"],
        polja: [["Od levog kraja", A(m, q + "Od")], ["Širina", A(m, q + "Sirina")], ["Dubina", A(m, q + "Dubina")]], ukloni: () => { m[q + "Sirina"] = 0; } }); });
    ["", "2", "3"].forEach(sf => { const q = "prozor" + sf; if (m[q + "Sirina"] > 0 && (sf === "" || (Number(m.prozora) || 1) >= Number(sf))) out.push({ tip: "prozor", el: q, ik: ik("prozor"), naziv: "Prozor" + (sf ? " " + sf : ""), zid: A(m, q + "Zid"), od: A(m, q + "Od"), sirina: m[q + "Sirina"],
        polja: [["Od levog kraja", A(m, q + "Od")], ["Širina", A(m, q + "Sirina")], ["Visina", A(m, q + "Visina")], ["Parapet (od poda)", A(m, q + "Parapet")]], ukloni: () => { m[q + "Sirina"] = 0; m.prozora = ["3", "2", ""].filter(s => m["prozor" + s + "Sirina"] > 0).map(s => s === "" ? 1 : Number(s))[0] || 0; } }); });
    (m.vrata || []).forEach((v, i) => v && out.push({ tip: "vrata", el: "vrata:" + i, ik: ik("vrata"), naziv: "Vrata" + (i ? " " + (i + 1) : ""), zid: A(v, "zid"), od: A(v, "od"), sirina: v.sirina,
        polja: [["Od levog kraja", A(v, "od")], ["Širina (sa štokom)", A(v, "sirina")], ["Visina", A(v, "visina")]], ukloni: () => { m.vrata.splice(i, 1); } }));
    (m.radijatori || []).forEach((v, i) => v && out.push({ tip: "radijator", el: "radijator:" + i, ik: ik("radijator"), naziv: "Radijator" + (i ? " " + (i + 1) : ""), zid: A(v, "zid"), od: A(v, "od"), sirina: v.sirina,
        polja: [["Od levog kraja", A(v, "od")], ["Širina", A(v, "sirina")], ["Visina", A(v, "visina")], ["Od poda", A(v, "odPoda")]], ukloni: () => { m.radijatori.splice(i, 1); } }));
    if (m.voda != null) out.push({ tip: "voda", el: "voda", ik: ik("voda"), naziv: "Voda i odvod", zid: A(m, "vodaZid"), od: A(m, "voda"), polja: [["Od levog kraja", A(m, "voda")], ["Visina vode", A(m, "vodaVisina")], ["Visina odvoda", A(m, "odvodVisina")]], ukloni: () => { m.voda = null; } });
    if (m.struja != null) out.push({ tip: "struja", el: "struja", ik: ik("struja"), naziv: "Struja (ploča)", zid: A(m, "strujaZid"), od: A(m, "struja"), polja: [["Od levog kraja", A(m, "struja")], ["Visina", A(m, "strujaVisina")]], ukloni: () => { m.struja = null; } });
    if (m.aspirator != null) out.push({ tip: "aspirator", el: "aspirator", ik: ik("aspirator"), naziv: "Izvod za aspirator", zid: A(m, "aspiratorZid"), od: A(m, "aspirator"), polja: [["Od levog kraja", A(m, "aspirator")], ["Visina (prazno = pri vrhu)", A(m, "aspiratorVisina")]], ukloni: () => { m.aspirator = null; } });
    if (m.led && m.led !== "nema" && m.ledOd != null) out.push({ tip: "led", el: "led", ik: ik("led"), naziv: "LED dovod", zid: A(m, "ledZid"), od: A(m, "ledOd"), polja: [["Od levog kraja", A(m, "ledOd")]], ukloni: () => { m.led = "nema"; m.ledOd = null; } });
    return out;
}
function dodajUProstor(m, tip, zid, duz, H, kraj = "levo") {
    const sr = v => Math.max(0, Math.round(v));
    if (tip === "stub") { const q = !(m.stubSirina > 0) ? "stub" : !(m.stub2Sirina > 0) ? "stub2" : null; if (!q) return "Najviše 2 stuba."; Object.assign(m, { [q + "Zid"]: zid, [q + "Od"]: sr(duz / 2 - 20), [q + "Sirina"]: 40, [q + "Dubina"]: 20 }); }
    else if (tip === "prozor") { const sf = ["", "2", "3"].find(s => !(m["prozor" + s + "Sirina"] > 0) || (s !== "" && (Number(m.prozora) || 1) < Number(s))); if (sf == null) return "Najviše 3 prozora.";
        const q = "prozor" + sf; Object.assign(m, { [q + "Zid"]: zid, [q + "Od"]: sr(duz / 2 - 60), [q + "Sirina"]: 120, [q + "Visina"]: 140, [q + "Parapet"]: 90 }); m.prozora = Math.max(Number(m.prozora) || 0, sf === "" ? 1 : Number(sf)); }
    else if (tip === "vrata") (m.vrata = m.vrata || []).push({ zid, od: kraj === "levo" ? 5 : kraj === "desno" ? sr(duz - 95) : sr(duz / 2 - 45), sirina: 90, visina: Math.min(205, H - 5) });   // vrata na slobodnom kraju zida (ne u uglu)
    else if (tip === "radijator") (m.radijatori = m.radijatori || []).push({ zid, od: sr(duz / 2 - 40), sirina: 80, visina: 60, odPoda: 15 });
    else if (tip === "voda") Object.assign(m, { voda: sr(duz / 2), vodaZid: zid, vodaVisina: 55 });
    else if (tip === "struja") Object.assign(m, { struja: sr(duz / 3), strujaZid: zid, strujaVisina: 60 });
    else if (tip === "aspirator") Object.assign(m, { aspirator: sr(duz / 3), aspiratorZid: zid });
    else if (tip === "led") Object.assign(m, { led: m.led && m.led !== "nema" ? m.led : "bez", ledOd: sr(duz / 2), ledZid: zid });
    return null;
}
// tipovi: koji elementi se nude (garderober nema vodu, aspirator i LED); posle(): sačuvaj i ponovo nacrtaj
function urediProstor(m, zidovi, posle, tipovi = TIPOVI_PROSTORA.map(t => t[0])) {
    const st = urediProstor.stanje || (urediProstor.stanje = { zid: "A", otvoren: null });
    if (!zidovi.some(([k]) => k === st.zid)) st.zid = zidovi[0][0];
    const duzZida = k => (zidovi.find(([q]) => q === k) || zidovi[0])[2] || 300, imeZida = k => (zidovi.find(([q]) => q === k) || zidovi[0])[1];
    const lista = elementiProstora(m).filter(e => tipovi.includes(e.tip));
    const natpis = h("p", { class: "sitno pr-natpis" }, "👆 Prevucite element na crtežu levo-desno da ga pomerite, ili ga dodirnite u listi i upišite mere.");
    const s = crtajProstor({ ...m, oblik: zidovi.length > 2 ? "U" : zidovi.length > 1 ? "L" : "ravna", nazivi: m.nazivi || zidovi.map(z => z[1]) });
    s.classList.add("pr-crtez");
    s.addEventListener("pointerdown", e => {
        const t = e.target.closest("[data-el]"), a = t && lista.find(x => x.el === t.getAttribute("data-el")); if (!a) return;
        e.preventDefault(); st.otvoren = a.el;
        const S = Number(s.getAttribute("data-s")) || 1.15, inv = s.getScreenCTM().inverse(), px = ev => { const p = s.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(inv).x; };
        const x0 = px(e), od0 = Number(a.od.get()) || 0, max = Math.max(0, duzZida(a.zid.get() || "A") - (a.sirina || 0));
        let nov = od0;
        const mv = ev => { nov = Math.min(max, Math.max(0, Math.round((od0 + (px(ev) - x0) / S) * 2) / 2)); t.setAttribute("transform", `translate(${((nov - od0) * S).toFixed(1)},0)`); natpis.textContent = `${a.ik} ${a.naziv}: od levog kraja ${Math.round(nov * 10)} mm`; };
        const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); if (Math.abs(nov - od0) > 0.01) a.od.set(nov); posle(Math.abs(nov - od0) > 0.01); };
        window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
    });
    const polje = (naslov, acc) => h("label", { class: "polje jedinica" }, naslov, h("input", { type: "number", inputmode: "numeric", value: acc.get() == null ? "" : Math.round(acc.get() * 10),
        onchange: e => { acc.set(e.target.value === "" ? null : Number(e.target.value) / 10); posle(true); } }), h("span", {}, "mm"));
    const red = a => {
        const otv = st.otvoren === a.el, z = a.zid.get() || "A", od = Number(a.od.get()) || 0;
        const van = od + (a.sirina || 0) > duzZida(z) + 0.05, iz = zidovi.findIndex(([k]) => k === z);
        const uUglu = a.tip === "vrata" && zidovi.length > 1 && ((iz < zidovi.length - 1 && od + (a.sirina || 0) > duzZida(z) - 60) || (iz > 0 && od < 60));   // vrata u uglu: korpusi ugla ne mogu tu
        return h("div", { class: "pr-red" + (otv ? " otvoren" : "") },
            h("button", { class: "pr-naslov", onclick: () => { st.otvoren = otv ? null : a.el; posle(false); } }, h("span", { class: "pr-ik" }, a.ik),
                h("b", {}, a.naziv), h("span", { class: "sitno" }, (zidovi.length > 1 ? imeZida(z) + " · " : "") + `od ${Math.round(od * 10)} mm` + (a.sirina ? ` · ${Math.round(a.sirina * 10)} mm` : "") + (van ? " · ⚠ izlazi van zida" : "") + (uUglu ? " · ⚠ u uglu kuhinje – pomerite vrata ili promenite oblik" : "")), h("span", { class: "rg-strelica" }, otv ? "▾" : "›")),
            otv ? h("div", { class: "pr-telo" },
                zidovi.length > 1 ? h("div", { class: "cipovi" }, ...zidovi.map(([k, n]) => h("button", { class: "cip" + (z === k ? " aktivan" : ""), onclick: () => { a.zid.set(k); posle(true); } }, n))) : null,
                h("div", { class: "dve" }, ...a.polja.map(([n, acc]) => polje(n, acc))),
                h("button", { class: "rg-dugme", onclick: () => { a.ukloni(); st.otvoren = null; posle(true); } }, "🗑 Ukloni")) : null);
    };
    return h("div", { class: "pr-urednik" },
        h("div", { class: "crtez rasiri" }, s), natpis,
        h("div", { class: "pr-dodaj" }, h("span", { class: "sitno" }, "Dodaj" + (zidovi.length > 1 ? " na:" : ":")),
            zidovi.length > 1 ? h("div", { class: "cipovi" }, ...zidovi.map(([k, n]) => h("button", { class: "cip" + (st.zid === k ? " aktivan" : ""), onclick: () => { st.zid = k; posle(false); } }, n))) : null,
            h("div", { class: "cipovi" }, ...TIPOVI_PROSTORA.filter(([t]) => tipovi.includes(t)).map(([t, ik, n]) => h("button", { class: "cip", onclick: () => {
                const iz = zidovi.findIndex(([k]) => k === st.zid), g = dodajUProstor(m, t, st.zid, duzZida(st.zid), m.visina || 260, iz === 0 ? "levo" : iz === zidovi.length - 1 ? "desno" : "sredina"); if (g) { poruka(g); return; }
                st.otvoren = (elementiProstora(m).filter(e => e.tip === t).pop() || {}).el; posle(true); } }, ik + " " + n)))),
        lista.length ? h("div", { class: "pr-lista" }, ...lista.map(red)) : h("p", { class: "opis" }, "Na zidovima još nema elemenata."));
}
// ===== 📐 MIST Merenje (v2.1): merenje stana stoji kod kupca (k.merenjeStana; projekat bez kupca ga nosi sam), projekat iz njega bira svoje zidove (p.merenje) i dobija mere (p.mere) =====
// projekat bez kupca nosi merenje sam; kad dobije kupca, merenje se preseli kod kupca (ako kupac već nema svoje)
async function nosilacMerenja(p) {
    if (p.vrsta === "kupac") return p;
    const k = p.kupacId && await projekti.uzmi(p.kupacId); if (!k) return p;
    if (p.merenjeStana && !k.merenjeStana) { k.merenjeStana = p.merenjeStana; await projekti.sacuvaj(k); delete p.merenjeStana; await projekti.sacuvaj(p); }
    return k;
}
const opisMerenja = me => { const z = me.zapis; return `${z.redosled_zidova ? z.redosled_zidova.length : Object.keys(z.zidovi).length} zid(a) · ${z.elementi.length} elemenata · revizija ${z.revizija || 0}${z.datum ? " · " + z.datum.split("-").reverse().join(".") + "." : ""}`; };
const sviZidovi = z => (z.redosled_zidova || Object.keys(z.zidovi)).filter(k => z.zidovi[k]);
const crtezZida = (z, k, o) => h("div", { class: "crtez" }, crtajZidMerenja(z, k, o));
// kod drugog merenja (drugi prostor ili starija revizija) prvo se pokaže šta je sada, a šta stiže
function pitajZamenuMerenja(staro, novo) {
    return new Promise(ok => {
        const kraj = v => { l.zatvori = null; l.remove(); ok(v); }, prvi = z => crtezZida(z, sviZidovi(z)[0]);
        const l = otvoriList("📐 Zameniti merenje?", h("p", { class: "opis" }, staro.zapis.id === novo.zapis.id ? "Fajl je starija revizija istog merenja." : "Kod kupca već stoji merenje drugog prostora. Jedno merenje važi za ceo stan."),
            h("div", { class: "dve" }, h("div", {}, h("b", {}, "Sada"), prvi(staro.zapis), h("p", { class: "sitno" }, opisMerenja(staro))), h("div", {}, h("b", {}, "Novo"), prvi(novo.zapis), h("p", { class: "sitno" }, opisMerenja(novo)))),
            h("div", { class: "red" }, h("button", { onclick: () => kraj(false) }, "Zadrži staro"), h("button", { class: "glavno", onclick: () => kraj(true) }, "Zameni novim")));
        l.zatvori = () => ok(false);
    });
}
// tekst zapisa → kupac; vraća kupca (ili null kad je korisnik odustao)
async function primiMerenje(p, tekst, izvor) {
    const zapis = Mer.izTeksta(tekst), k = await nosilacMerenja(p), slikeZ = zapis.slike || {};
    delete zapis.slike;
    const nov = { zapis, slike: slikeZ, izvor, ucitano: new Date().toISOString(), odgovori: {} }, st = k.merenjeStana;
    if (st && (st.zapis.id !== zapis.id || (zapis.revizija || 0) < (st.zapis.revizija || 0)) && !await pitajZamenuMerenja(st, nov)) return null;
    if (st && st.zapis.id === zapis.id) { nov.odgovori = st.odgovori || {}; if (!Object.keys(slikeZ).length) nov.slike = st.slike || {}; }   // iz SketchUp-a stiže bez slika: ranije ostaju
    k.merenjeStana = nov; await projekti.sacuvaj(k);
    return k;
}
const naKrajuMerenja = async (p, k) => { if (!k) return; poruka("📐 Merenje je učitano: " + opisMerenja(k.merenjeStana)); if (p.vrsta === "kupac") { await prikazi(); otvoriMerenje(k); return; }
    const raz = promenaMerenja(p, k); if (raz && !raz.length) { await prikazi(); poruka("📐 Merenje je učitano. Na zidovima ovog projekta nema promena."); return; }
    if (raz) { pitanoZaPromenu.add(`${p.id}:${k.merenjeStana.zapis.revizija || 0}`); await prikazi(); await otvoriPromenu(p, k); } else otvoriIzborMerenja(p, k); };
// ===== 📐 Merenje u aplikaciji (korak 8): nepromenjena strana iz MIST Merenja (merenje/index.html) preko celog ekrana; laser joj šalje mere, a posao se čuva kod kupca =====
const RADNO = id => "mist_rad_" + id;                                                // nedovršeno merenje na ovom uređaju, dok se ne sačuva kod kupca
async function otvoriMerac(p) {
    const k = await nosilacMerenja(p), me = k.merenjeStana;
    if (window.sketchup && window.sketchup.mist_merenje_otvori) { window.sketchup.mist_merenje_otvori(me && me.zapis.merenje ? JSON.stringify({ ...me.zapis, slike: me.slike || {} }) : ""); return; }   // u SketchUp-u: sam dodatak MIST Merenje
    const rad = localStorage.getItem(RADNO(k.id)), stanje = rad || (me && me.zapis.merenje ? JSON.stringify(me.zapis.merenje) : null);
    if (!stanje && me && !confirm("Merenje kod kupca nema sačuvan posao za dalje merenje, pa počinje novo. Nastaviti?")) return;
    try { if (stanje) localStorage.setItem("mist_merenje", stanje); else localStorage.removeItem("mist_merenje"); localStorage.setItem("mist_foto", JSON.stringify((me && me.slike) || {})); } catch (e) { localStorage.removeItem("mist_foto"); }
    const okvir = h("iframe", { src: "merenje/index.html", title: "MIST Merenje", class: "merac-okvir" }), l = otvoriList("📐 " + (k.naziv || "Merenje"), okvir), vrh = l.querySelector(".list-vrh"), zatvori = vrh.querySelector("button");
    l.classList.add("merac"); zatvori.textContent = "✕ Zatvori";
    const M = () => okvir.contentWindow && okvir.contentWindow.MIST, prethodni = naMeru(mm => { if (!l.isConnected) { naMeru(prethodni); return; } const m = M(); if (m) m.laser(mm + "mm"); });
    const zapamti = () => { try { const m = M(); if (!m) return; const s = JSON.stringify(m._.S()); if (s !== zapamti.s) { zapamti.s = s; if (zapamti.poc) localStorage.setItem(RADNO(k.id), s); zapamti.poc = true; } } catch (e) { if (!zapamti.greska) { zapamti.greska = true; poruka("⚠ Uređaj nema mesta za čuvanje. Sačuvajte mere kod kupca."); } } };
    const sat = setInterval(() => { if (!l.isConnected) { clearInterval(sat); return; } zapamti(); }, 1500);
    okvir.addEventListener("load", () => setTimeout(() => { const m = M(); if (m && !m._.S().klijent && k.naziv) m._.S().klijent = k.naziv; const u = m && [...okvir.contentWindow.document.querySelectorAll("input")].find(x => x.placeholder === "Ime klijenta" && !x.value); if (u && k.naziv) { u.value = k.naziv; u.dispatchEvent(new okvir.contentWindow.Event("input", { bubbles: true })); u.dispatchEvent(new okvir.contentWindow.Event("change", { bubbles: true })); } }, 50));
    // „Sačuvaj fajl“ same strane daje ceo zapis sa slikama; ovde se umesto u Preuzimanja uzima u aplikaciju
    const uzmiZapis = () => { const w = okvir.contentWindow, d = w.document, pravi = w.URL.createObjectURL, klik = w.HTMLAnchorElement.prototype.click, b = d.createElement("button"); let blob = null;
        b.setAttribute("data-a", "izvoz"); b.hidden = true; w.URL.createObjectURL = x => { blob = x; return "#"; }; w.HTMLAnchorElement.prototype.click = () => {}; d.body.append(b);
        try { b.click(); } finally { w.URL.createObjectURL = pravi; w.HTMLAnchorElement.prototype.click = klik; b.remove(); }
        if (!blob) throw new Error("merenje se ne javlja"); return blob.text(); };
    const sacuvaj = h("button", { class: "glavno", onclick: async e => { const b = e.currentTarget; b.disabled = true;
        try { const novi = await primiMerenje(p, await uzmiZapis(), laserUSketchupu() ? "SketchUp" : "aplikacija"); if (novi) { localStorage.removeItem(RADNO(k.id)); clearInterval(sat); naMeru(prethodni); l.zatvori = null; l.remove(); await naKrajuMerenja(p, novi); return; } } catch (er) { poruka("Merenje nije sačuvano: " + er.message); }
        b.disabled = false; } }, "💾 Sačuvaj");
    const laser = imaLaser() ? h("button", { onclick: async e => { const b = e.currentTarget; try { b.textContent = "📡 …"; b.textContent = "📡 " + await ukljuciLaser(); } catch (er) { b.textContent = "📡 Laser"; if (er.name !== "NotFoundError") poruka("Laser: " + er.message); } } }, laserPovezan() ? "📡 povezan" : "📡 Laser") : null;
    zatvori.before(...bez(laser, sacuvaj));
    if (laser && !laserUSketchupu()) poznatLaser(t => poruka(t)).then(ime => { if (ime) laser.textContent = "📡 " + ime; }).catch(e => { if (e.name !== "NotFoundError") console.warn("laser", e.message); });   // ranije korišćen laser: bez traženja dugmeta
    l.zatvori = () => { zapamti(); clearInterval(sat); naMeru(prethodni); if (localStorage.getItem(RADNO(k.id))) { poruka("Merenje je ostalo na ovom uređaju. Nastavite ga dugmetom „Nastavi merenje“."); prikazi(); } };
    if (rad) poruka("Nastavlja se merenje započeto na ovom uređaju.");
}
const dugmadMerenja = (p, ima) => bez(
    h("button", { class: ima ? "" : "glavno", onclick: () => otvoriMerac(p).catch(e => { console.error(e); poruka("Merenje nije otvoreno: " + e.message); }) }, [p.id, p.kupacId].some(id => id && localStorage.getItem(RADNO(id))) ? "📐 Nastavi merenje" : ima ? "📐 Dopuni merenje" : "📐 Izmeri ovde"),
    h("label", { class: "dugme" + (ima ? "" : " glavno") }, ima ? "📂 Učitaj novije" : "📂 Učitaj merenje (fajl)", h("input", { type: "file", accept: ".json,application/json", onchange: async e => {
        const f = e.target.files[0]; e.target.value = ""; if (!f) return;
        try { await naKrajuMerenja(p, await primiMerenje(p, await f.text(), "fajl")); } catch (er) { poruka("Merenje nije učitano: " + er.message); } } })),
    window.sketchup && window.sketchup.mist_merenje ? h("button", { class: ima ? "" : "glavno", onclick: () => { cekaMerenje = p; poruka("📐 Čitam merenje iz SketchUp modela…"); window.sketchup.mist_merenje(String(p.id)); } }, ima ? "⬇ Novije iz SketchUp-a" : "⬇ Uzmi merenje iz SketchUp-a") : null);
let cekaMerenje = null;
window.mistMerenjeIzSketchupa = async (tekst, id) => {
    try {
        const p = cekaMerenje && String(cekaMerenje.id) === String(id) ? cekaMerenje : await projekti.uzmi(id); cekaMerenje = null; if (!p) return;
        if (!tekst) { poruka("U ovom SketchUp modelu nema MIST merenja. Otvorite MIST Merenje i kliknite „Nacrtaj u SketchUp-u“."); return; }
        await naKrajuMerenja(p, await primiMerenje(p, tekst, "SketchUp"));
    } catch (e) { poruka("Merenje nije učitano: " + e.message); }
};
const nepotvrdjenoTekst = (z, zidovi) => { const l = [...zidovi.map(k => z.zidovi[k]).filter(x => !x.potvrdjeno).map(x => "ceo zid " + x.sifra.slice(4)), ...Mer.naZidovima(z, zidovi).filter(e => !e.potvrdjeno).map(e => `${e.ime} (${e.oznaka}, zid ${e.zid})`)];
    return l.length ? h("p", { class: "opis upozorenje" }, `⚠ Nije potvrđeno u merenju: ${l.join(", ")}. Na crtežu je isprekidano.`) : h("p", { class: "opis" }, "✓ Sve mere na ovim zidovima su potvrđene."); };
// projekti kupca napravljeni po ovom merenju i šta je u svakom promenjeno (odluka 8)
function projektiMerenja(k) {
    const el = h("div");
    (async () => { const z = k.merenjeStana.zapis, l = (k.vrsta === "kupac" ? await stavkeKupca(k.id) : [k]).filter(x => x.merenje && x.merenje.id === z.id && x.merenje.osnova); if (!l.length) return;
        el.append(h("section", { class: "karta" }, h("b", {}, "Projekti po ovom merenju"), ...l.map(x => { const raz = promenaMerenja(x, k), n = raz ? raz.length : 0;
            return h("div", { class: "red", style: "align-items:center" }, h("span", { style: "flex:1" }, `${x.naziv || "projekat"} (zid ${x.merenje.zidovi.join(", ")}) – ${n ? `${n === 1 ? "1 promena" : "promena: " + n}${x.merenje.zadrzano === (z.revizija || 0) ? ", zadržane stare mere" : ""}` : "✓ mere su iste"}`), n ? h("button", { class: "glavno", onclick: async () => { const p = await projekti.uzmi(x.id); pitanoZaPromenu.add(`${p.id}:${z.revizija || 0}`); location.hash = `#/p/${p.id}/raspored`; await new Promise(r => setTimeout(r, 600)); otvoriPromenu(p, k); } }, "Pogledaj izmene ›") : null); }))); })().catch(e => console.error(e));
    return el;
}
// pregled celog merenja kod kupca
function otvoriMerenje(k) {
    const me = k.merenjeStana, z = me.zapis;
    otvoriList("📐 Merenje – " + (k.naziv || "kupac"), h("p", { class: "opis" }, opisMerenja(me) + ` · učitano ${datum(me.ucitano)} (${me.izvor})`), nepotvrdjenoTekst(z, sviZidovi(z)), projektiMerenja(k),
        ...sviZidovi(z).map(q => h("div", {}, crtezZida(z, q), me.slike && me.slike[q] ? h("img", { src: me.slike[q], alt: "Slika zida " + q, style: "width:100%;border-radius:10px" }) : null)),
        h("p", { class: "sitno" }, "Mere se ispravljaju u MIST Merenju, pa se merenje ponovo učita."),
        h("button", { class: "opasno", onclick: async () => { if (!confirm("Ukloniti merenje kod ovog kupca? Projekti zadržavaju mere koje su već preuzeli.")) return; delete k.merenjeStana; await projekti.sacuvaj(k); document.querySelectorAll(".list").forEach(l => l.remove()); prikazi(); } }, "🗑 Ukloni merenje"));
}
const karticaMerenja = k => h("section", { class: "karta" }, h("h2", {}, "📐 Merenje prostora"),
    h("p", { class: "opis" }, k.merenjeStana ? opisMerenja(k.merenjeStana) + `. Učitano ${datum(k.merenjeStana.ucitano)} (${k.merenjeStana.izvor}).` : "Jedno merenje važi za ceo stan. Svaki projekat iz njega bira svoje zidove."),
    h("div", { class: "red" }, ...bez(k.merenjeStana ? h("button", { class: "glavno", onclick: () => otvoriMerenje(k) }, "👁 Pregled") : null), ...dugmadMerenja(k, !!k.merenjeStana)));
// izbor zidova za projekat + pitanja na koja merenje ne odgovara (priključak ploče, voda / odvod, LED)
function otvoriIzborMerenja(p, k) {
    if (drugaVrsta(p)) return otvoriIzborDrugo(p, k);
    const me = k.merenjeStana, z = me.zapis, pm = p.merenje && p.merenje.id === z.id ? p.merenje : null, telo = h("div");
    let zidovi = (pm ? pm.zidovi : z.kuhinjski_zidovi).filter(q => z.zidovi[q]);
    const odg = { ...(me.odgovori || {}), ...(pm ? pm.odgovori : {}) };
    const crtaj = () => {
        const r = Mer.nizZidova(z, zidovi), niz = r.niz || [], q = Mer.pitanjaMerenja(z, niz, odg);
        const izb = (naslov, kl, op, slika = kl) => h("section", { class: "karta" }, h("b", {}, (odg[kl] ? "✓ " : "❓ ") + naslov), h("div", { class: "cipovi" }, ...op.map(([v, t]) => h("button", { class: "cip" + (odg[kl] === v ? " aktivan" : ""), onclick: () => { odg[kl] = v; crtaj(); } }, ilu(slika, v, { oblik: "ravna" }), t))));
        const naZidu = (naslov, l, izabran, naIzbor, dodatno = null) => h("section", { class: "karta" }, h("b", {}, naslov), h("p", { class: "opis" }, "Dodirnite na crtežu:"),
            ...[...new Set(l.map(e => e.zid))].map(w => crtezZida(z, w, { biraj: l.map(e => e.sifra), izabran, naIzbor })), dodatno);
        const oz = s => (z.elementi.find(e => e.sifra === s) || {}).oznaka;
        const biraVodu = q.vode.length > 1 ? naZidu(q.fali.includes("voda") ? (odg.odvod && q.vode.some(e => e.sifra === odg.odvod) ? "❓ Koji okvir je voda?" : "❓ Koji okvir je odvod?") : `✓ Odvod je ${oz(odg.odvod)}, voda je ${oz(odg.voda)}`, q.vode, { ...(odg.voda ? { [odg.voda]: "voda" } : {}), ...(odg.odvod ? { [odg.odvod]: "odvod" } : {}) }, s => {
            if (q.vode.length === 2) { odg.odvod = s; odg.voda = q.vode.find(e => e.sifra !== s).sifra; }
            else if (q.fali.includes("voda") && odg.odvod && q.vode.some(e => e.sifra === odg.odvod) && s !== odg.odvod) odg.voda = s;
            else { odg.odvod = s; odg.voda = null; }
            crtaj(); }) : null;
        const tro = q.struje.find(e => e.tip === "trofazna");
        const biraPlocu = q.struje.length ? naZidu(q.fali.includes("ploca") ? "❓ Koji priključak je za ploču i rernu?" + (tro ? ` (predlog: ${tro.oznaka}, trofazna)` : "") : odg.ploca === "ne" ? "✓ Priključak za ploču: ne znam" : `✓ Ploča i rerna su na ${oz(odg.ploca)}`, q.struje, odg.ploca && odg.ploca !== "ne" ? { [odg.ploca]: "ploča" } : {}, s => { odg.ploca = s; crtaj(); },
            h("button", { class: "cip" + (odg.ploca === "ne" ? " aktivan" : ""), onclick: () => { odg.ploca = "ne"; crtaj(); } }, "Nema ga na crtežu / ne znam")) : null;
        const bezPl = (q.bezPlocica || []).map(w => izb(`Zid ${w} nema pločica. Šta ide između radne ploče i visećih?`, "bez" + w, [["obloga", "Obloga od iverice"], ["nista", "Ništa, goli zid"], ["plocice", "Biće pločice"]], "bezPlocica"));
        const up = niz.length ? Mer.uMere(z, niz, odg).upozorenja : [];
        telo.replaceChildren(...bez(h("section", { class: "karta" }, h("b", {}, "Na kojim zidovima je ovaj projekat?"),
                h("div", { class: "cipovi", style: "margin-top:6px" }, ...sviZidovi(z).map(w => h("button", { class: "cip" + (zidovi.includes(w) ? " aktivan" : ""), onclick: () => { zidovi = zidovi.includes(w) ? zidovi.filter(x => x !== w) : [...zidovi, w]; crtaj(); } }, `Zid ${w} · ${Math.round(z.zidovi[w].slobodna_sirina)} mm`))),
                r.greska ? h("p", { class: "opis upozorenje" }, "⚠ " + r.greska) : nepotvrdjenoTekst(z, niz), ...niz.map(w => crtezZida(z, w))),
            ...(niz.length ? bez(biraVodu, biraPlocu, izb("Kakva je struja za ploču?", "strujaFaza", [["mono", "Monofazna 230 V"], ["tro", "Trofazna 400 V"], ["ne", "Ne znam"]]),
                q.led.length ? izb("LED dovod: da li je na prekidaču?", "led", [["prekidac", "Ima prekidač"], ["bez", "Nema prekidač"]]) : null,
                ...bezPl,
                up.length ? h("section", { class: "karta" }, h("b", {}, "⚠ Imajte u vidu"), h("ul", { class: "saveti" }, ...up.map(t => h("li", {}, t)))) : null) : []),
            h("button", { class: "glavno rasiri", onclick: async () => {
                if (r.greska) { poruka(r.greska); return; }
                if (q.fali.length) { poruka("Još jedno pitanje: " + ({ voda: "šta je voda, a šta odvod", ploca: "koji priključak je za ploču", strujaFaza: "kakva je struja", led: "da li LED ima prekidač" }[q.fali[0]] || "šta ide na zid " + q.fali[0].slice(3) + " bez pločica") + "."); return; }
                if (pm && promenaMerenja(p, k) && String(niz) === String(pm.zidovi) && p.mere && p.mere.potvrdjeno) { k.merenjeStana.odgovori = { voda: odg.voda || null, odvod: odg.odvod || null }; if (k !== p) await projekti.sacuvaj(k); await otvoriPromenu(p, k, niz, odg); return; }   // nova revizija: prvo spisak promena
                await primeniMerenje(p, k, niz, odg);
            } }, "✓ Koristi ove mere u projektu")));
    };
    crtaj(); otvoriList("📐 Mere iz merenja – " + (p.naziv || "projekat"), telo);
}
function upisiMerenje(p, z, niz, odg) {                                         // mere iz merenja → p.mere, p.merenje (bez čuvanja)
    const r = Mer.uMere(z, niz, odg), unete = imaUneteMere(p), m = p.mere || (p.mere = pocetneMere(p));
    if (m.radnaVisina != null && m.radnaVisina === m.plocice) m.radnaVisina = null;   // visina radne je pratila stare pločice: predlaže se nova
    p.zidoviKuhinje = Mer.ulogeZidova(z, niz);
    const o = oblikIzZidova(p.zidoviKuhinje);
    Object.assign(m, r.mere, { nazivi: o.nazivi, uloge: o.uloge, procena: false, stubAi: false, strujaFazaAi: null, potvrdjeno: false, korak: unete ? 99 : 0, potvrdjeneMere: [...new Set([...(m.potvrdjeneMere || []), ...Mer.IZ_MERENJA])] });
    const imaZid = niz.map((_, i) => "ABC"[i]);                                   // izbor zida koji više nije u projektu se briše, frižider se ponovo pita
    for (const kl of ["frizZid", "stubZid", "plocaZid", "uzaZid", "vfZid"]) if (m[kl] && !imaZid.includes(m[kl])) { delete m[kl]; if (p.planOpcije) delete p.planOpcije[kl]; if (kl === "frizZid") m.potvrdjeneMere = m.potvrdjeneMere.filter(q => q !== "frizider"); }
    if (m.pogled === "uredi") m.pogled = "3d";
    p.visina = m.visina;
    p.merenje = { id: z.id, revizija: z.revizija || 0, zidovi: niz, odgovori: { ploca: odg.ploca, strujaFaza: odg.strujaFaza, led: odg.led, ...Object.fromEntries(niz.map(w => ["bez" + w, odg["bez" + w]]).filter(([, v]) => v)) }, osnova: Mer.snimakMera(z, niz), primenjeno: new Date().toISOString() };
}
async function primeniMerenje(p, k, niz, odg) {
    if (p.zakljucano) { poruka("🔒 Projekat je zaključan – mere se ne menjaju."); return; }
    upisiMerenje(p, k.merenjeStana.zapis, niz, odg);
    k.merenjeStana.odgovori = { voda: odg.voda || null, odvod: odg.odvod || null };
    if (k !== p) await projekti.sacuvaj(k);
    await projekti.sacuvaj(p);
    document.querySelectorAll(".list").forEach(l => l.remove());
    poruka(`📐 Mere su preuzete iz merenja (zid ${niz.join(", ")}).`);
    if (location.hash === `#/p/${p.id}/mere`) prikazi(); else location.hash = `#/p/${p.id}/mere`;
}
// traka u koracima „Slike“ i „Mere prostora“: odakle su mere i šta može dalje
function trakaMerenja(p) {
    const el = h("div", { class: "napomena traka-merenja" });
    (async () => {
        const k = await nosilacMerenja(p), me = k.merenjeStana, pm = p.merenje;
        const novije = me && pm && (me.zapis.id !== pm.id || (me.zapis.revizija || 0) !== pm.revizija);
        el.replaceChildren(...bez(
            pm ? h("p", {}, "📐 Mere su iz merenja: ", h("b", {}, `zid ${pm.zidovi.join(", ")}`), ` · revizija ${pm.revizija}`) : me ? h("p", {}, "📐 Kod kupca postoji merenje: " + opisMerenja(me)) : h("p", {}, h("b", {}, "📐 Izmerite prostor"), " – laserom ili upisom, ovde ili u SketchUp-u. Jedno merenje važi za sve projekte kupca."),
            novije ? h("p", { class: "upozorenje" }, `⚠ Kod kupca je novije ili drugo merenje (revizija ${me.zapis.revizija || 0}). Ovaj projekat još koristi stare mere.`) : null,
            h("div", { class: "red" }, ...bez(me ? h("button", { class: !pm || novije ? "glavno" : "", onclick: () => novije && promenaMerenja(p, k) ? otvoriPromenu(p, k) : otvoriIzborMerenja(p, k) }, !pm ? "Koristi merenje ›" : novije ? "Uzmi nove mere ›" : "Zidovi i priključci") : null, ...(pm ? dugmadMerenja(p, true).slice(0, 1) : dugmadMerenja(p, !!me)),
                pm ? h("button", { onclick: async () => { if (!confirm("Odvojiti projekat od merenja? Mere ostaju iste, ali ih dalje menjate ručno.")) return; delete p.merenje; p.merenjeRucno = true; if (drugaVrsta(p)) { const c = p.vrsta === "garderober" ? p.garderober : p.mereProstora; if (c) delete c.izMerenja; } if (p.mere) p.mere.korak = p.mere.unete ? 99 : 0; await projekti.sacuvaj(p); prikazi(); } }, "Ručni unos") : !drugaVrsta(p) && !p.merenjeRucno && !p.prostor ? h("button", { onclick: async () => { p.merenjeRucno = true; await projekti.sacuvaj(p); prikazi(); } }, "✎ Upisaću mere bez merenja") : null))));
    })().catch(e => { el.textContent = "Merenje nije dostupno: " + e.message; });
    return el;
}
// kod merenja „Mere prostora“ samo pokazuju izmereno; uređaji, visine i ono što ide ispred stuba su predlog u Rasporedu (odluka 21)
const koraciProjekta = (p, m) => p.merenje ? [] : koraciMera(m);
function pitanjaRasporeda(m) {
    const svi = koraciMera(m), st = svi.find(x => x.k === "stubOd"), ostalo = svi.filter(x => !Mer.IZ_MERENJA.has(x.k));
    return m.stubSirina > 0 && st.izbori.length ? [{ k: "stubIspred", naslov: "Ispred stuba", opis: `Stub je iz merenja: ${mmTxt(m.stubSirina)} × ${mmTxt(m.stubDubina)}. Šta ide ispred njega?`, izbori: st.izbori }, ...ostalo] : ostalo;
}
// potvrđene mere → opcije rasporeda; vraća da li je raspored zadržan (isti broj zidova)
function potvrdiMere(p, m) {
    m.ipakPotvrdi = false; m.potvrdjeno = true; m.unete = true;
    p.visina = m.visina;
    if (p.merenje && p.ai && p.ai.izabran) Object.assign(m, izOpcijaUMere(m, p.planOpcije));   // nova revizija merenja: izmene iz Rasporeda ostaju
    else if (p.merenje) { if (m.gornjiVisina == null && m.boksevi !== "da") m.gornjiVisina = 72; if (m.radnaDubina == null) m.radnaDubina = 60; }   // isti standardi koje su predlagala pitanja
    p.planOpcije = { ...(p.planOpcije || {}) };
    delete p.planOpcije.radnaVisinaRucno; delete p.planOpcije.razmakRucno;      // nove mere važe umesto ranijih ručnih izmena
    const masPre = p.planOpcije.masinaStrana, o = opcijeIzMera(m, p.planOpcije);
    if (p.rucniRaspored && ["levo", "desno"].includes(o.masinaStrana) && o.masinaStrana !== masPre) p.rucniRaspored.zidovi.forEach(z => { z.donjiRed = postaviMasinu(z.donjiRed, o.masinaStrana); });
    const vfK = vfKljuc(o);   // fioka u donjem redu (sklop ili od poda)
    const brZ = m.oblik === "U" ? 3 : m.oblik === "L" ? 2 : 1, zadrzi = (p.rucniRaspored ? (p.rucniRaspored.zidovi || []).length === brZ && (p.ai && p.ai.vfKljuc || "") === vfK : !!(p.ai && p.ai.izabran && (p.ai.brojZidova || brZ) === brZ));   // izmena mere: raspored ostaje, zidovi dobijaju nove dužine
    if (p.ai) { p.ai.brojZidova = brZ; p.ai.vfKljuc = vfK; }
    if (zadrzi) { if (p.rucniRaspored) p.rucniRaspored.zidovi.forEach((z, i) => { const d = [m.duzina, m.duzina2, m.duzina3][i]; if (d > 0) z.duzina = d; }); }
    else { p.rucniRaspored = null; if (p.ai) { p.ai.predlozi = []; p.ai.izabran = null; p.ai.analizaMere = null; } }   // novi oblik prostora: novi predlozi
    return zadrzi;
}
// ===== Promena mera po novoj reviziji merenja (korak 7): spisak staro → novo, crtež pre i posle, „Primeni“ / „Zadrži staro“; ručne izmene ostaju, a što ne može da se prenese prijavi se =====
const RUCNE_GORNJE = ["gornjiSirine", "vrataGornjih", "gornjiMere", "zamenaGornjih"], RUCNE_SVE = [...RUCNE_GORNJE, "gornjiSpoj", "gornjiPodela", "boksSpoj", "boksUkloni", "boksProzorDelova", "izgled"];
const promenaMerenja = (p, k) => { const z = k && k.merenjeStana && k.merenjeStana.zapis, q = p.merenje; if (!z || !q || !q.osnova || z.id !== q.id || (z.revizija || 0) === q.revizija) return null; return Mer.razlikeMera(q.osnova, Mer.snimakMera(z, q.zidovi)); };
// ključevi ručnih izmena visećih vezani su za položaj (zid:x); posle nove mere položaj može da se pomeri, pa se ključevi prenose na isti viseći po redu
function prenesiRucne(p, n) {
    const po = p.planOpcije || {}, no = n.planOpcije, izg = [], bez = (q, polja) => { const c = { ...q, planOpcije: { ...q.planOpcije } }; polja.forEach(f => delete c.planOpcije[f]); return planProjekta(c); };
    const parovi = (A, B, biraj, kl) => { const m = new Map(); for (const z of A.zidovi) { const w = B.zidovi.find(q => q.kljuc === z.kljuc); if (!w) continue; const a = biraj(z), b = biraj(w), uzeti = new Set();
            const vr = e => [e.tip, !!e.iznadFrizidera, !!e.aspirator, !!e.ugao, !!e.iznadProzora, !!e.deko, !!e.prazno, !!e.hasSink, !!e.rerna, !!e.masina].join(), isti = a.length === b.length && a.every((e, i) => vr(e) === vr(b[i]));   // samo na istu vrstu ormarića
            a.forEach((e, i) => { let j = isti ? i : -1; if (j < 0) { let naj = 25; b.forEach((g, q) => { if (vr(g) !== vr(e)) return; const d = Math.abs(g.x + g.sirina / 2 - e.x - e.sirina / 2); if (!uzeti.has(q) && d < naj) { naj = d; j = q; } }); } if (j >= 0) { uzeti.add(j); m.set(kl(z, e), kl(w, b[j])); } }); } return m; };
    const visi = z => z.gornjiRed.filter(e => !e.deko && !e.boks), boks = z => z.gornjiRed.filter(e => e.boks), kv = (z, e) => `${z.kljuc}:${e.x0 ?? Math.round(e.x)}`, kb = (z, e) => `${z.kljuc}:${Math.round(e.x)}`;
    const nije = (sta, kl) => izg.push(`${sta} (zid ${p.merenje.zidovi["ABC".indexOf(kl[0])] || kl[0]}, oko ${Number(kl.split(":")[1]) * 10} mm od levog ugla)`);
    const mapa = (f, m, sta) => { if (!po[f]) return; const r = {}; for (const [q, v] of Object.entries(po[f])) { const c = m.get(q); if (c) r[c] = v; else nije(sta, q); } no[f] = r; };
    const spisak = (f, m, sta) => { if (!po[f]) return; no[f] = po[f].flatMap(s => { const c = s.split("|").map(q => m.get(q)); if (c.every(Boolean)) return [c.join("|")]; nije(sta, s.split("|")[0]); return []; }); };
    if (RUCNE_SVE.some(f => po[f] && Object.keys(po[f]).length)) {
        const m1 = parovi(bez(p, RUCNE_SVE), bez(n, RUCNE_SVE), visi, kv); spisak("gornjiSpoj", m1, "spojeni viseći"); mapa("gornjiPodela", m1, "podeljeni viseći");
        const osim = RUCNE_SVE.filter(f => !["gornjiSpoj", "gornjiPodela"].includes(f)), m2 = parovi(bez(p, osim), bez(n, osim), visi, kv);
        mapa("gornjiSirine", m2, "ručna širina visećeg"); mapa("vrataGornjih", m2, "broj vrata visećeg"); mapa("gornjiMere", m2, "ručna visina ili dubina visećeg"); mapa("zamenaGornjih", m2, "zamena visećeg");
        const bo = ["boksSpoj", "boksUkloni", "izgled"], m3 = parovi(bez(p, bo), bez(n, bo), boks, kb); spisak("boksSpoj", m3, "spojeni boksevi"); spisak("boksUkloni", m3, "uklonjen boks");
        if (po.boksProzorDelova) { const pr = q => ["", "2", "3"].filter(s => q.mere["prozor" + s + "Sirina"] > 0).map(s => `${q.mere["prozor" + s + "Zid"] || "A"}:${Math.round(q.mere["prozor" + s + "Od"] || 0)}`), a = pr(p), b = pr(n); no.boksProzorDelova = Object.fromEntries(Object.entries(po.boksProzorDelova).map(([q, v]) => [b[a.indexOf(q)] || q, v])); }
        if (po.izgled) { const A = bez(p, ["izgled"]), B = bez(n, ["izgled"]), m4 = new Map(); for (const red of ["d", "g"]) for (const [a, b] of parovi(A, B, z => (red === "d" ? z.donjiRed : z.gornjiRed), (z, e) => kljucIzgleda(z.kljuc, red, e))) m4.set(a, b);
            no.izgled = {}; for (const [q, v] of Object.entries(po.izgled)) { const c = m4.get(q); if (c) no.izgled[c] = v; else { const [z, , x] = q.split(":"); nije("dezen izabran na ormariću", `${z}:${Math.round(x / 10)}`); } } }
    }
    return izg;
}
// projekat po novim merama, bez čuvanja: { n: nova kopija, ormarici, poruke, izgubljeno }
function pripremiPromenu(p, z, niz, odg) {
    const n = structuredClone(p); upisiMerenje(n, z, niz, odg); delete n.merenje.zadrzano;
    if (!(p.mere && p.mere.potvrdjeno)) return { n, ormarici: [], poruke: [], izgubljeno: [] };
    const zadrzi = potvrdiMere(n, n.mere), ima = p.ai && p.ai.izabran;
    for (const [f, k] of [["radnaVisinaRucno", "radnaVisina"], ["razmakRucno", "razmak"]]) if ((p.planOpcije || {})[f]) { n.planOpcije[k] = p.planOpcije[k]; n.planOpcije[f] = p.planOpcije[f]; }   // ručno podešene visine ostaju
    if (!ima || !zadrzi) return { n, ormarici: [], poruke: ima ? ["Promenio se broj zidova: raspored mora da se napravi ponovo."] : [], izgubljeno: [] };
    const izgubljeno = prenesiRucne(p, n), pre = porukeMerenja(p), A = planProjekta(p), B = planProjekta(n), ormarici = [], poruke = porukeMerenja(n).filter(t => !pre.includes(t)), mm = v => Math.round(v * 10), vise = A.zidovi.length > 1;
    for (const w of B.zidovi) { const s = A.zidovi.find(q => q.kljuc === w.kljuc); if (!s) continue;
        const visak = q => q.donjiRed.reduce((a, e) => Math.max(a, (e.x || 0) + e.sirina), 0) - q.duzina, kraj = visak(w); if (kraj > 0.05 && kraj > visak(s) + 0.05) poruke.unshift(`${w.naziv}: donji elementi su ${mm(kraj)} mm duži od zida – ručno suzite ili uklonite neki korpus.`);
        for (const [red, sl, ime] of [["donjiRed", "D", "donjih"], ["gornjiRed", "G", "visećih i bokseva"]]) { const a = s[red].filter(e => !e.deko), b = w[red].filter(e => !e.deko);
            if (a.length !== b.length) { ormarici.push(`${vise ? w.naziv + ": " : ""}bilo je ${a.length} ${ime}, sada ih je ${b.length}.`); continue; }
            b.forEach((e, i) => { const q = a[i], raz = []; if (Math.abs(q.sirina - e.sirina) > 0.04) raz.push(`širina ${mm(q.sirina)} → ${mm(e.sirina)}`); if (Math.abs((q.visina || 0) - (e.visina || 0)) > 0.04) raz.push(`visina ${mm(q.visina)} → ${mm(e.visina)}`); if (Math.abs((q.dubina || 0) - (e.dubina || 0)) > 0.04) raz.push(`dubina ${mm(q.dubina)} → ${mm(e.dubina)}`);
                if (raz.length) ormarici.push(`${vise ? w.kljuc : ""}${sl}${i + 1} (${(e.naziv || "").replace(/ \d+(\.\d+)?(?= |$)/, "")}): ${raz.join(", ")} mm`); }); } }
    return { n, ormarici, poruke, izgubljeno };
}
async function otvoriPromenu(p, k, niz = p.merenje.zidovi, odgN = null) {
    if (drugaVrsta(p)) return otvoriPromenuDrugo(p, k);
    const z = k.merenjeStana.zapis, odg = odgN || { ...(k.merenjeStana.odgovori || {}), ...(p.merenje.odgovori || {}) }, raz = Mer.razlikeMera(p.merenje.osnova || {}, Mer.snimakMera(z, niz));
    if (niz.some(w => !z.zidovi[w]) || Mer.nizZidova(z, niz).greska || Mer.pitanjaMerenja(z, niz, odg).fali.length) { poruka("📐 U novom merenju ima nešto što mora da se izabere."); otvoriIzborMerenja(p, k); return; }
    const r = pripremiPromenu(p, z, niz, odg), m = materijal(p, await dezeni()), ima = p.mere && p.mere.potvrdjeno && p.ai && p.ai.izabran, zid = niz.filter(w => raz.some(q => q.zid === w)), spisak = l => h("ul", { class: "saveti" }, ...l.map(t => h("li", {}, t)));
    const crt = q => { const plan = planProjekta(q), s = crtajSpreda(plan, m.front, m.gornji, { zone: true }); return h("div", { class: "crtez" }, s); };   // plan i crtež zajedno: visine su zajedničke za ceo program
    const pre = ima ? crt(p) : null, posle = ima && r.n.ai.izabran ? crt(r.n) : null; if (ima) planProjekta(p);
    const poSifri = [...new Set(raz.map(q => q.sifra))];
    const l = otvoriList(`📐 Nove mere – ${p.naziv || "projekat"}`,
        h("p", { class: "opis" }, `Projekat radi po reviziji ${p.merenje.revizija}, a kod kupca je revizija ${z.revizija || 0}. Ništa se ne menja dok ne kliknete „Primeni“.`),
        h("section", { class: "karta" }, h("b", {}, "Šta je promenjeno u merenju"), h("ul", { class: "saveti" }, ...poSifri.map(s => { const q = raz.filter(x => x.sifra === s); return h("li", {}, h("b", {}, q[0].ime + (q[0].zid && !/zid/i.test(q[0].ime) ? ` (zid ${q[0].zid})` : "")), " – " + q.map(Mer.tekstRazlike).join("; ")); }))),
        ...zid.map(w => { const sif = raz.filter(q => q.zid === w && q.polje !== "uklonjeno" && !["zid", "plocice", "ugao"].includes(q.tip)); return h("section", { class: "karta" }, h("b", {}, `Zid ${w} po novom merenju`), crtezZida(z, w, sif.length ? { biraj: sif.map(q => q.sifra), izabran: Object.fromEntries(sif.map(q => [q.sifra, q.polje === "novo" ? "novo" : "promenjeno"])), naIzbor: () => {} } : {})); }),
        pre ? h("section", { class: "karta" }, h("b", {}, "Kako je sada"), pre, posle ? h("b", {}, "Posle promene") : null, posle) : null,
        ima ? h("section", { class: "karta" }, h("b", {}, "Šta se menja na ormarićima"), r.ormarici.length ? spisak(r.ormarici) : h("p", { class: "opis" }, "Ormarići ostaju isti.")) : null,
        r.izgubljeno.length ? h("section", { class: "karta" }, h("b", {}, "⚠ Vaše ručne izmene koje ne mogu da se prenesu"), spisak(r.izgubljeno)) : null,
        r.poruke.length ? h("section", { class: "karta" }, h("b", {}, "⚠ Posle promene proverite"), spisak(r.poruke)) : null,
        p.zakljucano ? h("p", { class: "opis upozorenje" }, "🔒 Projekat je zaključan. Otključajte ga da biste primenili nove mere.") : null,
        h("div", { class: "red" }, h("button", { onclick: async () => { p.merenje.zadrzano = z.revizija || 0; await projekti.sacuvaj(p); l.zatvori = null; l.remove(); poruka("Zadržane su stare mere. Nove možete primeniti kasnije."); prikazi(); } }, "Zadrži staro"),
            p.zakljucano ? null : h("button", { class: "glavno", onclick: async () => { for (const q of Object.keys(p)) if (!(q in r.n)) delete p[q]; Object.assign(p, r.n); await projekti.sacuvaj(p); l.zatvori = null; l.remove(); poruka("📐 Nove mere su primenjene."); if (r.n.mere.potvrdjeno) prikazi(); else location.hash = `#/p/${p.id}/mere`; } }, "✓ Primeni")));
}
const pitanoZaPromenu = new Set();
// pri otvaranju projekta: promena van njegovih zidova (ili samo potvrda mera) preuzima se bez pitanja; ostalo se pita jednom, pa ostaje traka
async function pratiMerenje(p) {
    if (!p.merenje || !p.merenje.osnova) return null;
    const k = await nosilacMerenja(p), raz = promenaMerenja(p, k); if (!raz) return null;
    if (!raz.length) { if (!p.zakljucano) { const z = k.merenjeStana.zapis, odg = { ...(k.merenjeStana.odgovori || {}), ...p.merenje.odgovori }; const cilj = drugaVrsta(p) ? izMerenjaP(p) : p.mere && p.mere.izMerenja; if (cilj) { const q = Mer.uMere(z, p.merenje.zidovi, odg).mere.izMerenja; Object.assign(cilj, { nepotvrdjeno: q.nepotvrdjeno, ...(drugaVrsta(p) ? {} : { upozorenja: q.upozorenja }) }); } p.merenje.revizija = z.revizija || 0; delete p.merenje.zadrzano; await projekti.sacuvaj(p); } return null; }
    const rev = k.merenjeStana.zapis.revizija || 0, kl = `${p.id}:${rev}`;
    if (p.merenje.zadrzano !== rev && !pitanoZaPromenu.has(kl)) { pitanoZaPromenu.add(kl); setTimeout(() => { if (location.hash.includes(p.id) && !document.querySelector(".list")) otvoriPromenu(p, k).catch(e => { console.error(e); poruka("Poređenje mera nije uspelo: " + e.message); }); }, 300); }
    return h("div", { class: "napomena upozorenje traka-promene" }, h("span", {}, `📐 Kod kupca su nove mere (revizija ${rev}). Ovaj projekat ${p.merenje.zadrzano === rev ? "zadržava stare" : "još koristi stare"}, revizija ${p.merenje.revizija}.`), h("button", { class: "glavno", onclick: () => otvoriPromenu(p, k) }, "Pogledaj izmene ›"));
}
function korakMere(p, sl) {
    return karticaMera(p, sl);
}

// 📐 Mere prostora: zamišljeni prostor sa pretpostavljenim merama (sa slika), korisnik ih proverava i menja jednu po jednu.
// Tek kad potvrdi sve mere, AI pravi predloge rasporeda (korak 4).
const postoji = (a, re) => { const x = (a.postojece || []).find(y => re.test(y.sta || "")); return x && x.poz != null ? { poz: x.poz, vidi_se: true } : null; };
// ===== Prostor iz SketchUp-a (Extensions → MiSt Kuhinja → Analiziraj prostor): zidovi, otvori i natpisi → mere =====
// prostor iz aktivnog SketchUp modela za POSTOJEĆI projekat (korak 2): zidovi, visina, otvori, natpisi → mere se prave iz crteža
window.mistProstorZaProjekat = async (json, pid) => {
    try {
        const prostor = JSON.parse(json), p = await projekti.uzmi(pid); if (!p) return;
        p.prostor = prostor; if (prostor.visina) p.visina = prostor.visina; if (!imaUneteMere(p)) p.mere = null;   // unete mere se ne gube (samo izmene)
        const izabrani = (prostor.izabrani || []).filter(k => prostor.zidovi[k]), o = oblikIzZidova(izabrani);
        if (o && !o.greska) p.zidoviKuhinje = izabrani;
        await projekti.sacuvaj(p);
        poruka(`📐 Prostor učitan: ${Object.keys(prostor.zidovi).length} zida, visina ${Math.round((prostor.visina || 0) * 10)}mm`);
        if (location.hash === `#/p/${pid}/slike`) prikazi(); else location.hash = `#/p/${pid}/slike`;
    } catch (e) { poruka("Prostor nije učitan: " + e.message); }
};
window.mistUvoziProstor = async (json, ime) => {
    try {
        const prostor = JSON.parse(json), s = podesavanja();
        const p = { id: noviId(), naziv: ime || "Kuhinja – prostor", visina: prostor.visina || null, lokacija: null, prostor, zidoviKuhinje: [],
            dezeni: { tip: "jednobojna", front: null, gornji: null, radna: null }, napravljen: new Date().toISOString(),
            planOpcije: { radnaVisina: s.radnaVisina, razmak: s.razmak, gornjiVisina: s.gornjiVisina, policeGornji: s.policeGornji }, ceneOpcije: { procenat: s.procenat, spratCena: s.spratCena } };
        const izabrani = (prostor.izabrani || []).filter(k => prostor.zidovi[k]), o = oblikIzZidova(izabrani);
        if (o && !o.greska) p.zidoviKuhinje = izabrani;
        await kupacZaUvoz(p);
        await projekti.sacuvaj(p);
        const zid = Object.keys(prostor.zidovi).length;
        poruka(`📐 Prostor: ${zid} zida, visina ${Math.round((prostor.visina || 0) * 10)}mm` + (p.zidoviKuhinje.length ? "" : " – izaberite zidove za kuhinju"));
        location.hash = `#/p/${p.id}/${p.zidoviKuhinje.length ? "mere" : "slike"}`;
    } catch (e) { poruka("Prostor nije učitan: " + e.message); }
};
// natpisi sa crteža → instalacije: „voda i odvod“, „tro“ (trofazna), „mono“ / „dupli mono“, „220 aspirator“, „led 220 na prekidač“
function mereIzProstora(p) {
    const o = oblikIzZidova(p.zidoviKuhinje), pr = p.prostor, slova = ["A", "B", "C"];
    const zidovi = o.zidovi.map((k, i) => ({ ...pr.zidovi[k], slovo: slova[i], kljuc: k }));
    const oznake = zidovi.flatMap(z => (z.oznake || []).map(x => ({ ...x, zid: z.slovo, t: String(x.tekst).toLowerCase() })));
    const nadji = re => oznake.find(x => re.test(x.t));
    const voda = nadji(/vod|odvod|sudoper/), tro = nadji(/\btro|trofaz|380|400/), asp = nadji(/aspir/), led = nadji(/\bled\b|led /);
    const mono = oznake.filter(x => /mono|uti[cč]nic|šuko|suko/.test(x.t) && x !== asp && x !== led);
    const struja = tro || mono.slice().sort((a, b) => (voda ? Math.abs(b.x - voda.x) - Math.abs(a.x - voda.x) : 0))[0];   // bez „tro“: utičnica najdalje od vode (ploča)
    const prozori = zidovi.flatMap(z => (z.otvori || []).filter(x => x.z0 > 20).map(x => ({ ...x, zid: z.slovo }))), prozor = prozori[0];   // do 3 prozora
    const r5 = v => v == null ? null : Math.round(v);
    // osnova za uvoz u SketchUp: prvi zid kuhinje (A) u nacrtanom prostoru
    pr.osnova = { zid: "A", pocetak: zidovi[0].pocetak, pravac: zidovi[0].pravac, normala: zidovi[0].normala };
    return { visina: pr.visina || p.visina || 260, oblik: o.oblik, duzina: zidovi[0].duzina, duzina2: zidovi[1] ? zidovi[1].duzina : 240, duzina3: zidovi[2] ? zidovi[2].duzina : 240,
        voda: voda ? r5(voda.x) : null, vodaZid: voda ? voda.zid : "A", vodaVisina: voda && voda.z > 0 ? r5(voda.z) : null, odvodVisina: (() => { const o = nadji(/odvod/); return o && o !== voda && o.z > 0 ? r5(o.z) : null; })(),
        struja: struja ? r5(struja.x) : null, strujaZid: struja ? struja.zid : "A", strujaVisina: struja && struja.z > 0 ? r5(struja.z) : null,
        strujaFaza: tro ? "tro" : struja ? "mono" : null, aspirator: asp ? r5(asp.x) : null, aspiratorVisina: asp && asp.z > 0 ? r5(asp.z) : null, aspiratorZid: asp ? asp.zid : "A",
        led: led ? (/prekida/.test(led.t) ? "prekidac" : "bez") : "nema", ledOd: led ? r5(led.x) : null, ledZid: led ? led.zid : "A",
        prozorOd: prozor ? r5(prozor.x0) : null, prozorSirina: prozor ? r5(prozor.x1 - prozor.x0) : 0, prozorParapet: prozor ? r5(prozor.z0) : null, prozorVisina: prozor ? r5(prozor.z1 - prozor.z0) : null, prozorZid: prozor ? prozor.zid : "A",
        ...Object.assign({}, ...prozori.slice(1, 3).map((x, i) => { const q = "prozor" + (i + 2); return { [q + "Od"]: r5(x.x0), [q + "Sirina"]: r5(x.x1 - x.x0), [q + "Parapet"]: r5(x.z0), [q + "Visina"]: r5(x.z1 - x.z0), [q + "Zid"]: x.zid }; })), prozora: Math.min(3, Math.max(1, prozori.length)),
        ...plociceIzProstora(zidovi), nazivi: o.nazivi, uloge: o.uloge, frizider: "samostojeci", kuvanje: "donji", mikrotalasna: "ne", popupSuko: "ne", kanta: "da",
        uticnice: mono.map(x => `${x.tekst} (zid ${x.zid}, ${Math.round(x.x * 10)}mm)`),
        korak: 99, potvrdjeneMere: [], potvrdjeno: false, procena: false, izProstora: true, pogled: "3d" };
}
// Pločice iz SketchUp modela (materijal „pločice“ ispred zida): debljina, donja i gornja ivica. Od poda (donja ivica < 50 mm):
// pločice idu iza donjih korpusa, a „donja ivica“ u merama je visina radne (850 mm) – gornja ivica ostaje izmerena.
function plociceIzProstora(zidovi) {
    const pl = zidovi.map(z => z.plocice).filter(x => x && x.do > x.od);
    if (!pl.length) return { plocice: null };
    const deb = Math.max(...pl.map(x => x.debljina)), od = Math.min(...pl.map(x => x.od)), vrh = Math.max(...pl.map(x => x.do));
    const r = v => Math.round(v * 10) / 10, odPoda = od < 5;
    const donja = odPoda ? Math.min(85, vrh - 30) : od;
    return { plocice: r(donja), plociceVisina: r(vrh - donja), plociceVrh: r(vrh), plociceDebljina: r(Math.min(3, Math.max(0.3, deb))), plociceOdPoda: odPoda ? "da" : "ne" };
}
// jednom unete mere u projektu se više ne brišu (nove slike, analiza, prostor iz SketchUp-a): dozvoljene su samo izmene
const imaUneteMere = p => !!(p.mere && (p.mere.potvrdjeno || p.mere.unete || (p.mere.potvrdjeneMere || []).length));
function pocetneMere(p) {
    if (p.prostor) { const o = oblikIzZidova(p.zidoviKuhinje); if (o && !o.greska) return mereIzProstora(p); }
    const a = (p.ai && p.ai.analiza) || {}, o = p.planOpcije || {};
    const duz = Math.round((o.duzina || a.duzinaZidaCm || 300) / 5) * 5;
    const pr = a.prikljucci || {};
    const uCm = v => v && v.vidi_se !== false && v.poz != null ? Math.round(v.poz / 100 * duz / 5) * 5 : null;
    const prozor = (a.postojece || []).find(x => /prozor/i.test(x.sta || ""));
    const ps = prozor ? Math.round((prozor.sirinaCm || 100) / 5) * 5 : 0;
    const izZ = oblikIzZidova(p.zidoviKuhinje);
    return { visina: p.visina || 260, oblik: izZ && !izZ.greska ? izZ.oblik : o.oblik || (["L", "U"].includes(a.oblik) ? a.oblik : "ravna"), duzina: duz,
        duzina2: Math.round((o.duzina2 || a.duzinaZida2Cm || 240) / 5) * 5, duzina3: Math.round((o.duzina3 || a.duzinaZida3Cm || 240) / 5) * 5,
        // stara kuhinja: priključci su iza sudopere (voda/odvod) i iza šporeta/ploče (jaka struja)
        voda: uCm(pr.voda) ?? uCm(pr.odvod) ?? uCm(postoji(a, /sudoper/i)), vodaZid: "A",
        struja: uCm(pr.jakaStruja) ?? uCm(postoji(a, /šporet|sporet|ploč|ploc|rern/i)), strujaZid: "A",
        aspirator: uCm(pr.aspirator) ?? uCm(postoji(a, /aspirator/i)) ?? uCm(postoji(a, /šporet|sporet|ploč|ploc/i)), aspiratorZid: "A",
        prozorOd: prozor ? Math.max(0, Math.round(((prozor.poz ?? 50) / 100 * duz - ps / 2) / 5) * 5) : null, prozorSirina: ps, prozorParapet: prozor ? 90 : null, prozorZid: "A",
        // stubovi, vrsta struje i LED dovod (AI procena sa slika)
        ...(() => { const st = (a.stubovi || []).filter(x => x && x.sirinaCm > 0), o2 = {}; st.slice(0, 2).forEach((x, i) => { const q = i ? "stub2" : "stub"; o2[q + "Od"] = Math.round((x.odLevogUglaCm || 0) / 5) * 5; o2[q + "Sirina"] = Math.round(x.sirinaCm / 5) * 5; o2[q + "Dubina"] = Math.round((x.dubinaCm || 20) / 5) * 5; o2[q + "Zid"] = x.zid || "A"; }); if (st.length) o2.stubAi = true; return o2; })(),
        strujaFaza: a.strujaFaza === "trofazna" ? "tro" : a.strujaFaza === "monofazna" ? "mono" : null, strujaFazaAi: a.strujaFaza && a.strujaFaza !== "nepoznato" ? a.strujaFaza : null,
        led: a.ledDovod ? (a.ledDovod.postoji ? (a.ledDovod.prekidac ? "prekidac" : "bez") : "nema") : null, ledOd: a.ledDovod && a.ledDovod.poz != null ? Math.round(a.ledDovod.poz / 100 * duz / 5) * 5 : null, ledZid: "A",
        nazivi: izZ && !izZ.greska ? izZ.nazivi : null, uloge: izZ && !izZ.greska ? izZ.uloge : null,
        frizider: o.frizider || "samostojeci", kuvanje: o.rerna === "visokar" ? "stub" : o.rerna || "donji", mikrotalasna: o.mikrotalasna || (o.rerna === "visokar" ? "ugradna" : "ne"), popupSuko: o.popupSuko ? "da" : "ne", kanta: (o.kanta ?? stdKanta(p)) ? "da" : "ne", prozorVisina: prozor ? 140 : null,
        korak: 0, potvrdjeneMere: [], potvrdjeno: false, procena: !!p.ai?.analiza, pogled: "3d" };
}
const viseZidova = m => m.oblik === "L" || m.oblik === "U";
const naziviZidova = m => m.nazivi && m.nazivi.length ? m.nazivi : ["Levi zid", "Čeoni zid", "Desni zid"];
const ZIDOVI_MERA = m => [["A", naziviZidova(m)[0].toLowerCase()], ["B", (naziviZidova(m)[1] || "čeoni zid").toLowerCase()], ...(m.oblik === "U" ? [["C", (naziviZidova(m)[2] || "desni zid").toLowerCase()]] : [])];
// provera mera na kraju unosa: šta nije u redu i na kom koraku se ispravlja
function proveraMera(m) {
    const g = [], dod = (k, tekst) => g.push({ k, tekst }), H = Number(m.visina) || 0, vis = visineIzMera(m), radna = radnaIzMera(m);
    const duzZida = z => ({ A: m.duzina, B: m.duzina2, C: m.duzina3 })[viseZidova(m) ? (z || "A") : "A"] || m.duzina || 0;
    if (H && (H < 220 || H > 350)) dod("visina", `Visina prostora ${mmTxt(H)} je neuobičajena – proverite.`);
    if (m.plocice) {
        const vrh = m.plocice + (m.plociceVisina || 60);
        if (vrh > H - 40) dod("plocice", `Gornja ivica pločica (${mmTxt(vrh)}) je previsoko za viseće elemente (plafon ${mmTxt(H)}).`);
        if (m.plociceOdPoda !== "da" && radna > m.plocice + 1) dod("radnaVisina", `Radna ploča (${mmTxt(radna)}) je iznad donje ivice pločica (${mmTxt(m.plocice)}) – radna ide do pločica.`);
        if (m.plociceOdPoda !== "da" && radna < m.plocice - 5) dod("plocice", `Između radne ploče (${mmTxt(radna)}) i pločica (${mmTxt(m.plocice)}) ostaje ${mmTxt(m.plocice - radna)} gologa zida.`);
    }
    if (m.boksevi === "da") {
        if (vis.gornji < 40) dod("boksevi", `Za viseće ostaje samo ${mmTxt(vis.gornji)} – smanjite visinu boksa.`);
        if ((vis.boks < 30 || vis.boks > 50) && Math.abs(vis.boks - vis.boksAuto) > 0.05) dod("boksevi", `Visina boksa ${mmTxt(vis.boks)} je van preporučenih 300–500 mm – dozvoljeno, ako vam odgovara.`);
        if (m.boksIznadProzora !== "ne") for (const [i, sf] of ["", "2", "3"].entries()) {          // donja strana bokseva je u istoj ravni: prozor ne sme da uđe u nju
            if (!(Number(m["prozor" + sf + "Sirina"]) > 0) || (i && (Number(m.prozora) || 1) <= i) || m["boksZid" + (m["prozor" + sf + "Zid"] || "A")] === "ne") continue;
            const top = (Number(m["prozor" + sf + "Parapet"]) || 90) + (Number(m["prozor" + sf + "Visina"]) || 140), dnoM = H - MONTAZA_GORE - 1.8 - vis.boks - 1.8;
            if (top + PROZOR_RAZMAK > dnoM + 0.05) dod("boksevi", `Boksevi (donja ivica maske ${mmTxt(dnoM)}) ulaze u zonu prozora${sf ? " " + sf : ""} (vrh ${mmTxt(top)} + ${mmTxt(PROZOR_RAZMAK)}). ${H - MONTAZA_GORE - 1.8 - top - PROZOR_RAZMAK - 1.8 >= 15 ? "Staje boks do " + mmTxt(H - 2.8 - top - 2 - 1.8) + "." : "Iznad tog prozora nema mesta za boks."}`);
        }
    } else if (H && vis.dno + (m.gornjiVisina ?? 72) > H - MONTAZA_GORE - 1.8) dod("radnaVisina", `Viseći (${mmTxt(m.gornjiVisina ?? 72)}) ne staju do plafona – ostaje ${mmTxt(H - MONTAZA_GORE - 1.8 - vis.dno)}.`);
    for (const [k, polje, zid, naziv] of [["voda", "voda", "vodaZid", "Voda"], ["struja", "struja", "strujaZid", "Struja"], ["led", "ledOd", "ledZid", "LED dovod"], ["aspirator", "aspirator", "aspiratorZid", "Aspirator"], ["stubOd", "stubOd", "stubZid", "Stub"], ["stub2Od", "stub2Od", "stub2Zid", "Drugi stub"], ["prozorOd", "prozorOd", "prozorZid", "Prozor"]]) {
        const v = m[polje]; if (v == null || (k === "prozorOd" && !m.prozorSirina) || (k.startsWith("stub") && !(m[k.replace("Od", "Sirina")] > 0)) || (k === "led" && m.led === "nema")) continue;
        const kraj = v + (k === "prozorOd" ? m.prozorSirina : k.startsWith("stub") ? m[k.replace("Od", "Sirina")] : 0), d = duzZida(m[zid]);
        if (d && kraj > d) dod(k, `${naziv}: ${mmTxt(kraj)} od levog kraja je duže od zida (${mmTxt(d)}).`);
    }
    if (m.prozorSirina && m.prozorParapet != null) {
        if (H && m.prozorParapet + (m.prozorVisina || 0) > H) dod("prozorOd", `Prozor (parapet + visina = ${mmTxt(m.prozorParapet + (m.prozorVisina || 0))}) je viši od prostora.`);
        if (m.prozorParapet < radna) dod("prozorOd", `Parapet prozora (${mmTxt(m.prozorParapet)}) je niži od radne ploče (${mmTxt(radna)}).`);
    }
    if (m.aspiratorVisina && H && m.aspiratorVisina > H) dod("aspirator", `Visina izvoda aspiratora (${mmTxt(m.aspiratorVisina)}) je veća od visine prostora.`);
    if (m.frizider === "samostojeci" && H && (m.frizVisina || 186) + 3 + 1.8 > H - MONTAZA_GORE - 1.8) dod("frizider", `Iznad frižidera (${mmTxt(m.frizVisina || 186)}) nema mesta za zazor 30 mm, masku i lajsnu.`);
    if (m.frizider === "ugradni" && H && (m.frizVisina || 178) > H - 30) dod("frizider", `Niša ugradnog frižidera (${mmTxt(m.frizVisina || 178)}) je previsoka za ovaj prostor.`);
    if (m.kuvanje === "donji" && viseZidova(m) && m.uzaZid && m.uzaDubina > 0 && m.uzaDubina < 55) {          // ugradna rerna traži korpus 510 mm
        const v = m.vodaZid || "A", zp = m.plocaZid || (m.izMerenja && m.struja != null ? m.strujaZid : null) || (m.oblik === "U" ? (v === "B" ? "A" : "B") : v === "A" ? "B" : "A");
        if (zp === m.uzaZid) dod("kuvanje", `Ugradna rerna ne staje na uži zid (dubina ${mmTxt(m.uzaDubina)}) – izaberite drugi zid za ploču i rernu.`);
    }
    if (viseZidova(m)) { const bc = m.slepiBC || "B", ab = m.slepiAB || "A";                             // slepi korpus 1000 mm (ili red posle ugla) mora da stane na svaki zid
        for (const [k, n] of [["A", ab === "A" ? 100 : 63], ["B", (ab === "B" ? 100 : 63) + (m.oblik === "U" ? (bc === "B" ? 100 : 63) : 0)], ...(m.oblik === "U" ? [["C", bc === "C" ? 100 : 63]] : [])])
            if (duzZida(k) && duzZida(k) < n + 1.4) dod("slepi", `${(ZIDOVI_MERA(m).find(([v]) => v === k) || ["", "Zid"])[1]} (${mmTxt(duzZida(k))}) je prekratak za slepi korpus (treba ${mmTxt(n + 1.4)}) – izaberite drugi zid za slepi.`); }
    const staje = stajeUZidove(m); if (staje.potrebno > staje.ima + 0.05) dod("duzina", `Elementi (najmanje ${mmTxt(staje.potrebno)}: ${staje.spisak.join(", ")}) ne staju u zidove (korisno ${mmTxt(staje.ima)}).`);
    return g;
}
// da li se sve uklapa: najmanja širina svih izabranih elemenata prema korisnoj dužini zidova (bez uglova i stubova)
function stajeUZidove(m) {
    const brZ = m.oblik === "U" ? 3 : m.oblik === "L" ? 2 : 1, sp = [], dod = (n, w) => sp.push([n, w]);
    if (m.frizider === "samostojeci") dod("frižider", (Number(m.frizSirina) || 60) + 4.6); else if (m.frizider === "ugradni") dod("frižider", 63.6);
    if (m.kuvanje === "stub" || m.mikrotalasna === "ugradna") dod("stub", 63.6);
    dod("sudopera", 60); dod("ploča", 60);
    if (m.masina && m.masina !== "ne") dod("mašina", Number(m.masina) || 60);
    if (m.vf === "visokar" || (m.vf === "samostalno" && m.vfVar === "B")) dod("vertikalna fioka", Number(m.vfSirina) || 30);
    for (const q of ["stub", "stub2"]) if (m[q + "Sirina"] > 0) dod("stub u zidu", m[q + "Sirina"] + 5.6);
    const ima = [m.duzina, m.duzina2, m.duzina3].slice(0, brZ).reduce((a, d) => a + (Number(d) || 0), 0) - (brZ - 1) * 2 * ((Number(m.radnaDubina) || 60) + 5) - 1.4;
    return { potrebno: sp.reduce((a, [, w]) => a + w, 0), ima, spisak: sp.map(([n, w]) => `${n} ${mmTxt(w)}`) };
}
// zid i pozicija visokog elementa (frižider, stub) – kraj zida; podrazumevano: frižider desni kraj poslednjeg zida, stub levi kraj levog zida
function polozajVisokog(m, q, naziv) {
    const zidovi = ZIDOVI_MERA(m), pod = q === "friz" ? (zidovi[zidovi.length - 1] || ["A"])[0] : "A";
    return [...(viseZidova(m) ? [[q + "Zid", naziv + " na zidu:", zidovi, pod]] : []), [q + "Kraj", naziv + " – pozicija na zidu:", [["levo", "Levi kraj"], ["desno", "Desni kraj"]], q === "friz" ? "desno" : "levo"]];
}
// prozor koji ulazi u liniju gornjih/bokseva (vrh prozora + 20 mm iznad dna gornjih): pitanje „boks iznad prozora“
function prozorUBoksu(m) {
    const dnoG = radnaIzMera(m) + 60;
    return ["", "2", "3"].some((sf, i) => Number(m["prozor" + sf + "Sirina"]) > 0 && (i === 0 || (Number(m.prozora) || 1) > i) && (Number(m["prozor" + sf + "Parapet"]) || 90) + (Number(m["prozor" + sf + "Visina"]) || 140) + 2 > dnoG);
}
// „Ručice“: sistem otvaranja frontova (izbor na početku kuhinje, u Rasporedu i u Okovu)
const OPIS_OTVARANJA = { rucica: "Ručica na svakom frontu.", push: "Bez ručica: po jedan push na svakim vratima, fioke na push klizačima.",
    golaAlu: "Pravi gola profili: L ispod radne ploče i U između fioka (jedan za dve). Front je spušten 30 mm. Viseća vrata idu 10 mm ispod korpusa, a boksevi i visoki elementi su na push.",
    golaDeko: "Imitacija gole od iverice: front je spušten 30 mm, iza njega su dve lajsne u useku 50 × 36 mm. Viseća vrata idu 10 mm ispod korpusa, a boksevi i visoki elementi su na push." };
const izborPreko = sistem => [["ne", "Lajsna se prekida – standardna visina"], ["da", `Lajsna prelazi preko njih – kuhinja ${Math.round(visinaLajsne({ otvaranje: sistem, rucice: false }) * 10)} mm viša`]];
function izborOtvaranja(po, posle) {
    const v = otvaranje(po), radna = Math.round(((Number(po.radnaVisina) || 85)) * 10), uredjaj = (Number(po.masina) && po.masinaTip !== "samostojeca") || po.rerna === "donji", cip = (akt, slika, t, f) => h("button", { class: "cip" + (akt ? " aktivan" : ""), onclick: f }, slika, t);
    return h("div", {},
        h("div", { class: "rg-izbor" }, h("span", { class: "sitno" }, "Ručice"), h("div", { class: "cipovi" }, ...OTVARANJA.map(([k, t]) => cip(v === k, ilu("otvaranje", k), t, () => { postaviOtvaranje(po, k); posle(); })))),
        h("p", { class: "sitno" }, OPIS_OTVARANJA[v]),
        ...(v === "golaAlu" ? [h("div", { class: "rg-izbor" }, h("span", { class: "sitno" }, "Boja lajsni"), h("div", { class: "cipovi" }, ...GOLA_BOJE.map(([k, t]) => cip((po.golaBoja || "alu") === k, ilu("golaBoja", k), t, () => { po.golaBoja = k; posle(); }))))] : []),
        ...(jeGola(po) && uredjaj ? [h("div", { class: "rg-izbor" }, h("span", { class: "sitno" }, "Mašina za sudove i rerna"), h("div", { class: "cipovi" }, ...izborPreko(v).map(([k, t]) => cip((po.lajsnaPreko === true) === (k === "da"), ilu("lajsnaPreko", k), t, () => { po.lajsnaPreko = k === "da"; posle(); })))),
            h("p", { class: "sitno" }, `Radna ploča: ${radna + Math.round(povisenje(po) * 10)} mm od poda.`)] : []));
}
function koraciMera(m) {
    const L = viseZidova(m), U = m.oblik === "U", nz = naziviZidova(m), vis = visineIzMera(m), boks = m.boksevi === "da", zB = ZIDOVI_MERA(m), bezB = L && zB.some(([v]) => m["boksZid" + v] === "ne") && zB.some(([v]) => m["boksZid" + v] !== "ne");
    // redosled (osnovno pravilo 19.12.): prvo sve mere prostora, zatim mere korpusa i elemenata
    const RED_MERA = ["otvaranje", "visina", "duzina", "plocice", "voda", "struja", "led", "stubOd", "stub2Od", "aspirator", "prozorOd", "prozor2Od", "prozor3Od"], mesto = x => { const i = RED_MERA.indexOf(x.k); return i < 0 ? 99 : i; };
    const gola = /^gola/.test(m.otvaranje || ""), imaM = m.masina && m.masina !== "ne" && m.masinaTip !== "samostojeca", imaR = m.kuvanje === "donji";
    return [
        { k: "otvaranje", naslov: "Ručice", opis: OPIS_OTVARANJA[m.otvaranje || "rucica"], izbor: OTVARANJA, izborPod: "rucica",
            izbori: [...(m.otvaranje === "golaAlu" ? [["golaBoja", "Boja lajsni:", GOLA_BOJE, "alu"]] : []), ...(gola && (imaM || imaR || m.masina == null || m.kuvanje == null) ? [["lajsnaPreko", "Mašina za sudove i rerna:", izborPreko(m.otvaranje), "ne"]] : [])] },
        { k: "visina", naslov: "Prostor – visina i oblik", opis: "Visina od poda do plafona (metrom ili laserom) i uz koliko zidova ide kuhinja.", polja: [["visina", "Visina prostora", 200, 400]],
            izborKljuc: "oblik", izborNaslov: "Oblik:", izbor: [["ravna", "Ravna – jedan zid"], ["L", "L – dva zida"], ["U", "П – tri zida"]] },
        { k: "duzina", naslov: L ? "Dužine zidova" : "Dužina zida", opis: "Ceo zid gde ide kuhinja – od ugla do ugla (ili do vrata/prepreke)." + (U ? " Čeoni zid je naspram vas." : ""),
            polja: [["duzina", nz[0] || "Levi zid", 90, 800], ...(L ? [["duzina2", nz[1] || "Čeoni zid", 90, 800]] : []), ...(U ? [["duzina3", nz[2] || "Desni zid", 90, 800]] : [])] },
        { k: "radnaDubina", naslov: "Dubina radne ploče (dubina kuhinje)", opis: "Standardno 600 mm: korpusi su 40 mm plići (560 mm), front ide do ivice radne ploče." + (L ? " Ako na nekom zidu nema prostora (prolaz, vrata), izaberite uži zid i upišite njegovu dubinu – na crtežu odozgo vidite sve dubine." : ""),
            standard: ["radnaDubina", 60, "Standardno 600 mm"], polja: [["radnaDubina", "Druga mera", 40, 70], ...(L && m.uzaZid ? [["uzaDubina", "Dubina užeg zida", 30, 58]] : [])],
            izbori: L ? [["uzaZid", "Uža strana (ako nema prostora):", [["", "Svi zidovi iste dubine"], ...ZIDOVI_MERA(m).map(([v, t]) => [v, "Uži: " + t])], ""]] : [] },
        { k: "plocice", naslov: "Pločice na zidu", opis: m.plociceOdPoda === "da"
            ? "Pločice od poda: donji korpusi, radna ploča i cokla stoje uz lice pločica. Upišite do koje visine od poda idu pločice (gornji naležu na gornju ivicu) i debljinu sa lepkom (standardno 10 mm)."
            : "Donja ivica od poda (radna ploča ide do nje), visina pločica (standardno 600 mm; dno gornjih naleže na gornju ivicu) i debljina sa lepkom (standardno 10 mm). Iza stuba i visokih elemenata nema pločica. Bez pločica: obloga od iverice.",
            polja: m.plociceOdPoda === "da" ? [["plociceVrh", "Gornja ivica od poda", 100, 260], ["plociceDebljina", "Debljina sa lepkom", 0.3, 3]]
                : [["plocice", "Donja ivica", 70, 110], ["plociceVisina", "Visina pločica", 20, 150], ["plociceDebljina", "Debljina sa lepkom", 0.3, 3]], nema: "nema pločica",
            izborKljuc: "plociceOdPoda", izborPod: "ne", izborNaslov: "Pločice:", izbor: [["ne", "Samo iznad radne"], ["da", "Od poda (donji uz pločice)"]] },
        { k: "voda", naslov: "Voda i odvod", opis: "Od levog kraja zida do sredine priključka za vodu/odvod i visina od poda (voda i odvod posebno; obično 500–600 mm).", polja: [["voda", "Udaljenost", 0, 800], ["vodaVisina", "Visina vode od poda", 0, 150], ["odvodVisina", "Visina odvoda od poda", 0, 150]], opciono: ["vodaVisina", "odvodVisina"], zid: L ? "vodaZid" : null, nema: "ne znam" },
        { k: "struja", naslov: "Jaka struja za ploču", opis: "Od levog kraja zida do priključka za ploču i vrsta struje: monofazna 230 V (kabl sa 3 žice) ili trofazna 400 V (5 žica – indukcija pune snage)." + (m.strujaFazaAi ? " AI procena: " + m.strujaFazaAi + "." : ""),
            polja: [["struja", "Udaljenost", 0, 800], ["strujaVisina", "Visina utičnice od poda", 0, 250]], opciono: ["strujaVisina"], zid: L ? "strujaZid" : null, nema: "ne znam", izborKljuc: "strujaFaza", izborNaslov: "Struja:", izbor: [["mono", "Monofazna 230 V"], ["tro", "Trofazna 400 V"], ["ne", "Ne znam"]] },
        ...(L ? [{ k: "slepi", naslov: U ? "Slepi korpusi u uglovima" : "Slepi korpus u uglu", opis: "Na koji zid ide slepi (ugaoni) donji korpus – širina 1000 mm, ide do samog ugla. Na drugom zidu red počinje posle ugla, sa deko maskom 50 mm. Slepi viseći ide na isti zid.",
            izbori: [["slepiAB", `Ugao ${zB[0][1]} / ${zB[1][1]} – slepi ide na:`, [zB[0], zB[1]], "A"], ...(U ? [["slepiBC", `Ugao ${zB[1][1]} / ${zB[2][1]} – slepi ide na:`, [zB[1], zB[2]], "B"]] : [])] }] : []),
        { k: "frizider", naslov: "Frižider", opis: m.frizider === "samostojeci" ? "Samostojeći: upišite sve tri mere frižidera (iz kataloga ili metrom). Zazore dodajem sam: po 5 mm sa strane i 30 mm iznad, pa deko maske i korpus iznad. Ne znate mere → standard 600 × 1860 × 650 mm."
            : m.frizider === "ugradni" ? "Ugradni ide u visoki korpus sa maskama. Upišite meru niše iz uputstva frižidera (širina × visina × dubina, npr. 560 × 1780 × 550 mm) – po njoj se pravi korpus, pregrada i podela vrata. Ne znate → standard 560 × 1780 × 550." : "Da li ide frižider i kakav?",
            izbor: [["samostojeci", "Samostojeći"], ["ugradni", "Ugradni"], ["ne", "Nema frižidera"]],
            izbori: m.frizider === "samostojeci" || m.frizider === "ugradni" ? [...polozajVisokog(m, "friz", "Frižider"), ...(m.frizider === "ugradni" ? [["frizVrata", "Vrata niše:", [[1, "1 vrata"], [2, "2 vrata (zamrzivač dole)"]], 2]] : [])] : [],   // 1 ili 2 vrata (21.12.)
            polja: m.frizider === "samostojeci" ? [["frizSirina", "Širina", 45, 100], ["frizVisina", "Visina", 80, 220], ["frizDubina", "Dubina", 50, 80]] : m.frizider === "ugradni" ? [["frizNisaS", "Širina niše", 45, 70], ["frizVisina", "Visina niše", 80, 200], ["frizNisaD", "Dubina niše", 45, 70]] : [],
            nema: m.frizider === "samostojeci" || m.frizider === "ugradni" ? "ne znam (standard)" : null },
        { k: "kuvanje", naslov: "Rerna i ploča", opis: "Ugradna rerna ispod ploče (niša 595 mm, korpus dubok 510 mm zbog vazduha), u stubu od poda do plafona uz ugradnu ploču, ili samostojeći šporet (niša 600 mm + po 5 mm sa strane).", izbor: [["donji", "Ugradna rerna ispod ploče"], ["stub", "Ugradna rerna u stubu + ploča"], ["sporet", "Samostojeći šporet"], ["ne", "Samo ploča, bez rerne"]],
            izbori: [...(L ? [["plocaZid", "Ploča za kuvanje na zidu:", [["", m.izMerenja && m.struja != null ? "Gde je priključak" : "Auto (naspram sudopere)"], ...ZIDOVI_MERA(m)], ""]] : []),
                ["plocaStrana", "Pozicija ploče na zidu:", [...(m.izMerenja && m.struja != null ? [["struja", "Kod priključka"]] : []), ["levo", "Levo"], ["sredina", "Sredina"], ["desno", "Desno"]], m.izMerenja && m.struja != null ? "struja" : "sredina"],
                ...(m.kuvanje === "stub" ? polozajVisokog(m, "stub", "Stub (rerna)") : [])] },
        { k: "mikrotalasna", naslov: "Mikrotalasna", opis: m.mikrotalasna === "ugradna" ? "Ugradna ide u stub (iznad rerne ili sama), korpus dubok 510 mm. Visina niše iz uputstva: 380 mm (obična) ili 450 mm. Ne znate → 380 mm." : "Ugradna mikrotalasna ide u stub (iznad rerne ili sama).",
            izbor: [["ugradna", "Ugradna (u stubu)"], ["ne", "Nema / samostojeća"]], polja: m.mikrotalasna === "ugradna" ? [["mikroNisa", "Visina niše", 36, 46]] : [],
            izbori: m.mikrotalasna === "ugradna" && m.kuvanje !== "stub" ? polozajVisokog(m, "stub", "Stub (mikrotalasna)") : [] },
        { k: "zica", naslov: "Žičani element (izvlačna žica)", opis: "Uski korpus sa izvlačnom žičanom korpom (za začine, ulje, krpe). Uvek ide odmah uz rernu (ili uz korpus ploče kad je rerna u stubu).",   // pitanje korisnika 21.12.
            izbor: [["ne", "Ne"], ["da", "Da"]],
            izbori: m.zica === "da" ? [["zicaSirina", "Širina žice:", ZICA_SIRINE.map(w => [w, `${w * 10} mm`]), 30], ["zicaStrana", "Uz rernu – sa koje strane:", [["levo", "◀ levo od rerne"], ["desno", "desno od rerne ▶"]], "levo"]] : [] },
        { k: "masina", naslov: "Mašina za sudove", opis: "Mašina za sudove ide pored sudopere. Ugradna dobija front u dezenu kuhinje; samostojeća stoji ispod radne ploče bez fronta i cokle (vidi se aparat).", izbor: [["60", "600 mm"], ["45", "450 mm"], ["ne", "Nema"]],
            izbori: m.masina && m.masina !== "ne" ? [["masinaTip", "Vrsta mašine:", [["ugradna", "Ugradna (front u dezenu)"], ["samostojeca", "Samostojeća (bez fronta)"]], "ugradna"],
                ["masinaStrana", "Strana od sudopere (gledano spreda):", [...(m.izMerenja ? [["odvod", "Po odvodu"]] : []), ["levo", "Levo od sudopere"], ["desno", "Desno od sudopere"]], m.izMerenja ? "odvod" : "desno"]] : [] },
        (() => { const imaStub = m.kuvanje === "stub" || m.mikrotalasna === "ugradna", imaFriz = m.frizider === "ugradni", uz = imaStub || imaFriz;   // vertikalna fioka (tegle, flaše)
            if (m.vf && m.vf !== "ne" && m.vfSirina == null) m.vfSirina = 30;
            const sir = Number(m.vfSirina), van = sir && (sir < 25 || sir > 40);
            return { k: "vf", naslov: "Vertikalna fioka (tegle, flaše)", opis: (m.vf === "visokar" ? (m.vfUz === "friz" || !imaStub ? "Uz frižider ide od poda (svoje nogice), naslonjena na visokar bez maske između; maska spolja." : m.vfPod === "da" ? "Od poda (svoje nogice) do vrha stuba, naslonjena na stub bez maske između; maska spolja." : "U sklopu sa stubom: ispod stuba i fioke je isti donji korpus (fioke), između nema maske; fioka do vrha stuba.") + " Fioka je otvorena na stranu suprotnu od visokara."
                : m.vf === "samostalno" ? (m.vfVar === "B" ? "Od dna donjih do vrha visećih, na kraju zida. Izaberite deko maske." : "Stoji na radnoj ploči do vrha visećih, na kraju zida (deko maska na kraju).")
                : "Uska izvlačna fioka sa policama (po 280–320 mm). Ide uz visokar (stub ili frižider) ili samostalno.") + (van ? " ⚠ Standardna širina je 250–400 mm." : ""),
                izbor: [["ne", "Nema"], ...(uz ? [["visokar", "Uz visokar"]] : []), ["samostalno", "Samostalno"]],
                izbori: m.vf === "visokar" ? [...(imaStub && imaFriz ? [["vfUz", "Uz koji visokar:", [["stub", "Stub (rerna / mikrotalasna)"], ["friz", "Visokar frižidera"]], "stub"]] : []),
                        ...(imaStub && m.vfUz !== "friz" ? [["vfPod", "Kako stoji:", [["ne", "Na zajedničkom korpusu sa stubom"], ["da", "Od poda (svoje nogice)"]], "ne"]] : []),
                        ["vfStrana", "Sa koje strane visokara (gledano spreda):", [["levo", "Levo"], ["desno", "Desno"]], "desno"]]
                    : m.vf === "samostalno" ? [["vfVar", "Gde stoji:", [["A", "Na radnoj ploči"], ["B", "Od dna do vrha"]], "A"],
                        ...(viseZidova(m) ? [["vfZid", "Zid:", ZIDOVI_MERA(m), "A"]] : []),
                        ["vfKraj", "Na kom kraju zida:", [["levo", "Levi kraj"], ["desno", "Desni kraj"]], "levo"],
                        ...(m.vfVar === "B" ? [["vfMaske", "Deko maske:", [["obe", "Sa obe strane"], ["levo", "Samo leva"], ["desno", "Samo desna"]], "obe"]] : [])] : [],
                polja: m.vf && m.vf !== "ne" ? [["vfSirina", "Širina fioke", 15, 60], ["vfVisina", "Visina (prazno = sama)", 40, 280], ["vfDubina", "Dubina (prazno = kao visokar)", 30, 70]] : [], opciono: ["vfVisina", "vfDubina"] }; })(),
        { k: "popupSuko", naslov: "Ugradni pop-up šuko", opis: "Utičnica koja se izvlači iz radne ploče.", izbor: [["da", "Da"], ["ne", "Ne"]] },
        { k: "kanta", naslov: "Ugradna kanta za đubre", opis: "Kanta u korpusu sudopere (Green-line Slide 12 l) – ide u spisak okova.", izbor: [["da", "Da"], ["ne", "Ne"]] },
        { k: "led", naslov: "Dovod struje za LED trake", opis: "Iznad pločica, ispod gornjih: postoji li dovod i prekidač. Udaljenost od levog kraja zida.", izbor: [["prekidac", "Sa prekidačem"], ["bez", "Bez prekidača"], ["nema", "Nema dovoda"]], polja: [["ledOd", "Od levog kraja", 0, 800]], zid: L ? "ledZid" : null },
        { k: "stubOd", naslov: "Stub u zidu (izbočina)" + (m.stubAi ? " – AI ga je video na slikama" : ""), opis: "Od levog kraja zida, širina uz zid i dubina (koliko izlazi iz zida).",
            polja: [["stubOd", "Od levog kraja", 0, 800], ["stubSirina", "Širina", 5, 150], ["stubDubina", "Dubina", 5, 150]], zid: L ? "stubZid" : null, nema: "nema",
            izbori: m.stubSirina > 0 ? [["stubIspred", `Ispred stuba (predlog po dubini: ${60 - (Number(m.stubDubina) || 20) >= 15 ? "plitak korpus" : "maska"}):`, [["korpus", "plitak korpus"], ["police", "otvorene police od poda do plafona"], ["maska", "maska u ravni frontova"]], 60 - (Number(m.stubDubina) || 20) >= 15 ? "korpus" : "maska"]] : [] },
        ...(m.stubSirina > 0 ? [{ k: "stub2Od", naslov: "Drugi stub", opis: "Od levog kraja zida, širina i dubina.",
            polja: [["stub2Od", "Od levog kraja", 0, 800], ["stub2Sirina", "Širina", 5, 150], ["stub2Dubina", "Dubina", 5, 150]], zid: L ? "stub2Zid" : null, nema: "nema" }] : []),
        { k: "aspirator", naslov: "Izvod za aspirator", opis: "Od levog kraja zida do sredine otvora (odvoda) za aspirator i visina sredine otvora od poda (obično 2000–2300mm).", polja: [["aspirator", "Udaljenost", 0, 800], ["aspiratorVisina", "Visina od poda", 100, 400]], zid: L ? "aspiratorZid" : null, nema: "nema / ne znam" },
        { k: "prozorOd", naslov: "Prozor", opis: "Od levog kraja zida, širina, parapet (od poda do donje ivice) i visina prozora. Gornji korpusi staju 20mm od prozora, iznad prozora idu korpusi 20mm iznad njega.",
            polja: [["prozorOd", "Od levog kraja", 0, 800], ["prozorSirina", "Širina", 30, 400], ["prozorParapet", "Parapet", 0, 250], ["prozorVisina", "Visina", 30, 250]], zid: L ? "prozorZid" : null, nema: "nema prozora",
            dodaj: m.prozorSirina > 0 && (Number(m.prozora) || 1) < 2 ? ["＋ Dodaj prozor", () => { m.prozora = 2; }] : null },
        ...[2, 3].filter(n => (Number(m.prozora) || 1) >= n).map(n => ({ k: `prozor${n}Od`, naslov: `Prozor ${n}`, opis: "Od levog kraja zida, širina, parapet (od poda do donje ivice) i visina prozora.",
            polja: [[`prozor${n}Od`, "Od levog kraja", 0, 800], [`prozor${n}Sirina`, "Širina", 30, 400], [`prozor${n}Parapet`, "Parapet", 0, 250], [`prozor${n}Visina`, "Visina", 30, 250]], zid: L ? `prozor${n}Zid` : null,
            nema: "ukloni ovaj prozor", ukloni: () => { for (let j = n; j <= 3; j++) for (const q of ["Od", "Sirina", "Parapet", "Visina"]) m[`prozor${j}${q}`] = q === "Sirina" ? 0 : null; m.prozora = n - 1; },
            dodaj: n < 3 && m[`prozor${n}Sirina`] > 0 && (Number(m.prozora) || 1) === n ? ["＋ Dodaj prozor", () => { m.prozora = n + 1; }] : null })),
        { k: "boksevi", naslov: "Boksevi iznad visećih", opis: "Korpusi sa klapnom nagore od visećih do plafona. " + (boks
                ? `Slobodno iznad pločica (minus 10 mm do plafona, 18 mm lajsna i 18 mm maska): ${mmTxt(vis.slob)}. Predlog za boks: ${mmTxt(vis.boksAuto)}${prozorUBoksu(m) && m.boksIznadProzora !== "ne" ? " (tako da stane iznad prozora)" : ""}, viseći = ostatak (${mmTxt(vis.gornji)}). Dubina se meri od zida – korpus je 50 mm plići. Druga visina se može upisati ovde i kasnije u ⚙ Raspored.`
                  + (vis.boks < 30 || vis.boks > 50 ? ` ⚠ Visina ${mmTxt(vis.boks)} je van preporučenih 300–500 mm (dozvoljeno).` : "")
                : (m.visina > 260 ? "Plafon je viši od 2600mm – preporuka: da." : "Preporuka kad je plafon viši od 2600mm, ili po želji kupca.")),
            izbor: [["da", "Da"], ["ne", "Ne"]], polja: boks ? [["boksVisina", "Visina boksa", 15, 100], ["boksDubina", "Dubina boksa", 30, 60]] : [],
            izbori: boks ? [...(L ? ZIDOVI_MERA(m).map(([v, t]) => ["boksZid" + v, "Boksevi – " + t + ":", [["da", "Ima"], ["ne", "Nema"]], "da"]) : []),
                ...(prozorUBoksu(m) ? [["boksIznadProzora", "Iznad prozora (ima mesta za boks):", [["da", "Boks (klapna nagore)"], ["ne", "Korpus sa vratima"]], "da"]] : []),
                ...(bezB ? [["boksUgao", "Na zidu bez bokseva, viseći:", [["ispod", "Svi ostaju ispod bokseva"], ["ugaoni", "Samo ugaoni je niži"], ["front", "Svi do plafona"]], "ispod"]] : []),
                ["boksCrevo", "Iznad aspiratora (crevo iza boksa):", [["0", "Pun boks"], ["10", "Plići 100 mm"], ["15", "Plići 150 mm"]], "0"],
                ["boksCrevoStrana", "Crevo ide od aspiratora ka (plići su i boksevi do kraja zida):", [["kraj", "Bližem kraju zida"], ["levo", "Levom kraju"], ["desno", "Desnom kraju"]], "kraj"]] : [] },
        { k: "radnaVisina", naslov: "Visina radne ploče", opis: "Standardno 850 mm – ili upišite drugu meru pored" + (m.plocice ? ` (donja ivica pločica je na ${mmTxt(m.plocice)}).` : " (za više osobe 900–950 mm).")
            + (boks ? ` Viseći dobijaju ostatak do boksa (${mmTxt(vis.gornji)}).` : ""),
            standard: ["radnaVisina", 85, "Standardno 850 mm"],
            polja: [["radnaVisina", "Druga mera", 80, 100], ...(boks ? [] : [["gornjiVisina", "Visina visećih (standardno 720 mm)", 40, 130]])] },
    ].map((x, i) => [x, i]).sort((a, b) => mesto(a[0]) - mesto(b[0]) || a[1] - b[1]).map(([x]) => x);
}
// Slike prostora sa ucrtanom merom (AI vraća položaj mere na svakoj slici gde se vidi)
function slikeSaMerom(p, sl, kljuc, vrednost) {
    const linije = ((p.ai && p.ai.analiza && p.ai.analiza.mereNaSlikama) || []).filter(x => x && x.mera === kljuc);
    if (!sl.length) return null;
    const kartice = sl.map((s, i) => {
        const l = linije.filter(x => Number(x.slika) === i);
        const url = URL.createObjectURL(s.blob);
        const omot = h("div", { class: "slika-mera" + (l.length ? "" : " bez-mere") }, h("img", { src: url, alt: "" }));
        if (l.length) {
            const NS = "http://www.w3.org/2000/svg", svgEl = document.createElementNS(NS, "svg");
            svgEl.setAttribute("viewBox", "0 0 1000 1000"); svgEl.setAttribute("preserveAspectRatio", "none");
            for (const x of l) {
                const el = (t, at) => { const e = document.createElementNS(NS, t); Object.entries(at).forEach(([k, v]) => e.setAttribute(k, v)); svgEl.append(e); };
                el("line", { x1: x.x1, y1: x.y1, x2: x.x2, y2: x.y2, stroke: "#fff", "stroke-width": 14, "vector-effect": "non-scaling-stroke", "stroke-linecap": "round", opacity: .8 });
                el("line", { x1: x.x1, y1: x.y1, x2: x.x2, y2: x.y2, stroke: "#d2322d", "stroke-width": 5, "vector-effect": "non-scaling-stroke", "stroke-linecap": "round" });
                [[x.x1, x.y1], [x.x2, x.y2]].forEach(([cx, cy]) => el("circle", { cx, cy, r: 9, fill: "#d2322d", stroke: "#fff", "stroke-width": 3, "vector-effect": "non-scaling-stroke" }));
            }
            omot.append(svgEl);
            if (vrednost != null) omot.append(h("span", { class: "oznaka-mere" }, mmTxt(vrednost)));
        } else omot.append(h("span", { class: "oznaka-mere siva" }, "ne vidi se"));
        return omot;
    });
    kartice.forEach((k, i) => { k.style.cursor = "zoom-in"; k.onclick = () => galerijaPreko(kartice, i); });   // dodir: cela slika, prevlačenje levo/desno
    return stranice(kartice, 4, k => k, "slike-traka", slikeSaMerom.stanje || (slikeSaMerom.stanje = { s: 0 }));
}
const mmTxt = cm => Math.round(cm * 10) + "mm";
// crtež odozgo (L / П): zidovi sa dubinom radne ploče; uži zid i aktivna mera crveno, prolaz između redova
function osnovaDubina(m, aktivna) {
    const U = m.oblik === "U", nz = ZIDOVI_MERA(m), d0 = m.radnaDubina || 60, dz = z => (m.uzaZid === z && m.uzaDubina > 0 ? m.uzaDubina : d0);
    const A = m.duzina || 300, B = m.duzina2 || 240, C = U ? (m.duzina3 || 240) : 0, W = B, Hh = Math.max(A, C), f = Math.max(W, Hh) / 22;
    const ime = z => ((nz.find(([v]) => v === z) || ["", z])[1]);
    const crv = z => m.uzaZid === z || (!m.uzaZid && aktivna === "radnaDubina"), boja = z => crv(z) ? "#d2322d" : "#8a8780";
    let o = `<rect x="${-f}" y="${-f}" width="${W + 2 * f}" height="${f}" fill="#b3b0a8"/><rect x="${-f}" y="0" width="${f}" height="${A}" fill="#b3b0a8"/>` + (U ? `<rect x="${W}" y="0" width="${f}" height="${C}" fill="#b3b0a8"/>` : "");
    const traka = (x, y, w, hh, z) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="#d4a967" stroke="${crv(z) ? "#d2322d" : "#7a5a2a"}" stroke-width="${crv(z) ? f / 5 : f / 12}"/>`;
    o += traka(0, 0, dz("A"), A, "A") + traka(dz("A"), 0, W - dz("A"), dz("B"), "B") + (U ? traka(W - dz("C"), dz("B"), dz("C"), C - dz("B"), "C") : "");
    const tx = (x, y, s, z, anc = "middle") => `<text x="${x}" y="${y}" font-size="${f * 0.95}" text-anchor="${anc}" fill="${boja(z)}" font-weight="${crv(z) ? 700 : 500}">${s}</text>`;
    o += tx(dz("A") + f * 0.6, A / 2, `${ime("A")} ${Math.round(dz("A") * 10)}`, "A", "start") + tx(W / 2, dz("B") + f * 1.4, `${ime("B")} ${Math.round(dz("B") * 10)}`, "B")
        + (U ? tx(W - dz("C") - f * 0.6, C / 2, `${ime("C")} ${Math.round(dz("C") * 10)}`, "C", "end") : "");
    if (U) o += `<text x="${W / 2}" y="${Hh * 0.8}" font-size="${f * 0.9}" text-anchor="middle" fill="#8a8780">prolaz ${Math.round((W - dz("A") - dz("C")) * 10)} mm</text>`;
    o += `<text x="${W / 2}" y="${-f * 1.6}" font-size="${f * 0.85}" text-anchor="middle" fill="#8a8780">odozgo – dubina radne ploče po zidu (mm)</text>`;
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", `${-f * 2} ${-f * 3} ${W + f * 4} ${Hh + f * 4}`); s.setAttribute("class", "ilu ilu-velika"); s.setAttribute("preserveAspectRatio", "xMidYMid meet"); s.innerHTML = o; return s;
}
// Radna visina iz mera: upisana, inače donja ivica pločica, inače 850 mm
const radnaIzMera = m => m.radnaVisina ?? m.plocice ?? 85;
// Razmak radna → gornji: sa pločicama dno gornjih je na gornjoj ivici pločica, bez pločica 600 mm
const razmakIzMera = m => m.plocice ? Math.round((m.plocice + (m.plociceVisina || 60) - radnaIzMera(m)) * 10) / 10 : 60;
const dim = cm => cm == null ? "?" : String(Math.round(cm * 10));
// jedna mera ili izbor rečima (pregled mera i predlog u Rasporedu)
function tekstMere(m, x) {
    const imeZ = z => (ZIDOVI_MERA(m).find(([k]) => k === z) || ["", ""])[1], kr = s => s === "levo" ? "levi kraj" : "desni kraj";   // zid i pozicija elementa u pregledu
    const pozTxt = k => k === "frizider" && (m.frizider === "samostojeci" || m.frizider === "ugradni") ? ` · ${viseZidova(m) ? imeZ(m.frizZid || ZIDOVI_MERA(m).slice(-1)[0][0]) + ", " : ""}${kr(m.frizKraj || "desno")}`
        : k === "kuvanje" ? ` · ploča ${viseZidova(m) && m.plocaZid ? imeZ(m.plocaZid) + ", " : ""}${m.izMerenja && m.struja != null && (!m.plocaStrana || m.plocaStrana === "struja") ? "kod priključka" : m.plocaStrana || "sredina"}` + (m.kuvanje === "stub" ? ` · stub ${viseZidova(m) ? imeZ(m.stubZid || "A") + ", " : ""}${kr(m.stubKraj || "levo")}` : "")
        : k === "mikrotalasna" && m.mikrotalasna === "ugradna" && m.kuvanje !== "stub" ? ` · stub ${viseZidova(m) ? imeZ(m.stubZid || "A") + ", " : ""}${kr(m.stubKraj || "levo")}` : "";
    const zidTxt = z => viseZidova(m) ? " (" + (ZIDOVI_MERA(m).find(([k]) => k === (z || "A")) || ["", "levi zid"])[1] + ")" : "";
    return (
    x.k === "visina" ? `${mmTxt(m.visina)} · ${m.oblik === "U" ? "П – tri zida" : m.oblik === "L" ? "L – dva zida" : "ravna"}` :
    x.k === "duzina" ? [m.duzina, ...(viseZidova(m) ? [m.duzina2] : []), ...(m.oblik === "U" ? [m.duzina3] : [])].map(v => mmTxt(v)).join(" / ") :
    x.k === "plocice" ? (m.plocice ? (m.plociceOdPoda === "da" ? `od poda do ${mmTxt(m.plocice + (m.plociceVisina || 60))}` : `od ${mmTxt(m.plocice)}, visina ${mmTxt(m.plociceVisina || 60)}`) + `, debljina ${mmTxt(m.plociceDebljina ?? 1)}` : "nema (obloga od iverice)") :
    x.k === "radnaVisina" ? `radna ${mmTxt(radnaIzMera(m))} · ` + (m.boksevi === "da" ? `boks ${mmTxt(visineIzMera(m).boks)}, viseći ${mmTxt(visineIzMera(m).gornji)}` : `viseći ${mmTxt(m.gornjiVisina ?? 72)}`) :
    x.k === "radnaDubina" ? mmTxt(m.radnaDubina || 60) + (viseZidova(m) && m.uzaZid ? ` · uži ${(ZIDOVI_MERA(m).find(([v]) => v === m.uzaZid) || ["", m.uzaZid])[1]} ${mmTxt(m.uzaDubina || 45)}` : "") :
    /^prozor\dOd$/.test(x.k) ? (() => { const q = x.k.slice(0, 7); return m[q + "Sirina"] > 0 ? `od ${mmTxt(m[q + "Od"] || 0)}, ${mmTxt(m[q + "Sirina"])} × ${mmTxt(m[q + "Visina"] || 140)}, parapet ${mmTxt(m[q + "Parapet"] ?? 90)}${zidTxt(m[q + "Zid"])}` : "nema"; })() :
    x.k === "voda" ? (m.voda == null ? "ne znam" : mmTxt(m.voda) + zidTxt(m.vodaZid) + (m.vodaVisina != null ? ", voda " + mmTxt(m.vodaVisina) : "") + (m.odvodVisina != null ? ", odvod " + mmTxt(m.odvodVisina) : "")) :
    x.k === "struja" ? (m.struja == null ? "ne znam" : mmTxt(m.struja) + zidTxt(m.strujaZid) + (m.strujaVisina != null ? ", visina " + mmTxt(m.strujaVisina) : "")) + " · " + ({ mono: "monofazna 230 V", tro: "trofazna 400 V" }[m.strujaFaza] || "faza: ne znam") :
    x.k === "frizider" ? (m.frizider === "samostojeci" ? "samostojeći " + (m.frizSirina ? `${mmTxt(m.frizSirina)} × ${mmTxt(m.frizVisina || 186)} × ${mmTxt(m.frizDubina || 65)}` : "600 × 1860 × 650 (standard)") : m.frizider === "ugradni" ? `ugradni, niša ${Math.round((Number(m.frizNisaS) || 56) * 10)}×${Math.round((Number(m.frizVisina) || 178) * 10)}×${Math.round((Number(m.frizNisaD) || 55) * 10)} mm, ${Number(m.frizVrata) === 1 ? "1 vrata" : "2 vrata"}` : "nema") :
    x.k === "zica" ? (m.zica === "da" ? `da, ${mmTxt(Number(m.zicaSirina) || 30)}, ${m.zicaStrana === "desno" ? "desno" : "levo"} od rerne` : "ne") :
    x.k === "mikrotalasna" ? (m.mikrotalasna === "ugradna" ? `ugradna, niša ${mmTxt(Number(m.mikroNisa) || 38)}` : "nema / samostojeća") :
    x.k === "vf" ? (m.vf === "visokar" ? `uz ${m.vfUz === "friz" ? "frižider" : "stub"}${m.vfUz !== "friz" && m.vfPod !== "da" ? " (zajednički korpus)" : ", od poda"}, ${m.vfStrana === "levo" ? "levo" : "desno"}, ${mmTxt(m.vfSirina || 30)}` : m.vf === "samostalno" ? `${m.vfVar === "B" ? "od dna do vrha" : "na radnoj ploči"}, ${m.vfKraj === "desno" ? "desni" : "levi"} kraj, ${mmTxt(m.vfSirina || 30)}` : "nema") :
    x.k === "stubIspred" ? ({ police: "otvorene police", maska: "maska" }[m.stubIspred] || "plitak korpus") :
    x.k === "slepi" ? [m.slepiAB || "A", ...(m.oblik === "U" ? [m.slepiBC || "B"] : [])].map(q => (ZIDOVI_MERA(m).find(([v]) => v === q) || ["", ""])[1]).join(" i ") :
    x.k === "masina" && m.masina && m.masina !== "ne" ? `${Number(m.masina) * 10} mm, ${m.masinaTip === "samostojeca" ? "samostojeća" : "ugradna"}, ${m.izMerenja && !["levo", "desno"].includes(m.masinaStrana) ? "strana po odvodu" : `${m.masinaStrana === "levo" ? "levo" : "desno"} od sudopere`}` :
    x.k === "boksevi" ? (m.boksevi === "da" ? `da, visina ${mmTxt(visineIzMera(m).boks)}, dubina ${mmTxt(m.boksDubina || 45)}${viseZidova(m) && ZIDOVI_MERA(m).some(([v]) => m["boksZid" + v] === "ne") ? ", bez: " + ZIDOVI_MERA(m).filter(([v]) => m["boksZid" + v] === "ne").map(([, t]) => t).join(", ") : ""}${prozorUBoksu(m) ? (m.boksIznadProzora === "ne" ? ", iznad prozora korpus" : ", iznad prozora boks") : ""}${m.bokseviZid && m.bokseviZid !== "svi" ? `, samo zid ${m.bokseviZid}` : ""}${Number(m.boksCrevo) ? `, plići ${Number(m.boksCrevo) * 10}mm od aspiratora ka ${m.boksCrevoStrana === "levo" ? "levom" : m.boksCrevoStrana === "desno" ? "desnom" : "bližem"} kraju` : ""}` : "ne") :
    x.k === "led" ? ((m.led === "prekidac" ? "sa prekidačem" : m.led === "bez" ? "bez prekidača" : "nema") + (m.led && m.led !== "nema" && m.ledOd != null ? `, od ${mmTxt(m.ledOd)}` : "")) :
    x.k === "stubOd" || x.k === "stub2Od" ? (() => { const q = x.k === "stubOd" ? "stub" : "stub2"; return m[q + "Sirina"] > 0 ? `od ${mmTxt(m[q + "Od"] || 0)}, ${dim(m[q + "Sirina"])}×${dim(m[q + "Dubina"])}mm${zidTxt(m[q + "Zid"])}` + (q === "stub" ? ` · ispred: ${{ police: "otvorene police", maska: "maska" }[m.stubIspred] || "plitak korpus"}` : "") : "nema"; })() :
    x.k === "frizSirina" ? (m.frizSirina ? `${mmTxt(m.frizSirina)} × ${mmTxt(m.frizVisina || 186)} × ${mmTxt(m.frizDubina || 65)} (š × v × d)` : "ne znam") :
    x.k === "prozorOd" ? (m.prozorSirina ? `od ${mmTxt(m.prozorOd)}, ${mmTxt(m.prozorSirina)} × ${mmTxt(m.prozorVisina || 140)}, parapet ${mmTxt(m.prozorParapet)}${zidTxt(m.prozorZid)}` : "nema") :
    x.k === "otvaranje" ? (OTVARANJA.find(([v]) => v === (m.otvaranje || "rucica")) || ["", ""])[1] + (m.otvaranje === "golaAlu" ? (m.golaBoja === "crna" ? ", crne" : ", aluminijum") : "") + (/^gola/.test(m.otvaranje || "") && m.lajsnaPreko === "da" ? ", lajsna prelazi preko mašine i rerne" : "") :
    x.izbor && !x.polja ? ((x.izbor.find(([v]) => v === m[x.k]) || [null, "nije izabrano"])[1]) :
    m[x.k] == null ? "ne znam" : mmTxt(m[x.k]) + (x.zid ? zidTxt(m[x.zid]) : "")) + pozTxt(x.k);
}
// odgovori iz pitanja → opcije rasporeda (menja i vraća o)
function opcijeIzMera(m, o) {
    Object.assign(o, { radnaVisina: radnaIzMera(m), razmak: razmakIzMera(m), oblik: m.oblik, duzina: m.duzina, duzina2: m.duzina2, duzina3: m.duzina3, naziviZidova: m.nazivi || null, ulogeZidova: m.uloge || null });   // izmerena radna visina; gornji počinju iznad pločica
    if (m.radnaDubina) { o.radnaSirina = m.radnaDubina; o.donjiDubina = Math.round((m.radnaDubina - 4) * 10) / 10; }   // dubina radne = dubina kuhinje, korpus 40 mm plići
    o.dubineZidova = viseZidova(m) && m.uzaZid && m.uzaDubina > 0 ? { [m.uzaZid]: m.uzaDubina } : {};   // uža strana L/П
    for (const kl of ["frizZid", "frizKraj", "stubZid", "stubKraj", "plocaZid", "plocaStrana", "stubIspred"]) { if (m[kl]) o[kl] = m[kl]; else delete o[kl]; }   // zid i pozicija elemenata iz mera
    o.slepiAB = viseZidova(m) ? m.slepiAB || "A" : null; o.slepiBC = m.oblik === "U" ? m.slepiBC || "B" : null;   // zid slepog korpusa po uglu
    o.masinaStrana = m.masina && m.masina !== "ne" ? m.masinaStrana || (Mer.zaRaspored(m, 0).poMerenju ? "odvod" : "desno") : null;
    if (m.frizider) o.frizider = m.frizider;                      // uređaji iz pitanja u merama
    if (m.frizider === "ugradni") { const mmv = (v, d) => Math.round((Number(v) || d) * 10); o.nise = { ...(o.nise || {}), frizider: { ...((o.nise || {}).frizider || {}), u: true, s: mmv(m.frizNisaS, 56), v: mmv(m.frizVisina, 178), d: mmv(m.frizNisaD, 55) } }; o.frizVrata = Number(m.frizVrata) || 2; }   // niša i vrata frižidera iz mera (21.12.)
    if (m.kuvanje) o.rerna = m.kuvanje;
    if (m.otvaranje) postaviOtvaranje(o, m.otvaranje);               // „Ručice“
    if (m.lajsnaPreko) o.lajsnaPreko = m.lajsnaPreko === "da";
    if (m.golaBoja) o.golaBoja = m.golaBoja;
    if (m.mikrotalasna) o.mikrotalasna = m.mikrotalasna;
    o.zica = m.zica === "da"; o.zicaSirina = Number(m.zicaSirina) || 30; o.zicaStrana = m.zicaStrana || "levo";   // žičani element uz rernu (pitanje u merama, 21.12.)
    if (m.popupSuko) o.popupSuko = m.popupSuko === "da";
    if (m.kanta) o.kanta = m.kanta === "da";
    if (m.boksevi) o.boksevi = m.boksevi === "da";
    if (m.gornjiVisina != null) o.gornjiVisina = m.gornjiVisina;           // visina visećih iz pitanja (standard 720 mm)
    o.boksVisina = m.boksevi === "da" && m.boksVisina > 0 ? m.boksVisina : null;   // visina boksa iz mera (1/3 prostora iznad pločica ili upisana)
    if (m.boksevi === "da" && m.boksDubina != null) o.boksDubina = m.boksDubina;
    if (m.boksevi === "da" && m.boksCrevo != null) o.boksCrevo = Number(m.boksCrevo) || 0;   // boks iznad aspiratora plići (crevo iza)
    if (m.boksevi === "da" && m.boksCrevoStrana) o.boksCrevoStrana = m.boksCrevoStrana;   // plići i boksevi od aspiratora do kraja zida (ka otvoru)
    if (m.bokseviZid) o.bokseviZid = m.boksevi === "da" ? m.bokseviZid : "svi";   // boksevi samo na jednom zidu
    if (viseZidova(m) && ZIDOVI_MERA(m).some(([v]) => m["boksZid" + v])) { o.bokseviZidovi = ZIDOVI_MERA(m).map(([v]) => v).filter(v => m["boksZid" + v] !== "ne"); o.bokseviZid = "svi"; if (!o.bokseviZidovi.length) o.boksevi = false; }   // boksevi po zidu (ima / nema)
    o.boksIznadProzora = m.boksevi === "da" && prozorUBoksu(m) ? (m.boksIznadProzora || "da") : "ne";
    o.boksUgao = m.boksevi === "da" && viseZidova(m) && ZIDOVI_MERA(m).some(([v]) => m["boksZid" + v] === "ne") ? (m.boksUgao || "ispod") : null;   // zid bez bokseva: ispod / ugaoni / front
    for (const k of ["frizSirina", "frizVisina", "frizDubina"]) if (m[k] != null) o[k] = m[k];   // mere frižidera i ugradnih uređaja
    if (m.masina) o.masina = m.masina === "ne" ? 0 : Number(m.masina);
    o.masinaTip = m.masinaTip === "samostojeca" && m.masina !== "ne" ? "samostojeca" : "ugradna";   // mašina za sudove: ugradna (front) ili samostojeća
    Object.assign(o, { vf: m.vf && m.vf !== "ne" ? m.vf : null, vfUz: m.vfUz || (m.kuvanje === "stub" || m.mikrotalasna === "ugradna" ? "stub" : "friz"), vfStrana: m.vfStrana || "desno",   // vertikalna fioka
        vfVar: m.vfVar || "A", vfZid: m.vfZid || "A", vfKraj: m.vfKraj || "levo", vfMaske: m.vfMaske || "obe", vfSirina: Number(m.vfSirina) || 30,
        vfPod: m.vfUz === "friz" || !(m.kuvanje === "stub" || m.mikrotalasna === "ugradna") ? "da" : m.vfPod || "ne", vfVisina: Number(m.vfVisina) || null, vfDubina: Number(m.vfDubina) || null });
    if (m.mikroNisa) o.mikroNisa = Number(m.mikroNisa);
    const duzVode = { A: m.duzina, B: m.duzina2, C: m.duzina3 }[viseZidova(m) ? (m.vodaZid || "A") : "A"];
    if (m.voda != null) { const u = m.voda / duzVode; o.sudopera = Mer.zaRaspored(m, 0).poMerenju ? "odvod" : u < .35 ? "levo" : u > .65 ? "desno" : "sredina"; if (viseZidova(m)) o.sudoperaZid = m.vodaZid || "A"; }
    return o;
}
const vfKljuc = o => o.vf === "visokar" || (o.vf === "samostalno" && o.vfVar === "B") ? [o.vf, o.vfUz, o.vfPod, o.vfStrana, o.vfZid, o.vfKraj, o.vfMaske, o.vfSirina, o.vfVisina, o.vfDubina].join(":") : "";
// obrnuto: ono što je menjano u ⚙ Raspored vraća se u odgovore, da pitanje uvek pokaže sadašnje stanje
function izOpcijaUMere(m, po) {
    const w = structuredClone(m), o = po || {}, da = v => v ? "da" : "ne", im = (k, v) => { if (v != null) w[k] = v; };
    w.otvaranje = otvaranje(o); if (o.lajsnaPreko != null) w.lajsnaPreko = da(o.lajsnaPreko); if (o.golaBoja) w.golaBoja = o.golaBoja;
    if (o.frizider && m.frizider && o.frizider !== m.frizider) w.frizVisina = null;   // visina niše i visina samostojećeg nisu ista mera
    im("frizider", o.frizider); im("kuvanje", o.rerna === "visokar" ? "stub" : o.rerna); im("mikrotalasna", o.mikrotalasna); im("mikroNisa", o.mikroNisa);
    for (const k of ["popupSuko", "kanta", "zica", "boksevi"]) if (o[k] != null) w[k] = da(o[k]);
    for (const k of ["zicaSirina", "zicaStrana", "masinaTip", "masinaStrana", "frizVrata", "slepiAB", "slepiBC", "boksDubina", "boksCrevoStrana"]) im(k, o[k]);
    if (o.masina != null) w.masina = o.masina ? String(o.masina) : "ne";
    for (const k of ["frizZid", "frizKraj", "stubZid", "stubKraj", "plocaZid", "plocaStrana", "stubIspred"]) { if (o[k]) w[k] = o[k]; else delete w[k]; }
    if (w.frizider === "ugradni") { const n = (o.nise || {}).frizider || {}; if (n.u) { im("frizNisaS", n.s && n.s / 10); im("frizVisina", n.v && n.v / 10); im("frizNisaD", n.d && n.d / 10); } }
    else for (const k of ["frizSirina", "frizVisina", "frizDubina"]) im(k, o[k]);
    if (o.gornjiVisina != null) w.gornjiVisina = Number(o.gornjiVisina) || null;
    if (o.radnaSirina) w.radnaDubina = o.radnaSirina;
    if (o.dubineZidova) { const [u] = Object.entries(o.dubineZidova); w.uzaZid = u ? u[0] : ""; if (u) w.uzaDubina = u[1]; }
    if (o.radnaVisinaRucno && o.radnaVisina) w.radnaVisina = o.radnaVisina;
    if (o.boksevi) {
        w.boksVisina = o.boksVisina || null; if (o.boksCrevo != null) w.boksCrevo = String(o.boksCrevo); im("boksIznadProzora", o.boksIznadProzora); im("boksUgao", o.boksUgao);
        const sa = (o.bokseviZidovi || []).length ? o.bokseviZidovi : ["A", "B", "C"].includes(o.bokseviZid) ? [o.bokseviZid] : null;
        if (viseZidova(w)) for (const [v] of ZIDOVI_MERA(w)) { if (sa) w["boksZid" + v] = da(sa.includes(v)); else delete w["boksZid" + v]; }
        delete w.bokseviZid;
    }
    if (o.vf !== undefined) w.vf = o.vf || "ne";
    if (o.vf) for (const k of ["vfUz", "vfStrana", "vfVar", "vfZid", "vfKraj", "vfMaske", "vfSirina", "vfPod", "vfVisina", "vfDubina"]) im(k, o[k]);
    return w;
}
function karticaMera(p, sl = [], rez = null) {   // rez: samo jedno pitanje u prozoru iz Rasporeda (radi na kopiji mera)
    if (!p.mere) p.mere = pocetneMere(p);
    const m = p.mere;
    { const izZ = oblikIzZidova(p.zidoviKuhinje); if (izZ && !izZ.greska && izZ.oblik === m.oblik) { m.uloge = izZ.uloge; m.nazivi = izZ.nazivi; } }
    m.pogled = m.pogled || "3d";
    const sacuvaj = () => rez ? null : projekti.sacuvaj(p);
    const telo = h("div");
    function potvrdjeneSet() {
        const s = new Set(m.potvrdjeneMere || []);
        if (s.has("prozorOd")) { s.add("prozorSirina"); s.add("prozorParapet"); }
        return s;
    }
    // visine, pločice, boksevi i frižider: crtež u razmeri po upisanim merama (aktivna mera crvena); ostalo: prostor u razmeri (3D ili zidovi spreda)
    const PRESEK_MERE = ["radnaDubina", "radnaVisina", "gornjiVisina", "boksVisina", "boksDubina", "plocice", "plociceVrh", "frizSirina", "frizVisina", "frizDubina"];
    const VISINE_SPREDA = ["radnaVisina", "gornjiVisina", "boksVisina"];   // osnovno pravilo: visine se podešavaju uz sve zidove spreda (linije ivica, preklapanje sa prozorom crveno)
    const nacrt = aktivna => (VISINE_SPREDA.includes(aktivna) && m.duzina > 0 && crtajProstor(m, aktivna, potvrdjeneSet())) || ((aktivna === "radnaDubina" || aktivna === "uzaDubina") && viseZidova(m) && osnovaDubina(m, aktivna)) || (PRESEK_MERE.includes(aktivna) && iluURazmeri(aktivna, m)) || (m.pogled === "3d" ? crtajProstor3D(m, aktivna, potvrdjeneSet()) : crtajProstor(m, aktivna, potvrdjeneSet()));
    function crtaj() {
        const koraci = rez ? pitanjaRasporeda(m) : koraciProjekta(p, m);
        if (!Number.isInteger(m.korak) || m.korak < 0) m.korak = m.potvrdjeno ? koraci.length : 0;   // bez zapamćenog koraka: pregled (potvrđene mere) ili prvo pitanje
        if (m.korak > koraci.length) m.korak = koraci.length;
        const kraj = !rez && m.korak >= koraci.length;
        const kk = kraj ? null : rez ? koraci.find(x => x.k === rez.k) || koraci[0] : koraci[m.korak];
        if (kk && kk.k === "radnaVisina" && m.radnaVisina == null) m.radnaVisina = radnaIzMera(m);   // predlog: donja ivica pločica ili 850 mm
        if (kk && kk.k === "radnaVisina" && m.boksevi !== "da" && m.gornjiVisina == null) m.gornjiVisina = 72;   // standard 720 mm (menja se upisom)
        if (kk && kk.k === "boksevi" && m.boksevi === "da" && m.boksDubina == null) m.boksDubina = 45;   // standard 450 mm
        if (kk && kk.k === "mikrotalasna" && m.mikrotalasna === "ugradna" && m.mikroNisa == null) m.mikroNisa = 38;   // niša 380 mm
        if (kk && kk.k === "radnaDubina" && m.radnaDubina == null) m.radnaDubina = 60;   // radna ploča 600 mm
        if (kk && kk.k === "radnaDubina" && m.uzaZid && m.uzaDubina == null) m.uzaDubina = 45;   // uži zid: predlog 450 mm
        if (kk && kk.k === "plocice" && m.plociceOdPoda === "da" && m.plocice && m.plociceVrh == null) m.plociceVrh = Math.round((m.plocice + (m.plociceVisina || 60)) * 10) / 10;
        const aktivna = kk && kk.polja && kk.polja.length ? kk.polja[0][0] : kk && kk.k;
        if (kk && kk.k === "voda" && m.voda != null && m.vodaVisina == null) m.vodaVisina = 55;   // predlog: voda 550 mm od poda
        if (kk && kk.k === "struja" && m.struja != null && m.strujaVisina == null) m.strujaVisina = 60;   // predlog: utičnica 600 mm od poda
        const crtez = h("div", { class: "crtez rasiri" }, nacrt(aktivna));
        const pogledi = h("div", { class: "cipovi pogledi" }, ...[["3d", "3D prostor"], ["zidovi", "Zidovi spreda"], ...(p.merenje ? [] : [["uredi", "🧱 Uredi zidove"]])].map(([v, t]) =>
            h("button", { class: "cip" + (m.pogled === v ? " aktivan" : ""), onclick: () => { m.pogled = v; sacuvaj(); crtaj(); } }, t)),
            h("button", { class: "cip", onclick: () => otvoriList("📐 Mere prostora", h("p", { class: "opis" }, "Ovo je zamišljeni prostor sa merama " + (m.procena ? "koje je AI procenio sa slika" : "koje treba da proverite") + ". Izmerite metrom i ispravite mere jednu po jednu – predlozi rasporeda se rade tek po potvrđenim merama."), h("p", { class: "opis" }, "Crveno: mera koju sada unosite · zeleno: potvrđene · ≈ procena. Na slikama je mera ucrtana crvenom linijom (posle AI analize).")) }, "ℹ"));
        const slikeDeo = h("div");
        const osveziSlike = kl => slikeDeo.replaceChildren(...bez(kk ? slikeSaMerom(p, sl, kl, m[kl]) : null));
        const dalje = (naPregled = false) => { for (const k of [kk.k, ...(kk.polja || []).map(([kl]) => kl)]) if (!m.potvrdjeneMere.includes(k)) m.potvrdjeneMere.push(k); if (rez) { rez.gotovo(m); return; } delete m.izPregleda; if (naPregled) m.korak = koraci.length; else m.korak++; m.potvrdjeno = false; sacuvaj(); crtaj(); };   // izmena jedne mere iz pregleda: posle „Tačno“ nazad na pregled, ostale mere ostaju
        let deo;
        if (kraj) {
            const red = (t, v, i) => h("button", { class: "mera-red", onclick: () => { if (p.merenje) { poruka("Ova mera je iz merenja – ispravite je u MIST Merenju i učitajte ponovo."); return; } m.korak = i; m.izPregleda = true; m.potvrdjeno = false; sacuvaj(); crtaj(); } }, h("span", {}, t.replace(/^Dužina – /, "").replace(/ \(za ploču za kuvanje\)/, "")), h("b", {}, v));
            const greske = proveraMera(m).filter(g => !p.merenje || (Mer.IZ_MERENJA.has(g.k) && !g.tekst.startsWith("Elementi (")));
            const iz = p.merenje ? koraciMera(m).filter(x => Mer.IZ_MERENJA.has(x.k)) : koraci;
            deo = h("div", { class: "mera-forma" },
                h("h2", {}, p.merenje ? "Izmereno " : "Provera svih mera ", h("span", { class: "sitno" }, p.merenje ? "(ispravlja se u MIST Merenju)" : "(dodirnite meru da je promenite)")),
                h("div", { class: "mere-rez" }, ...iz.map((x, i) => red(x.naslov,
                    tekstMere(m, x), i))),
                p.merenje ? h("p", { class: "opis" }, "Frižider, rerna, mašina, boksevi i visine su u Rasporedu: tamo dobijate gotov predlog i svaku stavku možete da izmenite.") : null,
                upozorenjeProlaza(m),
                greske.length ? h("div", { class: "upozorenje-mera" }, h("b", {}, `⚠️ ${greske.length === 1 ? "Jedna mera nije" : greske.length + " mere nisu"} u redu – ispravite:`),
                    ...greske.map(gr => h("button", { class: "mera-red greska", onclick: () => { const i = koraci.findIndex(x => x.k === gr.k); if (i < 0 && p.merenje) { poruka("Ova mera je iz merenja – ispravite je u MIST Merenju i učitajte ponovo."); return; } m.korak = i < 0 ? 0 : i; m.izPregleda = true; m.potvrdjeno = false; sacuvaj(); crtaj(); } }, h("span", {}, gr.tekst), h("b", {}, "Ispravi ›")))) : null,
                m.potvrdjeno ? h("p", { class: "napomena" }, "✅ Mere su potvrđene. Predlozi rasporeda se rade po ovim merama (korak 4).") : null,
                m.potvrdjeno && window.sketchup && window.sketchup.nacrtaj_prostor ? h("button", { class: "glavno", onclick: () => { poruka("📐 Crtam prostor u SketchUp-u…"); window.sketchup.nacrtaj_prostor(JSON.stringify(skicaProstora(p))); } }, "📐 Nacrtaj prostor u SketchUp-u") : null,
                h("div", { class: "red" },
                    ...(koraci.length ? [h("button", { onclick: () => { m.korak = koraci.length - 1; sacuvaj(); crtaj(); } }, "‹")] : []),
                    h("button", { class: "glavno rasiri", onclick: async () => {
                        if (greske.length && !m.ipakPotvrdi) { const i = koraci.findIndex(x => x.k === greske[0].k); poruka("⚠️ " + greske[0].tekst); m.korak = i < 0 ? (p.merenje ? m.korak : 0) : i; m.ipakPotvrdi = true; sacuvaj(); crtaj(); return; }   // prvi put: vrati na meru koja nije u redu
                        const zadrzi = potvrdiMere(p, m);
                        await sacuvaj();
                        poruka(zadrzi ? "Mere su potvrđene – raspored je zadržan i prilagođen novim merama." : p.merenje ? "Mere su preuzete – raspored je nacrtan, proverite predlog." : "Mere su potvrđene – sada AI pravi predloge po njima.");
                        location.hash = `#/p/${p.id}/raspored`;
                    } }, m.potvrdjeno ? "✅ Potvrđeno – predlozi ›" : greske.length ? (m.ipakPotvrdi ? "⚠️ Potvrdi ipak ›" : "⚠️ Proveri mere ›") : "✅ Potvrdi mere ›")));
        } else {
            // mere se unose u milimetrima (čuvaju se u cm)
            const polja = (kk.polja || []).map(([kljuc, naziv, min, max]) => h("label", { class: "polje jedinica" }, naziv,
                h("input", { type: "number", inputmode: "numeric", min: min * 10, max: max * 10, step: "1", placeholder: kljuc === "boksVisina" ? Math.round(visineIzMera(m).boksAuto * 10) : null, value: m[kljuc] == null ? "" : Math.round(m[kljuc] * 10),
                    onfocus: () => { crtez.replaceChildren(nacrt(kljuc)); osveziSlike(kljuc); },
                    oninput: e => { const v = e.target.value === "" ? null : Number(e.target.value) / 10; if (kljuc === "plocice" && m.radnaVisina != null && m.radnaVisina === (m.plocice ?? 85)) m.radnaVisina = v ?? 85; m[kljuc] = v; if (kljuc === "plociceVrh" && v != null) { m.plocice = m.radnaVisina ?? m.plocice ?? 85; m.plociceVisina = Math.round((v - m.plocice) * 10) / 10; } if (kljuc === "plocice" && m.plociceVisina == null) m.plociceVisina = 60; if (kljuc === "plocice" && m.plociceDebljina == null) m.plociceDebljina = 1; if (kljuc === "prozorOd" && !m.prozorSirina) m.prozorSirina = 100; if (kljuc === "prozorOd" && m.prozorParapet == null) m.prozorParapet = 90; if (kljuc === "prozorOd" && m.prozorVisina == null) m.prozorVisina = 140;
                        m.potvrdjeno = false; sacuvaj(); crtez.replaceChildren(nacrt(kljuc)); osveziSlike(kljuc); } }), h("span", {}, "mm")));
            // Bosch GLM laser (Bluetooth): merenje se upisuje u izabrano polje (dodir na polje), pa prelazi na sledeće
            const ulazi = polja.map(l => l.querySelector("input"));
            const cilj = u => { ulazi.forEach(x => x.classList.toggle("laser-cilj", x === u)); laserCilj = u; };
            ulazi.forEach(u => u.addEventListener("pointerdown", () => cilj(u)));
            if (ulazi.length) cilj(ulazi[0]);
            naMeru(mm => { const u = ulazi.includes(laserCilj) ? laserCilj : ulazi[0]; if (!u) return; u.value = mm; u.dispatchEvent(new Event("input")); poruka("📡 " + mm + "mm"); const i = ulazi.indexOf(u); if (ulazi[i + 1]) cilj(ulazi[i + 1]); });
            const laserDugme = imaLaser() && ulazi.length ? h("button", { class: "cip laser", onclick: async e => { const b = e.currentTarget; try { b.textContent = "📡 …"; const ime = await ukljuciLaser(); b.textContent = "📡 " + ime; } catch (er) { b.textContent = "📡 Bosch laser"; if (er.name !== "NotFoundError") poruka("Laser: " + er.message); } } }, laserPovezan() ? "📡" : "📡 laser") : null;
            const zid = kk.zid ? h("div", { class: "cipovi" }, ...ZIDOVI_MERA(m).map(([v, t]) =>
                h("button", { class: "cip" + ((m[kk.zid] || "A") === v ? " aktivan" : ""), onclick: () => { m[kk.zid] = v; sacuvaj(); crtaj(); } }, ilu("zid", v, { oblik: m.oblik }), t))) : null;
            const kIzb = kk.izborKljuc || kk.k;                                  // izbor može da ide u posebno polje (npr. pločice od poda uz mere pločica)
            const izbor = kk.izbor ? h("div", { class: "cipovi" }, ...bez(kk.izborNaslov ? h("span", { class: "sitno" }, kk.izborNaslov) : null), ...kk.izbor.map(([v, t]) =>
                h("button", { class: "cip" + ((m[kIzb] ?? kk.izborPod) === v ? " aktivan" : ""), onclick: () => { if (rez && kIzb === "frizider" && m.frizider !== v) m.frizVisina = null; m[kIzb] = v; m.potvrdjeno = false; sacuvaj(); crtaj(); } }, ilu(kIzb, v, { oblik: m.oblik, uloge: m.uloge }), t))) : null;
            const izbori = (kk.izbori || []).map(([kl, naslov, opcije, pod]) => h("div", { class: "cipovi" }, h("span", { class: "sitno" }, naslov), ...opcije.map(([v, t]) =>
                h("button", { class: "cip" + (String(m[kl] ?? pod) === String(v) ? " aktivan" : ""), onclick: () => { m[kl] = v; m.potvrdjeno = false; sacuvaj(); crtaj(); } }, ilu(kl, v, { oblik: m.oblik, uloge: m.uloge }), t))));
            const nijeUneto = (kk.polja || []).some(([kl]) => m[kl] == null);
            if (kk.k === "prozorOd" && m.prozorOd == null && m.prozorSirina) m.prozorOd = 0;
            deo = h("div", { class: "mera-forma" },
                rez ? null : h("p", { class: "sitno", style: "margin:0" }, `Mera ${m.korak + 1} od ${koraci.length}` + (m.potvrdjeneMere.includes(kk.k) ? " · ✓ potvrđena" : m.procena ? " · procena sa slika – proverite metrom" : "")),
                h("h2", {}, kk.naslov), h("p", { class: "opis" }, kk.opis),
                zid, izbor, ...(kk.k === "prozorOd" && !m.prozorSirina ? [h("p", { class: "opis" }, "Na slikama nije viđen prozor. Ako ga ima, upišite udaljenost.")] : []),
                ...(kk.standard && polja.length ? [h("div", { class: "standard-red" }, h("button", { class: "cip" + (m[kk.standard[0]] === kk.standard[1] ? " aktivan" : ""), onclick: () => { m[kk.standard[0]] = kk.standard[1]; m.potvrdjeno = false; sacuvaj(); crtaj(); } }, kk.standard[2]), polja[0]), ...polja.slice(1)]   // standardna mera jednim dodirom, pored polje za drugu meru
                    : [polja.length > 1 ? h("div", { class: "tri" }, ...polja) : polja[0] || null]), ...izbori,
                h("div", { class: "red" }, laserDugme,
                    m.korak > 0 && !rez ? h("button", { onclick: () => { m.korak--; sacuvaj(); crtaj(); } }, "‹ Prethodna") : null,
                    kk.nema ? h("button", { onclick: () => { if (kk.ukloni) kk.ukloni(); else (kk.polja || []).forEach(([kl]) => m[kl] = kl === "prozorSirina" ? 0 : null); dalje(); } }, kk.nema) : null,
                    kk.dodaj ? h("button", { onclick: () => { kk.dodaj[1](); dalje(false); } }, kk.dodaj[0]) : null),
                h("div", { class: "red" }, ...(rez ? [false] : [false, true]).map(naPregled => h("button", { class: naPregled ? "" : "glavno rasiri", onclick: () => { const fali = (kk.polja || []).find(([kl]) => m[kl] == null && !(kk.opciono || []).includes(kl)); if (fali && !kk.nema && !kk.izbor) { poruka("Upišite meru: " + fali[1].toLowerCase() + "."); return; } dalje(naPregled); } },
                    rez ? "✓ Primeni" : naPregled ? "✓ Tačno – nazad na pregled" : m.korak + 1 < koraci.length ? "✓ Tačno – dalje ›" : "✓ Tačno – pregled ›"))));
            osveziSlike(aktivna);
        }
        if (!rez) deo.prepend(trakaMerenja(p));
        if (m.pogled === "uredi") {   // 🧱 Prostor: elementi na zidovima (dodavanje, mere, prevlačenje); raspored ih zaobilazi
            const zz = (viseZidova(m) ? ZIDOVI_MERA(m) : ZIDOVI_MERA(m).slice(0, 1)).map(([k], i) => [k, naziviZidova(m)[i] || ["Levi zid", "Čeoni zid", "Desni zid"][i], [m.duzina, m.duzina2, m.duzina3][i] || 240]);
            const ur = urediProstor(m, zz, izm => { if (izm) p.rucniRaspored = null; sacuvaj(); crtaj(); });   // delovi idu direktno u ekran: na računaru crtež levo (veliki), lista i dugmad desno
            telo.replaceChildren(pogledi, ...ur.children, h("button", { class: "dugme glavno", onclick: () => { m.pogled = "zidovi"; sacuvaj(); crtaj(); } }, "✓ Gotovo – nazad na mere"));
            return;
        }
        telo.replaceChildren(pogledi, crtez, ...bez(kraj || !sl.length ? null : slikeDeo), deo);
    }
    crtaj();
    telo.classList.add("rasiri");
    return telo;
}
// Boksevi: visina boksa ispada iz visine plafona (gornji ostaju 720 mm); preporuka 300–500 mm
function upozorenjeBokseva() {
    const v = STANDARD.boksVisina;
    if (!STANDARD.boksevi) return h("div", { class: "napomena upozorenje" }, "⚠ Iznad gornjih nema mesta za bokseve (manje od 150mm do plafona). Upišite visinu prostora ili smanjite visinu gornjih.");
    const t = `Boksevi: visina ${mmTxt(v)} (do plafona − 10 − 18 lajsna), dubina od zida ${mmTxt(STANDARD.boksDubina)} (korpus 50 mm plići) + front, klapna nagore.`;
    return h("div", { class: "napomena" + (v < 30 || v > 50 ? " upozorenje" : "") }, (v < 30 || v > 50 ? "⚠ " : "") + t + (v < 30 ? " Boks je niži od 300mm – razmislite o nižim gornjim." : v > 50 ? " Boks je viši od 500mm – razmislite o gornjim od 900mm." : ""));
}
// 📐 šta raspored javlja po merenju: uglovi, pločice i udaljenost od priključaka (i u Montaži kao napomena)
// 🚪 put unošenja iz merenja (korak 6): sklopljeni korpusi i radna ploča kroz vrata, lift, stepenište, podest i hodnik
function porukePuta(put, model, imeElementa, visinaProstora) {
    if (!(put || []).length) return [];
    const out = [], nema = put.filter(q => !Mer.izmerenProlaz(q)), ima = put.filter(Mer.izmerenProlaz), mmS = v => Math.round(v * 10);
    if (nema.length) out.push(`Put unošenja nije ceo izmeren, pa nije proveren: ${nema.map(q => q.ime).join(", ")}.`);
    if (!ima.length) return out;
    const tela = model.tela || [], ploce = [], mera = l => [0, 2, 4].map(i => Math.max(...l.map(d => d.box[i + 1])) - Math.min(...l.map(d => d.box[i])));
    for (const el of model.elementi || []) {
        for (const d of el.delovi) if (d.mat === "radna") ploce.push(mera([d]));
        const ime = imeElementa(el); if (!ime) continue;
        const bezF = el.delovi.filter(d => !/^(vrata|klizno|klapna|front|slepi front|staklena|VF front|VF deko)/.test(d.naziv)); if (bezF.length) tela.push({ ime, ceo: mera(el.delovi), bezF: mera(bezF) });
    }
    const visina = Math.min(visinaProstora || 260, ...ima.filter(q => q.tip === "stepenice").map(q => q.mere.v));
    for (const q of ima) {
        const ne = tela.filter(t => !Mer.prolazi(q, t.bezF, visina)), bez = tela.filter(t => !ne.includes(t) && !Mer.prolazi(q, t.ceo, visina)), op = Mer.opisProlaza(q);
        if (ne.length) out.push(`${op}: sklopljeno ne prolazi ${ne.map(t => t.ime).join(", ")} – sklopiti na licu mesta.`);
        if (bez.length) out.push(`${op}: prolazi samo bez frontova ${bez.map(t => t.ime).join(", ")}.`);
        const rp = q.tip === "podest" ? [] : ploce.filter(t => !Mer.prolazi(q, t)); if (rp.length) out.push(`${op}: ne prolazi radna ploča od ${[...new Set(rp.map(t => mmS(Math.max(...t))))].join(", ")} mm.`);
    }
    return out;
}
const PRAZAN_MAT = { front: {}, korpus: {}, radna: {}, deko: {}, hdf: {} };
function porukeProlaza(p, plan) {
    const put = p.mere.izMerenja.prolaz || [], vise = plan.zidovi.length > 1; if (!put.length) return [];
    return porukePuta(put, modelKuhinjeT(plan, PRAZAN_MAT, {}), el => { const [k, red, i] = String(el.kljuc || "").split(":"), z = plan.zidovi.find(q => q.kljuc === k), niz = z && (red === "g" ? z.gornjiRed : z.donjiRed), e = niz && niz[+i];
        return !e || e.deko || !el.delovi.some(d => /^(stranica|podnica|VF stranica)/.test(d.naziv)) ? null : `${vise ? k : ""}${red.toUpperCase()}${niz.filter(q => !q.deko).indexOf(e) + 1} (${el.naziv})`; }, p.visina);
}
// ===== Korak 9: garderober, TV set i projekti uvučeni iz SketchUp-a po istom merenju =====
const drugaVrsta = p => p.vrsta === "garderober" || p.vrsta === "spoljni", najviseZidova = p => jeSamoObloga(p) ? 3 : p.tvset ? 1 : p.vrsta === "garderober" ? 2 : 3;
const izMerenjaP = p => p.vrsta === "garderober" ? (p.garderober || {}).izMerenja : p.vrsta === "spoljni" ? (p.mereProstora || {}).izMerenja : p.mere && p.mere.potvrdjeno ? p.mere.izMerenja : null;
function tvSirinaZida(t, W) { const staro = t.zid || 300; t.zid = W;
    for (const e of t.elementi) { if (e.vrsta === "boks" && Math.abs((e.sirina || 0) - staro) < 1) e.sirina = W; if (e.vrsta === "lamele") e.x = Math.max(0, W - (Number(e.sirina) || 65)); if (e.vrsta === "maska") e.x = Math.round((W - (Number(e.sirina) || 180)) / 2); } }
// mere iz merenja u projekat (bez čuvanja). Garderober i TV set se mere od slobodne širine (najuža, između pločica), pa se i položaji na zidu računaju od njenog levog kraja
async function upisiMerenjeDrugo(p, z, niz) {
    const m = Mer.uMere(z, niz, {}).mere, iz = m.izMerenja, r1 = v => Math.round(v * 10) / 10, sl = i => "ABC"[i], slob = niz.map(k => r1(Math.min(z.zidovi[k].sirina_goli_zid, z.zidovi[k].slobodna_sirina) / 10));
    iz.upozorenja = iz.upozorenja.filter(t => !/pločic|Voda i odvod|^Raspored/i.test(t));
    if (p.vrsta === "garderober" || p.tvset) {
        const L = Object.fromEntries(niz.map((k, i) => [sl(i), (iz.krajevi[sl(i)] || {}).L || 0])), pom = (o, kl, zid) => { if (o[kl] != null) o[kl] = Math.max(0, r1(o[kl] - (L[zid] || 0))); };
        for (const q of ["stub", "stub2", "prozor", "prozor2", "prozor3"]) pom(m, q + "Od", m[q + "Zid"]);
        for (const q of ["voda", "struja", "aspirator"]) pom(m, q, m[q + "Zid"]);
        for (const l of [m.vrata, m.radijatori]) for (const v of l || []) pom(v, "od", v.zid);
        for (const g of [iz.zone, iz.kosine]) for (const [k, l] of Object.entries(g || {})) for (const q of l) { q.x1 -= L[k] || 0; q.x2 -= L[k] || 0; }
    }
    p.visina = m.visina; delete m.izMerenja;
    if (p.vrsta === "garderober") {
        const g = p.garderober = { ...JSON.parse(JSON.stringify(OPCIJE_GARDEROBERA)), ...(p.garderober || {}) }, oblik = niz.length > 1 ? "L" : "prav", slobodan = v => v === "slobodan" || v === "spoljni_ugao" || v === "nastavak";
        if (g.oblik !== oblik) Object.assign(g, { oblik, korpusi: {}, broj: {}, krila: {} });
        g.duzina = slob[0]; if (slob[1]) g.duzina2 = slob[1];
        if (!p.merenje || p.merenje.id !== z.id) { g.levo = slobodan(z.zidovi[niz[0]].levi_kraj) ? "vidna" : "zid"; g.desno = slobodan(z.zidovi[niz[niz.length - 1]].desni_kraj) ? "vidna" : "zid"; }   // kasnije ostaje izbor korisnika
        g.prostor = { ...m, duzina: slob[0], duzina2: slob[1] || null }; g.izMerenja = iz;
    } else {
        const o = oblikIzZidova(Mer.ulogeZidova(z, niz));
        p.mereProstora = { ...m, nazivi: o.nazivi, izMerenja: iz };
        if (p.tvset) { p.mereProstora.duzina = slob[0]; if (slob[1]) p.mereProstora.duzina2 = slob[1]; if (slob[2]) p.mereProstora.duzina3 = slob[2]; tvSirinaZida(p.tvset, slob[0]); await obnoviTv(p); }
    }
    p.merenje = { id: z.id, revizija: z.revizija || 0, zidovi: niz, odgovori: {}, osnova: Mer.snimakMera(z, niz), primenjeno: new Date().toISOString() };
}
async function primeniDrugo(p, z, niz) {
    if (p.zakljucano) { poruka("🔒 Projekat je zaključan – mere se ne menjaju."); return; }
    await upisiMerenjeDrugo(p, z, niz); await projekti.sacuvaj(p);
    document.querySelectorAll(".list").forEach(l => l.remove()); poruka(`📐 Mere su preuzete iz merenja (zid ${niz.join(", ")}).`);
    if (location.hash === `#/p/${p.id}/mere`) prikazi(); else location.hash = `#/p/${p.id}/mere`;
}
function otvoriIzborDrugo(p, k) {
    const z = k.merenjeStana.zapis, pm = p.merenje && p.merenje.id === z.id ? p.merenje : null, telo = h("div"), naj = najviseZidova(p);
    let zidovi = (pm ? pm.zidovi : []).filter(q => z.zidovi[q]);
    const crtaj = () => { const r = zidovi.length > naj ? { greska: naj === 1 ? "TV set ide na jedan zid." : "Garderober ide na najviše dva zida (L)." } : Mer.nizZidova(z, zidovi), niz = r.niz || [], up = niz.length ? Mer.uMere(z, niz, {}).upozorenja.filter(t => !/pločic|Voda i odvod|^Raspored/i.test(t)) : [];
        telo.replaceChildren(...bez(h("section", { class: "karta" }, h("b", {}, naj === 1 ? "Na kom zidu je ovaj projekat?" : "Na kojim zidovima je ovaj projekat?"), h("p", { class: "opis" }, "Dodirnite zid:"),
                ...sviZidovi(z).map(w => { const da = zidovi.includes(w); return h("button", { class: "cip zid-izbor" + (da ? " aktivan" : ""), onclick: () => { zidovi = da ? zidovi.filter(x => x !== w) : naj === 1 ? [w] : [...zidovi, w]; crtaj(); } }, `${da ? "✓ " : ""}Zid ${w} · ${Math.round(z.zidovi[w].slobodna_sirina)} mm`, crtezZida(z, w)); })),
            r.greska ? h("p", { class: "opis upozorenje" }, "⚠ " + r.greska) : nepotvrdjenoTekst(z, niz), up.length ? h("section", { class: "karta" }, h("b", {}, "⚠ Imajte u vidu"), h("ul", { class: "saveti" }, ...up.map(t => h("li", {}, t)))) : null,
            h("button", { class: "glavno rasiri", onclick: async () => { if (r.greska) { poruka(r.greska); return; } const raz = pm && String(niz) === String(pm.zidovi) && promenaMerenja(p, k); if (raz && raz.length) { await otvoriPromenuDrugo(p, k); return; } await primeniDrugo(p, z, niz); } }, "✓ Koristi ove mere u projektu"))); };
    crtaj(); otvoriList("📐 Mere iz merenja – " + (p.naziv || "projekat"), telo);
}
// garderober: šta je iza kog korpusa (mere od levog kraja zida, dubina od zida)
function garderoberPoMerenju(p, plan) {
    const iz = p.garderober.izMerenja, poruke = [...(plan.porukeKosine || [])], otvori = [], kosi = [], mm = v => Math.round(v * 10), D = 1.8, elem = iz && new Map(modelGarderobera(plan, PRAZAN_MAT, {}).elementi.map(e => [e.kljuc, e])), r1 = v => Math.round(v * 10) / 10; if (!iz) return { poruke, otvori, kosi };
    for (const z of plan.zidovi) { const l = (iz.zone || {})[z.kljuc] || [];
        const kraj = Math.max(0, ...z.korpusi.map(k => k.x + k.sirina)) - z.b; if (kraj > 0.1) poruke.push(`${z.naziv}: korpusi su ${mm(kraj)} mm širi od mesta – promenite upisane širine u Rasporedu.`);
        z.korpusi.forEach((k, i) => { const a = k.x, b = k.x + k.sirina, ime = `${plan.zidovi.length > 1 ? z.naziv + ", korpus" : "Korpus"} ${i + 1}`;
            if (k.kos) kosi.push([{ sirina: k.sirina, visina: Math.max(k.kos.l, k.kos.d), kos: k.kos, naziv: ime }, ime]);
            for (const [s, t] of ((elem.get(`${z.kljuc}:g:${k.i}`) || {}).info || {}).smeta || []) poruke.push(`${ime}${k.delovi.length > 1 ? ` – ${s.deo}` : ""}: ${t}.`);
            for (const d of k.delovi) { const e = { sirina: k.sirina, visina: d.h, naziv: `${ime}${k.delovi.length > 1 ? ` – ${d.deo}` : ""}`, otvori: [] };
                for (const q of l) { if (!(q.d0 < plan.Dub + 0.3 && q.d1 > 0 && q.y1 < d.zOd + d.h && q.y2 > d.zOd && q.x1 < b && q.x2 > a)) continue;
                    if (q.st) for (const [x, s] of [[a, "leva"], [b - D, "desna"]]) if (q.x1 < x + D - 0.01 && q.x2 > x + 0.01) poruke.push(`${e.naziv}: ${s} stranica je u crvenoj zoni – ${q.ime} ${q.o}. Pomerite podelu korpusa u Rasporedu.`);
                    if (k.bojler) continue;                          // oko bojlera nema leđa
                    if (q.le === "otvor") e.otvori.push({ o: q.o, ime: q.ime, x1: r1(Math.max(q.x1, a) - a), x2: r1(Math.min(q.x2, b) - a), y1: r1(Math.max(q.y1, d.zOd) - d.zOd), y2: r1(Math.min(q.y2, d.zOd + d.h) - d.zOd) });
                    else if (q.le === "ne" && q.tip !== "bojler") poruke.push(`${e.naziv}: korpus sa leđima ovde ne može, iza je ${q.ime} ${q.o}.`); }
                if (e.otvori.length) otvori.push([e, e.naziv]); } });
        for (const q of l.filter(q => q.tip === "bojler")) { const k = z.korpusi.find(k => k.bojler === q.o); if (!k) poruke.push(`${z.naziv}: oko bojlera ${q.o} ne može korpus u ovom rasporedu.`); else if (q.d1 > plan.Dub) poruke.push(`${z.naziv}: bojler ${q.o} viri ${mm(q.d1)} mm, a korpus je dubok ${mm(plan.Dub)} mm.`); } }
    return { poruke: [...new Set(poruke)], otvori, kosi };
}
// TV set: crvene zone u koordinatama elementa (x od njegove leve ivice)
const saZonama = (p, e) => { const iz = izMerenjaP(p) || {}, l = (iz.zone || {}).A || [], k = (iz.kosine || {}).A || [], pom = q => ({ ...q, x1: q.x1 - (Number(e.x) || 0), x2: q.x2 - (Number(e.x) || 0) }); return l.length || k.length ? { ...e, zone: l.map(pom), kosine: k.map(pom) } : e; };
function tvPoMerenju(p) {
    const zid = p.tvset.zid || 300, poruke = [], otvori = [], kosi = [], mm = v => Math.round(v * 10), r1 = v => Math.round(v * 10) / 10;
    const elementi = p.tvset.elementi.map(e => { const s = saZonama(p, e), t = tvElement(e.vrsta, s), x0 = Number(e.x) || 0, o = { sirina: t.sirina, visina: t.visina, naziv: t.naziv, otvori: [] };
        for (const q of s.zone || []) { if (q.x1 >= t.sirina || q.x2 <= 0 || q.y1 >= t.odPoda + t.visina || q.y2 <= t.odPoda) continue;
            if (q.le === "ne") poruke.push(`${t.naziv}: ovde ne može, iza je ${q.ime} ${q.o}.`);
            else o.otvori.push({ o: q.o, ime: q.ime, x1: r1(Math.max(0, q.x1)), x2: r1(Math.min(t.sirina, q.x2)), y1: r1(Math.max(q.y1, t.odPoda) - t.odPoda), y2: r1(Math.min(q.y2, t.odPoda + t.visina) - t.odPoda) }); }
        poruke.push(...t.smeta.map(x => `${t.naziv}: ${x}.`)); if (x0 + t.sirina > zid + 0.05) poruke.push(`${t.naziv}: prelazi kraj zida za ${mm(x0 + t.sirina - zid)} mm.`);
        if (p.visina && t.odPoda + t.visina > p.visina + 0.05) poruke.push(`${t.naziv}: viši je od prostora za ${mm(t.odPoda + t.visina - p.visina)} mm.`);
        if (t.kos) kosi.push([{ sirina: t.sirina, visina: Math.max(t.kos.l, t.kos.d), kos: t.kos, naziv: t.naziv }, t.naziv]);
        if (o.otvori.length) otvori.push([o, t.naziv]); return { naziv: t.naziv, delovi: t.delovi }; });
    return { poruke: [...new Set(poruke)], otvori, kosi, elementi };
}
// uvučen projekat: spoljne mere elemenata iz SketchUp modela (grupe bez podgrupa; fioke se ne računaju posebno)
function telaSpoljnog(p) {
    const l = ((p.skice || {}).elementi || []).flat().filter(e => e && e.x > 0 && e.y > 0 && e.z > 0 && !/^(fioka|component|group)|radna ploča|lajsn|cokl/i.test(e.n || "")), gr = (p.skice || {}).gr || {}, ids = new Set(l.map(e => String(e.g))), rod = new Set(l.map(e => String(gr[e.g] ?? "")).filter(r => ids.has(r)));
    return [...new Map(l.filter(e => !rod.has(String(e.g))).map(e => [e.g, { ime: String(e.n).replace(/^MiSt – /, ""), ceo: [e.x, e.y, e.z], bezF: [e.x, e.y, e.z] }])).values()].filter(e => Math.min(...e.ceo) > 5);
}
function porukeDrugo(p) {
    const iz = izMerenjaP(p); if (!iz) return [];
    const out = [], mm = v => Math.round(v * 10);
    if (p.vrsta === "garderober") { const plan = planGarderobera(p.garderober, p.visina || 260); out.push(...garderoberPoMerenju(p, plan).poruke, ...porukePuta(iz.prolaz, (iz.prolaz || []).length ? modelGarderobera(plan, PRAZAN_MAT, {}) : null, el => el.kljuc ? el.naziv + (plan.zidovi.length > 1 ? ` (zid ${el.zid})` : "") : null, p.visina)); }
    else { const s = p.skice && p.skice.mere, mp = p.mereProstora;
        if (s && !p.tvset && mp.oblik === "ravna" && s.sirina > mp.duzina + 0.05) out.push(`Nameštaj iz SketchUp-a je širok ${mm(s.sirina)} mm, a zid je ${mm(mp.duzina)} mm.`);
        if (s && s.visina > mp.visina + 0.05) out.push(`Nameštaj iz SketchUp-a je visok ${mm(s.visina)} mm, a prostor ${mm(mp.visina)} mm.`);
        if (!p.tvset) out.push(...porukePuta(iz.prolaz, { tela: telaSpoljnog(p) }, null, p.visina));
        if (p.tvset) { const po = tvPoMerenju(p); out.push(...po.poruke, ...porukePuta(iz.prolaz, (iz.prolaz || []).length ? { elementi: po.elementi } : null, el => el.naziv, p.visina)); } }
    out.push(...iz.upozorenja); if ((iz.nepotvrdjeno || []).length) out.push(`Nije potvrđeno u merenju: ${tekstNepotvrdjenog(iz.nepotvrdjeno)}. Krojna lista čeka potvrdu.`);
    return out;
}
const poMerenjuDrugo = p => !izMerenjaP(p) ? {} : p.tvset ? tvPoMerenju(p) : p.vrsta === "garderober" ? garderoberPoMerenju(p, planGarderobera(p.garderober, p.visina || 260)) : {}, otvoriDrugo = p => poMerenjuDrugo(p).otvori || [], kosiDrugo = p => poMerenjuDrugo(p).kosi || [];
const karticaKosihL = (l, sta) => !l.length ? null : h("div", { class: "karta" }, h("b", {}, `◣ ${sta} po kosini`), h("p", { class: "opis" }, "Spoljne mere korpusa u mm. Ploče se kroje kao pravougaonik, pa se kosi rez seče po meri iz krojne liste."), h("div", { class: "otvori-ledja" }, ...l.map(([e, ime]) => h("div", { class: "crtez" }, crtajKosi(e, ime)))));
const kosiZaPdf = async l => { const b = []; for (let i = 0; i < l.length; i += 2) { const par = l.slice(i, i + 2); b.push(...(i ? [] : [{ naslov: "Elementi po kosini (spoljne mere, mm)" }]), { slike: await Promise.all(par.map(([e, ime]) => svgUSliku2(crtajKosi(e, ime), 1000))), natpisi: par.map(([e]) => e.naziv), maxH: 420 }); } return b; };
const svgUSliku2 = async (s, w) => (await import("./izvestaj.js")).svgUSliku(s, w);
const karticaOtvoraDrugo = p => { const l = otvoriDrugo(p); if (!l.length) return null;
    return h("div", { class: "karta" }, h("b", {}, "✂ Otvori u leđima"), h("p", { class: "opis" }, "Mere su u mm od donjeg levog ugla korpusa, gledano spreda. Lesonit se kroji ceo, a otvor se seče ručno."), h("div", { class: "otvori-ledja" }, ...l.map(([e, ime]) => h("div", { class: "crtez" }, crtajOtvore(e, ime))))); };
// izmereni zidovi projekta (samo za gledanje; mere se ispravljaju u merenju)
function zidoviMerenja(p) { const el = h("section", { class: "karta" }, h("h2", {}, "🧱 Izmereni zidovi"));
    nosilacMerenja(p).then(k => { const z = k.merenjeStana && k.merenjeStana.zapis; if (z && z.id === p.merenje.id) el.append(h("p", { class: "opis" }, "Mere se ispravljaju u merenju („📐 Dopuni merenje“)."), ...p.merenje.zidovi.filter(w => z.zidovi[w]).map(w => crtezZida(z, w))); else el.remove(); }); return el; }
async function otvoriPromenuDrugo(p, k) {
    const z = k.merenjeStana.zapis, niz = p.merenje.zidovi; if (niz.some(w => !z.zidovi[w]) || Mer.nizZidova(z, niz).greska) { poruka("📐 U novom merenju ovi zidovi više ne stoje isto – izaberite ih ponovo."); otvoriIzborDrugo(p, k); return; }
    const raz = Mer.razlikeMera(p.merenje.osnova || {}, Mer.snimakMera(z, niz)), n = structuredClone(p); await upisiMerenjeDrugo(n, z, niz);
    const pre = porukeMerenja(p), nove = porukeMerenja(n).filter(t => !pre.includes(t)), spisak = l => h("ul", { class: "saveti" }, ...l.map(t => h("li", {}, t))), izm = [], mm = v => Math.round(v * 10); let sl = null;
    if (p.vrsta === "garderober") { const [A, B] = [await podaciGarderobera(p), await podaciGarderobera(n)], cr = d => h("div", { class: "crtez" }, crtajGarderober(d.plan, d.model, { saVratima: true }));
        for (const w of B.plan.zidovi) { const s = A.plan.zidovi.find(q => q.kljuc === w.kljuc); if (!s) continue; if (s.korpusi.length !== w.korpusi.length) izm.push(`${w.naziv}: bilo je ${s.korpusi.length} korpusa, sada ih je ${w.korpusi.length}.`); else w.korpusi.forEach((q, i) => { if (Math.abs(q.sirina - s.korpusi[i].sirina) > 0.04) izm.push(`${w.naziv}, korpus ${i + 1}: širina ${mm(s.korpusi[i].sirina)} → ${mm(q.sirina)} mm`); }); }
        if (Math.abs(A.plan.H - B.plan.H) > 0.04) izm.push(`Visina garderobera: ${mm(A.plan.H)} → ${mm(B.plan.H)} mm`);
        sl = h("section", { class: "karta" }, h("b", {}, "Kako je sada"), cr(A), h("b", {}, "Posle promene"), cr(B)); }
    else if (p.tvset) { if (p.tvset.zid !== n.tvset.zid) izm.push(`Širina zida za TV set: ${mm(p.tvset.zid || 300)} → ${mm(n.tvset.zid)} mm`); }
    else izm.push("Nameštaj iz SketchUp-a ostaje kakav jeste; ako treba, izmenite ga u SketchUp-u, pa „Osveži iz SketchUp-a“.");
    const l = otvoriList(`📐 Nove mere – ${p.naziv || "projekat"}`, h("p", { class: "opis" }, `Projekat radi po reviziji ${p.merenje.revizija}, a kod kupca je revizija ${z.revizija || 0}. Ništa se ne menja dok ne kliknete „Primeni“.`),
        h("section", { class: "karta" }, h("b", {}, "Šta je promenjeno u merenju"), spisak(raz.map(r => `${r.ime}${r.zid && !/zid/i.test(r.ime) ? ` (zid ${r.zid})` : ""} – ${Mer.tekstRazlike(r)}`))),
        ...niz.filter(w => raz.some(q => q.zid === w)).map(w => h("section", { class: "karta" }, h("b", {}, `Zid ${w} po novom merenju`), crtezZida(z, w))), sl,
        h("section", { class: "karta" }, h("b", {}, "Šta se menja u projektu"), izm.length ? spisak(izm) : h("p", { class: "opis" }, "Nameštaj ostaje isti.")),
        nove.length ? h("section", { class: "karta" }, h("b", {}, "⚠ Posle promene proverite"), spisak(nove)) : null, p.zakljucano ? h("p", { class: "opis upozorenje" }, "🔒 Projekat je zaključan. Otključajte ga da biste primenili nove mere.") : null,
        h("div", { class: "red" }, h("button", { onclick: async () => { p.merenje.zadrzano = z.revizija || 0; await projekti.sacuvaj(p); l.zatvori = null; l.remove(); poruka("Zadržane su stare mere. Nove možete primeniti kasnije."); prikazi(); } }, "Zadrži staro"),
            p.zakljucano ? null : h("button", { class: "glavno", onclick: async () => { for (const q of Object.keys(p)) if (!(q in n)) delete p[q]; Object.assign(p, n); await projekti.sacuvaj(p); l.zatvori = null; l.remove(); poruka("📐 Nove mere su primenjene."); prikazi(); } }, "✓ Primeni")));
}
const tekstNepotvrdjenog = l => l.map(q => q.ime + (q.mere.length ? `: ${q.mere.join(", ")}` : "")).join("; ");
function porukeMerenja(p) {
    if (drugaVrsta(p)) { try { return porukeDrugo(p); } catch (e) { console.error(e); return []; } }
    if (!(p.mere && p.mere.potvrdjeno && p.mere.izMerenja)) return [];
    try { const plan = planProjekta(p); return plan.opcije.poMerenju ? [...porukePoMerenju(plan), ...(plan.porukeZona || []), ...p.mere.izMerenja.upozorenja, ...((p.mere.izMerenja.nepotvrdjeno || []).length ? [`Nije potvrđeno u merenju: ${tekstNepotvrdjenog(p.mere.izMerenja.nepotvrdjeno)}. Krojna lista čeka potvrdu.`] : []), ...porukeProlaza(p, plan)] : []; } catch (e) { console.error(e); return []; }
}
function karticaPoMerenju(p) {
    const l = porukeMerenja(p); if (!l.length) return null;
    return h("div", { class: "napomena upozorenje po-merenju" }, h("b", {}, "📐 Po merenju"), h("ul", { class: "saveti" }, ...l.map(t => h("li", {}, t))));
}
// ✂ otvori u leđima za utičnice i cevi (odluka 12): u Rasporedu i PDF-u montaže; lesonit se kroji ceo, seče se ručno
const otvoriPlana = plan => plan.zidovi.flatMap(z => [["D", z.donjiRed], ["G", z.gornjiRed]].flatMap(([sl, red]) => { const br = red.filter(e => !e.deko); return br.map((e, i) => [e, `${plan.zidovi.length > 1 ? z.kljuc : ""}${sl}${i + 1}`]).filter(([e]) => e.otvori && e.otvori.length); }));
// ◣ viseći sečeni po kosini (korak 5b)
const kosiPlana = plan => plan.zidovi.flatMap(z => { const br = z.gornjiRed.filter(e => !e.deko); return br.map((e, i) => [e, `${plan.zidovi.length > 1 ? z.kljuc : ""}G${i + 1}`]).filter(([e]) => e.kos); });
function karticaKosih(plan) {
    const l = kosiPlana(plan); if (!l.length) return null;
    return h("div", { class: "karta" }, h("b", {}, "◣ Viseći po kosini"), h("p", { class: "opis" }, "Spoljne mere korpusa u mm. Ploče se kroje kao pravougaonik, pa se kosi rez seče po meri iz krojne liste."),
        h("div", { class: "otvori-ledja" }, ...l.map(([e, ime]) => h("div", { class: "crtez" }, crtajKosi(e, ime)))));
}
function karticaOtvora(plan) {
    const l = otvoriPlana(plan); if (!l.length) return null;
    return h("div", { class: "karta" }, h("b", {}, "✂ Otvori u leđima"), h("p", { class: "opis" }, "Mere su u mm od donjeg levog ugla korpusa, gledano spreda. Lesonit se kroji ceo, a otvor se seče ručno."),
        h("div", { class: "otvori-ledja" }, ...l.map(([e, ime]) => h("div", { class: "crtez" }, crtajOtvore(e, ime)))));
}
// 📋 gotov predlog rasporeda kod merenja (odluka 21): svaka stavka ima „izmeni“; mesto frižidera ne može da se zaključi, pa se pita
const PREDLOG_RAZMESTAJ = ["frizZid", "frizKraj", "stubZid", "stubKraj", "plocaZid", "plocaStrana", "stubIspred", "slepiAB", "slepiBC"];
function predlogPoMerenju(p, sudopera) {
    if (!(p.merenje && p.mere && p.mere.potvrdjeno)) return null;
    const po = p.planOpcije || {}, w = izOpcijaUMere(p.mere, po), potv = new Set(w.potvrdjeneMere || []), sve = pitanjaRasporeda(w), greske = proveraMera(w).filter(g => sve.some(x => x.k === g.k) || g.tekst.startsWith("Elementi ("));
    const slika = x => ({ slepi: ["slepiAB", w.slepiAB || "A"], stubIspred: ["stubIspred", w.stubIspred || "korpus"], radnaVisina: ["radnaVisina", radnaIzMera(w)], radnaDubina: ["radnaDubina", w.radnaDubina || 60] }[x.k] || [x.k, w[x.k] ?? "ne"]);
    const red = (naslov, vred, ilustr, onclick, znak = "", losa = false) => h("button", { class: "predlog-red" + (losa ? " losa" : ""), onclick }, ...bez(ilustr), h("span", { class: "predlog-tekst" }, h("span", { class: "sitno" }, naslov + znak), h("b", {}, vred)), h("span", { class: "predlog-izmeni" }, "✎ izmeni"));
    const pita = !potv.has("frizider");
    const zidS = viseZidova(w) ? (ZIDOVI_MERA(w).find(([v]) => v === (po.sudoperaZid || "A")) || ["", ""])[1] + ", " : "";
    return h("div", { class: "karta predlog-rasporeda" }, h("b", {}, "📋 Predlog rasporeda"),
        pita ? h("button", { class: "glavno rasiri", onclick: () => pitanjeRasporeda(p, "frizider") }, ...bez(ilu("frizider", w.frizider)), "❓ Gde ide frižider? Izaberite ›") : null,
        ...greske.map(g => h("p", { class: "opis upozorenje" }, "⚠ " + g.tekst)),
        h("div", { class: "predlog-lista" },
            red("Sudopera", zidS + (po.sudopera === "odvod" ? "kod odvoda" : po.sudopera === "sredina" ? "u sredini" : po.sudopera || "levo"), ilu("sudopera", po.sudopera || "levo"), sudopera),
            ...sve.map(x => red(x.naslov, x.k === "radnaVisina" && po.gornjiVisina === "plafon" && w.boksevi !== "da" ? `radna ${mmTxt(radnaIzMera(w))} · viseći do plafona` : tekstMere(w, x), ilu(...slika(x), { oblik: w.oblik, uloge: w.uloge }), () => pitanjeRasporeda(p, x.k), potv.has(x.k) ? " ✓" : " · predlog", greske.some(g => g.k === x.k)))));
}
// jedno pitanje iz predloga; menja se samo ono na šta odgovor utiče, ostale izmene rasporeda ostaju
function pitanjeRasporeda(p, k) {
    if (p.zakljucano) { poruka("🔒 Projekat je zaključan – raspored se ne menja."); return; }
    const pre = izOpcijaUMere(p.mere, p.planOpcije), w = structuredClone(pre), stareG = new Set(proveraMera(pre).map(g => g.tekst)); let upozoren = "", menjano = false;
    const gotovo = async (m, zatvoreno = false) => {
        const g = proveraMera(m).find(x => !stareG.has(x.tekst)); if (g && zatvoreno) { if (!confirm("⚠ " + g.tekst + "\nPrimeniti ipak?")) return; } else if (g && upozoren !== g.tekst) { upozoren = g.tekst; poruka("⚠ " + g.tekst + " Dodirnite „Primeni“ još jednom ako ipak želite ovako."); return; }
        const po = p.planOpcije, a = opcijeIzMera(pre, structuredClone(po)), b = opcijeIzMera(m, structuredClone(po)), isto = (x, y) => JSON.stringify(x ?? null) === JSON.stringify(y ?? null);
        const promene = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(q => !isto(a[q], b[q]));
        if (k === "frizider") for (const q of ["frizSirina", "frizVisina", "frizDubina"]) if (m[q] == null && po[q] != null) { delete b[q]; if (!promene.includes(q)) promene.push(q); }   // „ne znam“: nazad na standard
        const nov = promene.some(q => STRUKTURNE.includes(q) || PREDLOG_RAZMESTAJ.includes(q));
        if (nov && p.rucniRaspored && !confirm("Raspored ste menjali ručno (širine, zamene). Ova izmena pravi nov raspored i te ručne izmene donjih elemenata se gube. Nastaviti?")) return;
        for (const q of promene) if (b[q] === undefined) delete po[q]; else po[q] = b[q];
        if (promene.includes("radnaVisina")) delete po.radnaVisinaRucno;
        if (nov) { p.rucniRaspored = null; if (p.ai) p.ai.vfKljuc = vfKljuc(po); }
        p.mere = Object.assign(m, { potvrdjeno: true, korak: p.mere.korak, pogled: p.mere.pogled });
        await projekti.sacuvaj(p); l.remove(); prikazi();
    };
    const x = pitanjaRasporeda(w).find(q => q.k === k), l = otvoriList("📋 " + (x ? x.naslov : "Raspored"), karticaMera({ ...p, mere: w }, [], { k, gotovo: m => gotovo(m) }));
    l.addEventListener("click", e => { if (e.target.closest(".mera-forma .cip")) menjano = true; }, true); l.addEventListener("input", () => { menjano = true; });
    l.zatvori = () => { if (menjano) { if (!w.potvrdjeneMere.includes(k)) w.potvrdjeneMere.push(k); gotovo(w, true); } };   // „Gotovo“ posle izmene isto što i „Primeni“
}
// П kuhinja: prolaz između levog i desnog reda (čeoni zid − 2 × 600 mm) treba da bude bar 1300 mm (najmanje 1200 mm)
function upozorenjeProlaza(o) {
    if (!o || o.oblik !== "U" || !o.duzina2) return null;
    const prolaz = o.duzina2 - 120;
    if (prolaz >= 130) return null;
    return h("div", { class: "napomena upozorenje" }, `⚠ Prolaz između levog i desnog reda je ${mmTxt(prolaz)} – preporučeno je bar 1300mm (najmanje 1200mm). Za П kuhinju čeoni zid treba da ima bar 2500mm; razmislite o L kuhinji.`);
}

// Uređaji za ugradnju: šifre modela → mere po šiframa (AI traži na internetu)
// cena dezena sa Pinolesa (iz podaci/dezeni.json, polje c po jedinici j)
const cenaDezenaTekst = d => d && d.c ? `${Math.round(d.c).toLocaleString("sr-RS")} Din/${d.j || "m²"}` : "";
const cenaDezena = d => d && d.c ? h("span", { class: "cena", style: "display:block" }, cenaDezenaTekst(d)) : null;
const UREDJAJI_SIFRE = [["frizider", "Frižider"], ["rerna", "Rerna"], ["ploca", "Ploča za kuvanje"], ["sporet", "Šporet"], ["masina", "Mašina za sudove"], ["mikrotalasna", "Mikrotalasna"], ["aspirator", "Aspirator"], ["popupSuko", "Pop-up šuko"], ["sudopera", "Sudopera"], ["slavina", "Slavina"]];
// Uređaji koji idu u ovu kuhinju (iz izbora u merama i rasporedu) – za svaki se naknadno upisuje šifra
function uredjajiKuhinje(po) {
    return [
        po.frizider === "ugradni" ? ["frizider", "Frižider – ugradni"] : po.frizider === "samostojeci" ? ["frizider", "Frižider – samostojeći (za meru niše)"] : null,
        po.rerna === "donji" ? ["rerna", "Rerna – ugradna, ispod ploče"] : po.rerna === "stub" || po.rerna === "visokar" ? ["rerna", "Rerna – ugradna, u stubu"] : null,
        po.rerna === "sporet" ? ["sporet", "Šporet – samostojeći (za meru niše)"] : ["ploca", `Ploča za kuvanje – ugradna (${po.ploca === "mala" ? "2 ringle" : "4 ringle"}, ${po.plocaTip === "obicna" ? "staklokeramička" : "indukciona"})`],
        po.masina ? ["masina", `Mašina za sudove – ${po.masinaTip === "samostojeca" ? "samostojeća" : "ugradna"} ${po.masina * 10}mm`] : null,
        po.mikrotalasna === "ugradna" ? ["mikrotalasna", "Mikrotalasna – ugradna, u stubu"] : null,
        po.aspirator !== false && po.aspirator !== "ne" ? ["aspirator", "Aspirator – ugradni u gornji korpus"] : null,
        po.popupSuko ? ["popupSuko", "Pop-up šuko – u radnoj ploči"] : null,
        ["sudopera", "Sudopera – ugradna"], ["slavina", "Slavina"]
    ].filter(Boolean);
}
const uredjajiSaSifrom = p => UREDJAJI_SIFRE.map(([k, oznaka]) => p.uredjaji && p.uredjaji[k] && p.uredjaji[k].sifra ? { ...p.uredjaji[k], oznaka, vrsta: k } : null).filter(Boolean);

// Korak 3: dezeni – front (jednobojna / dvobojna kuhinja) i radna ploča
let predloziKes = null;
// ---------- ploče modela (kuhinja, garderober, jedan korpus): lista po dezenu sa kantom, oblačić sa korpusom iz modela, izmena trake po ploči ----------
// ključ ploče: korpus (kljuc ili naziv elementa) | naziv ploče | redni broj iste ploče u korpusu – izmena trake važi samo za tu ploču i pamti se u projektu
function kljuceviPloca(elementi) {
    const out = [];
    for (const el of elementi || []) { const n = {}; for (const d of el.delovi || []) { if (!d.box) continue; const b = (n[d.naziv] = (n[d.naziv] || 0) + 1); out.push({ el, d, kljuc: d._kljuc || `${el.kljuc || el.naziv}|${d.naziv}|${b}` }); } }   // _kljuc: ključ pre brisanja ploča (ostale ploče zadrže svoj ključ)
    return out;
}
// kuhinja: koliko metara kanta po vrsti (PVC, ABS, ABS 2/42) se promenilo ručnim izmenama traka po pločama – ide u obračun (cena prati dodatu/uklonjenu traku)
function kantDeltaKuhinje(plan, m, izmene) {
    if (!izmene || !Object.keys(izmene).length) return null;
    try { const kn = obracunIzPodesavanja().kant || {}, metri = lista => { const o = { pvc: 0, abs: 0, abs242: 0 };
            for (const r of lista) for (const [s, v] of Object.entries(r.kant || {})) { if (!v || /radna/i.test(v)) continue; const t = /pvc/i.test(v) ? "pvc" : /2\/42|\b42\b/.test(v) ? "abs242" : "abs"; o[t] += (s[0] === "d" ? r.duzina : r.sirina) * (r.kom || 1) / 1000; }
            return o; };
        const pre = metri(krojnaListaT(modelKuhinjeT(plan, m, kn))), posle = metri(krojnaListaT(primeniKantIzmene(modelKuhinjeT(plan, m, kn), izmene)));
        return { pvc: posle.pvc - pre.pvc, abs: posle.abs - pre.abs, abs242: posle.abs242 - pre.abs242 }; }
    catch (e) { return null; }
}
// kuhinja: ploče izbačene (🗑) i ploče u drugom dezenu (🎨 samo taj deo) – m² po vrsti materijala ide u obračun (oduzima se / dodaje)
function plocaDeltaKuhinje(plan, m, izmene) {
    const l = Object.entries(izmene || {}).filter(([, v]) => v && (v.obrisana || v.dezen || v.mere)); if (!l.length) return null;
    try { const model = modelKuhinjeT(plan, m, obracunIzPodesavanja().kant || {}), po = new Map(kljuceviPloca(model.elementi).map(x => [x.kljuc, x.d])), out = { dodatno: {} };
        for (const [k, v] of l) { const d = po.get(k); if (!d) continue; const o = osePloce(d), mat = d.mat, radna = /^radna/.test(mat);
            const nd = v.mere && v.mere.duzina > 0 ? Number(v.mere.duzina) : o.duzina, ns = v.mere && v.mere.sirina > 0 ? Number(v.mere.sirina) : o.sirina;
            const staro = radna ? o.duzina / 100 : o.duzina * o.sirina / 10000, novo = radna ? nd / 100 : nd * ns / 10000;   // mera iz SketchUp-a: nova površina
            const dz = !v.obrisana && v.dezen && DEZENI && DEZENI.dezeni.find(x => x.s === v.dezen.s && x.m === v.dezen.m);
            out[mat] = (out[mat] || 0) - staro + (v.obrisana || dz ? 0 : novo);
            if (dz) { const a = out.dodatno[dz.s] || (out.dodatno[dz.s] = { d: dz, kol: 0 }); a.kol += dz.j === "m" ? nd / 100 : nd * ns / 10000; } }
        return out; }
    catch (e) { return null; }
}
// izmene: { ključ: { kant: {d1..s2}, kantovi: { ime trake: opis za SketchUp }, dezen: {s, m}, obrisana: true } } – primenjuje se na model posle pravljenja (krojna, ponuda, Uvezi u SketchUp)
function primeniKantIzmene(model, izmene) {
    if (!model || !izmene || !Object.keys(izmene).length) return model;
    const brisi = new Set();
    for (const { d, kljuc } of kljuceviPloca(model.elementi)) {
        d._kljuc = kljuc;
        const iz = izmene[kljuc]; if (!iz) continue;
        if (iz.obrisana) { brisi.add(d); continue; }                       // 🗑 ploča izbačena iz liste i cene (korak 4, 21.12.)
        const dz = iz.dezen && DEZENI && DEZENI.dezeni.find(x => x.s === iz.dezen.s && x.m === iz.dezen.m);
        if (dz) {                                                           // 🎨 dezen samo te ploče: materijal „dz:šifra“, trake u starom dezenu prelaze u trake novog
            const st = ((model.materijali || {})[d.mat] || {}).sifra || "", z = dezenZaSketchup(dz);
            if (model.materijali && !model.materijali["dz:" + dz.s]) model.materijali["dz:" + dz.s] = { ...z.materijal, tip: "ploca", vrstaDezena: dz.v || "" };
            if (!iz.kant) d.kant = Object.fromEntries(Object.entries(d.kant || {}).map(([s, t]) => [s, t && st && kantUDezenu(t, st) ? novaTrakaZa(t, dz) : t]));
            d.mat = "dz:" + dz.s;
            for (const [ime, o] of Object.entries(z.kantovi)) if (model.kantovi && !model.kantovi[ime]) model.kantovi[ime] = o;
        }
        if (iz.kant) d.kant = { ...iz.kant };
        if (iz.mere && d.box && iz.mere.duzina > 0 && iz.mere.sirina > 0) {   // mera ploče iz SketchUp modela (⬇ Osveži iz SketchUp-a, 21.12.): dužina i širina ploče, debljina ostaje
            if (d.kos) { const o = osePloce(d), q = merePloce(d).slice(); q[o.duz] = Number(iz.mere.duzina); q[o.sir] = Number(iz.mere.sirina); d.mera = q; }   // kosa ploča: menjaju se mere, obris ostaje
            else { const o = osePloce(d), b = d.box.slice(); b[o.duz * 2 + 1] = b[o.duz * 2] + Number(iz.mere.duzina); b[o.sir * 2 + 1] = b[o.sir * 2] + Number(iz.mere.sirina); d.box = b; } }
        for (const [ime, o] of Object.entries(iz.kantovi || {})) if (model.kantovi && !model.kantovi[ime]) model.kantovi[ime] = o;
    }
    if (brisi.size) for (const el of model.elementi || []) el.delovi = (el.delovi || []).filter(d => !brisi.has(d));
    return model;
}
// mere ploče kao u krojnoj listi (kantStrane): dužina, širina, debljina i ose (D1/D2 = strane po širini, Š1/Š2 = strane po dužini)
// uglovi strane ploče (os 0 x, 1 y, 2 z; plus = dalja strana); kosa ploča (kosina) po svom obrisu
function stranaPloce(d, os, plus) {
    const b = d.box, [a, q] = [0, 1, 2].filter(i => i !== os);
    return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => { const n = [0, 0, 0]; n[os] = plus ? 1 : 0; n[a] = s; n[q] = t; return [b[n[0]], b[2 + n[1]], d.kos ? d.kos[n[0] * 2 + n[2]] : b[4 + n[2]]]; });
}
function osePloce(d) {
    const dim = merePloce(d).map(v => Math.round(v * 100) / 100);
    const deb = dim.indexOf(Math.min(...dim)), ost = [0, 1, 2].filter(i => i !== deb);
    const vert = /front|vrata|maska|deko| obloge$/.test(d.naziv) && deb !== 2;
    const duz = vert ? 2 : (dim[ost[0]] >= dim[ost[1]] ? ost[0] : ost[1]), sir = ost.find(i => i !== duz);
    return { duz, sir, deb, duzina: dim[duz], sirina: dim[sir], debljina: dim[deb] };
}
// lista ploča po dezenu sa kantom; izmeni(kljuc, {kant, kantovi}) čuva izmenu (null = vrati kako je u modelu); istakni(kljucKorpusa | null) obeležava korpus na glavnom nacrtu
// ---------- 3D pregled elemenata (pregled3d.js): izabrani element ceo, ostali providni ----------
const bojeDezena = new Map();
pratiCrteze();                                                          // linije na crtežima: tamne na svetlom, svetle na tamnom dezenu
// prosečna boja dezena (iz male slike); null dok se slika ne učita
async function bojaDezena(dz) {
    const izv = dz && (dz.img || dz.slika), url = izv && malaSlika(izv); if (!url) return null;
    if (!bojeDezena.has(dz.s)) bojeDezena.set(dz.s, (async () => { try {
        const im = new Image(); im.src = url; await im.decode(); const c = document.createElement("canvas"); c.width = c.height = 1; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, 1, 1);
        return "#" + [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, "0")).join(""); } catch (e) { bojeDezena.delete(dz.s); return null; } })());
    return bojeDezena.get(dz.s);
}
async function obojPloce(el, dezenZa) {
    const poDz = new Map(); for (const x of el.v3.sve.ploce) { const dz = dezenZa(x); if (dz) poDz.set(dz, [...(poDz.get(dz) || []), x]); }
    await Promise.all([...poDz].map(async ([dz, l]) => { const b = await bojaDezena(dz) || "#cfc4b2"; l.forEach(x => { x.boja = b; }); }));
    // linije goda: isti pravac kao u krojnoj listi; jednobojni dezeni nemaju linije
    for (const x of el.v3.sve.ploce) { x.god = null; const dz = dezenZa(x), q = x.src || {}; if (!imaPravacD(dz) || /staklo|ledja|ogledalo/.test(x.vrsta)) continue; x.god = (q.box ? osaGoda(q, merePloce(q)) !== osePloce(q).duz && q.mat !== "radna" : godS(q)) ? "s" : "d"; }
    el.v3.linijeGoda();
}
const VRSTA_MAT = m => /^(front|frontGornji)$|^dz:/.test(m) ? "front" : /^deko|^oz:/.test(m) ? "maska" : m === "hdf" ? "ledja" : /radna/.test(m) ? "radna" : /staklo/.test(m) ? "staklo" : /^alu/.test(m) ? m : "korpus";
// { podaci, dezenZa, boja } za model aplikacije (kuhinja, garderober, jedan korpus)
const KORPUS_U_FRONTU = /^(stranica|podnica|dno|vrh|rasponka (prednja|zadnja))/i;   // otvorena polica: korpus je u dezenu fronta, ali to nisu vrata
const vrstaPloceM = d => { const v = VRSTA_MAT(d.mat); return v !== "front" ? v === "korpus" && /polic/i.test(d.naziv) ? "polica" : v : /^polica/i.test(d.naziv) ? "polica" : /^leđa/i.test(d.naziv) ? "ledja" : KORPUS_U_FRONTU.test(d.naziv) ? "korpus" : v; };
function izvor3dModela(model, svi) {
    const mat = x => (model.materijali || {})[x.src.mat] || {};
    return { podaci: Object.assign(podaciModela(model, d => /maska|lajsna|cokla|deko/i.test(d.naziv) ? "maska" : vrstaPloceM(d)), { garderober: model.vrsta === "garderober" }),
        dezenZa: x => { const l = svi.filter(d => d.s === mat(x).sifra), r = /^radna/.test(x.src.mat); return l.find(d => (tipPloce(d) === "R") === r) || l[0] || null; }, boja: (t, x) => bojaKanta(t, mat(x).sifra || ""), opis: x => mat(x).sifra || x.src.mat };
}
// kuhinja i garderober: dok dezen frontova (radne ploče) nije izabran, ploče nose privremeni W908 – na crtežu su plave. Ploča kojoj je dezen promenjen pojedinačno je u svom dezenu.
const cekaDezen = (p, x) => { const q = p.__kuhinja && p.__kuhinja.p; if (!q) return false; const dz = q.dezeni || {}, mat = (x.deo ? x.deo.materijal : (x.src || {}).mat) || "";
    return x.vrsta === "radna" ? !dz.radna && q.vrsta !== "garderober" : !dz.front && (/^W908/.test(mat) || x.vrsta === "ledja"); };
// { podaci, dezenZa, boja } za projekat iz SketchUp-a: tačke ploča su iz modela, pa su i mere iste kao u nacrtu
function izvor3dSkice(p, svi) {
    const delovi = p.delovi || [], u = ulogeDelova(delovi), po = new Map(delovi.map((d, i) => [kljucSkice(d), { d, u: u[i] }]));
    const pl = p3Skice(p).filter(x => { const [, a, b, c] = String(x.k).split("|").map(Number); return po.has(x.k) || !(c > 60 && a >= 1800 && b >= 1000); });   // zidovi i pod prostorije nisu elementi
    const vr = vrstePloca3d(p, pl), V = { hdf: "ledja", radna: "radna", deko: "maska", ogledalo: "ogledalo" };
    return { ceka: x => cekaDezen(p, x), podaci: Object.assign(podaciSkice(pl, Object.fromEntries(Object.entries(p.skice.g3 || {}).map(([k, n]) => [k, /^mist /i.test(n) ? n : imeElementa(n)])), p.skice.gr || null, x => { const i = po.get(x.k); return { kant: i ? i.d.kant || {} : {}, deo: i ? i.d : null, vrsta: vr.get(x) || (i && V[i.u]) || "korpus" }; }), { pravilaOkova: p.__kuhinja ? {} : podesavanja().pravilaOkova || {}, garderober: !!(p.__kuhinja && p.__kuhinja.p.vrsta === "garderober") || /garderober/i.test(p.izvor || "") }),
        dezenZa: x => dezenPoImenu((x.deo ? x.deo.materijal : x.src.mat) || "", svi), boja: (t, x) => bojaKanta(t, x.deo ? sifraIz(x.deo.materijal) : ""), opis: x => x.deo ? sifraIz(x.deo.materijal) : "⚠ nije u listi" };
}
// crtež jedne ploče za 3D prozor (SketchUp projekat, kuhinja i garderober)
function komadPloce(iz, x, element) {
    const d = x.deo || x.src, dz = iz.dezenZa(x), m = x.mere; let god = imaPravacD(dz) ? (godS(x.src) ? "s" : "d") : null;
    if (god && x.src && x.src.box) { const b = x.src.box, o = osePloce(x.src); god = osaGoda(x.src, merePloce(x.src)) === o.duz ? "d" : "s"; }
    return crtezKomada({ naziv: x.naziv, element, dezen: dz ? `${dz.s} – ${nazivDezena(dz)}` : iz.opis(x), dz, duzina: m[0], sirina: m[1], debljina: m[2], kant: x.kant || {}, sifra: dz ? dz.s : "", god, kol: x.deo ? d.kol || 1 : 1 });
}
// preko celog ekrana: prikaz i ispod spisak ploča izabranog elementa (dodir ploče je ističe; dodir ploče na crtežu ističe red)
function otvori3d(iz, { pocetni = null, ploca = null, zaKupca = null } = {}) {
    const spisak = h("div", { class: "p3-spisak" }), komad = h("div", { class: "p3-komad" }); let redovi = new Map(), izabrana = null;
    const oznaci = (x, uVidu) => { izabrana = x; komad.replaceChildren(...(x ? [komadPloce(iz, x, (el.v3.lista.find(g => g.ploce.includes(x)) || {}).naziv)] : [])); for (const [q, r] of redovi) r.classList.toggle("izabran", q === x); if (x && uVidu && redovi.get(x)) redovi.get(x).scrollIntoView({ block: "nearest" }); };
    const puni = g => { redovi = new Map(); izabrana = null; komad.replaceChildren();
        const l = g ? g.ploce : []; spisak.replaceChildren(...(l.length ? l.map(x => { const k = ["d1", "d2", "s1", "s2"].filter(s => x.kant && x.kant[s]);
            const r = h("button", { class: "p3-ploca", onclick: () => { const novo = izabrana === x ? null : x; el.v3.istakni(novo, { skok: false }); oznaci(novo); }, onmouseenter: () => { if (SIROKO.matches && !izabrana) el.v3.istakni(x, { skok: false }); }, onmouseleave: () => { if (SIROKO.matches && !izabrana) el.v3.istakni(null); } },
                h("b", {}, x.naziv), h("span", {}, x.mere.map(mm1).join(" × ")), h("span", { class: "sitno" }, iz.opis(x) + (k.length ? " · kant " + k.map(s => s.toUpperCase().replace("S", "Š")).join(" ") : "")));
            redovi.set(x, r); return r; }) : [h("p", { class: "opis" }, "Dodirnite element na crtežu ili ga izaberite strelicama ‹ › – vidi se ceo, ostali su providni.")])); };
    const el = pregled3d(iz.podaci, { pocetni, zaKupca, bojaKanta: iz.boja, klasa: "p3-veliki", naIzbor: puni, naPlocu: (x, klik) => { if (!klik) return; const novo = izabrana === x ? null : x; el.v3.istakni(novo, { skok: false }); oznaci(novo, true); } });
    otvoriList("🧊 Elementi u 3D", h("div", { class: "p3-raspored" }, el, h("div", { class: "p3-desno" }, h("p", { class: "sitno" }, "Srednji (ili levi) taster miša / jedan prst: okretanje · točkić / dva prsta: zum · desni taster: pomeranje · dupli klik: početak"), komad, spisak)));
    puni(el.v3.lista.find(g => g.id === el.v3.stanje.g.id) || null); obojPloce(el, x => iz.ceka && iz.ceka(x) ? null : iz.dezenZa(x));
    if (ploca) setTimeout(() => { const x = el.v3.nadji(ploca); if (x) { el.v3.istakni(x); if (el.v3.stanje.g !== el.v3.sve) puni(el.v3.stanje.g); oznaci(x, true); } }, 60);
    return el;
}
// 👤 Za kupca: samo 3D slika preko celog ekrana – dezeni, zidovi, pod, uređaji, ručke; vrata se otvaraju klikom. Ništa ne menja u projektu.
async function otvoriKupca(iz, opcije = {}) {
    if (opcije.projekat === undefined) { const id = (location.hash.match(/^#\/p\/([^/]+)/) || [])[1]; opcije = { ...opcije, projekat: id ? await projekti.uzmi(decodeURIComponent(id)).catch(() => null) : null }; }
    if (opcije.projekat && !opcije.bojeZidova) opcije = { ...opcije, bojeZidova: opcije.projekat.bojaZidova || null };
    if (opcije.samoSlika === "link") return { iz, opcije };                  // link za investitora: samo podaci prikaza
    if (opcije.samoSlika) return slikaKupca(iz, opcije);
    try {
        const { prikazKupca } = await import("./kupac3d.js"), el = prikazKupca(iz.podaci, { dezenZa: iz.dezenZa, ...opcije });
        const l = otvoriList("👤 " + (opcije.naziv || "Prikaz za kupca"), el); l.classList.add("list-kupac"); l.zatvori = () => el.k3.zatvori();
        if (opcije.projekat) el.append(h("button", { class: "p3-dugme k3-boja", onclick: () => { l.remove(); l.zatvori(); otvoriBojuZidova(opcije.projekat); } }, "🎨 Boja zidova"));
        el.append(h("p", { class: "k3-uputstvo" }, SIROKO.matches ? "Klik na vrata ili fioku: otvaranje · prevlačenje: okretanje · točkić: zum · desni taster: pomeranje" : "Dodir vrata: otvaranje · prst: okretanje · dva prsta: zum"));
        return el;
    } catch (e) { console.error(e); poruka("Prikaz za kupca: prvo izaberite raspored i dezene."); }
}
// ista 3D slika za štampu (početni pogled, zatvorena vrata): crta se van ekrana, vraća sliku ili null
async function slikaKupca(iz, opcije) {
    const [{ prikazKupca }, { slikaIzBloba }] = await Promise.all([import("./kupac3d.js"), import("./izvestaj.js")]), dpr = Math.min(2, window.devicePixelRatio || 1);
    const vk = opcije.mala ? 0.5 : opcije.razmera || 1, okvir = h("div", { style: `position:fixed;left:-10000px;top:0;width:${1800 * vk / dpr}px;height:${1150 * vk / dpr}px;display:flex;pointer-events:none` }), el = prikazKupca(iz.podaci, { dezenZa: iz.dezenZa, ...opcije });
    okvir.append(el); document.body.append(okvir);
    try { const b = await el.k3.gotovaSlika({ sOznakama: !!opcije.oznake, brojevi: opcije.brojevi || null }); return b ? await slikaIzBloba(b) : null; } finally { el.k3.zatvori(); okvir.remove(); }
}
// model aplikacije (kuhinja ili garderober) za kupca; plan daje uređaje, prozore i pločice
async function kupacModela(model, { plan = null, m = {}, naziv = "", visina = 0, samoSlika = false, oznake = false, projekat } = {}) {
    const [b, { osaGoda, tablaMaterijala }, { STANDARD }] = await Promise.all([dezeni(), import("./model3d.js"), import("./plan.js")]), iz = izvor3dModela(model, b.dezeni), zid = new Map(iz.podaci.grupe.map(g => [g.id, (model.zidovi || []).find(z => z.kljuc === g.el.zid)]));
    const god = x => { const q = x.src.box, z = zid.get(x.g); if (!q || !z) return null; const dim = merePloce(x.src), deb = dim.indexOf(Math.min(...dim)); let o = osaGoda(x.src, dim);   // isti pravac goda kao u krojnoj listi
        const dr = [0, 1, 2].find(i => i !== o && i !== deb), TABLA = tablaMaterijala((model.materijali || {})[x.src.mat]); if (x.src.mat !== "radna" && (dim[o] > TABLA[0] || dim[dr] > TABLA[1]) && dim[dr] <= TABLA[0] && dim[o] <= TABLA[1]) o = dr;   // ne staje na tablu: okrenut, kao u listi
        return o === 2 ? [0, 0, 1] : o === 0 ? [z.pravac[0], -z.pravac[1], 0] : [z.normala[0], -z.normala[1], 0]; };
    const gar = model.vrsta === "garderober", o = (plan && plan.opcije) || {}, GDNO = STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak;
    const plocice = gar || (m.obloga && !o.plociceZidovi) ? null : (model.zidovi || []).filter(z => !o.plociceZidovi || (o.plociceZidovi[z.kljuc] || {}).vrsta === "plocice").flatMap(z => { const r = model.elementi.filter(e => e.zid === z.kljuc).flatMap(e => e.delovi.filter(d => /^radna/.test(d.mat) && d.box).map(d => [e.x + d.box[0], e.x + d.box[1], d.box[5]])); if (!r.length) return [];
        const ugao = s => model.zidovi.some(w => w !== z && (w.normala[0] * z.pravac[0] + w.normala[1] * z.pravac[1]) * s > 0.9), od = Math.min(...r.map(q => q[0])), kraj = Math.max(...r.map(q => q[1]));   // pločice idu do samog ugla
        return [{ zid: z.kljuc, od: ugao(1) && od < 75 ? 0 : od, do: ugao(-1) && z.duzina - kraj < 75 ? z.duzina : kraj, z0: Math.max(...r.map(q => q[2])), z1: GDNO, deb: (o.plociceZidovi ? o.plociceZidovi[z.kljuc].debljina : STANDARD.plociceIza) || 0.8 }]; });
    return otvoriKupca(iz, { naziv, samoSlika, oznake, projekat, godPloce: god, plan: gar ? null : plan, prostor: { zidovi: model.zidovi, visina: visina || o.visinaProstora || 260, prozori: o.prozori || [], plocice }, rucke: !(plan && (plan.opcije || {}).rucice === false) });
}
const kupacPlana = async (plan, m, naziv, samoSlika = false, projekat = undefined) => { try { const { modelKuhinje } = await import("./model3d.js"); return await kupacModela(modelKuhinje(plan, m, obracunIzPodesavanja().kant || {}), { plan, m, naziv, samoSlika, oznake: samoSlika, projekat }); } catch (e) { console.error(e); if (samoSlika) return null; poruka("Prikaz za kupca: prvo izaberite raspored."); } };
// projekat iz SketchUp-a: prostor (zidovi, prozori, pločice) je iz modela; ručke se vide samo ako su nacrtane u modelu, inače se mogu uključiti dugmetom „Ručke“
const NIJE_NAMESTAJ = /plo[čc]ic|keramik|\btile|^prozor|^window|^zid(ovi)?\b|^wall|^pod$|^plafon$/i, JE_RUCKA = /^(ru[čc]k|ru[čc]ic|handle|knob)/i;
async function kupacSkice(p, samoSlika = false) {
    const b = await dezeni(), iz = izvor3dSkice(p, b.dezeni), rucka = x => JE_RUCKA.test(x.naziv) || JE_RUCKA.test(((p.skice || {}).g3 || {})[x.g] || ""), imaRucke = iz.podaci.ploce.some(rucka);
    iz.podaci.ploce = iz.podaci.ploce.filter(x => !rucka(x) && !(NIJE_NAMESTAJ.test(x.naziv) || /plo[čc]ic|keramik|\btile/i.test(x.src.mat || "")));
    const ids = new Set(iz.podaci.ploce.map(x => x.g)); for (const g of [...iz.podaci.grupe]) if (ids.has(g.id)) { let r = g.rod; while (r && !ids.has(r)) { ids.add(r); r = (iz.podaci.grupe.find(q => q.id === r) || {}).rod; } }
    iz.podaci.grupe = iz.podaci.grupe.filter(g => ids.has(g.id));
    const rot = p3Okret.get(p.skice.p3) || (q => q), skica = (p.skice.prostor || []).map(z => ({ P0: rot(z.pocetak), u: rot([...z.pravac, 0]), n: rot([...z.normala, 0]), duzina: z.duzina, visina: z.visina, otvori: z.otvori || [], plocice: z.plocice || null, boja: z.boja || null }));
    if (jeSamoObloga(p) && !skica.length) { const ob = oblogaMat(p, b).oblogeZida, H = p.visina || 260;   // 🧱 samo obloga: zidovi iz mera prostora (24.12.)
        for (const z of zidoviObloge(p)) skica.push({ kljuc: z.kljuc, P0: rot([z.pocetak[0], -z.pocetak[1], 0]), u: rot([z.pravac[0], -z.pravac[1], 0]), n: rot([z.normala[0], -z.normala[1], 0]), duzina: z.duzina, visina: H, plocice: null, boja: null, otvori: ((ob || {}).prepreke || {})[z.kljuc] ? ob.prepreke[z.kljuc].filter(q => /prozor|vrata/.test(q.vrsta)).map(q => ({ x0: q.x0, x1: q.x1, z0: q.z0, z1: Math.min(H, q.z1) })) : [] }); }
    // kuhinja poslata iz aplikacije u SketchUp: zidovi, prozori i frižider iz njenog projekta (dodatak 1.42.0), kad zidovi nisu nacrtani u modelu
    let uredjajiPlan = null; const app = !skica.length && ((p.skice.app || [])[0]);
    if (app && app.t && app.t.length === 16) try {
        const pr = app.projekat, plan = planProjekta(pr), o = plan.opcije || {}, T = app.t, H = Number(o.visinaProstora) || Number((pr.mere || {}).visina) || 260;
        const uSu = q => { const x = -q[0] / 2.54, y = q[1] / 2.54, z = (q[2] || 0) / 2.54; return [0, 1, 2].map(i => (T[i] * x + T[4 + i] * y + T[8 + i] * z + T[12 + i]) * 2.54); };   // app (cm) → SketchUp: x obrnut, pa položaj kuhinje u modelu
        const vSu = v => { const r = [0, 1].map(i => -v[0] * T[i] + v[1] * T[4 + i]), d = Math.hypot(...r) || 1; return r.map(q => q / d); };
        for (const z of app.zidovi || []) if (z && z.pocetak && z.duzina > 0) skica.push({ kljuc: z.kljuc, P0: rot(uSu([z.pocetak[0], z.pocetak[1], 0])), u: rot([...vSu(z.pravac), 0]), n: rot([...vSu(z.normala), 0]), duzina: z.duzina, visina: H, plocice: null, boja: null,
            otvori: (o.prozori || []).filter(q => q && q.zid === z.kljuc && q.sirina > 0).map(q => { const a = Number(q.parapet) || 90; return { x0: q.x, x1: q.x + q.sirina, z0: a, z1: Math.min(H - 5, a + (Number(q.visina) || 140)) }; }) });
        uredjajiPlan = plan;
    } catch (e) { console.error(e); }
    const el = await otvoriKupca(iz, { naziv: p.naziv || "Prikaz za kupca", samoSlika, projekat: p, rucke: opcijeSpoljnog(p).otvaranje !== "push", ruckeVidljive: imaRucke, uredjaji: opcijeSpoljnog(p), uredjajiPlan, ...(skica.length ? { prostor: { skica } } : {}) });
    if (el && !samoSlika && !skica.length) el.append(h("p", { class: "k3-uputstvo" }, p.skice.prostor ? "U modelu nema nacrtanih zidova." : "ℹ Zidovi, prozori i pločice se učitavaju iz modela: „🔄 Osveži iz SketchUp-a“ (dodatak 1.40.0)."));
    return el;
}
// 🔗 Link za investitora (traženo 23.12.): 3D prikaz bez cena; svi podaci su u linku, ništa se ne čuva na serveru
const SAJT = "https://stamenovmilan.github.io/mist-kuhinja/";
// { iz, opcije } prikaza za kupca, isto za kuhinju, garderober, TV set i uvučene (link, boja zidova)
async function podaciKupca(p) {
    const b = await dezeni(); let r;
    if (p.vrsta === "spoljni") r = await kupacSkice(p, "link");
    else if (p.vrsta === "garderober") { const d = await podaciGarderobera(p); r = await kupacModela(d.model, { projekat: p, plan: d.plan, m: d.m, visina: p.visina, samoSlika: "link" }); }
    else r = await kupacPlana(planProjekta(p), materijal(p, b), "", "link", p);
    if (!r || !r.iz || !r.iz.podaci.ploce.length) throw new Error("nema crteža");
    return r;
}
const nazivZaLink = p => jeSamoObloga(p) ? "Obloga zida" : p.tvset ? "TV set" : p.vrsta === "garderober" || /garderob|plakar|ormar/i.test(p.naziv || "") ? "Garderober" : /tv/i.test(p.naziv || "") ? "TV set" : /kupatil/i.test(p.naziv || "") ? "Kupatilo" : "Kuhinja";
// slika modela za link (Viber, WhatsApp): 1200 × 630, ceo nameštaj u kadru; vraća base64 JPEG
async function slikaZaLink(r) {
    const im = await slikaKupca(r.iz, { ...r.opcije, samoSlika: true, oznake: false, razmera: 0.6 }); if (!im) throw new Error("slika modela nije uspela");
    const W = 1200, H = 630, w = im.naturalWidth || im.width, v = im.naturalHeight || im.height, c = document.createElement("canvas"), g = c.getContext("2d"), crtaj = k => g.drawImage(im, (W - w * k) / 2, (H - v * k) / 2, w * k, v * k); c.width = W; c.height = H;
    g.filter = "blur(24px)"; crtaj(Math.max(W / w, H / v) * 1.1); g.filter = "none"; crtaj(Math.min(W / w, H / v)); return c.toDataURL("image/jpeg", 0.82).split(",")[1];
}
const kopirajLink = async (t, polje) => { try { await navigator.clipboard.writeText(t); } catch (e) { polje.select(); document.execCommand("copy"); } poruka("📋 Link je kopiran."); };
const dugmadLinka = (link, tekst, polje) => h("div", { class: "red", style: "flex-wrap:wrap;gap:8px" }, navigator.share ? h("button", { class: "glavno", onclick: () => navigator.share({ title: "3D prikaz nameštaja", text: tekst }).catch(() => { }) }, "📤 Pošalji (Viber, WhatsApp, e-pošta…)") : null,
    h("button", { class: navigator.share ? "" : "glavno", onclick: () => kopirajLink(link, polje) }, "📋 Kopiraj link"), h("button", { onclick: () => window.open(link, "_blank", "noopener") }, "👁 Pogledaj kao investitor"));
// više modela u jednom linku: naslovi bez imena kupca („Kuhinja“, „Garderober 1“, „Garderober 2“)
const spojNazive = l => l.length < 2 ? l[0] || "Nameštaj" : l.slice(0, -1).map((t, i) => i ? malo1(t) : t).join(", ") + " i " + malo1(l[l.length - 1]), malo1 = t => /^TV/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
async function zbirnaSlikaLinka(slike) {                                    // do 4 modela na jednoj slici 1200 × 630
    if (slike.length === 1) return slike[0]; const l = slike.slice(0, 4), c = document.createElement("canvas"), g = c.getContext("2d"), kol = 2, redova = Math.ceil(l.length / 2), W = 1200, H = 630; c.width = W; c.height = H; g.fillStyle = "#0c1d47"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < l.length; i++) { const im = new Image(); im.src = "data:image/jpeg;base64," + l[i]; await im.decode(); const sir = i === 2 && l.length === 3 ? W : W / kol, x = i === 2 && l.length === 3 ? 0 : (i % 2) * W / kol, v = H / redova, y = Math.floor(i / 2) * v, crt = (s, f) => { g.save(); g.beginPath(); g.rect(x + 2, y + 2, sir - 4, v - 4); g.clip(); g.filter = f; g.drawImage(im, x + (sir - im.width * s) / 2, y + (v - im.height * s) / 2, im.width * s, im.height * s); g.restore(); };
        crt(Math.max(sir / im.width, v / im.height) * 1.1, "blur(20px)"); crt(Math.min(sir / im.width, v / im.height), "none"); }   // ceo nameštaj u kadru
    return c.toDataURL("image/jpeg", 0.82).split(",")[1];
}
async function otvoriLinkInvestitora(p, stavke = null) {   // stavke: p je kupac, jedan link za sve njegove projekte (traženo 24.12.)
    const telo = h("div", {}, h("p", { class: "opis" }, "Pravim link…")), lista = otvoriList("🔗 Link za investitora", telo);
    if (p.zakljucano || stavke && p.zavrsen) { telo.replaceChildren(h("p", { class: "opis upozorenje" }, "🔒 Projekat je završen, pa je njegov link ugašen. Za nov link skinite oznaku „✅ Projekat završen“ kod kupca.")); return; }
    const L = await import("./linkovi.js"), { spakuj } = await import("./investitor.js"), bez = []; let naslov = stavke ? "" : nazivZaLink(p), modeli = [], kod;
    try {
        for (const x of stavke || [p]) try { modeli.push({ r: await podaciKupca(x), n: nazivZaLink(x) }); } catch (e) { if (!stavke) throw e; console.warn(e); bez.push(x.naziv || ikonaStavke(x)); }
        if (!modeli.length) throw new Error("nema modela");
        if (stavke) { naslov = spojNazive([...new Set(modeli.map(m => m.n))]); const po = new Map(); for (const m of modeli) if (modeli.filter(q => q.n.replace(/ \d+$/, "") === m.n).length > 1 || po.has(m.n)) { const b = (po.get(m.n) || 0) + 1; po.set(m.n, b); m.ime = `${m.n} ${b}`; } }
        const kodovi = []; for (const m of modeli) kodovi.push(await spakuj(m.r.iz, m.r.opcije, m.ime || m.n)); kod = kodovi.join(".");
    } catch (e) { console.error(e); telo.replaceChildren(h("p", { class: "opis upozorenje" }, "Link ne može da se napravi: prvo izaberite raspored i dezene.")); return; }
    const kratak = async () => {
        telo.replaceChildren(h("p", { class: "opis" }, "Pravim sliku modela i stavljam 3D prikaz na internet…"));
        try {
            if (!L.imaVezu()) throw new L.NemaPristupa("uređaj nije povezan sa GitHub-om");
            await L.proveriPristup(); const slike = []; for (const m of modeli.slice(0, 4)) slike.push(await slikaZaLink(m.r)); const slika = await zbirnaSlikaLinka(slike), id = (p.link3d || {}).id || L.noviId3d(); await L.objavi3d(id, { kod, slika, naslov });
            p.link3d = { id, datum: new Date().toISOString() }; await projekti.sacuvaj(p);
            const link = L.adresa3d(id), tekst = "Pogledajte vaš nameštaj u 3D. Okrećite ga prstom i dodirnite vrata da ih otvorite:\n" + link, polje = h("input", { type: "text", readonly: true, class: "inv-link", "aria-label": "Link za investitora", value: link }), st = h("p", { class: "opis" }, "⏳ Link je napravljen. Proradiće za oko minut – sačekajte, da bi se uz njega videla i slika…"), mesto = h("div");
            telo.replaceChildren(h("section", { class: "karta" }, h("img", { class: "inv-slika", src: "data:image/jpeg;base64," + slika, alt: "Slika koja se vidi uz link" }), polje, st, mesto,
                stavke ? h("p", { class: "opis" }, `U linku: ${modeli.map(m => m.ime || m.n).join(", ")}.` + (bez.length ? ` Nije u linku (nema crtež): ${bez.join(", ")}.` : "")) : null,
                h("p", { class: "opis" }, "Posle izmene projekta otvorite ovaj prozor ponovo: link ostaje isti, a prikaz se obnovi. Link se gasi kad projekat označite kao završen."),
                h("p", { class: "opis" }, "🔒 Na linku nema cena, imena kupca ni telefona. Ko ima link može da vidi 3D prikaz.")));
            const radi = await L.sacekaj3d(id, kod, 240000, () => lista.isConnected); if (!lista.isConnected) return;
            st.textContent = radi ? "✓ Link radi. Možete da ga pošaljete." : "⚠ Link još nije proradio. GitHub ponekad kasni – probajte „👁 Pogledaj“ za koji minut, pa ga tek onda pošaljite."; mesto.replaceChildren(dugmadLinka(link, tekst, polje));
        } catch (e) { console.error(e); const pristup = e instanceof L.NemaPristupa;
            telo.replaceChildren(h("section", { class: "karta" }, h("p", { class: "opis upozorenje" }, "⚠ Kratak link nije napravljen: " + (pristup ? "GitHub ključ ove aplikacije nema pristup repozitorijumu „mist-3d“." : e.message)),
                pristup ? h("p", { class: "opis" }, "Na GitHub-u otvorite svoj ključ (Fine-grained tokens) → Edit → Repository access → dodajte „mist-3d“ → Update. Ključ ostaje isti, pa se na uređajima ništa ne menja.") : null,
                h("div", { class: "red", style: "flex-wrap:wrap;gap:8px" }, pristup ? h("button", { class: "glavno", onclick: () => window.open("https://github.com/settings/personal-access-tokens", "_blank", "noopener") }, "🔑 Otvori GitHub ključeve") : null, h("button", { onclick: kratak }, "↻ Pokušaj ponovo"), h("button", { onclick: dugacak }, "Napravi dugačak link (bez slike)")))); }
    };
    // rezerva bez GitHub-a: ceo model u linku, važi 30 dana
    const dugacak = async () => { const link = `${/\.github\.io$/.test(location.hostname) ? new URL("./", location.href.split("#")[0]).href : SAJT}investitor.html#k=${kod}`, vaziDo = (await import("./investitor.js")).rokLinka().toLocaleDateString("sr-RS"), polje = h("textarea", { readonly: true, rows: 4, class: "inv-link", "aria-label": "Link za investitora" }); polje.value = link;
        telo.replaceChildren(h("section", { class: "karta" }, h("p", { class: "opis" }, `Dugačak link (${link.length.toLocaleString("sr-RS")} znakova) nosi ceo crtež u sebi i nema sliku. Važi 30 dana, do ${vaziDo} – i ako projekat završite pre toga.`), dugmadLinka(link, `Pogledajte vaš nameštaj u 3D (link važi do ${vaziDo}):\n${link}`, polje), polje)); };
    await kratak();
}
// završen ili obrisan projekat: njegova stranica se briše sa interneta; bez veze se pokušava ponovo pri sledećoj sinhronizaciji
const KLJ_GASI = "mist-gasi-linkove", zaGasenje = () => { try { return JSON.parse(localStorage.getItem(KLJ_GASI)) || []; } catch (e) { return []; } };
let gasenjeUToku = false;
async function ugasiLinkove() {
    if (gasenjeUToku) return; gasenjeUToku = true;
    try { const svi = await projekti.sve(), zavrseni = new Set(svi.filter(x => x.vrsta === "kupac" && x.zavrsen).map(x => x.id)), gotovi = svi.filter(x => x.link3d && (x.zakljucano || zavrseni.has(x.kupacId) || zavrseni.has(x.id))), red = zaGasenje(), ids = [...new Set([...gotovi.map(x => x.link3d.id), ...red])]; if (!ids.length) return;
        const L = await import("./linkovi.js"); if (!L.imaVezu()) return; await L.ugasi3d(ids);
        for (const x of gotovi) { const p = await projekti.uzmi(x.id); if (p && p.link3d && ids.includes(p.link3d.id)) { delete p.link3d; await projekti.sacuvaj(p); } }
        localStorage.setItem(KLJ_GASI, JSON.stringify(zaGasenje().filter(i => !ids.includes(i)))); poruka(ids.length === 1 ? "🔗 Link za investitora je ugašen." : `🔗 Ugašeno linkova za investitora: ${ids.length}.`);
    } catch (e) { console.warn("gašenje linka", e); } finally { gasenjeUToku = false; }
}
// 🎨 Boja zidova (traženo 23.12.): p.bojaZidova = { svi | A | B | C…: { boja, slika?, cm?, odnos? } } – isto za sve vrste projekata; ne utiče na cenu ni krojnu listu
const BOJE_ZIDA = [["Bela", "#f4f3ef"], ["Slonova kost", "#efe7d6"], ["Krem", "#e6d8bd"], ["Bež", "#d6c4a6"], ["Pesak", "#c9b493"], ["Kapućino", "#a98d74"], ["Svetlo siva", "#d9dadb"], ["Siva", "#a9acaf"], ["Greige", "#bdb5a9"], ["Antracit", "#4a4e53"],
    ["Žalfija", "#a9b39a"], ["Maslinasta", "#7f8262"], ["Tamno zelena", "#3f5548"], ["Svetlo plava", "#bccdd8"], ["Plavo siva", "#7d8c99"], ["Teget", "#2f3f58"], ["Terakota", "#b8694a"], ["Puder roze", "#dcbdb3"], ["Žuta", "#e7c66b"]];
const zidIme = k => k === "svi" ? "Svi zidovi" : "Zid " + k;
const bojaUzorak = b => b && b.slika ? `background:url(${b.slika}) center/cover` : `background:${(b && b.boja) || "#d8d2c8"}`;
const nazivBojeZida = b => !b ? "kao do sada" : b.slika ? "dekorativna slika" : (BOJE_ZIDA.find(x => x[1] === b.boja) || [b.boja])[0];
function karticaBojeZidova(p) {
    const l = Object.entries(p.bojaZidova || {});
    return h("section", { class: "karta" }, h("h2", {}, "🎨 Boja zidova"),
        h("div", { class: "izbor-rez", onclick: () => otvoriBojuZidova(p) }, h("div", { class: "bez-slike", style: bojaUzorak(l.length ? l[0][1] : null) }),
            h("div", { style: "min-width:0" }, h("b", { style: "font-size:.85rem" }, l.length ? l.map(([k, b]) => `${zidIme(k)}: ${nazivBojeZida(b)}`).join(" · ") : "Zidovi su u osnovnoj boji"), h("span", { class: "sitno" }, "Vidi se u 3D prikazu za kupca, PDF ponudi i linku. Ne menja cenu.")),
            h("span", { class: "sitno" }, "Promeni ›")));
}
// slika za zid: najviše 640 px (čuva se u projektu, pa ide i na druge uređaje) + prosečna boja i odnos strana
async function slikaZida(blob) {
    const { smanji } = await import("./baza.js"), mala = await smanji(blob, 640, 0.8), slika = await new Promise((ok, ne) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ne; r.readAsDataURL(mala); });
    const im = new Image(); im.src = slika; await im.decode(); const c = document.createElement("canvas"); c.width = c.height = 1; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, 1, 1);
    return { slika, boja: "#" + [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v.toString(16).padStart(2, "0")).join(""), odnos: Math.round(im.naturalHeight / im.naturalWidth * 1000) / 1000, cm: 200 };
}
async function otvoriBojuZidova(p) {
    let r, z; try { r = await podaciKupca(p); z = (await import("./kupac3d.js")).zidoviPrikaza(r.iz.podaci, r.opcije); } catch (e) { console.error(e); poruka("Boja zidova: prvo izaberite raspored i dezene."); return; }
    const zidovi = z.zidovi, boje = () => p.bojaZidova || {}, za = k => boje()[k] || (k === "svi" ? null : boje().svi) || null;
    let izabran = "svi", krug = 0, menjano = false;
    const slika3d = h("div", { class: "bz-slika" }), tlocrt = h("div"), desno = h("div");
    const osvezi3d = async () => { const br = ++krug; const s = h("span", {}, "Pravim sliku…"); slika3d.querySelectorAll("span").forEach(x => x.remove()); slika3d.append(s); await new Promise(ok => setTimeout(ok, 250)); if (br !== krug || !slika3d.isConnected) return;
        const im = await slikaKupca(r.iz, { ...r.opcije, samoSlika: true, oznake: false, mala: true, bojeZidova: boje() }).catch(() => null); if (br !== krug) return; if (im) { im.alt = "3D prikaz sa izabranom bojom zidova"; slika3d.replaceChildren(im); } else s.textContent = "Slika nije uspela – pogledajte „👤 Za kupca“."; };
    const upisi = async b => { const n = { ...boje() }; if (izabran === "svi") { for (const k of Object.keys(n)) delete n[k]; if (b) n.svi = b; } else if (b) n[izabran] = b; else delete n[izabran];
        if (Object.keys(n).length) p.bojaZidova = n; else delete p.bojaZidova; menjano = true; await projekti.sacuvaj(p); crtaj(); osvezi3d(); };
    const dodaj = async blob => { if (!blob || !/^image\//.test(blob.type)) { poruka("To nije slika."); return; } try { await upisi(await slikaZida(blob)); poruka(`🖼 Slika je na: ${zidIme(izabran).toLowerCase()}`); } catch (e) { console.error(e); poruka("Ova slika ne može da se otvori. Probajte drugu."); } };
    const nalepi = async () => { try { for (const s of await navigator.clipboard.read()) { const t = s.types.find(x => /^image\//.test(x)); if (t) { await dodaj(await s.getType(t)); return; } } poruka("Nema kopirane slike. Na Google-u prvo držite prst na slici i izaberite „Kopiraj sliku“."); } catch (e) { poruka("Lepljenje nije dozvoljeno – sačuvajte sliku, pa „🖼 Dodaj sliku“."); } };
    const naTastere = e => { const f = [...((e.clipboardData || {}).files || [])].find(x => /^image\//.test(x.type)); if (f) { e.preventDefault(); dodaj(f); } };
    // tlocrt: nameštaj i zidovi odozgo, dodir bira zid
    const crtajTlocrt = () => { const [x0, x1, y0, y1] = z.ok, t = zidovi.flatMap(w => [w.a, w.b]), X0 = Math.min(x0, ...t.map(q => q[0])), X1 = Math.max(x1, ...t.map(q => q[0])), Y0 = Math.min(y0, ...t.map(q => q[1])), Y1 = Math.max(y1, ...t.map(q => q[1])), m = Math.max(X1 - X0, Y1 - Y0) * 0.09, f = m * 0.75;
        const N = "http://www.w3.org/2000/svg", e = (n, a, ...d) => { const x = document.createElementNS(N, n); for (const k in a) x.setAttribute(k, a[k]); x.append(...d); return x; }, y = v => -v;
        return e("svg", { class: "bz-tlocrt", viewBox: `${X0 - m} ${-Y1 - m} ${X1 - X0 + 2 * m} ${Y1 - Y0 + 2 * m}`, role: "img", "aria-label": "Zidovi odozgo" },
            e("rect", { x: x0, y: -y1, width: x1 - x0, height: y1 - y0, fill: "#d2a964", opacity: 0.35, stroke: "#6b4f2a", "stroke-width": m * 0.05 }),
            ...zidovi.map(w => { const akt = izabran === "svi" || izabran === w.kljuc, g = e("g", {}), [ax, ay, bx, by] = [w.a[0], y(w.a[1]), w.b[0], y(w.b[1])], pom = [-w.n[0] * m * 0.2, w.n[1] * m * 0.2], c = [(ax + bx) / 2 + w.n[0] * m * 0.62, (ay + by) / 2 - w.n[1] * m * 0.62];
                const l = (b, s, ext = {}) => e("line", { x1: ax + pom[0], y1: ay + pom[1], x2: bx + pom[0], y2: by + pom[1], stroke: b, "stroke-width": s, ...ext });
                g.append(l("transparent", m * 1.6), l(akt ? "#FFC629" : "#5b6573", m * 0.52), l((za(w.kljuc) || {}).boja || "#d8d2c8", m * 0.3), e("circle", { cx: c[0], cy: c[1], r: f * 0.5, fill: akt ? "#FFC629" : "#fff", stroke: "#17202E", "stroke-width": m * 0.04 }), e("text", { x: c[0], y: c[1] + f * 0.2, "font-size": f * 0.6, "text-anchor": "middle", "font-weight": 700, fill: "#17202E" }, w.kljuc));
                g.addEventListener("click", () => { izabran = w.kljuc; crtaj(); }); return g; })); };
    const trazi = h("input", { type: "search", placeholder: "npr. dekorativni malter siva", onkeydown: e => { if (e.key === "Enter") google(); } });
    const google = () => { const t = trazi.value.trim(); if (!t) { poruka("Prvo upišite šta tražite ili dodirnite predlog."); trazi.focus(); return; } if (navigator.onLine === false) { poruka("📴 Nema interneta – paleta boja radi i bez njega."); return; }
        window.open("https://www.google.com/search?udm=2&q=" + encodeURIComponent(/zid|tapet|cigl|kamen/i.test(t) ? t : t + " zid"), "_blank", "noopener"); };
    function crtaj() {
        const b = za(izabran), svoja = boje()[izabran];
        tlocrt.replaceChildren(h("div", { class: "cipovi" }, ...["svi", ...zidovi.map(w => w.kljuc)].map(k => h("button", { class: "cip" + (izabran === k ? " aktivan" : ""), onclick: () => { izabran = k; crtaj(); } }, zidIme(k)))), crtajTlocrt());
        const bira = h("input", { type: "file", accept: "image/*", style: "display:none", onchange: e => { dodaj(e.target.files[0]); e.target.value = ""; } });
        desno.replaceChildren(...bez(
            h("section", { class: "karta" }, h("h2", {}, `${zidIme(izabran)}: ${nazivBojeZida(b)}`), h("div", { class: "bz-paleta" },
                ...BOJE_ZIDA.map(([n, x]) => h("button", { class: b && !b.slika && b.boja === x ? "aktivan" : "", onclick: () => upisi({ boja: x }) }, h("i", { style: `background:${x}` }), n)),
                h("label", {}, h("input", { type: "color", value: (b && b.boja) || "#d8d2c8", "aria-label": "Druga boja", onchange: e => upisi({ boja: e.target.value }) }), "Druga boja")),
                svoja ? h("button", { style: "margin-top:8px", onclick: () => upisi(null) }, izabran === "svi" || !boje().svi ? "↺ Vrati osnovnu boju" : "↺ Kao svi zidovi") : null),
            h("section", { class: "karta" }, h("h2", {}, "🖼 Dekorativna tehnika"),
                h("div", { class: "cipovi" }, ...["dekorativni malter", "mikrocement", "cigla", "kamen", "beton", "tapeta"].map(t => h("button", { class: "cip", onclick: () => { trazi.value = t; } }, t))), h("label", { class: "polje", style: "margin:0" }, trazi),
                h("button", { class: "glavno", style: "width:100%;margin:8px 0", onclick: google }, "🔎 Traži na Google slikama"),
                h("p", { class: "opis" }, SIROKO.matches ? "Desni klik na sliku → „Kopiraj sliku“, pa se vratite ovde i kliknite „📋 Nalepi“ (ili Ctrl+V)." : "Dodirnite sliku, držite prst na njoj → „Kopiraj sliku“, pa se vratite ovde i dodirnite „📋 Nalepi“."),
                h("div", { class: "red" }, navigator.clipboard && navigator.clipboard.read ? h("button", { onclick: nalepi }, "📋 Nalepi") : null, h("button", { onclick: () => bira.click() }, "🖼 Dodaj sliku"), bira),
                b && b.slika ? h("div", {}, h("p", { class: "opis", style: "margin:10px 0 4px" }, "Koliko zida pokriva jedna slika?"), h("div", { class: "bz-vel" }, ...[[100, "50%"], [200, "100%"], [300, "150%"]].map(([cm, vel]) =>
                    h("button", { class: (b.cm || 200) === cm ? "aktivan" : "", onclick: () => upisi({ ...b, cm }) }, h("i", { style: `background:url(${b.slika}) 0 0/${vel} auto` }), `${cm * 10} mm`)))) : null)));
    }
    const l = otvoriList("🎨 Boja zidova", h("div", { class: "bz" }, h("div", { class: "bz-levo" }, slika3d, tlocrt), desno));
    addEventListener("paste", naTastere); l.zatvori = () => { krug++; removeEventListener("paste", naTastere); if (menjano) prikazi(); };
    crtaj(); osvezi3d();
}
const dugmeKupac = f => h("button", { class: "cip cip-kupac", title: "Samo 3D za kupca: dezeni, prostorija, uređaji, otvaranje vrata", onclick: f }, "👤 Za kupca");
// kuhinja i garderober: ceo model projekta u 3D pregledu
async function otvoriElemente3d(p) {
    try { const baza = await dezeni();
        const { modelKuhinje } = await import("./model3d.js");
        const model = p.vrsta === "garderober" ? (await podaciGarderobera(p)).model : primeniKantIzmene(modelKuhinje(planProjekta(p), materijal(p, baza), obracunIzPodesavanja().kant || {}), p.kantIzmene);
        otvori3d(izvor3dModela(model, baza.dezeni), { zaKupca: async () => { if (p.vrsta === "garderober") { const d = await podaciGarderobera(p); kupacModela(d.model, { projekat: p, plan: d.plan, m: d.m, naziv: p.naziv || "Garderober", visina: p.visina }); } else kupacPlana(planProjekta(p), materijal(p, baza), p.naziv, false, p); } });
    } catch (e) { console.error(e); poruka("3D pregled: prvo izaberite raspored i dezene."); }
}
function listaPlocaModela(model, { svi, izmene = {}, izmeni, naSkici = null, kupac = null }) {
    dezeniZaOblacic = svi;
    const ploce = kljuceviPloca(model.elementi).filter(x => !x.d.bezKroja && !/okov|šarka|ručica|nogica|klizač/i.test(x.d.naziv));
    if (!ploce.length) return null;
    const nazivMat = d => { const mt = (model.materijali || {})[d.mat] || {}; return mt.sifra ? `${mt.sifra} - ${mt.naziv || ""}` : d.mat; };
    // trake na izbor: sve trake modela + tri trake svakog dezena u projektu (opis za SketchUp uz svaku)
    const opisi = { ...(model.kantovi || {}) };
    for (const mt of Object.values(model.materijali || {})) { const dz = mt && svi.find(x => x.s === mt.sifra); if (dz) Object.assign(opisi, dezenZaSketchup(dz).kantovi, { ...opisi }); }
    const sveTrake = Object.keys(opisi).sort((a, b) => a.localeCompare(b));
    const IV = ["d1", "d2", "s1", "s2"], deoM = d => { const o = osePloce(d); return { naziv: d.naziv, duzina: o.duzina, sirina: o.sirina, debljina: o.debljina, kant: d.kant || {}, ...(godPoKracoj(d, (model.materijali || {})[d.mat] || {}, o.duz) ? { gx: "s" } : {}) }; };
    const skica = d => skicaPloce(deoM(d), imaPravacD((model.materijali || {})[d.mat]), () => "#e24b4a");
    const red = x => {
        const d = x.d, k = d.kant || {}, izm = !!izmene[x.kljuc], NZ = NAZ_IVICA(deoM(d));
        const omot = h("div", { class: "deo-trake", onmouseenter: () => { if (naSkici) naSkici(x); }, onmouseleave: () => { if (naSkici) naSkici(null); },
            onclick: e => { if (!e.target.closest("button,select") && naSkici) naSkici(x); } });
        const opis = h("div", { class: "deo-trake-tekst" },
            h("div", {}, h("span", {}, `${d.naziv} · ${x.el.naziv}`), h("span", { class: "sitno" }, `  ${mereG(deoM(d))}mm`)),
            h("div", { class: "deo-dezen" }, "🎨 " + nazivMat(d)),
            h("div", { class: "deo-trake-iv" }, ...IV.map(s => h("span", { class: k[s] ? "traka-crvena-l" : "sitno" }, `${NZ[s]}: ${k[s] || "–"}`)), izm ? h("span", { class: "sitno" }, "✎ promenjeno") : null));
        const uredi = h("button", { class: "kroj-dugme", onclick: () => {
            const iv = h("div", { class: "kroj-ivice" }, ...IV.map(s => h("label", { class: "kroj-ivica" }, h("span", { class: "sitno" }, NZ[s] + (NZ[s][0] === "D" ? " (dužina)" : " (širina)")),
                h("select", { onchange: async e => {
                    const nk = { ...(d.kant || {}) }; if (e.target.value) nk[s] = e.target.value; else delete nk[s];
                    const kv = {}; for (const t of Object.values(nk)) if (opisi[t]) kv[t] = opisi[t];
                    d.kant = nk; await izmeni(x.kljuc, { kant: nk, kantovi: kv });
                    poruka(`🎗 ${d.naziv}: ${NZ[s]} ${e.target.value || "bez kanta"}`); omot.replaceWith(red(x)); } },
                    h("option", { value: "" }, "– bez kanta –"), ...sveTrake.map(t => h("option", { value: t, selected: k[s] === t }, t))))),
                izm ? h("button", { class: "kroj-dugme", onclick: async () => { await izmeni(x.kljuc, null); poruka("↺ Kant vraćen kako je u nacrtu – osvežavam…"); } }, "↺ Kao u nacrtu") : null);
            omot.append(iv); uredi.remove(); } }, "✎ Trake");
        omot.append(h("div", { class: "deo-trake-red" }, skica(d), opis, h("div", { class: "deo-dugmad" }, uredi, h("button", { class: "kroj-dugme", title: "Ceo element u 3D, ova ploča istaknuta", onclick: () => otvori3d(izvor3dModela(model, svi), { ploca: q => q.src === d }) }, "🧊 3D"))));
        return omot;
    };
    const grupe = new Map(); for (const x of ploce) { const m = nazivMat(x.d); if (!grupe.has(m)) grupe.set(m, []); grupe.get(m).push(x); }
    return h("section", { class: "karta ploce-modela" },
        h("h2", {}, "📋 Ploče po dezenu i kant"),
        h("button", { class: "dugme-3d", onclick: () => otvori3d(izvor3dModela(model, svi)) }, "🧊 Elementi u 3D – svaki ceo, bez zaklanjanja"),
        kupac ? h("button", { class: "dugme-3d p3-kupac", onclick: kupac }, "👤 Za kupca – samo 3D, kao uživo") : null,
        h("p", { class: "sitno" }, "Prelaz mišem (ili dodir) preko ploče: na crtežu korpus svetlo zeleno, ploča svetlo plavo, kant u dezenu tamno plavo, kant druge boje svetlo crveno (PVC) ili tamno crveno (ABS); prozorčić sa strelicom – iverica i kantovi. „✎ Trake“ menja kant samo te ploče (važi za krojnu listu, ponudu i Uvezi u SketchUp)."),
        ...[...grupe].map(([m, l]) => h("details", { class: "ploce-grupa" }, h("summary", {}, `${m} · ${l.length} ploča`), ...l.map(red))));
}
async function korakDezeni(p) {
    const baza = await dezeni();
    const svi = baza.dezeni;
    p.dezeni = p.dezeni || { tip: "jednobojna" };
    const nadji = s => s && svi.find(d => d.s === s.s && d.m === s.m);
    const sacuvaj = () => projekti.sacuvaj(p).then(() => prikazi());   // izbor dezena: ceo ekran se osveži (3D, delovi po dezenu, dugme „Dalje ›“)
    const imaOblogu = !!(p.mere && p.mere.potvrdjeno && trebaObloga(p.mere));   // bez pločica: obloga zida od iverice
    let polje = null;                                   // liste dezena se prikazuju tek kad se dodirne Frontovi / Radna ploča / Deko obloge
    let filter = "J", trazi = "";
    if (!predloziKes || predloziKes.id !== p.id) predloziKes = { id: p.id, lista: desetPredloga(svi) };

    const izbor = h("div");
    const mreza = h("div", { style: "flex:0 0 auto" });
    const strana = { s: 0 };
    const cipovi = h("div", { class: "cipovi" });
    const pretraga = h("input", { type: "search", placeholder: "Traži šifru ili naziv (npr. K545, hrast, antracit)", oninput: e => { trazi = e.target.value.trim(); crtaj(); } });

    function kartica(d, izabran, oznaka) {
        return h("button", { class: "dezen" + (izabran ? " izabran" : ""), onclick: () => izaberi(d) },
            oznaka ? h("span", { class: "oznaka" }, oznaka) : null,
            h("img", { src: d.img || "ikone/logo.png", alt: d.n, loading: "lazy" }),
            h("div", { class: "tekst" }, h("b", {}, d.s), nazivDezena(d).replace(/^(Univer|Radna ploča|Radna ploca|Compact|MDF|Lakirana iverica( ps)?|Iverica)\s*\d*(,\d)?\s*mm\s*/i, ""), cenaDezena(d)));
    }
    function izaberi(d) {
        document.querySelectorAll(".list").forEach(l => l.remove());
        p.dezeni[polje] = { s: d.s, m: d.m };
        if (polje === "boksDezen") p.dezeni.boksevi = "poseban";   // izabran dezen boksa: boksevi u svom dezenu
        polje = null;                                    // izbor je urađen – lista se sklanja
        sacuvaj(); crtaj();
        poruka("Izabrano: " + d.s);
    }
    function redIzbora(kljuc, naslov) {
        const d = nadji(p.dezeni[kljuc]) || (kljuc === "korpus" ? svi.find(x => x.s === "W908 SM" && x.m === "F") : kljuc === "obloga" ? materijal(p, baza).obloga : kljuc === "lajsna" ? nadji(p.dezeni.front) : null);
        return h("div", { class: "izbor-rez", style: polje === kljuc ? "outline:2px solid var(--hrast)" : "", onclick: () => { polje = polje === kljuc ? null : kljuc; filter = kljuc === "radna" ? "radna" : "J"; strana.s = 0; crtaj(); } },
            d ? h("img", { src: d.img || "ikone/logo.png", alt: "" }) : h("div", { class: "bez-slike" }),
            h("div", { style: "min-width:0" }, h("b", { style: "font-size:.85rem" }, naslov), h("span", { class: "sitno", style: "white-space:nowrap;overflow:hidden;text-overflow:ellipsis" }, d ? `${d.s} – ${nazivDezena(d)}${d.c ? " · " + cenaDezenaTekst(d) : ""}` : "nije izabrano")),
            h("span", { class: "sitno" }, polje === kljuc ? "◀ biram" : "›"));
    }
    // Frontovi – boks: red kao ostali frontovi; dok nije izabran poseban dezen, prikazuje dezen koji boksevi prate (viseći ili donji)
    function redBoks() {
        const dz = p.dezeni, poseban = dz.boksevi === "poseban" && dz.boksDezen, d = nadji(poseban ? dz.boksDezen : dz.boksevi === "donji" ? dz.front : (dz.tip === "dvobojna" && dz.gornji) || dz.front);
        const kao = poseban ? "" : dz.boksevi === "donji" ? " (kao donji)" : dz.tip === "dvobojna" ? " (kao viseći)" : " (kao frontovi)";
        return h("div", { class: "izbor-rez", style: polje === "boksDezen" ? "outline:2px solid var(--hrast)" : "", onclick: () => { polje = polje === "boksDezen" ? null : "boksDezen"; filter = "J"; strana.s = 0; crtaj(); } },
            d ? h("img", { src: d.img || "ikone/logo.png", alt: "" }) : h("div", { class: "bez-slike" }),
            h("div", { style: "min-width:0" }, h("b", { style: "font-size:.85rem" }, "Frontovi – boks"), h("span", { class: "sitno", style: "white-space:nowrap;overflow:hidden;text-overflow:ellipsis" }, d ? `${d.s} – ${nazivDezena(d)}${kao}${d.c ? " · " + cenaDezenaTekst(d) : ""}` : "nije izabrano")),
            h("span", { class: "sitno" }, polje === "boksDezen" ? "◀ biram" : "›"));
    }
    // deko donji / gornji: bira se jedan od izabranih dezena frontova (kod jednobojne – isti kao frontovi)
    function redDeko() {
        if (p.dezeni.tip !== "dvobojna") return h("p", { class: "sitno", style: "margin:4px 2px" }, "Deko maske i lajsne: u dezenu frontova");
        const izb = (kljuc, naslov, pod) => h("div", { class: "deko-red" }, h("span", { class: "sitno" }, naslov),
            ...[["front", "kao donji front"], ["gornji", "kao gornji front"]].map(([v, t]) => h("button", { class: "cip" + ((p.dezeni[kljuc] || pod) === v ? " aktivan" : ""), onclick: () => { p.dezeni[kljuc] = v; sacuvaj(); crtaj(); } }, t)));
        return h("div", {}, izb("dekoDonji", "Deko donji", "front"), izb("dekoGornji", "Deko gornji", "gornji"));
    }
    function crtaj() {
        const tip = p.dezeni.tip;
        if (polje && !SIROKO.matches) pregled.replaceChildren();   // levo su ploče u 3D (kao SketchUp projekat)
        izbor.replaceChildren(...bez(
            h("div", { class: "cipovi" },
                h("button", { class: "cip" + (tip === "jednobojna" ? " aktivan" : ""), onclick: () => { p.dezeni.tip = "jednobojna"; p.dezeni.gornji = null; sacuvaj(); crtaj(); } }, "Jednobojna"),
                h("button", { class: "cip" + (tip === "dvobojna" ? " aktivan" : ""), onclick: () => { p.dezeni.tip = "dvobojna"; polje = p.dezeni.gornji ? polje : "gornji"; sacuvaj(); crtaj(); } }, "Dvobojna"),
                h("button", { class: "cip", onclick: () => otvoriList("ℹ Dezeni", h("p", { class: "opis" }, "Korpus je uvek W908 bela osnovna (18 mm); kant korpusa je PVC 0,5 mm – W908 ili u dezenu fronta (bira se ispod). Frontovi dobijaju ABS 2 mm kant u svom dezenu, deko maske, lajsne i cokla PVC 0,5 mm u svom dezenu. Deko maske i lajsne su u dezenu frontova: donje (bočne maske, maske frižidera) i gornje (maske, lajsna) posebno – kod dvobojne kuhinje birate koji front. Dodirnite red pa izaberite dezen.")) }, "ℹ")),
            redIzbora("front", tip === "dvobojna" ? "Frontovi – donji" : "Frontovi"),
            tip === "dvobojna" ? redIzbora("gornji", "Frontovi – viseći") : null,
            (p.planOpcije || {}).boksevi ? redBoks() : null,   // boksevi: isti izbor dezena kao ostali frontovi (21.12.), dok nije izabran – kao viseći
            (p.planOpcije || {}).boksevi && p.dezeni.boksevi && p.dezeni.boksevi !== "gornji" && !(polje && !SIROKO.matches) ? h("div", { class: "deko-red" }, h("span", { class: "sitno" }, "Boksevi"),
                ...[["gornji", tip === "dvobojna" ? "↺ kao viseći" : "↺ kao frontovi"], ...(tip === "dvobojna" && p.dezeni.boksevi !== "donji" ? [["donji", "kao donji"]] : [])].map(([v, t]) => h("button", { class: "cip", onclick: () => { p.dezeni.boksevi = v; sacuvaj(); } }, ilu("boksBoja", v), t))) : null,
            redIzbora("radna", "Radna ploča"),
            polje && !SIROKO.matches ? null : redDeko(),                       // dok se bira dezen na uskom ekranu: mesto za listu
            imaOblogu ? redIzbora("obloga", "Obloga zida (nema pločica)") : null,
            imaOblogu && p.dezeni.obloga ? h("div", { class: "deko-red" }, h("span", { class: "sitno" }, "Obloga zida"),
                h("button", { class: "cip", onclick: () => { p.dezeni.obloga = null; if (polje === "obloga") polje = null; sacuvaj(); crtaj(); } }, "↺ kao radna ploča")) : null,
            polje && !SIROKO.matches ? null : h("div", { class: "deko-red" }, h("span", { class: "sitno" }, "Kant korpusa (PVC 0,5)"),
                ...[["w908", "W908 (boja korpusa)"], ["front", "u dezenu fronta tog korpusa"]].map(([v, t]) => h("button", { class: "cip" + ((p.dezeni.kantKorpusa || "w908") === v ? " aktivan" : ""), onclick: () => { p.dezeni.kantKorpusa = v; sacuvaj(); crtaj(); } }, ilu("kantKorpusa", v), t))),
            jeGola(p.planOpcije) && !(polje && !SIROKO.matches) ? h("div", { class: "deko-red" }, h("span", { class: "sitno" }, "Kant donjih korpusa (gola)"),
                ...[["front", "u dezenu fronta"], ["korpus", "kao ostali korpusi"]].map(([v, t]) => h("button", { class: "cip" + ((p.dezeni.kantDonjih || "front") === v ? " aktivan" : ""), onclick: () => { p.dezeni.kantDonjih = v; sacuvaj(); crtaj(); } }, ilu("kantKorpusa", v === "front" ? "front" : "w908"), t))) : null,
            otvaranje(p.planOpcije) === "golaDeko" ? redIzbora("lajsna", p.dezeni.lajsna ? "Gola lajsna" : "Gola lajsna (kao front)") : null,
            otvaranje(p.planOpcije) === "golaDeko" && p.dezeni.lajsna ? h("div", { class: "deko-red" }, h("span", { class: "sitno" }, "Gola lajsna"), h("button", { class: "cip", onclick: () => { p.dezeni.lajsna = null; if (polje === "lajsna") polje = null; sacuvaj(); crtaj(); } }, "↺ kao front")) : null));
        pregled.style.display = polje && !SIROKO.matches ? "none" : "";          // dok se bira dezen: mesto za listu (na širokom ekranu nacrt ostaje levo)
        mreza.style.cssText = polje ? "flex:1 1 auto;min-height:0;display:flex;flex-direction:column" : "flex:0 0 auto";
        if (listaPloca) listaPloca.style.display = polje ? "none" : "";
        if (!polje) { cipovi.replaceChildren(); mreza.replaceChildren(h("p", { class: "opis" }, "👆 Dodirnite Frontovi ili Radna ploča da vidite dezene.")); crtajPloce(); return; }
        const radna = polje === "radna";
        const izabran = nadji(p.dezeni[polje]);
        // radna ploča: posebna lista (radne ploče, kompakt); prvo one u istom dezenu kao front
        const front = nadji(p.dezeni.front), osnova = s => String(s || "").split(" ")[0].toUpperCase();
        const uzFront = radna && front ? svi.filter(d => zaRadnu(d) && (d.s === front.s || osnova(d.s) === osnova(front.s))) : [];
        const predlogFronta = !radna && predloziKes && predloziKes.lista ? predloziKes.lista : [];
        cipovi.replaceChildren(...bez(!radna && p.ai && p.ai.analiza ? h("button", { class: "cip", onclick: async e => { e.target.disabled = true; e.target.textContent = "🤖 biram…"; try { const r = await ai.dezeni(p, await slike.zaProjekat(p.id)); const l = r.dezeni.map(s => svi.find(d => d.s === s && d.m === "F")).filter(Boolean); if (l.length) { predloziKes.lista = l; poruka("🤖 " + (r.zasto || "AI je izabrao dezene po vašem prostoru.")); } } catch (er) { poruka("AI nije uspeo: " + er.message); } crtaj(); } }, "🤖 AI izbor po prostoru") : null));
        mreza.replaceChildren(biracDezena({ svi, tipovi: radna ? ["R", "C"] : ["U", "M"], izabran, naIzbor: izaberi, uProjektu: dezeniProjekta(p, svi),
            predlog: radna ? uzFront : predlogFronta, naslovPredloga: radna ? `U dezenu fronta ${front ? front.s : ""}` : "Predlog" }));
        naslovMreze.textContent = radna ? "Izaberite radnu ploču" : polje === "gornji" ? "Izaberite dezen za gornje elemente" : polje === "boksDezen" ? "Izaberite dezen frontova bokseva" : polje === "korpus" ? "Izaberite dezen korpusa" : polje === "obloga" ? "Izaberite dezen obloge zida" : "Izaberite dezen frontova";
    }
    // traženje po šifri ili nazivu u listu preko ekrana
    function otvoriTrazenje() {
        const rez = h("div");
        const ulaz = h("input", { type: "search", placeholder: "šifra ili naziv (npr. K545, hrast, antracit)", oninput: e => {
            const q = e.target.value.trim().toLowerCase(), radna = polje === "radna";
            const l = q ? svi.filter(d => (radna ? zaRadnu(d) : zaFront(d)) && (d.s.toLowerCase().includes(q) || d.n.toLowerCase().includes(q))).slice(0, 60) : [];
            rez.replaceChildren(l.length ? h("div", { class: "dezeni-skrol" }, ...l.map(d => kartica(d, false, null))) : h("p", { class: "opis" }, q ? "Nema dezena za ovu pretragu." : ""));
        } });
        otvoriList("🔍 Traži dezen – " + (polje === "radna" ? "radna ploča" : polje === "gornji" ? "gornji frontovi" : polje === "deko" ? "deko obloge" : polje === "obloga" ? "obloga zida" : "frontovi"), h("label", { class: "polje" }, ulaz), rez);
        setTimeout(() => ulaz.focus(), 50);
    }
    const naslovMreze = h("h2", { style: "display:none" });
    const pregled = h("div", { class: "crtez rasiri" });
    const listaPloca = h("div");
    // kao kod projekta iz SketchUp-a (traženo 21.12.): paleta dezena i traka projekta (＋ Dodaj) i promena dezena / traka po grupi – nudi se samo iz palete
    function paletaIGrupe(model) {
        const dz = p.dezeni; dz.paleta = dz.paleta || []; dz.paletaTrake = dz.paletaTrake || [];
        const ploce = kljuceviPloca(model.elementi).filter(x => !x.d.bezKroja && !/okov|šarka|ručica|nogica|klizač/i.test(x.d.naziv));
        const mm = materijal(p, baza), vid = new Set(), paletaD = [];
        for (const d of [mm.front, mm.gornji, mm.korpus, mm.deko, mm.dekoGornji, mm.radna, mm.obloga, ...dz.paleta]) if (d && d.s && !vid.has(d.s + d.m)) { vid.add(d.s + d.m); paletaD.push(nadji(d) || d); }
        const trU = new Set(); for (const x of ploce) for (const k of Object.values(x.d.kant || {})) if (k) trU.add(k); for (const k of dz.paletaTrake) trU.add(k);
        const paletaT = [...trU].sort();
        const GR = [["front", "Frontovi donji", "front"], ["frontGornji", "Frontovi gornji", "gornji"], ["korpus", "Korpus", "korpus"], ["deko", "Deko donji (maske, lajsne, cokla)", null], ["dekoGornji", "Deko gornji", null], ["radna", "Radna ploča", "radna"], ["obloga", "Obloga zida", "obloga"], ["hdf", "Leđa (HDF)", null]];
        const jeBoks = x => /boks/i.test(x.el.naziv || "");
        const grupe = [...GR.map(([mat, naslov, kljuc]) => [naslov, kljuc, ploce.filter(x => x.d.mat === mat && !jeBoks(x))]),
            ["Boksevi – frontovi", "boksevi", ploce.filter(x => jeBoks(x) && /front|klapn/i.test(x.d.mat + " " + x.d.naziv))], ["Boksevi – korpus", null, ploce.filter(x => jeBoks(x) && !/front|klapn/i.test(x.d.mat + " " + x.d.naziv))]].filter(([, , l]) => l.length);
        const promeni = (naslov, kljuc, l) => {
            const tr = new Map(); for (const x of l) for (const k of Object.values(x.d.kant || {})) if (k) tr.set(k, (tr.get(k) || 0) + 1);
            const lista = otvoriList("🎨 " + naslov,
                h("p", { class: "opis" }, `Menja se samo ova grupa (${l.length} ploča). Nude se dezeni i trake iz projekta (iznad „＋ Dodaj dezen / traku“ dodaje nove).`),
                h("h3", { class: "pitanje-naslov" }, "Dezen"),
                kljuc === "boksevi" ? h("div", { class: "cipovi" }, ...[["gornji", "kao gornji frontovi"], ["donji", "kao donji frontovi"]].map(([v, t]) => h("button", { class: "cip" + ((dz.boksevi || "gornji") === v ? " aktivan" : ""), onclick: () => { dz.boksevi = v; if (dz.tip !== "dvobojna") dz.tip = "dvobojna"; lista.remove(); sacuvaj(); crtaj(); } }, t)))
                : !kljuc ? h("p", { class: "sitno" }, "Dezen ove grupe prati frontove (izbor iznad: Jednobojna / Dvobojna, Deko donji / gornji).")
                : h("div", {}, ...paletaD.filter(d => (kljuc === "radna") === ["R", "C"].includes(d.m)).map(d => h("div", { class: "izbor-rez", onclick: () => { dz[kljuc] = { s: d.s, m: d.m }; if (kljuc === "gornji") dz.tip = "dvobojna"; lista.remove(); sacuvaj(); crtaj(); poruka(`🎨 ${naslov}: ${d.s}`); } },
                    h("img", { src: d.img || "ikone/logo.png", alt: "" }), h("div", { style: "min-width:0" }, h("b", { style: "font-size:.85rem" }, `${d.s} - ${nazivDezena(d)}`)), h("span", { class: "sitno" }, "Izaberi ›")))),
                h("h3", { class: "pitanje-naslov" }, "Trake ove grupe"),
                ...(tr.size ? [...tr].map(([stara, n]) => h("div", { class: "deko-red" }, h("span", { class: "sitno" }, `${stara} · ${n} ivica →`),
                    ...paletaT.filter(k => k !== stara).map(k => h("button", { class: "cip", onclick: async () => {
                        p.kantIzmene = p.kantIzmene || {}; let n2 = 0;
                        for (const x of l) { const nk = { ...(x.d.kant || {}) }; let ima = false; for (const s of Object.keys(nk)) if (nk[s] === stara) { nk[s] = k; ima = true; } if (ima) { p.kantIzmene[x.kljuc] = { kant: nk, kantovi: {} }; n2++; } }
                        await projekti.sacuvaj(p); lista.remove(); poruka(`🎗 ${naslov}: ${stara} → ${k} (${n2} ploča)`); crtajPloce(); } }, k))))
                    : [h("p", { class: "sitno" }, "Ova grupa nema traka.")]));
        };
        return [h("section", { class: "karta" }, h("h2", {}, "🎨 Dezeni i trake u projektu"),
                ...paletaD.map(d => h("div", { class: "el-red" }, h("img", { src: d.img || "ikone/logo.png", alt: "", style: "width:28px;height:28px;border-radius:4px;object-fit:cover" }), h("span", { style: "flex:1" }, `${d.s} - ${nazivDezena(d)}` + (dz.paleta.some(x => x.s === d.s && x.m === d.m) ? " (dodato)" : "")),
                    dz.paleta.some(x => x.s === d.s && x.m === d.m) ? h("button", { class: "kroj-dugme", onclick: () => { dz.paleta = dz.paleta.filter(x => !(x.s === d.s && x.m === d.m)); sacuvaj(); crtaj(); } }, "🗑") : null)),
                h("p", { class: "sitno" }, "Trake: " + (paletaT.join(" · ") || "–")),
                h("div", { class: "red" },
                    h("button", { onclick: () => { const l2 = otvoriList("＋ Dodaj dezen u projekat", biracDezena({ svi, naIzbor: d => { if (!dz.paleta.some(x => x.s === d.s && x.m === d.m)) dz.paleta.push({ s: d.s, m: d.m }); l2.remove(); sacuvaj(); crtaj(); poruka(`＋ ${d.s} je u paleti – izaberi ga u „Promeni ›“ grupe.`); } })); } }, "＋ Dodaj dezen"),
                    h("button", { onclick: () => { const st = { vrsta: "ABS 2/22" }, vr = h("div", { class: "cipovi" }), crtajV = () => vr.replaceChildren(...["PVC 0.5/22", "ABS 1/22", "ABS 2/22", "ABS 2/42"].map(t => h("button", { class: "cip" + (st.vrsta === t ? " aktivan" : ""), onclick: () => { st.vrsta = t; crtajV(); } }, t))); crtajV();
                        const l2 = otvoriList("＋ Dodaj traku u projekat", h("p", { class: "opis" }, "Izaberi vrstu trake, pa dezen trake."), vr, biracDezena({ svi, naIzbor: d => { const ime = novaTrakaZa(st.vrsta, d); if (!dz.paletaTrake.includes(ime)) dz.paletaTrake.push(ime); l2.remove(); sacuvaj(); crtaj(); poruka(`＋ ${ime} je u paleti.`); } })); } }, "＋ Dodaj traku"))),
            h("section", { class: "karta" }, h("h2", {}, "🎨 Dezeni i pregled – po grupi"),
                ...grupe.map(([naslov, kljuc, l]) => { const mt = (model.materijali || {})[l[0].d.mat] || {};
                    return h("div", { class: "izbor-rez", onclick: () => promeni(naslov, kljuc, l) }, h("div", { style: "min-width:0" }, h("b", { style: "font-size:.85rem" }, naslov), h("span", { class: "sitno", style: "display:block" }, `${mt.sifra ? mt.sifra + " - " + (mt.naziv || "") : ""} · ${l.length} ploča`)), h("span", { class: "sitno" }, "Promeni ›")); }))];
    }
    // ploče po dezenu i kant (iz modela kuhinje): oblačić sa korpusom, korpus se obeleži na nacrtu, ✎ Trake menja kant te ploče
    async function crtajPloce() { return;   // zamenjeno delovima kao kod SketchUp projekta (21.12.)
        try { const { modelKuhinje } = await import("./model3d.js");
            const model = primeniKantIzmene(modelKuhinje(planProjekta(p), materijal(p, baza), obracunIzPodesavanja().kant || {}), p.kantIzmene);
            const sek = listaPlocaModela(model, { svi, kupac: () => kupacPlana(planProjekta(p), materijal(p, baza), p.naziv, false, p), izmene: p.kantIzmene || {},
                izmeni: async (kl, v) => { p.kantIzmene = p.kantIzmene || {}; if (v) p.kantIzmene[kl] = v; else delete p.kantIzmene[kl]; await projekti.sacuvaj(p); if (!v) crtajPloce(); },
                naSkici: x => plocaModelaNaCrtezu(pregled, x, model, { projZa: projNacrta }) });
            listaPloca.replaceChildren(...paletaIGrupe(model), ...[sek].filter(Boolean));   // paleta i grupe kao kod SketchUp projekta (21.12.)
        } catch (e) { listaPloca.replaceChildren(); }
    }
    crtaj();
    const v = await kuhinjaKaoSpoljni(p), desno = await korakDezeniSpoljni(v, "dezeni");   // kao projekat iz SketchUp-a (21.12.): levo ploče u 3D, desno izbor dezena kuhinje pa dezeni i trake projekta
    const el = h("div", {}, levoKuhinjeKarta(v, null), izbor, cipovi, mreza, ...desno.children);
    el.kaoSpoljni = true; return el;
}

async function ceneOkova() { return ceneArtikala(); }                  // 💲 cenovnik: podrazumevani + izmene (uređaj / GitHub)
const OPCIJE_PLANA = { aspirator: true, boksPodela: "jednako", zavrsnaMaska: "obe", policeGornji: "auto", radnaVisina: 85, razmak: 60, gornjiVisina: "plafon", gornjiDubina: 30, oblik: "ravna", duzina: 300, duzina2: 240, duzina3: 240, sudoperaZid: "A", sudopera: "levo", masina: 60, rerna: "donji", frizider: "samostojeci", visokar: false, led: true, gornji: true, ploca: "velika", plocaTip: "indukciona", frizVrata: 2, rucice: true, mikrotalasna: "ne", popupSuko: false, kanta: true, boksevi: false, boksDubina: 45 };
// 🗑 kanta je standard u elementu sudopere (izbor korisnika 24.12.); projekti napravljeni pre toga zadržavaju svoj izbor, da se data cena ne promeni
const stdKanta = p => !p.napravljen || p.napravljen >= "2026-12-24T08:41", opcijePlana = p => ({ ...OPCIJE_PLANA, kanta: stdKanta(p), ...(p.planOpcije || {}) });
// Napomena uz svaku ponudu (tekst korisnika)
const NAPOMENA_PONUDE = "Ovo je samo predlog i približna ponuda. Stvarna ponuda se radi nakon uzimanja mera na licu mesta i razrade nacrta od strane inženjera – tek tada se dobija stvarna ponuda.";
const napomenaPonude = () => h("div", { class: "napomena-ponude" }, "ℹ️ " + NAPOMENA_PONUDE);
const OPCIJE_CENE = { procenat: 30, km: null, sprat: 0, spratCena: 0, dodatno: 0, ledDaljinski: false };
// Opcije cene projekta: procenat za izradu i montažu prati ⚙ Podešavanja, osim ako je u projektu ručno promenjen (🧮 Obračun → Zarada)
function opcijeCene(p) {
    const co = { ...OPCIJE_CENE, ...(p.ceneOpcije || {}) };
    if (!co.procenatRucno) co.procenat = podesavanja().procenat;
    if ((co.dodatePloce || []).length && DEZENI) co.dodatePloce = co.dodatePloce.map(x => { const d = DEZENI.dezeni.find(q => q.s === x.dz.s && q.n === x.dz.n); return d ? { ...x, dz: d } : x; });   // ručno dodate ploče: današnja cena dezena
    if (p.kupacId && !p.nosiPrevoz) { co.km = 0; co.sprat = 0; co.rucnoPrevoz = null; co.kmRucno = true; }   // stavka kupca: prevoz je samo u prvom projektu kupca (izbor A, 21.12.)
    else if (p.kupacId) co.kmRucno = true;   // prvi projekat kupca: km kupca (ne računa se put iz lokacije projekta)
    return co;
}
const kljucLokacije = l => l ? `${l.lat.toFixed(4)},${l.lon.toFixed(4)}` : "";
// Prevoz: put Kragujevac → lokacija projekta se računa sam čim postoji lokacija (osim ako su km upisani ručno)
async function izracunajPut(p) {
    const co = p.ceneOpcije || (p.ceneOpcije = { ...OPCIJE_CENE });      // isti objekat koji koristi ekran ponude
    if (p.kupacId) return false;                                         // prevoz je kod kupca
    if (!p.lokacija || co.kmRucno || (co.km != null && co.kmLok === kljucLokacije(p.lokacija))) return false;
    co.km = await kmPutem(KRAGUJEVAC, p.lokacija); co.kmLok = kljucLokacije(p.lokacija);
    await projekti.sacuvaj(p);
    return true;
}
// Opcije koje menjaju raspored elemenata: posle njih ručne širine se poništavaju
const nazivZida = (po, i) => ((po.naziviZidova || [])[i] || ["Levi zid", "Čeoni zid", "Desni zid"][i]).toLowerCase();
const STRUKTURNE = ["zica", "zicaSirina", "zicaStrana", "masinaStrana", "mikrotalasna", "masinaTip", "vf", "vfUz", "vfStrana", "vfVar", "vfZid", "vfKraj", "vfMaske", "vfSirina", "vfPod", "vfVisina", "vfDubina", "frizSirina", "frizVisina", "frizDubina", "frizVrata", "oblik", "duzina", "duzina2", "duzina3", "sudoperaZid", "sudopera", "masina", "rerna", "frizider", "visokar"];
const SIRINE_IZBOR = [15, 20, 30, 40, 45, 50, 60, 70, 80, 90, 100, 110, 120];
// Standardne širine korpusa za izvlačnu žičanu korpu (cm); najmanja 15 cm
const ZICA_SIRINE = [15, 20, 25, 30, 35, 40, 45];

// Materijal za obračun: izabrani dezeni; ako nisu izabrani – privremeno bela W908 i najpovoljnija radna 38 mm (označeno)
function materijal(p, baza) {
    const nadji = s => s && baza.dezeni.find(d => d.s === s.s && d.m === s.m);
    const w908 = baza.dezeni.find(d => d.s === "W908 SM" && d.m === "F");
    const korpus = w908;                                                     // korpus je uvek W908
    const hdf = baza.dezeni.find(d => d.m === "H" && d.s === "101");
    let front = nadji(p.dezeni && p.dezeni.front), radna = nadji(p.dezeni && p.dezeni.radna);
    const gornji = p.dezeni && p.dezeni.tip === "dvobojna" ? nadji(p.dezeni.gornji) : null;
    // deko maske i lajsne: u dezenu frontova – donje i gornje posebno, biraju se od izabranih dezena frontova
    const odFronta = k => k === "gornji" && gornji ? gornji : front;
    const privremeno = !front || !radna;
    if (!front) front = { ...w908, privremen: true };                      // privremen: na nacrtu je ploča plava dok se dezen ne izabere
    if (!radna) radna = { ...baza.dezeni.filter(d => d.m === "R" && d.d === 38).sort((a, b) => a.c - b.c)[0], privremen: true };
    const dz = p.dezeni || {};
    // kant korpusa (PVC 0,5): W908 ili u dezenu fronta
    const kantKorpusa = dz.kantKorpusa === "front" ? front : w908;
    const obloga = p.mere && p.mere.potvrdjeno && trebaObloga(p.mere) ? oblogaDezen(p, baza, radna, front) : null;   // samo kad nema pločica
    return { korpus, hdf, front, gornji, radna, deko: odFronta(dz.dekoDonji || "front"), dekoGornji: odFronta(dz.dekoGornji || (gornji ? "gornji" : "front")), kantKorpusa, kantPoFrontu: dz.kantKorpusa === "front", kantDonjihKorpus: dz.kantDonjih === "korpus", lajsna: nadji(dz.lajsna) || null, obloga, privremeno, ...oblogaMat(p, baza, front) };   // kant u dezenu fronta: svaki korpus po svom frontu
}
// Obloga zida (kad nema pločica): izabrani dezen; inače univer 18 mm u dezenu radne ploče (ista šifra), a ako ga nema – dezen frontova
const trebaObloga = m => { const q = Mer.zaRaspored(m, 0); return q.plociceZidovi ? q.obloga : !m.plocice; };   // iz merenja: po zidu
function oblogaDezen(p, baza, radna, front) {
    const s = p.dezeni && p.dezeni.obloga;
    const izabran = s && baza.dezeni.find(d => d.s === s.s && d.m === s.m);
    if (izabran) return izabran;
    return (radna && baza.dezeni.find(d => d.m === "F" && d.s === radna.s)) || front;
}
function planProjekta(p, o = p.planOpcije) {
    const m = p.mere || {};
    // priključci iz mera (voda, struja) → korpusi iza kojih su nemaju lesonit (automatski)
    const instalacije = [["voda", "vodaZid"], ["struja", "strujaZid"]].filter(([k]) => m[k] != null).map(([k, z]) => ({ zid: m[z] || "A", x: m[k] }));
    // stubovi iz mera: korpusi ih zaobilaze, radna ploča se useca
    const stubovi = ["stub", "stub2"].filter(q => m[q + "Sirina"] > 0).map(q => ({ zid: m[q + "Zid"] || "A", x: m[q + "Od"] || 0, sirina: m[q + "Sirina"], dubina: m[q + "Dubina"] || 20 }));
    for (const [lista, vrsta] of [[m.vrata, "vrata"], [m.radijatori, "radijator"]]) for (const v of lista || []) if (v && v.sirina > 0) stubovi.push({ zid: v.zid || "A", x: v.od || 0, sirina: v.sirina, dubina: 0, vrsta, visina: v.visina, odPoda: v.odPoda });   // Prostor: vrata i radijatori – raspored ih zaobilazi
    const prozori = ["", "2", "3"].filter(sf => m["prozor" + sf + "Sirina"] > 0 && (sf === "" || (Number(m.prozora) || 1) >= Number(sf))).map(sf => ({ zid: m["prozor" + sf + "Zid"] || "A", x: m["prozor" + sf + "Od"] || 0, sirina: m["prozor" + sf + "Sirina"], parapet: m["prozor" + sf + "Parapet"] ?? 90, visina: m["prozor" + sf + "Visina"] || 140 }));   // do 3 prozora
    // pločice iz mera (tačno u mm, bez zaokruživanja): radna ploča do donje ivice, gornji počinju na gornjoj ivici pločica – osim ako je korisnik ručno podesio
    const izMera = m.potvrdjeno ? { ...(o.radnaVisinaRucno ? {} : { radnaVisina: radnaIzMera(m) }), ...(o.razmakRucno ? {} : { razmak: razmakIzMera(m) }) } : {};
    const izPlocica = m.potvrdjeno && m.plocice ? { ...izMera, plociceDebljina: m.plociceDebljina ?? 1, plociceOdPoda: m.plociceOdPoda === "da" } : m.potvrdjeno ? { ...izMera, obloga: true, plociceDebljina: 0 } : {};
    const dno = (izPlocica.radnaVisina ?? o.radnaVisina ?? 85) + (izPlocica.razmak ?? o.razmak ?? 60), izMer = m.potvrdjeno ? Mer.zaRaspored(m, dno) : {};   // merenje: tačne dužine, bočne pločice, mesto odvoda i priključka
    const opc = { ...OPCIJE_PLANA, kanta: stdKanta(p), ...o, ...izPlocica, ...izMer, instalacije, stubovi, prozori, visinaProstora: p.visina, strujaFaza: m.strujaFaza || null, ledDovod: m.led || null };
    return primeniIzgled(p.rucniRaspored ? planIzRasporeda(p.rucniRaspored, opc) : napraviPlan(opc), p, o);
}
// Dezen i pravac dezena izabrani klikom na element u nacrtu spreda (planOpcije.izgled: { "A:d:1234": { dezen: {s, m}, pravacLica, pravacKorpusa } })
// dezen elementa sme biti samo jedan od dezena izabranih za tu kuhinju (frontovi, gornji frontovi, obloga)
const imaPravacD = d => !!d && ["D", "K", "T"].includes(d.v);
const kljucIzgleda = (zid, red, e) => `${zid}:${red}:${Math.round((e.x0 ?? e.x ?? 0) * 10)}`;
const dezeniKuhinje = p => { const dz = p.dezeni || {}; return [dz.front, dz.tip === "dvobojna" ? dz.gornji : null, dz.obloga, dz.boksevi === "poseban" ? dz.boksDezen : null].filter(Boolean); };
function primeniIzgled(plan, p, o = {}) {
    const dz0 = p.dezeni || {};                                         // dvobojna: boksevi u dezenu donjih (izbor u dezenima)
    if (plan && plan.zidovi && dz0.tip === "dvobojna" && dz0.boksevi === "donji") { plan.boksDonji = true; for (const z of plan.zidovi) for (const e of z.gornjiRed || []) if (e.boks) e.boksDonji = true; }
    if (plan && plan.zidovi && dz0.boksevi === "poseban" && dz0.boksDezen) {   // boksevi u posebnom dezenu frontova (21.12.): kao dezen izabran za element
        const d = DEZENI && DEZENI.dezeni.find(x => x.s === dz0.boksDezen.s && x.m === dz0.boksDezen.m);
        if (d) for (const z of plan.zidovi) for (const e of z.gornjiRed || []) if (e.boks) e.dezenLica = d; }
    const iz = o.izgled; if (!iz || !plan || !plan.zidovi) return plan;
    const dozv = dezeniKuhinje(p);
    for (const z of plan.zidovi) for (const [red, niz] of [["d", z.donjiRed || []], ["g", z.gornjiRed || []]]) for (const e of niz) {
        const v = iz[kljucIzgleda(z.kljuc, red, e)]; if (!v) continue;
        if (v.dezen && dozv.some(x => x.s === v.dezen.s && x.m === v.dezen.m)) { const d = DEZENI && DEZENI.dezeni.find(x => x.s === v.dezen.s && x.m === v.dezen.m); if (d) e.dezenLica = d; }
        if (v.pravacLica) e.pravacLica = v.pravacLica;
        if (v.pravacKorpusa) e.pravacKorpusa = v.pravacKorpusa;
    }
    return plan;
}

// Tri prikaza crteža: spreda, bočno, perspektiva
// Legenda dezena: gde ide koji dezen (slika, šifra, naziv)
function legendaDezena(m) {
    const red = (gde, d) => d ? h("div", { class: "leg-red" }, h("img", { src: d.img || "ikone/logo.png", alt: "" }),
        h("div", {}, h("b", {}, gde), h("span", { class: "sitno" }, `${d.s} – ${nazivDezena(d).replace(/^(Univer|Radna ploča|Radna ploca|Compact|MDF|Lakirana iverica( ps)?|Iverica)\s*\d*(,\d)?\s*mm\s*/i, "")}`))) : null;
    return h("div", { class: "legenda" }, ...bez(
        red(m.gornji ? "Frontovi – donji elementi" : "Frontovi", m.front),
        m.gornji ? red("Frontovi – gornji elementi", m.gornji) : null,
        red("Radna ploča", m.radna),
        red("Deko maske i lajsne – donje", m.deko),
        m.dekoGornji !== m.deko ? red("Deko maske i lajsne – gornje", m.dekoGornji) : null,
        m.obloga ? red("Obloga zida (od radne do gornjih)", m.obloga) : null,
        red("Korpus (iznutra i bočne strane)", m.korpus)));
}
// Traka dezena ispod nacrta: uvek vidljiva, ne smeta crtežu (sličica + šifra za frontove, gornje i radnu ploču)
function trakaDezena(m) {
    const st = (gde, d) => d ? h("span", { class: "td" }, h("img", { src: d.img || "ikone/logo.png", alt: "" }), h("span", {}, h("small", {}, gde), h("b", {}, d.s))) : null;
    return h("div", { class: "traka-dezena", onclick: () => otvoriList("Dezeni", legendaDezena(m)) }, ...bez(
        st(m.gornji ? "Donji" : "Frontovi", m.front), m.gornji ? st("Gornji", m.gornji) : null, st("Radna", m.radna)));
}
// Pregledi nacrta. izmena: { izabran: "A:2", naKlik(zid, i), editor: () => element } – izbor korpusa klikom u pregledu spreda.
// Crtež popunjava slobodan prostor ekrana (bez skrolovanja).
// pregled bez frontova (za mušteriju: vidi se raspored unutra) – važi za sve crteže dok se ne vrati
const PREGLED = { bezVrata: false };
const dugmeVrata = posle => h("button", { class: "cip" + (PREGLED.bezVrata ? " aktivan" : ""), onclick: () => { PREGLED.bezVrata = !PREGLED.bezVrata; posle(); } }, PREGLED.bezVrata ? "🚪 Vrati frontove" : "🚪 Bez frontova");

function upozorenjeProzora(plan) {
    const l = preklapanjaProzora(plan); if (!l.length) return null;
    const po = new Map(); l.forEach(q => { const k = `${q.sta}${plan.zidovi.length > 1 ? ` (${q.naziv.toLowerCase()})` : ""}`; po.set(k, Math.max(po.get(k) || 0, q.mm)); });
    return h("p", { class: "opis upozorenje", style: "margin:4px 0" }, "⚠ U zoni prozora (crveno na crtežu): " + [...po].map(([k, v]) => `${k} ${v}mm`).join(", ") + ". Dozvoljeno je – proverite da li tako želite.");
}
function crteziPanel(plan, m, pocetni = "spreda", naPromenu, izmena) {
    let pogled = pocetni;
    const mesto = h("div", { class: "crtez rasiri" });
    const dugmad = h("div", { class: "cipovi pogledi" });
    const ispod = h("div", { style: "flex:0 0 auto" });
    const crtaj = () => {
        dugmad.replaceChildren(...bez(...[["spreda", "Spreda"], ["bocno", "Bočno"], ["perspektiva", "Skica 3D"], ["render", "3D"]].map(([k, t]) =>
            h("button", { class: "cip" + (pogled === k ? " aktivan" : ""), onclick: () => { pogled = k; if (naPromenu) naPromenu(k); crtaj(); } }, t)), pogled === "bocno" ? null : dugmeVrata(crtaj), dugmeKupac(() => kupacPlana(plan, m, "Vaša kuhinja"))));
        const opts = { zone: !!izmena, ...(izmena ? { izabran: izmena.izabran, naKlik: izmena.naKlik, izabranGornji: izmena.izabranGornji, naKlikGornji: izmena.naKlikGornji, oznaceniBoksevi: izmena.oznaceniBoksevi, preklapanje: true } : {}), radna: m.radna, deko: m.deko, dekoGornji: m.dekoGornji, obloga: m.obloga, bezVrata: PREGLED.bezVrata };
        if (pogled === "perspektiva" || pogled === "render") rotacija3D(mesto, kamera => crtajPerspektiva(plan, m.front, m.gornji, m.radna, pogled === "render" ? "render" : "skica", { kamera, deko: m.deko, dekoGornji: m.dekoGornji, obloga: m.obloga, bezVrata: PREGLED.bezVrata }));
        else mesto.replaceChildren(pogled === "bocno" ? crtajBocno(plan, m.front, m.gornji, m.radna, { obloga: m.obloga }) : crtajSpreda(plan, m.front, m.gornji, opts));
        ispod.replaceChildren(...bez(pogled === "spreda" && izmena ? upozorenjeProzora(plan) : null, pogled === "spreda" && izmena ? izmena.editor() : null,
            pogled === "spreda" && izmena && !izmena.izabran && !izmena.izabranGornji ? h("p", { class: "uputstvo-crteza" }, "👆 Dodirnite korpus (dole ili gore) da ga promenite · dva prsta: zum") : null,
            pogled === "perspektiva" || pogled === "render" ? h("p", { class: "uputstvo-crteza" }, "☝ jedan prst: okretanje i visina · ✌ dva prsta: zum i pomeranje · dupli dodir: početak") : null));
    };
    crtaj();
    return h("div", { class: "crtez-omot" }, dugmad, mesto, trakaDezena(m), ispod);
}
// deo: "raspored" (korak 4 – predlozi, izbor, širine, uređaji) ili "ponuda" (korak 6 – nacrti, izrada, prevoz, cena, render)
async function korakPredlog(p, sl, deo = "raspored") {
    const ponuda = deo === "ponuda";
    const baza = await dezeni(), cene = await ceneOkova();
    p.planOpcije = opcijePlana(p);
    p.ceneOpcije = opcijeCene(p);
    const po = p.planOpcije, co = p.ceneOpcije;
    if (po.rerna === "visokar") { po.rerna = "stub"; if (po.mikrotalasna == null || po.mikrotalasna === "ne") po.mikrotalasna = "ugradna"; }   // stari „visokar sa rernom“ je sada Stub
    if (po.gornjiDubina === 35 && !po.gornjiDubinaRucno) po.gornjiDubina = 30;          // stara podrazumevana dubina 350 → 300 mm + front
    if (po.radnaVisina === 90 && !po.radnaVisinaRucno && !(p.mere && (p.mere.plocice || p.mere.radnaVisina != null))) po.radnaVisina = 85;   // standard je 850 mm
    const sacuvaj = () => projekti.sacuvaj(p);
    const m = materijal(p, baza);

    const rezultat = h("div"), obracunEl = h("div"), rezultatKratko = h("div", { style: "flex:0 0 auto" }), crtezi = h("div", { class: "rasiri" }), elementiLista = h("div"), opcijeL = h("div");
    function preracunaj() {
        const plan = planProjekta(p);
        crtezi.replaceChildren(crteziPanel(plan, m, preracunaj.pogled || (ponuda ? "perspektiva" : "spreda"), v => preracunaj.pogled = v, ponuda ? null : {
            izabran: preracunaj.izabran || null,
            naKlik: (zid, i, ev) => { preracunaj.boksevi = []; if (ev && (ev.ctrlKey || ev.metaKey) && preracunaj.izabran && preracunaj.izabran !== zid + ":" + i) { spojiDonje(planProjekta(p), preracunaj.izabran, zid + ":" + i); return; } preracunaj.izabranGornji = null; preracunaj.izabran = preracunaj.izabran === zid + ":" + i ? null : zid + ":" + i; javiIzborSketchupu(); preracunaj(); },
            izabranGornji: preracunaj.izabranGornji || null,
            oznaceniBoksevi: preracunaj.boksevi || [],
            naKlikGornji: (zid, i, ev) => { if (oznaciBoks(zid, i, ev)) return; preracunaj.boksevi = []; if (ev && (ev.ctrlKey || ev.metaKey) && preracunaj.izabranGornji && preracunaj.izabranGornji !== zid + ":" + i) { spojiGornje(planProjekta(p), preracunaj.izabranGornji, zid + ":" + i); return; } preracunaj.izabran = null; preracunaj.izabranGornji = preracunaj.izabranGornji === zid + ":" + i ? null : zid + ":" + i; javiIzborSketchupu(); preracunaj(); },
            editor: () => editorKorpusa(plan)
        }));
        elementiLista.replaceChildren(listaElemenata(plan));
        opcijeL.hidden = po.oblik !== "L" && po.oblik !== "U";
        const r = obracunaj(plan, m, cene, { ...co, ...obracunIzPodesavanja(), rucice: po.rucice, ploca: po.ploca, plocaTip: po.plocaTip, uredjajiSifre: uredjajiSaSifrom(p), kantDelta: kantDeltaKuhinje(plan, m, p.kantIzmene), plocaDelta: plocaDeltaKuhinje(plan, m, p.kantIzmene), ...(p.kantIzmene && Object.keys(p.kantIzmene).length ? { krojnaKuhinje: (pl, mt) => krojnaListaT(primeniKantIzmene(modelKuhinjeT(pl, mt, {}), p.kantIzmene)) } : {}) });
        p.poslednjiObracun = { ukupno: Math.round(r.ukupno), raspon: r.raspon, datum: new Date().toISOString() };
        preracunaj.zadnji = { plan, r };                                   // za PDF izveštaj i krojnu listu
        sacuvaj();
        if (!ponuda) osveziUSketchupu(p, () => kljucIzbora());              // kuhinja je u SketchUp modelu: posle izmene se odmah ponovo crta
        rezultatKratko.replaceChildren(h("div", { class: "ukupno" },
            h("span", { class: "sitno" }, "Orijentaciona cena"), h("b", { "data-cena": p.id }, din(r.ukupno)), h("span", { class: "sitno za-kupca", "data-cena-kupac": p.id }, tekstZaKupca(r)),
            r.kurs ? h("span", { class: "sitno" }, `≈ ${eur(r.ukupno / r.kurs)} · ${nazivKursa()} ${String(r.kurs).replace(".", ",")}`) : null,
            h("span", { class: "sitno" }, `raspon ${dinEur(r.raspon[0], r.kurs)} – ${dinEur(r.raspon[1], r.kurs)}` + (m.privremeno ? " · ⚠ bez izabranih dezena" : ""))),
            h("p", { class: "uputstvo-crteza", style: "margin-top:4px" }, "ℹ Približna ponuda – stvarna posle mera na licu mesta i razrade nacrta (🧮 Obračun)."));
        obracunEl.replaceChildren(karticaObracuna(r, co, () => { sacuvaj(); preracunaj(); }, { prevoz: pomocPrevoza }, avansStavke(p, r)));
        rezultat.replaceChildren(...bez(
            napomenaPonude(),
            m.privremeno ? h("p", { class: "opis" }, "⚠ Dezeni nisu izabrani – cena je izračunata sa belom W908 i najpovoljnijom radnom pločom. Izaberite dezene u koraku 3.") : null,
            h("div", { class: "napomena" }, h("b", {}, "Uređaji (kupac nabavlja, nisu u ceni): "), r.uredjaji.join("; ") + "."),
            (r.napomeneIzrade || []).length ? h("div", { class: "napomena" }, h("b", {}, "Napomene za izradu: "), r.napomeneIzrade.join(" ")) : null,
            r.nemaCene.length ? h("p", { class: "opis" }, "Bez cene: " + r.nemaCene.join(", ")) : null,
            h("p", { class: "opis" }, `Ploče sa ${Math.round(OTPAD * 100)} % otpada; korpus ${r.povrsine.korpusM2.toFixed(1)} m², frontovi ${(r.povrsine.frontDonjiM2 + r.povrsine.frontGornjiM2).toFixed(1)} m², radna ploča ${String(r.povrsine.radnaM).replace(".", ",")} m, kant PVC ${Math.round(r.povrsine.korpusKant)} m i ABS ${Math.round(r.povrsine.frontKant)} m. Približna cena; stvarna ponuda posle merenja na licu mesta i razrade nacrta (odstupanje do 15 %).`)));
    }

    // izbor korpusa ↔ SketchUp: oznaka „A:d:3“ (donji red) ili „A:g:2“ (gornji red)
    const kljucIzbora = () => preracunaj.izabran ? preracunaj.izabran.replace(":", ":d:") : preracunaj.izabranGornji && !preracunaj.izabranGornji.includes(":P") ? preracunaj.izabranGornji.replace(":", ":g:") : null;
    function javiIzborSketchupu() { const k = kljucIzbora(); try { if (k && window.sketchup && window.sketchup.izaberi_korpus) window.sketchup.izaberi_korpus(k); } catch (e) { } }
    izborIzSketchupa.primeni = kljuc => {                                   // klik na korpus u SketchUp-u → izbor u aplikaciji
        if (!ponuda && levoKuhinje !== "nacrt") { levoKuhinje = "nacrt"; izborIzSketchupa.ceka = { pid: p.id, kljuc }; prikazi(); return; }   // levo su ploče u 3D: prvo nacrt za izmene korpusa
        const [zid, red, i, deoStuba] = String(kljuc).split(":");
        if (deoStuba) preracunaj.deoStuba = deoStuba;
        if (red === "g") { preracunaj.izabran = null; preracunaj.izabranGornji = zid + ":" + i; } else { preracunaj.izabranGornji = null; preracunaj.izabran = zid + ":" + i; }
        preracunaj.pogled = "spreda"; preracunaj();
    };
    izborIzSketchupa.projekat = p.id;
    if (izborIzSketchupa.ceka && izborIzSketchupa.ceka.pid === p.id) { const k = izborIzSketchupa.ceka.kljuc; izborIzSketchupa.ceka = null; setTimeout(() => izborIzSketchupa.primeni(k), 0); }
    // visina / dubina korpusa: posle unosa pitanje – samo ovaj korpus ili ceo red
    function samoIliRed(naslov, samo, red) {
        const l = otvoriList("📏 " + naslov,
            h("p", { class: "opis" }, "Da li se mera menja samo za ovaj korpus ili za ceo red (da svi budu u liniji)?"),
            h("button", { class: "glavno", onclick: () => { l.remove(); samo(); } }, "Samo ovaj korpus"),
            h("button", { onclick: () => { l.remove(); red(); } }, "Ceo red"),
            h("button", { onclick: () => { l.remove(); preracunaj(); } }, "Otkaži"));
    }
    function meraKorpusa(plan, zi, ei, kljucMere, cm) {
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const e = p.rucniRaspored.zidovi[zi].donjiRed[ei];
        if (kljucMere.startsWith("stub") || kljucMere === "dubinaStuba") {                         // stub: izmena jednog njegovog korpusa – ostali se prilagode
            if (kljucMere === "stubDonjiH") { e.stubDonjiH = cm; delete e.stubGornjiH; }              // fiokar viši/niži: niše se pomere, gornji se smanji/poveća
            else if (kljucMere === "stubGornjiH") { e.stubGornjiH = cm; delete e.stubDonjiH; }        // gornji viši/niži: fiokar se prilagodi, niše se pomere
            else if (kljucMere === "dubinaStuba") e.dubinaRucna = cm;
            else e[kljucMere] = cm;
            sacuvaj(); preracunaj(); return;
        }
        samoIliRed(kljucMere === "visina" ? "Visina korpusa" : "Dubina korpusa",
            () => { e[kljucMere === "visina" ? "visinaRucna" : "dubinaRucna"] = cm; sacuvaj(); preracunaj(); },
            () => { if (kljucMere === "visina") { po.radnaVisina = Math.round((STANDARD.nogice + cm + STANDARD.radnaDebljina - (STANDARD.povisenje || 0)) * 10) / 10; po.radnaVisinaRucno = true; }
                    else po.donjiDubina = cm;
                    p.rucniRaspored.zidovi.forEach(z => z.donjiRed.forEach(x => { delete x[kljucMere === "visina" ? "visinaRucna" : "dubinaRucna"]; }));
                    sacuvaj(); preracunaj(); });
    }
    // Brisanje korpusa: susedni korpus (levo, a ako ga nema – desno) se proširi do njega, zid ostaje tačan
    function ukloniKorpus(plan, zi, ei) {
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const red = p.rucniRaspored.zidovi[zi].donjiRed, e = red[ei];
        if (!e || !confirm(`Ukloniti „${e.naziv}“? Susedni korpus se proširi do njega.`)) return;
        const korpus = x => x && !x.deko && !x.prazno && !x.ugao && !x.kolona && x.tip === "DONJI";
        const sused = korpus(red[ei - 1]) ? red[ei - 1] : korpus(red[ei + 1]) ? red[ei + 1] : null;
        red.splice(ei, 1);
        if (sused) promeniSirinu(sused, sused.sirina + e.sirina);
        else poruka("Nema susednog korpusa za proširenje – zid se usklađuje sa ostalim korpusima.");
        preracunaj.izabran = null; sacuvaj(); preracunaj();
    }
    // Stub: izbor jednog od tri korpusa (fiokar, niše, gornji) i njegove mere; ostali korpusi stuba se prilagode
    function editorStuba(plan, zi, ei, e) {
        const deo = preracunaj.deoStuba || "donji", [d1, d2, d3] = e.delovi;
        const cip = (k, t) => h("button", { class: "cip" + (deo === k ? " aktivan" : ""), onclick: () => { preracunaj.deoStuba = k; preracunaj(); } }, ilu("stubDeo", k), t);
        const fk = e.stubFiokar || "C", vrataD = e.stubDonji === "vrata", sk = e.vfSklop;
        const vfVisAuto = Math.round((e.visina - d1.visina) * 10) / 10;   // fioka u sklopu: od vrha donjeg korpusa do vrha stuba
        return h("div", {},
            h("div", { class: "cipovi" }, h("span", { class: "sitno" }, "Korpus u stubu:"), cip("donji", `${vrataD ? "Donji (2 vrata)" : "Fiokar"} ${mmTxt(d1.visina)}`), cip("nise", `Niše ${mmTxt(d2.visina)}`), cip("gornji", `Gornji ${mmTxt(d3.visina)}`)),
            deo === "donji" ? h("div", {},
                h("div", { class: "cipovi" }, h("span", { class: "sitno" }, "Ispod:"), ...[["fiokar", "Fiokar"], ["vrata", "2 vrata (1 polica)"]].map(([v, t]) =>   // donji korpus stuba: fiokar ili 2 vrata
                    h("button", { class: "cip" + ((e.stubDonji || "fiokar") === v ? " aktivan" : ""), onclick: () => meraKorpusa(plan, zi, ei, "stubDonji", v) }, ilu("stubDonji", v), t))),
                h("div", { class: "red" }, poljeMm(vrataD ? "Visina donjeg korpusa (mm)" : "Visina fiokara (mm)", d1.visina, 300, 1400, cm => meraKorpusa(plan, zi, ei, "stubDonjiH", cm)),
                    h("span", { class: "sitno", style: "flex:1" }, "niše se pomeraju, gornji korpus se smanjuje / povećava")),
                vrataD ? null : h("div", { class: "cipovi" }, ...[["A", "150+150+150+duboka"], ["B", "150+150+duboka"], ["C", "150+150+2 duboke"], ["J2", "2 jednake"], ["J3", "3 jednake"], ["J4", "4 jednake"], ["J5", "5 jednakih"], ["J6", "6 jednakih"]].map(([v, t]) =>
                    h("button", { class: "cip" + (fk === v ? " aktivan" : ""), onclick: () => meraKorpusa(plan, zi, ei, "stubFiokar", v) }, t))))
            : deo === "nise" ? h("div", { class: "red" },
                h("span", { class: "sitno", style: "flex:1" }, `od ${mmTxt(d2.z0)}: ${d2.rerna ? "rerna 595mm" : ""}${d2.rerna && d2.mikrotalasna ? " + " : ""}${d2.mikrotalasna ? "mikrotalasna" : ""}`),
                d2.mikrotalasna ? h("div", { class: "cipovi" }, ...[[38, "mikrotalasna 380"], [45, "mikrotalasna 450"]].map(([v, t]) =>
                    h("button", { class: "cip" + ((d2.nisaMikro || 38) === v ? " aktivan" : ""), onclick: () => meraKorpusa(plan, zi, ei, "stubMikroNisa", v) }, t))) : null)
            : h("div", { class: "red" }, poljeMm("Visina gornjeg (mm)", d3.visina, 300, 1400, cm => meraKorpusa(plan, zi, ei, "stubGornjiH", cm)),
                h("span", { class: "sitno", style: "flex:1" }, "fiokar se prilagodi, niše se pomeraju")),
            h("div", { class: "red" }, poljeMm("Dubina stuba (mm)", e.dubina, 300, 700, cm => meraKorpusa(plan, zi, ei, "dubinaStuba", cm))),
            h("div", { class: "cipovi" }, h("span", { class: "sitno" }, "Vertikalna fioka u sklopu:"), ...[["ne", "bez"], ["levo", "levo"], ["desno", "desno"]].map(([v, t]) =>   // na zajedničkom donjem korpusu, bez maske prema stubu
                h("button", { class: "cip" + (((sk && sk.strana) || "ne") === v ? " aktivan" : ""), onclick: () => stubVF(plan, zi, ei, v === "ne" ? null : { ...(sk || { W: 30 }), strana: v }) }, ilu("vfStrana", v === "ne" ? "desno" : v), t))),
            sk ? h("div", { class: "red" },
                poljeMm("Širina fioke (mm)", sk.W, 150, 600, cm => stubVF(plan, zi, ei, { ...sk, W: cm })),
                poljeMm("Visina fioke (mm)", sk.visina || vfVisAuto, 400, 2800, cm => stubVF(plan, zi, ei, { ...sk, visina: Math.abs(cm - vfVisAuto) < 0.05 ? null : cm })),
                poljeMm("Dubina fioke (mm)", sk.dubina || e.dubina, 300, 700, cm => stubVF(plan, zi, ei, { ...sk, dubina: Math.abs(cm - e.dubina) < 0.05 ? null : cm }))) : null);
    }
    // Vertikalna fioka u sklopu stuba: stub ostaje 600 mm, fioka se dodaje; zid se usklađuje (susedni korpusi se suze / prošire)
    function stubVF(plan, zi, ei, sk) {
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const z = p.rucniRaspored.zidovi[zi], e = z.donjiRed[ei], staro = { vf: e.vfSklop, sirina: e.sirina };
        const postavi = v => { if (v) e.vfSklop = { W: v.W, strana: v.strana, visina: v.visina || null, dubina: v.dubina || null }; else delete e.vfSklop; e.sirina = Math.round((60 + (v ? v.W : 0)) * 10) / 10; };
        if (sk && !staro.vf) {                                                // fioka se vraća: običan donji element na njenom mestu (do njene širine) se uklanja
            const i = z.donjiRed.indexOf(e), d = sk.strana === "levo" ? -1 : 1; let j = i + d; while (z.donjiRed[j] && z.donjiRed[j].deko) j += d;
            const s = z.donjiRed[j]; if (s && s.tip === "DONJI" && !s.ploca && !s.hasSink && !s.drawerCount && !s.ugao && !s.masina && !s.prazno && s.sirina <= sk.W + 0.05) z.donjiRed.splice(j, 1);
        }
        postavi(sk);
        const ostalo =Math.round(uskladiZid(z.donjiRed, korisnoZida(z), e) * 10) / 10;
        if (ostalo >= 15) {                                                   // oslobođeno mesto koje susedi ne mogu da preuzmu: običan donji element na strani gde je bila fioka
            const novi = jedanKorpus("donji", { sirina: ostalo }); delete novi.jedan; delete novi.x;
            const desno = ((staro.vf && staro.vf.strana) || "desno") !== "levo", i = z.donjiRed.indexOf(e);
            let j = desno ? i + 1 : i; while (desno && z.donjiRed[j] && z.donjiRed[j].deko) j++; while (!desno && j > 0 && z.donjiRed[j - 1].deko) j--;
            z.donjiRed.splice(j, 0, novi);
        } else if (ostalo !== 0) { postavi(staro.vf); e.sirina = staro.sirina; uskladiZid(z.donjiRed, korisnoZida(z), e); poruka("Nema mesta za tu širinu fioke: ostali korpusi ne mogu toliko da se suze."); }
        sacuvaj(); preracunaj();
    }
    // Dodaj element levo / desno: bira se bilo koja vrsta (slika) i upisuju mere; ostali korpusi se prilagode (zid ostaje tačan)
    const VRSTE_U_RED = ["donji", "fiokar", "sudopera", "rerna", "zica", "masina", "donjiUgao", "visokar", "frizVisokar", "stub", "otvorenaD", "otvorenaV"];
    function dodajElement(plan, zi, ei, smer) {
        let vrsta = "donji", mere = {};
        const visok = v => ["visokar", "frizVisokar", "stub", "otvorenaV"].includes(v);
        const slika = v => { try { const e = jedanKorpus(v, {}); delete e.jedan; const pp = { zidovi: [{ kljuc: "A", naziv: "", duzina: e.sirina + 2, pocetak: 0, donjiRed: [e], gornjiRed: [] }], opcije: {} };
            return pregledKorpusa(modelKuhinjeT(pp, m, {}).elementi.flatMap(x => x.delovi)); } catch (er) { return null; } };
        const slike = new Map(VRSTE_U_RED.map(v => { const s = slika(v); if (s) s.style.cssText = "width:100%;height:90px;background:#fff;border-radius:6px"; return [v, s]; }));
        const telo = h("div", {});
        const crtaj = () => {
            const pod = mereJednog(vrsta), polja = [["sirina", "Širina (mm)", 150, 1500], ...(visok(vrsta) ? [] : [["visina", "Visina korpusa (mm)", 300, 1000]]), ["dubina", "Dubina (mm)", 300, 700]].filter(([k]) => !(vrsta === "stub" && k === "sirina"));
            telo.replaceChildren(
                h("div", { class: "red" }, ...polja.map(([k, t, mi, ma]) => h("label", { class: "polje", style: "flex:1;margin:0" }, t,
                    h("input", { type: "number", inputmode: "numeric", min: mi, max: ma, step: 1, value: Math.round((mere[k] ?? pod[k]) * 10),
                        onchange: ev => { const mm = Math.round(Number(ev.target.value)); if (!(mm >= mi && mm <= ma)) { poruka(`${t}: od ${mi} do ${ma}`); ev.target.value = Math.round((mere[k] ?? pod[k]) * 10); return; } mere[k] = mm / 10; } })))),
                h("p", { class: "sitno" }, vrsta === "stub" ? "Stub je uvek 600 mm + maske 18 mm sa strane." : "Upišite mere, pa „Ubaci“ – ostali korpusi se prilagode."),
                h("button", { class: "glavno", onclick: () => ubaci() }, smer < 0 ? "＋ Ubaci levo" : "＋ Ubaci desno"),
                h("div", { class: "korpus-plocice" }, ...VRSTE_JEDNOG.filter(([v]) => VRSTE_U_RED.includes(v)).map(([v, t]) => h("button", { type: "button", class: "korpus-plocica" + (v === vrsta ? " aktivan" : ""), title: t,
                    onclick: () => { vrsta = v; mere = {}; crtaj(); } }, slike.get(v) ? slike.get(v).cloneNode(true) : null, h("span", {}, t)))));
        };
        const ubaci = () => {
            p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
            const z = p.rucniRaspored.zidovi[zi], red = z.donjiRed, pod = mereJednog(vrsta), kopija = JSON.stringify(red);
            const novi = jedanKorpus(vrsta, { sirina: vrsta === "stub" ? 60 : mere.sirina || pod.sirina, visina: mere.visina, dubina: mere.dubina }); delete novi.jedan; delete novi.x;
            if (mere.visina && Math.abs(mere.visina - pod.visina) > 0.05) novi.visinaRucna = mere.visina;
            if (mere.dubina && Math.abs(mere.dubina - pod.dubina) > 0.05) novi.dubinaRucna = mere.dubina;
            let j = smer < 0 ? ei : ei + 1;
            if (smer > 0) while (red[j] && red[j].deko) j++; else while (j > 0 && red[j - 1].deko) j--;   // preko maske izabranog elementa
            red.splice(j, 0, novi);
            if (Math.abs(uskladiZid(red, korisnoZida(z), novi)) > 0.05) { z.donjiRed = JSON.parse(kopija); poruka("Nema mesta: ostali korpusi ne mogu toliko da se suze. Smanjite širinu novog elementa."); return; }
            novi._pomeren = true;
            try { const nz = planProjekta(p).zidovi[zi], ni = nz.donjiRed.findIndex(x => x._pomeren || (novi.kolona && x.kolona && x.naziv === novi.naziv)); preracunaj.izabran = ni >= 0 ? nz.kljuc + ":" + ni : null; } catch (er) { preracunaj.izabran = null; }
            delete novi._pomeren; list.remove(); sacuvaj(); preracunaj();
        };
        crtaj(); const list = otvoriList(smer < 0 ? "Dodaj element levo" : "Dodaj element desno", telo);
    }
    // Pomeri levo / desno: element menja mesto sa susednim korpusom (maske se ponovo postave), ostaje izabran
    function pomeri(plan, zi, ei, smer) {
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const red = p.rucniRaspored.zidovi[zi].donjiRed, e = red[ei];
        let j = ei + smer; while (j >= 0 && j < red.length && red[j].deko) j += smer;
        if (j < 0 || j >= red.length) { poruka(smer < 0 ? "Element ne može dalje levo." : "Element ne može dalje desno."); return; }
        red[ei] = red[j]; red[j] = e; e._pomeren = true;
        try { const nz = planProjekta(p).zidovi[zi], ni = nz.donjiRed.findIndex(x => x._pomeren || (e.kolona && x.kolona)); if (ni >= 0) preracunaj.izabran = nz.kljuc + ":" + ni; } catch (er) { preracunaj.izabran = null; }
        delete e._pomeren; sacuvaj(); preracunaj();
    }
    const poljeMm = (naslov, cm, min, max, primeni) => h("label", { class: "polje", style: "flex:1;margin:0" }, naslov, h("input", { type: "number", inputmode: "numeric", min, max, step: 1, value: Math.round(cm * 10),
        onchange: ev => { const mm = Math.round(Number(ev.target.value)); if (!(mm >= min && mm <= max)) { poruka(`${naslov}: od ${min} do ${max}mm`); ev.target.value = Math.round(cm * 10); return; } primeni(mm / 10); } }));

    // Promena širine jednog korpusa (iz nacrta ili liste)
    function promeni(plan, zi, ei, sirina) {   // upisana širina se prihvata bez obzira na pravila (izbor korisnika 21.12.) – pravila su samo napomena
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const z = p.rucniRaspored.zidovi[zi], e = z.donjiRed[ei];
        if (e.ugao && e.tip === "DONJI") { const [a, b] = granicaSlepog(e); if (sirina < a - 0.05 || sirina > b + 0.05) poruka(`⚠ Napomena: slepi ugaoni korpus je obično od ${mmTxt(a)} do ${mmTxt(b)} – urađeno po tvom izboru.`); }
        if (e.kolona) e.sirinaRucnaStub = sirina;
        const stara = e.sirina;
        promeniSirinu(e, sirina, true, true);
        // razliku prvo preuzimaju susedi na izabranoj strani (◀ levi / desni ▶, po.smerSirine – izbor korisnika 21.12.), redom od najbližeg
        let raz = Math.round((stara - e.sirina) * 10) / 10; const smer = po.smerSirine === "L" ? -1 : 1, moze = x => x && !x.deko && !x.stub && !x.kolona && !x.ugao && !(x.prazno && !x.maska);
        for (let j = ei + smer; raz && j >= 0 && j < z.donjiRed.length; j += smer) { const x = z.donjiRed[j]; if (!moze(x)) continue; const nova = Math.max(1, Math.round((x.sirina + raz) * 10) / 10); raz = Math.round((raz - (nova - x.sirina)) * 10) / 10; promeniSirinu(x, nova, true, true); }
        // zid mora ostati tačan: šta susedi na toj strani ne mogu – preuzmu drugi korpusi sa vratima, pa poslednji u redu
        const ostalo = uskladiZid(z.donjiRed, korisnoZida(z), e);
        if (ostalo !== 0) { const zad = [...z.donjiRed].reverse().find(x => x !== e && !x.deko && !x.kolona && !x.stub); if (zad) { promeniSirinu(zad, zad.sirina + ostalo, true, true); poruka(`Razliku ${mmTxt(Math.abs(ostalo))} preuzeo je poslednji u redu (${mmTxt(zad.sirina)}).`); } }
        z.donjiRed = z.donjiRed.filter(x => !(x.maska && x.sirina <= 0.05));
        sacuvaj(); preracunaj();
    }
    // Vrsta donjeg korpusa (vrata 1/2, fiokar 3/4, sudopera, rerna)
    function promeniVrstuKorpusa(plan, zi, ei, vrsta, n) {
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const e = p.rucniRaspored.zidovi[zi].donjiRed[ei];
        promeniVrstu(p.rucniRaspored.zidovi, e, vrsta, n);
        if (vrsta === "fiokar") e.rucniFiokar = true; else delete e.rucniFiokar;   // fiokar uz slepi ugao je dozvoljen kad ga korisnik izabere
        preracunaj.izabran = null;                         // izbor vrste je urađen – prozorčić se zatvara
        if (vrsta === "rerna") { po.rerna = "donji"; if (e.sirina !== 60) { promeni(plan, zi, ei, 60); preracunaj.izabran = null; preracunaj(); return; } }   // ugradna rerna traži korpus 600 mm
        if (vrsta === "masina") {                                                                                     // mašina za sudove: 600 mm (ili 450 kad je korpus uži od 520 mm), ostali se prilagode
            const w = e.sirina < 52 ? 45 : 60; po.masina = w; if (!po.masinaTip) po.masinaTip = "ugradna";
            if (e.sirina !== w) { promeni(plan, zi, ei, w); preracunaj.izabran = null; preracunaj(); return; }
        }
        if (vrsta === "zica" && !ZICA_SIRINE.includes(e.sirina)) {                                                     // žica: najbliža standardna širina
            const w = ZICA_SIRINE.reduce((a, b) => Math.abs(b - e.sirina) < Math.abs(a - e.sirina) ? b : a);
            promeni(plan, zi, ei, w); preracunaj.izabran = null; preracunaj(); return;
        }
        sacuvaj(); preracunaj();
    }
    // 🔗 Spajanje dva susedna korpusa u jedan (Ctrl + klik na drugi, ili dugme u editoru): posle se menjaju mere kao kod bilo kog korpusa
    // zašto korpus ne može da se spoji / podeli (null = može) – dugmad su uvek vidljiva, siva kad ne može (izbor korisnika)
    const fiksniDonji = x => !x ? "Sa te strane nema korpusa." : x.ugao ? "Slepi ugaoni korpus ima svoju meru (1000–1200 mm)." : x.masina ? "Mašina za sudove ima svoju meru (450 ili 600 mm)." : x.rerna ? "Korpus rerne je uvek 600 mm."
        : x.frizider || x.frizRam ? "Niša frižidera ide po frižideru." : x.kolona || x.stub ? "Stub se ne spaja i ne deli." : x.deko || x.prazno || x.maska ? "Maska i prazno mesto se ne spajaju i ne dele." : !(x.tip === "DONJI" || x.tip === "PLAKAR") ? "Ovaj element se ne spaja i ne deli." : null;
    const razlogSpoja = (a, b) => fiksniDonji(b) || fiksniDonji(a) || (a.tip !== b.tip ? "Korpusi nisu iste visine (donji i visoki)." : null);
    const mozeSpoj = (a, b) => !razlogSpoja(a, b);
    const sivo = (ok, razlog, attrs, ...deca) => h("button", { ...attrs, ...(ok ? {} : { style: "opacity:.45", title: razlog, onclick: () => poruka("⛔ " + razlog) }) }, ...deca);
    // ručna deko maska uz donji korpus (levo / desno): cela visina, ispod radne do poda, uz viseći, uz viseći i boks; za donju i celu korpus se suzi 18 mm (red ostaje iste dužine)
    function rucnaMaska(plan, zi, ei, s, v) {
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const e = p.rucniRaspored.zidovi[zi].donjiRed[ei]; if (!e) return;
        const rm = { ...(e.rucnaMaska || {}) }, bilo = rm[s] || "", uDonji = x => x === "cela" || x === "donja";
        if (v) rm[s] = v; else delete rm[s];
        e.rucnaMaska = rm;
        const d = (uDonji(bilo) ? 1 : 0) - (uDonji(v) ? 1 : 0);   // korpus zadržava širinu; ostali se pomere za 18 mm, a poslednji u redu se suzi (ili proširi) za toliko (pravilo korisnika 21.12.)
        const zad = d && [...p.rucniRaspored.zidovi[zi].donjiRed].reverse().find(x => x !== e && !x.deko && !x.kolona && !x.stub && !x.ugao);
        if (zad) promeniSirinu(zad, zad.sirina + d * 1.8, true, true); else if (d) promeniSirinu(e, e.sirina + d * 1.8, true, true);
        const pl = planProjekta(p), z = pl.zidovi[zi];
        p.rucniRaspored = rasporedIzPlana(pl);                              // raspored zapamti i nove maske (redni brojevi ostaju isti kao na crtežu)
        const ni = z.donjiRed.findIndex(x => !x.deko && JSON.stringify(x.rucnaMaska || {}) === JSON.stringify(rm) && x.naziv === e.naziv);
        preracunaj.izabran = ni >= 0 ? z.kljuc + ":" + ni : null; preracunaj.izabranGornji = null; sacuvaj(); preracunaj();
        poruka(v ? `▮ Deko maska ${s === "L" ? "levo" : "desno"}: ${{ cela: "cela visina", donja: "ispod radne ploče do poda", gornja: "uz viseći", gornjaBoks: "uz viseći i boks" }[v]}` : "Deko maska uklonjena.");
    }
    function spojiDonje(plan, a, b) {
        const [ka, ia] = a.split(":"), [kb, ib] = b.split(":");
        if (ka !== kb || Math.abs(+ia - +ib) !== 1) { poruka("🔗 Spajaju se samo dva susedna korpusa na istom zidu."); return; }
        const zi = plan.zidovi.findIndex(z => z.kljuc === ka), i = Math.min(+ia, +ib), red0 = plan.zidovi[zi].donjiRed, x = red0[i], y = red0[i + 1];
        if (!x || !y) { poruka("Sa te strane nema korpusa."); return; }                     // pravila su samo napomena (traka komandi) – spaja se bez obzira
        const w = Math.round((x.sirina + y.sirina) * 10) / 10;
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const red = p.rucniRaspored.zidovi[zi].donjiRed, A = red[i], B = red[i + 1];
        if ([A, B].some(q => q.maska && !q.stub)) red.forEach(q => { if (q.ploca) q.plocaMaska = true; });   // maska uz ploču spojena (izbor korisnika): ne vraća se ponovo
        const obican = q => !(q.prazno || q.deko || q.maska || q.kolona || q.stub || q.frizider || q.frizRam), L = !obican(A) && obican(B) ? B : A, D = L === A ? B : A;   // osnova je pravi korpus (ne maska ni prazno)
        if (D.hasSink && !L.hasSink) promeniVrstu(p.rucniRaspored.zidovi, L, "sudopera");   // sudopera se ne gubi spajanjem
        const delovi = [...(A.spojenOd || [A.sirina]), ...(B.spojenOd || [B.sirina])];   // širine pre spajanja: ✂ Razdvoji ih vraća
        red.splice(i, 2, L); if (L.masina || L.rerna) promeniVrstu(p.rucniRaspored.zidovi, L, "vrata", 2); L.spojen = true; L.spojenOd = delovi; promeniSirinu(L, w, true); if (L.tip === "DONJI" && !L.hasSink && !L.drawerCount && !L.masina && !L.zica) delete L.rucnoVrata;
        preracunaj.izabran = ka + ":" + i; preracunaj.izabranGornji = null; sacuvaj(); preracunaj();
        poruka(`🔗 Spojeno u jedan korpus ${mmTxt(w)} – sada mu menjaj mere i vrstu.`);
    }
    function spojiGornje(plan, a, b) {
        const [ka, ia] = a.split(":"), [kb, ib] = b.split(":"), z = plan.zidovi.find(q => q.kljuc === ka);
        if (ka !== kb || !z) { poruka("🔗 Spajaju se samo dva susedna gornja na istom zidu."); return; }
        const g1 = z.gornjiRed[Math.min(+ia, +ib)], g2 = z.gornjiRed[Math.max(+ia, +ib)];
        if (!g1 || !g2 || Math.abs(g1.x + g1.sirina - g2.x) > 0.5) { poruka("🔗 Spajaju se samo dva susedna gornja (jedan pored drugog)."); return; }
        if (g1.boks && g2.boks) { if (g2.bi !== g1.bi + 1) { poruka("🔗 Ovi boksevi nisu jedan do drugog."); return; } urediBokseve(plan, ka, g1, "spoji"); poruka("🔗 Boksevi spojeni u jedan."); return; }
        if (g1.deko || g2.deko || g1.boks || g2.boks) { poruka("Viseći se spaja samo sa visećim (ne sa maskom ili boksom)."); return; }
        po.gornjiSpoj = [...(po.gornjiSpoj || []), ka + ":" + g1.x0 + "|" + ka + ":" + g2.x0];
        preracunaj.izabran = null; preracunaj.izabranGornji = ka + ":" + z.gornjiRed.indexOf(g1); sacuvaj(); preracunaj();
        poruka(`🔗 Spojeno u jedan gornji ${mmTxt(Math.round((g1.sirina + g2.sirina) * 10) / 10)} – sada mu menjaj mere.`);
    }
    // ✂ Podela korpusa na 2 ili 3 jednaka (ukupna širina ostaje ista). Donji: prvi deo zadržava vrstu (i sudoperu), ostali su iste vrste; sudopera se ne umnožava.
    const razlogPodeleDonjeg = (e, n) => fiksniDonji(e) || (e.zica ? "Žičana korpa ima standardnu širinu." : e.vrataPoVisini ? "Ovaj korpus ima vrata po visini – ne deli se." : e.sirina / n < 15 - 0.05 ? `Delovi bi bili uži od 150 mm (${mmTxt(e.sirina / n)}).` : null);
    const mozePodelaDonjeg = (e, n) => !!e && !razlogPodeleDonjeg(e, n);
    // ✂ Razdvoji spojeni donji: vraćaju se širine pre spajanja (svi delovi iste vrste, sudopera ostaje u prvom)
    function razdvojiDonji(plan, zi, ei) {
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const red = p.rucniRaspored.zidovi[zi].donjiRed, e = red[ei], s = (e && e.spojenOd) || [];
        if (s.length < 2) { poruka("⛔ Ovaj korpus nije nastao spajanjem."); return; }
        const kopija = JSON.stringify(e), delovi = s.map((w, j) => { const d = j ? JSON.parse(kopija) : e; delete d.spojen; delete d.spojenOd;
            if (j && d.hasSink) { Object.assign(d, { hasSink: false, shelfCount: 1 }); d.naziv = `Donji element ${d.sirina}`; }
            if (d.tip === "DONJI" && !d.hasSink && !d.drawerCount) delete d.rucnoVrata; promeniSirinu(d, w); return d; });
        red.splice(ei, 1, ...delovi); preracunaj.izabran = null; sacuvaj(); preracunaj(); poruka(`✂ Razdvojeno: ${s.map(mmTxt).join(" + ")}.`);
    }
    function podeliDonji(plan, zi, ei, n) {
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const red = p.rucniRaspored.zidovi[zi].donjiRed, e = red[ei];
        if (!e) return;                                                                  // pravila su samo napomena – deli se bez obzira
        delete e.spojen; delete e.spojenOd;
        const uk = e.sirina, w = Math.round(uk / n * 10) / 10, kopija = JSON.stringify(e), delovi = [];
        for (let j = 0; j < n; j++) {
            const d = j ? JSON.parse(kopija) : e;
            if (j && d.hasSink) { Object.assign(d, { hasSink: false, shelfCount: 1 }); d.naziv = `Donji element ${d.sirina}`; }   // sudopera ostaje samo u prvom delu
            if (j) { ["ugao", "slepiUgao", "kolona", "stub", "frizider", "frizRam", "deko", "prazno", "maska"].forEach(q => delete d[q]); if (d.masina || d.rerna || d.zica) promeniVrstu(p.rucniRaspored.zidovi, d, "vrata", 2); }   // ostali delovi posebnih korpusa: obični sa vratima
            if (d.tip === "DONJI" && !d.hasSink && !d.drawerCount) delete d.rucnoVrata;   // broj vrata prati novu širinu
            promeniSirinu(d, j === n - 1 ? Math.round((uk - w * (n - 1)) * 10) / 10 : w);
            delovi.push(d);
        }
        red.splice(ei, 1, ...delovi);
        preracunaj.izabran = p.rucniRaspored.zidovi[zi].kljuc + ":" + ei; preracunaj.izabranGornji = null; sacuvaj(); preracunaj();
        poruka(`✂ Podeljeno na ${n} × ${mmTxt(w)}.`);
    }
    function podeliGornji(k, kljuc, n) {
        po.gornjiPodela = { ...(po.gornjiPodela || {}), [kljuc]: n };
        if (po.gornjiSirine && po.gornjiSirine[kljuc] != null) { const { [kljuc]: _, ...ost } = po.gornjiSirine; po.gornjiSirine = ost; }   // ručna širina celog gornjeg više ne važi
        sacuvaj(); preracunaj(); poruka(`✂ Gornji je podeljen na ${n} jednaka – svakom posebno možeš menjati mere.`);
    }
    // Sudopera u slepom ugaonom korpusu: ugao dobija sudoperu (bez police, rasponke vertikalno), dosadašnja sudopera postaje korpus sa vratima
    function sudoperaUUglu(plan, zi, ei, da) {
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const zidovi = p.rucniRaspored.zidovi, e = zidovi[zi].donjiRed[ei];
        if (da) { zidovi.flatMap(z => z.donjiRed).filter(x => x !== e && x.hasSink).forEach(x => promeniVrstu(zidovi, x, "vrata")); Object.assign(e, { hasSink: true, shelfCount: 0 }); poruka("🚰 Sudopera je u ugaonom korpusu – bivša sudopera je sada korpus sa vratima (možeš da ga promeniš, npr. u mašinu za sudove)."); }
        else Object.assign(e, { hasSink: false, shelfCount: 1 });
        sacuvaj(); preracunaj();
    }
    // Sudopera i visoki (ostava): 1 ili 2 vrata po izboru (pamti se u ručnom rasporedu)
    function brojVrata(plan, zi, ei, n) {
        p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan);
        const e = p.rucniRaspored.zidovi[zi].donjiRed[ei];
        if (e.hasSink) promeniVrstu(p.rucniRaspored.zidovi, e, "sudopera", n); else Object.assign(e, { frontCount: n, rucnoVrata: true });
        sacuvaj(); preracunaj();
    }
    // Širina boksa (ručno): o.boksSirine = { "A:0": 60 } – zid + redni broj boksa; razliku preuzima susedni boks
    function sirinaBoksa(plan, k, g, cm) {
        if (!urediBokseve(plan, k, g, "sirina", cm)) { poruka(`Nije moguće: susedni boks bi bio uži od ${BOKS_MIN * 10}mm ili širi od ${BOKS_MAX * 10}mm, ili boks nema suseda.`); preracunaj(); }
    }

    // podela, spajanje i širine bokseva: po.boksRed = { A: [[60, 60], [80]] } (zid → nizovi širina); ukupna dužina reda ostaje ista
    function urediBokseve(plan, k, g, sta, v) {
        const z = plan.zidovi.find(x => x.kljuc === k), novi = izmeniBokseve(boksRedZida(z), g.bi, sta, v); if (!novi) return false;
        po.boksRed = { ...(po.boksRed || {}), [k]: novi };
        po.boksSirine = Object.fromEntries(Object.entries(po.boksSirine || {}).filter(([x]) => !x.startsWith(k + ":")));
        sacuvaj(); preracunaj();
        const gr = preracunaj.zadnji.plan.zidovi.find(x => x.kljuc === k).gornjiRed, ni = gr.findIndex(x => x.boks && x.x <= g.x + 0.5 && x.x + x.sirina > g.x + 0.5);   // izbor ostaje na istom mestu
        preracunaj.izabranGornji = ni >= 0 ? k + ":" + ni : null; preracunaj(); return true;
    }
    // Ctrl + klik na boks: označi ga crveno (ponovni klik skida oznaku); posle se označeni spajaju ili spajaju pa dele na 2 / 3 / 4 jednaka
    function oznaciBoks(zid, i, ev) {
        if (!(ev && (ev.ctrlKey || ev.metaKey)) && !(preracunaj.boksevi || []).length) return false;   // bez Ctrl (telefon): kad je već neki boks označen, dodir na boks ga označi
        const plan = planProjekta(p), z = plan.zidovi.find(x => x.kljuc === zid), g = z && z.gornjiRed[i];
        if (!g || !g.boks) return false;
        let l = preracunaj.boksevi || [];
        if (!l.length && preracunaj.izabranGornji) { const [k0, i0] = preracunaj.izabranGornji.split(":"), z0 = plan.zidovi.find(x => x.kljuc === k0), g0 = z0 && z0.gornjiRed[+i0]; if (g0 && g0.boks) l = [preracunaj.izabranGornji]; }
        const kl = zid + ":" + i; l = l.includes(kl) ? l.filter(x => x !== kl) : [...l, kl];
        if (l.some(x => x.split(":")[0] !== zid)) { poruka("🔗 Spajaju se samo boksevi na istom zidu."); l = [kl]; }
        preracunaj.boksevi = l; preracunaj.izabranGornji = null; preracunaj.izabran = null; preracunaj(); return true;
    }
    function trakaBokseva(plan) {
        const k = preracunaj.boksevi[0].split(":")[0], z = plan.zidovi.find(x => x.kljuc === k);
        const gs = preracunaj.boksevi.map(x => z && z.gornjiRed[+x.split(":")[1]]).filter(g => g && g.boks).sort((a, b) => a.x - b.x);
        const uk = Math.round(gs.reduce((a, g) => a + g.sirina, 0) * 10) / 10;
        const otkazi = h("button", { onclick: () => { preracunaj.boksevi = []; preracunaj(); } }, "✕ Otkaži");
        const okvir = (...deca) => h("div", { class: "editor-korpusa" }, h("div", {}, h("b", {}, `🔗 Označeno bokseva: ${gs.length}`), h("span", { class: "sitno" }, ` · ukupno ${mmTxt(uk)}`)), ...deca);
        if (gs.length < 2) return okvir(h("p", { class: "sitno", style: "margin:0" }, "Kliknite (ili dodirnite na telefonu) još jedan boks pored ovog – ponovni klik skida oznaku."), otkazi);
        const bi = gs.map(g => g.bi);
        const uzX = gs.every((g, j) => !j || Math.abs(gs[j - 1].x + gs[j - 1].sirina - g.x) < 0.5);   // jedan do drugog po položaju (i boks iznad prozora)
        if (uzX && !bi.every((b, j) => b != null && (!j || b === bi[j - 1] + 1))) {
            const stare = [...new Set(gs.map(g => g.boksSpojen).filter(Boolean))], kljucevi = [...new Set(gs.flatMap(g => g.boksSpojen ? g.boksSpojen.split("#")[0].split("|") : [kljucBoksa(g)]))];
            const ukSvi = Math.round((gs.filter(g => !g.boksSpojen).reduce((a, g) => a + g.sirina, 0) + z.gornjiRed.filter(g => g.boks && stare.includes(g.boksSpojen)).reduce((a, g) => a + g.sirina, 0)) * 10) / 10;   // već spojena grupa ulazi cela
            const spojiSve = n => { po.boksSpoj = [...(po.boksSpoj || []).filter(q => !stare.includes(q)), kljucevi.join("|") + (n > 1 ? "#" + n : "")];
                preracunaj.boksevi = []; sacuvaj(); preracunaj(); poruka(n === 1 ? `🔗 Spojeno u jedan boks ${mmTxt(ukSvi)}.` : `🔗 Spojeno i podeljeno na ${n} × ${mmTxt(ukSvi / n)}.`); };
            const moze = [1, 2, 3, 4].filter(n => ukSvi / n >= BOKS_MIN - 0.05);
            return okvir(h("div", { class: "korpusi-izbor" }, ...moze.map(n => h("button", { class: "korpus-izbor", onclick: () => spojiSve(n) }, ilu("boksDelovi", n), h("span", {}, n === 1 ? `Spoji u 1 (${mmTxt(ukSvi)})` : `Spoji → ${n} × ${mmTxt(ukSvi / n)}`)))),
                h("p", { class: "sitno", style: "margin:0" }, "Uključen je i boks iznad prozora; „✂ Razdvoji spojene bokseve“ ih vraća."), otkazi);
        }
        if (!bi.every((b, j) => b != null && (!j || b === bi[j - 1] + 1))) return okvir(h("p", { class: "sitno", style: "margin:0" }, "⚠ Boksevi nisu jedan do drugog. Kliknite i bokseve između njih. Boksevi iznad prozora se ovde ne spajaju."), otkazi);
        const red = boksRedZida(z), moze = [1, 2, 3, 4].filter(n => izmeniBokseve(red, bi[0], "opseg", { do: bi[bi.length - 1], n }));
        if (!moze.length) return okvir(h("p", { class: "sitno", style: "margin:0" }, `⚠ Ne može: boks bi bio širi od ${BOKS_MAX * 10}mm ili uži od ${BOKS_MIN * 10}mm, ili boksevi nisu u istom nizu.`), otkazi);
        const spoji = n => { const novi = izmeniBokseve(boksRedZida(z), bi[0], "opseg", { do: bi[bi.length - 1], n }); if (!novi) return;
            po.boksRed = { ...(po.boksRed || {}), [k]: novi }; po.boksSirine = Object.fromEntries(Object.entries(po.boksSirine || {}).filter(([x]) => !x.startsWith(k + ":")));
            preracunaj.boksevi = []; sacuvaj(); preracunaj(); poruka(n === 1 ? `🔗 Spojeno u jedan boks ${mmTxt(uk)}.` : `🔗 Spojeno i podeljeno na ${n} × ${mmTxt(uk / n)}.`); };
        return okvir(h("div", { class: "korpusi-izbor" }, ...moze.map(n => h("button", { class: "korpus-izbor", onclick: () => spoji(n) }, ilu("boksDelovi", n), h("span", {}, n === 1 ? `Spoji u 1 (${mmTxt(uk)})` : `Spoji → ${n} × ${mmTxt(uk / n)}`)))), otkazi);
    }
    const imaRucnihBokseva = k => !!(po.boksRed || {})[k] || [po.boksSirine, po.boksProzorDelova].some(o => Object.keys(o || {}).some(x => x.startsWith(k + ":")));
    // visine celih redova (cm): radna i dno visećih od poda; gornja ivica bokseva ostaje gde je bila – viseći i boksevi dele isti prostor
    const uMere = (k, cm) => { if (p.mere && p.mere.potvrdjeno) p.mere[k] = cm; };   // da ostane i posle ponovne potvrde mera
    function visinaReda(sta, cm) {
        const r = x => Math.round(x * 10) / 10, radna = r(STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina), dno = r(radna + STANDARD.razmak), gv = STANDARD.gornjiVisina, bv = STANDARD.boksVisina, boks = STANDARD.boksevi;
        const pv = STANDARD.povisenje || 0;   // gola lajsna preko mašine: upisana visina je bez povišenja
        if (sta === "radna") { if (cm - pv < 80 || cm - pv > 100) return `Radna ploča: od ${mmTxt(80 + pv)} do ${mmTxt(100 + pv)}`; if (dno - cm < 30 || dno - cm > 100) return "Između radne ploče i visećih mora da ostane 300–1000mm"; po.radnaVisina = r(cm - pv); po.radnaVisinaRucno = true; uMere("radnaVisina", po.radnaVisina); po.razmak = r(dno - cm); po.razmakRucno = true; }
        else if (sta === "dno") { const raz = r(cm - radna); if (raz < 30 || raz > 100) return `Dno visećih: od ${mmTxt(radna + 30)} do ${mmTxt(radna + 100)}`; if (boks && gv - (cm - dno) < 30) return "Viseći bi bili niži od 300mm"; po.radnaVisina = r(radna - pv); po.radnaVisinaRucno = true; po.razmak = raz; po.razmakRucno = true; if (boks) po.boksVisina = bv; else if (po.gornjiVisina !== "plafon") po.gornjiVisina = gv; }
        else if (sta === "viseci") { if (boks) { if (cm < 30 || gv + bv - cm < 15) return `Viseći: od 300 do ${mmTxt(gv + bv - 15)} (boks najmanje 150mm)`; po.boksVisina = r(gv + bv - cm); uMere("boksVisina", po.boksVisina); } else { const max = p.visina > 0 ? r(p.visina - 1 - 1.8 - dno) : 130; if (cm < 40 || cm > Math.min(130, max)) return `Viseći: od 400 do ${mmTxt(Math.min(130, max))}`; po.gornjiVisina = cm; uMere("gornjiVisina", cm); } }
        else if (sta === "boks") { if (cm < 15 || gv + bv - cm < 30) return `Boksevi: od 150 do ${mmTxt(gv + bv - 30)} (viseći najmanje 300mm)`; po.boksVisina = cm; uMere("boksVisina", cm); }
        return null;
    }
    // 📐 Visine: svi zidovi spreda sa linijama donje i gornje ivice; korpus u zoni prozora je crven (dozvoljeno)
    function karticaVisina() {
        const el = h("div", { class: "visine" });
        const crtaj = () => {
            const plan = preracunaj.zadnji.plan, r = x => Math.round(x * 10) / 10, radna = r(STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina), dno = r(radna + STANDARD.razmak);
            const stavi = (sta, cm) => { const greska = visinaReda(sta, r(cm)); if (greska) poruka(greska); else { sacuvaj(); preracunaj(); } crtaj(); };
            const red = (sta, naziv, cm, boja, slika) => h("div", { class: "visina-red" }, ilu(slika, Math.round(cm * 10) / 10) || null, h("span", { class: "visina-ime", style: `border-left:4px solid ${boja}` }, naziv),
                h("button", { title: "10 mm manje", onclick: () => stavi(sta, cm - 1) }, "−"), h("input", { type: "number", inputmode: "numeric", step: 1, value: Math.round(cm * 10), "aria-label": naziv, onchange: ev => stavi(sta, Number(ev.target.value) / 10) }), h("button", { title: "10 mm više", onclick: () => stavi(sta, cm + 1) }, "+"));
            const gornji = po.gornji !== false, donjeR = ((p.rucniRaspored || {}).zidovi || []).flatMap(z => z.donjiRed).filter(e => e.visinaRucna), gornjeR = Object.values(po.gornjiMere || {}).filter(q => q.visina);
            el.replaceChildren(...bez(
                h("div", { class: "visina-polja" }, ...bez(red("radna", "Radna ploča od poda", radna, "#2f7d32", "radnaVisina"), gornji ? red("dno", "Dno visećih od poda", dno, "#1f5fa8", "razmak") : null,
                    gornji ? red("viseci", "Visina visećih (svi)", STANDARD.gornjiVisina, "#1f5fa8", "gornjiVisina") : null, STANDARD.boksevi ? red("boks", "Visina bokseva (svi)", STANDARD.boksVisina, "#b25a00", "boksVisina") : null)),
                h("p", { class: "sitno", style: "margin:4px 0" }, (STANDARD.boksevi ? "Gornja ivica bokseva ostaje na istom mestu: kad su viseći niži, boksevi su viši, i obrnuto. " : "") + "Jedan korpus: dodirnite ga na nacrtu spreda i upišite visinu."),
                upozorenjeProzora(plan),
                donjeR.length || gornjeR.length ? h("button", { onclick: () => { donjeR.forEach(e => delete e.visinaRucna); gornjeR.forEach(q => delete q.visina); sacuvaj(); preracunaj(); crtaj(); } }, `↺ Svi u istoj visini (${donjeR.length + gornjeR.length} pojedinačno promenjeno)`) : null,
                h("div", { class: "visina-zidovi" }, ...plan.zidovi.map(z => h("div", {}, h("div", { class: "crtez" }, crtajSpreda({ ...plan, zidovi: [z] }, m.front, m.gornji, { radna: m.radna, deko: m.deko, dekoGornji: m.dekoGornji, obloga: m.obloga, linije: true, preklapanje: true })), plan.zidovi.length > 1 ? h("div", { class: "sitno", style: "text-align:center" }, z.naziv) : null)))));   // po jedan crtež za svaki zid
        };
        crtaj(); return el;
    }
    function vratiBokseve(k) { po.boksRed = { ...(po.boksRed || {}) }; delete po.boksRed[k]; po.boksProzorDelova = Object.fromEntries(Object.entries(po.boksProzorDelova || {}).filter(([x]) => !x.startsWith(k + ":"))); po.boksSirine = Object.fromEntries(Object.entries(po.boksSirine || {}).filter(([x]) => !x.startsWith(k + ":"))); preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); poruka("Boksevi ponovo prate širine visećih."); }
    const izborSirineBoksa = (plan, k, g) => h("select", { onchange: ev => sirinaBoksa(plan, k, g, Number(ev.target.value)) },
        ...[...new Set([30, 40, 45, 50, 60, 70, 80, 90, 100, 110, 120, g.sirina])].filter(w => w >= BOKS_MIN && w <= BOKS_MAX || w === g.sirina).sort((a, b) => a - b).map(w => h("option", { value: w, selected: w === g.sirina }, mmTxt(w))));
    // Gornji element: 1 ili 2 vrata (pamti se po položaju)
    // Šta je na mestu visećeg: korpus sa vratima, otvorena polica, staklena vrata ili prazno mesto (po.zamenaGornjih, ključ zid:položaj)
    function izborZamene(k, kljuc, sada) {
        const postavi = v => { po.zamenaGornjih = { ...(po.zamenaGornjih || {}) }; if (v === "vrata") delete po.zamenaGornjih[kljuc]; else po.zamenaGornjih[kljuc] = v;
            if (v === "aspirator") po.gornjiSirine = { ...(po.gornjiSirine || {}), [kljuc]: 60 };   // korpus za aspirator je uvek 600 mm; razliku preuzima susedni viseći (pravilo korisnika)
            sacuvaj(); preracunaj();
            const zz = preracunaj.zadnji.plan.zidovi.find(x => x.kljuc === k), x0 = Number(kljuc.split(":")[1]), np = (zz.praznaGornja || []).findIndex(q => q.x0 === x0), ng = zz.gornjiRed.findIndex(q => q.x0 === x0 && menjaSirinuGornjeg(q));
            preracunaj.izabranGornji = np >= 0 ? k + ":P" + np : ng >= 0 ? k + ":" + ng : null; preracunaj(); };   // izbor ostaje na istom mestu
        return h("div", { class: "korpusi-izbor" }, ...[["vrata", "Sa vratima"], ["staklo", "Staklena vrata"], ["polica", "Otvorena polica"], ["aspirator", "Za aspirator"], ["prazno", "Prazno mesto"]].map(([v, t]) =>
            h("button", { class: "korpus-izbor" + (sada === v ? " aktivan" : ""), onclick: () => postavi(v) }, ilu("zamenaGornjeg", v), h("span", {}, t))));
    }
    // ===== Traka komandi: ista u svim editorima rasporeda (donji, viseći, boks), istim redom, uvek ponuđena (izbor korisnika 21.12.) =====
    // Svaka komanda: { fn, napomena }. Pravila su samo napomena – izmena se uradi bez obzira; fn null = ovde nema dejstva, klik kaže zašto.
    function trakaKomandi(c, zatvori) {
        const dug = (tekst, x, attrs = {}) => h("button", { ...attrs, title: (x && x.napomena) || tekst, onclick: () => {
            if (x && x.fn) x.fn();
            if (x && x.napomena) poruka((x.fn ? "⚠ Napomena: " : "ℹ ") + x.napomena + (x.fn ? " Urađeno po tvom izboru." : "")); } }, tekst);
        return h("div", { class: "red traka-komandi" },
            dug("◀ Pomeri levo", c.pomeriL), dug("Pomeri desno ▶", c.pomeriD),
            dug("🔗 Spoji levo", c.spojiL), dug("Spoji desno 🔗", c.spojiD),
            dug("✂ Podeli na 2", c.podeli2), dug("✂ Podeli na 3", c.podeli3), dug("✂ Razdvoji", c.razdvoji),
            h("button", { onclick: zatvori }, "✓ Gotovo"), dug("🗑 Ukloni", c.ukloni, { class: "opasno" }));
    }
    const fiksniGornji = g => g.ugao ? "Ugaoni viseći ima svoju meru (slepi ugao)." : g.aspirator ? "Korpus za aspirator je 600 mm." : g.iznadFrizidera ? "Korpus iznad frižidera ide po frižideru."
        : g.iznadProzora ? "Korpus iznad prozora ide po prozoru." : g.stub ? "Plitak viseći ispred stuba ide po stubu." : null;
    // viseći: pomeri / dodaj nemaju dejstva (prate donje); spoji, podeli, razdvoji i ukloni rade uvek, pravila su napomena
    function komandeGornjeg(plan, k, i, g, kljuc) {
        const z = plan.zidovi.find(x => x.kljuc === k), sus = smer => z.gornjiRed.findIndex(q => !q.deko && !q.boks && (smer < 0 ? Math.abs(q.x + q.sirina - g.x) < 0.5 : Math.abs(g.x + g.sirina - q.x) < 0.5));
        const iL = sus(-1), iD = sus(1), prati = { fn: null, napomena: "Viseći prate donje korpuse – pomeri ili dodaj donji korpus ispod, viseći ga prate." };
        const spoj = (j, levo) => j < 0 ? { fn: null, napomena: `${levo ? "Levo" : "Desno"} nema visećeg uz ovaj.` } : { fn: () => spojiGornje(plan, k + ":" + (levo ? j : i), k + ":" + (levo ? i : j)),
            napomena: fiksniGornji(g) || fiksniGornji(z.gornjiRed[j]) || (g.sirina + z.gornjiRed[j].sirina > GORNJI_MAX + 0.05 ? `Spojeni viseći je širi od ${GORNJI_MAX * 10} mm.` : null) };
        const pod = n => ({ fn: () => podeliGornji(k, kljuc, n), napomena: fiksniGornji(g) || (g.sirina / n < GORNJI_MIN - 0.05 ? `Delovi su uži od ${GORNJI_MIN * 10} mm (${mmTxt(g.sirina / n)}).` : null) });
        const parovi = (po.gornjiSpoj || []).filter(q => q.split("|")[0] === kljuc), kPod = k + ":" + String(g.x0 ?? Math.round(g.x)).split("_")[0];
        const razdvoji = parovi.length ? { fn: () => { po.gornjiSpoj = po.gornjiSpoj.filter(q => !parovi.includes(q)); preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); poruka("✂ Viseći je razdvojen."); } }
            : (po.gornjiPodela || {})[kPod] ? { fn: () => { const { [kPod]: _, ...ost } = po.gornjiPodela; po.gornjiPodela = ost; preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); poruka("✂ Podeljeni viseći je ponovo jedan."); } }
            : { fn: null, napomena: "Ovaj viseći nije nastao spajanjem ni podelom." };
        const ukloni = g.ugao ? (() => { const zi = plan.zidovi.findIndex(x => x.kljuc === k), s = plan.zidovi[g.slepoDesno === false ? zi - 1 : zi + 1], par = s ? (g.slepoDesno === false ? s.kljuc + "|" + k : k + "|" + s.kljuc) : null;
                return { fn: () => { if (par) po.bezUgaonogGornjeg = [...new Set([...(po.bezUgaonogGornjeg || []), par])]; else po.zamenaGornjih = { ...(po.zamenaGornjih || {}), [kljuc]: "prazno" }; preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); poruka(par ? `🗑 Ugaoni viseći uklonjen – ${s.naziv.toLowerCase()} viseći ide do ugla.` : "🗑 Viseći uklonjen."); } }; })()
            : { fn: () => { po.zamenaGornjih = { ...(po.zamenaGornjih || {}), [kljuc]: "prazno" }; preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); poruka("🗑 Viseći uklonjen – na njegovom mestu je prazno mesto (dodirni ga da vratiš korpus)."); },
                napomena: fiksniGornji(g) };
        return { pomeriL: prati, pomeriD: prati, dodajL: prati, dodajD: prati, spojiL: spoj(iL, true), spojiD: spoj(iD, false), podeli2: pod(2), podeli3: pod(3), razdvoji, ukloni };
    }
    // boks: pomeri / dodaj nemaju dejstva (prate viseće); spoji, podeli, razdvoji i ukloni rade uvek
    function komandeBoksa(plan, k, g) {
        const z = plan.zidovi.find(x => x.kljuc === k), sus = smer => z.gornjiRed.find(q => q.boks && (smer < 0 ? Math.abs(q.x + q.sirina - g.x) < 0.5 : Math.abs(g.x + g.sirina - q.x) < 0.5));
        const prati = { fn: null, napomena: "Boksevi prate viseće ispod – za drugi raspored bokseva koristi spoji / podeli." };
        const grupa = gs => { const stare = [...new Set(gs.map(q => q.boksSpojen).filter(Boolean))], kl = [...new Set(gs.flatMap(q => q.boksSpojen ? q.boksSpojen.split("#")[0].split("|") : [kljucBoksa(q)]))];
            po.boksSpoj = [...(po.boksSpoj || []).filter(q => !stare.includes(q)), kl.join("|")]; };
        const spoj = levo => { const s = sus(levo ? -1 : 1); if (!s) return { fn: null, napomena: `${levo ? "Levo" : "Desno"} nema boksa uz ovaj.` };
            const [a, b] = levo ? [s, g] : [g, s], uk = a.sirina + b.sirina;
            return { fn: () => { if (a.bi != null && b.bi === a.bi + 1 && !a.boksSpojen && !b.boksSpojen && urediBokseve(plan, k, a, "spoji")) { poruka("🔗 Boksevi spojeni u jedan."); return; }
                grupa([a, b]); preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); poruka(`🔗 Spojeno u jedan boks ${mmTxt(uk)}.`); },
                napomena: uk > BOKS_MAX + 0.05 ? `Spojeni boks je širi od ${BOKS_MAX * 10} mm.` : null }; };
        const pod = n => ({ fn: () => {
                if (g.boksSpojen) { po.boksSpoj = (po.boksSpoj || []).map(q => q === g.boksSpojen ? q.split("#")[0] + (n > 1 ? "#" + n : "") : q); sacuvaj(); preracunaj(); }
                else if (g.bi != null) urediBokseve(plan, k, g, "podeli", n);
                else if (g.prozorKljuc) { po.boksProzorDelova = { ...(po.boksProzorDelova || {}), [g.prozorKljuc]: n }; sacuvaj(); preracunaj(); }
                preracunaj.izabranGornji = null; preracunaj(); poruka(`✂ Podeljeno na ${n} jednaka.`); },
            napomena: g.boksSpojen ? null : (g.sirina / n < BOKS_MIN - 0.05 ? `Delovi su uži od ${BOKS_MIN * 10} mm (${mmTxt(g.sirina / n)}).` : null) });
        const razdvoji = g.boksSpojen ? { fn: () => { po.boksSpoj = (po.boksSpoj || []).filter(q => q !== g.boksSpojen); preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); poruka("✂ Boksevi ponovo odvojeni."); } }
            : g.bi != null && imaRucnihBokseva(k) ? { fn: () => vratiBokseve(k), napomena: "Svi boksevi na ovom zidu se vraćaju na širine visećih ispod." }
            : g.prozorKljuc && (po.boksProzorDelova || {})[g.prozorKljuc] ? { fn: () => { const { [g.prozorKljuc]: _, ...ost } = po.boksProzorDelova; po.boksProzorDelova = ost; preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); }, napomena: "Boksevi iznad prozora se vraćaju na podelu koju program sam predloži." }
            : { fn: null, napomena: "Ovaj boks nije nastao spajanjem ni podelom." };
        const ukloni = { fn: () => { po.boksUkloni = [...new Set([...(po.boksUkloni || []), kljucBoksa(g)])]; preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); poruka("🗑 Boks uklonjen. Vraćanje: dodirni boks pored i „↺ Vrati uklonjene bokseve“."); } };
        return { pomeriL: prati, pomeriD: prati, dodajL: prati, dodajD: prati, spojiL: spoj(true), spojiD: spoj(false), podeli2: pod(2), podeli3: pod(3), razdvoji, ukloni };
    }
    function editorGornjeg(plan) {
        const [k, i] = preracunaj.izabranGornji.split(":"), z = plan.zidovi.find(x => x.kljuc === k), g = z && z.gornjiRed[+i];
        const praznina = z && i[0] === "P" ? (z.praznaGornja || [])[+i.slice(1)] : null;
        if (praznina) return h("div", { class: "editor-korpusa" }, h("div", {}, h("b", {}, `Prazno mesto ${mmTxt(praznina.sirina)}`), h("span", { class: "sitno" }, " · susedni korpusi imaju završnu masku")),
            izborZamene(k, k + ":" + praznina.x0, "prazno"), h("div", { class: "red" }, h("button", { onclick: () => { preracunaj.izabranGornji = null; preracunaj(); } }, "✓ Gotovo")));
        if (!g) return null;
        const zatvoriG = () => { preracunaj.izabranGornji = null; preracunaj(); };
        if (g.boks) return h("div", { class: "editor-korpusa" },
            trakaKomandi(komandeBoksa(plan, k, g), zatvoriG),
            h("div", {}, h("b", {}, `Boks ${mmTxt(g.sirina)}`), h("span", { class: "sitno" }, g.crevo ? ` · plići ${mmTxt(g.crevo)} (crevo iza)` : " · klapna nagore")),
            (po.boksUkloni || []).some(q => q.startsWith(k + ":")) ? h("div", { class: "red" }, h("button", { onclick: () => { po.boksUkloni = po.boksUkloni.filter(q => !q.startsWith(k + ":")); zatvoriG(); sacuvaj(); preracunaj(); poruka("↺ Uklonjeni boksevi su vraćeni."); } }, "↺ Vrati uklonjene bokseve")) : null,
            h("div", { class: "cipovi" }, h("button", { class: "cip", title: "Označi ovaj boks, pa dodirni (ili Ctrl + klik) susedne – spoji ih ili spoji pa podeli na 2 / 3 / 4", onclick: () => { preracunaj.boksevi = [preracunaj.izabranGornji]; preracunaj.izabranGornji = null; preracunaj(); } }, ilu("boksDelovi", 2), "🔗 Označi više bokseva (spoji / podeli)")),
            g.bi == null ? (() => {                                              // boks iznad prozora: širina je zadata prozorom, deli se na jednake delove
                const moze = [1, 2, 3].filter(n => g.prozorSirina / n >= BOKS_MIN && g.prozorSirina / n <= BOKS_MAX);
                return g.prozorKljuc && moze.length > 1 ? h("div", {}, h("span", { class: "sitno" }, `Iznad prozora (${mmTxt(g.prozorSirina)}) podeli na:`), h("div", { class: "korpusi-izbor" }, ...moze.map(n =>
                    h("button", { class: "korpus-izbor" + (g.prozorDelova === n ? " aktivan" : ""), onclick: () => { po.boksProzorDelova = { ...(po.boksProzorDelova || {}), [g.prozorKljuc]: n }; preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); } }, ilu("boksDelovi", n), h("span", {}, n === 1 ? "1 boks" : `${n} × ${mmTxt(g.prozorSirina / n)}`)))))
                    : h("p", { class: "sitno", style: "margin:0" }, g.boksSpojen ? "Spojeni boks: širina je zbir spojenih bokseva." : "Širina ovog boksa ide po prozoru."); })()
            : (() => {                                                            // podela na 1, 2 ili 3 dela, ceo red ili samo ovaj boks
                const red = boksRedZida(z), niz = (() => { let i = g.bi; return red.find(n => i < n.length || ((i -= n.length), false)) || []; })(), uk = niz.reduce((a, b) => a + b, 0), jednako = niz.every(w => Math.abs(w - niz[0]) < 0.2);
                const ceo = [1, 2, 3, 4, 5, 6].filter(n => izmeniBokseve(red, g.bi, "jednako", n)), jedan = [2, 3].filter(n => izmeniBokseve(red, g.bi, "podeli", n)), spoji = izmeniBokseve(red, g.bi, "spoji");
                return h("div", {}, ...bez(
                    ceo.length ? h("span", { class: "sitno" }, `Ceo red (${mmTxt(uk)}) na jednake delove:`) : null,
                    ceo.length ? h("div", { class: "korpusi-izbor" }, ...ceo.map(n => h("button", { class: "korpus-izbor" + (niz.length === n && jednako ? " aktivan" : ""), onclick: () => urediBokseve(plan, k, g, "jednako", n) }, ilu("boksDelovi", n), h("span", {}, n === 1 ? "1 boks" : `${n} × ${mmTxt(uk / n)}`)))) : null,
                    null)); })(),
            h("div", { class: "red" }, g.bi == null ? null : poljeMm("Širina boksa (mm)", g.sirina, BOKS_MIN * 10, BOKS_MAX * 10, cm => sirinaBoksa(plan, k, g, cm)),
                poljeMm("Visina svih bokseva (mm)", STANDARD.boksVisina, 150, 1000, cm => { const gr = visinaReda("boks", cm); if (gr) poruka(gr); else sacuvaj(); preracunaj(); }),
                imaRucnihBokseva(k) ? h("button", { onclick: () => vratiBokseve(k), title: "Svi boksevi na ovom zidu ponovo iste širine kao viseći ispod" }, "↺ Kao viseći") : null),
            h("p", { class: "sitno", style: "margin:0" }, "Razliku u širini preuzima susedni boks – red ostaje iste dužine. Kad se menja visina, gornja ivica bokseva ostaje gde je, a viseći se prilagode."));
        const kljuc = k + ":" + (g.x0 ?? Math.round(g.x));
        const postavi = n => { po.vrataGornjih = { ...(po.vrataGornjih || {}), [kljuc]: n }; preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); };
        // širina gornjeg (ručno): razliku preuzima susedni gornji; ključ ostaje isti i posle izmene (izbor ostaje na istom korpusu)
        const imaRucnih = Object.keys(po.gornjiSirine || {}).some(x => x.startsWith(k + ":"));
        const sirinaGornjeg = cm => {
            po.gornjiSirine = { ...(po.gornjiSirine || {}), [kljuc]: cm }; sacuvaj(); preracunaj();
            const novi = ((preracunaj.zadnji && preracunaj.zadnji.plan) || plan).zidovi.find(x => x.kljuc === k)?.gornjiRed.find(x => (x.x0 ?? Math.round(x.x)) === (g.x0 ?? Math.round(g.x)) && menjaSirinuGornjeg(x));
        };
        const vratiGornje = () => { po.gornjiSirine = Object.fromEntries(Object.entries(po.gornjiSirine || {}).filter(([x]) => !x.startsWith(k + ":"))); preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); poruka("Gornji korpusi ponovo prate širine donjih."); };
        return h("div", { class: "editor-korpusa" },
            trakaKomandi(komandeGornjeg(plan, k, +i, g, kljuc), zatvoriG),
            h("div", {}, h("b", {}, `Gornji element ${mmTxt(g.sirina)}`), h("span", { class: "sitno" }, g.aspirator ? " · za aspirator" : ` · police: ${g.shelfCount} (u ⚙ Raspored za sve gornje)`)),
            menjaSirinuGornjeg(g) || g.aspZamena ? izborZamene(k, kljuc, g.aspZamena ? "aspirator" : g.otvoren ? "polica" : g.staklo ? "staklo" : "vrata") : null,
            !g.deko ? h("div", { class: "red" },   // širina za svaki viseći (i aspirator, ugao, iznad frižidera) – prihvata se bez obzira (izbor korisnika 21.12.)
                poljeMm("Širina gornjeg (mm)", g.sirina, 1, 99999, cm => { if (cm < GORNJI_MIN || cm > GORNJI_MAX || !menjaSirinuGornjeg(g)) poruka("⚠ Napomena: ovaj viseći obično ima svoju meru – urađeno po tvom izboru."); sirinaGornjeg(cm); }),
                imaRucnih ? h("button", { onclick: vratiGornje, title: "Svi gornji na ovom zidu ponovo iste širine kao donji" }, "↺ Kao donji") : null,
                h("div", { class: "cipovi", style: "flex:1 1 100%;margin:0" }, h("span", { class: "sitno" }, "Razliku u širini uzima:"),   // izbor za viseće (pamti se posebno od donjih)
                    ...[["L", "◀ levi sused"], ["D", "desni sused ▶"]].map(([v, t]) => h("button", { class: "cip" + ((po.smerGornjih || "D") === v ? " aktivan" : ""), onclick: () => { po.smerGornjih = v; sacuvaj(); preracunaj(); } }, t))))
                : h("p", { class: "sitno", style: "margin:0" }, g.aspirator ? "Širina: korpus za aspirator je 600mm (uz visoki element iste širine kao korpus ploče)." : g.ugao ? "Širina: ugaoni gornji je fiksan." : "Širina ovog gornjeg ide po frižideru / prozoru."),
            h("p", { class: "sitno", style: "margin:0" }, menjaSirinuGornjeg(g) ? "Razliku preuzima susedni gornji (desni, pa levi) – red ostaje iste dužine." : null),
            (po.bezUgaonogGornjeg || []).some(q => q.split("|").includes(k)) ? h("div", { class: "red" }, h("button", { title: "Ugaoni viseći se vraća, susedni viseći ponovo staje kod njega", onclick: () => { po.bezUgaonogGornjeg = po.bezUgaonogGornjeg.filter(q => !q.split("|").includes(k)); preracunaj.izabranGornji = null; sacuvaj(); preracunaj(); poruka("↺ Ugaoni viseći vraćen."); } }, "↺ Vrati ugaoni viseći")) : null,
            g.otvoren ? null :
            g.ugao ? h("p", { class: "opis", style: "margin:0" }, "Ugaoni element ima jedna vrata.") :
            h("div", { class: "red" },
                h("button", { class: "cip" + (g.frontCount === 1 ? " aktivan" : ""), onclick: () => postavi(1) }, "1 vrata"),
                h("button", { class: "cip" + (g.frontCount === 2 ? " aktivan" : ""), onclick: () => postavi(2) }, "2 vrata")),
            g.deko ? null : h("div", { class: "red" },
                poljeMm("Visina (mm)", g.visina, 200, 1400, cm => meraGornjeg(kljuc, "visina", cm)),
                poljeMm("Dubina bez fronta (mm)", g.dubina, 200, 600, cm => meraGornjeg(kljuc, "dubina", cm))),
            izgledElementa(k, "g", g));
    }
    function meraGornjeg(kljuc, mera, cm) {
        samoIliRed(mera === "visina" ? "Visina gornjeg" : "Dubina gornjeg",
            () => { po.gornjiMere = { ...(po.gornjiMere || {}), [kljuc]: { ...((po.gornjiMere || {})[kljuc] || {}), [mera]: cm } }; sacuvaj(); preracunaj(); },
            () => { if (mera === "visina") { const gr = visinaReda("viseci", cm); if (gr) { poruka(gr); preracunaj(); return; } } else { po.gornjiDubina = cm; po.gornjiDubinaRucno = true; }   // svi viseći: gornja ivica bokseva ostaje, boksevi popune ostatak
                    Object.values(po.gornjiMere || {}).forEach(m => delete m[mera]); sacuvaj(); preracunaj(); });
    }
    // Dezen i pravac dezena izabranog elementa (samo dezeni izabrani za ovu kuhinju); pravac korpusa: bočne, dno, vrh, police, rasponke
    function izgledElementa(zid, red, e) {
        const iz = po.izgled || {}, kl = kljucIzgleda(zid, red, e), v = iz[kl] || {};
        const isti = (a, b) => a && b && a.s === b.s && a.m === b.m;
        const podr = e.deko ? (red === "g" || e.gornjiDeko ? m.dekoGornji : m.deko) : red === "g" && m.gornji && !e.uStubu ? m.gornji : m.front;
        const lice = e.dezenLica || podr, izbor = [m.front, m.gornji, m.obloga].filter((d, i, a) => d && a.findIndex(x => isti(x, d)) === i);
        const postavi = (pol, val) => { const n = { ...v }; if (val == null) delete n[pol]; else n[pol] = val; po.izgled = { ...iz }; if (Object.keys(n).length) po.izgled[kl] = n; else delete po.izgled[kl]; sacuvaj(); preracunaj(); };
        const cipP = (pol, val, t, akt, klik) => h("button", { class: "cip" + (akt ? " aktivan" : ""), onclick: klik || (() => postavi(pol, val === "v" ? null : val)) }, t);
        const pl = v.pravacLica || "v", pk = v.pravacKorpusa || "v";
        const bezDezena = d => () => poruka(`${d.s} je uni boja (Grain 0) – nema dezen, pa pravac nema efekta na krojnu listu.`);
        return h("div", { class: "editor-izgled" },
            izbor.length > 1 ? h("div", { class: "cipovi" }, h("span", { class: "sitno" }, e.deko ? "Dezen maske:" : "Dezen fronta:"),
                ...izbor.map(d => h("button", { class: "cip" + (isti(lice, d) ? " aktivan" : ""), title: d.n, onclick: () => postavi("dezen", isti(d, podr) ? null : { s: d.s, m: d.m }) }, d.s))) : null,
            h("div", { class: "cipovi" }, h("span", { class: "sitno" }, e.deko ? "Pravac dezena maske:" : "Pravac dezena fronta:"),
                ...(imaPravacD(lice) ? [cipP("pravacLica", "v", "↕ vertikalno", pl === "v"), cipP("pravacLica", "h", "↔ horizontalno", pl === "h")] : [h("span", { class: "sitno" }, `uni boja ${lice.s} – nema pravac`)])),
            e.deko || e.maska || e.masina ? null : h("div", { class: "cipovi" }, h("span", { class: "sitno" }, "Pravac dezena korpusa:"),
                cipP("pravacKorpusa", "v", "↕ vertikalno", pk === "v", imaPravacD(m.korpus) ? null : bezDezena(m.korpus)),
                cipP("pravacKorpusa", "h", "↔ horizontalno", pk === "h", imaPravacD(m.korpus) ? null : bezDezena(m.korpus))));
    }
    // Polje ispod nacrta za izabrani korpus: vrsta, − / širina / +
    function editorKorpusa(plan) {
        if ((preracunaj.boksevi || []).length) return trakaBokseva(plan);
        if (preracunaj.izabranGornji) return editorGornjeg(plan);
        if (!preracunaj.izabran) return null;
        const [k, i] = preracunaj.izabran.split(":"), zi = plan.zidovi.findIndex(z => z.kljuc === k), ei = +i;
        const z = plan.zidovi[zi], e = z && z.donjiRed[ei];
        if (!e) return null;
        const zica = !!e.zica;
        const opcije = zica ? ZICA_SIRINE : [...new Set([...SIRINE_IZBOR, e.sirina])].sort((a, b) => a - b);
        const korak = d => { if (!zica) return e.sirina + d; const i = ZICA_SIRINE.indexOf(e.sirina) + Math.sign(d); return ZICA_SIRINE[Math.max(0, Math.min(ZICA_SIRINE.length - 1, i))]; };
        const zbir = z.donjiRed.reduce((a, x) => a + x.sirina, 0), razlika = Math.round((korisnoZida(z) - zbir) * 10) / 10;   // zid minus 7 mm do zida
        const menjaVrstu = !e.prazno && e.tip === "DONJI" && !e.ugao && !e.stub;   // ispred stuba: samo izbor korpus / police / maska
        const vr = vrstaKorpusa(e);
        // izbor vrste korpusa: ilustracija + naziv
        const cip = (tekst, aktivan, klik, ikona) => h("button", { class: "korpus-izbor" + (aktivan ? " aktivan" : ""), onclick: klik }, ikonaKorpusa(ikona), h("span", {}, tekst));
        return h("div", { class: "editor-korpusa" },
            trakaKomandi((() => { const L = z.donjiRed[ei - 1], D = z.donjiRed[ei + 1], ug = x => x && x.ugao ? "Pomeren je slepi ugaoni korpus – proveri ugao." : null;
                const spoj = (s, levo) => !s ? { fn: null, napomena: `${levo ? "Levo" : "Desno"} nema korpusa.` } : { fn: () => spojiDonje(plan, k + ":" + (levo ? ei - 1 : ei), k + ":" + (levo ? ei : ei + 1)), napomena: razlogSpoja(levo ? s : e, levo ? e : s) };
                return { pomeriL: { fn: () => pomeri(plan, zi, ei, -1), napomena: ug(e) || ug(L) }, pomeriD: { fn: () => pomeri(plan, zi, ei, 1), napomena: ug(e) || ug(D) },
                    dodajL: { fn: () => dodajElement(plan, zi, ei, -1) }, dodajD: { fn: () => dodajElement(plan, zi, ei, 1) }, spojiL: spoj(L, true), spojiD: spoj(D, false),
                    podeli2: { fn: () => podeliDonji(plan, zi, ei, 2), napomena: razlogPodeleDonjeg(e, 2) }, podeli3: { fn: () => podeliDonji(plan, zi, ei, 3), napomena: razlogPodeleDonjeg(e, 3) },
                    razdvoji: (e.spojenOd || []).length > 1 ? { fn: () => razdvojiDonji(plan, zi, ei) } : { fn: null, napomena: "Ovaj korpus nije nastao spajanjem – za deljenje koristi „Podeli“." },
                    ukloni: { fn: () => ukloniKorpus(plan, zi, ei), napomena: e.ugao ? "Uklanja se slepi ugaoni korpus – proveri ugao." : null } }; })(), () => { preracunaj.izabran = null; preracunaj(); }),
            !e.deko && !e.prazno && !e.stub ? h("div", { class: "deko-korpusa" }, h("span", { class: "sitno" }, "Deko maska uz ovaj korpus (18 mm, dezen fronta):"),   // traženo 21.12.
                ...[["L", "◧ Levo"], ["D", "Desno ◨"]].map(([s, t]) => h("div", { class: "cipovi" }, h("b", { class: "sitno", style: "min-width:4.5em" }, t),
                    ...[["", "nema"], ["cela", "cela visina"], ["donja", "ispod radne do poda"], ["gornja", "viseći"], ["gornjaBoks", "viseći i boks"]].map(([v, tt]) =>
                        h("button", { class: "cip" + (((e.rucnaMaska || {})[s] || "") === v ? " aktivan" : ""), onclick: () => rucnaMaska(plan, zi, ei, s, v) }, ilu("dekoKorpusa", v), tt))))) : null,
            e.stub && !e.prepreka ? h("div", { class: "cipovi stub-ispred" }, h("span", { class: "sitno" }, "Ispred stuba:"),   // isti izbor kao ⚙ Raspored → Prostor i uglovi (traženo 21.12.)
                ...[["korpus", "plitak korpus"], ["police", "otvorene police od poda do plafona"], ["maska", "maska u ravni frontova"]].map(([v, t]) => {
                    const akt = v === (e.tip === "PLAKAR" ? "police" : e.prazno ? "maska" : "korpus");
                    return h("button", { class: "cip" + (akt ? " aktivan" : ""), onclick: () => { po.stubIspred = v; sacuvaj(); preracunaj(); } }, ilu("stubIspred", v), t); })) : null,
            menjaVrstu ? h("div", { class: "korpusi-izbor" },
                cip("1 vrata", vr === "vrata" && e.frontCount === 1, () => promeniVrstuKorpusa(plan, zi, ei, "vrata", 1), "v1"),
                cip("2 vrata", vr === "vrata" && e.frontCount === 2, () => promeniVrstuKorpusa(plan, zi, ei, "vrata", 2), "v2"),
                ...([                                                                              // fiokar i uz slepi ugao (izbor korisnika 21.12.)
                cip("Fiokar 150+150+150", vr === "fiokar" && !e.dveDuboke && !e.jednakeFioke && e.drawerCount >= 4, () => promeniVrstuKorpusa(plan, zi, ei, "fiokar", "A"), "fA"),
                cip("Fiokar 150+150 + duboka", vr === "fiokar" && !e.jednakeFioke && e.drawerCount === 3, () => promeniVrstuKorpusa(plan, zi, ei, "fiokar", "B"), "fB"),
                cip("Fiokar 150+150 + 2 duboke", vr === "fiokar" && !!e.dveDuboke, () => promeniVrstuKorpusa(plan, zi, ei, "fiokar", "C"), "fC")]),
                ...([cip("Fiokar – sve jednake fioke", vr === "fiokar" && !!e.jednakeFioke, () => promeniVrstuKorpusa(plan, zi, ei, "fiokar", "J" + (e.jednakeFioke ? e.drawerCount : 4)), "fJ")]),
                cip("Žica", vr === "zica", () => promeniVrstuKorpusa(plan, zi, ei, "zica"), "zica"),
                cip("Sudopera", vr === "sudopera", () => promeniVrstuKorpusa(plan, zi, ei, "sudopera"), "sud"),
                cip("Rerna", vr === "rerna", () => promeniVrstuKorpusa(plan, zi, ei, "rerna"), "rerna"),
                cip("Mašina za sudove", vr === "masina", () => promeniVrstuKorpusa(plan, zi, ei, "masina"), "mas")) : null,
            e.ugao && e.tip === "DONJI" ? h("div", { class: "cipovi" }, h("span", { class: "sitno" }, "Sudopera u ugaonom (slepom) korpusu:"),
                h("button", { class: "cip" + (e.hasSink ? " aktivan" : ""), onclick: () => sudoperaUUglu(plan, zi, ei, true) }, "🚰 Da – sudopera ovde"),
                h("button", { class: "cip" + (!e.hasSink ? " aktivan" : ""), onclick: () => sudoperaUUglu(plan, zi, ei, false) }, "Ne")) : null,
            vr === "fiokar" && e.jednakeFioke && menjaVrstu ? h("div", { class: "cipovi" }, h("span", { class: "sitno" }, "Broj fioka (sve jednake):"), ...[2, 3, 4, 5, 6].map(n => h("button", { class: "cip" + (e.drawerCount === n ? " aktivan" : ""), onclick: () => promeniVrstuKorpusa(plan, zi, ei, "fiokar", "J" + n) }, ilu("fiokeBroj", n), String(n)))) : null,
            vr === "sudopera" && menjaVrstu || (e.tip === "PLAKAR" && !e.kolona && !e.vrataPoVisini && !e.stub) ? h("div", { class: "cipovi" }, h("span", { class: "sitno" }, e.hasSink ? "Vrata sudopere:" : "Vrata visokog:"),
                h("button", { class: "cip" + (e.frontCount === 1 ? " aktivan" : ""), onclick: () => brojVrata(plan, zi, ei, 1) }, "1 vrata"),
                h("button", { class: "cip" + (e.frontCount === 2 ? " aktivan" : ""), onclick: () => brojVrata(plan, zi, ei, 2) }, "2 vrata")) : null,
            h("div", {}, h("b", {}, e.naziv.replace(/\s\d{2,3}( \(.*\))?$/, "$1")), e.instalacija ? h("span", { class: "sitno" }, " · instalacija iza (bez lesonita)") : null, h("span", { class: "sitno" }, (plan.zidovi.length > 1 ? " · " + z.naziv : "") + ` · ukupno ${mmTxt(zbir)} / ${mmTxt(z.duzina)}` + (razlika ? (razlika > 0 ? ` (${mmTxt(razlika)} slobodno)` : ` (${mmTxt(-razlika)} previše)`) : ""))),
            h("div", { class: "red" },
                // širina se upisuje ručno u mm (žica: standardne širine)
                false && zica ? h("select", { onchange: ev => promeni(plan, zi, ei, Number(ev.target.value)) }, ...opcije.map(w => h("option", { value: w, selected: w === e.sirina }, mmTxt(w))))
                    : h("label", { class: "polje", style: "flex:1;margin:0" }, "Širina (mm)", h("input", { type: "number", inputmode: "numeric", min: 1, step: 1, value: Math.round(e.sirina * 10),
                        onchange: ev => { const mm = Math.round(Number(ev.target.value)); if (!(mm > 0)) { ev.target.value = Math.round(e.sirina * 10); return; } if (mm < 150 || mm > 1200) poruka("⚠ Napomena: širina van 150–1200 mm – urađeno po tvom izboru."); promeni(plan, zi, ei, mm / 10); } })),
                razlika && !zica && !e.kolona ? h("button", { onclick: () => promeni(plan, zi, ei, e.sirina + razlika) }, razlika > 0 ? `popuni ${mmTxt(razlika)}` : `skrati ${mmTxt(-razlika)}`) : null,
                h("div", { class: "cipovi", style: "flex:1 1 100%;margin:0" }, h("span", { class: "sitno" }, "Razliku u širini uzima:"),   // izbor korisnika 21.12., pamti se
                    ...[["L", "◀ levi sused"], ["D", "desni sused ▶"]].map(([v, t]) => h("button", { class: "cip" + ((po.smerSirine || "D") === v ? " aktivan" : ""), onclick: () => { po.smerSirine = v; sacuvaj(); preracunaj(); } }, t))),
                null),
            e.kolona ? editorStuba(plan, zi, ei, e)
            : e.tip === "DONJI" && !e.prazno && !e.masina ? h("div", { class: "red" },
                poljeMm("Visina (mm)", e.visina, 300, 1000, cm => meraKorpusa(plan, zi, ei, "visina", cm)),
                poljeMm("Dubina (mm)", e.dubina, 300, 700, cm => meraKorpusa(plan, zi, ei, "dubina", cm)))
            : e.tip === "PLAKAR" && !e.kolona && !e.vrataPoVisini && !e.uStubu && !e.prazno ? h("div", { class: "red" }, poljeMm("Visina visokog (mm)", e.visina, 1000, 2750, cm => {
                p.rucniRaspored = p.rucniRaspored || rasporedIzPlana(plan); p.rucniRaspored.zidovi[zi].donjiRed[ei].visinaRucna = cm; sacuvaj(); preracunaj();
                const n = planProjekta(p).zidovi[zi].donjiRed[ei]; if (n && Math.abs(n.visina - cm) > 0.05) poruka(`Najveća visina do plafona je ${mmTxt(n.visina)}.`); })) : null,
            e.prazno && !e.maska ? null : izgledElementa(k, "d", e));
    }
    // (vidi ikonaKorpusa na kraju fajla)
    // Lista donjih elemenata po zidu sa širinom koja se menja pojedinačno
    function listaElemenata(plan) {
        const deca = [];
        plan.zidovi.forEach((z, zi) => {
            const slobodno = z.duzina - (z.zauzeto || 0);
            deca.push(h("div", { class: "zid-naslov" }, h("b", {}, plan.zidovi.length > 1 ? z.naziv : "Donji elementi"),
                h("span", { class: "sitno" + (slobodno < 0 ? " upozorenje" : "") }, `zauzeto ${mmTxt(z.zauzeto)} od ${mmTxt(z.duzina)}` + (slobodno < 0 ? ` – ${mmTxt(-slobodno)} previše` : slobodno > 0 ? ` – ${mmTxt(slobodno)} slobodno` : ""))));
            z.donjiRed.forEach((e, ei) => {
                if (e.deko || (e.prazno && !e.maska && !/frižider/i.test(e.naziv))) return;
                const opcije = [...new Set([...SIRINE_IZBOR, e.sirina])].sort((a, b) => a - b);
                const sel = h("select", { onchange: ev => promeni(plan, zi, ei, Number(ev.target.value)) }, ...opcije.map(w => h("option", { value: w, selected: w === e.sirina }, mmTxt(w))));
                deca.push(h("div", { class: "el-red" }, h("span", {}, e.naziv.replace(/\s\d{2,3}( \(.*\))?$/, "$1")), sel));
            });
            // gornji (viseći) elementi: širina se bira isto kao za donje, razliku preuzima susedni gornji
            const gornji = (z.gornjiRed || []).filter(g => !g.deko && !g.boks).sort((a, b) => a.x - b.x);
            if (gornji.length) deca.push(h("div", { class: "zid-naslov" }, h("b", {}, (plan.zidovi.length > 1 ? z.naziv + " – " : "") + "gornji elementi"), h("span", { class: "sitno" }, "razliku preuzima susedni gornji")));
            gornji.forEach(g => {
                const kljuc = z.kljuc + ":" + (g.x0 ?? Math.round(g.x)), ime = g.naziv.replace(/\s\d{2,3}(\.\d)?( \(.*\))?$/, "$2");
                if (!menjaSirinuGornjeg(g)) { deca.push(h("div", { class: "el-red" }, h("span", {}, ime), h("span", { class: "sitno" }, mmTxt(g.sirina) + (g.aspirator ? " · aspirator" : g.ugao ? " · ugao" : " · fiksno")))); return; }
                const opcije = [...new Set([30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 120, g.sirina])].filter(w => w >= GORNJI_MIN && w <= GORNJI_MAX).sort((a, b) => a - b);
                const sel = h("select", { onchange: ev => { const cm = Number(ev.target.value); po.gornjiSirine = { ...(po.gornjiSirine || {}), [kljuc]: cm }; sacuvaj(); preracunaj();
                    const novi = ((preracunaj.zadnji && preracunaj.zadnji.plan) || plan).zidovi.find(x => x.kljuc === z.kljuc)?.gornjiRed.find(x => (x.x0 ?? Math.round(x.x)) === (g.x0 ?? Math.round(g.x)) && menjaSirinuGornjeg(x));
                    if (novi && Math.abs(novi.sirina - cm) > 0.05) poruka(`Širina je ${mmTxt(novi.sirina)}: susedni gornji ne može više da se suzi (min ${GORNJI_MIN * 10}mm) ili proširi (max ${GORNJI_MAX * 10}mm).`); } },
                    ...opcije.map(w => h("option", { value: w, selected: w === g.sirina }, mmTxt(w))));
                deca.push(h("div", { class: "el-red" }, h("span", {}, ime), sel));
            });
            // boksevi: širina se bira pojedinačno, razliku preuzima susedni boks
            const boksevi = (z.gornjiRed || []).filter(g => g.boks).sort((a, b) => a.x - b.x);
            if (boksevi.length) deca.push(h("div", { class: "zid-naslov" }, h("b", {}, (plan.zidovi.length > 1 ? z.naziv + " – " : "") + "boksevi"), h("span", { class: "sitno" }, "razliku preuzima susedni boks")));
            boksevi.forEach(g => deca.push(h("div", { class: "el-red" }, h("span", {}, "Boks" + (g.crevo ? " (crevo iza)" : "") + (g.bi == null ? " iznad prozora" : "")), g.bi == null ? h("span", { class: "sitno" }, mmTxt(g.sirina)) : izborSirineBoksa(plan, z.kljuc, g))));
            if (imaRucnihBokseva(z.kljuc)) deca.push(h("button", { onclick: () => vratiBokseve(z.kljuc) }, "↺ Boksevi kao viseći"));
        });
        if (p.rucniRaspored) deca.push(h("button", { onclick: () => { p.rucniRaspored = null; sacuvaj(); preracunaj(); } }, "↺ Automatski raspored"));
        return h("div", { class: "elementi-lista" }, ...deca);
    }

    const izbor = (naslov, kljuc, vrednosti, objekat = po) => { const sl = iluMesto(kljuc, objekat[kljuc], { oblik: po.oblik, uloge: po.ulogeZidova });
        return saIlu(h("label", { class: "polje" }, naslov,
        h("select", { onchange: e => { const v = e.target.value; objekat[kljuc] = v === "true" ? true : v === "false" ? false : isNaN(Number(v)) ? v : Number(v);
            if (sl) sl.osvezi(objekat[kljuc]);
            if (objekat === po && STRUKTURNE.includes(kljuc)) p.rucniRaspored = null;
            if (objekat === po && ["frizider", "oblik", "boksevi", "gornji"].includes(kljuc)) { sacuvaj().then(prikazi); return; }   // menja koja polja se vide
            sacuvaj(); preracunaj(); } },
            ...vrednosti.map(([v, t]) => h("option", { value: String(v), selected: String(objekat[kljuc]) === String(v) }, t)))), sl); };
    // polje za meru u mm (u planu se čuva u cm)
    const brojMm = (naslov, kljuc, objekat, attrs = {}) => { const sl = iluMesto(kljuc, objekat[kljuc]);
        return saIlu(h("label", { class: "polje" }, naslov,
        h("input", { type: "number", inputmode: "numeric", step: "1", value: objekat[kljuc] == null ? "" : Math.round(objekat[kljuc] * 10),
            min: attrs.min, max: attrs.max, placeholder: attrs.placeholder,
            onchange: e => { objekat[kljuc] = e.target.value === "" ? null : Number(e.target.value) / 10;
                if (sl) sl.osvezi(objekat[kljuc]);
                if (kljuc === "gornjiDubina") objekat.gornjiDubinaRucno = true;
                if (kljuc === "radnaVisina") objekat.radnaVisinaRucno = true;
                if (kljuc === "razmak") objekat.razmakRucno = true;
                if (objekat === po && STRUKTURNE.includes(kljuc)) p.rucniRaspored = null;
                sacuvaj(); preracunaj(); } })), sl); };
    const prevozUzivo = h("p", { class: "opis" }, tekstPrevoza(co));
    const broj = (naslov, kljuc, objekat, attrs) => h("label", { class: "polje" }, naslov,
        h("input", { type: "number", inputmode: "numeric", value: objekat[kljuc] ?? "", ...attrs,
            oninput: e => { if (objekat !== co || !["km", "sprat", "spratCena"].includes(kljuc)) return; co[kljuc] = e.target.value === "" ? null : Number(e.target.value); prevozUzivo.textContent = tekstPrevoza(co); },   // iznos prevoza dok se kuca
            onchange: e => { objekat[kljuc] = e.target.value === "" ? null : Number(e.target.value);
                if (objekat === co && kljuc === "km") co.kmRucno = e.target.value !== "";        // ručno upisani km: ne računa se automatski
                if (objekat === po && STRUKTURNE.includes(kljuc)) p.rucniRaspored = null;
                sacuvaj(); preracunaj(); } }));

    const putTxt = h("span", { class: "opis" }, co.km ? `Put: ${String(co.km).replace(".", ",")} km` : "");
    const putDugme = h("button", { onclick: async () => {
        if (!p.lokacija) { poruka("Prvo uzmite lokaciju u koraku 1."); return; }
        putDugme.disabled = true; putTxt.textContent = "Računam put…";
        try { co.km = await kmPutem(KRAGUJEVAC, p.lokacija); co.kmLok = kljucLokacije(p.lokacija); co.kmRucno = false; putTxt.textContent = `Put: ${String(co.km).replace(".", ",")} km (Kragujevac → lokacija)`; sacuvaj(); preracunaj(); }
        catch (e) { putTxt.textContent = "Put nije izračunat: " + e.message + ". Upišite km ručno."; }
        putDugme.disabled = false;
    } }, "🛣 Izračunaj put");
    const pomocPrevoza = p.kupacId ? pomocPrevozaStavke(p, co, () => { sacuvaj(); preracunaj(); }) : h("details", { class: "detalji" }, h("summary", {}, "🛣 Prevoz (km, spratovi) i ostale naplate"),
        h("div", { class: "red" }, putDugme, putTxt),
        h("div", { class: "dve" },
            broj("Kilometara (u jednom pravcu)", "km", co, { min: "0", step: "1" }),
            broj("Spratova bez lifta", "sprat", co, { min: "0", max: "20", step: "1" }),
            broj("Cena po spratu (din)", "spratCena", co, { min: "0", step: "100" }),
            broj("Ostale naplate (din)", "dodatno", co, { min: "0", step: "500" })),
        prevozUzivo,
        h("p", { class: "sitno" }, "Prevoz = km × 2 × din/km + spratovi × cena po spratu – upisuje se sam u stavku „Prevoz“ (dok nije upisan ručno)."));
    // put se računa sam (jednom po lokaciji) i odmah ulazi u ponudu
    izracunajPut(p).then(nov => { if (nov) { putTxt.textContent = `Put: ${String(co.km).replace(".", ",")} km (Kragujevac → lokacija, automatski)`; preracunaj(); } }).catch(() => { });

    opcijeL.append(h("div", { class: "dve" },
        brojMm("Dužina čeonog zida (mm)", "duzina2", po, { min: "900", max: "8000" }),
        po.oblik === "U" ? brojMm("Dužina desnog zida (mm)", "duzina3", po, { min: "900", max: "8000" }) : null,
        izbor("Sudopera na zidu", "sudoperaZid", [["A", "levom"], ["B", "čeonom"], ...(po.oblik === "U" ? [["C", "desnom"]] : [])])));
    const frizMere = h("div", { class: "dve", hidden: po.frizider !== "samostojeci" },
        brojMm("Frižider – širina (mm)", "frizSirina", po, { min: "450", max: "1000", placeholder: "600" }),
        brojMm("Frižider – visina (mm)", "frizVisina", po, { min: "800", max: "2200", placeholder: "1860" }),
        brojMm("Frižider – dubina (mm)", "frizDubina", po, { min: "500", max: "800", placeholder: "650" }));
    preracunaj();

    const alat = (ikona, tekst, klik) => h("button", { onclick: klik }, h("span", {}, ikona), h("span", {}, tekst));
    if (!ponuda) {
        const izabran = p.ai && p.ai.izabran;
        if (!izabran) { p.ai = p.ai || { odgovori: {} }; p.planOpcije = opcijePlana(p); p.rucniRaspored = null; p.ai.izabran = { naziv: "Osnovni raspored", opis: "", plan: {} }; await projekti.sacuvaj(p); setTimeout(prikazi); return h("div"); }   // bez AI predloga (odluka korisnika 21.12.): odmah osnovni raspored
        // ⚙ Raspored (prepravljen 21.12. po želji korisnika): 7 grupa, otvara se jedna po jedna; izbori su dugmići sa sličicom; sve za raspored na jednom mestu
        const listRaspored = () => {
            const telo = h("div", { class: "rg" });
            const vr = k => po[k] ?? (k === "kanta" ? stdKanta(p) : OPCIJE_PLANA[k]);
            const izborC = (naslov, kljuc, vrednosti) => h("div", { class: "rg-izbor" }, h("span", { class: "sitno" }, naslov), h("div", { class: "cipovi" }, ...vrednosti.map(([v, t]) =>
                h("button", { class: "cip" + (String(vr(kljuc)) === String(v) ? " aktivan" : ""), onclick: () => { po[kljuc] = v; if (STRUKTURNE.includes(kljuc)) p.rucniRaspored = null; sacuvaj(); preracunaj(); crtajL(); } },
                    ilu(kljuc, v, { oblik: po.oblik, uloge: po.ulogeZidova }), t))));
            const dugme = (t, fn) => h("button", { class: "rg-dugme", onclick: fn }, t);
            const imaGornji = () => vr("gornji") !== false, imaBoks = () => imaGornji() && !!vr("boksevi"), viseZ = () => vr("oblik") !== "ravna";
            const zid = k => ({ A: nazivZida(po, 0), B: nazivZida(po, 1), C: nazivZida(po, 2) }[k] || k);
            const GRUPE = [
                ["Prostor i uglovi", () => `${{ ravna: "ravna", L: "L", U: "П" }[vr("oblik")] || vr("oblik")} · ${[po.duzina, viseZ() ? po.duzina2 : null, vr("oblik") === "U" ? po.duzina3 : null].filter(Boolean).map(v => Math.round(v * 10)).join(" / ")} mm`, () => [
                    izborC("Oblik kuhinje", "oblik", [["ravna", "ravna"], ["L", "L (dva zida)"], ["U", "П (tri zida)"]]),
                    h("div", { class: "dve" }, brojMm(viseZ() ? "Dužina levog zida (mm)" : "Dužina zida (mm)", "duzina", po, { min: "900", max: "8000" }),
                        viseZ() ? brojMm("Dužina čeonog zida (mm)", "duzina2", po, { min: "900", max: "8000" }) : null,
                        vr("oblik") === "U" ? brojMm("Dužina desnog zida (mm)", "duzina3", po, { min: "900", max: "8000" }) : null),
                    viseZ() ? izborC(vr("oblik") === "U" ? "Slepi korpus – levi ugao, ide na" : "Slepi korpus u uglu ide na", "slepiAB", [["A", nazivZida(po, 0)], ["B", nazivZida(po, 1)]]) : null,
                    vr("oblik") === "U" ? izborC("Slepi korpus – desni ugao, ide na", "slepiBC", [["B", nazivZida(po, 1)], ["C", nazivZida(po, 2)]]) : null,
                    (p.mere || {}).stubSirina > 0 ? izborC("Ispred stuba u zidu", "stubIspred", [["korpus", "plitak korpus"], ["police", "otvorene police od poda do plafona"], ["maska", "maska u ravni frontova"]]) : null]],
                ["Sudopera i mašina", () => `sudopera ${viseZ() ? zid(vr("sudoperaZid") || "A") + ", " : ""}${vr("sudopera") === "odvod" ? "kod odvoda" : vr("sudopera")} · ${vr("masina") ? "mašina " + vr("masina") * 10 + " " + (["levo", "desno"].includes(vr("masinaStrana")) ? vr("masinaStrana") : (p.mere || {}).izMerenja ? "po odvodu" : "desno") : "bez mašine"}`, () => [
                    viseZ() ? izborC("Sudopera na zidu", "sudoperaZid", [["A", "levom"], ["B", "čeonom"], ...(vr("oblik") === "U" ? [["C", "desnom"]] : [])]) : null,
                    izborC("Sudopera (na svom zidu)", "sudopera", [...((p.mere || {}).izMerenja ? [["odvod", "kod odvoda"]] : []), ["levo", "levo"], ["sredina", "u sredini"], ["desno", "desno"]]),
                    izborC("Mašina za sudove", "masina", [[60, "600 mm"], [45, "450 mm"], [0, "bez mašine"]]),
                    vr("masina") ? izborC("Mašina – strana od sudopere", "masinaStrana", [...((p.mere || {}).izMerenja ? [["odvod", "po odvodu"]] : []), ["desno", "desno"], ["levo", "levo"]]) : null,
                    vr("masina") ? izborC("Vrsta mašine", "masinaTip", [["ugradna", "ugradna (front u dezenu)"], ["samostojeca", "samostojeća"]]) : null,
                    izborC("Ugradna kanta za đubre (u korpusu sudopere)", "kanta", [[true, "da (standard)"], [false, "ne"]]),
                    izborC("Pop-up šuko u radnoj ploči", "popupSuko", [[false, "ne"], [true, "da"]])]],
                ["Rerna, ploča i uređaji", () => `${{ donji: "rerna ispod ploče", stub: "rerna u stubu", sporet: "šporet", ne: "bez rerne" }[vr("rerna")] || vr("rerna")} · ${vr("ploca") === "mala" ? "2 ringle" : "4 ringle"}${vr("mikrotalasna") === "ugradna" ? " · mikrotalasna" : ""}`, () => [
                    izborC("Rerna i ploča", "rerna", [["donji", "rerna ispod ploče"], ["stub", "rerna u stubu"], ["sporet", "samostojeći šporet"], ["ne", "samo ploča"]]),
                    izborC("Ploča za kuvanje", "ploca", [["velika", "4 ringle (600)"], ["mala", "2 ringle (300)"]]),
                    izborC("Vrsta ploče", "plocaTip", [["indukciona", "indukciona"], ["obicna", "staklokeramička"]]),
                    izborC("Mikrotalasna", "mikrotalasna", [["ugradna", "ugradna (u stubu)"], ["ne", "nema / samostojeća"]]),
                    izborC("Žičani element uz rernu", "zica", [[false, "ne"], [true, "da"]]),   // isto kao pitanje u Merama (21.12.)
                    vr("zica") ? izborC("Širina žice", "zicaSirina", ZICA_SIRINE.map(w => [w, `${w * 10} mm`])) : null,
                    vr("zica") ? izborC("Žica uz rernu – strana", "zicaStrana", [["levo", "◀ levo od rerne"], ["desno", "desno od rerne ▶"]]) : null,
                    dugme("📐 Niše i uređaji (mere za ugradnju)", () => { const el = h("div"), crtaj = () => el.replaceChildren(karticaNisa(p, po, () => { crtaj(); preracunaj(); crtajL(); }), karticaUredjaja(p, po, () => { p.rucniRaspored = null; sacuvaj(); preracunaj(); crtajL(); })); crtaj(); otvoriList("🔌 Uređaji i niše", el); })]],
                ["Visoki elementi", () => `${{ ugradni: "frižider ugradni", samostojeci: "frižider samostojeći", ne: "bez frižidera" }[vr("frizider")] || ""}${vr("visokar") ? " · ostava" : ""}`, () => [
                    izborC("Frižider", "frizider", [["ugradni", "ugradni (visokar)"], ["samostojeci", "samostojeći"], ["ne", "nije u kuhinji"]]),
                    vr("frizider") === "ugradni" ? izborC("Ugradni frižider – vrata", "frizVrata", [[2, "dvoja"], [1, "jedna"]]) : null,
                    vr("frizider") === "samostojeci" ? h("div", { class: "dve" },
                        brojMm("Frižider – širina (mm)", "frizSirina", po, { min: "450", max: "1000", placeholder: "600" }),
                        brojMm("Frižider – visina (mm)", "frizVisina", po, { min: "800", max: "2200", placeholder: "1860" }),
                        brojMm("Frižider – dubina (mm)", "frizDubina", po, { min: "500", max: "800", placeholder: "650" })) : null,
                    izborC("Visokar (ostava)", "visokar", [[false, "ne"], [true, "da"]])]],
                ["Gornji elementi", () => imaGornji() ? `${vr("gornjiVisina") === "plafon" ? "do plafona" : Math.round(vr("gornjiVisina") * 10)}${vr("aspirator") !== false ? " · aspirator" : ""}${vr("led") ? " · LED" : ""}` : "bez gornjih", () => [
                    izborC("Gornji elementi", "gornji", [[true, "da"], [false, "ne"]]),
                    ...(imaGornji() ? [
                        izborC("Visina gornjih", "gornjiVisina", [["plafon", "do plafona"], [72, "720 mm"], [90, "900 mm"]]),
                        h("div", { class: "dve" }, brojMm("Razmak do gornjih (mm)", "razmak", po, { min: "500", max: "650" }), brojMm("Dubina gornjih bez fronta (mm)", "gornjiDubina", po, { min: "300", max: "400" })),
                        izborC("Police u gornjim", "policeGornji", [["auto", `automatski (${policeGornjih(po)})`], [1, "1"], [2, "2"], [3, "3"]]),
                        izborC("Aspirator", "aspirator", [[true, "da"], [false, "ne (običan gornji)"]]),
                        izborC("LED ispod gornjih", "led", [[true, "da"], [false, "ne"]])] : [])]],
                ["Boksevi", () => imaBoks() ? `${po.boksVisina ? Math.round(po.boksVisina * 10) + " mm" : "visina automatski"} · dubina ${Math.round((vr("boksDubina") || 45) * 10)}` : "bez bokseva", () => !imaGornji() ? [h("p", { class: "opis" }, "Boksevi idu iznad gornjih elemenata – prvo uključite gornje (grupa 5).")] : [
                    izborC("Boksevi iznad gornjih", "boksevi", [[false, "ne"], [true, "da (klapna nagore)"]]),
                    ...(imaBoks() ? [
                        h("div", { class: "dve" }, brojMm("Visina boksa (mm) – prazno = predlog", "boksVisina", po, { min: "150", max: "1000", placeholder: "automatski" }), brojMm("Dubina bokseva od zida (mm)", "boksDubina", po, { min: "400", max: "500" })),
                        viseZ() ? izborC("Boksevi na zidovima", "bokseviZid", [["svi", "svi zidovi"], ["A", "samo " + nazivZida(po, 0)], ["B", "samo " + nazivZida(po, 1)], ...(vr("oblik") === "U" ? [["C", "samo " + nazivZida(po, 2)]] : [])]) : null,
                        viseZ() ? izborC("Boksevi uz ugao (u uglu maska 50 mm)", "boksPodela", [["jednako", "jednako podeli"], ["prati", "prate viseće"]]) : null,
                        viseZ() && (["A", "B", "C"].includes(po.bokseviZid) || (po.bokseviZidovi || []).length) ? izborC("Na zidu bez bokseva, viseći", "boksUgao", [["ispod", "svi ispod bokseva"], ["ugaoni", "samo ugaoni niži"], ["front", "svi do plafona"]]) : null,
                        izborC("Boks iznad aspiratora (crevo iza)", "boksCrevo", [[0, "pun boks"], [10, "plići 100 mm"], [15, "plići 150 mm"]]),
                        Number(po.boksCrevo) > 0 ? izborC("Crevo ide ka (plići boksevi do kraja zida)", "boksCrevoStrana", [["kraj", "bližem kraju"], ["levo", "levom kraju"], ["desno", "desnom kraju"]]) : null,
                        upozorenjeBokseva()] : [])]],
                ["Deko maske, frontovi i visine", () => `radna ${Math.round((po.radnaVisina || 85) * 10)} · maska ${{ obe: "donja i viseća", cela: "od poda do vrha", donji: "samo donja" }[vr("zavrsnaMaska")] || "donja i viseća"} · ${(OTVARANJA.find(([k]) => k === otvaranje(po)) || ["", ""])[1].toLowerCase()}`, () => [
                    izborC("Završna maska na kraju kuhinje", "zavrsnaMaska", [["obe", "donja i viseća"], ["cela", "jedna od poda do vrha"], ["donji", "samo donja"]]),
                    h("p", { class: "sitno" }, "Na plićoj strani kuhinje i završna maska je plića." + (imaBoks() ? " U uglu bokseva: prednja maska 50 mm (dezen fronta) i zadnja (dezen korpusa); maska ispod bokseva pokriva ugao." : "")),
                    izborOtvaranja(po, () => { sacuvaj(); preracunaj(); crtajL(); }),
                    brojMm("Radna visina (mm)", "radnaVisina", po, { min: "800", max: "1000" }),
                    dugme("↕ Visine svih korpusa (pojedinačno)", () => { preracunaj.izabran = preracunaj.izabranGornji = null; otvoriList("↕ Visine svih korpusa", karticaVisina()); })]]];
            const crtajL = () => {
                const ot = listRaspored.otvorena ?? -1;
                telo.replaceChildren(...GRUPE.flatMap(([naslov, sazetak, sadrzaj], i) => [
                    h("button", { class: "rg-naslov" + (ot === i ? " otvorena" : ""), onclick: () => { listRaspored.otvorena = ot === i ? -1 : i; crtajL(); } },
                        h("b", {}, `${i + 1}. ${naslov}`), h("span", { class: "sitno" }, sazetak()), h("span", { class: "rg-strelica" }, ot === i ? "▾" : "›")),
                    ...(ot === i ? [h("div", { class: "rg-sadrzaj" }, ...bez(...sadrzaj()))] : [])]));
            };
            crtajL();
            const l = otvoriList("⚙ Raspored", telo); l.zatvori = prikazi;
        };
        // kao projekat iz SketchUp-a (traženo 21.12., „potpuno isto“): levo ploče i elementi u 3D (ili nacrt za izmene korpusa), desno alati, greške i delovi po dezenu sa ✎ 🎨 🗑
        const alatiK = h("div", { class: "alati alati-kuhinje" },
            alat("⚙", "Raspored", listRaspored),
            alat("↺", "Resetuj raspored", () => {   // briše sve ručne izmene rasporeda; mere i izbori iz ⚙ Raspored ostaju (traženo 21.12.)
                if (!confirm("Resetovati raspored? Ostaje sve uneto pitanjima (Mere prostora i ⚙ Raspored) i mere niša za ugradne uređaje. Briše se sve ostalo: spajanja, deljenja, širine, zamene visećih, boksevi, visine pojedinačnih korpusa i dezeni izabrani po elementu.")) return;
                p.rucniRaspored = null; for (const k of ["gornjiSirine", "gornjiSpoj", "gornjiPodela", "gornjiMere", "vrataGornjih", "zamenaGornjih", "bezUgaonogGornjeg", "boksSpoj", "boksRed", "boksSirine", "boksUkloni", "boksProzorDelova", "izgled"]) delete po[k];   // ostaju: p.mere (pitanja), izbori iz ⚙ Raspored i po.nise (mere niša) – pravilo korisnika 21.12.
                preracunaj.izabran = preracunaj.izabranGornji = null; sacuvaj(); prikazi(); poruka("↺ Raspored je vraćen na osnovni."); }),
            alat("🔌", "Uređaji i niše", () => { const el = h("div"), crtaj = () => el.replaceChildren(karticaNisa(p, po, crtaj), karticaUredjaja(p, po, () => { p.rucniRaspored = null; sacuvaj(); prikazi(); }));
                crtaj(); const l = otvoriList("🔌 Uređaji i niše", el); l.zatvori = prikazi; }),
            alat("🧊", "Elementi 3D", () => otvoriElemente3d(p)),
            ...dugmadSuKuhinje(p));
        const v = await kuhinjaKaoSpoljni(p); v.__kuhinja.alati = alatiK;
        const desno = await korakDezeniSpoljni(v, "raspored");
        const el = h("div", {}, levoKuhinjeKarta(v, crtezi), ...bez(upozorenjeProlaza(po), karticaPoMerenju(p), karticaKosih(planProjekta(p)), karticaOtvora(planProjekta(p)), predlogPoMerenju(p, () => { listRaspored.otvorena = 1; listRaspored(); })), ...desno.children);
        el.kaoSpoljni = true; return el;
    }
    return h("div", {},
        crtezi,
        rezultatKratko,
        dugmeSacuvaj(p),
        h("div", { class: "alati" },
            alat("🔩", "Okov", () => otvoriList("🔩 Okov projekta", karticaOkova(p, co, () => { sacuvaj(); preracunaj(); }))),
            alat("🧮", "Obračun", () => otvoriList("🧮 Obračun", obracunEl, rezultat)),
            alat("🧊", "Elementi 3D", () => otvoriElemente3d(p)),
            alat("🎨", "Render", () => otvoriList("🎨 Realistični render", karticaRendera(p, sl, m, cene))),
            alat("🖨", "Štampa", () => otvoriList("🖨 Štampa i PDF", karticaStampe(p, m, () => preracunaj.zadnji))),
            alat("🔗", "Link za investitora", () => otvoriLinkInvestitora(p)),
            alat("💾", "Projekat", () => otvoriList("💾 Projekat",
                h("button", { onclick: () => izveziFajl(p) }, "💾 Sačuvaj projekat (.mist – za SketchUp i drugi telefon)"),
                h("button", { onclick: () => izveziKrojnu(p) }, "📐 Krojna lista sa kantovima (CSV)"),
                window.sketchup ? h("button", { class: "glavno", onclick: async () => { const pk = await paketProjekta(p, { saSlikama: false }); if (!pk.model) { poruka("Prvo izaberite raspored i dezene."); return; } const odobren = await odobriZaSketchup(p, pk); if (!odobren) return; cekajAnker(p); window.sketchup.uvezi(JSON.stringify(odobren)); projektiUModelu.add(String(p.id)); osveziUSketchupu.zadnji[p.id] = JSON.stringify([p.rucniRaspored, p.planOpcije, p.dezeni, p.mere && p.mere.visina, p.kantIzmene]); } }, "⬇ Uvezi u SketchUp (OpenCutList)") : null, window.sketchup && window.sketchup.anker && projektiUModelu.has(String(p.id)) ? h("button", { onclick: () => premestiAnker(p) }, "📍 Premesti u SketchUp-u (nova anker tačka)") : null,
                h("button", { onclick: async e => { e.target.disabled = true; try { await naGithub(p); } catch (er) { poruka("GitHub: " + er.message); } e.target.disabled = false; } }, "☁ Pošalji na GitHub (SketchUp i drugi uređaji)"),
                h("button", { class: "opasno", onclick: async () => { if (confirm("Obrisati projekat „" + (p.naziv || "Bez naziva") + "“ i sve njegove slike iz telefona?" + (podesavanja().githubToken ? " Briše se i sa GitHub-a – nestaje sa svih povezanih uređaja." : ""))) { await obrisiProjekat(p.id); location.hash = "#/"; } } }, "🗑 Obriši projekat")))));
}
// Uređaji za ugradnju: korisnik upiše šifre (modele), AI nađe mere; frižider, ploča i mašina menjaju raspored
// Niše uređaja (traženo 21.12.): svi ugradni uređaji, kvačica = u kuhinji, mere niše u mm (standard iz podešavanja, menja se po projektu)
function karticaNisa(p, po, posle) {
    const NS = po.nise = po.nise || {}, std = () => podesavanja().niseStd || {};
    const ef = () => ({ ...OPCIJE_PLANA, kanta: stdKanta(p), ...po });
    for (const [k, , s, v, d] of NISE_STD) { const st = std()[k] || {}; const mk = k === "mikro" && Number(po.mikroNisa || (p.mere || {}).mikroNisa) > 20 ? Math.round(Number(po.mikroNisa || p.mere.mikroNisa) * 10) : null; NS[k] = { s: st.s ?? s, v: v == null ? null : mk ?? st.v ?? v, d: st.d ?? d, ...(NS[k] || {}) }; }
    const ukljucen = k => { const o = ef();
        return k === "rerna" ? ["donji", "stub", "visokar"].includes(o.rerna) : k === "mikro" ? o.mikrotalasna === "ugradna" || (o.rerna === "visokar" && o.mikrotalasna == null)
            : k === "frizider" ? o.frizider === "ugradni" : k === "frizSam" ? o.frizider === "samostojeci" : k === "masina" ? !!o.masina && o.masinaTip !== "samostojeca"
            : k === "ploca" ? o.rerna !== "sporet" : k === "sporet" ? o.rerna === "sporet" : k === "sudopera" ? true : k === "aspirator" ? o.aspirator !== false && o.aspirator !== "ne" : !!NS[k].u; };
    const promeni = async (k, on) => { const o = ef();
        if (k === "rerna") po.rerna = on ? (["ne", "sporet"].includes(o.rerna) ? "stub" : o.rerna) : "ne";
        else if (k === "mikro") po.mikrotalasna = on ? "ugradna" : "ne";
        else if (k === "frizider") po.frizider = on ? "ugradni" : "ne";
        else if (k === "frizSam") { po.frizider = on ? "samostojeci" : "ne"; if (on) { po.frizSirina = NS.frizSam.s / 10; po.frizVisina = NS.frizSam.v / 10; po.frizDubina = NS.frizSam.d / 10; } }
        else if (k === "masina") { po.masina = on ? Math.round(NS.masina.s / 10) : 0; if (on) po.masinaTip = "ugradna"; }
        else if (k === "ploca") po.rerna = on ? (o.rerna === "sporet" ? "ne" : o.rerna) : "sporet";
        else if (k === "sporet") po.rerna = on ? "sporet" : "ne";
        else if (k === "aspirator") po.aspirator = on ? true : "ne";
        NS[k].u = on;
        p.rucniRaspored = null; await projekti.sacuvaj(p); posle(); };
    const mera = async (k, osa, v, grupa) => {
        NS[k][osa] = v > 0 ? Math.round(v) : NS[k][osa];
        if (k === "masina" && osa === "s" && ukljucen("masina")) po.masina = Math.round(NS.masina.s / 10);
        if (k === "frizSam" && ukljucen("frizSam")) { po.frizSirina = NS.frizSam.s / 10; po.frizVisina = NS.frizSam.v / 10; po.frizDubina = NS.frizSam.d / 10; }
        if (["pult", "samo"].includes(grupa) || osa === "s") p.rucniRaspored = null;    // širina menja raspored; visine niša u stubu se preračunaju same
        await projekti.sacuvaj(p); posle(); };
    const GR = { stub: "U stubu (niše jedna iznad druge)", visoki: "Visoki korpus", pult: "Ispod radne ploče (samo front u dezenu)", otvor: "Otvori (u radnoj ploči / korpusu)", samo: "Samostojeći (mesto u kuhinji)" };
    const redovi = [];
    for (const g of Object.keys(GR)) {
        redovi.push(h("div", { class: "nise-grupa" }, GR[g]));
        for (const [k, naziv, , v0, , grupa] of NISE_STD.filter(x => x[5] === g)) {
            const on = ukljucen(k), polje = osa => osa === "v" && v0 == null ? h("span", { class: "sitno" }, "–")
                : h("input", { type: "number", inputmode: "numeric", min: "50", max: "2500", step: "1", value: NS[k][osa] ?? "", disabled: !on, onchange: e => mera(k, osa, Number(e.target.value), grupa) });
            redovi.push(h("div", { class: "nise-red" + (on ? "" : " iskljucen") },
                h("input", { type: "checkbox", checked: on, disabled: k === "sudopera", onchange: e => promeni(k, e.target.checked) }),
                h("span", {}, naziv), polje("s"), polje("v"), polje("d")));
        }
    }
    return h("section", { class: "karta" }, h("h2", {}, "📐 Niše za ugradnju (mm)"),
        h("p", { class: "opis" }, "Kvačica = uređaj je u kuhinji. Po meri niše aplikacija pravi korpus: visinu niše u stubu, širinu mesta ispod radne ploče, otvore u radnoj ploči. Korpusi iznad i ispod rerne ostaju 510 mm dubine."),
        h("div", { class: "nise-red nise-zaglavlje" }, h("span"), h("span", {}, "uređaj"), h("span", {}, "širina"), h("span", {}, "visina"), h("span", {}, "dubina")),
        ...redovi,
        h("div", { class: "red" },
            h("button", { onclick: () => { const s = podesavanja(); s.niseStd = Object.fromEntries(NISE_STD.map(([k]) => [k, { s: NS[k].s, v: NS[k].v, d: NS[k].d }])); sacuvajPodesavanja(s); poruka("Mere niša su sačuvane kao standard za nove projekte."); } }, "💾 Sačuvaj kao standard"),
            h("button", { onclick: async () => { const s = podesavanja(); delete s.niseStd; sacuvajPodesavanja(s); for (const [k, , sw, v, d] of NISE_STD) NS[k] = { ...NS[k], s: sw, v, d }; p.rucniRaspored = null; await projekti.sacuvaj(p); posle(); } }, "↺ Fabričke mere")));
}
function karticaUredjaja(p, po, posle) {
    p.uredjaji = p.uredjaji || {};
    const status = h("p", { class: "opis" });
    const rezultati = h("div");
    const lista = uredjajiKuhinje(po);
    const polja = lista.map(([k, oznaka]) => h("label", { class: "polje" }, oznaka,
        h("input", { type: "text", value: (p.uredjaji[k] && p.uredjaji[k].sifra) || "", placeholder: "šifra modela – upišite kad je znate",
            onchange: e => { const s = e.target.value.trim(); p.uredjaji[k] = s ? { sifra: s } : null; projekti.sacuvaj(p); crtajRez(); } })));
    function crtajRez() {
        const l = UREDJAJI_SIFRE.filter(([k]) => p.uredjaji[k] && p.uredjaji[k].sifra && (p.uredjaji[k].naziv || p.uredjaji[k].nijeNadjen));
        rezultati.replaceChildren(...l.map(([k, oznaka]) => {
            const u = p.uredjaji[k];
            if (u.nijeNadjen) return h("p", { class: "opis upozorenje" }, `${oznaka} ${u.sifra}: mere nisu pronađene – proverite šifru ili upišite mere ručno.`);
            return h("div", { class: "el-red" }, h("span", {}, h("b", {}, oznaka + ": "), `${u.proizvodjac} ${u.naziv}`.trim()),
                h("span", { class: "sitno" }, (u.sirinaCm ? `${dim(u.sirinaCm)} × ${dim(u.visinaCm)} × ${dim(u.dubinaCm)} mm` : "") + (u.nisaSirinaCm ? ` · niša ${dim(u.nisaSirinaCm)} × ${dim(u.nisaVisinaCm)} × ${dim(u.nisaDubinaCm)} mm` : "") + (u.pouzdano ? "" : " · nesigurno")),
                u.izvor ? h("a", { href: u.izvor, target: "_blank", rel: "noopener" }, "izvor") : null);
        }));
    }
    const dugme = h("button", { class: "glavno", onclick: async () => {
        const lista = UREDJAJI_SIFRE.filter(([k]) => p.uredjaji[k] && p.uredjaji[k].sifra).map(([k]) => ({ vrsta: k, sifra: p.uredjaji[k].sifra }));
        if (!lista.length) { poruka("Upišite bar jednu šifru uređaja."); return; }
        dugme.disabled = true; status.textContent = "🔎 Tražim mere uređaja po šiframa… (do 1 minuta)";
        try {
            const r = await ai.uredjaji(lista);
            for (const { vrsta, sifra } of lista) {
                const u = (r.uredjaji || []).find(x => x.sifra && x.sifra.replace(/\s/g, "").toLowerCase() === sifra.replace(/\s/g, "").toLowerCase()) || (r.uredjaji || [])[lista.findIndex(x => x.vrsta === vrsta)];
                p.uredjaji[vrsta] = u && u.sirinaCm ? { ...u, sifra } : { sifra, nijeNadjen: true };
            }
            // mere utiču na raspored
            const fr = p.uredjaji.frizider;
            if (fr && fr.sirinaCm) {
                if (fr.ugradni) po.frizider = "ugradni";
                else { po.frizider = "samostojeci"; po.frizSirina = fr.sirinaCm; po.frizVisina = fr.visinaCm || po.frizVisina; po.frizDubina = fr.dubinaCm || po.frizDubina; }
            }
            const pl = p.uredjaji.ploca;
            if (pl && pl.sirinaCm) { po.ploca = (pl.brojRingli && pl.brojRingli <= 2) || pl.sirinaCm < 45 ? "mala" : "velika"; if (pl.indukciona != null) po.plocaTip = pl.indukciona ? "indukciona" : "obicna"; }
            const ms = p.uredjaji.masina;
            if (ms && ms.sirinaCm) po.masina = ms.sirinaCm < 52 ? 45 : 60;
            await projekti.sacuvaj(p);
            status.textContent = "";
            poruka("Mere uređaja su upisane – raspored je prilagođen.");
            posle();
        } catch (e) { status.textContent = "Traženje nije uspelo: " + e.message; }
        dugme.disabled = false;
    } }, "🔎 Nađi mere po šiframa");
    crtajRez();
    return h("section", { class: "karta" }, h("h2", {}, `Uređaji za ugradnju (${lista.length})`),
        h("p", { class: "opis" }, "Svi uređaji koji idu u ovu kuhinju. Šifru modela upišite kad je znate (i naknadno) – aplikacija nađe mere i prilagodi raspored. Menjaju se u ⚙ Raspored ili u merama."),
        ...polja, h("div", { class: "red" }, dugme), status,
        rezultati);
}
function karticaRendera(p, sl, m, cene) {
    const kljucRendera = p.id + "#render";
    const galerija = h("div", { class: "renderi" });
    const status = h("p", { class: "opis" });
    let izabranaSlika = (sl[0] && sl[0].id) || null;
    const izborSlike = h("div", { class: "slike mala" });
    const crtajIzbor = () => izborSlike.replaceChildren(...sl.map(s => h("button", { class: "slika" + (s.id === izabranaSlika ? " izabrana" : ""), onclick: () => { izabranaSlika = s.id; crtajIzbor(); } },
        h("img", { src: URL.createObjectURL(s.blob), alt: "" }))));
    async function prikaziRendere() {
        const lista = (await slike.zaProjekat(kljucRendera)).reverse();
        galerija.replaceChildren(...lista.map(s => {
            const url = URL.createObjectURL(s.blob);
            return h("div", { class: "render" }, h("img", { src: url, alt: "Render kuhinje" }),
                h("div", { class: "red" }, h("span", { class: "sitno rasiri" }, new Date(s.datum).toLocaleString("sr-RS")),
                    h("a", { class: "dugme", href: url, download: `MiSt-render-${(p.naziv || "kuhinja").replace(/[^\p{L}\p{N}_-]+/gu, "_")}.png` }, "⬇ Sačuvaj"),
                    h("button", { class: "opasno", "aria-label": "Obriši render", onclick: async () => { await slike.obrisi(s.id); prikaziRendere(); } }, "✕")));
        }));
    }
    const dugme = h("button", { class: "glavno", onclick: async () => {
        const slika = sl.find(s => s.id === izabranaSlika);
        if (m.privremeno) { poruka("Prvo izaberite dezene frontova i radnu ploču (korak 3)."); return; }
        dugme.disabled = true; status.textContent = "🎨 Besplatni AI crta kuhinju… (do 1 minut)";
        try {
            const plan = planProjekta(p);
            const r = obracunaj(plan, m, cene, { ...opcijeCene(p), rucice: p.planOpcije.rucice, ploca: p.planOpcije.ploca, plocaTip: p.planOpcije.plocaTip });
            const o = p.planOpcije;
            const opis = (o.oblik === "U" ? `U-shaped kitchen along three walls: left ${o.duzina} cm, front ${o.duzina2} cm, right ${o.duzina3} cm, two blind corners.` : o.oblik === "L" ? `L-shaped kitchen: left wall ${o.duzina} cm with ${o.sudoperaZid === "B" ? "hob" : "sink"}, front wall ${o.duzina2} cm with ${o.sudoperaZid === "B" ? "sink" : "hob"}, blind corner.` : `Straight kitchen along one wall, ${o.duzina} cm, sink ${o.sudopera}.`)
                + ` Lower cabinets: ${plan.donjiRed.filter(e => !e.prazno).map(e => e.naziv).join(", ")}.` + (o.gornji !== false ? " Wall cabinets above the lower ones (hood cabinet above the hob)." : " No wall cabinets.");
            // besplatni render (Pollinations): nova slika iste kuhinje po opisu rasporeda, dezena i prostora
            const an = (p.ai && p.ai.analiza && p.ai.analiza.stil) || {};
            const opisCeo = opis + ` Lower and tall cabinet fronts: ${engleski(m.front.n)}.` + (m.gornji ? ` Wall cabinet fronts: ${engleski(m.gornji.n)}.` : "") + ` Worktop: ${engleski(m.radna.n)}.`
                + (o.rucice === false ? " Handleless fronts." : " Slim metal handles.") + (o.led !== false ? " LED strip lights under wall cabinets." : "")
                + ` Appliances: ${r.uredjaji.slice(0, 5).join(", ")}.` + (an.pod ? ` Floor: ${an.pod}.` : "") + (an.zidovi ? ` Walls: ${an.zidovi}.` : "") + ` Room height ${p.visina || 260} cm.`;
            const { blob } = await ai.render(opisCeo, { sirina: 1024, visina: 768 });
            await slike.dodaj(kljucRendera, blob);
            status.textContent = "";
            await prikaziRendere();
        } catch (e) { status.textContent = "Render nije uspeo: " + e.message; }
        dugme.disabled = false;
    } }, "🎨 Napravi realistični render");
    crtajIzbor(); prikaziRendere();
    return h("section", { class: "karta" }, h("h2", {}, "🎨 Realistični render"),
        h("p", { class: "opis" }, "Besplatni AI (Pollinations) crta realističnu sliku kuhinje po izabranom rasporedu i dezenima – slika je ilustracija, tačan raspored je na 3D nacrtu."),
        h("div", { class: "red" }, dugme), status, galerija);
}

// AI: tri predloga RASPOREDA (dezene bira korisnik posle) – prikazuju se jedan po jedan, strelicama ‹ ›
const saSistemom = (p, o) => { const po = p.planOpcije || {}; return po.otvaranje ? postaviOtvaranje(o, otvaranje(po)) : o; };   // AI predlog menja raspored, ne i izabrane „Ručice“
async function primeniPredlog(p, pr) {
    p.planOpcije = saSistemom(p, { ...opcijePlana(p), ...pr.plan });
    p.rucniRaspored = null;
    p.ai.izabran = pr;
    await projekti.sacuvaj(p);
    poruka("Izabran raspored: " + pr.naziv);
    prikazi();
}
function opisPlana(o) {
    o = { ...OPCIJE_PLANA, ...o };
    return [o.oblik === "U" ? `П: ${mmTxt(o.duzina)} + ${mmTxt(o.duzina2)} + ${mmTxt(o.duzina3)}` : o.oblik === "L" ? `L: ${mmTxt(o.duzina)} + ${mmTxt(o.duzina2)}` : `ravna ${mmTxt(o.duzina)}`,
        `sudopera ${o.oblik !== "ravna" ? ({ A: "na levom", B: "na čeonom", C: "na desnom" }[o.sudoperaZid] || "na levom") + " zidu, " : ""}${o.sudopera === "odvod" ? "kod odvoda" : o.sudopera}`,
        o.masina ? `mašina ${mmTxt(o.masina)}${o.masinaTip === "samostojeca" ? " samostojeća" : ""}` : "bez mašine", o.rerna === "visokar" ? "rerna u visokaru" : o.rerna === "donji" ? "rerna ispod ploče" : "bez rerne",
        o.frizider === "ugradni" ? "ugradni frižider" : o.frizider === "samostojeci" ? "samostojeći frižider" : ""].filter(Boolean).join(" · ");
}
// Korak 4 – drugi prolaz: analiza slika + POTVRĐENIH mera (+ prostor iz SketchUp-a) → priključci, preporuke, pitanja za raspored
function karticaAnalizeMera(p, sl, posle) {
    p.ai = p.ai || { odgovori: {} };
    const am = p.ai.analizaMere;
    const status = h("p", { class: "opis", style: "margin:0" });
    const dugme = h("button", { class: am ? "" : "glavno", onclick: async () => {
        if (!(p.mere && p.mere.potvrdjeno)) { poruka("Prvo potvrdite mere prostora (korak 3)."); return; }
        dugme.disabled = true;
        const kraj = brojac(dugme, sl.length ? "🤖 AI pregleda slike i mere" : "🤖 AI pregleda mere");
        status.textContent = "Ne zatvarajte aplikaciju – obično traje 1–3 minuta.";
        try {
            const a = await ai.analizaMere(p, sl).finally(kraj);
            p.ai.analizaMere = { ...a, datum: new Date().toISOString(), saSlikama: sl.length };
            await projekti.sacuvaj(p);
            status.textContent = "";
            if (posle) posle();
        } catch (e) { status.textContent = "AI nije uspeo: " + e.message; dugme.disabled = false; }
    } }, am ? "🤖 Ponovi analizu slika i mera" : sl.length ? "🤖 Analiziraj slike i mere" : "🤖 Analiziraj mere");
    const mm = v => v == null ? "?" : `${Math.round(v * 10)}mm`;
    const pr = (am && am.prikljucci) || {};
    const prik = am ? [["Voda", pr.voda], ["Odvod", pr.odvod], ["Struja", pr.jakaStruja], ["Aspirator", pr.aspirator]]
        .filter(([, v]) => v).map(([n, v]) => `${n}: ${v.odLevogUglaCm != null ? (v.zid && v.zid !== "A" ? `zid ${v.zid}, ` : "") + mm(v.odLevogUglaCm) + " od levog ugla" : v.vidi_se ? "vidi se" : "ne vidi se"}`) : [];
    return h("section", { class: "karta analiza-mera" }, ...bez(
        h("div", { class: "red" }, dugme),
        status,
        am ? h("div", { class: "napomena" },
            h("b", {}, (am.tipProstora === "stara_kuhinja" ? "Postojeća kuhinja" : "Prazan prostor") + ` · analiza po tačnim merama` + (am.saSlikama ? ` i ${am.saSlikama} slika` : "")),
            prik.length ? h("div", { class: "sitno" }, prik.join(" · ")) : null,
            (am.preporuke || []).length ? h("ul", { class: "sitno", style: "margin:4px 0 0;padding-left:18px" }, am.preporuke.map(x => h("li", {}, x))) : null,
            am.napomena ? h("div", { class: "sitno" }, am.napomena) : null)
            : h("p", { class: "sitno", style: "margin:0" }, sl.length ? "2. prolaz: AI ponovo gleda slike, ali sada sa vašim izmerenim merama – tačno određuje priključke i postavlja pitanja za bolji raspored." : "Nema slika: AI radi po izmerenim merama" + (p.prostor ? " i crtežu prostora iz SketchUp-a." : "."))));
}
function karticaPredloga(p, sl, baza, cene, m) {
    p.ai = p.ai || { odgovori: {} };
    const status = h("p", { class: "opis", style: "margin:0" });
    const omot = h("div", { class: "predlog-jedan rasiri" });
    const st = karticaPredloga.stanje || (karticaPredloga.stanje = { i: 0, pogled: "spreda" });
    const napravi = async () => {
        if (!(p.mere && p.mere.potvrdjeno)) { poruka("Prvo potvrdite mere prostora (korak 3)."); return; }   // slike nisu obavezne (SketchUp: prostor iz modela)
        omot.querySelectorAll("button").forEach(b => b.disabled = true);
        const kraj = brojac(status, "🤖 AI pravi tri rasporeda");
        try {
            const r = await ai.predlozi(p, sl).finally(kraj);
            const mr = p.mere;                                   // predlozi moraju tačno da poštuju izmerene mere
            p.ai.predlozi = (r.predlozi || []).map(pr => ({ ...pr, plan: { ...pr.plan, duzina: mr.duzina, oblik: mr.oblik, duzina2: mr.oblik !== "ravna" ? mr.duzina2 : pr.plan.duzina2, duzina3: mr.oblik === "U" ? mr.duzina3 : pr.plan.duzina3 } }));
            p.ai.izabran = null; st.i = 0; await projekti.sacuvaj(p);
            status.textContent = p.ai.predlozi.length ? "" : "AI nije vratio predloge.";
        } catch (e) { status.textContent = "AI nije uspeo: " + e.message; }
        crtaj();
    };
    function crtaj() {
        const predlozi = p.ai.predlozi || [];
        if (!predlozi.length) {
            const am = p.ai.analizaMere;
            const pitanja = (am && am.pitanja) || [];
            const ostalo = pitanja.filter(q => !p.ai.odgovori[q.id]).length;
            omot.replaceChildren(...bez(h("h2", {}, "🤖 Predlozi rasporeda"),
                karticaAnalizeMera(p, sl, crtaj),
                am && pitanja.length ? pitanjaJednoPoJedno(p, pitanja, () => { if (!pitanja.some(q => !p.ai.odgovori[q.id])) crtaj(); }) : null,
                h("p", { class: "opis" }, am ? (ostalo ? `Odgovorite na pitanja (još ${ostalo}), pa napravite rasporede – AI ih pravi po tačnim merama i vašim odgovorima.` : "AI pravi tri rasporeda po tačnim merama, analizi i vašim odgovorima. Izaberete jedan – dezene birate u sledećem koraku, a cenu vidite na kraju.")
                    : "Prvo analiza slika i mera (2. prolaz), pa tri rasporeda. Možete i odmah – tada AI radi samo po merama."),
                h("button", { class: am ? "glavno" : "", onclick: napravi }, "🤖 Napravi tri rasporeda"),
                h("button", { onclick: () => primeniPredlog(p, { naziv: "Osnovni raspored", opis: "", plan: {} }) }, "Nastavi bez AI (osnovni raspored)"),
                status));
            return;
        }
        st.i = Math.min(st.i, predlozi.length - 1);
        const pr = predlozi[st.i];
        const plan = napraviPlan(saSistemom(p, { ...opcijePlana(p), ...pr.plan, visinaProstora: p.visina }));
        omot.replaceChildren(...[
            h("div", { class: "listanje" }, h("b", {}, pr.naziv),
                h("button", { class: "cip", onclick: () => otvoriList(pr.naziv, h("p", {}, pr.opis || ""), h("p", { class: "sitno" }, opisPlana(pr.plan))) }, "ℹ")),
            h("p", { class: "sitno", style: "margin:0" }, opisPlana(pr.plan)),
            h("div", { class: "cipovi pogledi" }, ...[["spreda", "Spreda"], ["perspektiva", "Skica 3D"], ["render", "3D"]].map(([k, t]) =>
                h("button", { class: "cip" + (st.pogled === k ? " aktivan" : ""), onclick: () => { st.pogled = k; crtaj(); } }, t)), dugmeVrata(crtaj), dugmeKupac(() => kupacPlana(plan, m, pr.naziv, false, p))),
            (() => { const d = h("div", { class: "crtez rasiri" });
                if (st.pogled === "spreda") d.append(crtajSpreda(plan, m.front, m.gornji, { radna: m.radna, deko: m.deko, dekoGornji: m.dekoGornji, obloga: m.obloga, bezVrata: PREGLED.bezVrata }));
                else rotacija3D(d, kamera => crtajPerspektiva(plan, m.front, m.gornji, m.radna, st.pogled === "render" ? "render" : "skica", { kamera, deko: m.deko, dekoGornji: m.dekoGornji, obloga: m.obloga, bezVrata: PREGLED.bezVrata }));
                return d; })(),
            m.privremeno ? null : trakaDezena(m),
            h("div", { class: "listanje" },
                h("button", { disabled: st.i === 0, onclick: () => { st.i--; crtaj(); } }, "‹"),
                h("span", { class: "broj" }, `${st.i + 1} / ${predlozi.length}`),
                h("button", { disabled: st.i >= predlozi.length - 1, onclick: () => { st.i++; crtaj(); } }, "›"),
                h("button", { class: "glavno rasiri", onclick: () => primeniPredlog(p, pr) }, "✓ Izaberi ovaj")),
            h("div", { class: "listanje" }, status, h("button", { class: "cip", onclick: napravi }, "↻ Nova tri"))].filter(x => x != null));
    }
    crtaj();
    return omot;
}
// ---------- PDF izveštaj (kupac + montaža), čuva se u telefonu (Preuzimanja) ----------
function preuzmiBlob(blob, ime) {
    const a = h("a", { href: URL.createObjectURL(blob), download: ime }); document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000);
}
// PDF: izbor – sačuvaj, štampaj (sistemski dijalog štampe: Wi-Fi štampač telefona/računara) ili pošalji; ostali fajlovi se odmah čuvaju
function sacuvajBlob(blob, ime) {
    if (!/\.pdf$/i.test(ime)) return preuzmiBlob(blob, ime);
    const fajl = new File([blob], ime, { type: "application/pdf" });
    const moze = !!(navigator.canShare && navigator.canShare({ files: [fajl] }));
    const l = otvoriList("📄 PDF je spreman",
        h("p", { class: "opis" }, ime),
        h("div", { class: "pdf-izbor" },
            h("button", { class: "glavno", onclick: async () => { l.remove(); try { await prikaziPdf(blob, ime); } catch (er) { poruka("Pregled nije uspeo: " + er.message); } } }, "👁 Prikaži"),
            h("button", { class: "glavno", onclick: () => { preuzmiBlob(blob, ime); poruka("📄 PDF je sačuvan (Preuzimanja)."); l.remove(); } }, "💾 Sačuvaj PDF"),
            h("button", { class: "glavno", onclick: async e => { const d = e.currentTarget; d.disabled = true; try { await stampajPdf(blob); } catch (er) { poruka("Štampa nije uspela: " + er.message); } d.disabled = false; } }, "🖨 Štampaj"),
            moze ? h("button", { onclick: () => navigator.share({ files: [fajl], title: ime }).catch(() => { }) }, "📤 Pošalji (Viber, e-pošta…)") : null),
        h("p", { class: "opis" }, "🖨 Štampaj otvara dijalog štampe uređaja: izaberite štampač na Wi-Fi mreži (na telefonu: Android „Štampanje“ / iPhone AirPrint)."));
}
// štampa PDF-a: strane PDF-a su JPEG slike (pdfIzStranica) – izvade se i štampaju preko skrivenog okvira, po jedna na A4 strani
async function stranePdf(blob) {
    const u8 = new Uint8Array(await blob.arrayBuffer()), t = new TextDecoder("latin1").decode(u8), strane = [];
    for (const m of t.matchAll(/\/DCTDecode \/Length (\d+) >>\nstream\n/g)) { const od = m.index + m[0].length; strane.push(URL.createObjectURL(new Blob([u8.slice(od, od + Number(m[1]))], { type: "image/jpeg" }))); }
    if (!strane.length) throw new Error("PDF nema strane");
    return strane;
}
// 👁 pregled PDF-a pre štampe: sve strane jedna ispod druge, u veličini ekrana
async function prikaziPdf(blob, ime) {
    const strane = await stranePdf(blob);
    otvoriList("👁 " + ime, h("p", { class: "opis" }, `${strane.length} ${strane.length === 1 ? "strana" : strane.length < 5 ? "strane" : "strana"} – ovako će izgledati odštampano.`),
        h("div", { class: "pdf-pregled" }, ...strane.map((u, i) => h("figure", {}, h("img", { src: u, alt: `strana ${i + 1}` }), h("figcaption", { class: "sitno" }, `strana ${i + 1} / ${strane.length}`)))),
        h("div", { class: "pdf-izbor" }, h("button", { class: "glavno", onclick: async () => { try { await stampajPdf(blob); } catch (er) { poruka("Štampa nije uspela: " + er.message); } } }, "🖨 Štampaj"),
            h("button", { class: "glavno", onclick: () => { preuzmiBlob(blob, ime); poruka("📄 PDF je sačuvan (Preuzimanja)."); } }, "💾 Sačuvaj PDF")));
}
async function stampajPdf(blob) {
    const strane = await stranePdf(blob);
    document.querySelectorAll("iframe.stampa").forEach(f => f.remove());
    const okvir = h("iframe", { class: "stampa", style: "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0" });
    document.body.append(okvir);
    const d = okvir.contentDocument;
    d.open(); d.write(`<!doctype html><html><head><title>MiSt</title><style>@page{size:A4;margin:0}html,body{margin:0;padding:0}img{display:block;width:210mm;height:297mm;object-fit:contain;page-break-after:always;break-after:page}img:last-child{page-break-after:auto;break-after:auto}</style></head><body>${strane.map(u => `<img src="${u}">`).join("")}</body></html>`); d.close();
    await Promise.all([...d.images].map(im => im.complete ? null : new Promise(ok => { im.onload = im.onerror = ok; })));
    okvir.contentWindow.focus(); okvir.contentWindow.print();
    setTimeout(() => { strane.forEach(u => URL.revokeObjectURL(u)); okvir.remove(); }, 120000);
}
// naziv bez nepotrebnih brojeva (UUID i dugi heks kodovi iz imena SketchUp/CSV fajla), donja crta → razmak
const ocistiNaziv = t => String(t || "").replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, " ").replace(/\b[0-9a-f]{12,}\b/gi, " ")
    .replace(/_+/g, " ").replace(/\s*-\s*$/, "").replace(/\s{2,}/g, " ").trim();
const NAZIVI_DOKUMENATA = { ponuda: "Ponuda", "interni-obracun": "Obračun i nabavka", "krojna-lista": "Krojna lista", montaza: "Montaža" };
const imePdf = (p, deo) => imeFajla(p, "pdf", NAZIVI_DOKUMENATA[deo] || deo);
// ime fajla: kupac - projekat - datum - dokument (npr. „Mica Proba - Kuhinja - 08.12.2026 - Ponuda.pdf“)
const imeFajla = (p, nastavak, dokument = "") => {
    const kupac = ocistiNaziv(p.vrsta === "kupac" ? p.naziv : p.kupacNaziv), projekat = p.vrsta === "kupac" ? "" : ocistiNaziv(p.naziv) || ikonaStavke(p);
    const d = new Date(), datum = `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
    const delovi = [kupac, projekat && projekat !== kupac ? projekat : "", datum, dokument].filter(Boolean);
    return delovi.join(" - ").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s{2,}/g, " ").trim() + "." + nastavak;
};
// ===== Projekat „Iz SketchUp-a / CSV“: delovi iz ručno nacrtanog modela ili krojne liste OpenCutList-a =====
const jeZid = d => d.debljina > 6 && d.duzina >= 180 && d.sirina >= 100;   // zid ili pod prostorije
// u listu ulaze samo dezeni iz cenovnika (i ogledalo); ostale ploče su „izostavljene“, zidovi se ne vode
function razdvojDelove(svaki, svi) {
    const izostavljeni = [], delovi = (svaki || []).filter(d => { if (jeOgledalo(d)) return true; const ok = jePloca(d) && !!dezenPoImenu(d.materijal || "", svi); if (!ok && !jeZid(d)) izostavljeni.push(d); return ok; });
    return { delovi, izostavljeni };
}
// isti dezen, a drugačije napisan naziv u SketchUp-u (sa šifrom na kraju, „…1“, stari naziv): u projektu je jedan dezen, pa su i table i cena zajedno
// nazivi iz modela ostaju u d.matSU (po njima se ploča nalazi u SketchUp-u); model se ne menja. Vraća true ako je nešto ujednačeno.
const naziviUModelu = d => d.matSU && d.matSU.length ? d.matSU : [d.materijal || ""];
function ujednaciDezene(p, svi) {
    const po = new Map(), deb = new Map(); let promena = false;
    for (const d of p.delovi || []) deb.set(d.materijal, Math.min(deb.get(d.materijal) ?? 99, jeSpojen(d) ? 1.8 : Number(d.debljina) || 1.8));   // materijal koji je samo na debelim (radnim) pločama ne spaja se sa univerom iste šifre
    for (const d of p.delovi || []) { if (jeOgledalo(d) || !d.materijal) continue; const dz = dezenPoImenu(d.materijal, svi); if (!dz) continue; const k = dz.s + "|" + dz.n + "|" + (/radna/i.test(d.materijal) || deb.get(d.materijal) >= 2.5 ? "R" : ""); if (!po.has(k)) po.set(k, { dz, l: [] }); po.get(k).l.push(d); }
    for (const { dz, l } of po.values()) {
        const imena = [...new Set(l.map(d => d.materijal))]; if (imena.length < 2) continue;
        const ime = `${dz.s} - ${dz.n}`;   // pun naziv iz cenovnika: obračun ga uvek prepoznaje kao isti artikal
        for (const d of l) if (d.materijal !== ime) { if (p.krojnaTable && p.krojnaTable[d.materijal]) { if (!p.krojnaTable[ime]) p.krojnaTable[ime] = p.krojnaTable[d.materijal]; } d.matSU = naziviUModelu(d); d.materijal = ime; promena = true; }
        for (const d of p.delovi) if (d.donja && imena.includes(d.donja)) d.donja = ime;
    }
    if (!promena) return false;
    const isti = new Map(), izlaz = [];                                         // ista ploča sa dva naziva istog dezena: jedan red
    for (const d of p.delovi) { const k = JSON.stringify([d.naziv, d.element || "", d.duzina, d.sirina, d.debljina, d.materijal, ["d1", "d2", "s1", "s2"].map(s => (d.kant || {})[s] || ""), d.donja || ""]), x = isti.get(k);
        if (x) { x.matSU = [...new Set([...naziviUModelu(x), ...naziviUModelu(d)])]; x.kol = (x.kol || 1) + (d.kol || 1); } else { isti.set(k, d); izlaz.push(d); } }
    p.delovi = izlaz; return true;
}
// pre uvlačenja iz SketchUp-a (izbor korisnika 21.12.): spisak dezena (ploče, radne ploče) i traka iz modela sa cenama – cene se mogu promeniti pre nego što se projekat napravi
function cenePreUvlacenja(delovi, svi) {
    return new Promise(gotovo => {
        const r = obracunSpoljni(delovi, svi, {}, { ...obracunIzPodesavanja() }), st = r.stavke.filter(x => ["Ploče", "Radna ploča", "Kant"].includes(x.grupa));
        if (!st.length) { gotovo({}); return; }
        const rucne = {}, red = x => h("label", { class: "polje jedinica", style: "margin:0" }, h("span", {}, `${x.naziv} · ${String(x.kol).replace(".", ",")} ${x.jed}`),
            h("input", { type: "number", inputmode: "decimal", min: 0, step: "any", value: Math.round(x.cena * 100) / 100, onchange: e => { const v = e.target.value; if (v === "") delete rucne[x.naziv]; else rucne[x.naziv] = Number(v); } }), h("span", {}, `din/${x.jed}`));
        const grupa = (naslov, g) => { const l = st.filter(x => x.grupa === g); return l.length ? h("section", { class: "karta" }, h("h2", {}, naslov), ...l.map(red)) : null; };
        const l = otvoriList("💲 Cene pre uvlačenja iz SketchUp-a",
            h("p", { class: "opis" }, "Ovo su dezeni i trake iz modela sa cenama iz kataloga i ⚙ Podešavanja. Promenite cenu gde treba, pa „✓ Gotovo“ – projekat se pravi sa ovim cenama (važe samo za ovaj projekat)."),
            grupa("Ploče (dezeni)", "Ploče"), grupa("Radne ploče", "Radna ploča"), grupa("Trake (kant)", "Kant"));
        l.zatvori = () => gotovo(rucne);
    });
}
async function noviSpoljni(naziv, sviDelovi, izvor, skice = null) {
    const s = podesavanja();
    const svi = (await dezeni()).dezeni, { delovi, izostavljeni } = razdvojDelove(sviDelovi, svi);   // uvlače se samo dezeni (i ogledalo); ostalo se ne uvlači i ne obračunava
    const p = { id: noviId(), vrsta: "spoljni", izvor, naziv: ocistiNaziv(naziv) || "Kuhinja iz SketchUp-a", delovi, izostavljeni, napravljen: new Date().toISOString(), visina: null, lokacija: null,
        dezeni: {}, ceneOpcije: { procenat: s.procenat, spratCena: s.spratCena }, ceneRucne: await cenePreUvlacenja(delovi, svi) };
    await kupacZaUvoz(p);
    ujednaciDezene(p, svi);
    if (skice) { await sacuvajSkice(p, skice); dodeliRazlike(p); }
    await projekti.sacuvaj(p);
    return p;
}
// skica iz SketchUp-a: { slike: [{ naziv, slika: dataURL }], mere: { sirina, dubina, visina } (cm) } – slike u bazi slika projekta, natpisi i mere u projektu
async function sacuvajSkice(p, skice) {
    const sl = (skice && skice.slike) || [];
    p.skice = { natpisi: [], mere: skice && skice.mere || null, polozaj: [], elementi: [], pv: skice && skice.pv || 1 };
    if (skice && Array.isArray(skice.ploce3d) && skice.ploce3d.length) { p.skice.p3 = skice.ploce3d; p.skice.g3 = skice.grupe || {}; if (skice.roditelji) p.skice.gr = skice.roditelji; if (skice.koren) p.skice.koren = skice.koren; if (Array.isArray(skice.prostor)) p.skice.prostor = skice.prostor; if (Array.isArray(skice.app) && skice.app.length) p.skice.app = skice.app; if (skice.oznake && Object.keys(skice.oznake).length) p.skice.ozn = skice.oznake; }   // ploče u prostoru: skicu crta aplikacija   // pv 2: tačni položaji (dodatak 1.35.0+)
    for (const x of sl) { if (!x || !/^data:image\//.test(x.slika || "")) continue; await slike.dodaj(p.id, await (await fetch(x.slika)).blob()); p.skice.natpisi.push(x.naziv || ""); p.skice.polozaj.push(Array.isArray(x.delovi) ? x.delovi : null); p.skice.elementi.push(Array.isArray(x.elementi) ? x.elementi : null); await new Promise(r => setTimeout(r, 5)); }
    if (!p.skice.polozaj.some(Boolean)) delete p.skice.polozaj;
    if (!p.skice.elementi.some(Boolean)) delete p.skice.elementi;
}
const tekstMera = m => m ? `Spoljne mere: širina ${mm1(m.sirina)} mm × dubina ${mm1(m.dubina)} mm × visina ${mm1(m.visina)} mm` : "";
// redosled slika skice: perspektiva (3D) prva i krupno, pa bočno (dole levo) i spreda (dole desno), ostalo (stari „Odozgo“) posle
const RED_SKICE = n => { const i = ["3D pogled", "Bočno", "Spreda"].indexOf(n); return i < 0 ? 9 : i; };
// pogled slike (zum, okretanje, pomeranje) – pamti se u projektu i važi za ekran i sve PDF-ove: { z, a (rad), x, y (deo širine/visine) }
// pogled skice: zapamćen (zum i okretanje), inače sam – model na sredini i krupno (iz položaja ploča, dodatak 1.35.0+)
const pogledSkice = (p, i) => (p.skice && p.skice.pogled && p.skice.pogled[i]) || autoPogled(p, i);
function autoPogled(p, i) {
    const pol = p.skice && p.skice.pv >= 3 && p.skice.polozaj && p.skice.polozaj[i];
    if (!pol || !pol.length) return null;
    const t = pol.flatMap(x => (x.p || []).flat()); if (!t.length) return null;
    const x0 = Math.min(...t.map(q => q[0])), x1 = Math.max(...t.map(q => q[0])), y0 = Math.min(...t.map(q => q[1])), y1 = Math.max(...t.map(q => q[1]));
    const z = Math.min(6, 0.92 / Math.max(x1 - x0, y1 - y0, 0.01));
    if (z < 1.05) return null;
    return { z, a: 0, x: -z * ((x0 + x1) / 2 - 0.5), y: -z * ((y0 + y1) / 2 - 0.5) };
}
function nacrtajPogled(g, im, W, H, v) {
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2 + (v ? v.x : 0) * W, H / 2 + (v ? v.y : 0) * H); if (v) { g.rotate(v.a || 0); g.scale(v.z || 1, v.z || 1); }
    g.drawImage(im, -W / 2, -H / 2, W, H); g.restore();
}
function slikaSaPogledom(im, v) {
    if (!im || !v) return im;
    const c = document.createElement("canvas"); c.width = im.naturalWidth || im.width; c.height = im.naturalHeight || im.height;
    nacrtajPogled(c.getContext("2d"), im, c.width, c.height, v); return c;
}
async function slikeSkice(p) {
    if (!p.skice) return [];
    const sl = await slike.zaProjekat(p.id);
    const sve = await Promise.all(sl.map(async (s, i) => {
        const orig = await new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = URL.createObjectURL(s.blob); });
        return { i, naziv: p.skice.natpisi[i] || "", blob: s.blob, orig, slika: slikaSaPogledom(orig, pogledSkice(p, i)) };
    }));
    return sve.sort((a, b) => RED_SKICE(a.naziv) - RED_SKICE(b.naziv) || a.i - b.i);
}
// zum i okretanje slike skice: točkić miša = zum, levi taster + povlačenje = okretanje, desni (ili srednji) taster + povlačenje = pomeranje;
// na telefonu: jedan prst okreće, dva prsta zum i pomeranje. „Sačuvaj“ pamti pogled u projektu (ekran, ponuda, montaža, krojna).
function urediSkicu(p, x, posle) {
    const im = x.orig; if (!im) return;
    const W = im.naturalWidth, H = im.naturalHeight, v = { z: 1, a: 0, x: 0, y: 0, ...(pogledSkice(p, x.i) || {}) };
    const c = h("canvas", { class: "skica-platno" }); c.width = W; c.height = H;
    const g = c.getContext("2d"), crtaj = () => nacrtajPogled(g, im, W, H, v);
    const info = h("span", { class: "sitno" });
    const osvezi = () => { crtaj(); info.textContent = `zum ${Math.round(v.z * 100)}% · ugao ${Math.round(v.a * 180 / Math.PI)}°`; };
    const tacka = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
    const centar = () => [0.5 + v.x, 0.5 + v.y];
    const prsti = new Map(); let rezim = null, pre = null;
    c.addEventListener("contextmenu", e => e.preventDefault());
    c.addEventListener("wheel", e => { e.preventDefault(); v.z = Math.min(8, Math.max(0.2, v.z * Math.exp(-e.deltaY * 0.0015))); osvezi(); }, { passive: false });
    c.addEventListener("pointerdown", e => {
        c.setPointerCapture(e.pointerId); prsti.set(e.pointerId, tacka(e));
        rezim = prsti.size >= 2 ? "dva" : (e.button === 2 || e.button === 1 || e.shiftKey) ? "pomeri" : "okreni"; pre = null;
    });
    c.addEventListener("pointermove", e => {
        if (!prsti.has(e.pointerId)) return;
        prsti.set(e.pointerId, tacka(e));
        const t = [...prsti.values()];
        if (rezim === "dva" && t.length >= 2) {
            const sr = [(t[0][0] + t[1][0]) / 2, (t[0][1] + t[1][1]) / 2], ra = Math.hypot((t[0][0] - t[1][0]) * W, (t[0][1] - t[1][1]) * H);
            if (pre) { v.z = Math.min(8, Math.max(0.2, v.z * ra / Math.max(pre.ra, 1))); v.x += sr[0] - pre.sr[0]; v.y += sr[1] - pre.sr[1]; }
            pre = { sr, ra };
        } else if (rezim === "pomeri") {
            const s = tacka(e); if (pre) { v.x += s[0] - pre[0]; v.y += s[1] - pre[1]; } pre = s;
        } else if (rezim === "okreni") {
            const s = tacka(e), [cx, cy] = centar(), ug = Math.atan2((s[1] - cy) * H, (s[0] - cx) * W);
            if (pre != null) { let d = ug - pre; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; v.a += d; }
            pre = ug;
        }
        osvezi();
    });
    const pusti = e => { prsti.delete(e.pointerId); pre = null; rezim = prsti.size ? (prsti.size >= 2 ? "dva" : "okreni") : null; };
    c.addEventListener("pointerup", pusti); c.addEventListener("pointercancel", pusti);
    const dug = (t, f) => h("button", { class: "dugme sekundarno", onclick: () => { f(); osvezi(); } }, t);
    const l = otvoriList("🔍 " + (x.naziv || "Skica") + " – zum i okretanje",
        h("p", { class: "opis" }, "🖱 Točkić: zum · levi taster + povuci: okretanje · desni taster (ili Shift) + povuci: pomeranje. Na telefonu: jedan prst okreće, dva prsta zum i pomeranje. Pogled se pamti za ponudu, montažu i krojnu listu."),
        h("div", { class: "skica-urednik" }, c),
        h("div", { class: "cipovi" }, dug("↺ 90°", () => { v.a -= Math.PI / 2; }), dug("↻ 90°", () => { v.a += Math.PI / 2; }), dug("＋", () => { v.z = Math.min(8, v.z * 1.2); }), dug("－", () => { v.z = Math.max(0.2, v.z / 1.2); }),
            dug("⟲ Vrati", () => Object.assign(v, { z: 1, a: 0, x: 0, y: 0 })), info),
        h("button", { class: "dugme", onclick: async () => {
            p.skice.pogled = p.skice.pogled || [];
            p.skice.pogled[x.i] = (v.z === 1 && !v.a && !v.x && !v.y) ? null : { z: +v.z.toFixed(4), a: +v.a.toFixed(4), x: +v.x.toFixed(4), y: +v.y.toFixed(4) };
            await projekti.sacuvaj(p); l.remove(); if (posle) posle();
        } }, "💾 Sačuvaj pogled"));
    osvezi();
}
// ekran: skica iz SketchUp-a – perspektiva gore krupno, bočno dole levo, spreda dole desno; klik na sliku: zum i okretanje
// isticanje dela na skici (prelaz mišem preko dela u „2. Dezeni“): deo zeleno, ivice sa trakom crveno; položaji delova dolaze iz SketchUp-a uz skicu
let skiceNaEkranu = [], izabranRed = new Set();
const redoviDelova = new Map();   // ključ dela → red u listi „Delovi po dezenu i trake“ (za prelaz mišem preko skice)
// prelaz mišem preko skice: deo ispod miša (najmanja ploča koja sadrži tačku) se ističe na skici, a njegov red u listi postaje zelen i lista skroluje do njega
function deoIspodMisa(s, e) {
    const pol = s.p.skice && s.p.skice.polozaj && s.p.skice.polozaj[s.i]; if (!pol || !s.img.naturalWidth) return null;
    const r = s.img.getBoundingClientRect(), W = s.img.naturalWidth, H = s.img.naturalHeight, v = pogledSkice(s.p, s.i) || {};
    let x = (e.clientX - r.left) / r.width * W - (W / 2 + (v.x || 0) * W), y = (e.clientY - r.top) / r.height * H - (H / 2 + (v.y || 0) * H);
    const a = -(v.a || 0), z = v.z || 1; [x, y] = [(x * Math.cos(a) - y * Math.sin(a)) / z, (x * Math.sin(a) + y * Math.cos(a)) / z];
    const tx = (x + W / 2) / W, ty = (y + H / 2) / H;
    const unutra = poly => { let in_ = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > ty) !== (yj > ty) && tx < (xj - xi) * (ty - yi) / (yj - yi) + xi) in_ = !in_; } return in_; };
    const povrs = poly => Math.abs(poly.reduce((s2, [x1, y1], i) => { const [x2, y2] = poly[(i + 1) % poly.length]; return s2 + x1 * y2 - x2 * y1; }, 0));
    let naj = null;
    for (const d of pol) for (const poly of d.p || []) if (redoviDelova.has(d.k) && unutra(poly)) { const pv = povrs(poly); if (!naj || pv < naj.pv) naj = { k: d.k, g: d.g, pv }; }
    if (!naj) return null;
    const rd = redoviDelova.get(naj.k);
    if (!e.shiftKey || naj.g == null || !naj.g) return { redovi: [rd], d: rd.d };
    const kl = [...new Set(pol.filter(x => x.g === naj.g).map(x => x.k))].filter(k => redoviDelova.has(k));
    return { redovi: kl.map(k => redoviDelova.get(k)), d: rd.d, korpus: naj.g };
}
// osvežena skica iz SketchUp-a (dugme „🔄 Osveži skicu“): nove slike i položaji ploča za otvoreni projekat; model se ne menja
let projekatZaSkicu = null, dezeniZaOblacic = [], punoOsvezavanje = null;   // punoOsvezavanje: kliknuto je dugme, pa se osvežava i lista (ne samo crtež)
const autoSkica = new Set(), autoUListu = new Set();
// linije goda (pravac dezena) preko ploče: horiz = god po dužini (levo-desno), inače naviše; blago talasaste, sa strelicom i natpisom
function linijeGoda(x, y, W, H, horiz) {
    const n = 7, out = [], L = horiz ? W : H, P = horiz ? H : W;
    for (let i = 1; i <= n; i++) { const c = (P * i) / (n + 1), a = Math.min(6, P / (n + 1) / 3);
        const tacke = [0, 0.25, 0.5, 0.75, 1].map((t, j) => [t * L, c + (j % 2 ? a : -a) * (j === 0 || j === 4 ? 0 : 1)]);
        const pts = tacke.map(([u, v]) => horiz ? [x + u, y + v] : [x + v, y + u]);
        out.push(`<path d="M${pts[0].join(" ")} Q${pts[1].join(" ")} ${pts[2].join(" ")} T${pts[4].join(" ")}" fill="none" stroke="rgba(110,70,25,.75)" stroke-width="1.6"/>`); }
    const cx = x + W / 2, cy = y + H / 2 + (horiz ? -H / 4 : 0);
    out.push(horiz ? `<text x="${cx}" y="${y + 13}" text-anchor="middle" font-size="11" font-weight="700" fill="#6e4619" paint-order="stroke" stroke="#fff" stroke-width="3">⟷ god</text>`
        : `<text x="${x + 6}" y="${y + 14}" font-size="11" font-weight="700" fill="#6e4619" paint-order="stroke" stroke="#fff" stroke-width="3">↕ god</text>`);
    return out.join("");
}
// samo jedna ploča, krupno: kantovane ivice debelo u boji trake, naziv trake upisan uz svaku ivicu (D1 gore, D2 dole, Š1 levo, Š2 desno – kao u listi)
function crtezKomada({ naziv, element = "", dezen = "", dz = null, duzina, sirina, debljina, kant = {}, sifra = "", god = null, kol = 1 }) {
    const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"), VW = 660, VH = 320, MX = 132, Y0 = 82, Y1 = 280, NZ = NAZ_IVICA({ gx: god });
    const sk = Math.min((VW - 2 * MX) / Math.max(1, duzina), (Y1 - Y0) / Math.max(1, sirina)), W = Math.max(90, duzina * sk), H = Math.max(40, sirina * sk), x = (VW - W) / 2, y = (Y0 + Y1 - H) / 2, url = dz && (dz.slika || GOD_USP.get(dz.img) || dz.img), id = "kom" + Math.random().toString(36).slice(2, 8);
    const iv = { d1: [x, y, x + W, y], d2: [x, y + H, x + W, y + H], s1: [x, y, x, y + H], s2: [x + W, y, x + W, y + H] }, boja = s => kant[s] ? bojaKanta(kant[s], sifra) : "#a39c90", kratko = (t, n) => { t = String(t); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
    // Š1 i Š2 stoje pored ploče u 2–3 kratka reda, da se čitaju bez okretanja glave
    const prelomi = t => { const r = [""]; for (const w of String(t).split(/\s+/)) if ((r[r.length - 1] + " " + w).trim().length <= 13) r[r.length - 1] = (r[r.length - 1] + " " + w).trim(); else r.push(w); return r.slice(0, 4); };
    const sa = (s, tx, sidro) => { const r = kant[s] ? prelomi(kant[s]) : ["bez kanta"], y0 = y + H / 2 - r.length * 8 + 2; return `<text x="${tx}" y="${y0}" text-anchor="${sidro}" font-size="17" font-weight="800" fill="${boja(s)}">${NZ[s]}</text>` + r.map((q, i) => `<text x="${tx}" y="${y0 + 17 + i * 16}" text-anchor="${sidro}" font-size="14.5" font-weight="${kant[s] ? 700 : 400}" fill="${boja(s)}">${esc(q)}</text>`).join(""); };
    const go = (s, ty) => `<text x="${VW / 2}" y="${ty}" text-anchor="middle" font-size="15.5" font-weight="${kant[s] ? 700 : 400}" fill="${boja(s)}"><tspan font-size="17" font-weight="800">${NZ[s]}</tspan>  ${esc(kant[s] || "bez kanta")}</text>`;
    const el = h("div", { class: "komad-crtez" });
    el.innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(naziv).replace(/"/g, "&quot;")}">`
        + (url ? `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${W}" height="${H}"/></clipPath></defs>` : "")
        + `<text x="${VW / 2}" y="22" text-anchor="middle" font-size="17" font-weight="800" fill="#3a2c1c">${esc(kratko(naziv + (element ? " · " + element : ""), 62))}</text><text x="${VW / 2}" y="42" text-anchor="middle" font-size="14" fill="#6b5a45">${esc(kratko((kol > 1 ? kol + " kom · " : "") + (dezen || "bez materijala"), 74))}</text>`
        + `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="#e9dfcb" stroke="#4a3d30" stroke-width="1"/>` + (url ? (god === "s" ? `<g clip-path="url(#${id})"><image href="${esc(url)}" x="${x + W / 2 - H / 2}" y="${y + H / 2 - W / 2}" width="${H}" height="${W}" preserveAspectRatio="xMidYMid slice" transform="rotate(90 ${x + W / 2} ${y + H / 2})" opacity=".8"/></g>` : `<image href="${esc(url)}" x="${x}" y="${y}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})" opacity=".8"/>`) : "") + (god ? linijeGoda(x + 8, y + 7, W - 16, H - 14, god === "d") : "")
        + ["d1", "d2", "s1", "s2"].map(s => { const [a, b, c, d] = iv[s]; return `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${boja(s)}" stroke-width="${kant[s] ? 10 : 2}" ${kant[s] ? `stroke-linecap="square"` : `stroke-dasharray="6 5"`}/>`; }).join("")
        + go("d1", y - 13) + go("d2", y + H + 25) + sa("s1", x - 13, "end") + sa("s2", x + W + 13, "start")
        + `<text x="${VW / 2}" y="${y + H / 2 + 6}" text-anchor="middle" font-size="18" font-weight="800" fill="#1f1812" paint-order="stroke" stroke="#fffdf8" stroke-width="5" stroke-linejoin="round">${god === "s" ? `${mm1(sirina)} × ${mm1(duzina)}` : `${mm1(duzina)} × ${mm1(sirina)}`} × ${mm1(debljina)} mm</text></svg>`;
    return el;
}
// ---------- 🔄 Osveži iz SketchUp-a: mere, dezeni, trake i broj ploča se čitaju ponovo iz modela (model se ne menja) ----------
const osnovniKljuc = k => String(k).replace(/¦\d+(?=(\|\d+){3}$)/, "");   // ključ bez oznake razlike
const istiKant = (a, b) => ["d1", "d2", "s1", "s2"].every(s => ((a || {})[s] || "") === ((b || {})[s] || ""));
// ploče istog imena i mera, a različitog dezena ili traka: svaka vrsta dobija svoj ključ (¦2, ¦3…), da se na crtežu ne mešaju
function dodeliRazlike(p) {
    const po = new Map();
    for (const d of [...(p.delovi || []), ...(p.izostavljeni || [])]) { delete d.raz; const k = kljucSkice(d); if (!po.has(k)) po.set(k, []); po.get(k).push(d); }
    for (const l of po.values()) l.forEach((d, i) => { if (i) d.raz = i + 1; });
    for (const x of (p.skice && p.skice.p3) || []) { const k = osnovniKljuc(x.k), l = po.get(k); x.k = k; if (!l || l.length < 2) continue;
        x.k = kljucSkice(l.find(d => naziviUModelu(d).includes(x.mat) && istiKant(d.kant, x.kant)) || l.find(d => naziviUModelu(d).includes(x.mat)) || l[0]); }
}
// prozor i uređaji nisu ploče (isto pravilo kao u dodatku): prvo naziv dela, pa naziv dela i grupe
const VRSTE_NACRTA = [["van", /prozor|window/i], ["van", /rerna|ploča za kuvanje|ploca za kuvanje|frižider|frizider|aspirator uređaj|mašina za sudove|masina za sudove|sudopera \(uređaj\)|mikrotalas/i], ["", /radna|cokl|lajsn|mask|obloga|front|vrata|klapn|polic|fiok|bočn|bocn|stranic|dno|vrh|plafon|podnic|rasponk|leđa|ledja|korpus/i]];
function deloviIzNacrta(ploce, grupe) {
    const r = new Map();
    for (const x of ploce) {
        const t = osnovniKljuc(x.k).split("|"), naziv = t.slice(0, -3).join("|"), m = (x.m || t.slice(-3).map(v => v / 10)).map(Number), element = x.g ? String((grupe || {})[String(x.g)] || "") : "", kant = { ...(x.kant || {}) };
        if ((VRSTE_NACRTA.find(([, q]) => q.test(naziv)) || VRSTE_NACRTA.find(([, q]) => q.test(naziv + " " + element)) || [""])[0]) continue;
        const kl = JSON.stringify([naziv, m, x.mat || "", Object.entries(kant).sort(), x.gx || ""]), d = r.get(kl);
        if (d) d.kol++; else r.set(kl, { naziv, element, kol: 1, duzina: m[0], sirina: m[1], debljina: m[2], materijal: x.mat || "", kant, ...(x.mat2 ? { mat2: x.mat2 } : {}), ...(x.gx ? { gx: x.gx } : {}) });
    }
    return [...r.values()];
}
// šta se promenilo: [{ ikona, deo, staro, novo }]
function razlikeDelova(stari, novi) {
    const S = [...stari], out = [], ime = d => d.naziv + (d.element ? " · " + imeElementa(d.element) : ""), mer = d => [d.duzina, d.sirina, d.debljina].map(mm1).join("×"), kn = d => { const t = ["d1", "d2", "s1", "s2"].filter(s => (d.kant || {})[s]).map(s => s.toUpperCase().replace("S", "Š") + " " + d.kant[s]); return t.length ? t.join(", ") : "bez trake"; };
    const osn = d => osnovniKljuc(kljucSkice(d)), el = d => d.naziv + "|" + imeElementa(d.element), uzmi = f => { const i = S.findIndex(f); return i < 0 ? null : S.splice(i, 1)[0]; };
    // iste ploče se prvo izjednače; višak sa jedne i druge strane se uparuje dalje (od 6 istih frontova 3 prefarbana: „3 kom K003 → 107 SM“)
    let N = [];
    for (const n0 of novi) { const n = { ...n0 }, i = S.findIndex(a => osn(a) === osn(n) && a.materijal === n.materijal && istiKant(a.kant, n.kant)); if (i < 0) { N.push(n); continue; }
        const a = S[i], ak = a.kol || 1, m = Math.min(ak, n.kol); S.splice(i, 1); if (ak > m) S.push({ ...a, kol: ak - m, od: ak }); if (n.kol > m) N.push({ ...n, kol: n.kol - m, od: n.kol }); }
    for (const f of [(a, b) => osn(a) === osn(b) && a.materijal === b.materijal, (a, b) => osn(a) === osn(b), (a, b) => el(a) === el(b) && a.materijal === b.materijal, (a, b) => el(a) === el(b)]) {
        N = N.filter(n => { const s = uzmi(q => f(q, n)); if (!s) return true;
            if (osn(s) !== osn(n)) out.push({ ikona: "📏", deo: ime(n), staro: mer(s), novo: mer(n) });
            if (s.materijal !== n.materijal) out.push({ ikona: "🎨", deo: ime(n) + (n.kol > 1 ? ` (${n.kol} kom)` : ""), staro: s.materijal || "bez dezena", novo: n.materijal || "bez dezena" });
            if (!istiKant(s.kant, n.kant)) out.push({ ikona: "🎗", deo: ime(n), staro: kn(s), novo: kn(n) });
            if ((s.kol || 1) !== n.kol && !s.od && !n.od) out.push({ ikona: "#", deo: ime(n), staro: (s.kol || 1) + " kom", novo: n.kol + " kom" });
            return false; });
    }
    for (const n of N.filter(n => n.od)) out.push({ ikona: "#", deo: ime(n), staro: n.od - n.kol + " kom", novo: n.od + " kom" });
    for (const s of S.filter(s => s.od)) out.push({ ikona: "#", deo: ime(s), staro: s.od + " kom", novo: s.od - s.kol + " kom" });
    return [...out, ...N.filter(n => !n.od).map(n => ({ ikona: "➕", deo: ime(n), staro: "nema", novo: `${n.kol} × ${mer(n)} · ${n.materijal || "bez dezena"}` })), ...S.filter(s => !s.od).map(s => ({ ikona: "➖", deo: ime(s), staro: `${s.kol || 1} × ${mer(s)}`, novo: "nema u modelu" }))];
}
// ⬇ Osveži iz SketchUp-a – kuhinja / garderober iz aplikacije (izbor A, 21.12. – zamenjuje preuzimanje po korpusima):
// projekat postaje isti kao uvučen iz SketchUp-a (sve ploče tačno iz modela), a kuhinja iz aplikacije ostaje sačuvana kao kopija.
async function kuhinjaUSpoljni(p, nova) {
    const ime = p.naziv || ikonaStavke(p);
    const ok = await new Promise(res => { let g = false; const kraj = v => { if (g) return; g = true; l.remove(); res(v); };
        const l = otvoriList("⬇ Preuzmi kuhinju iz SketchUp modela",
            h("p", { class: "opis" }, `Sve ploče se uzimaju tačno iz modela (${(nova.ploce3d || []).length} ploča), isto kao kod projekata uvučenih iz SketchUp-a: krojna lista, cena, Raspored i Dezeni su posle po modelu. Raspored dalje menjate u SketchUp-u ili kartom „📦 Korpus“.`),
            h("div", { class: "red", style: "gap:.5rem;flex-wrap:wrap" }, h("button", { class: "glavno", onclick: () => kraj(true) }, "⬇ Preuzmi iz modela"), h("button", { onclick: () => kraj(false) }, "Odustani")));
        l.zatvori = () => kraj(false); });
    if (!ok) { poruka("Ništa nije promenjeno."); return; }
    p.izAplikacije = { vrsta: p.vrsta || "kuhinja", datum: new Date().toISOString() };   // bez kopije projekta (traženo 21.12.)
    if (p.vrsta !== "garderober") p.opcijeS = { ...(p.opcijeS || {}), kanta: opcijePlana(p).kanta ? "auto" : false };
    if (p.slobodni) { p.izAplikacije.slobodni = p.slobodni; delete p.slobodni; }
    if (p.oblogeZida) { p.izAplikacije.oblogeZida = p.oblogeZida; delete p.oblogeZida; }   // obloga je u modelu: dalje se vodi kao i ostale ploče iz modela
    p.vrsta = "spoljni"; p.izvor = "SketchUp (" + (p.izAplikacije.vrsta === "garderober" ? "garderober" : "kuhinja") + " iz aplikacije)"; p.delovi = []; p.kantIzmene = {}; p.izostavljeni = []; p.obrisaniDelovi = [];
    await osveziIzModela(p, nova);
}
// oblogu u uvučenom projektu vodi aplikacija: ploče obloge koje su već ubačene u model ne uvlače se još jednom
function bezObloge(nova) {
    const g3 = nova.grupe || {}, rod = nova.roditelji || {}, uOb = g => { for (let i = 0; g != null && i < 9; i++, g = rod[String(g)]) if (/obloga zida|element po meri/i.test(String(g3[String(g)] || ""))) return true; return false; };
    return { ...nova, ploce3d: (nova.ploce3d || []).filter(x => !uOb(x.g)) };
}
async function osveziIzModela(p, nova) {
    const saOblogom = jeUvucen(p) && imaDodatke(p), stareOz = saOblogom ? (p.delovi || []).filter(d => d.oz) : [], vratiOblogu = async () => { p.delovi = [...(p.delovi || []).filter(d => !d.oz), ...stareOz]; await obnoviOblogu(p); };   // dezen i trake obloge ostaju
    if (saOblogom) { nova = bezObloge(nova); p.delovi = (p.delovi || []).filter(d => !d.oz); if (p.skice && p.skice.p3) p.skice.p3 = p.skice.p3.filter(x => !x.oz); }
    const svi = (await dezeni()).dezeni, stareP3 = (p.skice && p.skice.p3) || [], kopija = x => JSON.parse(JSON.stringify(x)), pre = kopija({ delovi: p.delovi || [], izostavljeni: p.izostavljeni || [], obrisaniDelovi: p.obrisaniDelovi || [], skice: p.skice || null });
    const imaDz = m => !!m && (!!dezenPoImenu(m, svi) || jeOgledalo({ materijal: m })), staraBoja = new Map(stareP3.map(x => [osnovniKljuc(x.k), x.mat || ""]));
    const novi = deloviIzNacrta(nova.ploce3d, nova.grupe);
    // ploča koja u modelu nema dezen iz cenovnika, a dezen joj je dat u aplikaciji: ostaje izabrani dezen (osim ako je u modelu u međuvremenu prefarbana)
    for (const n of novi) { if (imaDz(n.materijal)) continue; const k = osnovniKljuc(kljucSkice(n)), s = pre.delovi.find(d => osnovniKljuc(kljucSkice(d)) === k && imaDz(d.materijal));
        if (s && (!n.materijal || staraBoja.get(k) === n.materijal)) { n.materijal = s.materijal; if (!Object.keys(n.kant).length) n.kant = { ...(s.kant || {}) }; } }
    // delovi koje je korisnik obrisao iz projekta ostaju obrisani
    for (const o of pre.obrisaniDelovi) { let ost = o.kol || 1; const k = osnovniKljuc(kljucSkice(o)); for (const n of novi) if (ost > 0 && osnovniKljuc(kljucSkice(n)) === k) { const u = Math.min(ost, n.kol); n.kol -= u; ost -= u; } }
    const r = razdvojDelove(novi.filter(n => n.kol > 0), svi); ujednaciDezene(r, svi);
    const dzId = m => { const d = dezenPoImenu(m || "", svi); return d ? d.s + " - " + nazivDezena(d) : m; }, poDz = l => l.map(d => ({ ...d, materijal: dzId(d.materijal) })), razlike = razlikeDelova(poDz(pre.delovi), poDz(r.delovi)), kljucevi = new Set(novi.map(n => osnovniKljuc(kljucSkice(n)))), imena = new Set(novi.map(n => n.naziv + "|" + imeElementa(n.element)));
    const broj = l => l.reduce((a, d) => a + (d.kol || 1), 0), bilo = stareP3.length || broj(pre.delovi), sada = nova.ploce3d.length;
    const isto = pre.delovi.filter(d => kljucevi.has(osnovniKljuc(kljucSkice(d))) || imena.has(d.naziv + "|" + imeElementa(d.element))).length / Math.max(1, pre.delovi.length);
    const stariK = new Set(pre.delovi.map(d => osnovniKljuc(kljucSkice(d)))), poznato = novi.filter(n => stariK.has(osnovniKljuc(kljucSkice(n)))).length / Math.max(1, novi.length);   // koliko pristiglih ploča već postoji u projektu
    if (pre.delovi.length && (isto < 0.4 || sada < bilo * 0.6) && !await pitajOsvezavanje(bilo, sada, poznato)) { if (saOblogom) await vratiOblogu(); poruka("Ništa nije promenjeno."); return; }
    const stareSlike = (await slike.zaProjekat(p.id)), pogled = p.skice && p.skice.pogled, primeni = async () => { filterKorpusa = null; if (saOblogom) await vratiOblogu(); await projekti.sacuvaj(p); await prikazi(); };
    if (!p.izAplikacije) for (const s of stareSlike) await slike.obrisi(s.id);   // kuhinja iz aplikacije: slike prostora ostaju
    await sacuvajSkice(p, nova); if (pogled) p.skice.pogled = pogled;
    // donja ploča spoja u drugom dezenu je izbor iz aplikacije (u modelu je spoj jedna ploča od 36 mm): ostaje i posle osvežavanja
    for (const s of pre.delovi.filter(donjaPloca)) { const k = osnovniKljuc(kljucSkice(s)), n = r.delovi.find(x => jeSpojen(x) && !x.donja && osnovniKljuc(kljucSkice(x)) === k && dzId(x.materijal) === dzId(s.materijal));
        if (n) n.donja = (r.delovi.find(x => dzId(x.materijal) === dzId(s.donja)) || { materijal: s.donja }).materijal; }
    for (const s of pre.delovi) if (s.gxR) for (const n of r.delovi) if (osnovniKljuc(kljucSkice(n)) === osnovniKljuc(kljucSkice(s))) n.gxR = s.gxR;   // god okrenut u aplikaciji ostaje
    p.delovi = r.delovi; p.izostavljeni = r.izostavljeni; dodeliRazlike(p); autoSkica.add(p.id); await primeni();
    if (!razlike.length) { poruka("✓ Osveženo iz SketchUp-a – lista je ista kao u modelu."); return; }
    if (!pre.delovi.length && p.izAplikacije) { poruka(`✓ Preuzeto iz SketchUp modela: ${broj(r.delovi)} ploča.`); return; }   // prvo preuzimanje kuhinje iz aplikacije: bez spiska „nove ploče“
    const vrati = async () => { for (const s of await slike.zaProjekat(p.id)) await slike.obrisi(s.id); for (const s of stareSlike) await slike.dodaj(p.id, s.blob);
        p.delovi = pre.delovi; p.izostavljeni = pre.izostavljeni; p.skice = pre.skice; if (!p.skice) delete p.skice; await primeni(); poruka("↩ Vraćeno kako je bilo pre osvežavanja."); };
    const N = { "🎨": "dezeni", "📏": "mere", "🎗": "trake", "#": "broj komada", "➕": "nove ploče", "➖": "obrisane iz modela" };
    const l = otvoriList("🔄 Osveženo iz SketchUp-a", h("p", { class: "opis" }, "Lista je sada ista kao u modelu. Promenjeno je:"),
        ...Object.entries(N).map(([ik, naziv]) => { const red = razlike.filter(x => x.ikona === ik); return red.length ? h("section", { class: "karta osv-grupa" }, h("h3", {}, `${ik} ${naziv} (${red.length})`),
            ...red.map(x => h("div", { class: "osv-red" }, h("b", {}, x.deo), h("span", {}, h("s", {}, x.staro), " → ", h("strong", {}, x.novo))))) : null; }),
        h("div", { class: "red", style: "gap:.5rem;flex-wrap:wrap" }, h("button", { class: "glavno", onclick: () => l.remove() }, "✓ U redu"), h("button", { onclick: async () => { l.remove(); await vrati(); } }, "↩ Vrati kako je bilo")));
}
// iz modela je stiglo mnogo manje ploča ili druge ploče: pita se pre izmene
function pitajOsvezavanje(bilo, sada, isto) {
    return new Promise(ok => {
        const slika = h("div", { class: "osv-slika" }), K = (x, y, b) => `<rect x="${x}" y="${y}" width="34" height="44" fill="${b ? "#d8a85b" : "none"}" stroke="${b ? "#5a3d18" : "#9a8f80"}" stroke-width="2" ${b ? "" : 'stroke-dasharray="5 4"'}/>`, drugi = isto < 0.4;
        slika.innerHTML = `<svg viewBox="0 0 360 120" role="img" aria-label="U aplikaciji ${bilo} ploča, iz SketchUp-a ${sada}"><rect width="360" height="120" rx="8" fill="#fbfaf7"/>${[0, 1, 2].map(i => K(20 + i * 36, 30, 1)).join("")}<text x="160" y="62" font-size="30" fill="#b3261e">→</text>${drugi ? [0, 1].map(i => `<rect x="${215 + i * 56}" y="44" width="52" height="30" fill="#87c8ff" stroke="#2b5d8a" stroke-width="2"/>`).join("") : [0, 1, 2].map(i => K(215 + i * 36, 30, i === 0)).join("")}<text x="74" y="98" text-anchor="middle" font-size="14" font-weight="700" fill="#3a2c1c">aplikacija: ${bilo} ploča</text><text x="270" y="98" text-anchor="middle" font-size="14" font-weight="700" fill="#3a2c1c">SketchUp: ${sada} ploča</text></svg>`;
        let gotovo = false; const kraj = v => { if (gotovo) return; gotovo = true; l.remove(); ok(v); };
        const l = otvoriList("⚠ Iz SketchUp-a stiže " + (drugi ? "drugačiji model" : "manje ploča"), slika,
            h("p", { class: "opis" }, drugi ? "Ploče se uglavnom ne poklapaju sa ovim projektom. Da li je u SketchUp-u otvoren pravi model?" : "Moguće je da je u SketchUp-u izabran samo jedan deo. Kliknite tamo na prazno (da ništa nije izabrano), pa osvežite ponovo."),
            h("div", { class: "red", style: "gap:.5rem;flex-wrap:wrap" }, h("button", { class: "glavno", onclick: () => kraj(false) }, "Ostavi kako je"), h("button", { onclick: () => kraj(true) }, `Ipak preuzmi (${sada} ploča)`)));
        l.zatvori = () => kraj(false);
        const prati = setInterval(() => { if (!l.isConnected) { clearInterval(prati); kraj(false); } }, 400);
    });
}
window.mistSkica = async json => {
    const puno = punoOsvezavanje; punoOsvezavanje = null;
    try { const p = projekatZaSkicu && await projekti.uzmi(projekatZaSkicu); if (!p) return;
        const pogled = p.skice && p.skice.pogled, novaSkica = JSON.parse(json);
        if (puno === p.id && p.vrsta !== "spoljni" && Array.isArray(novaSkica.ploce3d) && novaSkica.ploce3d.length) { await kuhinjaUSpoljni(p, novaSkica); return; }   // kuhinja / garderober iz aplikacije: projekat postaje kao uvučen, sve iz modela (izbor A, 21.12.)
        if (puno === p.id && Array.isArray(novaSkica.ploce3d) && novaSkica.ploce3d.length && novaSkica.ploce3d.every(x => x.m && x.mat != null)) { await osveziIzModela(p, novaSkica); return; }
        if (Array.isArray(novaSkica.ploce3d) && novaSkica.ploce3d.length && (p.delovi || []).length) {   // u SketchUp-u je otvoren drugi model: skica ovog projekta ostaje kakva je
            const kl = new Set(uskladiKljuceve(p, novaSkica.ploce3d).map(x => x.k)), ima = p.delovi.filter(d => kl.has(kljucSkice(d))).length;
            if (ima < p.delovi.length * 0.3) { poruka("Skica nije promenjena: u SketchUp-u je otvoren (ili izabran) drugi model, a ne ovaj projekat."); return; } }
        for (const s of await slike.zaProjekat(p.id)) await slike.obrisi(s.id);
        const saOb = jeUvucen(p) && imaDodatke(p); await sacuvajSkice(p, saOb ? bezObloge(novaSkica) : novaSkica); if (pogled) p.skice.pogled = pogled; if (saOb) await obnoviOblogu(p); dodeliRazlike(p);
        await projekti.sacuvaj(p); poruka("🔄 Skica osvežena" + (p.skice.polozaj ? " – ploče se sada obeležavaju na skici." : ".")); prikazi(); }
    catch (e) { poruka("Skica nije osvežena: " + e.message); }
};
function oznaciRed(r) {
    const novi = new Set(r ? r.redovi.map(x => x.el) : []);
    for (const el of izabranRed || []) if (!novi.has(el)) el.classList.remove("izabran");
    const prvi = r && r.redovi[0] && r.redovi[0].el, bio = prvi && prvi.classList.contains("izabran");
    for (const el of novi) el.classList.add("izabran");
    izabranRed = novi; ploca3dPod = r && r.x || null; istakniDeoNaSkici(r ? r.d : null);
    if (prvi && prvi.isConnected && !bio) prvi.scrollIntoView({ block: "center", behavior: "smooth" });
}
const mereG = (d, z = "×") => { const v = poGodu(d); return [v.duzina, v.sirina, v.debljina].map(mm1).join(z); };   // mere kao u krojnoj listi: prva je dužina, u pravcu goda
const NAZ_IVICA = d => godS(d) ? { d1: "Š1", d2: "Š2", s1: "D1", s2: "D2" } : { d1: "D1", d2: "D2", s1: "Š1", s2: "Š2" };   // oznake ivica prate dužinu (god)
// sličica ploče u listi (raspored, dezeni, jedan korpus): d = deo, god = dezen ima pravac (jednobojni nema linije), boja(traka)
function skicaPloce(d, god, boja) {
    // ploča leži dužom stranom vodoravno, u pravoj srazmeri; linije goda idu po dužini iz krojne liste (kod širokog fronta uspravno)
    const v = poGodu(d), k = v.kant || {}, lezi = v.duzina >= v.sirina, a = Math.max(v.duzina, v.sirina), b = Math.min(v.duzina, v.sirina), W = 84, H = Math.max(22, Math.min(52, Math.round(84 * b / Math.max(0.1, a)))), G = [3, 3, W - 3, 3], D = [3, H - 3, W - 3, H - 3], L = [3, 3, 3, H - 3], R = [W - 3, 3, W - 3, H - 3];
    const iv = lezi ? { d1: G, d2: D, s1: L, s2: R } : { d1: L, d2: R, s1: G, s2: D }, n = lezi ? Math.max(3, Math.round((H - 6) / 8)) : 9;
    const linije = !god ? "" : Array.from({ length: n }, (_, i) => { const t = (i + 1) / (n + 1), t2 = i % 2 ? 1.2 : -1.2; if (lezi) { const y = 3 + (H - 6) * t; return `<path d="M5 ${y} Q${W / 3} ${y + t2} ${W / 2} ${y} T${W - 5} ${y}"/>`; } const x = 3 + (W - 6) * t; return `<path d="M${x} 5 Q${x + t2} ${H / 3} ${x} ${H / 2} T${x} ${H - 5}"/>`; }).join("");
    const el = h("span", { class: "kroj-skica", ...(god ? { title: "Linije: pravac goda (dužina)", "data-god": lezi ? "vodoravno" : "uspravno" } : {}) });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect x="3" y="3" width="${W - 6}" height="${H - 6}" fill="${god ? "#E6CFA6" : "#C9D0DA"}"/>${god ? `<g fill="none" stroke="#7a4e1e" stroke-width="1.3">${linije}</g>` : ""}`
        + ["d1", "d2", "s1", "s2"].map(s => { const [x1, y1, x2, y2] = iv[s], t = k[s], c = t ? boja(t) : null; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c || "#777"}" stroke-width="${c ? 4 : 1.2}" ${c ? "" : 'stroke-dasharray="3 3"'}/>`; }).join("") + "</svg>";
    return el;
}
const kljucSkice = d => [d.naziv + (d.raz ? "¦" + d.raz : ""), Math.round(d.duzina * 10), Math.round(d.sirina * 10), Math.round(d.debljina * 10)].join("|");
// ---------- isticanje ploče na skici / nacrtu (prelaz mišem preko ploče u listi): korpus svetlo zeleno, ploča svetlo plavo, kant u dezenu tamno plavo, kant druge boje svetlo crveno;
// prozorčić sa podacima o iverici i kantovima stoji u okviru skice, sa strelicom ka ploči
const BOJA_IST = { korpus: "rgba(140,225,140,.30)", korpusL: "#3c9a3c", ploca: "rgba(135,200,255,.88)", plocaL: "#2b7bd0", kantDezen: "#123a8c", kantDrugi: "#ff8f8f", kantAbs: "#b3261e" };
const bezRazmaka = s => String(s || "").toUpperCase().replace(/[\s._-]+/g, "");
const kantUDezenu = (traka, sifra) => !!traka && !!sifra && bezRazmaka(traka).includes(bezRazmaka(sifra));   // „PVC 164PE“ i „164 PE PVC 0.5/22“ su u dezenu ploče 164 PE
const bojaKanta = (traka, sifra) => kantUDezenu(traka, sifra) ? BOJA_IST.kantDezen : /\bABS\b/i.test(String(traka)) ? BOJA_IST.kantAbs : BOJA_IST.kantDrugi;   // druga boja: PVC svetlo crveno, ABS tamno crveno
// sadržaj prozorčića: { naziv, element, dezen, mere, kant, sifra, god }
function sadrzajPloce(o) {
    const NZ = { d1: "D1", d2: "D2", s1: "Š1", s2: "Š2" }, k = o.kant || {};
    return [h("b", {}, o.naziv + (o.element ? " · " + o.element : "")),
        h("div", { class: "si-dezen" }, "🎨 Iverica: " + (o.dezen || "(bez materijala)")),
        h("div", { class: "sitno" }, o.mere + (o.god ? " · god " + o.god : "")),
        h("div", { class: "si-naslov" }, "🎗 Kantovi:"),
        ...["d1", "d2", "s1", "s2"].map(s => { const t = k[s], c = t ? bojaKanta(t, o.sifra) : null;
            return h("div", { class: "si-kant" }, h("span", { class: "si-boja", style: c ? `background:${c};border-color:${c}` : "" }), `${NZ[s]}: ${t || "bez kanta"}`); }),
        h("div", { class: "si-legenda" }, h("i", { style: `background:${BOJA_IST.korpus};border-color:${BOJA_IST.korpusL}` }), "korpus ", h("i", { style: `background:${BOJA_IST.ploca};border-color:${BOJA_IST.plocaL}` }), "ploča ",
            h("i", { style: `background:${BOJA_IST.kantDezen}` }), "kant u dezenu ", h("i", { style: `background:${BOJA_IST.kantDrugi}` }), "druga boja PVC ", h("i", { style: `background:${BOJA_IST.kantAbs}` }), "druga boja ABS")];
}
// prozorčić u okviru (kont) sa strelicom ka tački (px u okviru); sadrzaj null = ukloni
function infoNaSkici(kont, tacka, sadrzaj) {
    if (!kont) return;
    if (kont.infoTraka) { const t = kont.infoTraka; t.querySelector(".p3-podaci")?.remove(); t.classList.toggle("ima", !!sadrzaj); if (sadrzaj) t.append(h("div", { class: "p3-podaci" }, ...sadrzaj)); return; }   // 3D pregled: podaci ispod crteža
    kont.querySelectorAll(":scope > .skica-info, :scope > .skica-strelica").forEach(e => e.remove());
    if (!sadrzaj) return;
    kont.classList.add("skica-kontejner");
    const box = h("div", { class: "skica-info" }, ...sadrzaj); kont.append(box);
    const W = kont.clientWidth, y0 = kont.scrollTop, H = kont.clientHeight, bw = box.offsetWidth, bh = box.offsetHeight;
    // ugao vidljivog dela okvira koji ne pokriva ploču i najdalji je od nje
    const kand = [[6, y0 + 6], [W - bw - 6, y0 + 6], [6, y0 + H - bh - 6], [W - bw - 6, y0 + H - bh - 6]].map(([l, t]) => [Math.max(4, l), Math.max(y0 + 4, t)]);
    const pokriva = ([l, t]) => tacka && tacka.x > l - 14 && tacka.x < l + bw + 14 && tacka.y > t - 14 && tacka.y < t + bh + 14;
    const dalj = ([l, t]) => tacka ? Math.hypot(l + bw / 2 - tacka.x, t + bh / 2 - tacka.y) : -t;
    const [left, top] = [...kand].sort((p, q) => (pokriva(p) - pokriva(q)) || dalj(q) - dalj(p))[0];
    box.style.left = left + "px"; box.style.top = top + "px";
    if (!tacka) return;
    const ax = Math.max(left, Math.min(tacka.x, left + bw)), ay = Math.max(top, Math.min(tacka.y, top + bh));
    const NS = "http://www.w3.org/2000/svg", sv = document.createElementNS(NS, "svg");
    sv.setAttribute("class", "skica-strelica"); sv.setAttribute("width", kont.scrollWidth); sv.setAttribute("height", kont.scrollHeight);
    sv.innerHTML = `<defs><marker id="si-vrh" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#2b7bd0"/></marker></defs>`
        + `<line x1="${ax}" y1="${ay}" x2="${tacka.x}" y2="${tacka.y}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`
        + `<line x1="${ax}" y1="${ay}" x2="${tacka.x}" y2="${tacka.y}" stroke="#2b7bd0" stroke-width="2.5" marker-end="url(#si-vrh)"/>`
        + `<circle cx="${tacka.x}" cy="${tacka.y}" r="4" fill="#2b7bd0" stroke="#fff" stroke-width="1.5"/>`;
    kont.insertBefore(sv, box);
}
// SVG crtež (nacrt kuhinje, pregled korpusa): proj(x,y,z) → tačka u jedinicama crteža; korpusDelovi = ploče korpusa (null = korpus se ne crta);
// vraća sredinu ploče u jedinicama crteža
function istakniPlocuUSvg(svg, proj, korpusDelovi, d, sifra, osaG = null) {
    svg.querySelectorAll(".isticanje-ploce").forEach(e => e.remove());
    if (!d || !proj || !d.box) return null;
    const NS = "http://www.w3.org/2000/svg", g = document.createElementNS(NS, "g"); g.setAttribute("class", "isticanje-ploce"); g.setAttribute("pointer-events", "none");
    const poli = (pts, fill, stroke, w) => { const e = document.createElementNS(NS, "polygon"); e.setAttribute("points", pts.map(t => proj(...t).map(v => v.toFixed(2)).join(",")).join(" "));
        e.setAttribute("fill", fill); e.setAttribute("stroke", stroke); e.setAttribute("stroke-width", w); e.setAttribute("stroke-linejoin", "round"); e.setAttribute("vector-effect", "non-scaling-stroke"); g.append(e); };
    const sest = p => [0, 1, 2].flatMap(os => [stranaPloce(p, os, false), stranaPloce(p, os, true)]);
    if (korpusDelovi) for (const p of korpusDelovi) if (p !== d && p.box) for (const f of sest(p)) poli(f, BOJA_IST.korpus, BOJA_IST.korpusL, 0.8);
    for (const f of sest(d)) poli(f, BOJA_IST.ploca, BOJA_IST.plocaL, 1.6);
    const o = osePloce(d), k = d.kant || {};
    if (osaG != null && osaG !== o.deb) {                                      // god: linije na licima ploče u pravcu goda
        const b = d.box, v = [[b[0], b[1]], [b[2], b[3]], [b[4], b[5]]], druga = [0, 1, 2].find(i => i !== o.deb && i !== osaG);
        for (const c of v[o.deb]) for (let i = 1; i <= 6; i++) { const t = v[druga][0] + (v[druga][1] - v[druga][0]) * i / 7, A = [0, 0, 0], B = [0, 0, 0];
            A[o.deb] = B[o.deb] = c; A[druga] = B[druga] = t; A[osaG] = v[osaG][0]; B[osaG] = v[osaG][1];
            const [pa, pb] = [proj(...A), proj(...B)], ln = document.createElementNS(NS, "line");
            for (const [kk, vv] of Object.entries({ x1: pa[0], y1: pa[1], x2: pb[0], y2: pb[1], stroke: "rgba(30,70,130,.7)", "stroke-width": "1.2", "vector-effect": "non-scaling-stroke" })) ln.setAttribute(kk, vv); g.append(ln); }
    }
    for (const [s, os, plus] of [["d1", o.sir, true], ["d2", o.sir, false], ["s1", o.duz, true], ["s2", o.duz, false]]) if (k[s]) { const c = bojaKanta(k[s], sifra); poli(stranaPloce(d, os, plus), c, c, 4); }
    svg.append(g);
    const b = d.box, uglovi = [0, 1].flatMap(i => [2, 3].flatMap(j => [4, 5].map(l => proj(b[i], b[j], b[l]))));
    return [uglovi.reduce((a, t) => a + t[0], 0) / 8, uglovi.reduce((a, t) => a + t[1], 0) / 8];
}
// tačka crteža → px u okviru
function tackaUOkviru(svg, kont, a) {
    if (!a || !svg.getScreenCTM()) return null;
    const pt = svg.createSVGPoint(); pt.x = a[0]; pt.y = a[1];
    const c = pt.matrixTransform(svg.getScreenCTM()), r = kont.getBoundingClientRect();
    return { x: c.x - r.left - kont.clientLeft + kont.scrollLeft, y: c.y - r.top - kont.clientTop + kont.scrollTop };
}
// ploča iz modela na SVG crtežu u okviru kont; proj za ceo crtež (pregled korpusa) ili po korpusu (nacrt kuhinje: projZa(el))
function plocaModelaNaCrtezu(kont, x, model, { projZa, saKorpusom = true } = {}) {
    const svg = kont && kont.querySelector("svg");
    if (!svg) return;
    if (!x) { istakniPlocuUSvg(svg, null, null, null); infoNaSkici(kont, null, null); svg.querySelectorAll("[data-kl]").forEach(e => { e.style.display = "none"; }); return; }
    const d = x.d, mt = (model.materijali || {})[d.mat] || {}, o = osePloce(d), b = d.box;
    const osaG = mt.grain || ["D", "K", "T"].includes(mt.vrstaDezena) ? osaGoda(d, merePloce(d).map(v => Math.round(v * 100) / 100)) : null;
    const proj = projZa ? projZa(svg, x.el) : svg.mistP || null;
    const kl = svg.querySelectorAll("[data-kl]"); kl.forEach(e => { e.style.display = x.el.kljuc && e.getAttribute("data-kl") === x.el.kljuc ? "" : "none"; });
    const a = istakniPlocuUSvg(svg, proj, saKorpusom && !kl.length ? x.el.delovi : null, d, mt.sifra || "", osaG);
    infoNaSkici(kont, tackaUOkviru(svg, kont, a), sadrzajPloce({ naziv: d.naziv, element: x.el.naziv, dezen: mt.sifra ? `${mt.sifra} - ${mt.naziv || ""}` : d.mat,
        mere: osaG === o.sir ? `${mm1(o.sirina)} × ${mm1(o.duzina)} × ${mm1(o.debljina)} mm` : `${mm1(o.duzina)} × ${mm1(o.sirina)} × ${mm1(o.debljina)} mm`, kant: osaG === o.sir ? poGodu({ gx: "s", kant: d.kant || {} }).kant : d.kant || {}, sifra: mt.sifra || "",
        god: osaG == null ? null : "po dužini" }).concat(proj ? [] : [h("div", { class: "sitno" }, "Ploča nije nađena na crtežu.")]));
}
// nacrt kuhinje: korpus (kutija u nacrtu) ↔ ploče modela – lokalne mere korpusa se preslikavaju na zid (nazad, levo, desno)
function projNacrta(svg, el) {
    const kut = (svg.mistKutije || []).find(b => b.kl === el.kljuc); if (!kut || !svg.mistT) return null;
    const L = (el.delovi || []).filter(d => d.box); if (!L.length) return null;
    const bx = Math.min(...L.map(d => d.box[0])), by = Math.min(...L.map(d => d.box[2]));
    const mapa = kut.frontX ? (x, y, z) => [kut.x0 + (y - by), kut.y1 - (x - bx), z] : kut.frontXm ? (x, y, z) => [kut.x1 - (y - by), kut.y0 + (x - bx), z] : (x, y, z) => [kut.x0 + (x - bx), kut.y0 + (y - by), z];
    return (x, y, z) => svg.mistT(...mapa(x, y, z));
}
function istakniDeoNaSkici(d) {
    skiceNaEkranu = skiceNaEkranu.filter(s => s.img.isConnected);
    const sf = d ? sifraIz(d.materijal) : "", dz = d ? dezenPoImenu(d.materijal || "", dezeniZaOblacic || []) : null;
    const sadrzaj = d ? sadrzajPloce({ naziv: imeElementa(d.naziv) === "grupa bez naziva" ? "ploča bez naziva" : d.naziv, element: elementiDela(d), dezen: d.materijal, kant: poGodu(d).kant || {}, sifra: sf, god: imaPravacD(dz) ? "po dužini" : null,
        mere: `${d.kol || 1} × ${mereG(d, " × ")} mm` }) : null;
    skice3dNaEkranu = skice3dNaEkranu.filter(s => s.svg.isConnected);
    if (skice3dNaEkranu.length) {                                            // skica aplikacije (iz mera): isticanje i prozorčić na njoj
        for (const s of skiceNaEkranu) s.cv.style.display = "none";
        for (const s of skice3dNaEkranu) { infoNaSkici(s.kont, null, null);
            if (s.v3) {                                                     // 3D pregled: prikaže ceo element kome ploča pripada, ploča plavo
                const k = d && kljucSkice(d), x = d ? s.v3.nadji(q => ploca3dPod ? q.src === ploca3dPod : q.src.k === k) : null, a = s.v3.istakni(x, { skok: !ploca3dPod, isti: x && !ploca3dPod ? q => q.src.k === k : null });
                if (d && s.donji) s.donji(x, d);
                if (d) infoNaSkici(s.kont, a, a ? sadrzaj : [...sadrzaj, h("div", { class: "sitno" }, "Ploča nije nađena na skici.")]); continue; }
            const a = istakni3d(s.svg, d, sf, imaPravacD(dz));
            if (d && s.vrsta === "3d") infoNaSkici(s.kont, a ? tackaUOkviru(s.svg, s.kont, a) : null, a ? sadrzaj : [...sadrzaj, h("div", { class: "sitno" }, "Ploča nije nađena na skici.")]); }
        return;
    }
    let info = false;
    const okvir = s => s.img.closest(".karta-skice") || s.img.parentElement;
    for (const s of skiceNaEkranu) infoNaSkici(okvir(s), null, null);
    for (const s of skiceNaEkranu) {
        const kont = okvir(s);
        const pol = d && s.p.skice && s.p.skice.polozaj && s.p.skice.polozaj[s.i], x = pol && pol.find(y => y.k === kljucSkice(d));
        if (!x || !s.img.naturalWidth) { s.cv.style.display = "none"; continue; }
        const kor = x.g ? pol.filter(y => y.g === x.g) : [x], plo = kor.filter(y => y.k === x.k && (!x.g || y.g === x.g));
        const W = s.img.naturalWidth, H = s.img.naturalHeight, v = pogledSkice(s.p, s.i) || {}, cv = s.cv;
        cv.width = W; cv.height = H;
        Object.assign(cv.style, { display: "block", left: s.img.offsetLeft + "px", top: s.img.offsetTop + "px", width: s.img.offsetWidth + "px", height: s.img.offsetHeight + "px" });
        const g = cv.getContext("2d"), lw = W / 500 / (v.z || 1);
        g.save(); g.translate(W / 2 + (v.x || 0) * W, H / 2 + (v.y || 0) * H); g.rotate(v.a || 0); g.scale(v.z || 1, v.z || 1);
        const put = poly => { g.beginPath(); poly.forEach(([px, py], j) => g[j ? "lineTo" : "moveTo"](px * W - W / 2, py * H - H / 2)); g.closePath(); };
        for (const y of kor) if (!plo.includes(y)) for (const poly of y.p || []) { put(poly); g.fillStyle = BOJA_IST.korpus; g.fill(); g.strokeStyle = BOJA_IST.korpusL; g.lineWidth = lw; g.stroke(); }
        for (const y of plo) for (const poly of y.p || []) { put(poly); g.fillStyle = BOJA_IST.ploca; g.fill(); g.strokeStyle = BOJA_IST.plocaL; g.lineWidth = lw * 1.6; g.stroke();
            if (imaPravacD(dz) && poly.length === 4) {                     // god po dužini ploče: linije paralelne dužoj ivici lica
                const q = poly.map(([px, py]) => [px * W - W / 2, py * H - H / 2]), du = (m, n) => Math.hypot(q[m][0] - q[n][0], q[m][1] - q[n][1]);
                const [A, B, C, D] = (du(0, 1) >= du(1, 2)) !== godS(y.src || y) ? [0, 1, 3, 2] : [1, 2, 0, 3], lerp = (m, n, t) => [q[m][0] + (q[n][0] - q[m][0]) * t, q[m][1] + (q[n][1] - q[m][1]) * t];
                g.strokeStyle = "rgba(20,55,120,.85)"; g.lineWidth = lw * 2.2;
                for (let i = 1; i <= 6; i++) { const t = i / 7, p1 = lerp(A, C, t), p2 = lerp(B, D, t); g.beginPath(); g.moveTo(...p1); g.lineTo(...p2); g.stroke(); }
            } }
        for (const y of plo) for (const s2 of ["d1", "d2", "s1", "s2"]) if (d.kant && d.kant[s2] && y.iv && y.iv[s2]) { const c = bojaKanta(d.kant[s2], sf); put(y.iv[s2]); g.fillStyle = c; g.fill(); g.strokeStyle = c; g.lineWidth = lw * 3; g.stroke(); }
        g.restore();
        if (info) continue;
        const tt = plo.flatMap(y => (y.p || []).flat()); if (!tt.length) continue;
        const cx = tt.reduce((a, t) => a + t[0], 0) / tt.length * W - W / 2, cy = tt.reduce((a, t) => a + t[1], 0) / tt.length * H - H / 2, ug = v.a || 0, z = v.z || 1;
        const X = W / 2 + (v.x || 0) * W + (cx * Math.cos(ug) - cy * Math.sin(ug)) * z, Y = H / 2 + (v.y || 0) * H + (cx * Math.sin(ug) + cy * Math.cos(ug)) * z;
        const ri = s.img.getBoundingClientRect(), rk = kont.getBoundingClientRect();
        infoNaSkici(kont, { x: ri.left - rk.left - kont.clientLeft + kont.scrollLeft + X / W * ri.width, y: ri.top - rk.top - kont.clientTop + kont.scrollTop + Y / H * ri.height }, sadrzaj); info = true;
    }
    if (d && !info && skiceNaEkranu[0]) infoNaSkici(okvir(skiceNaEkranu[0]), null, [...sadrzaj, h("div", { class: "sitno" }, window.sketchup ? "Ploča nije nađena na skici – 🔄 Osveži iz SketchUp-a." : "Ploča nije nađena na skici (otvorite projekat u SketchUp ekstenziji da se pročitaju položaji ploča).")]);
}
// ---------- skica projekta iz SketchUp-a koju crta aplikacija (dodatak 1.35.0+ šalje ploče u prostoru, cm): 3D, spreda, bočno ----------
// x desno, y unazad (od posmatrača), z gore; smer = pravac gledanja (dalje = veći skalarni proizvod)
const POGLEDI_3D = {
    "3d": { naziv: "3D", proj: ([x, y, z]) => [x + y * 0.45, -z - y * 0.3], smer: [-0.45, 1, -0.3] },
    spreda: { naziv: "Spreda", proj: ([x, y, z]) => [x, -z], smer: [0, 1, 0] },
    bocno: { naziv: "Bočno", proj: ([x, y, z]) => [-y, -z], smer: [1, 0, 0] }
};
let skice3dNaEkranu = [], ploca3dPod = null, filterKorpusa = null;   // ploča ispod miša na skici; korpus izabran klikom (lista prikazuje samo njegove ploče)
// klik na korpus u skici: u listi ostaju samo ploče tog korpusa
let osveziUrednikKorpusa = () => { };   // uvučen projekat: karta „📦 Korpus“ prati korpus izabran na skici
function primeniFilterKorpusa(saSkokom = true) {
    const f = filterKorpusa, sekcije = new Set();
    try { osveziUrednikKorpusa(); } catch (e) { console.error(e); }
    for (const [k, r] of redoviDelova) { if (!r.el.isConnected) continue; const u = !!f && f.kljucevi.has(k.replace(/^donja¦/, "")); r.el.style.display = !f || u ? "" : "none"; r.el.classList.toggle("u-korpusu", u); const s = r.el.closest("section"); if (s) sekcije.add(s); }
    for (const s of sekcije) s.classList.toggle("filtrirano", !!f);
    for (const s of sekcije) s.style.display = [...s.querySelectorAll(".deo-trake")].some(e => e.style.display !== "none") ? "" : "none";
    for (const t of skice3dNaEkranu) { const b = t.kont.parentElement && t.kont.closest(".skica-3d-red"); const tr = b && b.querySelector(".filter-korpusa"); if (tr) tr.replaceChildren(...(f ? [h("span", {}, `📋 U listi su ploče korpusa: ${f.ime} (${f.kljucevi.size} vrsta) `), h("button", { class: "kroj-dugme", onclick: () => { filterKorpusa = null; primeniFilterKorpusa(); } }, "✕ Sve ploče")] : [h("span", { class: "sitno" }, "Klik na korpus u skici: u listi ostaju samo njegove ploče.")])); }
    if (f && saSkokom) { const prvi = [...redoviDelova].find(([k, r]) => f.kljucevi.has(k) && r.el.isConnected); if (prvi) prvi[1].el.scrollIntoView({ block: "start", behavior: "smooth" }); }
}
const licaPloce = x => [...(x.p || []), ...Object.values(x.iv || {})];
// frontovi uvek napred: strana modela sa frontovima (po nazivu) i kantovanim ivicama okreće se ka posmatraču (−y)
const p3Kes = new WeakMap(), p3Okret = new WeakMap();   // p3Okret: isto okretanje važi i za zidove prostora
// ista ploča, a mera zaokružena drugačije (stariji dodatak, mere koje nisu na ceo milimetar): razlika do 1 mm je ista ploča
function uskladiKljuceve(p, pl) {
    const ima = new Set((p.delovi || []).map(kljucSkice)), svoji = new Set([...(p.izostavljeni || []), ...(p.obrisaniDelovi || [])].map(kljucSkice)), poImenu = new Map();
    for (const d of p.delovi || []) { const k = kljucSkice(d), l = poImenu.get(d.naziv) || []; l.push([k, k.split("|").slice(-3).map(Number)]); poImenu.set(d.naziv, l); }
    for (const x of pl) { if (ima.has(x.k) || svoji.has(x.k)) continue;
        const t = String(x.k).split("|"), m = t.slice(-3).map(Number), n = (poImenu.get(t.slice(0, -3).join("|")) || []).find(([, q]) => q.every((v, i) => Math.abs(v - m[i]) <= 1)); if (n) x.k = n[0]; }
    return pl;
}
// naziv elementa za prikaz: bez „#4“, a SketchUp-ovo „Group / Component“ znači da grupa nema ime
const imeElementa = n => { const t = String(n || "").replace(/#\d+$/, "").trim(); return /^mist kuhinja/i.test(t) ? "van korpusa" : /^(group|component|grupa|komponenta)?$/i.test(t) ? "grupa bez naziva" : t; };
// u kojim elementima stoji ploča (ista ploča iz više elemenata je jedan red u listi): ključ → [nazivi]
let elementiPloca = new Map();
function elementiPoKljucu(p) {
    const g3 = (p.skice && p.skice.g3) || {}, r = new Map();
    for (const x of p3Skice(p)) { if (!r.has(x.k)) r.set(x.k, new Map()); r.get(x.k).set(x.g || 0, x.g ? imeElementa(g3[String(x.g)]) : "van grupa"); }
    return new Map([...r].map(([k, m]) => { const c = new Map(); for (const n of m.values()) c.set(n, (c.get(n) || 0) + 1); return [k, [...c].map(([n, b]) => b > 1 ? `${n} (${b}×)` : n)]; }));
}
const elementiDela = (d, najvise = 3) => { const l = elementiPloca.get(kljucSkice(d)); if (!l || !l.length) return d.element || ""; return l.slice(0, najvise).join(", ") + (l.length > najvise ? ` i još ${l.length - najvise}` : ""); };
// ploče koje postoje u nacrtu, a nisu u listi: bez dezena, dezen nije iz cenovnika, dodate u model posle uvoza, nacrtane kao jedan blok
function vanListe(p) {
    const ima = new Set([...(p.delovi || []), ...(p.obrisaniDelovi || [])].map(kljucSkice)), izost = new Map((p.izostavljeni || []).map(d => [kljucSkice(d), d])), g3 = (p.skice && p.skice.g3) || {}, r = new Map(), uNacrtu = new Set();
    for (const x of p3Skice(p)) { if (ima.has(x.k)) continue;
        const t = String(x.k).split("|"), [duzina, sirina, debljina] = t.slice(-3).map((v, i) => { const m = x.m && Number(x.m[i]); return m && Math.round(m * 10) === Number(v) ? m : v / 10; }), o = izost.get(x.k) || {};
        if (jeZid({ duzina, sirina, debljina })) continue;
        uNacrtu.add(x.k); const materijal = x.mat || o.materijal || "", kl = x.k + "|" + materijal, d = r.get(kl);
        if (d) { d.kol++; continue; }
        const [naziv, raz] = t.slice(0, -3).join("|").split("¦");
        r.set(kl, { naziv, ...(raz ? { raz: Number(raz) } : {}), element: x.g ? imeElementa(g3[String(x.g)]) : "", kol: 1, duzina, sirina, debljina, materijal, kant: { ...(x.kant || o.kant || {}) } }); }
    return [...r.values(), ...(p.izostavljeni || []).filter(d => !uNacrtu.has(kljucSkice(d)) && !ima.has(kljucSkice(d)) && !jeZid(d))];
}
// 🗑 obrisane ploče nestaju i iz 3D prikaza, crteža, mera i ponude (traženo 24.12.); od više istih sklanja se onoliko komada koliko je obrisano
function bezObrisanih(p, pl) {
    const broj = l => { const m = new Map(); for (const [k, n] of l) m.set(k, (m.get(k) || 0) + n); return m; }, obr = broj(p.obrisaniDelovi.map(d => [kljucSkice(d), d.kol || 1])), ima = broj((p.delovi || []).map(d => [kljucSkice(d), d.kol || 1])), crt = broj(pl.map(x => [x.k, 1])), van = new Set();
    for (const [k, n] of obr) { let ost = Math.min(n, Math.max(0, (crt.get(k) || 0) - (ima.get(k) || 0))); for (let i = pl.length - 1; i >= 0 && ost > 0; i--) if (pl[i].k === k) { van.add(pl[i]); ost--; } }
    return van.size ? pl.filter(x => !van.has(x)) : pl;
}
function p3Skice(p) {
    const pl = (p.skice && p.skice.p3) || []; if (!pl.length) return pl;
    const ob = p.obrisaniDelovi || [], obK = ob.length ? JSON.stringify([ob.map(d => [kljucSkice(d), d.kol]), (p.delovi || []).map(d => [kljucSkice(d), d.kol])]) : "", kes = p3Kes.get(pl);
    if (kes && kes.obK === obK) return kes.out;
    uskladiKljuceve(p, pl);
    const t = pl.flatMap(x => licaPloce(x).flat()), mn = [0, 1].map(i => Math.min(...t.map(q => q[i]))), mx = [0, 1].map(i => Math.max(...t.map(q => q[i])));
    const kant = new Map((p.delovi || []).map(d => [kljucSkice(d), d.kant || {}]));
    const strane = { "-y": 0, "+x": 0, "+y": 0, "-x": 0 };
    const uz = f => { const n = [0, 0, 0]; for (let i = 0; i < f.length; i++) { const a = f[i], b = f[(i + 1) % f.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); }
        const os = Math.abs(n[0]) >= Math.abs(n[1]) ? 0 : 1; if (Math.abs(n[2]) > Math.abs(n[os])) return null;
        const c = f.reduce((s, q) => s + q[os], 0) / f.length, tol = 6;
        if (c <= mn[os] + tol) return (os ? "-y" : "-x"); if (c >= mx[os] - tol) return (os ? "+y" : "+x"); return null; };
    // front gleda od sredine svog korpusa (radi i kad su elementi na više zidova); tek ako to ne daje odgovor: najistureniji frontovi i kantovi
    const poG = new Map(); for (const x of pl) if (x.g) poG.set(x.g, [...(poG.get(x.g) || []), ...licaPloce(x).flat()]);
    for (const x of pl) { if (!x.g || x.oz || !/front|vrata|klapn/i.test(String(x.k).split("|")[0])) continue;
        const g = poG.get(x.g), f = (x.p || [])[0]; if (!f) continue; const ras = [0, 1].map(i => Math.max(...f.map(q => q[i])) - Math.min(...f.map(q => q[i]))), os = ras[0] < ras[1] ? 0 : 1;
        const sr = (Math.min(...g.map(q => q[os])) + Math.max(...g.map(q => q[os]))) / 2, c = f.reduce((s, q) => s + q[os], 0) / f.length, [, a, b] = String(x.k).split("|").map(Number);
        if (ras[os] < 1 && Math.abs(c - sr) > 3) strane[(c < sr ? "-" : "+") + (os ? "y" : "x")] += a * b / 1000; }
    if (!Object.values(strane).some(v => v > 0)) for (const x of pl) { if (x.oz) continue;   // obloga ne odlučuje gde je napred
        const ime = String(x.k).split("|")[0], kn = kant.get(x.k) || {};
        if (/front|vrata|klapn|fiok/i.test(ime)) for (const f of x.p || []) { const s = uz(f); if (s) strane[s] += 10; }
        for (const [s, f] of Object.entries(x.iv || {})) if (kn[s]) { const st = uz(f); if (st) strane[st] += 1; }
    }
    const naj = Object.entries(strane).sort((a, b) => b[1] - a[1])[0], r = naj[1] > 0 ? naj[0] : "-y";
    const rot = { "-y": q => q, "+x": ([x, y, z]) => [y, -x, z], "+y": ([x, y, z]) => [-x, -y, z], "-x": ([x, y, z]) => [-y, x, z] }[r];
    const out = r === "-y" ? pl : pl.map(x => ({ ...x, p: (x.p || []).map(f => f.map(rot)), iv: Object.fromEntries(Object.entries(x.iv || {}).map(([s, f]) => [s, f.map(rot)])) }));
    const vid = ob.length ? bezObrisanih(p, out) : out; p3Kes.set(pl, { out: vid, obK }); p3Okret.set(pl, rot); return vid;
}
// vrsta ploče na skici: front (po ulozi dela), polica (ime ili vodoravna ploča unutar korpusa), ostalo
function vrstePloca3d(p, pl) {
    const delovi = p.delovi || [], u = ulogeDelova(delovi), po = new Map(delovi.map((d, i) => [kljucSkice(d), { d, u: u[i] }])), r = new Map(), opseg = new Map();
    for (const x of pl) { const t = licaPloce(x).flat(); if (!t.length) continue; const z0 = Math.min(...t.map(q => q[2])), z1 = Math.max(...t.map(q => q[2])); x._z = [z0, z1];
        const o = opseg.get(x.g) || [Infinity, -Infinity]; opseg.set(x.g, [Math.min(o[0], z0), Math.max(o[1], z1)]); }
    for (const x of pl) { const i = po.get(x.k), n = i ? nz(i.d.naziv) : "", z = x._z || [0, 0], o = opseg.get(x.g) || [0, 0];
        if (i && /^front/.test(i.u) && !/stranic|podnic|^dno|^vrh|polic|rasponka (prednja|zadnja)|^ledj/.test(n)) r.set(x, "front");   // ploče korpusa u dezenu fronta (otvorena polica) nisu vrata
        else if (/polic/.test(n) || (i && i.u === "korpus" && !/fiok|podnic|plafon|^dno|^vrh|rasponk/.test(n) && z[1] - z[0] < 4 && z[0] - o[0] > 3 && o[1] - z[1] > 3)) r.set(x, "polica"); }
    return r;
}
function crtajSkicu3d(p, vrsta, { margina = 0.04, natpisi = false } = {}) {
    const P = POGLEDI_3D[vrsta], pl = p3Skice(p);
    if (!pl.length) return null;
    const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    const dub = pts => pts.reduce((a, t) => a + t[0] * P.smer[0] + t[1] * P.smer[1] + t[2] * P.smer[2], 0) / pts.length;
    const vrstaPl = vrstePloca3d(p, pl), jeFront = x => ({ polica: 0, front: 2 })[vrstaPl.get(x)] ?? 1;   // police prve (iza svega), frontovi poslednji
    const lica = pl.flatMap(x => licaPloce(x).map(f => ({ x, f, d: dub(f), q: f.map(P.proj) }))).sort((a, b) => (jeFront(a.x) - jeFront(b.x)) || (b.d - a.d));   // frontovi se crtaju poslednji – vide se u celosti
    const sve = lica.flatMap(l => l.q), X0 = Math.min(...sve.map(t => t[0])), X1 = Math.max(...sve.map(t => t[0])), Y0 = Math.min(...sve.map(t => t[1])), Y1 = Math.max(...sve.map(t => t[1]));
    const m = Math.max(X1 - X0, Y1 - Y0) * margina, dole = natpisi ? (Y1 - Y0) * 0.16 + 30 : 0;
    svg.setAttribute("viewBox", `${X0 - m} ${Y0 - m} ${X1 - X0 + 2 * m} ${Y1 - Y0 + 2 * m + dole}`);
    svg.setAttribute("class", "skica-3d"); svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    const bg = document.createElementNS(NS, "rect"); for (const [k, v] of Object.entries({ x: X0 - m, y: Y0 - m, width: X1 - X0 + 2 * m, height: Y1 - Y0 + 2 * m + dole, fill: "#fbfaf7" })) bg.setAttribute(k, v); svg.append(bg);
    for (const l of lica) { const e = document.createElementNS(NS, "polygon"); e.setAttribute("points", l.q.map(t => t.map(v => v.toFixed(1)).join(",")).join(" "));
        e.setAttribute("fill", "#efe8dc"); e.setAttribute("stroke", "#5a4a3a"); e.setAttribute("stroke-width", "0.9"); e.setAttribute("stroke-linejoin", "round"); e.setAttribute("vector-effect", "non-scaling-stroke"); l.el = e; svg.append(e); }
    for (const x of pl) if (vrstaPl.get(x) === "polica") for (const f of (x.p || []).slice(0, 1)) {   // police iza frontova: isprekidano
        const e = document.createElementNS(NS, "polygon"); e.setAttribute("points", f.map(P.proj).map(t => t.map(v => v.toFixed(1)).join(",")).join(" "));
        for (const [k, v] of Object.entries({ fill: "none", stroke: "#5a4a3a", "stroke-width": 0.9, "stroke-dasharray": "5 4", "vector-effect": "non-scaling-stroke", "pointer-events": "none" })) e.setAttribute(k, v); svg.append(e); }
    for (const l of linijeOtvaranja(stablo(izvor3dSkice(p, []).podaci).filter(g => g.nivo === 0))) { const T = l.T.map(P.proj); if (Math.max(...T.map(t => t[0])) - Math.min(...T.map(t => t[0])) < 3) continue;   // smer otvaranja vrata (samo na licu koje se vidi)
        const e = document.createElementNS(NS, "polyline"); e.setAttribute("points", T.map(t => t.map(v => v.toFixed(1)).join(",")).join(" "));
        for (const [k, v] of Object.entries({ class: "otvaranje", fill: "none", stroke: "#3a3530", "stroke-width": 0.8, "stroke-dasharray": "5 4", opacity: .8, "vector-effect": "non-scaling-stroke", "pointer-events": "none" })) e.setAttribute(k, v); svg.append(e); }
    svg.mistLica = lica; svg.mistVrsta = vrsta; svg.mistP = P; svg.mistPl = pl;
    return svg;
}
// PDF i ekran: ispod svakog elementa (grupe) na skici spreda naziv i mere š × v × d (mm)
function natpisiElemenata3d(svg, p) {
    const NS = "http://www.w3.org/2000/svg", pl = p3Skice(p), g3 = p.skice.g3 || {}, poG = new Map();
    for (const x of pl) if (x.g) { const a = poG.get(x.g) || []; a.push(...licaPloce(x).flat()); poG.set(x.g, a); }
    let el = [...poG].map(([g, t]) => { const mn = i => Math.min(...t.map(q => q[i])), mx = i => Math.max(...t.map(q => q[i]));
        return { g, n: g3[String(g)] || "element", b: [mn(0), -mx(2), mx(0), -mn(2)], s: (mx(0) - mn(0)) * 10, d: (mx(1) - mn(1)) * 10, v: (mx(2) - mn(2)) * 10 }; });
    const pov = e => (e.b[2] - e.b[0]) * (e.b[3] - e.b[1]), tol = 0.5;
    el = el.filter(e => e.b[2] - e.b[0] > 2 && !el.some(o => o !== e && pov(o) > pov(e) && o.b[0] - tol <= e.b[0] && o.b[1] - tol <= e.b[1] && o.b[2] + tol >= e.b[2] && o.b[3] + tol >= e.b[3]));
    const vb = svg.viewBox.baseVal, fs = Math.max(vb.width, vb.height) / 70, kz = "#d2322d";
    const txt = (x, y, t, vel, deb) => { const e = document.createElementNS(NS, "text"); for (const [k, v] of Object.entries({ x, y, "text-anchor": "middle", "font-size": vel, "font-weight": deb ? 700 : 400, fill: kz, "font-family": "system-ui, sans-serif" })) e.setAttribute(k, v); e.textContent = t; svg.append(e); };
    const lin = (x1, y1, x2, y2) => { const e = document.createElementNS(NS, "line"); for (const [k, v] of Object.entries({ x1, y1, x2, y2, stroke: kz, "stroke-width": 1, "vector-effect": "non-scaling-stroke" })) e.setAttribute(k, v); svg.append(e); };
    for (const e of el) {
        const L = e.b[0] + 1, R = e.b[2] - 1, yy = e.b[3] + fs * 0.9, w = R - L;
        lin(L, yy, R, yy); lin(L, yy - fs * 0.35, L, yy + fs * 0.35); lin(R, yy - fs * 0.35, R, yy + fs * 0.35);
        const vel = Math.min(fs, w / Math.max(4, e.n.length * 0.55)), vel2 = Math.min(fs * 0.9, w / 9);
        txt((L + R) / 2, yy + vel * 1.25, e.n, vel, true);
        txt((L + R) / 2, yy + vel * 1.25 + vel2 * 1.2, `${mm1(e.s / 10)} × ${mm1(e.v / 10)} × ${mm1(e.d / 10)}`, vel2, false);
    }
    // ukupne mere celog modela: širina (kota dole), visina (kota levo), dubina (uz širinu)
    const sve = pl.flatMap(x => licaPloce(x).flat()); if (!sve.length) return el.length;
    const mn = i => Math.min(...sve.map(q => q[i])), mx = i => Math.max(...sve.map(q => q[i]));
    const X0 = mn(0), X1 = mx(0), Zd = -mn(2), Zg = -mx(2), sir = (X1 - X0) * 10, vis = (mx(2) - mn(2)) * 10, dub = (mx(1) - mn(1)) * 10;
    const ispod = Math.max(Zd, ...el.map(e => e.b[3] + fs * 3.4)), yT = ispod + fs * 1.6, xV = X0 - fs * 2.2, vu = fs * 1.15;
    lin(X0, yT, X1, yT); lin(X0, yT - fs * 0.45, X0, yT + fs * 0.45); lin(X1, yT - fs * 0.45, X1, yT + fs * 0.45);
    txt((X0 + X1) / 2, yT + vu * 1.3, `ukupno: širina ${mm1(sir / 10)} × visina ${mm1(vis / 10)} × dubina ${mm1(dub / 10)} mm`, vu, true);
    lin(xV, Zg, xV, Zd); lin(xV - fs * 0.45, Zg, xV + fs * 0.45, Zg); lin(xV - fs * 0.45, Zd, xV + fs * 0.45, Zd);
    const tv = document.createElementNS(NS, "text"), cy = (Zg + Zd) / 2;
    for (const [k, v] of Object.entries({ x: xV - fs * 0.4, y: cy, "text-anchor": "middle", "font-size": vu, "font-weight": 700, fill: kz, "font-family": "system-ui, sans-serif", transform: `rotate(-90 ${xV - fs * 0.4} ${cy})` })) tv.setAttribute(k, v);
    tv.textContent = `visina ${mm1(vis / 10)} mm`; svg.append(tv);
    const nx = Math.min(vb.x, xV - fs * 2.2), nyb = Math.max(vb.y + vb.height, yT + vu * 2.4), w0 = vb.x + vb.width - nx, h0 = nyb - vb.y;
    svg.setAttribute("viewBox", `${nx} ${vb.y} ${w0} ${h0}`);
    const bg = svg.querySelector("rect"); if (bg) { bg.setAttribute("x", nx); bg.setAttribute("width", w0); bg.setAttribute("height", h0); }
    return 1;
}
// isticanje ploče na skici aplikacije: korpus svetlo zeleno, ploča svetlo plavo, kant u dezenu tamno plavo, drugi kant svetlo crveno; vraća sredinu ploče
function istakni3d(svg, d, sf, saGodom) {
    svg.querySelectorAll(".isticanje-ploce").forEach(e => e.remove());
    if (!d) return null;
    const pl = svg.mistLica ? [...new Set(svg.mistLica.map(l => l.x))] : [], k = kljucSkice(d);
    const pl0 = svg.mistPl || pl, x0 = (ploca3dPod && ploca3dPod.k === k && pl0.includes(ploca3dPod) ? ploca3dPod : null) || (filterKorpusa ? pl0.find(x => x.k === k && x.g === filterKorpusa.g) : null) || pl0.find(x => x.k === k); if (!x0) return null;
    const plo = x0 === ploca3dPod ? [x0] : pl.filter(x => x.k === k && x.g === x0.g), kor = x0.g ? pl.filter(x => x.g === x0.g && !plo.includes(x)) : [];
    const NS = "http://www.w3.org/2000/svg", g = document.createElementNS(NS, "g"), P = svg.mistP; g.setAttribute("class", "isticanje-ploce"); g.setAttribute("pointer-events", "none");
    const dub = pts => pts.reduce((a, t) => a + t[0] * P.smer[0] + t[1] * P.smer[1] + t[2] * P.smer[2], 0) / pts.length;
    const poli = (f, fill, stroke, w) => { const e = document.createElementNS(NS, "polygon"); e.setAttribute("points", f.map(P.proj).map(t => t.map(v => v.toFixed(1)).join(",")).join(" "));
        for (const [a, v] of Object.entries({ fill, stroke, "stroke-width": w, "stroke-linejoin": "round", "vector-effect": "non-scaling-stroke" })) e.setAttribute(a, v); g.append(e); };
    for (const f of kor.flatMap(licaPloce).sort((a, b) => dub(b) - dub(a))) poli(f, BOJA_IST.korpus, BOJA_IST.korpusL, 0.8);
    for (const x of plo) for (const f of x.p || []) poli(f, BOJA_IST.ploca, BOJA_IST.plocaL, 1.8);
    if (saGodom) for (const x of plo) for (const f of x.p || []) if (f.length === 4) {               // god po dužini ploče
        const q = f.map(P.proj), du = (a, b) => Math.hypot(q[a][0] - q[b][0], q[a][1] - q[b][1]), [A, B, C, D] = (du(0, 1) >= du(1, 2)) !== godS(x.src || x) ? [0, 1, 3, 2] : [1, 2, 0, 3];
        const lp = (a, b, t) => [q[a][0] + (q[b][0] - q[a][0]) * t, q[a][1] + (q[b][1] - q[a][1]) * t];
        for (let i = 1; i <= 6; i++) { const t = i / 7, [p1, p2] = [lp(A, C, t), lp(B, D, t)], e = document.createElementNS(NS, "line");
            for (const [a, v] of Object.entries({ x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: "rgba(20,55,120,.85)", "stroke-width": 1.6, "vector-effect": "non-scaling-stroke" })) e.setAttribute(a, v); g.append(e); }
    }
    for (const x of plo) for (const s of ["d1", "d2", "s1", "s2"]) if (d.kant && d.kant[s] && x.iv && x.iv[s]) { const c = bojaKanta(d.kant[s], sf); poli(x.iv[s], c, c, 3.5); }
    svg.append(g);
    const t = plo.flatMap(x => (x.p || []).flat()).map(P.proj);
    return t.length ? [t.reduce((a, q) => a + q[0], 0) / t.length, t.reduce((a, q) => a + q[1], 0) / t.length] : null;
}
// deo ispod miša na skici aplikacije: najbliže lice (crta se poslednje) koje sadrži tačku
function deoIspodMisa3d(svg, e) {
    if (!svg.mistLica || !svg.getScreenCTM()) return null;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const { x: tx, y: ty } = pt.matrixTransform(svg.getScreenCTM().inverse());
    const unutra = poly => { let in_ = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > ty) !== (yj > ty) && tx < (xj - xi) * (ty - yi) / (yj - yi) + xi) in_ = !in_; } return in_; };
    for (let i = svg.mistLica.length - 1; i >= 0; i--) { const l = svg.mistLica[i]; if (redoviDelova.has(l.x.k) && unutra(l.q)) { const rd = redoviDelova.get(l.x.k); return { redovi: [rd], d: rd.d, x: l.x }; } }
    return null;
}
// kartica: skica aplikacije (3D krupno, spreda i bočno ispod) iznad slika iz SketchUp-a
function karticaSkice3d(p) {
    if (!(p.skice && p.skice.p3 && p.skice.p3.length)) return null;
    const fig = vrsta => {
        const svg = crtajSkicu3d(p, vrsta); if (!svg) return null;
        dezeni().then(async b => { const iz = izvor3dSkice(p, b.dezeni), po = new Map();   // ploča bez dezena je plava, sa dezenom u boji dezena
            for (const x of iz.podaci.ploce) { if (po.has(x.src.k) || !x.deo || cekaDezen(p, x)) continue; const dz = iz.dezenZa(x); if (dz) po.set(x.src.k, await bojaDezena(dz) || "#cfc4b2"); }
            for (const l of svg.mistLica) if (po.has(l.x.k)) l.el.setAttribute("fill", po.get(l.x.k)); if (po.size) { svg.classList.add("ima-dezen"); oznaciLinije(svg); } });
        const kont = h("figure", { class: "skica-fig skica-kontejner skica-3d-fig" }, svg, h("figcaption", { class: "sitno" }, POGLEDI_3D[vrsta].naziv));
        skice3dNaEkranu.push({ svg, kont, vrsta });
        let ceka = false;
        svg.addEventListener("click", e => { const r = deoIspodMisa3d(svg, e); if (!r || !r.x) { if (filterKorpusa) { filterKorpusa = null; primeniFilterKorpusa(); const v = skice3dNaEkranu.find(s => s.v3 && s.svg.isConnected); if (v) v.v3.izaberi(null, { tiho: true }); } oznaciRed(null); return; }   // klik na belo: sve ploče const v3 = skice3dNaEkranu.find(s => s.v3 && s.svg.isConnected); if (v3) { v3.v3.izaberiKod(q => q.src === r.x); return; } const g = r.x.g, pl = svg.mistPl || [];
            if (filterKorpusa && filterKorpusa.g === g) filterKorpusa = null;
            else filterKorpusa = { p: p.id, g, ime: ((p.skice.g3 || {})[String(g)] || (p.skice.grupe || {})[String(g)] || "korpus"), kljucevi: new Set(pl.filter(x => g ? x.g === g : x === r.x).map(x => x.k)) };
            primeniFilterKorpusa(); const v = skice3dNaEkranu.find(s => s.v3 && s.svg.isConnected); if (v) v.v3.izaberi(filterKorpusa ? filterKorpusa.g : null, { tiho: true }); });
        svg.style.cursor = "pointer";
        return kont;
    };
    if (filterKorpusa && filterKorpusa.p !== p.id) filterKorpusa = null;
    setTimeout(primeniFilterKorpusa, 0, false);
    // donji red: dok nije izabrana ploča – Spreda i Bočno; kad jeste – levo njen korpus (grupa) sa tom pločom, desno samo ta ploča sa kantovima
    const redSkica = h("div", { class: "skica-red-3d" }, fig("spreda"), fig("bocno")), mestoKorpusa = h("figure", { class: "skica-fig" }), mestoKomada = h("figure", { class: "skica-fig" });
    const natpisK = h("figcaption", { class: "sitno" }), redPloce = h("div", { class: "skica-red-3d skica-red-ploca", hidden: true }, mestoKorpusa, mestoKomada); let mini = null, zadnja = null;
    const vratiSkice = () => { redPloce.hidden = true; redSkica.hidden = false; zadnja = null; };
    const donji = (x, d) => {
        if (redPloce.hidden && redSkica.matches(":hover") || redPloce.matches(":hover") && !x) return;                                // miš je na samoj skici Spreda / Bočno: ne sklanjaj je ispod miša
        if (x && zadnja === x.src && !redPloce.hidden) return; zadnja = x ? x.src : null;
        const svi = dezeniZaOblacic || [], dz = dezenPoImenu(d.materijal || "", svi);
        redSkica.hidden = true; redPloce.hidden = false;
        if (!mini) { const iz = izvor3dSkice(p, svi); mini = pregled3d(iz.podaci, { bojaKanta: iz.boja, klasa: "p3-mini", prati: true, naPlocu: (q, klik) => { const rd = klik && q && redoviDelova.get(q.src.k); if (rd) oznaciRed({ redovi: [rd], d: rd.d, x: q.src }); if (klik) ploca3dPod = null; } });
            mini.v3.stanje.okolina = "sakrij"; mestoKorpusa.replaceChildren(mini, natpisK); dezeni().then(b => obojPloce(mini, x => cekaDezen(p, x) ? null : iz.dezenZa(x))); }
        const q = x && mini.v3.nadji(w => w.src === x.src); if (q) { mini.v3.izaberi(null, { tiho: true }); mini.v3.istakni(q); }
        mestoKorpusa.style.visibility = q ? "" : "hidden"; natpisK.textContent = q ? "Korpus: " + mini.v3.stanje.g.naziv : "";
        mestoKomada.replaceChildren(crtezKomada({ naziv: imeElementa(d.naziv) === "grupa bez naziva" ? "ploča bez naziva" : d.naziv, element: q && mini.v3.stanje.g !== mini.v3.sve ? mini.v3.stanje.g.naziv : elementiDela(d), dezen: d.materijal, dz, duzina: d.duzina, sirina: d.sirina, debljina: d.debljina, kant: d.kant || {}, sifra: sifraIz(d.materijal), god: imaPravacD(dz) ? (godS(d) ? "s" : "d") : null, kol: d.kol || 1 }),
            h("button", { class: "kroj-dugme komad-nazad", title: "Vrati skice Spreda i Bočno", onclick: vratiSkice }, "✕"));
    };
    // 3D: pregled elemenata – izabrani element ceo, ostali providni; izbor elementa u listi ostavlja samo njegove ploče
    const fig3d = () => {
        const iz = izvor3dSkice(p, dezeniZaOblacic || []), izaberiF = g => { filterKorpusa = g ? { p: p.id, g: g.id, ime: g.naziv, kljucevi: new Set(g.ploce.map(x => x.src.k)) } : null; primeniFilterKorpusa(!!g); };   // lista desno skroluje do ploča izabranog korpusa (zeleno)
        const el = pregled3d(iz.podaci, { pocetni: filterKorpusa ? filterKorpusa.g : null, bojaKanta: iz.boja, pamti: p.id, naIzbor: izaberiF, zaKupca: () => p.__kuhinja ? p.__kuhinja.kupac() : kupacSkice(p), uvecaj: id => dezeni().then(b => otvori3d(izvor3dSkice(p, b.dezeni), { pocetni: id, zaKupca: () => p.__kuhinja ? p.__kuhinja.kupac() : kupacSkice(p) })),
            naPlocu: (x, klik) => { if (!klik) return; if (!redoviDelova.size) { if (klik) el.v3.istakni(el.v3.stanje.istaknuta === x ? null : x, { skok: false }); return; }
                const rd = x && redoviDelova.get(x.src.k); if (klik && rd) { const s = rd.el.closest("section"); if (s && s.rasiri && s.classList.contains("skupljen")) s.rasiri(); } oznaciRed(rd ? { redovi: [rd], d: rd.d, x: x.src } : null); ploca3dPod = null; } });
        const kont = h("figure", { class: "skica-fig skica-3d-fig" }, el);
        skice3dNaEkranu.push({ svg: el, kont: el.v3.okvir, vrsta: "3d", v3: el.v3, donji }); el.v3.okvir.classList.add("skica-kontejner");
        dezeni().then(b => obojPloce(el, x => x.deo && !cekaDezen(p, x) ? dezenPoImenu(x.deo.materijal || "", b.dezeni) : null));
        return kont;
    };
    return h("div", { class: "skica-3d-red" }, fig3d(), h("div", { class: "filter-korpusa" }), redSkica, redPloce);
}
async function karticaSkice(p) {
    const sk = await slikeSkice(p);
    if (!sk.length && !(p.skice && p.skice.p3 && p.skice.p3.length)) return null;
    const kar = h("section", { class: "karta karta-skice" });
    const crtaj = async () => {
        const s2 = await slikeSkice(p);
        kar.replaceChildren(h("h2", {}, jeSamoObloga(p) ? "📐 Skica obloge" : p.tvset ? "📐 Skica TV seta" : "📐 Skica iz SketchUp-a"), ...[karticaSkice3d(p)].filter(Boolean),
            h("div", { class: "skica-red" }, ...(p.skice.p3 && p.skice.p3.length ? [] : s2).map(x => {   // skica iz mera zamenjuje slike iz SketchUp-a
                const sl = x.slika instanceof HTMLCanvasElement ? x.slika.toDataURL("image/jpeg", 0.9) : URL.createObjectURL(x.blob);
                const img = h("img", { src: sl, alt: x.naziv, title: "Klik: zum i okretanje", onclick: () => urediSkicu(p, x, crtaj) }), cv = h("canvas", { class: "skica-isticanje" });
                const sk = { p, i: x.i, img, cv, orig: x.orig, naziv: x.naziv }; skiceNaEkranu.push(sk);
                let ceka = false;
                img.addEventListener("mousemove", e => { if (ceka || !redoviDelova.size) return; ceka = true; sk.mis = { clientX: e.clientX, clientY: e.clientY }; requestAnimationFrame(() => { ceka = false; const r = deoIspodMisa(sk, e); oznaciRed(r); }); });
                const shift = e => { if (sk.mis && redoviDelova.size) { const ev = { clientX: sk.mis.clientX, clientY: sk.mis.clientY, shiftKey: e.shiftKey }; const r = deoIspodMisa(sk, ev); oznaciRed(r); } };
                img.addEventListener("mouseenter", () => { addEventListener("keydown", shift); addEventListener("keyup", shift); });
                img.addEventListener("mouseleave", () => { sk.mis = null; removeEventListener("keydown", shift); removeEventListener("keyup", shift); });
                img.addEventListener("mouseleave", () => { if (redoviDelova.size) oznaciRed(null); });
                return h("figure", { class: "skica-fig" }, img, cv, h("figcaption", { class: "sitno" }, x.naziv + (pogledSkice(p, x.i) ? " · 🔍" : "")));
            })),
            p.skice.mere ? h("p", { class: "opis" }, tekstMera(p.skice.mere)) : "");
    };
    await crtaj();
    return kar;
}
// PDF blokovi: skica iz SketchUp-a (perspektiva veliko gore, bočno i spreda jedna pored druge ispod) sa zapamćenim zumom i okretanjem, i spoljne mere
async function blokoviSkice(p) {
    const sk = (await slikeSkice(p)).filter(x => x.slika);
    const b3 = [];
    if (p.skice && p.skice.p3 && p.skice.p3.length) try {                   // skica iz mera (aplikacija), pa slike iz SketchUp-a
        const { svgUSliku } = await import("./izvestaj.js");
        b3.push({ naslov: "Skica (iz mera modela)", slika: await svgUSliku(crtajSkicu3d(p, "3d"), 1400), maxH: 620 },
            { slike: [await svgUSliku(crtajSkicu3d(p, "spreda"), 900), await svgUSliku(crtajSkicu3d(p, "bocno"), 900)], natpisi: ["Spreda", "Bočno"], maxH: 420 });
    } catch (e) { }
    if (b3.length) return p.skice.mere ? [...b3, { tekst: tekstMera(p.skice.mere), vel: 20, deb: 700 }] : b3;   // skica iz mera zamenjuje slike iz SketchUp-a
    if (!sk.length) return b3;
    const b = [...b3, { naslov: "Skica iz SketchUp-a", slika: sk[0].slika, maxH: 560 }];
    if (sk.length > 1) b.push({ slike: sk.slice(1).map(x => x.slika), natpisi: sk.slice(1).map(x => x.naziv), maxH: 420 });
    if (p.skice.mere) b.push({ tekst: tekstMera(p.skice.mere), vel: 20, deb: 700 });
    return b;
}
// PDF: široka skica se okreće za 90° (vrh skice levo) da popuni uspravnu A4 stranu – čita se kad se papir okrene ušir
function uSirinu(im) {
    if (!im || im.width <= im.height) return im;
    const c = document.createElement("canvas"); c.width = im.height; c.height = im.width;
    const g = c.getContext("2d"); g.translate(0, c.height); g.rotate(-Math.PI / 2); g.drawImage(im, 0, 0); return c;
}
// PDF montaže: slika „Spreda“ iz SketchUp-a, ispod svakog elementa (grupe) naziv i mere š × v × d (mm); mere šalje dodatak (1.33.0+),
// za starije skice mere se računaju iz razmere slike (≈)
async function frontSaMeramaSpoljnog(p) {
    if (!p.skice) return null;
    if (p.skice.p3 && p.skice.p3.length) {                                  // iz mera: skica spreda sa natpisima elemenata
        const svg = crtajSkicu3d(p, "spreda", { natpisi: true }); if (!svg || !natpisiElemenata3d(svg, p)) return null;
        const { svgUSliku } = await import("./izvestaj.js"); return { slika: await svgUSliku(svg, 1700), priblizno: false };
    }
    const sk = (await slikeSkice(p)).find(x => x.naziv === "Spreda" && x.orig);
    if (!sk) return null;
    const im = sk.orig, W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
    const pol = (p.skice.polozaj || [])[sk.i] || [], elS = (p.skice.elementi || [])[sk.i] || null;
    const gPloca = new Set(pol.map(x => x.g).filter(Boolean));
    let el = [], priblizno = false;
    if (elS && elS.length) el = elS.filter(e => !gPloca.size || gPloca.has(e.g)).map(e => ({ n: e.n, b: e.b, s: e.x * 10, v: e.z * 10, d: e.y * 10 }));
    else if (pol.length && p.skice.mere) {                                   // stara skica: okvir grupe iz položaja ploča, mere iz razmere slike
        const poG = new Map(), sve = [];
        for (const x of pol) { const t = (x.p || []).flat(); sve.push(...t); const a = poG.get(x.g) || { t: [], k: x.k }; a.t.push(...t); poG.set(x.g, a); }
        const okv = t => [Math.min(...t.map(q => q[0])), Math.min(...t.map(q => q[1])), Math.max(...t.map(q => q[0])), Math.max(...t.map(q => q[1]))];
        const uk = okv(sve), mmPoPx = p.skice.mere.sirina * 10 / Math.max(1, (uk[2] - uk[0]) * W);
        const imeEl = k => { const d = (p.delovi || []).find(d => kljucSkice(d) === k); return d ? d.element || "" : ""; };
        for (const [, a] of poG) { if (!a.t.length) continue; const b = okv(a.t); el.push({ n: imeEl(a.k), b, s: (b[2] - b[0]) * W * mmPoPx, v: (b[3] - b[1]) * H * mmPoPx, d: null }); }
        priblizno = true;
    }
    el = el.filter(e => e.b && e.b[2] - e.b[0] > 0.004 && e.b[3] - e.b[1] > 0.004);
    const pov = e => (e.b[2] - e.b[0]) * (e.b[3] - e.b[1]), tol = 0.003;
    el = el.filter(e => !el.some(o => o !== e && pov(o) > pov(e) && o.b[0] - tol <= e.b[0] && o.b[1] - tol <= e.b[1] && o.b[2] + tol >= e.b[2] && o.b[3] + tol >= e.b[3]));   // pod-grupe (fioke…) unutar elementa se ne pišu
    if (!el.length) return null;
    // isečak slike oko elemenata, ispod mesto za natpise
    const x0 = Math.max(0, Math.min(...el.map(e => e.b[0])) * W - 40), x1 = Math.min(W, Math.max(...el.map(e => e.b[2])) * W + 40);
    const y0 = Math.max(0, Math.min(...el.map(e => e.b[1])) * H - 40), y1 = Math.min(H, Math.max(...el.map(e => e.b[3])) * H + 10), dole = 120;
    const c = document.createElement("canvas"); c.width = Math.round(x1 - x0); c.height = Math.round(y1 - y0 + dole);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
    const KZ = "#d2322d", f = (v, deb) => `${deb ? 700 : 400} ${v}px system-ui, "Segoe UI", Arial, sans-serif`;
    const mm = v => v == null ? null : (priblizno ? "≈" : "") + Math.round(v / (priblizno ? 10 : 1)) * (priblizno ? 10 : 1);
    el.sort((a, b) => a.b[0] - b.b[0]);
    for (const e of el) {
        const L = e.b[0] * W - x0 + 3, R = e.b[2] * W - x0 - 3, sr = (L + R) / 2, sir = Math.max(30, R - L), yy = e.b[3] * H - y0 + 12;
        g.strokeStyle = KZ; g.lineWidth = 2; g.beginPath(); g.moveTo(L, yy); g.lineTo(R, yy); g.moveTo(L, yy - 7); g.lineTo(L, yy + 7); g.moveTo(R, yy - 7); g.lineTo(R, yy + 7); g.stroke();
        const red = [[e.n || "element", true], [[mm(e.s), mm(e.v), mm(e.d)].filter(v => v != null).join(" × "), false]];
        let y = yy + 8;
        for (const [t, deb] of red) {
            let vel = 22; g.font = f(vel, deb); while (vel > 12 && g.measureText(t).width > sir) { vel--; g.font = f(vel, deb); }
            const tw = g.measureText(t).width;
            g.fillStyle = "rgba(255,255,255,.88)"; g.fillRect(sr - tw / 2 - 3, y, tw + 6, vel + 5);
            g.fillStyle = KZ; g.textAlign = "center"; g.textBaseline = "top"; g.fillText(t, sr, y + 2); y += vel + 6;
        }
    }
    return { slika: c, priblizno };
}
// PDF montaže (projekat iz SketchUp-a, izbor korisnika 21.12.): svaki zid posebno, pogled spreda uspravno; na svakom elementu broj,
// a ispod tabela: broj, naziv, š × v × d (mm). Zid = elementi kojima frontovi gledaju na istu stranu.
// montaža (21.12., posle prve probe): svaki zid kao prava 3D slika u dezenima (isti crtač kao 3D nacrt na prvoj strani), gledano pravo spreda,
// samo elementi tog zida; broj u krugu na najvećoj ploči svakog elementa, ispod tabela. Bez WebGL-a: crtež zidoviSpreda.
async function zidoviSpreda3d(p) {
    if (!(p.skice && p.skice.p3 && p.skice.p3.length)) return [];
    const svi = (await dezeni()).dezeni, iz = izvor3dSkice(p, svi), lista = stablo(iz.podaci).filter(g => !g.nivo && g.ploce && g.ploce.length && g.f);
    // zid elementa (traženo 21.12.: na strani zida samo korpusi tog zida): oznaka korpusa iz SketchUp-a (A:d:3 → A), pa naziv („… Levi zid“), pa smer frontova
    const ozn = (p.skice && p.skice.ozn) || {}, gr0 = new Map(iz.podaci.grupe.map(g => [String(g.id), g]));
    const slovoOznake = g => { let x = String(g.id); for (let i = 0; x && i < 30; i++) { if (ozn[x] && ozn[x].k) return String(ozn[x].k).split(":")[0]; const r = gr0.get(x); x = r && r.rod != null ? String(r.rod) : null; } return null; };
    const nz0 = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const slovoNaziva = g => { const n = nz0(g.naziv); return /lev\w* zid/.test(n) ? "A" : /ceon\w* zid/.test(n) ? "B" : /desn\w* zid/.test(n) ? "C" : null; };
    const smer = g => Math.round(Math.atan2(g.f[0], -g.f[1]) * 10) / 10, zidovi = new Map(), smerSlova = new Map();
    for (const g of lista) { g._zid = slovoOznake(g) || slovoNaziva(g); if (g._zid && slovoOznake(g)) { const c = smerSlova.get(g._zid) || new Map(); c.set(smer(g), (c.get(smer(g)) || 0) + 1); smerSlova.set(g._zid, c); } }
    const smerZida = new Map([...smerSlova].map(([s, c]) => [[...c].sort((a, b) => b[1] - a[1])[0][0], s]));   // smer frontova → zid (po korpusima sa oznakom)
    for (const g of lista) { const k = g._zid || smerZida.get(smer(g)) || "s" + smer(g); if (!zidovi.has(k)) zidovi.set(k, []); zidovi.get(k).push(g); }
    const mm = v => Math.round(v * 10), out = [], gr = new Map(iz.podaci.grupe.map(g => [g.id, g])), imena = (p.planOpcije && p.planOpcije.naziviZidova) || ["Levi zid", "Čeoni zid", "Desni zid"];
    let zi = 0;
    for (const [kz, el] of [...zidovi].sort((a, b) => (/^[A-C]$/.test(a[0]) ? a[0] : "Z" + a[0]).localeCompare(/^[A-C]$/.test(b[0]) ? b[0] : "Z" + b[0]))) {
        const sm = new Map(); for (const g of el) sm.set(smer(g), (sm.get(smer(g)) || 0) + g.ploce.length); const sGl = [...sm].sort((a, b) => b[1] - a[1])[0][0], gGl = el.find(g => smer(g) === sGl);   // pogled: smer većine ploča tog zida
        const f = gGl.f, plo = new Set(el.flatMap(g => g.ploce)), ids = new Set([...plo].map(x => x.g));
        for (const id of [...ids]) { let r = (gr.get(id) || {}).rod; while (r && !ids.has(r)) { ids.add(r); r = (gr.get(r) || {}).rod; } }
        const pod = { ploce: iz.podaci.ploce.filter(x => plo.has(x)), grupe: iz.podaci.grupe.filter(g => ids.has(g.id)) };
        const redovi = [], brojevi = [];
        el.sort((a, b) => (a.ok[4] > 100) - (b.ok[4] > 100) || a.ok[0] - b.ok[0]).forEach((g, i) => {   // donji red pa gornji, sleva nadesno
            const pl = g.ploce.filter(x => x.p && x.p[0] && x.mere), naj = pl.reduce((a, x) => (x.mere[0] * x.mere[1] > a.mere[0] * a.mere[1] ? x : a), pl[0]);
            if (naj) { const t = naj.p.flat(); brojevi.push({ br: i + 1, tacka: [0, 1, 2].map(k => t.reduce((s, q) => s + q[k], 0) / t.length) }); }
            redovi.push([String(i + 1), imeElementa(g.naziv), `${mm(g.ok[1] - g.ok[0])} × ${mm(g.ok[5] - g.ok[4])} × ${mm(g.ok[3] - g.ok[2])}`]);
        });
        const slika = await otvoriKupca({ ...iz, podaci: pod }, { samoSlika: true, projekat: null, brojevi, yaw: Math.atan2(f[0], -f[1]), pitch: 0.04, rucke: opcijeSpoljnog(p).otvaranje !== "push" }).catch(() => null);
        if (!slika) return [];
        const t = pod.ploce.flatMap(x => (x.p || []).flat()), u = gGl.u, U = q => q[0] * u[0] + q[1] * u[1]; zi++;
        out.push({ naziv: /^[A-C]$/.test(kz) ? (imena["ABC".indexOf(kz)] || `Zid ${zi}`) : `Zid ${zi}`, slika, redovi, sirina: t.length ? mm(Math.max(...t.map(U)) - Math.min(...t.map(U))) : 0 });
    }
    return out;
}
async function zidoviSpreda(p) {
    if (!(p.skice && p.skice.p3 && p.skice.p3.length)) return [];
    const svi = (await dezeni()).dezeni, iz = izvor3dSkice(p, svi), lista = stablo(iz.podaci).filter(g => !g.nivo && g.ploce && g.ploce.length && g.f);
    const boje = new Map(); for (const x of iz.podaci.ploce) { const dz = iz.dezenZa(x); if (dz && !boje.has(dz)) boje.set(dz, await bojaDezena(dz).catch(() => null)); }   // ploče u boji svog dezena (traženo 21.12.)
    const smer = g => Math.round(Math.atan2(g.f[0], -g.f[1]) * 10) / 10, zidovi = new Map();
    for (const g of lista) { const k = smer(g); if (!zidovi.has(k)) zidovi.set(k, []); zidovi.get(k).push(g); }
    const NS = "http://www.w3.org/2000/svg", mm = v => Math.round(v * 10), out = [];
    [...zidovi.values()].sort((a, b) => b.length - a.length || smer(a[0]) - smer(b[0])).forEach((el, zi) => {
        const u = el[0].u, f = el[0].f, U = q => q[0] * u[0] + q[1] * u[1], F = q => q[0] * f[0] + q[1] * f[1];
        const ploce = el.flatMap(g => g.ploce.map(x => ({ x, g }))).map(({ x, g }) => { const t = licaPloce(x).flat(); if (!t.length) return null;
            return { g, boja: boje.get(iz.dezenZa(x)) || "#efe8dc", u0: Math.min(...t.map(U)), u1: Math.max(...t.map(U)), z0: Math.min(...t.map(q => q[2])), z1: Math.max(...t.map(q => q[2])), d: t.reduce((a, q) => a + F(q), 0) / t.length }; }).filter(Boolean);
        if (!ploce.length) return;
        const X0 = Math.min(...ploce.map(q => q.u0)), X1 = Math.max(...ploce.map(q => q.u1)), Z0 = Math.min(...ploce.map(q => q.z0)), Z1 = Math.max(...ploce.map(q => q.z1)), m = Math.max(X1 - X0, Z1 - Z0) * 0.03;
        const svg = document.createElementNS(NS, "svg"), at = (e, o) => { for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); return e; };
        at(svg, { viewBox: `${X0 - m} ${-Z1 - m} ${X1 - X0 + 2 * m} ${Z1 - Z0 + 2 * m}`, preserveAspectRatio: "xMidYMid meet" });
        svg.append(at(document.createElementNS(NS, "rect"), { x: X0 - m, y: -Z1 - m, width: X1 - X0 + 2 * m, height: Z1 - Z0 + 2 * m, fill: "#fbfaf7" }));
        for (const q of ploce.sort((a, b) => a.d - b.d)) svg.append(at(document.createElementNS(NS, "rect"), { x: q.u0, y: -q.z1, width: Math.max(0.3, q.u1 - q.u0), height: Math.max(0.3, q.z1 - q.z0), fill: q.boja, stroke: "#5a4a3a", "stroke-width": 1, "vector-effect": "non-scaling-stroke" }));
        for (const l of linijeOtvaranja(el)) svg.append(at(document.createElementNS(NS, "polyline"), { class: "otvaranje", points: l.T.map(q => `${U(q).toFixed(1)},${(-q[2]).toFixed(1)}`).join(" "), fill: "none", stroke: "#3a3530", "stroke-width": 1, "stroke-dasharray": "6 4", opacity: .8, "vector-effect": "non-scaling-stroke" }));   // smer otvaranja vrata
        const fs = Math.max(X1 - X0, Z1 - Z0) / 40, redovi = [];
        el.sort((a, b) => (a.ok[4] > 100) - (b.ok[4] > 100) || a.ok[0] - b.ok[0]).forEach((g, i) => {   // donji red pa gornji, sleva nadesno
            const pl = ploce.filter(q => q.g === g), veca = pl.reduce((a, q) => (q.u1 - q.u0) * (q.z1 - q.z0) > (a.u1 - a.u0) * (a.z1 - a.z0) ? q : a, pl[0]), cx = (veca.u0 + veca.u1) / 2, cz = (veca.z0 + veca.z1) / 2, br = String(i + 1);
            svg.append(at(document.createElementNS(NS, "circle"), { cx, cy: -cz, r: fs * 0.95, fill: "#fff", stroke: "#d2322d", "stroke-width": 2, "vector-effect": "non-scaling-stroke" }));
            const t = at(document.createElementNS(NS, "text"), { x: cx, y: -cz + fs * 0.38, "text-anchor": "middle", "font-size": fs * 1.05, "font-weight": 700, fill: "#d2322d", "font-family": "system-ui, sans-serif" }); t.textContent = br; svg.append(t);
            redovi.push([br, imeElementa(g.naziv), `${mm(g.ok[1] - g.ok[0])} × ${mm(g.ok[5] - g.ok[4])} × ${mm(g.ok[3] - g.ok[2])}`]);
        });
        out.push({ naziv: `Zid ${zi + 1}`, svg, redovi, sirina: mm(X1 - X0) });
    });
    return out;
}
// PDF: dezeni projekta iz SketchUp-a po ulogama (korpus, frontovi, deko, radna, leđa, ostalo) sa sličicom
async function dezeniSpoljnogZaPdf(p) {
    const svi = (await dezeni()).dezeni, delovi = (p.delovi || []).filter(jePloca), u = ulogeDelova(delovi), out = [], vidjen = new Set();
    for (const [uloga, naslov] of ULOGE_S) {
        const c = {}; delovi.forEach((d, i) => { if (u[i] === uloga && d.materijal) c[d.materijal] = (c[d.materijal] || 0) + (d.kol || 1); });
        for (const [ime] of Object.entries(c).sort((a, b) => b[1] - a[1])) {
            if (uloga === "ostalo" && vidjen.has(ime)) continue;
            vidjen.add(ime);
            const d = dezenPoImenu(ime, svi);
            out.push({ gde: naslov.replace(/ \(dodato u SketchUp-u\)/, ""), sifra: d ? d.s : sifraIz(ime), naziv: d ? nazivDezena(d) : ime, img: d ? (d.img || d.slika) : null });
        }
    }
    return out;
}
// PDF: elementi (grupe iz SketchUp-a) redom, sa brojem delova i najvećom merom
function elementiSpoljnog(p) {
    const g = new Map();
    for (const d of (p.delovi || []).filter(jePloca)) { const k = d.element || "(bez grupe)", x = g.get(k) || { kom: 0, sir: 0, vis: 0 }; x.kom += d.kol || 1; x.sir = Math.max(x.sir, d.sirina || 0); x.vis = Math.max(x.vis, d.duzina || 0); g.set(k, x); }
    return [...g].map(([el, x]) => [el, String(x.kom), `${Math.round(x.vis * 10)} × ${Math.round(x.sir * 10)}`]);
}
// stari projekti: cena cele table sačuvana kao cena po m² pri uvlačenju se zanemaruje (računa se cena po m² iz kataloga)
const ceneRucneP = (p, svi) => { const r = p.ceneRucne || {}, lose = svi.filter(d => d.poTabli && Number(r[d.n]) === d.poTabli); return lose.length ? Object.fromEntries(Object.entries(r).filter(([k]) => !lose.some(d => d.n === k))) : r; };
async function obracunSpoljnog(p, zaKupca = false) {
    const s = podesavanja(), baza = await dezeni();
    return obracunSpoljni(p.delovi || [], baza.dezeni, await ceneOkova(), { ...opcijeCene(p), ...obracunIzPodesavanja(), zaKupca, ceneRucne: ceneRucneP(p, baza.dezeni), opcijeS: opcijeSpoljnog(p), uredjajiSifre: uredjajiSaSifrom(p), pravilaOkova: s.pravilaOkova || {}, pravilaSifre: s.pravilaSifre || [] });
}
// SketchUp: ceo .skp model uz projekat prepoznat iz SketchUp-a (GitHub: skp/<id>.skp) – drugi računar ga uvozi isti
function posaljiSkp(p) {
    if (!(window.sketchup && window.sketchup.posalji_skp)) { poruka("Ažurirajte SketchUp dodatak."); return; }
    if (!podesavanja().githubToken) { poruka("Prvo povežite GitHub (⚙ Podešavanja)."); return; }
    poruka("⬆ Šaljem SketchUp model na GitHub…"); window.sketchup.posalji_skp(JSON.stringify({ id: String(p.id), naziv: naslovStavke(p) }));   // naziv: za listu u meniju dodatka „Preuzmi model…“
}
window.mistSkpPoslat = async (id, vel, greska) => {
    if (greska) { poruka("Model nije poslat: " + greska); return; }
    const p = await projekti.uzmi(id); if (!p) return;
    p.skpModel = { vel: Number(vel) || 0, poslato: new Date().toISOString() }; await projekti.sacuvaj(p);
    try { await naGithub(p); } catch (e) { /* bez interneta: ide sa sledećom sinhronizacijom */ }
    poruka(`✓ SketchUp model je na GitHub-u (${((Number(vel) || 0) / 1048576).toFixed(1)} MB) – na drugom računaru: ⬇ Uvezi u SketchUp.`); prikazi();
};
async function uveziUSketchup(p) {
    if (!window.sketchup) return;
    if (p.vrsta === "spoljni" && !p.tvset) {   // TV set se crta iz elemenata (kao kuhinja)
        if (!window.sketchup.uvezi_skp) { poruka("Ažurirajte SketchUp dodatak."); return; }
        poruka("⬇ Preuzimam SketchUp model sa GitHub-a…"); window.sketchup.uvezi_skp(JSON.stringify({ id: String(p.id), naziv: p.naziv || "MiSt model" })); return;
    }
    const pk = await paketProjekta(p, { saSlikama: false }); if (!pk.model) { poruka("Prvo izaberite raspored i dezene."); return; }
    const odobren = await odobriZaSketchup(p, pk); if (!odobren) return;
    cekajAnker(p); window.sketchup.uvezi(JSON.stringify(odobren)); projektiUModelu.add(String(p.id)); osveziUSketchupu.zadnji[p.id] = JSON.stringify([p.rucniRaspored, p.planOpcije, p.dezeni, p.mere && p.mere.visina, p.kantIzmene]);
}
// dugmad samo u aplikaciji otvorenoj iz SketchUp-a; malo: kartica u listi (bez slanja modela)
function dugmadSketchup(p, { malo = false } = {}) {
    if (!window.sketchup || !p || p.vrsta === "kupac") return null;
    const stop = f => e => { e.preventDefault(); e.stopPropagation(); f(); }, sp = p.vrsta === "spoljni";
    const uvezi = !sp || p.skpModel ? h("button", { class: "glavno", onclick: stop(() => uveziUSketchup(p)) }, "⬇ Uvezi u SketchUp") : null;
    const posalji = sp && !malo ? h("button", { onclick: stop(() => posaljiSkp(p)) }, p.skpModel ? "⬆ Pošalji ponovo model iz ovog SketchUp-a" : "⬆ Pošalji ovaj SketchUp model uz projekat (za drugi računar)") : null;
    const premesti = !sp && window.sketchup && window.sketchup.anker && projektiUModelu.has(String(p.id)) ? h("button", { onclick: stop(() => premestiAnker(p)) }, "📍 Premesti u SketchUp-u (nova anker tačka)") : null;
    if (!uvezi && !posalji) return null;
    return h("div", { class: "red red-sketchup", style: "gap:.5rem;flex-wrap:wrap" }, uvezi, premesti, posalji);
}
window.mistUvoziDelove = async (json, ime, skiceJson) => {              // SketchUp: „Prepoznaj ručno nacrtanu kuhinju“ (+ skica: 3D, spreda, odozgo sa kotama)
    try { const delovi = JSON.parse(json); let skice = null; try { skice = skiceJson ? JSON.parse(skiceJson) : null; } catch (e) { }
        const p = await noviSpoljni(ime || "Kuhinja iz SketchUp-a", delovi, "SketchUp model", skice); { const v = vanListe(p).filter(d => d.debljina <= 6).length; poruka(`Prepoznato ${(p.delovi || []).length} vrsta ploča iz modela.` + (v ? ` ⚠ Još ${v} nema dezen iz cenovnika – izaberite ga u listi.` : "")); } location.hash = `#/p/${p.id}/dezeni`;
        if (podesavanja().githubToken && window.sketchup && window.sketchup.posalji_skp) setTimeout(() => posaljiSkp(p), 1500); }   // ceo model ide uz projekat (drugi računar ga uvozi)
    catch (e) { poruka("Model nije prepoznat: " + e.message); }
};
const KORACI_S = [["podaci", "1. Projekat"], ["slike", "2. Slike"], ["mere", "3. Mere prostora"], ["raspored", "4. Raspored"], ["dezeni", "5. Dezeni"], ["delovi", "6. Okov"], ["ponuda", "7. Ponuda"]];   // isti koraci kao kuhinja (pravilo korisnika 21.12.); ključ „delovi“ ostaje zbog starih linkova, sekcija je Okov
// 🔄 zamena dezena u projektu iz SketchUp-a: delovi tog materijala dobijaju novi dezen, kant trake se same preimenuju u trake novog dezena
function novaTrakaZa(stara, d) {
    const n = String(stara || "").toLowerCase(), vrsta = /abs/.test(n) ? "ABS" : "PVC", sir = /\b4[23]\b|\/4[23]|4[23]\s*x/.test(n) ? 42 : 22;   // stara traka → jedna od tri trake novog dezena
    const deb = vrsta === "ABS" && sir === 22 && /\b1\s*[\/x]\s*22\b/.test(n) ? 1 : vrsta === "ABS" ? 2 : 0.5;   // ABS 1/22 (21.12.)
    const t = trakeDezena(d, obracunIzPodesavanja().kant || {}).find(x => x.vrsta === vrsta && x.sirina === (vrsta === "PVC" ? 22 : sir) && x.debljina === deb);
    return t ? t.ime : `${d.s} ${vrsta} ${vrsta === "PVC" ? "0.5/22" : deb + "/" + sir}`;
}
async function zameniDezenSpoljnog(p, staroIme, prikaziPosle) {
    const svi = (await dezeni()).dezeni;
    const l = otvoriList("🔄 Zameni dezen: " + staroIme, h("p", { class: "opis" }, "Izaberite novi dezen. Svi delovi ovog materijala dobijaju novi dezen, a njihove kant trake u boji starog dezena se menjaju u trake novog dezena (trake druge boje ostaju kako su u modelu) (PVC, ABS 2×22, ABS 2×42)."),
        biracDezena({ svi, uProjektu: dezeniProjekta(p, svi), naIzbor: async d => {
            const novoIme = `${d.s} - ${nazivDezena(d)}`, modelski = new Set([staroIme]), trake = {}, sfStari = (dezenPoImenu(staroIme, svi) || {}).s || "";   // šifra starog dezena: menjaju se samo njegove trake
            for (const x of p.delovi || []) {
                if (x.donja === staroIme) x.donja = novoIme;                 // i donje ploče spoja iz tog dezena
                if ((x.materijal || "(bez materijala)") !== staroIme) continue;
                naziviUModelu(x).forEach(n => modelski.add(n)); x.materijal = novoIme; delete x.matSU;
                for (const s of ["d1", "d2", "s1", "s2"]) if (x.kant && x.kant[s] && (!sfStari || kantUDezenu(x.kant[s], sfStari))) { const nv = trake[x.kant[s]] || (trake[x.kant[s]] = novaTrakaZa(x.kant[s], d)); x.kant[s] = nv; }   // traka druge boje ostaje kako je u modelu
            }
            (p.zameneDezena = p.zameneDezena || []).push({ staro: staroIme, novo: { s: d.s, n: d.n }, trake, datum: new Date().toISOString() });
            await projekti.sacuvaj(p);
            if (window.sketchup && window.sketchup.zameni_dezen && !p.__kuhinja) {               // ista zamena i u modelu: novi dezen i njegove trake na svim pločama
                const z = dezenZaSketchup(d);
                window.sketchup.zameni_dezen(JSON.stringify({ zamene: [...modelski].map(staro => ({ staro, novo: z.materijal, trake })), kantovi: z.kantovi }));
            }
            l.remove(); poruka(`🔄 ${staroIme} → ${novoIme}` + (Object.keys(trake).length ? ` · trake: ${Object.keys(trake).length}` : "")); prikaziPosle();
        } }));
}
// ⚙ Opcije projekta iz SketchUp-a: otvaranje, LED, aspirator, sudopera, pop-up šuko i koji uređaji postoje (okov i cena; uređaji u napomenu)
const OPCIJE_S = { otvaranje: "rucice", led: "auto", ledDaljinski: false, aspirator: "auto", sudopera: "auto", popupSuko: false, kanta: "auto", frizider: "ne", rerna: "ne", ploca: "velika", plocaTip: "indukciona", masina: 0, masinaTip: "ugradna", mikrotalasna: "ne" };
const opcijeSpoljnog = p => { const o = p.opcijeS = p.opcijeS || {}; for (const [k, v] of Object.entries(OPCIJE_S)) if (!(k in o)) o[k] = k === "kanta" && !stdKanta(p) ? false : v; return o; };   // isti objekat (izmene u listu ostaju)
function karticaOpcijaSpoljnog(p) {
    const o = opcijeSpoljnog(p), el = h("div"), cena = h("p", { class: "ukupno-malo" });
    const pokaziCenu = async () => { const r = await obracunSpoljnog(p); cena.textContent = "Orijentaciona cena: " + din(r.ukupno); };
    const osvezi = async () => { await projekti.sacuvaj(p); crtaj(); pokaziCenu(); };
    const izbor = (naslov, kljuc, opcije, iluK, iluV) => h("div", { class: "deko-red jedan-izbor", style: `--n:${opcije.length}` }, h("span", { class: "sitno" }, naslov),
        ...opcije.map(([v, t]) => h("button", { class: "cip" + (String(o[kljuc]) === String(v) ? " aktivan" : ""), onclick: () => { o[kljuc] = v; osvezi(); } }, ilu(iluK || kljuc, iluV ? iluV(v) : v), t)));
    function crtaj() {
        el.replaceChildren(...[
            h("p", { class: "opis" }, "„automatski“ = kako je prepoznato iz SketchUp modela (po nazivima delova i grupa). Izbor menja okov i cenu ponude."),
            izbor("Otvaranje frontova", "otvaranje", [["rucice", "ručice"], ["push", "push (bez ručica)"]], "rucice", v => v === "rucice"),
            izbor("LED ispod gornjih", "led", [["auto", "automatski"], ["ne", "bez LED"]], "led", v => v !== "ne"),
            saIlu(h("label", { class: "polje" }, "LED – tačno metara (prazno = kako je izabrano gore)", h("input", { type: "number", inputmode: "decimal", min: "0", step: "0.1", value: Number(o.led) > 0 ? o.led : "",
                onchange: e => { const v = Number(String(e.target.value).replace(",", ".")); o.led = v > 0 ? v : "auto"; osvezi(); } })), iluMesto("led", true)),
            h("p", { class: "sitno" }, "💡 Boja LED trake, daljinski i senzori: korak „6. Okov“."),
            izbor("Aspirator (crevo i reducir)", "aspirator", [["auto", "automatski"], ["da", "da"], ["ne", "ne"]], "aspirator", v => v !== "ne"),
            izbor("Sudopera u ceni", "sudopera", [["auto", "automatski"], ["da", "da"], ["ne", "ne (kupac ima svoju)"]], "sudopera", v => v === "ne" ? "ne" : "sredina"),
            izbor("Pop-up šuko u radnoj ploči", "popupSuko", [[false, "ne"], [true, "da"]]),
            izbor("Ugradna kanta za đubre", "kanta", [["auto", "uz sudoperu"], [true, "da"], [false, "ne"]], "kanta", v => v !== false),
            h("h2", {}, "Uređaji u kuhinji (za 🔌 Uređaji i montažu)"),
            izbor("Frižider", "frizider", [["ne", "nema"], ["samostojeci", "samostojeći"], ["ugradni", "ugradni"]]),
            izbor("Rerna", "rerna", [["ne", "nema"], ["donji", "ispod ploče"], ["stub", "u stubu"], ["sporet", "šporet"]]),
            izbor("Ploča za kuvanje", "ploca", [["velika", "4 ringle"], ["mala", "2 ringle"]]),
            izbor("Vrsta ploče", "plocaTip", [["indukciona", "indukciona"], ["obicna", "obična"]]),
            izbor("Mašina za sudove", "masina", [[0, "nema"], [60, "600mm"], [45, "450mm"]]),
            Number(o.masina) ? izbor("Vrsta mašine", "masinaTip", [["ugradna", "ugradna"], ["samostojeca", "samostojeća"]], "masina", () => o.masina) : null,
            izbor("Mikrotalasna", "mikrotalasna", [["ne", "nema / samostojeća"], ["ugradna", "ugradna"]]),
            cena].filter(Boolean));
    }
    crtaj(); pokaziCenu();
    return el;
}
// 💾 Projekat (kao kod kuhinje): .mist fajl, krojna lista CSV, SketchUp, GitHub, brisanje
function karticaProjektaSpoljnog(p) {
    return [h("button", { onclick: () => izveziFajl(p) }, "💾 Sačuvaj projekat (.mist – za SketchUp i drugi telefon)"),
        h("button", { onclick: () => izveziKrojnu(p) }, "📐 Krojna lista sa kantovima (CSV)"),
        ...bez(dugmadSketchup(p)),
        h("button", { onclick: async e => { e.target.disabled = true; try { await naGithub(p); poruka("☁ Poslato na GitHub."); } catch (er) { poruka("GitHub: " + er.message); } e.target.disabled = false; } }, "☁ Pošalji na GitHub (SketchUp i drugi uređaji)"),
        h("button", { class: "opasno", onclick: async () => { if (confirm("Obrisati projekat „" + (p.naziv || "Bez naziva") + "“?" + (podesavanja().githubToken ? " Briše se i sa GitHub-a – nestaje sa svih povezanih uređaja." : ""))) { await obrisiProjekat(p.id); location.hash = "#/"; } } }, "🗑 Obriši projekat")];
}
// 🔩 okov prepoznat iz delova (po pravilima) – količine i izmena pravila na istom mestu
async function karticaOkovaSpoljnog(p) {
    const r = await obracunSpoljnog(p), ok = r.stavke.filter(x => x.grupa === "Okov");
    return h("section", { class: "karta" }, h("h2", {}, "🔩 Okov prepoznat iz delova"),
        h("p", { class: "opis" }, "Po tekstu u nazivu dela (šarke, klizači, nogice…) – pravila menjate ovde, količine se odmah preračunaju."),
        ok.length ? h("table", { class: "stavke" }, h("tbody", {}, ...ok.map(x => h("tr", {}, h("td", {}, x.naziv), h("td", {}, `${String(x.kol).replace(".", ",")} ${x.jed}`)))))
            : h("p", { class: "opis upozorenje" }, "Nijedan okov nije prepoznat – proverite pravila (tekst u nazivu dela)."),
        r.nemaCene.length ? h("p", { class: "sitno" }, "Bez cene: " + r.nemaCene.join(", ")) : null,
        h("button", { class: "glavno", onclick: () => otvoriPravilaOkova(() => prikazi()) }, "⚙ Pravila prepoznavanja okova"));
}
// ===== Kuhinja iz SketchUp-a: 2. Dezeni – po ulogama delova (korpus, frontovi donji/gornji, deko, radna, leđa, ostalo), kant korpusa/fronta, zamena traka =====
const ULOGE_S = [["korpus", "Korpus"], ["frontD", "Frontovi donji"], ["frontG", "Frontovi gornji"], ["deko", "Deko (maske, lajsne, cokla)"], ["oblL", "Obloga zida – letvice"], ["oblP", "Obloga zida – podloga i maskice"], ["oblC", "Obloga zida – ploče"], ["radna", "Radna ploča"], ["hdf", "Leđa (HDF)"], ["ostalo", "Ostali delovi (dodato u SketchUp-u)"]];
const nz = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "dj");
const sifraIz = ime => String(ime || "").split(" - ")[0].trim();
const gornjiEl = el => /gornji|boks|visec|iznad/.test(nz(el)) && !/stub|visokar/.test(nz(el));
// uloga svakog dela (indeks u p.delovi): po nazivu dela i elementa; „dno“ visećeg u dezenu fronta ide sa frontovima
function ulogeDelova(delovi) {
    const osnovna = d => {
        if (jeOgledalo(d)) return "ogledalo";                               // ogledalo nema dezen (ne menja se sa leđima)
        const n = nz(d.naziv); if (/^gola profil/.test(n)) return "profil";   // alu profil: okov, ne ulazi ni u jednu grupu dezena
        if (/^letvica obloge/.test(n)) return "oblL"; if (/^(podloga|maskica) obloge/.test(n)) return "oblP"; if (/^ploca obloge/.test(n)) return "oblC";   // 🧱 obloge zida (24.12.)
        if (/radna/.test(n)) return "radna";
        if (Number(d.debljina) <= 0.6 || /ledja|hdf/.test(n)) return "hdf";
        if (/mask|lajsn|cokl|oblog|dezen fronta/.test(n)) return "deko";
        if (/^(vrata|klapna|slepi front|front|vf front)/.test(n) || / front$/.test(n)) return gornjiEl(d.element) ? "frontG" : "frontD";
        if (/stranic|podnic|^dno|^vrh|polic|rasponk|bocn|fiok|^vf |ogradic|pregrad|korpus/.test(n)) return "korpus";
        return "ostalo";
    };
    const u = delovi.map(osnovna), glavni = uloga => {           // najčešći materijal uloge (po komadima)
        const c = {}; delovi.forEach((d, i) => { if (u[i] === uloga) c[d.materijal] = (c[d.materijal] || 0) + (d.kol || 1); });
        return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    };
    const kor = glavni("korpus"), fD = glavni("frontD"), fG = glavni("frontG");
    delovi.forEach((d, i) => { if (u[i] === "korpus" && d.materijal !== kor) { const f = gornjiEl(d.element) ? fG : fD; if (f && d.materijal === f) u[i] = gornjiEl(d.element) ? "frontG" : "frontD"; } });
    return u;
}
// pronađeni dezen se pamti po spisku (WeakMap); važi dok je spisak iste dužine i dezen ima istu šifru i naziv
const DEZEN_IME = new WeakMap();
const dezenPoImenu = (ime, svi) => {
    let k = DEZEN_IME.get(svi); if (!k || k.n !== svi.length) DEZEN_IME.set(svi, k = { n: svi.length, m: new Map() });
    const z = k.m.get(ime); if (z && (!z.d || z.d.s === z.s && z.d.n === z.naz && tipPloce(z.d) === z.t)) return z.d;
    const d = nadjiDezenPoImenu(ime, svi); k.m.set(ime, { d, s: d && d.s, naz: d && d.n, t: d && tipPloce(d) }); return d;
};
const nadjiDezenPoImenu = (ime, svi) => svi.find(d => ime === `${d.s} - ${d.n}` || ime === `${d.s} - ${nazivDezena(d)}`) || svi.filter(d => d.s === sifraIz(ime)).sort((a, b) => (tipPloce(a) === "R") - (tipPloce(b) === "R"))[0] || null;
// ista izmena i u otvorenom SketchUp modelu: delovi (stari naziv/mere/materijal) + novi dezen ploče i/ili zamene traka
function posaljiIzmenuDelova(stari, novo, trake, kantovi) {
    if (!(window.sketchup && window.sketchup.zameni_delove) || !stari.length || bezSketchupIzmena) return;
    window.sketchup.zameni_delove(JSON.stringify({ delovi: stari, novo, trake, kantovi }));
}
const snimciDela = d => naziviUModelu(d).map(materijal => ({ ...snimakDela(d), materijal }));   // za SketchUp: svi nazivi tog dezena u modelu
const snimakDela = d => ({ naziv: d.naziv, duzina: d.duzina, sirina: d.sirina, debljina: d.debljina, materijal: d.materijal });
// promena dezena za izabrane delove; kant u dezenu ploče prati novi dezen, kant drugog dezena ostaje
async function promeniDezenDelova(p, idx, d) {
    const novoIme = `${d.s} - ${nazivDezena(d)}`, stari = [], trakeSve = {}, bili = new Set(); let promenjeno = 0;
    for (const i of idx) {
        const x = p.delovi[i]; if (!x || x.materijal === novoIme) continue;
        stari.push(...snimciDela(x)); promenjeno++; bili.add(x.materijal); const sf = sifraIz(x.materijal);
        for (const s of ["d1", "d2", "s1", "s2"]) { const k = x.kant && x.kant[s]; if (k && kantUDezenu(k, sf)) { const nv = novaTrakaZa(k, d); trakeSve[k] = nv; x.kant[s] = nv; } }
        x.materijal = novoIme; delete x.matSU;
    }
    if (!stari.length) return 0;
    for (const x of p.delovi) if (x.donja && bili.has(x.donja) && !p.delovi.some(y => y.materijal === x.donja)) x.donja = novoIme;   // dezen više nije u projektu: donja ploča ide na novi
    (p.zameneDezena = p.zameneDezena || []).push({ delova: promenjeno, novo: { s: d.s, n: d.n }, trake: trakeSve, datum: new Date().toISOString() });
    await projekti.sacuvaj(p);
    const z = dezenZaSketchup(d); posaljiIzmenuDelova(stari, z.materijal, trakeSve, z.kantovi);
    return promenjeno;
}
// zamena traka na izabranim delovima: mapa stara traka → nova (sa podacima trake za SketchUp)
async function promeniTrake(p, idx, mapa, kantovi) {
    const stari = []; let promenjeno = 0;
    for (const i of idx) { const x = p.delovi[i]; let ima = false; for (const s of ["d1", "d2", "s1", "s2"]) { const k = x.kant && x.kant[s]; if (k && mapa[k] && mapa[k] !== k) { if (!ima) { stari.push(...snimciDela(x)); promenjeno++; } ima = true; x.kant[s] = mapa[k]; } } }
    if (!stari.length) return 0;
    await projekti.sacuvaj(p); posaljiIzmenuDelova(stari, null, mapa, kantovi);
    return promenjeno;
}
const kantoviDezena = d => dezenZaSketchup(d).kantovi;
// 🎗 sve trake odjednom: ceo projekat, jedan dezen ili jedan sklop; menjaju se samo ivice koje već imaju traku
function zameniSveTrake(p, svi, gde0, posle) {
    const delovi = p.delovi || [], IV = ["d1", "d2", "s1", "s2"], br = v => String(Math.round(v * 10) / 10).replace(".", ","), sklopovi = d => elementiPloca.get(kljucSkice(d)) || (d.element ? [imeElementa(d.element)] : []);
    const saTrakom = delovi.map((_, i) => i).filter(i => !jeOgledalo(delovi[i]) && IV.some(s => (delovi[i].kant || {})[s]));
    const mats = [...new Set(saTrakom.map(i => delovi[i].materijal).filter(Boolean))], skl = [...new Set(saTrakom.flatMap(i => sklopovi(delovi[i])))].sort((a, b) => a.localeCompare(b, "sr", { numeric: true }));
    const st = { gde: gde0, koja: "", vrsta: "", boja: "", drugi: null }, telo = h("div");
    const uGde = () => saTrakom.filter(i => !st.gde || (st.gde[0] === "m" ? delovi[i].materijal === st.gde.slice(2) : sklopovi(delovi[i]).includes(st.gde.slice(2))));
    const nova = (d, t) => { const dz = st.boja === "drugi" ? st.drugi : dezenPoImenu(st.boja || d.materijal || "", svi); if (!dz) return t;
        return novaTrakaZa(jeSpojen(d) && /4[23]/.test(t) ? t : st.vrsta || t, dz); };   // spojena ploča od 36 mm ostaje na traci 2/42 (uža je ne pokriva)
    const izbor = (naslov, kljuc, grupe) => h("label", { class: "polje" }, naslov, h("select", { onchange: e => { st[kljuc] = e.target.value; if (kljuc === "gde") st.koja = ""; if (st.boja === "drugi" && kljuc === "boja") { st.drugi = null; } crtaj(); } },
        ...grupe.flatMap(([g, l]) => { const o = l.map(([v, t]) => h("option", { value: v, selected: v === st[kljuc] }, t)); return g ? [h("optgroup", { label: g }, ...o)] : o; })));
    const ploca = (t, dz, nas) => { const f = !t ? "#777" : dz && kantUDezenu(t, dz.s) ? "#d9a441" : "#8a6fd6", el = h("div", { class: "trake-sl" });
        el.innerHTML = `<svg viewBox="0 0 150 74" role="img" aria-label="${nas}"><rect x="10" y="10" width="130" height="54" fill="#C9D0DA" stroke="${f}" stroke-width="${/4[23]/.test(t) ? 9 : /abs/i.test(t) ? 6 : 3}"/><text x="75" y="42" text-anchor="middle" font-size="13" fill="#17202E">${nas}</text></svg>`; el.append(h("small", {}, t)); return el; };
    const crtaj = () => {
        const idx = uGde(), metri = new Map(), zam = new Map(); let vrsta = 0, m = 0;
        for (const i of idx) { const d = delovi[i]; let ima = false; for (const s of IV) { const t = (d.kant || {})[s]; if (!t) continue; const mm = (s[0] === "d" ? d.duzina : d.sirina) * (d.kol || 1) / 100; metri.set(t, (metri.get(t) || 0) + mm);
            if (st.koja && t !== st.koja) continue; const n = nova(d, t); if (n === t) continue; ima = true; m += mm; const k = t + " → " + n, x = zam.get(k) || { t, n, d, m: 0 }; x.m += mm; zam.set(k, x); } if (ima) vrsta++; }
        const l = [...zam.values()].sort((a, b) => b.m - a.m), prva = l[0];
        const uSklopu = st.gde[0] === "s" ? idx.filter(i => sklopovi(delovi[i]).length > 1).length : 0;
        telo.replaceChildren(...[
            izbor("Gde se menjaju trake", "gde", [["", [["", "Ceo projekat"]]], ["Dezen", mats.map(x => ["m:" + x, x])], ["Sklop", skl.map(x => ["s:" + x, x])]]),
            izbor("Koje trake", "koja", [["", [["", "Sve trake"], ...[...metri].sort((a, b) => b[1] - a[1]).map(([t, x]) => [t, `${t} (${br(x)} m)`])]]]),
            h("div", { class: "dve" }, izbor("Nova vrsta", "vrsta", [["", [["", "ostaje kakva je"], ["PVC 0.5/22", "PVC 0.5/22"], ["ABS 1/22", "ABS 1/22"], ["ABS 2/22", "ABS 2/22"], ["ABS 2/42", "ABS 2/42"]]]]),
                izbor("Novi dezen trake", "boja", [["", [["", "u dezenu svoje ploče"]]], ["Dezeni iz projekta", [...new Set(delovi.map(d => d.materijal).filter(x => x && dezenPoImenu(x, svi)))].map(x => [x, x])], ["Cenovnik", [["drugi", st.drugi ? `${st.drugi.s} ${nazivDezena(st.drugi)}` : "drugi dezen…"]]]])),
            st.boja === "drugi" && !st.drugi ? biracDezena({ svi, uProjektu: dezeniProjekta(p, svi), naIzbor: d => { st.drugi = d; crtaj(); } }) : null,
            prva ? h("div", { class: "trake-pre-posle" }, ploca(prva.t, dezenPoImenu(prva.d.materijal || "", svi), "sada"), h("b", {}, "→"), ploca(prva.n, dezenPoImenu(prva.d.materijal || "", svi), "posle")) : null,
            ...l.map(x => h("div", { class: "el-red" }, h("span", { style: "flex:1" }, `${x.t} → ${x.n}`), h("span", { class: "sitno" }, br(x.m) + " m"))),
            uSklopu ? h("p", { class: "opis upozorenje" }, `⚠ ${uSklopu} vrsta ploča iz ovog sklopa stoji i u drugim sklopovima (isti red u listi) – traka se menja i tamo.`) : null,
            idx.some(i => jeSpojen(delovi[i])) && /22/.test(st.vrsta) ? h("p", { class: "sitno" }, "🔗 Spojene ploče od 36 mm ostaju na traci ABS 2/42, jer je traka od 22 mm uža od ploče.") : null,
            h("p", { class: "sitno" }, "Ivice bez trake ostaju bez trake." + (window.sketchup ? " Ista izmena ide i u otvoreni SketchUp model." : "")),
            h("button", { class: "glavno", disabled: !l.length, onclick: async () => {
                const grupe = new Map(); for (const i of idx) { const k = delovi[i].materijal + "|" + jeSpojen(delovi[i]); if (!grupe.has(k)) grupe.set(k, []); grupe.get(k).push(i); }
                for (const g of grupe.values()) { const mapa = {}; let kv = {}; for (const i of g) for (const s of IV) { const t = (delovi[i].kant || {})[s]; if (!t || st.koja && t !== st.koja) continue; const n = nova(delovi[i], t); if (n !== t) mapa[t] = n; }
                    const dz = st.boja === "drugi" ? st.drugi : dezenPoImenu(st.boja || delovi[g[0]].materijal || "", svi); if (dz) kv = kantoviDezena(dz);
                    if (Object.keys(mapa).length) await promeniTrake(p, g, mapa, kv); }
                li.remove(); poruka(`🎗 Trake zamenjene: ${vrsta} vrsta delova, ${br(m)} m`); posle(); } }, l.length ? `🎗 Zameni trake (${vrsta} vrsta delova, ${br(m)} m)` : "Nema šta da se menja")
        ].filter(Boolean));
    };
    if (st.gde && (st.gde[0] === "m" ? !mats.includes(st.gde.slice(2)) : !skl.includes(st.gde.slice(2)))) st.gde = "";
    const li = otvoriList("🎗 Zameni sve trake", telo); crtaj();
}
// ⬇ spojena ploča 2 × 18 mm: donja (skrivena) ploča u drugom dezenu iz projekta, obično dezen korpusa
function zameniDonjuPlocu(p, svi, d, predlog, posle) {
    const delovi = p.delovi || [], gornji = dezenPoImenu(d.materijal || "", svi), iste = delovi.filter(x => jeSpojen(x) && x.materijal === d.materijal), m2 = x => x.duzina * x.sirina * (x.kol || 1) / 10000 * (1 + OTPAD), st = { sve: false }, telo = h("div");
    const id = x => { const z = dezenPoImenu(x || "", svi); return z ? z.s + "|" + z.n : x; };
    const kand = [...new Map([...new Set(delovi.filter(x => !jeSpojen(x) || x.donja).flatMap(x => [jeSpojen(x) ? null : x.materijal, x.donja]).filter(Boolean))].map(m => [id(m), m])).values()].map(m => ({ m, dz: dezenPoImenu(m, svi) }))
        .filter(x => x.dz && id(x.m) !== id(d.materijal) && !["R", "C", "H"].includes(tipPloce(x.dz)) && Math.abs((x.dz.d || 18) - 18) < 1).sort((a, b) => (b.dz === predlog) - (a.dz === predlog) || (a.dz.c || 0) - (b.dz.c || 0));
    const primeni = async m => { const l = st.sve ? iste : [d]; for (const x of l) if (m) x.donja = m; else delete x.donja; await projekti.sacuvaj(p); li.remove(); poruka(m ? `⬇ Donja ploča: ${m} (${l.reduce((a, x) => a + (x.kol || 1), 0)} kom)` : "Obe ploče su opet isti dezen."); posle(); };
    const crtez = () => { const s = dezenPoImenu(donjaPloca(d) || (kand[0] || {}).m || "", svi), el = h("div", { class: "donja-sl" }), sl = (z, y, b) => `<rect x="20" y="${y}" width="300" height="30" fill="${b}"/>` + (z && z.img ? `<image href="${z.img}" x="20" y="${y}" width="300" height="30" preserveAspectRatio="xMidYMid slice"/>` : "") + `<rect x="20" y="${y}" width="300" height="30" fill="none" stroke="#6b5636"/>`;
        el.innerHTML = `<svg viewBox="0 0 560 112" role="img" aria-label="Spojena ploča: gornja i donja iverica od 18 mm">${sl(gornji, 24, "#caa36a")}${sl(s, 56, "#f1efe9")}<rect x="12" y="22" width="8" height="66" fill="#b3261e"/><rect x="320" y="22" width="8" height="66" fill="#b3261e"/><text x="342" y="44" font-size="14" fill="#f3e9dc">⬆ gornja, vidi se: ${gornji ? gornji.s : "?"}</text><text x="342" y="76" font-size="14" fill="#9fd6a8">⬇ donja, skrivena: ${s ? s.s : "?"}</text><text x="20" y="106" font-size="13" fill="#e8a59d">crveno: traka 2/42 preko obe ploče</text></svg>`; return el; };
    const red = (m, dz, tekst, izabran) => h("button", { class: "donja-izbor" + (izabran ? " aktivan" : ""), onclick: () => primeni(m) }, dz && dz.img ? h("img", { src: dz.img, alt: "" }) : h("span", { class: "bez-slike" }), h("span", {}, h("b", {}, dz ? `${dz.s} ${nazivDezena(dz)}` : d.materijal), h("small", {}, tekst)));
    const crtaj = () => { const l = st.sve ? iste : [d], kv = l.reduce((a, x) => a + m2(x), 0); telo.replaceChildren(...[
        crtez(), h("p", { class: "opis" }, `${d.naziv} · ${d.kol || 1} × ${mm1(d.duzina)}×${mm1(d.sirina)}×${mm1(d.debljina)} mm. Donja ploča se seče iz izabranog dezena, bez kanta. Traka 2/42 ostaje jednom, oko spojene ploče.`),
        iste.length > 1 ? h("label", { class: "cek-red" }, h("input", { type: "checkbox", checked: st.sve, onchange: e => { st.sve = e.target.checked; crtaj(); } }), ` Isto za sve spojene ploče ovog dezena (${iste.reduce((a, x) => a + (x.kol || 1), 0)} kom)`) : null,
        red("", gornji, "isti dezen kao gornja ploča", !donjaPloca(d)),
        ...kand.map(x => { const r = gornji && gornji.c && x.dz.c ? (gornji.c - x.dz.c) * kv : 0; return red(x.m, x.dz, [x.dz === predlog ? "dezen korpusa" : "", x.dz.c ? `${din(x.dz.c)}/m²` : "bez cene", r ? `materijal ${r > 0 ? "jeftiniji" : "skuplji"} za oko ${din(Math.abs(r))}` : ""].filter(Boolean).join(" · "), donjaPloca(d) === x.m); }),
        kand.length ? null : h("p", { class: "opis upozorenje" }, "U projektu nema drugog dezena od 18 mm."),
        h("p", { class: "sitno" }, "SketchUp model se ne menja: spoj je u njemu jedna ploča od 36 mm.")].filter(Boolean)); };
    const li = otvoriList("⬇ Donja ploča spoja", telo); crtaj();
}
// ===== Kuhinja iz aplikacije u koracima 4 i 5 izgleda kao projekat iz SketchUp-a (traženo 21.12., „potpuno isto“) =====
// ploče modela kuhinje postaju „delovi“ i skica (p3) privremenog projekta; izmene (trake, dezen dela, 🗑) se vraćaju u kuhinju kao p.kantIzmene / p.dezeni
let levoKuhinje = "ploce", bezSketchupIzmena = false;
const sacuvajProjekat0 = projekti.sacuvaj.bind(projekti);
{ const uzmi0 = projekti.uzmi, sve0 = projekti.sve; projekti.uzmi = async id => postaviGod(await uzmi0(id)); projekti.sve = async () => (await sve0()).map(postaviGod); }   // široki frontovi: god uspravno i u ranije uvezenim projektima
projekti.sacuvaj = x => { if (x && x.__kuhinja) return x.__kuhinja.sacuvaj(); if (x && x.nosiPrevoz && x.kupacId) prevozUKupca(x); postaviGod(x); return sacuvajProjekat0(x); };   // projekat koji nosi prevoz: km i kupcu
// ===== 📺 TV set kao poseban projekat kupca (21.12.): elementi (boks, polica, maska, lamele) → ploče kao projekat iz SketchUp-a =====
// Iznutra je projekat „spoljni“ sa p.tvset: koraci 4–7 su isti kao kod uvučenog projekta. Kad se promene elementi, ploče se ponovo naprave,
// a izmene traka / dezena po ploči (isti ključ) i obrisane ploče ostaju. Početni raspored: kao model korisnika; maska po veličini TV-a (inči).
const TV_PODRAZ = { zid: 300, inci: 65 };
const tvMereIzInca = inci => { const d = (Number(inci) || 65) * 2.54; return { s: d * 0.8716, v: d * 0.4903 }; };   // ekran 16:9 (cm)
function maskaPoTv(t) { const m = tvMereIzInca(t.inci); return { sirina: Math.round(m.s + 20), visina: Math.round(m.v + 20) }; }   // TV + po 100 mm sa svake strane
function podrazumevaniTv(t) {
    const W = Number(t.zid) || TV_PODRAZ.zid, mk = maskaPoTv(t);
    return [{ vrsta: "boks", x: 0, sirina: W }, { vrsta: "polica", x: 0 }, { vrsta: "maska", x: Math.round((W - mk.sirina) / 2), ...mk }, { vrsta: "lamele", x: Math.max(0, W - 65) }];
}
async function modelTv(p) {
    const [tvm, m3, baza] = await Promise.all([import("./tvset.js"), import("./model3d.js"), dezeni()]), t = p.tvset || {};
    const elementi = (t.elementi || []).map((e, i) => { const x = tvm.tvElement(e.vrsta, saZonama(p, e)); return { naziv: x.naziv, kljuc: "A:t:" + i, zid: "A", x: Number(e.x) || 0, sirina: x.sirina, delovi: x.delovi }; });
    const nadji = s => s && baza.dezeni.find(d => d.s === s.s && d.m === s.m), w908 = baza.dezeni.find(d => d.s === "W908 SM" && d.m === "F");
    const fr = nadji(t.hrast) || baza.dezeni.find(d => d.s === "K365 PW" && d.m === "F") || w908, kor = nadji(t.belo) || w908;
    const ob = oblogaMat(p, baza, fr), zidovi = jeSamoObloga(p) ? zidoviObloge(p) : [{ kljuc: "A", pocetak: [0, 0], pravac: [1, 0], normala: [0, 1] }];
    if (ob.slobodni) elementi.push(...napraviSlobodne(ob.slobodni, zidoviObloge(p)));   // ⬜ elementi po meri
    if (ob.oblogeZida) elementi.push(...napraviOblogu(ob.oblogeZida, zidoviObloge(p), elementi));   // 🧱 obloge zida (24.12.)
    const { materijali, kantovi } = m3.materijaliIKantovi(elementi, { korpus: kor, front: fr, deko: fr, hdf: baza.dezeni.find(d => d.m === "H") || null, kantKorpusa: kor, oz: ob.oz }, obracunIzPodesavanja().kant || {});
    return { format: "mist-kuhinja-model", verzija: 2, jedinica: "cm", zidovi, elementi, materijali, kantovi };
}
// ploče modela aplikacije → delovi i skica (p3) kao kod projekta iz SketchUp-a
function deloviIzModela(model, svi) {
    const iz = izvor3dModela(model, svi).podaci, grupa = new Map(iz.grupe.map(g => [g.id, g])), delovi = [], poGrupi = new Map(), zauzet = new Map(), p3 = [];
    for (const x of iz.ploce) {
        const d = x.src; if (/okov|šarka|ručica|nogica|klizač/i.test(d.naziv)) continue;
        const o = osePloce(d), mt = (model.materijali || {})[d.mat] || {}, mat = mt.sifra ? `${mt.sifra} - ${mt.naziv || ""}` : String(d.mat), kant = { ...(d.kant || {}) };
        const gk = JSON.stringify([d.naziv, [o.duzina, o.sirina, o.debljina].map(v => Math.round(v * 10)), mat, d.mat, Object.entries(kant).sort()]);
        let deo = poGrupi.get(gk);
        if (!deo) { const g = grupa.get(x.g), el = g && g.el; deo = { naziv: d.naziv, element: el ? el.naziv : "", kol: 0, duzina: o.duzina, sirina: o.sirina, debljina: o.debljina, materijal: mat, kant, tvUloga: el && el.slobodan ? "po meri:" + (d.naziv === "cokla" ? "cokla" : d.mat) : /^oz:/.test(d.mat) || d.mat === "deko" ? d.mat : "korpus", ...(/^oz:/.test(d.mat) || el && el.slobodan ? { oz: 1 } : {}) };
            const k0 = kljucSkice(deo), n = zauzet.get(k0) || 0; if (n) deo.raz = n; zauzet.set(k0, n + 1); poGrupi.set(gk, deo); delovi.push(deo); }
        deo.kol++;
        p3.push({ g: x.g, k: kljucSkice(deo), p: x.p, iv: x.iv, m: x.mere, mat, ...(deo.oz ? { oz: 1 } : {}) });
    }
    return { delovi, p3, g3: Object.fromEntries(iz.grupe.map(g => [g.id, g.naziv])), gr: Object.fromEntries(iz.grupe.filter(g => g.rod).map(g => [g.id, g.rod])) };
}
// izmene korisnika na pločama koje se ponovo prave (TV set, obloge): dezen, trake i obrisane ploče ostaju
function zadrziIzmene(p, r, svi) {
    const stari = new Map((p.delovi || []).map(d => [kljucSkice(d), d])), dom = {}, trake = {};
    for (const d of p.delovi || []) if (d.tvUloga) { const c = dom[d.tvUloga] = dom[d.tvUloga] || {}; c[d.materijal] = (c[d.materijal] || 0) + (d.kol || 1); if (d.oz) for (const v of Object.values(d.kant || {})) if (v) { const q = trake[d.tvUloga] = trake[d.tvUloga] || {}; q[v] = (q[v] || 0) + (d.kol || 1); } }   // dezen uloge posle „Promeni ›“ u Dezenima
    for (const d of r.delovi) {
        const s = stari.get(kljucSkice(d)); if (s) { d.materijal = s.materijal; d.kant = { ...(s.kant || {}) }; if (s.gxR) d.gxR = s.gxR; continue; }   // ista ploča: zadrži dezen, trake i okrenut god
        const c = dom[d.tvUloga], top = c && Object.entries(c).sort((a, b) => b[1] - a[1])[0], tr = trake[d.tvUloga] && Object.entries(trake[d.tvUloga]).sort((a, b) => b[1] - a[1])[0];
        if (tr) for (const s2 of Object.keys(d.kant)) if (d.kant[s2]) d.kant[s2] = tr[0];                    // obloga: izabrana traka ostaje i kad se promene mere
        if (!top || top[0] === d.materijal) continue;
        const nd = dezenPoImenu(top[0], svi), sf = sifraIz(d.materijal); if (!nd) continue;
        if (!tr) for (const s2 of Object.keys(d.kant)) if (d.kant[s2] && kantUDezenu(d.kant[s2], sf)) d.kant[s2] = novaTrakaZa(d.kant[s2], nd);
        d.materijal = top[0];
    }
    for (const o of p.obrisaniDelovi || []) { let ost = o.kol || 1; const k = kljucSkice(o); for (const d of r.delovi) if (ost > 0 && kljucSkice(d) === k) { const u = Math.min(ost, d.kol); d.kol -= u; ost -= u; } }
}
async function obnoviTv(p) {
    const svi = (await dezeni()).dezeni, model = await modelTv(p), r = deloviIzModela(model, svi); zadrziIzmene(p, r, svi); if (p.oblogeZida) p.oblogeZida.potpis = potpisObloge(p);
    const t = r.p3.flatMap(x => (x.p || []).flat()), mn = i => Math.min(...t.map(q => q[i])), mx = i => Math.max(...t.map(q => q[i]));
    p.delovi = r.delovi.filter(d => d.kol > 0);
    p.skice = { ...(p.skice || {}), p3: r.p3, g3: r.g3, gr: r.gr, pv: 4, polozaj: true, ...(t.length ? { mere: { sirina: mx(0) - mn(0), dubina: mx(1) - mn(1), visina: mx(2) - mn(2) } } : {}) };
    return p;
}
async function noviTvSet(k) {
    const s = podesavanja(), t = { ...TV_PODRAZ, hrast: { s: "K365 PW", m: "F" }, belo: { s: "W908 SM", m: "F" } }; t.elementi = podrazumevaniTv(t);
    const p = { id: noviId(), vrsta: "spoljni", tvset: t, izvor: "aplikacija (TV set)", naziv: await sledeciNaziv(k, "TV set"), napravljen: new Date().toISOString(), delovi: [], ceneOpcije: { procenat: s.procenat } };
    podaciKupcaUStavku(k, p); await obnoviTv(p); await projekti.sacuvaj(p);
    location.hash = `#/p/${p.id}/podaci`;
}
// ===== 🧱 Obloge zida (24.12.): p.oblogeZida = { zidovi: { A: { tip, sirina, razmak, visina, brojPloca, uticnice, iskljuceni } }, dezeni } – isto za sve vrste projekata =====
// Kuhinja, garderober i TV set: obloga je deo modela. Uvučen projekat: ploče obloge se dodaju uz ploče iz SketchUp-a (oz: 1). Posebna stavka: TV set bez elemenata (samoObloga).
const imaDodatke = p => !!(p.oblogeZida || (p.slobodni || []).length);   // obloga zida ili elementi po meri
function jeSamoObloga(p) { return !!(p && p.tvset && p.tvset.samoObloga); }
const jeUvucen = p => p.vrsta === "spoljni" && !p.tvset, brojP3 = p => ((p.skice || {}).p3 || []).filter(x => !x.oz || p.tvset).length;
const mereObloge = p => p.vrsta === "garderober" ? { ...((p.garderober || {}).prostor || {}), oblik: (p.garderober || {}).oblik === "L" ? "L" : "ravna", duzina: (p.garderober || {}).duzina, duzina2: (p.garderober || {}).duzina2 } : p.vrsta === "spoljni" ? p.mereProstora || {} : p.mere || {};
const potpisObloge = p => { const { potpis, ...o } = p.oblogeZida || {}; return JSON.stringify([o, p.mereProstora || null, p.visina || null, (p.tvset || {}).zid || null]); };
// uvučen model: okvir u kom su zidovi (po skici), da obloga stoji tačno uz nameštaj
function okvirUvucenog(p) {
    const pl = ((p.skice || {}).p3 || []).filter(x => !x.oz); if (!pl.length) return null;
    const q = { ...p, delovi: (p.delovi || []).filter(d => !d.oz), skice: { ...p.skice, p3: pl } }, l = p3Skice(q), rot = p3Okret.get(pl) || (v => v), t = l.flatMap(x => licaPloce(x).flat());
    return { l, rot, x0: Math.min(...t.map(v => v[0])), y1: Math.max(...t.map(v => v[1])) };
}
function zidoviObloge(p) {
    if (p.tvset && !p.tvset.samoObloga) return [{ kljuc: "A", naziv: "zid", duzina: p.tvset.zid || 300, pocetak: [0, 0], pravac: [1, 0], normala: [0, 1] }];
    const nacrtani = jeUvucen(p) && !izMerenjaP(p) ? (p.skice || {}).prostor || [] : [];
    if (nacrtani.length) { const o = okvirUvucenog(p), rot = (o || {}).rot || (v => v);                 // zidovi nacrtani u SketchUp-u: tačna mesta, prozori i vrata
        return nacrtani.map((z, i) => { let P = rot(z.pocetak), u = rot([...z.pravac, 0]), n = rot([...z.normala, 0]), D = z.duzina, ob = false; P = [P[0], -P[1]]; u = [u[0], -u[1]]; n = [n[0], -n[1]];
            if (u[0] * n[1] - u[1] * n[0] < 0) { P = [P[0] + u[0] * D, P[1] + u[1] * D]; u = [-u[0], -u[1]]; ob = true; }
            return { kljuc: "ABCDEFGH"[i] || "Z" + i, naziv: "zid " + ("ABCDEFGH"[i] || i + 1), duzina: D, visina: z.visina, pocetak: P, pravac: u, normala: n, nacrtan: true, otvori: (z.otvori || []).map(q => ({ x0: ob ? D - q.x1 : q.x0, x1: ob ? D - q.x0 : q.x1, z0: q.z0, z1: q.z1, vrsta: q.z0 < 10 ? "vrata" : "prozor" })) }; }); }
    const m = mereObloge(p), Dz = [m.duzina, m.duzina2, m.duzina3].map(v => Number(v) || 240), mk = (kljuc, naziv, duzina, pocetak, pravac, normala) => ({ kljuc, naziv, duzina, pocetak, pravac, normala });
    const levi = () => mk("A", "levi zid", Dz[0], [0, Dz[0]], [0, -1], [1, 0]);
    if (m.oblik === "L" && !/^Čeoni/i.test((m.nazivi || [])[0] || "")) return [levi(), mk("B", "čeoni zid", Dz[1], [0, 0], [1, 0], [0, 1])];
    if (m.oblik === "L") return [mk("A", "čeoni zid", Dz[0], [0, 0], [1, 0], [0, 1]), mk("B", "desni zid", Dz[1], [Dz[0], 0], [0, 1], [-1, 0])];
    if (m.oblik === "U") return [levi(), mk("B", "čeoni zid", Dz[1], [0, 0], [1, 0], [0, 1]), mk("C", "desni zid", Dz[2], [Dz[1], 0], [0, 1], [-1, 0])];
    return [mk("A", "zid", Number(m.duzina) || 300, [0, 0], [1, 0], [0, 1])];
}
// podaci za pravljenje obloge + dezeni (mat.oblogeZida, mat.oz); prazno ako u projektu nema obloge
function oblogaMat(p, baza, front) {
    const sl = (p.slobodni || []).length ? { slobodni: p.slobodni } : {}, o = p.oblogeZida; if (!o || !Object.values(o.zidovi || {}).some(z => z && z.tip)) return sl;
    const nadji = s => s && baza.dezeni.find(d => d.s === s.s && d.m === s.m), w908 = baza.dezeni.find(d => d.s === "W908 SM" && d.m === "F"), hr = nadji((p.tvset || {}).hrast) || front || baza.dezeni.find(d => d.s === "K365 PW" && d.m === "F") || w908, dz = { ...(o.dezeni || {}) };
    // projekat sa spiskom ploča (TV set, uvučen, samo obloga): dezen izabran u koraku 5 je na pločama – isti ide i u 3D, PDF i SketchUp
    if (p.vrsta === "spoljni") for (const k of ["letvice", "podloga", "maskica", "ploce"]) { const c = {}; for (const d of p.delovi || []) if (d.oz && d.tvUloga === "oz:" + k) c[d.materijal] = (c[d.materijal] || 0) + (d.kol || 1); const top = Object.entries(c).sort((a, b) => b[1] - a[1])[0], n = top && dezenPoImenu(top[0], baza.dezeni); if (n) dz[k] = { s: n.s, m: n.m }; }
    const oz = { letvice: nadji(dz.letvice) || hr, podloga: nadji(dz.podloga) || w908, ploce: nadji(dz.ploce) || hr }; oz.maskica = nadji(dz.maskica) || oz.podloga;
    const m = mereObloge(p), iz = izMerenjaP(p) || {}, prepreke = {}, uticnice = {}, slobodni = {}, dod = (z, q) => (prepreke[z || "A"] = prepreke[z || "A"] || []).push(q);
    for (const sf of ["", "2", "3"]) if (m["prozor" + sf + "Sirina"] > 0 && (sf === "" || (Number(m.prozora) || 1) >= Number(sf))) { const a = Number(m["prozor" + sf + "Od"]) || 0, d = m["prozor" + sf + "Parapet"] ?? 90; dod(m["prozor" + sf + "Zid"], { x0: a, x1: a + m["prozor" + sf + "Sirina"], z0: d, z1: d + (m["prozor" + sf + "Visina"] || 140), vrsta: "prozor" }); }
    for (const v of m.vrata || []) if (v && v.sirina > 0) dod(v.zid, { x0: Number(v.od) || 0, x1: (Number(v.od) || 0) + v.sirina, z0: Number(v.odPoda) || 0, z1: (Number(v.odPoda) || 0) + (Number(v.visina) || 205), vrsta: "vrata" });
    for (const v of m.radijatori || []) if (v && v.sirina > 0) dod(v.zid, { x0: Number(v.od) || 0, x1: (Number(v.od) || 0) + v.sirina, z0: 0, z1: (Number(v.odPoda) || 10) + (Number(v.visina) || 60), vrsta: "radijator" });
    for (const q of ["stub", "stub2"]) if (m[q + "Sirina"] > 0) { const a = Number(m[q + "Od"]) || 0; dod(m[q + "Zid"], { x0: a, x1: a + m[q + "Sirina"], z0: 0, z1: 999, vrsta: "stub" }); }
    for (const [z, l] of Object.entries(iz.zone || {})) for (const q of l) { if (/^(uticnica|duo|prekidac|tv|trofazna|led)$/.test(q.tip)) (uticnice[z] = uticnice[z] || []).push({ x: (q.x1 + q.x2) / 2, z: (q.y1 + q.y2) / 2, ime: q.ime + " " + q.o }); else if (/^(bojler|tabla|gas|ventilacija|nisa)$/.test(q.tip)) dod(z, { x0: q.x1, x1: q.x2, z0: q.y1, z1: q.y2, vrsta: q.tip }); }
    for (const z of Object.keys(o.zidovi)) { const s = o.zidovi[z] || {}; slobodni[z] = { L: !!s.krajL, D: !!s.krajD }; }
    if (jeUvucen(p)) for (const z of zidoviObloge(p)) for (const q of z.otvori || []) dod(z.kljuc, q);
    return { ...sl, oz, oblogeZida: { zidovi: o.zidovi, visina: p.visina || m.visina || 260, prepreke, uticnice, kosine: iz.kosine || {}, slobodni } };
}
// elementi obloge projekta (za karticu, PDF i uvučene)
async function elementiObloge(p) {
    const baza = await dezeni(); if (!oblogaMat(p, baza).oblogeZida) return [];
    if (p.vrsta === "garderober") return (await podaciGarderobera(p)).model.elementi.filter(e => e.obloga);
    if (p.tvset) return (await modelTv(p)).elementi.filter(e => e.obloga);
    if (p.vrsta === "spoljni") return (await modelOblogeUvucenog(p)).elementi.filter(e => e.obloga);
    return modelKuhinjeT(planProjekta(p), materijal(p, baza), {}).elementi.filter(e => e.obloga);
}
async function modelOblogeUvucenog(p, zaMesto = false) {
    const baza = await dezeni(), svi = baza.dezeni, zidovi = zidoviObloge(p), o = okvirUvucenog(p), delovi = (p.delovi || []).filter(d => !d.oz), ul = ulogeDelova(delovi), iF = ul.findIndex(u => u === "frontD" || u === "frontG"), ob = oblogaMat(p, baza, iF >= 0 ? dezenPoImenu(delovi[iF].materijal || "", svi) : null);
    if (!ob.oblogeZida && !ob.slobodni && !zaMesto) return { elementi: [], zidovi, materijali: {}, kantovi: {}, X0: 0, Y0: 0, rot: v => v };
    // nameštaj iz SketchUp-a: kutija po grupi; bez nacrtanih zidova leđa nameštaja su na čeonom zidu, levi kraj uz levi zid (pomak se menja u kartici)
    const nacrtan = zidovi.some(z => z.nacrtan), [X0, Y0] = o && !nacrtan ? [o.x0 - (Number((p.oblogeZida || {}).pomak) || 0), o.y1] : [0, 0], poG = new Map();
    for (const x of (o && o.l) || []) { if (NIJE_NAMESTAJ.test(String(x.k).split("|")[0]) || NIJE_NAMESTAJ.test(((p.skice || {}).g3 || {})[String(x.g)] || "")) continue; const m = String(x.k).split("|").slice(-3).map(Number); if (m[2] > 60 && m[0] >= 1800) continue;   // zidovi i pod nisu nameštaj
        const t = licaPloce(x).flat(), k = [0, 1, 2].flatMap(i => { const l = t.map(v => i === 1 ? Y0 - v[1] : v[i] - (i === 0 ? X0 : 0)); return [Math.min(...l), Math.max(...l)]; }); const g = String(x.g || 0); if (!poG.has(g)) poG.set(g, []); poG.get(g).push({ box: k }); }
    const okvir = { kljuc: "_", pocetak: [0, 0], pravac: [1, 0], normala: [0, 1], duzina: 0 };
    const namestaj = [...poG].map(([g, l]) => ({ naziv: "g" + g, kljuc: g !== "0" && l.length <= 60 ? g : null, zid: "_", x: 0, delovi: l }));
    const slob = napraviSlobodne(ob.slobodni, zidovi), zauzeto = zauzetoNaZidu([...namestaj, ...slob], [okvir, ...zidovi]), iK = ul.findIndex(u => u === "korpus"), dzU = i => i >= 0 ? dezenPoImenu(delovi[i].materijal || "", svi) : null, w908 = svi.find(d => d.s === "W908 SM" && d.m === "F"), kor = dzU(iK) || w908, fr = dzU(iF) || w908;
    const elementi = [...slob, ...(ob.oblogeZida ? napraviOblogu({ ...ob.oblogeZida, zauzeto }, zidovi, []) : [])], { materijaliIKantovi } = await import("./model3d.js");
    return { zidovi, elementi, ...materijaliIKantovi(elementi, { korpus: kor, front: fr, deko: fr, hdf: svi.find(d => d.m === "H") || null, kantKorpusa: kor, oz: ob.oz }, obracunIzPodesavanja().kant || {}), format: "mist-kuhinja-model", verzija: 2, jedinica: "cm", zauzeto, X0, Y0, rot: o ? o.rot : v => v };
}
// ploče obloge u uvučenom projektu (zamenjuju prethodne; ploče iz SketchUp-a se ne diraju)
async function obnoviOblogu(p) {
    if (!imaDodatke(p) && !(p.tvset || (p.delovi || []).some(d => d.oz))) return p;
    if (p.tvset) return obnoviTv(p);
    if (p.vrsta !== "spoljni") return p;
    const svi = (await dezeni()).dezeni, m = await modelOblogeUvucenog(p), r = deloviIzModela(m, svi), stari = (p.delovi || []).filter(d => d.oz); zadrziIzmene({ ...p, delovi: stari }, r, svi);
    const ex = m.rot([1, 0, 0]), ey = m.rot([0, 1, 0]), nazad = q => { const a = q[0] + m.X0, b = q[1] + m.Y0; return [a * ex[0] + b * ex[1], a * ey[0] + b * ey[1], q[2]]; };   // iz okvira skice u okvir SketchUp modela
    const sk = p.skice = p.skice || { pv: 4, polozaj: true }, g3 = Object.fromEntries(Object.entries(sk.g3 || {}).filter(([g]) => !/^oz/.test(g))), p3 = (sk.p3 || []).filter(x => !x.oz);
    for (const x of r.p3) p3.push({ ...x, g: "oz" + x.g, p: x.p.map(f => f.map(nazad)), iv: Object.fromEntries(Object.entries(x.iv).map(([s, f]) => [s, f.map(nazad)])) });
    for (const [g, n] of Object.entries(r.g3)) g3["oz" + g] = n;
    p.delovi = [...(p.delovi || []).filter(d => !d.oz), ...r.delovi.filter(d => d.kol > 0)]; Object.assign(sk, { p3, g3 }); if (p.oblogeZida) p.oblogeZida.potpis = potpisObloge(p); return p;
}
async function novaObloga(k) {
    const s = podesavanja(), t = { zid: 300, inci: 65, samoObloga: true, hrast: { s: "K365 PW", m: "F" }, belo: { s: "W908 SM", m: "F" }, elementi: [] };
    const p = { id: noviId(), vrsta: "spoljni", tvset: t, oblogeZida: { zidovi: { A: { ...OBLOGA_PODRAZ } } }, mereProstora: { oblik: "ravna", duzina: 300, duzina2: 240, duzina3: 240 }, izvor: "aplikacija (obloga zida)", naziv: await sledeciNaziv(k, "Obloga zida"), napravljen: new Date().toISOString(), delovi: [], ceneOpcije: { procenat: s.procenat } };
    podaciKupcaUStavku(k, p); await obnoviTv(p); await projekti.sacuvaj(p);
    location.hash = `#/p/${p.id}/podaci`;
}
// Obloga je element koji se dodaje (izbor korisnika 24.12.): „➕ Dodaj element“ u alatima koraka Raspored, isto za sve vrste projekata. Kartica u samom koraku ostaje samo kod posebne stavke „Obloga zida“.
const TIPOVI_OBLOGE = [["letvice", "Obloga zida – letvice na podlozi"], ["ploce", "Obloga zida – ploče"]];
const imeZidaObloge = (z, svi) => svi.length > 1 || z.nacrtan ? `zid ${z.kljuc} (${(z.naziv || "").toLowerCase()})` : "zid";
async function zidoviZaOblogu(p) { return p.vrsta === "spoljni" || p.vrsta === "garderober" ? zidoviObloge(p) : modelKuhinjeT(planProjekta(p), materijal(p, await dezeni()), {}).zidovi; }
async function sacuvajOblogu(p, f) {
    if (p.zakljucano) { poruka("🔒 Projekat je zaključan – obloga se ne menja."); return false; }
    const o = p.oblogeZida || { zidovi: {} }; f(o); for (const k of Object.keys(o.zidovi)) if (!o.zidovi[k] || !o.zidovi[k].tip) delete o.zidovi[k];
    p.oblogeZida = o; await obnoviOblogu(p); await projekti.sacuvaj(p); return true;
}
const osveziIza = async () => { const y = scrollY; await prikazi(); scrollTo(0, y); };
async function dodajOblogu(p, tip, zid) {
    if (await sacuvajOblogu(p, o => { o.zidovi[zid] = { ...OBLOGA_PODRAZ, ...(o.zidovi[zid] || {}), tip }; })) { await urediOblogu(p, true); poruka("🧱 Obloga je dodata. Upišite mere, pa „✓ Gotovo“."); }
}
async function urediOblogu(p, izmenjeno = false) {
    const mesto = h("div"), st = { izmenjeno }, crtaj = async () => mesto.replaceChildren(await karticaObloge(p, () => { st.izmenjeno = true; return crtaj(); }));
    await crtaj(); const l = otvoriList("🧱 Obloga zida", mesto); l.zatvori = () => { if (st.izmenjeno) osveziIza(); };
}
// dodate obloge kao redovi elemenata: ✎ izmena, 🗑 uklanjanje
function redoviObloge(p, zidovi, posle) {
    return zidovi.filter(z => ((p.oblogeZida || {}).zidovi || {})[z.kljuc]).map(z => { const s = p.oblogeZida.zidovi[z.kljuc];
        return h("div", { class: "red obloga-element" }, ilu("oblogaTip", s.tip), h("b", { style: "flex:1" }, `${(TIPOVI_OBLOGE.find(([t]) => t === s.tip) || [, "Obloga zida"])[1]}, ${imeZidaObloge(z, zidovi)}`),
            h("button", { class: "kroj-dugme", onclick: () => urediOblogu(p) }, "✎ Izmeni"),
            h("button", { class: "kroj-dugme ikona-dugme", "aria-label": "Ukloni oblogu", onclick: async () => { if (confirm("Ukloniti oblogu sa ovog zida?") && await sacuvajOblogu(p, o => { delete o.zidovi[z.kljuc]; })) await posle(); } }, "🗑")); });
}
// ⬜ Element po meri: kvadrat „Upiši mere“ → širina, visina, dubina → police, vrata, fioke; ploče, frontovi i okov nastaju sami. Isto za sve vrste projekata.
async function sacuvajSlobodne(p, lista) {
    if (p.zakljucano) { poruka("🔒 Projekat je zaključan – element se ne menja."); return false; }
    if (lista.length) p.slobodni = lista; else delete p.slobodni; await obnoviOblogu(p); await projekti.sacuvaj(p); return true;
}
function redoviSlobodnih(p, posle, zatvori) {
    return (p.slobodni || []).map((s, i) => h("div", { class: "red obloga-element" }, h("span", { class: "mali-element" }, pregledKorpusa(slobodanElement(s).delovi)), h("span", { style: "flex:1" }, h("b", {}, nazivSlobodnog(s)), h("br"), h("small", {}, [`dubina ${Math.round(s.dubina * 10)} mm`, s.police ? `polica: ${s.police}` : "", s.vrata ? `vrata: ${s.vrata}` : "", s.fioke ? `fioka: ${s.fioke}` : ""].filter(Boolean).join(" · "))),
        h("button", { class: "kroj-dugme", onclick: () => { zatvori(); urediSlobodan(p, i); } }, "✎ Izmeni"),
        h("button", { class: "kroj-dugme ikona-dugme", "aria-label": "Ukloni element", onclick: async () => { if (confirm("Ukloniti ovaj element?") && await sacuvajSlobodne(p, p.slobodni.filter((_, j) => j !== i))) posle(); } }, "🗑")));
}
async function urediSlobodan(p, i) {
    const zidovi = await zidoviZaOblogu(p), ost = (p.slobodni || []).filter((_, j) => j !== i), q = { ...p, slobodni: ost }, baza = await dezeni();
    const zauzeto = p.vrsta === "garderober" ? zauzetoNaZidu((await podaciGarderobera(q)).model.elementi, zidovi) : p.tvset ? zauzetoNaZidu((await modelTv(q)).elementi, zidovi) : p.vrsta === "spoljni" ? (await modelOblogeUvucenog(q, true)).zauzeto : zauzetoNaZidu(modelKuhinjeT(planProjekta(q), materijal(q, baza), {}).elementi, zidovi);
    const s = i == null ? { ...SLOBODAN_PODRAZ, id: noviId(), zid: zidovi[0].kljuc, imaFioke: null } : { ...p.slobodni[i] }, slika = h("div", { class: "upisi-mere" }), pitanja = h("div"), dugme = h("button", { class: "glavno", onclick: () => gotovo() }, i == null ? "＋ Dodaj u projekat" : "✓ Sačuvaj");
    const ima = () => s.sirina > 0 && s.visina > 0 && s.dubina > 0, zid = () => zidovi.find(z => z.kljuc === s.zid) || zidovi[0];
    const mera = (t, k, x = {}) => h("label", { class: "polje jedinica" }, t, h("input", { type: "number", inputmode: "numeric", min: 0, "data-k": k, value: s[k] != null && s[k] !== "" ? Math.round(s[k] * 10) : "", placeholder: x.prazno || "", oninput: e => { const v = Number(e.target.value); s[k] = e.target.value === "" ? null : Math.max(0, v) / 10; if (x.rucno) s.xRucno = e.target.value !== ""; prikaz(); }, onchange: () => crtajPitanja() }), h("span", {}, "mm"));
    const broj = (t, k, naj, min = 0) => h("div", { class: "deko-red broj-red" }, h("span", { class: "sitno" }, t), h("button", { class: "cip", "aria-label": "manje", onclick: () => { s[k] = Math.max(min, (s[k] || 0) - 1); crtajPitanja(); } }, "−"), h("b", {}, String(s[k] || 0)), h("button", { class: "cip", "aria-label": "više", onclick: () => { s[k] = Math.min(naj, (s[k] || 0) + 1); crtajPitanja(); } }, "+"));
    const da = (t, vr, izb, f) => h("div", { class: "deko-red broj-red" }, h("span", { class: "sitno" }, t), ...izb.map(([v, n]) => h("button", { class: "cip" + (vr === v ? " aktivan" : ""), onclick: () => { f(v); crtajPitanja(); } }, n)));
    const mesto = () => s.xRucno ? { x: s.x || 0, staje: (s.x || 0) + s.sirina <= zid().duzina + 0.1 } : mestoNaZidu(s, zauzeto[zid().kljuc], zid().duzina);
    function prikaz() {
        dugme.disabled = !ima(); if (!ima()) { slika.className = "upisi-mere"; slika.replaceChildren(h("b", {}, "Upiši mere"), h("span", {}, "širina, visina i dubina")); return; }
        const e = slobodanElement(s), m = mesto(), por = [...e.slobodan.poruke, ...(m.staje ? [] : [`Na zidu nema ${Math.round(s.sirina * 10)} mm slobodnog mesta. Element će stajati preko kraja zida ili preko drugog elementa.`])];
        dugme.disabled = e.slobodan.greska; slika.className = "upisi-mere puna"; slika.replaceChildren(pregledKorpusa(e.delovi, true), ...por.map(t => h("p", { class: "upozorenje" }, "⚠ " + t)));
    }
    function crtajPitanja() {
        prikaz(); if (!ima()) { pitanja.replaceChildren(); return; }
        const f = s.imaFioke ?? (s.fioke > 0 ? true : i == null ? null : false);
        pitanja.replaceChildren(...[broj("Koliko polica?", "police", 12), broj("Koliko vrata?", "vrata", 6),
            da("Da li ima fioke?", f, [[false, "ne"], [true, "da"]], v => { s.imaFioke = v; s.fioke = v ? s.fioke || 2 : 0; }), f ? broj("Koliko fioka?", "fioke", 10, 1) : null,
            da("Gde stoji?", !!s.visi, [[false, "na podu"], [true, "visi na zidu"]], v => { s.visi = v; }), s.visi ? mera("Od poda do dna elementa", "zOd") : null,
            zidovi.length > 1 ? da("Na kom zidu?", zid().kljuc, zidovi.map(z => [z.kljuc, `Zid ${z.kljuc} (${(z.naziv || "").toLowerCase()})`]), v => { s.zid = v; }) : null,
            mera("Od levog kraja zida", "x", { rucno: true, prazno: `samo: ${Math.round(mestoNaZidu(s, zauzeto[zid().kljuc], zid().duzina).x * 10)}` })].filter(Boolean));
    }
    async function gotovo() {
        const e = slobodanElement(s); if (e.slobodan.greska) { poruka("⚠ " + e.slobodan.poruke.join(" ")); return; }
        const n = { ...s, x: mesto().x, zid: zid().kljuc }; delete n.imaFioke; const lista = [...(p.slobodni || [])]; if (i == null) lista.push(n); else lista[i] = n;
        if (await sacuvajSlobodne(p, lista)) { l.zatvori = null; l.remove(); await osveziIza(); poruka(i == null ? "⬜ Element je dodat u projekat." : "✓ Element je izmenjen."); }
    }
    if (!s.xRucno) s.x = null;
    const l = otvoriList(i == null ? "⬜ Novi element" : "✎ " + nazivSlobodnog(s), slika, h("section", { class: "karta" }, h("div", { class: "tri-mere" }, mera("Širina", "sirina"), mera("Visina", "visina"), mera("Dubina", "dubina")), pitanja), dugme);
    crtajPitanja();
}
async function otvoriDodajElement(p) {
    let zidovi; try { zidovi = await zidoviZaOblogu(p); } catch (e) { console.error(e); poruka("Prvo izaberite raspored, pa dodajte element."); return; }
    const mesto = h("div"), st = { izmenjeno: false }, imaj = k => ((p.oblogeZida || {}).zidovi || {})[k]; let zid = (zidovi.find(z => !imaj(z.kljuc)) || zidovi[0]).kljuc;
    const crtaj = () => { const ima = [...redoviSlobodnih(p, () => { st.izmenjeno = true; crtaj(); }, () => { l.zatvori = null; l.remove(); }), ...redoviObloge(p, zidovi, () => { st.izmenjeno = true; crtaj(); })];
        mesto.replaceChildren(h("button", { class: "upisi-mere", onclick: () => { l.zatvori = null; l.remove(); urediSlobodan(p, null); } }, h("b", {}, "Upiši mere"), h("span", {}, "širina, visina i dubina")), h("section", { class: "karta" },
            zidovi.length > 1 ? h("div", {}, h("p", { class: "opis" }, "Na koji zid?"), h("div", { class: "cipovi" }, ...zidovi.map(z => h("button", { class: "cip" + (z.kljuc === zid ? " aktivan" : ""), onclick: () => { zid = z.kljuc; crtaj(); } }, `Zid ${z.kljuc} (${(z.naziv || "").toLowerCase()}) · ${Math.round(z.duzina * 10)} mm`)))) : "",
            h("div", { class: "korpusi-izbor" }, ...TIPOVI_OBLOGE.map(([t, naziv]) => h("button", { class: "korpus-izbor", onclick: () => dodajOblogu(p, t, zid) }, ilu("oblogaTip", t), h("span", {}, "＋ " + naziv)))),
            h("p", { class: "sitno" }, p.tvset ? "Boks, policu, masku i lamele dodaješ u kartici „📺 Elementi TV seta“." : p.vrsta === "garderober" ? "Korpuse garderobera menjaš u ovom koraku, u spisku korpusa." : p.vrsta === "spoljni" ? "Novi korpus: klik na korpus u skici, pa „＋ Dodaj korpus levo / desno“." : "Korpuse kuhinje menjaš u „✏ Nacrt“ (klik na korpus) i u „⚙ Raspored“.")),
            ima.length ? h("section", { class: "karta" }, h("h2", {}, "Dodato u projekat"), ...ima) : ""); };
    let l = null; crtaj(); l = otvoriList("➕ Dodaj element", mesto); l.zatvori = () => { if (st.izmenjeno) osveziIza(); };
}
// kartica obloge (ista za sve vrste projekata): zid po zid – bez obloge, ploče ili letvice; odmah se vidi stvarni razmak i crtež
async function karticaObloge(p, posle = osveziIza) {
    const kar = h("section", { class: "karta obloge" }, h("h2", {}, "🧱 Obloga zida")); let zidovi, el, dz = {};
    try { zidovi = await zidoviZaOblogu(p); el = await elementiObloge(p); }
    catch (e) { console.error(e); kar.append(h("p", { class: "opis" }, "Prvo izaberite raspored, pa dodajte oblogu.")); return kar; }
    const o = p.oblogeZida || { zidovi: {} };
    const upisi = async f => { await sacuvajOblogu(p, f); await posle(); };
    for (const m of p.delovi || []) if (m.oz && m.tvUloga && !dz[m.tvUloga]) dz[m.tvUloga] = m.materijal;
    const boje = { letvice: "#b48a55", podloga: "#f4f1ea", ploce: "#d2a964", maskica: "#ffffff" };
    kar.append(h("p", { class: "opis" }, "Ploče ili letvice od iverice na zidu, od poda do plafona. Ide samo na slobodan deo zida, do nameštaja. Dezen se bira u koraku 5."));
    if (jeUvucen(p) && !zidovi.some(z => z.nacrtan)) kar.append(saIlu(h("label", { class: "polje jedinica" }, "Nameštaj počinje od levog kraja zida", h("input", { type: "number", inputmode: "numeric", min: 0, value: Math.round((Number(o.pomak) || 0) * 10), onchange: e => upisi(q => { q.pomak = Math.max(0, Number(e.target.value) || 0) / 10; }) }), h("span", {}, "mm")), iluMesto("tvZid", 1)));
    for (const z of zidovi) { const s = o.zidovi[z.kljuc], e = el.find(x => x.zid === z.kljuc), i = e && e.obloga, red = h("div", { class: "obloga-zid" });
        const broj = (naslov, k, slika, x = {}) => saIlu(h("label", { class: "polje jedinica" }, naslov, h("input", { type: "number", inputmode: "decimal", min: 0, step: "any", value: s[k] ? Math.round(s[k] * (x.kom ? 1 : 10) * 10) / 10 : "", placeholder: x.prazno || "", onchange: ev => { const v = Number(String(ev.target.value).replace(",", ".")); if (x.najm && v && v < x.najm) { poruka(`${naslov}: najmanje ${x.najm} mm.`); ev.target.value = s[k] ? s[k] * 10 : ""; return; } upisi(q => { if (v > 0) q.zidovi[z.kljuc][k] = x.kom ? Math.round(v) : v / 10; else if (x.prazno) delete q.zidovi[z.kljuc][k]; }); } }), h("span", {}, x.kom ? "kom" : "mm")), iluMesto(slika, 1));
        red.append(h("b", {}, `${zidovi.length > 1 || z.nacrtan ? "Zid " + z.kljuc + " (" + (z.naziv || "").toLowerCase() + ")" : "Zid"} · ${Math.round(z.duzina * 10)} mm`),
            h("div", { class: "cipovi" }, ...[["", "bez obloge"], ["letvice", "letvice na podlozi"], ["ploce", "ploče"]].map(([v, t]) => h("button", { class: "cip" + (((s || {}).tip || "") === v ? " aktivan" : ""), onclick: () => upisi(q => { if (!v) delete q.zidovi[z.kljuc]; else q.zidovi[z.kljuc] = { ...OBLOGA_PODRAZ, ...(q.zidovi[z.kljuc] || {}), tip: v }; }) }, ilu("oblogaTip", v), t))));
        if (s && i) { const uk = [...(s.uticnice || [])];
            red.append(h("div", { class: "dve" }, ...(s.tip === "letvice" ? [broj("Širina letvice", "sirina", "oblogaSirina", { najm: 10 }), broj("Željeni razmak", "razmak", "oblogaRazmak", { najm: 5 })] : [broj("Broj ploča", "brojPloca", "oblogaPloca", { kom: true, prazno: "auto" })]), broj("Visina obloge", "visina", "oblogaVisina", { prazno: "cela" })));
            for (const r of i.razmaci) red.append(h("p", { class: "obloga-rez" }, h("b", {}, `${brLetvica(r.n)} · stvarni razmak ${String(Math.round(r.razmak * 100) / 10).replace(".", ",")} mm`), i.razmaci.length > 1 ? ` (od ${Math.round(r.od * 10)} do ${Math.round(r.do * 10)} mm)` : ""));
            if (s.tip === "ploce") red.append(h("p", { class: "obloga-rez" }, h("b", {}, `Ploča: ${e.delovi.length} kom, `), [...new Set(e.delovi.map(d => `${mm1(d.box[1] - d.box[0])} × ${mm1(d.box[5] - d.box[4])}`))].join(", ") + " mm"));
            red.append(h("div", { class: "crtez" }, crtajOblogu(e, { boje, naDeo: q => upisi(w => { const zz = w.zidovi[z.kljuc], c = [(q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2], l = zz.iskljuceni || [], ost = l.filter(t => !(t[0] > q.x0 && t[0] < q.x1 && t[1] > q.z0 && t[1] < q.z1)); zz.iskljuceni = ost.length < l.length ? ost : [...l, c]; }) })),
                i.svi.length > 1 ? h("p", { class: "sitno" }, "Dodirnite deo zida na crtežu da ostane bez obloge. Ponovo dodirnite da je vratite.") : "",
                h("div", { class: "obloga-kraj" }, ...[["krajL", "Levi kraj se vidi"], ["krajD", "Desni kraj se vidi"]].map(([k, t]) => h("button", { class: "cip" + (s[k] ? " aktivan" : ""), title: "Ivica na slobodnom kraju zida dobija traku", onclick: () => upisi(q => { if (s[k]) delete q.zidovi[z.kljuc][k]; else q.zidovi[z.kljuc][k] = true; }) }, ilu(k === "krajL" ? "oblogaKrajL" : "oblogaKrajD", 1), t))),
                h("div", { class: "obloga-ut" }, h("div", { class: "red" }, ilu("oblogaUticnica", 1), h("b", {}, "Utičnice i prekidači"), h("button", { class: "kroj-dugme", onclick: () => upisi(q => { const zz = q.zidovi[z.kljuc]; (zz.uticnice = zz.uticnice || []).push({ x: Math.round(z.duzina / 2), z: 30 }); }) }, "＋ Dodaj")),
                    (i.izrezi || []).length > uk.length ? h("p", { class: "sitno" }, `Iz merenja: ${(i.izrezi || []).filter(u => u.ime).map(u => `${u.ime} (${Math.round(u.x * 10)} / ${Math.round(u.z * 10)} mm)`).join(", ")}.`) : "",
                    ...uk.map((u, j) => h("div", { class: "obloga-ut-red" }, ...[["x", "Od levog kraja (mm)"], ["z", "Od poda (mm)"]].map(([k, t]) => h("label", { class: "polje" }, t, h("input", { type: "number", inputmode: "numeric", min: 0, value: Math.round(u[k] * 10), onchange: ev => { const v = Number(ev.target.value); if (v >= 0) upisi(q => { q.zidovi[z.kljuc].uticnice[j][k] = v / 10; }); } }))), h("button", { class: "kroj-dugme ikona-dugme", "aria-label": "Ukloni utičnicu", onclick: () => upisi(q => { q.zidovi[z.kljuc].uticnice.splice(j, 1); }) }, "🗑")))));
            if (i.poruke.length) red.append(h("div", { class: "napomena upozorenje" }, ...i.poruke.map(t => h("p", {}, "⚠ " + t)))); }
        kar.append(red); }
    if (jeUvucen(p) && el.length && window.sketchup && window.sketchup.uvezi) kar.append(h("button", { class: "glavno", onclick: () => uveziOblogu(p) }, "⬇ Ubaci oblogu u SketchUp"));
    return kar;
}
// uvučen projekat: u otvoreni model ide samo obloga, kao poseban projekat (nameštaj u modelu se ne dira)
async function uveziOblogu(p) {
    const m = await modelOblogeUvucenog(p); m.elementi = m.elementi.filter(e => e.delovi.length); if (!m.elementi.length) { poruka("Nema obloge za slanje."); return; }
    for (const e of m.elementi) for (const d of e.delovi) { const q = osePloce(d), n = (p.delovi || []).find(x => x.oz && x.naziv === d.naziv && Math.abs(x.duzina - q.duzina) < 0.06 && Math.abs(x.sirina - q.sirina) < 0.06); if (n) d.kant = { ...(n.kant || {}) }; }   // trake kao na spisku ploča
    // tačka 0,0 za klik u SketchUp-u: levi donji ugao prvog zida sa oblogom
    const z0 = m.zidovi.find(z => z.kljuc === m.elementi[0].zid), ok = v => [v[0] * z0.pravac[0] + v[1] * z0.pravac[1], v[0] * z0.normala[0] + v[1] * z0.normala[1]].map(q => Math.round(q * 1000) / 1000);
    m.zidovi = m.zidovi.map(z => ({ kljuc: z.kljuc, naziv: z.naziv, duzina: z.duzina, pocetak: ok([z.pocetak[0] - z0.pocetak[0], z.pocetak[1] - z0.pocetak[1]]), pravac: ok(z.pravac), normala: ok(z.normala) }));
    const { krojnaLista } = await import("./model3d.js"), id = p.id + "-obloga", naziv = "Obloga zida – " + (p.naziv || "projekat");
    const model = { format: m.format, verzija: 2, jedinica: "cm", zidovi: m.zidovi, elementi: m.elementi, materijali: m.materijali, kantovi: m.kantovi }; dopuniTrake(model);
    window.sketchup.uvezi(JSON.stringify({ format: "mist-app-projekat", verzija: 2, aplikacija: VERZIJA, sacuvano: new Date().toISOString(), projekat: { id, vrsta: "spoljni", naziv, tvset: { samoObloga: true } }, slike: [], model, krojnaLista: krojnaLista(m), ponuda: null, ...(projektiUModelu.has(id) ? { zameni: true } : {}) })); projektiUModelu.add(id);
}
async function blokoviObloge(p) {
    try { const el = await elementiObloge(p); if (!el.length) return { b: [], n: [] }; const b = []; for (let i = 0; i < el.length; i += 2) { const par = el.slice(i, i + 2); b.push(...(i ? [] : [{ naslov: "Obloga zida (pogled spreda, mm)" }]), { slike: await Promise.all(par.map(e => svgUSliku2(crtajOblogu(e), 1000))), natpisi: par.map(e => e.naziv), maxH: 480 }); } return { b, n: napomeneObloge(el) }; }
    catch (e) { console.error(e); return { b: [], n: [] }; }
}// Mere prostora (TV set): širina zida i veličina TV-a – maska iza TV-a prati TV, boks i lamele prate zid
function karticaMeraTv(p, posle) {
    const t = p.tvset, pr = async () => { await obnoviTv(p); await projekti.sacuvaj(p); posle(); };
    const polje = (naslov, iluK, vr, upis) => saIlu(h("label", { class: "polje jedinica" }, naslov, h("input", { type: "number", inputmode: "numeric", value: vr, onchange: e => { const v = Number(e.target.value); if (v > 0) upis(v); } }), h("span", {}, iluK === "tvInci" ? "″" : "mm")), iluMesto(iluK, vr));
    return h("section", { class: "karta" }, h("h2", {}, "📺 TV set"),
        p.merenje ? h("p", { class: "opis" }, `Širina zida za TV set: ${Math.round((t.zid || 300) * 10)} mm (iz merenja).`) : polje("Širina zida za TV set", "tvZid", Math.round((t.zid || 300) * 10), v => { tvSirinaZida(t, v / 10); pr(); }),
        polje("Veličina TV-a (inči)", "tvInci", t.inci || 65, v => { t.inci = v; const mk = maskaPoTv(t); for (const e of t.elementi) if (e.vrsta === "maska") { Object.assign(e, mk); e.x = Math.round(((t.zid || 300) - mk.sirina) / 2); } pr(); }),
        h("p", { class: "sitno" }, `Maska iza TV-a: ${maskaPoTv(t).sirina * 10} × ${maskaPoTv(t).visina * 10} mm (TV ${t.inci || 65}″ + po 100 mm sa svake strane).`));
}
// Raspored (TV set): elementi na zidu – vrsta, od levo, širina, visina, od poda; ＋ dodaj, 🗑, ↺ kao model korisnika
async function karticaElemenataTv(p) {
    const tvm = await import("./tvset.js"), t = p.tvset, pr = async () => { await obnoviTv(p); await projekti.sacuvaj(p); prikazi(); };
    const mmP = (naslov, e, k, pod) => h("label", { class: "polje", style: "flex:1;margin:0;min-width:80px" }, naslov, h("input", { type: "number", inputmode: "numeric", value: Math.round((e[k] ?? pod ?? 0) * 10),
        onchange: ev => { const v = Number(ev.target.value); if (v >= 0) { e[k] = v / 10; pr(); } } }));
    return h("section", { class: "karta" }, h("h2", {}, "📺 Elementi TV seta"),
        ...t.elementi.map((e, i) => { const m = tvm.TV_MERE[e.vrsta] || {};
            return h("div", { class: "karta", style: "padding:8px;margin:6px 0" },
                h("div", { class: "red", style: "align-items:center;gap:8px" }, ilu("tvVrsta", e.vrsta), h("b", { style: "flex:1" }, `${i + 1}. ${(tvm.TV_VRSTE.find(v => v[0] === e.vrsta) || [, e.vrsta])[1]}`),
                    h("button", { class: "kroj-dugme ikona-dugme", "aria-label": "Ukloni element", onclick: () => { t.elementi.splice(i, 1); pr(); } }, "🗑")),
                h("div", { class: "red", style: "flex-wrap:wrap;gap:6px" }, mmP("Od leve ivice (mm)", e, "x", 0), mmP("Širina (mm)", e, "sirina", m.sirina), mmP("Visina (mm)", e, "visina", m.visina), mmP("Od poda (mm)", e, "odPoda", m.odPoda))); }),
        ...redoviObloge(p, zidoviObloge(p), osveziIza),
        h("div", { class: "korpusi-izbor" }, ...tvm.TV_VRSTE.map(([v, naziv]) => h("button", { class: "korpus-izbor", onclick: () => { t.elementi.push({ vrsta: v, x: 0 }); pr(); } }, ilu("tvVrsta", v), h("span", {}, "＋ " + naziv))),
            ...TIPOVI_OBLOGE.map(([v, naziv]) => h("button", { class: "korpus-izbor", onclick: () => dodajOblogu(p, v, "A") }, ilu("oblogaTip", v), h("span", {}, "＋ " + naziv)))),
        h("button", { onclick: () => { if (!confirm("Vratiti raspored TV seta kao u tvom modelu (boks, polica, maska po TV-u, lamele)?")) return; t.elementi = podrazumevaniTv(t); pr(); } }, "↺ Raspored kao moj model"),
        h("p", { class: "sitno" }, "Izmene traka i dezena po ploči ostaju dok ploča ima iste mere. Ispod su sve ploče po dezenu, kao kod projekta iz SketchUp-a."));
}
async function kuhinjaKaoSpoljni(p) {
    const baza = await dezeni(), svi = baza.dezeni, { modelKuhinje } = await import("./model3d.js");
    const gd = p.vrsta === "garderober" ? await podaciGarderobera(p) : null;   // garderober: isti ekran kao kuhinja (21.12.)
    const model = gd ? gd.model : primeniKantIzmene(modelKuhinje(planProjekta(p), materijal(p, baza), obracunIzPodesavanja().kant || {}), p.kantIzmene);
    const iz = izvor3dModela(model, svi).podaci, kl = new Map(kljuceviPloca(model.elementi).map(x => [x.d, x.kljuc])), grupa = new Map(iz.grupe.map(g => [g.id, g]));
    const delovi = [], poGrupi = new Map(), zauzet = new Map(), p3 = [];
    for (const x of iz.ploce) {
        const d = x.src; if (/okov|šarka|ručica|nogica|klizač/i.test(d.naziv)) continue;
        const o = osePloce(d), mt = (model.materijali || {})[d.mat] || {}, mat = mt.sifra ? `${mt.sifra} - ${mt.naziv || ""}` : String(d.mat), kant = { ...(d.kant || {}) };
        const gk = JSON.stringify([d.naziv, [o.duzina, o.sirina, o.debljina].map(v => Math.round(v * 10)), mat, d.mat, Object.entries(kant).sort()]);
        let deo = poGrupi.get(gk);
        if (!deo) { const g = grupa.get(x.g), el = g && g.el; deo = { naziv: d.naziv, element: el ? el.naziv : "", kol: 0, duzina: o.duzina, sirina: o.sirina, debljina: o.debljina, materijal: mat, kant, ...(godPoKracoj(d, mt, o.duz) ? { gx: "s" } : {}), _pl: [], _mat: d.mat, ...(d.bezKroja ? { bezKroja: true } : {}) };   // bezKroja: gola profil i prednja lajsna 18 × 18 (deo komada od 72 mm) – crtaju se, ali nisu ploča za krojenje
            const k0 = kljucSkice(deo), n = zauzet.get(k0) || 0; if (n) deo.raz = n; zauzet.set(k0, n + 1); poGrupi.set(gk, deo); delovi.push(deo); }
        deo.kol++; deo._pl.push(kl.get(d));
        p3.push({ g: x.g, k: kljucSkice(deo), p: x.p, iv: x.iv, m: x.mere, mat, ...(deo.gx ? { gx: deo.gx } : {}) });
    }
    const v = { id: p.id, naziv: p.naziv, vrsta: "kuhinja", kupacId: p.kupacId, delovi, dezeni: p.dezeni = p.dezeni || {}, greskeOk: p.greskeOk || [],
        skice: { p3, g3: Object.fromEntries(iz.grupe.map(g => [g.id, g.naziv])), gr: Object.fromEntries(iz.grupe.filter(g => g.rod).map(g => [g.id, g.rod])), pv: 4, polozaj: true } };
    v.__kuhinja = { p, model, orig: delovi.map(d => ({ d, kol: d.kol, materijal: d.materijal, kant: { ...d.kant } })), sacuvaj: () => vratiIzmeneKuhinje(v),
        kupac: () => gd ? kupacModela(gd.model, { projekat: p, plan: gd.plan, m: gd.m, naziv: p.naziv || "Garderober", visina: p.visina }) : kupacPlana(planProjekta(p), materijal(p, baza), p.naziv, false, p), obrisanih: Object.values(p.kantIzmene || {}).filter(x => x && x.obrisana).length };
    return v;
}
// izmene sa ekrana (trake, dezen, brisanje) nazad u kuhinju; dezen cele grupe (svi frontovi, radna, obloga) postaje izbor dezena kuhinje
async function vratiIzmeneKuhinje(v) {
    const k = v.__kuhinja, p = k.p, svi = (await dezeni()).dezeni, izm = p.kantIzmene = p.kantIzmene || {};
    const trakeDz = t => { const d = svi.filter(x => x.s && String(t).startsWith(x.s + " ")).sort((a, b) => b.s.length - a.s.length)[0]; return d ? kantoviDezena(d) : {}; };
    const promene = new Map();
    for (const o of k.orig) {
        const c = v.delovi.includes(o.d) ? o.d : null, ost = c ? Math.min(c.kol || 0, o.kol) : 0;
        for (const q of o.d._pl.slice(ost)) if (q) izm[q] = { ...(izm[q] || {}), obrisana: true };
        if (!c) continue;
        const novi = c.materijal !== o.materijal ? dezenPoImenu(c.materijal, svi) : null, sfS = sifraIz(o.materijal), ocek = { ...o.kant };
        if (novi) for (const s of Object.keys(ocek)) if (ocek[s] && kantUDezenu(ocek[s], sfS)) ocek[s] = novaTrakaZa(ocek[s], novi);
        const kantIzm = !istiKant(c.kant || {}, ocek), kv = {}; if (kantIzm) for (const t of Object.values(c.kant || {})) if (t) Object.assign(kv, trakeDz(t));
        for (const q of o.d._pl.slice(0, ost)) { if (!q) continue;
            if (novi) promene.set(q, novi);
            if (kantIzm || (novi && izm[q] && izm[q].kant)) izm[q] = { ...(izm[q] || {}), kant: { ...(c.kant || {}) }, kantovi: { ...((izm[q] || {}).kantovi || {}), ...kv } }; }
    }
    const ULOGA = { front: "front", frontGornji: "gornji", radna: "radna", obloga: "obloga", "oz:letvice": 1, "oz:podloga": 1, "oz:maskica": 1, "oz:ploce": 1 }, poMat = new Map();
    for (const x of kljuceviPloca(k.model.elementi)) { if (!poMat.has(x.d.mat)) poMat.set(x.d.mat, []); poMat.get(x.d.mat).push(x.kljuc); }
    for (const [mat, kls] of poMat) {
        const ch = kls.map(q => promene.get(q)); if (!ch.some(Boolean)) continue;
        if (ULOGA[mat] && ch.every(d => d && d === ch[0])) { const d = ch[0]; if (/^oz:/.test(mat)) { if (mat === "oz:podloga" && !((p.oblogeZida.dezeni || {}).maskica)) { const st = k.model.materijali["oz:maskica"], b = st && svi.find(x => x.s === st.sifra && x.m !== "R"); if (b) p.oblogeZida.dezeni = { ...(p.oblogeZida.dezeni || {}), maskica: { s: b.s, m: b.m } }; } p.oblogeZida.dezeni = { ...(p.oblogeZida.dezeni || {}), [mat.slice(3)]: { s: d.s, m: d.m } }; } else p.dezeni[ULOGA[mat]] = { s: d.s, m: d.m }; if (mat === "frontGornji") p.dezeni.tip = "dvobojna";
            for (const q of kls) if (izm[q]) delete izm[q].dezen; continue; }
        for (const q of kls) { const d = promene.get(q); if (d) izm[q] = { ...(izm[q] || {}), dezen: { s: d.s, m: d.m } }; }
    }
    for (const q of Object.keys(izm)) if (!izm[q] || !Object.keys(izm[q]).some(a => a !== "kantovi")) delete izm[q];
    p.greskeOk = v.greskeOk;
    return sacuvajProjekat0(p);
}
// kuhinja ↔ SketchUp (traženo 21.12.): 🔄 kuhinja iz aplikacije zameni onu u modelu; ⬇ iz modela se preuzimaju trake po pločama (raspored ostaje u aplikaciji)
function dugmadSuKuhinje(p) {
    if (!window.sketchup) return [];
    const alat = (ik, t, fn, naslov) => h("button", { onclick: fn, title: naslov }, h("span", {}, ik), h("span", {}, t));
    return [alat("🔄", "Osveži u SketchUp-u", async () => {
            try { const pk = await paketProjekta(p, { saSlikama: false }); if (!pk.model) { poruka("Prvo izaberite raspored i dezene."); return; }
                if (!projektiUModelu.has(String(p.id))) { uveziUSketchup(p); return; }
                pk.zameni = true; window.sketchup.uvezi(JSON.stringify(filtrirajZaSketchup(p, pk))); osveziUSketchupu.zadnji[p.id] = JSON.stringify([p.rucniRaspored, p.planOpcije, p.dezeni, p.mere && p.mere.visina, p.kantIzmene]); poruka("🔄 Kuhinja u SketchUp-u se osvežava izmenama iz aplikacije…"); }
            catch (e) { poruka("SketchUp: " + e.message); } }, "Kuhinja koja je već u otvorenom modelu se zameni ovom iz aplikacije (isto mesto); ako je nema – ubaci se"),
        window.sketchup.osvezi_skicu ? alat("⬇", "Osveži iz SketchUp-a", () => { projekatZaSkicu = punoOsvezavanje = p.id; poruka("⬇ Čitam ploče i trake iz SketchUp-a…"); window.sketchup.osvezi_skicu(JSON.stringify({ ploca: 0, koren: null })); }, "Iz otvorenog modela preuzima trake po pločama; raspored ostaje u aplikaciji") : null].filter(Boolean);
}
// 🔄 Osveži u SketchUp-u – projekat uvučen iz SketchUp-a (isto dugme kao kod kuhinje iz aplikacije, 21.12.): svaka ploča čiji dezen ili trake u aplikaciji
// nisu kao u modelu (poslednje čitanje modela, skice.p3) šalje se u otvoreni model – prvo trake, pa dezen; posle se model ponovo pročita
async function osveziSpoljniUSketchupu(p) {
    if (p.tvset && window.sketchup && !projektiUModelu.has(String(p.id))) { uveziUSketchup(p); return; }   // TV set još nije u modelu: prvo se ubaci (posle „⬇ Osveži iz SketchUp-a“ ide kao uvučen projekat)
    if (!(window.sketchup && window.sketchup.zameni_delove && window.sketchup.promeni_kant)) { poruka("Ovo radi u prozoru dodatka u SketchUp-u."); return; }
    const svi = (await dezeni()).dezeni, poK = new Map(); for (const x of (p.skice && p.skice.p3) || []) if (!poK.has(x.k)) poK.set(x.k, x);
    const isti = (a, b) => JSON.stringify(Object.entries(a || {}).filter(([, v]) => v).sort()) === JSON.stringify(Object.entries(b || {}).filter(([, v]) => v).sort());
    let trake = 0, dez = 0;
    for (const d of p.delovi || []) {
        if (jeOgledalo(d) || (d.oz && !p.tvset)) continue; const x = poK.get(kljucSkice(d)); if (!x) continue;
        const uModelu = x.mat || d.materijal, snimak = { ...snimakDela(d), materijal: uModelu };
        if (!isti(d.kant, x.kant)) { const dk = dezenPoImenu(d.materijal || "", svi); window.sketchup.promeni_kant(JSON.stringify({ delovi: [snimak], kant: d.kant || {}, kantovi: dk ? kantoviDezena(dk) : {} })); trake++; }
        const dz = dezenPoImenu(d.materijal || "", svi), dzM = dezenPoImenu(uModelu || "", svi);
        if (dz && (!dzM || dz.s !== dzM.s)) { const z = dezenZaSketchup(dz); window.sketchup.zameni_delove(JSON.stringify({ delovi: [snimak], novo: z.materijal, trake: {}, kantovi: z.kantovi })); dez++; }
    }
    poruka(trake || dez ? `🔄 U SketchUp poslato: ${dez} ploča sa drugim dezenom, ${trake} sa drugim trakama` : "🔄 Model je već isti kao projekat u aplikaciji.");
    if ((trake || dez) && window.sketchup.osvezi_skicu) setTimeout(() => { projekatZaSkicu = p.id; window.sketchup.osvezi_skicu(JSON.stringify({ ploca: brojP3(p), koren: (p.skice || {}).koren || null })); }, 1500);
}
// ===== Uvučen projekat, korak Raspored: izmene korpusa iz aplikacije (izbor B, 21.12.) – mere, ukloni, dodaj levo/desno, zameni vrstu =====
// Izmena se radi u otvorenom SketchUp modelu (dodatak 1.45.0, „korpus_iz_aplikacije“), pa se model sam ponovo pročita (⬇ Osveži iz SketchUp-a).
let korpusAkcija = null;
window.mistKorpusGotov = rez => {
    const a = korpusAkcija; korpusAkcija = null;
    if (rez && rez.greska) { poruka("SketchUp: " + rez.greska); return; }
    poruka("📦 " + ((rez && rez.poruka) || "Gotovo.") + " Čitam model…");
    if (a && window.sketchup && window.sketchup.osvezi_skicu) { projekatZaSkicu = punoOsvezavanje = a.pid; window.sketchup.osvezi_skicu(JSON.stringify({ ploca: a.ploca, koren: a.koren })); }
};
function posaljiKorpusUSketchup(p, j) {
    if (!(window.sketchup && window.sketchup.korpus_iz_aplikacije)) { poruka("Ovo radi u prozoru dodatka u SketchUp-u (dodatak 1.45.0 ili noviji)."); return false; }
    korpusAkcija = { pid: p.id, ploca: brojP3(p), koren: (p.skice || {}).koren || null };
    window.sketchup.korpus_iz_aplikacije(JSON.stringify(j)); return true;
}
function karticaKorpusaSpoljnog(p, svi) {
    const f = filterKorpusa && filterKorpusa.p === p.id ? filterKorpusa : null;
    if (!f) return h("p", { class: "opis" }, "📦 Klik na korpus u skici (levo): ovde mu menjaš mere, brišeš ga, dodaješ novi pored ili menjaš vrstu – izmena ide u SketchUp model.");
    let g = null; try { g = stablo(izvor3dSkice(p, svi).podaci).find(x => String(x.id) === String(f.g)); } catch (e) { }
    const id = Number(f.g);
    if (!g || !g.ok || !(id > 0) || id >= 2e9) return h("section", { class: "karta" }, h("h2", {}, "📦 " + (f.ime || "Korpus")), h("p", { class: "sitno" }, "Ovaj deo nije korpus iz modela (ili je kopija bez sopstvenog broja) – menja se u SketchUp-u."));
    const ok = g.ok, mere = { sirina: Math.round((ok[1] - ok[0]) * 10), dubina: Math.round((ok[3] - ok[2]) * 10), visina: Math.round((ok[5] - ok[4]) * 10) }, nove = { ...mere }, st = { sidroS: "desno" };
    const polje = (t, k) => h("label", { class: "polje", style: "flex:1;margin:0" }, t, h("input", { type: "number", inputmode: "numeric", min: 50, step: 1, value: mere[k], oninput: e => { nove[k] = Math.round(Number(e.target.value)) || mere[k]; } }));
    const sidra = h("div", { class: "cipovi" }), crtajS = () => sidra.replaceChildren(h("span", { class: "sitno" }, "Širina raste:"), ...[["desno", "na desnu stranu"], ["levo", "na levu stranu"], ["sredina", "na obe strane"]].map(([v, t]) =>
        h("button", { class: "cip" + (st.sidroS === v ? " aktivan" : ""), onclick: () => { st.sidroS = v; crtajS(); } }, ilu("sidroSirine", v), t))); crtajS();
    const dno = l => Math.min(...l.flatMap(x => (x.p || []).flat().map(q => q[2]))), saNog = dno(g.ploce) < dno(g.ploce.filter(x => !/cokla|maska/i.test(x.naziv || ""))) - 2;   // cokla ili maska do poda je u grupi: visina iz modela je već ukupna
    const novi = radnja => { sessionStorage.setItem("mistKorpusZa", JSON.stringify({ saNog, pid: p.id, grupa: id, radnja, ime: g.naziv, mere: radnja === "zameni" ? mere : { visina: mere.visina, dubina: mere.dubina }, povratak: location.hash })); location.hash = "#/korpus"; };
    return h("section", { class: "karta urednik-korpusa" }, h("h2", {}, "📦 " + g.naziv),
        h("p", { class: "sitno" }, `Sada: širina ${mere.sirina} × visina ${mere.visina} × dubina ${mere.dubina} mm`),
        h("div", { class: "red" }, polje("Širina (mm)", "sirina"), polje("Visina (mm)", "visina"), polje("Dubina (mm)", "dubina")), sidra,
        h("button", { class: "glavno", onclick: () => { if (nove.sirina === mere.sirina && nove.visina === mere.visina && nove.dubina === mere.dubina) { poruka("Mere su iste."); return; }
            posaljiKorpusUSketchup(p, { radnja: "mere", grupa: id, sirina: nove.sirina, visina: nove.visina, dubina: nove.dubina, sidroS: st.sidroS === "desno" ? "levo" : st.sidroS === "levo" ? "desno" : "sredina" }); } }, "📏 Promeni mere u SketchUp-u"),
        h("div", { class: "red", style: "flex-wrap:wrap;gap:.4rem" },
            h("button", { onclick: () => novi("dodaj_levo") }, "＋ Dodaj korpus levo"), h("button", { onclick: () => novi("dodaj_desno") }, "＋ Dodaj korpus desno"),
            h("button", { onclick: () => novi("zameni") }, "🔁 Zameni vrstu"),
            h("button", { class: "opasno", onclick: () => { if (confirm(`Ukloniti „${g.naziv}“ iz SketchUp modela? (U SketchUp-u Ctrl+Z vraća.)`)) posaljiKorpusUSketchup(p, { radnja: "ukloni", grupa: id }); } }, "🗑 Ukloni korpus")),
        h("p", { class: "sitno" }, "Susedni korpusi se u modelu ne pomeraju sami. Posle svake izmene model se ponovo pročita."));
}
// levo u koracima 4 i 5 kuhinje: ploče u 3D (kao SketchUp projekat) ili nacrt kuhinje (izmene korpusa)
function levoKuhinjeKarta(v, nacrt, izmene = true) {
    const cip = (k, t) => h("button", { class: "cip" + (levoKuhinje === k ? " aktivan" : ""), onclick: () => { if (levoKuhinje === k) return; levoKuhinje = k; prikazi(); } }, t);
    return h("section", { class: "karta karta-skice karta-kuhinje" }, h("div", { class: "cipovi levo-izbor" }, cip("ploce", "🧊 Ploče i elementi"), nacrt ? cip("nacrt", izmene ? "✏ Nacrt (izmene korpusa)" : "✏ Nacrt i render") : null),
        levoKuhinje === "nacrt" && nacrt ? nacrt : karticaSkice3d(v));
}
async function korakDezeniSpoljni(p, deo = "dezeni") {
    bezSketchupIzmena = !!p.__kuhinja;   // kuhinja iz aplikacije: izmene ne idu direktno u model (za to je „🔄 Osveži u SketchUp-u“); deo: „raspored“ (skica, greške, delovi i trake) ili „dezeni“ (dezeni po ulozi i trake) – isti koraci kao kuhinja
    const svi = (await dezeni()).dezeni, delovi = p.delovi || [], u = ulogeDelova(delovi), dz = p.dezeni = p.dezeni || {};
    const ULOGA_MAT = { front: "frontD", frontGornji: "frontG", korpus: "korpus", deko: "deko", dekoGornji: "deko", obloga: "deko", radna: "radna", hdf: "hdf" };
    if (p.__kuhinja) delovi.forEach((d, i) => { const x = ULOGA_MAT[d._mat]; if (x) u[i] = x; });   // kuhinja iz aplikacije: uloga ploče je poznata iz rasporeda (fioke su frontovi)
    delovi.forEach((d, i) => { if (/boks/i.test(d.element || "")) { if (/^front/.test(u[i])) u[i] = "frontB"; else if (u[i] === "korpus") u[i] = "korpusB"; } });   // boksevi: posebne grupe (traženo 21.12.)
    // paleta projekta (traženo 21.12.): dezeni i trake koji su u modelu + dodati („＋ Dodaj dezen / traku“); „Promeni ›“ grupe nudi samo njih
    dz.paleta = dz.paleta || []; dz.paletaTrake = dz.paletaTrake || [];
    const paletaDezena = () => { const out = [], vid = new Set(); for (const d of delovi) { if (jeOgledalo(d)) continue; const x = dezenPoImenu(d.materijal || "", svi); if (x && !vid.has(x.s + x.m)) { vid.add(x.s + x.m); out.push(x); } }
        for (const x of dz.paleta) if (x && !vid.has(x.s + x.m)) { vid.add(x.s + x.m); out.push(x); } return out; };
    const paletaTraka = () => { const s = new Set(); for (const d of delovi) for (const k of Object.values(d.kant || {})) if (k) s.add(k); for (const k of dz.paletaTrake) s.add(k); return [...s].sort(); };
    const dezenTrake = ime => paletaDezena().find(x => String(ime).startsWith(x.s + " ")) || dezenPoImenu(ime, svi);
    const promeniGrupu = (naslov, idx) => {   // dezen i trake jedne grupe – samo iz palete
        const tr = new Map(); for (const i of idx) for (const [s, k] of Object.entries(delovi[i].kant || {})) if (k) tr.set(k, (tr.get(k) || 0) + (s[0] === "d" ? delovi[i].duzina : delovi[i].sirina) * (delovi[i].kol || 1) / 100);
        const pt = paletaTraka();
        const l = otvoriList("🎨 " + naslov,
            h("p", { class: "opis" }, `Menja se samo ova grupa (${kom(idx)} kom). Nude se dezeni i trake iz projekta (gore „＋ Dodaj dezen / traku“ dodaje nove).`),
            h("h3", { class: "pitanje-naslov" }, "Dezen"),
            ...paletaDezena().map(d => h("div", { class: "izbor-rez", onclick: async () => { const n = await promeniDezenDelova(p, idx, d); l.remove(); poruka(n ? `🎨 ${naslov}: ${d.s} (${n} vrsta delova)` : "Već je taj dezen."); posle(); } },
                h("img", { src: d.img || "ikone/logo.png", alt: "" }), h("div", { style: "min-width:0" }, h("b", { style: "font-size:.85rem" }, `${d.s} - ${nazivDezena(d)}`)), h("span", { class: "sitno" }, "Izaberi ›"))),
            h("h3", { class: "pitanje-naslov" }, "Trake ove grupe"),
            ...(tr.size ? [...tr].map(([stara, m]) => h("div", { class: "deko-red" }, h("span", { class: "sitno" }, `${stara} · ${String(Math.round(m * 10) / 10).replace(".", ",")} m →`),
                ...pt.filter(k => k !== stara).map(k => h("button", { class: "cip", onclick: async () => { const d = dezenTrake(k); const n = await promeniTrake(p, idx, { [stara]: k }, d ? kantoviDezena(d) : {}); l.remove(); poruka(`🎗 ${stara} → ${k} (${n} vrsta delova)`); posle(); } }, k))))
                : [h("p", { class: "sitno" }, "Ova grupa nema traka.")]));
    };
    const indeksi = uloga => delovi.map((_, i) => i).filter(i => u[i] === uloga);
    const kom = idx => idx.reduce((a, i) => a + (delovi[i].kol || 1), 0);
    const glavniDezen = uloga => { const c = {}; for (const i of indeksi(uloga)) c[delovi[i].materijal] = (c[delovi[i].materijal] || 0) + (delovi[i].kol || 1); const m = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return m ? dezenPoImenu(m[0], svi) : null; };
    const posle = () => prikazi();
    const birac = (naslov, idx, tipovi) => {
        const l = otvoriList("🎨 " + naslov, h("p", { class: "opis" }, `Novi dezen dobijaju svi delovi (${kom(idx)} kom). Kant u dezenu ploče se menja u trake novog dezena; kant drugog dezena ostaje.` + (window.sketchup ? " Isto se menja i u otvorenom SketchUp modelu." : "")),
            biracDezena({ svi, tipovi, izabran: null, uProjektu: dezeniProjekta(p, svi), naIzbor: async d => { const n = await promeniDezenDelova(p, idx, d); l.remove(); poruka(n ? `🎨 ${naslov}: ${d.s} (${n} vrsta delova)` : "Već je taj dezen."); posle(); } }));
    };
    const imeMat = m => { const d = dezenPoImenu(m, svi); return d && m.startsWith(d.s + " - ") ? `${d.s} - ${nazivDezena(d)}` : m; };   // ime iz SketchUp-a bez ponovljene šifre
    const redUloge = (uloga, naslov) => {
        const idx = indeksi(uloga); if (!idx.length) return null;
        const mats = [...new Set(idx.map(i => delovi[i].materijal || "(bez materijala)"))];
        const tipovi = uloga === "radna" ? ["R", "C"] : uloga === "hdf" ? ["H"] : ["U", "M", "C"];
        if (uloga === "ostalo") return h("section", { class: "karta" }, h("h2", {}, naslov),
            ...mats.map(m => { const ii = idx.filter(i => (delovi[i].materijal || "(bez materijala)") === m), d = dezenPoImenu(m, svi);
                return h("div", { class: "izbor-rez", onclick: () => birac(m, ii, TIPOVI_PLOCE.map(([k]) => k)) }, d ? h("img", { src: d.img || "ikone/logo.png", alt: "" }) : h("div", { class: "bez-slike" }),
                    h("div", { style: "min-width:0" }, h("b", { style: "font-size:.85rem" }, imeMat(m)), h("span", { class: "sitno" }, `${kom(ii)} kom`)), h("span", { class: "sitno" }, "Promeni ›")); }));
        const d = dezenPoImenu(mats[0], svi);
        return h("div", { class: "izbor-rez", onclick: () => promeniGrupu(naslov, idx) },   // samo iz palete projekta (21.12.)
            d ? h("img", { src: d.img || "ikone/logo.png", alt: "" }) : h("div", { class: "bez-slike" }),
            h("div", { style: "min-width:0" }, h("b", { style: "font-size:.85rem" }, naslov),
                h("span", { class: "sitno", style: "display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" }, mats.map(imeMat).join(" + ") + ` · ${kom(idx)} kom`)),
            h("span", { class: "sitno" }, "Promeni ›"));
    };
    const cip = (t, akt, fn) => h("button", { class: "cip" + (akt ? " aktivan" : ""), onclick: fn }, t);
    // kant korpusa: u boji korpusa ili u dezenu fronta tog dela (donji/gornji)
    const kantKorpusa = async v => {
        const kor = glavniDezen("korpus"), fD = glavniDezen("frontD"), fG = glavniDezen("frontG") || fD; let n = 0;
        for (const [gornji, f] of [[false, fD], [true, fG]]) {
            const cilj = v === "front" ? f : kor; if (!cilj) continue;
            const idx = indeksi("korpus").filter(i => gornjiEl(delovi[i].element) === gornji), mapa = {};
            for (const i of idx) for (const k of Object.values(delovi[i].kant || {})) if (k && /pvc/i.test(k)) mapa[k] = novaTrakaZa(k, cilj);
            n += await promeniTrake(p, idx, mapa, kantoviDezena(cilj));
        }
        dz.kantKorpusa = v; await projekti.sacuvaj(p); poruka(`Kant korpusa: ${v === "front" ? "u dezenu fronta" : "boja korpusa"} (${n} vrsta delova)`); posle();
    };
    // kant frontova: ABS 2/22 ili PVC 0,5 u dezenu fronta
    const kantFronta = async v => {
        let n = 0;
        for (const uloga of ["frontD", "frontG"]) {
            const f = glavniDezen(uloga); if (!f) continue; const idx = indeksi(uloga), mapa = {}, kv = {};
            for (const i of idx) for (const k of Object.values(delovi[i].kant || {})) if (k) { const dk = dezenPoImenu(delovi[i].materijal, svi) || f; mapa[k] = novaTrakaZa(v === "pvc" ? "PVC 0.5/22" : "ABS 2/22", dk); Object.assign(kv, kantoviDezena(dk)); }
            n += await promeniTrake(p, idx, mapa, kv);
        }
        dz.kantFronta = v; await projekti.sacuvaj(p); poruka(`Kant frontova: ${v === "pvc" ? "PVC 0,5" : "ABS 2/22"} (${n} vrsta delova)`); posle();
    };
    // vrh koraka: svaki dezen iz projekta (kom, m²) sa trakama koje su na njegovim pločama (metri) – dodir na dezen ga menja, dodir na traku je menja svuda
    const spisakDezenaITraka = () => {
        const grupe = new Map();
        delovi.forEach((d, i) => { if (jeOgledalo(d) || d.bezKroja) return; const m = d.materijal || "(bez materijala)"; if (!grupe.has(m)) grupe.set(m, { idx: [], m2: 0, trake: new Map() }); const g = grupe.get(m); g.idx.push(i); g.m2 += d.duzina * d.sirina * (d.kol || 1) / 10000;
            const dno = donjaPloca(d); if (dno) { if (!grupe.has(dno)) grupe.set(dno, { idx: [], m2: 0, trake: new Map() }); const q = grupe.get(dno); q.donjih = (q.donjih || 0) + (d.kol || 1); q.m2 += d.duzina * d.sirina * (d.kol || 1) / 10000; }
            for (const [s, k] of Object.entries(d.kant || {})) if (k) g.trake.set(k, (g.trake.get(k) || 0) + (s[0] === "d" ? d.duzina : d.sirina) * (d.kol || 1) / 100); });
        const br = v => String(Math.round(v * 10) / 10).replace(".", ",");
        return h("section", { class: "karta spisak-dezena" }, h("h2", {}, `🎨 Dezeni i trake u projektu (${grupe.size})`),
            ...[...grupe].sort((a, b) => b[1].m2 - a[1].m2).map(([m, g]) => { const d = dezenPoImenu(m, svi);
                return h("div", { class: "sd-dezen" },
                    h("div", { class: "izbor-rez", onclick: () => g.idx.length ? birac(imeMat(m), g.idx, TIPOVI_PLOCE.map(([k]) => k)) : zameniDezenSpoljnog(p, m, prikazi) }, d ? h("img", { src: d.img || "ikone/logo.png", alt: "" }) : h("div", { class: "bez-slike" }),
                        h("div", { style: "min-width:0" }, h("b", { style: "font-size:.85rem" }, imeMat(m)), h("span", { class: "sitno", style: "display:block" }, `${kom(g.idx) + (g.donjih || 0)} kom${g.donjih ? ` (${g.donjih} za spajanje)` : ""} · ${br(g.m2)} m² delova`)), h("span", { class: "sitno" }, "Zameni ›")),
                    g.trake.size ? h("div", { class: "sd-trake" }, ...[...g.trake].sort((a, b) => b[1] - a[1]).map(([k, mm]) => h("div", { class: "el-red", style: "cursor:pointer", onclick: () => zameniTraku(k) },
                        h("span", { class: "sd-boja", style: `background:${d && kantUDezenu(k, d.s) ? "#123a8c" : /abs/i.test(k) ? "#b3261e" : "#ff8f8f"}` }), h("span", { style: "flex:1" }, k), h("span", { class: "sitno" }, br(mm) + " m ›"))))
                        : h("p", { class: "sitno sd-trake" }, "bez traka")); }));
    };
    // sve trake u projektu (metri) – zamena jedne trake drugom svuda
    const trakeM = new Map();
    for (const d of delovi) for (const [s, k] of Object.entries(d.kant || {})) if (k) trakeM.set(k, (trakeM.get(k) || 0) + (s[0] === "d" ? d.duzina : d.sirina) * (d.kol || 1) / 100);
    const zameniTraku = stara => {
        const st = { vrsta: /abs/i.test(stara) ? (/4[23]/.test(stara) ? "ABS 2/42" : /\b1\/22/.test(stara) ? "ABS 1/22" : "ABS 2/22") : "PVC 0.5/22" }, vr = h("div", { class: "cipovi" });
        const crtajV = () => vr.replaceChildren(...["PVC 0.5/22", "ABS 1/22", "ABS 2/22", "ABS 2/42"].map(t => cip(t, st.vrsta === t, () => { st.vrsta = t; crtajV(); })));
        crtajV();
        const l = otvoriList("🎗 Zameni traku: " + stara, h("p", { class: "opis" }, `Traka „${stara}“ (${String(Math.round(trakeM.get(stara) * 10) / 10).replace(".", ",")} m) se svuda menja u izabranu vrstu i dezen.`), vr,
            biracDezena({ svi, uProjektu: dezeniProjekta(p, svi), naIzbor: async d => { const nova = novaTrakaZa(st.vrsta, d), idx = delovi.map((_, i) => i);
                const n = await promeniTrake(p, idx, { [stara]: nova }, kantoviDezena(d)); l.remove(); poruka(`🎗 ${stara} → ${nova} (${n} vrsta delova)`); posle(); } }));
    };
    // delovi po dezenu (iz SketchUp modela): na svakom delu skica i traka po ivici; promena trake ide i u otvoreni SketchUp model
    elementiPloca = elementiPoKljucu(p); redoviDelova.clear(); izabranRed = new Set(); dezeniZaOblacic = svi; setTimeout(() => { if (filterKorpusa && filterKorpusa.p === p.id) primeniFilterKorpusa(); }, 50);
    if (window.sketchup && window.sketchup.osvezi_skicu && !(p.skice && p.skice.polozaj && p.skice.pv >= 3) && !autoSkica.has(p.id)) { autoSkica.add(p.id); projekatZaSkicu = p.id; setTimeout(() => window.sketchup.osvezi_skicu(""), 800); }   // ekstenzija: položaji ploča se sami čitaju iz modela (model se ne menja)
    // izbor trake nudi samo trake koje već postoje u projektu; projekat bez ijedne trake – trake dezena iz projekta
    const koriscene = [...new Set(delovi.flatMap(d => Object.values(d.kant || {}).filter(Boolean)))];
    const sveTrake = (koriscene.length ? koriscene : [...new Set([...new Set(delovi.map(d => d.materijal))].map(m => dezenPoImenu(m, svi)).filter(Boolean).flatMap(d => trakeDezena(d).map(t => t.ime)))]).sort((a, b) => a.localeCompare(b));
    const IV = ["d1", "d2", "s1", "s2"];
    const nr = t => String(t || "").toUpperCase().replace(/\s+/g, "");
    const drugaBoja = (t, mat) => !!t && !!sifraIz(mat) && !kantUDezenu(t, sifraIz(mat));   // „PVC 5981 BS“ na W908 je druga boja
    const skicaDela = d => skicaPloce(d, imaPravacD(dezenPoImenu(d.materijal || "", svi)), t => drugaBoja(t, d.materijal) ? "#8a6fd6" : "#d9a441");
    const redDela = i => {
        const d = delovi[i], k = d.kant || {}, omot = h("div", { class: "deo-trake", onclick: e => { if (e.target.closest("button,select")) return; if (!SIROKO.matches && p.skice && p.skice.p3) { otvori3d(izvor3dSkice(p, svi), { pocetni: filterKorpusa ? filterKorpusa.g : null, ploca: q => q.src.k === kljucSkice(d) }); return; } istakniDeoNaSkici(d); } });
        redoviDelova.set(kljucSkice(d), { el: omot, d });
        const opis = h("div", { class: "deo-trake-tekst" },
            h("div", {}, h("span", {}, d.naziv + (elementiDela(d) ? " · " + elementiDela(d) : "")), h("span", { class: "sitno" }, `  ${d.kol} × ${mereG(d)}mm`)),
            h("small", { class: "deo-dezen", style: "display:block" }, "🎨 " + (d.materijal || "bez dezena")),   // dezen ploče u svakom redu
            (() => { const dz0 = dezenPoImenu(d.materijal || "", svi), dm = Math.round(d.debljina * 10); return dz0 && dz0.d && !jeSpojen(d) && Math.abs(dm - dz0.d) > 0.5 ? h("small", { class: "upozorenje" }, `⚠ debljina dela ${dm} mm, a ploča je ${dz0.d} mm – proverite u SketchUp modelu (kroji se sa pločom ${dz0.d} mm)`) : null; })(),
            jeSpojen(d) ? h("small", { class: "sitno" }, donjaPloca(d) ? `🔗 spojiti 2 × 18 mm: ovo je gornja ploča, donja je ${imeMat(donjaPloca(d))} (u listi tog dezena)` : "🔗 spojiti 2 × 18 mm") : null,
            jeSpojen(d) ? h("button", { class: "kroj-dugme donja-dugme", onclick: () => zameniDonjuPlocu(p, svi, d, glavniDezen("korpus"), prikazi) }, donjaPloca(d) ? "⬇ Promeni donju ploču" : "⬇ Donja ploča u drugom dezenu") : null,
            d.mat2 && d.mat2 !== d.materijal && dezenPoImenu(d.mat2, svi) !== dezenPoImenu(d.materijal || "", svi) ? h("small", { class: "upozorenje" }, `⚠ u SketchUp-u je druga strana ploče „${d.mat2}“ – uzeta je spoljna strana`) : null,
            h("div", { class: "deo-trake-iv" }, ...[...IV.reduce((m, s) => m.set(k[s] || "", [...(m.get(k[s] || "") || []), NAZ_IVICA(d)[s]].sort()), new Map())].map(([t, l]) => h("span", { class: t ? (drugaBoja(t, d.materijal) ? "traka-druga" : "traka-ista") : "sitno" }, `${l.join(" ")}: ${t || "–"}`))));
        // ✎ trake po ivicama: izbor se samo priprema, čuva se (i šalje u SketchUp) tek na „✓ U redu“; „Otkaži“ ne menja ništa
        const uredi = h("button", { class: "kroj-dugme ikona-dugme", title: "Trake po ivicama", "aria-label": "Trake po ivicama", onclick: () => {
            if (omot.querySelector(".kroj-ivice")) { omot.querySelector(".kroj-ivice").remove(); return; }
            const nacrt = { ...(d.kant || {}) }, ponuda = [...new Set([...sveTrake, ...IV.map(x => k[x]).filter(Boolean)])], polja = {};
            const ok = h("button", { class: "glavno kroj-ok", disabled: true, onclick: async () => {
                const stari = snimciDela(d), nk = Object.fromEntries(IV.filter(s => nacrt[s]).map(s => [s, nacrt[s]])); d.kant = nk; await projekti.sacuvaj(p);
                const v = Object.values(nk).find(Boolean) || "", dzK = svi.filter(x => x.s && v.startsWith(x.s + " ")).sort((a, b) => b.s.length - a.s.length)[0];
                if (window.sketchup && window.sketchup.promeni_kant && !p.__kuhinja) window.sketchup.promeni_kant(JSON.stringify({ delovi: stari, kant: nk, kantovi: dzK ? kantoviDezena(dzK) : {} }));
                poruka(`🎗 ${d.naziv}: trake sačuvane` + (window.sketchup ? " (i u SketchUp modelu)" : "")); omot.replaceWith(redDela(i)); osveziGreske(); } }, "✓ U redu");
            const promenjeno = () => { ok.disabled = IV.every(s => (nacrt[s] || "") === (k[s] || "")); };
            const sveIvice = h("label", { class: "kroj-ivica sve-ivice" }, h("span", { class: "sitno" }, "Sve 4 ivice odjednom"), h("select", { onchange: e => {
                const v = e.target.value; if (v === "?") return; for (const s of IV) { nacrt[s] = v; polja[s].value = v; } promenjeno(); } },
                h("option", { value: "?" }, "– izaberi traku –"), h("option", { value: "" }, "bez trake"), ...ponuda.map(o => h("option", { value: o }, o))));
            omot.append(h("div", { class: "kroj-ivice" }, sveIvice, ...IV.map(s => h("label", { class: "kroj-ivica" }, h("span", { class: "sitno" }, NAZ_IVICA(d)[s] + (NAZ_IVICA(d)[s][0] === "D" ? " (dužina)" : " (širina)")),
                polja[s] = h("select", { onchange: e => { nacrt[s] = e.target.value; promenjeno(); } },
                    h("option", { value: "" }, "– bez trake –"), ...ponuda.map(o => h("option", { value: o, selected: o === (k[s] || "") }, o))))),
                h("div", { class: "kroj-ok-red" }, h("button", { class: "kroj-dugme", onclick: () => omot.querySelector(".kroj-ivice").remove() }, "Otkaži"), ok)));
        } }, "✎");
        // 🎨 samo ovaj deo: nude se samo dezeni koji su već u nacrtu (i dodati u paletu u koraku Dezeni) – traženo 21.12.
        const dezenDela = h("button", { class: "kroj-dugme ikona-dugme", "aria-label": "Promeni dezen", title: "Promeni dezen samo za ovaj deo", onclick: () => {
            const naslov = `${d.naziv}${d.element ? " · " + d.element : ""}`;
            const l = otvoriList("🎨 " + naslov + " (samo ovaj deo)",
                h("p", { class: "opis" }, "Dezeni koji su već u nacrtu. Novi dezen dodaješ u koraku „5. Dezeni“ (＋ Dodaj dezen)."),
                ...paletaDezena().filter(x => { const vr = q => q && ["R", "C"].includes(q.m) ? "radna" : q && q.m === "H" ? "hdf" : "ploca", sad = dezenPoImenu(d.materijal || "", svi); return !sad || vr(x) === vr(sad); }).map(x => h("div", { class: "izbor-rez" + (dezenPoImenu(d.materijal || "", svi) === x ? " izabran" : ""), onclick: async () => { const n = await promeniDezenDelova(p, [i], x); l.remove(); poruka(n ? `🎨 ${naslov}: ${x.s}` : "Već je taj dezen."); posle(); } },
                    h("img", { src: x.img || "ikone/logo.png", alt: "" }), h("div", { style: "min-width:0" }, h("b", { style: "font-size:.85rem" }, `${x.s} - ${nazivDezena(x)}`)), h("span", { class: "sitno" }, "Izaberi ›")))); } }, "🎨");
        // ↻ god: samo uvučen projekat i TV set (kod kuhinje iz aplikacije pravac se menja klikom u nacrtu)
        const okreniGod = !p.__kuhinja && imaPravacD(dezenPoImenu(d.materijal || "", svi)) ? h("button", { class: "kroj-dugme ikona-dugme", title: "Okreni god (dužina i širina se zamene u krojnoj listi)", "aria-label": "Okreni god", onclick: async () => {
            d.gxR = godS(d) ? "d" : "s"; await projekti.sacuvaj(p); poruka(`↻ ${d.naziv}: god po ${(godS(d) ? d.sirina <= d.duzina : d.duzina < d.sirina) ? "kraćoj" : "dužoj"} meri, kroji se ${mereG(d)} mm`); prikazi(); } }, "↻") : null;
        const obrisi = h("button", { class: "kroj-dugme deo-obrisi ikona-dugme", "aria-label": "Obriši deo", title: "Obriši ovaj deo iz projekta (SketchUp model se ne menja)", onclick: () => {
            const kol = d.kol || 1, ime = d.naziv + (d.element ? " · " + d.element : ""), skini = async n => {
                (p.obrisaniDelovi = p.obrisaniDelovi || []).push({ ...snimakDela(d), ...(d.raz ? { raz: d.raz } : {}), kol: n, kant: { ...(d.kant || {}) }, datum: new Date().toISOString() });
                if (n >= kol) p.delovi.splice(i, 1); else d.kol = kol - n;
                await projekti.sacuvaj(p); l.remove(); poruka(`🗑 Obrisano: ${ime} (${n} kom)`); prikazi(); };
            const l = otvoriList("🗑 Obriši deo: " + ime, h("p", { class: "opis" }, `${kol} × ${mereG(d)} mm · ${d.materijal || ""}. Deo se briše iz projekta: iz prikaza, mera, krojne liste i cene. SketchUp model ostaje kakav je.`),
                h("div", { class: "red", style: "gap:.5rem;flex-wrap:wrap" }, kol > 1 ? h("button", { onclick: () => skini(1) }, "🗑 Obriši 1 kom") : null, h("button", { class: "opasno", onclick: () => skini(kol) }, kol > 1 ? `🗑 Obriši sve (${kol} kom)` : "🗑 Obriši deo"), h("button", { onclick: () => l.remove() }, "Odustani")));
        } }, "🗑");
        omot.append(h("div", { class: "deo-trake-red" }, skicaDela(d), opis, h("div", { class: "deo-dugmad" }, uredi, dezenDela, okreniGod), obrisi));
        return omot;
    };
    // donja ploča spoja u listi svog dezena: bez kanta, sa napomenom uz koju ploču ide
    const redDonje = i => { const d = delovi[i], k = kljucSkice(d), omot = h("div", { class: "deo-trake donja-ploca", onclick: e => { if (!e.target.closest("button,select")) istakniDeoNaSkici(d); } });
        redoviDelova.set("donja¦" + k, { el: omot, d });
        omot.append(h("div", { class: "deo-trake-red" }, skicaDela({ ...d, kant: {} }), h("div", { class: "deo-trake-tekst" },
            h("div", {}, h("span", {}, d.naziv + (elementiDela(d) ? " · " + elementiDela(d) : "")), h("span", { class: "sitno" }, `  ${d.kol} × ${mereG({ ...d, debljina: 1.8 })}mm`)),
            h("small", { class: "donja-napomena" }, `⬇ donja ploča za spajanje sa ${imeMat(d.materijal)}, bez kanta`)),
            h("div", { class: "deo-dugmad" }, h("button", { class: "kroj-dugme ikona-dugme", title: "Promeni donju ploču", "aria-label": "Promeni donju ploču", onclick: () => zameniDonjuPlocu(p, svi, d, glavniDezen("korpus"), prikazi) }, "🎨"))));
        return omot; };
    const mats = [...new Set(delovi.flatMap(d => [d.materijal || "(bez materijala)", donjaPloca(d)]).filter(Boolean))];
    // svaki dezen se skuplja i širi dodirom na naslov; pamti se po projektu na ovom uređaju
    const kljucSk = "mist-skupljeni-" + p.id, skupljeni = new Set((() => { try { return JSON.parse(localStorage.getItem(kljucSk)) || []; } catch (e) { return []; } })()), sekcije = new Map();
    const pamtiSk = () => { try { localStorage.setItem(kljucSk, JSON.stringify([...skupljeni].filter(m => mats.includes(m)))); } catch (e) { } sveSk.textContent = mats.every(m => skupljeni.has(m)) ? "▾ Raširi sve" : "▸ Skupi sve"; };
    const postaviSk = (m, sk) => { if (sk) skupljeni.add(m); else skupljeni.delete(m); const s = sekcije.get(m); if (s) { s.el.classList.toggle("skupljen", sk); s.naslov.setAttribute("aria-expanded", String(!sk)); } };
    const sveSk = h("button", { class: "kroj-dugme", onclick: () => { const sk = !mats.every(m => skupljeni.has(m)); mats.forEach(m => postaviSk(m, sk)); pamtiSk(); } });
    const naslovDezena = (m, idx, donje = []) => h("button", { class: "dezen-skupi", title: "Skupi / raširi", onclick: () => { postaviSk(m, !skupljeni.has(m)); pamtiSk(); } }, h("span", { class: "dezen-strelica" }, "▾"), h("span", {}, h("b", {}, imeMat(m)), h("span", { class: "sitno" }, `${idx.length + donje.length} vrsta · ${kom(idx) + kom(donje)} kom`)));
    const deloviPoDezenu = mats.map(m => { const idx = delovi.map((_, i) => i).filter(i => (delovi[i].materijal || "(bez materijala)") === m), donje = delovi.map((_, i) => i).filter(i => donjaPloca(delovi[i]) === m), naslov = naslovDezena(m, idx, donje), el = h("section", { class: "karta delovi-dezena" },
        h("div", { class: "red delovi-naslov", style: "justify-content:space-between;align-items:center" }, naslov, h("div", { class: "dezen-akcije" }, idx.some(i => Object.values(delovi[i].kant || {}).some(Boolean)) ? h("button", { onclick: () => zameniSveTrake(p, svi, "m:" + m, prikazi) }, "🎗 Zameni sve trake") : null, h("button", { onclick: () => zameniDezenSpoljnog(p, m, prikazi) }, "🔄 Zameni dezen"))),
        ...idx.map(redDela), ...donje.map(redDonje));
        sekcije.set(m, { el, naslov }); el.rasiri = () => { postaviSk(m, false); pamtiSk(); }; postaviSk(m, skupljeni.has(m)); return el; });
    pamtiSk();
    // ploče iz nacrta koje nisu u listi (i ne obračunavaju se): red je povezan sa crtežom kao i ostali, dezen se bira ovde
    const van = vanListe(p), vanPloce = van.filter(d => d.debljina <= 6), vanBlok = van.filter(d => d.debljina > 6), uListu = async (l, d) => {
        p.delovi = p.delovi || []; const od = p.delovi.length, kl = new Set(l.map(kljucSkice));
        for (const x of l) p.delovi.push({ ...x, kant: { ...(x.kant || {}) } });
        if (!d) ujednaciDezene(p, svi);
        p.izostavljeni = (p.izostavljeni || []).filter(x => !kl.has(kljucSkice(x)));
        if (d) await promeniDezenDelova(p, l.map((_, i) => od + i), d); else await projekti.sacuvaj(p);
        poruka(`➕ U listu dodato iz nacrta: ${l.reduce((a, x) => a + (x.kol || 1), 0)} kom`); prikazi(); };
    const dezenZaVan = (naslov, l) => { const kolVan = l.reduce((a, x) => a + (x.kol || 1), 0), li = otvoriList("🎨 " + naslov, h("p", { class: "opis" }, `Izabrani dezen dobija ${kolVan} kom, i te ploče ulaze u listu, krojnu listu i obračun.` + (window.sketchup ? " Dezen se stavlja i u otvoreni SketchUp model." : "")),
        biracDezena({ svi, tipovi: TIPOVI_PLOCE.map(([k]) => k), izabran: null, uProjektu: dezeniProjekta(p, svi), naIzbor: async d => { li.remove(); await uListu(l, d); } })); };
    const imaDezen = d => !!dezenPoImenu(d.materijal || "", svi);
    // 🗑 ploča koja nije u listi: sklanja se sa spiska i iz upozorenja i ne vraća se posle „Osveži iz SketchUp-a“ (traženo 24.12.)
    const obrisiVan = async l => { const n = l.reduce((a, d) => a + (d.kol || 1), 0), jedna = l.length === 1 ? `„${imeElementa(l[0].naziv) === "grupa bez naziva" ? "ploča bez naziva" : l[0].naziv}“ ${mereG(l[0])} mm (${n} kom)` : `svih ${n} kom bez dezena`;
        if (!confirm(`Obrisati ${jedna} iz projekta (i iz prikaza)? SketchUp model ostaje kakav je.`)) return;
        p.obrisaniDelovi = [...(p.obrisaniDelovi || []), ...l.map(d => ({ ...snimakDela(d), ...(d.raz ? { raz: d.raz } : {}), kol: d.kol || 1, kant: { ...(d.kant || {}) }, van: true, datum: new Date().toISOString() }))];
        await projekti.sacuvaj(p); poruka(`🗑 Obrisano: ${n} kom`); prikazi(); };
    const obrisaneVan = (p.obrisaniDelovi || []).filter(d => d.van), vratiVan = async () => { p.obrisaniDelovi = p.obrisaniDelovi.filter(d => !d.van); await projekti.sacuvaj(p); prikazi(); };
    const redVan = d => {
        const blok = d.debljina > 6, gde = elementiDela(d), omot = h("div", { class: "deo-trake", onclick: e => { if (e.target.closest("button")) return;
            if (!SIROKO.matches && p.skice && p.skice.p3) { otvori3d(izvor3dSkice(p, svi), { pocetni: filterKorpusa ? filterKorpusa.g : null, ploca: q => q.src.k === kljucSkice(d) }); return; } istakniDeoNaSkici(d); } });
        redoviDelova.set(kljucSkice(d), { el: omot, d });
        omot.append(h("div", { class: "deo-trake-red" }, skicaDela(d), h("div", { class: "deo-trake-tekst" },
            h("div", {}, h("span", {}, imeElementa(d.naziv) === "grupa bez naziva" ? "ploča bez naziva" : d.naziv), gde ? " · " + gde : "", h("span", { class: "sitno" }, `  ${d.kol || 1} × ${mereG(d)}mm`)),
            h("small", { class: "upozorenje" }, blok ? "⚠ nacrtano kao jedan blok (uređaj ili korpus bez posebnih ploča)" : imaDezen(d) ? "🎨 " + d.materijal + " – nije u listi" : d.materijal ? `⚠ „${d.materijal}“ nije dezen iz cenovnika` : "⚠ bez dezena")),
            blok ? null : h("div", { class: "deo-dugmad" }, imaDezen(d) ? h("button", { class: "kroj-dugme", onclick: () => uListu([d]) }, "➕ U listu") : null, h("button", { class: "kroj-dugme", onclick: () => dezenZaVan(d.naziv, [d]) }, "🎨 Dezen")),
            h("button", { class: "kroj-dugme deo-obrisi ikona-dugme", "aria-label": "Obriši ploču", title: "Obriši iz projekta (SketchUp model se ne menja)", onclick: () => obrisiVan([d]) }, "🗑")));
        return omot;
    };
    const saDez = vanPloce.filter(imaDezen);
    // ploče iz nacrta sa dezenom iz cenovnika same ulaze u listu (obrisane 🗑 ostaju van liste); bez dezena čekaju izbor dezena
    if (saDez.length && !autoUListu.has(p.id + "|" + saDez.map(kljucSkice).join(","))) { autoUListu.add(p.id + "|" + saDez.map(kljucSkice).join(",")); setTimeout(() => uListu(saDez), 0); }
    const bezDez = vanPloce.filter(d => !imaDezen(d)), komVan = l => l.reduce((a, d) => a + (d.kol || 1), 0), poEl = l => [...l].sort((a, b) => String(a.element).localeCompare(String(b.element)));
    const karticaVan = () => [
        vanPloce.length ? h("section", { class: "karta van-liste" }, h("h2", {}, `⚠ U nacrtu su, a nisu u listi (${komVan(vanPloce)} kom)`),
            h("p", { class: "sitno" }, "Ove ploče se ne kroje i ne obračunavaju dok ne dobiju dezen iz cenovnika. Pređite mišem (ili dodirnite) red da je vidite na crtežu."),
            h("div", { class: "red", style: "gap:.5rem;flex-wrap:wrap" }, saDez.length ? h("button", { onclick: () => uListu(saDez) }, `➕ Dodaj u listu sve sa dezenom (${komVan(saDez)} kom)`) : null, bezDez.length > 1 ? h("button", { onclick: () => dezenZaVan("Sve ploče bez dezena", bezDez) }, `🎨 Isti dezen za sve bez dezena (${komVan(bezDez)} kom)`) : null, bezDez.length > 1 ? h("button", { onclick: () => obrisiVan(bezDez) }, `🗑 Obriši sve bez dezena (${komVan(bezDez)} kom)`) : null),
            ...poEl(vanPloce).map(redVan)) : null,
        vanBlok.length ? h("section", { class: "karta van-liste" }, h("h2", {}, `📦 Nisu ploče (${komVan(vanBlok)} kom)`),
            h("p", { class: "sitno" }, "Uređaji i delovi nacrtani kao jedan pun blok. Ako je to korpus, u SketchUp-u svaku ploču napravite kao posebnu grupu, pa će ući u listu."), ...poEl(vanBlok).map(redVan)) : null,
        obrisaneVan.length ? h("p", { class: "sitno" }, `🗑 Obrisano iz nacrta: ${komVan(obrisaneVan)} kom. `, h("button", { class: "kroj-dugme", onclick: vratiVan }, "↺ Vrati")) : null];
    const ogl = (p.delovi || []).filter(jeOgledalo), mm = d => `${mm1(d.duzina)}×${mm1(d.sirina)}×${mm1(d.debljina)}`;
    // ⚠ greške na pločama (crveno, na vrhu): bez kanta, debljina, druga strana, dezen van cenovnika, ploča van liste – klik je prikaže na skici, „U redu“ je sklanja
    // posle izmene traka u listi kartica grešaka se odmah osveži (ploča sa trakom nestaje sa spiska)
    const osveziGreske = () => { const o = document.querySelector(".greske-omot"); if (o) o.replaceChildren(...[karticaGresaka()].filter(Boolean)); };
    const karticaGresaka = () => {
        const ok = new Set(p.greskeOk || []), l = [], dodaj = (d, tip, tekst) => { const k = kljucSkice(d) + "#" + tip; if (!ok.has(k)) l.push({ d, k, tekst }); };
        for (const d of delovi) { if (jeOgledalo(d)) continue; const dz0 = dezenPoImenu(d.materijal || "", svi), dm = Math.round(d.debljina * 10);
            if (d.debljina >= 1 && !/^le(đ|dj)a/i.test(d.naziv || "") && !Object.values(d.kant || {}).some(Boolean)) dodaj(d, "kant", "nema kant ni na jednoj ivici");   // leđa otvorene police su između ploča: bez trake
            if (dz0 && dz0.d && !jeSpojen(d) && Math.abs(dm - dz0.d) > 0.5) dodaj(d, "deb", `debljina ${dm} mm, a ploča je ${dz0.d} mm`);
            if (d.mat2 && d.mat2 !== d.materijal && dezenPoImenu(d.mat2, svi) !== dz0) dodaj(d, "strana", `druga strana ploče je „${d.mat2}“`);
            const tb = dz0 && !jeSpojen(d) && !/^[RC]$/.test(tipPloce(dz0)) && ((p.krojnaTable || {})[d.materijal] || dz0.tabla);   // veća od table (posle krajcovanja): ne ulazi u obračun ploča (traženo 23.12.)
            if (tb && !stajeNaTablu(d.duzina, d.sirina, tb.map(v => v / 10)) && !(podelaDelova(p) || {})[kljucPodele(d)]) dodaj(d, "tabla", `⛔ GREŠKA: ne staje na tablu ${tb[0]} × ${tb[1]} – ${(p.ceneOpcije || {}).uracunajVelike ? "u ceni je, ali se mora izmeniti pre krojne liste" : "nije u obračunu ploča"}; izmenite meru ili dezen, ili podelite na dva kod krojne liste`);
            if (!d.materijal) dodaj(d, "mat", "nema materijal (dezen)"); else if (!dz0) dodaj(d, "mat", `„${d.materijal}“ nije dezen iz cenovnika`); }
        for (const d of vanPloce) dodaj(d, "van", "u nacrtu je, a nije u listi (nije u ceni)");
        const sakriveno = (p.greskeOk || []).length, uRedu = async k => { p.greskeOk = [...new Set([...(p.greskeOk || []), k])]; await projekti.sacuvaj(p); prikazi(); };
        if (!l.length) return sakriveno ? h("p", { class: "sitno" }, `✓ Nema grešaka na pločama (${sakriveno} označeno „U redu“) `, h("button", { class: "kroj-dugme", onclick: async () => { p.greskeOk = []; await projekti.sacuvaj(p); prikazi(); } }, "↺ Prikaži ponovo")) : null;
        const pokazi = d => { ploca3dPod = null; const rd = redoviDelova.get(kljucSkice(d));   // ploča i na skici i u listi (red označen, lista skroluje do njega)
            if (rd && !rd.el.offsetParent && filterKorpusa) { filterKorpusa = null; primeniFilterKorpusa(false); const v = skice3dNaEkranu.find(s => s.v3 && s.svg.isConnected); if (v) v.v3.izaberi(null, { tiho: true }); }
            const s = rd && rd.el.closest("section"); if (s && s.rasiri && s.classList.contains("skupljen")) s.rasiri();
            if (rd) oznaciRed({ redovi: [rd], d: rd.d, x: null }); else istakniDeoNaSkici(d);
            const ur = rd && rd.el.isConnected && !rd.el.querySelector(".kroj-ivice") && rd.el.querySelector('button[title="Trake po ivicama"]'); if (ur) ur.click();   // ploča u listi odmah otvorena za izmenu traka (čuva se na „✓ U redu“)
            if (rd) setTimeout(() => rd.el.scrollIntoView({ block: "center", behavior: "smooth" }), 50); };
        return h("section", { class: "karta greske-ploca" }, h("h2", {}, `⚠ Greške na pločama (${l.length})`),
            h("p", { class: "sitno" }, "Klik na ploču je prikaže na skici i otvori u listi za izmenu traka. „✓ U redu“ – greška je proverena i sklanja se sa spiska."),
            h("div", { class: "greske-lista" }, ...l.map(g => h("div", { class: "greska-red" }, h("button", { class: "greska-tekst", onclick: () => pokazi(g.d) }, h("b", {}, g.d.naziv + (elementiDela(g.d) ? " · " + elementiDela(g.d) : "")), ` ${mm(g.d)} mm – ${g.tekst}`),
                h("button", { class: "kroj-dugme", onclick: () => uRedu(g.k) }, "✓ U redu")))),
            sakriveno ? h("button", { class: "kroj-dugme", onclick: async () => { p.greskeOk = []; await projekti.sacuvaj(p); prikazi(); } }, `↺ Prikaži i označene „U redu“ (${sakriveno})`) : null);
    };
    if (deo === "dezeni") return h("div", {},
        spisakDezenaITraka(),
        h("section", { class: "karta" }, h("h2", {}, "＋ Dodaj u projekat"),   // dezen / traka u paleti projekta (21.12.) – posle se bira u „Promeni ›“ grupe
            h("div", { class: "red" },
                h("button", { onclick: () => { const l = otvoriList("＋ Dodaj dezen u projekat", biracDezena({ svi, naIzbor: d => { if (!dz.paleta.some(x => x.s === d.s && x.m === d.m)) dz.paleta.push({ s: d.s, m: d.m, n: d.n, img: d.img, v: d.v }); projekti.sacuvaj(p); l.remove(); poruka(`＋ ${d.s} je u paleti – izaberi ga u „Promeni ›“ grupe.`); posle(); } })); } }, "＋ Dodaj dezen"),
                h("button", { onclick: () => { const st = { vrsta: "ABS 2/22" }, vr = h("div", { class: "cipovi" }), crtajV = () => vr.replaceChildren(...["PVC 0.5/22", "ABS 1/22", "ABS 2/22", "ABS 2/42"].map(t => h("button", { class: "cip" + (st.vrsta === t ? " aktivan" : ""), onclick: () => { st.vrsta = t; crtajV(); } }, t))); crtajV();
                    const l = otvoriList("＋ Dodaj traku u projekat", h("p", { class: "opis" }, "Izaberi vrstu trake, pa dezen trake."), vr, biracDezena({ svi, naIzbor: d => { const ime = novaTrakaZa(st.vrsta, d); if (!dz.paletaTrake.includes(ime)) dz.paletaTrake.push(ime); projekti.sacuvaj(p); l.remove(); poruka(`＋ ${ime} je u paleti.`); posle(); } })); } }, "＋ Dodaj traku")),
            ...dz.paleta.map((x, i) => h("div", { class: "el-red" }, h("span", { style: "flex:1" }, `🎨 ${x.s} - ${nazivDezena(x)} (dodato, još bez delova)`), h("button", { class: "kroj-dugme", onclick: () => { dz.paleta.splice(i, 1); projekti.sacuvaj(p); posle(); } }, "🗑"))),
            ...dz.paletaTrake.map((x, i) => h("div", { class: "el-red" }, h("span", { style: "flex:1" }, `🎗 ${x} (dodato)`), h("button", { class: "kroj-dugme", onclick: () => { dz.paletaTrake.splice(i, 1); projekti.sacuvaj(p); posle(); } }, "🗑")))),
        h("p", { class: "opis" }, "✎ Promena dezena po ulozi: dezen se menja za sve delove iste uloge (prepoznato po nazivu dela i elementa)." + (window.sketchup && !p.__kuhinja ? " Izmena se odmah radi i u otvorenom SketchUp modelu." : "")),
        h("section", { class: "karta" }, h("h2", {}, "🎨 Dezeni i pregled"), ...bez(...[...ULOGE_S.slice(0, 3), ["frontB", "Boksevi – frontovi"], ["korpusB", "Boksevi – korpus"], ...ULOGE_S.slice(3)].filter(([k]) => k !== "ostalo").map(([k, t]) => redUloge(k, t)))),
        karticaBojeZidova(p.__kuhinja ? p.__kuhinja.p : p),
        h("p", { class: "sitno" }, "📋 Svaki deo sa trakama po ivici: korak „4. Raspored“."));
    const alatS = (ik, t, fn) => h("button", { onclick: fn }, h("span", {}, ik), h("span", {}, t));
    const urednik = h("div", { class: "urednik-omot" });   // 📦 izmene korpusa (uvučen projekat): prati korpus izabran na skici
    osveziUrednikKorpusa = p.__kuhinja ? () => { } : () => urednik.replaceChildren(karticaKorpusaSpoljnog(p, svi));
    osveziUrednikKorpusa();
    const alatiVrh = p.__kuhinja ? p.__kuhinja.alati : h("div", { class: "alati" },
            alatS("⚙", "Opcije", () => { const l = otvoriList("⚙ Opcije", karticaOpcijaSpoljnog(p)); l.zatvori = prikazi; }),
            alatS("🔌", "Uređaji", () => { const l = otvoriList("🔌 Uređaji", karticaUredjaja(p, opcijeSpoljnog(p), () => prikazi())); l.zatvori = prikazi; }),
            ...(window.sketchup ? [alatS("🔄", "Osveži u SketchUp-u", () => osveziSpoljniUSketchupu(p))] : []),   // ista dugmad kao kod kuhinje iz aplikacije (21.12.)
            ...(window.sketchup && window.sketchup.osvezi_skicu ? [alatS("⬇", "Osveži iz SketchUp-a", () => { projekatZaSkicu = punoOsvezavanje = p.id; poruka("⬇ Čitam mere, dezene i trake iz SketchUp-a…"); window.sketchup.osvezi_skicu(JSON.stringify({ ploca: brojP3(p), koren: (p.skice || {}).koren || null })); })] : []));
    if (!jeSamoObloga(p)) alatiVrh.prepend(alatS("➕", "Dodaj element", () => otvoriDodajElement(p.__kuhinja ? p.__kuhinja.p : p)));   // isto za sve vrste projekata
    return h("div", {},
        alatiVrh,
        p.__kuhinja ? null : urednik,
        p.__kuhinja && p.__kuhinja.obrisanih ? h("p", { class: "opis" }, `🗑 Izbačeno iz liste i cene: ${p.__kuhinja.obrisanih} ploča. `, h("button", { class: "kroj-dugme", onclick: async () => { const q = p.__kuhinja.p; for (const [k, x] of Object.entries(q.kantIzmene || {})) if (x && x.obrisana) { delete x.obrisana; if (!Object.keys(x).some(a => a !== "kantovi")) delete q.kantIzmene[k]; } await sacuvajProjekat0(q); poruka("↺ Izbačene ploče su vraćene u listu."); prikazi(); } }, "↺ Vrati sve")) : null,
        ogl.length ? h("p", { class: "opis" }, `◩ Ogledalo (posebna stavka u obračunu, ${podesavanja().cenaOgledalaEur || 56} €/m²): ` + ogl.map(d => `${d.naziv} ${d.kol > 1 ? d.kol + " × " : ""}${mm(d)}`).join(", ")) : null,
        jeSamoObloga(p) ? await karticaObloge(p) : null,   // ostali projekti: obloga je element („➕ Dodaj element“)
        h("div", { class: "greske-omot" }, karticaGresaka()),
        vanPloce.length ? h("p", { class: "opis upozorenje" }, `⚠ ${komVan(vanPloce)} ploča iz nacrta nije u listi i nije u ceni. `, h("button", { class: "kroj-dugme", onclick: () => { const e = document.querySelector(".van-liste"); if (e) e.scrollIntoView({ block: "start", behavior: "smooth" }); } }, "Pokaži ih ↓")) : null,
        h("div", { class: "red delovi-vrh" }, h("h2", {}, "📋 Delovi po dezenu i trake"), trakeM.size ? h("button", { class: "kroj-dugme", onclick: () => zameniSveTrake(p, svi, filterKorpusa && filterKorpusa.p === p.id ? "s:" + imeElementa(filterKorpusa.ime) : "", prikazi) }, "🎗 Zameni sve trake") : null, mats.length ? sveSk : null),
        h("details", { class: "detalji" }, h("summary", {}, "ℹ Dugmad i boje"), h("p", { class: "sitno" }, "✎ trake · 🎨 dezen samo tog dela · 🗑 brisanje. " + (p.__kuhinja ? "Ploče su iz rasporeda kuhinje. " : "Trake su kako su u SketchUp modelu. ") + "„✎“ – izbor trake za svaku ivicu (svetlo = traka boje ploče, ljubičasto = traka druge boje, isprekidano = bez trake)" + (p.__kuhinja ? "; za SketchUp: „🔄 Osveži u SketchUp-u“." : "; izmena ide i u otvoreni SketchUp model.") + " Prelaz mišem (ili dodir) preko dela ga ističe na skici: korpus svetlo zeleno, ploča svetlo plavo, kant u dezenu ploče tamno plavo, kant druge boje svetlo crveno (PVC) ili tamno crveno (ABS).")),
        !(p.skice && p.skice.polozaj && p.skice.pv >= 3) && !(window.sketchup && window.sketchup.osvezi_skicu) ? h("p", { class: "opis upozorenje" }, p.skice && p.skice.polozaj ? "Skica je pravljena starijim dodatkom: obeležja ploča mogu biti pomerena, a model nije uvećan. Otvorite projekat u aplikaciji u SketchUp-u (dodatak 1.35.0) – skica se sama osveži." : "Ploče se ne obeležavaju na skici jer skica nema položaje ploča. Otvorite projekat u aplikaciji u SketchUp-u (dodatak 1.35.0) i kliknite „🔄 Osveži iz SketchUp-a“.") : null,
        p.skice && p.skice.p3 && p.skice.pv < 4 ? h("p", { class: "sitno" }, "ℹ Mere na 3D skici su zaokružene na 1 mm (skica starijeg dodatka). Dodatak 1.38.0 šalje tačne mere iz modela – „🔄 Osveži iz SketchUp-a“.") : null,
        ...bez(...karticaVan()), ...deloviPoDezenu);
}
// Korak 3 „Mere prostora“ za projekat iz SketchUp-a (isti koraci svuda, 21.12.): oblik, dužine zidova i visina, pa stub, prozor, vrata, instalacije i radijator
function mereProstoraSpoljnog(p) {
    if (p.merenje) return h("div", {}, trakaMerenja(p), karticaPoMerenju(p), zidoviMerenja(p));
    const mp = p.mereProstora || (p.mereProstora = { oblik: "ravna", duzina: 300, duzina2: 240, duzina3: 240 });
    mp.visina = p.visina || mp.visina || 260;
    const el = h("div");
    const crtaj = () => {
        const sacuvaj = () => projekti.sacuvaj(p);
        const polje = (naslov, k) => h("label", { class: "polje jedinica" }, naslov, h("input", { type: "number", inputmode: "numeric", value: mp[k] ? Math.round(mp[k] * 10) : "",
            onchange: e => { const v = Number(e.target.value); if (v > 0) { mp[k] = v / 10; if (k === "visina") p.visina = mp.visina; } sacuvaj(); crtaj(); } }), h("span", {}, "mm"));
        const nz = mp.oblik === "U" ? ["Levi zid", "Čeoni zid", "Desni zid"] : mp.oblik === "L" ? ["Levi zid", "Čeoni zid"] : ["Zid"];
        const zz = nz.map((n, i) => [["A", "B", "C"][i], n, [mp.duzina, mp.duzina2, mp.duzina3][i] || 240]);
        mp.nazivi = nz;
        el.replaceChildren(h("section", { class: "karta" }, h("h2", {}, "📐 Mere prostora"),
            h("p", { class: "opis" }, "" + (jeSamoObloga(p) ? "Zidovi na koje ide obloga: dužina, visina i šta je na njima (prozori, vrata, radijator)." : "Prostor gde ide nameštaj iz SketchUp modela: zidovi, visina i šta je na zidovima. Nije obavezno – ako model već ima tačne mere, idite na „Dalje ›“.")),
            h("div", { class: "cipovi" }, ...[["ravna", "jedan zid"], ["L", "L (dva zida)"], ["U", "П (tri zida)"]].map(([v, t]) =>
                h("button", { class: "cip" + (mp.oblik === v ? " aktivan" : ""), onclick: () => { mp.oblik = v; sacuvaj(); crtaj(); } }, ilu("oblik", v, { oblik: v }), t))),
            h("div", { class: "dve" }, ...zz.map(([k, n], i) => polje("Dužina – " + n.toLowerCase(), ["duzina", "duzina2", "duzina3"][i])), polje("Visina prostora", "visina")),
            urediProstor(mp, zz, () => { sacuvaj(); crtaj(); })));
    };
    crtaj();
    return h("div", {}, trakaMerenja(p), el);
}
async function ekranSpoljni(p, korak) {
    if (!KORACI_S.some(([k]) => k === korak)) korak = "delovi";
    if (ujednaciDezene(p, (await dezeni()).dezeni)) { dodeliRazlike(p); await projekti.sacuvaj(p); }   // stariji projekti: isti dezen pod dva naziva
    if (p.oblogeZida && !p.zakljucano && p.oblogeZida.potpis !== potpisObloge(p)) try { await obnoviOblogu(p); await projekti.sacuvaj(p); } catch (e) { console.error(e); }   // promenjene mere prostora: obloga se ponovo računa
    postaviPodnaslov(p); const trakaPromene = await pratiMerenje(p).catch(e => { console.error(e); return null; });
    const nav = metarKoraka(KORACI_S, korak, k => `#/p/${p.id}/${k}`);
    const sacuvaj = () => projekti.sacuvaj(p);
    let telo;
    if (korak === "podaci") telo = korakPodaci(p);
    else if (korak === "slike") telo = h("div", {}, trakaMerenja(p), slikeProstora(p, await slike.zaProjekat(p.id)));
    else if (korak === "mere") telo = p.tvset && !jeSamoObloga(p) ? h("div", {}, karticaMeraTv(p, () => prikazi()), mereProstoraSpoljnog(p)) : mereProstoraSpoljnog(p);   // TV set: širina zida i veličina TV-a, pa zidovi prostora
    else if (korak === "raspored" || korak === "dezeni") { telo = await korakDezeniSpoljni(p, korak); if (p.tvset && !jeSamoObloga(p) && korak === "raspored") telo.insertBefore(await karticaElemenataTv(p), telo.children[1] || null); const pm = korak === "raspored" && karticaPoMerenju(p); if (pm) telo.append(pm); if (korak === "raspored") telo.append(...bez(karticaKosihL(kosiDrugo(p), "Elementi"), karticaOtvoraDrugo(p))); }   // TV set: elementi na zidu posle alata
    else if (korak === "delovi") {
        const delovi = p.delovi || [], mat = [...new Set(delovi.map(d => d.materijal || "(bez materijala)"))], sp = spojeniPregled(delovi);
        telo = h("div", {}, await karticaSkice(p),
            h("p", { class: "opis" }, `Izvor: ${p.izvor || "–"} · ${delovi.length} vrsta delova, ${delovi.reduce((a, d) => a + d.kol, 0)} komada. Ovde je sve za okov: pravila prepoznavanja, artikli, količine i cene.`),
            sp.komada ? h("p", { class: "opis upozorenje" }, `🔗 Spojeni delovi 36 mm: ${sp.komada} kom – svaki se pravi od 2 iverice po 18 mm (u krojnoj listi ${sp.komada * 2} kom, napomena „SPOJITI“). Kant ABS 2/42 u dezenu iverice: ${String(sp.kantM).replace(".", ",")} m.`) : null,
            await karticaOkovaSpoljnog(p),
            h("section", { class: "karta" }, h("h2", {}, "🔩 Okov projekta – artikli, količine i cene"), karticaOkova(p, p.ceneOpcije = opcijeCene(p), () => sacuvaj())),
            h("p", { class: "sitno" }, "📋 Delovi i trake na svakoj ploči: korak „4. Raspored“; dezeni: korak „5. Dezeni“."));
    } else {
        const r = await obracunSpoljnog(p), m = materijal(p, await dezeni()), co = p.ceneOpcije = opcijeCene(p);
        const prer = () => { sacuvaj(); prikazi(); };
        const broj = (naslov, kljuc) => h("label", { class: "polje" }, naslov, h("input", { type: "number", inputmode: "numeric", value: co[kljuc] ?? "", onchange: e => { co[kljuc] = e.target.value === "" ? null : Number(e.target.value); if (kljuc === "km") co.kmRucno = e.target.value !== ""; if (kljuc === "procenat") co.procenatRucno = true; prer(); } }));
        const alat = (ik, t, fn) => h("button", { onclick: fn }, h("span", {}, ik), h("span", {}, t));
        p.poslednjiObracun = { ukupno: Math.round(r.ukupno), raspon: r.raspon, datum: new Date().toISOString() }; sacuvaj();
        telo = h("div", {},
            h("div", { class: "ukupno" }, h("span", { class: "sitno" }, "Orijentaciona cena"), h("b", { "data-cena": p.id }, din(r.ukupno)), h("span", { class: "sitno", "data-cena-eur": p.id }, r.kurs ? `≈ ${eur(r.ukupno / r.kurs)} · ${nazivKursa()} ${String(r.kurs).replace(".", ",")}` : ""), h("span", { class: "sitno za-kupca", "data-cena-kupac": p.id }, tekstZaKupca(r))),
            r.nemaCene.length ? h("p", { class: "opis upozorenje" }, "Bez cene: " + r.nemaCene.join(", ") + " (dezen nije prepoznat po šifri ili artikla nema u cenovniku).") : null,
            dugmeSacuvaj(p),
            h("div", { class: "alati" },
                alat("🔩", "Okov", () => { let izm = false; const l = otvoriList("🔩 Okov projekta", karticaOkova(p, co, () => { izm = true; return sacuvaj(); })); l.zatvori = () => { if (izm) prikazi(); }; }),
                alat("🧮", "Obračun", () => {
                    // list ostaje otvoren: posle svake izmene se samo on preračuna (ekran se osveži na „✓ Gotovo“)
                    const el = h("div"), uzivoP = h("p", { class: "opis" }, tekstPrevoza(co)), brojO = (naslov, k) => h("label", { class: "polje" }, naslov, h("input", { type: "number", inputmode: "numeric", min: "0", value: co[k] ?? "",
                        oninput: e => { if (!["km", "sprat", "spratCena"].includes(k)) return; co[k] = e.target.value === "" ? null : Number(e.target.value); uzivoP.textContent = tekstPrevoza(co); },
                        onchange: e => { co[k] = e.target.value === "" ? null : Number(e.target.value); if (k === "km") co.kmRucno = e.target.value !== ""; sacuvaj(); crtaj(); } }));
                    const pomoc = p.kupacId ? pomocPrevozaStavke(p, co, () => { sacuvaj(); crtaj(); }) : h("details", { class: "detalji" }, h("summary", {}, "🛣 Prevoz (km, spratovi) i ostale naplate"),   // stavka kupca: prevoz zajednički (izbor A)
                        h("div", { class: "dve" }, brojO("Kilometara (u jednom pravcu)", "km"), brojO("Spratova bez lifta", "sprat"), brojO("Cena po spratu (din)", "spratCena"), brojO("Ostale naplate (din)", "dodatno")), uzivoP);
                    const crtaj = async () => { const r2 = await obracunSpoljnog(p); el.replaceChildren(karticaObracuna(r2, co, () => { sacuvaj(); crtaj(); }, { prevoz: pomoc }, avansStavke(p, r2))); };
                    const l = otvoriList("🧮 Obračun", el); l.zatvori = prikazi; crtaj(); }),
                alat("🖨", "Štampa", () => otvoriList("🖨 Štampa i PDF", karticaStampe(p, m, () => null))),
                alat("🔗", "Link za investitora", () => otvoriLinkInvestitora(p)),
                alat("💾", "Projekat", () => otvoriList("💾 Projekat", ...karticaProjektaSpoljnog(p)))));
    }
    if (["raspored", "dezeni", "ponuda"].includes(korak)) { const sk = await karticaSkice(p); if (sk) telo.prepend(sk); }   // skica levo u koracima Raspored, Dezeni i Ponuda (Okov je ima u sebi)
    telo.classList.add("ekran-telo"); telo.dataset.korak = "spoljni";
    ekran.replaceChildren(nav, ...bez(bannerZakljucan(p), trakaPromene), ...bez(dugmadSketchup(p)), telo, h("div", { class: "dno-omot" }, h("div", { class: "donji-red" }, h("a", { class: "dugme", href: nazadNaKupca(p) }, p.kupacId ? "‹ Kupac" : "‹ Projekti"),
        korak !== "ponuda" ? h("a", { class: "dugme glavno", href: `#/p/${p.id}/${KORACI_S[KORACI_S.findIndex(([k]) => k === korak) + 1][0]}` }, "Dalje ›") : h("span"))));
}
// ===== Garderober (stavka kupca): mere, korpusi, dezeni, ponuda =====
const KORACI_G = [["podaci", "1. Projekat"], ["slike", "2. Slike"], ["mere", "3. Mere prostora"], ["korpusi", "4. Raspored"], ["dezeni", "5. Dezeni"], ["okov", "6. Okov"], ["ponuda", "7. Ponuda"]];   // isti koraci kao kuhinja (pravilo korisnika 21.12.); ključ „korpusi“ ostaje zbog starih linkova
function materijalGarderobera(p, baza) {
    const w908 = baza.dezeni.find(d => d.s === "W908 SM" && d.m === "F"), hdf = baza.dezeni.find(d => d.m === "H" && d.s === "101");
    const s = p.dezeni && p.dezeni.front, front = (s && baza.dezeni.find(d => d.s === s.s && d.m === s.m)) || { ...w908, privremen: true };
    return { korpus: w908, hdf, front, kantKorpusa: (p.dezeni || {}).kantKorpusa === "front" ? front : w908, privremeno: !s, ...oblogaMat(p, baza, front) };
}
async function podaciGarderobera(p, zaKupca = false) {
    const baza = await dezeni(), m = materijalGarderobera(p, baza);
    const plan = planGarderobera(p.garderober || OPCIJE_GARDEROBERA, p.visina || 260);
    const model = primeniKantIzmene(modelGarderobera(plan, m, obracunIzPodesavanja().kant || {}), p.kantIzmene);   // kant promenjen po ploči (✎ Trake u Dezenima)
    const r = obracunGarderobera(plan, model, m, await ceneOkova(), { ...opcijeCene(p), ...obracunIzPodesavanja(), zaKupca, rucice: (p.garderober || {}).rucice !== false });
    return { plan, model, m, r };
}
async function ekranGarderober(p, korak) {
    const trakaPromene = await pratiMerenje(p).catch(e => { console.error(e); return null; });
    if (!KORACI_G.some(([k]) => k === korak)) korak = "podaci";
    if (korak !== "podaci" && !p.visina) { korak = "podaci"; history.replaceState(null, "", `#/p/${p.id}/podaci`); }
    p.garderober = { ...JSON.parse(JSON.stringify(OPCIJE_GARDEROBERA)), ...(p.garderober || {}) };
    const g = p.garderober; postaviPodnaslov(p);
    const sacuvaj = () => projekti.sacuvaj(p);
    const osvezi = () => { sacuvaj().then(() => prikazi()); };
    const i = KORACI_G.findIndex(([k]) => k === korak);
    const nav = metarKoraka(KORACI_G, korak, k => `#/p/${p.id}/${k}`, j => j === 0 || !!p.visina);
    const cip = (naslov, obj, kljuc, opcije, posle) => h("div", { class: "deko-red" }, h("span", { class: "sitno" }, naslov),
        ...opcije.map(([v, t]) => h("button", { class: "cip" + (String(obj[kljuc]) === String(v) ? " aktivan" : ""), onclick: () => { obj[kljuc] = v; if (posle) posle(); osvezi(); } }, ilu({ gornji: "gornjiKorpus", rucice: "gRucice" }[kljuc] || kljuc, v), t)));
    const mmPolje = (naslov, obj, kljuc, attrs = {}) => saIlu(h("label", { class: "polje jedinica" }, naslov, h("input", { type: "number", inputmode: "numeric", value: obj[kljuc] ? Math.round(obj[kljuc] * 10) : "", ...attrs,
        onchange: e => { const v = Number(e.target.value); obj[kljuc] = v > 0 ? v / 10 : null; osvezi(); } }), h("span", {}, "mm")), iluMesto(kljuc, obj[kljuc], { oblik: obj.oblik === "L" ? "L" : "ravna" }));
    const strukturno = () => { g.korpusi = {}; g.broj = {}; g.krila = {}; };   // promena prostora: korpusi se ponovo raspoređuju
    let telo;
    if (korak === "podaci") telo = h("div", {}, korakPodaci(p), trakaMerenja(p));   // visina prostora može odmah iz merenja
    else if (korak === "slike") telo = h("div", {}, trakaMerenja(p), slikeProstora(p, await slike.zaProjekat(p.id), "garderober"));
    else if (korak === "okov") telo = h("div", {}, h("section", { class: "karta" }, h("h2", {}, "🔩 Okov garderobera – artikli, količine i cene"), karticaOkova(p, p.ceneOpcije = opcijeCene(p), () => projekti.sacuvaj(p))));
    else {
        const d = await podaciGarderobera(p), plan = d.plan;
        const crtez = (saVratima) => h("div", { class: "crtez-omot" }, crtajGarderober(plan, d.model, { saVratima, dezen: d.m.privremeno ? null : d.m.front }));
        if (korak === "mere") {
            telo = h("div", {}, ...bez(trakaMerenja(p), karticaPoMerenju(p)),
                h("section", { class: "karta" }, h("h2", {}, "Prostor"),
                    p.merenje ? h("p", { class: "opis" }, `Iz merenja: ${g.oblik === "L" ? `L (ugaoni), levi zid ${Math.round(g.duzina * 10)} mm, čeoni zid ${Math.round(g.duzina2 * 10)} mm` : `prav, širina ${Math.round(g.duzina * 10)} mm`}, visina ${Math.round(p.visina * 10)} mm.`) : cip("Oblik", g, "oblik", [["prav", "Prav (jedan zid)"], ["L", "L (ugaoni)"]], strukturno),
                    p.merenje ? null : h("div", { class: "dve" }, mmPolje(g.oblik === "L" ? "Dužina levog zida" : "Širina prostora", g, "duzina", { min: "600", max: "8000" }),
                        g.oblik === "L" ? mmPolje("Dužina čeonog zida", g, "duzina2", { min: "600", max: "8000" }) : null),
                    cip("Dubina korpusa", g, "dubina", [[60, "600 mm"], [58, "580 mm"]]),
                    cip("Leva strana", g, "levo", [["zid", "uz zid (lajsna)"], ["vidna", "vidna (maska)"]]),
                    cip("Desna strana", g, "desno", [["zid", "uz zid (lajsna)"], ["vidna", "vidna (maska)"]]),
                    g.oblik === "L" && g.vrata !== "klizna" ? cip("Ugao", g, "ugao", [["slepi", "slepi korpus"], ["L", "L korpus 1000×1000"]], strukturno) : null,
                    cip("Gornji korpus 500 mm", g, "gornji", [[true, "da"], [false, "ne"]]),
                    h("h3", { class: "pitanje-naslov" }, "Vrata garderobera"),
                    cip("Vrata", g, "vrata", [["obicna", "obična (šarke)"], ["klizna", "klizna"]], () => { g.krila = {}; }),
                    g.vrata !== "klizna" && g.gornji ? cip("Vrata iz jednog ili dva dela", g, "jednaVrata", [[true, "jedan deo (preko gornjeg i donjeg)"], [false, "dva dela (gornji 500 + donji)"]]) : null,
                    cip("Otvaranje vrata", g, "rucice", [[true, "ručice"], [false, "push (bez ručica)"]]),
                    h("p", { class: "opis" }, `Visina garderobera ${Math.round(plan.H * 10)} mm (prostor − 10). Korpus: dubina ${Math.round(plan.Dub * 10)} mm${plan.klizni ? " + 80 mm za mehanizam" : ", vrata ispred (+20 mm)"}${plan.mesano ? `; korpusi sa kliznim vratima su ${G.kliznoPlice * 10} mm plići (svi frontovi u istoj ravni)` : ""}; cokla 100 mm. Vrata možete menjati i po korpusu (korak Raspored).`)),
                (() => {   // 🧱 Prostor (21.12.): stub, prozor, vrata, struja i radijator na zidovima garderobera; upozorenje ako su iza korpusa
                    if (p.merenje) return zidoviMerenja(p); let sek; const crtajS = () => {
                    const mp = g.prostor || (g.prostor = {}); Object.assign(mp, { visina: p.visina, duzina: g.duzina, duzina2: g.duzina2, bezVisina: true, led: "nema" });
                    const zz = g.oblik === "L" ? [["A", "Levi zid", g.duzina], ["B", "Čeoni zid", g.duzina2]] : [["A", "Zid", g.duzina]];
                    const iza = elementiProstora(mp).filter(e => ["stub", "prozor", "vrata", "radijator"].includes(e.tip));
                    const nov = h("section", { class: "karta" }, h("h2", {}, "🧱 Zidovi prostora"),
                        h("p", { class: "opis" }, "Stub, prozor, vrata, struja i radijator na zidu – vide se na crtežu, pa znate šta garderober mora da zaobiđe."),
                        urediProstor(mp, zz, izm => { if (izm) sacuvaj(); crtajS(); }, ["stub", "prozor", "vrata", "struja", "radijator"]),
                        ...iza.map(e => h("p", { class: "upozorenje" }, `⚠ ${e.naziv} (od ${Math.round((Number(e.od.get()) || 0) * 10)} mm${e.sirina ? ", " + Math.round(e.sirina * 10) + " mm" : ""}) je na zidu gde ide garderober – korpus tu skratite, suzite ili podelite (u koraku Raspored).`)));
                    if (sek) sek.replaceWith(nov); sek = nov; return nov; };   // izmena osvežava samo ovaj deo (strana ne skače na vrh)
                    return crtajS();
                })(),
                h("section", { class: "karta" }, h("div", { class: "cipovi" }, dugmeVrata(prikazi)), crtez(!PREGLED.bezVrata)));
        } else if (korak === "korpusi") {
            const tv = h("div");
            const listaZida = z => {
                const zad = g.korpusi[z.kljuc] || (g.korpusi[z.kljuc] = []);
                const k0 = i2 => zad[i2] || (zad[i2] = {});
                const broj = z.korpusi.filter(k => !k.slepi).length;
                return h("section", { class: "karta" }, h("h2", {}, `${z.naziv} · ${Math.round(z.duzina * 10)} mm`),
                    h("div", { class: "deko-red" }, h("span", { class: "sitno" }, "Broj korpusa"),
                        h("button", { class: "cip", onclick: () => { g.broj[z.kljuc] = Math.max(1, broj - 1); zad.length = Math.min(zad.length, broj - 1); osvezi(); } }, "−"),
                        h("b", {}, String(broj)), h("button", { class: "cip", onclick: () => { g.broj[z.kljuc] = broj + 1; osvezi(); } }, "+"),
                        g.broj[z.kljuc] ? h("button", { class: "cip", onclick: () => { delete g.broj[z.kljuc]; osvezi(); } }, "↺ auto") : null),
                    z.klizna ? h("div", { class: "deko-red" }, h("span", { class: "sitno" }, `Klizna krila (ispuna ${Math.round(z.klizna.sirina * 10)} mm)`),
                        h("button", { class: "cip", onclick: () => { g.krila[z.kljuc] = Math.max(1, z.klizna.n - 1); osvezi(); } }, "−"), h("b", {}, String(z.klizna.n)),
                        h("button", { class: "cip", onclick: () => { g.krila[z.kljuc] = z.klizna.n + 1; osvezi(); } }, "+"),
                        g.krila[z.kljuc] ? h("button", { class: "cip", onclick: () => { delete g.krila[z.kljuc]; osvezi(); } }, "↺ auto") : null,
                        h("label", { class: "polje jedinica", style: "margin:0;max-width:150px" }, "Preklop krila", h("input", { type: "number", inputmode: "numeric", min: 0, max: 100, step: 1, value: Math.round(z.klizna.preklop * 10),
                            onchange: ev => { const v = Number(ev.target.value); if (v >= 0 && v <= 100) { g.preklop = v; osvezi(); } else ev.target.value = Math.round(z.klizna.preklop * 10); } }), h("span", {}, "mm"))) : null,
                    z.klizna && z.klizna.upozorenje ? h("p", { class: "upozorenje" }, "⚠ " + z.klizna.upozorenje) : null,
                    ...(z.segmenti || []).flatMap(s => [h("div", { class: "deko-red" }, h("span", { class: "sitno" }, `Klizna krila, korpus ${s.prvi + 1}${s.poslednji > s.prvi ? "–" + (s.poslednji + 1) : ""} (ispuna ${Math.round(s.sirina * 10)} mm)`),
                        h("button", { class: "cip", onclick: () => { g.krila[s.kljucKrila] = Math.max(1, s.n - 1); osvezi(); } }, "−"), h("b", {}, String(s.n)),
                        h("button", { class: "cip", onclick: () => { g.krila[s.kljucKrila] = s.n + 1; osvezi(); } }, "+"),
                        g.krila[s.kljucKrila] ? h("button", { class: "cip", onclick: () => { delete g.krila[s.kljucKrila]; osvezi(); } }, "↺ auto") : null),
                        s.upozorenje ? h("p", { class: "upozorenje" }, "⚠ " + s.upozorenje) : null]),
                    ...z.korpusi.map((k, j) => k.slepi ? h("p", { class: "sitno" }, `Slepi ugaoni korpus ${Math.round(k.sirina * 10)} mm (police; slepi deo ${Math.round(k.slepo * 10)} mm iza drugog zida)`) : h("div", { class: "karta", style: "padding:8px;margin:6px 0" },
                        h("div", { class: "red", style: "align-items:center;flex-wrap:wrap;gap:6px" }, h("b", {}, `${j + 1}.`),
                            h("select", { onchange: e => { k0(j).vrsta = e.target.value; osvezi(); } }, ...VRSTE_KORPUSA.map(([v, t]) => h("option", { value: v, selected: k.vrsta === v }, t))),
                            h("label", { class: "polje jedinica", style: "margin:0;max-width:170px" }, h("input", { type: "number", inputmode: "numeric", placeholder: String(Math.round(k.sirina * 10)), value: k.rucnaSirina ? Math.round(k.sirina * 10) : "",
                                onchange: e => { const v = Number(e.target.value); k0(j).sirina = v >= 200 ? v / 10 : null; osvezi(); } }), h("span", {}, "mm"))),
                        h("div", { class: "deko-red" }, h("span", { class: "sitno" }, "Vrata"), ...[["obicna", "obična (šarke)"], ["klizna", "klizna"]].map(([v, t]) => h("button", { class: "cip" + (k.vrata === v ? " aktivan" : ""), onclick: () => {
                            if (v === (g.vrata === "klizna" ? "klizna" : "obicna")) delete k0(j).vrata; else k0(j).vrata = v; osvezi(); } }, t)),
                            k.klizna ? h("span", { class: "sitno" }, ` · korpus ${G.kliznoPlice * 10} mm plići`) : null),
                        /fioke/.test(k.vrsta) ? h("div", { class: "deko-red" }, h("span", { class: "sitno" }, "Fioka (sve jednake)"), ...[2, 3, 4, 5, 6].map(n => h("button", { class: "cip" + (k.fioke === n ? " aktivan" : ""), onclick: () => { k0(j).fioke = n; osvezi(); } }, String(n)))) : null,
                        k.vrsta === "tv" || k.vrata === "klizna" ? null : h("div", { class: "deko-red" }, h("span", { class: "sitno" }, "Vidljive fioke ispod vrata"), ...[0, 1, 2, 3, 4].map(n => h("button", { class: "cip" + (k.vidljive === n ? " aktivan" : ""), onclick: () => { if (n) k0(j).vidljive = n; else delete k0(j).vidljive; osvezi(); } }, n ? String(n) : "ne"))),
                        k.vidljive ? h("div", { class: "dve" }, mmPolje("Visina fronta fioke", k0(j), "vidVis", { placeholder: String(G.fiokaFront * 10) })) : null,
                        k.vidNeStaje ? h("p", { class: "upozorenje" }, "⚠ Toliko vidljivih fioka ne staje: iznad njih mora ostati korpus od bar 400 mm.") : null,
                        k.vrsta === "sipka-fioke" ? h("div", { class: "deko-red" }, h("span", { class: "sitno" }, "Šipka iznad"), ...[[true, "da"], [false, "ne (police)"]].map(([v, t]) => h("button", { class: "cip" + (k.sipka === v ? " aktivan" : ""), onclick: () => { k0(j).sipka = v; osvezi(); } }, t))) : null,
                        k.vrsta === "tv" ? h("div", { class: "dve" }, mmPolje("Donji korpus (visina)", k0(j), "tvDonja", { placeholder: String(G.tvDonja * 10) }), mmPolje("Otvor za TV (visina)", k0(j), "tvOtvor", { placeholder: String(G.tvOtvor * 10) })) : null)));
            };
            void tv;
            const saVratima = !!ekranGarderober.vrata;
            // klik na korpus u nacrtu spreda: pravac dezena fronta i korpusa (dezen je jedan – izabran u koraku Dezeni)
            const izb = ekranGarderober.izabran, [izZ, izI] = izb ? izb.split(":") : [], izK = izb && plan.zidovi.find(z => z.kljuc === izZ)?.korpusi.find(k => String(k.i) === izI && !k.slepi);
            const editorPravca = () => {
                if (!izK) return h("p", { class: "uputstvo-crteza" }, "👆 Dodirnite korpus u nacrtu da promenite pravac dezena");
                const kk = (g.korpusi[izZ] || (g.korpusi[izZ] = []))[izK.i] || (g.korpusi[izZ][izK.i] = {});
                const cipP = (pol, val, t, d) => h("button", { class: "cip" + ((kk[pol] || "v") === val ? " aktivan" : ""), onclick: () => {
                    if (!imaPravacD(d)) { poruka(`${d.s} je uni boja (Grain 0) – nema dezen, pa pravac nema efekta na krojnu listu.`); return; }
                    if (val === "v") delete kk[pol]; else kk[pol] = val; osvezi(); } }, t);
                return h("div", { class: "editor-izgled" }, h("b", {}, `Korpus ${izK.i + 1} · ${Math.round(izK.sirina * 10)} mm`),
                    h("div", { class: "cipovi" }, h("span", { class: "sitno" }, `Pravac dezena frontova (${d.m.front.s}):`), ...(imaPravacD(d.m.front) ? [cipP("pravacLica", "v", "↕ vertikalno", d.m.front), cipP("pravacLica", "h", "↔ horizontalno", d.m.front)] : [h("span", { class: "sitno" }, "uni boja – nema pravac")])),
                    h("div", { class: "cipovi" }, h("span", { class: "sitno" }, `Pravac dezena korpusa (${d.m.korpus.s}):`), cipP("pravacKorpusa", "v", "↕ vertikalno", d.m.korpus), cipP("pravacKorpusa", "h", "↔ horizontalno", d.m.korpus)),
                    h("button", { onclick: () => { ekranGarderober.izabran = null; prikazi(); } }, "✓ Gotovo"));
            };
            const crtezKlik = h("div", { class: "crtez-omot" }, crtajGarderober(plan, d.model, { saVratima, dezen: d.m.privremeno ? null : d.m.front, izabran: izb, naKlik: (z, i) => { ekranGarderober.izabran = izb === z + ":" + i ? null : z + ":" + i; prikazi(); } }));
            telo = h("div", {},
                h("section", { class: "karta" }, h("div", { class: "cipovi" }, h("button", { class: "cip" + (saVratima ? " aktivan" : ""), onclick: () => { ekranGarderober.vrata = !saVratima; prikazi(); } }, saVratima ? "🚪 sa frontovima" : "🚪 bez frontova (unutrašnjost)"), dugmeKupac(() => kupacModela(d.model, { projekat: p, plan, m: d.m, naziv: p.naziv || "Garderober", visina: p.visina }))), crtezKlik, editorPravca()),
                ...plan.zidovi.map(listaZida),
                h("p", { class: "opis" }, "Širina prazno = jednaka podela prostora (400–800 mm). Police 350–400 mm, uvučene 10 mm; korpus za police širi od 600 mm dobija srednju vertikalu. Šipka 50 mm ispod plafona, prostor za vešanje 1300 mm."));
        } else if (korak === "dezeni") {
            const baza = await dezeni(), svi = baza.dezeni.filter(x => x.m === "F" && x.img);
            let trazi = "";
            const mreza = h("div");
            const izabrani = d.m.front;
            const crtajMrezu = () => {
                const t = trazi.toLowerCase(), lista = svi.filter(x => !t || (x.s + " " + x.n).toLowerCase().includes(t)).slice(0, 400);
                mreza.replaceChildren(stranice(lista, SIROKO.matches ? 12 : 6, x => h("button", { class: "dezen" + (izabrani && x.s === izabrani.s ? " izabran" : ""), onclick: () => { p.dezeni = { ...(p.dezeni || {}), front: { s: x.s, m: x.m } }; osvezi(); poruka("Izabrano: " + x.s); } },
                    h("img", { src: x.img, alt: x.n, loading: "lazy" }), h("div", { class: "tekst" }, h("b", {}, x.s), x.n.replace(/^(Univer|Iverica|MDF|Lakirana iverica( ps)?)\s*\d*(,\d)?\s*mm\s*/i, ""), cenaDezena(x))), "dezeni"));
            };
            crtajMrezu();
            const skicaG = h("div", { class: "crtez skica-kontejner skica-garderober" }, pregledKorpusa(d.model.elementi.flatMap(e => e.delovi)));   // skica za isticanje ploča iz liste
            telo = h("div", {},
                h("section", { class: "karta" }, h("h2", {}, "Dezen frontova, maski i lajsni"),
                    h("div", { class: "izbor-rez" }, h("img", { src: d.m.front.img || "ikone/logo.png", alt: "" }), h("div", {}, h("b", {}, d.m.privremeno ? "nije izabrano (privremeno W908)" : d.m.front.s), h("span", { class: "sitno" }, d.m.front.n))),
                    cip("Kant korpusa (PVC 0,5)", Object.assign(p.dezeni || (p.dezeni = {}), { kantKorpusa: (p.dezeni || {}).kantKorpusa || "w908" }), "kantKorpusa", [["w908", "W908"], ["front", "u dezenu fronta"]]),
                    h("p", { class: "sitno" }, "Korpus je W908 bela 18 mm, leđa lesonit. Kant samo na vidnim ivicama; frontovi ABS 2 mm u krug; cokla i lajsne po dužini."),
                    h("input", { type: "search", placeholder: "Traži šifru ili naziv (npr. K545, hrast)", oninput: e => { trazi = e.target.value.trim(); crtajMrezu(); } })),
                mreza,
                skicaG,
                listaPlocaModela(d.model, { svi: baza.dezeni, kupac: () => kupacModela(d.model, { projekat: p, plan, m: d.m, naziv: p.naziv || "Garderober", visina: p.visina }), izmene: p.kantIzmene || {}, naSkici: x => plocaModelaNaCrtezu(skicaG, x, d.model),
                    izmeni: async (kl, v) => { p.kantIzmene = p.kantIzmene || {}; if (v) p.kantIzmene[kl] = v; else delete p.kantIzmene[kl]; await projekti.sacuvaj(p); if (!v) osvezi(); } }));
        } else {
            const co = p.ceneOpcije = opcijeCene(p), r = d.r;
            const alat = (ik, t, fn) => h("button", { onclick: fn }, h("span", {}, ik), h("span", {}, t));
            p.poslednjiObracun = { ukupno: Math.round(r.ukupno), raspon: r.raspon, datum: new Date().toISOString() }; sacuvaj();
            telo = h("div", {},
                h("div", { class: "ukupno" }, h("span", { class: "sitno" }, "Orijentaciona cena (bez prevoza – prevoz je kod kupca)"), h("b", { "data-cena": p.id }, din(r.ukupno)), h("span", { class: "sitno", "data-cena-eur": p.id }, r.kurs ? `≈ ${eur(r.ukupno / r.kurs)} · ${nazivKursa()} ${String(r.kurs).replace(".", ",")}` : ""), h("span", { class: "sitno za-kupca", "data-cena-kupac": p.id }, tekstZaKupca(r))),
                d.m.privremeno ? h("p", { class: "opis upozorenje" }, "Dezen frontova nije izabran – cena je sa W908 (korak 4).") : null,
                r.nemaCene.length ? h("p", { class: "opis upozorenje" }, "Bez cene u cenovniku: " + r.nemaCene.join(", ")) : null,
                h("section", { class: "karta" }, h("div", { class: "cipovi" }, dugmeVrata(prikazi)), crtez(!PREGLED.bezVrata)),
                dugmeSacuvaj(p),
                h("div", { class: "alati" },
                    alat("🔩", "Okov", () => { let izm = false; const l = otvoriList("🔩 Okov projekta", karticaOkova(p, co, () => { izm = true; return sacuvaj(); })); l.zatvori = () => { if (izm) prikazi(); }; }),
                    alat("🧮", "Obračun", () => {
                        const el = h("div");
                        const crtaj = async () => { const r2 = (await podaciGarderobera(p)).r; el.replaceChildren(karticaObracuna(r2, co, () => { sacuvaj(); crtaj(); }, { prevoz: pomocPrevozaStavke(p, co, () => { sacuvaj(); crtaj(); }) }, avansStavke(p, r2))); };   // prevoz i u garderoberu (21.12.)
                        const l = otvoriList("🧮 Obračun", el); l.zatvori = prikazi; crtaj(); }),
                    alat("🧊", "Elementi 3D", () => otvoriElemente3d(p)),
                    alat("🖨", "Štampa", () => otvoriList("🖨 Štampa i PDF", karticaStampe(p, d.m, () => null))),
                    alat("🔗", "Link za investitora", () => otvoriLinkInvestitora(p))),
                h("section", { class: "karta" },
                    h("button", { onclick: () => izveziFajl(p) }, "💾 Sačuvaj projekat (.mist – za SketchUp i drugi uređaj)"),
                    h("button", { onclick: () => izveziKrojnu(p) }, "📐 Krojna lista sa kantovima (CSV)"),
                    window.sketchup ? h("button", { class: "glavno", onclick: async () => { const pk = await paketProjekta(p, { saSlikama: false }); if (!pk.model) { poruka("Model nije napravljen."); return; } const odobren = await odobriZaSketchup(p, pk); if (!odobren) return; cekajAnker(p); window.sketchup.uvezi(JSON.stringify(odobren)); poruka("Poslato u SketchUp."); } }, "📐 Nacrtaj u SketchUp-u") : null,
                    h("button", { onclick: async e => { e.target.disabled = true; try { await naGithub(p); } catch (er) { poruka("GitHub: " + er.message); } e.target.disabled = false; } }, "☁ Pošalji na GitHub (SketchUp i drugi uređaji)")),
                ...(r.napomeneIzrade.length ? [h("section", { class: "karta" }, h("h2", {}, "Napomene za izradu"), ...r.napomeneIzrade.map(t => h("p", { class: "sitno" }, "• " + t)))] : []));
        }
    }
    // isti izgled i funkcije kao projekat iz SketchUp-a (pravilo korisnika 21.12.): levo 3D skica (ili nacrt), desno alati, greške i ploče po dezenu sa ✎ 🎨 🗑, oba dugmeta za SketchUp
    if (["korpusi", "dezeni", "okov", "ponuda"].includes(korak) && p.visina) try {
        const v = await kuhinjaKaoSpoljni(p), alatG = (ik, t, fn) => h("button", { onclick: fn }, h("span", {}, ik), h("span", {}, t));
        const alatiG = h("div", { class: "alati" }, alatG("🧊", "Elementi 3D", () => otvoriElemente3d(p)), ...dugmadSuKuhinje(p)); v.__kuhinja.alati = alatiG;
        const cr = telo.querySelector(":scope > section .crtez-omot"), nacrt = (korak === "korpusi" || korak === "ponuda") && cr ? cr.closest("section") : null;   // nacrt (klik na korpus, frontovi) ide na dugme „✏ Nacrt“
        if (nacrt) nacrt.remove();
        const ost = [...telo.children].filter(c => !(c.classList.contains("skica-garderober") || c.classList.contains("ploce-modela")));   // stara skica i lista ploča: zamenjene istim kao kod SketchUp projekta
        const desno = korak === "korpusi" ? await korakDezeniSpoljni(v, "raspored") : korak === "dezeni" ? await korakDezeniSpoljni(v, "dezeni") : null;
        const dd = desno ? [...desno.children].filter(c => c !== alatiG) : [];
        telo.replaceChildren(levoKuhinjeKarta(v, nacrt, korak === "korpusi"), ...(korak === "korpusi" ? [alatiG, ...bez(karticaPoMerenju(p), karticaKosihL(kosiDrugo(p), "Korpusi"), karticaOtvoraDrugo(p))] : []), ...ost, ...dd);
        telo.kaoSpoljni = true;
    } catch (e) { console.error(e); }
    telo.classList.add("ekran-telo"); telo.dataset.korak = telo.kaoSpoljni ? "spoljni" : "garderober-" + korak;
    const napraviDalje = () => h("div", { class: "dno-omot" }, h("div", { class: "donji-red" },
        i > 0 ? h("a", { class: "dugme", href: `#/p/${p.id}/${KORACI_G[i - 1][0]}` }, "‹ Nazad") : h("a", { class: "dugme", href: nazadNaKupca(p) }, p.kupacId ? "‹ Kupac" : "‹ Projekti"),
        i < KORACI_G.length - 1 ? (p.visina ? h("a", { class: "dugme glavno", href: `#/p/${p.id}/${KORACI_G[i + 1][0]}` }, "Dalje ›") : h("span", { class: "sitno dalje-uputstvo" }, "Upišite naziv i visinu prostora.")) : h("a", { class: "dugme", href: nazadNaKupca(p) }, "✓ Kupac")));
    let dalje = napraviDalje();
    // korak 1: „Dalje ›“ se pojavi čim je upisana visina (bez ponovnog crtanja ekrana)
    osveziKorake = async () => { if (location.hash.split("/")[2] !== p.id) return; const nd = napraviDalje(); dalje.replaceWith(nd); dalje = nd; if (podnaslov) podnaslov.textContent = naslovStavke(p); };
    ekran.replaceChildren(nav, ...bez(bannerZakljucan(p), trakaPromene), ...bez(dugmadSketchup(p)), telo, dalje);
}
// ===== 🧮 Obračun (po principu obračuna naplate): Finansije 1–8 i Obračun sa zaradom =====
// Polja 1 (pločasti), 2 (okov) i 8 (prevoz) su automatska dok se ne prepravi iznos (↺ vraća automatski); izmene važe za ceo projekat – ponuda, Štampa (svi PDF-ovi), SketchUp.
// pločasti materijali po dezenima: m² i cena svakog dezena, ispod njegove trake (dužina i cena); „za naplatu“ = sa zaradom iz obračuna
function poDezenimaObracun(r) {
    const st = r.stavke || [], kz = 1 + (Number(r.procenat) || 0) / 100, n0 = v => Math.round(v || 0).toLocaleString("sr-RS"), kol = v => (Math.round(v * 100) / 100).toLocaleString("sr-RS");
    const grupe = new Map(), ostale = [];
    for (const s of st) if (s.grupa === "Ploče" || s.grupa === "Radna ploča") { const k = s.sifra || s.naziv; if (!grupe.has(k)) grupe.set(k, { sifra: s.sifra || "", ploce: [], trake: [] }); grupe.get(k).ploce.push(s); }
    for (const s of st) if (s.grupa === "Kant") { const g = (s.sifra && [...grupe.values()].find(g => g.sifra === s.sifra)) || [...grupe.values()].filter(g => g.sifra && kantUDezenu(s.naziv, g.sifra)).sort((a, b) => b.sifra.length - a.sifra.length)[0]; (g ? g.trake : ostale).push(s); }
    if (!grupe.size && !ostale.length) return null;
    const zb = a => a.reduce((x, s) => x + s.iznos, 0);
    const linija = (s, klasa) => h("div", { class: "pd-red " + klasa }, h("span", {}, s.naziv, h("small", {}, ` ${kol(s.kol)} ${s.jed}`)), h("span", { class: "pd-iznos pd-cena" }, `${n0(s.cena)} Din/${s.jed}`), h("span", { class: "pd-iznos" }, n0(s.iznos) + " Din"), h("b", { class: "pd-iznos" }, n0(s.iznos * kz) + " Din"));
    const m2 = v => (Math.round((v || 0) * 100) / 100).toLocaleString("sr-RS", { minimumFractionDigits: 2 });
    const statistika = sifra => (r.table || []).filter(t => t.table > 0 && t.dezen && t.dezen.s === sifra).map(t => h("div", { class: "pd-red pd-tabla" }, h("span", {},
        `📐 ${t.table} ${t.table === 1 ? "tabla" : t.table < 5 ? "table" : "tabli"} (${m2(t.table * t.tablaM2)} m²) · delovi ${m2(t.povrsinaDelova)} m² · korisni višak ${m2(t.korisniM2)} m² (ne naplaćuje se) · nekorisni + rez ${m2(t.otpadM2)} m² · iskorišćenje ${Math.round(t.iskoriscenost * 100)} % · za naplatu ${m2(t.naplataM2)} m²${t.nemaMesta ? " · " + opisNeStaje(t) : ""}`,
        t.korisni && t.korisni.length ? h("small", {}, ` · korisni: ${t.korisni.map(o => `${Math.round(o.a * 10)}×${Math.round(o.b * 10)}`).join(", ")}`) : null)));
    const blok = (naslov, ploce, trake, sifra) => { const z = zb(ploce) + zb(trake);
        return h("div", { class: "pd-dezen" }, h("div", { class: "pd-red pd-naslov" }, h("span", {}, naslov), h("span", { class: "pd-cena" }), h("span", { class: "pd-iznos" }, n0(z) + " Din"), h("b", { class: "pd-iznos" }, n0(z * kz) + " Din")),
            ...(sifra ? statistika(sifra) : []),
            ...ploce.map(s => linija(s, "pd-ploca")),
            trake.length ? h("div", { class: "pd-red pd-podnaslov" }, h("span", {}, `🎗 Trake: ${kol(trake.reduce((a, s) => a + s.kol, 0))} m`)) : null,
            ...trake.map(s => linija(s, "pd-traka"))); };
    const sve = [...grupe.values()];
    return h("details", { class: "po-dezenima", open: true }, h("summary", {}, `Po dezenima (${sve.length}) – m², trake i cena za naplatu`),
        h("div", { class: "pd-red pd-zaglavlje" }, h("span", {}, "Dezen / stavka"), h("span", { class: "pd-iznos pd-cena" }, "osnovna cena"), h("span", { class: "pd-iznos" }, "materijal"), h("span", { class: "pd-iznos" }, `za naplatu (+${Math.round(r.procenat * 10) / 10}%)`)),
        ...sve.map(g => blok((g.sifra ? g.sifra + " – " : "") + String(g.ploce[0].naziv).replace(/^[^:]*:\s*/, "").replace(g.sifra + " ", "").replace(" " + g.sifra, "").trim(), g.ploce, g.trake, g.sifra)),
        ostale.length ? blok("Trake (nisu vezane za dezen)", [], ostale) : null,
        h("div", { class: "pd-red pd-naslov pd-ukupno" }, h("span", {}, "Ukupno pločasti sa kantom"), h("span", { class: "pd-cena" }), h("span", { class: "pd-iznos" }, n0(zb(sve.flatMap(g => [...g.ploce, ...g.trake])) + zb(ostale)) + " Din"), h("b", { class: "pd-iznos" }, n0((zb(sve.flatMap(g => [...g.ploce, ...g.trake])) + zb(ostale)) * kz) + " Din")));
}
// 🧮 obračun za sve projekte kupca zajedno (traženo 23.12.): ista kartica kao za jedan projekat, sa istim stavkama, sabrano iz svih projekata.
// Svako polje radi kao u jednom projektu: uvećanja i zarada idu u sve projekte; staklo, metal… u projekat koji ih već ima (inače u prvi);
// ručni iznosi za kupca se dele srazmerno na projekte; prevoz, potvrđena cena i avans su kod kupca.
function otvoriObracunKupca(k, stavke, rezultati, prevoz, posle = () => { }) {
    const kco = k.ceneOpcije = k.ceneOpcije || {}, ime = x => x.naziv || ikonaStavke(x), n0 = v => Math.round(v || 0).toLocaleString("sr-RS") + " Din", PROC = ["plocProc", "kantProc", "okovProc"], IZNOSI = ["staklo", "metal", "plast", "tapacirani", "izradaProjekta", "rucnoPlocasti", "rucnoOkov"];
    const nosilac = stavke.find(x => x.nosiPrevoz) || null, omot = h("div");
    const zavrseni = () => stavke.map((x, i) => ({ x, r: rezultati[i], co: opcijeCene(x) })).filter(y => y.r);
    // table istog dezena iz svih projekata: jedan red (broj tabli, m² i viškovi sabrani)
    const saberiTable = l => { const m = new Map();
        for (const { x, r } of l) for (const t of r.table || []) { const kl = (t.dezen ? t.dezen.s + "|" + t.dezen.d : t.materijal) + "|" + t.tabla.join("x"), n = (t.neStaje || []).map(q => l.length > 1 ? `${ime(x)} – ${q}` : q), y = m.get(kl);
            if (!y) { m.set(kl, { ...t, neStaje: n, korisni: [...(t.korisni || [])], velikiDelovi: [...(t.velikiDelovi || [])], uracunato: t.nemaMesta ? t.uracunato : true }); continue; }
            for (const q of ["table", "povrsinaDelova", "korisniM2", "nekorisniM2", "visakM2", "visakTable", "otpadM2", "naplataM2", "zaNaplatu", "nemaMesta", "komada"]) y[q] = (y[q] || 0) + (t[q] || 0);
            y.korisni.push(...(t.korisni || [])); y.neStaje.push(...n); y.velikiDelovi.push(...(t.velikiDelovi || [])); if (t.nemaMesta) y.uracunato = y.uracunato && t.uracunato; y.iskoriscenost = y.table ? y.povrsinaDelova / (y.table * y.tablaM2) : 0; }
        return [...m.values()]; };
    const saberiR = l => {
        const zb = f => l.reduce((a, y) => a + (Number(f(y.r)) || 0), 0), m = new Map(), fin = {};
        for (const { r } of l) for (const s of r.stavke || []) { const kl = [s.grupa, s.sifra || "", s.naziv, s.jed, Math.round(s.cena * 100)].join("|"), y = m.get(kl); if (y) { y.kol += s.kol; y.iznos += s.iznos; } else m.set(kl, { ...s }); }
        for (const q of ["plocasti", "okov", "staklo", "metal", "plast", "tapacirani", "izradaProjekta", "prevoz", "dodatno", "autoPlocasti", "autoOkov", "autoPrevoz", "ostalo", "materijalZbirno"]) fin[q] = zb(r => (r.fin || {})[q]);
        if (!nosilac) { fin.prevoz += prevoz; fin.autoPrevoz += prevoz; fin.ostalo += prevoz; fin.materijalZbirno += prevoz; }
        const ukupno = zb(r => r.ukupno) + prevoz, zaKupca = zb(r => r.fin && r.fin.kupac ? r.fin.kupac.ukupno : r.ukupno) + prevoz, materijal = zb(r => r.materijal), izrada = zb(r => r.izrada), pr = [...new Set(l.map(y => y.r.procenat))];
        if (Math.abs(zaKupca - ukupno) >= 1) fin.kupac = { ukupno: zaKupca };
        return { stavke: [...m.values()], fin, materijal, izrada, ukupno, procenat: pr.length === 1 ? pr[0] : materijal > 0 ? izrada / materijal * 100 : 0, kurs: Number(podesavanja().kursEur) || 0, uvecanje: (l.find(y => y.r.uvecanje) || { r: {} }).r.uvecanje,
            table: saberiTable(l) };
    };
    const ponovo = async () => { rezultati = await Promise.all(stavke.map(x => obracunStavke(x).catch(() => null))); posle(rezultati); crtaj(); };
    const upisi = async (lista, izmena) => { for (const x of lista) { x.ceneOpcije = x.ceneOpcije || {}; izmena(x.ceneOpcije, x); await projekti.sacuvaj(x); } };
    const prevozSvuda = async () => { await projekti.sacuvaj(k); if (nosilac) { nosilac.ceneOpcije = nosilac.ceneOpcije || {}; for (const q of POLJA_PREVOZA) nosilac.ceneOpcije[q] = kco[q] ?? null; await sacuvajProjekat0(nosilac); } else prevoz = prevozKupca(k); await ponovo(); };
    const promena = async (q, v) => {
        if (q === "rucnoPrevoz") { kco[q] = v; return prevozSvuda(); }
        if (q === "potvrdjenoMaterijal") { kco[q] = v; await projekti.sacuvaj(k); return crtaj(); }
        if (q === "podela") await upisi(stavke.filter(x => (x.ceneOpcije || {}).podela), co => { co.podela = Object.fromEntries(Object.entries(co.podela).filter(([kl]) => v[kl])); });
        else if (IZNOSI.includes(q)) await razdeli(q, v);
        else await upisi(stavke, co => { co[q] = v; if (q === "procenat") co.procenatRucno = true; });
        await ponovo();
    };
    // ukupan iznos na projekte: zbir ostaje tačno onoliko koliko je upisano
    const razdeli = async (q, v) => {
        const l = zavrseni(), rucno = /^rucno/.test(q), teg = l.map(y => rucno ? Number((y.r.fin || {})[q === "rucnoOkov" ? "okov" : "plocasti"]) || 0 : Number(y.co[q]) || 0), sv = teg.reduce((a, b) => a + b, 0), prvi = Math.max(0, l.findIndex(y => y.x === nosilac));
        if (v == null || !rucno && !(v > 0)) return upisi(stavke, co => { co[q] = null; });
        const deo = l.map((_, i) => sv > 0 ? Math.round(v * teg[i] / sv) : i === prvi ? v : 0), naj = sv > 0 ? teg.indexOf(Math.max(...teg)) : prvi; deo[naj] += v - deo.reduce((a, b) => a + b, 0);
        for (const [i, y] of l.entries()) await upisi([y.x], co => { co[q] = rucno || deo[i] > 0 ? deo[i] : null; });
    };
    // isti prozorčić „Avans i ostatak“: jedan avans za sve projekte kupca
    const avansZbirno = r => { const z = zbirniAvans(k, stavke);
        return h("section", { class: "karta" }, h("h2", {}, "Avans i ostatak"), avansPolja(z, ukupnoZaKupca(r), async () => { await sacuvajZbirniAvans(k, stavke, z); posle(rezultati); })); };
    const crtaj = () => {
        const l = zavrseni(), nema = stavke.filter((x, i) => !rezultati[i]); if (!l.length) { omot.replaceChildren(h("p", { class: "opis upozorenje" }, "Nijedan projekat još nije završen.")); return; }
        const r = saberiR(l), mesano = new Set([...PROC, "procenat"].filter(q => new Set(l.map(y => q === "procenat" ? y.r.procenat : Number(y.co[q]) || 0)).size > 1)), co = { rucnoPrevoz: kco.rucnoPrevoz ?? null };
        for (const q of PROC) if (!mesano.has(q)) co[q] = Number(l[0].co[q]) || 0;
        for (const q of IZNOSI) if (l.some(y => y.co[q] != null && y.co[q] !== "")) co[q] = l.reduce((a, y) => a + (y.co[q] != null && y.co[q] !== "" ? Number(y.co[q]) || 0 : q === "rucnoPlocasti" ? (y.r.fin || {}).plocasti || 0 : q === "rucnoOkov" ? (y.r.fin || {}).okov || 0 : 0), 0);
        co.uracunajVelike = l.filter(y => (y.r.table || []).some(t => t.nemaMesta)).every(y => y.co.uracunajVelike); co.podela = Object.assign({}, ...l.map(y => y.co.podela || {}));
        // potvrđena cena materijala: zbir upisanih po projektima; iznos upisan ovde važi za celog kupca (prazno = ponovo zbir)
        const potv = c => c.potvrdjenoMaterijal != null && c.potvrdjenoMaterijal !== "" ? Number(c.potvrdjenoMaterijal) : c.potvrdjenoPloce != null && c.potvrdjenoKant != null ? Number(c.potvrdjenoPloce) + Number(c.potvrdjenoKant) : null;
        const upisane = l.filter(y => potv(y.co) != null), zaSve = kco.potvrdjenoMaterijal != null && kco.potvrdjenoMaterijal !== "";
        co.potvrdjenoMaterijal = zaSve ? kco.potvrdjenoMaterijal : upisane.length ? upisane.reduce((s, y) => s + potv(y.co), 0) : null;
        const potvApp = zaSve || !upisane.length ? null : upisane.reduce((s, y) => s + ((y.r.fin || {}).plocasti || 0), 0);
        const potvNapomena = potvApp != null && upisane.length < l.length ? `Potvrđena cena je upisana za ${upisane.length} od ${l.length} projekta; razlika je samo za njih.` : "";
        omot.replaceChildren(karticaObracuna(r, co, promena, { zbir: { mesano, potvApp, potvNapomena }, prevoz: pomocPrevozaStavke({ kupacId: k.id, nosiPrevoz: true }, kco, prevozSvuda) }, avansZbirno(r),
            nema.length ? h("p", { class: "opis upozorenje" }, "⚠ Još nije završeno, pa nije u zbiru: " + nema.map(ime).join(", ")) : null));
    };
    crtaj(); otvoriList("🧮 Obračun za sve projekte – " + (k.naziv || "kupac"), omot);
}
function karticaObracuna(r, co, promena, ...dodatak) {
    const f = r.fin || {}, n0 = v => Math.round(v || 0).toLocaleString("sr-RS");
    const opc = dodatak[0] && !(dodatak[0] instanceof Node) && typeof dodatak[0] === "object" ? dodatak.shift() : {};
    const zbir = opc.zbir || null, mesano = k => !!(zbir && zbir.mesano.has(k));   // zbirni obračun kupca: ista kartica, ista polja (traženo 23.12.)
    const postavi = (k, v) => { co[k] = v; promena(k, v); };
    const unos = (vrednost, onchange) => h("input", { type: "number", inputmode: "numeric", min: "0", step: "100", value: vrednost == null ? "" : Math.round(vrednost), placeholder: "0", onchange });
    const polje = (naslov, ...sadrzaj) => h("label", { class: "polje" }, h("span", {}, naslov), h("div", { class: "fin-unos" }, ...sadrzaj));
    const auto = (naslov, kljuc, vrednost, autoV, ...pre) => polje(naslov + (co[kljuc] != null ? ` – 👤 samo za kupca (stvarno ${n0(vrednost)} Din)` : ""), ...pre, unos(co[kljuc] != null ? co[kljuc] : vrednost, e => postavi(kljuc, e.target.value === "" ? null : Number(e.target.value))),
        co[kljuc] != null ? h("button", { class: "vrati", title: `Vrati automatski iznos (${n0(autoV)} Din)`, onclick: e => { e.preventDefault(); postavi(kljuc, null); } }, "↺") : null);
    const rucno = (naslov, kljuc) => polje(naslov, unos(co[kljuc], e => postavi(kljuc, e.target.value === "" ? null : Number(e.target.value))));
    // uvećanje u % za svaku stavku (traženo 21.12.): pločasti, kant traka, okov
    const procSel = (kljuc, oznaka) => { const v = Number(co[kljuc]) || 0, marks = [...new Set([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, v])].sort((a, b) => a - b);
        return h("select", { class: "fin-proc", "aria-label": oznaka, onchange: e => postavi(kljuc, Number(e.target.value)) }, mesano(kljuc) ? h("option", { value: "", selected: true, disabled: true }, "različito") : null, ...marks.map(x => h("option", { value: x, selected: !mesano(kljuc) && x === v }, `+${x}%`))); };
    const okovSel = procSel("okovProc", "Procenat uvećanja okova");
    const uvTekst = kljuc => mesano(kljuc) ? "uvećanje je različito po projektima" : Number(co[kljuc]) ? `uvećanje ${co[kljuc]} %` : "";
    const proc = mesano("procenat") || PROCENTI_ZARADE.includes(r.procenat) ? PROCENTI_ZARADE : [...PROCENTI_ZARADE, r.procenat].sort((a, b) => a - b);
    const zaradaSel = h("select", { class: "fin-proc", "aria-label": "Procenat zarade", onchange: e => { co.procenatRucno = true; postavi("procenat", Number(e.target.value)); } },
        mesano("procenat") ? h("option", { value: "", selected: true, disabled: true }, "različito") : null, ...proc.map(x => h("option", { value: x, selected: !mesano("procenat") && x === r.procenat }, x + "%")));
    const red = (naslov, iznos, opis, klasa) => h("div", { class: "obr-red" + (klasa ? " " + klasa : "") }, h("span", {}, naslov, opis ? h("small", {}, opis) : null), h("b", {}, iznos));
    // raspored po želji korisnika (21.12.): pločasti › · kant › · okov › (klik otvara stavke) · ostalo sa malim poljima · materijal zbirno · zarada · ukupno · avans
    const st = r.stavke || [], kant = st.filter(s => s.grupa === "Kant").reduce((a, s) => a + s.iznos, 0), ploce = (f.plocasti || 0) - kant;
    const kol = v => (Math.round(v * 100) / 100).toLocaleString("sr-RS");
    const stavkaRed = s => h("div", { class: "el-red" }, h("span", { style: "flex:1" }, s.naziv), h("span", { class: "sitno" }, `${kol(s.kol)} ${s.jed} × ${n0(s.cena)}`), h("b", {}, n0(s.iznos) + " Din"));
    const klik = (naslov, iznos, otvori, opis) => h("button", { type: "button", class: "obr-red obr-klik", onclick: otvori }, h("span", {}, naslov + " ›", opis ? h("small", {}, opis) : null), h("b", {}, n0(iznos) + " Din"));
    const okviri = co.rucnoPlocasti != null ? "👤 za kupca ručno (ploče + kant): " + n0(co.rucnoPlocasti) + " Din" : "";
    const mini = (naslov, kljuc) => h("label", { class: "polje" }, h("span", {}, naslov), h("div", { class: "fin-unos" }, unos(co[kljuc], e => postavi(kljuc, e.target.value === "" ? null : Number(e.target.value)))));
    const ogledalo = st.filter(s => s.opis && /^Ogledalo/.test(s.opis)).reduce((a, s) => a + s.iznos, 0);
    // podprozori (Pločasti, Kant, Okov): posle svake izmene u njima sadržaj se odmah preračuna (prozor ostaje otvoren)
    const PODOVI = {
        "🧱 Pločasti materijali": () => h("div", { class: "obracun-naplate" },
            h("div", { class: "fin-mreza" }, polje("Uvećanje pločastih (%)", procSel("plocProc", "Procenat uvećanja pločastih"), h("b", {}, n0(ploce) + " Din")), auto("Pločasti sa kantom – ručno za kupca", "rucnoPlocasti", f.plocasti, f.autoPlocasti)),
            poDezenimaObracun({ ...r, stavke: st.filter(s => s.grupa !== "Kant") })),
        "🎗 Kant traka": () => h("div", { class: "obracun-naplate" },
            h("div", { class: "fin-mreza" }, polje("Uvećanje kant trake (%)", procSel("kantProc", "Procenat uvećanja kant trake"), h("b", {}, n0(kant) + " Din"))),
            ...st.filter(s => s.grupa === "Kant").map(stavkaRed), red("Ukupno kant traka", n0(kant) + " Din")),
        "🔩 Zbir okova": () => h("div", { class: "obracun-naplate" },
            h("div", { class: "fin-mreza" }, auto("Zbir okova (uvećanje %) – ručno za kupca", "rucnoOkov", f.okov, f.autoOkov, okovSel)),
            ...st.filter(s => s.grupa === "Okov").sort((a, b) => a.naziv.localeCompare(b.naziv, "sr", { numeric: true })).map(stavkaRed), red("Ukupno okov", n0(f.okov) + " Din")) };
    // potvrđena cena (stvarna cena iz radnje, traženo 23.12.): vidi se samo ovde – ne menja ukupno, ne ide u ponudu, PDF ni kupcu
    if (co.potvrdjenoMaterijal == null && co.potvrdjenoPloce != null && co.potvrdjenoKant != null) co.potvrdjenoMaterijal = Number(co.potvrdjenoPloce) + Number(co.potvrdjenoKant);   // upisano odvojeno u 1.102.0
    const imaP = k => co[k] != null && co[k] !== "" && isFinite(Number(co[k]));
    const razlika = (app, v) => { const d = Math.round(v - app); return h("small", { class: "potv-razlika" + (d > 0 ? " vise" : d < 0 ? " manje" : "") }, d === 0 ? "ista cena" : `${d > 0 ? "skuplje" : "jeftinije"} za ${n0(Math.abs(d))} Din`); };
    const potvrda = (naslov, kljuc, app) => h("div", { class: "potv-red" },
        h("b", {}, naslov), h("div", {}, h("small", {}, "Cena aplikacije"), h("span", {}, n0(app) + " Din")),
        h("label", {}, h("small", {}, "Potvrđena cena"), h("input", { type: "number", inputmode: "numeric", min: "0", step: "100", "aria-label": "Potvrđena cena – " + naslov, placeholder: "upišite", value: imaP(kljuc) ? Math.round(co[kljuc]) : "", onchange: e => postavi(kljuc, e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0)) })),
        imaP(kljuc) ? razlika(zbir && zbir.potvApp != null ? zbir.potvApp : app, Number(co[kljuc])) : h("small", { class: "potv-razlika" }, "nije upisana"));
    const potvrdjeno = () => h("div", { class: "potv" }, h("h3", {}, "✔ Potvrđena cena"), h("p", { class: "sitno" }, "🔒 Samo za vas. Ne menja ukupnu cenu i ne vidi se u ponudi, PDF-u ni kod kupca."),
        potvrda("🧱 Materijal ukupno", "potvrdjenoMaterijal", ploce + kant),
        h("p", { class: "sitno" }, `Pločasti materijal ${n0(ploce)} + kant traka ${n0(kant)} Din`), zbir && zbir.potvNapomena ? h("p", { class: "sitno" }, zbir.potvNapomena) : null);   // jedna ukupna cena, tako je daje radnja (traženo 23.12.)
    const neStaju = (r.table || []).filter(t => t.nemaMesta), greskaTable = neStaju.length ? h("div", { class: "obr-greska" }, h("b", {}, "⛔ Deo ne staje na tablu – mora da se izmeni"), ...neStaju.map(t => h("p", {}, `${t.materijal}: ${opisNeStaje(t)}`)),
        h("button", { class: "obr-uracunaj" + (co.uracunajVelike ? " ukljuceno" : ""), onclick: () => postavi("uracunajVelike", !co.uracunajVelike) }, co.uracunajVelike ? "✓ Uračunato u naplatu – isključi" : "💰 Uračunaj u naplatu, izmeniću kasnije"),
        h("p", { class: "sitno" }, "Pre slanja krojne liste aplikacija će ponovo upozoriti, prikazati deo u nacrtu i ponuditi podelu na dva jednaka.")) : null;
    const podeljeni = Object.entries(co.podela || {}), podeljenoTabla = podeljeni.length ? h("div", { class: "obr-podela" }, h("b", {}, "✂ Podeljeno na dva jednaka"), ...podeljeni.map(([k, x]) => h("div", { class: "obr-red" }, h("span", {}, `${x.naziv} ${x.mere} mm`),
        h("button", { class: "kroj-dugme", onclick: () => { const n = { ...co.podela }; for (const q of Object.keys(n)) if (q === k || n[q].od === k || String(n[q].od || "").startsWith(k)) delete n[q]; postavi("podela", n); } }, "↺ Vrati u jedan komad")))) : null;
    const otvoriPod = naslov => { const l = otvoriPodList(naslov, PODOVI[naslov]()); l.obracunPod = naslov; };
    setTimeout(() => { for (const l of document.querySelectorAll(".list")) if (l.obracunPod && PODOVI[l.obracunPod]) l.querySelector(".list-telo").replaceChildren(PODOVI[l.obracunPod]()); }, 0);
    return h("div", { class: "obracun-naplate" },
        h("section", { class: "karta" }, h("h2", {}, "Obračun"), greskaTable, podeljenoTabla,
            klik("🧱 Pločasti materijali", ploce, () => otvoriPod("🧱 Pločasti materijali"), [okviri, uvTekst("plocProc")].filter(Boolean).join(" · ")),
            klik("🎗 Kant traka", kant, () => otvoriPod("🎗 Kant traka"), uvTekst("kantProc")),
            potvrdjeno(),
            klik("🔩 Zbir okova", f.okov, () => otvoriPod("🔩 Zbir okova"), co.okovProc ? `uvećanje ${co.okovProc} %` + (co.rucnoOkov != null ? " · 👤 ručno za kupca" : "") : co.rucnoOkov != null ? "👤 ručno za kupca" : ""),
            red("Ostalo", n0(f.ostalo) + " Din"),
            h("div", { class: "fin-mreza obr-ostalo-polja" },
                mini("Staklo i ogledala" + (ogledalo ? ` (+ ogledalo iz modela ${n0(ogledalo)})` : ""), "staklo"), mini("Metalne konstrukcije", "metal"), mini("Plastifikacija", "plast"),
                mini("Tapacirani elementi", "tapacirani"), mini("Izrada projekta", "izradaProjekta"), auto("Prevoz", "rucnoPrevoz", f.prevoz, f.autoPrevoz)),
            opc.prevoz || null,
            r.uvecanje ? h("p", { class: "sitno" }, `Uvećanje cene iz ⚙ Podešavanja (${r.uvecanje} %) je uračunato u iznose.`) : null,
            red("Materijal zbirno", n0(f.materijalZbirno) + " Din"),
            h("div", { class: "obr-red" }, h("span", {}, "Zarada"), h("div", { class: "red" }, zaradaSel, h("b", {}, n0(r.izrada) + " Din"))),
            h("div", { class: "obr-ukupno" }, h("div", {}, h("span", {}, "UKUPNO Din"), h("b", {}, n0(r.ukupno))), h("div", {}, h("span", {}, "UKUPNO Eur"), h("b", {}, r.kurs ? n0(r.ukupno / r.kurs) : "–"))),
            f.kupac ? h("div", { class: "obr-ukupno obr-kupac", title: "Cena za kupca sa ručno upisanim iznosima (ide samo u štampu za kupca)" }, h("div", {}, h("span", {}, "👤 ZA KUPCA Din"), h("b", {}, n0(f.kupac.ukupno))), h("div", {}, h("span", {}, "👤 ZA KUPCA Eur"), h("b", {}, r.kurs ? n0(f.kupac.ukupno / r.kurs) : "–"))) : null,
            r.kurs ? h("p", { class: "sitno" }, `${podesavanja().kursRucno ? "Ručno upisan kurs" : "Kurs NBS (prodajni)"} ${String(r.kurs).replace(".", ",")}`) : null),
        ...dodatak);
}
// ===== ⚙ Pravila prepoznavanja okova (osnovna + po šifri dela) =====
function otvoriPravilaOkova(posle = null) {
    const s = podesavanja(), sacuvaj = () => sacuvajPodesavanja(s);
    s.pravilaOkova = s.pravilaOkova || {}; s.pravilaSifre = s.pravilaSifre || [];
    const osnovna = OPIS_PRAVILA.map(([k, naslov, polja]) => h("section", { class: "karta" }, h("b", {}, naslov),
        h("div", { class: "dve" }, ...polja.map(([pk, oz]) => h("label", { class: "polje" }, oz, h("input", { type: pk === "keyword" ? "text" : "number", value: (s.pravilaOkova[k] || {})[pk] ?? PRAVILA_OSNOVNA[k][pk] ?? OP[pk === "legs" ? "nogice" : pk === "pins" ? "pinovi" : "nosaci"],
            onchange: e => { s.pravilaOkova[k] = { ...(s.pravilaOkova[k] || {}), [pk]: pk === "keyword" ? e.target.value : Number(e.target.value) }; sacuvaj(); } }))))));
    const sifreMesto = h("div");
    const crtajSifre = async () => {
        const c = await cenovnik(), artikli = Object.keys(c.cene).sort((a, b) => a.localeCompare(b, "sr"));
        sifreMesto.replaceChildren(...s.pravilaSifre.map((pr, i) => h("section", { class: "karta" },
            h("label", { class: "polje" }, "Tekst u nazivu dela (šifra)", h("input", { type: "text", value: pr.code || "", onchange: e => { pr.code = e.target.value; sacuvaj(); } })),
            ...(pr.stavke || []).map((x, j) => h("div", { class: "red" },
                h("select", { onchange: e => { x.artikal = e.target.value; sacuvaj(); } }, ...artikli.map(a => h("option", { value: a, selected: a === x.artikal }, c.nazivi[a] || a))),
                h("input", { type: "number", step: "0.01", value: x.mult ?? 1, style: "width:6em", title: "količina po komadu dela", onchange: e => { x.mult = Number(e.target.value) || 0; sacuvaj(); } }),
                h("button", { onclick: () => { pr.stavke.splice(j, 1); sacuvaj(); crtajSifre(); } }, "✕"))),
            h("div", { class: "red" }, h("button", { onclick: () => { (pr.stavke = pr.stavke || []).push({ artikal: artikli[0], mult: 1 }); sacuvaj(); crtajSifre(); } }, "＋ Artikal"),
                h("button", { class: "opasno", onclick: () => { s.pravilaSifre.splice(i, 1); sacuvaj(); crtajSifre(); } }, "Obriši pravilo")))));
    };
    crtajSifre();
    const lista = otvoriList("⚙ Pravila prepoznavanja okova",
        h("p", { class: "opis" }, "Ugrađena pravila: tekst koji se traži u nazivu dela (iz SketchUp-a ili krojne liste) i količine okova po delu."),
        h("section", { class: "karta" }, h("b", {}, "Opšta pravila: kuhinja, garderober, TV set i SketchUp"),
            ...GRUPE_OPSTIH.map(([grupa, polja]) => h("div", {}, h("p", { class: "opis", style: "margin:10px 0 2px" }, h("b", {}, grupa)), h("div", { class: "dve" }, ...polja.map(([k, , oz]) => h("label", { class: "polje" }, oz, h("input", { type: "number", min: "0", value: (s.pravilaOkova.opsta || {})[k] ?? OPSTA_PRAVILA[k],
                onchange: e => { s.pravilaOkova.opsta = { ...(s.pravilaOkova.opsta || {}), [k]: e.target.value === "" ? OPSTA_PRAVILA[k] : Number(e.target.value) }; postaviOpsta(s.pravilaOkova.opsta); sacuvaj(); } }))))))),
        ...osnovna,
        h("button", { onclick: () => { s.pravilaOkova = {}; postaviOpsta(); sacuvaj(); document.querySelectorAll(".list").forEach(x => x.remove()); otvoriPravilaOkova(posle); } }, "↺ Vrati ugrađena pravila"),
        h("h2", {}, "Pravila po šifri dela"),
        h("p", { class: "opis" }, "Za svaku šifru upiši tekst iz naziva dela, pa izaberi artikle iz cenovnika i količinu po komadu dela."),
        sifreMesto,
        h("button", { onclick: () => { s.pravilaSifre.push({ code: "", stavke: [] }); sacuvaj(); crtajSifre(); } }, "＋ Dodaj šifru"));
    if (posle) lista.zatvori = posle;
}
// ===== 💲 Cenovnik (⚙ Podešavanja) =====
// pitanje posle novog artikla: poslati na GitHub (svi uređaji ga dobijaju) – sa sličicom
const SLIKA_GITHUB_UREDJAJI = `<svg viewBox="0 0 240 90" width="100%" style="max-width:320px" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="30" width="44" height="34" rx="4" fill="#17202E" stroke="#8A6A2E"/><text x="30" y="52" font-size="11" text-anchor="middle" fill="#f4ecdd">💲 novi</text>
<path d="M60 47 H96" stroke="#8A6A2E" stroke-width="2" marker-end="url(#s)"/><defs><marker id="s" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8A6A2E"/></marker></defs>
<ellipse cx="122" cy="46" rx="24" ry="16" fill="#185FA5"/><text x="122" y="50" font-size="10" text-anchor="middle" fill="#fff">GitHub</text>
<path d="M148 40 L182 22 M148 46 H182 M148 52 L182 70" stroke="#8A6A2E" stroke-width="2"/>
<rect x="186" y="12" width="16" height="22" rx="3" fill="#C9D0DA"/><rect x="186" y="36" width="34" height="20" rx="2" fill="#C9D0DA"/><rect x="186" y="60" width="16" height="22" rx="3" fill="#C9D0DA"/>
<text x="212" y="27" font-size="9" fill="#8A6A2E">📱</text><text x="224" y="50" font-size="9" fill="#8A6A2E">💻</text><text x="212" y="75" font-size="9" fill="#8A6A2E">SU</text></svg>`;
function pitajGithubArtikal(c, art, cena, posle) {
    if (!podesavanja().githubToken) { poruka(`💲 ${art} dodat (na ovom uređaju – GitHub nije povezan u ⚙ Podešavanjima).`); return; }
    const slika = h("div", { style: "text-align:center" }); slika.innerHTML = SLIKA_GITHUB_UREDJAJI;
    const l = otvoriList("☁ Dodaj na GitHub za sve uređaje?", slika,
        h("p", { class: "opis" }, `Novi artikal „${art}“ (${cena} din) je sačuvan na ovom uređaju. Da ga pošaljem na GitHub? Telefon, laptop i SketchUp ga dobijaju sami pri sledećem otvaranju aplikacije.`),
        h("div", { class: "pdf-izbor" },
            h("button", { class: "glavno", onclick: async e => { e.currentTarget.disabled = true; try { await posaljiArtikalNaGithub(c, art); poruka(`☁ „${art}“ je na GitHub-u – važi na svim uređajima.`); } catch (er) { poruka("Slanje nije uspelo: " + er.message); } l.remove(); if (posle) posle(); } }, "☁ Da, pošalji"),
            h("button", { onclick: () => { l.remove(); poruka(`💲 „${art}“ ostaje samo na ovom uređaju.`); if (posle) posle(); } }, "Ne, samo ovde")));
}
async function otvoriCenovnik() {
    const c = await cenovnik(), status = h("p", { class: "opis" });
    const snimi = async () => { status.textContent = "Čuvam…"; await sacuvajCenovnik(c); status.textContent = "✓ Sačuvano" + (podesavanja().githubToken ? " (i na GitHub-u – važi na svim uređajima)" : " (na ovom uređaju)"); };
    const lista = h("div");
    const crtaj = () => lista.replaceChildren(...Object.keys(c.cene).sort((a, b) => a.localeCompare(b, "sr")).map(art => h("div", { class: "el-red" },
        h("input", { type: "text", value: c.nazivi[art] || art, title: art, style: "flex:1;min-width:0", onchange: e => { const v = e.target.value.trim(); if (v && v !== art) c.nazivi[art] = v; else delete c.nazivi[art]; snimi(); } }),
        h("input", { type: "number", inputmode: "decimal", value: c.cene[art], style: "width:7em;text-align:right", onchange: e => { c.cene[art] = Math.max(0, Number(e.target.value) || 0); snimi(); } }),
        h("span", { class: "sitno" }, "din"))));
    crtaj();
    const novi = h("input", { type: "text", placeholder: "naziv novog artikla" }), novaCena = h("input", { type: "number", placeholder: "cena", style: "width:7em" });
    const tekst = h("textarea", { rows: 4, style: "width:100%", placeholder: "Cenovnik kao tekst (za prenos)" });
    otvoriList("💲 Cenovnik okova i dodataka",
        h("p", { class: "opis" }, "Naziv levo se štampa u PDF-u (veza sa obračunom ostaje), cena desno (din po komadu, paru ili metru)."),
        lista,
        h("h2", {}, "Novi artikal"),
        h("div", { class: "red" }, novi, novaCena, h("button", { onclick: async () => { const n = novi.value.trim(); if (!n) return; const cena = Math.max(0, Number(novaCena.value) || 0); c.cene[n] = cena; c.samoOvde = [...new Set([...(c.samoOvde || []), n])]; novi.value = ""; novaCena.value = ""; crtaj(); await sacuvajCenovnik(c); status.textContent = "✓ Sačuvano na ovom uređaju"; pitajGithubArtikal(c, n, cena, () => { status.textContent = c.samoOvde.includes(n) ? "✓ Sačuvano na ovom uređaju" : "✓ Sačuvano i na GitHub-u – važi na svim uređajima"; }); } }, "＋ Dodaj")),
        h("h2", {}, "⇄ Prenos cena kao tekst"),
        tekst,
        h("div", { class: "red" },
            h("button", { onclick: () => { tekst.value = JSON.stringify({ cene: c.cene, nazivi: c.nazivi }); tekst.select(); } }, "Prikaži kao tekst"),
            h("button", { onclick: () => { try { const j = JSON.parse(tekst.value); Object.assign(c.cene, j.cene || {}); Object.assign(c.nazivi, j.nazivi || {}); crtaj(); snimi(); } catch (e) { status.textContent = "Tekst nije ispravan cenovnik."; } } }, "Primeni nalepljene cene")),
        h("button", { class: "opasno", onclick: async () => { if (!confirm("Vratiti podrazumevani cenovnik (sve izmene cena i naziva se brišu)?")) return; vratiPodrazumevani(); const n = await cenovnik(); c.cene = n.cene; c.nazivi = {}; crtaj(); snimi(); } }, "↺ Vrati podrazumevane cene"),
        status);
}
// ===== 🔩 Okov projekta (korak 6): automatski okov, ručna količina, dodatni artikli iz cenovnika =====
// kuhinja: korak „6. Okov“ – sve vezano za okov na jednom mestu (otvaranje frontova, artikli, količine, cene)
async function korakOkovKuhinje(p) {
    p.planOpcije = opcijePlana(p); const co = p.ceneOpcije = opcijeCene(p), po = p.planOpcije, sacuvaj = () => projekti.sacuvaj(p);
    return h("div", {},
        h("section", { class: "karta" }, h("h2", {}, "🔩 Otvaranje frontova"),
            izborOtvaranja(po, async () => { await sacuvaj(); prikazi(); })),
        h("section", { class: "karta" }, h("h2", {}, "🔩 Okov projekta – artikli, količine i cene"), karticaOkova(p, co, () => sacuvaj())));
}
function karticaOkova(p, co, posle) {
    const omot = h("div");
    async function crtaj() {
        const c = await cenovnik(), zadnji = (await podaciStampe(p, materijal(p, await dezeni()), null)).r;
        co.okovIzmene = co.okovIzmene || {}; co.dodatniOkov = co.dodatniOkov || [];
        const okov = zadnji.stavke.filter(x => x.grupa === "Okov");
        // pregledna lista: naziv, cena × količina = iznos; količina dugmićima − / + ili upisom; novi artikal se traži kucanjem
        const art = Object.keys(c.cene).sort((a, b) => a.localeCompare(b, "sr")), ime = a => c.nazivi[a] || a;
        const trazi = h("input", { type: "text", autocomplete: "off", placeholder: "🔍 kucaj naziv artikla (šarka, kanta, LED…)", class: "okov-trazi" }), kol = h("input", { type: "number", inputmode: "decimal", value: 1, min: 0, class: "okov-kol", "aria-label": "Količina" });
        // predlozi ispod polja (svoji, ne iz pregledača: tamo klik ne radi svuda): klik upisuje pun naziv i bira artikal, pa se vidi cena pre „Dodaj“ (traženo 24.12.)
        const predlozi = h("div", { class: "okov-predlozi" }), svedi = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "dj"), zbij = s => svedi(s).replace(/[^a-z0-9]/g, ""); let izabran = null;
        const nadji = () => { const t = trazi.value.trim(), rec = svedi(t).split(/\s+/).map(zbij).filter(Boolean); if (!rec.length) return []; const u = art.filter(a => { const n = zbij(ime(a)) + "|" + zbij(a); return rec.every(r => n.includes(r)); }), z = zbij(t); return u.sort((a, b) => zbij(ime(b)).startsWith(z) - zbij(ime(a)).startsWith(z)); };
        const pokaziCenu = () => { const v = c.cene[izabran], n = Number(kol.value) || 1; predlozi.replaceChildren(h("div", { class: "okov-izabran" }, h("b", {}, "✓ " + ime(izabran)), h("span", { class: v > 0 ? "" : "upozorenje" }, v > 0 ? `${din(v)}` + (n !== 1 ? ` × ${n} = ${din(v * n)}` : "") : "⚠ cena nije upisana u cenovniku"))); };
        const izaberi = a => { izabran = a; trazi.value = ime(a); pokaziCenu(); };
        const predlozeno = () => { izabran = null; const l = nadji(); predlozi.replaceChildren(...l.slice(0, 8).map(a => h("button", { type: "button", class: "okov-predlog", onclick: () => izaberi(a) }, h("span", {}, ime(a)), h("small", {}, c.cene[a] > 0 ? din(c.cene[a]) : "bez cene"))), ...(l.length > 8 ? [h("small", { class: "sitno" }, `još ${l.length - 8} – kucaj dalje`)] : trazi.value.trim() && !l.length ? [h("small", { class: "sitno" }, "Nema takvog artikla u cenovniku.")] : [])); };
        trazi.oninput = () => { predlozeno(); predlozi.scrollIntoView({ block: "nearest" }); }; kol.oninput = () => { if (izabran) pokaziCenu(); };
        const postavi = async (x, v) => { v = Math.max(0, Math.round(v * 100) / 100); const d = co.dodatniOkov.find(y => y.artikal === x.artikal); if (d) d.kol = v; else co.okovIzmene[x.artikal] = v; await posle(); crtaj(); };
        const dodaj = async () => { const t = trazi.value.trim().toLowerCase(), a = izabran || art.find(a => ime(a).toLowerCase() === t || a.toLowerCase() === t);
            if (!a) { const l = nadji(); if (l.length === 1) return izaberi(l[0]); poruka(t ? "Klikni na artikal u spisku ispod polja." : "Upiši naziv artikla."); return; }   // jedan pogodak: prvo se izabere, da se vidi cena
            const n = Number(kol.value) || 1, d = co.dodatniOkov.find(y => y.artikal === a); if (d) d.kol += n; else co.dodatniOkov.push({ artikal: a, kol: n }); poruka(`＋ ${ime(a)} · ${n}`); await posle(); crtaj(); };
        trazi.onkeydown = e => { if (e.key === "Enter") dodaj(); };
        const zbir = okov.reduce((a, x) => a + (x.iznos || 0), 0);
        omot.replaceChildren(...[
            h("p", { class: "opis" }, "Okov se računa sam po pravilima. Količinu menjaš sa − / + ili upisom (0 = bez artikla); ✎ = ručno promenjeno."),
            h("div", { class: "okov-lista" }, ...okov.map(x => h("div", { class: "okov-red" + (x.rucno ? " rucno" : "") },
                h("div", { class: "okov-ime" }, h("b", {}, x.naziv), h("small", {}, `${din(x.cena)} / ${x.jed}` + (x.rucno ? " · ✎ ručno" : ""))),
                h("div", { class: "okov-stepen" }, h("button", { "aria-label": "manje", onclick: () => postavi(x, x.kol - 1) }, "−"),
                    h("input", { type: "number", inputmode: "decimal", value: x.kol, min: 0, onchange: e => postavi(x, Number(e.target.value) || 0) }),
                    h("button", { "aria-label": "više", onclick: () => postavi(x, x.kol + 1) }, "+"), h("span", { class: "sitno" }, x.jed)),
                h("div", { class: "okov-iznos" }, din(x.iznos))))),
            h("div", { class: "okov-zbir" }, h("span", {}, `${okov.length} artikala`), h("b", {}, "Ukupno okov: " + din(zbir))),
            karticaLed(p, co, zadnji, async () => { await posle(); await crtaj(); }),
            h("div", { class: "okov-dodaj" }, h("b", {}, "＋ Dodaj artikal"), h("div", { class: "okov-dodaj-red" }, trazi, kol, h("button", { class: "glavno", onclick: dodaj }, "Dodaj")), predlozi),
            h("button", { onclick: () => otvoriPravilaOkova(async () => { await posle(); crtaj(); }) }, "⚙ Pravila okova (za sve projekte)"),
            Object.keys(co.okovIzmene).length || co.dodatniOkov.length ? h("button", { onclick: () => { co.okovIzmene = {}; co.dodatniOkov = []; delete co.barskiPo; posle(); crtaj(); } }, "↺ Vrati automatski okov") : null,
            zadnji.nemaCene.length ? h("p", { class: "opis upozorenje" }, "Bez cene u cenovniku: " + zadnji.nemaCene.join(", ")) : null].filter(x => x != null));
    }
    crtaj();
    return omot;
}
// 💡 LED rasveta (24.12.): boja trake i upravljanje, isto za sve vrste projekata; u garderoberu se upisuje i dužina
function karticaLed(p, co, r, posle) {
    const l = ledIzbor({ ...co, ledDaljinski: co.ledDaljinski || (p.vrsta === "spoljni" && (p.opcijeS || {}).ledDaljinski) }), gar = p.vrsta === "garderober", zapis = async x => { co.ledO = { ...l, ...x }; await posle(); };
    const cipovi = (naslov, k, izb) => h("div", { class: "deko-red" }, h("span", { class: "sitno" }, naslov), ...izb.map(([v, t]) => h("button", { class: "cip" + (l[k] === v ? " aktivan" : ""), onclick: () => zapis({ [k]: v }) }, k === "boja" && LED_UZORAK[v] ? h("span", { class: "led-uzorak", style: `background:${LED_UZORAK[v]}` }) : "", t)));
    const metri = gar ? h("label", { class: "polje jedinica" }, "Dužina LED trake u garderoberu (prazno = bez LED-a)", h("input", { type: "number", inputmode: "decimal", min: 0, step: "0.1", value: Number(l.metara) > 0 ? l.metara : "", onchange: e => zapis({ metara: Math.max(0, Number(String(e.target.value).replace(",", ".")) || 0) }) }), h("span", {}, "m")) : null;
    return h("section", { class: "karta led-karta" }, h("h2", {}, "💡 LED rasveta"), metri,
        !r.ledOpis ? (gar ? null : h("p", { class: "sitno" }, p.vrsta === "spoljni" ? "U projektu nema LED trake. Dužinu možeš da upišeš u „⚙ Opcije“ (korak 4)." : "U projektu nema LED trake. Uključuje se u „⚙ Raspored“ (korak 4)."))
            : h("div", {}, cipovi("Boja trake", "boja", LED_BOJE), l.boja === "druga" ? h("label", { class: "polje" }, "Boja trake", h("input", { type: "text", value: l.bojaTekst || "", placeholder: "npr. plava ili 2700K", onchange: e => zapis({ bojaTekst: e.target.value.trim() }) })) : null,
                cipovi("Uključivanje", "upravljanje", LED_UPRAVLJANJE), /pokret|vrata/.test(l.upravljanje) ? h("label", { class: "polje jedinica" }, "Broj senzora", h("input", { type: "number", inputmode: "numeric", min: 1, value: l.kol, onchange: e => zapis({ kol: Math.max(1, Math.round(Number(e.target.value) || 1)) }) }), h("span", {}, "kom")) : null,
                h("p", { class: "opis" }, r.ledOpis.izrada)));
}
const LED_UZORAK = { 3000: "#ffd9a0", 4000: "#fff4dc", 6000: "#dcebff", rgb: "linear-gradient(90deg,#f33,#3c3,#36f)" };
// ===== 🖨 Štampa: dokumenti projekta (svaki svoj PDF) =====
function karticaStampe(p, m, zadnji) {
    const s = podesavanja(), sacuvaj = () => projekti.sacuvaj(p);
    const dok = (ikona, naslov, opis, fn) => h("button", { style: "justify-content:flex-start;text-align:left", onclick: async e => {
        const b = e.currentTarget; b.disabled = true; poruka(`${ikona} Pravim PDF – ${naslov}…`);
        try { await fn(); } catch (er) { poruka("PDF nije uspeo: " + er.message); }
        b.disabled = false; } }, h("span", {}, `${ikona} ${naslov}`), h("small", { class: "sitno", style: "display:block" }, opis));
    return h("div", {},
        h("h2", {}, "Za kupca"),
        dok("🧾", "Ponuda za kupca", "3D slika za kupca, dezeni, cena, komentar i napomena", () => stampaPonude(p, m, zadnji(), false)),
        h("h2", {}, "Interno i radionica"),
        dok("📊", "Obračun i nabavka", "materijal i okov po grupama (količine, cene, zbir), obračun sa zaradom i prevozom, ukupno, podsetnik", () => stampaPonude(p, m, zadnji(), true)),
        dok("🔩", "Okov za poručivanje", "sve stavke sa merama i detaljnim opisom, bez cena", () => stampaOkova(p, [p])),
        h("button", { style: "justify-content:flex-start;text-align:left", onclick: () => pregledKrojne(p) }, h("span", {}, "📋 Pregled krojne liste i raspored tabli"), h("small", { class: "sitno", style: "display:block" }, "delovi po dezenu, deo na drugu ploču (npr. jeftinija iverica), crtež svake table")),
        dok("📐", "Krojna lista", "ploče po materijalu sa merama i kant trakama (uvek na posebnom papiru)", () => stampaKrojne(p, m)),
        dok("🪚", "Krojna lista za formatizer", `za uvoz u program mašine – format: ${({ wintable: "Maretta Wintable – Selco SK4 (.TAB)", bnest: "Biesse B_Nest / bSolid (CSV)", optiplanning: "Biesse OptiPlanning (CSV)", opsti: "opšti CSV" })[s.formatMasine || "wintable"]} (menja se u ⚙)`, () => izveziZaMasinu(p)),
        ...(p.vrsta !== "spoljni" && p.vrsta !== "garderober" && jeGola(p.planOpcije) ? [
            dok("📏", "Stranice sa usecima – nacrt za CNC", "svaka stranica sa merama useka za gola lajsnu", () => stampaUseka(p, false)),
            dok("💾", "Stranice sa usecima – DXF", "obrisi 1:1 u milimetrima, za CNC program", () => stampaUseka(p, true))] : []),
        dok("🛠", "Montaža", p.vrsta === "spoljni" || p.vrsta === "garderober" ? "nacrt sa merama, elementi redom, napomene za montažu" : "nacrt spreda sa merama, mere prostora, elementi, uređaji i niše, napomene", () => stampaMontaze(p, m, zadnji())),
        h("h2", {}, "Komentar i podsetnik"),
        h("label", { class: "polje" }, "💬 Komentar (ide u ponudu za kupca)", h("textarea", { rows: 3, style: "width:100%", oninput: e => { p.komentar = e.target.value; sacuvaj(); } }, p.komentar || "")),
        h("label", { class: "polje" }, "📌 Podsetnik (obračun i nabavka)", h("textarea", { rows: 3, style: "width:100%", oninput: e => { p.podsetnik = e.target.value; sacuvaj(); } }, p.podsetnik || "")),
        h("p", { class: "opis" }, `Kupac: ${p.kupacNaziv || p.naziv || "–"} · telefon: ${p.telefon || "–"} · rok: ${p.rok || "–"} (menja se u koraku 1). Kontakt i napomena za PDF: ⚙ Podešavanja${s.kontaktPDF ? " (" + s.kontaktPDF + ")" : ""}.`));
}
const ucitajLogo = () => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "ikone/logo.png"; });
async function podaciStampe(p, m, zadnji, zaKupca = false) {
    if (p.vrsta === "spoljni") return { plan: null, r: await obracunSpoljnog(p, zaKupca), logo: await ucitajLogo(), s: podesavanja(), datum: new Date().toLocaleDateString("sr-RS") };
    if (p.vrsta === "garderober") return { plan: null, r: (await podaciGarderobera(p, zaKupca)).r, logo: await ucitajLogo(), s: podesavanja(), datum: new Date().toLocaleDateString("sr-RS") };
    const plan = (zadnji && zadnji.plan) || planProjekta(p);
    const r = (!zaKupca && zadnji && zadnji.r) || obracunaj(plan, m, await ceneOkova(), { ...opcijeCene(p), ...obracunIzPodesavanja(), zaKupca, kantDelta: kantDeltaKuhinje(plan, m, p.kantIzmene), plocaDelta: plocaDeltaKuhinje(plan, m, p.kantIzmene), ...(p.kantIzmene && Object.keys(p.kantIzmene).length ? { krojnaKuhinje: (pl, mt) => krojnaListaT(primeniKantIzmene(modelKuhinjeT(pl, mt, {}), p.kantIzmene)) } : {}), rucice: (p.planOpcije || {}).rucice, ploca: (p.planOpcije || {}).ploca, plocaTip: (p.planOpcije || {}).plocaTip, uredjajiSifre: uredjajiSaSifrom(p) });
    return { plan, r, logo: await ucitajLogo(), s: podesavanja(), datum: new Date().toLocaleDateString("sr-RS") };
}
// spoljne mere za sve PDF izveštaje (mm): SketchUp skica, garderober (zidovi, dubina, visina), kuhinja (zidovi, visina prostora)
function spoljneMere(p) {
    const mm = v => Math.round((Number(v) || 0) * 10), z = a => a.filter(v => Number(v) > 0).map(v => mm(v) + " mm").join(" + ");
    if (p.vrsta === "spoljni") { const m = p.skice && p.skice.mere; return m ? `širina ${mm(m.sirina)} × dubina ${mm(m.dubina)} × visina ${mm(m.visina)} mm` : ""; }
    if (p.vrsta === "garderober") { const g = p.garderober || {}; return g.duzina ? `${g.oblik === "L" ? "zidovi " + z([g.duzina, g.duzina2]) : "širina " + mm(g.duzina) + " mm"} × dubina ${mm(g.dubina || 60)} mm × visina ${mm((p.visina || 0) - 2)} mm` : ""; }
    if (p.vrsta === "kupac") return "";
    const o = p.planOpcije || {}, ob = (p.mere || {}).oblik || o.oblik, zid = z([o.duzina, o.duzina2, o.duzina3].slice(0, ob === "U" ? 3 : ob === "L" ? 2 : 1));
    return [zid ? "zidovi " + zid : "", p.visina ? `visina prostora ${mm(p.visina)} mm` : ""].filter(Boolean).join(" · ");
}
const metaKupca = (p, datum, radionica = false) => ({ meta: [["Kupac", p.kupacNaziv || (p.vrsta === "kupac" || !p.kupacNaziv ? p.naziv : "") || "Nije naveden"], ...(p.kupacNaziv && p.vrsta !== "kupac" ? [["Projekat", p.naziv || ikonaStavke(p)]] : []), ["Spoljne mere", spoljneMere(p)], ...(radionica ? [] : [["Telefon kupca", p.telefon || "Nije naveden"], ["Rok isporuke", p.rok || ROK_TEKST]]), ["Datum", datum]] });
const din0 = n => Math.round(n || 0).toLocaleString("sr-RS");
const kol2 = n => String(Math.round((n || 0) * 100) / 100).replace(".", ",");
// dezeni kuhinje za PDF (sličica, gde se koristi, šifra i naziv)
const oblogaDezeniPdf = model => Object.entries(model.materijali || {}).filter(([k]) => /^oz:/.test(k)).map(([, m]) => ({ gde: "Obloga zida", sifra: m.sifra, naziv: m.naziv }));   // samo dezeni koji su na oblozi
function dezeniZaPdf(m) {
    const nazivD = d => nazivDezena(d, true).replace(/^(Univer|Radna ploča|Radna ploca|Compact( radna ploča| radna ploca)?|MDF|HDF|Lakirana iverica( ps)?|Iverica)\s+/i, "");   // bez šifre i debljine (pišu se posebno)
    return [[m.gornji ? "Frontovi – donji" : "Frontovi", m.front], ...(m.gornji ? [["Frontovi – gornji", m.gornji]] : []), ["Radna ploča", m.radna], ["Deko maske i lajsne – donje", m.deko], ...(m.dekoGornji !== m.deko ? [["Deko maske i lajsne – gornje", m.dekoGornji]] : []), ...(m.obloga ? [["Obloga zida", m.obloga]] : []), ...(m.oz ? Object.entries(m.oz).filter(([k]) => Object.values(m.oblogeZida.zidovi).some(z => z.tip === "ploce" ? k === "ploce" : k !== "ploce")).map(([, d]) => ["Obloga zida", d]) : []), ["Korpus", m.korpus]]
        .filter(([, d]) => d).map(([gde, d]) => ({ gde, sifra: d.s, naziv: nazivD(d) + (d.d ? ` · ${String(d.d).replace(".", ",")} mm` : ""), img: d.img || d.slika }));
}
const VRSTA_GARDEROBERA = { sipka: "šipka", police: "police", "sipka-fioke": "šipka i fioke", fioke: "fioke", tv: "TV niša" };
const elementiGarderobera = d => d.plan.zidovi.flatMap(z => z.korpusi.map((k, i) => [z.kljuc, k.slepi ? "Ugaoni korpus (police)" : `Korpus ${i + 1} – ${VRSTA_GARDEROBERA[k.vrsta] || k.vrsta}`, Math.round(k.sirina * 10) + " mm"]));
const elementiKuhinje = plan => plan.zidovi.flatMap(z => [...z.donjiRed.filter(e => !e.deko && (!e.prazno || e.maska || e.stub || e.frizider)), ...z.gornjiRed.filter(e => !e.deko)].map(e => [z.kljuc, e.naziv, Math.round(e.sirina * 10) + " mm"]));
// ponuda za kupca: samo 3D slika „👤 Za kupca“ i dezeni kao tekst. Ako uređaj ne može 3D (nema WebGL 2) ili stari projekat nema 3D podatke: jedan crtež izgleda.
async function crteziZaKupca(p, m, plan) {
    const { svgUSliku } = await import("./izvestaj.js");
    // dezeni u ponudi (traženo 21.12.): spisak korišćenih dezena sa sličicom, bez objašnjenja gde idu (isti dezen jednom)
    const dezeniTekst = l => { const vid = new Set(), sv = (DEZENI && DEZENI.dezeni) || [];
        const out = l.filter(d => d.sifra && !vid.has(d.sifra) && vid.add(d.sifra)).map(d => { const x = sv.find(q => q.s === d.sifra); return { sifra: d.sifra, naziv: d.naziv, img: d.img || (x && (x.img || x.slika)) || null }; });
        return out.length ? [{ naslov: "Dezeni" }, { dezeni: out }] : []; };
    const prikaz = async (slika3d, crtez) => { let s = null; try { s = await slika3d(); } catch (e) { console.error(e); } if (!s) try { s = await crtez(); } catch (e) { } return s ? [{ naslov: "3D prikaz", slika: s, maxH: 700 }] : []; };
    if (p.vrsta === "spoljni") return [...await prikaz(() => p.skice && p.skice.p3 && p.skice.p3.length ? kupacSkice(p, true) : null, async () => ((await blokoviSkice(p)).find(x => x.slika) || {}).slika), ...dezeniTekst(await dezeniSpoljnogZaPdf(p))];
    const b = [];
    if (p.vrsta === "garderober") {
        const d = await podaciGarderobera(p);
        b.push(...await prikaz(() => kupacModela(d.model, { projekat: p, plan: d.plan, m: d.m, visina: p.visina, samoSlika: true }), () => svgUSliku(crtajGarderober(d.plan, d.model, { saVratima: true }), 1400)));
        b.push(...dezeniTekst([{ gde: "Frontovi, maske i lajsne", sifra: d.m.front.s, naziv: d.m.front.n }, { gde: "Korpus", sifra: "W908 SM", naziv: "Univer bela osnovna" }, ...oblogaDezeniPdf(d.model)]),
            { tekst: d.plan.klizni ? "Klizna vrata." : "Vrata na šarkama.", vel: 19 });
        return b;
    }
    if (!plan) return b;
    const opts = { deko: m.deko, dekoGornji: m.dekoGornji, obloga: m.obloga };
    b.push(...await prikaz(() => kupacPlana(plan, m, p.naziv, true, p), () => svgUSliku(crtajPerspektiva(plan, m.front, m.gornji, m.radna, "render", opts), 1400)), ...dezeniTekst(dezeniZaPdf(m)));
    return b;
}
// 📐 iskorišćenost tabli za PDF: po dezenu broj tabli, šta se naplaćuje, višak i moguća doplata za otpad
function blokTabli(table, { kupac = false } = {}) {
    const l = (table || []).filter(t => t.table > 0);
    if (!l.length) return [];
    const visak = l.filter(t => !t.naplacujeSeCela);
    if (kupac) return visak.length ? [{ tekst: "Korisni višak pločastog materijala (ne ulazi u cenu): " + visak.map(t => `${t.materijal} – ${String(t.visakM2).replace(".", ",")} m²`).join("; ") + ". Za višak je moguća doplata za otpad.", okvir: true, vel: 18 }] : [];
    return [{ naslov: "Iskorišćenost tabli" }, { tekst: l.map(opisTable).join("\n"), vel: 18 },
        ...l.flatMap(t => t.korisni.length || t.nekorisni.length ? [{ tekst: `${t.materijal}: korisni viškovi ${t.korisni.map(o => `${Math.round(o.a * 10)} × ${Math.round(o.b * 10)}`).join(", ") || "–"} · nekorisni ${t.nekorisni.map(o => `${Math.round(o.a * 10)} × ${Math.round(o.b * 10)}`).join(", ") || "–"}`, vel: 15, boja: "#555" }] : []),
        { tekst: `Pravilo (kao Wintable): za naplatu = sve table − korisni viškovi. Korisni višak: najmanje ${podesavanja().visakMinDuz || 60} cm duž table i ${podesavanja().visakMinSir || 100} cm preko širine table; manji ostaci, okrajak (10 mm) i rez (4 mm) se naplaćuju.`, vel: 16, boja: "#555" }];
}
// 🧾 ponuda za kupca (interno = false): crteži, dezeni i cena · 📊 interni obračun (interno = true): samo novac
const blokIzvodjaca = s => ({ tekst: ["Izvođač: MiSt Enterijer – nameštaj po meri", (s.firmaPDF || "").trim(), s.kontaktPDF ? "Telefon: " + s.kontaktPDF : ""].filter(Boolean).join("\n"), okvir: true, vel: 19 });
const blokNapomenePonude = s => ({ tekst: [s.napomenaPDF ? "Napomena: " + s.napomenaPDF : "", "ℹ " + NAPOMENA_PONUDE].filter(Boolean).join("\n"), okvir: true, vel: 18 });
async function stampaPonude(p, m, zadnji, interno) {
    const { pdfDokument } = await import("./izvestaj.js"), { b, logo } = await blokoviPonude(p, m, zadnji, interno);
    const blob = await pdfDokument({ naslov: "MiSt Enterijer", podnaslov: podnaslovPdf(p, interno ? "INTERNI OBRAČUN I NABAVKA" : "PONUDA ZA KUPCA"), izgled: interno ? "" : "ponuda", logo, blokovi: b });
    sacuvajBlob(blob, imePdf(p, interno ? "interni-obracun" : "ponuda"));
}
// zbirno: bez zaglavlja i opšte napomene (u zbirnoj ponudi idu jednom, za sve projekte)
async function blokoviPonude(p, m, zadnji, interno, zbirno = false) {
    const { plan, r, logo, s, datum } = await podaciStampe(p, m, zadnji, !interno);
    const b = [];
    if (!zbirno) { if (!interno) b.push(blokIzvodjaca(s)); b.push(metaKupca(p, datum)); }
    if (!interno) { b.push(...await crteziZaKupca(p, m, plan)); if (r.ledOpis) b.push({ naslov: "LED rasveta" }, { tekst: r.ledOpis.kupac, vel: 19 }); }
    else b.push(...blokoviNabavke(await nabavkaSaIzmenama(p, r)));
    const grupe = [...new Set(r.stavke.map(x => x.grupa))], zbir = g => r.stavke.filter(x => x.grupa === g).reduce((a, x) => a + x.iznos, 0);
    const fz = r.fin || {}, avansR = redoviAvansa(p, ukupnoZaKupca(r), r.kurs);
    const nasl = { naslov: interno ? "Obračun" : "Cena", zajedno: true };
    if (interno && r.fin) b.push({ ...nasl, tabela: { kolone: [[800, false], [280, true]], redovi: [
        ["1. Pločasti materijali sa kantom" + (fz.kupac && p.ceneOpcije?.rucnoPlocasti != null ? ` (za kupca ručno ${din0(fz.kupac.fin.plocasti)} Din)` : ""), din0(fz.plocasti) + " Din"],
        ["2. Zbir okova" + (Number(p.ceneOpcije?.okovProc) ? ` (+${p.ceneOpcije.okovProc}%)` : "") + (fz.kupac && p.ceneOpcije?.rucnoOkov != null ? ` (za kupca ručno ${din0(fz.kupac.fin.okov)} Din)` : ""), din0(fz.okov) + " Din"],
        ...[["3. Staklo i ogledala", fz.staklo], ["4. Metalne konstrukcije", fz.metal], ["5. Plastifikacija", fz.plast], ["6. Tapacirani elementi", fz.tapacirani], ["7. Izrada projekta", fz.izradaProjekta]].map(([n, v]) => [n, din0(v) + " Din"]),
        [`8. Prevoz${r.km ? ` (${String(r.km).replace(".", ",")} km)` : ""}${fz.kupac && p.ceneOpcije?.rucnoPrevoz != null ? ` (za kupca ručno ${din0(fz.kupac.prevoz)} Din)` : ""}`, din0(fz.prevoz) + " Din"],
        ...(fz.dodatno ? [["Ostale naplate", din0(fz.dodatno) + " Din"]] : []),
        { podebljano: true, celije: ["Ostalo (staklo, metal, plastifikacija, tapacirani, prevoz, izrada projekta)", din0(fz.ostalo) + " Din"] },
        { podebljano: true, celije: ["Materijal zbirno", din0(fz.materijalZbirno) + " Din"] },
        [`Zarada (${r.procenat}%)`, din0(r.izrada) + " Din"],
        { podebljano: true, celije: ["UKUPNO Din", din0(r.ukupno) + " Din"] },
        ...(fz.kupac ? [{ podebljano: true, celije: ["UKUPNO za kupca (sa ručnim iznosima)", din0(fz.kupac.ukupno) + " Din"] }] : []),
        ...(r.kurs ? [{ podebljano: true, celije: ["UKUPNO Eur", `${din0(r.ukupno / r.kurs)} € (kurs ${String(r.kurs).replace(".", ",")})`] }] : []), ...avansR] } });
    else b.push({ ...nasl, tabela: { kolone: [[800, false], [280, true]], redovi: [
        ...grupe.map(g => [g, din0(zbir(g)) + " Din"]),
        { podebljano: true, celije: [interno ? "Zbir materijala (osnovica za zaradu)" : "Zbir materijala", din0(r.materijal) + " Din"] },
        [interno ? `Zarada – izrada i montaža (${r.procenat} %)` : "Izrada i montaža", din0(r.izrada) + " Din"],
        p.kupacId && !r.prevoz ? ["Prevoz", "u zbirnoj ponudi"] : [r.km ? `Prevoz (${String(r.km).replace(".", ",")} km)` : "Prevoz", din0(r.prevoz) + " Din"],
        ...(r.dodatno ? [["Dodatne naplate", din0(r.dodatno) + " Din"]] : []),
        ...(r.izradaProjekta ? [["Izrada projekta", din0(r.izradaProjekta) + " Din"]] : []),
        { podebljano: true, celije: ["UKUPNO Din", din0(r.ukupno) + " Din"] },
        ...(r.kurs ? [{ podebljano: true, celije: [interno ? "UKUPNO Eur" : "UKUPNO Eur (orijentaciono)", `${interno ? "" : "~ "}${din0(r.ukupno / r.kurs)} € (kurs ${String(r.kurs).replace(".", ",")})`] }] : []), ...avansR] } });
    b.push(...blokTabli(interno && (p.krojnaIzmene || p.krojnaTable) ? (p.krojnaIzmene ? (await nabavkaSaIzmenama(p, r)).table : tableIzKrojne(await krojnaOsnovna(p), [], p.krojnaTable)) : r.table, { kupac: !interno }));
    if (!interno) {
        if (p.komentar) b.push({ naslov: "Komentar" }, { tekst: p.komentar, okvir: true });
        if (!zbirno) b.push(blokNapomenePonude(s));
    } else if (p.podsetnik) b.push({ naslov: "Podsetnik" }, { tekst: p.podsetnik, okvir: true });
    return { b, logo };
}
// pun naziv okova u obračunu: isti za sve vrste projekata (snaga, boja i širina iza „·“ ostaju)
const punNazivOkova = x => { if (!x.artikal || String(x.naziv).includes("\n")) return x.naziv; const o = opisNabavke({ artikal: x.artikal, dodatak: (/( · .*)$/.exec(x.naziv) || [])[1] || (/(\d+ cm)$/.exec(x.naziv) ? " · za korpus širine " + RegExp.$1 : "") }, naziviArtikala()); return o.naziv + (o.opis ? "\n" + o.opis : ""); };
// 📦 nabavka (deo internog obračuna): sav materijal i okov po grupama, sa količinama i cenama (okov na kraju)
function blokoviNabavke(r) {
    const b = [];
    const grupe = [...new Set(r.stavke.map(x => x.grupa))].sort((a, c) => (a === "Okov") - (c === "Okov"));
    let rb = 0;
    for (const g of grupe) {
        const st = r.stavke.filter(x => x.grupa === g);
        b.push({ naslov: g, uzTabelu: true }, { tabela: { vel: 18, prelom: 1, zaglavlje: ["Rb.", "Stavka", "Količina", "Cena po jed.", "Ukupno"], kolone: [[70, false], [500, false], [170, true], [170, true], [170, true]],
            redovi: [...st.map(x => [++rb, g === "Okov" ? punNazivOkova(x) : x.naziv, `${kol2(x.kol)} ${x.jed}`, din0(x.cena) + " Din", din0(x.iznos) + " Din"]),
                { podebljano: true, celije: ["", "Zbir – " + g, "", "", din0(st.reduce((a, x) => a + x.iznos, 0)) + " Din"] }] } });
    }
    b.push({ tabela: { kolone: [[880, false], [200, true]], redovi: [{ podebljano: true, celije: ["UKUPNO za nabavku", din0(r.materijal) + " Din"] }] } });
    if (r.razlikaKroja) b.push({ tekst: `Ploče prebačene u pregledu krojne liste: nabavka ${r.razlikaKroja < 0 ? "manja" : "veća"} za ${din0(Math.abs(r.razlikaKroja))} Din (cena za kupca nije menjana).`, vel: 18, boja: "#222" });
    if (r.nemaCene && r.nemaCene.length) b.push({ tekst: "Bez cene u cenovniku (nabaviti, cena nije uračunata): " + r.nemaCene.join(", "), vel: 18, boja: "#222" });
    return b;
}
// ===== 📋 Pregled krojne liste pre izvoza: deo (ili samo deo komada) na drugu ploču + raspored delova na tablama =====
// Izmene se pamte u projektu (p.krojnaIzmene: ključ reda → [{ kom, dz }]) i važe za PDF krojnu listu, CSV, formatizer/Wintable i nabavku.
const IVICE = ["d1", "d2", "s1", "s2"];
const kljucKroja = r => [r.materijal, r.naziv, Math.round(r.duzina * 10), Math.round(r.sirina * 10), r.debljina, ...(r.spojeno || r.spoj ? [] : IVICE.map(s => (r.kant || {})[s] || "")), ...(r.dodata ? [r.dodata] : [])].join("|");
// spojeni deo 2×18 = 36 mm nikad nije radna ploča (38 mm iz fabrike): materijal radne ploče → univer 18 mm iste šifre
async function krojnaSpoljnogApp(delovi, opts) {
    const svi = (await dezeni()).dezeni, lista = krojnaSpoljnog(delovi || [], opts);
    return lista.map(r => {
        if (!r.spojeno && r.spoj !== "gornja") return r;
        const kand = svi.filter(d => d.s && String(r.materijal || "").startsWith(d.s + " ")), duz = Math.max(0, ...kand.map(d => d.s.length)), sif = kand.find(d => d.s.length === duz)?.s;
        const radna = /radna/i.test(r.materijal || "") || (kand.length > 0 && kand.filter(d => d.s === sif).every(d => tipPloce(d) === "R"));
        if (!radna) return r;
        const u18 = sif && svi.find(d => d.s === sif && tipPloce(d) !== "R" && Math.abs((d.d || 18) - 18) < 1);
        if (!u18) return { ...r, napomena: "⚠ spojeni deo ima materijal radne ploče – izaberite ploče 18 mm" };
        const ist = lista.find(y => !y.spojeno && !/radna/i.test(y.materijal || "") && String(y.materijal || "").startsWith(u18.s + " ") && Math.abs((y.debljina || 1.8) - 1.8) < 0.1);
        return { ...r, materijal: ist ? ist.materijal : `${u18.s} ${nazivDezena(u18)}`, sifra: u18.s, _dz: u18, radna: false };
    });
}
const imeDezenaKroja = d => `${d.s} ${nazivDezena(d)}`;
const podelaDelova = p => (p.ceneOpcije || {}).podela || null;
const saRucnim = (lista, p) => saDodatim(lista, p.ceneOpcije || {}, nazivDezena);   // ➕ krojna lista sa ručno dodatim pločama
function primeniIzmeneKroja(lista, izm, trake, podela = null) {
    lista = primeniPodelu(lista, podela);
    izm = izm || {}; trake = trake || {};
    if (!Object.keys(izm).length && !Object.keys(trake).length) return lista;
    const ostalo = {}; for (const [k, l] of Object.entries(izm)) ostalo[k] = l.map(z => z.kom);
    const out = [];
    for (let r of lista) {
        const k = kljucKroja(r);
        if (trake[k] && !((r.spojeno || r.spoj) && !Object.keys(r.kant || {}).length)) r = { ...r, kant: Object.fromEntries(IVICE.filter(s => trake[k][s]).map(s => [s, trake[k][s]])) };   // traka po ivici izabrana u pregledu (spojenima za mašinu se kant ne šalje)
        const l = izm[k];
        if (!l) { out.push(r); continue; }
        let kom = r.kom;
        l.forEach((z, i) => {
            const n = Math.min(kom, ostalo[k][i]); if (!(n > 0) || !z.dz) return;
            ostalo[k][i] -= n; kom -= n;
            const ist = lista.find(y => !y.radna && String(y.materijal).startsWith(z.dz.s + " ") && Math.abs((y.debljina || 1.8) * 10 - (z.dz.d || 18)) < 1);   // isti dezen već u projektu: ista tabla
            const x = { ...r, kom: n, ...(z.uloga ? { naziv: `${r.naziv} (${z.uloga === "gornja" ? "gornja ploča" : "donja ploča"})` } : {}), materijal: ist ? ist.materijal : imeDezenaKroja(z.dz), sifra: z.dz.s, nazivMat: nazivDezena(z.dz), _dz: z.dz, grain: ["D", "K", "T"].includes(z.dz.v) ? 1 : 0, zamena: r.materijal, zamenaDeb: r.debljina, ...(z.dz.d ? { debljina: z.dz.d / 10 } : {}) };
            if (r.kol != null && !r.spojeno) x.kol = n;
            delete x.radna; if (tipPloce(z.dz) === "R") x.radna = true;
            out.push(x);
        });
        if (kom > 0) out.push(kom === r.kom ? r : { ...r, kom, ...(r.kol != null && !r.spojeno ? { kol: kom } : {}) });
    }
    return out;
}
async function krojnaOsnovna(p) {
    if (p.vrsta === "spoljni") return primeniPodelu(saRucnim(await krojnaSpoljnogApp(p.delovi || []), p), podelaDelova(p));
    const pk = await paketProjekta(p, { saSlikama: false });
    return primeniPodelu((pk && pk.krojnaLista) || [], podelaDelova(p));
}
let brojSare = 0;
// crtež jedne table: delovi na svojim mestima (mere u mm), prebačeni delovi narandžasti; klik na deo – naziv
function svgTable(t, i) {
    const [L, W] = t.tabla, esc = s => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
    let s = `<svg viewBox="-1 -1 ${L + 2} ${W + 2}" class="tabla-crtez" xmlns="http://www.w3.org/2000/svg"><rect x="0" y="0" width="${L}" height="${W}" fill="#C9D0DA" stroke="#8a7a5c" stroke-width="0.5"/>`;
    // naplaćen ostatak (okrajak, rez, mali ostaci) = crvene kose linije; nenaplaćen (korisni višak) = zeleno sa merom
    const sara = `nap${++brojSare}`; s += `<defs><pattern id="${sara}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#f3d3cd"/><rect width="1.5" height="5" fill="#d0665a"/></pattern></defs><rect x="0" y="0" width="${L}" height="${W}" fill="url(#${sara})" stroke="#8a7a5c" stroke-width="0.5"/>`;
    for (const o of (t.korisni || []).filter(o => o.tabla === i)) { const tx = `${Math.round(o.a * 10)}×${Math.round(o.b * 10)}`, uz = o.b > o.a * 1.3, [d, v] = uz ? [o.b, o.a] : [o.a, o.b], fs = Math.max(3, Math.min(v * 0.22, d / 13, 11)), cx = o.x + o.a / 2, cy = o.y + o.b / 2;
        s += `<g data-naziv="NE NAPLAĆUJE SE – korisni višak ${tx} mm"><rect x="${o.x}" y="${o.y}" width="${o.a}" height="${o.b}" fill="#bfe3c4" stroke="#2e7d3c" stroke-width="0.8"/><g font-size="${fs}" font-weight="700" text-anchor="middle" fill="#17512a"${uz ? ` transform="rotate(-90 ${cx} ${cy})"` : ""}><text x="${cx}" y="${cy - fs * 0.2}">NE NAPLAĆUJE SE</text><text x="${cx}" y="${cy + fs}">${tx}</text></g></g>`; }
    for (const d of t.raspored[i] || []) {
        const tx = `${Math.round(d.a * 10)}×${Math.round(d.b * 10)}`, fs = Math.max(1.6, Math.min(d.b * 0.32, d.a / (tx.length * 0.62), 7));
        s += `<g data-naziv="${esc(d.naziv)} – ${tx} mm"><rect x="${d.x}" y="${d.y}" width="${d.a}" height="${d.b}" fill="${d.zamena ? "#e8a55a" : "#d9c39b"}" stroke="#6b5636" stroke-width="0.35"/>`
            + `<text x="${d.x + d.a / 2}" y="${d.y + d.b / 2 + fs * 0.35}" font-size="${fs}" text-anchor="middle" fill="#2a1d10">${tx}</text></g>`;
    }
    const el = h("div", { class: "tabla-omot" }); el.innerHTML = s + "</svg>";
    el.onclick = e => { const g = e.target.closest("g[data-naziv]"); if (g) poruka("📐 " + g.dataset.naziv); else el.classList.toggle("uvecano"); };
    return el;
}
// ⛔ deo koji ne staje na tablu: krojna lista se ne šalje dok se ne reši (traženo 23.12.) – deo se vidi u nacrtu, a može da se podeli na dva jednaka
async function velikiDeloviProjekta(p) {
    const lista = primeniIzmeneKroja(await krojnaOsnovna(p).catch(() => []), p.krojnaIzmene, p.krojnaTrake); await dezeni();
    return tableIzKrojne(lista, [], p.krojnaTable).filter(t => t.dezen).flatMap(t => (t.velikiDelovi || []).map(r => ({ r, t })));
}
async function podeliDeo(p, r) {
    const izvor = { ...r, materijal: r.zamena || r.materijal, naziv: String(r.naziv).replace(/ \((gornja|donja) ploča\)$/, "") }, k = kljucPodele(izvor), mm = v => String(Math.round(v * 20) / 2).replace(".", ","), co = p.ceneOpcije = p.ceneOpcije || {};
    const izvorni = (await krojnaOsnovna(p)).filter(x => kljucPodele(x) === k), od = Object.keys(co.podela || {}).find(q => { const a = q.split("|"); return izvor.naziv.startsWith(a[1] + " – ") && a[0] === izvor.materijal; });
    co.podela = { ...(co.podela || {}), [k]: { naziv: izvor.naziv, mere: `${mm(r.duzina)} × ${mm(r.sirina)}`, ...(od ? { od } : {}) } };
    for (const x of izvorni) { const s = kljucKroja(x), polovine = prepolovi(x);   // izmene ploče i traka za taj deo prelaze na obe polovine
        if ((p.krojnaIzmene || {})[s]) { for (const y of polovine) p.krojnaIzmene[kljucKroja(y)] = p.krojnaIzmene[s].map(z => ({ ...z })); delete p.krojnaIzmene[s]; }
        if ((p.krojnaTrake || {})[s]) { const novi = prepolovi({ ...x, kant: p.krojnaTrake[s] }); polovine.forEach((y, i) => { p.krojnaTrake[kljucKroja(y)] = novi[i].kant; }); delete p.krojnaTrake[s]; } }
    await projekti.sacuvaj(p);
}
// ceo nacrt u 3D, a deo koji ne staje označen plavo
async function nacrtDela(p, r) {
    try {
        const b = await dezeni(), pk = p.vrsta === "spoljni" ? null : await paketProjekta(p, { saSlikama: false }), iz = pk ? pk.model && izvor3dModela(pk.model, b.dezeni) : p.skice && p.skice.p3 && p.skice.p3.length ? izvor3dSkice(p, b.dezeni) : null; if (!iz) return null;
        const cilj = [r.duzina, r.sirina].sort((x, y) => x - y), osnovno = String(r.naziv).split(" – ")[0].toLowerCase();
        const mereP = x => { const q = x.src.box ? [x.src.box[1] - x.src.box[0], x.src.box[3] - x.src.box[2], x.src.box[5] - x.src.box[4]] : x.deo ? [x.deo.duzina, x.deo.sirina, x.deo.debljina] : String(x.src.k).split("|").slice(-3).map(v => v / 10); return q.map(Number).sort((a, c) => a - c).slice(1); };
        const isti = x => mereP(x).every((v, i) => Math.abs(v - cilj[i]) < 0.11), el = pregled3d(iz.podaci, { bojaKanta: iz.boja, klasa: "p3-mini" }), nadjeni = iz.podaci.ploce.filter(isti), x = nadjeni.find(q => String(q.naziv || "").toLowerCase().includes(osnovno)) || nadjeni[0];
        if (!x) return null;
        obojPloce(el, iz.dezenZa); setTimeout(() => el.v3.istakni(x, { skok: false, isti }), 60);
        return h("figure", { class: "skica-fig skica-3d-fig veliki-deo-3d" }, el, h("figcaption", { class: "sitno" }, "Plavo = deo koji ne staje na tablu. Prevucite za okretanje."));
    } catch (e) { console.error(e); return null; }
}
let podeljenDeo = false;
// ⛔ mere koje u MIST Merenju nisu potvrđene zaustavljaju krojnu listu i fajl za mašinu (odluke 5 i 9): spisak, pa „Ipak napravi“; crtež, 3D i ponuda rade
async function nepotvrdjenoProjekta(p) {
    const m = izMerenjaP(p); if (!m || !(m.nepotvrdjeno || []).length) return [];
    const nos = await nosilacMerenja(p), z = nos && nos.merenjeStana && nos.merenjeStana.zapis;
    return Mer.josNepotvrdjeno(m.nepotvrdjeno, p.merenje && p.merenje.id, z);
}
async function proveriNepotvrdjeno(p) {
    const l = await nepotvrdjenoProjekta(p); if (!l.length) return true;
    const nos = await nosilacMerenja(p), z = nos && nos.merenjeStana && nos.merenjeStana.zapis, sif = l.map(q => q.sifra), zid = z && z.id === p.merenje.id ? sviZidovi(z).filter(k => sif.some(s => s === "ZID-" + k || s.startsWith(`ZID-${k}/`))) : [];
    const da = await new Promise(ok => { let gotovo = false; const kraj = v => { gotovo = true; li.remove(); ok(v); };
        const li = otvoriList("⛔ Mere nisu potvrđene",
            h("div", { class: "obr-greska" }, h("b", {}, `${p.naziv ? p.naziv + ": " : ""}krojna lista čeka`), h("p", {}, "Ovo je u merenju uneto okvirno, a po takvim merama ne bi trebalo krojiti:"), h("ul", { class: "saveti" }, ...l.map(q => h("li", {}, h("b", {}, q.ime), q.mere.length ? ` – ${q.mere.join(", ")}` : "")))),
            ...zid.map(k => crtezZida(z, k, { biraj: sif, izabran: Object.fromEntries(sif.map(s => [s, "potvrditi"])), naIzbor: () => {} })),
            h("p", { class: "sitno" }, "Izmerite u MIST Merenju i ponovo učitajte merenje kod kupca. Ako ipak nastavite, spisak ostaje odštampan na krojnoj listi."),
            h("button", { class: "dugme", onclick: () => kraj(false) }, "📐 Prvo ću izmeriti"),
            h("button", { onclick: () => kraj(true) }, "⚠ Ipak napravi krojnu listu"));
        li.zatvori = () => { if (!gotovo) { gotovo = true; ok(false); } }; });
    if (!da) poruka("⛔ Krojna lista nije napravljena: mere nisu potvrđene.");
    return da;
}
// za vrh krojne liste (PDF): šta nije potvrđeno, po projektima
async function blokNepotvrdjenog(projekti) {
    const l = []; for (const p of projekti) { const n = await nepotvrdjenoProjekta(p); if (n.length) l.push(`${projekti.length > 1 ? (p.naziv || "projekat") + " – " : ""}${tekstNepotvrdjenog(n)}`); }
    return l.length ? [{ tekst: "⚠ KROJENO PO NEPOTVRĐENIM MERAMA: " + l.join("; ") + ".", okvir: true, vel: 19 }] : [];
}
async function resiVelikeDelove(p) {
    for (;;) {
        const l = await velikiDeloviProjekta(p); if (!l.length) return true;
        const { r, t } = l[0], dz = t.dezen, pola = prepolovi(r), nacrt = await nacrtDela(p, r), mm = v => String(Math.round(v * 20) / 2).replace(".", ",");
        const crt = (x, kol) => crtezKomada({ naziv: x.naziv, dezen: t.materijal, dz, duzina: x.duzina, sirina: x.sirina, debljina: x.debljina, kant: x.kant || {}, sifra: dz.s, god: imaPravacD(dz) ? "d" : null, kol });
        const izbor = await new Promise(ok => { let gotovo = false; const kraj = v => { gotovo = true; li.remove(); ok(v); };
            const li = otvoriList("⛔ Nije rešeno: deo ne staje na tablu",
                h("div", { class: "obr-greska" }, h("b", {}, `${p.naziv ? p.naziv + ": " : ""}${r.naziv} ${mm(r.duzina)} × ${mm(r.sirina)} mm – ${r.kom || 1} kom`), h("p", {}, `${t.materijal}: tabla je ${Math.round(t.tabla[0] * 10)} × ${Math.round(t.tabla[1] * 10)} mm. Krojna lista se ne šalje dok se ovo ne reši.${l.length > 1 ? ` Ima još ${l.length - 1} takvih delova – idu jedan po jedan.` : ""}`)),
                nacrt, h("h2", {}, "Kako je sada"), crt(r, r.kom || 1), h("h2", {}, "Posle podele na dva jednaka"), ...pola.map(x => crt(x, r.kom || 1)),
                h("p", { class: "sitno" }, "Na mestu spoja nema trake. Podela važi za obračun i krojnu listu; nacrt i SketchUp model ostaju isti. Vraća se u 🧮 Obračunu."),
                h("button", { class: "dugme", onclick: () => kraj("podeli") }, `✂ Podeli na dva jednaka (2 × ${mm(Math.max(r.duzina, r.sirina) / 2)} mm)`),
                h("button", { onclick: () => kraj(null) }, "✎ Izmeniću sam – ne šalji krojnu listu"));
            li.zatvori = () => { if (!gotovo) { gotovo = true; ok(null); } }; });
        if (!izbor) { poruka(`⛔ Krojna lista nije poslata: ${r.naziv} ${mm(r.duzina)} × ${mm(r.sirina)} ne staje na tablu.`); return false; }
        await podeliDeo(p, r); podeljenDeo = true;
    }
}
async function pregledSaProverom(p, dugme) {   // provera pre pregleda i još jednom posle (deo može da se prebaci na manju tablu)
    try { return await proveriNepotvrdjeno(p) && await resiVelikeDelove(p) && await pregledKrojne(p, dugme) && await resiVelikeDelove(p); }
    finally { if (podeljenDeo) { podeljenDeo = false; setTimeout(prikazi, 0); } }
}
// otvara pregled; dugme = tekst dugmeta za izvoz (npr. „Sačuvaj PDF“). Vraća true kad se klikne to dugme, false kad se odustane.
// grupa: { stavke } – zbirni pregled svih projekata kupca (traženo 24.12.); svaka izmena se pamti u projektu čiji je deo
async function pregledKrojne(p, dugme = "", grupa = null) {
    const svi_p = grupa ? grupa.stavke : [p], imeP = x => x.naziv || ikonaStavke(x);
    const ucitaj = async () => (await Promise.all(svi_p.map(async x => (await (grupa ? krojnaOsnovna(x).catch(() => []) : krojnaOsnovna(x))).map(r => ({ ...r, _p: x }))))).flat();
    await dezeni(); const kan = grupa ? jedanNazivDezena() : m => m, mereTabli = () => grupa ? spojiMereTabli(svi_p, kan) : p.krojnaTable;
    // druga mera table: upisuje se svakom projektu koji ima taj dezen, pod nazivom kako ga taj projekat piše
    const naziviMat = (q, mat) => [...new Set([...osnovna.filter(r => r._p === q).map(r => r.materijal), ...Object.keys(q.krojnaTable || {}), ...(grupa ? [] : [mat])])].filter(m => kan(m) === mat);
    let osnovna = await ucitaj(), uProjektu = [], trakeProj = [], promenaCene = false;
    if (!osnovna.length) { poruka(grupa ? "Nijedan projekat još nema krojnu listu." : p.vrsta === "spoljni" ? "Projekat nema ploča za krojnu listu." : "Prvo izaberite raspored i dezene."); return false; }
    const svi = (await dezeni()).dezeni, nep = [...new Set((await Promise.all(svi_p.map(x => nepotvrdjenoProjekta(x)))).flat())];
    const spremi = () => {
        uProjektu = [...new Map(tableIzKrojne(osnovna, []).map(t => t.dezen).filter(Boolean).map(d => [d.s + "|" + d.d, d])).values()];
        trakeProj = [...new Set([...osnovna.flatMap(r => IVICE.map(s => (r.kant || {})[s]).filter(Boolean)), ...uProjektu.flatMap(d => trakeDezena(d, obracunIzPodesavanja().kant).map(t => t.ime))])].sort((a, b) => a.localeCompare(b));   // trake celog projekta (i trake frontova)
    };
    spremi();
    const posleDodavanja = async q => { promenaCene = true; await projekti.sacuvaj(q); osnovna = await ucitaj(); spremi(); };
    return new Promise(ok => {
        let gotovo = false;
        const izm = q => q.krojnaIzmene || (q.krojnaIzmene = {});
        const sacuvajIzm = q => { for (const k of Object.keys(izm(q))) if (!izm(q)[k].length) delete izm(q)[k]; projekti.sacuvaj(q); };
        const telo = h("div", { style: "display:flex;flex-direction:column;gap:8px" });
        const urediRed = (mesto, k, r, slobodno, uloga = "") => {
            mesto.querySelector(".kroj-ured")?.remove();
            const kom = h("input", { type: "number", min: 1, max: slobodno, value: slobodno, style: "width:80px" });
            const ured = h("div", { class: "karta kroj-ured" },
                uloga ? h("p", { class: "sitno" }, `${uloga === "gornja" ? "Gornja (vidljiva)" : "Donja (skrivena)"} ploča spoja – ${slobodno} kom, 18 mm:`)
                    : h("label", { class: "polje" }, `Koliko komada (od ${slobodno}) ide na drugu ploču: `, kom),
                h("p", { class: "sitno" }, uloga ? "Izaberite dezen ploče 18 mm:" : "Izaberite ploču (npr. jeftiniju ivericu za deo koji se ne vidi):"),
                biracDezena({ svi, tipovi: uloga ? TIPOVI_PLOCE.map(([t]) => t).filter(t => t !== "R") : undefined, predlog: uProjektu, naslovPredloga: "U projektu", naIzbor: d => {
                    const l = (izm(r._p)[k] ||= []);
                    if (uloga) { const i = l.findIndex(z => z.uloga === uloga); if (i >= 0) l.splice(i, 1); l.push({ kom: slobodno, dz: d, uloga }); l.sort((a, b) => (a.uloga === "donja") - (b.uloga === "donja")); }
                    else l.push({ kom: Math.max(1, Math.min(slobodno, Math.round(+kom.value || slobodno))), dz: d });
                    sacuvajIzm(r._p); crtaj(); } }),
                h("button", { onclick: () => ured.remove() }, "Odustani"));
            mesto.append(ured);
        };
        // dezen reda krojne liste: „šifra naziv“ (kuhinja, garderober), „šifra - naziv“ (uvučeni, TV set) ili samo šifra (dodata ploča)
        const dezenKroja = ime => { const n = t => String(t || "").toLowerCase().replace(/\s+-\s+/g, " ").replace(/\s+/g, " ").trim(), k = n(ime); return svi.find(d => k === n(`${d.s} ${d.n}`) || k === n(`${d.s} ${nazivDezena(d)}`)) || dezenPoImenu(String(ime || ""), svi) || svi.find(d => k === n(d.s)) || null; };
        // skica dela: ivice dužine (D1 gore, D2 dole) i širine (Š1 levo, Š2 desno); traka boje table = svetla, druge boje = ljubičasta, bez trake = isprekidano
        const skicaTraka = (r, kant) => {
            const nr = t => String(t || "").toUpperCase().replace(/\s+/g, ""), boja = t => { if (!t) return null; const sf = String(t).replace(/\s+(PVC|ABS)\b.*$/i, "").trim(); return !sf || /^(PVC|ABS)/i.test(t) || nr(r.materijal).startsWith(nr(sf)) ? "#d9a441" : "#8a6fd6"; };
            // ista skica kao u Rasporedu: linije goda po dužini (prva mera), kod širokog fronta uspravno; jednobojni dezen nema linije
            return skicaPloce({ duzina: r.duzina, sirina: r.sirina, kant }, imaPravacD(dezenKroja(r.materijal)), boja);
        };
        const traka = (k, r) => {
            const p = r._p, orig = r.kant || {}, kant = { ...orig, ...((p.krojnaTrake || {})[k] || {}) };
            const ime = { d1: "D1 (dužina)", d2: "D2 (dužina)", s1: "Š1 (širina)", s2: "Š2 (širina)" };
            const opcije = [...new Set([...trakeProj, ...IVICE.map(s => kant[s]).filter(Boolean)])];
            const izbor = s => h("label", { class: "kroj-ivica" }, h("span", { class: "sitno" }, ime[s]),
                h("select", { onchange: e => {
                    const n = { ...kant, [s]: e.target.value }; IVICE.forEach(x => { if (!n[x]) delete n[x]; });
                    const isto = IVICE.every(x => (n[x] || "") === (orig[x] || ""));
                    if (isto) { if (p.krojnaTrake) { delete p.krojnaTrake[k]; if (!Object.keys(p.krojnaTrake).length) delete p.krojnaTrake; } }
                    else (p.krojnaTrake ||= {})[k] = n;
                    projekti.sacuvaj(p); crtaj(); } },
                    h("option", { value: "" }, "– bez trake –"), ...opcije.map(o => h("option", { value: o, selected: o === (kant[s] || "") }, o))));
            const izm2 = !!(p.krojnaTrake || {})[k];
            return h("div", { class: "kroj-trake" + (izm2 ? " izmenjen" : "") }, skicaTraka(r, kant), h("div", { class: "kroj-ivice" }, ...IVICE.map(izbor)));
        };
        const oznakaP = q => grupa ? h("div", { class: "sitno" }, "📁 " + imeP(q)) : null;
        const redKroja = (k, r) => {
            const p = r._p, l = (p.krojnaIzmene || {})[k] || [], preb = l.reduce((a, z) => a + z.kom, 0);
            const mere = ` · ${String(Math.round(r.duzina * 10)).replace(".", ",")} × ${String(Math.round(r.sirina * 10)).replace(".", ",")} mm · ${r.kom} kom`;
            const vrati = (z, i) => h("button", { title: "Vrati na prvobitnu ploču", onclick: () => { l.splice(i, 1); if (!l.length) delete izm(p)[k]; sacuvajIzm(p); crtaj(); } }, "✕");
            const dzTekst = d => `${imeDezenaKroja(d)}${d.d ? ` (${String(d.d).replace(".", ",")} mm)` : ""}`;
            let telo;
            if (r.spojeno) {                                                // 2 × 18 = 36 mm: gornja (vidljiva) i donja (skrivena) ploča – svaka svoj dezen
                const pola = r.kom / 2;
                telo = ["gornja", "donja"].map(ul => { const i = l.findIndex(z => z.uloga === ul), z = l[i];
                    return h("div", { class: "kroj-zamena" + (z ? "" : " bez") }, h("span", {}, `${ul === "gornja" ? "⬆ Gornja (vidljiva)" : "⬇ Donja (skrivena)"}: ${pola} kom – ${z ? dzTekst(z.dz) : r.materijal}`),
                        h("button", { onclick: () => urediRed(red, k, r, pola, ul) }, "Izaberi dezen"), z ? vrati(z, i) : null); });
            } else telo = [...l.map((z, i) => h("div", { class: "kroj-zamena" }, h("span", {}, `↪ ${z.kom} kom na ${dzTekst(z.dz)}`), vrati(z, i))),
                preb < r.kom ? h("button", { class: "kroj-dugme", onclick: () => urediRed(red, k, r, r.kom - preb) }, preb ? `↪ Još komada na drugu ploču (${r.kom - preb} kom)` : "↪ Na drugu ploču / podeli komade") : null];
            const red = h("div", { class: "kroj-red" + (preb ? " izmenjen" : "") },
                h("div", {}, h("b", {}, r.naziv), h("span", { class: "sitno" }, mere), oznakaP(p), r.koso ? h("div", { class: "opis" }, "◣ " + r.koso) : null, r.napomena ? h("div", { class: "opis upozorenje" }, r.napomena) : null),
                r.spoj === "donja" ? null : traka(k, r), ...telo);
            return red;
        };
        // ➕ ručno dodata ploča: menja se i briše cela (dezen, mere, trake), jer ulazi i u cenu
        const redDodate = r => { const p = r._p, x = ((p.ceneOpcije || {}).dodatePloce || []).find(q => q.id === r.dodata), mm = v => String(Math.round(v * 100) / 10).replace(".", ",");
            const trake = IVICE.filter(s => r.kant[s]).map(s => `${{ d1: "D1", d2: "D2", s1: "Š1", s2: "Š2" }[s]}: ${r.kant[s]}`).join(" · ");
            return h("div", { class: "kroj-red dodata" }, h("div", {}, h("b", {}, "➕ " + r.naziv), h("span", { class: "sitno" }, ` · ${mm(r.duzina)} × ${mm(r.sirina)} mm · ${r.kom} kom · dodato ručno`), oznakaP(p), r.napomena ? h("div", { class: "opis" }, r.napomena) : null),
                h("div", { class: "kroj-trake" }, skicaTraka(r, r.kant), h("span", { class: "sitno" }, trake || "bez kant trake")),
                p.zakljucano || !x ? null : h("div", { class: "red kroj-dodata-dugmad" }, h("button", { class: "kroj-dugme", onclick: () => dodajPlocu(x, p) }, "✎ Izmeni"),
                    h("button", { class: "kroj-dugme", onclick: async () => { if (!confirm(`Obrisati ručno dodatu ploču „${x.naziv}“?`)) return; p.ceneOpcije.dodatePloce = p.ceneOpcije.dodatePloce.filter(q => q.id !== x.id); if (!p.ceneOpcije.dodatePloce.length) delete p.ceneOpcije.dodatePloce; await posleDodavanja(p); crtaj(); poruka("🗑 Ploča je obrisana iz krojne liste i cene."); } }, "🗑 Obriši")));
        };
        const pitajProjekat = l => l.length < 2 ? l[0] : new Promise(ok => {
            const li = otvoriPodList("＋ Dodaj ploču – u koji projekat?", h("p", { class: "opis" }, "Ploča ulazi u krojnu listu i cenu izabranog projekta."), ...l.map(x => h("button", { onclick: () => kraj(x) }, imeP(x)))), rod = li.roditelj;
            li.querySelector(".list-vrh button:last-child").remove();
            const kraj = v => { posmatrac.disconnect(); if (li.isConnected) { li.remove(); if (rod) rod.style.display = ""; } ok(v); }, posmatrac = new MutationObserver(() => { if (!li.isConnected) kraj(null); }); posmatrac.observe(document.body, { childList: true }); });
        const dodajPlocu = async (stara = null, vlasnik = null) => {
            const p = vlasnik || await pitajProjekat(svi_p.filter(x => !x.zakljucano && osnovna.some(r => r._p === x))) || (grupa ? null : svi_p[0]); if (!p) return;
            if (p.zakljucano) { poruka("🔒 Projekat je zaključan – ploča se ne dodaje."); return; }
            const x = await unosPloce({ p, svi, uProjektu, trakeProj, osnovna: osnovna.filter(r => r._p === p), stara, skicaTraka }); if (!x) return;
            const co = p.ceneOpcije = p.ceneOpcije || {}, l = co.dodatePloce || [];
            co.dodatePloce = stara ? l.map(q => q.id === stara.id ? x : q) : [...l, x];
            await posleDodavanja(p); crtaj(); poruka(stara ? "✎ Ploča je izmenjena." : `➕ „${x.naziv}“ je u krojnoj listi i u ceni.`);
        };
        // ploča iz reslova: druga mera table za ovaj dezen (svi delovi dezena se slažu na tu meru; ide i u .TAB)
        const meraTableUnos = t => {
            const mr = (mereTabli() || {})[t.materijal], uSvim = f => { for (const q of svi_p) { const l = naziviMat(q, t.materijal); if (!l.length) continue; l.forEach(m => f(q, m)); projekti.sacuvaj(q); } crtaj(); }, L = h("input", { type: "number", min: 100, max: 5600, value: Math.round(t.tabla[0] * 10), style: "width:84px" }), W = h("input", { type: "number", min: 100, max: 3000, value: Math.round(t.tabla[1] * 10), style: "width:84px" });
            return h("div", { class: "kroj-tabla-mera" }, h("span", { class: "sitno" }, "♻ Mera ploče (reslov):"), L, h("span", {}, "×"), W, h("span", { class: "sitno" }, "mm"),
                h("button", { onclick: () => { const a = Math.round(+L.value), c = Math.round(+W.value); if (!(a >= 100 && c >= 100)) { poruka("Upišite meru ploče u mm (npr. 1500 × 900)."); return; } uSvim((q, m) => { (q.krojnaTable ||= {})[m] = [Math.max(a, c), Math.min(a, c)]; }); } }, "Primeni"),
                mr ? h("button", { onclick: () => { uSvim((q, m) => { if (!q.krojnaTable) return; delete q.krojnaTable[m]; if (!Object.keys(q.krojnaTable).length) delete q.krojnaTable; }); } }, "↺ Standardna tabla") : null);
        };
        // liste su skupljene (traženo 24.12.): otvara se šta treba, i ostaje otvoreno posle izmene
        const otvoreno = new Set(), m2 = v => (Math.round((v || 0) * 100) / 100).toLocaleString("sr-RS", { minimumFractionDigits: 2 });
        const skupljeno = (kl, naslov, opis, klasa, ...sadrzaj) => h("details", { class: "kroj-skup " + klasa, open: otvoreno.has(kl), ontoggle: e => { if (e.target === e.currentTarget) otvoreno[e.currentTarget.open ? "add" : "delete"](kl); } }, h("summary", {}, h("span", {}, h("b", {}, naslov), h("small", {}, opis))), ...sadrzaj);
        const brTabli = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "tabla" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "table" : "tabli"}`;
        const crtaj = () => {
            const lista = svi_p.flatMap(q => primeniIzmeneKroja(osnovna.filter(r => r._p === q), q.krojnaIzmene, q.krojnaTrake)), table = tableIzKrojne(grupa ? lista.map(r => ({ ...r, materijal: kan(r.materijal), naziv: `${imeP(r._p)} · ${r.naziv}` })) : lista, uProjektu, mereTabli());
            const b = [], delovi = [], cele = [], kom = osnovna.reduce((a, r) => a + r.kom, 0);
            for (const mat of [...new Set(osnovna.map(r => kan(r.materijal)))]) {
                const g = new Map();
                for (const r of osnovna.filter(r => kan(r.materijal) === mat)) { const k = svi_p.indexOf(r._p) + "§" + kljucKroja(r), x = g.get(k); if (x) x.kom += r.kom; else g.set(k, { ...r }); }
                const deb = osnovna.find(r => kan(r.materijal) === mat)?.debljina;
                delovi.push(skupljeno("d|" + mat, `${mat}${deb ? ` · ${String(Math.round(deb * 100) / 10).replace(".", ",")} mm` : ""}`, `${[...g.values()].reduce((a, r) => a + r.kom, 0)} kom · ${g.size} ${g.size === 1 ? "vrsta" : "vrsta delova"}`, "karta",
                    ...[...g.values()].map(r => r.dodata ? redDodate(r) : redKroja(kljucKroja(r), r))));
            }
            b.push(skupljeno("delovi", "✂ Isečene ploče sa kantovima", `${kom} kom · ${delovi.length} ${delovi.length === 1 ? "dezen" : "dezena"}`, "glavni", ...delovi));
            if (svi_p.some(x => !x.zakljucano)) b.push(h("button", { class: "glavno dodaj-plocu", onclick: () => dodajPlocu() }, "＋ Dodaj ploču"));
            for (const t of table) cele.push(skupljeno("t|" + t.materijal, t.materijal, `${brTabli(t.table)} · naplaćeno ${m2(t.naplataM2)} m² · nije naplaćeno ${m2(t.korisniM2)} m²${t.nemaMesta ? " · ⛔ deo ne staje" : ""}`, "karta", h("p", { class: "sitno" }, opisTable(t)), meraTableUnos(t),
                t.nemaMesta ? h("p", { class: "opis upozorenje" }, opisNeStaje(t)) : null,
                ...t.raspored.map((_, i) => h("div", {}, h("p", { class: "sitno" }, (() => { const v = t.korisni.filter(o => o.tabla === i).reduce((a, o) => a + o.a * o.b, 0) / 10000; return `Tabla ${i + 1} od ${t.raspored.length} · naplaćeno ${m2(t.tablaM2 - v)} m² · nije naplaćeno ${m2(v)} m²`; })()), svgTable(t, i)))));
            const zbir = f => table.reduce((a, t) => a + (f(t) || 0), 0);
            if (cele.length) cele.unshift(h("div", { class: "kroj-legenda" }, ...[["deo", "isečen deo (naplaćen)"], ["ostatak", "ostatak i rez (naplaćen)"], ["visak", "korisni višak (nije naplaćen)"], ["zamena", "prebačen deo"]].map(([k, t]) => h("span", {}, h("i", { class: k }), t))));
            if (cele.length) b.push(skupljeno("table", "📐 Cele ploče", `${brTabli(zbir(t => t.table))} · naplaćeno ${m2(zbir(t => t.naplataM2))} m² · nije naplaćeno ${m2(zbir(t => t.korisniM2))} m²`, "glavni", ...cele));
            if (table.some(t => t.nemaMesta)) b.push(h("p", { class: "opis upozorenje" }, table.filter(t => t.nemaMesta).map(opisNeStaje).join(" ")));
            if (!table.length) b.push(h("p", { class: "sitno" }, "Nema ploča koje se kroje iz table."));
            telo.replaceChildren(...b);
        };
        const l = otvoriList(grupa ? "📋 Pregled zbirne krojne liste" : "📋 Pregled krojne liste",
            grupa ? h("p", { class: "opis" }, "Projekti: " + svi_p.map(x => osnovna.some(r => r._p === x) ? imeP(x) : `${imeP(x)} (nema krojnu listu)`).join(" · ") + ". Isti dezeni iz svih projekata se slažu zajedno na table. Izmena se pamti u projektu iz kog je deo.") : null,
            h("p", { class: "opis" }, "Proverite delove pre izvoza. Deo ili samo deo komada možete prebaciti na drugu ploču (npr. skriveni deo spoja 36 mm od jeftinije iverice). Izmene se pamte u projektu i važe za PDF krojnu listu, CSV, formatizer/Wintable i nabavku. Klik na red otvara listu; na tabli klik na deo – naziv, klik na tablu – uvećaj."),
            nep.length ? h("div", { class: "napomena upozorenje" }, "⚠ Nije potvrđeno u merenju: " + tekstNepotvrdjenog(nep) + ".") : null,
            telo,
            h("div", { class: "red", style: "gap:8px;flex-wrap:wrap" },
                dugme ? h("button", { class: "glavno", onclick: () => { gotovo = true; l.remove(); if (promenaCene) podeljenDeo = true; ok(true); } }, "💾 " + dugme) : null,
                h("button", { onclick: () => { const l = svi_p.filter(q => q.krojnaIzmene || q.krojnaTable); if (!l.length || !confirm("Vratiti sve delove na prvobitne ploče i standardne table?")) return; for (const q of l) { delete q.krojnaIzmene; delete q.krojnaTable; projekti.sacuvaj(q); } crtaj(); } }, "↺ Vrati sve izmene")));
        if (dugme) { const x = l.querySelector(".list-vrh button"); if (x) x.textContent = "✕ Odustani"; }
        l.zatvori = () => { if (gotovo) return; gotovo = true; if (promenaCene) { if (dugme) podeljenDeo = true; else setTimeout(prikazi, 0); } ok(false); };   // nova cena na ekranu
        crtaj();
    });
}
// ➕ Dodaj ploču (traženo 24.12.): dezen → mere → kant trake; vraća ploču za ceneOpcije.dodatePloce ili null (odustao)
function unosPloce({ p, svi, uProjektu, trakeProj, osnovna, stara, skicaTraka }) {
    return new Promise(ok => {
        const x = stara ? { ...stara, kant: { ...(stara.kant || {}) } } : { id: noviId(), naziv: "Dodata ploča", dz: null, duzina: 0, sirina: 0, kom: 1, kant: {}, napomena: "" };
        const mm = v => v ? String(Math.round(v * 100) / 10) : "", broj = el => { const v = Number(String(el.value).trim().replace(",", ".")); return isFinite(v) ? v : 0; };
        const telo = h("div", { class: "unos-ploce" }), l = otvoriPodList(stara ? "✎ Izmeni ploču" : "＋ Dodaj ploču", telo), rod = l.roditelj;
        l.querySelector(".list-vrh button:last-child").remove();          // „Gotovo“ bi zatvorilo i pregled usred unosa
        const kraj = v => { posmatrac.disconnect(); if (l.isConnected) { l.remove(); if (rod) rod.style.display = ""; } ok(v); };
        const posmatrac = new MutationObserver(() => { if (!l.isConnected) kraj(null); }); posmatrac.observe(document.body, { childList: true });   // „‹ Nazad“ (i dugme telefona) = odustao
        const vrh = n => h("div", { class: "sitno unos-koraci" }, ...["1. Dezen", "2. Mere", "3. Kant trake"].flatMap((t, i) => [i ? " › " : "", i === n ? h("b", {}, t) : t]));
        const opisDz = () => h("p", { class: "opis" }, h("b", {}, imeDezenaKroja(x.dz)), x.dz.d ? ` · ${String(x.dz.d).replace(".", ",")} mm` : "");
        const pokazi = (...e) => { telo.replaceChildren(...bez(...e)); l.scrollTop = 0; };
        const korakDezen = () => pokazi(vrh(0), h("p", { class: "opis" }, "Izaberite dezen ploče:"), biracDezena({ svi, tipovi: ["U", "M", "H"], izabran: x.dz, predlog: uProjektu.filter(d => ["U", "M", "H"].includes(tipPloce(d))), naslovPredloga: "U projektu",
            naIzbor: d => { if (x.dz && x.dz.s !== d.s) for (const s of IVICE) { const t = x.kant[s]; if (!t) continue; const nova = t.startsWith(x.dz.s + " ") ? d.s + t.slice(x.dz.s.length) : t; if (trakeDezena(d).some(q => q.ime === nova)) x.kant[s] = nova; else delete x.kant[s]; } x.dz = d; korakMere(); } }));   // novi dezen: iste trake u novoj boji
        const korakMere = () => {
            const ulaz = v => h("input", { type: "text", inputmode: "decimal", value: v, onfocus: e => e.target.select() });
            const D = ulaz(mm(x.duzina)), S = ulaz(mm(x.sirina)), K = h("input", { type: "number", inputmode: "numeric", min: 1, max: 999, value: x.kom }), N = h("input", { type: "text", maxlength: 60, value: x.naziv }), P = h("input", { type: "text", maxlength: 120, value: x.napomena || "" });
            const upoz = h("p", { class: "opis upozorenje", hidden: true }), god = imaPravacD(x.dz), red = saDodatim([], { dodatePloce: [{ ...x, duzina: 1, sirina: 1, kom: 1 }] }, nazivDezena)[0], isti = osnovna.find(r => !r.radna && Math.abs((r.debljina || 1.8) - red.debljina) < 0.1 && String(r.materijal || "").startsWith(x.dz.s + " "));
            const tabla = ((p.krojnaTable || {})[isti ? isti.materijal : red.materijal] || x.dz.tabla || [2800, 2070]).map(v => v / 10);
            const provera = () => { const a = broj(D) / 10, c = broj(S) / 10, ide = !(a > 0 && c > 0) || (god ? stajeNaTablu(a, c, tabla, true) : stajeNaTablu(a, c, tabla));
                upoz.hidden = ide; upoz.textContent = ide ? "" : `⛔ Ne staje na tablu ${Math.round(tabla[0] * 10)} × ${Math.round(tabla[1] * 10)} mm${god ? " (dužina ide u pravcu goda)" : ""}. Promenite mere, ili nastavite pa je podelite na dva pre slanja krojne liste.`; };
            D.oninput = S.oninput = provera;
            const dalje = () => { const a = broj(D), c = broj(S), k = Math.round(broj(K)); if (!(a > 0 && c > 0)) { poruka("Upišite dužinu i širinu u mm."); (a > 0 ? S : D).focus(); return; } if (!(k >= 1)) { poruka("Upišite broj komada."); K.focus(); return; }
                Object.assign(x, { duzina: a / 10, sirina: c / 10, kom: k, naziv: N.value.trim() || "Dodata ploča", napomena: P.value.trim() }); korakTrake(); };
            for (const e of [D, S, K, N, P]) e.onkeydown = ev => { if (ev.key === "Enter") dalje(); };
            pokazi(vrh(1), opisDz(), h("div", { class: "dve" }, h("label", { class: "polje" }, "Dužina (mm)", D), h("label", { class: "polje" }, "Širina (mm)", S)), god ? h("p", { class: "sitno" }, "Dužina ide u pravcu goda.") : null, upoz,
                h("div", { class: "dve" }, h("label", { class: "polje" }, "Komada", K), h("label", { class: "polje" }, "Naziv dela", N)), h("label", { class: "polje" }, "Napomena (nije obavezno)", P),
                h("div", { class: "red unos-dugmad" }, h("button", { onclick: korakDezen }, "‹ Dezen"), h("button", { class: "glavno", onclick: dalje }, "OK – kant trake ›")));
            provera(); setTimeout(() => D.focus(), 50);
        };
        const korakTrake = () => {
            const svoje = trakeDezena(x.dz, obracunIzPodesavanja().kant).map(t => t.ime), ostale = trakeProj.filter(t => !svoje.includes(t)), opc = sel => [h("option", { value: "" }, "– bez trake –"), ...[...new Set([...svoje, ...IVICE.map(s => x.kant[s]).filter(Boolean), ...ostale])].map(t => h("option", { value: t, selected: t === sel }, t))];
            const ime = { d1: "D1 – gore (dužina)", d2: "D2 – dole (dužina)", s1: "Š1 – levo (širina)", s2: "Š2 – desno (širina)" }, iste = IVICE.every(s => (x.kant[s] || "") === (x.kant.d1 || "")) ? x.kant.d1 || "" : null;
            const postavi = (s, v) => { if (v) x.kant[s] = v; else delete x.kant[s]; };
            pokazi(vrh(2), opisDz(), h("p", { class: "opis" }, `${x.naziv}: ${mm(x.duzina)} × ${mm(x.sirina)} mm · ${x.kom} kom`), svoje.length ? null : h("p", { class: "sitno" }, "Ovaj dezen (leđa) nema svoje trake."),
                h("label", { class: "polje" }, "Sve 4 strane isto", h("select", { onchange: e => { if (e.target.value === "*") return; for (const s of IVICE) postavi(s, e.target.value); korakTrake(); } }, iste === null ? h("option", { value: "*", selected: true }, "– različito –") : null, ...opc(iste))),
                h("div", { class: "kroj-trake" }, skicaTraka({ duzina: x.duzina, sirina: x.sirina, materijal: x.dz.s }, x.kant), h("div", { class: "kroj-ivice" }, ...IVICE.map(s => h("label", { class: "kroj-ivica" }, h("span", { class: "sitno" }, ime[s]), h("select", { onchange: e => { postavi(s, e.target.value); korakTrake(); } }, ...opc(x.kant[s] || "")))))),
                h("div", { class: "red unos-dugmad" }, h("button", { onclick: korakMere }, "‹ Mere"), h("button", { class: "glavno", onclick: () => kraj(x) }, stara ? "OK – sačuvaj izmenu" : "OK – dodaj u krojnu listu")));
        };
        stara ? korakMere() : korakDezen();
    });
}
// nabavka u internom obračunu: m² prebačenih delova se skida sa prvobitne ploče i dodaje novoj (cena za kupca se ne menja)
async function nabavkaSaIzmenama(p, r) {
    const izm = p.krojnaIzmene; if (!izm || !Object.keys(izm).length) return r;
    const lista = primeniIzmeneKroja(await krojnaOsnovna(p), izm, p.krojnaTrake), svi = (await dezeni()).dezeni;
    const st = r.stavke.map(s => ({ ...s })), nove = new Map();
    let razlika = 0;
    for (const x of lista.filter(x => x._dz)) {
        const m2 = x.duzina * x.sirina * x.kom / 10000 * (1 + OTPAD), dz = x._dz;
        const imaSifru = (t, sf) => (" " + t + " ").includes(" " + sf + " ");
        const kand = svi.filter(d => d.s && String(x.zamena).startsWith(d.s + " ")), duz = Math.max(0, ...kand.map(d => d.s.length));
        const stari = kand.filter(d => d.s.length === duz).sort((a, b) => (tipPloce(a) === "R") - (tipPloce(b) === "R") || Math.abs((a.d || 18) - x.zamenaDeb * 10) - Math.abs((b.d || 18) - x.zamenaDeb * 10))[0];
        const s = stari && st.find(s => s.grupa === "Ploče" && s.jed === "m²" && (s.naziv.includes(stari.n) || s.naziv.includes(nazivDezena(stari)) || imaSifru(s.naziv, stari.s)));
        const f = s && stari && stari.c ? s.cena / stari.c : 1;             // isto uvećanje cene kao u stavkama obračuna
        if (s) { const pre = s.iznos; s.kol = Math.max(0, Math.round((s.kol - m2) * 100) / 100); s.iznos = s.kol * s.cena; razlika += s.iznos - pre; }
        const jed = dz.j === "m" ? "m" : "m²", kol = jed === "m" ? x.duzina * x.kom / 100 : m2;
        const isti = st.find(s => s.grupa === "Ploče" && s.jed === jed && (s.naziv.includes(dz.n) || s.naziv.includes(nazivDezena(dz)) || imaSifru(s.naziv, dz.s)));   // dezen već ima stavku: dodaje se na nju
        if (isti) { const pre = isti.iznos; isti.kol = Math.round((isti.kol + kol) * 100) / 100; isti.iznos = isti.kol * isti.cena; razlika += isti.iznos - pre; continue; }
        const kl = `${dz.s}|${dz.d}`, n = nove.get(kl) || { grupa: "Ploče", naziv: `${nazivDezena(dz)} ${dz.s} (iz krojne liste)`, kol: 0, jed, cena: (dz.c || 0) * f, iznos: 0 };
        n.kol = Math.round((n.kol + kol) * 100) / 100; n.iznos = n.kol * n.cena; nove.set(kl, n);
    }
    const dodato = [...nove.values()];
    razlika += dodato.reduce((a, n) => a + n.iznos, 0);
    const i = st.map(s => s.grupa).lastIndexOf("Ploče");
    st.splice(i < 0 ? st.length : i + 1, 0, ...dodato);
    return { ...r, stavke: st, materijal: r.materijal + razlika, table: tableIzKrojne(lista, [], p.krojnaTable), razlikaKroja: razlika };
}
// 📐 krojna lista (po materijalu; kant trake kao oznake K1, K2… sa legendom)
async function stampaUseka(p, dxf) {
    const { stranicePoObliku, crtezStranice, dxfStranica } = await import("./useci.js"), pk = await paketProjekta(p, { saSlikama: false });
    const l = pk.model ? stranicePoObliku(pk.model) : []; if (!l.length) throw new Error("nema stranica sa usecima");
    if (dxf) { sacuvajBlob(new Blob([dxfStranica(l)], { type: "application/dxf" }), imePdf(p, "stranice-useci").replace(/\.pdf$/i, "") + ".dxf"); return; }
    const { pdfDokument, svgUSliku } = await import("./izvestaj.js"), opisKanta = k => [...new Set(Object.values(k).filter(Boolean))].join(", ") || "bez trake";
    const b = [metaKupca(p, new Date().toLocaleDateString("sr-RS"), true), { tekst: "Mere u mm. Leva i desna stranica su isti komad (desna se okrene). Usek je na prednjoj ivici i ne kantuje se.", vel: 19 }];
    for (const [i, q] of l.entries()) { if (i && i % 2 === 0) b.push({ novaStrana: true });
        b.push({ naslov: `${q.oznaka} · ${mmT1(q.V)} × ${mmT1(q.S)} mm · ${q.kom} kom`, slika: await svgUSliku(crtezStranice(q), 1400), maxH: 540 }, { tekst: `${[...q.el].map(([n, k]) => `${n} (${k})`).join(", ")} · ${q.dezen} · traka: ${opisKanta(q.kant)}`, vel: 18 }); }
    sacuvajBlob(await pdfDokument({ naslov: "Stranice sa usecima", podnaslov: podnaslovPdf(p), logo: await ucitajLogo(), blokovi: b }), imePdf(p, "stranice-useci"));
}
const mmT1 = v => String(v).replace(".", ",");
async function stampaKrojne(p, m) {
    if (!await pregledSaProverom(p, "Sačuvaj PDF krojne liste")) return;
    const { pdfDokument } = await import("./izvestaj.js");
    const pk = p.vrsta === "spoljni" ? { model: true, krojnaLista: saRucnim(await krojnaSpoljnogApp(p.delovi), p) } : await paketProjekta(p, { saSlikama: false });
    if (!pk.model) throw new Error("projekat još nema raspored");
    const lista = primeniIzmeneKroja(pk.krojnaLista || [], p.krojnaIzmene, p.krojnaTrake, podelaDelova(p)), logo = await ucitajLogo();
    const kantovi = [...new Set(lista.flatMap(x => [x.kant.d1, x.kant.d2, x.kant.s1, x.kant.s2]).filter(Boolean))];
    const oz = k => k ? "K" + (kantovi.indexOf(k) + 1) : "–";
    const skica = p.vrsta === "spoljni" ? [...await blokoviSkice(p), { naslov: "Elementi (grupe iz SketchUp-a)" }, { tabela: { vel: 19, zaglavlje: ["Element", "Delova (kom)", "Najveća mera (mm)"], kolone: [[640, false], [200, true], [240, true]], redovi: elementiSpoljnog(p) } }] : [];
    const b = [metaKupca(p, new Date().toLocaleDateString("sr-RS"), true), ...await blokNepotvrdjenog([p]), ...skica, ...(skica.length ? [{ novaStrana: true }] : []), { naslov: "Kant trake" }, { tabela: { kolone: [[110, false], [970, false]], redovi: kantovi.map(k => [oz(k), k]) } }];
    let rb = 0;
    const { kantMere, mmTekst: mm } = await import("./model3d.js");
    let prviMat = true;
    const tablePo = tableIzKrojne(lista, p.vrsta === "spoljni" ? [] : Object.values(m || {}).filter(x => x && x.s), p.krojnaTable);
    for (const mat of [...new Set(lista.map(x => x.materijal))]) {
        const red = lista.filter(x => x.materijal === mat), deb = red[0] && red[0].debljina ? ` · ${String(Math.round(red[0].debljina * 100) / 10).replace(".", ",")} mm` : "";
        if (prviMat) prviMat = false; else b.push({ novaStrana: true });   // svaki sledeći dezen uvek na novom papiru
        b.push({ naslov: `${mat}${deb} (${red.reduce((a, x) => a + x.kom, 0)} kom)` });
        for (const t of tablePo.filter(t => t.materijal === mat)) b.push({ tekst: "📐 " + opisTable(t), vel: 17, boja: "#222" });
        b.push({ tabela: { vel: 17, zaglavlje: ["Rb.", "Naziv dela", "Materijal", "Dužina", "kom", "Kant", "Širina", "kom", "Kant", "Kol."],
            kolone: [[55, false], [250, false], [140, false], [85, true], [60, true], [150, false], [85, true], [60, true], [140, false], [55, true]],
            redovi: red.map(x => { const k = kantMere(x.kant), kr = t => t.split(" / ").map(n => n.split(" ").slice(0, 3).join(" ")).join(" / ");
                return [++rb, x.naziv + (x.napomena ? " ⚠ " + x.napomena : "") + (x.koso ? ` (${x.koso})` : ""), x.materijal.split(" ").slice(0, 2).join(" "), mm(x.duzina), k.dBr, kr(k.dKant), mm(x.sirina), k.sBr, kr(k.sKant), x.kom]; }) } });
    }
    b.push({ tekst: "Mere u mm. „kom“ = broj kantovanih ivica po dužini / širini (0, 1 ili 2), „Kant“ = vrsta kant trake (puni nazivi u tabeli Kant trake). Dezen (ako ga ima) uvek ide uz prvu meru – dužinu.", vel: 18, boja: "#555" });
    sacuvajBlob(await pdfDokument({ naslov: "Krojna lista", podnaslov: podnaslovPdf(p), logo, blokovi: b }), imePdf(p, "krojna-lista"));
}
// Sve mere frižidera za PDF (samostojeći: frižider, niša, ram, deko maske, korpus iznad; ugradni: visoki korpus, niša, maske, lajsna)
function mereFrizidera(plan) {
    if (!plan) return [];
    const mm = v => Math.round(v * 10) + " mm", red = [];
    const sam = (plan.praznine || []).find(e => e.frizRam), ugr = plan.elementi.find(e => e.tip === "PLAKAR" && e.vrataPoVisini);
    if (sam) {
        const vrhK = vrhKuhinje(), od = Math.ceil((sam.frizVisina || 186) + 3), iznad = (plan.gornjiRed || []).find(g => g.iznadFrizidera && Math.abs(g.x - sam.x - 1.8) < 1);
        red.push(["Frižider (samostojeći) š × v × d", `${mm(sam.frizSirina || 60)} × ${mm(sam.frizVisina || 186)} × ${mm(sam.frizDubina || 65)}`],
            ["Niša ukupno (sa deko maskama)", `${mm(sam.sirina)} široka, do ${mm(vrhK + 1.8)} visine`],
            ["Niša između deko maski", `${mm(sam.sirina - 2 * 1.8)} × ${mm(od)} (š × v)`],
            ["Slobodno: sa strane / iznad frižidera", `${mm((sam.sirina - 2 * 1.8 - (sam.frizSirina || 60)) / 2)} sa svake strane (cirkulacija vazduha) / 30 mm iznad`],
            ["Deko maske – 2 kom (sa strana)", `${mm(vrhK + 1.8)} × ${mm(DEKO_MASKA_DUB)} (v × d), 18 mm, PVC kant u dezenu`]);
        if (iznad) red.push(["Korpus iznad frižidera š × v × d", `${mm(iznad.sirina)} × ${mm(iznad.visina)} × ${mm(iznad.dubina)}, od ${mm(iznad.zOd)} od poda`]);
    }
    if (ugr) {
        red.push(["Frižider (ugradni) – visoki korpus š × v × d", `${mm(ugr.sirina)} × ${mm(ugr.visina)} × ${mm(ugr.dubina)} (na nogicama ${mm(STANDARD.nogice)})`],
            ["Unutrašnja niša (između stranica)", `${mm(ugr.sirina - 3.6)} široka`],
            ["Vrata (frontovi po visini)", `${ugr.frontCount || 2} kom`],
            ["Deko maske – 2 kom", `${mm(ugr.visina + IZNAD_FRIZIDERA + STANDARD.nogice)} × ${mm(DEKO_MASKA_DUB)} (v × d), 18 mm`],
            ["Deko lajsna između maski", `${mm(IZNAD_FRIZIDERA)} iznad korpusa, ${mm(ugr.sirina)} široka`]);
    }
    return red;
}
// mere prostora kuhinje (mm) za montažu
function mereProstora(p) {
    const me = p.mere || {}, mmT = v => v == null ? "–" : Math.round(v * 10) + " mm";
    return [["Visina prostora", mmT(p.visina)], ["Oblik", me.oblik === "U" ? "П – tri zida" : me.oblik === "L" ? "L – dva zida" : "ravna"], ["Dužina zida A", mmT(me.duzina)],
        ...(me.oblik !== "ravna" && me.duzina2 ? [["Dužina zida B", mmT(me.duzina2)]] : []), ...(me.oblik === "U" && me.duzina3 ? [["Dužina zida C", mmT(me.duzina3)]] : []),
        ["Voda/odvod od levog kraja", mmT(me.voda)], ["Jaka struja od levog kraja", mmT(me.struja) + (me.strujaFaza === "tro" ? " · trofazna" : me.strujaFaza === "mono" ? " · monofazna" : "")],
        ["Izvod aspiratora", me.aspirator == null ? "–" : `od levog kraja ${mmT(me.aspirator)}${me.aspiratorVisina ? `, visina od poda ${mmT(me.aspiratorVisina)}` : ""}`], ["Pločice (donja ivica / visina)", me.plocice ? `${mmT(me.plocice)} / ${mmT(me.plociceVisina || 60)}` : "nema"],
        ["LED dovod iznad pločica", me.led === "prekidac" ? "sa prekidačem" : me.led === "bez" ? "bez prekidača" : "nema"],
        ...["stub", "stub2"].filter(q => me[q + "Sirina"] > 0).map(q => [q === "stub" ? "Stub" : "Drugi stub", `od ${mmT(me[q + "Od"])}, ${Math.round(me[q + "Sirina"] * 10)}×${Math.round(me[q + "Dubina"] * 10)} mm`]),
        ...(me.prozorSirina ? [["Prozor", `od ${mmT(me.prozorOd)}, širina ${mmT(me.prozorSirina)}, parapet ${mmT(me.prozorParapet)}`]] : [])];
}
// napomena za montažu (traženo 21.12.): kako se sklapaju korpusi – donji: podnica cele širine, bočne stoje na njoj, rasponke između; viseći: bočne cele visine, podnica i plafon između
function crtezSklapanja() {
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), el = (t, a, txt) => { const e = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); if (txt != null) e.textContent = txt; s.append(e); return e; };
    s.setAttribute("viewBox", "0 0 1000 420"); s.setAttribute("width", "1000"); s.setAttribute("height", "420");
    el("rect", { x: 0, y: 0, width: 1000, height: 420, fill: "#fff" });
    const P = (x, y, w, h, boja) => el("rect", { x, y, width: w, height: h, fill: boja, stroke: "#5a4632", "stroke-width": 2 });
    const T = (x, y, t, vel = 20, boja = "#333", deb = 400) => el("text", { x, y, "text-anchor": "middle", "font-size": vel, "font-family": "Arial, sans-serif", fill: boja, "font-weight": deb }, t);
    const D = 18, BOK = "#e8d3ad", POD = "#c98f4a", RAS = "#8fb3d1";
    // donji element (spreda): podnica cele širine, bočne na podnici, dve rasponke gore između bočnih
    T(250, 34, "DONJI ELEMENT (spreda)", 24, "#6b4a2b", 700);
    const x0 = 80, w = 340, y0 = 70, h = 260;
    P(x0, y0 + h - D, w, D, POD);                                   // podnica preko cele širine
    P(x0, y0, D, h - D, BOK); P(x0 + w - D, y0, D, h - D, BOK);     // bočne stoje na podnici
    P(x0 + D, y0, w - 2 * D, D, RAS); P(x0 + D, y0 + 2 * D, w - 2 * D, D, RAS);   // rasponke između bočnih
    T(x0 + w / 2, y0 + h + 34, "podnica – cela širina elementa", 19, POD, 700);
    T(x0 + w / 2, y0 + 3 * D + 30, "rasponke – između bočnih", 19, "#2f5f88", 700);
    T(x0 - 40, y0 + h / 2, "bočna", 18, "#6b4a2b"); T(x0 + w + 44, y0 + h / 2, "bočna", 18, "#6b4a2b");
    T(x0 + w / 2, y0 + h / 2 + 10, "bočne stoje NA podnici", 18);
    // viseći element (spreda): bočne cele visine, podnica i plafon između bočnih
    T(750, 34, "VISEĆI ELEMENT (spreda)", 24, "#6b4a2b", 700);
    const x1 = 580, w1 = 340, y1 = 70, h1 = 260;
    P(x1, y1, D, h1, BOK); P(x1 + w1 - D, y1, D, h1, BOK);          // bočne do kraja (cela visina)
    P(x1 + D, y1, w1 - 2 * D, D, POD); P(x1 + D, y1 + h1 - D, w1 - 2 * D, D, POD);   // plafon i podnica između bočnih
    T(x1 + w1 / 2, y1 + 44, "plafon – između bočnih", 19, POD, 700);
    T(x1 + w1 / 2, y1 + h1 - 26, "podnica – između bočnih", 19, POD, 700);
    T(x1 + w1 / 2, y1 + h1 + 34, "bočne – cela visina elementa", 19, "#6b4a2b", 700);
    T(x1 - 40, y1 + h1 / 2, "bočna", 18, "#6b4a2b"); T(x1 + w1 + 44, y1 + h1 / 2, "bočna", 18, "#6b4a2b");
    return s;
}
// 🛠 montaža (sve vrste): nacrt sa merama, mere prostora, elementi redom, uređaji i niše (kuhinja), napomene za izradu i montažu
async function stampaMontaze(p, m, zadnji) {
    const { pdfDokument } = await import("./izvestaj.js"), { b, logo } = await blokoviMontaze(p, m, zadnji);
    sacuvajBlob(await pdfDokument({ naslov: "Montaža", podnaslov: podnaslovPdf(p), logo, blokovi: [...b, ...await blokSklapanja([p])] }), imePdf(p, "montaza"));
}
async function blokSklapanja(l) {   // fusnota (traženo 21.12.)
    const { svgUSliku } = await import("./izvestaj.js");
    if (l.some(p => p.vrsta !== "garderober")) try { return [{ naslov: "Napomena: sklapanje korpusa", slika: await svgUSliku(crtezSklapanja(), 1000), maxH: 420 }, { tekst: "Donji elementi: podnica ide u širini elementa, bočne stranice stoje na podnici, a rasponke su između bočnih. Viseći elementi: bočne stranice idu do kraja (cela visina), a podnica i plafon su između bočnih.", vel: 18 }]; } catch (e) { }
    return [];
}
const metaMontaze = (p, datum) => { const meta = metaKupca(p, datum), adresa = (p.lokacija && p.lokacija.adresa) || ""; if (adresa) meta.meta.splice(2, 0, ["Adresa", adresa]); return meta; };
async function blokoviMontaze(p, m, zadnji, zbirno = false) {
    const { svgUSliku } = await import("./izvestaj.js");
    const { plan, r, logo, datum } = await podaciStampe(p, m, zadnji);
    const b = zbirno ? [] : [metaMontaze(p, datum)];
    let napomene = r.napomeneIzrade || [];
    if (p.vrsta === "spoljni") {
        // strana 1: 3D nacrt u dezenima (kao za kupca), pa spoljne mere; bez slike – skica iz mera (traženo 21.12.)
        let s3d = null; try { s3d = p.skice && p.skice.p3 && p.skice.p3.length ? await kupacSkice(p, true) : null; } catch (e) { console.error(e); }
        if (s3d) b.push({ naslov: "3D nacrt", slika: s3d, maxH: 900 }, ...(p.skice.mere ? [{ tekst: tekstMera(p.skice.mere), vel: 20, deb: 700 }] : []));
        else b.push(...await blokoviSkice(p));
        let zid = await zidoviSpreda3d(p).catch(e => { console.error(e); return []; });   // svaki zid: 3D u dezenima spreda, brojevi, tabela (21.12.)
        if (!zid.length) zid = (await zidoviSpreda(p).catch(e => { console.error(e); return []; })).map(z => ({ ...z, svgZid: z.svg }));   // bez WebGL-a: crtež
        if (zid.length) for (const z of zid) b.push({ novaStrana: true }, { naslov: `Pogled spreda – ${z.naziv} (${z.sirina} mm) – elementi i mere`, slika: z.slika || await svgUSliku(z.svgZid, 1700), maxH: 820 },
            { tabela: { vel: 19, zaglavlje: ["Br.", "Element", "š × v × d (mm)"], kolone: [[90, true], [690, false], [300, true]], redovi: z.redovi } });
        else { const fr = await frontSaMeramaSpoljnog(p).catch(() => null);   // stari projekat bez skice iz mera: slika iz SketchUp-a
            if (fr) b.push({ novaStrana: true }, { naslov: "Pogled spreda – mere elemenata (š × v × d, mm)", slika: uSirinu(fr.slika), maxH: 1360 },
                ...(fr.priblizno ? [{ tekst: "≈ mere su približne (iz razmere slike). Za tačne mere: u SketchUp ekstenziji „🔄 Osveži iz SketchUp-a“ (dodatak 1.33.0).", vel: 17 }] : [])); }
        b.push({ novaStrana: true });
        b.push({ naslov: "Elementi (grupe iz SketchUp-a)" }, { tabela: { vel: 19, zaglavlje: ["Element", "Delova (kom)", "Najveća mera (mm)"], kolone: [[640, false], [200, true], [240, true]], redovi: elementiSpoljnog(p) } });
        const dz = await dezeniSpoljnogZaPdf(p), vid = new Set(), dzJed = dz.filter(d => d.sifra && !vid.has(d.sifra) && vid.add(d.sifra)).map(d => ({ sifra: d.sifra, naziv: d.naziv, img: d.img }));   // kao u ponudi: svaki dezen jednom, sa sličicom (21.12.)
        if (dzJed.length) b.push({ naslov: "Dezeni" }, { dezeni: dzJed });
        b.push(...await kosiZaPdf(kosiDrugo(p)));
        const otvT = otvoriDrugo(p);
        for (let i = 0; i < otvT.length; i += 2) { const par = otvT.slice(i, i + 2); b.push(...(i ? [] : [{ naslov: "Otvori (mm, od donjeg levog ugla elementa, gledano spreda)" }]), { slike: await Promise.all(par.map(([e, ime]) => svgUSliku(crtajOtvore(e, ime), 1000))), natpisi: par.map(([e]) => e.naziv), maxH: 420 }); }
        napomene = [...porukeMerenja(p), ...napomene];
        if (r.uredjaji.length) b.push({ naslov: "Uređaji za ugradnju" }, { tekst: r.uredjaji.map(x => "• " + x).join("\n"), vel: 19 });
    } else if (p.vrsta === "garderober") {
        const d = await podaciGarderobera(p);
        try { b.push({ slike: [await svgUSliku(crtajGarderober(d.plan, d.model, { saVratima: true }), 1000), await svgUSliku(crtajGarderober(d.plan, d.model, { saVratima: false }), 1000)], natpisi: ["Sa vratima", "Bez vrata (raspored unutra)"], maxH: 560 }); } catch (e) { }
        try { b.push({ novaStrana: true }, { naslov: "Pogled spreda – mere elemenata (š × v, mm)", slika: uSirinu(await svgUSliku(crtajGarderober(d.plan, d.model, { saVratima: true, mereElemenata: true }), 1700)), maxH: 1360 }, { novaStrana: true }); } catch (e) { }
        b.push({ naslov: "Elementi (redom)" }, { tabela: { zaglavlje: ["Zid", "Element", "Širina"], kolone: [[120, false], [760, false], [200, true]], redovi: elementiGarderobera(d) } });
        b.push(...await kosiZaPdf(kosiDrugo(p)));
        const otvG = otvoriDrugo(p);
        for (let i = 0; i < otvG.length; i += 2) { const par = otvG.slice(i, i + 2); b.push(...(i ? [] : [{ naslov: "Otvori u leđima (mm, od donjeg levog ugla korpusa, gledano spreda)" }]), { slike: await Promise.all(par.map(([e, ime]) => svgUSliku(crtajOtvore(e, ime), 1000))), natpisi: par.map(([e]) => e.naziv), maxH: 420 }); }
        napomene = [...porukeMerenja(p), ...(d.r.napomeneIzrade || napomene)];
    } else if (plan) {
        const opts = { radna: m.radna, deko: m.deko, dekoGornji: m.dekoGornji, obloga: m.obloga };
        try { b.push({ naslov: "3D skica", slika: await svgUSliku(crtajPerspektiva(plan, m.front, m.gornji, m.radna, "skica", opts), 1000), maxH: 560 }); } catch (e) { }
        try { b.push({ novaStrana: true }, { naslov: "Pogled spreda – mere elemenata (š × v, mm)", slika: uSirinu(await svgUSliku(crtajSpreda(plan, m.front, m.gornji, { ...opts, mereElemenata: true, zone: true }), 1700)), maxH: 1360 }, { novaStrana: true }); } catch (e) { }
        const kosi = kosiPlana(plan);
        for (let i = 0; i < kosi.length; i += 2) { const par = kosi.slice(i, i + 2); b.push(...(i ? [] : [{ naslov: "Viseći po kosini (spoljne mere korpusa, mm)" }]), { slike: await Promise.all(par.map(([e, ime]) => svgUSliku(crtajKosi(e, ime), 1000))), natpisi: par.map(([e]) => e.naziv), maxH: 420 }); }
        const otv = otvoriPlana(plan);
        for (let i = 0; i < otv.length; i += 2) { const par = otv.slice(i, i + 2); b.push(...(i ? [] : [{ naslov: "Otvori u leđima (mm, od donjeg levog ugla korpusa, gledano spreda)" }]), { slike: await Promise.all(par.map(([e, ime]) => svgUSliku(crtajOtvore(e, ime), 1000))), natpisi: par.map(([e]) => e.naziv), maxH: 420 }); }
        b.push({ naslov: "Mere prostora" }, { tabela: { vel: 19, kolone: [[480, false], [600, false]], redovi: [...mereProstora(p), ...mereFrizidera(plan)] } });
        b.push({ naslov: "Elementi (redom, s leva na desno)" }, { tabela: { vel: 19, zaglavlje: ["Zid", "Element", "Širina"], kolone: [[120, false], [760, false], [200, true]], redovi: elementiKuhinje(plan) } });
        const po = opcijePlana(p), ur = p.uredjaji || {}, dm = cm => cm ? String(Math.round(cm * 10)) : "?";
        const redovi = uredjajiKuhinje(po).map(([k, naziv]) => { const u = ur[k] || {}; return [naziv, u.sifra ? `${u.proizvodjac ? u.proizvodjac + " " : ""}${u.sifra}` : "– (upisati)", u.sirinaCm ? `${dm(u.sirinaCm)}×${dm(u.visinaCm)}×${dm(u.dubinaCm)}` : "", u.nisaSirinaCm ? `${dm(u.nisaSirinaCm)}×${dm(u.nisaVisinaCm)}×${dm(u.nisaDubinaCm)}` : ""]; });
        if (redovi.length) b.push({ naslov: "Uređaji za ugradnju" }, { tabela: { vel: 19, zaglavlje: ["Uređaj", "Šifra", "Mere (mm)", "Niša (mm)"], kolone: [[420, false], [300, false], [180, false], [180, false]], redovi } });
        napomene = [...porukeMerenja(p), ...(r.uredjaji || []), ...napomene];
    }
    const obl = await blokoviObloge(p); b.push(...obl.b); napomene = [...napomene, ...obl.n];   // 🧱 obloga zida (24.12.)
    if (napomene.length) b.push({ naslov: "Napomene za izradu i montažu" }, { tekst: napomene.map(x => "• " + x).join("\n"), vel: 19 });
    return { b, logo };
}
// ---------- Fajl projekta (čuvanje i otvaranje) ----------
const uDataUrl = blob => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
// Zajednički paket projekta (.mist): projekat + slike + model po pločama (SketchUp / OpenCutList) + krojna lista + ponuda.
// Isti paket ide u fajl, na GitHub (sinhronizacija) i u SketchUp dodatak.
async function paketProjekta(p, { saSlikama = true } = {}) {
    const { modelKuhinje, krojnaLista } = await import("./model3d.js");
    let model = null, krojna = [], ponuda = null;
    if (p.vrsta === "spoljni" && p.tvset) try { model = await modelTv(p); krojna = krojnaLista(model); } catch (e) { console.error(e); }   // TV set: model iz elemenata (za SketchUp)
    else if (p.vrsta === "kupac" || p.vrsta === "spoljni") { /* kupac i projekat iz SketchUp-a: bez modela */ }
    else if (p.vrsta === "garderober") try {
        const d = await podaciGarderobera(p); model = d.model; krojna = krojnaLista(model);
        ponuda = { stavke: d.r.stavke, izrada: d.r.izrada, prevoz: d.r.prevoz, ukupno: d.r.ukupno, kurs: d.r.kurs, ukupnoEur: d.r.ukupnoEur, napomeneIzrade: d.r.napomeneIzrade, kantovi: { pvc: obracunIzPodesavanja().kant?.pvc, abs: obracunIzPodesavanja().kant?.abs } };
    } catch (e) { console.error(e); }
    else try {
        const baza = await dezeni(), m = materijal(p, baza), plan = planProjekta(p);
        model = primeniKantIzmene(modelKuhinje(plan, m, obracunIzPodesavanja().kant || {}), p.kantIzmene); krojna = krojnaLista(model);
        const r = obracunaj(plan, m, await ceneOkova(), { ...opcijeCene(p), ...obracunIzPodesavanja(), kantDelta: kantDeltaKuhinje(plan, m, p.kantIzmene), plocaDelta: plocaDeltaKuhinje(plan, m, p.kantIzmene), ...(p.kantIzmene && Object.keys(p.kantIzmene).length ? { krojnaKuhinje: (pl, mt) => krojnaListaT(primeniKantIzmene(modelKuhinjeT(pl, mt, {}), p.kantIzmene)) } : {}), rucice: (p.planOpcije || {}).rucice, ploca: (p.planOpcije || {}).ploca, plocaTip: (p.planOpcije || {}).plocaTip });
        ponuda = { stavke: r.stavke, izrada: r.izrada, prevoz: r.prevoz, ukupno: r.ukupno, kurs: r.kurs, ukupnoEur: r.ukupnoEur, napomeneIzrade: r.napomeneIzrade, kantovi: { pvc: obracunIzPodesavanja().kant?.pvc, abs: obracunIzPodesavanja().kant?.abs } };
    } catch (e) { /* projekat još nema raspored */ }
    if (model && p.oblogeZida) model.elementi = model.elementi.filter(e => !e.obloga || e.delovi.length);
    if (model) krojna = saRucnim(krojna, p);
    const sl = saSlikama ? await slike.zaProjekat(p.id) : [];
    const osn = osnovaZaSketchUp(p, model);
    return { format: "mist-app-projekat", verzija: 2, aplikacija: VERZIJA, sacuvano: new Date().toISOString(), projekat: osn ? { ...p, prostor: { ...p.prostor, osnova: osn } } : p,
        slike: await Promise.all(sl.map(async s => ({ datum: s.datum, podatak: await uDataUrl(s.blob) }))), model, krojnaLista: krojna, ponuda };
}
// Kuhinja u nacrtanom prostoru (SketchUp): poravnava se u uglu, uz čeoni zid – ne na slobodnom kraju levog zida.
// Ako se dužina zida u projektu razlikuje od nacrtane, razlika ostaje na slobodnom kraju, a ugao naleže na oba zida.
function osnovaZaSketchUp(p, model) {
    const pr = p.prostor, o = pr && pr.zidovi ? oblikIzZidova(p.zidoviKuhinje) : null;
    if (!model || !model.zidovi || !o || o.greska) return null;
    const zm = model.zidovi.length > 1 ? model.zidovi.find(z => z.uloga === "nazad") : model.zidovi[0];
    const i = zm ? ["A", "B", "C"].indexOf(zm.kljuc) : -1, sw = i >= 0 ? pr.zidovi[o.zidovi[i]] : null;
    if (!sw || !sw.pocetak || !sw.pravac) return null;
    const levo = model.zidovi.some(z => z.uloga === "levo"), desno = model.zidovi.some(z => z.uloga === "desno");
    const pomak = !levo && desno ? (Number(sw.duzina) || 0) - (Number(zm.duzina) || 0) : 0;       // samo desni ugao: poravnanje na kraju čeonog zida
    const poc = [sw.pocetak[0] + sw.pravac[0] * pomak, sw.pocetak[1] + sw.pravac[1] * pomak, sw.pocetak[2] || 0];
    return { zid: zm.kljuc, pocetak: poc, pravac: sw.pravac, normala: sw.normala };
}
async function izveziFajl(p) {
    const fajl = await paketProjekta(p);
    sacuvajBlob(new Blob([JSON.stringify(fajl)], { type: "application/json" }), imeFajla(p, "mist"));
    poruka("Projekat je sačuvan u fajl .mist (otvara se u aplikaciji i u SketchUp dodatku).");
}
// Pitanje pre čuvanja .TAB: materijal iz modela koji nije ploča iz kataloga (staklo, ogledalo…) – izostavi, posebna tabla ili na tablu dezena iz projekta.
// Vraća { materijal: "izostavi" | "posebno" | dezen } ili null (odustao).
const SLIKA_VAN_KATALOGA = `<svg viewBox="0 0 240 90" width="240" height="90"><rect x="6" y="8" width="104" height="72" rx="3" fill="#e9e2d3" stroke="#8a7a5c"/><rect x="14" y="16" width="40" height="56" fill="#c9b48f" stroke="#6b5636"/><rect x="60" y="16" width="42" height="26" fill="#c9b48f" stroke="#6b5636"/><text x="58" y="66" font-size="10" fill="#5f5e5a">tabla</text>
<path d="M118 44 h22" stroke="#888" stroke-width="2"/><path d="M134 38 l8 6 -8 6" fill="none" stroke="#888" stroke-width="2"/>
<rect x="150" y="14" width="80" height="60" rx="3" fill="#cfe3ef" stroke="#5a7d92"/><path d="M160 22 l20 0 -28 40" stroke="#fff" stroke-width="3" opacity=".8"/><text x="160" y="86" font-size="10" fill="#5f5e5a">staklo / ogledalo</text>
<path d="M150 14 L230 74 M230 14 L150 74" stroke="#a32d2d" stroke-width="3"/></svg>`;
function pitajVanKataloga(van, uProjektu) {
    return new Promise(ok => {
        const mats = [...new Map(van.map(r => [r.materijal || "(bez materijala)", 0])).keys()], izbor = {};
        const table = [...new Map(uProjektu.map(d => [d.s + "|" + d.d, d])).values()];
        let gotovo = false;
        const redovi = mats.map(m => {
            const rr = van.filter(r => (r.materijal || "(bez materijala)") === m), kom = rr.reduce((a, r) => a + r.kom, 0);
            izbor[m] = "izostavi";
            const sel = h("select", { onchange: e => { const v = e.target.value; izbor[m] = v === "izostavi" || v === "posebno" ? v : table[+v]; } },
                h("option", { value: "izostavi" }, "🚫 izostavi (ne seče se)"), h("option", { value: "posebno" }, "➕ posebna tabla (kako je u modelu)"),
                ...table.map((d, i) => h("option", { value: String(i) }, `↪ na tablu: ${d.s} – ${nazivDezena(d)}`)));
            return h("div", { class: "karta" }, h("b", {}, m), h("p", { class: "sitno" }, `${kom} kom: ` + rr.slice(0, 4).map(r => `${r.kratko || r.naziv || "deo"} ${Math.round(r.duzina * 10)}×${Math.round(r.sirina * 10)}`).join(", ") + (rr.length > 4 ? " …" : "")), h("label", { class: "polje" }, sel));
        });
        const slika = h("div", { style: "text-align:center" }); slika.innerHTML = SLIKA_VAN_KATALOGA;
        const l = otvoriList("⚠ Materijal koji nije ploča iz kataloga",
            slika, h("p", { class: "opis" }, "Ovi delovi u modelu nemaju dezen iz kataloga (npr. staklo, ogledalo ili materijal nepoznatog imena). Izaberite šta da bude sa njima u fajlu za sečenje:"),
            ...redovi,
            h("button", { class: "dugme", onclick: () => { gotovo = true; l.remove(); ok(izbor); } }, "💾 Sačuvaj .TAB"));
        l.zatvori = () => { if (!gotovo) ok(null); };
    });
}
// Krojna lista sa kantovima (CSV za Excel, po principu OpenCutList: kant na ivicama dužine i širine)
async function izveziZaMasinu(p, zb = null) {   // zb: zbirna lista svih projekata kupca (već spojena)
    if (!zb && !await pregledSaProverom(p, "Sačuvaj krojnu listu za formatizer")) return;
    const { krojnaZaMasinu, FORMATI_MASINE, krojnaLista, wintableProjekat } = await import("./model3d.js");
    const pk = zb || p.vrsta === "spoljni" ? null : await paketProjekta(p, { saSlikama: false });
    const lista = zb ? zb.lista : primeniIzmeneKroja(p.vrsta === "spoljni" ? saRucnim(await krojnaSpoljnogApp(p.delovi, { zaMasinu: true }), p) : pk.krojnaLista, p.krojnaIzmene, p.krojnaTrake, podelaDelova(p));
    if (!lista || !lista.length) { poruka("Prvo izaberite raspored i dezene."); return; }
    const f = podesavanja().formatMasine || "wintable", ime = (FORMATI_MASINE.find(([k]) => k === f) || ["", ""])[1];
    if (f === "wintable") {
        const poEl = zb ? zb.poEl : pk && pk.model ? primeniIzmeneKroja(saRucnim(krojnaLista(pk.model, { poElementu: true }), p), p.krojnaIzmene, p.krojnaTrake, podelaDelova(p)) : lista;
        const svi = (await dezeni()).dezeni, dezen = (s, deb) => { const l = svi.filter(d => d.s === s); return l.find(d => Math.abs((d.d || 18) - deb) < 1) || l[0] || null; };
        const dezenZa = r => {                                           // dezen iz kataloga po šifri (i kad je ime iz SketchUp-a drugačije napisano)
            const ime = String(r.sifra || r.materijal || "").trim(), mm = (Number(r.debljina) || 1.8) * 10, radna = !!r.radna || /radna/i.test(`${r.naziv || ""} ${r.materijal || ""}`);
            const l = svi.filter(d => d.s && (ime === d.s || ime.startsWith(d.s + " ")));
            const duz = Math.max(0, ...l.map(d => d.s.length)), k = l.filter(d => d.s.length === duz);
            return k.sort((a, b) => ((tipPloce(a) === "R") !== radna) - ((tipPloce(b) === "R") !== radna) || Math.abs((a.d || 18) - mm) - Math.abs((b.d || 18) - mm))[0] || null;
        };
        // materijali kojih nema u katalogu dezena (staklo, ogledalo, nepoznato ime): pre čuvanja se pita šta s njima
        const van = poEl.filter(r => !(r.sifra || dezenZa(r)));
        const izbor = van.length ? await pitajVanKataloga(van, poEl.filter(r => r.sifra || dezenZa(r)).map(dezenZa).filter(Boolean)) : {};
        if (!izbor) return;                                                // odustao
        const izostavljeno = [];
        const zaSecenje = poEl.flatMap(r => {
            if (r.sifra || dezenZa(r)) return [r];
            const x = izbor[r.materijal || "(bez materijala)"] || "izostavi";
            if (x === "izostavi") { izostavljeno.push(r); return []; }
            return [x === "posebno" ? r : { ...r, _dz: x }];
        });
        if (!zaSecenje.length) { poruka("Nema ploča za sečenje."); return; }
        const w = wintableProjekat(zaSecenje, { projekat: [p.kupacNaziv, p.naziv].filter(Boolean).join(" ") || "MiSt", kantovi: zb ? zb.kantovi : (pk && pk.model && pk.model.kantovi) || {}, dezen, dezenZa: r => r._dz || dezenZa(r), meraTable: r => ((zb ? zb.krojnaTable : p.krojnaTable) || {})[r.materijal] || null });
        sacuvajBlob(new Blob([w.podatak], { type: "application/octet-stream" }), imeFajla(p, "TAB", "Wintable"));
        const kriv = zaSecenje.filter(r => r.godPoSirini && imaPravacD(r._dz || dezenZa(r)));   // god iz SketchUp-a ide po kraćoj strani (traženo 21.12.: napomena)
        if (kriv.length) setTimeout(() => otvoriList("⚠ God po kraćoj strani", h("p", { class: "opis" }, `U SketchUp modelu ${kriv.length === 1 ? "ovaj komad ima" : "ovi komadi imaju"} god (crvena osa komada) po kraćoj strani. Wintable ih seče tako, kako je u modelu. Ako god treba da ide po dužoj strani, okrenite komad u SketchUp-u, pa „⬇ Osveži iz SketchUp-a“.`),
            ...kriv.map(r => { const k = r.kant || {}, n = {}; for (const [a, b] of [["d1", "s1"], ["d2", "s2"], ["s1", "d1"], ["s2", "d2"]]) if (k[b]) n[a] = k[b]; const dz = r._dz || dezenZa(r);
                return crtezKomada({ naziv: r.kratko || r.naziv, element: r.element ? imeElementa(r.element) : "", dezen: dz ? `${dz.s} – ${nazivDezena(dz)}` : r.materijal, dz, duzina: r.sirina, sirina: r.duzina, debljina: r.debljina, kant: n, sifra: dz ? dz.s : "", god: "s", kol: r.kom || 1 }); })), 300);
        poruka(`🪚 Wintable (.TAB) za Selco SK4: jedan fajl – ${w.table} tabli (dezena), ${w.delova} delova.` + (w.nejasne.length ? ` ⚠ Proverite trake na nalepnici (više traka na istom delu): ${w.nejasne.map(r => `${r.kratko || r.naziv} ${Math.round(r.duzina * 10)}×${Math.round(r.sirina * 10)}`).join(", ")}.` : "") + (izostavljeno.length ? ` Izostavljeno: ${izostavljeno.reduce((a, r) => a + r.kom, 0)} kom (${[...new Set(izostavljeno.map(r => r.materijal))].join(", ")}).` : ""));
        return;
    }
    sacuvajBlob(new Blob([krojnaZaMasinu(lista, f)], { type: "text/csv;charset=utf-8" }), imeFajla(p, "csv", `Krojna lista za mašinu (${f})`));
    poruka(`🪚 Krojna lista za mašinu: ${ime} (${lista.length} redova).`);
}
async function izveziKrojnu(p) {
    const { krojnaCsv } = await import("./model3d.js");
    if (!await pregledSaProverom(p, "Sačuvaj krojnu listu (CSV)")) return;
    const pk = p.vrsta === "spoljni" ? { krojnaLista: saRucnim(await krojnaSpoljnogApp(p.delovi || []), p) } : await paketProjekta(p, { saSlikama: false });
    if (!pk.krojnaLista.length) { poruka(p.vrsta === "spoljni" ? "Projekat nema ploča za krojnu listu." : "Prvo izaberite raspored i dezene."); return; }
    const lista = primeniIzmeneKroja(pk.krojnaLista, p.krojnaIzmene, p.krojnaTrake, podelaDelova(p));
    const nep = await nepotvrdjenoProjekta(p);
    sacuvajBlob(new Blob([krojnaCsv(lista) + (nep.length ? `\r\n"NEPOTVRĐENE MERE: ${tekstNepotvrdjenog(nep).replace(/"/g, '""')}"` : "")], { type: "text/csv;charset=utf-8" }), imeFajla(p, "csv", "Krojna lista"));
    poruka(`📐 Krojna lista sačuvana (${lista.length} redova).`);
}
// paket (.mist) → projekat u telefonu; zadrziId: isti projekat sa drugog uređaja (GitHub) zamenjuje lokalni
async function uveziPaket(d, zadrziId = false) {
    if (d.format !== "mist-app-projekat" || !d.projekat) throw new Error("ovo nije fajl MiSt kuhinje (.mist)");
    const p = { ...d.projekat, id: zadrziId && d.projekat.id ? d.projekat.id : noviId() };
    if (zadrziId) for (const s of await slike.zaProjekat(p.id)) await slike.obrisi(s.id);
    if (zadrziId && d.projekat.izmenjen) await projekti.sacuvajTiho(p);           // projekat sa drugog uređaja zadržava svoje vreme izmene
    else await projekti.sacuvaj(p);
    for (const s of d.slike || []) await slike.dodaj(p.id, await (await fetch(s.podatak)).blob());
    return p;
}
async function uveziFajl(f) {
    if (!f) return;
    if (/\.csv$/i.test(f.name)) {                                         // krojna lista iz OpenCutList-a → projekat „Iz SketchUp-a / CSV“
        try { const delovi = deloviIzCsv(await f.text()); const p = await noviSpoljni(f.name.replace(/\.csv$/i, ""), delovi, "CSV (OpenCutList)"); poruka(`Učitano ${delovi.length} delova iz krojne liste.`); location.hash = `#/p/${p.id}/dezeni`; }
        catch (e) { poruka("CSV nije učitan: " + e.message); }
        return;
    }
    let paket; try { paket = JSON.parse(await f.text()); } catch (e) { poruka("Fajl nije otvoren: " + e.message); return; }
    if (paket && paket.format === "mist-skp-delovi") {                     // model iz SketchUp-a (dodatak: „Izvezi model za aplikaciju“) → krojna lista, okov, ponuda
        try { const p = await noviSpoljni(paket.ime || f.name.replace(/(\.mist-skp)?\.json$/i, ""), paket.delovi || [], "SketchUp model (.json)", paket.skice || null);
            const ost = (paket.ostalo || []).map(d => d.naziv).filter(Boolean);
            poruka(`Prepoznato ${(paket.delovi || []).length} vrsta ploča iz SketchUp modela` + (ost.length ? ` (van krojne liste: ${[...new Set(ost)].join(", ")})` : "") + ".");
            location.hash = `#/p/${p.id}/dezeni`; }
        catch (e) { poruka("Model nije prepoznat: " + e.message); }
        return;
    }
    try { const p = await uveziPaket(paket); poruka("Projekat je otvoren."); location.hash = `#/p/${p.id}/podaci`; }
    catch (e) { poruka("Fajl nije otvoren: " + e.message); }
}
// 💾 Sačuvaj (strana Ponuda): projekat u ovom uređaju i na GitHub-u – izmene vide svi računari (SketchUp, telefon)
function dugmeSacuvaj(p) {
    return h("div", { class: "sacuvaj-red" }, h("button", { class: "glavno sacuvaj-svuda", onclick: async e => {
        const b = e.currentTarget; b.disabled = true;
        try {
            await projekti.sacuvaj(p);
            if (!podesavanja().githubToken) poruka("💾 Sačuvano u ovom uređaju. Da bi izmene videli i drugi računari, povežite GitHub (⚙ Podešavanja).");
            else { await naGithub(p); poruka("💾 Sačuvano – izmene su na GitHub-u i vide se na svim računarima.");
                if (p.vrsta === "spoljni" && window.sketchup && window.sketchup.posalji_skp) setTimeout(() => posaljiSkp(p), 1200); }   // i ceo SketchUp model (drugi računar: ⬇ Uvezi u SketchUp)
        } catch (er) { poruka("💾 Sačuvano u ovom uređaju, ali ne i na GitHub-u: " + er.message); }
        b.disabled = false; } }, "💾 Sačuvaj izmene (za sve računare)"),
        h("button", { class: "sacuvaj-svuda", onclick: async e => { const b = e.currentTarget; b.disabled = true; try { await novaVerzija(p); } catch (er) { poruka("Nova verzija nije napravljena: " + er.message); } b.disabled = false; } },
            "🗂 Sačuvaj kao novu verziju (stara ostaje)"));
}
// 🗂 Nova verzija projekta: pita kom kupcu se dodaje, pa pravi kopiju „Naziv v2“, „v3“… (sa slikama i skicama); stari projekat ostaje kakav je
async function novaVerzija(p) {
    await projekti.sacuvaj(p);
    const osnova = String(p.naziv || ikonaStavke(p)).replace(/\s+v\d+$/i, "").trim();
    const k = await izaberiKupca(osnova + " – nova verzija", p.kupacId);
    if (!k) return;
    const imena = new Set((await stavkeKupca(k.id)).map(x => x.naziv));
    let n = 2;
    while (imena.has(`${osnova} v${n}`)) n++;
    const nov = JSON.parse(JSON.stringify(p));
    Object.assign(nov, { id: noviId(), naziv: `${osnova} v${n}`, napravljen: new Date().toISOString(), verzijaOd: p.id });
    delete nov.github; delete nov.skpModel; delete nov.avansIznos; delete nov.avansValuta; delete nov.avansKurs; delete nov.link3d;   // uplaćen avans ostaje na staroj verziji (da se ne računa dva puta)
    podaciKupcaUStavku(k, nov);
    for (const s of await slike.zaProjekat(p.id)) { await slike.dodaj(nov.id, s.blob); await new Promise(r => setTimeout(r, 5)); }   // isti redosled slika (3D, spreda, odozgo)
    await projekti.sacuvaj(nov);
    if (podesavanja().githubToken) try { await naGithub(nov); } catch (er) { poruka("GitHub: " + er.message); }
    poruka(`🗂 Nova verzija „${nov.naziv}“ je kod kupca „${k.naziv}“ – stara je ostala.`);
    location.hash = `#/p/${nov.id}/ponuda`;
}
// GitHub: pošalji jedan projekat / sinhronizuj sve (noviji pobeđuje)
async function naGithub(p) {
    const g = await import("./github.js");
    poruka("☁ Šaljem na GitHub…");
    await g.posaljiNaGithub(await paketProjekta(p));
    p.github = new Date().toISOString(); await projekti.sacuvaj(p);
    poruka("☁ Projekat je na GitHub-u – vidi se u SketchUp-u i na drugim uređajima.");
}
async function sinhronizujGithub(dugme) {
    dugme.disabled = true; const t0 = dugme.textContent; dugme.textContent = "☁ sinhronizujem…";
    const r = await autoSinhronizacija({ tiho: false, javi: t => dugme.textContent = t });
    if (r) { poruka(`☁ Sinhronizovano: preuzeto ${r.preuzeto}, poslato ${r.poslato}.`); prikazi(); }
    dugme.disabled = false; dugme.textContent = t0;
}
// ===== Automatska sinhronizacija svih projekata (svaki povezani uređaj: telefon, laptop, Windows, SketchUp) =====
// Pamti se SHA fajla na GitHub-u i vreme izmene pri poslednjoj sinhronizaciji: prenosi se samo ono što se promenilo, noviji pobeđuje.
let sinhUToku = false;
const lokalnoMenjan = l => !!l.izmenjen && l.izmenjen !== l.githubIzm;
async function autoSinhronizacija({ tiho = true, javi = () => { } } = {}) {
    const s = podesavanja();
    if (!s.githubToken || !s.githubRepo || sinhUToku || navigator.onLine === false) return null;
    sinhUToku = true;
    let preuzeto = 0, poslato = 0;
    await uskladiKurs();
    try {
        const g = await import("./github.js");
        // obrisani: spisak sa GitHub-a + obrisani ovde (i bez interneta) – brišu se svuda i ne vraćaju se
        const lok = lokalniObrisani(), ob = await g.citajObrisane();
        const tomb = Object.keys(lok).some(id => !ob.lista[id]) ? await g.dodajObrisane(lok) : ob.lista;
        sacuvajObrisane({ ...lok, ...tomb });
        let dalje = await g.listaNaGithubu(), lokalni = await projekti.sve();
        for (const f of dalje.filter(f => tomb[f.id])) await g.obrisiSaGithuba(f.id).catch(() => { });
        const brisano = lokalni.filter(l => tomb[l.id]);
        for (const l of brisano) await obrisiProjekat(l.id, { lokalno: true });
        if (brisano.length && (!location.hash || location.hash === "#/")) prikazi();
        dalje =dalje.filter(f => !tomb[f.id]); lokalni = lokalni.filter(l => !tomb[l.id]);
        // oznaka ide u trenutno sačuvan projekat: ono što je korisnik menjao dok se slalo ostaje i šalje se sledeći put
        const oznaci = async (p, sha) => { const s = await projekti.uzmi(p.id) || p; s.githubSha = sha; s.githubIzm = p.izmenjen; s.github = new Date().toISOString(); await projekti.sacuvajTiho(s); };
        const posalji = async l => { javi(`☁ šaljem ${++poslato}…`); const r = await g.posaljiNaGithub(await paketProjekta(l)); await oznaci(l, r && r.content && r.content.sha); };
        for (const f of dalje) {
            const l = lokalni.find(x => x.id === f.id);
            if (l && l.githubSha === f.sha) { if (lokalnoMenjan(l)) await posalji(l); continue; }     // na GitHub-u nije menjan od poslednjeg puta
            const d = await g.preuzmiSaGithuba(f.id);
            const vD = new Date(d.projekat.izmenjen || d.sacuvano || 0), vL = new Date((l && l.izmenjen) || 0);
            if (!l || !lokalnoMenjan(l) || vD > vL) { javi(`☁ preuzimam ${++preuzeto}…`); const p = await uveziPaket(d, true); await oznaci(p, f.sha); }
            else await posalji(l);
        }
        for (const l of lokalni.filter(x => !dalje.some(f => f.id === x.id))) {
            if (l.githubSha && !lokalnoMenjan(l)) { await obrisiProjekat(l.id, { lokalno: true }); continue; }   // obrisan na drugom uređaju
            await posalji(l);
        }
        if (preuzeto) await pretvoriUKupce().catch(() => { });          // projekti sa uređaja sa starom verzijom → kupac sa stavkom
        if (preuzeto) setTimeout(() => pitajZaImena().catch(() => { }), 300);   // imena po fajlu (507ee5b5-…) → pitaj pravo ime
        if (preuzeto && (!location.hash || location.hash === "#/")) prikazi();
        else if (preuzeto && tiho) poruka(`☁ Stigli su projekti sa drugih uređaja (${preuzeto}).`);
        return { preuzeto, poslato };
    } catch (e) { if (!tiho) poruka("GitHub: " + e.message); return null; }
    finally { sinhUToku = false; stanjeMreze(); ugasiLinkove(); }
}
// ---------- pokazatelj u gornjoj traci: bez interneta / koliko projekata čeka slanje / sve sinhronizovano ----------
let mrezaTajmer = 0;
async function stanjeMreze() {
    const m = $("#mreza"); if (!m) return;
    const s = podesavanja(), povezan = !!(s.githubToken && s.githubRepo), nema = navigator.onLine === false;
    let ceka = 0; if (povezan) try { ceka = (await projekti.sve()).filter(l => !l.githubSha || lokalnoMenjan(l)).length; } catch (e) { }
    m.hidden = !nema && !povezan; m.className = "mreza" + (nema ? " nema" : ceka ? " ceka" : "");
    const duga = t => h("span", { class: "duga" }, t);   // na telefonu ostaju samo znak i broj
    m.replaceChildren(...(nema ? ["📴", duga(" bez interneta"), ...(ceka ? [duga(" · čeka"), ` ${ceka}`] : [])] : sinhUToku ? ["☁ …"] : ceka ? ["☁", duga(" čeka"), ` ${ceka}`] : ["☁ ✓"]));
    m.title = nema ? "Sve se čuva na uređaju i šalje samo kad se internet vrati" : ceka ? "Izmene čekaju slanje – dodirnite za sinhronizaciju" : "Svi projekti su sinhronizovani";
}
const zakaziMrezu = () => { clearTimeout(mrezaTajmer); mrezaTajmer = setTimeout(stanjeMreze, 1500); };
// internet se vratio: odmah pošalji i preuzmi (projekti i cenovnik)
async function internetSeVratio() {
    stanjeMreze(); sinhronizujCenovnik().catch(() => { });
    if (!podesavanja().githubToken) { poruka("📶 Internet je ponovo tu."); return; }
    poruka("📶 Internet je ponovo tu – sinhronizujem…");
    const r = await autoSinhronizacija(); if (r) poruka(`☁ Sinhronizovano: poslato ${r.poslato}, preuzeto ${r.preuzeto}.`);
}
// male slike dezena na uređaj (oko 3 MB, jednom) – dezeni se vide i bez interneta
async function sacuvajSlikeDezena() {
    if (!("caches" in window) || !navigator.serviceWorker || !navigator.serviceWorker.controller || navigator.onLine === false || (navigator.connection || {}).saveData) return;
    const c = await caches.open("mist-slike-2"), ima = new Set((await c.keys()).map(r => new URL(r.url).pathname));
    const l = [...new Set((await dezeni()).dezeni.map(d => d.img || d.slika).filter(Boolean).filter(u => !/\.webp(\?|$)/.test(u)).map(u => new URL(malaSlika(u), location.href).href))].filter(u => !ima.has(new URL(u).pathname));
    for (let i = 0; i < l.length && navigator.onLine !== false; i += 8) { const ok = await Promise.all(l.slice(i, i + 8).map(u => fetch(u).then(r => r.ok).catch(() => false))); if (!ok.some(Boolean)) return; }   // u keš ih upisuje sw.js
}

// ---------- Pokretanje ----------
if ("serviceWorker" in navigator && location.protocol !== "file:") {
    const imao = !!navigator.serviceWorker.controller, sviCekaju = () => !document.querySelector(".list") && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");
    let dodirnuto = false; ["pointerdown", "keydown"].forEach(t => addEventListener(t, () => { dodirnuto = true; }, { once: true, capture: true }));
    // nova verzija je cela preuzeta: ako korisnik još ništa nije radio, prelazi se odmah; inače dugme, da se ne prekine posao
    navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!imao) { setTimeout(() => sacuvajSlikeDezena().catch(() => { }), 4000); return; }
        if (!dodirnuto && sviCekaju()) { location.reload(); return; }
        if (!document.querySelector(".nova-verzija")) document.body.append(h("button", { class: "nova-verzija", onclick: () => location.reload() }, "🔄 Nova verzija je spremna – dodirnite da se uključi")); });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => { const proveri = () => { if (navigator.onLine !== false) r.update().catch(() => { }); };
        setInterval(proveri, 30 * 60000); addEventListener("online", proveri); document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") proveri(); }); }).catch(() => { });
    setTimeout(() => sacuvajSlikeDezena().catch(() => { }), 8000);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });   // pregledač ne briše podatke kad ponestane mesta
}
osveziKurs().catch(() => {});                       // prodajni kurs evra (NBS) jednom dnevno
pretvoriUKupce().catch(e => console.error(e)).finally(() => prikazi());   // stari projekti → kupac sa stavkom
// automatska sinhronizacija: pri pokretanju, svakog minuta dok je aplikacija otvorena i kad se napušta (prelazak na drugu aplikaciju)
setTimeout(() => autoSinhronizacija(), 1500);
setTimeout(() => primeniNovaPravila().catch(() => { }).finally(() => pitajZaImena().catch(() => { })), 1500);              // 🔄 posle update-a: nova pravila na nezavršene projekte
setTimeout(() => sinhronizujCenovnik().catch(() => { }), 2500);             // 💲 cenovnik sa GitHub-a (isti na svim uređajima)
let cenovnikProveren = Date.now();
window.addEventListener("focus", () => { if (Date.now() - cenovnikProveren > 5 * 60000) { cenovnikProveren = Date.now(); sinhronizujCenovnik().catch(() => { }); } });   // 💲 i kad se aplikacija ponovo otvori (novi artikli sa drugih uređaja)
setInterval(() => { if (document.visibilityState === "visible") autoSinhronizacija(); }, 60000);
document.addEventListener("visibilitychange", () => autoSinhronizacija());
window.addEventListener("online", () => internetSeVratio());
window.addEventListener("offline", () => { stanjeMreze(); poruka("📴 Nema interneta – radite dalje, sve se čuva na uređaju i šalje kad se internet vrati."); });
window.addEventListener("mist-sacuvano", zakaziMrezu);
$("#mreza")?.addEventListener("click", async () => { if (navigator.onLine === false) { poruka("📴 Nema interneta – sve se čuva na uređaju i šalje samo kad se internet vrati."); return; } poruka("☁ Sinhronizujem…"); const r = await autoSinhronizacija({ tiho: false }); if (r) poruka(`☁ Sinhronizovano: poslato ${r.poslato}, preuzeto ${r.preuzeto}.`); });
stanjeMreze();

// Ilustracija vrste donjeg korpusa (za izbor korpusa): obris korpusa, frontovi, ručice
function ikonaKorpusa(v) {
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 60 64"); s.setAttribute("class", "ikona-korpusa");
    const el = (tag, a) => { const x = document.createElementNS(NS, tag); for (const k in a) x.setAttribute(k, a[k]); s.append(x); return x; };
    const r = (x, y, w, hh, f = "#c9b48f") => el("rect", { x, y, width: w, height: hh, fill: f, stroke: "#2a2018", "stroke-width": 1.2, rx: 1 });
    const ruc = (x, y, w = 10) => el("rect", { x, y, width: w, height: 2.2, fill: "#2a2018", rx: 1 });
    r(4, 4, 52, 6, "#8f8a84");                                              // radna ploča
    r(6, 56, 48, 5, "#c9b48f");                                             // cokla
    if (v === "v1") { r(7, 11, 46, 44); el("rect", { x: 46, y: 15, width: 2.2, height: 10, fill: "#2a2018", rx: 1 }); }
    else if (v === "v2") { r(7, 11, 22.5, 44); r(30.5, 11, 22.5, 44); el("rect", { x: 25, y: 15, width: 2.2, height: 10, fill: "#2a2018" }); el("rect", { x: 32.8, y: 15, width: 2.2, height: 10, fill: "#2a2018" }); }
    else if (v === "fA") { [[11, 9], [20, 9], [29, 9], [38, 17]].forEach(([y, hh]) => { r(7, y, 46, hh - 1); ruc(25, y + 2); }); }       // 150 + 150 + 150 + duboka
    else if (v === "fB") { [[11, 9], [20, 9], [29, 26]].forEach(([y, hh]) => { r(7, y, 46, hh - 1); ruc(25, y + 2); }); }                // 150 + 150 + duboka
    else if (v === "fJ") { [11, 22, 33, 44].forEach(y => { r(7, y, 46, 10); ruc(25, y + 3); }); }                                     // sve jednake fioke
    else if (v === "fC") { [[11, 9], [20, 9], [29, 13], [42, 13]].forEach(([y, hh]) => { r(7, y, 46, hh - 1); ruc(25, y + 2); }); }     // 150 + 150 + dve duboke
    else if (v === "zica") { r(7, 11, 46, 44); ruc(25, 32); [20, 30, 40].forEach(y => el("line", { x1: 12, y1: y, x2: 48, y2: y, stroke: "#6b5b4a", "stroke-width": 1, "stroke-dasharray": "2 2" })); }
    else if (v === "sud") { r(7, 11, 22.5, 44); r(30.5, 11, 22.5, 44); el("ellipse", { cx: 30, cy: 7, rx: 11, ry: 2.2, fill: "#d8dde2", stroke: "#2a2018" }); el("path", { d: "M30 5 v-4 h5", stroke: "#2a2018", fill: "none", "stroke-width": 1.4 }); }
    else if (v === "mas") { r(7, 11, 46, 44); ruc(20, 14, 20); el("rect", { x: 10, y: 19, width: 40, height: 33, fill: "none", stroke: "#6b5b4a", "stroke-width": 1, "stroke-dasharray": "2 2" }); el("circle", { cx: 30, cy: 35, r: 7, fill: "none", stroke: "#6b5b4a", "stroke-width": 1.2 }); }
    else if (v === "rerna") { r(7, 11, 46, 31, "#1f1f22"); el("rect", { x: 11, y: 16, width: 38, height: 22, fill: "#3b3d44", stroke: "#888" }); ruc(18, 13, 24); r(7, 43, 46, 12); ruc(25, 46); }
    return s;
}
