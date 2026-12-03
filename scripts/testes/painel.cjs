// Painel: carrega o acervo, edita, troca lugar, previa, baixar, descartar. node scripts/testes/painel.cjs
const { pw, saida, url, CHROMIUM } = require('./lib.cjs');
(async () => {
  const b = await pw.chromium.launch({ executablePath: CHROMIUM, headless: true }), c = await b.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true }), p = await c.newPage(); p.on('pageerror', (e) => console.log('PAGEERR', e.message)); p.on('dialog', (d) => { console.log('dialogo:', d.message()); d.accept(); });
  await p.goto(url('admin/index.html')); await p.waitForTimeout(1500); const n = () => p.locator('#obrasTableBody tr').count(); console.log('obras', await n(), '|', await p.locator('#acervoEstado p').first().innerText());
  await p.screenshot({ path: saida('painel.png') });
  await p.evaluate(() => openEditArtworkModal('espinhaco-mockup-tv')); await p.selectOption('#editArtworkLugar', 'vela'); await p.fill('#editArtworkFala', 'Frase <b>nova</b>'); await p.fill('#editArtworkVideo', 'cdn:previews/tetrapode-tecnologia-morta_loop.mp4'); await p.waitForTimeout(200); await p.screenshot({ path: saida('painel-modal.png') }); await p.evaluate(() => saveArtworkFromModal());
  console.log(await p.evaluate(() => JSON.stringify(GigAcervo.obras.filter((o) => ['espinhaco-mockup-tv', 'tetrapode-concreto-pixel'].includes(o.id)).map((o) => [o.id, o.mar, o.leve, o.previewSrc, o.videoSrc])))); console.log('|', (await p.locator('#acervoEstado').innerText()).replace(/\n/g, ' / '));
  const [pg] = await Promise.all([c.waitForEvent('page'), p.evaluate(() => GigAcervo.previa())]); await pg.waitForTimeout(2500); console.log('previa:', await pg.locator('button', { hasText: 'prévia' }).count(), await pg.evaluate(() => __praia.cena.lugares.length)); await pg.close();
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#acervoBaixar')]); const j = JSON.parse(require('fs').readFileSync(await d.path())); console.log('baixou', d.suggestedFilename(), j.obras.length, Object.keys(j));
  await p.reload(); await p.waitForTimeout(1200); console.log('rascunho sobrevive:', await p.locator('#acervoEstado p').first().innerText()); await p.evaluate(() => { openNewArtworkModal(); saveArtworkFromModal(); closeArtworkModal(); });
  await p.locator('text=DESCARTAR RASCUNHO').click(); await p.waitForTimeout(400); console.log('depois:', await p.locator('#acervoEstado p').first().innerText(), await n()); console.log('config sem obras:', await p.evaluate(() => !('artworks' in JSON.parse(localStorage.getItem('gigantera_custom_config') || '{}')))); await b.close();
})();
