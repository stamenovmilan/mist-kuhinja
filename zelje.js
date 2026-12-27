import { napraviIzbor } from "./izbor.js";
// 💬 Želje i napomene kupca (28.12.): k.zelje = { cek: { grupa: ["izbor", …] }, tekst }. Sve u jednom prozoru: komentar + čekiranje.
// Ovo je podsetnik šta je kupac tražio; raspored, dezeni i cena se ne menjaju sami.
export const GRUPE_ZELJA = [
    ["sta", "Šta se pravi", ["Kuhinja", "Ostrvo ili šank", "Garderober", "TV set", "Cipelar", "Predsoblje", "Kupatilo", "Dečija soba", "Obloga zida", "Radni sto"]],
    ["otvaranje", "Otvaranje", ["Ručice", "Gola profil", "Tip-on (na pritisak)", "Ukopane ručice", "Kosa ivica fronta", "Viseći bez ručica"]],
    ["gore", "Viseći delovi", ["Vrata u stranu", "Podizanje nagore (klapna)", "Boksevi do plafona", "Otvorene police", "Vitrina sa staklom", "Bez visećih"]],
    ["frontovi", "Frontovi", ["Univer", "MDF farbani", "MDF folija", "Akril", "Furnir", "Staklo", "Mat", "Visoki sjaj", "Jedna boja", "Kombinacija dve boje", "Drvo dezen", "Ram front"]],
    ["fioke", "Fioke i vrata", ["Što više fioka", "Fioke sa usporivačem", "Puno izvlačenje", "Šarke sa usporivačem", "Skrivena fioka", "Klizna vrata", "Ogledalo na vratima"]],
    ["radna", "Radna ploča i zid", ["Univer radna ploča", "Kompakt ploča", "Kvarc", "Granit ili mermer", "Keramika", "Zidna obloga od iste ploče", "Pločice", "Staklo na zidu"]],
    ["sudopera", "Sudopera", ["Ugradna", "Podgradna", "Od granita", "Od inoksa", "Jedno korito", "Dva korita", "Bez oceđivača", "Slavina na izvlačenje", "Filter za vodu"]],
    ["uredjaji", "Uređaji", ["Ugradni frižider", "Samostojeći frižider", "Ugradna mašina za sudove", "Mašina za veš u nameštaju", "Rerna u stubu", "Rerna ispod ploče", "Mikrotalasna", "Indukcija", "Staklokeramika", "Plin", "Ugradni aspirator", "Dekorativni aspirator", "Kafe aparat"]],
    ["dodaci", "Oprema unutra", ["Uložak za pribor", "Kanta za otpatke", "Korpa za ugao", "Izvlačna ostava", "Žičane korpe", "Držač za flaše", "Izvlačni držač za pantalone", "Lift za garderobu", "Dve šipke", "Fioke u garderoberu"]],
    ["svetlo", "Svetlo i struja", ["LED ispod visećih", "LED u ormanu", "LED u kanalu gole", "LED u cokli", "Paljenje na senzor", "Utičnica u radnoj ploči", "Punjač za telefon"]],
    ["kuca", "Važno kod kuće", ["Mala deca", "Kućni ljubimci", "Niža radna visina", "Viša radna visina", "Do plafona", "Lako čišćenje", "Tiho zatvaranje", "Što više mesta"]],
    ["posao", "Dogovor", ["Što povoljnije", "Najbolji kvalitet", "Hitno", "Demontaža starog", "Odnošenje starog", "Priključenje uređaja", "Kupac nabavlja uređaje", "Želi 3D prikaz", "Želi uzorke dezena", "Plaćanje na rate"]]
];
const uzmi = (z, g) => ((z || {}).cek || {})[g] || [];
export const brojZelja = z => GRUPE_ZELJA.reduce((s, [g]) => s + uzmi(z, g).length, 0);
export const imaZelja = z => brojZelja(z) > 0 || !!((z || {}).tekst || "").trim();
export const redoviZelja = z => GRUPE_ZELJA.filter(([g]) => uzmi(z, g).length).map(([g, t]) => [t, uzmi(z, g).join(", ")]);
export function blokZelja(z) {                                            // za internu štampu
    if (!imaZelja(z)) return []; const t = [...redoviZelja(z).map(([a, b]) => `${a}: ${b}`), ...((z.tekst || "").trim() ? ["Komentar: " + z.tekst.trim()] : [])];
    return [{ naslov: "Želje i napomene kupca" }, { tekst: t.join("\n"), okvir: true }];
}
// o: { h, zelje, sacuvaj(zelje) } → sadržaj prozora
export function prozorZelja({ h, zelje, sacuvaj }) {
    const { vise } = napraviIzbor(h), z = { cek: {}, tekst: "", ...(zelje || {}) }; z.cek = { ...z.cek };
    const broj = h("b", { class: "zelje-broj" }), pisi = () => { const n = brojZelja(z); broj.textContent = n ? `Izabrano: ${n}` : "Ništa još nije izabrano"; }, javi = () => { pisi(); sacuvaj(z); };
    const izbor = (g, t) => { const u = h("input", { type: "checkbox", class: "kvacica", checked: uzmi(z, g).includes(t), "data-zelja": t, onchange: ev => { const red = (GRUPE_ZELJA.find(q => q[0] === g) || [])[2], s = new Set(uzmi(z, g)); if (u.checked) s.add(t); else s.delete(t); z.cek[g] = red.filter(q => s.has(q)); if (!z.cek[g].length) delete z.cek[g]; ev.target.closest("details").querySelector("summary .iz-kao-meni").textContent = opis(g); javi(); } }); return h("label", { class: "zelja" }, u, h("span", {}, t)); };
    const opis = g => { const l = uzmi(z, g); return l.length ? l.join(", ") : "ništa nije izabrano"; };
    pisi();
    return h("div", { class: "zelje" },
        h("div", { class: "zelje-levo" }, h("label", { class: "polje" }, "💬 Komentar: želje i napomene kupca", h("textarea", { rows: 4, "data-zelje-tekst": "", placeholder: "npr. hoće svetlu kuhinju, mašina za sudove levo od sudopere, bez ručica na visećim", oninput: e => { z.tekst = e.target.value; javi(); } }, z.tekst || "")),
        broj), h("div", { class: "zelje-grupe" }, ...GRUPE_ZELJA.map(([g, t, l]) => vise(t, opis(g), ...l.map(x => izbor(g, x))))));
}
