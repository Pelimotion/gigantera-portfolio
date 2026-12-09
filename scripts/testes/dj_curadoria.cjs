// Bateria do estudio de curadoria publico (/dj) e do set privado (/dj/estudio).
// Parte 1 roda sem navegador (leitor de tracklist, limpeza, comparacao). Parte 2 chama as funcoes /api/dj.
// Parte 3 usa o navegador: radar, scanner, gratis, caixa, idioma, celular. Parte 4 abre o cofre.
// Rode com o site no ar (PORTA, padrao 5199). NAVEGADOR=firefox|webkit troca o motor.
//   PORTA=5210 node scripts/testes/dj_curadoria.cjs --env <.env>
// As partes 2 e 3 dependem de Mixcloud e Deezer responderem (rede).
const fs = require('fs'), path = require('path');
const PW = process.env.PW_CORE || '/Volumes/PLM_SSD_01/Dev/apps/Aura Motion Design System/node_modules/playwright-core';
const pw = require(PW);
const BASE = process.env.BASE || `http://localhost:${process.env.PORTA || 5199}`;
const NAV = process.env.NAVEGADOR || 'chromium';
const envArq = process.argv.includes('--env') ? process.argv[process.argv.indexOf('--env') + 1] : null;
const CODIGO = process.env.DJ_ESTUDIO_CODIGO || (envArq && (/DJ_ESTUDIO_CODIGO=(\S+)/.exec(fs.readFileSync(envArq, 'utf8')) || [])[1]);

let ok = 0, falhas = 0;
const conf = (cond, nome, extra = '') => { if (cond) { ok++; console.log('  ok  ' + nome); } else { falhas++; console.log('  XX  ' + nome + (extra ? '  ' + extra : '')); } };
const ate = async (p, fn, arg, ms = 15000) => p.waitForFunction(fn, arg, { timeout: ms });

async function abrir(vp = { width: 1360, height: 860 }, op = {}) {
  const tipo = pw[NAV];
  const b = await tipo.launch(NAV === 'chromium' ? { executablePath: '/Applications/Chromium.app/Contents/MacOS/Chromium', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] } : { headless: true });
  const c = await b.newContext({ viewport: vp, acceptDownloads: true, locale: 'pt-BR', ...op });
  const p = await c.newPage(); const erros = [];
  p.on('pageerror', (e) => { if (!/access control checks/.test(e.message)) erros.push('pagina: ' + e.message); });
  // o WebKit acusa "access control checks" nas consultas que a propria recarga da pagina cancela
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource|access control checks/.test(m.text())) erros.push(m.text().slice(0, 200)); });
  return { b, c, p, erros };
}

