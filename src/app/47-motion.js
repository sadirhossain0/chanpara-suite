/* ================= motion: screens arrive, windows leave smoothly, numbers count up, a tick for things done =================
   Everything here only adds classes or short-lived copies; the app's own state changes at once, so nothing waits for an animation.
   Phones set to "reduce motion" get soft fades only (see 85-motion.css), and no counting. */
const MOTION = { view: null, gated: null, trig: {} };
const lessMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const replay = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
const leaveCopy = (el, cls, ms) => { // a copy plays the leaving animation; the real element is already gone or reused
  if (!el || el.hidden || !el.innerHTML.trim()) return;
  const g = el.cloneNode(true); g.removeAttribute('id'); g.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
  g.classList.add('ghost'); g.setAttribute('aria-hidden', 'true'); g.inert = true; document.body.appendChild(g);
  let gone = false; const end = () => { if (!gone) { gone = true; g.remove(); } };
  g.addEventListener('animationend', e => { if (e.target === g) end(); }); setTimeout(end, ms);
};

/* a new screen: blocks rise in one after another, figures count up */
const _render = render;
render = function () {
  const r = _render.apply(this, arguments), g = gated(), changed = S.view !== MOTION.view || g !== MOTION.gated;
  MOTION.view = S.view; MOTION.gated = g;
  if (changed) {
    const p = $('#page'); replay(p, 'enter'); replay($('#top'), 'enter');
    clearTimeout(MOTION.t); MOTION.t = setTimeout(() => { p.classList.remove('enter'); $('#top').classList.remove('enter'); }, 900);
    if (!lessMotion()) countUp($$('#page .kpi-v, #page .hfig b:not(.txt)'));
  }
  return r;
};
function countUp(els) {
  els.forEach(el => {
    const txt = el.textContent, m = txt.match(/\d[\d,]*(\.\d+)?/); if (!m || el.children.length) return;
    const target = parseFloat(m[0].replace(/,/g, '')), dec = (m[1] || '').length - (m[1] ? 1 : 0); if (!(target > 0)) return;
    const fmt = v => dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-IN'), pre = txt.slice(0, m.index), post = txt.slice(m.index + m[0].length);
    const t0 = performance.now(), dur = target > 50 ? 700 : 420;
    const step = now => { const k = Math.min(1, Math.max(0, (now - t0) / dur)), e = 1 - Math.pow(1 - k, 3); if (!el.isConnected) return; el.textContent = pre + fmt(target * e) + post; if (k < 1) requestAnimationFrame(step); else el.textContent = txt; };
    el.textContent = pre + fmt(0) + post; requestAnimationFrame(step);
  });
}

/* windows: remember what opened them, leave with a quick animation, give focus back */
const _overlay = overlay, _closeOv = closeOv;
overlay = function (html, cls = '', id = '#ov') {
  const a = document.activeElement, o = $(id);
  if (a && a !== document.body && !o.contains(a)) MOTION.trig[id] = a;
  return _overlay.apply(this, arguments);
};
closeOv = function (id = '#ov') {
  const o = $(id); if (o && !o.hidden) leaveCopy(o, 'ghost', 260);
  const r = _closeOv.apply(this, arguments), back = MOTION.trig[id]; delete MOTION.trig[id];
  if (back && back.isConnected && back.offsetParent !== null && (id === '#ov2' || $('#ov2').hidden)) { try { back.focus({ preventScroll: true }); } catch (e) {} }
  return r;
};

/* messages: slide up, tick draws itself, slide away */
toast = function (m) {
  const e = $('#toast'); clearTimeout(tt0);
  if (!e.hidden) leaveCopy(e, 'ghost', 220);
  e.innerHTML = `<i>${ic('check')}</i><span>${esc(m)}</span>`; e.setAttribute('role', 'status'); e.hidden = false; replay(e, 'in');
  tt0 = setTimeout(() => { leaveCopy(e, 'ghost', 220); e.hidden = true; }, 3000);
};

/* done: the big tick for a saved sale, a payment, a check-in or a sign-in */
function done() {
  $$('.done').forEach(d => d.remove());
  const d = document.createElement('div'); d.className = 'done'; d.setAttribute('aria-hidden', 'true');
  d.innerHTML = '<span><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></span>';
  document.body.appendChild(d);
  setTimeout(() => { d.classList.add('out'); let gone = false; const end = () => { if (!gone) { gone = true; d.remove(); } }; d.addEventListener('animationend', end); setTimeout(end, 320); }, 820);
}

/* the bill: the total bumps when something is added, the new line glows briefly */
const _renderBill = renderBill;
renderBill = function () {
  const r = _renderBill.apply(this, arguments), key = S.biz, after = (carts[key] || { lines: [] }).lines.length, before = MOTION.lines && MOTION.lines[key] !== undefined ? MOTION.lines[key] : after;
  MOTION.lines = { ...(MOTION.lines || {}), [key]: after };
  if (after > before && !lessMotion()) { replay($('#billbar'), 'bump'); const rows = $$('#bill .bl'); replay(rows[rows.length - 1], 'flashrow'); }
  return r;
};

/* tables and grids that scroll sideways can be reached and scrolled with the keyboard */
const _render2 = render;
render = function () { const r = _render2.apply(this, arguments); requestAnimationFrame(() => $$('#page .tblw, #page .hmw').forEach(e => { if (e.scrollWidth > e.clientWidth + 2) { e.tabIndex = 0; e.setAttribute('role', 'region'); const h = e.closest('section, .card'), name = h && h.querySelector('h2, h3') ? h.querySelector('h2, h3').textContent.trim() : ''; e.setAttribute('aria-label', (name ? name + ' · ' : '') + t('Scroll sideways to see more')); } })); return r; };
