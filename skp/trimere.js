// 📡 Laser: svako merenje može da se izmeri tri puta, najmanja je sama ponuđena, a dodirom se menja (korisnik 27.12., obavezno za sva merenja laserom).
// Sve mere sa lasera (Bluetooth i SketchUp) prolaze ovuda, pa novi ekran ne mora ništa posebno da uradi.
import { zvuk } from "./zvuk.js";
const BR = 3;
let otvoren = null;
export function triMere(mm, uzmi) {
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
        uzmiDugme.disabled = !mere.length; uzmiDugme.textContent = mere.length ? `✓ Uzmi ${mere[sada()]} mm` : "Čekam laser…";
        opis.textContent = mere.length < BR ? `Pritisnite laser još ${BR - mere.length === 1 ? "jednom" : "dva puta"} ili odmah uzmite ovu meru.` : r > 0 ? `Razlika je ${r} mm. Ponuđena je najmanja, dodirnite drugu ako treba.` : "Sve tri mere su iste.";
    };
    const dugme = (t, f) => { const b = el("button", "", t); b.type = "button"; b.onclick = f; return b; };
    dno.append(dugme("↺ Izmeri ponovo", () => { mere.length = 0; rucno = -1; crtaj(); opis.textContent = "Pritisnite dugme na laseru."; }), dugme("Odustani", zatvori));
    kar.append(naslov, opis, red, uzmiDugme, dno); fon.append(kar); document.body.append(fon); if (pre && pre.blur) pre.blur();   // tastatura i traka „+ −“ se sklanjaju
    otvoren = { dodaj: v => { if (mere.length >= BR) { opis.textContent = "Već imate 3 mere. Uzmite jednu ili dodirnite „Izmeri ponovo“."; zvuk("ne"); return; } mere.push(v); zvuk(mere.length === BR ? "treca" : "mera"); crtaj(); } };
    window.addEventListener("hashchange", zatvori); document.addEventListener("keydown", tast, true); otvoren.dodaj(mm);
}
