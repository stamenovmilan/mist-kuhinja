// Spisak dezena koje kupac bira u 3D pregledu: podaci/dezeni.json bez cena i bez onoga što kupcu ne treba.
// node testovi/dezeni-kupac.mjs          → napravi podaci/dezeni-kupac.json
// node testovi/dezeni-kupac.mjs provera  → samo proveri da li je spisak u skladu sa katalogom
import fs from "fs";
const KOR = new URL("../", import.meta.url), ima = f => fs.existsSync(new URL(f, KOR));
// fotografije pod uglom umesto snimka ploče (provera svih drvenih dezena 29.12.): na vratima bi god bio pogrešan
const NIJE_PLOCA = /^(H1186|H1760|H3149|H3180|H3311|U999|0720|45(14|15|16|19|20|21))$/;
const l = JSON.parse(fs.readFileSync(new URL("podaci/dezeni.json", KOR))).dezeni, out = [];
for (const d of l) {
    const front = d.m === "F" && d.d >= 16 && d.d <= 19.6, radna = d.m === "R"; if (!front && !radna || !d.slika || !ima(d.slika) || NIJE_PLOCA.test(d.s)) continue;
    const mini = "podaci/dezeni-mini/" + String(d.img || d.slika).split("?")[0].split("/").pop();
    out.push({ s: d.s, n: d.n, v: /(^|\s)termo ariš/i.test(d.n) ? "D" : d.v, m: d.m, k: radna ? "Radne ploče" : d.v === "D" || /termo ariš/i.test(d.n) ? "Drvo" : d.kat || "Jednobojni", slika: d.slika, ...(ima(mini) ? { mini } : {}), ...(d.isecak ? { isecak: d.isecak } : {}) });
}
const t = JSON.stringify({ dezeni: out }), f = new URL("podaci/dezeni-kupac.json", KOR);
if (process.argv[2] === "provera") { const isto = ima("podaci/dezeni-kupac.json") && fs.readFileSync(f, "utf8") === t; console.log(isto ? "✓ spisak za kupca je u skladu sa katalogom" : "✗ spisak za kupca je zastareo: node testovi/dezeni-kupac.mjs"); process.exit(isto ? 0 : 1); }
fs.writeFileSync(f, t); console.log(out.length, "dezena,", Math.round(t.length / 1024), "KB, bez male slike:", out.filter(x => !x.mini).length, JSON.stringify(out.reduce((m, x) => (m[x.k] = (m[x.k] || 0) + 1, m), {})));
