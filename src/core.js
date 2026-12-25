/* ===== Chanpara shared core: business details, sample data, money & words, CFT maths, local store ===== */
const OWNER = {
  bn: 'মোঃ শহিদুল ইসলাম আপেল', en: 'Md. Shahidul Islam Apple',
  mobile: '01676-901875', office: '01811-431905',
  addrBn: 'চনপাড়া বটতলা পুলিশ ফাড়ি সংলগ্ন, রূপগঞ্জ, নারায়নগঞ্জ।',
  addrEn: 'Beside Chanpara Bottola Police Outpost, Rupganj, Narayanganj'
};
const BIZ = {
  timber: {
    key: 'timber', prefix: 'TSM',
    bn: "মেসার্স চনপাড়া টিম্বার এন্ড স' মিল", en: 'M/S Chanpara Timber & Saw Mill',
    shortBn: "টিম্বার এন্ড স' মিল", shortEn: 'Timber & Saw Mill',
    tagBn: 'এখানে লোহা, সেগুন, বার্মাটিক, মেহগনি, আমসহ সকল প্রকার দেশি-বিদেশি কাঠ পাইকারী ও খুচরা বিক্রয় ও সরবরাহ করা হয়।',
    tagEn: 'All local & foreign timber including Loha, Segun, Burma Teak, Mehogoni and Mango, sold wholesale and retail.'
  },
  furniture: {
    key: 'furniture', prefix: 'CDF',
    bn: 'মেসার্স চনপাড়া ডোর এন্ড ফার্নিচার', en: 'M/S Chanpara Door & Furniture',
    shortBn: 'ডোর এন্ড ফার্নিচার', shortEn: 'Door & Furniture',
    tagBn: 'এখানে দেশি-বিদেশি কাঠের দরজা, চৌকাঠ, ফার্নিচার যাবতীয় আসবাবপত্র অর্ডার ও সরবরাহ করা হয়।',
    tagEn: 'Doors, chowkath (door frames) and all kinds of furniture in local & foreign wood, made to order and supplied.'
  }
};
/* Wood swatches are material colours (same in light and dark) */
const WOOD = {
  burma: { en: 'Burma Teak', bn: 'বার্মাটিক', c: '#9A6324' },
  segun: { en: 'Segun', bn: 'সেগুন', c: '#B47E3E' },
  mehogoni: { en: 'Mehogoni', bn: 'মেহগনি', c: '#8E3B26' },
  aam: { en: 'Mango', bn: 'আম', c: '#CDA96E' },
  loha: { en: 'Loha', bn: 'লোহা কাঠ', c: '#4A3328' },
  garjan: { en: 'Garjan', bn: 'গর্জন', c: '#A3593A' },
  koroi: { en: 'Koroi', bn: 'কড়ই', c: '#7C5A3A' },
  none: { en: 'Service', bn: 'সেবা', c: '#8A8F94' }
};
const UNIT = { CFT: { en: 'CFT', bn: 'ঘনফুট' }, pcs: { en: 'pcs', bn: 'টি' }, set: { en: 'set', bn: 'সেট' } };
const METHODS = ['Cash', 'bKash', 'Nagad', 'Bank', 'Cheque'];
const METHOD_BN = { Cash: 'ক্যাশ', bKash: 'বিকাশ', Nagad: 'নগদ', Bank: 'ব্যাংক', Cheque: 'চেক' };

const SEED_ITEMS = [
  // id, biz, wood, cat, en, bn, unit, rate, stock, reorder
  ['t1', 'timber', 'burma', 'Sawn', 'Burma Teak, sawn plank', 'বার্মাটিক চেরাই তক্তা', 'CFT', 8500, 64.5, 20],
  ['t2', 'timber', 'segun', 'Sawn', 'Segun, sawn plank', 'সেগুন চেরাই তক্তা', 'CFT', 4200, 212, 40],
  ['t3', 'timber', 'mehogoni', 'Sawn', 'Mehogoni, sawn plank', 'মেহগনি চেরাই তক্তা', 'CFT', 1650, 486, 60],
  ['t4', 'timber', 'mehogoni', 'Log', 'Mehogoni, round log', 'মেহগনি গোল কাঠ', 'CFT', 1150, 920, 100],
  ['t5', 'timber', 'aam', 'Sawn', 'Mango, sawn plank', 'আম কাঠ চেরাই', 'CFT', 780, 655, 80],
  ['t6', 'timber', 'loha', 'Sawn', 'Loha, post / beam', 'লোহা কাঠ (খুঁটি/বিম)', 'CFT', 3900, 14, 20],
  ['t7', 'timber', 'garjan', 'Sawn', 'Garjan, sawn plank', 'গর্জন চেরাই তক্তা', 'CFT', 1850, 238, 40],
  ['t8', 'timber', 'koroi', 'Log', 'Koroi, round log', 'কড়ই গোল কাঠ', 'CFT', 950, 0, 50],
  ['t9', 'timber', 'none', 'Service', 'Sawing charge', 'চেরাই মজুরি', 'CFT', 60, null, 0],
  ['f1', 'furniture', 'segun', 'Doors', 'Segun door 7×3 ft, carved', 'সেগুন দরজা ৭×৩ ফুট (নকশা)', 'pcs', 26500, 5, 2],
  ['f2', 'furniture', 'mehogoni', 'Doors', 'Mehogoni door 7×3 ft', 'মেহগনি দরজা ৭×৩ ফুট', 'pcs', 13800, 12, 4],
  ['f3', 'furniture', 'segun', 'Chowkath', 'Segun chowkath (frame)', 'সেগুন চৌকাঠ', 'pcs', 9200, 8, 3],
  ['f4', 'furniture', 'mehogoni', 'Chowkath', 'Mehogoni chowkath (frame)', 'মেহগনি চৌকাঠ', 'pcs', 4900, 17, 5],
  ['f5', 'furniture', 'segun', 'Furniture', 'Khat (bed) 6×7 ft, carved', 'সেগুন খাট ৬×৭ ফুট (নকশা)', 'pcs', 72000, 2, 1],
  ['f6', 'furniture', 'mehogoni', 'Furniture', 'Almirah, 3-door', 'আলমারি (৩ দরজা)', 'pcs', 42000, 3, 1],
  ['f7', 'furniture', 'mehogoni', 'Furniture', 'Dressing table', 'ড্রেসিং টেবিল', 'pcs', 23500, 1, 2],
  ['f8', 'furniture', 'segun', 'Furniture', 'Dining table + 6 chairs', 'ডাইনিং টেবিল + ৬ চেয়ার', 'set', 78000, 2, 1],
  ['f9', 'furniture', 'segun', 'Furniture', 'Sofa set 3+1+1', 'সোফা সেট (৩+১+১)', 'set', 85000, 0, 1],
  ['f10', 'furniture', 'mehogoni', 'Furniture', 'Showcase with glass', 'শোকেস (কাঁচ)', 'pcs', 34000, 2, 1]
];
const ITEM_COST = { t1: 6900, t2: 3300, t3: 1250, t4: 850, t5: 560, t6: 3100, t7: 1450, t8: 700, t9: 0, f1: 19000, f2: 9600, f3: 6400, f4: 3300, f5: 52000, f6: 31000, f7: 16500, f8: 56000, f9: 61000, f10: 24500 };
const SEED_PEOPLE = [
  ['Rafiqul Islam', 'রফিকুল ইসলাম', '01712-458930', 'Tarabo, Rupganj', 'তারাব, রূপগঞ্জ'],
  ['Nasrin Akter', 'নাসরিন আক্তার', '01819-226714', 'Bhulta, Rupganj', 'ভুলতা, রূপগঞ্জ'],
  ['Habib Builders', 'হাবিব বিল্ডার্স', '01915-603281', 'Demra, Dhaka', 'ডেমরা, ঢাকা'],
  ['Mitu Furniture House', 'মিতু ফার্নিচার হাউস', '01671-330945', 'Kanchan, Rupganj', 'কাঞ্চন, রূপগঞ্জ'],
  ['Abdul Karim', 'আব্দুল করিম', '01556-781204', 'Murapara, Rupganj', 'মুড়াপাড়া, রূপগঞ্জ'],
  ['Shirin Sultana', 'শিরিন সুলতানা', '01733-905162', 'Chanpara, Rupganj', 'চনপাড়া, রূপগঞ্জ']
];
/* [biz, daysAgo, time, person, lines[[item, qty, note]], discount, carrying, paid, method, delivery charge] */
const SEED_INV = [
  ['timber', 13, '10:20', 2, [['t3', 85.5, "12' × 9\" × 1.5\" × 76 pcs"], ['t7', 40]], 0, 1500, 150000, 'Bank'],
  ['timber', 11, '15:05', 0, [['t2', 18.75, "10' × 9\" × 2\" × 15 pcs"]], 0, 0, 78750, 'Cash'],
  ['timber', 9, '11:40', 3, [['t1', 22], ['t3', 60]], 6000, 0, 200000, 'Bank'],
  ['timber', 7, '12:15', 4, [['t5', 32], ['t9', 32]], 0, 0, 26880, 'Cash'],
  ['timber', 5, '16:30', 1, [['t4', 40.5, 'Girth 54" × 16\' × 2 logs']], 0, 0, 46575, 'bKash'],
  ['timber', 3, '09:50', 2, [['t6', 12]], 0, 0, 20000, 'Cash'],
  ['timber', 2, '13:10', 5, [['t2', 9.5]], 0, 0, 39900, 'Nagad'],
  ['timber', 1, '17:20', 0, [['t7', 25], ['t9', 25]], 0, 0, 47750, 'Cash'],
  ['timber', 0, '10:05', 4, [['t3', 14.25], ['t9', 14.25]], 0, 0, 24368, 'Cash'],
  ['timber', 0, '12:40', 3, [['t5', 40]], 0, 0, 0, 'Cash'],
  ['furniture', 12, '11:00', 5, [['f5', 1], ['f7', 1]], 3500, 0, 60000, 'bKash'],
  ['furniture', 10, '15:45', 1, [['f2', 3], ['f4', 3]], 0, 0, 57300, 'Cash', 1200],
  ['furniture', 8, '12:30', 0, [['f6', 1]], 0, 0, 42000, 'Cash'],
  ['furniture', 6, '10:10', 2, [['f1', 4], ['f3', 4]], 2800, 0, 100000, 'Bank'],
  ['furniture', 4, '18:05', 4, [['f8', 1]], 0, 0, 50000, 'Cash'],
  ['furniture', 2, '14:20', 1, [['f10', 1]], 0, 0, 34000, 'Nagad'],
  ['furniture', 1, '11:35', 5, [['f4', 2]], 0, 0, 9800, 'Cash'],
  ['furniture', 0, '11:15', 0, [['f2', 2], ['f4', 2]], 0, 0, 20000, 'Cash', 800]
];

/* ---------- small helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const r2 = n => Math.round((+n || 0) * 100) / 100;
const NF = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const num = n => NF.format(r2(n));
const money = n => '৳' + NF.format(Math.round(+n || 0));
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const toBn = s => String(s).replace(/[0-9]/g, d => BN_DIGITS[d]);
const fromBn = s => String(s).replace(/[০-৯]/g, d => BN_DIGITS.indexOf(d));
const pad = n => String(n).padStart(2, '0');
function isoDay(d = new Date()) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return isoDay(d); }
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MON_BN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
function fmtDate(iso, lang) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return lang === 'bn' ? toBn(d) + ' ' + MON_BN[m - 1] + ' ' + toBn(y) : d + ' ' + MON[m - 1] + ' ' + y;
}
function plusDays(iso, n) { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return isoDay(d); }
function weekStart(iso) { const d = new Date(iso + 'T12:00'); return plusDays(iso, -((d.getDay() + 1) % 7)); } // week starts on Saturday
function nowTime() { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }

/* ---------- amount in words (Bangladeshi lakh / crore system) ---------- */
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function en99(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''); }
function en999(n) { const h = Math.floor(n / 100), r = n % 100; return [h ? ONES[h] + ' Hundred' : '', r ? en99(r) : ''].filter(Boolean).join(' '); }
function wordsEn(n) {
  n = Math.round(+n || 0); if (!n) return 'Taka Zero Only';
  const cr = Math.floor(n / 1e7), lk = Math.floor(n % 1e7 / 1e5), th = Math.floor(n % 1e5 / 1e3), rest = n % 1e3;
  const parts = [cr ? en999(cr) + ' Crore' : '', lk ? en99(lk) + ' Lakh' : '', th ? en99(th) + ' Thousand' : '', rest ? en999(rest) : ''];
  return 'Taka ' + parts.filter(Boolean).join(' ') + ' Only';
}
const BN99 = ('শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চৌদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ ' +
  'বিশ একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আটাশ ঊনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ ঊনচল্লিশ ' +
  'চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ ঊনপঞ্চাশ পঞ্চাশ একান্ন বায়ান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন ঊনষাট ' +
  'ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি ঊনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর ঊনআশি ' +
  'আশি একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি আটাশি ঊননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই').split(' ');
