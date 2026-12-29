// Digitron u poljima za mere (28. i 29.12.): 200+18 postaje 218, 600-2*18 postaje 564 – važi za svako brojčano polje u aplikaciji.
// Polje se pravi preko h(…, { type: "number" }); ovde postaje obično polje, a ko god pročita .value dobija gotov broj (nedovršen račun „200+“ = 200).
const SVOJ = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value"), tekstPolja = e => SVOJ.get.call(e);
// 29.12.: digitron – sabiranje, oduzimanje, množenje, deljenje i zagrade; „600-2*18“ = 564, „(600-36)/2“ = 282. Množenje je * × x, deljenje / : ÷.
const sredi = t => String(t).replace(/\s+/g, "").replace(/,/g, ".").replace(/[–−]/g, "-").replace(/[×xXхХ·]/g, "*").replace(/[÷:]/g, "/").replace(/=+$/, "");
const imaRadnju = t => /[+\-*/(]/.test(sredi(t).slice(1)) || sredi(t)[0] === "(";
export function izracunaj(t) {                                             // "200+18" → "218"; null = nije račun ni broj
    let s = sredi(t); if (s === "") return ""; if (!/^[\d.+\-*/()]+$/.test(s)) return null;
    while (/\d|\)/.test(s) && /[+\-*/(]$/.test(s)) s = s.slice(0, -1);      // nedovršen račun: „200+“ i „200+(“ su 200
    if (/^-?\d+(\.\d+)?$/.test(s)) return s;
    let i = 0, deljeno = false; const LOSE = {};
    const cinilac = () => { let z = 1; while (s[i] === "+" || s[i] === "-") if (s[i++] === "-") z = -z;
        if (s[i] === "(") { i++; const v = zbir(); if (s[i] === ")") i++; else if (i < s.length) throw LOSE; return z * v; }   // zagrada na kraju ne mora da se zatvori
        const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)); if (!m) throw LOSE; i += m[0].length; return z * Number(m[0]); };
    const proizvod = () => { let v = cinilac(); while (s[i] === "*" || s[i] === "/" || s[i] === "(") { if (s[i] === "(") v *= cinilac(); else if (s[i++] === "*") v *= cinilac(); else { const d = cinilac(); if (!d) throw LOSE; v /= d; deljeno = true; } } return v; };
    function zbir() { let v = proizvod(); while (s[i] === "+" || s[i] === "-") v = s[i++] === "+" ? v + proizvod() : v - proizvod(); return v; }
    try { const v = zbir(); if (i < s.length || !Number.isFinite(v)) return null; const k = deljeno && Math.abs(v) >= 10 ? 10 : 1000; return String(Math.round(v * k) / k); } catch (e) { if (e !== LOSE) throw e; return null; }   // deljenje: na desetinku milimetra
}
let traka = null, polje = null;
export const jeRacun = e => !!e && e.dataset && e.dataset.broj != null;
export function poljeRacun(e) {
    const v = tekstPolja(e); e.type = "tel"; e.dataset.broj = ""; e.autocomplete = "off"; if (v) SVOJ.set.call(e, v);
    Object.defineProperty(e, "value", { configurable: true, get: () => izracunaj(tekstPolja(e)) ?? "", set: x => SVOJ.set.call(e, x) });
    return e;
}
// polje koje broj čita samo (Merenje): dobija samo traku sa + i − na telefonu; saberi pretvara „200+18“ u „218“
export const saberi = t => { const s = sredi(String(t).replace(/\.(?=\d{3}(\D|$))/g, "")); if (!imaRadnju(s) || !/^[\d.+\-*/()]+$/.test(s)) return t; const r = izracunaj(s); return r == null || r === "" || Number(r) < 0 ? t : r.replace(".", ","); };
export const samoTraka = e => { e.dataset.racun = ""; return e; };
const imaTraku = e => jeRacun(e) || !!(e && e.dataset && e.dataset.racun != null);
const ispisi = e => { const t = tekstPolja(e), r = izracunaj(t); if (r != null && r !== t) SVOJ.set.call(e, r); else if (r == null) SVOJ.set.call(e, ""); };
const korak = (e, n) => { const v = Number(e.value) || 0, k = Number(e.step) || 1, g = (a, d) => e.hasAttribute(a) && e.getAttribute(a) !== "" ? Number(e.getAttribute(a)) : d; SVOJ.set.call(e, String(Math.round(Math.min(g("max", 1e9), Math.max(g("min", -1e9), v + n * k)) * 1000) / 1000)); e.dispatchEvent(new Event("input", { bubbles: true })); e._strelica = true; };
const ispisi2 = e => { if (!imaRadnju(tekstPolja(e))) return; const r = izracunaj(tekstPolja(e)); if (r != null) { ispisi(e); e._strelica = true; } };   // Enter: upis i kad program sam promeni tekst (tada pregledač ne javlja promenu)
const jednako = e => { const t = tekstPolja(e); if (!imaRadnju(t)) return; if (jeRacun(e)) ispisi2(e); else SVOJ.set.call(e, saberi(t)); e.dispatchEvent(new Event("input", { bubbles: true })); pokazi(e); };   // „=“ kao na digitronu: odmah upiše rezultat
export function ukljuciRacun(w) {                                          // glavni prozor i svaki izdvojeni prozor
    const na = (d, f, c) => w.addEventListener(d, f, c);
    na("change", ev => { if (jeRacun(ev.target)) ispisi(ev.target); }, true);
    na("keydown", ev => { const e = ev.target; if (ev.key === "=" && imaTraku(e)) { ev.preventDefault(); jednako(e); return; } if (!jeRacun(e)) return; if (ev.key === "ArrowUp" || ev.key === "ArrowDown") { ev.preventDefault(); korak(e, ev.key === "ArrowUp" ? 1 : -1); } else if (ev.key === "Enter") ispisi2(e); }, true);
    na("focusout", ev => { const e = ev.target; if (jeRacun(e) && e._strelica) { e._strelica = false; if (!e._javljeno) e.dispatchEvent(new Event("change", { bubbles: true })); } if (imaTraku(e)) skloni(); }, true);
    na("focusin", ev => { if (jeRacun(ev.target)) ev.target._javljeno = false; }, true);
    na("change", ev => { if (jeRacun(ev.target)) ev.target._javljeno = true; if (imaTraku(ev.target)) pokazi(ev.target); }, true);
    na("input", ev => { if (imaTraku(ev.target)) pokazi(ev.target); });
}
// računar: dok se kuca račun, odmah ispod polja piše rezultat
let mehur = null; const skloni = () => { if (mehur) { mehur.remove(); mehur = null; } };
function pokazi(e) {
    const t = tekstPolja(e), r = imaRadnju(t) ? (jeRacun(e) ? izracunaj(t) : saberi(t)) : null; skloni();
    if (r == null || r === "" || r === t || traka && !traka.hidden || e.ownerDocument.activeElement !== e) return;
    const b = e.getBoundingClientRect(), d = e.ownerDocument; mehur = d.createElement("div"); mehur.className = "racun-mehur"; mehur.textContent = "= " + r.replace(".", ","); mehur.style.left = Math.max(4, b.left) + "px"; mehur.style.top = (b.bottom + 34 > d.defaultView.innerHeight ? b.top - 34 : b.bottom + 4) + "px"; d.body.append(mehur);
}
ukljuciRacun(window); addEventListener("scroll", ev => { if (!imaTraku(ev.target)) skloni(); }, true);   // pomeranje dugog računa u samom polju ne sklanja rezultat

