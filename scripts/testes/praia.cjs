// A entrada: estados da mare, escolha, transicao, retrato. node scripts/testes/praia.cjs
const { pw, saida, url, CHROMIUM, folha } = require('./lib.cjs');
(async () => {
  const b = await pw.chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const nova = async (vp, opt = {}) => { const c = await b.newContext({ viewport: vp, ...opt }), p = await c.newPage(); p.erros = []; p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) p.erros.push(m.text().slice(0, 500)); }); p.on('pageerror', (e) => p.erros.push('PAGEERR ' + e.message)); await p.goto(url('')); await p.waitForTimeout(3500); return p; };
  const p = await nova({ width: 1440, height: 810 }), f = []; const foto = async (pg, n) => { const s = saida(`praia-${n}.png`); await pg.screenshot({ path: s }); f.push(s); };
  await foto(p, 'repouso'); await p.mouse.move(260, 420, { steps: 8 }); await p.waitForTimeout(2200); await foto(p, 'areia');
  await p.mouse.move(1150, 400, { steps: 12 }); await p.waitForTimeout(2600); await foto(p, 'mar'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(1500); console.log('foco', await p.evaluate(() => document.activeElement.id));
  for (const r of [0.2, 0.42, 0.62, 0.8]) { await p.evaluate((v) => { __praia.rede = v; }, r); await p.waitForTimeout(180); await foto(p, 'rede' + r); } await p.evaluate(() => { __praia.rede = 0; });
  console.log('fps', await p.evaluate(() => Math.round(__praia.q.fps)), 'dpr', await p.evaluate(() => __praia.q.dpr));
  await p.mouse.move(1180, 300); await p.waitForTimeout(300); const t = Date.now(); await Promise.all([p.waitForURL(/bateira/, { timeout: 15000, waitUntil: 'commit' }), p.mouse.click(1330, 240)]); console.log('clique no mar ->', p.url(), Date.now() - t, 'ms', p.erros);
  const m = await nova({ width: 390, height: 844 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 3 }); await foto(m, 'm-repouso'); await m.touchscreen.tap(340, 800 - 130); await m.waitForTimeout(1800); await foto(m, 'm-areia'); await m.touchscreen.tap(330, 160); await m.waitForTimeout(2200); await foto(m, 'm-mar'); console.log('celular fps', await m.evaluate(() => Math.round(__praia.q.fps)), m.erros);
  await Promise.all([m.waitForURL(/galeria/, { timeout: 15000, waitUntil: 'commit' }), m.locator('#areia').tap()]); console.log('toque no nome ->', m.url());
  folha(f.filter((x) => !/m-/.test(x)), saida('praia.jpg'), 2, 1900); folha(f.filter((x) => /m-/.test(x)), saida('praia-m.jpg'), 3, 1500); await b.close();
})();
