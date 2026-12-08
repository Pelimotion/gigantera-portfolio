// Escaneia um set a partir do link: le a tracklist pelas APIs oficiais de cada plataforma.
// Mixcloud: secoes oficiais ou descricao. YouTube: descricao e comentarios (precisa de YT_API_KEY).
// SoundCloud: so titulo e autor (oEmbed); a tracklist a pessoa cola.
// GET /api/dj/scan?url=...

import { buscarJson, responder, parametros, curto } from '../_dj.js';
import { lerTracklist } from '../../public/dj/inteligencia.js';

function plataforma(u) {
  const h = u.hostname.replace(/^(www|m)\./, '');
  if (h === 'mixcloud.com') return 'mixcloud';
  if (h === 'youtube.com' || h === 'youtu.be' || h === 'music.youtube.com') return 'youtube';
  if (h === 'soundcloud.com' || h === 'on.soundcloud.com') return 'soundcloud';
  return null;
}

const TEMPO = /^\s*[[(]?\s*((?:\d{1,2}:)?\d{1,2}:\d{2})\s*[\])]?\s*[-.:)|]?\s*/;
const seg = (t) => t.split(':').reduce((a, n) => a * 60 + +n, 0);

/** tira frases de divulgacao que o parser leu como faixa ("Support the DJ - FLEIV") */
function limpar(faixas) {
  const f = faixas.filter((x) => x.tempo || String(x.linha || '').split(/\s+/).length <= 12);
  // sem minutagem e quase nada: e texto corrido, nao tracklist
  const comTempo = f.filter((x) => x.tempo);
  if (f.length < 3 && !comTempo.length) return [];
  // lista minutada: linha sem minutagem e credito ("Produced by Cercle", "Artwork by ...")
  return comTempo.length >= 5 ? comTempo.map((x, i) => ({ ...x, posicao: i + 1 })) : f;
}

/** capitulos so com titulo ("00:00 Mirage of Time"): vale quando ha um bloco de 5+ minutagens */
function soTitulos(texto) {
  const out = [];
  for (const bruta of String(texto || '').replace(/\r/g, '').split('\n')) {
    const m = TEMPO.exec(bruta);
    if (!m) continue;
    const titulo = curto(bruta.slice(m[0].length).replace(/^[-*\u2022\u25ba>+]+\s*/, '').trim(), 160);
    if (!titulo || /^https?:/i.test(titulo)) continue;
    out.push({ posicao: out.length + 1, tempo: m[1], segundos: seg(m[1]), artista: '', titulo, versao: '', label: '', desconhecida: false, soTitulo: true, linha: bruta.trim() });
  }
  return out.length >= 5 ? out : [];
}

/** entre varios textos (descricao, comentarios), fica o que tem mais faixas */
export function melhorLeitura(textos, dj) {
  let melhor = { faixas: [], fonte: null };
  for (const [fonte, texto] of textos) {
    const f = limpar(lerTracklist(texto, dj));
    if (f.length > melhor.faixas.length) melhor = { faixas: f, fonte };
  }
  if (melhor.faixas.length < 3) {
    for (const [fonte, texto] of textos) {
      const f = soTitulos(texto);
      if (f.length > melhor.faixas.length) melhor = { faixas: f, fonte: fonte + '-titulos' };
    }
  }
  return melhor;
}