(async () => {
  /* 1. inteligencia */
  console.log('1. leitor de tracklist e limpeza');
  const I = await import(path.resolve(__dirname, '../../public/dj/inteligencia.js'));
  // qualificador de faixa eletronica (downloads e tendencias)
  {
    const { qualificar } = await import(path.resolve(__dirname, '../../public/dj/eletronica.js'));
    const sim = [
      { titulo: 'Classroom', versao: 'Thurman Edit', generos: ['techno'], duracao: 400 },
      { titulo: 'Lucy Snake', generos: ['tech-house'], duracao: 330 },
      { titulo: 'Deep Fried EP', tags: 'netlabel, minimal, techno, deep', duracao: 0 },
      { titulo: 'Acid Dunk', generos: ['electronic'], duracao: 280 }];
    const nao = [
      { titulo: 'Episode 751', generos: ['house'], duracao: 3634 },
      { titulo: 'Guest Mix By Jemaho', generos: ['deep-house'], duracao: 900 },
      { titulo: 'Rainy Night', generos: ['lo-fi'], duracao: 150 },
      { titulo: 'Astral Echoes (Deep House Type Beat)', generos: ['hip-hop-rap'], duracao: 160 },
      { titulo: 'Sunday Hymn', generos: ['gospel'], duracao: 240 },
      { titulo: 'Album Sem Sinal', tags: 'rock, indie', duracao: 0 }];
    conf(sim.every((f) => qualificar(f).ok), 'qualificador aceita faixas eletronicas de pista', JSON.stringify(sim.map((f) => qualificar(f))));
    conf(nao.every((f) => !qualificar(f).ok), 'qualificador recusa set, podcast, lofi, rap, gospel e rock', JSON.stringify(nao.map((f) => qualificar(f))));
    conf(!qualificar({ titulo: 'Untitled' }, { exigirSinal: true }).ok, 'fonte sem genero precisa de sinal eletronico');
  }
  // leitura do scanner: propaganda, creditos e capitulos so com titulo (casos reais do YouTube, 2026-12-08)
  {
    const { melhorLeitura } = await import(path.resolve(__dirname, '../../api/dj/scan.js'));
    const prop = melhorLeitura([['descricao', 'Support the DJ of this mix - FLEIV\nMulticam & cut by SL Production']], '');
    conf(prop.faixas.length === 0, 'scanner ignora frases de divulgacao sem minutagem', JSON.stringify(prop.faixas.map((f) => f.linha)));
    const cred = melhorLeitura([['descricao', 'A show created by Derek Barbolla\n' + Array.from({ length: 6 }, (_, i) => `${i * 5}:00 Ben Bohmer - Faixa ${i + 1}`).join('\n') + '\nProduced by Cercle']], '');
    conf(cred.faixas.length === 6 && cred.faixas.every((f) => f.tempo), 'scanner tira creditos de lista minutada', cred.faixas.length);
    const cap = melhorLeitura([['descricao', 'Tracklist:\n' + ['Mirage of Time', 'Ethereal Pulse', 'Shattered Horizon', 'Magnetic Core', 'Stellar Collapse', 'Distant Bloom'].map((t, i) => `0${i}:10 ${t}`).join('\n')]], '');
    conf(cap.fonte === 'descricao-titulos' && cap.faixas.length === 6 && cap.faixas[0].titulo === 'Mirage of Time' && cap.faixas[0].soTitulo, 'scanner aceita capitulos so com titulo', cap.fonte + ' ' + cap.faixas.length);
    const poucos = melhorLeitura([['descricao', '00:00 Intro\n05:00 Outro']], '');
    conf(poucos.faixas.length === 0, 'scanner nao inventa lista com 2 capitulos');
  }
  const t = I.lerTracklist(`Tracklist:\n00:00 Traumer - Classroom (Thurman Edit)\n04:15 East End Dubs - Mind Control [Bondage]\n1:02:03 ID - ID\n12. Rhadoo - Mistakes (Original Mix)\n3) Priku & Arapu \u2013 Fata ciresarului\nFollow me on instagram\n05:00 Intro\n01:30  - Musical verse and melody\n[23:10] Ricardo Villalobos feat. Jorge Gonzalez - Easy Lee`);
  conf(t.length === 6, 'acha 6 faixas e ignora ruido e capitulos', t.length + ' ' + t.map((f) => f.titulo).join('|'));
  conf(t[0].artista === 'Traumer' && t[0].titulo === 'Classroom' && t[0].versao === 'Thurman Edit', 'separa artista, titulo e versao');
  conf(t[1].label === 'Bondage' && t[1].tempo === '04:15', 'le selo e tempo');
  conf(t[2].desconhecida, 'marca ID - ID como nao lancada');
  conf(t[4].artista === 'Priku & Arapu', 'aceita travessao tipografico como separador');
  conf(!t[3].versao, 'Original Mix nao vira versao');
  const s = I.separarFaixa('Thot Shit (Kieran Morgan - PeakTimeEdit) *Free Download*', 'Kieran Morgan');
  conf(s.titulo === 'Thot Shit' && /PeakTimeEdit/.test(s.versao) && !/free|\*/i.test(s.titulo + s.versao), 'hifen dentro de parenteses e ruido de free download', JSON.stringify(s));
  conf(I.separarFaixa('DONT LET ME DOWN (SYNDICATE BREAKBEAT EDIT) BUY = FREE DL', 'Pats').versao === 'SYNDICATE BREAKBEAT EDIT', 'tira "BUY = FREE DL" e acha a versao');
  conf(I.mesmaFaixa({ artista: 'Traumer', titulo: 'Classroom' }, { artista: 'Traumer', titulo: 'Classroom', versao: 'Thurman Edit' }) > 0.78, 'mesma faixa com versao diferente casa');
  conf(I.mesmaFaixa({ artista: 'Traumer', titulo: 'Classroom' }, { artista: 'Rhadoo', titulo: 'Classroom' }) === 0, 'artista diferente nao casa');
  const r = I.radar([{ dj: 'A', faixas: [{ artista: 'X', titulo: 'Um' }, { artista: 'Y', titulo: 'Dois' }] }, { dj: 'B', faixas: [{ artista: 'X', titulo: 'Um' }] }, { dj: 'A', faixas: [{ artista: 'Y', titulo: 'Dois' }] }]);
  conf(r[0].titulo === 'Um' && r[0].djs === 2, 'radar pesa DJs diferentes acima de repeticao do mesmo DJ');
  const dados = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../public/dj/dados/radar.json'), 'utf8'));
  conf(dados.downloads.length > 500 && dados.downloads.every((d) => d.artista && d.titulo && /^https:\/\//.test(d.url)), 'radar publicado: todo download tem artista, titulo e link https');
  conf(!JSON.stringify(dados).match(/\/Volumes\/|cdn_url|b-cdn\.net|manifest_curadoria/), 'radar publicado nao vaza caminho local nem CDN do acervo');
  conf(dados.sets.every((s) => s.url && s.faixas.every((f) => f.artista)), 'sets publicados tem link e artista em toda faixa');

  /* 2. funcoes */
  console.log('\n2. funcoes /api/dj (rede)');
  // local: o cabecalho traz s-maxage; na Vercel ele e consumido pela borda e aparece x-vercel-cache
  const j = async (u) => { const x = await fetch(BASE + u); return { s: x.status, c: (x.headers.get('cache-control') || '') + ' ' + (x.headers.get('x-vercel-cache') ? 's-maxage=1' : ''), d: await x.json().catch(() => null) }; };
  const sets = await j('/api/dj/sets?genero=minimal-techno&ordem=popular&limite=6');
  conf(sets.s === 200 && sets.d.sets.length > 0 && sets.d.sets.every((x) => /^https:\/\/www\.(mixcloud|youtube)\.com\//.test(x.url) && x.faixas >= 3), 'sets do radar por genero, todos com tracklist', sets.s + ' ' + sets.d?.sets?.length);
  for (const st of (sets.d?.sets || []).slice(0, 3)) {
    const sc = await j('/api/dj/scan?url=' + encodeURIComponent(st.url));
    conf(sc.s === 200 && sc.d.faixas.length >= 3, 'set do radar escaneia com faixas: ' + st.titulo.slice(0, 40), sc.d?.faixas?.length);
  }
  conf(/s-maxage=\d+/.test(sets.c), 'sets com cache na borda');
  conf((await j('/api/dj/sets?genero=../../x')).s === 400, 'genero invalido recusado');
  const fx = await j('/api/dj/faixa?a=Traumer&t=Classroom');
  conf(fx.s === 200 && fx.d.achou && /^https:\/\/.*dzcdn\.net/.test(fx.d.previa || ''), 'Deezer acha previa de Traumer - Classroom');
  const nada = await j('/api/dj/faixa?a=Zzqxv%20Nobody&t=Qqwwzz%20Nothing');
  conf(nada.s === 200 && nada.d.achou === false, 'faixa inexistente responde achou:false');
  conf((await j('/api/dj/scan?url=https://evil.example.com/a')).s === 400, 'scanner recusa site desconhecido');
  conf((await j('/api/dj/scan?url=javascript:alert(1)')).s === 400, 'scanner recusa link nao http');
  const yt = await j('/api/dj/scan?url=' + encodeURIComponent('https://www.youtube.com/watch?v=rjX3BqQvca8'));
  conf(yt.s === 200 && yt.d.set.titulo && (yt.d.colar || yt.d.faixas.length > 3), 'YouTube devolve o set (e pede para colar sem chave da API)');
  const mx = await j('/api/dj/scan?url=' + encodeURIComponent((sets.d?.sets || []).find((x) => x.plataforma === 'Mixcloud')?.url || 'https://www.mixcloud.com/x/y/'));
  conf(mx.s === 200 && mx.d.set.plataforma === 'Mixcloud', 'scanner le um set do Mixcloud');

  const vr = await j('/api/dj/varrer?genero=minimal-techno');
  conf(vr.s === 200 && vr.d.achados.length > 5 && vr.d.fontes.length >= 2, 'varredura acha downloads em varias fontes', vr.s + ' ' + (vr.d?.fontes || []).join(','));
  conf(vr.d?.achados?.every((f) => /^https:\/\//.test(f.url) && !(f.duracao > 900) && !/podcast|mixtape/i.test(f.titulo)), 'varredura so traz faixas (sem sets e podcasts) com link https');
  conf((await j('/api/dj/varrer?q=a')).s === 400, 'varredura sem busca recusada');

  const fx2 = await j('/api/dj/faixa?a=Ben%20B%C3%B6hmer&t=Fade%20To%20Blue');
  conf(fx2.s === 200 && fx2.d.achou && fx2.d.previa && fx2.d.fonte, 'previa em cascata responde com a fonte', fx2.d?.fonte);
  const ten = await j('/api/dj/tendencias?genero=dub-techno');
  conf(ten.s === 200 && ten.d.faixas.length >= 10 && ten.d.faixas.every((f) => /^https:\/\//.test(f.previa) && !(f.duracao > 900)), 'tendencias trazem faixas com previa', ten.s + ' ' + ten.d?.faixas?.length);
  conf(ten.d?.faixas?.every((f) => f.plataforma !== 'Audius' || /techno|ambient/.test(f.generos.join(' '))), 'tendencias de dub techno sem dubstep nem outros generos');
  const tg = await j('/api/dj/tendencias?genero=house&gratis=1');
  conf(tg.s === 200 && tg.d.faixas.length > 0 && tg.d.faixas.every((f) => f.acesso), 'tendencias so gratis trazem so baixaveis', tg.d?.faixas?.length);
  conf((await j('/api/dj/tendencias?genero=forro')).s === 400, 'tendencias recusam genero fora da lista');
  const vl = await j('/api/dj/varrer?q=lofi');
  conf(vl.s === 200 && !vl.d.achados.some((f) => /lo-?fi|hip-hop/.test(f.generos.join(' '))), 'varredura de "lofi" nao traz lofi nem rap', vl.d?.achados?.length);

  const ou = await j('/api/dj/ouvir');
  conf(ou.s === 200 && typeof ou.d.ativo === 'boolean', 'reconhecimento por audio informa se esta ativo', JSON.stringify(ou.d));
  if (ou.d && ou.d.ativo) {
    const r0 = await fetch(BASE + '/api/dj/ouvir?url=' + encodeURIComponent('https://vimeo.com/1'), { method: 'POST' });
    conf(r0.status === 400, 'ouvir recusa link que nao e do YouTube');
  } else {
    const r0 = await fetch(BASE + '/api/dj/ouvir?url=' + encodeURIComponent('https://youtu.be/rjX3BqQvca8'), { method: 'POST' });
    conf(r0.status === 503, 'ouvir sem chave responde nao configurado');
  }

  /* 3. navegador */
  console.log('\n3. estudio publico no navegador');
  let { b, c, p, erros } = await abrir();
  await p.goto(BASE + '/dj/');
  await ate(p, () => document.querySelectorAll('#sets .cartao:not(.esqueleto)').length > 0 && document.querySelectorAll('#paraVoce .faixa').length > 0, null, 20000).then(() => conf(true, 'radar mostra sets e downloads para voce'), () => conf(false, 'radar mostra sets e downloads para voce'));
  const primeiro = await p.textContent('#paraVoce .faixa .t');
  await p.click('#generos .chip:nth-child(3)');
  await ate(p, (a) => document.querySelector('#paraVoce .faixa .t')?.textContent !== a, primeiro, 10000).then(() => conf(true, 'trocar genero refaz a lista'), () => conf(false, 'trocar genero refaz a lista'));
  conf(await p.evaluate(() => [...document.querySelectorAll('#paraVoce a.baixar')].every((a) => a.target === '_blank' && /noopener/.test(a.rel) && a.href.startsWith('https://'))), 'links de download abrem em aba nova, https e noopener');

  // "Em alta" junta os gratis ao catalogo em segundo plano: espera terminar antes de anotar o total
  await ate(p, () => document.querySelector('#altaNota')?.textContent || document.querySelector('#emAlta .nota, #emAlta .erro'), null, 20000).catch(() => {});
  await p.click('a[data-aba="gratis"]');
  await ate(p, () => document.querySelectorAll('#listaGratis .faixa').length >= 40);
  const total = await p.textContent('#contaGratis');
  conf(/\d/.test(total), 'grátis mostra a contagem', total);
  await p.click('[data-acesso="gate"]');
  await p.waitForTimeout(300);
  conf(await p.evaluate(() => [...document.querySelectorAll('#listaGratis .faixa')].every((li) => li.querySelector('.selo.gate'))), 'filtro "seguir e baixar" so mostra gates');
  await p.fill('#buscaGratis', 'zzqqxx nada');
  await p.waitForTimeout(400);
  conf(await p.isVisible('#listaGratis .vazio'), 'busca sem resultado mostra estado vazio com limpar');
  conf(await p.locator('#listaGratis .vazio button:has-text("Varrer a internet por")').count() === 1, 'busca sem resultado oferece varrer a internet');
  await p.click('#listaGratis .vazio button:has-text("Limpar")');
  await p.waitForTimeout(300);
  conf((await p.textContent('#contaGratis')) === total, 'limpar filtros volta ao total');
  await p.fill('#buscaGratis', 'alien wars');
  await p.waitForTimeout(400);
  await p.reload();
  await ate(p, () => document.querySelectorAll('#listaGratis .faixa').length > 0);
  conf((await p.inputValue('#buscaGratis')) === 'alien wars', 'busca fica no link e sobrevive a recarga');
  conf(await p.evaluate(() => [...document.querySelectorAll('#listaGratis .faixa .a')].every((x) => /alien wars/i.test(x.textContent) || /alien wars/i.test(x.parentElement.textContent))), 'busca acha o artista');

  const antesVarrer = await p.evaluate(() => window.__curadoria.estado.dados.downloads.length);
  await p.fill('#buscaGratis', '');
  await p.click('#btnVarrer');
  await ate(p, () => document.querySelectorAll('#varredura .faixa').length > 0 || document.querySelector('#varredura .erro'), null, 30000).catch(() => {});
  conf(await p.locator('#varredura .faixa').count() > 0, 'botao varrer mostra achados agora');
  conf(await p.evaluate((n) => window.__curadoria.estado.dados.downloads.length > n, antesVarrer), 'achados entram no catalogo');
  conf(await p.evaluate(() => JSON.parse(localStorage.getItem('dj.achados') || '[]').length > 0), 'achados ficam guardados no aparelho');
  await p.click('a[data-aba="scanner"]');
  await p.click('#btnColarExemplo');
  await ate(p, () => document.querySelectorAll('#resultadoScan .faixa').length >= 8, null, 15000).then(() => conf(true, 'exemplo escaneia a tracklist'), () => conf(false, 'exemplo escaneia a tracklist'));
  const bv = p.locator('#resultadoScan button:has-text("Varrer downloads")');
  if (await bv.count()) {
    await bv.click();
    await ate(p, () => !document.querySelector('#resultadoScan .barra button.primario')?.disabled, null, 90000).then(() => conf(true, 'varredura do set termina'), () => conf(false, 'varredura do set termina'));
  } else conf(true, 'varredura do set termina (todas ja tinham download)');
  await p.locator('#resultadoScan .faixa .capa').first().click();
  await ate(p, () => !document.querySelector('#tocador').hidden || document.querySelector('.menu'), null, 15000).catch(() => {});
  conf(await p.evaluate(() => !document.querySelector('#tocador').hidden || !!document.querySelector('.menu')), 'tocar abre o tocador ou, sem previa, mostra onde achar');
  await ate(p, () => document.querySelectorAll('#resultadoScan .capa img').length > 0, null, 20000).then(() => conf(true, 'capas chegam do Deezer'), () => conf(false, 'capas chegam do Deezer'));
  await p.locator('#resultadoScan [data-guardar]').nth(1).click();
  conf((await p.textContent('#contaCaixa')) === '1', 'guardar soma 1 na caixa');
  await p.locator('#resultadoScan .faixa button[aria-haspopup="menu"]').first().click();
  conf(await p.evaluate(() => [...document.querySelectorAll('.menu a')].some((a) => /bandcamp\.com\/search/.test(a.href))), 'menu "onde achar" tem busca nas lojas');
  await p.keyboard.press('Escape');
  await p.fill('#entradaScan', 'https://exemplo.invalido/set');
  await p.click('#btnScan');
  await ate(p, () => document.querySelector('#resultadoScan .erro'), null, 10000).then(() => conf(true, 'link de site desconhecido explica o que fazer'), () => conf(false, 'link de site desconhecido explica o que fazer'));
  await p.fill('#entradaScan', 'texto qualquer sem faixas');
  await p.click('#btnScan');
  await ate(p, () => /Artista - T/.test(document.querySelector('#resultadoScan .erro')?.textContent || ''), null, 5000).then(() => conf(true, 'texto sem faixas explica o formato'), () => conf(false, 'texto sem faixas explica o formato'));
  conf(await p.evaluate(() => document.querySelectorAll('#scansRecentes .chip').length >= 1), 'scan fica em "seus scans"');

  await p.click('a[data-aba="caixa"]');
  conf((await p.locator('#listaCaixa .faixa').count()) === 1, 'caixa lista a faixa guardada');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-exportar="csv"]')]);
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  conf(/Artista;T/.test(csv) && csv.split('\n').length >= 2, 'planilha da caixa baixa com cabecalho');
  p.once('dialog', (d) => d.accept());
  await p.click('#btnEsvaziar');
  conf(await p.isVisible('#caixaVazia'), 'esvaziar deixa a caixa vazia');
  await p.click('.aviso button');
  conf((await p.locator('#listaCaixa .faixa').count()) === 1, 'desfazer devolve a caixa');

  await p.click('#btnIdioma');
  conf((await p.textContent('a[data-aba="gratis"]')).includes('Free'), 'ingles troca os textos');
  await p.click('#btnIdioma');
  await p.click('a[data-aba="radar"]');
  await p.keyboard.press('/');
  conf(await p.evaluate(() => document.activeElement?.id === 'buscaGratis'), '"/" leva para a busca');
  conf(erros.length === 0, 'sem erros no console', erros.join(' | '));
  await b.close();

  console.log('\n4. celular');
  ({ b, c, p, erros } = await abrir({ width: 390, height: 844 }, { isMobile: NAV !== 'firefox', hasTouch: true }));
  await p.goto(BASE + '/dj/');
  await ate(p, () => document.querySelectorAll('#paraVoce .faixa').length > 0, null, 20000);
  const nav = await p.evaluate(() => { const r = document.querySelector('.abas').getBoundingClientRect(); return { fundo: Math.round(r.bottom), alto: innerHeight, lateral: document.documentElement.scrollWidth > innerWidth + 1 }; });
  conf(Math.abs(nav.fundo - nav.alto) <= 1, 'abas ficam na base da tela', JSON.stringify(nav));
  conf(!nav.lateral, 'sem rolagem lateral');
  const alvos = await p.evaluate(() => [...document.querySelectorAll('.abas a, #paraVoce .faixa button, #paraVoce .faixa a')].filter((e) => e.offsetParent).map((e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); }));
  conf(alvos.every((x) => x >= 36), 'alvos de toque com pelo menos 36 px', Math.min(...alvos));
  await p.tap('a[data-aba="gratis"]');
  await ate(p, () => document.querySelectorAll('#listaGratis .faixa').length > 0);
  conf(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), 'grátis sem rolagem lateral');
  conf(erros.length === 0, 'sem erros no console (celular)', erros.join(' | '));
  await b.close();

  /* 5. cofre */
  console.log('\n5. set privado');
  if (!CODIGO) console.log('  --  sem DJ_ESTUDIO_CODIGO: pulei');
  else {
    ({ b, c, p, erros } = await abrir());
    await p.goto(BASE + '/dj/estudio/');
    await p.fill('#codigo', 'AAAA-BBBB-CCCC'); await p.click('#abrir');
    await ate(p, () => /confere/.test(document.querySelector('#msg').textContent), null, 20000).then(() => conf(true, 'codigo errado recusado'), () => conf(false, 'codigo errado recusado'));
    await p.fill('#codigo', CODIGO); await p.check('#lembrar'); await p.click('#abrir');
    await ate(p, () => document.querySelectorAll('#lista .faixa').length >= 100, null, 30000).then(() => conf(true, 'codigo certo abre o set'), () => conf(false, 'codigo certo abre o set'));
    const n0 = await p.textContent('#conta');
    await p.locator('#lista .faixa .info').first().click();
    await p.fill('#edicao input[name=titulo]', 'TITULO DE TESTE');
    await p.click('#edicao button[type=submit]');
    await ate(p, () => /Salvo/.test(document.querySelector('#status').textContent), null, 8000).then(() => conf(true, 'edicao salva cifrada'), () => conf(false, 'edicao salva cifrada'));
    const guardado = await p.evaluate(async () => { const r = indexedDB.open('gigantera-estudio', 1); await new Promise((ok) => (r.onsuccess = ok)); const st = r.result.transaction('k').objectStore('k'); const ks = await new Promise((ok) => { const q = st.getAllKeys(); q.onsuccess = () => ok(q.result); }); const k = ks.find((x) => String(x).startsWith('edicoes')); const v = await new Promise((ok) => { const q = st.get(k); q.onsuccess = () => ok(q.result); }); return new TextDecoder().decode(v.dados).includes('TITULO DE TESTE'); });
    conf(!guardado, 'o que fica no navegador esta cifrado');
    await p.reload();
    await ate(p, () => document.querySelectorAll('#lista .faixa').length >= 100, null, 30000);
    conf(await p.locator('#lista .faixa', { hasText: 'TITULO DE TESTE' }).count() === 1, 'aparelho lembrado reabre com a edicao');
    const cb = p.locator('#lista .faixa input[type=checkbox]');
    await cb.nth(1).check(); await cb.nth(2).check();
    p.once('dialog', (d) => d.accept());
    await p.click('#selRemover');
    conf((await p.textContent('#conta')) !== n0, 'tirar duas do set');
    await p.click('.aviso button');
    conf((await p.textContent('#conta')) === n0, 'desfazer devolve');
    await p.click('#btnMais');
    const [bk] = await Promise.all([p.waitForEvent('download'), p.click('.menu button:first-child')]);
    const bkb = fs.readFileSync(await bk.path());
    conf(bkb.subarray(0, 4).toString() === 'GDJE' && !bkb.includes('TITULO DE TESTE'), 'backup baixa cifrado');
    await p.click('#btnPendrive');
    conf(await p.isVisible('#pendrive[open]'), 'montar pendrive abre o passo a passo');
    await p.keyboard.press('Escape');
    // limpa o que o teste editou
    await p.click('#btnMais'); p.once('dialog', (d) => d.accept());
    await Promise.all([p.waitForEvent('load'), p.click('.menu button:has-text("Voltar ao set publicado")')]);
    await ate(p, () => document.querySelectorAll('#lista .faixa').length >= 100, null, 30000);
    conf(await p.locator('#lista .faixa', { hasText: 'TITULO DE TESTE' }).count() === 0, 'voltar ao publicado descarta edicoes');
    conf(erros.length === 0, 'sem erros no console (set)', erros.join(' | '));
    await b.close();
  }

  console.log(`\n${ok} ok, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
