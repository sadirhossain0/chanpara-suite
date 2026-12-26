#!/usr/bin/env node
/* Chanpara office computer program
   1. Keeps a tidy "Chanpara Backup" folder up to date with everything in the online database:
      invoices, customers and dues, stock, saw jobs, deliveries, staff (with NID photos), expenses, purchases, activity log.
      It checks every few seconds, so a sale, a payment or someone signing in shows up in the folder almost at once.
      Put the folder inside your Google Drive or Proton Drive folder and their desktop app copies every change to the cloud.
   2. Serves the app to phones and computers on the shop Wi-Fi at http://<this computer>:8080
   Needs Node.js 18 or newer. No other installs. Settings are in config.json next to this file. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm'), os = require('os');
const HERE = __dirname, CFG_FILE = path.join(HERE, 'config.json');
if (!fs.existsSync(CFG_FILE)) { fs.copyFileSync(path.join(HERE, 'config.example.json'), CFG_FILE); console.log('Made config.json. Fill in your online database details and the backup folder, then start again.'); process.exit(0); }
const CFG = JSON.parse(fs.readFileSync(CFG_FILE, 'utf8'));
const OUT = path.resolve(CFG.folder || path.join(HERE, 'Chanpara Backup'));
const POLL = Math.max(5, +CFG.pollSeconds || 10) * 1000;
const APP_FILE = path.resolve(HERE, CFG.appFile || '../chanpara-suite.html');

/* the app's own money maths, so totals and dues in the folder match the app exactly */
const ctx = { console, Intl, Math, Date, JSON, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.resolve(HERE, CFG.coreFile || '../src/core.js'), 'utf8') + '\n;this.totals = totals; this.BIZ = BIZ;', ctx);
const { totals, BIZ } = ctx;

/* ---------- small helpers ---------- */
const log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);
const safe = s => String(s == null ? '' : s).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'unnamed';
const bizDir = b => b === 'furniture' ? 'Door & Furniture' : b === 'timber' ? 'Timber & Saw Mill' : 'Both businesses';
const month = d => String(d || '').slice(0, 7) || 'no-date';
const csvCell = v => { const s = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = (head, rows) => '﻿' + [head, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n'; // the mark at the start lets Excel read Bangla correctly
function put(rel, data) { // write only when the content changed, through a temporary file so a cloud app never uploads half a file
  const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true });
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  try { if (fs.readFileSync(f).equals(buf)) return false; } catch (e) {}
  fs.writeFileSync(f + '.tmp', buf); fs.renameSync(f + '.tmp', f); return true;
}
function drop(rel) { try { fs.unlinkSync(path.join(OUT, rel)); } catch (e) {} }

/* ---------- online database ---------- */
let session = null;
async function api(p, opt = {}) {
  if (!session || Date.now() > session.until) await signIn();
  const r = await fetch(CFG.supabaseUrl + p, { method: opt.method || 'GET', headers: { apikey: CFG.anonKey, Authorization: 'Bearer ' + session.token, 'Content-Type': 'application/json' }, body: opt.body ? JSON.stringify(opt.body) : undefined });
  if (r.status === 401) { session = null; throw new Error('signed out, will sign in again'); }
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 200));
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
async function signIn() {
  const r = await fetch(CFG.supabaseUrl + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: CFG.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: CFG.email, password: CFG.password }) });
  const j = await r.json(); if (!r.ok) throw new Error('could not sign in: ' + (j.error_description || j.msg || r.status));
  session = { token: j.access_token, until: Date.now() + (j.expires_in - 120) * 1000 }; log('signed in to the online database as', CFG.email);
}

