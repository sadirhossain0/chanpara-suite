// Films key animations at 1/10 speed into contact sheets to check by eye.
const { chromium } = require('playwright'); const path = require('path');
const APP = 'file://' + path.resolve(__dirname, '../chanpara-suite.html'), OUT = path.resolve(__dirname, 'out');
(async () => { const b = await chromium.launch();
  for (const [name, vp, mob] of [['phone', { width: 390, height: 844 }, true], ['pc', { width: 1280, height: 800 }, false]]) {
    const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob }); await ctx.addInitScript(() => { localStorage.setItem('chanpara-prefs', JSON.stringify({ pin: '' })); localStorage.setItem('chanpara-local-only', '1'); });
    const p = await ctx.newPage(); await p.goto(APP); await p.waitForTimeout(1200);
    const cdp = await ctx.newCDPSession(p); await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.1 });
    const film = async (tag, act) => { const shots = []; await act(); for (let i = 0; i < 8; i++) { await p.waitForTimeout(400); shots.push((await p.screenshot({ type: 'jpeg', quality: 60 })).toString('base64')); }
      const s = await b.newPage({ viewport: { width: vp.width * 4 / 2, height: vp.height } }); await s.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,1fr);background:#000">${shots.map(x => `<img src="data:image/jpeg;base64,${x}" style="width:100%">`).join('')}</body>`);
      await s.screenshot({ path: `${OUT}/film-${name}-${tag}.jpg`, fullPage: true, type: 'jpeg', quality: 70 }); await s.close(); };
    await film('screen', () => p.evaluate(() => location.hash = 'stock'));
    await film('window', () => p.click(mob ? '#setbtn2' : '#setbtn'));
    await film('close', () => p.keyboard.press('Escape'));
    await film('tick', () => p.evaluate(() => { done(); toast('Invoice TSM-1245 saved · stock updated'); }));
    await ctx.close(); }
  await b.close(); console.log('filmed'); })();
