// Pravi Excel (.xlsx) bez biblioteka i bez interneta. listovi: [{ ime, sirine: [broj znakova], redovi: [[…]] }]; prvi red je zaglavlje, brojevi ostaju brojevi.
const TAB = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = TAB[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
// zip bez sabijanja
function zip(fajlovi) {
    const enc = new TextEncoder(), delovi = [], kraj = []; let od = 0;
    for (const [ime, tekst] of fajlovi) {
        const n = enc.encode(ime), b = enc.encode(tekst), z = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), k = crc(b);
        z.setUint32(0, 0x04034b50, true); z.setUint16(4, 20, true); z.setUint16(6, 0x800, true); z.setUint16(12, 0x21, true); z.setUint32(14, k, true); z.setUint32(18, b.length, true); z.setUint32(22, b.length, true); z.setUint16(26, n.length, true);
        c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint16(14, 0x21, true); c.setUint32(16, k, true); c.setUint32(20, b.length, true); c.setUint32(24, b.length, true); c.setUint16(28, n.length, true); c.setUint32(42, od, true);
        delovi.push(new Uint8Array(z.buffer), n, b); kraj.push(new Uint8Array(c.buffer), n); od += 30 + n.length + b.length;
    }
    const vel = kraj.reduce((a, x) => a + x.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, fajlovi.length, true); e.setUint16(10, fajlovi.length, true); e.setUint32(12, vel, true); e.setUint32(16, od, true);
    return new Blob([...delovi, ...kraj, new Uint8Array(e.buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
const esc = t => String(t ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const kolona = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : "") + String.fromCharCode(65 + i % 26);
export function xlsx(listovi) {
    const G = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = "http://schemas.openxmlformats.org/", MAIN = `xmlns="${NS}spreadsheetml/2006/main"`, REL = `${NS}officeDocument/2006/relationships`, TIP = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
    const list = l => `${G}<worksheet ${MAIN}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${l.sirine.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>`
        + l.redovi.map((r, i) => `<row r="${i + 1}">${r.map((v, j) => { const a = `r="${kolona(j)}${i + 1}"${i ? "" : ' s="1"'}`; return v == null || v === "" ? "" : typeof v === "number" && isFinite(v) ? `<c ${a}><v>${v}</v></c>` : `<c ${a} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`; }).join("")}</row>`).join("") + "</sheetData></worksheet>";
    return zip([
        ["[Content_Types].xml", `${G}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TIP}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${TIP}styles+xml"/>${listovi.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${TIP}worksheet+xml"/>`).join("")}</Types>`],
        ["_rels/.rels", `${G}<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
        ["xl/workbook.xml", `${G}<workbook ${MAIN} xmlns:r="${REL}"><sheets>${listovi.map((l, i) => `<sheet name="${esc(l.ime)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
        ["xl/_rels/workbook.xml.rels", `${G}<Relationships xmlns="${NS}package/2006/relationships">${listovi.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${listovi.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
        ["xl/styles.xml", `${G}<styleSheet ${MAIN}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
        ...listovi.map((l, i) => [`xl/worksheets/sheet${i + 1}.xml`, list(l)])]);
}