/* ---------- local copy of every record, so only what changed is rewritten ---------- */
const STATE = path.join(OUT, '_data', 'state.json');
let db = { since: null, recs: {}, files: {} };
try { db = JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch (e) {}
const all = coll => Object.values(db.recs).filter(r => r.coll === coll && !r.deleted).map(r => r.data);

async function pull() {
  const changed = [];
  for (;;) {
    const q = '/rest/v1/records?select=coll,id,data,deleted,updated_at&order=updated_at.asc&limit=1000' + (db.since ? '&updated_at=gt.' + encodeURIComponent(db.since) : '');
    const rows = await api(q); if (!rows || !rows.length) break;
    for (const r of rows) { db.recs[r.coll + ':' + r.id] = r; changed.push(r); db.since = r.updated_at; }
    if (rows.length < 1000) break;
  }
  return changed;
}

/* ---------- writing the folder ---------- */
const human = (title, pairs) => title + '\r\n' + '='.repeat(title.length) + '\r\n' + pairs.filter(p => p[1] !== '' && p[1] != null).map(([k, v]) => k + ': ' + v).join('\r\n') + '\r\n';
const tk = n => '৳' + Math.round(+n || 0).toLocaleString('en-IN');
const where = { // which file each kind of record goes into
  invoices: d => `${bizDir(d.biz)}/Invoices/${month(d.date)}/${safe(d.no)} - ${safe(d.customer && d.customer.name)}`,
  quotes: d => `${bizDir(d.biz)}/Quotes/${month(d.date)}/${safe(d.no)} - ${safe(d.customer && d.customer.name)}`,
  jobs: d => `Timber & Saw Mill/Saw jobs/${month(d.date || d.in)}/${safe(d.no)} - ${safe(d.customer && d.customer.name)}`,
  orders: d => `Door & Furniture/Work orders/${safe(d.no)} - ${safe(d.title)}`,
  deliveries: d => `Deliveries/${month(d.date)}/${safe(d.date)} ${safe(d.id)}`,
  staff: d => `Staff/${safe(d.name)}/profile`,
  suppliers: d => `Suppliers/${safe(d.name)}`,
  custs: d => `Customers/${safe(d.name)} ${safe(d.phone)}`,
  mistris: d => `Mistri/${safe(d.name)}`,
  loads: d => `Log book/${month(d.date)}/${safe(d.date)} ${safe(d.truck || d.supplier || d.id)}`,
};
function writeRecord(r) {
  const fn = where[r.coll]; if (!fn) return;
  const base = fn(r.data || {}); const was = db.files[r.coll + ':' + r.id];
  if (r.deleted) { if (was) { drop(was + '.json'); drop(was + '.txt'); delete db.files[r.coll + ':' + r.id]; } return; }
  if (was && was !== base) { drop(was + '.json'); drop(was + '.txt'); }
  db.files[r.coll + ':' + r.id] = base;
  put(base + '.json', JSON.stringify(r.data, null, 2));
  if (r.coll === 'invoices') { const d = r.data, x = totals(d);
    put(base + '.txt', human(`${d.no} · ${bizDir(d.biz)}`, [['Date', d.date + (d.time ? ' ' + d.time : '')], ['Customer', d.customer.name], ['Mobile', d.customer.phone], ['Address', d.customer.address],
      ...d.lines.map((l, i) => [`Item ${i + 1}`, `${l.en || l.bn} · ${l.qty} ${l.unit || ''} × ${tk(l.rate)} = ${tk(l.qty * l.rate)}`]), ['Total', tk(x.total)], ['Paid', tk(x.paid)], ['Due', tk(x.due)], ['Status', d.cancelled ? 'CANCELLED' : x.status],
      ...d.payments.map((p, i) => [`Payment ${i + 1}`, `${p.date} · ${p.method} · ${tk(p.amount)}${p.trx ? ' · TrxID ' + p.trx : ''}`]), ['Note', d.note]])); }
}
async function writePhotos() { // staff photos and NID pictures land in each person's folder
  const want = [];
  for (const s of all('staff')) for (const [k, label] of [['photo', 'photo'], ['nidF', 'NID front'], ['nidB', 'NID back']]) if (s[k]) want.push([s[k], `Staff/${safe(s.name)}/${label}`]);
  const missing = want.filter(([id, rel]) => db.files['file:' + id] !== rel);
  for (let i = 0; i < missing.length; i += 20) {
    const part = missing.slice(i, i + 20), rows = await api('/rest/v1/files?select=id,data,caption&id=in.(' + part.map(p => encodeURIComponent(p[0])).join(',') + ')') || [];
    for (const row of rows) { const m = String(row.data || '').match(/^data:image\/(\w+);base64,(.*)$/); if (!m) continue;
      const rel = part.find(p => p[0] === row.id)[1]; put(rel + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]), Buffer.from(m[2], 'base64')); db.files['file:' + row.id] = rel; }
  }
}
function writeSummaries() {
  const inv = all('invoices');
  for (const b of ['timber', 'furniture']) {
    const mine = inv.filter(i => i.biz === b).sort((x, y) => (x.date + x.no).localeCompare(y.date + y.no));
    put(`${bizDir(b)}/Invoices/all invoices.csv`, csv(['Invoice', 'Date', 'Customer', 'Mobile', 'Total', 'Paid', 'Due', 'Status'], mine.map(i => { const x = totals(i); return [i.no, i.date, i.customer.name, i.customer.phone, x.total, x.paid, x.due, i.cancelled ? 'cancelled' : x.status]; })));
    const due = {}; mine.filter(i => !i.cancelled).forEach(i => { const x = totals(i), k = (i.customer.name || '') + '|' + (i.customer.phone || ''); const c = due[k] || (due[k] = { name: i.customer.name, phone: i.customer.phone, bills: 0, total: 0, paid: 0, due: 0, last: '' }); c.bills++; c.total += x.total; c.paid += x.paid; c.due += x.due; if (i.date > c.last) c.last = i.date; });
    put(`${bizDir(b)}/Customers and dues.csv`, csv(['Customer', 'Mobile', 'Bills', 'Bought', 'Paid', 'Still owes', 'Last bill'], Object.values(due).sort((x, y) => y.due - x.due).map(c => [c.name, c.phone, c.bills, c.total, c.paid, c.due, c.last])));
    put(`${bizDir(b)}/Stock.csv`, csv(['Item', 'বাংলা', 'Unit', 'In stock', 'Reorder at', 'Price', 'Cost'], all('items').filter(i => i.biz === b).map(i => [i.en, i.bn, i.unit, i.stock, i.reorder, i.price, i.cost])));
  }
  const byMonth = (coll, folder, head, row) => { const g = {}; all(coll).forEach(x => (g[month(x.date)] = g[month(x.date)] || []).push(x)); Object.entries(g).forEach(([m, list]) => put(`${folder}/${m}.csv`, csv(head, list.sort((a, b) => String(a.date).localeCompare(String(b.date))).map(row)))); };
  byMonth('expenses', 'Expenses', ['Date', 'Business', 'Type', 'Amount', 'Paid by', 'Note'], e => [e.date, bizDir(e.biz), e.cat, e.amount, e.method, e.note]);
  byMonth('purchases', 'Purchases', ['Date', 'No', 'Business', 'Supplier', 'Total', 'Paid', 'Note'], p => [p.date, p.no, bizDir(p.biz), p.supplier, p.total, p.paid, p.note]);
  byMonth('log', 'Activity log', ['Date', 'Time', 'Who', 'What', 'Details'], l => [l.date, l.time, l.by, l.kind, l.text]);
  const staff = Object.fromEntries(all('staff').map(s => [s.id, s.name]));
  byMonth('att', 'Staff/Attendance', ['Date', 'Staff', 'Present'], a => [a.date, staff[a.staffId] || a.staffId, a.v === 1 ? 'present' : a.v === 0.5 ? 'half day' : a.v === 0 ? 'absent' : '']);
  byMonth('staffTx', 'Staff/Wages and advances', ['Date', 'Staff', 'Type', 'Amount', 'Paid by', 'Note'], x => [x.date, staff[x.staffId] || x.staffId, x.type, x.amount, x.method, x.note]);
  put('Staff/All staff.csv', csv(['Name', 'Work', 'Business', 'Mobile', "Father's name", "Father's mobile", "Mother's name", "Mother's mobile", 'NID', 'Blood group', 'Joined', 'Village', 'Upazila', 'District', 'Emergency contact', 'Still working'],
    all('staff').map(s => [s.name, s.role, s.biz, s.phone, s.father, s.fatherPh, s.mother, s.motherPh, s.nid, s.blood, s.joined, s.village, s.upazila, s.district, [s.emName, s.emRel, s.emPh].filter(Boolean).join(' · '), s.active === false ? 'no' : 'yes'])));
  const colls = {}; Object.values(db.recs).forEach(r => { if (!r.deleted) (colls[r.coll] = colls[r.coll] || []).push(r.data); });
  Object.entries(colls).forEach(([c, list]) => put(`_data/${c}.json`, JSON.stringify(list)));
  const last = all('log').sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0];
  put('READ ME.txt', `Chanpara Backup\r\n===============\r\nThis folder is kept up to date by the Chanpara program on the office computer. Do not edit files here: changes are made in the app.\r\n\r\nLast updated: ${new Date().toLocaleString('en-GB')}\r\nRecords: ${Object.keys(db.recs).length}\r\nLast activity: ${last ? `${last.date} ${last.time} · ${last.by || ''} · ${last.text}` : '—'}\r\n\r\nInvoices are in each business folder by month, as a readable .txt and a .json copy.\r\n"Customers and dues.csv" opens in Excel and lists who owes how much.\r\nStaff folders hold each person's details, photo and NID pictures.\r\n_data holds the complete raw records, enough to rebuild everything.\r\n`);
}

