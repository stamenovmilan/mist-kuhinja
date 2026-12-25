// ✂️ Selco SK4: gotov program za sečenje (.xml), jedan fajl po dezenu (25.12.2026.).
// Zapis je prepisan iz fajla koji Wintable šalje na mašinu („2412-007 - 301 SU KAPUCINO“). Taj primer potvrđuje SAMO raspored
// S(X,(Y,…)): jedna tabla, jedan pojas preko širine table, u njemu delovi iste dužine. Sve drugo se odbija dok ne stigne primer za to.
export const REZ_SELCO = 5, KRAJCOVANJE = 10;                             // mm; iz primera: Kerf 40600 / CutLen1 8120 = 5, TTrim/LTrim/BTrim/RTrim = 10
const IVICE = [["d1", "Up"], ["s1", "L"], ["d2", "Lo"], ["s2", "R"]];     // L u fajlu = dužina (pravac goda), W = širina; Up/Lo su ivice po dužini, L/R po širini
const PROGRAM = { 1: ["PVC 22/05 U BOJI", "1234"], 2: ["ABS 22/2 U BOJI", "2223"], 3: ["ABS 42/2 U BOJI", "42/2"] };
export const cistASCII = t => String(t ?? "").replace(/đ/g, "dj").replace(/Đ/g, "Dj").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[–—]/g, "-").replace(/×/g, "x").replace(/[^\x20-\x7e]/g, "").replace(/\s+/g, " ").trim();
const at = t => cistASCII(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "&apos;").replace(/"/g, "&quot;");
export function debljinaTrake(ime) { const m = String(ime || "").replace(",", ".").match(/(\d+(?:\.\d+)?)\s*[\/x]\s*(\d+(?:\.\d+)?)/); if (!m) return null; const a = Math.min(+m[1], +m[2]); return a === 5 && /05/.test(m[0]) ? 0.5 : a <= 3 ? a : null; }

// t = { materijal, debljina, tabla } (cm) iz tablePoMaterijalu, redovi = krojna lista tog dezena; oduzmi: true = mere sa trakom, pa se debljina trake skida
// → { xml } ili { razlog } (zašto još ne može)
export function selcoProgram(t, redovi, { projekat = "", oduzmi = false, broj = () => 1, tekst = r => r.naziv, firma = "", sada = new Date() } = {}) {
    const mm = v => Math.round(v * 100) / 10, d2 = v => v.toFixed(2), L = mm(t.tabla[0]), W = mm(t.tabla[1]), uL = L - 2 * KRAJCOVANJE, uW = W - 2 * KRAJCOVANJE;
    if (mm(t.debljina) !== 18) return { razlog: `ploča je ${String(mm(t.debljina)).replace(".", ",")} mm, a primer imam samo za 18 mm` };
    const m = new Map();
    for (const r of redovi) {
        const k = r.kant || {}; let a = mm(r.duzina), b = mm(r.sirina);
        if (oduzmi) for (const s of ["d1", "d2", "s1", "s2"]) if (k[s]) { const x = debljinaTrake(k[s]); if (x == null) return { razlog: `ne vidi se debljina trake „${k[s]}“` }; if (s[0] === "d") b -= x; else a -= x; }
        a = Math.round(a * 10) / 10; b = Math.round(b * 10) / 10;
        const kl = [a, b].join("|"), iv = IVICE.map(([s]) => k[s] || "").join("|"), q = m.get(kl);
        if (!q) m.set(kl, { a, b, iv, k, kom: r.kom, r }); else if (q.iv !== iv) return { razlog: `delovi iste mere ${a} × ${b} imaju različite trake` }; else q.kom += r.kom;
    }
    const l = [...m.values()].sort((x, y) => y.b - x.b), n = l.reduce((s, q) => s + q.kom, 0);
    if (!l.length) return { razlog: "nema delova" };
    if (new Set(l.map(q => q.a)).size > 1) return { razlog: "delovi nisu iste dužine, pa treba više pojaseva na tabli" };
    const a = l[0].a, zauzeto = l.reduce((s, q) => s + q.kom * (q.b + REZ_SELCO), 0);
    if (a + REZ_SELCO > uL || l.some(q => q.b > uW)) return { razlog: "deo ne staje na tablu" };
    if (zauzeto > uW) return { razlog: "delovi ne staju u jedan pojas, pa treba više pojaseva ili tabli" };
    const P = L * W, prod = l.reduce((s, q) => s + q.a * q.b * q.kom, 0), duzRez = 2 * W + uL + n * a, kerf = duzRez * REZ_SELCO, c = v => String(Math.round(v)), stot = v => Math.round(v / 10000) * 10000, dv = v => String(v).padStart(2, "0");
    const ime = `${cistASCII(projekat) || "MiSt"} - ${cistASCII(t.materijal)}`, vreme = `${dv(sada.getHours())}:${dv(sada.getMinutes())}`, datum = `${dv(sada.getDate())}.${dv(sada.getMonth() + 1)}.${sada.getFullYear()}. ${vreme}`;
    const traka = (s, x) => { const p = PROGRAM[broj(s)] || PROGRAM[1]; return ` MatEdge${x}='${p[0]}' TypEdge${x}='${p[1]}'`; };
    const P1 = stot(P), pr1 = l.reduce((s, q) => s + stot(q.a * q.b * q.kom), 0), xml = [`<?xml version='1.0' encoding='UTF-8'?>`, `<!-- MiSt Kuhinja ${datum} -->`, ``,
        `<CutList order='${at(ime)}' name='${at(ime)}' NParts='${l.length}' NBoards='1'>`,
        ...l.map((q, i) => `\t<Part id='P${i + 1}' L='${d2(q.a)}' W='${d2(q.b)}' qMin='${q.kom}' Grain='1' IDesc='' IIDesc='${at(tekst(q.r))}' Desc1='${at(firma)}' Desc2='${datum}' Material='${at(t.materijal)}'${IVICE.filter(([s]) => q.k[s]).map(([s, x]) => traka(q.k[s], x)).join("")} />`), ``,
        `\t<Board id='B1' L='${d2(L)}' W='${d2(W)}' Type='1' BrdNo='1' MatNo='11' Thickness='18.00' TTrim='10.00' LTrim='10.00' BTrim='10.00' RTrim='10.00' MatCode='${at(t.materijal)}'/>`, ``,
        // brojke o utrošku su samo izveštaj; „Trim“ iz primera nije moguće ponoviti računom, pa je 0
        `\t<Solution NPatterns='1'  NPieces='${l.length}'  PercLost='${(100 - pr1 / P1 * 100).toFixed(4)}'  CutLen1='${c(duzRez)}'  NCycl='1'  Prod='${pr1}'  HProd='${pr1}'  Lost='${P1 - pr1}'  Kerf='${c(kerf)}'  Trim='0'  Scrap='${c(P1 - pr1 - kerf)}'>`,
        `\t\t<Pattern id='S1' BrdNo='B1' Rep='1' Cyc='1' UL='${d2(L)}' UW='${d2(W)}'`, `\t\t\tCutLen1='${c(duzRez)}'`, `\t\t\tProd='${c(prod)}' HProd='${c(prod)}'`, `\t\t\tLost='${c(P - prod)}' Kerf='${c(kerf)}' Trim='0' Scrap='${c(P - prod - kerf)}'`,
        `\t\t\tStr='S(X,(Y,${l.flatMap((q, i) => Array(q.kom).fill(i + 1)).join(",")}))'>`, `\t\t</Pattern>`,
        ...l.flatMap((q, i) => [`\t\t<Piece N='${i + 1}' L='${d2(q.a)}' W='${d2(q.b)}' Q='${q.kom}' G='1' >`, `\t\t\t<Pid id='P${i + 1}'/>`, `\t\t\t<Sid id='S1' qP${i + 1}='${q.kom}' />`, `\t\t</Piece>`]),
        `\t</Solution>`, `</CutList>`, ``].join("\r\n");
    return { xml, ime, komada: n, pojas: a, delovi: l };
}
