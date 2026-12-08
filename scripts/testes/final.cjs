// 4h (Espinhaco), 5h: a chegada a remo, o arrastao na areia, o copo, a aurora, o nome na areia, a onda, o registro.
// node final.cjs [tecla] [w h]   (sem "tecla": puxa arrastando para baixo e escreve com o mouse; com "tecla": espaco e nome digitado)
const { abrir, est, ate, saida, folha } = require('./lib.cjs');
(async () => {
  const tecla = process.argv[2] === 'tecla', W = +process.argv[3] || 1280, H = +process.argv[4] || 720, fotos = [];
  const { b, p, erros } = await abrir('bateira/?teste&fixo', { width: W, height: H }); await p.waitForTimeout(800); await p.evaluate(() => document.querySelector('#acoes button')?.click());
  const foto = async () => { const k = saida('f' + fotos.length + '.png'); await p.screenshot({ path: k }); fotos.push(k); };
  await p.evaluate(() => { const n = __bateira.estado.horas - 2; __bateira.irPara(n); __bateira.por(__bateira.naHora(n, 0.5)); }); await p.mouse.move(W / 2, H / 2); await p.waitForTimeout(6500); await foto();
  await p.evaluate(() => { const n = __bateira.estado.horas - 1; __bateira.irPara(n); __bateira.cid = 0.8; __bateira.por(__bateira.marcos[n] - 4); }); await ate(p, (e) => e.fase === 'mao');
  if (!(await ate(p, (e) => e.naPraia, 15000))) throw new Error('nao chegou na praia');
  await p.waitForTimeout(3500); await foto(); await p.waitForTimeout(8500); await foto();
  // puxar: arrastos para baixo, ou o espaco segurado
  const t0 = Date.now(); let n = 0;
  if (tecla) await p.keyboard.down('Space');
  while (Date.now() - t0 < 60000) {
    const e = await est(p); if (e.apagou) break;
    if (!tecla) { const x = W * (0.45 + 0.1 * Math.sin(n)); await p.mouse.move(x, H * 0.3); await p.mouse.down(); await p.mouse.move(x, H * 0.82, { steps: 6 }); await p.mouse.up(); } else await p.waitForTimeout(80);
    if (n === 8 || n === 30) await foto(); n++;
  }
  if (tecla) await p.keyboard.up('Space');
  console.log('puxado em', Date.now() - t0, 'ms,', n, 'puxadas'); await p.waitForTimeout(2500); await foto(); await p.waitForTimeout(3000); await foto();
  // a luz do copo vai pro ceu: segurar e soltar
  if (tecla) { await p.keyboard.down('Space'); await p.waitForTimeout(1600); await p.keyboard.up('Space'); }
  else { await p.mouse.move(W / 2, H / 2); await p.mouse.down(); await p.waitForTimeout(1600); await p.mouse.up(); }
  if (!(await ate(p, (e) => e.subiu, 8000))) console.log('a luz nao subiu com o gesto');
  await p.waitForTimeout(3000); await foto(); await p.waitForTimeout(6000); await foto(); console.log('estrelas', (await est(p)).estrelas);
  await ate(p, (e) => e.fase === 'aurora', 30000); await p.waitForTimeout(5000); await foto(); await p.waitForTimeout(9000); await foto();
  await ate(p, (e) => e.fase === 'areia', 30000); await p.waitForTimeout(3500); await foto();

  // o nome: com o mouse, um risco que lembra uma onda e um peixe; ou digitado
  if (tecla) await p.evaluate(() => __bateira.escrever('Maré'));
  else { const cx = W * 0.5, cy = H * 0.55; await p.mouse.move(cx - 160, cy); await p.mouse.down(); for (let k = 0; k <= 40; k++) await p.mouse.move(cx - 160 + k * 8, cy + Math.sin(k * 0.45) * 28, { steps: 2 }); await p.mouse.up(); await p.mouse.move(cx + 190, cy - 30); await p.mouse.down(); await p.mouse.move(cx + 230, cy + 30, { steps: 5 }); await p.mouse.move(cx + 270, cy - 30, { steps: 5 }); await p.mouse.up(); }
  await p.waitForTimeout(900); await foto(); const e1 = await est(p); console.log('escrito', e1.escrito.toFixed(2), 'm');
  await p.click('#a-pronto'); await p.waitForTimeout(3000); await foto();
  // o registro: olhar a cidade de dia, depois o mar de noite
  await p.click('[data-olhar="cidade"]'); await p.$eval('#a-luz', (el) => { el.value = '95'; el.dispatchEvent(new Event('input')); }); await p.waitForTimeout(3000); await foto();
  await p.click('[data-olhar="mar"]'); await p.$eval('#a-luz', (el) => { el.value = '8'; el.dispatchEvent(new Event('input')); }); await p.waitForTimeout(3000); await foto();
  await p.click('#a-onda'); await ate(p, (e) => e.lava > 2.2, 10000); await foto(); await ate(p, (e) => e.fase === 'fim', 20000); await p.waitForTimeout(2600); await foto();
  await p.click('[data-grupo="formato"] [data-v="post"]'); await p.click('[data-grupo="revelacao"] [data-v="ciano"]'); await p.waitForTimeout(400); await foto();
  const fim = await est(p); console.log('video', fim.video, 'fase', fim.fase);
  console.log(JSON.stringify(fim).slice(0, 300)); console.log([...new Set(erros)].join('\n') || 'sem erros'); await b.close(); folha(fotos, saida('final.png'));
})();
