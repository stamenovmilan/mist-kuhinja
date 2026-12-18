// Plan ravne kuhinje po dužini zida: raspored elemenata (isti format kao elementi iz SketchUp dodatka).
// Kasnije ga AI pravi iz slika (položaj vode, struje, prozora); ovo su pravila za raspored.

export const STANDARD = {
    donjiVisina: 76.2, donjiDubina: 56, nogice: 10, radnaDebljina: 3.8,
    gornjiVisina: 72, gornjiDubina: 30, razmak: 60,         // gornji: dubina korpusa 300 mm + front          // razmak radna ploča → gornji elementi
    radnaSirina: 60,                                        // radna ploča: uvek 600 mm (osim ako se u projektu ne upiše drugačije), godovi duž zida
    visokarDubina: 56
};
// Ergonomske mere (podrazumevane; korisnik ih menja u projektu): radna visina 850 mm (ako postoje pločice – prema donjoj ivici pločica),
// razmak radna ploča → gornji 500–650 mm (600), gornji elementi 720 ili 900 mm visine i 300 mm dubine (+ front), prolaz između redova ≥ 1300 mm.
export const MONTAZA_GORE = 2;     // cm: razmak od plafona do vrha gornjih elemenata i visokih ormara (za montažu)
export const ERGONOMIJA = { radnaVisina: 85, razmak: 60, gornjiVisina: 72, gornjiDubina: 30, prolaz: 130 };
const ogranici = (v, a, b, d) => { v = Number(v); return isFinite(v) && v > 0 ? Math.min(b, Math.max(a, v)) : d; };
export function postaviMere(o = {}) {
    const radna = ogranici(o.radnaVisina, 80, 100, ERGONOMIJA.radnaVisina);     // standard 850 mm; prema pločicama 800–1000 mm
    STANDARD.donjiVisina = Math.round((radna - STANDARD.nogice - STANDARD.radnaDebljina) * 10) / 10;   // korpus = radna visina − sokla − ploča
    STANDARD.razmak = ogranici(o.razmak, 30, 100, ERGONOMIJA.razmak);         // standard 600 mm = visina pločica (izmerene pločice: tačno, 300–1000 mm)
    STANDARD.radnaSirina = ogranici(o.radnaSirina, 58, 120, 60);              // radna ploča 600 mm, osim ako nije upisano drugačije
    // gornji elementi: vrh najviše 20 mm ispod plafona (prostor za montažu); „plafon“ = do plafona − 20 mm
    // vrh gornjih = plafon − 20 mm slobodno (montaža) − 18 mm položena deko lajsna
    const dno = STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak, vrhMax = (Number(o.visinaProstora) || 0) - MONTAZA_GORE - DEKO_LAJSNA_DEB;
    // boksevi iznad gornjih (izbor korisnika): gornji ostaju 720 mm (ili upisana visina), boks popunjava do plafona − 20 − 18 lajsna, između njih deko maska 18 mm
    const boks = !!o.boksevi && o.gornji !== false;
    let gv = (o.gornjiVisina ?? "plafon") === "plafon" ? (boks ? ERGONOMIJA.gornjiVisina : vrhMax > 0 ? vrhMax - dno : 90) : ogranici(o.gornjiVisina, 40, 130, ERGONOMIJA.gornjiVisina);
    if (boks && vrhMax > 0) { const slob = vrhMax - dno - MASKA_BOKSA, bh = Number(o.boksVisina) > 0 ? Math.min(50, Math.max(30, Number(o.boksVisina))) : Math.min(50, Math.max(30, slob / 3)); gv = slob - bh; }   // boks 1/3 prostora iznad pločica (350–500 mm), viseći ostatak
    if (vrhMax > 0) gv = Math.min(gv, vrhMax - dno);
    STANDARD.gornjiVisina = Math.round(Math.max(30, gv) * 10) / 10;
    const bv = Math.round(((vrhMax > 0 ? vrhMax : dno + STANDARD.gornjiVisina + MASKA_BOKSA + 35) - dno - STANDARD.gornjiVisina - MASKA_BOKSA) * 10) / 10;
    STANDARD.boksevi = boks && bv >= 15;
    STANDARD.boksVisina = STANDARD.boksevi ? bv : 0;
    STANDARD.boksDubina = ogranici(o.boksDubina, 30, 60, 45);
    STANDARD.boksCrevo = Math.min(ogranici(o.boksCrevo, 5, 25, 0), STANDARD.boksDubina - 20);   // boks iznad aspiratora: plići za prolaz creva iza (0 = pun boks)
    STANDARD.boksCrevoStrana = ["levo", "desno"].includes(o.boksCrevoStrana) ? o.boksCrevoStrana : "kraj";   // plići boksevi od aspiratora ka levom / desnom kraju zida (kraj = bliži kraj)
    STANDARD.gornjiDubina = ogranici(o.gornjiDubina, 30, 40, ERGONOMIJA.gornjiDubina);
    STANDARD.donjiDubina = ogranici(o.donjiDubina, 30, 70, 56);              // dubina donjeg reda (ceo red), standard 560 mm
    STANDARD.dubineZidova = Object.fromEntries(Object.entries(o.dubineZidova || {}).filter(([, v]) => Number(v) >= 30 && Number(v) <= 70).map(([z, v]) => [z, Number(v)]));   // uža strana L/П: dubina radne ploče po zidu (npr. { B: 45 })
    // pločice od poda: donji red (korpusi, radna, cokla, donje maske) odmaknut od zida za debljinu pločica; gornji i visoki uz goli zid
    STANDARD.plociceIza = o.plociceOdPoda && Number(o.plociceDebljina) > 0 ? Math.round(Number(o.plociceDebljina) * 10) / 10 : 0;
    // deko maske frižidera (i frižider između njih) uvek naležu na pločice: odmaknute od zida za debljinu pločica
    STANDARD.plociceFrizider = !o.obloga && Number(o.plociceDebljina) > 0 ? Math.round(Number(o.plociceDebljina) * 10) / 10 : 0;
    return STANDARD;
}
const SIRINE = [60, 50, 45, 40, 30];                       // standardne širine elemenata (cm)

function element(o) {
    return Object.assign({
        naziv: "", vrsta: "", tip: "DONJI", kol: 1, sirina: 60, visina: STANDARD.donjiVisina, dubina: STANDARD.donjiDubina,
        frontCount: 1, drawerCount: 0, shelfCount: 1, klizac: 500, slepiUgao: 0,
        hasSink: false, kanta: false, rerna: false, mikrotalasna: false, aspirator: false, zica: false,
        led: false, ledM: 0, amortizer: false, masina: false, x: 0
    }, o);
}

// Popunjava dužinu standardnim širinama (prednost većim), ostatak < 30 cm postaje maska.
function popuni(duzina) {
    const r = [];
    let ostatak = Math.round(duzina);
    while (ostatak >= 30) {
        const s = SIRINE.find(w => w <= ostatak && (ostatak - w === 0 || ostatak - w >= 30)) || SIRINE.find(w => w <= ostatak);
        r.push(s); ostatak -= s;
    }
    return { sirine: r, maska: ostatak };
}

// Ugaoni (slepi) elementi: deo uz ugao je fiksan i pokriven elementima drugog zida – ne broji se kao front.
export const UGAO = { donjiSirina: 100, donjiSlepo: 60, gornjiSirina: 65, gornjiSlepo: 32 };
// Spoj slepog ugla i drugog zida: 50 mm razmaka između slepog fronta i prvog korpusa drugog zida; u razmaku dve maske 50 mm
// (napred u dezenu fronta sa ABS, iza u boji korpusa). Donji red drugog zida počinje od ugla: lesonit + dubina korpusa + front + 50 mm.
export const RAZMAK_UGLA = 5;
// Zazor do zida (pravilo korisnika 05.12.): od ukupne mere prostora oduzima se 7 mm sa svake bočne strane koja ide do zida.
// Zid koji počinje od ugla (pocetak > 0) počinje iza spoja ugla, pa zazor ima samo na kraju; ostali zidovi na oba kraja.
export const ZAZOR_ZID = 0.7;
// pločice od poda utiču samo na dubinu (donji red uz lice pločica); dužina kuhinje = zid − 7 mm na svakom kraju do zida (pravilo korisnika 12.12.)
export const zazorZida = () => ZAZOR_ZID;                                  // luft do bočnog zida je uvek najviše 7 mm (pločice se ne oduzimaju od dužine)
export const startZida = z => (z.pocetak || 0) > 0 ? z.pocetak : zazorZida();
export const korisnoZida = z => z.duzina - startZida(z) - zazorZida();
// uža strana: dubina korpusa zida = dubina radne tog zida − 40 mm (kao 600 → 560); radna ploča zida
export const korpusDubinaZida = k => { const r = (STANDARD.dubineZidova || {})[k]; return r ? Math.round((r - 4) * 10) / 10 : STANDARD.donjiDubina; };
export const radnaZida = k => (STANDARD.dubineZidova || {})[k] || STANDARD.radnaSirina || 60;
export const pocetakUgla = (preth) => Math.round((0.3 + korpusDubinaZida(preth) + 1.8 + RAZMAK_UGLA + (STANDARD.plociceIza || 0)) * 10) / 10;
// Gornji slepi ugao: fiksni front 20 mm širi od slepog dela (vrata za toliko uža, šarke za slepi ugao); između njega i prvog gornjeg
// na drugom zidu deko maska 18 mm (dubina korpusa + 20, visina gornjeg + lajsna) – gornji red drugog zida počinje iza maske.
export const SLEPI_GORNJI_DODATAK = 2;
export const pocetakGornjegUgla = () => Math.round((0.3 + STANDARD.gornjiDubina + 1.8 + DEKO) * 10) / 10;

/**
 * o: { oblik: "ravna"|"L", duzina, duzina2 (L: čeoni zid), visinaProstora,
 *      sudopera: "levo"|"sredina"|"desno" (na svom zidu), sudoperaZid: "A"|"B" (L: A = levi zid, B = čeoni),
 *      masina: 0|45|60, rerna: "donji"|"visokar"|"ne", frizider: "ugradni"|"samostojeci"|"ne",
 *      visokar: bool, led: bool, gornji: bool }
 * L: ugao je na desnom kraju zida A i na levom kraju zida B; ugaoni element stoji na zidu A,
 *    a donji red zida B počinje 60 cm od ugla (gornji 32 cm).
 */
