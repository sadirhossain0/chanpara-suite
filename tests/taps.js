// Phone: anything you can tap should be at least 36 px in both directions (44 px is the goal for main buttons).
const { chromium } = require('playwright'); const path = require('path');
const APP = 'file://' + path.resolve(__dirname, '../chanpara-suite.html');
const PAGES = ['home', 'sell', 'invoices', 'deliveries', 'jobs', 'stock', 'customers', 'logbook', 'catalogue', 'overview', 'reports', 'expenses', 'purchases', 'staff', 'mistri', 'activity', 'close'];
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { localStorage.setItem('chanpara-prefs', JSON.stringify({ pin: '' })); localStorage.setItem('chanpara-local-only', '1'); });
  const p = await ctx.newPage(); await p.goto(APP); await p.waitForTimeout(800); const small = {};
  for (const v of PAGES) { await p.evaluate(v => location.hash = v, v); await p.waitForTimeout(500);
    (await p.evaluate(() => [...document.querySelectorAll('button, a[href], input, select, [role=button]')].filter(e => e.offsetParent && !e.closest('.ghost')).map(e => { const r = e.getBoundingClientRect(); return [r.width, r.height, (e.className || e.tagName) + '|' + (e.dataset.act || e.getAttribute('aria-label') || e.textContent.trim().slice(0, 20))]; }).filter(([w, h]) => w && h && (w < 36 || h < 36)))).forEach(([w, h, k]) => { small[k] = small[k] || { w, h, pages: new Set() }; small[k].pages.add(v); }); }
  const list = Object.entries(small); list.forEach(([k, v]) => console.log(Math.round(v.w) + 'x' + Math.round(v.h), k, '·', [...v.pages].slice(0, 4).join(',')));
  console.log('SMALL TAP TARGETS', list.length); await b.close(); })();