// telefon: tastatura sa ciframa često nema + − × ÷, pa iznad nje stoji traka digitrona i rezultat
const mesto = () => { const v = window.visualViewport; if (traka && v) traka.style.bottom = Math.max(0, innerHeight - v.height - v.offsetTop) + "px"; };
const rezultat = () => { if (!traka || !polje) return; const t = tekstPolja(polje), r = jeRacun(polje) ? izracunaj(t) : saberi(t); izlaz.textContent = imaRadnju(t) && r != null && r !== t ? `= ${r.replace(".", ",")}` : "npr. 600-2×18"; };
let izlaz = null;
function napraviTraku() {
    traka = document.createElement("div"); traka.className = "racun-traka"; traka.hidden = true; izlaz = document.createElement("span"); traka.append(izlaz);
    for (const [z, n] of [["+", "plus"], ["−", "minus"], ["×", "puta"], ["÷", "podeljeno"], ["(", "otvori zagradu"], [")", "zatvori zagradu"], ["=", "jednako"]]) { const b = document.createElement("button"); b.type = "button"; b.textContent = z; b.setAttribute("aria-label", n); b.tabIndex = -1;
        b.addEventListener("pointerdown", ev => { ev.preventDefault(); if (!polje) return; if (z === "=") { jednako(polje); rezultat(); return; } const e = polje, t = tekstPolja(e), a = e.selectionStart === 0 && e.selectionEnd === t.length ? t.length : e.selectionStart ?? t.length; SVOJ.set.call(e, t.slice(0, a) + (z === "−" ? "-" : z) + t.slice(a === t.length ? a : e.selectionEnd)); try { e.setSelectionRange(a + 1, a + 1); } catch (g) { /* polje bez kursora */ } e._strelica = true; e.dispatchEvent(new Event("input", { bubbles: true })); rezultat(); }); traka.append(b); }
    for (const d of ["pointerdown", "pointerup", "mousedown", "click", "touchstart", "touchend"]) traka.addEventListener(d, ev => { ev.stopPropagation(); if (d === "mousedown") ev.preventDefault(); });
    document.body.append(traka); if (window.visualViewport) for (const d of ["resize", "scroll"]) visualViewport.addEventListener(d, mesto);
}
addEventListener("focusin", ev => { if (!imaTraku(ev.target) || !matchMedia("(pointer: coarse)").matches) return; if (!traka) napraviTraku(); polje = ev.target; traka.hidden = false; document.body.classList.add("ima-racun"); mesto(); rezultat(); });
addEventListener("focusout", ev => { if (traka && ev.target === polje) { polje = null; traka.hidden = true; setTimeout(() => { if (!polje) document.body.classList.remove("ima-racun"); }, 250); } });
addEventListener("input", ev => { if (ev.target === polje) rezultat(); });
