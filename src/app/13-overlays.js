/* ================= overlays ================= */
function overlay(html, cls = '', id = '#ov') { const o = $(id); o.className = 'ov ' + cls + (id === '#ov2' ? ' ov2' : ''); o.innerHTML = html; o.hidden = false; document.body.classList.add('noscroll'); const f = $('[autofocus]', o); if (f) setTimeout(() => f.focus(), 30); }
function closeOv(id = '#ov') { const o = $(id); o.hidden = true; o.innerHTML = ''; if ($('#ov').hidden && $('#ov2').hidden) document.body.classList.remove('noscroll'); if (id === '#ov') S.sheet = null; }
const closeTop = () => closeOv(!$('#ov2').hidden ? '#ov2' : '#ov');
const mhead = (thumbHtml, title, sub) => `<div class="mh">${thumbHtml}<div><h3>${title}</h3>${sub ? `<small>${sub}</small>` : ''}</div><button class="ibtn" data-act="close" aria-label="${t('Close')}">${ic('x')}</button></div>`;
