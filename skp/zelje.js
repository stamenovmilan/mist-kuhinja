import { dihtPo, meniDiht } from "./diht.js";
import { napraviIzbor } from "./izbor.js";
import { RUCICE, rucicaPo, imeRucice, opisRucice, slikaRucice } from "./rucice.js";
// 💬 Želje i napomene kupca (28.12.): k.zelje = { cek: { grupa: ["izbor", …] }, tekst }. Sve u jednom prozoru: komentar + čekiranje.
// Raspored, dezeni i cena se ne menjaju sami: na mestu gde se bira stoji „★ po želji kupca“ i dugme „Primeni“ (28.12.).
export const GRUPE_ZELJA = [
    ["sta", "Šta se pravi", ["Kuhinja", "Ostrvo ili šank", "Garderober", "TV set", "Cipelar", "Predsoblje", "Kupatilo", "Dečija soba", "Obloga zida", "Radni sto"]],
    ["otvaranje", "Otvaranje", ["Ručice", "Gola profil", "Tip-on (na pritisak)", "Ukopane ručice", "Kosa ivica fronta", "Viseći bez ručica"]],
    ["cokla", "Cokla", ["PVC cokla", "Cokla od iverice"]],
    ["gore", "Viseći delovi", ["Boksevi do plafona", "Podizanje nagore (klapna)", "Vrata u stranu"]],
    ["frontovi", "Frontovi", ["Univer", "MDF farbani", "MDF folija", "Akril", "Furnir", "Staklo", "Mat", "Visoki sjaj", "Jedna boja", "Kombinacija dve boje", "Drvo dezen", "Ram front"]],
    ["fioke", "Fioke i vrata", ["Što više fioka", "Fioke sa usporivačem", "Puno izvlačenje", "Šarke sa usporivačem", "Skrivena fioka", "Klizna vrata", "Ogledalo na vratima"]],
    ["radna", "Radna ploča i zid", ["Univer radna ploča", "Kompakt ploča", "Kvarc", "Granit ili mermer", "Keramika", "Zidna obloga od iste ploče", "Pločice", "Staklo na zidu"]],
    ["sudopera", "Sudopera", ["Ugradna", "Podgradna", "Od granita", "Od inoksa", "Jedno korito", "Dva korita", "Bez oceđivača", "Slavina na izvlačenje", "Filter za vodu"]],
    ["uredjaji", "Uređaji", ["Ugradni frižider", "Samostojeći frižider", "Ugradna mašina za sudove", "Mašina za veš u nameštaju", "Rerna u stubu", "Rerna ispod ploče", "Mikrotalasna", "Indukcija", "Staklokeramika", "Plin", "Ugradni aspirator", "Dekorativni aspirator", "Kafe aparat"]],
    ["dodaci", "Oprema unutra", ["Uložak za pribor", "Kanta za otpatke", "Korpa za ugao", "Izvlačna ostava", "Žičane korpe", "Držač za flaše", "Izvlačni držač za pantalone", "Lift za garderobu", "Dve šipke", "Fioke u garderoberu"]],
    ["svetlo", "Svetlo i struja", ["LED ispod visećih", "LED u ormanu", "LED u kanalu gole", "LED u cokli", "Paljenje na senzor", "Pop-up šuko vertikalni", "Pop-up šuko horizontalni", "Utičnica u radnoj ploči", "Punjač za telefon"]],
    ["bojaSvetla", "Boja svetla", ["Topla bela 3000K", "Neutralna bela 4000K", "Hladna bela 6000K", "RGB (menja boje)"]],   // bira se u meniju „Svetlo i struja“ (27.12.)
    ["posao", "Dogovor", ["Što povoljnije", "Najbolji kvalitet", "Hitno", "Demontaža starog", "Odnošenje starog", "Priključenje uređaja", "Kupac nabavlja uređaje", "Želi 3D prikaz", "Želi uzorke dezena", "Plaćanje na rate"]]
];
// konkretni dezeni koje je kupac tražio: z.dezeni = { uloga: { s, m, n } }
export const ULOGE_ZELJA = [["front", "Dezen frontova"], ["gornji", "Dezen visećih frontova"], ["korpus", "Dezen korpusa"], ["radna", "Dezen radne ploče"]];
export const zeljeniDezeni = z => ULOGE_ZELJA.filter(([u]) => ((z || {}).dezeni || {})[u]).map(([u, t]) => [u, t, z.dezeni[u]]);
// želja → gde se bira u aplikaciji: { ključ izbora: [vrednosti, redom po prednosti] }
const DA = ["da", true], U = {
    "Ručice": { otvaranje: ["rucica", "rucice"] }, "Ukopane ručice": { otvaranje: ["rucica", "rucice"] }, "Gola profil": { otvaranje: ["golaAlu", "golaDeko"] }, "Tip-on (na pritisak)": { otvaranje: ["push"] }, "Kosa ivica fronta": { otvaranje: ["gero"] },
    "Boksevi do plafona": { boksevi: DA, gornjiVisina: ["plafon"] }, "Bez visećih": { gornji: ["ne", false] }, "Jedna boja": { tip: ["jednobojna"] }, "Kombinacija dve boje": { tip: ["dvobojna"] }, "Klizna vrata": { vrata: ["klizna"] },
    "Zidna obloga od iste ploče": { zidPlocice: ["obloga"] }, "Pločice": { zidPlocice: ["plocice"] },
    "Ugradni frižider": { frizider: ["ugradni"] }, "Samostojeći frižider": { frizider: ["samostojeci"] }, "Ugradna mašina za sudove": { masina: ["60", 60], masinaTip: ["ugradna"] }, "Rerna u stubu": { kuvanje: ["stub"], rerna: ["stub", "visokar"] }, "Rerna ispod ploče": { kuvanje: ["donji"], rerna: ["donji"] },
    "Mikrotalasna": { mikrotalasna: ["ugradna"] }, "Indukcija": { plocaTip: ["indukcija", "indukciona"] }, "Staklokeramika": { plocaTip: ["obicna", "staklokeramika"] }, "Ugradni aspirator": { aspirator: DA }, "Dekorativni aspirator": { aspirator: DA },
    "Topla bela 3000K": { "led.boja": ["3000"] }, "Neutralna bela 4000K": { "led.boja": ["4000"] }, "Hladna bela 6000K": { "led.boja": ["6000"] }, "RGB (menja boje)": { "led.boja": ["rgb"] },
    "Kanta za otpatke": { kanta: DA }, "Žičane korpe": { zica: DA }, "Izvlačna ostava": { ostava: DA }, "Dve šipke": { sipke: ["2", 2] }, "LED ispod visećih": { led: DA }, "Utičnica u radnoj ploči": { popupSuko: DA }, "Pop-up šuko vertikalni": { popupSuko: DA, popupVrsta: ["vertikalni"] }, "Pop-up šuko horizontalni": { popupSuko: DA, popupVrsta: ["horizontalni"] } };
