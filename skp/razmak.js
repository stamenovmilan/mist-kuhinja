// 📏 Razmak između polica za montažu (29.12.): čista mera od podnice do donje ivice police, od police do police i od police do plafona.
// Čita se iz samih ploča modela, pa je broj na papiru uvek isti kao u nacrtu. Prostor sa šipkom za vešanje nije razmak između polica.
const r1 = v => Math.round(v * 100) / 10, POLICA = /^polica/i;
const siri = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]), dub = (a, b) => Math.min(a[3], b[3]) - Math.max(a[2], b[2]);

// el = element modela (delovi sa box = [x0, x1, y0, y1, z0, z1] u cm); vraća [{ x, z, mere: [mm odozdo nagore] }]
export function poljaPolica(el) {
    const vod = (el.delovi || []).filter(d => d.box && !d.kos && d.mat !== "hdf" && !d.fioka && d.box[5] - d.box[4] <= 3.8 && d.box[1] - d.box[0] > 8 && d.box[3] - d.box[2] > 5).sort((a, b) => a.box[4] - b.box[4]);
    const sipke = ((el.info || {}).sipke) || [], uradjeno = new Set(), out = [];
    const uz = (d, smer) => { const l = vod.filter(q => q !== d && siri(q.box, d.box) > (d.box[1] - d.box[0]) * 0.5 && dub(q.box, d.box) > 4 && (smer > 0 ? q.box[4] >= d.box[5] - 0.01 : q.box[5] <= d.box[4] + 0.01)); return smer > 0 ? l[0] : l[l.length - 1]; };
    for (const d of vod.filter(q => POLICA.test(q.naziv))) {
        if (uradjeno.has(d)) continue;
        let a = d; for (let q; POLICA.test(a.naziv) && (q = uz(a, -1));) a = q;           // najniža ploča ispod niza polica
        const mere = [], c = (d.box[0] + d.box[1]) / 2; let p = a;
        for (;;) { const g = POLICA.test(p.naziv) || p === a ? vod.filter(q => q !== p && q.box[4] >= p.box[5] - 0.01 && q.box[0] < c && q.box[1] > c && dub(q.box, d.box) > 4)[0] : null; if (!g) break;
            const sip = sipke.some(s => s.z > p.box[5] && s.z < g.box[4] && (s.x == null || s.x < c && s.x + s.duzina > c));
            if (!sip) mere.push(r1(g.box[4] - p.box[5]));
            p = g; if (!POLICA.test(g.naziv)) break; uradjeno.add(g); }
        uradjeno.add(d); if (mere.length) out.push({ x: d.box[0], z: a.box[4], mere });
    }
    return out.sort((a, b) => a.z - b.z || a.x - b.x);
}
const isti = l => Math.max(...l) - Math.min(...l) <= 1.01, br = v => String(Math.round(v));
const tekstMera = l => isti(l) ? br(l[0]) : l.map(br).join(" / ");
// tekst za tabelu: jedna mera kad je svuda isto, inače redom odozdo nagore; deo iznad i deo ispod se pišu posebno samo kad se razlikuju
export function razmakPolica(elementi) {
    const l = elementi.flatMap(poljaPolica); if (!l.length) return "";
    const t = [...new Set(l.map(q => tekstMera(q.mere)))];
    if (t.length === 1) return t[0] + " mm";
    const nivoi = [...new Set(l.map(q => Math.round(q.z)))];
    if (nivoi.length === 2 && nivoi.every(z => new Set(l.filter(q => Math.round(q.z) === z).map(q => tekstMera(q.mere))).size === 1)) return nivoi.map((z, i) => `${i ? "gore" : "dole"} ${tekstMera(l.find(q => Math.round(q.z) === z).mere)}`).join(", ") + " mm";
    return t.join(" · ") + " mm";
}
