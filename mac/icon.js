// Draws mac/icon-1024.png: the amber "চ" tile on charcoal, in the Mac icon shape (rounded square with the standard margin).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => { const b = await chromium.launch(), p = await b.newPage();
  await p.setContent('<canvas id=c></canvas>');
  await p.addStyleTag({ url: 'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@700&display=block' }).catch(() => {});
  await p.evaluate(() => document.fonts.load('700 100px "Hind Siliguri"', 'চ')).catch(() => {});
  const data = await p.evaluate(() => { const s = 1024, c = document.getElementById('c'); c.width = c.height = s; const g = c.getContext('2d');
    const m = 100, w = s - 2 * m;   // Apple's grid: 824 px body inside 1024
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 28; g.shadowOffsetY = 12;
    g.beginPath(); g.roundRect(m, m, w, w, w * .225); g.fillStyle = '#15181B'; g.fill(); g.shadowColor = 'transparent';
    g.beginPath(); g.roundRect(m + w * .2, m + w * .2, w * .6, w * .6, w * .17); g.fillStyle = '#F5A524'; g.fill();
    g.fillStyle = '#15181B'; g.font = `700 ${w * .38}px "Hind Siliguri", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('চ', s / 2, s / 2 + w * .03);
    return c.toDataURL('image/png').split(',')[1]; });
  fs.writeFileSync(path.join(__dirname, 'icon-1024.png'), Buffer.from(data, 'base64')); await b.close(); console.log('icon done'); })();
