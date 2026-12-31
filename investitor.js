// 🔗 Link za investitora: 3D prikaz bez prijave. Podaci o nameštaju su u samom linku (posle #) – ne čuvaju se na serveru.
// U linku su samo oblik, dezeni i prostorija: bez cena, imena kupca, telefona, adrese i okova.
import { stablo } from "./pregled3d.js";
import { godS } from "./spoljni.js";
import { prikazKupca, odvodAspiratora } from "./kupac3d.js";
import { ISPRAVNA_BAZA, ISPRAVAN_ID, izKoda, uKod, posaljiUBazu, tekstIzbora } from "./dezenkupca.js";

// link važi 30 dana od pravljenja (traženo 23.12.); linkovi poslati pre toga nemaju datum i ne ističu
export const DANA_LINKA = 30; const DAN = 864e5;
export const rokLinka = (dan = Math.floor(Date.now() / DAN)) => new Date((dan + DANA_LINKA) * DAN);   // poslednji dan važenja
const VERZIJA_LINKA = 1, mm = v => Math.round(v * 10), cm = v => v / 10, r3 = v => Math.round(v * 1000) / 1000;
const uB64 = b => { let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const izB64 = t => { let s = t.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const kroz = async (b, tok) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(tok)).arrayBuffer());

// naziv ploče i elementa: prikaz po njemu prepoznaje rernu, sudoperu, fioke…; ime projekta (može biti ime kupca) se ne šalje
const cistNaziv = t => /^mist |kuhinja .*–|–.*kuhinja/i.test(t || "") ? "kuhinja" : String(t || "").slice(0, /niše:/.test(t || "") ? 130 : 60);
const PLAN_E = ["x", "sirina", "hasSink", "ploca", "plocaStrana", "plocaOdIvice", "plocaX", "sudX", "popupX", "vitrina", "sporet", "prazno", "masina", "samostojeca", "kanta", "ugao", "slepoCm", "slepoDesno", "sarke", "frizVisina"];
const planZaLink = p => p && { opcije: { ploca: (p.opcije || {}).ploca, plocaTip: (p.opcije || {}).plocaTip, rucice: (p.opcije || {}).rucice, popupSuko: (p.opcije || {}).popupSuko && !p.popupCeka || undefined, led: (p.opcije || {}).led === false ? false : undefined },
    zidovi: (p.zidovi || []).map(z => ({ kljuc: z.kljuc, donjiRed: (z.donjiRed || []).map(e => ({ ...Object.fromEntries(PLAN_E.filter(k => e[k] != null && (e[k] !== false || k === "slepoDesno" && e.ugao)).map(k => [k, e[k]])), ...(/frižider/i.test(e.naziv || "") ? { naziv: "frižider" } : {}) })) })) };

// boje zidova za link: dekorativna slika se smanji (do 160 px) da link ostane što kraći
async function bojeZaLink(bz) {
    if (!bz || !Object.keys(bz).length) return undefined; const out = {}, gotove = new Map();
    const mala = async src => { const i = new Image(); i.src = src; await i.decode(); const k = Math.min(1, 160 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(i.naturalWidth * k)); c.height = Math.max(1, Math.round(i.naturalHeight * k));
        const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, c.width, c.height); const w = c.toDataURL("image/webp", 0.45), j = c.toDataURL("image/jpeg", 0.5); return /^data:image\/webp/.test(w) && w.length < j.length ? w : j; };
    const niz = [];                                                          // ista slika na više zidova ide u link jednom
    for (const [k, b] of Object.entries(bz)) { if (!b) continue; const q = { boja: b.boja }; if (b.slika) try { if (!gotove.has(b.slika)) gotove.set(b.slika, niz.push(await mala(b.slika)) - 1); Object.assign(q, { s: gotove.get(b.slika), cm: b.cm, odnos: b.odnos }); } catch (e) { } out[k] = q; }
    return { z: out, s: niz };
}
const bojeIzLinka = b => b && b.z ? Object.fromEntries(Object.entries(b.z).map(([k, q]) => [k, { boja: q.boja, cm: q.cm, odnos: q.odnos, slika: q.s >= 0 ? (b.s || [])[q.s] : undefined }])) : null;

