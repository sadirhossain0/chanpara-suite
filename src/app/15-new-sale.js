/* ================= new sale ================= */
function payAmts(c, total) { const others = c.pays.slice(1).reduce((a, p) => a + n0(p.a), 0); return c.pays.map((p, i) => i === 0 && p.auto ? Math.max(0, total - others) : n0(p.a)); }
function syncBn(c) {
  const known = c.name ? store.customers(S.biz).find(x => x.name === c.name && x.nameBn) : null;
  if (!c.bnN) c.nameBn = known ? known.nameBn : toBangla(c.name);
  if (!c.bnA) c.addrBn = known && known.addr === c.addr && known.addrBn ? known.addrBn : toBangla(c.addr);
  if (!c.bnT) c.noteBn = toBangla(c.note);
}
const showBnl = c => c.lang === 'bn' && (hasLatin(c.name) || hasLatin(c.addr) || hasLatin(c.note));
function bnRefresh(c) {
  syncBn(c); const box = $('#bnl'); if (!box) return;
  box.hidden = !showBnl(c);
  [['#bnn', 'nameBn', c.name], ['#bna', 'addrBn', c.addr], ['#bnt', 'noteBn', c.note]].forEach(([sel, k, src]) => { const el = $(sel); if (!el) return; el.parentElement.hidden = !hasLatin(src); if (document.activeElement !== el) el.value = c[k]; });
}
function cartInv(c) {
  syncBn(c);
  const inv = { biz: S.biz, no: store.nextNo(S.biz), date: isoDay(), time: nowTime(), lang: c.lang, customer: { name: c.name, phone: c.phone, addr: c.addr, nameBn: c.nameBn, addrBn: c.addrBn }, note: c.note, noteBn: c.noteBn, designs: c.designs, designPrint: c.designPrint,
    discount: n0(c.discount), carrying: n0(c.carrying), delivery: c.deliv ? n0(c.dcharge) : 0,
    lines: c.lines.map(l => { const it = l.itemId && store.item(l.itemId); return it ? { itemId: l.itemId, en: it.en, bn: it.bn, unit: it.unit, qty: r2(l.qty), rate: n0(l.rate), cost: it.cost || 0, note: l.note || '', noteBn: l.noteBn || '' } : { itemId: null, custom: true, en: l.en, bn: l.bn, unit: l.unit, qty: r2(l.qty), rate: n0(l.rate), cost: n0(l.cost), note: l.note || '', noteBn: l.noteBn || '' }; }), payments: [] };
  const total = totals(inv).total, amts = payAmts(c, total); let left = total;
  inv.payments = c.pays.map((p, i) => { const a = Math.min(left, amts[i]); left -= a; return { method: p.m, amount: a, date: isoDay(), ...(p.trx && MOBILE_PAY.includes(p.m) ? { trx: p.trx.trim() } : {}) }; }).filter(p => p.amount > 0);
  inv.method = [...new Set(inv.payments.map(p => p.method))].join(' + ') || c.pays[0].m;
  if (c.edit) { const e = editMoney(c, total); Object.assign(inv, { no: e.no, date: c.edit.date, time: c.edit.time, payments: [...c.edit.payments.map(p => ({ ...p })), ...e.extra.map(p => ({ date: isoDay(), ...p }))] }); }
  return inv;
}
function editMoney(c, total) { // already paid, paid now, money to give back
  const paid = c.edit.paid, now = Math.max(0, Math.min(n0(c.erNow), total - paid)), back = Math.max(0, paid - total);
  return { no: c.edit.no, paid, now, back, due: Math.max(0, total - paid - now), extra: [...(now ? [{ method: c.erM, amount: now }] : []), ...(back ? [{ method: c.erM, amount: -back, refund: true }] : [])] };
}
const cartDelivery = c => c.deliv ? { date: c.ddate || plus(isoDay(), S.biz === 'furniture' ? 1 : 0), slot: c.dslot, address: c.daddr || c.addr, driver: c.ddriver, charge: n0(c.dcharge) } : null;
function pcard(it) {
  const av = availFor(it), out = !it.service && av <= 0, low = !it.service && av <= it.reorder, inBill = carts[S.biz].lines.filter(l => l.itemId === it.id).reduce((a, l) => a + l.qty, 0);
  const tag = it.service ? t('Service') : it.cat === 'Log' ? t('Round log') : t(it.cat);
  return `<button class="pcard" data-add="${it.id}" ${out ? 'disabled' : ''} aria-label="${t('Add')} ${esc(iName(it))}">
    <span class="pimg" style="background-image:url('${texOf(it)}')">${artOf(it)}<span class="ptag">${tag}</span>${inBill ? `<span class="pin">${t('{q} in bill', { q: num(inBill) + (it.unit === 'CFT' ? ' ' + unitT('CFT') : '') })}</span>` : ''}${out ? '' : `<span class="padd">${ic('plus')}</span>`}</span>
    <span class="pbody"><b>${esc(iName(it))}</b><small>${esc(iSub(it))}</small><span class="prow"><span class="price">${money(it.rate)}<em> / ${unitT(it.unit)}</em></span><span class="stk ${it.service ? 'svc' : out ? 'out' : low ? 'low' : ''}">${it.service ? t('Service') : out ? t('Out of stock') : num(av) + ' ' + unitT(it.unit)}</span></span></span></button>`;
}
function catalog() {
  const q = S.ps.trim().toLowerCase();
  const list = store.items(S.biz).filter(i => (S.cat === 'All' || i.cat === S.cat) && (!q || (i.en + ' ' + i.bn).toLowerCase().includes(q)));
  return list.map(pcard).join('') || `<p class="empty">${t('Nothing matches that search.')}</p>`;
}
PAGES.sell = function () {
  const items = store.items(S.biz), cats = ['All', ...new Set(items.map(i => i.cat))]; if (!cats.includes(S.cat)) S.cat = 'All';
  return `<div class="sell"><section><div class="cat-h"><div class="chips">${cats.map(c => `<button class="chip ${c === S.cat ? 'on' : ''}" data-cat="${c}">${t(c === 'Log' ? 'Logs' : c)}<em>${c === 'All' ? items.length : items.filter(i => i.cat === c).length}</em></button>`).join('')}</div>
      <label class="fs">${ic('search')}<input id="ps" type="search" placeholder="${t(S.biz === 'timber' ? 'Search wood, e.g. segun or মেহগনি' : 'Search, e.g. door or খাট')}" value="${esc(S.ps)}" aria-label="${t('Search items')}"></label><button class="btn" data-act="custom-item">${ic('edit')}${t('Custom item')}</button></div>
      <div class="pgrid" id="pgrid">${catalog()}</div></section>
    <aside class="bill ${S.billOpen ? 'open' : ''}" id="bill" aria-label="${t('Current bill')}"></aside></div>`;
};
function renderBill() {
  const c = carts[S.biz], el = $('#bill'); if (!el) return;
  syncBn(c);
  const lines = c.lines.map((l, i) => { const it = l.itemId ? store.item(l.itemId) : { en: l.en, bn: l.bn, unit: l.unit, service: true, custom: true, biz: S.biz, wood: 'none', cat: 'Custom' }, over = !it.service && l.qty > availFor(it);
    const ctl = it.unit === 'CFT' && !it.custom ? `<button class="cftb" data-act="edit-cft" data-i="${i}">${ic('ruler')}${num(l.qty)} ${unitT('CFT')}</button>`
      : `<span class="step"><button data-act="dec" data-i="${i}" aria-label="${t('One less')}">${ic('minus')}</button><span>${l.qty}</span><button data-act="inc" data-i="${i}" aria-label="${t('One more')}">${ic('plus')}</button></span>`;
    return `<div class="bl">${thumb(it)}<div class="nm">${esc(iName(it))}<small>${esc(iSub(it))}${l.note ? ' · ' + esc(l.note) : ''}</small></div><div class="am" data-am="${i}">${money(l.qty * n0(l.rate))}</div>
      <div class="ctl">${ctl}<span class="rate">× ৳<input data-rate="${i}" inputmode="decimal" value="${esc(l.rate)}" aria-label="${t('Rate')}"></span><button class="rm" data-act="rm" data-i="${i}" aria-label="${t('Remove')}">${ic('trash')}</button></div>
      ${over ? `<div class="warn">${t('Only {q} {u} in stock', { q: num(availFor(it)), u: unitT(it.unit) })}</div>` : ''}</div>`; }).join('');
  const drivers = [...new Set([...DRIVERS, ...store.s.deliveries.map(d => d.driver).filter(Boolean)])];
  el.innerHTML = `<div class="bill-h"><div><h2 class="h3">${t(c.edit ? 'Changing invoice' : 'Current bill')}</h2><small>${c.edit ? c.edit.no + ' · ' + dateT(c.edit.date) : store.nextNo(S.biz) + ' · ' + dateT(isoDay())}</small></div><div class="r"><div class="seg2" role="group" aria-label="${t('Invoice language')}"><button data-blang="bn" class="${c.lang === 'bn' ? 'on' : ''}">বাংলা</button><button data-blang="en" class="${c.lang === 'en' ? 'on' : ''}">English</button></div><button class="ibtn" data-act="close-bill" aria-label="${t('Close')}">${ic('x')}</button></div></div>
    ${c.edit ? `<div class="jobtag edit">${ic('pen')}<span>${t('Changing {n}. When you save, stock moves only by the difference.', { n: c.edit.no })}</span><button class="lnk" data-act="stop-edit">${t('Stop')}</button></div>` : ''}
    ${c.quoteId ? `<div class="jobtag">${ic('file')}${t('Changing quote {n}', { n: (store.s.quotes.find(q => q.id === c.quoteId) || {}).no || '' })}</div>` : ''}
    ${c.jobId ? `<div class="jobtag">${ic('saw')}${t('Billing saw job {n}', { n: (store.s.jobs.find(j => j.id === c.jobId) || {}).no || '' })}</div>` : ''}
    <div class="bcust"><label class="inp">${ic('users')}<input id="bn" list="clist" placeholder="${t('Customer name')}" value="${esc(c.name)}" autocomplete="off" aria-label="${t('Customer name')}"></label><label class="inp">${ic('phone')}<input id="bp" inputmode="tel" placeholder="${t('Mobile')}" value="${esc(c.phone)}" aria-label="${t('Mobile')}"></label><label class="inp wide">${ic('home')}<input id="ba" placeholder="${t('Address (optional)')}" value="${esc(c.addr)}" aria-label="${t('Address')}"></label>
      <div class="bnl" id="bnl" ${showBnl(c) ? '' : 'hidden'}><span>${ic('lang')}${t('How it prints in Bangla (fix it here)')}</span><label ${hasLatin(c.name) ? '' : 'hidden'}><input id="bnn" value="${esc(c.nameBn)}" placeholder="নাম" aria-label="${t('Customer name in Bangla')}"></label><label ${hasLatin(c.addr) ? '' : 'hidden'}><input id="bna" value="${esc(c.addrBn)}" placeholder="ঠিকানা" aria-label="${t('Address in Bangla')}"></label><label class="w" ${hasLatin(c.note) ? '' : 'hidden'}><textarea id="bnt" rows="2" placeholder="নোট" aria-label="${t('Note in Bangla')}">${esc(c.noteBn)}</textarea></label></div></div>
    <datalist id="clist">${store.customers(S.biz).map(x => `<option value="${esc(x.name)}">`).join('')}</datalist>
    <div class="blines">${lines || `<div class="bempty"><span class="ill">${S.biz === 'timber' ? ART.item('logs') : ART.item('chair')}</span><b>${t('Your bill is empty')}</b><span>${t(S.biz === 'timber' ? 'Tap a wood to add it here.' : 'Tap a product to add it here.')}</span></div>`}</div>
    <div class="bextra">
      <div class="addons"><button class="addon ${c.showNote || c.note ? 'on' : ''}" data-act="ao-note">${ic('note')}${t('Note')}</button><button class="addon ${c.designs.length ? 'on' : ''}" data-act="add-design" data-to="cart">${ic('image')}${t('Design')}${c.designs.length ? ' · ' + c.designs.length : ''}</button><button class="addon ${c.deliv ? 'on' : ''}" data-act="deliv-toggle" aria-pressed="${c.deliv}">${ic('truck')}${t('Delivery')}</button><button class="addon ${c.mistri ? 'on' : ''}" data-act="ao-mistri">${ic('hammer')}${t('Mistri')}${c.mistri && c.mistri.id ? ' · ' + esc(mistriName(c.mistri.id)) : ''}</button>${S.biz === 'furniture' && !c.edit ? `<button class="addon ${c.workshop ? 'on' : ''}" data-act="ws-toggle" aria-pressed="${c.workshop}">${ic('hammer')}${t('Make to order')}</button>` : ''}</div>
      ${c.showNote || c.note ? `<textarea id="bnote" rows="2" placeholder="${t('Note or special instructions (optional)')}" aria-label="${t('Note')}">${esc(c.note)}</textarea>` : ''}
      ${c.designs.length ? `<div class="dzrow">${c.designs.map(d => `<span class="dzw">${designThumb(d)}<button class="dzx" data-act="rm-design" data-id="${d}" aria-label="${t('Remove')}">×</button></span>`).join('')}</div><label class="chk"><input type="checkbox" id="bdp" ${c.designPrint ? 'checked' : ''}> ${t('Print design on invoice')}</label>` : ''}
      ${c.deliv ? `<div class="dpanel"><div class="g"><label>${t('Delivery charge')} ৳<input id="dch" inputmode="decimal" value="${esc(c.dcharge)}" placeholder="0"></label><label>${t('Date')}<input id="ddt" type="date" value="${c.ddate || plus(isoDay(), S.biz === 'furniture' ? 1 : 0)}"></label>
        <label>${t('Time')}<select id="dsl">${SLOTS.map(x => `<option value="${x}" ${c.dslot === x ? 'selected' : ''}>${t(x)}</option>`).join('')}</select></label><label>${t('Driver / vehicle')}<input id="ddr" list="drv" value="${esc(c.ddriver)}" placeholder="${t('e.g. Van: Jamal')}"></label>
        <label class="wide">${t('Deliver to')}<input id="dad" value="${esc(c.daddr || c.addr)}" placeholder="${t('Delivery address')}"></label></div><datalist id="drv">${drivers.map(d => `<option value="${esc(d)}">`).join('')}</datalist></div>` : ''}
      ${c.mistri ? mistriPanel(c) : ''}
      ${S.biz === 'furniture' && c.workshop ? `<div class="dpanel"><div class="g"><label class="wide">${t('What to make')}<input id="wti" value="${esc(c.wtitle)}" placeholder="${t('e.g. Carved khat as in the photo')}"></label><label>${t('Ready by')}<input id="wdu" type="date" value="${c.wdue || plus(isoDay(), 7)}"></label><label>${t('Carpenter')}<input id="wca" list="carp" value="${esc(c.wcarp)}" placeholder="${t('e.g. Kamal')}"></label></div><datalist id="carp">${[...new Set(store.s.orders.map(o => o.carpenter).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>` : ''}
    </div>
    <div class="bsum" id="bsum"></div><div id="credw"></div><p class="berr" id="berr"></p>
    <div class="bact"><button class="ibtn" data-act="preview" ${c.lines.length ? '' : 'disabled'} aria-label="${t('Preview')}" title="${t('Preview')}">${ic('eye')}</button>${c.edit ? '' : `<button class="btn" data-act="save-quote" ${c.lines.length ? '' : 'disabled'}>${ic('file')}${t('Save as quote')}</button>`}<button class="btn pri big" id="savebtn" data-act="save" ${c.lines.length ? '' : 'disabled'}></button></div>`;
  billTotals(true);
}
function billTotals(rebuild) {
  const c = carts[S.biz], inv = cartInv(c), tt = totals(inv), n = c.lines.length, amts = payAmts(c, tt.total), change = Math.max(0, amts.reduce((a, v) => a + v, 0) - tt.total);
  const box = $('#bsum');
  if (c.edit) return editTotals(c, inv, tt, box, rebuild);
  if (box && (rebuild || !box.contains(document.activeElement))) box.innerHTML = `
    <div class="srow"><span>${t('Subtotal')}</span><b class="num" id="t-sub">${money(tt.sub)}</b></div>
    <div class="srow"><span>${t('Discount')} ৳</span><input id="bd" inputmode="decimal" placeholder="0" value="${esc(c.discount)}" aria-label="${t('Discount')}"></div>
    <div class="srow"><span>${t(S.biz === 'timber' ? 'Labour / loading' : 'Fitting')} ৳</span><input id="bc" inputmode="decimal" placeholder="0" value="${esc(c.carrying)}" aria-label="${t('Labour / loading')}"></div>
    ${c.deliv ? `<div class="srow"><span>${t('Delivery charge')}</span><b id="t-dch">${money(inv.delivery)}</b></div>` : ''}
    <div class="stot"><span>${t('Total')}</span><b id="t-tot">${money(tt.total)}</b></div>
    <div class="srow"><span>${t('Payment received')}</span><span class="recv"><button data-act="full">${t('Full')}</button><button data-act="zero">${t('Nothing paid')}</button></span></div>
    <div class="pays">${c.pays.map((p, i) => `<div class="pay"><span class="mi" style="--m:${METH[p.m].c}">${ic(METH[p.m].ic)}</span><select data-pm="${i}" aria-label="${t('Method')}">${METHODS.map(m => `<option value="${m}" ${m === p.m ? 'selected' : ''}>${methT(m)}</option>`).join('')}</select><input data-pa="${i}" inputmode="decimal" placeholder="0" value="${amts[i] || ''}" aria-label="${t('Amount')}">${c.pays.length > 1 ? `<button class="rm" data-act="rm-pay" data-i="${i}" aria-label="${t('Remove')}">${ic('x')}</button>` : '<span></span>'}${MOBILE_PAY.includes(p.m) ? `<input class="trx" data-pt="${i}" placeholder="${t('{m} TrxID (optional)', { m: methT(p.m) })}" value="${esc(p.trx || '')}" aria-label="TrxID">` : ''}</div>`).join('')}
      ${c.pays.length < METHODS.length ? `<button class="lnk addpay" data-act="add-pay">${ic('plus')}${t('Split payment: add another method')}</button>` : ''}</div>
    <div class="srow dueline"><span>${t('Balance due (বাকি)')}</span><b id="t-due" class="${tt.due ? '' : 'zero'}">${money(tt.due)}</b></div>
    <div class="srow chg" id="t-chg" ${change ? '' : 'hidden'}><span>${t('Change to give back')}</span><b id="t-chgv">${money(change)}</b></div>`;
  else if (box) {
    $('#t-sub').textContent = money(tt.sub); $('#t-tot').textContent = money(tt.total); $('#t-due').textContent = money(tt.due); $('#t-due').className = tt.due ? '' : 'zero';
    if ($('#t-dch')) $('#t-dch').textContent = money(inv.delivery);
    $$('[data-pa]', box).forEach((el, i) => { if (el !== document.activeElement) el.value = amts[i] || ''; });
    $('#t-chg').hidden = !change; $('#t-chgv').textContent = money(change);
  }
  credWarn(c, tt);
  const sb = $('#savebtn'); if (sb) sb.innerHTML = `${ic('check')}${t('Save invoice')}${n ? ' · ' + money(tt.total) : ''}`;
  const bb = $('#billbar'); if (bb) bb.innerHTML = n ? `<span>${t('{n} items · View bill', { n })}</span><b>${money(tt.total)}</b>` : `<span>${t('Bill is empty')}</span><b>৳0</b>`;
}
function refreshSell() { if (S.view !== 'sell') return; $('#pgrid').innerHTML = catalog(); renderBill(); }
function addItem(id) {
  const it = store.item(id), c = carts[S.biz]; if ($('#berr')) $('#berr').textContent = '';
  if (it.unit === 'CFT') { S.sheet = { itemId: id, i: null, mode: it.cat === 'Log' ? 'log' : it.service ? 'direct' : 'sawn', L: '', W: '', T: '', G: '', pcs: '', cft: '' }; cftSheet(); return; }
  const l = c.lines.find(x => x.itemId === id);
  if (l) { if (l.qty + 1 > availFor(it)) return toast(t('Only {q} {u} in stock', { q: num(availFor(it)), u: unitT(it.unit) })); l.qty++; } else c.lines.push({ itemId: id, qty: 1, rate: it.rate, note: '' });
  toast(t('{x} added to the bill', { x: iName(it) })); refreshSell();
}
/* CFT measuring sheet */
const sheetCFT = s => s.mode === 'sawn' ? sawnCFT(n0(s.L), n0(s.W), n0(s.T), n0(s.pcs) || 1) : s.mode === 'log' ? logCFT(n0(s.G), n0(s.L), n0(s.pcs) || 1) : r2(n0(s.cft));
const sheetNote = s => { const p = n0(s.pcs) || 1; return s.mode === 'sawn' ? `${s.L}' × ${s.W}" × ${s.T}" × ${p} pcs` : s.mode === 'log' ? `Girth ${s.G}" × ${s.L}' × ${p} log${p > 1 ? 's' : ''}` : ''; };
function diagram(mode) {
  if (mode === 'sawn') return `<svg viewBox="0 0 330 120" aria-hidden="true"><path class="df" d="M40 70 L230 40 L290 58 L100 88Z"/><path class="df" d="M100 88 L290 58 L290 74 L100 104Z" style="opacity:.85"/><path class="df" d="M40 70 L100 88 L100 104 L40 86Z" style="opacity:.7"/>
    <path class="dg" d="M44 96 L96 112M104 116 L286 86" stroke-width="1.4" stroke-dasharray="3 3"/><text class="dt" x="180" y="112">${t('Length (ft)')}</text><text class="dt" x="14" y="118">${t('Width (in)')}</text><path class="dg" d="M298 58 L298 74" stroke-width="1.4"/><text class="dt" x="226" y="30">${t('Thickness (in)')}</text><path class="dg" d="M286 34 L296 56" stroke-width="1"/></svg>`;
  if (mode === 'log') return `<svg viewBox="0 0 330 120" aria-hidden="true"><path class="df" d="M70 30 H260 A22 40 0 0 1 260 110 H70Z"/><ellipse class="df" cx="70" cy="70" rx="22" ry="40" style="fill:var(--card)"/><ellipse class="dl" cx="70" cy="70" rx="13" ry="25" stroke-width="1"/><ellipse class="dl" cx="70" cy="70" rx="5" ry="10" stroke-width="1"/>
    <path class="dg" d="M70 22 H262" stroke-width="1.4" stroke-dasharray="3 3"/><text class="dt" x="140" y="16">${t('Length (ft)')}</text><path class="dg" d="M40 70 A30 48 0 0 1 100 70" stroke-width="2"/><text class="dt" x="6" y="22">${t('Girth / বেড় (in)')}</text></svg>`;
  return '';
}
function cftSheet() {
  const s = S.sheet, it = store.item(s.itemId), v = sheetCFT(s), f = (k, l) => `<label class="fld">${t(l)}<input data-s="${k}" inputmode="decimal" value="${esc(s[k])}"></label>`;
  const fields = s.mode === 'sawn' ? f('L', 'Length (feet)') + f('W', 'Width (inch)') + f('T', 'Thickness (inch)') + f('pcs', 'Pieces') : s.mode === 'log' ? f('G', 'Girth / বেড় (inch)') + f('L', 'Length (feet)') + f('pcs', 'Number of logs') : f('cft', 'Cubic feet (CFT)');
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Measure')} ${esc(iName(it))}">${mhead(thumb(it), esc(iName(it)), `${money(it.rate)} / ${unitT('CFT')} · ${it.service ? t('Service') : t('{q} {u} in stock', { q: num(it.stock), u: unitT('CFT') })}`)}
    <div class="mb"><div class="tabs3" role="group" aria-label="${t('How to measure')}">${[['sawn', 'Sawn plank'], ['log', 'Round log'], ['direct', 'Type CFT']].map(([k, l]) => `<button data-smode="${k}" class="${s.mode === k ? 'on' : ''}">${t(l)}</button>`).join('')}</div>
      ${s.mode !== 'direct' ? `<div class="diag">${diagram(s.mode)}</div>` : ''}
      <div class="f2">${fields}</div>
      <div class="res"><div><small>${t('Volume')}</small><b id="sv">${num(v)} ${unitT('CFT')}</b></div><div><small>${t('Amount')}</small><b id="sa">${money(v * it.rate)}</b></div><p>${t(s.mode === 'sawn' ? 'Length × width × thickness ÷ 144 × pieces' : s.mode === 'log' ? 'Girth × girth × length ÷ 2304 × logs (বেড় method)' : 'Enter the measured cubic feet directly')}</p></div></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="sheet-ok">${ic('check')}${t(s.i === null ? 'Add to bill' : 'Update bill')}</button></div></div>`);
  const first = $('#ov .f2 input'); if (first && !first.value) first.focus();
}
function sheetOk() {
  const s = S.sheet, v = sheetCFT(s), it = store.item(s.itemId), c = carts[S.biz];
  if (!(v > 0)) return toast(t('Enter the measurements first'));
  const other = c.lines.filter((l, i) => l.itemId === s.itemId && i !== s.i).reduce((a, l) => a + l.qty, 0);
  if (!it.service && v + other > availFor(it)) return toast(t('Only {q} {u} in stock', { q: num(availFor(it) - other), u: unitT('CFT') }));
  const prev = s.i === null ? null : c.lines[s.i];
  const line = { itemId: s.itemId, qty: v, rate: prev ? prev.rate : it.rate, note: sheetNote(s), calc: { ...s } };
  if (s.i === null) c.lines.push(line); else c.lines[s.i] = line;
  closeOv(); toast(t('{q} CFT of {x} added', { q: num(v), x: iName(it) })); refreshSell();
}
async function saveSale() {
  const c = carts[S.biz], inv = cartInv(c), err = $('#berr');
  if (!c.lines.length || S.saving) return;
  const over = c.lines.find(l => { const it = l.itemId && store.item(l.itemId); return it && !it.service && l.qty > availFor(it, c); });
  if (c.edit && !over) return saveEdit(c, inv);
  if (!over) { const cr = credCheck(c, totals(inv)); if (cr.over && !c.credOk) { c.credOk = true; err.textContent = t('{x} will owe {a}, over the credit limit of {l}. Tap Save again to sell anyway.', { x: c.name, a: money(cr.after), l: money(cr.limit) }); return; } S.credOver = cr.over ? cr.after : 0; }
  if (over) { err.textContent = t('Not enough {x} in stock. Lower the quantity or receive more first.', { x: iName(store.item(over.itemId)) }); return; }
  S.saving = true; const sb = $('#savebtn'); if (sb) sb.disabled = true;
  const no = await claimNo('inv_' + S.biz, store.s.seq[S.biz], BIZ[S.biz].prefix); S.saving = false;
  const made = store.createInvoice({ biz: S.biz, no, by: SYNC.who(), customer: inv.customer, lines: c.lines.map(l => ({ ...l, rate: n0(l.rate) })), discount: inv.discount, carrying: inv.carrying, delivery: inv.delivery,
    payments: inv.payments.map(p => ({ method: p.method, amount: p.amount, trx: p.trx })), lang: c.lang, note: c.note, noteBn: c.noteBn, designs: c.designs, designPrint: c.designPrint, mistri: cartMistri(c) });
  if (S.credOver) logIt('credit', t('Sold on credit over the limit: {x} ({a} due)', { x: made.customer.name, a: money(S.credOver) }), made.id); S.credOver = 0;
  const dv = cartDelivery(c);
  if (dv) store.addDelivery({ invoiceId: made.id, biz: made.biz, phone: made.customer.phone, note: '', ...dv });
  if (c.jobId) store.updateJob(c.jobId, { status: 'billed', invoiceId: made.id });
  if (c.quoteId) store.updateQuote(c.quoteId, { status: 'accepted', invoiceId: made.id });
  if (c.workshop) store.addOrder({ customer: { name: made.customer.name, phone: made.customer.phone }, invoiceId: made.id, title: c.wtitle || made.lines.map(l => (l.qty > 1 ? l.qty + ' × ' : '') + l.en).join(', '), note: c.note, designs: c.designs, due: c.wdue || plus(isoDay(), 7), carpenter: c.wcarp });
  carts[S.biz] = newCart(); S.billOpen = false; render(); openInvoice(made.id);
  done(); toast(t('Invoice {n} saved · stock updated', { n: made.no }) + (c.workshop ? ' · ' + t('sent to workshop') : ''));
  if (S.askSend) setTimeout(() => sendModal(made.id, true), 250);
}
