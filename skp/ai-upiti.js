// Upiti (prompts) za AI. Isti upiti će ići i preko posrednika (Gemini API) u finalnoj verziji.

const PRAVILA = `Ti si iskusan projektant kuhinja po meri u firmi MiSt Enterijer (Srbija). Odgovaraš isključivo na srpskom jeziku (latinica).
Ergonomske mere (UVEK ih koristi, osim ako korisnik ne traži drugačije): radna visina 85 cm (ako na zidu postoje pločice – do donje ivice pločica; sokla 10 cm + korpus + radna ploča 3,8 cm), dubina donjih 60 cm sa pločom;
razmak od radne ploče do gornjih 60 cm = standardna visina pločica (ako su pločice drugačije visine – prema njima); gornji elementi 72 cm visine (ili 90 cm do plafona), dubina korpusa 30 cm + front; korpus za aspirator ima jednu policu; visoki ormar 200–237 cm, vrh u liniji sa gornjim elementima; vrh gornjih i visokih elemenata je najmanje 2 cm ispod plafona (montaža);
prolaz između dva reda elemenata najmanje 120 cm, idealno 130 cm (П kuhinja traži čeoni zid od bar 250 cm); slobodan prostor ispred elemenata oko 90 cm.
Standardne širine elemenata 30, 40, 45, 50, 60, 80 cm.
Mašina za sudove 45 ili 60 cm stoji uz sudoperu. Ploča za kuvanje ne sme biti tik uz sudoperu i treba joj izvod/mesto za aspirator iznad.
Sudopera ide gde je dovod vode i odvod; ploča i rerna gde je jaka struja (trofazni ili jak monofazni priključak).
Iznad ugradne rerne u donjem elementu UVEK ide ugradna ploča za kuvanje. Ploča: 4 ringle (60 cm) ili 2 ringle (30 cm); indukciona ili obična (staklokeramička).
Gornji element za aspirator je UVEK širine 60 cm, osim ako korisnik ne traži drugačije.
Gornji elementi su UVEK iste širine kao donji ispod njih (poravnati), osim slepih uglova u uglovima. Fiokar NIKADA ne ide uz slepi ugao.
Oblici kuhinje: ravna (jedan zid), L (dva zida, jedan ugao), U = П (tri zida: levi, čeoni i desni, dva ugla).`;

