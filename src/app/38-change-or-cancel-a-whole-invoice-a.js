/* ================= change or cancel a whole invoice (admin PIN) ================= */
function changeText(c) {
  if (c.kind === 'pay-edit' || c.kind === 'pay-del') {
    const sameDay = c.now && c.now.date === c.old.date, f = p => `${money(p.amount)} ${methT(p.method)}${p.date && !sameDay ? ', ' + dateT(p.date) : ''}`;
    return c.kind === 'pay-del' ? t('Payment deleted: {a}', { a: f(c.old) }) : t('Payment changed: {a} → {b}', { a: f(c.old), b: f(c.now) });
  }
  if (c.kind === 'cancel') return t('Invoice cancelled') + (c.reason ? ': ' + c.reason : '') + (c.refund ? ' · ' + t('{a} given back ({m})', { a: money(c.refund), m: methT(c.method) }) : '');
  if (c.kind === 'inv-edit') {
    const nm = l => S.ui === 'bn' ? l.bn || l.en : l.en || l.bn, agg = ls => { const m = {}; ls.forEach(l => { const k = nm(l); (m[k] = m[k] || { q: 0, u: l.unit }).q += +l.q || 0; }); return m; };
    const a = agg(c.before.lines), b = agg(c.after.lines), diffs = [];
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => { const x = a[k], y = b[k], u = (y || x).u ? ' ' + unitT((y || x).u) : '';
      if (!x) diffs.push(`+ ${k} ${num(y.q)}${u}`); else if (!y) diffs.push(`− ${k}`); else if (Math.abs(x.q - y.q) > .001) diffs.push(`${k} ${num(x.q)} → ${num(y.q)}${u}`); });
    return t('Invoice changed: total {a} → {b}', { a: money(c.before.total), b: money(c.after.total) }) + (diffs.length ? ' · ' + diffs.slice(0, 3).join('; ') + (diffs.length > 3 ? ' …' : '') : '');
  }
  return '';
}
const voidCard = inv => `<section class="card payp voidc"><div class="h"><h4>${ic('x')}${t('Cancelled')}</h4></div>
  <p>${t('Cancelled on {d}', { d: dateT(inv.cancelled.date) })}${inv.cancelled.by ? ' · ' + esc(inv.cancelled.by) : ''}${inv.cancelled.reason ? `<br><b>${esc(inv.cancelled.reason)}</b>` : ''}</p>
  <p class="muted sm">${t('Items went back into stock. Sales and profit no longer count this invoice.')}</p></section>`;
const fixCard = inv => `<section class="card payp fixc"><div class="h"><h4>${ic('lock')}${t('Mistake on this invoice?')}</h4></div>
  <p class="muted sm">${t('Change items, quantities or prices, or cancel it. Needs the admin PIN.')}</p>
  <div class="cact"><button class="btn sm" data-act="inv-edit" data-id="${inv.id}">${ic('pen')}${t('Change invoice')}</button><button class="btn sm dangerb" data-act="inv-cancel" data-id="${inv.id}">${ic('x')}${t('Cancel invoice')}</button></div></section>`;

