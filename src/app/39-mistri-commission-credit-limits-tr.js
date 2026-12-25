/* ================= mistri commission, credit limits, TrxID, stock count, owner withdrawals, activity log,
   profit statement, slow stock, saw job slips, attendance by month, text size, invoice links ================= */
const MOBILE_PAY = ['bKash', 'Nagad'];
const NEWC = ['custs', 'mistris', 'mpay', 'draws', 'counts', 'log', 'loads'];
function ensureColls() { NEWC.forEach(k => { if (!Array.isArray(store.s[k])) store.s[k] = []; }); }
function seedDemo() { // a little sample so the new pages are not empty (only on the sample data, never online)
  if (SYNC.on() || store.s.mistris.length || !store.s.invoices.some(i => /^s\d/.test(i.id))) return;
  store.s.mistris.push({ id: 'mi1', name: 'Kamal Mistri', phone: '01913-445566', pct: 3 }, { id: 'mi2', name: 'Babul Contractor', phone: '01716-220981', pct: 2 });
  const pick = (biz, n) => store.s.invoices.filter(i => i.biz === biz && !isWalkIn(i.customer.name) && live(i)).sort((a, b) => b.date.localeCompare(a.date)).slice(1, n + 1);
  pick('furniture', 3).forEach(i => i.mistri = { id: 'mi1', pct: 3, fixed: 0 });
  pick('timber', 3).forEach(i => i.mistri = { id: 'mi2', pct: 2, fixed: 0 });
  const d5 = plusDays(isoDay(), -5);
  store.s.mpay.push({ id: 'mp1', mistriId: 'mi1', date: d5, amount: 1500, method: 'Cash', note: '' });
  store.s.expenses.push({ id: 'e-mp1', date: d5, biz: 'both', cat: 'commission', amount: 1500, method: 'Cash', note: 'Commission: Kamal Mistri', mpay: 'mp1' });
  store.s.draws.push({ id: 'dr1', date: plusDays(isoDay(), -3), amount: 5000, method: 'Cash', biz: 'both', note: 'Family expenses' });
  store.save(true);
}
ensureColls(); seedDemo();
['reset', 'replaceAll'].forEach(m => { const f = store[m]; store[m] = (...a) => { const r = f.apply(store, a); ensureColls(); if (m === 'reset') seedDemo(); return r; }; });
function logIt(kind, text, ref) { ensureColls(); store.s.log.push({ id: 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), date: isoDay(), time: nowTime(), by: whoNow(), kind, text, ref: ref || null }); store.save(); }
const daysSince = d => d ? Math.round((Date.parse(isoDay() + 'T12:00') - Date.parse(d + 'T12:00')) / 864e5) : 9999;
const ymLabel = (ym, lang = S.ui) => new Date(ym + '-01T12:00').toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { month: 'long', year: 'numeric' });
const monthEnd = ym => { const [y, m] = ym.split('-').map(Number); return `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`; };
const ymShift = (ym, n) => { const d = new Date(ym + '-01T12:00'); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 7); };

/* ---------- text size ---------- */
const TXT_KEY = 'chanpara-text';
let TXT = 'n'; try { TXT = localStorage.getItem(TXT_KEY) || 'n'; } catch (e) {}
const applyText = () => { document.documentElement.dataset.text = TXT; };
applyText();
const textSizeRow = () => `<div class="sw-row"><span><b>${t('Text size')}</b><br><small class="muted">${t('Bigger text on this device')}</small></span><div class="seg2">${[['n', 'A'], ['l', 'A+'], ['xl', 'A++']].map(([k, l]) => `<button data-txt="${k}" class="${TXT === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;

/* ---------- links on the invoice (Facebook, website, WhatsApp) and item photos ---------- */
const FB_SVG = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H7.9v3h2.6V21z"/></svg>';
const normUrl = u => /^https?:\/\//i.test(u) ? u : 'https://' + String(u).replace(/^\/+/, '');
const showUrl = u => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
function docLinks(biz, lang) {
  const L = (PREFS.links || {})[biz] || {}, bn = lang === 'bn', items = [];
  if (L.fb) items.push(['fb', normUrl(L.fb), showUrl(normUrl(L.fb)), FB_SVG]);
  if (L.web) items.push(['web', normUrl(L.web), showUrl(normUrl(L.web)), ic('globe')]);
  if (!items.length) return '';
  items.push(['wa', 'https://wa.me/' + waNumber(OWNER.mobile), bn ? 'হোয়াটসঅ্যাপে মেসেজ দিন' : 'Message us on WhatsApp', ic('wa')]);
  return `<div class="d-links"><span>${bn ? 'অনলাইনে আমরা' : 'Find us online'}</span>${items.map(([k, u, txt, icon]) => `<a class="d-ln ${k}" href="${esc(u)}" target="_blank" rel="noopener" data-pdflink="${esc(u)}">${icon}<b>${esc(txt)}</b></a>`).join('')}</div>`;
}
const linePhoto = l => { if (!PREFS.invPhotos || !l.itemId) return ''; const it = store.item(l.itemId), ph = it && photoOf(it); return ph ? `<img class="d-lp" src="${ph}" alt="">` : ''; };
const _msgFor = msgFor;
msgFor = inv => { const L = (PREFS.links || {})[inv.biz] || {}, bn = inv.lang !== 'en', x = [L.fb && (bn ? 'ফেসবুক: ' : 'Facebook: ') + normUrl(L.fb), L.web && (bn ? 'ওয়েবসাইট: ' : 'Website: ') + normUrl(L.web)].filter(Boolean); return _msgFor(inv) + (x.length ? '\n' + x.join('\n') : ''); };
function ownerExtraSettings() {
  const L = PREFS.links || {}, row = b => `<div class="f2 plain"><label class="fld">${bizShort(b)} · Facebook<input data-link="${b}|fb" value="${esc((L[b] || {}).fb || '')}" placeholder="facebook.com/yourpage"></label><label class="fld">${bizShort(b)} · ${t('Website')}<input data-link="${b}|web" value="${esc((L[b] || {}).web || '')}" placeholder="www.example.com"></label></div>`;
  return `<h4 class="sh">${ic('share')}${t('Links on the invoice')}</h4><p class="muted sm" style="margin:0">${t('Customers can tap these on the PDF invoice. Leave a box empty to hide it.')}</p>${row('timber')}${row('furniture')}
    <div class="sw-row"><span><b>${t('Show item photos on invoices')}</b><br><small class="muted">${t('A small photo next to each item that has one')}</small></span><button class="toggle ${PREFS.invPhotos ? 'on' : ''}" data-act="invph-toggle" role="switch" aria-checked="${!!PREFS.invPhotos}" aria-label="${t('Show item photos on invoices')}"></button></div>
    <h4 class="sh">${ic('wallet')}${t('Credit limit')}</h4><div class="sw-row"><span><b>${t('Usual credit limit')}</b><br><small class="muted">${t('The most any customer may owe. Leave it empty for no limit. Give a customer their own limit on the Customers page.')}</small></span><input id="credef" inputmode="decimal" value="${esc(PREFS.credDefault ?? '')}" placeholder="${t('No limit')}" style="width:140px"></div>`;
}

