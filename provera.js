// Link za proveru mera (28.12.): kupac bez prijave vidi izmeren prostor i uz svaku meru označi „Tačno“ ili upiše svoju.
// U linku su samo mere zidova i onoga što je na njima: bez imena, telefona, adrese i cena. Odgovor se vraća porukom; mere u aplikaciji se same ne menjaju.
import { izracunaj, samoTraka } from "./racun.js";
export const DANA_PROVERE = 30; const DAN = 864e5, r = Math.round;
const uB64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const izB64 = t => { let s = t.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
const kroz = async (b, tok) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(tok)).arrayBuffer());

// zapis merenja → ono što kupac proverava
export function prostorZaProveru(z, id) {
    const l = [...new Set([...(z.redosled_zidova || []), ...Object.keys(z.zidovi)])].filter(k => z.zidovi[k]);
    return { v: 1, id, t: Math.floor(Date.now() / DAN),
        z: l.map(k => { const q = z.zidovi[k]; return [k, q.vrsta === "zidic" ? 1 : 0, r(q.sirina_goli_zid), r(q.visina), q.pocetak.slice(0, 2).map(r), q.pravac.slice(0, 2).map(v => r(v * 1e4) / 1e4), Number(q.plocice_levo) || Number(q.plocice_desno) ? 1 : 0]; }),
        e: z.elementi.filter(e => z.zidovi[e.zid] && [e.x1, e.x2, e.y1, e.y2].every(Number.isFinite)).map(e => [e.zid, `${e.ime} ${e.oznaka || ""}`.trim(), ["struja", "voda_gas"].includes(e.grupa) ? 1 : 0, r(e.x1), r(e.x2), r(e.y1), r(e.y2), r(Number(e.viri) || 0), e.tip]) };
}
// redosled mera je isti kod kupca i kod majstora: [zid, šta, mera, uputstvo, vrednost]
export function mereProvere(p) {
    return p.z.flatMap(([k, niz, W, H, , , pl]) => { const ime = `${niz ? "Parapet" : "Zid"} ${k}`, el = p.e.filter(e => e[0] === k).sort((a, b) => a[3] - b[3]);
        return [[k, ime, "širina", "Merite od jednog do drugog kraja zida, pri podu." + (pl ? " Mera je bez debljine pločica." : ""), W], [k, ime, "visina", niz ? "Merite od poda do vrha parapeta." : "Merite od poda do plafona.", H],
            ...el.flatMap(([, n, tacka, x1, x2, y1, y2, g]) => { const N = n[0].toUpperCase() + n.slice(1), l = [];
                if (tacka) l.push([k, N, "od levog kraja zida", "Merite do sredine.", r((x1 + x2) / 2)], [k, N, "od poda", "Merite do sredine.", r((y1 + y2) / 2)]);
                else { if (x1 > 0) l.push([k, N, "od levog kraja zida", "Merite do početka, sa leve strane.", x1]); l.push([k, N, "širina", "Merite sa jednog na drugi kraj.", x2 - x1]); if (y1 > 0) l.push([k, N, "od poda", "Merite do donje ivice.", y1]); if (y2 < H || y1 > 0) l.push([k, N, "visina", "Merite od donje do gornje ivice.", y2 - y1]); if (g > 0) l.push([k, N, "viri iz zida", "Merite koliko izlazi iz zida.", g]); }
                return l; })]; });
}
export const spakujProveru = async p => uB64(await kroz(new TextEncoder().encode(JSON.stringify(p)), new CompressionStream("deflate-raw")));
export async function raspakujProveru(kod) { const p = JSON.parse(new TextDecoder().decode(await kroz(izB64(kod), new DecompressionStream("deflate-raw")))); if (p.v !== 1 || !Array.isArray(p.z)) throw new Error("nepoznat link"); return p; }
// odgovor: oznaka~stanje svake mere (0 nije gledano, t tačno, broj = kupčeva mera)
export const kodOdgovora = (id, o, n) => [id, ...Array.from({ length: n }, (_, i) => o[i] === true ? "t" : typeof o[i] === "number" ? o[i] : 0)].join("~");
export function izKoda(tekst) { const m = String(tekst).match(/odgovor\/([a-z0-9]{8}(?:~(?:t|\d{1,5}))+)/) || String(tekst).trim().match(/^([a-z0-9]{8}(?:~(?:t|\d{1,5}))+)$/); if (!m) return null; const [id, ...l] = m[1].split("~"); return { id, o: l.map(q => q === "t" ? true : q === "0" ? null : Number(q)) }; }
export function porukaKupca(p, o, adresa) {
    const l = mereProvere(p), raz = l.flatMap((q, i) => typeof o[i] === "number" ? [`${q[1]}${/^(Zid|Parapet) /.test(q[1]) ? "" : ` (zid ${q[0]})`}, ${q[2]}: ${q[4]} → ${o[i]} mm`] : []), t = l.filter((_, i) => o[i] === true).length, ne = l.length - t - raz.length;
    return ["Provera mera prostora", `Tačno: ${t} od ${l.length}`, ...(raz.length ? ["Drugačije:", ...raz] : []), ...(ne ? [`Nije provereno: ${ne}`] : []), "", "Za majstora: " + adresa + "#/odgovor/" + kodOdgovora(p.id, o, l.length)].join("\n");
}