function bn999(n) { const h = Math.floor(n / 100), r = n % 100; return [h ? BN99[h] + 'শত' : '', r ? BN99[r] : ''].filter(Boolean).join(' '); }
function wordsBn(n) {
  n = Math.round(+n || 0); if (!n) return 'শূন্য টাকা মাত্র';
  const cr = Math.floor(n / 1e7), lk = Math.floor(n % 1e7 / 1e5), th = Math.floor(n % 1e5 / 1e3), rest = n % 1e3;
  const parts = [cr ? bn999(cr) + ' কোটি' : '', lk ? BN99[lk] + ' লক্ষ' : '', th ? BN99[th] + ' হাজার' : '', rest ? bn999(rest) : ''];
  return parts.filter(Boolean).join(' ') + ' টাকা মাত্র';
}

/* ---------- timber volume (cubic feet) ---------- */
// Sawn plank: length (ft) × width (in) × thickness (in) ÷ 144
const sawnCFT = (L, W, T, pcs = 1) => r2((+L || 0) * (+W || 0) * (+T || 0) / 144 * (+pcs || 1));
// Round log (Hoppus / "বেড়" method): girth (in)² × length (ft) ÷ 2304
const logCFT = (G, L, pcs = 1) => r2((+G || 0) * (+G || 0) * (+L || 0) / 2304 * (+pcs || 1));

/* ---------- invoice maths ---------- */
function lineAmt(l) { return r2((+l.qty || 0) * (+l.rate || 0)); }
function totals(inv) {
  const sub = r2(inv.lines.reduce((s, l) => s + lineAmt(l), 0));
  if (inv.cancelled) return { sub, total: 0, paid: Math.round((inv.payments || []).reduce((s, p) => s + (+p.amount || 0), 0)), due: 0, status: 'cancelled' };
  const total = Math.max(0, Math.round(sub - (+inv.discount || 0) + (+inv.carrying || 0) + (+inv.delivery || 0)));
  const paid = Math.round((inv.payments || []).reduce((s, p) => s + (+p.amount || 0), 0));
  const due = Math.max(0, total - paid);
  const status = due <= 0 ? 'paid' : paid > 0 ? 'partial' : 'due';
  return { sub, total, paid, due, status };
}
const STATUS = { paid: { en: 'Paid', bn: 'পরিশোধিত' }, partial: { en: 'Part paid', bn: 'আংশিক' }, due: { en: 'Due', bn: 'বাকি' }, cancelled: { en: 'Cancelled', bn: 'বাতিল' } };
const live = i => !i.cancelled; // cancelled invoices stay on record but are left out of sales, profit and counts

/* ---------- sample data: story invoices plus about 90 days of generated history ---------- */
const seededRng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const EXTRA_PEOPLE = [
  ['Jamal Uddin', 'জামাল উদ্দিন'], ['Selina Parvin', 'সেলিনা পারভীন'], ['Mizanur Rahman', 'মিজানুর রহমান'], ['Rupganj Builders', 'রূপগঞ্জ বিল্ডার্স'], ['Sohel Rana', 'সোহেল রানা'],
  ['Kamrul Hasan', 'কামরুল হাসান'], ['Delwar Hossain', 'দেলোয়ার হোসেন'], ['Shapla Akter', 'শাপলা আক্তার'], ['Al-Amin Traders', 'আল-আমিন ট্রেডার্স'], ['Nur Islam & Sons', 'নূর ইসলাম এন্ড সন্স'],
  ['Tanvir Ahmed', 'তানভীর আহমেদ'], ['Jesmin Begum', 'জেসমিন বেগম'], ['Faruk Mia', 'ফারুক মিয়া'], ['Bhulta Furniture Mart', 'ভুলতা ফার্নিচার মার্ট'], ['Monir Hossain', 'মনির হোসেন'],
  ['Rokeya Khatun', 'রোকেয়া খাতুন'], ['Habibur Rahman', 'হাবিবুর রহমান'], ['Ruma Sultana', 'রুমা সুলতানা']];
const PLACES = [['Tarabo, Rupganj', 'তারাব, রূপগঞ্জ'], ['Bhulta, Rupganj', 'ভুলতা, রূপগঞ্জ'], ['Kanchan, Rupganj', 'কাঞ্চন, রূপগঞ্জ'], ['Murapara, Rupganj', 'মুড়াপাড়া, রূপগঞ্জ'], ['Demra, Dhaka', 'ডেমরা, ঢাকা'],
  ['Golakandail, Rupganj', 'গোলাকান্দাইল, রূপগঞ্জ'], ['Kayetpara, Rupganj', 'কায়েতপাড়া, রূপগঞ্জ'], ['Siddhirganj, Narayanganj', 'সিদ্ধিরগঞ্জ, নারায়ণগঞ্জ'], ['Araihazar, Narayanganj', 'আড়াইহাজার, নারায়ণগঞ্জ']];
