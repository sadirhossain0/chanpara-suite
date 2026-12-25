/* ================= wood textures (painted in code, cached) ================= */
const WOODC = { burma: ['#D59A5A', '#77461C'], segun: ['#DDA765', '#8A5625'], mehogoni: ['#B35A3D', '#5A1E12'], aam: ['#E8C994', '#A37A48'], loha: ['#7E5946', '#2C1B14'], garjan: ['#CC8559', '#773C23'], koroi: ['#AC865C', '#5A3E27'], none: ['#8E97A8', '#3A404D'] };
const TEX = {};
function vnoise(seed) {
  let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const P = new Uint8Array(512), V = new Float32Array(256), perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) P[i] = perm[i & 255];
  for (let i = 0; i < 256; i++) V[i] = r();
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), X = xi & 255, Y = yi & 255;
    const a = V[P[P[X] + Y]], b = V[P[P[X + 1] + Y]], c = V[P[P[X] + Y + 1]], d = V[P[P[X + 1] + Y + 1]]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
}
const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
function woodTex(wood, kind = 'plank', w = 360, h = 240) {
  const key = wood + kind + w + 'x' + h; if (TEX[key] !== undefined) return TEX[key];
  let url = '';
  try {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const cx = cv.getContext('2d'), im = cx.createImageData(w, h), d = im.data;
    const [Lc, Dc] = (WOODC[wood] || WOODC.none).map(hex2rgb);
    let seed = 11; for (const ch of wood + kind) seed = (seed * 31 + ch.charCodeAt(0)) % 99991; seed += 1;
    const n1 = vnoise(seed), n2 = vnoise(seed + 77), n3 = vnoise(seed + 151), asp = w / h, ph = seed % 7;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / h, v = y / h; let tt, fib;
      if (kind === 'end') { const dx = u - asp * .5, dy = v - .5, r = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx); tt = r * 16 + n1(Math.cos(a) * 1.6 + 5, Math.sin(a) * 1.6 + 5) * 1.6 + n2(u * 5, v * 5) * .4; fib = n3(u * 70, v * 70); }
      else { const warp = n1(u * 1.3, v * 2.4) * 2.4 + n2(u * 4.5, v * 8) * .5; tt = v * 7.5 + warp + Math.sin(u * 1.1 + ph) * .7; fib = n3(u * 2.5, v * 150) * .7 + n3(u * 9, v * 300) * .3; }
      const fr = tt - Math.floor(tt), ring = 1 - Math.pow(Math.max(0, (fr - .62) / .38), 1.6) * .9;
      let k = .2 + .55 * ring * (.82 + .18 * fr) + .25 * fib; k = k < 0 ? 0 : k > 1 ? 1 : k;
      const i = (y * w + x) * 4; d[i] = Dc[0] + (Lc[0] - Dc[0]) * k; d[i + 1] = Dc[1] + (Lc[1] - Dc[1]) * k; d[i + 2] = Dc[2] + (Lc[2] - Dc[2]) * k; d[i + 3] = 255;
    }
    cx.putImageData(im, 0, 0);
    if (kind === 'end') { const r = vnoise(seed + 9); cx.strokeStyle = 'rgba(30,14,6,.55)'; cx.lineCap = 'round';
      for (let k = 0; k < 3; k++) { const a = r(k * 3.1, 1.7) * 6.28 + k * 2.1, l = h * (.22 + r(k, 4.4) * .2); cx.lineWidth = 1.6 - k * .3; cx.beginPath(); cx.moveTo(w / 2 + Math.cos(a) * h * .03, h / 2 + Math.sin(a) * h * .03); cx.lineTo(w / 2 + Math.cos(a + .05) * l, h / 2 + Math.sin(a + .05) * l); cx.stroke(); }
      cx.fillStyle = 'rgba(40,18,6,.8)'; cx.beginPath(); cx.arc(w / 2, h / 2, Math.max(2, h * .012), 0, 6.28); cx.fill(); }
    const g = cx.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); cx.fillStyle = g; cx.fillRect(0, 0, w, h);
    url = cv.toDataURL('image/jpeg', .86);
  } catch (e) { url = ''; }
  return (TEX[key] = url);
}
const photoOf = it => it.photo && FILES.get(it.photo) && FILES.get(it.photo).data;
const texOf = it => photoOf(it) || (it.service ? woodTex('none', 'plank') : woodTex(it.wood || 'segun', it.cat === 'Log' ? 'end' : 'plank'));
const artOf = it => photoOf(it) ? '' : it.biz === 'furniture' ? ART.item(kindOf(it)) : it.service ? ART.item('blade') : it.custom ? ART.item('chair') : '';
const thumb = (it, cls = 'th') => `<span class="${cls}" style="background-image:url('${texOf(it)}')">${artOf(it)}</span>`;
function bizPic(biz, cls = '') {
  if (PHOTOS[biz]) return `<span class="pic ${biz === 'furniture' ? 'arch' : ''} ${cls}"><img src="${PHOTOS[biz]}" alt="Shop photo"></span>`;
  return biz === 'timber' ? `<span class="pic ${cls}" style="background-image:url('${woodTex('segun', 'end', 420, 420)}')"></span>`
    : `<span class="pic arch ${cls}" style="background-image:url('${woodTex('mehogoni', 'plank', 420, 500)}')">${ART.item('sofa')}</span>`;
}
const markArt = () => '<span class="mono">চ</span>';
