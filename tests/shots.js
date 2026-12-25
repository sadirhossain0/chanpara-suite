// Screenshots for a look by eye: home, sale, invoices and staff, phone and PC, dark and light; combined into two boards.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../chanpara-suite.html'), OUT = path.resolve(__dirname, 'out');
(async () => { const b = await chromium.launch(), shots = {};
  for (const theme of ['dark', 'light']) for (const [dev, vp, mob] of [['pc', { width: 1440, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, deviceScaleFactor: 2 });
    await ctx.addInitScript(th => { localStorage.setItem('chanpara-prefs', JSON.stringify({ pin: '' })); localStorage.setItem('chanpara-local-only', '1'); localStorage.setItem('chanpara-suite-ui', JSON.stringify({ theme: th })); }, theme);
    const p = await ctx.newPage(); await p.goto(APP); await p.waitForTimeout(800);
    for (const v of ['home', 'invoices', 'staff']) { await p.evaluate(v => location.hash = v, v); await p.waitForTimeout(1200); const f = `${OUT}/shot-${theme}-${dev}-${v}.png`; await p.screenshot({ path: f }); shots[`${theme}-${dev}-${v}`] = f; }
    await ctx.close(); }
  for (const theme of ['dark', 'light']) { const s = await b.newPage({ viewport: { width: 1960, height: 1000 } });
    fs.writeFileSync(OUT + '/board.html', `<body style="margin:0;background:#e9e9ec;padding:24px;font:600 20px sans-serif"><div style="display:flex;gap:24px;align-items:flex-start">${['home', 'invoices'].map(v => `<img src="file://${shots[theme + '-pc-' + v]}" style="width:820px;border-radius:8px">`).join('')}</div><div style="display:flex;gap:24px;margin-top:24px">${['home', 'invoices', 'staff'].map(v => `<img src="file://${shots[theme + '-phone-' + v]}" style="width:300px;border-radius:24px;border:6px solid #111">`).join('')}<img src="file://${shots[theme + '-pc-staff']}" style="width:740px;border-radius:8px;align-self:flex-start"></div></body>`);
    await s.goto('file://' + OUT + '/board.html'); await s.waitForTimeout(400); await s.screenshot({ path: `${OUT}/board-${theme}.png`, fullPage: true }); await s.close(); }
  await b.close(); console.log('boards done'); })();
