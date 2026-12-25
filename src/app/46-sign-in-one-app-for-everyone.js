/* ================= sign in: one app for everyone =================
   The owner and staff open the same app and sign in. What they see depends on who they are:
   owner / manager → the whole app (the owner section still asks for the PIN),
   counter staff → check-in, sales, invoices, deliveries, saw jobs, stock and customers,
   workshop staff → check-in, saw jobs / workshop and stock.
   Sign in with a password, or with a one-time code sent by SMS to a mobile number or by email.
   The shop code (which online database to use) is asked for once per phone and remembered.
   The owner can also keep using the app on one device without the online database. */
const LOCAL_KEY = 'chanpara-local-only';
const localOnly = () => { try { return localStorage.getItem(LOCAL_KEY) === '1'; } catch (e) { return true; } };
const gated = () => !SYNC.on() && !localOnly();
function loginBoot() {
  // someone already using the app on this device without signing in keeps working exactly as before
  if (!SYNC.on() && !localOnly() && (store.s.invoices.some(i => /^i/.test(i.id)) || store.s.staff.some(s => /^st[a-z0-9]{6,}/.test(s.id)) || (store.s.log || []).length)) { try { localStorage.setItem(LOCAL_KEY, '1'); } catch (e) {} }
}
const shopHost = () => { try { return new URL(SYNC.url()).host.split('.')[0]; } catch (e) { return ''; } };
// "01711-223344" → "+8801711223344"; an email stays an email
const whoTo = v => { v = String(v || '').trim(); if (v.includes('@')) return { email: v.toLowerCase() };
  let d = v.replace(/[^\d+]/g, ''); if (d.startsWith('+')) return { phone: d }; if (d.startsWith('880')) return { phone: '+' + d }; if (/^01\d{9}$/.test(d)) return { phone: '+88' + d }; return null; };
