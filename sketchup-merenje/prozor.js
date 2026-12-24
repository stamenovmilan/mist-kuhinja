// Prozor dodatka MIST Merenje u SketchUp-u: isti ekrani kao u aplikaciji (merac.js). Ovde je samo veza sa SketchUp-om (main.rb).
import { pokreniMerac } from "./merac.js";
import { crtajZidMerenja } from "./merenje-prikaz.js";

const SU = window.sketchup || null, $ = s => document.querySelector(s);
const h = (tag, attrs = {}, ...deca) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v === true) e.setAttribute(k, ""); else if (v !== false && v != null) e.setAttribute(k, v); }
    deca.flat().forEach(d => d != null && e.append(d instanceof Node ? d : document.createTextNode(d)));
    return e;
};
let pt; const poruka = t => { const p = $("#poruka"); p.textContent = t; p.hidden = false; clearTimeout(pt); pt = setTimeout(() => { p.hidden = true; }, 4200); };

let m = null, bilo = null, slikeB = {}, nacrtano = false, slusalac = null, laserIma = false, red = Promise.resolve();
const VEZA = { pod: null, cuvajP: j => { VEZA.pod = j; if (SU) SU.podesavanja(j); } };
window.MIST_VEZA = VEZA;
const motorHtml = "<script>window.MIST_MOTOR=parent.MIST_VEZA</" + "script>" + window.MIST_MOTOR_HTML;

function sacuvaj(s, slike) {
    if (s !== bilo) { bilo = s; nacrtano = false; if (SU) SU.sacuvaj(s); }
    if (SU) for (const w of new Set([...Object.keys(slikeB), ...Object.keys(slike)])) if (slikeB[w] !== slike[w]) SU.foto(w, slike[w] || "");
    slikeB = { ...slike };
}
async function kreni(stanje, slike) {
    if (m) { m.zatvori(); m = null; }
    MIST._ = null; document.querySelectorAll("iframe").forEach(f => f.remove());
    const telo = $("#telo"); bilo = stanje; nacrtano = false;
    m = await pokreniMerac({ h, poruka, telo, stanje, slike: { ...slike }, motorHtml, crtezZida: (z, k, o) => h("div", { class: "crtez" }, crtajZidMerenja(z, k, o)),
        naMeru: fn => { const pre = slusalac; slusalac = fn; return pre; },
        laser: { ima: laserIma, povezan: () => laserIma, tekst: "📡 Pritisnite dugme na Bosch laseru, mera se sama upiše." },
        vrh: (t, deo, ima) => { $("#broj").textContent = t; $("#crta").style.width = deo * 100 + "%"; $("#nazad").disabled = !ima; },
        cuvaj: sacuvaj,
        sacuvajFajl: (t, ime) => SU ? SU.izvoz(ime.replace(/[^0-9A-Za-zčćžšđČĆŽŠĐ ._-]/g, "") + ".json", t) : poruka("Čuvanje radi u SketchUp-u."),
        jos: [["▦ Sve mere na jednom ekranu", () => { if (m) m.zatvori(); if (SU) SU.prikaz("detaljno"); }]],
        krajDugme: "✓ Nacrtaj u SketchUp-u",
        krajUput: () => nacrtano ? ["✓ Prostor je nacrtan u modelu", "Vratite se u prozor MiSt i dodirnite „⬇ Uzmi merenje iz SketchUp-a“ (ili „⬇ Novije iz SketchUp-a“). Ako nešto izmenite ovde, nacrtajte ponovo."] : ["✓ Prostor je izmeren", "Proverite crteže, pa dodirnite „Nacrtaj u SketchUp-u“. Za izmenu dodirnite zid ili nešto na njemu."],
        gotovo: async () => {                                          // zapis je već objavljen (revizija): u model idu mere, pa crtež
            const M = m.M, prostor = M.prostor(); sacuvaj(JSON.stringify(M.S()), M.slike());
            if (!SU) { poruka("Crtanje radi u SketchUp-u."); return false; }
            SU.nacrtaj(JSON.stringify({ crtez: M.crtez(), prostor: JSON.stringify(prostor) })); poruka("Crtam prostor…"); return false;
        } });
    MIST._ = { S: () => m.M.S(), sad: () => m.sad() };
}
const uRed = f => { red = red.then(f).catch(e => { console.error(e); poruka("Merenje nije učitano: " + e.message); }); return red; };
// imena koja zovu main.rb i dodatak MiSt Nameštaj (MIST._ = strana je spremna)
const MIST = window.MIST = {
    _: null,
    ucitaj: (mere, slike, pod, laser) => uRed(() => { VEZA.pod = pod || null; laserIma = !!laser; slikeB = { ...(slike || {}) }; return kreni(mere || null, slikeB); }),
    uvezi: j => uRed(async () => {
        const q = typeof j === "string" ? JSON.parse(j) : j, z = q && (q.merenje || q);
        if (!z || z.format !== "mist-prostor" || !z.zidovi || !z.zidovi.A || !z.zidovi.A.sirina || !Array.isArray(z.elementi)) throw new Error("ovo nije fajl merenja");
        const sl = {}; for (const [w, s] of Object.entries(q.slike || {})) if (/^[A-Z1-9]$/.test(w) && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s || "")) sl[w] = s;
        await kreni(JSON.stringify(z), sl); sacuvaj(JSON.stringify(m.M.S()), sl); m.osvezi();
    }),
    laser: v => { const mm = parseFloat(String(v).replace(",", ".")); if (slusalac && mm > 0) slusalac(mm); },
    javi: poruka,
    nacrtano: () => { nacrtano = true; poruka("✓ Prostor je nacrtan u modelu."); if (m && m.sad() === "pregled") { m.osvezi(); $("#telo").scrollTop = 0; } },
};
$("#nazad").addEventListener("click", () => m && m.nazad());
if (SU && SU.spreman) SU.spreman(); else MIST.ucitaj(null, {}, null, false);
