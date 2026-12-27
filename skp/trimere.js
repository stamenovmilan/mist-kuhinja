// 📡 Laser: svako merenje može da se izmeri tri puta, najmanja je sama ponuđena, a dodirom se menja (korisnik 27.12., obavezno za sva merenja laserom).
// Sve mere sa lasera (Bluetooth i SketchUp) prolaze ovuda, pa novi ekran ne mora ništa posebno da uradi.
import { zvuk } from "./zvuk.js";
const BR = 3;
// „1 merenje / 3 merenja“ ispod svakog polja za meru (korisnik 28.12.); pamti se posebno za zidove, stvari na zidu i razmak zidova
const POCETNO = { zid: 3, stvar: 1, razmak: 1 }, kljuc = v => "mist_merenja_" + v;
const zapisano = v => { try { return Number(localStorage.getItem(kljuc(v))) || 0; } catch (e) { return 0; } };
export const brojMerenja = v => zapisano(v) === 3 ? 3 : zapisano(v) === 1 ? 1 : POCETNO[v] || 3;
export const triIzabrano = v => zapisano(v) === 3;                        // čovek je sam izabrao 3: tada i ukucana mera ide na 3 merenja
export const zapamtiBroj = (v, n) => { try { localStorage.setItem(kljuc(v), String(n)); } catch (e) { /* bez pamćenja */ } };
export function birajBroj(v) {
    const d = document.createElement("div"); d.className = "merac-odakle broj-merenja"; d.setAttribute("role", "group"); d.setAttribute("aria-label", "Koliko puta se meri");
    const crtaj = () => d.replaceChildren(...[[1, "1 merenje"], [3, "3 merenja"]].map(([n, t]) => { const b = document.createElement("button"), da = brojMerenja(v) === n; b.type = "button"; b.textContent = t; b.className = da ? "aktivan" : ""; b.setAttribute("aria-pressed", String(da)); b.onclick = () => { zapamtiBroj(v, n); crtaj(); }; return b; }));
    crtaj(); return d;
}
let otvoren = null;
export function triMere(mm, uzmi, rucna = false) {
    if (otvoren) { otvoren.dodaj(mm); return; }
    const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst != null) e.textContent = tekst; return e; }, mere = [];
    const fon = el("div", "tri-laser"), kar = el("div", "tri-laser-karta"), naslov = el("b", "", "📡 Izaberite meru"), opis = el("p", "sitno"), red = el("div", "tri-laser-red"), dno = el("div", "red"), pre = document.activeElement;
    fon.setAttribute("role", "dialog"); fon.setAttribute("aria-modal", "true"); fon.setAttribute("aria-label", "Izaberite meru"); opis.setAttribute("aria-live", "polite");
    const zatvori = () => { otvoren = null; fon.remove(); window.removeEventListener("hashchange", zatvori); document.removeEventListener("keydown", tast, true); if (pre && pre.isConnected && !matchMedia("(pointer: coarse)").matches) pre.focus({ preventScroll: true }); };
    const tast = e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); zatvori(); } };
    let rucno = -1;   // mera koju je čovek izabrao umesto najmanje
    const uzmiDugme = el("button", "glavno rasiri"); uzmiDugme.type = "button"; const sada = () => rucno >= 0 ? rucno : mere.indexOf(Math.min(...mere)); uzmiDugme.onclick = () => { const v = mere[sada()]; if (v == null) return; zatvori(); zvuk("upisano"); uzmi(v); };
    const crtaj = () => {
        const naj = Math.min(...mere), najv = Math.max(...mere), r = najv - naj;
        red.replaceChildren(...Array.from({ length: BR }, (_, i) => { const v = mere[i], b = el("button", v == null ? "prazna" : "", ""); b.type = "button"; b.append(el("small", "", `${i + 1}. mera`), el("strong", "", v == null ? "–" : String(v)), el("small", "", v == null ? "izmerite" : r > 0 && v === naj ? "najmanja" : r > 0 && v === najv ? "najveća" : "mm")); b.disabled = v == null; const ovo = v != null && i === sada(); b.classList.toggle("izabrana", ovo); b.setAttribute("aria-pressed", String(ovo)); b.onclick = () => { rucno = i; crtaj(); }; return b; }));
        unos.hidden = mere.length >= BR; uzmiDugme.disabled = !mere.length; uzmiDugme.textContent = mere.length ? `✓ Uzmi ${mere[sada()]} mm` : "Čekam laser…";
        opis.textContent = mere.length < BR ? `Izmerite još ${BR - mere.length === 1 ? "jednom" : "dva puta"} ili odmah uzmite ovu meru.` : r > 0 ? `Razlika je ${r} mm. Ponuđena je najmanja, dodirnite drugu ako treba.` : "Sve tri mere su iste.";
    };
    const dugme = (t, f) => { const b = el("button", "", t); b.type = "button"; b.onclick = f; return b; };
    dno.append(dugme("↺ Izmeri ponovo", () => { mere.length = 0; rucno = -1; crtaj(); opis.textContent = "Pritisnite dugme na laseru."; }), dugme("Odustani", zatvori));
    // mera može i da se ukuca, ako laser nije pri ruci
    const unos = el("div", "merac-unos tri-unos"), lab = el("label"), u = el("input"), dodajU = () => { const n = Number(u.value.replace(/\s|\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); if (!(n > 0)) { u.focus(); return; } u.value = ""; if (otvoren) otvoren.dodaj(n); if (mere.length < BR) u.focus(); else uzmiDugme.focus(); };
    u.type = "text"; u.inputMode = "decimal"; u.autocomplete = "off"; u.placeholder = "ili upišite meru"; u.setAttribute("aria-label", "Sledeća mera, mm"); u.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); dodajU(); } }; lab.append(u, el("span", "", "mm")); unos.append(lab, dugme("＋ Dodaj", dodajU));
    kar.append(naslov, opis, red, unos, uzmiDugme, dno); fon.append(kar); document.body.append(fon); if (pre && pre.blur) pre.blur();   // tastatura i traka „+ −“ se sklanjaju
    otvoren = { dodaj: v => { if (mere.length >= BR) { opis.textContent = "Već imate 3 mere. Uzmite jednu ili dodirnite „Izmeri ponovo“."; zvuk("ne"); return; } mere.push(v); zvuk(mere.length === BR ? "treca" : "mera"); crtaj(); } };
    window.addEventListener("hashchange", zatvori); document.addEventListener("keydown", tast, true); otvoren.dodaj(mm); if (rucna) u.focus();
}
