// 🔌 Instalacije (28.12.): gde treba utičnica, dovod ili prekidač – predlog po rasporedu, crtež po zidovima i podaci za PDF električara. Mere u cm: x od levog kraja zida, z od poda.
// Odluke korisnika: ugradni uređaj ima utičnicu u susednom korpusu (za svaki može „iza uređaja“); od poda (31.12.): uređaji dole, ploča, frižider i pop-up 400, iznad radne 1100, aspirator 2000 mm; iznad radne bar 300 mm u stranu od sudopere i ploče za kuvanje.
// izbor = p.struja: { [id]: { gde, x, z, skini } , dodate: [{ id, zid, x, z, vrsta, naziv }] }
import { STANDARD, SIRINA_PLOCE, mestoPopup, dekoPolica, ASP_NISA } from "./plan.js";
export const VRSTE_STRUJE = { uticnica: ["Utičnica", "#c2410c", "U"], dupla: ["Dupla utičnica", "#c2410c", "2U"], trofazna: ["Priključak za ploču", "#b91c1c", "3~"], led: ["LED dovod", "#a16207", "LED"], prekidac: ["Prekidač", "#6d28d9", "P"], tv: ["TV i internet", "#0f766e", "TV"], voda: ["Voda", "#1d4ed8", "V"], odvod: ["Odvod", "#475569", "O"] };
export const Z_STRUJE = { dole: 40, iznad: 110, aspirator: 200, frizider: 40 }, OD_VODE_I_PLOCE = 30;
// sudopera i ploča (šporet) na zidu: [od, do, naziv] u cm; utičnica iznad radne ploče stoji bar OD_VODE_I_PLOCE dalje
export function vodaIVatra(plan, z) {
    const w = SIRINA_PLOCE(plan.opcije), l = [];
    for (const q of z.donjiRed || []) {
        if (q.hasSink) { const s = q.sudX || { x: q.x + q.sirina / 2 - Math.min(q.sirina - 10, 76) / 2, w: Math.min(q.sirina - 10, 76) }; l.push([s.x, s.x + s.w, "sudopere"]); }
        if (q.sporet) l.push([q.x, q.x + q.sirina, "šporeta"]);
        if (q.plocaX) l.push([q.plocaX.x, q.plocaX.x + q.plocaX.w, "ploče za kuvanje"]);
        else if (q.ploca) { const a = q.plocaStrana === "levo" ? q.x + (q.plocaOdIvice || 0) : q.plocaStrana ? q.x + q.sirina - (q.plocaOdIvice || 0) - w : q.x + (q.sirina - w) / 2; l.push([a, a + w, "ploče za kuvanje"]); }
    } return l;
}
const doOpasnog = (l, x) => l.reduce((m, q) => { const d = Math.max(q[0] - x, x - q[1], 0); return !m || d < m.d ? { d, ime: q[2] } : m; }, null);
const r1 = v => Math.round(v * 10) / 10, OD_STRANICE = 10;                // u susednom korpusu: 100 mm od stranice ka uređaju
const pun = e => !e.deko && !e.prazno && !e.maska && !e.stub, uredjaj = e => !!(e.masina || e.rerna || e.mikrotalasna || e.sporet || e.vrataPoVisini);
const pocetnaNaziv = s => s.charAt(0).toUpperCase() + s.slice(1);
function susedni(red, e) {                                                 // korpus do uređaja: običan, pa sudopera, visoki, ugaoni; null = nema ga
    const i = red.indexOf(e), kand = [];
    for (const s of [-1, 1]) { let j = i + s; while (red[j] && (red[j].deko || red[j].maska && red[j].sirina < 10)) j += s; const q = red[j]; if (!q || !pun(q) || uredjaj(q) || q.sirina < 15) continue; if (Math.min(Math.abs(q.x - e.x - e.sirina), Math.abs(e.x - q.x - q.sirina)) > 12) continue; kand.push({ q, s, o: q.ugao ? 3 : q.tip === "PLAKAR" ? 2 : q.hasSink ? 1 : 0 }); }
    const k = kand.sort((a, b) => a.o - b.o)[0]; return k ? { x: k.s > 0 ? k.q.x + OD_STRANICE : k.q.x + k.q.sirina - OD_STRANICE, od: k.q.x + 2, do: k.q.x + k.q.sirina - 2 } : null;
}
export function predlogKuhinje(plan, m = {}) {
    const out = [], br = {}, o = plan.opcije || {}, dod = (tip, zid, x, z, vrsta, naziv, jos = {}) => { const n = br[tip] = (br[tip] || 0) + 1; out.push({ id: n === 1 ? tip : `${tip}${n}`, zid, x: r1(x), z: r1(z), vrsta, naziv, ...jos }); };
    const vrhRadne = STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina;
    const dva = (tip, z, e, ime, zIza) => { const s = susedni(z.donjiRed, e), sr = e.x + e.sirina / 2; dod(tip, z.kljuc, s ? s.x : sr, s ? Z_STRUJE.dole : zIza, "uticnica", ime, { mesta: { ...(s ? { sused: { x: r1(s.x), z: Z_STRUJE.dole, od: s.od, do: s.do } } : {}), iza: { x: r1(sr), z: zIza } }, gde: s ? "sused" : "iza" }); };
    const kuva = [], sudopere = plan.zidovi.flatMap(z => (z.donjiRed || []).filter(e => e.hasSink).map(e => [z, e]));
    // mašina za sudove se vezuje u sudoperi (korisnik 29.12.): dupla utičnica, druga slobodna za bojler ili filter; voda i odvod su zajednički
    const masinaKodSudopere = (z, e) => { const naj = sudopere.map(([w, s]) => ({ w, s, d: w === z ? Math.abs(s.x + s.sirina / 2 - e.x - e.sirina / 2) : 1e4 })).sort((a, b) => a.d - b.d)[0]; if (!naj) { dva("masina", z, e, "Mašina za sudove", Z_STRUJE.dole); return; }
        const { w, s } = naj, desno = w === z && e.x > s.x, x = desno ? s.x + s.sirina - OD_STRANICE : s.x + OD_STRANICE, sr = e.x + e.sirina / 2, sused = { x: r1(x), z: Z_STRUJE.dole, od: s.x + 2, do: s.x + s.sirina - 2 };
        dod("masina", w.kljuc, x, Z_STRUJE.dole, "dupla", "Mašina za sudove i slobodna (bojler, filter)", { mesta: { sused, ...(w === z ? { iza: { x: r1(sr), z: Z_STRUJE.dole } } : {}) }, gde: "sused" }); };
    const imaMasinu = plan.zidovi.some(z => (z.donjiRed || []).some(e => e.masina)), imeVode = "Voda (topla i hladna" + (imaMasinu ? ", ventil za mašinu" : "") + ")", imeOdvoda = "Odvod" + (imaMasinu ? " (sudopera i mašina)" : "");
    for (const z of plan.zidovi) for (const e of z.donjiRed || []) {
        const sr = e.x + e.sirina / 2;
        if (e.masina) masinaKodSudopere(z, e);
        if (e.sporet) { kuva.push([z.kljuc, e]); dod("ploca", z.kljuc, sr, Z_STRUJE.dole, "trofazna", "Šporet"); }
        const nise = (e.delovi || []).filter(d => d.deo === "nise"), n0 = nise.length ? STANDARD.nogice + (nise[0].z0 || 0) : 0, nh = nise.reduce((a, d) => a + d.visina, 0);
        if (e.rerna) dva("rerna", z, e, "Rerna", e.kolona ? r1(n0 + (e.mikrotalasna ? 0.3 : 0.5) * nh) : Z_STRUJE.dole);
        if (e.mikrotalasna) dva("mikro", z, e, "Mikrotalasna", e.kolona ? r1(n0 + (e.rerna ? 0.8 : 0.5) * nh) : Z_STRUJE.dole);
        if (e.tip === "PLAKAR" && e.vrataPoVisini) dva("friz", z, e, "Ugradni frižider", Z_STRUJE.frizider);
        if (e.prazno && (e.frizRam || e.frizider)) dod("friz", z.kljuc, sr, Z_STRUJE.frizider, "uticnica", "Samostojeći frižider");
        if (e.ploca || e.plocaX) { const sr = e.plocaX ? r1(e.plocaX.x + e.plocaX.w / 2) : e.x + e.sirina / 2; kuva.push([z.kljuc, e]); const im = typeof m.struja === "number" && (m.strujaZid || "A") === z.kljuc; dod("ploca", z.kljuc, im ? m.struja : sr, im && m.strujaVisina > 0 ? m.strujaVisina : Z_STRUJE.dole, "trofazna", "Ploča za kuvanje" + (m.strujaFaza === "tro" ? " (trofazna)" : m.strujaFaza === "mono" ? " (monofazna, poseban vod)" : ""), im ? { izMerenja: true } : {}); }
        if (e.hasSink) { const im = typeof m.voda === "number" && (m.vodaZid || "A") === z.kljuc; dod("voda", z.kljuc, im ? m.voda : sr, m.vodaVisina > 0 ? m.vodaVisina : 55, "voda", imeVode, im ? { izMerenja: true } : {}); dod("odvod", z.kljuc, im ? m.voda : sr, m.odvodVisina > 0 ? m.odvodVisina : 45, "odvod", imeOdvoda, im ? { izMerenja: true } : {}); }
    }
    for (const z of plan.zidovi) for (const e of z.gornjiRed || []) if (e.aspirator) { const im = typeof m.aspirator === "number" && (m.aspiratorZid || "A") === z.kljuc, d = e.zOd ?? vrhRadne + STANDARD.razmak; dod("aspirator", z.kljuc, im ? m.aspirator : dekoPolica(e) ? r1(e.x + e.sirina - OD_STRANICE) : e.x + e.sirina / 2, im && m.aspiratorVisina > 0 ? m.aspiratorVisina : Math.max(d + (dekoPolica(e) ? ASP_NISA + 8 : 5), Math.min(d + e.visina - 5, Z_STRUJE.aspirator)), "uticnica", "Aspirator", im ? { izMerenja: true } : {}); }
    // iznad radne ploče: za male aparate, van ploče za kuvanje i sudopere, i van prozora
    const prozori = (o.prozori || []).filter(q => q && q.sirina > 0 && (q.parapet ?? 90) < Z_STRUJE.iznad + 8);
    let rezerva = null, imaGore = false;
    for (const z of plan.zidovi) {
        const l = (z.donjiRed || []).filter(e => e.tip === "DONJI" && pun(e) && !e.ploca && !e.sporet && !e.hasSink && !(z.donjiRed || []).some(q => q.plocaX && q.plocaX.x < e.x + e.sirina - 3 && q.plocaX.x + q.plocaX.w > e.x + 3)).map(e => [e.x, e.x + e.sirina]).sort((a, b) => a[0] - b[0]), kom = [];
        for (const [a, b] of l) { const p = kom[kom.length - 1]; if (p && a - p[1] < 4) p[1] = b; else kom.push([a, b]); }
        const slob = kom.flatMap(k => prozori.filter(q => (q.zid || "A") === z.kljuc).reduce((a, q) => a.flatMap(([x, y]) => q.x >= y || q.x + q.sirina <= x ? [[x, y]] : [[x, q.x - 5], [q.x + q.sirina + 5, y]]), [k])).filter(([a, b]) => b - a >= 30), opasno = vodaIVatra(plan, z), dalje = slob.flatMap(k => opasno.reduce((a, q) => a.flatMap(([x, y]) => q[0] - OD_VODE_I_PLOCE >= y || q[1] + OD_VODE_I_PLOCE <= x ? [[x, y]] : [[x, q[0] - OD_VODE_I_PLOCE], [q[1] + OD_VODE_I_PLOCE, y]]), [k])).filter(([a, b]) => b - a >= 10);
        for (const [a, b] of slob) for (let x = a + 5; x <= b - 5; x += 1) { const d = (doOpasnog(opasno, x) || { d: 999 }).d; if (!rezerva || d > rezerva.d) rezerva = { d, x, z: z.kljuc }; }
        if (dalje.length) imaGore = true;
        for (const [a, b] of dalje) for (let n = b - a > 160 ? 2 : 1, i = 0; i < n; i++) dod("gore", z.kljuc, a + (b - a) * (i + 0.5) / n, Z_STRUJE.iznad, "dupla", "Iznad radne ploče (mali aparati)");
    }
    if (!imaGore && rezerva) dod("gore", rezerva.z, rezerva.x, Z_STRUJE.iznad, "dupla", "Iznad radne ploče (mali aparati)");   // tesna kuhinja: najdalje moguće mesto, a provera kaže da je preblizu
    const pop = o.popupSuko && mestoPopup(plan), zauzeto = pop && out.some(q => q.zid === pop.z.kljuc && Math.abs(q.z - Z_STRUJE.dole) < 10 && q.x > pop.e.x && q.x < pop.e.x + pop.e.sirina); if (pop) dod("popup", pop.z.kljuc, pop.x, Z_STRUJE.dole + (zauzeto ? 20 : 0), "uticnica", "Dovod za pop-up šuko");   // na zidu iza korpusa koji je korisnik izabrao (30.12.)
    const sLed = plan.zidovi.map(z => [z, (z.gornjiRed || []).filter(e => e.led)]).filter(([, l]) => l.length);
    sLed.forEach(([z, l], i) => { const im = i === 0 && m.led && m.led !== "nema" && typeof m.ledOd === "number", zz = im ? m.ledZid || "A" : z.kljuc, x = im ? m.ledOd : l[0].x + OD_STRANICE, asp = !im && (z.gornjiRed || []).find(dekoPolica);   // LED napajanje u korpusu aspiratora, iza deko police koja se vadi (korisnik 31.12.)
        if (asp) { const d = asp.zOd ?? vrhRadne + STANDARD.razmak; dod("led", zz, r1(asp.x + OD_STRANICE), Math.max(d + ASP_NISA + 8, Math.min(d + asp.visina - 5, Z_STRUJE.aspirator)), "led", "LED ispod visećih (u korpusu aspiratora)"); }
        else dod("led", zz, x, vrhRadne + STANDARD.razmak + 5, "led", "LED ispod visećih", im ? { izMerenja: true } : {}); if (!i) dod("prekidac", zz, x, Z_STRUJE.iznad, "prekidac", "Prekidač za LED"); });
    return out;
}
export function predlogGarderobera(plan) {
    const out = []; let tv = 0;
    for (const z of plan.zidovi) { const l = z.korpusi.filter(k => !k.slepi && k.vrsta !== "tv"); if (l.length) out.push({ id: "led" + z.kljuc, zid: z.kljuc, x: r1(l[0].x + OD_STRANICE), z: r1((l[0].T != null ? l[0].visK : plan.H) - 12), vrsta: "led", naziv: "LED u korpusima" });
        for (const k of z.korpusi) if (k.vrsta === "tv") { const s = k.x + k.sirina / 2, v = r1((plan.cokla || 10) + k.tvDonja + Math.min(45, k.tvOtvor / 2)), n = tv++ ? tv : ""; out.push({ id: "tvU" + n, zid: z.kljuc, x: r1(s - 6), z: v, vrsta: "dupla", naziv: "TV niša" }, { id: "tvA" + n, zid: z.kljuc, x: r1(s + 6), z: v, vrsta: "tv", naziv: "TV antena i internet" }); } }
    return out;
}
// ===== Svi ostali projekti (29.12.): plan za instalacije pravi se iz pravih ploča modela (TV set, cipelar, obloga, jedan korpus, SketchUp) =====
// elementi: [{ naziv, kljuc, zid, x, delovi: [{ box: [x0, x1, y0, y1, z0, z1] }], obloga?, tv? }]; zid "_" = položaj u prostoru, pa se nađe najbliži zid
const NIJE_KORPUS = /^(fioka|component|group)|radna ploča|lajsn|cokl|deko mask/i;
function telaModela(zidovi, elementi) {
    const po = Object.fromEntries(zidovi.map(z => [z.kljuc, []])), sve = [];
    elementi.forEach((e, i) => {
        const w = zidovi.find(z => z.kljuc === e.zid) || { pocetak: [0, 0], pravac: [1, 0], normala: [0, 1] }, x0 = w.kljuc ? Number(e.x) || 0 : 0, kut = (e.delovi || []).filter(d => d.box).map(d => d.box); if (!kut.length) return;
        const T = (x, y, z) => [w.pocetak[0] + w.pravac[0] * (x0 + x) + w.normala[0] * y, w.pocetak[1] + w.pravac[1] * (x0 + x) + w.normala[1] * y, z], ob = [0, 1, 2, 3, 4, 5].map(k => (k % 2 ? Math.max : Math.min)(...kut.map(b => b[k])));
        const na = (z, b) => { const l = [T(b[0], b[2], 0), T(b[1], b[3], 0)].map(p => [0, 1].map(k => { const o = k ? z.normala : z.pravac; return (p[0] - z.pocetak[0]) * o[0] + (p[1] - z.pocetak[1]) * o[1]; })); return [Math.min(l[0][0], l[1][0]), Math.max(l[0][0], l[1][0]), Math.min(l[0][1], l[1][1]), Math.max(l[0][1], l[1][1]), b[4], b[5]]; };
        const kl = e.kljuc || "m" + i, z = w.kljuc ? w : zidovi.map(z => ({ z, o: na(z, ob) })).filter(q => q.o[1] > 1 && q.o[0] < q.z.duzina - 1 && q.o[2] > -8 && q.o[2] < 25).sort((a, b) => Math.round(a.o[2] - b.o[2]) || (a.o[3] - a.o[2]) - (b.o[3] - b.o[2])).map(q => q.z)[0];
        const o = z && na(z, ob), t = { kl, T, ob, kut, zid: z ? z.kljuc : null, sir: z ? o[1] - o[0] : ob[1] - ob[0], obloga: !!e.obloga, sitno: !e.tv && NIJE_KORPUS.test(String(e.naziv || "").replace(/^MiSt – /, "")) }; sve.push(t); if (!z || e.obloga) return;
        const l = kut.map(b => na(z, b)); Object.assign(t, { a: o[0], b: o[1], d: o[4], g: o[5], ime: String(e.naziv || "element").replace(/^MiSt – /, ""), tv: e.tv || null, okvir: e.okvir || null, dub: o[3] - o[2],
            stranice: l.filter(b => b[1] - b[0] < 4.5 && b[2] < 12 && b[3] - b[2] > 8), police: l.filter(b => b[5] - b[4] < 4.5 && b[2] < 12 && b[3] - b[2] > 8), frontovi: l.filter(b => b[3] - b[2] < 4.5 && b[2] > 8 && b[1] - b[0] > 8 && b[5] - b[4] > 8) });
        if (t.tv || !NIJE_KORPUS.test(t.ime)) po[z.kljuc].push(t);
    });
    return { po, sve };
}
export function planModela(zidovi, elementi, H) {
    const { po, sve } = telaModela(zidovi, elementi);
    return { tip: "model", H, zidovi: zidovi.map(z => ({ ...z, naziv: pocetnaNaziv(z.naziv || "zid"), tela: po[z.kljuc].sort((a, b) => a.a - b.a) })), sve };
}
/** Garderober: predlog i provera ostaju po korpusima, a model daje providni 3D i elemente koji nisu korpusi (cipelar, element po meri) */
export function saModelom(plan, model) {
    const { po, sve } = telaModela(model.zidovi, model.elementi);
    return { ...plan, sve, zidovi: plan.zidovi.map(z => ({ ...(model.zidovi.find(q => q.kljuc === z.kljuc) || {}), ...z, tela: (po[z.kljuc] || []).filter(t => !/:(g|L)(:|$)/.test(t.kl) && !/^Deko lajsne/.test(t.ime)) })) };
}
const udaraStranicu = (t, x, z, w) => t.stranice.find(b => x > b[0] - w && x < b[1] + w && z > b[4] - w && z < b[5] + w), udaraPolicu = (t, x, z, w) => t.police.find(b => x > b[0] - 1 && x < b[1] + 1 && z > b[4] - w && z < b[5] + w);
export function predlogModela(plan) {
    const out = [], br = {};
    for (const z of plan.zidovi) {
        const dod = (tip, x, v, vrsta, naziv) => { const n = br[tip] = (br[tip] || 0) + 1, zauzeto = (a, b) => out.some(q => q.zid === z.kljuc && Math.abs(q.x - a) < 8.2 && Math.abs(q.z - b) < 8.2) || z.tela.some(t => udaraStranicu(t, a, b, 6) || vrsta !== "led" && udaraPolicu(t, a, b, 4.2)); let nx = x, nz = v;
            trazi: for (const dz of [0, 6, -6, 12, -12]) for (let k = 0; k <= 60; k += 2) for (const s of [1, -1]) { const a = x + k * s; if (a > 3 && a < z.duzina - 3 && v + dz > 5 && !zauzeto(a, v + dz)) { nx = a; nz = v + dz; break trazi; } }
            out.push({ id: n === 1 ? tip : tip + n, zid: z.kljuc, x: r1(nx), z: r1(nz), vrsta, naziv }); };
        for (const t of z.tela) { const sr = (t.a + t.b) / 2, vs = (t.d + t.g) / 2;
            if (t.tv === "maska") { dod("tvU", sr - 6, vs, "dupla", "Iza TV-a"); dod("tvA", sr + 6, vs, "tv", "TV antena i internet"); dod("led", t.b - 15, vs, "led", "LED oko maske TV-a"); }
            else if (t.tv === "polica") dod("led", sr, t.g - 20, "led", "LED u polici");
            else if (t.tv === "boks") dod("boks", sr, vs, "dupla", "U boksu (risiver, konzola)");
            else if (t.tv === "lamele") { if (t.g - t.d > 60) dod("lam", Math.min(t.b - 6, t.a + 47.7), t.d + 47.5, "uticnica", "U lamelama"); }
            else if (!t.tv) { const n = t.ime, uz = () => { const s = z.tela.filter(q => q !== t && !q.tv && q.d < 25 && !/mašin|rern|frižider|mikro/i.test(q.ime) && Math.min(Math.abs(q.a - t.b), Math.abs(t.a - q.b)) < 12)[0]; return s ? (s.a >= t.b - 1 ? s.a + OD_STRANICE : s.b - OD_STRANICE) : sr; };
                if (/sudoper/i.test(n)) { dod("voda", sr, 55, "voda", "Voda (topla i hladna)"); dod("odvod", sr, 45, "odvod", "Odvod"); }
                if (/mašin\S* za sud|mašina/i.test(n)) { const s = z.tela.filter(q => /sudoper/i.test(q.ime)).sort((a, b) => Math.abs(a.a - t.a) - Math.abs(b.a - t.a))[0]; if (s) dod("masina", s.a < t.a ? s.b - OD_STRANICE : s.a + OD_STRANICE, Z_STRUJE.dole, "dupla", "Mašina za sudove i slobodna (bojler, filter)"); else dod("masina", uz(), Z_STRUJE.dole, "uticnica", "Mašina za sudove"); }
                if (/rern/i.test(n)) dod("rerna", uz(), Z_STRUJE.dole, "uticnica", "Rerna");
                if (/mikrotalas/i.test(n)) dod("mikro", uz(), Z_STRUJE.dole, "uticnica", "Mikrotalasna");
                if (/frižider/i.test(n) && !/iznad|mask/i.test(n)) dod("friz", uz(), Z_STRUJE.frizider, "uticnica", "Frižider");
                if (/ploča iznad|ploč\S* za kuvanje|za ploču/i.test(n)) dod("ploca", sr, Z_STRUJE.dole, "trofazna", "Ploča za kuvanje");
                if (/aspirator/i.test(n)) dod("aspirator", sr, Math.max(t.d + 6, Math.min(t.g - 6, Z_STRUJE.aspirator)), "uticnica", "Aspirator"); } }
    }
    return out;
}
// predlog + ono što je korisnik promenio; iste tačke se razmaknu da se vide i mogu da stanu jedna do druge
export function stavkeStruje(plan, izbor = {}, m = {}) {
    const l = (plan.tip === "model" ? predlogModela(plan) : plan.tip === "garderober" ? predlogGarderobera(plan) : predlogKuhinje(plan, m)).filter(q => !(izbor[q.id] || {}).skini).map(q => { const v = izbor[q.id] || {}, g = q.mesta && q.mesta[v.gde] ? v.gde : q.gde, t = q.mesta ? q.mesta[g] : q; return { ...q, gde: g, x: v.x ?? t.x, z: v.z ?? t.z, od: t.od, do: t.do, rucno: v.x != null || v.z != null }; });
    l.push(...(izbor.dodate || []).filter(q => plan.zidovi.some(z => z.kljuc === q.zid)).map(q => ({ ...q, naziv: q.naziv || VRSTE_STRUJE[q.vrsta][0], dodata: true })));
    l.forEach((q, i) => { if (q.rucno || q.dodata || q.vrsta === "voda" || q.vrsta === "odvod") return; for (let k = 0; k < 6; k++) { const s = l.find((p, j) => j < i && p.zid === q.zid && Math.abs(p.x - q.x) < 8 && Math.abs(p.z - q.z) < 8); if (!s) break; const n = s.x + 8.5; q.x = r1(q.do != null && n > q.do ? s.x - 8.5 : n); } });
    for (const z of plan.zidovi) for (const q of l) if (q.zid === z.kljuc) q.x = r1(Math.max(2, Math.min(z.duzina - 2, q.x)));
    const red = l.sort((a, b) => plan.zidovi.findIndex(z => z.kljuc === a.zid) - plan.zidovi.findIndex(z => z.kljuc === b.zid) || a.x - b.x || a.z - b.z); red.forEach((q, i) => { q.br = i + 1; q.uElementu = gdeJe(plan, q); }); return red;
}
export function obrisi(plan, zid) {                                        // korpusi zida kao pravougaonici: [x0, x1, z0, z1, naziv]
    const z = plan.zidovi.find(q => q.kljuc === zid), out = []; if (!z) return out;
    const dod = (z.tela || []).map(t => [t.a, t.b, t.d, t.g, t.ime, t.sta || ""]); if (plan.tip === "model") return dod;
    if (plan.tip === "garderober") return z.korpusi.map(k => [k.x, k.x + k.sirina, plan.cokla || 10, k.T != null ? k.visK : plan.H, k.slepi ? "Ugao" : k.vrsta === "tv" ? "TV niša" : `Korpus ${k.i + 1}`]).concat(dod);
    const sl = plan.zidovi.length > 1 ? z.kljuc : "", N = STANDARD.nogice, vR = N + STANDARD.donjiVisina, dno = vR + STANDARD.radnaDebljina + STANDARD.razmak; let n = 0;
    for (const e of z.donjiRed || []) { if (e.deko || e.maska || e.stub && !pun(e)) { if (!e.deko) n++; continue; } n++; out.push([e.x, e.x + e.sirina, e.prazno ? 0 : N, e.prazno ? (e.frizRam || e.frizider ? Number(e.frizVisina) || 186 : 85) : e.tip === "PLAKAR" ? N + e.visina : vR, `${sl}D${n}`, e.hasSink ? "sudopera" : e.frizRam || e.frizider || e.vrataPoVisini ? "frižider" : e.masina ? "mašina" : e.sporet ? "šporet" : e.rerna ? "rerna" : e.mikrotalasna ? "mikro" : e.ploca ? "ploča" : ""]); }
    n = 0; for (const e of z.gornjiRed || []) { if (e.deko) continue; n++; out.push([e.x, e.x + e.sirina, e.zOd ?? dno, (e.zOd ?? dno) + e.visina, `${sl}G${n}`, e.aspirator ? "aspirator" : ""]); }
    return out;
}
/** Provera instalacija (28.12.): šta nije u redu i zašto. Vraća Map id → { t: razlog, kl: ključ korpusa koji smeta }. Ono čega nema u Mapi je u redu (zeleno). prostor(zid) = prostorZida */
export function proveraInstalacija(plan, stavke, prostor = () => ({})) {
    const out = new Map(), pola = 4, N = STANDARD.nogice, vR = N + STANDARD.donjiVisina, vRD = vR + STANDARD.radnaDebljina, dno = vRD + STANDARD.razmak, gard = plan.tip === "garderober" || plan.tip === "model";
    for (const z of plan.zidovi) {
        const pr = prostor(z.kljuc) || {}, moje = stavke.filter(q => q.zid === z.kljuc), sl = plan.zidovi.length > 1 ? z.kljuc : "", K = []; let n = 0;
        if (gard) for (const k of z.korpusi || []) K.push({ kl: `${z.kljuc}:g:${k.i}`, a: k.x, b: k.x + k.sirina, d: plan.cokla || 10, g: k.T != null ? k.visK : plan.H, ime: k.slepi ? "ugaonog korpusa" : `korpusa ${k.i + 1}`, front: k.vrsta !== "tv", tv: k.vrsta === "tv" });
        else for (const [red, slovo, ozn] of [[z.donjiRed || [], "D", "d"], [z.gornjiRed || [], "G", "g"]]) { n = 0; red.forEach((e, i) => { if (!e.deko) n++; if (e.deko || e.maska || e.stub && !pun(e) || e.prazno) return; const d = ozn === "g" ? e.zOd ?? dno : N;
            K.push({ a: e.x, b: e.x + e.sirina, d, g: ozn === "g" || e.tip === "PLAKAR" ? d + e.visina : vR, ime: `korpusa ${sl}${slovo}${n}`, kl: `${z.kljuc}:${ozn}:${i}`, front: !e.otvoren, sud: !!e.hasSink, dole: ozn === "d" && e.tip !== "PLAKAR", deli: (e.delovi || []).map(q => d + (q.z0 || 0)).filter(v => v > d + 1) }); }); }
        const lose = (q, t, k) => { if (!out.has(q.id)) out.set(q.id, { t, kl: k && k.kl, okvir: k && k.b > k.a && k.g > k.d ? [k.a, k.b, k.d, k.g] : null }); };
        for (const q of moje) {
            const cev = q.vrsta === "voda" || q.vrsta === "odvod", w = Math.max(pola, (q.sir || 0) / 2), u = K.filter(k => q.z > k.d && q.z < k.g), P = (l, x0 = "x", s = "sirina") => (l || []).find(p => q.x > p[x0] - 2 && q.x < p[x0] + p[s] + 2);
            const pz = (pr.prozori || []).find(p => q.x > p.x - 2 && q.x < p.x + p.sirina + 2 && q.z > (p.parapet ?? 90) - 2 && q.z < (p.parapet ?? 90) + (p.visina || 140) + 2); if (pz) lose(q, "Nalazi se u prozoru. Pomerite je pored ili ispod prozora.");
            const vr = P(pr.vrata); if (vr && q.z < (vr.visina || 205) + 2) lose(q, "Nalazi se u otvoru vrata.");
            if (cev && !gard && K.some(k => k.sud) && !K.some(k => k.sud && q.x > k.a + 2 && q.x < k.b - 2)) lose(q, "Nije iza sudopere. Pomerite sudoperu ili produžite priključak.", K.find(k => k.sud));
            for (const k of u) { const l = q.x - k.a, d = k.b - q.x; if (l > -w && l < 1.8 + 2 + w || d > -w && d < 1.8 + 2 + w) { const naj = Math.min(Math.abs(l), Math.abs(d)); lose(q, `Seče stranicu ${k.ime} ili je preblizu (${Math.round(naj * 10)} mm od ivice). Od stranice treba bar 20 mm do utičnice.`, k); } }
            if (q.vrsta !== "led") for (const k of K) if (q.x > k.a && q.x < k.b) { if (k.dole && q.z > vR - w && q.z < vRD + w) lose(q, "Seče radnu ploču.", k); for (const [v, t] of [[k.d, "dno"], [k.g, "vrh"], ...(k.deli || []).map(v => [v, "pregradu"])]) if (!(k.dole && t === "vrh") && Math.abs(q.z - v) < w) lose(q, `Seče ${t} ${k.ime}.`, k); }
            if (/^gore/.test(q.id) || q.vrsta === "prekidac") { const k = u.find(k => k.front && q.x > k.a && q.x < k.b); if (k) lose(q, `Zaklonjena je frontom ${k.ime}, pa ne može da se koristi. Pomerite je na slobodan zid.`, k); }
            if (!cev && (q.vrsta === "uticnica" || q.vrsta === "dupla") && q.z > vRD && q.z < vRD + STANDARD.razmak && !K.some(k => k.g > vRD + 1 && k.d < vRD && q.x > k.a && q.x < k.b)) { const o = doOpasnog(vodaIVatra(plan, z), q.x); if (o && o.d < OD_VODE_I_PLOCE - 0.05) lose(q, `Preblizu je ${o.ime}: ${Math.round(o.d * 10)} mm, a treba bar ${OD_VODE_I_PLOCE * 10} mm u stranu.`); }
            for (const t of z.tela || []) { const od = `elementa „${t.ime}“`; if (udaraStranicu(t, q.x, q.z, w + 2)) lose(q, `Seče stranicu ${od} ili je preblizu. Od stranice treba bar 20 mm do utičnice.`, t); if (q.vrsta !== "led" && udaraPolicu(t, q.x, q.z, w)) lose(q, `Seče policu, dno ili vrh ${od}.`, t);
                if (q.vrsta === "prekidac" && t.frontovi.some(b => q.x > b[0] && q.x < b[1] && q.z > b[4] && q.z < b[5])) lose(q, `Zaklonjena je frontom ${od}, pa ne može da se koristi. Pomerite je na slobodan zid.`, t); }
            const s = moje.find(p => p !== q && p.br < q.br && Math.abs(p.x - q.x) < 7 && Math.abs(p.z - q.z) < 7 && !(cev && (p.vrsta === "voda" || p.vrsta === "odvod"))); if (s) lose(q, `Preklapa se sa tačkom ${s.br}. Treba bar 80 mm između sredina.`);
        }
    }
    return out;
}
/** Već izmerene utičnice i priključci na zidu kao tačke (za proveru i prikaz) */
export const tackePostojecih = (zid, l, stavke) => (l || []).map((q, i) => ({ id: `postoji:${zid}:${i}`, zid, x: r1((q.x1 + q.x2) / 2), z: r1((q.y1 + q.y2) / 2), sir: r1(q.x2 - q.x1), vrsta: VRSTE_STRUJE[q.tip] ? q.tip : q.tip === "duo" ? "dupla" : "uticnica", naziv: `${q.ime || "Utičnica"}${q.o ? ` (${q.o})` : ""}`, postoji: true })).filter(q => !stavke.some(s => s.izMerenja && s.zid === zid && Math.abs(s.x - q.x) < 5 && Math.abs(s.z - q.z) < 8));
export const BOJA_STANJA = { dobro: "#15803d", lose: "#dc2626" };
export const gdeJe = (plan, q) => { const e = obrisi(plan, q.zid).find(b => q.x > b[0] && q.x < b[1] && q.z > b[2] - 0.1 && q.z < b[3]); return e ? e[4] + (e[5] ? ` (${e[5]})` : "") : "na zidu"; };

