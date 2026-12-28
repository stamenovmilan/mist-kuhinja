// 🧭 Dve trake u koraku Raspored, iste u svim vrstama projekata (korisnik 28.12.):
// gore su radnje (Uredi raspored · Ispravi · SketchUp), dole samo kontrola slike (pogled · šta se vidi · uvećanje · za kupca).
// ↶ Vrati korak: pamti stanje projekta pre svake izmene u Rasporedu, do 30 koraka, dok je aplikacija otvorena.
// ↷ Ponovi: vraća ono što je „Vrati“ poništilo, dok se ne napravi nova izmena.
const NAJVISE = 30, PAMTI = new Map(); let radio = 0;
for (const t of ["pointerdown", "keydown", "change", "drop"]) addEventListener(t, () => { radio++; }, true);   // korak je samo ono što je čovek uradio; dopune koje aplikacija sama upiše idu uz poslednji korak
const potpis = p => JSON.stringify(p, (k, v) => k === "izmenjen" || k === "poslednjiObracun" || k === "potpisCene" ? undefined : v);
const brPloca = p => ((p.skice || {}).p3 || []).length;
const javi = id => document.querySelectorAll(`[data-vrati="${id}"]`).forEach(b => b.dispatchEvent(new Event("mist-koraci")));
const mesto = () => location.hash;
const polje = () => { const e = document.activeElement; return e && (e.tagName === "TEXTAREA" || e.tagName === "INPUT" && !/^(checkbox|radio|range|button|color|file)$/.test(e.type)) ? e : null; };
// otvoren je projekat ili kupac: od ovog stanja se broje koraci. spolja = izmena je stigla iz odvojenog prozora, i ona je korak
export function pocniKorake(p, spolja = false) {
    if (!p || p.__probno) return; const z = PAMTI.get(p.id), s = potpis(p);
    if (!z) PAMTI.set(p.id, { s, k: structuredClone(p), l: [], n: [], radio });
    else if (z.s !== s) { if (spolja) { z.l.push({ k: z.k, h: mesto() }); if (z.l.length > NAJVISE) z.l.shift(); z.n.length = 0; } z.s = s; z.k = structuredClone(p); }
    javi(p.id);
}
// zove se pre svakog čuvanja projekta, u svim koracima i na strani kupca (korisnik 28.12.: „svuda gde se vrše izmene treba da ima undo i redo“)
export function zabeleziKorak(p) {
    const z = p && PAMTI.get(p.id); if (!z) return;
    if (p.izModela || p.vrsta !== z.k.vrsta) { PAMTI.delete(p.id); javi(p.id); return; }
    const s = potpis(p); if (s === z.s) return; const e = polje();
    if (p.vrsta === "spoljni" && !p.tvset && !p.korpusJ && brPloca(p) !== brPloca(z.k)) z.l.length = z.n.length = 0;   // model u SketchUp-u je promenjen: stariji koraci ne odgovaraju modelu
    else if (radio !== z.radio) { if (!(e && e === z.polje && z.l.length)) { z.l.push({ k: z.k, h: mesto() }); if (z.l.length > NAJVISE) z.l.shift(); } z.n.length = 0; z.polje = e; }   // kucanje u istom polju je jedan korak
    z.radio = radio; z.s = s; z.k = structuredClone(p); javi(p.id);
}
export const zaboraviKorake = id => { PAMTI.delete(id); javi(id); };
export const brojKoraka = (id, napred = false) => (PAMTI.get(id) || { l: [], n: [] })[napred ? "n" : "l"].length;
const premotaj = (id, iz, u) => { const z = PAMTI.get(id); if (!z || !z[iz].length) return null; const q = z[iz].pop(); z[u].push({ k: z.k, h: q.h }); z.k = structuredClone(q.k); z.s = potpis(q.k); z.radio = radio; z.polje = null; javi(id); return { p: q.k, h: q.h }; };
export const vratiKorak = id => premotaj(id, "l", "n"), ponoviKorak = id => premotaj(id, "n", "l");   // → { p: projekat, h: strana na kojoj je izmena napravljena }

