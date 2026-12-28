// 🧩 Slaganje odozgo (25.12.): korisnik postavi korpuse u tlocrt, aplikacija dopuni ostatak zida
import { napraviIzbor } from "./izbor.js";
import { undoTaster, parVrati } from "./alatke.js";
import { promeniVrstu, jedanKorpus, rasporedIzPlana, uskladiZid, promeniSirinu, startZida, krajZida, saDekoMaskama, pomicanGornji, STUB_RAZMAK, RAZMAK_UGLA, popuniSirenjem, srediSirine, zoneDonjih, GRANICE, klasaSirenja, DEKO_UZ_VISOKI, STANDARD, V3 } from "./plan.js";
import { korpusOdozgo } from "./tlocrt.js";
import { crtajSankOdozgo } from "./sank.js";
const r1 = v => Math.round(v * 10) / 10, NAJ = 15, VRATA_UGLA = 30;   // cm: uža rupa se zatvara, ne dobija svoj korpus
// [vrsta, naziv, širina, jedinstven u kuhinji, dozvoljene širine]
export const VRSTE_SLAGANJA = [["friz", "Frižider", null, "friz"], ["frizVisokar", "Ugradni frižider", null, "friz"], ["sudopera", "Sudopera", 80, "sudopera", [60, 80, 90, 100]], ["masina", "Mašina za sudove", 60, "masina", [45, 60]],
    ["sporet", "Šporet", null, "ploca"], ["rerna", "Ugradna rerna", null, "ploca"], ["ploca", "Ploča, fioke ispod", 60, "ploca", [60]], ["zica", "Žica", 30, "zica", [15, 20, 30, 40]], ["fiokar", "Fiokar", 60, null, [30, 40, 45, 50, 60]],
    ["donji", "Korpus sa vratima", 60, null, [30, 40, 45, 50, 60, 80]], ["otvorenaD", "Otvorena polica", 30, null, [20, 30, 40, 60]], ["visokar", "Ostava", 60, "visokar"], ["stub", "Stub sa uređajima", null, "stub"]];
