// Računanje u poljima za mere (28.12.): 200+18 postaje 218, 218-18 postaje 200 – važi za svako brojčano polje u aplikaciji.
// Polje se pravi preko h(…, { type: "number" }); ovde postaje obično polje, a ko god pročita .value dobija gotov broj (nedovršen račun „200+“ = 200).
const SVOJ = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value"), tekstPolja = e => SVOJ.get.call(e);
export function izracunaj(t) {                                             // "200+18" → "218"; samo brojevi, + i − ; null = nije račun ni broj
    const s = String(t).replace(/\s+/g, "").replace(/,/g, ".").replace(/[–−]/g, "-").replace(/(\d)[+-]$/, "$1"); if (s === "") return "";   // „200+“ bez drugog broja ostaje 200
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([+-](\d+\.?\d*|\.\d+))*$/.test(s)) return null;
    if (/^-?\d+(\.\d+)?$/.test(s)) return s;
    return String(Math.round(s.match(/[+-]?[\d.]+/g).reduce((a, q) => a + Number(q), 0) * 1000) / 1000);
}
export const jeRacun = e => !!e && e.dataset && e.dataset.broj != null;
export function poljeRacun(e) {
    const v = tekstPolja(e); e.type = "tel"; e.dataset.broj = ""; e.autocomplete = "off"; if (v) SVOJ.set.call(e, v);
    Object.defineProperty(e, "value", { configurable: true, get: () => izracunaj(tekstPolja(e)) ?? "", set: x => SVOJ.set.call(e, x) });
    return e;
}
// polje koje broj čita samo (Merenje): dobija samo traku sa + i − na telefonu; saberi pretvara „200+18“ u „218“
export const saberi = t => { const s = String(t).replace(/\s/g, "").replace(/[–−]/g, "-"); if (!/\d[+-]/.test(s) || !/^[\d.,+-]+$/.test(s)) return t; const r = izracunaj(s.replace(/\.(?=\d{3}(\D|$))/g, "")); return r == null || Number(r) < 0 ? t : r.replace(".", ","); };
export const samoTraka = e => { e.dataset.racun = ""; return e; };
const imaTraku = e => jeRacun(e) || !!(e && e.dataset && e.dataset.racun != null);
const ispisi = e => { const t = tekstPolja(e), r = izracunaj(t); if (r != null && r !== t) SVOJ.set.call(e, r); else if (r == null) SVOJ.set.call(e, ""); };
addEventListener("change", ev => { if (jeRacun(ev.target)) ispisi(ev.target); }, true);
const korak = (e, n) => { const v = Number(e.value) || 0, k = Number(e.step) || 1, g = (a, d) => e.hasAttribute(a) && e.getAttribute(a) !== "" ? Number(e.getAttribute(a)) : d; SVOJ.set.call(e, String(Math.round(Math.min(g("max", 1e9), Math.max(g("min", -1e9), v + n * k)) * 1000) / 1000)); e.dispatchEvent(new Event("input", { bubbles: true })); e._strelica = true; };
addEventListener("keydown", ev => { const e = ev.target; if (!jeRacun(e)) return; if (ev.key === "ArrowUp" || ev.key === "ArrowDown") { ev.preventDefault(); korak(e, ev.key === "ArrowUp" ? 1 : -1); } else if (ev.key === "Enter") ispisi2(e); }, true);
const ispisi2 = e => { if (!/[+\-−–]/.test(tekstPolja(e).slice(1))) return; const r = izracunaj(tekstPolja(e)); if (r != null) { ispisi(e); e._strelica = true; } };   // Enter: upis i kad program sam promeni tekst (tada pregledač ne javlja promenu)
addEventListener("focusout", ev => { const e = ev.target; if (jeRacun(e) && e._strelica) { e._strelica = false; if (!e._javljeno) e.dispatchEvent(new Event("change", { bubbles: true })); } }, true);
addEventListener("focusin", ev => { if (jeRacun(ev.target)) ev.target._javljeno = false; }, true);
addEventListener("change", ev => { if (jeRacun(ev.target)) ev.target._javljeno = true; }, true);

// telefon: tastatura sa ciframa često nema + i −, pa iznad nje stoji traka sa ta dva dugmeta i rezultatom
let traka = null, polje = null;
const mesto = () => { const v = window.visualViewport; if (traka && v) traka.style.bottom = Math.max(0, innerHeight - v.height - v.offsetTop) + "px"; };
const rezultat = () => { if (!traka || !polje) return; const t = tekstPolja(polje), r = jeRacun(polje) ? izracunaj(t) : saberi(t); traka.lastChild.textContent = /\d\s*[+\-−–]\s*\d/.test(t) && r != null ? `= ${r}` : "npr. 200+18"; };
function napraviTraku() {
    traka = document.createElement("div"); traka.className = "racun-traka"; traka.hidden = true;
    for (const [z, n] of [["+", "plus"], ["−", "minus"]]) { const b = document.createElement("button"); b.type = "button"; b.textContent = z; b.setAttribute("aria-label", n); b.tabIndex = -1;
        b.addEventListener("pointerdown", ev => { ev.preventDefault(); if (!polje) return; const e = polje, t = tekstPolja(e), a = e.selectionStart === 0 && e.selectionEnd === t.length ? t.length : e.selectionStart ?? t.length; SVOJ.set.call(e, t.slice(0, a) + (z === "−" ? "-" : z) + t.slice(a === t.length ? a : e.selectionEnd)); try { e.setSelectionRange(a + 1, a + 1); } catch (g) { /* polje bez kursora */ } e._strelica = true; e.dispatchEvent(new Event("input", { bubbles: true })); rezultat(); }); traka.append(b); }
    traka.append(document.createElement("span")); for (const d of ["pointerdown", "pointerup", "mousedown", "click", "touchstart", "touchend"]) traka.addEventListener(d, ev => { ev.stopPropagation(); if (d === "mousedown") ev.preventDefault(); });
    document.body.append(traka); if (window.visualViewport) for (const d of ["resize", "scroll"]) visualViewport.addEventListener(d, mesto);
}
addEventListener("focusin", ev => { if (!imaTraku(ev.target) || !matchMedia("(pointer: coarse)").matches) return; if (!traka) napraviTraku(); polje = ev.target; traka.hidden = false; document.body.classList.add("ima-racun"); mesto(); rezultat(); });
addEventListener("focusout", ev => { if (traka && ev.target === polje) { polje = null; traka.hidden = true; setTimeout(() => { if (!polje) document.body.classList.remove("ima-racun"); }, 250); } });
addEventListener("input", ev => { if (ev.target === polje) rezultat(); });
