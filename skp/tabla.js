// Iskorišćenost table (2800 × 2070 mm): delovi iz krojne liste se slažu na table, pa se zna tačan broj tabli i višak.
// Pravilo naplate (kao Wintable): za naplatu = sve table − korisni viškovi. Korisni višak: ostatak čija je strana preko širine table
// najmanje 100 cm i dužina najmanje 60 cm (⚙ Podešavanja); manji ostaci, okrajak i rez su nekorisni i naplaćuju se.
// Mere u cm (kao krojna lista). Rez testere 4 mm, okrajak 10 mm sa svake strane, smer dezena (grain) duž dužine table.
export let REZ = 0.4, OKRAJAK = 1.0;                                    // ⚙ Podešavanja → Sečenje ploča (traženo 23.12.)
export function postaviSecenje(testeraMm, krajcovanjeMm) { const v = (x, pod) => x !== null && x !== "" && Number(x) >= 0 ? Number(x) / 10 : pod; REZ = v(testeraMm ?? null, 0.4); OKRAJAK = v(krajcovanjeMm ?? null, 1); }
let MIN_VISAK = [60, 100];                                               // korisni višak: [dužina (duž table), širina (preko table)] u cm
export function postaviMinVisak(duz, sir) { if (duz > 0 && sir > 0) MIN_VISAK = [duz, sir]; }

const staje = (d, D, S) => d.duzina <= D && d.sirina <= S || !d.grain && d.sirina <= D && d.duzina <= S;
// deo na dva jednaka po dužoj meri (traženo 23.12.): na mestu spoja nema trake, ostale ivice zadržavaju svoje trake
export function prepolovi(r) {
    const duz = r.duzina >= r.sirina, m = duz ? "duzina" : "sirina", [prva, druga] = duz ? ["s1", "s2"] : ["d1", "d2"];
    return [druga, prva].map((spoj, i) => { const kant = { ...(r.kant || {}) }, ime = t => t ? `${t} – ${i + 1}. deo` : t; delete kant[spoj];
        const x = { ...r, [m]: r[m] / 2, kant, naziv: ime(r.naziv) }; if (r.kratko) x.kratko = ime(r.kratko); if (/ne staje na tablu/.test(r.napomena || "")) delete x.napomena; return x; });
}
// podela se pamti u projektu (ceneOpcije.podela) po materijalu, nazivu i meri dela – važi za obračun i sve krojne liste
// 24.12.2026. dekorativni delovi dobili su „deko“ u nazivu; ključevi zapamćenih izmena (trake, podela, obrisane ploče) ostaju po starom nazivu, da se ništa ne izgubi
export const stariNaziv = n => String(n || "").replace("bočna deko maska (uz zid)", "bočna deko lajsna").replace(/^(gola|gero) deko lajsna/i, "$1 lajsna").replace(/^deko maska(?=$| ispred stuba| bokseva| iza TV| \d)/, "maska")
    .replace(/^Deko maska(?= bokseva| \d)/, "Maska").replace("Završna deko maska", "Završna maska").replace(/^TV deko maska/, "TV maska").replace(/^Deko lajsne, deko maske/, "Lajsne, maske").replace("cokla i deko lajsne", "cokla i lajsne");
export const kljucPodele = r => [r.materijal, stariNaziv(r.naziv), Math.round(Math.max(r.duzina, r.sirina) * 10), Math.round(Math.min(r.duzina, r.sirina) * 10)].join("|");
// deo koji po godu ne staje na tablu (24.12.2026.): majstor bira okretanje (god ide drugim pravcem) ili podelu na dva. Odluka stoji uz podelu: { okret: true }.
// r.okrenutDeo = mere su već zamenjene (prva mera nije više u pravcu goda); r.odlukaGod = okretanje je izabrao majstor
const zameniMere = r => { const k = r.kant || {}, n = {}; for (const [a, b] of [["d1", "s1"], ["d2", "s2"], ["s1", "d1"], ["s2", "d2"]]) if (k[b]) n[a] = k[b]; return { ...r, duzina: r.sirina, sirina: r.duzina, kant: n }; };
const poGoduDeo = r => { if (!r.okrenutDeo) return r; const x = zameniMere(r); for (const q of ["okrenutDeo", "odlukaGod", "napomena"]) delete x[q]; return x; };
export const okreniDeo = r => ({ ...(r.okrenutDeo ? r : zameniMere(r)), okrenutDeo: true, odlukaGod: true, napomena: "god okrenut – izbor majstora" });
export const podeliRed = r => prepolovi(poGoduDeo(r));
// "ok" | "okret" (staje samo kad se god okrene) | "veliko" (ne staje nikako)
export function stanjeGoda(r, tabla) { if (r.odlukaGod) return stajeNaTablu(r.duzina, r.sirina, tabla, true) ? "ok" : "veliko"; const x = poGoduDeo(r);
    return stajeNaTablu(x.duzina, x.sirina, tabla, true) ? "ok" : stajeNaTablu(x.sirina, x.duzina, tabla, true) ? "okret" : "veliko"; }
