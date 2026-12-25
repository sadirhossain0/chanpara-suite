/* ================= customers ================= */
let CUST = [];
PAGES.customers = function () {
  const cs = store.customers(S.biz).filter(c => !isWalkIn(c.name)).sort((a, b) => b.due - a.due || b.bought - a.bought), owing = cs.filter(c => c.due > 0), due = owing.reduce((a, c) => a + c.due, 0);
  const top = [...cs].sort((a, b) => b.bought - a.bought)[0];
  CUST = cs.filter(c => S.cf === 'all' || c.due > 0);
  return `<section class="kpis three">
      <div class="card kpi flat" style="--k:var(--bad)"><div class="kpi-top"><span class="kpi-ic">${ic('wallet')}</span></div><div class="kpi-l">${t('Total due from customers')}</div><div class="kpi-v">${money(due)}</div><div class="kpi-s">${t('{n} customers owe money', { n: owing.length })}</div></div>
      <div class="card kpi flat" style="--k:var(--acc)"><div class="kpi-top"><span class="kpi-ic">${ic('users')}</span></div><div class="kpi-l">${t('Regular customers')}</div><div class="kpi-v">${cs.length}</div><div class="kpi-s">${t('walk-in sales not counted')}</div></div>
      <div class="card kpi flat" style="--k:var(--gold2)"><div class="kpi-top"><span class="kpi-ic">${ic('trend')}</span></div><div class="kpi-l">${t('Biggest buyer')}</div><div class="kpi-v" style="font-size:21px">${top ? esc(cName(top)) : '–'}</div><div class="kpi-s">${top ? t('{a} in total', { a: money(top.bought) }) : ''}</div></div></section>
    <div class="toolbar"><div class="chips"><button class="chip ${S.cf === 'all' ? 'on' : ''}" data-cf="all">${t('All')}<em>${cs.length}</em></button><button class="chip ${S.cf === 'due' ? 'on' : ''}" data-cf="due">${t('Owes money')}<em>${owing.length}</em></button></div><span class="sp"></span><span class="muted">${t('Payments go to the oldest unpaid invoice first.')}</span></div>
    <section class="cgrid">${CUST.map((c, k) => `<article class="card ccard ${c.due ? 'owes' : ''}"><div class="who">${avatar(c.name)}<div><b>${esc(cName(c))}</b><small>${esc(c.phone)}${c.addr ? ' · ' + esc(S.ui === 'bn' ? (c.addrBn || toBangla(c.addr)) : c.addr) : ''}</small></div></div>
      <div class="cst"><div><small>${t('Invoices')}</small><b>${c.count}</b></div><div><small>${t('Bought')}</small><b>${short(c.bought)}</b></div><div class="${c.due ? 'due' : 'ok'}"><small>${t('Due')}</small><b>${c.due ? money(c.due) : t('Clear')}</b></div></div>${custLimitLine(c)}
      <div class="cact"><button class="btn sm" data-act="cust-inv" data-k="${k}">${ic('file')}${t('Invoices')}</button><button class="btn sm" data-act="cust-limit" data-k="${k}">${ic('lock')}${t('Limit')}</button>${c.due ? `<button class="btn sm" data-act="remind" data-k="${k}">${ic('wa')}${t('Remind')}</button><button class="btn pri sm" data-act="collect" data-k="${k}">${ic('wallet')}${t('Collect')}</button>` : ''}</div></article>`).join('') || `<p class="empty">${t('No customers here.')}</p>`}</section>`;
};
function collectModal(k) {
  const c = CUST[k];
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Collect payment')}">${mhead(avatar(c.name), t('Collect payment'), t('{x} owes {a}', { x: esc(cName(c)), a: money(c.due) }))}
    <div class="mb"><label class="fld">${t('Amount received')} ৳<input id="ca" inputmode="decimal" value="${c.due}" autofocus></label>
      <div class="fld">${t('Method')}<div class="meths" style="margin-top:2px">${METHODS.map((m, i) => `<button class="meth ${i ? '' : 'on'}" data-cm="${m}"><i style="--m:${METH[m].c}">${ic(METH[m].ic)}</i>${methT(m)}</button>`).join('')}</div></div>
      <label class="fld">TrxID<input id="ca-trx" placeholder="${t('bKash / Nagad only')}"></label>
      <p class="muted" style="margin:0">${t('It goes to the oldest unpaid invoice first.')}</p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="collect-ok" data-k="${k}">${ic('check')}${t('Record payment')}</button></div></div>`);
}
