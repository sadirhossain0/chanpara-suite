/* ================= staff, attendance and wages ================= */
function staffPeriod(p) { const today = isoDay(); return p.pay === 'monthly' ? [today.slice(0, 8) + '01', today] : [weekStart(today), today]; }
function staffCalc(p) {
  const [a, b] = staffPeriod(p), tx = store.s.staffTx.filter(x => x.staffId === p.id && x.date >= a && x.date <= b);
  const days = store.s.att.filter(x => x.staffId === p.id && x.date >= a && x.date <= b).reduce((s, x) => s + (+x.v || 0), 0);
  const earned = p.pay === 'monthly' ? p.rate : Math.round(days * p.rate), adv = tx.filter(x => x.type === 'advance').reduce((s, x) => s + x.amount, 0), paid = tx.filter(x => x.type === 'wage').reduce((s, x) => s + x.amount, 0);
  return { days, earned, adv, paid, toPay: earned - adv - paid };
}
PAGES.staff = function () {
  const today = isoDay(), wk = weekStart(today), days = [...Array(7)].map((_, i) => plusDays(wk, i)), list = store.s.staff.filter(p => p.active !== false && (S.stf === 'all' || !S.stf || p.biz === S.stf || p.biz === 'both'));
  const calc = Object.fromEntries(list.map(p => [p.id, staffCalc(p)]));
  const present = list.filter(p => (store.attOf(today, p.id) || 0) > 0).length, monthTx = store.s.staffTx.filter(x => x.date.startsWith(today.slice(0, 7)));
  const cell = (d, p) => { const v = store.attOf(d, p.id), fut = d > today, fri = new Date(d + 'T12:00').getDay() === 5;
    return `<button class="att ${v === 1 ? 'p' : v === .5 ? 'h' : v === 0 ? 'a' : ''} ${d === today ? 'today' : ''} ${fri ? 'fri' : ''}" data-att="${d}|${p.id}" ${fut ? 'disabled' : ''} aria-label="${esc(p.name)} ${dateT(d)}">${v === 1 ? t('P') : v === .5 ? '½' : v === 0 ? t('A') : '·'}</button>`; };
  return `<section class="kpis">
      <div class="card kpi flat" style="--k:var(--good)"><div class="kpi-top"><span class="kpi-ic">${ic('users')}</span></div><div class="kpi-l">${t('Present today')}</div><div class="kpi-v">${present} / ${list.length}</div><div class="kpi-s">${t('tap the boxes to mark attendance')}</div></div>
      <div class="card kpi flat" style="--k:var(--acc)"><div class="kpi-top"><span class="kpi-ic">${ic('cash')}</span></div><div class="kpi-l">${t('Daily wages earned this week')}</div><div class="kpi-v">${money(list.filter(p => p.pay !== 'monthly').reduce((a, p) => a + calc[p.id].earned, 0))}</div><div class="kpi-s">${t('week starts on Saturday')}</div></div>
      <div class="card kpi flat" style="--k:var(--warn)"><div class="kpi-top"><span class="kpi-ic">${ic('wallet')}</span></div><div class="kpi-l">${t('Advances this month')}</div><div class="kpi-v">${money(monthTx.filter(x => x.type === 'advance').reduce((a, x) => a + x.amount, 0))}</div><div class="kpi-s">${t('taken off their pay')}</div></div>
      <div class="card kpi flat" style="--k:var(--bad)"><div class="kpi-top"><span class="kpi-ic">${ic('receipt')}</span></div><div class="kpi-l">${t('Still to pay')}</div><div class="kpi-v">${money(list.reduce((a, p) => a + Math.max(0, calc[p.id].toPay), 0))}</div><div class="kpi-s">${t('this week (daily) and this month (salary)')}</div></div></section>
    <div class="toolbar"><div class="chips">${[['all', 'All'], ['timber', bizShort('timber')], ['furniture', bizShort('furniture')]].map(([k, l]) => `<button class="chip ${(S.stf || 'all') === k ? 'on' : ''}" data-stf="${k}">${t(l)}</button>`).join('')}</div><span class="sp"></span><button class="btn pri" data-act="staff-new">${ic('plus')}${t('Add staff')}</button></div>
    <section class="card"><div class="tblw"><table class="tbl stafft"><thead><tr><th>${t('Staff')}</th>${days.map(d => `<th class="c ${d === today ? 'today' : ''}">${dayName(new Date(d + 'T12:00').getDay(), true)}<small>${+d.slice(8)}</small></th>`).join('')}<th class="r">${t('Earned')}</th><th class="r hide-s">${t('Advance')}</th><th class="r">${t('To pay')}</th><th><span class="vh">${t('Actions')}</span></th></tr></thead><tbody>
      ${list.map(p => { const k = calc[p.id]; return `<tr><td><div class="who sfopen" data-act="staff-edit" data-id="${p.id}" role="button" tabindex="0">${p.photo && FILES.get(p.photo) ? `<img class="sfav" src="${FILES.get(p.photo).data}" alt="">` : avatar(p.name)}<div><b>${esc(p.name)}</b><small>${esc(t(p.role))} · ${p.pay === 'monthly' ? t('{a}/month', { a: money(p.rate) }) : t('{a}/day', { a: money(p.rate) })}</small></div></div></td>${days.map(d => `<td class="c">${cell(d, p)}</td>`).join('')}
        <td class="r">${money(k.earned)}${p.pay !== 'monthly' ? `<small>${t('{n} days', { n: num(k.days) })}</small>` : `<small>${t('salary')}</small>`}</td><td class="r hide-s">${k.adv ? money(k.adv) : '–'}</td><td class="r amt" style="color:var(--${k.toPay > 0 ? 'ink' : 'muted'})">${money(k.toPay)}</td>
        <td class="r"><div class="inl"><button class="btn sm" data-act="st-adv" data-id="${p.id}">${t('Advance')}</button><button class="btn sm pri" data-act="st-pay" data-id="${p.id}" ${k.toPay > 0 ? '' : 'disabled'}>${t('Pay')}</button></div></td></tr>`; }).join('')}</tbody></table></div>
      <p class="muted sm" style="padding:0 22px 16px">${t('P present, ½ half day, A absent. Daily workers are paid by the week, salaried staff by the month. Advances and wages also go into Expenses.')}</p></section>`;
};
function staffTxModal(id, type) {
  const p = store.s.staff.find(x => x.id === id), k = staffCalc(p);
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t(type === 'advance' ? 'Give advance' : 'Pay wages')}">${mhead(avatar(p.name), t(type === 'advance' ? 'Give advance' : 'Pay wages'), `${esc(p.name)} · ${esc(t(p.role))}`)}
    <div class="mb">${type === 'wage' ? `<dl class="calc"><dt>${t(p.pay === 'monthly' ? 'Salary this month' : 'Earned this week ({n} days)', { n: num(k.days) })}</dt><dd>${money(k.earned)}</dd><dt>${t('Advance already given')}</dt><dd>− ${money(k.adv)}</dd><dt>${t('Already paid')}</dt><dd>− ${money(k.paid)}</dd><dt class="t">${t('To pay now')}</dt><dd class="t">${money(k.toPay)}</dd></dl>` : ''}
      <div class="f2 plain"><label class="fld">${t('Amount')} ৳<input id="sx-a" inputmode="decimal" value="${type === 'wage' ? Math.max(0, k.toPay) : ''}" autofocus></label><label class="fld">${t('Paid by')}<select id="sx-m">${METHODS.map(m => `<option value="${m}">${methT(m)}</option>`).join('')}</select></label></div>
      <label class="fld">${t('Note')}<input id="sx-n" placeholder="${t(type === 'advance' ? 'e.g. For medicine' : 'e.g. Week ending Thursday')}"></label></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="st-save" data-id="${id}" data-type="${type}">${ic('check')}${t('Save')}</button></div></div>`);
}
const SF_SECS = [
  ['Personal details', [['father', "Father's name"], ['fatherPh', "Father's mobile", 'tel'], ['mother', "Mother's name"], ['motherPh', "Mother's mobile", 'tel'], ['spouse', 'Husband / wife name'], ['dob', 'Date of birth', 'date'],
    ['blood', 'Blood group', ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']], ['religion', 'Religion', ['', 'Islam', 'Hindu', 'Buddhist', 'Christian', 'Other']], ['marital', 'Marital status', ['', 'Single', 'Married', 'Widowed', 'Divorced']], ['edu', 'Education']]],
  ['NID and address', [['nid', 'NID number', 'num'], ['birthReg', 'Birth certificate no.', 'num'], ['present', 'Present address', 'wide'], ['village', 'Village / area'], ['po', 'Post office'], ['upazila', 'Upazila / thana'], ['district', 'District']]],
  ['Emergency contact and reference', [['emName', 'Emergency contact name'], ['emRel', 'Relation', ['', 'Father', 'Mother', 'Husband', 'Wife', 'Brother', 'Sister', 'Son', 'Daughter', 'Uncle', 'Other']], ['emPh', 'Emergency mobile', 'tel'],
    ['refName', 'Reference / guarantor'], ['refPh', 'Reference mobile', 'tel'], ['note', 'Notes', 'wide']]],
];
const SF_PH = [['photo', 'Staff photo'], ['nidF', 'NID front'], ['nidB', 'NID back']];
const nidOk = v => !v || [10, 13, 17].includes(v.replace(/\D/g, '').length);
function sfField([k, label, type], p) {
  const v = esc(p[k] || ''), id = 'sf-x-' + k;
  if (Array.isArray(type)) return `<label class="fld">${t(label)}<select id="${id}">${type.map(o => `<option value="${o}" ${(p[k] || '') === o ? 'selected' : ''}>${o ? t(o) : '–'}</option>`).join('')}</select></label>`;
  if (type === 'wide') return `<label class="fld wide">${t(label)}<textarea id="${id}" rows="2">${v}</textarea></label>`;
  return `<label class="fld">${t(label)}<input id="${id}" value="${v}" ${type === 'tel' ? 'inputmode="tel" placeholder="01XXXXXXXXX"' : type === 'num' ? 'inputmode="numeric"' : type === 'date' ? 'type="date"' : ''}></label>`;
}
function staffModal(id) {
  const p = (id && store.s.staff.find(x => x.id === id)) || {}, edit = !!p.id;
  S.sfph = {}; SF_PH.forEach(([k]) => { if (p[k] && FILES.get(p[k])) S.sfph[k] = FILES.get(p[k]).data; });
  const filled = keys => keys.filter(([k]) => p[k]).length;
  overlay(`<div class="modal sfmodal" role="dialog" aria-modal="true" aria-label="${t(edit ? 'Staff details' : 'Add staff')}">${mhead(edit ? avatar(p.name) : `<span class="kpi-ic" style="--k:var(--acc)">${ic('users')}</span>`, t(edit ? 'Staff details' : 'Add staff'), edit ? `${esc(p.name)} · ${esc(t(p.role || 'Staff'))}` : t('Only name and rate are needed. Fill the rest when you can.'))}
    <div class="mb"><div class="sfphotos">${SF_PH.map(([k, l]) => `<label class="sfph ${k === 'photo' ? 'round' : ''}">${S.sfph[k] ? `<img src="${S.sfph[k]}" alt="">` : ic(k === 'photo' ? 'users' : 'image')}<span>${t(l)}</span><input type="file" accept="image/*" data-sfph="${k}" hidden></label>`).join('')}</div>
      <h4 class="sfh">${t('Work')}</h4>
      <div class="f2 plain"><label class="fld">${t('Name')}<input id="sf-n" value="${esc(p.name || '')}" ${edit ? '' : 'autofocus'}></label><label class="fld">${t('Work')}<input id="sf-r" list="sfr" value="${esc(p.role && p.role !== 'Staff' ? p.role : '')}" placeholder="${t('e.g. Carpenter')}"></label>
      <label class="fld">${t('Business')}<select id="sf-b">${[['timber', bizShort('timber')], ['furniture', bizShort('furniture')], ['both', t('Both businesses')]].map(([v, l]) => `<option value="${v}" ${p.biz === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="fld">${t('Paid')}<select id="sf-p"><option value="daily">${t('Daily wage')}</option><option value="monthly" ${p.pay === 'monthly' ? 'selected' : ''}>${t('Monthly salary')}</option></select></label>
      <label class="fld">${t('Rate ৳')}<input id="sf-a" inputmode="decimal" value="${p.rate || ''}"></label><label class="fld">${t('Mobile')}<input id="sf-m" inputmode="tel" placeholder="01XXXXXXXXX" value="${esc(p.phone || '')}"></label>
      ${sfField(['joined', 'Joining date', 'date'], p)}${sfField(['bkash', 'bKash / Nagad number', 'tel'], p)}</div>
      ${SF_SECS.map(([h, fs], i) => `<details class="sfsec" ${edit && filled(fs) ? 'open' : ''}><summary>${t(h)}<small>${t('{n} of {m} filled', { n: num(filled(fs)), m: num(fs.length) })}</small></summary><div class="f2 plain">${fs.map(f => sfField(f, p)).join('')}</div></details>`).join('')}
      <datalist id="sfr">${['Saw mill labour', 'Machine operator', 'Carpenter', 'Polish man', 'Showroom sales', 'Van driver', 'Manager'].map(r => `<option value="${r}">`).join('')}</datalist>
      ${edit ? `<label class="chk" style="margin-top:12px"><input type="checkbox" id="sf-left" ${p.active === false ? 'checked' : ''}> ${t('Has left the job (hide from the attendance list)')}</label>` : ''}
      <p class="berr" id="sf-err" style="padding:0"></p></div>
    <div class="mf"><button class="btn" data-act="close">${t('Cancel')}</button><button class="btn pri" data-act="staff-save" data-id="${p.id || ''}">${ic('check')}${t('Save')}</button></div></div>`);
}
function staffSave(id) {
  const n = $('#sf-n').value.trim(), r = n0($('#sf-a').value);
  if (!n || !r) { $('#sf-err').textContent = t('Enter the name and the rate.'); return; }
  const nid = ($('#sf-x-nid') || {}).value || '';
  if (!nidOk(nid)) { $('#sf-err').textContent = t('NID number should have 10, 13 or 17 digits.'); const d = $('#sf-x-nid').closest('details'); if (d) d.open = true; $('#sf-x-nid').focus(); return; }
  const o = { name: n, role: $('#sf-r').value.trim() || 'Staff', biz: $('#sf-b').value, pay: $('#sf-p').value, rate: r, phone: $('#sf-m').value.trim() };
  ['joined', 'bkash'].concat(...SF_SECS.map(s => s[1].map(f => f[0]))).forEach(k => { const el = $('#sf-x-' + k); if (el) o[k] = el.value.trim(); });
  const old = id && store.s.staff.find(x => x.id === id);
  SF_PH.forEach(([k]) => { const d = S.sfph[k]; if (!d) { o[k] = ''; return; } if (old && old[k] && FILES.get(old[k]) && FILES.get(old[k]).data === d) { o[k] = old[k]; return; } const fid = 'sf' + k + Date.now().toString(36); FILES.put({ id: fid, data: d, caption: n + ' · ' + t(SF_PH.find(x => x[0] === k)[1]) }); o[k] = fid; });
  if (old) { if ($('#sf-left')) o.active = !$('#sf-left').checked; store.updateStaff(id, o); } else store.addStaff(o);
  closeOv(); render(); toast(t(old ? '{x} saved' : '{x} added', { x: n }));
}
document.addEventListener('change', async e => {
  const k = e.target.dataset && e.target.dataset.sfph; if (!k || !e.target.files[0]) return;
  const data = await readImage(e.target.files[0], 1200); if (!data) return; S.sfph[k] = data;
  const lab = e.target.closest('.sfph'); const old = lab.querySelector('img,svg'); const im = document.createElement('img'); im.src = data; im.alt = ''; old.replaceWith(im);
});
