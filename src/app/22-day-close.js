/* ================= day close ================= */
PAGES.close = function () {
  const date = S.cdate || isoDay(), scope = S.cscope, bizs = scope === 'both' ? ['timber', 'furniture'] : [scope];
  const invs = store.s.invoices.filter(i => bizs.includes(i.biz)), todays = invs.filter(i => i.date === date && live(i));
  const rows = bizs.map(b => { const l = todays.filter(i => i.biz === b), sales = l.reduce((a, i) => a + totals(i).total, 0), paidSame = l.reduce((a, i) => a + i.payments.filter(p => p.date === date).reduce((s, p) => s + p.amount, 0), 0); return { b, n: l.length, sales, credit: sales - paidSame }; });
  const recv = {}; METHODS.forEach(m => recv[m] = { now: 0, old: 0 });
  invs.forEach(i => i.payments.forEach(p => { if (p.date === date) recv[p.method][i.date === date ? 'now' : 'old'] += p.amount; }));
  const exps = store.expenses(date, date).filter(e => scope === 'both' || e.biz === scope || e.biz === 'both'), expAmt = e => expShare(e, scope);
  const supCash = store.s.purchases.filter(p => bizs.includes(p.biz)).reduce((a, p) => a + p.payments.filter(x => x.date === date && x.method === 'Cash').reduce((s2, x) => s2 + x.amount, 0), 0);
  const expCash = exps.filter(e => e.method === 'Cash').reduce((a, e) => a + expAmt(e), 0), cashIn = recv.Cash.now + recv.Cash.old, drawCash = (store.s.draws || []).filter(d => d.date === date && d.method === 'Cash' && (scope === 'both' || d.biz === scope || d.biz === 'both')).reduce((a, d) => a + d.amount, 0), cashOut = expCash + supCash + drawCash;
  const saved = store.s.closings.find(c => c.date === date && c.scope === scope), prevC = store.s.closings.filter(c => c.scope === scope && c.date < date).sort((a, b) => b.date.localeCompare(a.date))[0];
  const opening = saved ? saved.opening : prevC ? prevC.counted : 10000, counted = saved ? saved.counted : '';
  S.closeCalc = { cashIn, cashOut, date, scope };
  const tot = r => r.reduce((a, x) => a + x, 0);
  const scopeL = scope === 'both' ? t('Both businesses') : bizShort(scope);
  return `<div class="print-h"><h2>${t('Day close report')}</h2><p>${dayName(new Date(date + 'T12:00').getDay())}, ${dateT(date)} · ${scopeL} · ${S.ui === 'bn' ? 'মেসার্স চনপাড়া' : 'M/S Chanpara'}</p></div>
    <div class="toolbar noprint"><label class="fs" style="max-width:200px">${ic('cal')}<input id="cdt" type="date" value="${date}" max="${isoDay()}" aria-label="${t('Date')}"></label>
      <div class="chips">${[['both', 'Both businesses'], ['timber', bizShort('timber')], ['furniture', bizShort('furniture')]].map(([k, l]) => `<button class="chip ${scope === k ? 'on' : ''}" data-cs="${k}">${t(l)}</button>`).join('')}</div><span class="sp"></span><button class="btn" data-act="sum-open">${ic('wa')}${t('Send summary')}</button><button class="btn" data-act="print-page">${ic('print')}${t('Print report')}</button></div>
    <section class="close"><div style="display:grid;gap:18px">
      <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Sales')}</h2><p>${t('Invoices made on this day')}</p></div></div>
        <table class="ctab"><thead><tr><th>${t('Business')}</th><th>${t('Invoices')}</th><th>${t('Sales')}</th><th>${t('Sold on credit')}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${bizShort(r.b)}</td><td>${r.n}</td><td>${money(r.sales)}</td><td>${money(r.credit)}</td></tr>`).join('')}</tbody>
        ${rows.length > 1 ? `<tfoot><tr><td>${t('Total')}</td><td>${tot(rows.map(r => r.n))}</td><td>${money(tot(rows.map(r => r.sales)))}</td><td>${money(tot(rows.map(r => r.credit)))}</td></tr></tfoot>` : ''}</table></div>
      <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Money received')}</h2><p>${t("Today's sales plus old dues")}</p></div></div>
        <table class="ctab"><thead><tr><th>${t('Method')}</th><th>${t("Today's sales")}</th><th>${t('Old dues')}</th><th>${t('Total')}</th></tr></thead><tbody>${METHODS.map(m => `<tr><td><span class="who" style="gap:8px"><span class="mi sm" style="--m:${METH[m].c}">${ic(METH[m].ic)}</span>${methT(m)}</span></td><td>${money(recv[m].now)}</td><td>${money(recv[m].old)}</td><td><b>${money(recv[m].now + recv[m].old)}</b></td></tr>`).join('')}</tbody>
        <tfoot><tr><td>${t('Total')}</td><td>${money(tot(METHODS.map(m => recv[m].now)))}</td><td>${money(tot(METHODS.map(m => recv[m].old)))}</td><td>${money(tot(METHODS.map(m => recv[m].now + recv[m].old)))}</td></tr></tfoot></table></div>
      <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Expenses paid')}</h2><p>${scope === 'both' ? '' : t('Shared expenses counted at half')}</p></div><button class="btn sm noprint" data-act="add-expense">${ic('plus')}${t('Add expense')}</button></div>
        <table class="ctab"><tbody>${exps.map(e => `<tr><td>${t((EXC[e.cat] || EXC.other)[0])}<small class="muted"> · ${esc(e.note || '')}</small></td><td>${methT(e.method)}</td><td><b>${money(expAmt(e))}</b></td></tr>`).join('') || `<tr><td class="muted">${t('No expenses on this day.')}</td></tr>`}</tbody>
        ${exps.length ? `<tfoot><tr><td>${t('Total')}</td><td></td><td>${money(exps.reduce((a, e) => a + expAmt(e), 0))}</td></tr></tfoot>` : ''}</table></div></div>
      <div style="display:grid;gap:18px;align-content:start">
      <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Cash box')}</h2><p>${t('Count the cash and compare')}</p></div>${saved ? `<span class="pill paid">${t('Saved')}</span>` : ''}</div>
        <div class="drawerc"><div class="dl"><span>${t('Opening cash')}</span><input id="cop" inputmode="decimal" value="${opening}" aria-label="${t('Opening cash')}"></div>
          <div class="dl"><span>+ ${t('Cash received')}</span><b>${money(cashIn)}</b></div><div class="dl"><span>− ${t('Cash expenses')}</span><b>${money(expCash)}</b></div>${supCash ? `<div class="dl"><span>− ${t('Paid to suppliers in cash')}</span><b>${money(supCash)}</b></div>` : ''}${drawCash ? `<div class="dl"><span>− ${t('Taken home by the owner')}</span><b>${money(drawCash)}</b></div>` : ''}
          <div class="dl eq"><span>${t('Cash that should be in the box')}</span><b id="cexp">${money(opening + cashIn - cashOut)}</b></div>
          <div class="dl"><span>${t('Cash you counted')}</span><input id="ccn" inputmode="decimal" value="${counted}" placeholder="0" aria-label="${t('Cash you counted')}"></div>
          <div id="cdiff"></div>
          <label class="fld">${t('Note')}<input id="cno" value="${esc(saved ? saved.note || '' : '')}" placeholder="${t('e.g. ৳500 given to the driver for fuel')}"></label>
          <button class="btn pri noprint" data-act="close-save">${ic('check')}${t(saved ? 'Update day close' : 'Save day close')}</button></div></div>
      <div class="card noprint"><div class="sec-h"><div><h2 class="h3">${t('Recent day closes')}</h2></div></div><table class="ctab"><thead><tr><th>${t('Date')}</th><th>${t('Expected')}</th><th>${t('Counted')}</th><th>${t('Difference')}</th></tr></thead><tbody>
        ${store.s.closings.filter(c => c.scope === scope).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7).map(c => `<tr><td>${dateT(c.date)}</td><td>${money(c.expected)}</td><td>${money(c.counted)}</td><td style="color:var(--${c.counted - c.expected < 0 ? 'bad' : c.counted - c.expected > 0 ? 'warn' : 'good'})">${c.counted - c.expected > 0 ? '+' : ''}${money(c.counted - c.expected).replace('৳-', '−৳')}</td></tr>`).join('') || `<tr><td class="muted" colspan="4">${t('No day closes saved yet.')}</td></tr>`}</tbody></table></div></div></section>`;
};
function closeCalc() {
  const k = S.closeCalc; if (!k || !$('#cop')) return;
  const exp = n0($('#cop').value) + k.cashIn - k.cashOut, cv = $('#ccn').value.trim(), d = n0(cv) - exp;
  $('#cexp').textContent = money(exp);
  $('#cdiff').innerHTML = cv === '' ? '' : `<div class="diff ${d === 0 ? 'ok' : d < 0 ? 'short' : 'over'}"><span>${t(d === 0 ? 'Cash matches' : d < 0 ? 'Cash is short' : 'Extra cash')}</span><span>${money(Math.abs(d))}</span></div>`;
  return { expected: exp, counted: n0(cv) };
}
