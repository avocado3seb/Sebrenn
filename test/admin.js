/* Admin-Test: Avocado3seb mit Passwort wird Admin, ohne Passwort umbenannt; Kick und Wetter für alle. */
const { chromium } = require('playwright');
(async () => {
  const base = process.env.BASE || 'http://127.0.0.1:8787/'; const errs = [];
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const open = async (n) => { const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => errs.push(n + ' ' + e.message)); await p.goto(base); await p.waitForFunction(() => !document.getElementById('menu').classList.contains('hidden'), { timeout: 280000 }); return p; };
  const A = await open('A'), B = await open('B');
  await A.evaluate(() => { G.Net.adminKey = 'test123'; G.Net.connect('Avocado3seb', 'adm'); G.UI.startGame(false); });
  await B.evaluate(() => { G.Net.adminKey = 'falsch'; G.Net.connect('Avocado3seb', 'adm'); G.UI.startGame(false); });
  await A.waitForTimeout(4000);
  console.log('A', JSON.stringify(await A.evaluate(() => ({ admin: G.Net.admin, name: G.Net.name, peers: Array.from(G.Net.peers.values()).map(p => p.name), flag: G.Career.data.flags.admin }))));
  console.log('B', JSON.stringify(await B.evaluate(() => ({ admin: G.Net.admin, name: G.Net.name, peers: Array.from(G.Net.peers.values()).map(p => p.name + (p.admin ? ' (admin)' : '')) }))));
  await A.evaluate(() => G.Net.setEnv('storm', 22)); await B.waitForTimeout(1500); console.log('B Wetter', JSON.stringify(await B.evaluate(() => ({ w: G.FX.weather, h: G.FX.hour.toFixed(1) }))));
  await B.evaluate(() => G.Net.send({ t: 'env', weather: 'fog', hour: 5 })); await A.waitForTimeout(1200); console.log('A nach Nicht-Admin-Versuch', JSON.stringify(await A.evaluate(() => G.FX.weather)));
  await A.evaluate(() => { const id = Array.from(G.Net.peers.keys())[0]; G.Net.kick(id); }); await B.waitForTimeout(2000);
  console.log('B nach Kick', JSON.stringify(await B.evaluate(() => ({ connected: G.Net.connected }))), 'A peers', await A.evaluate(() => G.Net.peers.size));
  await A.evaluate(() => { G.Game.mode = 'drive'; document.getElementById('overlay').classList.add('hidden'); G.UI.togglePause(); G.UI.adminPanel(); }); await A.waitForTimeout(800); await A.screenshot({ path: 'test/out_admin.png' });
  console.log(errs.slice(0, 8).join('\n') || 'keine Fehler'); await b.close();
})();
