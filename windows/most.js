// Ubacuje se u aplikaciju pre njenog koda: window.sketchup postoji samo dok je program povezan sa SketchUp-om (kao u prozoru dodatka).
(() => {
    if (window !== window.top || window.__mistProgram) return;
    const posalji = o => window.chrome.webview.postMessage(JSON.stringify(o));
    let tajmer = 0;
    // ekran se ponovo iscrta (dugmad za SketchUp), ali tek kad nema otvorenog prozorčića ni kucanja
    const osvezi = () => { clearInterval(tajmer); tajmer = setInterval(() => {
        const a = document.activeElement; if (document.readyState !== "complete" || document.querySelector(".list") || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
        clearInterval(tajmer); window.dispatchEvent(new HashChangeEvent("hashchange")); }, 400); };
    window.__mistProgram = { veza(da, komande) {
        const bilo = !!window.sketchup;
        if (da) { const s = {}; for (const k of komande || []) s[k] = arg => posalji({ poziv: k, arg: arg === undefined ? "" : arg }); window.sketchup = s; } else window.sketchup = undefined;
        if (bilo === !!da) return;
        if (da) { let p = {}; try { p = JSON.parse(localStorage.getItem("mist-podesavanja")) || {}; } catch (e) { }
            setTimeout(() => { const s = window.sketchup; if (!s) return; if (s.github_veza) s.github_veza(p.githubToken && p.githubRepo ? JSON.stringify({ repo: p.githubRepo, token: p.githubToken }) : ""); if (s.spreman) s.spreman(""); }, 900); }
        osvezi(); } };
    posalji({ strana: 1 });
})();
