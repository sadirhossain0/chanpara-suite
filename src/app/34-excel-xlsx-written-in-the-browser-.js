/* ================= Excel (.xlsx) written in the browser: no library, opens in Excel, Google Sheets and LibreOffice ================= */
const XL = (() => {
  const enc = new TextEncoder();
  const CRC = (() => { const tb = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; tb[n] = c >>> 0; } return tb; })();
  const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  async function deflate(u) { if (typeof CompressionStream === 'undefined') return null; try { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { return null; } }
  async function zip(files) {
    const now = new Date(), dt = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate(), tm = (now.getHours() << 11) | (now.getMinutes() << 5);
    const parts = [], central = []; let off = 0;
    for (const f of files) {
      const name = enc.encode(f.name), raw = enc.encode(f.data), crc = crc32(raw), z = await deflate(raw), packed = z && z.length < raw.length, body = packed ? z : raw;
      const head = (len, sig) => { const v = new DataView(new ArrayBuffer(len)); v.setUint32(0, sig, true); return v; };
      const lh = head(30, 0x04034b50); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, packed ? 8 : 0, true); lh.setUint16(10, tm, true); lh.setUint16(12, dt, true); lh.setUint32(14, crc, true); lh.setUint32(18, body.length, true); lh.setUint32(22, raw.length, true); lh.setUint16(26, name.length, true);
      const ch = head(46, 0x02014b50); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, packed ? 8 : 0, true); ch.setUint16(12, tm, true); ch.setUint16(14, dt, true); ch.setUint32(16, crc, true); ch.setUint32(20, body.length, true); ch.setUint32(24, raw.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
      parts.push(lh.buffer, name, body); central.push(ch.buffer, name); off += 30 + name.length + body.length;
    }
    const size = central.reduce((a, b) => a + b.byteLength, 0), end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...central, end.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const x = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = n => { let s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  const serial = iso => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5 + 25569; };
  // kinds: s text · n money/whole (#,##0) · q quantity (0.00) · d date · h header · t title · b bold text · N bold money · Q bold quantity
  const ST = { s: 0, h: 1, d: 2, n: 3, q: 4, N: 5, t: 6, b: 7, Q: 8 };
  function cell(ref, v, k) {
    if (v === null || v === undefined || v === '') return '';
    if (k === 'd' && /^\d{4}-\d\d-\d\d$/.test(v)) return `<c r="${ref}" s="2"><v>${serial(v)}</v></c>`;
    if ('nqNQ'.includes(k) && typeof v === 'number') return isFinite(v) ? `<c r="${ref}" s="${ST[k]}"><v>${Math.round(v * 1000) / 1000}</v></c>` : '';
    return `<c r="${ref}" t="inlineStr" s="${ST[k] === undefined || k === 'd' ? 0 : ST[k]}"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  }
  function sheetXml(sh, first) {
    const out = [], nc = sh.cols.length; let r = 1;
    if (sh.raw) sh.raw.forEach(row => { out.push(`<row r="${r}">${row.map((c, i) => c ? cell(col(i) + r, c[0], c[1]) : '').join('')}</row>`); r++; });
    else {
      out.push(`<row r="1">${sh.cols.map((c, i) => cell(col(i) + 1, c.h, 'h')).join('')}</row>`); r = 2;
      sh.rows.forEach(row => { out.push(`<row r="${r}">${row.map((v, i) => cell(col(i) + r, v, sh.cols[i].k)).join('')}</row>`); r++; });
      if (sh.total && sh.rows.length) { // SUBTOTAL so the total follows the filter
        out.push(`<row r="${r}">${sh.cols.map((c, i) => {
          if (i === 0) return cell('A' + r, sh.total, 'b');
          if (!c.sum) return '';
          const v = sh.rows.reduce((a, row) => a + (typeof row[i] === 'number' ? row[i] : 0), 0), k = c.k === 'q' ? 'Q' : 'N';
          return `<c r="${col(i)}${r}" s="${ST[k]}"><f>SUBTOTAL(9,${col(i)}2:${col(i)}${r - 1})</f><v>${Math.round(v * 1000) / 1000}</v></c>`;
        }).join('')}</row>`);
      }
    }
    const view = sh.raw ? `<sheetView workbookViewId="0"${first ? ' tabSelected="1"' : ''}/>` : `<sheetView workbookViewId="0"${first ? ' tabSelected="1"' : ''}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView>`;
    const cols = (sh.cols || []).map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.w || 12}" customWidth="1"/>`).join('');
    const filter = sh.raw ? '' : `<autoFilter ref="A1:${col(nc - 1)}${Math.max(1, sh.rows.length + 1)}"/>`;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews>${view}</sheetViews><sheetFormatPr defaultRowHeight="16"/>${cols ? `<cols>${cols}</cols>` : ''}<sheetData>${out.join('')}</sheetData>${filter}</worksheet>`;
  }
  const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="d mmm yyyy"/><numFmt numFmtId="165" formatCode="#,##0.##"/></numFmts>
<fonts count="3"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="14"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1ECE2"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FF8C8C8C"/></bottom><diagonal/></border><border><left/><right/><top style="thin"><color rgb="FF8C8C8C"/></top><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="3" fontId="1" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="165" fontId="1" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  async function build(sheets) {
    const used = new Set(), names = sheets.map(sh => { let n = String(sh.name).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31).trim() || 'Sheet'; let m = n, i = 2; while (used.has(m.toLowerCase())) m = n.slice(0, 28) + ' ' + i++; used.add(m.toLowerCase()); return m; });
    const q = n => "'" + n.replace(/'/g, "''") + "'";
    const defs = sheets.map((sh, i) => sh.raw ? '' : `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${x(q(names[i]))}!$A$1:$${col(sh.cols.length - 1)}$${Math.max(1, sh.rows.length + 1)}</definedName>`).join('');
    const files = [
      { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
      { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
      { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${names.map((n, i) => `<sheet name="${x(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${defs ? `<definedNames>${defs}</definedNames>` : ''}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>` },
      { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
      { name: 'xl/styles.xml', data: STYLES },
      ...sheets.map((sh, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(sh, i === 0) }))];
    return zip(files);
  }
  return { build };
})();
