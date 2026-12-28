// 🧭 Dve trake u koraku Raspored, iste u svim vrstama projekata (korisnik 28.12.):
// gore su radnje (Uredi raspored · Ispravi · SketchUp), dole samo kontrola slike (pogled · šta se vidi · uvećanje · za kupca).
// ↶ Vrati korak: pamti stanje projekta pre svake izmene u Rasporedu, do 30 koraka, dok je aplikacija otvorena.
const NAJVISE = 30, PAMTI = new Map(); let radio = 0;
for (const t of ["pointerdown", "keydown", "change", "drop"]) addEventListener(t, () => { radio++; }, true);   // korak je samo ono što je čovek uradio; dopune koje aplikacija sama upiše idu uz poslednji korak
const potpis = p => JSON.stringify(p, (k, v) => k === "izmenjen" || k === "poslednjiObracun" || k === "potpisCene" ? undefined : v);
const brPloca = p => ((p.skice || {}).p3 || []).length;
const javi = id => document.querySelectorAll(`[data-vrati="${id}"]`).forEach(b => b.dispatchEvent(new Event("mist-koraci")));
// otvoren je Raspored: od ovog stanja se broje koraci
export function pocniKorake(p) {
    const z = PAMTI.get(p.id), s = potpis(p);
    if (!z) PAMTI.set(p.id, { s, k: structuredClone(p), l: [], radio });
    else if (z.s !== s) { z.s = s; z.k = structuredClone(p); }
}
// zove se pre svakog čuvanja projekta; uRasporedu = čuva se dok je otvoren korak Raspored
export function zabeleziKorak(p, uRasporedu) {
    const z = p && PAMTI.get(p.id); if (!z) return;
    if (!uRasporedu || p.izModela || p.vrsta !== z.k.vrsta) { PAMTI.delete(p.id); return; }       // izmena u drugom koraku: stari koraci više ne važe
    const s = potpis(p); if (s === z.s) return;
    if (p.vrsta === "spoljni" && !p.tvset && !p.korpusJ && brPloca(p) !== brPloca(z.k)) z.l.length = 0;   // model u SketchUp-u je promenjen: stariji koraci ne odgovaraju modelu
    else if (radio !== z.radio) { z.l.push(z.k); if (z.l.length > NAJVISE) z.l.shift(); }
    z.radio = radio; z.s = s; z.k = structuredClone(p); javi(p.id);
}
export const brojKoraka = id => (PAMTI.get(id) || { l: [] }).l.length;
export function vratiKorak(id) {                                             // → projekat kakav je bio pre poslednje izmene
    const z = PAMTI.get(id); if (!z || !z.l.length) return null;
    const p = z.l.pop(); z.k = structuredClone(p); z.s = potpis(p); z.radio = radio; return p;
}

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
        o.kupac ? h("button", { type: "button", class: "ts-kupac", title: "Samo 3D za kupca: dezeni, prostorija, uređaji, otvaranje vrata", onclick: o.kupac }, "👤 Za kupca") : null);
    return { dugme, gornja, slika };
}
