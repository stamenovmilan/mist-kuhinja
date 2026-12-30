// 📏 PRAVILA SLAGANJA KUHINJE (korisnik 28.12.): program ih sprovodi dok slaže, a ova provera posle svakog slaganja javlja ako nešto ipak nije po pravilu.
// Ista provera radi i pre svake objave, na hiljadama rasporeda (testovi/pravila-kuhinje.mjs).
import { slobodnoGore, napraviPlan, krajZida, STANDARD } from "./plan.js";
export const PRAVILA_KUHINJE = [
    ["gornjiSpojen", "Gornji red je uvek spojen, od ugla ili zida do kraja: nema praznog mesta između visećih."],
    ["dopuna", "Rupa do 150 mm ide u susedni viseći, a od 150 mm je poseban viseći. Uži od 300 mm je otvorena polica."],
    ["preklop", "Dva korpusa se nikad ne preklapaju, ni u donjem ni u gornjem redu."],
    ["visoki", "Viseći i boks nikad ne prelaze preko frižidera ni visokog elementa."],
    ["zid", "Nijedan element ne prelazi kraj zida. Što ne staje, izostavlja se ovim redom: žica, mašina, ostava, stub (rerna ide ispod ploče), frižider. Sudopera i ploča ostaju."],
    ["ubacivanje", "Nov element nikad ne briše postojeće: ostali se sužavaju u dozvoljenim merama, a ako ni tada ne staje, ništa se ne menja."],
    ["aspirator", "Aspirator je uvek iznad ploče."]];
const r1 = v => Math.round(v * 10) / 10, kraj = e => e.x + e.sirina, mm = v => Math.round(v * 10), visok = e => e.tip === "PLAKAR" || e.kolona || e.frizRam || e.frizider || e.vertFioka;
// [{ pravilo, zid, od, mm, tekst }]; prazno = sve je po pravilima
export function proveriKuhinju(plan) {
    const out = [], o = plan.opcije || {}, vise = plan.zidovi.length > 1;
    for (const z of plan.zidovi) {
        const na = vise ? ` (${String(z.naziv || "zid " + z.kljuc).toLowerCase()})` : "", javi = (pravilo, od, m, tekst) => out.push({ pravilo, zid: z.kljuc, od: r1(od), mm: mm(m), tekst: tekst + na });
        const D = z.donjiRed || [], G = z.gornjiRed || [], gornji = G.filter(g => !g.boks && !g.prozorDno && !g.iznadFrizidera), ime = e => (e.naziv || e.vrsta || "element");
        const prozor = (o.prozori || []).filter(p => p && p.zid === z.kljuc && p.sirina > 0).map(p => [p.x - 4, p.x + p.sirina + 4]), svoje = (z.praznaGornja || []).map(q => [q.x - 0.5, q.x + q.sirina + 0.5]);   // prozor i mesto koje je korisnik sam ostavio prazno
        if (o.gornji !== false && gornji.some(g => !g.deko)) for (const [a, b] of slobodnoGore(z)) if (![...prozor, ...svoje].some(([p, q]) => p < b - 0.05 && q > a + 0.05)) javi("gornjiSpojen", a, b - a, `prazno mesto u gornjem redu, ${mm(b - a)} mm`);
        for (const red of [D, gornji]) { const l = [...red].sort((a, b) => a.x - b.x);
            for (let i = 1; i < l.length; i++) { const m = kraj(l[i - 1]) - l[i].x; if (m > 0.35 && !(l[i].iznadProzora || l[i - 1].iznadProzora)) javi("preklop", l[i].x, m, `${ime(l[i - 1])} i ${ime(l[i])} se preklapaju ${mm(m)} mm`); }
            const van = l.reduce((m, e) => Math.max(m, kraj(e) - z.duzina, -e.x), 0); if (van > 0.35) javi("zid", 0, van, `${red === D ? "donji" : "gornji"} red je duži od zida za ${mm(van)} mm`); }
        for (const v of D.filter(visok)) for (const g of G.filter(g => !g.deko && !g.iznadFrizidera)) { const m = Math.min(kraj(g), kraj(v)) - Math.max(g.x, v.x);
            if (m > 0.35 && !(g.boks && !v.frizider && !v.frizRam && STANDARD.nogice + (v.visina || 210) <= (g.zOd || 0) + 0.05)) javi("visoki", g.x, m, `${ime(g)} prelazi preko: ${ime(v)}, ${mm(m)} mm`); }
        const m = D.find(e => e.plocaX), p = D.find(e => e.ploca) || m && { x: m.plocaX.x, sirina: m.plocaX.w }, a = G.find(g => g.aspirator); if (p && a && Math.min(kraj(a), kraj(p)) - Math.max(a.x, p.x) < Math.min(a.sirina, p.sirina) - 8) javi("aspirator", a.x, 0, "aspirator nije iznad ploče");
    }
    return out;
}