export const primeniPodelu = (lista, podela) => podela && Object.keys(podela).length ? (lista || []).flatMap(r => { const z = podela[kljucPodele(r)]; return !z ? [r] : z.okret ? [r.odlukaGod ? r : okreniDeo(r)] : primeniPodelu(podeliRed(r), podela); }) : lista;

// slaganje u trake (giljotinski rez kao na formatizeru): traka preko cele dužine table, u traci kolone, u koloni delovi jedan iznad drugog
export function slozi(delovi, tabla = [280, 207], opc = {}) {
    const D = tabla[0] - 2 * OKRAJAK, S = tabla[1] - 2 * OKRAJAK;
    const komadi = [], nemaMesta = [];
    for (const d of delovi) for (let i = 0; i < (d.kom || 1); i++) {
        let a = d.duzina, b = d.sirina;                                  // a duž dužine table (smer dezena), b duž širine
        if (!d.grain && (b > a ? a <= S && b <= D : false)) [a, b] = [b, a];   // bez dezena: duža strana duž table
        if (!d.grain && a > D && a <= S && b <= D) [a, b] = [b, a];
        if (a > D || b > S) { nemaMesta.push(d);
            if (opc.uracunaj) { let l = [d]; for (let n = 0; n < 5 && l.some(x => !staje(x, D, S)); n++) l = l.flatMap(x => staje(x, D, S) ? [x] : prepolovi(x));   // u ceni je kao da je već podeljen na jednake delove (izbor majstora, 23.12.)
                for (const x of l) { let [p, q] = [x.duzina, x.sirina]; if (!x.grain && (p > D || q > S || q > p && p <= S && q <= D)) [p, q] = [q, p]; if (p <= D && q <= S) komadi.push({ a: p, b: q, okret: !x.grain, naziv: x.naziv, zamena: !!x.zamena, dodata: x.dodata }); } }
            continue; }
        komadi.push({ a, b, okret: !d.grain, naziv: d.naziv, zamena: !!d.zamena, dodata: d.dodata });
    }
    komadi.sort((x, y) => y.b - x.b || y.a - x.a);                       // najviši delovi prvi (traka dobija njihovu visinu)
    const pakuj = (red, najuze = false) => { const table = [];             // tabla: { trake: [{ y, visina, zauzeto, kolone: [{ x, sirina, slobodno }] }], visinaZauzeta, povrsina, delovi: [{ x, y, a, b }] }
    const stavi = k0 => {
        const ops = k0.okret && k0.a !== k0.b ? [k0, { a: k0.b, b: k0.a }].filter(o => o.a <= D && o.b <= S) : [k0];
        if (k0.obrni) ops.reverse();
        const probaj = fn => { for (const k of ops) if (fn(k)) return true; return false; };
        const deo = (t, x, y, k) => t.delovi.push({ x: x + OKRAJAK, y: y + OKRAJAK, a: k.a, b: k.b, naziv: k0.naziv, zamena: k0.zamena, ...(k0.dodata ? { dodata: k0.dodata } : {}) });   // položaj dela na tabli (za crtež rasporeda)
        const P1 = k => { for (const t of table) for (const tr of t.trake) { const c = tr.kolone.find(c => k.a <= c.sirina && k.b + REZ <= c.slobodno); if (c) { deo(t, c.x, tr.y + tr.visina - c.slobodno + REZ, k); c.slobodno -= k.b + REZ; t.povrsina += k.a * k.b; return true; } } return false; };
        const P2 = k => { if (najuze) { let n = null, nt; for (const t of table) for (const tr of t.trake) if (k.b <= tr.visina && tr.zauzeto + k.a <= D && (!n || tr.visina - k.b < n.visina - k.b - 1e-6)) { n = tr; nt = t; }   // u najužu traku u koju staje
                if (!n) return false; deo(nt, n.zauzeto, n.y, k); n.kolone.push({ x: n.zauzeto, sirina: k.a, slobodno: n.visina - k.b }); n.zauzeto += k.a + REZ; nt.povrsina += k.a * k.b; return true; }
            for (const t of table) for (const tr of t.trake) if (k.b <= tr.visina && tr.zauzeto + k.a <= D) { deo(t, tr.zauzeto, tr.y, k); tr.kolone.push({ x: tr.zauzeto, sirina: k.a, slobodno: tr.visina - k.b }); tr.zauzeto += k.a + REZ; t.povrsina += k.a * k.b; return true; } return false; };
        const P3 = k => { for (const t of table) if (t.visinaZauzeta + k.b <= S) { deo(t, 0, t.visinaZauzeta, k); t.trake.push({ y: t.visinaZauzeta, visina: k.b, zauzeto: k.a + REZ, kolone: [{ x: 0, sirina: k.a, slobodno: 0 }] }); t.visinaZauzeta += k.b + REZ; t.povrsina += k.a * k.b; return true; } return false; };
        if (probaj(P1) || probaj(P2) || probaj(P3)) return;
        const k = k0;                                                    // 1) iznad dela u koloni, 2) nova kolona u traci, 3) nova traka – inače nova tabla
        table.push({ trake: [{ y: 0, visina: k.b, zauzeto: k.a + REZ, kolone: [{ x: 0, sirina: k.a, slobodno: 0 }] }], visinaZauzeta: k.b + REZ, povrsina: k.a * k.b, delovi: [] });   // 4) nova tabla
        deo(table[table.length - 1], 0, 0, k);
    };
    red.forEach(stavi); return table; };
    let table = pakuj(komadi);
    const P = tabla[0] * tabla[1];
    // ostaci posle giljotinskog kroja: pojas ispod traka (cela dužina table), desno od svake trake, iznad delova u kolonama
    const ostaciOd = table => { const ostaci = []; table.forEach((t, ti) => {
        const dole = tabla[1] - OKRAJAK - t.visinaZauzeta; if (dole > 0.5) ostaci.push({ tabla: ti, a: tabla[0], b: dole, x: 0, y: t.visinaZauzeta + OKRAJAK });
        for (const tr of t.trake) {
            const desno = D - tr.zauzeto + OKRAJAK; if (desno > 0.5) ostaci.push({ tabla: ti, a: desno, b: tr.visina, x: tr.zauzeto + OKRAJAK, y: tr.y + OKRAJAK });
            for (const c of tr.kolone) if (c.slobodno > 0.5) ostaci.push({ tabla: ti, a: c.sirina, b: c.slobodno, x: c.x + OKRAJAK, y: tr.y + OKRAJAK + tr.visina - c.slobodno });
        }
    }); return ostaci; };
    const jeKoristan = o => o.a >= MIN_VISAK[0] && o.b >= MIN_VISAK[1], korM2 = l => l.filter(jeKoristan).reduce((s, o) => s + o.a * o.b, 0);
    const zavrsi = table => { const n = table.length, ostaci = ostaciOd(table);
    if (n && !opc.bezAlt) {                                              // poslednja tabla: vodoravni rez ide celom dužinom table (traženo 24.12.); poprečni kroj samo kad vodoravnim ne ostaje korisni višak
        const z = table[n - 1], alt = slozi(z.delovi.map(d => ({ duzina: d.b, sirina: d.a, kom: 1, grain: true, naziv: d.naziv, zamena: d.zamena, dodata: d.dodata })), [tabla[1], tabla[0]], { bezAlt: true });
        if (alt.table === 1) {
            const altO = [...alt.korisni, ...alt.nekorisni].map(o => ({ tabla: n - 1, a: o.b, b: o.a, x: o.y, y: o.x })), sad = ostaci.filter(o => o.tabla === n - 1);
            if (!sad.some(jeKoristan) && altO.some(jeKoristan)) { ostaci.splice(0, ostaci.length, ...ostaci.filter(o => o.tabla !== n - 1), ...altO); z.delovi = alt.raspored[0].map(d => ({ ...d, x: d.y, y: d.x, a: d.b, b: d.a })); }
        }
    }
    return { table, ostaci }; };
    let ostaci; ({ table, ostaci } = zavrsi(table));
    if (!opc.bezAlt && !opc.staro && komadi.length > 1) { const b = traziBolje(komadi, { pakuj, ostaciOd, zavrsi, korM2, P, D, S, sad: { table, ostaci } }); if (b) ({ table, ostaci } = b); }
    const n = table.length;
    for (const o of ostaci) o.koristan = jeKoristan(o);
    const m2 = l => Math.round(l.reduce((s, o) => s + o.a * o.b, 0) / 100) / 100;
    const korisni = ostaci.filter(o => o.koristan), nekorisni = ostaci.filter(o => !o.koristan), korisniM2 = m2(korisni);
    const povDelova = komadi.reduce((a, k) => a + k.a * k.b, 0) / 10000, naplataM2 = Math.max(povDelova, n * P / 10000 - korisniM2);
    return {
        table: n, tablaM2: P / 10000, povrsinaDelova: Math.round(povDelova * 100) / 100,
        iskoriscenost: n ? povDelova * 10000 / (n * P) : 0,
        visakTable: Math.round(korisniM2 / (P / 10000) * 100) / 100, visakM2: korisniM2,
        korisni, nekorisni, korisniM2, nekorisniM2: m2(nekorisni), otpadM2: Math.round((n * P / 10000 - povDelova - korisniM2) * 100) / 100, naplataM2: Math.round(naplataM2 * 100) / 100,
        zaNaplatu: n ? Math.round(naplataM2 / (P / 10000) * 1000) / 1000 : 0, naplacujeSeCela: !korisni.length,
        nemaMesta: nemaMesta.length, velikiDelovi: [...new Set(nemaMesta)], uracunato: !!opc.uracunaj, neStaje: nemaMesta.map(d => `${d.naziv || "deo"} ${Math.round(d.duzina * 10)} × ${Math.round(d.sirina * 10)}`), komada: komadi.length, raspored: table.map(t => t.delovi)
    };
}