// visoki ormar: vrh u liniji sa gornjim elementima (ukupno 2000–2370 mm), ne viši od prostora
const visinaVisokara = o => Math.round(Math.min(Math.max(190, vrhKuhinje() - STANDARD.nogice), 275, (o.visinaProstora || 260) - STANDARD.nogice - MONTAZA_GORE - DEKO_LAJSNA_DEB) * 10) / 10;
export function napraviPlan(o) {
    const U = o.oblik === "U", L = o.oblik === "L" || U;          // П kuhinja: levi zid A, čeoni B, desni C (dva ugla)
    postaviMere(o);
    // visoki ormar: vrh u liniji sa gornjim elementima (ukupno 2000–2370 mm), ne viši od prostora
    const vVis = visinaVisokara(o);
    const zidA = { kljuc: "A", naziv: L ? "Levi zid" : "Zid", duzina: Math.max(120, Math.round(o.duzina || 300)), levo: [], desno: [], obavezni: [] };
    const zidB = L ? { kljuc: "B", naziv: "Čeoni zid", duzina: Math.max(U ? 180 : 90, Math.round(o.duzina2 || 240)), levo: [], desno: [], obavezni: [], pocetak: pocetakUgla("A"), pocetakGornji: pocetakGornjegUgla() } : null;
    const zidC = U ? { kljuc: "C", naziv: "Desni zid", duzina: Math.max(90, Math.round(o.duzina3 || 240)), levo: [], desno: [], obavezni: [], pocetak: pocetakUgla("B"), pocetakGornji: pocetakGornjegUgla() } : null;
    const zidovi = [zidA, zidB, zidC].filter(Boolean);
    (o.naziviZidova || []).forEach((n, i) => { if (zidovi[i] && n) zidovi[i].naziv = n; });      // izabrani zidovi (npr. čeoni + desni)

    // Visoki elementi i frižider na slobodne krajeve (kod L: levo na zidu A, desno na zidu B)
    const kraj = U ? zidC : L ? zidB : zidA, zidK = k => zidovi.find(z => z.kljuc === k);
    const naKraj = (zk, strana, podStrana, el, podZid) => { const z = (zk && zidK(zk)) || podZid, s = strana || podStrana; if (s === "levo") z.levo.unshift(el); else z.desno.push(el); };   // izabran zid i kraj zida (iz mera)
    if (o.frizider === "ugradni") naKraj(o.frizZid, o.frizKraj, "desno", element({ naziv: "Visokar za frižider 60", vrsta: "Visokar za ugradni frižider", tip: "PLAKAR", sirina: 60, visina: Math.round((vVis - IZNAD_FRIZIDERA) * 10) / 10, frontCount: o.frizVrata === 1 ? 1 : 2, vrataPoVisini: true, shelfCount: 1 }), kraj);   // maske i lajsna 188 mm iznad korpusa, do linije gornjih
    else if (o.frizider === "samostojeci") naKraj(o.frizZid, o.frizKraj, "desno", mestoZaFrizider(o), kraj);
    // Stub (od poda do plafona): ugradna rerna u stubu i/ili ugradna mikrotalasna; ostava (visokar) može pored njega
    const rernaUStubu = o.rerna === "stub" || o.rerna === "visokar", mikroUStubu = o.mikrotalasna === "ugradna" || (o.rerna === "visokar" && o.mikrotalasna == null);
    if (rernaUStubu || mikroUStubu) naKraj(o.stubZid, o.stubKraj === "desno" ? "desno" : "levo", "levo", stubElement(vVis, rernaUStubu, mikroUStubu, 60, o.mikroNisa > 20 ? { stubMikroNisa: o.mikroNisa } : null), zidA);   // niša mikrotalasne iz mera (380 / 450); zid i kraj iz mera
    if (o.vf === "samostalno" && o.vfVar === "B") { const zv = zidovi.find(x => x.kljuc === (o.vfZid || "A")) || zidA; if (o.vfKraj === "desno") zv.desno.push(vfOdPoda(o)); else zv.levo.unshift(vfOdPoda(o)); }   // vertikalna fioka od dna do vrha na kraju zida
    if (o.visokar) zidA.levo.push(element({ naziv: "Visokar 60", vrsta: "Visokar (ostava)", tip: "PLAKAR", sirina: 60, visina: vVis, frontCount: 2, shelfCount: 4 }));
    if (o.vf === "visokar") {                                         // vertikalna fioka u sklopu sa visokarom
        const W = vfSirinaIz(o), desno = o.vfStrana !== "levo", nizovi = zidovi.flatMap(z => [z.levo, z.desno]), stubE = nizovi.flat().find(e => e.kolona), frizE = nizovi.flat().find(e => e.vrataPoVisini);
        const uzStub = o.vfUz !== "friz" && stubE, vis = uzStub ? stubE : frizE;
        if (uzStub && o.vfPod !== "da") {                              // ne od poda: zajednički donji korpus stuba ispod stuba i fioke, bez maske između
            const Wf = Number(o.vfVisina) > 20 || Number(o.vfDubina) > 20 ? W : W;
            stubE.vfSklop = { W: Wf, strana: desno ? "desno" : "levo", visina: Number(o.vfVisina) > 20 ? Number(o.vfVisina) : null, dubina: Number(o.vfDubina) > 20 ? Number(o.vfDubina) : null };
            stubE.sirina = Math.round((stubE.sirina + Wf) * 10) / 10; stubE.naziv = stubE.naziv + ` + vertikalna fioka ${Math.round(Wf * 10)}`;
        } else if (vis) {                                              // od poda: sopstvene nogice, naslonjena na visokar (bez maske između), maska spolja
            const e = vfElement(o, W, vVis, STANDARD.nogice, !desno, desno, desno ? "desno" : "levo", `Vertikalna fioka ${Math.round(W * 10)} (od poda)`, vis.dubinaRucna > 20 ? vis.dubinaRucna : vis.dubina || STANDARD.visokarDubina);
            e.vfSklop = true; e.odPoda = true;
            const niz = nizovi.find(a => a.includes(vis)), i = niz.indexOf(vis);
            niz.splice(desno ? i + 1 : i, 0, e);
        }
    }
    // ugaoni (slepi) element: slepi deo prati dubinu susednog zida – uži susedni zid (npr. 450) → slepo 450, ugaoni kraći za razliku
    const ugaoni = sled => { const sl = Math.min(UGAO.donjiSlepo, radnaZida(sled)), w = Math.round((UGAO.donjiSirina - (UGAO.donjiSlepo - sl)) * 10) / 10;
        return element({ naziv: `Ugaoni element (slepi ugao) ${w}`, vrsta: "Donji ugaoni – slepi ugao", sirina: w, frontCount: 1, slepiUgao: 1, slepoCm: sl, shelfCount: 1, ugao: true, slepoDesno: true }); };
    if (L) zidA.desno.push(ugaoni("B"));
    if (U) zidB.desno.push(ugaoni("C"));

    // Obavezni moduli: sudopera (+ mašina) i ploča/rerna; kod L na različitim zidovima
    const zidSudopere = L && o.sudoperaZid === "B" ? zidB : U && o.sudoperaZid === "C" ? zidC : zidA;
    const zidPloce = (o.plocaZid && zidK(o.plocaZid)) || (U ? (zidSudopere === zidB ? zidA : zidB) : L ? (zidSudopere === zidA ? zidB : zidA) : zidA);   // ploča: izabran zid (mere) ili naspram sudopere
    const sudopera = element({ naziv: "Element sudopere 80", vrsta: "Element sudopere", sirina: 80, frontCount: 2, shelfCount: 0, hasSink: true });
    const samostojeca = o.masinaTip === "samostojeca";                       // samostojeća mašina: bez fronta i bez cokle, radna ploča ide preko nje
    const masina = o.masina ? element({ naziv: samostojeca ? `Samostojeća mašina za sudove ${o.masina}` : `Mašina za sudove ${o.masina}`, vrsta: samostojeca ? "Mesto za samostojeću mašinu za sudove" : "Front mašine za sudove", sirina: o.masina, frontCount: samostojeca ? 0 : 1, shelfCount: 0, masina: true, ...(samostojeca ? { samostojeca: true } : {}) }) : null;
    const ploca = o.rerna === "sporet"
        ? { prazno: true, sporet: true, ploca: true, naziv: "Mesto za samostojeći šporet 61", vrsta: "Samostojeći šporet", sirina: 61 }   // šporet 600 mm + po 5 mm zazora sa strane = niša 610 mm, bez radne ploče; aspirator iznad
        : o.rerna === "donji"
        ? element({ naziv: "Element za rernu 60 (ploča iznad)", vrsta: "Element za ugradnu rernu", sirina: 60, dubina: DUBINA_UREDJAJA, frontCount: 0, drawerCount: 1, shelfCount: 0, rerna: true, ploca: true })
        : element({ naziv: "Fiokar ispod ploče 60", vrsta: "Fiokar", sirina: 60, frontCount: 0, drawerCount: 4, shelfCount: 0, ploca: true });
    zidSudopere.obavezni.push(sudopera, ...(masina ? [masina] : []));
    zidPloce.obavezni.push(ploca);

    const sve = [];
    for (const z of zidovi) {
        const pocetak = startZida(z);                                // početak reda: iza spoja ugla ili 7 mm od zida
        const fiksno = [...z.levo, ...z.desno].reduce((a, e) => a + e.sirina, 0);
        const stuboviZ = stuboviZida(o, z);
        let slobodno = korisnoZida(z) - fiksno - z.obavezni.reduce((a, e) => a + e.sirina, 0) - stuboviZ.reduce((a, s) => a + s.sirina, 0);
        if (slobodno < 0 && masina && z.obavezni.includes(masina)) { z.obavezni.splice(z.obavezni.indexOf(masina), 1); slobodno += masina.sirina; }
        if (slobodno < 0 && z.obavezni.includes(sudopera)) { sudopera.sirina = 60; slobodno += 20; }
        const { sirine, maska } = popuni(Math.max(0, slobodno));
        const ostali = sirine.map((w, i) => i === 0 && w >= 40
            ? element({ naziv: `Fiokar ${w}`, vrsta: "Fiokar", sirina: w, frontCount: 0, drawerCount: 4, shelfCount: 0 })
            : element({ naziv: `Donji element ${w}`, vrsta: w >= 60 ? "Donji dvokrilni" : "Donji jednokrilni", sirina: w, frontCount: w >= 60 ? 2 : 1, shelfCount: 1 }));
        const blokS = z.obavezni.filter(e => e === sudopera || e === masina);
        const blokP = z.obavezni.filter(e => e === ploca);
        const red = [];
        const strana = z === zidSudopere ? o.sudopera : z === zidPloce && o.plocaStrana ? o.plocaStrana : "sredina";   // pozicija ploče na zidu (mere)
        if (blokS.length && blokP.length) {               // ravna kuhinja: sudopera i ploča na istom zidu, razdvojene
            if (strana === "desno") red.push(...ostali.splice(0, 1), ...blokP, ...ostali, ...blokS.reverse());
            else if (strana === "sredina") { const pola = Math.ceil(ostali.length / 2); red.push(...blokP, ...ostali.splice(0, pola), ...blokS, ...ostali); }
            else red.push(...blokS, ...ostali.splice(0, 1), ...blokP, ...ostali);
        } else {
            const blok = blokS.length ? blokS : blokP;
            if (strana === "levo") red.push(...blok, ...ostali);
            else if (strana === "desno") red.push(...ostali, ...blok.reverse());
            else { const pola = Math.floor(ostali.length / 2); red.push(...ostali.splice(0, pola), ...blok, ...ostali); }
        }
        // Bočne deko maske na slobodnim krajevima donjeg reda (po 18 mm), pa zid mora tačno da stane:
        // ostatak ide u korpus sa vratima (bez fioka) ili u korpus sudopere – svi korpusi su spojeni, bez razmaka
        if (stuboviZ.length) z.donjiRed = saStubovima([...z.levo, ...red, ...z.desno], stuboviZ, z);   // korpusi zaobilaze stub
        else {
            z.donjiRed = saDekoMaskama([...z.levo, ...red, ...z.desno], z);
            const ostalo = uskladiZid(z.donjiRed, korisnoZida(z));
            if (ostalo > 0) z.donjiRed.push({ prazno: true, maska: true, naziv: `Maska ${Math.round(ostalo * 10)} mm`, sirina: Math.round(ostalo * 10) / 10 });   // samo ako nema nijednog korpusa sa vratima ni sudopere
        }
        sve.push(...z.donjiRed);
    }
    bezFiokaraUzUgao(zidovi);
    return zavrsi(zidovi, o);
}

// Stubovi na zidu (iz mera): { zid, x (od levog kraja zida), sirina, dubina } u cm
function stuboviZida(o, z) {
    return (o.stubovi || []).filter(s => s && (s.zid || "A") === z.kljuc && s.sirina > 0 && s.x < z.duzina && s.x + s.sirina > (z.pocetak || 0))
        .map(s => ({ x: Math.max(z.pocetak || 0, s.x), sirina: Math.min(s.sirina, z.duzina - Math.max(z.pocetak || 0, s.x)), dubina: s.dubina || 20 })).sort((a, b) => a.x - b.x);
}
// Element stuba u donjem redu: korpusi ga zaobilaze; radna ploča ide preko i useca se tačno oko stuba.
// Plitak stub (manji od dubine korpusa): ispred njega maska u dezenu fronta (sa coklom); dubok stub: prazno, korpusi do njega dobijaju deko masku.
function elementStuba(s) {
    const plitak = s.dubina < STANDARD.donjiDubina - 5;
    return { prazno: true, stub: true, maska: plitak, naziv: `Stub ${Math.round(s.sirina * 10)}×${Math.round(s.dubina * 10)}mm` + (plitak ? " (maska ispred)" : ""), sirina: s.sirina, stubDubina: s.dubina };
}
// Raspored oko stubova: korpusi po redu u delove zida između stubova, pa svaki deo tačno usklađen
function saStubovima(elementi, st, z) {
    const poc = startZida(z), granice = [];                                  // 7 mm od zida (ili iza spoja ugla)
    st.forEach((s, i) => granice.push([i ? st[i - 1].x + st[i - 1].sirina : poc, s.x]));
    granice.push([st[st.length - 1].x + st[st.length - 1].sirina, z.duzina - zazorZida()]);
    const delovi = granice.map(() => []), sumy = granice.map(() => 0);
    let k = 0;
    for (const e of elementi) {
        while (k < granice.length - 1 && sumy[k] + e.sirina > granice[k][1] - granice[k][0] - 4) k++;   // 4 cm rezerva za deko maske
        delovi[k].push(e); sumy[k] += e.sirina;
    }
    let red = [];
    delovi.forEach((d, i) => { red.push(...d); if (i < st.length) red.push(elementStuba(st[i])); });
    red = saDekoMaskama(red, z);
    const out = [];
    let deo = [], i = 0;
    const zatvori = () => {
        const [a, b] = granice[i];
        let ostalo = uskladiZid(deo, b - a);
        // previše: izbaci običan korpus sa vratima (ne obavezni) i ponovo uskladi
        while (ostalo < 0) { const j = deo.map(e => sirljiv(e) && !e.hasSink).lastIndexOf(true); if (j < 0) break; deo.splice(j, 1); ostalo = uskladiZid(deo, b - a); }
        if (ostalo > 0) deo.push({ prazno: true, maska: true, naziv: `Maska ${Math.round(ostalo * 10)} mm`, sirina: Math.round(ostalo * 10) / 10 });
        out.push(...deo); deo = [];
    };
    for (const e of red) { if (e.stub) { zatvori(); out.push(e); i++; } else deo.push(e); }
    zatvori();
    return out;
}

