// Noite inteira da Bateira, sozinha (?auto). ~10 min. FOTOS=1 grava um quadro a cada 6 s. Mostra fps minimo e erros.
const { abrir, saida } = require('./lib.cjs');
(async () => {
  const { b, p, erros } = await abrir('bateira/?teste&auto', { width: 1440, height: 810 });
  await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('#acoes button').click());
  const t0 = Date.now(); let min = 999, ant = '', n = 0, k = 0;
  while (Date.now() - t0 < 700000) {
    await p.waitForTimeout(500); const e = await p.evaluate(() => __bateira.estado); min = Math.min(min, e.fps || 999);
    const c = e.hora + e.fase; if (c !== ant) { ant = c; console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', c, 'fps', e.fps.toFixed(0), 'dpr', e.dpr.toFixed(2), 'cid', e.cid.toFixed(2)); }
    if (process.env.FOTOS && n++ % 12 === 0) await p.screenshot({ path: saida(`auto_${String(++k).padStart(3, '0')}.png`) });
    if (e.fase === 'fim') break;
  }
  await p.waitForTimeout(3000); await p.screenshot({ path: saida('auto_fim.png') });
  console.log('fps minimo', min.toFixed(0), [...new Set(erros)].join('\n').slice(0, 3000) || 'sem erros'); await b.close();
})();