// 🧠 bolje slaganje (29.12.): umesto jednog prolaza isproba se mnogo redosleda, pa ostaje najbolji. Red važnosti: manje tabli, manje m² za naplatu, manje traka (lakše sečenje).
// Uvek isti rezultat za istu listu (bez slučajnosti sa sata) i nikad lošiji od prvog prolaza. Rezovi ostaju isti: traka celom dužinom table, pa kolone.
const kesBolje = new Map();
function traziBolje(komadi, { pakuj, ostaciOd, zavrsi, korM2, P, D, S, sad }) {
    const kljuc = [P, D, S, REZ, OKRAJAK, MIN_VISAK, ...komadi.map(k => `${k.a},${k.b},${k.okret ? 1 : 0}`)].join(";"), najmanje = Math.ceil(komadi.reduce((s, k) => s + (k.a + REZ) * (k.b + REZ), 0) / ((D + REZ) * (S + REZ)) - 1e-9);
    const naplata = r => r.table.length * P - korM2(r.ostaci), traka = r => r.table.reduce((s, t) => s + t.trake.length, 0);
    let red = kesBolje.get(kljuc);
    if (red === undefined) {
        let seme = 20261229; const sl = n => { seme = (seme + 0x6D2B79F5) | 0; let t = Math.imul(seme ^ seme >>> 15, 1 | seme); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % n; };
        // ocena: table, pa za naplatu, pa koliko je ostalo na najpraznijoj tabli (da se ona isprazni), pa broj traka
        const prava = t => t.length * 1e7 + (t.length * P - korM2(ostaciOd(t))) + t.reduce((s, x) => s + x.trake.length, 0) * 40;
        const vodi = t => -Math.max(...t.map(x => S - x.visinaZauzeta)) * D * 0.5;   // vodi ka cilju: skupiti slobodan pojas na jednoj
        const idx = komadi.map((_, i) => i), po = f => [...idx].sort((x, y) => f(komadi[x], komadi[y]) || x - y), nizovi = [idx, po((x, y) => y.a - x.a || y.b - x.b), po((x, y) => y.a * y.b - x.a * x.b), po((x, y) => Math.max(y.a, y.b) - Math.max(x.a, x.b)), po((x, y) => Math.min(y.a, y.b) - Math.min(x.a, x.b) || y.a - x.a)];
        const okr = komadi.some(k => k.okret && k.a !== k.b), gradi = g => pakuj(g.r.map(i => g.o[i] ? { ...komadi[i], obrni: true } : komadi[i]), g.u);
        let naj = null; const sve = [];
        for (const r of nizovi) for (const u of [false, true]) for (const o of okr ? [0, 1] : [0]) { const g = { r, u, o: komadi.map(k => !!o && k.okret) }; g.t = gradi(g); g.p = prava(g.t); sve.push(g); }
        sve.sort((x, y) => x.p - y.p); naj = sve[0]; const n = komadi.length, ukupno = Math.max(150, Math.min(4000, Math.round(BUDZET / n)));
        for (const poc of [sve[0], sve[0], sve[1], sve[2]]) { if (!poc) continue; let g = { ...poc, c: poc.p + vodi(poc.t) }, t = P * 0.02;                // tri najbolja početka; u početku sme i malo lošije, da ne zapne
            for (let i = 0, m = ukupno / 4; i < m; i++) { const h = { r: [...g.r], u: g.u, o: g.o }, x = sl(n), v = sl(10);
                if (v < 4) { const y = sl(n); [h.r[x], h.r[y]] = [h.r[y], h.r[x]]; } else if (v < 8 || !okr) { const [e] = h.r.splice(x, 1); h.r.splice(sl(n), 0, e); } else if (v < 9) { h.o = [...g.o]; h.o[h.r[x]] = !h.o[h.r[x]]; } else { const d = 1 + sl(Math.min(8, n)), b = h.r.splice(Math.min(x, n - d), d); h.r.splice(sl(h.r.length + 1), 0, ...b); }
                const tt = gradi(h); h.p = prava(tt); h.c = h.p + vodi(tt); if (h.c <= g.c + t * (1 - i / m) * (sl(1000) / 1000)) g = h; if (h.p < naj.p) naj = h; } }
        red = naj; if (kesBolje.size > 400) kesBolje.clear(); kesBolje.set(kljuc, red);
    }
    const r = zavrsi(pakuj(red.r.map(i => red.o[i] ? { ...komadi[i], obrni: true } : komadi[i]), red.u)), a = naplata(r), b = naplata(sad);
    return r.table.length <= sad.table.length && (a < b - 1 || a <= b + 1 && (r.table.length < sad.table.length || traka(r) < traka(sad))) ? r : null;
}
const BUDZET = 90000;                                                    // koliko se proba: velika kuhinja oko pola sekunde, pa se pamti

