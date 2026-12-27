// ✂️ Selco SK4: gotov program za sečenje (.xml), jedan fajl po dezenu (25.12.2026.).
// Zapis je prepisan iz fajla koji Wintable šalje na mašinu („2412-007 - 301 SU KAPUCINO“). Taj primer potvrđuje SAMO raspored
// S(X,(Y,…)): jedna tabla, jedan pojas preko širine table, u njemu delovi iste dužine. Više pojaseva i tabli (28.12.) ide po istoj logici i na ekranu je označeno kao nepotvrđeno.
export const REZ_SELCO = 5, KRAJCOVANJE = 10;                             // mm; iz primera: Kerf 40600 / CutLen1 8120 = 5, TTrim/LTrim/BTrim/RTrim = 10
const IVICE = [["d1", "Up"], ["s1", "L"], ["d2", "Lo"], ["s2", "R"]];     // L u fajlu = dužina (pravac goda), W = širina; Up/Lo su ivice po dužini, L/R po širini
const PROGRAM = { 1: ["PVC 22/05 U BOJI", "1234"], 2: ["ABS 22/2 U BOJI", "2223"], 3: ["ABS 42/2 U BOJI", "42/2"] };
export const cistASCII = t => String(t ?? "").replace(/đ/g, "dj").replace(/Đ/g, "Dj").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[–—]/g, "-").replace(/×/g, "x").replace(/[^\x20-\x7e]/g, "").replace(/\s+/g, " ").trim();
const at = t => cistASCII(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&apos;").replace(/"/g, "&quot;");
export function debljinaTrake(ime) { const m = String(ime || "").replace(",", ".").match(/(\d+(?:\.\d+)?)\s*[\/x]\s*(\d+(?:\.\d+)?)/); if (!m) return null; const a = Math.min(+m[1], +m[2]); return a === 5 && /05/.test(m[0]) ? 0.5 : a <= 3 ? a : null; }

