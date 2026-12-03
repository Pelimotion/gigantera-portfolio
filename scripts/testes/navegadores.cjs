// Firefox e WebKit nas tres portas. Requer PLAYWRIGHT_BROWSERS_PATH com os navegadores baixados. node navegadores.cjs [firefox,webkit]
const { pw, url, saida } = require('./lib.cjs');
(async () => {
  for (const nome of (process.argv[2] || 'firefox,webkit').split(',')) for (const q of ['', 'galeria/', 'bateira/?teste&fixo']) {
    let b; try {
      b = await pw[nome].launch({ headless: true }); const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); const er = [];
      p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) er.push(m.text().slice(0, 300)); }); p.on('pageerror', (e) => er.push('PAGEERR ' + e.message));
      await p.goto(url(q), { waitUntil: 'commit' });
      if (q.startsWith('bateira')) { await p.waitForFunction(() => !document.querySelector('#acoes')?.hidden, null, { timeout: 40000 }); await p.waitForTimeout(3000); await p.evaluate(() => document.querySelector('#acoes button').click()); }
      await p.waitForTimeout(6000); await p.screenshot({ path: saida(`nav_${nome}_${q.split('/')[0] || 'praia'}.png`) });
      console.log(nome, q || '/', q === '' ? await p.evaluate(() => `viva ${document.documentElement.classList.contains('viva')} fps ${Math.round(__praia.q.fps)}`) : '', 'erros:', [...new Set(er)].filter((x) => !/not read by fragment|lose_context|context was lost/i.test(x)).join(' | ').slice(0, 600) || 'nenhum');
    } catch (e) { console.log(nome, q, 'FALHA', e.message.slice(0, 400)); } await b?.close();
  }
})();
