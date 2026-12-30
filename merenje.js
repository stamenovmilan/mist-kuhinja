// Čitanje zapisa MIST Merenja (mist-prostor, verzija 2). Jedino mesto u aplikaciji koje poznaje taj format.
// Samo čita: ništa ne crta i ne menja merenje. Sve mere su u milimetrima, x od levog ugla golog zida, y od gotovog poda.
// Računice su iste kao u mist_veza.rb iz paketa; pri svakoj izmeni pustiti merenje-priprema/provera-merenja.js.

const broj = v => Number(v) || 0;

// --- čitanje ---
export function proveriZapis(p) {
    if (p == null) return null;
    if (typeof p !== "object" || p.format !== "mist-prostor") throw new Error("Ovo nije MIST zapis prostora.");
    if (parseInt(p.verzija, 10) !== 2) throw new Error("Nepoznata verzija zapisa: " + p.verzija);
    if (!p.zidovi || !Array.isArray(p.kuhinjski_zidovi) || !Array.isArray(p.elementi) || p.kuhinjski_zidovi.some(k => !p.zidovi[k])) throw new Error("Zapis merenja nije ceo.");
    return p;
}
export function izTeksta(tekst) {
    let p;
    try { p = JSON.parse(String(tekst).replace(/^\uFEFF/, "")); } catch { throw new Error("Fajl merenja nije ispravan."); }
    if (p == null) throw new Error("Fajl merenja je prazan.");
    return proveriZapis(p);
}
// zidovi na kojima se radi kuhinja, sleva nadesno
export const kuhinjskiZidovi = p => p.kuhinjski_zidovi.map(k => p.zidovi[k]);
export const elementiZida = (p, zid) => p.elementi.filter(e => e.zid === zid);
// šifre svega što nije potvrđeno na kuhinjskim zidovima; po tim merama se ne kroji
export const nepotvrdjeno = p => [...kuhinjskiZidovi(p).filter(z => !z.potvrdjeno), ...p.elementi.filter(e => p.kuhinjski_zidovi.includes(e.zid) && !e.potvrdjeno)].map(x => x.sifra);

// --- koordinate: tačka u grupi „MIST Prostor“ ---
export const tacka = (zid, x, y, odZida = 0) => {
    const o = zid.pocetak, u = zid.pravac, n = zid.normala;
    return [o[0] + u[0] * x + n[0] * odZida, o[1] + u[1] * x + n[1] * odZida, y];
};

// --- crvene zone (razmak je već uračunat u zonu) ---
const uDubini = (e, dubina) => broj(e.od_zida) - broj(e.zazor) < dubina;
export const spoji = intervali => [...intervali].sort((a, b) => a[0] - b[0] || a[1] - b[1]).reduce((r, [a, b]) => {
    const z = r[r.length - 1];
    if (z && a <= z[1]) z[1] = Math.max(z[1], b); else r.push([a, b]);
    return r;
}, []);
// zone koje dodiruju traku visine y1..y2 za element date dubine; deo: "stranica", "polica" ili "lesonit"
export const zone = (p, zid, y1, y2, dubina, deo) => elementiZida(p, zid).filter(({ zona: z, ...e }) => z && z[deo] === false && z.y1 < y2 && z.y2 > y1 && uDubini(e, dubina));
// najbliže slobodno mesto u granicama od..do; pri istom rastojanju veća vrednost (polica ide na gore); null ako ga nema
export function najblize(zabranjeno, v, debljina, od, doKraja) {
    const mesta = [v, ...zabranjeno.flatMap(([a, b]) => [a - debljina, b])]
        .filter(m => m >= od && m + debljina <= doKraja && !zabranjeno.some(([a, b]) => m < b && m + debljina > a));
    return mesta.length ? mesta.sort((a, b) => Math.abs(a - v) - Math.abs(b - v) || b - a)[0] : null;
}

