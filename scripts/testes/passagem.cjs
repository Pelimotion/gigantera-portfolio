// Passagem: grava (screencast) a saida da praia e a chegada do outro lado, atravessando a troca de pagina.
// node passagem.cjs mar|areia  -> folha de contato em SAIDA/passagem-<lado>.jpg
const { pw, CHROMIUM, url, saida } = require('./lib.cjs'); const fs = require('fs'), { execSync } = require('child_process');
(async () => {
  const lado = process.argv[2] || 'mar', W = 1280, H = 720;
  const b = await pw.chromium.launch({ executablePath: CHROMIUM, headless: !process.env.JANELA, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); const erros = []; p.on('pageerror', (e) => erros.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text().slice(0, 200)); });
  await p.goto(url('')); await p.waitForFunction(() => document.documentElement.classList.contains('viva'), null, { timeout: 30000 }); await p.waitForTimeout(1500);
  const dir = saida('passagem-' + lado); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await p.context().newCDPSession(p); let n = 0; const t0 = Date.now(), marcas = [];
  cdp.on('Page.screencastFrame', (f) => { fs.writeFileSync(`${dir}/${String(n++).padStart(5, '0')}.jpg`, Buffer.from(f.data, 'base64')); marcas.push(Date.now() - t0); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 640, maxHeight: 360, everyNthFrame: 1 });
  await p.hover(lado === 'mar' ? '#mar' : '#areia'); await p.waitForTimeout(300); const tClique = Date.now() - t0; await p.click(lado === 'mar' ? '#mar' : '#areia');
  await p.waitForURL(lado === 'mar' ? /bateira/ : /galeria/, { timeout: 15000 }); const tNav = Date.now() - t0;
  await p.waitForFunction(() => !document.getElementById('passagem'), null, { timeout: 20000 }).catch(() => erros.push('passagem nao saiu'));
  const tFim = Date.now() - t0; await p.waitForTimeout(600); await cdp.send('Page.stopScreencast').catch(() => {});
  console.log(JSON.stringify({ quadros: n, navegou_ms: tNav - tClique, abriu_ms: tFim - tClique }));
  // 16 quadros espalhados no tempo
  const pick = []; for (let k = 0; k < 16; k++) { const alvo = tClique + (k / 15) * (tFim + 500 - tClique); let m = 0; marcas.forEach((t, i) => { if (Math.abs(t - alvo) < Math.abs(marcas[m] - alvo)) m = i; }); pick.push(`${dir}/${String(m).padStart(5, '0')}.jpg`); }
  execSync(`ffmpeg -v error -y ${pick.map((x) => '-i ' + x).join(' ')} -filter_complex "${pick.map((_, k) => '[' + k + ']scale=480:270[s' + k + ']').join(';')};${pick.map((_, k) => '[s' + k + ']').join('')}xstack=inputs=16:layout=${pick.map((_, k) => { const x = k % 4, y = Math.floor(k / 4); return (x ? Array(x).fill('w0').join('+') : '0') + '_' + (y ? Array(y).fill('h0').join('+') : '0'); }).join('|')}" ${saida('passagem-' + lado + '.jpg')}`);
  console.log([...new Set(erros)].join('\n') || 'sem erros'); await b.close();
})();