// Bočna deko maska (18 mm, u dezenu fronta, ispod radne ploče): visina korpusa + cokla, širina bočne stranice + 3 mm lesonit + 20 mm vrata.
// Ide na slobodne krajeve donjeg reda (kraj kuhinje koji nije ugao) i na stranu korpusa do niše za samostojeći frižider.
export const DEKO = 1.8;
export const DEKO_MASKA_DUB = 60;     // cm: dubina svake bočne deko maske (donje, visoke, ram frižidera) – pravilo korisnika 12.12.: uvek 600 mm, kao radna ploča
export const IZNAD_FRIZIDERA = 18.8;   // cm: maske ugradnog frižidera idu 188 mm iznad korpusa, između njih na vrhu deko lajsna
export const DEKO_LAJSNA_DEB = 1.8, DEKO_LAJSNA_SIR = 10, DEKO_LAJSNA_KOMAD = 270;   // položena deko lajsna na gornjim korpusima: 18 × 100 mm, komadi do 2700 mm
// ===== Stub: grupa korpusa od poda do plafona (pravilo korisnika, 03.12.) =====
// Dole korpus do visine radne ploče (fiokar, dve duboke fioke), iznad korpus sa nišama za ugradnu rernu (595 mm) i/ili
// ugradnu mikrotalasnu (380 mm), na vrhu korpus sa dvoja vrata i tri police do linije gornjih (plafon − 20 − 18 lajsna).
// Za svaki korpus u stubu važe ista pravila kao za ostale (podnica, stranice, rasponke, fioke, kant, okov).
export const NISA_MIKRO = 38, NISA_RERNE = 59.5;
// izmene: { stubDonjiH, stubGornjiH, stubMikroNisa, stubFiokar ("A" | "B" | "C"), dubinaRucna } – izbor korpusa u stubu i njegove mere
export function stubElement(vVis, rerna, mikro, sirina = 60, izmene = null) {
    const r = v => Math.round(v * 10) / 10, iz = typeof izmene === "number" ? { stubDonjiH: izmene } : (izmene || {});
    const nisaM = iz.stubMikroNisa > 20 ? iz.stubMikroNisa : NISA_MIKRO;                            // mikrotalasna 380 ili 450 mm
    const h2 = r((rerna ? NISA_RERNE : 0) + (mikro ? nisaM : 0) + ((rerna ? 1 : 0) + (mikro ? 1 : 0)) * DEKO + DEKO);   // podnica + niše + pregrade
    let h1 = r(iz.stubDonjiH > 20 ? iz.stubDonjiH : STANDARD.donjiVisina + STANDARD.radnaDebljina);   // vrh u visini radne ploče (ili ručno upisana visina fiokara)
    if (iz.stubGornjiH > 20) h1 = r(Math.max(30, vVis - h2 - iz.stubGornjiH));                      // zadata visina gornjeg: fiokar se prilagodi
    const h3 = r(Math.max(30, vVis - h1 - h2));
    const fk = iz.stubFiokar || "C";                                                                 // fiokar u stubu: A 150+150+150+duboka, B 150+150+duboka, C 150+150+2 duboke
    const sta = rerna && mikro ? "rerna + mikrotalasna" : rerna ? "rerna" : "mikrotalasna";
    const sacuvane = Object.fromEntries(["stubDonjiH", "stubGornjiH", "stubMikroNisa", "stubFiokar", "dubinaRucna", "stubDonji", "vfSklop"].filter(k => iz[k] != null && iz[k] !== "").map(k => [k, iz[k]]));
    const vfW = iz.vfSklop ? Number(iz.vfSklop.W) || 0 : 0, vrataD = iz.stubDonji === "vrata";   // sklop sa vertikalnom fiokom: stub 600 + fioka; donji korpus: fiokar ili 2 vrata (1 polica)
    return element({ naziv: `Stub ${sirina} (${sta})` + (vfW ? ` + vertikalna fioka ${Math.round(vfW * 10)}` : ""), vrsta: "Stub", tip: "PLAKAR", kolona: true, sirina: r(sirina + vfW), visina: r(h1 + h2 + h3), frontCount: 2, shelfCount: 3, drawerCount: 0, ...sacuvane,
        ...(iz.dubinaRucna > 20 ? { dubina: iz.dubinaRucna } : {}),
        rerna: !!rerna, mikrotalasna: !!mikro,
        delovi: [
            vrataD ? { deo: "donji", naziv: "Stub – donji korpus (2 vrata)", z0: 0, visina: h1, frontCount: 2, drawerCount: 0, shelfCount: 1 }
                : { deo: "donji", naziv: "Stub – donji korpus (fiokar)", z0: 0, visina: h1, frontCount: 0, ...fiokarOpcije(fk), shelfCount: 0 },
            { deo: "nise", naziv: `Stub – korpus za ${rerna && mikro ? "ugradnu rernu i mikrotalasnu" : rerna ? "ugradnu rernu" : "ugradnu mikrotalasnu"}`, z0: h1, visina: h2, frontCount: 0, drawerCount: 0, shelfCount: 0, rerna: !!rerna, mikrotalasna: !!mikro, nisaMikro: nisaM },
            { deo: "gornji", naziv: "Stub – gornji korpus (2 vrata, 3 police)", z0: r(h1 + h2), visina: h3, frontCount: 2, shelfCount: 3 }] });
}
// Stub se za obračun, okov, model po pločama i SketchUp deli na svoja tri korpusa (svaki korpus sa svojim frontovima)
const TIP_DELA = { donji: "DONJI", nise: "NISE", gornji: "GORNJI" };
// Visoki elementi između bočnih deko maski (stub, visokar frižidera, ostava): front u ravni sa prednjom ivicom maske (603 mm od zida) –
// korpus ostaje svoje dubine i odmiče se od zida (odmak = razmak iza leđa)
export const odmakDoMaske = dub => Math.max(0, Math.round((DEKO_MASKA_DUB - DEKO - 0.3 - dub) * 10) / 10);
// Stub sa ugradnom rernom: korpusi ispod i iznad rerne kraći 50 mm (od zida) zbog protoka vazduha; front ostaje u ravni
export const VAZDUH_RERNE = 5;
export const DUBINA_UREDJAJA = 51;                                    // korpus za ugradnu rernu i mikrotalasnu: 510 mm (vazduh iza), front u ravni sa ostalima
export function deloviStuba(e) {
    const dub0 = e.dubina || STANDARD.visokarDubina, odmak0 = odmakDoMaske(dub0);
    const sk = e.vfSklop, vfW = sk ? sk.W : 0, sW = e.sirina - vfW, xS = e.x + (sk && sk.strana === "levo" ? vfW : 0);   // sklop sa vertikalnom fiokom: donji korpus cele širine
    const delovi = (e.delovi || []).map(d => {
        const uredjaj = d.deo === "nise" && (d.rerna || d.mikrotalasna);
        const vazduh = uredjaj ? Math.max(0, dub0 - DUBINA_UREDJAJA) : e.rerna && (d.deo === "donji" || d.deo === "gornji") ? VAZDUH_RERNE : 0;
        return { ...e, ...d, tip: TIP_DELA[d.deo], kolona: false, delovi: null, stubDeo: d.deo, uStubu: true, stubNaziv: e.naziv,
            ...(sk && d.deo !== "donji" ? { sirina: sW, x: xS } : {}),
            dubina: dub0 - vazduh, odmak: odmak0 + vazduh, vazduhRerne: vazduh || 0,
            rerna: d.deo === "nise" && !!d.rerna, mikrotalasna: d.deo === "nise" && !!d.mikrotalasna, led: false, ledM: 0 };
    });
    if (sk) { const d1 = (e.delovi || []).find(d => d.deo === "donji"), z0 = STANDARD.nogice + (d1 ? d1.visina : 0);   // fioka na zajedničkom korpusu, do vrha stuba, bez maske prema stubu
        delovi.push({ ...e, naziv: `Vertikalna fioka ${Math.round(vfW * 10)} (uz stub)`, vrsta: "Vertikalna fioka", tip: "VFIOKA", vertFioka: true, kolona: false, delovi: null, stubDeo: "vf", uStubu: true, stubNaziv: e.naziv,
            sirina: vfW, vfSirina: vfW, x: e.x + (sk.strana === "levo" ? 0 : sW), zOd: z0, visina: sk.visina || Math.round((STANDARD.nogice + e.visina - z0) * 10) / 10, dubina: sk.dubina || dub0, odmak: odmak0,
            vfMaskaL: false, vfMaskaD: false, vfOtvor: sk.strana, frontCount: 0, drawerCount: 0, shelfCount: 0, rerna: false, mikrotalasna: false, led: false, ledM: 0 }); }
    return delovi;
}
export const razlozi = lista => lista.flatMap(e => e && e.kolona ? deloviStuba(e) : [e]);

