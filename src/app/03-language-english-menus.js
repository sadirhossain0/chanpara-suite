/* ================= language (English / বাংলা menus) ================= */
const t = (s, v) => { let r = S.ui === 'bn' && UIBN[s] !== undefined ? UIBN[s] : s; if (v) for (const k in v) r = r.split('{' + k + '}').join(v[k]); return r; };
const iName = it => S.ui === 'bn' ? it.bn : it.en;
const iSub = it => S.ui === 'bn' ? it.en : it.bn;
const lName = l => S.ui === 'bn' ? l.bn : l.en;
const unitT = u => UNIT[u] ? UNIT[u][S.ui] : (u || '');
const methT = m => S.ui === 'bn' ? (METHOD_BN[m] || m) : m;
const dateT = iso => fmtDate(iso, S.ui);
const dayName = (dow, short) => { const n = (S.ui === 'bn' ? WDAY_BN : WDAY_EN)[dow]; return short ? (S.ui === 'bn' ? n.replace('বার', '') : n.slice(0, 3)) : n; };
const bizShort = b => S.ui === 'bn' ? BIZ[b].shortBn : BIZ[b].shortEn;
const cName = c => S.ui === 'bn' && c && hasLatin(c.name) ? (c.nameBn || toBangla(c.name)) : (c ? c.name : '');
// In Bangla mode every digit shown on screen becomes a Bangla digit (the invoice paper decides for itself)
const SKIP_DIGITS = '.doc,.jobsheet,script,style,textarea,.ltr';
function bnText(n) { if (/[0-9]/.test(n.nodeValue) && n.parentElement && !n.parentElement.closest(SKIP_DIGITS)) n.nodeValue = toBn(n.nodeValue); }
function digitsPass(root) { if (S.ui !== 'bn') return; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(bnText); }
let digObs = null;
function setupDigits() {
  if (digObs) { digObs.disconnect(); digObs = null; }
  if (S.ui !== 'bn') return;
  digitsPass(document.body);
  digObs = new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') bnText(m.target); else m.addedNodes.forEach(n => n.nodeType === 3 ? bnText(n) : n.nodeType === 1 && digitsPass(n)); }));
  digObs.observe(document.body, { childList: true, subtree: true, characterData: true });
}
