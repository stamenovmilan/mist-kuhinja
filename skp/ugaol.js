// L ugaoni element (korisnik 25.12.): ugaoni korpus i prvi korpus na susednom zidu spojeni u jedan, sa dvoja vrata.
// Ka jednom zidu idu puna leđa 18 mm, ka drugom lesonit; podnica, plafon i polica su iz jednog komada i usecaju se napred;
// jedan front ide do dubine useka, drugi je kraći za debljinu prvog. Mere su u cm; x ide duž zida ugaonog korpusa, y od tog zida ka napred.
const D = 1.8, r2 = v => Math.round(v * 100) / 100, bl = (a, b) => Math.abs(a - b) < 0.5;
// par korpusa u uglu: O = zid ugaonog korpusa, N = susedni zid; red: "d" donji, "g" viseći. razlog = zašto ne može da se spoji
export function parUgla(u, red, o = {}) {
    const O = u.drugi ? u.s : u.z, N = u.drugi ? u.z : u.s, desno = O === u.z, L = z => (red === "d" ? z.donjiRed : z.gornjiRed) || [], ug = L(O).find(e => e.ugao && (e.slepoDesno !== false) === desno);
    const lN = [...L(N)].filter(e => !e.boks).sort((a, b) => a.x - b.x), kr = N === u.s ? lN[0] : lN[lN.length - 1], q = { u, O, N, desno, ugao: ug, krak: kr, kljuc: `${red}:${u.z.kljuc}|${u.s.kljuc}` };
    if (!ug || !kr) return { ...q, razlog: "U tom uglu nema oba korpusa." };
    const T = red === "d" ? "DONJI" : "GORNJI";
    if (kr.deko || kr.prazno || kr.maska || kr.stub || kr.tip !== T || kr.kolona || kr.ugao || !kr.frontCount && !kr.ugaoLKrak || kr.masina || kr.hasSink || kr.rerna || kr.ploca || kr.zica || kr.drawerCount || kr.otvoren || kr.aspirator || kr.staklo || kr.iznadFrizidera || kr.iznadProzora || kr.vertFioka)
        return { ...q, razlog: "Prvi korpus do ugla na drugom zidu mora da bude običan korpus sa vratima." };
    if (ug.hasSink) return { ...q, razlog: "U uglu je sudopera, pa ne može L ugaoni." };
    if (ug.hvat || kr.hvat || ug.hvatG || kr.hvatG) return { ...q, razlog: "L ugaoni za sada radi sa ručicama i push sistemom, ne sa gola i gerovanim vratima." };
    if (ug.kos || kr.kos || !bl(ug.visina, kr.visina) || red === "g" && !bl(ug.zOd ?? 0, kr.zOd ?? 0)) return { ...q, razlog: "Oba korpusa moraju da budu iste visine." };
    const kraj = N === u.s ? kr.x + kr.sirina : N.duzina - kr.x, pocetakN = N === u.s ? kr.x : N.duzina - kr.x - kr.sirina;
    if (pocetakN > (red === "d" ? 75 : 45)) return { ...q, razlog: "Korpus na drugom zidu nije uz ugao." };
    if ([...(o.zubovi || []), ...(o.stubovi || []).filter(s => !s.vrsta)].some(p => (p.zid || "A") === N.kljuc && (N === u.s ? p.x < kraj : p.x + p.sirina > N.duzina - kraj))) return { ...q, razlog: "U tom uglu je stub ili zubić na drugom zidu, pa L ugaoni ne može." };
    return { ...q, kraj };
}
// delovi L korpusa: [{ naziv, vrsta: "korpus" | "hdf" | "front", box, strane, izrezi, kantUseka }], z od dna korpusa
export function deloviL(e, { fuga = 0.3, les = 0.3, manji = 0.2, policaUza = 0.1, policaKraca = 1 } = {}) {
    const { b: B, krak: aN } = e.ugaoL, W = e.sirina, H = e.visina, [nO, nN] = e.ugaoL.nap || [0, 0], y0 = les + nO, yF = y0 + e.dubina, xF = W - aN, Wk = W - les - nN, gornji = e.tip === "GORNJI", out = [];
    const dod = (naziv, vrsta, box, x = {}) => out.push({ naziv, vrsta, box, ...x });
    const elka = (naziv, x0, x1, y1, z, pov = 0, y = y0) => dod(naziv, "korpus", [x0, x1, y, y1, z, z + D], { izrezi: [{ x0, x1: xF + pov, dub: y1 - (yF - pov), napred: true, oko: "ugao" }], kantUseka: xF + pov - x0 + y1 - (yF - pov) });
    const zS = gornji ? 0 : D, st = gornji ? ["-z", "+z"] : [];
    elka(gornji ? "dno" : "podnica", gornji ? D : 0, Wk, gornji ? B - D : B, 0);
    dod("stranica", "korpus", [0, D, y0, yF, zS, H], { strane: ["+y", ...st] });
    dod("stranica (drugi zid)", "korpus", [xF, Wk, B - D, B, zS, H], { strane: ["-x", ...st] });
    elka("plafon", D, Wk, B - D, H - D);
    dod("leđa pune (18 mm)", "korpus", [D, Wk, y0, y0 + D, D, H - D], { strane: [] });
    dod("leđa", "hdf", [Wk, Wk + les, y0 + manji, B - manji, manji, H - manji]);
    const n = Number(e.shelfCount) || 0;
    for (let i = 0; i < n; i++) elka("polica", D + policaUza / 2, Wk - policaUza / 2, B - D - policaUza / 2, D + (H - 2 * D - n * D) / (n + 1) * (i + 1) + D * i, policaKraca, y0 + D);
    const [vA, vB] = vrataL(e, fuga, les);
    dod("vrata", "front", [fuga / 2, fuga / 2 + vA[0], yF, yF + D, fuga / 2, fuga / 2 + vA[1]], { front: "+y" });
    dod("vrata", "front", [xF - D, xF, B - fuga / 2 - vB[0], B - fuga / 2, fuga / 2, fuga / 2 + vB[1]], { front: "-x" });
    for (const d of out) {
        if (!e.ugaoL.desno) { const k = d.box; d.box = [W - k[1], W - k[0], ...k.slice(2)]; if (d.izrezi) d.izrezi = d.izrezi.map(q => ({ ...q, x0: W - q.x1, x1: W - q.x0 })); const z = s => s === "-x" ? "+x" : s === "+x" ? "-x" : s; if (d.strane) d.strane = d.strane.map(z); if (d.front) d.front = z(d.front); }
        d.box = d.box.map(r2); if (d.izrezi) d.izrezi = d.izrezi.map(q => ({ ...q, x0: r2(q.x0), x1: r2(q.x1), dub: r2(q.dub) })); if (d.kantUseka) d.kantUseka = r2(d.kantUseka);
    }
    return out;
}
// mere vrata [širina, visina]: prva idu do useka, druga su kraća za debljinu prvih
export function vrataL(e, fuga = 0.3, les = 0.3) { const { b: B, krak: aN, nap } = e.ugaoL, h = r2(e.visina - fuga); return [[r2(e.sirina - aN - fuga), h], [r2(B - (les + (nap ? nap[0] : 0) + e.dubina) - D - 1.5 * fuga), h]]; }
