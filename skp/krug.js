import { poljeRacun } from "./racun.js";
// Kružni meni korpusa (24.12.2026.): desni klik na korpus (na telefonu dva dodira) → krug oko prsta, izabrani deo se širi u sledeći prsten. Isto za sve vrste projekata.
// Meni ne zna ništa o projektu: izvor = { naslov, mera, opcije: async () => [stavka] ili null }.
// stavka: { t, z, i (ikona), boja, slika, akt, deca: [stavka] } | { …, unos: { naslov, mm, min, max, primeni(cm) } } | { …, uradi } – posle radnje se krug uvek zatvori
const NS = "http://www.w3.org/2000/svg";
const E = (t, a = {}, ...d) => { const e = document.createElementNS(NS, t); for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]); e.append(...d.filter(x => x != null)); return e; };
const IKONE = { ledja: "M-9 -10H9V10H-9ZM-9 -5H9M-9 5H9M-4 -5V5M4 -5V5", ogledalo: "M-7 -11H7V11H-7ZM-3 -1L3 -7M-3 6L4 -1", obloga: "M-10 -10H10V10H-10ZM-6 -10V10M-2 -10V10M2 -10V10M6 -10V10", letvice: "M-11 -11H11V-8H-11ZM-11 8H11V11H-11ZM-9 -8V8M-4.5 -8V8M0 -8V8M4.5 -8V8M9 -8V8", ploca: "M-11 -2H8V3H-11ZM-11 -2L-7 -7H12L8 -2M12 -7V-2L8 3", editor: "M-10 10L-8 3L4 -9L9 -4L-3 8ZM1 -6L6 -1", mere: "M-11 5H11M-11 1V9M11 1V9M-6 -9V-1M0 -9V-1M6 -9V-1M-11 -5H11", front: "M-9 -10H9V10H-9ZM0 -10V10M-3 -1V3M3 -1V3", dezen: "M-10 9V-9H10V9ZM-5 -9C-2 -3 -7 3 -4 9M2 -9C5 -3 0 3 3 9",
    rucica: "M-10 -5H10M-7 -5V1M7 -5V1M-7 1H7", vrsta: "M-9 -4H7M3 -8L7 -4L3 0M9 5H-7M-3 1L-7 5L-3 9", unutra: "M-9 -10H9V10H-9ZM-9 -3H9M-9 4H9", kant: "M-10 7H10V3H-10ZM-10 3L-4 -7H16L10 3", okov: "M-9 0A5 5 0 1 0 1 0A5 5 0 1 0 -9 0M1 0H11M11 -4V4", gotovo: "M-9 1L-3 7L10 -7", deko: "M-3 -11H3V10H-3ZM-10 -5H-3M-10 -5V10H-3M10 -5H3M10 -5V10H3", dodaj: "M-9 -10H9V8H-9ZM0 -6V4M-5 -1H5", ukloni: "M-9 -6H9M-3 -6V-9H3V-6M-7 -6L-6 10H6L7 -6M-2 -2V6M2 -2V6", spoji: "M-11 -8H-1V8H-11ZM11 -8H1V8H11ZM-7 0H7M-4 -3L-7 0L-4 3M4 -3L7 0L4 3", podeli: "M-11 -8H11V8H-11ZM0 -11V-6M0 -3V3M0 6V11", pomeri: "M-11 0H11M-7 -4L-11 0L-7 4M7 -4L11 0L7 4", levo: "M10 0H-9M-3 -6L-9 0L-3 6", desno: "M-10 0H9M3 -6L9 0L3 6", siriL: "M-11 -9V9M10 0H-7M-2 -5L-7 0L-2 5", siriD: "M11 -9V9M-10 0H7M2 -5L7 0L2 5", jos: "M-8 0H-7.9M0 0H.1M8 0H8.1" };
const POLUPRECNIK = 186;
let O = null, proslo = 0;   // otvoren meni; vreme zatvaranja (klik koji stiže posle puštanja prsta se ne računa)
export const krugOtvoren = () => !!O;
export function zatvoriKrug() { if (!O) return; O.koren.remove(); O = null; proslo = Date.now(); }

