/* ================= navigation: daily work for everyone, an owner section for the money side ================= */
const NAV = [['home', 'home', 'Home'], ['sell', 'cart', 'New sale'], ['invoices', 'file', 'Invoices'], ['deliveries', 'truck', 'Deliveries'], ['jobs', 'saw', 'Saw jobs'], ['stock', 'box', 'Stock'], ['customers', 'users', 'Customers'], ['logbook', 'ruler', 'Log book'], ['catalogue', 'share', 'Price list']];
const OWNER_NAV = [['overview', 'chart', 'Overview'], ['reports', 'trend', 'Reports'], ['expenses', 'receipt', 'Expenses'], ['purchases', 'layers', 'Purchases'], ['staff', 'users', 'Staff & wages'], ['mistri', 'hammer', 'Mistri commission'], ['activity', 'clock', 'Activity log'], ['close', 'register', 'Day close']];
const ALLNAV = NAV.concat(OWNER_NAV);
const navLabel = k => k === 'jobs' ? (S.biz === 'timber' ? 'Saw jobs' : 'Workshop') : (ALLNAV.find(n => n[0] === k) || NAV[0])[2];
const navIcon = k => k === 'jobs' ? (S.biz === 'timber' ? 'saw' : 'hammer') : (ALLNAV.find(n => n[0] === k) || NAV[0])[1];
const isOwnerPage = k => OWNER_NAV.some(n => n[0] === k);
const PIN_KEY = 'chanpara-owner-pin';
// The owner section starts locked with PIN 3669. PREFS.pin is the hash of the PIN in use; '' means the owner turned the lock off.
const DEFAULT_PIN = '3669';
const pinStored = () => { if (typeof PREFS.pin === 'string') return PREFS.pin; try { const old = localStorage.getItem(PIN_KEY); if (old) return old; } catch (e) {} return pinHash(DEFAULT_PIN); };
const pinIsDefault = () => pinSet() && pinStored() === pinHash(DEFAULT_PIN);
const pinSet = () => !!pinStored();
/* wrong PIN tries are counted (kept across restarts): after 5, wait 30 s, doubling each time up to 15 min */
const PINT = (() => { try { return JSON.parse(localStorage.getItem('chanpara-pin-tries')) || { n: 0, until: 0 }; } catch (e) { return { n: 0, until: 0 }; } })();
const pinWait = () => Math.max(0, Math.ceil((PINT.until - Date.now()) / 1000));
const pinOk = v => {
  if (!v || pinWait()) return false;
  const ok = pinHash(v) === pinStored();
  PINT.n = ok ? 0 : PINT.n + 1; PINT.until = !ok && PINT.n >= 5 ? Date.now() + Math.min(900, 30 * 2 ** (PINT.n - 5)) * 1000 : 0;
  try { localStorage.setItem('chanpara-pin-tries', JSON.stringify(PINT)); } catch (e) {}
  return ok;
};
const pinErr = (msg = 'Wrong PIN. Try again.') => pinWait() ? t('Too many wrong tries. Wait {s} seconds.', { s: pinWait() }) : t(msg);
const roleNow = () => SYNC.role();
const roleNav = () => roleNow() === 'workshop' ? ['home', 'jobs', 'stock'] : roleNow() === 'counter' ? ['home', 'sell', 'invoices', 'deliveries', 'jobs', 'stock', 'customers'] : NAV.map(n => n[0]);
const ownerRole = () => ['owner', 'manager'].includes(roleNow());
const ownerOpen = () => ownerRole() && (!pinSet() || S.unlocked); // the admin PIN opens the owner section on every device
const isDark = () => S.theme ? S.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
function badges() {
  const today = isoDay(), b = {};
  b.deliveries = store.s.deliveries.filter(d => d.date <= today && d.status !== 'delivered').length;
  b.jobs = S.biz === 'timber' ? store.s.jobs.filter(j => j.status === 'ready').length : store.s.orders.filter(o => o.status !== 'done' && o.due <= plus(today, 1)).length;
  b.customers = store.customers(S.biz).filter(c => c.due > 0 && !isWalkIn(c.name)).length;
  return b;
}
let NAVG = {}; try { NAVG = JSON.parse(localStorage.getItem('chanpara-nav') || '{}') || {}; } catch (e) {}
const bizTab = b => S.ui === 'bn' ? BIZ[b].shortBn.split(' ')[0] : (b === 'timber' ? 'Timber' : 'Furniture');
const greetT = () => { const h = new Date().getHours(); return t(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'); };
const firstName = () => typeof ME !== 'undefined' && ME && ME.me && ME.me.name ? ME.me.name.split(' ')[0] : SYNC.on() ? (SYNC.who() || '').split(' ')[0] : (S.ui === 'bn' ? 'আপেল' : 'Apple');
function chrome() {
  const root = document.documentElement; root.dataset.biz = S.biz; root.lang = S.ui;
  root.dataset.theme = isDark() ? 'dark' : 'light';
  const tc = $('meta[name=theme-color]'); if (tc) tc.content = isDark() ? '#0F1113' : '#F5F4F1';
  const bd = badges(), allowed = roleNav();
  const seg = b => `<button class="${b === S.biz ? 'on' : ''}" data-biz="${b}" aria-pressed="${b === S.biz}" title="${esc(S.ui === 'bn' ? BIZ[b].bn : BIZ[b].en)}">${bizTab(b)}</button>`;
  $('#bsw').innerHTML = $('#mbiz').innerHTML = ['timber', 'furniture'].map(seg).join('');
  const link = k => `<a href="#${k}" class="${S.view === k ? 'on' : ''}">${ic(navIcon(k))}${t(navLabel(k))}${bd[k] ? `<span class="badge">${bd[k]}</span>` : ''}</a>`;
  const MORE = ['logbook', 'catalogue'], openG = g => NAVG[g] !== undefined ? NAVG[g] : g === 'more' ? MORE.includes(S.view) : isOwnerPage(S.view);
  const grp = (g, icon, label, keys, extra = '') => keys.length ? `<button class="navgrp tg ${openG(g) ? 'open' : ''}" data-navtg="${g}" aria-expanded="${openG(g)}">${ic(icon)}<span>${t(label)}</span>${ic('chev')}</button><div class="navsub" ${openG(g) ? '' : 'hidden'}>${keys.map(link).join('')}${extra}</div>` : '';
  $('#nav').innerHTML = NAV.filter(n => allowed.includes(n[0]) && !MORE.includes(n[0])).map(n => link(n[0])).join('')
    + grp('more', 'more', 'More', MORE.filter(k => allowed.includes(k)))
    + (ownerRole() ? grp('owner', ownerOpen() ? 'unlock' : 'lock', 'Owner', OWNER_NAV.map(n => n[0]), pinSet() && S.unlocked ? `<button class="lnk navlock" data-act="lock">${ic('lock')}${t('Lock now')}</button>` : '') : '');
  $('#srchbtn').innerHTML = ic('search'); $('#setbtn2').innerHTML = ic('gear');
  const tabs = roleNow() === 'workshop' ? [['home', 'home', 'Home'], ['jobs', navIcon('jobs'), navLabel('jobs')], ['stock', 'box', 'Stock']] : [['home', 'home', 'Home'], ['invoices', 'file', 'Invoices'], ['sell', 'plus', 'Sell'], ['deliveries', 'truck', 'Deliveries'], ['more', 'more', 'More']];
  $('#tabbar').innerHTML = tabs.map(([k, i, l]) => k === 'more'
    ? `<a href="#more" data-act="more" class="${!['home', 'invoices', 'sell', 'deliveries'].includes(S.view) ? 'on' : ''}">${ic(i)}${t(l)}</a>`
    : `<a href="#${k}" class="${S.view === k ? 'on' : ''} ${k === 'sell' ? 'fab' : ''}">${ic(i)}${t(l)}${bd[k] ? `<i class="dotb"></i>` : ''}</a>`).join('');
  $('#tabbar').style.gridTemplateColumns = `repeat(${tabs.length},1fr)`;
  $('#mark').innerHTML = $('#mark2').innerHTML = markArt();
  $('#melabel').textContent = SYNC.on() ? t(roleLabel(roleNow())) : t('Proprietor');
  $('#mename').textContent = SYNC.on() ? SYNC.who() : OWNER[S.ui === 'bn' ? 'bn' : 'en'];
  const home = S.view === 'home', bizName = S.ui === 'bn' ? BIZ[S.biz].bn : BIZ[S.biz].en;
  $('#ptitle').textContent = home ? greetT() + ', ' + firstName() : t(navLabel(S.view));
  $('#psub').textContent = home ? dayName(new Date().getDay()) + ', ' + dateT(isoDay()) + ' · ' + bizName : bizName;
  $('#topsell').innerHTML = ic('plus') + t('New sale'); $('#topsell').hidden = S.view === 'sell' || roleNow() === 'workshop';
  $('#gq').placeholder = t('Search anything');
  $('#gsic').innerHTML = ic('search');
  $$('.langbtn').forEach(b => { b.innerHTML = ic('lang') + `<span>${S.ui === 'bn' ? 'English' : 'বাংলা'}</span>`; b.title = S.ui === 'bn' ? 'Switch menus to English' : 'মেনু বাংলায় দেখুন'; b.setAttribute('aria-label', b.title); });
  $$('.themebtn').forEach(b => { b.innerHTML = ic(isDark() ? 'sun' : 'moon') + `<span>${t(isDark() ? 'Light' : 'Dark')}</span>`; b.title = t(isDark() ? 'Light' : 'Dark'); });
  $('#setbtn').innerHTML = ic('gear') + `<span>${t('Settings')}</span>`; $('#setbtn').title = t('Settings');
  syncChip();
}
const PAGES = {};
PAGES.locked = () => `<section class="card lockpage"><span class="kpi-ic" style="--k:var(--gold2)">${ic('lock')}</span><h3>${t('Owner section')}</h3><p class="muted">${ownerRole() ? t('Enter the PIN to see money, reports and staff pay.') : t('Only the owner or manager can open this page.')}</p>
  ${ownerRole() ? `<input id="pinin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="••••" aria-label="${t('Owner PIN')}"><button class="btn pri" data-act="unlock">${ic('unlock')}${t('Open')}</button><p class="berr" id="pinerr"></p>` : ''}</section>`;
function render() {
  if (gated()) { document.body.classList.add('gated'); $('#page').innerHTML = loginPage(); $('#billbarw').hidden = true; setTimeout(() => { const f = $('#lg-email'); if (f && !f.value) f.focus(); }, 30); return; }
  document.body.classList.remove('gated');
  if (!roleNav().includes(S.view) && !isOwnerPage(S.view)) S.view = 'home';
  if (isOwnerPage(S.view) && !ownerRole()) S.view = 'home';
  chrome();
  const locked = isOwnerPage(S.view) && !ownerOpen();
  $('#page').innerHTML = locked ? PAGES.locked() : (PAGES[S.view] || PAGES.home)();
  $('#billbarw').hidden = S.view !== 'sell';
  if (locked) { setTimeout(() => $('#pinin') && $('#pinin').focus(), 30); return; }
  if (S.view === 'overview') bindChart();
  if (S.view === 'sell') renderBill();
  if (S.view === 'reports') bindReports();
  if (S.view === 'close') closeCalc();
}
