/* ================= online database (Supabase): works offline, syncs when connected ================= */
const SYNC = (() => {
  const KEY = 'chanpara-online';
  let cfg = {}; try { cfg = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cfg = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };
  const st = { status: 'off', msg: '', busy: false, again: false, timer: null };
  const on = () => !!(cfg.url && cfg.key && cfg.session);
  const CANT = { counter: ['purchases', 'suppliers', 'staff', 'staffTx', 'att', 'closings', 'draws', 'mpay'] };
  const canWrite = c => { const r = cfg.role || 'counter'; return r === 'owner' || r === 'manager' ? true : r === 'workshop' ? ['orders', 'jobs'].includes(c) : !(CANT[r] || []).includes(c); };
  const num = v => typeof v === 'number' && isFinite(v), rnd = v => Math.round(v * 1000) / 1000;
  const stockDelta = r => { if (r.coll !== 'items' || r.deleted) return 0; const b = (cfg.sbase || {})[r.id], v = r.data.stock; return num(b) && num(v) ? rnd(v - b) : 0; };
  const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((a, key) => (a[key] = x[key], a), {}) : x); // same text whatever order the database keeps the fields in
  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36) + '.' + s.length.toString(36); };
  async function http(path, { method = 'GET', body, headers = {}, auth = true, retried = false, wait = 20000 } = {}) {
    if (auth && cfg.session && Date.now() / 1000 > (cfg.session.expires_at || 0) - 60) await refresh();
    const h = { apikey: cfg.key, 'Content-Type': 'application/json', ...headers };
    if (auth && cfg.session) h.Authorization = 'Bearer ' + cfg.session.access_token;
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), wait); // a weak signal should not freeze the counter
    let r; try { r = await fetch(cfg.url + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), signal: ac.signal }); } catch (e) { throw new Error(e.name === 'AbortError' ? 'network timeout' : e.message); } finally { clearTimeout(tm); }
    if (r.status === 401 && auth && cfg.session && !retried) { await refresh(); return http(path, { method, body, headers, auth, retried: true, wait }); }
    const txt = await r.text(); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
    if (!r.ok) { const err = new Error((data && (data.error_description || data.msg || data.message || data.error)) || ('HTTP ' + r.status)); err.status = r.status; throw err; }
    return data;
  }
  function setSession(d) { cfg.session = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600), user: { id: d.user.id, email: d.user.email } }; save(); }
  async function refresh() {
    try { setSession(await http('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: cfg.session.refresh_token }, auth: false })); }
    catch (e) { if (e.status === 400 || e.status === 401) { cfg.session = null; save(); setStatus('error', t('Please sign in again')); } throw e; }
  }
  /* records: every collection is a list of objects with an id */
  const settingsRecs = () => [{ id: 'photos', ...PHOTOS }, { id: 'prefs', ...PREFS }];
  function localMap() { const m = {}; store.COLLS.forEach(c => { m[c] = {}; (c === 'settings' ? settingsRecs() : (store.s[c] || [])).forEach(r => { if (r && r.id) m[c][r.id] = r; }); }); return m; }
  function dirty() {
    const m = localMap(), syn = cfg.synced || {}, rows = [];
    for (const c of store.COLLS) { if (!canWrite(c)) continue; const sc = syn[c] || {};
      for (const id in m[c]) { const h = hash(canon(m[c][id])); if (sc[id] !== h) rows.push({ coll: c, id, data: m[c][id], deleted: false, _h: h }); }
      for (const id in sc) if (!m[c][id] && sc[id] !== 'x') rows.push({ coll: c, id, data: {}, deleted: true, _h: 'x' }); }
    return rows;
  }
  function applyRemote(r) {
    if (r.coll === 'settings') { if (r.id === 'photos' && !r.deleted) { const { id, ...ph } = r.data; PHOTOS = ph; try { localStorage.setItem('chanpara-suite-photos', JSON.stringify(PHOTOS)); } catch (e) {} }
      if (r.id === 'prefs' && !r.deleted) { const { id, ...pr } = r.data; PREFS = { ...PREFS, ...pr }; try { localStorage.setItem(PREFS_KEY, JSON.stringify(PREFS)); } catch (e) {} } return; }
    const arr = store.s[r.coll] || (store.s[r.coll] = []), i = arr.findIndex(x => x.id === r.id);
    if (r.deleted) { if (i >= 0) arr.splice(i, 1); } else if (i >= 0) arr[i] = r.data; else arr.push(r.data);
  }
  function fixCounters() {
    const s = store.s, mx = (list, re) => list.reduce((a, x) => Math.max(a, +(String(x.no || '').match(re) || [0, 0])[1]), 0);
    ['timber', 'furniture'].forEach(b => { s.seq[b] = Math.max(s.seq[b] || 0, mx(s.invoices.filter(i => i.biz === b), /-(\d+)/)); });
    s.quoteSeq = Math.max(s.quoteSeq || 0, mx(s.quotes, /-(\d+)/)); s.jobSeq = Math.max(s.jobSeq || 0, mx(s.jobs, /-(\d+)/)); s.orderSeq = Math.max(s.orderSeq || 0, mx(s.orders, /-(\d+)/)); s.purchaseSeq = Math.max(s.purchaseSeq || 0, mx(s.purchases, /-(\d+)/));
  }
  async function pull() {
    let changed = 0, since = cfg.lastPull ? new Date(Date.parse(cfg.lastPull) - 30000).toISOString() : null; // look back 30 s: a save that was still in flight on another phone is not missed
    for (;;) {
      const rows = await http('/rest/v1/records?select=coll,id,data,deleted,updated_at&order=updated_at.asc&limit=500' + (since ? '&updated_at=gt.' + encodeURIComponent(since) : ''));
      const m = localMap(), syn = cfg.synced || (cfg.synced = {});
      rows.forEach(r => {
        const sc = syn[r.coll] || (syn[r.coll] = {}), loc = m[r.coll] && m[r.coll][r.id];
        const rh = r.deleted ? 'x' : hash(canon(r.data));
        if (!cfg.lastPull || Date.parse(r.updated_at) > Date.parse(cfg.lastPull)) cfg.lastPull = r.updated_at;
        const isItem = r.coll === 'items' && !r.deleted, base = cfg.sbase || (cfg.sbase = {}), rs = isItem ? r.data.stock : null;
        if (sc[r.id] === rh) { if (isItem) base[r.id] = rs; return; } // already have exactly this
        const mine = loc && sc[r.id] !== hash(canon(loc)) && !(r.coll === 'settings' && sc[r.id] === undefined); // changed here and not sent yet: keep ours, it goes up next. A device that has never had the settings takes the online ones, so a new phone can't overwrite the owner's.
        if (!mine) { applyRemote(r); changed++; }
        else if (isItem && num(rs) && num(loc.stock) && num(base[r.id])) { loc.stock = rnd(rs + loc.stock - base[r.id]); changed++; } // their sales + ours, not one or the other
        if (isItem) base[r.id] = rs;
        sc[r.id] = rh;
      });
      save();
      if (rows.length < 500) break;
      since = rows[rows.length - 1].updated_at;
    }
    if (changed) { fixCounters(); store.save(true); }
    return changed;
  }
  async function push() {
    const rows = dirty(), syn = cfg.synced || (cfg.synced = {});
    for (let i = 0; i < rows.length; i += 150) {
      const chunk = rows.slice(i, i + 150);
      await http('/rest/v1/records', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: chunk.map(({ _h, ...r }) => r) });
      chunk.forEach(r => { if (!stockDelta(r)) (syn[r.coll] || (syn[r.coll] = {}))[r.id] = r._h; }); save();
    }
    const base = cfg.sbase || (cfg.sbase = {});
    for (const r of rows.filter(r => r.coll === 'items' && !r.deleted)) {
      const it = store.item(r.id); if (!it) continue;
      const d = stockDelta(r);
      if (d) { const v = await http('/rest/v1/rpc/add_stock', { method: 'POST', body: { p_id: r.id, p_delta: d } }); if (num(v)) { base[r.id] = +v; it.stock = +v; } }
      else if (num(it.stock)) base[r.id] = it.stock;
      (syn.items || (syn.items = {}))[r.id] = hash(canon(it)); save();
    }
    if (rows.some(stockDelta) || rows.some(r => r.coll === 'items')) store.save(true);
    if (rows.length) await bumpCounters();
    for (const id of (cfg.fileQueue || []).slice()) {
      const f = FILES.cache.get(id);
      if (f) await http('/rest/v1/files', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: [{ id, data: f.data, caption: f.caption || '' }] });
      cfg.fileQueue = (cfg.fileQueue || []).filter(x => x !== id); save();
    }
    return rows.length;
  }
  async function pullFiles() {
    const want = new Set();
    const add = id => { if (id && !String(id).startsWith('art:') && !FILES.cache.has(id)) want.add(id); };
    ['invoices', 'orders', 'quotes'].forEach(c => (store.s[c] || []).forEach(x => (x.designs || []).forEach(add)));
    (store.s.items || []).forEach(x => add(x.photo));
    const ids = [...want].slice(0, 40); if (!ids.length) return 0;
    const rows = await http('/rest/v1/files?select=id,data,caption&id=in.(' + ids.map(encodeURIComponent).join(',') + ')');
    rows.forEach(r => FILES.put({ id: r.id, data: r.data, caption: r.caption || '' }));
    return rows.length;
  }
  function setStatus(s, msg) { st.status = s; st.msg = msg || ''; if (typeof syncChip === 'function') syncChip(); }
  async function sync() {
    if (!on() || cfg.needsFirst) return; if (st.busy) { st.again = true; return; }
    st.busy = true; setStatus('syncing');
    try {
      const got = await pull(); await push(); const files = await pullFiles();
      cfg.lastOk = Date.now(); save(); setStatus('ok');
      if (got || files) softRender();
    } catch (e) { setStatus(navigator.onLine === false || /fetch|network|load failed/i.test(e.message) ? 'offline' : 'error', e.message); }
    finally { st.busy = false; if (st.again) { st.again = false; setTimeout(sync, 300); } }
  }
  let deb = null;
  function changed() { if (!on() || cfg.needsFirst) return; clearTimeout(deb); deb = setTimeout(sync, 1500); if (typeof syncChip === 'function') syncChip(); }
  function start() {
    if (!on()) { setStatus('off'); return; }
    if (cfg.needsFirst) { setStatus('ok'); return; }
    clearInterval(st.timer); st.timer = setInterval(sync, 20000);
    sync();
  }
  window.addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  /* sign in, first connection, team */
  async function login(url, key, email, password) {
    cfg = { url: url.trim().replace(/\/+$/, ''), key: key.trim() };
    setSession(await http('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email.trim(), password }, auth: false }));
    return signedIn(email.trim());
  }
  // one-time code by email or SMS: send it, then sign in with it. Only people the owner already added can get a code.
  async function otpSend(url, key, to) {
    cfg = { url: url.trim().replace(/\/+$/, ''), key: key.trim(), email: cfg.email };
    await http('/auth/v1/otp', { method: 'POST', body: { ...to, create_user: false }, auth: false });
  }
  async function otpLogin(url, key, to, token) {
    cfg = { url: url.trim().replace(/\/+$/, ''), key: key.trim() };
    setSession(await http('/auth/v1/verify', { method: 'POST', body: { type: to.phone ? 'sms' : 'email', ...to, token: String(token).trim() }, auth: false }));
    return signedIn(to.email || cfg.session.user.email || to.phone);
  }
  async function signedIn(email) {
    const prof = await http('/rest/v1/profiles?select=name,role&id=eq.' + cfg.session.user.id);
    if (!prof || !prof[0]) throw new Error(t('This login has no staff profile. Run the setup script first.'));
    cfg.role = prof[0].role; cfg.name = prof[0].name; cfg.email = String(email).trim(); cfg.synced = {}; cfg.sbase = {}; cfg.lastPull = null; cfg.fileQueue = []; save();
    const any = await http('/rest/v1/records?select=id&limit=1');
    if (any.length) { store.replaceAll(emptyState()); await pull(); fixCounters(); store.save(true); start(); return 'downloaded'; }
    if (!['owner', 'manager'].includes(cfg.role)) { logout(); throw new Error(t('The online database is empty. The owner has to connect first.')); }
    cfg.needsFirst = true; save();
    return 'empty';
  }
  async function firstUpload(mode) {
    if (mode === 'clean') store.replaceAll(cleanState());
    cfg.needsFirst = false; cfg.synced = {}; cfg.sbase = {}; cfg.fileQueue = mode === 'clean' ? [...FILES.cache.keys()].filter(id => store.s.items.some(i => i.photo === id)) : [...FILES.cache.keys()]; save();
    await push(); await bumpCounters();
    start();
  }
  async function bumpCounters() {
    const s = store.s, set = [['inv_timber', s.seq.timber], ['inv_furniture', s.seq.furniture], ['quote', s.quoteSeq]];
    for (const [k, n] of set) await http('/rest/v1/rpc/bump_counter', { method: 'POST', body: { p_key: k, p_at_least: Math.floor(+n || 0) } }).catch(() => {});
  }
  async function claim(key, min) { const n = await http('/rest/v1/rpc/claim_no', { method: 'POST', body: { p_key: key, p_min: Math.max(0, Math.floor(+min || 0)) }, wait: 6000 }); return +n; }
  function logout() { cfg = { url: cfg.url, key: cfg.key, email: cfg.email }; save(); clearInterval(st.timer); setStatus('off'); }
  const team = () => http('/rest/v1/profiles?select=id,name,email,role,staff_id&order=created_at.asc');
  const setRole = (id, role) => http('/rest/v1/profiles?id=eq.' + id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { role } });
  const queueFile = id => { if (!on()) return; cfg.fileQueue = [...new Set([...(cfg.fileQueue || []), id])]; save(); changed(); };
  const setupCode = () => btoa(unescape(encodeURIComponent(JSON.stringify({ u: cfg.url, k: cfg.key }))));
  const readCode = code => { try { const o = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); return o.u && o.k ? o : null; } catch (e) { return null; } };
  const fn = (name, body) => http('/functions/v1/' + name, { method: 'POST', body, wait: 150000 });
  return { http, fn, on, sync, start, changed, login, otpSend, otpLogin, firstUpload, claim, logout, team, setRole, queueFile, setupCode, readCode, st,
    role: () => on() ? (cfg.role || 'counter') : 'owner', who: () => on() ? (cfg.name || cfg.email || '') : '', email: () => cfg.email || '', url: () => cfg.url || '', key: () => cfg.key || '',
    tag: () => String.fromCharCode(65 + parseInt(hash(cfg.session ? cfg.session.user.id : 'x').split('.')[0], 36) % 26),
    needsFirst: () => on() && !!cfg.needsFirst,
    pending: () => on() && !cfg.needsFirst ? dirty().length + (cfg.fileQueue || []).length : 0, lastOk: () => cfg.lastOk || null };
})();
function emptyState() { return { v: 3, items: [], invoices: [], seq: { timber: 1000, furniture: 2000 }, moves: [], expenses: [], jobs: [], jobSeq: 300, orders: [], orderSeq: 500, deliveries: [], closings: [], suppliers: [], purchases: [], purchaseSeq: 100, staff: [], att: [], staffTx: [], quotes: [], quoteSeq: 300, custs: [], mistris: [], mpay: [], draws: [], counts: [], log: [] }; }
function cleanState() { const e = emptyState(); e.items = store.s.items.map(i => ({ ...i, stock: i.service ? null : 0 })); return e; } // keeps the product list and prices; stock starts at 0 for a real count
// online: the server hands out the next number. Connected but offline: this device's next number plus its own letter (TSM-1003-K), so it can never clash with a number another phone gets meanwhile
async function claimNo(key, localSeq, prefix) { if (!SYNC.on()) return undefined; try { return prefix + '-' + await SYNC.claim(key, localSeq); } catch (e) { return prefix + '-' + (Math.floor(+localSeq || 0) + 1) + '-' + SYNC.tag(); } }
function softRender() { // refresh after new data arrives, without disturbing someone who is typing
  const busy = !$('#ov').hidden || !$('#ov2').hidden || (document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
  if (busy || S.view === 'sell') chrome(); else render();
}
function syncChip() {
  const el = $('#syncchip'); if (!el) return;
  if (!SYNC.on()) { el.className = 'syncchip off'; el.innerHTML = `${ic('globe')}<span><b>${t('Only on this device')}</b><small>${t('Set up the online database')}</small></span>`; return; }
  const s = SYNC.st.status, p = SYNC.pending(), ago = SYNC.lastOk() ? Math.max(0, Math.round((Date.now() - SYNC.lastOk()) / 60000)) : null;
  const txt = s === 'syncing' ? t('Syncing…') : s === 'offline' ? t('Offline · {n} changes waiting', { n: p }) : s === 'error' ? t('Sync problem') : p ? t('{n} changes waiting', { n: p }) : ago === null ? t('Connected') : ago < 1 ? t('Synced just now') : t('Synced {n} min ago', { n: ago });
  el.className = 'syncchip ' + (s === 'error' ? 'err' : s === 'offline' ? 'warn' : 'ok');
  el.innerHTML = `${ic('globe')}<span><b>${txt}</b><small>${esc(SYNC.who())} · ${t(roleLabel(SYNC.role()))}</small></span>`;
  el.title = SYNC.st.msg || '';
}
const roleLabel = r => ({ owner: 'Owner', manager: 'Manager', counter: 'Counter staff', workshop: 'Workshop' }[r] || r);
setInterval(syncChip, 30000);
