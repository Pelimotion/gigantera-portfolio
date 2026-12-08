// Faixas em alta agora por genero, em APIs publicas e gratuitas: Audius (trending da semana)
// e hearthis.at (populares da categoria). Tudo passa pelo qualificador de faixa eletronica
// e vem com previa tocavel; as que o artista liberou para baixar vem marcadas.
// GET /api/dj/tendencias?genero=techno[&gratis=1]

import { buscarJson, responder, parametros } from '../_dj.js';
import { chave } from '../../public/dj/inteligencia.js';
import { qualificar, slugGenero, MAPA_GENERO } from '../../public/dj/eletronica.js';
import { deAudius, deHearthis } from './varrer.js';

const GENERO = /^[a-z0-9-]{2,40}$/;
const DIA = 86400000;

async function audius(g) {
  const d = await buscarJson(`https://api.audius.co/v1/tracks/trending?genre=${encodeURIComponent(g)}&time=week&app_name=gigantera-dj`, { tempo: 7000 });
  return (d.data || []).map((x, i) => ({ ...deAudius(x), _pos: i }));
}
// busca por termo do subgenero ("acid", "minimal"), por popularidade: diferencia generos que o Audius nao tem
async function audiusTermo(q) {
  const d = await buscarJson(`https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&sort_method=popular&limit=50&app_name=gigantera-dj`, { tempo: 7000 });
  return (d.data || []).map((x, i) => ({ ...deAudius(x), _pos: i }));
}
// palavras que distinguem o subgenero (techno e house sozinhos nao distinguem nada)
const GENERICAS = new Set(['techno', 'house', 'tech']);
const marcas = (g) => MAPA_GENERO[g].q.split(' ').filter((w) => !GENERICAS.has(w));

// o hearthis e dominado por sets de 1 h: populares + novas (2 paginas) para sobrar faixa de verdade
async function hearthis(cat) {
  const pags = [['popular', 1], ['new', 1], ['new', 2]];
  const r = await Promise.allSettled(pags.map(([t, p]) => buscarJson(`https://api-v2.hearthis.at/feed/?type=${t}&page=${p}&count=20&category=${encodeURIComponent(cat)}`, { tempo: 7000 })));
  if (!r.some((x) => x.status === 'fulfilled')) throw new Error('hearthis');
  return r.flatMap((x, j) => x.status === 'fulfilled' && Array.isArray(x.value) ? x.value.map((y, i) => ({ ...deHearthis(y), _pos: j * 20 + i })) : []);
}

/** sinal de tendencia: posicao na lista da fonte, engajamento e frescor */
function calor(f) {
  const dias = f.data ? Math.max(0, (Date.now() - Date.parse(f.data)) / DIA) : 60;
  const engaj = Math.log10(1 + (f.favoritos || 0) * 4 + (f.plays || 0) / 10);
  return engaj + 2 / (1 + f._pos / 10) + 1.5 / (1 + dias / 14);
}

export default async function handler(req, res) {
  const p = parametros(req);
  const genero = (p.get('genero') || 'techno').toLowerCase();
  const soGratis = p.get('gratis') === '1';
  if (!GENERO.test(genero) || !MAPA_GENERO[genero]) return responder(res, 400, { erro: 'genero-invalido' });
  const m = MAPA_GENERO[genero];
  const tarefas = [...m.audius.map((g) => ['Audius', () => audius(g)]), ...m.hearthis.map((c) => ['hearthis.at', () => hearthis(c)])];
  const chaves = marcas(genero);
  if (chaves.length) tarefas.push(['Audius', () => audiusTermo(m.q)]);
  // genero declarado no Audius precisa ser um dos generos de origem (tira dubstep do dub techno, dnb do minimal)
  const permitidos = new Set(m.audius.map(slugGenero));
  const afim = chaves.length ? new RegExp('\\b(' + chaves.join('|') + ')\\b', 'i') : null;
  const r = await Promise.allSettled(tarefas.map(([, fn]) => fn()));
  const vistos = new Set(), faixas = [];
  let recusadas = 0;
  for (const x of r) {
    if (x.status !== 'fulfilled') continue;
    for (const f of x.value) {
      if (!f.titulo || !f.artista || !f.previa || !/^https:\/\//.test(f.url || '')) continue;
      if (soGratis && !f.acesso) continue;
      if (f.plataforma === 'Audius' && !f.generos.some((g) => permitidos.has(g))) { recusadas++; continue; }
      const q = qualificar(f);
      if (!q.ok) { recusadas++; continue; }
      const k = chave(f);
      if (vistos.has(k)) continue;
      vistos.add(k);
      f.eletronica = q.nota;
      // faixa que cita o subgenero (titulo, tags, genero) sobe: e o que o DJ daquele genero procura
      f.afinidade = afim ? afim.test(`${f.titulo} ${f.versao || ''} ${f.tags || ''} ${f.generos.join(' ')}`) : true;
      f.calor = Math.round((calor(f) + (afim && f.afinidade ? 2.5 : 0)) * 100) / 100;
      delete f.tags; delete f._pos;
      f.id = 't' + Buffer.from(k).toString('base64url').slice(0, 14);
      faixas.push(f);
    }
  }
  const fontes = [...new Set(tarefas.filter((_, i) => r[i].status === 'fulfilled').map(([n]) => n))];
  if (!fontes.length) return responder(res, 502, { erro: 'fontes-fora' });
  faixas.sort((a, b) => b.calor - a.calor);
  // variedade: no maximo 2 faixas por artista
  const porArtista = new Map();
  const lista = faixas.filter((f) => { const a = f.artista.toLowerCase(); const n = (porArtista.get(a) || 0) + 1; porArtista.set(a, n); return n <= 2; });
  responder(res, 200, { genero, fontes, recusadas, faixas: lista.slice(0, 60) }, { borda: 1800, navegador: 300 });
}