// iz = { podaci, dezenZa }, o = opcije prikaza za kupca → niz bajtova za link
export async function spakuj(iz, o = {}, naslov = "Kuhinja") {
    const lista = stablo(iz.podaci), smer = new Map(lista.map(g => [g.id, g.f])), reci = [], rec = t => { let i = reci.indexOf(t); if (i < 0) i = reci.push(t) - 1; return i; };
    const dez = [], dezI = d => { if (!d) return -1; let i = dez.findIndex(q => q.d === d); if (i < 0) i = dez.push({ d }) - 1; return i; };
    const gI = new Map(iz.podaci.grupe.map((g, i) => [g.id, i]));
    const grupe = iz.podaci.grupe.map(g => { const f = smer.get(g.id) || g.f || null, si = g.el && g.el.info && g.el.info.sipke; const eS = g.el || g.elM, sS = eS ? { levo: 2, desno: 3 }[eS.sarke] || 1 : 0;   // izabrane šarke idu i u link (30.12.): 1 = korpus iz programa, 2 levo, 3 desno
        const red = [rec(cistNaziv(g.naziv)), g.rod == null || !gI.has(g.rod) ? -1 : gI.get(g.rod), f ? [r3(f[0]), r3(f[1])] : 0, g.el && g.el.kljuc ? rec(String(g.el.kljuc)) : -1, ...(si && si.length ? [si.map(q => [mm(q.duzina), mm(q.z), ...(q.x != null ? [mm(q.x)] : [])])] : g.bezRucki ? [0] : []), ...(g.bezRucki ? [1] : [])];
        if (sS) { while (red.length < 6) red.push(0); red.push(sS); } return red; });
    const reda = iz.podaci.ploce.map(x => {
        const A = (x.p && x.p[0]) || [], B = (x.p && x.p[1]) || null, t = A.map(q => q.map(mm)); let oblik;
        const mn = [0, 1, 2].map(i => Math.min(...A.concat(B || []).map(q => q[i]))), mx = [0, 1, 2].map(i => Math.max(...A.concat(B || []).map(q => q[i]))), kutija = B && A.length === 4 && B.length === 4 && A.concat(B).every(q => q.every((v, i) => Math.abs(v - mn[i]) < 0.02 || Math.abs(v - mx[i]) < 0.02));
        if (kutija) { const osa = [0, 1, 2].find(i => A.every(q => Math.abs(q[i] - A[0][i]) < 0.02)); oblik = osa == null ? null : [osa, Math.abs(A[0][osa] - mx[osa]) < 0.02 ? 1 : 0, ...mn.map(mm), ...mx.map((v, i) => mm(v) - mm(mn[i]))]; }
        if (!oblik) oblik = [3, t.flat(), B ? B[0].map((v, i) => mm(v) - mm(A[0][i])) : 0];
        const gx = x.gx || (godS(x.src) ? "s" : ""), god = o.godPloce && o.godPloce(x);
        return [gI.has(x.g) ? gI.get(x.g) : -1, rec(cistNaziv(x.naziv)), rec(x.vrsta || ""), dezI(iz.dezenZa(x)), god ? god.map(r3) : gx === "s" ? 1 : 0, oblik[0] === 3 ? x.mere.map(mm) : 0, ...oblik]; });
    // kutije po kolonama (razlika od prethodne ploče): kraći link; ostali oblici ceo red
    const kut = reda.filter(q => q[6] !== 3).sort((a, b) => a[0] - b[0]), KOL = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13], RAZ = new Set([0, 8, 9, 10]);
    const ploce = [KOL.map(k => { let pre = 0; return kut.map(q => { const v = q[k]; if (!RAZ.has(k)) return v; const d = v - pre; pre = v; return d; }); }), reda.filter(q => q[6] === 3)];
    const p = o.prostor || null, pr = p && { visina: p.visina, prozori: p.prozori, plocice: p.plocice, skica: p.skica, izbocine: (p.izbocine || []).length ? p.izbocine : undefined, niski: Object.keys(p.niski || {}).length ? p.niski : undefined, mereno: p.mereno || undefined, zidovi: p.zidovi && p.zidovi.map(z => ({ kljuc: z.kljuc, duzina: z.duzina, pocetak: z.pocetak, pravac: z.pravac, normala: z.normala })) };
    const u = o.uredjaji || null, sadrzaj = { v: VERZIJA_LINKA, n: naslov, t: Math.floor(Date.now() / DAN), bz: await bojeZaLink(o.bojeZidova), r: reci, g: grupe, p: ploce, pr, pl: planZaLink(o.plan), up: planZaLink(o.uredjajiPlan), ru: o.rucke !== false, rm: o.ruckaMasine || undefined, rv: o.ruckeVidljive !== false, ps: o.push ? 1 : undefined, dl: o.diht || undefined, lb: o.ledBoja || undefined, ll: o.led0 && o.led0.boja ? { boja: o.led0.boja, bojaTekst: o.led0.bojaTekst || "" } : undefined, ii: o.instalacije || undefined, ib: o.izborId || undefined, oa: (o.odvod !== undefined ? o.odvod : odvodAspiratora((o.projekat || {}).mere)) || undefined, u: u && { sudopera: u.sudopera, ploca: u.ploca, plocaTip: u.plocaTip, rucice: u.rucice },
        d: dez.map(({ d }) => ({ s: d.s, v: d.v, slika: d.slika, img: d.slika ? undefined : d.img, isecak: d.isecak, n: /gloss|sjaj|\bPG\b|\bHG\b|high/i.test(`${d.s} ${d.n}`) ? "sjaj" : undefined })) };
    return uB64(await kroz(new TextEncoder().encode(JSON.stringify(sadrzaj)), new CompressionStream("deflate-raw")));
}
const MERE_PR = { uticnica: [8, 8], dupla: [15, 8], prekidac: [8, 8], tv: [8, 8], trofazna: [10, 10], led: [4, 4], voda: [20, 12], odvod: [6, 6] };
const izInstalacija = ii => { const k = {}, st = (z, q) => (k[z] = k[z] || []).push(q); for (const [z, , , , , , vr, ra] of ii.z) { for (const [x, w, h] of vr || []) st(z, ["vrata", x, x + w, 0, h, 0]); for (const [x, w, h, o] of ra || []) st(z, ["radijator", x, x + w, o, o + h, 10]); }
    for (const [z, x, v, vrsta] of ii.t || []) { const m = MERE_PR[vrsta]; if (m) st(z, [vrsta === "dupla" ? "uticnica" : vrsta, x - m[0] / 2, x + m[0] / 2, v - m[1] / 2, v + m[1] / 2, 1]); } return { k }; };
