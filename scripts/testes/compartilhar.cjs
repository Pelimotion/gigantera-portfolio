// Gera as imagens de compartilhamento (1200x630) em SAIDA. node scripts/testes/compartilhar.cjs
const { pw, saida, url, CHROMIUM } = require('./lib.cjs');
(async () => {
  const b = await pw.chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), c = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
  let p = await c.newPage(); await p.goto(url('')); await p.addStyleTag({ content: '.pe,.como{display:none!important}.porta{bottom:36px!important}' }); await p.waitForTimeout(4000); await p.evaluate(() => { __praia.alvo = 0.47; }); await p.waitForTimeout(3500); await p.screenshot({ path: saida('praia-c.png') }); await p.close();
  p = await c.newPage(); await p.goto(url('galeria/?obra=tetrapode-concreto-pixel')); await p.waitForTimeout(9000); await p.addStyleTag({ content: '[class*=cinema-]:not(.cinema-feathered-viewport),[class*=hint]{visibility:hidden!important}' }); await p.waitForTimeout(800); await p.screenshot({ path: saida('galeria-c.png') }); await p.close();
  p = await c.newPage(); await p.goto(url('bateira/?teste&fixo')); await p.waitForFunction(() => !document.querySelector('#acoes')?.hidden, null, { timeout: 60000 }); await p.addStyleTag({ content: '.gesto,.nota,.acoes,.abertura nav{display:none!important}' }); await p.waitForTimeout(2500); await p.screenshot({ path: saida('bateira-c.png') }); await b.close();
})();
