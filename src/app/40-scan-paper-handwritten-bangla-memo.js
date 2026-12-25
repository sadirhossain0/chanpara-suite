/* ================= scan paper: handwritten Bangla memos and the log-size notebook =================
   The photo goes to the shop's own Supabase function "scan", which asks Claude to read it.
   Everything read is shown for checking and can be edited before it is saved. */
const SC_TIP = () => t('Lay the page flat in good light and fill the frame. One page per photo.');
function scanStart(kind) {
  S.sc = { kind, step: 'pick' };
  const memo = kind === 'memo';
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t(memo ? 'Scan a paper memo' : 'Scan the log notebook')}">${mhead(`<span class="kpi-ic" style="--k:var(--acc)">${ic(memo ? 'file' : 'ruler')}</span>`, t(memo ? 'Scan a paper memo' : 'Scan the log notebook'), t(memo ? 'Turn a handwritten memo into a searchable invoice' : 'Log sizes from your notebook, saved by truck, supplier and wood'))}
    <div class="mb">${SYNC.on() ? `<label class="scanpick"><input type="file" accept="image/*" capture="environment" id="scanin">${ic('image')}<b>${t('Take a photo or choose one')}</b><small>${SC_TIP()}</small></label>
        <p class="muted sm" style="margin:0">${t('An AI service reads the photo through your online database. It can misread handwriting, so check every line before saving.')}</p>`
      : `<p class="warnp">${ic('globe')}<span>${t('Scanning needs the online database, since the photo goes to the AI reader. Set it up in Settings → Online database. Until then, type it in.')}</span></p>`}
      <button class="btn" data-act="scan-manual">${ic('edit')}${t('Type it in instead')}</button></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button></div></div>`);
}
function scanBusy(dataUrl) {
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Reading the photo')}">${mhead(`<span class="kpi-ic" style="--k:var(--acc)">${ic('eye')}</span>`, t('Reading the photo…'), t('Takes about half a minute.'))}
    <div class="mb"><img class="scanprev" src="${dataUrl}" alt=""><div class="scanbar"><i></i></div><p class="berr" id="scanerr" style="margin:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn" data-act="scan-manual" id="scanman" hidden>${ic('edit')}${t('Type it in instead')}</button></div></div>`);
}
const catalogueForScan = () => store.s.items.map(i => ({ id: i.id, biz: i.biz, en: i.en, bn: i.bn, unit: i.unit, rate: i.rate }));
async function scanPhoto(file) {
  const kind = S.sc.kind, data = await readImage(file, 1800); if (!data) return toast(t('That file is not a picture.'));
  S.sc.photo = data; scanBusy(data);
  try {
    const r = await SYNC.fn('scan', { kind, media_type: 'image/jpeg', image: data.split(',')[1], catalogue: kind === 'memo' ? catalogueForScan() : undefined, suppliers: store.s.suppliers.map(s => s.name), trucks: [...new Set(store.s.loads.map(l => l.truck).filter(Boolean))] });
    if (!S.sc || S.sc.kind !== kind) return; // closed meanwhile
    if (r && r.error) throw new Error(r.error);
    kind === 'memo' ? memoFromScan(r) : logsFromScan(r);
  } catch (er) {
    const el = $('#scanerr'); if (el) el.textContent = t('Could not read the photo: {m}', { m: er.message }); const b = $('#scanman'); if (b) b.hidden = false;
  }
}
const keepPhoto = () => { if (!S.sc.photo) return null; if (S.sc.fileId) return S.sc.fileId; const id = 'scan' + Date.now().toString(36); FILES.put({ id, data: S.sc.photo, caption: t(S.sc.kind === 'memo' ? 'Paper memo' : 'Log notebook page') }); SYNC.queueFile(id); return S.sc.fileId = id; };

