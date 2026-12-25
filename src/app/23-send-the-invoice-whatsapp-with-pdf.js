/* ================= send the invoice: WhatsApp with PDF, SMS, download ================= */
let PDFLIBS = null;
function loadPdfLibs() {
  if (!PDFLIBS) PDFLIBS = new Promise((res, rej) => { try { ['lib-h2c', 'lib-jspdf'].forEach(id => { const src = document.getElementById(id); if (!src || document.querySelector(`script[data-lib="${id}"]`)) return; const s = document.createElement('script'); s.dataset.lib = id; s.textContent = src.textContent; document.head.appendChild(s); }); window.html2canvas && window.jspdf ? res() : rej(new Error('PDF tools missing')); } catch (e) { rej(e); } });
  return PDFLIBS;
}
async function pdfBlob(inv) { return pdfFromHtml(invoiceDoc(inv)); }
async function pdfFromHtml(html) {
  await loadPdfLibs();
  const host = document.createElement('div'); host.className = 'pdfhost'; host.innerHTML = html; document.body.appendChild(host);
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    host.querySelectorAll('svg').forEach(s => { const r = s.getBoundingClientRect(); s.setAttribute('width', r.width); s.setAttribute('height', r.height); });
    host.querySelectorAll('svg *').forEach(n => { if (n.tagName === 'g' || n.tagName === 'defs') return; const cs = getComputedStyle(n); n.setAttribute('fill', cs.fill); n.setAttribute('stroke', cs.stroke); });
    const canvas = await html2canvas(host.firstElementChild, { scale: 2, backgroundColor: '#ffffff', logging: false });
    const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), W = 210, H = 297, ih = canvas.height * W / canvas.width, img = canvas.toDataURL('image/jpeg', .9);
    if (ih <= H + .5) pdf.addImage(img, 'JPEG', 0, 0, W, ih); else { for (let y = 0; y < ih; y += H) { if (y) pdf.addPage(); pdf.addImage(img, 'JPEG', 0, -y, W, ih); } }
    addPdfLinks(pdf, host.firstElementChild, W, H);
    return pdf.output('blob');
  } finally { host.remove(); }
}
const waNumber = p => { const d = String(fromBn(p || '')).replace(/\D/g, ''); return /^01\d{9}$/.test(d) ? '88' + d : /^8801\d{9}$/.test(d) ? d : d; };
const waLink = (p, msg) => `https://wa.me/${waNumber(p)}?text=${encodeURIComponent(msg)}`;
function openLink(href) { const a = document.createElement('a'); a.href = href; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }
function saveFile(file) { const url = URL.createObjectURL(file), a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); }
function msgFor(inv) {
  const tt = totals(inv), b = BIZ[inv.biz], c = inv.customer, bn = inv.lang !== 'en';
  if (inv.kind === 'quote') return bn ? `${isWalkIn(c.name) ? '' : 'প্রিয় ' + (c.nameBn || toBangla(c.name)) + ',\n'}${b.bn} থেকে আপনার কোটেশন নং ${toBn(inv.no)}।\nসর্বমোট ${toBn(money(tt.total))}। দর ${fmtDate(inv.valid, 'bn')} পর্যন্ত প্রযোজ্য।\nধন্যবাদ। মোবাঃ ${toBn(OWNER.mobile)}`
    : `${isWalkIn(c.name) ? '' : 'Dear ' + (hasBangla(c.name) ? toEnglish(c.name) : c.name) + ',\n'}Your quotation ${inv.no} from ${b.en}.\nTotal ${money(tt.total)}, valid until ${fmtDate(inv.valid)}.\nThank you. Mobile ${OWNER.mobile}`;
  if (bn) { const nm = isWalkIn(c.name) ? '' : (c.nameBn || toBangla(c.name)); return `${nm ? 'প্রিয় ' + nm + ',\n' : ''}${b.bn} থেকে আপনার মেমো নং ${toBn(inv.no)}।\nসর্বমোট ${toBn(money(tt.total))}, জমা ${toBn(money(tt.paid))}${tt.due ? ', বাকি ' + toBn(money(tt.due)) : ''}।\nধন্যবাদ। মোবাঃ ${toBn(OWNER.mobile)}`; }
  const nm = isWalkIn(c.name) ? '' : (hasBangla(c.name) ? toEnglish(c.name) : c.name);
  return `${nm ? 'Dear ' + nm + ',\n' : ''}Your invoice ${inv.no} from ${b.en}.\nTotal ${money(tt.total)}, paid ${money(tt.paid)}${tt.due ? ', due ' + money(tt.due) : ''}.\nThank you. Mobile ${OWNER.mobile}`;
}
function sendModal(invId, after) {
  const inv = findDoc(invId); if (!inv) return;
  const tt = totals(inv), canShare = (() => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([''], 'x.pdf', { type: 'application/pdf' })] })); } catch (e) { return false; } })();
  S.sendId = invId;
  overlay(`<div class="modal" role="dialog" aria-modal="true" aria-label="${t('Send invoice')}">${mhead(`<span class="kpi-ic" style="--k:#1F9D55">${ic('wa')}</span>`, t(after ? 'Invoice saved. Send it to the customer?' : 'Send invoice to the customer'), `${inv.no} · ${money(tt.total)}${tt.due ? ' · ' + t('{a} due', { a: money(tt.due) }) : ''}`)}
    <div class="mb"><label class="fld">${t('Customer mobile')}<input id="sph" inputmode="tel" value="${esc(inv.customer.phone || '')}" placeholder="01XXX-XXXXXX"></label>
      <label class="fld msgbox">${t('Message')}<textarea id="smsg" rows="4">${esc(msgFor(inv))}</textarea></label>
      <div class="sendb"><button class="btn wa" data-act="send-wa">${ic('wa')}<span><b>${t('WhatsApp')}</b><small>${t('with the PDF invoice')}</small></span></button>
        <button class="btn" data-act="send-sms">${ic('sms')}<span><b>${t('SMS')}</b><small>${t('text summary only')}</small></span></button>
        <button class="btn" data-act="send-pdf">${ic('download')}<span><b>${t('Download PDF')}</b><small>${t('to send any other way')}</small></span></button>
        ${canShare ? `<button class="btn" data-act="send-share">${ic('share')}<span><b>${t('Share…')}</b><small>${t('Messenger, Imo, email…')}</small></span></button>` : ''}</div>
      <p class="muted sm" id="sendstat">${t('On a phone the PDF goes straight into WhatsApp. On a computer it downloads first, WhatsApp opens, and you attach it there.')}</p></div>
    <div class="mf" style="justify-content:space-between"><label class="chk"><input type="checkbox" id="askchk" ${S.askSend ? 'checked' : ''}> ${t('Ask after every invoice')}</label><button class="btn" data-act="close">${t('Not now')}</button></div></div>`, '', '#ov2');
}
async function doSend(kind) {
  const inv = findDoc(S.sendId); if (!inv) return;
  const phone = $('#sph').value, msg = $('#smsg').value, stat = $('#sendstat');
  if (kind === 'sms') { openLink(`sms:${String(fromBn(phone)).replace(/[^\d+]/g, '')}?body=${encodeURIComponent(msg)}`); logSent(inv, 'SMS'); return; }
  stat.textContent = t('Making the PDF…'); $$('.sendb .btn').forEach(b => b.disabled = true);
  let file = null;
  try { file = new File([await pdfBlob(inv)], inv.no + '.pdf', { type: 'application/pdf' }); } catch (e) { stat.textContent = t('Couldn\'t make the PDF here. You can still send the text.'); }
  $$('.sendb .btn').forEach(b => b.disabled = false);
  if (kind === 'pdf') { if (file) { saveFile(file); stat.textContent = t('PDF saved: {f}', { f: file.name }); } return; }
  if (file && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: msg }); logSent(inv, kind === 'wa' ? 'WhatsApp' : 'Share'); stat.textContent = t('Sent.'); return; } catch (e) { if (e.name === 'AbortError') { stat.textContent = ''; return; } } }
  if (kind === 'share') { if (file) saveFile(file); return; }
  if (file) saveFile(file);
  openLink(waLink(phone, msg)); logSent(inv, 'WhatsApp');
  stat.textContent = file ? t('PDF saved. Attach it in the WhatsApp chat that opened.') : t('WhatsApp opened with the message.');
}
function logSent(inv, via) { inv.sent = [...(inv.sent || []), { date: isoDay(), time: nowTime(), via }]; store.save(); }
const waBn = (phone, msg) => openLink(waLink(phone, msg));