// iskorišćenost po materijalu iz krojne liste: [{ materijal, debljina, tabla, ... rezultat slozi }]; radna ploča se ne kroji iz table
export function tablePoMaterijalu(krojna, dezenZa = () => null, mere = {}, { podela = null, uracunaj = false, staro = false } = {}) {
    const grupe = new Map();
    for (const r of primeniPodelu(krojna, podela) || []) {
        if (r.radna || /radna plo/i.test(r.materijal || "") || /^radna$/i.test(r.materijal || "")) continue;
        const k = String(r.materijal);                                  // isti materijal = iste table (deo pogrešne debljine u modelu ne pravi posebnu tablu, kao Wintable)
        if (!grupe.has(k)) grupe.set(k, []);
        grupe.get(k).push(r);
    }
    return [...grupe.entries()].map(([materijal, l]) => {
        const brD = new Map(); for (const r of l) brD.set(r.debljina, (brD.get(r.debljina) || 0) + (r.kom || 1));
        const deb = [...brD].sort((a, b) => b[1] - a[1])[0][0], d = dezenZa(materijal, Number(deb));
        const mr = (mere || {})[materijal];                             // ploča iz reslova (mera u mm iz pregleda krojne liste)
        const tabla = mr ? [mr[0] / 10, mr[1] / 10] : d && d.tabla && d.tabla[0] ? [d.tabla[0] / 10, d.tabla[1] / 10] : [280, 207];
        return { materijal, debljina: Number(deb), tabla, dezen: d, reslov: !!mr, ...slozi(l, tabla, { uracunaj, staro }) };
    }).filter(x => x.table > 0 || x.nemaMesta);
}

