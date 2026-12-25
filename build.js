// Builds chanpara-suite.html: one self-contained file with the styles, the engine, the app and the PDF tools inside.
const fs = require('fs'), path = require('path');
const dir = __dirname, rd = f => fs.readFileSync(path.join(dir, f), 'utf8');
const list = (d, ext) => fs.readdirSync(path.join(dir, d)).filter(f => f.endsWith(ext)).sort().map(f => rd(path.join(d, f))).join('\n');
const VER = JSON.parse(rd('version.json'));
fs.writeFileSync(path.join(dir, 'chanpara-build.txt'), String(VER.build));
const app = 'const APP_VER = ' + JSON.stringify(VER) + ';\nconst APP_MODE = "admin";\n' + list('src/app', '.js');
const parts = { '/*@@CSS@@*/': list('src/css', '.css'), '/*@@CORE@@*/': rd('src/core.js'), '/*@@APP@@*/': app, '/*@@H2C@@*/': rd('src/lib/html2canvas.min.js'), '/*@@JSPDF@@*/': rd('src/lib/jspdf.umd.min.js') };
let html = rd('src/suite.html');
for (const [k, v] of Object.entries(parts)) { if (!html.includes(k)) throw new Error('marker missing: ' + k); html = html.split(k).join(v); }
fs.writeFileSync(path.join(dir, 'chanpara-suite.html'), html);
console.log('built chanpara-suite.html', (html.length / 1024).toFixed(0) + ' KB', 'version', VER.version, 'build', VER.build);
