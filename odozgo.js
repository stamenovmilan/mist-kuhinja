// 🧩 „Složi odozgo“ za sve ostale vrste izrade (korisnik 27.12.): garderober, TV set, cipelar, obloga, jedan korpus i projekti iz SketchUp-a.
// Isti izgled i isti pokreti kao kod kuhinje (slaganje.js). Šta koja vrsta sme da menja, daje app.js preko „podaci“ i funkcija.
const NS = "http://www.w3.org/2000/svg", r1 = v => Math.round(v * 10) / 10;
const S = (t, a, u, tekst) => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a || {})) if (v != null) e.setAttribute(k, v); if (tekst != null) e.textContent = tekst; if (u) u.append(e); return e; };
// sličice za paletu
export function slicicaO(v) {
    const s = S("svg", { viewBox: "0 0 60 60", "aria-hidden": "true" }), r = (x, y, w, h) => S("rect", { x, y, width: w, height: h, rx: 1.5, fill: "none", stroke: "currentColor", "stroke-width": 2 }, s), l = (x1, y1, x2, y2) => S("line", { x1, y1, x2, y2, stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" }, s), vesalica = (y, n = 3) => { l(16, y, 44, y); for (let i = 0; i < n; i++) l(22 + i * 8, y, 22 + i * 8, y + 9); };
    if (["sipka", "police", "dveSipke", "sipka-fioke", "fioke-police", "tv"].includes(v)) { r(14, 4, 32, 52); if (v === "sipka") { l(14, 14, 46, 14); vesalica(20); } if (v === "police") [15, 25, 35, 45].forEach(y => l(14, y, 46, y)); if (v === "dveSipke") { vesalica(11); l(14, 30, 46, 30); vesalica(37); } if (v === "sipka-fioke") { vesalica(12); [34, 41, 48].forEach(y => l(14, y, 46, y)); } if (v === "fioke-police") [13, 22, 34, 41, 48].forEach(y => l(14, y, 46, y)); if (v === "tv") { l(14, 38, 46, 38); l(14, 12, 46, 12); r(19, 17, 22, 14); } }
    else if (v === "boks") { r(4, 34, 52, 16); l(30, 34, 30, 50); } else if (v === "polica") { r(20, 5, 20, 50); [17, 30, 43].forEach(y => l(20, y, 40, y)); } else if (v === "maska") { r(6, 14, 48, 32); r(13, 20, 34, 20); } else if (v === "lamele") [14, 22, 30, 38, 46].forEach(x => l(x, 6, x, 54));
    else if (v === "cipelar") { r(10, 12, 40, 42); l(10, 26, 50, 26); l(10, 40, 50, 40); l(16, 21, 26, 21); l(16, 35, 26, 35); l(16, 49, 26, 49); } else { r(12, 12, 36, 42); l(12, 33, 48, 33); }
    return s;
}
// podaci: { zidovi: [{ kljuc, naziv, duzina, pocetak, pravac, normala }], stavke: [{ id, zid, x, sirina, dubina, naziv, moze }], okvir: [{ x0, x1, y0, y1, naziv }], prozori }
export function crtajOdozgo({ zidovi, stavke, okvir = [], prozori = [] }, izabran) {
    const s = S("svg", { class: "sl-tlocrt", role: "group", "aria-label": "Prostor gledano odozgo" }), po = new Map(zidovi.map(z => [z.kljuc, z])), T = (z, x, d) => [z.pocetak[0] + z.pravac[0] * x + z.normala[0] * d, z.pocetak[1] + z.pravac[1] * x + z.normala[1] * d];
    const sve = [...zidovi.flatMap(z => [T(z, 0, 0), T(z, z.duzina, 0), T(z, 0, 110), T(z, z.duzina, 110)]), ...okvir.flatMap(o => [[o.x0, o.y0], [o.x1, o.y1]])], X = sve.map(q => q[0]), Y = sve.map(q => q[1]), x0 = Math.min(...X) - 34, y0 = Math.min(...Y) - 34, W = Math.max(...X) + 34 - x0, H = Math.max(...Y) + 34 - y0; s.setAttribute("viewBox", [x0, y0, W, H].map(r1).join(" ")); const f = Math.max(9, W / 42);
    const cetvor = (z, a, b, d0, d1, at, u = s) => S("polygon", { points: [T(z, a, d0), T(z, b, d0), T(z, b, d1), T(z, a, d1)].map(q => q.map(r1).join(",")).join(" "), ...at }, u);
    const natpis = (z, x, d, t, at = {}, u = s, siri = 999) => { const [px, py] = T(z, x, d), v = Math.min(f, siri * 1.7 / Math.max(3, t.length)); if (v < f * 0.4) return; let a = Math.atan2(z.pravac[1], z.pravac[0]) * 180 / Math.PI; if (a > 90 || a <= -90.1) a += 180; if (a === 90) a = -90; S("text", { x: r1(px), y: r1(py + v * 0.35), "font-size": r1(v), "text-anchor": "middle", transform: Math.abs(a % 360) < 0.5 ? null : `rotate(${r1(a)} ${r1(px)} ${r1(py)})`, ...at }, u, t); };
    for (const z of zidovi) { cetvor(z, zidovi.length > 1 ? -10 : 0, z.duzina + (zidovi.length > 1 ? 10 : 0), -10, 0, { class: "sl-zid" });
        for (const q of [...prozori.filter(q => q.zid === z.kljuc), ...(z.otvori || []).map(q => ({ x: q.x0, sirina: q.x1 - q.x0 }))]) cetvor(z, q.x, q.x + q.sirina, -10, 0, { class: "sl-prozor" });
        natpis(z, z.duzina / 2, -22, `${zidovi.length > 1 ? z.naziv[0].toUpperCase() + z.naziv.slice(1) + " · " : ""}${Math.round(z.duzina * 10)} mm`, { class: "sl-mera" }); }
    for (const o of okvir) { const g = S("g", { class: "sl-el prepreka" }, s); S("rect", { x: r1(o.x0), y: r1(o.y0), width: r1(o.x1 - o.x0), height: r1(o.y1 - o.y0) }, g); const z = { pocetak: [o.x0, o.y0], pravac: [1, 0], normala: [0, 1] }; if (o.naziv) natpis(z, (o.x1 - o.x0) / 2, (o.y1 - o.y0) / 2, o.naziv, {}, g, o.x1 - o.x0); }
    // plići preko dubljih, da se svaki vidi i može da se uhvati
    for (const e of [...stavke].sort((a, b) => (b.dubina || 0) - (a.dubina || 0))) { const z = po.get(e.zid); if (!z) continue; const g = S("g", { class: "sl-el" + (e.moze ? " moj" : " prepreka") + (e.id === izabran ? " izabran" : ""), "data-sl": e.moze ? e.id : null, ...(e.moze ? { tabindex: 0, role: "button", "aria-label": e.naziv } : {}) }, s), d = Math.max(9, e.dubina || 9);
        cetvor(z, e.x, e.x + e.sirina, 0.5, d, {}, g); natpis(z, e.x + e.sirina / 2, d > 30 ? d * 0.38 : d / 2, e.naziv, {}, g, d > 14 ? e.sirina : e.sirina * 0.7); if (d > 30) natpis(z, e.x + e.sirina / 2, d * 0.72, String(Math.round(e.sirina * 10)), { class: "sl-sir" }, g, e.sirina); }
    s.uZid = (cx, cy) => { const m = s.getScreenCTM(); if (!m) return null; const p = new DOMPoint(cx, cy).matrixTransform(m.inverse()); let naj = null;
        for (const z of zidovi) { const a = p.x - z.pocetak[0], b = p.y - z.pocetak[1], x = a * z.pravac[0] + b * z.pravac[1], d = a * z.normala[0] + b * z.normala[1], van = Math.max(0, -x, x - z.duzina); if (d < -45 || d > 130 || van > 45) continue; const r = Math.abs(d - 30) + van; if (!naj || r < naj.r) naj = { zid: z.kljuc, x: Math.min(z.duzina, Math.max(0, x)), r }; } return naj; };
    return s;
}
// ivice se same privlače: uz zid i uz susedni element (do 5 cm)
export function privuci(x, sirina, duzina, susedi) {
    const k = [0, duzina - sirina, ...susedi.flatMap(q => [q.x + q.sirina, q.x - sirina])].filter(v => v >= -0.05 && v <= duzina - sirina + 0.05), n = k.sort((a, b) => Math.abs(a - x) - Math.abs(b - x))[0];
    return r1(Math.max(0, Math.min(Math.max(0, duzina - sirina), n != null && Math.abs(n - x) <= 5 ? n : x)));
}
/** o: { h, poruka, naslovPalete, paleta: [[v, naziv]], uzmi() → podaci, dodaj(v, zid, x), pomeri(id, zid, x sredine), skini(id), sirine(e) → [mm], sirina(id, cm|null), izmeni(id), vrati(), imaVrati(), nazad(), opis } – funkcije vraćaju tekst greške ili ništa */
export function ekranOdozgo(o) {
    const { h } = o; let izabran = null, bira = null, svg = null, pod = null, radi = false; const okvir = h("div", { class: "sl-okvir" }), info = h("div", { class: "sl-info" }), paleta = h("div", { class: "sl-paleta" }), dugmad = h("div", { class: "sl-dugmad" });
    const osvezi = async () => { pod = await o.uzmi(); svg = crtajOdozgo(pod, izabran); okvir.replaceChildren(svg); crtajInfo(); crtajPaletu(); dugmad.replaceChildren(h("button", { disabled: !o.imaVrati(), onclick: () => uradi(() => o.vrati()) }, "↶ Vrati korak"), h("button", { class: "glavno", onclick: () => o.nazad() }, "✓ Gotovo")); };
    const uradi = async fn => { if (radi) return; radi = true; try { const g = await fn(); if (typeof g === "string") o.poruka(g); await osvezi(); } catch (e) { console.error(e); o.poruka("Ovo ne može da se uradi."); } finally { radi = false; } };
    function crtajInfo() { const e = pod.stavke.find(q => q.id === izabran), red = [];
        if (bira) red.push(h("p", {}, `${o.paleta.find(q => q[0] === bira)[1]}: dodirnite mesto na zidu.`));
        else if (e) red.push(h("b", {}, `${e.naziv} · ${Math.round(e.sirina * 10)} mm`), ...(o.sirine(e) || []).map(([w, t]) => h("button", { class: "cip" + (w != null && Math.abs(w - e.sirina) < 0.05 && e.rucna !== false ? " aktivan" : ""), onclick: () => uradi(() => o.sirina(e.id, w)) }, t)), e.izmeni ? h("button", { class: "cip", onclick: () => o.izmeni(e.id) }, "✎ Izmeni") : "", h("button", { class: "cip", onclick: () => uradi(() => { izabran = null; return o.skini(e.id); }) }, "🗑 Skini"));
        else red.push(h("p", {}, o.opis)); info.replaceChildren(h("div", { class: "sl-red" }, ...red), ...(pod.poruke || []).map(t => h("p", { class: "sl-poruka" }, "⚠ " + t))); }
    function crtajPaletu() { paleta.replaceChildren(...o.paleta.map(([v, t]) => { const b = h("button", { type: "button", class: "sl-plocica" + (bira === v ? " aktivan" : ""), "data-vrsta": v }, slicicaO(v), h("span", {}, t)); b.addEventListener("pointerdown", ev => vuci(ev, v, null)); b.addEventListener("keydown", ev => { if (ev.key !== "Enter" && ev.key !== " ") return; ev.preventDefault(); bira = bira === v ? null : v; izabran = null; crtajPaletu(); crtajInfo(); }); return b; })); }
    function vuci(ev, v, stari) { if (ev.button > 0) return; if (ev.pointerType === "mouse") ev.preventDefault(); const x0 = ev.clientX, y0 = ev.clientY; let senka = null, vuce = false;
        const pomeri = e => { const dx = e.clientX - x0, dy = e.clientY - y0; if (!vuce) { if (Math.hypot(dx, dy) < 7) return; if (!stari && e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx) * 1.4) { kraj(); return; } vuce = true; senka = h("div", { class: "sl-senka" }, slicicaO(v), h("span", {}, stari ? stari.naziv : o.paleta.find(q => q[0] === v)[1])); document.body.append(senka); }
            e.preventDefault(); senka.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; senka.classList.toggle("moze", !!svg.uZid(e.clientX, e.clientY)); };
        const pusti = e => { const bilo = vuce; kraj(); if (!bilo) { if (stari) { izabran = izabran === stari.id ? null : stari.id; bira = null; osvezi(); } else { bira = bira === v ? null : v; izabran = null; crtajPaletu(); crtajInfo(); } return; }
            const m = svg.uZid(e.clientX, e.clientY); if (m) uradi(() => { izabran = null; return stari ? o.pomeri(stari.id, m.zid, m.x) : o.dodaj(v, m.zid, m.x); }); else if (stari) uradi(() => { izabran = null; return o.skini(stari.id); }); };
        const kraj = () => { removeEventListener("pointermove", pomeri); removeEventListener("pointerup", pusti); removeEventListener("pointercancel", kraj); if (senka) senka.remove(); };
        if (stari) ev.preventDefault(); addEventListener("pointermove", pomeri, { passive: false }); addEventListener("pointerup", pusti); addEventListener("pointercancel", kraj); }
    const nadji = ev => { const g = ev.target.closest && ev.target.closest("[data-sl]"); return g && pod.stavke.find(q => q.id === g.getAttribute("data-sl")); };
    okvir.addEventListener("pointerdown", ev => { const e = nadji(ev); if (e && !bira) vuci(ev, e.vrsta, e); });
    okvir.addEventListener("click", ev => { if (!bira) return; const m = svg.uZid(ev.clientX, ev.clientY), v = bira; if (m) uradi(() => { bira = null; return o.dodaj(v, m.zid, m.x); }); });
    okvir.addEventListener("keydown", ev => { const e = nadji(ev); if (!e) return; if (ev.key === "Delete") uradi(() => { izabran = null; return o.skini(e.id); }); else if (ev.key === "Enter") { izabran = e.id; osvezi(); } });
    const el = h("section", { class: "karta sl-ekran" }, h("div", { class: "sl-vrh" }, h("h2", {}, "🧩 Složi odozgo"), h("button", { class: "sl-nazad", onclick: () => o.nazad() }, "↩ Povratak na raspored")), h("div", { class: "sl-deo" }, h("div", { class: "sl-levo" }, okvir, info), paleta), dugmad);
    return osvezi().then(() => el);
}
