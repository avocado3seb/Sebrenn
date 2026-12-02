/* NEON REDLINE – world_tex.js : prozedurale Texturen & Materialien */
(function (G) {
'use strict';
const U = G.U; const T = {}; const M = {};
const rnd = U.mulberry(2024);
function tex(canvas, opt) {
  opt = opt || {}; const t = new THREE.CanvasTexture(canvas); t.wrapS = t.wrapT = opt.clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.encoding = opt.linear ? THREE.LinearEncoding : THREE.sRGBEncoding; t.anisotropy = opt.aniso || 8; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; return t;
}
function speckle(ctx, w, h, n, light, dark, minA, maxA) {
  for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h; const s = 0.6 + rnd() * 1.6; const l = rnd() < 0.5; ctx.fillStyle = (l ? light : dark).replace('A', (minA + rnd() * (maxA - minA)).toFixed(3)); ctx.fillRect(x, y, s, s); }
}

/* ---------------- Straßen ---------------- */
const ROAD_LAYOUT = {
  hw: { W: 26, m: [[1.6, 'edge'], [3.6, 'dash'], [3.6, 'dash'], [3.6, 'solid'], [1.2, 'median'], [3.6, 'solid'], [3.6, 'dash'], [3.6, 'dash'], [1.6, 'edge']] },
  ar: { W: 22, m: [[3.5, 'park'], [3.4, 'solidw'], [3.4, 'dbl'], [3.4, 'dbl2'], [3.4, 'solidw'], [4.9, 'park']] },
  st: { W: 16, m: [[4.2, 'park'], [3.5, 'dashc'], [3.5, 'dashc2'], [4.8, 'park']] },
  ind: { W: 14, m: [[3.5, 'edge'], [3.5, 'dashc'], [3.5, 'dashc2'], [3.5, 'edge']] },
  co: { W: 9.6, m: [[1.3, 'edge'], [3.5, 'dashc'], [3.5, 'dashc2'], [1.3, 'edge']] },
  mt: { W: 9.8, m: [[1.3, 'edge'], [3.6, 'dashc'], [3.6, 'dashc2'], [1.3, 'edge']] },
};
T.road = function (type) {
  const L = ROAD_LAYOUT[type]; const PXM = 32; const w = Math.round(L.W * PXM), h = 12 * PXM; const c = U.canvas(w, h); const g = c.getContext('2d');
  g.fillStyle = '#4b4b50'; g.fillRect(0, 0, w, h);
  // großflächige Helligkeitsunterschiede
  for (let i = 0; i < 70; i++) { const v = 52 + rnd() * 36; g.fillStyle = `rgba(${v},${v},${v + 3},0.16)`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 120, 10 + rnd() * 70, rnd() * 3, 0, 7); g.fill(); }
  // Spurrillen in den Fahrspuren
  { let xm = 0; for (const [wm, kind] of L.m) { if (['dash', 'solid', 'dashc', 'dashc2', 'solidw', 'dbl', 'dbl2'].includes(kind) && wm > 2.5) { for (const off of [-0.8, 0.8]) { const cx = (xm + wm / 2 + off) * PXM; const grd = g.createLinearGradient(cx - 14, 0, cx + 14, 0); grd.addColorStop(0, 'rgba(25,25,28,0)'); grd.addColorStop(0.5, 'rgba(25,25,28,0.20)'); grd.addColorStop(1, 'rgba(25,25,28,0)'); g.fillStyle = grd; g.fillRect(cx - 14, 0, 28, h); } } xm += wm; } }
  speckle(g, w, h, 90000, 'rgba(160,160,165,A)', 'rgba(10,10,12,A)', 0.05, 0.26);
  // Flicken
  for (let i = 0; i < 9; i++) { const px = rnd() * w, py = rnd() * h, pw = 40 + rnd() * 150, ph = 24 + rnd() * 90; const pv = 30 + rnd() * 22; g.fillStyle = `rgba(${pv},${pv},${pv + 3},0.45)`; g.fillRect(px, py, pw, ph); g.strokeStyle = 'rgba(8,8,10,0.55)'; g.lineWidth = 2; g.strokeRect(px, py, pw, ph); }
  // Ölflecken
  for (let i = 0; i < 12; i++) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 22 + rnd() * 30); gr.addColorStop(0, 'rgba(10,10,14,0.5)'); gr.addColorStop(1, 'rgba(10,10,14,0)'); g.save(); g.translate(rnd() * w, rnd() * h); g.scale(1, 0.6 + rnd() * 0.6); g.fillStyle = gr; g.fillRect(-60, -60, 120, 120); g.restore(); }
  // Teerfugen (längs und quer)
  g.strokeStyle = 'rgba(12,12,14,0.8)'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { const x = rnd() * w; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 20) g.lineTo(x + Math.sin(y * 0.07 + i) * 3, y); g.stroke(); }
  for (let i = 0; i < 3; i++) { const y = rnd() * h; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 24) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 3); g.stroke(); }
  // Risse mit Verzweigungen
  const crack = (x, y, ang, len, wdt, depth) => { g.lineWidth = wdt; g.strokeStyle = 'rgba(16,16,18,0.7)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < len; k++) { ang += (rnd() - 0.5) * 0.7; x += Math.cos(ang) * 6; y += Math.sin(ang) * 6; g.lineTo(x, y); if (depth > 0 && rnd() < 0.06) { const sx = x, sy = y; g.stroke(); crack(sx, sy, ang + (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.7), 6 + rnd() * 18, wdt * 0.6, depth - 1); g.lineWidth = wdt; g.strokeStyle = 'rgba(16,16,18,0.7)'; g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
  for (let i = 0; i < 9; i++) crack(rnd() * w, rnd() * h, rnd() * 6.28, 22 + rnd() * 50, 1.1 + rnd() * 1.4, 2);
  for (let i = 0; i < 26; i++) crack(rnd() * w, rnd() * h, rnd() * 6.28, 6 + rnd() * 14, 1, 1);
  // Markierungen
  const white = 'rgba(232,232,226,0.95)', yellow = 'rgba(236,196,60,0.95)';
  let x = 0; const lw = 0.14 * PXM; const line = (xm, col, dash, wmul) => { g.fillStyle = col; const xx = xm * PXM - lw * (wmul || 1) / 2; if (!dash) g.fillRect(xx, 0, lw * (wmul || 1), h); else { g.fillRect(xx, 0, lw * (wmul || 1), dash * PXM); } };
  const lines = [];
  for (const [wm, kind] of L.m) {
    const x0 = x, x1 = x + wm; x = x1;
    if (kind === 'edge') { if (x0 < 0.1) line(x1 - 0.1, white); else line(x0 + 0.1, white); }
    else if (kind === 'dash') { line(x1, white, 3); }
    else if (kind === 'solid') { line(x1, white); }
    else if (kind === 'solidw') { line(x1, white); }
    else if (kind === 'median') { g.fillStyle = 'rgba(120,120,118,0.9)'; g.fillRect(x0 * PXM, 0, wm * PXM, h); line(x0 + 0.08, yellow); line(x1 - 0.08, yellow); }
    else if (kind === 'dbl') { line(x1 - 0.1, yellow); }
    else if (kind === 'dbl2') { line(x0 + 0.1, yellow); }
    else if (kind === 'dashc') { line(x1 - 0.04, white, 3); }
    else if (kind === 'dashc2') { }
    else if (kind === 'park') { const edgeRight = x0 > L.W / 2; line(edgeRight ? x0 + 0.1 : x1 - 0.1, white); g.fillStyle = white; for (let k = 0; k < 2; k++) { const y = k * 6 * PXM; if (edgeRight) g.fillRect(x0 * PXM, y, wm * PXM, 0.1 * PXM); else g.fillRect(x0 * PXM, y, wm * PXM, 0.1 * PXM); } }
  }
  if (type === 'hw') { /* Randstreifen breiter */ }
  // Abnutzung der Markierungen
  speckle(g, w, h, 2400, 'rgba(60,60,64,A)', 'rgba(60,60,64,A)', 0.4, 0.9);
  const t = tex(c, { aniso: 16 }); return t;
};
T.roadBump = function () { const c = U.canvas(256, 256); const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, 9000, 'rgba(255,255,255,A)', 'rgba(0,0,0,A)', 0.1, 0.5); return tex(c, { linear: true }); };

