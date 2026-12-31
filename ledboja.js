// 💡 Boja i ton LED trake (korisnik 28.12.): isti izbor u 3D prikazu, renderu, linku i u projektu („LED rasveta, boja trake“).
// Čuva se kao i do sada: { boja: "3000" | "4000" | "6000" | "rgb" | "druga", bojaTekst: "3500K" ili "plava #2f62ff" }.
const BELE = [["3000", "Topla bela", 3000], ["4000", "Neutralna bela", 4000], ["6000", "Hladna bela", 6000]];
const BOJE = [["crvena", 2], ["narandžasta", 26], ["žuta", 48], ["zelena", 125], ["tirkizna", 178], ["plava", 222], ["ljubičasta", 272], ["roze", 325]];
const kelvin = k => { const T = [[2200, [1, 0.62, 0.28]], [2700, [1, 0.72, 0.4]], [3000, [1, 0.79, 0.5]], [4000, [1, 0.92, 0.76]], [5000, [0.98, 0.97, 0.94]], [6500, [0.8, 0.91, 1]]], v = Math.max(2200, Math.min(6500, k)), i = Math.max(1, T.findIndex(q => q[0] >= v)), [a, A] = T[i - 1], [b, B] = T[i], t = (v - a) / (b - a); return A.map((x, j) => x + (B[j] - x) * t); };
const izHue = h => { const f = n => { const k = (n + h / 30) % 12; return 0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)].map(v => 0.06 + 0.94 * v * v); };
const hex = c => "#" + c.map(v => Math.round(255 * Math.pow(Math.max(0, Math.min(1, v)), 1 / 2.2)).toString(16).padStart(2, "0")).join("");
const izHex = t => { const m = /#([0-9a-f]{6})\b/i.exec(t || ""); return m && [0, 2, 4].map(i => Math.pow(parseInt(m[1].slice(i, i + 2), 16) / 255, 2.2)); };
const imeBoje = h => [...BOJE].sort((a, b) => { const d = q => { const x = Math.abs(q[1] - h) % 360; return Math.min(x, 360 - x); }; return d(a) - d(b); })[0][0];
const kelvinIz = l => { const b = (l || {}).boja; if (Number(b) > 0) return Number(b); const m = b === "druga" && /(\d{4})\s*k?\b/i.exec(String(l.bojaTekst || "").replace(/#[0-9a-f]{6}/i, "")); return m ? Number(m[1]) : null; };
// udeo crvene, zelene i plave (0–1) za svetlo u prikazu; null = nije izabrano (topla bela)
export function svetloLed(l) {
    const b = (l || {}).boja; if (!b) return null; if (b === "rgb") return izHue(272); const t = String(l.bojaTekst || "").toLowerCase(), x = b === "druga" && izHex(t); if (x) return x;
    const k = kelvinIz(l); if (k) return kelvin(k); const r = [[/crven/, 2], [/narand|oran/, 26], [/žut|zut/, 48], [/zelen/, 125], [/tirk/, 178], [/plav/, 222], [/ljubi/, 272], [/roz|pink/, 325]].find(q => q[0].test(t));
    return r ? izHue(r[1]) : /hladn/.test(t) ? kelvin(6000) : /neutral/.test(t) ? kelvin(4000) : null;
}
export const opisLed = l => { const b = (l || {}).boja; return !b ? "topla bela (nije izabrana)" : b === "rgb" ? "RGB (menja boje)" : (BELE.find(q => q[0] === b) || [])[1] ? `${BELE.find(q => q[0] === b)[1].toLowerCase()} ${b}K` : String(l.bojaTekst || "").replace(/\s*#[0-9a-f]{6}/i, "") || "druga"; };
// izbor: gotove boje i dva klizača; naProbu(l) dok se vuče, naIzbor(l) kad se izabere, naOk(l) na dugme „OK“ (31.12.); bez ijednog izbora OK potvrđuje toplu belu koja je prikazana
export function birajLed(sada, naIzbor, naProbu = null, naOk = null) {
    const el = (t, k, tekst) => { const e = document.createElement(t); if (k) e.className = k; if (tekst) e.textContent = tekst; return e; }, om = el("div", "led-izbor"), opis = el("b", "led-opis"), red = el("div", "led-tacke"); let l = { ...(sada || {}) };
    const k0 = kelvinIz(l), dug = [], ton = el("input"), boja = el("input"), h0 = () => { const c = svetloLed(l), mx = Math.max(...(c || [1, 1, 1])), mn = Math.min(...(c || [1, 1, 1])), d = mx - mn; if (!c || d < 0.05) return 222; const [r, g, b] = c.map(v => Math.sqrt(Math.max(0, (v - 0.06) / 0.94))), M = Math.max(r, g, b), D = M - Math.min(r, g, b) || 1; return ((M === r ? (g - b) / D : M === g ? 2 + (b - r) / D : 4 + (r - g) / D) * 60 + 360) % 360; };
    const pokazi = () => { opis.textContent = "LED: " + opisLed(l); for (const [b, u] of dug) b.classList.toggle("aktivan", !!l.boja && u.boja === l.boja && (u.bojaTekst || "") === (l.bojaTekst || "")); }, postavi = (n, gotovo) => { l = n; pokazi(); (gotovo ? naIzbor : naProbu || (() => { }))(l); };
    const tacka = (naziv, u) => { const b = el("button", "led-tacka"); b.type = "button"; b.title = naziv; b.setAttribute("aria-label", "LED " + naziv); b.style.background = hex(svetloLed(u)); b.onclick = () => { postavi(u, true); if (kelvinIz(u)) ton.value = kelvinIz(u); else boja.value = Math.round(h0()); }; dug.push([b, u]); red.append(b); };
    for (const [k, n] of BELE) tacka(`${n.toLowerCase()} ${k}K`, { boja: k, bojaTekst: "" }); for (const [n, h] of BOJE) tacka(n, { boja: "druga", bojaTekst: `${n} ${hex(izHue(h))}` });
    const klizac = (i, natpis, min, max, korak, v, podloga, u) => { i.type = "range"; i.min = min; i.max = max; i.step = korak; i.value = v; i.className = "led-klizac"; i.style.background = podloga; i.setAttribute("aria-label", natpis); i.oninput = () => postavi(u(Number(i.value)), false); i.onchange = () => postavi(u(Number(i.value)), true); const o = el("label", "led-red"); o.append(el("span", "", natpis), i); return o; };
    om.append(opis, red, klizac(ton, "Ton bele: topla – hladna", 2200, 6500, 100, k0 || 3000, `linear-gradient(90deg,${[2200, 3000, 4000, 5000, 6500].map(k => hex(kelvin(k))).join(",")})`, k => BELE.some(q => q[2] === k) ? { boja: String(k), bojaTekst: "" } : { boja: "druga", bojaTekst: `${k}K` }),
        klizac(boja, "Boja", 0, 359, 1, Math.round(h0()), `linear-gradient(90deg,${Array.from({ length: 13 }, (_, i) => hex(izHue(i * 30 % 360))).join(",")})`, h => ({ boja: "druga", bojaTekst: `${imeBoje(h)} ${hex(izHue(h))}` })));
    if (naOk) { const b = el("button", "glavno led-ok", "OK"); b.type = "button"; b.onclick = () => { if (!l.boja) l = { boja: "3000", bojaTekst: "" }; pokazi(); naOk(l); }; om.append(b); }
    pokazi(); return om;
}
