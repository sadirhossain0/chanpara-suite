/* ================= one search for everything: pages, actions, settings, customers, invoices, items… ================= */
const SR = { list: [], sel: 0 };
const norm = s => String(fromBn(String(s || ''))).toLowerCase();
function searchIndex() {
  const out = [], own = ownerRole(), ws = roleNow() === 'workshop', add = (g, icon, label, sub, kw, run) => out.push({ g, icon, label, sub: sub || '', kw: norm(label + ' ' + (sub || '') + ' ' + (kw || '')), run });
  const go = (h, then) => () => { if (location.hash === '#' + h) render(); else location.hash = h; if (then) setTimeout(then, 350); };
  const en = s => s; // English words stay searchable while the menus are in Bangla
  // pages
  [...NAV, ...(own ? OWNER_NAV : [])].filter(([k]) => ws ? roleNav().includes(k) : true).forEach(([k, i, l]) => add('Pages', i, t(navLabel(k)), isOwnerPage(k) ? t('Owner') : '', en(l) + ' ' + navLabel(k) + ' page', go(k)));
  if (!ws) {
    // actions
    const A = (icon, l, kw, run, sub) => add('Actions', icon, t(l), sub, en(l) + ' ' + kw, run);
    A('plus', 'New sale', 'bill invoice sell memo বিক্রি', go('sell'));
    A('file', 'Make a quote', 'quotation estimate price offer', () => { location.hash = 'sell'; toast(t('Add the items, then tap “Save as quote”')); });
    A('image', 'Scan paper memo', 'scan photo handwritten memo camera', () => scanStart('memo'));
    A('ruler', 'Scan notebook page', 'scan log notebook truck', () => scanStart('logs'));
    A('wallet', 'Collect a due', 'payment baki due collect', go('customers', () => { S.cf = 'due'; render(); }));
    A('recv', 'Receive stock', 'stock in add stock arrived', go('stock'));
    A('ruler', 'Count stock', 'stock count audit wastage', go('stock', () => needPin(countModal, t('Needed to change stock'))));
    A('plus', 'Add item', 'new product item', go('stock', () => addItemModal()));
    A('saw', 'New saw job', 'sawing customer logs', () => { S.biz = 'timber'; saveUi(); go('jobs', () => jobModal())(); });
    A('hammer', 'New workshop order', 'furniture order carpenter', () => { S.biz = 'furniture'; saveUi(); go('jobs', () => orderModal())(); });
    A('truck', 'Deliveries', 'delivery van truck driver', go('deliveries'));
    A('share', 'Price list', 'catalogue whatsapp rates', go('catalogue'));
    if (own) {
      A('receipt', 'Add expense', 'expense cost bill salary meal', go('expenses', () => expenseModal()));
      A('home', 'Money taken home', 'owner withdrawal drawings', go('expenses', () => drawModal()));
      A('register', 'Day close', 'cash count closing', go('close'));
      A('wa', 'Send summary', 'day summary whatsapp owner', go('close', () => summaryModal(isoDay(), 'both')));
      A('file', 'Monthly statement', 'profit loss statement month pdf', go('reports', () => stmtView()));
      A('download', 'Export to Excel', 'excel backup accountant xlsx', go('reports', () => exportModal()));
      A('layers', 'New purchase', 'purchase supplier buy', go('purchases', () => { const b = $('[data-act=pur-new]'); if (b) b.click(); }));
      A('users', 'Add supplier', 'supplier party', go('purchases', () => { const b = $('[data-act=sup-new]'); if (b) b.click(); }));
      A('users', 'Add staff', 'employee worker staff', go('staff', () => staffModal()));
      A('cal', 'Attendance by month', 'attendance absent present', () => { S.stv = 'month'; go('staff')(); });
      A('hammer', 'Add mistri', 'mistri contractor commission', go('mistri', () => mistriModal()));
      A('clock', 'Activity log', 'changes history audit who', go('activity'));
    }
    // settings
    const T = (icon, l, kw, sel, sub) => add('Settings', icon, t(l), sub || t('Settings'), en(l) + ' settings ' + kw, () => { settingsModal(); if (sel) setTimeout(() => { const el = $(sel); if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); } }, 80); });
    T('gear', 'Settings', 'options preferences', null, '');
    T('lang', 'Menu language', 'bangla english language বাংলা', '[data-ui]');
    T('eye', 'Text size', 'bigger font zoom', '[data-txt]');
    T('wa', 'Ask to send every new invoice', 'send prompt whatsapp', '[data-act=ask-toggle]');
    T('globe', 'Online database', 'supabase sync connect login staff team', '#olstat, #ol-url, .olbox');
    add('Settings', 'download', t('Software update'), updNewer() ? t('Version {v} is available', { v: UPD.latest.version }) : t('Chanpara {v}', { v: verName() }), 'software update upgrade new version app check install', () => updModal());
    add('Settings', isDark() ? 'sun' : 'moon', t(isDark() ? 'Light' : 'Dark'), t('Theme'), 'dark light theme night mode', () => { S.theme = isDark() ? 'light' : 'dark'; saveUi(); render(); });
    if (own) {
      T('lock', 'Change PIN', 'pin password lock admin', '[data-act=pin-change], [data-act=pin-on], [data-act=set-unlock]');
      T('lock', 'Admin PIN', 'lock unlock owner pin off on', '.lockrow');
      add('Settings', 'lock', t('Lock now'), t('Owner'), 'lock now owner close', () => { S.unlocked = false; render(); toast(t('Locked')); });
      T('wa', 'Day summary', 'summary whatsapp number', '#sumto2, [data-act=set-unlock]');
      T('share', 'Links on the invoice', 'facebook website link', '[data-link], [data-act=set-unlock]');
      T('image', 'Invoice pictures', 'shop photo picture logo', '[data-act=pick-photo], [data-act=set-unlock]');
      T('wallet', 'Credit limit', 'credit limit baki', '#credef, [data-act=set-unlock]');
      T('refresh', 'Sample data', 'reset sample demo', '[data-act=reset], [data-act=set-unlock]');
    }
  }
  return out;
}
function searchRecords(q) { // people and records, both businesses
  const one = q.length === 1, out = [], has = s => { const v = norm(s); return one ? v.split(/[\s,·.()\/-]+/).some(w => w.startsWith(q)) : v.includes(q); }, cap = (arr, n) => arr.slice(0, one ? Math.min(n, 3) : n);
  if (roleNow() === 'workshop') {
    cap(store.s.orders.filter(o => has(o.no + ' ' + o.title + ' ' + (o.customer || {}).name)), 6).forEach(o => out.push({ g: 'Work orders', icon: 'hammer', label: `${o.no} · ${o.title}`, sub: dateT(o.due), run: () => jobSheet(o.id) }));
    return out;
  }
  const custs = []; ['timber', 'furniture'].forEach(b => store.customers(b).filter(c => !isWalkIn(c.name) && has(c.name + ' ' + (c.nameBn || '') + ' ' + c.phone)).forEach(c => custs.push({ ...c, b })));
  cap(custs.sort((a, b) => b.due - a.due), 6).forEach(c => out.push({ g: 'Customers', icon: 'users', label: cName(c), sub: `${bizShort(c.b)} · ${c.due ? t('{a} due', { a: money(c.due) }) : t('no dues')}`, run: () => { S.biz = c.b; saveUi(); S.iq = c.name; S.istat = 'all'; location.hash === '#invoices' ? render() : (location.hash = 'invoices'); } }));
  cap(store.s.invoices.filter(i => has(i.no + ' ' + i.customer.name + ' ' + (i.customer.nameBn || '') + ' ' + i.customer.phone + ' ' + i.payments.map(p => p.trx || '').join(' '))).sort((a, b) => b.date.localeCompare(a.date)), 6)
    .forEach(i => out.push({ g: 'Invoices', icon: 'file', label: `${i.no} · ${isWalkIn(i.customer.name) ? t('Walk-in customer') : cName(i.customer)}`, sub: `${dateT(i.date)} · ${money(totals(i).total)}${i.cancelled ? ' · ' + t('Cancelled') : ''}`, run: () => openInvoice(i.id) }));
  cap(store.s.quotes.filter(x => has(x.no + ' ' + (x.customer || {}).name)), 3).forEach(x => out.push({ g: 'Quotes', icon: 'file', label: `${x.no} · ${esc((x.customer || {}).name || '')}`, sub: dateT(x.date), run: () => openQuote(x.id) }));
  cap(store.s.items.filter(i => has(i.en + ' ' + i.bn + ' ' + i.cat)), 6).forEach(i => out.push({ g: 'Items', icon: 'box', label: iName(i), sub: `${bizShort(i.biz)} · ${i.service ? t('Service') : num(i.stock) + ' ' + unitT(i.unit)} · ${money(i.rate)}`, run: () => { S.biz = i.biz; saveUi(); S.sf = 'all'; location.hash = 'stock'; if (!i.service && roleNow() !== 'workshop') setTimeout(() => receiveModal(i.id), 350); } }));
  cap(store.s.jobs.filter(j => has(j.no + ' ' + (j.customer || {}).name)), 3).forEach(j => out.push({ g: 'Saw jobs', icon: 'saw', label: `${j.no} · ${esc(cName(j.customer))}`, sub: `${num(j.cft)} ${unitT('CFT')}`, run: () => sawSlip(j.id) }));
  cap(store.s.orders.filter(o => has(o.no + ' ' + o.title + ' ' + (o.customer || {}).name)), 3).forEach(o => out.push({ g: 'Work orders', icon: 'hammer', label: `${o.no} · ${o.title}`, sub: dateT(o.due), run: () => jobSheet(o.id) }));
  const trucks = [...new Set((store.s.loads || []).map(l => l.truck).filter(Boolean))].filter(has);
  cap(trucks, 3).forEach(tr => out.push({ g: 'Log book', icon: 'truck', label: tr, sub: t('{n} loads', { n: store.s.loads.filter(l => l.truck === tr).length }), run: () => { S.lgq = tr; S.lgb = 'truck'; location.hash === '#logbook' ? render() : (location.hash = 'logbook'); } }));
  if (ownerRole()) {
    cap(store.s.suppliers.filter(x => has(x.name + ' ' + (x.phone || '') + ' ' + (x.supplies || ''))), 3).forEach(x => out.push({ g: 'Suppliers', icon: 'layers', label: x.name, sub: x.phone || '', run: () => { S.pt = 'sup'; location.hash === '#purchases' ? render() : (location.hash = 'purchases'); } }));
    cap(store.s.staff.filter(x => has(x.name + ' ' + (x.role || '') + ' ' + (x.phone || ''))), 3).forEach(x => out.push({ g: 'Staff', icon: 'users', label: x.name, sub: t(x.role || ''), run: () => { location.hash === '#staff' ? render() : (location.hash = 'staff'); } }));
    cap((store.s.mistris || []).filter(x => has(x.name + ' ' + (x.phone || ''))), 3).forEach(x => out.push({ g: 'Mistris', icon: 'hammer', label: x.name, sub: x.phone || '', run: () => { S.mopen = x.id; location.hash === '#mistri' ? render() : (location.hash = 'mistri'); } }));
  }
  return out;
}
const GROUP_ORDER = ['Actions', 'Pages', 'Settings', 'Customers', 'Invoices', 'Items', 'Quotes', 'Saw jobs', 'Work orders', 'Log book', 'Suppliers', 'Staff', 'Mistris'];
function searchRun(qRaw) {
  const q = norm(qRaw).trim(), words = q.split(/\s+/).filter(Boolean);
  let list;
  if (!q) list = searchIndex().filter(x => x.g === 'Actions').slice(0, 8);
  else {
    const score = x => { const l = norm(x.label); return l.startsWith(q) ? 0 : l.includes(q) ? 1 : 2; };
    const wordStart = (txt, w) => txt.split(/[\s,·.()\/-]+/).some(p => p.startsWith(w));
    const idx = searchIndex().filter(x => q.length === 1 ? wordStart(norm(x.label), q) || wordStart(x.kw, q) : words.every(w => x.kw.includes(w))).sort((a, b) => score(a) - score(b));
    const per = { Actions: 6, Pages: 4, Settings: 5 };
    const grouped = {}; idx.forEach(x => { (grouped[x.g] = grouped[x.g] || []); if (grouped[x.g].length < (per[x.g] || 5)) grouped[x.g].push(x); });
    list = [...Object.values(grouped).flat(), ...searchRecords(q)];
    list.sort((a, b) => GROUP_ORDER.indexOf(a.g) - GROUP_ORDER.indexOf(b.g));
  }
  SR.list = list; SR.sel = 0;
  const box = $('#srl'); if (!box) return;
  let last = '';
  box.innerHTML = list.map((x, k) => { const h = x.g !== last ? `<div class="sr-g">${t(q ? x.g : 'Quick actions')}</div>` : ''; last = x.g;
    return `${h}<button class="sr-i ${k === 0 ? 'sel' : ''}" data-sr="${k}">${ic(x.icon)}<span><b>${hl(x.label, q)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></button>`; }).join('')
    || `<p class="empty">${t('Nothing found for “{q}”', { q: esc(qRaw) })}</p>`;
}
const hl = (label, q) => { const s = esc(label); if (!q) return s; const i = norm(label).indexOf(q); return i < 0 || norm(label).length !== label.length ? s : esc(label.slice(0, i)) + '<mark>' + esc(label.slice(i, i + q.length)) + '</mark>' + esc(label.slice(i + q.length)); };
function searchOpen(prefill = '') {
  $('#gres') && ($('#gres').hidden = true);
  overlay(`<div class="modal palette" role="dialog" aria-modal="true" aria-label="${t('Search')}">
    <label class="sr-in">${ic('search')}<input id="srq" autocomplete="off" placeholder="${t('Search anything: customer, invoice, item, setting…')}" value="${esc(prefill)}"><kbd>Esc</kbd></label>
    <div class="sr-l" id="srl"></div>
    <div class="sr-f muted">${t('↑ ↓ to move · Enter to open')}</div></div>`, 'palette-ov', '#ov2');
  searchRun(prefill); setTimeout(() => { const i = $('#srq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 30);
}
function searchPick(k) { const x = SR.list[k]; if (!x) return; closeOv('#ov2'); closeOv(); x.run(); }
document.addEventListener('input', e => { if (e.target.id === 'srq') searchRun(e.target.value); });
document.addEventListener('keydown', e => {
  if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); searchOpen(); return; }
  if (e.target.id === 'gq' && e.key.length === 1) { e.preventDefault(); searchOpen(e.target.value + e.key); e.target.value = ''; e.target.blur(); return; }
  if (e.target.id !== 'srq') return;
  const n = SR.list.length; if (!n) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); SR.sel = (SR.sel + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; $$('.sr-i').forEach((b, i) => b.classList.toggle('sel', i === SR.sel)); const s = $('.sr-i.sel'); if (s) s.scrollIntoView({ block: 'nearest' }); }
  if (e.key === 'Enter') { e.preventDefault(); searchPick(SR.sel); }
}, true);
document.addEventListener('click', e => {
  const r = e.target.closest('[data-sr]'); if (r) { searchPick(+r.dataset.sr); return; }
  if (e.target.closest('#gs') || e.target.closest('[data-act=search]')) { e.preventDefault(); searchOpen(); }
}, true);
document.addEventListener('focusin', e => { if (e.target.id === 'gq') { e.target.blur(); searchOpen(); } });

/* side menu groups open and close, and remember it */
document.addEventListener('click', e => { const g = e.target.closest('[data-navtg]'); if (!g) return; const k = g.dataset.navtg, sub = g.nextElementSibling, open = sub.hidden; sub.hidden = !open; g.classList.toggle('open', open); g.setAttribute('aria-expanded', open); NAVG[k] = open; try { localStorage.setItem('chanpara-nav', JSON.stringify(NAVG)); } catch (er) {} });