// korpusi koji nisu u ponudi, a mogu da nastanu u nacrtu
const SKRIVENE = [["otvorenaV", "Otvorena vitrina", 30, null], ["ugao", "Ugao", null, null]];
export const VRSTE_GORNJE = [["gv", "Viseći sa vratima", 60], ["gs", "Staklena vrata", 60], ["gp", "Otvorena polica", 30], ["ga", "Aspirator", 60, "asp"], ["gb", "Boks", null]];
const DEF = Object.fromEntries([...VRSTE_SLAGANJA, ...SKRIVENE, ...VRSTE_GORNJE].map(v => [v[0], v])), BEZ_SIRINE = ["friz", "sporet", "rerna", "stub", "frizVisokar"];
export const vrstaSl = v => DEF[v];
// mera za izabranu vrstu: ista kao mesto, ali u dozvoljenim granicama te vrste (korisnik 28.12.: fiokar 300–600)
const KLASA_SL = { donji: "vrata", fiokar: "fiokar", otvorenaD: "polica", visokar: "ostava", sudopera: "sudopera", zica: "zica" }, uMeri = (v, w) => { if (v === "masina") return w < 52.5 ? 45 : 60; if (v === "zica") return Math.max(15, Math.min(45, w)); const g = GRANICE[KLASA_SL[v]]; return g ? r1(Math.max(g[0], Math.min(g[1], w))) : w; };
const KRUG_IME = { sudopera: "Sudopera", masina: "Mašina", sporet: "Šporet", donji: "Vrata", otvorenaD: "Polica", stub: "Stub", friz: "Frižider" };
// u ponudi je jedan frižider i jedan šporet; koja je vrsta, bira se levo u podešavanjima (korisnik 28.12.)
const PONUDA = VRSTE_SLAGANJA.filter(([v]) => !["frizVisokar", "rerna", "ploca"].includes(v)).map(d => d[0] === "sporet" ? ["sporet", "Šporet, rerna i ploča"] : d), porodica = v => v === "frizVisokar" ? "friz" : v === "rerna" || v === "ploca" ? "sporet" : v;
const JEDINSTVEN = new Set(["friz", "sporet", "sudopera", "masina", "zica", "visokar", "stub"]);
export const vrstaElementa = e => e.frizider || e.frizRam ? "friz" : e.sporet ? "sporet" : e.kolona ? "stub" : e.tip === "PLAKAR" ? (e.vrataPoVisini ? "frizVisokar" : e.otvoren ? null : "visokar") : e.uredjajPod ? null : e.masina ? "masina" : e.hasSink ? "sudopera" : e.rerna ? "rerna" : e.ploca ? "ploca" : e.zica ? "zica" : null;
// vrsta stavke za bilo koji donji korpus iz rasporeda
export const stavkaZa = e => e.ugao ? "ugao" : vrstaElementa(e) || (e.tip === "PLAKAR" ? "otvorenaV" : e.otvoren ? "otvorenaD" : e.drawerCount && !e.frontCount ? "fiokar" : "donji");
const cist = e => { const { x, x0, zid, _moj, mojE, _dop, _dm, dopM, ...q } = JSON.parse(JSON.stringify(e)); return q; };
const sirinaMaski = e => e.tip === "PLAKAR" || e.kolona ? 1.8 : 0;
let br = 0; const noviIdSl = () => "s" + Date.now().toString(36) + (br++).toString(36) + Math.random().toString(36).slice(2, 5);
export const novaStavka = (e, zid, x) => { const v = stavkaZa(e), uz = ["friz", "frizVisokar", "stub", "sporet"].includes(v); return { id: noviIdSl(), v, zid, ...(e.sirinaMoja ? { sr: true } : {}), x: r1(x - sirinaMaski(e)), s: BEZ_SIRINE.includes(v) ? null : e.sirina, ...(e.visinaRucna ? { vis: e.visinaRucna } : {}), ...(e.dubinaRucna ? { dub: e.dubinaRucna } : {}), ...(e.bocneMaske ? { bm: e.bocneMaske } : {}), ...(v === "ugao" ? { desno: e.slepoDesno !== false } : {}), ...(uz ? {} : { el: cist(e) }) }; };
// korpusi koje je korisnik postavio ili ručno menjao (oznaka mojE u ručnom rasporedu)
export function stavkeIzRasporeda(ras) {
    const l = []; for (const z of ras.zidovi) { let x = startZida(z); for (const e of z.donjiRed) { if (e.mojE && !e.deko && !e.stub && !(e.prazno && e.maska)) l.push({ ...novaStavka(e, z.kljuc, x), ...(e.dopM ? { dop: true } : {}) }); x = r1(x + e.sirina); } }
    const jed = new Set(); return l.filter(s => { if (VISE_KOMADA.has(s.v)) return true; const j = DEF[s.v] && DEF[s.v][3]; if (!j) return true; if (jed.has(j)) return false; jed.add(j); return true; });
}
// izbori rasporeda koji odgovaraju postavljenim korpusima
// ubacivanje ne sme da obriše nijedan postojeći korpus (korisnik 28.12.): svi iz plana postaju stavke i ostaju, a samo menjaju širinu u dozvoljenim merama. dop = dopunila aplikacija
export function zadrziSve(plan, st) {
    const l = st.filter(s => s.v === "ugao"); for (const z of plan.zidovi) for (const e of z.donjiRed) { if (e.deko || e.stub || e.ugao || e.vertFioka || e.prazno && e.maska || e.praznina) continue; const s = e._moj && st.find(q => q.id === e._moj); l.push(s ? { ...s, zid: z.kljuc, x: r1(e.x - sirinaMaski(e)) } : { ...novaStavka(e, z.kljuc, e.x), ...(e.mojE && !e.dopM ? {} : { dop: true }) }); }
    return l;
}
export const nestalo = (plan, st) => { const ima = new Set(plan.zidovi.flatMap(z => z.donjiRed.map(e => e._moj)).filter(Boolean)); return st.filter(s => s.v !== "ugao" && !ima.has(s.id)); };
// korpus koji je korisnik postavio nikad ne nestaje: ako ne staje, čeka mesto i piše kao greška (korisnik 28.12.)
export const neStajeTekst = (s, zid, fali) => { const w = s.s || (s.el || {}).sirina || (DEF[s.v] || [])[2]; return `${(DEF[s.v] || [, "Korpus"])[1]}${w ? " " + Math.round(w * 10) : ""} ne staje${zid ? ` (${String(zid).toLowerCase()})` : ", jer tog zida više nema"}${fali > 0 ? `, nedostaje ${fali} mm` : ""}. Nije obrisano, čeka mesto.`; };
export const bezDopune = st => st.filter(s => !s.dop);
const VISE_KOMADA = new Set(["visokar", "zica"]);                       // ostava i žica mogu da budu dve; sudopera, frižider, šporet, mašina i stub su jedan, pa se nov samo premešta
export const menjaDonji = izm => Object.keys(izm).some(k => /^(friz|sudopera|ploca|stub|rerna|mikro|masina|zica|visokar|slepi|vf|nise|ugao)/.test(k));
export function opcijeSlaganja(o, stavke) {
    const n = v => stavke.find(s => s.v === v), po = { ...o }, fr = n("friz") || n("frizVisokar"), kuv = n("sporet") || n("rerna") || n("ploca");
    if (fr) { po.frizider = fr.v === "friz" ? "samostojeci" : "ugradni"; po.frizZid = fr.zid; po.frizKraj = fr.x < 10 ? "levo" : "desno"; if (fr.v === "friz") { if (fr.s) po.frizSirina = fr.s; if (fr.vis) po.frizVisina = fr.vis; if (fr.dub) po.frizDubina = fr.dub; } }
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
// samo: bez dopune – samo ono što je korisnik postavio, uz ugao i prepreke
export function slozi(auto, stavke, samo = false) {
    const ras = rasporedIzPlana(auto), poruke = [], ima = new Set(stavke.map(s => (DEF[s.v] || [])[3]).filter(Boolean)), uzorak = {};
    const siroko = e => e.sirina + (e.tip === "PLAKAR" || e.kolona ? 3.6 : 0), kopija = e => { const { x, x0, zid, ...q } = JSON.parse(JSON.stringify(e)); return q; };
    for (const z of auto.zidovi) for (const e of z.donjiRed) { const v = !e.deko && !e.stub && !(e.prazno && e.maska) && vrstaElementa(e); if (v && !uzorak[v]) uzorak[v] = { e, zid: z.kljuc }; }
    // delovi zida: između ugla, stubova, vrata…
    const delovi = [];
    for (const z of auto.zidovi) { let a = startZida(z); const kraj = krajZida(z), l = [];
        // pravo mesto ugla i stuba po meri zida (automatski raspored na kratkom zidu ume da bude duži od zida)
        for (let e of z.donjiRed.filter(e => e.stub || e.ugao || e.vertFioka && (auto.opcije || {}).vf === "samostalno")) { let x = e.vertFioka ? Math.max(startZida(z), Math.min(e.x, kraj - e.sirina)) : e.x; const ug = e.ugao && stavke.find(s => s.v === "ugao" && s.zid === z.kljuc && s.desno === (e.slepoDesno !== false)); if (ug) { e = { ...(ug.el || kopija(e)), x, slepoCm: e.slepoCm, _moj: ug.id }; if (ug.s && Math.abs(e.sirina - ug.s) > 0.05) promeniSirinu(e, ug.s, true, true); if (ug.vis) e.visinaRucna = e.visina = ug.vis; if (ug.dub) e.dubinaRucna = e.dubina = ug.dub; } if (e.ugao) x = e.slepoDesno === false ? startZida(z) : kraj - e.sirina; else if (e.stubX != null) { x = e.stubX - STUB_RAZMAK; if (x - startZida(z) < 3) x = startZida(z); }
            x = r1(x); if (x - a > 0.05) l.push({ a, b: x, st: [] }); l.push({ cvrst: kopija(e), x }); a = r1(x + e.sirina); }
        if (kraj - a > 0.05) l.push({ a, b: r1(kraj), st: [] });
        l.forEach(d => { d.zid = z.kljuc; delovi.push(d); }); }
    const slob = delovi.filter(d => d.st), zbir = d => d.st.reduce((s, q) => s + q.w, 0);
    const napravi = s => { const u = uzorak[s.v]; let e; if (s.el) e = kopija(s.el); else if (u) e = kopija(u.e); else if (s.v === "ploca") { e = jedanKorpus("fiokar", { sirina: s.s || 60 }); e.ploca = true; e.naziv = `Fiokar ispod ploče ${e.sirina}`; } else e = jedanKorpus(s.v, { sirina: s.s || (DEF[s.v] || [])[2] || 60 });
        if (s.v === "fiokar" && !s.el) e.rucniFiokar = true;   // fiokar koji je izabrao korisnik ostaje fiokar i pored ugla
        delete e.jedan; delete e.x; if (s.s && !BEZ_SIRINE.includes(s.v) && Math.abs(e.sirina - s.s) > 0.05) promeniSirinu(e, s.s, true, true); if (s.sr) e.sirinaMoja = true; if (s.bm) e.bocneMaske = s.bm; if (s.v !== "friz") { if (s.vis && !e.kolona && !e.frizRam) { e.visinaRucna = s.vis; e.visina = s.vis; } if (s.dub) { e.dubinaRucna = s.dub; e.dubina = s.dub; } } return e; };
    // kad korpus koji je korisnik postavio ne staje, ugaoni pored njega se sužava: slepi deo i razmak ostaju, a vrata su najmanje 120 mm (korisnik 25.12.)
    const pocetni = new Map(), ugaoDo = d => { const l = delovi.filter(q => q.zid === d.zid), i = l.indexOf(d); return [[l[i - 1], "a"], [l[i + 1], "b"]].filter(([q]) => q && q.cvrst && q.cvrst.ugao && q.cvrst.tip === "DONJI").map(([q, str]) => ({ e: q.cvrst, str, ima: Math.max(0, r1(q.cvrst.sirina - (q.cvrst.slepoCm || 60) - RAZMAK_UGLA - VRATA_UGLA)) })); };
    const suziUgao = (d, treba) => { for (const { e, str, ima } of ugaoDo(d)) { const v = Math.min(ima, treba); if (v < 0.05) continue; if (!pocetni.has(e)) pocetni.set(e, e.sirina); promeniSirinu(e, r1(e.sirina - v)); if (str === "a") d.a = r1(d.a - v); else d.b = r1(d.b + v); treba = r1(treba - v); } return treba < 0.05; };
    // koliko korpus sme da se suzi: dozvoljene mere vrste (uređaji i ručno upisana širina ostaju)
    const sme = e => e.sirinaMoja || e.frizider || e.frizRam || e.kolona || e.masina || e.rerna || e.ploca || e.sporet || e.zica || e.vrataPoVisini || e.uredjajPod ? 0 : Math.max(0, r1(e.sirina - GRANICE[klasaSirenja(e)][0]));
    const suzi = (l, treba) => { while (treba > 0.05) { const m = l.map(q => [q, sme(q.e)]).filter(q => q[1] > 0.05); if (!m.length) break; const uk = m.reduce((a, q) => a + q[1], 0); for (const [q, s] of m) { const v = r1(Math.min(s, treba, Math.max(0.1, Math.min(treba, uk) * s / uk))); if (v < 0.05) continue; promeniSirinu(q.e, r1(q.e.sirina - v), true, true); q.w = siroko(q.e); treba = r1(treba - v); } } return treba; };
    const stavi = (d, q) => { d.st.push(q); d.st.sort((m, n) => m.x + m.w / 2 - n.x - n.w / 2); };
    const z0 = k => (auto.zidovi.find(q => q.kljuc === k) || {}).naziv;
    const fale = {};   // koliko mm nedostaje za ono što nije stalo
    for (const s of [...stavke].sort((a, b) => !!a.dop - !!b.dop)) { if (s.v === "ugao") continue; let e; try { e = napravi(s); } catch (er) { continue; } e._moj = s.id; if (s.dop) e._dm = true; let w = siroko(e); const c = s.x + w / 2;
        const blizu = (m, n) => Math.max(m.a - c, c - m.b, 0) - Math.max(n.a - c, c - n.b, 0), fali = q => r1(w - (q.b - q.a - zbir(q)));
        let d = slob.filter(q => q.zid === s.zid && fali(q) <= 0.05).sort(blizu)[0];
        if (!d) {   // ne staje: prvo se sužavaju ostali, pa i novi, tek onda ugaoni; niko se ne briše
            const zaliha = q => q.st.reduce((a, x) => a + sme(x.e), 0) + sme(e), ug = q => ugaoDo(q).reduce((a, u) => a + u.ima, 0); d = slob.filter(q => q.zid === s.zid && fali(q) <= zaliha(q) + 0.05).sort(blizu)[0] || slob.filter(q => q.zid === s.zid && fali(q) <= zaliha(q) + ug(q) + 0.05).sort(blizu)[0];
            if (d) { let t = suzi(d.st, fali(d)); if (t > 0.05) { const n = { e, w }; t = suzi([n], t); w = n.w; } if (t > 0.05) suziUgao(d, t); } }
        if (!d) { d = slob.filter(q => q.zid === s.zid && fali(q) <= ugaoDo(q).reduce((z, u) => z + u.ima, 0) + 0.05).sort(blizu)[0]; if (d) suziUgao(d, fali(d)); }
        if (!d) { const l = slob.filter(q => q.zid === s.zid); fale[s.id] = l.length ? Math.max(1, Math.round(Math.min(...l.map(q => fali(q) - q.st.reduce((a, x) => a + sme(x.e), 0) - sme(e) - ugaoDo(q).reduce((a, u) => a + u.ima, 0))) * 10)) : 0; if (!s.dop) poruke.push(neStajeTekst(s, z0(s.zid), fale[s.id])); continue; }
        stavi(d, { e, w, x: s.x, moj: true }); }
    // tačna mesta: bez preklapanja, uska rupa se zatvara
    const poravnaj = d => { const l = d.st; let p = d.a; for (const q of l) { q.x = Math.max(q.x, p); if (q.x - p < NAJ) q.x = p; p = q.x + q.w; } p = d.b; for (const q of [...l].reverse()) { if (q.x + q.w > p) q.x = p - q.w; if (p - q.x - q.w < NAJ && p === d.b) q.x = p - q.w; p = q.x; } l.forEach(q => { q.x = r1(q.x); }); };
    slob.forEach(poravnaj);
    if (samo) return { poruke, plan: { ...auto, zidovi: auto.zidovi.map(z => ({ ...z, gornjiRed: [], praznaGornja: [], donjiRed: delovi.filter(d => d.zid === z.kljuc).flatMap(d => d.cvrst ? [{ ...d.cvrst, x: d.cvrst.ugao && d.cvrst.slepoDesno !== false ? r1(krajZida(z) - d.cvrst.sirina) : d.x }] : d.st.map(q => ({ ...q.e, x: r1(q.x + sirinaMaski(q.e)) }))) })) } };
    const rupe = d => { const r = []; let p = d.a; for (const q of d.st) { r.push([p, q.x]); p = q.x + q.w; } r.push([p, d.b]); return r; };
    // fali do 50 mm: korisnikov korpus se pomeri taman toliko, ako sa druge strane ima mesta
    const razmakni = (treba, zid) => { for (const d of slob) { if (zid && d.zid !== zid) continue; const R = rupe(d); for (let i = 0; i < R.length; i++) { const m = r1(treba - (R[i][1] - R[i][0])); if (m <= 0.05 || m > 5) continue;
        for (const [q, j, sm] of [[d.st[i - 1], i - 1, -1], [d.st[i], i + 1, 1]]) { if (!q || !q.moj) continue; const ost = r1(R[j][1] - R[j][0] - m); if (ost < -0.05 || ost > 0.05 && ost < NAJ) continue; q.x = r1(q.x + sm * m); poruke.push(`${q.e.naziv || "Korpus"}: pomereno ${Math.round(m * 10)} mm ${sm < 0 ? "levo" : "desno"} da stane ostatak.`); return true; } } } return false; };
    const gde = v => { for (const d of slob) for (const q of d.st) if (vrstaElementa(q.e) === v) return { zid: d.zid, x: q.x, w: q.w }; return null; };
    // mašina levo ili desno od sudopere: po izboru, a bez izbora kao u osnovnom rasporedu (korisnik 25.12.)
    const mS = (auto.opcije || {}).masinaStrana, mStrana = ["levo", "desno"].includes(mS) ? mS : uzorak.masina && uzorak.sudopera && uzorak.masina.e.x < uzorak.sudopera.e.x ? "levo" : "desno", dodjiDo = (a, b, w, x) => { const l = x - a, d = b - x - w; return Math.min(l, d) < 30 ? (l <= d ? a : b - w) : x; };
    if (delovi.some(d => d.cvrst && d.cvrst.ugao && d.cvrst.hasSink)) ima.add("sudopera");   // sudopera je u slepom uglu
    const poStrani = v => mS && (v === "masina" || v === "sudopera");
    if (uzorak.sudopera && uzorak.masina && !ima.has("sudopera") && !ima.has("masina")) {                      // obe slaže aplikacija: idu zajedno, da za mašinu ostane mesto na pravoj strani
        const par = siroko(uzorak.masina.e) + siroko(uzorak.sudopera.e) - uzorak.sudopera.e.sirina + 60; if (!slob.some(d => d.zid === uzorak.sudopera.zid && rupe(d).some(([a, b]) => b - a >= par - 0.05))) razmakni(par, uzorak.sudopera.zid);
        for (const sir of [...new Set([uzorak.sudopera.e.sirina, 60])]) { const es = kopija(uzorak.sudopera.e), em = kopija(uzorak.masina.e); if (sir !== es.sirina) promeniSirinu(es, sir); const ws = siroko(es), wm = siroko(em), off = mStrana === "levo" ? wm : 0, c = uzorak.sudopera.e.x + uzorak.sudopera.e.sirina / 2; let naj = null;
            for (const d of slob) { if (d.zid !== uzorak.sudopera.zid) continue; for (const [a, b] of rupe(d)) { if (b - a < ws + wm - 0.05) continue; const x = dodjiDo(a, b, ws + wm, Math.min(Math.max(c - ws / 2 - off, a), b - ws - wm)), k = Math.abs(x + off + ws / 2 - c); if (!naj || k < naj.k) naj = { d, x, k }; } }
            if (naj) { stavi(naj.d, { e: es, w: ws, x: r1(naj.x + off) }); stavi(naj.d, { e: em, w: wm, x: r1(naj.x + (mStrana === "levo" ? 0 : ws)) }); ima.add("sudopera"); ima.add("masina"); break; } } }
    // uređaji koje korisnik nije postavio: najbliže mestu gde bi ih aplikacija stavila, mašina uz sudoperu, žica uz ploču
    const red9 = ["friz", "frizVisokar", "stub", "visokar", "sudopera", "sporet", "rerna", "ploca", "masina", "zica"], probano = new Set();
    for (const v of red9) { const u = uzorak[v]; if (!u || ima.has(DEF[v][3])) continue;
        const uz = v === "masina" ? gde("sudopera") : v === "sudopera" ? gde("masina") : v === "zica" ? gde("sporet") || gde("rerna") || gde("ploca") : null, zid = uz ? uz.zid : u.zid, c = uz ? uz.x + uz.w / 2 : u.e.x + u.e.sirina / 2;
        for (const sir of v === "sudopera" && u.e.sirina > 60 ? [u.e.sirina, 60] : [u.e.sirina]) { const e = kopija(u.e); if (sir !== e.sirina) promeniSirinu(e, sir); const w = siroko(e); let naj = null;
            for (const d of slob) for (let [a, b] of rupe(d)) { if (["rerna", "ploca", "sporet"].includes(v)) { const vis = x => d.st.some(q => (q.e.tip === "PLAKAR" || q.e.kolona || q.e.frizRam) && Math.abs(x === a ? q.x + q.w - a : q.x - b) < 0.1), a2 = vis(a) ? a + 15 : a, b2 = vis(b) ? b - 15 : b; if (b2 - a2 >= w - 0.05) { a = a2; b = b2; } } if (b - a < w - 0.05 || (v === "zica" && uz && d.zid !== zid)) continue; let x = Math.min(Math.max(c - w / 2, a), b - w); x = dodjiDo(a, b, w, x); const kriva = uz && poStrani(v) && d.zid === zid && (v === "masina") !== ((x + w / 2 < c) === (mStrana === "levo")), k = Math.abs(x + w / 2 - c) + (kriva ? 500 : 0) + (d.zid === zid ? 0 : 1000); if (!naj || k < naj.k) naj = { d, x, k, kriva }; }
            if (naj) { if (naj.kriva) poruke.push(`Mašina nije ${mStrana} od sudopere, jer na toj strani nema mesta. Pomerite ${v === "masina" ? "sudoperu" : "mašinu"}.`); stavi(naj.d, { e, w, x: r1(naj.x) }); ima.add(DEF[v][3]); break; } }
        if (!ima.has(DEF[v][3]) && v !== "zica" && !probano.has(v)) { probano.add(v); if (razmakni(siroko(u.e))) { red9.push(v); continue; } }
        if (!ima.has(DEF[v][3])) poruke.push(v === "zica" && uz ? "Žica: nema mesta uz rernu ili šporet, pa nije postavljena." : `${DEF[v][1]}: nije ostalo mesta, pa nije postavljeno.`); }
    let trebaFiokar = !stavke.some(s => s.v === "fiokar") && auto.zidovi.some(z => z.donjiRed.some(e => e.vrsta === "Fiokar" && !e.ploca && !e.stub));
    for (const z of ras.zidovi) { const red = [];
        for (const d of delovi.filter(q => q.zid === z.kljuc)) { if (d.cvrst) { red.push(d.cvrst); continue; }
            const niz = [], R = rupe(d), uUglu = q => /^Donji ugaoni/.test((q || {}).vrsta || "");
            const visoki = q => !!q && (q.e.tip === "PLAKAR" || !!q.e.kolona || !!q.e.frizRam || !!q.e.frizider), rer = q => !!q && !!(q.e.rerna && q.e.tip === "DONJI");
            R.forEach(([a, b], i) => { const g = r1(b - a), L0 = d.st[i - 1], D0 = d.st[i]; if (g >= 14.95 && g <= (V3 ? 29.95 : 25.05) && (visoki(L0) && rer(D0) || rer(L0) && visoki(D0))) { const w = V3 ? g : g >= 20 ? 20 : 15, e = jedanKorpus("zica", { sirina: w }); delete e.jedan; delete e.x; niz.push(e); } else if (g >= NAJ) { const n = Math.ceil(g / 80 - 1e-6), sir = [...Array(n)].map((_, j) => r1(j < n - 1 ? r1(g / n) : g - r1(g / n) * (n - 1)));
                for (const w of sir) { const f = trebaFiokar && w >= 40 && w <= 60; if (f) trebaFiokar = false; const e = jedanKorpus(f ? "fiokar" : w < 29.95 ? "otvorenaD" : "donji", { sirina: w }); delete e.jedan; delete e.x; e._dop = i; niz.push(e); } }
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
                ost = r1(mesto - m.reduce((s, e) => s + e.sirina, 0)); for (const e of m.filter(q => q._dop != null)) { const nova = r1(Math.min(GRANICE[klasaSirenja(e)][1], Math.max(15, e.sirina + ost))); ost = r1(ost - nova + e.sirina); if (nova !== e.sirina) promeniSirinu(e, nova); if (!ost) break; }
                if (ost < 0) ost = uskladiZid(m, mesto);
                if (ost >= 15 && !niz.pun) { niz.pun = true; const e = jedanKorpus(ost < 29.95 ? "otvorenaD" : "donji", { sirina: Math.min(80, ost) }); delete e.jedan; delete e.x; e._dop = -1; niz.push(e); mere0.set(e, e.sirina); continue; }   // praznina: korpus, ne široka maska
                if (ost < -0.05 && !m.some(e => e._dop != null)) { const cuvani = m.filter(e => e._moj); cuvani.forEach(e => { e._mojS = e._moj; delete e._moj; }); ost = uskladiZid(m, mesto); cuvani.forEach(e => { e._moj = e._mojS; delete e._mojS; }); }
                if (ost >= -0.05 || !niz.length) break;
                if (!niz.some(e => e._dop != null) && ugaoDo(d).reduce((z, u) => z + u.ima, 0) >= -ost && suziUgao(d, r1(-ost))) { mesto = r1(d.b - d.a); continue; }   // mesto za deko maske daje ugaoni
                const k = [...niz].reverse(), e = k.find(q => q._dop != null) || k.find(q => !q._moj) || k[0]; niz.splice(niz.indexOf(e), 1);
                if (e._dop == null) poruke.push(`${e.naziv}: nema mesta zbog deko maski, pa je izostavljen.`);
            }
            for (const e of niz) if (e._moj && Math.abs(e.sirina - mere0.get(e)) > 0.05) poruke.push(`${e.naziv}: sužen sa ${Math.round(mere0.get(e) * 10)} na ${Math.round(e.sirina * 10)} mm da stanu deko maske.`);
            if (ost > 0.05) {   // bez maskica: širi se korpus najbliži praznom mestu (korisnik 27.12.)
                let p = d.a, ix = m.length; for (let i = 0; i < m.length; i++) { const q = m[i]._moj && d.st.find(q => q.e === m[i]); if (q && q.x + (m[i - 1] && m[i - 1].deko ? m[i - 1].sirina : 0) - p > 0.3) { ix = m[i - 1] && m[i - 1].deko ? i - 1 : i; break; } p += m[i].sirina; }
                const cijeli = [L && L.ugao ? L : null, ...m, D && D.ugao ? D : null].filter(Boolean); popuniSirenjem(cijeli, ost, ix + (L && L.ugao ? 1 : 0), poruke); m = cijeli.filter(e => e !== L && e !== D); }
            srediSirine(m);
            m.forEach(e => { delete e._dop; }); red.push(...m); }
        z.donjiRed = red; if (auto.opcije) { let x = startZida(z); for (const e of red) { e.x = r1(x); x += e.sirina; } zoneDonjih(z, auto.opcije); for (const e of red) delete e.x; } }   // spoj dva korpusa se sklanja od instalacija
    for (const [e, w] of pocetni) if (w - e.sirina > 0.05) poruke.unshift(`Ugaoni korpus je sužen sa ${Math.round(w * 10)} na ${Math.round(e.sirina * 10)} mm da stane ono što ste postavili. Vrata su mu široka oko ${Math.round((e.sirina - (e.slepoCm || 60) - RAZMAK_UGLA) * 10)} mm.`);
    return { raspored: ras, poruke, fale };
}
export const bezOznaka = ras => { for (const z of ras.zidovi) for (const e of z.donjiRed) if (e._moj) { e.mojE = true; delete e._moj; if (e._dm) e.dopM = true; else delete e.dopM; delete e._dm; } return ras; };   // mojE: korisnikov korpus, ostaje i kad se posle promeni neko podešavanje

// ===== viseći koje je korisnik postavio (27.12.) =====
// plan: gotov raspored bez njih. Vraća izmene za opcije: gornjiRucno (redosled i širine) i mere / vrste po ključu, i ključ svake stavke.
export function gornjeIzStavki(plan, stavke) {
    const P = { gornjiRucno: {}, zamenaGornjih: {}, gornjiMere: {}, vrataGornjih: {} }, kljuc = {}, poruke = [], svojAsp = stavke.some(s => s.v === "ga");
    for (const z of plan.zidovi) { const mojeZ = stavke.filter(s => s.zid === z.kljuc), auto = z.gornjiRed.filter(pomicanGornji).sort((a, b) => a.x - b.x); if (!mojeZ.length && !(svojAsp && auto.some(g => g.aspirator))) continue;
        const nizovi = auto.reduce((a, g) => { const n = a[a.length - 1]; if (n && Math.abs(n.b - g.x) < 0.5) { n.b = r1(g.x + g.sirina); n.g.push(g); } else a.push({ a: g.x, b: r1(g.x + g.sirina), g: [g], st: [] }); return a; }, []);
        for (const s of mojeZ) { const w = s.s || DEF[s.v][2] || 60, c = s.x + w / 2, zbir = n => n.st.reduce((q, x) => q + x.w, 0), n = nizovi.filter(n => n.b - n.a - zbir(n) >= w - 0.05).sort((m, k) => Math.max(m.a - c, c - m.b, 0) - Math.max(k.a - c, c - k.b, 0))[0];
            if (!n) { poruke.push(`${DEF[s.v][1]}: na tom zidu nema dovoljno mesta za viseći.`); continue; } n.st.push({ s, w, x: s.x }); n.st.sort((p, q) => p.x + p.w / 2 - q.x - q.w / 2); }
        for (const n of nizovi) { let p = n.a; const l = n.st; for (const q of l) { q.x = Math.max(q.x, p); if (q.x - p < NAJ) q.x = p; p = q.x + q.w; } p = n.b; for (const q of [...l].reverse()) { if (q.x + q.w > p) q.x = p - q.w; if (p === n.b && p - q.x - q.w < NAJ) q.x = p - q.w; p = q.x; } l.forEach(q => { q.x = r1(q.x); });
            const zatvoriUske = () => { let p = n.a; n.st.forEach((q, i) => { const g = r1(q.x - p), L = n.st[i - 1]; if (g > 0.05 && g < NAJ) { if (!q.asp && !(q.s && q.s.v === "ga")) { q.x = r1(q.x - g); q.w = r1(q.w + g); } else if (L && !L.asp && !(L.s && L.s.v === "ga")) L.w = r1(L.w + g); } p = r1(q.x + q.w); }); const z = n.st[n.st.length - 1], g = z && r1(n.b - z.x - z.w); if (g > 0.05 && g < NAJ && !z.asp && !(z.s && z.s.v === "ga")) z.w = r1(z.w + g); };
            const rupe = () => { const r = []; let p = n.a; for (const q of n.st) { r.push([p, q.x]); p = q.x + q.w; } r.push([p, n.b]); return r; };
            const asp = !svojAsp && n.g.find(g => g.aspirator); if (asp) { const w = asp.sirina, g = rupe().filter(([a, b]) => b - a >= w - 0.05).map(([a, b]) => { let x = Math.min(Math.max(asp.x, a), b - w); if (x - a < NAJ) x = a; else if (b - x - w < NAJ) x = b - w; return x; }).sort((a, b) => Math.abs(a - asp.x) - Math.abs(b - asp.x))[0];
                if (g == null) poruke.push("Aspirator: nema mesta pored visećih koje ste postavili."); else { if (Math.abs(g - asp.x) > 0.5) poruke.push(`Aspirator je pomeren za ${Math.round(Math.abs(g - asp.x) * 10)} mm zbog visećih koje ste postavili.`); n.st.push({ asp: true, w, x: r1(g) }); n.st.sort((p, q) => p.x - q.x); } }
            zatvoriUske(); const R = rupe(), red = []; R.forEach(([a, b], i) => { const g = r1(b - a); if (g > 0.05) { const k = Math.max(1, Math.round(g / 70)); let x = a; for (let j = 0; j < k; j++) { const w = r1(j < k - 1 ? Math.round(g / k) : b - x); red.push({ k: r1(x), w }); x += w; } } const q = n.st[i]; if (q) { red.push({ k: q.x, w: q.w, ...(q.asp || q.s.v === "ga" ? { asp: true } : {}) });
                    if (q.s) { const kl = z.kljuc + ":" + q.x; kljuc[q.s.id] = kl; if (q.s.v === "gs") P.zamenaGornjih[kl] = "staklo"; if (q.s.v === "gp") P.zamenaGornjih[kl] = "polica"; if (q.s.vis || q.s.dub) P.gornjiMere[kl] = { ...(q.s.vis ? { visina: q.s.vis } : {}), ...(q.s.dub ? { dubina: q.s.dub } : {}) }; if (q.s.vr) P.vrataGornjih[kl] = q.s.vr; } } });
            (P.gornjiRucno[z.kljuc] = P.gornjiRucno[z.kljuc] || []).push({ a: n.a, b: n.b, l: red }); } }
    return { izmene: P, kljuc, poruke };
}
// viseći na zidovima koje je korisnik slagao ili ručno pomerao → stavke; ostale ručne izmene visećih ostaju kakve su
export function gornjeIzPlana(plan, po, sl) {
    const l = [], staro = sl.gornje || [], klj = sl.kljG || {}, zidovi = new Set([...Object.keys(po.gornjiRucno || {}), ...Object.keys(sl.rucnoG || {}), ...staro.map(s => s.zid)]), svoj = q => zidovi.has(String(q).split(":")[0]);
    for (const z of plan.zidovi) { if (!zidovi.has(z.kljuc)) continue; const poc = q => q.startsWith(z.kljuc + ":"), rukom = JSON.stringify((po.gornjiRucno || {})[z.kljuc] || null) !== JSON.stringify((sl.rucnoG || {})[z.kljuc] || null) || [...Object.keys(po.gornjiSirine || {}), ...Object.keys(po.gornjiPodela || {}), ...(po.gornjiSpoj || [])].some(poc);
        for (const g of z.gornjiRed.filter(pomicanGornji)) { const kl = z.kljuc + ":" + (g.x0 ?? Math.round(g.x)), id = Object.keys(klj).find(q => klj[q] === kl); if (!id && !rukom) continue; const m = (po.gornjiMere || {})[kl] || {}, vr = (po.vrataGornjih || {})[kl];
            l.push({ id: id || noviIdSl(), v: g.aspirator ? "ga" : g.staklo ? "gs" : g.otvoren ? "gp" : "gv", zid: z.kljuc, x: g.x, s: g.sirina, ...(m.visina ? { vis: m.visina } : {}), ...(m.dubina ? { dub: m.dubina } : {}), ...(vr ? { vr } : {}) }); } }
    return { gornje: l, cisto: bezGornjih(po, svoj) };
}
export function bezGornjih(po, svoj) { const o = { ...po }; delete o.gornjiRucno; for (const k of ["gornjiSirine", "gornjiPodela", "gornjiMere", "vrataGornjih", "zamenaGornjih"]) if (o[k]) o[k] = Object.fromEntries(Object.entries(o[k]).filter(([q]) => !svoj(q))); if (o.gornjiSpoj) o.gornjiSpoj = o.gornjiSpoj.filter(q => !svoj(q)); return o; }

// ===== crtanje =====
const NS = "http://www.w3.org/2000/svg";
const S = (t, a, u, tekst) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a || {})) if (v != null) e.setAttribute(k, v); if (tekst != null) e.textContent = tekst; if (u) u.append(e); return e; };
// sličica korpusa spreda za paletu
export function slicica(v) {
    const s = S("svg", { viewBox: "0 0 60 60", "aria-hidden": "true" }), r = (x, y, w, h, x2 = {}) => S("rect", { x, y, width: w, height: h, rx: 1.5, fill: "none", stroke: "currentColor", "stroke-width": 2, ...x2 }, s), l = (x1, y1, x2, y2) => S("line", { x1, y1, x2, y2, stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" }, s), k = (cx, cy, q) => S("circle", { cx, cy, r: q, fill: "none", stroke: "currentColor", "stroke-width": 2 }, s);
    if (/^g[vspab]$/.test(v)) { l(6, 6, 54, 6); if (v === "gb") { r(8, 12, 44, 20); l(26, 28, 34, 28); r(12, 32, 36, 24, { "stroke-dasharray": "3 3" }); } else { r(12, 10, 36, 40); if (v === "gv") { l(30, 10, 30, 50); l(26, 40, 26, 45); l(34, 40, 34, 45); } if (v === "gs") { l(30, 10, 30, 50); l(17, 26, 25, 17); l(35, 26, 43, 17); } if (v === "gp") { l(12, 23, 48, 23); l(12, 36, 48, 36); } if (v === "ga") { l(12, 40, 48, 40); [22, 30, 38].forEach(x => l(x, 44, x, 47)); } } }
    else if (v === "friz" || v === "frizVisokar") { r(17, 4, 26, 52); l(17, 22, 43, 22); l(22, 12, 22, 17); l(22, 27, 22, 36); if (v === "frizVisokar") r(12, 2, 36, 56, { "stroke-dasharray": "3 3" }); }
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
export function crtajTlocrt(plan, izabran, { gore = false, oznake = [] } = {}) {
    const Z = zraciZidova(plan.zidovi), s = S("svg", { class: "sl-tlocrt", role: "group", "aria-label": "Prostor gledano odozgo" }), T = (k, x, d) => { const z = Z[k]; return [z.o[0] + z.u[0] * x + z.n[0] * d, z.o[1] + z.u[1] * x + z.n[1] * d]; };
    const sve = Object.entries(Z).flatMap(([k, z]) => [T(k, 0, 0), T(k, z.L, 0), T(k, 0, 110), T(k, z.L, 110)]), X = sve.map(q => q[0]), Y = sve.map(q => q[1]), x0 = Math.min(...X) - 34, y0 = Math.min(...Y) - 34, W = Math.max(...X) + 34 - x0, H = Math.max(...Y) + 34 - y0; s.setAttribute("viewBox", `${x0} ${y0} ${W} ${H}`); const f = Math.max(9, W / 42);
    const cetvor = (k, a, b, d0, d1, at, u = s) => S("polygon", { points: [T(k, a, d0), T(k, b, d0), T(k, b, d1), T(k, a, d1)].map(q => q.map(r1).join(",")).join(" "), ...at }, u);
    const natpis = (k, x, d, tekst, at = {}, u = s, siri = 999) => { const [px, py] = T(k, x, d), usp = Z[k].u[0] === 0, v = Math.min(f, siri * 1.7 / Math.max(3, tekst.length)); if (v < f * 0.45) return; S("text", { x: px, y: py + v * 0.35, "font-size": r1(v), "text-anchor": "middle", transform: usp ? `rotate(-90 ${r1(px)} ${r1(py)})` : null, ...at }, u, tekst); };
    const o = plan.opcije || {}, ploca = k => Number((STANDARD.dubineZidova || {})[k]) || 60, dubEl = (k, e) => e.stub ? (e.prepreka ? 12 : e.stubDubina) : e.frizider ? (e.frizDubina || 65) + 3 : ploca(k);
    const linija = (p, q, at) => S("line", { x1: r1(p[0]), y1: r1(p[1]), x2: r1(q[0]), y2: r1(q[1]), class: "sl-kota", ...at }, s);
    // korpus se crta kao pravi korpus gledan odozgo, bez radne ploče (korisnik 27.12.)
    const korpus = (z, e, d, u, boks, visi) => { const k = z.kljuc, a = e.x, b = e.x + e.sirina, v = vrstaElementa(e), t = (x, y) => T(k, x, y);
        if (e.maska) return korpusOdozgo(u, t, { a, b, d1: d, vrsta: "ploca" });
        if (!visi && (e.frizider || v === "friz" || v === "sporet")) return korpusOdozgo(u, t, { a, b, d1: d, vrsta: "uredjaj", ringle: v === "sporet" });
        const desno = e.ugaoL || e.ugaoLKrak ? a + b > z.duzina : e.slepoDesno !== false, sl = e.ugaoL || e.ugaoLKrak ? 60 : (e.slepoCm || 60) + RAZMAK_UGLA, m = desno ? b - sl : a + sl, ug = e.ugao && e.sirina > sl + 5;   // vrata ugaonog su do slepog fronta
        korpusOdozgo(u, t, { a, b, d1: d, dubina: visi ? null : e.dubina, vrsta: e.aspirator ? "aspirator" : v === "sudopera" || v === "zica" ? v : e.drawerCount && !e.kolona && v !== "rerna" ? "fioke" : "vrata", uredjajUgradni: !visi && (["rerna", "masina", "frizVisokar"].includes(v) || e.kolona && (e.rerna || e.mikrotalasna)),
            vrh: visi, otvoren: e.otvoren, polica: e.shelfCount > 0, vrata: e.drawerCount && !e.frontCount ? 1 : e.frontCount, ...(ug ? { otvor: desno ? [a, m] : [m, b], slepo: e.ugaoL || e.ugaoLKrak ? null : desno ? [m, b] : [a, m] } : {}), bezBoka: e.ugaoL || e.ugaoLKrak ? (desno ? "D" : "L") : null }); };
    plan.zidovi.forEach((z, i) => { const k = z.kljuc; cetvor(k, i ? -10 : 0, z.duzina + (i < plan.zidovi.length - 1 ? 10 : 0), -10, 0, { class: "sl-zid" });   // zidovi su spojeni i u uglu
        for (const p of (o.prozori || []).filter(q => q.zid === k)) cetvor(k, p.x, p.x + p.sirina, -10, 0, { class: "sl-prozor" });
        natpis(k, z.duzina / 2, -22, `${plan.zidovi.length > 1 ? z.naziv + " · " : ""}${Math.round(z.duzina * 10)} mm`, { class: "sl-mera" });
        for (const e of z.donjiRed) { if (e.deko || e.sirina < 0.5) continue; const d = dubEl(k, e), a = e.x, b = e.x + e.sirina, moj = e._moj;
            const g = S("g", { class: "sl-el" + (gore ? " dole" : (moj && !e._dm ? " moj" : e.stub ? " prepreka" : "") + (izabran && (moj === izabran || izabran === `${k}:d:${z.donjiRed.indexOf(e)}`) ? " izabran" : "")), "data-sl": gore ? null : moj || null, "data-el": gore || e.stub || e.maska ? null : `${k}:d:${z.donjiRed.indexOf(e)}`, ...(moj && !gore ? { tabindex: 0, role: "button", "aria-label": e.naziv } : {}) }, s);
            if (e.stub) cetvor(k, a, b, 0.5, d, {}, g); else korpus(z, e, d, g); if (gore) continue; const v = vrstaElementa(e); natpis(k, (a + b) / 2, 22, e.stub ? (e.prepreka === "vrata" ? "vrata" : e.prepreka || "stub") : KRATKO[v] || (e.maska ? "" : e.ugao ? "Ugao" : e.drawerCount ? "Fioke" : e.otvoren ? "Polica" : "Vrata"), {}, g, e.sirina); if (!e.stub) natpis(k, (a + b) / 2, 44, String(Math.round(e.sirina * 10)), { class: "sl-sir" }, g, e.sirina); }
        if (gore) for (const boks of [true, false]) z.gornjiRed.forEach((e, i) => { if (e.deko || !!e.boks !== boks || e.sirina < 0.5) return; const moj = e._moj, oz = `${k}:g:${i}`, d = boks ? Math.max(40, Number(o.boksDubina) || 45) : (Number(e.dubina) || 30) + 2;
            const g = S("g", { class: "sl-el gore" + (boks ? " boks" : "") + (moj ? " moj" : "") + (izabran && (moj === izabran || oz === izabran) ? " izabran" : ""), "data-sl": moj || null, "data-el": oz, ...(moj ? { tabindex: 0, role: "button", "aria-label": e.naziv } : {}) }, s);
            korpus(z, e, d, g, boks, true); if (boks) { natpis(k, e.x + e.sirina / 2, d - 6, "Boks", {}, g, e.sirina); return; }
            natpis(k, e.x + e.sirina / 2, 11, e.aspirator ? "Aspirator" : e.ugao ? "Ugao" : e.staklo ? "Staklo" : e.otvoren ? "Polica" : e.iznadFrizidera ? "Iznad friž." : "Vrata", {}, g, e.sirina); natpis(k, e.x + e.sirina / 2, 24, String(Math.round(e.sirina * 10)), { class: "sl-sir" }, g, e.sirina); });
        for (const q of oznake.filter(q => q.zid === k)) { S("circle", { cx: r1(T(k, q.x, -5)[0]), cy: r1(T(k, q.x, -5)[1]), r: r1(f * 0.42), class: "sl-oznaka " + q.v }, s); natpis(k, q.x, -5, q.t, { class: "sl-oznaka-t", "font-size": r1(f * 0.5) }, s); }
        // razmak u uglu zatvara maska u ravni frontova
        for (const [a, b] of [z.pocetak > 0 ? [z.pocetak - RAZMAK_UGLA, z.pocetak] : null, z.krajUgla > 0 ? [z.duzina - z.krajUgla, z.duzina - z.krajUgla + RAZMAK_UGLA] : null].filter(Boolean)) cetvor(k, a, b, ploca(k) - 5, ploca(k), { class: "sl-maska" });
        // dubina korpusa: po jedna mera za svaku različitu dubinu na zidu
        const bilo = new Set(); for (const e of [...z.donjiRed].sort((p, q) => q.sirina - p.sirina)) { const dub = e.frizider ? e.frizDubina || 65 : e.dubina; if (gore || e.deko || e.maska || e.stub || e.ugao || !dub || e.sirina < 44 || bilo.has(dub)) continue; bilo.add(dub);
            const x = e.x + 4, p = T(k, x, 1), q = T(k, x, dubEl(k, e) - 1), kl = { class: "sl-kota" + (e._moj && !e._dm ? " tamna" : "") }; linija(p, q, kl); for (const d of [1, dubEl(k, e) - 1]) linija(T(k, x - 2, d), T(k, x + 2, d), kl);
            const [tx, ty] = T(k, x + 5, dubEl(k, e) / 2 + 1), v = Math.min(f * 0.75, 8); S("text", { x: r1(tx), y: r1(ty + v * 0.35), "font-size": r1(v), "text-anchor": "middle", transform: Z[k].u[0] === 0 ? null : `rotate(-90 ${r1(tx)} ${r1(ty)})`, class: "sl-dub" + (e._moj && !e._dm ? " tamna" : "") }, s, String(Math.round(dub * 10))); } });
    // zubić u zidu: deo koji izlazi vidi se kao zid, i preko poleđine korpusa koja se tu useca (korisnik 25.12.)
    for (const z of plan.zidovi) for (const q of (o.zubovi || []).filter(q => (q.zid || "A") === z.kljuc && q.dubina > 0 && q.sirina > 0)) { const a = Math.max(0, q.x), b = Math.min(z.duzina, q.x + q.sirina); if (b - a < 0.5) continue;
        cetvor(z.kljuc, a, b, -0.5, q.dubina, { class: "sl-zid sl-zub" }); natpis(z.kljuc, (a + b) / 2, q.dubina + 7, `zubić ${Math.round(q.dubina * 10)}`, { class: "sl-zub-t" }, s, Math.max(30, b - a)); }
    // slobodan prolaz između dva naspramna reda (najuže mesto)
    if (Z.A && Z.B && Z.C) { const red = k => plan.zidovi.find(z => z.kljuc === k).donjiRed.filter(e => !e.deko && e.sirina > 0.5).map(e => ({ d: dubEl(k, e), y: [T(k, e.x, 0)[1], T(k, e.x + e.sirina, 0)[1]].sort((p, q) => p - q) })), dA = red("A"), dC = red("C"), W2 = Math.abs(Z.C.o[0] - Z.A.o[0]); let n = null;
        const yB = Z.B.o[1] + ploca("B") + 8; for (const p of dA) for (const q of dC) { const y0 = Math.max(p.y[0], q.y[0], yB), y1 = Math.min(p.y[1], q.y[1]); if (y1 - y0 < 8) continue; const w = W2 - p.d - q.d; if (!n || w < n.w - 0.1) n = { w, y: (y0 + y1) / 2, x: Z.A.o[0] + p.d }; }
        if (n && n.w > 30) { linija([n.x, n.y], [n.x + n.w, n.y]); for (const x of [n.x, n.x + n.w]) linija([x, n.y - 3], [x, n.y + 3]); S("text", { x: r1(n.x + n.w / 2), y: r1(n.y - 4), "font-size": r1(f * 0.85), "text-anchor": "middle", class: "sl-mera" }, s, `prolaz ${Math.round(n.w * 10)}`); } }
    // 🍸 šank i ostrvo: stoje u sobi, pa se crtež po potrebi proširi
    if ((o.sankLista || []).length) { const zz = plan.zidovi.map(z => ({ kljuc: z.kljuc, duzina: z.duzina, pocetak: Z[z.kljuc].o, pravac: Z[z.kljuc].u, normala: Z[z.kljuc].n })), dub = Object.fromEntries(plan.zidovi.map(z => [z.kljuc, z.donjiRed.length ? ploca(z.kljuc) : 0])), vb = [x0, y0, x0 + W, y0 + H];
        for (const [q, i] of o.sankLista) for (const [x, y] of crtajSankOdozgo(S, korpusOdozgo, s, q, zz, { dub }, { "data-sank": i, tabindex: 0, role: "button", "aria-label": "Šank" })) { vb[0] = Math.min(vb[0], x - 20); vb[1] = Math.min(vb[1], y - 20); vb[2] = Math.max(vb[2], x + 20); vb[3] = Math.max(vb[3], y + 20); }
        s.setAttribute("viewBox", [vb[0], vb[1], vb[2] - vb[0], vb[3] - vb[1]].map(r1).join(" ")); }
    s.uZid = (cx, cy) => { const m = s.getScreenCTM(); if (!m) return null; const p = new DOMPoint(cx, cy).matrixTransform(m.inverse()); let naj = null;
        for (const [k, z] of Object.entries(Z)) { const x = (p.x - z.o[0]) * z.u[0] + (p.y - z.o[1]) * z.u[1], d = (p.x - z.o[0]) * z.n[0] + (p.y - z.o[1]) * z.n[1], van = Math.max(0, -x, x - z.L); if (d < -45 || d > 130 || van > 45) continue; const r = Math.abs(d - 30) + van; if (!naj || r < naj.r) naj = { zid: k, x: Math.min(z.L, Math.max(0, x)), r }; } return naj; };
    return s;
}
// ===== ekran =====
// o: { h, poruka, stavke, gornje, pun, gore, plan(stavke, gornje, pun) → { plan, po, poruke }, sacuvaj(stavke, gornje, pun, gore), opcije(izmene, stavke, gornje) → { st, sg }, podesavanja(po, plan, menjaj), gotovo, nazad, pametno, krug }
// Prvo korisnik postavlja svoje (pun = false), pa „Dopuni“ popuni ostatak (korisnik 27.12.). Posle toga svaka izmena odmah preračuna kuhinju.
// isti meni za ubacivanje i u nacrtu spreda (korisnik 28.12.): dodir na sličicu pa na zid, ili prevlačenje na mesto
// o: { h, plan, stanje: { v, gore }, mesto(cx, cy) → { zid, x } | null, ubaci(v, m), osvezi() }
export function meniUbacivanja(o) {
    const { h, stanje: q } = o, broj = v => o.plan.zidovi.reduce((n, z) => n + (/^g/.test(v) ? z.gornjiRed.filter(e => !e.deko && !e.ugao && (e.boks ? "gb" : e.aspirator ? "ga" : e.staklo ? "gs" : e.otvoren ? "gp" : "gv") === v) : z.donjiRed.filter(e => !e.deko && !e.stub && !e.ugao && !(e.prazno && e.maska) && porodica(stavkaZa(e)) === v)).length, 0);
    const paleta = h("div", { class: "sl-paleta" }, ...(q.gore ? VRSTE_GORNJE : PONUDA).map(([v, t]) => { const n = broj(v), b = h("button", { type: "button", class: "sl-plocica" + (q.v === v ? " aktivan" : ""), "data-vrsta": v }, slicica(v), h("span", {}, t), n ? h("i", {}, n > 1 ? `✓ ${n}` : "✓") : null);
        b.addEventListener("click", ev => { if (ev.detail === 0) izaberi(v); }); b.addEventListener("pointerdown", ev => vuci(ev, v, t)); return b; }));
    const izaberi = v => { q.v = q.v === v ? null : v; for (const b of paleta.children) b.classList.toggle("aktivan", b.dataset.vrsta === q.v); o.osvezi(); };
    function vuci(ev, v, t) { if (ev.button > 0) return; if (ev.pointerType === "mouse") ev.preventDefault(); const x0 = ev.clientX, y0 = ev.clientY, uspravno = getComputedStyle(paleta).flexDirection === "column"; let senka = null;
        const pomeri = e => { const dx = e.clientX - x0, dy = e.clientY - y0; if (!senka) { if (Math.hypot(dx, dy) < 7) return; const niz = uspravno ? dy : dx, van = uspravno ? dx : dy; if (e.pointerType === "touch" && Math.abs(niz) > Math.abs(van) * 1.4) { kraj(); return; } senka = h("div", { class: "sl-senka" }, slicica(v), h("span", {}, t)); document.body.append(senka); }
            e.preventDefault(); senka.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; senka.classList.toggle("moze", !!o.mesto(e.clientX, e.clientY)); };
        const pusti = e => { const bilo = !!senka; kraj(); if (!bilo) { izaberi(v); return; } const m = o.mesto(e.clientX, e.clientY); if (m) { q.v = null; o.ubaci(v, m); } };
        const kraj = () => { removeEventListener("pointermove", pomeri); removeEventListener("pointerup", pusti); removeEventListener("pointercancel", kraj); if (senka) senka.remove(); senka = null; };
        addEventListener("pointermove", pomeri, { passive: false }); addEventListener("pointerup", pusti); addEventListener("pointercancel", kraj); }
    return h("aside", { class: "ponuda-nacrta" }, h("div", { class: "cipovi" }, ...[[false, "Donji"], [true, "Gornji"]].map(([g, t]) => h("button", { class: "cip" + (!!q.gore === g ? " aktivan" : ""), "data-red-ponude": g ? "gornji" : "donji", onclick: () => { q.gore = g; q.v = null; o.osvezi(true); } }, t))), paleta);
}
// stavka iz menija dodata u spisak korpusa; jedinstveni uređaj zamenjuje stari. Vraća { st, sg, id, v }
export function dodajIzMenija(st, sg, v0, m, po) {
    const v = v0 === "friz" ? (po.frizider === "ugradni" ? "frizVisokar" : "friz") : v0 === "sporet" ? { sporet: "sporet", donji: "rerna" }[po.rerna] || "ploca" : v0, d = DEF[v], g = /^g/.test(v), s = { id: noviIdSl(), v, zid: m.zid, s: d[2], x: r1(m.x - (d[2] || 60) / 2) }, bez = l => d[3] && !VISE_KOMADA.has(v) ? l.filter(q => DEF[q.v][3] !== d[3]) : l, stari = !g && !VISE_KOMADA.has(v) && d[3] && st.find(q => DEF[q.v][3] === d[3]);
    if (stari && stari.v === v) { const q = { ...stari, zid: m.zid, x: r1(m.x - ((stari.el || {}).sirina || stari.s || 60) / 2) }; delete q.dop; return { v, id: q.id, st: [...bez(st), q], sg, premesten: d[1] }; }   // isti uređaj: premešta se sa svim merama
    return { v, id: s.id, st: g ? st : [...bez(st), s], sg: g ? [...bez(sg), s] : sg };
}
export const NEMA_MESTA = ime => `${ime}: nema mesta ni kad se ostali suze do najmanjih mera (širine koje ste sami upisali se ne diraju). Ništa nije promenjeno.`;
export function ekranSlaganja(o) {
    const { h } = o, { meni: padajuci } = napraviIzbor(h); let uredj = null, poSad = {}, st = o.stavke.slice(), sg = (o.gornje || []).slice(), pun = !!o.pun, gore = !!o.gore, izabran = null, bira = null, svg = null, plan = null, poruke = [];
    if (!pun) st = bezDopune(st);
    const okvir = h("div", { class: "sl-okvir" }), info = h("div", { class: "sl-info" }), paleta = h("div", { class: "sl-paleta" }), pogled = h("div", { class: "cipovi sl-pogled" }), pod = h("aside", { class: "sl-pod" }), dugmad = h("div", { class: "sl-dugmad" });
    const nadji = kl => { for (const z of plan.zidovi) for (const [red, l] of [["d", z.donjiRed], ["g", z.gornjiRed]]) { const i = l.findIndex((e, i) => e._moj ? e._moj === kl : kl === `${z.kljuc}:${red}:${i}`); if (i >= 0) return { z, k: z.kljuc, red, i, e: l[i] }; } return null; };
    const sirina = s => { const n = plan && nadji(s.id); return n ? n.e.sirina : s.s || DEF[s.v][2] || 60; };
    // ↶ Vrati korak (undo, korisnik 28.12.): svaka izmena u prozoru, do 30 koraka, zajedno sa podešavanjima
    const koraci = o.koraci ? o.koraci.l : [], slika = () => structuredClone({ st, sg, pun, o: o.stanje ? o.stanje() : null }), vratiSliku = q => { ({ st, sg, pun } = q); if (q.o && o.vratiStanje) o.vratiStanje(q.o); };
    const unapred = o.koraci ? o.koraci.n : [], premotaj = async (iz, u, t) => { const q = iz.pop(); if (q.proj) { u.push({ proj: await o.projekat() }); await o.vratiProjekat(q.proj); o.poruka(t); return; } u.push(upamti.sad); vratiSliku(q); izabran = bira = uredj = null; upamti.sad = null; await osvezi(); o.poruka(t); };
    const dUndo = parVrati(h, { poruka: o.poruka, broj: n => (n ? unapred : koraci).length, vrati: () => premotaj(koraci, unapred, "↶ Poslednja izmena je vraćena."), ponovi: () => premotaj(unapred, koraci, "↷ Izmena je ponovljena."), atr: o.koraci ? { "data-vrati-sl": o.idProjekta } : {} });
    const upamti = cuvaj => { const potpis = JSON.stringify([st, sg, pun, { ...poSad, zadrzano: 0 }], (k, v) => v === null ? undefined : v); if (upamti.sad && cuvaj && potpis !== upamti.potpis) { koraci.push(upamti.sad); if (koraci.length > 30) koraci.shift(); unapred.length = 0; } if (!upamti.sad || cuvaj) { upamti.sad = slika(); upamti.potpis = potpis; } dUndo.pisi(); };
    const osvezi = async (cuvaj = true) => { let r; try { r = o.plan(st, sg, pun); } catch (e) { console.error(e); o.poruka("Ovaj raspored ne može da se složi. Poslednja izmena je vraćena."); [st, sg] = osvezi.pre || [[], []]; r = o.plan(st, sg, pun); }
        osvezi.pre = [st.map(s => ({ ...s })), sg.map(s => ({ ...s }))]; plan = r.plan; poruke = r.poruke; poSad = r.po;
        if (izabran && izabran === osvezi.izb && JEDINSTVEN.has(uredj) && ![...st, ...sg].some(s => s.id === izabran)) izabran = kljucUredjaja(uredj);   // isti uređaj i kad se posle izmene pomeri
        const ni = izabran && nadji(izabran); if (!ni) izabran = null; else if (!bira) uredj = ni.red === "d" ? porodica(ni.e.ugao ? "ugao" : stavkaZa(ni.e)) : ni.e.aspirator ? "ga" : ni.e.boks ? "gb" : "gv"; osvezi.izb = izabran; svg = crtajTlocrt(plan, izabran, { gore, oznake: o.oznake || [] }); okvir.replaceChildren(svg); if (o.naSank) svg.addEventListener("click", ev => { const g = ev.target.closest("[data-sank]"); if (g) o.naSank(Number(g.dataset.sank)); }); crtajInfo(); crtajPaletu(); crtajDugmad();
        crtajPod(); upamti(cuvaj); if (cuvaj) await o.sacuvaj(st, sg, pun, gore); };
    const kljucUredjaja = v => { for (const z of plan.zidovi) { const i = z.donjiRed.findIndex(e => !e.deko && !e.stub && !e.ugao && porodica(stavkaZa(e)) === v); if (i >= 0) return z.donjiRed[i]._moj || `${z.kljuc}:d:${i}`; } return null; };
    const vrstaZa = v => v === "friz" ? (poSad.frizider === "ugradni" ? "frizVisokar" : "friz") : v === "sporet" ? { sporet: "sporet", donji: "rerna" }[poSad.rerna] || "ploca" : v;
    // levo: podešavanja onoga što je dodirnuto (na crtežu ili u ponudi desno)
    function crtajPod() { if (!o.podesavanja) return; const n = izabran && nadji(izabran), skr = uredj === crtajPod.bilo ? pod.scrollTop : 0; crtajPod.bilo = uredj; let iz = null;
        if (uredj) { const sir = n && n.red === "d" && !n.e.ugao && !BEZ_SIRINE.includes(stavkaZa(n.e)) && stavkaZa(n.e) !== "masina" ? (DEF[stavkaZa(n.e)] || [])[4] : null;
            iz = { v: uredj, ime: (PONUDA.find(q => q[0] === uredj) || DEF[uredj] || ["", ""])[1], uz: [sir ? padajuci("Širina", sir.map(w => [w, `${w * 10} mm`]), sir.find(w => Math.abs(n.e.sirina - w) < 0.05), w => { const s = moja(n); s.s = w; s.sr = true; izabran = s.id; osvezi(); }, { k: "sirinaKorpusa", prazno: `${Math.round(n.e.sirina * 10)} mm` }) : null,
                n ? h("button", { type: "button", class: "cip", onclick: ev => { const b = ev.currentTarget.getBoundingClientRect(); otvoriMeni(izabran, b.x, b.y); } }, "✎ Mere i ostalo") : bira ? h("p", { class: "sitno" }, "Dodirnite zid na crtežu da ga postavite, ili ga prevucite.") : null].filter(Boolean) }; }
        pod.replaceChildren(...[o.podesavanja(poSad, plan, menjaj, iz)].filter(Boolean)); pod.scrollTop = skr; }
    const menjaj = izm => { const r = o.opcije(izm, menjaDonji(izm) ? bezDopune(st) : st, sg); st = r.st; sg = r.sg; return osvezi(); };
    const postavi = (v, m, stari) => { const d = DEF[v], g = /^g/.test(v); bira = null;
        if (v === "gb") { izabran = null; return menjaj({ _boks: [m.zid, true] }); }
        if (stari) { if (stari.v === "ugao") { o.poruka("Ugao ima svoje mesto. Zid mu menjate levo, u podešavanjima."); return osvezi(false); } stari.x = r1(m.x - sirina(stari) / 2); stari.zid = m.zid; return osvezi(); }
        if (!g) { const pre = slika(), bilo = pun ? 0 : nestalo(plan, st).length; if (pun) { if (o.zadrzi) o.zadrzi(); st = zadrziSve(plan, st); } const n = dodajIzMenija(st, sg, v, m, { frizider: v === "frizVisokar" ? "ugradni" : "ne", rerna: { sporet: "sporet", rerna: "donji" }[v] }); st = n.st; izabran = n.id;
            return osvezi(false).then(() => { if (nestalo(plan, st).length > bilo) { vratiSliku(pre); izabran = null; o.poruka(NEMA_MESTA(d[1])); } else if (n.premesten) o.poruka(`${n.premesten}: u kuhinji je jedan komad, pa je premešten.`); return osvezi(); }); }
        let l = g ? sg : st; const zam = d[3] && l.find(s => DEF[s.v][3] === d[3]); if (zam) { l = l.filter(s => s !== zam); if (zam.v !== v) o.poruka(`${DEF[zam.v][1]} je zamenjen: ${d[1]}.`); }
        const s = { id: noviIdSl(), v, zid: m.zid, s: d[2], x: r1(m.x - (d[2] || 60) / 2) }; izabran = s.id; if (g) sg = [...l, s]; else st = [...l, s];
        if (g) { const izm = { gornji: true, ...(v === "ga" ? { aspirator: true } : {}) }, po = o.sada(); if (Object.keys(izm).some(k => po[k] === false || po[k] === "ne")) return menjaj(izm); }
        return osvezi(); };
    const skini = id => { st = st.filter(s => s.id !== id); sg = sg.filter(s => s.id !== id); izabran = uredj = null; return osvezi(); };
    // korpus koji je dopunila aplikacija, a korisnik mu menja meru, postaje korisnikov
    const moja = n => { let s = [...st, ...sg].find(q => q.id === n.e._moj); if (s) return s; if (n.red === "d") { s = novaStavka(n.e, n.k, n.e.x); st = [...st, s]; } else { s = { id: noviIdSl(), v: n.e.aspirator ? "ga" : n.e.staklo ? "gs" : n.e.otvoren ? "gp" : "gv", zid: n.k, x: n.e.x, s: n.e.sirina }; sg = [...sg, s]; } return s; };
    const ime = n => n.red === "g" ? (n.e.boks ? "Boks" : n.e.ugao ? "Ugaoni viseći" : n.e.iznadFrizidera ? "Viseći iznad frižidera" : DEF[n.e.aspirator ? "ga" : n.e.staklo ? "gs" : n.e.otvoren ? "gp" : "gv"][1]) : n.e.ugao ? "Ugaoni korpus" : DEF[stavkaZa(n.e)][1];
    // druga vrsta na istom mestu i u istoj meri (plav korpus tako postaje žut, korisnik 28.12.); fiokar je 300–600 mm, pa ostatak preuzimaju susedni
    const zameniVrstu = (n, v) => { const { e, k } = n, d = DEF[v], w = uMeri(v, e.sirina), s = { id: noviIdSl(), v, zid: k, s: BEZ_SIRINE.includes(v) ? null : w, x: r1(e.x) }, zam = d[3] && st.find(q => q.id !== e._moj && DEF[q.v][3] === d[3]);
        if (o.zadrzi) o.zadrzi(); if (zam) o.poruka(`${d[1]}: premešteno na ovo mesto.`); st = [...st.filter(q => q !== zam && q.id !== e._moj), s]; izabran = s.id; const pre = e.sirina;
        return osvezi().then(() => { const q = nadji(s.id); if (q && Math.abs(q.e.sirina - pre) > 0.5 && !BEZ_SIRINE.includes(v)) o.poruka(`${d[1]}: ${Math.round(q.e.sirina * 10)} mm. Ostatak mesta su preuzeli ostali korpusi.`); }); };
    // kružni meni sa merama: desni klik ili zadržan prst
    // raširi do korpusa levo / desno (korisnik 28.12.): prazno mesto do prvog suseda, ugla ili zida preuzima baš ovaj korpus, u dozvoljenim merama
    const praznoDo = (n, sm) => { const { z, e, red } = n, l = red === "d" ? z.donjiRed : z.gornjiRed, kr = x => x.x + x.sirina, nije = x => x !== e && (x.deko || x.prazno && x.maska), pred = x => x !== e && !nije(x) && !x.boks && !x.iznadFrizidera && (sm < 0 ? kr(x) <= e.x + 0.35 : x.x >= kr(e) - 0.35), sus = l.filter(pred).sort((a, b) => sm < 0 ? kr(b) - kr(a) : a.x - b.x)[0];
        const zid = red === "d" ? [startZida(z), krajZida(z)] : [z.pocetakGornji > 0 ? z.pocetakGornji : startZida(z), z.krajGornji > 0 ? z.duzina - z.krajGornji : krajZida(z)], visoki = red === "g" ? z.donjiRed.filter(x => (x.tip === "PLAKAR" || x.kolona || x.frizider || x.frizRam) && (sm < 0 ? kr(x) <= e.x + 0.35 : x.x >= kr(e) - 0.35)).map(x => sm < 0 ? kr(x) : x.x) : [];
        const do_ = sm < 0 ? Math.max(sus ? kr(sus) : zid[0], ...visoki) : Math.min(sus ? sus.x : zid[1], ...visoki), maske = red === "d" && !pun ? (sus ? sirinaMaski(sus) + sirinaMaski(e) : 1.8) : l.filter(x => x.deko && (sm < 0 ? x.x >= do_ - 0.35 && kr(x) <= e.x + 0.35 : x.x >= kr(e) - 0.35 && kr(x) <= do_ + 0.35)).reduce((a, x) => a + x.sirina, 0);
        return Math.max(0, r1((sm < 0 ? e.x - do_ : do_ - kr(e)) - maske)); };
    const rasiri = async (n, sm) => { const { e, red, k } = n, ima = praznoDo(n, sm), naj = red === "g" ? 80 : e.zica ? r1(Math.min(49.9, e.sirina + 4.9)) : GRANICE[klasaSirenja(e)][1], strana = sm < 0 ? "levo" : "desno";
        if (ima < 0.1) { o.poruka(`Već je spojen: ${strana} nema praznog mesta.`); return; } const plus = r1(Math.min(ima, Math.max(0, naj - e.sirina))); if (plus < 0.1) { o.poruka(`Ovaj korpus je već najširi (${Math.round(naj * 10)} mm).`); return; }
        const pre = slika(), bilo = pun ? 0 : nestalo(plan, st).length; if (red === "d" && pun) { if (o.zadrzi) o.zadrzi(); st = zadrziSve(plan, st); } const x0 = r1(e.x - sirinaMaski(e)), s = red === "d" ? st.find(q => q.id === e._moj) || st.find(q => q.zid === k && Math.abs(q.x - x0) < 0.06 && q.v !== "ugao") || moja(n) : moja(n);
        delete s.dop; s.s = r1(e.sirina + plus); if (sm < 0) s.x = r1((red === "d" ? x0 : e.x) - plus); izabran = s.id; await osvezi(false); if (red === "d" && nestalo(plan, st).length > bilo) { vratiSliku(pre); izabran = null; await osvezi(); o.poruka("Nema mesta za širenje. Ništa nije promenjeno."); return; } await osvezi(); const q = nadji(s.id); o.poruka(`Raširen ${strana}: ${Math.round((q ? q.e.sirina : s.s) * 10)} mm.` + (ima - plus > 0.1 ? ` To je najveća dozvoljena mera, ostaje ${Math.round((ima - plus) * 10)} mm.` : "")); };
    const mRasiri = (n, kraj) => ({ t: "Raširi", i: "pomeri", deca: [[-1, "levo"], [1, "desno"]].map(([sm, t]) => { const v = praznoDo(n, sm); return { t: "Do korpusa", z: t + (v >= 0.1 ? ` +${Math.round(v * 10)}` : ""), kraj: true, uradi: kraj(() => rasiri(n, sm)) }; }) });
    // sudopera u slepom uglu (korisnik 28.12.): bez police, rasponke uspravno; dosadašnja sudopera postaje korpus sa vratima
    const sudUUgao = async (n, da) => { const s = moja(n); s.el = s.el || cist(n.e); s.s = s.s || n.e.sirina; Object.assign(s.el, { hasSink: da, shelfCount: da ? 0 : 1 }); delete s.dop;
        if (da) for (const q of st) if (q.v === "sudopera") { q.v = "donji"; q.s = q.s || 80; q.el = cist(jedanKorpus("donji", { sirina: q.s })); }
        izabran = s.id; await osvezi(); o.poruka(da ? "🚰 Sudopera je u slepom uglu. Rasponke su uspravne, a police nema." : "Sudopera više nije u uglu."); };
    function meni(kl0, prvo = null) { let kl = kl0; const mm = v => Math.round(v * 10), U = (t, cm, min, max, primeni) => ({ t, z: cm ? mm(cm) + " mm" : null, unos: { naslov: t, mm: mm(cm || 0), min, max, primeni } }), P = (t, i, deca) => ({ t, i, deca: deca.filter(Boolean) });
        const prvi = nadji(kl); if (!prvi) return null; const kraj = f => async () => { o.krug.zatvori(); await f(); };
        return { naslov: ime(prvi), prvo, get mera() { const n = nadji(kl); return n ? mm(n.e.sirina) + " mm" : ""; }, opcije: async () => { const n = nadji(kl); if (!n) return null; const { e, k, red, z } = n, po = o.sada(), v = red === "d" ? stavkaZa(e) : null;
            const upisi = pol => async cm => { const s = moja(n); s[pol] = cm; if (pol === "s") s.sr = true; izabran = kl = s.id; await osvezi(); const q = nadji(kl), sad = q && (pol === "s" ? q.e.sirina : pol === "x" ? q.e.x : null); if (sad != null && Math.abs(sad - cm) > 0.5) o.poruka(pol === "x" ? `Najbliže moguće mesto je ${mm(sad)} mm od leve.` : `Ovde staje najviše ${mm(sad)} mm.`); };
            const skiniD = e._moj ? { t: v === "ugao" ? "Vrati meru" : "Skini", i: "ukloni", kraj: true, uradi: () => skini(e._moj) } : null, mesto = v === "ugao" ? null : U("Od leve", e.x, 0, mm(z.duzina), upisi("x"));
            if (red === "g") { const gk = k + ":" + (e.x0 ?? Math.round(e.x)), M = (po.gornjiMere || {})[gk] || {}, mera = pol => pomicanGornji(e) ? upisi(pol === "visina" ? "vis" : "dub") : async cm => { await menjaj({ gornjiMere: { ...(po.gornjiMere || {}), [gk]: { ...M, [pol]: cm } } }); };
                if (e.boks) return [P("Mere", "mere", [e.bi == null ? null : U("Širina", e.sirina, 300, 1200, async cm => { const g = await o.boksSirina(plan, k, e, cm, menjaj); if (g) o.poruka(g); }), U("Visina svih", po.boksVisina || e.visina, 150, 1000, cm => menjaj({ boksVisina: cm })), U("Dubina svih", po.boksDubina || 45, 400, 500, cm => menjaj({ boksDubina: cm }))]), { t: "Skini", z: "sa zida", i: "ukloni", kraj: true, uradi: () => menjaj({ _boks: [k, false] }) }];
                const vr = n2 => kraj(async () => { const s = moja(n); s.v = n2; if (n2 === "ga") sg = sg.filter(q => q === s || q.v !== "ga"); izabran = s.id; await (n2 === "ga" ? menjaj({ aspirator: true }) : osvezi()); });
                return [P("Mere", "mere", [pomicanGornji(e) ? U("Širina", e.sirina, 150, 1500, upisi("s")) : null, U("Visina", e.visina, 200, 1400, mera("visina")), U("Dubina", e.dubina, 200, 600, mera("dubina")), pomicanGornji(e) ? mesto : null]),
                    pomicanGornji(e) ? P("Promeni", "vrsta", [["gv", "Vrata"], ["gs", "Staklo"], ["gp", "Polica"], ["ga", "Aspirator"]].map(([q, t]) => ({ t, akt: q === (e.aspirator ? "ga" : e.staklo ? "gs" : e.otvoren ? "gp" : "gv"), kraj: true, uradi: vr(q) }))) : null, pomicanGornji(e) && !e.aspirator ? mRasiri(n, kraj) : null, skiniD].filter(Boolean); }
            const sudUgao = v !== "ugao" ? null : e.hasSink ? { t: "Skini", z: "sudoperu", i: "vrsta", kraj: true, uradi: kraj(() => sudUUgao(n, false)) } : { t: "Ovde ide", z: "sudopera", i: "vrsta", kraj: true, uradi: kraj(() => sudUUgao(n, true)) };
            const vrataU = v !== "ugao" ? null : P("Vrata", "front", [[1, "Jedna"], [2, "Dvoja"]].map(([q, t]) => ({ t, akt: (e.frontCount || 1) === q, kraj: true, uradi: kraj(async () => { const s = moja(n); s.el = s.el || cist(e); s.s = s.s || e.sirina; s.el.vrataUgla = q; izabran = s.id; await osvezi(); }) })));
            const mere = v === "friz" ? [U("Širina", po.frizSirina || 60, 450, 1000, upisi("s")), U("Visina", po.frizVisina || 186, 800, 2200, upisi("vis")), U("Dubina", po.frizDubina || 65, 500, 800, upisi("dub"))]
                : v === "masina" ? [45, 60].map(w => ({ t: `${w * 10}`, z: "mm", akt: Math.abs(e.sirina - w) < 0.05, uradi: () => upisi("s")(w) }))
                : [BEZ_SIRINE.includes(v) ? null : U("Širina", e.sirina, v === "sudopera" ? 450 : v === "fiokar" ? 300 : 150, v === "fiokar" && !e.spojen ? 600 : 1500, upisi("s")), ["sporet", "stub", "frizVisokar"].includes(v) ? null : U("Visina", e.visina, e.tip === "PLAKAR" ? 1000 : 300, e.tip === "PLAKAR" ? 2750 : 1000, upisi("vis")), ["sporet", "frizVisokar"].includes(v) ? null : U("Dubina", e.dubina, 300, 700, upisi("dub"))];
            const ug = v === "ugao" ? o.ugao(k, e, plan) : null, obican = e.tip === "DONJI" && ["donji", "fiokar", "otvorenaD", "sudopera", "zica", "ploca"].includes(v), deljiv = obican && !["zica", "sudopera", "ploca"].includes(v);
            const EL = f => kraj(async () => { const s = moja(n); s.el = s.el || cist(e); s.s = s.s || e.sirina; f(s.el, s); s.v = v === "ugao" ? v : stavkaZa(s.el); izabran = s.id; await osvezi(); });
            const vrsta = (q, br) => EL((x, s) => { if (q === "otvorenaD" || v === "otvorenaD") { const w = x.sirina; Object.keys(x).forEach(y => delete x[y]); Object.assign(x, cist(jedanKorpus(q === "vrata" ? "donji" : q, { sirina: w }))); if (q === "otvorenaD") return; } promeniVrstu([{ kljuc: k, donjiRed: [x] }], x, q, br); if (q === "fiokar") { x.rucniFiokar = true; if (!x.spojen) s.s = uMeri("fiokar", s.s); } else delete x.rucniFiokar; });
            const promeni = v === "ugao" ? null : P("Promeni", "vrsta", PONUDA.filter(([q]) => q !== porodica(v)).map(([q, t]) => ({ t: KRUG_IME[q] || t, kraj: true, uradi: kraj(() => zameniVrstu(n, vrstaZa(q))) }))); if (promeni) promeni.z = "vrstu korpusa";
            const front = !deljiv ? null : P("Front", "front", [{ t: "Vrata", akt: v === "donji", deca: [1, 2].map(q => ({ t: q + " vrata", akt: v === "donji" && e.frontCount === q, kraj: true, uradi: vrsta("vrata", q) })) },
                { t: "Fioke", akt: v === "fiokar", deca: [["A", "3 plitke", "+ duboka"], ["B", "2 plitke", "+ duboka"], ["C", "2 plitke", "+ 2 duboke"], ["J2", "2", "jednake"], ["J3", "3", "jednake"], ["J4", "4", "jednake"]].map(([q, t, z]) => ({ t, z, kraj: true, uradi: vrsta("fiokar", q) })) }, { t: "Otvorena", z: "polica", akt: v === "otvorenaD", kraj: true, uradi: vrsta("otvorenaD") }]);
            const unutra = v === "donji" || v === "visokar" ? P("Police", "unutra", (v === "visokar" ? [2, 3, 4, 5, 6] : [0, 1, 2, 3]).map(q => ({ t: String(q), akt: (e.shelfCount || 0) === q, kraj: true, uradi: EL(x => { x.shelfCount = q; }) }))) : null;
            const ledja = (obican || v === "visokar") && o.ledja ? P("Leđa", "ledja", o.ledja.map(([q, t, z]) => ({ t, z, akt: (e.ledjaVrsta || (e.instalacija ? "" : "lesonit")) === q, kraj: true, uradi: EL(x => { x.ledjaVrsta = q; }) }))) : null;
            // deko maska između visokog korpusa i radne ploče, posebno za svaku stranu
            const uzRadnuM = ["stub", "visokar", "frizVisokar"].includes(v) ? P("Deko maska", "deko", [["L", "levo"], ["D", "desno"]].map(([s, t]) => ({ t: "Maska", z: t, deca: DEKO_UZ_VISOKI.map(([q, a, b]) => ({ t: a, z: b, akt: ((e.bocneMaske || {})[s] || "cela") === q, kraj: true, uradi: kraj(async () => { const m = moja(n); m.bm = { ...(e.bocneMaske || {}), [s]: q }; izabran = m.id; await osvezi(); }) })) }))) : null;
            const uz = sm => z.donjiRed.filter(x => !x.deko && !x.stub).find(x => sm < 0 ? Math.abs(x.x + x.sirina - e.x) < 2.5 : Math.abs(e.x + e.sirina - x.x) < 2.5), mozeS = x => x && x.tip === "DONJI" && !x.ugao && ["donji", "fiokar", "otvorenaD"].includes(stavkaZa(x));
            const spojS = sm => kraj(async () => { const x = uz(sm); if (x._moj) st = st.filter(q => q.id !== x._moj); const s = moja(n); s.s = r1(e.sirina + x.sirina); s.x = r1(Math.min(e.x, x.x)); s.el = s.el || cist(e); s.el.spojen = true; s.el.spojenOd = [e.sirina, x.sirina]; izabran = s.id; await osvezi(); });
            const spoji = deljiv ? P("Spoji", "spoji", [[-1, "levo"], [1, "desno"]].map(([sm, t]) => mozeS(uz(sm)) ? { t: "Spoji", z: t, kraj: true, uradi: spojS(sm) } : null)) : null;
            const podeli = deljiv ? P("Podeli", "podeli", [2, 3].filter(q => e.sirina / q >= NAJ).map(q => ({ t: "Podeli", z: "na " + q, kraj: true, uradi: kraj(async () => { const s = moja(n), w = Math.round(e.sirina / q * 10) / 10, el = cist(e); delete el.spojen; delete el.spojenOd; st = st.filter(x => x !== s); for (let j = 0; j < q; j++) st = [...st, { ...s, id: noviIdSl(), el: { ...el }, x: r1(e.x + j * w), s: j < q - 1 ? w : r1(e.sirina - w * (q - 1)) }]; izabran = null; await osvezi(); }) }))) : null;
            // nov korpus uz ovaj: ovaj postaje korisnikov da bi ostao na mestu
            const dodaj = P("Dodaj", "dodaj", [[-1, "levo"], [1, "desno"]].map(([sm, t]) => ({ t: "Dodaj", z: t, deca: ["donji", "fiokar", "otvorenaD", "zica", "visokar"].map(q => ({ t: { donji: "Vrata", fiokar: "Fiokar", otvorenaD: "Polica", zica: "Žica", visokar: "Ostava" }[q], kraj: true, uradi: kraj(async () => { if (!e._moj) moja(n); const w = DEF[q][2], x = sm < 0 ? e.x - w : e.x + e.sirina; if (pun) { if (o.zadrzi) o.zadrzi(); st = zadrziSve(plan, st); } const s = { id: noviIdSl(), v: q, zid: k, s: w, x: r1(x) }; st = [...st, s]; izabran = s.id; await osvezi(); }) })) })));
            return [P("Mere", "mere", [...mere, mesto]), sudUgao, vrataU, promeni, ug ? P("Ide na zid", "pomeri", ug.map(([t, akt, izm]) => ({ t, akt, kraj: true, uradi: () => menjaj(izm) }))) : null, v === "masina" ? P("Vrsta", "front", [["ugradna", "Ugradna"], ["samostojeca", "Samostojeća"]].map(([q, t]) => ({ t, akt: (po.masinaTip || "ugradna") === q, uradi: () => menjaj({ masinaTip: q }) }))) : null, front, unutra, ledja, uzRadnuM, (obican && v !== "ploca") || v === "visokar" ? mRasiri(n, kraj) : null, dodaj, spoji, podeli, skiniD || (o.iskljuci(v) ? { t: "Ukloni", z: "iz kuhinje", i: "ukloni", kraj: true, uradi: () => menjaj(o.iskljuci(v)) } : null)].filter(q => q && (!q.deca || q.deca.length)); } }; }
    // krug je isti kao u svim pogledima Rasporeda (korisnik 28.12.); svoj meni prozora ostaje samo dok korpus još nema mesto na zidu
    const zajednicki = async (kl, prvo = null) => { const n = nadji(kl); if (!n) return null; if (o.krugSvuda) try { const iz = await o.krugSvuda(st, sg, pun, gore, n); if (iz) return iz; } catch (e) { console.error(e); } return meni(kl, prvo); };
    const otvoriMeni = async (kl, x, y, prvo) => { const m = await zajednicki(kl, prvo); if (m) o.krug.otvori(m, x, y); };
    const mozeVrstu = n => n.red === "d" ? !n.e.ugao : pomicanGornji(n.e) && !n.e.boks;
    function crtajInfo() { const n = izabran && nadji(izabran), s = n && [...st, ...sg].find(q => q.id === n.e._moj), red = [];
        if (bira) red.push(h("p", {}, `${(PONUDA.find(q => q[0] === bira) || DEF[bira])[1]}: dodirnite mesto na zidu.`));
        else if (n) red.push(h("b", {}, `${ime(n)} · ${Math.round(n.e.sirina * 10)} mm`), s && (DEF[s.v][4] || []).length ? padajuci("Širina", DEF[s.v][4].map(w => [w, `${w * 10} mm`]), DEF[s.v][4].find(w => Math.abs(n.e.sirina - w) < 0.05), w => { s.s = w; osvezi(); }, { k: "sirina", prazno: `${Math.round(n.e.sirina * 10)} mm` }) : "", h("button", { class: "cip", onclick: ev => { const b = ev.currentTarget.getBoundingClientRect(); otvoriMeni(izabran, b.x, b.y); } }, "✎ Sve opcije"), mozeVrstu(n) ? h("button", { class: "cip sl-vrsta", onclick: ev => { const b = ev.currentTarget.getBoundingClientRect(); otvoriMeni(izabran, b.x, b.y, "Promeni"); } }, "⇄ Promeni vrstu korpusa") : "", s ? h("button", { class: "cip", onclick: () => skini(s.id) }, "🗑 Skini") : "");
        else red.push(h("p", {}, !pun ? (st.length + sg.length ? "Postavite još svojih korpusa ili kliknite „Dopuni“ da aplikacija popuni ostatak." : "Prevucite svoje korpuse na zid. Kad završite, kliknite „Dopuni“.") : "Žuto ste postavili vi, plavo je dopunila aplikacija. Desni klik na korpus (na telefonu dva dodira) otvara meni: mere, promeni vrstu, dodaj, podeli…"));
        info.replaceChildren(h("div", { class: "sl-red" }, ...red), ...poruke.map(t => h("p", { class: "sl-poruka" }, "⚠ " + t)), pun && poruke.length && o.pametno ? h("button", { class: "cip sl-popravi", onclick: () => o.pametno(bezDopune(st), sg, () => osvezi()) }, "🔧 Popravi") : ""); }
    const ponuda = () => gore ? VRSTE_GORNJE : PONUDA;
    function crtajPaletu() { const skr = [paleta.scrollLeft, paleta.scrollTop]; paleta.replaceChildren(...ponuda().map(([v, t]) => { const n = [...st, ...sg].filter(s => porodica(s.v) === v).length, b = h("button", { type: "button", class: "sl-plocica" + (bira === v ? " aktivan" : ""), "data-vrsta": v }, slicica(v), h("span", {}, t), n ? h("i", {}, n > 1 ? `✓ ${n}` : "✓") : null); b.addEventListener("pointerdown", ev => vuci(ev, v, null)); b.addEventListener("click", ev => { if (ev.detail === 0) izPonude(v); }); return b; })); [paleta.scrollLeft, paleta.scrollTop] = skr;
        pogled.replaceChildren(...[[false, "Donji"], [true, "Gornji"]].map(([v, t]) => h("button", { class: "cip" + (gore === v ? " aktivan" : ""), "data-pogled": v ? "gornji" : "donji", onclick: () => { gore = v; bira = izabran = uredj = null; osvezi(); } }, t))); }
    function crtajDugmad() { dugmad.replaceChildren(...[h("button", { onclick: () => { st = []; sg = []; pun = false; izabran = bira = uredj = null; osvezi(); } }, "↺ Isprazni"), pun ? h("button", { class: "sl-skloni", onclick: () => { pun = false; st = bezDopune(st); izabran = uredj = null; osvezi(); } }, "Samo moji korpusi") : null, o.pametno ? h("button", { class: "sl-pametno", onclick: () => o.pametno(bezDopune(st), sg, () => { pun = true; return osvezi(); }) }, "🧠 Složi najbolje") : null,
        pun ? h("button", { class: "glavno", onclick: () => o.gotovo(st, sg) }, "✓ Gotovo") : h("button", { class: "glavno sl-dopuni", onclick: () => { pun = true; izabran = bira = uredj = null; osvezi(); } }, "✨ Dopuni")].filter(Boolean)); }
    // prevlačenje prstom ili mišem; kratak dodir = izbor. Ponuda se i dalje pomera prstom.
    // dodir u ponudi: levo se otvore podešavanja, a sledeći dodir na zid postavlja korpus
    const izPonude = v => { bira = bira === v ? null : v; uredj = bira; izabran = bira && JEDINSTVEN.has(v) ? kljucUredjaja(v) : null; osvezi(false); };
    function vuci(ev, v0, stari) { const v = stari ? v0 : vrstaZa(v0); if (ev.button > 0) return; if (ev.pointerType === "mouse") ev.preventDefault(); const x0 = ev.clientX, y0 = ev.clientY, uspravno = getComputedStyle(paleta).flexDirection === "column"; let senka = null, vuce = false;
        const pomeri = e => { const dx = e.clientX - x0, dy = e.clientY - y0; if (!vuce) { if (Math.hypot(dx, dy) < 7) return; const niz = uspravno ? dy : dx, van = uspravno ? dx : dy; if (!stari && e.pointerType === "touch" && Math.abs(niz) > Math.abs(van) * 1.4) { kraj(); return; } vuce = true; senka = h("div", { class: "sl-senka" }, slicica(v), h("span", {}, DEF[v][1])); document.body.append(senka); }
            e.preventDefault(); senka.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; const m = svg.uZid(e.clientX, e.clientY), g = m ? lose(m) : null; senka.classList.toggle("moze", !!m && !g); senka.classList.toggle("lose", !!g); if (senka.razlog !== g) { senka.razlog = g; senka.querySelector("i")?.remove(); if (g) senka.append(h("i", {}, g)); } };
        // greška koju bi pravio baš ovaj korpus na tom mestu (računa se na 5 cm, svaka jednom)
        const znam = new Map(); let bez = null; const lose = m => { if (!o.greskeMesta || /^g/.test(v) || v === "ugao") return null; const kl = m.zid + Math.round(m.x / 5); if (znam.has(kl)) return znam.get(kl);
            const d = DEF[v], ost = st.filter(s => s !== stari && !(d[3] && DEF[s.v][3] === d[3])), w = stari ? sirina(stari) : d[2] || 60, s = { ...(stari || { id: "_proba", v, s: d[2] }), zid: m.zid, x: r1(m.x - w / 2) }; bez = bez || new Set(o.greskeMesta(ost.map(q => ({ ...q })), pun)); const g = o.greskeMesta([...ost.map(q => ({ ...q })), s], pun).find(t => !bez.has(t)) || null; znam.set(kl, g); return g; };
        const pusti = e => { const bilo = vuce; kraj(); if (!bilo) { if (stari) { izabran = stari.id; bira = null; osvezi(false); } else izPonude(v0); return; }
            const m = svg.uZid(e.clientX, e.clientY); if (m) postavi(v, m, stari); else if (stari) skini(stari.id); };
        const kraj = () => { removeEventListener("pointermove", pomeri); removeEventListener("pointerup", pusti); removeEventListener("pointercancel", kraj); if (senka) senka.remove(); };
        if (stari) ev.preventDefault(); addEventListener("pointermove", pomeri, { passive: false }); addEventListener("pointerup", pusti); addEventListener("pointercancel", kraj); }
    const pod0 = ev => ev.target.closest && ev.target.closest("[data-el]"), kljEl = g => g && (g.getAttribute("data-sl") || g.getAttribute("data-el"));
    if (o.krug) o.krug.drzanje(okvir, ev => bira ? null : kljEl(pod0(ev)), kl => zajednicki(kl));
    okvir.addEventListener("pointerdown", ev => { const g = pod0(ev), s = g && [...st, ...sg].find(q => q.id === g.getAttribute("data-sl")); if (s && !bira) vuci(ev, s.v, s); });
    okvir.addEventListener("click", ev => { if (bira) { const m = svg.uZid(ev.clientX, ev.clientY); if (m) postavi(vrstaZa(bira), m); return; } const g = pod0(ev); if (g && !g.getAttribute("data-sl")) { const kl = g.getAttribute("data-el"); izabran = kl; osvezi(false); } else if (!g && (izabran || uredj)) { izabran = uredj = null; osvezi(false); } });
    okvir.addEventListener("keydown", ev => { const s = [...st, ...sg].find(q => q.id === kljEl(pod0(ev))); if (!s) return; if (ev.key === "Delete") skini(s.id); else if (ev.key === "Enter") { izabran = s.id; osvezi(false); const b = okvir.getBoundingClientRect(); otvoriMeni(s.id, b.x + b.width / 2, b.y + b.height / 2); } });
    const el = h("section", { class: "karta sl-ekran sl-tri" }, h("div", { class: "sl-vrh" }, h("h2", {}, "🧩 Složi kuhinju"), pogled, h("div", { class: "sl-desno" }, dUndo, o.nazad ? h("button", { class: "sl-nazad", onclick: () => o.nazad() }, "↩ Povratak na raspored") : "")), h("div", { class: "sl-deo" }, pod, h("div", { class: "sl-levo" }, okvir, info, dugmad), paleta));
    el.addEventListener("pointerover", () => undoTaster(el.ownerDocument)); osvezi(false);
    el.mist = { meni, primeni: () => o.primeni(st, sg), kljuc: (k, red, e) => { const z = plan.zidovi.find(q => q.kljuc === k); if (!z) return null; const l = red === "d" ? z.donjiRed : z.gornjiRed, i = l.findIndex(x => Math.abs(x.x - e.x) < 3 && Math.abs(x.sirina - e.sirina) < 3 && !!x.boks === !!e.boks && !!x.ugao === !!e.ugao && !x.deko && (red === "g" || stavkaZa(x) === stavkaZa(e))); return i < 0 ? null : l[i]._moj || `${k}:${red}:${i}`; } };
    return el;
}
