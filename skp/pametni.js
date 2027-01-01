// 🧠 Pametan raspored (korisnik 27.12.): program sam proba sve razumne rasporede, odbaci neispravne i izabere najbolji.
// 1) proveriPlan = strogi kontrolor: ista pravila za svaki raspored, ma kako je nastao. 2) najboljiRaspored = pretraga. Ono što je korisnik izabrao (drzi) ne menja se.
import { napraviPlan, preklapanjaProzora, porukePoMerenju, startZida, krajZida, STANDARD, slepiDeo, GRANICE, FRONT_MIN, FRONT_MAX, stranaNaInstalaciji, klasaSirenja } from "./plan.js";
import { zraciZidova, vrstaElementa } from "./slaganje.js";
const mm = v => `${Math.round(v * 10)} mm`, r1 = v => Math.round(v * 10) / 10;
export const PRAVILA_RASPOREDA = { sudoperaPloca: 40, plocaVisoki: 30, plocaZid: 30, sudoperaZid: 15, vrataUgla: 30, najuzi: 30, maska: 5, prolaz: 120, prolazDobar: 130, radnaPovrs: [60, 120] };   // cm
const visok = e => e.tip === "PLAKAR" || e.visoki && !e.deko || e.kolona || e.frizider || e.frizRam || /frižider/i.test(e.naziv || "") && e.prazno;
const opisE = e => ({ friz: "Frižider", frizVisokar: "Ugradni frižider", sudopera: "Sudopera", masina: "Mašina za sudove", sporet: "Šporet", rerna: "Rerna", ploca: "Ploča", zica: "Žica", visokar: "Ostava", stub: "Stub sa uređajima" }[vrstaElementa(e)] || e.naziv || "Korpus");
// greske: raspored ne sme tako; saveti: može, ali nije dobro (svaki nosi kaznene poene)
export function proveriPlan(plan, o = plan.opcije || {}) {
    const P = PRAVILA_RASPOREDA, greske = [], saveti = [], losa = (k, t) => { if (!greske.some(q => q.t.startsWith(t) || t.startsWith(q.t))) greske.push({ k, t }); }, slabo = (k, poena, t) => saveti.push({ k, poena, t }), Z = plan.zidovi, zraci = zraciZidova(Z), nadji = {};
    for (const z of Z) for (const e of z.donjiRed) { const v = !e.deko && !e.stub && !(e.prazno && e.maska) && (e.ploca && !e.sporet && !e.rerna ? "ploca" : vrstaElementa(e)); if (v) (nadji[v] = nadji[v] || []).push({ z, e }); }
    const ima = (...v) => v.flatMap(k => nadji[k] || []); let plo = ima("sporet", "rerna", "ploca").find(q => q.e.ploca || q.e.sporet);
    const friz = ima("friz", "frizVisokar")[0], sud = ima("sudopera")[0], mas = ima("masina")[0], stub = ima("stub")[0], zica = ima("zica")[0];
    if (!plo) for (const z of Z) for (const e of z.donjiRed) if (e.plocaX && !plo) plo = { z, iznad: true, e: { ploca: true, tip: "DONJI", x: e.plocaX.x, sirina: e.plocaX.w } };   // ploča iznad mašine za sudove
    // 1. sve što je traženo mora da bude u kuhinji
    if (!sud) losa("nema", "Sudopera nije stala."); if (!plo) losa("nema", "Ploča ili šporet nisu stali.");
    for (const t of plan.izostavljeno || []) losa("nema", t);   // pravila.js: izostavljeno jer ne staje na zid
    if (o.masina && !mas) losa("nema", "Mašina za sudove nije stala."); if (["ugradni", "samostojeci"].includes(o.frizider) && !friz) losa("nema", "Frižider nije stao.");
    if (o.visokar && !ima("visokar").length) losa("nema", "Ostava nije stala."); if (o.zica && !zica) losa("nema", "Žica nije stala."); if ((o.rerna === "stub" || o.rerna === "visokar") && !stub) losa("nema", "Stub sa rernom nije stao.");
    for (const z of Z) {
        const red = z.donjiRed, s = startZida(z), k = krajZida(z), duz = r1(red.reduce((a, e) => a + e.sirina, 0) - (k - s));
        // 2. red staje u zid, bez preklapanja
        if (duz > 0.15 || z.neStaje) losa("mesto", `${z.naziv}: donji korpusi su duži od zida${duz > 0.15 ? ` za ${mm(duz)}` : ""}.`); else if (duz < -0.5 && !z.donjiRed.some(e => e.stub)) losa("rupa", `${z.naziv}: ostaje rupa od ${mm(-duz)}.`);
        for (const [r2, sta] of [[red, "donji"], [z.gornjiRed || [], "viseći"]]) for (const { e, str, ime, d } of stranaNaInstalaciji(z, r2, o)) losa("instalacija", `${z.naziv}: ${str} stranica (${e.naziv}, ${sta}) ${d < 0 ? "seče instalaciju" : `je samo ${mm(d)} od instalacije`} – ${ime}. Treba najmanje 20 mm.`);
        for (const e of red) {
            if (e.deko || e.stub) continue;
            if (!(e.sirina > 0) || !Number.isFinite(e.sirina)) losa("mera", `${opisE(e)}: širina nije ispravna.`);
            if (e.ugao && z.donjiRed.some(q => q.prepreka === "vrata" && (e.slepoDesno === false ? q.x < e.x : q.x > e.x))) losa("ugao", `${z.naziv}: vrata su u uglu, pa za ugaoni korpus nema mesta. Izaberite da ugaoni ide na drugi zid.`);
            if (e.praznina && e.sirina < 1) continue; if (e.praznina) { losa("prazno", `${z.naziv}: ostaje prazno ${mm(e.sirina)}, jer nijedan korpus ne sme da se širi.`); continue; } if (e.prazno && e.maska) { if (e.sirina > 15) losa("maska", `${z.naziv}: maska je široka ${mm(e.sirina)}.`); else if (e.sirina > P.maska) slabo("maska", 25, `${z.naziv}: maska je široka ${mm(e.sirina)}.`); continue; }
            if (e.ugao) { const v = e.sirina - slepiDeo(e); if (v < 29.9) losa("ugao", `Vrata ugaonog korpusa su široka samo ${mm(v)}.`); else if (v < P.vrataUgla) slabo("ugao", 20, `Vrata ugaonog korpusa su široka ${mm(v)}.`); continue; }
            if (e.hasSink && e.sirina < 60) losa("sudopera", "Korpus sudopere je uži od 600 mm."); else if (e.hasSink && e.sirina < 78) slabo("sudopera", 6, "Korpus sudopere je uži od 800 mm.");
            if (e.uklonjeno) continue; if (!visok(e) && !e.masina && !e.zica && !e.sporet && e.sirina < 15) losa("uzak", `${opisE(e)} ima samo ${mm(e.sirina)}.`); else if (!visok(e) && !e.masina && !e.zica && e.sirina < P.najuzi) slabo("uzak", 10, `${opisE(e)} ima ${mm(e.sirina)}.`);
            if (e.frontCount === 1 && !visok(e) && !e.masina && e.sirina > 60.5) slabo("vrata", 12, `${opisE(e)}: jedna vrata su široka ${mm(e.sirina)}.`);
            if (o.sirenje !== false && e.tip === "DONJI" && klasaSirenja(e) === "fiokar" && e.sirina < GRANICE.fiokar[0] - 0.05) losa("front", `${opisE(e)}: fiokar je širok ${mm(e.sirina)}, a najmanje je ${mm(GRANICE.fiokar[0])}.`); else if (o.sirenje !== false) { const n = e.frontCount || (e.drawerCount ? 1 : 0), f = n && !e.zica && !e.masina && !e.rerna && !e.vertFioka && !e.kolona && !e.vitrina && !e.vrataPoVisini && (e.tip === "DONJI" || e.tip === "PLAKAR") ? e.sirina / n - 0.3 : 0; if (f && (f < FRONT_MIN - 0.06 || f > FRONT_MAX + 0.06)) losa("front", `${opisE(e)}: front je širok ${mm(f)}, a treba od 297 do 597 mm.`); }
            if (e.kosinaSmeta) losa("kosina", `${opisE(e)} ne staje pod kosinu.`);
        }
        const g = (z.gornjiRed || []).filter(e => !e.boks).sort((a, b) => a.x - b.x), dno = STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak;   // preklapanje samo ako se seku i po visini (maska iznad prozora prolazi ispod visećeg)
        for (let i = 0; i < g.length; i++) for (let k = i + 1; k < g.length; k++) { const a = g[i], b = g[k], sx = Math.min(a.x + a.sirina, b.x + b.sirina) - b.x, za = a.zOd ?? dno, zb = b.zOd ?? dno, sz = Math.min(za + (a.visina || 0), zb + (b.visina || 0)) - Math.max(za, zb); if (sx > 0.3 && sz > 0.3 && a.dubina !== 0 && b.dubina !== 0) losa("gornji", `${z.naziv}: viseći se preklapaju (${a.naziv} i ${b.naziv}).`); }
        for (const e of z.gornjiRed || []) if (e.boks && e.sirina < 29.95) slabo("boks", 15, `${z.naziv}: boks je širok samo ${mm(e.sirina)}, a pored njega nema drugog da se spoje.`);
        for (const e of g) if (!e.deko && !e.iznadFrizidera && e.sirina < 15) slabo("gornji", 15, `${z.naziv}: viseći je širok samo ${mm(e.sirina)}.`);
    }
    // razmak na istom zidu između ivica
    const izm = (a, b) => a && b && a.z === b.z ? Math.max(0, Math.max(a.e.x, b.e.x) - (a.e.x < b.e.x ? a.e.x + a.e.sirina : b.e.x + b.e.sirina)) : null, svi = fn => Z.flatMap(z => z.donjiRed.filter(fn).map(e => ({ z, e })));
    const uUgao = q => { const i = Z.indexOf(q.z), l = i > 0, d = i < Z.length - 1; return { l: q.e.x - (l ? 0 : startZida(q.z)), d: q.z.duzina - q.e.x - q.e.sirina, ugL: l, ugD: d }; };
    // 3. ploča: ne uz sudoperu, frižider, visoki ormar i bočni zid
    if (plo) { const a = izm(plo, sud); if (a != null) { if (a < 15) losa("vodaVatra", `Ploča je samo ${mm(a)} od sudopere.`); else if (a < P.sudoperaPloca) slabo("vodaVatra", 25, `Između ploče i sudopere je ${mm(a)}, treba bar ${mm(P.sudoperaPloca)}.`); else if (a < P.radnaPovrs[0]) slabo("povrs", 8, `Između ploče i sudopere je ${mm(a)} radne površine.`); }
        for (const v of svi(visok)) { const b = izm(plo, v); if (b != null && v.e !== plo.e) { if (b < 14.5 && !plo.iznad) losa("vatraVisoki", `Ploča stoji uz: ${opisE(v.e).toLowerCase()}.`); else if (b < P.plocaVisoki) slabo("vatraVisoki", 22, `Ploča je ${mm(b)} od visokog ormara.`); } }
        const u = uUgao(plo), kraj = Math.min(u.ugL ? 1e3 : u.l, u.ugD ? 1e3 : u.d); if (kraj < 14) slabo("plocaZid", 35, "Ploča je uz sam bočni zid ili kraj radne ploče."); else if (kraj < P.plocaZid) slabo("plocaZid", 16, `Ploča je ${mm(kraj)} od bočnog zida.`); }
    // 4. mašina uz sudoperu (isti odvod); bez mesta za rad uz ugao
    if (mas && sud) { const a = izm(mas, sud); if (a == null || a > 60) losa("masina", "Mašina za sudove nije uz sudoperu."); else if (a > 0.5) slabo("masina", 15, `Između mašine i sudopere je ${mm(a)}.`); }
    if (sud) for (const v of svi(e => visok(e))) { const b = izm(sud, v); if (b != null && b < 4) slabo("sudVisoki", 6, `Sudopera je uz: ${opisE(v.e).toLowerCase()}.`); }
    if (zica && plo) { const a = izm(zica, plo); if (a == null || a > 4) slabo("zica", 12, "Žica nije uz ploču."); }
    // 5. frižider i visoki ormari na kraju reda, da ne prekidaju radnu ploču
    for (const v of svi(e => visok(e) && !e.sporet)) { const nize = v.z.donjiRed.filter(e => !e.deko && !e.stub && !(e.prazno && e.maska) && !visok(e)), l = nize.some(e => e.x < v.e.x), d = nize.some(e => e.x > v.e.x); if (l && d) losa("prekid", `${opisE(v.e)} prekida radnu ploču.`); else { const i = Z.indexOf(v.z), prvi = v.e.x < v.z.duzina / 2; if (prvi ? i > 0 : i < Z.length - 1) losa("visokiUgao", `${opisE(v.e)} stoji u uglu i zatvara radnu ploču.`); } }
    // 6. uz ugao: fioke, mašina i rerna ne mogu do kraja da se otvore ako su uz samu ivicu
    for (let i = 0; i < Z.length - 1; i++) for (const [z, kraj] of [[Z[i], true], [Z[i + 1], false]]) { const l = z.donjiRed.filter(e => !e.deko && !e.stub && !(e.prazno && e.maska)), e = kraj ? l[l.length - 1] : l[0], n = kraj ? l[l.length - 2] : l[1]; for (const q of e && e.ugao ? [n] : [e]) if (q && !q.ugao) { if (q.masina) slabo("ugaoMasina", 18, "Mašina za sudove je uz ugao, vrata smetaju susednom redu."); else if (q.rerna || q.sporet) slabo("ugaoRerna", 14, `${opisE(q)} je uz ugao.`); else if (q.drawerCount && !q.ploca) losa("ugaoFioke", "Fiokar je uz slepi ugao."); else if (q.drawerCount) slabo("ugaoRerna", 14, "Fioke ispod ploče su uz ugao."); } }
    // 7. prozor
    for (const q of preklapanjaProzora(plan)) if (q.sta === "frižider" || q.sta === "visoki element") losa("prozor", `${q.naziv}: ${q.sta} ${q.okvir ? "ulazi u slobodan prostor oko prozora" : "zaklanja prozor"}.`); else if (q.sta !== "donji red") slabo("prozor", 10, `${q.naziv}: ${q.sta} ulazi u prozor ${q.mm} mm.`);
    if (plo) for (const p of o.prozori || []) if (p.zid === plo.z.kljuc && p.sirina > 0 && plo.e.x + plo.e.sirina > p.x + 5 && plo.e.x < p.x + p.sirina - 5) slabo("plocaProzor", 30, "Ploča je ispod prozora, pa nema mesta za aspirator.");
    if (sud && !(o.poMerenju && o.poMerenju.voda)) { const pr = (o.prozori || []).filter(p => p && p.sirina > 0); if (pr.length && !pr.some(p => p.zid === sud.z.kljuc && Math.min(p.x + p.sirina, sud.e.x + sud.e.sirina) - Math.max(p.x, sud.e.x) > sud.e.sirina * 0.4)) slabo("sudoperaProzor", 14, "Sudopera nije ispod prozora."); }   // korisnik 30.12.
    // uzan korpus pored širokog: frontovi neujednačeni
    for (const z of Z) { const l = z.donjiRed.filter(e => !e.deko); for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], v = e => e.tip === "DONJI" && klasaSirenja(e) === "vrata" && !e.stub && !e.prazno; if (v(a) && v(b) && Math.max(a.sirina, b.sirina) - Math.min(a.sirina, b.sirina) > 20) slabo("neujednaceno", 4, ""); } }
    // 8. voda i struja
    for (const t of o.poMerenju ? porukePoMerenju(plan) : []) if (/mašinu za sudove nema|nema mesta/.test(t)) { if (!greske.some(q => q.k === "nema" || q.k === "mesto")) losa("mesto", t); } else slabo("prikljucak", /odvod/.test(t) ? 60 : 20, t);
    for (const t of plan.porukeZona || []) slabo("zona", 15, t);
    // 9. rad: sudopera – ploča – frižider (put u cm između sredina)
    const tacka = q => { const { o: a, u: d, n } = zraci[q.z.kljuc] || zraci.A, x = q.e.x + q.e.sirina / 2; return [a[0] + d[0] * x + n[0] * 30, a[1] + d[1] * x + n[1] * 30]; }, put = (a, b) => { const p = tacka(a), q = tacka(b); return Math.hypot(p[0] - q[0], p[1] - q[1]); };
    let trougao = null; if (sud && plo && friz) { const d = put(sud, plo), f = put(friz, sud), g = put(friz, plo), t = d + f + g; trougao = { t, dobar: t <= 660 && t >= 300 && Math.max(d, f, g) <= 270, veliki: t > 660 || Math.max(d, f, g) > 270, tacke: [sud, plo, friz].map(tacka) }; }
    if (sud && plo) { const d = put(sud, plo); if (d > 270) slabo("trougao", (d - 270) / 12, "Sudopera i ploča su daleko."); if (friz) { const f = put(friz, sud), t = d + f + put(friz, plo); if (t > 660) slabo("trougao", (t - 660) / 25, `Put između sudopere, ploče i frižidera je dug (${(t / 100).toFixed(1).replace(".", ",")} m).`); if (f > 270) slabo("trougao", (f - 270) / 20, "Frižider je daleko od sudopere."); } }
    if (Z.length === 3) { const pr = Z[1].duzina - 2 * 60; if (pr < 90) slabo("prolaz", 0, `Prolaz između redova je samo ${mm(pr)}. Bolje je da kuhinja ide na dva zida.`); else if (pr < P.prolaz) slabo("prolaz", 0, `Prolaz između redova je ${mm(pr)}, preporuka je ${mm(P.prolaz)}.`); }
    // 10. najveća neprekinuta radna površina i mere bez posebne izrade
    let naj = 0; for (const z of Z) { let r = 0; for (const e of z.donjiRed) { if (e.deko) continue; if (visok(e) || e.hasSink || e.ploca || e.sporet || e.stub) r = 0; else { r += e.ugao ? e.sirina - (e.slepoCm || 0) : e.sirina; naj = Math.max(naj, r); } } } if (naj < 60) slabo("povrs", (60 - naj) / 2, `Najveća slobodna radna površina je ${mm(naj)}.`);
    const korp = svi(e => !e.deko && !e.prazno && !e.ugao && !e.masina && !visok(e)); saveti.push({ k: "komada", poena: korp.length * 0.6 + new Set(korp.map(q => Math.round(q.e.sirina))).size * 0.4, t: "" });
    const jed = new Set(); return { greske: greske.filter(q => !jed.has(q.t) && jed.add(q.t)), saveti, poena: r1(greske.length * 1000 + saveti.reduce((a, q) => a + q.poena, 0)), trougao };
}