// Obračun po tablama: stavke „Ploče“ (m², sa 15 % otpada) tog dezena se preračunaju na broj tabli za naplatu
export function primeniTable(stavke, table) {
    if (!stavke || !table || !table.length) return stavke;
    const poDezenu = new Map();                                          // više grupa istog dezena: naplata se sabira
    for (const t of table) { const d = t.dezen; if (!d || d.j !== "m²") continue; const k = d.s + "|" + d.n; const z = poDezenu.get(k); if (z) z.naplataM2 += t.naplataM2 ?? t.zaNaplatu * t.tablaM2; else poDezenu.set(k, { dezen: d, naplataM2: t.naplataM2 ?? t.zaNaplatu * t.tablaM2 }); }
    for (const t of poDezenu.values()) {
        const d = t.dezen;
        const st = stavke.filter(s => s.grupa === "Ploče" && s.jed === "m²" && (s.naziv.includes(d.n) || s.naziv.includes(d.s + " ")));
        if (!st.length) continue;
        const zbir = st.reduce((a, s) => a + s.kol, 0), cilj = t.naplataM2;
        if (!(zbir > 0)) continue;
        const k = cilj / zbir;
        for (const s of st) { s.kol = Math.round(s.kol * k * 100) / 100; s.iznos = s.kol * s.cena; s.poTablama = true; }
    }
    return stavke;
}

