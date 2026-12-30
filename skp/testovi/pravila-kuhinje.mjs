// Provera pravila slaganja pre objave: node testovi/pravila-kuhinje.mjs [folder aplikacije] [broj kuhinja]. Izlaz 1 = pravilo je prekršeno, ne objavljivati.
import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
const dir = resolve(process.argv[2] || "."), N = Number(process.argv[3]) || 1200, uz = f => import(pathToFileURL(resolve(dir, f)));
const P = await uz("plan.js"), { proveriKuhinju, planKojiStaje } = await uz("pravila.js");
let s = 7; const R = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, pick = a => a[Math.floor(R() * a.length)], r1 = v => Math.round(v * 10) / 10;
const tip = new Map(); let n = 0, tesno = 0, malo = 0, izost = 0, napola = 0; const primer = [];
for (let i = 0; i < N; i++) {
    const oblik = pick(["ravna", "L", "U", "U", "L"]), krajnji = [oblik === "ravna" ? "A" : "B", oblik === "U" ? "C" : "A"], zidovi = ["A", ...krajnji], w = r1(200 + R() * 250);
    const o = { ...P.OPCIJE_PLANA, oblik, duzina: w, duzina2: r1(190 + R() * 200), duzina3: r1(190 + R() * 200), poMerenju: true, sirenje: pick([false, 2, 4, 8, 8]), frizider: pick(["ne", "ugradni", "samostojeci"]), frizZid: pick(zidovi), frizKraj: pick(["levo", "desno"]),
        rerna: pick(["donji", "stub", "ne"]), visokar: R() < 0.2, masina: pick([0, 45, 60]), zica: R() < 0.4, zicaSirina: 20, sudoperaZid: "A", plocaZid: pick(zidovi), slepiAB: pick(["A", "B"]), slepiBC: pick(["B", "C"]), boksevi: R() < 0.3, gornji: true, aspirator: true,
        razmak: 60, radnaVisina: 85, zavrsnaMaska: pick(["obe", "donja"]), ugaoMaska: pick([1.8, 3.6, 5]), prozori: R() < 0.3 ? [{ zid: pick(zidovi), x: r1(20 + R() * 90), sirina: pick([60, 90, 120]), parapet: 90, visina: 130 }] : [] };
    const osnova = planKojiStaje(o);
    if (osnova.izostavljeno) izost++;
    for (let k = 0; k < 4; k++) {
        let plan = osnova;
        if (k) {                                                       // majstor pomeri korpus: u donjem redu ostane razmak
            const zid = osnova.zidovi.map(z => ({ ...z, donjiRed: z.donjiRed.map(e => ({ ...e })) })), l = pick(zid).donjiRed, ii = l.map((e, j) => j).filter(j => l[j].tip === "DONJI" && !["deko", "maska", "ugao", "prazno", "masina", "ploca"].some(q => l[j][q]) && l[j].sirina > 40); if (!ii.length) continue;
            const j = pick(ii), m = pick([1.2, 2.8, 6, 18]); l[j].sirina = r1(l[j].sirina - m); l.splice(pick([0, l.length, j, j + 1]), 0, { prazno: true, maska: true, praznina: true, naziv: `Prazno mesto ${m * 10} mm`, sirina: m });
            plan = P.planIzRasporeda({ zidovi: zid }, structuredClone(o));
        }
        n++; const l = proveriKuhinju(plan); if (l.some(q => q.pravilo === "zid")) { tesno++; if (osnova.izostavljeno) napola++; if (P.UGAO && primer.length < 5 && !k) primer.push(`#${i} ${oblik} ` + plan.zidovi.map(z => z.kljuc + " " + z.duzina + ": " + z.donjiRed.map(e => (e.naziv || "").slice(0, 18)).join("|")).join("  ")); continue; }   // zadato je više nego što staje na zid: program upozorava
        for (const q of l) { if (q.pravilo === "gornjiSpojen" && q.mm < 150) { malo++; continue; }   // do 150 mm uz visoki element: nema suseda koji može da se raširi, program upozorava
            const t = tip.get(q.pravilo) || { n: 0, p: [] }; t.n++; if (t.p.length < 4) t.p.push(`#${i}/${k} zid ${q.zid} od ${q.od}: ${q.tekst}`); tip.set(q.pravilo, t); }
    }
}
console.log(`Provereno rasporeda: ${n}. Kuhinja sa izostavljenim: ${izost}. I dalje ne staje: ${tesno}. Sitan razmak uz visoki element: ${malo}. Prekršeno: ${[...tip.values()].reduce((a, t) => a + t.n, 0)}.`);
for (const [k, t] of tip) console.log(k, t.n, "\n   " + t.p.join("\n   ")); if (process.argv[4]) console.log(primer.join("\n")); process.exit(tip.size ? 1 : 0);
