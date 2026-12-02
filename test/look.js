/* Bildprüfung: Tageslicht-Straße auf Fußgängerhöhe-ähnlicher Kamera (nur Entwicklung) */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1000, height: 640 } }); const errs = [];
  p.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/GPU stall|GL Driver/.test(t)) errs.push(t.slice(0, 300)); }); p.on('pageerror', e => errs.push('PAGEERROR ' + e.message + ' | ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.goto('file://' + path.resolve(__dirname, '../dist/index.html')); await p.waitForFunction(() => !document.getElementById('menu').classList.contains('hidden'), { timeout: 280000 });
  await p.evaluate(() => { document.querySelectorAll('.mbtn').forEach(x => /Freie Fahrt/i.test(x.textContent) && x.click()); }); await p.waitForTimeout(1500); await p.evaluate(() => { const o = document.getElementById('ok'); o && o.click(); G.Career.data.flags.tutDone = true; document.getElementById('hud').style.display = 'none'; });
  const shot = async (tag, f) => { await p.evaluate(f); await p.waitForTimeout(7000); await p.screenshot({ path: process.env.OUT + '_' + tag + '.png' }); };
  await shot('street', () => { G.FX.hour = 13; G.FX.setWeather('clear', true); G.Game.cam = 1; G.Game.respawnAt(-120, 150, 0); G.Game.player.vel.set(0, 0, 0); G.Game.camInit = false; });
  await shot('ped', () => { G.Game.cam = 1; G.Game.respawnAt(-120, 330, Math.PI); G.Game.camInit = false; const P = G.AI.peds; P.list.length = 0; for (let i = 0; i < 5; i++) { const s = G.AI.pedStyle(); P.list.push(Object.assign({ x: -127 + i * 1.5, z: 318 - i * 0.6, i: -1, j: 2, dir: 1, speed: 1.2, ph: i, state: 'walk', t: 0, vy: 0, y: 14.18, fx: 1, fz: 0, ci: -1 }, s)); } G.AI.density = 0; });
  await shot('night', () => { G.FX.hour = 21.2; G.Game.cam = 0; G.Game.respawnAt(-120, 150, 0); G.Game.camInit = false; });
  console.log(errs.slice(0, 10).join('\n') || 'keine Fehler'); await b.close();
})();
