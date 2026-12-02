const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 640, height: 400 } });
  await p.goto('file://' + path.resolve(__dirname, '../dist/index.html')); await p.waitForFunction(() => !document.getElementById('menu').classList.contains('hidden'), { timeout: 280000 });
  await p.evaluate(() => { document.querySelectorAll('.mbtn').forEach(x => /Freie Fahrt/i.test(x.textContent) && x.click()); }); await p.waitForTimeout(6000);
  console.log(JSON.stringify(await p.evaluate(() => { const P = G.AI.peds; const m = P.parts.body; return { n: P.list.length, count: m.count, col: Array.from(m.instanceColor.array.slice(0, 9)).map(v => +v.toFixed(2)), mat: m.material.type, vc: m.material.vertexColors, hasColorAttr: !!m.geometry.attributes.color, colAttr: Array.from(m.geometry.attributes.color.array.slice(0, 6)).map(v => +v.toFixed(2)), head: P.parts.head.material.type, sample: P.list[0] && P.list[0].jacketC }; })));
  await b.close();
})();
