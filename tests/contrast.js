const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../chanpara-suite.html'), AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PAGES = ['home', 'sell', 'invoices', 'deliveries', 'jobs', 'stock', 'customers', 'logbook', 'catalogue', 'overview', 'reports', 'expenses', 'purchases', 'staff', 'mistri', 'activity', 'close'];
(async () => { const b = await chromium.launch(), pairs = {};
  for (const theme of ['dark', 'light']) { const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(th => { localStorage.setItem('chanpara-prefs', JSON.stringify({ pin: '' })); localStorage.setItem('chanpara-local-only', '1'); localStorage.setItem('chanpara-suite-ui', JSON.stringify({ theme: th })); }, theme);
    const p = await ctx.newPage(); await p.goto(APP); await p.waitForTimeout(800); await p.addScriptTag({ content: AXE });
    for (const v of PAGES) { await p.evaluate(v => location.hash = v, v); await p.waitForTimeout(300);
      const r = await p.evaluate(async () => { const x = await axe.run(document, { runOnly: ['color-contrast'] }); return x.violations.flatMap(v => v.nodes.map(n => { const d = (n.any[0] || {}).data || {}; return [d.fgColor + ' on ' + d.bgColor + ' ' + d.contrastRatio, (n.target[0] + '').slice(0, 60)]; })); });
      r.forEach(([k, el]) => { const kk = theme + ' ' + k; pairs[kk] = pairs[kk] || { n: 0, ex: new Set() }; pairs[kk].n++; if (pairs[kk].ex.size < 3) pairs[kk].ex.add(el); }); }
    await ctx.close(); }
  Object.entries(pairs).sort((a, b) => b[1].n - a[1].n).slice(0, 30).forEach(([k, v]) => console.log(v.n, k, '|', [...v.ex].join(' ; ')));
  await b.close(); })();
