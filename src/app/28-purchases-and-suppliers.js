/* ================= purchases and suppliers ================= */
PAGES.purchases = function () {
  const month = isoDay().slice(0, 7), list = store.s.purchases.filter(p => p.biz === S.biz).sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no));
  const bought = list.filter(p => p.date.startsWith(month)).reduce((a, p) => a + store.purchaseTotal(p), 0), owed = list.reduce((a, p) => a + store.purchaseDue(p), 0);
  const minv = store.invoices(S.biz).filter(i => live(i) && i.date.startsWith(month)), sales = minv.reduce((a, i) => a + i.lines.reduce((s, l) => s + lineAmt(l), 0) - (+i.discount || 0), 0), gp = grossProfit(minv);
  const sup = id => store.s.suppliers.find(x => x.id === id) || { name: '—' };
  const sups = store.s.suppliers.map(sp => { const ps = store.s.purchases.filter(p => p.supplierId === sp.id); return { ...sp, n: ps.length, bought: ps.reduce((a, p) => a + store.purchaseTotal(p), 0), due: ps.reduce((a, p) => a + store.purchaseDue(p), 0), last: ps.map(p => p.date).sort().pop() }; }).sort((a, b) => b.due - a.due || b.bought - a.bought);
  S.SUPS = sups;
  return `<section class="kpis">
      <div class="card kpi flat" style="--k:var(--acc)"><div class="kpi-top"><span class="kpi-ic">${ic('layers')}</span></div><div class="kpi-l">${t('Bought this month')}</div><div class="kpi-v">${money(bought)}</div><div class="kpi-s">${bizShort(S.biz)}</div></div>
      <div class="card kpi flat" style="--k:var(--bad)"><div class="kpi-top"><span class="kpi-ic">${ic('wallet')}</span></div><div class="kpi-l">${t('You owe suppliers')}</div><div class="kpi-v">${money(owed)}</div><div class="kpi-s">${t('{n} suppliers', { n: sups.filter(x => x.due > 0).length })}</div></div>
      <div class="card kpi flat" style="--k:var(--good)"><div class="kpi-top"><span class="kpi-ic">${ic('trend')}</span></div><div class="kpi-l">${t('Gross profit this month')}</div><div class="kpi-v">${money(gp)}</div><div class="kpi-s">${t('sales minus what the goods cost you')}</div></div>
      <div class="card kpi flat" style="--k:var(--gold2)"><div class="kpi-top"><span class="kpi-ic">${ic('chart')}</span></div><div class="kpi-l">${t('Average margin')}</div><div class="kpi-v">${sales ? Math.round(gp / sales * 100) : 0}%</div><div class="kpi-s">${t('of every taka sold')}</div></div></section>
    <div class="toolbar"><div class="chips"><button class="chip ${S.pt !== 'sup' ? 'on' : ''}" data-pt="pur">${t('Purchases')}<em>${list.length}</em></button><button class="chip ${S.pt === 'sup' ? 'on' : ''}" data-pt="sup">${t('Suppliers')}<em>${sups.length}</em></button></div><span class="sp"></span>
      <button class="btn" data-act="sup-new">${ic('plus')}${t('Add supplier')}</button><button class="btn pri" data-act="pur-new">${ic('recv')}${t('New purchase')}</button></div>
    ${S.pt === 'sup' ? `<section class="cgrid">${sups.map((sp, k) => `<article class="card ccard ${sp.due ? 'owes' : ''}"><div class="who">${avatar(sp.name)}<div><b>${esc(sp.name)}</b><small>${esc(sp.phone || '')}${sp.addr ? ' · ' + esc(sp.addr) : ''}</small></div></div>
        ${sp.supplies ? `<p class="muted sm">${esc(sp.supplies)}</p>` : ''}<div class="cst"><div><small>${t('Purchases')}</small><b>${sp.n}</b></div><div><small>${t('Bought')}</small><b>${short(sp.bought)}</b></div><div class="${sp.due ? 'due' : 'ok'}"><small>${t('You owe')}</small><b>${sp.due ? money(sp.due) : t('Clear')}</b></div></div>
        <div class="cact">${sp.due ? `<button class="btn pri sm" data-act="sup-pay" data-k="${k}">${ic('wallet')}${t('Pay supplier')}</button>` : ''}<button class="btn sm" data-act="pur-new" data-sup="${sp.id}">${ic('recv')}${t('New purchase')}</button></div></article>`).join('')}</section>`
    : `<section class="card"><div class="tblw"><table class="tbl"><thead><tr><th>${t('Purchase')}</th><th>${t('Supplier')}</th><th class="hide-s">${t('Items')}</th><th class="r">${t('Total')}</th><th class="r">${t('Due')}</th></tr></thead><tbody>
      ${list.map(p => { const due = store.purchaseDue(p); return `<tr><td class="no">${p.no}<small>${dateT(p.date)}</small></td><td><b>${esc(sup(p.supplierId).name)}</b></td><td class="hide-s">${p.lines.map(l => { const it = store.item(l.itemId); return `${num(l.qty)} ${unitT(it ? it.unit : '')} ${esc(it ? iName(it).split(',')[0] : '')} @ ${money(l.cost)}`; }).join('<br>')}</td><td class="r amt">${money(store.purchaseTotal(p))}</td><td class="r">${due ? `<b style="color:var(--bad)">${money(due)}</b>` : '<span class="pill paid">' + t('Paid') + '</span>'}</td></tr>`; }).join('') || `<tr><td colspan="5" class="empty">${t('No purchases yet.')}</td></tr>`}</tbody></table></div></section>`}`;
};
function purchaseModal(supId) {
  const items = store.items(S.biz).filter(i => !i.service);
  S.np = S.np && S.np.biz === S.biz ? S.np : { biz: S.biz, sup: supId || (store.s.suppliers[0] || {}).id || '', lines: [{ itemId: items[0].id, qty: '', cost: items[0].cost || '' }], transport: '', paid: '', method: 'Bank', note: '' };
  if (supId) S.np.sup = supId;
  const np = S.np, total = np.lines.reduce((a, l) => a + n0(l.qty) * n0(l.cost), 0) + n0(np.transport);
  overlay(`<div class="modal wide" role="dialog" aria-modal="true" aria-label="${t('New purchase')}">${mhead(`<span class="kpi-ic" style="--k:var(--acc)">${ic('recv')}</span>`, t('New purchase'), t('Stock goes up and the cost price is updated'))}
    <div class="mb"><div class="f2 plain"><label class="fld">${t('Supplier')}<select id="np-s">${store.s.suppliers.map(x => `<option value="${x.id}" ${np.sup === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label><label class="fld">${t('Date')}<input id="np-d" type="date" value="${np.date || isoDay()}"></label></div>
      <div class="fld">${t('What did you buy?')}<div class="plines">${np.lines.map((l, i) => `<div class="pl"><select data-npi="${i}" data-k="itemId">${items.map(it => `<option value="${it.id}" ${l.itemId === it.id ? 'selected' : ''}>${esc(iName(it))}</option>`).join('')}</select><input data-npi="${i}" data-k="qty" inputmode="decimal" placeholder="${t('Qty')}" value="${esc(l.qty)}"><input data-npi="${i}" data-k="cost" inputmode="decimal" placeholder="${t('Cost ৳ each')}" value="${esc(l.cost)}"><button class="rm" data-act="np-rm" data-i="${i}" aria-label="${t('Remove')}">${ic('x')}</button></div>`).join('')}
        <button class="lnk addpay" data-act="np-add">${ic('plus')}${t('Add another item')}</button></div></div>
      <div class="f2 plain three"><label class="fld">${t('Transport ৳')}<input id="np-t" inputmode="decimal" value="${esc(np.transport)}" placeholder="0"></label><label class="fld">${t('Paid now ৳')}<input id="np-p" inputmode="decimal" value="${esc(np.paid)}" placeholder="0"></label><label class="fld">${t('Paid by')}<select id="np-m">${METHODS.map(m => `<option value="${m}" ${np.method === m ? 'selected' : ''}>${methT(m)}</option>`).join('')}</select></label></div>
      <div class="srow"><span>${t('Total')}</span><b id="np-tot">${money(total)}</b></div><p class="berr" id="np-err" style="padding:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="np-save">${ic('check')}${t('Save purchase')}</button></div></div>`);
}
function npTotal() { const np = S.np; if (!np || !$('#np-tot')) return; $('#np-tot').textContent = money(np.lines.reduce((a, l) => a + n0(l.qty) * n0(l.cost), 0) + n0(np.transport)); }
function supplierModal() {
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Add supplier')}">${mhead(`<span class="kpi-ic" style="--k:var(--acc)">${ic('users')}</span>`, t('Add supplier'), '')}
    <div class="mb"><div class="f2 plain"><label class="fld">${t('Name')}<input id="sp-n" autofocus></label><label class="fld">${t('Mobile')}<input id="sp-p" inputmode="tel"></label><label class="fld">${t('Address')}<input id="sp-a"></label><label class="fld">${t('Supplies')}<input id="sp-w" placeholder="${t('e.g. Mehogoni logs')}"></label></div><p class="berr" id="sp-err" style="padding:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="sup-save">${ic('check')}${t('Save')}</button></div></div>`);
}
function paySupModal(k) {
  const sp = S.SUPS[k];
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Pay supplier')}">${mhead(avatar(sp.name), t('Pay supplier'), t('You owe {x} {a}', { x: esc(sp.name), a: money(sp.due) }))}
    <div class="mb"><div class="f2 plain"><label class="fld">${t('Amount')} ৳<input id="ps-a" inputmode="decimal" value="${sp.due}" autofocus></label><label class="fld">${t('Paid by')}<select id="ps-m">${METHODS.map(m => `<option value="${m}" ${m === 'Bank' ? 'selected' : ''}>${methT(m)}</option>`).join('')}</select></label></div><p class="muted sm">${t('Goes to the oldest purchase first. Cash payments come out of the day\'s cash box.')}</p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="sup-pay-ok" data-k="${k}">${ic('check')}${t('Record payment')}</button></div></div>`);
}
