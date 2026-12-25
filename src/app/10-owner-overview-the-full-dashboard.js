/* ================= owner overview (the full dashboard) ================= */
PAGES.overview = function () {
  const b = BIZ[S.biz], s = store.stats(S.biz), today = isoDay(), month = today.slice(0, 7);
  const yest = s.series[s.series.length - 2].total, dl = yest ? (s.today - yest) / yest : null;
  const delta = dl === null ? `<span class="delta flat">${t('New today')}</span>` : `<span class="delta ${dl >= 0 ? 'up' : 'down'}">${ic(dl >= 0 ? 'up' : 'down')}${Math.abs(Math.round(dl * 100))}%</span>`;
  const hr = new Date().getHours(), greet = hr < 12 ? 'শুভ সকাল' : hr < 16 ? 'শুভ দুপুর' : hr < 19 ? 'শুভ সন্ধ্যা' : 'শুভ রাত্রি';
  const inv = store.invoices(S.biz), minv = inv.filter(i => live(i) && i.date.startsWith(month));
  const billed = minv.reduce((a, i) => a + totals(i).total, 0), got = minv.reduce((a, i) => a + totals(i).paid, 0);
  const stocked = store.items(S.biz).filter(i => !i.service), healthy = stocked.filter(i => i.stock > i.reorder).length;
  const value = stocked.reduce((a, i) => a + Math.max(0, i.stock) * i.rate, 0);
  let cum = 0; const cumS = s.series.map(d => (cum += d.total));
  const kpi = (k, icn, label, val, sub, extra, foot) => `<div class="card kpi" style="--k:${k}"><div class="kpi-top"><span class="kpi-ic">${ic(icn)}</span>${extra || ''}</div><div class="kpi-l">${label}</div><div class="kpi-v">${val}</div><div class="kpi-s">${sub}</div>${foot}</div>`;
  const pm = {}; inv.forEach(i => i.payments.forEach(p => { if (p.date.startsWith(month)) pm[p.method] = (pm[p.method] || 0) + p.amount; }));
  const pmTot = Object.values(pm).reduce((a, v) => a + v, 0), pmMax = Math.max(1, ...Object.values(pm));
  const top = {}; minv.forEach(i => i.lines.forEach(l => { if (!l.itemId) return; const x = top[l.itemId] || (top[l.itemId] = { qty: 0, rev: 0 }); x.qty += l.qty; x.rev += lineAmt(l); }));
  const tops = Object.entries(top).sort((a, c) => c[1].rev - a[1].rev).slice(0, 5), topMax = tops.length ? tops[0][1].rev : 1;
  const low = s.low.slice(0, 5), dues = store.customers(S.biz).filter(c => c.due > 0).sort((a, c) => c.due - a.due).slice(0, 5);
  const dToday = store.s.deliveries.filter(d => d.date === today), dOut = dToday.filter(d => d.status === 'out').length, dLeft = dToday.filter(d => d.status === 'scheduled').length;
  const jobsTxt = S.biz === 'timber'
    ? (() => { const w = store.s.jobs.filter(j => j.status === 'received' || j.status === 'sawing').length, r = store.s.jobs.filter(j => j.status === 'ready').length; return [t('Saw jobs'), t('{a} in progress · {b} ready for pickup', { a: w, b: r })]; })()
    : (() => { const o = store.s.orders.filter(x => x.status !== 'done'), soon = o.filter(x => x.due <= plus(today, 2)).length; return [t('Workshop'), t('{a} orders in work · {b} due in 2 days', { a: o.length, b: soon })]; })();
  const exToday = store.expenses(today, today).reduce((a, e) => a + e.amount, 0);
  return `
  <section class="hero"><span class="o1"></span>
    <div><div class="hero-greet">${greet} <span>${dayName(new Date().getDay())}, ${dateT(today)}</span></div>
      <h2>${S.ui === 'bn' ? b.bn : b.en}</h2>
      <p>${t('Sold {a} today on {n} invoices. Received {b}.', { a: `<b>${money(s.today)}</b>`, n: s.todayN, b: `<b>${money(s.collectedToday)}</b>` })}${s.low.length ? ' ' + t('{n} items need restocking.', { n: s.low.length }) : ''}</p>
      <div class="hero-act"><a class="btn pri big" href="#reports">${ic('trend')}${t('Reports')}</a><button class="btn glass big" data-act="add-expense">${ic('receipt')}${t('Add expense')}</button><a class="btn glass big" href="#close">${ic('register')}${t('Day close')}</a></div></div>
    ${bizPic(S.biz)}
  </section>
  <section class="today3">
    <a class="card tcard" href="#deliveries" style="--k:var(--acc)"><span class="ti">${ic('truck')}</span><span><b>${t('Deliveries today')}</b><small>${t('{a} on the way · {b} still to go', { a: dOut, b: dLeft })}</small></span><span class="go">${ic('chev')}</span></a>
    <a class="card tcard" href="#jobs" style="--k:var(--gold2)"><span class="ti">${ic(S.biz === 'timber' ? 'saw' : 'hammer')}</span><span><b>${jobsTxt[0]}</b><small>${jobsTxt[1]}</small></span><span class="go">${ic('chev')}</span></a>
    <a class="card tcard" href="#expenses" style="--k:var(--bad)"><span class="ti">${ic('receipt')}</span><span><b>${t('Expenses today')}</b><small>${money(exToday)} · ${t('both businesses')}</small></span><span class="go">${ic('chev')}</span></a>
  </section>
  <section class="kpis">
    ${kpi('var(--acc)', 'trend', t('Sales today'), money(s.today), t('{n} invoices · yesterday {a}', { n: s.todayN, a: money(yest) }), delta, spark(s.series.map(d => d.total)))}
    ${kpi('var(--gold2)', 'layers', t('Sales this month'), money(s.month), t('{n} invoices so far', { n: s.monthN }), '', spark(cumS))}
    ${kpi('var(--bad)', 'wallet', t('Money to collect'), money(s.due), t('{n} unpaid invoices', { n: s.dueN }), '', `<div class="meterk"><div class="bar"><i style="width:${billed ? got / billed * 100 : 0}%"></i><i style="flex:1"></i></div><small><span>${t('{p}% of this month collected', { p: billed ? Math.round(got / billed * 100) : 0 })}</span></small></div>`)}
    ${kpi('var(--good)', 'box', t('Stock value'), money(value), t('{n} items at selling price', { n: stocked.length }), s.low.length ? `<span class="delta down">${ic('alert')}${t('{n} low', { n: s.low.length })}</span>` : '', `<div class="meterk"><div class="bar"><i style="width:${stocked.length ? healthy / stocked.length * 100 : 0}%"></i><i style="flex:1"></i></div><small><span>${t('{a} of {b} well stocked', { a: healthy, b: stocked.length })}</span></small></div>`)}
  </section>
  <section class="g-main">
    <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Sales, last 14 days')}</h2><p>${t('Both businesses, day by day')}</p></div><div class="legend"><span><i style="background:var(--tim)"></i>${t('Timber')} <b>${money(store.stats('timber').series.reduce((a, d) => a + d.total, 0))}</b></span><span><i style="background:var(--fur)"></i>${t('Furniture')} <b>${money(store.stats('furniture').series.reduce((a, d) => a + d.total, 0))}</b></span></div></div>
      <div class="chartbox"><div class="chart" id="chart">${areaChart()}</div><div class="ctip" id="ctip" hidden></div></div></div>
    <div class="card"><div class="sec-h"><div><h2 class="h3">${t('How customers paid')}</h2><p>${t('This month')}, ${bizShort(S.biz)}</p></div></div>
      <div class="mix">${METHODS.map(m => `<div class="mrow"><span class="mi" style="--m:${METH[m].c}">${ic(METH[m].ic)}</span><b>${methT(m)}</b><span class="v">${money(pm[m] || 0)}</span><span class="bar"><i style="width:${(pm[m] || 0) / pmMax * 100}%"></i></span></div>`).join('')}
        <div class="tot"><span>${t('Received this month')}</span><b>${money(pmTot)}</b></div></div></div>
  </section>
  <section class="g-3">
    <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Best sellers')}</h2><p>${t('This month by sales value')}</p></div><a class="lnk" href="#reports">${t('Reports')} ${ic('chev')}</a></div><div class="list">${tops.length ? tops.map(([id, x]) => { const it = store.item(id); return `<div class="li">${thumb(it)}<b>${esc(iName(it))}</b><span class="v">${money(x.rev)}</span><small>${t('{q} {u} sold', { q: num(x.qty), u: unitT(it.unit) })}</small><span class="bar"><i style="width:${x.rev / topMax * 100}%"></i></span></div>`; }).join('') : `<p class="empty">${t('No sales yet this month.')}</p>`}</div></div>
    <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Running low')}</h2><p>${t('At or below reorder level')}</p></div><a class="lnk" href="#stock">${t('Stock')} ${ic('chev')}</a></div><div class="list">${low.length ? low.map(it => `<div class="li">${thumb(it)}<b>${esc(iName(it))}</b><span class="v"><button class="btn sm" data-act="receive" data-id="${it.id}">${ic('recv')}${t('Receive')}</button></span><small>${it.stock <= 0 ? t('Out of stock') : t('{q} {u} left', { q: num(it.stock), u: unitT(it.unit) })}</small><span class="bar"><i class="${it.stock <= 0 ? 'out' : 'low'}" style="width:${Math.max(3, Math.min(100, it.stock / (it.reorder || 1) * 100))}%"></i></span></div>`).join('') : `<p class="empty">${t('Everything is well stocked.')}</p>`}</div></div>
    <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Waiting for payment')}</h2><p>${t('Customers with money due')}</p></div><a class="lnk" href="#customers">${t('All')} ${ic('chev')}</a></div><div class="list">${dues.length ? dues.map(c => `<div class="li"><span style="grid-row:span 2;display:grid;place-items:center">${avatar(c.name)}</span><b>${esc(cName(c))}</b><span class="v" style="color:var(--bad)">${money(c.due)}</span><small>${esc(c.phone)}</small></div>`).join('') : `<p class="empty">${t('Nobody owes money.')}</p>`}</div></div>
  </section>
  <section class="card"><div class="sec-h"><div><h2 class="h3">${t('Recent invoices')}</h2><p>${bizShort(S.biz)}</p></div><a class="lnk" href="#invoices">${t('All invoices')} ${ic('chev')}</a></div>${invTable(inv.slice(0, 6))}</section>`;
};
