// Bosch GLM laserski daljinomer preko Bluetooth-a (GLM 50 C, 100 C, 120 C i drugi sa Bluetooth LE, „Bosch MT protokol“).
// Posle povezivanja svako merenje na laseru (taster) stiže u aplikaciju i upisuje se u polje mere koje je izabrano.
const SERVIS = "02a6c0d0-0451-4000-b000-fb3210111989";
const KARAKT = "02a6c0d1-0451-4000-b000-fb3210111989";
const SINHRO = new Uint8Array([0xC0, 0x55, 0x02, 0x01, 0x00, 0x1A]);      // uključi slanje merenja (sync mode)
let uredjaj = null, kar = null, slusalac = null;

export const laserPodrzan = () => !!(navigator.bluetooth && navigator.bluetooth.requestDevice);
export const laserPovezan = () => !!(uredjaj && uredjaj.gatt && uredjaj.gatt.connected);
export function naMeru(fn) { slusalac = fn; }

// paket merenja: C0 55 10 06 ... rezultat (float32, metri, little endian) od bajta 7
function obradi(dv) {
    if (dv.byteLength < 11 || dv.getUint8(0) !== 0xC0 || dv.getUint8(1) !== 0x55) return;
    const m = dv.getFloat32(7, true);
    if (isFinite(m) && m > 0 && m < 300 && slusalac) slusalac(Math.round(m * 1000));   // mm
}
export async function poveziLaser(status = () => {}) {
    if (!laserPodrzan()) throw new Error("ovaj pregledač nema Bluetooth (koristite Chrome na Androidu)");
    status("Izaberite laser sa liste…");
    uredjaj = await navigator.bluetooth.requestDevice({ filters: [{ namePrefix: "Bosch" }, { namePrefix: "GLM" }, { services: [SERVIS] }], optionalServices: [SERVIS] });
    uredjaj.addEventListener("gattserverdisconnected", () => status("Laser nije povezan"));
    status("Povezujem " + (uredjaj.name || "laser") + "…");
    const server = await uredjaj.gatt.connect();
    kar = await (await server.getPrimaryService(SERVIS)).getCharacteristic(KARAKT);
    kar.addEventListener("characteristicvaluechanged", e => obradi(e.target.value));
    await kar.startNotifications();
    try { await kar.writeValue(SINHRO); } catch (e) { /* neki modeli šalju i bez ovoga */ }
    status("📡 " + (uredjaj.name || "Laser") + " povezan – izmerite (taster na laseru)");
    return uredjaj.name || "laser";
}
export function prekiniLaser() { try { uredjaj && uredjaj.gatt && uredjaj.gatt.disconnect(); } catch (e) { } uredjaj = null; kar = null; }
