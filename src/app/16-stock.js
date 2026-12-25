/* ================= stock ================= */
function ring(it) {
  const st = it.stock <= 0 ? 'out' : it.stock <= it.reorder ? 'low' : '', full = Math.max(it.reorder * 4, it.stock, 1), p = Math.max(0, Math.min(1, it.stock / full)), C = 2 * Math.PI * 30;
  return `<div class="ring ${st}"><svg viewBox="0 0 72 72" aria-hidden="true"><circle class="bgc" cx="36" cy="36" r="30"/><circle class="fg" cx="36" cy="36" r="30" stroke-dasharray="${(C * p).toFixed(1)} ${C.toFixed(1)}"/></svg><span>${num(it.stock)}<small>${unitT(it.unit)}</small></span></div>`;
}
PAGES.stock = function () {
  const all = store.items(S.biz).filter(i => !i.service), low = all.filter(i => i.stock > 0 && i.stock <= i.reorder), out = all.filter(i => i.stock <= 0);
  const value = all.reduce((a, i) => a + Math.max(0, i.stock) * i.rate, 0), qty = all.reduce((a, i) => a + Math.max(0, i.stock), 0);
  const list = all.filter(i => S.sf === 'all' || (S.sf === 'low' ? low.includes(i) : S.sf === 'out' ? out.includes(i) : S.sf === 'slow' ? i.stock > 0 && daysSince(lastSoldMap()[i.id]) >= 60 : i.cat === S.sf));
  const cats = [...new Set(all.map(i => i.cat))], ls = lastSoldMap(), slow = all.filter(i => i.stock > 0 && daysSince(ls[i.id]) >= 60);
  return `${stockBanner()}<section class="kpis three">
      <div class="card kpi flat" style="--k:var(--good)"><div class="kpi-top"><span class="kpi-ic">${ic('layers')}</span></div><div class="kpi-l">${t('Stock value at selling price')}</div><div class="kpi-v">${money(value)}</div><div class="kpi-s">${t('{n} items', { n: all.length })}</div></div>
      <div class="card kpi flat" style="--k:var(--acc)"><div class="kpi-top"><span class="kpi-ic">${ic('box')}</span></div><div class="kpi-l">${t(S.biz === 'timber' ? 'Timber in the yard' : 'Pieces in the showroom')}</div><div class="kpi-v">${num(qty)}${S.biz === 'timber' ? ` <span style="font-size:.5em">${unitT('CFT')}</span>` : ''}</div><div class="kpi-s">${t(S.biz === 'timber' ? 'sawn planks and round logs' : 'doors, frames and furniture')}</div></div>
      <div class="card kpi flat" style="--k:var(--bad)"><div class="kpi-top"><span class="kpi-ic">${ic('alert')}</span></div><div class="kpi-l">${t('Needs restocking')}</div><div class="kpi-v">${low.length + out.length}</div><div class="kpi-s">${t('{a} out of stock · {b} running low', { a: out.length, b: low.length })}</div></div></section>
    <div class="toolbar"><div class="chips">${[['all', 'All', all.length], ['low', 'Running low', low.length], ['out', 'Out of stock', out.length], ['slow', 'Not sold in 60 days', slow.length], ...cats.map(c => [c, c === 'Log' ? 'Logs' : c, all.filter(i => i.cat === c).length])].map(([k, l, n]) => `<button class="chip ${S.sf === k ? 'on' : ''}" data-sf="${k}">${t(l)}<em>${n}</em></button>`).join('')}</div><span class="sp"></span>${roleNow() === 'workshop' ? '' : `<button class="btn" data-act="count-stock">${ic('ruler')}${t('Count stock')}</button>`}${roleNow() === 'workshop' ? '' : `<button class="btn pri" data-act="add-item">${ic('plus')}${t('Add item')}</button>`}</div>
    <section class="sgrid">${list.map(it => `<article class="card scard"><span class="pimg" style="background-image:url('${texOf(it)}')">${artOf(it)}<span class="ptag">${it.cat === 'Log' ? t('Round log') : t(it.cat)}</span></span>
      <div class="sbody"><b>${esc(iName(it))}</b>${ring(it)}<small>${esc(iSub(it))}</small>${S.sf === 'slow' ? `<div class="slowtag">${ls[it.id] ? t('Last sold {n} days ago', { n: daysSince(ls[it.id]) }) : t('Not sold yet')} · ${t('{a} tied up', { a: money(Math.max(0, it.stock) * (it.cost || it.rate)) })}</div>` : ''}<div class="meta">${t('Reorder at')} <strong>${num(it.reorder)} ${unitT(it.unit)}</strong> · ${t('worth')} <strong>${money(Math.max(0, it.stock) * it.rate)}</strong></div></div>
      <div class="sft"><span class="p">${money(it.rate)}<em> / ${unitT(it.unit)}</em>${ownerOpen() && it.cost ? `<small class="cost">${t('cost {a}', { a: money(it.cost) })}</small>` : ''}</span>${roleNow() === 'workshop' ? '' : `<span class="cact"><button class="btn sm" data-act="add-design" data-to="item" data-id="${it.id}" title="${t('Add product photo')}">${ic('image')}${t(it.photo ? 'Change photo' : 'Photo')}</button><button class="btn sm" data-act="receive" data-id="${it.id}">${ic('recv')}${t('Receive')}</button></span>`}</div></article>`).join('') || `<p class="empty">${t('No items here.')}</p>`}</section>`;
};
function receiveModal(id) {
  const it = store.item(id);
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Receive stock')}">${mhead(thumb(it), t('Receive stock'), `${esc(iName(it))} · ${t('now')} ${num(it.stock)} ${unitT(it.unit)}`)}
    <div class="mb"><label class="fld">${t('How much arrived ({u})', { u: unitT(it.unit) })}<input id="rq" inputmode="decimal" autofocus placeholder="${it.unit === 'CFT' ? '120' : '4'}"></label><p class="muted" style="margin:0">${t('Stock after this delivery:')} <b id="rqa">${num(it.stock)} ${unitT(it.unit)}</b></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="rcv-ok" data-id="${id}">${ic('recv')}${t('Add to stock')}</button></div></div>`);
}
function addItemModal() {
  const cats = [...new Set(store.items(S.biz).map(i => i.cat))].filter(c => c !== 'Service');
  const kinds = [['door', 'Door'], ['chowkath', 'Chowkath'], ['khat', 'Khat (bed)'], ['almirah', 'Almirah'], ['dressing', 'Dressing table'], ['dining', 'Dining set'], ['sofa', 'Sofa'], ['showcase', 'Showcase'], ['chair', 'Chair']];
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Add a new item')}">${mhead(`<span class="th" style="background-image:url('${woodTex(S.biz === 'timber' ? 'segun' : 'mehogoni')}')">${S.biz === 'timber' ? '' : ART.item('door')}</span>`, t('Add a new item'), bizShort(S.biz))}
    <div class="mb"><div class="f2 plain">
      <label class="fld">${t('Name (English)')}<input id="a-en" autofocus placeholder="${t(S.biz === 'timber' ? 'e.g. Shal, sawn plank' : 'e.g. Reading table')}"></label>
      <label class="fld">${t('Name (Bangla)')}<input id="a-bn" placeholder="${S.biz === 'timber' ? 'শাল চেরাই তক্তা' : 'রিডিং টেবিল'}"></label>
      <label class="fld">${t('Category')}<select id="a-cat">${cats.map(c => `<option value="${c}">${t(c)}</option>`).join('')}</select></label>
      <label class="fld">${t(S.biz === 'timber' ? 'Wood' : 'Picture')}<select id="a-kind">${S.biz === 'timber' ? Object.keys(WOOD).filter(k => k !== 'none').map(k => `<option value="${k}">${S.ui === 'bn' ? WOOD[k].bn : WOOD[k].en}</option>`).join('') : kinds.map(([k, l]) => `<option value="${k}">${t(l)}</option>`).join('')}</select></label>
      <label class="fld">${t(S.biz === 'timber' ? 'Rate ৳ per CFT' : 'Rate ৳ per piece')}<input id="a-rate" inputmode="decimal"></label>
      <label class="fld">${t('Opening stock')}<input id="a-stock" inputmode="decimal" placeholder="0"></label>
      <label class="fld">${t('Reorder when below')}<input id="a-re" inputmode="decimal" placeholder="0"></label>
      ${S.biz === 'furniture' ? `<label class="fld">${t('Wood')}<select id="a-wood">${['segun', 'mehogoni', 'burma', 'garjan'].map(k => `<option value="${k}">${S.ui === 'bn' ? WOOD[k].bn : WOOD[k].en}</option>`).join('')}</select></label>` : ''}</div><p class="berr" id="a-err" style="padding:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="add-save">${ic('check')}${t('Save item')}</button></div></div>`);
}