const DRIVERS = ['Van: Jamal', 'Truck: Selim', 'Pickup: Babul'];
function seed(lang) {
  const items = SEED_ITEMS.map(a => ({ id: a[0], biz: a[1], wood: a[2], cat: a[3], en: a[4], bn: a[5], unit: a[6], rate: a[7], cost: ITEM_COST[a[0]] || 0, stock: a[8], reorder: a[9], service: a[8] === null }));
  const byId = Object.fromEntries(items.map(i => [i.id, i]));
  const rnd = seededRng(20261117);
  const line = (id, qty, note) => ({ itemId: id, en: byId[id].en, bn: byId[id].bn, unit: byId[id].unit, qty, rate: byId[id].rate, cost: byId[id].cost, note: note || '' });
  const walkIn = () => ({ name: lang === 'bn' ? 'নগদ ক্রেতা' : 'Walk-in customer', phone: '', addr: '' });
  const pool = EXTRA_PEOPLE.map((p, i) => { const pl = PLACES[i % PLACES.length]; return lang === 'bn' ? { name: p[1], phone: '01' + (700000000 + i * 3917311 % 299999999), addr: pl[1] } : { name: p[0], phone: '01' + (700000000 + i * 3917311 % 299999999), addr: pl[0] }; });
  pool.forEach(p => p.phone = p.phone.slice(0, 5) + '-' + p.phone.slice(5));
  const pick = arr => { let r = rnd() * arr.reduce((a, x) => a + x[1], 0); for (const x of arr) if ((r -= x[1]) <= 0) return x[0]; return arr[arr.length - 1][0]; };
  const poisson = m => { const L = Math.exp(-m); let k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; };
  const invoices = [], deliveries = [];
  let dn = 0;
  const addDelivery = (inv, o) => deliveries.push({ id: 'd' + (++dn), invoiceId: inv.id, biz: inv.biz, address: inv.customer.addr || PLACES[0][lang === 'bn' ? 1 : 0], phone: inv.customer.phone, charge: inv.delivery || 0, note: '', ...o });
  // 1) story invoices: named customers, dues and deliveries
  SEED_INV.forEach((a, idx) => {
    const [biz, d, time, pi, lines, disc, carry, paid, method, deliv] = a, p = SEED_PEOPLE[pi];
    invoices.push({ id: 's' + idx, biz, date: daysAgo(d), time, customer: lang === 'bn' ? { name: p[1], phone: p[2], addr: p[4] } : { name: p[0], phone: p[2], addr: p[3] },
      lines: lines.map(([id, q, n]) => line(id, q, n)), discount: disc, carrying: carry, delivery: deliv || 0, method, note: '', payments: paid ? [{ date: daysAgo(d), amount: paid, method }] : [] });
  });
  const S_ = id => invoices.find(i => i.id === id);
  addDelivery(S_('s0'), { date: daysAgo(13), slot: 'afternoon', driver: 'Truck: Selim', status: 'delivered' });
  addDelivery(S_('s11'), { date: daysAgo(9), slot: 'morning', driver: 'Van: Jamal', status: 'delivered' });
  addDelivery(S_('s14'), { date: daysAgo(3), slot: 'evening', driver: 'Van: Jamal', status: 'delivered' });
  addDelivery(S_('s15'), { date: daysAgo(0), slot: 'morning', driver: 'Van: Jamal', status: 'out', note: 'Call before arriving' });
  addDelivery(S_('s9'), { date: daysAgo(0), slot: 'afternoon', driver: 'Truck: Selim', status: 'scheduled' });
  addDelivery(S_('s17'), { date: daysAgo(-1), slot: 'morning', driver: 'Van: Jamal', status: 'scheduled', note: 'Fit the chowkath on site' });
  addDelivery(S_('s12'), { date: daysAgo(-2), slot: 'afternoon', driver: 'Pickup: Babul', status: 'scheduled' });
  // 2) generated history: busier on Thursday and Saturday, quiet on Friday, rising towards the wedding and building season
  const HOURS = [[9, .5], [10, 1], [11, 1.6], [12, 1.5], [13, .7], [14, .9], [15, 1.2], [16, 1.6], [17, 1.4], [18, 1], [19, .6], [20, .3]];
  const WDAY = [1.0, .95, 1.0, 1.05, 1.35, .2, 1.15];
  let gn = 0;
  for (let d = 89; d >= 1; d--) {
    const date = daysAgo(d), dow = new Date(date + 'T12:00').getDay(), g = 1 - d / 89, season = .75 + .5 * g;
    for (const biz of ['timber', 'furniture']) {
      const n = poisson((biz === 'timber' ? 2.6 : 1.4) * WDAY[dow] * season);
      for (let k = 0; k < n; k++) {
        const hr = pick(dow === 5 ? HOURS.filter(h => h[0] >= 15) : HOURS), time = pad(hr) + ':' + pad(Math.floor(rnd() * 60));
        let lines;
        if (biz === 'timber') {
          const id = pick([['t2', .24], ['t3', .26], ['t5', .15], ['t7', .1], ['t1', .07], ['t4', .1], ['t6', .05], ['t8', .03]]);
          const log = id === 't4' || id === 't8', qty = log ? Math.round((20 + rnd() * 70) * 4) / 4 : Math.round((3 + Math.pow(rnd(), 1.8) * 55) * 4) / 4;
          lines = [line(id, qty)];
          if (!log && rnd() < .35) lines.push(line('t9', qty));
          if (rnd() < .12) lines.push(line(pick([['t3', 1], ['t5', 1], ['t7', 1]]), Math.round((2 + rnd() * 12) * 4) / 4));
        } else {
          const id = pick([['f2', .2], ['f4', .22], ['f1', .07], ['f3', .1], ['f5', .05 + .12 * g], ['f6', .05 + .06 * g], ['f7', .06], ['f8', .04 + .03 * g], ['f9', .02], ['f10', .06 - .03 * g]]);
          lines = [line(id, ['f1', 'f2', 'f3', 'f4'].includes(id) ? 1 + Math.floor(rnd() * 4) : 1)];
          if (['f1', 'f2'].includes(id) && rnd() < .5) lines.push(line(id === 'f1' ? 'f3' : 'f4', lines[0].qty));
        }
        const inv = { id: 'g' + (++gn), biz, date, time, customer: rnd() < .45 ? walkIn() : { ...pool[Math.floor(rnd() * pool.length)] }, lines, discount: 0, carrying: 0, delivery: 0, method: 'Cash', note: '', payments: [] };
        let total = totals(inv).total;
        if (total > 30000 && rnd() < .35) { inv.discount = total % 1000 || 500; total -= inv.discount; }
        const big = inv.lines.some(l => ['f5', 'f6', 'f8', 'f9', 'f10'].includes(l.itemId));
        if ((big && rnd() < .7) || (biz === 'timber' && total > 40000 && rnd() < .3)) { inv.delivery = biz === 'timber' ? 1000 + Math.round(rnd() * 20) * 100 : 500 + Math.round(rnd() * 10) * 100; total += inv.delivery; }
        inv.method = pick(total > 100000 ? [['Bank', .55], ['Cash', .3], ['bKash', .1], ['Cheque', .05]] : [['Cash', .58], ['bKash', .2], ['Nagad', .11], ['Bank', .08], ['Cheque', .03]]);
        inv.payments = [{ date, amount: Math.round(total), method: inv.method }];
        invoices.push(inv);
        if (inv.delivery) addDelivery(inv, { date: d > 1 && rnd() < .4 ? daysAgo(d - 1) : date, slot: pick([['morning', 1], ['afternoon', 1.2], ['evening', .6]]), driver: DRIVERS[Math.floor(rnd() * 3)], status: 'delivered' });
      }
    }
  }
  // invoice numbers in date order
  invoices.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const seq = { timber: 1000, furniture: 2000 };
  invoices.forEach(i => { seq[i.biz]++; i.no = BIZ[i.biz].prefix + '-' + seq[i.biz]; });
  // 3) expenses
  const expenses = []; let en = 0;
  const ex = (date, biz, cat, amount, method, note) => expenses.push({ id: 'e' + (++en), date, biz, cat, amount: Math.round(amount), method, note });
  for (let d = 89; d >= 0; d--) {
    const date = daysAgo(d), dt = new Date(date + 'T12:00'), dow = dt.getDay(), dom = dt.getDate();
    if (dow !== 5) { ex(date, 'both', 'meals', 520 + rnd() * 180, 'Cash', 'Lunch for staff'); ex(date, 'both', 'tea', 160 + rnd() * 90, 'Cash', 'Tea and snacks'); }
    if (dow === 4) { ex(date, 'timber', 'salary', 12000, 'Cash', 'Saw mill labour, weekly wages'); ex(date, 'furniture', 'salary', 9500, 'Cash', "Carpenters' weekly wages"); }
    if (dom === 1) { ex(date, 'timber', 'salary', 38000, 'Bank', 'Monthly salary: manager and machine operator'); ex(date, 'furniture', 'salary', 24000, 'Bank', 'Showroom staff salary'); ex(date, 'furniture', 'rent', 25000, 'Bank', 'Showroom rent'); }
    if (dom === 10) { ex(date, 'timber', 'electricity', 34000 + rnd() * 5000, 'bKash', 'Saw mill electricity bill (3-phase)'); ex(date, 'furniture', 'electricity', 5800 + rnd() * 900, 'bKash', 'Showroom electricity bill'); ex(date, 'both', 'phone', 1500, 'bKash', 'Mobile and internet'); }
    if (dow !== 5 && rnd() < .1) ex(date, 'timber', 'repair', 1500 + rnd() * 3000, 'Cash', rnd() < .6 ? 'Saw blade sharpening' : 'Band saw belt replaced');
    if (dow !== 5 && rnd() < .28) ex(date, 'timber', 'transport', 1800 + rnd() * 3700, 'Cash', rnd() < .5 ? 'Truck fuel (diesel)' : 'Log transport from Narsingdi');
    if (dow === 2 && rnd() < .8) ex(date, 'furniture', 'materials', 2500 + rnd() * 4500, 'Cash', 'Polish, varnish and sandpaper');
  }
  // 4) saw-mill jobs: customers' own logs
  const P = i => { const p = SEED_PEOPLE[i]; return { name: p[0], phone: p[2] }; };
  const jobs = [
    { id: 'j6', no: 'SJ-301', date: daysAgo(0), customer: P(4), wood: 'mehogoni', logs: 6, cft: 52.5, rate: 60, status: 'received', note: 'Cut into 1 inch planks' },
    { id: 'j5', no: 'SJ-300', date: daysAgo(1), customer: P(2), wood: 'garjan', logs: 10, cft: 96, rate: 60, status: 'sawing', note: 'Door frame size 5 x 3 inch' },
    { id: 'j4', no: 'SJ-299', date: daysAgo(2), customer: P(1), wood: 'aam', logs: 3, cft: 18.5, rate: 60, status: 'ready', note: '' },
    { id: 'j3', no: 'SJ-298', date: daysAgo(3), customer: P(5), wood: 'segun', logs: 2, cft: 14, rate: 65, status: 'ready', note: 'Keep the offcuts for the customer' },
    { id: 'j2', no: 'SJ-297', date: daysAgo(6), customer: P(0), wood: 'mehogoni', logs: 4, cft: 31, rate: 60, status: 'billed', note: '' },
    { id: 'j1', no: 'SJ-296', date: daysAgo(9), customer: { name: 'Mizanur Rahman', phone: '01711-482093' }, wood: 'koroi', logs: 5, cft: 40, rate: 55, status: 'billed', note: '' }];
  // 5) furniture workshop orders (made to order, often from the customer's own design)
  const Q = (i, extra) => ({ name: SEED_PEOPLE[i][0], phone: SEED_PEOPLE[i][2] });
  const orders = [
    { id: 'o4', no: 'WO-515', date: daysAgo(0), due: daysAgo(-10), customer: { name: 'Selina Parvin', phone: '01702-845116' }, invoiceId: null, title: 'Sofa set 3+1+1 in Segun', note: 'Customer brought a photo of the design. Dark walnut polish. Cushion fabric: customer will supply.', designs: ['art:sofa'], carpenter: 'Kamal', status: 'new' },
    { id: 'o3', no: 'WO-514', date: daysAgo(4), due: daysAgo(0), customer: Q(4), invoiceId: 's14', title: 'Dining table + 6 chairs', note: 'Table top 6 x 3.5 ft. Matt finish.', designs: ['art:dining'], carpenter: 'Mostafa', status: 'ready' },
    { id: 'o2', no: 'WO-513', date: daysAgo(6), due: daysAgo(-5), customer: Q(2), invoiceId: 's13', title: '4 carved Segun doors with frames', note: 'Flower carving on the top panel as in the sketch. Frame 7 x 3 ft.', designs: ['art:door'], carpenter: 'Kamal', status: 'making' },
    { id: 'o1', no: 'WO-512', date: daysAgo(12), due: daysAgo(-1), customer: Q(5), invoiceId: 's10', title: 'Carved khat 6 x 7 ft + dressing table', note: 'Headboard carving from the customer\'s photo. Medium brown polish.', designs: ['art:khat'], carpenter: 'Mostafa', status: 'polish' }];
  // 6) suppliers and purchases (cost of the timber and ready-made doors)
  const suppliers = [
    { id: 'sp1', name: 'Narsingdi Log Traders', phone: '01712-640318', addr: 'Madhabdi, Narsingdi', supplies: 'Mehogoni, Koroi and Mango logs' },
    { id: 'sp2', name: 'Chattogram Teak House', phone: '01819-552047', addr: 'Sadarghat, Chattogram', supplies: 'Burma Teak and Segun' },
    { id: 'sp3', name: 'Sylhet Garjan Depot', phone: '01715-330862', addr: 'Kazir Bazar, Sylhet', supplies: 'Garjan and Loha' },
    { id: 'sp4', name: 'Kushtia Door Makers', phone: '01911-708245', addr: 'Kushtia Sadar', supplies: 'Ready-made Mehogoni doors' }];
  const pur = (id, d, sp, biz, lines, transport, paid, method) => ({ id, no: 'PO-' + (100 + +id.slice(1)), date: daysAgo(d), supplierId: sp, biz, lines: lines.map(([it, q, c]) => ({ itemId: it, qty: q, cost: c })), transport, note: '', payments: paid ? [{ date: daysAgo(d), amount: paid, method }] : [] });
  const purchases = [
    pur('p1', 80, 'sp1', 'timber', [['t4', 600, 820], ['t5', 300, 540]], 18000, 672000, 'Bank'),
    pur('p2', 62, 'sp2', 'timber', [['t1', 120, 6800], ['t2', 250, 3250]], 22000, 1650500, 'Bank'),
    pur('p3', 45, 'sp3', 'timber', [['t7', 200, 1420], ['t6', 40, 3050]], 15000, 421000, 'Bank'),
    pur('p4', 30, 'sp4', 'furniture', [['f2', 10, 9500]], 4000, 99000, 'Cash'),
    pur('p5', 21, 'sp1', 'timber', [['t4', 400, 860], ['t8', 60, 690]], 14000, 300000, 'Bank'),
    pur('p6', 9, 'sp2', 'timber', [['t2', 180, 3350], ['t1', 60, 6950]], 18000, 600000, 'Bank'),
    pur('p7', 4, 'sp3', 'timber', [['t7', 120, 1460]], 9000, 80000, 'Cash')];
  // 7) staff, this week's attendance, advances
  const staff = [
    { id: 'st1', name: 'Jalal', role: 'Machine operator', biz: 'timber', pay: 'monthly', rate: 22000, phone: '01722-110934' },
    { id: 'st2', name: 'Hanif', role: 'Saw mill labour', biz: 'timber', pay: 'daily', rate: 700, phone: '' },
    { id: 'st3', name: 'Rubel', role: 'Saw mill labour', biz: 'timber', pay: 'daily', rate: 700, phone: '' },
    { id: 'st4', name: 'Sabbir', role: 'Saw mill labour', biz: 'timber', pay: 'daily', rate: 650, phone: '' },
    { id: 'st5', name: 'Kamal', role: 'Carpenter', biz: 'furniture', pay: 'daily', rate: 950, phone: '01934-228710' },
    { id: 'st6', name: 'Mostafa', role: 'Carpenter', biz: 'furniture', pay: 'daily', rate: 950, phone: '01611-904237' },
    { id: 'st7', name: 'Rafique', role: 'Polish man', biz: 'furniture', pay: 'daily', rate: 750, phone: '' },
    { id: 'st8', name: 'Tania', role: 'Showroom sales', biz: 'furniture', pay: 'monthly', rate: 14000, phone: '01788-561230' },
    { id: 'st9', name: 'Jamal', role: 'Van driver', biz: 'both', pay: 'monthly', rate: 13000, phone: '01557-302918' }];
  const att = [], wk = weekStart(isoDay());
  for (let d = wk; d <= isoDay(); d = plusDays(d, 1)) { if (new Date(d + 'T12:00').getDay() === 5) continue; staff.forEach(p => { const r = rnd(); att.push({ id: d + '_' + p.id, date: d, staffId: p.id, v: r < .08 ? 0 : r < .14 ? .5 : 1 }); }); }
  const staffTx = [{ id: 'sx1', staffId: 'st3', date: daysAgo(1), type: 'advance', amount: 1000, method: 'Cash', note: 'For medicine' }, { id: 'sx2', staffId: 'st5', date: daysAgo(2), type: 'advance', amount: 2000, method: 'bKash', note: '' }];
  staffTx.forEach(x => expenses.push({ id: 'e-' + x.id, date: x.date, biz: (staff.find(p => p.id === x.staffId) || {}).biz || 'both', cat: 'salary', amount: x.amount, method: x.method, note: 'Advance: ' + staff.find(p => p.id === x.staffId).name, staffTx: x.id }));
  // 8) quotes
  const quotes = [
    { id: 'q2', no: 'QT-302', biz: 'furniture', date: daysAgo(1), valid: daysAgo(-13), customer: { name: 'Jesmin Begum', phone: '01709-831155', addr: 'Kanchan, Rupganj' }, lines: [{ itemId: null, en: 'Custom wardrobe 7 x 6 ft, Segun, 4 doors with mirror', bn: 'সেগুন কাঠের আলমারি ৭ x ৬ ফুট, ৪ দরজা, আয়নাসহ', unit: 'pcs', qty: 1, rate: 98000, cost: 70000, note: '' }, { itemId: 'f7', en: byId.f7.en, bn: byId.f7.bn, unit: 'pcs', qty: 1, rate: 23500, cost: byId.f7.cost, note: '' }], discount: 1500, carrying: 0, delivery: 1000, note: 'Design as in the photo the customer sent. 50% advance to start.', lang: 'bn', status: 'open', advancePct: 50 },
    { id: 'q1', no: 'QT-301', biz: 'timber', date: daysAgo(3), valid: daysAgo(-4), customer: { name: 'Rupganj Builders', phone: '01702-845117', addr: 'Golakandail, Rupganj' }, lines: [{ itemId: 't7', en: byId.t7.en, bn: byId.t7.bn, unit: 'CFT', qty: 300, rate: 1800, cost: byId.t7.cost, note: 'Door frames, 5" x 3"' }, { itemId: 't3', en: byId.t3.en, bn: byId.t3.bn, unit: 'CFT', qty: 150, rate: 1600, cost: byId.t3.cost, note: '' }], discount: 10000, carrying: 0, delivery: 6000, note: 'Price valid for 7 days. Delivery to site in 2 trips.', lang: 'bn', status: 'open', advancePct: 30 }];
  return { v: 3, items, invoices, seq, moves: [], expenses, jobs, jobSeq: 301, orders, orderSeq: 515, deliveries, closings: [], suppliers, purchases, purchaseSeq: 107, staff, att, staffTx, quotes, quoteSeq: 302 };
}