// ===== Prozor: gornji korpusi do prozora staju 20 mm od bočne strane prozora, iznad prozora korpus 20 mm iznad prozora =====
export const PROZOR_RAZMAK = 2;
export const PROZOR_LAJSNA = 0.9;                                    // korpus iznad prozora: od vrha do deko lajsne 9 mm
const jeDonji = e => e && !e.prazno && e.tip === "DONJI";
function dekoMaska(visoki) {
    return { deko: true, tip: "DEKO", naziv: visoki ? "Bočna deko maska (visoki)" : "Bočna deko maska", vrsta: "Bočna deko maska", sirina: DEKO,
        visina: visoki ? visoki.visina + (visoki.vrataPoVisini ? IZNAD_FRIZIDERA : visoki.kolona ? DEKO_LAJSNA_DEB : 0) : STANDARD.donjiVisina, dubina: visoki ? STANDARD.visokarDubina : STANDARD.donjiDubina, visoki: !!visoki,   // stub: maske do vrha deko lajsne
        frizMaska: !!(visoki && visoki.vrataPoVisini), kolonaMaska: !!(visoki && visoki.kolona), sirinaVisokog: visoki ? visoki.sirina : 0,
        frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1, x: 0 };
}
// visoki korpusi koji uvek imaju vertikalne deko maske sa obe strane: ugradni frižider, ostava i Stub (rerna / mikrotalasna)
const visokiSaMaskama = e => e && e.tip === "PLAKAR" && (e.kolona || e.vrataPoVisini || (!e.rerna && !e.mikrotalasna));
function saDekoMaskama(red, z) {
    const r = red.filter(e => !e.deko), out = [];
    r.forEach((e, i) => {
        const pre = r[i - 1], posle = r[i + 1];
        // samostojeći frižider ima svoj ram i deko stranice – korpus do njega ne dobija posebnu masku
        const slobodanLevo = jeDonji(e) && !e.ugao && ((i === 0 && !(z.pocetak > 0)) || (pre && pre.prazno && !pre.maska && !pre.frizRam));
        const slobodanDesno = jeDonji(e) && !e.ugao && ((i === r.length - 1) || (posle && posle.prazno && !posle.maska && !posle.frizRam));
        if (slobodanLevo) out.push(dekoMaska());
        if (e.vertFioka) { out.push(e); return; }                    // vertikalna fioka: deko maske su deo elementa (po izboru)
        if (visokiSaMaskama(e)) { const bezL = pre && pre.vertFioka && pre.vfSklop, bezD = posle && posle.vertFioka && posle.vfSklop;   // fioka od poda uz visokar: bez maske između
            out.push(...(bezL ? [] : [dekoMaska(e)]), e, ...(bezD ? [] : [dekoMaska(e)])); return; }   // frižider i ostava: maske sa obe strane
        out.push(e);
        if (slobodanDesno) out.push(dekoMaska());
    });
    return out;
}
// Raspored po zidovima → x položaji, gornji red i spisak elemenata (koristi se i za ručno izmenjene širine).
// Pravilo korisnika: korpus ploče odmah pored visokog elementa (stub, visokar, frižider) širi se za 15 cm, a ploča stoji 150 mm od te strane.
// Širina se uzima od maske na istom zidu, pa od korpusa sa vratima (ne užih od 30 cm); zid ostaje iste dužine.
export const PLOCA_OD_VISOKOG = 15;
function plocaOdVisokog(z) {
    const r1 = v => Math.round(v * 10) / 10, visok = e => !!e && (e.tip === "PLAKAR" || !!e.kolona || (!!e.prazno && /frižider/i.test(e.naziv || "")));
    for (const e of z.donjiRed.filter(x => x.ploca && !x.prazno && x.tip === "DONJI" && !x.plocaStrana)) {
        const i = z.donjiRed.indexOf(e), preko = s => { let j = i + s; while (z.donjiRed[j] && z.donjiRed[j].deko) j += s; return z.donjiRed[j]; };
        const strana = visok(preko(-1)) ? "levo" : visok(preko(1)) ? "desno" : null;
        if (!strana) continue;
        let treba = PLOCA_OD_VISOKOG;
        for (const m of z.donjiRed.filter(x => x.maska && !x.stub && x.sirina > 0)) {
            const uz = Math.min(treba, m.sirina); m.sirina = r1(m.sirina - uz); m.naziv = `Maska ${Math.round(m.sirina * 10)} mm`; treba = r1(treba - uz); if (!treba) break; }
        z.donjiRed = z.donjiRed.filter(x => !(x.maska && !x.stub && x.sirina < 0.05));
        for (const k of [...z.donjiRed.filter(x => sirljiv(x) && !x.hasSink), ...z.donjiRed.filter(x => sirljiv(x) && x.hasSink)]) { if (!treba) break;
            const uz = Math.min(treba, Math.max(0, r1(k.sirina - (k.hasSink ? 60 : 30)))); if (uz > 0) { promeniSirinu(k, k.sirina - uz); treba = r1(treba - uz); } }
        const dobio = r1(PLOCA_OD_VISOKOG - treba);
        if (dobio <= 0) continue;
        promeniSirinu(e, e.sirina + dobio); e.plocaStrana = strana; e.plocaOdIvice = dobio;
    }
}
function zavrsi(zidovi, o) {
    for (const z of zidovi) { const dk = korpusDubinaZida(z.kljuc); if (dk < STANDARD.donjiDubina) z.donjiRed.forEach(e => { if (!e.kolona && e.tip !== "PLAKAR" && !e.visoki && !e.vertFioka && (e.dubina || STANDARD.donjiDubina) > dk) e.dubina = dk; }); }   // uža strana: plići korpusi tog zida
    const L = zidovi.length > 1;
    const bz = o.bokseviZid && o.bokseviZid !== "svi" ? [o.bokseviZid] : Array.isArray(o.bokseviZidovi) && o.bokseviZidovi.length ? o.bokseviZidovi : null;   // izbor u ⚙ Raspored ima prednost nad merama
    const imaBoks = z => !!z && STANDARD.boksevi && (!bz || bz.includes(z.kljuc));   // boksevi samo na izabranim zidovima
    zidovi.forEach((z, i) => { const sled = zidovi[i + 1];                          // ugao sa zidom bez bokseva: boksevi idu do fronta visećih tog zida (bez preklapanja)
        z.ugaoBezBokseva = imaBoks(z) && (z.pocetakGornji || 0) > 0 && i > 0 && !imaBoks(zidovi[i - 1]);
        z.krajBezBokseva = imaBoks(z) && !!sled && (sled.pocetakGornji || 0) > 0 && !imaBoks(sled); });
    for (const z of zidovi) {
        plocaOdVisokog(z);
        let x = startZida(z);                                         // 7 mm od zida (ili iza spoja ugla)
        z.donjiRed.forEach(e => { e.x = Math.round(x * 10) / 10; e.zid = z.kljuc; x += e.sirina; });
        z.zauzeto = x;
        // instalacija iza korpusa (automatski): sudopera, rerna i korpusi iza kojih su po merama voda ili struja → bez lesonita, treća rasponka dole pozadi
        const tacke = (o.instalacije || []).filter(t => t && t.zid === z.kljuc && t.x != null).map(t => t.x);
        z.donjiRed.forEach(e => { if (!e.prazno && e.tip === "DONJI" && !e.masina) e.instalacija = !!(e.hasSink || e.rerna || tacke.some(x => x >= e.x && x <= e.x + e.sirina)); });
        napraviGornji(z, o);
        // gornje bočne deko maske: iznad svake donje (niske) deko maske, kad ima gornjih – visine gornjeg + 18 mm (do vrha položene deko lajsne)
        if (o.gornji !== false) z.donjiRed.filter(e => e.deko && !e.visoki).forEach(d => {
            const sused = z.gornjiRed.some(g => Math.abs(g.x - (d.x + d.sirina)) < 0.5 || Math.abs(g.x + g.sirina - d.x) < 0.5);
            if (sused) z.gornjiRed.push({ deko: true, gornjiDeko: true, tip: "DEKO", naziv: "Bočna deko maska (gornji)", vrsta: "Bočna deko maska", sirina: DEKO, x: d.x, zid: z.kljuc,
                zOd: STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak, visina: STANDARD.gornjiVisina + DEKO_LAJSNA_DEB, dubina: STANDARD.gornjiDubina, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1 });
        });
        z.gornjiRed.sort((a, b) => a.x - b.x);
        // vrata gornjih elemenata (izbor korisnika po elementu)
        z.gornjiRed.forEach(g => { const m = (o.gornjiMere || {})[z.kljuc + ":" + (g.x0 ?? Math.round(g.x))];   // ručna visina / dubina jednog gornjeg (vrh ostaje u liniji gornjih)
            if (m && !g.deko) { if (m.visina > 20) { const vrh = (g.zOd ?? gornjiDno()) + g.visina; g.visina = m.visina; g.zOd = Math.round((vrh - m.visina) * 10) / 10; g.visinaRucna = m.visina; } if (m.dubina > 15) { g.dubina = m.dubina; g.dubinaRucna = m.dubina; } } });
        z.gornjiRed.forEach(g => { const v = (o.vrataGornjih || {})[z.kljuc + ":" + (g.x0 ?? Math.round(g.x))]; if (v && !g.ugao && !g.deko) { g.frontCount = v; if (g.aspirator) return; g.naziv = `Gornji ${v > 1 ? "dvokrilni" : "jednokrilni"} ${g.sirina}`; g.vrsta = v > 1 ? "Gornji dvokrilni" : "Gornji jednokrilni"; } });
        if (imaBoks(z)) dodajBokseve(z, o); else if (STANDARD.boksevi) { z.bezBokseva = true; gornjiDoVrha(z); }
    }
    dodajVertFioku(zidovi, o);                                         // vertikalna fioka na radnoj ploči (uz visokar ili samostalno)
    const sve = zidovi.flatMap(z => z.donjiRed), gornjiSvi = zidovi.flatMap(z => z.gornjiRed);
    return {
        uloge: Array.isArray(o.ulogeZidova) && o.ulogeZidova.length === zidovi.length ? Object.fromEntries(zidovi.map((z, i) => [z.kljuc, o.ulogeZidova[i]])) : null,
        oblik: zidovi.length > 2 ? "U" : L ? "L" : "ravna", duzina: zidovi[0].duzina, duzina2: L ? zidovi[1].duzina : null, duzina3: zidovi.length > 2 ? zidovi[2].duzina : null, visinaProstora: o.visinaProstora || null, opcije: o,
        zidovi: zidovi.map(z => ({ kljuc: z.kljuc, naziv: z.naziv, duzina: z.duzina, pocetak: z.pocetak || 0, pocetakGornji: z.pocetakGornji, zauzeto: z.zauzeto, donjiRed: z.donjiRed, gornjiRed: z.gornjiRed, ...(z.bezBokseva ? { bezBokseva: true } : {}), ...(z.ugaoBezBokseva ? { ugaoBezBokseva: true } : {}), ...(z.krajBezBokseva ? { krajBezBokseva: true } : {}) })),
        elementi: [...sve.filter(e => !e.prazno), ...gornjiSvi],
        praznine: sve.filter(e => e.prazno),
        donjiRed: sve, gornjiRed: gornjiSvi
    };
}

