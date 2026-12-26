/* ================= home: "to-do first" - a quiet strip of figures, then one list of what needs doing today ================= */
// Big boxes, shortcut tiles, the week chart and recent invoices left Home: they live on Invoices, Reports and the owner Overview.
let HDUE = [];
const capF = x => x ? x[0].toUpperCase() + x.slice(1) : x;   // "morning" → "Morning" (Bangla is unchanged)   // customers shown with a "Remind" button, so the button can find them
function homeTodo(ws) {
  const today = isoDay(), todo = [];
  store.s.deliveries.filter(d => d.date <= today && d.status !== 'delivered').sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot)).forEach(d => { const inv = store.s.invoices.find(i => i.id === d.invoiceId); if (!inv || ws) return;
    todo.push(`<div class="td k-dv">${ic('truck')}<span><b>${t(d.status === 'out' ? 'On the way: {x}' : 'Deliver to {x}', { x: esc(isWalkIn(inv.customer.name) ? t('Walk-in customer') : cName(inv.customer)) })}</b><small>${d.date < today ? `<em class="late">${t('Late')}</em> · ` : ''}${capF(t(d.slot))} · ${esc(d.address || '')} · ${inv.no}</small></span><button class="btn sm ${d.status === 'scheduled' ? 'pri' : ''}" data-act="dv-next" data-id="${d.id}">${t(d.status === 'scheduled' ? 'Out for delivery' : 'Mark delivered')}</button></div>`); });
  if (S.biz === 'timber') store.s.jobs.filter(j => j.status === 'ready').forEach(j => todo.push(`<div class="td k-sw">${ic('saw')}<span><b>${t('{x} can pick up their timber', { x: esc(cName(j.customer)) })}</b><small>${j.no} · ${num(j.cft)} ${unitT('CFT')}</small></span><button class="btn sm" data-act="job-tell" data-id="${j.id}">${ic('wa')}${t('Tell customer')}</button></div>`));
  store.s.orders.filter(o => o.status !== 'done' && o.status !== 'ready' && o.due <= plus(today, 2)).forEach(o => todo.push(`<div class="td k-wo">${ic('hammer')}<span><b>${esc(o.title)}</b><small>${o.due < today ? `<em class="late">${t('Late')}</em> · ` : ''}${t('Ready by {d}', { d: dateT(o.due) })} · ${esc(o.carpenter || '')} · ${o.no}</small></span><button class="btn sm" data-act="wo-sheet" data-id="${o.id}">${ic('print')}${t('Job sheet')}</button></div>`));
  if (!ws) store.s.quotes.filter(q => q.status === 'open' && q.biz === S.biz && q.valid >= today && q.valid <= plus(today, 3)).forEach(q => todo.push(`<div class="td k-qt">${ic('file')}<span><b>${t('Follow up quote {n}', { n: q.no })}</b><small>${esc(cName(q.customer))} · ${t('Valid until')} ${dateT(q.valid)}</small></span><button class="btn sm" data-quote="${q.id}">${t('Open')}</button></div>`));
  HDUE = [];
  if (!ws && ownerOpen()) { HDUE = store.customers(S.biz).filter(c => c.due > 0 && !isWalkIn(c.name)).sort((a, b) => b.due - a.due).slice(0, 3);
    HDUE.forEach((c, k) => todo.push(`<div class="td k-du">${ic('wallet')}<span><b>${t('Collect from {x}', { x: esc(cName(c)) })}</b><small>${t('{m} due', { m: money(c.due) })}${c.phone ? ' · ' + esc(c.phone) : ''}</small></span><button class="btn sm" data-act="home-remind" data-k="${k}">${ic('wa')}${t('Remind')}</button></div>`)); }
  const low = store.stats(S.biz).low.length;
  if (low && !ws) todo.push(`<div class="td k-lo">${ic('alert')}<span><b>${t('{n} items running low', { n: low })}</b><small>${t('Order more or receive stock')}</small></span><a class="btn sm" href="#stock">${t('Stock')}</a></div>`);
  return todo;
}
// What was finished today: bills made and deliveries handed over.
function homeDone(ws) {
  const today = isoDay(), done = [], own = ownerOpen() && !ws;
  if (!ws) store.invoices(S.biz).filter(i => i.date === today && i.status !== 'cancelled').forEach(i => done.push(`<div class="td done" data-open="${i.id}">${ic('check')}<span><b>${t('Bill {n} for {x}', { n: i.no, x: esc(isWalkIn(i.customer.name) ? t('Walk-in customer') : cName(i.customer)) })}</b><small>${own ? money(totals(i).total) + ' · ' : ''}${totals(i).due > 0 ? t('on credit') : t('paid')}</small></span></div>`));
  if (!ws) store.s.deliveries.filter(d => d.status === 'delivered' && d.date === today).forEach(d => { const inv = store.s.invoices.find(i => i.id === d.invoiceId); if (inv) done.push(`<div class="td done">${ic('check')}<span><b>${t('Delivered to {x}', { x: esc(cName(inv.customer)) })}</b><small>${d.deliveredAt ? d.deliveredAt + ' · ' : ''}${inv.no}</small></span></div>`); });
  return done;
}
PAGES.home = function () {
  const bd = badges(), ws = roleNow() === 'workshop', own = ownerOpen() && !ws, st = store.stats(S.biz);
  const fig = (l, v, href, cls = '') => `<a class="hfig" href="#${href}"><span>${l}</span><b class="${cls}">${v}</b></a>`;
  const strip = `<div class="hstrip">${ws ? fig(t(navLabel('jobs')), num(bd.jobs || 0), 'jobs') + fig(t('Low stock'), t('{n} items', { n: st.low.length }), 'stock', st.low.length ? 'warn txt' : 'txt')
    : (own ? fig(t('Sales today'), money(st.today), 'invoices') + fig(t('To collect'), money(st.due), 'customers', st.due ? 'amb' : '') : fig(t('Invoices today'), num(st.todayN), 'invoices') + fig(t('Deliveries'), num(bd.deliveries || 0), 'deliveries'))
      + fig(t('Low stock'), t('{n} items', { n: st.low.length }), 'stock', st.low.length ? 'warn txt' : 'txt')}
    ${ws ? '' : `<span class="hstrip-x"><button class="btn sm" data-act="scan-memo">${ic('image')}${t('Scan memo')}</button><button class="btn sm" data-act="go-quote">${ic('file')}${t('Quote')}</button></span>`}</div>`;
  const todo = homeTodo(ws), done = homeDone(ws), tab = S.htab === 'done' ? 'done' : 'todo', list = tab === 'done' ? done : todo;
  const seg = `<div class="seg2 htabs" role="tablist">${[['todo', 'To do', todo.length], ['done', 'Finished', done.length]].map(([k, l, n]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-act="htab" data-k="${k}">${t(l)} <span class="hcount">${num(n)}</span></button>`).join('')}</div>`;
  const empty = tab === 'done' ? t('Nothing finished yet today.') : t('All done for today.');
  return `<div class="hhome">${strip}<section class="card htoday"><div class="sec-h"><h2 class="h3">${t('Today')}</h2>${seg}</div>
    <div class="todo">${list.join('') || `<p class="empty">${empty}</p>`}</div></section></div>`;
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  if (a.dataset.act === 'htab') { S.htab = a.dataset.k; render(); }
  if (a.dataset.act === 'home-remind') { const cu = HDUE[+a.dataset.k]; if (!cu) return;
    waBn(cu.phone, `প্রিয় ${cu.nameBn || toBangla(cu.name)},\n${BIZ[S.biz].bn}-এ আপনার বাকি ${toBn(money(cu.due))}। সুবিধামতো সময়ে পরিশোধ করার অনুরোধ রইল।\nধন্যবাদ। মোবাঃ ${toBn(OWNER.mobile)}`); }
});
