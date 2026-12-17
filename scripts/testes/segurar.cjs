// Segurar perto da forma (rodada 11): o anel nunca para no meio, arma em ~1 s e a obra abre.
// Mouse: A segura e solta armado; B solta cedo e segura de novo; C arma antes da chegada (lance guardado).
// Toque (390x844): dedo parado, dedo que escorrega, e "segure para seguir" na obra.
// Sai com codigo 1 se algum cenario falhar. Foto da obra no toque em SAIDA/segurar-toque.png.
const { abrir, est, saida } = require('./lib.cjs');
const falhas = [];
const confere = (ok, txt) => { console.log((ok ? 'ok    ' : 'FALHA ') + txt); if (!ok) falhas.push(txt); };

async function mouse() {
  const W = 1280, H = 720;
  const { b, p, erros } = await abrir('bateira/?teste&fixo', { width: W, height: H });
  await p.waitForFunction(() => !document.querySelector('#acoes')?.hidden, null, { timeout: 90000 });
  await p.click('#b-comecar', { timeout: 60000 }); await p.waitForTimeout(2500);
  const anel = () => p.evaluate(() => +getComputedStyle(document.querySelector('#mira')).getPropertyValue('--p') || 0);
  for (const [h, cen] of [[0, 'A'], [1, 'B'], [2, 'C'], [5, 'B']]) {
    await p.evaluate((h) => { __bateira.irPara(h); __bateira.por(__bateira.marcos[h] - 30); }, h);
    await p.mouse.move(W * 0.3, H * 0.7); await p.waitForTimeout(1500);
    const t0 = Date.now(); let ap = 0, estado = 0, parado = 0, ult = -1, tUlt = 0, armou = 0, obra = 0;
    while (Date.now() - t0 < 45000) {
      const e = await est(p), a = await anel(), t = (Date.now() - t0) / 1000;
      if (e.folga < (cen === 'C' ? 15 : 14) && !ap) { ap = t; await p.mouse.down(); estado = 1; }
      if (ap && estado && e.fase !== 'lance' && e.fase !== 'pega') {
        if (Math.abs(a - ult) < 0.005 && a > 0.05 && a < 0.99 && (estado === 1 || estado === 3)) parado = Math.max(parado, t - tUlt); else { ult = a; tUlt = t; }
      }
      if (cen === 'B' && estado === 1 && t - ap > 0.4) { await p.mouse.up(); estado = 2; }
      if (cen === 'B' && estado === 2 && t - ap > 1.4) { await p.mouse.down(); estado = 3; }
      if (e.acerto > 0.5 && (estado === 1 || estado === 3)) { await p.mouse.up(); armou = t - ap; estado = 4; }
      if (e.fase === 'remanso') { obra = t - ap; break; }
      await p.waitForTimeout(60);
    }
    await p.mouse.up();
    confere(obra > 0 && armou > 0 && armou < (cen === 'B' ? 5 : 3) && parado < 0.6,
      `mouse hora ${h} ${cen}: armou ${armou.toFixed(1)} s, obra ${obra.toFixed(1)} s, anel parado no maximo ${parado.toFixed(2)} s`);
  }
  confere(!erros.length, 'mouse sem erros de console ' + JSON.stringify([...new Set(erros)]));
  await b.close();
}

async function toque() {
  const W = 390, H = 844;
  const { b, p, erros } = await abrir('bateira/?teste&fixo', { width: W, height: H }, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const cdp = await p.context().newCDPSession(p);
  const dedo = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  await p.waitForFunction(() => !document.querySelector('#acoes')?.hidden, null, { timeout: 90000 });
  await p.tap('#b-comecar', { timeout: 60000 }); await p.waitForTimeout(2500);
  for (const [h, escorrega] of [[1, false], [2, true]]) {
    await p.evaluate((h) => { __bateira.irPara(h); __bateira.por(__bateira.marcos[h] - 30); }, h); await p.waitForTimeout(1500);
    const t0 = Date.now(); let ap = 0, y = H * 0.55, armou = 0, seguiu = '';
    while (Date.now() - t0 < 40000) {
      const e = await est(p), t = (Date.now() - t0) / 1000;
      if (e.folga < 14 && !ap) { ap = t; await dedo('touchStart', W / 2, y); }
      if (ap > 0 && escorrega && t - ap < 1.2) { y -= 4; await dedo('touchMove', W / 2, y); }
      if (ap > 0 && e.acerto > 0.5) { armou = t - ap; await dedo('touchEnd'); ap = -1; }
      if (e.fase === 'remanso') {
        await p.waitForTimeout(2600);
        if (escorrega) await p.screenshot({ path: saida('segurar-toque.png') });
        await dedo('touchStart', W / 2, H * 0.3); const t1 = Date.now();
        while (Date.now() - t1 < 4000) { if ((await est(p)).fase !== 'remanso') break; await p.waitForTimeout(100); }
        await dedo('touchEnd'); const e3 = await est(p); seguiu = `${((Date.now() - t1) / 1000).toFixed(1)} s, hora ${e3.hora}`;
        confere(e3.hora === h + 1, `toque hora ${h} ${escorrega ? 'escorregando' : 'parado'}: armou ${armou.toFixed(1)} s, seguiu em ${seguiu}`);
        break;
      }
      await p.waitForTimeout(80);
    }
    if (!seguiu) confere(false, `toque hora ${h}: a obra nao abriu`);
  }
  confere(!erros.length, 'toque sem erros de console ' + JSON.stringify([...new Set(erros)]));
  await b.close();
}

// B inclui 1,4 s de pausa proposital; os tempos sao de relogio e crescem com a maquina carregada.
(async () => {
  try { await mouse(); await toque(); } catch (e) { confere(false, 'quebrou: ' + e.message.split('\n')[0]); }
  console.log(falhas.length ? `${falhas.length} falhas` : 'tudo certo');
  process.exit(falhas.length ? 1 : 0);
})();