export async function raspakuj(kod) {
    const s = JSON.parse(new TextDecoder().decode(await kroz(izB64(kod), new DecompressionStream("deflate-raw"))));
    if (s.v !== VERZIJA_LINKA) throw new Error("nepoznata verzija linka");
    const id = i => i < 0 ? null : "g" + i, dez = s.d.map(d => ({ ...d, n: d.n || "" })), dz = new Map(), god = new Map();
    const grupe = s.g.map(([n, rod, f, k, si, br, sS], i) => { const sarke = [null, null, "levo", "desno"][sS] || null; return { id: id(i), naziv: s.r[n], rod: id(rod), ...(f ? { front: f } : {}), ...(br ? { bezRucki: true } : {}), ...(k >= 0 || si ? { el: { kljuc: k >= 0 ? s.r[k] : "", sarke, info: { sipke: (si || []).map(([d, z, x]) => ({ duzina: cm(d), z: cm(z), ...(x != null ? { x: cm(x) } : {}) })) } } } : sS ? { elM: { sarke } } : {}) }; });
    const [kol, celi] = s.p, KOL = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13], zbir = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], RAZ = new Set([0, 8, 9, 10]);
    const kut = (kol[0] || []).map((_, i) => { const q = []; KOL.forEach((k, j) => { q[k] = RAZ.has(k) ? (zbir[k] += kol[j][i]) : kol[j][i]; }); q[5] = [q[11], q[12], q[13]]; return q; });
    const ploce = [...kut, ...celi].map(([g, n, vr, d, gd, mere, osa, ...q]) => {
        let A, B; if (osa === 3) { const [t, dod] = q; A = []; for (let i = 0; i < t.length; i += 3) A.push([cm(t[i]), cm(t[i + 1]), cm(t[i + 2])]); B = dod ? A.map(a => a.map((v, i) => v + cm(dod[i]))) : null; }
        else { const [plus, x, y, z, a, b, c] = q, mn = [x, y, z], mx = [x + a, y + b, z + c], [e, f] = [0, 1, 2].filter(i => i !== osa), strana = p => [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => { const r = [0, 0, 0]; r[osa] = cm((p ? mx : mn)[osa]); r[e] = cm((u ? mx : mn)[e]); r[f] = cm((v ? mx : mn)[f]); return r; }); A = strana(plus); B = strana(!plus); }
        const x = { g: id(g) || "0", p: B ? [A, B] : [A], iv: {}, naziv: s.r[n], vrsta: s.r[vr], kant: {}, mere: [...mere].sort((a, b) => b - a).map(cm), src: {}, gx: gd === 1 ? "s" : undefined }; if (d >= 0) dz.set(x, dez[d]); if (Array.isArray(gd)) god.set(x, gd); return x; });
    if (s.pr && !s.pr.mereno && s.ii && Array.isArray(s.ii.z)) s.pr.mereno = izInstalacija(s.ii);   // link napravljen pre 31.12.: vrata i priključci su u njemu već zbog dugmeta „Instalacije“
    return { naslov: s.n, dan: Number.isFinite(s.t) ? s.t : null, podaci: { ploce, grupe }, opcije: { naziv: s.n, dezenZa: x => dz.get(x) || null, godPloce: x => god.get(x) || null, prostor: s.pr, plan: s.pl, uredjajiPlan: s.up, rucke: s.ru, ruckaMasine: s.rm || null, ruckeVidljive: s.rv, uredjaji: s.u || {}, odvod: s.oa || null, push: !!s.ps, diht: s.dl || null, ledBoja: s.lb || null, led0: s.ll || null, instalacije: s.ii && Array.isArray(s.ii.z) ? s.ii : null, izborId: s.ib || null, bojeZidova: bojeIzLinka(s.bz) } };
}