async function mixcloud(u) {
  const chave = u.pathname.replace(/\/+$/, '') + '/';
  if (!/^\/[^/]+\/[^/]+\/$/.test(chave)) throw Object.assign(new Error('link'), { status: 400 });
  const d = await buscarJson('https://api.mixcloud.com' + encodeURI(decodeURI(chave)));
  const set = { titulo: curto(d.name, 160), dj: curto(d.user?.name, 80), url: d.url, plataforma: 'Mixcloud', imagem: d.pictures?.medium || null, duracao: d.audio_length || null, data: (d.created_time || '').slice(0, 10) };
  const secoes = (d.sections || []).filter((s) => s.track);
  if (secoes.length) {
    const faixas = secoes.map((s, i) => ({ posicao: i + 1, segundos: s.start_time ?? null, artista: curto(s.track.artist?.name, 120), titulo: curto(s.track.name, 160), versao: '' }));
    const lidas = lerTracklist(faixas.map((f) => `${f.artista} - ${f.titulo}`).join('\n'));
    return { set, faixas: lidas.map((f, i) => ({ ...f, segundos: faixas[i]?.segundos ?? null })), fonte: 'secoes' };
  }
  const l = melhorLeitura([['descricao', d.description || '']], set.dj);
  return { set, ...l };
}

async function youtube(u) {
  let id = u.hostname.endsWith('youtu.be') ? u.pathname.slice(1) : u.searchParams.get('v') || (u.pathname.match(/\/(?:live|shorts|embed)\/([\w-]{11})/) || [])[1];
  id = (id || '').slice(0, 11);
  if (!/^[\w-]{11}$/.test(id)) throw Object.assign(new Error('link'), { status: 400 });
  const chave = process.env.YT_API_KEY;
  if (!chave) {
    const o = await buscarJson(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent('https://www.youtube.com/watch?v=' + id)}`);
    return { set: { titulo: curto(o.title, 160), dj: curto(o.author_name, 80), url: 'https://www.youtube.com/watch?v=' + id, plataforma: 'YouTube', imagem: o.thumbnail_url || null }, faixas: [], fonte: null, colar: true };
  }
  const v = await buscarJson(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${id}&key=${chave}`);
  const it = v.items?.[0];
  if (!it) throw Object.assign(new Error('nao-achou'), { status: 404 });
  const dur = (it.contentDetails?.duration || '').match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  const set = { titulo: curto(it.snippet.title, 160), dj: curto(it.snippet.channelTitle, 80), url: 'https://www.youtube.com/watch?v=' + id, plataforma: 'YouTube', imagem: it.snippet.thumbnails?.medium?.url || null, duracao: dur ? (+dur[1] || 0) * 3600 + (+dur[2] || 0) * 60 + (+dur[3] || 0) : null, data: (it.snippet.publishedAt || '').slice(0, 10) };
  const textos = [['descricao', it.snippet.description || '']];
  try {
    const c = await buscarJson(`https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&order=relevance&maxResults=40&textFormat=plainText&videoId=${id}&key=${chave}`);
    for (const t of c.items || []) textos.push(['comentario', t.snippet?.topLevelComment?.snippet?.textDisplay || '']);
  } catch { /* comentarios desligados */ }
  const l = melhorLeitura(textos, '');
  return { set, ...l, colar: l.faixas.length < 3 };
}

async function soundcloud(u) {
  const o = await buscarJson(`https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(u.href)}`);
  return { set: { titulo: curto(o.title, 160), dj: curto(o.author_name, 80), url: u.href, plataforma: 'SoundCloud', imagem: o.thumbnail_url || null }, faixas: [], fonte: null, colar: true };
}

export default async function handler(req, res) {
  let u;
  try { u = new URL(curto(parametros(req).get('url'), 500)); } catch { return responder(res, 400, { erro: 'link-invalido' }); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return responder(res, 400, { erro: 'link-invalido' });
  const p = plataforma(u);
  if (!p) return responder(res, 400, { erro: 'plataforma' });
  try {
    const r = await (p === 'mixcloud' ? mixcloud(u) : p === 'youtube' ? youtube(u) : soundcloud(u));
    responder(res, 200, r, { borda: 3600, navegador: 300 });
  } catch (e) {
    const s = e.status === 400 ? 400 : e.status === 404 ? 404 : 502;
    responder(res, s, { erro: s === 400 ? 'link-invalido' : s === 404 ? 'nao-achou' : 'fonte-fora' });
  }
}
