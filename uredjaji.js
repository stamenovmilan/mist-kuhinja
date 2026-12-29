// Uređaji za ugradnju (korisnik 29.12.): šifra → proveren katalog (podaci/uredjaji.json) → internet (samo sa Google ključem, označeno kao neprovereno) → ručno iz uputstva.
// Mere niše se porede sa korpusom u projektu i na dugme upisuju. Sve mere ovde su u mm: s širina [od, do], v visina [od, do], d dubina [najmanje, najviše ili null].
let KATALOG = null;
export const ucitajUredjaje = async () => KATALOG || (KATALOG = (await (await fetch("podaci/uredjaji.json", { cache: "no-cache" })).json()).uredjaji);
export const sredjenaSifra = s => String(s || "").toUpperCase().trim().replace(/(\w)[ _]\d{7,}$/, "$1").replace(/\/[A-Z0-9]{2,3}$/, "").replace(/[^A-Z0-9]/g, "");
export const izKataloga = (l, vrsta, sifra) => { const t = sredjenaSifra(sifra); return t ? l.find(u => u.vrsta === vrsta && sredjenaSifra(u.sifra) === t) || null : null; };
const cm = v => v > 0 ? v / 10 : null;
// zapis u projektu: stara polja u cm ostaju (štampa), uz njih opseg niše u mm
// samostojeći frižider („frizSam“): nema nišu, porede se njegove tačne mere (mesto oko njega aplikacija dodaje sama)
const tacno = m => ({ s: m[0] > 0 ? [m[0], m[0]] : null, v: m[1] > 0 ? [m[1], m[1]] : null, d: m[2] > 0 ? [m[2], m[2]] : null });
export const zaProjekat = (u0, sifra) => { const u = u0.nisa ? u0 : { ...u0, nisa: u0.vrsta === "frizSam" ? tacno(u0.mere) : { s: null, v: null, d: null } }; return { sifra, vrsta: u.vrsta, proizvodjac: u.proizvodjac || "", naziv: u.naziv || "", ugradni: u.vrsta !== "frizSam", sirinaCm: cm(u.mere && u.mere[0]), visinaCm: cm(u.mere && u.mere[1]), dubinaCm: cm(u.mere && u.mere[2]),
    nisaSirinaCm: cm(u.nisa.s && (u.nisa.s[1] ?? u.nisa.s[0])), nisaVisinaCm: cm(u.nisa.v && u.nisa.v[1]), nisaDubinaCm: cm(u.nisa.d && u.nisa.d[0]), nisaMm: u.nisa, brojRingli: u.ringle ?? null, indukciona: u.indukciona ?? null, brojVrata: u.vrata ?? null, sigurno: u.sigurno, napomena: u.napomena || "", izvor: u.izvor || "" }; };
const par = (a, b) => a > 0 ? [Math.round(a * 10), Math.round((b > 0 ? b : a) * 10)] : null;
// odgovor sa interneta (cm) → isti oblik; nikad nije „provereno“
export const saInterneta = (u, vrsta) => vrsta === "frizSam" ? { ...u, vrsta, nisa: tacno([u.sirinaCm, u.visinaCm, u.dubinaCm].map(v => v > 0 ? Math.round(v * 10) : null)), mere: [u.sirinaCm, u.visinaCm, u.dubinaCm].map(v => v > 0 ? Math.round(v * 10) : null), ringle: null, vrata: null, sigurno: "internet", napomena: "" } : ({ ...u, vrsta, mere: [u.sirinaCm, u.visinaCm, u.dubinaCm].map(v => v > 0 ? Math.round(v * 10) : null), nisa: { s: par(u.nisaSirinaCm, u.nisaSirinaDoCm), v: par(u.nisaVisinaCm, u.nisaVisinaDoCm), d: u.nisaDubinaCm > 0 ? [Math.round(u.nisaDubinaCm * 10), null] : null }, ringle: u.brojRingli, vrata: [1, 2].includes(u.brojVrata) ? u.brojVrata : null, sigurno: "internet", napomena: "" });
export const OPIS_SIGURNO = { proizvodjac: ["✓ iz kataloga", "mere proizvođača"], prodavnica: ["✓ iz kataloga", "mere iz prodavnice, uputstvo nije viđeno"], srodan: ["✓ iz kataloga", "mere srodnog modela, uporedite sa uputstvom"], internet: ["⚠ sa interneta", "neprovereno, uporedite sa uputstvom"], rucno: ["✎ upisano ručno", "iz uputstva"] };
export const opsegTekst = o => !o ? "–" : o[1] == null ? `najmanje ${o[0]}` : o[0] === o[1] ? `${o[0]}` : `${o[0]}–${o[1]}`;
const uOpseg = (v, o) => Math.min(o[1] ?? Infinity, Math.max(o[0], v));
// poređenje: sada = { s, v, d, vrata } u mm; vraća redove i nove vrednosti samo za ono što ne odgovara
export function uporedi(u, sada) {
    const n = u.nisaMm || {}, redovi = [], nove = {};
    for (const [k, ime] of [["s", "širina"], ["v", "visina"], ["d", "dubina"]]) { const o = n[k], v = Number(sada[k]); if (!o || !(v > 0)) continue; const cilj = uOpseg(v, o), ok = Math.abs(cilj - v) < 0.6; if (!ok) nove[k] = cilj;
        redovi.push({ k, ime, sada: Math.round(v), ok, tekst: ok ? "" : v > cilj ? `${Math.round(v - cilj)} mm previše` : `nedostaje ${Math.round(cilj - v)} mm` }); }
    if (u.brojVrata && sada.vrata) { const ok = u.brojVrata === sada.vrata; if (!ok) nove.vrata = u.brojVrata; redovi.push({ k: "vrata", ime: "vrata", sada: sada.vrata, ok, tekst: ok ? "" : `treba ${u.brojVrata}` }); }
    return { redovi, nove };
}
// projekat iz SketchUp-a: koji su ugradni uređaji nacrtani i kakva je stvarna niša frižidera (iz ploča modela, delovi su u cm)
const FRIZ = /^(visokar za fri[žz]ider|korpus ugradnog fri[žz]idera)/i;
export function izModela(delovi = []) {
    const ima = re => delovi.some(d => re.test(d.element || "")), mm = v => Math.round(v * 10), l = [];
    if (ima(FRIZ)) l.push(["frizider", "Frižider – ugradni"]);
    if (ima(/\brern/i)) l.push(["rerna", "Rerna – ugradna"]);
    if (ima(/mašina za sudove|masina za sudove/i)) l.push(["masina", "Mašina za sudove – ugradna"]);
    if (ima(/mikrotalas/i)) l.push(["mikrotalasna", "Mikrotalasna – ugradna"]);
    const f = delovi.filter(d => FRIZ.test(d.element || "")), imena = new Set(f.map(d => d.element)), st = f.find(d => /^(bočna )?stranica/i.test(d.naziv)), gore = f.find(d => /^(rasponka|vrh)/i.test(d.naziv)), pregrada = f.some(d => /^(polica|pregrada)/i.test(d.naziv));
    // više različitih korpusa frižidera ili pregrada u korpusu: visina niše i broj vrata nisu jednoznačni, pa se ne porede
    const jedno = imena.size === 1 && st && Number(st.kol) === 2;
    return { lista: l, friz: jedno ? { s: gore ? mm(gore.duzina) : 0, d: mm(st.sirina), ...(pregrada ? {} : { v: mm(st.duzina - gore?.debljina || 0), vrata: f.filter(d => /^vrata/i.test(d.naziv)).reduce((n, d) => n + (Number(d.kol) || 1), 0) }) } : null };
}