export function upitAnaliza({ visina, odgovori, brojSlika, zidovi = [] }) {
    return `${PRAVILA}
${zidovi.length ? "Korisnik je izabrao da kuhinja ide na zidove (gledano sa ulaza): " + zidovi.join(", ") + ". Oblik, dužine i priključke određuj za TE zidove." : ""}

Korisnik je poslao ${brojSlika} slika prostora u kome treba napraviti novu kuhinju. Izmerena visina prostora (pod–plafon): ${visina || "nije uneta"} cm.
Iz visine i poznatih predmeta na slikama (vrata oko 200–205 cm, utičnica oko 8×8 cm na oko 30 ili 110 cm od poda, pločice, stara kuhinja ~86–90 cm visine radne ploče, gornji elementi 72 cm) PROCENI ostale mere.
${odgovori && Object.keys(odgovori).length ? "Korisnik je već odgovorio na pitanja: " + JSON.stringify(odgovori) + ". Ta pitanja NE postavljaj ponovo." : ""}

Zadatak:
1. Odredi da li je prostor prazan ili postoji stara kuhinja.
2. Prazan prostor: pronađi VIDLJIVE priključke (dovod vode, odvod, utičnice, jaka struja, izvod za aspirator/ventilaciju, radijator, prozor, vrata).
   Stara kuhinja: odredi gde su sudopera, šporet/ploča, rerna, frižider, mašina za sudove, aspirator, i kolika je dužina.
   Kod stare kuhinje PRETPOSTAVI da su dovod vode i odvod u korpusu ispod sudopere, a jaka struja iza šporeta/ploče (i rerne), a izvod za aspirator iznad starog aspiratora/šporeta – i tako popuni "prikljucci" (poz = sredina sudopere / šporeta, vidi_se: true), osim ako se jasno vidi drugačije.
3. Proceni dužinu zida za kuhinju u cm. Položaje daj kao procenat dužine zida od levog kraja (0–100) gledano sa slike.
4. Ako nešto važno nije jasno ili se ne vidi (npr. vodovi u zidu), postavi KRATKA pitanja sa 2–4 ponuđena odgovora (uvek i "Ne znam").
   Ako treba još slika, napiši koje tačno (npr. "Slikajte levi ugao izbliza").
   VAŽNO: korisnik meri metrom SAMO visinu prostora. Nikad ne traži merenje metrom ni slike sa mernom trakom – ostale mere procenjuješ ti.
5. Opiši stil prostora (pod, zidovi, svetlo) da bi se predložili dezeni.
6. STUBOVI: ako na slikama vidiš stub (u uglu ili na sredini zida, ispupčenje zida, vertikalnu instalacionu cev obloženu gipsom), navedi ga u "stubovi" sa procenom položaja i mera; korisnik će ih izmeriti metrom. Korpusi zaobilaze stub, a radna ploča se useca tačno oko stuba.
7. STRUJA: proceni da li je priključak za ploču monofazni (230 V, jedna utičnica/kabl 3 žice) ili trofazni (400 V, kabl 5 žica, poseban priključak) – ako ne znaš "nepoznato". Pogledaj da li iznad pločica (ispod gornjih elemenata) postoji dovod struje za LED trake i da li uz njega ima prekidač.

Odgovori ISKLJUČIVO jednim JSON objektom, bez teksta pre i posle, po ovoj šemi:
{
 "tipProstora": "prazan" | "stara_kuhinja",
 "duzinaZidaCm": broj (ravna: zid kuhinje; L i U: LEVI zid do ugla), "duzinaZida2Cm": broj ili null (L i U: ČEONI zid), "duzinaZida3Cm": broj ili null (samo U: DESNI zid od ugla),
 "pouzdanostDuzine": "niska" | "srednja" | "visoka", "kakoJeProcenjeno": "kratko",
 "oblik": "ravna" | "L" | "U" | "nepoznato",
 "prikljucci": { "voda": {"poz": 0-100 ili null, "vidi_se": true|false}, "odvod": {...}, "jakaStruja": {...}, "aspirator": {...} },
 "postojece": [ {"sta": "sudopera|šporet|rerna|frižider|mašina za sudove|aspirator|prozor|vrata|radijator", "poz": 0-100, "sirinaCm": broj ili null} ],
 "pitanja": [ {"id": "kratak_id", "pitanje": "…?", "ponudjeni": ["…", "…", "Ne znam"]} ],
 "potrebneSlike": [ "…" ],
 "stil": {"pod": "…", "zidovi": "…", "svetlo": "svetlo|srednje|tamno", "preporuka": "kratko koje boje i dezeni bi se slagali"},
 "stubovi": [ {"zid": "A"|"B"|"C", "odLevogUglaCm": broj, "sirinaCm": broj (uz zid), "dubinaCm": broj (koliko izlazi iz zida), "uUglu": true|false} ],
 "strujaFaza": "monofazna" | "trofazna" | "nepoznato",
 "ledDovod": {"postoji": true|false, "prekidac": true|false, "poz": 0-100 ili null},
 "napomena": "kratko za korisnika",
 "mereNaSlikama": [ {"mera": "visina|duzina|duzina2|duzina3|voda|struja|aspirator|prozorOd|prozorSirina|prozorParapet|stubOd|stubSirina|stubDubina|ledOd", "slika": redni broj slike od 0, "x1": 0-1000, "y1": 0-1000, "x2": 0-1000, "y2": 0-1000} ]
}
mereNaSlikama: za SVAKU sliku na kojoj se mera vidi, daj liniju koja pokazuje tu meru na slici (x od leve ivice, y od gornje ivice slike, u hiljaditim delovima 0–1000).
Npr. "duzina" = linija duž poda od jednog kraja zida do drugog; "visina" = uspravna linija od poda do plafona; "voda" = linija od levog kraja zida do priključka vode; "struja" = do priključka jake struje; prozor: od kraja zida do prozora, širina prozora, parapet od poda do prozora. Mera koja se ne vidi na slici se ne navodi za tu sliku.`;
}