// Boksevi iznad gornjih (specifikacija): širina prati gornji ispod, bez polica, klapna nagore (2 šarke + 2 amortizera),
// dubina korpusa 400–500 mm + front, pa izlaze ispred gornjih. Ispod njih horizontalna deko maska 18 mm (model3d).
// Zid koji počinje od ugla: prvi boks počinje 50 mm od fronta bokseva susednog zida (razmak pokriva deko maska).
export const MASKA_BOKSA = 1.8, BOKS_MIN = 30, BOKS_MAX = 120;   // ručna širina boksa: 300–1200 mm
export const pocetakBokseva = z => (z.pocetakGornji || 0) > 0 ? Math.round((0.3 + (z.ugaoBezBokseva ? STANDARD.gornjiDubina : STANDARD.boksDubina + RAZMAK_UGLA) + 1.8) * 10) / 10 : 0;   // susedni zid bez bokseva: od fronta njegovih visećih (do vrha)
// zid bez bokseva (boksevi samo na drugom zidu): viseći idu do vrha – do linije vrha bokseva (+ maska), lajsna preko njih
function gornjiDoVrha(z) {
    const r = v => Math.round(v * 10) / 10, vrh = gornjiDno() + STANDARD.gornjiVisina, dod = r(MASKA_BOKSA + STANDARD.boksVisina);
    for (const g of z.gornjiRed) {
        const top = (g.zOd ?? gornjiDno()) + g.visina;
        if (g.visinaRucna) continue;
        if (Math.abs(top - vrh) < 0.5 || (g.gornjiDeko && Math.abs(top - vrh - DEKO_LAJSNA_DEB) < 0.5)) { g.visina = r(g.visina + dod); g.doVrha = true; }
    }
}
function dodajBokseve(z, o = {}) {
    const r = v => Math.round(v * 10) / 10, zB = r(gornjiDno() + STANDARD.gornjiVisina + MASKA_BOKSA), od = pocetakBokseva(z);
    const kraj = z.krajBezBokseva ? r(z.duzina - (0.3 + STANDARD.gornjiDubina + 1.8)) : Infinity;   // sledeći zid bez bokseva: boksevi staju na frontu njegovih visećih (do vrha)
    const lista = [];
    let usk = null;                                                // preuzak boks (< 400 mm): spaja se sa susednim boksom (pre ili posle); bez suseda ostaje uzak – bez rupe u redu
    const spoji = () => { if (!usk) return; const p = lista[lista.length - 1];
        if (p && Math.abs(p.x + p.w - usk.x) < 0.5) p.w = r(p.w + usk.w); else if (usk.w >= 15) lista.push(usk); usk = null; };
    for (const g of z.gornjiRed.filter(g => !g.deko && !g.iznadFrizidera && (g.zOd ?? gornjiDno()) + g.visina <= gornjiDno() + STANDARD.gornjiVisina + 0.5).sort((a, b) => a.x - b.x)) {   // korpus iznad visokog prozora već ide do vrha – bez boksa
        let x = g.x, w = g.sirina;
        g.podBoksom = true;
        if (x < od || (z.ugaoBezBokseva && !lista.length && !usk && x > od && x - od < 5)) { w = r(w - (od - x)); x = od; }   // uz ugao: od fronta bokseva / visećih susednog zida
        if (x + w > kraj) w = r(kraj - x);
        if (w <= 0) continue;
        if (usk && Math.abs(usk.x + usk.w - x) < 0.5) { if (w < GORNJI_MIN || usk.w < GORNJI_MIN) { x = usk.x; w = r(w + usk.w); usk = null; } else spoji(); } else spoji();
        if (w < GORNJI_MIN) { usk = { x, w, g }; continue; }
        lista.push({ x, w, g });
    }
    spoji();
    // ručna širina boksa (izbor korisnika): o.boksSirine = { "A:0": 60 } (zid + redni broj boksa); razliku preuzima susedni boks (desni, pa levi), red ostaje iste dužine
    const ruc = o.boksSirine || {}, uz = (a, b) => a && b && Math.abs(a.x + a.w - b.x) < 0.5;
    lista.forEach((b, i) => {
        const zeli = Number(ruc[z.kljuc + ":" + i]); if (!(zeli > 0)) return;
        const des = uz(b, lista[i + 1]) ? lista[i + 1] : null, lev = !des && uz(lista[i - 1], b) ? lista[i - 1] : null, s = des || lev;
        if (!s) return;
        const d = r(Math.max(-(BOKS_MAX - s.w), BOKS_MIN - b.w, Math.min(s.w - BOKS_MIN, BOKS_MAX - b.w, zeli - b.w)));
        b.w = r(b.w + d); s.w = r(s.w - d);
        if (des) des.x = r(des.x + d); else b.x = r(b.x - d);
    });
    // crevo aspiratora iza bokseva: plići boks iznad aspiratora i svi boksevi od njega do kraja zida (ka otvoru)
    const asp = STANDARD.boksCrevo > 0 ? z.gornjiRed.find(g => g.aspirator) : null;
    let strana = STANDARD.boksCrevoStrana || "kraj";
    if (asp && strana === "kraj") strana = asp.x + asp.sirina / 2 < z.duzina / 2 ? "levo" : "desno";
    for (const b of lista) {
        const ispod = asp && b.x < asp.x + asp.sirina - 0.5 && b.x + b.w > asp.x + 0.5;
        const crevo = asp && (ispod || (strana === "levo" && b.x + b.w <= asp.x + 0.5) || (strana === "desno" && b.x >= asp.x + asp.sirina - 0.5)) ? STANDARD.boksCrevo : 0;   // front u ravni, korpus odmaknut od zida
        z.gornjiRed.push(element({ naziv: `Boks ${b.w}${crevo ? " (iza crevo aspiratora)" : ""}`, vrsta: "Boks (klapna nagore)", tip: "GORNJI", boks: true, sirina: b.w, visina: STANDARD.boksVisina, dubina: r(STANDARD.boksDubina - crevo), ...(crevo ? { crevo } : {}),
            zOd: zB, frontCount: 1, shelfCount: 0, amortizer: true, x: b.x, x0: (b.g.x0 ?? Math.round(b.g.x)) + 10000, bi: lista.indexOf(b), zid: z.kljuc }));
    }
}
// Samostojeći frižider: mere frižidera (od korisnika ili po šifri uređaja); niša = širina frižidera + 1 cm sa svake strane
export const FRIZIDER = { sirina: 60, visina: 186, dubina: 65, razmakGore: 3, vazduh: 1, korpusIznadDubina: 56 };   // korpus iznad: širina frižidera + 10 mm, dubina 560 + front
export const vrhKuhinje = () => STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak + STANDARD.gornjiVisina + (STANDARD.boksevi ? MASKA_BOKSA + STANDARD.boksVisina : 0);   // gornja linija (vrh gornjih, ili vrh bokseva kad ih ima)
// Obloga zida (iverica 18 mm, kad nema pločica): od radne ploče do dna gornjih, duž radne ploče; ne ide iza stuba, visokih i frižidera, ni preko prozora
export const OBLOGA_DEB = 1.8, OBLOGA_KOMAD = 280;
export function oblogaZida(z, o = {}) {
    const seg = [];
    let tek = null;
    for (const e of z.donjiRed || []) {
        const ide = !e.kolona && !e.stub && ((e.tip === "DONJI" && !e.prazno) || (e.deko && !e.visoki));
        if (!ide) { tek = null; continue; }
        if (tek && Math.abs(tek[1] - e.x) < 0.5) tek[1] = e.x + e.sirina; else seg.push(tek = [e.x, e.x + e.sirina]);
    }
    const radnaVrh = STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina;
    let out = seg;
    for (const p of (o.prozori || []).filter(p => p && p.zid === z.kljuc && p.sirina > 0 && (Number(p.parapet) || 90) < radnaVrh + STANDARD.razmak)) {
        const a = p.x, b = p.x + p.sirina;
        out = out.flatMap(([x0, x1]) => b <= x0 || a >= x1 ? [[x0, x1]] : [[x0, Math.min(x1, a)], [Math.max(x0, b), x1]].filter(([u, v]) => v - u >= 5));
    }
    return out.map(([a, b]) => [Math.round(a * 10) / 10, Math.round(b * 10) / 10]);
}
function mestoZaFrizider(o) {
    const s = Number(o.frizSirina) || FRIZIDER.sirina, v = Number(o.frizVisina) || FRIZIDER.visina, d = Number(o.frizDubina) || FRIZIDER.dubina;
    // niša = frižider + 10 mm (cirkulacija vazduha) + 2 × 18 mm deko maske – bez W908 stranica (npr. 600 → 646 mm)
    return { prazno: true, frizider: true, frizRam: true, naziv: "Mesto za samostojeći frižider", sirina: Math.round((s + FRIZIDER.vazduh + 2 * DEKO) * 10) / 10, frizSirina: s, frizVisina: v, frizDubina: d };
}
// Korpus iznad samostojećeg frižidera: od vrha frižidera + 3 cm slobodno do gornje linije kuhinje (ako ima bar 15 cm)
function korpusIznadFrizidera(e) {
    const ispod = e.frizRam ? DEKO : 0;                                   // samostojeći: između frižidera i korpusa vodoravna deko maska 18 mm (dezen bočnih maski)
    const od = Math.ceil((e.frizVisina || FRIZIDER.visina) + FRIZIDER.razmakGore) + ispod, h = Math.floor(vrhKuhinje() - od);
    if (h < 15) return null;
    const ram = e.frizRam ? DEKO : 0, sir = Math.round((e.sirina - 2 * ram) * 10) / 10;      // korpus iznad je između deko maski: širina frižidera + 10 mm
    return element({ naziv: `Gornji iznad frižidera ${sir}`, vrsta: "Gornji iznad frižidera", tip: "GORNJI", sirina: sir, visina: h,
        dubina: e.frizRam ? FRIZIDER.korpusIznadDubina : Math.min(60, Math.round(e.frizDubina || FRIZIDER.dubina)), frontCount: sir >= 60 ? 2 : 1, shelfCount: 0, zOd: od, iznadFrizidera: true, maskaIspod: ispod || 0, x: e.x + ram });
}
// Gornji red iznad donjih (osim iznad visokara i frižidera); iznad ploče aspirator; u uglu gornji slepi element
function napraviGornji(z, o) {
    z.gornjiRed = [];
    for (const e of z.donjiRed) {
        if (e.deko || e.vertFioka) continue;                         // iznad bočne deko maske i vertikalne fioke (od poda) nema gornjeg
        if (o.gornji === false && !e.frizider) continue;            // bez gornjih: ostaje samo korpus iznad frižidera
        if (e.frizider || (e.prazno && /frižider/i.test(e.naziv || ""))) { const k = korpusIznadFrizidera(e); if (k) { k.zid = z.kljuc; z.gornjiRed.push(k); } continue; }
        if ((e.prazno && !e.maska && !e.sporet) || e.tip === "PLAKAR" || e.maska) continue;   // iznad samostojećeg šporeta ide aspirator
        if (e.ugao) {
            // gornji slepi ide do zida u uglu (bez zazora od 7 mm koji ima donji red); dodatni deo ide u vrata
            const doZida = Math.round((z.duzina - (e.x + e.sirina)) * 10) / 10;
            const w = Math.round((UGAO.gornjiSirina + (doZida > 0 && doZida < 5 ? doZida : 0)) * 10) / 10, dodatak = e.sirina - UGAO.gornjiSirina;
            if (dodatak >= 30) { const g = gornjiEl(o, dodatak, e.x, false); g.zid = z.kljuc; z.gornjiRed.push(g); }
            z.gornjiRed.push(element({ naziv: `Gornji ugaoni (slepi ugao) ${w}`, vrsta: "Gornji ugaoni – slepi ugao", tip: "GORNJI", sirina: w,
                visina: STANDARD.gornjiVisina, dubina: STANDARD.gornjiDubina, frontCount: 1, slepiUgao: 1, slepoCm: UGAO.gornjiSlepo, shelfCount: policeGornjih(o), ugao: true, slepoDesno: true,
                led: !!o.led, ledM: o.led ? (w - UGAO.gornjiSlepo) / 100 : 0, x: e.x + e.sirina - UGAO.gornjiSirina, zid: z.kljuc }));
            continue;
        }
        if (e.ploca && o.aspirator !== false && e.plocaStrana) { const g = gornjiEl(o, e.sirina, e.x, true); g.zid = z.kljuc; g.aspSiri = true; z.gornjiRed.push(g); continue; }   // korpus ploče proširen uz visoki: gornji za aspirator iste širine (pravilo korisnika)
        if (e.ploca && o.aspirator !== false && e.sirina !== ASPIRATOR_SIRINA(o)) {        // aspirator je uvek 60 cm (osim ako se ne traži drugačije); ostatak je običan gornji
            const a = Math.min(e.sirina, ASPIRATOR_SIRINA(o)), ost = e.sirina - a, levo = Math.floor(ost / 2), desno = ost - levo;
            let x = e.x;
            for (const [w, asp] of [[levo, false], [a, true], [desno, false]]) { if (w <= 0) continue; const g = gornjiEl(o, w, x, asp); g.zid = z.kljuc; z.gornjiRed.push(g); x += w; }
            continue;
        }
        const g = gornjiEl(o, e.sirina, e.x, !!e.ploca && o.aspirator !== false);
        g.zid = z.kljuc;
        z.gornjiRed.push(g);
    }
    if (z.pocetakGornji != null && z.donjiRed.length && z.gornjiRed.length && !z.gornjiRed[0].iznadFrizidera) {   // zid B: gornji red počinje 32 cm od ugla
        // Gornji su uvek iste širine kao donji ispod njih (pravilo korisnika); jedino ugao odstupa:
        // između gornjeg slepog ugla (32 cm) i početka donjeg reda (60 cm) ide poseban uski gornji element (deo ugla).
        const prvi = z.gornjiRed[0], razlika = (z.pocetak || 0) - z.pocetakGornji;
        if (razlika > 0) { const g = gornjiEl(o, razlika, prvi.x - razlika, false); g.zid = z.kljuc; g.uzUgao = true; z.gornjiRed.unshift(g); }
    }
    if (o.gornji !== false) okoProzora(z, o);
    aspirator600(z, o);
    spojiUskeGornje(z, o);
    podeliSirokeGornje(z, o);
    z.gornjiRed.forEach(g => { g.x0 = Math.round(g.x); });          // položaj pre ručnih širina: ključ za ručne izmene gornjeg
    rucneSirineGornjih(z, o);
}
// Ručna širina gornjeg korpusa (izbor korisnika): o.gornjiSirine = { "A:123": 45 } (ključ = zid + položaj pre izmene, cm).
// Razliku preuzima susedni obični gornji (desni, pa levi), tako da red ostaje iste dužine; nijedan nije uži od 300 mm ni širi od 1200 mm.
export const GORNJI_MAX = 120;
export const menjaSirinuGornjeg = g => !!g && !g.deko && !g.boks && !g.ugao && !g.aspirator && !g.iznadFrizidera && !g.iznadProzora;
function rucneSirineGornjih(z, o) {
    const ruc = o.gornjiSirine || {}, r = v => Math.round(v * 10) / 10;
    const zameni = (stari, sirina, x) => { const n = gornjiEl(o, sirina, x, false); Object.assign(n, { zid: z.kljuc, x0: stari.x0, uzUgao: stari.uzUgao, doProzora: stari.doProzora, sirinaRucna: stari.sirinaRucna });
        z.gornjiRed.splice(z.gornjiRed.indexOf(stari), 1, n); return n; };
    for (const pocetni of [...z.gornjiRed]) {
        const zeli = Number(ruc[z.kljuc + ":" + pocetni.x0]);
        const g = z.gornjiRed.find(x => x.x0 === pocetni.x0 && menjaSirinuGornjeg(x));
        if (!g || !(zeli > 0)) continue;
        const i = z.gornjiRed.indexOf(g), des = z.gornjiRed[i + 1], lev = z.gornjiRed[i - 1];
        const D = menjaSirinuGornjeg(des) && Math.abs(g.x + g.sirina - des.x) < 0.5 ? des : null;
        const L = menjaSirinuGornjeg(lev) && Math.abs(lev.x + lev.sirina - g.x) < 0.5 ? lev : null;
        // koliko sused može da da (g se širi) ili primi (g se sužava)
        const moze = s => !s ? [0, 0] : [Math.max(0, s.sirina - GORNJI_MIN), Math.max(0, GORNJI_MAX - s.sirina)];
        let raz = r(Math.min(GORNJI_MAX, Math.max(GORNJI_MIN, zeli)) - g.sirina);
        if (!raz) { g.sirinaRucna = true; continue; }
        const [dD, pD] = moze(D), [dL, pL] = moze(L);
        raz = raz > 0 ? Math.min(raz, dD + dL) : -Math.min(-raz, pD + pL);
        if (!raz) continue;                                                // nema suseda koji može da se prilagodi
        const odD = raz > 0 ? Math.min(raz, dD) : -Math.min(-raz, pD), odL = r(raz - odD);
        let x = g.x;
        if (odL && L) { zameni(L, r(L.sirina - odL), L.x); x = r(g.x - odL); }
        const n = zameni(g, r(g.sirina + raz), x); n.sirinaRucna = true;
        if (odD && D) zameni(D, r(D.sirina - odD), r(n.x + n.sirina));
    }
}
// Korpus za aspirator uvek 600 mm: ako je iznad užeg donjeg korpusa, proširi se na 600 (centrirano), a susedni gornji se suze
function aspirator600(z, o) {
    const obican = g => g && !g.deko && !g.ugao && !g.aspirator && !g.iznadFrizidera && !g.iznadProzora;
    for (const g of z.gornjiRed.filter(x => x.aspirator && !x.aspSiri && Math.abs(x.sirina - 60) > 0.05)) {
        const i = z.gornjiRed.indexOf(g), lev = z.gornjiRed[i - 1], des = z.gornjiRed[i + 1];
        let fali = Math.round((60 - g.sirina) * 10) / 10, levo = 0, desno = 0;
        const mozeL = obican(lev) && Math.abs(lev.x + lev.sirina - g.x) < 0.5 ? lev.sirina : 0, mozeD = obican(des) && Math.abs(g.x + g.sirina - des.x) < 0.5 ? des.sirina : 0;
        levo = Math.min(mozeL, fali / 2); desno = Math.min(mozeD, fali - levo); levo = Math.min(mozeL, fali - desno);
        const zamena = (stari, sirina, x) => { const n = gornjiEl(o, sirina, x, false); n.zid = z.kljuc; z.gornjiRed.splice(z.gornjiRed.indexOf(stari), 1, n); };
        if (levo > 0) { if (lev.sirina - levo >= 1) zamena(lev, Math.round((lev.sirina - levo) * 10) / 10, lev.x); else z.gornjiRed.splice(z.gornjiRed.indexOf(lev), 1); }
        if (desno > 0) { if (des.sirina - desno >= 1) zamena(des, Math.round((des.sirina - desno) * 10) / 10, des.x + desno); else z.gornjiRed.splice(z.gornjiRed.indexOf(des), 1); }
        const n = gornjiEl(o, Math.round((g.sirina + levo + desno) * 10) / 10, Math.round((g.x - levo) * 10) / 10, true); n.zid = z.kljuc;
        z.gornjiRed.splice(z.gornjiRed.indexOf(g), 1, n);
    }
}
// Pravilo korisnika: viseći element nije uži od 400 mm – uži se spaja sa susednim običnim gornjim (desnim, inače levim)
export const GORNJI_MIN = 40;
function spojiUskeGornje(z, o) {
    const obican = g => g && !g.deko && !g.ugao && !g.aspirator && !g.iznadFrizidera && !g.iznadProzora;
    for (let i = 0; i < z.gornjiRed.length; i++) {
        const g = z.gornjiRed[i];
        if (!obican(g) || g.sirina >= GORNJI_MIN - 0.05) continue;
        const des = z.gornjiRed[i + 1], lev = z.gornjiRed[i - 1];
        const sused = obican(des) && Math.abs(g.x + g.sirina - des.x) < 0.5 ? des : obican(lev) && Math.abs(lev.x + lev.sirina - g.x) < 0.5 ? lev : null;
        if (!sused) continue;
        const x0 = Math.min(g.x, sused.x), w = Math.round((g.sirina + sused.sirina) * 10) / 10;
        const n = gornjiEl(o, w, x0, false); n.zid = z.kljuc; n.uzUgao = g.uzUgao || sused.uzUgao;
        z.gornjiRed.splice(Math.min(i, z.gornjiRed.indexOf(sused)), 2, n);
        i = -1;
    }
}
// Pravilo korisnika: obični gornji širi od 100 cm deli se na jednake korpuse (krilo gornjeg do ~50 cm; npr. 125,4 → 2 × 62,7)
export const GORNJI_DELI_PREKO = 100;
function podeliSirokeGornje(z, o) {
    const obican = g => g && !g.deko && !g.ugao && !g.aspirator && !g.iznadFrizidera && !g.iznadProzora;
    for (const g of [...z.gornjiRed]) {
        if (!obican(g) || g.sirina <= GORNJI_DELI_PREKO + 0.05) continue;
        const n = Math.ceil(g.sirina / GORNJI_DELI_PREKO - 1e-9), novi = [];
        let x = g.x;
        for (let i = 0; i < n; i++) {
            const w = i === n - 1 ? Math.round((g.x + g.sirina - x) * 10) / 10 : Math.round(g.sirina / n * 10) / 10;
            const d = gornjiEl(o, w, Math.round(x * 10) / 10, false); d.zid = z.kljuc; d.uzUgao = g.uzUgao; d.doProzora = g.doProzora;
            novi.push(d); x += w;
        }
        z.gornjiRed.splice(z.gornjiRed.indexOf(g), 1, ...novi);
    }
}
// Prozor na zidu: gornji korpusi koji idu do prozora staju 20 mm od bočne strane prozora (skraćuju se, najmanje 150 mm, inače otpadaju),
// a iznad prozora (ako ima mesta) idu korpusi od 20 mm iznad prozora do linije gornjih, celom širinom između korpusa pored prozora.
function okoProzora(z, o) {
    const gDno = gornjiDno(), vrhG = gDno + STANDARD.gornjiVisina, vrhSve = STANDARD.boksevi ? vrhG + MASKA_BOKSA + STANDARD.boksVisina : vrhG;   // visok prozor: korpus iznad ide do vrha kuhinje (linija vrha bokseva)
    for (const p of (o.prozori || []).filter(p => p && p.zid === z.kljuc && p.sirina > 0)) {
        const top = (Number(p.parapet) || 90) + (Number(p.visina) || 140);
        if (top + PROZOR_RAZMAK <= gDno) continue;                                 // prozor je ispod gornjih – ne smeta im
        let a = Math.max(0, p.x - PROZOR_RAZMAK), b = Math.min(z.duzina, p.x + p.sirina + PROZOR_RAZMAK);
        const novi = [], sredina = p.x + p.sirina / 2, a0 = a, b0 = b; let bezAsp = false;
        for (const g of z.gornjiRed) {
            if (g.x + g.sirina <= a0 + 0.05 || g.x >= b0 - 0.05) { novi.push(g); continue; }
            // ugao i korpus iznad frižidera ostaju; korpus iznad prozora ide samo do njih
            if (g.deko || g.ugao || g.iznadFrizidera) { if (!g.deko) { novi.push(g); if (g.x + g.sirina / 2 < sredina) a = Math.max(a, g.x + g.sirina); else b = Math.min(b, g.x); } continue; }
            const levo = Math.round((a - g.x) * 10) / 10, desno = Math.round((g.x + g.sirina - b) * 10) / 10;
            if (g.aspirator) bezAsp = true;                                       // ploča ispod prozora: gornji aspirator ne može
            if (levo >= 15) { const n = gornjiEl(o, levo, g.x, false); n.zid = z.kljuc; n.doProzora = true; novi.push(n); }
            if (desno >= 15) { const n = gornjiEl(o, desno, b, false); n.zid = z.kljuc; n.doProzora = true; novi.push(n); }
        }
        // korpusi do prozora (najbliži sa obe strane): deko maska 18 mm na strani prozora – prozor ostaje slobodan
        // maske prozora: ako iznad prozora ima korpusa – samo do njih (korpusi iznad prozora prelaze preko maski); inače do deko lajsne
        const od = Math.round((top + PROZOR_RAZMAK) * 10) / 10, vrh = od + DEKO + PROZOR_LAJSNA + 15 > vrhG ? vrhSve : vrhG, h = Math.round((vrh - od - DEKO - PROZOR_LAJSNA) * 10) / 10, iznad = h >= 15 && b - a >= 15;
        const kaoBoks = vrh === vrhSve && vrh > vrhG && o.boksIznadProzora === "da" && STANDARD.boksevi && (o.bokseviZid && o.bokseviZid !== "svi" ? o.bokseviZid === z.kljuc : !o.bokseviZidovi || !o.bokseviZidovi.length || o.bokseviZidovi.includes(z.kljuc));   // visok prozor u liniji bokseva: iznad njega boks (pitanje u merama)
        const dubIznad = kaoBoks ? STANDARD.boksDubina : STANDARD.gornjiDubina;
        const maska = x => ({ deko: true, gornjiDeko: true, prozorMaska: true, tip: "DEKO", naziv: "Bočna deko maska (do prozora)", vrsta: "Bočna deko maska", sirina: DEKO, x: Math.round(x * 10) / 10, zid: z.kljuc,
            zOd: gornjiDno(), visina: iznad ? Math.round((od - gornjiDno()) * 10) / 10 : STANDARD.gornjiVisina, dubina: STANDARD.gornjiDubina, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1 });
        const korpusi = novi.filter(g => !g.deko && !g.iznadProzora && !g.iznadFrizidera && !g.ugao);
        const L = korpusi.filter(g => g.x + g.sirina <= a + 0.05).sort((x, y) => (y.x + y.sirina) - (x.x + x.sirina))[0];
        const R = korpusi.filter(g => g.x >= b - 0.05).sort((x, y) => x.x - y.x)[0];
        const zamena = (stari, nov) => { nov.zid = z.kljuc; nov.doProzora = true; novi.splice(novi.indexOf(stari), 1, nov); };
        // maska je 20 mm od prozora, najbliži korpus se proširi / suzi do maske (bez razmaka)
        // deko maske uvek sa obe strane prozora (gde ima mesta do zida); uz masku najbliži korpus se proširi / suzi, a preuzak (< 150 mm) se ukloni
        let mL = false, mD = false;
        if (a - DEKO >= -0.05) { mL = true;
            if (L && a - DEKO - L.x >= 15) zamena(L, gornjiEl(o, Math.round((a - DEKO - L.x) * 10) / 10, L.x, false)); else if (L && L.x + L.sirina > a - DEKO + 0.05) novi.splice(novi.indexOf(L), 1);
            novi.push(maska(a - DEKO)); }
        if (b + DEKO <= z.duzina + 0.05) { mD = true;
            if (R && R.x + R.sirina - b - DEKO >= 15) zamena(R, gornjiEl(o, Math.round((R.x + R.sirina - b - DEKO) * 10) / 10, b + DEKO, false)); else if (R && R.x < b + DEKO - 0.05) novi.splice(novi.indexOf(R), 1);
            novi.push(maska(b)); }
        // iznad prozora: donja deko maska 18 mm (20 mm iznad prozora) preko bočnih maski, na njoj korpusi; od vrha korpusa do deko lajsne 9 mm
        const xa = mL ? a - DEKO : a, w = Math.round(((mD ? b + DEKO : b) - xa) * 10) / 10;
        if (iznad) {
            novi.push({ deko: true, gornjiDeko: true, prozorDno: true, tip: "DEKO", naziv: "Donja deko maska (iznad prozora)", vrsta: "Donja deko maska", sirina: w, x: Math.round(xa * 10) / 10, zid: z.kljuc,
                zOd: od, visina: DEKO, dubina: dubIznad, frontCount: 0, drawerCount: 0, shelfCount: 0, kol: 1 });
            const n = w > 100 ? 2 : 1, sir = Math.round(w / n * 10) / 10;          // širi od 1000 mm: dva korpusa
            for (let i = 0; i < n; i++) novi.push(element({ naziv: kaoBoks ? `Boks iznad prozora ${sir}` : `Gornji iznad prozora ${sir}`, vrsta: kaoBoks ? "Boks (klapna nagore)" : "Gornji iznad prozora", tip: "GORNJI", sirina: sir, visina: h,
                ...(kaoBoks ? { boks: true, amortizer: true } : {}), dubina: dubIznad, frontCount: kaoBoks ? 1 : sir >= 60 ? 2 : 1, shelfCount: !kaoBoks && h >= 45 ? 1 : 0, zOd: Math.round((od + DEKO) * 10) / 10, iznadProzora: true, bezAspiratora: bezAsp, x: Math.round((xa + i * sir) * 10) / 10, zid: z.kljuc }));
        }
        z.gornjiRed = novi.sort((x, y) => x.x - y.x);
    }
}

