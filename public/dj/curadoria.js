// Estudio de curadoria publico: radar, scanner de sets, downloads gratuitos e caixa.
// Sem conta e sem servidor proprio: dados publicos (radar.json), APIs oficiais via /api/dj e localStorage.

import { qualificar } from './eletronica.js';
import { lerTracklist, separarFaixa, chave, indexar, procurar, buscar, perfil, afinidade, radar, duracao, linksDeBusca, normalizar, ACESSO } from './inteligencia.js';

// ---------- textos ----------
const TEXTOS = {
  pt: {
    'pular': 'Ir para o conteúdo', 'secoes': 'Seções',
    'aba.radar': 'Radar', 'aba.scanner': 'Scanner', 'aba.gratis': 'Grátis', 'aba.caixa': 'Caixa', 'topo.pendrive': 'Pendrive',
    'radar.titulo': 'O que está tocando na pista', 'radar.sub': 'As faixas eletrônicas em alta, downloads gratuitos escolhidos para o seu gosto e sets com tracklist para escanear.',
    'radar.generos': 'Gêneros', 'radar.sets': 'Sets com tracklist', 'radar.setsNota': 'Só sets cuja tracklist o scanner consegue ler: escanear sempre traz faixas.', 'set.faixas': '{n} faixas', 'radar.novos': 'Novos', 'radar.populares': 'Populares',
    'radar.emAlta': 'Em alta agora', 'radar.todas': 'Todas', 'radar.soGratis': 'Só grátis', 'radar.altaNota': 'Faixas eletrônicas subindo esta semana em {f}. {n} ficaram de fora: sets, podcasts ou fora do gênero.', 'radar.semAlta': 'Nada em alta neste gênero agora. Tente outro gênero.', 'radar.paraVoce': 'Downloads grátis para você', 'radar.verTodos': 'Ver todos', 'radar.maisTocadas': 'Mais tocadas nos sets escaneados',
    'radar.maisTocadasNota': 'Conta em quantos sets, de DJs diferentes, cada faixa apareceu. Cada set que você escaneia entra na conta deste aparelho.',
    'radar.porqueGenero': 'Escolhidos pelo gênero {g}, com prioridade para o que baixa sem cadastro e em melhor qualidade.',
    'radar.porqueCaixa': 'Escolhidos a partir das {n} faixas da sua caixa: gêneros e artistas que você guardou.',
    'radar.semSets': 'Nenhum set com tracklist legível neste gênero agora. Tente “Populares” ou outro gênero.',
    'radar.semTocadas': 'Ainda não há faixas repetidas entre os sets. Escaneie alguns sets para o radar aprender.',
    'radar.emSets': 'em {n} sets', 'radar.umSet': 'em 1 set',
    'set.escanear': 'Escanear', 'set.ouvir': 'Ouvir', 'set.plays': '{n} plays',
    'scan.titulo': 'Escaneie um set', 'scan.sub': 'Cole o link de um set do YouTube, Mixcloud ou SoundCloud, ou cole a tracklist. Sets do YouTube são ouvidos de verdade: cada faixa é identificada pelo áudio, como no Shazam. Cada faixa sai com prévia, download grátis quando existe e onde comprar.',
    'scan.rotulo': 'Link do set ou tracklist', 'scan.ph': 'https://www.mixcloud.com/... ou cole a tracklist', 'scan.botao': 'Escanear', 'scan.exemplo': 'Ver um exemplo',
    'scan.lendo': 'Lendo o set…', 'scan.vazio': 'Cole um link ou uma tracklist primeiro.',
    'scan.nada': 'Não achei faixas nesse texto. Uma faixa por linha, no formato “Artista - Título”, funciona melhor.',
    'scan.erroLink': 'Esse link não parece de um set. Use um link do Mixcloud, YouTube ou SoundCloud.',
    'scan.erroPlataforma': 'Ainda não leio esse site. Abra o set, copie a tracklist e cole aqui.',
    'scan.naoAchou': 'Não achei esse set. Confira se o link está público.',
    'scan.fora': 'A plataforma não respondeu agora. Tente de novo em instantes ou cole a tracklist.',
    'scan.colarTitulo': 'A tracklist deste set não vem pelo link.', 'scan.colarYoutube': 'O YouTube e o SoundCloud não entregam a tracklist para outros sites. Leva 10 segundos:',
    'scan.colar1': 'Abra o set e procure a tracklist na descrição ou num comentário fixado.', 'scan.colar2': 'Copie as linhas das faixas e cole no campo acima.', 'scan.colar3': 'Toque em Escanear. O set continua ligado a este link.',
    'scan.abrirSet': 'Abrir o set', 'scan.semFaixasMixcloud': 'O DJ não publicou a tracklist neste set do Mixcloud. Se achar a lista em outro lugar, cole acima.',
    'scan.faixas': 'faixas', 'scan.gratis': 'com download grátis', 'scan.identificadas': 'com prévia', 'scan.ids': 'IDs não lançadas',
    'scan.guardarTodas': 'Guardar todas', 'scan.copiar': 'Copiar tracklist', 'scan.recentes': 'Seus scans',
    'scan.colado': 'Tracklist colada', 'scan.fonte.descricao': 'tracklist lida da descrição', 'scan.fonte.comentario': 'tracklist lida de um comentário', 'scan.fonte.secoes': 'tracklist oficial do Mixcloud', 'scan.fonte.descricao-titulos': 'capítulos da descrição (só títulos, sem artista)', 'scan.fonte.comentario-titulos': 'capítulos de um comentário (só títulos, sem artista)', 'scan.fonte.texto': 'tracklist colada',
    'gratis.titulo': 'Downloads gratuitos', 'gratis.sub': 'Faixas liberadas pelos próprios artistas e selos: Creative Commons, “pague quanto quiser” e downloads em troca de seguir. Tudo legal.',
    'gratis.buscar': 'Buscar', 'gratis.ph': 'Artista, faixa ou gênero', 'gratis.todos': 'Todos', 'gratis.genero': 'Gênero', 'gratis.todosGeneros': 'Todos os gêneros', 'gratis.ordem': 'Ordem',
    'gratis.semPerda': 'Só WAV, FLAC ou AIFF', 'gratis.mais': 'Mostrar mais', 'gratis.conta': '{n} downloads', 'gratis.contaUm': '1 download', 'gratis.nenhum': 'Nada com esses filtros.', 'gratis.limpar': 'Limpar filtros',
    'ordem.relevancia': 'Para você', 'ordem.novos': 'Mais novos', 'ordem.az': 'Artista A-Z',
    'acesso.direto': 'Direto', 'acesso.nyp': 'Pague quanto quiser', 'acesso.gate': 'Seguir e baixar', 'acesso.pagina': 'Na página', 'acesso.link': 'Link',
    'acessoLongo.direto': 'Download direto, sem cadastro', 'acessoLongo.nyp': 'Bandcamp: digite 0 no preço e baixe', 'acessoLongo.gate': 'Siga ou curta o artista e o arquivo é liberado', 'acessoLongo.pagina': 'Botão de download na página da faixa', 'acessoLongo.link': 'Link do artista para o arquivo',
    'caixa.titulo': 'Sua caixa', 'caixa.sub': 'As faixas que você guardou ficam neste aparelho. Exporte a lista, baixe o que for grátis e monte o pendrive.',
    'caixa.txt': 'Copiar lista', 'caixa.csv': 'Baixar planilha', 'caixa.pendrive': 'Montar pendrive', 'caixa.esvaziar': 'Esvaziar',
    'caixa.vazia': 'Sua caixa está vazia. Toque em ☆ em qualquer faixa do radar, do scanner ou dos downloads para guardar aqui.', 'caixa.irRadar': 'Abrir o radar',
    'caixa.esvaziarPergunta': 'Tirar as {n} faixas da caixa?', 'caixa.esvaziada': 'Caixa esvaziada.',
    'acao.guardar': 'Guardar na caixa', 'acao.tirar': 'Tirar da caixa', 'acao.tocar': 'Ouvir prévia', 'acao.baixar': 'Baixar', 'acao.onde': 'Onde achar', 'acao.desfazer': 'Desfazer',
    'acao.guardada': 'Guardada na caixa.', 'acao.tirada': 'Tirada da caixa.', 'acao.guardadas': '{n} faixas guardadas na caixa.', 'acao.copiado': 'Copiado.', 'acao.semCopiar': 'Não deu para copiar. Selecione e copie à mão.',
    'menu.lojas': 'Procurar em', 'menu.pagina': 'Página da faixa', 'menu.deezer': 'Ouvir a faixa inteira', 'menu.sets': 'Tocada em',
    'tocador.posicao': 'Posição', 'tocador.pausar': 'Pausar', 'tocador.tocar': 'Tocar', 'tocador.fechar': 'Fechar',
    'tocador.semPrevia': 'Não achei prévia de “{t}”. Veja onde achar a faixa.', 'tocador.erro': 'A prévia não tocou. Tente de novo.',
    'erro.radar': 'Não deu para carregar os downloads agora.', 'erro.sets': 'O Mixcloud não respondeu agora.', 'erro.tentar': 'Tentar de novo', 'erro.offline': 'Sem internet. O que já carregou continua aqui.',
    'id': 'ID não lançada',
    'varrer.botao': 'Varrer a internet agora', 'varrer.rodando': 'Varrendo…', 'varrer.titulo': 'Achados agora', 'varrer.de': 'Buscando “{q}” no Audius, Internet Archive e hearthis.at, só o que o artista liberou para baixar.',
    'varrer.achou': '{n} downloads grátis para “{q}” em {f}. Todos entraram no seu catálogo deste aparelho.', 'varrer.nada': 'Nenhum download grátis novo para “{q}” agora. Tente outro nome ou gênero.', 'varrer.fora': 'As fontes não responderam agora. Tente de novo em instantes.',
    'varrer.semBusca': 'Escreva um artista, faixa ou gênero, ou escolha um gênero, para varrer.', 'varrer.porBusca': 'Varrer a internet por “{q}”', 'varrer.novo': 'achado agora',
    'ouvir.titulo': 'Ouvindo o áudio do set', 'ouvir.sub': 'Identificação por impressão digital do áudio, como o Shazam, faixa por faixa e com o minuto em que tocou. Costuma levar de 2 a 10 minutos; pode sair e voltar depois.',
    'ouvir.passou': 'ouvindo há {t}', 'ouvir.pronto': '{n} faixas identificadas pelo áudio.', 'ouvir.nada': 'O áudio foi ouvido inteiro, mas nenhuma faixa está na base de impressões digitais (comum em IDs, edits e faixas não lançadas).',
    'ouvir.erro': 'Não deu para ouvir este vídeo (privado, removido ou bloqueado na região).', 'ouvir.limite': 'O limite de sets ouvidos hoje acabou. Tente amanhã ou cole a tracklist.', 'ouvir.fora': 'O serviço de reconhecimento não respondeu. Tente de novo em instantes.',
    'ouvir.botao': 'Ouvir o áudio e identificar', 'ouvir.tentar': 'Tentar de novo', 'ouvir.ouvida': 'ouvida no áudio', 'ouvir.ou': 'Enquanto isso, se tiver a tracklist, cole acima.', 'scan.fonte.audio': 'identificada pelo áudio',
    'scan.varrer': 'Varrer downloads grátis', 'scan.varrendo': 'Varrendo {i} de {n}…', 'scan.varrido': '{n} downloads grátis achados agora.', 'scan.nadaNovo': 'A varredura não achou downloads grátis novos para estas faixas.'
  },
  en: {
    'pular': 'Skip to content', 'secoes': 'Sections',
    'aba.radar': 'Radar', 'aba.scanner': 'Scanner', 'aba.gratis': 'Free', 'aba.caixa': 'Crate', 'topo.pendrive': 'USB stick',
    'radar.titulo': 'What is playing on the floor', 'radar.sub': 'Trending electronic tracks, free downloads picked for your taste and sets with a tracklist to scan.',
    'radar.generos': 'Genres', 'radar.sets': 'Sets with a tracklist', 'radar.setsNota': 'Only sets whose tracklist the scanner can read: scanning always returns tracks.', 'set.faixas': '{n} tracks', 'radar.novos': 'New', 'radar.populares': 'Popular',
    'radar.emAlta': 'Trending now', 'radar.todas': 'All', 'radar.soGratis': 'Free only', 'radar.altaNota': 'Electronic tracks rising this week on {f}. {n} left out: sets, podcasts or off-genre.', 'radar.semAlta': 'Nothing trending in this genre right now. Try another genre.', 'radar.paraVoce': 'Free downloads for you', 'radar.verTodos': 'See all', 'radar.maisTocadas': 'Most played in scanned sets',
    'radar.maisTocadasNota': 'Counts how many sets, by different DJs, each track appeared in. Every set you scan is added on this device.',
    'radar.porqueGenero': 'Picked for {g}, favouring tracks you can grab without signing up and in better quality.',
    'radar.porqueCaixa': 'Picked from the {n} tracks in your crate: the genres and artists you saved.',
    'radar.semSets': 'No sets with a readable tracklist in this genre right now. Try “Popular” or another genre.',
    'radar.semTocadas': 'No track repeats across sets yet. Scan a few sets so the radar can learn.',
    'radar.emSets': 'in {n} sets', 'radar.umSet': 'in 1 set',
    'set.escanear': 'Scan', 'set.ouvir': 'Listen', 'set.plays': '{n} plays',
    'scan.titulo': 'Scan a set', 'scan.sub': 'Paste a YouTube, Mixcloud or SoundCloud link, or paste the tracklist. YouTube sets are actually listened to: every track is identified from the audio, like Shazam. Every track comes back with a preview, a free download when there is one and where to buy it.',
    'scan.rotulo': 'Set link or tracklist', 'scan.ph': 'https://www.mixcloud.com/... or paste the tracklist', 'scan.botao': 'Scan', 'scan.exemplo': 'See an example',
    'scan.lendo': 'Reading the set…', 'scan.vazio': 'Paste a link or a tracklist first.',
    'scan.nada': 'No tracks found in that text. One track per line, as “Artist - Title”, works best.',
    'scan.erroLink': 'That link does not look like a set. Use a Mixcloud, YouTube or SoundCloud link.',
    'scan.erroPlataforma': 'I cannot read that site yet. Open the set, copy the tracklist and paste it here.',
    'scan.naoAchou': 'Set not found. Check that the link is public.',
    'scan.fora': 'The platform did not answer. Try again shortly or paste the tracklist.',
    'scan.colarTitulo': 'This set’s tracklist does not come with the link.', 'scan.colarYoutube': 'YouTube and SoundCloud do not share tracklists with other sites. It takes 10 seconds:',
    'scan.colar1': 'Open the set and find the tracklist in the description or a pinned comment.', 'scan.colar2': 'Copy the track lines and paste them in the box above.', 'scan.colar3': 'Hit Scan. The set stays linked to this URL.',
    'scan.abrirSet': 'Open the set', 'scan.semFaixasMixcloud': 'The DJ did not publish a tracklist for this Mixcloud set. If you find it elsewhere, paste it above.',
    'scan.faixas': 'tracks', 'scan.gratis': 'free downloads', 'scan.identificadas': 'with preview', 'scan.ids': 'unreleased IDs',
    'scan.guardarTodas': 'Save all', 'scan.copiar': 'Copy tracklist', 'scan.recentes': 'Your scans',
    'scan.colado': 'Pasted tracklist', 'scan.fonte.descricao': 'tracklist read from the description', 'scan.fonte.comentario': 'tracklist read from a comment', 'scan.fonte.secoes': 'official Mixcloud tracklist', 'scan.fonte.descricao-titulos': 'chapters from the description (titles only, no artist)', 'scan.fonte.comentario-titulos': 'chapters from a comment (titles only, no artist)', 'scan.fonte.texto': 'pasted tracklist',
    'gratis.titulo': 'Free downloads', 'gratis.sub': 'Tracks released for free by the artists and labels themselves: Creative Commons, name your price and follow-to-download. All legal.',
    'gratis.buscar': 'Search', 'gratis.ph': 'Artist, track or genre', 'gratis.todos': 'All', 'gratis.genero': 'Genre', 'gratis.todosGeneros': 'All genres', 'gratis.ordem': 'Sort',
    'gratis.semPerda': 'WAV, FLAC or AIFF only', 'gratis.mais': 'Show more', 'gratis.conta': '{n} downloads', 'gratis.contaUm': '1 download', 'gratis.nenhum': 'Nothing matches these filters.', 'gratis.limpar': 'Clear filters',
    'ordem.relevancia': 'For you', 'ordem.novos': 'Newest', 'ordem.az': 'Artist A-Z',
    'acesso.direto': 'Direct', 'acesso.nyp': 'Name your price', 'acesso.gate': 'Follow to download', 'acesso.pagina': 'On the page', 'acesso.link': 'Link',
    'acessoLongo.direto': 'Direct download, no sign-up', 'acessoLongo.nyp': 'Bandcamp: type 0 as the price and download', 'acessoLongo.gate': 'Follow or like the artist to unlock the file', 'acessoLongo.pagina': 'Download button on the track page', 'acessoLongo.link': 'Artist link to the file',
    'caixa.titulo': 'Your crate', 'caixa.sub': 'Tracks you save stay on this device. Export the list, grab the free ones and build your USB stick.',
    'caixa.txt': 'Copy list', 'caixa.csv': 'Download spreadsheet', 'caixa.pendrive': 'Build USB stick', 'caixa.esvaziar': 'Empty',
    'caixa.vazia': 'Your crate is empty. Tap ☆ on any track in the radar, the scanner or the downloads to save it here.', 'caixa.irRadar': 'Open the radar',
    'caixa.esvaziarPergunta': 'Remove all {n} tracks from the crate?', 'caixa.esvaziada': 'Crate emptied.',
    'acao.guardar': 'Save to crate', 'acao.tirar': 'Remove from crate', 'acao.tocar': 'Play preview', 'acao.baixar': 'Download', 'acao.onde': 'Where to find', 'acao.desfazer': 'Undo',
    'acao.guardada': 'Saved to your crate.', 'acao.tirada': 'Removed from your crate.', 'acao.guardadas': '{n} tracks saved to your crate.', 'acao.copiado': 'Copied.', 'acao.semCopiar': 'Could not copy. Select and copy by hand.',
    'menu.lojas': 'Search on', 'menu.pagina': 'Track page', 'menu.deezer': 'Full track', 'menu.sets': 'Played in',
    'tocador.posicao': 'Position', 'tocador.pausar': 'Pause', 'tocador.tocar': 'Play', 'tocador.fechar': 'Close',
    'tocador.semPrevia': 'No preview found for “{t}”. See where to find the track.', 'tocador.erro': 'The preview did not play. Try again.',
    'erro.radar': 'Could not load the downloads right now.', 'erro.sets': 'Mixcloud did not answer right now.', 'erro.tentar': 'Try again', 'erro.offline': 'You are offline. What already loaded stays here.',
    'id': 'Unreleased ID',
    'varrer.botao': 'Sweep the web now', 'varrer.rodando': 'Sweeping…', 'varrer.titulo': 'Found just now', 'varrer.de': 'Searching “{q}” on Audius, Internet Archive and hearthis.at, only what the artist released for download.',
    'varrer.achou': '{n} free downloads for “{q}” on {f}. All of them joined your catalogue on this device.', 'varrer.nada': 'No new free downloads for “{q}” right now. Try another name or genre.', 'varrer.fora': 'The sources did not answer. Try again shortly.',
    'varrer.semBusca': 'Type an artist, track or genre, or pick a genre, to sweep.', 'varrer.porBusca': 'Sweep the web for “{q}”', 'varrer.novo': 'found now',
    'ouvir.titulo': 'Listening to the set', 'ouvir.sub': 'Audio fingerprint identification, like Shazam, track by track with the minute it played. Usually takes 2 to 10 minutes; you can leave and come back.',
    'ouvir.passou': 'listening for {t}', 'ouvir.pronto': '{n} tracks identified from the audio.', 'ouvir.nada': 'The whole audio was heard, but no track is in the fingerprint database (common for IDs, edits and unreleased music).',
    'ouvir.erro': 'This video could not be heard (private, removed or region blocked).', 'ouvir.limite': 'Today’s limit of sets heard is used up. Try tomorrow or paste the tracklist.', 'ouvir.fora': 'The recognition service did not answer. Try again shortly.',
    'ouvir.botao': 'Listen to the audio and identify', 'ouvir.tentar': 'Try again', 'ouvir.ouvida': 'heard in the audio', 'ouvir.ou': 'Meanwhile, if you have the tracklist, paste it above.', 'scan.fonte.audio': 'identified from the audio',
    'scan.varrer': 'Sweep for free downloads', 'scan.varrendo': 'Sweeping {i} of {n}…', 'scan.varrido': '{n} free downloads found just now.', 'scan.nadaNovo': 'The sweep found no new free downloads for these tracks.'
  }
};
const GENEROS = [
  ['minimal-techno', 'Minimal Techno'], ['deep-tech', 'Deep Tech'], ['microhouse', 'Microhouse'], ['rominimal', 'Rominimal'],
  ['minimal-house', 'Minimal House'], ['tech-house', 'Tech House'], ['dub-techno', 'Dub Techno'], ['deep-house', 'Deep House'],
  ['techno', 'Techno'], ['acid-house', 'Acid House'], ['breakbeat', 'Breakbeat'], ['electro', 'Electro'], ['house', 'House']
];
const nomeGenero = (g) => (GENEROS.find((x) => x[0] === g) || [g, String(g).replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())])[1];

