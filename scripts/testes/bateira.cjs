// Pesca: mira, lance da tarrafa, malha, remanso, partida. node bateira.cjs 0,2,5 [w h]
const { abrir, est, ate, saida, folha } = require('./lib.cjs');
(async () => {
  const horas = (process.argv[2] || '0,1,2').split(',').map(Number), W = +process.argv[3] || 1280, H = +process.argv[4] || 720, fotos = [];
  const { b, p, erros } = await abrir('bateira/?teste&fixo', { width: W, height: H }); await p.waitForTimeout(1500);
  const foto = async () => { const k = saida('b' + fotos.length + '.png'); await p.screenshot({ path: k }); fotos.push(k); };
  if (!process.env.SEM_ABERTURA) await foto(); await p.evaluate(() => document.querySelector('#acoes button')?.click());
  for (const h of horas) {
    await p.evaluate((h) => { __bateira.irPara(h); __bateira.por(__bateira.marcos[h] - 30); }, h); await p.mouse.move(W / 2, H / 2); await p.waitForTimeout(2600); await foto(); await ate(p, (e) => e.fase === 'mira');
    const e = await est(p); await p.mouse.move((e.ret[0] * 0.5 + 0.5) * W, (0.5 - e.ret[1] * 0.5) * H); await p.waitForTimeout(1200); await p.mouse.down(); await p.waitForTimeout(1500); await foto(); await ate(p, (e) => e.acerto > 0.8); await p.mouse.up();
    if (!(await ate(p, (e) => e.fase === 'lance', 3000))) continue; await p.waitForTimeout(450); await foto(); await p.waitForTimeout(350); await foto();
    await ate(p, (e) => e.fase === 'pega'); await p.waitForTimeout(700); await foto(); await ate(p, (e) => e.fase === 'remanso'); await p.waitForTimeout(2300); await foto();
    await p.mouse.down(); await ate(p, (e) => e.fase === 'deriva'); await p.mouse.up(); await p.waitForTimeout(1800); await foto();
  }
  console.log(JSON.stringify(await est(p))); console.log([...new Set(erros)].join('\n') || 'sem erros'); await b.close(); folha(fotos, saida('bateira.png'));
})();
