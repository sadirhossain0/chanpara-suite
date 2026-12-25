/* ================= charts ================= */
const niceStep = x => { const p = 10 ** Math.floor(Math.log10(x)); for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= x) return m * p; };
const short = v => v >= 1e5 ? '৳' + +(v / 1e5).toFixed(1) + 'L' : v >= 1e3 ? '৳' + Math.round(v / 1e3) + 'K' : '৳' + Math.round(v);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function smooth(p, lo, hi) {
  let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) { const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${clamp(b[1] + (c[1] - a[1]) / 6, lo, hi).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${clamp(c[1] - (e[1] - b[1]) / 6, lo, hi).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`; }
  return d;
}
let CH = null;
function areaChart() {
  const A = store.stats('timber').series, B = store.stats('furniture').series, n = A.length;
  const W = 760, H = 270, pl = 58, pr = 16, pt = 18, pb = 30, pw = W - pl - pr, ph = H - pt - pb;
  const step = niceStep(Math.max(4000, ...A.map(d => d.total), ...B.map(d => d.total)) / 4), max = step * 4;
  const X = i => pl + pw * i / (n - 1), Y = v => pt + ph - ph * v / max;
  let g = '';
  for (let k = 0; k <= 4; k++) { const y = Y(step * k); g += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="${k ? 'gl' : 'gl0'}"/><text x="${pl - 10}" y="${y + 4}" class="ax" text-anchor="end">${short(step * k)}</text>`; }
  A.forEach((d, i) => { if ((n - 1 - i) % 2 === 0) g += `<text x="${X(i)}" y="${H - 8}" class="ax" text-anchor="middle">${i === n - 1 ? t('Today') : fmtDate(d.day, S.ui).split(' ').slice(0, 2).join(' ')}</text>`; });
  const order = S.biz === 'timber' ? [['furniture', B], ['timber', A]] : [['timber', A], ['furniture', B]];
  const defs = `<defs>${['timber', 'furniture'].map(b => `<linearGradient id="g-${b}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--${b === 'timber' ? 'tim' : 'fur'});stop-opacity:.24"/><stop offset="1" style="stop-color:var(--${b === 'timber' ? 'tim' : 'fur'});stop-opacity:0"/></linearGradient>`).join('')}</defs>`;
  const series = order.map(([b, s]) => { const pts = s.map((d, i) => [X(i), Y(d.total)]), line = smooth(pts, pt, pt + ph), act = b === S.biz;
    return `<path d="${line}L${X(n - 1)} ${pt + ph}L${X(0)} ${pt + ph}Z" fill="url(#g-${b})" opacity="${act ? 1 : .55}"/><path d="${line}" class="s-${b}" fill="none" stroke-width="${act ? 2.6 : 1.8}"/>`; }).join('');
  CH = { A, B, X, Y, n, pl, pw, W, pt, ph };
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('Daily sales, both businesses, last 14 days')}">${defs}${g}${series}<line id="cxl" class="cx" x1="0" x2="0" y1="${pt}" y2="${pt + ph}" visibility="hidden"/><circle id="cdt" r="5" class="cd" style="fill:var(--tim)" visibility="hidden"/><circle id="cdf" r="5" class="cd" style="fill:var(--fur)" visibility="hidden"/><rect x="${pl}" y="${pt}" width="${pw}" height="${ph}" fill="transparent"/></svg>`;
}
function placeTip(tip, box, px, py) {
  tip.hidden = false; const b = box.getBoundingClientRect();
  let x = px + 14; if (x + tip.offsetWidth > b.width - 6) x = px - tip.offsetWidth - 14;
  tip.style.left = clamp(x, 6, b.width - tip.offsetWidth - 6) + 'px'; tip.style.top = clamp(py, 4, Math.max(4, b.height - tip.offsetHeight - 4)) + 'px';
}
function bindChart() {
  const box = $('#chart'); if (!box) return;
  const tip = $('#ctip'), svg = $('svg', box);
  const show = e => {
    const r = svg.getBoundingClientRect(), b = box.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * CH.W;
    const i = clamp(Math.round((sx - CH.pl) / CH.pw * (CH.n - 1)), 0, CH.n - 1), x = CH.X(i), ta = CH.A[i].total, fb = CH.B[i].total;
    ['x1', 'x2'].forEach(a => $('#cxl').setAttribute(a, x)); $('#cxl').setAttribute('visibility', 'visible');
    [['#cdt', ta], ['#cdf', fb]].forEach(([id, v]) => { const c = $(id); c.setAttribute('cx', x); c.setAttribute('cy', CH.Y(v)); c.setAttribute('visibility', 'visible'); });
    tip.innerHTML = `<div class="d">${dateT(CH.A[i].day)}</div><div><span><i style="background:var(--tim)"></i>${t('Timber')}</span><b>${money(ta)}</b></div><div><span><i style="background:var(--fur)"></i>${t('Furniture')}</span><b>${money(fb)}</b></div><div class="sum"><span>${t('Both')}</span><b>${money(ta + fb)}</b></div>`;
    placeTip(tip, box.parentElement, r.left - b.left + x / CH.W * r.width + 14, r.top - b.top + 10);
  };
  const hide = () => { tip.hidden = true; ['#cxl', '#cdt', '#cdf'].forEach(id => $(id).setAttribute('visibility', 'hidden')); };
  box.addEventListener('pointermove', show); box.addEventListener('pointerdown', show); box.addEventListener('pointerleave', hide);
}
function spark(vals) {
  const W = 240, H = 52, max = Math.max(...vals, 1), pts = vals.map((v, i) => [i / (vals.length - 1) * W, H - 6 - (H - 14) * v / max]), d = smooth(pts, 2, H - 2);
  const id = 'sp' + Math.random().toString(36).slice(2, 7);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--k);stop-opacity:.3"/><stop offset="1" style="stop-color:var(--k);stop-opacity:0"/></linearGradient></defs><path d="${d}L${W} ${H}L0 ${H}Z" fill="url(#${id})"/><path d="${d}" fill="none" style="stroke:var(--k)" stroke-width="2.2" vector-effect="non-scaling-stroke"/></svg>`;
}
function barPath(x, y, w, h, r) { r = Math.min(r, h, w / 2); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; }
/* vertical bars, one series; data: [{label, value, tip}] */
function barChart(data, id) {
  const W = 760, H = 250, pl = 58, pr = 10, pt = 14, pb = 30, pw = W - pl - pr, ph = H - pt - pb, n = data.length;
  const step = niceStep(Math.max(4000, ...data.map(d => d.value)) / 4), max = step * 4, band = pw / n, bw = Math.max(3, Math.min(30, band * .66));
  let g = '';
  for (let k = 0; k <= 4; k++) { const y = pt + ph - ph * k / 4; g += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="${k ? 'gl' : 'gl0'}"/><text x="${pl - 10}" y="${y + 4}" class="ax" text-anchor="end">${short(step * k)}</text>`; }
  const every = Math.ceil(n / 10);
  data.forEach((d, i) => { const x = pl + band * i + (band - bw) / 2, h = ph * d.value / max, y = pt + ph - h;
    if (h > 0) g += `<path d="${barPath(x, y, bw, h, 4)}" class="bar${i === n - 1 ? ' last' : ''}" data-b="${i}"/>`;
    if ((n - 1 - i) % every === 0) g += `<text x="${x + bw / 2}" y="${H - 8}" class="ax" text-anchor="middle">${esc(d.label)}</text>`;
    g += `<rect class="hit" x="${pl + band * i}" y="${pt}" width="${band}" height="${ph}" data-i="${i}"/>`; });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('Sales over time')}" data-chart="${id}">${g}</svg>`;
}
function bindBars(boxSel, data) {
  const box = $(boxSel); if (!box) return; const tip = $('.ctip', box.parentElement);
  box.addEventListener('pointermove', e => { const r = e.target.closest('.hit'); if (!r) return; const i = +r.dataset.i, b = box.parentElement.getBoundingClientRect(), rb = r.getBoundingClientRect();
    tip.innerHTML = data[i].tip; $$('.bar', box).forEach(x => x.classList.toggle('hov', x.dataset.b == i)); placeTip(tip, box.parentElement, rb.left - b.left + rb.width / 2, rb.top - b.top + 8); });
  box.addEventListener('pointerleave', () => { tip.hidden = true; $$('.bar', box).forEach(x => x.classList.remove('hov')); });
}
