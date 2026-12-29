// 📡 Laser: svako merenje može da se izmeri tri puta, najmanja je sama ponuđena, a dodirom se menja (korisnik 27.12., obavezno za sva merenja laserom).
// Sve mere sa lasera (Bluetooth i SketchUp) prolaze ovuda, pa novi ekran ne mora ništa posebno da uradi.
import { zvuk } from "./zvuk.js";
import { saberi, samoTraka } from "./racun.js";
// „1 merenje / 3 merenja“ ispod svakog polja za meru (korisnik 28.12.); pamti se posebno za zidove, stvari na zidu i razmak zidova
const POCETNO = { zid: 3, stvar: 1, razmak: 1 }, kljuc = v => "mist_merenja_" + v;
const zapisano = v => { try { return Number(localStorage.getItem(kljuc(v))) || 0; } catch (e) { return 0; } };
export const brojMerenja = v => zapisano(v) === 3 ? 3 : zapisano(v) === 1 ? 1 : POCETNO[v] || 3;
export const triIzabrano = v => zapisano(v) === 3;                        // čovek je sam izabrao 3: tada i ukucana mera ide na 3 merenja
export const zapamtiBroj = (v, n) => { try { localStorage.setItem(kljuc(v), String(n)); } catch (e) { /* bez pamćenja */ } };
// „Automatsko preuzimanje“ (korisnik 28.12.): da = mera se sama upiše (posle 3 merenja najmanja), ne = čeka se potvrda i izbor. Dok čovek ne izabere: 1 merenje da, 3 merenja ne
const AUTO = "mist_merenja_auto";
export const samoUzima = v => { let z = null; try { z = localStorage.getItem(AUTO); } catch (e) { /* bez pamćenja */ } return z ? z === "da" : brojMerenja(v) === 1; };
export function birajBroj(v) {
    const pravi = (t, k) => { const e = document.createElement(t); if (k) e.className = k; return e; }, d = pravi("div", "broj-merenja");
    const klizac = (atr, sadrzaj, da, opis, fn) => { const b = pravi("button", "bm-prek"); b.type = "button"; b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(da)); b.setAttribute("aria-label", opis); b.dataset.merenja = atr; b.append(...sadrzaj); b.onclick = () => { fn(!da); crtaj(); const n = d.querySelector(`[data-merenja="${atr}"]`); if (n) n.focus({ preventScroll: true }); }; return b; };
    const natpis = (t, jak) => { const s = pravi("span", jak ? "jak" : ""); s.textContent = t; return s; };
    const crtaj = () => { const tri = brojMerenja(v) === 3, sam = samoUzima(v), pitanje = natpis("Automatsko preuzimanje"), opis = pravi("small");
        opis.textContent = sam ? tri ? "posle treće uzima najmanju" : "mera se odmah upiše" : tri ? "čeka da izaberete meru" : "čeka da potvrdite meru"; pitanje.append(opis);
        d.replaceChildren(klizac("broj", [natpis("1 merenje", !tri), pravi("i", "bm-dva"), natpis("3 merenja", tri)], tri, tri ? "Meri se 3 puta" : "Meri se jednom", da => zapamtiBroj(v, da ? 3 : 1)),
            klizac("auto", [pitanje, natpis(sam ? "da" : "ne", true), pravi("i")], sam, "Automatsko preuzimanje mere", da => { try { localStorage.setItem(AUTO, da ? "da" : "ne"); } catch (e) { /* bez pamćenja */ } })); };
    crtaj(); return d;
}
let otvoren = null; export const triOtvoreno = () => !!otvoren;
// broj: 1 ili 3 merenja; sam = posle poslednjeg merenja mera se sama upiše (3 merenja: najmanja), inače se čeka „Uzmi“
export function triMere(mm, uzmi, rucna = false, { broj = 3, sam = false } = {}) {
    if (otvoren) { otvoren.dodaj(mm); return; }
    const BR = broj;
    const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; }, mere = [];
    const fon = el("div", "tri-laser"), kar = el("div", "tri-laser-karta"), naslov = el("b", "", BR === 1 ? "📡 Potvrdite meru" : "📡 Izaberite meru"), opis = el("p", "sitno"), red = el("div", "tri-laser-red" + (BR === 1 ? " jedna" : "")), dno = el("div", "red"), pre = document.activeElement;
    fon.setAttribute("role", "dialog"); fon.setAttribute("aria-modal", "true"); fon.setAttribute("aria-label", BR === 1 ? "Potvrdite meru" : "Izaberite meru"); opis.setAttribute("aria-live", "polite");
    const zatvori = () => { otvoren = null; fon.remove(); window.removeEventListener("hashchange", zatvori); document.removeEventListener("keydown", tast, true); if (pre && pre.isConnected && !matchMedia("(pointer: coarse)").matches) pre.focus({ preventScroll: true }); };
    const tast = e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); zatvori(); } };
    let rucno = -1;   // mera koju je čovek izabrao umesto najmanje
    const uzmiDugme = el("button", "glavno rasiri"); uzmiDugme.type = "button"; const sada = () => rucno >= 0 ? rucno : mere.indexOf(Math.min(...mere)); uzmiDugme.onclick = () => { const v = mere[sada()]; if (v == null) return; zatvori(); zvuk("upisano"); uzmi(v); };
    const crtaj = () => {
        const naj = Math.min(...mere), najv = Math.max(...mere), r = najv - naj;
        red.replaceChildren(...Array.from({ length: BR }, (_, i) => { const v = mere[i], b = el("button", v == null ? "prazna" : "", ""); b.type = "button"; b.append(el("small", "", BR === 1 ? "izmereno" : `${i + 1}. mera`), el("strong", "", v == null ? "–" : String(v)), el("small", "", v == null ? "izmerite" : r > 0 && v === naj ? "najmanja" : r > 0 && v === najv ? "najveća" : "mm")); b.disabled = v == null; const ovo = v != null && i === sada(); b.classList.toggle("izabrana", ovo); b.setAttribute("aria-pressed", String(ovo)); b.onclick = () => { rucno = i; crtaj(); }; return b; }));
        unos.hidden = BR > 1 && mere.length >= BR; uzmiDugme.disabled = !mere.length; uzmiDugme.textContent = mere.length ? `✓ Uzmi ${mere[sada()]} mm` : "Čekam laser…";
        opis.textContent = BR === 1 ? "Ako nije dobra, izmerite ponovo: nova mera zameni ovu." : mere.length < BR ? `Izmerite još ${BR - mere.length === 1 ? "jednom" : "dva puta"}${sam ? ", pa se najmanja sama upiše" : " ili odmah uzmite ovu meru"}.` : r > 0 ? `Razlika je ${r} mm. Ponuđena je najmanja, dodirnite drugu ako treba.` : "Sve tri mere su iste.";
    };
    const dugme = (t, f) => { const b = el("button", "", t); b.type = "button"; b.onclick = f; return b; };
    dno.append(dugme("↺ Izmeri ponovo", () => { mere.length = 0; rucno = -1; crtaj(); opis.textContent = "Pritisnite dugme na laseru."; }), dugme("Odustani", zatvori));
    // mera može i da se ukuca, ako laser nije pri ruci
    const unos = el("div", "merac-unos tri-unos"), lab = el("label"), u = el("input"), dodajU = () => { const n = Number(String(saberi(u.value)).replace(/\s|\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); if (!(n > 0)) { u.focus(); return; } u.value = ""; if (otvoren) otvoren.dodaj(n); if (mere.length < BR) u.focus(); else uzmiDugme.focus(); };
    if (BR === 1) unos.classList.add("jedna");
    samoTraka(u); u.type = "text"; u.inputMode = "decimal"; u.autocomplete = "off"; u.placeholder = BR === 1 ? "ili upišite drugu meru" : "ili upišite meru"; u.setAttribute("aria-label", "Sledeća mera, mm"); u.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); dodajU(); } }; lab.append(u, el("span", "", "mm")); unos.append(lab, dugme(BR === 1 ? "Zameni" : "＋ Dodaj", dodajU));
    kar.append(naslov, opis, red, unos, uzmiDugme, dno); fon.append(kar); document.body.append(fon); if (pre && pre.blur) pre.blur();   // tastatura i traka „+ −“ se sklanjaju
    otvoren = { dodaj: v => { if (BR === 1) { mere.length = 0; rucno = -1; } if (mere.length >= BR) { opis.textContent = "Već imate 3 mere. Uzmite jednu ili dodirnite „Izmeri ponovo“."; zvuk("ne"); return; } mere.push(v); if (sam && mere.length === BR) { const n = Math.min(...mere); zatvori(); zvuk("upisano"); uzmi(n); return; } zvuk(BR > 1 && mere.length === BR ? "treca" : "mera"); crtaj(); } };
    window.addEventListener("hashchange", zatvori); document.addEventListener("keydown", tast, true); otvoren.dodaj(mm); if (rucna) u.focus();
}