// Raspored u pojaseve (28.12.): prvi rez X seče tablu na pojaseve, drugi Y seče pojas na delove – isto kao u primeru, samo više pojaseva i tabli.
// stedi = true: ostatak pojasa se popunjava kraćim delovima, pa oni traže i treći rez: (X,…) unutar Y. Prvi oblik je potvrđen za jedan pojas; ostalo je po istoj logici i čeka potvrdu mašine.
// delovi: [{ a, b, kom, okret }] u mm → { table: [[{ a, redovi: [{ b, l: [i…] }] }]], ne: [i…] }
export function pojasevi(delovi, uL, uW, stedi = false) {
    const R = REZ_SELCO, l = [], ne = []; delovi.forEach((q, i) => { if (q.a + R > uL || q.b + R > uW) ne.push(i); else for (let n = 0; n < q.kom; n++) l.push({ i, a: q.a, b: q.b }); });
    l.sort((x, y) => y.a - x.a || y.b - x.b); const poj = [];
    for (const d of l) {
        const isti = poj.find(p => p.a === d.a && p.zauzeto + d.b + R <= uW); if (isti) { isti.redovi.push({ b: d.b, l: [d.i], sir: d.a + R }); isti.zauzeto += d.b + R; continue; }
        if (stedi) { let nadjen = false;
            for (const p of poj) { const r = p.redovi.find(r => r.b === d.b && r.sir + d.a + R <= p.a + R); if (r) { r.l.push(d.i); r.sir += d.a + R; nadjen = true; break; } }
            if (!nadjen) { const p = poj.filter(p => p.zauzeto + d.b + R <= uW && d.a + R < p.a && d.a >= p.a * 0.3).sort((x, y) => x.a - y.a)[0]; if (p) { p.redovi.push({ b: d.b, l: [d.i], sir: d.a + R }); p.zauzeto += d.b + R; nadjen = true; } }
            if (nadjen) continue; }
        poj.push({ a: d.a, zauzeto: d.b + R, redovi: [{ b: d.b, l: [d.i], sir: d.a + R }] });
    }
    const table = []; for (const p of poj.sort((x, y) => y.a - x.a)) { p.redovi.sort((x, y) => y.b - x.b || x.l[0] - y.l[0]); const t = table.find(t => t.z + p.a + R <= uL); if (t) { t.p.push(p); t.z += p.a + R; } else table.push({ z: p.a + R, p: [p] }); }
    return { table: table.map(t => t.p), ne };
}
// delovi bez goda smeju da se okrenu (korisnik 28.12.): okreće se samo ako tako ide manje tabli, inače sve ostaje kako je upisano
const okreni = q => ({ ...q, a: q.b, b: q.a, k: { d1: q.k.s1, d2: q.k.s2, s2: q.k.d1, s1: q.k.d2 } });
function okretanje(l, uL, uW, stedi) {
    const ocena = l => { const p = pojasevi(l, uL, uW, stedi); return [p.ne.length, p.table.length, p.table.flat().reduce((s, q) => s + q.a, 0)]; }, bolje = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2], pre = ocena(l);
    let naj = l, o = pre; const proba = n => { const q = ocena(n); if (bolje(q, o) < -0.01) { naj = n; o = q; return true; } };
    proba(l.map(q => q.a < q.b ? okreni(q) : q)); proba(l.map(q => q.a > q.b ? okreni(q) : q));
    for (let k = 0, ima = true; ima && k < 4; k++) { ima = false; for (let i = 0; i < l.length && i < 120; i++) if (proba(naj.map((q, j) => j === i ? okreni(q) : q))) ima = true; }
    return o[0] < pre[0] || o[0] === pre[0] && o[1] < pre[1] ? naj : l;
}
// t = { materijal, debljina, tabla } (cm) iz tablePoMaterijalu, redovi = krojna lista tog dezena; oduzmi: true = mere sa trakom, pa se debljina trake skida
// → { xml, potvrdjeno, … } ili { razlog } (zašto ne može). potvrdjeno = raspored je istog oblika kao primer sa mašine
export function selcoProgram(t, redovi, { projekat = "", oduzmi = false, broj = () => 1, tekst = r => r.naziv, firma = "", sada = new Date(), stedi = false, okret = false, debljina = debljinaTrake } = {}) {
    const mm = v => Math.round(v * 100) / 10, d2 = v => v.toFixed(2), L = mm(t.tabla[0]), W = mm(t.tabla[1]), uL = L - 2 * KRAJCOVANJE, uW = W - 2 * KRAJCOVANJE, deb = mm(t.debljina);
    const m = new Map();
    for (const r of redovi) {
        const k = r.kant || {}; let a = mm(r.duzina), b = mm(r.sirina);
        if (oduzmi) for (const s of ["d1", "d2", "s1", "s2"]) if (k[s]) { const x = debljina(k[s]); if (x == null) return { razlog: `ne vidi se debljina trake „${k[s]}“` }; if (s[0] === "d") b -= x; else a -= x; }
        a = Math.round(a * 10) / 10; b = Math.round(b * 10) / 10;
        const kl = [a, b, ...IVICE.map(([s]) => k[s] || "")].join("|"), q = m.get(kl);
        if (!q) m.set(kl, { a, b, k, kom: r.kom, r }); else q.kom += r.kom;
    }
    const red = q => q.sort((x, y) => y.a - x.a || y.b - x.b), l0 = red([...m.values()]), l = okret && l0.length ? red(okretanje(l0, uL, uW, stedi)) : l0, n = l.reduce((s, q) => s + q.kom, 0);
    if (!l.length) return { razlog: "nema delova" };
    const { table, ne } = pojasevi(l, uL, uW, stedi);
    if (ne.length) return { razlog: `deo ne staje na tablu ${L} × ${W}: ${ne.map(i => `${l[i].r.kratko || l[i].r.naziv} ${l[i].a} × ${l[i].b}`).join(", ")}` };
    const c = v => String(Math.round(v)), stot = v => Math.round(v / 10000) * 10000, dv = v => String(v).padStart(2, "0"), P = L * W, P1 = stot(P);
    const ime = `${cistASCII(projekat) || "MiSt"} - ${cistASCII(t.materijal)}`, vreme = `${dv(sada.getHours())}:${dv(sada.getMinutes())}`, datum = `${dv(sada.getDate())}.${dv(sada.getMonth() + 1)}.${sada.getFullYear()}. ${vreme}`;
    const traka = (s, x) => { const p = PROGRAM[broj(s)] || PROGRAM[1]; return ` MatEdge${x}='${p[0]}' TypEdge${x}='${p[1]}'`; };
    const str = p => p.redovi.map(r => r.l.length === 1 && l[r.l[0]].a === p.a ? String(r.l[0] + 1) : `(X,${r.l.map(i => i + 1).join(",")})`).join(",");
    const S = table.map(poj => { const brD = new Map(); let duz = 2 * W + uL, prod = 0;
        for (const p of poj) for (const r of p.redovi) { duz += p.a; const kraci = !(r.l.length === 1 && l[r.l[0]].a === p.a); for (const i of r.l) { prod += l[i].a * l[i].b; brD.set(i, (brD.get(i) || 0) + 1); if (kraci) duz += r.b; } }
        duz += (poj.length - 1) * uW; return { poj, brD, duz, prod, str: `S(X,${poj.map(p => `(Y,${str(p)})`).join(",")})` }; });
    const pr1 = l.reduce((s, q) => s + stot(q.a * q.b * q.kom), 0), duzS = S.reduce((s, q) => s + q.duz, 0), kerfS = duzS * REZ_SELCO, PS = P1 * S.length, xml = [`<?xml version='1.0' encoding='UTF-8'?>`, `<!-- MiSt Kuhinja ${datum} -->`, ``,
        `<CutList order='${at(ime)}' name='${at(ime)}' NParts='${l.length}' NBoards='1'>`,
        ...l.map((q, i) => `\t<Part id='P${i + 1}' L='${d2(q.a)}' W='${d2(q.b)}' qMin='${q.kom}' Grain='1' IDesc='' IIDesc='${at(tekst(q.r))}' Desc1='${at(firma)}' Desc2='${datum}' Material='${at(t.materijal)}'${IVICE.filter(([s]) => q.k[s]).map(([s, x]) => traka(q.k[s], x)).join("")} />`), ``,
        `\t<Board id='B1' L='${d2(L)}' W='${d2(W)}' Type='1' BrdNo='1' MatNo='11' Thickness='${d2(deb)}' TTrim='10.00' LTrim='10.00' BTrim='10.00' RTrim='10.00' MatCode='${at(t.materijal)}'/>`, ``,
        // brojke o utrošku su samo izveštaj; „Trim“ iz primera nije moguće ponoviti računom, pa je 0
        `\t<Solution NPatterns='${S.length}'  NPieces='${l.length}'  PercLost='${(100 - pr1 / PS * 100).toFixed(4)}'  CutLen1='${c(duzS)}'  NCycl='${S.length}'  Prod='${pr1}'  HProd='${pr1}'  Lost='${PS - pr1}'  Kerf='${c(kerfS)}'  Trim='0'  Scrap='${c(PS - pr1 - kerfS)}'>`,
        ...S.flatMap((s, i) => { const kerf = s.duz * REZ_SELCO; return [`\t\t<Pattern id='S${i + 1}' BrdNo='B1' Rep='1' Cyc='1' UL='${d2(L)}' UW='${d2(W)}'`, `\t\t\tCutLen1='${c(s.duz)}'`, `\t\t\tProd='${c(s.prod)}' HProd='${c(s.prod)}'`, `\t\t\tLost='${c(P - s.prod)}' Kerf='${c(kerf)}' Trim='0' Scrap='${c(P - s.prod - kerf)}'`,
            `\t\t\tStr='${s.str}'>`, `\t\t</Pattern>`]; }),
        ...l.flatMap((q, i) => [`\t\t<Piece N='${i + 1}' L='${d2(q.a)}' W='${d2(q.b)}' Q='${q.kom}' G='1' >`, `\t\t\t<Pid id='P${i + 1}'/>`, ...S.flatMap((s, j) => s.brD.has(i) ? [`\t\t\t<Sid id='S${j + 1}' qP${i + 1}='${s.brD.get(i)}' />`] : []), `\t\t</Piece>`]),
        `\t</Solution>`, `</CutList>`, ``].join("\r\n");
    // crtež za proveru na mašini: položaji delova (mm od donje leve ivice table)
    const crtez = table.map(poj => { let x = KRAJCOVANJE; return poj.flatMap(p => { let y = KRAJCOVANJE; const x0 = x; x += p.a + REZ_SELCO; return p.redovi.flatMap(r => { let xx = x0; const y0 = y; y += r.b + REZ_SELCO; return r.l.map(i => { const q = { x: xx, y: y0, a: l[i].a, b: l[i].b, br: i + 1 }; xx += l[i].a + REZ_SELCO; return q; }); }); }); });
    return { xml, ime, komada: n, table: table.length, delovi: l, crtez, tabla: [L, W], treci: S.some(s => /\(Y[^)]*\(X/.test(s.str)), potvrdjeno: deb === 18 && S.length === 1 && S[0].poj.length === 1 && !/\(Y[^)]*\(X/.test(S[0].str) };
}
/** Ekran za izvoz: jedan .xml po dezenu, uz crtež rasporeda. o: { h, table, redoviZa(t), oduzmi (null = pita se), projekat, broj, tekst, debljina, sacuvaj(xml, dezen), poruka } */
export function selcoEkran(o) {
    const { h } = o, telo = h("div", { class: "brzo-telo" }), st = { oduzmi: o.oduzmi ?? null, stedi: true }, NS = "http://www.w3.org/2000/svg";
    const skica = (p, i) => { const s = document.createElementNS(NS, "svg"), [L, W] = p.tabla, e = (t, a, x) => { const q = document.createElementNS(NS, t); for (const k in a) q.setAttribute(k, a[k]); if (x != null) q.textContent = x; s.append(q); }; s.setAttribute("viewBox", `0 0 ${L} ${W}`); s.setAttribute("class", "selco-tabla"); s.setAttribute("role", "img"); s.setAttribute("aria-label", `Tabla ${i + 1}`);
        e("rect", { x: 0, y: 0, width: L, height: W, fill: "#fff", stroke: "#222", "stroke-width": 8 }); for (const q of p.crtez[i]) { e("rect", { x: q.x, y: W - q.y - q.b, width: q.a, height: q.b, fill: "#f3dfae", stroke: "#333", "stroke-width": 4 }); const v = Math.min(70, q.b * 0.45, q.a / 5.5); if (v > 16) e("text", { x: q.x + q.a / 2, y: W - q.y - q.b / 2 + v * 0.35, "text-anchor": "middle", "font-size": v, fill: "#111", "font-family": "system-ui, sans-serif" }, `${q.br}: ${String(q.a).replace(".", ",")}×${String(q.b).replace(".", ",")}`); } return s; };
    const izbor = (l, sad, k, fn) => h("div", {}, ...l.map(([v, n, d]) => h("button", { class: "brzo-izvoz" + (sad === v ? " glavno" : ""), "aria-pressed": String(sad === v), [k]: String(v), onclick: () => { fn(v); crtaj(); } }, h("b", {}, (sad === v ? "✓ " : "") + n), h("small", {}, d))));
    const crtaj = () => telo.replaceChildren(h("p", { class: "opis upozorenje" }, "⚠ Probna verzija: nije isprobana na mašini. Uporedite ceo raspored i mere sa ekranom mašine, pa prvo sečenje uradite na otpadnoj ploči."),
        ...(o.oduzmi == null ? [h("h3", {}, "Mere koje ste upisali su:"), izbor([[false, "Već bez trake", "seče se tačno ova mera"], [true, "Gotove, sa trakom", "debljina trake se oduzima pre sečenja"]], st.oduzmi, "data-selco-mere", v => { st.oduzmi = v; })] : [h("p", { class: "opis" }, "Debljina trake je već oduzeta od mera.")]),
        h("h3", {}, "Način sečenja"), izbor([[false, "Jednostavno", "pojas, pa delovi iz pojasa; svi delovi u pojasu su iste dužine – više tabli"], [true, "Ušteda ploča", "u ostatak pojasa idu kraći delovi, pa treba još jedan rez"]], st.stedi, "data-selco-stedi", v => { st.stedi = v; }),
        ...(st.oduzmi == null ? [] : o.table.map(t => { const p = selcoProgram(t, o.redoviZa(t), { oduzmi: st.oduzmi, stedi: st.stedi, okret: !!(o.okret && o.okret(t)), broj: o.broj, firma: "MiSt Enterijer", projekat: o.projekat, tekst: o.tekst, ...(o.debljina ? { debljina: o.debljina } : {}) });
            return h("section", { class: "karta", "data-selco-dezen": t.materijal }, h("h3", {}, t.materijal), ...(p.razlog ? [h("p", { class: "opis upozorenje" }, `⛔ Ne može: ${p.razlog}. Za ovaj dezen koristite Wintable.`)]
                : [h("p", { class: "opis" }, `${p.table} ${p.table === 1 ? "tabla" : "tabli"} · ${p.komada} kom · rez ${REZ_SELCO} mm, krajcovanje ${KRAJCOVANJE} mm. ${p.potvrdjeno ? "Isti oblik kao vaš primer sa mašine." : "Ovakav raspored još nije potvrđen primerom sa mašine."}`), h("div", { class: "selco-table" }, ...p.crtez.map((_, i) => skica(p, i))),
                    h("button", { class: "glavno", onclick: () => { o.sacuvaj(p.xml, cistASCII(t.materijal).replace(/[^\w .,()-]+/g, " ")); o.poruka("✂️ Program za Selco SK4 je sačuvan. Prvo sečenje na probnoj ploči."); } }, "⬇ Sačuvaj .xml")])); })));
    crtaj(); return telo;
}
