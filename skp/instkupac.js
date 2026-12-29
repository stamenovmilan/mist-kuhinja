// 🔌 Trenutne i potrebne instalacije za kupca i majstora (29.12.): prekidač, spisak po korpusima, stranica za svaki zid sa merama i „Sačuvaj fajl“ (PDF).
// Isti podaci idu u 3D prikaz u aplikaciji i u link; u njima nema cena, imena ni telefona. Mere u cm.
import * as E from "./struja.js";
const r1 = v => Math.round(v * 10) / 10, ISTO = { uticnica: ["uticnica", "dupla"], dupla: ["dupla"] };
/** Potrebna tačka je već tu ako na istom mestu (150 mm levo-desno, 200 mm gore-dole) postoji ista vrsta priključka */
export const vecPostoji = (q, trenutne) => trenutne.some(t => t.zid === q.zid && (ISTO[q.vrsta] || [q.vrsta]).includes(t.vrsta) && Math.abs(t.x - q.x) <= 15 && Math.abs(t.z - q.z) <= 20);
/** Šta sada postoji na zidovima: iz merenja, a ako nije mereno, iz ručno upisanih mera */
export function trenutneInstalacije(plan, m = {}, zone = {}) {
    const l = [], vrsta = q => q.tip === "duo" ? "dupla" : q.tip === "voda" ? (/odvod|kanal/i.test(q.ime || "") ? "odvod" : "voda") : q.tip === "aspirator" ? "uticnica" : q.tip;
    for (const z of plan.zidovi) for (const [i, q] of (zone[z.kljuc] || []).entries()) if (/^(uticnica|duo|prekidac|tv|trofazna|led|voda|aspirator)$/.test(q.tip)) l.push({ id: `sada:${z.kljuc}:${i}`, zid: z.kljuc, x: r1((q.x1 + q.x2) / 2), z: r1((q.y1 + q.y2) / 2), vrsta: vrsta(q), naziv: `${q.ime || (E.VRSTE_STRUJE[vrsta(q)] || ["Utičnica"])[0]}${q.o ? ` (${q.o})` : ""}` });
    const rucno = (k, zid, vis, vr, naziv) => { const zz = zid || "A"; if (typeof m[k] === "number" && plan.zidovi.some(z => z.kljuc === zz) && !l.some(q => q.vrsta === vr && q.id.startsWith("sada:"))) l.push({ id: "upis:" + vr + k, zid: zz, x: r1(m[k]), z: r1(vis), vrsta: vr, naziv }); };
    if (!l.some(q => q.vrsta === "voda" || q.vrsta === "odvod")) { rucno("voda", m.vodaZid, m.vodaVisina > 0 ? m.vodaVisina : 55, "voda", "Voda"); rucno("voda", m.vodaZid, m.odvodVisina > 0 ? m.odvodVisina : 45, "odvod", "Odvod"); }
    rucno("struja", m.strujaZid, m.strujaVisina > 0 ? m.strujaVisina : 30, "trofazna", "Priključak za ploču"); if (m.led && m.led !== "nema") rucno("ledOd", m.ledZid, 150, "led", "LED dovod");
    if (typeof m.aspirator === "number" && !Object.values(zone).flat().some(q => q.tip === "aspirator")) l.push({ id: "upis:aspirator", zid: m.aspiratorZid || "A", x: r1(m.aspirator), z: r1(m.aspiratorVisina > 0 ? m.aspiratorVisina : 200), vrsta: "uticnica", naziv: "Aspirator" });
    const red = l.filter(q => plan.zidovi.some(z => z.kljuc === q.zid)).sort((a, b) => plan.zidovi.findIndex(z => z.kljuc === a.zid) - plan.zidovi.findIndex(z => z.kljuc === b.zid) || a.x - b.x || a.z - b.z); red.forEach((q, i) => { q.br = i + 1; q.uElementu = E.gdeJe(plan, q); q.postoji = true; }); return red;
}
// ---------- paket: običan zapis koji staje u link ----------
export function paketInstalacija(plan, potrebne, trenutne, prostor, popup = null) {
    const t = (q, i) => [q.zid, r1(q.x), r1(q.z), q.vrsta, q.naziv, q.uElementu || "", q.gde === "sused" ? 1 : 0, i && vecPostoji(q, trenutne) ? 1 : 0], brojevi = (l, ...k) => (l || []).map(q => k.map(x => r1(Number(q[x]) || 0)));
    return { z: plan.zidovi.map(z => { const p = prostor[z.kljuc] || {}; return [z.kljuc, z.naziv || "Zid", r1(z.duzina), r1(p.visina || 260), E.obrisi(plan, z.kljuc).map(b => [r1(b[0]), r1(b[1]), r1(b[2]), r1(b[3]), b[4] || "", b[5] || ""]), brojevi(p.prozori, "x", "sirina", "parapet", "visina"), brojevi(p.vrata, "x", "sirina", "visina"), brojevi(p.radijatori, "x", "sirina", "visina", "odPoda"), brojevi(p.stubovi, "x", "sirina")]; }),
        p: potrebne.map(q => t(q, true)), t: trenutne.map(q => t(q, false)), ...(popup ? { u: popup } : {}) };
}
export function izPaketa(k) {
    const red = (l, sada) => l.map(([zid, x, z, vrsta, naziv, uElementu, sused, ima], i) => ({ id: (sada ? "t" : "p") + i, br: i + 1, zid, x, z, vrsta, naziv, uElementu, gde: sused ? "sused" : null, ima: !!ima })), prostor = {};
    const zidovi = k.z.map(([kljuc, naziv, duzina, visina, ob, pz, vr, ra, st]) => { prostor[kljuc] = { visina, prozori: pz.map(([x, sirina, parapet, visina]) => ({ x, sirina, parapet, visina })), vrata: vr.map(([x, sirina, visina]) => ({ x, sirina, visina })), radijatori: ra.map(([x, sirina, visina, odPoda]) => ({ x, sirina, visina, odPoda })), stubovi: st.map(([x, sirina]) => ({ x, sirina })) }; return { kljuc, naziv, duzina, tela: ob.map(([a, b, d, g, ime, sta]) => ({ a, b, d, g, ime, sta })) }; });
    return { plan: { tip: "model", zidovi }, potrebne: red(k.p, false), trenutne: red(k.t, true), prostor, popup: k.u || null };
}
/** Spisak po korpusima jednog zida: [[korpus, [tačke]]]; na kraju su korpusi kojima ništa ne treba */
export function poKorpusima(plan, zid, l) {
    const m = new Map(); for (const q of l.filter(q => q.zid === zid)) { const k = q.uElementu || "na zidu"; if (!m.has(k)) m.set(k, []); m.get(k).push(q); }
    const bez = E.obrisi(plan, zid).map(b => b[4] + (b[5] ? ` (${b[5]})` : "")).filter((n, i, s) => n && !m.has(n) && s.indexOf(n) === i); return { grupe: [...m].sort((a, b) => (a[0] === "na zidu") - (b[0] === "na zidu")), bez };
}
// ---------- PDF: isti za majstora, električara i kupca ----------
export async function pdfInstalacija({ plan, potrebne, trenutne, prostor, popup = null }, { naslov = "Instalacije", podnaslov = "", meta = null, logo = null } = {}) {
    const { pdfDokument, svgUSliku } = await import("./izvestaj.js"), mm = v => Math.round(v * 10), l = potrebne;
    const b = [...(meta ? [meta] : []), { tekst: "Presek kablova, osigurače i zaštitu određuje električar prema uređajima i propisima.", vel: 22 }, { tekst: `Sve mere su u mm: „od levog“ i „od desnog“ je od tog kraja zida (gledano spreda) do sredine priključka, „od poda“ je od gotovog poda do sredine priključka. Visina prostora ${mm(prostor[plan.zidovi[0].kljuc].visina)} mm.`, vel: 20 }];
    if (l.length) b.push({ naslov: "Potreban materijal" }, { tabela: { vel: 21, prelom: 1, zaglavlje: ["Kom", "Šta", "Za šta (broj na crtežu)"], kolone: [[80, false], [510, false], [490, false]], redovi: E.materijalStruje(l, popup).map(([a, b, c]) => [c, a, b]) } });
    b.push({ naslov: "Napomene" }, { tekst: ["Utičnice i dovodi u korpusu ostaju dostupni kroz otvor u leđima, bar 20 mm od stranice korpusa.", ...(l.some(q => q.gde === "sused") ? ["Utičnica za ugradni uređaj je u susednom korpusu, da može da se isključi bez vađenja uređaja."] : []), ...(l.some(q => /^Mašina/.test(q.naziv) && q.vrsta === "dupla") ? ["Mašina za sudove se vezuje u sudoperi: struja, voda i odvod."] : []), ...(l.some(q => q.vrsta === "led") ? ["LED dovod: ostaviti slobodan kabl oko 500 mm; vodi se preko prekidača gde je on ucrtan."] : [])].map(t => "• " + t).join("\n"), vel: 19 });
    const strana = async (z, l, ime, nema) => { const r = E.redoviTabele(l.filter(q => q.zid === z.kljuc), z.duzina), pr = ime === "Trenutno" ? { ...prostor[z.kljuc], postojece: [] } : prostor[z.kljuc]; b.push({ novaStrana: true }, { naslov: `${ime} · ${z.naziv} – ${mm(z.duzina)} mm`, slika: await svgUSliku(E.crtezZida(plan, z, l, pr), 1700), maxH: 900 }, r.length ? { tabela: { vel: 19, zaglavlje: ["Br.", "Šta", "Od levog", "Od desnog", "Od poda", "Gde je"], kolone: [[50, false], [500, false], [110, true], [120, true], [110, true], [190, false]], redovi: r } } : { tekst: nema, vel: 19 }); };
    for (const z of plan.zidovi) await strana(z, potrebne, "Potrebno", "Na ovom zidu nije potreban nijedan priključak.");
    for (const z of plan.zidovi) if (trenutne.some(q => q.zid === z.kljuc)) await strana(z, trenutne, "Trenutno", "");
    return pdfDokument({ naslov, podnaslov, logo, blokovi: b });
}
// ---------- prozor preko 3D prikaza ----------
const el = (t, k, ...d) => { const e = document.createElement(t); if (k) e.className = k; e.append(...d.filter(x => x != null)); return e; }, dug = (t, k, f) => { const b = el("button", k, t); b.type = "button"; b.onclick = f; return b; };
export function prozorInstalacija(paket, { naziv = "" } = {}) {
    const P = izPaketa(paket), S = { sada: false, zid: (P.plan.zidovi.find(z => P.potrebne.some(q => q.zid === z.kljuc)) || P.plan.zidovi[0]).kljuc, izabran: null }, omot = el("section", "ik-prozor"), levo = el("div", "ik-levo"), desno = el("div", "ik-desno"), stanje = el("p", "ik-opis"); omot.setAttribute("aria-label", "Instalacije"); stanje.setAttribute("role", "status");
    const zatvori = () => { omot.remove(); removeEventListener("keydown", esc, true); }, esc = e => { if (e.key === "Escape") { e.stopPropagation(); zatvori(); } }; addEventListener("keydown", esc, true);
    const sacuvaj = async e => { const b = e.currentTarget; b.disabled = true; stanje.textContent = "Pravim fajl…"; try { const logo = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = "ikone/logo.png"; }), f = await pdfInstalacija(P, { naslov: "Instalacije", podnaslov: naziv, logo }), a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = `${(naziv || "Projekat").replace(/[\\/:*?"<>|]+/g, " ").trim()} - instalacije.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); stanje.textContent = "✓ Fajl je sačuvan."; } catch (g) { console.error(g); stanje.textContent = "⚠ Fajl nije napravljen. Pokušajte ponovo."; } b.disabled = false; };
    const crtaj = () => {
        const l = S.sada ? P.trenutne : P.potrebne, Z = P.plan.zidovi, i = Z.findIndex(z => z.kljuc === S.zid), z = Z[i], idi = j => { S.zid = Z[(j + Z.length) % Z.length].kljuc; S.izabran = null; crtaj(); }, klik = id => { S.izabran = S.izabran === id ? null : id; crtaj(); }, { grupe, bez } = poKorpusima(P.plan, z.kljuc, l), mm = v => Math.round(v * 10);
        const cip = (t, sada) => dug(t, "ik-cip" + (S.sada === sada ? " aktivan" : ""), () => { S.sada = sada; S.izabran = null; crtaj(); });
        const crtez = el("div", "ik-crtez", E.crtezZida(P.plan, z, l, P.prostor[z.kljuc], { izabran: S.izabran, naKlik: klik, slova: 1.45, pregled: true }));
        levo.replaceChildren(el("div", "ik-zidovi", Z.length > 1 ? dug("‹", "ik-strelica", () => idi(i - 1)) : null, el("b", "", `${z.naziv}${Z.length > 1 ? ` · ${i + 1} od ${Z.length}` : ""}`), Z.length > 1 ? dug("›", "ik-strelica", () => idi(i + 1)) : null), crtez);
        desno.replaceChildren(...[...grupe.map(([k, r]) => el("div", "ik-grupa", el("b", "", k === "na zidu" ? "Na zidu" : /^[A-Z]{1,2}\d/.test(k) ? "Korpus " + k : k), ...r.map(q => { const n = el("i", "", String(q.br)), b = dug("", "ik-red" + (q.id === S.izabran ? " aktivan" : ""), () => klik(q.id)); n.style.background = (E.VRSTE_STRUJE[q.vrsta] || E.VRSTE_STRUJE.uticnica)[1]; b.append(n, el("span", "", (E.VRSTE_STRUJE[q.vrsta] || ["Utičnica"])[0] === q.naziv || q.naziv.startsWith((E.VRSTE_STRUJE[q.vrsta] || ["–"])[0]) ? q.naziv : `${(E.VRSTE_STRUJE[q.vrsta] || ["Utičnica"])[0]}: ${q.naziv}`, el("small", "", `levo ${mm(q.x)} · desno ${mm(z.duzina - q.x)} · od poda ${mm(q.z)} mm`), S.sada || !P.trenutne.length ? null : el("small", q.ima ? "ik-ima" : "ik-treba", q.ima ? "✓ već postoji na tom mestu" : "＋ treba napraviti"))); return b; }))),
            !grupe.length ? el("p", "ik-opis", S.sada ? (P.trenutne.length ? "Na ovom zidu sada nema priključaka." : "Trenutne instalacije nisu upisane pri merenju.") : "Na ovom zidu ništa nije potrebno.") : null, !S.sada && bez.length ? el("p", "ik-opis", "Bez instalacija: " + bez.join(", ")) : null].filter(Boolean));
        vrh.replaceChildren(el("b", "ik-naslov", "🔌 Instalacije"), el("div", "ik-izbor", cip(`Trenutno (${P.trenutne.length})`, true), cip(`Potrebno (${P.potrebne.length})`, false)), dug("💾 Sačuvaj fajl", "ik-sacuvaj", sacuvaj), dug("✕ Zatvori", "ik-zatvori", zatvori));
        const a = desno.querySelector(".aktivan"); if (a && innerWidth > 800) a.scrollIntoView({ block: "nearest" });
    }, vrh = el("header", "ik-vrh");
    crtaj(); omot.append(vrh, stanje, el("div", "ik-telo", levo, desno)); return omot;
}
