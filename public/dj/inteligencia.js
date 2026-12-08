// Inteligencia do estudio de curadoria: ler tracklists, limpar nomes, comparar faixas e recomendar.
// Funcoes puras, sem DOM: rodam no navegador, na funcao da Vercel e no script que publica o radar.

const TRAVESSOES = /[\u2010-\u2015\u2212]/g; // hifens tipograficos viram hifen simples
const SEPARADOR = /\s+[-~]\s+|\s+-(?=\S)|(?<=\S)-\s+/;

/** divide no primeiro separador que esta fora de parenteses e colchetes */
function dividir(s) {
  let nivel = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[') nivel++;
    else if ((c === ')' || c === ']') && nivel > 0) nivel--;
    else if (nivel === 0 && (c === '-' || c === '~')) {
      const antes = s[i - 1] === ' ', depois = s[i + 1] === ' ';
      if (antes || depois) return [s.slice(0, i).trim(), s.slice(i + 1).trim()];
    }
  }
  return [s];
}

/** minusculas, sem acento, sem pontuacao: para comparar */
export function normalizar(s) {
  return String(s || '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\b(feat|ft|featuring|vs|x|with|w)\b\.?/g, ' ')
    .replace(/[^a-z0-9\u0400-\u04ff\u3040-\u30ff\u4e00-\u9fff]+/g, ' ')
    .trim();
}

// ruido que lojas, gates e uploaders penduram no titulo
const RUIDO = [
  /\[?\(?\s*(buy\s*=\s*free(\s*(dl|download))?|free\s*(dl|download|downloads|release)|download\s*gratis|out\s*now|premiere|exclusive|bandcamp|hypeddit|toneden|buy\s*=\s*free|click\s*buy|wav|mp3|flac|320\s*kbps|hq)\s*!*\)?\]?/gi,
  /\b\d{2,3}\s*bpm\b/gi,
  /[!*\u203c\u2757\ufe0f]+/g,
  /\s[:;]-?[)(DPp]\s*$/,
  /\s*\|\s*.*$/ // "Titulo | Label | Free DL"
];

/** tira o ruido de um titulo e devolve {titulo, versao} */
export function limparTitulo(t) {
  let s = String(t || '').replace(TRAVESSOES, '-').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  for (const r of RUIDO) s = s.replace(r, ' ');
  s = s.replace(/\p{Extended_Pictographic}/gu, ' ').replace(/->|=>/g, ' ');
  s = s.replace(/["\u201c\u201d]/g, '').replace(/\(\s*\)|\[\s*\]/g, '').replace(/\s+/g, ' ').trim();
  // versao: o ultimo parentese ou colchete com cara de remix/edit/mix
  let versao = '';
  const m = /[([]\s*([^()[\]]*(remix|mix|edit|dub|rework|version|vip|bootleg|flip|refix|re-?edit|instrumental|extended|original|tool)\b[^()[\]]*)\s*[)\]]\s*$/i.exec(s);
  if (m) { versao = m[1].trim(); s = s.slice(0, m.index).trim(); }
  // parentese que abre e nao fecha, ou fecha sem abrir
  if ((s.match(/\(/g) || []).length < (s.match(/\)/g) || []).length) s = s.replace(/\)(?![^(]*\()/, '');
  s = s.replace(/[([][^()[\]]*$/, '').replace(/[\s\-_.,:;/]+$/, '').trim();
  if (/^original( mix)?$/i.test(versao)) versao = '';
  if (/^\([^()]*\)$|^\[[^[\]]*\]$/.test(s)) s = s.slice(1, -1).trim(); // sobrou so "(Tribal House)"
  return { titulo: s, versao };
}

const GENERICOS = /^(various artists?|v\.?a\.?|underground artist|unknown( artist)?|artista desconhecido|id|n\/a|tba|track)$/i;

/**
 * Separa "Artista - Titulo (Versao) [Label]" em partes.
 * artistaPadrao: quem publicou (canal, uploader), usado quando o titulo nao traz artista.
 */
export function separarFaixa(texto, artistaPadrao = '') {
  let s = String(texto || '').replace(TRAVESSOES, '-').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/^\d{1,3}[.)]\s+/, '');
  for (const r of RUIDO) s = s.replace(r, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  let label = '';
  const lb = /\s*\[([^\]]+)\]\s*$/.exec(s);
  if (lb && !/remix|mix|edit|dub|free|wav|mp3/i.test(lb[1])) { label = lb[1].trim(); s = s.slice(0, lb.index).trim(); }
  let artista = '', resto = s;
  const partes = dividir(s);
  if (partes.length >= 2) { artista = partes[0]; resto = partes[1]; }
  else {
    const por = /^([^()]+?)\s+by\s+([^()]+)$/i.exec(s); // "Titulo by Artista", fora de parenteses
    if (por) { resto = por[1]; artista = por[2]; }
  }
  artista = artista.replace(/^["'\s]+|["'\s]+$/g, '');
  if (!artista || GENERICOS.test(artista)) {
    // "Various Artists - Fulano - Faixa": o artista real esta no resto
    const p2 = dividir(resto);
    if (p2.length >= 2 && artista && GENERICOS.test(artista)) { artista = p2[0]; resto = p2[1]; }
    else if (!artista || GENERICOS.test(artista)) artista = artistaPadrao && !GENERICOS.test(artistaPadrao) ? artistaPadrao : '';
  }
  const { titulo, versao } = limparTitulo(resto);
  const id = /^(id|unknown|\?+|unreleased)$/i;
  return {
    artista: artista.trim(),
    titulo: titulo || resto.trim(),
    versao,
    label,
    desconhecida: id.test(artista.trim()) && id.test((titulo || '').trim()) || /^id\s*-\s*id$/i.test(s)
  };
}

/** "1:02:03" ou "62:03" para segundos */
export function segundos(ts) {
  const p = String(ts || '').split(':').map(Number);
  if (p.some((n) => !Number.isFinite(n))) return null;
  return p.reduce((acc, n) => acc * 60 + n, 0);
}

const LINHA_TEMPO = /^\s*[[(]?\s*((?:\d{1,2}:)?\d{1,2}:\d{2})\s*[\])]?\s*[-.:)|]?\s*/;
const LINHA_NUMERO = /^\s*(?:#\s*)?(\d{1,3})\s*[.)\]:-]\s+|^\s*(\d{1,3})\s+(?=\S+\s+-\s+)/;
const SEM_FAIXA = /^(tracklist|track list|setlist|playlist|tracks?|lista|follow|subscribe|instagram|facebook|twitter|soundcloud|spotify|beatport|bandcamp|booking|contact|mastered|recorded|artwork|photo|video|www\.|https?:|#|@)/i;

/**
 * Le uma tracklist em texto livre (descricao do YouTube, comentario, 1001tracklists colado, bloco de notas).
 * Devolve [{posicao, tempo, segundos, artista, titulo, versao, label, desconhecida, linha}].
 */
export function lerTracklist(texto, artistaPadrao = '') {
  const linhas = String(texto || '').replace(/\r/g, '').split('\n');
  const faixas = [];
  for (let bruta of linhas) {
    let l = bruta.replace(TRAVESSOES, '-').replace(/\t/g, ' ').trim();
    if (!l || l.length < 4 || l.length > 220) continue;
    let tempo = null;
    const mt = LINHA_TEMPO.exec(l);
    if (mt) { tempo = mt[1]; l = l.slice(mt[0].length).trim(); }
    const mn = LINHA_NUMERO.exec(l);
    if (mn) l = l.slice(mn[0].length).trim();
    l = l.replace(/^[-*\u2022\u25ba>+]+\s*/, '').replace(/\s+w\/\s+.*$/i, '').trim();
    if (!l || SEM_FAIXA.test(l)) continue;
    // sem tempo, sem numero e sem separador: provavelmente nao e faixa
    const temSep = SEPARADOR.test(l) || /\s+by\s+/i.test(l);
    if (!temSep && !tempo) continue;
    if (/^https?:\/\//i.test(l)) continue;
    const f = separarFaixa(l, artistaPadrao);
    if (!f.titulo && !f.artista) continue;
    // faixa precisa de artista: capitulos automaticos ("Opening rhythmic sequence") nao sao faixas
    if (!f.artista && !f.desconhecida) continue;
    if (!temSep && tempo && l.split(' ').length < 2) continue; // "00:00 Intro"
    faixas.push({ posicao: faixas.length + 1, tempo, segundos: tempo ? segundos(tempo) : null, ...f, linha: bruta.trim() });
  }
  // descricoes com capitulos repetem a mesma faixa: tira duplicadas seguidas
  return faixas.filter((f, i) => i === 0 || chave(f) !== chave(faixas[i - 1])).map((f, i) => ({ ...f, posicao: i + 1 }));
}

/** chave estavel de uma faixa, para deduplicar e cruzar fontes */
export function chave(f) {
  const a = normalizar(f.artista).split(' ').filter(Boolean).sort().join(' ');
  return a + '|' + normalizar(f.titulo) + (f.versao ? '|' + normalizar(f.versao) : '');
}

const tokens = (s) => new Set(normalizar(s).split(' ').filter((w) => w.length > 1 || /\d/.test(w)));

/** semelhanca entre 0 e 1 por conjuntos de palavras (robusta a ordem e a "feat.") */
export function semelhanca(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let comum = 0;
  for (const w of A) if (B.has(w)) comum++;
  // media entre Jaccard e cobertura do menor: "Traumer - Classroom" acha "Traumer - Classroom (Thurman Edit)"
  return 0.5 * (comum / (A.size + B.size - comum)) + 0.5 * (comum / Math.min(A.size, B.size));
}

/** pontua se duas faixas sao a mesma; exige artista e titulo parecidos */
export function mesmaFaixa(x, y) {
  const t = semelhanca(x.titulo, y.titulo);
  if (t < 0.6) return 0;
  const a = x.artista && y.artista ? semelhanca(x.artista, y.artista) : 0.5;
  if (a < 0.34) return 0;
  let v = 1;
  if (x.versao || y.versao) v = semelhanca(x.versao || 'original', y.versao || 'original') > 0.5 ? 1 : 0.85;
  return (0.6 * t + 0.4 * a) * v;
}

/** indice para achar rapido uma faixa no catalogo: palavra do titulo para lista de posicoes */
export function indexar(lista) {
  const ix = new Map();
  lista.forEach((f, i) => {
    for (const w of tokens(f.titulo)) {
      if (w.length < 3 && !/\d/.test(w)) continue;
      if (!ix.has(w)) ix.set(w, []);
      ix.get(w).push(i);
    }
  });
  return { lista, ix };
}

/** melhor correspondencia de uma faixa no catalogo indexado, ou null */
export function procurar(indice, f, minimo = 0.78) {
  const vistos = new Set();
  let melhor = null, nota = minimo;
  for (const w of tokens(f.titulo)) {
    for (const i of indice.ix.get(w) || []) {
      if (vistos.has(i)) continue;
      vistos.add(i);
      const s = mesmaFaixa(f, indice.lista[i]);
      if (s >= nota) { nota = s; melhor = indice.lista[i]; }
    }
  }
  return melhor ? { faixa: melhor, nota } : null;
}

/** busca textual com nota: todas as palavras precisam aparecer (prefixo vale) */
export function buscar(lista, consulta, campos = (f) => [f.artista, f.titulo, f.versao, f.label, (f.generos || []).join(' ')]) {
  const q = normalizar(consulta).split(' ').filter(Boolean);
  if (!q.length) return lista;
  const saida = [];
  for (const f of lista) {
    const [art, tit, ...resto] = campos(f).map(normalizar);
    const tudo = [art, tit, ...resto].join(' ');
    let nota = 0, ok = true;
    for (const w of q) {
      const re = new RegExp('(^|\\s)' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
      if (re.test(art)) nota += 3; else if (re.test(tit)) nota += 2; else if (re.test(tudo)) nota += 1; else { ok = false; break; }
    }
    if (ok) saida.push([nota, f]);
  }
  return saida.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

// como se pega cada download: menos atrito vale mais
export const ACESSO = {
  direto: { ordem: 0 },   // arquivo direto, Creative Commons, download nativo
  nyp: { ordem: 1 },      // Bandcamp "pague o quanto quiser" com zero
  gate: { ordem: 2 },     // Hypeddit/ToneDen: segue ou curte e baixa
  link: { ordem: 3 }      // Drive, Dropbox, link na descricao
};

/**
 * Perfil de gosto a partir da caixa: peso por genero e por artista.
 * Usado para ordenar o radar "para voce" sem servidor e sem conta.
 */
export function perfil(caixa) {
  const gen = new Map(), art = new Map();
  for (const f of caixa) {
    for (const g of f.generos || []) gen.set(g, (gen.get(g) || 0) + 1);
    for (const a of normalizar(f.artista).split(' and ').map((s) => s.trim()).filter(Boolean)) art.set(a, (art.get(a) || 0) + 1);
  }
  const total = Math.max(1, caixa.length);
  return { gen, art, total };
}

/** nota de 0 a 1 de quanto uma faixa combina com o perfil, com bonus para baixa friccao e frescor */
export function afinidade(f, p, agora = Date.now()) {
  let g = 0;
  for (const x of f.generos || []) g = Math.max(g, (p.gen.get(x) || 0) / p.total);
  let a = 0;
  for (const x of normalizar(f.artista).split(' and ').map((s) => s.trim())) if (p.art.has(x)) a = 1;
  const friccao = 1 - (ACESSO[f.acesso]?.ordem ?? 3) / 4;
  const dias = f.data ? (agora - Date.parse(f.data)) / 864e5 : 60;
  const fresco = Math.exp(-Math.max(0, dias) / 45);
  const qualidade = /wav|flac|aiff/i.test(f.formato || '') ? 1 : 0.6;
  return 0.45 * g + 0.25 * a + 0.12 * friccao + 0.1 * fresco + 0.08 * qualidade;
}

/**
 * Radar de faixas: junta varias tracklists e conta em quantos sets (e de quantos DJs) cada faixa aparece.
 * Faixa tocada por DJs diferentes pesa mais que a mesma tocada duas vezes pelo mesmo DJ.
 */
export function radar(sets) {
  const mapa = new Map();
  for (const s of sets) {
    const vistas = new Set();
    for (const f of s.faixas || []) {
      if (f.desconhecida || !f.titulo) continue;
      const k = chave({ artista: f.artista, titulo: f.titulo });
      if (vistas.has(k)) continue;
      vistas.add(k);
      if (!mapa.has(k)) mapa.set(k, { artista: f.artista, titulo: f.titulo, versao: f.versao, sets: [], djs: new Set() });
      const r = mapa.get(k);
      r.sets.push({ id: s.id, dj: s.dj, titulo: s.titulo, url: s.url, tempo: f.tempo });
      r.djs.add(normalizar(s.dj));
    }
  }
  return [...mapa.values()]
    .map((r) => ({ ...r, djs: r.djs.size, nota: r.djs.size + 0.25 * (r.sets.length - r.djs.size) }))
    .sort((a, b) => b.nota - a.nota || a.artista.localeCompare(b.artista));
}

/** duracao legivel */
export function duracao(s) {
  s = Math.round(s || 0);
  if (!s) return '';
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** links de busca nas lojas e plataformas, para quando nao ha download gratis conhecido */
export function linksDeBusca(f) {
  const q = encodeURIComponent([f.artista, f.titulo, f.versao].filter(Boolean).join(' '));
  return [
    ['Bandcamp', `https://bandcamp.com/search?q=${q}&item_type=t`],
    ['SoundCloud', `https://soundcloud.com/search/sounds?q=${q}`],
    ['Beatport', `https://www.beatport.com/search?q=${q}`],
    ['Traxsource', `https://www.traxsource.com/search?term=${q}`],
    ['Juno', `https://www.junodownload.com/search/?q%5Ball%5D%5B%5D=${q}`],
    ['Audius', `https://audius.co/search/${q}`],
    ['hearthis.at', `https://hearthis.at/search/?t=${q}`],
    ['1001Tracklists', `https://www.1001tracklists.com/search/result.php?search_selection=9&main_search=${q}`],
    ['Discogs', `https://www.discogs.com/search/?q=${q}&type=all`],
    ['YouTube', `https://www.youtube.com/results?search_query=${q}`]
  ];
}
