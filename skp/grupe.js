// Grupe u SketchUp-u (odluka korisnika 28.12.): sve cokle u jednoj grupi, sve radne ploče u drugoj, deko lajsne u trećoj, a deko maska ide u grupu svog korpusa (pomera se sa njim).
// Radi se samo pri slanju u SketchUp – crteži, obračun i krojna lista u aplikaciji koriste model kakav jeste. Mere i položaj ploča se ne menjaju.
const r2 = v => Math.round(v * 100) / 100;
const ZBIRNE = [[/^cokla/i, "Cokle"], [/^radna ploča/i, "Radne ploče"], [/(^|\s)deko lajsna/i, "Deko lajsne"]];
const jeMaska = d => !/lajsna/i.test(d.naziv) && /maska|rasponka ugla/i.test(d.naziv);
const pomeri = (d, dx) => { const o = { ...d }; if (d.box) o.box = [r2(d.box[0] + dx), r2(d.box[1] + dx), ...d.box.slice(2)]; if (dx && d.izrezi) o.izrezi = d.izrezi.map(i => ({ ...i, x0: r2(i.x0 + dx), x1: r2(i.x1 + dx) })); return o; };
export function grupisiZaSketchup(model) {
    if (!model || !(model.elementi || []).length) return model;
    const izvor = model.elementi, jeKorpus = e => e.kljuc && e.delovi.some(d => d.box) && !e.delovi.every(jeMaska), jed = [];
    for (const e of izvor) if (jeKorpus(e)) {                              // jedinica: korpus, ili ceo stub sa svojim delovima
        const id = e.grupa ? `${e.zid}|${e.kljuc}` : e, b = e.delovi.filter(d => d.box).map(d => d.box), q = [e.x + Math.min(...b.map(v => v[0])), e.x + Math.max(...b.map(v => v[1])), Math.min(...b.map(v => v[4])), Math.max(...b.map(v => v[5]))];
        const j = jed.find(x => x.id === id); if (j) { j.kut.push(q); j.el.push(e); } else jed.push({ id, zid: e.zid, prvi: e, el: [e], kut: [q], maske: [] });
    }
    const razmak = (a, b, c, d) => Math.max(0, c - b, a - d), preklop = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));
    const najblizi = (zid, x0, x1, z0, z1, uslov = () => true) => jed.filter(j => j.zid === zid && uslov(j)).map(j => ({ j, r: Math.min(...j.kut.map(k => razmak(x0, x1, k[0], k[1]) + razmak(z0, z1, k[2], k[3]))), p: j.kut.reduce((s, k) => s + preklop(z0, z1, k[2], k[3]) + preklop(x0, x1, k[0], k[1]), 0) })).sort((a, b) => Math.abs(a.r - b.r) > 0.5 ? a.r - b.r : b.p - a.p)[0];
    const zbirne = new Map(), ostalo = [], uZbirnu = (g, e, d) => { const k = `${g}|${e.zid}`; if (!zbirne.has(k)) zbirne.set(k, { naziv: `${g} – ${((model.zidovi || []).find(z => z.kljuc === e.zid) || {}).naziv || e.zid}`, zid: e.zid, x: 0, sirina: e.sirina, grupa: g, zajednicka: true, delovi: [] }); zbirne.get(k).delovi.push(pomeri(d, e.x)); };
    for (const e of izvor) {
        if (jeKorpus(e)) continue; if (e.slobodan || e.obloga || e.niski) { ostalo.push(e); continue; }
        const L = [], friz = /^Deko maske frižidera/.test(e.naziv) ? jed.find(j => j.zid === e.zid && /^[^:]+:g:/.test(j.prvi.kljuc) && j.kut.some(k => preklop(k[0], k[1], e.delovi[0].box[0] + e.x, e.delovi[1].box[1] + e.x) > 0.8 * (k[1] - k[0]))) : null;
        for (const d of e.delovi) {
            const zb = ZBIRNE.find(([r]) => r.test(d.naziv)); if (zb && !/^gola|gero/i.test(d.naziv)) { uZbirnu(zb[1], e, d); continue; }
            if (!d.box || !jeMaska(d)) { L.push(d); continue; }
            const [x0, x1, , , z0, z1] = d.box, a = x0 + e.x, b = x1 + e.x;
            if (/^Deko maske frižidera/.test(e.naziv) && !friz) { L.push(d); continue; }
            if (/^deko maska ispod bokseva/.test(d.naziv)) { const iznad = jed.filter(j => j.zid === e.zid && j.kut.some(k => Math.abs(k[2] - z1) < 0.5 && preklop(a, b, k[0], k[1]) > 5)); if (iznad.length === 1) iznad[0].maske.push([e, d]); else uZbirnu("Deko maske ispod bokseva", e, d); continue; }   // jedna ploča ispod više bokseva ne može da pripada jednom
            const n = friz ? { j: friz, r: 0 } : najblizi(e.zid, a, b, z0, z1); if (n && n.r < 12) n.j.maske.push([e, d]); else L.push(d);
        }
        if (L.length) ostalo.push(L.length && L.every(d => /^klizno krilo/.test(d.naziv)) ? { ...e, naziv: `Klizna vrata – ${((model.zidovi || []).find(z => z.kljuc === e.zid) || {}).naziv || e.zid}`, delovi: L } : L.length === e.delovi.length ? e : { ...e, delovi: L });
    }
    const out = [];
    for (const j of jed) {
        if (!j.maske.length) { out.push(...j.el); continue; }
        if (!j.prvi.grupa) { out.push({ ...j.prvi, delovi: [...j.prvi.delovi, ...j.maske.map(([e, d]) => pomeri(d, e.x - j.prvi.x))] }); continue; }
        const zaj = {}; for (const [e, d] of j.maske) { const k = e.naziv + e.x; (zaj[k] = zaj[k] || { naziv: e.kljuc ? e.naziv : "Deko maska", zid: e.zid, x: e.x, sirina: e.sirina, grupa: j.prvi.grupa, kljuc: j.prvi.kljuc, delovi: [] }).delovi.push(d); }
        out.push(...j.el, ...Object.values(zaj));                        // stub: maska je svoja grupa unutar grupe stuba
    }
    return { ...model, elementi: [...out, ...ostalo, ...zbirne.values()] };
}

