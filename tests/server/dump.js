// Takes the app's built-in sample shop data and turns it into the rows the online database would hold.
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
(async () => { const b = await chromium.launch(), p = await b.newPage();
  await p.addInitScript(() => { localStorage.setItem('chanpara-prefs', JSON.stringify({ pin: '' })); localStorage.setItem('chanpara-local-only', '1'); });
  await p.goto('file://' + path.resolve(__dirname, '../../chanpara-suite.html')); await p.waitForTimeout(1200);
  const out = await p.evaluate(() => { const s = store.s, rows = [], files = [];
    for (const [coll, v] of Object.entries(s)) {
      if (Array.isArray(v)) v.forEach(x => x && x.id && rows.push({ coll, id: String(x.id), data: x, deleted: false }));
      else if (coll === 'settings' || coll === 'prefs') rows.push({ coll: 'settings', id: coll, data: v, deleted: false }); }
    return { rows, colls: [...new Set(rows.map(r => r.coll))] }; });
  // a staff photo and NID photo, so the photo copying is tested too
  const st = out.rows.find(r => r.coll === 'staff'); const px = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  out.files = [{ id: 'ph1', data: px, caption: '' }, { id: 'nid1', data: px, caption: '' }];
  if (st) { st.data.photo = 'ph1'; st.data.nidF = 'nid1'; }
  fs.writeFileSync(path.join(__dirname, 'sample.json'), JSON.stringify(out)); console.log(out.rows.length, 'rows:', out.colls.join(', ')); await b.close(); })();
