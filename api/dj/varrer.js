// Varredura de downloads gratuitos na hora, em fontes com API publica e oficial, sem chave:
// Audius (faixas que o artista liberou para baixar), hearthis.at (download liberado pelo artista),
// e Internet Archive (netlabels, Creative Commons). ccMixter ficou de fora: a API repete a resposta
// num cabecalho de mais de 16 KB, que o Node da Vercel recusa.
// Todo achado passa pelo qualificador de faixa eletronica (public/dj/eletronica.js): sets, podcasts,
// rap, rock, trilha, stems e faixas sem sinal eletronico ficam de fora.
// GET /api/dj/varrer?q=texto   ou   /api/dj/varrer?genero=minimal-techno

import { buscarJson, responder, parametros, curto } from '../_dj.js';
import { separarFaixa, chave, semelhanca } from '../../public/dj/inteligencia.js';
import { qualificar, slugGenero, MAPA_GENERO } from '../../public/dj/eletronica.js';

const GENERO = /^[a-z0-9-]{2,40}$/;
const APP = 'gigantera-dj';

export function deAudius(x) {
  const f = separarFaixa(x.title || '', x.user?.name || '');
  const baixa = !!(x.is_downloadable || x.download?.is_downloadable);
  return {
    artista: f.artista || x.user?.name || '', titulo: f.titulo, versao: f.versao || undefined,
    generos: x.genre ? [slugGenero(x.genre)] : [], tags: x.tags || x.mood || '',
    plataforma: 'Audius', acesso: baixa ? 'pagina' : null, url: 'https://audius.co' + x.permalink,
    previa: `https://api.audius.co/v1/tracks/${encodeURIComponent(x.id)}/stream?app_name=${APP}`,
    capa: x.artwork?.['150x150'] || null, duracao: x.duration || undefined,
    plays: x.play_count || 0, favoritos: x.favorite_count || 0,
    data: (x.release_date || x.created_at || '').slice(0, 10) || undefined
  };
}

export function deHearthis(x) {
  const f = separarFaixa(x.title || '', x.user?.username || '');
  return {
    artista: f.artista || x.user?.username || '', titulo: f.titulo, versao: f.versao || undefined,
    generos: x.genre ? [slugGenero(x.genre)] : [], tags: x.tags || '',
    plataforma: 'hearthis.at', acesso: String(x.downloadable) === '1' ? 'pagina' : null, url: x.permalink_url,
    previa: /^https:\/\//.test(x.preview_url || '') ? x.preview_url : null,
    capa: /^https:\/\//.test(x.thumb || x.artwork_url || '') ? (x.thumb || x.artwork_url) : null,
    duracao: +x.duration || undefined, plays: +x.playback_count || 0, favoritos: +x.favoritings_count || 0,
    data: String(x.release_date || x.created_at || '').slice(0, 10) || undefined
  };
}

async function audius(q) {
  const d = await buscarJson(`https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=100&app_name=${APP}`, { tempo: 7000 });
  return (d.data || []).filter((x) => x.is_downloadable || x.download?.is_downloadable).map(deAudius);
}

async function hearthis(q) {
  const d = await buscarJson(`https://api-v2.hearthis.at/search/?t=${encodeURIComponent(q)}&type=tracks&count=40`, { tempo: 7000 });
  return (Array.isArray(d) ? d : []).filter((x) => String(x.downloadable) === '1').map(deHearthis);
}

async function arquivo(q) {
  const busca = `collection:netlabels AND (${q.replace(/[()":]/g, ' ')}) AND mediatype:audio`;
  const d = await buscarJson(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(busca)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=licenseurl&fl[]=date&fl[]=subject&sort[]=publicdate+desc&rows=40&output=json`, { tempo: 8000 });
  return (d.response?.docs || []).map((x) => {
    const criador = Array.isArray(x.creator) ? x.creator[0] : x.creator;
    // "(P171) Artista - EP": o codigo de catalogo da netlabel sai do nome
    const f = separarFaixa(String(x.title || '').replace(/^\s*[([][A-Z0-9 ._-]{2,14}[)\]]\s*/i, ''), String(criador || ''));
    const lic = String(x.licenseurl || '').match(/licenses\/([a-z-]+)/);
    const assuntos = [].concat(x.subject || []).join(', ');
    return {
      artista: f.artista || String(criador || ''), titulo: f.titulo, versao: f.versao || undefined, generos: [], tags: assuntos,
      plataforma: 'Internet Archive', acesso: 'direto', url: 'https://archive.org/details/' + encodeURIComponent(x.identifier),
      capa: 'https://archive.org/services/img/' + encodeURIComponent(x.identifier),
      licenca: lic ? 'CC ' + lic[1].toUpperCase() : 'Creative Commons', data: String(x.date || '').slice(0, 10) || undefined,
      // assunto "mix"/"set"/"podcast" na netlabel e gravacao continua, nao faixa
      _continuo: /\b(mix|set|podcast|live)\b/i.test(assuntos)
    };
  });
}

export default async function handler(req, res) {
  const p = parametros(req);
  const genero = (p.get('genero') || '').toLowerCase();
  if (genero && !GENERO.test(genero)) return responder(res, 400, { erro: 'genero-invalido' });
  const q = curto(p.get('q'), 100) || (genero ? (MAPA_GENERO[genero]?.q || genero.replace(/-/g, ' ')) : '');
  if (q.length < 2) return responder(res, 400, { erro: 'sem-busca' });
  const fontes = [['Audius', audius], ['hearthis.at', hearthis], ['Internet Archive', arquivo]];
  const r = await Promise.allSettled(fontes.map(([, fn]) => fn(q)));
  const vistos = new Set(), achados = [];
  let recusados = 0;
  r.forEach((x, i) => {
    if (x.status !== 'fulfilled') return;
    const semGenero = fontes[i][0] === 'Internet Archive';
    for (const f of x.value) {
      if (!f.titulo || !f.artista || !f.acesso || !/^https:\/\//.test(f.url || '')) continue;
      const nota = qualificar(f, { exigirSinal: semGenero });
      if (f._continuo || !nota.ok) { recusados++; continue; }
      const k = chave(f);
      if (vistos.has(k)) continue;
      vistos.add(k);
      delete f._continuo; delete f.tags;
      if (genero && !f.generos.length) f.generos = [genero];
      f.eletronica = nota.nota;
      f.id = 'v' + Buffer.from(k).toString('base64url').slice(0, 14);
      achados.push(f);
    }
  });
  // mais parecido com o pedido primeiro; empate: mais eletronico, depois o mais novo
  achados.sort((a, b) => semelhanca(q, `${b.artista} ${b.titulo}`) - semelhanca(q, `${a.artista} ${a.titulo}`) || b.eletronica - a.eletronica || (b.data || '').localeCompare(a.data || ''));
  const fontesOk = fontes.filter((_, i) => r[i].status === 'fulfilled').map(([n]) => n);
  if (!fontesOk.length) return responder(res, 502, { erro: 'fontes-fora' });
  responder(res, 200, { q, fontes: fontesOk, recusados, achados: achados.slice(0, 80) }, { borda: 1800, navegador: 300 });
}