// Ctrl + Z = „Vrati“, Ctrl + Y (ili Ctrl + Shift + Z) = „Ponovi“, i u glavnom i u odvojenom prozoru; dok se piše u polje, važi obično vraćanje teksta
const IMA_TASTER = new WeakSet();
export function undoTaster(doc) {
    if (IMA_TASTER.has(doc)) return; IMA_TASTER.add(doc);
    doc.addEventListener("keydown", e => { const k = e.key.toLowerCase(), napred = k === "y" || k === "z" && e.shiftKey; if (!(e.ctrlKey || e.metaKey) || e.altKey || k !== "z" && k !== "y" || e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
        const b = [...doc.querySelectorAll(napred ? "[data-redo]" : "[data-undo]")].filter(q => q.getClientRects().length && !q.closest("[inert]")).sort((a, c) => (c.closest(".sl-ekran, .list") ? 1 : 0) - (a.closest(".sl-ekran, .list") ? 1 : 0))[0]; if (b) { e.preventDefault(); b.click(); } });
}
// isti par dugmadi svuda. o: { vrati(), ponovi(), broj(napred), atr }
export function parVrati(h, o) {
    const D = (napred, ik, t, taster) => { const b = h("button", { type: "button", "aria-label": t, ...(napred ? { "data-redo": "" } : { "data-undo": "" }), onclick: async () => { if (!o.broj(napred)) { o.poruka(napred ? "Nema šta da se ponovi." : "Nema izmena za vraćanje."); return; } await (napred ? o.ponovi() : o.vrati()); par.pisi(); } }, h("span", { "aria-hidden": "true" }, ik), h("b", {}, t)); b.pisi = () => { const n = o.broj(napred); b.classList.toggle("al-siva", !n); b.setAttribute("aria-disabled", String(!n)); b.title = n ? `${napred ? "Ponavlja poništenu izmenu" : "Vraća poslednju izmenu"} (${taster}, može još ${n}×)` : napred ? "Nema šta da se ponovi" : "Još ništa nije menjano"; }; return b; };
    const l = [D(false, "↶", "Vrati", "Ctrl + Z"), D(true, "↷", "Ponovi", "Ctrl + Y")], par = h("div", { class: "par-vrati", role: "group", "aria-label": "Vrati i ponovi", ...(o.atr || {}) }, ...l);
    par.pisi = () => l.forEach(b => b.pisi()); par.pisi(); par.addEventListener("mist-koraci", par.pisi); return par;
}
undoTaster(document);
export function napraviAlatke(h) {
    const bez = l => l.filter(Boolean);
    // veliko dugme: slika, naziv i kratko objašnjenje. x: { klasa, siva: razlog, atr }
    const dugme = (ik, t, opis, fn, x = {}) => h("button", { type: "button", class: "al-dugme" + (x.klasa ? " " + x.klasa : "") + (x.siva ? " al-siva" : ""), title: x.siva || x.naslov || opis, "aria-disabled": x.siva ? "true" : "false", ...(x.atr || {}), onclick: fn },
        h("span", { "aria-hidden": "true" }, ik), h("span", { class: "al-tekst" }, h("b", {}, t), h("small", {}, opis)));
    const grupa = (naziv, l) => { l = bez(l); return l.length ? h("div", { class: "al-grupa", role: "group", "aria-label": naziv }, h("small", { class: "al-naziv" }, naziv), h("div", { class: "al-red" }, ...l)) : null; };
    const gornja = grupe => h("div", { class: "alati alati-vrh" }, ...bez(grupe.map(([n, l]) => [n, bez(l)]).filter(g => g[1].length).map(([n, l], i) => grupa(`${i + 1} · ${n}`, l))));
    // o: { pogled, pogledi: [ključ], idi(ključ), frontovi: true|false|null (nema ovde), naFrontove(da), instalacije: true|false|undefined, naInstalacije(da), uvecaj(f | 0), kupac, obrnuto: true = isti pogled sa suprotne strane }
    const POGLEDI = { spreda: ["Spreda", "Nacrt spreda, sa merama"], bocno: ["Bočno", "Nacrt sa strane"], "3d": ["Skica 3D", "Skica cele prostorije"], ploce: ["Ploče 3D", "Sve ploče i elementi u 3D"] };
    const OBRNUTO = { spreda: ["pozadi", "Otpozadi"], bocno: ["bocno2", "Bočno 2"] };   // drugi klik na isti pogled: suprotna strana [ključ, natpis dok je uključeno]
    const klizac = (t, da, fn, atr, opis) => h("button", { type: "button", class: "ts-prek", role: "switch", "aria-checked": String(!!da), disabled: da == null, title: da == null ? "U ovom pogledu ne može da se menja" : opis, ...atr, onclick: () => fn(!da) }, h("span", {}, t), h("i", {}));
    const slika = o => h("div", { class: "traka-slike", role: "toolbar", "aria-label": "Slika" },
        h("div", { class: "ts-pogled", role: "group", "aria-label": "Pogled" }, ...o.pogledi.map(k => h("button", { type: "button", "data-pogled": k, class: o.pogled === k ? "aktivan" : "", "aria-pressed": String(o.pogled === k), title: o.pogled !== k || !OBRNUTO[k] ? POGLEDI[k][1] : o.obrnuto ? "Vrati prvu stranu" : "Još jedan klik: pogled sa suprotne strane", onclick: () => { if (o.pogled !== k || o.instalacije || o.obrnuto) o.idi(k); else if (OBRNUTO[k]) o.idi(OBRNUTO[k][0]); } }, o.pogled === k && o.obrnuto ? OBRNUTO[k][1] : POGLEDI[k][0], OBRNUTO[k] ? h("span", { class: "ts-okret", "aria-hidden": "true" }, "⇄") : null))),
        o.naFrontove ? klizac("Frontovi", o.frontovi, o.naFrontove, { "data-slika": "frontovi" }, "Vrata i fioke: vide se ili ne") : null,
        o.naInstalacije ? klizac("Instalacije", !!o.instalacije, o.naInstalacije, { "data-slika": "instalacije" }, "Struja, voda i odvod na nacrtu spreda") : null,
        h("span", { class: "ts-razmak" }),
        h("div", { class: "ts-zum", role: "group", "aria-label": "Uvećanje" }, ...[["−", "Umanji", 1 / 1.3], ["+", "Uvećaj", 1.3], ["⤢", "Prikaži sve", 0]].map(([z, n, f]) => h("button", { type: "button", title: n, "aria-label": n, "data-zum": f > 1 ? "vise" : f ? "manje" : "sve", onclick: () => o.uvecaj(f) }, z))),
        o.kupac ? h("button", { type: "button", class: "ts-kupac", title: "Samo 3D za kupca: dezeni, prostorija, uređaji, otvaranje vrata", onclick: o.kupac }, "👤 ", h("span", { class: "ts-za" }, "Za kupca"), h("span", { class: "ts-kr" }, "Kupac")) : null);
    return { dugme, gornja, slika };
}
