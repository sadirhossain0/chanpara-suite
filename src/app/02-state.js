/* ================= state ================= */
const store = makeStore('chanpara-suite', 'en');
const S = { biz: 'timber', view: 'home', theme: 'dark', ui: 'en', askSend: true, istat: 'all', iq: '', cat: 'All', ps: '', sf: 'all', cf: 'all', billOpen: false, sheet: null, photoBiz: null, openId: null,
  rr: 30, rscope: 'biz', er: 'month', ef: 'all', jf: 'active', dv: 'today', df: 'all', cdate: null, cscope: 'both', designTarget: null };
let PHOTOS = {};
try { const v = JSON.parse(localStorage.getItem('chanpara-suite-ui') || '{}'); if (BIZ[v.biz]) S.biz = v.biz; if (v.theme) S.theme = v.theme; if (v.ui) S.ui = v.ui; if (v.askSend === false) S.askSend = false; } catch (e) {}
try { PHOTOS = JSON.parse(localStorage.getItem('chanpara-suite-photos') || '{}') || {}; } catch (e) { PHOTOS = {}; }
/* owner preferences that every device shares: where the day summary goes */
const PREFS_KEY = 'chanpara-prefs';
let PREFS = { sumTo: OWNER.mobile, sumAsk: true, sumLang: 'bn' };
try { PREFS = { ...PREFS, ...(JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {}) }; } catch (e) {}
const pinHash = p => { let h = 7; for (const ch of 'chanpara:' + p) h = (h * 131 + ch.charCodeAt(0)) >>> 0; return h.toString(36); };
try { const old = localStorage.getItem('chanpara-owner-pin'); if (old && !PREFS.pin) { PREFS.pin = old; localStorage.setItem(PREFS_KEY, JSON.stringify(PREFS)); } } catch (e) {}
function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify(PREFS)); } catch (e) {} store.save(); }
const saveUi = () => { try { localStorage.setItem('chanpara-suite-ui', JSON.stringify({ biz: S.biz, theme: S.theme, ui: S.ui, askSend: S.askSend })); } catch (e) {} };
const n0 = v => +fromBn(String(v ?? '').replace(/,/g, '')) || 0;
const newCart = () => ({ lines: [], name: '', phone: '', addr: '', nameBn: '', addrBn: '', noteBn: '', bnN: false, bnA: false, bnT: false, discount: '', carrying: '', pays: [{ m: 'Cash', a: '', auto: true }], note: '', lang: 'bn',
  deliv: false, dcharge: '', ddate: '', dslot: 'afternoon', ddriver: '', daddr: '', designs: [], designPrint: true, workshop: false, wdue: '', wcarp: '', wtitle: '', jobId: null });
const carts = { timber: newCart(), furniture: newCart() };
// while an old invoice is being changed, what it already took from stock counts as available again
const availFor = (it, c = carts[S.biz]) => it.service ? Infinity : r2(it.stock + (c && c.edit && !c.edit.mto ? (c.edit.old[it.id] || 0) : 0));
const ITEM_KIND = { f1: 'door', f2: 'door', f3: 'chowkath', f4: 'chowkath', f5: 'khat', f6: 'almirah', f7: 'dressing', f8: 'dining', f9: 'sofa', f10: 'showcase' };
const kindOf = it => it.kind || ITEM_KIND[it.id] || (it.cat === 'Doors' ? 'door' : it.cat === 'Chowkath' ? 'chowkath' : 'almirah');
const METH = { Cash: { ic: 'cash', c: '#2C8452' }, bKash: { ic: 'phone', c: '#D6206E' }, Nagad: { ic: 'phone', c: '#E4682A' }, Bank: { ic: 'bank', c: '#2F4A9E' }, Cheque: { ic: 'cheque', c: '#6B6F80' } };
const HUES = ['#2F4A9E', '#B0681F', '#2C8452', '#7A4FB8', '#C2413A', '#1A8C93'];
const avatar = name => { const w = String(name).trim().split(/\s+/); const ini = ((w[0] || '?')[0] + (w[1] ? w[1][0] : '')).toUpperCase(); let h = 0; for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return `<span class="av" style="--h:${HUES[h % HUES.length]}">${esc(ini)}</span>`; };
const isWalkIn = n => !n || /^(walk-in customer|নগদ ক্রেতা)$/i.test(String(n).trim());
const plus = (iso, d) => { const x = new Date(iso + 'T12:00'); x.setDate(x.getDate() + d); return isoDay(x); };
const SLOTS = ['morning', 'afternoon', 'evening'];
const WEEK = [6, 0, 1, 2, 3, 4, 5]; // Bangladesh week: Saturday first
const WDAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WDAY_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
