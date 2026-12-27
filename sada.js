// Traka „SADA“ (2.22.0): na svakom koraku piše šta se tačno radi, a taj deo ekrana dobija žuti okvir; kad je korak gotov, pokazuje sledeći.
// Isto za kuhinju, garderober, TV set, oblogu i projekte iz SketchUp-a.
const bezBroja = t => t.replace(/^\d+\.\s*/, ""), cist = b => b.textContent.replace(/[›✓✅⚠️📐📡▶]/gu, "").trim();

// šta je sada na redu: { t: tekst, el: deo ekrana } ili { gotovo: true, t }
export function staSada(p, korak, telo, spreman) {
    const q = s => telo.querySelector(s), kuh = p.vrsta !== "garderober" && p.vrsta !== "spoljni", mer = q(".traka-merenja"), dm = mer && (mer.querySelector("button.glavno") || mer.querySelector("button"));
    if (p.zakljucano) return { t: "Projekat je zaključan. Možete samo da gledate i štampate.", gotovo: true };
    if (korak === "podaci") {
        const pr = q('.polje input[type="text"]'), vis = q('.polje.jedinica input[type="number"]');
        if (!String(p.naziv || "").trim() && pr) return { t: "Upišite naziv.", el: pr.closest(".polje") };
        if (p.vrsta === "garderober" && !p.visina && vis) return { t: "Upišite visinu prostora ili izmerite prostor.", el: vis.closest(".polje") };
        return { gotovo: true, t: "Podaci su upisani." };
    }
    if (korak === "slike") {
        const z = q(".izbor-zidova");
        if (p.merenje) return { gotovo: true, t: "Prostor je izmeren." };
        if (kuh && spreman) return { gotovo: true, t: "Zidovi su izabrani." };
        if (z && (p.merenjeRucno || p.prostor || !dm)) return { t: "Dodirnite zidove na kojima ide kuhinja.", el: z };
        if (dm) return { t: `Izmerite prostor: dodirnite „${cist(dm)}“.` + (z ? " Ili izaberite zidove ispod." : kuh ? "" : " Ako mere upisujete sami, idite „Dalje“."), el: mer };
        return { t: "Izmerite prostor ili dodajte slike.", el: mer };
    }
    if (korak === "mere") {
        if (!kuh) return p.merenje ? { gotovo: true, t: "Mere su preuzete iz merenja." } : { t: dm ? `Dodirnite „${cist(dm)}“ ili upišite mere ispod.` : "Upišite mere prostora.", el: mer };
        const pod = q(".podesavanja-kuhinje"), f = q(".mera-forma"), gl = [...telo.querySelectorAll("button.glavno")].filter(b => !b.closest(".traka-merenja")).pop();
        const upo = pod && pod.querySelector(".upozorenje-mera");
        if (upo) return { t: `Pročitajte upozorenje. Ispravite ga ili dodirnite „${cist(gl)}“.`, el: upo };
        if (pod) return { t: `Pregledajte podešavanja, pa dodirnite „${cist(gl)}“.`, el: q(".ps-kraj") };
        if (f && f.querySelector("h2") && !f.querySelector(".mere-rez")) return { t: `Upišite: ${f.querySelector("h2").textContent.trim()}.`, el: f };
        if (spreman && p.ai && p.ai.izabran) return { gotovo: true, t: "Mere su potvrđene." };
        return { t: `Proverite mere, pa dodirnite „${gl ? cist(gl) : "Dalje"}“.`, el: gl };
    }
    if (korak === "raspored" || korak === "korpusi") return kuh && !spreman ? { t: "Prevucite svoje korpuse na zid, pa kliknite „Dopuni“. Ostatak slaže aplikacija.", el: q(".sl-paleta") } : { gotovo: true, t: "Proverite raspored. Dodirnite deo koji menjate." };
    if (korak === "dezeni") {
        const d = p.dezeni || {}, red = t => { const b = [...telo.querySelectorAll(".izbor-rez b, button b")].find(x => x.textContent.trim() === t); return b && b.closest(".izbor-rez, button"); };
        if (kuh && !d.front) return { t: "Izaberite dezen frontova.", el: red("Frontovi") };
        if (kuh && !d.radna) return { t: "Izaberite dezen radne ploče.", el: red("Radna ploča") };
        if (p.vrsta === "garderober" && !d.front) return { t: "Izaberite dezen frontova.", el: (q(".izbor-rez") || telo).closest(".karta") };
        return { gotovo: true, t: "Proverite dezene. Dodirnite deo koji menjate." };
    }
    if (korak === "okov" || korak === "delovi") return { gotovo: true, t: "Proverite okov i količine." };
    return { t: "Proverite cenu, pa odštampajte ponudu ili pošaljite link.", el: q(".alati") };
}
// traka ispod metra koraka; prati izmene na ekranu i sama se osvežava
export function trakaSada(h, { uzmi, korak, telo, spreman, sledeci, adresa }) {
    const el = h("button", { class: "sada-traka", type: "button" }); let stari = null, meta = null, plan = 0;
    const strelica = h("strong", { class: "sada-dole" }, "Pokaži ↓"), gledaj = () => { const r = meta && meta.getBoundingClientRect(); strelica.hidden = !r || !r.height || (r.top < innerHeight - 110 && r.bottom > 60); };
    const osvezi = () => {
        plan = 0; const s = staSada(uzmi(), korak, telo, spreman()), dalje = s.gotovo && sledeci ? bezBroja(sledeci) : "", kljuc = s.t + dalje;
        if (stari !== s.el) { if (stari) stari.classList.remove("sada-ovde"); stari = s.el || null; } if (stari) stari.classList.add("sada-ovde"); meta = s.gotovo ? null : s.el;
        gledaj(); if (el.dataset.k === kljuc) return; el.dataset.k = kljuc; el.classList.toggle("gotovo", !!dalje);
        el.replaceChildren(h("b", {}, dalje ? "✓" : "SADA"), h("span", {}, s.t, ...(dalje ? [h("strong", {}, ` Sledeće: ${dalje} ›`)] : [])), strelica);
    };
    el.onclick = () => { if (el.classList.contains("gotovo")) location.hash = adresa; else if (meta) meta.scrollIntoView({ behavior: "smooth", block: "center" }); };
    new MutationObserver(() => { if (!plan) plan = requestAnimationFrame(osvezi); }).observe(telo, { childList: true, subtree: true });
    telo.addEventListener("scroll", gledaj, { capture: true, passive: true }); setTimeout(gledaj, 400);
    osvezi(); el.osvezi = osvezi; return el;
}