// 📤 izbor dezena ide majstoru: pravo u projekat (mala baza), a uvek može i porukom sa linkom koji pokazuje izbor
async function posaljiIzbor(mesto, m, i, { izbor, svi, ima }) {
    const sta = tekstIzbora(izbor, ima, svi), redovi = Object.entries(izbor).map(([k, d]) => [i, k, d]), link = location.href.split("#")[0] + location.hash.replace(/&d=[\w-]*/, "") + "&d=" + uKod(redovi), tekst = `Izbor dezena – ${m.naslov}:\n${sta.map(t => "• " + t).join("\n")}\n\nKako izgleda:\n${link}`;
    const el = (t, x, k) => { const e = document.createElement(t); if (x) e.textContent = x; if (k) e.className = k; return e; }, omot = el("div", "", "kd-poslato"), karta = el("div"), stanje = el("p"), lista = el("ul"); omot.append(karta); lista.append(...sta.map(t => el("li", t))); stanje.setAttribute("role", "status");
    const dug = (t, k, f) => { const b = el("button", t, k); b.type = "button"; b.onclick = f; return b; }, veza = (t, u) => { const a = el("a", t); a.href = u; a.target = "_blank"; a.rel = "noopener"; return a; };
    const poruke = glavno => [navigator.share ? dug("📤 Pošalji porukom", glavno, () => navigator.share({ title: "Izbor dezena", text: tekst }).catch(() => { })) : null, veza("Viber", "viber://forward?text=" + encodeURIComponent(tekst)), veza("WhatsApp", "https://wa.me/?text=" + encodeURIComponent(tekst)), dug("📋 Kopiraj poruku", navigator.share ? "" : glavno, async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(tekst); b.textContent = "✓ Kopirano"; } catch (g) { const p = el("textarea"); p.value = tekst; karta.append(p); p.select(); document.execCommand("copy"); p.remove(); b.textContent = "✓ Kopirano"; } })].filter(Boolean);
    const kraj = dug("Zatvori", "", () => omot.remove()), pisi = (naslov, t, dug) => { stanje.textContent = t; karta.replaceChildren(el("h3", naslov), stanje, lista, ...dug, kraj); }; mesto.append(omot);
    let baza = null; if (ISPRAVAN_ID.test(m.opcije.izborId || "")) try { baza = (await (await fetch("podaci/baza-izbora.json", { cache: "no-cache" })).json()).projekat; } catch (e) { }
    if (!ISPRAVNA_BAZA.test(baza || "")) { pisi("📤 Pošaljite izbor majstoru", "Izaberite kako šaljete poruku:", poruke("kd-glavno")); return; }
    const salji = async () => { pisi("📤 Šaljem izbor…", "Sačekajte trenutak.", []); try { await posaljiUBazu(baza, m.opcije.izborId, uKod(redovi.map(q => [0, q[1], q[2]]))); pisi("✓ Izbor je poslat majstoru", "Ako se predomislite, promenite dezen i pošaljite ponovo. Važi poslednji izbor.", []); }
        catch (e) { console.error(e); pisi("⚠ Izbor nije poslat", "Pokušajte ponovo ili ga pošaljite porukom:", [dug("↻ Pokušaj ponovo", "kd-glavno", salji), ...poruke("")]); } }; await salji();
}
// stranica koju otvara investitor (investitor.html#k=…)
async function otvori() {
    const mesto = document.querySelector("#mesto"), kratak = (location.hash.match(/[#&]m=([a-z0-9]+)/) || [])[1]; let kod = (location.hash.match(/[#&]k=([\w.-]+)/) || [])[1];
    const greska = t => { mesto.className = "inv-greska"; mesto.textContent = t; };
    if (kratak) {                                                           // kratak link: model stoji na maloj stranici projekta (linkovi.js) dok se projekat ne završi
        try { const vl = /^([\w-]+)\.github\.io$/.exec(location.hostname), mesto3d = /[#&]r=1/.test(location.hash) ? `https://raw.githubusercontent.com/${vl ? vl[1] : "stamenovmilan"}/mist-3d/main` : "/mist-3d";   // r=1: „mist-3d“ nema svoju internet stranicu, model se čita pravo iz javnog repozitorijuma
            const r = await fetch(`${mesto3d}/${kratak}/m.txt?v=${(location.hash.match(/[#&]v=([a-z0-9]+)/) || [])[1] || ""}`, { cache: "no-cache" }); if (r.status === 404) { greska("Ovaj link više nije aktivan. Zamolite majstora da vam pošalje nov."); return; } if (!r.ok) throw new Error(r.status); kod = (await r.text()).trim(); }
        catch (e) { greska("Nema veze sa internetom. Proverite vezu, pa otvorite link ponovo."); return; }
    }
    if (!kod) { greska("Link nije ceo. Zamolite majstora da ga pošalje ponovo."); return; }
    if (typeof DecompressionStream === "undefined") { greska("Pregledač je zastareo. Otvorite link u novijem Chrome-u ili Safariju."); return; }
    try {
        let modeli = []; for (const k of kod.split(".")) modeli.push(await raspakuj(k)); const { dan } = modeli[0];   // zbirni link: modeli odvojeni tačkom
        if (modeli.length > 1) modeli = modeli.filter(m => m.naslov !== "Sve zajedno");   // stariji linkovi: kupac bira jedan po jedan (28.12.)
        if (!kratak && dan != null && Date.now() >= (dan + DANA_LINKA + 1) * DAN) { greska(`Link je istekao ${rokLinka(dan).toLocaleDateString("sr-RS")} Zamolite majstora da vam pošalje nov.`); return; }
        const uput = matchMedia("(pointer: coarse)").matches ? "Prevucite prstom: okretanje · dodirnite vrata, fioku ili uređaj: otvaranje · dva prsta: zum" : "Prevucite mišem: okretanje · klik na vrata, fioku ili uređaj: otvaranje · točkić: zum · desni taster: pomeranje";
        const izLinka = izKoda((location.hash.match(/&d=([\w-]+)/) || [])[1]), kljuc = kratak || kod.length + "-" + kod.slice(-24);
        const pokazi = m => { const i = modeli.indexOf(m), moj = izLinka.filter(q => q[0] === i), el = prikazKupca(m.podaci, { dezeniKupca: { kljuc: `${kljuc}:${i}`, pocetni: moj.length ? Object.fromEntries(moj.map(([, k, d]) => [k, d])) : null, posalji: q => posaljiIzbor(el, m, i, q) }, detalji: m.podaci.grupe.some(g => /cipelar/i.test(g.naziv)) ? "cipelar" : true, detaljiVidljivi: false, ...m.opcije }), u = document.createElement("p"); u.className = "k3-uputstvo"; u.textContent = uput; el.append(u);   // sklonjen prikaz se sam gasi (kupac3d.js), pa se svaki put pravi nov
            document.title = `${m.naslov} – 3D prikaz`; document.querySelector("#naslov").textContent = m.naslov; mesto.className = ""; mesto.replaceChildren(el); };
        if (modeli.length > 1) {                                             // više projekata: prvo sličice sa nazivima, pa jedan po jedan i nazad (korisnik 28.12.)
            const nazad = document.createElement("button"), slike = new Map(); let otvoren = null, radi = null; nazad.type = "button"; nazad.className = "inv-nazad"; nazad.textContent = "‹ Nazad"; nazad.onclick = () => history.back(); document.querySelector(".inv-vrh").prepend(nazad);
            const izbor = document.createElement("div"); izbor.className = "inv-kartice"; const karte = modeli.map((m, i) => { const b = document.createElement("button"), im = document.createElement("span"), t = document.createElement("b"); b.type = "button"; im.className = "inv-slicica"; im.textContent = "Pravim sličicu…"; t.textContent = m.naslov; b.append(im, t); b.onclick = () => { history.pushState({ model: i }, ""); prikazi(i); }; izbor.append(b); return im; });
            const slicice = async () => { if (radi) return; radi = {}; const moj = radi;                                    // jedna po jedna; staju kad se projekat otvori
                for (let i = 0; i < modeli.length && radi === moj; i++) { if (slike.has(i)) continue; const m = modeli[i], ok = document.createElement("div"); ok.className = "inv-pravi"; let el = null;
                    try { el = prikazKupca(m.podaci, { detalji: false, ...m.opcije }); ok.append(el); document.body.append(ok); moj.stani = () => el.k3.zatvori(); const b = await el.k3.gotovaSlika(); if (b) { const g = new Image(); g.alt = ""; g.src = URL.createObjectURL(b); await g.decode(); slike.set(i, g); karte[i].replaceChildren(g); } else if (radi === moj) karte[i].textContent = "3D prikaz"; }
                    catch (e) { console.warn(e); karte[i].textContent = "3D prikaz"; } finally { if (el) el.k3.zatvori(); ok.remove(); } }
                if (radi === moj) radi = null; };
            const prikazi = i => { if (radi) { const r = radi; radi = null; if (r.stani) r.stani(); } otvoren = i; nazad.hidden = i == null; if (i != null) { pokazi(modeli[i]); return; } document.title = "3D prikaz nameštaja"; document.querySelector("#naslov").textContent = "Izaberite šta gledate"; mesto.className = ""; mesto.replaceChildren(izbor); setTimeout(() => otvoren == null && slicice(), 60); };
            addEventListener("popstate", e => prikazi(e.state && Number.isInteger(e.state.model) ? e.state.model : null)); prikazi(history.state && Number.isInteger(history.state.model) && modeli[history.state.model] ? history.state.model : null); return;
        }
        pokazi(modeli[0]);
    } catch (e) { console.error(e); greska("Link nije ispravan ili je oštećen pri slanju. Zamolite majstora da ga pošalje ponovo."); }
}
if (document.querySelector("#mesto[data-investitor]")) { addEventListener("hashchange", () => location.reload()); otvori(); }