// Drugi prolaz (korak 4, posle potvrđenih mera): mere su tačne, AI ih NE procenjuje ponovo,
// nego iz slika i mera određuje priključke, postojeće stvari i stil, i postavlja pitanja za bolji raspored.
export function upitAnalizaSaMerama({ visina, mere, prostor, odgovori, brojSlika, zidovi = [] }) {
    return `${PRAVILA}
${zidovi.length ? "Kuhinja ide na zidove (gledano sa ulaza): " + zidovi.join(", ") + "." : ""}

Korisnik je IZMERIO i POTVRDIO mere prostora. OVO SU STVARNE MERE – ne procenjuj ih ponovo i ne menjaj ih:
${JSON.stringify(mere || {})}
Visina prostora (pod–plafon): ${visina || "nije uneta"} cm.
${prostor ? "Prostor je nacrtan u SketchUp-u (zidovi, otvori i natpisi instalacija): " + JSON.stringify(prostor).slice(0, 4000) : ""}
${brojSlika ? `Poslato je ${brojSlika} slika prostora.` : "Slike nisu poslate – radi samo po merama" + (prostor ? " i crtežu iz SketchUp-a." : ".")}
${odgovori && Object.keys(odgovori).length ? "Korisnik je već odgovorio na pitanja: " + JSON.stringify(odgovori) + ". Ta pitanja NE postavljaj ponovo." : ""}

Zadatak – pripremi sve što treba za TRI dobra predloga rasporeda:
1. Uskladi slike sa merama: gde su voda, odvod, jaka struja, izvod za aspirator, prozor, radijator, vrata, stubovi. Gde mera postoji, ona važi; sa slika dodaj samo ono što mera ne kaže.
2. Ako postoji stara kuhinja, šta od nje ostaje ili se zadržava (uređaji, frižider, mašina).
3. Postavi KRATKA pitanja (najviše 6) sa 2–4 ponuđena odgovora (uvek i "Ne znam") samo o onome što menja raspored i što mere ne kažu:
   npr. samostojeći ili ugradni frižider, rerna ispod ploče ili u visokaru, mašina za sudove 45/60/bez, visokar, mikrotalasna, gornji do plafona, šta je važnije (radna površina ili ostava).
   Ne pitaj za mere – one su izmerene.
4. Opiši stil prostora (pod, zidovi, svetlo) za dezene.
5. U "preporuke" daj 2–4 kratke napomene za raspored po ovim merama (npr. "sudopera ispod prozora", "ploča ne sme uz prozor", "visokar uz levi zid").

Odgovori ISKLJUČIVO jednim JSON objektom, bez teksta pre i posle:
{
 "tipProstora": "prazan" | "stara_kuhinja",
 "prikljucci": { "voda": {"odLevogUglaCm": broj ili null, "zid": "A"|"B"|"C", "vidi_se": true|false}, "odvod": {...}, "jakaStruja": {...}, "aspirator": {...} },
 "postojece": [ {"sta": "sudopera|šporet|rerna|frižider|mašina za sudove|aspirator|prozor|vrata|radijator|stub", "zid": "A"|"B"|"C", "odLevogUglaCm": broj ili null, "sirinaCm": broj ili null, "ostaje": true|false} ],
 "pitanja": [ {"id": "kratak_id", "pitanje": "…?", "ponudjeni": ["…", "…", "Ne znam"]} ],
 "stil": {"pod": "…", "zidovi": "…", "svetlo": "svetlo|srednje|tamno", "preporuka": "kratko koje boje i dezeni bi se slagali"},
 "preporuke": [ "…" ],
 "napomena": "kratko za korisnika"
}`;
}

