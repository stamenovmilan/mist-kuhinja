// Sklapa html/ za dodatak. Strana se otvara kao fajl sa diska, gde moduli i okvir sa drugog fajla ne rade:
// zato su moduli iz aplikacije spojeni u jedan merac.js, a računica (merenje/index.html) je u njemu kao tekst.
import fs from "node:fs"; import path from "node:path";
const [, , izlaz] = process.argv, ovde = path.dirname(new URL(import.meta.url).pathname), app = path.join(ovde, ".."), cit = f => fs.readFileSync(f, "utf8");
const moduli = [["racun.js", app], ["zvuk.js", app], ["diht.js", app], ["izbor.js", app], ["trimere.js", app], ["merac-crtez.js", app], ["merenje.js", app], ["merenje-prikaz.js", app], ["merac.js", app], ["prozor.js", ovde]];
let js = "// Napravljeno iz aplikacije (napravi.mjs), ne menja se ručno.\n\"use strict\";\nwindow.MIST_MOTOR_HTML = " + JSON.stringify(cit(path.join(app, "merenje/index.html"))) + ";\nconst __m = {};\n";
for (const [ime, gde] of moduli) {
    const izv = []; let s = cit(path.join(gde, ime))
        .replace(/^import\s*\{([^}]*)\}\s*from\s*"\.\/([^"]+)";/gm, (_, l, f) => { if (!moduli.some(q => q[0] === f)) throw new Error(`${ime}: nema modula ${f}`); return `const {${l.replace(/\bas\b/g, ":")}} = __m["${f}"];`; })
        .replace(/^(let [^;\n]*; )?export (async function|function\*?|const|let|class) ([\w$]+)/gm, (_, p, v, n) => { izv.push(n); return `${p || ''}${v} ${n}`; });
    if (/(^|; )\s*(import|export) [\w{*]/m.test(s)) throw new Error(ime + ": import ili export koji ne umem da spojim");
    js += `\n__m["${ime}"] = (() => {\n${s}\nreturn { ${izv.join(", ")} };\n})();\n`;
}
fs.mkdirSync(path.join(izlaz, "slova"), { recursive: true });
fs.writeFileSync(path.join(izlaz, "merac.js"), js);
fs.copyFileSync(path.join(ovde, "prozor.html"), path.join(izlaz, "index.html"));
fs.copyFileSync(path.join(app, "stil.css"), path.join(izlaz, "stil.css"));
for (const f of fs.readdirSync(path.join(app, "slova"))) if (f.endsWith(".woff2")) fs.copyFileSync(path.join(app, "slova", f), path.join(izlaz, "slova", f));
const NAZAD = `<button type="button" onclick="sketchup.prikaz('index')" style="position:fixed;left:12px;bottom:12px;z-index:99;background:#FFC629;color:#17202E;font-weight:700;border:0;border-radius:12px;padding:10px 14px">‹ Merenje korak po korak</button>`;
fs.writeFileSync(path.join(izlaz, "detaljno.html"), cit(path.join(app, "merenje/index.html")).replace("</body>", NAZAD + "\n</body>"));
