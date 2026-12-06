// Tela composta: grava os quadros que o navegador realmente mostra (CDP screencast) navegando na Bateira e acusa quadros pretos.
// node tela.cjs [segundos] [hora] [w h] ; JANELA=1 abre com janela
const { pw, CHROMIUM, url, saida } = require('./lib.cjs'); const fs = require('fs'), { execSync } = require('child_process');
(async () => {
  const seg = +process.argv[2] || 15, hora = +(process.argv[3] || 1), W = +process.argv[4] || 1280, H = +process.argv[5] || 720;
  const b = await pw.chromium.launch({ executablePath: CHROMIUM, headless: !process.env.JANELA, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DSF || 1) })).newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text().slice(0, 300)); });
  await p.goto(url('bateira/?teste' + (process.env.FIXO ? '&fixo' : ''))); await p.waitForFunction(() => !document.querySelector('#acoes')?.hidden, null, { timeout: 60000 }); await p.waitForTimeout(1000);
  await p.evaluate(() => document.querySelector('#acoes button')?.click()); await p.evaluate((h) => __bateira.irPara(h), hora); await p.waitForTimeout(3000);
  const dir = saida('tela'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await p.context().newCDPSession(p); let n = 0; const ts = [];
  cdp.on('Page.screencastFrame', async (f) => { const k = n++; ts.push(f.metadata.timestamp); fs.writeFileSync(`${dir}/${String(k).padStart(5, '0')}.jpg`, Buffer.from(f.data, 'base64')); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 40, maxWidth: 320, maxHeight: 180, everyNthFrame: 1 });
  const t = Date.now(); let k = 0;
  while (Date.now() - t < seg * 1000) { k++; await p.mouse.move(W / 2 + Math.sin(k * 0.3) * W * 0.3, H / 2 + Math.cos(k * 0.2) * H * 0.2); if (k % 40 === 10) await p.mouse.down(); if (k % 40 === 25) await p.mouse.up(); await p.waitForTimeout(50); }
  const est = await p.evaluate(() => { const e = __bateira.estado; return { fps: +e.fps.toFixed(1), dpr: +e.dpr.toFixed(2), trocas: e.trocas }; }); console.log('ESTADO', JSON.stringify(est));
  await cdp.send('Page.stopScreencast'); await p.waitForTimeout(300);
  const lum = execSync(`ffmpeg -v error -pattern_type glob -i '${dir}/*.jpg' -vf "signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -f null -`).toString().split('\n').filter((l) => l.includes('YAVG')).map((l) => +l.split('=')[1]);
  const ruins = []; for (let i = 2; i < lum.length - 2; i++) { const viz = (lum[i - 2] + lum[i - 1] + lum[i + 1] + lum[i + 2]) / 4; if (viz > 8 && lum[i] < viz * 0.5) ruins.push([i, lum[i].toFixed(1), viz.toFixed(1)]); }
  console.log(JSON.stringify({ quadros: n, media: (lum.reduce((a, b) => a + b, 0) / lum.length).toFixed(1), min: Math.min(...lum).toFixed(1), quedas: ruins.length })); ruins.slice(0, 20).forEach((r) => console.log('QUEDA', r.join(' ')));
  console.log(erros.join('\n') || 'sem erros'); await b.close();
})();
