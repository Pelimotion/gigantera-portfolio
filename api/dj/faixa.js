// Identifica uma faixa e acha uma previa tocavel, em cascata de APIs publicas e gratuitas:
// Deezer (30 s, catalogo grande) -> iTunes Search (30 s) -> Audius (stream oficial) -> hearthis.at (previa).
// So passa para a proxima fonte se a anterior nao achou a faixa com previa.
// GET /api/dj/faixa?a=Artista&t=Titulo&v=Versao
// GET /api/dj/faixa?ia=identificador   (lancamento do Internet Archive: primeiro MP3/Ogg do item)

import { buscarJson, responder, parametros, curto } from '../_dj.js';
import { mesmaFaixa, separarFaixa } from '../../public/dj/inteligencia.js';
import { deAudius, deHearthis } from './varrer.js';

const aspas = (s) => s.replace(/"/g, '');

async function deezer(alvo) {
  const consultas = [
    alvo.artista ? `artist:"${aspas(alvo.artista)}" track:"${aspas(alvo.titulo)}"` : null,
    [alvo.artista, alvo.titulo, alvo.versao].filter(Boolean).join(' ')
  ].filter(Boolean);
  const out = [];
  for (const q of consultas) {
    const d = await buscarJson(`https://api.deezer.com/search?limit=10&q=${encodeURIComponent(q)}`, { tempo: 5000 });
    if (d.error) throw new Error('deezer');
    for (const x of d.data || []) {
      const s = separarFaixa(`${x.artist?.name || ''} - ${x.title || ''}`);
      out.push({ deezer: x.id, artista: x.artist?.name || '', titulo: s.titulo, versao: s.versao, album: x.album?.title || '', capa: x.album?.cover_medium || null, previa: x.preview || null, link: x.link || null, duracao: x.duration || null });
    }
    if (out.some((c) => c.previa && mesmaFaixa(alvo, c) > 0.9)) break;
  }
  return out;
}

async function itunes(alvo) {
  const q = [alvo.artista, alvo.titulo].filter(Boolean).join(' ');
  const d = await buscarJson(`https://itunes.apple.com/search?media=music&entity=song&limit=10&term=${encodeURIComponent(q)}`, { tempo: 5000 });
  return (d.results || []).map((x) => {
    const s = separarFaixa(`${x.artistName || ''} - ${x.trackName || ''}`);
    return { artista: x.artistName || '', titulo: s.titulo, versao: s.versao, album: x.collectionName || '', capa: x.artworkUrl100 || null, previa: x.previewUrl || null, link: x.trackViewUrl || null, duracao: x.trackTimeMillis ? Math.round(x.trackTimeMillis / 1000) : null };
  });
}

async function audius(alvo) {
  const q = [alvo.artista, alvo.titulo].filter(Boolean).join(' ');
  const d = await buscarJson(`https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=10&app_name=gigantera-dj`, { tempo: 5000 });
  return (d.data || []).map((x) => { const f = deAudius(x); return { ...f, link: f.url, album: '' }; });
}

async function hearthis(alvo) {
  const q = [alvo.artista, alvo.titulo].filter(Boolean).join(' ');
  const d = await buscarJson(`https://api-v2.hearthis.at/search/?t=${encodeURIComponent(q)}&type=tracks&count=10`, { tempo: 5000 });
  return (Array.isArray(d) ? d : []).map((x) => { const f = deHearthis(x); return { ...f, link: f.url, album: '' }; });
}

const FONTES = [['Deezer', deezer], ['iTunes', itunes], ['Audius', audius], ['hearthis.at', hearthis]];

const IA = /^[A-Za-z0-9._-]{3,100}$/;
async function arquivo(res, id) {
  try {
    const d = await buscarJson(`https://archive.org/metadata/${encodeURIComponent(id)}`, { tempo: 6000 });
    const arqs = (d.files || []).filter((f) => /\.(mp3|ogg)$/i.test(f.name || '') && !/_sample|spectrogram/i.test(f.name));
    // MP3 toca em todo navegador; Ogg fica de reserva
    const a = arqs.find((f) => /\.mp3$/i.test(f.name)) || arqs[0];
    if (!a) return responder(res, 200, { achou: false }, { borda: 86400, navegador: 3600 });
    const capa = (d.files || []).find((f) => /\.(jpe?g|png)$/i.test(f.name || '') && !/thumb|spectrogram/i.test(f.name));
    return responder(res, 200, {
      achou: true, fonte: 'Internet Archive', titulo: curto(a.title || a.name.replace(/\.[^.]+$/, ''), 160), artista: curto(a.creator || d.metadata?.creator, 120),
      previa: `https://archive.org/download/${encodeURIComponent(id)}/${a.name.split('/').map(encodeURIComponent).join('/')}`,
      capa: capa ? `https://archive.org/download/${encodeURIComponent(id)}/${capa.name.split('/').map(encodeURIComponent).join('/')}` : `https://archive.org/services/img/${encodeURIComponent(id)}`,
      link: `https://archive.org/details/${encodeURIComponent(id)}`, duracao: a.length ? Math.round(+a.length) : null
    }, { borda: 604800, navegador: 86400 });
  } catch { return responder(res, 502, { erro: 'arquivo-fora' }); }
}

export default async function handler(req, res) {
  const p = parametros(req);
  const ia = p.get('ia');
  if (ia) return IA.test(ia) ? arquivo(res, ia) : responder(res, 400, { erro: 'ia-invalido' });
  const alvo = { artista: curto(p.get('a'), 120), titulo: curto(p.get('t'), 160), versao: curto(p.get('v'), 120) };
  if (!alvo.titulo) return responder(res, 400, { erro: 'sem-titulo' });
  let falhas = 0, semPrevia = null;
  for (const [nome, fn] of FONTES) {
    let cands;
    try { cands = await fn(alvo); } catch { falhas++; continue; }
    let melhor = null, nota = 0.72;
    for (const c of cands) {
      const s = mesmaFaixa(alvo, c);
      if (s > nota) { nota = s; melhor = c; }
    }
    if (!melhor) continue;
    const r = { achou: true, fonte: nome, nota: Math.round(nota * 100) / 100, deezer: melhor.deezer || null, artista: melhor.artista, titulo: melhor.titulo, versao: melhor.versao || '', album: melhor.album || '', capa: melhor.capa || null, previa: melhor.previa || null, link: melhor.link || null, duracao: melhor.duracao || null };
    if (r.previa) {
      // previa do Deezer expira em algumas horas: cache curto; as outras sao estaveis
      const borda = nome === 'Deezer' ? 10800 : 86400;
      return responder(res, 200, r, { borda, navegador: 1800 });
    }
    semPrevia = semPrevia || r; // achou a faixa, mas sem audio: tenta a proxima fonte
  }
  if (semPrevia) return responder(res, 200, semPrevia, { borda: 21600, navegador: 1800 });
  if (falhas === FONTES.length) return responder(res, 502, { erro: 'fontes-fora' });
  responder(res, 200, { achou: false }, { borda: 86400, navegador: 3600 });
}