// ---------- strana koju otvara kupac (provera.html#k=…) ----------
const NS = "http://www.w3.org/2000/svg", el = (t, a = {}, ...d) => { const e = document.createElement(t); for (const k in a) k.startsWith("on") ? e.addEventListener(k.slice(2), a[k]) : a[k] != null && a[k] !== false && e.setAttribute(k, a[k]); e.append(...d.filter(q => q != null)); return e; };
const svg = (vb, ime) => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", vb.map(r).join(" ")); s.setAttribute("role", "img"); s.setAttribute("aria-label", ime); s.d = (t, a, x) => { const q = document.createElementNS(NS, t); for (const k in a) q.setAttribute(k, a[k]); if (x != null) q.textContent = x; s.append(q); return q; }; return s; };
const TX = { "font-family": "system-ui, sans-serif", fill: "#101b33" };
export function tlocrtProvere(p) {
    const t = p.z.flatMap(([, , W, , [x, y], [a, b]]) => [[x, y], [x + a * W, y + b * W]]), X = t.map(q => q[0]), Y = t.map(q => -q[1]), x0 = Math.min(...X), y0 = Math.min(...Y), w = Math.max(...X) - x0, v = Math.max(...Y) - y0, m = Math.max(w, v, 1000), f = m / 18, s = svg([x0 - f * 2.6, y0 - f * 2.6, w + f * 5.2, v + f * 5.2], "Prostor odozgo"), C = [x0 + w / 2, y0 + v / 2];
    for (const [k, niz, W, , [x, y], [a, b]] of p.z) { const A = [x, -y], B = [x + a * W, -y - b * W], M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; let n = [b, a]; if ((M[0] - C[0]) * n[0] + (M[1] - C[1]) * n[1] < 0) n = [-n[0], -n[1]];
        s.d("line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: niz ? "#8a93a3" : "#101b33", "stroke-width": f / 3, "stroke-linecap": "square" });
        for (const e of p.e.filter(e => e[0] === k)) { const c = (e[3] + e[4]) / 2, d = Math.max(e[4] - e[3], f / 2) / 2; s.d("line", { x1: A[0] + a * (c - d), y1: A[1] - b * (c - d), x2: A[0] + a * (c + d), y2: A[1] - b * (c + d), stroke: "#ffc629", "stroke-width": f / 4 }); }
        s.d("circle", { cx: M[0] + n[0] * f * 1.4, cy: M[1] + n[1] * f * 1.4, r: f * 0.9, fill: "#ffc629" }); s.d("text", { ...TX, x: M[0] + n[0] * f * 1.4, y: M[1] + n[1] * f * 1.4 + f * 0.38, "font-size": f * 1.1, "font-weight": 700, "text-anchor": "middle" }, k); }
    return s;
}
export function crtezZidaProvere(p, zid) {
    const [k, niz, W, H] = zid, f = Math.max(W, H * 1.2, 1500) / 24, s = svg([-f * 3.4, -f * 2.2, W + f * 5, H + f * 4.4], `${niz ? "Parapet" : "Zid"} ${k}, pogled spreda`), y = v => H - v;
    s.d("rect", { x: 0, y: 0, width: W, height: H, fill: "#f3f5f8", stroke: "#101b33", "stroke-width": f / 8 });
    for (const [, n, tacka, x1, x2, y1, y2, , tip] of p.e.filter(e => e[0] === k)) { const c = (x1 + x2) / 2, d = (y1 + y2) / 2;
        if (tacka) { const g = f * 0.42; s.d("circle", { cx: c, cy: y(d), r: g, fill: "#ffc629", stroke: "#101b33", "stroke-width": f / 14 }); } else s.d("rect", { x: x1, y: y(y2), width: x2 - x1, height: y2 - y1, fill: tip === "prozor" ? "#cfe6f7" : tip === "vrata" ? "#ead9b8" : "#d9dde4", stroke: "#101b33", "stroke-width": f / 12 });
        s.d("text", { ...TX, x: Math.min(W - f, Math.max(f, c)), y: tacka ? y(d) - f * 0.7 : y(d) + f * 0.3, "font-size": f * 0.8, "text-anchor": "middle" }, n); }
    s.d("text", { ...TX, x: W / 2, y: H + f * 1.6, "font-size": f, "font-weight": 700, "text-anchor": "middle" }, `${W} mm`); s.d("text", { ...TX, x: -f * 1.1, y: H / 2, "font-size": f, "font-weight": 700, "text-anchor": "middle", transform: `rotate(-90 ${r(-f * 1.1)} ${r(H / 2)})` }, `${H} mm`);
    return s;
}
async function otvori(mesto) {
    const kod = (location.hash.match(/[#&]k=([\w-]+)/) || [])[1]; let p;
    try { p = await raspakujProveru(kod); } catch (e) { console.error(e); mesto.replaceChildren(el("p", { class: "pr-greska" }, "Link nije ceo. Zamolite majstora da vam ga pošalje ponovo.")); return; }
    if (Date.now() / DAN - p.t > DANA_PROVERE) { mesto.replaceChildren(el("p", { class: "pr-greska" }, "Link je istekao. Zamolite majstora za nov.")); return; }
    const l = mereProvere(p), KLJ = "provera-" + p.id; let o = {}; try { o = JSON.parse(localStorage.getItem(KLJ)) || {}; } catch (e) { }
    const cuvaj = () => { try { localStorage.setItem(KLJ, JSON.stringify(o)); } catch (e) { } stanje(); }, dno = el("div", { class: "pr-dno" });
    const redMere = i => { const [, sta, mera, kako, v] = l[i], red = el("div", { class: "pr-mera", "data-mera": i });
        const crtaj = fokus => { const jeste = o[i] === true, svoja = typeof o[i] === "number" || o[i] === "x"; red.className = "pr-mera" + (jeste ? " da" : svoja ? " ne" : "");
            const polje = svoja ? el("input", { type: "tel", inputmode: "numeric", "aria-label": `Vaša mera u milimetrima: ${sta}, ${mera}`, placeholder: "npr. " + v, value: typeof o[i] === "number" ? o[i] : null, oninput: ev => { const n = Math.round(Number(izracunaj(ev.target.value.replace(/mm/gi, "").replace(/\.(?=\d{3}(\D|$))/g, "")) || 0)); o[i] = n > 0 && n < 1e5 ? n : "x"; cuvaj(); } }) : null;
            if (polje) samoTraka(polje);
            red.replaceChildren(el("div", { class: "pr-sta" }, el("span", {}, `${sta}: ${mera}`), el("b", {}, `${v} mm`), el("small", {}, kako)), el("div", { class: "pr-dugmad" }, el("button", { type: "button", "aria-pressed": String(jeste), onclick: () => { o[i] = jeste ? undefined : true; cuvaj(); crtaj(); } }, "✓ Tačno"), el("button", { type: "button", "aria-pressed": String(svoja), onclick: () => { o[i] = svoja ? undefined : "x"; cuvaj(); crtaj(!svoja); } }, "Nije tačno")), svoja ? el("label", { class: "pr-unos" }, "Vaša mera (mm)", polje) : "");
            if (fokus && polje) polje.focus(); };
        crtaj(); return red; };
    const stanje = () => { const g = l.filter((_, i) => o[i] === true || typeof o[i] === "number").length, prazno = l.some((_, i) => o[i] === "x"); dno.replaceChildren(el("span", {}, prazno ? "Upišite meru gde piše „Nije tačno“." : `Provereno ${g} od ${l.length}`), el("button", { type: "button", class: "pr-posalji", disabled: !g || prazno, onclick: posalji }, "Pošalji majstoru")); };
    const posalji = async () => { const t = porukaKupca(p, o, new URL("./", location.href).href), n = `?text=${encodeURIComponent(t)}`, st = el("p", { role: "status" });
        const kopiraj = async () => { try { await navigator.clipboard.writeText(t); st.textContent = "Kopirano. Nalepite u poruku majstoru."; } catch (e) { tekst.select(); document.execCommand("copy"); st.textContent = "Kopirano. Nalepite u poruku majstoru."; } }, tekst = el("textarea", { readonly: "", rows: 7, "aria-label": "Poruka za majstora" }); tekst.value = t;
        if (navigator.share) try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === "AbortError") return; }
        const d = el("dialog", { class: "pr-prozor" }, el("h2", {}, "Poruka za majstora"), tekst, el("div", { class: "pr-dugmad" }, el("a", { href: "https://wa.me/" + n, target: "_blank", rel: "noopener" }, "WhatsApp"), el("a", { href: "viber://forward" + n }, "Viber"), el("button", { type: "button", onclick: kopiraj }, "Kopiraj")), st, el("button", { type: "button", onclick: () => d.close() }, "Zatvori")); d.addEventListener("close", () => d.remove()); document.body.append(d); d.showModal(); };
    mesto.replaceChildren(el("section", { class: "pr-karta" }, el("h1", {}, "Proverite mere prostora"), el("p", {}, "Izmerite metrom i uz svaku meru dodirnite „Tačno“ ili „Nije tačno“. Mere su u milimetrima: 1 cm = 10 mm. Kad stojite licem prema zidu, levi kraj je sa vaše leve strane."), tlocrtProvere(p)),
        ...p.z.map(z => el("section", { class: "pr-karta" }, el("h2", {}, `${z[1] ? "Parapet" : "Zid"} ${z[0]}`), crtezZidaProvere(p, z), ...l.flatMap((q, i) => q[0] === z[0] ? [redMere(i)] : []))),
        el("p", { class: "pr-napomena" }, "Konačno merenje pre izrade radi majstor."), dno);
    stanje();
}
const mesto = typeof document !== "undefined" && document.querySelector("[data-provera-mera]"); if (mesto) { addEventListener("hashchange", () => location.reload()); otvori(mesto); }
