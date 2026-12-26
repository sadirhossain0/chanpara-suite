/* ================= software update: check, download and install a new version from Settings, like a phone's system update =================
   The owner publishes a new version once (Settings → Software update → Publish). It is kept in the online database (table app_releases).
   Every phone and PC checks when it opens and every 6 hours; "Check for updates" asks right away.
   Android app: the new version is saved inside the app and opens straight away. Browser on a PC: the new file is downloaded to open instead. */
const UPD = { latest: null, checked: 0, busy: false, err: '' };
try { Object.assign(UPD, JSON.parse(localStorage.getItem('chanpara-update') || '{}'), { busy: false, err: '' }); } catch (e) {}
const updSave = () => { try { localStorage.setItem('chanpara-update', JSON.stringify({ latest: UPD.latest, checked: UPD.checked })); } catch (e) {} };
const verName = (v = APP_VER) => `${v.version} (${t('build {n}', { n: v.build })})`;
const updNewer = () => !!(UPD.latest && +UPD.latest.build > APP_VER.build);
const NATIVE_APP = () => window.AndroidBridge || window.ChanparaNative; // the Android, Mac or Linux app
const inApp = () => !!(NATIVE_APP() && NATIVE_APP().installUpdate);
const sizeT = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
async function updCheck(quiet) {
  if (!SYNC.on()) { UPD.err = 'offline'; return false; }
  UPD.busy = true; UPD.err = ''; if (!quiet) updPaint();
  try {
    const rows = await SYNC.http('/rest/v1/app_releases?select=build,version,notes,size,created_at&app=eq.' + APP_MODE + '&order=build.desc&limit=1');
    UPD.latest = rows && rows[0] ? rows[0] : null; UPD.checked = Date.now(); updSave();
  } catch (e) { UPD.err = e.message || 'error'; }
  UPD.busy = false; updPaint(); updBadge();
  if (quiet && updNewer() && !UPD.told) { UPD.told = true; toast(t('Version {v} is ready to install. Open Settings → Software update.', { v: UPD.latest.version })); }
  return updNewer();
}
function updBadge() { $$('[data-act=settings]').forEach(b => b.classList.toggle('hasupd', updNewer())); }
const updateRow = () => `<button class="sw-row updrow" data-act="upd-open"><span><b>${t('Software update')}</b><br><small class="muted">${updNewer() ? `<em class="updnew">${t('Version {v} is available', { v: UPD.latest.version })}</em>` : t('Chanpara {v}', { v: verName() })}</small></span>${ic('chev')}</button>`;
function updBody() {
  const L = UPD.latest, nw = updNewer(), when = UPD.checked ? new Date(UPD.checked) : null;
  const ago = when ? (Date.now() - UPD.checked < 60000 ? t('just now') : dateT(isoDay(when)) + ' ' + when.toTimeString().slice(0, 5)) : t('never');
  const head = UPD.busy ? `<div class="updst">${ic('refresh')}<b>${t('Checking for updates…')}</b></div>`
    : UPD.err === 'offline' ? `<div class="updst">${ic('globe')}<b>${t('Connect the online database to get updates')}</b><small>${t('Updates come through your online database. Set it up in Settings → Online database.')}</small></div>`
    : UPD.err ? `<div class="updst bad">${ic('alert')}<b>${t('Could not check right now')}</b><small>${esc(UPD.err)}</small></div>`
    : nw ? `<div class="updst new">${ic('download')}<b>${t('Version {v} is available', { v: esc(L.version) })}</b><small>${t('build {n}', { n: L.build })} · ${sizeT(+L.size || 0)} · ${dateT(String(L.created_at).slice(0, 10))}</small></div>
      ${L.notes ? `<div class="updnotes"><h4>${t("What's new")}</h4><p>${esc(L.notes).replace(/\n/g, '<br>')}</p></div>` : ''}
      <button class="btn pri big" data-act="upd-install" style="width:100%">${ic('download')}${t(inApp() ? 'Download and install' : 'Download the new version')}</button>
      ${inApp() ? '' : `<p class="muted sm">${t('On a computer the new version downloads as a file. Open it instead of the old one; your records stay because they are kept by the browser, not in the file.')}</p>`}`
    : `<div class="updst ok">${ic('check')}<b>${t('Your app is up to date')}</b><small>${t('Chanpara {v}', { v: verName() })}</small></div>`;
  const pub = ownerRole() && ownerOpen() && SYNC.on() && roleNow() === 'owner' ? `<details class="sfsec"><summary>${t('Publish a new version to all devices')}</summary>
      <p class="muted sm">${t('Pick the new file you were sent: chanpara-suite.html for your app, chanpara-staff.html for the Staff app. Every phone will see the update in Settings.')}</p>
      <label class="btn"><input type="file" accept=".html,text/html" id="updfile" hidden>${ic('upload')}${t('Choose the new file')}</label><div id="updpub"></div></details>` : '';
  return `<div class="updhero"><span class="mark"><span class="mono">চ</span></span><div><b>Chanpara</b><small>${t('Installed')}: ${verName()} · ${esc(APP_VER.date)}</small></div></div>
    ${head}
    <div class="sw-row"><small class="muted">${t('Last checked')}: ${ago}</small><button class="btn sm" data-act="upd-check" ${UPD.busy ? 'disabled' : ''}>${ic('refresh')}${t('Check for updates')}</button></div>
    <div class="sw-row"><span><b>${t('Check automatically')}</b><br><small class="muted">${t('When the app opens and every 6 hours')}</small></span><button class="toggle ${PREFS.autoUpd === false ? '' : 'on'}" data-act="upd-auto" aria-label="${t('Check automatically')}"></button></div>${pub}`;
}
function updPaint() { const el = $('#updbody'); if (el) el.innerHTML = updBody(); }
function updModal() {
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Software update')}">${mhead(`<span class="kpi-ic">${ic('download')}</span>`, t('Software update'), '')}<div class="mb" id="updbody">${updBody()}</div></div>`, '', '#ov2');
  if (!UPD.busy && SYNC.on() && Date.now() - UPD.checked > 60000) updCheck();
}
async function updInstall() {
  const L = UPD.latest; if (!L) return;
  const btn = $('[data-act=upd-install]'); if (btn) { btn.disabled = true; btn.innerHTML = ic('refresh') + t('Downloading…'); }
  try {
    const rows = await SYNC.http('/rest/v1/app_releases?select=html,build,version&app=eq.' + APP_MODE + '&build=eq.' + (+L.build), { wait: 120000 });
    const r = rows && rows[0]; if (!r || !r.html || !/APP_VER/.test(r.html) || !r.html.includes('const APP_MODE = "' + APP_MODE + '"')) throw new Error(t('The download was not complete. Try again.'));
    store.flush && await store.flush();
    if (inApp()) {
      if (btn) btn.innerHTML = ic('refresh') + t('Installing…');
      const ok = await NATIVE_APP().installUpdate(r.html, +r.build);
      if (!ok) throw new Error(t('Could not install the update'));
      return; // the app restarts on the new version
    }
    saveFile(new File([r.html], `chanpara-suite-${r.version}.html`, { type: 'text/html' }));
    if (btn) { btn.disabled = false; btn.innerHTML = ic('check') + t('Downloaded'); }
  } catch (e) { toast(e.message || t('Could not install the update')); if (btn) { btn.disabled = false; btn.innerHTML = ic('download') + t('Try again'); } }
}
async function updPublishFile(f) {
  const box = $('#updpub'); if (!f || !box) return;
  const html = await f.text(), m = html.match(/const APP_VER = (\{[^\n]*?\});/), am = (html.match(/const APP_MODE = "(\w+)"/) || [])[1] || 'admin';
  let v = null; try { v = m && JSON.parse(m[1]); } catch (e) {}
  if (!v || !(+v.build > 0)) { box.innerHTML = `<p class="berr" style="padding:0">${t('This is not a Chanpara app file.')}</p>`; return; }
  const top = APP_VER.build;
  if (am === APP_MODE && +v.build <= (UPD.latest ? +UPD.latest.build : 0)) { box.innerHTML = `<p class="berr" style="padding:0">${t('Version {v} is already published. Pick a newer file.', { v: esc(v.version) })}</p>`; return; }
  S.updFile = { html, v, app: am };
  box.innerHTML = `<div class="updst new" style="margin-top:10px">${ic('file')}<b>${am === 'staff' ? 'Chanpara Staff' : 'Chanpara'} ${verName(v)}</b><small>${sizeT(html.length)}${am === 'staff' ? ' · ' + t('for the Staff app on employees\' phones') : +v.build < top ? ' · ' + t('older than this device') : ''}</small></div>
    <label class="fld">${t("What's new")}<textarea id="updnotes" rows="3">${esc(v.notes || '')}</textarea></label>
    <button class="btn pri" data-act="upd-publish">${ic('upload')}${t('Publish to all devices')}</button>`;
}
async function updPublish() {
  const F = S.updFile; if (!F) return; const b = $('[data-act=upd-publish]'); if (b) { b.disabled = true; b.innerHTML = ic('refresh') + t('Uploading…'); }
  try {
    await SYNC.http('/rest/v1/app_releases', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { app: F.app, build: +F.v.build, version: String(F.v.version), notes: ($('#updnotes') || {}).value || '', size: F.html.length, html: F.html }, wait: 120000 });
    S.updFile = null; logIt && logIt('update', t('Published version {v} to all devices', { v: F.v.version }));
    toast(t('Version {v} published. Devices will see it in Settings.', { v: F.v.version })); await updCheck();
  } catch (e) { toast(e.message || t('Could not publish')); if (b) { b.disabled = false; b.innerHTML = ic('upload') + t('Publish to all devices'); } }
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  switch (a.dataset.act) {
    case 'upd-open': updModal(); break;
    case 'upd-check': updCheck(); break;
    case 'upd-install': updInstall(); break;
    case 'upd-publish': updPublish(); break;
    case 'upd-auto': PREFS.autoUpd = PREFS.autoUpd === false; savePrefs(); updPaint(); break;
  }
});
document.addEventListener('change', e => { if (e.target.id === 'updfile') updPublishFile(e.target.files[0]); });
setTimeout(() => { if (PREFS.autoUpd !== false && SYNC.on()) updCheck(true); updBadge(); }, 4000);
setInterval(() => { if (PREFS.autoUpd !== false && SYNC.on() && Date.now() - UPD.checked > 6 * 3600e3) updCheck(true); }, 10 * 60e3);