// ---------- pretraga ----------
// šta program sme da bira: [ključ, naziv, grupa]. Grupa je ono što korisnik zaključava jednim dodirom.
export const IZBORI_PAMETNO = [["sudoperaZid", "voda"], ["sudopera", "voda"], ["masinaStrana", "masina"], ["plocaZid", "ploca"], ["plocaStrana", "ploca"], ["frizZid", "friz"], ["frizKraj", "friz"], ["stubZid", "stub"], ["stubKraj", "stub"], ["slepiAB", "ugao"], ["slepiBC", "ugao"], ["zicaStrana", "zica"]];
export const GRUPE_PAMETNO = [["voda", "Sudopera"], ["masina", "Strana mašine"], ["ploca", "Ploča i rerna"], ["friz", "Frižider"], ["stub", "Stub sa uređajima"], ["ugao", "Slepi ugao"], ["zica", "Strana žice"]];
export function moguceVrednosti(o) {
    const Z = o.oblik === "U" ? ["A", "B", "C"] : o.oblik === "L" ? ["A", "B"] : ["A"], v = {}, mer = !!o.poMerenju, stub = o.rerna === "stub" || o.rerna === "visokar" || o.mikrotalasna === "ugradna";
    v.sudoperaZid = Z; v.sudopera = [...(mer && o.poMerenju.voda ? ["odvod"] : []), ...(!(mer && o.poMerenju.voda) && (o.prozori || []).some(p => p && p.sirina > 0) ? ["prozor"] : []), "levo", "sredina", "desno"]; if (o.masina) v.masinaStrana = ["levo", "desno"];
    v.plocaZid = Z; v.plocaStrana = [...(mer && o.poMerenju.struja ? ["struja"] : []), "levo", "sredina", "desno"];
    // visoki samo na slobodnim krajevima (ne u uglu)
    const kraj = Z.length === 1 ? [["A", "levo"], ["A", "desno"]] : [["A", "levo"], [Z[Z.length - 1], "desno"]]; v._friz = o.frizider === "ugradni" || o.frizider === "samostojeci" ? kraj : null; v._stub = stub ? kraj : null;
    if (Z.length > 1) v.slepiAB = ["A", "B"]; if (Z.length > 2) v.slepiBC = ["B", "C"]; if (o.zica) v.zicaStrana = ["levo", "desno"];
    return v;
}
export const grupePametno = o => { const v = moguceVrednosti(o); return GRUPE_PAMETNO.filter(([g]) => g === "voda" || g === "ploca" || g === "masina" && v.masinaStrana || g === "friz" && v._friz || g === "stub" && v._stub || g === "ugao" && v.slepiAB || g === "zica" && v.zicaStrana); };
const otisak = plan => plan.zidovi.map(z => z.kljuc + ":" + z.donjiRed.map(e => `${vrstaElementa(e) || (e.drawerCount ? "f" : e.deko ? "m" : e.ugao ? "u" : "d")}${Math.round(e.sirina)}`).join()).join("|");
/** o: izbori rasporeda; drzi: grupe koje je korisnik zaključao; napravi(o) → plan (podrazumevano napraviPlan). Vraća { lista: [{ o, plan, ocena }], probano, popusti } */
export function najboljiRaspored(o, { drzi = [], napravi = napraviPlan, koliko = 3, dokle = 2500, bezPopusta = false } = {}) {
    const D = new Set(drzi), v = moguceVrednosti(o), ose = [], kraj = Date.now() + dokle, sada = k => [{ [k]: o[k] }];
    const osa = (g, niz, sad) => ose.push(D.has(g) ? sad : niz);
    osa("voda", v.sudoperaZid.flatMap(z => v.sudopera.map(s => ({ sudoperaZid: z, sudopera: s })).filter(q => q.sudopera !== "prozor" || (o.prozori || []).some(p => p && p.sirina > 0 && p.zid === q.sudoperaZid))), [{ sudoperaZid: o.sudoperaZid, sudopera: o.sudopera }]);
    osa("ploca", v.plocaZid.flatMap(z => v.plocaStrana.map(s => ({ plocaZid: z, plocaStrana: s }))), [{ plocaZid: o.plocaZid, plocaStrana: o.plocaStrana }]);
    if (v._friz) osa("friz", v._friz.map(([a, b]) => ({ frizZid: a, frizKraj: b })), [{ frizZid: o.frizZid, frizKraj: o.frizKraj }]);
    if (v._stub) osa("stub", v._stub.map(([a, b]) => ({ stubZid: a, stubKraj: b })), [{ stubZid: o.stubZid, stubKraj: o.stubKraj }]);
    if (v.slepiAB) osa("ugao", v.slepiAB.flatMap(a => (v.slepiBC || [null]).map(b => ({ slepiAB: a, ...(b ? { slepiBC: b } : {}) }))), [{ slepiAB: o.slepiAB, slepiBC: o.slepiBC }]);
    if (v.masinaStrana) osa("masina", v.masinaStrana.map(s => ({ masinaStrana: s })), sada("masinaStrana")); if (v.zicaStrana) osa("zica", v.zicaStrana.map(s => ({ zicaStrana: s })), sada("zicaStrana"));
    const nadjeni = new Map(); let probano = 0, isteklo = false;
    const proba = q => { probano++; let plan; try { plan = napravi(q); } catch (e) { return; } const k = otisak(plan); if (nadjeni.has(k)) return; nadjeni.set(k, { o: q, plan, ocena: proveriPlan(plan, plan.opcije || q) }); };
    const idi = (i, q) => { if (isteklo) return; if (i === ose.length) { proba(q); if (probano % 64 === 0 && Date.now() > kraj) isteklo = true; return; } for (const x of ose[i]) idi(i + 1, { ...q, ...x }); };
    idi(0, { ...o });
    const svi = [...nadjeni.values()].sort((a, b) => a.ocena.poena - b.ocena.poena), dobri = svi.filter(q => !q.ocena.greske.length);
    // predlozi koji se stvarno razlikuju: bar jedan uređaj na drugom zidu ili strani
    const lista = [], potpis = q => q.plan.zidovi.map(z => z.donjiRed.map(e => vrstaElementa(e)).filter(Boolean).join()).join("|"); for (const q of dobri.length ? dobri : svi) { if (lista.length >= koliko) break; if (!lista.some(l => potpis(l) === potpis(q))) lista.push(q); }
    // ni jedan ispravan: šta najmanje treba popustiti
    let popusti = null; if (!dobri.length && !bezPopusta) {
        for (const g of drzi) { const r = najboljiRaspored(o, { drzi: drzi.filter(x => x !== g), napravi, koliko: 1, dokle: 900, bezPopusta: true }); if (r.lista[0] && !r.lista[0].ocena.greske.length && (!popusti || r.lista[0].ocena.poena < popusti.predlog.ocena.poena)) popusti = { grupe: [g], predlog: r.lista[0] }; }
        if (!popusti) for (const [naziv, izm] of [...(o.masina === 60 || o.masina === "60" ? [["mašina od 450 umesto 600 mm", { masina: 45 }]] : []), ...(o.zica ? [["bez žice", { zica: false }]] : []), ...(o.visokar ? [["bez ostave", { visokar: false }]] : []), ...(o.masina ? [["bez mašine za sudove", { masina: 0 }]] : [])]) {
            const r = najboljiRaspored({ ...o, ...izm }, { drzi, napravi, koliko: 1, dokle: 900, bezPopusta: true }); if (r.lista[0] && !r.lista[0].ocena.greske.length) { popusti = { izmena: naziv, predlog: r.lista[0] }; break; } } }
    return { lista, probano, razlicitih: nadjeni.size, ispravnih: dobri.length, popusti };
}

/** Predlozi kao crteži: šta je bolje i šta smeta, jednostavnim rečima */
export const opisOcene = c => c.greske.length ? c.greske.map(g => g.t) : c.saveti.filter(s => s.t).sort((a, b) => b.poena - a.poena).map(s => s.t);
export function ukratko(plan) {
    const Z = plan.zidovi, n = z => Z.length > 1 ? (z.naziv || "").toLowerCase() : "", l = [];
    for (const z of Z) for (const e of z.donjiRed) { const v = !e.deko && !e.stub && !(e.prazno && e.maska) && vrstaElementa(e); if (["friz", "frizVisokar", "sudopera", "masina", "sporet", "rerna", "ploca", "stub", "visokar"].includes(v)) l.push([z, opisE(e).toLowerCase()]); }
    return Z.map(z => { const k = l.filter(q => q[0] === z).map(q => q[1]); return k.length ? (n(z) ? n(z) + ": " : "") + k.join(", ") : ""; }).filter(Boolean).join(" · ");
}
