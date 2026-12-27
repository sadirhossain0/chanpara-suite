// Runs inside the real Linux app (CHANPARA_SELFTEST=this file). Each start is one phase, kept in localStorage:
//   1: the app works, files save, the online database is reachable, a record is saved
//   2: after a restart the record is still there; then an update is installed (the app reloads itself)
//   3: the updated version is the one showing
(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const R = {}, phase = +(localStorage.getItem('selftest-phase') || 1);
  try {
    for (let i = 0; i < 40 && !(window.store && store.mode && store.mode() === 'idb'); i++) await wait(150);
    R.phase = phase;
    R.address = location.protocol + '//' + location.host;
    R.bridge = !!window.ChanparaNative && window.ChanparaNative.platform;
    R.desktopMode = document.documentElement.classList.contains('in-desktop');
    R.storage = store.mode();
    R.updatedPage = !!document.querySelector('meta[name=selftest-updated]');
    R.screen = ($('#page') || {}).innerText ? $('#page').innerText.length > 100 : false;
    if (phase === 1) {
      R.build = await ChanparaNative.appBuild();
      R.saved = await ChanparaNative.saveFile('selftest receipt.txt', 'text/plain', btoa('hello from Chanpara'));
      try { const r = await fetch('http://127.0.0.1:54399/rest/v1/ping', { headers: { apikey: 'anon', Authorization: 'Bearer x' } }); R.online = r.ok && (await r.text()) === 'pong'; } catch (e) { R.online = 'failed: ' + e.message; }
      store.s.expenses.push({ id: 'selftest-exp', date: '2026-12-26', amount: 777, note: 'Selftest tea', biz: 'timber', cat: 'Tea' }); store.save(true); await store.flush();
      if (!R.updatedPage) localStorage.setItem('selftest-phase', '2');   // later starts (after the update) only check the basics
    } else if (phase === 2) {
      R.keptAfterRestart = store.s.expenses.some(e => e.id === 'selftest-exp');
      localStorage.setItem('selftest-phase', '3');
      const html = '<!doctype html>' + document.documentElement.outerHTML.replace('</head>', '<meta name="selftest-updated" content="1"></head>');
      ChanparaNative.selftestReport = JSON.stringify(R);
      sessionStorage.setItem('selftest-r2', JSON.stringify(R));
      const ok = await ChanparaNative.installUpdate(html.replace(/"build":20\b/, '"build":99'), 99);
      if (!ok) { R.update = 'refused'; } else return;   // the app reloads on the new version and phase 3 reports
    } else {
      R.updated = !!document.querySelector('meta[name=selftest-updated]');
      R.phase2 = JSON.parse(sessionStorage.getItem('selftest-r2') || 'null');
      localStorage.removeItem('selftest-phase');
    }
  } catch (e) { R.error = e.message; }
  await wait(400);
  window.webkit.messageHandlers.chanpara.postMessage({ cmd: 'selftestDone', args: [JSON.stringify(R)] });
})();
