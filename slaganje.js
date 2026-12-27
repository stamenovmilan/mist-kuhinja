// 🧩 Slaganje odozgo (25.12.): korisnik postavi korpuse u tlocrt, aplikacija dopuni ostatak zida
import { jedanKorpus, rasporedIzPlana, uskladiZid, promeniSirinu, startZida, krajZida, saDekoMaskama, STUB_RAZMAK, RAZMAK_UGLA, STANDARD } from "./plan.js";
const r1 = v => Math.round(v * 10) / 10, NAJ = 15, VRATA_UGLA = 12;   // cm: uža rupa se zatvara, ne dobija svoj korpus
// [vrsta, naziv, širina, jedinstven u kuhinji, dozvoljene širine]
export const VRSTE_SLAGANJA = [["friz", "Frižider", null, "friz"], ["frizVisokar", "Ugradni frižider", null, "friz"], ["sudopera", "Sudopera", 80, "sudopera", [60, 80, 90, 100]], ["masina", "Mašina za sudove", 60, "masina", [45, 60]],
    ["sporet", "Šporet", null, "ploca"], ["rerna", "Ugradna rerna", null, "ploca"], ["ploca", "Ploča, fioke ispod", 60, "ploca", [60, 80, 90]], ["zica", "Žica", 30, "zica", [15, 20, 30, 40]], ["fiokar", "Fiokar", 60, null, [40, 45, 50, 60, 80, 90]],
    ["donji", "Korpus sa vratima", 60, null, [30, 40, 45, 50, 60, 80, 90]], ["otvorenaD", "Otvorena polica", 30, null, [20, 30, 40, 60]], ["visokar", "Ostava", 60, "visokar"], ["stub", "Stub sa uređajima", null, "stub"]];
