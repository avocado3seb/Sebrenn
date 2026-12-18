/* Zwei Browser im selben Raum: sehen sie sich, kommt Chat an, startet ein Online-Rennen bei beiden? (BASE=http://127.0.0.1:8787) */
const { chromium } = require('playwright');
(async () => {
  const base = process.env.BASE || 'http://127.0.0.1:8787/'; const errs = [];
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const open = async (name) => { const p = await (await b.newContext({ viewport: { width: 800, height: 450 } })).newPage(); p.on('pageerror', e => errs.push(name + ' PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/GPU stall|GL Driver/.test(m.text())) errs.push(name + ' ' + m.text().slice(0, 200)); });
    await p.goto(base); await p.waitForFunction(() => !document.getElementById('menu').classList.contains('hidden'), { timeout: 280000 }); return p; };
  const A = await open('A'), B = await open('B');
  for (const [p, n] of [[A, 'Anna'], [B, 'Ben']]) await p.evaluate(n => { G.Net.connect(n, 'test'); G.UI.startGame(false); }, n);
  await A.waitForTimeout(3000); for (const p of [A, B]) await p.evaluate(() => { const o = document.getElementById('ok'); o && o.click(); G.Career.data.flags.tutDone = true; });
  await A.keyboard.down('KeyW'); await A.waitForTimeout(9000);
  const st = p => p.evaluate(() => ({ conn: G.Net.connected, id: G.Net.id, peers: Array.from(G.Net.peers.values()).map(x => ({ name: x.name, car: x.spec.name, buf: x.buf.length, x: Math.round(x.x), z: Math.round(x.z), vis: x.model.group.visible })), me: [Math.round(G.Game.player.pos.x), Math.round(G.Game.player.pos.z)] }));
  console.log('A', JSON.stringify(await st(A))); console.log('B', JSON.stringify(await st(B)));
  await A.evaluate(() => G.Net.chat('Hallo Ben!')); await B.waitForTimeout(1500); console.log('B chat', JSON.stringify(await B.evaluate(() => G.Net.log)));
  await A.evaluate(() => G.Net.startRace('e3')); await A.waitForTimeout(3000);
  console.log('race', JSON.stringify(await A.evaluate(() => G.Career.active && { ev: G.Career.active.e.id, online: G.Career.active.online, cd: +G.Career.active.cd.toFixed(1) })), JSON.stringify(await B.evaluate(() => G.Career.active && { ev: G.Career.active.e.id, online: G.Career.active.online, opp: G.Career.active.opp.length })));
  await B.screenshot({ path: process.env.OUT || 'test/out_mp.png' }); await A.close(); await B.waitForTimeout(2500);
  console.log('B nach Trennen', JSON.stringify(await B.evaluate(() => G.Net.peers.size)));
  console.log(errs.slice(0, 10).join('\n') || 'keine Fehler'); await b.close();
})();
