/* ================= expenses ================= */
const EXC = { meals: ['Staff meals', 'meal', '#C2793A'], salary: ['Salary & wages', 'wallet', '#2F4A9E'], electricity: ['Electricity bill', 'bolt', '#C9A227'], rent: ['Rent', 'home', '#7A4FB8'], transport: ['Transport & fuel', 'truck', '#1A8C93'],
  repair: ['Machine & blade repair', 'tool', '#C2413A'], materials: ['Polish & materials', 'brush', '#8A5A2E'], tea: ['Tea & snacks', 'cup', '#9C7B4B'], phone: ['Phone & internet', 'phone', '#4F6B8A'], commission: ['Mistri commission', 'hammer', '#5E7A3A'], other: ['Other', 'more', '#6B6F80'] };
const expRange = () => { const to = isoDay(); if (S.er === 'month') return [to.slice(0, 8) + '01', to]; if (S.er === 'last') { const d = new Date(to.slice(0, 8) + '01T12:00'); d.setDate(0); const e = isoDay(d); return [e.slice(0, 8) + '01', e]; } return [plus(to, -89), to]; };
PAGES.expenses = function () {
  const [from, to] = expRange(), all = store.expenses(from, to), list = all.filter(e => S.ef === 'all' || e.biz === S.ef);
  const total = list.reduce((a, e) => a + e.amount, 0), byCat = {}; list.forEach(e => byCat[e.cat] = (byCat[e.cat] || 0) + e.amount);
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]), cmax = cats.length ? cats[0][1] : 1;
  const invIn = store.s.invoices.filter(i => i.date >= from && i.date <= to && (S.ef === 'all' || S.ef === 'both' || i.biz === S.ef)), salesIn = invIn.reduce((a, i) => a + totals(i).total, 0), gpIn = grossProfit(invIn);
  const cash = list.filter(e => e.method === 'Cash').reduce((a, e) => a + e.amount, 0);
  const bizL = b => b === 'both' ? t('Shared') : bizShort(b);
  return `<div class="toolbar"><div class="chips">${[['month', 'This month'], ['last', 'Last month'], ['90', 'Last 90 days']].map(([k, l]) => `<button class="chip ${S.er === k ? 'on' : ''}" data-er="${k}">${t(l)}</button>`).join('')}</div><span class="sp"></span><button class="btn pri" data-act="add-expense">${ic('plus')}${t('Add expense')}</button></div>
    <section class="kpis">
      <div class="card kpi flat" style="--k:var(--bad)"><div class="kpi-top"><span class="kpi-ic">${ic('receipt')}</span></div><div class="kpi-l">${t('Total expenses')}</div><div class="kpi-v">${money(total)}</div><div class="kpi-s">${t('{n} entries', { n: list.length })}</div></div>
      <div class="card kpi flat" style="--k:var(--acc)"><div class="kpi-top"><span class="kpi-ic">${ic('trend')}</span></div><div class="kpi-l">${t('Sales in the same period')}</div><div class="kpi-v">${money(salesIn)}</div><div class="kpi-s">${t('expenses are {p}% of sales', { p: salesIn ? Math.round(total / salesIn * 100) : 0 })}</div></div>
      <div class="card kpi flat" style="--k:var(--good)"><div class="kpi-top"><span class="kpi-ic">${ic('wallet')}</span></div><div class="kpi-l">${t('Profit after expenses')}</div><div class="kpi-v">${money(gpIn - total)}</div><div class="kpi-s">${t('gross profit minus expenses')}</div></div>
      <div class="card kpi flat" style="--k:var(--gold2)"><div class="kpi-top"><span class="kpi-ic">${ic('cash')}</span></div><div class="kpi-l">${t('Paid in cash')}</div><div class="kpi-v">${money(cash)}</div><div class="kpi-s">${t('taken from the cash box')}</div></div></section>
    <div class="chips">${[['all', 'All'], ['timber', bizShort('timber')], ['furniture', bizShort('furniture')], ['both', 'Shared']].map(([k, l]) => `<button class="chip ${S.ef === k ? 'on' : ''}" data-ef="${k}">${t(l)}<em>${all.filter(e => k === 'all' || e.biz === k).length}</em></button>`).join('')}</div>
    <section class="exgrid">
      <div class="card"><div class="tblw"><table class="tbl"><thead><tr><th>${t('Date')}</th><th>${t('Expense')}</th><th class="hide-s">${t('For')}</th><th class="hide-s">${t('Paid by')}</th><th class="r">${t('Amount')}</th><th><span class="vh">${t('Actions')}</span></th></tr></thead><tbody>
        ${list.slice(0, 80).map(e => { const c = EXC[e.cat] || EXC.other; return `<tr><td class="no" style="font-weight:600">${dateT(e.date)}</td><td><div class="who"><span class="eico" style="--c:${c[2]}">${ic(c[1])}</span><div><b>${t(c[0])}</b><small>${esc(e.note || '')}</small></div></div></td><td class="hide-s">${bizL(e.biz)}</td><td class="hide-s">${methT(e.method)}</td><td class="r amt">${money(e.amount)}</td><td class="r"><button class="rm" data-act="del-exp" data-id="${e.id}" aria-label="${t('Delete')}">${ic('trash')}</button></td></tr>`; }).join('') || `<tr><td colspan="6" class="empty">${t('No expenses yet.')}</td></tr>`}
      </tbody></table></div>${list.length > 80 ? `<p class="muted" style="padding:0 22px 16px">${t('Showing the latest 80 of {n}.', { n: list.length })}</p>` : ''}</div>
      <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Where the money goes')}</h2><p>${t('By category')}</p></div></div>
        <div class="mix">${cats.map(([k, v]) => { const c = EXC[k] || EXC.other; return `<div class="mrow"><span class="mi" style="--m:${c[2]}">${ic(c[1])}</span><b>${t(c[0])}</b><span class="v">${money(v)}</span><span class="bar"><i style="width:${v / cmax * 100}%"></i></span></div>`; }).join('') || `<p class="empty">${t('No expenses yet.')}</p>`}
        <div class="tot"><span>${t('Total')}</span><b>${money(total)}</b></div></div></div>
    </section>`;
};
function expenseModal() {
  S.newExp = { cat: 'meals', biz: 'both', method: 'Cash' };
  overlay(`<div class="modal wide" role="dialog" aria-modal="true" aria-label="${t('Add expense')}">${mhead(`<span class="kpi-ic" style="--k:var(--bad)">${ic('receipt')}</span>`, t('Add expense'), t('Meals, salary, bills, anything else'))}
    <div class="mb"><label class="fld bigamt">${t('Amount')} ৳<input id="xa" inputmode="decimal" autofocus placeholder="0"></label>
      <div class="fld">${t('What was it for?')}<div class="cats">${Object.entries(EXC).map(([k, c]) => `<button class="catb ${k === 'meals' ? 'on' : ''}" data-xc="${k}"><span class="eico" style="--c:${c[2]}">${ic(c[1])}</span>${t(c[0])}</button>`).join('')}</div></div>
      <div class="f2 plain"><label class="fld">${t('For which business')}<select id="xb"><option value="both">${t('Shared by both')}</option><option value="timber">${bizShort('timber')}</option><option value="furniture">${bizShort('furniture')}</option></select></label>
        <label class="fld">${t('Paid by')}<select id="xm">${METHODS.map(m => `<option value="${m}">${methT(m)}</option>`).join('')}</select></label>
        <label class="fld">${t('Date')}<input id="xd" type="date" value="${isoDay()}"></label><label class="fld">${t('Note')}<input id="xn" placeholder="${t('e.g. Lunch for 8 workers')}"></label></div><p class="berr" id="x-err" style="padding:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="exp-save">${ic('check')}${t('Save expense')}</button></div></div>`);
}
