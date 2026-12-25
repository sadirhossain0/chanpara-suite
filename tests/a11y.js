// Accessibility: axe on every screen, PC and phone, dark and light. Lists each kind of problem once with where it happens.
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const APP = 'file://' + path.resolve(__dirname, '../chanpara-suite.html'), AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PAGES = ['home', 'sell', 'invoices', 'deliveries', 'jobs', 'stock', 'customers', 'logbook', 'catalogue', 'overview', 'reports', 'expenses', 'purchases', 'staff', 'mistri', 'activity', 'close'];
const only = process.argv[2] ? process.argv[2].split(',') : null;
(async () => { const b = await chromium.launch(), found = {};
  for (const theme of ['dark', 'light']) for (const [dev, vp, mob] of [['pc', { width: 1440, height: 900 }, false], ['phone', { width: 390, height: 844 }, true]]) {
    const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, reducedMotion: 'reduce' });
    await ctx.addInitScript(th => { localStorage.setItem('chanpara-prefs', JSON.stringify({ pin: '' })); localStorage.setItem('chanpara-local-only', '1'); localStorage.setItem('chanpara-suite-ui', JSON.stringify({ theme: th })); }, theme);
    const p = await ctx.newPage(); await p.goto(APP); await p.waitForTimeout(900); await p.addScriptTag({ content: AXE });
    const scan = async where => { const r = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'], rules: { region: { enabled: false } } })).violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 3).map(n => (n.target[0] + '').slice(0, 70) + (n.any[0] && n.any[0].data && n.any[0].data.contrastRatio ? ' ratio ' + n.any[0].data.contrastRatio + ' fg ' + n.any[0].data.fgColor + ' bg ' + n.any[0].data.bgColor : '')), count: v.nodes.length })));
      r.forEach(v => { const k = v.id; found[k] = found[k] || { impact: v.impact, help: v.help, where: [], ex: new Set(), count: 0 }; found[k].where.push(where); found[k].count += v.count; v.nodes.forEach(n => found[k].ex.size < 6 && found[k].ex.add(n)); }); };
    for (const v of (only || PAGES)) { await p.evaluate(v => location.hash = v, v); await p.waitForTimeout(800); await scan(`${theme} ${dev} ${v}`); }
    await p.click(mob ? '#setbtn2' : '#setbtn'); await p.waitForTimeout(300); await scan(`${theme} ${dev} settings`); await p.keyboard.press('Escape');
    await ctx.close(); }
  const keys = Object.keys(found);
  keys.sort((a, b) => ['critical', 'serious', 'moderate', 'minor'].indexOf(found[a].impact) - ['critical', 'serious', 'moderate', 'minor'].indexOf(found[b].impact));
  for (const k of keys) { const f = found[k]; console.log(`\n[${f.impact}] ${k}: ${f.help} — ${f.count} spots on ${f.where.length} screens (${[...new Set(f.where)].slice(0, 4).join('; ')}…)`); [...f.ex].forEach(e => console.log('   ' + e)); }
  console.log('\nPROBLEM KINDS', keys.length); await b.close(); process.exit(keys.length ? 1 : 0); })();
