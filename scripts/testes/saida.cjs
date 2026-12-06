// Saida de uma parada: quadros da camera enquanto a bateira contorna a forma. node saida.cjs 1,2,6
const { abrir, saida, folha } = require('./lib.cjs');
(async () => {
  const horas = (process.argv[2] || '1').split(',').map(Number), W = 960, H = 540, fotos = [];
  const { b, p, erros } = await abrir('bateira/?teste&fixo', { width: W, height: H }); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelector('#acoes button')?.click()); await p.waitForTimeout(400);
  for (const h of horas) {
    await p.evaluate((h) => { __bateira.irPara(h); __bateira.por(__bateira.marcos[h] - 2); }, h); await p.mouse.move(W / 2, H / 2);
    for (let i = 0; i < 80; i++) { if ((await p.evaluate(() => __bateira.estado.fase)) === 'mira') break; await p.waitForTimeout(100); }
    await p.waitForTimeout(500); await p.evaluate(() => __bateira.pular());
    for (let i = 0; i < 6; i++) { await p.waitForTimeout(1700); const k = saida(`s${h}_${i}.jpg`); await p.screenshot({ path: k, type: 'jpeg', quality: 70 }); fotos.push(k); }
  }
  folha(fotos, saida('saida.jpg'), 6, 2400); console.log([...new Set(erros)].join('\n') || 'sem erros'); await b.close();
})();
