// 🚰 Sudopere za izbor (korisnik 30.12.): modeli, spoljne mere i boje viđeni u ponudi prodavnica 30.12.2026. (eponuda.com, nabava.net, blanco.co.uk, franke.com).
// Raspored korita je crtež po tipu, pa se otvor uvek seče po šablonu proizvođača. Cena se ne menja sama, upisuje se u Cenovniku.
// w × d: spoljna mera u mm; k: korita [od, do] u mm od leve ivice kad je oceđivač desno; fi: okrugla; pod: podgradna; el: najuži korpus iz podataka proizvođača (mm)
export const BOJE_SUDOPERA = { inox: ["inox", "#c9cdd0"], bela: ["bela", "#efeeea"], bez: ["bež", "#d9c9ab"], sampanj: ["šampanj", "#c4ae8c"], siva: ["siva", "#8b8d8c"], grafit: ["grafit", "#4a4d50"], antracit: ["antracit", "#383b3e"], crna: ["crna", "#1b1c1e"], zlatna: ["zlatna", "#c9a14a"] };
export const SUDOPERE = [
    { id: "met-luna-1d", m: "Metalac", n: "Luna 1D", w: 860, d: 435, k: [[40, 460]], boje: ["inox"] },
    { id: "met-luna-15d", m: "Metalac", n: "Luna 1.5D", w: 860, d: 435, k: [[30, 370], [395, 555]], boje: ["inox"] },
    { id: "met-luna-2d", m: "Metalac", n: "Luna 2D", w: 860, d: 435, k: [[40, 415], [445, 820]], boje: ["inox"] },
    { id: "met-flex-2d", m: "Metalac", n: "Luna Flex 2D", w: 770, d: 435, k: [[30, 372], [398, 740]], boje: ["inox"] },
    { id: "met-venera-c480", m: "Metalac", n: "Venera C480, okrugla", w: 480, d: 480, fi: true, k: [[40, 440]], boje: ["inox"] },
    { id: "xg-quadro-40", m: "Metalac X Granit", n: "Quadro 40", w: 400, d: 500, k: [[35, 365]], boje: ["grafit"] },
    { id: "xg-quadro-60", m: "Metalac X Granit", n: "Quadro 60", w: 600, d: 500, k: [[45, 555]], boje: ["bez", "sampanj", "crna"] },
    { id: "xg-venera-m", m: "Metalac X Granit", n: "Venera M", w: 620, d: 500, k: [[40, 420]], boje: ["sampanj"] },
    { id: "xg-atos-plus", m: "Metalac X Granit", n: "Atos Plus 1D", w: 780, d: 500, k: [[40, 460]], boje: ["bela", "bez", "sampanj", "grafit"] },
    { id: "xg-quadro-plus-2d", m: "Metalac X Granit", n: "Quadro Plus 2D", w: 780, d: 500, k: [[40, 375], [405, 740]], boje: ["bela"] },
    { id: "xg-atos-mega", m: "Metalac X Granit", n: "Atos Mega 1D", w: 860, d: 500, k: [[40, 500]], boje: ["bela", "bez", "sampanj", "grafit", "crna"] },
    { id: "blanco-zia-45s", m: "Blanco", n: "ZIA 45 S", w: 780, d: 500, k: [[45, 395]], el: 450, boje: ["bela", "siva", "antracit", "crna"] },
    { id: "blanco-subline-500", m: "Blanco", n: "Subline 500-U", w: 530, d: 460, pod: true, k: [[15, 515]], el: 600, boje: ["bela", "siva", "antracit", "crna"] },
    { id: "alveus-atrox-30", m: "Alveus", n: "Atrox 30", w: 590, d: 500, k: [[40, 550]], boje: ["crna", "siva"] },
    { id: "alveus-atrox-40", m: "Alveus", n: "Atrox 40", w: 790, d: 500, k: [[40, 440]], boje: ["crna", "siva"] },
    { id: "alveus-form-30", m: "Alveus", n: "Monarch Form 30, okrugla", w: 510, d: 510, fi: true, k: [[45, 465]], boje: ["zlatna"] },
    { id: "franke-mrg-611", m: "Franke", n: "Maris MRG 611", w: 970, d: 500, k: [[45, 525]], el: 600, boje: ["crna"] }
];
export const sudoperaPo = q => SUDOPERE.find(s => s.id === (q || {}).id) || null;
const jednaOd = s => s.k.length === 1, okrece = s => !s.fi && (s.k[0][0] + s.k[s.k.length - 1][1]) / 2 !== s.w / 2;
export const mozeOkrenuta = okrece;   // ima oceđivač ili nejednaka korita, pa može levo ili desno
export const bojaSudopere = q => { const s = sudoperaPo(q); if (!s) return null; const b = s.boje.includes(q.boja) ? q.boja : s.boje[0]; return [b, ...BOJE_SUDOPERA[b]]; };
export const imeSudopere = q => { const s = sudoperaPo(q); return s ? `${s.m} ${s.n}` : ""; };
export const materijalSudopere = s => s.boje.includes("inox") ? "inox" : s.boje.includes("zlatna") ? "inox u boji" : "granit";
export const mereSudopere = s => s.fi ? `Ø${s.w} mm` : `${s.w} × ${s.d} mm`;
export const opisSudopere = s => `${mereSudopere(s)} · ${materijalSudopere(s)} · ${jednaOd(s) ? "jedno korito" : s.k[0][1] - s.k[0][0] > (s.k[1][1] - s.k[1][0]) * 1.5 ? "jedno i po korito" : "dva korita"}${s.pod ? " · podgradna" : okrece(s) && jednaOd(s) ? " · sa oceđivačem" : ""}`;
export const tekstSudopere = q => { const s = sudoperaPo(q); return s ? `${imeSudopere(q)}, ${bojaSudopere(q)[1]}, ${mereSudopere(s)}` : ""; };
// korita u cm od leve ivice, prema strani na kojoj je oceđivač (okr „L“ = oceđivač levo)
export const koritaSudopere = q => { const s = sudoperaPo(q); if (!s) return []; const l = s.k.map(([a, b]) => [a / 10, b / 10]); return q.okr === "L" && okrece(s) ? l.map(([a, b]) => [s.w / 10 - b, s.w / 10 - a]).reverse() : l; };
// crtež odozgo
export function slikaSudopere(q) {
    const s = sudoperaPo(q); if (!s) return ""; const [b, , f] = bojaSudopere(q), tamna = ["grafit", "antracit", "crna"].includes(b), lin = tamna ? "#8a8e92" : "#6d7175", W = s.w / 10, D = s.d / 10, k = koritaSudopere(q), x0 = 50 - W / 2, y0 = 29 - D / 2, dno = tamna ? "#0f1011" : "#00000026";
    let o = `<rect width="100" height="58" fill="#cdbb9b"/>`;
    if (s.fi) o += `<circle cx="50" cy="29" r="${W / 2}" fill="${f}" stroke="${lin}" stroke-width=".7"/><circle cx="50" cy="29" r="${(k[0][1] - k[0][0]) / 2}" fill="${dno}" stroke="${lin}" stroke-width=".5"/><circle cx="50" cy="29" r="3.6" fill="${f}" stroke="${lin}" stroke-width=".6"/>`;
    else { o += `<rect x="${x0}" y="${y0}" width="${W}" height="${D}" rx="2" fill="${f}" stroke="${lin}" stroke-width=".7" ${s.pod ? 'stroke-dasharray="2 1.4"' : ""}/>`;
        for (const [a, z] of k) o += `<rect x="${x0 + a}" y="${y0 + (s.pod ? 1.5 : 7)}" width="${z - a}" height="${D - (s.pod ? 3 : 11)}" rx="2" fill="${dno}" stroke="${lin}" stroke-width=".6"/><circle cx="${x0 + (a + z) / 2}" cy="${y0 + D / 2 + 2}" r="3.4" fill="${f}" stroke="${lin}" stroke-width=".6"/>`;
        for (const [a, z] of [[2, k[0][0] - 3], [k[k.length - 1][1] + 3, W - 2]]) for (let x = a + 2; z - a > 12 && x < z; x += 4) o += `<path d="M${x0 + x} ${y0 + 9}V${y0 + D - 6}" stroke="${lin}" stroke-width=".6"/>`; }
    const c = x0 + (k[0][0] + k[0][1]) / 2; o += `<path d="M${c} ${Math.max(2, y0 + 3)}v9" stroke="#f3f4f5" stroke-width="2.6" stroke-linecap="round"/><path d="M${c} ${Math.max(2, y0 + 3)}v9" stroke="#5e6367" stroke-width="1.4" stroke-linecap="round"/>`;
    return `<svg viewBox="0 0 100 58" class="slika-rucice" aria-hidden="true">${o}</svg>`;
}