// ---------- estado ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const guardar = (k, v) => { try { localStorage.setItem('dj.' + k, JSON.stringify(v)); } catch { /* cheio ou bloqueado */ } };
const ler = (k, padrao) => { try { const v = JSON.parse(localStorage.getItem('dj.' + k)); return v ?? padrao; } catch { return padrao; } };

let idioma = ler('idioma', null) || (/^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en');
const qs = new URLSearchParams(location.search).get('lang');
if (qs === 'en' || qs === 'pt') idioma = qs;
const T = (k, vars) => {
  let s = (TEXTOS[idioma] && TEXTOS[idioma][k]) ?? TEXTOS.pt[k] ?? k;
  if (vars) for (const [a, b] of Object.entries(vars)) s = s.replace('{' + a + '}', b);
  return s;
};
const numero = (n) => new Intl.NumberFormat(idioma === 'pt' ? 'pt-BR' : 'en-US', { notation: n >= 10000 ? 'compact' : 'standard' }).format(n);

const estado = {
  dados: null, indice: null, carregandoDados: null,
  caixa: ler('caixa', []),
  scans: ler('scans', []),
  genero: ler('genero', 'minimal-techno'),
  ordemSets: 'latest',
  filtros: { q: '', acesso: '', genero: '', ordem: 'relevancia', semPerda: false },
  pagina: 1,
  ultimoScan: null,
  achados: ler('achados', []),
  ouvir: null,           // o reconhecimento por audio esta configurado no servidor?
  ouvidos: ler('ouvidos', {})  // video do YouTube -> id do trabalho no reconhecimento
};
fetch('/api/dj/ouvir').then((r) => r.json()).then((d) => { estado.ouvir = !!d.ativo; }).catch(() => { estado.ouvir = false; });
const idYoutube = (u) => {
  try {
    const x = new URL(u); const hst = x.hostname.replace(/^(www|m|music)\./, '');
    const id = hst === 'youtu.be' ? x.pathname.slice(1) : x.searchParams.get('v') || (x.pathname.match(/\/(?:live|shorts|embed)\/([\w-]{11})/) || [])[1];
    return /^[\w-]{11}/.test(id || '') ? id.slice(0, 11) : null;
  } catch { return null; }
};

// ---------- utilidades de interface ----------
function h(tag, at = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(at)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'texto') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) if (f != null && f !== false) el.append(f.nodeType ? f : document.createTextNode(f));
  return el;
}
function aviso(msg, acao) {
  const caixa = $('#avisos');
  const el = h('div', { class: 'aviso' }, h('span', { texto: msg }));
  if (acao) el.append(h('button', { type: 'button', texto: acao.rotulo, onclick: () => { acao.fn(); el.remove(); } }));
  caixa.append(el);
  while (caixa.children.length > 3) caixa.firstChild.remove();
  setTimeout(() => el.remove(), acao ? 6000 : 3200);
}
async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); aviso(T('acao.copiado')); }
  catch {
    const t = h('textarea', { style: 'position:fixed;opacity:0' }); t.value = texto; document.body.append(t); t.select();
    try { document.execCommand('copy'); aviso(T('acao.copiado')); } catch { aviso(T('acao.semCopiar')); }
    t.remove();
  }
}
function baixarArquivo(conteudo, nome, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const a = h('a', { href: url, download: nome }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
async function api(caminho) {
  const r = await fetch(caminho, { headers: { accept: 'application/json' } });
  let corpo = null;
  try { corpo = await r.json(); } catch { /* sem corpo */ }
  if (!r.ok) throw Object.assign(new Error((corpo && corpo.erro) || 'http-' + r.status), { status: r.status });
  return corpo;
}
const seguro = (u) => { try { const x = new URL(u); return x.protocol === 'https:' ? x.href : null; } catch { return null; } };

function aplicarTextos() {
  document.documentElement.lang = idioma === 'pt' ? 'pt-BR' : 'en';
  for (const el of $$('[data-t]')) el.textContent = T(el.dataset.t);
  for (const el of $$('[data-t-ph]')) el.placeholder = T(el.dataset.tPh);
  for (const el of $$('[data-t-label]')) el.setAttribute('aria-label', T(el.dataset.tLabel));
  const b = $('#btnIdioma');
  b.textContent = idioma === 'pt' ? 'EN' : 'PT';
  b.lang = idioma === 'pt' ? 'en' : 'pt';
  b.setAttribute('aria-label', idioma === 'pt' ? 'Read in English' : 'Ler em português');
}

// ---------- caixa ----------
const naCaixa = (f) => estado.caixa.some((x) => x.k === chave(f));
function salvarCaixa() {
  guardar('caixa', estado.caixa);
  const c = $('#contaCaixa');
  c.hidden = !estado.caixa.length;
  c.textContent = estado.caixa.length > 99 ? '99+' : estado.caixa.length;
  for (const b of $$('[data-guardar]')) marcarGuardar(b, estado.caixa.some((x) => x.k === b.dataset.guardar));
  if (tocador.atual) marcarGuardar($('#tocadorGuardar'), naCaixa(tocador.atual));
  if (rotaAtual() === 'caixa') renderCaixa();
}
function marcarGuardar(b, sim) {
  b.textContent = sim ? '★' : '☆';
  b.classList.toggle('ativo', sim);
  b.setAttribute('aria-pressed', sim ? 'true' : 'false');
  b.setAttribute('aria-label', T(sim ? 'acao.tirar' : 'acao.guardar'));
}
function paraCaixa(f) {
  return { k: chave(f), artista: f.artista, titulo: f.titulo, versao: f.versao || '', generos: f.generos || [], acesso: f.acesso, url: f.url, plataforma: f.plataforma, formato: f.formato, origem: f.origem, quando: Date.now() };
}
function alternarCaixa(f) {
  const k = chave(f);
  const i = estado.caixa.findIndex((x) => x.k === k);
  if (i >= 0) {
    const [tirada] = estado.caixa.splice(i, 1);
    salvarCaixa();
    aviso(T('acao.tirada'), { rotulo: T('acao.desfazer'), fn: () => { estado.caixa.splice(i, 0, tirada); salvarCaixa(); } });
  } else {
    estado.caixa.unshift(paraCaixa(f));
    salvarCaixa();
    aviso(T('acao.guardada'));
  }
}

// ---------- previas (Deezer) com cache ----------
const cachePrevia = new Map(Object.entries(ler('previas', {})));
const VALIDADE = 3 * 3600e3;
function lembrarPrevia(k, v) {
  cachePrevia.set(k, { ...v, em: Date.now() });
  // guarda so as 300 mais recentes
  const ent = [...cachePrevia.entries()].sort((a, b) => b[1].em - a[1].em).slice(0, 300);
  guardar('previas', Object.fromEntries(ent));
}
const emVoo = new Map();
async function identificar(f) {
  const k = chave(f);
  const c = cachePrevia.get(k);
  if (c && Date.now() - c.em < (c.achou ? VALIDADE : 24 * VALIDADE)) return c;
  if (emVoo.has(k)) return emVoo.get(k);
  // lancamento do Internet Archive: a previa sai do proprio item; o resto vai pela cascata
  const ia = /^https:\/\/archive\.org\/details\/([^/?#]+)/.exec((f.plataforma === 'Internet Archive' ? f.url : f.gratis?.plataforma === 'Internet Archive' ? f.gratis.url : '') || '');
  const p = api(ia ? `/api/dj/faixa?ia=${ia[1]}` : `/api/dj/faixa?a=${encodeURIComponent(f.artista || '')}&t=${encodeURIComponent(f.titulo)}&v=${encodeURIComponent(f.versao || '')}`)
    .then((r) => { lembrarPrevia(k, r); return r; })
    .catch(() => ({ achou: false, falhou: true }))
    .finally(() => emVoo.delete(k));
  emVoo.set(k, p);
  return p;
}
// fila com 3 consultas por vez: nao martela o Deezer e mantem a lista fluida
const fila = [];
let ativos = 0;
function naFila(f, fn) {
  fila.push([f, fn]);
  bombear();
}
function bombear() {
  while (ativos < 3 && fila.length) {
    const [f, fn] = fila.shift();
    ativos++;
    identificar(f).then(fn).finally(() => { ativos--; bombear(); });
  }
}

// ---------- tocador ----------
const audio = new Audio();
audio.preload = 'none';
const tocador = { atual: null, botao: null };
function marcarTocando(sim) {
  const b = $('#tocadorPlay');
  b.textContent = sim ? '❚❚' : '▶';
  b.setAttribute('aria-label', T(sim ? 'tocador.pausar' : 'tocador.tocar'));
  if (tocador.botao) tocador.botao.classList.toggle('ativa', sim);
}
function abrirTocador() {
  $('#tocador').hidden = false;
  document.body.classList.add('tocando');
}
async function tocar(f, botao) {
  if (tocador.atual && chave(tocador.atual) === chave(f) && !$('#tocador').classList.contains('set')) {
    if (audio.paused) audio.play().catch(() => aviso(T('tocador.erro'))); else audio.pause();
    return;
  }
  if (tocador.botao) tocador.botao.classList.remove('ativa');
  tocador.botao = botao || null;
  botao?.classList.add('buscando');
  // quem ja traz previa (Audius, hearthis) toca sem consulta nenhuma
  const direta = f.previa || f.gratis?.previa;
  const r = direta ? { achou: true, previa: direta, capa: f.capa || f.gratis?.capa || null, fonte: f.plataforma, link: f.url } : await identificar(f);
  botao?.classList.remove('buscando');
  if (!r.achou || !r.previa) { aviso(T('tocador.semPrevia', { t: f.titulo })); if (botao) abrirMenu(botao, f, r); return; }
  fecharSet();
  tocador.atual = { ...f, deezer: r };
  $('#tocadorTitulo').textContent = f.titulo + (f.versao ? ` (${f.versao})` : '');
  $('#tocadorArtista').textContent = f.artista;
  const capa = $('#tocadorCapa');
  if (r.capa) { capa.src = r.capa; capa.hidden = false; } else capa.hidden = true;
  marcarGuardar($('#tocadorGuardar'), naCaixa(f));
  abrirTocador();
  audio.src = r.previa;
  audio.play().catch(() => aviso(T('tocador.erro')));
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: f.titulo, artist: f.artista, album: r.album || '', artwork: r.capa ? [{ src: r.capa, sizes: '250x250' }] : [] });
  }
}
function tocarSet(s) {
  audio.pause();
  const t = $('#tocador');
  t.classList.add('set');
  const fr = $('#tocadorSet');
  const key = new URL(s.url).pathname;
  fr.src = `https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&mini=1&light=0&autoplay=1&feed=${encodeURIComponent(key)}`;
  fr.hidden = false;
  abrirTocador();
}
function fecharSet() {
  const fr = $('#tocadorSet');
  if (!fr.hidden) { fr.src = 'about:blank'; fr.hidden = true; }
  $('#tocador').classList.remove('set');
}
audio.addEventListener('play', () => marcarTocando(true));
audio.addEventListener('pause', () => marcarTocando(false));
audio.addEventListener('ended', () => marcarTocando(false));
audio.addEventListener('error', () => { if (audio.src && !audio.src.startsWith('about')) { marcarTocando(false); aviso(T('tocador.erro')); } });
audio.addEventListener('timeupdate', () => {
  const d = audio.duration || 30;
  $('#tocadorProgresso').style.width = (100 * audio.currentTime / d) + '%';
  $('#tocadorBarra').setAttribute('aria-valuenow', Math.round(audio.currentTime));
});
function buscarNaBarra(e) {
  const r = $('#tocadorBarra').getBoundingClientRect();
  const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  if (audio.duration) audio.currentTime = x * audio.duration;
}
$('#tocadorBarra').addEventListener('pointerdown', (e) => { buscarNaBarra(e); e.currentTarget.setPointerCapture(e.pointerId); });
$('#tocadorBarra').addEventListener('pointermove', (e) => { if (e.buttons) buscarNaBarra(e); });
$('#tocadorBarra').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') { audio.currentTime = Math.min(audio.duration || 30, audio.currentTime + 5); e.preventDefault(); }
  if (e.key === 'ArrowLeft') { audio.currentTime = Math.max(0, audio.currentTime - 5); e.preventDefault(); }
});
$('#tocadorPlay').addEventListener('click', () => { if (audio.paused) audio.play().catch(() => aviso(T('tocador.erro'))); else audio.pause(); });
$('#tocadorGuardar').addEventListener('click', () => tocador.atual && alternarCaixa(tocador.atual));
$('#tocadorFechar').addEventListener('click', () => {
  audio.pause(); audio.removeAttribute('src'); fecharSet();
  $('#tocador').hidden = true; document.body.classList.remove('tocando');
  if (tocador.botao) tocador.botao.classList.remove('ativa');
  tocador.atual = null;
});

