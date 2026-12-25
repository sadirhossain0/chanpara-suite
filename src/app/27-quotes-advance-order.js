/* ================= quotes → advance → order ================= */
const findDoc = id => store.s.invoices.find(i => i.id === id) || store.s.quotes.find(q => q.id === id);
const lineCost = l => (+l.cost || 0) * l.qty;
const grossProfit = invs => invs.filter(live).reduce((a, i) => a + i.lines.reduce((s, l) => s + lineAmt(l) - lineCost(l), 0) - (+i.discount || 0), 0);
function quotesTable(list) {
  if (!list.length) return `<p class="empty" style="padding:30px">${t('No quotes yet. Make a bill, then tap “Save as quote”.')}</p>`;
  const today = isoDay();
  return `<div class="tblw"><table class="tbl"><thead><tr><th>${t('Quote')}</th><th>${t('Customer')}</th><th class="hide-s">${t('Items')}</th><th class="r">${t('Total')}</th><th class="hide-s">${t('Valid until')}</th><th>${t('Status')}</th></tr></thead><tbody>${list.map(q => { const st = q.status === 'open' && q.valid < today ? 'expired' : q.status;
    return `<tr data-quote="${q.id}" tabindex="0"><td class="no">${q.no}<small>${dateT(q.date)}</small></td><td><div class="who">${avatar(q.customer.name)}<div><b>${esc(cName(q.customer))}</b><small>${esc(q.customer.phone || '')}</small></div></div></td><td class="hide-s">${itemsSummary(q)}</td><td class="r amt">${money(totals(q).total)}</td><td class="hide-s">${dateT(q.valid)}</td><td><span class="stp q-${st}">${t({ open: 'Waiting', expired: 'Expired', accepted: 'Accepted', declined: 'Declined' }[st])}</span></td></tr>`; }).join('')}</tbody></table></div>`;
}
function openQuote(id) {
  const q = store.s.quotes.find(x => x.id === id); if (!q) return; S.openId = id;
  const lang = q.lang === 'en' ? 'en' : 'bn', tt = totals(q), adv = Math.round(tt.total * (q.advancePct || 50) / 100 / 100) * 100;
  const side = `<section class="card payp"><div class="h"><h4>${ic('file')}${t('Quote')}</h4><span class="stp q-${q.status}">${t({ open: 'Waiting', accepted: 'Accepted', declined: 'Declined' }[q.status])}</span></div>
    <div class="dvinfo"><span>${ic('cal')}${t('Valid until')} ${dateT(q.valid)}</span><span>${ic('cash')}${t('Advance to start')}: ${money(adv)} (${q.advancePct || 50}%)</span>${q.invoiceId ? `<span>${ic('file')}${t('Invoice')} ${(store.s.invoices.find(i => i.id === q.invoiceId) || {}).no || ''}</span>` : ''}</div>
    ${q.status === 'open' ? `<div class="cact"><button class="btn sm pri" data-act="q-accept" data-id="${q.id}">${ic('check')}${t('Accept & take advance')}</button><button class="btn sm" data-act="q-edit" data-id="${q.id}">${ic('edit')}${t('Change')}</button><button class="btn sm" data-act="q-decline" data-id="${q.id}">${ic('x')}${t('Declined')}</button></div>` : q.invoiceId ? `<div class="cact"><button class="btn sm" data-open="${q.invoiceId}">${ic('file')}${t('Open invoice')}</button></div>` : ''}</section>`;
  overlay(`<div class="drawer" role="dialog" aria-modal="true" aria-label="${t('Quote')} ${q.no}"><div class="dbar"><div><h3>${q.no}</h3><small>${esc(cName(q.customer))} · ${dateT(q.date)}</small></div><div class="r"><div class="seg2" role="group" aria-label="${t('Invoice language')}"><button data-ilang="bn" class="${lang === 'bn' ? 'on' : ''}">বাংলা</button><button data-ilang="en" class="${lang === 'en' ? 'on' : ''}">English</button></div><button class="btn sm wa" data-act="send" data-id="${q.id}">${ic('wa')}${t('Send')}</button><button class="btn sm" data-act="print">${ic('print')}${t('Print')}</button><button class="ibtn" data-act="close" aria-label="${t('Close')}">${ic('x')}</button></div></div>
    <div class="dbody"><div class="dside">${side}</div><div id="docw">${invoiceDoc(q)}</div></div></div>`, 'drawer-ov');
}
function acceptModal(id) {
  const q = store.s.quotes.find(x => x.id === id), tt = totals(q), adv = Math.round(tt.total * (q.advancePct || 50) / 100 / 100) * 100, fur = q.biz === 'furniture';
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Accept & take advance')}">${mhead(`<span class="kpi-ic" style="--k:var(--good)">${ic('check')}</span>`, t('Accept & take advance'), `${q.no} · ${money(tt.total)}`)}
    <div class="mb"><div class="f2 plain"><label class="fld">${t('Advance received')} ৳<input id="qa" inputmode="decimal" value="${adv}" autofocus></label><label class="fld">${t('Method')}<select id="qm">${METHODS.map(m => `<option value="${m}">${methT(m)}</option>`).join('')}</select></label></div>
      <label class="chk"><input type="checkbox" id="qmto" ${fur ? 'checked' : ''}> ${t(fur ? 'Make to order (send to the workshop, stock is not reduced)' : 'Made to order (do not reduce stock now)')}</label>
      ${fur ? `<div class="f2 plain"><label class="fld">${t('Ready by')}<input id="qd" type="date" value="${plus(isoDay(), 10)}"></label><label class="fld">${t('Carpenter')}<input id="qc" list="qcp" placeholder="${t('e.g. Kamal')}"></label></div><datalist id="qcp">${[...new Set(store.s.orders.map(o => o.carpenter).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}
      <p class="muted sm">${t('This makes the invoice now, with the advance as its first payment. The rest stays due until delivery.')}</p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="q-accept-ok" data-id="${q.id}">${ic('check')}${t('Make invoice')}</button></div></div>`, '', '#ov2');
}
async function acceptQuote(id) {
  const q = store.s.quotes.find(x => x.id === id), adv = n0($('#qa').value), mto = $('#qmto').checked, fur = q.biz === 'furniture';
  const no = await claimNo('inv_' + q.biz, store.s.seq[q.biz], BIZ[q.biz].prefix);
  const inv = store.createInvoice({ biz: q.biz, no, customer: q.customer, lines: q.lines, discount: q.discount, carrying: q.carrying, delivery: q.delivery, payments: adv > 0 ? [{ method: $('#qm').value, amount: adv }] : [], lang: q.lang, note: q.note, noteBn: q.noteBn, designs: q.designs || [], designPrint: q.designPrint !== false, mto, by: SYNC.who() });
  store.updateQuote(id, { status: 'accepted', invoiceId: inv.id });
  if (fur && mto) store.addOrder({ customer: { name: q.customer.name, phone: q.customer.phone }, invoiceId: inv.id, title: q.lines.map(l => (l.qty > 1 ? l.qty + ' × ' : '') + l.en).join(', '), note: q.note || '', designs: q.designs || [], due: $('#qd').value || plus(isoDay(), 10), carpenter: ($('#qc') || {}).value || '' });
  closeOv('#ov2'); closeOv(); render(); openInvoice(inv.id); toast(t('Invoice {n} made with {a} advance', { n: inv.no, a: money(adv) }) + (fur && mto ? ' · ' + t('sent to workshop') : ''));
}
function quoteToCart(q) {
  const c = carts[q.biz] = newCart();
  Object.assign(c, { name: q.customer.name, phone: q.customer.phone || '', addr: q.customer.addr || '', note: q.note || '', lang: q.lang || 'bn', discount: q.discount || '', carrying: q.carrying || '', designs: [...(q.designs || [])], quoteId: q.id,
    deliv: !!q.delivery, dcharge: q.delivery || '', lines: q.lines.map(l => l.itemId ? { itemId: l.itemId, qty: l.qty, rate: l.rate, note: l.note || '' } : { itemId: null, custom: true, en: l.en, bn: l.bn, unit: l.unit, qty: l.qty, rate: l.rate, cost: l.cost || 0, note: l.note || '' }) });
  S.biz = q.biz; saveUi(); closeOv(); location.hash === '#sell' ? render() : (location.hash = 'sell');
}
async function saveQuote() {
  const c = carts[S.biz]; if (!c.lines.length) return;
  const inv = cartInv(c), no = await claimNo('quote', store.s.quoteSeq, 'QT');
  const q = store.addQuote({ no, kind: 'quote', biz: S.biz, valid: plus(isoDay(), 14), customer: inv.customer, lines: inv.lines, discount: inv.discount, carrying: inv.carrying, delivery: inv.delivery, note: c.note, noteBn: c.noteBn, lang: c.lang, designs: c.designs, designPrint: c.designPrint, advancePct: S.biz === 'furniture' ? 50 : 30, payments: [] });
  if (c.quoteId) store.updateQuote(c.quoteId, { status: 'declined', replacedBy: q.id });
  carts[S.biz] = newCart(); S.billOpen = false; render(); openQuote(q.id); toast(t('Quote {n} saved. Stock and money are not changed.', { n: q.no }));
  if (S.askSend) setTimeout(() => sendModal(q.id, true), 250);
}
function customItemModal() {
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Custom item')}">${mhead(`<span class="kpi-ic" style="--k:var(--gold2)">${ic('edit')}</span>`, t('Custom item'), t('Something not in the stock list, like a made-to-order piece'))}
    <div class="mb"><label class="fld">${t('What is it?')}<input id="ci-n" autofocus placeholder="${t('e.g. Segun wardrobe 7 x 6 ft, 4 doors')}"></label>
      <label class="fld">${t('Name on a Bangla invoice')}<input id="ci-b" placeholder="সেগুন কাঠের আলমারি"></label>
      <div class="f2 plain three"><label class="fld">${t('Quantity')}<input id="ci-q" inputmode="decimal" value="1"></label><label class="fld">${t('Unit')}<select id="ci-u">${['pcs', 'set', 'CFT'].map(u => `<option value="${u}">${unitT(u)}</option>`).join('')}</select></label><label class="fld">${t('Rate')} ৳<input id="ci-r" inputmode="decimal"></label></div>
      <label class="fld">${t('Your cost ৳ (optional, for profit)')}<input id="ci-c" inputmode="decimal" placeholder="0"></label><p class="berr" id="ci-err" style="padding:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="ci-ok">${ic('plus')}${t('Add to bill')}</button></div></div>`);
}
