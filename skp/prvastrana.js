// 📖 Prva strana projekta (28.12.): desno su sve stavke sa brojevima, levo je velika slika i objašnjenje stavke koja se menja. Isto za sve vrste projekata.
// Na telefonu slika stoji ispod dodirnute stavke. Slike daje aplikacija (ključ stavke → svg), a tekstovi su ovde.
export const OPISI = {
    cokla: "Cokla je uspravna ploča pri podu, ispred nogica. Meri se od poda do dna donjih korpusa. Kad je promenite, ukupna visina ostaje ista, a korpusi se smanje ili povećaju.",
    radnaVisina: "Meri se od poda do gornje ivice radne ploče. Kad je promenite, donji korpusi postaju viši ili niži.",
    razmak: "Meri se od gornje ivice radne ploče do dna visećih. Tu dolaze pločice, utičnice i aspirator. Kad ga povećate, viseći idu naviše.",
    gornjiVisina: "Visina visećih korpusa, od njihovog dna do vrha. „Do plafona“ znači da viseći idu skroz gore, a na vrhu je deko lajsna.",
    boksVisina: "Boks je red iznad visećih. Sam zauzima ono što ostane do plafona, a možete da upišete i svoju meru, pa se viseći prilagode.",
    dubinaKorpusa: "Dubina donjeg korpusa bez vrata. Radna ploča je 40 mm dublja od korpusa. Visoki elementi ostaju 560 mm.",
    gornjiDubina: "Dubina visećeg korpusa bez vrata, od zida ka napred.",
    boksDubina: "Dubina boksa, od zida do njegove prednje strane.",
    ugaoMaska: "Maska stoji u uglu između dva reda, da se vrata i fioke ne udaraju.",
    policeDonji: "Koliko polica ide u svaki donji korpus sa vratima.",
    policeGornji: "Koliko polica ide u svaki viseći korpus. „Automatski“ bira po visini korpusa.",
    policaKraca: "Koliko je polica povučena unazad od prednje ivice korpusa, da ne smeta vratima.",
    boksOdZida: "Koliko je boks odmaknut od zida. Tu prolaze kablovi i crevo aspiratora.",
    zavrsnaMaska: "Deko maska je uspravna ploča od 18 mm u dezenu fronta. Zatvara bok na kraju kuhinje, pored frižidera i pored stuba. Ovde birate da li je jedna cela ili su posebno donja i viseća.",
    maskaDubina: "Dubina bočne deko maske, od zida do njene prednje ivice.",
    lajsnaSirina: "Deko lajsna leži na vrhu visećih. Širina se meri od njene prednje ivice ka zidu.",
    lajsnaKomad: "Najduži komad deko lajsne koji se seče iz jednog dela. Duži red se pravi iz više komada.",
    crevoAsp: "Podnica korpusa za aspirator je uvek 140 mm iznad donje ivice, da ispod nje stane aspirator. Ovde birate šta pokriva crevo iznad nje: deko polica sa plitkim policama spreda, ili stub oko creva sa dubljim policama koje imaju usek.",
    glodalo: "Glodalo u unutrašnjem uglu useka ostavlja zaobljenje jednako svom poluprečniku, a stub ima oštre uglove. Zazor oko stuba je najmanje 3 mm, a za deblje glodalo program ga sam povećava, da polica legne bez doterivanja.",
    maskaAspirator: "Mala maska ispod korpusa u kome je aspirator. Zatvara prazninu sa prednje strane.",
    umanjenjeDubine: "Donji korpus može da bude plići, a iza njega ostane prazno za cevi. Front i radna ploča ostaju na svom mestu.",
    lesonitLedja: "Leđa korpusa od lesonita. Kod sudopere, rerne i instalacija obično se izostavljaju, da može da se priđe zidu.",
    otvaranje: "Kako se otvaraju vrata i fioke.", golaBoja: "Boja aluminijumske lajsne kod gola sistema.", rucicaMasine: "Mašina za sudove ne može na push, pa njen front uvek ima ručicu.", lajsnaPreko: "Da li gola lajsna prelazi i preko mašine za sudove i rerne.",
    kantDonjih: "Boja trake na prednjim ivicama donjih korpusa. Kod gole i gerovanih vrata ta ivica se vidi kroz kanal za prste.",
    profilL: "L profil stoji ispod radne ploče, iznad prvog fronta.", profilU: "U profil stoji između dve fioke.", profilDubina: "Koliko se bočna stranica useče da profil uđe u nju.", profilSipka: "Najduži komad koji se seče iz šipke od 4 m.",
    golaZazor: "Prazan prostor iznad fronta u koji ulaze prsti.", golaVisina: "Visina useka u stranici i deko lajsne koja ga zatvara.", visecaIspod: "Viseća vrata su niža od dna korpusa, pa se hvataju odozdo.",
    frizider: "Samostojeći frižider stoji između dve maske. Ugradni ide u visoki korpus, iza vrata.", kuvanje: "Gde stoji rerna: ispod ploče za kuvanje, u visokom stubu ili je nema.", masina: "Širina mašine za sudove.", mikrotalasna: "Ugradna mikrotalasna ide u korpus, a samostojeća nema svoje mesto u rasporedu.",
    aspirator: "Aspirator je u visećem korpusu, iznad ploče za kuvanje.", ploca: "Veličina ploče za kuvanje.", plocaTip: "Indukciona ploča mora da ima vazduha ispod sebe.", masinaTip: "Ugradna je iza fronta, a samostojeća se vidi.",
    kanta: "Kanta za đubre se izvlači iz korpusa ispod sudopere.", zica: "Uski element sa žičanim korpama koje se izvlače.", popupSuko: "Utičnica koja se izvlači iz radne ploče.", led: "LED traka ispod visećih osvetljava radnu ploču.", gornji: "Da li kuhinja ima viseće korpuse.", boksevi: "Još jedan red iznad visećih, do plafona.", visokar: "Visoki korpus za ostavu.",
    marka: "Marka šarki i klizača piše u porudžbini. Cena se zbog marke ne menja sama, upisuje se u Cenovniku.", usporivac: "Sa usporivačem vrata i fioke poslednji deo zatvaraju polako i tiho.",
    sarke2: "Vrata do ove visine dobijaju 2 šarke.", sarke3: "Vrata do ove visine dobijaju 3 šarke.", sarke4: "Vrata do ove visine dobijaju 4 šarke, a viša 5.", s164sarka: "Koliko šrafova ide na jednu šarku. Po tome se računa okov.",
    // garderober
    dubina: "Dubina korpusa bez leđa i vrata.", dubinaU: "Sve zajedno, od zida do prednje strane vrata. Kad promenite jednu dubinu, druga se sama izračuna.", stubKrati: "Kod stuba u zidu korpus može da bude plići ili da se useče oko stuba.", maskaRavno: "Uska maska uz zid može da bude u ravni sa kliznim vratima ili ispred njih.",
    maskaLdub: "Širina uske maske spreda, od vrata ka zidu.", maskaDdub: "Širina uske maske spreda, od vrata ka zidu.", bezCokle: "Sa coklom su nogice sakrivene. Bez cokle garderober stoji na dekorativnim nogicama, a maske idu do dna korpusa.", nogiceV: "Visina dekorativnih nogica koje se vide.", bezLajsne: "Bez gornje lajsne korpus ide do vrha, pa nema praznog prostora.",
    levo: "Ako je leva strana vidna, maska ide po celoj dubini. Uz zid ide uska maska koja se vidi samo spreda.", desno: "Ako je desna strana vidna, maska ide po celoj dubini. Uz zid ide uska maska koja se vidi samo spreda.",
    ugao: "Kako se rešava ugao: slepi korpus ulazi iza drugog reda, a L korpus ide oko ugla.", slepiUgao: "Na kom je zidu slepi korpus i koja je maska u uglu.", gornjiG: "Poseban gornji korpus od 500 mm, iznad donjeg.", vrata: "Obična vrata su na šarkama. Klizna idu po šini i traže više dubine.", jednaVrata: "Vrata mogu da idu preko gornjeg i donjeg korpusa ili da budu podeljena.",
    zazorVrata: "Prazan prostor oko svakih vrata, da se ne dodiruju.", sarka: "Koliko su vrata ispred korpusa zbog šarke.", preklop: "Koliko jedno klizno krilo ide preko drugog.", mehanizam: "Dubina koju zauzima mehanizam kliznih vrata.", kliznoPlice: "Kad u istom redu ima i običnih i kliznih vrata, korpus sa kliznim je plići, da svi frontovi budu u istoj ravni.",
    policaUvucena: "Koliko je polica povučena unazad od prednje ivice korpusa.", coklaUvucena: "Koliko je cokla povučena unazad, da ima mesta za stopala.", fiokaZazor: "Prazan prostor oko fronta svake fioke.", bocnaLajsna: "Širina uske maske uz zid, od vrata ka zidu iza garderobera.", zazorZid: "Prazan prostor između zida i maske, jer zid nikad nije sasvim ravan.",
    // cipelar
    "c.sirina": "Ukupna širina cipelara. Najmanje 400 mm. Maske su uračunate u ovu meru, pa je korpus sa maskama uži.", "c.doPlafona": "„Do plafona“: cipelar je 10 mm niži od plafona, a na vrhu leži deko lajsna u boji fronta. „Po meri“: sami upisujete visinu.", "c.plafon": "Od poda do plafona. Upišite najmanju meru, jer plafon ne mora da bude ravan. Ista mera važi u celom projektu.", "c.visina": "Ukupna visina, od poda do vrha, zajedno sa coklom.",
    "c.dubina": "Od zida do prednje strane vrata. Za cipele na ravnoj polici treba oko 350 mm.", "c.maske": "Maske su ploče od 18 mm u boji fronta koje zatvaraju bok. Upisana širina je uvek sve zajedno, pa se sa maskama korpus smanji.",
    "c.maskaL": "Bez maske, vidna strana ili uz zid. Uz zid ostaje 7 mm praznog prostora do zida.", "c.maskaD": "Bez maske, vidna strana ili uz zid. Uz zid ostaje 7 mm praznog prostora do zida.", "c.maskaLdub": "Cela pokriva korpus, lesonit od 3 mm i vrata sa zazorom, 20 mm. Plića je široka 150 mm, ili koliko upišete, i vidi se samo spreda.", "c.maskaDdub": "Cela pokriva korpus, lesonit od 3 mm i vrata sa zazorom, 20 mm. Plića je široka 150 mm, ili koliko upišete, i vidi se samo spreda.", "c.bezCokle": "Sa coklom su nogice sakrivene iza ploče pri podu. Bez cokle cipelar stoji na dekorativnim nogicama koje se vide.",
    "c.nogice": "Visina dekorativnih nogica. Ukupna visina ostaje ista, menja se samo korpus. Maske se završavaju kod dna korpusa.",
    "c.cokla": "Uspravna ploča pri podu. Ukupna visina ostaje ista, menja se samo korpus.", "c.vrata": "Broj vrata sam prati širinu, najviše 600 mm po vratima. Kad izaberete sami, ostaje vaš broj.", "c.police": "Police se same rasporede na jednake razmake. Za cipele treba oko 170 mm svetle visine.", "c.mehanizam": "Preklopni mehanizam drži cipele ukoso, pa cipelar može da bude plići.", "c.ledja": "Od čega su leđa cipelara.",
    // šank i ostrvo
    sankIma: "Šank jednim krajem kreće od zida. Ostrvo stoji samo, sa svih strana slobodno. Kad izaberete, ispod se otvore sve mere.",
    "s.vrsta": "Šank jednim krajem kreće od zida. Ostrvo stoji samo, sa svih strana slobodno.", "s.zid": "Zid od koga šank kreće. Kod ostrva je to zid od koga se mere rastojanja.", "s.od": "Od kog kraja zida se meri mesto šanka.", "s.mesto": "Gde na zidu počinje šank, mereno od ugla ili kraja zida do prve ivice ploče.", "s.odZida": "Od zida do prve ivice ostrva. Prolaz do kuhinje neka bude bar 900, a najbolje 1200 mm.",
    "s.spoj": "Ako kuhinja staje kod šanka, šank kreće od samog zida, a donji red i viseći na tom zidu se završavaju kod njega. Ako red ide i iza šanka, šank kreće od ivice radne ploče.", "s.pravac": "Ostrvo može da stoji uporedo sa zidom ili da ide od zida ka sobi.", "s.gleda": "Kuda se otvaraju vrata i fioke. Sa druge strane je zadnja ploča u dezenu fronta i mesto za stolice.",
    "s.sirina": "Dužina cele ploče šanka, od jednog do drugog kraja.", "s.visina": "Od poda do vrha gornje ploče. Ploča od 36 mm je uračunata.", "s.ploca": "Koliko je široka gornja ploča.", "s.dubina": "600 mm: korpus ide do obe ivice ploče. 300 mm: korpus je plići, a ploča bez oslonca prelazi preko, za noge i barske stolice. Zadnja strana od 18 mm je uračunata.", "s.cokla": "Uspravna ploča pri podu. Ukupna visina ostaje ista.",
    "s.broj": "Koliko korpusa ide jedan do drugog. „Automatski“ bira po dužini, do 600 mm po korpusu.", "s.v": "Šta je u ovom korpusu.", "s.fioke": "Koliko fioka ima fiokar.", "s.police": "Koliko polica ima korpus.", "s.w": "Širina ovog korpusa. „Automatski“ deli ono što ostane.",
    // TV i obloga
    "t.sirina": "Širina ovog elementa.", "t.visina": "Visina ovog elementa, od njegovog dna do vrha.", "t.x": "Od levog kraja zida do leve ivice ovog elementa.", "t.odPoda": "Od poda do donje ivice ovog elementa.",
    "o.tip": "Letvice idu na podlogu, sa razmakom. Ploče pokrivaju zid celom površinom.", "o.sirina": "Širina jedne letvice.", "o.razmak": "Željeni razmak između letvica. Stvarni se malo prilagodi, da raspored izađe tačno na dužinu zida.", "o.brojPloca": "Na koliko ploča se deli zid. Prazno znači da se broj sam izračuna.", "o.visina": "Visina obloge od poda. Prazno znači do plafona.", "o.krajL": "Vidljiva leva ivica dobija kant traku.", "o.krajD": "Vidljiva desna ivica dobija kant traku."
};
const izabrano = new Map();   // projekat → stavka čija se slika vidi
const KONTROLE = "[data-mk], [data-k], [data-pj]", kljucOd = e => e.dataset.mk || e.dataset.k || e.dataset.pj;
// h: pravljenje elemenata, id: projekat, grupe: <details> grupe sa poljima, slike(ključ, vrednost) → { svg | cvor, tekst, posle }, siroko: ima li mesta za dve kolone
export function prvaStrana({ h, id, grupe, slike, siroko, posle = [] }) {
    const stavke = [], panel = h("div", { class: "ps-panel", "aria-live": "polite" }), desno = h("div", { class: "ps-desno" }, ...grupe, ...posle), levo = siroko ? h("aside", { class: "ps-levo" }, panel) : null;
    for (const g of grupe) for (const c of g.querySelectorAll(KONTROLE)) {
        const red = c.closest(".iz-zelja") || c.closest(".iz-sa-merom") || c.closest(".iz-red, .iz-prek, label.polje"); if (!red || red.closest(".ps-stavka")) continue;
        const k = kljucOd(c), broj = h("span", { class: "ps-broj", "aria-hidden": "true" }, String(stavke.length + 1)), st = h("div", { class: "ps-stavka", "data-stavka": k }), tekst = [];
        for (let n = red.nextElementSibling; n && n.matches("p.sitno, p.opis") && !n.matches("[data-ostaje]");) { const q = n.nextElementSibling; tekst.push(n); n.remove(); n = q; }   // kratko objašnjenje ispod polja prelazi levo
        const naz = red.querySelector(".iz-pitanje, .naziv-mere") || (red.matches(".iz-prek") ? red.firstElementChild : null), ime = (naz ? [...naz.childNodes].filter(q => q.nodeName !== "SMALL").map(q => q.textContent).join("") : [...red.childNodes].filter(q => q.nodeType === 3).map(q => q.textContent).join("")).replace(/\s*\(standard .*\)$/, "").trim();
        red.replaceWith(st); st.append(broj, red); stavke.push({ k, c, st, tekst, ime, g, broj: stavke.length + 1 });
    }
    const vrednost = s => s.c.matches("select, input") ? s.c.value : s.c.getAttribute("aria-checked") === "true";
    const pokazi = (s, drzi) => {
        if (!s) { panel.replaceChildren(); return; } izabrano.set(id, s.k); const pre = drzi && !siroko ? s.st.getBoundingClientRect().top : null;
        for (const q of stavke) q.st.classList.toggle("aktivna", q === s);
        const o = slike(s.k, vrednost(s)) || {}, okvir = h("div", { class: "ps-slika" + (o.svetla ? " svetla" : "") }); if (o.cvor) okvir.append(o.cvor); else if (o.svg) okvir.innerHTML = o.svg;
        const opis = o.tekst || OPISI[s.k] || OPISI[s.k.replace(/^([ctos])\d+\./, "$1.")];
        panel.replaceChildren(...[h("div", { class: "ps-naslov" }, h("span", { class: "ps-broj" }, String(s.broj)), h("b", {}, s.ime)), okvir.childNodes.length ? okvir : null, o.posle || null, opis ? h("p", { class: "ps-opis" }, opis) : null, ...s.tekst].filter(Boolean));
        if (!siroko) { s.st.after(panel); if (pre != null) { const d = s.st.getBoundingClientRect().top - pre; if (Math.abs(d) > 1) { let e = desno; while (e && !(e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; (e || document.scrollingElement).scrollTop += d; } } }   // red ostaje pod prstom
    };
    let dodir = 0;   // dok je prst spušten slika miruje: inače red pobegne ispod prsta i dodir se izgubi
    for (const s of stavke) { const f = () => { if (izabrano.get(id) !== s.k || !s.st.classList.contains("aktivna")) pokazi(s, true); }; s.st.addEventListener("pointerdown", () => { dodir = Date.now(); }); s.st.addEventListener("click", () => { dodir = 0; f(); }, true); s.st.addEventListener("focusin", () => { if (Date.now() - dodir > 1200) f(); }); }
    for (const g of grupe) g.addEventListener("toggle", () => { const a = stavke.find(s => s.st.classList.contains("aktivna")); if (g.open && !(a && a.g.open && a.g !== g)) pokazi(stavke.find(s => s.g === g)); else if (g.open && uvedene.has(g)) pokazi(stavke.find(s => s.g === g)); else if (!g.open && a && a.g === g) pokazi(stavke.find(s => s.g.open)); });
    const uvedene = new WeakSet(grupe.filter(g => !g.open));   // grupa koju korisnik sam otvori odmah pokaže svoju prvu stavku
    pokazi(stavke.find(s => s.k === izabrano.get(id) && s.g.open) || stavke.find(s => s.g.open));
    return h("div", { class: "ps-dve" + (siroko ? " siroko" : "") }, ...[levo, desno].filter(Boolean));
}