const PLAN_SEMA = `{"oblik": "ravna"|"L"|"U", "duzina": cm (ravna: dužina zida; L i U: dužina LEVOG zida, ugao je na njegovom desnom kraju),
           "duzina2": cm (L i U: dužina ČEONOG zida) ili null, "duzina3": cm (samo U: dužina DESNOG zida) ili null,
           "sudoperaZid": "A"|"B"|"C" (L: A = levi, B = čeoni; U: još C = desni; ploča/rerna ide na DRUGI zid),
           "sudopera": "levo"|"sredina"|"desno" (položaj sudopere na njenom zidu), "masina": 0|45|60,
           "rerna": "donji"|"visokar"|"ne", "frizider": "samostojeci"|"ugradni"|"ne", "visokar": true|false,
           "gornji": true|false, "led": true|false, "ploca": "velika"|"mala", "plocaTip": "indukciona"|"obicna", "rucice": true|false}
STUBOVI (iz izmerenih mera "stubovi"): korpusi se postavljaju OKO stuba (stub zauzima svoju širinu na zidu), radna ploča se useca tačno oko stuba. Sudopera i ploča nikad ispred stuba.
STRUJA: trofazni priključak (400 V) – može indukciona ploča pune snage; monofazni – predloži ploču do 7,4 kW. LED dovod sa prekidačem: LED trake ispod gornjih na taj prekidač; bez prekidača: LED sa senzorom/daljinskim.`;

export function upitPredlozi({ analiza, visina, odgovori }) {
    return `${PRAVILA}

Analiza prostora (slike + izmerene mere; "izmereneMere" su tačne i važe ispred procena, "preporuke" poštuj): ${JSON.stringify(analiza)}
Visina prostora: ${visina} cm. Odgovori korisnika: ${JSON.stringify(odgovori || {})}

Napravi TRI različita predloga RASPOREDA kuhinje za ovaj prostor, poštujući položaj vode, odvoda i struje i odgovore korisnika.
Predlozi se razlikuju po rasporedu (oblik ravna, L ili U/П – samo oblici koji staju u izmerene zidove, gde su sudopera, ploča/rerna, mašina, frižider, visokar, gornji elementi) – NE po dezenima (dezene bira korisnik posebno).
Kod L i U kuhinje ugaone elemente (slepi ugao) postavlja aplikacija sama; sudopera ide na zid gde je voda, a ploča na drugi zid gde je struja.
Mere zidova procenjuj iz analize; zbir širina standardnih elemenata treba da stane u zid.

Odgovori ISKLJUČIVO JSON objektom:
{"predlozi": [ { "naziv": "A – …", "opis": "2–3 rečenice zašto ovaj raspored", "plan": ${PLAN_SEMA} } ] }`;
}

export function upitIzmena({ predlog, tekst }) {
    return `${PRAVILA}

Trenutni raspored kuhinje: ${JSON.stringify(predlog)}
Korisnik traži izmenu: "${String(tekst).slice(0, 500)}"

Izmeni RASPORED prema zahtevu (dezeni se ne menjaju ovde). Ako zahtev nije moguć, ostavi kako jeste i objasni u "odgovor".
Odgovori ISKLJUČIVO JSON objektom: {"odgovor": "kratko šta je promenjeno", "predlog": {"naziv": "…", "opis": "…", "plan": ${PLAN_SEMA}}}`;
}

export function upitDezeni({ analiza, katalog }) {
    return `${PRAVILA}

Stil prostora: ${JSON.stringify((analiza && analiza.stil) || {})}
Predloži 10 dezena za frontove iz kataloga, mešano: 3 jednobojna (J), 4 drvo (D), 2 kamen/beton/metal (K), 1 sjaj (S), koji se slažu sa prostorom.
Katalog (šifra | naziv | vrsta | površina | namena | cena):
${katalog}
Odgovori ISKLJUČIVO JSON objektom: {"dezeni": ["šifra", …10], "zasto": "jedna rečenica"}`;
}
