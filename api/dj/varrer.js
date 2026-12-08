// Varredura de downloads gratuitos na hora, em fontes com API publica e oficial:
// Audius (faixas que o artista liberou para baixar), Internet Archive (netlabels, Creative Commons)
// e hearthis.at (faixas com download liberado pelo artista).
// GET /api/dj/varrer?q=texto   ou   /api/dj/varrer?genero=minimal-techno

import { buscarJson, responder, parametros, curto } from '../_dj.js';
import { separarFaixa, chave, semelhanca } from '../../public/dj/inteligencia.js';

const GENERO = /^[a-z0-9-]{2,40}$/;
const textoGenero = (g) => g.replace(/-/g, ' ');

async function audius(q) {
  const d = await buscarJson(`https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=100&app_name=gigantera-dj`, { tempo: 7000 });
  return (d.data || [])
    .filter((x) => x.is_downloadable || x.download?.is_downloadable)
    .map((x) => {
      const f = separarFaixa(x.title || '', x.user?.name || '');
      return { artista: f.artista || x.user?.name || '', titulo: f.titulo, versao: f.versao || undefined, generos: x.genre ? [x.genre.toLowerCase().replace(/[^a-z0-9]+/g, '-')] : [], plataforma: 'Audius', acesso: 'pagina', url: 'https://audius.co' + x.permalink, duracao: x.duration || undefined, data: (x.release_date || x.created_at || '').slice(0, 10) || undefined };
    });
}

async function arquivo(q) {
  const busca = `collection:netlabels AND (${q.replace(/[()":]/g, ' ')}) AND mediatype:audio`;
  const d = await buscarJson(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(busca)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=licenseurl&fl[]=date&fl[]=subject&sort[]=publicdate+desc&rows=40&output=json`, { tempo: 8000 });
  return (d.response?.docs || []).map((x) => {
    const criador = Array.isArray(x.creator) ? x.creator[0] : x.creator;
    // "(P171) Artista - EP": o codigo de catalogo da netlabel sai do nome
    const f = separarFaixa(String(x.title || '').replace(/^\s*[([][A-Z0-9 ._-]{2,14}[)\]]\s*/i, ''), String(criador || ''));
    const lic = String(x.licenseurl || '').match(/licenses\/([a-z-]+)/);
    return { artista: f.artista || String(criador || ''), titulo: f.titulo, versao: f.versao || undefined, generos: [], plataforma: 'Internet Archive', acesso: 'direto', url: 'https://archive.org/details/' + encodeURIComponent(x.identifier), licenca: lic ? 'CC ' + lic[1].toUpperCase() : 'Creative Commons', data: String(x.date || '').slice(0, 10) || undefined };
  });
}

async function hearthis(q) {
  const d = await buscarJson(`https://api-v2.hearthis.at/search/?t=${encodeURIComponent(q)}&type=tracks&count=40`, { tempo: 7000 });
  return (Array.isArray(d) ? d : [])
    .filter((x) => String(x.downloadable) === '1')
    .map((x) => {
      const f = separarFaixa(x.title || '', x.user?.username || '');
      return { artista: f.artista || x.user?.username || '', titulo: f.titulo, versao: f.versao || undefined, generos: x.genre ? [String(x.genre).toLowerCase().replace(/[^a-z0-9]+/g, '-')] : [], plataforma: 'hearthis.at', acesso: 'pagina', url: x.permalink_url, duracao: +x.duration || undefined, data: String(x.release_date || x.created_at || '').slice(0, 10) || undefined };
    });
}

export default async function handler(req, res) {
  const p = parametros(req);
  const genero = (p.get('genero') || '').toLowerCase();
  if (genero && !GENERO.test(genero)) return responder(res, 400, { erro: 'genero-invalido' });
  const q = curto(p.get('q'), 100) || (genero ? textoGenero(genero) : '');
  if (q.length < 2) return responder(res, 400, { erro: 'sem-busca' });
  const fontes = [['Audius', audius], ['Internet Archive', arquivo], ['hearthis.at', hearthis]];
  const r = await Promise.allSettled(fontes.map(([, fn]) => fn(q)));
  const vistos = new Set(), achados = [];
  r.forEach((x) => {
    if (x.status !== 'fulfilled') return;
    for (const f of x.value) {
      if (!f.titulo || !f.artista || !/^https:\/\//.test(f.url || '')) continue;
      // so faixas: set gravado, podcast e mixtape nao sao para tocar no set de alguem
      if (f.duracao > 15 * 60 || /\b(podcast|mix\s*set|mixset|mixtape|dj\s*set|live\s*set|episode|ep\.?\s*\d+|radio\s*show|session\s*#?\d+|#\d+)\b|\bmix\b(?![^()]*\))/i.test(f.titulo + ' ' + (f.versao || ''))) continue;
      const k = chave(f);
      if (vistos.has(k)) continue;
      vistos.add(k);
      if (genero && !f.generos.length) f.generos = [genero];
      f.id = 'v' + Buffer.from(k).toString('base64url').slice(0, 14);
      achados.push(f);
    }
  });
  // mais parecido com o que foi pedido primeiro; depois os mais novos
  achados.sort((a, b) => semelhanca(q, `${b.artista} ${b.titulo}`) - semelhanca(q, `${a.artista} ${a.titulo}`) || (b.data || '').localeCompare(a.data || ''));
  const fontesOk = fontes.filter((_, i) => r[i].status === 'fulfilled').map(([n]) => n);
  if (!fontesOk.length) return responder(res, 502, { erro: 'fontes-fora' });
  responder(res, 200, { q, fontes: fontesOk, achados: achados.slice(0, 80) }, { borda: 1800, navegador: 300 });
}