const LG = { mode: 'pass', sent: null, wait: 0 };
function loginPage() {
  const known = !!(SYNC.url() && SYNC.key()), again = SYNC.email(), otp = LG.mode === 'otp';
  return `<section class="login"><div class="lgbrand"><span class="mark"><span class="mono">চ</span></span><h1>Chanpara</h1><p>${S.ui === 'bn' ? 'টিম্বার এন্ড স\' মিল · ডোর এন্ড ফার্নিচার' : 'Timber & Saw Mill · Door & Furniture'}</p></div>
    <div class="card lgcard"><h2>${t('Sign in')}</h2>
      <div class="seg2 lgmode"><button class="${otp ? '' : 'on'}" data-act="lg-mode" data-m="pass">${t('Password')}</button><button class="${otp ? 'on' : ''}" data-act="lg-mode" data-m="otp">${t('Code by SMS or email')}</button></div>
      ${known ? `<div class="lgshop">${ic('globe')}<span>${t('Shop')}: <b>${esc(shopHost())}</b></span><button class="lnk" data-act="lg-shop">${t('Change')}</button></div>` : ''}
      <label class="fld" ${known ? 'hidden' : ''} id="lg-codew">${t('Shop code')}<input id="lg-code" placeholder="${t('Paste the code the owner sent you')}" autocomplete="off"><small class="muted">${t('Only the first time on this phone.')} <button class="lnk" data-act="lg-own">${t('Owner setting up for the first time?')}</button></small></label>
      <div id="lg-ownw" hidden class="lgown"><p class="muted sm">${t('Type the two values from Supabase → Project settings → API. After this, the shop code for staff is in Settings.')}</p>
        <label class="fld">${t('Project URL')}<input id="lg-url" placeholder="https://xxxx.supabase.co" autocomplete="off"></label><label class="fld">${t('anon public key')}<input id="lg-key" autocomplete="off"></label></div>
      ${otp ? `<label class="fld">${t('Mobile number or email')}<input id="lg-who" autocomplete="username" inputmode="email" placeholder="01XXXXXXXXX" value="${esc(LG.sent ? LG.sent.label : again)}" ${LG.sent ? 'readonly' : ''}></label>
        ${LG.sent ? `<label class="fld">${t('Code')}<input id="lg-otp" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="••••••" class="otpin"><small class="muted">${t('We sent a code to {x}. It works once and for a few minutes.', { x: esc(LG.sent.label) })}</small></label>
          <button class="btn pri big" data-act="lg-otp-go" style="width:100%">${ic('unlock')}${t('Sign in')}</button>
          <div class="lgagain"><button class="lnk" data-act="lg-otp-send" ${LG.wait > 0 ? 'disabled' : ''} id="lg-resend">${LG.wait > 0 ? t('Send again in {n} s', { n: LG.wait }) : t('Send the code again')}</button><button class="lnk" data-act="lg-otp-back">${t('Use another number')}</button></div>`
        : `<button class="btn pri big" data-act="lg-otp-send" style="width:100%">${ic('share')}${t('Send me a code')}</button>`}`
      : `<label class="fld">${t('Email')}<input id="lg-email" type="email" autocomplete="username" value="${esc(again)}" inputmode="email"></label>
      <label class="fld">${t('Password')}<span class="lgpass"><input id="lg-pass" type="password" autocomplete="current-password"><button class="ibtn sm" data-act="lg-eye" aria-label="${t('Show password')}">${ic('eye')}</button></span></label>
      <button class="btn pri big" data-act="lg-go" style="width:100%">${ic('unlock')}${t('Sign in')}</button>`}
      <p class="berr" id="lg-err" style="padding:0;margin:0"></p></div>
    <p class="muted sm lgnote">${t('Owner and staff use this same app. After signing in you see the menus for your job.')}</p>
    <div class="lgfoot"><button class="lnk" data-act="lg-local">${t('Owner: use on this device only, without the online database')}</button><button class="lnk" data-act="ui-lang">${ic('lang')}${S.ui === 'bn' ? 'English' : 'বাংলা'}</button></div></section>`;
}
function lgShop() { // which online database: from the shop code, or the one this phone remembers
  const code = (($('#lg-code') || {}).value || '').trim(); let url = SYNC.url(), key = SYNC.key();
  if (code) { const o = SYNC.readCode(code); if (!o) { $('#lg-err').textContent = t('That shop code is not right. Ask the owner to send it again.'); return null; } url = o.u; key = o.k; }
  const ou = (($('#lg-url') || {}).value || '').trim(), ok = (($('#lg-key') || {}).value || '').trim();
  if (!code && ou) { if (!/^https?:\/\//.test(ou) || !ok) { $('#lg-err').textContent = t('Fill in the project URL, key, email and password.'); return null; } url = ou; key = ok; }
  if (!url || !key) { $('#lg-err').textContent = t('Paste the shop code first. The owner gets it in Settings → Online database → Copy setup code for staff.'); $('#lg-codew').hidden = false; return null; }
  return { url, key };
}
async function lgDone(r) {
  S.unlocked = false; S.view = 'home'; LG.sent = null; LG.mode = 'pass';
  logIt('login', t('{x} signed in on this device', { x: SYNC.who() }));
  try { localStorage.removeItem(LOCAL_KEY); } catch (e) {}
  render(); done(); if (r === 'empty') firstConnectModal(); else toast(t('Welcome, {x}', { x: firstName() }));
  if (isStaff()) meLoad();
}
const lgErr = e => /Invalid login|invalid_grant/.test(e.message) ? t('Wrong email or password.') : /not allowed|Signups|user not found|422/i.test(e.message) ? t('No account with that number or email. Ask the owner to add you.') : /expired|invalid/i.test(e.message) ? t('That code is wrong or has expired. Send a new one.') : t('Could not sign in: {m}', { m: e.message });
async function loginGo() {
  const err = $('#lg-err'), sh = lgShop(); if (!sh) return;
  const email = $('#lg-email').value.trim(), pass = $('#lg-pass').value;
  if (!email || !pass) { err.textContent = t('Type your email and password.'); return; }
  const b = $('[data-act=lg-go]'); b.disabled = true; b.innerHTML = ic('refresh') + t('Signing in…'); err.textContent = '';
  try { await lgDone(await SYNC.login(sh.url, sh.key, email, pass)); }
  catch (e) { err.textContent = lgErr(e); b.disabled = false; b.innerHTML = ic('unlock') + t('Sign in'); }
}
let lgTimer = null;
async function otpSend() {
  const err = $('#lg-err'), sh = lgShop(); if (!sh) return;
  const raw = LG.sent ? LG.sent.label : $('#lg-who').value, to = whoTo(raw);
  if (!to) { err.textContent = t('Type a mobile number like 01711-223344, or an email.'); return; }
  const b = $('[data-act=lg-otp-send]'); if (b) { b.disabled = true; b.innerHTML = ic('refresh') + t('Sending…'); }
  try {
    await SYNC.otpSend(sh.url, sh.key, to);
    LG.sent = { to, label: raw.trim(), shop: sh }; LG.wait = 60; render();
    clearInterval(lgTimer); lgTimer = setInterval(() => { LG.wait--; const r = $('#lg-resend'); if (r) { r.disabled = LG.wait > 0; r.textContent = LG.wait > 0 ? t('Send again in {n} s', { n: LG.wait }) : t('Send the code again'); } if (LG.wait <= 0) clearInterval(lgTimer); }, 1000);
    setTimeout(() => $('#lg-otp') && $('#lg-otp').focus(), 30);
  } catch (e) { err.textContent = lgErr(e); if (b) { b.disabled = false; b.innerHTML = ic('share') + t('Send me a code'); } }
}
async function otpGo() {
  const err = $('#lg-err'), code = ($('#lg-otp').value || '').replace(/\D/g, '');
  if (code.length < 6) { err.textContent = t('Type the code from the message.'); return; }
  const b = $('[data-act=lg-otp-go]'); b.disabled = true; b.innerHTML = ic('refresh') + t('Signing in…'); err.textContent = '';
  try { await lgDone(await SYNC.otpLogin(LG.sent.shop.url, LG.sent.shop.key, LG.sent.to, code)); }
  catch (e) { err.textContent = lgErr(e); b.disabled = false; b.innerHTML = ic('unlock') + t('Sign in'); }
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  switch (a.dataset.act) {
    case 'lg-go': loginGo(); break;
    case 'lg-mode': LG.mode = a.dataset.m; LG.sent = null; render(); break;
    case 'lg-otp-send': otpSend(); break;
    case 'lg-otp-go': otpGo(); break;
    case 'lg-otp-back': LG.sent = null; render(); break;
    case 'lg-own': $('#lg-ownw').hidden = false; $('#lg-codew').hidden = true; $('#lg-url').focus(); break;
    case 'lg-shop': $('#lg-codew').hidden = false; a.closest('.lgshop').hidden = true; $('#lg-code').focus(); break;
    case 'lg-eye': { const f = $('#lg-pass'); f.type = f.type === 'password' ? 'text' : 'password'; break; }
    case 'lg-local': try { localStorage.setItem(LOCAL_KEY, '1'); } catch (er) {} S.view = 'home'; render(); break;
  }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || !document.body.classList.contains('gated') || !e.target.closest || !e.target.closest('.lgcard')) return;
  e.preventDefault(); if (LG.mode !== 'otp') loginGo(); else if (LG.sent) otpGo(); else otpSend();
});
document.addEventListener('input', e => { if (e.target.id === 'lg-otp' && e.target.value.replace(/\D/g, '').length === 6) otpGo(); }); // phones fill the code in by themselves
