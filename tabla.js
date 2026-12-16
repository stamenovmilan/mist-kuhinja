// Iskorišćenost table (2800 × 2070 mm): delovi iz krojne liste se slažu na table, pa se zna tačan broj tabli i višak.
// Pravilo naplate: ako na poslednjoj tabli ostaje više od pola – naplaćuje se samo potrošeni deo (višak se navodi kao napomena
// sa mogućom doplatom za otpad); ako ostaje manje od pola – naplaćuje se cela tabla.
// Mere u cm (kao krojna lista). Rez testere 4 mm, okrajak 10 mm sa svake strane, smer dezena (grain) duž dužine table.
export const REZ = 0.4, OKRAJAK = 1.0;

// slaganje u trake (giljotinski rez kao na formatizeru): traka preko cele dužine table, u traci kolone, u koloni delovi jedan iznad drugog
export function slozi(delovi, tabla = [280, 207]) {
    const D = tabla[0] - 2 * OKRAJAK, S = tabla[1] - 2 * OKRAJAK;
    const komadi = [], nemaMesta = [];
    for (const d of delovi) for (let i = 0; i < (d.kom || 1); i++) {
        let a = d.duzina, b = d.sirina;                                  // a duž dužine table (smer dezena), b duž širine
        if (!d.grain && (b > a ? a <= S && b <= D : false)) [a, b] = [b, a];   // bez dezena: duža strana duž table
        if (!d.grain && a > D && a <= S && b <= D) [a, b] = [b, a];
        if (a > D || b > S) { nemaMesta.push(d); continue; }
        komadi.push({ a, b, okret: !d.grain, naziv: d.naziv, zamena: !!d.zamena });
    }
    komadi.sort((x, y) => y.b - x.b || y.a - x.a);                       // najviši delovi prvi (traka dobija njihovu visinu)
    const table = [];                                                    // tabla: { trake: [{ y, visina, zauzeto, kolone: [{ x, sirina, slobodno }] }], visinaZauzeta, povrsina, delovi: [{ x, y, a, b }] }
    const stavi = k0 => {
        const ops = k0.okret && k0.a !== k0.b ? [k0, { a: k0.b, b: k0.a }].filter(o => o.a <= D && o.b <= S) : [k0];
        const probaj = fn => { for (const k of ops) if (fn(k)) return true; return false; };
        const deo = (t, x, y, k) => t.delovi.push({ x: x + OKRAJAK, y: y + OKRAJAK, a: k.a, b: k.b, naziv: k0.naziv, zamena: k0.zamena });   // položaj dela na tabli (za crtež rasporeda)
        const P1 = k => { for (const t of table) for (const tr of t.trake) { const c = tr.kolone.find(c => k.a <= c.sirina && k.b + REZ <= c.slobodno); if (c) { deo(t, c.x, tr.y + tr.visina - c.slobodno + REZ, k); c.slobodno -= k.b + REZ; t.povrsina += k.a * k.b; return true; } } return false; };
        const P2 = k => { for (const t of table) for (const tr of t.trake) if (k.b <= tr.visina && tr.zauzeto + k.a <= D) { deo(t, tr.zauzeto, tr.y, k); tr.kolone.push({ x: tr.zauzeto, sirina: k.a, slobodno: tr.visina - k.b }); tr.zauzeto += k.a + REZ; t.povrsina += k.a * k.b; return true; } return false; };
        const P3 = k => { for (const t of table) if (t.visinaZauzeta + k.b <= S) { deo(t, 0, t.visinaZauzeta, k); t.trake.push({ y: t.visinaZauzeta, visina: k.b, zauzeto: k.a + REZ, kolone: [{ x: 0, sirina: k.a, slobodno: 0 }] }); t.visinaZauzeta += k.b + REZ; t.povrsina += k.a * k.b; return true; } return false; };
        if (probaj(P1) || probaj(P2) || probaj(P3)) return;
        const k = k0;                                                    // 1) iznad dela u koloni, 2) nova kolona u traci, 3) nova traka – inače nova tabla
        table.push({ trake: [{ y: 0, visina: k.b, zauzeto: k.a + REZ, kolone: [{ x: 0, sirina: k.a, slobodno: 0 }] }], visinaZauzeta: k.b + REZ, povrsina: k.a * k.b, delovi: [] });   // 4) nova tabla
        deo(table[table.length - 1], 0, 0, k);
    };
    komadi.forEach(stavi);
    const P = tabla[0] * tabla[1];
    const n = table.length, poslednja = n ? table[n - 1] : null;
    // deo poslednje table koji je potrošen: zauzete trake (pun pojas po širini table) – ostatak je komad koji može da se iskoristi
    const potrosenoPosl = poslednja ? Math.min(1, (poslednja.visinaZauzeta + OKRAJAK) / tabla[1]) : 0;
    const visak = n ? 1 - potrosenoPosl : 0;
    const zaNaplatu = !n ? 0 : visak > 0.5 ? (n - 1) + potrosenoPosl : n;
    return {
        table: n, tablaM2: P / 10000, povrsinaDelova: komadi.reduce((a, k) => a + k.a * k.b, 0) / 10000,
        iskoriscenost: n ? komadi.reduce((a, k) => a + k.a * k.b, 0) / (n * P) : 0,
        visakTable: Math.round(visak * 100) / 100, visakM2: Math.round(visak * P / 100) / 100,
        zaNaplatu: Math.round(zaNaplatu * 100) / 100, naplacujeSeCela: !(visak > 0.5),
        nemaMesta: nemaMesta.length, komada: komadi.length, raspored: table.map(t => t.delovi)
    };
}

