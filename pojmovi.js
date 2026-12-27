// Crteži koji objašnjavaju pojmove u podešavanjima (korisnik 27.12.: „mora da se obrazloži bolje“): deko maska i lajsna, slepi ugao, uvučena polica.
const T = (x, y, t, a = "middle", k = "") => `<text x="${x}" y="${y}" text-anchor="${a}" class="${k}">${t}</text>`, R = (x, y, w, h, k) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${k}"/>`, L = (a, b, c, d, k = "pj-kota") => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" class="${k}"/>`;
const okvir = (w, h, naziv, s) => `<svg viewBox="0 0 ${w} ${h}" class="pojam" role="img" aria-label="${naziv}">${s}</svg>`;
// kuhinja spreda: žuto = deko maska (uspravna, sa strane), plavo = deko lajsna (položena, na vrhu visećih)
export const crtezMaskeLajsne = () => okvir(360, 214, "Deko maska je sa strane, deko lajsna je na vrhu visećih",
    R(60, 44, 80, 62, "pj-k") + R(140, 44, 80, 62, "pj-k") + R(60, 134, 80, 58, "pj-k") + R(140, 134, 80, 58, "pj-k") + R(50, 128, 180, 6, "pj-r")
    + R(52, 36, 176, 7, "pj-l") + R(52, 44, 7, 62, "pj-m") + R(221, 44, 7, 62, "pj-m") + R(52, 134, 7, 58, "pj-m") + R(221, 134, 7, 58, "pj-m")
    + T(140, 20, "deko lajsna: na vrhu visećih", "middle", "pj-tl") + L(140, 24, 140, 35)
    + L(230, 75, 252, 100) + L(230, 163, 252, 112) + T(256, 104, "deko maska:", "start", "pj-tm") + T(256, 120, "zatvara bok", "start", "pj-tm") + T(100, 80, "viseći") + T(100, 168, "donji"));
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
// polica sa strane: uvučena od prednje ivice korpusa
export const crtezPolice = mm => okvir(300, 130, `Polica uvučena ${mm} mm`, R(20, 12, 190, 8, "pj-k") + R(20, 104, 190, 8, "pj-k") + R(20, 12, 5, 100, "pj-z") + R(213, 12, 7, 100, "pj-f") + R(26, 56, 170, 7, "pj-m") + L(196, 40, 196, 74) + L(210, 40, 210, 74) + L(196, 44, 210, 44) + L(210, 44, 232, 44) + T(236, 48, `${mm} mm`, "start", "pj-tm") + T(110, 50, "polica") + T(236, 100, "vrata", "start"));
