// Animations and every screen: no errors, nothing sideways, animations finish cleanly, "reduce motion" is respected.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../chanpara-suite.html'), OUT = path.resolve(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const PAGES = ['home', 'sell', 'invoices', 'deliveries', 'jobs', 'stock', 'customers', 'logbook', 'catalogue', 'overview', 'reports', 'expenses', 'purchases', 'staff', 'mistri', 'activity', 'close'];
(async () => { const b = await chromium.launch(), errs = [];
  const mk = async (vp, mobile, reduced) => { const ctx = await b.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await ctx.addInitScript(() => { localStorage.setItem('chanpara-prefs', JSON.stringify({ pin: '' })); localStorage.setItem('chanpara-local-only', '1'); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push((mobile ? 'phone ' : 'pc ') + e.message)); await p.goto(APP); await p.waitForTimeout(900); return p; };
  for (const [name, vp, mobile] of [['pc', { width: 1440, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
    const p = await mk(vp, mobile, false); let wide = [];
    for (const v of PAGES) { await p.evaluate(v => location.hash = v, v); await p.waitForTimeout(450);
      const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) wide.push(v + ' +' + w + 'px'); }
    ok(!wide.length, `${name}: all ${PAGES.length} screens open with no sideways scrolling ${wide.join(', ')}`);
    await p.evaluate(() => location.hash = 'home'); await p.waitForTimeout(80);
    ok(await p.evaluate(() => $('#page').classList.contains('enter')), `${name}: changing screen plays the arrival animation`);
    const kpi = await p.evaluate(() => { const e = $('.hfig b, .kpi-v'); return e ? e.textContent : ''; }); await p.waitForTimeout(900);
    const kpiEnd = await p.evaluate(() => $('.hfig b, .kpi-v').textContent), kpiReal = await p.evaluate(() => { const st = store.stats(S.biz); return money(st.today); });
    await p.evaluate(() => location.hash = 'stock'); const seen = []; for (let i = 0; i < 12; i++) { seen.push(...await p.evaluate(() => [...document.querySelectorAll('.kpi-v')].map(e => e.textContent))); await p.waitForTimeout(50); }
    ok(!seen.some(x => /-\d|-0/.test(x)), `${name}: counting never shows a minus sign (${seen.length} readings)`);
    await p.evaluate(() => location.hash = 'home'); await p.waitForTimeout(1100);
    ok(kpiEnd === kpiReal, `${name}: figures count up and stop on the exact amount (${kpiEnd})`);
    ok(await p.evaluate(() => !$('#page').classList.contains('enter')), `${name}: animation class is cleaned up afterwards`);
    // a window: opens, closes, nothing left behind, focus goes back to the button that opened it
    await p.click(mobile ? '#setbtn2' : '#setbtn'); await p.waitForTimeout(350);
    ok(await p.isVisible('#ov .modal'), `${name}: Settings window opens`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(40);
    ok(await p.evaluate(() => $('#ov').hidden && document.querySelectorAll('.ov.ghost').length === 1), `${name}: closes at once, a copy plays the closing animation`);
    await p.waitForTimeout(400);
    ok(await p.evaluate(() => !document.querySelector('.ov.ghost')), `${name}: nothing is left behind after closing`);
    ok(await p.evaluate(m => document.activeElement && document.activeElement.id === (m ? 'setbtn2' : 'setbtn'), mobile), `${name}: focus goes back to the Settings button`);
    // rapid open/close does not get stuck
    for (let i = 0; i < 6; i++) { await p.click(mobile ? '#setbtn2' : '#setbtn'); await p.keyboard.press('Escape'); }
    await p.waitForTimeout(450);
    ok(await p.evaluate(() => $('#ov').hidden && !document.querySelector('.ov.ghost') && !document.body.classList.contains('noscroll')), `${name}: tapping open/close fast never leaves a stuck window or locked scrolling`);
    // a sale: the tick appears, then goes
    await p.evaluate(() => location.hash = 'sell'); await p.waitForTimeout(400);
    await p.click('[data-add=t2]'); await p.waitForTimeout(300);
    await p.fill('[data-s=L]', '10'); await p.fill('[data-s=W]', '9'); await p.fill('[data-s=T]', '2'); await p.fill('[data-s=pcs]', '4'); await p.click('[data-act=sheet-ok]'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.getElementById('billbar').classList.contains('bump') && !!document.querySelector('#bill .bl.flashrow')), `${name}: adding wood bumps the bill total and the new line glows`);
    if (mobile) { await p.click('#billbar'); await p.waitForTimeout(350); }
    await p.click('#bill [data-act=save]');
    await p.waitForTimeout(200);
    ok(await p.evaluate(() => !!document.querySelector('.done')), `${name}: the big tick appears for a finished sale`);
    await p.screenshot({ path: `${OUT}/${name}-done.png` });
    await p.waitForTimeout(1300);
    ok(await p.evaluate(() => !document.querySelector('.done')), `${name}: the tick goes away by itself`);
    await p.evaluate(() => { toast('One'); toast('Two'); }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => $('#toast').textContent.includes('Two') && document.querySelectorAll('.toast').length <= 2), `${name}: back-to-back messages replace each other cleanly`);
    await p.evaluate(() => location.hash = 'home'); await p.waitForTimeout(1000); await p.screenshot({ path: `${OUT}/${name}-home.png` });
  }
  // reduce motion: no sliding, zooming or counting, only fades
  const r = await mk({ width: 390, height: 844 }, true, true);
  await r.evaluate(() => location.hash = 'stock'); await r.waitForTimeout(60);
  const anims = await r.evaluate(() => [...document.querySelectorAll('#page *')].map(e => getComputedStyle(e).animationName).filter(n => n && n !== 'none'));
  ok(anims.length > 0 && anims.every(n => n === 'fadein'), 'reduce motion: screens only fade (' + [...new Set(anims)].join(',') + ')');
  await r.evaluate(() => location.hash = 'home'); await r.waitForTimeout(30);
  const v = await r.evaluate(() => $('.hfig b, .kpi-v').textContent), real = await r.evaluate(() => money(store.stats(S.biz).today));
  ok(v === real, 'reduce motion: figures show straight away, no counting');
  await r.click('#setbtn2'); await r.waitForTimeout(60);
  ok(await r.evaluate(() => getComputedStyle($('#ov .modal')).animationName === 'fadein'), 'reduce motion: windows fade instead of sliding');
  const press = await r.evaluate(() => { const s = document.createElement('style'); return [...document.styleSheets].some(ss => { try { return [...ss.cssRules].some(x => x.conditionText && x.conditionText.includes('reduce') && x.cssText.includes('scale: none')); } catch (e) { return false; } }); });
  ok(press, 'reduce motion: buttons do not shrink when pressed');
  console.log('ERRORS', errs.length ? errs.join('\n') : 'none'); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); await b.close(); process.exit(fails || errs.length ? 1 : 0);
})();