// iskorišćenost po materijalu iz krojne liste: [{ materijal, debljina, tabla, ... rezultat slozi }]; radna ploča se ne kroji iz table
export function tablePoMaterijalu(krojna, dezenZa = () => null, mere = {}) {
    const grupe = new Map();
    for (const r of krojna || []) {
        if (r.radna || /radna plo/i.test(r.materijal || "") || /^radna$/i.test(r.materijal || "")) continue;
        const k = `${r.materijal}|${r.debljina}`;
        if (!grupe.has(k)) grupe.set(k, []);
        grupe.get(k).push(r);
    }
    return [...grupe.entries()].map(([k, l]) => {
        const [materijal, deb] = k.split("|"), d = dezenZa(materijal, Number(deb));
        const mr = (mere || {})[materijal];                             // ploča iz reslova (mera u mm iz pregleda krojne liste)
        const tabla = mr ? [mr[0] / 10, mr[1] / 10] : d && d.tabla && d.tabla[0] ? [d.tabla[0] / 10, d.tabla[1] / 10] : [280, 207];
        return { materijal, debljina: Number(deb), tabla, dezen: d, reslov: !!mr, ...slozi(l, tabla) };
    }).filter(x => x.table > 0);
}

// Obračun po tablama: stavke „Ploče“ (m², sa 15 % otpada) tog dezena se preračunaju na broj tabli za naplatu
export function primeniTable(stavke, table) {
    if (!stavke || !table || !table.length) return stavke;
    for (const t of table) {
        const d = t.dezen; if (!d || d.j !== "m²") continue;
        const st = stavke.filter(s => s.grupa === "Ploče" && s.jed === "m²" && (s.naziv.includes(d.n) || s.naziv.includes(d.s + " ")));
        if (!st.length) continue;
        const zbir = st.reduce((a, s) => a + s.kol, 0), cilj = t.zaNaplatu * t.tablaM2;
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
    const nap = t.naplacujeSeCela ? `naplaćuje se ${t.table} ${t.table === 1 ? "cela tabla" : "cele table"}`
        : `naplaćuje se ${br(t.zaNaplatu)} table · višak ${br(t.visakTable)} table (${br(t.visakM2)} m²) – moguća doplata za otpad`;
    return `${t.materijal} ${br(t.debljina * 10)} mm${t.reslov ? " (reslov)" : ""}: ${deo}; ${nap}`;
}
