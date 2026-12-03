// 4h (Espinhaco), 5h (arrastao), aurora, cartao. node final.cjs [tecla] [w h]
const { abrir, est, ate, saida, folha } = require('./lib.cjs');
(async () => {
  const tecla = process.argv[2] === 'tecla', W = +process.argv[3] || 1280, H = +process.argv[4] || 720, fotos = [];
  const { b, p, erros } = await abrir('bateira/?teste&fixo', { width: W, height: H }); await p.waitForTimeout(800); await p.evaluate(() => document.querySelector('#acoes button')?.click());
  const foto = async () => { const k = saida('f' + fotos.length + '.png'); await p.screenshot({ path: k }); fotos.push(k); };
  await p.evaluate(() => { const n = __bateira.estado.horas - 2; __bateira.irPara(n); __bateira.por(__bateira.naHora(n, 0.5)); }); await p.mouse.move(W / 2, H / 2); await p.waitForTimeout(6500); await foto();
  await p.evaluate(() => { const n = __bateira.estado.horas - 1; __bateira.irPara(n); __bateira.cid = 0.8; __bateira.por(__bateira.marcos[n] - 4); }); await ate(p, (e) => e.fase === 'mao'); await p.waitForTimeout(6000); await foto();
  const t0 = Date.now(); let n = 0;
  if (tecla) await p.keyboard.down('Space'); else await p.mouse.down();
  while (Date.now() - t0 < 45000) { const e = await est(p); if (e.apagou) break; if (!tecla) { const a = n * 0.35; await p.mouse.move(W * (0.5 + 0.3 * Math.cos(a)), H * (0.72 + 0.16 * Math.sin(2 * a)), { steps: 3 }); } else await p.waitForTimeout(60); if (n === 20 || n === 70) await foto(); n++; }
  if (tecla) await p.keyboard.up('Space'); else await p.mouse.up();
  console.log('puxado em', Date.now() - t0, 'ms'); await p.waitForTimeout(3000); await foto(); await p.waitForTimeout(4000); await foto();
  await ate(p, (e) => e.fase === 'aurora', 30000); await p.waitForTimeout(4000); await foto(); await ate(p, (e) => e.fase === 'fim', 40000); await p.waitForTimeout(3500); await foto();
  console.log(JSON.stringify(await est(p)).slice(0, 300)); console.log([...new Set(erros)].join('\n') || 'sem erros'); await b.close(); folha(fotos, saida('final.png'));
})();
