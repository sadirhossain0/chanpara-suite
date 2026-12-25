/* ================= staff screens: counter and workshop staff who sign in see these instead of the owner's home =================
   Staff check in and out with one button. The time comes from the server (public.clock), so a phone's clock can't fake it,
   and the phone's location is noted so the owner can see if someone checked in away from the shop.
   They can also make sales; everything goes to the same online database and shows up in the owner's app. */
const isStaff = () => SYNC.on() && ['counter', 'workshop'].includes(SYNC.role());
const ME_KEY = 'chanpara-me';
let ME = null; try { ME = JSON.parse(localStorage.getItem(ME_KEY) || 'null'); } catch (e) {}
const hm = iso => iso ? new Date(iso).toLocaleTimeString(S.ui === 'bn' ? 'bn-BD' : 'en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }) : '–';
const durT = ms => { const m = Math.max(0, Math.round(ms / 60000)); return t('{h} h {m} m', { h: Math.floor(m / 60), m: m % 60 }); };
const worked = d => d && d.inAt ? (d.outAt ? new Date(d.outAt) : new Date()) - new Date(d.inAt) : 0;
const startAt = d => { const [h, m] = String(PREFS.startTime || '09:00').split(':').map(Number); const x = new Date(d + 'T00:00'); x.setHours(h, m + 10, 0, 0); return x; }; // 10 minutes' grace
const isLate = d => d && d.inAt && new Date(d.inAt) > startAt(d.date);
const metres = (a, b) => { const R = 6371000, r = x => x * Math.PI / 180, dl = r(b.lat - a.lat), dn = r(b.lng - a.lng), h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dn / 2) ** 2; return Math.round(2 * R * Math.asin(Math.sqrt(h))); };
const awayT = loc => loc && loc.away > 300 ? t('{d} from the shop', { d: loc.away >= 1000 ? (loc.away / 1000).toFixed(1) + ' km' : loc.away + ' m' }) : '';
const here = () => new Promise(res => { if (!navigator.geolocation) return res(null); navigator.geolocation.getCurrentPosition(p => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => res(null), { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }); });