const DEF = Object.fromEntries(VRSTE_SLAGANJA.map(v => [v[0], v]));
export const vrstaSl = v => DEF[v];
export const vrstaElementa = e => e.frizider || e.frizRam ? "friz" : e.sporet ? "sporet" : e.kolona ? "stub" : e.tip === "PLAKAR" ? (e.vrataPoVisini ? "frizVisokar" : e.otvoren ? null : "visokar") : e.uredjajPod ? null : e.masina ? "masina" : e.hasSink ? "sudopera" : e.rerna ? "rerna" : e.ploca ? "ploca" : e.zica ? "zica" : null;
// izbori rasporeda koji odgovaraju postavljenim korpusima
export function opcijeSlaganja(o, stavke) {
    const n = v => stavke.find(s => s.v === v), po = { ...o }, fr = n("friz") || n("frizVisokar"), kuv = n("sporet") || n("rerna") || n("ploca");
    if (fr) { po.frizider = fr.v === "friz" ? "samostojeci" : "ugradni"; po.frizZid = fr.zid; po.frizKraj = fr.x < 10 ? "levo" : "desno"; }
    if (n("stub")) { po.stubZid = n("stub").zid; if (kuv && kuv.v !== "ploca") { po.rerna = kuv.v === "sporet" ? "sporet" : "donji"; po.mikrotalasna = "ugradna"; } else po.rerna = "stub"; }
    else if (kuv) { po.rerna = kuv.v === "sporet" ? "sporet" : kuv.v === "rerna" ? "donji" : po.rerna === "stub" ? "stub" : "ne"; }
    if (n("masina")) po.masina = n("masina").s || 60;
    if (n("masina") && n("sudopera") && n("masina").zid === n("sudopera").zid) po.masinaStrana = n("masina").x + (n("masina").s || 60) / 2 < n("sudopera").x + (n("sudopera").s || 80) / 2 ? "levo" : "desno";   // redosled kako je korisnik poređao
    if (n("zica")) { po.zica = true; po.zicaSirina = n("zica").s || 30; }
    if (n("visokar")) po.visokar = true;
    if (n("sudopera")) po.sudoperaZid = n("sudopera").zid;
    if (kuv) po.plocaZid = kuv.zid;
    return po;
}
// auto = raspored koji bi aplikacija sama napravila (sa istim izborima). Vraća { raspored, poruke }
export function slozi(auto, stavke) {
    const ras = rasporedIzPlana(auto), poruke = [], ima = new Set(stavke.map(s => (DEF[s.v] || [])[3]).filter(Boolean)), uzorak = {};
    const siroko = e => e.sirina + (e.tip === "PLAKAR" || e.kolona ? 3.6 : 0), kopija = e => { const { x, x0, zid, ...q } = JSON.parse(JSON.stringify(e)); return q; };
    for (const z of auto.zidovi) for (const e of z.donjiRed) { const v = !e.deko && !e.stub && !(e.prazno && e.maska) && vrstaElementa(e); if (v && !uzorak[v]) uzorak[v] = { e, zid: z.kljuc }; }
    // delovi zida: između ugla, stubova, vrata…
    const delovi = [];
    for (const z of auto.zidovi) { let a = startZida(z); const kraj = krajZida(z), l = [];
        // pravo mesto ugla i stuba po meri zida (automatski raspored na kratkom zidu ume da bude duži od zida)
        for (const e of z.donjiRed.filter(e => e.stub || e.ugao)) { let x = e.x; if (e.ugao) x = e.slepoDesno === false ? startZida(z) : kraj - e.sirina; else if (e.stubX != null) { x = e.stubX - STUB_RAZMAK; if (x - startZida(z) < 3) x = startZida(z); }
            x = r1(x); if (x - a > 0.05) l.push({ a, b: x, st: [] }); l.push({ cvrst: kopija(e) }); a = r1(x + e.sirina); }
        if (kraj - a > 0.05) l.push({ a, b: r1(kraj), st: [] });
        l.forEach(d => { d.zid = z.kljuc; delovi.push(d); }); }
    const slob = delovi.filter(d => d.st), zbir = d => d.st.reduce((s, q) => s + q.w, 0);
    const napravi = s => { const u = uzorak[s.v]; let e; if (u) e = kopija(u.e); else if (s.v === "ploca") { e = jedanKorpus("fiokar", { sirina: s.s || 60 }); e.ploca = true; e.naziv = `Fiokar ispod ploče ${e.sirina}`; } else e = jedanKorpus(s.v, { sirina: s.s || (DEF[s.v] || [])[2] || 60 });
        delete e.jedan; delete e.x; if (s.s && !["friz", "sporet", "rerna", "stub", "frizVisokar"].includes(s.v) && Math.abs(e.sirina - s.s) > 0.05) promeniSirinu(e, s.s); return e; };
    // kad korpus koji je korisnik postavio ne staje, ugaoni pored njega se sužava: slepi deo i razmak ostaju, a vrata su najmanje 120 mm (korisnik 25.12.)
    const pocetni = new Map(), ugaoDo = d => { const l = delovi.filter(q => q.zid === d.zid), i = l.indexOf(d); return [[l[i - 1], "a"], [l[i + 1], "b"]].filter(([q]) => q && q.cvrst && q.cvrst.ugao && q.cvrst.tip === "DONJI").map(([q, str]) => ({ e: q.cvrst, str, ima: Math.max(0, r1(q.cvrst.sirina - (q.cvrst.slepoCm || 60) - RAZMAK_UGLA - VRATA_UGLA)) })); };
    const suziUgao = (d, treba) => { for (const { e, str, ima } of ugaoDo(d)) { const v = Math.min(ima, treba); if (v < 0.05) continue; if (!pocetni.has(e)) pocetni.set(e, e.sirina); promeniSirinu(e, r1(e.sirina - v)); if (str === "a") d.a = r1(d.a - v); else d.b = r1(d.b + v); treba = r1(treba - v); } return treba < 0.05; };
    const stavi = (d, q) => { d.st.push(q); d.st.sort((m, n) => m.x + m.w / 2 - n.x - n.w / 2); };
    for (const s of stavke) { let e; try { e = napravi(s); } catch (er) { continue; } e._moj = s.id; const w = siroko(e), c = s.x + w / 2;
        const blizu = (m, n) => Math.max(m.a - c, c - m.b, 0) - Math.max(n.a - c, c - n.b, 0), fali = q => r1(w - (q.b - q.a - zbir(q)));
        let d = slob.filter(q => q.zid === s.zid && fali(q) <= 0.05).sort(blizu)[0];
        if (!d) { d = slob.filter(q => q.zid === s.zid && fali(q) <= ugaoDo(q).reduce((z, u) => z + u.ima, 0) + 0.05).sort(blizu)[0]; if (d) suziUgao(d, fali(d)); }
        if (!d) { poruke.push(`${DEF[s.v][1]}: na tom zidu nema dovoljno mesta.`); continue; }
        stavi(d, { e, w, x: s.x, moj: true }); }
    // tačna mesta: bez preklapanja, uska rupa se zatvara
    const poravnaj = d => { const l = d.st; let p = d.a; for (const q of l) { q.x = Math.max(q.x, p); if (q.x - p < NAJ) q.x = p; p = q.x + q.w; } p = d.b; for (const q of [...l].reverse()) { if (q.x + q.w > p) q.x = p - q.w; if (p - q.x - q.w < NAJ && p === d.b) q.x = p - q.w; p = q.x; } l.forEach(q => { q.x = r1(q.x); }); };
    slob.forEach(poravnaj);
    const rupe = d => { const r = []; let p = d.a; for (const q of d.st) { r.push([p, q.x]); p = q.x + q.w; } r.push([p, d.b]); return r; };
    const gde = v => { for (const d of slob) for (const q of d.st) if (vrstaElementa(q.e) === v) return { zid: d.zid, x: q.x, w: q.w }; return null; };
    // mašina levo ili desno od sudopere: po izboru, a bez izbora kao u osnovnom rasporedu (korisnik 25.12.)
    const mS = (auto.opcije || {}).masinaStrana, mStrana = ["levo", "desno"].includes(mS) ? mS : uzorak.masina && uzorak.sudopera && uzorak.masina.e.x < uzorak.sudopera.e.x ? "levo" : "desno", dodjiDo = (a, b, w, x) => { const l = x - a, d = b - x - w; return Math.min(l, d) < 30 ? (l <= d ? a : b - w) : x; };
    const poStrani = v => mS && (v === "masina" || v === "sudopera");
    if (uzorak.sudopera && uzorak.masina && !ima.has("sudopera") && !ima.has("masina")) {                      // obe slaže aplikacija: idu zajedno, da za mašinu ostane mesto na pravoj strani
        for (const sir of [...new Set([uzorak.sudopera.e.sirina, 60])]) { const es = kopija(uzorak.sudopera.e), em = kopija(uzorak.masina.e); if (sir !== es.sirina) promeniSirinu(es, sir); const ws = siroko(es), wm = siroko(em), off = mStrana === "levo" ? wm : 0, c = uzorak.sudopera.e.x + uzorak.sudopera.e.sirina / 2; let naj = null;
            for (const d of slob) { if (d.zid !== uzorak.sudopera.zid) continue; for (const [a, b] of rupe(d)) { if (b - a < ws + wm - 0.05) continue; const x = dodjiDo(a, b, ws + wm, Math.min(Math.max(c - ws / 2 - off, a), b - ws - wm)), k = Math.abs(x + off + ws / 2 - c); if (!naj || k < naj.k) naj = { d, x, k }; } }
            if (naj) { stavi(naj.d, { e: es, w: ws, x: r1(naj.x + off) }); stavi(naj.d, { e: em, w: wm, x: r1(naj.x + (mStrana === "levo" ? 0 : ws)) }); ima.add("sudopera"); ima.add("masina"); break; } } }
    // uređaji koje korisnik nije postavio: najbliže mestu gde bi ih aplikacija stavila, mašina uz sudoperu, žica uz ploču
    for (const v of ["friz", "frizVisokar", "stub", "visokar", "sudopera", "sporet", "rerna", "ploca", "masina", "zica"]) { const u = uzorak[v]; if (!u || ima.has(DEF[v][3])) continue;
        const uz = v === "masina" ? gde("sudopera") : v === "sudopera" ? gde("masina") : v === "zica" ? gde("sporet") || gde("rerna") || gde("ploca") : null, zid = uz ? uz.zid : u.zid, c = uz ? uz.x + uz.w / 2 : u.e.x + u.e.sirina / 2;
        for (const sir of v === "sudopera" && u.e.sirina > 60 ? [u.e.sirina, 60] : [u.e.sirina]) { const e = kopija(u.e); if (sir !== e.sirina) promeniSirinu(e, sir); const w = siroko(e); let naj = null;
            for (const d of slob) for (const [a, b] of rupe(d)) { if (b - a < w - 0.05 || (v === "zica" && uz && d.zid !== zid)) continue; let x = Math.min(Math.max(c - w / 2, a), b - w); x = dodjiDo(a, b, w, x); const kriva = uz && poStrani(v) && d.zid === zid && (v === "masina") !== ((x + w / 2 < c) === (mStrana === "levo")), k = Math.abs(x + w / 2 - c) + (kriva ? 500 : 0) + (d.zid === zid ? 0 : 1000); if (!naj || k < naj.k) naj = { d, x, k, kriva }; }
            if (naj) { if (naj.kriva) poruke.push(`Mašina nije ${mStrana} od sudopere, jer na toj strani nema mesta. Pomerite ${v === "masina" ? "sudoperu" : "mašinu"}.`); stavi(naj.d, { e, w, x: r1(naj.x) }); ima.add(DEF[v][3]); break; } }
        if (!ima.has(DEF[v][3])) poruke.push(v === "zica" && uz ? "Žica: nema mesta uz rernu ili šporet, pa nije postavljena." : `${DEF[v][1]}: nije ostalo mesta, pa nije postavljeno.`); }
    let trebaFiokar = !stavke.some(s => s.v === "fiokar") && auto.zidovi.some(z => z.donjiRed.some(e => e.vrsta === "Fiokar" && !e.ploca && !e.stub));
    for (const z of ras.zidovi) { const red = [];
        for (const d of delovi.filter(q => q.zid === z.kljuc)) { if (d.cvrst) { red.push(d.cvrst); continue; }
            const niz = [], R = rupe(d), uUglu = q => /^Donji ugaoni/.test((q || {}).vrsta || "");
            R.forEach(([a, b], i) => { const g = r1(b - a); if (g >= NAJ) { const n = g < 60 ? 1 : Math.max(1, Math.round(g / 70)), sir = [...Array(n)].map((_, j) => r1(j < n - 1 ? Math.round(g / n) : g - Math.round(g / n) * (n - 1)));
                for (const w of sir) { const f = trebaFiokar && w >= 40 && w <= 100 && n > 0; if (f) trebaFiokar = false; const e = jedanKorpus(f ? "fiokar" : "donji", { sirina: w }); delete e.jedan; delete e.x; e._dop = i; niz.push(e); } }
                if (d.st[i]) niz.push(d.st[i].e); });
            const svi = delovi.filter(q => q.zid === z.kljuc), ix = svi.indexOf(d), L = (svi[ix - 1] || {}).cvrst, D = (svi[ix + 1] || {}).cvrst, mere0 = new Map(niz.map(e => [e, e.sirina]));
            let m, ost, mesto = r1(d.b - d.a);
            for (;;) {   // maske zavise i od suseda (ugao, stub), pa se posle svakog izostavljanja računaju ponovo
                niz.forEach(e => { if (Math.abs(e.sirina - mere0.get(e)) > 0.05) promeniSirinu(e, mere0.get(e)); });
                const sa = saDekoMaskama([L, ...niz, D].filter(Boolean), z); m = sa.slice(L ? sa.indexOf(L) + 1 : 0, D ? sa.indexOf(D) : sa.length);
                // maska oduzima mesto dopuni iz iste rupe, da korisnikov korpus ostane gde je stavljen
                let gr = []; const zatvori = () => { const f = gr.filter(e => e._dop != null), mm = gr.filter(e => e.deko && !e.visoki).reduce((s, e) => s + e.sirina, 0); if (f.length && mm) { const e = f.reduce((p, q) => q.sirina > p.sirina ? q : p); if (e.sirina - mm >= 15) promeniSirinu(e, e.sirina - mm); } gr = []; };
                for (const e of m) { if (!e.deko && e._dop == null) zatvori(); else gr.push(e); } zatvori();
                // razliku prvo primaju dopunjeni korpusi (150–1000 mm), pa tek onda ostali
                ost = r1(mesto - m.reduce((s, e) => s + e.sirina, 0)); for (const e of m.filter(q => q._dop != null)) { const nova = r1(Math.min(100, Math.max(15, e.sirina + ost))); ost = r1(ost - nova + e.sirina); if (nova !== e.sirina) promeniSirinu(e, nova); if (!ost) break; }
                if (ost) ost = uskladiZid(m, mesto);
                if (ost >= 15 && !niz.pun) { niz.pun = true; const e = jedanKorpus("donji", { sirina: Math.min(100, ost) }); delete e.jedan; delete e.x; e._dop = -1; niz.push(e); mere0.set(e, e.sirina); continue; }   // praznina: korpus, ne široka maska
                if (ost < -0.05 && !m.some(e => e._dop != null)) { const cuvani = m.filter(e => e._moj); cuvani.forEach(e => { e._mojS = e._moj; delete e._moj; }); ost = uskladiZid(m, mesto); cuvani.forEach(e => { e._moj = e._mojS; delete e._mojS; }); }
                if (ost >= -0.05 || !niz.length) break;
                if (!niz.some(e => e._dop != null) && ugaoDo(d).reduce((z, u) => z + u.ima, 0) >= -ost && suziUgao(d, r1(-ost))) { mesto = r1(d.b - d.a); continue; }   // mesto za deko maske daje ugaoni
                const k = [...niz].reverse(), e = k.find(q => q._dop != null) || k.find(q => !q._moj) || k[0]; niz.splice(niz.indexOf(e), 1);
                if (e._dop == null) poruke.push(`${e.naziv}: nema mesta zbog deko maski, pa je izostavljen.`);
            }
            for (const e of niz) if (e._moj && Math.abs(e.sirina - mere0.get(e)) > 0.05) poruke.push(`${e.naziv}: sužen sa ${Math.round(mere0.get(e) * 10)} na ${Math.round(e.sirina * 10)} mm da stanu deko maske.`);
            if (ost > 0.05) { const k = m[m.length - 1]; if (k && k.deko && !k.visoki) { m.pop(); ost = r1(ost + k.sirina); }   // završna maska i ostatak su jedna maska
                m.push({ prazno: true, maska: true, naziv: `Deko maska ${Math.round(ost * 10)} mm`, sirina: r1(ost) }); if (ost > 5) poruke.push(`Zid ${z.kljuc}: ostalo je ${Math.round(ost * 10)} mm, zatvara ga deko maska.`); }
            m.forEach(e => { delete e._dop; }); red.push(...m); }
        z.donjiRed = red; }
    for (const [e, w] of pocetni) if (w - e.sirina > 0.05) poruke.unshift(`Ugaoni korpus je sužen sa ${Math.round(w * 10)} na ${Math.round(e.sirina * 10)} mm da stane ono što ste postavili. Vrata su mu široka oko ${Math.round((e.sirina - (e.slepoCm || 60) - RAZMAK_UGLA) * 10)} mm.`);
    return { raspored: ras, poruke };
}
export const bezOznaka = ras => { for (const z of ras.zidovi) for (const e of z.donjiRed) delete e._moj; return ras; };

