// Bateria do /dj: primeira visita, exemplos, arquivos reais e quebrados, selecao, o que combina, set,
// exportacao, recarga, idioma, teclado, celular com toque e o cofre do estudio.
// Rode com o site no ar (PORTA, padrao 5199) e ffmpeg no PATH. NAVEGADOR=firefox|webkit troca o motor.
//   node scripts/testes/dj.cjs
// Para o cofre: DJ_ESTUDIO_CODIGO no ambiente (ou --env <arquivo .env>); sem ele, a parte do cofre e pulada.
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const PW = process.env.PW_CORE || '/Volumes/PLM_SSD_01/Dev/apps/Aura Motion Design System/node_modules/playwright-core';
const pw = require(PW);
const BASE = `http://localhost:${process.env.PORTA || 5199}`;
const NAV = process.env.NAVEGADOR || 'chromium';
const SAIDA = process.env.SAIDA || fs.mkdtempSync(path.join(os.tmpdir(), 'dj-'));
const envArq = process.argv.includes('--env') ? process.argv[process.argv.indexOf('--env') + 1] : null;
const CODIGO = process.env.DJ_ESTUDIO_CODIGO || (envArq && (/DJ_ESTUDIO_CODIGO=(\S+)/.exec(fs.readFileSync(envArq, 'utf8')) || [])[1]);

let ok = 0, falhas = 0;
const conf = (cond, nome, extra = '') => { if (cond) { ok++; console.log('  ok  ' + nome); } else { falhas++; console.log('  XX  ' + nome + (extra ? '  ' + extra : '')); } };

// arquivos de teste feitos na hora: nada de musica de terceiros
function fixtures() {
  const d = path.join(SAIDA, 'arquivos'); fs.mkdirSync(d, { recursive: true });
  const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args]);
  const beat = 'aevalsrc=exprs=0.9*sin(2*PI*55*t)*exp(-12*mod(t\\,0.5))|0.9*sin(2*PI*55*t)*exp(-12*mod(t\\,0.5)):d=24:s=44100';
  const ruido = 'anoisesrc=d=24:c=pink:a=0.25:r=44100';
  const mix = ['-f', 'lavfi', '-i', beat, '-f', 'lavfi', '-i', ruido, '-filter_complex', '[0][1]amix=inputs=2:normalize=0,aformat=channel_layouts=stereo'];
  ff([...mix, path.join(d, 'Teste - Batida limpa.wav')]);
  ff([...mix, '-b:a', '128k', path.join(d, 'Teste - Batida 128.mp3')]);
  ff(['-i', path.join(d, 'Teste - Batida 128.mp3'), path.join(d, 'Teste - Batida falsa.wav')]);
  ff([...mix, '-c:a', 'flac', path.join(d, 'Teste - Batida.flac')]);
  ff([...mix, '-c:a', 'aac', '-b:a', '256k', path.join(d, 'Teste - Batida.m4a')]);
  ff(['-f', 'lavfi', '-i', 'sine=f=440:d=2', path.join(d, 'Teste - Curta.wav')]);
  fs.writeFileSync(path.join(d, 'Teste - Quebrada.mp3'), Buffer.from(Array.from({ length: 40000 }, (_, i) => (i * 7919) % 251)));
  fs.writeFileSync(path.join(d, 'leia-me.txt'), 'nao e audio');
  return d;
}

async function abrir(vp = { width: 1440, height: 860 }, op = {}) {
  const tipo = pw[NAV];
  const b = await tipo.launch(NAV === 'chromium' ? { executablePath: '/Applications/Chromium.app/Contents/MacOS/Chromium', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] } : { headless: true });
  const c = await b.newContext({ viewport: vp, acceptDownloads: true, ...op });
  const p = await c.newPage(); const erros = [];
  p.on('console', (m) => { if (m.type() === 'error') erros.push(m.text().slice(0, 300)); });
  p.on('pageerror', (e) => erros.push('PAGEERR ' + e.message));
  await p.goto(BASE + '/dj/pendrive/');
  await p.waitForFunction(() => document.body.classList.contains('pronto'), null, { timeout: 30000 });
  return { b, c, p, erros };
}
const ate = (p, f, arg, ms = 120000) => p.waitForFunction(f, arg, { timeout: ms });
const todasProntas = (n) => window.__dj && window.__dj.estado.faixas.size >= n && [...window.__dj.estado.faixas.values()].every((f) => f.estado === 'pronta' || f.estado === 'erro');

