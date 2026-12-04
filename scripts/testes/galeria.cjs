// Passagens da galeria: chegada, obra pelo endereco, links, celular. node scripts/testes/galeria.cjs
const { pw, saida, url, CHROMIUM, folha } = require('./lib.cjs');
(async () => {
  const b = await pw.chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }); const f = [];
  const abre = async (q, vp, opt = {}) => { const c = await b.newContext({ viewport: vp, ...opt }), p = await c.newPage(); p.erros = []; p.on('console', (m) => { if (m.type() === 'error') p.erros.push(m.text().slice(0, 300)); }); p.on('pageerror', (e) => p.erros.push('PAGEERR ' + e.message)); await p.goto(url(q), { waitUntil: 'commit' }); return p; };
  const foto = async (p, n) => { const s = saida(`gal-${n}.png`); await p.screenshot({ path: s }); f.push(s); };
  const D = { width: 1440, height: 810 };
  let p = await abre('galeria/', D); await p.waitForTimeout(700); await foto(p, '0'); await p.waitForTimeout(5000); await foto(p, '1'); await p.mouse.click(720, 700); await p.waitForTimeout(2500); await foto(p, '2'); console.log(p.erros); await p.close();
  for (const id of ['aparecida-rogai-por-nos', process.argv[2] || 'tetrapode-concreto-pixel']) { p = await abre('galeria/?obra=' + id, D); await p.waitForTimeout(9000); await foto(p, 'obra-' + f.length); console.log(id, p.url(), 'dialogo:', await p.locator('[role=dialog][aria-label^="Inspe"]').count(), 'link:', await p.locator('.cinema-top-mar-link').getAttribute('href').catch(() => null), p.erros); await p.close(); }
  const m = await abre('galeria/', { width: 390, height: 844 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await m.waitForTimeout(5000); await foto(m, 'm'); console.log('estouro', await m.evaluate(() => document.documentElement.scrollWidth - innerWidth), m.erros); await m.close(); const mm = f.pop();
  folha(f, saida('gal.jpg'), 2, 1800); console.log(mm); await b.close();
})();
