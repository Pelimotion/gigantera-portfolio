// Identifica uma faixa no Deezer (API publica): previa de 30 s, capa, album, lancamento e link.
// GET /api/dj/faixa?a=Artista&t=Titulo&v=Versao

import { buscarJson, responder, parametros, curto } from '../_dj.js';
import { mesmaFaixa, separarFaixa } from '../../public/dj/inteligencia.js';

function candidato(x) {
  const s = separarFaixa(`${x.artist?.name || ''} - ${x.title || ''}`);
  return {
    deezer: x.id, artista: x.artist?.name || '', titulo: s.titulo, versao: s.versao,
    album: x.album?.title || '', capa: x.album?.cover_medium || null,
    previa: x.preview || null, link: x.link || null, duracao: x.duration || null
  };
}

export default async function handler(req, res) {
  const p = parametros(req);
  const alvo = { artista: curto(p.get('a'), 120), titulo: curto(p.get('t'), 160), versao: curto(p.get('v'), 120) };
  if (!alvo.titulo) return responder(res, 400, { erro: 'sem-titulo' });
  const aspas = (s) => s.replace(/"/g, '');
  const consultas = [
    alvo.artista ? `artist:"${aspas(alvo.artista)}" track:"${aspas(alvo.titulo)}"` : null,
    [alvo.artista, alvo.titulo, alvo.versao].filter(Boolean).join(' ')
  ].filter(Boolean);
  try {
    let melhor = null, nota = 0.72;
    for (const q of consultas) {
      const d = await buscarJson(`https://api.deezer.com/search?limit=10&q=${encodeURIComponent(q)}`, { tempo: 6000 });
      if (d.error) throw Object.assign(new Error('deezer'), { status: 502 });
      for (const x of d.data || []) {
        const c = candidato(x);
        const s = mesmaFaixa(alvo, c);
        if (s > nota) { nota = s; melhor = c; }
      }
      if (melhor && nota > 0.9) break;
    }
    if (!melhor) return responder(res, 200, { achou: false }, { borda: 86400, navegador: 3600 });
    // a previa do Deezer expira em algumas horas: cache curto
    responder(res, 200, { achou: true, nota: Math.round(nota * 100) / 100, ...melhor }, { borda: 10800, navegador: 1800 });
  } catch (e) {
    responder(res, 502, { erro: 'deezer-fora' });
  }
}
