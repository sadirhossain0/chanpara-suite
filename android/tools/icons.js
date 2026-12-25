// Draws the launcher icons: charcoal background with the amber "চ" tile, square and round, every screen density.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const res = path.resolve(__dirname, '../app/src/main/res');
(async () => { const b = await chromium.launch(), p = await b.newPage();
  await p.setContent('<html><body style="margin:0"><canvas id=c></canvas></body></html>');
  await p.addStyleTag({ url: 'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@700&display=block' }).catch(() => {});
  await p.evaluate(() => document.fonts.load('700 100px "Hind Siliguri"', 'চ')).catch(() => {});
  for (const [d, s] of [['mdpi', 48], ['hdpi', 72], ['xhdpi', 96], ['xxhdpi', 144], ['xxxhdpi', 192]]) for (const round of [false, true]) {
    const data = await p.evaluate(([s, round]) => { const c = document.getElementById('c'); c.width = c.height = s; const g = c.getContext('2d'); g.clearRect(0, 0, s, s);
      g.beginPath(); if (round) g.arc(s / 2, s / 2, s * .48, 0, 7); else g.roundRect(s * .03, s * .03, s * .94, s * .94, s * .22); g.fillStyle = '#15181B'; g.fill();
      g.beginPath(); g.roundRect(s * .22, s * .22, s * .56, s * .56, s * .16); g.fillStyle = '#F5A524'; g.fill();
      g.fillStyle = '#15181B'; g.font = `700 ${s * .36}px "Hind Siliguri", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('চ', s / 2, s * .53);
      return c.toDataURL('image/png').split(',')[1]; }, [s, round]);
    fs.mkdirSync(`${res}/mipmap-${d}`, { recursive: true }); fs.writeFileSync(`${res}/mipmap-${d}/ic_launcher${round ? '_round' : ''}.png`, Buffer.from(data, 'base64')); }
  await b.close(); console.log('icons done'); })();
