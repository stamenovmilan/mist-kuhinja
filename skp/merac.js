// Merenje prostora ugrađeno u aplikaciju (2.22.0): jedno pitanje ili jedna mera po ekranu, sa crtežom, strelicama i objašnjenjem.
// Računica i zapis su iz merenje/index.html (nevidljiv okvir „#motor“), pa stara merenja i SketchUp dodatak ostaju isti.
import { saberi, samoTraka } from "./racun.js";
import { napraviIzbor } from "./izbor.js";
import { birajBroj, triIzabrano, samoUzima, triMere } from "./trimere.js";
import { visinePlocica, zumSlike, crtezMere, teloZida, crtezPlana, crtez3D, najboljiUgao, maliPlan, mera3, SLICICE } from "./merac-crtez.js";

const mmT = v => { const s = String(Math.round(Math.abs(v) * 10) / 10).split("."); return (v < 0 ? "−" : "") + s[0].replace(/\B(?=(\d{3})+$)/g, ".") + (s[1] ? "," + s[1] : ""); };
// uputstva iz računice su kratka i na „ti“; u aplikaciji se obraćamo na „vi“
const naVi = t => t.replace(/\bIzmeri\b/g, "Izmerite").replace(/\bizmeri\b/g, "izmerite").replace(/\bOdmakni\b/g, "Odmaknite").replace(/\bDrži\b/g, "Držite").replace(/\bStani\b/g, "Stanite").replace(/\bobeleži\b/g, "obeležite").replace(/\bupiši\b/g, "upišite").replace(/\bmeri\b/g, "merite").replace(/\bMeri\b/g, "Merite").replace(/\bračunaj\b/g, "računajte");
const KRATKO = { L: "leva ivica", R: "desna ivica", D: "donja ivica", G: "gornja ivica", X: "levo-desno", Y: "od poda", H1: "visina levo", H2: "visina desno", dub: "dubina", viri: "koliko viri", duz: "dužina", od1: "bliža strana", od2: "dalja strana", pre: "prečnik" };
const PROLAZ = { vrata: "Vrata", lift: "Lift", stepenice: "Stepenice", podest: "Podest", hodnik: "Hodnik sa skretanjem" };
const GLAVNI = ["uticnica", "voda", "prozor", "vrata", "aspirator", "stub"];

export function motor(h, roditelj, html) {                                            // nevidljiva računica
    const o = h("iframe", { ...(html ? { srcdoc: html } : { src: "merenje/index.html#motor" }), title: "", "aria-hidden": "true", tabindex: "-1", style: "position:fixed;left:-2000px;top:0;width:900px;height:600px;border:0;visibility:hidden;pointer-events:none" });
    roditelj.append(o);
    return new Promise((ok, ne) => { let n = 0; const s = setInterval(() => { const w = o.contentWindow, M = w && (html ? w.MIST_MOTOR : w.location.hash === "#motor") && w.MIST && w.MIST.motor; if (M && w.document.getElementById("tast").onclick) { clearInterval(s); ok(M); } else if (++n > 300) { clearInterval(s); ne(new Error("merenje se nije učitalo")); } }, 30); });
}