/* load an invoice into the bill screen */
function invoiceToCart(inv) {
  const prev = carts[inv.biz], c = carts[inv.biz] = newCart(), dv = store.deliveryFor(inv.id), tt = totals(inv), old = {};
  inv.lines.forEach(l => { if (l.itemId) old[l.itemId] = r2((old[l.itemId] || 0) + l.qty); });
  Object.assign(c, { name: inv.customer.name || '', phone: inv.customer.phone || '', addr: inv.customer.addr || '', note: inv.note || '', noteBn: inv.noteBn || '', bnT: !!inv.noteBn, showNote: !!inv.note,
    lang: inv.lang === 'en' ? 'en' : 'bn', discount: inv.discount || '', carrying: inv.carrying || '', designs: [...(inv.designs || [])], designPrint: inv.designPrint !== false,
    deliv: !!(dv || inv.delivery), dcharge: inv.delivery || (dv && dv.charge) || '', ddate: dv ? dv.date : '', dslot: dv ? dv.slot : 'afternoon', ddriver: dv ? dv.driver || '' : '', daddr: dv ? dv.address || '' : '',
    lines: inv.lines.map(l => l.itemId && store.item(l.itemId) ? { itemId: l.itemId, qty: l.qty, rate: l.rate, note: l.note || '', noteBn: l.noteBn || '' } : { itemId: null, custom: true, en: l.en, bn: l.bn, unit: l.unit, qty: l.qty, rate: l.rate, cost: l.cost || 0, note: l.note || '' }),
    mistri: inv.mistri ? { ...inv.mistri } : null, pays: [{ m: 'Cash', a: '', auto: false }], erNow: '', erM: (inv.payments.find(p => p.amount > 0) || {}).method || 'Cash',
    edit: { id: inv.id, no: inv.no, date: inv.date, time: inv.time, mto: !!inv.mto, old, paid: tt.paid, oldTotal: tt.total, payments: inv.payments.map(p => ({ ...p })), prevCart: prev && prev.lines.length && !prev.edit ? prev : null } });
  S.biz = inv.biz; saveUi(); S.billOpen = S.keepBill = innerWidth <= 920; closeOv('#ov2'); closeOv();
  if (location.hash === '#sell') render(); else location.hash = 'sell';
  toast(t('Make your changes, then tap Save changes'));
}
function editTotals(c, inv, tt, box, rebuild) {
  const e = editMoney(c, tt.total), n = c.lines.length;
  if (box && (rebuild || !box.contains(document.activeElement))) box.innerHTML = `
    <div class="srow"><span>${t('Subtotal')}</span><b class="num" id="t-sub">${money(tt.sub)}</b></div>
    <div class="srow"><span>${t('Discount')} ৳</span><input id="bd" inputmode="decimal" placeholder="0" value="${esc(c.discount)}" aria-label="${t('Discount')}"></div>
    <div class="srow"><span>${t(S.biz === 'timber' ? 'Labour / loading' : 'Fitting')} ৳</span><input id="bc" inputmode="decimal" placeholder="0" value="${esc(c.carrying)}" aria-label="${t('Labour / loading')}"></div>
    ${c.deliv ? `<div class="srow"><span>${t('Delivery charge')}</span><b id="t-dch">${money(inv.delivery)}</b></div>` : ''}
    <div class="stot"><span>${t('New total')}</span><b id="t-tot">${money(tt.total)}</b></div>
    <div class="srow was"><span>${t('Before the change')}</span><s>${money(c.edit.oldTotal)}</s></div>
    <div class="srow"><span>${t('Already paid')}</span><b>${money(e.paid)}</b></div>
    <div class="srow" id="t-noww" ${tt.total > e.paid ? '' : 'hidden'}><span>${t('Received now')} ৳</span><input id="ern" inputmode="decimal" placeholder="0" value="${esc(c.erNow)}" aria-label="${t('Received now')}"></div>
    <div class="srow refund" id="t-backw" ${e.back ? '' : 'hidden'}><span>${t('Give back to the customer')}</span><b id="t-back">${money(e.back)}</b></div>
    <div class="srow" id="t-mw" ${e.now || e.back ? '' : 'hidden'}><span>${t('Method')}</span><select id="erm" aria-label="${t('Method')}">${METHODS.map(m => `<option value="${m}" ${m === c.erM ? 'selected' : ''}>${methT(m)}</option>`).join('')}</select></div>
    <div class="srow dueline"><span>${t('Balance due (বাকি)')}</span><b id="t-due" class="${e.due ? '' : 'zero'}">${money(e.due)}</b></div>`;
  else if (box) {
    $('#t-sub').textContent = money(tt.sub); $('#t-tot').textContent = money(tt.total); $('#t-due').textContent = money(e.due); $('#t-due').className = e.due ? '' : 'zero';
    if ($('#t-dch')) $('#t-dch').textContent = money(inv.delivery);
    $('#t-noww').hidden = !(tt.total > e.paid); $('#t-backw').hidden = !e.back; $('#t-back').textContent = money(e.back); $('#t-mw').hidden = !(e.now || e.back);
  }
  const sb = $('#savebtn'); if (sb) sb.innerHTML = `${ic('check')}${t('Save changes')}${n ? ' · ' + money(tt.total) : ''}`;
  const bb = $('#billbar'); if (bb) bb.innerHTML = n ? `<span>${t('Changing {n}', { n: c.edit.no })}</span><b>${money(tt.total)}</b>` : `<span>${t('Bill is empty')}</span><b>৳0</b>`;
}
function saveEdit(c, inv) {
  const e = c.edit, tt = totals(inv), m = editMoney(c, tt.total), cust = { ...inv.customer };
  if (!String(cust.name || '').trim()) cust.name = c.lang === 'bn' ? 'নগদ ক্রেতা' : 'Walk-in customer';
  store.updateInvoice(e.id, { customer: cust, lines: c.lines.map(l => ({ ...l, rate: n0(l.rate) })), discount: inv.discount, carrying: inv.carrying, delivery: inv.delivery, lang: c.lang, note: c.note, noteBn: c.noteBn, designs: c.designs, designPrint: c.designPrint, mistri: cartMistri(c), extra: m.extra }, whoNow());
  const dv = cartDelivery(c), old = store.deliveryFor(e.id);
  if (dv && old) store.updateDelivery(old.id, { ...dv, phone: cust.phone });
  else if (dv) store.addDelivery({ invoiceId: e.id, biz: S.biz, phone: cust.phone, note: '', ...dv });
  else if (old && old.status !== 'delivered') store.removeDelivery(old.id);
  carts[S.biz] = e.prevCart || newCart(); S.billOpen = false; render(); openInvoice(e.id);
  toast(t('Invoice {n} changed · stock adjusted', { n: e.no }) + (m.back ? ' · ' + t('give back {a}', { a: money(m.back) }) : ''));
}
function cancelModal(id) {
  const inv = store.s.invoices.find(i => i.id === id); if (!inv || inv.cancelled) return;
  const tt = totals(inv), order = store.s.orders.find(o => o.invoiceId === id && o.status !== 'done'), dv = store.deliveryFor(id);
  S.cx = { id, m: (inv.payments.find(p => p.amount > 0) || {}).method || 'Cash', back: true, paid: tt.paid };
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Cancel invoice')}">${mhead(`<span class="kpi-ic" style="--k:var(--bad)">${ic('x')}</span>`, t('Cancel invoice {n}?', { n: inv.no }), `${esc(isWalkIn(inv.customer.name) ? t('Walk-in customer') : cName(inv.customer))} · ${money(tt.total)}`)}
    <div class="mb"><p style="margin:0">${t('Items go back into stock. The invoice stays in the list, stamped CANCELLED, and drops out of sales and profit. Its number won\'t be reused.')}</p>
      ${tt.paid > 0 ? `<div class="fld">${t('The customer paid {a}', { a: money(tt.paid) })}<div class="chips" style="margin-top:4px"><button class="chip on" data-cxb="1">${t('Give it back now')}</button><button class="chip" data-cxb="0">${t('Keep the money')}</button></div></div>
        <div id="cxm"><div class="meths">${METHODS.map(m => `<button class="meth ${m === S.cx.m ? 'on' : ''}" data-cxm="${m}"><i style="--m:${METH[m].c}">${ic(METH[m].ic)}</i>${methT(m)}</button>`).join('')}</div></div>` : ''}
      <label class="fld">${t('Reason (optional)')}<input id="cx-r" placeholder="${t('e.g. wrong item, customer changed their mind')}"></label>
      ${order ? `<p class="warnp">${ic('alert')}<span>${t('Workshop order {n} is linked to this invoice. Tell the workshop to stop it.', { n: order.no })}</span></p>` : ''}
      ${dv && dv.status !== 'delivered' ? `<p class="muted sm" style="margin:0">${t('The planned delivery will be removed.')}</p>` : ''}</div>
    <div class="mf"><button class="btn" data-act="close">${t('Keep invoice')}</button><button class="btn dangerb sure" data-act="cx-ok">${ic('x')}${t('Cancel invoice')}</button></div></div>`, '', '#ov2');
}
document.addEventListener('click', e => {
  const el = e.target;
  const cb = el.closest('[data-cxb]'); if (cb && S.cx) { S.cx.back = cb.dataset.cxb === '1'; $$('[data-cxb]').forEach(b => b.classList.toggle('on', b === cb)); $('#cxm').hidden = !S.cx.back; return; }
  const cm = el.closest('[data-cxm]'); if (cm && S.cx) { S.cx.m = cm.dataset.cxm; $$('[data-cxm]').forEach(b => b.classList.toggle('on', b === cm)); return; }
  const a = el.closest('[data-act]'); if (!a) return;
  switch (a.dataset.act) {
    case 'inv-edit': { const inv = store.s.invoices.find(i => i.id === a.dataset.id); if (inv) needPin(() => invoiceToCart(inv), t('Needed to change an invoice')); break; }
    case 'inv-cancel': { const id = a.dataset.id; needPin(() => cancelModal(id), t('Needed to cancel an invoice')); break; }
    case 'cx-ok': { const x = S.cx, inv = store.s.invoices.find(i => i.id === x.id); if (!inv) break;
      store.cancelInvoice(x.id, { refund: x.back ? x.paid : 0, method: x.m, reason: $('#cx-r').value.trim() }, whoNow());
      closeOv('#ov2'); render(); openInvoice(x.id); toast(t('Invoice {n} cancelled · stock put back', { n: inv.no }) + (x.back && x.paid > 0 ? ' · ' + t('give back {a}', { a: money(x.paid) }) : '')); break; }
    case 'stop-edit': { const c = carts[S.biz]; carts[S.biz] = (c.edit && c.edit.prevCart) || newCart(); S.billOpen = false; render(); toast(t('Nothing was changed')); break; }
  }
});
document.addEventListener('input', e => { if (e.target.id === 'ern') { carts[S.biz].erNow = e.target.value; billTotals(); } });
document.addEventListener('change', e => { if (e.target.id === 'erm') { carts[S.biz].erM = e.target.value; billTotals(); } });