// Korpusi koji smeju da se rašire: donji sa vratima (bez fioka, nije mašina, rerna/ploča ni ugao) i korpus sudopere
export const sirljiv = e => e && !e.prazno && e.tip === "DONJI" && !e.drawerCount && !e.masina && !e.rerna && !e.ploca && !e.ugao && !e.zica;
// Usklađivanje zida: zbir donjih korpusa = raspoloživa dužina (bez razmaka i bez preklapanja).
// Razlika (višak ili manjak) ide u korpuse sa vratima, pa u sudoperu; granice: vrata 30–100 cm, sudopera 60–120 cm.
// izuzmi: korpus koji je korisnik upravo menjao (ne dira se). Vraća razliku koja nije mogla da se rasporedi (0 = zid je tačan).
export function uskladiZid(red, raspolozivo, izuzmi = null) {
    const zbir = () => red.reduce((a, e) => a + e.sirina, 0);
    let razlika = raspolozivo - zbir();
    const kandidati = [...red.filter(e => sirljiv(e) && !e.hasSink && e !== izuzmi), ...red.filter(e => sirljiv(e) && e.hasSink && e !== izuzmi)];
    const granica = e => e.hasSink ? [60, 120] : [30, 100];
    for (let krug = 0; krug < 2 && razlika !== 0; krug++) {
        for (const e of kandidati) {
            if (razlika === 0) break;
            const [min, max] = krug === 0 ? granica(e) : [e.hasSink ? 60 : 30, 150];   // drugi krug: preko 100 samo ako baš mora
            const nova = Math.min(max, Math.max(min, e.sirina + razlika));
            if (nova !== e.sirina) { razlika -= nova - e.sirina; promeniSirinu(e, nova); }
        }
    }
    if (razlika !== 0) for (const e of red.filter(x => x && !x.prazno && x.tip === "DONJI" && x.drawerCount && !x.ploca && !x.rerna && !x.ugao && !x.masina && x !== izuzmi)) {   // poslednje: fiokar (ne ispod ploče), 30–100 cm
        if (razlika === 0) break;
        const nova = Math.min(100, Math.max(30, e.sirina + razlika));
        if (nova !== e.sirina) { razlika = Math.round((razlika - (nova - e.sirina)) * 10) / 10; promeniSirinu(e, nova); }
    }
    // maske koje su ostale od ranije se uklanjaju kad zid može da se uskladi bez njih
    for (let i = red.length - 1; i >= 0; i--) if (red[i].maska && razlika === 0 && raspolozivo === zbir()) { /* zadržana samo ako je bila potrebna */ }
    return razlika;
}
// Ručni raspored: { zidovi: [{ kljuc, naziv, duzina, pocetak, pocetakGornji, donjiRed: [...] }] } – širine menja korisnik.
export function planIzRasporeda(raspored, o) {
    postaviMere(o);
    const zidovi = raspored.zidovi.map((z, zi) => ({ ...z, ...(z.pocetak > 0 ? { pocetak: pocetakUgla((raspored.zidovi[zi - 1] || {}).kljuc), pocetakGornji: pocetakGornjegUgla() } : {}), donjiRed: z.donjiRed.map(e => e.kolona || (e.tip === "PLAKAR" && (e.rerna || e.mikrotalasna)) ? stubElement(visinaVisokara(o), e.rerna, e.mikrotalasna, 60, e) : ({ ...e, ...(e.tip === "DONJI" && !e.prazno ? { visina: e.visinaRucna || STANDARD.donjiVisina, dubina: e.dubinaRucna || (e.rerna ? DUBINA_UREDJAJA : STANDARD.donjiDubina) } : e.tip === "PLAKAR" ? { visina: Math.round((visinaVisokara(o) - (e.vrataPoVisini ? IZNAD_FRIZIDERA : 0)) * 10) / 10 } : {}),
        })) }));
    bezFiokaraUzUgao(zidovi);
    for (const z of zidovi) { const imao = z.donjiRed.some(e => e.deko); z.donjiRed = saDekoMaskama(z.donjiRed, z); z.donjiRed.forEach(e => { if (e.deko) e.visina = e.visoki ? visinaVisokara(o) + (e.kolonaMaska ? DEKO_LAJSNA_DEB : 0) : STANDARD.donjiVisina; });
        if (!imao || Math.abs(z.donjiRed.reduce((a, e) => a + e.sirina, 0) - korisnoZida(z)) > 0.05) uskladiZid(z.donjiRed, korisnoZida(z)); }   // stari raspored (bez maski ili bez zazora 7 mm): uskladi      // stari ručni raspored bez maski: napravi mesto za njih
    return zavrsi(zidovi, o);
}
// Sačuvaj raspored (samo donji red) da bi se širine mogle menjati pojedinačno
export function rasporedIzPlana(plan) {
    return { zidovi: plan.zidovi.map(z => ({ kljuc: z.kljuc, naziv: z.naziv, duzina: z.duzina, pocetak: z.pocetak, pocetakGornji: z.pocetakGornji,
        donjiRed: z.donjiRed.map(e => { const { x, zid, ...ostalo } = e; return ostalo; }) })) };
}
// Promena širine jednog donjeg elementa (naziv prati širinu)
export function promeniSirinu(e, sirina) {
    e.sirina = Math.max(15, Math.min(150, Math.round(sirina * 10) / 10));
    if (e.naziv) e.naziv = e.naziv.replace(/\b\d{2,3}(?:\.\d+)*\b(?!.*\b\d{2,3}\b)/, String(e.sirina));   // i stara širina sa decimalom (63.4 → 63.4, ne 63.4.4)
    if (!e.masina && !e.ugao && !e.hasSink && !e.drawerCount && e.tip === "DONJI" && !e.rucnoVrata) { e.frontCount = e.sirina >= 60 ? 2 : 1; e.vrsta = e.sirina >= 60 ? "Donji dvokrilni" : "Donji jednokrilni"; }
    if (e.tip === "PLAKAR" && !e.rucnoVrata) e.frontCount = e.sirina >= 60 ? 2 : 1;
    if (e.maska) e.naziv = `Maska ${Math.round(e.sirina * 10)} mm`;
}
// Aspirator: korpus je 4 cm kraći (vrh u liniji sa ostalim gornjim), u tih 4 cm dole ide prednja maska aspiratora
export const MASKA_ASPIRATORA = 4;
const ASPIRATOR_SIRINA = () => 60;                                   // pravilo korisnika: korpus za aspirator je uvek 600 mm spoljne mere
const gornjiDno = () => STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina + STANDARD.razmak;
// ===== Vertikalna fioka (izvlačna polica za tegle i flaše) – pravila korisnika (prompt_vertikalna_fioka.md) =====
// Korpus 18 mm: gornja i donja ploča preko stranica (D × W), stranice (H − 36) × D, HDF (H − 4) × (W − 4), front naležući (H − 3) × (W − 3) ide sa fiokom.
// Fioka: 13 mm od unutrašnjosti korpusa svuda (klizači): Wf = W − 62, Hf = H − 62, Df = D − 10; police tako da je svetla visina pregrade 280–320 mm.
// Uz visokar (stub ili frižider) fioka stoji na radnoj ploči do vrha visećih, ispod je običan donji element; samostalno: na radnoj ploči ili od dna donjih do vrha visećih.
// Deko maska (dezen fronta) na slobodnoj strani – uz visokar uvek, samostalno od poda po izboru (obe, leva, desna).
export const VF = { min: 25, max: 40, pod: 30, dubina: 51, zazor: 1.3, hMin: 28, hMax: 32 };
export function vfPolice(Hu) {                                       // Hu = Hf − 36 mm (cm) → broj polica n i svetla visina pregrade h
    const h = n => (Hu - D18 * n) / (n + 1);
    let best = null;
    for (let n = 0; n <= 12; n++) { const v = h(n); if (v >= VF.hMin && v <= VF.hMax) return { n, h: Math.round(v * 100) / 100, uOpsegu: true };
        const d = v < VF.hMin ? VF.hMin - v : v - VF.hMax; if (!best || d < best.d) best = { n, h: Math.round(v * 100) / 100, d }; }
    return { n: best.n, h: best.h, uOpsegu: false };
}
const D18 = 1.8;
export function vfMere(e) {                                         // mere korpusa i fioke (cm)
    const W = e.vfSirina, H = e.visina, Dk = e.dubina || VF.dubina, Wf = W - 2 * D18 - 2 * VF.zazor, Hf = H - 2 * D18 - 2 * VF.zazor, Df = Dk - 1, Hu = Hf - 2 * D18;
    const p = vfPolice(Hu);
    const police = Array.from({ length: p.n }, (_, i) => Math.round((VF.zazor + 3 * D18 + (i + 1) * p.h + i * D18) * 100) / 100);   // donja ivica police od dna korpusa: 13 + 18 + 18 + i·h + (i − 1)·18
    const klizaci = []; for (let z = 10; z <= Hf - 5; z += 40) klizaci.push(z);   // bočni klizači od dna fioke: 100, 500, 900 … mm
    return { W, H, D: Dk, Wf, Hf, Df, Hu, n: p.n, h: p.h, uOpsegu: p.uOpsegu, police, klizaci };
}
function vfElement(o, W, H, z0, maskaL, maskaD, otvor, naziv, dubina = STANDARD.visokarDubina) {   // dubina kao visokar, front u ravni sa visokarom; ručno upisana visina i dubina imaju prednost
    if (Number(o.vfVisina) > 20) H = Number(o.vfVisina); if (Number(o.vfDubina) > 20) dubina = Number(o.vfDubina);
    const sir = Math.round((W + (maskaL ? D18 : 0) + (maskaD ? D18 : 0)) * 10) / 10;
    return element({ naziv: naziv || `Vertikalna fioka ${Math.round(W * 10)}`, vrsta: "Vertikalna fioka", tip: "VFIOKA", vertFioka: true, sirina: sir, vfSirina: W, visina: Math.round(H * 10) / 10, zOd: z0,
        dubina, frontCount: 0, drawerCount: 0, shelfCount: 0, vfMaskaL: !!maskaL, vfMaskaD: !!maskaD, vfOtvor: otvor });
}
const vfSirinaIz = o => Math.min(VF.max, Math.max(VF.min, Number(o.vfSirina) || VF.pod));
const vrhVisecih = () => gornjiDno() + STANDARD.gornjiVisina + (STANDARD.boksevi ? MASKA_BOKSA + STANDARD.boksVisina : 0);   // ima bokseva: do vrha bokseva (i zid bez bokseva – viseći idu do te linije)
// fioka na radnoj ploči (u gornjem redu): od x0 do x1 zauzima mesto, gornji koji se preklapaju se skraćuju (ili uklanjaju ako ostanu uži od 15 cm)
function vfNaRadnoj(z, e, x0) {
    e.x = Math.round(x0 * 10) / 10; e.zid = z.kljuc;
    const x1 = e.x + e.sirina, ostaju = [];
    for (const g of z.gornjiRed) {
        const a = g.x, b = g.x + g.sirina;
        if (b <= e.x + 0.05 || a >= x1 - 0.05) { ostaju.push(g); continue; }
        const levo = Math.max(0, e.x - a), desno = Math.max(0, b - x1);
        if (g.deko || g.ugao || Math.max(levo, desno) < 15) continue;     // i boks iznad fioke: skraćuje se (fioka ide do vrha bokseva)
        const w = Math.round(Math.max(levo, desno) * 10) / 10;
        if (levo >= desno) g.sirina = w; else { g.x = Math.round(x1 * 10) / 10; g.sirina = w; }
        g.naziv = g.boks ? String(g.naziv || "").replace(/^Boks [\d.]+/, "Boks " + w) : String(g.naziv || "").replace(/\d+(\.\d+)?\s*$/, String(w)); ostaju.push(g);
    }
    z.gornjiRed = [...ostaju, e].sort((p, q) => p.x - q.x);
}
// postavljanje posle gornjeg reda (zavrsi): uz visokar ili samostalno na radnoj ploči
function dodajVertFioku(zidovi, o) {
    if (!o.vf || o.vf === "ne") return;
    const W = vfSirinaIz(o), z0 = STANDARD.nogice + STANDARD.donjiVisina + STANDARD.radnaDebljina;
    if (o.vf === "visokar") return;                                   // uz visokar: sklop sa stubom ili od poda (napraviPlan)
    if (o.vf === "visokar_staro") {
        const jeVisokar = e => o.vfUz === "friz" ? (e.vrataPoVisini || e.frizRam || (e.prazno && /frižider/i.test(e.naziv || ""))) : e.kolona;
        for (const z of zidovi) {
            const i = z.donjiRed.findIndex(jeVisokar); if (i < 0) continue;
            let a = i, b = i;                                             // visokar sa svojim deko maskama
            while (a > 0 && z.donjiRed[a - 1].deko && z.donjiRed[a - 1].visoki) a--;
            while (b < z.donjiRed.length - 1 && z.donjiRed[b + 1].deko && z.donjiRed[b + 1].visoki) b++;
            const desno = o.vfStrana !== "levo", H = vrhVisecih(z) - z0;
            const vis = z.donjiRed[i], e = vfElement(o, W, H, z0, !desno, desno, desno ? "desno" : "levo", null, vis.dubinaRucna > 20 ? vis.dubinaRucna : vis.dubina || STANDARD.visokarDubina);   // maska na slobodnoj strani, otvor suprotno od visokara; dubina kao visokar
            e.uzVisokar = true;
            const x0 = desno ? z.donjiRed[b].x + z.donjiRed[b].sirina : z.donjiRed[a].x - e.sirina;
            vfNaRadnoj(z, e, x0); return;
        }
        return;
    }
    const z = zidovi.find(x => x.kljuc === (o.vfZid || "A")) || zidovi[0];
    if (o.vfVar === "B") return;                                      // od dna do vrha: već u donjem redu (napraviPlan)
    const desniKraj = o.vfKraj === "desno", H = vrhVisecih(z) - z0;
    const e = vfElement(o, W, H, z0, !desniKraj, desniKraj, desniKraj ? "levo" : "desno");   // maska na kraju zida, otvor ka kuhinji
    const red = z.donjiRed.filter(x => !x.prazno || x.maska);
    if (!red.length) return;
    vfNaRadnoj(z, e, desniKraj ? red[red.length - 1].x + red[red.length - 1].sirina - e.sirina : red[0].x);
}
// od dna donjih do vrha visećih (samostalno, varijanta B): element u donjem redu na kraju zida, maske po izboru
function vfOdPoda(o) {
    const W = vfSirinaIz(o), z0 = STANDARD.nogice, H = vrhVisecih() - z0;
    const m = o.vfMaske || "obe", desniKraj = o.vfKraj === "desno";
    const e = vfElement(o, W, H, z0, m === "obe" || m === "levo", m === "obe" || m === "desno", desniKraj ? "levo" : "desno"); e.odPoda = true; return e;   // od poda: sopstvene nogice
}
function gornjiEl(o, sirina, x, asp) {
    sirina = Math.round(sirina * 10) / 10;                         // bez ostataka zaokruživanja u nazivu (npr. 29.2000000001)
    return element({
        ...(asp ? { zOd: gornjiDno() + MASKA_ASPIRATORA, maskaAsp: MASKA_ASPIRATORA } : {}),
        naziv: asp ? `Gornji za aspirator ${sirina}` : `Gornji ${sirina >= 60 ? "dvokrilni" : "jednokrilni"} ${sirina}`,
        vrsta: asp ? "Gornji za aspirator" : sirina >= 60 ? "Gornji dvokrilni" : "Gornji jednokrilni",
        tip: "GORNJI", sirina, visina: STANDARD.gornjiVisina - (asp ? MASKA_ASPIRATORA : 0), dubina: STANDARD.gornjiDubina,
        frontCount: asp ? (sirina > 60.3 ? 2 : 1) : sirina >= 60 ? 2 : 1, shelfCount: asp ? 1 : policeGornjih(o), aspirator: asp,          // korpus za aspirator ima jednu policu
        led: !!o.led && !asp, ledM: o.led && !asp ? sirina / 100 : 0, x
    });
}