const NS = "http://www.w3.org/2000/svg", mm = v => String(Math.round(v * 10));
const el = (s, t, a, x) => { const e = document.createElementNS(NS, t); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; s.append(e); return e; };
/** Znak na crtežu: krug u boji vrste sa brojem; K = koliko jedinica crteža ide u 1 cm */
export function znakStruje(s, q, x, y, r, { izabran = false, naKlik = null } = {}) {
    const boja = BOJA_STANJA[q.stanje] || (VRSTE_STRUJE[q.vrsta] || VRSTE_STRUJE.uticnica)[1], g = el(s, "g", { class: "znak-struje", "data-struja": q.id, "data-stanje": q.stanje || null, ...(naKlik ? { style: "cursor:pointer", role: "button", tabindex: 0, "aria-label": `${q.br}. ${q.naziv}` } : {}) });
    if (naKlik) el(g, "circle", { cx: x, cy: y, r: r * 2, fill: "transparent" });
    if (izabran) el(g, "circle", { cx: x, cy: y, r: r * 1.6, fill: "none", stroke: "#d2322d", "stroke-width": r * 0.22 });
    if (q.vrsta === "led" || q.vrsta === "prekidac" || q.vrsta === "tv") el(g, "rect", { x: x - r, y: y - r, width: 2 * r, height: 2 * r, rx: r * 0.25, fill: boja, stroke: "#fff", "stroke-width": r * 0.18 }); else el(g, "circle", { cx: x, cy: y, r, fill: boja, stroke: "#fff", "stroke-width": r * 0.18 });
    el(g, "text", { x, y: y + r * 0.42, "text-anchor": "middle", "font-size": r * 1.2, "font-weight": 700, fill: "#fff", "font-family": "system-ui, sans-serif" }, String(q.br));
    if (naKlik) { g.addEventListener("click", ev => { ev.stopPropagation(); naKlik(q.id); }); g.addEventListener("keydown", ev => { if (ev.key === "Enter") naKlik(q.id); }); } return g;
}
/** Crtež jednog zida za električara: prostor sa merama, korpusi tankom linijom, tačke sa merom od levog kraja i od poda. pr = { visina, prozori, vrata, radijatori, stubovi, postojece } za ovaj zid */
export function crtezZida(plan, z, stavke, pr = {}, { izabran = null, naKlik = null, slova = 1, pregled = false, podloga = null } = {}) {
    const L = z.duzina, H = pr.visina || 260, f = Math.max(5.5, L / 58) * slova, levo = 12, s = document.createElementNS(NS, "svg"), F = { "font-family": "system-ui, sans-serif", "text-anchor": "middle" }, kz = "#d2322d", Y = v => H - v, moje = stavke.filter(q => q.zid === z.kljuc), izb = pregled ? moje.find(q => q.id === izabran) : null;
    // kote od bližeg zida: levi ili desni kraj; najbliža tačka je u prvom redu, pa se linije ne ukrštaju
    const poX = []; for (const q of izb ? [] : moje) { const g = poX.find(p => Math.abs(p.x - q.x) < 0.6); if (g) g.l.push(q); else poX.push({ x: q.x, l: [q] }); }
    const strane = [poX.filter(p => p.x <= L / 2).sort((a, b) => a.x - b.x), poX.filter(p => p.x > L / 2).sort((a, b) => b.x - a.x)], korak = f * 1.75, obr = obrisi(plan, z.kljuc), red0 = pregled ? korak * 1.35 : 0, yR = i => H + 6 + red0 + (i + 1) * korak, redova = Math.max(pregled ? 0 : 1, strane[0].length, strane[1].length), dole = 12 + red0 + redova * korak;
    s.setAttribute("viewBox", `${-levo} -26 ${L + levo + 22} ${H + 26 + dole}`); s.setAttribute("class", "crtez-struje"); el(s, "rect", { x: -levo, y: -26, width: L + levo + 22, height: H + 26 + dole, fill: "#fff" });
    el(s, "rect", { x: 0, y: 0, width: L, height: H, fill: "#fbfaf7", stroke: "#222", "stroke-width": 1 });
    const kota = (x0, x1, y, t) => { el(s, "line", { x1: x0, x2: x1, y1: y, y2: y, stroke: kz, "stroke-width": 0.5 }); for (const x of [x0, x1]) el(s, "line", { x1: x, x2: x, y1: y - 3, y2: y + 3, stroke: kz, "stroke-width": 0.5 }); el(s, "text", { x: (x0 + x1) / 2, y: y - 2, "font-size": f, fill: kz, ...F }, t); };
    const otvor = (x, w, z0, v, t, boja) => { el(s, "rect", { x, y: Y(z0 + v), width: w, height: v, fill: boja, stroke: "#6b7280", "stroke-width": 0.7 }); [t, `${mm(w)} × ${mm(v)}`, `od leve ${mm(x)}${z0 ? `, od poda ${mm(z0)}` : ""}`].forEach((q, i) => el(s, "text", { x: x + w / 2, y: Y(z0 + v / 2) + (i - 0.6) * f * 1.15, "font-size": Math.min(f, w / 9), fill: "#374151", ...F }, q)); };
    for (const q of pr.prozori || []) otvor(q.x, q.sirina, q.parapet ?? 90, q.visina || 140, "Prozor", "#e0f0fa");
    for (const q of pr.vrata || []) otvor(q.x, q.sirina, 0, q.visina || 205, "Vrata", "#efe6d8"); for (const q of pr.radijatori || []) otvor(q.x, q.sirina, q.odPoda || 10, q.visina || 60, "Radijator", "#eee");
    for (const q of pr.stubovi || []) { el(s, "rect", { x: q.x, y: 0, width: q.sirina, height: H, fill: "#d9d5cc", stroke: "#6b7280", "stroke-width": 0.6 }); el(s, "text", { x: q.x + q.sirina / 2, y: H / 2, "font-size": f * 0.8, fill: "#374151", ...F }, `stub ${mm(q.sirina)}`); }
    if (podloga && podloga.mera) {                                             // isti crtež kao „Spreda“, providan, bez kota ispod poda
        const { S, x0, y0 } = podloga.mera, id = "inst-isecak-" + z.kljuc, c = el(el(s, "defs"), "clipPath", { id }); el(c, "rect", { x: 0, y: 0, width: L, height: H }); const o = el(s, "g", { "clip-path": `url(#${id})`, class: "inst-podloga" }), g = el(o, "g", { transform: `translate(${-x0 / S} ${H - y0 / S}) scale(${1 / S})` }); g.append(...podloga.childNodes);
    } else for (const [x0, x1, z0, z1, n, t] of obr) { el(s, "rect", { x: x0, y: Y(z1), width: x1 - x0, height: z1 - z0, fill: "none", stroke: "#9aa3b2", "stroke-width": 0.5 }); [n, t].filter(Boolean).forEach((q, i) => el(s, "text", { x: (x0 + x1) / 2, y: Y(z1) + f * (1.1 + i), "font-size": Math.min(f * 0.85, (x1 - x0) / (q.length * 0.62)), fill: "#7b8494", ...F }, q)); }
    if (!podloga && plan.tip !== "garderober" && plan.tip !== "model") { const v = STANDARD.nogice + STANDARD.donjiVisina, l = (z.donjiRed || []).filter(e => e.tip === "DONJI" && pun(e)); if (l.length) { const a = Math.min(...l.map(e => e.x)), b = Math.max(...l.map(e => e.x + e.sirina)); el(s, "line", { x1: a, x2: b, y1: Y(v + STANDARD.radnaDebljina), y2: Y(v + STANDARD.radnaDebljina), stroke: "#6b7280", "stroke-width": 1 }); } }
    for (const q of pr.postojece || []) { el(s, "rect", { x: q.x1, y: Y(q.y2), width: Math.max(4, q.x2 - q.x1), height: Math.max(4, q.y2 - q.y1), fill: "none", stroke: "#6b7280", "stroke-width": 0.7, "stroke-dasharray": "2 1.5" }); el(s, "text", { x: (q.x1 + q.x2) / 2, y: Y(q.y2) - 1.5, "font-size": f * 0.7, fill: "#6b7280", ...F }, "postoji"); }
    kota(0, L, -10, `${z.naziv}: ${mm(L)}`); { const x = L + 12; el(s, "line", { x1: x, x2: x, y1: 0, y2: H, stroke: kz, "stroke-width": 0.5 }); for (const y of [0, H]) el(s, "line", { x1: x - 3, x2: x + 3, y1: y, y2: y, stroke: kz, "stroke-width": 0.5 }); el(s, "text", { x: x + f * 0.9, y: H / 2, "font-size": f, fill: kz, transform: `rotate(-90 ${x + f * 0.9} ${H / 2})`, ...F }, mm(H)); }
    // širine korpusa ispod poda
    if (pregled) { const niz = obr.filter(q => q[2] < 60).sort((a, b) => a[0] - b[0]), y = H + korak * 1.1; for (const [a, b] of niz) { for (const x of [a, b]) el(s, "line", { x1: x, x2: x, y1: H + 2, y2: y + 3, stroke: "#64748b", "stroke-width": 0.4 }); el(s, "line", { x1: a, x2: b, y1: y, y2: y, stroke: "#64748b", "stroke-width": 0.5 }); const t = mm(b - a); el(s, "text", { x: (a + b) / 2, y: y - 1.5, "font-size": Math.min(f * 0.95, (b - a) / (t.length * 0.62)), fill: "#334155", "data-sirina": "", ...F }, t); } }
    const r = f * 0.72; if (!pregled || poX.length) for (const x of [0, L]) el(s, "line", { x1: x, x2: x, y1: H, y2: H + dole - 6, stroke: kz, "stroke-width": 0.4 });
    for (const p of poX) { const i0 = strane[0].indexOf(p), i = i0 >= 0 ? i0 : strane[1].indexOf(p); el(s, "line", { x1: p.x, x2: p.x, y1: Y(Math.max(...p.l.map(q => q.z))), y2: yR(i) + 2, stroke: "#94a3b8", "stroke-width": 0.35, "stroke-dasharray": "2 1.5" }); }
    strane.forEach((l, d) => l.forEach((p, i) => { const od = d ? L - p.x : p.x, y = yR(i), t = mm(od), w = t.length * f * 0.62, uz = od > w + 3; for (const x of [d ? L : 0, p.x]) el(s, "line", { x1: x - 1.6, x2: x + 1.6, y1: y + 1.6, y2: y - 1.6, stroke: kz, "stroke-width": 0.6 });
        el(s, "line", { x1: d ? L : 0, x2: p.x, y1: y, y2: y, stroke: kz, "stroke-width": 0.5, "data-kota": d ? "desno" : "levo" }); el(s, "text", { x: uz ? (p.x + (d ? L : 0)) / 2 : p.x + (d ? -1 : 1) * (w / 2 + 2.5), y: uz ? y - 1.5 : y + f * 0.35, "font-size": f, "font-weight": 700, fill: kz, "paint-order": "stroke", stroke: "#fff", "stroke-width": f * 0.3, ...F }, t); }));
    if (pregled) { const vec = new Set(); for (const q of moje) if (q.stanje === "lose" && q.okvir && !vec.has(q.kl)) { vec.add(q.kl); const [a, b, d, g] = q.okvir; el(s, "rect", { x: a, y: Y(g), width: b - a, height: g - d, fill: "#dc2626", "fill-opacity": .16, stroke: "#dc2626", "stroke-width": 1.4, "data-smeta": q.kl || "" }); } }   // korpus koji smeta je crven
    if (izb) { const p = izb, y = Y(p.z), oznaka = (x, yy, t, a) => el(s, "text", { x, y: yy, "font-size": f * 1.35, "font-weight": 700, fill: kz, "paint-order": "stroke", stroke: "#fff", "stroke-width": f * 0.45, "font-family": "system-ui, sans-serif", ...a }, t);   // izabrana tačka: mera do levog zida i do poda
        el(s, "line", { x1: 0, x2: p.x, y1: y, y2: y, stroke: kz, "stroke-width": 1.1, "data-mera": "levo" }); el(s, "line", { x1: 0, x2: 0, y1: y - 4, y2: y + 4, stroke: kz, "stroke-width": 1.4 }); el(s, "line", { x1: p.x, x2: p.x, y1: y, y2: H, stroke: kz, "stroke-width": 1.1, "data-mera": "dole" }); el(s, "line", { x1: p.x - 4, x2: p.x + 4, y1: H, y2: H, stroke: kz, "stroke-width": 1.4 });
        const w = mm(p.x).length * f * 0.85, uz = p.x > w + r * 3; oznaka(uz ? (p.x - r) / 2 : 2, y - f * (uz ? 0.5 : 1.3), mm(p.x), { "text-anchor": uz ? "middle" : "start", "data-broj": "levo" }); const des = p.x > L - w - 6; oznaka(p.x + (des ? -3 : 3), Y(p.z / 2) + f * 0.5, mm(p.z), { "text-anchor": des ? "end" : "start", "data-broj": "dole" }); }
    for (const q of izb ? [] : moje) { const desno = moje.some(p => p !== q && Math.abs(p.z - q.z) < f && p.x > q.x && p.x - q.x < f * 4.5) ; el(s, "text", { x: q.x + (desno ? -r * 1.5 : r * 1.5), y: Y(q.z) - r * 0.3, "text-anchor": desno ? "end" : "start", "font-size": f * 0.9, "font-weight": 700, fill: "#111", "paint-order": "stroke", stroke: "#fff", "stroke-width": f * 0.3, "font-family": "system-ui, sans-serif" }, `↑${mm(q.z)}`); }
    for (const q of izb ? [...moje.filter(q => q !== izb), izb] : moje) znakStruje(s, q, q.x, Y(q.z), r, { izabran: izabran === q.id, naKlik });
    return s;
}
/** Providni 3D za sve što nije kuhinja: ploče tankom linijom, element koji smeta crven, tačke zelene ili crvene. Kamera i projekcija su iste kao kod kuhinje (crtajPerspektiva) */
export function crtajProvidno(plan, stavke, { kamera = null, izabranaInst = null, krupno = 1 } = {}) {
    const Z = plan.zidovi, tz = Z.flatMap(z => [0, z.duzina].map(x => [z.pocetak[0] + z.pravac[0] * x, z.pocetak[1] + z.pravac[1] * x])), te = plan.sve.flatMap(t => [t.T(t.ob[0], t.ob[2], 0), t.T(t.ob[1], t.ob[3], 0)]), H = plan.H || 260;
    const [X0, X1, Y0, Y1] = [[0, Math.min], [0, Math.max], [1, Math.min], [1, Math.max]].map(([i, f]) => f(...tz.map(q => q[i]), ...te.map(q => q[i]))), sir = X1 - X0, dub = Math.max(60, Y1 - Y0); let P;
    if (kamera) { const u = Math.max(-1.15, Math.min(1.15, kamera.ugao || 0)), R = dub / 2 + Math.max(260, sir * 0.9), kx = X0 + sir / 2 + R * Math.sin(u), ky = Y0 + dub / 2 + R * Math.cos(u), kz = kamera.visina || 175; P = p => { const dx = p[0] - kx, dy = p[1] - ky, d = Math.max(40, -dx * Math.sin(u) - dy * Math.cos(u)); return [(dx * Math.cos(u) - dy * Math.sin(u)) * 700 / d, -(p[2] - kz) * 700 / d]; }; }
    else P = p => [p[0] - p[1] * 0.5, -p[2] + p[1] * 0.3];
    const nz = (z, x, v, o = 0) => [z.pocetak[0] + z.pravac[0] * x + z.normala[0] * o, z.pocetak[1] + z.pravac[1] * x + z.normala[1] * o, v], sve = [...Z.flatMap(z => [nz(z, 0, 0), nz(z, z.duzina, 0), nz(z, 0, H), nz(z, z.duzina, H)]), ...plan.sve.flatMap(t => [0, 1].flatMap(a => [2, 3].flatMap(b => [4, 5].map(c => t.T(t.ob[a], t.ob[b], t.ob[c])))))].map(P);
    const mx = Math.min(...sve.map(q => q[0])), Mx = Math.max(...sve.map(q => q[0])), my = Math.min(...sve.map(q => q[1])), My = Math.max(...sve.map(q => q[1])), S = 1000 / Math.max(Mx - mx, (My - my) * 1.2), r0 = 11.5 * krupno, f = 14 * krupno, iv = 34 * krupno, T = p => { const q = P(p); return [(q[0] - mx) * S + iv, (q[1] - my) * S + iv]; }, tp = l => l.map(p => T(p).map(v => v.toFixed(1)).join(",")).join(" ");
    const s = document.createElementNS(NS, "svg"), W = Math.ceil((Mx - mx) * S + 2 * iv), V = Math.ceil((My - my) * S + 2 * iv); s.setAttribute("viewBox", `0 0 ${W} ${V}`); s.setAttribute("class", "plan-svg"); el(s, "rect", { x: 0, y: 0, width: W, height: V, fill: "#fbfaf7" });
    const crta = { fill: "#b9c7da", "fill-opacity": .1, stroke: "#5b6b82", "stroke-width": .8, "stroke-opacity": .55, "stroke-linejoin": "round" }, natpis = (p, t) => { const [x, y] = T(p); el(s, "text", { x, y, "text-anchor": "middle", "font-size": f, "font-weight": 600, fill: "#3a3530", "paint-order": "stroke", "font-family": "system-ui, sans-serif" }, t); };
    for (const z of Z) el(s, "polygon", { points: tp([nz(z, 0, 0), nz(z, z.duzina, 0), nz(z, z.duzina, H), nz(z, 0, H)]), ...crta, "fill-opacity": .05 });
    const lica = (t, b) => { const [a, c, d, e, g, i] = b; return [[[a, e, g], [c, e, g], [c, e, i], [a, e, i]], [[a, d, g], [a, e, g], [a, e, i], [a, d, i]], [[c, d, g], [c, e, g], [c, e, i], [c, d, i]], [[a, d, i], [c, d, i], [c, e, i], [a, e, i]], [[a, d, g], [c, d, g], [c, e, g], [a, e, g]]].map(l => l.map(p => t.T(...p))); };
    const mnogo = plan.sve.reduce((a, t) => a + t.kut.length, 0) > 700;     // veliki model iz SketchUp-a: samo obris elementa i velike ploče
    for (const t of plan.sve) { for (const b of t.kut) { const m = [b[1] - b[0], b[3] - b[2], b[5] - b[4]], k = m.indexOf(Math.min(...m)); if (mnogo && m.filter(v => v > 25).length < 2) continue; el(s, "polygon", { points: tp(lica(t, b)[k === 0 ? 1 : k === 1 ? 0 : 3]), ...crta }); } }
    const fr = b => b[3] - b[2] < 4.5 && b[2] > 8 && b[1] - b[0] > 8 && b[5] - b[4] > 8, ivica = { fill: "none", stroke: "#3d352d", "stroke-width": 1.1, "stroke-linejoin": "round" };
    if (!mnogo) for (const t of plan.sve) if (!t.sitno && !t.obloga) { lica(t, t.ob).forEach(l => el(s, "polygon", { points: tp(l), ...ivica, "stroke-opacity": .55 })); for (const b of t.kut) if (fr(b)) el(s, "polygon", { points: tp(lica(t, b)[0]), ...ivica, "stroke-opacity": .35, "stroke-dasharray": "5 4" }); }   // obris elementa i frontova
    const crveni = new Set(stavke.filter(q => q.stanje === "lose" && q.kl).map(q => q.kl));
    for (const t of plan.sve) if (crveni.has(t.kl)) lica(t, t.ob).forEach((l, i) => el(s, "polygon", { points: tp(l), "data-smeta": t.kl, fill: "#dc2626", "fill-opacity": i ? .07 : .2, stroke: "#dc2626", "stroke-width": 1.6, "stroke-linejoin": "round" }));
    for (const z of Z) { natpis(nz(z, z.duzina / 2, H + 4), `${mm(z.duzina)}mm`); const n = []; for (const t of plan.sve) if (t.zid === z.kljuc && t.kut.length && !t.obloga && !t.sitno && t.sir > 15 && t.ob[4] < 70 && t.sir < z.duzina - 1) { const p = t.T((t.ob[0] + t.ob[1]) / 2, t.ob[3], t.ob[4]), q = T(p); if (n.some(w => Math.hypot(w[0] - q[0], w[1] - q[1]) < f * 2.6)) continue; n.push(q); natpis([p[0], p[1], p[2] - 9], mm(t.sir)); } }
    const st = []; for (const q of stavke) { const z = Z.find(w => w.kljuc === q.zid); if (!z) continue; const [x, y] = T(nz(z, q.x, q.z)); let X = x; for (let i = 0; i < 8 && st.some(p => Math.hypot(p[0] - X, p[1] - y) < r0 * 2.05); i++) X = x + r0 * 2.1 * (i % 2 ? -1 : 1) * (1 + (i >> 1)); st.push([X, y]);
        const boja = BOJA_STANJA[q.stanje] || BOJA_STANJA.dobro, g = el(s, "g", { class: "znak-instalacije", "data-struja": q.id, "data-stanje": q.stanje, style: "cursor:pointer" }); if (X !== x) el(g, "line", { x1: x, y1: y, x2: X, y2: y, stroke: boja, "stroke-width": 1.5 }); el(g, "circle", { cx: x, cy: y, r: 2.5, fill: boja });
        el(g, "circle", { cx: X, cy: y, r: r0, fill: boja, stroke: izabranaInst === q.id ? "#17202E" : "#fff", "stroke-width": izabranaInst === q.id ? 4 : 2 }); el(g, "text", { x: X, y: y + r0 * .38, "text-anchor": "middle", "font-size": r0 * 1.1, "font-weight": 700, fill: "#fff", "font-family": "system-ui, sans-serif" }, q.br ? String(q.br) : "•"); el(g, "title", {}, q.naziv); }
    return s;
}
/** Spisak materijala za prvu stranu štampe (28.12.): tačna vrsta, za šta je i na kojim brojevima, koliko komada. Vraća redove [šta, za šta, kom] */
const MATERIJAL = {
    uticnica: "Šuko utičnica, jednostruka\n230 V, 16 A, sa uzemljenjem, ugradna sa doznom", dupla: "Šuko utičnica, dupla\n230 V, 16 A, sa uzemljenjem, ugradna sa doznom",
    prekidac: "Prekidač, jednopolni (obični)\n230 V, 10 A, ugradni sa doznom", led: "Izvod kabla za LED napajanje\n230 V, slobodan kabl oko 500 mm", tv: "Priključnica za TV antenu i internet\nkoaksijalni i mrežni (RJ45) priključak, ugradna sa doznom",
    voda: "Priključak za vodu, topla i hladna\n2 ugaona ventila 1/2″; hladna sa izlazom za mašinu, ako mašina postoji", odvod: "Odvod\ncev Ø 50 mm" };