// ===== crtanje =====
const NS = "http://www.w3.org/2000/svg";
const S = (t, a, u, tekst) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a || {})) if (v != null) e.setAttribute(k, v); if (tekst != null) e.textContent = tekst; if (u) u.append(e); return e; };
// sličica korpusa spreda za paletu
export function slicica(v) {
    const s = S("svg", { viewBox: "0 0 60 60", "aria-hidden": "true" }), r = (x, y, w, h, x2 = {}) => S("rect", { x, y, width: w, height: h, rx: 1.5, fill: "none", stroke: "currentColor", "stroke-width": 2, ...x2 }, s), l = (x1, y1, x2, y2) => S("line", { x1, y1, x2, y2, stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" }, s), k = (cx, cy, q) => S("circle", { cx, cy, r: q, fill: "none", stroke: "currentColor", "stroke-width": 2 }, s);
    if (v === "friz" || v === "frizVisokar") { r(17, 4, 26, 52); l(17, 22, 43, 22); l(22, 12, 22, 17); l(22, 27, 22, 36); if (v === "frizVisokar") r(12, 2, 36, 56, { "stroke-dasharray": "3 3" }); }
    else if (v === "visokar") { r(17, 4, 26, 52); l(30, 4, 30, 56); l(27, 26, 27, 34); l(33, 26, 33, 34); }
    else if (v === "stub") { r(17, 4, 26, 52); r(20, 12, 20, 9); r(20, 24, 20, 15); l(17, 43, 43, 43); l(17, 49, 43, 49); }
    else { r(10, 18, 40, 36); if (v === "sudopera") { l(30, 18, 30, 54); r(18, 10, 24, 8); l(30, 10, 30, 4); l(30, 4, 36, 4); } else if (v === "masina") { l(10, 26, 50, 26); k(30, 40, 8); } else if (v === "sporet") { l(10, 26, 50, 26); [16, 25, 35, 44].forEach(x => k(x, 22, 1.5)); r(16, 31, 28, 17); l(14, 14, 24, 14); l(36, 14, 46, 14); } else if (v === "rerna") { r(15, 23, 30, 20); l(19, 28, 41, 28); l(10, 48, 50, 48); }
        else if (v === "ploca") { l(14, 14, 24, 14); l(36, 14, 46, 14); [26, 34, 43].forEach(y => l(10, y, 50, y)); } else if (v === "zica") { [26, 36, 46].forEach(y => { l(16, y, 44, y); l(16, y, 16, y - 5); l(44, y, 44, y - 5); }); [23, 30, 37].forEach(x => l(x, 22, x, 48)); } else if (v === "fiokar") [26, 34, 43].forEach(y => l(10, y, 50, y)); else if (v === "otvorenaD") l(10, 36, 50, 36); else { l(30, 18, 30, 54); l(26, 32, 26, 40); l(34, 32, 34, 40); } }
    return s;
}
// tlocrt: zidovi A, B, C onako kako stoje u prostoru, gledano odozgo
export function zraciZidova(zidovi) {
    const [a, b, c] = zidovi, L = z => z.duzina;
    if (!b) return { A: { o: [0, 0], u: [1, 0], n: [0, 1], L: L(a) } };
    if (!c && /čeoni/i.test(a.naziv || "")) return { A: { o: [0, 0], u: [1, 0], n: [0, 1], L: L(a) }, B: { o: [L(a), 0], u: [0, 1], n: [-1, 0], L: L(b) } };
    return { A: { o: [0, L(a)], u: [0, -1], n: [1, 0], L: L(a) }, B: { o: [0, 0], u: [1, 0], n: [0, 1], L: L(b) }, ...(c ? { C: { o: [L(b), 0], u: [0, 1], n: [-1, 0], L: L(c) } } : {}) };
}
const KRATKO = { friz: "Frižider", frizVisokar: "Frižider", sudopera: "Sudopera", masina: "Mašina", sporet: "Šporet", rerna: "Rerna", ploca: "Ploča", zica: "Žica", visokar: "Ostava", stub: "Stub" };
export function crtajTlocrt(plan, izabran) {
    const Z = zraciZidova(plan.zidovi), s = S("svg", { class: "sl-tlocrt", role: "group", "aria-label": "Prostor gledano odozgo" }), T = (k, x, d) => { const z = Z[k]; return [z.o[0] + z.u[0] * x + z.n[0] * d, z.o[1] + z.u[1] * x + z.n[1] * d]; };
    const sve = Object.entries(Z).flatMap(([k, z]) => [T(k, 0, 0), T(k, z.L, 0), T(k, 0, 110), T(k, z.L, 110)]), X = sve.map(q => q[0]), Y = sve.map(q => q[1]), x0 = Math.min(...X) - 34, y0 = Math.min(...Y) - 34, W = Math.max(...X) + 34 - x0, H = Math.max(...Y) + 34 - y0; s.setAttribute("viewBox", `${x0} ${y0} ${W} ${H}`); const f = Math.max(9, W / 42);
    const cetvor = (k, a, b, d0, d1, at, u = s) => S("polygon", { points: [T(k, a, d0), T(k, b, d0), T(k, b, d1), T(k, a, d1)].map(q => q.map(r1).join(",")).join(" "), ...at }, u);
    const natpis = (k, x, d, tekst, at = {}, u = s, siri = 999) => { const [px, py] = T(k, x, d), usp = Z[k].u[0] === 0, v = Math.min(f, siri * 1.7 / Math.max(3, tekst.length)); if (v < f * 0.45) return; S("text", { x: px, y: py + v * 0.35, "font-size": r1(v), "text-anchor": "middle", transform: usp ? `rotate(-90 ${r1(px)} ${r1(py)})` : null, ...at }, u, tekst); };
    const o = plan.opcije || {}, ploca = k => Number((STANDARD.dubineZidova || {})[k]) || 60, dubEl = (k, e) => e.stub ? (e.prepreka ? 12 : e.stubDubina) : e.frizider ? (e.frizDubina || 65) + 3 : ploca(k);
    const linija = (p, q, at) => S("line", { x1: r1(p[0]), y1: r1(p[1]), x2: r1(q[0]), y2: r1(q[1]), class: "sl-kota", ...at }, s);
    plan.zidovi.forEach((z, i) => { const k = z.kljuc; cetvor(k, i ? -10 : 0, z.duzina + (i < plan.zidovi.length - 1 ? 10 : 0), -10, 0, { class: "sl-zid" });   // zidovi su spojeni i u uglu
        for (const p of (o.prozori || []).filter(q => q.zid === k)) cetvor(k, p.x, p.x + p.sirina, -10, 0, { class: "sl-prozor" });
        natpis(k, z.duzina / 2, -22, `${plan.zidovi.length > 1 ? z.naziv + " · " : ""}${Math.round(z.duzina * 10)} mm`, { class: "sl-mera" });
        for (const e of z.donjiRed) { if (e.deko || e.sirina < 0.5) continue; const d = dubEl(k, e), a = e.x, b = e.x + e.sirina, moj = e._moj;
            const g = S("g", { class: "sl-el" + (moj ? " moj" : e.stub ? " prepreka" : "") + (moj && moj === izabran ? " izabran" : ""), "data-sl": moj || null, ...(moj ? { tabindex: 0, role: "button", "aria-label": e.naziv } : {}) }, s);
            cetvor(k, a, b, 0.5, d, {}, g); const v = vrstaElementa(e); natpis(k, (a + b) / 2, 22, e.stub ? (e.prepreka === "vrata" ? "vrata" : e.prepreka || "stub") : KRATKO[v] || (e.maska ? "" : e.ugao ? "Ugao" : e.drawerCount ? "Fioke" : "Vrata"), {}, g, e.sirina); if (!e.stub) natpis(k, (a + b) / 2, 44, String(Math.round(e.sirina * 10)), { class: "sl-sir" }, g, e.sirina); }
        // razmak u uglu zatvara maska u ravni frontova
        for (const [a, b] of [z.pocetak > 0 ? [z.pocetak - RAZMAK_UGLA, z.pocetak] : null, z.krajUgla > 0 ? [z.duzina - z.krajUgla, z.duzina - z.krajUgla + RAZMAK_UGLA] : null].filter(Boolean)) cetvor(k, a, b, ploca(k) - 5, ploca(k), { class: "sl-maska" });
        // dubina korpusa: po jedna mera za svaku različitu dubinu na zidu
        const bilo = new Set(); for (const e of [...z.donjiRed].sort((p, q) => q.sirina - p.sirina)) { const dub = e.frizider ? e.frizDubina || 65 : e.dubina; if (e.deko || e.maska || e.stub || e.ugao || !dub || e.sirina < 44 || bilo.has(dub)) continue; bilo.add(dub);
            const x = e.x + 4, p = T(k, x, 1), q = T(k, x, dubEl(k, e) - 1), kl = { class: "sl-kota" + (e._moj ? " tamna" : "") }; linija(p, q, kl); for (const d of [1, dubEl(k, e) - 1]) linija(T(k, x - 2, d), T(k, x + 2, d), kl);
            const [tx, ty] = T(k, x + 5, dubEl(k, e) / 2 + 1), v = Math.min(f * 0.75, 8); S("text", { x: r1(tx), y: r1(ty + v * 0.35), "font-size": r1(v), "text-anchor": "middle", transform: Z[k].u[0] === 0 ? null : `rotate(-90 ${r1(tx)} ${r1(ty)})`, class: "sl-dub" + (e._moj ? " tamna" : "") }, s, String(Math.round(dub * 10))); } });
    // zubić u zidu: deo koji izlazi vidi se kao zid, i preko poleđine korpusa koja se tu useca (korisnik 25.12.)
    for (const z of plan.zidovi) for (const q of (o.zubovi || []).filter(q => (q.zid || "A") === z.kljuc && q.dubina > 0 && q.sirina > 0)) { const a = Math.max(0, q.x), b = Math.min(z.duzina, q.x + q.sirina); if (b - a < 0.5) continue;
        cetvor(z.kljuc, a, b, -0.5, q.dubina, { class: "sl-zid sl-zub" }); natpis(z.kljuc, (a + b) / 2, q.dubina + 7, `zubić ${Math.round(q.dubina * 10)}`, { class: "sl-zub-t" }, s, Math.max(30, b - a)); }
    // slobodan prolaz između dva naspramna reda (najuže mesto)
    if (Z.A && Z.B && Z.C) { const red = k => plan.zidovi.find(z => z.kljuc === k).donjiRed.filter(e => !e.deko && e.sirina > 0.5).map(e => ({ d: dubEl(k, e), y: [T(k, e.x, 0)[1], T(k, e.x + e.sirina, 0)[1]].sort((p, q) => p - q) })), dA = red("A"), dC = red("C"), W2 = Math.abs(Z.C.o[0] - Z.A.o[0]); let n = null;
        const yB = Z.B.o[1] + ploca("B") + 8; for (const p of dA) for (const q of dC) { const y0 = Math.max(p.y[0], q.y[0], yB), y1 = Math.min(p.y[1], q.y[1]); if (y1 - y0 < 8) continue; const w = W2 - p.d - q.d; if (!n || w < n.w - 0.1) n = { w, y: (y0 + y1) / 2, x: Z.A.o[0] + p.d }; }
        if (n && n.w > 30) { linija([n.x, n.y], [n.x + n.w, n.y]); for (const x of [n.x, n.x + n.w]) linija([x, n.y - 3], [x, n.y + 3]); S("text", { x: r1(n.x + n.w / 2), y: r1(n.y - 4), "font-size": r1(f * 0.85), "text-anchor": "middle", class: "sl-mera" }, s, `prolaz ${Math.round(n.w * 10)}`); } }
    s.uZid = (cx, cy) => { const m = s.getScreenCTM(); if (!m) return null; const p = new DOMPoint(cx, cy).matrixTransform(m.inverse()); let naj = null;
        for (const [k, z] of Object.entries(Z)) { const x = (p.x - z.o[0]) * z.u[0] + (p.y - z.o[1]) * z.u[1], d = (p.x - z.o[0]) * z.n[0] + (p.y - z.o[1]) * z.n[1], van = Math.max(0, -x, x - z.L); if (d < -45 || d > 130 || van > 45) continue; const r = Math.abs(d - 30) + van; if (!naj || r < naj.r) naj = { zid: k, x: Math.min(z.L, Math.max(0, x)), r }; } return naj; };
    return s;
}
// ===== ekran =====
// o: { h, poruka, stavke, plan(stavke) → { plan, poruke }, sacuvaj(stavke), gotovo(), preskoci() }
export function ekranSlaganja(o) {
    const { h } = o; let st = o.stavke.slice(), izabran = null, bira = null, svg = null, plan = null;
    const okvir = h("div", { class: "sl-okvir" }), info = h("div", { class: "sl-info" }), paleta = h("div", { class: "sl-paleta" });
    const sirina = s => { const e = plan && plan.zidovi.flatMap(z => z.donjiRed).find(q => q._moj === s.id); return e ? e.sirina : s.s || DEF[s.v][2] || 60; };
    const osvezi = async (cuvaj = true) => { let r; try { r = o.plan(st); } catch (e) { console.error(e); o.poruka("Ovaj raspored ne može da se složi. Poslednja izmena je vraćena."); st = osvezi.pre || []; r = o.plan(st); }
        osvezi.pre = st.map(s => ({ ...s })); plan = r.plan; svg = crtajTlocrt(plan, izabran); okvir.replaceChildren(svg); crtajInfo(r.poruke); crtajPaletu(); if (cuvaj) await o.sacuvaj(st); };
    const postavi = (v, m, stari) => { const d = DEF[v]; let l = st; if (stari) { stari.zid = m.zid; stari.x = r1(m.x - sirina(stari) / 2); }
        else { const zam = d[3] && l.find(s => DEF[s.v][3] === d[3]); if (zam) { l = l.filter(s => s !== zam); if (zam.v !== v) o.poruka(`${DEF[zam.v][1]} je zamenjen: ${d[1]}.`); } const s = { id: "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), v, zid: m.zid, s: d[2] }; s.x = r1(m.x - (d[2] || 60) / 2); l = [...l, s]; izabran = s.id; }
        st = l; bira = null; osvezi(); };
    const skini = id => { st = st.filter(s => s.id !== id); izabran = null; osvezi(); };
    function crtajInfo(poruke) { const s = st.find(q => q.id === izabran), red = [];
        if (bira) red.push(h("p", {}, `${DEF[bira][1]}: dodirnite mesto na zidu.`));
        else if (s) { const d = DEF[s.v]; red.push(h("b", {}, d[1]), ...(d[4] || []).map(w => h("button", { class: "cip" + (Math.abs(sirina(s) - w) < 0.05 ? " aktivan" : ""), onclick: () => { s.s = w; osvezi(); } }, String(w * 10))), h("button", { class: "cip", onclick: () => skini(s.id) }, "🗑 Skini")); }
        else red.push(h("p", {}, st.length ? "Žuto ste postavili vi, plavo dopunjava aplikacija. Povucite žuti korpus da ga pomerite." : "Prevucite korpus odozdo na zid. Ostatak dopunjava aplikacija."));
        info.replaceChildren(h("div", { class: "sl-red" }, ...red), ...poruke.map(t => h("p", { class: "sl-poruka" }, "⚠ " + t))); }
    function crtajPaletu() { paleta.replaceChildren(...VRSTE_SLAGANJA.map(([v, t]) => { const n = st.filter(s => s.v === v).length, b = h("button", { type: "button", class: "sl-plocica" + (bira === v ? " aktivan" : ""), "data-vrsta": v }, slicica(v), h("span", {}, t), n ? h("i", {}, n > 1 ? `✓ ${n}` : "✓") : null); b.addEventListener("pointerdown", ev => vuci(ev, v, null, b)); b.addEventListener("click", ev => { if (ev.detail === 0) { bira = bira === v ? null : v; crtajPaletu(); crtajInfo([]); } }); return b; })); }
    // prevlačenje prstom ili mišem; kratak dodir = izbor. Paleta se i dalje pomera prstom levo-desno.
    function vuci(ev, v, stari, izvor) { if (ev.button > 0) return; if (ev.pointerType === "mouse") ev.preventDefault(); const x0 = ev.clientX, y0 = ev.clientY; let senka = null, vuce = false;
        const pomeri = e => { const dx = e.clientX - x0, dy = e.clientY - y0; if (!vuce) { if (Math.hypot(dx, dy) < 7) return; if (!stari && e.pointerType === "touch" && Math.abs(dx) > Math.abs(dy) * 1.4) { kraj(); return; } vuce = true; senka = h("div", { class: "sl-senka" }, slicica(v), h("span", {}, DEF[v][1])); document.body.append(senka); }
            e.preventDefault(); senka.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; const m = svg.uZid(e.clientX, e.clientY); senka.classList.toggle("moze", !!m); };
        const pusti = e => { const bilo = vuce; kraj(); if (!bilo) { if (stari) { izabran = izabran === stari.id ? null : stari.id; bira = null; osvezi(false); } else { bira = bira === v ? null : v; izabran = null; crtajPaletu(); crtajInfo([]); } return; }
            const m = svg.uZid(e.clientX, e.clientY); if (m) postavi(v, m, stari); else if (stari) skini(stari.id); };
        const kraj = () => { removeEventListener("pointermove", pomeri); removeEventListener("pointerup", pusti); removeEventListener("pointercancel", kraj); if (senka) senka.remove(); };
        if (stari) ev.preventDefault(); addEventListener("pointermove", pomeri, { passive: false }); addEventListener("pointerup", pusti); addEventListener("pointercancel", kraj); }
    okvir.addEventListener("pointerdown", ev => { const g = ev.target.closest && ev.target.closest("[data-sl]"), s = g && st.find(q => q.id === g.getAttribute("data-sl")); if (s && !bira) vuci(ev, s.v, s, g); });
    okvir.addEventListener("click", ev => { if (!bira) return; const m = svg.uZid(ev.clientX, ev.clientY); if (m) postavi(bira, m); });
    okvir.addEventListener("keydown", ev => { const g = ev.target.closest && ev.target.closest("[data-sl]"), s = g && st.find(q => q.id === g.getAttribute("data-sl")); if (!s) return; if (ev.key === "Delete") skini(s.id); else if (ev.key === "Enter") { izabran = s.id; osvezi(false); } });
    const el = h("section", { class: "karta sl-ekran" }, h("div", { class: "sl-vrh" }, h("h2", {}, "🧩 Složi kuhinju"), o.nazad ? h("button", { class: "sl-nazad", onclick: () => o.nazad() }, "↩ Povratak na raspored") : ""), h("div", { class: "sl-deo" }, h("div", { class: "sl-levo" }, okvir, info), paleta),
        h("div", { class: "sl-dugmad" }, h("button", { onclick: () => { st = []; izabran = bira = null; osvezi(); } }, "↺ Isprazni"), o.pametno ? h("button", { class: "sl-pametno", onclick: () => o.pametno(st, () => osvezi()) }, "🧠 Složi najbolje") : "", h("button", { class: "glavno", onclick: () => o.gotovo(st) }, "✓ Gotovo")));
    osvezi(false); return el;
}