// ---------- menu "onde achar" ----------
let menuAberto = null;
function fecharMenu() { if (menuAberto) { menuAberto.remove(); menuAberto = null; } }
function abrirMenu(ancora, f, deezer) {
  fecharMenu();
  const m = h('div', { class: 'menu', role: 'menu' });
  const pagina = seguro(f.pagina || (f.url !== f.download ? f.url : null));
  if (pagina) m.append(h('a', { href: pagina, target: '_blank', rel: 'noopener noreferrer', role: 'menuitem' }, T('menu.pagina'), h('small', { texto: f.plataforma || '' })));
  const dz = deezer || cachePrevia.get(chave(f));
  if (dz && dz.achou && seguro(dz.link)) m.append(h('a', { href: dz.link, target: '_blank', rel: 'noopener noreferrer', role: 'menuitem' }, T('menu.deezer'), h('small', { texto: dz.fonte || 'Deezer' })));
  if (f.sets && f.sets.length) {
    m.append(h('hr'), h('small', { style: 'display:block;padding:4px 12px', texto: T('menu.sets') }));
    for (const s of f.sets.slice(0, 4)) {
      const u = seguro(s.url);
      m.append(u ? h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', role: 'menuitem' }, s.dj || s.titulo, h('small', { texto: s.tempo || '' })) : h('span', { style: 'display:block;padding:8px 12px;color:var(--texto-2)', texto: s.dj || s.titulo }));
    }
  }
  if (m.children.length) m.append(h('hr'));
  m.append(h('small', { style: 'display:block;padding:4px 12px', texto: T('menu.lojas') }));
  for (const [nome, url] of linksDeBusca(f)) m.append(h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', role: 'menuitem' }, nome, h('small', { texto: '↗' })));
  document.body.append(m);
  const r = ancora.getBoundingClientRect();
  const mw = m.offsetWidth, mh = m.offsetHeight;
  let x = Math.min(window.innerWidth - mw - 8, Math.max(8, r.right - mw));
  let y = r.bottom + 6;
  if (y + mh > window.innerHeight - 8) y = Math.max(8, r.top - mh - 6);
  m.style.left = x + 'px'; m.style.top = y + 'px';
  menuAberto = m;
  m.querySelector('a,button')?.focus();
  m.addEventListener('keydown', (e) => { if (e.key === 'Escape') { fecharMenu(); ancora.focus(); } });
}
document.addEventListener('pointerdown', (e) => { if (menuAberto && !menuAberto.contains(e.target)) fecharMenu(); }, true);
window.addEventListener('scroll', fecharMenu, { passive: true });
window.addEventListener('resize', fecharMenu);

// ---------- linha de faixa (usada em todas as listas) ----------
const SELO_ACESSO = { direto: 'gratis', nyp: 'nyp', gate: 'gate', pagina: 'gratis', link: '' };
function linhaFaixa(f, { pos, extra } = {}) {
  const k = chave(f);
  const capa = h('button', { type: 'button', class: 'capa', 'aria-label': `${T('acao.tocar')}: ${f.artista} - ${f.titulo}` },
    h('span', { class: 'letra', 'aria-hidden': 'true', texto: (f.artista || f.titulo || '?').trim().charAt(0).toUpperCase() }),
    h('span', { class: 'tocar', 'aria-hidden': 'true', texto: '▶' }));
  capa.addEventListener('click', () => tocar(f, capa));
  // passar o mouse ou focar ja busca a previa: o clique toca na hora
  const adiantar = () => { if (!f.previa && !f.gratis?.previa && !f.desconhecida) identificar(f); };
  capa.addEventListener('pointerenter', adiantar, { once: true });
  capa.addEventListener('focus', adiantar, { once: true });
  const cache = cachePrevia.get(k);
  if (f.capa) mostrarCapa(capa, f.capa);
  else if (cache && cache.achou && cache.capa) mostrarCapa(capa, cache.capa);

  const selos = h('div', { class: 'selos' });
  if (f.desconhecida) selos.append(h('span', { class: 'selo', texto: T('id') }));
  if (f.ouvida) selos.append(h('span', { class: 'selo gratis', title: f.nota ? 'score ' + f.nota : '', texto: T('ouvir.ouvida') }));
  const dl = f.acesso ? f : f.gratis;
  if (dl && dl.acesso) selos.append(h('span', { class: 'selo ' + (SELO_ACESSO[dl.acesso] || ''), title: T('acessoLongo.' + dl.acesso), texto: T('acesso.' + dl.acesso) }));
  if (dl && dl.formato && /WAV|FLAC|AIFF/.test(dl.formato)) selos.append(h('span', { class: 'selo forte', texto: dl.formato }));
  if (dl && dl.licenca) selos.append(h('span', { class: 'selo opcional', texto: dl.licenca }));
  for (const g of (f.generos || []).slice(0, 1)) selos.append(h('span', { class: 'selo opcional', texto: nomeGenero(g) }));
  if (f.duracao) selos.append(h('span', { class: 'selo', texto: duracao(f.duracao) }));
  if (extra) selos.append(...[].concat(extra));

  const acoes = h('div', { class: 'acoes' });
  const urlDl = dl && seguro(dl.url);
  if (urlDl) acoes.append(h('a', { class: 'baixar', href: urlDl, target: '_blank', rel: 'noopener noreferrer', title: T('acessoLongo.' + dl.acesso), 'aria-label': `${T('acao.baixar')}: ${f.titulo} (${T('acessoLongo.' + dl.acesso)})` }, h('span', { 'aria-hidden': 'true', texto: '↓' }), h('span', { class: 'rot', texto: T('acao.baixar') })));
  const g = h('button', { type: 'button', class: 'redondo leve', 'data-guardar': k });
  marcarGuardar(g, naCaixa(f));
  g.addEventListener('click', () => alternarCaixa(f.gratis ? { ...f.gratis, ...f, acesso: f.gratis.acesso, url: f.gratis.url, plataforma: f.gratis.plataforma } : f));
  const menu = h('button', { type: 'button', class: 'redondo leve', 'aria-label': T('acao.onde'), 'aria-haspopup': 'menu', texto: '⋯' });
  menu.addEventListener('click', () => abrirMenu(menu, f.gratis ? { ...f, pagina: f.gratis.pagina || f.gratis.url, plataforma: f.gratis.plataforma } : f));
  acoes.append(g, menu);

  const li = h('li', { class: 'faixa' },
    h('span', { class: 'pos' }, pos != null ? String(pos) : '', f.tempo ? h('small', { texto: f.tempo }) : null),
    capa,
    h('div', { class: 'info' },
      h('div', { class: 't' }, f.titulo || T('id'), f.versao ? h('span', { class: 'v', texto: ` (${f.versao})` }) : null),
      h('div', { class: 'a', texto: f.artista || '' }),
      selos),
    acoes);
  li._faixa = f;
  li._capa = capa;
  return li;
}
function mostrarCapa(botao, url) {
  const u = seguro(url);
  if (!u || botao.querySelector('img')) return;
  const img = h('img', { src: u, alt: '', loading: 'lazy', decoding: 'async', width: 44, height: 44 });
  img.addEventListener('error', () => img.remove());
  botao.querySelector('.letra')?.remove();
  botao.prepend(img);
}
// capas aparecem conforme a linha entra na tela
const observador = 'IntersectionObserver' in window ? new IntersectionObserver((ents) => {
  for (const e of ents) {
    if (!e.isIntersecting) continue;
    observador.unobserve(e.target);
    const li = e.target;
    if (li._faixa && li._faixa.previa && li._faixa.capa) { li._aoIdentificar?.({ achou: true }); continue; }
    if (li._faixa && !li._faixa.desconhecida) naFila(li._faixa, (r) => { if (r.achou && r.capa) mostrarCapa(li._capa, r.capa); if (li._aoIdentificar) li._aoIdentificar(r); });
  }
}, { rootMargin: '200px' }) : null;
const observar = (li) => observador && observador.observe(li);

function esqueletoLista(el, n = 6) {
  el.replaceChildren(...Array.from({ length: n }, () => h('li', { class: 'faixa-esq', 'aria-hidden': 'true' }, h('i', { class: 'esqueleto' }), h('b', { class: 'esqueleto' }))));
}
function caixaErro(msg, tentar) {
  return h('div', { class: 'erro', role: 'alert' }, h('span', { texto: msg }), h('button', { type: 'button', class: 'btn', texto: T('erro.tentar'), onclick: tentar }));
}

// ---------- dados publicos ----------
function carregarDados() {
  if (estado.dados) return Promise.resolve(estado.dados);
  if (estado.carregandoDados) return estado.carregandoDados;
  estado.carregandoDados = fetch('/dj/dados/radar.json').then((r) => { if (!r.ok) throw new Error('radar'); return r.json(); })
    .then((d) => {
      d.downloads = d.downloads.map((x) => ({ ...x, origem: 'gratis' }));
      estado.dados = d;
      juntarAchados([]);
      preencherGeneros();
      return d;
    })
    .catch((e) => { estado.carregandoDados = null; throw e; });
  return estado.carregandoDados;
}

// ---------- varredura sob demanda ----------
/** junta o que a pessoa varreu ao catalogo publicado; os achados ficam neste aparelho */
function juntarAchados(novos) {
  // achados guardados antes do qualificador: so fica faixa eletronica de pista
  if (estado.achados.length && !estado.achadosQualificados) { estado.achados = estado.achados.filter((f) => qualificar(f).ok); estado.achadosQualificados = true; }
  if (novos.length) {
    const ks = new Set(estado.achados.map(chave));
    for (const f of novos) if (!ks.has(chave(f))) { estado.achados.unshift({ ...f, origem: 'achado', achadoEm: Date.now() }); ks.add(chave(f)); }
    estado.achados = estado.achados.slice(0, 600);
    guardar('achados', estado.achados);
  }
  if (!estado.dados) return;
  const base = estado.dados.downloads.filter((x) => x.origem !== 'achado');
  const ks = new Set(base.map(chave));
  estado.dados.downloads = [...estado.achados.filter((x) => !ks.has(chave(x))), ...base];
  estado.indice = indexar(estado.dados.downloads);
}
async function varrer(q, genero) {
  const u = q ? 'q=' + encodeURIComponent(q) : 'genero=' + encodeURIComponent(genero);
  return api('/api/dj/varrer?' + u);
}
async function varrerGratis(qForcado) {
  const q = (qForcado ?? estado.filtros.q).trim();
  const genero = estado.filtros.genero || (!q ? estado.genero : '');
  const rot = q || nomeGenero(genero);
  const caixa = $('#varredura'), btn = $('#btnVarrer');
  if (!q && !genero) { aviso(T('varrer.semBusca')); return; }
  caixa.hidden = false;
  caixa.replaceChildren(h('h2', { texto: T('varrer.titulo') }), h('p', { class: 'nota', texto: T('varrer.de', { q: rot }) }), h('div', { class: 'faixa-esq' }, h('i', { class: 'esqueleto' }), h('b', { class: 'esqueleto' })));
  btn.disabled = true; btn.textContent = T('varrer.rodando');
  try {
    await carregarDados();
    const r = await varrer(q, genero);
    const antes = new Set(estado.dados.downloads.map(chave));
    const novos = r.achados.filter((f) => !antes.has(chave(f)));
    juntarAchados(r.achados);
    if (!r.achados.length) { caixa.replaceChildren(h('h2', { texto: T('varrer.titulo') }), h('p', { class: 'nota', texto: T('varrer.nada', { q: rot }) })); return; }
    const lista = h('ol', { class: 'lista sem-pos' }, ...r.achados.slice(0, 12).map((f) => {
      const li = linhaFaixa({ ...f, origem: 'achado' }, { extra: novos.includes(f) ? h('span', { class: 'selo novo', texto: T('varrer.novo') }) : null });
      observar(li); return li;
    }));
    caixa.replaceChildren(h('h2', { texto: T('varrer.titulo') }), h('p', { class: 'nota', texto: T('varrer.achou', { n: r.achados.length, q: rot, f: r.fontes.join(', ') }) }), lista);
    renderGratis();
  } catch {
    caixa.replaceChildren(caixaErro(navigator.onLine === false ? T('erro.offline') : T('varrer.fora'), () => varrerGratis(qForcado)));
  } finally { btn.disabled = false; btn.textContent = T('varrer.botao'); }
}

// ---------- RADAR ----------
function renderGeneros() {
  const el = $('#generos');
  el.replaceChildren(...GENEROS.map(([slug, nome]) => {
    const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(slug === estado.genero), texto: nome });
    b.addEventListener('click', () => {
      estado.genero = slug; guardar('genero', slug);
      for (const c of $$('.chip', el)) c.setAttribute('aria-pressed', String(c === b));
      b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      renderSets(); renderEmAlta(); renderParaVoce();
    });
    return b;
  }));
}
let pedidoSets = 0;
async function renderSets() {
  const el = $('#sets');
  const meu = ++pedidoSets;
  el.replaceChildren(...Array.from({ length: 4 }, () => h('div', { class: 'cartao esqueleto', 'aria-hidden': 'true' })));
  try {
    const r = await api(`/api/dj/sets?genero=${estado.genero}&ordem=${estado.ordemSets}&limite=16`);
    if (meu !== pedidoSets) return;
    if (!r.sets.length) { el.replaceChildren(h('p', { class: 'nota', texto: T('radar.semSets') })); return; }
    el.replaceChildren(...r.sets.slice(0, 12).map(cartaoSet));
  } catch {
    if (meu !== pedidoSets) return;
    el.replaceChildren(caixaErro(navigator.onLine === false ? T('erro.offline') : T('erro.sets'), renderSets));
  }
}
function cartaoSet(s) {
  const img = seguro(s.imagem);
  const meta = [s.faixas ? T('set.faixas', { n: s.faixas }) : '', s.plataforma || '', duracao(s.duracao), s.plays ? T('set.plays', { n: numero(s.plays) }) : '', s.data].filter(Boolean).join(' · ');
  return h('article', { class: 'cartao' },
    h('div', { class: 'cartao-topo' },
      img ? h('img', { src: img, alt: '', loading: 'lazy', width: 56, height: 56 }) : h('div', { class: 'capa-vazia' }),
      h('div', { style: 'min-width:0' }, h('h3', { texto: s.titulo }), h('div', { class: 'dj', texto: s.dj }))),
    h('div', { class: 'meta', texto: meta }),
    h('div', { class: 'cartao-acoes' },
      h('button', { type: 'button', class: 'btn primario', texto: T('set.escanear'), onclick: () => irEscanear(s.url) }),
      s.plataforma === 'YouTube'
        ? h('a', { class: 'btn', href: seguro(s.url), target: '_blank', rel: 'noopener noreferrer', texto: T('set.ouvir') + ' ↗' })
        : h('button', { type: 'button', class: 'btn', texto: T('set.ouvir'), onclick: () => tocarSet(s) })));
}
async function renderParaVoce() {
  const el = $('#paraVoce');
  el.classList.add('sem-pos');
  if (!estado.dados) esqueletoLista(el, 5);
  try { await carregarDados(); } catch { el.replaceChildren(caixaErro(T('erro.radar'), renderParaVoce)); return; }
  const usarCaixa = estado.caixa.length >= 3;
  const p = usarCaixa ? perfil(estado.caixa) : perfil([{ generos: [estado.genero], artista: '' }]);
  $('#porque').textContent = usarCaixa ? T('radar.porqueCaixa', { n: estado.caixa.length }) : T('radar.porqueGenero', { g: nomeGenero(estado.genero) });
  const ja = new Set(estado.caixa.map((x) => x.k));
  // variedade: no maximo 2 faixas do mesmo artista
  const porArtista = new Map();
  const lista = estado.dados.downloads.filter((f) => !ja.has(chave(f)))
    .map((f) => [afinidade(f, p), f]).sort((a, b) => b[0] - a[0])
    .filter(([, f]) => { const a = normalizar(f.artista); const n = porArtista.get(a) || 0; porArtista.set(a, n + 1); return n < 2; })
    .slice(0, 8).map((x) => x[1]);
  el.replaceChildren(...lista.map((f) => { const li = linhaFaixa(f); observar(li); return li; }));
}
function setsConhecidos() {
  const publicos = (estado.dados?.sets || []);
  const ids = new Set(publicos.map((s) => s.url || s.id));
  return [...publicos, ...estado.scans.filter((s) => !ids.has(s.url || s.id))];
}
async function renderMaisTocadas() {
  const el = $('#maisTocadas');
  try { await carregarDados(); } catch { el.replaceChildren(); return; }
  const r = radar(setsConhecidos());
  const repetidas = r.filter((x) => x.sets.length > 1);
  const lista = (repetidas.length >= 3 ? repetidas : r).slice(0, 10);
  if (!lista.length) { el.replaceChildren(h('p', { class: 'nota', texto: T('radar.semTocadas') })); return; }
  el.replaceChildren(...lista.map((x, i) => {
    const m = procurar(estado.indice, x);
    const f = { artista: x.artista, titulo: x.titulo, versao: x.versao, sets: x.sets, gratis: m ? m.faixa : null };
    const quente = h('span', { class: 'selo' + (x.sets.length > 1 ? ' quente' : ''), texto: x.sets.length > 1 ? T('radar.emSets', { n: x.sets.length }) : T('radar.umSet') });
    const li = linhaFaixa(f, { pos: i + 1, extra: quente });
    observar(li);
    return li;
  }));
}
for (const b of $$('[data-ordem]')) b.addEventListener('click', () => {
  estado.ordemSets = b.dataset.ordem;
  for (const x of $$('[data-ordem]')) x.setAttribute('aria-pressed', String(x === b));
  renderSets();
});
let pedidoAlta = 0;
async function renderEmAlta() {
  const el = $('#emAlta'), nota = $('#altaNota');
  const meu = ++pedidoAlta;
  esqueletoLista(el, 6); nota.textContent = '';
  try {
    const r = await api(`/api/dj/tendencias?genero=${estado.genero}${estado.altaGratis ? '&gratis=1' : ''}`);
    if (meu !== pedidoAlta) return;
    // o que e gratis entra no catalogo de downloads deste aparelho
    const gratis = r.faixas.filter((f) => f.acesso);
    if (gratis.length) { await carregarDados().catch(() => null); juntarAchados(gratis); }
    if (!r.faixas.length) { el.replaceChildren(h('p', { class: 'nota', texto: T('radar.semAlta') })); return; }
    nota.textContent = T('radar.altaNota', { f: r.fontes.join(' e '), n: r.recusadas });
    el.replaceChildren(...r.faixas.slice(0, 12).map((f) => { const li = linhaFaixa(f); observar(li); return li; }));
  } catch {
    if (meu !== pedidoAlta) return;
    el.replaceChildren(caixaErro(navigator.onLine === false ? T('erro.offline') : T('varrer.fora'), renderEmAlta));
  }
}
for (const b of $$('[data-alta]')) b.addEventListener('click', () => {
  estado.altaGratis = b.dataset.alta === 'gratis';
  for (const x of $$('[data-alta]')) x.setAttribute('aria-pressed', String(x === b));
  renderEmAlta();
});
let radarPronto = false;
function mostrarRadar() {
  if (!radarPronto) { radarPronto = true; renderGeneros(); renderSets(); renderEmAlta(); }
  renderParaVoce(); renderMaisTocadas();
}

