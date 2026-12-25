// ⚡ Brzo krojenje (25.12.2026.): kod kupca se upišu samo dezen, mere, komadi i kant trake; odmah se vidi raspored po tablama.
// Čuva se kod kupca: k.brzoListe = [{ id, naziv, napravljen, delovi: [{ id, dz, naziv, duzina, sirina, kom, kant, napomena }] (cm), mere: { materijal: [duž, šir] mm } }]. Ne ulazi u cenu ni u zbirnu krojnu listu.
// Slaganje, Wintable i PDF su isti kao za projekte (tabla.js, model3d.js, izvestaj.js); aplikacija ih daje kroz „o“.
import { opisTable, opisNeStaje, prepolovi, REZ, OKRAJAK } from "./tabla.js";

const IVICE = ["d1", "d2", "s1", "s2"], IME = { d1: "Dužina gore", d2: "Dužina dole", s1: "Širina levo", s2: "Širina desno" };
const mm = v => String(Math.round(v * 100) / 10).replace(".", ","), mmB = v => Math.round(v * 100) / 10, esc = t => String(t || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const vrstaTrake = t => (String(t || "").match(/(PVC|ABS)\s*[\d.,]+\/\d+/i) || [t || ""])[0], bojaTrake = t => /2\/42/.test(t) ? "#2e7d3c" : /ABS/i.test(t) ? "#c0392b" : "#1f5fbf";
export const brTabli = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "tabla" : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? "table" : "tabli"}`;
const opisTraka = kant => { const m = new Map(); for (const s of IVICE) if (kant && kant[s]) m.set(kant[s], [...(m.get(kant[s]) || []), IME[s].toLowerCase()]); return [...m].map(([t, l]) => l.length === 4 ? `${t}: ukrug` : `${t}: ${l.join(", ")}`).join(" · ") || "bez trake"; };

// cela tabla: okrajak i otpad šrafirani, korisni višak zelen, na svakom delu broj, mere i trake na pravim ivicama
export function crtezTable(t, i, red) {
    const [L, W] = t.tabla, O = OKRAJAK; let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${L + 2} ${W + 2}" class="tabla-crtez"><rect width="${L}" height="${W}" fill="#f3d3cd"/><path d="${Array.from({ length: Math.ceil((L + W) / 6) }, (_, n) => { const c = n * 6 + 3, x1 = Math.max(0, c - W), x2 = Math.min(L, c); return `M${x1} ${c - x1}L${x2} ${c - x2}`; }).join("")}" stroke="#d0665a" stroke-width="0.7"/><rect width="${L}" height="${W}" fill="none" stroke="#6b5636" stroke-width="0.8"/><rect x="${O}" y="${O}" width="${L - 2 * O}" height="${W - 2 * O}" fill="none" stroke="#6b5636" stroke-width="0.3" stroke-dasharray="2 1.5"/>`;
    const tekst = (x, y, w, v, redovi, boja) => { const uz = v > w * 1.25, [d, vis] = uz ? [v, w] : [w, v], n = redovi.length, fs = Math.min(8, vis / (n * 1.25 + 0.4), ...redovi.map(q => d * 0.92 / (Math.max(1, q.length) * 0.58))); if (fs < 1.2) return "";
        const cx = x + w / 2, cy = y + v / 2; return `<g font-family="Arial, sans-serif" font-size="${fs}" font-weight="700" text-anchor="middle" fill="${boja}"${uz ? ` transform="rotate(-90 ${cx} ${cy})"` : ""}>${redovi.map((q, j) => `<text x="${cx}" y="${cy + (j - (n - 1) / 2) * fs * 1.2 + fs * 0.35}">${esc(q)}</text>`).join("")}</g>`; };
    for (const o of t.korisni.filter(o => o.tabla === i)) s += `<g data-naziv="Korisni višak ${mm(o.a)} × ${mm(o.b)} mm"><rect x="${o.x}" y="${o.y}" width="${o.a}" height="${o.b}" fill="#bfe3c4" stroke="#2e7d3c" stroke-width="0.8"/>${tekst(o.x, o.y, o.a, o.b, ["KORISNI VIŠAK", `${mm(o.a)} × ${mm(o.b)}`], "#17512a")}</g>`;
    for (const d of t.raspored[i]) {
        const r = red(d.dodata), okret = r && Math.abs(d.a - r.duzina) > 0.01, k = (r && r.kant) || {}, [g, dl, l, ds] = okret ? [k.s1, k.s2, k.d1, k.d2] : [k.d1, k.d2, k.s1, k.s2], z = 0.7;
        s += `<g data-naziv="${esc(`${r ? r.broj + ". " : ""}${d.naziv} – ${r ? `${mm(r.duzina)} × ${mm(r.sirina)}` : `${mm(d.a)} × ${mm(d.b)}`} mm – ${opisTraka(k)}`)}"><rect x="${d.x}" y="${d.y}" width="${d.a}" height="${d.b}" fill="#ead9b8" stroke="#6b5636" stroke-width="0.35"/>`
            + [[g, d.x, d.y + z, d.x + d.a, d.y + z], [dl, d.x, d.y + d.b - z, d.x + d.a, d.y + d.b - z], [l, d.x + z, d.y, d.x + z, d.y + d.b], [ds, d.x + d.a - z, d.y, d.x + d.a - z, d.y + d.b]].filter(q => q[0]).map(([t, x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${bojaTrake(t)}" stroke-width="1.4"/>`).join("")
            + tekst(d.x + 1.5, d.y + 1.5, d.a - 3, d.b - 3, [...(Math.min(d.a, d.b) > 14 && r ? [`${r.broj}. ${d.naziv}`.slice(0, 26)] : []), `${Math.min(d.a, d.b) > 14 || !r ? "" : r.broj + ": "}${mm(okret ? d.b : d.a)} × ${mm(okret ? d.a : d.b)}`], "#2a1d10") + "</g>";
    }
    return s + "</svg>";
}

// o: { h, poruka, otvoriList, otvoriPodList, biracDezena, svi, trakeDezena, skicaPloce, imaPravac, imeDezena, redovi(delovi), table(lista, mere), vanTable(lista, mere), karticaVan, jeOkret(fn), noviId, sacuvaj, pdf, svgSlika, sacuvajBlob, ime(nastavak, dok), wintable(lista, mere), osvezi, podnaslov, logo }
export function otvoriBrzo(k, B, o) {   // B: lista iz k.brzoListe; nova ulazi u „Projekti“ kad dobije prvi deo
    const { h, poruka } = o; B.mere ||= {}; const imeB = () => B.naziv || "Brzo krojenje";
    const poslednji = B.delovi[B.delovi.length - 1], prazan = () => ({ naziv: "", duzina: 0, sirina: 0, kom: 1, napomena: "" });
    let x = { dz: poslednji ? poslednji.dz : null, kant: poslednji ? { ...poslednji.kant } : {}, ...prazan() }, menjam = null, traka = "", promena = false; const otvoreni = new Set();
    const sacuvaj = () => { promena = true; return o.sacuvaj(k); }, bez = (...a) => a.filter(q => q != null && q !== false), unosEl = h("section", { class: "karta brzo-unos" }), telo = h("div", { class: "brzo-telo" });
    const stanje = () => { const lista = o.redovi(B.delovi).map((r, i) => ({ ...r, broj: i + 1, oznaka: String(i + 1) })), po = new Map(lista.map(r => [r.dodata, r])); return { lista, red: id => po.get(id), table: o.table(lista, B.mere) }; };
    const trakeZa = dz => dz ? o.trakeDezena(dz).map(t => t.ime) : [];

    // Selco SK4: jedan .xml po dezenu; rasporedi bez potvrđenog primera se ne prave (selco.js)
    async function izveziSelco(lista, table) {
        const S = await import("./selco.js"), { trakaPrograma, tekstNalepnice } = await import("./model3d.js"), kako = h("div"), ispis = h("div"); let oduzmi = null;
        const crtajS = () => {
            kako.replaceChildren(...[[false, "Već bez trake", "seče se tačno ova mera"], [true, "Gotove, sa trakom", "debljina trake se oduzima pre sečenja"]].map(([v, n, d]) => h("button", { class: "brzo-izvoz" + (oduzmi === v ? " glavno" : ""), "aria-pressed": String(oduzmi === v), "data-selco-mere": String(v), onclick: () => { oduzmi = v; crtajS(); } }, h("b", {}, (oduzmi === v ? "✓ " : "") + n), h("small", {}, d))));
            ispis.replaceChildren(...(oduzmi == null ? [] : table.map(t => { const p = S.selcoProgram(t, lista.filter(r => r.materijal === t.materijal), { oduzmi, broj: trakaPrograma, firma: "MiSt Enterijer", projekat: `${o.kupac || ""} ${imeB()}`.trim(), tekst: r => tekstNalepnice(r.kant, {}, `${r.oznaka} ${r.naziv}`).tekst });
                return h("section", { class: "karta", "data-selco-dezen": t.materijal }, h("h3", {}, t.materijal), ...(p.razlog ? [h("p", { class: "opis upozorenje" }, `⛔ Još ne može: ${p.razlog}. Za to čekam primer sa mašine; do tada koristite Wintable.`)]
                    : [h("p", { class: "opis" }, `Prvo pojas od ${String(p.pojas).replace(".", ",")} mm, pa iz njega: ${p.delovi.map(q => `${q.kom} × ${String(q.b).replace(".", ",")}`).join(", ")} mm. Rez 5 mm, krajcovanje 10 mm.`), h("button", { class: "glavno", onclick: () => { o.sacuvajBlob(new Blob([p.xml], { type: "application/xml" }), o.ime("xml", `${imeB()} - ${S.cistASCII(t.materijal).replace(/[^\w .,()-]+/g, " ")}`)); poruka("✂️ Program za Selco SK4 je sačuvan. Prvo sečenje na probnoj ploči."); } }, "⬇ Sačuvaj .xml")])); })));
        };
        crtajS(); o.otvoriPodList("✂️ Selco SK4", h("div", { class: "brzo-telo" }, h("p", { class: "opis upozorenje" }, "⚠ Probna verzija, još nije isprobana na mašini. Pre pokretanja uporedite raspored i mere na ekranu mašine, a prvo sečenje uradite na otpadnoj ploči."), h("h3", {}, "Mere koje ste upisali su:"), kako, ispis));
    }

    const izaberiDezen = () => { const l = o.otvoriPodList("Dezen ploče", o.biracDezena({ svi: o.svi, tipovi: ["U", "M", "H"], izabran: x.dz, predlog: [...new Map(B.delovi.map(q => [q.dz.s + "|" + q.dz.n, q.dz])).values()], naslovPredloga: "Već u listi",
        naIzbor: d => { procitaj(); const pre = x.dz, nove = trakeZa(d), prebaci = t => { const n = pre && String(t).startsWith(pre.s + " ") ? d.s + String(t).slice(pre.s.length) : t; return nove.includes(n) ? n : null; };
            for (const s of IVICE) if (x.kant[s]) { const n = prebaci(x.kant[s]); if (n) x.kant[s] = n; else delete x.kant[s]; }
            traka = prebaci(traka) || ""; x.dz = d; l.remove(); l.roditelj.style.display = ""; crtajUnos(); if (!x.duzina) polja.D.focus(); } })); l.querySelector(".list-vrh button:last-child").remove(); };
    let polja = {};
    const broj = e => { const v = Number(String(e.value).trim().replace(",", ".")); return isFinite(v) ? v : 0; };
    const procitaj = () => { if (polja.D) Object.assign(x, { duzina: broj(polja.D) / 10, sirina: broj(polja.S) / 10, kom: Math.round(broj(polja.K)), naziv: polja.N.value.trim() }); };
    function crtajUnos() {
        const ulaz = (v, a = {}) => h("input", { type: "text", inputmode: "decimal", autocomplete: "off", value: v, onfocus: e => e.target.select(), ...a }), svoje = trakeZa(x.dz); if (!svoje.includes(traka)) traka = IVICE.map(s => x.kant[s]).find(t => svoje.includes(t)) || svoje[0] || "";
        polja = { D: ulaz(x.duzina ? mm(x.duzina) : ""), S: ulaz(x.sirina ? mm(x.sirina) : ""), K: ulaz(x.kom, { inputmode: "numeric" }), N: h("input", { type: "text", maxlength: 60, value: x.naziv, placeholder: "npr. polica" }) };
        const red = [polja.D, polja.S, polja.K, polja.N]; red.forEach((e, i) => e.addEventListener("keydown", ev => { if (ev.key !== "Enter") return; ev.preventDefault(); if (i < 2) red[i + 1].focus(); else dodaj(); }));
        const skica = h("div"), crtajSkicu = () => skica.replaceChildren(o.skicaPloce({ duzina: broj(polja.D) || 60, sirina: broj(polja.S) || 40, kant: x.kant }, o.imaPravac(x.dz), bojaTrake)); polja.D.addEventListener("input", crtajSkicu); polja.S.addEventListener("input", crtajSkicu); crtajSkicu();
        const ivica = s => h("button", { class: "cip" + (x.kant[s] ? " aktivan" : ""), "aria-pressed": x.kant[s] ? "true" : "false", onclick: () => { procitaj(); if (x.kant[s] === traka) delete x.kant[s]; else x.kant[s] = traka; crtajUnos(); } }, h("span", {}, "Kant traka: ", h("b", {}, IME[s].toLowerCase())), h("small", {}, x.kant[s] ? vrstaTrake(x.kant[s]) : "bez trake"));
        unosEl.replaceChildren(...bez(h("h2", {}, menjam ? "✎ Izmena dela" : "＋ Dodaj deo"),
            h("button", { class: "brzo-dezen" + (x.dz ? "" : " glavno"), onclick: izaberiDezen }, x.dz && x.dz.slika ? h("img", { src: x.dz.img || x.dz.slika, alt: "" }) : null, h("span", {}, x.dz ? o.imeDezena(x.dz) : "Izaberite dezen ploče"), x.dz ? h("small", {}, "promeni ›") : null),
            !x.dz ? null : h("div", { class: "brzo-mere" }, h("label", { class: "polje" }, "Dužina, mm", polja.D), h("label", { class: "polje" }, "Širina, mm", polja.S), h("label", { class: "polje" }, "Komada", polja.K)),
            !x.dz ? null : h("p", { class: "sitno" }, `Upišite gotove mere, sa trakom.${o.imaPravac(x.dz) ? " Dužina ide u pravcu goda." : ""}`),
            !x.dz ? null : h("label", { class: "polje" }, "Naziv dela (nije obavezno)", polja.N),
            !x.dz || !svoje.length ? null : h("div", { class: "brzo-trake" }, h("label", { class: "polje" }, "Vrsta kant trake: izaberite, pa dodirnite ivice na koje ide", h("select", { onchange: e => { traka = e.target.value; } }, ...svoje.map(t => h("option", { value: t, selected: t === traka }, t)))),
                h("div", { class: "brzo-ivice" }, skica, h("div", { class: "cipovi" }, ...IVICE.map(ivica), h("button", { class: "cip", onclick: () => { procitaj(); const sve = IVICE.every(s => x.kant[s] === traka); x.kant = sve ? {} : Object.fromEntries(IVICE.map(s => [s, traka])); crtajUnos(); } }, IVICE.every(s => x.kant[s] === traka) ? "✕ Skini kant traku sa svih ivica" : "Kant traka na sve 4 ivice")))),
            !x.dz ? null : h("div", { class: "red" }, menjam ? h("button", { onclick: () => { menjam = null; x = { ...x, ...prazan() }; crtajUnos(); } }, "Odustani") : null, h("button", { class: "glavno", onclick: dodaj }, menjam ? "✓ Sačuvaj izmenu" : "＋ Dodaj u listu"))));
    }
    async function dodaj() {
        procitaj(); if (!(x.duzina > 0 && x.sirina > 0)) { poruka("Upišite dužinu i širinu u mm."); (x.duzina > 0 ? polja.S : polja.D).focus(); return; }
        if (!(x.kom >= 1 && x.kom <= 999)) { poruka("Broj komada mora da bude od 1 do 999."); polja.K.focus(); return; }
        const novi = { ...x, kant: { ...x.kant }, naziv: x.naziv || "Deo", id: menjam || o.noviId() }, i = B.delovi.findIndex(q => q.id === menjam);
        if (i >= 0) B.delovi[i] = novi; else B.delovi.push(novi);
        poruka(i >= 0 ? "✓ Izmena je sačuvana." : `✓ Dodato: ${mm(novi.duzina)} × ${mm(novi.sirina)} mm, ${novi.kom} kom.`); menjam = null; x = { ...x, ...prazan() }; await sacuvaj(); crtajUnos(); crtaj(); polja.D.focus();
    }
    const meraTable = t => { const L = h("input", { type: "number", min: 100, max: 5600, value: Math.round(t.tabla[0] * 10) }), W = h("input", { type: "number", min: 100, max: 3000, value: Math.round(t.tabla[1] * 10) });
        return h("details", { class: "detalji" }, h("summary", {}, "♻ Druga mera ploče (npr. ostatak iz radionice)"), h("div", { class: "kroj-tabla-mera" }, L, h("span", {}, "×"), W, h("span", { class: "sitno" }, "mm"),
            h("button", { onclick: async () => { const a = Math.round(+L.value), c = Math.round(+W.value); if (!(a >= 100 && c >= 100)) { poruka("Upišite meru ploče u mm."); return; } B.mere[t.materijal] = [Math.max(a, c), Math.min(a, c)]; await sacuvaj(); crtaj(); } }, "Primeni"),
            B.mere[t.materijal] ? h("button", { onclick: async () => { delete B.mere[t.materijal]; await sacuvaj(); crtaj(); } }, "↺ Cela tabla") : null)); };
    function crtaj() {
        if (!B.delovi.length) { telo.replaceChildren(h("p", { class: "opis" }, "Lista je prazna. Čim dodate prvi deo, ovde se vidi koliko tabli treba i kako se seku.")); return; }
        const { lista, red, table } = stanje(), van = o.vanTable(lista, B.mere), slika = (t, i) => { const e = h("div", { class: "tabla-omot" }); e.innerHTML = crtezTable(t, i, red); e.onclick = ev => { const g = ev.target.closest("g[data-naziv]"); if (g) poruka(g.dataset.naziv); else e.classList.toggle("uvecano"); }; return e; };
        const kv = o.karticaVan(van, async (fn, l) => { for (const { r } of l) { const i = B.delovi.findIndex(q => q.id === r.dodata); if (i < 0) continue; const q = B.delovi[i];
            if (o.jeOkret(fn)) { const n = q.kant || {}, kant = {}; for (const [a, b] of [["d1", "s1"], ["d2", "s2"], ["s1", "d1"], ["s2", "d2"]]) if (n[b]) kant[a] = n[b]; B.delovi[i] = { ...q, duzina: q.sirina, sirina: q.duzina, kant, napomena: "god okrenut" }; }
            else B.delovi.splice(i, 1, ...prepolovi(q).map(d => ({ ...d, id: o.noviId() }))); } menjam = null; await sacuvaj(); crtaj(); });
        const dok = (ik, t, op, f, kl = "") => h("button", { class: "brzo-izvoz " + kl, onclick: async e => { const b = e.currentTarget; if (van.length) { poruka("⛔ Prvo rešite delove koji ne staju na tablu."); telo.querySelector(".van-table")?.scrollIntoView({ block: "center" }); return; } b.disabled = true; try { await f(); } catch (g) { console.error(g); poruka("Nije uspelo: " + g.message); } b.disabled = false; } }, h("b", {}, `${ik} ${t}`), h("small", {}, op));
        const pola = lista.filter(r => mmB(r.duzina) % 1 || mmB(r.sirina) % 1), uk = table.reduce((a, t) => a + t.table, 0), kom = lista.reduce((a, r) => a + r.kom, 0), vis = table.reduce((a, t) => a + t.korisniM2, 0), trake = [...new Set(lista.flatMap(r => IVICE.map(s => r.kant[s]).filter(Boolean)).map(vrstaTrake))];
        // padajući meniji (25.12.): nov program ili uređaj je nov red u spisku; bez „f“ = još nije spreman
        const PROGRAMI = [{ ime: "Wintable (.TAB)", opis: "krojna lista za uvoz u Wintable, sa nalepnicama: traka, dezen i broj dela. Wintable sam ponovo složi delove na table, pa raspored može malo da se razlikuje od crteža ovde.", f: () => o.wintable(lista, B.mere),
            dodatak: pola.length ? h("p", { class: "opis upozorenje" }, `⚠ Wintable prima samo cele milimetre, pa će se zaokružiti: ${pola.map(r => `deo ${r.broj} (${mm(r.duzina)} × ${mm(r.sirina)} → ${Math.round(mmB(r.duzina))} × ${Math.round(mmB(r.sirina))})`).join(", ")}.`) : null }];
        const FORMATIZERI = [{ ime: "Selco SK4 (.xml)", opis: "gotov program za sečenje, poseban fajl za svaki dezen. Za sada samo kad svi delovi jednog dezena imaju istu dužinu i staju u jedan pojas na tabli.", f: () => izveziSelco(lista, table) }];
        const meni = (kljuc, naslov, stavke) => { const d = h("details", { class: "brzo-meni", "data-meni": kljuc, open: otvoreni.has(kljuc) }, h("summary", {}, h("b", {}, naslov), h("small", {}, stavke.map(q => q.ime + (q.f ? "" : " (uskoro)")).join(", "))),
            ...stavke.flatMap(q => bez(q.f ? dok("✂️", q.ime, q.opis, q.f, "glavno") : h("button", { class: "brzo-izvoz brzo-uskoro", onclick: () => poruka(q.ceka) }, h("b", {}, "✂️ " + q.ime), h("small", {}, q.opis)), q.dodatak)));
            d.addEventListener("toggle", () => { if (d.open) otvoreni.add(kljuc); else otvoreni.delete(kljuc); }); return d; };
        telo.replaceChildren(...bez(kv,
            h("section", { class: "karta brzo-zbir" }, h("b", {}, `${kom} kom · ${brTabli(uk)}`), h("span", {}, `korisni višak ${vis.toFixed(2).replace(".", ",")} m²`), h("small", {}, `Testera ${mm(REZ)} mm, okrajak ${mm(OKRAJAK)} mm sa svake strane. Menja se u ⚙ Podešavanja › Sečenje ploča.`)),
            h("section", { class: "karta" }, h("h2", {}, "Delovi"), ...lista.map((r, i) => h("div", { class: "brzo-red" }, h("span", { class: "brzo-broj" }, r.broj), h("div", {}, h("b", {}, `${mm(r.duzina)} × ${mm(r.sirina)} · ${r.kom} kom`), h("small", {}, `${r.naziv} · ${r.materijal}`), h("small", {}, opisTraka(r.kant) + (r.napomena ? ` · ${r.napomena}` : ""))),
                h("button", { "aria-label": `Izmeni deo ${r.broj}`, onclick: () => { const q = B.delovi[i]; menjam = q.id; x = { ...q, kant: { ...q.kant } }; crtajUnos(); unosEl.scrollIntoView({ block: "start" }); } }, "✎"),
                h("button", { "aria-label": `Obriši deo ${r.broj}`, onclick: async () => { if (!confirm(`Obrisati deo ${mm(r.duzina)} × ${mm(r.sirina)}, ${r.kom} kom?`)) return; B.delovi = B.delovi.filter(q => q.id !== r.dodata); if (menjam === r.dodata) { menjam = null; x = { ...x, ...prazan() }; crtajUnos(); } await sacuvaj(); crtaj(); } }, "🗑")))),
            h("div", { class: "kroj-legenda" }, ...[["deo", "deo"], ["ostatak", "otpad i okrajak"], ["visak", "korisni višak"]].map(([c, t]) => h("span", {}, h("i", { class: c }), t)), ...trake.map(t => h("span", {}, h("i", { style: `background:${bojaTrake(t)};height:5px;border:0;vertical-align:3px` }), t))),
            ...table.map(t => h("section", { class: "karta" }, h("h2", {}, t.materijal), h("p", { class: "sitno" }, `${brTabli(t.table)} ${mm(t.tabla[0])} × ${mm(t.tabla[1])} mm, iskorišćeno ${Math.round(t.iskoriscenost * 100)} %`), t.nemaMesta ? h("p", { class: "opis upozorenje" }, opisNeStaje(t)) : null, meraTable(t),
                ...t.raspored.map((_, i) => h("div", {}, h("p", { class: "sitno" }, `Tabla ${i + 1} od ${t.table}`), slika(t, i))))),
            h("section", { class: "karta", "data-izvoz": "" }, h("h2", {}, "🖨 Štampa i izvoz"), meni("programi", "🗂 Za program za krojne liste", PROGRAMI), meni("formatizeri", "✂️ Za formatizere", FORMATIZERI),
                h("h3", {}, "Za štampu i pregled"), dok("📄", "PDF za štampu", "krojna lista, trake i crtež svake table", () => pdf(stanje())), dok("📊", "Excel (.xlsx)", "delovi, table i korisni viškovi", () => excel(stanje()))),
            h("button", { class: "opasno", onclick: async () => { if (!confirm("Obrisati sve delove iz ove liste?")) return; B.delovi = []; B.mere = {}; menjam = null; x = { ...x, ...prazan() }; await sacuvaj(); crtajUnos(); crtaj(); } }, "🗑 Obriši sve delove")));
    }

    // ---------- izvoz ----------
    async function pdf({ lista, red, table }) {
        poruka("📄 Pravim PDF…"); const b = [{ meta: [["Kupac", k.naziv || "Nije naveden"], ["Datum", new Date().toLocaleDateString("sr-RS")]] }, { tekst: `Testera ${mm(REZ)} mm, okrajak ${mm(OKRAJAK)} mm sa svake strane. Mere su gotove, sa trakom, u mm.`, vel: 18 }];
        const tr = [...new Set(lista.flatMap(r => IVICE.map(s => r.kant[s]).filter(Boolean)))], oz = t => t ? "K" + (tr.indexOf(t) + 1) : "–";
        if (tr.length) b.push({ naslov: "Kant trake" }, { tabela: { kolone: [[110, false], [970, false]], redovi: tr.map(t => [oz(t), t]) } });
        for (const t of table) { const d = lista.filter(r => r.materijal === t.materijal);
            b.push({ naslov: `${t.materijal} (${d.reduce((a, r) => a + r.kom, 0)} kom)`, uzTabelu: true }, { tekst: opisTable(t), vel: 18 }, { tabela: { vel: 19, zaglavlje: ["Br.", "Naziv", "Dužina", "Širina", "Kom", "Duž. gore", "Duž. dole", "Šir. levo", "Š. desno"], kolone: [[60, false], [320, false], [110, true], [110, true], [70, true], [102, true], [102, true], [102, true], [104, true]], redovi: d.map(r => [r.broj, r.naziv + (r.napomena ? ` (${r.napomena})` : ""), mm(r.duzina), mm(r.sirina), r.kom, ...IVICE.map(s => oz(r.kant[s]))]) } });
            for (let i = 0; i < t.table; i++) { const e = document.createElement("div"); e.innerHTML = crtezTable(t, i, red); b.push({ naslov: `Tabla ${i + 1} od ${t.table} · ${t.materijal}`, slika: await o.svgSlika(e.firstChild, 1600), maxH: 640 }); } }
        b.push({ tekst: "Zeleno je korisni višak, šrafirano je otpad. Obojena ivica dela je kant traka.", vel: 18, boja: "#555" });
        o.sacuvajBlob(await (await o.pdf()).pdfDokument({ naslov: imeB(), podnaslov: k.naziv || "", logo: await o.logo(), blokovi: b }), o.ime("pdf", imeB()), () => o.wintable(lista, B.mere), "✂️ Za formatizer, sa nalepnicama");
    }
    async function excel({ lista, table }) {
        const { xlsx } = await import("./excel.js");
        o.sacuvajBlob(xlsx([{ ime: "Delovi", sirine: [6, 26, 42, 10, 10, 10, 8, 22, 22, 22, 22, 24], redovi: [["Br.", "Naziv", "Dezen", "Debljina", "Dužina", "Širina", "Komada", ...IVICE.map(s => "Kant: " + IME[s].toLowerCase()), "Napomena"], ...lista.map(r => [r.broj, r.naziv, r.materijal, mmB(r.debljina), mmB(r.duzina), mmB(r.sirina), r.kom, ...IVICE.map(s => r.kant[s] || ""), r.napomena || ""])] },
            { ime: "Table", sirine: [42, 10, 14, 14, 14, 16, 18, 14], redovi: [["Dezen", "Tabli", "Dužina table", "Širina table", "Delovi m²", "Iskorišćeno %", "Korisni višak m²", "Otpad m²"], ...table.map(t => [t.materijal, t.table, mmB(t.tabla[0]), mmB(t.tabla[1]), t.povrsinaDelova, Math.round(t.iskoriscenost * 100), t.korisniM2, t.otpadM2])] },
            { ime: "Korisni viškovi", sirine: [42, 10, 12, 12], redovi: [["Dezen", "Tabla", "Dužina", "Širina"], ...table.flatMap(t => t.korisni.map(v => [t.materijal, v.tabla + 1, mmB(v.a), mmB(v.b)]))] }]), o.ime("xlsx", imeB()));
        poruka("📊 Excel je sačuvan (Preuzimanja).");
    }
    const l = o.otvoriList("⚡ Brzo krojenje", h("p", { class: "opis" }, "Izaberite dezen, upišite mere i dodirnite ivice koje se kantuju. Raspored po tablama se računa sam. Lista se čuva u „Projekti“ kod ovog kupca."),
        h("label", { class: "polje" }, "Naziv u projektima", h("input", { type: "text", maxlength: 60, "data-naziv-brzo": "", value: B.naziv || "", placeholder: "Brzo krojenje", onchange: async e => { B.naziv = e.target.value.trim() || "Brzo krojenje"; if (B.delovi.length) await sacuvaj(); } })), unosEl, telo);
    l.zatvori = () => { if (promena) o.osvezi(); };
    crtajUnos(); crtaj();
}
