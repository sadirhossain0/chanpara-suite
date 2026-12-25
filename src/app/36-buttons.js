/* ================= buttons ================= */
document.addEventListener('click', async e => {
  const el = e.target;
  const sl = el.closest('[data-sl]'); if (sl && S.sum) { S.sum.lang = PREFS.sumLang = sl.dataset.sl; savePrefs(); $$('[data-sl]').forEach(b => b.classList.toggle('on', b === sl)); $('#summsg').value = daySummaryText(dayFacts(S.sum.date, S.sum.scope), S.sum.lang); return; }
  for (const [attr, key] of [['xp', 'p'], ['xb', 'scope'], ['xl', 'lang']]) { const b = el.closest(`[data-${attr}]`); if (b && S.xl) { S.xl[key] = b.dataset[attr]; if (key === 'p' && b.dataset[attr] === 'custom' && !S.xl.from) { S.xl.from = isoDay().slice(0, 7) + '-01'; S.xl.to = isoDay(); } exportModal(); return; } }
  const a = el.closest('[data-act]'); if (!a) return;
  switch (a.dataset.act) {
    case 'sum-open': summaryModal(S.closeCalc ? S.closeCalc.date : isoDay(), S.closeCalc ? S.closeCalc.scope : 'both'); break;
    case 'sum-wa': { const ph = $('#sumto').value.trim(); PREFS.sumTo = ph; savePrefs(); openLink(ph ? waLink(ph, $('#summsg').value) : 'https://wa.me/?text=' + encodeURIComponent($('#summsg').value)); $('#sumstat').textContent = t('WhatsApp opened. Tap send there.'); break; }
    case 'sum-sms': { const ph = $('#sumto').value.trim(); PREFS.sumTo = ph; savePrefs(); openLink(`sms:${String(fromBn(ph)).replace(/[^\d+]/g, '')}?body=${encodeURIComponent(daySms(dayFacts(S.sum.date, S.sum.scope), S.sum.lang))}`); break; }
    case 'sum-copy': { try { await navigator.clipboard.writeText($('#summsg').value); $('#sumstat').textContent = t('Copied. Paste it in any chat.'); } catch (er) { $('#summsg').select(); $('#sumstat').textContent = t('Select all and copy.'); } break; }
    case 'sum-ask-toggle': PREFS.sumAsk = !PREFS.sumAsk; savePrefs(); a.classList.toggle('on', PREFS.sumAsk); a.setAttribute('aria-checked', PREFS.sumAsk); break;
    case 'xl-open': exportModal(); break;
    case 'xl-go': case 'xl-share': {
      const st = $('#xstat'); st.textContent = t('Making the Excel file…'); a.disabled = true;
      try {
        const r = await excelFile();
        if (a.dataset.act === 'xl-share' && navigator.canShare && navigator.canShare({ files: [r.file] })) { try { await navigator.share({ files: [r.file], title: r.file.name }); st.textContent = t('Sent.'); } catch (er) { st.textContent = er.name === 'AbortError' ? '' : er.message; } }
        else { saveFile(r.file); st.textContent = t('Saved {f}: {n} sheets, {r} rows.', { f: r.file.name, n: r.n, r: r.rows }); }
      } catch (er) { st.textContent = er.message; }
      a.disabled = false; break;
    }
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.id === 'sumask') { PREFS.sumAsk = el.checked; savePrefs(); }
  if (el.id === 'sumto2') { PREFS.sumTo = el.value.trim(); savePrefs(); }
  if ((el.id === 'xfrom' || el.id === 'xto') && S.xl) { S.xl[el.id === 'xfrom' ? 'from' : 'to'] = el.value; }
});