/* ---------- local store: lives on this device, works offline ----------
   Records are kept in IndexedDB (the browser's real database: hundreds of MB, survives restarts) once load() has run.
   Each top-level list is saved as its own entry and only the lists that changed are written, so saving stays fast as the books grow.
   The first time, whatever was in the old small localStorage area is moved across and that copy is removed.
   Pages that never call load() (the older single pages) keep using localStorage as before. */
function makeStore(key, lang) {
  let s = null, mode = 'ls', db = null, timer = null, last = {};
  let moved = false; try { moved = localStorage.getItem(key + ':idb') === '1'; } catch (e) {}
  if (moved) mode = 'wait'; // the real books are in IndexedDB: nothing is written until load() has read them
  else { try { const raw = localStorage.getItem(key); if (raw) s = JSON.parse(raw); } catch (e) { s = null; } }
  if (!s || s.v !== 3) s = seed(lang);
  const OS = 'kv';
  const openDb = () => new Promise(res => { try { const r = indexedDB.open(key + '-data', 1); r.onupgradeneeded = () => r.result.createObjectStore(OS); r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch (e) { res(null); } });
  const readAll = () => new Promise(res => { try { const out = {}, rq = db.transaction(OS).objectStore(OS).openCursor(); rq.onsuccess = () => { const c = rq.result; if (c) { out[c.key] = c.value; c.continue(); } else res(out); }; rq.onerror = () => res(null); } catch (e) { res(null); } });
  const write = all => new Promise(res => {
    if (!db) return res(false);
    try {
      const tx = db.transaction(OS, 'readwrite'), o = tx.objectStore(OS), keys = Object.keys(s); let n = 0;
      keys.forEach(k => { const j = JSON.stringify(s[k]); if (all || last[k] !== j) { o.put(j, k); last[k] = j; n++; } });
      Object.keys(last).forEach(k => { if (!keys.includes(k)) { o.delete(k); delete last[k]; n++; } });
      if (all || n) o.put(JSON.stringify(keys), '__keys');
      tx.oncomplete = () => res(true); tx.onerror = tx.onabort = () => { last = {}; res(false); };
    } catch (e) { last = {}; res(false); }
  });
  const flush = () => { clearTimeout(timer); timer = null; return mode === 'idb' ? write(false) : Promise.resolve(true); };
  const api = {
    get s() { return s; },
    save(silent) {
      if (mode === 'ls') { try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* storage unavailable: keep in memory */ } }
      else if (mode === 'idb') { clearTimeout(timer); timer = setTimeout(flush, 150); }
      if (!silent && api.onSave) api.onSave();
    },
    async load() {
      db = await openDb();
      if (!db) { if (mode === 'wait') mode = 'ls'; return mode; }
      const got = await readAll();
      if (got && got.__keys) {
        const o = {}; try { JSON.parse(got.__keys).forEach(k => { if (got[k] !== undefined) { o[k] = JSON.parse(got[k]); last[k] = got[k]; } }); } catch (e) {}
        if (o.v === 3) s = o;
        mode = 'idb';
      } else {
        mode = 'idb';
        if (await write(true)) { try { localStorage.setItem(key + ':idb', '1'); localStorage.removeItem(key); } catch (e) {} } else mode = 'ls';
      }
      try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} // ask the browser never to clear it
      addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
      return mode;
    },
    flush, mode: () => mode,
    reset() { s = seed(lang); api.save(); },
    item: id => s.items.find(i => i.id === id),
    items: biz => s.items.filter(i => i.biz === biz),
    invoices: biz => s.invoices.filter(i => !biz || i.biz === biz).sort((a, b) => b.date.localeCompare(a.date) || (parseInt(b.no.split('-')[1]) || 0) - (parseInt(a.no.split('-')[1]) || 0)), // newest first
    nextNo: biz => BIZ[biz].prefix + '-' + (s.seq[biz] + 1),
    createInvoice(d) {
      if (!d.no) s.seq[d.biz]++; else s.seq[d.biz] = Math.max(s.seq[d.biz], parseInt(d.no.split('-')[1]) || 0); // a number from the server still moves this device's counter on
      const inv = {
        id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), biz: d.biz, no: d.no || BIZ[d.biz].prefix + '-' + s.seq[d.biz], date: d.date || isoDay(), time: nowTime(), mto: !!d.mto, by: d.by || '',
        customer: { name: (d.customer.name || '').trim() || (lang === 'bn' ? 'নগদ ক্রেতা' : 'Walk-in customer'), phone: d.customer.phone || '', addr: d.customer.addr || '', nameBn: d.customer.nameBn || '', addrBn: d.customer.addrBn || '' },
        lang: d.lang || undefined,
        lines: d.lines.filter(l => (l.itemId || (l.desc || l.en || '').trim()) && +l.qty > 0).map(l => {
          const it = l.itemId && api.item(l.itemId);
          return it ? { itemId: l.itemId, en: it.en, bn: it.bn, unit: it.unit, qty: r2(l.qty), rate: +l.rate || 0, cost: it.cost || 0, note: l.note || '', noteBn: l.noteBn || '' }
            : { itemId: null, en: (l.en || l.desc || '').trim(), bn: (l.bn || l.desc || l.en || '').trim(), unit: l.unit || '', qty: r2(l.qty), rate: +l.rate || 0, cost: +l.cost || 0, note: l.note || '', noteBn: l.noteBn || '' }; // free-text line, e.g. a custom order
        }),
        discount: +d.discount || 0, carrying: +d.carrying || 0, delivery: +d.delivery || 0, method: d.method || 'Cash', note: d.note || '', noteBn: d.noteBn || '', designs: d.designs || [], designPrint: d.designPrint !== false, ...(d.mistri ? { mistri: d.mistri } : {}),
        payments: []
      };
      // one or more payments (split payment), never more than the bill total
      const pays = Array.isArray(d.payments) ? d.payments : (+d.paid > 0 ? [{ method: d.method || 'Cash', amount: d.paid }] : []);
      let left = totals(inv).total;
      pays.forEach(p => { const a = Math.min(left, Math.round(+p.amount || 0)); if (a > 0) { inv.payments.push({ date: inv.date, amount: a, method: p.method || 'Cash', ...(p.trx ? { trx: p.trx } : {}) }); left -= a; } });
      if (Array.isArray(d.payments)) inv.method = [...new Set(inv.payments.map(p => p.method))].join(' + ') || (pays[0] && pays[0].method) || 'Cash';
      if (!d.mto) inv.lines.forEach(l => { const it = l.itemId && api.item(l.itemId); if (it && !it.service) it.stock = r2(it.stock - l.qty); });
      const nn = +String(inv.no).split('-')[1]; if (nn > s.seq[d.biz]) s.seq[d.biz] = nn;
      s.invoices.push(inv); api.save(); return inv;
    },
    pay(invId, amount, method, trx) {
      const inv = s.invoices.find(i => i.id === invId); if (!inv) return;
      const due = totals(inv).due, amt = Math.min(due, Math.round(+amount || 0));
      if (amt > 0) inv.payments.push({ date: isoDay(), amount: amt, method: method || 'Cash', ...(trx ? { trx } : {}) });
      api.save(); return amt;
    },
    editPayment(invId, k, patch, by) { // patch null = delete. Every change is written on the invoice.
      const inv = s.invoices.find(i => i.id === invId); if (!inv || !inv.payments[k]) return;
      const old = { ...inv.payments[k] };
      if (patch) Object.assign(inv.payments[k], patch); else inv.payments.splice(k, 1);
      inv.changes = [...(inv.changes || []), { date: isoDay(), time: nowTime(), by: by || '', kind: patch ? 'pay-edit' : 'pay-del', old, now: patch ? { ...inv.payments[k] } : null }];
      api.save(); return inv;
    },
    updateInvoice(id, d, by) {
      const inv = s.invoices.find(i => i.id === id); if (!inv || inv.cancelled) return;
      const snap = () => ({ total: totals(inv).total, lines: inv.lines.map(l => ({ en: l.en, bn: l.bn, unit: l.unit, q: l.qty, r: l.rate })) }), before = snap();
      const move = sign => { if (!inv.mto) inv.lines.forEach(l => { const it = l.itemId && api.item(l.itemId); if (it && !it.service) it.stock = r2(it.stock + sign * l.qty); }); };
      const oldCost = {}; inv.lines.forEach(l => { if (l.itemId) oldCost[l.itemId] = l.cost; });
      move(+1); // put the old items back on the shelf…
      inv.lines = d.lines.filter(l => (l.itemId || (l.en || '').trim()) && +l.qty > 0).map(l => { const it = l.itemId && api.item(l.itemId);
        return it ? { itemId: l.itemId, en: it.en, bn: it.bn, unit: it.unit, qty: r2(l.qty), rate: +l.rate || 0, cost: l.itemId in oldCost ? oldCost[l.itemId] : it.cost || 0, note: l.note || '', noteBn: l.noteBn || '' }
          : { itemId: null, en: (l.en || '').trim(), bn: (l.bn || l.en || '').trim(), unit: l.unit || '', qty: r2(l.qty), rate: +l.rate || 0, cost: +l.cost || 0, note: l.note || '', noteBn: l.noteBn || '' }; });
      move(-1); // …and take the new ones
      ['customer', 'discount', 'carrying', 'delivery', 'lang', 'note', 'noteBn', 'designs', 'designPrint', 'mistri'].forEach(k => { if (k in d) inv[k] = d[k]; });
      (d.extra || []).forEach(p => { if (p.amount) inv.payments.push({ date: isoDay(), ...p }); });
      inv.changes = [...(inv.changes || []), { date: isoDay(), time: nowTime(), by: by || '', kind: 'inv-edit', before, after: snap() }];
      api.save(); return inv;
    },
    cancelInvoice(id, o, by) {
      const inv = s.invoices.find(i => i.id === id); if (!inv || inv.cancelled) return;
      if (!inv.mto) inv.lines.forEach(l => { const it = l.itemId && api.item(l.itemId); if (it && !it.service) it.stock = r2(it.stock + l.qty); });
      if (o.refund > 0) inv.payments.push({ date: isoDay(), amount: -Math.round(o.refund), method: o.method || 'Cash', refund: true });
      const total = totals(inv).total;
      inv.cancelled = { date: isoDay(), time: nowTime(), by: by || '', reason: o.reason || '' };
      inv.changes = [...(inv.changes || []), { date: isoDay(), time: nowTime(), by: by || '', kind: 'cancel', total, refund: Math.round(o.refund || 0), method: o.method || '', reason: o.reason || '' }];
      s.deliveries = s.deliveries.filter(d => d.invoiceId !== id || d.status === 'delivered');
      s.jobs.forEach(j => { if (j.invoiceId === id) { j.status = 'ready'; j.invoiceId = null; } });
      api.save(); return inv;
    },
    removeDelivery(id) { s.deliveries = s.deliveries.filter(d => d.id !== id); api.save(); },
    payCustomer(biz, name, amount, method, trx) { // oldest due invoice first
      let left = Math.round(+amount || 0);
      api.invoices(biz).filter(i => i.customer.name === name && totals(i).due > 0).reverse().forEach(i => {
        if (left <= 0) return; const take = Math.min(left, totals(i).due);
        i.payments.push({ date: isoDay(), amount: take, method: method || 'Cash', ...(trx ? { trx } : {}) }); left -= take;
      });
      api.save(); return Math.round(+amount || 0) - left;
    },
    stockIn(itemId, qty) {
      const it = api.item(itemId); if (!it || it.service || !(+qty > 0)) return;
      it.stock = r2(it.stock + +qty); s.moves.push({ id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), itemId, qty: +qty, date: isoDay(), time: nowTime() }); api.save();
    },
    /* expenses, saw-mill jobs, deliveries, day closings */
    addExpense(e) { const x = { id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ...e, amount: Math.round(+e.amount || 0) }; s.expenses.push(x); api.save(); return x; },
    removeExpense(id) { s.expenses = s.expenses.filter(x => x.id !== id); api.save(); },
    expenses: (from, to) => s.expenses.filter(e => (!from || e.date >= from) && (!to || e.date <= to)).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
    addJob(j) { s.jobSeq++; const x = { id: 'j' + Date.now().toString(36), no: 'SJ-' + s.jobSeq, date: isoDay(), status: 'received', ...j }; s.jobs.push(x); api.save(); return x; },
    updateJob(id, patch) { const j = s.jobs.find(x => x.id === id); if (j) Object.assign(j, patch); api.save(); return j; },
    addOrder(o) { s.orderSeq++; const x = { id: 'o' + Date.now().toString(36), no: 'WO-' + s.orderSeq, date: isoDay(), status: 'new', designs: [], ...o }; s.orders.push(x); api.save(); return x; },
    updateOrder(id, patch) { const o = s.orders.find(x => x.id === id); if (o) Object.assign(o, patch); api.save(); return o; },
    addDelivery(d) { const x = { id: 'd' + Date.now().toString(36), status: 'scheduled', ...d }; s.deliveries.push(x); api.save(); return x; },
    updateDelivery(id, patch) { const d = s.deliveries.find(x => x.id === id); if (d) Object.assign(d, patch); api.save(); return d; },
    deliveryFor: invId => s.deliveries.find(d => d.invoiceId === invId),
    saveClosing(c) { s.closings = s.closings.filter(x => !(x.date === c.date && x.scope === c.scope)); s.closings.push(c); api.save(); },
    /* quotes */
    addQuote(q) { s.quoteSeq = q.no ? Math.max(s.quoteSeq, parseInt(q.no.split('-')[1]) || 0) : s.quoteSeq + 1; const x = { id: 'q' + Date.now().toString(36), no: q.no || 'QT-' + s.quoteSeq, date: isoDay(), status: 'open', ...q }; s.quotes.push(x); api.save(); return x; },
    updateQuote(id, patch) { const q = s.quotes.find(x => x.id === id); if (q) Object.assign(q, patch); api.save(); return q; },
    /* suppliers and purchases: stock goes up, average cost is kept */
    addSupplier(o) { const x = { id: 'sp' + Date.now().toString(36), ...o }; s.suppliers.push(x); api.save(); return x; },
    purchaseTotal: p => Math.round(p.lines.reduce((a, l) => a + l.qty * l.cost, 0) + (+p.transport || 0)),
    purchaseDue: p => Math.max(0, api.purchaseTotal(p) - p.payments.reduce((a, x) => a + x.amount, 0)),
    addPurchase(p) {
      s.purchaseSeq++;
      const x = { id: 'p' + Date.now().toString(36), no: p.no || 'PO-' + s.purchaseSeq, date: isoDay(), payments: [], note: '', transport: 0, ...p };
      x.lines.forEach(l => { const it = api.item(l.itemId); if (!it || it.service) return; const have = Math.max(0, it.stock); it.cost = Math.round(((have * (it.cost || 0)) + l.qty * l.cost) / ((have + l.qty) || 1)); it.stock = r2(it.stock + l.qty); });
      s.purchases.push(x); api.save(); return x;
    },
    paySupplier(supplierId, amount, method) {
      let left = Math.round(+amount || 0);
      s.purchases.filter(p => p.supplierId === supplierId && api.purchaseDue(p) > 0).sort((a, b) => a.date.localeCompare(b.date)).forEach(p => { if (left <= 0) return; const take = Math.min(left, api.purchaseDue(p)); p.payments.push({ date: isoDay(), amount: take, method: method || 'Cash' }); left -= take; });
      api.save(); return Math.round(+amount || 0) - left;
    },
    /* staff: attendance, advances, wages (every payment is also written as an expense) */
    setAtt(date, staffId, v) { const id = date + '_' + staffId; const a = s.att.find(x => x.id === id); if (a) a.v = v; else s.att.push({ id, date, staffId, v }); api.save(); },
    attOf: (date, staffId) => { const a = s.att.find(x => x.id === date + '_' + staffId); return a ? a.v : null; },
    updateStaff(id, o) { const x = s.staff.find(v => v.id === id); if (x) { Object.assign(x, o); api.save(); } return x; },
    addStaff(o) { const x = { id: 'st' + Date.now().toString(36), active: true, ...o }; s.staff.push(x); api.save(); return x; },
    addStaffTx(o) {
      const p = s.staff.find(x => x.id === o.staffId), x = { id: 'sx' + Date.now().toString(36), date: isoDay(), ...o, amount: Math.round(+o.amount || 0) };
      s.staffTx.push(x);
      s.expenses.push({ id: 'e-' + x.id, date: x.date, biz: p ? p.biz : 'both', cat: 'salary', amount: x.amount, method: x.method, note: (x.type === 'advance' ? 'Advance: ' : 'Wages: ') + (p ? p.name : ''), staffTx: x.id });
      api.save(); return x;
    },
    /* online sync support */
    COLLS: ['items', 'invoices', 'expenses', 'jobs', 'orders', 'deliveries', 'closings', 'quotes', 'suppliers', 'purchases', 'staff', 'att', 'staffTx', 'moves', 'settings', 'custs', 'mistris', 'mpay', 'draws', 'counts', 'log'],
    replaceAll(data) { s = data; api.save(); },
    addItem(o) { const it = { id: 'n' + Date.now(), service: false, wood: 'none', ...o }; s.items.push(it); api.save(); return it; },
    customers(biz) {
      const m = new Map();
      api.invoices(biz).filter(live).forEach(i => {
        const k = i.customer.name; const t = totals(i);
        const c = m.get(k) || { name: k, phone: i.customer.phone, addr: i.customer.addr, count: 0, bought: 0, due: 0, last: i.date };
        c.count++; c.bought += t.total; c.due += t.due; if (!c.phone) c.phone = i.customer.phone; if (!c.nameBn && i.customer.nameBn) { c.nameBn = i.customer.nameBn; c.addrBn = i.customer.addrBn || ''; } m.set(k, c);
      });
      return [...m.values()];
    },
    stats(biz) {
      const today = isoDay(), month = today.slice(0, 7), inv = api.invoices(biz);
      const o = { today: 0, todayN: 0, month: 0, monthN: 0, due: 0, dueN: 0, collectedToday: 0, byMethod: {}, low: [], series: [] };
      inv.forEach(i => {
        const t = totals(i);
        if (i.date === today && live(i)) { o.today += t.total; o.todayN++; }
        if (i.date.startsWith(month) && live(i)) { o.month += t.total; o.monthN++; }
        if (t.due > 0) { o.due += t.due; o.dueN++; }
        i.payments.forEach(p => { if (p.date === today) { o.collectedToday += p.amount; o.byMethod[p.method] = (o.byMethod[p.method] || 0) + p.amount; } });
      });
      o.low = api.items(biz).filter(i => !i.service && i.stock <= i.reorder).sort((a, b) => a.stock / (a.reorder || 1) - b.stock / (b.reorder || 1));
      for (let d = 13; d >= 0; d--) { const day = daysAgo(d); o.series.push({ day, total: inv.filter(i => i.date === day).reduce((s, i) => s + totals(i).total, 0) }); }
      return o;
    }
  };
  return api;
}