/* ---------- staff app ---------- */
async function meLoad() {
  if (!SYNC.on()) return;
  try { ME = await SYNC.http('/rest/v1/rpc/my_attendance', { method: 'POST', body: { p_month: (S.mym || isoDay().slice(0, 7)) } }); localStorage.setItem(ME_KEY, JSON.stringify(ME)); } catch (e) { ME = ME || null; }
  if (S.view === 'home') render();
}
async function clockNow(kind) {
  const b = $('[data-act=clock]'); if (b) { b.disabled = true; b.innerHTML = ic('refresh') + t('Recording the time…'); }
  try {
    const pos = await here(), shop = PREFS.shopLoc;
    const r = await SYNC.http('/rest/v1/rpc/clock', { method: 'POST', body: { p_kind: kind, p_lat: pos ? pos.lat : null, p_lng: pos ? pos.lng : null, p_away: pos && shop ? metres(pos, shop) : null } });
    done(); toast(t(kind === 'in' ? 'Checked in at {t}' : 'Checked out at {t}', { t: hm(kind === 'in' ? r.inAt : r.outAt) }));
    await meLoad(); SYNC.sync && SYNC.sync();
  } catch (e) {
    const m = String(e.message || '');
    toast(/not linked/.test(m) ? t('This login is not linked to your name yet. Ask the owner.') : /network|fetch|offline/i.test(m) ? t('Needs internet to record the time. Try again in a moment.') : m);
    if (b) { b.disabled = false; render(); }
  }
}
function staffHome() {
  const today = isoDay();
  if (!SYNC.on()) return `<section class="card clockcard"><span class="kpi-ic">${ic('lock')}</span><h2>${t('Sign in to start')}</h2><p class="muted">${t('Ask the owner for the setup code: in the owner app, Settings → Online database → Copy setup code for staff. Then sign in with your email and password.')}</p><button class="btn pri big" data-act="settings">${ic('unlock')}${t('Sign in')}</button></section>`;
  if (!ME) { meLoad(); return `<section class="card"><div class="skel" role="status" aria-label="${t('Loading…')}"><i></i><i></i><i></i><i></i></div></section>`; }
  if (!ME.linked) return `<section class="card clockcard"><span class="kpi-ic" style="--k:var(--warn)">${ic('users')}</span><h2>${t('Almost ready')}</h2><p class="muted">${t('Your login is not linked to your name yet. Ask the owner to open Settings → Team and pick your name next to your email.')}</p><button class="btn" data-act="me-refresh">${ic('refresh')}${t('Check again')}</button></section>`;
  const days = ME.days || [], d = days.find(x => x.date === (ME.today || today)), inNow = d && d.inAt && !d.outAt;
  const mine = store.s.invoices.filter(i => i.date === today && i.by === SYNC.who() && !i.cancelled), sold = mine.reduce((a, i) => a + totals(i).total, 0);
  const present = days.filter(x => x.inAt || x.v === 1).length, late = days.filter(isLate).length, hrs = days.reduce((a, x) => a + worked(x), 0);
  const status = !d || !d.inAt ? t('Not checked in yet') : inNow ? t('Checked in at {t} · {d} so far', { t: hm(d.inAt), d: durT(worked(d)) }) : t('Checked out at {t} · worked {d}', { t: hm(d.outAt), d: durT(worked(d)) });
  return `<section class="card clockcard ${inNow ? 'in' : ''}"><small>${dayName(new Date().getDay())}, ${dateT(today)}</small>
      <div class="clk" id="clk">${hm(new Date().toISOString())}</div><p class="clkst">${status}${d && isLate(d) ? ` · <em class="late">${t('Late')}</em>` : ''}</p>
      <button class="btn big clkbtn ${inNow ? 'out' : 'pri'}" data-act="clock" data-kind="${inNow ? 'out' : 'in'}">${ic(inNow ? 'lock' : 'check')}${t(inNow ? 'Check out' : d && d.outAt ? 'Check in again' : 'Check in')}</button>
      <p class="muted sm">${t('The time is taken from the server. Your location is noted to show you were at the shop.')}</p></section>
    <section class="kpis three">
      <div class="card kpi"><div class="kpi-l">${t('Days present')}</div><div class="kpi-v">${num(present)}</div><div class="kpi-s">${ymLabel((S.mym || today).slice(0, 7))}</div></div>
      <div class="card kpi"><div class="kpi-l">${t('Late days')}</div><div class="kpi-v" style="color:${late ? 'var(--bad)' : 'inherit'}">${num(late)}</div><div class="kpi-s">${t('after {t}', { t: PREFS.startTime || '09:00' })}</div></div>
      <div class="card kpi"><div class="kpi-l">${t('Hours worked')}</div><div class="kpi-v">${Math.round(hrs / 3600000)}</div><div class="kpi-s">${t('this month')}</div></div></section>
    <section class="acts">${['sell', 'invoices'].map((k, i) => `<a href="#${k}" class="act ${i ? '' : 'main'}">${ic(i ? 'file' : 'plus')}<b>${t(i ? 'My sales today' : 'New sale')}</b><small>${i ? t('{n} bills · {a}', { n: num(mine.length), a: money(sold) }) : t('Make a bill')}</small></a>`).join('')}</section>
    <section class="card"><div class="sec-h"><h2 class="h3">${t('My attendance')}</h2><span class="muted sm">${ymLabel((S.mym || today).slice(0, 7))}</span></div>
      <div class="tblw"><table class="tbl"><thead><tr><th>${t('Date')}</th><th>${t('In')}</th><th>${t('Out')}</th><th class="r">${t('Hours')}</th></tr></thead><tbody>
      ${[...days].reverse().map(x => `<tr><td>${dayName(new Date(x.date + 'T12:00').getDay(), true)}, ${+x.date.slice(8)}</td><td>${hm(x.inAt)}${isLate(x) ? ` <em class="late">${t('Late')}</em>` : ''}</td><td>${x.outAt ? hm(x.outAt) : x.date === today && x.inAt ? t('working') : '–'}</td><td class="r">${x.inAt ? durT(worked(x)) : x.v === 0 ? t('Absent') : '–'}</td></tr>`).join('') || `<tr><td colspan="4" class="empty">${t('Nothing this month yet.')}</td></tr>`}</tbody></table></div></section>`;
}
function staffBoot() {
  if (isStaff()) meLoad();
  setInterval(() => { const c = $('#clk'); if (c) c.textContent = hm(new Date().toISOString()); if (S.view === 'home' && ME && (ME.days || []).some(x => x.inAt && !x.outAt)) { const st = $('.clkst'); if (st) render(); } }, 60000);
}
const ownerHome = PAGES.home;
PAGES.home = () => isStaff() ? staffHome() : ownerHome();