/* ---------------- Fassaden: gerahmte Fenster, Gesimse, Ladenzeile ---------------- */
function facade(kind) {
  const WW = 1024, HH = kind === 'S' ? 256 : 1024; const c = U.canvas(WW, HH), e = U.canvas(WW, HH); const g = c.getContext('2d'), ge = e.getContext('2d'); ge.fillStyle = '#000'; ge.fillRect(0, 0, WW, HH); const r = U.mulberry(kind.charCodeAt(0) * 977 + 5); const TS = 256;
  const blotch = (x0, y0, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = 120 + r() * 110; g.fillStyle = `rgba(${v},${v - 6 + r() * 10},${v - 14 + r() * 12},${a})`; g.fillRect(x0 + r() * w, y0 + r() * h, 4 + r() * 38, 4 + r() * 38); } };
  const sky = (x, y, w, h, a) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgba(190,215,245,${a})`); gr.addColorStop(0.5, 'rgba(120,160,210,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = `rgba(255,255,255,${a * 0.55})`; g.beginPath(); g.ellipse(x + w * (0.3 + r() * 0.4), y + h * 0.2, w * 0.28, h * 0.07, 0, 0, 7); g.fill(); };
  if (kind === 'S') {
    g.fillStyle = '#cdbb96'; g.fillRect(0, 0, WW, HH); blotch(0, 0, WW, HH, 160, 0.05);
    g.fillStyle = '#ddcfae'; g.fillRect(0, 0, WW, 46); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 44, WW, 5); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, WW, 3);
    for (let b = 0; b < 4; b++) { const x0 = b * TS; g.fillStyle = '#e0d2b0'; g.fillRect(x0, 46, 26, 210); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x0 + 22, 46, 4, 210); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x0, 46, 3, 210);
      const gx = x0 + 34, gy = 62, gw = TS - 52, gh = 162; const gr = g.createLinearGradient(0, gy, 0, gy + gh); gr.addColorStop(0, '#1d3354'); gr.addColorStop(0.45, '#0f1c33'); gr.addColorStop(1, '#070d18'); g.fillStyle = '#9a8f78'; g.fillRect(gx - 6, gy - 6, gw + 12, gh + 12); g.fillStyle = gr; g.fillRect(gx, gy, gw, gh);
      g.fillStyle = 'rgba(180,205,235,0.14)'; g.beginPath(); g.moveTo(gx, gy + gh * 0.7); g.lineTo(gx + gw * 0.55, gy); g.lineTo(gx + gw * 0.8, gy); g.lineTo(gx, gy + gh * 0.95); g.fill(); sky(gx, gy, gw, gh * 0.5, 0.35);
      if (b % 2 === 1) { g.fillStyle = '#b8ad94'; g.fillRect(gx + gw * 0.2, gy, 7, gh); g.fillRect(gx + gw * 0.8 - 7, gy, 7, gh); }
      g.fillStyle = '#4a4a4f'; g.fillRect(x0, 226, TS, 30); g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(x0, 226, TS, 3);
      if (r() < 0.7) { ge.fillStyle = r() < 0.7 ? 'rgba(255,214,150,0.78)' : 'rgba(190,225,255,0.7)'; ge.fillRect(gx, gy, gw, gh); ge.fillStyle = 'rgba(0,0,0,0.55)'; ge.fillRect(gx + gw * 0.15, gy + gh * 0.55, gw * 0.7, gh * 0.45); } }
    ge.fillStyle = 'rgba(255,230,180,0.3)'; if (r() < 0.6) ge.fillRect(0, 8, WW, 28);
  } else for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) {
    const x0 = tx * TS, y0 = ty * TS;
    if (kind === 'A') {
      g.fillStyle = '#ece7db'; g.fillRect(x0, y0, TS, TS); blotch(x0, y0, TS, TS, 46, 0.055);
      for (let i = 0; i < 6; i++) { const sx = x0 + 40 + r() * 170; const gr = g.createLinearGradient(0, y0 + 200, 0, y0 + TS); gr.addColorStop(0, 'rgba(60,50,40,0.10)'); gr.addColorStop(1, 'rgba(60,50,40,0)'); g.fillStyle = gr; g.fillRect(sx, y0 + 196, 6 + r() * 10, 60); }
      g.fillStyle = '#f7f3ea'; g.fillRect(x0, y0 + TS - 22, TS, 22); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(x0, y0 + TS - 22, TS, 3); g.fillStyle = 'rgba(0,0,0,0.26)'; g.fillRect(x0, y0 + TS - 5, TS, 5);
      const wx = x0 + 58, wy = y0 + 42, ww = 140, wh = 146; g.fillStyle = '#f5f1e7'; g.fillRect(wx - 16, wy - 18, ww + 32, 16); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(wx - 16, wy - 2, ww + 32, 3);
      g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(wx - 12, wy - 12, ww + 24, wh + 28); g.fillStyle = '#fbf9f3'; g.fillRect(wx - 10, wy - 10, ww + 20, wh + 20);
      const mode = r(); const gr = g.createLinearGradient(0, wy, 0, wy + wh);
      if (mode < 0.14) { gr.addColorStop(0, '#cdbd9a'); gr.addColorStop(1, '#a89878'); g.fillStyle = gr; g.fillRect(wx, wy, ww, wh); g.fillStyle = 'rgba(0,0,0,0.14)'; for (let k = 0; k < wh; k += 9) g.fillRect(wx, wy + k, ww, 2); }
      else { const k = r() * 0.5; gr.addColorStop(0, `rgb(${100 + k * 40 | 0},${140 + k * 30 | 0},${196 + k * 20 | 0})`); gr.addColorStop(0.38, '#2f4a6b'); gr.addColorStop(1, '#0f1829'); g.fillStyle = gr; g.fillRect(wx, wy, ww, wh); sky(wx, wy, ww, wh * 0.6, 0.45); g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(wx, wy + wh * 0.65); g.lineTo(wx + ww * 0.55, wy); g.lineTo(wx + ww * 0.8, wy); g.lineTo(wx, wy + wh * 0.95); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(wx, wy, ww, 9); g.fillRect(wx, wy, 7, wh); g.fillStyle = '#fbf9f3'; g.fillRect(wx + ww / 2 - 4, wy, 8, wh); g.fillRect(wx, wy + wh * 0.42, ww, 7);
      g.fillStyle = '#f2eee3'; g.fillRect(wx - 20, wy + wh + 10, ww + 40, 13); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(wx - 20, wy + wh + 23, ww + 40, 6);
      if (r() < 0.4 && mode >= 0.14) { ge.fillStyle = r() < 0.72 ? 'rgba(255,212,150,0.95)' : r() < 0.6 ? 'rgba(190,225,255,0.9)' : 'rgba(255,170,200,0.85)'; ge.fillRect(wx, wy, ww, wh); ge.fillStyle = '#000'; ge.fillRect(wx + ww / 2 - 4, wy, 8, wh); ge.fillRect(wx, wy + wh * 0.42, ww, 7); if (r() < 0.4) { ge.fillStyle = 'rgba(0,0,0,0.55)'; ge.fillRect(wx, wy, ww, wh * (0.2 + r() * 0.4)); } }
    } else if (kind === 'B') {
      g.fillStyle = '#6d7782'; g.fillRect(x0, y0, TS, TS); g.fillStyle = '#9aa4ae'; g.fillRect(x0, y0, TS, 6);
      for (let pn = 0; pn < 2; pn++) { const px = x0 + pn * 128 + 5, pw = 118, py = y0 + 8, ph = TS - 62; const k = r(); const gr = g.createLinearGradient(0, py, 0, py + ph); gr.addColorStop(0, `rgb(${175 + k * 40 | 0},${210 + k * 30 | 0},${244})`); gr.addColorStop(0.5, `rgb(${96 + k * 26 | 0},${138 + k * 24 | 0},${190 + k * 20 | 0})`); gr.addColorStop(1, `rgb(${44 + k * 18 | 0},${72 + k * 20 | 0},${112 + k * 18 | 0})`); g.fillStyle = gr; g.fillRect(px, py, pw, ph);
        g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(px, py + ph * 0.7); g.lineTo(px + pw * 0.5, py); g.lineTo(px + pw * 0.75, py); g.lineTo(px, py + ph * 0.95); g.fill(); sky(px, py, pw, ph * 0.55, 0.3);
        const sg = g.createLinearGradient(0, py + ph, 0, y0 + TS); sg.addColorStop(0, '#34455d'); sg.addColorStop(1, '#1f2c3e'); g.fillStyle = sg; g.fillRect(px, py + ph, pw, TS - ph - 12); }
      g.fillStyle = '#c3ccd4'; g.fillRect(x0 + 123, y0, 6, TS); g.fillRect(x0, y0, 3, TS); g.fillRect(x0, y0 + TS - 4, TS, 4);
      if (r() < 0.42) { const warm = r() < 0.6; ge.fillStyle = warm ? 'rgba(255,224,168,0.9)' : 'rgba(200,230,255,0.9)'; const half = r() < 0.5; ge.fillRect(x0 + (half ? 133 : 5), y0 + 8, half ? 118 : 246, TS - 62); if (!half) { ge.fillStyle = '#000'; ge.fillRect(x0 + 123, y0 + 8, 6, TS - 62); } }
    } else { // C: Industrie – Wellblech
      g.fillStyle = '#b9bcbd'; g.fillRect(x0, y0, TS, TS);
      for (let i = 0; i < TS; i += 16) { g.fillStyle = (i / 16) % 2 ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.17)'; g.fillRect(x0 + i, y0, 8, TS); }
      blotch(x0, y0, TS, TS, 30, 0.06); if (ty % 2 === 1) { g.fillStyle = '#242c33'; g.fillRect(x0 + 24, y0 + 64, TS - 48, 56); g.fillStyle = 'rgba(150,180,200,0.22)'; g.fillRect(x0 + 24, y0 + 64, (TS - 48) / 2, 56); g.fillStyle = '#8a8f93'; g.fillRect(x0 + 22, y0 + 60, TS - 44, 5); if (r() < 0.3) { ge.fillStyle = 'rgba(255,225,150,0.95)'; ge.fillRect(x0 + 24, y0 + 64, TS - 48, 56); } }
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x0, y0 + TS - 10, TS, 10);
    }
  }
  const t = tex(c, { aniso: 8 }); const te = tex(e, { aniso: 4 }); return [t, te];
}
T.facades = {}; ['A', 'B', 'C', 'S'].forEach(k => { T.facades[k] = facade(k); });
T.walk = (function () { const c = U.canvas(512, 512); const g = c.getContext('2d'); g.fillStyle = '#c9b48c'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 40; i++) { const v = 170 + rnd() * 50; g.fillStyle = `rgba(${v},${v - 18},${v - 50},0.10)`; g.fillRect(rnd() * 512, rnd() * 512, 20 + rnd() * 120, 20 + rnd() * 120); }
  speckle(g, 512, 512, 9000, 'rgba(255,245,220,A)', 'rgba(40,30,20,A)', 0.06, 0.3); g.fillStyle = 'rgba(70,56,38,0.75)'; for (const k of [0, 256]) { g.fillRect(k - 1.5, 0, 3, 512); g.fillRect(0, k - 1.5, 512, 3); } g.fillStyle = 'rgba(255,255,255,0.18)'; for (const k of [0, 256]) { g.fillRect(k + 2, 0, 2, 512); g.fillRect(0, k + 2, 512, 2); }
  for (let i = 0; i < 6; i++) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30 + rnd() * 30); gr.addColorStop(0, 'rgba(60,50,40,0.3)'); gr.addColorStop(1, 'rgba(60,50,40,0)'); g.save(); g.translate(rnd() * 512, rnd() * 512); g.fillStyle = gr; g.fillRect(-70, -70, 140, 140); g.restore(); } return tex(c, { aniso: 8 }); })();

/* ---------------- Neon-Schilder ---------------- */
const SIGNS = [['RAMEN', '#ff3d8b'], ['HOTEL', '#35e0ff'], ['CLUB', '#b36bff'], ['NOVA', '#ffb02e'], ['24/7', '#6bff9a'], ['BAR', '#ff5a3d'], ['DINER', '#ffd23d'], ['TURBO', '#3dffd9'], ['ARCADE', '#ff4de0'], ['SUSHI', '#ff6a6a'], ['MOTEL', '#59a5ff'], ['PIZZA', '#ffa63d'], ['GARAGE', '#7dff4d'], ['KARAOKE', '#ff7ad9'], ['LIQUOR', '#ff3d3d'], ['CAFÉ', '#ffe08a']];
T.signColors = SIGNS.map(s => s[1]); T.signCount = SIGNS.length;
T.signAtlas = (function () {
  const cols = 4, rows = 4, cs = 256; const c = U.canvas(cols * cs, rows * cs); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  SIGNS.forEach(([txt, col], i) => { const cx = (i % cols) * cs, cy = Math.floor(i / cols) * cs; g.save(); g.translate(cx, cy);
    g.fillStyle = '#05050a'; g.fillRect(8, 8, cs - 16, cs - 16);
    g.shadowColor = col; g.shadowBlur = 22; g.strokeStyle = col; g.lineWidth = 7; g.lineJoin = 'round'; g.strokeRect(22, 22, cs - 44, cs - 44);
    g.fillStyle = '#fff'; g.font = 'bold ' + (txt.length > 5 ? 46 : 62) + 'px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowBlur = 26; g.shadowColor = col; g.strokeStyle = col; g.lineWidth = 3; g.strokeText(txt, cs / 2, cs / 2); g.fillText(txt, cs / 2, cs / 2);
    g.restore(); });
  return tex(c, { clamp: true });
})();
T.adAtlas = (function () {
  const c = U.canvas(1024, 512); const g = c.getContext('2d'); const ads = [['NEON REDLINE', '#ff2a6d', '#05d9e8'], ['VOLTA ENERGY', '#00ffa3', '#0a1a2a'], ['TURBO COLA', '#ff3b30', '#ffd60a'], ['MERIDIAN BANK', '#4da3ff', '#0b1020']];
  ads.forEach(([t, a, b], i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * 256; const gr = g.createLinearGradient(x, y, x + 512, y + 256); gr.addColorStop(0, b); gr.addColorStop(1, a); g.fillStyle = gr; g.fillRect(x, y, 512, 256);
    g.fillStyle = 'rgba(255,255,255,0.12)'; for (let k = 0; k < 8; k++) g.fillRect(x + k * 70 - 20, y, 22, 256);
    g.fillStyle = '#fff'; g.font = 'italic 900 56px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = a; g.shadowBlur = 20; g.fillText(t, x + 256, y + 128); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = '600 20px Arial'; g.fillText('JETZT FAHREN. NIE ANHALTEN.', x + 256, y + 196); });
  return tex(c, { clamp: true });
})();
T.glow = (function () { const c = U.canvas(64, 64); const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.15, 'rgba(255,255,255,0.7)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();
T.soft = (function () { const c = U.canvas(128, 128); const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
T.smoke = (function () { const c = U.canvas(128, 128); const g = c.getContext('2d'); for (let i = 0; i < 26; i++) { const x = 64 + (rnd() - 0.5) * 50, y = 64 + (rnd() - 0.5) * 50, r = 14 + rnd() * 22; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } return new THREE.CanvasTexture(c); })();
T.detail = (function () {
  const N = 256, c = U.canvas(N, N); const g = c.getContext('2d'); const im = g.createImageData(N, N); const grids = [8, 16, 32, 64].map(n => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rnd(); return [n, a]; });
  const samp = (u, v, n, a) => { const x = u * n, y = v * n; const x0 = Math.floor(x) % n, y0 = Math.floor(y) % n, x1 = (x0 + 1) % n, y1 = (y0 + 1) % n; const fx = x - Math.floor(x), fy = y - Math.floor(y); const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return U.lerp(U.lerp(a[y0 * n + x0], a[y0 * n + x1], sx), U.lerp(a[y1 * n + x0], a[y1 * n + x1], sx), sy); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0, amp = 0.5, tot = 0; for (const [n, a] of grids) { v += samp(x / N, y / N, n, a) * amp; tot += amp; amp *= 0.6; } v = v / tot; const o = (y * N + x) * 4; const b = 150 + (v - 0.5) * 190 + (rnd() - 0.5) * 22; im.data[o] = im.data[o + 1] = im.data[o + 2] = b; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); return tex(c, { aniso: 8 });
})();
T.waterNormal = (function () {
  const N = 256, c = U.canvas(N, N); const g = c.getContext('2d'); const im = g.createImageData(N, N); const hgt = new Float32Array(N * N);
  const waves = []; for (let i = 0; i < 14; i++) { const k = 2 + Math.floor(rnd() * 9), a = rnd() * U.TAU; waves.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), rnd() * U.TAU, 1 / (1 + k * 0.5)]); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let h = 0; for (const [kx, ky, ph, am] of waves) h += Math.sin((kx * x + ky * y) / N * U.TAU + ph) * am; hgt[y * N + x] = h; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = hgt[y * N + (x + 1) % N] - hgt[y * N + (x + N - 1) % N], dy = hgt[((y + 1) % N) * N + x] - hgt[((y + N - 1) % N) * N + x]; const o = (y * N + x) * 4; im.data[o] = 128 + dx * 22; im.data[o + 1] = 128 + dy * 22; im.data[o + 2] = 255; im.data[o + 3] = 255; }
  g.putImageData(im, 0, 0); return tex(c, { linear: true });
})();
T.concrete = (function () { const c = U.canvas(128, 128); const g = c.getContext('2d'); g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, 128, 128); speckle(g, 128, 128, 2500, 'rgba(255,255,255,A)', 'rgba(0,0,0,A)', 0.05, 0.2); return tex(c); })();

/* ---------------- Materialien ---------------- */
M.envMaps = []; // Materialien, die die Reflexions-Cubemap nutzen
M.wet = 0; M.night = 0;
M.terrain = new THREE.MeshStandardMaterial({ vertexColors: true, map: T.detail, roughness: 0.96, metalness: 0 });
M.road = {}; M.roadList = [];
['hw', 'ar', 'st', 'ind', 'co', 'mt'].forEach(t => { const rt = T.road(t); const m = new THREE.MeshStandardMaterial({ map: rt, bumpMap: rt, bumpScale: 0.22, roughness: 0.88, metalness: 0.0, envMapIntensity: 0.0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); M.road[t] = m; M.roadList.push(m); M.envMaps.push(m); });
M.solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.08, map: T.concrete });
M.metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.7 });
M.bldg = {};
const BP = { A: [0.82, 0.0, 0.3], B: [0.16, 0.65, 1.0], C: [0.6, 0.15, 0.25], S: [0.3, 0.2, 0.8] }; Object.keys(T.facades).forEach(k => { const [map, em] = T.facades[k]; const m = new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0, vertexColors: true, roughness: BP[k][0], metalness: BP[k][1], envMapIntensity: BP[k][2] }); M.bldg[k] = m; M.envMaps.push(m); });
M.walk = new THREE.MeshStandardMaterial({ map: T.walk, vertexColors: true, roughness: 0.95, metalness: 0 });
M.neon = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
M.sign = new THREE.MeshBasicMaterial({ map: T.signAtlas, vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
M.ad = new THREE.MeshBasicMaterial({ map: T.adAtlas, vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
M.glass = new THREE.MeshStandardMaterial({ color: 0x1b2733, roughness: 0.08, metalness: 0.9, transparent: true, opacity: 0.55, envMapIntensity: 1.0 }); M.envMaps.push(M.glass);
M.tunnel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.0, side: THREE.FrontSide, map: T.concrete });
M.water = new THREE.MeshStandardMaterial({ color: 0x0b2236, roughness: 0.06, metalness: 0.55, normalMap: T.waterNormal, normalScale: new THREE.Vector2(0.9, 0.9), transparent: true, opacity: 0.93, envMapIntensity: 1.3 }); M.envMaps.push(M.water);
M.glowPoints = new THREE.ShaderMaterial({
  uniforms: { uMap: { value: T.glow }, uScale: { value: 400 }, uNight: { value: 0 }, uTime: { value: 0 } },
  vertexShader: `attribute float size; attribute vec3 color; attribute float phase; varying vec3 vC; varying float vA; uniform float uScale; uniform float uNight; uniform float uTime;
    void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); float d = -mv.z; vA = clamp(uNight,0.0,1.0); if(phase>0.0){ vA *= 0.5+0.5*step(0.0, sin(uTime*phase*3.0)); } gl_PointSize = size * uScale / max(d,1.0); gl_PointSize = min(gl_PointSize, 96.0); vA *= smoothstep(3.0, 22.0, d); gl_Position = projectionMatrix * mv; if(d > 900.0) gl_PointSize = 0.0; }`,
  fragmentShader: `uniform sampler2D uMap; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vC * t.rgb * 1.1, t.a * vA); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });

G.Tex = T; G.Mats = M;
})(window.G = window.G || {});
