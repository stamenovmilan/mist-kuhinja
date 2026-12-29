// 🔔 Zvuk kad mera stigne sa lasera (korisnik 27.12.): ne mora da se gleda u ekran.
// mera = kratak ton · treca = dva tona (sve tri mere su tu) · upisano = ton naviše · ne = dubok ton (mera nije primljena)
let ac = null;
const TON = { mera: [[1320, 0, 0.12]], treca: [[1320, 0, 0.09], [1320, 0.14, 0.12]], upisano: [[880, 0, 0.09], [1760, 0.1, 0.16]], ne: [[220, 0, 0.3]] };
// telefon pušta zvuk tek posle prvog dodira ekrana, pa se zvuk tada pripremi
function spremi() { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; try { if (!ac) ac = new A(); if (ac.state !== "running") ac.resume().catch(() => { }); } catch (e) { return null; } return ac; }
for (const d of ["pointerup", "keydown"]) document.addEventListener(d, spremi, { capture: true, passive: true });
export function zvuk(vrsta) {
    const a = spremi(); if (navigator.vibrate) try { navigator.vibrate(vrsta === "ne" ? 200 : 40); } catch (e) { } if (!a) return;
    const pusti = () => { for (const [hz, od, traje] of TON[vrsta] || TON.mera) { const t = a.currentTime + od, o = a.createOscillator(), g = a.createGain(); o.type = "triangle"; o.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.01); g.gain.setValueAtTime(0.6, t + traje - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + traje); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + traje + 0.02); } };
    if (a.state === "running") pusti(); else a.resume().then(pusti).catch(() => { });
}