/* ---------- the loop ---------- */
let status = { ok: false, msg: 'starting', last: null, records: 0, changes: 0 };
async function tick() {
  try {
    const changed = await pull();
    if (changed.length || !status.ok) {
      changed.forEach(writeRecord); await writePhotos(); writeSummaries();
      fs.mkdirSync(path.dirname(STATE), { recursive: true }); fs.writeFileSync(STATE + '.tmp', JSON.stringify(db)); fs.renameSync(STATE + '.tmp', STATE);
      if (changed.length) { const kinds = {}; changed.forEach(r => kinds[r.coll] = (kinds[r.coll] || 0) + 1); log('backed up', changed.length, 'change(s):', Object.entries(kinds).map(([k, n]) => n + ' ' + k).join(', '));
        changed.filter(r => r.coll === 'log' && r.data.kind === 'login').forEach(r => log('sign-in:', r.data.text)); }
    }
    status = { ok: true, msg: 'up to date', last: new Date().toISOString(), records: Object.keys(db.recs).length, changes: status.changes + changed.length };
  } catch (e) { status = { ...status, ok: false, msg: e.message }; log('problem:', e.message, '(trying again shortly)'); }
}

/* ---------- the app on the shop Wi-Fi ---------- */
function serve() {
  const port = +CFG.port || 8080;
  http.createServer((req, res) => {
    if (req.url.startsWith('/status')) { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ ...status, folder: OUT })); }
    if (req.url === '/' || req.url.startsWith('/index') || req.url.startsWith('/?')) { try { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' }); return res.end(fs.readFileSync(APP_FILE)); } catch (e) { res.writeHead(500); return res.end('App file not found: ' + APP_FILE); } }
    res.writeHead(404); res.end('Not found');
  }).listen(port, '0.0.0.0', () => {
    const ips = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
    log(`app on this computer: http://localhost:${port}` + (ips.length ? `   on the shop Wi-Fi: ${ips.map(ip => `http://${ip}:${port}`).join('  ')}` : ''));
  });
}

log('backup folder:', OUT);
if (CFG.serveApp !== false) serve();
tick(); setInterval(tick, POLL);
module.exports = { tick, status: () => status };
