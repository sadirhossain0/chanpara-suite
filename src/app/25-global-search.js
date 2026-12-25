/* ================= global search ================= */
function gsearch(q) {
  const box = $('#gres'); q = q.trim().toLowerCase(); if (!q) { box.hidden = true; return; }
  const inv = store.invoices(S.biz).filter(i => (i.no + ' ' + i.customer.name + ' ' + (i.customer.nameBn || '') + ' ' + i.customer.phone).toLowerCase().includes(q)).slice(0, 4);
  const cs = store.customers(S.biz).filter(c => !isWalkIn(c.name) && (c.name + ' ' + (c.nameBn || '') + ' ' + c.phone).toLowerCase().includes(q)).slice(0, 3);
  const its = store.items(S.biz).filter(i => (i.en + ' ' + i.bn).toLowerCase().includes(q)).slice(0, 3);
  box.innerHTML = (inv.length ? `<div class="gh">${t('Invoices')}</div>` + inv.map(i => `<button data-open="${i.id}">${ic('file')}<span>${i.no} · ${esc(cName(i.customer))}</span><small>${money(totals(i).total)}</small></button>`).join('') : '')
    + (cs.length ? `<div class="gh">${t('Customers')}</div>` + cs.map(c => `<button data-gocust="${esc(c.name)}">${ic('users')}<span>${esc(cName(c))}</span><small>${c.due ? t('{a} due', { a: money(c.due) }) : t('no dues')}</small></button>`).join('') : '')
    + (its.length ? `<div class="gh">${t('Items')}</div>` + its.map(i => `<button data-goitem="${i.id}">${ic('box')}<span>${esc(iName(i))}</span><small>${i.service ? t('Service') : num(i.stock) + ' ' + unitT(i.unit)}</small></button>`).join('') : '')
    || `<div class="none">${t('No matches')}</div>`;
  box.hidden = false;
}