(async () => {
  console.log(`dj.cjs em ${BASE} com ${NAV}; imagens em ${SAIDA}`);
  const dir = fixtures();

  /* 1. primeira visita e exemplos */
  console.log('\n1. primeira visita');
  let { b, c, p, erros } = await abrir();
  conf(await p.isVisible('#inicio') && !(await p.isVisible('#mesa')), 'mostra a tela de boas-vindas');
  conf((await p.$$eval('button', (bs) => bs.filter((x) => x.offsetParent && !(x.textContent.trim() || x.getAttribute('aria-label'))).length)) === 0, 'todo botao visivel tem nome');
  const semFonteExterna = await p.evaluate(() => performance.getEntriesByType('resource').every((r) => r.name.startsWith(location.origin) || r.name.startsWith('data:')));
  conf(semFonteExterna, 'nao carrega nada de fora do site');
  await p.screenshot({ path: path.join(SAIDA, 'dj-01-inicio.png') });
  await p.click('#btnExemplo');
  await ate(p, todasProntas, 6);
  conf(await p.isVisible('#mesa'), 'mesa aparece depois de adicionar');
  const ex = await p.evaluate(() => [...window.__dj.estado.faixas.values()].map((f) => ({ t: f.titulo, bpm: f.bpm, c: f.camelot, e: f.estado })));
  const esperado = { 'Maré baixa': [122, '8A'], Tarrafa: [124, '9A'], Ardentia: [126, '7A'], Bateira: [128, '10A'], 'Espinhaço': [100, '9B'] };
  conf(ex.every((f) => f.e === 'pronta'), 'as 6 faixas de exemplo foram analisadas');
  conf(ex.every((f) => !esperado[f.t] || Math.abs(f.bpm - esperado[f.t][0]) < 0.6), 'BPM certo nos exemplos', JSON.stringify(ex));
  conf(ex.filter((f) => esperado[f.t] && f.c === esperado[f.t][1]).length >= 4, 'tom certo em pelo menos 4 de 5 exemplos', JSON.stringify(ex));

  /* 2. selecao, detalhe, combina */
  console.log('\n2. faixa e o que combina');
  await p.click('.linha:nth-child(2) .info');
  conf(await p.isVisible('#vistaFaixa .metricas'), 'detalhe mostra as metricas');
  conf(await p.isVisible('#ondaDetalhe'), 'detalhe mostra a forma de onda');
  conf((await p.$$('.combina-lista li')).length >= 2, 'lista o que combina');
  conf((await p.$$('.roda .fatia')).length === 24, 'roda Camelot com 24 tons');
  await p.selectOption('#ordenar', 'combina');
  const ordem = await p.$$eval('.linha', (l) => l.map((x) => x.querySelector('.passagem')?.className || 'sel'));
  conf(ordem[0] === 'sel' && /otima|boa/.test(ordem[1]), 'ordenar por "combina" poe a selecionada e a melhor passagem no topo');
  await p.check('#soCombina');
  const nCombina = (await p.$$('.linha')).length;
  conf(nCombina < 6 && nCombina >= 2, 'filtro "so o que combina" reduz a lista', String(nCombina));
  await p.uncheck('#soCombina');
  await p.locator('.roda').scrollIntoViewIfNeeded();
  const caixa = await p.locator('.fatia[data-tom="8A"] path').boundingBox();
  await p.mouse.click(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
  conf((await p.inputValue('#busca')) === '8A' && (await p.$$('.linha')).length === 1, 'tocar na roda busca pelo tom');
  await p.fill('#busca', 'zzzz');
  await p.waitForTimeout(200);
  conf(await p.isVisible('#listaVazia'), 'busca sem resultado explica e oferece limpar');
  await p.click('#btnLimparBusca');
  conf((await p.$$('.linha')).length === 6, 'limpar busca volta tudo');
  await p.fill('#busca', '124'); await p.waitForTimeout(200);
  conf((await p.$$('.linha')).length >= 1 && (await p.$$eval('.linha .c-bpm', (x) => x.every((e) => Math.abs(parseFloat(e.textContent) - 124) <= 2))), 'busca por BPM');
  await p.fill('#busca', ''); await p.waitForTimeout(200);
  await p.selectOption('#ordenar', 'chegada');

  /* 3. correcoes */
  console.log('\n3. correcoes manuais');
  await p.click('.linha:nth-child(1) .info');
  const bpm0 = await p.evaluate(() => window.__dj.estado.faixas.get(window.__dj.estado.sel).bpm);
  await p.click('[data-acao="bpm-dobro"]');
  conf(await p.evaluate((b) => Math.abs(window.__dj.estado.faixas.get(window.__dj.estado.sel).bpm - b * 2) < 0.01, bpm0), 'x2 dobra o BPM');
  await p.click('[data-acao="bpm-metade"]');
  await p.fill('#campoBpm', '121,5'); await p.press('#campoBpm', 'Enter'); await p.waitForTimeout(100);
  conf(await p.evaluate(() => window.__dj.estado.faixas.get(window.__dj.estado.sel).bpm === 121.5), 'digitar BPM com virgula');
  await p.fill('#campoBpm', 'abc'); await p.press('#campoBpm', 'Enter'); await p.waitForTimeout(100);
  conf(await p.evaluate(() => window.__dj.estado.faixas.get(window.__dj.estado.sel).bpm === 121.5), 'BPM invalido e ignorado');
  await p.selectOption('#campoTom', '3B');
  conf(await p.evaluate(() => window.__dj.estado.faixas.get(window.__dj.estado.sel).camelot === '3B'), 'corrigir o tom');
  await p.click('[data-acao="restaurar"]');
  conf(await p.evaluate((b) => { const f = window.__dj.estado.faixas.get(window.__dj.estado.sel); return f.bpm === b && f.camelot === f.camelotMotor; }, bpm0), 'voltar ao calculado');
  for (let i = 0; i < 5; i++) { await p.click('[data-acao="bater"]'); await p.waitForTimeout(480); }
  const bat = await p.evaluate(() => window.__dj.estado.faixas.get(window.__dj.estado.sel).bpm);
  conf(bat > 110 && bat < 140, 'bater no ritmo mede o BPM', String(bat));
  await p.click('[data-acao="bpm-metade"]').catch(() => {});
  await p.waitForTimeout(2700);
  await p.click('[data-acao="restaurar"]').catch(() => {});

  /* 4. set e exportacao */
  console.log('\n4. set e exportacao');
  for (const n of [1, 2, 3, 4, 5]) await p.click(`.linha:nth-child(${n}) .add`);
  conf((await p.textContent('#contadorSet')).trim() === '5', 'contador do set');
  await p.click('#abaSet');
  conf((await p.$$('.set-item')).length === 5 && (await p.$$('.set-passagem')).length === 4, 'set lista faixas e passagens');
  const antes = await p.evaluate(() => window.__dj.estado.set.slice());
  await p.click('[data-acao="organizar"]');
  const depois = await p.evaluate(() => window.__dj.estado.set.slice());
  conf(depois[0] === antes[0] && depois.length === 5, 'organizar mantem a primeira e todas as faixas');
  await p.click('.aviso .btn-texto');
  conf(JSON.stringify(await p.evaluate(() => window.__dj.estado.set)) === JSON.stringify(antes), 'desfazer volta a ordem');
  const primeiro = antes[0];
  await p.click('.set-item:nth-child(1) [data-acao="descer"]');
  conf((await p.evaluate(() => window.__dj.estado.set[1])) === primeiro, 'descer move uma posicao');
  await p.locator('.set-item').nth(1).locator('.alca').focus(); await p.keyboard.press('ArrowUp');
  conf((await p.evaluate(() => window.__dj.estado.set[0])) === primeiro, 'seta na alca move pelo teclado');
  const a1 = await p.locator('.set-item').nth(0).locator('.alca').elementHandle(), alvo = await p.locator('.set-item').nth(2).elementHandle();
  const r1 = await a1.boundingBox(), r3 = await alvo.boundingBox();
  await p.mouse.move(r1.x + r1.width / 2, r1.y + r1.height / 2); await p.mouse.down();
  await p.mouse.move(r1.x + r1.width / 2, r3.y + r3.height - 4, { steps: 8 }); await p.mouse.up();
  conf((await p.evaluate((id) => window.__dj.estado.set.indexOf(id), primeiro)) >= 1, 'arrastar reordena');
  await p.fill('#nomeSet', 'Teste <noite> & "maré"'); await p.press('#nomeSet', 'Tab');
  await p.click('[data-acao="exportar"]');
  const formatos = { rb: '.xml', m3u: '.m3u8', csv: '.csv', txt: '.txt' };
  const conteudos = {};
  for (const [f, ext] of Object.entries(formatos)) {
    if (!(await p.isVisible('#dlgExportar'))) await p.click('[data-acao="exportar"]');
    await p.check(`#formatos input[value="${f}"]`);
    if (f === 'rb') await p.fill('#basePasta', 'C:\\Musicas DJ');
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('#btnBaixar')]);
    const arq = path.join(SAIDA, 'set' + ext); await d.saveAs(arq);
    conteudos[f] = fs.readFileSync(arq, 'utf8');
    conf(d.suggestedFilename().endsWith(ext) && conteudos[f].length > 40, `exporta ${f} (${d.suggestedFilename()})`);
  }
  const xmlOk = await p.evaluate((x) => { const d = new DOMParser().parseFromString(x, 'application/xml'); return !d.querySelector('parsererror') && d.querySelectorAll('COLLECTION TRACK').length === 5 && d.querySelectorAll('PLAYLISTS NODE[Type="1"] TRACK').length === 5 && d.querySelectorAll('TEMPO').length === 5; }, conteudos.rb);
  conf(xmlOk, 'XML do Rekordbox valido, com 5 faixas, playlist e grade');
  conf(/Location="file:\/\/localhost\/C:\/Musicas%20DJ\//.test(conteudos.rb), 'caminho do Windows vira Location do Rekordbox');
  conf(conteudos.rb.includes('Teste &lt;noite&gt; &amp; &quot;maré&quot;'), 'nome do set escapado no XML');
  conf(conteudos.m3u.startsWith('#EXTM3U') && conteudos.m3u.split('\n').filter((l) => l.startsWith('#EXTINF')).length === 5, 'M3U8 com 5 entradas');
  conf(conteudos.csv.charCodeAt(0) === 0xfeff && conteudos.csv.split('\r\n').length >= 6, 'CSV com BOM e 5 linhas');

  /* 5. tocar */
  console.log('\n5. tocador');
  await p.click('#abaFaixa');
  await p.click('.linha:nth-child(3) .tocar');
  await ate(p, () => { const a = document.querySelector('#audio'); return !a.paused && a.currentTime > 0.2; }, null, 15000).then(() => conf(true, 'toca a faixa'), () => conf(false, 'toca a faixa'));
  conf(await p.isVisible('#tocador'), 'tocador aparece');
  await p.keyboard.press('Escape');
  await p.evaluate(() => document.activeElement && document.activeElement.blur());
  await p.keyboard.press(' ');
  conf(await p.evaluate(() => document.querySelector('#audio').paused), 'espaco pausa');
  conf(erros.length === 0, 'sem erros no console', erros.join(' | '));
  await p.screenshot({ path: path.join(SAIDA, 'dj-02-mesa.png') });

  /* 6. arquivos reais, quebrados e repetidos */
  console.log('\n6. arquivos de verdade');
  const arquivos = fs.readdirSync(dir).map((n) => path.join(dir, n));
  await p.setInputFiles('#entradaArquivos', arquivos);
  await ate(p, todasProntas, 13);
  const r = await p.evaluate(() => Object.fromEntries([...window.__dj.estado.faixas.values()].filter((f) => f.nome.startsWith('Teste')).map((f) => [f.nome, [f.estado, f.erro, f.qualidade, f.bpm]])));
  conf(!Object.keys(r).some((n) => n.endsWith('.txt')), 'arquivo que nao e audio e ignorado');
  conf(r['Teste - Quebrada.mp3'] && r['Teste - Quebrada.mp3'][0] === 'erro', 'arquivo quebrado vira erro, sem travar a fila', JSON.stringify(r['Teste - Quebrada.mp3']));
  conf(r['Teste - Curta.wav'] && r['Teste - Curta.wav'][1] === 'curta', 'audio curto explica o motivo');
  conf(r['Teste - Batida 128.mp3'] && r['Teste - Batida 128.mp3'][2] === 'baixa', 'MP3 128 marcado como baixa qualidade', JSON.stringify(r['Teste - Batida 128.mp3']));
  conf(r['Teste - Batida falsa.wav'] && r['Teste - Batida falsa.wav'][2] === 'falsa', 'WAV feito de MP3 marcado como falso lossless', JSON.stringify(r['Teste - Batida falsa.wav']));
  conf(r['Teste - Batida limpa.wav'] && r['Teste - Batida limpa.wav'][2] === 'alta', 'WAV limpo marcado como alta');
  conf(r['Teste - Batida.flac'] && r['Teste - Batida.flac'][0] === 'pronta', 'FLAC analisado (' + NAV + ')', JSON.stringify(r['Teste - Batida.flac']));
  if (NAV === 'webkit') console.log('  --  M4A pulado: o WebKit do Playwright nao traz AAC (o Safari de verdade traz)');
  else conf(r['Teste - Batida.m4a'] && r['Teste - Batida.m4a'][0] === 'pronta', 'M4A analisado (' + NAV + ')', JSON.stringify(r['Teste - Batida.m4a']));
  conf(Object.entries(r).filter(([n, v]) => /Batida/.test(n) && v[0] === 'pronta').every(([, v]) => Math.abs(v[3] - 120) < 1), 'BPM 120 nos arquivos gerados', JSON.stringify(r));
  const total = await p.evaluate(() => window.__dj.estado.faixas.size);
  await p.setInputFiles('#entradaArquivos', arquivos.filter((a) => a.endsWith('.wav')));
  await p.waitForTimeout(400);
  conf((await p.evaluate(() => window.__dj.estado.faixas.size)) === total, 'adicionar de novo nao duplica');
  conf(/já estavam|already/.test(await p.textContent('#avisos')), 'avisa que ja estavam');
  await p.click('.linha[data-id^="Teste - Quebrada"] .info');
  conf(/formato|format/i.test(await p.textContent('#vistaFaixa')), 'detalhe do erro em linguagem simples');

  /* 7. recarregar */
  console.log('\n7. recarregar a pagina');
  const setAntes = await p.evaluate(() => window.__dj.estado.set.slice());
  await p.reload(); await ate(p, () => document.body.classList.contains('pronto'), null, 20000);
  await p.waitForTimeout(500);
  conf((await p.evaluate(() => window.__dj.estado.faixas.size)) === total, 'biblioteca volta depois de recarregar');
  conf(JSON.stringify(await p.evaluate(() => window.__dj.estado.set)) === JSON.stringify(setAntes), 'set volta igual');
  conf((await p.inputValue('#nomeSet').catch(async () => { await p.click('#abaSet'); return p.inputValue('#nomeSet'); })).includes('noite'), 'nome do set volta');
  await p.click('#abaFaixa').catch(() => {});
  await p.click('.linha:nth-child(1) .tocar');
  conf(/adicione o arquivo|add the file/i.test(await p.textContent('#avisos')), 'sem o arquivo, explica como voltar a tocar');
  await p.setInputFiles('#entradaArquivos', arquivos.filter((a) => a.endsWith('.wav')));
  await p.waitForTimeout(500);
  conf(/reconectad|reconnected/i.test(await p.textContent('#avisos')), 'readicionar reconecta sem reanalisar');

  /* 8. idioma e teclado */
  console.log('\n8. ingles e teclado');
  const lang0 = await p.getAttribute('html', 'lang');
  await p.click('#btnIdioma');
  const lang1 = await p.getAttribute('html', 'lang'), ph1 = await p.getAttribute('#busca', 'placeholder');
  conf(lang1 !== lang0 && (lang1 === 'en' ? /Search/.test(ph1) : /Buscar/.test(ph1)), 'troca de idioma (' + lang0 + ' -> ' + lang1 + ')');
  await p.click('#btnIdioma');
  await p.click('.linha:nth-child(1) .info');
  await p.keyboard.press('ArrowDown');
  conf((await p.evaluate(() => document.activeElement.closest('.linha')?.dataset.id)) === (await p.evaluate(() => window.__dj.estado.sel)), 'seta para baixo anda e seleciona');
  const naoSet = await p.evaluate(() => window.__dj.estado.set.includes(window.__dj.estado.sel));
  await p.keyboard.press('a');
  conf((await p.evaluate(() => window.__dj.estado.set.includes(window.__dj.estado.sel))) !== naoSet, 'tecla A poe ou tira do set');
  await p.keyboard.press('/');
  conf((await p.evaluate(() => document.activeElement.id)) === 'busca', 'barra vai para a busca');
  await p.keyboard.press('Escape'); await p.evaluate(() => document.activeElement.blur());
  await p.keyboard.press('?');
  conf(await p.isVisible('#dlgAjuda'), 'interrogacao abre a ajuda');
  await p.keyboard.press('Escape');
  conf(!(await p.isVisible('#dlgAjuda')), 'Esc fecha a ajuda');
  const lixo = await p.evaluate(() => { const vistos = []; document.querySelectorAll('body *').forEach((el) => { const t = el.childNodes; t.forEach((n) => { if (n.nodeType === 3 && /\u2014|\u2013/.test(n.textContent)) vistos.push(n.textContent.slice(0, 40)); }); }); return vistos; });
  conf(lixo.length === 0, 'nenhum travessao na interface', lixo.join(' | '));
  conf(erros.filter((e) => !/Failed to load resource|NotSupportedError|no supported source/i.test(e)).length === 0, 'sem erros no console', erros.join(' | '));
  await b.close();

  /* 9. celular com toque */
  console.log('\n9. celular');
  ({ b, c, p, erros } = await abrir({ width: 390, height: 844 }, { hasTouch: true, isMobile: NAV !== 'firefox', deviceScaleFactor: 2 }));
  await p.screenshot({ path: path.join(SAIDA, 'dj-03-celular-inicio.png') });
  const largo = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  conf(largo, 'sem rolagem lateral na boas-vindas');
  await p.tap('#btnExemplo');
  await ate(p, todasProntas, 6);
  conf(await p.isVisible('#navBaixo'), 'navegacao de baixo aparece');
  await p.tap('.linha:nth-child(2) .info');
  await p.waitForTimeout(450);
  conf(await p.evaluate(() => document.body.classList.contains('painel-aberto')), 'tocar na musica abre o painel');
  await p.screenshot({ path: path.join(SAIDA, 'dj-04-celular-faixa.png') });
  await p.tap('#btnFecharPainel'); await p.waitForTimeout(400);
  conf(!(await p.evaluate(() => document.body.classList.contains('painel-aberto'))), 'fechar volta para a lista');
  await p.tap('.linha:nth-child(1) .add'); await p.tap('.linha:nth-child(2) .add'); await p.tap('.linha:nth-child(4) .add');
  await p.tap('#navSet'); await p.waitForTimeout(400);
  conf((await p.$$('.set-item')).length === 3, 'set no celular');
  await p.screenshot({ path: path.join(SAIDA, 'dj-05-celular-set.png') });
  const alvos = await p.evaluate(() => [...document.querySelectorAll('#painel button, .linha button, .nav-baixo button')].filter((x) => x.offsetParent).map((x) => { const r = x.getBoundingClientRect(); return [x.textContent.trim().slice(0, 10) || x.getAttribute('aria-label'), Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => w < 30 || h < 30));
  conf(alvos.length === 0, 'alvos de toque com 30 px ou mais', JSON.stringify(alvos.slice(0, 6)));
  const lateral = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  conf(lateral, 'sem rolagem lateral na mesa');
  conf(erros.length === 0, 'sem erros no console (celular)', erros.join(' | '));
  await b.close();

  /* 10. cofre */
  console.log('\n10. estudio trancado');
  ({ b, c, p, erros } = await abrir());
  const publico = await p.evaluate(async () => {
    const r = await Promise.all(['/dj/manifest_curadoria.json', '/dj/promos_pools_data.json', '/dj/hunter_history.json'].map((u) => fetch(u).then((x) => x.ok && /json/.test(x.headers.get('content-type') || '')).catch(() => false)));
    const html = await fetch('/dj/pendrive/').then((x) => x.text());
    return { json: r.some(Boolean), html: /APP_STATE|manifest_curadoria|Curation Studio/i.test(html) };
  });
  conf(!publico.json, 'dados da curadoria nao estao publicos');
  conf(!publico.html, 'pagina publica nao carrega a curadoria');
  const linkEstudio = await p.evaluate(async () => {
    const paginas = await Promise.all(['/dj/', '/dj/pendrive/', '/dj/curadoria.js'].map((u) => fetch(u).then((x) => x.text())));
    return paginas.some((t) => /\/dj\/estudio/.test(t)) || /\/dj\/estudio/.test(document.documentElement.innerHTML);
  });
  conf(!linkEstudio, 'nenhum link para o estudio');
  if (!CODIGO) console.log('  --  sem DJ_ESTUDIO_CODIGO: pulei a abertura do cofre');
  else {
    await p.goto(BASE + '/dj/estudio/');
    await p.fill('#codigo', 'AAAA-BBBB-CCCC'); await p.click('#abrir');
    await ate(p, () => /confere|match/.test(document.querySelector('#msg').textContent), null, 20000).then(() => conf(true, 'codigo errado e recusado'), () => conf(false, 'codigo errado e recusado'));
    await p.fill('#codigo', CODIGO); await p.click('#abrir');
    await ate(p, () => document.querySelectorAll('#lista .faixa').length >= 100, null, 30000).then(() => conf(true, 'codigo certo abre o set'), () => conf(false, 'codigo certo abre o set'));
  }
  await b.close();

  console.log(`\n${ok} ok, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