// --- deo zida (25.12.): isti zapis, ali zid ide samo od – do; delovi = { A: [od, do | null] } u mm od levog ugla ---
// Odsečen kraj više nije u uglu (slobodan je, bez susednog zida i bočnih pločica), a sve na zidu se pomera i odseca na taj deo.
export function isecak(p, delovi) {
    const pomak = k => broj((p.pomakZida || {})[k]); if (p.pomakZida && delovi) delovi = Object.fromEntries(Object.entries(delovi).map(([k, q]) => [k, q && [q[0] > 0.5 ? q[0] + pomak(k) : 0, q[1] == null ? null : q[1] + pomak(k)]]));   // mere su od pravog ugla, a zid pored zubića je produžen
    const d = Object.fromEntries(Object.entries(delovi || {}).filter(([k, q]) => p.zidovi[k] && q && (q[0] > 0.5 || (q[1] != null && q[1] < p.zidovi[k].sirina_goli_zid - 0.5))));
    if (!Object.keys(d).length) return p;
    const zidovi = { ...p.zidovi }, r = {}, stegni = (v, W) => Math.max(0, Math.min(W, v)), linija = (a, b, x) => b[0] === a[0] ? a[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    for (const [k, q] of Object.entries(d)) {
        const z = p.zidovi[k], G = z.sirina_goli_zid, a = broj(q[0]), b = Math.min(G, q[1] == null ? G : q[1]), W = b - a, L = a > 0.5, D = b < G - 0.5;
        if (W < 100) { delete zidovi[k]; continue; }                              // u novom merenju zid je kraći od ovog dela: zid se bira ponovo
        r[k] = [a, b, W];
        const pl = z.plocice_levo, pd = z.plocice_desno, visak = Math.max(0, G - z.slobodna_sirina - broj(pl) - broj(pd)), pi = v => v == null ? v : v - a, t = z.plocice, visinaPl = (x, l, de) => linija([t.x1, l], [t.x2, de], x);
        let plocice = null; if (t) { const x1 = Math.max(a, t.x1), x2 = Math.min(b, t.x2); if (x2 - x1 > 1) plocice = { ...t, x1: pi(x1), x2: pi(x2), p1_levo: visinaPl(x1, t.p1_levo, t.p1_desno), p1_desno: visinaPl(x2, t.p1_levo, t.p1_desno), p2_levo: visinaPl(x1, t.p2_levo, t.p2_desno), p2_desno: visinaPl(x2, t.p2_levo, t.p2_desno) }; }
        const ug = s => (p.uglovi || {})[s], ostar = v => v != null && v < 90 ? Math.tan((90 - v) * Math.PI / 180) : 0, oL = ostar(ug(z.levo_zid + k)), oD = ostar(ug(k + z.desno_zid)), udeo = oL + oD > 0 ? oL / (oL + oD) : 0.5, vis = visak * ((L ? 0 : udeo) + (D ? 0 : 1 - udeo));
        const iznadManjak = Math.max(0, G - broj(z.sirina_iznad_plocica || G));
        zidovi[k] = { ...z, pocetak: [z.pocetak[0] + z.pravac[0] * a, z.pocetak[1] + z.pravac[1] * a, ...z.pocetak.slice(2)], sirina_na_planu: undefined, sirina_goli_zid: W, plocice, plocice_levo: L ? 0 : pl, plocice_desno: D ? 0 : pd,
            slobodna_sirina: W - vis - (L ? 0 : broj(pl)) - (D ? 0 : broj(pd)), sirina_iznad_plocica: L && D ? W : W - iznadManjak * (L || D ? 0.5 : 1), levo_zid: L ? null : z.levo_zid, desno_zid: D ? null : z.desno_zid, levi_kraj: L ? "slobodan" : z.levi_kraj, desni_kraj: D ? "slobodan" : z.desni_kraj,
            ...(z.zub_levo || z.zub_desno ? { zub_levo: L ? 0 : z.zub_levo, zub_desno: D ? 0 : z.zub_desno } : {}), ...(z.zubici ? { zubici: z.zubici.map(q => ({ ...q, x1: Math.max(a, q.x1) - a, x2: Math.min(b, q.x2) - a })).filter(q => q.x2 - q.x1 > 1) } : {}) };
    }
    const elementi = p.elementi.flatMap(e => { const q = r[e.zid]; if (!q) return [e]; const [a, b, W] = q, X = v => stegni(v - a, W), sx = e.sredina ? e.sredina[0] : (e.x1 + e.x2) / 2;
        if (e.grupa === "voda_gas" || e.grupa === "struja" ? sx < a || sx > b : e.x2 <= a || e.x1 >= b) return [];   // priključak pripada delu u kome mu je sredina
        const zo = e.zona && { ...e.zona, x1: X(e.zona.x1), x2: X(e.zona.x2) };
        if (zo && zo.tacke) { const [m, n] = zo.tacke, x1 = Math.max(a, m[0]), x2 = Math.min(b, n[0]); zo.tacke = [[x1 - a, linija(m, n, x1)], [x2 - a, linija(m, n, x2)], ...zo.tacke.slice(2).map(t => [X(t[0]), t[1]])]; }
        return [{ ...e, x1: X(e.x1), x2: X(e.x2), ...(e.sredina ? { sredina: [sx - a, e.sredina[1]] } : {}), zona: zo }]; });
    let n = { ...p, zidovi, elementi }; for (const k of Object.keys(r)) n = spustiRavan(n, k);
    return { ...n, delovi: Object.fromEntries(Object.entries(d).map(([k, q]) => [k, [q[0] > 0.5 ? broj(q[0]) - pomak(k) : 0, q[1] == null || q[1] >= p.zidovi[k].sirina_goli_zid - 0.5 ? null : q[1] - pomak(k)]])) };
}

// --- zid sa zubićem (25.12.): dva paralelna dela jednog zida i kratak prelaz između njih (do 350 mm) za nameštaj su jedan zid ---
// Kuhinja i garderober: mera ide od dubljeg dela (600 od njega), pa su na delu koji izlazi korpusi plići, a radna ploča se useca (usek.js).
// napred = true (TV set, korpus, obloga): ravan je istureni deo, a iza na dubljem ostaje praznina.
// z.zubici = [{ x1, x2, d }]: d = koliko taj deo izlazi ispred ravni zida (minus = praznina iza ravni). Zid dobija ime prvog dela sleva; deoZida: { E: { zid: "B", x: 1500 } }.
// Susedni zid u uglu se računa od iste ravni, pa je za d duži (ili kraći) samo kad i zid sa zubićem ide u isti projekat (izabrani).
export const NAJVECI_ZUBIC = 350;
// Zid koji se nastavlja pravo (ugao 180°, meren iz delova) je JEDAN zid (30.12.: 3554 + 1559 mm je bilo uzeto kao 3554). ravno = false: projekat koji je ranije uzeo samo deo ostaje kakav je.
export function spojZubice(p, izabrani = [], napred = false, ravno = true) {
    let q = p; if (ravno) for (let i = 0; i < 20; i++) { const n = jedanRavan(q); if (!n) break; q = n; } for (let i = 0; i < 20; i++) { const n = jedanZubic(q, izabrani, napred); if (!n) break; q = n; } return q;
}
const pomeriX = (e, x) => ({ ...e, x1: e.x1 + x, x2: e.x2 + x, ...(e.sredina ? { sredina: [e.sredina[0] + x, e.sredina[1]] } : {}), zona: e.zona && { ...e.zona, x1: e.zona.x1 + x, x2: e.zona.x2 + x, tacke: e.zona.tacke ? e.zona.tacke.map(t => [t[0] + x, t[1]]) : e.zona.tacke } });
// ravan zida je za g iza dela na kome element stoji
const odRavni = (e, g) => e.grupa === "otvor" || !g ? e : { ...e, viri: e.viri == null ? e.viri : Math.max(0, e.viri + g), od_zida: Math.max(0, broj(e.od_zida) + g) };
const des1 = v => Math.round(v * 10) / 10;
const manjakZ = z => Math.max(0, z.sirina_goli_zid - z.slobodna_sirina - broj(z.plocice_levo) - broj(z.plocice_desno)), iznadZ = z => Math.max(0, z.sirina_goli_zid - broj(z.sirina_iznad_plocica || z.sirina_goli_zid));
// zid koji na kraju zida k (D desni, L levi) stoji poprečno, na najviše 100 mm od kraja, i gradi unutrašnji ugao: { zid, x } (x = mesto ugla, mm od levog kraja zida k)
// dužina zida na planu: posle zatvaranja prostorije može malo da se razlikuje od izmerene, a uglovi stoje po planu (30.12.)
const naPlanu = z => z.sirina_na_planu ?? z.sirina_goli_zid, saPlanom = (z, w) => (z.sirina_na_planu == null ? {} : { sirina_na_planu: des1(w) });
export function poprecni(p, k, kraj, bez = []) {
    const a = p.zidovi[k], W = naPlanu(a), dot = (u, v) => u[0] * v[0] + u[1] * v[1]; let naj = null;
    for (const [n, w] of Object.entries(p.zidovi)) {
        if (n === k || bez.includes(n) || w.vrsta === "zidic" || (w.prostorija ?? 0) !== (a.prostorija ?? 0)) continue;
        const po = w.pocetak, kr = [po[0] + w.pravac[0] * naPlanu(w), po[1] + w.pravac[1] * naPlanu(w)], naLevom = kraj === "D";   // desno od zida k počinje sledeći zid, levo se prethodni završava
        const t = naLevom ? po : kr, od = [t[0] - a.pocetak[0], t[1] - a.pocetak[1]], ivica = kraj === "D" ? W : 0, x0 = dot(od, a.pravac), x = (w.zubici || []).flatMap(q => [x0 + q.d, x0 - q.d]).reduce((r, v) => Math.abs(v - ivica) < Math.abs(r - ivica) ? v : r, x0), y = dot(od, a.normala), ulaz = dot(w.pravac, a.normala) * (naLevom ? 1 : -1);
        if (ulaz < 0.7 || Math.abs(y) > 100 || Math.abs(x - (kraj === "D" ? W : 0)) > 100) continue;
        if (!naj || Math.abs(x - (kraj === "D" ? W : 0)) < Math.abs(naj.x - (kraj === "D" ? W : 0))) naj = { zid: n, x: Math.round(x * 10) / 10 };
    }
    return naj;
}
// izmerena širina zida prema mestu uglova na planu (30.12.: zid J upisan 3554, a po suprotnim zidovima od ugla do ugla je 3575)
export function odUglaDoUgla(p, k) {
    const z = p.zidovi[k], W = z && z.sirina_goli_zid; if (!z) return null;
    const D = poprecni(p, k, "D"), L = poprecni(p, k, "L"); if (!D && !L) return null;
    const po = Math.round(((D ? D.x : naPlanu(z)) - (L ? L.x : 0)) * 10) / 10; return { zid: k, izmereno: W, poPlanu: po, razlika: Math.round((po - W) * 10) / 10, uz: [L && L.zid, D && D.zid].filter(Boolean) };
}
function jedanRavan(p) {
    const Z = p.zidovi, dot = (a, b) => a[0] * b[0] + a[1] * b[1];
    for (const k of Object.keys(Z)) {
        const a = Z[k], bk = a.desno_zid, b = Z[bk]; if (!b || bk === k || b.levo_zid !== k || a.vrsta === "zidic" || b.vrsta === "zidic" || (a.prostorija ?? 0) !== (b.prostorija ?? 0) || Math.abs(a.visina - b.visina) > 30 || dot(a.pravac, b.pravac) < 0.9998) continue;
        const od = [b.pocetak[0] - a.pocetak[0], b.pocetak[1] - a.pocetak[1]], Wa = a.sirina_goli_zid, Wb = b.sirina_goli_zid, x0 = dot(od, a.pravac), W = Wa + Wb;
        if (Math.abs(dot(od, a.normala)) > 5 || Math.abs(x0 - naPlanu(a)) > 5 || poprecni(p, k, "D", [bk]) || poprecni(p, bk, "L", [k])) continue;   // na spoju stoji drugi zid (ugao): nastavak je iza njega, u drugoj prostoriji
        const ta = a.plocice, tb = b.plocice && { ...b.plocice, x1: b.plocice.x1 + Wa, x2: b.plocice.x2 + Wa }, plocice = ta && tb ? { ...ta, x2: tb.x2, p1_desno: tb.p1_desno, p2_desno: tb.p2_desno, debljina: Math.max(ta.debljina, tb.debljina), od_poda: ta.od_poda && tb.od_poda } : ta || tb || null;
        const zid = { ...a, ...((a.sirina_na_planu ?? b.sirina_na_planu) == null ? {} : { sirina_na_planu: des1(naPlanu(a) + naPlanu(b)) }), sirina_goli_zid: des1(W), sirina_povrsina: des1(W), sirina_na_600: null, sirina_iznad_plocica: des1(W - iznadZ(a) - iznadZ(b)), slobodna_sirina: des1(W - broj(a.plocice_levo) - broj(b.plocice_desno) - manjakZ(a) - manjakZ(b)), visina: Math.min(a.visina, b.visina), plocice, plocice_desno: b.plocice_desno, desno_zid: b.desno_zid, desni_kraj: b.desni_kraj, kuhinja_do: null, potvrdjeno: a.potvrdjeno && b.potvrdjeno,
            ravni: [...(a.ravni || [{ zid: k, x: 0, w: Wa }]), { zid: bk, x: des1(Wa), w: Wb }] };
        const zidovi = {}; for (const [n, z] of Object.entries(Z)) if (n !== bk) zidovi[n] = n === k ? zid : { ...z, levo_zid: z.levo_zid === bk ? k : z.levo_zid, desno_zid: z.desno_zid === bk ? k : z.desno_zid, spojen_sa: z.spojen_sa === bk ? k : z.spojen_sa };
        const uglovi = {}; for (const [u, v] of Object.entries(p.uglovi || {})) if (u !== k + bk) uglovi[b.desno_zid && u === bk + b.desno_zid ? k + b.desno_zid : u] = v;
        const deoZida = Object.fromEntries(Object.entries(p.deoZida || {}).map(([n, q]) => [n, q.zid === bk ? { zid: k, x: q.x + Wa } : q])); deoZida[bk] = { zid: k, x: Wa };
        const kljuc = n => (deoZida[n] || { zid: n }).zid, bez = l => l && [...new Set(l.map(kljuc))];
        return { ...p, zidovi, uglovi, deoZida, elementi: p.elementi.map(e => e.zid === bk ? { ...pomeriX(e, Wa), zid: k } : e), spojeno: true, ravno: true, redosled_zidova: bez(p.redosled_zidova || Object.keys(Z)), kuhinjski_zidovi: bez(p.kuhinjski_zidovi), glavni_zid: kljuc(p.glavni_zid) };
    }
    return null;
}
function jedanZubic(p, izabrani, napred) {
    const Z = p.zidovi, dot = (a, b) => a[0] * b[0] + a[1] * b[1];
    for (const k of Object.keys(Z)) {
        const a = Z[k], sk = a.desno_zid, s = Z[sk], bk = s && s.desno_zid, b = Z[bk]; if (!b || bk === k || [a, s, b].some(z => z.vrsta === "zidic") || dot(a.pravac, b.pravac) < 0.9995) continue;
        const od = t => [t[0] - a.pocetak[0], t[1] - a.pocetak[1]], xp = dot(od(b.pocetak), a.pravac), d = dot(od(b.pocetak), a.normala), Wa = a.sirina_goli_zid, x0 = xp - (naPlanu(a) - Wa), Wb = b.sirina_goli_zid;
        if (Math.abs(d) > NAJVECI_ZUBIC || s.sirina_goli_zid > NAJVECI_ZUBIC * 1.5 || Math.abs(x0 - Wa) > 150) continue;
        const R0 = napred ? Math.max(0, d) : Math.min(0, d), ga = des1(-R0), gb = des1(d - R0), W = x0 + Wb, manjak = z => Math.max(0, z.sirina_goli_zid - z.slobodna_sirina - broj(z.plocice_levo) - broj(z.plocice_desno)), iznad = z => Math.max(0, z.sirina_goli_zid - broj(z.sirina_iznad_plocica || z.sirina_goli_zid));
        const ta = a.plocice, tb = b.plocice && { ...b.plocice, x1: b.plocice.x1 + x0, x2: b.plocice.x2 + x0 }, plocice = ta && tb ? { ...ta, x1: ta.x1, x2: tb.x2, p1_desno: tb.p1_desno, p2_desno: tb.p2_desno, debljina: Math.max(ta.debljina, tb.debljina), od_poda: ta.od_poda && tb.od_poda } : ta || tb || null;
        const zid = { ...a, ...((a.sirina_na_planu ?? b.sirina_na_planu) == null ? {} : { sirina_na_planu: des1(xp + naPlanu(b)) }), pocetak: [a.pocetak[0] + a.normala[0] * R0, a.pocetak[1] + a.normala[1] * R0, ...a.pocetak.slice(2)], sirina_goli_zid: des1(W), sirina_povrsina: des1(W), sirina_na_600: null, sirina_iznad_plocica: des1(W - iznad(a) - iznad(b)), slobodna_sirina: des1(W - broj(a.plocice_levo) - broj(b.plocice_desno) - manjak(a) - manjak(b)), visina: Math.min(a.visina, b.visina),
            plocice, plocice_desno: b.plocice_desno, desno_zid: b.desno_zid, desni_kraj: b.desni_kraj, spojen_sa: null, kuhinja_do: null, potvrdjeno: a.potvrdjeno && s.potvrdjeno && b.potvrdjeno,
            zubici: [...(a.zubici || [{ x1: 0, x2: Wa, d: 0 }]).map(q => ({ ...q, d: des1(q.d + ga) })), { x1: Wa, x2: des1(W), d: gb }] };
        const zidovi = {}; for (const [n, z] of Object.entries(Z)) { if (n === sk || n === bk) continue; zidovi[n] = n === k ? zid : { ...z, levo_zid: z.levo_zid === bk ? k : z.levo_zid, desno_zid: z.desno_zid === bk ? k : z.desno_zid, spojen_sa: z.spojen_sa === bk || z.spojen_sa === sk ? k : z.spojen_sa }; }
        const uglovi = {}; for (const [u, v] of Object.entries(p.uglovi || {})) { if (u === k + sk || u === sk + bk) continue; uglovi[b.desno_zid && u === bk + b.desno_zid ? k + b.desno_zid : u] = v; }
        const elementi = p.elementi.flatMap(e => e.zid === k ? [odRavni(e, ga)] : e.zid === bk ? [{ ...odRavni(pomeriX(e, x0), gb), zid: k }] : e.zid === sk ? [] : [e]);
        const deoZida = Object.fromEntries(Object.entries(p.deoZida || {}).map(([n, q]) => [n, q.zid === bk ? { zid: k, x: q.x + x0 } : q.zid === sk ? { zid: k, x: x0 } : q])); deoZida[sk] = { zid: k, x: x0 }; deoZida[bk] = { zid: k, x: x0 };
        const kljuc = n => (deoZida[n] || { zid: n }).zid, bez = l => l && [...new Set(l.map(kljuc))];
        let n = { ...p, zidovi, uglovi, elementi, deoZida, spojeno: true, redosled_zidova: bez(p.redosled_zidova || Object.keys(Z)), kuhinjski_zidovi: bez(p.kuhinjski_zidovi), glavni_zid: kljuc(p.glavni_zid) };
        const biran = izabrani.map(kljuc), unutra = u => uglovi[u] == null || (uglovi[u] >= 45 && uglovi[u] <= 135);
        if (biran.includes(k)) {
            const L = a.levo_zid, R = b.desno_zid;
            if (ga && L && biran.includes(L) && zidovi[L] && unutra(L + k)) n = produzi(n, L, 0, ga);
            if (gb && R && biran.includes(R) && zidovi[R] && unutra(k + R)) n = produzi(n, R, gb, 0);
        }
        return n;
    }
    return null;
}
// zid duži za g mm levo ili desno (minus = kraći), a i dalje stoji u uglu; zub_levo / zub_desno = koliko je od toga u samom susednom zidu
function produzi(p, k, levo, desno) {
    const z = p.zidovi[k], W = z.sirina_goli_zid, G = levo + desno; if (W + G < 100) return p;
    return { ...p, pomakZida: { ...(p.pomakZida || {}), [k]: broj((p.pomakZida || {})[k]) + levo }, elementi: p.elementi.map(e => e.zid === k ? pomeriX(e, levo) : e),
        zidovi: { ...p.zidovi, [k]: { ...z, pocetak: [z.pocetak[0] - z.pravac[0] * levo, z.pocetak[1] - z.pravac[1] * levo, ...z.pocetak.slice(2)], ...saPlanom(z, naPlanu(z) + G), sirina_goli_zid: des1(W + G), slobodna_sirina: des1(z.slobodna_sirina + G), sirina_iznad_plocica: des1(broj(z.sirina_iznad_plocica || W) + G), zub_levo: Math.max(0, broj(z.zub_levo) + levo), zub_desno: Math.max(0, broj(z.zub_desno) + desno),
            plocice: z.plocice && { ...z.plocice, x1: Math.max(0, z.plocice.x1 + levo), x2: Math.min(W + G, z.plocice.x2 + levo) }, ...(z.zubici ? { zubici: z.zubici.map((q, i, l) => ({ ...q, x1: i ? des1(q.x1 + levo) : 0, x2: des1(i === l.length - 1 ? W + G : q.x2 + levo) })) } : {}) } } };
}
// od celog zida sa zubićem ostao je samo deo koji izlazi: mera ide od njega
function spustiRavan(p, k) {
    const z = p.zidovi[k], m = z && z.zubici ? Math.min(...z.zubici.map(q => q.d)) : 0; if (!(m > 0.5)) return p;
    let n = { ...p, elementi: p.elementi.map(e => e.zid === k ? odRavni(e, -m) : e), zidovi: { ...p.zidovi, [k]: { ...z, pocetak: [z.pocetak[0] + z.normala[0] * m, z.pocetak[1] + z.normala[1] * m, ...z.pocetak.slice(2)], zubici: z.zubici.map(q => ({ ...q, d: des1(q.d - m) })) } } };
    const L = n.zidovi[z.levo_zid], R = n.zidovi[z.desno_zid]; if (L && L.zub_desno) n = produzi(n, z.levo_zid, 0, -Math.min(m, L.zub_desno)); if (R && R.zub_levo) n = produzi(n, z.desno_zid, -Math.min(m, R.zub_levo), 0);
    return n;
}

// --- promene: zidovi pogođeni od prethodne revizije ---

// --- prevod u mere aplikacije (p.mere, u cm; x od golog levog ugla, kao u merenju) ---
const cm = v => v == null ? null : Math.round(Number(v) * 10) / 100;
const PLOCA_TIPOVI = ["trofazna", "uticnica", "duo"];
// šta raspored već ume da zaobiđe; ostalo se vidi na crtežu, a javlja se kao upozorenje
const RASPORED_ZNA = new Set(["prozor", "vrata", "otvorz", "voda", "trofazna", "uticnica", "duo", "aspirator", "led", "stub", "radijator", "prekidac", "tv", "tabla", "gas", "bojler", "ventilacija", "cev", "nisa", "drugo", "kosina"]);
export const naZidovima = (p, zidovi) => p.elementi.filter(e => zidovi.includes(e.zid));
export const vodeNa = (p, zidovi) => naZidovima(p, zidovi).filter(e => e.tip === "voda");
export const strujeNa = (p, zidovi) => naZidovima(p, zidovi).filter(e => PLOCA_TIPOVI.includes(e.tip));
export const ledNa = (p, zidovi) => naZidovima(p, zidovi).filter(e => e.tip === "led");
// izabrani zidovi kao niz sleva nadesno, ili greška ako od njih ne može kuhinja (najviše tri susedna zida, spoj u unutrašnjem uglu)
export function nizZidova(p, izabrani) {
    const z = [...new Set(izabrani)].filter(k => p.zidovi[k]);
    if (!z.length) return { greska: "Izaberite bar jedan zid." };
    if (z.length > 3) return { greska: "Kuhinja može na najviše tri zida." };
    const prvi = z.filter(k => !z.includes(p.zidovi[k].levo_zid));
    if (z.length > 1 && prvi.length !== 1) return { greska: "Izabrani zidovi nisu jedan do drugog." };
    const niz = [prvi[0] || z[0]];
    while (niz.length < z.length) { const d = p.zidovi[niz[niz.length - 1]].desno_zid; if (!z.includes(d) || niz.includes(d)) return { greska: "Izabrani zidovi nisu jedan do drugog." }; niz.push(d); }
    for (let i = 1; i < niz.length; i++) { const u = (p.uglovi || {})[niz[i - 1] + niz[i]]; if (u != null && (u < 45 || u > 135)) return { greska: `Zidovi ${niz[i - 1]} i ${niz[i]} se ne spajaju u unutrašnjem uglu (${u}°).` }; }
    return { niz };
}
// strane sveta za tlocrt aplikacije: levi, čeoni, desni
export function ulogeZidova(p, niz) {
    if (niz.length === 3) return ["levi", "ceoni", "desni"];
    if (niz.length === 1) return ["ceoni"];
    return p.glavni_zid === niz[0] ? ["ceoni", "desni"] : ["levi", "ceoni"];
}
// mere iz merenja važe dok ih korisnik ručno ne promeni (posle „Ručni unos“): po delovima, da jedna izmena ne poništi sve
export const potpisMera = (m, zidova = 3) => ({ duzine: [m.duzina, m.duzina2, m.duzina3].slice(0, zidova).map(v => v ?? "").join("|"), plocice: [m.plocice, m.plociceVisina, m.plociceDebljina, m.plociceOdPoda].map(v => v ?? "").join("|"), voda: [m.voda, m.vodaZid].join("|") });
// deo opcija rasporeda iz merenja: { poMerenju, plociceZidovi, obloga } ili prazno (stari projekti i ručni unos); dnoVisecih u cm
export function zaRaspored(m, dnoVisecih) {
    const q = m && m.izMerenja; if (!q) return {};
    const t = potpisMera(m, Object.keys(q.krajevi).length), isto = k => t[k] === q.potpis[k], out = {};
    if (isto("duzine")) out.poMerenju = { krajevi: Object.fromEntries(Object.entries(q.krajevi).map(([k, e]) => [k, { L: e.L + (e.zL || 0), D: e.D + (e.zD || 0), gL: (e.vrhL <= dnoVisecih + 0.3 ? e.kosoL : e.L) + (e.zL || 0), gD: (e.vrhD <= dnoVisecih + 0.3 ? e.kosoD : e.D) + (e.zD || 0), ...(e.zL || e.zD ? { zL: e.zL, zD: e.zD } : {}) }])),
        voda: isto("voda") ? q.voda : m.voda != null ? { zid: m.vodaZid || "A", od: m.voda, do: m.voda } : null, struja: m.struja != null ? { zid: m.strujaZid || "A", x: m.struja } : null };
    if (isto("duzine") && q.kosine) out.kosine = q.kosine;
    if (isto("duzine") && q.zone) out.zone = Object.fromEntries(Object.entries(q.zone).map(([k, l]) => [k, l.filter(e => e.tip !== "voda" || isto("voda"))]));
    if (isto("plocice")) { out.plociceZidovi = q.plociceZidovi; out.obloga = Object.values(q.plociceZidovi).some(z => z.vrsta === "obloga"); }
    return out;
}
// šta mora da se pita posle učitavanja za izabrane zidove
export function pitanjaMerenja(p, niz, odg = {}) {
    const vode = vodeNa(p, niz), struje = strujeNa(p, niz), led = ledNa(p, niz), ima = (l, s) => l.some(e => e.sifra === s), fali = [];
    if (vode.length > 1 && (!ima(vode, odg.voda) || !ima(vode, odg.odvod))) fali.push("voda");
    if (struje.length && odg.ploca !== "ne" && !ima(struje, odg.ploca)) fali.push("ploca");
    if (!["mono", "tro", "ne"].includes(odg.strujaFaza)) fali.push("strujaFaza");
    if (led.length && !["prekidac", "bez"].includes(odg.led)) fali.push("led");
    const bezPlocica = niz.filter(k => !p.zidovi[k].plocice);                      // korisnik 23.12.: za svaki zid bez pločica se pita
    for (const k of bezPlocica) if (!["obloga", "nista", "plocice"].includes(odg["bez" + k])) fali.push("bez" + k);
    return { vode, struje, led, bezPlocica, fali };
}
// mere za p.mere + upozorenja; polja koja merenje pokriva uvek se postavljaju (i na prazno), ostala se ne diraju
// visina prostora: nizak zid (parapet, zidić ili zid niži od 2 m, a bar 300 mm niži od ostalih) nije plafon (25.12.)
const nizak = (z, H) => z.vrsta === "zidic" || (z.visina < 2000 && z.visina < H - 300);
export function visinaProstora(p, niz) {                                    // mm
    const Z = niz.map(k => p.zidovi[k]).filter(Boolean), sve = Object.values(p.zidovi).map(z => z.visina).filter(v => v > 0), na = Math.max(...Z.map(z => z.visina)), H = na < 2000 ? Math.max(na, ...sve) : na, puni = Z.filter(z => !nizak(z, H));
    return puni.length ? Math.min(...puni.map(z => z.visina)) : H;
}
export const nizakZid = (p, niz, k) => nizak(p.zidovi[k], visinaProstora(p, niz));
export function uMere(p, niz, odg = {}) {
    const upozorenja = [], slovo = k => "ABC"[niz.indexOf(k)], Z = niz.map(k => p.zidovi[k]), els = naZidovima(p, niz);
    const X = (e, v) => cm(v), sr = e => e ? X(e, e.sredina[0]) : null, po = s => els.find(e => e.sifra === s) || null;
    // vidljivi deo elementa na slobodnom zidu
    const deo = e => { const z = p.zidovi[e.zid], a = Math.max(e.x1, 0), b = Math.min(e.x2, z.sirina_goli_zid); return { zid: slovo(e.zid), od: X(e, a), sirina: cm(b - a) }; };
    const tip = (...t) => els.filter(e => t.includes(e.tip)).filter(e => deo(e).sirina > 0);
    const visine = Z.map(z => z.visina), niski = niz.filter(k => nizakZid(p, niz, k)), pune = niz.filter(k => !niski.includes(k)).map(k => p.zidovi[k].visina), m = { visina: cm(visinaProstora(p, niz)), oblik: ["ravna", "L", "U"][niz.length - 1], duzina: cm(Z[0].sirina_goli_zid) };
    if (Z[1]) m.duzina2 = cm(Z[1].sirina_goli_zid);
    if (Z[2]) m.duzina3 = cm(Z[2].sirina_goli_zid);
    for (const k of niski) upozorenja.push(`Zid ${k} je visok samo ${Math.round(p.zidovi[k].visina)} mm. Visina prostora je uzeta sa ostalih zidova, a na tom zidu nema visećih.`);
    if (pune.length && Math.max(...pune) - Math.min(...pune) > 0.5) upozorenja.push(`Zidovi nisu iste visine (${pune.map(Math.round).join(" / ")} mm) – računa se najmanja.`);
    for (let i = 1; i < niz.length; i++) { const u = (p.uglovi || {})[niz[i - 1] + niz[i]]; if (u != null && Math.abs(u - 90) >= 0.1) upozorenja.push(`Ugao ${niz[i - 1]}-${niz[i]} je ${String(u).replace(".", ",")}° – na dubini 600 mm ${u < 90 ? "nedostaje" : "ostaje"} oko ${Math.round(Math.abs(600 * Math.tan((90 - u) * Math.PI / 180)))} mm. Ormarići ostaju pravi.`); }
    // zubić: jedan prelaz ide u polja „Zubić u zidu“ (ista obrada kao u ručnom unosu), a sve preko toga u izMerenja.zubovi
    const zubovi = []; m.zubDubina = 0;
    niz.forEach(k => { const l = p.zidovi[k].zubici || [], iza = l.filter(q => q.d < -0.5), isp = l.filter(q => q.d > 0.5), opseg = q => `od ${Math.round(q.x1)} do ${Math.round(q.x2)} mm`;
        if (iza.length) upozorenja.push(`Zid ${k} ima zubić: iza nameštaja ostaje praznina ${iza.map(q => `${Math.round(q.d * -1)} mm (${opseg(q)})`).join(", ")}.`);
        if (!isp.length) return;
        upozorenja.push(`Zid ${k} ima zubić: mera ide od dubljeg dela. ${isp.map(q => `Korpusi ${opseg(q)} su plići za ${Math.round(q.d)} mm`).join(", ")}, a radna ploča se tu useca. Viseći idu od dela koji izlazi, a na dubljem delu su za toliko dublji.`);
        if (l.length === 2 && isp.length === 1 && !m.zubDubina) Object.assign(m, { zubZid: slovo(k), zubOd: cm(l[0].x2), zubDubina: cm(isp[0].d), zubDublja: isp[0] === l[0] ? "desno" : "levo", zubIzMerenja: true });
        else isp.forEach(q => zubovi.push({ vrsta: "zub", zid: slovo(k), x: cm(q.x1), sirina: cm(q.x2 - q.x1), dubina: cm(q.d), granica: cm(q.x1 > 1 ? q.x1 : q.x2) })); });
    niz.forEach(k => { const g = broj(p.zidovi[k].zub_levo) + broj(p.zidovi[k].zub_desno); if (g > 0.5) upozorenja.push(`Zid ${k} se u rasporedu računa ${Math.round(g)} mm duže, jer mera ide od dubljeg dela susednog zida.`); });
    // pločice: aplikacija ima jedne za sve zidove (najniža donja i najviša gornja ivica)
    // nizak zid (parapet) nema viseće, pa njegova gornja ivica pločica ne pomera viseće na ostalim zidovima
    const plZ = niz.filter(k => p.zidovi[k].plocice), plV = plZ.filter(k => !niski.includes(k)), plU = plV.length ? plV : plZ, T = plU.map(k => p.zidovi[k].plocice);
    if (!T.length) Object.assign(m, { plocice: null, plociceVisina: null, plociceVrh: null, plociceDebljina: null, plociceOdPoda: "ne" });
    else {
        const odPoda = T.some(t => t.od_poda || Math.min(t.p1_levo, t.p1_desno) < 50), dole = Math.min(...T.map(t => Math.min(t.p1_levo, t.p1_desno))), vrh = plV.length ? Math.max(...T.map(t => Math.max(t.p2_levo, t.p2_desno))) : (odPoda ? 850 : dole) + 600;
        const donja = odPoda ? Math.min(850, vrh - 300) : dole;
        Object.assign(m, { plocice: cm(donja), plociceVisina: cm(vrh - donja), plociceVrh: cm(vrh), plociceDebljina: cm(Math.max(...T.map(t => t.debljina))), plociceOdPoda: odPoda ? "da" : "ne" });
        if (T.some(t => Math.abs(t.p1_levo - T[0].p1_levo) > 2 || Math.abs(t.p2_levo - T[0].p2_levo) > 2 || !!t.od_poda !== !!T[0].od_poda)) upozorenja.push(`Pločice nisu iste na svim zidovima (${plU.map(k => { const t = p.zidovi[k].plocice; return `zid ${k}: ${Math.round(Math.min(t.p1_levo, t.p1_desno))} do ${Math.round(Math.max(t.p2_levo, t.p2_desno))} mm`; }).join(", ")}). Uzeta je najniža donja i najviša gornja ivica.`);
        if (T.some(t => Math.abs(t.p1_levo - t.p1_desno) > 2 || Math.abs(t.p2_levo - t.p2_desno) > 2)) upozorenja.push("Ivica pločica nije vodoravna.");
    }
    // po zidu: pločice iz merenja, a za zid bez pločica ono što je korisnik izabrao
    const plociceZidovi = {};
    niz.forEach(k => { const t = p.zidovi[k].plocice; plociceZidovi[slovo(k)] = t ? { vrsta: "plocice", debljina: cm(t.debljina), odPoda: !!t.od_poda || Math.min(t.p1_levo, t.p1_desno) < 50 } : { vrsta: odg["bez" + k] || "obloga", debljina: m.plociceDebljina || 1, odPoda: false }; });
    if (!T.length && Object.values(plociceZidovi).some(q => q.vrsta === "plocice")) { Object.assign(m, { plocice: 85, plociceVisina: 60, plociceVrh: 145, plociceDebljina: 1 }); upozorenja.push("Pločice tek dolaze: računa se od 850 do 1450 mm od poda, debljina 10 mm. Izmerite ponovo kad budu postavljene."); }
    // krajevi zida: koliko bočne pločice (i oštar ugao na dubini 600) uzimaju donjim elementima i do koje visine su te pločice
    const krajevi = {};
    niz.forEach(k => { const z = p.zidovi[k], L = broj(z.plocice_levo), D = broj(z.plocice_desno), visak = Math.max(0, z.sirina_goli_zid - z.slobodna_sirina - L - D), u = q => (p.uglovi || {})[q], ostar = v => v != null && v < 90 ? Math.tan((90 - v) * Math.PI / 180) : 0;
        const oL = ostar(u(z.levo_zid + k)), oD = ostar(u(k + z.desno_zid)), dl = oL + oD > 0 ? oL / (oL + oD) : 0.5, tl = (p.zidovi[z.levo_zid] || {}).plocice, td = (p.zidovi[z.desno_zid] || {}).plocice;
        krajevi[slovo(k)] = { L: cm(L + visak * dl), D: cm(D + visak * (1 - dl)), vrhL: L ? (tl ? cm(tl.p2_desno) : m.plociceVrh ?? 999) : 0, vrhD: D ? (td ? cm(td.p2_levo) : m.plociceVrh ?? 999) : 0, kosoL: cm(visak * dl), kosoD: cm(visak * (1 - dl)), ...(z.zub_levo || z.zub_desno ? { zL: cm(broj(z.zub_levo)), zD: cm(broj(z.zub_desno)) } : {}) }; });
    // priključci
    const vode = vodeNa(p, niz), voda = vode.length > 1 ? po(odg.voda) : vode[0] || null, odvod = vode.length > 1 ? po(odg.odvod) : null, sud = odvod || voda;
    Object.assign(m, { voda: sr(sud), vodaZid: sud ? slovo(sud.zid) : "A", vodaVisina: voda ? cm(voda.sredina[1]) : null, odvodVisina: odvod ? cm(odvod.sredina[1]) : null });
    const zonaV = e => { const q = e.zona || e; return { od: Math.min(q.x1, e.x1), do: Math.max(q.x2, e.x2) }; };
    let zona = null;                                                               // korpus sudopere obuhvata celu zonu; voda i odvod zajedno ako mogu u jedan korpus
    if (sud) { zona = zonaV(sud); if (odvod && voda && voda.zid === odvod.zid) { const v = zonaV(voda), a = Math.min(v.od, zona.od), b = Math.max(v.do, zona.do); if (b - a <= 1160) zona = { od: a, do: b }; else upozorenja.push("Voda i odvod su predaleko za jedan korpus – sudopera ide preko odvoda."); } zona = { zid: slovo(sud.zid), od: cm(zona.od), do: cm(zona.do) }; }
    const st = odg.ploca && odg.ploca !== "ne" ? po(odg.ploca) : null;
    Object.assign(m, { struja: sr(st), strujaZid: st ? slovo(st.zid) : "A", strujaVisina: st ? cm(st.sredina[1]) : null, strujaFaza: odg.strujaFaza || null });
    const as = tip("aspirator")[0] || null, led = ledNa(p, niz)[0] || null;
    Object.assign(m, { aspirator: sr(as), aspiratorZid: as ? slovo(as.zid) : "A", aspiratorVisina: as ? cm(as.sredina[1]) : null });
    Object.assign(m, { led: led ? (odg.led === "prekidac" ? "prekidac" : "bez") : "nema", ledOd: sr(led), ledZid: led ? slovo(led.zid) : "A" });
    // prepreke i otvori
    const stubovi = tip("stub");
    ["stub", "stub2"].forEach((q, i) => { const e = stubovi[i], d = e && deo(e); Object.assign(m, { [q + "Od"]: d ? d.od : null, [q + "Sirina"]: d ? d.sirina : 0, [q + "Dubina"]: e ? cm(e.viri) : null, [q + "Zid"]: d ? d.zid : "A" }); });
    if (stubovi.length > 2) upozorenja.push(`Raspored zna za 2 stuba, a izmereno ih je ${stubovi.length}.`);
    const doPoda = e => e.tip === "vrata" || e.y1 < 200, prozori = tip("prozor", "otvorz").filter(e => e.tip === "prozor" || !doPoda(e));
    ["prozor", "prozor2", "prozor3"].forEach((q, i) => { const e = prozori[i], d = e && deo(e); Object.assign(m, { [q + "Od"]: d ? d.od : null, [q + "Sirina"]: d ? d.sirina : 0, [q + "Parapet"]: e ? cm(e.y1) : null, [q + "Visina"]: e ? cm(e.y2 - e.y1) : null, [q + "Zid"]: d ? d.zid : "A" }); });
    m.prozora = Math.min(3, Math.max(1, prozori.length));
    if (prozori.length > 3) upozorenja.push(`Raspored zna za 3 prozora, a izmereno ih je ${prozori.length}.`);
    m.vrata = tip("vrata", "otvorz").filter(doPoda).map(e => ({ ...deo(e), visina: cm(e.y2) }));
    m.radijatori = tip("radijator").map(e => ({ ...deo(e), visina: cm(e.y2 - e.y1), odPoda: cm(e.y1) }));
    const ostalo = els.filter(e => !RASPORED_ZNA.has(e.tip));
    if (ostalo.length) upozorenja.push(`Raspored za sada ne zaobilazi: ${ostalo.map(e => `${e.ime} (${e.oznaka}, zid ${e.zid})`).join(", ")}.`);
    // crvene zone po zidu (cm; zazor je već u zoni): prozor, vrata, stub i radijator raspored zaobilazi sam; d0–d1 je koliko je od zida zauzeto po dubini
    const zone = {}, SVOJE = ["prozor", "vrata", "otvorz", "stub", "radijator", "kosina"];
    for (const e of els) { const q = e.zona; if (!q || SVOJE.includes(e.tip) || !deo(e).sirina) continue;
        const uZid = e.grupa === "otvor", zz = broj(e.zazor);
        (zone[slovo(e.zid)] = zone[slovo(e.zid)] || []).push({ s: e.sifra, o: e.oznaka, ime: e.ime, tip: e.tip, x1: cm(q.x1), x2: cm(q.x2), y1: cm(q.y1), y2: cm(q.y2), i1: cm(e.x1), i2: cm(e.x2), d0: cm(broj(e.od_zida) - zz), d1: uZid ? 0.1 : cm((e.viri == null ? 0 : broj(e.viri)) + zz), st: q.stranica === false, po: q.polica === false, le: q.lesonit === "otvor" ? "otvor" : q.lesonit === false ? "ne" : "da" }); }
    // kosina po zidu (cm, razmak je već u tačkama): gornja linija do koje sme lajsna ide od (x1, h1) do (x2, h2)
    const kosine = {};
    for (const e of els) if (e.tip === "kosina" && e.zona && e.zona.tacke && deo(e).sirina) { const [a, b] = e.zona.tacke; if (b[0] > a[0]) (kosine[slovo(e.zid)] = kosine[slovo(e.zid)] || []).push({ o: e.oznaka, ime: e.ime, x1: a[0] / 10, x2: b[0] / 10, h1: a[1] / 10, h2: b[1] / 10 }); }
    m.izMerenja = { krajevi, plociceZidovi, zone, kosine, ...(zubovi.length ? { zubovi } : {}), voda: zona, nepotvrdjeno: nepotvrdjeneMere(p, niz), prolaz: prolazIzZapisa(p), upozorenja: upozorenja.slice(), potpis: potpisMera(m, niz.length) };
    return { mere: m, upozorenja };
}
// pitanja iz koraka „Mere prostora“ koja merenje zamenjuje (ključevi iz koraciMera)
export const IZ_MERENJA = new Set(["visina", "duzina", "plocice", "voda", "struja", "led", "stubOd", "stub2Od", "aspirator", "prozorOd", "prozor2Od", "prozor3Od"]);

// ===== Korak 6: nepotvrđene mere i put unošenja =====
// šta nije potvrđeno na zidovima projekta: [{ sifra, ime, mere: ["opis – okvirno N mm"], otisak }]; otisak = vrednosti po kojima se vidi da li se kasnije nešto promenilo
const otisak = x => x.sifra && x.pravac ? [x.sirina_goli_zid, x.slobodna_sirina, x.visina].join("|") : [x.x1, x.x2, x.y1, x.y2, x.viri, x.od_zida].join("|");
export function nepotvrdjeneMere(p, zidovi) {
    const opis = (s, zid) => Object.entries(p.mere || {}).filter(([k, m]) => k.startsWith(s + "/") && (!zid || k.split("/").length === 2) && m && m.stanje !== "potvrdjeno" && m.stanje !== "nije_obavezno").map(([, m]) => `${String(m.opis || "").replace(/^[^:]*:\s*/, "")}${m.okvirno != null ? ` – okvirno ${Math.round(m.okvirno)} mm` : ""}`);
    return [...zidovi.map(k => p.zidovi[k]).filter(z => z && !z.potvrdjeno).map(z => ({ sifra: z.sifra, ime: `Zid ${z.sifra.slice(4)}`, mere: opis(z.sifra, true), otisak: otisak(z) })),
        ...p.elementi.filter(e => zidovi.includes(e.zid) && !e.potvrdjeno).map(e => ({ sifra: e.sifra, ime: `${e.ime} ${e.oznaka} (zid ${e.zid})`, mere: opis(e.sifra), otisak: otisak(e) }))];
}
// ono što je u novijem merenju kod kupca u međuvremenu potvrđeno, a vrednost je ostala ista, više ne zaustavlja krojnu
export function josNepotvrdjeno(lista, id, zapis) {
    if (!zapis || zapis.id !== id) return lista || [];
    const sada = new Map([...Object.values(zapis.zidovi), ...zapis.elementi].map(x => [x.sifra, x]));
    return (lista || []).flatMap(q => { const x = sada.get(q.sifra); if (!x || !x.potvrdjeno) return [q]; return otisak(x) === q.otisak ? [] : [{ ...q, mere: ["u novom merenju je potvrđeno, ali druga mera – prvo preuzmite nove mere u ovaj projekat"] }]; });
}
// put unošenja u cm; neizmerene mere ostaju null
const PROLAZI = { vrata: "Vrata", lift: "Lift", stepenice: "Stepenište", podest: "Podest", hodnik: "Hodnik sa skretanjem" };
export const prolazIzZapisa = p => (p.prolaz || []).filter(q => q && PROLAZI[q.tip]).map(q => ({ sifra: q.sifra, tip: q.tip, ime: PROLAZI[q.tip] + (q.naziv ? ` „${q.naziv}“` : ""), z: broj(q.zazor ?? 20) / 10, mere: Object.fromEntries(Object.entries(q.mere || {}).map(([k, v]) => [k, v == null ? null : v / 10])) }));
const MERE_PROLAZA = { vrata: ["s", "v"], lift: ["vs", "vv", "s", "d", "v"], stepenice: ["s", "v"], podest: ["s", "d"], hodnik: ["a", "b"] };
export const opisProlaza = q => { const m = k => Math.round(q.mere[k] * 10); return `${q.ime} (${q.tip === "lift" ? `vrata ${m("vs")} × ${m("vv")}, kabina ${m("s")} × ${m("d")} × ${m("v")}` : MERE_PROLAZA[q.tip].map(m).join(" × ")} mm)`; };
export const izmerenProlaz = q => MERE_PROLAZA[q.tip].every(k => q.mere[k] > 0);
// da li telo mera t = [š, d, v] (cm) prolazi, okrenuto na bilo koju stranu; razmak 20 mm sa strane i 20 mm gore je kao u MIST Merenju
export function prolazi(q, t, visina = Infinity) {
    const m = q.mere, z = 2 * q.z, polozaji = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(r => r.map(i => t[i]));   // [širina, dužina u smeru nošenja, visina]
    if (q.tip === "vrata" || q.tip === "stepenice") return polozaji.some(([s, , v]) => s <= m.s - z && v <= m.v - q.z);
    if (q.tip === "lift") return polozaji.some(([s, d, v]) => { if (s > Math.min(m.vs, m.s) - z || Math.min(d, v) > m.vv - q.z) return false;   // u kabini sme i da se nagne unazad
        for (let u = 0; u <= 90; u++) { const r = u * Math.PI / 180, c = Math.cos(r), n = Math.sin(r); if (d * c + v * n <= m.d - z + 1e-6 && d * n + v * c <= m.v - q.z + 1e-6) return true; } return false; });
    if (q.tip === "podest") return polozaji.some(([s, d, v]) => s <= m.s - z && d <= m.d - z && v <= visina - q.z);
    return polozaji.some(([s, d, v]) => { if (v > visina - q.z || s > d) return false; const a = m.a - z, b = m.b - z; if (s > Math.min(a, b)) return false;   // skretanje: najduže što može da se okrene oko ugla
        for (let u = 1; u < 90; u++) { const r = u * Math.PI / 180; if ((a * Math.cos(r) + b * Math.sin(r) - s) / (Math.sin(r) * Math.cos(r)) < d) return false; } return true; });
}

// ===== Korak 7: šta se promenilo od mera po kojima je projekat napravljen =====
// snimak vrednosti zidova projekta (mm); poredi se ceo snimak, pa preskočene revizije ne smetaju
const ZID_POLJA = { sirina_goli_zid: "širina zida", slobodna_sirina: "širina za donje elemente", sirina_iznad_plocica: "širina iznad pločica", visina: "visina", plocice_levo: "pločice levo (debljina)", plocice_desno: "pločice desno (debljina)" };
const PL_POLJA = { x1: "početak pločica", x2: "kraj pločica", p1_levo: "donja ivica pločica levo", p1_desno: "donja ivica pločica desno", p2_levo: "gornja ivica pločica levo", p2_desno: "gornja ivica pločica desno", debljina: "debljina pločica" };
const EL_POLJA = { x1: "leva strana", x2: "desna strana", y1: "donja strana", y2: "gornja strana", viri: "koliko viri (dubina)", od_zida: "razmak od zida" };
export function snimakMera(p, zidovi) {
    const s = {}, uzmi = (x, polja) => Object.fromEntries(Object.keys(polja).map(k => [k, x[k] == null ? null : Math.round(Number(x[k]) * 10) / 10]));
    for (const k of zidovi) { const z = p.zidovi[k]; if (!z) continue; s["ZID-" + k] = { t: "zid", z: k, n: `Zid ${k}`, v: uzmi(z, ZID_POLJA) }; if (z.plocice) s[`ZID-${k}/PLOCICE`] = { t: "plocice", z: k, n: `Pločice, zid ${k}`, v: uzmi(z.plocice, PL_POLJA) }; }
    for (const [u, v] of Object.entries(p.uglovi || {})) if ([...u].every(k => zidovi.includes(k))) s["UGAO-" + u] = { t: "ugao", z: u[1], n: `Ugao ${u[0]}-${u[1]}`, v: { stepeni: v } };
    for (const e of naZidovima(p, zidovi)) s[e.sifra] = { t: e.tip, z: e.zid, n: `${e.ime} ${e.oznaka}`, v: { ...uzmi(e, EL_POLJA), ...(e.tip === "kosina" && e.zona && e.zona.tacke ? { h1: Math.round(e.zona.tacke[0][1] + broj(e.zazor)), h2: Math.round(e.zona.tacke[1][1] + broj(e.zazor)) } : {}) } };
    for (const q of p.prolaz || []) s[q.sifra] = { t: "prolaz", n: (PROLAZI[q.tip] || "Prolaz") + (q.naziv ? ` „${q.naziv}“` : ""), v: { ...(q.mere || {}) } };
    return s;
}
// [{ sifra, zid, ime, polje, staro, novo }]; staro/novo null = dodato/uklonjeno. Širine zida koje su se promenile isto kao goli zid ne ponavljaju se
export function razlikeMera(staro, novo) {
    const out = [], NAZ = { ...ZID_POLJA, ...PL_POLJA, ...EL_POLJA, stepeni: "ugao", h1: "visina kosine levo", h2: "visina kosine desno", s: "širina", d: "dubina", v: "visina", vs: "širina vrata lifta", vv: "visina vrata lifta", a: "širina pre ugla", b: "širina posle ugla" };
    for (const sifra of new Set([...Object.keys(staro), ...Object.keys(novo)])) {
        const a = staro[sifra], b = novo[sifra], x = b || a, red = (polje, st, nv) => out.push({ sifra, zid: x.z || null, tip: x.t, ime: x.n, polje, staro: st, novo: nv });
        if (!a) { red("novo", null, true); continue; } if (!b) { red("uklonjeno", true, null); continue; }
        const raz = new Set([...Object.keys(a.v), ...Object.keys(b.v)].filter(k => (a.v[k] ?? null) !== (b.v[k] ?? null))); if (!raz.size) continue;
        const za = k => (b.v[k] ?? 0) - (a.v[k] ?? 0);
        if (x.t === "zid" && raz.has("sirina_goli_zid")) for (const k of ["slobodna_sirina", "sirina_iznad_plocica"]) if (Math.abs(za(k) - za("sirina_goli_zid")) < 0.5) raz.delete(k);
        if (x.t === "plocice") { const g = staro["ZID-" + x.z], h = novo["ZID-" + x.z]; if (raz.has("x2") && g && h && Math.abs(za("x2") - (h.v.sirina_goli_zid - g.v.sirina_goli_zid)) < 0.5) raz.delete("x2"); }
        if (raz.has("x1") && raz.has("x2") && Math.abs(za("x1") - za("x2")) < 0.5 && !["zid", "plocice"].includes(x.t)) { raz.delete("x2"); raz.delete("x1"); red("od levog ugla", a.v.x1, b.v.x1); }
        if (raz.has("y1") && raz.has("y2") && Math.abs(za("y1") - za("y2")) < 0.5 && x.t !== "kosina") { raz.delete("y2"); raz.delete("y1"); red("od poda", a.v.y1, b.v.y1); }
        if (x.t === "kosina") for (const k of ["y1", "y2"]) raz.delete(k);
        for (const k of raz) red(NAZ[k] || k, a.v[k] ?? null, b.v[k] ?? null);
    }
    return out;
}
export const tekstRazlike = r => { const m = v => v == null ? "nije mereno" : String(Math.round(v * 10) / 10).replace(".", ",") + (r.tip === "ugao" ? "°" : ""); return r.polje === "novo" ? "novo u merenju" : r.polje === "uklonjeno" ? "više ga nema" : `${r.polje}: ${m(r.staro)} → ${m(r.novo)}${r.tip === "ugao" ? "" : " mm"}`; };