// o: { h, poruka, ilu, crtezZida, Mer, telo, vrh(tekst, deo), stanje, slike, klijent, laser: { ima, povezan, ukljuci }, naMeru, cuvaj(json, slike), gotovo(json), pitanja: { odg, primeni(niz, odg) } | null, sacuvajFajl(json, ime) }
// SketchUp dodatak još daje: motorHtml (računica kao tekst), krajDugme, krajUput() → [naslov, tekst], jos: [[natpis, radnja]], laser.tekst
export async function pokreniMerac(o) {
    const { h, poruka, telo } = o, { prekidac, izborRed } = napraviIzbor(h), M = await motor(h, telo.parentNode, o.motorHtml), bez = (...a) => a.filter(x => x != null && x !== false);
    M.ucitaj(o.stanje || null, o.slike || {});
    if (!M.S().klijent && o.klijent) M.S().klijent = o.klijent;
    const tok = () => { const S = M.S(); if (!S.tok) S.tok = S.pocet ? { krajevi: 1, plima: 1, pl: M.kz().some(w => S.zidovi[w].pl.on) ? 1 : 0, star: 1 } : {}; return S.tok; };
    // merenje kreće od jednog zida: odmah širina i visina; ostali zidovi, zatvaranje i pločice dolaze posle (25.12.)
    const pocniOdZida = () => { const S = M.S(); if (S.pocet) return; S.oblik = "ravna"; S.kraj = { L: "slobodan", R: "slobodan" }; for (const w of M.kz()) { const z = S.zidovi[w]; z.pl.on = z.boc.L.on = z.boc.R.on = false; } S.tok = { ...(S.tok || {}), vise: 1 }; S.pocet = true; };
    pocniOdZida();
    const dopuna = !!M.S().zavrseno; if (dopuna) { tok(); M.S().zavrseno = false; }
    let sad = null, povratak = null, odbroj = null, kraj = false, odg = { ...((o.pitanja || {}).odg || {}) }, zapisZ = null, izabrani = null;
    const trag = [];
    // ---------- sa koje strane se meri (25.12.): levo ili desno, od poda ili od plafona ----------
    // u zapisu su visine uvek od poda; gore = korisnik meri od plafona, a gV je visina od koje se oduzima (kad se visina zida promeni, mere prate plafon)
    const USPRAVNE = ["D", "G", "Y", "H1", "H2"], des = v => Math.round(v * 10) / 10, visZida = w => M.rz(w).H + M.S().pod;
    const pomeri = (k, d) => { if (!k) return; k.m.forEach(q => { q.v = des(q.v + d); }); k.est = des(k.est + d); };
    const odPlafona = e => visZida(e.zid) - (M.jedna(e) ? e.h : 0);
    const naOpak = x => { const e = x.e && M.nadji(x.e), z = x.p.split(".").pop(); return e && e.gore && USPRAVNE.includes(z) ? (z === "D" ? odPlafona(e) : visZida(e.zid)) : null; };
    const pv = (x, v) => { const c = naOpak(x); return c == null ? v : des(c - v); };        // iz zapisa u meru kako je korisnik meri, i obrnuto
    const mozeStrana = e => !!e && !e.par && !M.bocno(e);
    function uskladiPlafon() {
        for (const e of M.S().elementi) if (e.gore && M.S().zidovi[e.zid]) { const H = visZida(e.zid), h = M.jedna(e) ? e.h : 0; if (e.gV && (e.gV[0] !== H || e.gV[1] !== h)) for (const q of USPRAVNE) pomeri(e.k[q], H - e.gV[0] - (q === "D" ? h - e.gV[1] : 0)); e.gV = [H, h]; }
        for (const w of M.lz()) { const p = M.S().zidovi[w].pl; if (!p.on) continue; const H = visZida(w), W = M.rz(w).mereno; if (p.gore) { if (p.gV && p.gV !== H) for (const q of ["P1L", "P1R", "P2L", "P2R"]) pomeri(p[q], H - p.gV); p.gV = H; } if (p.desno) { if (p.dV && p.dV !== W) for (const q of ["X1", "X2"]) pomeri(p[q], W - p.dV); p.dV = W; } }
    }
    const naPlafon = (e, da) => izmeni(() => { const q = M.nadji(e.id); q.gore = da; q.gV = da ? [visZida(q.zid), M.jedna(q) ? q.h : 0] : null; });
    // promena ugla ne briše izmereno: ista tačka se samo računa sa druge strane
    const naStranu = (e, od) => izmeni(() => {
        const q = M.nadji(e.id); if (q.od === od) return; const b = M.el(q), W = M.rz(q.zid).W0 - (b.plo ? M.postT(q.zid, "L") + M.postT(q.zid, "R") : 0), jed = M.jedna(q), o = v => Math.max(0, des(W - v - (jed ? q.w : 0)));
        const okreni = k => { if (!k) return; k.m.forEach(t => { t.v = o(t.v); }); k.est = o(k.est); };
        if (jed) { const [a, n] = od === "desni" ? ["L", "R"] : ["R", "L"]; okreni(q.k[a]); q.k[n] = q.k[a]; q.k[a] = { ...q.k[a], m: [], ok: false, iz: null, drag: false, est: des(o(q.k[n].est)) }; }
        else for (const k of ["L", "R", "X"]) okreni(q.k[k]);
        if (q.ref === "auto" && ["L", "R", "X"].some(k => q.k[k] && q.k[k].m.length)) q.ref = b.plo ? "plocica" : "zid";   // već izmereno: ostaje do čega je laser dodirivao
        q.od = od;
    });
    const odakle = (ime, sad, l, f) => h("div", { class: "merac-odakle", role: "group", "aria-label": ime }, ...l.map(([v, t]) => h("button", { class: v === sad ? "aktivan" : "", "aria-pressed": String(v === sad), onclick: () => { if (v !== sad) f(v); } }, t)));
    const LEVO_DESNO = [["levi", "⇥ Sa leve strane"], ["desni", "Sa desne strane ⇤"]], DOLE_GORE = [[false, "↑ Odozdo, od poda"], [true, "↓ Odozgo, od plafona"]];
    const cuvaj = () => { uskladiPlafon(); if (!kraj) o.cuvaj(JSON.stringify(M.S()), M.slike()); };
    const stani = () => { clearInterval(odbroj); odbroj = null; };
    const izmeni = f => { M.prom(f); M.S().zavrseno = false; cuvaj(); };

    // ---------- redosled ----------
    const plocna = x => /\.(pl|boc)\./.test(x.p), prostorGotov = () => /^(trid|pregled)$/.test(sad);   // pločice se ne pitaju dok se mere zidovi, tek kad je prostor izmeren (25.12.)
    const mere = () => M.red().filter(x => !x.d.opc && !x.d.blago);
    function redosled() {
        const S = M.S(), t = tok(), l = [];
        const m = mere(); l.push(...m.filter(x => M.zidna(x)).map(x => "m:" + x.p), "plan");
        l.push(...m.filter(x => x.e && M.nadji(x.e).par).map(x => "m:" + x.p), ...S.prolaz.length ? m.filter(x => /^pr\./.test(x.p)).map(x => "m:" + x.p) : []);
        l.push("trid", ...sobeZaIme().map(q => "ime:" + q.id), "pregled");                                     // prvo svi zidovi, pa u 3D prikazu šta je na kom zidu (25.12.)
        return l;
    }
    // prostorije koje imaju svoje ime (delovi iste prostorije posle obrisanog zida dele ime); ime se traži kad je prostorija završena (27.12.)
    const sobeZaIme = () => { const S = M.S(); return [{ id: 0, ime: S.prostorija, kor: M.kz()[0] }, ...S.sobe.filter(q => q.par && q.deo == null)]; };
    const krajnji = s => { const k = M.kz(); return s === "L" ? k[0] : k[k.length - 1]; };
    function gotov(id) {
        const t = tok(), [v, ...r] = id.split(":"), a = r.join(":");
        if (v === "m") { const x = M.km(a); return !x || M.gotova(x); }
        if (v === "el") return !!t["el" + a] || (t.star && !M.dz(a));
        if (v === "pregled") return false; if (v === "ime") return !!(M.S().imena || {})[a] || (!!t.star && a === "0");
        return !!t[v + (a || "")] || (!!t.star && (v === "plan" ? !t.vise : /^(pl|bp|trid)$/.test(v)));
    }
    const sledeci = id => { const l = redosled(), i = l.indexOf(id); return l.slice(i + 1).find(x => !gotov(x)) || l.find(x => !gotov(x)) || "pregled"; };
    // brzo: iz pregleda merenja menja se samo jedna stvar na zidu; čim je gotova, čuva se i vraća na pregled
    let brzo = false, spreman = false, mesto = null;
    const idi = (id, bezTraga) => { const pm = /^m:zid\.([A-Z]+)\.pl\./.exec(id); if (pm) id = "pl:" + pm[1]; stani(); if (brzo && spreman && /^(el:|pregled$|trid$|plan$)/.test(id)) { sad = id; zavrsi(); return; } if (sad && !bezTraga && sad !== id) trag.push(sad); sad = id; crtaj(); };
    const dalje = () => { const plz = povratak && /^(?:pl:|m:zid\.)([A-Z]+)(?:\.pl\..*)?$/.exec(sad), jp = plz && mere().find(x => x.p.startsWith(`zid.${plz[1]}.pl.`) && !M.gotova(x)); if (jp) { idi("m:" + jp.p); return; } const pr = povratak === "prolaz" && /^m:(pr\.\d+\.)/.exec(sad), jos = pr && mere().find(x => x.p.startsWith(pr[1]) && !M.gotova(x)); if (jos) { idi("m:" + jos.p); return; } if (povratak) { const q = povratak; povratak = null; idi(q); } else idi(sledeci(sad)); };
    const oznaci = k => { tok()[k] = 1; cuvaj(); };
    // element je izmeren: nazad na zid
    function daljeEl(e) {
        const x = M.koteEl(e).find(q => !q.d.opc && !M.gotova(q)); if (x) { idi("m:" + x.p); return; }
        if (e.pot === false) { M.potvrdiEl(e.id); cuvaj(); poruka(`✓ ${M.nazEl(e)} je na zidu ${e.zid}`); }
        if (e.par) { dalje(); return; }
        const q = povratak; povratak = null; idi(q || "el:" + e.zid);
    }

    // ---------- delovi ekrana ----------
    const glava = (t, w, levo) => { const g = h("div", { class: "merac-glava" }, h("h2", {}, t)), m = w && !levo ? maliPlan(M, w) : ""; if (levo) g.prepend(levo); if (m) g.insertAdjacentHTML("beforeend", m); return g; };
    const sadaKarta = op => h("div", { class: "merac-sada" }, h("b", {}, "SADA"), op);
    const naslov = (t, op, w) => [glava(t, w), op ? sadaKarta(h("p", { class: "merac-opis" }, ...[].concat(op))) : null];
    const svg = s => { const d = h("div", { class: "merac-slika" }); d.innerHTML = s; return d; };
    const dugme = (t, f, k = "") => h("button", { class: k, onclick: f }, t);
    const dno = (...a) => h("div", { class: "merac-dno" }, ...bez(...a));
    const izbor = (l, izabran, f, kl = "") => h("div", { class: "merac-izbor " + kl }, ...l.map(([v, t, s, pod]) => { const b = h("button", { class: "merac-kocka" + (v === izabran ? " aktivan" : ""), "aria-pressed": v === izabran ? "true" : "false", onclick: () => f(v) }); if (s) { const d = h("span", { class: "sl" }); if (typeof s === "string") d.innerHTML = s; else d.append(s); b.append(d); } b.append(h("b", {}, t)); if (pod) b.append(h("small", {}, pod)); return b; }));
    const ikona = t => `<svg viewBox="0 0 18 18" class="merac-ik" aria-hidden="true">${M.T[t].ik}</svg>`;
    const kratko = x => { const z = x.p.split(".").pop(), e = M.nadji(x.e), g = naOpak(x) != null; return (z === "Y" ? (g ? "sredina" : "od poda") : g && z === "D" && M.jedna(e) ? "gornja ivica" : KRATKO[z] || x.d.ime) + (g ? " od plafona" : /^[LRX]$/.test(z) && e.od === "desni" && mozeStrana(e) ? " od desnog ugla" : ""); };
    const imeMere = x => { const n = x.p.split("."), z = n[n.length - 1];
        if (n[0] === "ug") return `Ugao između ${n[1][0]} i ${n[1][1]}`;
        if (n[0] === "sob") return x.d.ime;
        if (x.e) return `${M.nazEl(M.nadji(x.e))}: ${kratko(x)}`;
        if (n[2] === "pl") return "Pločice: " + ({ P1: "donja ivica", P2: "gornja ivica", X1: "početak", X2: "kraj", de: "debljina" }[z.slice(0, 2)]) + (/^P.R$/.test(z) ? " desno" : "") + ", zid " + n[1];
        if (n[2] === "boc") return "Debljina pločica, " + (z === "L" ? "levi" : "desni") + " bočni zid";
        const nova = n[0] === "zid" && z === "visina" && M.S().sobe.find(q => q.vis && q.kor === n[1]);   // nova prostorija: visina se meri jednom, na njenom prvom zidu
        if (nova && !M.dz(n[1]).niz) return `Visina: ${nova.ime}, zid ${n[1]}`;
        if (n[0] === "zid") return { sirina: M.dz(n[1]) ? "Dužina zida " : "Širina zida ", s600: "Širina napred, zid ", visina: "Visina zida ", iznad: "Širina iznad pločica, zid ", razmak: "Razmak krakova, zid ", kuhinja: "Dokle ide kuhinja, zid ", debz: "Debljina zidića " }[z] + n[1];
        return x.gr.replace(/^Prolaz: /, "") + ": " + x.d.ime; };
    const objasnjenje = x => { const z = M.zasto(x); return x.p.endsWith(".sirina") && !M.dz(x.w) ? "Po ovoj meri se slažu donji elementi." : z ? z.charAt(0).toUpperCase() + z.slice(1) : ""; };

    // šta dolazi posle ovog ekrana (piše na dnu, da se unapred zna)
    function sledeceIme() {
        if (zapisZ) return ""; if (povratak) return /^(el:|plan|trid)/.test(povratak) ? "" : "nazad na pregled";
        if (sad.startsWith("m:")) { const x = M.km(sad.slice(2)); if (x && x.e) { const e = M.nadji(x.e), K = M.koteEl(e).filter(q => !q.d.opc && q.p !== x.p && !M.gotova(q)); return K.length ? imeMere(M.km(K[0].p)) : e.par ? "" : `šta još ima na zidu ${e.zid}`; } }
        else if (!/^(pl:|el:)/.test(sad)) return "";
        const q = sledeci(sad), [v, a] = q.split(":"); if (q === sad) return "";
        return v === "m" ? imeMere(M.km(q.slice(2))) : v === "el" ? `šta je na zidu ${a}` : v === "pl" ? `pločice na zidu ${a}` : v === "plan" ? "ostali zidovi" : v === "trid" ? "šta je na kom zidu" : "pregled i kraj";
    }
    // odustajanje od mere: ništa se ne upisuje, nov zid koji još nije izmeren se sklanja, započeta stvar na zidu se briše
    const siroko = () => matchMedia("(min-width: 900px)").matches;
    function odustani(x, e) {
        stani();
        if (e && e.pot === false && !e.par) { const w = e.zid, g = M.brisiEl(e.id); if (g) { poruka(g); return; } cuvaj(); povratak = null; idi("el:" + w, true); return; }
        const w = x && x.w, d = w && M.dz(w), q = e && e.par ? e.zid : w && /^sob\./.test(x.p) ? w : /\.(sirina|visina)$/.test(x ? x.p : "") && d ? w : null;
        if (q && M.dz(q) && !M.S().zidovi[q].sirina.m.length) { const g = M.obrisiZid(q); if (g) { poruka(naVi(g)); return; } np = null; povratak = null; cuvaj(); trag.length = 0; poruka("Novi zid nije dodat."); idi("plan", true); return; }
        if (povratak) { const p = povratak; povratak = null; idi(p, true); return; }
        if (trag.length) { sad = trag.pop(); crtaj(); return; }
        if (!M.faliZid().length) { idi("plan", true); return; }
        if (o.izadji) o.izadji();
    }
    // mali prostor u 3D pored mere: žuto je zid koji se meri, crvena linija je ista mera (27.12.)
    const mali3 = x => { if (/^(pr|sob)\./.test(x.p) || !x.w || !M.plan()[x.w]) return null; const u = najboljiUgao(M, x.w), nema = M.lz().filter(q => q !== x.w && !M.S().zidovi[q].sirina.m.length), d = h("button", { class: "merac-mini3", type: "button", title: "Gde je to u prostoru", "aria-label": `Gde je to u prostoru: zid ${x.w}`, onclick: () => d.classList.toggle("vece") });
        d.crtaj = v => { d.innerHTML = crtez3D(M, zapis(), u, { izabran: x.w, mera: mera3(M, x, v), nema, slovo: 1.7 }); }; d.crtaj(); return d; };
    // ugao iz razmaka dve oznake na istoj udaljenosti od ugla
    const ugaoIz = (p, d) => { const b = M.baza(p.slice(3)) || 0; return b && d > 0 && d < 2 * b ? Math.round(2 * Math.asin(d / 2 / b) * 1800 / Math.PI) / 10 : null; }, stepeni = g => String(g).replace(".", ",") + "°";
    // ---------- jedna mera ----------
    function ekranMere(p) {
        const x = M.km(p); if (!x) return ekran(sad = sledeci(""));
        const e = x.e ? M.nadji(x.e) : null, z = p.split(".").pop(), ima = x.k.m.length, okv = x.d.blago && !ima, van = h("div"), op = h("p", { class: "merac-opis" });
        const gore = naOpak(x) != null; let up = naVi(M.uput(x)); if (gore) { up = up.replace(/poda/, "plafona").replace(/ Ako ide od samog.*$/, ""); if (z === "D" && M.jedna(e)) up = up.replace("donje ivice", "gornje ivice"); } op.innerHTML = up;                                       // tekst iz računice: naše rečenice sa <b>, bez korisnikovog unosa
        // mesto gde je stvar spuštena na zid odmah stoji u polju kao okvirna mera; „Dalje“ je potvrđuje (korisnik 25.12.)
        const mesna = e && !e.par && !ima && !x.d.opc && !x.d.blago && /^(L|R|X|D|G|Y|H1|H2)$/.test(z), okvirna = mesna ? Math.max(0, Math.round(pv(x, M.val(x)) / 10) * 10) : null;
        const polje = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", "aria-label": imeMere(x) + ", mm", placeholder: okv ? "≈ " + mmT(pv(x, M.val(x))) : "mera", value: ima ? mmT(pv(x, M.val(x))) : mesna ? mmT(okvirna) : "" }); samoTraka(polje);
        let menjano = false; polje.addEventListener("input", () => { menjano = true; stani(); ok.textContent = "✓ Dalje"; });
        polje.addEventListener("focus", () => { if (ekranMere.samo) return; stani(); ok.textContent = "✓ Dalje"; polje.select(); }); polje.className = "merac-aktivno"; polje.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); potvrdi(); } });
        const posle = () => { if (/^ug\./.test(p) && M.km(p)) { const g = ugaoIz(p, M.val(M.km(p))); if (g != null) poruka(`✓ Ugao ${p[3]}–${p[4]} je ${stepeni(g)}`); } if (e) daljeEl(e); else dalje(); };
        // dok se kuca, stvar na crtežu polako prelazi na svoje mesto; u zapis ide tek na „Dalje“. Druga ivica koja još nije izmerena ide zajedno sa prvom.
        const par = e && ({ L: "R", D: "G" })[z], drugi = () => { const k = par && M.nadji(e.id) && M.nadji(e.id).k[par]; return k && !k.m.length ? k : null; }, uzPlan = !e && /^(zid\..\.(sirina|visina|iznad|kuhinja|s600|debz)|ug\.|sob\.)/.test(p), crtez = svg(crtezMere(M, x, uzPlan)); let naCrtezu = M.val(x), ceka = null, kadar = null;
        const mini = studio() && uzPlan ? { crtaj: v => { if (okna.crtaj3) okna.crtaj3(v); } } : mali3(x), nacrtaj = (v, kraj3 = true) => { const k = x.k, q = { ...k }, d = drugi(), de = d && d.est; k.m = [{ v }]; k.iz = null; k.drag = false; if (d) d.est = de + v - (q.m.length && !q.drag ? M.val({ k: q, d: x.d }) : q.est); try { crtez.innerHTML = crtezMere(M, x, uzPlan); if (mini && kraj3) mini.crtaj(v); } finally { Object.assign(k, q); if (d) d.est = de; } naCrtezu = v; };
        const pomeriNa = cilj => { cancelAnimationFrame(kadar); const od = naCrtezu, t0 = performance.now(), T = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450, korak = t => { if (!crtez.isConnected) return; const f = T ? Math.min(1, Math.max(0, (t - t0) / T)) : 1, g = 1 - (1 - f) ** 3; nacrtaj(od + (cilj - od) * g, f >= 1); if (f < 1) kadar = requestAnimationFrame(korak); }; kadar = requestAnimationFrame(korak); };
        if (e && !e.par && /^(L|R|X|D|G|Y|H1|H2)$/.test(z)) polje.addEventListener("input", () => { clearTimeout(ceka); ceka = setTimeout(() => { const n = izT(polje.value), v = n == null || jos.on ? null : pv(x, n); if (v == null || v < 0 || v > (/[LRX]/.test(z) ? M.rz(e.zid).W0 : visZida(e.zid)) + 1) return; pomeriNa(v); }, 300); });
        const upisi = (t, src, opc = {}) => {
            if (typeof t === "string") t = saberi(t);                          // digitron: „7000/2“ je 3500
            if (gore) { const n = izT(t), l = M.POD().laser || {}; if (n == null) { poruka("Upišite meru brojem, u milimetrima."); return false; }   // od plafona: u zapis ide visina od poda
                const v = pv(x, n + (src !== "laser" || l.podesen === l.naslonjen ? 0 : l.podesen === "prednja" ? l.duzina : -l.duzina)); if (v < 0) { poruka(`Mera je veća od visine zida (${mmT(visZida(e.zid))} mm).`); return false; }
                t = v + "mm"; src = "ručno"; opc = { ...opc, silom: 1 }; }
            const pre = M.val(x), dr = !opc.jos && drugi();
            const r = M.upisi(p, t, src, opc);
            if (r.los) { poruka("Upišite meru brojem, u milimetrima."); return false; }
            if (r.van != null) { van.replaceChildren(h("div", { class: "merac-pitanje" }, h("p", {}, `${mmT(r.van)} mm ovde nije uobičajeno.` + (r.pr ? ` Da li je ${mmT(r.pr)} mm?` : "")),
                h("div", { class: "red" }, ...bez(r.pr ? dugme(`Da, ${mmT(r.pr)}`, () => { if (upisi(r.pr, src, opc)) posle(); }, "glavno") : null, dugme(`Upiši ${mmT(r.van)}`, () => { if (upisi(r.van, src, { ...opc, silom: 1 })) posle(); }), dugme("Ispravi", () => { van.replaceChildren(); polje.focus(); }))))); return false; }
            const oc = /^zid\..\.sirina$/.test(p) && !opc.jos && M.dz(x.w) && M.dz(x.w).oc, iz = oc && M.val(M.km(p)); if (oc && Math.abs(iz - oc) > Math.max(5, M.POD().tol || 10)) {   // zid između dva plusa: poznato je koliki treba da bude
                polje.value = mmT(iz); const ukloni = () => { M.brisiMeru(p, 0); cuvaj(); crtaj(); }; cuvaj();
                van.replaceChildren(h("div", { class: "merac-pitanje" }, h("p", {}, `⚠ Izmereno je ${mmT(iz)} mm, a po ostalim merama trebalo bi ${mmT(oc)} mm. Razlika je ${mmT(Math.abs(iz - oc))} mm. Proverite ovu meru i mere zidova pored.`), h("div", { class: "red" }, dugme("↺ Izmeri ponovo", ukloni, "glavno"), dugme(`Uzmi ${mmT(iz)}`, () => { delete M.dz(x.w).oc; cuvaj(); posle(); })))); return false; }
            if (dr && drugi()) { const k = drugi(); k.est = Math.max(0, des(k.est + M.val(M.km(p)) - pre)); }   // stvar se pomerila cela
            menjano = false; cuvaj(); return r;
        };
        function potvrdi() { stani(); if (jos.on) { if (!polje.value) { jos.on = false; crtaj(); } else if (upisi(polje.value, "ručno", { jos: true })) crtaj(); return; } if (!menjano) { if (M.gotova(M.km(p))) { posle(); return; } if (okv) { M.zadrzi(p); cuvaj(); posle(); return; } if (ima) { M.upisi(p, M.val(x), "ručno", { silom: 1 }); cuvaj(); posle(); return; } if (mesna) { if (upisi(okvirna + "mm", "ručno")) posle(); return; } poruka(o.laser.povezan() ? "Pritisnite dugme na laseru ili upišite meru." : "Upišite meru."); polje.focus(); return; } const rucno = () => { if (upisi(polje.value, "ručno")) posle(); }, n3 = triIzabrano(vrBr) ? izT(polje.value) : null; if (n3 > 0) triMere(n3, v => { polje.value = String(v).replace(".", ","); rucno(); }, true, { broj: 3, sam: samoUzima(vrBr) }); else rucno(); }
        const ok = dugme(okv ? "Zadrži" : "✓ Dalje", potvrdi, "glavno");
        polje.addEventListener("input", () => { ok.textContent = "✓ Dalje"; });
        ekranMere.laser = mm => { const r = upisi(mm, "laser", { jos: jos.on }); if (!r) return; jos.on = false; const v = pv(x, M.val(M.km(p))); stani(); crtaj(); let s = 3; const b = telo.querySelector(".merac-unos .glavno"); poruka(`📡 ${mmT(v)} mm`); if (r.su) return; b.textContent = `✓ Dalje (${s})`; odbroj = setInterval(() => { if (!telo.isConnected) { stani(); return; } if (--s) b.textContent = `✓ Dalje (${s})`; else { stani(); b.click(); } }, 800); };
        const jos = { on: false }, vise = /\.(sirina|s600|visina|deb)$|boc/.test(p) && ima, su = M.sumnjive(x.k), prav = { min: gore ? "najveća" : "najmanja", mid: "srednja", max: gore ? "najmanja" : "najveća" }[x.d.p];
        const cip = x.k.m.length > 1 || su.length ? h("div", { class: "merac-mere" }, ...x.k.m.map((q, i) => h("span", { class: su.includes(i) ? "sumnja" : "" }, mmT(pv(x, q.v)), h("button", { "aria-label": "Obriši meru " + mmT(pv(x, q.v)), onclick: () => { M.brisiMeru(p, i); cuvaj(); crtaj(); } }, "✕"))), h("small", {}, su.length ? "Mere se previše razlikuju: proverite označenu." : `Računa se ${prav}.`)) : null;
        const jd = vise ? dugme("＋ Još jedna mera", () => { stani(); jos.on = true; menjano = false; polje.value = ""; polje.placeholder = "još jedna"; polje.focus(); poruka(`Izmerite na drugom mestu. Računa se ${prav}.`); }, "tiho") : null;
        const presk = !ima && !x.e && (/^ug\.|\.s600$/.test(p) || x.d.opc) ? dugme(/^ug\./.test(p) ? "Preskoči, neka bude 90°" : "Preskoči", () => { M.preskoci(p); cuvaj(); dalje(); }, "tiho") : null;
        const pola = e && !ima && /\.[LR]$/.test(p) && M.T[e.tip].zidic ? (M.izStuba(e) ? [dugme("Iste širine kao stub", () => { M.sredina(p, "i"); cuvaj(); daljeEl(M.nadji(e.id)); }, "tiho"), dugme("Na sredini stuba", () => { M.sredina(p, "s"); cuvaj(); daljeEl(M.nadji(e.id)); }, "tiho")] : [dugme("Tačno na sredini zida", () => { M.sredina(p); cuvaj(); daljeEl(M.nadji(e.id)); }, "tiho")]) : [];
        const oc = z === "sirina" && M.dz(x.w) && M.dz(x.w).oc, zas = oc ? `Po ostalim merama ovaj zid treba da bude oko ${mmT(oc)} mm. Izmerite ga za proveru.` : objasnjenje(x), l = o.laser;
        const ugRed = /^ug\./.test(p) ? h("p", { class: "merac-ugao-je", "aria-live": "polite" }) : null, ugPisi = () => { const g = ugaoIz(p, izT(polje.value)); ugRed.textContent = g == null ? "" : `Ugao: ${stepeni(g)}${Math.abs(g - 90) < .3 ? ", prav" : ""}`; }; if (ugRed) { polje.addEventListener("input", ugPisi); ugPisi(); }
        const vrBr = x.e || /\.(pl|boc)\./.test(p) ? "stvar" : "zid"; ekranMere.vrsta = vrBr;   // 1 ili 3 merenja bira se dugmetom ispod polja, posebno za zidove i za stvari na zidu (28.12.)
        if (uzPlan) crtez.classList.add("slika-mere");
        const slikaDeo = mini && siroko() && !(studio() && uzPlan) ? h("div", { class: (uzPlan ? "" : "merac-slika ") + "merac-par" }, mini, crtez) : crtez;   // zidovi: pogled odozgo ostaje, a slika mere je sa strane (28.12.)
        const laserRed = l.ima ? l.povezan() ? h("p", { class: "merac-laser" }, l.tekst || "📡 Laser je povezan: pritisnite dugme na laseru, mera se sama upiše.") : dugme("📡 Poveži laser", async ev => { const b = ev.currentTarget; b.textContent = "📡 …"; try { await l.ukljuci(); } catch (g) { if (g.name !== "NotFoundError") poruka("Laser: " + g.message); } crtaj(); }, "tiho") : null;
        return [uzPlan ? planSlika(x.w || null, null, true) : null, glava(imeMere(x), uzPlan || /^(ug|pr|sob)\./.test(p) ? null : x.w || (x.p.match(/^zid\.([A-Z]+)\./) || [])[1], mini && !siroko() ? mini : null), sadaKarta(op), slikaDeo, ugRed, zas ? h("p", { class: "merac-zasto" }, "💡 " + zas) : null, van, cip,
            dno(e && mozeStrana(e) && /^[LRX]$/.test(z) ? odakle("Sa koje strane merite", e.od === "desni" ? "desni" : "levi", LEVO_DESNO, v => { naStranu(e, v); idi("m:" + (M.jedna(M.nadji(e.id)) ? `el.${e.id}.${v === "desni" ? "R" : "L"}` : p), true); }) : null,
                e && !e.par && USPRAVNE.includes(z) ? odakle("Odakle merite visinu", !!e.gore, DOLE_GORE, v => { naPlafon(e, v); crtaj(); }) : null, h("div", { class: "merac-unos" }, h("label", {}, polje, h("span", {}, "mm")), ok), birajBroj(vrBr), mesna ? h("p", { class: "merac-laser" }, "Okvirna mera, po mestu gde ste stavili. Upišite tačnu meru ili kliknite „Dalje“ da potvrdite.") : null, h("div", { class: "merac-mali" }, ...bez(laserRed, jd, ...pola, presk, dugme("Odustani", () => odustani(M.km(p) || x, e), "tiho odustani"))))];
    }

    // ---------- pločice: vrsta i sve mere u jednom prozoru; sledeći zid nudi mere poslednjih upisanih (25.12.) ----------
    const skiniPl = w => { izmeni(() => { M.S().zidovi[w].pl.on = false; }); oznaci("pl" + w); poruka(`Pločice na zidu ${w} su obrisane.`); };
    let plN = null;                                                       // ono što je u prozoru, u zapis ide tek na „U redu“
    const PL_POLJA = { P1L: ["Donja ivica od poda", 1, 4000], P1R: ["Donja ivica od poda, desno", 1, 4000], P2L: ["Gornja ivica od poda", 50, 5000], P2R: ["Gornja ivica od poda, desno", 50, 5000], X1: ["Početak od levog ugla", 0, 12000], X2: ["Kraj od levog ugla", 10, 12000], deb: ["Debljina sa lepkom", 3, 80] };
    const brT = v => String(Math.round(v * 10) / 10).replace(".", ","), izT = t => { const s = String(saberi(t)).replace(/\s|mm/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."); return /^\d+(\.\d+)?$/.test(s) ? +s : null; };
    const plSaZida = w => { const p = M.S().zidovi[w].pl, v = {}; const jed = !M.POD().dvaP, uzmi = k => brT(M.val({ k: p[k], d: { p: k === "deb" ? "max" : "mid" } }));
        for (const k of Object.keys(PL_POLJA)) if (p[k] && p[k].m.length) v[k] = uzmi(k); if (p.on) { for (const k of ["P1L", "P2L", "deb"]) if (!v[k]) v[k] = uzmi(k); if (!p.celom) for (const k of ["X1", "X2"]) if (!v[k]) v[k] = uzmi(k); if (!jed) for (const [k, q] of [["P1R", "P1L"], ["P2R", "P2L"]]) if (!v[k]) v[k] = v[q]; }   // i mera koja nije posebno upisana, a po njoj se pločice crtaju, vidi se u polju
        return { vrsta: p.odPoda && p.doPlafona ? "do plafona" : p.odPoda ? "od poda" : "pojas", stanje: p.stanje, celom: p.celom, gore: false, desno: false, v }; };
    // polja su kako korisnik meri: od poda ili plafona, od levog ili desnog ugla; b = ista mera u zapisu
    const plC = (n, w, k) => k[0] === "P" && n.gore ? visZida(w) : k[0] === "X" && n.desno ? M.rz(w).mereno : null, plU = (n, w, k, v) => { const c = plC(n, w, k); return v == null || c == null ? v : des(c - v); };
    const plOkreni = (n, w, sta, da) => { const l = Object.keys(n.v).filter(k => k[0] === (sta === "gore" ? "P" : "X")), b = l.map(k => plU(n, w, k, izT(n.v[k] || ""))); n[sta] = da; l.forEach((k, i) => { if (b[i] != null) n.v[k] = brT(plU(n, w, k, b[i])); }); };
    const plIme = (n, k) => k[0] === "P" && n.gore ? PL_POLJA[k][0].replace("od poda", "od plafona") : k[0] === "X" && n.desno ? (k === "X1" ? "Početak od desnog ugla" : "Kraj od desnog ugla") : PL_POLJA[k][0];
    function plPocetak(w) {
        const S = M.S(), on = x => S.zidovi[x] && S.zidovi[x].pl.on, boc = { L: S.zidovi[w].boc.L.on, R: S.zidovi[w].boc.R.on }; if (on(w)) { const q = { w, boc, ...plSaZida(w) }, p = S.zidovi[w].pl; if (p.gore) plOkreni(q, w, "gore", true); if (p.desno) plOkreni(q, w, "desno", true); return q; }
        const zad = tok().plZ, iz = zad && zad !== w && on(zad) ? zad : M.lz().filter(x => x !== w && on(x)).pop(); if (!iz) return { w, boc, vrsta: "pojas", stanje: "postojece", celom: true, v: {} };
        const q = plSaZida(iz); delete q.v.X1; delete q.v.X2; return { w, boc, ...q, celom: true, iz };                       // početak i kraj po širini važe samo za svoj zid
    }
    function ekranPlocica(a) {
        const prvi = !plN || plN.w !== a || crtaj.id !== sad; if (prvi) { plN = plPocetak(a); if (povratak && !povratak.startsWith("pl:")) ekran.nazadPl = povratak; }
        const n = plN, S = M.S(), dva = M.POD().dvaP, imao = S.zidovi[a].pl.on, van = h("div"), red = [...(n.vrsta === "pojas" ? ["P1L", ...(dva ? ["P1R"] : [])] : []), ...(n.vrsta === "do plafona" ? [] : ["P2L", ...(dva ? ["P2R"] : [])]), ...(n.celom ? [] : ["X1", "X2"]), "deb"];
        const nazad = () => { const q = ekran.nazadPl || povratak || "pregled"; ekran.nazadPl = null; povratak = null; plN = null; idi(q.startsWith("pl:") ? "pregled" : q); };
        const polja = {}; let aktivno = red.find(k => !n.v[k]) || red[0], menjano = false;
        const reci = (k, t) => { poruka(t); polja[k].focus(); polja[k].select(); };
        const uRedu = silom => {
            const b = {}; for (const k of red) { b[k] = plU(n, a, k, izT(polja[k].value)); if (b[k] == null) { reci(k, `Upišite meru: ${plIme(n, k).toLowerCase()}.`); return; } if (b[k] < 0) { reci(k, `Mera je veća od ${k[0] === "P" ? "visine" : "širine"} zida (${mmT(plC(n, a, k))} mm).`); return; } }
            const H = S.zidovi[a].visina.m.length ? M.val({ k: S.zidovi[a].visina, d: { p: "min" } }) : null, W = M.rz(a).W0;
            for (const s of ["L", "R"]) { if (b["P1" + s] != null && b["P2" + s] != null && b["P2" + s] <= b["P1" + s]) { reci("P2" + s, "Gornja ivica mora da bude iznad donje."); return; } if (H && b["P2" + s] > H) { reci("P2" + s, `Gornja ivica je iznad zida. Zid ${a} je visok ${mmT(H)} mm.`); return; } if (H && b["P1" + s] >= H) { reci("P1" + s, `Donja ivica je iznad zida. Zid ${a} je visok ${mmT(H)} mm.`); return; } }
            if (b.X1 != null && b.X2 <= b.X1) { reci("X2", "Kraj pločica mora da bude desno od početka."); return; } if (b.X2 > W + 1) { reci("X2", `Zid ${a} je širok ${mmT(W)} mm.`); return; }
            const cudno = red.find(k => b[k] < PL_POLJA[k][1] || b[k] > PL_POLJA[k][2]); if (cudno && !silom) { van.replaceChildren(h("div", { class: "merac-pitanje" }, h("p", {}, `${plIme(n, cudno)}: ${polja[cudno].value} mm nije uobičajeno.`), h("div", { class: "red" }, dugme("Ispravi", () => { van.replaceChildren(); polja[cudno].focus(); polja[cudno].select(); }, "glavno"), dugme("Upiši svejedno", () => uRedu(true))))); return; }
            const staro = imao ? plSaZida(a).v : {};
            izmeni(() => { const z = M.S().zidovi[a], p = z.pl; p.on = true; p.odPoda = n.vrsta !== "pojas"; p.doPlafona = n.vrsta === "do plafona"; p.celom = n.celom; p.stanje = n.stanje; p.gore = !!n.gore; p.desno = !!n.desno; p.gV = visZida(a); p.dV = M.rz(a).mereno; z.boc.L.on = n.boc.L; z.boc.R.on = n.boc.R; });
            const mera = (p, v) => { const x = M.km(p); if (x) M.upisi(p, v + "mm", "ručno", { silom: 1 }); };
            for (const k of red) { const p = `zid.${a}.pl.${k}`, x = M.km(p); if (x && M.gotova(x) && staro[k] != null && izT(staro[k]) === b[k]) continue; mera(p, b[k]); }        // nepromenjena mera ostaje kako je izmerena
            for (const s of ["L", "R"]) { const p = `zid.${a}.boc.${s}`, x = n.boc[s] && M.km(p); if (x && !M.gotova(x)) mera(p, b.deb); }
            tok().plZ = a; oznaci("pl" + a); poruka(`✓ Pločice su na zidu ${a}`); nazad();
        };
        const redPolja = k => { const p = polja[k] = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", "data-pl": k, "aria-label": plIme(n, k) + ", mm", placeholder: "mera", value: n.v[k] || "" }); samoTraka(p);
            p.addEventListener("input", () => { n.v[k] = p.value; menjano = true; osveziVis(); }); p.addEventListener("focus", () => { aktivno = k; p.select(); });
            p.addEventListener("keydown", ev => { if (ev.key !== "Enter") return; ev.preventDefault(); const i = red.indexOf(k); if (i === red.length - 1 || !menjano && red.every(q => polja[q].value)) uRedu(); else { polja[red[i + 1]].focus(); } });
            return h("label", { class: "merac-plmera" }, h("span", {}, plIme(n, k)), p, h("small", {}, "mm")); };
        // uz mere pločica se odmah vidi koliko je od poda, kolike su pločice i koliko ostaje do plafona (korisnik 25.12.)
        const vis = h("div", { class: "merac-plvis", "aria-live": "polite" }), osveziVis = () => { const H = visZida(a), g = k => polja[k] ? plU(n, a, k, izT(polja[k].value)) : null, d = n.vrsta === "pojas" ? g("P1L") : 0, t = n.vrsta === "do plafona" ? H : g("P2L"); vis.innerHTML = d != null && t != null && d >= 0 && t > d && t <= H ? visinePlocica(d, t, H) + `<div class="merac-pltri">${[["od poda", d], ["pločice", t - d], ["do plafona", H - t]].map(([i, v]) => `<span><b>${mmT(v)}</b>${i}</span>`).join("")}</div>` : ""; };
        const telaPolja = red.map(redPolja), imaP = red.some(k => k[0] === "P"), okreni = sta => v => { plOkreni(n, a, sta, v === true || v === "desni"); crtaj(); }; osveziVis();
        ekranMere.vrsta = "stvar"; ekranMere.laser = mm => { const l = M.POD().laser || {}, is = l.podesen === l.naslonjen ? 0 : l.podesen === "prednja" ? l.duzina : -l.duzina, k = aktivno; polja[k].value = n.v[k] = brT(mm + (is || 0)); menjano = true; osveziVis(); poruka(`📡 ${plIme(n, k)}: ${polja[k].value} mm`); const d = red.slice(red.indexOf(k) + 1).find(q => !polja[q].value) || red[red.indexOf(k) + 1]; if (d) { aktivno = d; for (const q of red) polja[q].parentNode.classList.toggle("na-redu", q === d); if (!matchMedia("(pointer: coarse)").matches) polja[d].focus(); } };
        if (prvi && !matchMedia("(pointer: coarse)").matches) queueMicrotask(() => { const p = polja[aktivno]; if (p && p.isConnected) p.focus(); });
        return [...naslov(`Pločice na zidu ${a}`, n.iz ? `Mere su sa zida ${n.iz}. Ako su iste, kliknite „U redu“. Ako nisu, ispravite ih.` : imao ? "Ovo su upisane mere. Ispravite šta treba, pa kliknite „U redu“." : "Izaberite vrstu i upišite mere. Važe samo pločice koje već stoje.", a),
            izbor([["nema", "Nema", SLICICE.nema], ["pojas", "Pojas", SLICICE.pojas], ["od poda", "Od poda", SLICICE["od poda"]], ["do plafona", "Do plafona", SLICICE["do plafona"]]], n.vrsta, q => { if (q !== "nema") { n.vrsta = q; crtaj(); return; } izmeni(() => { M.S().zidovi[a].pl.on = false; }); oznaci("pl" + a); nazad(); }, "cetiri"),
            h("div", { class: "merac-pldva" }, vis, h("div", { class: "merac-plmere" }, ...bez(imaP ? odakle("Odakle merite visinu", !!n.gore, DOLE_GORE, okreni("gore")) : null, ...telaPolja.filter((t, i) => red[i][0] === "P"), n.celom ? null : odakle("Sa koje strane merite", n.desno ? "desni" : "levi", LEVO_DESNO, okreni("desno")), ...telaPolja.filter((t, i) => red[i][0] !== "P")))), van, stiklir("Celom širinom zida", n.celom, v => { n.celom = v; }),
            birajBroj("stvar"), h("details", { class: "merac-jos", ...(n.jos ? { open: true } : {}), ontoggle: ev => { n.jos = ev.target.open; } }, h("summary", {}, "Još o pločicama"), izaberi("Pločice su", n.stanje, [["postojece", "postojeće"], ["buduce", "buduće"]], v => { n.stanje = v; }),
                ...["L", "R"].filter(s => !M.sused(a, s) && M.krajZ(a, s) === "zid").map(s => stiklir(`Pločice i na ${s === "L" ? "levom" : "desnom"} bočnom zidu`, n.boc[s], v => { n.boc[s] = v; }))),
            dno(dugme("✓ U redu", () => uRedu(), "glavno rasiri"), h("div", { class: "merac-mali" }, ...bez(imao ? dugme("🗑 Obriši pločice", () => { if (!confirm(`Obrisati pločice sa zida ${a}?`)) return; skiniPl(a); nazad(); }, "tiho opasno") : null, dugme("Odustani", nazad, "tiho odustani"))))];
    }

    // ---------- šta je na zidu ----------
    const zapis = () => JSON.parse(JSON.stringify(M.prostor()));
    const zidSlika = (w, naEl) => { const d = h("div", { class: "merac-zidslika" }, zidSlika0(w, naEl)); zumSlike(d, { vuci: true }); return d; }, zidSlika0 = (w, naEl) => { const z = zapis(), l = z.elementi.filter(e => e.zid === w).map(e => e.sifra); return o.crtezZida(z, w, naEl ? { ...(l.length ? { biraj: l } : {}), naIzbor: (s, ev) => { const oz = s.split("/")[1], e = M.S().elementi.find(q => q.zid === w && q.oz === oz); if (e) meniStavke(`${e.oz} ${M.nazEl(e)}`, ev, () => naEl(e), () => { const g = M.brisiEl(e.id); if (g) { poruka(g); return; } cuvaj(); crtaj(); }); }, ...(prostorGotov() || !M.faliZid().length ? { naPlocice: ev => meniStavke(`Pločice na zidu ${w}`, ev, () => { povratak = sad; idi("pl:" + w); }, () => { skiniPl(w); crtaj(); }) } : {}) } : undefined); };
    function meniStavke(ime, ev, menjaj, brisi) {
        skloniMeni(); const l = h("div", { class: "merac-meni", role: "menu" }, h("b", {}, ime), dugme("✎ Izmeni mere", () => { skloniMeni(); menjaj(); }), dugme("🗑 Obriši", () => { skloniMeni(); if (confirm(`Obrisati: ${ime}?`)) brisi(); }, "tiho opasno")); telo.append(l);
        const r = l.getBoundingClientRect(); l.style.left = Math.max(8, Math.min(ev.clientX, innerWidth - r.width - 8)) + "px"; l.style.top = Math.max(8, Math.min(ev.clientY, innerHeight - r.height - 8)) + "px";
        setTimeout(() => document.addEventListener("pointerdown", function van(q) { if (l.contains(q.target)) return; l.remove(); document.removeEventListener("pointerdown", van); }), 0);
    }
    function dodajEl(tip, w, opc, izs) { const n = M.S().elementi.filter(e => e.zid === w).length, r = M.rz(w); const e = M.postavi(tip, w, { x: r.W0 * [.5, .3, .7, .2, .8, .4, .6][n % 7], ...(mesto || {}), ...opc }, izs); mesto = null; cuvaj(); daljeEl(e); return e; }
    // slika zida nije obavezna: isto dugme je na zidu i na pregledu
    const dugmeSlika = w => { const f = M.foto(w); return h("label", { class: "dugme tiho" }, f ? "📷 Zameni sliku" : "📷 Slikaj zid",
        h("input", { type: "file", accept: "image/*", capture: "environment", hidden: true, onchange: ev => { const q = ev.target.files[0]; if (!q) return; const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => { const s = Math.min(1, 1100 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * s; c.height = i.height * s; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); M.foto(w, c.toDataURL("image/jpeg", .72)); cuvaj(); crtaj(); }; i.onerror = () => poruka("Slika ne može da se otvori."); i.src = r.result; }; r.readAsDataURL(q); } })); };
    const slikaZida = w => { const f = M.foto(w); return f ? h("img", { src: f, alt: "Slika zida " + w, class: "merac-foto" }) : null; };
    function ekranZida(w) {
        const S = M.S(), dod = l => izbor(l.map(t => [t, M.T[t].ime, ikona(t)]), null, t => { if (t === "zidic") { idi("zi:" + w); return; } if (M.katTip(t).length > 1) idi(`vel:${t}:${w}`); else if (t === "drugo") idi("drugo:" + w); else dodajEl(t, w); }, "tri");
        const ostali = M.GRUPE.flatMap(q => q[1]).filter(t => !GLAVNI.includes(t)), E = S.elementi.filter(e => e.zid === w), plz = () => { povratak = "el:" + w; idi("pl:" + w); }, f = M.foto(w), sl = slikaZida(w);
        return [...naslov(E.length ? `Šta još ima na zidu ${w}?` : `Šta je na zidu ${w}?`, "Dodirnite šta postoji. Zatim pokazujem kako se meri.", w), zidSlika(w, e => idi("e:" + e.id)),
            E.length ? h("div", { class: "merac-cipovi" }, ...E.map(e => dugme(`${e.oz} ${M.nazEl(e)} ✎`, () => idi("e:" + e.id)))) : null, (() => { const d = dod(GLAVNI); d.prepend(izbor([["pl", S.zidovi[w].pl.on ? "Izmeni pločice" : "Pločice", SLICICE.pojas]], null, plz).firstChild); return d; })(), h("details", { class: "merac-jos" }, h("summary", {}, "＋ Ostalo: gas, bojler, radijator, kosina, zidić…"), dod(ostali)),
            sl, dno(dugme(E.length ? "✓ Nema više ništa ›" : "Nema ništa ›", () => { oznaci("el" + w); dalje(); }, "glavno rasiri"), h("div", { class: "merac-mali" }, dugmeSlika(w), f ? dugme("Obriši sliku", () => { M.foto(w, null); cuvaj(); crtaj(); }, "tiho") : null))].flat();
    }
    const odIzbora = w => dno(h("div", { class: "merac-mali" }, dugme("Odustani", () => { mesto = null; if (trag.length) { sad = trag.pop(); crtaj(); } else idi("el:" + w, true); }, "tiho odustani")));
    function ekranVelicine(t, w) {
        const k = M.katTip(t), crt = q => { const s = Math.min(56 / Math.max(q.w, 90), 40 / Math.max(q.h, 60)), a = Math.max(8, q.w * s), b = Math.max(8, q.h * s); return `<svg viewBox="0 0 70 50" class="merac-mala" aria-hidden="true">${M.T[t].krug ? `<circle cx="35" cy="25" r="${a / 2}" fill="none" stroke="currentColor" stroke-width="3"/>` : `<rect x="${35 - a / 2}" y="${25 - b / 2}" width="${a}" height="${b}" rx="4" fill="none" stroke="currentColor" stroke-width="3"/>`}</svg>`; };
        return [...naslov(`${M.T[t].ime}: koja veličina?`, "Dodirnite veličinu. Druga ivica se tada računa sama."), izbor([...k.map((q, i) => [i, M.T[t].krug ? "Ø " + mmT(q.w) : `${mmT(q.w)} × ${mmT(q.h)}`, crt(q), q.ime]), ["obe", "Druga veličina", `<svg viewBox="0 0 70 50" class="merac-mala"><path d="M12 25H58M12 17V33M58 17V33" stroke="currentColor" stroke-width="3"/></svg>`, "merite sve ivice"]], null, v => { trag.pop(); if (v !== "obe") { dodajEl(t, w, { akat: v }); return; } const e = M.postavi(t, w, mesto || {}); mesto = null; M.obe(e); cuvaj(); daljeEl(M.nadji(e.id)); }),
            M.T[t].krug ? null : prekidac("Stoji uspravno", M.POD().uspravno, v => { M.podesi(P => { P.uspravno = v; }); crtaj(); }), odIzbora(w)];
    }
    function ekranDrugo(w) { const i = h("input", { type: "text", placeholder: "npr. ručka za plin" }); return [...naslov("Šta je to?", "Upišite kratko, da se vidi na crtežu."), h("label", { class: "polje" }, i), dno(dugme("✓ Dalje", () => dodajEl("drugo", w, { naziv: i.value.trim() }), "glavno rasiri"), odIzbora(w).firstChild)]; }
    function ekranZidic(w) {
        const st = M.S().elementi.filter(e => e.zid === w && e.tip === "stub"), l = [["0-zid", "Iz zida", SLICICE.izzida, "ka prostoru"]];
        for (const e of st) { const b = M.el(e); l.push([e.id + "-napred", `Iz stuba ${e.oz}`, SLICICE.napred, "ka prostoru"]); if (b.x1 > 60) l.push([e.id + "-levo", `Iz stuba ${e.oz}`, SLICICE.levo, "levo, duž zida"]); if (M.rz(w).W0 - b.x2 > 60) l.push([e.id + "-desno", `Iz stuba ${e.oz}`, SLICICE.desno, "desno, duž zida"]); }
        return [...naslov("Odakle polazi zidić?", "Dodirnite sliku. Pogled je odozgo, žuto je zidić."), izbor(l, null, v => { const [id, m] = v.split("-"); trag.pop(); if (m === "zid") dodajEl("zidic", w, { y: 600 }); else { const s = M.nadji(id); dodajEl("zidic", w, { x: M.el(s).cx, y: 600 }, { id: +id, smer: m }); } }), odIzbora(w)];
    }
    const redMere = x => { const s = M.stanje(x); return h("button", { class: "merac-stavka " + s, onclick: () => { povratak = sad; idi("m:" + x.p); } }, h("i", {}), h("span", {}, x.e ? kratko(x) : imeMere(x)), h("b", {}, x.k.m.length || x.k.drag ? mmT(pv(x, M.val(x))) : s === "z" ? "≈ " + mmT(pv(x, M.val(x))) : x.d.opc ? "dodaj" : "izmeri")); };
    const izaberi = (ime, v, l, f) => izborRed(ime, l, v, x => { f(String(x)); cuvaj(); crtaj(); });
    const tekst = (ime, v, f, tip = "text", kl = "") => h("label", { class: "merac-red" }, h("span", {}, ime), h("input", { type: tip, value: v ?? "", class: kl, onchange: ev => { f(ev.target.value); cuvaj(); } }));
    const stiklir = (ime, v, f) => prekidac(ime, v, da => { f(da); cuvaj(); crtaj(); });
    const broj = v => { v = parseFloat(String(v).replace(",", ".")); return isFinite(v) && v >= 0 ? v : 0; };
    function ekranElementa(id) {
        const e = M.nadji(id); if (!e) return ekran(sad = "pregled"); const t = M.T[e.tip], K = M.koteEl(e), P = p => M.km(p);
        const men = f => { izmeni(() => f(M.nadji(e.id))); };
        return [...naslov(`${e.oz} ${M.nazEl(e)}, zid ${e.zid}`, "Dodirnite meru koju menjate."), zidSlika(e.zid), h("div", { class: "merac-lista" }, ...K.map(x => redMere(P(x.p)))),
            h("details", { class: "merac-jos" }, h("summary", {}, "Još o ovome"),
                e.tip === "drugo" ? tekst("Šta je to", e.naziv, v => men(q => { q.naziv = v; })) : null, stiklir("Nova, tek treba da se postavi", e.stanje === "novo", v => men(q => { q.stanje = v ? "novo" : "postojece"; })),
                e.par || M.bocno(e) ? null : izaberi("Merim od", e.od, [["levi", "levog ugla"], ["desni", "desnog ugla"]], v => naStranu(e, v)),
                e.par ? null : izaberi("Visine merim od", e.gore ? "g" : "d", [["d", "poda"], ["g", "plafona"]], v => naPlafon(e, v === "g")),
                t.vrsta === "ivice" ? izaberi("Način merenja", e.mod, [["ivice", "jedna ivica, veličina je poznata"], ["obe", "sve ivice"], ["sred", "sredina"]], v => izmeni(() => M.prebaci(M.nadji(e.id), () => { M.nadji(e.id).mod = v; const q = M.nadji(e.id); if (q.gore) q.gV = [visZida(q.zid), M.jedna(q) ? q.h : 0]; }))) : null,
                t.vrsta === "sred" || t.vrsta === "ivice" && e.mod !== "obe" ? [tekst("Širina, mm", e.w, v => men(q => { q.w = broj(v) || 10; }), "number"), tekst("Visina, mm", e.h, v => men(q => { q.h = broj(v) || 10; }), "number")] : [],
                M.postT(e.zid, e.od === "desni" ? "R" : "L") ? izaberi("Laser dodiruje bočno", e.ref, [["auto", "samo proceni"], ["plocica", "pločicu"], ["zid", "goli zid"]], v => men(q => { q.ref = v; })) : null,
                izaberi("Šta sme preko", e.zona, M.ZON, v => men(q => { q.zona = v; })), tekst("Napomena", e.napomena, v => men(q => { q.napomena = v; })),
                e.tip === "stub" ? dugme("＋ Zidić iz ovog stuba", () => idi("zi:" + e.zid)) : null),
            dno(dugme("✓ Gotovo", () => { trag.pop(); idi("el:" + e.zid, true); }, "glavno rasiri"), h("div", { class: "merac-mali" }, dugme(`🗑 Obriši ${e.oz}`, () => { if (!confirm(`Obrisati ${e.oz} ${M.nazEl(e)}?`)) return; const g = M.brisiEl(e.id); if (g) { poruka(g); return; } cuvaj(); idi("el:" + e.zid, true); }, "tiho opasno")))].flat();
    }
    function detaljiZida(w) {
        const S = M.S(), z = S.zidovi[w], K = M.red().filter(x => (x.w === w || /^ug\./.test(x.p) && x.p.slice(3).includes(w)) && !x.e && !plocna(x)), men = f => izmeni(() => f(M.S().zidovi[w]));
        return [...naslov((M.dz(w) && M.dz(w).niz ? "Zidić " : "Zid ") + w, "Dodirnite meru koju menjate."), zidSlika(w, e => idi("e:" + e.id)), h("div", { class: "merac-lista" }, ...K.map(redMere)),
            h("details", { class: "merac-jos" }, h("summary", {}, "Krajevi zida i napomena"),
                ["L", "R"].flatMap(s => { if (M.sused(w, s)) return M.postT(w, s) ? [izaberi(`Širina ${s === "L" ? "levo" : "desno"} merena do`, z["do" + s], [["plocica", "pločice"], ["zid", "golog zida"]], v => men(q => { q["do" + s] = v; }))] : []; return bez(izaberi(s === "L" ? "Levi kraj" : "Desni kraj", M.krajZ(w, s), [["zid", "do zida"], ["slobodan", "slobodan"]], v => izmeni(() => M.postaviKraj(w, s, v))), M.postT(w, s) ? izaberi(`Širina ${s === "L" ? "levo" : "desno"} merena do`, z["do" + s], [["plocica", "pločice"], ["zid", "golog zida"]], v => men(q => { q["do" + s] = v; })) : null); }),
                tekst("Napomena za zid", z.napomena, v => men(q => { q.napomena = v; }))),
            dno(dugme("✓ Gotovo", () => { trag.length = 0; idi("pregled", true); }, "glavno rasiri"), h("div", { class: "merac-mali" }, dugme("＋ Prozor, struja, voda…", () => idi("el:" + w), "tiho"), ...stavkeSpoja(w), M.lz().length > 1 ? dugme(`🗑 Obriši zid ${w}`, () => obrisiZid(w), "tiho opasno") : null))];
    }

    // ---------- plan: ostali zidovi i prostorije ----------
    // desni klik na zid (na telefonu dug dodir): kratka strana i sused postaju jedan pun zid
    const skloniMeni = () => document.querySelectorAll(".merac-meni").forEach(x => x.remove());
    const moguca = w => ["L", "R"].map(s => [s, M.sused(w, s)]).filter(([, n]) => n && !M.spojSa(n) && teloZida(M.plan(), w, n));
    const spojeno = w => M.lz().filter(k => M.spojSa(k) && (k === w || M.spojSa(k) === w));
    const spoji = (w, n) => { skloniMeni(); const q = teloZida(M.plan(), w, n); M.spojiSa(q.k, q.k === w ? n : w); M.S().zavrseno = false; cuvaj(); poruka(`✓ Zid ${q.d} je sada pun zid, debljine ${mmT(Math.round(q.t))} mm.`); crtaj(); };
    const stavkeSpoja = w => { const sp = spojeno(w), mm = n => mmT(Math.round(M.rz(n).Wm ?? M.rz(n).W0)); return sp.length ? sp.map(k => dugme(`Razdvoji zidove ${k} i ${M.spojSa(k)}`, () => { skloniMeni(); M.spojiSa(k, null); M.S().zavrseno = false; cuvaj(); crtaj(); }, "tiho")) : moguca(w).map(([s, n]) => dugme(`Spoji sa zidom ${s === "L" ? "levo" : "desno"} (${n}, ${mm(n)} mm)`, () => spoji(w, n), "tiho")); };
    function obrisiZid(w) {
        skloniMeni(); if (!confirm(`Obrisati zid ${w} i sve na njemu?`)) return;
        const usred = !!(M.sused(w, "L") && M.sused(w, "R")), g = M.obrisiZid(w); if (g) { poruka(naVi(g)); return; }
        np = null; pitajZat = false; povratak = null; M.S().zavrseno = false; delete tok().plan; cuvaj(); trag.length = 0; poruka(usred ? `Zid ${w} je obrisan. Tu je sada otvoreno, a na oba kraja je žuti ＋.` : `Zid ${w} je obrisan.`); if (sad === "trid" && !usred) crtaj(); else idi("plan", true);
    }
    // uglovi uz zid koji mogu da se izmere (unutrašnji); računa se iz 1 m + 1 m + razmak
    const mozeUgao = u => { const x = M.km("ug." + u), d = M.dz(u[1]); return !!x && !(d && d.zat) && M.ugaoTip(u[0], u[1]) > 0; }, uglovi = w => [["L", M.sused(w, "L")], ["R", M.sused(w, "R")]].filter(q => q[1]).map(([s, n]) => s === "L" ? n + w : w + n).filter(mozeUgao);
    function meniZida(w, x, y, boc) {
        skloniMeni(); const st = boc ? [] : stavkeSpoja(w), l = boc ? h("div", { class: "merac-meni", role: "menu" }, h("b", {}, `Zidić ${boc === "L" ? "levo" : "desno"}, 600 mm`), dugme("🗑 Obriši zidić", () => { skloniMeni(); izmeni(() => M.postaviKraj(w, boc, "slobodan")); poruka("Zidić je obrisan."); crtaj(); }, "tiho opasno")) : h("div", { class: "merac-meni", role: "menu" }, h("b", {}, `Zid ${w}`), dugme("✎ Izmeni mere", () => { skloniMeni(); idi("z:" + w); }), ...uglovi(w).map(u => dugme(`📐 Izmeri ugao ${u[0]}–${u[1]}`, () => { skloniMeni(); povratak = sad; idi("m:ug." + u); })), ...(st.length ? st : [h("p", {}, "Za spajanje: kratka strana zida (do 1000 mm) i zid do nje, pod uglom.")]), ...(M.red().some(x => x.w === w && /\.(sirina|visina)$/.test(x.p) && M.zidna(x) && !x.d.opc && !M.gotova(x)) ? [] : [dugme("＋ Prozor, vrata, struja, voda…", () => { skloniMeni(); povratak = sad; idi("el:" + w); })]), ...(prostorGotov() ? [dugme(M.S().zidovi[w].pl.on ? "🧱 Izmeni pločice" : "🧱 Dodaj pločice", () => { skloniMeni(); povratak = sad; idi("pl:" + w); })] : []), dugme(`🗑 Obriši zid ${w}`, () => obrisiZid(w), "tiho opasno"));
        telo.append(l); const r = l.getBoundingClientRect(); l.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + "px"; l.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + "px";
        setTimeout(() => document.addEventListener("pointerdown", function van(ev) { if (l.contains(ev.target)) return; l.remove(); document.removeEventListener("pointerdown", van); }), 0);
    }
    function saMenijem(d) {
        const na = (x, y) => { const z = document.elementsFromPoint(x, y).map(e => e.closest && e.closest("[data-zid],[data-boc]")).find(q => q && d.contains(q)); if (z && z.dataset.boc) { const [bw, bs] = z.dataset.boc.split(":"); meniZida(bw, x, y, bs); } else if (z) meniZida(z.dataset.zid, x, y); return !!z; }; let t = null, dug = false;
        d.addEventListener("contextmenu", ev => { ev.preventDefault(); if (!dug) na(ev.clientX, ev.clientY); });
        d.addEventListener("pointerdown", ev => { dug = false; if (ev.pointerType === "mouse") return; const [x, y] = [ev.clientX, ev.clientY]; t = setTimeout(() => { dug = na(x, y); }, 550); d.onpointermove = q => { if (Math.hypot(q.clientX - x, q.clientY - y) > 8) clearTimeout(t); }; });
        for (const v of ["pointerup", "pointercancel"]) d.addEventListener(v, () => clearTimeout(t));
        d.addEventListener("click", ev => { if (dug) { dug = false; ev.stopImmediatePropagation(); } }, true); d.dugDodir = () => dug; return d;
    }
    // kako se zove mesto na koje pokazuje plus (28.12.)
    const imePlusa = q => { const s = q && (q.el ? q.iv : q.s) === "L"; if (!q) return ""; if (q.el) { const e = M.S().elementi.find(k => k.id === q.el) || {}; return `${s ? "leva" : "desna"} ivica ${e.oznaka || (e.tip === "prozor" ? "prozora" : "vrata")} na zidu ${q.w}`; } return q.n ? `ugao zidova ${q.w} i ${q.n}` : `${s ? "levi" : "desni"} kraj zida ${q.w}`; };
    // plus na istom mestu gde već stoji drugi zid se ne ponavlja
    const mestoQ = q => ({ w: q.w, s: q.s, n: q.n, el: q.el, iv: q.iv }), istoMesto = (a, b) => !["w", "s", "n", "el", "iv"].some(k => a[k] !== b[k]);
    const plusevi = () => M.brzo ? M.brzo(sviPlusevi) : sviPlusevi(), sviPlusevi = () => { const pl = M.plan(), T = q => { const p = pl[q.n || q.w]; return q.n || q.s === "L" ? p.O : [p.O[0] + p.u[0] * p.r.W0, p.O[1] + p.u[1] * p.r.W0]; }, l = []; for (const q of [...M.slobodni(), ...M.uglovi2().map(([a, n]) => ({ w: a, n }))]) { const t = T(q); if (!l.some(k => Math.hypot(k.t[0] - t[0], k.t[1] - t[1]) < 15)) l.push({ q, t }); }
        if (sad === "plan") for (const e of M.S().elementi) if ((!studio() || np || alat && ALATI[alat].plus || e.zid === izZid) && /^(prozor|vrata|otvorz)$/.test(e.tip) && !e.par && pl[e.zid] && e.pot !== false && M.gotEl(e)) for (const iv of ["L", "R"]) { const q = { w: e.zid, el: e.id, iv }, t = M.mestoP(q, pl); if (!l.some(k => Math.hypot(k.t[0] - t[0], k.t[1] - t[1]) < 60)) l.push({ q, t }); }   // ivice vrata i prozora (28.12.)
        return l.map(k => k.q); };
    // plusevi se spajaju odmah, bez merenja (28.12.)
    function spojiPlus(a, b) { const r = M.spojiOdmah(mestoQ(a), mestoQ(b)); if (r.greska) { poruka(r.greska); return; } const n = r.sada - r.bilo; poruka(r.novi ? `✓ Spojeno. Između je zid ${r.zid}, ${mmT(r.sada)} mm (izračunato).` : r.mereno ? (Math.abs(n) < 1 ? "✓ Spojeno. Mere se poklapaju." : `✓ Spojeno. Zid ${r.zid} je na planu ${mmT(r.sada)} mm, a izmereno je ${mmT(r.bilo)}. Za kuhinju važi izmereno.${Math.abs(n) > 10 ? " Izmerite ga još jednom." : ""}`) : `✓ Spojeno. Zid ${r.zid} je sada ${mmT(r.sada)} mm${n ? ` (bilo ${mmT(r.bilo)}, ${n > 0 ? "dodato" : "skraćeno"} ${mmT(Math.abs(n))})` : ""}.`); bezZidica(); M.S().zavrseno = false; np = null; alat = null; pitajZat = false; cuvaj(); delete tok().plan; sad = "plan"; crtaj(); }
    // ---------- merenje na računaru (28.12.): alatke levo, tlocrt i 3D jedan do drugog, zidovi desno; prekidač bira jedan, drugi ili oba ----------
    const okna = { d2: [350, 420], d3: [350, 420], crtaj3: null }, PR = "mist_prikaz_merenja", OM = "mist_omer_merenja", studio = () => siroko(), citaj = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }, pisi = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* bez pamćenja */ } };
    let izZid = null, posmatrac = null; const reciVuku = t => { const e = telo.querySelector(".st-poruka"); if (e) { e.textContent = t; e.hidden = !t; } };
    const izaberiZid = w => { izZid = izZid === w && sad === "plan" ? null : w; if (sad === "plan") crtaj(); else { delete tok().plan; idi("plan"); } };
    const ikonaPrikaza = v => `<svg viewBox="0 0 28 18" width="28" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="1" y="1" width="26" height="16" rx="3"/>${v === "oba" ? '<path d="M14 1V17"/><rect x="4.5" y="5.5" width="6" height="7"/><path d="M21 4.5l4 2.2v4.6l-4 2.2-4-2.2V6.700zM17 6.700l4 2.300 4-2.300M21 9v4.500"/>' : v === "2d" ? '<rect x="7" y="4.500" width="14" height="9"/>' : '<path d="M14 3l6.500 3v6L14 15l-6.500-3V6zM7.500 6L14 9l6.500-3M14 9v6"/>'}</svg>`;
    function panelZidova(mx) {
        const pl = M.plan(), S = M.S(), l = M.lz().filter(w => pl[w]); if (izZid && !l.includes(izZid)) izZid = null; const iz = mx ? mx.w : izZid, W = w => Math.round(pl[w].r.Wm ?? pl[w].r.W0), mer = w => S.zidovi[w].sirina.m.length > 0;
        const deo = [];                                                  // spisak zidova je uklonjen (28.12.): zid se bira na crtežu
        if (!iz || mx || np || raz || alat || fali3) return h("div", { class: "st-panel" });
        const w = iz, z = S.zidovi[w], polje = (ime, v, jed, f, o = {}) => { const u = h("input", { type: "text", inputmode: o.tekst ? "text" : "decimal", autocomplete: "off", "aria-label": ime, value: v, ...(o.zak ? { disabled: true } : {}), ...(o.mesto ? { placeholder: o.mesto } : {}) }); if (!o.tekst) samoTraka(u); u.addEventListener("change", () => { if (o.tekst) { f(u.value.trim().slice(0, 24)); return; } const n = izT(u.value); if (n == null || n < o.od || n > o.do) { poruka(`${ime}: upišite broj od ${mmT(o.od)} do ${mmT(o.do)}.`); u.value = v; return; } f(n); }); u.addEventListener("keydown", ev => { if (ev.key === "Enter") u.blur(); }); return h("label", { class: "st-polje" }, h("span", {}, ime), u, h("small", {}, jed)); };
        const upis = (p, n) => { izmeni(() => { M.upisi(p, n + "mm", "ručno", { silom: 1 }); }); M.S().zavrseno = false; cuvaj(); crtaj(); }, ug = [["R", M.sused(w, "R")], ["L", M.sused(w, "L")]].filter(q => q[1]).map(([s, n]) => ({ n, u: s === "R" ? w + n : n + w })).filter(q => mozeUgao(q.u)), jePar = M.dz(w) && M.dz(w).niz, zat = M.dz(w) && M.dz(w).zat;
        const izmeri = !!M.km(`zid.${w}.sirina`), vis = M.km(`zid.${w}.visina`);
        deo.push(h("h3", {}, `Zid ${w}`), polje("Naziv", z.naziv || "", "", v => { izmeni(() => { if (v) M.S().zidovi[w].naziv = v; else delete M.S().zidovi[w].naziv; }); crtaj(); }, { tekst: true, mesto: "npr. zid do terase" }),
            izmeri ? polje("Dužina", mmT(W(w)), "mm", n => upis(`zid.${w}.sirina`, n), { od: 50, do: 20000 }) : null, vis ? polje("Visina", mmT(Math.round(M.val(vis))), "mm", n => upis(`zid.${w}.visina`, n), { od: 100, do: 5000 }) : null,
            jePar ? null : (q => polje(q.par ? `Debljina (zid ${w}–${q.par})` : "Debljina", String(Math.round(q.t) / 10).replace(".", ","), "cm", n => { const g = M.postaviDeb(w, Math.round(n * 10)); if (g.greska) poruka(g.greska); else { M.S().zavrseno = false; cuvaj(); if (g.par) poruka(`✓ Debljina je promenjena, a prostorija iza zida se pomerila.`); } crtaj(); }, { od: 3, do: 100 }))(M.debljina(w)),
            ...ug.map(q => polje(`Ugao sa zidom ${q.n}`, String(Math.round(M.ugaoS(q.u) * 10) / 10).replace(".", ","), "°", n => { const b = M.baza(q.u) || 1000; upis("ug." + q.u, Math.round(2 * b * Math.sin(n * Math.PI / 360) * 10) / 10); }, { od: 20, do: 175 })),
            h("div", { class: "st-dugmad" }, izmeri ? dugme("📡 Izmeri", () => { povratak = "plan"; idi(`m:zid.${w}.sirina`); }, mer(w) ? "" : "glavno") : null, dugme("＋ Na zid", () => { alat = "na"; naAlat(null, w); }), dugme("✎ Sve mere", () => idi("z:" + w)), M.dz(w) ? dugme("🗑", () => { obrisiZid(w); crtaj(); }, "tiho opasno") : null));
        const obr = deo[deo.length - 1].lastElementChild; if (obr && obr.textContent === "🗑") { obr.title = "Obriši zid " + w; obr.setAttribute("aria-label", "Obriši zid " + w); }
        return h("div", { class: "st-panel" }, ...bez(...deo));
    }
    function uStudio(slika) {
        const je3 = slika.classList.contains("merac-3d"), mx = /^m:/.test(sad) ? M.km(sad.slice(2)) : null, trazi2 = sad === "plan" && (np || raz || alat), biran = citaj(PR, "oba"), pr = trazi2 && biran === "3d" ? "oba" : biran, prazan = () => { const e = h("div", {}); e.nacrtaj = e.vratiPogled = () => {}; return e; }, d2 = je3 ? pr === "3d" ? prazan() : planSlika() : slika, d3 = je3 ? slika : pr === "2d" ? prazan() : slika3();   // crta se samo ono što se vidi
        const okno = (d, ime, k) => { const o = h("section", { class: "st-okno st-" + k, "aria-label": ime }, h("small", { class: "st-ime" }, ime), d); return o; }, o2 = okno(d2, "Tlocrt", "d2"), o3 = okno(d3, "3D prikaz: povucite mišem da okrenete", "d3"), pregrada = h("div", { class: "st-pregrada", role: "separator", "aria-label": "Povucite da promenite širinu", title: "Povucite levo ili desno" }), okviri = h("div", { class: "st-okna " + pr }, o2, pregrada, o3); okviri.style.setProperty("--omer", citaj(OM, "0.5"));
        pregrada.addEventListener("pointerdown", ev => { ev.preventDefault(); pregrada.setPointerCapture(ev.pointerId); const R = okviri.getBoundingClientRect(), usp = getComputedStyle(okviri).flexDirection === "column", mv = e => { const k = Math.max(.25, Math.min(.75, usp ? (e.clientY - R.top) / R.height : (e.clientX - R.left) / R.width)); okviri.style.setProperty("--omer", k); pisi(OM, k.toFixed(3)); }; pregrada.addEventListener("pointermove", mv); pregrada.addEventListener("lostpointercapture", () => pregrada.removeEventListener("pointermove", mv), { once: true }); });
        okna.crtaj3 = v => { if (d3.isConnected && pr !== "2d") d3.nacrtaj(v); };
        // crtež popunjava ceo svoj prozor, pa se crta u razmeri prozora
        if (posmatrac) posmatrac.disconnect(); posmatrac = new ResizeObserver(l => { for (const q of l) { const k = q.target === o2 ? "d2" : "d3", { width: a, height: b } = q.contentRect; if (a < 60 || b < 60) continue; const n = a > b * 1.25 ? [Math.round(330 * a / b), 330] : [Math.max(300, Math.min(420, Math.round(a / 1.35))), 0]; if (!n[1]) n[1] = Math.round(n[0] * b / a); if (Math.abs(n[0] - okna[k][0]) < 3 && Math.abs(n[1] - okna[k][1]) < 3) continue; okna[k] = n; (k === "d2" ? d2 : d3).nacrtaj(); } }); posmatrac.observe(o2); posmatrac.observe(o3);
        const birac = h("div", { class: "st-birac", role: "group", "aria-label": "Šta se vidi" }, ...[["2d", "Tlocrt"], ["3d", "3D"], ["oba", "Oba"]].map(([v, t]) => { const b = h("button", { type: "button", class: v === pr ? "aktivan" : "", "aria-pressed": String(v === pr), onclick: () => { pisi(PR, v); if (v === "3d" && sad === "plan") { np = null; raz = null; alat = null; } crtaj(); } }); b.innerHTML = ikonaPrikaza(v); b.append(t); return b; }));
        const korak = (t, ime, moze, f) => { const b = h("button", { type: "button", class: "st-korak", title: ime, "aria-label": ime, ...(moze ? {} : { disabled: true }), onclick: () => { if (!f()) return; np = null; raz = null; alat = null; pitajZat = false; fali3 = null; cuvaj(); crtaj(); } }); b.textContent = t; return b; };
        const vrh = h("div", { class: "st-vrh" }, birac, korak("↶", "Korak nazad", M.imaNazad(), () => M.ponisti()), korak("↷", "Ponovi", M.imaNap(), () => M.vratiNap()), h("span", { class: "st-poruka", "aria-live": "polite", hidden: true }), pr === "2d" ? null : h("button", { type: "button", class: "st-korak siroko", onclick: () => d3.vratiPogled() }, "⟲ Vrati 3D pogled"));
        const traka = alatke(); traka.className = "st-alati"; for (const b of traka.children) { const [ik, ...im] = b.textContent.split(" "); b.replaceChildren(h("i", { "aria-hidden": "true" }, ik), h("span", {}, im.join(" "))); }
        const stari = telo.querySelector(":scope > .merac-alati"); if (stari) stari.remove();
        const desno = h("div", { class: "st-desno" }), sred = h("div", { class: "st-sred" }), pan = panelZidova(mx && mx.w ? mx : null), svi = [...telo.children].filter(c => c !== slika), dn = svi.filter(c => c.classList.contains("merac-dno")); sred.append(...svi.filter(c => !dn.includes(c)), pan); desno.append(sred, ...dn);
        telo.replaceChildren(traka, h("div", { class: "st-crtezi" }, ...bez(vrh, okviri)), desno);
    }
    // alatke pogleda odozgo: prvo alatka, pa dodir na plus ili zid (28.12.)
    let alat = null, odPlana = false, pogled = {};
    function planSlika(w, posle, uzMeru) {
        let vucem = null;
        const plus = plusevi(), izvor = np && np.spoji && !np.cos && sad === "plan" ? plus.findIndex(q => istoMesto(q, np)) : null, naPlanu = sad === "plan", nov = () => { const P = naPlanu && np && izvor == null && !np.cos && pravci(); return P ? { c: P.c, l: np.g == null ? P.l : [{ id: "g", v: okreni2(P.osnova, np.g), ime: Math.abs(np.g) + "°", rucka: true }], osnova: np.g == null ? null : P.osnova, dod: np.g == null && plus.length > 1 ? [{ id: "cosak", ime: "📍 Pronađi ćošak" }, { id: "spoji", ime: "🔗 Spoji pluseve" }] : [] } : null; }, cos = () => naPlanu && np && np.cos ? slikaCoska() : null, cilj = naPlanu && !np && alat && ALATI[alat].plus ? q => alat !== "ugao" || !!q && !!q.n && mozeUgao(q.w + q.n) : null, slika = (k = zum ? zum.uvecanje() : 1) => crtezPlana(M, { zum: k, ...(studio() ? { belo: true, kadar: /^(m|trid|soba|sp|plan)(:|$)/.test(sad) ? okna.d2 : [420, 250], pogled: vucem ? vucem.pogled : null, rucke: !naPlanu && !uzMeru || np || raz || alat ? [] : M.vuciva() } : {}), opis: imePlusa, odabran: naPlanu && np && !np.spoji && !np.cos ? np : null, plus: nov() || cos() || naPlanu && raz ? [] : plus, izabran: w || (studio() && naPlanu && !np && !raz ? izZid : null), novi: uzMeru && w && sad === `m:zid.${w}.sirina` ? w : null, zraci: nov(), izvor, cilj, cosak: cos(), parovi: naPlanu && !np && !raz && !pitajZat && (alat === "razmak" || !alat && !studio()) ? M.naspramni() : [], razmak: naPlanu && raz ? { ...M.razmak3(raz.a, raz.b), i: raz.i, d: raz.d } : null }); let zum = null;
        const kz = M.lz().length + ":" + naPlanu; if (pogled.kz !== kz) pogled = { kz };   // uvećan pogled ostaje i posle izbora mesta, a kad se doda zid vidi se ceo prostor
        const d0 = svg(slika()); zum = zumSlike(d0, { crtaj: slika, pamti: nov() ? null : pogled, vuci: !(naPlanu && np && np.g != null) }); const d = saMenijem(d0); d.classList.add("merac-plan");
        d.nacrtaj = () => { d.innerHTML = slika(); zum.osvezi(); }; let vuce = false, pustio = false;
        // neizmeren zid se povlači za kvadratić na kraju: lepi se za prav ugao, za krajeve drugih zidova i u ravan sa njima (28.12.)
        if (studio()) { const uModel = ev => { const s = d.querySelector("svg"), m = s && s.getScreenCTM(); if (!m || !vucem) return null; const t = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse()), [cx, cy, k, sx, sy] = vucem.mapa; return [(t.x - cx) / k + sx, sy - (t.y - cy) / k]; };
            d.addEventListener("pointerdown", ev => { const g = !ev.button && ev.target.closest("[data-rucka]"); if (!g) return; ev.stopImmediatePropagation(); ev.preventDefault(); const mapa = d.querySelector("svg").dataset.mapa.split(",").map(Number); vucem = { w: g.dataset.rucka, mapa, pogled: { s: mapa[2] / mapa[5], x: mapa[3], y: mapa[4] }, poceo: false }; try { d.setPointerCapture(ev.pointerId); } catch (e) { /* stari pregledač */ } }, true);
            d.addEventListener("pointermove", ev => { if (!vucem) return; ev.stopImmediatePropagation(); const T = uModel(ev); if (!T) return; if (!vucem.poceo) { M.zapamti(); vucem.poceo = true; } const q = M.vuciZid(vucem.w, T, 12 / vucem.mapa[2]); vucem.q = q; d.nacrtaj(); if (okna.crtaj3) okna.crtaj3(); reciVuku(`Zid ${vucem.w}: ≈ ${mmT(q.L)} mm${q.spoj ? ", spojen sa krajem drugog zida" : q.st ? `, ${String(Math.abs(q.st)).replace(".", ",")}° od pravog ugla` : ""}`); }, true);
            for (const v of ["pointerup", "pointercancel"]) d.addEventListener(v, ev => { if (!vucem) return; ev.stopImmediatePropagation(); const bio = vucem.poceo; vucem = null; pustio = true; setTimeout(() => { pustio = false; }, 0); if (bio) { M.S().zavrseno = false; cuvaj(); reciVuku(""); crtaj(); } }, true);
            d.addEventListener("click", ev => { if (pustio) { pustio = false; ev.stopImmediatePropagation(); } }, true); }
        const naUgao = ev => { const s = d.querySelector("svg"), P = pravci(), z = s.querySelector("[data-osa]"), m = s.getScreenCTM(); if (!z || !m) return; const x = (ev.clientX - m.e) / m.a - z.dataset.osa.split(",")[0], y = (ev.clientY - m.f) / m.d - z.dataset.osa.split(",")[1]; if (Math.hypot(x, y) < 6) return; const o = P.osnova, v = [x, -y]; let g = Math.atan2(v[0] * o[1] - v[1] * o[0], v[0] * o[0] + v[1] * o[1]) * 180 / Math.PI; for (const k of [30, 45, 60, 90, 120, 135]) if (Math.abs(Math.abs(g) - k) < 2) g = Math.sign(g) * k; postaviUgao(g, P); d.nacrtaj(); if (posle) posle(); };
        if (naPlanu && np && np.g != null) { d.style.touchAction = "none"; d.addEventListener("pointerdown", ev => { if (ev.button) return; vuce = true; try { d.setPointerCapture(ev.pointerId); } catch (g) { /* stari pregledač */ } naUgao(ev); }); d.addEventListener("pointermove", ev => { if (vuce) naUgao(ev); }); for (const v of ["pointerup", "pointercancel"]) d.addEventListener(v, () => { vuce = false; }); return d; }
        // mišem preko plusa: zasvetli kraj zida na koji pokazuje i piše koji je
        d.addEventListener("pointerover", ev => { const p = ev.pointerType === "mouse" && !ev.buttons && ev.target.closest && ev.target.closest("[data-plus]"); for (const g of d.querySelectorAll(".plus-gde")) g.classList.toggle("vidi", !!p && g.dataset.gde === p.dataset.plus); });
        d.addEventListener("click", ev => { const p = ev.target.closest("[data-plus]"), z = ev.target.closest("[data-zid]"), q = ev.target.closest("[data-zrak]"), st = ev.target.closest("[data-strana]");
            const rz = ev.target.closest("[data-razmak]"); if (rz && !p) { const [a, b] = rz.dataset.razmak.split(":"); pocniRazmak(a, b); return; } if (naPlanu && raz) return;
            if (st) { np.cos = { ...np.cos, str: +st.dataset.strana, bira: false }; crtaj(); return; }
            if (q) { const P = pravci(), id = q.dataset.zrak; if (id === "cosak" || id === "spoji") { np.spoji = id === "cosak" ? "cosak" : true; crtaj(); } else if (id === "ugao") { np.g = P.strana ? P.strana * 45 : np.s === "R" || np.el ? 45 : -45; crtaj(); } else dodat(P.dodaj(id)); }
            else if (p && izvor != null) { if (np.spoji === "cosak") { const b = plus[+p.dataset.plus], r = M.nadjiCosak(np, b, 0, 0, 1); if (r.greska) { poruka(r.greska); return; } np.cos = { b: mestoQ(b), da: 0, db: 0, str: 1, bira: true, i: 1, z: null }; crtaj(); } else spojiPlus(np, plus[+p.dataset.plus]); }
            else if (naPlanu && alat && !np && (p || z)) naAlat(p && plus[+p.dataset.plus], z && z.dataset.zid);
            else if (p) { nizak = false; pitajZat = false; alat = null; np = { ...plus[+p.dataset.plus], g: null }; if (naPlanu) crtaj(); else idi("plan"); } else if (z && !(naPlanu && np)) { if (studio()) izaberiZid(z.dataset.zid); else idi("z:" + z.dataset.zid); } }); return d; }
    // 3D prikaz: okreće se prstom ili mišem, dodirom se bira zid
    const NAGIB3 = .56; let ugao3 = null, nagib3 = NAGIB3;
    function ekran3D() {
        const d = slika3();
        return [...naslov("Šta je na zidovima?", studio() ? "Kliknite zid, na tlocrtu ili u 3D, pa izaberite šta ide na njega." : "Kliknite zid, pa izaberite šta ide na njega. Za okretanje kliknite na crtež, držite i pomerajte. Točkićem miša približavate."), d,
            dno(dugme("✓ Sve je na zidovima ›", () => { oznaci("trid"); dalje(); }, "glavno rasiri"), h("div", { class: "merac-mali" }, dugme("＋ Još zidova", () => { delete tok().plan; idi("plan"); }, "tiho"), dugme("＋ Prostorija kroz vrata", () => idi("soba"), "tiho")))];
    }
    // 3D prikaz: u studiju se okreće levo-desno i gore-dole, a mera koja se uzima se vidi i ovde
    function slika3() {
        if (ugao3 == null) ugao3 = najboljiUgao(M); const mx = /^m:/.test(sad) ? M.km(sad.slice(2)) : null, op = v => studio() ? { belo: true, kadar: okna.d3, nagib: nagib3, izabran: mx ? mx.w : sad === "plan" && !np && !raz ? izZid : null, mera: mx && mx.w && M.plan()[mx.w] ? mera3(M, mx, v) : null } : {}, crt = v => crtez3D(M, zapis(), ugao3, op(v)); let vr = null;
        const d0 = svg(crt()), zum = zumSlike(d0), d = saMenijem(d0); d.classList.add("merac-3d"); d.addEventListener("touchend", () => { vuci = null; }); let vuci = null, pomerio = false;
        const okreni = a => { ugao3 = a; d.innerHTML = crt(vr); zum.osvezi(); }; d.nacrtaj = v => { if (v !== undefined) vr = v; okreni(ugao3); }; d.vratiPogled = () => { nagib3 = NAGIB3; okreni(najboljiUgao(M)); zum.vrati(); };
        d.addEventListener("pointerdown", ev => { if (ev.button) return; vuci = [ev.clientX, ugao3, ev.clientY, nagib3]; pomerio = false; try { d.setPointerCapture(ev.pointerId); } catch (g) { /* stari pregledač */ } }); d.addEventListener("pointermove", ev => { if (!vuci) return; const x = ev.clientX - vuci[0], y = studio() ? ev.clientY - vuci[2] : 0; if (Math.abs(x) + Math.abs(y) > 6) pomerio = true; if (pomerio && studio()) nagib3 = Math.max(.12, Math.min(1.5, vuci[3] + y * .007)); if (pomerio) okreni(vuci[1] - x * .009); });
        d.addEventListener("pointerup", ev => { if (!vuci) return; vuci = null; if (pomerio || d.dugDodir()) return; const z = document.elementsFromPoint(ev.clientX, ev.clientY).map(e => e.closest && e.closest("[data-zid]")).find(Boolean); if (z) { if (studio() && sad !== "trid") izaberiZid(z.dataset.zid); else idi("el:" + z.dataset.zid); } }); d.addEventListener("pointercancel", () => { vuci = null; }); return d;
    }
    // novi zid (25.12.): iz plusa na crtežu izlaze linije sa pravcima; sve se bira na crtežu, a uputstvo je ispod njega
    let nizak = false, np = null, pitajZat = false, raz = null;             // raz = { a, b, i, d } razmak dva zida u tri tačke
    const pocniRazmak = (a, b) => { const q = M.naspramni().find(k => k.a === a && k.b === b); alat = null; np = null; raz = { a, b, i: 0, d: q && q.d ? [...q.d] : [null, null, null] }; crtaj(); };
                           // np = { w, s } kraj zida ili { w, n } ugao; np.g = skretanje u stepenima (+ desno, − levo), null = još se bira pravac
    const poslezida = w => { nizak = false; np = null; pitajZat = false; cuvaj(); delete tok()["el" + w]; delete tok().plan; delete tok().trid; idi(sledeciZid(w)); };
    const sledeciZid = w => { const x = mere().find(q => (q.w === w) && M.zidna(q) && !M.gotova(q)); return x ? "m:" + x.p : sledeci(""); };
    const okreni2 = (v, g) => { const r = g * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [v[0] * c + v[1] * s, -v[0] * s + v[1] * c]; };   // u smeru kazaljke, gledano odozgo
    function pravci() {
        const pl = M.plan(), p = pl[np.w]; if (!p) return null;
        if (np.n) { const sm = M.smerovi(np.w, np.n, pl), c = pl[np.n].O, u = p.u, desno = v => v[0] * u[1] - v[1] * u[0], t = M.ugaoTip(np.w, np.n), ima = k => !M.zauzet(c, sm[k], pl) && !M.S().sobe.some(q => q.gr && q.gr.w === np.w && q.gr.n === np.n && q.gr.k === k);
            return { c, osnova: u, strana: t > 0 ? -1 : 1, naj: 85, naj0: 5, l: [...Object.keys(sm).filter(ima).map(k => ({ id: k, v: sm[k], ime: Math.abs(desno(sm[k])) < .3 ? "Pravo" : desno(sm[k]) > 0 ? "Desno" : "Levo" })), ...(t ? [{ id: "ugao", v: okreni2(u, (t > 0 ? -1 : 1) * 45), ime: "Pod uglom" }] : [])], dodaj: k => M.dodajGr(np.w, np.n, k, null, nizak), dodajU: g => M.dodajGr(np.w, np.n, "u", Math.abs(g), nizak) }; }
        if (np.el) { const v = p.n; return { c: M.mestoP(np, pl), osnova: v, strana: 0, naj: 80, naj0: 3, l: [{ id: "P", v, ime: "Pravo" }, { id: "ugao", v: okreni2(v, 45), ime: "Pod uglom" }], dodaj: () => M.dodajOd(mestoQ(np), v, nizak), dodajU: g => M.dodajOd(mestoQ(np), okreni2(v, g), nizak) }; }
        const R = np.s === "R", c = R ? [p.O[0] + p.u[0] * p.r.W0, p.O[1] + p.u[1] * p.r.W0] : p.O, out = R ? p.u : [-p.u[0], -p.u[1]], ka = R ? 1 : -1, dod = (v, op = {}) => M.dodajZid(np.w, np.s, v, { niz: nizak, ...op });
        return { c, osnova: out, strana: 0, naj: 170, naj0: 3, l: [{ id: "L", v: okreni2(out, -90), ime: "Levo" }, { id: "P", v: out, ime: "Pravo" }, { id: "D", v: okreni2(out, 90), ime: "Desno" }, { id: "ugao", v: okreni2(out, 45 * ka), ime: "Pod uglom" }],
            dodaj: k => dod(k === "P" ? "180" : (k === "D" ? 1 : -1) === ka ? "90" : "270"), dodajU: g => { const uz = (g > 0 ? 1 : -1) === ka; return dod("kosi", { smer: uz ? "ka" : "od", st: uz ? 180 - Math.abs(g) : 180 + Math.abs(g) }); }, neznam: () => dod("kosi", { smer: "ka", st: null }) };
    }
    const bezZidica = () => { if (tok().zidici === 1) { M.S().kraj = { L: "slobodan", R: "slobodan" }; delete M.S().bez600; delete tok().zidici; cuvaj(); } }, dodat = id => { if (id) { bezZidica(); poslezida(id); } };   // više zidova: automatski zidići se sklanjaju
    // koliko zid skreće: strelice, broj ili povlačenje na crtežu
    function postaviUgao(g, P) { g = Math.round(g); if (P.strana) g = P.strana * Math.max(P.naj0, Math.min(P.naj, g * P.strana)); else { if (Math.abs(g) < P.naj0) g = g >= np.g ? P.naj0 : -P.naj0; g = Math.max(-P.naj, Math.min(P.naj, g)); } np.g = g; }
    const ALATI = {
        razmak: { t: "↔ Razmak dva zida", o: "Dodirnite belu oznaku ↔ između dva zida. Meri se na početku, na sredini i na kraju, pa se zna da li su zidovi paralelni." },
        ugao: { t: "📐 Izmeri ugao", o: "Dodirnite žuti ＋ na uglu koji merite.", plus: 1 },
        mere: { t: "✎ Izmeni mere", o: "Dodirnite zid čije mere menjate." }, na: { t: "＋ Prozor, vrata, voda…", o: "Dodirnite zid na kome to stoji." }, plocice: { t: "🧱 Pločice", o: "Dodirnite zid na kome su pločice." }, brisi: { t: "🗑 Obriši zid", o: "Dodirnite zid koji brišete." } };
    function naAlat(q, w) {
        const a = alat; if (ALATI[a].plus) { if (!q) { poruka("Dodirnite žuti ＋."); return; } if (!q.n || !mozeUgao(q.w + q.n)) { poruka("Dodirnite ＋ na uglu između dva zida."); return; } alat = null; povratak = "plan"; idi("m:ug." + q.w + q.n); return; }
        if (!w) { poruka("Dodirnite zid."); return; }
        if (a === "razmak") { const l = M.naspramni().filter(q => q.a === w || q.b === w); if (l.length === 1) pocniRazmak(l[0].a, l[0].b); else poruka(l.length ? "Dodirnite belu oznaku ↔ između dva zida." : `Naspram zida ${w} nema drugog zida.`); return; } alat = null;
        if (a === "brisi") { obrisiZid(w); crtaj(); return; } if (a === "mere") { povratak = null; idi("z:" + w); return; }
        const f = M.red().find(x => x.w === w && /\.(sirina|visina)$/.test(x.p) && M.zidna(x) && !x.d.opc && !M.gotova(x)); if (f) { poruka(`Prvo izmerite zid ${w}.`); idi("m:" + f.p); return; } povratak = "plan"; idi((a === "na" ? "el:" : "pl:") + w);
    }
    const alatke = () => { const ide = k => { raz = null; if (sad !== "plan") { delete tok().plan; tok().vise = 1; alat = k; np = null; idi("plan"); return; } alat = alat === k ? null : k; np = null; pitajZat = false; crtaj(); }, van = (t, id) => dugme(t, () => { alat = null; idi(id); });
        return h("div", { class: "merac-alati" }, ...Object.entries(ALATI).filter(([k]) => k !== "razmak" || M.naspramni().length).map(([k, a]) => { const b = dugme(a.t, () => ide(k), sad === "plan" && alat === k ? "aktivan" : ""); b.setAttribute("aria-pressed", String(sad === "plan" && alat === k)); return b; }), ...(otvorene().length ? [dugme("⬛ Zatvori prostoriju", () => zatvoriSobu(otvorene()[0][0]))] : []), van("🚪 Prostorija kroz vrata", "soba"), van("🛗 Prolaz do kuhinje", "prolaz"), van("⚙ Podešavanja", "podes")); };
    // ---------- ćošak iz dva ugla ----------
    // kad se meri od ivice vrata ili prozora, zid do ćoška obično ide od slobodnog kraja tog zida
    const krajeviCoska = b => { const pl = M.plan(), l = [np, b].filter(q => q.el).map(q => q.w); return M.slobodni().filter(q => l.includes(q.w)).map(q => ({ id: q.s + ":" + q.w, t: M.mestoP(q, pl), ime: `od ${q.s === "L" ? "levog" : "desnog"} kraja zida ${q.w}` })); };
    const slikaCoska = () => { const c = np.cos; if (c.bira) { const l = [1, -1].map(str => ({ str, r: M.nadjiCosak(np, c.b, 0, 0, str) })); return { A: l[0].r.A, B: l[0].r.B, strane: l.map(q => ({ str: q.str, P: q.r.P })) }; } const r = M.nadjiCosak(np, c.b, c.da, c.db, c.str); return { ...r, da: c.da, db: c.db, i: c.i, z: c.z, gotov: !c.i && !!r.P, E: (krajeviCoska(c.b).find(k => k.id === c.z) || {}).t }; };
    function ekranCoska(odustani) {
        const c = np.cos, r = M.nadjiCosak(np, c.b, c.da, c.db, c.str), plan = planSlika();
        if (c.bira) return [plan, h("div", { class: "merac-glava" }, h("h2", {}, "Na kojoj strani je ćošak?")), sadaKarta(h("p", { class: "merac-opis" }, "Dodirnite strelicu ka strani na kojoj je ćošak koji tražite. Posle toga merite.")), h("p", { class: "sitno" }, `Mesto 1: ${imePlusa(np)}. Mesto 2: ${imePlusa(c.b)}.`), dno(h("div", { class: "merac-mali" }, odustani))];
        if (c.i) {
            const u = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", class: "merac-aktivno", placeholder: "mera", "aria-label": `Od mesta ${c.i} do ćoška, mm`, value: c.i === 1 ? c.da ? mmT(c.da) : "" : c.db ? mmT(c.db) : "" }); samoTraka(u);
            const uzmi = v => { if (!(v >= 100 && v <= 30000)) { poruka("Upišite meru od 100 do 30.000 mm."); u.focus(); return; } const n = { ...c, [c.i === 1 ? "da" : "db"]: v }; if (n.da && n.db) { const q = M.nadjiCosak(np, c.b, n.da, n.db, c.str); if (q.greska) { poruka(`Ove dve mere ne mogu da se sastave: mesta 1 i 2 su na ${mmT(q.c)} mm. Proverite mere.`); u.select(); return; } n.i = 0; if (!n.z) { const p1 = !np.n && !np.el && Math.abs(q.ua - 90) < 4, p2 = !c.b.n && !c.b.el && Math.abs(q.ub - 90) < 4, kk = krajeviCoska(c.b); n.z = p1 && !p2 ? "1" : p2 && !p1 ? "2" : np.el && c.b.el && kk.length ? kk.map(k => ({ k, d: Math.hypot(k.t[0] - q.P[0], k.t[1] - q.P[1]) })).sort((a, b) => a.d - b.d)[0].k.id : np.el && !c.b.el ? "2" : c.b.el && !np.el ? "1" : "oba"; } } else n.i = n.da ? 2 : 1; np.cos = n; crtaj(); };
            const ok = () => { const v = izT(u.value); if (v == null) { poruka("Upišite meru."); u.focus(); return; } uzmi(M.POD().jed === "cm" ? v * 10 : v); }; u.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); ok(); } });
            ekranMere.laser = mm => { poruka(`📡 ${mmT(mm)} mm`); uzmi(mm); }; setTimeout(() => { if (u.isConnected && !(o.laser.povezan() && matchMedia("(pointer: coarse)").matches)) u.focus(); }, 0);
            return [plan, h("div", { class: "merac-glava" }, h("h2", {}, `Pronađi ćošak: mera ${c.i} od 2`)), sadaKarta(h("p", { class: "merac-opis" }, "Stanite na ", h("b", {}, `mesto ${c.i}`), " (žuti broj) i izmerite pravo do ", h("b", {}, "crvenog ćoška"), c.i === 2 ? ". Mora da bude isti ćošak kao malopre." : " koji tražite.")), h("p", { class: "merac-zasto" }, "💡 Mesto ćoška na crtežu je okvirno dok ne unesete obe mere."),
                dno(h("div", { class: "merac-unos" }, h("label", {}, u, h("span", {}, "mm")), dugme("✓ Dalje", ok, "glavno")), h("div", { class: "merac-mali" }, ...bez(o.laser.ima ? o.laser.povezan() ? h("p", { class: "merac-laser" }, "📡 Pritisnite dugme na laseru, mera se sama upiše.") : dugme("📡 Poveži laser", async () => { try { await o.laser.ukljuci(); } catch (g) { if (g.name !== "NotFoundError") poruka("Laser: " + g.message); } crtaj(); }, "tiho") : null, c.i === 2 ? dugme("‹ Mera 1", () => { np.cos = { ...c, i: 1 }; crtaj(); }, "tiho") : null, odustani)))];
        }
        const promeni = q => { np.cos = { ...c, ...q }; crtaj(); };
        return [plan, h("div", { class: "merac-glava" }, h("h2", {}, "✓ Ćošak je nađen")), sadaKarta(h("p", { class: "merac-opis" }, "Izaberite koji zid ide do tog ćoška. Na crtežu je žut.")), izborRed("Zid ide", [...krajeviCoska(c.b).map(k => [k.id, k.ime]), ["oba", "od oba mesta"], ["1", "samo od mesta 1"], ["2", "samo od mesta 2"]], c.z, v => promeni({ z: v }), { k: "zidCoska" }),
            h("div", { class: "merac-lista" }, h("button", { class: "merac-stavka", onclick: () => promeni({ i: 1 }) }, h("span", {}, "Od mesta 1"), h("b", {}, mmT(c.da) + " ✎")), h("button", { class: "merac-stavka", onclick: () => promeni({ i: 2 }) }, h("span", {}, "Od mesta 2"), h("b", {}, mmT(c.db) + " ✎"))),
            dugme("⇄ Ćošak je sa druge strane", () => promeni({ str: -c.str }), "tiho"),
            dno(dugme("✓ Dodaj na crtež", () => { const q = M.dodajCosak(mestoQ(np), c.b, c.da, c.db, c.str, c.z); if (q.greska) { poruka(q.greska); return; } M.S().zavrseno = false; poruka(q.l.length > 1 ? `✓ Dodati su zidovi ${q.l.join(" i ")}.` : `✓ Dodat je zid ${q.l[0]}.`); trag.push("plan"); dodat(q.l[0]); }, "glavno rasiri"), h("div", { class: "merac-mali" }, odustani))];
    }
    // ---------- razmak dva zida: početak, sredina, kraj ----------
    const MESTO3 = ["na početku", "na sredini", "na kraju"];
    function ekranRazmaka() {
        const c = raz, r = M.razmak3(c.a, c.b), plan = planSlika(), odustani = dugme("Odustani", () => { raz = null; crtaj(); }, "tiho"), idiNa = i => { raz = { ...c, i }; crtaj(); };
        if (c.i < 3) {
            const u = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", class: "merac-aktivno", placeholder: "mera", "aria-label": `Razmak zidova ${c.a} i ${c.b} ${MESTO3[c.i]}, mm`, value: c.d[c.i] ? mmT(c.d[c.i]) : "" }); samoTraka(u);
            const uzmi = v => { if (!(v >= 200 && v <= 30000)) { poruka("Upišite meru od 200 do 30.000 mm."); u.focus(); return; } const pre = c.d.filter((q, i) => q && i !== c.i); if (pre.length && Math.abs(v - pre[0]) > (r.x[2] - r.x[0]) * .36 + 50) { poruka("Ova mera se previše razlikuje od prethodne. Izmerite ponovo."); u.select(); return; } const d = [...c.d]; d[c.i] = v; const n = d.findIndex(q => !q); raz = { ...c, d, i: n < 0 ? 3 : n }; crtaj(); };
            const ok = () => { const v = izT(u.value); if (v == null) { poruka("Upišite meru."); u.focus(); return; } uzmi(M.POD().jed === "cm" ? v * 10 : v); }; u.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); ok(); } });
            ekranMere.vrsta = "razmak"; ekranMere.laser = mm => { poruka(`📡 ${mmT(mm)} mm`); uzmi(mm); }; setTimeout(() => { if (u.isConnected && !(o.laser.povezan() && matchMedia("(pointer: coarse)").matches)) u.focus(); }, 0);
            return [plan, h("div", { class: "merac-glava" }, h("h2", {}, `Razmak ${c.a}–${c.b}: mera ${c.i + 1} od 3`)), sadaKarta(h("p", { class: "merac-opis" }, "Izmerite pravo od zida ", h("b", {}, c.a), " do zida ", h("b", {}, c.b), ", ", h("b", {}, MESTO3[c.i]), " zida", c.i === 1 ? "." : ` (oko ${Math.round(r.od / 10)} cm od ${c.i ? "kraja" : "početka"}).`)), h("p", { class: "merac-zasto" }, "💡 Na crtežu je to crvena linija. Laser držite pod pravim uglom prema zidu."),
                dno(h("div", { class: "merac-unos" }, h("label", {}, u, h("span", {}, "mm")), dugme("✓ Dalje", ok, "glavno")), birajBroj("razmak"), h("div", { class: "merac-mali" }, ...bez(o.laser.ima ? o.laser.povezan() ? h("p", { class: "merac-laser" }, "📡 Pritisnite dugme na laseru, mera se sama upiše.") : dugme("📡 Poveži laser", async () => { try { await o.laser.ukljuci(); } catch (g) { if (g.name !== "NotFoundError") poruka("Laser: " + g.message); } crtaj(); }, "tiho") : null, c.i ? dugme(`‹ Mera ${c.i}`, () => idiNa(c.i - 1), "tiho") : null, odustani)))];
        }
        const [p, s, k] = c.d, raz2 = Math.round(Math.abs(k - p)), st = Math.abs(Math.atan((k - p) / (r.x[2] - r.x[0])) * 180 / Math.PI), izb = Math.round(s - (p + k) / 2);
        return [plan, h("div", { class: "merac-glava" }, h("h2", {}, raz2 <= 2 ? "✓ Zidovi su paralelni" : "Zidovi nisu paralelni")), sadaKarta(h("p", { class: "merac-opis" }, raz2 <= 2 ? "Razmak je isti na početku i na kraju." : `Na ${k > p ? "kraju je širi" : "kraju je uži"} za ${mmT(raz2)} mm, to je ${String(st.toFixed(1)).replace(".", ",")}°. Zidovi će se tako i postaviti.`)),
            Math.abs(izb) > 5 ? h("p", { class: "merac-zasto" }, `⚠ Na sredini je ${mmT(Math.abs(izb))} mm ${izb < 0 ? "uže: zid je ispupčen" : "šire: zid je udubljen"}. Najmanji razmak je ${mmT(Math.min(p, s, k))} mm.`) : null,
            h("div", { class: "merac-lista" }, ...c.d.map((v, i) => h("button", { class: "merac-stavka", onclick: () => idiNa(i) }, h("span", {}, MESTO3[i][0].toUpperCase() + MESTO3[i].slice(1)), h("b", {}, mmT(v) + " ✎")))),
            dno(dugme("✓ Postavi zidove po merama", () => { const q = M.postaviRazmak(c.a, c.b, c.d); if (q.greska) { poruka(q.greska); return; } raz = null; M.S().zavrseno = false; cuvaj(); poruka(Math.abs(q.razlika) > 10 ? `✓ Ugao je postavljen. Ali razmak na crtežu se razlikuje ${mmT(Math.abs(q.razlika))} mm od izmerenog: proverite dužinu zida između ${c.a} i ${c.b}.` : `✓ Zidovi ${c.a} i ${c.b} su postavljeni po merama.`); crtaj(); }, "glavno rasiri"), h("div", { class: "merac-mali" }, odustani))].filter(Boolean);
    }
    // „Zatvori prostoriju“: odmah, sa merama koje postoje; najviše 3 % po zidu (28.12.)
    let fali3 = null;
    const zatvoriSobu = (w, silom, ipak) => { const q = M.zatvoriOdmah(w, silom, ipak); if (q.greska) { poruka(q.greska); return; } if (q.fali != null) { fali3 = { w, ...q }; alat = null; np = null; raz = null; pitajZat = false; sad = "plan"; crtaj(); return; }
        fali3 = null; pitajZat = false; alat = null; np = null; raz = null; if (q.vec) { poruka("Prostorija je već zatvorena."); crtaj(); return; } bezZidica(); M.S().zavrseno = false; delete tok().plan; cuvaj(); sad = "plan"; crtaj();
        poruka("✓ Prostorija je zatvorena. " + (q.zid ? `Dodat je zid ${q.zid}, ${mmT(q.sada)} mm (izračunato).` : q.izmene.length ? q.izmene.map(z => `Zid ${z.zid} je na planu ${mmT(z.sada)} mm (izmereno ${mmT(z.bilo)})`).join(", ") + "." : q.uglovi ? "Dužine su ostale iste, malo je ispravljen ugao." : "Mere se poklapaju.")); };
    const otvorene = () => M.lz().map(w => M.lanac(w)).filter((l, i, a) => l.length > 2 && !M.zatvoren(l[0]) && a.findIndex(q => q[0] === l[0]) === i);
    function ekranPlana() {
        if (fali3 && (!M.S().zidovi[fali3.w] || np || raz || alat)) fali3 = null;
        if (fali3) { const f = fali3, l = M.lanac(f.w), sum = f.sumnja.length ? f.sumnja : [l[l.length - 1]]; return [planSlika(), h("div", { class: "merac-glava" }, h("h2", {}, f.moze ? "Mere zidova se ne slažu" : "Prostorija ne može da se zatvori")), sadaKarta(h("p", { class: "merac-opis" }, `Razlika je ${mmT(f.fali)} mm, a dozvoljeno je ${f.doz} mm. ${f.sumnja.length ? "Najverovatnije je pogrešna mera zida" : "Proverite mere, prvo zid"} `, h("b", {}, sum.join(" ili ")), ".")),
            dno(h("div", { class: "red dva" }, ...sum.slice(0, 2).map((w, i) => dugme(`↺ Izmeri zid ${w}`, () => { fali3 = null; povratak = "plan"; idi(`m:zid.${w}.sirina`); }, i ? "" : "glavno"))), h("div", { class: "merac-mali" }, ...bez(f.moze ? dugme("Ipak zatvori, samo na crtežu", () => zatvoriSobu(f.w, false, true), "tiho") : null, f.zatvoren || f.fali < 100 ? null : dugme(`Ipak dodaj zid od ${mmT(f.fali)} mm`, () => zatvoriSobu(f.w, true), "tiho"), dugme("Odustani", () => { fali3 = null; crtaj(); }, "tiho"))))]; }
        if (raz && !M.razmak3(raz.a, raz.b)) raz = null; if (raz) return ekranRazmaka();
        const kr = M.krugovi(), P = np && pravci(); if (!P) np = null;
        // samo jedan zid = kuhinja na jednom zidu: levo i desno sami dolaze zidići od 600 mm (jednom; obrisan se ne vraća)
        const gotovo = () => { pitajZat = false; const t = tok(), l = M.lz(), w = l[0]; if (l.length === 1 && !M.S().sobe.length && !t.star && !t.krajevi && !t.zidici) { izmeni(() => { M.S().kraj = { L: "zid", R: "zid" }; M.S().bez600 = true; }); tok().zidici = 1; poruka("Levo i desno su dodati zidići od 600 mm."); } oznaci("plan"); const f = redosled().find(x => x.startsWith("m:zid.") && !gotov(x)); if (f) idi(f); else dalje(); };
        if (!np) { const w0 = M.kz()[0], l = M.lanac(w0), nije = l.length > 2 && !M.zatvoren(w0) && !kr.length;
            return [planSlika(), ...(pitajZat && nije ? naslov("Da zatvorim prostoriju?", `Novi zid ide pravo od kraja zida ${l[l.length - 1]} do početka zida ${l[0]}.`) : alat ? [h("div", { class: "merac-glava" }, h("h2", {}, ALATI[alat].t.replace(/^\S+\s/, ""))), sadaKarta(h("p", { class: "merac-opis" }, ALATI[alat].o))] : naslov("Ima li još zidova?", studio() ? "Kliknite zid da vidite sve njegove mere. Kliknite žutu tačku na kraju zida da dodate nov zid. Ostale alatke su levo." : "Dodirnite žuti ＋ tamo gde se prostor nastavlja. Za ostalo izaberite alatku ispod, ili desni klik (dug dodir) na zid.")), ...kr.map(k => h("div", { class: "merac-pitanje" }, h("p", {}, `Zidovi ${k.l[k.l.length - 1]} i ${k.l[0]} se ne poklapaju, razmak je ${mmT(Math.round(k.zatvoren ? Math.abs(k.gap) : k.gap))} mm.`), h("div", { class: "red dva" }, dugme("Zatvori prostoriju", () => zatvoriSobu(k.l[0]), "glavno"), dugme("Drugačije ›", () => idi("sp:" + k.l[0]))))), pitajZat && nije ? null : alatke(),
                pitajZat && nije ? dno(h("div", { class: "red dva" }, dugme("Zatvori prostoriju", () => zatvoriSobu(w0)), dugme("✓ To je to ›", gotovo, "glavno"))) : dno(dugme("✓ Zidovi su gotovi ›", () => { if (nije) { pitajZat = true; crtaj(); } else gotovo(); }, "glavno rasiri"))]; }
        const vrsta = izborRed("Vrsta zida", [["pun", "pun zid, do plafona"], ["nizak", "parapet"]], nizak ? "nizak" : "pun", v => { nizak = v === "nizak"; crtaj(); }, { k: "vrstaZida" }), odustani = dugme("Odustani", () => { np = null; crtaj(); }, "tiho");
        if (np.cos) return ekranCoska(odustani);
        if (np.spoji) return [planSlika(), h("div", { class: "merac-glava" }, h("h2", {}, `Mesto 1: ${imePlusa(np)}`)), sadaKarta(h("p", { class: "merac-opis" }, np.spoji === "cosak" ? "Dodirnite drugi žuti ＋: drugo mesto sa kog se vidi isti ćošak." : "Dodirnite drugi žuti ＋. Između njih ide prav zid.")), dno(h("div", { class: "merac-mali" }, ...bez(dugme("‹ Pravci", () => { np.spoji = false; crtaj(); }, "tiho"), odustani)))];
        const ug = np.n && mozeUgao(np.w + np.n) ? np.w + np.n : null;
        if (np.g == null) return [planSlika(), h("div", { class: "merac-glava" }, h("h2", {}, `Novi zid: ${imePlusa(np)}`)), sadaKarta(h("p", { class: "merac-opis" }, "Izaberite na crtežu: pravac novog zida, „Pronađi ćošak“ (meri se sa dva mesta) ili „Spoji pluseve“ (prav zid do drugog plusa).")), vrsta, dno(h("div", { class: "merac-mali" }, ...bez(ug ? dugme(`📐 Izmeri ugao ${ug[0]}–${ug[1]}`, () => { np = null; povratak = "plan"; idi("m:ug." + ug); }, "tiho") : null, odustani)))];
        const i = h("input", { type: "number", inputmode: "numeric", min: P.naj0, max: P.naj, value: Math.abs(np.g), "aria-label": "Ugao u stepenima" }), opis = h("span", {}), pisi = () => { opis.textContent = np.g > 0 ? "udesno" : "ulevo"; if (document.activeElement !== i) i.value = Math.abs(np.g); }, d = planSlika(null, pisi), pomeri = k => { postaviUgao(np.g + k, P); pisi(); d.nacrtaj(); };
        i.addEventListener("input", () => { const v = broj(i.value); if (v >= P.naj0 && v <= P.naj) { postaviUgao((np.g < 0 ? -1 : 1) * v, P); d.nacrtaj(); } });
        const dodaj = () => dodat(P.dodajU(np.g)); i.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); dodaj(); } }); pisi();
        const strel = (t, k, ime) => { const b = h("button", { class: "strelica-ugla", "aria-label": ime }, t); let r = null, r2 = null; const stop = () => { clearTimeout(r); clearInterval(r2); }; b.addEventListener("pointerdown", () => { r = setTimeout(() => { r2 = setInterval(() => b.isConnected ? pomeri(k) : stop(), 60); }, 350); }); for (const v of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(v, stop); b.addEventListener("click", () => pomeri(k)); return b; };
        return [d, sadaKarta(h("p", { class: "merac-opis" }, "Upišite ugao, ili pomerajte zid strelicama ili povlačenjem na crtežu. 0° je pravo, 90° je prav ugao.")), h("div", { class: "merac-ugao" }, strel("↺", -1, "Pomeri ulevo"), h("label", {}, i, h("span", {}, "°"), opis), strel("↻", 1, "Pomeri udesno")), vrsta,
            dno(dugme("✓ Dodaj zid", dodaj, "glavno rasiri"), h("div", { class: "merac-mali" }, ...bez(P.neznam ? dugme("Ne znam ugao, izmeriću ga", () => dodat(P.neznam()), "tiho") : null, dugme("‹ Pravci", () => { np.g = null; crtaj(); }, "tiho"), odustani)))];
    }
    function ekranSobe() { const V = M.S().elementi.filter(e => (e.tip === "vrata" || e.tip === "otvorz") && !M.vezan(e.id) && e.pot !== false);
        return [...naslov("Kroz koja vrata se ulazi?", V.length ? "Druga prostorija se nastavlja iza tih vrata." : "Prvo dodajte vrata ili otvor na zid kroz koji se ulazi."), planSlika(), V.length ? izbor(V.map(e => [e.id, `${e.oz} ${M.nazEl(e)}`, ikona(e.tip), "zid " + e.zid]), null, id => { const w = M.novaSoba(id); cuvaj(); poslezida(w); }) : h("div", { class: "merac-cipovi" }, ...M.lz().map(w => dugme(`Zid ${w} ›`, () => idi("el:" + w))))]; }
    function ekranSpoja(w) { const q = M.krugovi().find(k => k.l.includes(w)); if (!q) return ekran(sad = tok().vise ? "plan" : "pregled"); const n1 = q.l[q.l.length - 1], IM = { D: ["Rasporedi razliku", "uglovi ostaju isti"], P: [`Prilagodi samo zid ${n1}`, "ostali se ne menjaju"], U: ["Ispravi nemerene uglove", "dužine ostaju"] }, nazad = () => { cuvaj(); trag.length = 0; idi(!tok().plan && !tok().star ? "plan" : "pregled", true); }, ugl = q.T.map((t, i) => "ug." + q.l[i] + q.l[i + 1]).find(k => M.km(k) && !M.km(k).k.m.length);
        return [...naslov("Zidovi se ne poklapaju", `Razmak je ${mmT(Math.round(q.gap))} mm na ${(q.obim / 1000).toFixed(1).replace(".", ",")} m obima. ` + (q.gap <= 10 ? "To je dozvoljeno, slobodno spojite." : "Prvo proverite mere.")), planSlika(n1), h("div", { class: "merac-lista" }, ...(q.gap > 10 ? (q.sumnja || []).slice(0, 3).map(s => dugme(`Izmeri ponovo zid ${s.w} (trebalo bi oko ${mmT(Math.round(q.L[q.l.indexOf(s.w)] + s.za))})`, () => { povratak = sad; idi(`m:zid.${s.w}.sirina`); })) : []), ugl ? dugme("Izmeri uglove", () => { povratak = sad; idi("m:" + ugl); }) : null, ...q.pred.map(p => dugme(`${IM[p.k][0]}: ${IM[p.k][1]}`, () => { M.spoji(p.k, w); nazad(); }, "glavno")), !q.zatvoren && q.gap >= 40 ? dugme("Tu stvarno postoji kratak zid", () => poslezida(M.zatvori(n1))) : null)]; }

    // ---------- naziv prostorije ----------
    const IMENA = ["Kuhinja", "Dnevni boravak", "Trpezarija", "Spavaća soba", "Dečija soba", "Kupatilo", "WC", "Hodnik", "Predsoblje", "Garderober", "Vešeraj", "Ostava", "Kancelarija", "Terasa"];
    function ekranImena(a) {
        const S = M.S(), id = +a || 0, q = id ? M.soba(id) : null; if (id && !q) return ekran(sad = "pregled"); const dato = !!(S.imena || {})[id], ime = id ? q.ime : S.prostorija;
        const i = h("input", { type: "text", value: dato ? ime : "", placeholder: "npr. Kupatilo", "aria-label": "Naziv prostorije", maxlength: 40, autocomplete: "off" });
        const uzmi = v => { v = v.trim(); if (!v) { poruka("Izaberite ili upišite naziv prostorije."); i.focus(); return; } izmeni(() => { const T = M.S(); T.imena = { ...(T.imena || {}), [id]: 1 }; if (id) M.soba(id).ime = v; else T.prostorija = v; for (const k of T.sobe) if (k.deo === id) k.ime = v; }); dalje(); };
        i.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); uzmi(i.value); } });
        return [...naslov("Koja je ovo prostorija?", "Prostorija je izmerena. Dodirnite naziv ili upišite svoj."), planSlika(id ? q.kor : null), h("div", { class: "merac-cipovi sredina" }, ...IMENA.map(v => dugme(v, () => uzmi(v), dato && v === ime ? "aktivan" : ""))), h("label", { class: "polje" }, "Drugi naziv", i), dno(dugme("✓ Dalje", () => uzmi(i.value), "glavno rasiri"))];
    }
    const nazivi = () => h("div", { class: "merac-cipovi sredina" }, ...sobeZaIme().map(q => dugme(`🏷 ${(M.S().imena || {})[q.id] ? q.ime : "Upišite naziv prostorije"} ✎`, () => { povratak = "pregled"; idi("ime:" + q.id); }, "tiho")));
    // ---------- prolaz do kuhinje ----------
    function ekranProlaza() { const S = M.S();
        return [...naslov("Prolaz do kuhinje", "Nije obavezno. Dodajte redom, od ulaza: da li gotov element može da se unese."), izbor(Object.keys(PROLAZ).map(t => [t, PROLAZ[t], SLICICE[t]]), null, t => { let id; izmeni(() => { const q = M.S(); id = q.sledId++; const k = {}; for (const n in M.PRO[t].k) k[n] = { m: [], ok: false, iz: null, est: 0, drag: false }; q.prolaz.push({ id, tip: t, naziv: "", k }); }); povratak = "prolaz"; const x = M.red().find(q => q.p.startsWith(`pr.${id}.`)); idi("m:" + x.p); }, "tri"),
            ...S.prolaz.map(p => h("section", { class: "karta" }, h("b", {}, PROLAZ[p.tip]), tekst("Opis", p.naziv, v => izmeni(() => { p.naziv = v; })), p.tip === "lift" ? tekst("Nosivost, kg", p.kg, v => izmeni(() => { p.kg = broj(v); }), "number") : null, h("div", { class: "merac-lista" }, ...M.red().filter(x => x.p.startsWith(`pr.${p.id}.`)).map(redMere)), dugme("🗑 Obriši", () => { izmeni(() => { const q = M.S(); q.prolaz = q.prolaz.filter(y => y.id !== p.id); }); crtaj(); }, "tiho opasno"))), dno(dugme("✓ Gotovo", () => { trag.length = 0; idi(odPlana ? "plan" : "pregled", true); }, "glavno rasiri"))]; }
    function ekranPodesavanja() { const P = M.POD(), S = M.S(), pod = f => M.podesi(f), br = (t, k, min = 0) => tekst(t, P[k], v => pod(q => { q[k] = Math.max(min, broj(v)); }), "number");
        return [...naslov("Podešavanja merenja", "Važe za svako merenje na ovom uređaju."), h("section", { class: "karta" }, h("b", {}, "Laser"), izaberi("Laser je podešen da meri od", P.laser.podesen, [["zadnja", "zadnje strane"], ["prednja", "prednje strane"]], v => pod(q => { q.laser.podesen = v; })), izaberi("Uz zid naslanjate", P.laser.naslonjen, [["zadnja", "zadnju stranu"], ["prednja", "prednju stranu"]], v => pod(q => { q.laser.naslonjen = v; })), tekst("Dužina lasera, mm", P.laser.duzina, v => pod(q => { q.laser.duzina = broj(v); }), "number")),
            h("section", { class: "karta" }, h("b", {}, "Unos i provere"), izaberi("Kucam mere u", P.jed, [["mm", "milimetrima"], ["cm", "centimetrima"]], v => pod(q => { q.jed = v; })), br("Upozori kad se mere razlikuju više od, mm", "tol"), stiklir("Ravna kuhinja: meri se i širina napred, 600 mm od zida", P.s600, v => pod(q => { q.s600 = v; })), stiklir("Visina svakog zida posebno", !!P.visSve, v => pod(q => { q.visSve = v; })), stiklir("Visina pločica posebno levo i desno", P.dvaP, v => pod(q => { q.dvaP = v; })), br("Debljina pločica sa lepkom, mm", "deb", 1), br("Zazor oko svakog objekta, mm", "zazor")),
            h("section", { class: "karta" }, h("b", {}, "Ovo merenje"), o.motorHtml ? tekst("Kupac", S.klijent, v => izmeni(() => { M.S().klijent = v; })) : null, tekst("Prostorija", S.prostorija, v => izmeni(() => { M.S().prostorija = v; M.S().imena = { ...(M.S().imena || {}), 0: 1 }; })), tekst("Datum", S.datum, v => izmeni(() => { M.S().datum = v; }), "date"), tekst("Budući pod se diže za, mm", S.pod, v => izmeni(() => { M.S().pod = broj(v); }), "number")),
            h("details", { class: "merac-jos" }, h("summary", {}, "Veličine utičnica, prekidača i cevi"), ...P.kat.map((k, i) => h("div", { class: "merac-kat" }, h("select", { "aria-label": "Vrsta", onchange: ev => pod(q => { q.kat[i].tip = ev.target.value; }) }, ...["uticnica", "prekidac", "trofazna", "led", "tv", "aspirator", "ventilacija"].map(t => h("option", { value: t, ...(t === k.tip ? { selected: true } : {}) }, M.T[t].ime))), h("input", { value: k.ime, "aria-label": "Naziv", onchange: ev => pod(q => { q.kat[i].ime = ev.target.value; }) }), ...["w", "h", "viri"].map(f => h("input", { type: "number", value: k[f], title: { w: "Širina", h: "Visina", viri: "Koliko viri" }[f], "aria-label": { w: "Širina", h: "Visina", viri: "Koliko viri" }[f], onchange: ev => pod(q => { q.kat[i][f] = broj(ev.target.value); }) })), h("select", { "aria-label": "Šta sme preko", onchange: ev => pod(q => { q.kat[i].zona = ev.target.value; }) }, ...M.ZON.map(([a, t]) => h("option", { value: a, ...(a === k.zona ? { selected: true } : {}) }, t))), dugme("✕", () => { pod(q => q.kat.splice(i, 1)); crtaj(); }))), dugme("＋ Dodaj veličinu", () => { pod(q => q.kat.push({ tip: "uticnica", ime: "Nova", w: 80, h: 80, viri: 10, zona: "otvor" })); crtaj(); }), dugme("Vrati početne veličine", () => { M.vratiKat(); crtaj(); })),
            dno(dugme("✓ Gotovo", () => { trag.length = 0; idi(odPlana ? "plan" : "pregled", true); }, "glavno rasiri"))]; }

    // ---------- kraj ----------
    function ekranPregleda() {
        const S = M.S(), fali = mere().filter(x => !M.gotova(x) && !plocna(x)), bezMera = M.lz().filter(w => mere().some(x => x.w === w && plocna(x) && !M.gotova(x))), up = M.provere(), kr = M.krugovi();
        const uvoz = h("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: async ev => { try { const q = JSON.parse(await ev.target.files[0].text()), m = q.merenje || q; if (m.format !== "mist-prostor" || !m.zidovi || !m.zidovi.A || !m.zidovi.A.sirina || !Array.isArray(m.elementi)) throw new Error("ovo nije fajl merenja"); if (!confirm("Zameniti merenje koje je sada otvoreno?")) return; M.ucitaj(m, q.slike || {}); tok(); M.S().zavrseno = false; cuvaj(); trag.length = 0; idi("pregled", true); } catch (g) { poruka("Fajl nije učitan: " + g.message); } } });
        return [...naslov(...((!fali.length && o.krajUput && o.krajUput()) || [fali.length ? "Još malo" : "✓ Prostor je izmeren", fali.length ? "Dodirnite meru koja fali." : "Ako treba izmena, kliknite zid na crtežu. Prozor, struja, voda i pločice: desni klik (dug dodir) na zid."])),
            fali.length ? h("div", { class: "merac-lista" }, ...fali.map(redMere)) : null, ...kr.map(k => h("div", { class: "merac-pitanje" }, h("p", {}, `Zidovi ${k.l[k.l.length - 1]} i ${k.l[0]} se ne poklapaju.`), dugme("Reši ›", () => idi("sp:" + k.l[0])))), up.length ? h("div", { class: "merac-pitanje" }, h("b", {}, "⚠ Proverite"), ...up.map(q => h("p", {}, naVi(q.t).replace(" U pogledu odozgo klikni „Uskladi“.", "")))) : null,
            ...bezMera.map(w => h("div", { class: "merac-pitanje" }, h("p", {}, `Pločice na zidu ${w} nisu izmerene.`), dugme("Izmeri pločice ›", () => { povratak = "pregled"; idi("pl:" + w); }))),
            planSlika(), nazivi(),                                     // bez liste zidova ispod (25.12.): zid se otvara klikom na crtež
            h("details", { class: "merac-jos" }, h("summary", {}, "Još: zidovi, prostorije, prolaz, podešavanja"), h("div", { class: "merac-lista" }, dugme("＋ Još zidova", () => { tok().vise = 1; delete tok().plan; idi("plan"); }), dugme("＋ Prostorija kroz vrata", () => idi("soba")), dugme("🚪 Prolaz do kuhinje", () => idi("prolaz")), dugme("⚙ Podešavanja merenja", () => idi("podes")), ...(o.jos || []).map(([t, f]) => dugme(t, f)), dugme("💾 Sačuvaj kao fajl", () => o.sacuvajFajl(M.zapis(), `Merenje ${S.klijent || "bez imena"} ${S.datum}`)), h("label", { class: "dugme" }, "📂 Otvori fajl", uvoz), M.imaNazad() ? dugme("↶ Poništi poslednju izmenu", () => { M.ponisti(); cuvaj(); crtaj(); }) : null, dugme("🗑 Počni novo merenje", () => { if (!confirm("Obrisati sve mere na ovom ekranu i početi ispočetka?")) return; M.ucitaj(null, {}); if (o.klijent) M.S().klijent = o.klijent; cuvaj(); pocniOdZida(); cuvaj(); trag.length = 0; idi(redosled()[0], true); }, "opasno"))),
            dno(dugme(o.krajDugme || (o.pitanja ? "✓ Gotovo, koristi mere ›" : "✓ Gotovo"), zavrsi, "glavno rasiri"))].flat();
    }
    async function zavrsi(ev) {
        const n = mere().filter(x => !M.gotova(x)).length; if (!brzo && mere().some(x => !M.gotova(x) && !plocna(x)) && !confirm(`Fali mera: ${n}. Na crtežu će biti isprekidano. Ipak završiti?`)) return;
        if (ev) ev.currentTarget.disabled = true; const j = M.zapis(!n);
        try { kraj = true; if (!await o.gotovo(j)) { kraj = false; crtaj(); return; } } catch (g) { kraj = false; console.error(g); poruka("Merenje nije sačuvano: " + g.message); crtaj(); return; }
        if (!o.pitanja || !telo.isConnected) return;
        zapisZ = JSON.parse(j); izabrani = zapisZ.kuhinjski_zidovi.slice(); trag.length = 0; sad = null;
        const svi = zapisZ.redosled_zidova; idi(svi.length > izabrani.length || !o.Mer.nizZidova(zapisZ, izabrani).niz ? "zidovi" : "q", true);
    }
    // pitanja koja merenje ne zna: šta je voda, struja za ploču, pločice koje fale
    function ekranZidova() { const r = o.Mer.nizZidova(zapisZ, izabrani); return [...naslov("Gde ide kuhinja?", "Dodirnite zidove na kojima je ovaj projekat."), ...zapisZ.redosled_zidova.map(w => { const b = h("button", { class: "merac-kocka siroka" + (izabrani.includes(w) ? " aktivan" : ""), onclick: () => { izabrani = izabrani.includes(w) ? izabrani.filter(q => q !== w) : [...izabrani, w]; crtaj(); } }, h("b", {}, `${izabrani.includes(w) ? "✓ " : ""}Zid ${w} · ${mmT(zapisZ.zidovi[w].slobodna_sirina)} mm`), o.crtezZida(zapisZ, w)); return b; }), r.greska ? h("p", { class: "opis upozorenje" }, "⚠ " + r.greska) : null, dno(dugme("✓ Dalje", () => { if (r.greska) { poruka(r.greska); return; } idi("q"); }, "glavno rasiri"))]; }
    function ekranPitanja() {
        const niz = o.Mer.nizZidova(zapisZ, izabrani).niz, q = o.Mer.pitanjaMerenja(zapisZ, niz, odg), f = q.fali[0], oz = s => zapisZ.elementi.find(e => e.sifra === s).oznaka, odgovor = (kl, v) => { trag.push("q"); odg = { ...odg, [kl]: v }; crtaj(); };
        if (!f) { Promise.resolve(o.pitanja.primeni(niz, odg)).catch(g => { console.error(g); poruka("Mere nisu preuzete: " + g.message); }); return [...naslov("✓ Mere su preuzete")]; }
        const naZidu = (l, kl) => [...new Set(l.map(e => e.zid))].map(w => o.crtezZida(zapisZ, w, { biraj: l.map(e => e.sifra), izabran: {}, naIzbor: s => odgovor(kl, s) })), cip = (l, kl) => h("div", { class: "merac-cipovi" }, ...l.map(e => dugme(`${e.oznaka} ${e.ime}`, () => odgovor(kl, e.sifra))));
        const ik = (kl, op) => izbor(op.map(([v, t]) => { const s = o.ilu(kl, v, { oblik: "ravna" }); return [v, t, s]; }), null, v => odgovor(f, v));
        if (f === "voda") { const ima = odg.odvod && q.vode.some(e => e.sifra === odg.odvod), l = ima ? q.vode.filter(e => e.sifra !== odg.odvod) : q.vode; if (ima && l.length === 1) { odg = { ...odg, voda: l[0].sifra }; return ekranPitanja(); } return [...naslov(ima ? "Koji okvir je voda?" : "Koji okvir je odvod?", ima ? `Odvod je ${oz(odg.odvod)}. Dodirnite vodu.` : "Izmerili ste više priključaka. Dodirnite odvod."), ...naZidu(l, ima ? "voda" : "odvod"), cip(l, ima ? "voda" : "odvod")]; }
        if (f === "ploca") return [...naslov("Koji priključak je za ploču i rernu?", "Dodirnite ga na crtežu ili ispod."), ...naZidu(q.struje, "ploca"), cip(q.struje, "ploca"), dno(dugme("Nema ga ili ne znam", () => odgovor("ploca", "ne"), "rasiri"))];
        if (f === "strujaFaza") return [...naslov("Kakva je struja za ploču?", "Dodirnite odgovor. Na tabli: jedan osigurač je monofazna, tri spojena su trofazna."), ik("strujaFaza", [["mono", "Monofazna 230 V"], ["tro", "Trofazna 400 V"], ["ne", "Ne znam"]])];
        if (f === "led") return [...naslov("LED dovod: ima li prekidač?", "Dodirnite odgovor."), ik("led", [["prekidac", "Ima prekidač"], ["bez", "Nema prekidač"]])];
        const w = f.slice(3); return [...naslov(`Zid ${w} nema pločica`, "Dodirnite šta ide između radne ploče i visećih."), ik("bezPlocica", [["obloga", "Obloga od iverice"], ["nista", "Ništa, goli zid"], ["plocice", "Biće pločice"]])];
    }

    // ---------- početak ----------
    function ekran(id) {
        const S = M.S(), [v, ...r] = id.split(":"), a = r.join(":");
        if (v === "m") return ekranMere(a); if (v === "trid") return ekran3D();
        if (v === "el") return ekranZida(a);
        if (v === "vel") return ekranVelicine(r[0], r[1]);
        const svi = { ime: ekranImena, drugo: ekranDrugo, zi: ekranZidic, e: ekranElementa, z: detaljiZida, plan: ekranPlana, soba: ekranSobe, sp: ekranSpoja, prolaz: ekranProlaza, podes: ekranPodesavanja, pregled: ekranPregleda, zidovi: ekranZidova, q: ekranPitanja };
        if (svi[v]) return svi[v](a);
        if (v === "pl") return ekranPlocica(a);
        return ekranPregleda();
    }
    // sa svake mere i svakog zida jednim dugmetom nazad na pogled odozgo; započeto ostaje upisano (28.12.)
    const odozgo = () => { stani(); if (sad === "plan") return; brzo = false; povratak = null; np = null; raz = null; alat = null; pitajZat = false; plN = null; ekran.nazadPl = null; idi("plan"); };
    function crtaj() {
        stani(); ekranMere.laser = null; ekranMere.vrsta = "zid"; const sk = crtaj.id === sad ? telo.scrollTop : 0, d = ekran(sad); crtaj.id = sad;
        telo.replaceChildren(...d.flat().filter(x => x != null)); telo.scrollTop = sk; for (const c of [...telo.children]) if (c.classList.contains("merac-dno")) telo.append(c);
        if (!/^(plan|pregled|ime|podes|q)(:|$)/.test(sad)) { let dn = telo.querySelector(":scope > .merac-dno"); if (!dn) { dn = dno(); telo.append(dn); } const vd = dugme("⬇ Vrati u pogled odozgo", odozgo, "odozgo"), mr = [...dn.querySelectorAll(":scope > .merac-mali")].pop(); if (mr) mr.append(vd); else dn.append(h("div", { class: "merac-mali" }, vd)); }
        const pi = sledeceIme(); if (pi) { let dn = telo.querySelector(":scope > .merac-dno"); if (!dn) { dn = dno(); telo.append(dn); } dn.append(h("p", { class: "merac-posle" }, "Posle ovoga: ", h("b", {}, pi))); }
        // računar: crtež levo, uputstvo i unos desno; na telefonu isti redosled kao i do sada (merac-desno je tada providan)
        const slika = /^(m|trid|el|e|z|soba|sp|plan)(:|$)/.test(sad) && [...telo.children].find(c => c.matches(".merac-slika, .merac-zidslika, .zid-merenja") || c.querySelector(":scope > .zid-merenja"));
        const uSt = !!slika && studio() && slika.matches(".merac-plan, .merac-3d"), skD = crtaj.pre === sad && telo.querySelector(".st-sred") ? telo.querySelector(".st-sred").scrollTop : 0; telo.classList.toggle("studio", uSt); if (!uSt) { okna.crtaj3 = null; if (posmatrac) { posmatrac.disconnect(); posmatrac = null; } }
        telo.classList.toggle("dve-kolone", !!slika && !uSt); telo.classList.toggle("ceo-plan", sad === "plan" && !siroko()); telo.classList.toggle("uz-plan", !!telo.querySelector(".slika-mere")); if (sad === "plan") odPlana = true; else if (sad === "pregled") odPlana = false; skloniMeni();
        if (uSt) uStudio(slika); else if (slika) { const d = h("div", { class: "merac-desno" }), svi = [...telo.children], n = svi.indexOf(slika); svi.forEach((c, j) => { if (c === slika) return; if (j < n) c.classList.add("pre-slike"); d.append(c); }); slika.classList.add("merac-levo"); telo.append(d); }
        if (sad.startsWith("m:") && crtaj.akt !== sad && !(o.laser.povezan() && matchMedia("(pointer: coarse)").matches)) { const u = telo.querySelector("input.merac-aktivno"); if (u) { ekranMere.samo = true; u.focus(); u.select(); ekranMere.samo = false; } }   // mera je odmah aktivna; sa laserom na telefonu tastatura ne iskače
        crtaj.akt = sad;
        const l = redosled(), i = l.indexOf(sad), ukupno = l.length; if (i >= 0) crtaj.i = i; const gl = zapisZ ? 1 : Math.min(1, ((crtaj.i || 0) + 1) / ukupno);
        const mx = i < 0 && sad.startsWith("m:") ? M.km(sad.slice(2)) : null, ke = mx && mx.e ? M.koteEl(M.nadji(mx.e)).filter(q => !q.d.opc) : [], ki = ke.findIndex(q => q.p === mx.p);
        o.vrh(zapisZ ? "još malo" : i >= 0 ? `${i + 1} od ${ukupno}` : ki >= 0 ? `mera ${ki + 1}/${ke.length}` : "", gl, trag.length > 0);
    }
    const saLasera = mm => { if (!telo.isConnected) { o.naMeru(pre); return; } if (ekranMere.laser) ekranMere.laser(mm); else poruka("📡 " + mmT(mm) + " mm: prvo izaberite šta merite."); };
    saLasera.vrsta = () => ekranMere.vrsta || "zid";
    saLasera.spreman = () => telo.isConnected && !!ekranMere.laser; const pre = o.naMeru(saLasera);
    const l0 = redosled(); sad = l0.find(x => !gotov(x)) || "pregled"; if ((dopuna || tok().star || sad === "pregled") && !M.faliZid().length) { delete tok().trid; sad = "plan"; }   // dopuna merenja: pravo na zidove sa plusevima, ne iz početka (25.12.)
    const [ov, ow, ot, ox, oy] = (o.ekran || "").split(":"), brz = !!ov && !M.faliZid().length && !!M.S().zidovi[ow];
    const pola = M.S().elementi.find(e => e.pot === false); if (pola) { const x = M.koteEl(pola).find(q => !q.d.opc && !M.gotova(q)); if (x && !brz) sad = "m:" + x.p; }   // prekinuto usred prozora, utičnice…: ista mera
    if (brz) {                                                              // prevučeno na zid, klik na ono što već stoji ili pločice
        brzo = true; povratak = "pregled";
        if (ov === "nov") { mesto = { x: +ox, y: +oy }; if (M.katTip(ot).length > 1) sad = `vel:${ot}:${ow}`; else if (ot === "drugo") sad = "drugo:" + ow; else if (ot === "zidic" && M.S().elementi.some(e => e.zid === ow && e.tip === "stub")) sad = "zi:" + ow; else { sad = "pregled"; dodajEl(ot, ow, ot === "zidic" ? { y: 600 } : undefined); trag.length = 0; } }
        else if (ov === "ez") { const e = M.S().elementi.find(q => q.zid === ow && q.oz === ot); sad = e ? "e:" + e.id : "el:" + ow; } else if (ov === "br") {                                           // iz pregleda: „br:A:PZ1“ = obriši stavku, „br:A:pl“ = obriši pločice, pa odmah nazad
            sad = "pregled"; setTimeout(() => { if (ot === "pl") skiniPl(ow); else { const e = M.S().elementi.find(q => q.zid === ow && q.oz === ot), g = e && M.brisiEl(e.id); if (g) poruka(g); else if (e) { cuvaj(); poruka(`${ot} je obrisano.`); } } idi("pregled", true); }, 0);
        } else if (ov === "bz") { sad = "pregled"; setTimeout(() => { const g = M.obrisiZid(ow); if (g) poruka(naVi(g)); else { delete tok().plan; cuvaj(); poruka(`Zid ${ow} je obrisan.`); } idi("pregled", true); }, 0); }
        else sad = o.ekran;
        spreman = true; crtaj.akt = null;
    } else if (o.ekran) poruka("Prvo završite merenje zidova.");
    crtaj();
    return { osvezi: () => crtaj(), nazad: () => { stani(); if (sad === "plan" && raz) { if (raz.i) raz = { ...raz, i: raz.i - 1 }; else raz = null; crtaj(); return true; } if (sad === "plan" && (np || pitajZat)) { if (np && np.cos) { if (np.cos.i === 2) np.cos.i = 1; else if (!np.cos.i) np.cos.i = 2; else if (!np.cos.bira) np.cos = { ...np.cos, bira: true }; else delete np.cos; } else if (np && np.spoji && !np.prekoAlata) np.spoji = false; else if (np && np.g != null) np.g = null; else { np = null; pitajZat = false; } crtaj(); return true; } if (!trag.length) return false; if (zapisZ) { const f = Object.keys(odg).pop(); if (f) delete odg[f]; } sad = trag.pop(); crtaj(); return true; }, zatvori: () => { stani(); cuvaj(); o.naMeru(pre); }, M, sad: () => sad };
}