// ---------- SCANNER ----------
function irEscanear(url) {
  $('#entradaScan').value = url;
  location.hash = '#scanner';
  escanear();
}
const ehLink = (s) => /^\s*https?:\/\/\S+\s*$/i.test(s);
let pedidoScan = 0;
async function escanear() {
  const entrada = $('#entradaScan').value.trim();
  const saida = $('#resultadoScan');
  if (!entrada) { aviso(T('scan.vazio')); $('#entradaScan').focus(); return; }
  const meu = ++pedidoScan;
  if (ouvindo) { clearTimeout(ouvindo.t); ouvindo = null; } // scan novo: para de acompanhar o anterior
  const btn = $('#btnScan');
  btn.disabled = true; btn.textContent = T('scan.lendo');
  try {
    let r;
    if (ehLink(entrada)) {
      saida.replaceChildren(h('div', { class: 'resumo' }, h('div', { class: 'esqueleto', style: 'width:72px;height:72px' }), h('div', { class: 'esqueleto', style: 'height:18px;width:60%' })));
      try { r = await api('/api/dj/scan?url=' + encodeURIComponent(entrada)); }
      catch (e) {
        if (meu !== pedidoScan) return;
        const msg = e.message === 'plataforma' ? T('scan.erroPlataforma') : e.message === 'link-invalido' ? T('scan.erroLink') : e.message === 'nao-achou' ? T('scan.naoAchou') : navigator.onLine === false ? T('erro.offline') : T('scan.fora');
        saida.replaceChildren(caixaErro(msg, escanear));
        return;
      }
    } else {
      // texto colado; se o ultimo scan pediu para colar, a lista fica ligada aquele set
      const base = estado.ultimoScan && estado.ultimoScan.colar ? estado.ultimoScan.set : { titulo: T('scan.colado'), plataforma: '' };
      r = { set: base, faixas: lerTracklist(entrada, ''), fonte: 'texto' };
      if (!r.faixas.length) { saida.replaceChildren(caixaErro(T('scan.nada'), () => $('#entradaScan').focus())); return; }
    }
    if (meu !== pedidoScan) return;
    estado.ultimoScan = r;
    mostrarScan(r);
    if (r.faixas.length) lembrarScan(r);
  } finally {
    if (meu === pedidoScan) { btn.disabled = false; btn.textContent = T('scan.botao'); }
  }
}
function lembrarScan(r) {
  const id = r.set.url || 'texto:' + r.faixas.slice(0, 3).map((f) => chave(f)).join(',');
  const s = { id, url: r.set.url || null, dj: r.set.dj || '', titulo: r.set.titulo || '', imagem: r.set.imagem || null, plataforma: r.set.plataforma || '', fonte: r.fonte, quando: Date.now(),
    faixas: r.faixas.map((f) => ({ posicao: f.posicao, tempo: f.tempo, artista: f.artista, titulo: f.titulo, versao: f.versao, desconhecida: f.desconhecida, ouvida: f.ouvida })) };
  estado.scans = [s, ...estado.scans.filter((x) => x.id !== id)].slice(0, 30);
  guardar('scans', estado.scans);
  renderRecentes();
}
function renderRecentes() {
  const el = $('#scansRecentes');
  el.hidden = !estado.scans.length;
  el.replaceChildren(h('span', { class: 'nota', style: 'margin:0;align-self:center', texto: T('scan.recentes') }), ...estado.scans.slice(0, 6).map((s) => {
    const b = h('button', { type: 'button', class: 'chip', title: s.titulo, texto: (s.dj ? s.dj + ': ' : '') + (s.titulo || '').slice(0, 34) });
    b.addEventListener('click', () => { estado.ultimoScan = { set: s, faixas: s.faixas, fonte: s.fonte }; $('#entradaScan').value = s.url || ''; mostrarScan(estado.ultimoScan); });
    return b;
  }));
}
async function mostrarScan(r) {
  const saida = $('#resultadoScan');
  await carregarDados().catch(() => null);
  const s = r.set || {};
  const img = seguro(s.imagem);
  const meta = [s.dj, s.plataforma, duracao(s.duracao), r.fonte && (r.fonte !== 'texto' || s.url) ? T('scan.fonte.' + r.fonte) : ''].filter(Boolean).join(' · ');
  const urlSet = seguro(s.url);
  const resumo = h('div', { class: 'resumo' },
    img ? h('img', { src: img, alt: '', width: 72, height: 72 }) : null,
    h('div', { style: 'min-width:0' }, h('h2', { texto: s.titulo || T('scan.colado') }), h('div', { class: 'meta', texto: meta }),
      urlSet ? h('a', { class: 'btn-texto', style: 'padding-left:0', href: urlSet, target: '_blank', rel: 'noopener noreferrer', texto: T('scan.abrirSet') + ' ↗' }) : null));
  const partes = [resumo];
  const vid = r.fonte !== 'audio' && urlSet ? idYoutube(urlSet) : null;
  if (vid && estado.ouvir === null) await fetch('/api/dj/ouvir').then((x) => x.json()).then((d) => { estado.ouvir = !!d.ativo; }).catch(() => { estado.ouvir = false; });
  if (vid && estado.ouvir) {
    const painel = h('div', { class: 'ouvir', 'aria-live': 'polite' });
    partes.push(painel);
    ouvirSet(vid, urlSet, painel, r);
    if (!r.faixas.length) { painel.append(h('p', { class: 'nota', texto: T('ouvir.ou') })); saida.replaceChildren(...partes); return; }
  }
  if (!r.faixas.length) {
    if (r.colar) {
      partes.push(h('div', { class: 'colar' }, h('p', {}, h('strong', { texto: T('scan.colarTitulo') })), h('p', { texto: T('scan.colarYoutube') }),
        h('ol', {}, h('li', { texto: T('scan.colar1') }), h('li', { texto: T('scan.colar2') }), h('li', { texto: T('scan.colar3') }))));
      saida.replaceChildren(...partes);
      const t = $('#entradaScan'); t.value = ''; t.rows = 6; t.focus();
      return;
    }
    partes.push(h('div', { class: 'colar' }, h('p', { texto: T('scan.semFaixasMixcloud') })));
    saida.replaceChildren(...partes);
    return;
  }
  // cruza com o catalogo gratuito
  const faixas = r.faixas.map((f) => { const m = !f.desconhecida && estado.indice ? procurar(estado.indice, f) : null; return { ...f, gratis: m ? m.faixa : null, generos: m ? m.faixa.generos : [] }; });
  const nGratis = faixas.filter((f) => f.gratis).length;
  const nIds = faixas.filter((f) => f.desconhecida).length;
  const cont = { previa: h('strong', { texto: '0' }), gratis: h('strong', { texto: String(nGratis) }) };
  const numeros = h('div', { class: 'numeros' },
    h('div', { class: 'numero' }, h('strong', { texto: String(faixas.length) }), h('span', { texto: T('scan.faixas') })),
    h('div', { class: 'numero' }, cont.gratis, h('span', { texto: T('scan.gratis') })),
    h('div', { class: 'numero' }, cont.previa, h('span', { texto: T('scan.identificadas') })),
    nIds ? h('div', { class: 'numero' }, h('strong', { texto: String(nIds) }), h('span', { texto: T('scan.ids') })) : null);
  const barra = h('div', { class: 'barra' },
    h('button', { type: 'button', class: 'btn', texto: '☆ ' + T('scan.guardarTodas'), onclick: () => {
      let n = 0;
      for (const f of faixas) if (!f.desconhecida && !naCaixa(f)) { estado.caixa.push(paraCaixa(f.gratis ? { ...f, acesso: f.gratis.acesso, url: f.gratis.url, plataforma: f.gratis.plataforma, formato: f.gratis.formato } : f)); n++; }
      salvarCaixa(); aviso(T('acao.guardadas', { n }));
    } }),
    nGratis < faixas.filter((f) => !f.desconhecida).length ? h('button', { type: 'button', class: 'btn primario', texto: '↓ ' + T('scan.varrer'), onclick: (e) => varrerScan(e.currentTarget, faixas, lista, cont) }) : null,
    h('button', { type: 'button', class: 'btn', texto: T('scan.copiar'), onclick: () => copiar(faixas.map((f, i) => `${f.tempo ? f.tempo + ' ' : ''}${i + 1}. ${f.artista ? f.artista + ' - ' : ''}${f.titulo}${f.versao ? ` (${f.versao})` : ''}`).join('\n')) }));
  const lista = h('ol', { class: 'lista' });
  let comPrevia = 0;
  const contadas = new Set();
  for (const f of faixas) {
    const li = linhaFaixa(f, { pos: f.posicao });
    li._aoIdentificar = (x) => { if (x.achou && x.previa !== null && !contadas.has(f)) { contadas.add(f); cont.previa.textContent = String(++comPrevia); } };
    lista.append(li);
    observar(li);
  }
  saida.replaceChildren(...partes, numeros, barra, lista);
  if (estado.caixa.length) renderMaisTocadasDepois();
  // cruza sozinho com os downloads gratis da internet (o botao fica para repetir)
  const btnVarrer = barra.querySelector('.btn.primario');
  if (btnVarrer) varrerScan(btnVarrer, faixas, lista, cont);
}
/** varre download gratis faixa a faixa (2 por vez) e atualiza as linhas que acharem */
async function varrerScan(btn, faixas, lista, cont) {
  const alvo = faixas.map((f, i) => [f, i]).filter(([f]) => !f.gratis && !f.desconhecida && f.artista).slice(0, 150);
  if (!alvo.length) return;
  btn.disabled = true;
  let feitas = 0, achou = 0;
  const um = async ([f, i]) => {
    try {
      const r = await varrer(`${f.artista} ${f.titulo}`);
      juntarAchados(r.achados);
      const m = procurar(indexar(r.achados), f, 0.8);
      if (m) {
        f.gratis = m.faixa; f.generos = m.faixa.generos || [];
        achou++; cont.gratis.textContent = String(faixas.filter((x) => x.gratis).length);
        const velho = lista.children[i];
        const novo = linhaFaixa(f, { pos: f.posicao, extra: h('span', { class: 'selo novo', texto: T('varrer.novo') }) });
        observar(novo);
        novo._aoIdentificar = velho?._aoIdentificar; // a linha nova continua contando a previa
        if (velho) velho.replaceWith(novo);
      }
    } catch { /* fonte fora: segue */ }
    btn.textContent = T('scan.varrendo', { i: ++feitas, n: alvo.length });
  };
  const fila = alvo.slice();
  await Promise.all([0, 1, 2].map(async () => { while (fila.length) await um(fila.shift()); }));
  btn.textContent = '↓ ' + T('scan.varrer');
  btn.disabled = false;
  aviso(achou ? T('scan.varrido', { n: achou }) : T('scan.nadaNovo'));
}
// ---------- ouvir o audio (impressao digital, via /api/dj/ouvir) ----------
let ouvindo = null;
async function ouvirSet(vid, url, painel, scanBase) {
  if (ouvindo) clearTimeout(ouvindo.t);
  const meu = ouvindo = { vid };
  const inicio = Date.now();
  const cabeca = h('div', { class: 'ouvir-cabeca' }, h('span', { class: 'onda', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')), h('strong', { texto: T('ouvir.titulo') }));
  const tempoEl = h('span', { class: 'nota' });
  painel.replaceChildren(cabeca, h('p', { class: 'nota', texto: T('ouvir.sub') }), tempoEl);
  const falhou = (msg) => {
    painel.classList.add('falhou');
    painel.replaceChildren(h('p', { texto: msg }), h('button', { type: 'button', class: 'btn', texto: T('ouvir.tentar'), onclick: () => { delete estado.ouvidos[vid]; guardar('ouvidos', estado.ouvidos); painel.classList.remove('falhou'); ouvirSet(vid, url, painel, scanBase); } }));
  };
  let id = estado.ouvidos[vid];
  if (!id) {
    try {
      const r = await fetch('/api/dj/ouvir?url=' + encodeURIComponent(url), { method: 'POST' });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return falhou(d.erro === 'limite' ? T('ouvir.limite') : d.erro === 'so-youtube' ? T('ouvir.erro') : T('ouvir.fora'));
      id = d.id; estado.ouvidos[vid] = id; guardar('ouvidos', estado.ouvidos);
    } catch { return falhou(T('ouvir.fora')); }
  }
  const passo = async () => {
    if (ouvindo !== meu) return;
    const s = Math.round((Date.now() - inicio) / 1000);
    tempoEl.textContent = T('ouvir.passou', { t: s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0') + ' s' });
    let d;
    try { d = await api('/api/dj/ouvir?id=' + encodeURIComponent(id)); } catch { meu.t = setTimeout(passo, 15000); return; }
    if (ouvindo !== meu) return;
    if (d.estado === 'ouvindo') { meu.t = setTimeout(passo, 8000); return; }
    if (d.estado === 'erro') return falhou(T('ouvir.erro'));
    if (d.estado === 'nada') { painel.replaceChildren(h('p', { texto: T('ouvir.nada') })); return; }
    // pronto: a tracklist ouvida vira o resultado do scan
    ouvindo = null;
    const r = { set: { ...scanBase.set, duracao: scanBase.set.duracao || d.duracao }, faixas: d.faixas, fonte: 'audio' };
    estado.ultimoScan = r;
    lembrarScan(r);
    await mostrarScan(r);
    aviso(T('ouvir.pronto', { n: d.faixas.length }));
  };
  passo();
}

let agendado = null;
function renderMaisTocadasDepois() { clearTimeout(agendado); agendado = setTimeout(() => { radarPronto && renderMaisTocadas(); }, 400); }
$('#formScan').addEventListener('submit', (e) => { e.preventDefault(); escanear(); });
$('#entradaScan').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey || ehLink(e.target.value))) { e.preventDefault(); escanear(); }
});
$('#entradaScan').addEventListener('input', (e) => {
  const t = e.target;
  t.rows = Math.min(14, Math.max(2, t.value.split('\n').length));
});
$('#entradaScan').addEventListener('paste', () => setTimeout(() => { if (ehLink($('#entradaScan').value)) escanear(); }, 0));
$('#btnColarExemplo').addEventListener('click', async () => {
  await carregarDados().catch(() => null);
  const s = (estado.dados?.sets || []).find((x) => x.faixas.length >= 8);
  if (s) {
    estado.ultimoScan = { set: { titulo: s.titulo, dj: s.dj, url: s.url, plataforma: s.plataforma }, faixas: s.faixas, fonte: 'texto', colar: true };
    $('#entradaScan').value = s.faixas.map((f) => `${f.tempo ? f.tempo + ' ' : ''}${f.artista ? f.artista + ' - ' : ''}${f.titulo}${f.versao ? ` (${f.versao})` : ''}`).join('\n');
    $('#entradaScan').rows = 8;
    escanear();
  }
});

// ---------- GRATIS ----------
const POR_PAGINA = 40;
function preencherGeneros() {
  const sel = $('#filtroGenero');
  if (sel.options.length > 1) return;
  const conta = new Map();
  for (const d of estado.dados.downloads) for (const g of d.generos || []) conta.set(g, (conta.get(g) || 0) + 1);
  const gs = [...conta.entries()].filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]);
  for (const [g, n] of gs) sel.append(h('option', { value: g, texto: `${nomeGenero(g)} (${n})` }));
  sel.value = estado.filtros.genero;
}
function filtrar() {
  const f = estado.filtros;
  let l = estado.dados.downloads;
  if (f.acesso) l = l.filter((x) => x.acesso === f.acesso || (f.acesso === 'direto' && x.acesso === 'pagina'));
  if (f.genero) l = l.filter((x) => (x.generos || []).includes(f.genero));
  if (f.semPerda) l = l.filter((x) => /WAV|FLAC|AIFF/.test(x.formato || ''));
  if (f.q) return buscar(l, f.q);
  if (f.ordem === 'novos') return [...l].sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  if (f.ordem === 'az') return [...l].sort((a, b) => a.artista.localeCompare(b.artista, undefined, { sensitivity: 'base' }));
  const p = estado.caixa.length >= 3 ? perfil(estado.caixa) : perfil([{ generos: [f.genero || estado.genero], artista: '' }]);
  return l.map((x) => [afinidade(x, p), x]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}
async function renderGratis(manter) {
  const el = $('#listaGratis');
  el.classList.add('sem-pos');
  if (!estado.dados) { esqueletoLista(el, 8); $('#contaGratis').textContent = ''; }
  try { await carregarDados(); } catch { el.replaceChildren(caixaErro(T('erro.radar'), () => renderGratis())); return; }
  if (!manter) estado.pagina = 1;
  const l = filtrar();
  $('#contaGratis').textContent = l.length === 1 ? T('gratis.contaUm') : T('gratis.conta', { n: numero(l.length) });
  const visiveis = l.slice(0, estado.pagina * POR_PAGINA);
  if (!l.length) {
    el.replaceChildren(h('li', { class: 'vazio' }, h('p', { texto: T('gratis.nenhum') }),
      estado.filtros.q ? h('button', { type: 'button', class: 'btn primario', texto: T('varrer.porBusca', { q: estado.filtros.q }), onclick: () => varrerGratis() }) : null,
      h('button', { type: 'button', class: 'btn', texto: T('gratis.limpar'), onclick: limparFiltros })));
  } else if (manter) {
    el.append(...visiveis.slice(el.children.length).map((f) => { const li = linhaFaixa(f); observar(li); return li; }));
  } else {
    el.replaceChildren(...visiveis.map((f) => { const li = linhaFaixa(f); observar(li); return li; }));
  }
  $('#btnMais').hidden = visiveis.length >= l.length;
  guardarFiltrosNaUrl();
}
function limparFiltros() {
  estado.filtros = { q: '', acesso: '', genero: '', ordem: 'relevancia', semPerda: false };
  $('#buscaGratis').value = ''; $('#filtroGenero').value = ''; $('#filtroOrdem').value = 'relevancia'; $('#soSemPerda').checked = false;
  for (const b of $$('[data-acesso]')) b.setAttribute('aria-pressed', String(b.dataset.acesso === ''));
  renderGratis();
}
function guardarFiltrosNaUrl() {
  if (rotaAtual() !== 'gratis') return;
  const f = estado.filtros, p = new URLSearchParams();
  if (f.q) p.set('q', f.q); if (f.acesso) p.set('acesso', f.acesso); if (f.genero) p.set('genero', f.genero);
  if (f.ordem !== 'relevancia') p.set('ordem', f.ordem); if (f.semPerda) p.set('wav', '1');
  const novo = '#gratis' + (p.toString() ? '?' + p : '');
  if (location.hash !== novo) history.replaceState(null, '', novo);
}
function lerFiltrosDaUrl() {
  const p = new URLSearchParams(location.hash.split('?')[1] || '');
  const f = estado.filtros;
  f.q = p.get('q') || ''; f.acesso = p.get('acesso') || ''; f.genero = p.get('genero') || ''; f.ordem = p.get('ordem') || 'relevancia'; f.semPerda = p.get('wav') === '1';
  $('#buscaGratis').value = f.q; $('#filtroGenero').value = f.genero; $('#filtroOrdem').value = f.ordem; $('#soSemPerda').checked = f.semPerda;
  for (const b of $$('[data-acesso]')) b.setAttribute('aria-pressed', String(b.dataset.acesso === f.acesso));
}
let atraso = null;
$('#buscaGratis').addEventListener('input', (e) => { clearTimeout(atraso); atraso = setTimeout(() => { estado.filtros.q = e.target.value.trim(); renderGratis(); }, 140); });
for (const b of $$('[data-acesso]')) b.addEventListener('click', () => {
  estado.filtros.acesso = b.dataset.acesso;
  for (const x of $$('[data-acesso]')) x.setAttribute('aria-pressed', String(x === b));
  renderGratis();
});
$('#filtroGenero').addEventListener('change', (e) => { estado.filtros.genero = e.target.value; renderGratis(); });
$('#filtroOrdem').addEventListener('change', (e) => { estado.filtros.ordem = e.target.value; renderGratis(); });
$('#soSemPerda').addEventListener('change', (e) => { estado.filtros.semPerda = e.target.checked; renderGratis(); });
$('#btnMais').addEventListener('click', () => { estado.pagina++; renderGratis(true); });
$('#btnVarrer').addEventListener('click', () => varrerGratis());
// rolagem infinita suave: carrega a proxima pagina antes de chegar ao fim
if ('IntersectionObserver' in window) new IntersectionObserver((e) => { if (e[0].isIntersecting && !$('#btnMais').hidden && rotaAtual() === 'gratis') { estado.pagina++; renderGratis(true); } }, { rootMargin: '600px' }).observe($('#btnMais'));

// ---------- CAIXA ----------
function renderCaixa() {
  const el = $('#listaCaixa');
  el.classList.add('sem-pos');
  const vazia = !estado.caixa.length;
  $('#caixaVazia').hidden = !vazia;
  $('#barraCaixa').hidden = vazia;
  el.replaceChildren(...estado.caixa.map((c) => { const li = linhaFaixa(c); observar(li); return li; }));
}
function linhasCaixa() {
  return estado.caixa.map((c) => ({ artista: c.artista, titulo: c.titulo, versao: c.versao, genero: (c.generos || []).map(nomeGenero).join(', '), acesso: c.acesso ? T('acesso.' + c.acesso) : '', link: c.url || '' }));
}
for (const b of $$('[data-exportar]')) b.addEventListener('click', () => {
  const l = linhasCaixa();
  if (b.dataset.exportar === 'txt') return copiar(l.map((x) => `${x.artista} - ${x.titulo}${x.versao ? ` (${x.versao})` : ''}${x.link ? '  ' + x.link : ''}`).join('\n'));
  const esc = (s) => /[";\n]/.test(s) ? '"' + String(s).replace(/"/g, '""') + '"' : s;
  const cab = idioma === 'pt' ? ['Artista', 'Título', 'Versão', 'Gênero', 'Como baixar', 'Link'] : ['Artist', 'Title', 'Version', 'Genre', 'How to get it', 'Link'];
  const csv = '\ufeff' + [cab, ...l.map((x) => [x.artista, x.titulo, x.versao, x.genero, x.acesso, x.link])].map((r) => r.map(esc).join(';')).join('\r\n');
  baixarArquivo(csv, 'caixa-gigantera-dj.csv', 'text/csv;charset=utf-8');
});
$('#btnEsvaziar').addEventListener('click', () => {
  if (!confirm(T('caixa.esvaziarPergunta', { n: estado.caixa.length }))) return;
  const antes = estado.caixa;
  estado.caixa = []; salvarCaixa();
  aviso(T('caixa.esvaziada'), { rotulo: T('acao.desfazer'), fn: () => { estado.caixa = antes; salvarCaixa(); } });
});

// ---------- rotas ----------
const ROTAS = ['radar', 'scanner', 'gratis', 'caixa'];
function rotaAtual() { const r = location.hash.slice(1).split('?')[0]; return ROTAS.includes(r) ? r : 'radar'; }
function mostrar() {
  const r = rotaAtual();
  for (const p of $$('[data-painel]')) p.hidden = p.dataset.painel !== r;
  for (const a of $$('[data-aba]')) { if (a.dataset.aba === r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  fecharMenu();
  if (r === 'radar') mostrarRadar();
  if (r === 'scanner') renderRecentes();
  if (r === 'gratis') { lerFiltrosDaUrl(); renderGratis(); }
  if (r === 'caixa') renderCaixa();
  document.title = `${T('aba.' + r)} · Gigantera DJ`;
}
window.addEventListener('hashchange', () => { mostrar(); window.scrollTo(0, 0); $('#conteudo').focus({ preventScroll: true }); });

// ---------- teclado ----------
document.addEventListener('keydown', (e) => {
  const alvo = e.target;
  const digitando = /INPUT|TEXTAREA|SELECT/.test(alvo.tagName) || alvo.isContentEditable;
  if (e.key === 'Escape') fecharMenu();
  if (digitando || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === '/') {
    e.preventDefault();
    if (rotaAtual() === 'scanner') return $('#entradaScan').focus();
    if (rotaAtual() !== 'gratis') { history.pushState(null, '', '#gratis'); mostrar(); }
    $('#buscaGratis').focus();
  }
  if (e.key === ' ' && !$('#tocador').hidden && alvo.tagName !== 'BUTTON' && alvo.tagName !== 'A') { e.preventDefault(); $('#tocadorPlay').click(); }
});

$('#btnIdioma').addEventListener('click', () => {
  idioma = idioma === 'pt' ? 'en' : 'pt'; guardar('idioma', idioma);
  aplicarTextos(); radarPronto = false; mostrar();
});
window.addEventListener('online', () => { if (rotaAtual() === 'radar') renderSets(); });

// ---------- inicio ----------
aplicarTextos();
salvarCaixa();
mostrar();
// atalho de compartilhamento: /dj/#scanner?url=...
const pedido = new URLSearchParams(location.hash.split('?')[1] || '').get('url');
if (rotaAtual() === 'scanner' && pedido) irEscanear(pedido);
// debug e testes
window.__curadoria = { estado, lerTracklist, separarFaixa };