/* ---------- paper memo ---------- */
function memoFromScan(r) {
  const biz = r.business === 'timber' || r.business === 'furniture' ? r.business : S.biz;
  S.sc.d = { biz, no: r.memo_no || '', date: /^\d{4}-\d\d-\d\d$/.test(r.date || '') ? r.date : isoDay(), name: r.customer_name || '', phone: r.phone || '', addr: r.address || '',
    lines: (r.lines || []).map(l => ({ itemId: store.item(l.item_id) ? l.item_id : '', desc: l.description || '', qty: +l.qty || 0, unit: l.unit || '', rate: +l.rate || 0, read: +l.amount || 0 })),
    discount: +r.discount || 0, carrying: +r.labour || 0, delivery: +r.delivery || 0, readTotal: +r.total || 0, paid: +r.paid || 0, method: 'Cash', note: r.note || '', unclear: r.unclear || [], stock: false };
  if (!S.sc.d.lines.length) S.sc.d.lines.push({ itemId: '', desc: '', qty: 1, unit: '', rate: 0, read: 0 });
  S.sc.step = 'view'; memoReview();
}
function memoBlank() { S.sc.d = { biz: S.biz, no: '', date: isoDay(), name: '', phone: '', addr: '', lines: [{ itemId: '', desc: '', qty: 1, unit: '', rate: 0, read: 0 }], discount: 0, carrying: 0, delivery: 0, readTotal: 0, paid: 0, method: 'Cash', note: '', unclear: [], stock: false }; S.sc.step = 'edit'; memoReview(); }
function memoDraft() { // the invoice the memo would become
  const d = S.sc.d;
  return { biz: d.biz, no: memoNo(d), date: d.date, time: '', lang: 'bn', customer: { name: d.name || 'নগদ ক্রেতা', phone: d.phone, addr: d.addr }, note: d.note, discount: n0(d.discount), carrying: n0(d.carrying), delivery: n0(d.delivery), designs: [],
    lines: d.lines.filter(l => n0(l.qty) > 0 && (l.itemId || String(l.desc).trim())).map(l => { const it = l.itemId && store.item(l.itemId); return it ? { itemId: it.id, en: it.en, bn: it.bn, unit: it.unit, qty: n0(l.qty), rate: n0(l.rate), cost: it.cost || 0, note: l.desc && l.desc !== it.bn ? l.desc : '' } : { itemId: null, en: String(l.desc).trim(), bn: String(l.desc).trim(), unit: l.unit, qty: n0(l.qty), rate: n0(l.rate), cost: 0, note: '' }; }),
    payments: n0(d.paid) > 0 ? [{ date: d.date, amount: n0(d.paid), method: d.method }] : [] };
}
const memoNo = d => `${BIZ[d.biz].prefix}-P${String(d.no || '').replace(/\D/g, '') || d.date.replace(/-/g, '').slice(2)}`;
function memoChecks() {
  const d = S.sc.d, inv = memoDraft(), tt = totals(inv), out = [...d.unclear];
  d.lines.forEach((l, k) => { const a = Math.round(n0(l.qty) * n0(l.rate)); if (l.read && Math.abs(a - l.read) > 1) out.push(t('Line {n}: {q} × {r} = {a}, but the memo says {m}', { n: k + 1, q: num(n0(l.qty)), r: money(n0(l.rate)), a: money(a), m: money(l.read) })); if (!l.itemId && String(l.desc).trim()) out.push(t('Line {n} is not matched to a stock item, so stock is not changed for it', { n: k + 1 })); });
  if (d.readTotal && Math.abs(d.readTotal - tt.total) > 1) out.push(t('The memo total is {m}, the lines add up to {a}', { m: money(d.readTotal), a: money(tt.total) }));
  if (n0(d.paid) > tt.total) out.push(t('Paid is more than the total'));
  if (store.s.invoices.some(i => i.no === memoNo(d))) out.push(t('{n} is already saved', { n: memoNo(d) }));
  return out;
}
function memoReview() {
  const d = S.sc.d, edit = S.sc.step === 'edit', inv = memoDraft(), tt = totals(inv), checks = memoChecks(), items = store.items(d.biz);
  const fld = (k, l, type = 'text', extra = '') => `<label class="fld">${t(l)}<input data-scf="${k}" type="${type}" value="${esc(d[k] ?? '')}" ${extra}></label>`;
  const form = `<div class="chips">${['timber', 'furniture'].map(b => `<button class="chip ${d.biz === b ? 'on' : ''}" data-scb="${b}">${bizShort(b)}</button>`).join('')}</div>
    <div class="f2 plain">${fld('no', 'Memo number on paper', 'text', 'inputmode="numeric"')}${fld('date', 'Date', 'date', `max="${isoDay()}"`)}${fld('name', 'Customer name')}${fld('phone', 'Mobile', 'tel')}</div>${fld('addr', 'Address')}
    <table class="sclines"><thead><tr><th>${t('Item')}</th><th>${t('Qty')}</th><th>${t('Rate')}</th><th class="r">${t('Amount')}</th><th><span class="vh">${t('Actions')}</span></th></tr></thead><tbody>
      ${d.lines.map((l, k) => `<tr><td><select data-scl="${k}|itemId"><option value="">${t('Not a stock item')}</option>${items.map(i => `<option value="${i.id}" ${l.itemId === i.id ? 'selected' : ''}>${esc(iName(i))}</option>`).join('')}</select><input data-scl="${k}|desc" value="${esc(l.desc)}" placeholder="${t('As written')}"></td>
        <td><input data-scl="${k}|qty" inputmode="decimal" value="${esc(l.qty)}"></td><td><input data-scl="${k}|rate" inputmode="decimal" value="${esc(l.rate)}"></td><td class="r" id="sca-${k}">${money(n0(l.qty) * n0(l.rate))}</td><td><button class="rm" data-act="scl-rm" data-k="${k}" aria-label="${t('Remove')}">${ic('trash')}</button></td></tr>`).join('')}</tbody></table>
    <button class="lnk addpay" data-act="scl-add">${ic('plus')}${t('Add a line')}</button>
    <div class="f2 plain three">${fld('discount', 'Discount', 'text', 'inputmode="decimal"')}${fld('carrying', d.biz === 'timber' ? 'Labour / loading' : 'Fitting', 'text', 'inputmode="decimal"')}${fld('delivery', 'Delivery charge', 'text', 'inputmode="decimal"')}${fld('paid', 'Paid', 'text', 'inputmode="decimal"')}
      <label class="fld">${t('Method')}<select data-scf="method">${METHODS.map(m => `<option value="${m}" ${d.method === m ? 'selected' : ''}>${methT(m)}</option>`).join('')}</select></label></div>${fld('note', 'Note')}
    <label class="chk"><input type="checkbox" data-scf="stock" ${d.stock ? 'checked' : ''}> ${t('Take these items out of stock (skip this if your stock count already covers the sale)')}</label>`;
  overlay(`<div class="modal wide scanrev" role="dialog" aria-modal="true" aria-label="${t('Check the memo')}">${mhead(`<span class="kpi-ic" style="--k:var(--good)">${ic('check')}</span>`, t(edit ? 'Fix anything that is wrong' : 'Check what was read'), `${memoNo(d)} · ${t('Total')} ${money(tt.total)}${tt.due ? ' · ' + t('{a} due', { a: money(tt.due) }) : ''}`)}
    <div class="mb scgrid">${S.sc.photo ? `<div class="scph"><img src="${S.sc.photo}" alt="${t('Paper memo')}" data-act="scan-zoom"></div>` : ''}
      <div>${checks.length ? `<div class="warnp">${ic('alert')}<span><b>${t('Please check')}</b>${checks.map(c => `<br>• ${esc(c)}`).join('')}</span></div>` : `<p class="okp">${ic('check')}${t('Everything adds up.')}</p>`}
        <div id="scbody">${edit ? form : `<div class="scdoc">${invoiceDoc(inv, true)}</div>`}</div></div></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button>${edit ? `<button class="btn" data-act="scan-view">${ic('eye')}${t('See the invoice')}</button>` : `<button class="btn" data-act="scan-edit">${ic('edit')}${t('Edit')}</button>`}<button class="btn pri" data-act="memo-save">${ic('check')}${t('Save memo')}</button></div></div>`);
}
function memoSave() {
  const d = S.sc.d, inv = memoDraft(); if (!inv.lines.length) return toast(t('Add at least one line'));
  if (store.s.invoices.some(i => i.no === inv.no)) return toast(t('{n} is already saved', { n: inv.no }));
  const fileId = keepPhoto();
  const made = store.createInvoice({ biz: d.biz, no: inv.no, date: d.date, by: whoNow(), customer: inv.customer, lines: inv.lines, discount: inv.discount, carrying: inv.carrying, delivery: inv.delivery, payments: inv.payments.map(p => ({ method: p.method, amount: p.amount })), lang: 'bn', note: d.note, mto: !d.stock });
  made.paper = { no: d.no, scan: fileId }; made.time = ''; store.save();
  logIt('inv', t('Paper memo {p} saved as {n} ({a})', { p: d.no || '–', n: made.no, a: money(totals(made).total) }), made.id);
  S.sc = null; closeOv(); render(); openInvoice(made.id); toast(t('{n} saved', { n: made.no }));
}
const paperCard = inv => !inv.paper ? '' : `<section class="card payp"><div class="h"><h4>${ic('file')}${t('Scanned from paper')}</h4></div><p class="muted sm" style="margin:0">${t('Paper memo no. {n}', { n: esc(inv.paper.no || '–') })}</p>${inv.paper.scan && FILES.get(inv.paper.scan) ? `<div class="dzrow">${designThumb(inv.paper.scan)}</div>` : ''}</section>`;

