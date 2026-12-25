/* ================= reports: busy days, busy hours, what is selling ================= */
const pct = (a, b) => b ? (a - b) / b : (a ? 1 : 0);
const chgPill = v => { const p = Math.round(v * 100); return `<span class="chg-pill ${p > 2 ? 'up' : p < -2 ? 'down' : 'flat'}">${p > 0 ? '▲' : p < 0 ? '▼' : ''} ${Math.abs(p)}%</span>`; };
const expShare = (e, scope) => scope === 'both' ? e.amount : e.biz === scope ? e.amount : e.biz === 'both' ? e.amount / 2 : 0;
let RDATA = null;
PAGES.reports = function () {
  const days = S.rr, scope = S.rscope === 'both' ? 'both' : S.biz, bizs = scope === 'both' ? ['timber', 'furniture'] : [scope];
  const to = isoDay(), from = plus(to, -(days - 1)), pto = plus(from, -1), pfrom = plus(pto, -(days - 1));
  const inv = store.s.invoices.filter(i => bizs.includes(i.biz) && live(i)), cur = inv.filter(i => i.date >= from && i.date <= to), prev = inv.filter(i => i.date >= pfrom && i.date <= pto);
  const sum = l => l.reduce((a, i) => a + totals(i).total, 0);
  const sales = sum(cur), psales = sum(prev), avg = cur.length ? sales / cur.length : 0, gp = grossProfit(cur), pgp = grossProfit(prev);
  const exp = store.expenses(from, to).reduce((a, e) => a + expShare(e, scope), 0), pexp = store.expenses(pfrom, pto).reduce((a, e) => a + expShare(e, scope), 0);
  // sales over time: daily for 7/30 days, weekly for 90
  const byDay = {}; cur.forEach(i => byDay[i.date] = (byDay[i.date] || 0) + totals(i).total);
  let series = [];
  if (days <= 30) for (let d = days - 1; d >= 0; d--) { const day = plus(to, -d), v = byDay[day] || 0; series.push({ label: fmtDate(day, S.ui).split(' ').slice(0, 2).join(' '), value: v, tip: `<div class="d">${dayName(new Date(day + 'T12:00').getDay())}, ${dateT(day)}</div><div><span>${t('Sales')}</span><b>${money(v)}</b></div><div><span>${t('Invoices')}</span><b>${cur.filter(i => i.date === day).length}</b></div>` }); }
  else for (let w = Math.ceil(days / 7) - 1; w >= 0; w--) { const a = plus(to, -(w * 7 + 6)), b = plus(to, -w * 7); let v = 0, n = 0; cur.forEach(i => { if (i.date >= a && i.date <= b) { v += totals(i).total; n++; } }); series.push({ label: fmtDate(a, S.ui).split(' ').slice(0, 2).join(' '), value: v, tip: `<div class="d">${dateT(a)} – ${dateT(b)}</div><div><span>${t('Sales')}</span><b>${money(v)}</b></div><div><span>${t('Invoices')}</span><b>${n}</b></div>` }); }
  // weekday averages and weekday × hour heat map
  const wdTot = [0, 0, 0, 0, 0, 0, 0], wdCnt = [0, 0, 0, 0, 0, 0, 0], heat = {}, heatV = {};
  for (let d = 0; d < days; d++) wdCnt[new Date(plus(to, -d) + 'T12:00').getDay()]++;
  cur.forEach(i => { const w = new Date(i.date + 'T12:00').getDay(), h = Math.min(20, Math.max(9, +i.time.slice(0, 2))), v = totals(i).total; wdTot[w] += v; heat[w + '-' + h] = (heat[w + '-' + h] || 0) + 1; heatV[w + '-' + h] = (heatV[w + '-' + h] || 0) + v; });
  const wdAvg = wdTot.map((v, i) => wdCnt[i] ? v / wdCnt[i] : 0), wdMax = Math.max(1, ...wdAvg);
  const busy = WEEK.reduce((a, b) => wdAvg[b] > wdAvg[a] ? b : a, WEEK[0]), quiet = WEEK.reduce((a, b) => wdAvg[b] < wdAvg[a] ? b : a, WEEK[0]);
  const hours = []; for (let h = 9; h <= 20; h++) hours.push(h);
  const hMax = Math.max(1, ...Object.values(heat));
  const hourTot = hours.map(h => WEEK.reduce((a, w) => a + (heat[w + '-' + h] || 0), 0)), peakH = hours[hourTot.indexOf(Math.max(...hourTot))];
  const hlabel = h => S.ui === 'bn' ? toBn(h > 12 ? h - 12 : h) + (h < 12 ? 'টা (সকাল)' : h < 16 ? 'টা (দুপুর)' : h < 19 ? 'টা (বিকাল)' : 'টা (রাত)') : (h > 12 ? h - 12 : h) + (h < 12 ? ' AM' : ' PM');
  const hshort = h => S.ui === 'bn' ? toBn(h > 12 ? h - 12 : h) : (h > 12 ? h - 12 : h) + (h < 12 ? 'a' : 'p');
  // items: this period vs previous period
  const agg = list => { const m = {}; list.forEach(i => i.lines.forEach(l => { if (!l.itemId) return; const x = m[l.itemId] || (m[l.itemId] = { qty: 0, rev: 0, cost: 0 }); x.qty += l.qty; x.rev += lineAmt(l); x.cost += lineCost(l); })); return m; };
  const ac = agg(cur), ap = agg(prev), totRev = Object.values(ac).reduce((a, x) => a + x.rev, 0) || 1;
  const rows = Object.entries(ac).map(([id, x]) => ({ it: store.item(id), ...x, ch: pct(x.rev, (ap[id] || {}).rev || 0), prev: (ap[id] || {}).rev || 0 })).filter(r => r.it).sort((a, b) => b.rev - a.rev);
  const movers = rows.filter(r => r.prev > 0 && r.rev > totRev * .02);
  const rising = [...movers].sort((a, b) => b.ch - a.ch)[0], falling = [...movers].sort((a, b) => a.ch - b.ch)[0];
  const pm = {}; cur.forEach(i => i.payments.forEach(p => { if (p.date >= from) pm[p.method] = (pm[p.method] || 0) + p.amount; }));
  const pmMax = Math.max(1, ...Object.values(pm));
  RDATA = series;
  const kp = (k, icn, label, val, ch, sub) => `<div class="card kpi flat" style="--k:${k}"><div class="kpi-top"><span class="kpi-ic">${ic(icn)}</span>${ch === null ? '' : chgPill(ch)}</div><div class="kpi-l">${label}</div><div class="kpi-v">${val}</div><div class="kpi-s">${sub}</div></div>`;
  return `<div class="toolbar"><div class="chips">${[7, 30, 90].map(d => `<button class="chip ${S.rr === d ? 'on' : ''}" data-rr="${d}">${t('Last {n} days', { n: d })}</button>`).join('')}</div><span class="sp"></span>
      <div class="chips"><button class="chip ${S.rscope !== 'both' ? 'on' : ''}" data-rs="biz">${bizShort(S.biz)}</button><button class="chip ${S.rscope === 'both' ? 'on' : ''}" data-rs="both">${t('Both businesses')}</button></div><button class="btn" data-act="stmt-open">${ic('file')}${t('Monthly statement')}</button><button class="btn" data-act="xl-open">${ic('download')}${t('Excel')}</button></div>
    <div class="insight">${ic('trend')}<div>${t('{d} is your busiest day and {q} is the quietest. Customers come most around {h}.', { d: `<b>${dayName(busy)}</b>`, q: `<b>${dayName(quiet)}</b>`, h: `<b>${hlabel(peakH)}</b>` })}${rising && rising.ch > .1 ? ' ' + t('{x} is selling more ({p} vs the previous {n} days).', { x: `<b>${esc(iName(rising.it))}</b>`, p: '+' + Math.round(rising.ch * 100) + '%', n: days }) : ''}</div></div>
    <section class="kpis five">
      ${kp('var(--acc)', 'trend', t('Sales'), money(sales), pct(sales, psales), t('vs {a} before', { a: money(psales) }))}
      ${kp('var(--good)', 'layers', t('Gross profit'), money(gp), pct(gp, pgp), t('{p}% margin', { p: sales ? Math.round(gp / sales * 100) : 0 }))}
      ${kp('var(--gold2)', 'file', t('Invoices'), cur.length, pct(cur.length, prev.length), t('average {a}', { a: money(avg) }))}
      ${kp('var(--bad)', 'receipt', t('Expenses'), money(exp), null, t('vs {a} before', { a: money(pexp) }))}
      ${kp('var(--acc)', 'wallet', t('Profit after expenses'), money(gp - exp), null, t('gross profit minus expenses'))}
    </section>
    <section class="card"><div class="sec-h"><div><h2 class="h3">${t('Sales over time')}</h2><p>${t(days > 30 ? 'Week by week' : 'Day by day')} · ${scope === 'both' ? t('Both businesses') : bizShort(scope)}</p></div></div>
      <div class="chartbox"><div class="chart" id="rchart">${barChart(series, 'r')}</div><div class="ctip" hidden></div></div></section>
    <section class="g-main">
      <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Busy and quiet hours')}</h2><p>${t('Number of sales by day and hour')}</p></div></div>
        <div class="hmw chartbox"><div class="hm" id="hm"><span></span>${hours.map(h => `<span class="h">${hshort(h)}</span>`).join('')}
          ${WEEK.map(w => `<span class="d">${dayName(w, true)}</span>` + hours.map(h => { const n = heat[w + '-' + h] || 0, p = n ? [12, 28, 46, 68, 92][Math.min(4, Math.floor(n / hMax * 4.999))] : 0; return `<span class="c" style="--p:${p}%" data-tip="${esc(`<div class='d'>${dayName(w)}, ${hlabel(h)}</div><div><span>${t('Sales')}</span><b>${n}</b></div><div><span>${t('Value')}</span><b>${money(heatV[w + '-' + h] || 0)}</b></div>`)}"></span>`; }).join('')).join('')}</div><div class="ctip" hidden></div></div>
        <div class="hleg"><span>${t('Quiet')}</span>${[0, 12, 28, 46, 68, 92].map(p => `<i style="--p:${p}%"></i>`).join('')}<span>${t('Busy')}</span></div></div>
      <div class="card"><div class="sec-h"><div><h2 class="h3">${t('Busiest days')}</h2><p>${t('Average sales by weekday')}</p></div></div>
        <div class="wdays">${WEEK.map(w => `<div class="wd ${w === busy ? 'best' : ''} ${w === quiet ? 'low' : ''}"><span>${dayName(w)}</span><span class="bar"><i style="width:${wdAvg[w] / wdMax * 100}%"></i></span><b>${short(wdAvg[w])}</b></div>`).join('')}</div></div>
    </section>
    <section class="card"><div class="sec-h"><div><h2 class="h3">${t("What's selling")}</h2><p>${t('Compared with the previous {n} days', { n: days })}</p></div>${falling && falling.ch < -.1 ? `<span class="muted">${t('Slowing down: {x}', { x: `<b>${esc(iName(falling.it))}</b> ${chgPill(falling.ch)}` })}</span>` : ''}</div>
      <div class="tblw"><table class="tbl"><thead><tr><th>${t('Item')}</th><th class="r">${t('Sold')}</th><th class="r">${t('Sales')}</th><th class="r hide-s">${t('Profit')}</th><th class="hide-s">${t('Share')}</th><th class="r">${t('Change')}</th></tr></thead><tbody>
      ${rows.slice(0, 10).map(r => `<tr><td><div class="who">${thumb(r.it, 'th sm')}<div><b>${esc(iName(r.it))}</b><small>${esc(iSub(r.it))}</small></div></div></td><td class="r">${num(r.qty)} ${unitT(r.it.unit)}</td><td class="r amt">${money(r.rev)}</td><td class="r hide-s">${money(r.rev - r.cost)}<small>${r.rev ? Math.round((r.rev - r.cost) / r.rev * 100) : 0}%</small></td><td class="hide-s"><span class="share"><i style="width:${r.rev / totRev * 100}%"></i></span></td><td class="r">${r.prev ? chgPill(r.ch) : `<span class="chg-pill up">${t('New')}</span>`}</td></tr>`).join('') || `<tr><td colspan="6" class="empty">${t('No sales in this period.')}</td></tr>`}</tbody></table></div></section>
    <section class="card"><div class="sec-h"><div><h2 class="h3">${t('How customers paid')}</h2><p>${t('Last {n} days', { n: days })}</p></div></div>
      <div class="mix">${METHODS.map(m => `<div class="mrow"><span class="mi" style="--m:${METH[m].c}">${ic(METH[m].ic)}</span><b>${methT(m)}</b><span class="v">${money(pm[m] || 0)}</span><span class="bar"><i style="width:${(pm[m] || 0) / pmMax * 100}%"></i></span></div>`).join('')}</div></section>`;
};
function bindReports() {
  bindBars('#rchart', RDATA || []);
  const hm = $('#hm'); if (!hm) return; const tip = $('.ctip', hm.parentElement);
  hm.addEventListener('pointermove', e => { const c = e.target.closest('.c'); if (!c) { tip.hidden = true; return; } const b = hm.parentElement.getBoundingClientRect(), r = c.getBoundingClientRect(); tip.innerHTML = c.dataset.tip; placeTip(tip, hm.parentElement, r.left - b.left + r.width / 2, r.top - b.top + r.height + 4); });
  hm.addEventListener('pointerleave', () => tip.hidden = true);
}