const imaGrupu = new Set(GRUPE_ZELJA.map(([g]) => g));   // grupe koje više ne postoje ne nude se
export function zeljenaVrednost(z, k, op) {
    if (k === "diht") return dihtPo((z || {}).diht) ? z.diht : undefined;
    for (const g in (z || {}).cek || {}) if (imaGrupu.has(g)) for (const t of z.cek[g]) for (const v of (U[t] || {})[k] || []) { const o = op.find(q => String(q[0]) === String(v)); if (o) return o[0]; }
    return undefined;
}
// korak aplikacije u kome se želja rešava (za spisak „Želje kupca“ na vrhu projekta); "" = samo podsetnik

const KORAK_GRUPE = { otvaranje: "raspored", cokla: "okov", gore: "raspored", frontovi: "dezeni", fioke: "raspored", radna: "dezeni", sudopera: "raspored", uredjaji: "raspored", dodaci: "raspored", svetlo: "raspored", bojaSvetla: "okov" }, KORAK_ZELJE = { "Šarke sa usporivačem": "okov", "Fioke sa usporivačem": "okov", "Puno izvlačenje": "okov", "Uložak za pribor": "okov", "Kanta za otpatke": "raspored", "LED u ormanu": "okov", "Paljenje na senzor": "okov" };
export const zeljenaVisina = z => Number((z || {}).radnaVisina) || 0, VISINA_RADNE = [800, 1000];   // mm od poda do vrha radne ploče; 0 = nije upisano
// ručica koju je kupac izabrao sa spiska (28.12.); važi samo dok je otvaranje na ručice
const saRucicom = z => uzmi(z, "otvaranje").filter(t => t === "Ručice" || t === "Ukopane ručice"), zeljenaRucica = z => saRucicom(z).length ? rucicaPo((z || {}).rucica) : null, tekstRucice = r => `${imeRucice(r)}, ${opisRucice(r)}`;
const zeljenaDiht = z => dihtPo((z || {}).diht);   // diht lajsna (30.12.)
export const mestaZelja = z => [...(zeljenaDiht(z) ? [[`Diht lajsna: ${zeljenaDiht(z).t}`, "raspored"]] : []), ...(zeljenaRucica(z) ? [[`Ručica ${tekstRucice(zeljenaRucica(z))}`, "okov"]] : []), ...(zeljenaVisina(z) ? [[`Visina radne ploče ${zeljenaVisina(z)} mm`, "raspored"]] : []), ...zeljeniDezeni(z).map(([, t, d]) => [`${t}: ${d.s}`, "dezeni"]), ...GRUPE_ZELJA.filter(([g]) => g !== "sta").flatMap(([g]) => uzmi(z, g).map(t => [t, KORAK_ZELJE[t] || KORAK_GRUPE[g] || ""]))];
const uzmi = (z, g) => ((z || {}).cek || {})[g] || [];
export const brojZelja = z => GRUPE_ZELJA.reduce((s, [g]) => s + uzmi(z, g).length, 0) + zeljeniDezeni(z).length + (zeljenaVisina(z) ? 1 : 0) + (zeljenaRucica(z) ? 1 : 0) + (zeljenaDiht(z) ? 1 : 0);
export const imaZelja = z => brojZelja(z) > 0 || !!((z || {}).tekst || "").trim();
export const redoviZelja = z => [...(zeljenaDiht(z) ? [["Diht lajsna", zeljenaDiht(z).t]] : []), ...(zeljenaRucica(z) ? [["Ručica", tekstRucice(zeljenaRucica(z))]] : []), ...zeljeniDezeni(z).map(([, t, d]) => [t, `${d.s}${d.n ? " " + d.n : ""}`]), ...(zeljenaVisina(z) ? [["Visina radne ploče", zeljenaVisina(z) + " mm"]] : []), ...GRUPE_ZELJA.filter(([g]) => uzmi(z, g).length).map(([g, t]) => [t, uzmi(z, g).join(", ")])];
export function blokZelja(z) {                                            // za internu štampu
    if (!imaZelja(z)) return []; const t = [...redoviZelja(z).map(([a, b]) => `${a}: ${b}`), ...((z.tekst || "").trim() ? ["Komentar: " + z.tekst.trim()] : [])];
    return [{ naslov: "Želje i napomene kupca" }, { tekst: t.join("\n"), okvir: true }];
}
// o: { h, zelje, sacuvaj(zelje) } → sadržaj prozora
export function prozorZelja({ h, zelje, sacuvaj, birajDezen = null }) {
    const { vise, meni } = napraviIzbor(h), z = { cek: {}, tekst: "", ...(zelje || {}) }; z.cek = { ...z.cek }; z.dezeni = { ...(z.dezeni || {}) };
    const broj = h("b", { class: "zelje-broj" }), pisi = () => { const n = brojZelja(z); broj.textContent = n ? `Izabrano: ${n}` : "Ništa još nije izabrano"; }, javi = () => { pisi(); sacuvaj(z); };
    const izbor = (g, t) => { const u = h("input", { type: "checkbox", class: "kvacica", checked: uzmi(z, g).includes(t), "data-zelja": t, onchange: ev => { const red = (GRUPE_ZELJA.find(q => q[0] === g) || [])[2], s = new Set(uzmi(z, g)); if (u.checked) s.add(t); else s.delete(t); z.cek[g] = red.filter(q => s.has(q)); if (!z.cek[g].length) delete z.cek[g]; ev.target.closest("details").querySelector("summary .iz-kao-meni").textContent = opis(g); javi(); } }); return h("label", { class: "zelja" }, u, h("span", {}, t)); };
    const opis = g => { const l = g === "radna" ? [...(zeljenaVisina(z) ? [`visina ${zeljenaVisina(z)} mm`] : []), ...uzmi(z, g)] : g === "svetlo" ? [...uzmi(z, g), ...uzmi(z, "bojaSvetla").map(t => "boja: " + t)] : uzmi(z, g); return l.length ? l.join(", ") : "ništa nije izabrano"; };
    // samo jedan izbor (otvaranje): običan padajući meni; ako je ranije izabrano više, to piše dok se ne izabere jedno
    const jedan = (g, t, l, posle = null) => { const s = uzmi(z, g), v = s.length > 1 ? "*" : s[0] || ""; return meni(t, [["", "ništa nije izabrano"], ...(v === "*" ? [["*", s.join(", ")]] : []), ...(v && v !== "*" && !l.includes(v) ? [[v, v]] : []), ...l.map(x => [x, x])], v, (n, ev) => { if (n === "*") return; if (n) z.cek[g] = [n]; else delete z.cek[g]; if (posle) posle(ev); javi(); }, { atr: { "data-zelja-jedan": g } }); };
    const visina = () => { const u = h("input", { type: "number", inputmode: "numeric", "data-zelja-visina": "", min: VISINA_RADNE[0], max: VISINA_RADNE[1], value: zeljenaVisina(z) || "", placeholder: "npr. 850", onchange: ev => {
        const v = Math.round(Number(u.value)); por.hidden = !v || v >= VISINA_RADNE[0] && v <= VISINA_RADNE[1]; if (!por.hidden) return; if (v) z.radnaVisina = v; else delete z.radnaVisina; ev.target.closest("details").querySelector("summary .iz-kao-meni").textContent = opis("radna"); javi(); } }),
        por = h("p", { class: "opis upozorenje", hidden: true }, `Upišite od ${VISINA_RADNE[0]} do ${VISINA_RADNE[1]} mm.`); return h("div", {}, h("label", { class: "iz-red" }, h("span", { class: "iz-pitanje" }, "Visina radne ploče"), h("span", { class: "iz-desno iz-mm" }, u, h("span", {}, "mm"))), por); };
    // ručice sa slikama: spisak se spusti, dodir na ručicu je bira i zatvara spisak
    const mestoRucica = h("div", { class: "zelje-rucice" }), slika = r => { const e = h("span", { class: "ru-slika" }); e.innerHTML = slikaRucice(r); return e; };
    const crtajR = () => { const vrste = saRucicom(z), l = vrste.length === 1 && vrste[0] === "Ukopane ručice" ? RUCICE.filter(r => r.ukopna) : RUCICE, sada = rucicaPo(z.rucica); mestoRucica.hidden = !vrste.length; if (!vrste.length) { mestoRucica.replaceChildren(); return; }
        const uzmiR = id => { if (id) z.rucica = id; else delete z.rucica; crtajR(); javi(); mestoRucica.querySelector("summary").focus(); };
        mestoRucica.replaceChildren(vise("Koja ručica", sada ? h("span", { class: "ru-izabrana" }, slika(sada), h("span", {}, imeRucice(sada), h("small", {}, opisRucice(sada)))) : "ništa nije izabrano",
            h("p", { class: "sitno ru-napomena" }, "Crtež pokazuje tip i boju, nije fotografija modela."), h("button", { type: "button", class: "ru-red", "data-rucica": "", onclick: () => uzmiR(null) }, "ništa nije izabrano"),
            ...l.map(r => h("button", { type: "button", class: "ru-red" + (sada === r ? " izabrana" : ""), "data-rucica": r.id, "aria-pressed": String(sada === r), onclick: () => uzmiR(r.id) }, slika(r), h("span", {}, h("b", {}, imeRucice(r)), h("small", {}, opisRucice(r)), h("small", {}, `prodaje: ${r.radnja}`)))))); };
    const mestoDiht = h("div", { class: "zelje-diht" }), crtajL = () => mestoDiht.replaceChildren(meniDiht(h, vise, "Diht lajsna uz zid", z.diht, id => { if (id) z.diht = id; else delete z.diht; crtajL(); javi(); mestoDiht.querySelector("summary").focus(); }, "ništa nije izabrano"));
    crtajR(); crtajL(); pisi();
    const dezeni = h("div", { class: "zelje-dezeni" }), crtajD = () => dezeni.replaceChildren(...ULOGE_ZELJA.map(([u, t]) => { const d = z.dezeni[u]; return h("div", { class: "iz-red", "data-zelja-dezen": u }, h("span", { class: "iz-pitanje" }, t, d ? h("small", {}, `${d.s} ${d.n || ""}`) : null), h("span", { class: "iz-desno" }, d && d.img ? h("img", { src: d.img, alt: "" }) : null,
        h("button", { type: "button", class: "cip", onclick: () => birajDezen(u, t, n => { z.dezeni[u] = n; crtajD(); javi(); }) }, d ? "Promeni" : "Izaberi"), d ? h("button", { type: "button", class: "cip", "aria-label": "Skini: " + t, onclick: () => { delete z.dezeni[u]; crtajD(); javi(); } }, "✕") : null)); })); if (birajDezen) crtajD();
    return h("div", { class: "zelje" },
        h("div", { class: "zelje-levo" }, h("label", { class: "polje" }, "💬 Komentar: želje i napomene kupca", h("textarea", { rows: 4, "data-zelje-tekst": "", placeholder: "npr. hoće svetlu kuhinju, mašina za sudove levo od sudopere, bez ručica na visećim", oninput: e => { z.tekst = e.target.value; javi(); } }, z.tekst || "")),
        birajDezen ? dezeni : null, broj), h("div", { class: "zelje-grupe" }, ...GRUPE_ZELJA.filter(([g]) => g !== "bojaSvetla").map(([g, t, l]) => g === "otvaranje" ? h("div", { class: "zelje-otvaranje" }, jedan(g, t, l, () => { const r = rucicaPo(z.rucica); if (r && uzmi(z, g)[0] === "Ukopane ručice" && !r.ukopna) delete z.rucica; crtajR(); }), mestoRucica) : g === "cokla" ? jedan(g, t, l) : vise(t, opis(g), ...(g === "radna" ? [visina()] : []), ...(g === "svetlo" ? [jedan(...GRUPE_ZELJA.find(q => q[0] === "bojaSvetla"), ev => { ev.target.closest("details").querySelector("summary .iz-kao-meni").textContent = opis(g); })] : []), ...l.map(x => izbor(g, x)))).flatMap((q, i, a) => i === GRUPE_ZELJA.filter(([g]) => g !== "bojaSvetla").findIndex(([g]) => g === "radna") ? [q, mestoDiht] : [q])));
}