// Police u gornjim elementima: izbor korisnika (1–3, važi za sve gornje) ili automatski; police su uvek na jednakom razmaku
export function policeGornjih(o = {}) {
    const izbor = Number(o.policeGornji);
    if ([1, 2, 3].includes(izbor)) return izbor;
    // pravilo korisnika: (visina gornjeg − 36 mm gornja i donja horizontala) / 250 mm, naniže; 720 → 2, 900 → 3
    const unutra = STANDARD.gornjiVisina - 2 * 1.8;
    return Math.max(1, Math.min(3, Math.floor(unutra / 25)));
}

// Vrsta donjeg korpusa (izbor korisnika dodirom u nacrtu):
// "vrata" (n = 1 ili 2), "fiokar" (n = 3 ili 4), "sudopera", "rerna".
// Uvek je jedna sudopera i jedna rerna: stara postaje korpus sa vratima. Ploča za kuvanje uvek ide iznad ugradne rerne.
// raspored fioka: "A" 150+150+150+duboka, "B" 150+150+duboka, "C" 150+150+dve duboke, "J2"–"J6" sve jednake (dele visinu korpusa)
export const FIOKE_KOD = /^([ABC]|J[2-6])$/;
export const fiokarOpcije = k => { const m = /^J([2-6])$/.exec(String(k)); return m ? { drawerCount: Number(m[1]), dveDuboke: false, jednakeFioke: true } : { drawerCount: k === "B" ? 3 : 4, dveDuboke: k === "C", jednakeFioke: false }; };
export function promeniVrstu(zidovi, e, vrsta, n) {
    const svi = zidovi.flatMap(z => z.donjiRed);
    const uVrata = (x, br) => {
        Object.assign(x, { hasSink: false, rerna: false, zica: false, drawerCount: 0, frontCount: br || (x.sirina >= 60 ? 2 : 1), shelfCount: 1, rucnoVrata: !!br });
        x.vrsta = x.frontCount > 1 ? "Donji dvokrilni" : "Donji jednokrilni"; x.naziv = `Donji element ${x.sirina}`;
    };
    const bezZice = x => { x.zica = false; };
    if (vrsta !== "zica") bezZice(e);
    if (vrsta === "vrata") uVrata(e, n === 1 ? 1 : 2);
    else if (vrsta === "zica") {                                     // izvlačna žičana korpa: jedan front, ručica uvek na sredini fronta
        Object.assign(e, { hasSink: false, rerna: false, drawerCount: 0, frontCount: 1, zica: true, shelfCount: 0, rucnoVrata: true });
        e.vrsta = "Element za žicu"; e.naziv = `Element za žicu ${e.sirina}`;
    }
    else if (vrsta === "fiokar") {                                    // n = "A" 150+150+150+duboka, "B" 150+150+duboka (3 fioke), "C" 150+150+dve duboke
        Object.assign(e, { hasSink: false, rerna: false, frontCount: 0, ...fiokarOpcije(n), shelfCount: 0 });
        e.vrsta = "Fiokar"; e.naziv = `Fiokar ${e.sirina}`;
    } else if (vrsta === "sudopera") {
        svi.filter(x => x !== e && x.hasSink).forEach(x => uVrata(x));
        Object.assign(e, { hasSink: true, rerna: false, drawerCount: 0, frontCount: n === 1 || n === 2 ? n : e.sirina >= 60 ? 2 : 1, shelfCount: 0, rucnoVrata: n === 1 || n === 2 });
        e.vrsta = "Element sudopere"; e.naziv = `Element sudopere ${e.sirina}`;
    } else if (vrsta === "rerna") {
        svi.filter(x => x !== e && x.rerna && x.tip === "DONJI").forEach(x => uVrata(x));
        svi.forEach(x => { if (x !== e) x.ploca = false; });          // ploča (i aspirator) prelaze iznad rerne
        Object.assign(e, { hasSink: false, rerna: true, ploca: true, frontCount: 0, drawerCount: 1, shelfCount: 0 });
        e.vrsta = "Element za ugradnu rernu"; e.naziv = `Element za rernu ${e.sirina} (ploča iznad)`;
    }
    return e;
}
// Vrsta korpusa za prikaz u editoru
export function vrstaKorpusa(e) {
    if (e.zica) return "zica";
    if (e.hasSink) return "sudopera";
    if (e.rerna && e.tip === "DONJI") return "rerna";
    if (e.drawerCount && !e.frontCount) return "fiokar";
    return "vrata";
}

