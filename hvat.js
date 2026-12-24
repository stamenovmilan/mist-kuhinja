// Sistemi otvaranja frontova („Ručice“, definisao korisnik 24.12.2026.): ručica, push i gola sistem sa deko lajsnama.
// Mere u cm. Sistem se upisuje na elemente plana (e.hvat, e.hvatG, e.hvatPush), pa obračun, model, krojna lista i nacrti čitaju isto.
//
// Gola sa deko lajsnama (imitacija gole):
// – donji korpusi: u stranicu se useca 50 (visina) × 36 (dubina); pozadi stoji lajsna 18 × 50, ispred nje na dnu 18 × 18 (zašrafljena);
// – u krojnu listu ide JEDAN komad 72 mm (50 + 4 testera + 18) sa ABS-om na obe duže strane, pa se raseca;
// – front je spušten 30 mm; između fioka ista lajsna, jedna za dve fioke (prva se hvata odozgo, 2. odozdo, 3. odozgo);
// – fioka ispod rerne: standardna, donja ivica 5 mm ravno pa 45° (traka na oba dela); viseća vrata 10 mm ispod korpusa; boksevi, visoki i stub: push.
import { RAZMAK_UGLA } from "./plan.js";
export const HVAT = { zazor: 3, visina: 5, prednja: 1.8, visecaIspod: 1, testera: 0.4, kosinaRavno: 0.5 };
// pravi gola profili (mere korisnika 24.12.2026.): L ispod radne ploče 57 mm, U između fioka 74 mm, dubina useka 26 mm
export const GOLA_PROFIL = { L: 5.7, U: 7.4, dubina: 2.6 };
const D = 1.8;
export const OTVARANJA = [["rucica", "Ručica"], ["push", "Push sistem"], ["golaDeko", "Gola sa deko lajsnama"]];
export const LAJSNA_TOP = "gola lajsna gornja", LAJSNA_FIOKE = "gola lajsna između fioka";
export function postaviHvat(p = {}) { const br = (v, d) => (Number(v) > 0 ? Number(v) : d);
    HVAT.zazor = br(p.golaZazor, 3); HVAT.visina = br(p.golaVisina, 5); HVAT.visecaIspod = br(p.visecaIspod, 1); }
export const dubinaUseka = () => D + HVAT.prednja;                      // 36 mm
export const sirinaKomada = () => HVAT.visina + HVAT.testera + HVAT.prednja;   // 72 mm

const GOLE = new Set(["golaDeko"]);
export const otvaranje = (o = {}) => o && o.rucice === false ? (GOLE.has(o.otvaranje) ? o.otvaranje : "push") : "rucica";
export const jeGola = o => GOLE.has(otvaranje(o));
export const postaviOtvaranje = (o, v) => { o.otvaranje = v; o.rucice = v === "rucica"; return o; };
// viša kuhinja: lajsna prelazi preko mašine / rerne, korpusi su viši za njenu visinu (izbor kupca)
export const povisenje = o => (jeGola(o) && o.lajsnaPreko === true ? HVAT.visina : 0);

