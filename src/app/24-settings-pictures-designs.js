/* ================= settings, pictures, designs ================= */
function settingsModal() {
  const on = SYNC.on(), boss = roleNow() === 'owner', owner = ownerRole(), open = ownerOpen();
  const row = b => `<div class="upl">${bizPic(b)}<div><b>${S.ui === 'bn' ? BIZ[b].bn : BIZ[b].en}</b><p>${PHOTOS[b] ? t('Your photo is used on invoices and the dashboard.') : t(b === 'timber' ? 'Using a drawing for now. Add a photo of your timber yard.' : 'Using a drawing for now. Add a photo of your showroom.')}</p><div class="cact" style="justify-content:flex-start"><button class="btn sm" data-act="pick-photo" data-b="${b}">${ic('image')}${t(PHOTOS[b] ? 'Change photo' : 'Add photo')}</button>${PHOTOS[b] ? `<button class="btn sm" data-act="rm-photo" data-b="${b}">${ic('trash')}${t('Remove')}</button>` : ''}</div></div></div>`;
  const online = on ? `<div class="olbox ok"><div class="sw-row"><span><b>${t('Connected')}</b><br><small class="muted">${esc(SYNC.email())} · ${t(roleLabel(roleNow()))}</small></span><span id="olstat" class="muted sm"></span></div>
      <div class="cact"><button class="btn sm" data-act="ol-sync">${ic('refresh')}${t('Sync now')}</button>${boss && open ? `<button class="btn sm" data-act="ol-code">${ic('share')}${t('Copy setup code for staff')}</button>` : ''}<button class="btn sm" data-act="ol-logout">${ic('lock')}${t('Sign out on this device')}</button></div>
      ${boss && open ? `<h4>${t('Team')}</h4><div id="teamlist" class="team"><div class="skel" role="status" aria-label="${t('Loading…')}"><i></i><i></i><i></i><i></i></div></div><p class="muted sm">${t('Add people in Supabase under Authentication → Add user. They show up here as counter staff. Pick each person\'s role.')}</p>` : ''}</div>`
    : pinSet() && !open ? `<p class="muted sm" style="margin:0">${t('Open the owner settings below to connect this device.')}</p>`
    : `<div class="olbox"><p class="muted sm" style="margin-top:0">${t('Everything is saved only on this device for now. Connect a free Supabase database and every phone and computer shares the same sales, stock and dues. It works without internet and catches up when the connection is back.')}</p>
      <div class="f2 plain"><label class="fld" style="grid-column:1/-1">${t('Setup code (from the owner)')}<input id="ol-codein" placeholder="${t('Paste the code, or fill in the two boxes below')}"></label>
        <label class="fld">${t('Project URL')}<input id="ol-url" placeholder="https://xxxx.supabase.co" value="${esc(SYNC.url())}"></label><label class="fld">${t('Public (anon) key')}<input id="ol-key" placeholder="sb_publishable_… / eyJ…" value="${esc(SYNC.key())}"></label>
        <label class="fld">${t('Email')}<input id="ol-email" type="email" autocomplete="username"></label><label class="fld">${t('Password')}<input id="ol-pass" type="password" autocomplete="current-password"></label></div>
      <div class="cact"><button class="btn pri" data-act="ol-connect">${ic('globe')}${t('Connect')}</button><span class="berr" id="ol-err" style="padding:0"></span></div>
      <p class="muted sm">${t('First time? Follow ONLINE-SETUP.md in the project folder. It takes about 10 minutes.')}</p></div>`;
  const ownerPart = !owner ? '' : !open
    ? `<h4 class="sh">${ic('lock')}${t('Owner settings')}</h4><div class="lockrow"><span><b>${t('Locked with the admin PIN')}</b><small class="muted">${t('Admin PIN, day summary, Excel export, invoice pictures and staff logins.')}</small></span><button class="btn sm pri" data-act="set-unlock">${ic('unlock')}${t('Open with PIN')}</button></div>`
    : `<h4 class="sh">${ic('lock')}${t('Admin PIN')}</h4>${pinSettings()}
      <h4 class="sh">${ic('wa')}${t('Day summary')}</h4>
      <div class="sw-row"><span><b>${t('Send the summary after every day close')}</b><br><small class="muted">${t('WhatsApp opens with the summary ready. Tap send.')}</small></span><button class="toggle ${PREFS.sumAsk ? 'on' : ''}" data-act="sum-ask-toggle" role="switch" aria-checked="${PREFS.sumAsk}" aria-label="${t('Send the summary after every day close')}"></button></div>
      <div class="sw-row"><span><b>${t('Send it to')}</b><br><small class="muted">${t('WhatsApp number')}</small></span><input id="sumto2" inputmode="tel" value="${esc(PREFS.sumTo || '')}" placeholder="01XXX-XXXXXX" style="width:170px"></div>
      <h4 class="sh">${ic('download')}${t('Excel & backup')}</h4>
      <div class="sw-row"><span><small class="muted">${t('One Excel file with sales, payments, expenses, purchases, staff pay, customers and stock. For your accountant, or to keep as a backup.')}</small></span><button class="btn sm" data-act="xl-open">${ic('download')}${t('Export to Excel')}</button></div>
      ${ownerExtraSettings()}
      <h4 class="sh">${ic('image')}${t('Invoice pictures')}</h4>${row('timber')}${row('furniture')}
      ${on ? '' : `<h4 class="sh">${ic('refresh')}${t('Sample data')}</h4><div class="sw-row"><small class="muted">${t('The app comes with made-up sales to practise on. Reset brings them back.')}</small><button class="btn sm" data-act="reset">${t('Reset sample data')}</button></div>`}`;
  overlay(`<div class="modal wide" role="dialog" aria-modal="true" aria-label="${t('Settings')}">${mhead(`<span class="kpi-ic" style="--k:var(--gold2)">${ic('gear')}</span>`, t('Settings'), '')}
    <div class="mb"><div class="sw-row"><span><b>${t('Menu language')}</b><br><small class="muted">${t('Invoices have their own language switch')}</small></span><div class="seg2"><button data-ui="en" class="${S.ui === 'en' ? 'on' : ''}">English</button><button data-ui="bn" class="${S.ui === 'bn' ? 'on' : ''}">বাংলা</button></div></div>
      <div class="sw-row"><span><b>${t('Ask to send every new invoice')}</b><br><small class="muted">${t('WhatsApp, SMS or PDF right after saving')}</small></span><button class="toggle ${S.askSend ? 'on' : ''}" data-act="ask-toggle" role="switch" aria-checked="${S.askSend}" aria-label="${t('Ask to send every new invoice')}"></button></div>
      ${updateRow()}
      ${textSizeRow()}
      <h4 class="sh">${ic('globe')}${t('Online database')}</h4>${online}
      ${ownerPart}</div>
    <div class="mf"><button class="btn pri" data-act="close">${t('Done')}</button></div></div>`);
  if (on && boss && open) SYNC.team().then(list => { const el = $('#teamlist'); if (!el) return; el.innerHTML = list.map(p => `<div class="tm">${avatar(p.name || p.email || '?')}<span><b>${esc(p.name || '')}</b><small>${esc(p.email || '')}</small></span><select data-role="${p.id}" aria-label="${t('Role')}">${['owner', 'manager', 'counter', 'workshop'].map(r => `<option value="${r}" ${p.role === r ? 'selected' : ''}>${t(roleLabel(r))}</option>`).join('')}</select><select class="tmlink" data-stafflink="${p.id}" aria-label="${t('Staff member')}"><option value="">${t('Not a staff member')}</option>${store.s.staff.filter(s => s.active !== false).map(s => `<option value="${s.id}" ${p.staff_id === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>`).join(''); }).catch(e => { const el = $('#teamlist'); if (el) el.innerHTML = `<p class="berr">${esc(e.message)}</p>`; });
}
function firstConnectModal() {
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Online database is empty')}">${mhead(`<span class="kpi-ic" style="--k:var(--good)">${ic('globe')}</span>`, t('Connected. The online database is empty.'), t('How do you want to start?'))}
    <div class="mb"><button class="choice" data-act="ol-first" data-mode="clean"><b>${t('Start clean (recommended)')}</b><small>${t('Keeps your products and prices. Clears the sample sales, customers, expenses and staff. Stock starts at 0, ready for your real counts.')}</small></button>
      <button class="choice" data-act="ol-first" data-mode="all"><b>${t('Upload everything on this device')}</b><small>${t('Use this only if you have already been entering real sales on this device.')}</small></button><p class="berr" id="ol-ferr" style="padding:0"></p></div></div>`);
}
// photos are saved as WebP (about a third smaller) where the device can make it, otherwise JPEG
function readImage(file, max = 1200) { return new Promise(res => { const rd = new FileReader(); rd.onload = () => { const img = new Image(); img.onload = () => { const sc = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); const w = cv.toDataURL('image/webp', .8); res(w.startsWith('data:image/webp') ? w : cv.toDataURL('image/jpeg', .82)); }; img.onerror = () => res(null); img.src = rd.result; }; rd.onerror = () => res(null); rd.readAsDataURL(file); }); }
$('#photoin').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0], b = S.photoBiz; e.target.value = ''; if (!f || !b) return;
  const data = await readImage(f, 720); if (!data) return toast(t('That file is not a picture.'));
  PHOTOS[b] = data; try { localStorage.setItem('chanpara-suite-photos', JSON.stringify(PHOTOS)); } catch (er) { toast(t('The photo shows now, but this browser couldn\'t save it')); }
  settingsModal(); render();
});
$('#designin').addEventListener('change', async e => {
  const files = [...(e.target.files || [])], tg = S.designTarget; e.target.value = ''; if (!files.length || !tg) return;
  const ids = [];
  for (const f of files) { const data = await readImage(f, 1400); if (!data) continue; const id = 'dz' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); FILES.put({ id, data, caption: f.name.replace(/\.[^.]+$/, '').slice(0, 40), created: isoDay() }); ids.push(id); }
  if (!ids.length) return toast(t('That file is not a picture.'));
  if (tg.to === 'cart') { carts[S.biz].designs.push(...ids); renderBill(); }
  if (tg.to === 'invoice') { const inv = store.s.invoices.find(i => i.id === tg.id); inv.designs = [...(inv.designs || []), ...ids]; store.save(); openInvoice(inv.id); }
  if (tg.to === 'order') { const o = store.s.orders.find(x => x.id === tg.id); o.designs.push(...ids); store.save(); render(); }
  ids.forEach(id => SYNC.queueFile(id));
  if (tg.to === 'item') { const it = store.item(tg.id); it.photo = ids[0]; store.save(); render(); }
  if (tg.to === 'neworder') { S.newOrder.designs.push(...ids); $('#odz').insertAdjacentHTML('afterbegin', ids.map(d => designThumb(d)).join('')); }
  toast(t('Design added'));
});
function lightbox(id) {
  const d = FILES.get(id); if (!d) return;
  overlay(`<div class="modal wide lb" role="dialog" aria-modal="true" aria-label="${t("Customer's design")}">${mhead(`<span class="kpi-ic" style="--k:var(--gold2)">${ic('image')}</span>`, t("Customer's design"), esc(d.caption || ''))}<div class="mb">${designThumb(id, 'dz full')}</div></div>`, '', '#ov2');
}
function moreSheet() {
  const main = (roleNow() === 'workshop' ? [] : [['jobs', navIcon('jobs'), navLabel('jobs')], ['stock', 'box', 'Stock'], ['customers', 'users', 'Customers'], ['catalogue', 'share', 'Price list']]);
  const own = ownerRole() ? OWNER_NAV : [];
  const grid = list => `<div class="moregrid">${list.map(([k, i, l]) => `<a href="#${k}" class="${S.view === k ? 'on' : ''}">${ic(i)}<span>${t(l)}</span></a>`).join('')}</div>`;
  overlay(`<div class="modal sheet-more" role="dialog" aria-modal="true" aria-label="${t('More')}">${mhead('', t('More'), '')}<div class="mb">${main.length ? grid(main) : ''}
    ${own.length ? `<h4 class="sh">${ic(ownerOpen() ? 'unlock' : 'lock')}${t('Owner')}</h4>${grid(own)}` : ''}
    <div class="moregrid"><button data-act="settings">${ic('gear')}<span>${t('Settings')}</span></button><button data-act="ui-lang">${ic('lang')}<span>${S.ui === 'bn' ? 'English' : 'বাংলা'}</span></button><button data-act="theme">${ic(isDark() ? 'sun' : 'moon')}<span>${t(isDark() ? 'Light' : 'Dark')}</span></button></div></div></div>`);
}