// Da li je korpus na poziciji i uz slepi ugao: sused ugaonog korpusa na istom zidu, ili prvi korpus zida koji počinje od ugla
// Fiokar nikada ne ide uz slepi ugao: korpus do ugla (pored ugaonog na istom zidu i prvi na susednom zidu) postaje korpus sa vratima
function bezFiokaraUzUgao(zidovi) {
    for (const z of zidovi) z.donjiRed.forEach((e, i) => { if (uzSlepiUgao(z, i) && e.drawerCount && !e.frontCount && !e.rerna) {
        Object.assign(e, { drawerCount: 0, frontCount: e.sirina >= 60 ? 2 : 1, shelfCount: 1 });
        e.vrsta = e.frontCount > 1 ? "Donji dvokrilni" : "Donji jednokrilni"; e.naziv = e.ploca ? `Element ispod ploče ${e.sirina}` : `Donji element ${e.sirina}`;
    } });
}
export function uzSlepiUgao(z, i) {
    const red = z.donjiRed, e = red[i];
    if (!e || e.prazno || e.ugao) return false;
    if ((red[i + 1] && red[i + 1].ugao) || (red[i - 1] && red[i - 1].ugao)) return true;
    const prvi = red.findIndex(x => !x.prazno || x.maska);
    return (z.pocetak || 0) > 0 && i === prvi;
}
// ===== Jedan korpus (SketchUp: Extensions → MiSt Nameštaj → Jedan korpus) – svi postojeći korpusi kuhinje, svaki sa svojim podešavanjima =====
export const VRSTE_JEDNOG = [
    ["donji", "Donji sa vratima"], ["fiokar", "Fiokar"], ["sudopera", "Element sudopere"], ["rerna", "Element za ugradnu rernu"], ["zica", "Element za žicu"],
    ["masina", "Front mašine za sudove"], ["donjiUgao", "Donji ugaoni – slepi ugao"], ["gornji", "Gornji sa vratima"], ["aspirator", "Gornji za aspirator"],
    ["gornjiUgao", "Gornji ugaoni – slepi ugao"], ["boks", "Boks (klapna nagore)"], ["iznadFriz", "Gornji iznad frižidera"], ["visokar", "Visokar (ostava)"],
    ["frizVisokar", "Visokar za ugradni frižider"], ["stub", "Stub (rerna / mikrotalasna)"],
    ["otvorenaG", "Otvorena polica – gornja"], ["otvorenaD", "Otvorena polica – donja"], ["otvorenaV", "Otvorena polica – visoka"]];   // otvorene: bez vrata, ceo korpus u dezenu fronta
// podrazumevane mere po vrsti (cm): širina, visina, dubina
export function mereJednog(vrsta) {
    const S = STANDARD, gornji = ["gornji", "aspirator", "gornjiUgao", "otvorenaG"].includes(vrsta);
    if (vrsta === "donjiUgao") return { sirina: UGAO.donjiSirina, visina: S.donjiVisina, dubina: S.donjiDubina };
    if (vrsta === "gornjiUgao") return { sirina: UGAO.gornjiSirina, visina: S.gornjiVisina, dubina: S.gornjiDubina };
    if (vrsta === "boks") return { sirina: 60, visina: 35, dubina: 45 };
    if (vrsta === "iznadFriz") return { sirina: 60, visina: 40, dubina: FRIZIDER.korpusIznadDubina };
    if (["visokar", "frizVisokar", "stub", "otvorenaV"].includes(vrsta)) return { sirina: 60, visina: 210, dubina: S.visokarDubina };
    if (vrsta === "sudopera") return { sirina: 80, visina: S.donjiVisina, dubina: S.donjiDubina };
    return { sirina: 60, visina: gornji ? S.gornjiVisina : S.donjiVisina, dubina: gornji ? S.gornjiDubina : S.donjiDubina };
}
// o: sirina, visina, dubina, vrata (1/2), police, fioke ("A"/"B"/"C"), led, rerna, mikro (stub)
export function jedanKorpus(vrsta, o = {}) {
    const m = { ...mereJednog(vrsta) };
    for (const k of ["sirina", "visina", "dubina"]) if (Number(o[k]) > 0) m[k] = Math.round(Number(o[k]) * 10) / 10;
    const W = m.sirina, vr = Number(o.vrata) === 1 || Number(o.vrata) === 2 ? Number(o.vrata) : (W >= 60 ? 2 : 1);
    const pol = Number.isFinite(Number(o.police)) && o.police !== "" && o.police != null ? Math.max(0, Math.min(8, Number(o.police))) : null;
    const led = !!o.led, base = { sirina: W, visina: m.visina, dubina: m.dubina, x: 0, jedan: true };
    const S = STANDARD, gDno = S.nogice + S.donjiVisina + S.radnaDebljina + S.razmak;
    let e;
    if (vrsta === "donji") e = element({ ...base, naziv: `Donji element ${W}`, vrsta: vr > 1 ? "Donji dvokrilni" : "Donji jednokrilni", frontCount: vr, shelfCount: pol ?? 1 });
    else if (vrsta === "fiokar") { const f = FIOKE_KOD.test(o.fioke) ? o.fioke : "A";
        e = element({ ...base, naziv: `Fiokar ${W}`, vrsta: "Fiokar", frontCount: 0, ...fiokarOpcije(f), shelfCount: 0 }); }
    else if (vrsta === "sudopera") e = element({ ...base, naziv: `Element sudopere ${W}`, vrsta: "Element sudopere", frontCount: vr, shelfCount: 0, hasSink: true });
    else if (vrsta === "rerna") e = element({ ...base, naziv: `Element za rernu ${W}`, vrsta: "Element za ugradnu rernu", frontCount: 0, drawerCount: 1, shelfCount: 0, rerna: true, ploca: true });
    else if (vrsta === "zica") e = element({ ...base, naziv: `Element za žicu ${W}`, vrsta: "Element za žicu", frontCount: 1, shelfCount: 0, zica: true, rucnoVrata: true });
    else if (vrsta === "masina") e = element({ ...base, naziv: `Mašina za sudove ${W}`, vrsta: "Front mašine za sudove", frontCount: 1, shelfCount: 0, masina: true });
    else if (vrsta === "donjiUgao") e = element({ ...base, naziv: `Ugaoni element (slepi ugao) ${W}`, vrsta: "Donji ugaoni – slepi ugao", frontCount: 1, slepiUgao: 1, slepoCm: Math.min(UGAO.donjiSlepo, W - 20), shelfCount: pol ?? 1, ugao: true, slepoDesno: true });
    else if (vrsta === "gornji") e = element({ ...base, naziv: `Gornji ${vr > 1 ? "dvokrilni" : "jednokrilni"} ${W}`, vrsta: vr > 1 ? "Gornji dvokrilni" : "Gornji jednokrilni", tip: "GORNJI", frontCount: vr, shelfCount: pol ?? policeGornjih(), led, ledM: led ? W / 100 : 0, zOd: gDno });
    else if (vrsta === "aspirator") e = element({ ...base, naziv: `Gornji za aspirator ${W}`, vrsta: "Gornji za aspirator", tip: "GORNJI", frontCount: vr, shelfCount: pol ?? 1, aspirator: true, zOd: gDno + MASKA_ASPIRATORA, maskaAsp: MASKA_ASPIRATORA });
    else if (vrsta === "gornjiUgao") e = element({ ...base, naziv: `Gornji ugaoni (slepi ugao) ${W}`, vrsta: "Gornji ugaoni – slepi ugao", tip: "GORNJI", frontCount: 1, slepiUgao: 1, slepoCm: Math.min(UGAO.gornjiSlepo, W - 20), shelfCount: pol ?? policeGornjih(), ugao: true, slepoDesno: true, led, ledM: led ? (W - UGAO.gornjiSlepo) / 100 : 0, zOd: gDno });
    else if (vrsta === "boks") e = element({ ...base, naziv: `Boks ${W}`, vrsta: "Boks (klapna nagore)", tip: "GORNJI", boks: true, frontCount: 1, shelfCount: 0, amortizer: true, zOd: gDno + S.gornjiVisina + MASKA_BOKSA });
    else if (vrsta === "iznadFriz") e = element({ ...base, naziv: `Gornji iznad frižidera ${W}`, vrsta: "Gornji iznad frižidera", tip: "GORNJI", frontCount: vr, shelfCount: pol ?? 0, zOd: FRIZIDER.visina + FRIZIDER.razmakGore, iznadFrizidera: true });
    else if (vrsta === "visokar") e = element({ ...base, naziv: `Visokar ${W}`, vrsta: "Visokar (ostava)", tip: "PLAKAR", frontCount: vr, shelfCount: pol ?? 4 });
    else if (vrsta === "frizVisokar") e = element({ ...base, naziv: `Visokar za frižider ${W}`, vrsta: "Visokar za ugradni frižider", tip: "PLAKAR", frontCount: vr, vrataPoVisini: true, shelfCount: pol ?? 1 });
    else if (vrsta === "stub") { const rer = o.rerna !== false, mik = !!o.mikro || !rer;
        e = stubElement(m.visina, rer, mik, W, { dubinaRucna: m.dubina, stubFiokar: FIOKE_KOD.test(o.fioke) ? o.fioke : "C" }); e.x = 0; e.jedan = true; }
    else if (vrsta === "otvorenaG") e = element({ ...base, naziv: `Otvorena polica gornja ${W}`, vrsta: "Otvorena polica – gornja", tip: "GORNJI", otvoren: true, frontCount: 0, shelfCount: pol ?? policeGornjih() });
    else if (vrsta === "otvorenaD") e = element({ ...base, naziv: `Otvorena polica donja ${W}`, vrsta: "Otvorena polica – donja", otvoren: true, frontCount: 0, shelfCount: pol ?? 1 });
    else if (vrsta === "otvorenaV") e = element({ ...base, naziv: `Otvorena polica visoka ${W}`, vrsta: "Otvorena polica – visoka", tip: "PLAKAR", otvoren: true, frontCount: 0, shelfCount: pol ?? 4 });
    else throw new Error("Nepoznata vrsta korpusa: " + vrsta);
    return e;
}
