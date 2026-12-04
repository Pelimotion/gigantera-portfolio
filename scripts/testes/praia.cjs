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
  const m = await nova({ width: 390, height: 844 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 3 }); await foto(m, 'm-repouso'); console.log('celular fps', await m.evaluate(() => Math.round(__praia.q.fps)), m.erros);
  // arrastar mexe a mare e nao escolhe; um toque na areia escolhe
  const m0 = await m.evaluate(() => __praia.mare); await m.touchscreen.tap(200, 700).catch(() => {}); await m.waitForURL(/galeria/, { timeout: 15000, waitUntil: 'commit' }); console.log('um toque na areia ->', m.url(), 'mare antes', m0.toFixed(2));
  await m.context().close(); // a galeria pesada aberta ao lado atrasa a navegacao seguinte (teste intermitente)
  const m2 = await nova({ width: 390, height: 844 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 3 }); await Promise.all([m2.waitForURL(/bateira/, { timeout: 15000, waitUntil: 'commit' }), m2.locator('#mar .nome').tap()]); console.log('toque no nome do mar ->', m2.url());
  folha(f.filter((x) => !/m-/.test(x)), saida('praia.jpg'), 2, 1900);  await b.close();
})();
