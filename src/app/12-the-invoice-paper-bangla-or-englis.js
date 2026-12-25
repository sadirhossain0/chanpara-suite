/* ================= the invoice paper (Bangla or English, prints well in black and white) ================= */
const DT = {
  title: ['ক্যাশ মেমো', 'INVOICE'], billed: ['ক্রেতা', 'Billed to'], no: ['মেমো নং', 'No.'], date: ['তারিখ', 'Date'], time: ['সময়', 'Time'], pay: ['পরিশোধ', 'Payment'],
  sl: ['ক্রমিক', 'No.'], desc: ['মালের বিবরণ', 'Description'], qty: ['পরিমাণ', 'Qty'], rate: ['দর (৳)', 'Rate (৳)'], amt: ['টাকা', 'Amount (৳)'],
  words: ['কথায়', 'Amount in words'], sub: ['মোট', 'Subtotal'], disc: ['ছাড়', 'Discount'], carry_timber: ['লেবার / লোডিং', 'Labour / loading'], carry_furniture: ['ফিটিং', 'Fitting'],
  deliv: ['ডেলিভারি চার্জ', 'Delivery charge'], total: ['সর্বমোট', 'Total'], paid: ['জমা', 'Paid'], due: ['বাকি', 'Balance due'], buyer: ['ক্রেতার স্বাক্ষর', "Customer's signature"], seller: ['বিক্রেতার স্বাক্ষর', 'Authorised signature'],
  policy: ['বিক্রিত মাল ফেরত নেওয়া হয় না। আমাদের সাথে কেনাকাটার জন্য ধন্যবাদ।', 'Goods once sold are not taken back. Thank you for your business.'],
  prop: ['প্রোঃ', 'Prop.'], mob: ['মোবাঃ', 'Mobile'], office: ['অফিস', 'Office'], walkin: ['নগদ ক্রেতা', 'Walk-in customer'], draft: ['খসড়া', 'draft'], nopay: ['এখনো কিছু জমা হয়নি', 'Nothing paid yet'],
  note: ['বিশেষ নির্দেশনা', 'Note / special instructions'], design: ['ক্রেতার দেওয়া ডিজাইন', "Customer's design"], delivery: ['ডেলিভারি', 'Delivery'],
  morning: ['সকাল', 'morning'], afternoon: ['বিকাল', 'afternoon'], evening: ['সন্ধ্যা', 'evening']
};
function invoiceDoc(inv, draft, dlv) {
  const lang = inv.lang === 'en' ? 'en' : 'bn', k = lang === 'bn' ? 0 : 1, T = key => DT[key][k], Q = inv.kind === 'quote';
  const N = x => lang === 'bn' ? toBn(num(x)) : num(x), M = x => lang === 'bn' ? toBn(money(x)) : money(x), D = x => lang === 'bn' ? toBn(x) : String(x);
  const loc = x => lang === 'bn' ? toBangla(x) : toEnglish(x);
  const b = BIZ[inv.biz], tt = inv.cancelled ? { ...totals({ ...inv, cancelled: null }), status: 'cancelled' } : totals(inv), c = inv.customer || {}; // a cancelled invoice still shows what it was
  const cname = isWalkIn(c.name) ? T('walkin') : lang === 'bn' ? (c.nameBn || toBangla(c.name)) : (hasBangla(c.name) ? toEnglish(c.name) : c.name);
  const caddr = !c.addr ? '' : lang === 'bn' ? (c.addrBn || toBangla(c.addr)) : (hasBangla(c.addr) ? toEnglish(c.addr) : c.addr);
  const unit = u => UNIT[u] ? UNIT[u][lang] : (u || '');
  const lnote = l => !l.note ? '' : lang === 'bn' ? (l.noteBn || loc(l.note)) : (hasBangla(l.note) ? toEnglish(l.note) : l.note);
  const rows = inv.lines.length ? inv.lines.map((l, i) => `<tr><td class="n">${D(i + 1)}</td><td>${linePhoto(l)}<b>${esc(lang === 'bn' ? l.bn : l.en)}</b>${l.note ? `<small>${esc(lnote(l))}</small>` : ''}</td><td class="r">${N(l.qty)} ${unit(l.unit)}</td><td class="r">${N(l.rate)}</td><td class="r"><b>${N(lineAmt(l))}</b></td></tr>`).join('')
    : `<tr class="ph"><td class="n">${D(1)}</td><td>${lang === 'bn' ? 'যোগ করা মাল এখানে দেখা যাবে' : 'Items you add appear here'}</td><td></td><td></td><td></td></tr>`;
  const pays = inv.payments.filter(p => p.amount);
  const payHtml = pays.length ? pays.map(p => `<div><span>${p.amount < 0 ? (lang === 'bn' ? 'ফেরত ' : 'Refund ') : ''}${lang === 'bn' ? (METHOD_BN[p.method] || p.method) : p.method}</span><b>${p.amount < 0 ? '−' + M(-p.amount) : M(p.amount)}</b></div>`).join('') : `<div><span>${T('nopay')}</span></div>`;
  const dv = dlv || (inv.id && store.deliveryFor(inv.id));
  const note = inv.note ? (lang === 'bn' ? (inv.noteBn || loc(inv.note)) : (hasBangla(inv.note) ? toEnglish(inv.note) : inv.note)) : '';
  const designs = inv.designPrint !== false ? (inv.designs || []).filter(id => FILES.get(id)) : [];
  return `<article class="doc ${inv.biz} ${lang}${inv.cancelled ? ' void' : ''}" lang="${lang}">
    <div class="d-wm" aria-hidden="true">${ART.mark(inv.biz)}</div>${inv.cancelled ? `<div class="d-void" aria-label="${lang === 'bn' ? 'বাতিল' : 'Cancelled'}"><b>${lang === 'bn' ? 'বাতিল' : 'CANCELLED'}</b><small>${fmtDate(inv.cancelled.date, lang)}${inv.cancelled.reason ? ' · ' + esc(inv.cancelled.reason) : ''}</small></div>` : ''}
    <header class="d-head"><div class="d-pic" aria-hidden="true">${bizPic(inv.biz)}</div>
      <div><div class="d-name">${lang === 'bn' ? b.bn : b.en}</div><div class="d-alt">${lang === 'bn' ? b.en : b.bn}</div><p class="d-tag">${lang === 'bn' ? b.tagBn : b.tagEn}</p>
        <div class="d-contact">${T('prop')} ${lang === 'bn' ? OWNER.bn : OWNER.en} · ${T('mob')} ${D(OWNER.mobile)} · ${T('office')} ${D(OWNER.office)}<br>${lang === 'bn' ? OWNER.addrBn : OWNER.addrEn}</div></div>
      <div class="d-kind"><b>${Q ? (lang === 'bn' ? 'কোটেশন' : 'QUOTATION') : T('title')}</b><span>${T('no')} ${D(inv.no)}${draft ? ' · ' + T('draft') : ''}</span></div></header>
    <div class="d-rule"></div>
    <section class="d-meta">
      <div><label>${T('billed')}</label><b>${esc(cname)}</b>${c.phone ? `<span>${esc(D(c.phone))}</span>` : ''}${caddr ? `<span>${esc(caddr)}</span>` : ''}
        ${dv ? `<span class="d-dv">${T('delivery')}: ${fmtDate(dv.date, lang)}, ${T(dv.slot || 'afternoon')}${dv.address && dv.address !== c.addr ? ' · ' + esc(lang === 'bn' ? toBangla(dv.address) : toEnglish(dv.address)) : ''}</span>` : ''}</div>
      <div><dl><dt>${T('date')}</dt><dd>${fmtDate(inv.date, lang)}</dd><dt>${T('time')}</dt><dd>${inv.time === '' ? '–' : D(inv.time || nowTime())}</dd></dl></div>
      ${Q ? `<div><label>${lang === 'bn' ? 'দর প্রযোজ্য' : 'Valid until'}</label><b>${fmtDate(inv.valid, lang)}</b>${inv.advancePct ? `<span>${lang === 'bn' ? 'কাজ শুরুর অগ্রিম' : 'Advance to start'}: ${M(Math.round(tt.total * inv.advancePct / 100 / 100) * 100)} (${D(inv.advancePct)}%)</span>` : ''}</div>`
        : `<div><label>${T('pay')}</label><div class="d-pay">${payHtml}</div>${tt.total || inv.cancelled ? `<span class="d-st ${tt.status}">${STATUS[tt.status][lang]}</span>` : ''}</div>`}
    </section>
    <table class="d-t"><thead><tr><th>${T('sl')}</th><th>${T('desc')}</th><th class="r">${T('qty')}</th><th class="r">${T('rate')}</th><th class="r">${T('amt')}</th></tr></thead><tbody>${rows}</tbody></table>
    ${designs.length ? `<section class="d-designs"><label>${T('design')}</label><div>${designs.map(id => designThumb(id, 'dz big')).join('')}</div></section>` : ''}
    <section class="d-bottom">
      <div class="d-words"><label>${T('words')}</label><p>${lang === 'bn' ? wordsBn(tt.total) : wordsEn(tt.total)}</p>${note ? `<div class="note"><label>${T('note')}</label>${esc(note)}</div>` : ''}</div>
      <dl class="d-sum"><dt>${T('sub')}</dt><dd>${N(tt.sub)}</dd>${inv.discount ? `<dt>${T('disc')}</dt><dd>− ${N(inv.discount)}</dd>` : ''}${inv.carrying ? `<dt>${T('carry_' + inv.biz)}</dt><dd>${N(inv.carrying)}</dd>` : ''}${inv.delivery ? `<dt>${T('deliv')}</dt><dd>${N(inv.delivery)}</dd>` : ''}
        <dt class="t">${T('total')}</dt><dd class="t">${M(tt.total)}</dd>${Q ? '' : `<dt>${T('paid')}</dt><dd>${M(tt.paid)}</dd><dt class="due">${T('due')}</dt><dd class="due">${M(tt.due)}</dd>`}</dl>
    </section>
    <section class="d-sign"><div><div class="ln"></div><small>${T('buyer')}</small></div><div><div class="ln"></div><small>${T('seller')}</small></div></section>
    ${docLinks(inv.biz, lang)}
    <p class="d-pol">${Q ? (lang === 'bn' ? 'এই দর উল্লেখিত তারিখ পর্যন্ত প্রযোজ্য। ধন্যবাদ।' : 'Prices are valid until the date above. Thank you.') : T('policy')}</p>
    <div class="d-fr" aria-hidden="true">${ART.frieze(inv.biz)}</div>
  </article>`;
}
