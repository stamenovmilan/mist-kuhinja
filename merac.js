// Merenje prostora ugrađeno u aplikaciju (2.22.0): jedno pitanje ili jedna mera po ekranu, sa crtežom, strelicama i objašnjenjem.
// Računica i zapis su iz merenje/index.html (nevidljiv okvir „#motor“), pa stara merenja i SketchUp dodatak ostaju isti.
import { crtezMere, crtezPlana, crtez3D, najboljiUgao, maliPlan, SLICICE } from "./merac-crtez.js";

const mmT = v => { const s = String(Math.round(Math.abs(v) * 10) / 10).split("."); return (v < 0 ? "−" : "") + s[0].replace(/\B(?=(\d{3})+$)/g, ".") + (s[1] ? "," + s[1] : ""); };
// uputstva iz računice su kratka i na „ti“; u aplikaciji se obraćamo na „vi“
const naVi = t => t.replace(/\bIzmeri\b/g, "Izmerite").replace(/\bizmeri\b/g, "izmerite").replace(/\bOdmakni\b/g, "Odmaknite").replace(/\bDrži\b/g, "Držite").replace(/\bStani\b/g, "Stanite").replace(/\bobeleži\b/g, "obeležite").replace(/\bupiši\b/g, "upišite").replace(/\bmeri\b/g, "merite").replace(/\bMeri\b/g, "Merite").replace(/\bračunaj\b/g, "računajte");
const KRATKO = { L: "leva ivica", R: "desna ivica", D: "donja ivica", G: "gornja ivica", X: "levo-desno", Y: "od poda", H1: "visina levo", H2: "visina desno", dub: "dubina", viri: "koliko viri", duz: "dužina", od1: "bliža strana", od2: "dalja strana", pre: "prečnik" };
const PROLAZ = { vrata: "Vrata", lift: "Lift", stepenice: "Stepenice", podest: "Podest", hodnik: "Hodnik sa skretanjem" };
const GLAVNI = ["uticnica", "voda", "prozor", "vrata", "aspirator", "stub"];

function motor(h, roditelj, html) {                                            // nevidljiva računica
    const o = h("iframe", { ...(html ? { srcdoc: html } : { src: "merenje/index.html#motor" }), title: "", "aria-hidden": "true", tabindex: "-1", style: "position:fixed;left:-2000px;top:0;width:900px;height:600px;border:0;visibility:hidden;pointer-events:none" });
    roditelj.append(o);
    return new Promise((ok, ne) => { let n = 0; const s = setInterval(() => { const w = o.contentWindow, M = w && (html ? w.MIST_MOTOR : w.location.hash === "#motor") && w.MIST && w.MIST.motor; if (M && w.document.getElementById("tast").onclick) { clearInterval(s); ok(M); } else if (++n > 300) { clearInterval(s); ne(new Error("merenje se nije učitalo")); } }, 30); });
}

