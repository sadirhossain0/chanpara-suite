/* ================= home: four figures, quick work, the week and today's to-do ================= */
function homeTodo(ws) {
  const today = isoDay(), todo = [];
  store.s.deliveries.filter(d => d.date <= today && d.status !== 'delivered').sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot)).forEach(d => { const inv = store.s.invoices.find(i => i.id === d.invoiceId); if (!inv || ws) return;
    todo.push(`<div class="td">${ic('truck')}<span><b>${t(d.status === 'out' ? 'On the way: {x}' : 'Deliver to {x}', { x: esc(isWalkIn(inv.customer.name) ? t('Walk-in customer') : cName(inv.customer)) })}</b><small>${d.date < today ? `<em class="late">${t('Late')}</em> · ` : ''}${t(d.slot)} · ${esc(d.address || '')} · ${inv.no}</small></span><button class="btn sm ${d.status === 'scheduled' ? 'pri' : ''}" data-act="dv-next" data-id="${d.id}">${t(d.status === 'scheduled' ? 'Out for delivery' : 'Mark delivered')}</button></div>`); });
  if (S.biz === 'timber') store.s.jobs.filter(j => j.status === 'ready').forEach(j => todo.push(`<div class="td">${ic('saw')}<span><b>${t('{x} can pick up their timber', { x: esc(cName(j.customer)) })}</b><small>${j.no} · ${num(j.cft)} ${unitT('CFT')}</small></span><button class="btn sm" data-act="job-tell" data-id="${j.id}">${ic('wa')}${t('Tell customer')}</button></div>`));
  store.s.orders.filter(o => o.status !== 'done' && o.status !== 'ready' && o.due <= plus(today, 2)).forEach(o => todo.push(`<div class="td">${ic('hammer')}<span><b>${esc(o.title)}</b><small>${o.due < today ? `<em class="late">${t('Late')}</em> · ` : ''}${t('Ready by {d}', { d: dateT(o.due) })} · ${esc(o.carpenter || '')} · ${o.no}</small></span><button class="btn sm" data-act="wo-sheet" data-id="${o.id}">${ic('print')}${t('Job sheet')}</button></div>`));
  if (!ws) store.s.quotes.filter(q => q.status === 'open' && q.biz === S.biz && q.valid >= today && q.valid <= plus(today, 3)).forEach(q => todo.push(`<div class="td">${ic('file')}<span><b>${t('Follow up quote {n}', { n: q.no })}</b><small>${esc(cName(q.customer))} · ${t('Valid until')} ${dateT(q.valid)}</small></span><button class="btn sm" data-quote="${q.id}">${t('Open')}</button></div>`));
  const low = store.stats(S.biz).low.length;
  if (low && !ws) todo.push(`<div class="td">${ic('alert')}<span><b>${t('{n} items running low', { n: low })}</b><small>${t('Order more or receive stock')}</small></span><a class="btn sm" href="#stock">${t('Stock')}</a></div>`);
  return todo;
}
function weekCard() {
  if (!ownerRole()) return '';
  if (!ownerOpen()) return `<section class="card wkcard"><small>${t('Sales this week')}</small><b>৳ ••••••</b><p class="muted sm" style="margin:6px 0 12px">${t('Only the owner can see money totals.')}</p><a class="btn sm ownbtn" href="#overview">${ic('lock')}${t('Owner section')}</a></section>`;
  const sr = store.stats(S.biz).series, wk = sr.slice(-7), before = sr.slice(0, 7), sum = a => a.reduce((s, d) => s + d.total, 0), now = sum(wk), prev = sum(before);
  const pct = prev ? Math.round((now - prev) / prev * 100) : 0, mx = Math.max(1, ...wk.map(d => d.total));
  return `<section class="card wkcard"><div class="wkh"><small>${t('Sales this week')}</small><a class="lnk ownbtn" href="#overview">${ic('unlock')}${t('Owner section')}</a></div><b>${money(now)}</b>${prev ? `<span class="${pct >= 0 ? 'up' : 'down'}">${pct >= 0 ? '▲' : '▼'} ${t('{n}% on last week', { n: Math.abs(pct) })}</span>` : ''}
    <div class="wk">${wk.map((d, i) => `<div class="${i === wk.length - 1 ? 'hi' : ''}" title="${dateT(d.day)}: ${money(d.total)}"><i style="height:${Math.max(4, Math.round(d.total / mx * 100))}%"></i><small>${dayName(new Date(d.day + 'T12:00').getDay(), true)}</small></div>`).join('')}</div></section>`;
}
PAGES.home = function () {
  const bd = badges(), ws = roleNow() === 'workshop', own = ownerOpen() && !ws, st = store.stats(S.biz);
  const tile = (href, icn, label, sub, cls = '', act = '') => `<${href ? `a href="#${href}"` : `button data-act="${act}"`} class="act ${cls}">${ic(icn)}<b>${label}</b><small>${sub || '&nbsp;'}</small></${href ? 'a' : 'button'}>`;
  const kpi = (l, v, s, k, icn, href) => `<a class="card kpi" href="#${href}" style="text-decoration:none;color:inherit"><div class="kpi-top"><span class="kpi-ic" style="--k:${k}">${ic(icn)}</span></div><div class="kpi-l">${l}</div><div class="kpi-v">${v}</div><div class="kpi-s">${s}</div></a>`;
  const lowNames = st.low.slice(0, 2).map(it => iName(it)).join(', ');
  const kpis = `<section class="kpis">${own ? kpi(t("Today's sales"), money(st.today), t('{n} invoices', { n: st.todayN }), 'var(--amb)', 'cash', 'invoices') : kpi(t('Invoices today'), num(st.todayN), t('made so far'), 'var(--amb)', 'file', 'invoices')}
    ${own ? kpi(t('To collect'), money(st.due), t('{n} customers', { n: bd.customers }), 'var(--bad)', 'wallet', 'customers') : kpi(t('Deliveries'), num(bd.deliveries), t('to do today'), 'var(--tim)', 'truck', 'deliveries')}
    ${kpi(t(navLabel('jobs')), num(bd.jobs || 0), t(S.biz === 'timber' ? 'ready for pickup' : 'due in the next 2 days'), 'var(--good)', navIcon('jobs'), 'jobs')}
    ${kpi(t('Low stock'), t('{n} items', { n: st.low.length }), lowNames ? esc(lowNames) : t('All good'), 'var(--warn)', 'alert', 'stock')}</section>`;
  const acts = `<section class="acts">${ws ? tile('jobs', navIcon('jobs'), t(navLabel('jobs')), t('{n} need attention', { n: bd.jobs || 0 }), 'main') + tile('stock', 'box', t('Stock'), t('Check or receive stock'))
    : tile('sell', 'plus', t('New sale'), t('Make a bill'), 'main') + tile('customers', 'wallet', t('Collect a due'), bd.customers ? t('{n} customers owe money', { n: bd.customers }) : '') + tile('jobs', navIcon('jobs'), t(navLabel('jobs')), bd.jobs ? t('{n} need attention', { n: bd.jobs }) : '')
      + tile('deliveries', 'truck', t('Deliveries'), bd.deliveries ? t('{n} to do today', { n: bd.deliveries }) : t('Nothing due today')) + tile('stock', 'recv', t('Stock'), t('Check or receive stock')) + tile('', 'search', t('Search'), t('Customer, invoice, item, setting…'), '', 'search')}</section>`;
  const more = ws ? '' : `<div class="moretools"><span>${t('More tools')}</span><button data-act="go-quote">${ic('file')}${t('Make a quote')}</button><button data-act="scan-memo">${ic('image')}${t('Scan paper memo')}</button><a href="#logbook">${ic('ruler')}${t('Log book')}</a><a href="#catalogue">${ic('share')}${t('Price list')}</a></div>`;
  const todo = homeTodo(ws);
  const recent = ws ? '' : `<section class="card recent"><div class="sec-h"><h2 class="h3">${t('Recent invoices')}</h2><a class="lnk" href="#invoices">${t('All invoices')} ${ic('chev')}</a></div>${invTable(store.invoices(S.biz).slice(0, 5))}</section>`;
  return `<div class="homeg"><div class="hmain">${kpis}${acts}${more}${recent}</div>
    <aside class="hrail">${ws ? '' : weekCard()}<section class="card todocard"><div class="sec-h"><h2 class="h3">${t("Today's to-do")}</h2>${todo.length ? `<span class="hcount">${num(todo.length)}</span>` : ''}</div><div class="todo">${todo.join('') || `<p class="empty">${t('Nothing pending.')}</p>`}</div></section></aside></div>`;
};
