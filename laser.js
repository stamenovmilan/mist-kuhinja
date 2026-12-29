// Bosch GLM laserski daljinomer preko Bluetooth-a (GLM 50 C, 100 C, 120 C i drugi sa Bluetooth LE, „Bosch MT protokol“).
// Posle povezivanja svako merenje na laseru (taster) stiže u aplikaciju i upisuje se u polje mere koje je izabrano.
const SERVIS = "02a6c0d0-0451-4000-b000-fb3210111989";
const KARAKT = "02a6c0d1-0451-4000-b000-fb3210111989";
const SINHRO = new Uint8Array([0xC0, 0x55, 0x02, 0x01, 0x00, 0x1A]);      // uključi slanje merenja (sync mode)
import { triMere, triOtvoreno, brojMerenja, samoUzima } from "./trimere.js";
import { zvuk } from "./zvuk.js";
let uredjaj = null, kar = null, slusalac = null;

export const laserPodrzan = () => !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
export const laserPovezan = () => !!(uredjaj && uredjaj.gatt && uredjaj.gatt.connected);
export function naMeru(fn) { const pre = slusalac; slusalac = fn; return pre; }   // vraća prethodnog (merenje preko ekrana ga posle vrati)
// zidovi, visine i uglovi: uvek 3 mere, pa izbor; stvari na zidu (prozor, utičnica, voda…): broj merenja i automatsko preuzimanje bira čovek za svaku vrstu mere, slusalac.vrsta (28.12.). slusalac.spreman kaže da li je neko polje izabrano za meru
const primi = mm => { const f = slusalac; if (!f) return; if (f.spreman && !f.spreman()) { zvuk("ne"); f(mm); } else { const vr = f.vrsta ? f.vrsta() : "zid", broj = brojMerenja(vr), sam = samoUzima(vr); if (broj === 1 && sam && !triOtvoreno()) { zvuk("upisano"); f(mm); } else triMere(mm, v => { if (slusalac) slusalac(v); }, false, { broj, sam }); } };
export const primiMeru = mm => { if (mm > 0) primi(Math.round(mm)); };        // mera iz SketchUp dodatka „Bosch GLM Bridge“

// paket merenja: C0 55 10 06 ... rezultat (float32, metri, little endian) od bajta 7
function obradi(dv) {
    if (dv.byteLength < 11 || dv.getUint8(0) !== 0xC0 || dv.getUint8(1) !== 0x55 || dv.getUint8(2) !== 0x10 || dv.getUint8(3) !== 0x06) return;   // samo paket merenja, isto kao Bosch GLM Bridge
    const m = dv.getFloat32(7, true);
    if (isFinite(m) && m >= 0.05 && m <= 50) primi(Math.round(m * 1000));   // mm
}
export async function poveziLaser(status = () => {}) {
    if (!laserPodrzan()) throw new Error("ovaj pregledač nema Bluetooth (koristite Chrome na Androidu)");
    status("Izaberite laser sa liste…");
    uredjaj = await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: "Bosch" }, { namePrefix: "GLM" }, { services: [SERVIS] }], optionalServices: [SERVIS] });
    return ukljuci(status);
}
async function ukljuci(status) {
    const u = uredjaj;
    if (!u.mistPrati) { u.mistPrati = true; u.addEventListener("gattserverdisconnected", () => { status("📡 Laser se isključio – uključite ga, veza se sama vraća."); vratiVezu(u, status); }); }
    status("Povezujem " + (u.name || "laser") + "…");
    await slusaj();
    try { localStorage.setItem("mist_laser", "da"); } catch (e) { /* bez pamćenja */ }
    status("📡 " + (u.name || "Laser") + " povezan – izmerite (taster na laseru)");
    return u.name || "laser";
}
// laser koji je na ovom uređaju već jednom izabran: poveži ga bez pitanja ako pregledač to dozvoljava, inače sam otvori spisak uređaja; null = nikad nije korišćen
export async function poznatLaser(status = () => {}) {
    if (laserPovezan()) return uredjaj.name || "laser";
    if (!laserPodrzan() || localStorage.getItem("mist_laser") !== "da") return null;
    if (uredjaj) try { return await ukljuci(status); } catch (e) { /* ugašen: dalje na spisak */ }
    if (navigator.bluetooth.getDevices) for (const u of (await navigator.bluetooth.getDevices().catch(() => [])).filter(u => /bosch|glm/i.test(u.name || ""))) try { uredjaj = u; return await ukljuci(status); } catch (e) { uredjaj = null; }
    return poveziLaser(status);
}
const naPaket = e => obradi(e.target.value);                             // isti slusalac i posle ponovnog povezivanja: mera stize samo jednom
async function slusaj() {
    const server = await uredjaj.gatt.connect();
    kar = await (await server.getPrimaryService(SERVIS)).getCharacteristic(KARAKT);
    kar.addEventListener("characteristicvaluechanged", naPaket);
    await kar.startNotifications();
    try { await kar.writeValue(SINHRO); } catch (e) { /* neki modeli šalju i bez ovoga */ }
}
// laser se sam gasi posle nekog vremena: 15 minuta pokušava da vrati vezu sa istim uređajem
async function vratiVezu(u, status) {
    for (const kraj = Date.now() + 15 * 60000; Date.now() < kraj && u === uredjaj && !u.gatt.connected;) {
        await new Promise(r => setTimeout(r, 5000));
        if (u !== uredjaj || u.gatt.connected) return;
        try { await slusaj(); status("📡 Laser je ponovo povezan"); return; } catch (e) { /* još je ugašen */ }
    }
}
