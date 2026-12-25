/* ================= catalogue: WhatsApp price list or photo catalogue PDF ================= */
const catItems = () => store.items(S.biz).filter(i => !i.service && (S.csel ? S.csel.includes(i.id) : i.stock > 0 || i.biz === 'furniture'));
function priceList() {
  const bn = S.clang !== 'en', b = BIZ[S.biz], d = isoDay();
  const lines = catItems().map(it => `• ${bn ? it.bn : it.en} — ${bn ? toBn(money(it.rate)) : money(it.rate)}/${UNIT[it.unit][bn ? 'bn' : 'en']}${S.cstock ? (it.stock > 0 ? '' : bn ? ' (অর্ডারে)' : ' (to order)') : ''}`).join('\n');
  return bn ? `*${b.bn}*\n${S.biz === 'timber' ? 'আজকের কাঠের দর' : 'দরজা ও ফার্নিচারের দাম'} (${fmtDate(d, 'bn')})\n\n${lines}\n\nঅর্ডার ও খোঁজখবরের জন্য কল করুন: ${toBn(OWNER.mobile)}, ${toBn(OWNER.office)}\nঠিকানা: ${OWNER.addrBn}`
    : `*${b.en}*\n${S.biz === 'timber' ? "Today's timber rates" : 'Doors & furniture prices'} (${fmtDate(d)})\n\n${lines}\n\nCall to order: ${OWNER.mobile}, ${OWNER.office}\nAddress: ${OWNER.addrEn}`;
}
function catalogueDoc() {
  const bn = S.clang !== 'en', b = BIZ[S.biz], items = catItems();
  return `<article class="catdoc ${S.biz}"><header><div class="d-pic">${bizPic(S.biz)}</div><div><div class="d-name">${bn ? b.bn : b.en}</div><div class="d-alt">${bn ? b.en : b.bn}</div><p class="d-tag">${bn ? b.tagBn : b.tagEn}</p></div>
      <div class="cd-t"><b>${bn ? 'মূল্য তালিকা' : 'Price list'}</b><span>${fmtDate(isoDay(), bn ? 'bn' : 'en')}</span></div></header>
    <div class="cd-grid">${items.map(it => `<div class="cd-i">${thumb(it, 'cd-p')}<b>${esc(bn ? it.bn : it.en)}</b><span class="cd-pr">${bn ? toBn(money(it.rate)) : money(it.rate)} <small>/ ${UNIT[it.unit][bn ? 'bn' : 'en']}</small></span>${S.cstock ? `<small class="cd-s">${it.stock > 0 ? (bn ? 'মজুদ আছে' : 'In stock') : (bn ? 'অর্ডারে বানানো হয়' : 'Made to order')}</small>` : ''}</div>`).join('')}</div>
    <footer><b>${bn ? 'অর্ডার করতে কল করুন' : 'Call to order'}: ${bn ? toBn(OWNER.mobile) : OWNER.mobile} · ${bn ? toBn(OWNER.office) : OWNER.office}</b><span>${bn ? OWNER.addrBn : OWNER.addrEn}</span><small>${bn ? 'দাম পরিবর্তন হতে পারে।' : 'Prices may change.'}</small></footer></article>`;
}
PAGES.catalogue = function () {
  const items = store.items(S.biz).filter(i => !i.service), sel = catItems().map(i => i.id);
  S.clang = S.clang || 'bn'; S.cmode = S.cmode || 'text'; if (S.cstock === undefined) S.cstock = true;
  return `<div class="toolbar"><div class="chips"><button class="chip ${S.cmode === 'text' ? 'on' : ''}" data-cmode="text">${ic('sms')}${t('Price list message')}</button><button class="chip ${S.cmode === 'pdf' ? 'on' : ''}" data-cmode="pdf">${ic('image')}${t('Photo catalogue (PDF)')}</button></div><span class="sp"></span>
      <div class="seg2"><button data-clang="bn" class="${S.clang === 'bn' ? 'on' : ''}">বাংলা</button><button data-clang="en" class="${S.clang === 'en' ? 'on' : ''}">English</button></div><label class="chk"><input type="checkbox" id="cstock" ${S.cstock ? 'checked' : ''}> ${t('Show stock')}</label></div>
    <section class="catw"><div class="card"><div class="sec-h"><div><h2 class="h3">${t('Choose items')}</h2><p>${t('{n} chosen', { n: sel.length })}</p></div><div class="cact"><button class="btn sm" data-act="cat-all">${t('All')}</button><button class="btn sm" data-act="cat-none">${t('None')}</button></div></div>
      <div class="catpick">${items.map(it => `<label class="cpk ${sel.includes(it.id) ? 'on' : ''}"><input type="checkbox" data-cpk="${it.id}" ${sel.includes(it.id) ? 'checked' : ''}>${thumb(it, 'th sm')}<span><b>${esc(iName(it))}</b><small>${money(it.rate)} / ${unitT(it.unit)}</small></span></label>`).join('')}</div></div>
      <div class="card catprev"><div class="sec-h"><div><h2 class="h3">${t(S.cmode === 'text' ? 'Message to send' : 'Catalogue preview')}</h2><p>${t(S.cmode === 'text' ? 'Send it to a customer or post it in your WhatsApp group' : 'A one-page PDF with pictures and prices')}</p></div></div>
        ${S.cmode === 'text' ? `<div class="mb"><textarea id="cattext" rows="14" aria-label="${t('Price list')}">${esc(priceList())}</textarea><div class="cact"><button class="btn wa" data-act="cat-wa">${ic('wa')}${t('Send on WhatsApp')}</button><button class="btn" data-act="cat-copy">${ic('file')}${t('Copy')}</button></div></div>`
        : `<div class="mb"><div class="catscale">${catalogueDoc()}</div><div class="cact"><button class="btn wa" data-act="cat-pdf-wa">${ic('wa')}${t('Send on WhatsApp')}</button><button class="btn" data-act="cat-pdf">${ic('download')}${t('Download PDF')}</button></div><p class="muted sm" id="catstat"></p></div>`}</div></section>`;
};
async function catalogueSend(kind) {
  const stat = $('#catstat'); if (stat) stat.textContent = t('Making the PDF…');
  try {
    const file = new File([await pdfFromHtml(catalogueDoc())], (S.biz === 'timber' ? 'Chanpara-timber-prices' : 'Chanpara-furniture-catalogue') + '.pdf', { type: 'application/pdf' });
    if (kind === 'wa' && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], text: priceList().split('\n')[0] }); if (stat) stat.textContent = t('Sent.'); return; } catch (e) { if (e.name === 'AbortError') { if (stat) stat.textContent = ''; return; } } }
    saveFile(file); if (kind === 'wa') openLink('https://wa.me/?text=' + encodeURIComponent(S.clang === 'en' ? 'Our latest price list is attached.' : 'আমাদের নতুন মূল্য তালিকা সংযুক্ত করা হলো।'));
    if (stat) stat.textContent = kind === 'wa' ? t('PDF saved. Attach it in the WhatsApp chat that opened.') : t('PDF saved: {f}', { f: file.name });
  } catch (e) { if (stat) stat.textContent = t('Couldn\'t make the PDF here. You can still send the text.'); }
}
