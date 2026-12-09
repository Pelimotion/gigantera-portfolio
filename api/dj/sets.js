// Sets do Radar que o scanner consegue ler: so entra set com tracklist de pelo menos 3 faixas.
// Mixcloud (API oficial): a lista nao traz tracklist e a API esconde as secoes da maioria dos sets,
// entao cada candidato e aberto e lido (secoes ou descricao). YouTube (API oficial, YT_API_KEY):
// busca sets do genero e le a descricao de todos numa chamada so.
// GET /api/dj/sets?genero=minimal-techno&ordem=latest|popular   ou   /api/dj/sets?q=rhadoo

import { buscarJson, responder, parametros, curto } from '../_dj.js';
import { melhorLeitura } from './scan.js';
import { MAPA_GENERO } from '../../public/dj/eletronica.js';

const GENERO = /^[a-z0-9-]{2,40}$/;
const MIN_FAIXAS = 3;

/** roda fn em lotes de n, para nao martelar a fonte */
async function emLotes(itens, n, fn) {
  const out = [];
  for (let i = 0; i < itens.length; i += n) out.push(...await Promise.allSettled(itens.slice(i, i + n).map(fn)));
  return out;
}

async function mixcloud(genero, ordem, q) {
  const url = q
    ? `https://api.mixcloud.com/search/?type=cloudcast&limit=40&q=${encodeURIComponent(q)}`
    : `https://api.mixcloud.com/discover/${genero}/${ordem}/?limit=40`;
  const d = await buscarJson(url);
  const candidatos = (d.data || []).filter((s) => !s.audio_length || s.audio_length >= 20 * 60);
  const lidos = await emLotes(candidatos, 10, async (s) => {
    const x = await buscarJson('https://api.mixcloud.com' + encodeURI(decodeURI(s.key)), { tempo: 6000 });
    const secoes = (x.sections || []).filter((c) => c.track);
    const n = secoes.length >= MIN_FAIXAS ? secoes.length : melhorLeitura([['descricao', x.description || '']], x.user?.name || '').faixas.length;
    return {
      id: s.key, titulo: curto(s.name, 160), dj: curto(s.user?.name, 80), url: s.url, plataforma: 'Mixcloud',
      imagem: s.pictures?.medium || s.pictures?.small || null, duracao: s.audio_length || null,
      plays: s.play_count || 0, favoritos: s.favorite_count || 0, data: (s.created_time || '').slice(0, 10),
      generos: (s.tags || []).map((t) => curto(t.name, 40)).slice(0, 5), faixas: n
    };
  });
  return { sets: lidos.filter((r) => r.status === 'fulfilled' && r.value.faixas >= MIN_FAIXAS).map((r) => r.value), lidos: candidatos.length };
}

async function youtube(genero, ordem, q) {
  const chave = process.env.YT_API_KEY;
  if (!chave) return { sets: [], lidos: 0 };
  const termo = q || `${MAPA_GENERO[genero]?.q || genero.replace(/-/g, ' ')} dj set tracklist`;
  const busca = await buscarJson(`https://www.googleapis.com/youtube/v3/search?part=id&type=video&videoDuration=long&maxResults=25&order=${ordem === 'popular' ? 'viewCount' : 'date'}&q=${encodeURIComponent(termo)}&key=${chave}`);
  const ids = (busca.items || []).map((i) => i.id?.videoId).filter(Boolean);
  if (!ids.length) return { sets: [], lidos: 0 };
  const v = await buscarJson(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${ids.join(',')}&key=${chave}`);
  const sets = (v.items || []).map((it) => {
    const dur = (it.contentDetails?.duration || '').match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    return {
      id: 'yt:' + it.id, titulo: curto(it.snippet.title, 160), dj: curto(it.snippet.channelTitle, 80), url: 'https://www.youtube.com/watch?v=' + it.id, plataforma: 'YouTube',
      imagem: it.snippet.thumbnails?.medium?.url || null, duracao: dur ? (+dur[1] || 0) * 3600 + (+dur[2] || 0) * 60 + (+dur[3] || 0) : null,
      plays: +it.statistics?.viewCount || 0, favoritos: +it.statistics?.likeCount || 0, data: (it.snippet.publishedAt || '').slice(0, 10), generos: [],
      faixas: melhorLeitura([['descricao', it.snippet.description || '']], '').faixas.length
    };
  }).filter((s) => s.faixas >= MIN_FAIXAS && (!s.duracao || s.duracao >= 20 * 60));
  return { sets, lidos: ids.length };
}

export default async function handler(req, res) {
  const p = parametros(req);
  const q = curto(p.get('q'), 80);
  const genero = (p.get('genero') || 'minimal-techno').toLowerCase();
  const ordem = p.get('ordem') === 'popular' ? 'popular' : 'latest';
  const limite = Math.min(40, Math.max(1, Number(p.get('limite')) || 24));
  if (!q && !GENERO.test(genero)) return responder(res, 400, { erro: 'genero-invalido' });
  const [mx, yt] = await Promise.allSettled([mixcloud(genero, ordem, q), youtube(genero, ordem, q)]);
  if (mx.status === 'rejected' && yt.status === 'rejected') {
    const s = mx.reason?.status === 404 ? 404 : 502;
    return responder(res, s, { erro: s === 404 ? 'genero-desconhecido' : 'mixcloud-fora' });
  }
  const a = mx.status === 'fulfilled' ? mx.value : { sets: [], lidos: 0 };
  const b = yt.status === 'fulfilled' ? yt.value : { sets: [], lidos: 0 };
  // intercala as fontes; dentro de cada uma mantem a ordem pedida
  const sets = [];
  for (let i = 0; sets.length < limite && (i < a.sets.length || i < b.sets.length); i++) {
    if (a.sets[i]) sets.push(a.sets[i]);
    if (b.sets[i] && sets.length < limite) sets.push(b.sets[i]);
  }
  const fontes = [mx.status === 'fulfilled' && 'Mixcloud', yt.status === 'fulfilled' && b.lidos && 'YouTube'].filter(Boolean);
  // o YouTube cobra cota por busca: cache longo na borda
  responder(res, 200, { fonte: fontes.join('+').toLowerCase(), fontes, genero: q ? null : genero, ordem, lidos: a.lidos + b.lidos, sets }, { borda: b.lidos ? 21600 : 3600, navegador: 600 });
}