/* ---------- invoice artwork: drawn in code so it prints sharp and needs no image files ----------
   ART.head(biz)   picture for the letterhead
   ART.mark(biz)   large faint watermark behind the items
   ART.frieze(biz) strip along the bottom of the invoice
   Lines use currentColor; shapes with class "occ" are filled with the paper colour so front pieces hide the ones behind. */
const ART = (() => {
  const f = n => Math.round(n * 10) / 10;
  const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const P = (pts, close) => 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + (close ? 'Z' : '');
  const L = (x1, y1, x2, y2, sw) => `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke-width="${f(sw)}"/>`;
  const R = (x, y, w, h, sw, occ, rx) => `<rect${occ ? ' class="occ"' : ''} x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx ? ` rx="${rx}"` : ''} stroke-width="${f(sw)}"/>`;
  const C = (cx, cy, r, sw, occ) => `<circle${occ ? ' class="occ"' : ''} cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" stroke-width="${f(sw)}"/>`;
  const dot = (cx, cy, r) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="currentColor" stroke="none"/>`;
  const svg = (vb, body) => `<svg class="art" viewBox="${vb}" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;

  /* timber */
  function logEnd(cx, cy, r0, seed, rings = 5) { // cross-section of a log: bark, off-centre growth rings, pith, drying cracks
    const r = rng(seed * 7919 + 13); r();
    const ph = [r() * 6.28, r() * 6.28, r() * 6.28], ox = (r() - .5) * r0 * .28, oy = (r() - .5) * r0 * .28;
    const ring = (rr, wob) => { const t = rr / r0, pts = []; for (let k = 0; k < 60; k++) { const a = k / 60 * 6.2832, q = rr * (1 + wob * (.6 * Math.sin(3 * a + ph[0]) + .3 * Math.sin(5 * a + ph[1]) + .15 * Math.sin(11 * a + ph[2]))); pts.push([cx + ox * (1 - t) + q * Math.cos(a), cy + oy * (1 - t) + q * Math.sin(a)]); } return P(pts, true); };
    const sw = Math.max(1, r0 * .025);
    let s = `<path class="occ" d="${ring(r0, .025)}" stroke-width="${f(r0 * .09)}"/>`;
    for (let i = rings; i >= 1; i--) s += `<path d="${ring(r0 * .86 * i / rings, .04)}" stroke-width="${f(sw * (i === rings ? 1.25 : .8))}"/>`;
    s += dot(cx + ox, cy + oy, Math.max(1.2, r0 * .035));
    for (let j = 0; j < 2; j++) { const a = r() * 6.28, b = a + (r() - .5) * .12, q = r0 * (.4 + r() * .35); s += L(cx + ox + r0 * .1 * Math.cos(a), cy + oy + r0 * .1 * Math.sin(a), cx + ox + q * Math.cos(b), cy + oy + q * Math.sin(b), sw * .9); }
    return s;
  }
  function blade(cx, cy, r0, n = 36) { // circular saw blade with hooked teeth
    const st = 6.2832 / n, pts = [];
    for (let k = 0; k < n; k++) { const a = k * st; pts.push([cx + r0 * .86 * Math.cos(a), cy + r0 * .86 * Math.sin(a)], [cx + r0 * Math.cos(a + st * .3), cy + r0 * Math.sin(a + st * .3)], [cx + r0 * .9 * Math.cos(a + st * .8), cy + r0 * .9 * Math.sin(a + st * .8)]); }
    let s = `<path d="${P(pts, true)}" stroke-width="1.6"/>` + C(cx, cy, r0 * .45, 1.1) + C(cx, cy, r0 * .11, 1.6);
    for (let k = 0; k < 4; k++) { const a = k * 1.5708 + .5; s += L(cx + r0 * .55 * Math.cos(a), cy + r0 * .55 * Math.sin(a), cx + r0 * .74 * Math.cos(a), cy + r0 * .74 * Math.sin(a), 1.3) + dot(cx + r0 * .755 * Math.cos(a), cy + r0 * .755 * Math.sin(a), 1.8); }
    return s;
  }
  function planks(x, yb, w, n, th = 10) { // stacked sawn boards seen from the end
    let s = '';
    for (let i = 0; i < n; i++) { const y = yb - (i + 1) * th, dx = i % 2 ? 3 : -2; s += R(x + dx, y, w, th - 1.5, 1.2, true, 1) + `<path d="M${f(x + dx + w * .22)} ${f(y + th - 1.5)}A${f(w * .42)} ${f(w * .42)} 0 0 1 ${f(x + dx + w * .78)} ${f(y + th - 1.5)}" stroke-width=".8"/>`; }
    return s;
  }
  /* furniture */
  function panel(x, y, w, h, sw) { const i = Math.min(w, h) * .18; return R(x, y, w, h, sw) + R(x + i, y + i, w - 2 * i, h - 2 * i, sw * .7) + `<path d="M${f(x)} ${f(y)}L${f(x + i)} ${f(y + i)}M${f(x + w)} ${f(y)}L${f(x + w - i)} ${f(y + i)}M${f(x)} ${f(y + h)}L${f(x + i)} ${f(y + h - i)}M${f(x + w)} ${f(y + h)}L${f(x + w - i)} ${f(y + h - i)}" stroke-width="${f(sw * .6)}"/>`; }
  function flower(cx, cy, r, sw) { let s = C(cx, cy, r * .22, sw); for (let k = 0; k < 8; k++) s += `<ellipse cx="${f(cx)}" cy="${f(cy - r * .58)}" rx="${f(r * .16)}" ry="${f(r * .36)}" transform="rotate(${k * 45} ${f(cx)} ${f(cy)})" stroke-width="${f(sw)}"/>`; return s; }
  function door(x, y, w, h, sw = 1.5) { // carved panel door standing in its chowkath
    const fw = w * .08, m = w * .12, iw = w - 2 * m, ah = h * .27;
    let s = `<path d="M${f(x - fw)} ${f(y + h)}V${f(y - fw)}H${f(x + w + fw)}V${f(y + h)}" stroke-width="${f(sw * 1.3)}"/><path d="M${f(x - fw * .45)} ${f(y + h)}V${f(y - fw * .45)}H${f(x + w + fw * .45)}V${f(y + h)}" stroke-width="${f(sw * .6)}"/>`;
    s += R(x, y, w, h, sw, true);
    s += `<path d="M${f(x + m)} ${f(y + m + ah)}V${f(y + m + iw / 2)}A${f(iw / 2)} ${f(iw / 2)} 0 0 1 ${f(x + w - m)} ${f(y + m + iw / 2)}V${f(y + m + ah)}Z" stroke-width="${f(sw * .8)}"/>`;
    s += flower(x + w / 2, y + m + ah * .56, Math.min(ah * .42, iw * .36), sw * .6);
    const py = y + 2 * m + ah, avail = y + h - m * 1.2 - py, ph = (avail - m * .8) / 2, pw = (iw - m * .6) / 2;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) s += panel(x + m + c * (pw + m * .6), py + r * (ph + m * .8), pw, ph, sw * .8);
    return s + dot(x + w - m * .5, y + h * .57, Math.max(1.4, w * .022));
  }
  function almirah(x, y, w, h, sw = 1.3) { // wardrobe: cornice, mirror door, panelled door, drawer
    const c = h * .07, b = h * .06, g = w * .05, dr = h * .13;
    let s = `<path class="occ" d="M${f(x - w * .05)} ${f(y)}H${f(x + w * 1.05)}L${f(x + w)} ${f(y + c)}H${f(x)}Z" stroke-width="${f(sw)}"/>`;
    s += R(x, y + c, w, h - c - b, sw, true) + R(x - w * .03, y + h - b, w * 1.06, b * .55, sw, true);
    s += L(x + w * .08, y + h - b * .45, x + w * .08, y + h, sw) + L(x + w * .92, y + h - b * .45, x + w * .92, y + h, sw);
    const top = y + c + g, dh = h - c - b - 2 * g - dr - g * .6, dw = (w - 2 * g - g * .6) / 2, mi = dw * .16, mx = x + g + mi, my = top + mi, mw = dw - 2 * mi, mh = dh - 2 * mi;
    s += R(x + g, top, dw, dh, sw * .8) + R(mx, my, mw, mh, sw * .6, false, 2) + L(mx + mw * .55, my + mh * .06, mx + mw * .12, my + mh * .26, sw * .6) + L(mx + mw * .85, my + mh * .08, mx + mw * .3, my + mh * .33, sw * .6);
    const rx = x + g + dw + g * .6, pi = dw * .14, ph2 = (dh - 3 * pi) / 2;
    s += R(rx, top, dw, dh, sw * .8) + panel(rx + pi, top + pi, dw - 2 * pi, ph2, sw * .6) + panel(rx + pi, top + 2 * pi + ph2, dw - 2 * pi, ph2, sw * .6);
    s += L(x + g + dw * .9, top + dh * .45, x + g + dw * .9, top + dh * .55, sw * 1.2) + L(rx + dw * .1, top + dh * .45, rx + dw * .1, top + dh * .55, sw * 1.2);
    const dy = top + dh + g * .6;
    return s + R(x + g, dy, w - 2 * g, dr, sw * .8) + L(x + w / 2 - w * .08, dy + dr / 2, x + w / 2 + w * .08, dy + dr / 2, sw * 1.2);
  }
  function chair(x, y, w, h, sw = 1.3) {
    const sy = y + h * .52, lw = w * .1;
    let s = `<path class="occ" d="M${f(x)} ${f(sy)}V${f(y + h * .1)}Q${f(x + w / 2)} ${f(y - h * .06)} ${f(x + w)} ${f(y + h * .1)}V${f(sy)}Z" stroke-width="${f(sw)}"/>`;
    s += `<path d="M${f(x + lw)} ${f(y + h * .17)}Q${f(x + w / 2)} ${f(y + h * .05)} ${f(x + w - lw)} ${f(y + h * .17)}" stroke-width="${f(sw * .7)}"/>`;
    for (let k = 1; k <= 3; k++) { const sx = x + lw + (w - 2 * lw) * k / 4; s += L(sx, y + h * .2, sx, sy - h * .04, sw * .7); }
    s += `<path class="occ" d="M${f(x - w * .07)} ${f(sy)}H${f(x + w * 1.07)}L${f(x + w * 1.02)} ${f(sy + h * .09)}H${f(x - w * .02)}Z" stroke-width="${f(sw)}"/>`;
    return s + R(x, sy + h * .09, lw, h * .39, sw, true) + R(x + w - lw, sy + h * .09, lw, h * .39, sw, true) + L(x + lw, y + h * .86, x + w - lw, y + h * .86, sw * .8);
  }
  function khat(x, y, w, h, sw = 1.3) { // bed with carved headboard, turned posts, pillows
    const pw = w * .045, hb = y + h * .14, my = y + h * .56;
    let s = R(x, hb, pw, y + h - hb, sw, true) + R(x + w - pw, hb, pw, y + h - hb, sw, true) + C(x + pw / 2, hb - pw * .7, pw * .7, sw, true) + C(x + w - pw / 2, hb - pw * .7, pw * .7, sw, true);
    s += `<path class="occ" d="M${f(x + pw)} ${f(my)}V${f(y + h * .26)}C${f(x + w * .25)} ${f(y + h * .26)} ${f(x + w * .35)} ${f(y + h * .04)} ${f(x + w / 2)} ${f(y + h * .04)}C${f(x + w * .65)} ${f(y + h * .04)} ${f(x + w * .75)} ${f(y + h * .26)} ${f(x + w - pw)} ${f(y + h * .26)}V${f(my)}Z" stroke-width="${f(sw)}"/>`;
    s += flower(x + w / 2, y + h * .3, h * .14, sw * .6) + panel(x + w * .12, y + h * .31, w * .2, h * .19, sw * .6) + panel(x + w * .68, y + h * .31, w * .2, h * .19, sw * .6);
    s += R(x + pw * .6, my, w - pw * 1.2, h * .15, sw, true, 4);
    s += `<path class="occ" d="M${f(x + w * .14)} ${f(my + 1)}q${f(w * .14)} ${f(-h * .1)} ${f(w * .28)} 0Z" stroke-width="${f(sw * .8)}"/><path class="occ" d="M${f(x + w * .58)} ${f(my + 1)}q${f(w * .14)} ${f(-h * .1)} ${f(w * .28)} 0Z" stroke-width="${f(sw * .8)}"/>`;
    return s + R(x + pw, my + h * .15, w - 2 * pw, h * .1, sw, true);
  }
  function dining(x, y, w, h, sw = 1.3) {
    const ty = y + h * .44;
    let s = chair(x, y + h * .2, w * .17, h * .8, sw) + chair(x + w * .83, y + h * .2, w * .17, h * .8, sw);
    s += R(x + w * .15, ty, w * .7, h * .06, sw, true) + R(x + w * .19, ty + h * .06, w * .62, h * .07, sw * .8, true);
    s += R(x + w * .21, ty + h * .13, w * .035, y + h - ty - h * .13, sw, true) + R(x + w * .755, ty + h * .13, w * .035, y + h - ty - h * .13, sw, true);
    return s + `<path class="occ" d="M${f(x + w * .42)} ${f(ty)}q${f(w * .08)} ${f(-h * .2)} ${f(w * .16)} 0Z" stroke-width="${f(sw * .8)}"/>` + dot(x + w * .46, ty - h * .1, 2) + dot(x + w * .5, ty - h * .13, 2) + dot(x + w * .54, ty - h * .1, 2);
  }
  function showcase(x, y, w, h, sw = 1.3) { // glass cabinet with shelves of plates and cups
    const c = h * .06, b = h * .07;
    let s = `<path class="occ" d="M${f(x - w * .05)} ${f(y)}H${f(x + w * 1.05)}L${f(x + w)} ${f(y + c)}H${f(x)}Z" stroke-width="${f(sw)}"/>` + R(x, y + c, w, h - c, sw, true) + L(x, y + h - b, x + w, y + h - b, sw);
    const ih = h - c - b, g = w * .07;
    for (let k = 1; k < 3; k++) s += L(x + g, y + c + ih * k / 3, x + w - g, y + c + ih * k / 3, sw * .7);
    s += L(x + w / 2, y + c + g * .6, x + w / 2, y + h - b - g * .6, sw * .7);
    for (let k = 0; k < 3; k++) { const sy = y + c + ih * (k + 1) / 3; s += `<ellipse cx="${f(x + w * .28)}" cy="${f(sy - ih * .1)}" rx="${f(w * .12)}" ry="${f(ih * .08)}" stroke-width="${f(sw * .6)}"/>` + R(x + w * .62, sy - ih * .16, w * .1, ih * .14, sw * .6) + R(x + w * .76, sy - ih * .12, w * .08, ih * .1, sw * .6); }
    return s + L(x + w * .1, y + c + ih * .12, x + w * .2, y + c + ih * .02, sw * .5) + L(x + w * .6, y + c + ih * .45, x + w * .75, y + c + ih * .3, sw * .5);
  }
  function chowkath(x, y, w, h, sw = 1.5) { // door frame with corner blocks and plinths
    const fw = w * .16;
    let s = `<path class="occ" d="M${f(x)} ${f(y + h)}V${f(y)}H${f(x + w)}V${f(y + h)}H${f(x + w - fw)}V${f(y + fw)}H${f(x + fw)}V${f(y + h)}Z" stroke-width="${f(sw)}"/>`;
    s += L(x + fw / 2, y + fw, x + fw / 2, y + h - fw * 1.3, sw * .6) + L(x + w - fw / 2, y + fw, x + w - fw / 2, y + h - fw * 1.3, sw * .6) + L(x + fw, y + fw / 2, x + w - fw, y + fw / 2, sw * .6);
    s += R(x, y, fw, fw, sw * .7) + C(x + fw / 2, y + fw / 2, fw * .28, sw * .6) + R(x + w - fw, y, fw, fw, sw * .7) + C(x + w - fw / 2, y + fw / 2, fw * .28, sw * .6);
    return s + R(x, y + h - fw * 1.3, fw, fw * 1.3, sw * .7) + R(x + w - fw, y + h - fw * 1.3, fw, fw * 1.3, sw * .7);
  }
  function dressing(x, y, w, h, sw = 1.4) { // oval mirror on posts over a chest of drawers
    const by = y + h * .5, mx = x + w / 2, my = y + h * .25, rx = w * .27, ry = h * .23;
    let s = L(x + w * .2, y + h * .2, x + w * .2, by, sw) + L(x + w * .8, y + h * .2, x + w * .8, by, sw);
    s += `<ellipse class="occ" cx="${f(mx)}" cy="${f(my)}" rx="${f(rx)}" ry="${f(ry)}" stroke-width="${f(sw)}"/><ellipse cx="${f(mx)}" cy="${f(my)}" rx="${f(rx * .82)}" ry="${f(ry * .86)}" stroke-width="${f(sw * .6)}"/>`;
    s += L(mx - rx * .35, my - ry * .5, mx - rx * .65, my - ry * .05, sw * .5) + L(mx - rx * .1, my - ry * .6, mx - rx * .5, my + ry * .12, sw * .5);
    s += R(x - w * .03, by - h * .04, w * 1.06, h * .04, sw, true) + R(x, by, w, h * .38, sw, true);
    const g = w * .04, colw = (w - 4 * g) / 3, ih = h * .38 - 2 * g, top = by + g, hh = (ih - g) / 2;
    for (let c = 0; c < 3; c++) { const cx0 = x + g + c * (colw + g);
      s += c === 1 ? panel(cx0, top, colw, ih, sw * .6) + dot(cx0 + colw * .84, top + ih / 2, 1.5)
        : R(cx0, top, colw, hh, sw * .7) + R(cx0, top + hh + g, colw, hh, sw * .7) + dot(cx0 + colw / 2, top + hh / 2, 1.5) + dot(cx0 + colw / 2, top + hh * 1.5 + g, 1.5); }
    return s + R(x + w * .04, by + h * .38, w * .05, h * .12, sw, true) + R(x + w * .91, by + h * .38, w * .05, h * .12, sw, true);
  }
  function sofa(x, y, w, h, sw = 1.4) { // three-seater, front view
    const aw = w * .11, cw = (w - 2 * aw - w * .04) / 3;
    let s = R(x + aw * .6, y, w - aw * 1.2, h * .6, sw, true, 10);
    for (let k = 0; k < 3; k++) s += R(x + aw + w * .01 + k * (cw + w * .01), y + h * .1, cw, h * .42, sw * .7, true, 8);
    s += R(x + aw * .8, y + h * .5, w - aw * 1.6, h * .2, sw, true, 6);
    for (let k = 1; k < 3; k++) s += L(x + aw + (w - 2 * aw) * k / 3, y + h * .52, x + aw + (w - 2 * aw) * k / 3, y + h * .68, sw * .7);
    s += R(x, y + h * .3, aw, h * .52, sw, true, 8) + R(x + w - aw, y + h * .3, aw, h * .52, sw, true, 8);
    return s + R(x + aw * .5, y + h * .7, w - aw, h * .12, sw, true, 3) + R(x + w * .08, y + h * .82, w * .04, h * .18, sw, true) + R(x + w * .88, y + h * .82, w * .04, h * .18, sw, true);
  }
  /* compositions (built once) */
  const memo = {};
  const once = (k, fn) => memo[k] || (memo[k] = fn());
  const heads = {
    timber: () => svg('0 0 240 150', blade(178, 58, 54) + [[34, 124, 25, 3], [84, 124, 25, 7], [134, 124, 25, 11], [59, 82, 24, 5], [109, 82, 24, 9], [84, 41, 23, 13]].map(a => logEnd(a[0], a[1], a[2], a[3], 6)).join('') + planks(166, 149, 66, 4, 10) + L(2, 149.5, 238, 149.5, 1.4)),
    furniture: () => svg('0 0 240 150', door(16, 10, 62, 139) + almirah(102, 30, 78, 119) + chair(170, 79, 54, 70) + L(2, 149.5, 238, 149.5, 1.4))
  };
  const marks = {
    timber: () => svg('0 0 400 400', logEnd(200, 200, 180, 21, 13)),
    furniture: () => svg('0 0 300 540', door(36, 30, 228, 510, 3))
  };
  const friezes = {
    timber: () => {
      const r = rng(4242); let s = '', x = 6, n = 0;
      while (x < 780) {
        if (r() < .2 && x < 720) { const w = 50 + r() * 14; s += planks(x, 89, w, 3 + Math.floor(r() * 4), 10); x += w + 10; }
        else { const R0 = 14 + r() * 22; if (x + 2 * R0 > 796) break; s += logEnd(x + R0, 89 - R0, R0, 31 + n++ * 17, 4); x += 2 * R0 + 3; }
      }
      return svg('0 0 800 92', s + L(0, 89.5, 800, 89.5, 1.2));
    },
    furniture: () => svg('0 0 800 104', khat(12, 13, 190, 88) + chair(222, 31, 46, 70) + dining(290, 23, 170, 78) + almirah(484, 5, 82, 96) + showcase(590, 9, 66, 92) + door(690, 18, 44, 83, 1.3) + chair(752, 37, 40, 64) + L(0, 101.5, 800, 101.5, 1.2))
  };
  const items = {
    door: () => svg('0 0 120 160', door(32, 14, 56, 140, 2)),
    chowkath: () => svg('0 0 120 160', chowkath(28, 10, 64, 146, 2)),
    khat: () => svg('0 0 220 130', khat(14, 14, 192, 106, 2)),
    almirah: () => svg('0 0 140 160', almirah(30, 10, 80, 144, 2)),
    dressing: () => svg('0 0 140 160', dressing(26, 8, 88, 148, 2)),
    dining: () => svg('0 0 220 120', dining(10, 14, 200, 100, 2)),
    sofa: () => svg('0 0 220 120', sofa(12, 18, 196, 96, 2)),
    showcase: () => svg('0 0 120 160', showcase(30, 10, 60, 146, 2)),
    chair: () => svg('0 0 120 160', chair(30, 26, 60, 124, 2)),
    blade: () => svg('0 0 140 140', blade(70, 70, 60, 40)),
    logs: () => svg('0 0 160 120', [[30, 96, 22, 3], [76, 96, 22, 7], [122, 96, 22, 11], [53, 58, 21, 5], [99, 58, 21, 9], [76, 22, 20, 13]].map(a => logEnd(a[0], a[1], a[2], a[3], 5)).join(''))
  };
  return {
    item: kind => once('i' + kind, items[kind] || items.almirah),
    head: biz => once('h' + biz, heads[biz]),
    mark: biz => once('m' + biz, marks[biz]),
    frieze: biz => once('f' + biz, friezes[biz])
  };
})();

