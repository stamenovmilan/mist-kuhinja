// Crteži koji objašnjavaju pojmove u podešavanjima (korisnik 27.12.: „mora da se obrazloži bolje“): deko maska i lajsna, slepi ugao, uvučena polica.
const T = (x, y, t, a = "middle", k = "") => `<text x="${x}" y="${y}" text-anchor="${a}" class="${k}">${t}</text>`, R = (x, y, w, h, k) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${k}"/>`, L = (a, b, c, d, k = "pj-kota") => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="${k}"/>`;
const okvir = (w, h, naziv, s) => `<svg viewBox="0 0 ${w} ${h}" class="pojam" role="img" aria-label="${naziv}">${s}</svg>`;
// prostorni crtež: x desno, y u dubinu, z naviše; vidi se prednja, gornja i desna strana kutije
const prostor = (x0, y0, s) => { const P = (x, y, z) => [x0 + (x + y * 0.5) * s, y0 - (z + y * 0.36) * s], pl = (l, k, x = "") => `<polygon points="${l.map(q => P(...q).map(v => v.toFixed(1)).join(",")).join(" ")}" class="${k}" ${x}/>`;
    return { P, pl, B: (x, y, z, w, d, v, k) => { const X = x + w, Y = y + d, Z = z + v, gore = [[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], bok = [[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]]; return pl([[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]], k) + pl(gore, k) + pl(gore, "pj-sv") + pl(bok, k) + pl(bok, "pj-te"); },
        od: (a, x, y, k = "pj-kota") => { const [u, v] = P(...a); return L(u, v, x, y, k) + `<circle cx="${u}" cy="${v}" r="2.6" class="pj-tacka"/>`; } }; };
// kuhinja u prostoru: žuto = deko maska (uspravna, zatvara bok), plavo = deko lajsna (položena, na vrhu visećih)
export const crtezMaskeLajsne = () => { const { P, pl, B, od } = prostor(26, 306, 1.12), vr = (x, w, y, z, v) => pl([[x + 1, y, z + 1], [x + w - 1, y, z + 1], [x + w - 1, y, z + v - 1], [x + 1, y, z + v - 1]], "pj-f");
    return okvir(460, 326, "Deko maska je sa strane, deko lajsna je na vrhu visećih", pl([[0, 60, 0], [250, 60, 0], [250, 60, 226], [0, 60, 226]], "pj-zid") + pl([[0, 0, 0], [250, 0, 0], [250, 60, 0], [0, 60, 0]], "pj-pod")
        + B(6, 6, 0, 168, 50, 10, "pj-k") + B(6, 2, 10, 168, 56, 72, "pj-k") + vr(6, 56, 1, 10, 72) + vr(62, 56, 1, 10, 72) + vr(118, 56, 1, 10, 72) + B(0, 0, 0, 6, 60, 82, "pj-m") + B(174, 0, 0, 6, 60, 82, "pj-m") + B(-1, -2, 82, 184, 62, 4, "pj-r")
        + B(6, 28, 140, 168, 32, 62, "pj-k") + vr(6, 56, 27, 140, 62) + vr(62, 56, 27, 140, 62) + vr(118, 56, 27, 140, 62) + B(0, 26, 140, 6, 34, 62, "pj-m") + B(174, 26, 140, 6, 34, 62, "pj-m") + B(0, 26, 202, 180, 14, 5, "pj-l")
        + od([150, 33, 207], 300, 28) + T(304, 26, "deko lajsna", "start", "pj-tl") + T(304, 42, "ploča 18 mm, leži", "start") + T(304, 57, "na vrhu visećih", "start")
        + od([180, 48, 165], 300, 128) + od([180, 34, 45], 300, 146) + T(304, 132, "deko maska", "start", "pj-tm") + T(304, 148, "ploča 18 mm, stoji", "start") + T(304, 163, "uspravno i zatvara", "start") + T(304, 178, "ceo bok kuhinje", "start") + T(304, 206, "I maska i lajsna su", "start") + T(304, 221, "u dezenu fronta.", "start")); };
// slepi ugao u prostoru (bez radne ploče): narandžasto = slepi front, žuto = maska između dva reda
export const crtezUgla3D = mm => { const m = mm ? 4 + mm * 0.36 : 0, { P, pl, B, od } = prostor(88, 200, 1.2), lice = (a, b, k) => pl([[a, -0.5, 0], [b, -0.5, 0], [b, -0.5, 72], [a, -0.5, 72]], k), bok = (a, b, k) => pl([[56.5, a, 0], [56.5, b, 0], [56.5, b, 72], [56.5, a, 72]], k), n = (a, t, k = "") => { const [x, y] = P(...a); return T(x, y, t, "middle", k); };
    return okvir(460, 326, mm ? `Slepi ugao, maska ${mm} mm` : "Slepi ugao bez maske", pl([[0, 56, 0], [200, 56, 0], [200, 56, 98], [0, 56, 98]], "pj-zid") + pl([[0, -120, 0], [0, 56, 0], [0, 56, 98], [0, -120, 98]], "pj-zid")
        + B(0, 0, 0, 130, 56, 72, "pj-k") + B(131, 0, 0, 60, 56, 72, "pj-k") + lice(56 + m, 130, "pj-f") + lice(132, 191, "pj-f") + lice(0, 56 + m, "pj-s")
        + (m ? pl([[56.5, -m, 0], [56.5, 0, 0], [56.5, 0, 72], [56.5, -m, 72]], "pj-m") + pl([[50, -m, 72], [56.5, -m, 72], [56.5, 0, 72], [50, 0, 72]], "pj-m") : "") + B(0, -112, 0, 56, 112 - m, 72, "pj-k") + bok(-111, -m - 1, "pj-f")
        + n([64, 28, 72], "slepi ugaoni korpus") + n([161, 28, 72], "sledeći") + n([27, -62, 72], "susedni") + n([94, -1, 34], "vrata", "pj-tamno")
        + od([56 + (m || 2) / 2, -0.5, 20], 262, 236) + T(266, 234, "slepi front", "start", "pj-ts") + T(266, 250, `${mm ? `viri ${mm} mm iza maske` : "ne viri"}, ne otvara se`, "start") + (m ? od([56.5, -m / 2, 8], 262, 274) + T(266, 272, `maska ${mm} mm`, "start", "pj-tm") + T(266, 288, "razdvaja dva reda da se", "start") + T(266, 303, "vrata i fioke ne udare", "start") : T(266, 278, "bez maske: vrata i fioke", "start", "pj-tm") + T(266, 294, "u uglu mogu da se udare", "start"))); };
// slepi ugao odozgo; mm = širina maske (0 = nema)
export function crtezSlepogUgla(mm) {
    const m = mm ? 8 + mm * 0.36 : 0, y = 92, x = 112;                                // prednja ravan ugaonog i susednog korpusa
    return okvir(380, 226, mm ? `Slepi ugao, maska ${mm} mm` : "Slepi ugao bez maske",
        R(10, 10, 360, 8, "pj-z") + R(10, 10, 8, 208, "pj-z") + R(20, 20, 220, y - 26, "pj-k") + R(242, 20, 100, y - 26, "pj-k")
        + R(20, y - 6, x + m - 20, 6, "pj-s") + R(x + m + 1, y - 6, 240 - x - m - 1, 6, "pj-f") + R(243, y - 6, 98, 6, "pj-f")
        + R(20, y + m + 1, x - 27, 218 - y - m - 1, "pj-k") + R(x - 6, y + m + 1, 6, 218 - y - m - 1, "pj-f") + (m ? R(x - 6, y, 6, m, "pj-m") : "")
        + T(130, 48, "slepi ugaoni korpus") + T(292, 48, "sledeći") + T(52, 170, "susedni", "middle") + T(178, y + 16, "vrata")
        + (m ? L(x, y + 6, x, y + 44) + L(x + m, y + 6, x + m, y + 44) + L(x, y + 40, x + m, y + 40) + L(x + m, y + 40, x + m + 12, y + 56) + T(x + m + 14, y + 62, `slepi front izlazi ${mm} mm`, "start", "pj-ts") + L(x + 1, y + m / 2 + 1, x + m + 12, y + 84) + T(x + m + 14, y + 90, `maska ${mm} mm`, "start", "pj-tm") : T(x + 14, y + 62, "bez maske: slepi front izlazi 0 mm", "start", "pj-ts")));
}
// otvoren korpus u prostoru: polica je uvučena od prednje ivice
export const crtezPolice = mm => { const u = Math.min(30, 3 + mm * 0.6), { P, pl, B, od } = prostor(30, 268, 1.7), a = P(66, 0, 46), b = P(66, u, 46);
    return okvir(460, 300, `Polica uvučena ${mm} mm`, B(0, 48, 0, 120, 2, 90, "pj-z") + B(0, 0, 0, 120, 50, 4, "pj-k") + B(0, 0, 0, 4, 50, 90, "pj-k") + pl([[4, 0, 4], [4, 48, 4], [4, 48, 86], [4, 0, 86]], "pj-k") + pl([[4, 0, 46], [116, 0, 46], [116, u, 46], [4, u, 46]], "pj-prazno") + B(4, u, 42, 112, 48 - u, 4, "pj-m") + B(116, 0, 0, 4, 50, 90, "pj-k") + B(0, 0, 86, 120, 50, 4, "pj-k")
        + L(a[0], a[1], b[0], b[1], "pj-kota pj-kr") + L((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 316, 214) + T(320, 212, `uvučena ${mm} mm`, "start", "pj-tm") + T(320, 228, "od prednje ivice", "start") + T(320, 243, "korpusa do police", "start") + od([80, 38, 46], 316, 160) + T(320, 158, "polica", "start", "pj-tm") + T(320, 174, "(vrata nisu crtana)", "start")); };
// ----- crteži u menijima koraka Projekat i glavne strane (27.12.): svaka mera je na crtežu, sa crticom i nazivom -----
const D = (x1, x2, y, k = "pj-kota") => L(x1, y, x2, y, k) + L(x1, y - 5, x1, y + 5, k) + L(x2, y - 5, x2, y + 5, k), V = (x, y1, y2, k = "pj-kota") => L(x, y1, x, y2, k) + L(x - 5, y1, x + 5, y1, k) + L(x - 5, y2, x + 5, y2, k);
// donji korpus sa strane: maska pokriva bok od zida do svoje prednje ivice
export const crtezDubineMaske = mm => { const w = Math.min(290, mm * 0.36), kraj = 30 + w; return okvir(420, 236, `Dubina deko maske ${mm} mm, od zida`,
    R(20, 10, 8, 196, "pj-z") + R(30, 40, 216, 9, "pj-r") + R(30, 50, 202, 130, "pj-k") + R(234, 52, 7, 126, "pj-f") + R(46, 180, 160, 24, "pj-k") + R(30, 50, w, 154, "pj-m pj-providno")
    + D(30, kraj, 218, "pj-kota pj-km") + T(Math.max(kraj + 10, 120), 223, `${mm} mm`, "start", "pj-tm")
    + L(28, 24, 52, 24) + T(56, 28, "zid", "start") + L(240, 44, 268, 44) + T(272, 48, "radna ploča", "start") + L(241, 84, 268, 84) + T(272, 88, "vrata", "start") + L(kraj - 6, 126, 268, 126) + T(272, 124, "deko maska:", "start", "pj-tm") + T(272, 140, "pokriva ceo bok", "start", "pj-tm")); };
// vrh visećeg sa strane: lajsna leži na korpusu, širina od prednje ivice ka zidu
export const crtezSirineLajsne = mm => { const w = Math.min(158, mm * 0.5), x2 = 190, x1 = x2 - w; return okvir(420, 200, `Širina deko lajsne ${mm} mm`,
    R(20, 8, 380, 7, "pj-z") + R(20, 15, 8, 175, "pj-z") + R(30, 72, 150, 116, "pj-k") + R(182, 72, 8, 116, "pj-f") + R(x1, 62, w, 9, "pj-l")
    + D(x1, x2, 46, "pj-kota pj-kl") + L(x2 + 2, 46, 222, 46) + T(226, 50, `širina ${mm} mm`, "start", "pj-tl") + T(226, 30, "plafon", "start") + L(x2, 67, 222, 74) + T(226, 78, "deko lajsna", "start", "pj-tl") + L(190, 122, 222, 122) + T(226, 126, "vrata", "start") + T(104, 134, "viseći korpus") + L(28, 176, 222, 176, "pj-kota pj-tanko") + T(226, 180, "zid", "start")); };
// lajsna spreda: duži red se nastavlja iz više komada
export const crtezKomadaLajsne = mm => { const s = 360 / (mm * 1.35), k = 30 + mm * s; return okvir(420, 178, `Najduži komad deko lajsne ${mm} mm`,
    R(20, 8, 380, 7, "pj-z") + [0, 1, 2, 3, 4, 5].map(i => R(30 + i * 60, 62, 60, 70, "pj-k")).join("") + R(30, 50, k - 31, 10, "pj-l") + R(k + 1, 50, 389 - k, 10, "pj-l")
    + D(30, k, 34, "pj-kota pj-kl") + T((30 + k) / 2, 29, `najduži komad ${mm} mm`, "middle", "pj-tl") + L(k, 61, k, 146) + T(k, 162, "ovde se nastavlja", "middle") + T(120, 102, "viseći")); };
// maska ispod aspiratora spreda
export const crtezMaskeAspiratora = mm => { const v = Math.max(7, Math.min(50, mm * 0.4)); return okvir(420, 190, `Deko maska ispod aspiratora ${mm} mm`,
    R(20, 8, 380, 7, "pj-z") + R(30, 30, 84, 120, "pj-k") + R(116, 30, 84, 120 - v, "pj-k") + R(202, 30, 60, 120, "pj-k") + R(116, 150 - v, 84, v, "pj-m") + T(72, 94, "viseći") + T(158, 84, "aspirator") + T(158, 100, "u korpusu")
    + V(276, 150 - v, 150, "pj-kota pj-km") + L(200, 150 - v, 276, 150 - v, "pj-kota pj-tanko") + L(200, 150, 276, 150, "pj-kota pj-tanko") + T(288, 146 - v / 2, "deko maska", "start", "pj-tm") + T(288, 162 - v / 2, `visoka ${mm} mm`, "start", "pj-tm") + T(158, 176, "ispod je ploča za kuvanje")); };
// boks iznad visećih, sa strane
export const crtezBoksa = mm => { const o = Math.min(120, mm * 0.36); return okvir(420, 236, `Boks odmaknut od zida ${mm} mm`,
    R(20, 8, 380, 7, "pj-z") + R(20, 15, 8, 212, "pj-z") + R(30 + o, 40, 162, 78, "pj-k") + R(194 + o, 40, 7, 78, "pj-f") + R(30, 124, 108, 100, "pj-k") + R(140, 124, 7, 100, "pj-f")
    + (o > 1 ? R(29, 40, o, 78, "pj-m pj-providno") + D(29, 30 + o, 30, "pj-kota pj-km") : "") + L(34 + o, 30, 266, 30) + T(270, 34, mm ? `od zida ${mm} mm` : "do zida, 0 mm", "start", "pj-tm") + T(111 + o, 84, "boks") + L(147, 178, 266, 178) + T(270, 182, "viseći", "start") + T(270, 206, "zid je levo", "start")); };
// koliko šarki idu na vrata, po visini vrata
export const crtezSarki = (a, b, c) => { const s = 128 / Math.max(2400, c * 1.12), vr = (x, mm, n, t) => { const hh = mm * s, y = 152 - hh; return R(x, y, 46, hh, "pj-f") + Array.from({ length: n }, (_, i) => R(x - 5, y + 6 + i * (hh - 20) / (n - 1), 13, 8, "pj-m")).join("") + T(x + 23, 172, t) + T(x + 23, 190, `${n} ${n === 5 ? "šarki" : "šarke"}`, "middle", "pj-tm"); };
    return okvir(440, 200, "Broj šarki po visini vrata", R(16, 152, 408, 3, "pj-z") + vr(40, a, 2, `do ${a}`) + vr(144, b, 3, `do ${b}`) + vr(248, c, 4, `do ${c}`) + vr(352, c * 1.1, 5, "više")); };
// šarka (gledano odozgo) i klizač (fioka sa strane)
export const crtezOkova = (usporivac, srafova) => okvir(440, 200, "Šarka i klizač",
    R(24, 24, 9, 120, "pj-k") + R(24, 146, 120, 9, "pj-f") + R(33, 112, 26, 22, "pj-m") + R(50, 134, 24, 14, "pj-m") + L(60, 122, 92, 96) + T(96, 92, "šarka", "start", "pj-tm") + T(96, 108, `${srafova} ${srafova >= 2 && srafova <= 4 ? "šrafa" : "šrafova"} 3,5×16`, "start") + T(84, 172, "vrata (gledano odozgo)")
    + R(236, 40, 180, 8, "pj-k") + R(236, 146, 180, 8, "pj-k") + R(236, 40, 6, 114, "pj-z") + R(262, 70, 150, 54, "pj-f pj-providno") + R(414, 58, 8, 78, "pj-f") + R(246, 124, 164, 8, "pj-m") + T(336, 100, "fioka") + L(300, 132, 300, 158) + T(300, 172, "klizač", "middle", "pj-tm") + T(220, 192, usporivac ? "usporivač: poslednji deo zatvara polako i tiho" : "bez usporivača: zatvara se odmah", "middle", "pj-tl"));
// presek kuhinje: sve visine i dubine koje se biraju u meniju (mm); boks = ostatak do plafona
export const crtezPreseka = ({ korpus, radna, cokla, razmak, viseci, visecaDub, boks = 0, plafon = 0, bezVisecih = false }) => { const H = plafon || 2600, s = 262 / H, y = v => 286 - v * s, dno = radna + razmak, doPl = viseci === "plafon", vrh = doPl ? H - 28 : Math.min(H - 10, dno + viseci), k = korpus * 0.2, g = visecaDub * 0.2, zB = vrh + 18, x = 190;
    const kota = (a, b, t, kl) => V(x, y(b), y(a), "pj-kota") + T(x + 12, (y(a) + y(b)) / 2 + 4, t, "start", kl);
    return okvir(460, 326, "Presek kuhinje sa merama", R(20, 24, 8, 262, "pj-z") + R(20, 286, 420, 6, "pj-z") + R(20, 18, 420, 6, "pj-z") + R(28, y(dno), 3, razmak * s, "pj-l")
        + R(32, y(radna - 40), k, (radna - 40 - cokla) * s, "pj-k") + R(29, y(radna), k + 11, 4, "pj-r") + R(33 + k, y(radna - 44), 4, (radna - 48 - cokla) * s, "pj-f") + R(38, y(cokla), k - 14, cokla * s, "pj-s")
        + kota(0, radna, `radna ploča na ${radna} mm`, "pj-tm") + D(32, 32 + k, 304) + T(40 + k, 309, `dubina korpusa ${korpus} mm`, "start") + L(24 + k, y(cokla / 2), x + 140, y(cokla / 2) - 4, "pj-kota pj-tanko") + T(x + 146, y(cokla / 2) - 1, `cokla ${cokla} mm`, "start", "pj-ts")
        + (bezVisecih ? "" : R(32, y(vrh), g, (vrh - dno) * s, "pj-k") + R(33 + g, y(vrh), 4, (vrh - dno) * s, "pj-f") + kota(radna, dno, `pločice, razmak ${razmak} mm`, "pj-tl") + kota(dno, vrh, doPl ? "viseći do plafona" : `viseći ${viseci} mm`, "pj-tm") + T(32 + g / 2, (y(vrh) + y(dno)) / 2 + 4, String(visecaDub)))
        + (boks ? R(42, y(zB + boks), 82, boks * s, "pj-k") + R(125, y(zB + boks), 4, boks * s, "pj-f") + R(32, y(zB), 97, 18 * s, "pj-m") + kota(zB, zB + boks, `boks ${boks} mm (ostatak)`, "pj-tm") : "") + (plafon ? T(436, 38, `plafon ${plafon} mm`, "end") : T(436, 38, "plafon", "end"))); };