// o: { h, poruka, ilu, crtezZida, Mer, telo, vrh(tekst, deo), stanje, slike, klijent, laser: { ima, povezan, ukljuci }, naMeru, cuvaj(json, slike), gotovo(json), pitanja: { odg, primeni(niz, odg) } | null, sacuvajFajl(json, ime) }
// SketchUp dodatak još daje: motorHtml (računica kao tekst), krajDugme, krajUput() → [naslov, tekst], jos: [[natpis, radnja]], laser.tekst
export async function pokreniMerac(o) {
    const { h, poruka, telo } = o, M = await motor(h, telo.parentNode, o.motorHtml), bez = (...a) => a.filter(x => x != null && x !== false);
    M.ucitaj(o.stanje || null, o.slike || {});
    if (!M.S().klijent && o.klijent) M.S().klijent = o.klijent;
    const tok = () => { const S = M.S(); if (!S.tok) S.tok = S.pocet ? { krajevi: 1, plima: 1, pl: M.kz().some(w => S.zidovi[w].pl.on) ? 1 : 0, star: 1 } : {}; return S.tok; };
    if (M.S().zavrseno) { tok(); M.S().zavrseno = false; }
    let sad = null, povratak = null, odbroj = null, kraj = false, odg = { ...((o.pitanja || {}).odg || {}) }, zapisZ = null, izabrani = null;
    const trag = [];
    const cuvaj = () => { if (!kraj) o.cuvaj(JSON.stringify(M.S()), M.slike()); };
    const stani = () => { clearInterval(odbroj); odbroj = null; };
    const izmeni = f => { M.prom(f); M.S().zavrseno = false; cuvaj(); };

    // ---------- redosled ----------
    const mere = () => M.red().filter(x => !x.d.opc && !x.d.blago);
    function redosled() {
        const S = M.S(), t = tok(), l = ["oblik", "krajevi", "plima"];
        if (t.pl) { for (const w of M.kz()) l.push("pl:" + w); for (const s of ["L", "R"]) { const w = krajnji(s); if (!M.sused(w, s) && M.krajZ(w, s) === "zid") l.push("bp:" + s); } }
        const m = mere(); l.push(...m.filter(x => M.zidna(x)).map(x => "m:" + x.p), "plan");
        l.push(...m.filter(x => /\.(pl|boc)\./.test(x.p)).map(x => "m:" + x.p), ...m.filter(x => x.e && M.nadji(x.e).par).map(x => "m:" + x.p), ...S.prolaz.length ? m.filter(x => /^pr\./.test(x.p)).map(x => "m:" + x.p) : []);
        l.push("trid", "pregled");                                     // prvo svi zidovi, pa u 3D prikazu šta je na kom zidu (25.12.)
        return l;
    }
    const krajnji = s => { const k = M.kz(); return s === "L" ? k[0] : k[k.length - 1]; };
    function gotov(id) {
        const t = tok(), [v, ...r] = id.split(":"), a = r.join(":");
        if (v === "oblik") return !!M.S().pocet;
        if (v === "m") { const x = M.km(a); return !x || M.gotova(x); }
        if (v === "el") return !!t["el" + a] || (t.star && !M.dz(a));
        if (v === "pregled") return false;
        return !!t[v + (a || "")] || (!!t.star && (v === "plan" ? !t.vise : /^(pl|bp|trid)$/.test(v)));
    }
    const sledeci = id => { const l = redosled(), i = l.indexOf(id); return l.slice(i + 1).find(x => !gotov(x)) || l.find(x => !gotov(x)) || "pregled"; };
    const idi = (id, bezTraga) => { stani(); if (sad && !bezTraga && sad !== id) trag.push(sad); sad = id; crtaj(); };
    const dalje = () => { const pr = povratak === "prolaz" && /^m:(pr\.\d+\.)/.exec(sad), jos = pr && mere().find(x => x.p.startsWith(pr[1]) && !M.gotova(x)); if (jos) { idi("m:" + jos.p); return; } if (povratak) { const q = povratak; povratak = null; idi(q); } else idi(sledeci(sad)); };
    const oznaci = k => { tok()[k] = 1; cuvaj(); };
    // element je izmeren: nazad na zid
    function daljeEl(e) {
        const x = M.koteEl(e).find(q => !q.d.opc && !M.gotova(q)); if (x) { idi("m:" + x.p); return; }
        if (e.pot === false) { M.potvrdiEl(e.id); cuvaj(); poruka(`✓ ${M.nazEl(e)} je na zidu ${e.zid}`); }
        if (e.par) { dalje(); return; }
        const q = povratak; povratak = null; idi(q || "el:" + e.zid);
    }

    // ---------- delovi ekrana ----------
    const glava = (t, w) => { const g = h("div", { class: "merac-glava" }, h("h2", {}, t)), m = w ? maliPlan(M, w) : ""; if (m) g.insertAdjacentHTML("beforeend", m); return g; };
    const sadaKarta = op => h("div", { class: "merac-sada" }, h("b", {}, "SADA"), op);
    const naslov = (t, op, w) => [glava(t, w), op ? sadaKarta(h("p", { class: "merac-opis" }, ...[].concat(op))) : null];
    const svg = s => { const d = h("div", { class: "merac-slika" }); d.innerHTML = s; return d; };
    const dugme = (t, f, k = "") => h("button", { class: k, onclick: f }, t);
    const dno = (...a) => h("div", { class: "merac-dno" }, ...bez(...a));
    const izbor = (l, izabran, f, kl = "") => h("div", { class: "merac-izbor " + kl }, ...l.map(([v, t, s, pod]) => { const b = h("button", { class: "merac-kocka" + (v === izabran ? " aktivan" : ""), "aria-pressed": v === izabran ? "true" : "false", onclick: () => f(v) }); if (s) { const d = h("span", { class: "sl" }); if (typeof s === "string") d.innerHTML = s; else d.append(s); b.append(d); } b.append(h("b", {}, t)); if (pod) b.append(h("small", {}, pod)); return b; }));
    const ikona = t => `<svg viewBox="0 0 18 18" class="merac-ik" aria-hidden="true">${M.T[t].ik}</svg>`;
    const imeMere = x => { const n = x.p.split("."), z = n[n.length - 1];
        if (n[0] === "ug") return `Ugao između ${n[1][0]} i ${n[1][1]}`;
        if (n[0] === "sob") return x.d.ime;
        if (x.e) return `${M.nazEl(M.nadji(x.e))}: ${KRATKO[z] || x.d.ime}`;
        if (n[2] === "pl") return "Pločice: " + ({ P1: "donja ivica", P2: "gornja ivica", X1: "početak", X2: "kraj", de: "debljina" }[z.slice(0, 2)]) + (/^P.R$/.test(z) ? " desno" : "") + ", zid " + n[1];
        if (n[2] === "boc") return "Debljina pločica, " + (z === "L" ? "levi" : "desni") + " bočni zid";
        const nova = n[0] === "zid" && z === "visina" && M.S().sobe.find(q => q.vis && q.kor === n[1]);   // nova prostorija: visina se meri jednom, na njenom prvom zidu
        if (nova && !M.dz(n[1]).niz) return `Visina: ${nova.ime}, zid ${n[1]}`;
        if (n[0] === "zid") return { sirina: M.dz(n[1]) ? "Dužina zida " : "Širina zida ", s600: "Širina napred, zid ", visina: "Visina zida ", iznad: "Širina iznad pločica, zid ", razmak: "Razmak krakova, zid ", kuhinja: "Dokle ide kuhinja, zid ", debz: "Debljina zidića " }[z] + n[1];
        return x.gr.replace(/^Prolaz: /, "") + ": " + x.d.ime; };
    const objasnjenje = x => { const z = M.zasto(x); return x.p.endsWith(".sirina") && !M.dz(x.w) ? "Po ovoj meri se slažu donji elementi." : z ? z.charAt(0).toUpperCase() + z.slice(1) : ""; };

    // šta dolazi posle ovog ekrana (piše na dnu, da se unapred zna)
    function sledeceIme() {
        if (zapisZ) return ""; if (povratak) return "nazad na pregled";
        if (sad.startsWith("m:")) { const x = M.km(sad.slice(2)); if (x && x.e) { const e = M.nadji(x.e), K = M.koteEl(e).filter(q => !q.d.opc && q.p !== x.p && !M.gotova(q)); return K.length ? imeMere(M.km(K[0].p)) : e.par ? "" : `šta još ima na zidu ${e.zid}`; } }
        else if (!/^(oblik|krajevi|pl:|bp:|el:)/.test(sad)) return "";
        if (sad === "oblik") return "šta je sa strane";
        const q = sledeci(sad), [v, a] = q.split(":"); if (q === sad) return "";
        return v === "m" ? imeMere(M.km(q.slice(2))) : v === "el" ? `šta je na zidu ${a}` : v === "pl" ? `pločice na zidu ${a}` : v === "bp" ? "pločice sa strane" : v === "plima" ? "pločice" : v === "krajevi" ? "šta je sa strane" : v === "plan" ? "ostali zidovi" : v === "trid" ? "šta je na kom zidu" : "pregled i kraj";
    }
    // ---------- jedna mera ----------
    function ekranMere(p) {
        const x = M.km(p); if (!x) return ekran(sad = sledeci("oblik"));
        const e = x.e ? M.nadji(x.e) : null, z = p.split(".").pop(), ima = x.k.m.length, okv = x.d.blago && !ima, van = h("div"), op = h("p", { class: "merac-opis" });
        op.innerHTML = naVi(M.uput(x));                                       // tekst iz računice: naše rečenice sa <b>, bez korisnikovog unosa
        const polje = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", "aria-label": imeMere(x) + ", mm", placeholder: okv ? "≈ " + mmT(M.val(x)) : "mera", value: ima ? mmT(M.val(x)) : "" });
        let menjano = false; polje.addEventListener("input", () => { menjano = true; stani(); ok.textContent = "✓ Dalje"; });
        polje.addEventListener("focus", () => { if (ekranMere.samo) return; stani(); ok.textContent = "✓ Dalje"; polje.select(); }); polje.className = "merac-aktivno"; polje.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); potvrdi(); } });
        const posle = () => e ? daljeEl(e) : dalje();
        const upisi = (t, src, opc = {}) => {
            const r = M.upisi(p, t, src, opc);
            if (r.los) { poruka("Upišite meru brojem, u milimetrima."); return false; }
            if (r.van != null) { van.replaceChildren(h("div", { class: "merac-pitanje" }, h("p", {}, `${mmT(r.van)} mm ovde nije uobičajeno.` + (r.pr ? ` Da li je ${mmT(r.pr)} mm?` : "")),
                h("div", { class: "red" }, ...bez(r.pr ? dugme(`Da, ${mmT(r.pr)}`, () => { if (upisi(r.pr, src, opc)) posle(); }, "glavno") : null, dugme(`Upiši ${mmT(r.van)}`, () => { if (upisi(r.van, src, { ...opc, silom: 1 })) posle(); }), dugme("Ispravi", () => { van.replaceChildren(); polje.focus(); }))))); return false; }
            menjano = false; cuvaj(); return r;
        };
        function potvrdi() { stani(); if (jos.on) { if (!polje.value) { jos.on = false; crtaj(); } else if (upisi(polje.value, "ručno", { jos: true })) crtaj(); return; } if (!menjano) { if (M.gotova(M.km(p))) { posle(); return; } if (okv) { M.zadrzi(p); cuvaj(); posle(); return; } if (ima) { M.upisi(p, M.val(x), "ručno", { silom: 1 }); cuvaj(); posle(); return; } poruka(o.laser.povezan() ? "Pritisnite dugme na laseru ili upišite meru." : "Upišite meru."); polje.focus(); return; } if (upisi(polje.value, "ručno")) posle(); }
        const ok = dugme(okv ? "Zadrži" : "✓ Dalje", potvrdi, "glavno");
        polje.addEventListener("input", () => { ok.textContent = "✓ Dalje"; });
        ekranMere.laser = mm => { const r = upisi(mm, "laser", { jos: jos.on }); if (!r) return; jos.on = false; const v = M.val(M.km(p)); stani(); crtaj(); let s = 3; const b = telo.querySelector(".merac-unos .glavno"); poruka(`📡 ${mmT(v)} mm`); if (r.su) return; b.textContent = `✓ Dalje (${s})`; odbroj = setInterval(() => { if (!telo.isConnected) { stani(); return; } if (--s) b.textContent = `✓ Dalje (${s})`; else { stani(); b.click(); } }, 800); };
        const jos = { on: false }, vise = /\.(sirina|s600|visina|deb)$|boc/.test(p) && ima, su = M.sumnjive(x.k), prav = { min: "najmanja", mid: "srednja", max: "najveća" }[x.d.p];
        const cip = x.k.m.length > 1 || su.length ? h("div", { class: "merac-mere" }, ...x.k.m.map((q, i) => h("span", { class: su.includes(i) ? "sumnja" : "" }, mmT(q.v), h("button", { "aria-label": "Obriši meru " + mmT(q.v), onclick: () => { M.brisiMeru(p, i); cuvaj(); crtaj(); } }, "✕"))), h("small", {}, su.length ? "Mere se previše razlikuju: proverite označenu." : `Računa se ${prav}.`)) : null;
        const jd = vise ? dugme("＋ Još jedna mera", () => { stani(); jos.on = true; menjano = false; polje.value = ""; polje.placeholder = "još jedna"; polje.focus(); poruka(`Izmerite na drugom mestu. Računa se ${prav}.`); }, "tiho") : null;
        const presk = !ima && !x.e && (/^ug\.|\.s600$/.test(p) || x.d.opc) ? dugme(/^ug\./.test(p) ? "Preskoči, neka bude 90°" : "Preskoči", () => { M.preskoci(p); cuvaj(); dalje(); }, "tiho") : null;
        const pola = e && !ima && /\.[LR]$/.test(p) && M.T[e.tip].zidic ? (M.izStuba(e) ? [dugme("Iste širine kao stub", () => { M.sredina(p, "i"); cuvaj(); daljeEl(M.nadji(e.id)); }, "tiho"), dugme("Na sredini stuba", () => { M.sredina(p, "s"); cuvaj(); daljeEl(M.nadji(e.id)); }, "tiho")] : [dugme("Tačno na sredini zida", () => { M.sredina(p); cuvaj(); daljeEl(M.nadji(e.id)); }, "tiho")]) : [];
        const zas = objasnjenje(x), l = o.laser;
        const laserRed = l.ima ? l.povezan() ? h("p", { class: "merac-laser" }, l.tekst || "📡 Laser je povezan: pritisnite dugme na laseru, mera se sama upiše.") : dugme("📡 Poveži laser", async ev => { const b = ev.currentTarget; b.textContent = "📡 …"; try { await l.ukljuci(); } catch (g) { if (g.name !== "NotFoundError") poruka("Laser: " + g.message); } crtaj(); }, "tiho") : null;
        return [glava(imeMere(x), /^(ug|pr|sob)\./.test(p) ? null : x.w || (x.p.match(/^zid\.([A-Z]+)\./) || [])[1]), sadaKarta(op), svg(crtezMere(M, x)), zas ? h("p", { class: "merac-zasto" }, "💡 " + zas) : null, van, cip,
            dno(h("div", { class: "merac-unos" }, h("label", {}, polje, h("span", {}, "mm")), ok), h("div", { class: "merac-mali" }, ...bez(laserRed, jd, ...pola, presk, e && e.pot === false && !e.par ? dugme(`Odustani: ${M.T[e.tip].ime}`, () => { const w = e.zid, g = M.brisiEl(e.id); if (g) { poruka(g); return; } cuvaj(); povratak = null; idi("el:" + w, true); }, "tiho") : null)))];
    }

    // ---------- šta je na zidu ----------
    const zapis = () => JSON.parse(JSON.stringify(M.prostor()));
    const zidSlika = (w, naEl) => { const z = zapis(), l = z.elementi.filter(e => e.zid === w).map(e => e.sifra); return o.crtezZida(z, w, naEl && l.length ? { biraj: l, naIzbor: s => { const oz = s.split("/")[1], e = M.S().elementi.find(q => q.zid === w && q.oz === oz); if (e) naEl(e); } } : undefined); };
    function dodajEl(tip, w, opc, izs) { const n = M.S().elementi.filter(e => e.zid === w).length, r = M.rz(w); const e = M.postavi(tip, w, { x: r.W0 * [.5, .3, .7, .2, .8, .4, .6][n % 7], ...opc }, izs); cuvaj(); daljeEl(e); return e; }
    // slika zida nije obavezna: isto dugme je na zidu i na pregledu
    const dugmeSlika = w => { const f = M.foto(w); return h("label", { class: "dugme tiho" }, f ? "📷 Zameni sliku" : "📷 Slikaj zid",
        h("input", { type: "file", accept: "image/*", capture: "environment", hidden: true, onchange: ev => { const q = ev.target.files[0]; if (!q) return; const r = new FileReader(); r.onload = () => { const i = new Image(); i.onload = () => { const s = Math.min(1, 1100 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * s; c.height = i.height * s; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); M.foto(w, c.toDataURL("image/jpeg", .72)); cuvaj(); crtaj(); }; i.onerror = () => poruka("Slika ne može da se otvori."); i.src = r.result; }; r.readAsDataURL(q); } })); };
    const slikaZida = w => { const f = M.foto(w); return f ? h("img", { src: f, alt: "Slika zida " + w, class: "merac-foto" }) : null; };
    function ekranZida(w) {
        const S = M.S(), dod = l => izbor(l.map(t => [t, M.T[t].ime, ikona(t)]), null, t => { if (t === "zidic") { idi("zi:" + w); return; } if (M.katTip(t).length > 1) idi(`vel:${t}:${w}`); else if (t === "drugo") idi("drugo:" + w); else dodajEl(t, w); }, "tri");
        const ostali = M.GRUPE.flatMap(q => q[1]).filter(t => !GLAVNI.includes(t)), E = S.elementi.filter(e => e.zid === w), f = M.foto(w), sl = slikaZida(w);
        return [...naslov(E.length ? `Šta još ima na zidu ${w}?` : `Šta je na zidu ${w}?`, "Dodirnite šta postoji. Zatim pokazujem kako se meri.", w), zidSlika(w, e => idi("e:" + e.id)),
            E.length ? h("div", { class: "merac-cipovi" }, ...E.map(e => dugme(`${e.oz} ${M.nazEl(e)} ✎`, () => idi("e:" + e.id)))) : null, dod(GLAVNI), h("details", { class: "merac-jos" }, h("summary", {}, "＋ Ostalo: gas, bojler, radijator, kosina, zidić…"), dod(ostali)),
            sl, dno(dugme(E.length ? "✓ Nema više ništa ›" : "Nema ništa ›", () => { oznaci("el" + w); dalje(); }, "glavno rasiri"), h("div", { class: "merac-mali" }, dugmeSlika(w), f ? dugme("Obriši sliku", () => { M.foto(w, null); cuvaj(); crtaj(); }, "tiho") : null))].flat();
    }
    function ekranVelicine(t, w) {
        const k = M.katTip(t), crt = q => { const s = Math.min(56 / Math.max(q.w, 90), 40 / Math.max(q.h, 60)), a = Math.max(8, q.w * s), b = Math.max(8, q.h * s); return `<svg viewBox="0 0 70 50" class="merac-mala" aria-hidden="true">${M.T[t].krug ? `<circle cx="35" cy="25" r="${a / 2}" fill="none" stroke="currentColor" stroke-width="3"/>` : `<rect x="${35 - a / 2}" y="${25 - b / 2}" width="${a}" height="${b}" rx="4" fill="none" stroke="currentColor" stroke-width="3"/>`}</svg>`; };
        return [...naslov(`${M.T[t].ime}: koja veličina?`, "Dodirnite veličinu. Druga ivica se tada računa sama."), izbor([...k.map((q, i) => [i, M.T[t].krug ? "Ø " + mmT(q.w) : `${mmT(q.w)} × ${mmT(q.h)}`, crt(q), q.ime]), ["obe", "Druga veličina", `<svg viewBox="0 0 70 50" class="merac-mala"><path d="M12 25H58M12 17V33M58 17V33" stroke="currentColor" stroke-width="3"/></svg>`, "merite sve ivice"]], null, v => { trag.pop(); if (v !== "obe") { dodajEl(t, w, { akat: v }); return; } const e = M.postavi(t, w, {}); M.obe(e); cuvaj(); daljeEl(M.nadji(e.id)); }),
            M.T[t].krug ? null : h("label", { class: "merac-red" }, h("input", { type: "checkbox", ...(M.POD().uspravno ? { checked: true } : {}), onchange: ev => { M.podesi(P => { P.uspravno = ev.target.checked; }); } }), "Stoji uspravno")];
    }
    function ekranDrugo(w) { const i = h("input", { type: "text", placeholder: "npr. ručka za plin" }); return [...naslov("Šta je to?", "Upišite kratko, da se vidi na crtežu."), h("label", { class: "polje" }, i), dno(dugme("✓ Dalje", () => dodajEl("drugo", w, { naziv: i.value.trim() }), "glavno rasiri"))]; }
    function ekranZidic(w) {
        const st = M.S().elementi.filter(e => e.zid === w && e.tip === "stub"), l = [["0-zid", "Iz zida", SLICICE.izzida, "ka prostoru"]];
        for (const e of st) { const b = M.el(e); l.push([e.id + "-napred", `Iz stuba ${e.oz}`, SLICICE.napred, "ka prostoru"]); if (b.x1 > 60) l.push([e.id + "-levo", `Iz stuba ${e.oz}`, SLICICE.levo, "levo, duž zida"]); if (M.rz(w).W0 - b.x2 > 60) l.push([e.id + "-desno", `Iz stuba ${e.oz}`, SLICICE.desno, "desno, duž zida"]); }
        return [...naslov("Odakle polazi zidić?", "Dodirnite sliku. Pogled je odozgo, žuto je zidić."), izbor(l, null, v => { const [id, m] = v.split("-"); trag.pop(); if (m === "zid") dodajEl("zidic", w, { y: 600 }); else { const s = M.nadji(id); dodajEl("zidic", w, { x: M.el(s).cx, y: 600 }, { id: +id, smer: m }); } })];
    }
    const redMere = x => { const s = M.stanje(x); return h("button", { class: "merac-stavka " + s, onclick: () => { povratak = sad; idi("m:" + x.p); } }, h("i", {}), h("span", {}, x.e ? (KRATKO[x.p.split(".").pop()] || x.d.ime) : imeMere(x)), h("b", {}, x.k.m.length || x.k.drag ? mmT(M.val(x)) : s === "z" ? "≈ " + mmT(M.val(x)) : x.d.opc ? "dodaj" : "izmeri")); };
    const izaberi = (ime, v, l, f) => h("label", { class: "merac-red" }, h("span", {}, ime), h("select", { onchange: ev => { f(ev.target.value); cuvaj(); crtaj(); } }, ...l.map(([a, t]) => h("option", { value: a, ...(String(a) === String(v) ? { selected: true } : {}) }, t))));
    const tekst = (ime, v, f, tip = "text", kl = "") => h("label", { class: "merac-red" }, h("span", {}, ime), h("input", { type: tip, value: v ?? "", class: kl, onchange: ev => { f(ev.target.value); cuvaj(); } }));
    const stiklir = (ime, v, f) => h("label", { class: "merac-red" }, h("input", { type: "checkbox", ...(v ? { checked: true } : {}), onchange: ev => { f(ev.target.checked); cuvaj(); crtaj(); } }), ime);
    const broj = v => { v = parseFloat(String(v).replace(",", ".")); return isFinite(v) && v >= 0 ? v : 0; };
    function ekranElementa(id) {
        const e = M.nadji(id); if (!e) return ekran(sad = "pregled"); const t = M.T[e.tip], K = M.koteEl(e), P = p => M.km(p);
        const men = f => { izmeni(() => f(M.nadji(e.id))); };
        return [...naslov(`${e.oz} ${M.nazEl(e)}, zid ${e.zid}`, "Dodirnite meru koju menjate."), zidSlika(e.zid), h("div", { class: "merac-lista" }, ...K.map(x => redMere(P(x.p)))),
            h("details", { class: "merac-jos" }, h("summary", {}, "Još o ovome"),
                e.tip === "drugo" ? tekst("Šta je to", e.naziv, v => men(q => { q.naziv = v; })) : null, stiklir("Nova, tek treba da se postavi", e.stanje === "novo", v => men(q => { q.stanje = v ? "novo" : "postojece"; })),
                e.par || M.bocno(e) ? null : izaberi("Merim od", e.od, [["levi", "levog ugla"], ["desni", "desnog ugla"]], v => { izmeni(() => M.prebaci(M.nadji(e.id), () => { M.nadji(e.id).od = v; })); daljeEl(M.nadji(e.id)); }),
                t.vrsta === "ivice" ? izaberi("Način merenja", e.mod, [["ivice", "jedna ivica, veličina je poznata"], ["obe", "sve ivice"], ["sred", "sredina"]], v => izmeni(() => M.prebaci(M.nadji(e.id), () => { M.nadji(e.id).mod = v; }))) : null,
                t.vrsta === "sred" || t.vrsta === "ivice" && e.mod !== "obe" ? [tekst("Širina, mm", e.w, v => men(q => { q.w = broj(v) || 10; }), "number"), tekst("Visina, mm", e.h, v => men(q => { q.h = broj(v) || 10; }), "number")] : [],
                M.postT(e.zid, e.od === "desni" ? "R" : "L") ? izaberi("Laser dodiruje bočno", e.ref, [["auto", "samo proceni"], ["plocica", "pločicu"], ["zid", "goli zid"]], v => men(q => { q.ref = v; })) : null,
                izaberi("Šta sme preko", e.zona, M.ZON, v => men(q => { q.zona = v; })), tekst("Napomena", e.napomena, v => men(q => { q.napomena = v; })),
                e.tip === "stub" ? dugme("＋ Zidić iz ovog stuba", () => idi("zi:" + e.zid)) : null),
            dno(dugme("✓ Gotovo", () => { trag.pop(); idi("el:" + e.zid, true); }, "glavno rasiri"), h("div", { class: "merac-mali" }, dugme(`🗑 Obriši ${e.oz}`, () => { if (!confirm(`Obrisati ${e.oz} ${M.nazEl(e)}?`)) return; const g = M.brisiEl(e.id); if (g) { poruka(g); return; } cuvaj(); idi("el:" + e.zid, true); }, "tiho opasno")))].flat();
    }
    function detaljiZida(w) {
        const S = M.S(), z = S.zidovi[w], K = M.red().filter(x => x.w === w && !x.e), men = f => izmeni(() => f(M.S().zidovi[w]));
        return [...naslov((M.dz(w) && M.dz(w).niz ? "Zidić " : "Zid ") + w, "Dodirnite meru koju menjate."), zidSlika(w, e => idi("e:" + e.id)), h("div", { class: "merac-lista" }, ...K.map(redMere)),
            h("details", { class: "merac-jos" }, h("summary", {}, "Pločice i krajevi zida"), stiklir("Ima pločica", z.pl.on, v => men(q => { q.pl.on = v; })),
                z.pl.on ? [stiklir("Od poda", z.pl.odPoda, v => men(q => { q.pl.odPoda = v; })), stiklir("Do plafona", z.pl.doPlafona, v => men(q => { q.pl.doPlafona = v; })), stiklir("Celom širinom zida", z.pl.celom, v => men(q => { q.pl.celom = v; })), izaberi("Pločice su", z.pl.stanje, [["postojece", "postojeće"], ["buduce", "buduće"]], v => men(q => { q.pl.stanje = v; }))] : [],
                ["L", "R"].flatMap(s => { const im = s === "L" ? "levom" : "desnom"; if (M.sused(w, s)) return M.postT(w, s) ? [izaberi(`Širina ${s === "L" ? "levo" : "desno"} merena do`, z["do" + s], [["plocica", "pločice"], ["zid", "golog zida"]], v => men(q => { q["do" + s] = v; }))] : []; return bez(izaberi(s === "L" ? "Levi kraj" : "Desni kraj", M.krajZ(w, s), [["zid", "do zida"], ["slobodan", "slobodan"]], v => izmeni(() => M.postaviKraj(w, s, v))), M.krajZ(w, s) === "zid" ? stiklir(`Pločice i na ${im} bočnom zidu`, z.boc[s].on, v => men(q => { q.boc[s].on = v; })) : null, M.krajZ(w, s) === "zid" && z.boc[s].on ? izaberi("Te pločice su", z.boc[s].stanje, [["postojece", "postojeće"], ["buduce", "buduće"]], v => men(q => { q.boc[s].stanje = v; })) : null, M.postT(w, s) ? izaberi(`Širina ${s === "L" ? "levo" : "desno"} merena do`, z["do" + s], [["plocica", "pločice"], ["zid", "golog zida"]], v => men(q => { q["do" + s] = v; })) : null); }),
                tekst("Napomena za zid", z.napomena, v => men(q => { q.napomena = v; }))),
            dno(dugme("✓ Gotovo", () => { trag.length = 0; idi("pregled", true); }, "glavno rasiri"), h("div", { class: "merac-mali" }, dugme("＋ Prozor, struja, voda…", () => idi("el:" + w), "tiho"), M.dz(w) ? dugme(`🗑 Obriši zid ${w}`, () => { if (!confirm(`Obrisati zid ${w} i sve na njemu?`)) return; const g = M.obrisiZid(w); if (g) { poruka(naVi(g)); return; } cuvaj(); trag.length = 0; idi("pregled", true); }, "tiho opasno") : null))];
    }

    // ---------- plan: ostali zidovi i prostorije ----------
    function planSlika(w) { const plus = [...M.slobodni(), ...M.uglovi2().map(([a, n]) => ({ w: a, n }))], d = svg(crtezPlana(M, { plus, izabran: w }));
        d.addEventListener("click", ev => { const p = ev.target.closest("[data-plus]"), z = ev.target.closest("[data-zid]"); if (p) { nizak = null; ug = null; const q = plus[+p.dataset.plus]; idi(q.n ? `gr:${q.w}${q.n}` : `nz:${q.w}${q.s}`); } else if (z) idi("z:" + z.dataset.zid); }); return d; }
    function ekranPlana() {
        const kr = M.krugovi();
        return [...naslov("Ima li još zidova?", "Dodirnite žuti ＋ tamo gde se prostor nastavlja. Kad su svi zidovi tu, idite dalje."), planSlika(), ...kr.map(k => h("div", { class: "merac-pitanje" }, h("p", {}, `Zidovi ${k.l[k.l.length - 1]} i ${k.l[0]} se ne poklapaju, razmak je ${mmT(Math.round(k.zatvoren ? Math.abs(k.gap) : k.gap))} mm.`), dugme("Reši ›", () => idi("sp:" + k.l[0]), "glavno"))),
            dno(dugme("✓ Zidovi su gotovi ›", () => { oznaci("plan"); dalje(); }, "glavno rasiri"), h("div", { class: "merac-mali" }, dugme("＋ Prostorija kroz vrata", () => idi("soba"), "tiho")))];
    }
    // 3D prikaz: okreće se prstom ili mišem, dodirom se bira zid
    let ugao3 = null;
    function ekran3D() {
        if (ugao3 == null) ugao3 = najboljiUgao(M); const d = svg(crtez3D(M, zapis(), ugao3)); d.classList.add("merac-3d"); let vuci = null, pomerio = false;
        const okreni = a => { ugao3 = a; d.innerHTML = crtez3D(M, zapis(), ugao3); };
        d.addEventListener("pointerdown", ev => { vuci = [ev.clientX, ugao3]; pomerio = false; try { d.setPointerCapture(ev.pointerId); } catch (g) { /* stari pregledač */ } }); d.addEventListener("pointermove", ev => { if (!vuci) return; const x = ev.clientX - vuci[0]; if (Math.abs(x) > 6) pomerio = true; if (pomerio) okreni(vuci[1] - x * .009); });
        d.addEventListener("pointerup", ev => { vuci = null; if (pomerio) return; const z = document.elementsFromPoint(ev.clientX, ev.clientY).map(e => e.closest && e.closest("[data-zid]")).find(Boolean); if (z) idi("el:" + z.dataset.zid); }); d.addEventListener("pointercancel", () => { vuci = null; });
        return [...naslov("Šta je na zidovima?", "Kliknite zid, pa izaberite šta ide na njega. Za okretanje kliknite na crtež, držite i pomerajte."), d, h("div", { class: "merac-cipovi" }, ...M.lz().map(w => { const n = M.S().elementi.filter(e => e.zid === w).length; return dugme(`${M.dz(w) && M.dz(w).niz ? "Parapet" : "Zid"} ${w}${n ? ` · ${n}` : tok()["el" + w] ? " ✓" : ""}`, () => idi("el:" + w)); })),
            dno(dugme("✓ Sve je na zidovima ›", () => { oznaci("trid"); dalje(); }, "glavno rasiri"), h("div", { class: "merac-mali" }, dugme("＋ Još zidova", () => { delete tok().plan; idi("plan"); }, "tiho"), dugme("＋ Prostorija kroz vrata", () => idi("soba"), "tiho")))];
    }
    // novi zid: prvo pun ili parapet (null = još nije izabrano)
    let nizak = null, ug = null;
    const pitajVrstu = t => [...naslov(t, "Dodirnite kakav je novi zid."), izbor([[false, "Pun zid", '<svg viewBox="0 0 100 70" class="merac-mala" aria-hidden="true"><path d="M12 5H88M12 65H88" stroke="currentColor" stroke-width="3"/><rect x="26" y="7" width="48" height="56" fill="#ffc629"/></svg>', "od poda do plafona"], [true, "Parapet", '<svg viewBox="0 0 100 70" class="merac-mala" aria-hidden="true"><path d="M12 5H88M12 65H88" stroke="currentColor" stroke-width="3"/><rect x="26" y="38" width="48" height="25" fill="#ffc629"/></svg>', "niži zid, ne ide do plafona"]], null, v => { nizak = v; crtaj(); })];
    const poslezida = w => { nizak = null; ug = null; cuvaj(); delete tok()["el" + w]; delete tok().plan; delete tok().trid; idi(sledeciZid(w)); };
    const sledeciZid = w => { const x = mere().find(q => (q.w === w) && M.zidna(q) && !M.gotova(q)); return x ? "m:" + x.p : sledeci("krajevi"); };
    const nizakRed = () => h("div", { class: "merac-cipovi" }, dugme(`${nizak ? "Parapet" : "Pun zid"} ✎ promeni`, () => { nizak = null; crtaj(); }));
    const ugaoPolje = (t, f) => { const i = h("input", { type: "number", placeholder: "°", "aria-label": t }); return h("div", { class: "merac-red" }, h("span", {}, t), i, dugme("Dodaj", () => { const g = broj(i.value); if (!f(g)) i.focus(); })); };
    function ekranNovogZida(a) {
        const w = a[0], s = a[1], l = M.lanac(w), dodaj = (v, op = {}) => { const id = M.dodajZid(w, s, v, { niz: !!nizak, ...op }); poslezida(id); };
        if (nizak === null) return pitajVrstu(`Novi zid uz zid ${w}`);
        if (ug) return [...naslov("Za koliko zid skreće?", "0° je pravo, 90° je prav ugao."), izbor([["ka", "Ka prostoru", SLICICE.kosi], ["od", "Od prostora", SLICICE.u]], ug, v => { ug = v; crtaj(); }), h("div", { class: "merac-cipovi" }, ...[30, 45, 60].map(g => dugme(g + "°", () => dodaj("kosi", { smer: ug, st: ug === "ka" ? 180 - g : 180 + g })))), ugaoPolje("Drugi ugao, stepeni", g => { if (!(g >= 3 && g <= 170)) { poruka("Upišite od 3 do 170 stepeni."); return false; } dodaj("kosi", { smer: ug, st: ug === "ka" ? 180 - g : 180 + g }); return true; }), dno(dugme("Ne znam, izmeriću ga", () => dodaj("kosi", { smer: ug, st: null }), "glavno rasiri"))];
        return [...naslov(`Kako ide dalje od zida ${w}?`, "Dodirnite pravac. Pogled je odozgo, žuto je novi zid."), planSlika(w), izbor([["90", "Ka prostoru", SLICICE["90"], "prav ugao"], ["270", "Od prostora", SLICICE["270"], "spoljni ugao"], ["180", "Nastavlja pravo", SLICICE["180"]], ["kosi", "Pod uglom", SLICICE.kosi], ...(l.length > 2 && !M.zatvoren(w) ? [["zat", "Zatvori prostoriju", SLICICE.zat, "spaja se sa zidom " + l[0]]] : [])], null, v => { if (v === "kosi") { ug = "ka"; crtaj(); } else dodaj(v); }), nizakRed()];
    }
    function ekranIzUgla(a) {
        const w = a[0], n = a[1], pl = M.plan(), sm = M.smerovi(w, n, pl), ima = k => !M.zauzet(pl[n].O, sm[k], pl) && !M.S().sobe.some(q => q.gr && q.gr.w === w && q.gr.n === n && q.gr.k === k), dodaj = (k, st) => poslezida(M.dodajGr(w, n, k, st, !!nizak)), l = Object.keys(sm).filter(ima).map(k => [k, { a: `Produži zid ${w}`, b: `Produži zid ${n}`, z: "Pregradni zid" }[k], SLICICE[k]]);
        if (nizak === null) return pitajVrstu(`Novi zid iz ugla ${w}-${n}`);
        return [...naslov(`Novi zid iz ugla ${w}-${n}`, "Dodirnite pravac. Pogled je odozgo, žuto je novi zid."), planSlika(w), izbor(l, null, k => dodaj(k)), M.ugaoTip(w, n) ? [h("p", { class: "merac-opis" }, `Pod uglom, od pravca zida ${w}:`), h("div", { class: "merac-cipovi" }, ...[30, 45, 60].map(g => dugme(g + "°", () => dodaj("u", g)))), ugaoPolje("Drugi ugao, stepeni", g => { if (!(g >= 5 && g <= 85)) { poruka("Upišite od 5 do 85 stepeni."); return false; } dodaj("u", g); return true; })] : [], nizakRed()].flat();
    }
    function ekranSobe() { const V = M.S().elementi.filter(e => (e.tip === "vrata" || e.tip === "otvorz") && !M.vezan(e.id) && e.pot !== false);
        return [...naslov("Kroz koja vrata se ulazi?", V.length ? "Druga prostorija se nastavlja iza tih vrata." : "Prvo dodajte vrata ili otvor na zid kroz koji se ulazi."), planSlika(), V.length ? izbor(V.map(e => [e.id, `${e.oz} ${M.nazEl(e)}`, ikona(e.tip), "zid " + e.zid]), null, id => { const w = M.novaSoba(id); cuvaj(); poslezida(w); }) : h("div", { class: "merac-cipovi" }, ...M.lz().map(w => dugme(`Zid ${w} ›`, () => idi("el:" + w))))]; }
    function ekranSpoja(w) { const q = M.krugovi().find(k => k.l.includes(w)); if (!q) return ekran(sad = tok().vise ? "plan" : "pregled"); const n1 = q.l[q.l.length - 1], IM = { D: ["Rasporedi razliku", "uglovi ostaju isti"], P: [`Prilagodi samo zid ${n1}`, "ostali se ne menjaju"], U: ["Ispravi nemerene uglove", "dužine ostaju"] }, nazad = () => { cuvaj(); trag.length = 0; idi(!tok().plan && !tok().star ? "plan" : "pregled", true); }, ugl = q.T.map((t, i) => "ug." + q.l[i] + q.l[i + 1]).find(k => M.km(k) && !M.km(k).k.m.length);
        return [...naslov("Zidovi se ne poklapaju", `Razmak je ${mmT(Math.round(q.gap))} mm na ${(q.obim / 1000).toFixed(1).replace(".", ",")} m obima. ` + (q.gap <= 30 ? "To je uobičajeno, slobodno spojite." : "Prvo proverite mere.")), planSlika(n1), h("div", { class: "merac-lista" }, ...(q.gap > 30 ? (q.sumnja || []).slice(0, 3).map(s => dugme(`Izmeri ponovo zid ${s.w} (trebalo bi oko ${mmT(Math.round(q.L[q.l.indexOf(s.w)] + s.za))})`, () => { povratak = sad; idi(`m:zid.${s.w}.sirina`); })) : []), ugl ? dugme("Izmeri uglove", () => { povratak = sad; idi("m:" + ugl); }) : null, ...q.pred.map(p => dugme(`${IM[p.k][0]}: ${IM[p.k][1]}`, () => { M.spoji(p.k, w); nazad(); }, "glavno")), !q.zatvoren && q.gap >= 40 ? dugme("Tu stvarno postoji kratak zid", () => poslezida(M.zatvori(n1))) : null)]; }

    // ---------- prolaz do kuhinje ----------
    function ekranProlaza() { const S = M.S();
        return [...naslov("Prolaz do kuhinje", "Nije obavezno. Dodajte redom, od ulaza: da li gotov element može da se unese."), izbor(Object.keys(PROLAZ).map(t => [t, PROLAZ[t], SLICICE[t]]), null, t => { let id; izmeni(() => { const q = M.S(); id = q.sledId++; const k = {}; for (const n in M.PRO[t].k) k[n] = { m: [], ok: false, iz: null, est: 0, drag: false }; q.prolaz.push({ id, tip: t, naziv: "", k }); }); povratak = "prolaz"; const x = M.red().find(q => q.p.startsWith(`pr.${id}.`)); idi("m:" + x.p); }, "tri"),
            ...S.prolaz.map(p => h("section", { class: "karta" }, h("b", {}, PROLAZ[p.tip]), tekst("Opis", p.naziv, v => izmeni(() => { p.naziv = v; })), p.tip === "lift" ? tekst("Nosivost, kg", p.kg, v => izmeni(() => { p.kg = broj(v); }), "number") : null, h("div", { class: "merac-lista" }, ...M.red().filter(x => x.p.startsWith(`pr.${p.id}.`)).map(redMere)), dugme("🗑 Obriši", () => { izmeni(() => { const q = M.S(); q.prolaz = q.prolaz.filter(y => y.id !== p.id); }); crtaj(); }, "tiho opasno"))), dno(dugme("✓ Gotovo", () => { trag.length = 0; idi("pregled", true); }, "glavno rasiri"))]; }
    function ekranPodesavanja() { const P = M.POD(), S = M.S(), pod = f => M.podesi(f), br = (t, k, min = 0) => tekst(t, P[k], v => pod(q => { q[k] = Math.max(min, broj(v)); }), "number");
        return [...naslov("Podešavanja merenja", "Važe za svako merenje na ovom uređaju."), h("section", { class: "karta" }, h("b", {}, "Laser"), izaberi("Laser je podešen da meri od", P.laser.podesen, [["zadnja", "zadnje strane"], ["prednja", "prednje strane"]], v => pod(q => { q.laser.podesen = v; })), izaberi("Uz zid naslanjate", P.laser.naslonjen, [["zadnja", "zadnju stranu"], ["prednja", "prednju stranu"]], v => pod(q => { q.laser.naslonjen = v; })), tekst("Dužina lasera, mm", P.laser.duzina, v => pod(q => { q.laser.duzina = broj(v); }), "number")),
            h("section", { class: "karta" }, h("b", {}, "Unos i provere"), izaberi("Kucam mere u", P.jed, [["mm", "milimetrima"], ["cm", "centimetrima"]], v => pod(q => { q.jed = v; })), br("Upozori kad se mere razlikuju više od, mm", "tol"), stiklir("Ravna kuhinja: meri se i širina napred, 600 mm od zida", P.s600, v => pod(q => { q.s600 = v; })), stiklir("Visina svakog zida posebno", !!P.visSve, v => pod(q => { q.visSve = v; })), stiklir("Visina pločica posebno levo i desno", P.dvaP, v => pod(q => { q.dvaP = v; })), br("Debljina pločica sa lepkom, mm", "deb", 1), br("Zazor oko svakog objekta, mm", "zazor")),
            h("section", { class: "karta" }, h("b", {}, "Ovo merenje"), o.motorHtml ? tekst("Kupac", S.klijent, v => izmeni(() => { M.S().klijent = v; })) : null, tekst("Prostorija", S.prostorija, v => izmeni(() => { M.S().prostorija = v; })), tekst("Datum", S.datum, v => izmeni(() => { M.S().datum = v; }), "date"), tekst("Budući pod se diže za, mm", S.pod, v => izmeni(() => { M.S().pod = broj(v); }), "number")),
            h("details", { class: "merac-jos" }, h("summary", {}, "Veličine utičnica, prekidača i cevi"), ...P.kat.map((k, i) => h("div", { class: "merac-kat" }, h("select", { "aria-label": "Vrsta", onchange: ev => pod(q => { q.kat[i].tip = ev.target.value; }) }, ...["uticnica", "prekidac", "trofazna", "led", "tv", "aspirator", "ventilacija"].map(t => h("option", { value: t, ...(t === k.tip ? { selected: true } : {}) }, M.T[t].ime))), h("input", { value: k.ime, "aria-label": "Naziv", onchange: ev => pod(q => { q.kat[i].ime = ev.target.value; }) }), ...["w", "h", "viri"].map(f => h("input", { type: "number", value: k[f], title: { w: "Širina", h: "Visina", viri: "Koliko viri" }[f], "aria-label": { w: "Širina", h: "Visina", viri: "Koliko viri" }[f], onchange: ev => pod(q => { q.kat[i][f] = broj(ev.target.value); }) })), h("select", { "aria-label": "Šta sme preko", onchange: ev => pod(q => { q.kat[i].zona = ev.target.value; }) }, ...M.ZON.map(([a, t]) => h("option", { value: a, ...(a === k.zona ? { selected: true } : {}) }, t))), dugme("✕", () => { pod(q => q.kat.splice(i, 1)); crtaj(); }))), dugme("＋ Dodaj veličinu", () => { pod(q => q.kat.push({ tip: "uticnica", ime: "Nova", w: 80, h: 80, viri: 10, zona: "otvor" })); crtaj(); }), dugme("Vrati početne veličine", () => { M.vratiKat(); crtaj(); })),
            dno(dugme("✓ Gotovo", () => { trag.length = 0; idi("pregled", true); }, "glavno rasiri"))]; }

    // ---------- kraj ----------
    function ekranPregleda() {
        const S = M.S(), fali = mere().filter(x => !M.gotova(x)), up = M.provere(), kr = M.krugovi(), l = M.lz();
        const uvoz = h("input", { type: "file", accept: ".json,application/json", hidden: true, onchange: async ev => { try { const q = JSON.parse(await ev.target.files[0].text()), m = q.merenje || q; if (m.format !== "mist-prostor" || !m.zidovi || !m.zidovi.A || !m.zidovi.A.sirina || !Array.isArray(m.elementi)) throw new Error("ovo nije fajl merenja"); if (!confirm("Zameniti merenje koje je sada otvoreno?")) return; M.ucitaj(m, q.slike || {}); tok(); M.S().zavrseno = false; cuvaj(); trag.length = 0; idi("pregled", true); } catch (g) { poruka("Fajl nije učitan: " + g.message); } } });
        return [...naslov(...((!fali.length && o.krajUput && o.krajUput()) || [fali.length ? "Još malo" : "✓ Prostor je izmeren", fali.length ? "Dodirnite meru koja fali." : "Proverite crteže. Dodirnite zid ili nešto na njemu ako treba izmena."])),
            fali.length ? h("div", { class: "merac-lista" }, ...fali.map(redMere)) : null, ...kr.map(k => h("div", { class: "merac-pitanje" }, h("p", {}, `Zidovi ${k.l[k.l.length - 1]} i ${k.l[0]} se ne poklapaju.`), dugme("Reši ›", () => idi("sp:" + k.l[0])))), up.length ? h("div", { class: "merac-pitanje" }, h("b", {}, "⚠ Proverite"), ...up.map(q => h("p", {}, naVi(q.t).replace(" U pogledu odozgo klikni „Uskladi“.", "")))) : null,
            l.length > 1 ? planSlika() : null, ...l.map(w => h("section", { class: "karta merac-zid" }, zidSlika(w, e => idi("e:" + e.id)), h("div", { class: "red" }, dugme(`✎ Mere zida ${w}`, () => idi("z:" + w)), dugme("＋ Dodaj na zid", () => idi("el:" + w)), dugmeSlika(w)), slikaZida(w))),
            h("details", { class: "merac-jos" }, h("summary", {}, "Još: zidovi, prostorije, prolaz, podešavanja"), h("div", { class: "merac-lista" }, dugme("＋ Još zidova", () => { tok().vise = 1; delete tok().plan; idi("plan"); }), dugme("＋ Prostorija kroz vrata", () => idi("soba")), dugme("🚪 Prolaz do kuhinje", () => idi("prolaz")), dugme("⚙ Podešavanja merenja", () => idi("podes")), ...(o.jos || []).map(([t, f]) => dugme(t, f)), dugme("💾 Sačuvaj kao fajl", () => o.sacuvajFajl(M.zapis(), `Merenje ${S.klijent || "bez imena"} ${S.datum}`)), h("label", { class: "dugme" }, "📂 Otvori fajl", uvoz), M.imaNazad() ? dugme("↶ Poništi poslednju izmenu", () => { M.ponisti(); cuvaj(); crtaj(); }) : null, dugme("🗑 Počni novo merenje", () => { if (!confirm("Obrisati sve mere na ovom ekranu i početi ispočetka?")) return; M.ucitaj(null, {}); if (o.klijent) M.S().klijent = o.klijent; cuvaj(); trag.length = 0; idi("oblik", true); }, "opasno"))),
            dno(dugme(o.krajDugme || (o.pitanja ? "✓ Gotovo, koristi mere ›" : "✓ Gotovo"), zavrsi, "glavno rasiri"))].flat();
    }
    async function zavrsi(ev) {
        const n = mere().filter(x => !M.gotova(x)).length; if (n && !confirm(`Fali mera: ${n}. Na crtežu će biti isprekidano. Ipak završiti?`)) return;
        ev.currentTarget.disabled = true; const j = M.zapis(!n);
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
        const svi = { drugo: ekranDrugo, zi: ekranZidic, e: ekranElementa, z: detaljiZida, plan: ekranPlana, nz: ekranNovogZida, gr: ekranIzUgla, soba: ekranSobe, sp: ekranSpoja, prolaz: ekranProlaza, podes: ekranPodesavanja, pregled: ekranPregleda, zidovi: ekranZidova, q: ekranPitanja };
        if (svi[v]) return svi[v](a);
        if (v === "oblik") { const sadO = !S.pocet ? null : tok().vise && S.oblik === "ravna" ? "drugacije" : S.oblik === "G" ? "G-" + S.ugao : S.oblik;
            return [...naslov("Kakav je prostor?", "Dodirnite sliku koja liči na prostor. Pogled je odozgo, žuto je kuhinja ili ormar."), izbor([["ravna", "Ravno", SLICICE.ravna, "jedan zid"], ["G-levo", "Ugao levo", SLICICE["G-levo"], "L"], ["G-desno", "Ugao desno", SLICICE["G-desno"], "L"], ["P", "Tri zida", SLICICE.P, "П"], ["drugacije", "Drugačije", SLICICE.drugacije, "zidove dodajete sami"]], sadO, q => { izmeni(() => { const s = M.S(), t = tok(); if (q === "drugacije") { s.oblik = "ravna"; t.vise = 1; delete t.plan; } else { const [ob, u] = q.split("-"); s.oblik = ob; if (u) s.ugao = u; if (!s.dod.length) delete t.vise; } s.pocet = true; }); dalje(); })]; }
        if (v === "krajevi") { const red = s => { const w = krajnji(s), im = s === "L" ? "Sa leve strane" : "Sa desne strane"; return [h("p", { class: "merac-opis" }, h("b", {}, im), " je:"), izbor([["zid", "Zid", SLICICE.zid], ["slobodan", "Slobodno", SLICICE.slobodan]].map(q => { const t = q.slice(); if (s === "R") t[2] = t[2].replace("<svg ", "<svg style=\"transform:scaleX(-1)\" "); return t; }), M.krajZ(w, s), q => { izmeni(() => M.postaviKraj(w, s, q)); crtaj(); })]; };
            return [...naslov("Šta je sa strane?", "Za svaku stranu dodirnite zid ili slobodno, pa „Dalje“. Pogled je odozgo."), ...red("L"), ...red("R"), dno(dugme("✓ Dalje", () => { oznaci("krajevi"); dalje(); }, "glavno rasiri"))]; }
        if (v === "plima") return [...naslov("Ima li već pločica na zidovima?", "Dodirnite odgovor. Ako ih ima, merite na pločicama, a debljina se dodaje sama."), izbor([["ne", "Nema", SLICICE.nema], ["da", "Ima", SLICICE.pojas]], tok().plima ? tok().pl ? "da" : "ne" : null, q => { const t = tok(); t.plima = 1; t.pl = q === "da" ? 1 : 0; if (q === "ne") izmeni(() => { for (const w of M.kz()) { const z = M.S().zidovi[w]; z.pl.on = false; z.boc.L.on = z.boc.R.on = false; } }); cuvaj(); dalje(); })];
        if (v === "pl") { const p = S.zidovi[a].pl, sadP = !tok()["pl" + a] && !p.on ? null : !p.on ? "nema" : p.odPoda && p.doPlafona ? "do plafona" : p.odPoda ? "od poda" : "pojas";
            return [...naslov(`Kakve su pločice na zidu ${a}?`, "Dodirnite sliku koja odgovara. Važe samo pločice koje već stoje.", a), izbor([["nema", "Nema", SLICICE.nema], ["pojas", "Pojas", SLICICE.pojas], ["od poda", "Od poda", SLICICE["od poda"]], ["do plafona", "Do plafona", SLICICE["do plafona"]]], sadP, q => { izmeni(() => { const z = M.S().zidovi[a].pl; z.on = q !== "nema"; z.odPoda = q === "od poda" || q === "do plafona"; z.doPlafona = q === "do plafona"; }); oznaci("pl" + a); dalje(); })]; }
        if (v === "bp") { const w = krajnji(a), im = a === "L" ? "levom" : "desnom"; return [...naslov(`Ima li pločica i na ${im} bočnom zidu?`, "Dodirnite odgovor. Njihova debljina sužava prostor za kuhinju."), izbor([[false, "Nema", SLICICE.nema], [true, "Ima", SLICICE.pojas]], tok()["bp" + a] ? S.zidovi[w].boc[a].on : null, q => { izmeni(() => { M.S().zidovi[w].boc[a].on = q; }); oznaci("bp" + a); dalje(); })]; }
        return ekranPregleda();
    }
    function crtaj() {
        stani(); ekranMere.laser = null; const sk = crtaj.id === sad ? telo.scrollTop : 0, d = ekran(sad); crtaj.id = sad;
        telo.replaceChildren(...d.flat().filter(x => x != null)); telo.scrollTop = sk; for (const c of [...telo.children]) if (c.classList.contains("merac-dno")) telo.append(c);
        const pi = sledeceIme(); if (pi) { let dn = telo.querySelector(":scope > .merac-dno"); if (!dn) { dn = dno(); telo.append(dn); } dn.append(h("p", { class: "merac-posle" }, "Posle ovoga: ", h("b", {}, pi))); }
        // računar: crtež levo, uputstvo i unos desno; na telefonu isti redosled kao i do sada (merac-desno je tada providan)
        const slika = /^(m|trid|el|e|z|plan|nz|gr|soba|sp)(:|$)/.test(sad) && [...telo.children].find(c => c.matches(".merac-slika, .merac-zidslika, .zid-merenja") || c.querySelector(":scope > .zid-merenja"));
        telo.classList.toggle("dve-kolone", !!slika);
        if (slika) { const d = h("div", { class: "merac-desno" }), svi = [...telo.children], n = svi.indexOf(slika); svi.forEach((c, j) => { if (c === slika) return; if (j < n) c.classList.add("pre-slike"); d.append(c); }); slika.classList.add("merac-levo"); telo.append(d); }
        if (sad.startsWith("m:") && crtaj.akt !== sad && !(o.laser.povezan() && matchMedia("(pointer: coarse)").matches)) { const u = telo.querySelector("input.merac-aktivno"); if (u) { ekranMere.samo = true; u.focus(); u.select(); ekranMere.samo = false; } }   // mera je odmah aktivna; sa laserom na telefonu tastatura ne iskače
        crtaj.akt = sad;
        const l = redosled(), i = l.indexOf(sad), ukupno = l.length; if (i >= 0) crtaj.i = i; const gl = zapisZ ? 1 : Math.min(1, ((crtaj.i || 0) + 1) / ukupno);
        const mx = i < 0 && sad.startsWith("m:") ? M.km(sad.slice(2)) : null, ke = mx && mx.e ? M.koteEl(M.nadji(mx.e)).filter(q => !q.d.opc) : [], ki = ke.findIndex(q => q.p === mx.p);
        o.vrh(zapisZ ? "još malo" : i >= 0 ? `${i + 1} od ${ukupno}` : ki >= 0 ? `mera ${ki + 1}/${ke.length}` : "", gl, trag.length > 0);
    }
    const pre = o.naMeru(mm => { if (!telo.isConnected) { o.naMeru(pre); return; } if (ekranMere.laser) ekranMere.laser(mm); else poruka("📡 " + mmT(mm) + " mm: prvo izaberite šta merite."); });
    const l0 = redosled(); sad = l0.find(x => !gotov(x)) || "pregled"; if (tok().star && !M.faliZid().length) sad = "pregled";
    const pola = M.S().elementi.find(e => e.pot === false); if (pola) { const x = M.koteEl(pola).find(q => !q.d.opc && !M.gotova(q)); if (x) sad = "m:" + x.p; }   // prekinuto usred prozora, utičnice…: ista mera
    crtaj();
    return { osvezi: () => crtaj(), nazad: () => { stani(); if (!trag.length) return false; if (zapisZ) { const f = Object.keys(odg).pop(); if (f) delete odg[f]; } sad = trag.pop(); if (ug) { ug = null; } crtaj(); return true; }, zatvori: () => { stani(); cuvaj(); o.naMeru(pre); }, M, sad: () => sad };
}
