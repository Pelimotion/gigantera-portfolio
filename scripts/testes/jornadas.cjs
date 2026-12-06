// jornadas de primeira visita (teclado, toque, ingles, movimento reduzido): node scripts/testes/jornadas.cjs [pasta]
const { pw, CHROMIUM } = require('./lib.cjs');
const OUT = process.argv[2] || process.env.SAIDA || require('os').tmpdir(), PORTA = process.env.PORTA || 5199, U = (q) => `http://localhost:${PORTA}/${q}`;
require('fs').mkdirSync(OUT, { recursive: true });
let ok = 0, falha = 0; const erros = [];
const conf = (nome, cond, extra = '') => { if (cond) ok++; else falha++; console.log(`${cond ? 'ok   ' : 'FALHA'} ${nome}${extra ? '  (' + extra + ')' : ''}`); };
(async () => {
  const b = await pw.chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const nova = async (vp, opt = {}) => { const c = await b.newContext({ viewport: vp, ...opt }), p = await c.newPage(); p.on('pageerror', (e) => erros.push('PAGEERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/vibrate|favicon/.test(m.text())) erros.push(m.text().slice(0, 160)); }); return p; };
  const D = { width: 1440, height: 810 }, M = { width: 390, height: 844 }, T = { hasTouch: true, isMobile: true, deviceScaleFactor: 2 };

  // J1: computador, so teclado
  let p = await nova(D); await p.goto(U('')); await p.waitForTimeout(3000);
  conf('J1 praia sem dica fixa', (await p.locator('#dica').innerText()).trim() === '');
  conf('J1 frase de cada lado escondida em repouso', await p.evaluate(() => [...document.querySelectorAll('.porta .como')].every((e) => +getComputedStyle(e).opacity < 0.05)));
  conf('J1 botao do mar diz Sair para o mar', (await p.locator('#mar .entra').innerText()).trim() === 'Sair para o mar');
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300);
  conf('J1 seta mostra as teclas', /escolhe/.test(await p.locator('#dica').innerText()));
  conf('J1 foco na areia', await p.evaluate(() => document.activeElement?.id === 'areia'));
  await p.waitForTimeout(500); conf('J1 foco mostra a frase da galeria', await p.evaluate(() => +getComputedStyle(document.querySelector('#areia .como')).opacity > 0.9));
  await Promise.all([p.waitForURL(/galeria/, { timeout: 15000, waitUntil: 'commit' }), p.keyboard.press('Enter')]);
  await p.waitForTimeout(5000);
  conf('J1 cartao da galeria com 2 gestos', (await p.locator('.gal-gestos li').count()) === 2);
  conf('J1 foco em Entrar', /Entrar na galeria/.test(await p.evaluate(() => document.activeElement?.textContent || '')));
  await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
  conf('J1 cartao fecha com Enter', (await p.locator('.gal-entrada-cartao').count()) === 0);
  await p.keyboard.down('KeyW'); await p.waitForTimeout(900); await p.keyboard.up('KeyW'); await p.waitForTimeout(900);
  conf('J1 dica de teclas some ao andar', await p.evaluate(() => { const e = document.querySelector('.bottom-dynamic-controls'); return !e || getComputedStyle(e).visibility === 'hidden' || +getComputedStyle(e).opacity < 0.05; }));
  await p.keyboard.press('Shift+Slash'); await p.waitForTimeout(500);
  conf('J1 Ajuda tem Ajustes (imagem e sala)', (await p.locator('.gal-ajuste').count()) === 2);
  await p.locator('.gal-ajuste button', { hasText: 'escura' }).click(); await p.waitForTimeout(400);
  conf('J1 sala escura pela Ajuda', await p.evaluate(() => document.documentElement.dataset.theme === 'dark' || document.body.dataset.theme === 'dark' || !!document.querySelector('[data-theme=dark]')));
  await p.screenshot({ path: `${OUT}/j1-ajuda-escura.png` });
  await p.keyboard.press('Escape'); await p.waitForTimeout(400); await p.keyboard.press('KeyL'); await p.waitForTimeout(1200);
  conf('J1 L abre a lista', await p.evaluate(() => document.querySelector('main')?.dataset.mode === 'archive'));
  conf('J1 sem filtro vazio na lista', await p.evaluate(() => ![...document.querySelectorAll('.sim-filter-tab .tab-count')].some((e) => e.textContent.includes('[0]'))));
  await p.screenshot({ path: `${OUT}/j1-lista.png` });
  await p.keyboard.press('KeyL'); await p.waitForTimeout(800);
  conf('J1 L volta', await p.evaluate(() => document.querySelector('main')?.dataset.mode === 'spatial'));
  await p.close();

  // J2: celular, so toque
  p = await nova(M, T); await p.goto(U('')); await p.waitForTimeout(3000);
  conf('J2 praia sem dica no celular', (await p.locator('#dica').innerText()).trim() === '');
  conf('J2 frase escondida no toque mas lida pelo leitor de tela', await p.evaluate(() => { const e = document.querySelector('#areia .como'); return e.getBoundingClientRect().width <= 1 && getComputedStyle(e).display !== 'none' && /rancho de pesca/.test(document.querySelector('#areia').textContent); }));
  await Promise.all([p.waitForURL(/galeria/, { timeout: 15000, waitUntil: 'commit' }), p.locator('#areia .nome').tap()]);
  await p.waitForTimeout(5000);
  await p.locator('.gal-acoes .k-pilula:not(.cheia)').tap(); await p.waitForTimeout(1400);
  conf('J2 Ver em lista abre a gaveta (nao a grade 3D)', await p.evaluate(() => !!document.querySelector('.mobile-drawer-sheet') && document.querySelector('main')?.dataset.mode !== 'archive'));
  await p.screenshot({ path: `${OUT}/j2-gaveta.png` });
  conf('J2 gaveta em caixa normal', await p.evaluate(() => getComputedStyle(document.querySelector('.drawer-art-title')).textTransform === 'none'));
  await p.locator('.drawer-close-btn').tap(); await p.waitForTimeout(500);
  conf('J2 tres botoes na barra', (await p.locator('.mobile-util-pill').count()) === 3);
  await p.locator('.mobile-util-pill', { hasText: 'Lista' }).tap(); await p.waitForTimeout(600);
  conf('J2 botao Lista abre a gaveta', (await p.locator('.mobile-drawer-sheet').count()) === 1);
  await p.locator('.drawer-close-btn').tap(); await p.waitForTimeout(400);
  await p.locator('.mobile-util-pill', { hasText: 'Ajuda' }).tap(); await p.waitForTimeout(600);
  conf('J2 Ajuda tem olhar movendo o celular', (await p.locator('.gal-ajuste', { hasText: 'movendo' }).count()) === 1);
  await p.screenshot({ path: `${OUT}/j2-ajuda.png` });
  const alvos = await p.evaluate(() => [...document.querySelectorAll('.gal-ajuda button')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => Math.round(e.getBoundingClientRect().height)));
  conf('J2 botoes da Ajuda com 44 px', alvos.every((h) => h >= 44), alvos.join(','));
  await p.locator('.gal-ajuda-topo button').tap(); await p.waitForTimeout(500);
  conf('J2 nome da obra cabe no cartao', await p.evaluate(() => { const e = document.querySelector('.curatorial-work-title'); return e.scrollWidth <= e.clientWidth + 1; }), await p.locator('.curatorial-work-title').innerText());
  await p.screenshot({ path: `${OUT}/j2-sala.png` });
  await p.close();

  // J3: Bateira no celular
  p = await nova(M, T); await p.goto(U('bateira/?teste')); await p.waitForFunction(() => !document.querySelector('#acoes')?.hidden, null, { timeout: 90000 }); await p.waitForTimeout(700);
  conf('J3 rodape da abertura em uma linha', await p.evaluate(() => { const t = [...document.querySelectorAll('.abertura .tarja.baixo nav>*')].map((e) => Math.round(e.getBoundingClientRect().top)); return new Set(t).size === 1; }));
  conf('J3 modo em italico', await p.evaluate(() => getComputedStyle(document.querySelector('.abertura .modo')).fontStyle === 'italic'));
  const palavras = await p.evaluate(() => { const a = document.querySelector('.abertura').cloneNode(true); a.querySelectorAll('.invis').forEach((e) => e.remove()); return a.textContent.split(/\s+/).filter((w) => /\w/.test(w)).length; });
  conf('J3 abertura enxuta (ate 34 palavras, com o credito da tela de titulo)', palavras <= 34, palavras + ' palavras');
  conf('J3 uma pilula cheia so na abertura', await p.evaluate(() => [...document.querySelectorAll('.abertura .k-pilula.cheia')].filter((e) => e.offsetParent).length === 1));
  await p.locator('.abertura [data-abre="ajuda"]').tap(); await p.waitForTimeout(500);
  conf('J3 Ajuda abre por toque', await p.evaluate(() => !document.querySelector('#ajuda').hidden));
  await p.locator('#a-voltar').tap(); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('#acoes button')?.click()); await p.waitForTimeout(9000);
  conf('J3 HUD visivel', await p.evaluate(() => !document.querySelector('.hud')?.hidden));
  await p.locator('#b-pausa').tap(); await p.waitForTimeout(500);
  conf('J3 pausa: a primeira hora diz que e o comeco', await p.evaluate(() => /18h/.test(document.querySelector('#p-horas button').innerText) && !!document.querySelector('#p-horas button small')));
  conf('J3 pausa: as teclas L e ? que ela mostra funcionam', await (async () => { await p.keyboard.press('KeyL'); await p.waitForTimeout(300); const l = await p.evaluate(() => !document.querySelector('#indice').hidden); await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.keyboard.press('Escape'); await p.waitForTimeout(300); return l && await p.evaluate(() => !document.querySelector('#pausa').hidden); })());
  conf('J3 pausa: sem "recomecar a noite"', await p.evaluate(() => !/recome/i.test(document.querySelector('#pausa').innerText)));
  await p.locator('#p-horas button[data-hora="3"]').tap(); await p.waitForTimeout(1200);
  conf('J3 pausa: a ficha da hora leva a hora', await p.evaluate(() => __bateira.estado.hora === 3 && document.querySelector('#pausa').hidden), JSON.stringify(await p.evaluate(() => __bateira.estado.hora)));
  await p.screenshot({ path: `${OUT}/j3-hud.png` });
  await p.close();

  // J4: ingles
  p = await nova(D); await p.goto(U('en/')); await p.waitForTimeout(2500);
  conf('J4 en: Go out to sea', (await p.locator('#mar .entra').innerText()).trim() === 'Go out to sea');
  await p.goto(U('bateira/?teste&lang=en')); await p.waitForFunction(() => !document.querySelector('#acoes')?.hidden, null, { timeout: 90000 }); await p.waitForTimeout(500);
  conf('J4 en: nada sem traducao na Bateira', (await p.evaluate(() => __bateira.faltam())).length === 0, JSON.stringify(await p.evaluate(() => __bateira.faltam())));
  conf('J4 en: nota nova traduzida', /Touch nothing/.test(await p.locator('.abertura .nota').innerText()));
  await p.close();

  // J5: movimento reduzido
  p = await nova(D, { reducedMotion: 'reduce' }); await p.goto(U('')); await p.waitForTimeout(2500);
  const t0 = Date.now(); await Promise.all([p.waitForURL(/bateira/, { timeout: 15000, waitUntil: 'commit' }), p.locator('#mar .nome').click()]);
  conf('J5 movimento reduzido: vai direto, sem tarrafa', Date.now() - t0 < 900, (Date.now() - t0) + ' ms');
  await p.close();

  // J6: ordem do Tab na praia
  p = await nova(D); await p.goto(U('')); await p.waitForTimeout(2000);
  const ordem = []; for (let i = 0; i < 6; i++) { await p.keyboard.press('Tab'); ordem.push(await p.evaluate(() => document.activeElement?.id || document.activeElement?.textContent?.trim().slice(0, 12))); }
  conf('J6 Tab: areia, mar, depois rodape', ordem[0] === 'areia' && ordem[1] === 'mar' && ordem[2] === 'Obras', ordem.join(' > '));
  await p.close();

  console.log(`\n${ok} ok, ${falha} falhas`); console.log('erros de console', [...new Set(erros)]); await b.close();
})();