/* ---------- log notebook ---------- */
const woodKey = w => { const s = String(w || '').toLowerCase(); return Object.keys(WOOD).find(k => k !== 'none' && (s.includes(k) || s.includes(WOOD[k].en.toLowerCase()) || String(w).includes(WOOD[k].bn))) || ''; };
const logItemFor = wood => (store.items('timber').find(i => i.cat === 'Log' && i.wood === wood) || {}).id || '';
function logsFromScan(r) {
  const gs = (r.groups || []).map(g => { const wood = woodKey(g.wood); return { date: /^\d{4}-\d\d-\d\d$/.test(g.date || '') ? g.date : isoDay(), supplier: g.supplier || '', truck: g.truck_no || '', wood, woodText: g.wood || '', note: g.note || '', readTotal: +g.total_cft || 0,
    logs: (g.logs || []).map(x => ({ g: +x.girth || '', l: +x.length || '', read: +x.cft || 0 })), stock: false, itemId: logItemFor(wood) }; });
  S.sc.d = { groups: gs.length ? gs : [logsGroupBlank()], unclear: r.unclear || [] }; S.sc.step = 'view'; logsReview();
}
const logsGroupBlank = () => ({ date: isoDay(), supplier: '', truck: '', wood: '', woodText: '', note: '', readTotal: 0, logs: [{ g: '', l: '', read: 0 }, { g: '', l: '', read: 0 }, { g: '', l: '', read: 0 }], stock: false, itemId: '' });
function logsBlank() { S.sc.d = { groups: [logsGroupBlank()], unclear: [] }; S.sc.step = 'edit'; logsReview(); }
const lcft = x => n0(x.g) > 0 && n0(x.l) > 0 ? logCFT(n0(x.g), n0(x.l), 1) : 0;
const gTotal = g => r2(sumOf(g.logs, lcft));
function logsChecks() {
  const out = [...S.sc.d.unclear];
  S.sc.d.groups.forEach((g, gi) => { const lbl = g.truck || g.supplier || t('Group {n}', { n: gi + 1 });
    g.logs.forEach((x, k) => { const c = lcft(x); if (x.read && c && Math.abs(c - x.read) > Math.max(.15, x.read * .03)) out.push(t('{g}, log {n}: {a} by the formula, the notebook says {b}', { g: lbl, n: k + 1, a: num(c), b: num(x.read) })); });
    if (g.readTotal && Math.abs(g.readTotal - gTotal(g)) > Math.max(.5, g.readTotal * .02)) out.push(t('{g}: total in the notebook {b} CFT, the logs add up to {a}', { g: lbl, a: num(gTotal(g)), b: num(g.readTotal) }));
    if (!g.truck && !g.supplier) out.push(t('{g}: add the truck number or supplier so you can find it later', { g: lbl })); });
  return out;
}
function logsReview() {
  const d = S.sc.d, edit = S.sc.step === 'edit', checks = logsChecks(), logItems = store.items('timber').filter(i => i.cat === 'Log');
  const sups = [...new Set([...store.s.suppliers.map(s => s.name), ...store.s.loads.map(l => l.supplier)].filter(Boolean))], trucks = [...new Set(store.s.loads.map(l => l.truck).filter(Boolean))];
  const woodName = g => g.wood ? (S.ui === 'bn' ? WOOD[g.wood].bn : WOOD[g.wood].en) : (g.woodText || '–');
  const body = d.groups.map((g, gi) => edit ? `<section class="lggrp"><div class="f2 plain three"><label class="fld">${t('Date')}<input type="date" data-lgf="${gi}|date" value="${g.date}" max="${isoDay()}"></label><label class="fld">${t('Truck / vehicle number')}<input data-lgf="${gi}|truck" list="trl" value="${esc(g.truck)}"></label><label class="fld">${t('Supplier')}<input data-lgf="${gi}|supplier" list="spl" value="${esc(g.supplier)}"></label>
      <label class="fld">${t('Wood')}<select data-lgf="${gi}|wood"><option value="">${esc(g.woodText || t('Other'))}</option>${Object.keys(WOOD).filter(k => k !== 'none').map(k => `<option value="${k}" ${g.wood === k ? 'selected' : ''}>${S.ui === 'bn' ? WOOD[k].bn : WOOD[k].en}</option>`).join('')}</select></label><label class="fld wide">${t('Note')}<input data-lgf="${gi}|note" value="${esc(g.note)}"></label></div>
      <table class="lgt"><thead><tr><th>#</th><th>${t('Girth / বেড় (inch)')}</th><th>${t('Length (feet)')}</th><th class="r">CFT</th><th><span class="vh">${t('Actions')}</span></th></tr></thead><tbody>${g.logs.map((x, k) => `<tr><td>${k + 1}</td><td><input data-lgr="${gi}|${k}|g" inputmode="decimal" value="${esc(x.g)}"></td><td><input data-lgr="${gi}|${k}|l" inputmode="decimal" value="${esc(x.l)}"></td><td class="r" id="lgc-${gi}-${k}">${lcft(x) ? num(lcft(x)) : ''}</td><td><button class="rm" data-act="lgr-rm" data-g="${gi}" data-k="${k}" aria-label="${t('Remove')}">${ic('x')}</button></td></tr>`).join('')}</tbody></table>
      <div class="lgfoot"><button class="lnk addpay" data-act="lgr-add" data-g="${gi}">${ic('plus')}${t('Add another log')}</button><b id="lgt-${gi}">${t('{n} logs · {v} CFT', { n: g.logs.filter(lcft).length, v: num(gTotal(g)) })}</b></div>
      <label class="chk"><input type="checkbox" data-lgf="${gi}|stock" ${g.stock ? 'checked' : ''}> ${t('Add to stock as')}</label> <select data-lgf="${gi}|itemId">${logItems.map(i => `<option value="${i.id}" ${g.itemId === i.id ? 'selected' : ''}>${esc(iName(i))}</option>`).join('')}</select></section>`
    : `<section class="lggrp view"><div class="lgh"><b>${esc(g.truck || t('No truck number'))}</b><span>${esc(g.supplier || t('No supplier'))} · ${woodName(g)} · ${dateT(g.date)}</span></div>
      <div class="lgchips">${g.logs.filter(lcft).map((x, k) => `<span><small>${k + 1}</small>${num(n0(x.g))}" × ${num(n0(x.l))}' = <b>${num(lcft(x))}</b></span>`).join('')}</div>
      <div class="lgfoot"><span class="muted">${g.note ? esc(g.note) : ''}</span><b>${t('{n} logs · {v} CFT', { n: g.logs.filter(lcft).length, v: num(gTotal(g)) })}</b></div></section>`).join('');
  overlay(`<div class="modal wide scanrev" role="dialog" aria-modal="true" aria-label="${t('Check the log sizes')}">${mhead(`<span class="kpi-ic" style="--k:var(--good)">${ic('ruler')}</span>`, t(edit ? 'Fix anything that is wrong' : 'Check what was read'), t('{g} trucks/groups · {n} logs · {v} CFT', { g: d.groups.length, n: sumOf(d.groups, g => g.logs.filter(lcft).length), v: num(r2(sumOf(d.groups, gTotal))) }))}
    <div class="mb scgrid">${S.sc.photo ? `<div class="scph"><img src="${S.sc.photo}" alt="${t('Log notebook page')}" data-act="scan-zoom"></div>` : ''}
      <div>${checks.length ? `<div class="warnp">${ic('alert')}<span><b>${t('Please check')}</b>${checks.map(c => `<br>• ${esc(c)}`).join('')}</span></div>` : `<p class="okp">${ic('check')}${t('Everything adds up.')}</p>`}
        ${body}${edit ? `<button class="btn sm" data-act="lgg-add">${ic('plus')}${t('Another truck on this page')}</button><datalist id="trl">${trucks.map(x => `<option value="${esc(x)}">`).join('')}</datalist><datalist id="spl">${sups.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}</div></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button>${edit ? `<button class="btn" data-act="scan-view">${ic('eye')}${t('Done editing')}</button>` : `<button class="btn" data-act="scan-edit">${ic('edit')}${t('Edit')}</button>`}<button class="btn pri" data-act="logs-save">${ic('check')}${t('Save to log book')}</button></div></div>`);
}
function logsSave() {
  const d = S.sc.d, fileId = keepPhoto(); let n = 0;
  if (S.sc.replace && d.groups.some(g => g.logs.some(lcft))) store.s.loads = store.s.loads.filter(x => x.id !== S.sc.replace);
  d.groups.forEach(g => { const logs = g.logs.filter(lcft).map(x => ({ g: n0(x.g), l: n0(x.l), cft: lcft(x) })); if (!logs.length) return;
    const ld = { id: 'ld' + Date.now().toString(36) + n, date: g.date, truck: g.truck.trim(), supplier: g.supplier.trim(), wood: g.wood, woodText: g.wood ? '' : g.woodText, note: g.note, logs, cft: r2(sumOf(logs, x => x.cft)), scan: fileId, by: whoNow() };
    if (g.stock && g.itemId) { store.stockIn(g.itemId, ld.cft); ld.stocked = g.itemId; }
    store.s.loads.push(ld); n++;
    logIt('stock', t('Log book: {t}, {n} logs, {v} CFT{s}', { t: ld.truck || ld.supplier || '–', n: logs.length, v: num(ld.cft), s: ld.stocked ? ' · ' + t('added to stock') : '' })); });
  if (!n) return toast(t('Enter at least one log with girth and length'));
  store.save(); S.sc = null; closeOv(); if (S.view === 'logbook') render(); else location.hash = 'logbook'; toast(t('Saved to the log book'));
}

/* ---------- log book page ---------- */
PAGES.logbook = function () {
  const all = store.s.loads.slice().sort((a, b) => b.date.localeCompare(a.date)), month = isoDay().slice(0, 7), mon = all.filter(l => l.date.startsWith(month));
  const by = S.lgb || 'truck', q = (S.lgq || '').trim().toLowerCase();
  const key = l => by === 'truck' ? l.truck || t('No truck number') : by === 'supplier' ? l.supplier || t('No supplier') : by === 'wood' ? (l.wood ? (S.ui === 'bn' ? WOOD[l.wood].bn : WOOD[l.wood].en) : l.woodText || t('Other')) : dateT(l.date);
  const list = all.filter(l => !q || [l.truck, l.supplier, l.woodText, l.note, l.wood && WOOD[l.wood].en, l.wood && WOOD[l.wood].bn].join(' ').toLowerCase().includes(q));
  const groups = []; list.forEach(l => { const k = key(l), g = groups.find(x => x.k === k); if (g) g.l.push(l); else groups.push({ k, l: [l] }); });
  if (by !== 'date') groups.sort((a, b) => sumOf(b.l, x => x.cft) - sumOf(a.l, x => x.cft));
  return `<section class="kpis">
      <div class="card kpi flat" style="--k:var(--acc)"><div class="kpi-top"><span class="kpi-ic">${ic('truck')}</span></div><div class="kpi-l">${t('Loads this month')}</div><div class="kpi-v">${mon.length}</div><div class="kpi-s">${t('{n} trucks', { n: new Set(mon.map(l => l.truck).filter(Boolean)).size })}</div></div>
      <div class="card kpi flat" style="--k:var(--gold2)"><div class="kpi-top"><span class="kpi-ic">${ic('ruler')}</span></div><div class="kpi-l">${t('Logs this month')}</div><div class="kpi-v">${sumOf(mon, l => l.logs.length)}</div><div class="kpi-s">${num(r2(sumOf(mon, l => l.cft)))} ${unitT('CFT')}</div></div>
      <div class="card kpi flat" style="--k:var(--good)"><div class="kpi-top"><span class="kpi-ic">${ic('layers')}</span></div><div class="kpi-l">${t('All loads saved')}</div><div class="kpi-v">${all.length}</div><div class="kpi-s">${num(r2(sumOf(all, l => l.cft)))} ${unitT('CFT')}</div></div>
      <div class="card kpi flat" style="--k:var(--warn)"><div class="kpi-top"><span class="kpi-ic">${ic('users')}</span></div><div class="kpi-l">${t('Suppliers')}</div><div class="kpi-v">${new Set(all.map(l => l.supplier).filter(Boolean)).size}</div><div class="kpi-s">${t('in the log book')}</div></div></section>
    <div class="toolbar"><div class="chips">${[['truck', 'By truck'], ['supplier', 'By supplier'], ['wood', 'By wood'], ['date', 'By date']].map(([k, l]) => `<button class="chip ${by === k ? 'on' : ''}" data-lgb="${k}">${t(l)}</button>`).join('')}</div>
      <label class="fs" style="max-width:260px">${ic('search')}<input id="lgq" type="search" value="${esc(S.lgq || '')}" placeholder="${t('Truck number, supplier, wood')}" aria-label="${t('Search the log book')}"></label><span class="sp"></span>
      <button class="btn" data-act="logs-manual">${ic('edit')}${t('Type in')}</button><button class="btn pri" data-act="scan-logs">${ic('image')}${t('Scan notebook page')}</button></div>
    ${groups.map(g => `<section class="card lbg"><div class="sec-h"><div><h2 class="h3">${esc(g.k)}</h2><p>${t('{n} loads · {m} logs · {v} CFT', { n: g.l.length, m: sumOf(g.l, l => l.logs.length), v: num(r2(sumOf(g.l, l => l.cft))) })}</p></div></div>
      <div class="tblw"><table class="tbl"><thead><tr><th>${t('Date')}</th><th>${t(by === 'truck' ? 'Supplier' : 'Truck')}</th><th class="hide-s">${t('Wood')}</th><th class="r">${t('Logs')}</th><th class="r">CFT</th><th><span class="vh">${t('Actions')}</span></th></tr></thead><tbody>
      ${g.l.map(l => `<tr data-load="${l.id}" tabindex="0"><td class="no">${dateT(l.date)}</td><td>${esc((by === 'truck' ? l.supplier : l.truck) || '–')}${by === 'date' ? `<small>${esc(l.supplier || '')}</small>` : ''}</td><td class="hide-s">${l.wood ? (S.ui === 'bn' ? WOOD[l.wood].bn : WOOD[l.wood].en) : esc(l.woodText || '–')}</td><td class="r">${l.logs.length}</td><td class="r amt">${num(l.cft)}</td><td class="r">${l.scan ? ic('image') : ''}${l.stocked ? `<span class="pill paid">${t('In stock')}</span>` : ''}</td></tr>`).join('')}</tbody></table></div></section>`).join('') || `<section class="card"><p class="empty">${t('No loads yet. Scan a page of your log notebook, or type one in.')}</p></section>`}`;
};
function loadView(id) {
  const l = store.s.loads.find(x => x.id === id); if (!l) return;
  overlay(`<div class="modal wide" role="dialog" aria-modal="true" aria-label="${t('Load')}">${mhead(`<span class="kpi-ic" style="--k:var(--acc)">${ic('truck')}</span>`, esc(l.truck || l.supplier || t('Load')), `${dateT(l.date)} · ${esc(l.supplier || '')} · ${l.wood ? (S.ui === 'bn' ? WOOD[l.wood].bn : WOOD[l.wood].en) : esc(l.woodText || '')}`)}
    <div class="mb scgrid">${l.scan && FILES.get(l.scan) ? `<div class="scph"><img src="${FILES.get(l.scan).data}" alt=""></div>` : ''}<div>
      <table class="lgt"><thead><tr><th>#</th><th>${t('Girth / বেড় (inch)')}</th><th>${t('Length (feet)')}</th><th class="r">CFT</th></tr></thead><tbody>${l.logs.map((x, k) => `<tr><td>${k + 1}</td><td>${num(x.g)}</td><td>${num(x.l)}</td><td class="r">${num(x.cft)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td colspan="3"><b>${t('{n} logs', { n: l.logs.length })}</b></td><td class="r"><b>${num(l.cft)}</b></td></tr></tfoot></table>${l.note ? `<p class="ins">${esc(l.note)}</p>` : ''}<p class="muted sm">${l.by ? t('Saved by {x}', { x: esc(l.by) }) : ''}${l.stocked ? ' · ' + t('added to stock') : ''}</p></div></div>
    <div class="mf"><button class="btn dangerb" data-act="load-del" data-id="${id}">${ic('trash')}${t('Delete')}</button><button class="btn" data-act="load-edit" data-id="${id}">${ic('edit')}${t('Edit')}</button><button class="btn pri" data-act="close">${t('Done')}</button></div></div>`);
}

/* ---------- buttons ---------- */
document.addEventListener('click', e => {
  const el = e.target;
  const lb = el.closest('[data-lgb]'); if (lb) { S.lgb = lb.dataset.lgb; render(); return; }
  const sb = el.closest('[data-scb]'); if (sb && S.sc) { S.sc.d.biz = sb.dataset.scb; S.sc.d.lines.forEach(l => { if (l.itemId && store.item(l.itemId).biz !== S.sc.d.biz) l.itemId = ''; }); memoReview(); return; }
  const lr = el.closest('[data-load]'); if (lr && !el.closest('[data-act]')) { loadView(lr.dataset.load); return; }
  const a = el.closest('[data-act]'); if (!a) return;
  switch (a.dataset.act) {
    case 'scan-memo': scanStart('memo'); break;
    case 'scan-logs': scanStart('logs'); break;
    case 'logs-manual': S.sc = { kind: 'logs' }; logsBlank(); break;
    case 'scan-manual': if (!S.sc) break; S.sc.kind === 'memo' ? memoBlank() : logsBlank(); break;
    case 'scan-edit': S.sc.step = 'edit'; S.sc.kind === 'memo' ? memoReview() : logsReview(); break;
    case 'scan-view': S.sc.step = 'view'; S.sc.kind === 'memo' ? memoReview() : logsReview(); break;
    case 'scan-zoom': a.classList.toggle('big'); break;
    case 'scl-add': S.sc.d.lines.push({ itemId: '', desc: '', qty: 1, unit: '', rate: 0, read: 0 }); memoReview(); break;
    case 'scl-rm': S.sc.d.lines.splice(+a.dataset.k, 1); memoReview(); break;
    case 'memo-save': memoSave(); break;
    case 'lgr-add': S.sc.d.groups[+a.dataset.g].logs.push({ g: '', l: '', read: 0 }); logsReview(); { const ins = $$(`[data-lgr^="${a.dataset.g}|"][data-lgr$="|g"]`); ins[ins.length - 1].focus(); } break;
    case 'lgr-rm': S.sc.d.groups[+a.dataset.g].logs.splice(+a.dataset.k, 1); logsReview(); break;
    case 'lgg-add': S.sc.d.groups.push(logsGroupBlank()); logsReview(); break;
    case 'logs-save': logsSave(); break;
    case 'load-edit': { const l = store.s.loads.find(x => x.id === a.dataset.id); needPin(() => { S.sc = { kind: 'logs', step: 'edit', photo: l.scan && FILES.get(l.scan) ? FILES.get(l.scan).data : null, fileId: l.scan, replace: l.id,
        d: { unclear: [], groups: [{ date: l.date, supplier: l.supplier, truck: l.truck, wood: l.wood, woodText: l.woodText || '', note: l.note || '', readTotal: 0, logs: l.logs.map(x => ({ g: x.g, l: x.l, read: 0 })), stock: false, itemId: logItemFor(l.wood) }] } };
        logsReview(); }, t('Needed to change the log book')); break; }
    case 'load-del': { const id = a.dataset.id; needPin(() => { const l = store.s.loads.find(x => x.id === id); store.s.loads = store.s.loads.filter(x => x.id !== id); logIt('stock', t('Log book entry deleted: {t}, {v} CFT', { t: l.truck || l.supplier || '–', v: num(l.cft) })); closeOv('#ov2'); closeOv(); render(); toast(t('Deleted')); }, t('Needed to change the log book')); break; }
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'scanin') { const f = el.files && el.files[0]; el.value = ''; if (f) scanPhoto(f); return; }
  if (!S.sc || !S.sc.d) return;
  if (el.dataset.scf) { const k = el.dataset.scf; S.sc.d[k] = el.type === 'checkbox' ? el.checked : el.value; if (['date', 'method', 'stock'].includes(k)) return; memoReviewSoon(); return; }
  if (el.dataset.scl) { const [k, f] = el.dataset.scl.split('|'); const l = S.sc.d.lines[+k]; l[f] = el.value; if (f === 'itemId' && el.value) { const it = store.item(el.value); if (!n0(l.rate)) l.rate = it.rate; l.unit = it.unit; } memoReviewSoon(); return; }
  if (el.dataset.lgf) { const [g, f] = el.dataset.lgf.split('|'), G = S.sc.d.groups[+g]; G[f] = el.type === 'checkbox' ? el.checked : el.value; if (f === 'wood' && el.value) G.itemId = logItemFor(el.value) || G.itemId; return; }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'lgq') { S.lgq = el.value; clearTimeout(S.lgqT); S.lgqT = setTimeout(() => { render(); const i = $('#lgq'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); return; }
  if (!S.sc || !S.sc.d) return;
  if (el.dataset.lgr) { const [g, k, f] = el.dataset.lgr.split('|'), G = S.sc.d.groups[+g], x = G.logs[+k]; x[f] = el.value; x.read = 0; const c = lcft(x), o = $(`#lgc-${g}-${k}`); if (o) o.textContent = c ? num(c) : ''; const tt = $('#lgt-' + g); if (tt) tt.textContent = t('{n} logs · {v} CFT', { n: G.logs.filter(lcft).length, v: num(gTotal(G)) }); return; }
  if (el.dataset.scl) { const [k, f] = el.dataset.scl.split('|'), l = S.sc.d.lines[+k]; l[f] = el.value; if (f === 'qty' || f === 'rate') { const o = $('#sca-' + k); if (o) o.textContent = money(n0(l.qty) * n0(l.rate)); } return; }
  if (el.dataset.scf && el.dataset.scf !== 'stock') S.sc.d[el.dataset.scf] = el.value;
});
let MRS = null; const memoReviewSoon = () => { clearTimeout(MRS); MRS = setTimeout(() => { const f = document.activeElement && document.activeElement.dataset ? (document.activeElement.dataset.scf || document.activeElement.dataset.scl) : null; memoReview(); if (f) { const n = $(`[data-scf="${f}"], [data-scl="${f}"]`); if (n) n.focus(); } }, 0); };
document.addEventListener('keydown', e => { const el = e.target; if (e.key === 'Enter' && el.dataset && el.dataset.lgr && el.dataset.lgr.endsWith('|l')) { const [g, k] = el.dataset.lgr.split('|'); if (+k === S.sc.d.groups[+g].logs.length - 1) { e.preventDefault(); $(`[data-act=lgr-add][data-g="${g}"]`).click(); } } });