// Upisuje sistem na elemente (posle rasporeda). e.hvat: front spušten, usek u stranici; e.hvat.top: iznad elementa ide lajsna
export function oznaciHvat(zidovi, o) {
    const gola = jeGola(o), preko = povisenje(o) > 0;
    for (const z of zidovi) {
        for (const e of [...z.donjiRed, ...z.gornjiRed]) { delete e.hvat; delete e.hvatG; delete e.hvatPush; delete e.nadRernom; }
        if (!gola) continue;
        const maskeDole = z.gornjiRed.filter(q => q.prozorDno || q.prednjaMaska);
        for (const e of z.donjiRed) {
            if (e.deko || e.samostojeca || (e.prazno && !e.maska)) continue;
            if (e.tip === "PLAKAR" || e.kolona || e.vertFioka) { e.hvatPush = true; continue; }
            if (e.rerna) { e.hvat = { rerna: true, top: preko }; if (preko) e.nadRernom = HVAT.visina; }
            else e.hvat = { top: !e.masina || preko };
        }
        for (const e of z.gornjiRed) {
            if (e.deko || e.otvoren || e.prazno) continue;
            const ispodMaska = maskeDole.some(m => m.x < e.x + e.sirina - 0.5 && m.x + m.sirina > e.x + 0.5);
            if (e.boks || e.vertFioka || e.aspirator || e.iznadFrizidera || e.bojler || ispodMaska) e.hvatPush = true;   // ispod je maska ili aspirator: vrata ne mogu da se spuste
            else e.hvatG = true;
        }
    }
}
export const nacinOkova = (e, rucice) => e.hvatPush ? "push" : e.hvat || e.hvatG ? "nista" : rucice ? "rucica" : "push";
// front donjeg elementa: koliko je spušten od vrha korpusa (30 mm), inače pola fuge
export const spustFronta = (e, fuga) => e.hvat && !e.hvat.rerna ? HVAT.zazor : fuga / 2;
export const ispodDna = e => (e.hvatG ? HVAT.visecaIspod : 0);
export const visinaVrata = (e, fuga) => e.visina - (e.hvat || e.hvatG ? spustFronta(e, fuga) + (e.hvatG ? -HVAT.visecaIspod : fuga / 2) : fuga);
// razmak iznad svake fioke, odozgo: 1. fioka ispod gornje lajsne; lajsna između fioka služi za dve (2. odozdo, 3. odozgo)
export function razmaciFioka(e, n, fuga) {
    const r = Array.from({ length: n }, (_, i) => (i ? fuga : fuga / 2));
    if (!e.hvat || e.hvat.rerna || !n) return r;
    r[0] = HVAT.zazor;
    for (let i = 1; i < n; i++) if (i % 2 === 0 || i === n - 1) r[i] = HVAT.zazor;
    return r;
}
// vidljivi kanali na nacrtu: [{ od, do, lajsna }] od vrha korpusa (cm); lajsna = false kad je prekinuta (vidi se mašina)
export function kanali(e, visine, fuga) {
    if (!e.hvat) return [];
    if (e.hvat.rerna) return e.hvat.top ? [{ od: 0, do: HVAT.visina, lajsna: true }] : [];
    const k = [{ od: 0, do: HVAT.zazor, lajsna: e.hvat.top }];
    if (visine && visine.length) { let y = 0; razmaciFioka(e, visine.length, fuga).forEach((g, i) => { if (i && g === HVAT.zazor && g !== fuga) k.push({ od: y, do: y + g, lajsna: true }); y += g + visine[i]; }); }
    return k;
}
// useci u stranici donjeg korpusa: [{ od, do }] visine od VRHA korpusa (cm); dubina: dubinaUseka()
export function useciStranice(e, visine, fuga) {
    if (!e.hvat || e.masina || e.maska) return [];
    const u = e.hvat.top ? [{ od: 0, do: HVAT.visina, gornja: true }] : [];
    if (visine && visine.length) { let y = 0; razmaciFioka(e, visine.length, fuga).forEach((g, i) => { if (i && g === HVAT.zazor && g !== fuga) u.push({ od: y, do: y + HVAT.visina, fioka: i + 1 }); y += g + visine[i]; }); }
    return u;
}
// gornja lajsna po zidu, u celini preko više korpusa; duža od table se nastavlja na spoju dva korpusa. Vraća [[od, do]] po x
export function gornjeLajsne(z, najduza = 273) {
    const l = [], red = z.donjiRed || [];
    red.forEach((e, i) => {
        if (!e.hvat || !e.hvat.top) return;
        const p = l[l.length - 1], a = e.x, b = e.x + e.sirina;
        if (p && p.i === i - 1 && Math.abs(p.b - a) < 0.5 && b - p.a <= najduza) { p.b = b; p.i = i; } else l.push({ a, b, i });
    });
    // u uglu: preko maske razmaka, do linije korpusa susednog zida
    if (l.length && (z.pocetak || 0) > 0 && Math.abs(l[0].a - z.pocetak) < 0.5) l[0].a -= RAZMAK_UGLA;
    const k = l[l.length - 1]; if (k && (z.krajUgla || 0) > 0 && Math.abs(k.b - (z.duzina - z.krajUgla)) < 0.5) k.b += RAZMAK_UGLA;
    return l.map(q => [q.a, q.b]);
}
// frontovi fioka iz jednog parčeta (drvo): visina celog komada = zbir + testera; opis rasecanja ide u krojnu listu
export const komadFronta = visine => visine.reduce((s, h) => s + h, 0) + HVAT.testera * (visine.length - 1);
