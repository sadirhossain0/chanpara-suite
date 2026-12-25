/* ================= what goes into the Excel file ================= */
function xlRange(p) {
  const today = isoDay(), y = +today.slice(0, 4), m = today.slice(0, 7);
  const firstDate = () => [store.s.invoices, store.s.expenses, store.s.purchases].flat().reduce((a, r) => r.date < a ? r.date : a, today);
  const lastMonth = (() => { const d = new Date(today.slice(0, 7) + '-01T12:00'); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0, 7); })();
  const monthEnd = ym => { const d = new Date(ym + '-01T12:00'); d.setMonth(d.getMonth() + 1); d.setDate(0); return isoDay(d); };
  return p === 'month' ? [m + '-01', today] : p === 'lastmonth' ? [lastMonth + '-01', monthEnd(lastMonth)] : p === 'year' ? [y + '-01-01', today] : p === 'lastyear' ? [(y - 1) + '-01-01', (y - 1) + '-12-31'] : p === 'all' ? [firstDate(), today] : [S.xl.from || m + '-01', S.xl.to || today];
}
function excelSheets(from, to, scope, lang) {
  const bn = lang === 'bn', L = (e, b) => bn ? b : e, inP = d => d >= from && d <= to, bizs = scope === 'both' ? ['timber', 'furniture'] : [scope];
  const bizL = b => b === 'both' ? L('Both', 'উভয়') : bn ? BIZ[b].shortBn : BIZ[b].shortEn, meth = m => bn ? (METHOD_BN[m] || m) : m, tr = s => bn ? (UIBN[s] || s) : s;
  const cust = c => (bn ? c.nameBn : '') || c.name || '', addr = c => (bn ? c.addrBn : '') || c.addr || '';
  const unitL = u => UNIT[u] ? UNIT[u][lang] : (u || ''), itemL = it => it ? (bn ? it.bn : it.en) : '';
  const lineL = l => { const it = l.itemId && store.item(l.itemId); return it ? itemL(it) : (bn ? l.bn || l.en : l.en || l.bn) || ''; };
  const stL = (list, k) => { const f = list.find(s => s[0] === k); return f ? tr(f[1]) : k; };
  const C = (h, k = 's', w = 14, sum = false) => ({ h, k, w, sum });
  const invs = store.s.invoices.filter(i => bizs.includes(i.biz));
  const pInv = invs.filter(i => inP(i.date)).sort((a, b) => a.date.localeCompare(b.date) || a.no.localeCompare(b.no, undefined, { numeric: true }));
  const pExp = store.s.expenses.filter(e => inP(e.date) && (scope === 'both' || e.biz === scope || e.biz === 'both')).sort((a, b) => a.date.localeCompare(b.date));
  const purs = store.s.purchases.filter(p => bizs.includes(p.biz)), pPur = purs.filter(p => inP(p.date)).sort((a, b) => a.date.localeCompare(b.date));
  const supName = id => (store.s.suppliers.find(s => s.id === id) || {}).name || '';
  const staffOf = id => store.s.staff.find(s => s.id === id) || {};
  const sheets = [];

  // 1. summary
  const cols = bizs.length > 1 ? [...bizs, 'all'] : bizs;
  const by = (b, f) => b === 'all' ? f(null) : f(b);
  const inB = (b, x) => !b || x.biz === b;
  const expB = (b, e) => !b ? (scope === 'both' ? e.amount : expShare(e, scope)) : expShare(e, b);
  const R = (label, f, k = 'n') => [[label, 's'], ...cols.map(b => [by(b, f), k])];
  const salesOf = b => sumOf(pInv.filter(i => inB(b, i)), i => totals(i).total), gpOf = b => grossProfit(pInv.filter(i => inB(b, i))), expOf = b => sumOf(pExp, e => expB(b, e));
  sheets.push({ name: L('Summary', 'সারাংশ'), cols: [C('', 's', 38), ...cols.map(() => C('', 'n', 20))], raw: [
    [[L('M/S Chanpara · business summary', 'মেসার্স চনপাড়া · ব্যবসার সারাংশ'), 't']],
    [[L('Period', 'সময়'), 'b'], [`${fmtDate(from, lang)} – ${fmtDate(to, lang)}`, 's']],
    [[L('Made on', 'তৈরির তারিখ'), 'b'], [`${fmtDate(isoDay(), lang)} ${bn ? toBn(nowTime()) : nowTime()}`, 's']],
    [],
    [['', 'h'], ...cols.map(b => [b === 'all' ? L('Total', 'মোট') : bizL(b), 'h'])],
    R(L('Sales', 'বিক্রি'), salesOf),
    R(L('Invoices', 'মেমো সংখ্যা'), b => pInv.filter(i => inB(b, i) && live(i)).length),
    R(L('Gross profit (sales minus cost of goods)', 'মোট লাভ (মালের দাম বাদে)'), gpOf),
    R(L('Expenses', 'খরচ'), expOf),
    R(L('Profit after expenses', 'খরচের পর লাভ'), b => gpOf(b) - expOf(b), 'N'),
    R(L('Money received (including old dues)', 'টাকা জমা (পুরোনো বাকিসহ)'), b => sumOf(invs.filter(i => inB(b, i)), i => sumOf(i.payments.filter(p => inP(p.date)), p => p.amount))),
    R(L('Goods bought from suppliers', 'সাপ্লায়ার থেকে কেনা'), b => sumOf(pPur.filter(p => inB(b, p)), p => store.purchaseTotal(p))),
    R(L('Paid to suppliers', 'সাপ্লায়ারকে পরিশোধ'), b => sumOf(purs.filter(p => inB(b, p)), p => sumOf(p.payments.filter(x => inP(x.date)), x => x.amount))),
    [],
    [[L('As of today', 'আজ পর্যন্ত'), 'h'], ...cols.map(() => ['', 'h'])],
    R(L('Customers owe you', 'ক্রেতাদের কাছে বাকি'), b => sumOf(invs.filter(i => inB(b, i)), i => totals(i).due)),
    R(L('You owe suppliers', 'সাপ্লায়ারের পাওনা'), b => sumOf(purs.filter(p => inB(b, p)), p => store.purchaseDue(p))),
    R(L('Stock value at cost', 'স্টকের দাম (কেনা দামে)'), b => sumOf(store.s.items.filter(i => bizs.includes(i.biz) && inB(b, i) && !i.service), i => Math.max(0, i.stock) * (i.cost || 0)))
  ] });

  // 2. invoices
  sheets.push({ name: L('Invoices', 'মেমো'), total: L('Total', 'মোট'), cols: [C(L('Invoice', 'মেমো নং'), 's', 13), C(L('Date', 'তারিখ'), 'd', 13), C(L('Time', 'সময়'), 's', 9), C(L('Business', 'ব্যবসা'), 's', 18), C(L('Customer', 'ক্রেতা'), 's', 24), C(L('Mobile', 'মোবাইল'), 's', 15), C(L('Address', 'ঠিকানা'), 's', 24), C(L('Items', 'মাল'), 's', 40),
    C(L('Subtotal', 'মোট দাম'), 'n', 13, true), C(L('Discount', 'ছাড়'), 'n', 11, true), C(L('Carrying', 'গাড়ি ভাড়া'), 'n', 11, true), C(L('Delivery', 'ডেলিভারি'), 'n', 11, true), C(L('Total', 'সর্বমোট'), 'n', 13, true), C(L('Paid so far', 'জমা'), 'n', 13, true), C(L('Due', 'বাকি'), 'n', 12, true),
    C(L('Status', 'অবস্থা'), 's', 11), C(L('Paid by', 'যেভাবে জমা'), 's', 26), C(L('Note', 'নোট'), 's', 30), C(L('Made by', 'যিনি করেছেন'), 's', 14)],
    rows: pInv.map(i => { const tt = totals(i); return [i.no, i.date, i.time || '', bizL(i.biz), cust(i.customer), i.customer.phone || '', addr(i.customer), i.lines.map(l => `${lineL(l)} ${+(+l.qty).toFixed(2)} ${unitL(l.unit || (store.item(l.itemId) || {}).unit)}`).join('; '),
      i.cancelled ? 0 : tt.sub, i.cancelled ? 0 : +i.discount || 0, i.cancelled ? 0 : +i.carrying || 0, i.cancelled ? 0 : +i.delivery || 0, tt.total, tt.paid, tt.due, STATUS[tt.status][lang], i.payments.map(p => `${meth(p.method)} ${Math.round(p.amount)}`).join('; '), [i.cancelled ? L('Cancelled: ', 'বাতিল: ') + (i.cancelled.reason || '') : '', (bn ? i.noteBn : '') || i.note || ''].filter(Boolean).join(' · '), i.by || '']; }) });

  // 3. items sold
  const lrows = []; pInv.filter(live).forEach(i => i.lines.forEach(l => { const it = l.itemId && store.item(l.itemId), amt = lineAmt(l), cost = lineCost(l); lrows.push([i.date, i.no, bizL(i.biz), lineL(l), it ? (it.service ? L('Service', 'সার্ভিস') : it.cat || '') : L('Custom', 'কাস্টম'), +l.qty || 0, unitL(l.unit || (it || {}).unit), +l.rate || 0, amt, cost || null, cost ? amt - cost : null]); }));
  sheets.push({ name: L('Items sold', 'বিক্রিত মাল'), total: L('Total', 'মোট'), cols: [C(L('Date', 'তারিখ'), 'd', 13), C(L('Invoice', 'মেমো নং'), 's', 13), C(L('Business', 'ব্যবসা'), 's', 18), C(L('Item', 'মাল'), 's', 32), C(L('Type', 'ধরন'), 's', 11), C(L('Qty', 'পরিমাণ'), 'q', 10, true), C(L('Unit', 'একক'), 's', 8), C(L('Rate', 'দর'), 'n', 11), C(L('Amount', 'দাম'), 'n', 13, true), C(L('Cost', 'কেনা দাম'), 'n', 13, true), C(L('Profit', 'লাভ'), 'n', 13, true)], rows: lrows });

  // 4. payments received
  const prow = []; invs.forEach(i => i.payments.forEach(p => { if (inP(p.date)) prow.push([p.date, i.no, i.date, cust(i.customer), bizL(i.biz), meth(p.method), p.trx || '', p.amount, p.amount < 0 ? L('Refund', 'ফেরত') : p.date === i.date ? L('With the sale', 'বিক্রির সময়') : L('Old due collected', 'পুরোনো বাকি আদায়')]); }));
  prow.sort((a, b) => a[0].localeCompare(b[0]));
  sheets.push({ name: L('Payments received', 'টাকা জমা'), total: L('Total', 'মোট'), cols: [C(L('Date', 'তারিখ'), 'd', 13), C(L('Invoice', 'মেমো নং'), 's', 13), C(L('Invoice date', 'মেমোর তারিখ'), 'd', 13), C(L('Customer', 'ক্রেতা'), 's', 24), C(L('Business', 'ব্যবসা'), 's', 18), C(L('Method', 'মাধ্যম'), 's', 10), C('TrxID', 's', 14), C(L('Amount', 'টাকা'), 'n', 13, true), C(L('For', 'কিসের'), 's', 18)], rows: prow });
  extraSheets(sheets, { from, to, scope, lang, bizs, inP, L, bizL, meth, cust, C });

  // 5. expenses
  sheets.push({ name: L('Expenses', 'খরচ'), total: L('Total', 'মোট'), cols: [C(L('Date', 'তারিখ'), 'd', 13), C(L('Category', 'খাত'), 's', 20), C(L('Business', 'ব্যবসা'), 's', 18), C(L('Method', 'মাধ্যম'), 's', 10), C(L('Amount', 'টাকা'), 'n', 12, true), C(L('Note', 'নোট'), 's', 36)],
    rows: pExp.map(e => [e.date, tr((EXC[e.cat] || EXC.other)[0]), bizL(e.biz), meth(e.method), e.amount, e.note || '']) });

  // 6–8. purchases, supplier payments, suppliers
  sheets.push({ name: L('Purchases', 'কেনা'), total: L('Total', 'মোট'), cols: [C(L('Purchase', 'ক্রয় নং'), 's', 11), C(L('Date', 'তারিখ'), 'd', 13), C(L('Supplier', 'সাপ্লায়ার'), 's', 24), C(L('Business', 'ব্যবসা'), 's', 18), C(L('Items', 'মাল'), 's', 40), C(L('Transport', 'পরিবহন'), 'n', 11, true), C(L('Total', 'সর্বমোট'), 'n', 13, true), C(L('Paid', 'পরিশোধ'), 'n', 13, true), C(L('Due', 'বাকি'), 'n', 12, true), C(L('Note', 'নোট'), 's', 24)],
    rows: pPur.map(p => { const tot = store.purchaseTotal(p), due = store.purchaseDue(p); return [p.no, p.date, supName(p.supplierId), bizL(p.biz), p.lines.map(l => `${itemL(store.item(l.itemId))} ${l.qty} @ ${l.cost}`).join('; '), +p.transport || 0, tot, tot - due, due, p.note || '']; }) });
  const sprow = []; purs.forEach(p => p.payments.forEach(x => { if (inP(x.date)) sprow.push([x.date, p.no, supName(p.supplierId), bizL(p.biz), meth(x.method), x.amount]); })); sprow.sort((a, b) => a[0].localeCompare(b[0]));
  sheets.push({ name: L('Supplier payments', 'সাপ্লায়ার পরিশোধ'), total: L('Total', 'মোট'), cols: [C(L('Date', 'তারিখ'), 'd', 13), C(L('Purchase', 'ক্রয় নং'), 's', 11), C(L('Supplier', 'সাপ্লায়ার'), 's', 24), C(L('Business', 'ব্যবসা'), 's', 18), C(L('Method', 'মাধ্যম'), 's', 10), C(L('Amount', 'টাকা'), 'n', 13, true)], rows: sprow });
  sheets.push({ name: L('Suppliers (today)', 'সাপ্লায়ার (আজ)'), total: L('Total', 'মোট'), cols: [C(L('Supplier', 'সাপ্লায়ার'), 's', 24), C(L('Mobile', 'মোবাইল'), 's', 15), C(L('Address', 'ঠিকানা'), 's', 22), C(L('Supplies', 'যা দেয়'), 's', 28), C(L('Bought (all time)', 'মোট কেনা'), 'n', 15, true), C(L('Paid', 'পরিশোধ'), 'n', 14, true), C(L('You owe', 'পাওনা'), 'n', 14, true)],
    rows: store.s.suppliers.map(sp => { const l = purs.filter(p => p.supplierId === sp.id), tot = sumOf(l, p => store.purchaseTotal(p)), due = sumOf(l, p => store.purchaseDue(p)); return l.length || scope === 'both' ? [sp.name, sp.phone || '', sp.addr || '', sp.supplies || '', tot, tot - due, due] : null; }).filter(Boolean) });

  // 9. staff pay
  const sx = store.s.staffTx.filter(v => inP(v.date) && (scope === 'both' || ['both', scope].includes(staffOf(v.staffId).biz))).sort((a, b) => a.date.localeCompare(b.date));
  sheets.push({ name: L('Staff pay', 'স্টাফ বেতন'), total: L('Total', 'মোট'), cols: [C(L('Date', 'তারিখ'), 'd', 13), C(L('Name', 'নাম'), 's', 16), C(L('Job', 'কাজ'), 's', 18), C(L('Business', 'ব্যবসা'), 's', 18), C(L('Type', 'ধরন'), 's', 10), C(L('Method', 'মাধ্যম'), 's', 10), C(L('Amount', 'টাকা'), 'n', 12, true), C(L('Note', 'নোট'), 's', 24)],
    rows: sx.map(v => { const p = staffOf(v.staffId); return [v.date, p.name || '', tr(p.role || ''), bizL(p.biz || 'both'), v.type === 'advance' ? L('Advance', 'অগ্রিম') : L('Wages', 'বেতন'), meth(v.method), v.amount, v.note || '']; }) });

  // 10–11. customers and stock as of today
  const crow = []; bizs.forEach(b => store.customers(b).filter(c => !isWalkIn(c.name)).sort((a, c) => c.due - a.due || c.bought - a.bought).forEach(c => crow.push([(bn ? c.nameBn : '') || c.name, c.phone || '', (bn ? c.addrBn : '') || c.addr || '', bizL(b), c.count, c.bought, c.due, c.last])));
  sheets.push({ name: L('Customers & dues (today)', 'ক্রেতা ও বাকি (আজ)'), total: L('Total', 'মোট'), cols: [C(L('Customer', 'ক্রেতা'), 's', 24), C(L('Mobile', 'মোবাইল'), 's', 15), C(L('Address', 'ঠিকানা'), 's', 24), C(L('Business', 'ব্যবসা'), 's', 18), C(L('Invoices', 'মেমো'), 'n', 9, true), C(L('Total bought', 'মোট কেনা'), 'n', 14, true), C(L('Due', 'বাকি'), 'n', 13, true), C(L('Last bought', 'শেষ কেনা'), 'd', 13)], rows: crow });
  const items = store.s.items.filter(i => bizs.includes(i.biz) && !i.service);
  sheets.push({ name: L('Stock (today)', 'স্টক (আজ)'), total: L('Total', 'মোট'), cols: [C(L('Item', 'মাল'), 's', 30), C(L('Business', 'ব্যবসা'), 's', 18), C(L('Type', 'ধরন'), 's', 10), C(L('In stock', 'স্টকে আছে'), 'q', 11), C(L('Unit', 'একক'), 's', 8), C(L('Reorder at', 'কম হলে জানাবে'), 'q', 12), C(L('Sale rate', 'বিক্রির দর'), 'n', 12), C(L('Average cost', 'গড় কেনা দাম'), 'n', 13), C(L('Value at cost', 'কেনা দামে মূল্য'), 'n', 15, true), C(L('Value at sale rate', 'বিক্রির দামে মূল্য'), 'n', 16, true)],
    rows: items.map(i => [itemL(i), bizL(i.biz), i.cat || '', +i.stock || 0, unitL(i.unit), +i.reorder || 0, i.rate, i.cost || null, Math.max(0, i.stock) * (i.cost || 0), Math.max(0, i.stock) * i.rate]) });

  // 12–15. day closes, deliveries, saw jobs, work orders, quotes
  const cl = store.s.closings.filter(c => inP(c.date) && (scope === 'both' || c.scope === scope)).sort((a, b) => a.date.localeCompare(b.date));
  sheets.push({ name: L('Day closes', 'দিনের হিসাব'), cols: [C(L('Date', 'তারিখ'), 'd', 13), C(L('Business', 'ব্যবসা'), 's', 18), C(L('Opening cash', 'শুরুর ক্যাশ'), 'n', 13), C(L('Cash in', 'ক্যাশ জমা'), 'n', 12), C(L('Cash out', 'ক্যাশ খরচ'), 'n', 12), C(L('Should be', 'থাকার কথা'), 'n', 12), C(L('Counted', 'গোনা'), 'n', 12), C(L('Difference', 'পার্থক্য'), 'n', 12), C(L('Note', 'নোট'), 's', 28), C(L('Closed by', 'যিনি বন্ধ করেছেন'), 's', 16)],
    rows: cl.map(c => [c.date, bizL(c.scope), c.opening, c.cashIn, c.cashOut, c.expected, c.counted, c.counted - c.expected, c.note || '', [c.by, c.at].filter(Boolean).join(' · ')]) });
  const dv = store.s.deliveries.filter(d => bizs.includes(d.biz) && inP(d.date)).sort((a, b) => a.date.localeCompare(b.date));
  sheets.push({ name: L('Deliveries', 'ডেলিভারি'), total: L('Total', 'মোট'), cols: [C(L('Date', 'তারিখ'), 'd', 13), C(L('Time', 'সময়'), 's', 11), C(L('Invoice', 'মেমো নং'), 's', 13), C(L('Customer', 'ক্রেতা'), 's', 22), C(L('Mobile', 'মোবাইল'), 's', 15), C(L('Address', 'ঠিকানা'), 's', 26), C(L('Driver', 'চালক'), 's', 16), C(L('Charge', 'চার্জ'), 'n', 11, true), C(L('Status', 'অবস্থা'), 's', 12)],
    rows: dv.map(d => { const i = store.s.invoices.find(v => v.id === d.invoiceId) || { customer: {} }; return [d.date, DT[d.slot] ? DT[d.slot][bn ? 0 : 1] || d.slot : d.slot || '', i.no || '', cust(i.customer), d.phone || '', d.address || '', d.driver || '', +d.charge || 0, stL(DV_ST, d.status)]; }) });
  if (bizs.includes('timber')) sheets.push({ name: L('Saw jobs', 'কাঠ চেরাই'), total: L('Total', 'মোট'), cols: [C(L('Job', 'কাজ নং'), 's', 10), C(L('Date', 'তারিখ'), 'd', 13), C(L('Customer', 'ক্রেতা'), 's', 22), C(L('Mobile', 'মোবাইল'), 's', 15), C(L('Wood', 'কাঠ'), 's', 13), C(L('Logs', 'গাছ/লগ'), 'n', 8, true), C('CFT', 'q', 9, true), C(L('Rate', 'দর'), 'n', 8), C(L('Charge', 'চার্জ'), 'n', 12, true), C(L('Status', 'অবস্থা'), 's', 16), C(L('Note', 'নোট'), 's', 26)],
    rows: store.s.jobs.filter(j => inP(j.date)).sort((a, b) => a.date.localeCompare(b.date)).map(j => [j.no, j.date, cust(j.customer || {}), (j.customer || {}).phone || '', WOOD[j.wood] ? WOOD[j.wood][lang] : j.wood || '', j.logs || 0, +j.cft || 0, j.rate || 0, Math.round((+j.cft || 0) * (+j.rate || 0)), stL(SAW_ST, j.status), j.note || '']) });
  if (bizs.includes('furniture')) sheets.push({ name: L('Work orders', 'কাজের অর্ডার'), cols: [C(L('Order', 'অর্ডার নং'), 's', 10), C(L('Date', 'তারিখ'), 'd', 13), C(L('Ready by', 'ডেলিভারির তারিখ'), 'd', 13), C(L('Customer', 'ক্রেতা'), 's', 22), C(L('Mobile', 'মোবাইল'), 's', 15), C(L('What to make', 'কী বানাতে হবে'), 's', 34), C(L('Carpenter', 'মিস্ত্রি'), 's', 12), C(L('Status', 'অবস্থা'), 's', 12), C(L('Instructions', 'নির্দেশনা'), 's', 40)],
    rows: store.s.orders.filter(o => inP(o.date)).sort((a, b) => a.date.localeCompare(b.date)).map(o => [o.no, o.date, o.due || '', cust(o.customer || {}), (o.customer || {}).phone || '', o.title || o.item || '', o.carpenter || '', stL(WS_ST, o.status), o.note || '']) });
  const QS = { open: 'Waiting', accepted: 'Accepted', declined: 'Declined', expired: 'Expired' };
  sheets.push({ name: L('Quotes', 'কোটেশন'), total: L('Total', 'মোট'), cols: [C(L('Quote', 'কোটেশন নং'), 's', 11), C(L('Date', 'তারিখ'), 'd', 13), C(L('Valid until', 'মেয়াদ'), 'd', 13), C(L('Business', 'ব্যবসা'), 's', 18), C(L('Customer', 'ক্রেতা'), 's', 22), C(L('Mobile', 'মোবাইল'), 's', 15), C(L('Total', 'সর্বমোট'), 'n', 13, true), C(L('Status', 'অবস্থা'), 's', 11)],
    rows: store.s.quotes.filter(q => bizs.includes(q.biz) && inP(q.date)).sort((a, b) => a.date.localeCompare(b.date)).map(q => [q.no, q.date, q.valid || '', bizL(q.biz), cust(q.customer || {}), (q.customer || {}).phone || '', totals(q).total, tr(QS[q.status] || q.status)]) });
  return sheets;
}
function exportModal() {
  S.xl = S.xl || { p: 'month', scope: 'both', lang: 'en', from: '', to: '' };
  const x = S.xl, [from, to] = xlRange(x.p);
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Export to Excel')}">${mhead(`<span class="kpi-ic" style="--k:#1F7A44">${ic('download')}</span>`, t('Export to Excel'), t('For your accountant, or as a backup'))}
    <div class="mb"><div class="fld">${t('Period')}<div class="chips" style="margin-top:4px">${[['month', 'This month'], ['lastmonth', 'Last month'], ['year', 'This year'], ['lastyear', 'Last year'], ['all', 'Everything'], ['custom', 'Choose dates']].map(([k, l]) => `<button class="chip ${x.p === k ? 'on' : ''}" data-xp="${k}">${t(l)}</button>`).join('')}</div></div>
      ${x.p === 'custom' ? `<div class="f2 plain"><label class="fld">${t('From')}<input id="xfrom" type="date" value="${from}" max="${isoDay()}"></label><label class="fld">${t('To')}<input id="xto" type="date" value="${to}" max="${isoDay()}"></label></div>` : `<p class="muted sm" style="margin:0">${dateT(from)} – ${dateT(to)}</p>`}
      <div class="fld">${t('Business')}<div class="chips" style="margin-top:4px">${[['both', t('Both businesses')], ['timber', bizShort('timber')], ['furniture', bizShort('furniture')]].map(([k, l]) => `<button class="chip ${x.scope === k ? 'on' : ''}" data-xb="${k}">${l}</button>`).join('')}</div></div>
      <div class="sw-row" style="padding:0"><span><b>${t('Language in the file')}</b><br><small class="muted">${t('English is easier for most accountants')}</small></span><div class="seg2">${[['en', 'English'], ['bn', 'বাংলা']].map(([k, l]) => `<button data-xl="${k}" class="${x.lang === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <p class="muted sm" style="margin:0">${t('One sheet each for: summary, invoices, items sold, payments, expenses, purchases, supplier payments, suppliers, staff pay, customers and dues, stock, day closes, deliveries, saw jobs, work orders and quotes.')}</p>
      <p class="muted sm" id="xstat" style="margin:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button>${navigator.canShare ? `<button class="btn" data-act="xl-share">${ic('share')}${t('Share…')}</button>` : ''}<button class="btn pri" data-act="xl-go">${ic('download')}${t('Download Excel file')}</button></div></div>`);
}
async function excelFile() {
  const x = S.xl, [from, to] = xlRange(x.p);
  if (from > to) throw new Error(t('The start date is after the end date.'));
  const sheets = excelSheets(from, to, x.scope, x.lang), blob = await XL.build(sheets);
  const tag = x.p === 'month' || x.p === 'lastmonth' ? from.slice(0, 7) : x.p === 'year' || x.p === 'lastyear' ? from.slice(0, 4) : `${from}_to_${to}`;
  const name = `Chanpara-${x.scope === 'both' ? '' : x.scope + '-'}${tag}.xlsx`;
  return { file: new File([blob], name, { type: blob.type }), rows: sheets.reduce((a, s) => a + (s.rows ? s.rows.length : 0), 0), n: sheets.length };
}