// ❄ frižider (korisnik 28.12.): ručica je na strani do kuhinje, a šarke na strani do zida; isto za ugradni, samostojeći i korpus iznad njega
// vraća stranu na kojoj su šarke, gledano spreda: "levo" | "desno"
export const jeFriz = e => !!e && !e.deko && (e.vrataPoVisini && !e.kolona || e.frizider || e.frizRam || e.prazno && /fri[zž]/i.test(e.naziv || "") || !e.tip && /^frižider$/i.test(e.naziv || ""));
export function sarkeFriza(zidovi, z, e) {
    const r = z.donjiRed || [], i = r.indexOf(e), zbir = l => l.filter(q => !q.deko && !q.maska && !q.prazno && !jeFriz(q)).reduce((s, q) => s + (Number(q.sirina) || 0), 0), l = zbir(r.slice(0, i)), d = zbir(r.slice(i + 1));
    if (Math.abs(l - d) > 1) return l > d ? "desno" : "levo";
    const zi = zidovi.indexOf(z), L = zidovi.slice(0, zi).reduce((s, q) => s + zbir(q.donjiRed || []), 0), D = zidovi.slice(zi + 1).reduce((s, q) => s + zbir(q.donjiRed || []), 0); return L > D ? "desno" : "levo";   // sam na svom zidu: kuhinja je iza ugla
}
export function oznaciFriz(plan) {
    for (const z of plan.zidovi) { const f = (z.donjiRed || []).filter(jeFriz); for (const e of f) e.sarkeF = sarkeFriza(plan.zidovi, z, e);
        for (const g of z.gornjiRed || []) if (g.iznadFrizidera && f.length) { const s = g.x + g.sirina / 2, q = f.reduce((a, b) => Math.abs(b.x + b.sirina / 2 - s) < Math.abs(a.x + a.sirina / 2 - s) ? b : a); g.sarkeF = q.sarkeF; } }
    // smer otvaranja koji je izabrao korisnik (29.12.): donji i visoki u svom zapisu, viseći po mestu
    const G = (plan.opcije || {}).sarkeGornjih || {};
    for (const z of plan.zidovi) { for (const e of z.donjiRed || []) if (e.sarke && !e.deko) e.sarkeF = e.sarke; for (const g of z.gornjiRed || []) { const v = !g.deko && !g.boks && G[z.kljuc + ":" + (g.x0 ?? Math.round(g.x))]; if (v) g.sarke = g.sarkeF = v; } }
    return plan;
}
