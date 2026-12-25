/* ================= day summary for the owner's WhatsApp ================= */
const DAYN = { en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'] };
const sumOf = (list, f) => list.reduce((a, x) => a + (+f(x) || 0), 0);
function dayFacts(date, scope) {
  const bizs = scope === 'both' ? ['timber', 'furniture'] : [scope];
  const invs = store.s.invoices.filter(i => bizs.includes(i.biz)), todays = invs.filter(i => i.date === date && live(i));
  const per = bizs.map(b => { const l = todays.filter(i => i.biz === b), sales = sumOf(l, i => totals(i).total), same = sumOf(l, i => sumOf(i.payments.filter(p => p.date === date), p => p.amount)); return { b, n: l.length, sales, credit: sales - same }; });
  const recv = {}; let fromSales = 0, oldDues = 0;
  invs.forEach(i => i.payments.forEach(p => { if (p.date !== date) return; recv[p.method] = (recv[p.method] || 0) + p.amount; if (i.date === date) fromSales += p.amount; else oldDues += p.amount; }));
  const exps = store.expenses(date, date).filter(e => scope === 'both' || e.biz === scope || e.biz === 'both'), expBy = {};
  exps.forEach(e => { expBy[e.cat] = (expBy[e.cat] || 0) + expShare(e, scope); });
  const purs = store.s.purchases.filter(p => bizs.includes(p.biz));
  const supPaid = sumOf(purs, p => sumOf(p.payments.filter(x => x.date === date), x => x.amount)), bought = sumOf(purs.filter(p => p.date === date), p => store.purchaseTotal(p));
  const dl = store.s.deliveries.filter(d => bizs.includes(d.biz) && d.date === date);
  const low = bizs.flatMap(b => store.items(b).filter(i => !i.service && i.stock <= i.reorder)).sort((a, b) => a.stock / (a.reorder || 1) - b.stock / (b.reorder || 1));
  return {
    date, scope, bizs, per, sales: sumOf(per, r => r.sales), n: sumOf(per, r => r.n), credit: sumOf(per, r => r.credit), gp: grossProfit(todays),
    recv, received: fromSales + oldDues, oldDues, expBy, spent: sumOf(Object.values(expBy), v => v), supPaid, bought, drawn: sumOf((store.s.draws || []).filter(d => d.date === date && (scope === 'both' || d.biz === scope || d.biz === 'both')), d => d.amount),
    closing: store.s.closings.find(c => c.date === date && c.scope === scope),
    delivered: dl.filter(d => d.status === 'delivered').length, notDelivered: dl.filter(d => d.status !== 'delivered').length,
    jobsReady: bizs.includes('timber') ? store.s.jobs.filter(j => j.status === 'ready').length : 0,
    ordersDue: bizs.includes('furniture') ? store.s.orders.filter(o => o.status !== 'done' && o.due <= plus(date, 1)).length : 0,
    quotes: store.s.quotes.filter(q => bizs.includes(q.biz) && q.date === date).length,
    low, owed: sumOf(invs, i => totals(i).due)
  };
}
function daySummaryText(f, lang) {
  const bn = lang === 'bn', M = v => bn ? toBn(money(v)) : money(v), N = v => bn ? toBn(v) : String(v), tr = s => bn ? (UIBN[s] || s) : s;
  const bizL = b => bn ? BIZ[b].shortBn : BIZ[b].shortEn, meth = m => bn ? (METHOD_BN[m] || m) : m;
  const scopeL = f.scope === 'both' ? (bn ? 'দুই ব্যবসা' : 'Both businesses') : bizL(f.scope);
  const L = [], c = f.closing;
  L.push(bn ? '*মেসার্স চনপাড়া · দিনের হিসাব*' : '*M/S Chanpara · Day summary*');
  L.push(`${DAYN[lang][new Date(f.date + 'T12:00').getDay()]}, ${fmtDate(f.date, lang)} · ${scopeL}`, '');
  L.push(bn ? `*বিক্রি: ${M(f.sales)}* (${N(f.n)}টি মেমো)` : `*Sales: ${M(f.sales)}* (${f.n} invoice${f.n === 1 ? '' : 's'})`);
  if (f.per.length > 1) L.push(f.per.map(r => `${bizL(r.b)} ${M(r.sales)} (${N(r.n)})`).join(' · '));
  if (f.credit > 0) L.push(bn ? `বাকিতে বিক্রি: ${M(f.credit)}` : `Sold on credit: ${M(f.credit)}`);
  if (f.sales) L.push(bn ? `মোট লাভ (মালের দাম বাদে): ${M(f.gp)}` : `Gross profit (after cost of goods): ${M(f.gp)}`);
  L.push('', bn ? `*টাকা জমা: ${M(f.received)}*` : `*Money received: ${M(f.received)}*`);
  const rm = METHODS.filter(m => f.recv[m]); if (rm.length) L.push(rm.map(m => `${meth(m)} ${M(f.recv[m])}`).join(' · '));
  if (f.oldDues) L.push(bn ? `এর মধ্যে পুরোনো বাকি আদায়: ${M(f.oldDues)}` : `Includes old dues collected: ${M(f.oldDues)}`);
  L.push('', bn ? `*খরচ: ${M(f.spent)}*` : `*Spent: ${M(f.spent)}*`);
  const ec = Object.entries(f.expBy).filter(([, v]) => v).sort((a, b) => b[1] - a[1]);
  if (ec.length) L.push(ec.map(([k, v]) => `${tr((EXC[k] || EXC.other)[0])} ${M(v)}`).join(' · '));
  if (f.supPaid) L.push(bn ? `সাপ্লায়ারকে পরিশোধ: ${M(f.supPaid)}` : `Paid to suppliers: ${M(f.supPaid)}`);
  if (f.drawn) L.push(bn ? `মালিক বাড়িতে নিয়েছেন: ${M(f.drawn)}` : `Taken home by the owner: ${M(f.drawn)}`);
  if (f.bought) L.push(bn ? `মাল কেনা হয়েছে: ${M(f.bought)}` : `Goods bought: ${M(f.bought)}`);
  L.push('', bn ? '*ক্যাশ বাক্স*' : '*Cash box*');
  if (c) {
    const d = c.counted - c.expected;
    L.push(bn ? `থাকার কথা ${M(c.expected)} · গোনা হয়েছে ${M(c.counted)}` : `Should be ${M(c.expected)} · Counted ${M(c.counted)}`);
    L.push(d === 0 ? (bn ? 'হিসাব মিলেছে ✓' : 'Cash matches ✓') : d < 0 ? (bn ? `⚠ ${M(-d)} কম` : `⚠ Short by ${M(-d)}`) : (bn ? `${M(d)} বেশি` : `Extra ${M(d)}`));
    if (c.note) L.push((bn ? 'নোট: ' : 'Note: ') + c.note);
  } else L.push(bn ? 'এখনো গোনা হয়নি' : 'Not counted yet');
  const todo = [];
  if (f.delivered || f.notDelivered) todo.push(bn ? `ডেলিভারি: ${N(f.delivered)}টি হয়েছে${f.notDelivered ? `, ${N(f.notDelivered)}টি বাকি` : ''}` : `Deliveries: ${f.delivered} done${f.notDelivered ? `, ${f.notDelivered} not yet` : ''}`);
  if (f.jobsReady) todo.push(bn ? `চেরাই কাঠ নেওয়ার অপেক্ষায়: ${N(f.jobsReady)}টি` : `Saw jobs waiting for pickup: ${f.jobsReady}`);
  if (f.ordersDue) todo.push(bn ? `কাল পর্যন্ত ডেলিভারির অর্ডার: ${N(f.ordersDue)}টি` : `Work orders due by tomorrow: ${f.ordersDue}`);
  if (f.quotes) todo.push(bn ? `কোটেশন দেওয়া হয়েছে: ${N(f.quotes)}টি` : `Quotes given: ${f.quotes}`);
  if (todo.length) L.push('', bn ? '*কাজ*' : '*Work*', ...todo);
  if (f.low.length) L.push('', (bn ? '*স্টক কম:* ' : '*Running low:* ') + f.low.slice(0, 5).map(i => `${bn ? i.bn : i.en} (${N(+i.stock.toFixed(1))} ${UNIT[i.unit] ? UNIT[i.unit][lang] : i.unit})`).join(', ') + (f.low.length > 5 ? (bn ? ` আরও ${N(f.low.length - 5)}টি` : ` +${f.low.length - 5} more`) : ''));
  L.push('', (bn ? '*ক্রেতাদের কাছে মোট বাকি:* ' : '*Customers owe in total:* ') + M(f.owed));
  if (c && (c.by || c.at)) L.push('', bn ? `হিসাব বন্ধ হয়েছে${c.at ? ' ' + toBn(c.at) + '-এ' : ''}${c.by ? ' (' + c.by + ')' : ''}` : `Closed${c.at ? ' at ' + c.at : ''}${c.by ? ' by ' + c.by : ''}`);
  return L.join('\n');
}
function daySms(f, lang) { // short enough for one or two SMS
  const bn = lang === 'bn', M = v => bn ? toBn(money(v)) : money(v), c = f.closing, d = c ? c.counted - c.expected : 0;
  return bn ? `চনপাড়া ${fmtDate(f.date, 'bn')}: বিক্রি ${M(f.sales)} (${toBn(f.n)}টি), জমা ${M(f.received)}, খরচ ${M(f.spent)}${c ? d < 0 ? `, ক্যাশ ${M(-d)} কম` : d > 0 ? `, ক্যাশ ${M(d)} বেশি` : ', ক্যাশ মিলেছে' : ''}।`
    : `Chanpara ${fmtDate(f.date)}: sales ${M(f.sales)} (${f.n}), received ${M(f.received)}, spent ${M(f.spent)}${c ? d < 0 ? `, cash short ${M(-d)}` : d > 0 ? `, cash extra ${M(d)}` : ', cash matches' : ''}.`;
}
function summaryModal(date, scope, after) {
  S.sum = { date, scope, lang: PREFS.sumLang || 'bn' };
  const f = dayFacts(date, scope), scopeL = scope === 'both' ? t('Both businesses') : bizShort(scope);
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Day summary')}">${mhead(`<span class="kpi-ic" style="--k:#1F9D55">${ic('wa')}</span>`, t(after ? 'Day closed. Send the summary?' : 'Day summary'), `${dateT(date)} · ${scopeL} · ${t('Sales')} ${money(f.sales)}`)}
    <div class="mb"><div class="sw-row" style="padding:0"><label class="fld" style="flex:1">${t('Send to (WhatsApp number)')}<input id="sumto" inputmode="tel" value="${esc(PREFS.sumTo || '')}" placeholder="01XXX-XXXXXX"></label>
        <div class="seg2" style="align-self:end">${[['bn', 'বাংলা'], ['en', 'English']].map(([k, l]) => `<button data-sl="${k}" class="${S.sum.lang === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <label class="fld msgbox">${t('Message')}<textarea id="summsg" rows="12">${esc(daySummaryText(f, S.sum.lang))}</textarea></label>
      <div class="sendb"><button class="btn wa" data-act="sum-wa">${ic('wa')}<span><b>${t('WhatsApp')}</b><small>${t('full summary')}</small></span></button>
        <button class="btn" data-act="sum-sms">${ic('sms')}<span><b>${t('SMS')}</b><small>${t('short version')}</small></span></button>
        <button class="btn" data-act="sum-copy">${ic('file')}<span><b>${t('Copy')}</b><small>${t('paste anywhere')}</small></span></button></div>
      <p class="muted sm" id="sumstat">${t('WhatsApp opens with the summary ready. Tap send.')}</p></div>
    <div class="mf" style="justify-content:space-between"><label class="chk"><input type="checkbox" id="sumask" ${PREFS.sumAsk ? 'checked' : ''}> ${t('Ask after every day close')}</label><button class="btn" data-act="close">${t(after ? 'Not now' : 'Close')}</button></div></div>`);
}