/* ---------- English ⇄ Bangla for names, addresses and notes ----------
   toBangla(): English words become Bangla (a dictionary of common names, places and trade words first,
   then a phonetic guess like Avro). Bangla words and symbols stay as they are. Digits become Bangla digits.
   toEnglish(): the reverse, used when an old Bangla invoice is shown in English. */
const TR_DICT = (() => {
  const src = `md.:মোঃ md:মোঃ mohammad:মোহাম্মদ mohammed:মোহাম্মদ muhammad:মুহাম্মদ mohd:মোহাম্মদ mst:মোছাঃ mrs:মিসেস mr:মিস্টার dr:ডাঃ sk:শেখ sheikh:শেখ shekh:শেখ haji:হাজী alhaj:আলহাজ্ব
abdul:আব্দুল abdur:আব্দুর abu:আবু al:আল rahman:রহমান rahim:রহিম karim:করিম islam:ইসলাম hossain:হোসেন hosen:হোসেন hussain:হোসাইন hasan:হাসান hassan:হাসান ahmed:আহমেদ ahmad:আহমদ ali:আলী khan:খান
mia:মিয়া miah:মিয়া mollah:মোল্লা molla:মোল্লা sarker:সরকার sarkar:সরকার chowdhury:চৌধুরী chowdhuri:চৌধুরী bhuiyan:ভূঁইয়া bhuiya:ভূঁইয়া talukder:তালুকদার howlader:হাওলাদার
uddin:উদ্দিন ullah:উল্লাহ alam:আলম amin:আমিন aminul:আমিনুল aziz:আজিজ babu:বাবু bashar:বাশার faruk:ফারুক farooq:ফারুক habib:হাবিব hafiz:হাফিজ hanif:হানিফ harun:হারুন helal:হেলাল
iqbal:ইকবাল jamal:জামাল jahangir:জাহাঙ্গীর kamal:কামাল kabir:কবির kalam:কালাম liton:লিটন mamun:মামুন masud:মাসুদ mizan:মিজান mizanur:মিজানুর monir:মনির mostafa:মোস্তফা mustafa:মোস্তফা
nur:নূর nurul:নুরুল rafiq:রফিক rafiqul:রফিকুল rashed:রাশেদ rashid:রশিদ rubel:রুবেল saiful:সাইফুল salam:সালাম selim:সেলিম shahidul:শহিদুল shahid:শহিদ shafiq:শফিক shafiqul:শফিকুল
sohel:সোহেল sumon:সুমন tarek:তারেক tareq:তারেক wahid:ওয়াহিদ yusuf:ইউসুফ zakir:জাকির jakir:জাকির zahid:জাহিদ apel:আপেল anwar:আনোয়ার anowar:আনোয়ার akbar:আকবর alamgir:আলমগীর
delwar:দেলোয়ার emon:ইমন jewel:জুয়েল kawsar:কাওসার kaiser:কায়সার mahbub:মাহবুব mahmud:মাহমুদ mokbul:মকবুল nasir:নাসির nazrul:নজরুল raju:রাজু rana:রানা ripon:রিপন robiul:রবিউল
shamim:শামীম shakil:শাকিল shohag:সোহাগ sujon:সুজন tanvir:তানভীর titu:টিটু kamrul:কামরুল mosharraf:মোশাররফ belal:বেলাল bulbul:বুলবুল hridoy:হৃদয় rakib:রাকিব sabbir:সাব্বির
akter:আক্তার akhter:আক্তার aktar:আক্তার begum:বেগম khatun:খাতুন nasrin:নাসরিন sultana:সুলতানা shirin:শিরিন fatema:ফাতেমা fatima:ফাতিমা ayesha:আয়েশা rina:রিনা rokeya:রোকেয়া
salma:সালমা shapla:শাপলা nazma:নাজমা nazneen:নাজনীন parvin:পারভীন parveen:পারভীন rahima:রহিমা rojina:রোজিনা mitu:মিতু moni:মনি mim:মিম jannat:জান্নাত jesmin:জেসমিন jasmin:জেসমিন
lipi:লিপি popy:পপি ruma:রুমা shila:শিলা sumi:সুমি tania:তানিয়া
builders:বিল্ডার্স builder:বিল্ডার furniture:ফার্নিচার house:হাউস traders:ট্রেডার্স trading:ট্রেডিং enterprise:এন্টারপ্রাইজ enterprises:এন্টারপ্রাইজ store:স্টোর stores:স্টোর shop:শপ
timber:টিম্বার saw:স' mill:মিল door:ডোর and:এন্ড construction:কনস্ট্রাকশন constructions:কনস্ট্রাকশন engineering:ইঞ্জিনিয়ারিং company:কোম্পানি co:কোং ltd:লিঃ limited:লিমিটেড
corporation:কর্পোরেশন brothers:ব্রাদার্স bros:ব্রাদার্স sons:সন্স hardware:হার্ডওয়্যার decor:ডেকর interior:ইন্টেরিয়র interiors:ইন্টেরিয়র design:ডিজাইন developers:ডেভেলপার্স
properties:প্রপার্টিজ mosque:মসজিদ masjid:মসজিদ madrasa:মাদ্রাসা school:স্কুল college:কলেজ customer:কাস্টমার
road:রোড rd:রোড no:নং village:গ্রাম vill:গ্রাম gram:গ্রাম post:পোস্ট upazila:উপজেলা thana:থানা district:জেলা bazar:বাজার bazaar:বাজার para:পাড়া nagar:নগর market:মার্কেট mor:মোড় more:মোড়
sadar:সদর east:পূর্ব west:পশ্চিম north:উত্তর south:দক্ষিণ dhaka:ঢাকা narayanganj:নারায়ণগঞ্জ rupganj:রূপগঞ্জ tarabo:তারাব bhulta:ভুলতা kanchan:কাঞ্চন demra:ডেমরা murapara:মুড়াপাড়া
chanpara:চনপাড়া chonpara:চনপাড়া gazipur:গাজীপুর narsingdi:নরসিংদী sonargaon:সোনারগাঁও siddhirganj:সিদ্ধিরগঞ্জ araihazar:আড়াইহাজার bandar:বন্দর fatullah:ফতুল্লা jatrabari:যাত্রাবাড়ী
mirpur:মিরপুর uttara:উত্তরা badda:বাড্ডা rampura:রামপুরা kaliganj:কালীগঞ্জ bottola:বটতলা chittagong:চট্টগ্রাম chattogram:চট্টগ্রাম sylhet:সিলেট khulna:খুলনা rajshahi:রাজশাহী
barisal:বরিশাল rangpur:রংপুর comilla:কুমিল্লা cumilla:কুমিল্লা mymensingh:ময়মনসিংহ
delivery:ডেলিভারি friday:শুক্রবার saturday:শনিবার sunday:রবিবার monday:সোমবার tuesday:মঙ্গলবার wednesday:বুধবার thursday:বৃহস্পতিবার balance:ব্যালেন্স advance:অগ্রিম order:অর্ডার
on:অন in:ইন to:টু by:বাই of:অফ the:দ্য with:উইথ near:নিয়ার jamuna:যমুনা padma:পদ্মা meghna:মেঘনা chandra:চন্দ্র kumar:কুমার das:দাস saha:সাহা paul:পাল ghosh:ঘোষ roy:রায় dey:দে
pcs:পিস pc:পিস piece:পিস pieces:পিস log:গোল কাঠ logs:গোল কাঠ girth:বেড় cft:ঘনফুট ft:ফুট feet:ফুট inch:ইঞ্চি set:সেট walk-in:নগদ
deliver:ডেলিভার after:আফটার before:বিফোর prayer:নামাজ asr:আসর johor:জোহর zuhr:জোহর maghrib:মাগরিব magrib:মাগরিব isha:এশা fajr:ফজর jumma:জুমা jummah:জুমা
plane:প্লেন polish:পলিশ both:দুই side:পাশ sides:পাশ colour:কালার color:কালার size:সাইজ please:প্লিজ call:কল phone:ফোন today:আজ tomorrow:আগামীকাল morning:সকাল
afternoon:বিকেল evening:সন্ধ্যা night:রাত paid:পরিশোধিত due:বাকি glass:গ্লাস lock:লক handle:হ্যান্ডেল finish:ফিনিশ varnish:বার্নিশ lacquer:বার্নিশ paint:রং white:সাদা
black:কালো brown:বাদামি half:হাফ extra:এক্সট্রা free:ফ্রি fitting:ফিটিং install:ফিটিং truck:ট্রাক van:ভ্যান pickup:পিকআপ rickshaw:রিকশা floor:তলা flat:ফ্ল্যাট
building:বিল্ডিং stairs:সিঁড়ি wood:কাঠ teak:সেগুন segun:সেগুন mahogany:মেহগনি mehogoni:মেহগনি plank:তক্তা board:বোর্ড beam:বিম frame:ফ্রেম window:জানালা bed:খাট
khat:খাট almirah:আলমারি almari:আলমারি table:টেবিল chair:চেয়ার sofa:সোফা showcase:শোকেস dressing:ড্রেসিং dining:ডাইনিং cut:কাটা cutting:কাটিং ready:রেডি urgent:জরুরি
day:দিন days:দিন week:সপ্তাহ new:নতুন same:একই dark:ডার্ক light:লাইট doors:ডোর windows:জানালা chairs:চেয়ার tables:টেবিল`;
  const d = {}; src.split(/\s+/).forEach(p => { const k = p.indexOf(':'); if (k > 0) { const key = p.slice(0, k); if (!(key in d)) d[key] = p.slice(k + 1).normalize('NFC'); } });
  return d;
})();
const TR_ABBR = new Set(['md', 'mst', 'mrs', 'mr', 'dr', 'sk', 'rd', 'vill', 'co', 'ltd', 'no']);
const TR_REV = (() => { const r = { 'মোঃ': 'Md.', 'মোছাঃ': 'Mst.' }; for (const [k, v] of Object.entries(TR_DICT)) if (!(v in r) && !k.endsWith('.')) r[v] = k; return r; })();
const hasLatin = s => /[A-Za-z]/.test(s || '');
const hasBangla = s => /[ঀ-৿]/.test(s || '');
const TV = [['ee', 'ঈ', 'ী'], ['oo', 'উ', 'ু'], ['ou', 'ঔ', 'ৌ'], ['ow', 'ঔ', 'ৌ'], ['oi', 'ঐ', 'ৈ'], ['ai', 'আই', 'াই'], ['au', 'আউ', 'াউ'], ['ei', 'এই', 'েই'], ['a', 'আ', 'া'], ['e', 'এ', 'ে'], ['i', 'ই', 'ি'], ['o', 'অ', ''], ['u', 'উ', 'ু']];
const TC = [['chh', 'ছ'], ['kh', 'খ'], ['gh', 'ঘ'], ['ch', 'চ'], ['jh', 'ঝ'], ['th', 'থ'], ['dh', 'ধ'], ['ph', 'ফ'], ['bh', 'ভ'], ['sh', 'শ'], ['k', 'ক'], ['g', 'গ'], ['c', 'ক'], ['j', 'জ'], ['z', 'জ'], ['t', 'ত'], ['d', 'দ'], ['n', 'ন'], ['p', 'প'], ['f', 'ফ'], ['b', 'ব'], ['v', 'ভ'], ['m', 'ম'], ['r', 'র'], ['l', 'ল'], ['s', 'স'], ['h', 'হ'], ['q', 'ক'], ['x', 'ক্স']];
const TJ = new Set('k-t k-k k-s k-r k-l g-r g-l g-g p-r p-l p-t p-p b-r b-l b-d b-b t-r t-t d-r d-d sh-r sh-t s-t s-k s-p s-th s-r n-d n-t n-th n-dh n-n m-p m-b m-m l-l ch-ch j-j f-r bh-r dh-r th-r'.split(' '));
function phon(w) { // phonetic guess for one lowercase English word
  let out = '', i = 0, prev = null;
  const isV = ch => !!ch && 'aeiou'.includes(ch);
  while (i < w.length) {
    const rest = w.slice(i);
    if (rest.startsWith('ng')) { if (isV(w[i + 2])) { out += 'ঙ্গ'; prev = 'g'; } else { out += 'ং'; prev = null; } i += 2; continue; }
    const v = TV.find(([l]) => rest.startsWith(l));
    if (v) { out += prev ? (v[0] === 'o' && i + 1 === w.length ? 'ো' : v[2]) : (v[0] === 'o' ? 'ও' : v[1]); prev = null; i += v[0].length; continue; }
    if (rest[0] === 'y') {
      if (prev && i + 1 === w.length) { out += 'ি'; prev = null; }
      else if (prev) { out += '্য'; prev = 'y'; }
      else if (i === 0) { if (rest[1] === 'a') { out += 'ইয়া'; i += 2; prev = null; continue; } out += 'ই'; prev = null; }
      else { out += 'য়'; prev = 'y'; }
      i++; continue;
    }
    if (rest[0] === 'w') { if (isV(rest[1])) { out += 'ওয়'; prev = 'w'; } else { out += 'ও'; prev = null; } i++; continue; }
    const c = TC.find(([l]) => rest.startsWith(l));
    if (c) {
      const next = w[i + c[0].length];
      if (c[0] === 'r' && next && !isV(next) && next !== 'y' && next !== 'r' && next !== 'h') { out += 'র্'; prev = null; i++; continue; }
      if (prev) {
        if (prev === 'n' && ['j', 'ch', 'k'].includes(c[0])) out = out.slice(0, -1) + (c[0] === 'k' ? 'ঙ' : 'ঞ') + '্';
        else if (TJ.has(prev + '-' + c[0])) out += '্';
      }
      out += c[1]; prev = c[0]; i += c[0].length; continue;
    }
    out += rest[0]; prev = null; i++;
  }
  return out;
}
function toBangla(s) {
  if (!s) return '';
  return String(s).replace(/[A-Za-z][A-Za-z'-]*\.?/g, tok => {
    const dot = tok.endsWith('.'), base = (dot ? tok.slice(0, -1) : tok).toLowerCase();
    const bn = TR_DICT[base + '.'] || TR_DICT[base] || base.split('-').map(p => TR_DICT[p] || phon(p.replace(/'/g, ''))).join('-');
    return bn + (dot && !TR_ABBR.has(base) && !bn.endsWith('ঃ') ? '.' : '');
  }).replace(/ & /g, ' এন্ড ').replace(/[0-9]/g, d => BN_DIGITS[d]);
}
const RC = { 'ক': 'k', 'খ': 'kh', 'গ': 'g', 'ঘ': 'gh', 'ঙ': 'ng', 'চ': 'ch', 'ছ': 'chh', 'জ': 'j', 'ঝ': 'jh', 'ঞ': 'n', 'ট': 't', 'ঠ': 'th', 'ড': 'd', 'ঢ': 'dh', 'ণ': 'n', 'ত': 't', 'থ': 'th', 'দ': 'd', 'ধ': 'dh', 'ন': 'n', 'প': 'p', 'ফ': 'f', 'ব': 'b', 'ভ': 'bh', 'ম': 'm', 'য': 'j', 'র': 'r', 'ল': 'l', 'শ': 'sh', 'ষ': 'sh', 'স': 's', 'হ': 'h', 'ৎ': 't', 'R': 'r', 'Y': 'y' };
const RV = { 'অ': 'o', 'আ': 'a', 'ই': 'i', 'ঈ': 'i', 'উ': 'u', 'ঊ': 'u', 'ঋ': 'ri', 'এ': 'e', 'ঐ': 'oi', 'ও': 'o', 'ঔ': 'ou' };
const RK = { 'া': 'a', 'ি': 'i', 'ী': 'i', 'ু': 'u', 'ূ': 'u', 'ৃ': 'ri', 'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou' };
function roman(w) { // romanise one Bangla word
  const ch = [...w.normalize('NFD').replace(/[ডঢ]়/g, 'R').replace(/য়/g, 'Y')];
  let out = '', vowelBefore = false, joined = false;
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i], n = ch[i + 1];
    if (RC[c] !== undefined) {
      out += c === 'য' && joined ? 'y' : RC[c]; joined = false;
      if (n === '্') { i++; vowelBefore = false; joined = true; continue; }
      if (n !== undefined && RK[n] !== undefined) continue;
      if (n === 'ং' || n === 'ঃ' || n === 'ঁ') { out += 'a'; vowelBefore = true; continue; }
      if (n !== undefined && RC[n] !== undefined) { const nextVowel = RK[ch[i + 2]] !== undefined; if (i === 0 || !vowelBefore || !nextVowel) { out += 'a'; vowelBefore = true; } else vowelBefore = false; continue; }
      vowelBefore = false; continue;
    }
    if (RK[c] !== undefined || RV[c] !== undefined) { out += RK[c] ?? RV[c]; vowelBefore = true; continue; }
    if (c === 'ং') { out += 'ng'; vowelBefore = false; continue; }
    if (c === 'ঃ') { out += 'h'; continue; }
    if (c === 'ঁ' || c === '্' || c === '়') continue;
    const dg = BN_DIGITS.indexOf(c); out += dg >= 0 ? dg : c;
  }
  return out;
}
const capWords = s => s.replace(/(^|[\s(\-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
function toEnglish(s) {
  if (!s) return '';
  return String(s).normalize('NFC').replace(/[ঀ-৿]+/g, w => /^[০-৯]+$/.test(w) ? fromBn(w) : (TR_REV[w] ? capWords(TR_REV[w]) : capWords(roman(w)))).replace(/।/g, '.');
}
