// Screenshots for the README: docs/img/*.png (made-up sample data only).
const { chromium } = require('playwright'); const path = require('path');
const APP = 'file://' + path.resolve(__dirname, '../chanpara-suite.html'), OUT = path.resolve(__dirname, '../docs/img');
(async () => { const b = await chromium.launch();
  for (const [dev, vp, mob, views] of [['pc', { width: 1440, height: 900 }, false, ['home', 'invoices']], ['phone', { width: 390, height: 844 }, true, ['home', 'invoices', 'staff']]]) {
    const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, deviceScaleFactor: 2 });
    await ctx.addInitScript(() => { localStorage.setItem('chanpara-prefs', JSON.stringify({ pin: '' })); localStorage.setItem('chanpara-local-only', '1'); localStorage.setItem('chanpara-suite-ui', JSON.stringify({ theme: 'dark' })); });
    const p = await ctx.newPage(); await p.goto(APP); await p.waitForTimeout(900);
    for (const v of views) { await p.evaluate(v => location.hash = v, v); await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/${dev}-${v}.png` }); }
    await ctx.close(); }
  await b.close(); })();