// Šta se izostavlja kad je izabrano više nego što staje na zid (izbor korisnika 28.12.: „Sam izostavi i javi“), ovim redom
const OTPADA = [
    [e => e.zica, o => o.zica, { zica: false }, () => "Žica nije stala."],
    [e => e.masina, o => o.masina, { masina: 0 }, () => "Mašina za sudove nije stala."],
    [e => e.tip === "PLAKAR" && !e.kolona && !e.vitrina && !e.vrataPoVisini && !e.vertFioka, o => o.visokar, { visokar: false }, () => "Ostava nije stala."],
    [e => e.kolona || e.tip === "PLAKAR" && (e.rerna || e.mikrotalasna), o => o.rerna === "stub" || o.mikrotalasna === "ugradna", o => ({ ...(o.rerna === "stub" ? { rerna: "donji" } : {}), mikrotalasna: "ne" }), o => o.rerna === "stub" ? "Stub sa rernom nije stao. Rerna je ispod ploče." : "Stub sa mikrotalasnom nije stao."],
    [e => e.frizider || e.frizRam || e.vrataPoVisini, o => o.frizider && o.frizider !== "ne", { frizider: "ne" }, () => "Frižider nije stao."]];
const viskom = plan => plan.zidovi.filter(z => Math.max(0, ...z.donjiRed.map(kraj)) > krajZida(z) + 0.35);
const visakCm = (plan, o) => o.sirenje === false || o.sirenje < 8 ? viskom(plan).length : plan.zidovi.reduce((s, z) => s + Math.max(0, Math.max(0, ...z.donjiRed.map(kraj)) - krajZida(z)), 0);
export function planKojiStaje(o) {
    const slozi = l => napraviPlan(structuredClone(l.reduce((q, r) => ({ ...q, ...(typeof r[2] === "function" ? r[2](o) : r[2]) }), o)));
    let plan = slozi([]), izbaceno = []; if (!viskom(plan).length) return plan;
    const prvi = plan, bilo = visakCm(plan, o);
    for (;;) { const z = viskom(plan); if (!z.length) break; const r = OTPADA.find(q => !izbaceno.includes(q) && q[1](o) && z.some(w => w.donjiRed.some(q[0]))); if (!r) break; izbaceno.push(r); plan = slozi(izbaceno); }
    if (visakCm(plan, o) >= bilo - 0.35) return prvi;                        // izostavljanje ne pomaže (npr. dva ugla na prekratkom zidu): ostaje upozorenje
    const visak = visakCm(plan, o); for (const r of izbaceno.slice(0, -1)) { const l = izbaceno.filter(q => q !== r), p = slozi(l); if (visakCm(p, o) <= visak + 0.35) { izbaceno = l; plan = p; } }   // šta ipak staje, vraća se
    plan.izostavljeno = izbaceno.map(r => r[3](o)); return plan;
}
