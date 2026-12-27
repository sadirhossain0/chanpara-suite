/* ================= invoices list ================= */
function itemsSummary(i) { const f = i.lines[0]; return f ? esc(lName(f).split(',')[0]) + (i.lines.length > 1 ? ` <span class="muted">${t('+{n} more', { n: i.lines.length - 1 })}</span>` : '') : ''; }
function invTable(list) {
  if (!list.length) return `<p class="empty" style="padding:30px">${t('No invoices match.')}</p>`;
  return `<div class="tblw"><table class="tbl"><thead><tr><th>${t('Invoice')}</th><th>${t('Customer')}</th><th class="hide-s">${t('Items')}</th><th class="r">${t('Total')}</th><th class="r hide-s">${t('Due')}</th><th>${t('Status')}</th><th class="hide-s"><span class="vh">${t('Open')}</span></th></tr></thead><tbody>${list.map(i => { const x = totals(i), dv = store.deliveryFor(i.id);
    return `<tr data-open="${i.id}" tabindex="0"><td class="no">${i.no}<small>${dateT(i.date)}</small></td><td><div class="who">${avatar(i.customer.name)}<div><b>${esc(isWalkIn(i.customer.name) ? t('Walk-in customer') : cName(i.customer))}</b><small>${esc(i.customer.phone)}</small></div></div></td><td class="hide-s">${itemsSummary(i)}${dv ? ` <span class="mini">${ic('truck')}</span>` : ''}${(i.designs || []).length ? ` <span class="mini">${ic('image')}</span>` : ''}</td><td class="r amt">${money(x.total)}</td><td class="r hide-s">${x.due ? `<b style="color:var(--bad)">${money(x.due)}</b>` : '<span class="muted">–</span>'}</td><td><span class="pill ${x.status}">${STATUS[x.status][S.ui]}</span></td><td class="hide-s chev">${ic('chev')}</td></tr>`; }).join('')}</tbody></table></div>`;
}
function ilistHtml() {
  if (S.istat !== 'quotes') { // 50 at a time, so a long history stays quick on a phone
    const list = invFiltered(), lim = S.ilim || 50, rest = list.length - lim;
    return invTable(list.slice(0, lim)) + (rest > 0 ? `<div class="more-row"><button class="btn" data-act="inv-more">${t('Show {n} more', { n: Math.min(50, rest) })}</button><small class="muted">${t('{a} of {b}', { a: lim, b: list.length })}</small></div>` : '');
  }
  const q = S.iq.trim().toLowerCase();
  return quotesTable(store.s.quotes.filter(x => x.biz === S.biz && (!q || (x.no + ' ' + x.customer.name + ' ' + (x.customer.phone || '')).toLowerCase().includes(q))).sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no)));
}
function invFiltered() {
  const q = S.iq.trim().toLowerCase();
  return store.invoices(S.biz).filter(i => { const x = totals(i);
    if (S.istat === 'unpaid' && !x.due) return false; if (S.istat === 'paid' && (x.due || i.cancelled)) return false;
    return !q || (i.no + ' ' + i.customer.name + ' ' + (i.customer.nameBn || '') + ' ' + i.customer.phone + ' ' + i.lines.map(l => l.en + ' ' + l.bn).join(' ') + ' ' + i.payments.map(p => p.trx || '').join(' ')).toLowerCase().includes(q); });
}
PAGES.invoices = function () {
  const all = store.invoices(S.biz), sum = f => all.filter(f).reduce((a, i) => a + totals(i).total, 0);
  const qs = store.s.quotes.filter(q => q.biz === S.biz);
  const tabs = [['all', t('All invoices'), all.length, money(sum(() => true))], ['unpaid', t('Unpaid'), all.filter(i => totals(i).due).length, t('{a} due', { a: money(all.reduce((a, i) => a + totals(i).due, 0)) })], ['paid', t('Paid in full'), all.filter(i => !totals(i).due).length, money(sum(i => !totals(i).due))], ['quotes', t('Quotes'), qs.length, t('{n} waiting', { n: qs.filter(q => q.status === 'open' && q.valid >= isoDay()).length })]];
  return `<div class="toolbar"><div class="itabs">${tabs.map(([k, l, n, v]) => `<button class="itab ${S.istat === k ? 'on' : ''}" data-istat="${k}"><small>${l}</small><b>${n}</b><em>${v}</em></button>`).join('')}</div><span class="sp"></span>
    <label class="fs">${ic('search')}<input id="iq" type="search" placeholder="${t('Name, mobile, invoice no. or item')}" value="${esc(S.iq)}" aria-label="${t('Search invoices')}"></label><button class="btn" data-act="scan-memo">${ic('image')}${t('Scan paper memo')}</button></div>
    <section class="card" id="ilist">${ilistHtml()}</section>`;
};
document.addEventListener('click', e => { const a = e.target.closest('[data-act=inv-more]'); if (!a) return; S.ilim = (S.ilim || 50) + 50; const el = $('#ilist'); if (el) el.innerHTML = ilistHtml(); });
