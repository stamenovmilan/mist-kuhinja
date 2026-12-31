// Diht lajsna: zatvara spoj radne ploče i zida (izbor korisnika 30.12.). Oblici i završne obrade su iz ponude zidnih lajsni REHAU RAUWALON (slim, soft, fine, perfect i classic line);
// crteži su šematski presek, nisu nacrt profila. Vrednost izbora je jedna reč: oblik-boja.
const OBLICI = {
    kosa: ["Kosa", "klasična, ravna kosa površina"], udubljena: ["Udubljena", "uvučen luk, lako se briše"], obla: ["Obla", "ispupčen luk"], niska: ["Niska", "najmanja, jedva se vidi"], skrivena: ["Sa skrivenom gumom", "guma se ne vidi, spoj deluje iz jednog dela"], kockica: ["Kockica", "ravna četvrtasta, oštrih ivica"], silikon: ["Bez lajsne", "samo silikon u spoju"]
};
const BOJE = { alu: ["aluminijum", "#c3c8cc"], reljef: ["reljefni aluminijum", "#b3b9be"], inox: ["inox", "#dadddf"], crna: ["crna", "#232527"], bela: ["bela", "#fbfbf9"], dezen: ["u dezenu radne ploče", "#b98d58"] };
export const DIHT = [["kosa", "alu"], ["kosa", "reljef"], ["udubljena", "alu"], ["udubljena", "dezen"], ["obla", "alu"], ["obla", "inox"], ["niska", "alu"], ["niska", "inox"], ["niska", "crna"], ["niska", "bela"], ["skrivena", "dezen"], ["kockica", "alu"], ["kockica", "inox"], ["kockica", "crna"], ["kockica", "bela"], ["silikon", ""]]
    .map(([o, b]) => ({ id: b ? `${o}-${b}` : o, o, b, t: `${OBLICI[o][0]}${b ? ", " + BOJE[b][0] : ", samo silikon"}`, opis: OBLICI[o][1] }));
export const DIHT_STANDARD = "kosa-alu", dihtPo = id => DIHT.find(q => q.id === id) || null, DIHT_IZBOR = DIHT.map(q => [q.id, q.t]);
// presek za 3D prikaz (31.12.), mere u cm: [od zida, od radne ploče naviše]; isti oblici kao na sličicama. dezen = lajsna u dezenu radne ploče
const luk = (a, c, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [0, 1].map(k => s * s * a[k] + 2 * s * t * c[k] + t * t * b[k]); });
const PRESEK = { kosa: [[0, 0], [0, 2.4], [2.6, 0.3], [2.6, 0]], udubljena: [[0, 0], [0, 2.6], ...luk([0.3, 2.6], [0.5, 0.3], [2.8, 0.2]), [2.8, 0]], obla: [[0, 0], ...luk([0, 2.4], [2.5, 2.3], [2.6, 0])], niska: [[0, 0], [0, 1.3], ...luk([0.3, 1.3], [0.4, 0.3], [1.3, 0.25]), [1.3, 0]],
    skrivena: [[0, 0], [0, 2.3], ...luk([0.35, 2.3], [0.6, 0.35], [2.5, 0.25]), [2.5, 0]], kockica: [[0, 0], [0, 1.5], [1.5, 1.5], [1.5, 0]], silikon: [[0, 0], ...luk([0, 0.4], [0.1, 0.1], [0.6, 0])] };
export const lajsna3d = id => { const q = dihtPo(id); return q && { oblik: PRESEK[q.o], dezen: q.b === "dezen", mat: q.b === "alu" ? { boja: "#8f9192", metal: 0.4, sjaj: 0.55 } : q.b === "reljef" ? { boja: "#7a7c7e", metal: 0.35, sjaj: 0.35 } : q.b === "inox" ? { boja: "#b4b9bd", metal: 0.6, sjaj: 0.8 } : { boja: q.b ? BOJE[q.b][1] : "#ffffff", sjaj: 0.3 } }; };
// presek: zid levo (sa pločicama), radna ploča dole desno, lajsna u uglu
export function slikaDiht(q) {
    const f = q.b ? BOJE[q.b][1] : "", s = "#4b5055", put = { kosa: "M20 14L20 38L46 38L46 35Z", udubljena: "M20 12L20 38L48 38L48 36Q25 35 23 12Z", obla: "M20 14L20 38L46 38Q45 15 20 14Z", niska: "M20 25L20 38L33 38L33 35.5Q24 35 23 25Z", kockica: "M20 23L20 38L35 38L35 23Z", skrivena: "M20 15L20 38L45 38L45 35.5Q26 34.5 23.5 15Z" }[q.o];
    return `<svg viewBox="0 0 92 56" class="slika-rucice" aria-hidden="true"><rect width="92" height="56" fill="#f1eee8"/><rect width="14" height="56" fill="#b4b2a9"/><rect x="14" width="6" height="56" fill="#dfe9ee" stroke="#7d99a8" stroke-width=".7"/><path d="M14 9h6" stroke="#7d99a8" stroke-width="1.2"/>
        <rect x="${q.o === "silikon" ? 22.5 : 21}" y="38" width="72" height="13" fill="#b98d58" stroke="#6b4f2a" stroke-width=".9"/><path d="M27 42h60M27 46.5h60" stroke="#9a713f" stroke-width=".7"/>`
        + (put ? `<path d="${put}" fill="${f}" stroke="${s}" stroke-width="1.1" stroke-linejoin="round"/>` + (q.o === "skrivena" || q.o === "kockica" ? "" : `<circle cx="21.3" cy="${{ kosa: 14.5, udubljena: 12.5, obla: 14.5, niska: 25 }[q.o]}" r="1.7" fill="#3c3f42"/>`) + (q.b === "reljef" ? `<path d="M24 19v3M28 23v3M33 27v3M38 31v3" stroke="#6d7276" stroke-width="1.1"/>` : "") + (q.b === "dezen" ? `<path d="M22 24q2 9 18 12.6" fill="none" stroke="#8a6234" stroke-width=".8"/>` : "") : `<path d="M20 34Q21 38 26 38L22.5 38L22.5 46H20Z" fill="#fff" stroke="${s}" stroke-width=".9"/>`) + `</svg>`;
}
// padajući meni sa slikama; vise = deo izbor.js koji otvara spisak
export function meniDiht(h, vise, naslov, sada, upisi, prazno = null) {
    const slika = q => { const e = h("span", { class: "ru-slika" }); e.innerHTML = slikaDiht(q); return e; }, s = dihtPo(sada);
    const d = vise(naslov, s ? h("span", { class: "ru-izabrana" }, slika(s), h("span", {}, s.t, h("small", {}, s.opis))) : prazno || "izaberite", h("p", { class: "sitno ru-napomena" }, "Lajsna zatvara spoj radne ploče i zida. Crtež je presek: levo zid, dole radna ploča."),
        prazno ? h("button", { type: "button", class: "ru-red", "data-diht": "", onclick: e => { d.open = false; upisi(null, e); } }, prazno) : null,
        ...DIHT.map(q => h("button", { type: "button", class: "ru-red" + (s === q ? " izabrana" : ""), "data-diht": q.id, "aria-pressed": String(s === q), onclick: e => { d.open = false; upisi(q.id, e); } }, slika(q), h("span", {}, h("b", {}, q.t), h("small", {}, q.opis)))));
    return d;
}