const plocaMat = n => /šporet/i.test(n) ? "Priključak za šporet" : "Priključak za ploču za kuvanje", napon = n => /trofazn/i.test(n) ? "400 V, trofazni" : /monofazn/i.test(n) ? "230 V, monofazni, poseban vod" : "400 V (trofazni) ili 230 V, prema uputstvu uređaja";
export function materijalStruje(stavke, popup = null) {
    const g = new Map(); for (const q of stavke) { const ime = q.vrsta === "trofazna" ? `${plocaMat(q.naziv)}\n${napon(q.naziv)}, priključna kutija sa stezaljkama` : MATERIJAL[q.vrsta] || (VRSTE_STRUJE[q.vrsta] || [q.naziv])[0]; if (!g.has(ime)) g.set(ime, []); g.get(ime).push(q); }
    const l = [...g].map(([ime, k]) => { const za = new Map(); for (const q of k) { const n = q.naziv.replace(/ \((trofazna|monofazna, poseban vod)\)$/, ""); za.set(n, [...(za.get(n) || []), q.br]); } return [ime, [...za].map(([n, b]) => `${n} (br. ${b.join(", ")})`).join("; "), String(k.length)]; });
    const pop = stavke.filter(q => /pop-up/i.test(q.naziv)); if (pop.length) l.push([`Pop-up šuko, ${popup === "horizontalni" ? "horizontalni" : "vertikalni"}\nugrađuje se u radnu ploču`, `priključuje se na br. ${pop.map(q => q.br).join(", ")}`, String(pop.length)]);
    return l;
}
export const redoviTabele = (stavke, L) => stavke.map(q => [String(q.br), q.naziv + (q.vrsta !== "led" && VRSTE_STRUJE[q.vrsta] && !pocetnaNaziv(q.naziv).startsWith(VRSTE_STRUJE[q.vrsta][0]) ? ` – ${VRSTE_STRUJE[q.vrsta][0].toLowerCase()}` : ""), mm(q.x), mm(L - q.x), mm(q.z), q.uElementu]);
