/* ================= events for quotes, purchases, staff, price list, owner lock and the online database ================= */
document.addEventListener('click', async e => {
  const x = e.target;
  const qt = x.closest('[data-quote]'); if (qt && !x.closest('[data-act]')) { closeOv('#ov2'); openQuote(qt.dataset.quote); return; }
  const at = x.closest('[data-att]'); if (at) { const [d, id] = at.dataset.att.split('|'), v = store.attOf(d, id), next = v === null ? 1 : v === 1 ? .5 : v === .5 ? 0 : 1; store.setAtt(d, id, next); render(); return; }
  for (const [attr, key] of [['pt', 'pt'], ['stf', 'stf'], ['cmode', 'cmode'], ['clang', 'clang']]) { const el = x.closest(`[data-${attr}]`); if (el) { S[key] = el.dataset[attr]; render(); return; } }
  const a = x.closest('[data-act]'); if (!a) return;
  const id = a.dataset.id, c = carts[S.biz];
  switch (a.dataset.act) {
    case 'find': $('#gq').focus(); if (innerWidth <= 920) location.hash = 'invoices'; break;
    case 'go-quote': location.hash = 'sell'; toast(t('Add the items, then tap “Save as quote”')); break;
    case 'ao-note': c.showNote = !c.showNote; renderBill(); if (c.showNote) $('#bnote') && $('#bnote').focus(); break;
    case 'custom-item': customItemModal(); break;
    case 'ci-ok': {
      const name = $('#ci-n').value.trim(), q = n0($('#ci-q').value), r = n0($('#ci-r').value);
      if (!name || !(q > 0) || !(r > 0)) { $('#ci-err').textContent = t('Enter what it is, the quantity and the rate.'); break; }
      const bn = $('#ci-b').value.trim() || toBangla(name);
      c.lines.push({ itemId: null, custom: true, en: hasBangla(name) ? toEnglish(name) : name, bn, unit: $('#ci-u').value, qty: q, rate: r, cost: n0($('#ci-c').value), note: '' });
      closeOv(); refreshSell(); toast(t('{x} added to the bill', { x: name })); break;
    }
    case 'save-quote': saveQuote(); break;
    case 'q-accept': acceptModal(id); break;
    case 'q-accept-ok': a.disabled = true; await acceptQuote(id); break;
    case 'q-edit': quoteToCart(store.s.quotes.find(q => q.id === id)); toast(t('Quote loaded into the bill. Change it and save again.')); break;
    case 'q-decline': store.updateQuote(id, { status: 'declined' }); closeOv(); render(); toast(t('Quote marked as declined')); break;
    case 'pur-new': purchaseModal(a.dataset.sup); break;
    case 'np-add': { const it = store.items(S.biz).find(i => !i.service); S.np.lines.push({ itemId: it.id, qty: '', cost: it.cost || '' }); purchaseModal(); break; }
    case 'np-rm': S.np.lines.splice(+a.dataset.i, 1); if (!S.np.lines.length) S.np = null; purchaseModal(); break;
    case 'np-save': {
      const np = S.np, lines = np.lines.filter(l => n0(l.qty) > 0 && n0(l.cost) > 0).map(l => ({ itemId: l.itemId, qty: n0(l.qty), cost: n0(l.cost) }));
      if (!lines.length) { $('#np-err').textContent = t('Enter at least one item with quantity and cost.'); break; }
      const p = store.addPurchase({ supplierId: np.sup, biz: S.biz, date: np.date || isoDay(), lines, transport: n0(np.transport), note: np.note, payments: n0(np.paid) > 0 ? [{ date: np.date || isoDay(), amount: Math.round(n0(np.paid)), method: np.method }] : [] });
      S.np = null; closeOv(); render(); toast(t('{n} saved · stock and cost updated', { n: p.no })); break;
    }
    case 'sup-new': supplierModal(); break;
    case 'sup-save': { const n = $('#sp-n').value.trim(); if (!n) { $('#sp-err').textContent = t('Enter the supplier name.'); break; } store.addSupplier({ name: n, phone: $('#sp-p').value.trim(), addr: $('#sp-a').value.trim(), supplies: $('#sp-w').value.trim() }); closeOv(); S.pt = 'sup'; render(); toast(t('{x} added', { x: n })); break; }
    case 'sup-pay': paySupModal(+a.dataset.k); break;
    case 'sup-pay-ok': { const sp = S.SUPS[+a.dataset.k], got = store.paySupplier(sp.id, n0($('#ps-a').value), $('#ps-m').value); closeOv(); render(); toast(got ? t('{a} paid to {x}', { a: money(got), x: sp.name }) : t('Enter an amount above zero')); break; }
    case 'staff-new': staffModal(); break;
    case 'staff-save': staffSave(id); break;
    case 'staff-edit': staffModal(id); break;
    case 'st-adv': staffTxModal(id, 'advance'); break;
    case 'st-pay': staffTxModal(id, 'wage'); break;
    case 'st-save': { const amt = n0($('#sx-a').value); if (!(amt > 0)) { toast(t('Enter an amount above zero')); break; } const p = store.s.staff.find(v => v.id === id); store.addStaffTx({ staffId: id, type: a.dataset.type, amount: amt, method: $('#sx-m').value, note: $('#sx-n').value.trim() }); closeOv(); render(); toast(t(a.dataset.type === 'advance' ? '{a} advance given to {x}' : '{a} paid to {x}', { a: money(amt), x: p.name })); break; }
    case 'cat-all': S.csel = store.items(S.biz).filter(i => !i.service).map(i => i.id); render(); break;
    case 'cat-none': S.csel = []; render(); break;
    case 'cat-wa': openLink('https://wa.me/?text=' + encodeURIComponent($('#cattext').value)); break;
    case 'cat-copy': { const v = $('#cattext').value; try { await navigator.clipboard.writeText(v); toast(t('Copied. Paste it in WhatsApp or Facebook.')); } catch (er) { $('#cattext').select(); toast(t('Text selected. Copy it with your phone or keyboard.')); } break; }
    case 'cat-pdf': catalogueSend('pdf'); break;
    case 'cat-pdf-wa': catalogueSend('wa'); break;
    case 'lock': S.unlocked = false; render(); break;
    case 'unlock': { const v = $('#pinin').value; if (pinOk(v)) { S.unlocked = true; S.lastAct = Date.now(); render(); } else { $('#pinerr').textContent = t('Wrong PIN. Try again.'); $('#pinin').value = ''; } break; }
    case 'pin-set': { const v = $('#pinnew').value.trim(); if (!/^\d{4,8}$/.test(v)) { toast(t('Use 4 to 8 digits')); break; } PREFS.pin = pinHash(v); try { localStorage.removeItem(PIN_KEY); } catch (er) {} savePrefs(); logIt('pin', t('Admin PIN set or changed')); S.unlocked = true; S.lastAct = Date.now(); settingsModal(); render(); toast(t(SYNC.on() ? 'Admin PIN saved. It works on every phone and computer.' : 'Admin PIN saved')); break; }
    case 'pin-clear': PREFS.pin = ''; try { localStorage.removeItem(PIN_KEY); } catch (er) {} savePrefs(); logIt('pin', t('Admin PIN removed')); settingsModal(); render(); toast(t('Admin PIN removed')); break;
    case 'ol-connect': {
      const err = $('#ol-err'), code = $('#ol-codein').value.trim(); let url = $('#ol-url').value.trim(), key = $('#ol-key').value.trim();
      if (code) { const o = SYNC.readCode(code); if (!o) { err.textContent = t('That setup code is not valid.'); break; } url = o.u; key = o.k; }
      if (!/^https?:\/\//.test(url) || !key || !$('#ol-email').value || !$('#ol-pass').value) { err.textContent = t('Fill in the project URL, key, email and password.'); break; }
      a.disabled = true; err.textContent = t('Connecting…');
      try { const r = await SYNC.login(url, key, $('#ol-email').value, $('#ol-pass').value); S.unlocked = false; logIt('login', t('{x} signed in on this device', { x: SYNC.who() })); if (r === 'empty') firstConnectModal(); else { closeOv(); render(); toast(t('Connected. Data downloaded from the online database.')); } }
      catch (er) { err.textContent = t('Could not connect: {m}', { m: er.message }); a.disabled = false; }
      break;
    }
    case 'ol-first': { a.disabled = true; try { await SYNC.firstUpload(a.dataset.mode); closeOv(); render(); toast(t(a.dataset.mode === 'clean' ? 'Online database ready. Enter your real stock next.' : 'Everything on this device is now online.')); } catch (er) { $('#ol-ferr').textContent = er.message; a.disabled = false; } break; }
    case 'ol-sync': { const el = $('#olstat'); if (el) el.textContent = t('Syncing…'); await SYNC.sync(); if (el) el.textContent = SYNC.st.status === 'ok' ? t('Synced just now') : SYNC.st.msg; render(); break; }
    case 'ol-code': { const code = SYNC.setupCode(); try { await navigator.clipboard.writeText(code); toast(t('Setup code copied. Send it to staff. Each person still signs in with their own email.')); } catch (er) { overlay(`<div class="modal" role="dialog" aria-modal="true">${mhead('', t('Setup code'), '')}<div class="mb"><textarea rows="4" readonly style="width:100%">${esc(code)}</textarea></div></div>`, '', '#ov2'); } break; }
    case 'ol-logout': SYNC.logout(); try { localStorage.removeItem(LOCAL_KEY); } catch (er) {} ME = null; S.unlocked = false; closeOv(); S.view = 'home'; render(); toast(t('Signed out.')); break;
  }
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.dataset.role) { try { await SYNC.setRole(el.dataset.role, el.value); toast(t('Role updated')); } catch (er) { toast(er.message); } }
  if (el.dataset.cpk) { const sel = new Set(catItems().map(i => i.id)); el.checked ? sel.add(el.dataset.cpk) : sel.delete(el.dataset.cpk); S.csel = [...sel]; render(); }
  if (el.id === 'cstock') { S.cstock = el.checked; render(); }
  if (el.dataset.npi !== undefined) { S.np.lines[+el.dataset.npi][el.dataset.k] = el.value; if (el.dataset.k === 'itemId') { const it = store.item(el.value); S.np.lines[+el.dataset.npi].cost = it.cost || ''; purchaseModal(); } }
  if (el.id === 'np-s') S.np.sup = el.value; if (el.id === 'np-m') S.np.method = el.value; if (el.id === 'np-d') S.np.date = el.value;
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.npi !== undefined && el.dataset.k !== 'itemId') { S.np.lines[+el.dataset.npi][el.dataset.k] = el.value; npTotal(); }
  if (el.id === 'np-t') { S.np.transport = el.value; npTotal(); } if (el.id === 'np-p') S.np.paid = el.value;
  if (el.id === 'ci-n') { const b = $('#ci-b'); if (b && !b.dataset.edited) b.value = toBangla(el.value); }
  if (el.id === 'ci-b') el.dataset.edited = '1';
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'pinin') $('[data-act=unlock]').click(); });
