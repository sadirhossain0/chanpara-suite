/* ================= events ================= */
let tt0;
function toast(m) { const e = $('#toast'); e.innerHTML = `<i>${ic('check')}</i><span>${esc(m)}</span>`; e.hidden = false; clearTimeout(tt0); tt0 = setTimeout(() => e.hidden = true, 3000); }
function route() { const h = location.hash.slice(1); if (h === 'more') return; S.view = ALLNAV.some(n => n[0] === h) ? h : 'home'; S.billOpen = !!S.keepBill && S.view === 'sell'; S.keepBill = false; closeOv('#ov2'); closeOv(); render(); window.scrollTo(0, 0); }
window.addEventListener('hashchange', route);
window.addEventListener('scroll', () => $('#top').classList.toggle('scrolled', scrollY > 8), { passive: true });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!S.theme) chrome(); });
window.addEventListener('afterprint', () => delete document.body.dataset.print);
function printAs(kind) { document.body.dataset.print = kind; window.print(); }
function stepJob(id, to) {
  const j = store.updateJob(id, { status: to });
  render(); toast(t('{n} moved to “{s}”', { n: j.no, s: t(SAW_ST.find(s => s[0] === to)[1]) }));
  if (to === 'ready' && j.customer.phone) setTimeout(() => tellJob(j), 200);
}
function tellJob(j) { const w = WOOD[j.wood] || WOOD.none; waBn(j.customer.phone, `প্রিয় ${toBangla(j.customer.name)},\nআপনার ${w.bn} কাঠ (${toBn(j.logs)}টি গাছ, ${toBn(num(j.cft))} ঘনফুট) চেরাই শেষ, নিয়ে যাওয়ার জন্য প্রস্তুত। চেরাই মজুরি ${toBn(money(j.cft * j.rate))}।\n${BIZ.timber.bn}, মোবাঃ ${toBn(OWNER.mobile)}`); }
function billJob(j) {
  S.biz = 'timber'; saveUi(); const c = carts.timber = newCart(), w = WOOD[j.wood] || WOOD.none;
  Object.assign(c, { name: j.customer.name, phone: j.customer.phone || '', jobId: j.id, lines: [{ itemId: 't9', qty: j.cft, rate: j.rate, note: `${j.logs} logs of customer's own ${w.en} · ${j.no}`, noteBn: `ক্রেতার নিজের ${w.bn} কাঠ, ${toBn(j.logs)}টি গাছ · ${toBn(j.no)}` }] });
  location.hash === '#sell' ? render() : (location.hash = 'sell');
}
document.addEventListener('click', e => {
  const x = e.target;
  if (!x.closest('#gs')) $('#gres').hidden = true;
  const bz = x.closest('button[data-biz]'); if (bz) { S.biz = bz.dataset.biz; S.cat = 'All'; S.sf = 'all'; S.ps = ''; S.iq = ''; saveUi(); render(); return; }
  const dz = x.closest('figure[data-design]'); if (dz && !x.closest('[data-act]')) { lightbox(dz.dataset.design); return; }
  const op = x.closest('[data-open]'); if (op) { $('#gres').hidden = true; closeOv('#ov2'); openInvoice(op.dataset.open); return; }
  const gc = x.closest('[data-gocust]'); if (gc) { $('#gres').hidden = true; $('#gq').value = ''; S.iq = gc.dataset.gocust; S.istat = 'all'; location.hash = 'invoices'; if (S.view === 'invoices') render(); return; }
  const gi = x.closest('[data-goitem]'); if (gi) { $('#gres').hidden = true; $('#gq').value = ''; S.sf = 'all'; location.hash = 'stock'; setTimeout(() => receiveModal(gi.dataset.goitem), 60); return; }
  const ad = x.closest('[data-add]'); if (ad) { addItem(ad.dataset.add); return; }
  const filt = [['cat', 'cat'], ['istat', 'istat'], ['sf', 'sf'], ['cf', 'cf'], ['er', 'er'], ['ef', 'ef'], ['dv', 'dv'], ['df', 'df'], ['cs', 'cscope']];
  for (const [attr, key] of filt) { const el = x.closest(`[data-${attr}]`); if (el && !el.matches('[data-act]')) { S[key] = el.dataset[attr]; if (attr === 'istat') S.ilim = 50; if (attr === 'cat') { $$('[data-cat]').forEach(b => b.classList.toggle('on', b === el)); $('#pgrid').innerHTML = catalog(); } else render(); return; } }
  const rr = x.closest('[data-rr]'); if (rr) { S.rr = +rr.dataset.rr; render(); return; }
  const rs = x.closest('[data-rs]'); if (rs) { S.rscope = rs.dataset.rs; render(); return; }
  const il = x.closest('[data-ilang]'); if (il) { const inv = store.s.invoices.find(v => v.id === S.openId); if (inv) { inv.lang = il.dataset.ilang; store.save(); refreshDoc(); $$('[data-ilang]').forEach(b => b.classList.toggle('on', b === il)); } return; }
  const bl = x.closest('[data-blang]'); if (bl) { carts[S.biz].lang = bl.dataset.blang; renderBill(); return; }
  const ui = x.closest('[data-ui]'); if (ui) { S.ui = ui.dataset.ui; saveUi(); setupDigits(); render(); settingsModal(); return; }
  const cm = x.closest('[data-cm]'); if (cm) { $$('[data-cm]').forEach(b => b.classList.toggle('on', b === cm)); return; }
  const xc = x.closest('[data-xc]'); if (xc) { S.newExp.cat = xc.dataset.xc; $$('[data-xc]').forEach(b => b.classList.toggle('on', b === xc)); return; }
  const vst = x.closest('[data-vst]'); if (vst) { S.dvEdit.status = vst.dataset.vst; $$('[data-vst]').forEach(b => b.classList.toggle('on', b === vst)); return; }
  const sm = x.closest('[data-smode]'); if (sm) { S.sheet.mode = sm.dataset.smode; cftSheet(); return; }
  if (x.id === 'ov' || x.id === 'ov2') { closeOv('#' + x.id); return; }
  const a = x.closest('[data-act]'); if (!a) return;
  const c = carts[S.biz], i = +a.dataset.i, id = a.dataset.id;
  switch (a.dataset.act) {
    case 'theme': S.theme = isDark() ? 'light' : 'dark'; saveUi(); render(); if (!$('#ov').hidden && $('.sheet-more')) moreSheet(); break;
    case 'ui-lang': S.ui = S.ui === 'bn' ? 'en' : 'bn'; saveUi(); setupDigits(); render(); if (!$('#ov').hidden && $('.sheet-more')) moreSheet(); break;
    case 'more': e.preventDefault(); moreSheet(); break;
    case 'reset': store.reset(); carts.timber = newCart(); carts.furniture = newCart(); render(); toast(t('Sample data restored')); break;
    case 'settings': settingsModal(); break;
    case 'ask-toggle': S.askSend = !S.askSend; saveUi(); a.classList.toggle('on', S.askSend); a.setAttribute('aria-checked', S.askSend); break;
    case 'pick-photo': S.photoBiz = a.dataset.b; $('#photoin').click(); break;
    case 'rm-photo': delete PHOTOS[a.dataset.b]; try { localStorage.setItem('chanpara-suite-photos', JSON.stringify(PHOTOS)); } catch (er) {} settingsModal(); render(); break;
    case 'close': closeOv(a.closest('#ov2') ? '#ov2' : '#ov'); break;
    case 'print': printAs('doc'); break;
    case 'print-page': printAs('page'); break;
    case 'pay': { const got = store.pay(id, n0($('#pay-amt').value), $('#pay-m').value, ($('#pay-trx') || {}).value?.trim()); render(); openInvoice(id); if (got) done(); toast(got ? t('{a} recorded', { a: money(got) }) : t('Enter an amount above zero')); break; }
    case 'save-note': { const inv = store.s.invoices.find(v => v.id === id); inv.note = $('#inote').value.trim(); inv.noteBn = ''; inv.designPrint = $('#idp').checked; store.save(); refreshDoc(); toast(t('Saved')); break; }
    case 'send': sendModal(id); break;
    case 'send-wa': doSend('wa'); break; case 'send-sms': doSend('sms'); break; case 'send-pdf': doSend('pdf'); break; case 'send-share': doSend('share'); break;
    case 'add-design': S.designTarget = { to: a.dataset.to, id }; $('#designin').click(); break;
    case 'rm-design': c.designs = c.designs.filter(d => d !== id); renderBill(); break;
    case 'inc': { const it = c.lines[i].itemId && store.item(c.lines[i].itemId); if (it && c.lines[i].qty + 1 > availFor(it)) toast(t('Only {q} {u} in stock', { q: num(availFor(it)), u: unitT(it.unit) })); else c.lines[i].qty++; refreshSell(); break; }
    case 'dec': c.lines[i].qty--; if (c.lines[i].qty <= 0) c.lines.splice(i, 1); refreshSell(); break;
    case 'rm': c.lines.splice(i, 1); refreshSell(); break;
    case 'edit-cft': { const l = c.lines[i]; S.sheet = l.calc ? { ...l.calc, i } : { itemId: l.itemId, i, mode: 'direct', cft: l.qty, L: '', W: '', T: '', G: '', pcs: '' }; cftSheet(); break; }
    case 'sheet-ok': sheetOk(); break;
    case 'full': c.pays[0].auto = true; billTotals(true); break;
    case 'zero': c.pays = [{ m: c.pays[0].m, a: '0', auto: false }]; billTotals(true); break;
    case 'add-pay': { const used = c.pays.map(p => p.m); c.pays.push({ m: METHODS.find(m => !used.includes(m)) || 'Cash', a: '', auto: false }); billTotals(true); const ins = $$('[data-pa]'); ins[ins.length - 1].focus(); break; }
    case 'rm-pay': c.pays.splice(i, 1); if (!c.pays.length) c.pays = [{ m: 'Cash', a: '', auto: true }]; billTotals(true); break;
    case 'deliv-toggle': c.deliv = !c.deliv; if (c.deliv && !c.daddr) c.daddr = c.addr; renderBill(); break;
    case 'ws-toggle': c.workshop = !c.workshop; if (c.workshop && !c.designs.length) toast(t("Attach the customer's design for the carpenters")); renderBill(); break;
    case 'save': saveSale(); break;
    case 'preview': overlay(`<div class="drawer" role="dialog" aria-modal="true" aria-label="${t('Preview')}"><div class="dbar"><div><h3>${t('Preview')}</h3><small>${t('Not saved yet')}</small></div><div class="r"><button class="ibtn" data-act="close" aria-label="${t('Close')}">${ic('x')}</button></div></div><div class="dbody"><div>${invoiceDoc(cartInv(c), true, cartDelivery(c))}</div></div></div>`, 'drawer-ov'); break;
    case 'open-bill': S.billOpen = true; $('#bill').classList.add('open'); break;
    case 'close-bill': S.billOpen = false; $('#bill').classList.remove('open'); break;
    case 'receive': receiveModal(id); break;
    case 'rcv-ok': { const it = store.item(id), v = n0($('#rq').value); if (v > 0) { store.stockIn(it.id, v); closeOv(); render(); toast(t('{q} {u} of {x} added to stock', { q: num(v), u: unitT(it.unit), x: iName(it) })); } else toast(t('Enter how much arrived')); break; }
    case 'add-item': addItemModal(); break;
    case 'add-save': {
      const en = $('#a-en').value.trim(), rate = n0($('#a-rate').value);
      if (!en || !rate) { $('#a-err').textContent = t('Give the item a name and a rate.'); break; }
      const k = $('#a-kind').value, o = { biz: S.biz, en, bn: $('#a-bn').value.trim() || toBangla(en), cat: $('#a-cat').value, rate, stock: n0($('#a-stock').value), reorder: n0($('#a-re').value) };
      if (S.biz === 'timber') Object.assign(o, { unit: 'CFT', wood: k }); else Object.assign(o, { unit: 'pcs', kind: k, wood: $('#a-wood').value });
      store.addItem(o); closeOv(); render(); toast(t('{x} added', { x: en })); break;
    }
    case 'collect': collectModal(+a.dataset.k); break;
    case 'collect-ok': { const cu = CUST[+a.dataset.k], m = ($('[data-cm].on') || {}).dataset?.cm || 'Cash', got = store.payCustomer(S.biz, cu.name, n0($('#ca').value), m, ($('#ca-trx') || {}).value?.trim()); closeOv(); render(); if (got) done(); toast(got ? t('{a} received from {x}', { a: money(got), x: cName(cu) }) : t('Enter an amount above zero')); break; }
    case 'cust-inv': S.iq = CUST[+a.dataset.k].name; S.istat = 'all'; location.hash = 'invoices'; break;
    case 'remind': { const cu = CUST[+a.dataset.k]; waBn(cu.phone, `প্রিয় ${cu.nameBn || toBangla(cu.name)},\n${BIZ[S.biz].bn}-এ আপনার বাকি ${toBn(money(cu.due))}। সুবিধামতো সময়ে পরিশোধ করার অনুরোধ রইল।\nধন্যবাদ। মোবাঃ ${toBn(OWNER.mobile)}`); break; }
    case 'add-expense': expenseModal(); break;
    case 'exp-save': {
      const amt = n0($('#xa').value); if (!(amt > 0)) { $('#x-err').textContent = t('Enter the amount.'); break; }
      store.addExpense({ date: $('#xd').value || isoDay(), biz: $('#xb').value, cat: S.newExp.cat, amount: amt, method: $('#xm').value, note: $('#xn').value.trim() });
      closeOv(); render(); toast(t('Expense of {a} saved', { a: money(amt) })); break;
    }
    case 'del-exp': { const ex = store.s.expenses.find(x => x.id === id); store.removeExpense(id); if (ex) logIt('money', t('Expense deleted: {c} {a} on {d}', { c: t((EXC[ex.cat] || EXC.other)[0]), a: money(ex.amount), d: dateT(ex.date) })); render(); toast(t('Expense deleted')); break; }
    case 'job-new': jobModal(); break;
    case 'job-save': {
      const name = $('#jn').value.trim(), cft = n0($('#jcft').value); if (!name || !(cft > 0)) { $('#j-err').textContent = t('Enter the customer and the cubic feet.'); break; }
      const logList = S.jm.logs.filter(x => n0(x.g) > 0 && n0(x.l) > 0).map(x => ({ g: n0(x.g), l: n0(x.l) }));
      const j = store.addJob({ customer: { name, phone: $('#jp').value.trim() }, wood: $('#jw').value, logs: logList.length || 1, logList, cft, rate: n0($('#jr').value) || store.item('t9').rate, note: $('#jno').value.trim() });
      closeOv(); render(); toast(t('{n} saved', { n: j.no })); if (logList.length) setTimeout(() => sawSlip(j.id), 200); break;
    }
    case 'job-next': stepJob(id, a.dataset.to); break;
    case 'job-bill': billJob(store.s.jobs.find(j => j.id === id)); break;
    case 'job-tell': tellJob(store.s.jobs.find(j => j.id === id)); break;
    case 'wo-new': orderModal(); break;
    case 'wo-save': {
      const name = $('#on').value.trim(), title = $('#ot').value.trim(); if (!name || !title) { $('#o-err').textContent = t('Enter the customer and what to make.'); break; }
      const o = store.addOrder({ customer: { name, phone: $('#op').value.trim() }, title, note: $('#ono').value.trim(), due: $('#od').value || plus(isoDay(), 7), carpenter: $('#oc').value.trim(), designs: S.newOrder.designs, invoiceId: null });
      closeOv(); render(); toast(t('{n} saved', { n: o.no })); break;
    }
    case 'wo-next': { const o = store.updateOrder(id, { status: a.dataset.to }); render(); toast(t('{n} moved to “{s}”', { n: o.no, s: t(WS_ST.find(s => s[0] === a.dataset.to)[1]) })); if (a.dataset.to === 'ready' && o.customer.phone) setTimeout(() => waBn(o.customer.phone, `প্রিয় ${toBangla(o.customer.name)},\nআপনার অর্ডার (${toBn(o.no)}) তৈরি হয়ে গেছে। ডেলিভারির সময় জানাতে এই নম্বরে যোগাযোগ করুন।\n${BIZ.furniture.bn}, মোবাঃ ${toBn(OWNER.mobile)}`), 200); break; }
    case 'wo-tell': { const o = store.s.orders.find(v => v.id === id); waBn(o.customer.phone, `প্রিয় ${toBangla(o.customer.name)},\nআপনার অর্ডার (${toBn(o.no)}) তৈরি হয়ে গেছে।\n${BIZ.furniture.bn}, মোবাঃ ${toBn(OWNER.mobile)}`); break; }
    case 'wo-sheet': jobSheet(id); break;
    case 'dv-new': deliveryModal({ invoiceId: id }); break;
    case 'dv-edit': deliveryModal({ deliveryId: id }); break;
    case 'dv-next': { const d = store.s.deliveries.find(v => v.id === id), to = d.status === 'scheduled' ? 'out' : 'delivered'; store.updateDelivery(id, { status: to, [to + 'At']: nowTime() });
      const wasOpen = !$('#ov').hidden && S.openId === d.invoiceId; render(); if (wasOpen) openInvoice(d.invoiceId); toast(t(to === 'out' ? 'Marked as on the way' : 'Marked as delivered'));
      if (to === 'out' && d.phone) setTimeout(() => tellDelivery(d), 200); break; }
    case 'dv-tell': tellDelivery(store.s.deliveries.find(v => v.id === id)); break;
    case 'dv-save': {
      const ed = S.dvEdit, inv = store.s.invoices.find(v => v.id === ed.invoiceId), charge = n0($('#vc').value);
      const data = { date: $('#vd').value || isoDay(), slot: $('#vs').value, driver: $('#vr').value.trim(), address: $('#va').value.trim(), phone: $('#vp').value.trim(), note: $('#vn').value.trim(), charge };
      if (ed.id) store.updateDelivery(ed.id, { ...data, ...(ed.status ? { status: ed.status } : {}) }); else store.addDelivery({ invoiceId: inv.id, biz: inv.biz, ...data });
      if ((+inv.delivery || 0) !== charge) { inv.delivery = charge; store.save(); }
      const fromDrawer = S.openId === inv.id && !$('#ov2').hidden; closeOv(fromDrawer ? '#ov2' : '#ov'); render(); if (fromDrawer || (S.openId === inv.id && !$('#ov').hidden)) openInvoice(inv.id); toast(t('Delivery saved')); break;
    }
    case 'close-save': { const r = closeCalc(), k = S.closeCalc; if ($('#ccn').value.trim() === '') { toast(t('Count the cash and enter it first')); break; } store.saveClosing({ date: k.date, scope: k.scope, opening: n0($('#cop').value), cashIn: k.cashIn, cashOut: k.cashOut, expected: r.expected, counted: r.counted, note: $('#cno').value.trim(), at: nowTime(), by: SYNC.who() || '' }); if (r.counted !== r.expected) logIt('money', t('Day closed ({d}): cash {s} {a}', { d: dateT(k.date), s: t(r.counted < r.expected ? 'short by' : 'extra'), a: money(Math.abs(r.counted - r.expected)) })); render(); toast(t('Day close saved')); if (PREFS.sumAsk) summaryModal(k.date, k.scope, true); break; }
  }
});
function tellDelivery(d) { const inv = store.s.invoices.find(i => i.id === d.invoiceId); waBn(d.phone, d.status === 'out' ? `প্রিয় ${inv.customer.nameBn || toBangla(inv.customer.name)},\nআপনার মাল (মেমো ${toBn(inv.no)}) ডেলিভারির জন্য রওনা হয়েছে।${d.driver ? ' গাড়ি: ' + toBangla(d.driver) + '।' : ''}\n${BIZ[d.biz].bn}, মোবাঃ ${toBn(OWNER.mobile)}` : `প্রিয় ${inv.customer.nameBn || toBangla(inv.customer.name)},\nআপনার মাল (মেমো ${toBn(inv.no)}) ${fmtDate(d.date, 'bn')} ${DT[d.slot][0]}-এ ডেলিভারি দেওয়া হবে। সময় ঠিক আছে কিনা জানাবেন।\n${BIZ[d.biz].bn}, মোবাঃ ${toBn(OWNER.mobile)}`); }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#ov2').hidden || !$('#ov').hidden) closeTop(); $('#gres').hidden = true; }
  if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); searchOpen(); }
  if (e.key === 'Enter' && e.target.matches('tr[data-open]')) openInvoice(e.target.dataset.open);
  if (e.key === 'Enter' && e.target.dataset.s !== undefined && S.sheet) sheetOk();
  if (e.key === 'Enter' && e.target.id === 'rq') $('[data-act=rcv-ok]').click();
});
document.addEventListener('input', e => {
  const el = e.target, c = carts[S.biz];
  if (el.id === 'gq') return gsearch(el.value);
  if (el.id === 'iq') { S.iq = el.value; S.ilim = 50; $('#ilist').innerHTML = ilistHtml(); return; }
  if (el.id === 'ps') { S.ps = el.value; $('#pgrid').innerHTML = catalog(); return; }
  if (el.dataset.s !== undefined && S.sheet) { S.sheet[el.dataset.s] = el.value; const it = store.item(S.sheet.itemId), v = sheetCFT(S.sheet); $('#sv').textContent = num(v) + ' ' + unitT('CFT'); $('#sa').textContent = money(v * it.rate); return; }
  if (el.id === 'rq') { const it = store.item($('[data-act=rcv-ok]').dataset.id); $('#rqa').textContent = num(it.stock + n0(el.value)) + ' ' + unitT(it.unit); return; }
  if (el.dataset.lg !== undefined) { const [k, f] = el.dataset.lg.split('|'); S.jm.logs[+k][f] = el.value; jobLogsTotal(); return; }
  if (el.id === 'cop' || el.id === 'ccn') { closeCalc(); return; }
  if (el.dataset.rate !== undefined) { const l = c.lines[+el.dataset.rate]; l.rate = el.value; $(`[data-am="${el.dataset.rate}"]`).textContent = money(l.qty * n0(l.rate)); billTotals(false); return; }
  if (el.dataset.pa !== undefined) { const k = +el.dataset.pa, p = c.pays[k]; p.a = el.value; if (k === 0) p.auto = false; billTotals(false); return; }
  const bnmap = { bnn: ['nameBn', 'bnN'], bna: ['addrBn', 'bnA'], bnt: ['noteBn', 'bnT'] };
  if (bnmap[el.id]) { c[bnmap[el.id][0]] = el.value; c[bnmap[el.id][1]] = true; return; }
  const map = { bn: v => { c.name = v; c.bnN = false; }, bp: v => c.phone = v, ba: v => { c.addr = v; c.bnA = false; }, bd: v => c.discount = v, bc: v => c.carrying = v, bnote: v => { c.note = v; c.bnT = false; },
    dch: v => c.dcharge = v, ddr: v => c.ddriver = v, dad: v => c.daddr = v, wti: v => c.wtitle = v, wca: v => c.wcarp = v };
  if (map[el.id]) { map[el.id](el.value); if (['bd', 'bc', 'dch'].includes(el.id)) billTotals(false); if (['bn', 'ba', 'bnote'].includes(el.id)) bnRefresh(c); }
});
document.addEventListener('change', e => {
  const el = e.target, c = carts[S.biz];
  if (el.id === 'bn') { const x = store.customers(S.biz).find(p => p.name === el.value); if (x) { c.phone = x.phone; c.addr = x.addr; $('#bp').value = x.phone; $('#ba').value = x.addr; bnRefresh(c); } }
  if (el.dataset.pm !== undefined) { c.pays[+el.dataset.pm].m = el.value; billTotals(true); }
  if (el.id === 'ddt') c.ddate = el.value; if (el.id === 'dsl') c.dslot = el.value; if (el.id === 'wdu') c.wdue = el.value;
  if (el.id === 'bdp') { c.designPrint = el.checked; }
  if (el.id === 'askchk') { S.askSend = el.checked; saveUi(); }
  if (el.id === 'cdt') { S.cdate = el.value || isoDay(); render(); }
  if (el.id === 'jn') { const j = store.s.jobs.find(v => v.customer.name === el.value) || store.customers('timber').find(v => v.name === el.value); if (j) $('#jp').value = (j.customer || j).phone || ''; }
  if (el.id === 'on') { const x = store.customers('furniture').find(v => v.name === el.value); if (x) $('#op').value = x.phone || ''; }
});
document.addEventListener('focusout', e => { if (['bd', 'bc', 'dch'].includes(e.target.id) || e.target.dataset.pa !== undefined) setTimeout(() => { if (!$('#bsum')?.contains(document.activeElement)) billTotals(true); }, 0); });
store.onSave = () => SYNC.changed();
Promise.all([FILES.open().then(() => FILES.loadAll()), store.load()]).finally(() => { ensureColls(); seedDemo(); loginBoot(); staffBoot(); setupDigits(); route(); SYNC.start(); if (SYNC.needsFirst()) firstConnectModal(); });
