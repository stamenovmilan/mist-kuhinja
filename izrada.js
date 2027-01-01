// Podešavanja izrade: način sklapanja korpusa i fioka i svi zazori (majstor ih menja sam: zupčanik → Podešavanja izrade).
// Čuvaju se u podešavanjima telefona (p.izrada, mere u mm) i važe za sve projekte: kuhinju (obračun, model, krojna lista) i garderober.
import { postaviPravilaObracuna } from "./obracun.js";
import { postaviPravilaModela } from "./model3d.js";
import { G } from "./garderober.js";
import { postaviPravilaPlana } from "./plan.js";
import { postaviHvat } from "./hvat.js";
import { postaviKant } from "./kant.js";
import { postaviSpoj } from "./okov.js";

export const NACINI_IZRADE = [
    { kljuc: "korpus", naziv: "Korpus (donji, visoki, garderober)", izbor: [["naPodnici", "Bočne stoje na podnici (podnica cele širine)"], ["saStrane", "Bočne sa strane podnice (bočne cele visine)"]] },
    { kljuc: "spoj", naziv: "Sistem sklapanja korpusa", izbor: [["vijak", "Vijak za drvo 4×50"], ["konfirmat", "Konfirmat 7×50"], ["ekscentar", "Ekscentar 15 mm sa tiplama"]] },
    { kljuc: "fioka", naziv: "Kutija fioke", izbor: [["prednjaCela", "Prednja i zadnja celom širinom, bočne između"], ["bocneCele", "Bočne celom dubinom, prednja i zadnja između"]] },
    { kljuc: "dnoFioke", naziv: "Dno fioke (lesonit)", izbor: [["odozdo", "Kuca se odozdo"], ["utor", "U utor urezan u stranice"]] }
];
// [ključ, naziv, podrazumevano mm, grupa]
export const ZAZORI_IZRADE = [
    ["fuga", "Fuga između frontova (vrata, fioke)", 3, "Kuhinja"],
    ["rasponka", "Širina rasponke", 100, "Kuhinja"],
    ["policaUza", "Polica uža od raspona između stranica", 1, "Kuhinja"],
    ["policaKraca", "Polica kraća od dubine korpusa", 10, "Kuhinja"],
    ["klizacZazor", "Kutija fioke uža od unutrašnjosti (klizači, ukupno)", 26, "Kuhinja"],
    ["fiokaNiza", "Stranica fioke niža od fronta", 50, "Kuhinja i garderober"],
    ["lesonitManji", "Lesonit (leđa, dno odozdo) manji u krug", 2, "Kuhinja i garderober"],
    ["lesonit", "Debljina lesonita", 3, "Kuhinja"],
    ["slepiZazor", "Slepi ugao: vrata uža / slepi front širi", 50, "Kuhinja"],
    ["maskaDubina", "Bočna deko maska: dubina (donje, visoke, frižider)", 600, "Deko maske i deko lajsne (kuhinja)"],
    ["lajsnaSirina", "Deko lajsna na visećim: širina", 100, "Deko maske i deko lajsne (kuhinja)"],
    ["lajsnaKomad", "Deko lajsna: najduži komad", 2700, "Deko maske i deko lajsne (kuhinja)"],
    ["glodalo", "Prečnik glodala na CNC-u (usek za stub aspiratora)", 12, "Deko maske i deko lajsne (kuhinja)"],
    ["maskaAspirator", "Deko maska ispod aspiratora: visina", 40, "Deko maske i deko lajsne (kuhinja)"],
    ["zidRazmak", "Od zida do prvog korpusa / deko maske", 7, "Razmaci od zida, plafona i prozora (kuhinja)"],
    ["plafonRazmak", "Od plafona do gornje deko lajsne (montaža)", 10, "Razmaci od zida, plafona i prozora (kuhinja)"],
    ["prozorRazmak", "Prozor: bočno", 20, "Zazor oko otvora (kuhinja)", { min: 0, max: 300 }],
    ["prozorGore", "Prozor: iznad", 20, "Zazor oko otvora (kuhinja)", { min: 0, max: 300 }],
    ["prozorDole", "Prozor: ispod", 0, "Zazor oko otvora (kuhinja)", { min: 0, max: 300 }],
    ["vrataBok", "Vrata: bočno", 10, "Zazor oko otvora (kuhinja)", { min: 0, max: 300 }],
    ["vrataGore", "Vrata: iznad", 20, "Zazor oko otvora (kuhinja)", { min: 0, max: 300 }],
    ["stubRazmak", "Korpus od stuba u zidu", 10, "Razmaci od zida, plafona i prozora (kuhinja)"],
    ["ugaoRazmak", "Deko maska u uglu (razmak do slepog ugla)", 50, "Razmaci od zida, plafona i prozora (kuhinja)"],
    ["boksOdZida", "Boksevi odmaknuti od zida", 50, "Razmaci od zida, plafona i prozora (kuhinja)"],
    ["utorDub", "Utor za dno fioke: dubina", 8, "Utor (dno fioke u utoru)"],
    ["utorOd", "Utor: od donje ivice stranice", 10, "Utor (dno fioke u utoru)"],
    ["utorZazor", "Lesonit manji od dna utora", 1, "Utor (dno fioke u utoru)"],
    ["profilL", "Visina L profila", 57, "Gola sistem sa U i L lajsnama"],
    ["profilU", "Visina U profila", 74, "Gola sistem sa U i L lajsnama"],
    ["profilDubina", "Dubina useka za profil", 26, "Gola sistem sa U i L lajsnama"],
    ["profilSipka", "Najduži komad L profila (šipka 4 m)", 4000, "Gola sistem sa U i L lajsnama"],
    ["golaZazor", "Kanal za prste iznad fronta (gola i gerovana vrata)", 30, "Gola sistem sa deko lajsnama"],
    ["golaVisina", "Visina useka i zadnje deko lajsne (i gerovana vrata)", 50, "Gola sistem sa deko lajsnama"],
    ["visecaIspod", "Viseća vrata ispod dna korpusa (gola i gerovana vrata)", 10, "Gola sistem sa deko lajsnama"],
    ["zazorVrata", "Zazor vrata u krug", 2, "Garderober"],
    ["sarka", "Zazor šarke (vrata ispred korpusa)", 2, "Garderober"],
    ["preklop", "Preklop kliznih krila", 25, "Garderober"],
    ["mehanizam", "Prostor za klizni mehanizam", 80, "Garderober"],
    ["kliznoPlice", "Mešana vrata: klizni korpus plići za", 60, "Garderober"],
    ["policaUvucena", "Polica uvučena od prednje ivice", 10, "Garderober"],
    ["coklaUvucena", "Cokla uvučena od prednje ivice korpusa", 30, "Garderober"],
    ["fiokaZazor", "Front fioke u fiokaru: zazor", 2, "Garderober"],
    ["bocnaLajsna", "Bočna deko maska uz zid: širina spreda", 150, "Garderober"],
    ["zazorZid", "Od zida do bočne deko maske", 7, "Garderober"]
];
export const IZRADA_PODRAZUMEVANO = { crevoAsp: "deko", korpus: "naPodnici", spoj: "vijak", fioka: "prednjaCela", dnoFioke: "odozdo", ...Object.fromEntries(ZAZORI_IZRADE.map(([k, , v]) => [k, v])) };
// ranije je jedna mera važila za prozor bočno i iznad, a vrata su pratila razmak od stuba: dok se nove mere ne upišu, važi ta stara (1.1.2027.)
export const punaIzrada = iz => { const q = iz || {}; return { ...IZRADA_PODRAZUMEVANO, ...(q.prozorRazmak != null ? { prozorGore: q.prozorRazmak } : {}), ...(q.stubRazmak != null ? { vrataBok: q.stubRazmak } : {}), ...q }; };
const G0 = { ...G };
const GARD = ["zazorVrata", "sarka", "preklop", "mehanizam", "kliznoPlice", "policaUvucena", "coklaUvucena", "fiokaZazor", "zazorZid", "bocnaLajsna"];

// mm iz podešavanja → cm u pravila (obračun, model, garderober)
export function primeniIzradu(izrada = {}) {
    const p = punaIzrada(izrada), cm = k => { const v = Number(p[k]); return Number.isFinite(v) && v >= 0 ? v / 10 : IZRADA_PODRAZUMEVANO[k] / 10; };
    const z = Object.fromEntries(ZAZORI_IZRADE.map(([k]) => [k, cm(k)]));
    postaviPravilaObracuna({ ...z, korpus: p.korpus, fioka: p.fioka, dnoFioke: p.dnoFioke });
    postaviPravilaModela(z);
    postaviPravilaPlana({ ...z, crevoAsp: p.crevoAsp });
    postaviHvat(z);
    postaviKant(p.kant); postaviSpoj(p.spoj);
    for (const k of GARD) G[k] = Number.isFinite(z[k]) ? z[k] : G0[k];
    return p;
}
