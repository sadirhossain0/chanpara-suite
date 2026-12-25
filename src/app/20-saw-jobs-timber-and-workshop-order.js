/* ================= saw jobs (timber) and workshop orders (furniture) ================= */
const SAW_ST = [['received', 'Logs received'], ['sawing', 'Sawing'], ['ready', 'Ready for pickup'], ['billed', 'Billed']];
const WS_ST = [['new', 'New order'], ['making', 'Making'], ['polish', 'Polishing'], ['ready', 'Ready'], ['done', 'Delivered']];
PAGES.jobs = () => S.biz === 'timber' ? sawJobs() : workshop();
function kcard(inner) { return `<article class="kc">${inner}</article>`; }
function sawJobs() {
  const jobs = store.s.jobs.slice().sort((a, b) => b.date.localeCompare(a.date) || b.no.localeCompare(a.no)), active = jobs.filter(j => j.status !== 'billed');
  const month = isoDay().slice(0, 7), ready = jobs.filter(j => j.status === 'ready');
  const income = store.s.invoices.filter(i => i.biz === 'timber' && i.date.startsWith(month)).reduce((a, i) => a + i.lines.filter(l => l.itemId === 't9').reduce((s, l) => s + lineAmt(l), 0), 0);
  const col = st => jobs.filter(j => j.status === st).slice(0, st === 'billed' ? 5 : 99);
  const card = j => { const w = WOOD[j.wood] || WOOD.none, amt = j.cft * j.rate;
    const next = { received: ['sawing', 'Start sawing'], sawing: ['ready', 'Mark ready'] }[j.status];
    return kcard(`<div class="kt"><span class="no">${j.no} · ${dateT(j.date)}</span><span class="stp ${j.status}">${t(SAW_ST.find(s => s[0] === j.status)[1])}</span></div>
      <b>${esc(cName(j.customer))}</b>
      <div class="meta"><span><i class="sw" style="--w:${w.c}"></i>${S.ui === 'bn' ? w.bn : w.en}</span><span>${t('{n} logs', { n: j.logs })}</span><span>${num(j.cft)} ${unitT('CFT')}</span><span>${money(amt)}</span></div>
      ${j.note ? `<div class="kn">${esc(j.note)}</div>` : ''}
      <div class="acts">${next ? `<button class="btn sm pri" data-act="job-next" data-id="${j.id}" data-to="${next[0]}">${ic('next')}${t(next[1])}</button>` : ''}
        ${j.status === 'ready' ? `<button class="btn sm pri" data-act="job-bill" data-id="${j.id}">${ic('file')}${t('Bill & hand over')}</button><button class="btn sm" data-act="job-tell" data-id="${j.id}">${ic('wa')}${t('Tell customer')}</button>` : ''}
        ${j.status === 'billed' && j.invoiceId ? `<button class="btn sm" data-open="${j.invoiceId}">${ic('file')}${t('Invoice')}</button>` : ''}<button class="btn sm" data-act="job-slip" data-id="${j.id}">${ic('print')}${t('Slip')}</button></div>`); };
  return `<section class="kpis">
      <div class="card kpi flat" style="--k:var(--acc)"><div class="kpi-top"><span class="kpi-ic">${ic('saw')}</span></div><div class="kpi-l">${t("Customers' logs in the yard")}</div><div class="kpi-v">${active.reduce((a, j) => a + j.logs, 0)}</div><div class="kpi-s">${t('{n} jobs not billed yet', { n: active.length })}</div></div>
      <div class="card kpi flat" style="--k:var(--gold2)"><div class="kpi-top"><span class="kpi-ic">${ic('ruler')}</span></div><div class="kpi-l">${t('Waiting to be sawn')}</div><div class="kpi-v">${num(jobs.filter(j => j.status === 'received' || j.status === 'sawing').reduce((a, j) => a + j.cft, 0))} ${unitT('CFT')}</div><div class="kpi-s">${t('received or on the saw')}</div></div>
      <div class="card kpi flat" style="--k:var(--good)"><div class="kpi-top"><span class="kpi-ic">${ic('check')}</span></div><div class="kpi-l">${t('Ready for pickup')}</div><div class="kpi-v">${ready.length}</div><div class="kpi-s">${money(ready.reduce((a, j) => a + j.cft * j.rate, 0))} ${t('to bill')}</div></div>
      <div class="card kpi flat" style="--k:var(--acc)"><div class="kpi-top"><span class="kpi-ic">${ic('cash')}</span></div><div class="kpi-l">${t('Sawing income this month')}</div><div class="kpi-v">${money(income)}</div><div class="kpi-s">${t('from sawing charges on invoices')}</div></div></section>
    <div class="toolbar"><p class="muted" style="margin:0">${t("Customers bring their own logs. Measure, saw, then bill the sawing by the CFT.")}</p><span class="sp"></span><button class="btn pri" data-act="job-new">${ic('plus')}${t('New saw job')}</button></div>
    <section class="kan">${SAW_ST.map(([st, l]) => `<div class="kcol"><h2 class="h4">${t(l)}<span>${jobs.filter(j => j.status === st).length}</span></h2>${col(st).map(card).join('') || `<p class="kempty">${t('Nothing here')}</p>`}</div>`).join('')}</section>`;
}
function workshop() {
  const today = isoDay(), orders = store.s.orders.slice().sort((a, b) => a.due.localeCompare(b.due)), open = orders.filter(o => o.status !== 'done');
  const dueTag = o => { if (o.status === 'done') return ''; const d = (new Date(o.due + 'T12:00') - new Date(today + 'T12:00')) / 864e5;
    return d < 0 ? `<span class="stp late">${t('{n} days late', { n: -d })}</span>` : d <= 2 ? `<span class="stp soon">${d === 0 ? t('Due today') : d === 1 ? t('Due tomorrow') : t('Due in {n} days', { n: d })}</span>` : `<span class="muted">${t('Ready by {d}', { d: dateT(o.due) })}</span>`; };
  const card = o => { const i = WS_ST.findIndex(s => s[0] === o.status), next = WS_ST[i + 1];
    return kcard(`<div class="kt"><span class="no">${o.no}</span>${dueTag(o)}</div><b>${esc(o.title)}</b>
      <div class="meta"><span>${ic('users')}${esc(cName(o.customer))}</span>${o.carpenter ? `<span>${ic('hammer')}${esc(o.carpenter)}</span>` : ''}</div>
      ${o.designs.length ? `<div class="dzrow sm">${o.designs.map(d => designThumb(d)).join('')}</div>` : ''}
      ${o.note ? `<div class="kn">${esc(o.note)}</div>` : ''}
      <div class="acts">${next && o.status !== 'ready' ? `<button class="btn sm pri" data-act="wo-next" data-id="${o.id}" data-to="${next[0]}">${ic('next')}${t(next[1])}</button>` : ''}
        ${o.status === 'ready' ? `<button class="btn sm pri" data-act="wo-next" data-id="${o.id}" data-to="done">${ic('truck')}${t('Mark delivered')}</button><button class="btn sm" data-act="wo-tell" data-id="${o.id}">${ic('wa')}${t('Tell customer')}</button>` : ''}
        <button class="btn sm" data-act="wo-sheet" data-id="${o.id}">${ic('print')}${t('Job sheet')}</button><button class="btn sm" data-act="add-design" data-to="order" data-id="${o.id}">${ic('image')}${t('Design')}</button>
        ${o.invoiceId ? `<button class="btn sm" data-open="${o.invoiceId}" aria-label="${t('Invoice')}" title="${t('Invoice')}">${ic('file')}</button>` : ''}</div>`); };
  return `<section class="kpis">
      <div class="card kpi flat" style="--k:var(--acc)"><div class="kpi-top"><span class="kpi-ic">${ic('hammer')}</span></div><div class="kpi-l">${t('Orders in the workshop')}</div><div class="kpi-v">${open.length}</div><div class="kpi-s">${t('made to order')}</div></div>
      <div class="card kpi flat" style="--k:var(--warn)"><div class="kpi-top"><span class="kpi-ic">${ic('clock')}</span></div><div class="kpi-l">${t('Due in the next 2 days')}</div><div class="kpi-v">${open.filter(o => o.due >= today && o.due <= plus(today, 2)).length}</div><div class="kpi-s">${t('{n} already late', { n: open.filter(o => o.due < today && o.status !== 'ready').length })}</div></div>
      <div class="card kpi flat" style="--k:var(--good)"><div class="kpi-top"><span class="kpi-ic">${ic('check')}</span></div><div class="kpi-l">${t('Ready to deliver')}</div><div class="kpi-v">${orders.filter(o => o.status === 'ready').length}</div><div class="kpi-s">${t('tell the customer or book delivery')}</div></div>
      <div class="card kpi flat" style="--k:var(--gold2)"><div class="kpi-top"><span class="kpi-ic">${ic('image')}</span></div><div class="kpi-l">${t("With customer's design")}</div><div class="kpi-v">${open.filter(o => o.designs.length).length}</div><div class="kpi-s">${t('photos or sketches attached')}</div></div></section>
    <div class="toolbar"><p class="muted" style="margin:0">${t('Each order carries the design, instructions and ready-by date. Print a job sheet for the workshop wall.')}</p><span class="sp"></span><button class="btn pri" data-act="wo-new">${ic('plus')}${t('New workshop order')}</button></div>
    <section class="kan five">${WS_ST.map(([st, l]) => `<div class="kcol"><h2 class="h4">${t(l)}<span>${orders.filter(o => o.status === st).length}</span></h2>${orders.filter(o => o.status === st).slice(0, st === 'done' ? 4 : 99).map(card).join('') || `<p class="kempty">${t('Nothing here')}</p>`}</div>`).join('')}</section>`;
}
function jobModal() {
  S.jm = { logs: [{ g: '', l: '' }, { g: '', l: '' }, { g: '', l: '' }] };
  const pool = [...new Set(store.s.jobs.map(j => j.customer.name).concat(store.customers('timber').map(c => c.name)))].filter(n => !isWalkIn(n));
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('New saw job')}">${mhead(`<span class="th" style="background-image:url('${woodTex('mehogoni', 'end', 140, 140)}')"></span>`, t('New saw job'), t("Customer's own logs for sawing"))}
    <div class="mb"><div class="f2 plain"><label class="fld">${t('Customer name')}<input id="jn" list="jcl" autofocus></label><label class="fld">${t('Mobile')}<input id="jp" inputmode="tel"></label>
      <label class="fld">${t('Wood')}<select id="jw">${Object.keys(WOOD).filter(k => k !== 'none').map(k => `<option value="${k}">${S.ui === 'bn' ? WOOD[k].bn : WOOD[k].en}</option>`).join('')}</select></label><label class="fld">${t('Rate ৳ per CFT')}<input id="jr" inputmode="decimal" value="${store.item('t9').rate}"></label></div>
      <datalist id="jcl">${pool.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div class="fld">${t('Measure each log')}<div id="jlogs">${jobLogsHtml()}</div></div>
      <label class="fld">${t('Total cubic feet (CFT)')}<input id="jcft" inputmode="decimal" placeholder="${t('worked out from the measurements, or type it')}"></label>
      <label class="fld">${t('Instructions')}<input id="jno" placeholder="${t('e.g. Cut into 1 inch planks')}"></label><p class="berr" id="j-err" style="padding:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="job-save">${ic('check')}${t('Save job')}</button></div></div>`);
}
function orderModal() {
  S.newOrder = { designs: [] };
  overlay(`<div class="modal wide" role="dialog" aria-modal="true" aria-label="${t('New workshop order')}">${mhead(`<span class="th" style="background-image:url('${woodTex('segun', 'plank', 140, 140)}')">${ART.item('khat')}</span>`, t('New workshop order'), t('Made-to-order furniture for the carpenters'))}
    <div class="mb"><div class="f2 plain"><label class="fld">${t('Customer name')}<input id="on" list="ocl" autofocus></label><label class="fld">${t('Mobile')}<input id="op" inputmode="tel"></label>
      <label class="fld" style="grid-column:1/-1">${t('What to make')}<input id="ot" placeholder="${t('e.g. Carved khat 6 x 7 ft as in the photo')}"></label>
      <label class="fld">${t('Ready by')}<input id="od" type="date" value="${plus(isoDay(), 7)}"></label><label class="fld">${t('Carpenter')}<input id="oc" list="ocp" placeholder="${t('e.g. Kamal')}"></label></div>
      <datalist id="ocl">${store.customers('furniture').filter(c => !isWalkIn(c.name)).map(c => `<option value="${esc(c.name)}">`).join('')}</datalist><datalist id="ocp">${[...new Set(store.s.orders.map(o => o.carpenter).filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist>
      <label class="fld">${t('Instructions for the carpenters')}<textarea id="ono" rows="3" placeholder="${t('Sizes, wood, polish colour, carving details…')}"></textarea></label>
      <div class="fld">${t("Customer's design")}<div class="dzrow" id="odz"><button class="dzadd" data-act="add-design" data-to="neworder">${ic('image')}<span>${t('Add photo or sketch')}</span></button></div></div><p class="berr" id="o-err" style="padding:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="wo-save">${ic('check')}${t('Save order')}</button></div></div>`);
}
function jobSheet(id) {
  const o = store.s.orders.find(x => x.id === id); if (!o) return;
  const steps = ['Measured', 'Wood cut', 'Joined', 'Carving done', 'Sanded', 'Polished', 'Checked by owner'];
  overlay(`<div class="drawer" role="dialog" aria-modal="true" aria-label="${t('Job sheet')}"><div class="dbar"><div><h3>${t('Job sheet')} ${o.no}</h3><small>${t('Print it for the workshop')}</small></div><div class="r"><button class="btn sm pri" data-act="print">${ic('print')}${t('Print')}</button><button class="ibtn" data-act="close" aria-label="${t('Close')}">${ic('x')}</button></div></div>
    <div class="dbody"><article class="jobsheet">
      <header><div><small>${BIZ.furniture.bn}</small><h2>${t('Workshop order')} ${o.no}</h2></div><div class="due">${t('Ready by')}<b>${dateT(o.due)}</b></div></header>
      <dl><dt>${t('Customer')}</dt><dd>${esc(cName(o.customer))} ${o.customer.phone ? '· ' + esc(o.customer.phone) : ''}</dd><dt>${t('Carpenter')}</dt><dd>${esc(o.carpenter || '—')}</dd><dt>${t('Order date')}</dt><dd>${dateT(o.date)}</dd>${o.invoiceId ? `<dt>${t('Invoice')}</dt><dd>${(store.s.invoices.find(i => i.id === o.invoiceId) || {}).no || ''}</dd>` : ''}</dl>
      <h3>${esc(o.title)}</h3>${o.note ? `<p class="ins">${esc(o.note)}</p>` : ''}
      ${o.designs.length ? `<div class="jsd">${o.designs.map(d => designThumb(d, 'dz huge')).join('')}</div>` : ''}
      <div class="steps">${steps.map(s => `<span><i></i>${t(s)}</span>`).join('')}</div>
      <footer><span>${t('Carpenter signature')}</span><span>${t('Owner check')}</span></footer></article></div></div>`, 'drawer-ov');
}