// tekst za PDF i ekran: „W908 SM … 18 mm: 3 table (2800 × 2070), naplaćeno 2,3 · višak 0,7 table (4,06 m²) – moguća doplata za otpad“
export function opisTable(t) {
    const br = v => String(v).replace(".", ",");
    const dim = `${Math.round(t.tabla[0] * 10)} × ${Math.round(t.tabla[1] * 10)}`;
    const deo = `${t.table} ${t.table === 1 ? "tabla" : t.table < 5 ? "table" : "tabli"} (${dim}), iskorišćenost ${Math.round(t.iskoriscenost * 100)} %`;
    const m = v => br((Math.round((v || 0) * 100) / 100).toFixed(2));
    const nap = `delovi ${m(t.povrsinaDelova)} m² · korisni višak ${m(t.korisniM2)} m² (ne naplaćuje se) · nekorisni + rez ${m(t.otpadM2)} m² · za naplatu ${m(t.naplataM2)} m²`;
    return `${t.materijal} ${br(t.debljina * 10)} mm${t.reslov ? " (reslov)" : ""}: ${deo}; ${nap}`;
}

// upozorenje za delove veće od table (posle krajcovanja)
export const opisNeStaje = t => t.nemaMesta ? `⛔ GREŠKA: ne staje na tablu ${Math.round(t.tabla[0] * 10)} × ${Math.round(t.tabla[1] * 10)} (uz krajcovanje ${Math.round(OKRAJAK * 10)} mm): ${[...new Set(t.neStaje)].join(", ")} – ${t.nemaMesta} kom. ${t.uracunato ? "U CENI JE (kao podeljen na dva), ali mora da se izmeni pre slanja krojne liste." : "NIJE u obračunu ploča dok se mera ne izmeni."}` : "";
// da li deo (cm) staje na tablu (cm) posle krajcovanja (veći od table u jednom pravcu se okreće, kao u krojnoj listi)
export const stajeNaTablu = (a, b, tabla, bezOkretanja = false) => { const D = tabla[0] - 2 * OKRAJAK + 0.001, S = tabla[1] - 2 * OKRAJAK + 0.001; return a <= D && b <= S || !bezOkretanja && b <= D && a <= S; };