// ⌨ Mere (25.12.): prvo prazno polje je odmah aktivno, a Enter prelazi na sledeće (i kad se ekran posle upisa ponovo iscrta)
const poljaMera = telo => [...telo.querySelectorAll("input[type=number]")].filter(u => !u.disabled && u.offsetParent && !/druga mera/.test(u.placeholder) && !u.hasAttribute("data-unos"));   // „druga mera“ nije obavezna, pa se preskače
export const aktiviraj = u => { if (!u) return; u.focus(); try { u.select(); } catch (e) { /* neka polja nemaju izbor teksta */ } };
let kljucAktivne = null;
export function aktivnaMera(telo, korak, id) {
    const kl = id + "/" + korak, novo = kl !== kljucAktivne; kljucAktivne = kl; if (korak === "podaci" && novo) setTimeout(() => { const u = telo.querySelector("[data-visina-prostora]"); if (u && u.isConnected && u.value === "" && !document.querySelector(".list") && !telo.contains(document.activeElement)) aktiviraj(u); }, 60);
    if (korak !== "mere") return;
    telo.addEventListener("keydown", ev => { if (ev.key !== "Enter" || ev.defaultPrevented || !ev.target.matches("input[type=number]")) return; ev.preventDefault(); const i = poljaMera(telo).indexOf(ev.target); ev.target.blur();
        setTimeout(() => { const t = telo.isConnected ? telo : document.querySelector(".ekran-telo"); if (t) aktiviraj(poljaMera(t)[i + 1]); }, 150); });
    if (novo) setTimeout(() => { if (!telo.isConnected || document.querySelector(".list") || telo.contains(document.activeElement)) return; const l = poljaMera(telo); aktiviraj(l.find(u => u.value === "") || l[0]); }, 60);
}