// el: crtež; nadji(e) → oznaka korpusa ili null; otvori(oznaka) → Promise izvora ili null
// Otvara se desnim klikom, a na telefonu sa dva brza dodira ili kad se prst drži na korpusu (29.12.); levi klik i jedan dodir samo biraju korpus.
const DRZI = 480;
let dodir = null;                                                         // prvi dodir; pamti se i kad se crtež u međuvremenu nacrta ponovo
export function drzanje(el, nadji, otvori) {
    let p0 = null, proguta = 0, taj = 0;
    const pokreni = async (id, x, y, dole) => { proguta = Date.now(); const st = { dole: !!dole }, pusti = () => { st.dole = false; proguta = Date.now(); }; if (dole) for (const v of ["pointerup", "pointercancel"]) addEventListener(v, pusti, { once: true });
        const izvor = await otvori(id); if (izvor) await otvoriKrug(izvor, x, y, () => st.dole); };
    el.classList.add("krug-drzi");
    el.addEventListener("pointerdown", e => {
        clearTimeout(taj); if (p0) { p0 = null; dodir = null; return; }                          // drugi prst: zum
        if (e.button === 1 || O || (e.button === 0 && e.pointerType !== "touch")) return;
        const id = nadji(e); if (id == null) { dodir = null; return; }
        p0 = [e.clientX, e.clientY, e.button, id];
        if (e.pointerType === "touch") { const q = p0, meta = e.target, pid = e.pointerId; taj = setTimeout(() => { if (p0 !== q || O) return; p0 = null; dodir = null; if (navigator.vibrate) navigator.vibrate(12);
            try { if (meta.hasPointerCapture && meta.hasPointerCapture(pid)) meta.releasePointerCapture(pid); } catch (g) { }
            meta.dispatchEvent(new PointerEvent("pointercancel", { pointerId: pid, pointerType: "touch", bubbles: true }));   // crtež se više ne okreće i korpus se ne pomera
            pokreni(q[3], q[0], q[1], true); }, DRZI); }
    }, true);
    el.addEventListener("pointermove", e => { if (p0 && Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 10) { p0 = null; clearTimeout(taj); } }, true);
    el.addEventListener("pointercancel", () => { p0 = null; clearTimeout(taj); }, true);
    el.addEventListener("pointerup", e => { clearTimeout(taj); const q = p0; p0 = null; if (!q) return;
        if (q[2] === 2) { if (e.button === 2) pokreni(q[3], q[0], q[1]); return; }
        const pre = dodir; dodir = [Date.now(), q[0], q[1]];
        if (pre && dodir[0] - pre[0] < 420 && Math.hypot(q[0] - pre[1], q[1] - pre[2]) < 34) { dodir = null; if (navigator.vibrate) navigator.vibrate(12); pokreni(q[3], q[0], q[1]); } }, true);
    el.addEventListener("contextmenu", e => e.preventDefault());
    for (const v of ["click", "dblclick"]) el.addEventListener(v, e => { if (O || Date.now() - proslo < 350 || Date.now() - proguta < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
}

const isecak = (r1, r2, a, b) => { const t = (r, u) => `${(r * Math.cos(u)).toFixed(2)} ${(r * Math.sin(u)).toFixed(2)}`, v = b - a > Math.PI ? 1 : 0, ceo = b - a > 6.28 ? b - 0.001 : b;
    return `M${t(r1, a)}L${t(r2, a)}A${r2} ${r2} 0 ${v} 1 ${t(r2, ceo)}L${t(r1, ceo)}A${r1} ${r1} 0 ${v} 0 ${t(r1, a)}Z`; };
export async function otvoriKrug(izvor, x, y, dole = () => false) {
    const lista = await izvor.opcije(); if (!lista) return;
    zatvoriKrug();
    const s = (v, M) => M < 2 * POLUPRECNIK ? M / 2 : Math.max(POLUPRECNIK, Math.min(M - POLUPRECNIK, v));
    const svg = E("svg", { class: "krug", role: "menu", "aria-label": izvor.naslov }), koren = document.createElement("div");
    koren.className = "krug-omot";   // uz ikonicu uvek piše i šta je (traženo 25.12.)
    const vrh = document.createElement("div"); vrh.className = "krug-vrh"; koren.append(svg, vrh); document.body.append(koren);
    O = { koren, svg, vrh, izvor, lista, x: s(x, innerWidth), y: s(y, innerHeight), put: [], drzi: dole() ? [x, y] : null, vuce: false, radi: false };
    const pr = izvor.prvo ? lista.findIndex(o => o.t === izvor.prvo && o.deca) : -1; if (pr >= 0) O.put = [pr];   // odmah otvorena jedna grana
    nacrtaj(true); requestAnimationFrame(() => koren.classList.add("vid"));
}
const nivoi = () => { let l = O.lista; const n = [l]; for (const i of O.put) { l = l[i].deca; n.push(l); } return n; };
function sredina(a, b) { const [t, z] = O.svg.querySelectorAll(".sred text"); t.textContent = a; z.textContent = b || ""; t.setAttribute("y", b ? -2 : 5); }
// Natpis i sličica moraju da stanu u svoj isečak (traženo 25.12.): prvo se malo pomere, pa se tek onda slova smanje
function uklopi([d, r1, r2, c, pola, cx, cy]) {
    const ziv = [...d.children].filter(n => !n.matches(".p, .strel") && n.tagName !== "clipPath"), tekst = ziv.filter(n => n.tagName === "text"), vel = tekst.map(t => parseFloat(getComputedStyle(t).fontSize));
    const ok = (x, y) => { const q = Math.hypot(x, y); if (q > r2 - 3) return false; if (pola > 1.5) return true; const u = Math.atan2(Math.sin(Math.atan2(y, x) - c), Math.cos(Math.atan2(y, x) - c)); return Math.abs(u) < pola && q * Math.sin(Math.min(Math.PI / 2, pola - Math.abs(u))) >= 3; };
    const staje = (b, dx, dy) => { const x1 = b.x + dx, x2 = x1 + b.width, y1 = b.y + dy, y2 = y1 + b.height; return Math.hypot(Math.max(x1, Math.min(0, x2)), Math.max(y1, Math.min(0, y2))) >= r1 + 2 && ok(x1, y1) && ok(x2, y1) && ok(x1, y2) && ok(x2, y2); };
    const pomaci = []; for (let x = -24; x <= 24; x += 2) for (let y = -24; y <= 24; y += 2) pomaci.push([x, y]); pomaci.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    for (const m of [1, .94, .88, .82, .76, .7, .62]) {
        tekst.forEach((t, j) => { t.style.fontSize = m === 1 ? "" : vel[j] * m + "px"; });
        const kut = tekst.map(t => { const b = t.getBBox(); return { x: b.x, y: b.y + b.height * .16, width: b.width, height: b.height * .68 }; }); if (ziv.length > tekst.length) kut.push(d.querySelector(".kr-sl") ? { x: cx - 14, y: cy - 24, width: 28, height: 24 } : { x: cx - 11, y: cy - 21, width: 22, height: 22 });
        const p = pomaci.find(([x, y]) => kut.every(b => staje(b, x, y))); if (!p) continue;
        for (const n of ziv) if (n.tagName === "text") n.setAttribute("transform", `translate(${p[0]} ${p[1]})`); else { n.style.setProperty("--px", p[0] + "px"); n.style.setProperty("--py", p[1] + "px"); } return true;
    }
    d.setAttribute("data-nestaje", ""); return false;
}
function nacrtaj(nov) {
    const n = nivoi(), g = E("g", { transform: `translate(${O.x} ${O.y})` }), ime = [], staju = []; let r = n[0].length > 9 ? 48 : 42, ugao = -Math.PI / 2;
    n.forEach((l, nn) => {
        const zad = nn === n.length - 1, r1 = r + 3, r2 = r1 + (zad ? nn || l.length <= 8 ? 82 : l.length === 9 ? 96 : innerWidth > 700 ? 122 : 102 : n.length > 3 ? 20 : 27), rs = (r1 + r2) / 2, kor = nn ? Math.min(2 * Math.PI / l.length, Math.max(76 / rs, .5)) : 2 * Math.PI / l.length;
        const od = nn ? ugao - kor * l.length / 2 : -Math.PI / 2 - kor / 2, pr = E("g", { class: "prsten" + (zad && nov ? "" : " vid") }); let sled = 0;
        l.forEach((o, i) => {
            const a = od + i * kor, c = a + kor / 2, cx = rs * Math.cos(c), cy = rs * Math.sin(c), put = O.put[nn] === i; if (put) { sled = c; ime.push(o.t); }
            const d = E("g", { class: "deo" + (o.siv ? " siv" : put ? " put" : o.akt ? " akt" : ""), "aria-disabled": o.siv ? "true" : null, role: "menuitem", "aria-label": o.t + (o.z ? " " + o.z : ""), "data-n": nn, "data-i": i }, E("path", { class: "p", d: isecak(r1, r2, a, a + kor) }));
            if (!zad) { if (o.i) d.append(E("path", { class: "i", d: IKONE[o.i], transform: `translate(${cx} ${cy}) scale(.72)` })); else if (put) d.append(E("circle", { cx, cy, r: 4, class: "tacka" })); }
            else {
                const sv = !o.i && !o.boja && !o.slika && o.sl ? o.sl() : null, red = (o.i || o.boja || o.slika || sv ? 1 : 0) + (o.z ? 1 : 0); let yy = cy + 4 - (red ? 9 : 0);
                if (o.i) { d.append(E("path", { class: "i", d: IKONE[o.i], transform: `translate(${cx} ${cy - 9})` })); yy = cy + 19; }
                else if (sv) { sv.removeAttribute("class"); for (const [q, v] of [["class", "kr-sl"], ["x", cx - 17], ["y", cy - 25], ["width", 34], ["height", 25]]) sv.setAttribute(q, v); d.append(sv); yy = cy + 15; }
                else if (o.boja || o.slika) { const id = `kk${nn}-${i}`; d.append(E("circle", { cx, cy: cy - 12, r: 12, fill: o.boja || "#cfc4b2", stroke: "#fff", "stroke-width": 1.5 }));
                    if (o.slika) d.append(E("clipPath", { id }, E("circle", { cx, cy: cy - 12, r: 11 })), E("image", { href: o.slika, x: cx - 12, y: cy - 24, width: 24, height: 24, preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#${id})` })); yy = cy + 15; }
                d.append(E("text", { x: cx, y: yy }, (o.akt ? "✓ " : "") + o.t)); if (o.z) d.append(E("text", { x: cx, y: yy + 15, class: "z" }, o.z));
                const sl = E("g", { class: "sl" }); sl.append(...[...d.children].filter(n => !n.matches("path.p, text"))); if (sl.childNodes.length) { d.classList.add("ima-sl"); d.querySelector("path.p").after(sl); sl.style.setProperty("--sy", (o.i ? 9 : 12) + "px"); }
                staju.push([d, r1, r2 - (o.deca ? 9 : 0), c, kor / 2, cx, cy]);
                if (o.deca) d.append(E("path", { class: "i strel", d: "M-3 -5L3 0L-3 5", transform: `translate(${(r2 - 8) * Math.cos(c)} ${(r2 - 8) * Math.sin(c)}) rotate(${c * 180 / Math.PI}) scale(.8)` }));
            }
            pr.append(d);
        });
        ugao = sled; r = r2; g.append(pr); if (zad && nov) requestAnimationFrame(() => requestAnimationFrame(() => pr.classList.add("vid")));
    });
    g.append(E("g", { class: "sred", role: "button", "aria-label": O.put.length ? "Nazad" : "Zatvori" }, E("circle", { r: 39 }), E("text", {}), E("text", { y: 15, class: "z" })));
    O.svg.replaceChildren(E("rect", { class: "zatamni", width: "100%", height: "100%" }), g); staju.forEach(uklopi);
    O.stalno = O.put.length ? ["‹ Nazad", ime[ime.length - 1]] : ["✕", O.izvor.mera || ""]; sredina(...O.stalno);
    O.vrh.replaceChildren(Object.assign(document.createElement("b"), { textContent: "SADA" }), Object.assign(document.createElement("span"), { textContent: [O.izvor.naslov, ...ime].join(" › ") + ": izaberite deo kruga." }));
}
async function osvezi() {   // posle izmene: iste stavke sa novim stanjem; putanja se skrati ako stavke više nema
    const m = O, l = await m.izvor.opcije(); if (O !== m) return; if (!l) { zatvoriKrug(); return; }
    const put = []; let q = l, st = m.lista; for (const i of m.put) { const t = st[i].t, j = (q || []).findIndex(o => o.t === t && o.deca); if (j < 0) break; put.push(j); q = q[j].deca; st = st[i].deca; }
    m.lista = l; m.put = put; nacrtaj();
}
// posle poslednjeg izbora krug se sam zatvori (korisnik 28.12.), u svim menijima; ostaje samo za „Razliku uzima“, jer se posle toga još upisuje mera
async function izvrsi(fn, ostani = false) { if (!ostani) { zatvoriKrug(); try { await fn(); } catch (e) { console.error(e); } return; }
    const m = O; m.radi = true; m.koren.classList.add("radi"); try { await fn(); } catch (e) { console.error(e); } m.radi = false; m.koren.classList.remove("radi"); if (O === m) await osvezi(); }
function izaberi(n, i) {
    const o = nivoi()[n][i]; if (o.siv) { sredina(o.t, "ne važi ovde"); return; } O.put = O.put.slice(0, n);
    if (o.deca) { O.put.push(i); nacrtaj(true); }
    else if (o.unos) { nacrtaj(); unos(o.unos, o.t); }
    else izvrsi(o.uradi, !!o.ostani);   // „ostani“: pomeranje u koracima, krug ostaje otvoren (30.12.)
}
function unos(u, ime, upisano) {   // gotovi izbori (600, kao red…) su uz upis; „Razliku uzima“ ne zatvara upis
    O.koren.querySelectorAll(".krug-unos").forEach(x => x.remove());
    const f = document.createElement("form"); f.className = "krug-unos";
    f.innerHTML = `<label><span></span><input type="number" inputmode="numeric" step="1"></label><p role="alert"></p><div class="krug-brzo"></div><div class="krug-uzima"></div><button class="glavno">Potvrdi</button>`;
    f.querySelector("span").textContent = u.naslov + " (mm)"; const v = poljeRacun(f.querySelector("input")); v.value = upisano ?? u.mm;
    const dug = (o, klik) => { const b = document.createElement("button"); b.type = "button"; b.className = "cip" + (o.akt ? " aktivan" : ""); b.setAttribute("aria-pressed", String(!!o.akt)); b.textContent = o.t + (o.z && o.z !== "se menja" ? " " + o.z : ""); b.onclick = klik; return b; };
    f.querySelector(".krug-brzo").append(...(u.brzo || []).map(o => dug(o, () => { f.remove(); if (!o.akt) izvrsi(o.uradi); })));
    if ((u.uzima || []).length) f.querySelector(".krug-uzima").append("Razliku uzima:", ...u.uzima.map(o => dug(o, async () => { if (o.akt) return; const m = O, sad = v.value; f.remove(); await izvrsi(o.uradi, true); if (O !== m) return; const n = nivoi().pop().find(q => q.t === ime && q.unos); if (n) unos(n.unos, ime, sad); })));
    f.onsubmit = e => { e.preventDefault(); const mm = Math.round(Number(v.value)); if (!(mm >= u.min && mm <= u.max)) { f.querySelector("p").textContent = `Upišite meru od ${u.min} do ${u.max} mm.`; return; } f.remove(); izvrsi(() => u.primeni(mm / 10)); };
    O.koren.append(f); const [w, vi] = [f.offsetWidth / 2 + 8, f.offsetHeight / 2 + 8]; f.style.left = Math.max(w, Math.min(innerWidth - w, O.x)) + "px"; f.style.top = Math.max(vi + 60, Math.min(innerHeight - vi, O.y)) + "px"; v.focus(); v.select();   // upis je tu gde je i krug
}
const nadjiDeo = e => { const t = document.elementFromPoint(e.clientX, e.clientY); return t && t.closest && t.closest(".krug .deo, .krug .sred"); };
addEventListener("pointermove", e => {
    if (!O || O.radi) return;
    if (!e.buttons) O.drzi = null;
    if (O.drzi && !O.vuce) { if (Math.hypot(e.clientX - O.drzi[0], e.clientY - O.drzi[1]) < 18) return; O.vuce = true; }
    const d = nadjiDeo(e); clearTimeout(O.t); O.svg.querySelectorAll(".deo.nad").forEach(x => x !== d && x.classList.remove("nad"));
    if (!d || !d.dataset.n) { sredina(...O.stalno); return; }
    const n = +d.dataset.n, i = +d.dataset.i, o = nivoi()[n][i]; if (!d.classList.contains("nad")) { if (d !== d.parentNode.lastChild) d.parentNode.append(d); d.classList.add("nad"); }
    if (d.classList.contains("ima-sl") && O.koren.classList.contains("ikonice")) sredina(...O.stalno); else sredina(o.t, o.siv ? "ne važi ovde" : o.z);     // bez ikonice (ili prstom): u sredini piše koji je to meni
    if (O.drzi && o.deca && O.put[n] !== i) { const m = O; O.t = setTimeout(() => O === m && m.drzi && izaberi(n, i), 220); }
});
// Posle dodira na krug telefon na istom mestu pošalje i „click“. Krug je tada već zatvoren, pa bi taj klik izabrao ono što se ispod prsta otvorilo (diht lajsna, sudopera… 31.12.): proguta se samo klik istog dodira.
let klikKruga = 0;
addEventListener("pointerdown", () => { klikKruga = 0; }, true);
addEventListener("click", e => { if (!klikKruga || !e.isTrusted) return; const svez = Date.now() - klikKruga < 1500; klikKruga = 0; if (svez) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
addEventListener("pointerup", e => {
    if (!O || e.button === 2) return; if (!(e.target.closest && e.target.closest(".krug-unos"))) klikKruga = Date.now();
    const drz = O.drzi, vuce = O.vuce; O.drzi = null; O.vuce = false; clearTimeout(O.t);
    if (O.radi || e.target.closest && e.target.closest(".krug-unos") || drz && !vuce) return;
    const d = nadjiDeo(e); if (drz) proslo = Date.now();
    if (!d) { if (!drz && !O.koren.querySelector(".krug-unos")) zatvoriKrug(); return; }
    if (d.classList.contains("sred")) { if (drz) return; if (O.put.length) { O.put.pop(); nacrtaj(true); } else zatvoriKrug(); return; }
    const n = +d.dataset.n, i = +d.dataset.i; if (drz && O.put[n] === i) return;
    izaberi(n, i);
});
addEventListener("touchmove", e => { if (O && e.cancelable && !(e.target.closest && e.target.closest(".krug-unos"))) e.preventDefault(); }, { passive: false });
addEventListener("contextmenu", e => { if (O) e.preventDefault(); });
addEventListener("keydown", e => { if (O && e.key === "Escape") { const u = O.koren.querySelector(".krug-unos"); if (u) u.remove(); else zatvoriKrug(); } });
addEventListener("resize", () => { if (O && !O.koren.querySelector(".krug-unos")) zatvoriKrug(); });   // tastatura telefona menja visinu dok se upisuje mera
addEventListener("hashchange", zatvoriKrug);
