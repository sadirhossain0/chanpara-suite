/* ================= admin PIN: asked before changing money that was already recorded ================= */
function needPin(then, why) {
  if (!pinSet()) return then(); // the owner turned the lock off
  if (S.unlocked) { S.lastAct = Date.now(); return then(); }
  const create = false;
  if (create && !ownerRole()) { toast(t('Ask the owner to set an admin PIN first (Settings).')); return; }
  S.pinThen = then;
  overlay(`<div class="modal pinm" role="dialog" aria-modal="true" aria-label="${t('Admin PIN')}">${mhead(`<span class="kpi-ic" style="--k:var(--gold2)">${ic('lock')}</span>`, t(create ? 'Set an admin PIN first' : 'Enter the admin PIN'), why || '')}
    <div class="mb">${create ? `<p class="muted" style="margin:0">${t('Only someone with this PIN can change payments or open the owner section. Use 4 to 8 digits.')}</p>` : ''}
      <div class="pinin"><input id="apin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="••••" aria-label="${t('Admin PIN')}">${create ? `<input id="apin2" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="••••" aria-label="${t('Type the PIN again')}"><small class="muted">${t('Type it twice')}</small>` : ''}</div>
      <p class="berr" id="apinerr" style="margin:0;text-align:center"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="${create ? 'apin-new' : 'apin-ok'}">${ic('unlock')}${t(create ? 'Save PIN' : 'Open')}</button></div></div>`, '', '#ov2');
  setTimeout(() => $('#apin') && $('#apin').focus(), 40);
}
function pinDone() { S.unlocked = true; S.lastAct = Date.now(); closeOv('#ov2'); chrome(); const f = S.pinThen; S.pinThen = null; if (f) f(); }
function payEditModal(id, k) {
  const inv = store.s.invoices.find(i => i.id === id), p = inv && inv.payments[k]; if (!p) return;
  const tt = totals(inv), max = tt.total - (tt.paid - p.amount), closed = store.s.closings.some(c => c.date === p.date);
  S.pe = { id, k, m: p.method, max };
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Change payment')}">${mhead(`<span class="kpi-ic" style="--k:var(--acc)">${ic('pen')}</span>`, t('Change payment'), `${inv.no} · ${t('Bill total')} ${money(tt.total)}`)}
    <div class="mb"><label class="fld">${t('Amount')} ৳<input id="pe-a" inputmode="decimal" value="${p.amount}"></label>
      <div class="fld">${t('Method')}<div class="meths" style="margin-top:2px">${METHODS.map(m => `<button class="meth ${m === p.method ? 'on' : ''}" data-pem="${m}"><i style="--m:${METH[m].c}">${ic(METH[m].ic)}</i>${methT(m)}</button>`).join('')}</div></div>
      <div class="f2 plain"><label class="fld">${t('Date received')}<input id="pe-d" type="date" value="${p.date}" max="${isoDay()}"></label><label class="fld">TrxID<input id="pe-x" value="${esc(p.trx || '')}" placeholder="${t('bKash / Nagad only')}"></label></div>
      <p class="muted sm" style="margin:0">${t('At most {a}, the rest of the bill.', { a: money(max) })}${closed ? ' ' + t('That day is already closed. Save Day close again so the cash count matches.') : ''}</p>
      <p class="berr" id="pe-err" style="margin:0"></p></div>
    <div class="mf" style="justify-content:space-between"><button class="btn dangerb" data-act="pe-del">${ic('trash')}${t('Delete payment')}</button><span class="mfr"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="pe-save">${ic('check')}${t('Save change')}</button></span></div></div>`, '', '#ov2');
}
const whoNow = () => SYNC.who() || t('Owner');
function afterPayChange(id, msg) { closeOv('#ov2'); render(); openInvoice(id); toast(msg); }
document.addEventListener('click', e => {
  const m = e.target.closest('[data-pem]'); if (m && S.pe) { S.pe.m = m.dataset.pem; $$('[data-pem]').forEach(b => b.classList.toggle('on', b === m)); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  switch (a.dataset.act) {
    case 'pay-edit': { const id = a.dataset.id, k = +a.dataset.k; needPin(() => payEditModal(id, k), t('Needed to change a payment')); break; }
    case 'apin-ok': { if (pinOk($('#apin').value)) pinDone(); else { $('#apinerr').textContent = t('Wrong PIN. Try again.'); $('#apin').value = ''; $('#apin').focus(); } break; }
    case 'apin-new': { const v = $('#apin').value.trim(); if (!/^\d{4,8}$/.test(v)) { $('#apinerr').textContent = t('Use 4 to 8 digits'); break; } if (v !== $('#apin2').value.trim()) { $('#apinerr').textContent = t('The two PINs are not the same.'); break; } PREFS.pin = pinHash(v); savePrefs(); toast(t('Admin PIN saved')); pinDone(); break; }
    case 'pe-save': {
      const pe = S.pe, amt = Math.round(n0($('#pe-a').value)), d = $('#pe-d').value, err = $('#pe-err');
      if (!(amt > 0)) { err.textContent = t('Enter an amount above zero, or delete the payment.'); break; }
      if (amt > pe.max) { err.textContent = t('That is more than the bill. At most {a}.', { a: money(pe.max) }); break; }
      if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > isoDay()) { err.textContent = t('Choose a date up to today.'); break; }
      store.editPayment(pe.id, pe.k, { amount: amt, method: pe.m, date: d, trx: $('#pe-x').value.trim() || undefined }, whoNow()); afterPayChange(pe.id, t('Payment changed')); break;
    }
    case 'pe-del': { if (!a.dataset.sure) { a.dataset.sure = 1; a.innerHTML = ic('trash') + t('Tap again to delete'); a.classList.add('sure'); break; } const pe = S.pe; store.editPayment(pe.id, pe.k, null, whoNow()); afterPayChange(pe.id, t('Payment deleted')); break; }
    case 'set-unlock': needPin(() => settingsModal(), t('Opens the owner settings')); break;
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.target.id === 'apin' || e.target.id === 'apin2')) { const b = $('[data-act=apin-ok], [data-act=apin-new]'); if (b) b.click(); } });
/* lock again after 10 quiet minutes, so a counter computer is never left open */
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { S.lastAct = Date.now(); }, true));
setInterval(() => { if (S.unlocked && pinSet() && Date.now() - (S.lastAct || 0) > 10 * 60e3) { S.unlocked = false; if (isOwnerPage(S.view)) render(); else chrome(); } }, 30e3);