/* ---------- credit limits ---------- */
const custKey = (biz, name) => biz + ':' + String(name || '').trim();
const custRec = (biz, name) => store.s.custs.find(x => x.id === custKey(biz, name));
function limitOf(biz, name) { const r = custRec(biz, name); if (r && r.limit !== undefined && r.limit !== null && r.limit !== '') return +r.limit; return PREFS.credDefault !== undefined && PREFS.credDefault !== null && PREFS.credDefault !== '' ? +PREFS.credDefault : null; }
function credCheck(c, tt) {
  const name = String(c.name || '').trim(); if (!name || isWalkIn(name) || !tt.due) return { over: false };
  const limit = limitOf(S.biz, name); if (limit === null) return { over: false };
  const owe = (store.customers(S.biz).find(x => x.name === name) || {}).due || 0, after = owe + tt.due;
  return { over: after > limit, limit, owe, after };
}
function credWarn(c, tt) { const el = $('#credw'); if (!el) return; const r = credCheck(c, tt); if (!r.over) c.credOk = false; el.innerHTML = r.over ? `<p class="warnp">${ic('alert')}<span>${t('{x} already owes {o}. With this bill it becomes {a}, over the credit limit of {l}.', { x: esc(c.name), o: money(r.owe), a: money(r.after), l: money(r.limit) })}</span></p>` : ''; }
const custLimitLine = c => { const l = limitOf(S.biz, c.name); return l === null ? '' : `<div class="limline ${c.due > l ? 'over' : ''}">${ic('lock')}${t('Credit limit {a}', { a: money(l) })}${c.due > l ? ' · ' + t('over the limit') : ''}</div>`; };
function limitModal(c) {
  const r = custRec(S.biz, c.name);
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Credit limit')}">${mhead(avatar(c.name), t('Credit limit'), `${esc(cName(c))} · ${t('owes {a}', { a: money(c.due) })}`)}
    <div class="mb"><label class="fld">${t('Most this customer may owe')} ৳<input id="lim-a" inputmode="decimal" value="${r && r.limit !== '' && r.limit !== undefined ? r.limit : ''}" placeholder="${PREFS.credDefault !== '' && PREFS.credDefault !== undefined ? t('Usual: {a}', { a: money(PREFS.credDefault) }) : t('No limit')}" autofocus></label>
      <p class="muted sm" style="margin:0">${t('Empty means the usual limit from Settings. 0 means cash only.')}</p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="lim-save">${ic('check')}${t('Save')}</button></div></div>`);
  S.limFor = { biz: S.biz, name: c.name };
}

/* ---------- mistri / contractor commission ---------- */
const mistriName = id => (store.s.mistris.find(m => m.id === id) || {}).name || (id === '__new' ? t('New mistri') : '');
const commOf = inv => !inv.mistri || !inv.mistri.id || inv.cancelled ? 0 : +inv.mistri.fixed > 0 ? Math.round(+inv.mistri.fixed) : Math.round(totals(inv).total * (+inv.mistri.pct || 0) / 100);
const mMode = m => m.mode || (+m.fixed > 0 ? 'fixed' : 'pct');
function cartMistri(c) {
  const m = c.mistri; if (!m || !m.id) return null;
  if (m.id === '__new') { const name = String(m.nname || '').trim(); if (!name) return null; const x = { id: 'mi' + Date.now().toString(36), name, phone: String(m.nphone || '').trim(), pct: n0(m.pct) || 0 }; store.s.mistris.push(x); m.id = x.id; }
  return mMode(m) === 'fixed' ? { id: m.id, pct: 0, fixed: n0(m.fixed) } : { id: m.id, pct: n0(m.pct), fixed: 0 };
}
function mistriEst(c) { const m = c.mistri; return mMode(m) === 'fixed' ? n0(m.fixed) : Math.round(totals(cartInv(c)).total * n0(m.pct) / 100); }
function mistriPanel(c) {
  const m = c.mistri, mode = mMode(m);
  return `<div class="dpanel mpanel"><div class="g"><label>${t('Mistri / contractor')}<select id="mis"><option value="">${t('Choose…')}</option>${store.s.mistris.map(x => `<option value="${x.id}" ${m.id === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="__new" ${m.id === '__new' ? 'selected' : ''}>+ ${t('New mistri')}</option></select></label>
    <div class="lbl">${t('Commission')}<span class="seg2"><button data-mmode="pct" class="${mode === 'pct' ? 'on' : ''}">%</button><button data-mmode="fixed" class="${mode === 'fixed' ? 'on' : ''}">৳</button></span></div>
    ${mode === 'pct' ? `<label>${t('Percent')}<input id="mpct" inputmode="decimal" value="${esc(m.pct ?? '')}" placeholder="0"></label>` : `<label>${t('Amount')} ৳<input id="mfix" inputmode="decimal" value="${esc(m.fixed || '')}" placeholder="0"></label>`}
    ${m.id === '__new' ? `<label>${t('Name')}<input id="mnn" value="${esc(m.nname || '')}"></label><label>${t('Mobile')}<input id="mnp" inputmode="tel" value="${esc(m.nphone || '')}"></label>` : ''}
    <p class="wide muted sm" id="mest" style="margin:0">${t('Commission on this bill: {a}. Not printed on the invoice.', { a: money(mistriEst(c)) })}</p></div></div>`;
}
const mStats = m => { const l = store.s.invoices.filter(i => i.mistri && i.mistri.id === m.id && live(i)), earned = sumOf(l, commOf), pays = store.s.mpay.filter(p => p.mistriId === m.id), paid = sumOf(pays, p => p.amount); return { l, pays, earned, paid, owed: earned - paid, sales: sumOf(l, i => totals(i).total) }; };
PAGES.mistri = function () {
  const month = isoDay().slice(0, 7), ms = store.s.mistris, st = Object.fromEntries(ms.map(m => [m.id, mStats(m)]));
  const owed = sumOf(ms, m => Math.max(0, st[m.id].owed)), mEarn = sumOf(ms, m => sumOf(st[m.id].l.filter(i => i.date.startsWith(month)), commOf)), mPaid = sumOf(store.s.mpay.filter(p => p.date.startsWith(month)), p => p.amount);
  const mBills = sumOf(ms, m => st[m.id].l.filter(i => i.date.startsWith(month)).length);
  const open = S.mopen;
  return `<section class="kpis">
      <div class="card kpi flat" style="--k:var(--bad)"><div class="kpi-top"><span class="kpi-ic">${ic('wallet')}</span></div><div class="kpi-l">${t('You owe mistris')}</div><div class="kpi-v">${money(owed)}</div><div class="kpi-s">${t('commission not paid yet')}</div></div>
      <div class="card kpi flat" style="--k:var(--acc)"><div class="kpi-top"><span class="kpi-ic">${ic('hammer')}</span></div><div class="kpi-l">${t('Commission earned this month')}</div><div class="kpi-v">${money(mEarn)}</div><div class="kpi-s">${t('{n} bills brought by mistris', { n: mBills })}</div></div>
      <div class="card kpi flat" style="--k:var(--good)"><div class="kpi-top"><span class="kpi-ic">${ic('cash')}</span></div><div class="kpi-l">${t('Paid this month')}</div><div class="kpi-v">${money(mPaid)}</div><div class="kpi-s">${t('also counted in Expenses')}</div></div>
      <div class="card kpi flat" style="--k:var(--gold2)"><div class="kpi-top"><span class="kpi-ic">${ic('users')}</span></div><div class="kpi-l">${t('Mistris and contractors')}</div><div class="kpi-v">${ms.length}</div><div class="kpi-s">${t('add one from any bill')}</div></div></section>
    <div class="toolbar"><p class="muted" style="margin:0">${t('Tap “Mistri” on a bill to attach one. If the bill changes or gets cancelled, the commission follows it.')}</p><span class="sp"></span><button class="btn pri" data-act="mi-new">${ic('plus')}${t('Add mistri')}</button></div>
    <section class="card"><div class="tblw"><table class="tbl"><thead><tr><th>${t('Mistri')}</th><th class="r">${t('Bills')}</th><th class="r hide-s">${t('Sales brought')}</th><th class="r">${t('Earned')}</th><th class="r hide-s">${t('Paid')}</th><th class="r">${t('Owed')}</th><th><span class="vh">${t('Actions')}</span></th></tr></thead><tbody>
      ${ms.map(m => { const k = st[m.id]; return `<tr><td><div class="who">${avatar(m.name)}<div><b>${esc(m.name)}</b><small>${esc(m.phone || '')}${m.pct ? ' · ' + t('usually {p}%', { p: m.pct }) : ''}</small></div></div></td><td class="r">${k.l.length}</td><td class="r hide-s">${money(k.sales)}</td><td class="r">${money(k.earned)}</td><td class="r hide-s">${money(k.paid)}</td><td class="r amt" style="color:var(--${k.owed > 0 ? 'bad' : 'muted'})">${money(k.owed)}</td>
        <td class="r"><div class="inl"><button class="btn sm" data-act="mi-open" data-id="${m.id}">${t(open === m.id ? 'Hide' : 'History')}</button><button class="btn sm pri" data-act="mi-pay" data-id="${m.id}" ${k.owed > 0 ? '' : 'disabled'}>${t('Pay')}</button></div></td></tr>
        ${open === m.id ? `<tr class="mhist"><td colspan="7"><div class="mh">${[...k.l.map(i => ({ d: i.date, h: `<button class="lnk" data-open="${i.id}">${i.no}</button> · ${esc(cName(i.customer))} · ${money(totals(i).total)}`, a: '+' + money(commOf(i)) })), ...k.pays.map(p => ({ d: p.date, h: `${t('Paid')} · ${methT(p.method)}${p.note ? ' · ' + esc(p.note) : ''}`, a: '−' + money(p.amount) }))].sort((a, b) => b.d.localeCompare(a.d)).map(r => `<div><span class="muted">${dateT(r.d)}</span><span>${r.h}</span><b>${r.a}</b></div>`).join('') || `<p class="muted">${t('Nothing yet.')}</p>`}</div></td></tr>` : ''}`; }).join('') || `<tr><td colspan="7" class="empty">${t('No mistris yet.')}</td></tr>`}</tbody></table></div></section>`;
};
function mistriModal() {
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Add mistri')}">${mhead(`<span class="kpi-ic" style="--k:var(--acc)">${ic('hammer')}</span>`, t('Add mistri'), t('Carpenters or contractors who bring you customers'))}
    <div class="mb"><div class="f2 plain"><label class="fld">${t('Name')}<input id="mi-n" autofocus></label><label class="fld">${t('Mobile')}<input id="mi-p" inputmode="tel"></label><label class="fld">${t('Usual commission %')}<input id="mi-c" inputmode="decimal" placeholder="2"></label></div><p class="berr" id="mi-err" style="padding:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="mi-save">${ic('check')}${t('Save')}</button></div></div>`);
}
function mistriPayModal(id) {
  const m = store.s.mistris.find(x => x.id === id), k = mStats(m);
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Pay commission')}">${mhead(avatar(m.name), t('Pay commission'), `${esc(m.name)} · ${t('owed {a}', { a: money(k.owed) })}`)}
    <div class="mb"><div class="f2 plain"><label class="fld">${t('Amount')} ৳<input id="mp-a" inputmode="decimal" value="${Math.max(0, k.owed)}" autofocus></label><label class="fld">${t('Paid by')}<select id="mp-m">${METHODS.map(x => `<option value="${x}">${methT(x)}</option>`).join('')}</select></label></div>
      <label class="fld">${t('Note')}<input id="mp-n"></label><p class="muted sm" style="margin:0">${t('It is also added to Expenses as “Mistri commission”.')}</p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="mp-save" data-id="${id}">${ic('check')}${t('Save payment')}</button></div></div>`);
}

/* ---------- owner withdrawals ---------- */
const _expPage = PAGES.expenses;
PAGES.expenses = function () {
  const [from, to] = expRange(), list = store.s.draws.filter(d => d.date >= from && d.date <= to).sort((a, b) => b.date.localeCompare(a.date)), tot = sumOf(list, d => d.amount);
  return _expPage() + `<section class="card drawc"><div class="sec-h"><div><h2 class="h3">${t('Taken home by the owner')}</h2><p>${t('Kept out of shop expenses, so profit stays right')}</p></div><button class="btn sm pri" data-act="draw-new">${ic('plus')}${t('Money taken home')}</button></div>
    <div class="tblw"><table class="tbl"><tbody>${list.map(d => `<tr><td class="no" style="font-weight:600">${dateT(d.date)}</td><td>${esc(d.note || '')}<small class="muted"> · ${d.biz === 'both' ? t('Shared') : bizShort(d.biz)}</small></td><td class="hide-s">${methT(d.method)}</td><td class="r amt">${money(d.amount)}</td><td class="r"><button class="rm" data-act="draw-del" data-id="${d.id}" aria-label="${t('Delete')}">${ic('trash')}</button></td></tr>`).join('') || `<tr><td class="empty">${t('Nothing taken home in this period.')}</td></tr>`}</tbody>
    ${list.length ? `<tfoot><tr><td colspan="3">${t('Total')}</td><td class="r amt">${money(tot)}</td><td></td></tr></tfoot>` : ''}</table></div></section>`;
};
function drawModal() {
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Money taken home')}">${mhead(`<span class="kpi-ic" style="--k:var(--gold2)">${ic('home')}</span>`, t('Money taken home'), t('Not a shop expense'))}
    <div class="mb"><label class="fld bigamt">${t('Amount')} ৳<input id="dw-a" inputmode="decimal" autofocus placeholder="0"></label>
      <div class="f2 plain"><label class="fld">${t('From')}<select id="dw-m">${METHODS.map(x => `<option value="${x}">${methT(x)}</option>`).join('')}</select></label><label class="fld">${t('Business')}<select id="dw-b"><option value="both">${t('Shared by both')}</option><option value="timber">${bizShort('timber')}</option><option value="furniture">${bizShort('furniture')}</option></select></label>
        <label class="fld">${t('Date')}<input id="dw-d" type="date" value="${isoDay()}" max="${isoDay()}"></label><label class="fld">${t('Note')}<input id="dw-n" placeholder="${t('e.g. Family expenses')}"></label></div><p class="berr" id="dw-err" style="padding:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="draw-save">${ic('check')}${t('Save')}</button></div></div>`);
}

/* ---------- stock: count day and slow-moving items ---------- */
let LSM = null, LSMt = 0;
function lastSoldMap() { if (LSM && Date.now() - LSMt < 800) return LSM; const m = {}; store.s.invoices.forEach(i => { if (!live(i)) return; i.lines.forEach(l => { if (l.itemId && (!m[l.itemId] || i.date > m[l.itemId])) m[l.itemId] = i.date; }); }); LSM = m; LSMt = Date.now(); return m; }
function stockBanner() {
  const c = store.s.counts.filter(x => x.biz === S.biz).sort((a, b) => b.date.localeCompare(a.date))[0]; if (!c) return '';
  const v = sumOf(c.lines, l => l.value);
  return `<div class="insight">${ic('ruler')}<div>${t('Last stock count: {d}{b}. {n} items differed, worth {a} at cost.', { d: `<b>${dateT(c.date)}</b>`, b: c.by ? ' · ' + esc(c.by) : '', n: c.lines.filter(l => l.diff).length, a: `<b>${(v < 0 ? '−' : '+') + money(Math.abs(v))}</b>` })}</div></div>`;
}
const CNT_R = [['drying', 'Drying / shrinkage'], ['measure', 'Measurement difference'], ['damage', 'Damaged'], ['missing', 'Missing / theft'], ['entry', 'Entry mistake'], ['other', 'Other']];
function countModal() {
  const items = store.items(S.biz).filter(i => !i.service); S.cnt = { biz: S.biz, v: {} };
  overlay(`<div class="modal wide" role="dialog" aria-modal="true" aria-label="${t('Count stock')}">${mhead(`<span class="kpi-ic" style="--k:var(--acc)">${ic('ruler')}</span>`, t('Count stock'), `${bizShort(S.biz)} · ${dateT(isoDay())}`)}
    <div class="mb"><p class="muted sm" style="margin:0">${t('Write what\'s actually in the yard or showroom. Skip anything you didn\'t count.')}</p>
      <div class="cntl">${items.map(it => `<div class="cntr">${thumb(it)}<div class="nm"><b>${esc(iName(it))}</b><small>${t('Book says {q} {u}', { q: num(it.stock), u: unitT(it.unit) })}</small></div><input data-cnt="${it.id}" inputmode="decimal" placeholder="${num(it.stock)}" aria-label="${esc(iName(it))}"><span class="cd" id="cd-${it.id}"></span></div>`).join('')}</div>
      <div class="f2 plain"><label class="fld">${t('Main reason for the differences')}<select id="cnt-r">${CNT_R.map(([k, l]) => `<option value="${k}">${t(l)}</option>`).join('')}</select></label><label class="fld">${t('Note')}<input id="cnt-n"></label></div>
      <p class="muted sm" id="cnt-sum" style="margin:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="cnt-save">${ic('check')}${t('Save count')}</button></div></div>`);
}
function countLines() { return Object.entries(S.cnt.v).filter(([, v]) => String(v).trim() !== '').map(([id, v]) => { const it = store.item(id), counted = r2(n0(v)), diff = r2(counted - it.stock); return { itemId: id, sys: it.stock, counted, diff, value: Math.round(diff * (it.cost || it.rate)) }; }); }

/* ---------- saw job: measure each log, print a slip ---------- */
function jobLogsHtml() {
  const L = S.jm.logs;
  return `<table class="lgt"><thead><tr><th>#</th><th>${t('Girth / বেড় (inch)')}</th><th>${t('Length (feet)')}</th><th class="r">CFT</th><th><span class="vh">${t('Actions')}</span></th></tr></thead><tbody>${L.map((x, k) => { const v = n0(x.g) > 0 && n0(x.l) > 0 ? logCFT(n0(x.g), n0(x.l), 1) : 0;
    return `<tr><td>${k + 1}</td><td><input data-lg="${k}|g" inputmode="decimal" value="${esc(x.g)}" aria-label="${t('Girth')} ${k + 1}"></td><td><input data-lg="${k}|l" inputmode="decimal" value="${esc(x.l)}" aria-label="${t('Length')} ${k + 1}"></td><td class="r" id="lgv-${k}">${v ? num(v) : ''}</td><td>${L.length > 1 ? `<button class="rm" data-act="lg-rm" data-k="${k}" aria-label="${t('Remove')}">${ic('x')}</button>` : ''}</td></tr>`; }).join('')}</tbody></table>
    <button class="lnk addpay" data-act="lg-add">${ic('plus')}${t('Add another log')}</button><p class="muted sm" style="margin:2px 0 0" id="lgtot"></p>`;
}
function jobLogsTotal() {
  let n = 0, v = 0;
  S.jm.logs.forEach((x, k) => { const c = n0(x.g) > 0 && n0(x.l) > 0 ? logCFT(n0(x.g), n0(x.l), 1) : 0, el = $('#lgv-' + k); if (el) el.textContent = c ? num(c) : ''; if (c) { n++; v += c; } });
  v = r2(v); const el = $('#lgtot'); if (el) el.textContent = n ? t('{n} logs · {v} CFT', { n, v: num(v) }) : '';
  if (n && $('#jcft')) $('#jcft').value = String(v);
}
function slipDoc(j) {
  const bn = S.ui === 'bn', w = WOOD[j.wood] || WOOD.none, L = j.logList || [], b = BIZ.timber;
  return `<article class="jobsheet slip"><header><div><small>${bn ? b.bn : b.en}</small><h2>${t('Saw job slip')} ${j.no}</h2><small>${t('Mobile')} ${OWNER.mobile} · ${OWNER.office}</small></div><div class="due">${t('Date')}<b>${dateT(j.date)}</b></div></header>
    <dl><dt>${t('Customer')}</dt><dd>${esc(cName(j.customer))}${j.customer.phone ? ' · ' + esc(j.customer.phone) : ''}</dd><dt>${t('Wood')}</dt><dd>${bn ? w.bn : w.en}</dd><dt>${t('Rate')}</dt><dd>${money(j.rate)} / ${unitT('CFT')}</dd></dl>
    ${L.length ? `<table class="sl-t"><thead><tr><th>#</th><th>${t('Girth / বেড় (inch)')}</th><th>${t('Length (feet)')}</th><th class="r">CFT</th></tr></thead><tbody>${L.map((x, k) => `<tr><td>${k + 1}</td><td>${num(x.g)}</td><td>${num(x.l)}</td><td class="r">${num(logCFT(x.g, x.l, 1))}</td></tr>`).join('')}</tbody></table>` : `<p class="ins">${t('{n} logs', { n: j.logs })}</p>`}
    <div class="sl-tot"><span>${t('{n} logs', { n: L.length || j.logs })}</span><span>${t('Total')} <b>${num(j.cft)} ${unitT('CFT')}</b></span><span>${t('Sawing charge about')} <b>${money(Math.round(j.cft * j.rate))}</b></span></div>
    ${j.note ? `<p class="ins">${esc(j.note)}</p>` : ''}
    <p class="muted" style="margin:0">${t('Please bring this slip when you collect your timber.')}</p>
    <footer><span>${t('Customer signature')}</span><span>${t('For the mill')}</span></footer></article>`;
}
function sawSlip(id) {
  const j = store.s.jobs.find(x => x.id === id); if (!j) return;
  overlay(`<div class="drawer" role="dialog" aria-modal="true" aria-label="${t('Saw job slip')}"><div class="dbar"><div><h3>${t('Saw job slip')} ${j.no}</h3><small>${t('Give it to the customer with their logs')}</small></div><div class="r"><button class="btn sm pri" data-act="print">${ic('print')}${t('Print')}</button><button class="btn sm" data-act="slip-pdf" data-id="${id}">${ic('download')}PDF</button><button class="ibtn" data-act="close" aria-label="${t('Close')}">${ic('x')}</button></div></div>
    <div class="dbody">${slipDoc(j)}</div></div>`, 'drawer-ov');
}

/* ---------- attendance by month ---------- */
const _staffPage = PAGES.staff;
PAGES.staff = function () {
  const vt = `<div class="seg2 stv">${[['week', 'This week & pay'], ['month', 'Attendance by month'], ['times', 'Check-in times']].map(([k, l]) => `<button data-stv="${k}" class="${(S.stv || 'week') === k ? 'on' : ''}">${t(l)}</button>`).join('')}</div>`;
  return vt + (S.stv === 'month' ? attMonth() : S.stv === 'times' ? attTimes() : _staffPage());
};
function attMonth() {
  const today = isoDay(), ym = S.attm || today.slice(0, 7), nd = +monthEnd(ym).slice(8), days = [...Array(nd)].map((_, i) => `${ym}-${String(i + 1).padStart(2, '0')}`);
  const list = store.s.staff.filter(p => p.active !== false && (S.stf === 'all' || !S.stf || p.biz === S.stf || p.biz === 'both'));
  const v = (d, p) => store.attOf(d, p.id), isFri = d => new Date(d + 'T12:00').getDay() === 5;
  const cnt = p => { const o = { p: 0, h: 0, a: 0, ad: [] }; days.forEach(d => { const x = v(d, p); if (x === 1) o.p++; else if (x === .5) o.h++; else if (x === 0) { o.a++; o.ad.push(+d.slice(8)); } }); return o; };
  const C = Object.fromEntries(list.map(p => [p.id, cnt(p)]));
  const byDay = days.map(d => ({ d, ab: list.filter(p => v(d, p) === 0), hf: list.filter(p => v(d, p) === .5) })).filter(x => x.ab.length || x.hf.length).reverse();
  const most = [...list].sort((a, b) => C[b.id].a - C[a.id].a)[0];
  const cell = (d, p) => { const x = v(d, p); return `<button class="att mini ${x === 1 ? 'p' : x === .5 ? 'h' : x === 0 ? 'a' : ''} ${d === today ? 'today' : ''} ${isFri(d) ? 'fri' : ''}" data-att="${d}|${p.id}" ${d > today ? 'disabled' : ''} aria-label="${esc(p.name)} ${dateT(d)}">${x === 1 ? t('P') : x === .5 ? '½' : x === 0 ? t('A') : ''}</button>`; };
  return `<div class="toolbar"><div class="mnav"><button class="ibtn" data-attm="-1" aria-label="${t('Previous month')}">${ic('chev')}</button><b>${ymLabel(ym)}</b><button class="ibtn" data-attm="1" ${ym >= today.slice(0, 7) ? 'disabled' : ''} aria-label="${t('Next month')}">${ic('chev')}</button></div>
      <div class="chips">${[['all', 'All'], ['timber', bizShort('timber')], ['furniture', bizShort('furniture')]].map(([k, l]) => `<button class="chip ${(S.stf || 'all') === k ? 'on' : ''}" data-stf="${k}">${t(l)}</button>`).join('')}</div><span class="sp"></span>
      ${most && C[most.id].a ? `<span class="muted">${t('Most absent: {x} ({n} days)', { x: `<b>${esc(most.name)}</b>`, n: C[most.id].a })}</span>` : ''}</div>
    <section class="card"><div class="tblw"><table class="tbl attm"><thead><tr><th>${t('Staff')}</th>${days.map(d => `<th class="c ${isFri(d) ? 'fri' : ''} ${d === today ? 'today' : ''}"><small>${dayName(new Date(d + 'T12:00').getDay(), true).slice(0, 2)}</small>${+d.slice(8)}</th>`).join('')}<th class="r">${t('P')}</th><th class="r">½</th><th class="r">${t('A')}</th></tr></thead><tbody>
      ${list.map(p => `<tr><td><b>${esc(p.name)}</b><small>${esc(t(p.role))}</small></td>${days.map(d => `<td class="c ${isFri(d) ? 'fri' : ''}">${cell(d, p)}</td>`).join('')}<td class="r">${C[p.id].p}</td><td class="r">${C[p.id].h}</td><td class="r ${C[p.id].a ? 'bad' : ''}">${C[p.id].a}</td></tr>`).join('')}</tbody></table></div>
      <p class="muted sm" style="padding:0 22px 14px">${t('Tap a box to change it: P = present, ½ = half day, A = absent. Fridays are shaded.')}</p></section>
    <section class="abs2"><div class="card"><div class="sec-h"><div><h2 class="h3">${t('Who was absent')}</h2><p>${t('Day by day')}</p></div></div><div class="absl">${byDay.map(x => `<div><b>${dayName(new Date(x.d + 'T12:00').getDay())}, ${dateT(x.d)}</b><span>${x.ab.map(p => `<em class="a">${esc(p.name)}</em>`).join('')}${x.hf.map(p => `<em class="h">${esc(p.name)} ½</em>`).join('')}</span></div>`).join('') || `<p class="empty">${t('Nobody was absent this month.')}</p>`}</div></div>
      <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Absent days per person')}</h2><p>${ymLabel(ym)}</p></div></div><div class="absl">${list.filter(p => C[p.id].a).sort((a, b) => C[b.id].a - C[a.id].a).map(p => `<div><b>${esc(p.name)} · ${t('{n} days', { n: C[p.id].a })}</b><span class="muted">${C[p.id].ad.join(', ')}</span></div>`).join('') || `<p class="empty">${t('Nobody was absent this month.')}</p>`}</div></div></section>`;
}

/* ---------- activity log ---------- */
const ACT_K = { pay: ['Payments', 'wallet'], inv: ['Invoices', 'file'], stock: ['Stock', 'box'], money: ['Money', 'cash'] };
const actKind = k => k.startsWith('pay') ? 'pay' : k === 'inv-edit' || k === 'cancel' ? 'inv' : k === 'stock' ? 'stock' : 'money';
PAGES.activity = function () {
  const ev = [];
  store.s.invoices.forEach(i => (i.changes || []).forEach(c => ev.push({ date: c.date, time: c.time || '', by: c.by, k: actKind(c.kind), text: `${i.no} · ${changeText(c)}`, ref: i.id })));
  store.s.log.forEach(l => ev.push({ date: l.date, time: l.time, by: l.by, k: actKind(l.kind), text: l.text, ref: l.ref }));
  ev.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const f = S.actf || 'all', list = ev.filter(e => f === 'all' || e.k === f).slice(0, 300);
  const groups = []; list.forEach(e => { const g = groups[groups.length - 1]; if (g && g.d === e.date) g.l.push(e); else groups.push({ d: e.date, l: [e] }); });
  return `<div class="toolbar"><div class="chips"><button class="chip ${f === 'all' ? 'on' : ''}" data-actf="all">${t('All')}<em>${ev.length}</em></button>${Object.entries(ACT_K).map(([k, [l]]) => `<button class="chip ${f === k ? 'on' : ''}" data-actf="${k}">${t(l)}<em>${ev.filter(e => e.k === k).length}</em></button>`).join('')}</div><span class="sp"></span><span class="muted">${t('Every change to money or stock, and who made it.')}</span></div>
    <section class="card actl">${groups.map(g => `<h4>${dayName(new Date(g.d + 'T12:00').getDay())}, ${dateT(g.d)}</h4>${g.l.map(e => `<div class="ar"><span class="mi sm" style="--m:var(--${e.k === 'pay' ? 'acc' : e.k === 'inv' ? 'warn' : e.k === 'stock' ? 'good' : 'gold2'})">${ic(ACT_K[e.k][1])}</span><span class="tx">${esc(e.text)}<small>${esc(e.time || '')}${e.by ? ' · ' + esc(e.by) : ''}</small></span>${e.ref && store.s.invoices.some(i => i.id === e.ref) ? `<button class="btn sm" data-open="${e.ref}">${t('Open')}</button>` : ''}</div>`).join('')}`).join('') || `<p class="empty">${t('Nothing recorded yet. Payment edits, cancelled invoices, stock counts, money taken home and credit limit changes will show up here.')}</p>`}</section>`;
};

/* ---------- monthly profit statement ---------- */
function stmtFacts(ym, scope) {
  const from = ym + '-01', to = monthEnd(ym), inP = d => d >= from && d <= to, bizs = scope === 'both' ? ['timber', 'furniture'] : [scope];
  const one = b => { // b = 'timber' | 'furniture' | null (all chosen)
    const bs = b ? [b] : bizs, invs = store.s.invoices.filter(i => bs.includes(i.biz) && inP(i.date) && live(i));
    const sales = sumOf(invs, i => totals(i).total), cogs = sumOf(invs, i => sumOf(i.lines, lineCost)), expBy = {};
    store.s.expenses.filter(e => inP(e.date)).forEach(e => { const v = b ? expShare(e, b) : scope === 'both' ? e.amount : expShare(e, scope); if (v) expBy[e.cat] = (expBy[e.cat] || 0) + v; });
    const exp = sumOf(Object.values(expBy), v => v), share = d => b ? (d.biz === b ? d.amount : d.biz === 'both' ? d.amount / 2 : 0) : scope === 'both' ? d.amount : (d.biz === scope ? d.amount : d.biz === 'both' ? d.amount / 2 : 0);
    const all = store.s.invoices.filter(i => bs.includes(i.biz)), purs = store.s.purchases.filter(p => bs.includes(p.biz));
    return { n: invs.length, sales, cogs, gp: sales - cogs, expBy, exp, net: sales - cogs - exp, drawn: sumOf(store.s.draws.filter(d => inP(d.date)), share),
      recv: sumOf(all, i => sumOf(i.payments.filter(p => inP(p.date)), p => p.amount)), bought: sumOf(purs.filter(p => inP(p.date)), p => store.purchaseTotal(p)),
      supPaid: sumOf(purs, p => sumOf(p.payments.filter(x => inP(x.date)), x => x.amount)), owed: sumOf(all, i => totals(i).due), supOwed: sumOf(purs, p => store.purchaseDue(p)),
      stock: sumOf(store.s.items.filter(i => bs.includes(i.biz) && !i.service), i => Math.max(0, i.stock) * (i.cost || 0)) };
  };
  const cols = bizs.length > 1 ? [...bizs, null] : [null];
  return { ym, from, to, scope, cols, f: cols.map(one) };
}
function stmtDoc(ym, scope) {
  const F = stmtFacts(ym, scope), bn = S.ui === 'bn', M = v => money(v), cats = [...new Set(F.f.flatMap(x => Object.keys(x.expBy)))].sort((a, b) => (F.f[F.f.length - 1].expBy[b] || 0) - (F.f[F.f.length - 1].expBy[a] || 0));
  const hd = F.cols.map(b => `<th class="r">${b ? bizShort(b) : F.cols.length > 1 ? t('Total') : (scope === 'both' ? t('Both businesses') : bizShort(scope))}</th>`).join('');
  const row = (label, fn, cls = '') => `<tr class="${cls}"><td>${label}</td>${F.f.map(x => `<td class="r">${fn(x)}</td>`).join('')}</tr>`;
  const pct = x => x.sales ? Math.round(x.net / x.sales * 100) + '%' : '–';
  return `<article class="jobsheet stmt"><header><div><small>${bn ? 'মেসার্স চনপাড়া' : 'M/S Chanpara'} · ${scope === 'both' ? t('Both businesses') : bizShort(scope)}</small><h2>${t('Profit statement')}</h2><small>${OWNER[bn ? 'bn' : 'en']} · ${OWNER.mobile}</small></div><div class="due">${t('Month')}<b>${ymLabel(ym)}</b></div></header>
    <table class="st-t"><thead><tr><th><span class="vh">${t('Actions')}</span></th>${hd}</tr></thead><tbody>
      ${row(t('Sales'), x => M(x.sales))}${row(t('Invoices'), x => x.n, 'muted')}
      ${row('− ' + t('Cost of the goods sold'), x => M(x.cogs))}
      ${row(t('Gross profit'), x => M(x.gp), 'sub')}
      <tr class="gap"><td colspan="${F.cols.length + 1}">${t('Expenses')}</td></tr>
      ${cats.map(c => row('− ' + t((EXC[c] || EXC.other)[0]), x => x.expBy[c] ? M(Math.round(x.expBy[c])) : '–', 'ind')).join('') || row(t('No expenses'), () => '–', 'ind')}
      ${row(t('Total expenses'), x => M(Math.round(x.exp)), 'sub')}
      ${row(t('Net profit'), x => M(Math.round(x.net)), 'net')}${row(t('Net profit as % of sales'), pct, 'muted')}
      <tr class="gap"><td colspan="${F.cols.length + 1}">${t('Other money this month')}</td></tr>
      ${row(t('Taken home by the owner'), x => M(Math.round(x.drawn)), 'ind')}${row(t('Money received from customers'), x => M(x.recv), 'ind')}${row(t('Goods bought from suppliers'), x => M(x.bought), 'ind')}${row(t('Paid to suppliers'), x => M(x.supPaid), 'ind')}
      <tr class="gap"><td colspan="${F.cols.length + 1}">${t('As of today')}</td></tr>
      ${row(t('Customers owe you'), x => M(x.owed), 'ind')}${row(t('You owe suppliers'), x => M(x.supOwed), 'ind')}${row(t('Stock value at cost'), x => M(Math.round(x.stock)), 'ind')}</tbody></table>
    <p class="muted sm" style="margin:0">${t('Cost of goods comes from each item\'s purchase cost. Cancelled invoices aren\'t counted. Made on {d}.', { d: dateT(isoDay()) })}</p>
    <footer><span>${t('Prepared by')}</span><span>${t('Owner signature')}</span></footer></article>`;
}
function stmtView() {
  S.stm = S.stm || ymShift(isoDay().slice(0, 7), new Date().getDate() < 8 ? -1 : 0); S.sts = S.sts || 'both';
  overlay(`<div class="drawer" role="dialog" aria-modal="true" aria-label="${t('Profit statement')}"><div class="dbar"><div><h3>${t('Profit statement')}</h3><small>${ymLabel(S.stm)}</small></div>
    <div class="r"><div class="mnav"><button class="ibtn" data-stm="-1" aria-label="${t('Previous month')}">${ic('chev')}</button><button class="ibtn" data-stm="1" ${S.stm >= isoDay().slice(0, 7) ? 'disabled' : ''} aria-label="${t('Next month')}">${ic('chev')}</button></div>
      <div class="seg2">${[['both', t('Both')], ['timber', bizShort('timber')], ['furniture', bizShort('furniture')]].map(([k, l]) => `<button data-sts="${k}" class="${S.sts === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <button class="btn sm pri" data-act="print">${ic('print')}${t('Print')}</button><button class="btn sm" data-act="stmt-pdf">${ic('download')}PDF</button><button class="ibtn" data-act="close" aria-label="${t('Close')}">${ic('x')}</button></div></div>
    <div class="dbody">${stmtDoc(S.stm, S.sts)}</div></div>`, 'drawer-ov');
}

/* ---------- Excel: extra sheets ---------- */
function extraSheets(sheets, x) {
  const { inP, L, bizL, meth, cust, C, bizs } = x, ms = id => (store.s.mistris.find(m => m.id === id) || {}).name || '';
  const mi = store.s.invoices.filter(i => i.mistri && i.mistri.id && live(i) && bizs.includes(i.biz) && inP(i.date)).sort((a, b) => a.date.localeCompare(b.date));
  sheets.push({ name: L('Mistri commission', 'মিস্ত্রি কমিশন'), total: L('Total', 'মোট'), cols: [C(L('Date', 'তারিখ'), 'd', 13), C(L('Invoice', 'মেমো নং'), 's', 13), C(L('Mistri', 'মিস্ত্রি'), 's', 20), C(L('Customer', 'ক্রেতা'), 's', 22), C(L('Bill total', 'বিলের মোট'), 'n', 13, true), C(L('Commission', 'কমিশন'), 'n', 12, true)],
    rows: [...mi.map(i => [i.date, i.no, ms(i.mistri.id), cust(i.customer), totals(i).total, commOf(i)]), ...store.s.mpay.filter(p => inP(p.date)).map(p => [p.date, L('Paid', 'পরিশোধ') + ' · ' + meth(p.method), ms(p.mistriId), p.note || '', null, -p.amount])] });
  sheets.push({ name: L('Taken home', 'মালিকের নেওয়া'), total: L('Total', 'মোট'), cols: [C(L('Date', 'তারিখ'), 'd', 13), C(L('Business', 'ব্যবসা'), 's', 18), C(L('From', 'থেকে'), 's', 10), C(L('Amount', 'টাকা'), 'n', 12, true), C(L('Note', 'নোট'), 's', 28)],
    rows: store.s.draws.filter(d => inP(d.date)).sort((a, b) => a.date.localeCompare(b.date)).map(d => [d.date, bizL(d.biz), meth(d.method), d.amount, d.note || '']) });
  const cr = []; store.s.counts.filter(c => inP(c.date) && bizs.includes(c.biz)).forEach(c => c.lines.forEach(l => { const it = store.item(l.itemId); cr.push([c.date, it ? (x.lang === 'bn' ? it.bn : it.en) : l.itemId, l.sys, l.counted, l.diff, l.value, c.by || '']); }));
  sheets.push({ name: L('Stock counts', 'স্টক গণনা'), total: L('Total', 'মোট'), cols: [C(L('Date', 'তারিখ'), 'd', 13), C(L('Item', 'মাল'), 's', 28), C(L('Book', 'খাতায়'), 'q', 10), C(L('Counted', 'গোনা'), 'q', 10), C(L('Difference', 'পার্থক্য'), 'q', 11, true), C(L('Value at cost', 'কেনা দামে'), 'n', 13, true), C(L('By', 'যিনি'), 's', 14)], rows: cr });
}

/* ---------- clickable links inside the PDF ---------- */
function addPdfLinks(pdf, root, W, H) {
  const rr = root.getBoundingClientRect(), k = W / rr.width;
  root.querySelectorAll('a[data-pdflink]').forEach(a => { const r = a.getBoundingClientRect(), y = (r.top - rr.top) * k, pg = Math.floor(y / H); if (pg >= pdf.getNumberOfPages()) return; pdf.setPage(pg + 1); pdf.link((r.left - rr.left) * k, y - pg * H, r.width * k, r.height * k, { url: a.dataset.pdflink }); });
}
async function shareOrSave(blob, name) { const file = new File([blob], name, { type: 'application/pdf' }); if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; } } saveFile(file); }

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  const el = e.target, c = carts[S.biz];
  const tx = el.closest('[data-txt]'); if (tx) { TXT = tx.dataset.txt; try { localStorage.setItem(TXT_KEY, TXT); } catch (er) {} applyText(); $$('[data-txt]').forEach(b => b.classList.toggle('on', b === tx)); return; }
  const mm = el.closest('[data-mmode]'); if (mm && c.mistri) { c.mistri.mode = mm.dataset.mmode; renderBill(); return; }
  for (const [attr, key] of [['stv', 'stv'], ['actf', 'actf']]) { const b = el.closest(`[data-${attr}]`); if (b) { S[key] = b.dataset[attr]; render(); return; } }
  const am = el.closest('[data-attm]'); if (am) { S.attm = ymShift(S.attm || isoDay().slice(0, 7), +am.dataset.attm); render(); return; }
  const sm = el.closest('[data-stm]'); if (sm) { S.stm = ymShift(S.stm, +sm.dataset.stm); stmtView(); return; }
  const ss = el.closest('[data-sts]'); if (ss) { S.sts = ss.dataset.sts; stmtView(); return; }
  const a = el.closest('[data-act]'); if (!a) return;
  const id = a.dataset.id;
  switch (a.dataset.act) {
    case 'invph-toggle': PREFS.invPhotos = !PREFS.invPhotos; savePrefs(); a.classList.toggle('on', PREFS.invPhotos); a.setAttribute('aria-checked', PREFS.invPhotos); break;
    case 'ao-mistri': c.mistri = c.mistri ? null : { id: '', mode: 'pct', pct: '' }; renderBill(); break;
    case 'cust-limit': { const cu = CUST[+a.dataset.k]; needPin(() => limitModal(cu), t('Needed to change a credit limit')); break; }
    case 'lim-save': { const f = S.limFor, v = $('#lim-a').value.trim(), r = custRec(f.biz, f.name); const lim = v === '' ? '' : Math.round(n0(v));
      if (r) r.limit = lim; else store.s.custs.push({ id: custKey(f.biz, f.name), biz: f.biz, name: f.name, limit: lim });
      logIt('credit', v === '' ? t('Credit limit for {x} set back to the usual', { x: f.name }) : t('Credit limit for {x} set to {a}', { x: f.name, a: money(lim) })); closeOv(); render(); toast(t('Credit limit saved')); break; }
    case 'mi-new': mistriModal(); break;
    case 'mi-save': { const n = $('#mi-n').value.trim(); if (!n) { $('#mi-err').textContent = t('Enter the name.'); break; } store.s.mistris.push({ id: 'mi' + Date.now().toString(36), name: n, phone: $('#mi-p').value.trim(), pct: n0($('#mi-c').value) }); store.save(); closeOv(); render(); toast(t('{x} added', { x: n })); break; }
    case 'mi-open': S.mopen = S.mopen === id ? null : id; render(); break;
    case 'mi-pay': mistriPayModal(id); break;
    case 'mp-save': { const m = store.s.mistris.find(x => x.id === id), amt = Math.round(n0($('#mp-a').value)); if (!(amt > 0)) { toast(t('Enter an amount above zero')); break; }
      const p = { id: 'mp' + Date.now().toString(36), mistriId: id, date: isoDay(), amount: amt, method: $('#mp-m').value, note: $('#mp-n').value.trim() };
      store.s.mpay.push(p); store.s.expenses.push({ id: 'e-' + p.id, date: p.date, biz: 'both', cat: 'commission', amount: amt, method: p.method, note: 'Commission: ' + m.name, mpay: p.id });
      logIt('money', t('Commission {a} paid to {x} ({m})', { a: money(amt), x: m.name, m: methT(p.method) })); closeOv(); render(); toast(t('{a} paid to {x}', { a: money(amt), x: m.name })); break; }
    case 'draw-new': drawModal(); break;
    case 'draw-save': { const amt = Math.round(n0($('#dw-a').value)); if (!(amt > 0)) { $('#dw-err').textContent = t('Enter the amount.'); break; }
      const d = { id: 'dr' + Date.now().toString(36), date: $('#dw-d').value || isoDay(), amount: amt, method: $('#dw-m').value, biz: $('#dw-b').value, note: $('#dw-n').value.trim() };
      store.s.draws.push(d); logIt('money', t('Owner took {a} home ({m})', { a: money(amt), m: methT(d.method) })); closeOv(); render(); toast(t('Saved')); break; }
    case 'draw-del': { const d = store.s.draws.find(x => x.id === id); store.s.draws = store.s.draws.filter(x => x.id !== id); logIt('money', t('Deleted: owner took {a} home on {d}', { a: money(d.amount), d: dateT(d.date) })); render(); break; }
    case 'count-stock': needPin(countModal, t('Needed to change stock')); break;
    case 'cnt-save': { const lines = countLines(); if (!lines.length) { toast(t('Enter at least one count')); break; }
      lines.forEach(l => { if (l.diff) store.item(l.itemId).stock = l.counted; });
      const rs = $('#cnt-r').value, cc = { id: 'ct' + Date.now().toString(36), date: isoDay(), time: nowTime(), biz: S.cnt.biz, by: whoNow(), reason: rs, note: $('#cnt-n').value.trim(), lines };
      store.s.counts.push(cc); const ch = lines.filter(l => l.diff), v = sumOf(lines, l => l.value);
      logIt('stock', t('Stock count ({b}): {n} of {m} items differed, {a} at cost · {r}', { b: bizShort(cc.biz), n: ch.length, m: lines.length, a: (v < 0 ? '−' : '+') + money(Math.abs(v)), r: t((CNT_R.find(x => x[0] === rs) || CNT_R[5])[1]) }) + (ch.length ? ' · ' + ch.slice(0, 4).map(l => `${store.item(l.itemId).en} ${l.diff > 0 ? '+' : ''}${num(l.diff)}`).join(', ') : ''));
      closeOv(); render(); toast(t('Stock count saved. {n} items corrected.', { n: ch.length })); break; }
    case 'lg-add': S.jm.logs.push({ g: '', l: '' }); $('#jlogs').innerHTML = jobLogsHtml(); jobLogsTotal(); { const ins = $$('[data-lg$="|g"]'); ins[ins.length - 1].focus(); } break;
    case 'lg-rm': S.jm.logs.splice(+a.dataset.k, 1); $('#jlogs').innerHTML = jobLogsHtml(); jobLogsTotal(); break;
    case 'job-slip': sawSlip(id); break;
    case 'slip-pdf': { const j = store.s.jobs.find(x => x.id === id); a.disabled = true; try { await shareOrSave(await pdfFromHtml(slipDoc(j)), j.no + '.pdf'); } catch (er) { toast(er.message); } a.disabled = false; break; }
    case 'stmt-open': stmtView(); break;
    case 'stmt-pdf': { a.disabled = true; try { await shareOrSave(await pdfFromHtml(stmtDoc(S.stm, S.sts)), `Chanpara-profit-${S.stm}.pdf`); } catch (er) { toast(er.message); } a.disabled = false; break; }
  }
});
document.addEventListener('input', e => {
  const el = e.target, c = carts[S.biz];
  if (el.dataset.pt !== undefined) { c.pays[+el.dataset.pt].trx = el.value; return; }
  if (['mpct', 'mfix', 'mnn', 'mnp'].includes(el.id) && c.mistri) { c.mistri[{ mpct: 'pct', mfix: 'fixed', mnn: 'nname', mnp: 'nphone' }[el.id]] = el.value; const m = $('#mest'); if (m) m.textContent = t('Commission on this bill: {a}. Not printed on the invoice.', { a: money(mistriEst(c)) }); return; }
  if (el.dataset.cnt !== undefined) { S.cnt.v[el.dataset.cnt] = el.value; const it = store.item(el.dataset.cnt), out = $('#cd-' + it.id), v = el.value.trim();
    if (out) { const d = r2(n0(v) - it.stock); out.textContent = v === '' ? '' : d === 0 ? '✓' : (d > 0 ? '+' : '−') + num(Math.abs(d)); out.className = 'cd ' + (v === '' ? '' : d < 0 ? 'neg' : d > 0 ? 'pos' : 'ok'); }
    const L = countLines(), tot = sumOf(L, l => l.value), s = $('#cnt-sum'); if (s) s.textContent = L.length ? t('{n} counted · {d} differ · {a} at cost', { n: L.length, d: L.filter(l => l.diff).length, a: (tot < 0 ? '−' : '+') + money(Math.abs(tot)) }) : ''; return; }
});
document.addEventListener('change', e => {
  const el = e.target, c = carts[S.biz];
  if (el.id === 'mis' && c.mistri) { c.mistri.id = el.value; const m = store.s.mistris.find(x => x.id === el.value); if (m && m.pct && mMode(c.mistri) === 'pct') c.mistri.pct = m.pct; renderBill(); return; }
  if (el.dataset.link) { const [b, f] = el.dataset.link.split('|'); PREFS.links = PREFS.links || {}; PREFS.links[b] = { ...(PREFS.links[b] || {}), [f]: el.value.trim() }; savePrefs(); return; }
  if (el.id === 'credef') { const v = el.value.trim(); PREFS.credDefault = v === '' ? '' : Math.round(n0(v)); savePrefs(); logIt('credit', v === '' ? t('Usual credit limit removed') : t('Usual credit limit set to {a}', { a: money(PREFS.credDefault) })); return; }
});
document.addEventListener('keydown', e => { const el = e.target; if (e.key === 'Enter' && el.dataset && el.dataset.lg && el.dataset.lg.endsWith('|l') && +el.dataset.lg.split('|')[0] === S.jm.logs.length - 1) { e.preventDefault(); $('[data-act=lg-add]').click(); } });
