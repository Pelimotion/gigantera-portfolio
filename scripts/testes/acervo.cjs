// Troca de obras: a mesma previa nas tres portas. node scripts/testes/acervo.cjs [acervo.json] [pasta com obras]
const fs = require('fs'), path = require('path'); const { pw, saida, url, CHROMIUM, folha } = require('./lib.cjs');
(async () => {
  const base = JSON.parse(fs.readFileSync(path.join(__dirname, '../../src/data/acervo.json'))), extra = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2])) : null, pasta = process.argv[3]; const c = (o) => JSON.parse(JSON.stringify(o));
  const tres = c(base); tres.obras = tres.obras.slice(0, 4); const muitas = c(base); for (let i = 1; i < 8; i++) muitas.obras.push({ ...c(base.obras[i]), id: 'copia-' + i, title: 'Cópia ' + i, mar: {} });
  const falha = c(base); Object.assign(falha.obras[1], { leve: undefined, imageSrc: 'site:nao/existe.jpg', videoSrc: 'site:nao/existe.mp4', previewSrc: 'site:nao/existe.mp4' }); falha.obras[2] = { id: 'so-id' }; falha.obras[3] = { ...falha.obras[3], imageSrc: 'javascript:alert(1)' };
  const casos = { ...(extra ? { trocado: extra } : {}), tres, muitas, falha, quebrado: '{"obras": [' }; const f = [];
  const b = await pw.chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  for (const [nome, a] of Object.entries(casos)) {
    const x = await b.newContext({ viewport: { width: 1280, height: 720 } }); await x.addInitScript((s) => localStorage.setItem('gigantera_previa_acervo', s), typeof a === 'string' ? a : JSON.stringify(a));
    if (pasta) await x.route('**/bateira/obras/*', (r) => { const k = path.join(pasta, path.basename(new URL(r.request().url()).pathname)); fs.existsSync(k) ? r.fulfill({ path: k }) : r.continue(); });
    for (const q of ['', 'galeria/', 'bateira/?teste&fixo']) {
      const p = await x.newPage(), erros = new Set(); p.on('pageerror', (e) => erros.add('PAGEERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/vibrate/.test(m.text())) erros.add(m.text().slice(0, 160)); });
      await p.goto(url(q)); let info = '';
      if (q === '') { await p.waitForTimeout(3000); info = await p.evaluate(() => 'pecas ' + __praia.cena.lugares.length); }
      else if (q === 'galeria/') { await p.waitForTimeout(4500); info = 'intro ' + (await p.locator('.intro-floating-cue').count()); }
      else { await p.waitForFunction(() => !document.querySelector('#acoes')?.hidden, null, { timeout: 60000 }); await p.evaluate(() => document.querySelector('#acoes button').click()); await p.waitForTimeout(900); info = 'horas ' + (await p.evaluate(() => __bateira.marcos.length));
        await p.evaluate(() => __bateira.por(__bateira.marcos[0] - 30)); for (let i = 0; i < 60 && (await p.evaluate(() => __bateira.estado.fase)) !== 'mira'; i++) await p.waitForTimeout(200); const e = await p.evaluate(() => __bateira.estado); await p.mouse.move((e.ret[0] * 0.5 + 0.5) * 1280, (0.5 - e.ret[1] * 0.5) * 720); await p.waitForTimeout(900); await p.mouse.down(); await p.waitForTimeout(2400); await p.mouse.up(); for (let i = 0; i < 60 && (await p.evaluate(() => __bateira.estado.fase)) !== 'remanso'; i++) await p.waitForTimeout(200); await p.waitForTimeout(1500); info += ' fase ' + (await p.evaluate(() => __bateira.estado.fase)); }
      const s = saida(`ac-${f.length}.png`); await p.screenshot({ path: s }); f.push(s); console.log(nome.padEnd(9), (q || '/').padEnd(22), info, 'aviso:', await p.locator('button', { hasText: 'prévia do acervo' }).count(), [...erros]); await p.close();
    }
    await x.close();
  }
  folha(f, saida('acervo.jpg'), 3, 1900); await b.close();
})();
