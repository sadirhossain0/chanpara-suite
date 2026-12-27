/* ================= owner lock: on from the start (PIN 3669), change the PIN, turn it off or on ================= */
function pinSettings() {
  if (!pinSet()) return `<div class="lockrow"><span><b>${t('The lock is off')}</b><small class="muted">${t('Anyone using this app can open money pages and change payments.')}</small></span><button class="btn sm pri" data-act="pin-on">${ic('lock')}${t('Turn the lock on')}</button></div>`;
  return `<div class="lockrow"><span><b>${t('Locked with a PIN')}</b><small class="muted">${t('Opens the owner section and lets you change or delete payments. Locks itself after 10 idle minutes.')}${SYNC.on() ? ' ' + t('Works on every connected phone and computer.') : ''}</small></span>
      <div class="cact"><button class="btn sm pri" data-act="pin-change">${ic('pen')}${t('Change PIN')}</button><button class="btn sm dangerb" data-act="pin-off">${t('Turn the lock off')}</button></div></div>
    ${pinIsDefault() ? `<p class="warnp">${ic('alert')}<span>${t('You are still using the starting PIN. Change it before staff learn it.')}</span></p>` : ''}`;
}
function pinModal(mode) { // mode: 'change' (needs the current PIN) or 'on' (pick a new one)
  const box = (id, label) => `<label class="fld">${t(label)}<input id="${id}" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="••••"></label>`;
  overlay(`<div class="modal pinm" role="dialog" aria-modal="true" aria-label="${t(mode === 'change' ? 'Change PIN' : 'Turn the lock on')}">${mhead(`<span class="kpi-ic" style="--k:var(--gold2)">${ic('lock')}</span>`, t(mode === 'change' ? 'Change PIN' : 'Turn the lock on'), t('4 to 8 digits'))}
    <div class="mb">${mode === 'change' ? box('pc-old', 'Current PIN') : ''}${box('pc-new', 'New PIN')}${box('pc-rep', 'New PIN again')}<p class="berr" id="pc-err" style="margin:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="pc-save" data-mode="${mode}">${ic('check')}${t('Save PIN')}</button></div></div>`, '', '#ov2');
  setTimeout(() => { const f = $(mode === 'change' ? '#pc-old' : '#pc-new'); if (f) f.focus(); }, 40);
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  switch (a.dataset.act) {
    case 'pin-change': pinModal('change'); break;
    case 'pin-on': pinModal('on'); break;
    case 'pin-off': {
      if (!a.dataset.sure) { a.dataset.sure = 1; a.textContent = t('Tap again to turn it off'); a.classList.add('sure'); break; }
      PREFS.pin = ''; try { localStorage.removeItem(PIN_KEY); } catch (er) {} savePrefs(); logIt('pin', t('Owner lock turned off')); settingsModal(); render(); toast(t('The lock is off')); break;
    }
    case 'pc-save': {
      const err = $('#pc-err'), nw = $('#pc-new').value.trim(), rep = $('#pc-rep').value.trim(), change = a.dataset.mode === 'change';
      if (change && !pinOk($('#pc-old').value.trim())) { err.textContent = pinErr('The current PIN is wrong.'); $('#pc-old').value = ''; $('#pc-old').focus(); break; }
      if (!/^\d{4,8}$/.test(nw)) { err.textContent = t('Use 4 to 8 digits'); break; }
      if (nw !== rep) { err.textContent = t('The two PINs are not the same.'); break; }
      PREFS.pin = pinHash(nw); try { localStorage.removeItem(PIN_KEY); } catch (er) {} savePrefs();
      logIt('pin', t(change ? 'Admin PIN changed' : 'Owner lock turned on'));
      S.unlocked = true; S.lastAct = Date.now(); closeOv('#ov2'); settingsModal(); render(); toast(t(change ? 'PIN changed' : 'The lock is on')); break;
    }
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && /^pc-/.test(e.target.id || '')) { const b = $('[data-act=pc-save]'); if (b) b.click(); } });
