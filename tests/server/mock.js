// A stand-in for the online database's sign-in, records and photos, serving the sample shop.
const http = require('http'), fs = require('fs'), path = require('path');
const S = JSON.parse(fs.readFileSync(path.join(__dirname, 'sample.json'), 'utf8')); let t = Date.parse('2026-12-01T00:00:00Z');
S.rows.forEach(r => r.updated_at = new Date(t += 1000).toISOString());
let signins = 0;
http.createServer(async (req, res) => {
  let body = ''; for await (const c of req) body += c; const u = new URL(req.url, 'http://x'), send = (c, j) => { res.writeHead(c, { 'Content-Type': 'application/json' }); res.end(j === undefined ? '' : JSON.stringify(j)); };
  if (u.pathname === '/auth/v1/token') { const j = JSON.parse(body); signins++; return j.password === 'right' ? send(200, { access_token: 'tok', expires_in: 3600 }) : send(400, { error_description: 'Invalid login credentials' }); }
  if (u.pathname === '/__change') { const j = JSON.parse(body); const r = S.rows.find(x => x.coll === j.coll && x.id === j.id); Object.assign(r, j.patch, { updated_at: new Date(t += 1000).toISOString() }); return send(200, {}); }
  if (u.pathname === '/__stats') return send(200, { signins });
  if (req.headers.authorization !== 'Bearer tok') return send(401, { message: 'no' });
  if (u.pathname === '/rest/v1/records') { const since = (u.searchParams.get('updated_at') || '').replace('gt.', ''), lim = +u.searchParams.get('limit') || 1000;
    return send(200, S.rows.filter(r => !since || r.updated_at > since).sort((a, b) => a.updated_at < b.updated_at ? -1 : 1).slice(0, lim)); }
  if (u.pathname === '/rest/v1/files') { const ids = (u.searchParams.get('id') || '').replace(/^in\.\(|\)$/g, '').split(',').map(decodeURIComponent); return send(200, S.files.filter(f => ids.includes(f.id))); }
  send(404, {});
}).listen(54321, () => console.log('mock on 54321'));
