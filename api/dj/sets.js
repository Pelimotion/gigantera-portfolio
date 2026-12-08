// Sets frescos ou populares do Mixcloud por genero, ou busca por nome. API publica e oficial do Mixcloud.
// GET /api/dj/sets?genero=minimal-techno&ordem=latest|popular   ou   /api/dj/sets?q=rhadoo

import { buscarJson, responder, parametros, curto } from '../_dj.js';

const GENERO = /^[a-z0-9-]{2,40}$/;

function limpar(d) {
  return {
    id: d.key,
    titulo: curto(d.name, 160),
    dj: curto(d.user?.name, 80),
    url: d.url,
    imagem: d.pictures?.medium || d.pictures?.small || null,
    duracao: d.audio_length || null,
    plays: d.play_count || 0,
    favoritos: d.favorite_count || 0,
    data: (d.created_time || '').slice(0, 10),
    generos: (d.tags || []).map((t) => curto(t.name, 40)).slice(0, 5)
  };
}

export default async function handler(req, res) {
  const p = parametros(req);
  const q = curto(p.get('q'), 80);
  const genero = (p.get('genero') || 'minimal-techno').toLowerCase();
  const ordem = p.get('ordem') === 'popular' ? 'popular' : 'latest';
  const limite = Math.min(40, Math.max(1, Number(p.get('limite')) || 24));
  if (!q && !GENERO.test(genero)) return responder(res, 400, { erro: 'genero-invalido' });
  const url = q
    ? `https://api.mixcloud.com/search/?type=cloudcast&limit=${limite}&q=${encodeURIComponent(q)}`
    : `https://api.mixcloud.com/discover/${genero}/${ordem}/?limit=${limite}`;
  try {
    const d = await buscarJson(url);
    // sets curtos sao faixas soltas ou vinhetas, nao sets
    const sets = (d.data || []).map(limpar).filter((s) => !s.duracao || s.duracao >= 20 * 60);
    responder(res, 200, { fonte: 'mixcloud', genero: q ? null : genero, ordem, sets }, { borda: 900, navegador: 120 });
  } catch (e) {
    responder(res, e.status === 404 ? 404 : 502, { erro: e.status === 404 ? 'genero-desconhecido' : 'mixcloud-fora' });
  }
}