/* ---------- owner app: who checked in, and when ---------- */
function attTimes() {
  const day = S.attday || isoDay(), list = store.s.staff.filter(p => p.active !== false);
  const rows = list.map(p => ({ p, a: store.s.att.find(x => x.id === day + '_' + p.id) })).sort((x, y) => String((x.a || {}).inAt || 'z').localeCompare(String((y.a || {}).inAt || 'z')));
  const inN = rows.filter(r => r.a && r.a.inAt).length, lateN = rows.filter(r => isLate(r.a)).length;
  return `<div class="toolbar"><div class="mnav"><button class="ibtn" data-attday="-1" aria-label="${t('Previous day')}">${ic('chev')}</button><b>${dayName(new Date(day + 'T12:00').getDay())}, ${dateT(day)}</b><button class="ibtn" data-attday="1" ${day >= isoDay() ? 'disabled' : ''} aria-label="${t('Next day')}">${ic('chev')}</button></div><span class="sp"></span>
      <button class="btn sm" data-act="att-setup">${ic('gear')}${t('Shop location and start time')}</button></div>
    <section class="kpis three"><div class="card kpi"><div class="kpi-l">${t('Checked in')}</div><div class="kpi-v">${inN} / ${list.length}</div><div class="kpi-s">${t('from the Staff app')}</div></div>
      <div class="card kpi"><div class="kpi-l">${t('Late')}</div><div class="kpi-v" style="color:${lateN ? 'var(--bad)' : 'inherit'}">${lateN}</div><div class="kpi-s">${t('after {t}', { t: PREFS.startTime || '09:00' })}</div></div>
      <div class="card kpi"><div class="kpi-l">${t('Still working')}</div><div class="kpi-v">${rows.filter(r => r.a && r.a.inAt && !r.a.outAt).length}</div><div class="kpi-s">${t('not checked out yet')}</div></div></section>
    <section class="card"><div class="tblw"><table class="tbl"><thead><tr><th>${t('Staff')}</th><th>${t('In')}</th><th>${t('Out')}</th><th class="r">${t('Hours')}</th><th>${t('Where')}</th></tr></thead><tbody>
      ${rows.map(({ p, a }) => `<tr><td><div class="who">${avatar(p.name)}<div><b>${esc(p.name)}</b><small>${esc(t(p.role || 'Staff'))}</small></div></div></td>
        <td>${a && a.inAt ? hm(a.inAt) + (isLate(a) ? ` <em class="late">${t('Late')}</em>` : '') : a && a.v === 0 ? `<span class="pill due">${t('Absent')}</span>` : a && a.v ? `<span class="muted">${t('marked by hand')}</span>` : '<span class="muted">–</span>'}</td>
        <td>${a && a.outAt ? hm(a.outAt) : a && a.inAt ? `<span class="pill partial">${t('working')}</span>` : '–'}</td><td class="r">${a && a.inAt ? durT(worked(a)) : '–'}</td>
        <td>${a && (awayT(a.inLoc) || awayT(a.outLoc)) ? `<span class="pill due">${awayT(a.inLoc) || awayT(a.outLoc)}</span>` : a && a.inLoc ? `<span class="pill paid">${t('At the shop')}</span>` : '<span class="muted">–</span>'}</td></tr>`).join('')}</tbody></table></div>
      <p class="muted sm" style="padding:10px 20px 14px">${t('Times come from the Staff app and are set by the server, not the phone. "Late" means more than 10 minutes after the start time.')}</p></section>`;
}
function attSetupModal() {
  const L = PREFS.shopLoc;
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Shop location and start time')}">${mhead(`<span class="kpi-ic">${ic('clock')}</span>`, t('Shop location and start time'), t('Used by the Staff app'))}
    <div class="mb"><label class="fld">${t('Work starts at')}<input type="time" id="st-time" value="${esc(PREFS.startTime || '09:00')}"></label>
      <div class="sw-row"><span><b>${t('Shop location')}</b><br><small class="muted" id="st-loc">${L ? t('Saved: {a}, {b}', { a: L.lat.toFixed(5), b: L.lng.toFixed(5) }) : t('Not set. Stand in the shop and tap the button.')}</small></span><button class="btn sm" data-act="st-here">${ic('globe')}${t('Use where I am now')}</button></div>
      <p class="muted sm">${t('Check-ins more than 300 m from this spot are marked "away from the shop".')}</p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="st-save">${ic('check')}${t('Save')}</button></div></div>`);
}
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-act],[data-attday],[data-stv]'); if (!a) return;
  if (a.dataset.attday) { const d = new Date((S.attday || isoDay()) + 'T12:00'); d.setDate(d.getDate() + +a.dataset.attday); S.attday = isoDay(d); render(); return; }
  switch (a.dataset.act) {
    case 'clock': clockNow(a.dataset.kind); break;
    case 'me-refresh': ME = null; render(); break;
    case 'att-setup': attSetupModal(); break;
    case 'st-here': { const el = $('#st-loc'); el.textContent = t('Finding your location…'); const p = await here(); if (p) { S.stLoc = p; el.textContent = t('Saved: {a}, {b}', { a: p.lat.toFixed(5), b: p.lng.toFixed(5) }); } else el.textContent = t('Could not get the location. Allow location for this app and try again.'); break; }
    case 'st-save': PREFS.startTime = $('#st-time').value || '09:00'; if (S.stLoc) PREFS.shopLoc = S.stLoc; S.stLoc = null; savePrefs(); closeOv(); render(); toast(t('Saved')); break;
  }
});
document.addEventListener('change', async e => {
  const el = e.target; if (!el.dataset || el.dataset.stafflink === undefined) return;
  try { await SYNC.http('/rest/v1/profiles?id=eq.' + el.dataset.stafflink, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { staff_id: el.value || null } }); toast(el.value ? t('Linked to {x}', { x: (store.s.staff.find(s => s.id === el.value) || {}).name || '' }) : t('Link removed')); }
  catch (er) { toast(er.message); }
});
