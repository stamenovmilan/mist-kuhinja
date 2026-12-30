import { meniDiht } from "./diht.js";
// Unos je svuda isti (28.12.2026.): levo pitanje, desno klizač (da / ne) ili padajući meni (više mogućnosti).
// Dugmad ostaju samo za radnje (dodaj, ukloni, vrati) i za promenu prikaza (3D, zidovi).
const DA = /^(da|ima|sa)(?=$|[\s(])/i, NE = /^(ne|nema|bez)(?=$|[\s(])/i;
const tekstOp = q => String(q[1]).replace(/^✓\s*/, "");
export const jeDaNe = op => op.length === 2 && (DA.test(tekstOp(op[0])) && NE.test(tekstOp(op[1])) || NE.test(tekstOp(op[0])) && DA.test(tekstOp(op[1])));
const isto = (a, b) => String(a ?? "") === String(b ?? "");
// ★ po želji kupca (28.12.): aplikacija zada funkciju (ključ, mogućnosti) → vrednost koju je kupac tražio, ili undefined
let zeljena = () => undefined; export const postaviZeljene = f => { zeljena = f; };
export function napraviIzbor(h) {
    const oznaci = (red, x, op, sada, upisi) => { const w = x.k != null ? zeljena(x.k, op) : undefined; if (w === undefined) return red; const da = isto(w, sada);
        return h("div", { class: "iz-zelja" }, red, h("div", { class: "zelja-kupca", "data-zelja-k": x.k }, h("span", {}, da ? "★ Izabrano po želji kupca" : `★ Po želji kupca: ${tekstOp(op.find(q => isto(q[0], w)))}`), da ? null : h("button", { type: "button", class: "cip", "data-zelja-primeni": x.k, onclick: () => upisi(w) }, "Primeni"))); };
    // klizač: upisi(true / false); ispod pitanja može kratko objašnjenje
    const prekidac = (naslov, da, upisi, x = {}) => h("button", { type: "button", class: "sl-prek iz-prek" + (x.klasa ? " " + x.klasa : ""), role: "switch", "aria-checked": String(!!da), title: x.title, ...(x.atr || (x.k != null ? { "data-k": x.k } : {})), onclick: () => upisi(!da) },
        h("span", {}, naslov, x.opis ? h("small", {}, x.opis) : null), h("i", {}));
    // padajući meni: op = [[vrednost, tekst]]; slika(v) → sličica izabranog; upisi(v) vraća false kad se izbor ne prima
    const meni = (naslov, op, sada, upisi, x = {}) => {
        if (x.k === "diht") return oznaci(meniDiht(h, vise, naslov, sada, upisi), x, op, sada, upisi);   // spisak sa slikama (30.12.)
        const i = op.findIndex(q => isto(q[0], sada)), sl = x.slika ? h("span", { class: "iz-slika" }) : null, crtaj = j => { const s = sl && j >= 0 ? x.slika(op[j][0]) : null; if (sl) { sl.replaceChildren(...(s ? [s] : [])); sl.hidden = !s; } };
        const sel = h("select", { "aria-label": String(naslov || x.ime || "Izbor"), ...(x.atr || (x.k != null ? { "data-k": x.k } : {})), onchange: e => { const j = Number(sel.selectedOptions[0].dataset.i); if (!(j >= 0)) return; if (upisi(op[j][0], e) === false) sel.selectedIndex = i < 0 ? 0 : i; else crtaj(j); } },
            i < 0 ? h("option", { value: "", selected: true, disabled: true }, x.prazno || "izaberite") : null, ...op.map((q, j) => h("option", { value: String(q[0] ?? ""), "data-i": j, selected: j === i }, tekstOp(q))));
        crtaj(i);
        return oznaci(h("label", { class: "iz-red" + (x.klasa ? " " + x.klasa : "") }, naslov ? h("span", { class: "iz-pitanje" }, naslov, x.opis ? h("small", {}, x.opis) : null) : null, h("span", { class: "iz-desno" }, sl, sel)), x, op, sada, upisi);
    };
    // sam bira oblik: da / ne → klizač, jedna mogućnost → dugme, ostalo → padajući meni
    const izborRed = (naslov, op, sada, upisi, x = {}) => {
        naslov = typeof naslov === "string" ? naslov.replace(/:\s*$/, "") : naslov;
        if (jeDaNe(op)) { const d = op.find(q => DA.test(tekstOp(q))), n = op.find(q => q !== d), da = isto(sada, d[0]), op2 = tekstOp(da ? d : n);
            const opis = /^(da|ne)\s*\S/i.test(op2) ? op2.replace(/^(da|ne)\s*/i, "").replace(/^\((.*)\)$/, "$1") : ""; return oznaci(prekidac(naslov, da, v => upisi(v ? d[0] : n[0]), { ...x, opis: opis || x.opis }), x, op, sada, upisi); }
        if (op.length === 1) return h("div", { class: "iz-red" }, naslov ? h("span", { class: "iz-pitanje" }, naslov) : null, h("button", { type: "button", class: "cip" + (isto(op[0][0], sada) ? " aktivan" : ""), ...(x.atr || (x.k != null ? { "data-k": x.k, "data-v": String(op[0][0]) } : {})), onclick: () => upisi(op[0][0]) }, op[0][1]));
        return meni(naslov, op, sada, upisi, x);
    };
    // više izabranih iz jedne grupe: spisak sa kvačicama se spusti preko ostalih redova (oni ostaju na mestu), „OK“ ga zatvara
    const vise = (naslov, sazetak, ...stavke) => {
        const zatvori = () => { d.open = false; }, ok = h("button", { type: "button", class: "glavno iz-ok", onclick: zatvori }, "OK"), kutija = h("div", { class: "iz-stavke" }, h("div", { class: "iz-kvacice" }, ...stavke), ok), van = e => { if (!d.isConnected) document.removeEventListener("pointerdown", van, true); else if (!d.contains(e.target)) zatvori(); };
        const d = h("details", { class: "iz-vise", onkeydown: e => { if (e.key === "Escape" && d.open) { e.preventDefault(); e.stopPropagation(); zatvori(); d.firstElementChild.focus(); } }, ontoggle: () => {
            document.removeEventListener("pointerdown", van, true); if (!d.open) return; document.addEventListener("pointerdown", van, true);
            let o = d.parentElement; while (o && !/auto|scroll/.test(getComputedStyle(o).overflowY)) o = o.parentElement;   // okvir koji se skroluje: spisak staje u njega, nadole ili nagore
            const p = o ? o.getBoundingClientRect() : { top: 0, bottom: innerHeight }, g = d.getBoundingClientRect(), dole = Math.min(p.bottom, innerHeight) - g.bottom - 10, gore = g.top - Math.max(p.top, 0) - 10, visina = kutija.scrollHeight + 4, naGore = dole < visina && gore > dole;
            d.classList.toggle("nagore", naGore); kutija.style.maxHeight = Math.max(170, naGore ? gore : dole) + "px";
        } }, h("summary", { class: "iz-red" }, h("span", { class: "iz-pitanje" }, naslov), h("span", { class: "iz-desno iz-kao-meni" }, sazetak)), kutija);
        return d;
    };
    // broj komada: 0…n, po potrebi prva stavka „automatski“
    const komada = (naslov, sada, od, naj, upisi, x = {}) => { const g = Math.max(naj, Number(sada) || 0), l = Array.from({ length: g - od + 1 }, (_, i) => [od + i, String(od + i)]);
        return meni(naslov, x.auto ? [["", x.auto], ...l] : l, sada, upisi, x); };
    return { prekidac, meni, izborRed, vise, komada };
}
