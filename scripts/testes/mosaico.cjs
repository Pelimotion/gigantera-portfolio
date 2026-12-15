// O mosaico de nomes na cena: escreve o nome a mao, chama a onda, fotografa a subida da camera e o cartao.
// Com o servidor de teste (servenomes.mjs, porta 5195, com banco falso): node mosaico.cjs rotulo 1280 720
const { pw, CHROMIUM, saida } = require('./lib.cjs');
const [rot, W, H] = [process.argv[2], +process.argv[3], +process.argv[4]], BASE = process.env.BASE || `http://localhost:${process.env.PORTA || 5195}/`, OUT = saida('mos-');
(async () => {
  const b = await pw.chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }); const p = await c.newPage(); const erros = [];
  p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text().slice(0, 160)); });
  await p.goto(BASE + 'bateira/?teste&fixo'); await p.waitForFunction(() => !document.querySelector('#acoes')?.hidden, null, { timeout: 90000 }); await p.click('#acoes button'); await p.waitForTimeout(2500);
  await p.evaluate(() => __bateira.fimDireto()); await p.waitForTimeout(5000);
  // escreve um "M" e um laco, a mao
  const pts = [[0.38, 0.62], [0.42, 0.48], [0.46, 0.6], [0.5, 0.48], [0.54, 0.62]]; await p.mouse.move(W * pts[0][0], H * pts[0][1]); await p.mouse.down();
  for (const [x, y] of pts.slice(1)) await p.mouse.move(W * x, H * y, { steps: 8 }); await p.mouse.up();
  await p.mouse.move(W * 0.57, H * 0.56); await p.mouse.down(); for (let k = 0; k <= 24; k++) { const a = (k / 24) * 6.28; await p.mouse.move(W * (0.6 + Math.cos(a) * 0.03), H * (0.56 + Math.sin(a) * 0.05)); } await p.mouse.up();
  const ass = await p.evaluate(() => __bateira.mosaico().ass); console.log('assinatura', ass ? (ass.d ? 'traco ' + ass.d.length + ' b64' : 'texto ' + ass.s) : null);
  await p.waitForTimeout(600); await p.click('#a-pronto'); await p.waitForTimeout(3000); await p.click('#a-onda');
  const f = []; const t0 = Date.now(); let tirou = 0; const marcas = [3, 6, 9];
  while (Date.now() - t0 < 30000) {
    const m = await p.evaluate(() => ({ ...__bateira.mosaico(), fase: __bateira.estado.fase, leg: document.querySelector('.legenda p:not(.vai)')?.textContent || '' }));
    if (m.tMos >= marcas[tirou]) { const n = `${OUT}${rot}-${tirou}.png`; await p.screenshot({ path: n }); f.push(n); console.log('tMos', m.tMos.toFixed(1), JSON.stringify(m.m), '|', m.leg); tirou++; }
    if (m.fase === 'fim' || tirou >= marcas.length) break; await p.waitForTimeout(150);
  }
  await p.waitForTimeout(3500); const n = `${OUT}${rot}-cartao.png`; await p.screenshot({ path: n }); f.push(n);
  console.log('fase', await p.evaluate(() => __bateira.estado.fase), 'erros', JSON.stringify([...new Set(erros)]));
  require('child_process').execSync(`ffmpeg -v error -y ${f.map((x) => '-i ' + x).join(' ')} -filter_complex "${f.map((_, k) => `[${k}]scale=-1:540[s${k}];`).join('')}${f.map((_, k) => `[s${k}]`).join('')}hstack=inputs=${f.length}" ${OUT}${rot}.jpg`);
  await b.close();
})();
