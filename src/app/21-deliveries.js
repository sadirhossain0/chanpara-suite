/* ================= deliveries ================= */
const DV_ST = [['scheduled', 'Scheduled'], ['out', 'On the way'], ['delivered', 'Delivered']];
PAGES.deliveries = function () {
  const today = isoDay(), all = store.s.deliveries.filter(d => S.df === 'all' || d.biz === S.df);
  const tabs = { today: d => d.date <= today && d.status !== 'delivered' || (d.date === today), upcoming: d => d.date > today && d.status !== 'delivered', out: d => d.status === 'out', done: d => d.status === 'delivered' && d.date >= plus(today, -30) };
  const list = all.filter(tabs[S.dv] || tabs.today).sort((a, b) => S.dv === 'done' ? (b.date + SLOTS.indexOf(b.slot)).localeCompare(a.date + SLOTS.indexOf(a.slot)) : (a.date + SLOTS.indexOf(a.slot)).localeCompare(b.date + SLOTS.indexOf(b.slot)));
  const month = today.slice(0, 7), charges = store.s.invoices.filter(i => i.date.startsWith(month) && (S.df === 'all' || i.biz === S.df)).reduce((a, i) => a + (+i.delivery || 0), 0);
  const groups = {}; list.forEach(d => (groups[d.date] = groups[d.date] || []).push(d));
  const card = d => { const inv = store.s.invoices.find(i => i.id === d.invoiceId) || { lines: [], customer: {}, no: '' }, late = d.date < today && d.status !== 'delivered', next = d.status === 'scheduled' ? 'Out for delivery' : d.status === 'out' ? 'Mark delivered' : null;
    return kcard(`<div class="kt"><span class="no">${inv.no} · ${bizShort(d.biz)}</span><span class="stp ${late ? 'late' : d.status}">${late ? t('Late') : t(DV_ST.find(s => s[0] === d.status)[1])}</span></div>
      <b>${esc(isWalkIn(inv.customer.name) ? t('Walk-in customer') : cName(inv.customer))}</b>
      <div class="meta"><span>${ic('clock')}${capF(t(d.slot))}</span><span>${ic('truck')}${esc(d.driver || t('No driver yet'))}</span>${d.phone ? `<span class="ltr">${ic('phone')}${esc(d.phone)}</span>` : ''}${d.charge ? `<span>${ic('cash')}${money(d.charge)}</span>` : ''}</div>
      <div class="meta"><span>${ic('pin')}${esc(d.address || '—')}</span></div>
      <div class="kn">${inv.lines.map(l => (l.qty > 1 ? num(l.qty) + ' × ' : '') + esc(lName(l))).join(', ')}${d.note ? ' · <i>' + esc(d.note) + '</i>' : ''}</div>
      <div class="acts">${next ? `<button class="btn sm pri" data-act="dv-next" data-id="${d.id}">${ic('next')}${t(next)}</button>` : ''}${d.status !== 'delivered' && d.phone ? `<button class="btn sm" data-act="dv-tell" data-id="${d.id}">${ic('wa')}${t(d.status === 'out' ? 'On the way message' : 'Confirm time')}</button>` : ''}<button class="btn sm" data-act="dv-edit" data-id="${d.id}" aria-label="${t('Edit')}" title="${t('Edit')}">${ic('edit')}</button><button class="btn sm" data-open="${d.invoiceId}" aria-label="${t('Invoice')}" title="${t('Invoice')}">${ic('file')}</button></div>`); };
  return `<section class="kpis">
      <div class="card kpi flat" style="--k:var(--acc)"><div class="kpi-top"><span class="kpi-ic">${ic('truck')}</span></div><div class="kpi-l">${t('To deliver today')}</div><div class="kpi-v">${all.filter(d => d.date <= today && d.status !== 'delivered').length}</div><div class="kpi-s">${t('{n} of them late', { n: all.filter(d => d.date < today && d.status !== 'delivered').length })}</div></div>
      <div class="card kpi flat" style="--k:var(--warn)"><div class="kpi-top"><span class="kpi-ic">${ic('next')}</span></div><div class="kpi-l">${t('On the way now')}</div><div class="kpi-v">${all.filter(d => d.status === 'out').length}</div><div class="kpi-s">${t('vans and trucks out')}</div></div>
      <div class="card kpi flat" style="--k:var(--good)"><div class="kpi-top"><span class="kpi-ic">${ic('check')}</span></div><div class="kpi-l">${t('Delivered this week')}</div><div class="kpi-v">${all.filter(d => d.status === 'delivered' && d.date >= plus(today, -6)).length}</div><div class="kpi-s">${t('{n} booked for later', { n: all.filter(d => d.date > today && d.status !== 'delivered').length })}</div></div>
      <div class="card kpi flat" style="--k:var(--gold2)"><div class="kpi-top"><span class="kpi-ic">${ic('cash')}</span></div><div class="kpi-l">${t('Delivery charges this month')}</div><div class="kpi-v">${money(charges)}</div><div class="kpi-s">${t('added to invoices')}</div></div></section>
    <div class="toolbar"><div class="chips">${[['today', 'Today & late'], ['out', 'On the way'], ['upcoming', 'Upcoming'], ['done', 'Delivered']].map(([k, l]) => `<button class="chip ${S.dv === k ? 'on' : ''}" data-dv="${k}">${t(l)}<em>${all.filter(tabs[k]).length}</em></button>`).join('')}</div><span class="sp"></span>
      <div class="chips">${[['all', 'All'], ['timber', bizShort('timber')], ['furniture', bizShort('furniture')]].map(([k, l]) => `<button class="chip ${S.df === k ? 'on' : ''}" data-df="${k}">${t(l)}</button>`).join('')}</div></div>
    ${Object.keys(groups).length ? Object.entries(groups).map(([day, ds]) => `<section><h2 class="dayh2">${day === today ? t('Today') : day === plus(today, 1) ? t('Tomorrow') : dayName(new Date(day + 'T12:00').getDay()) + ', ' + dateT(day)}<span>${t('{n} deliveries', { n: ds.length })}</span></h2><div class="dvgrid">${ds.map(card).join('')}</div></section>`).join('')
      : `<div class="card empty" style="padding:40px">${t('No deliveries here. Tap Delivery on a bill to add one.')}</div>`}`;
};
function deliveryModal(o) {
  const d = o.deliveryId ? store.s.deliveries.find(x => x.id === o.deliveryId) : null, inv = store.s.invoices.find(i => i.id === (d ? d.invoiceId : o.invoiceId));
  const v = d || { date: plus(isoDay(), 1), slot: 'afternoon', driver: '', address: inv.customer.addr, phone: inv.customer.phone, charge: inv.delivery || 0, note: '' };
  const drivers = [...new Set([...DRIVERS, ...store.s.deliveries.map(x => x.driver).filter(Boolean)])];
  S.dvEdit = { id: d ? d.id : null, invoiceId: inv.id };
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Delivery')}">${mhead(`<span class="kpi-ic" style="--k:var(--acc)">${ic('truck')}</span>`, t(d ? 'Edit delivery' : 'Add delivery'), `${inv.no} · ${esc(cName(inv.customer))}`)}
    <div class="mb"><div class="f2 plain"><label class="fld">${t('Date')}<input id="vd" type="date" value="${v.date}"></label><label class="fld">${t('Time')}<select id="vs">${SLOTS.map(x => `<option value="${x}" ${v.slot === x ? 'selected' : ''}>${t(x)}</option>`).join('')}</select></label>
      <label class="fld">${t('Driver / vehicle')}<input id="vr" list="vdr" value="${esc(v.driver)}"></label><label class="fld">${t('Delivery charge')} ৳<input id="vc" inputmode="decimal" value="${v.charge || ''}"></label>
      <label class="fld" style="grid-column:1/-1">${t('Deliver to')}<input id="va" value="${esc(v.address || '')}"></label><label class="fld">${t('Customer mobile')}<input id="vp" inputmode="tel" value="${esc(v.phone || '')}"></label><label class="fld">${t('Note for the driver')}<input id="vn" value="${esc(v.note || '')}"></label></div>
      <datalist id="vdr">${drivers.map(x => `<option value="${esc(x)}">`).join('')}</datalist>${d ? `<div class="fld">${t('Status')}<div class="chips">${DV_ST.map(([k, l]) => `<button class="chip ${d.status === k ? 'on' : ''}" data-vst="${k}">${t(l)}</button>`).join('')}</div></div>` : ''}
      <p class="muted" style="margin:0">${t('The delivery charge is added to the invoice total.')}</p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="dv-save">${ic('check')}${t('Save delivery')}</button></div></div>`, '', $('#ov').hidden ? '#ov' : '#ov2');
}
