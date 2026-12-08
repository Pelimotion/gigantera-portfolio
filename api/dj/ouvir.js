// Identifica as faixas de um set do YouTube OUVINDO o audio, por impressao digital (tipo Shazam).
// Usa o File Scanning do ACRCloud: ele mesmo busca o audio do link, varre o set inteiro em janelas
// de 10 s ("traverse") e devolve cada faixa com o minuto em que tocou. Nada de audio passa por aqui.
//
// POST /api/dj/ouvir?url=<link do YouTube>  -> { id, estado }   (reaproveita se o video ja foi ouvido)
// GET  /api/dj/ouvir?id=<id>                -> { estado: 'ouvindo'|'pronto'|'nada'|'erro', faixas }
// GET  /api/dj/ouvir                        -> { ativo: true|false }  (o site esconde o botao se false)
//
// Variaveis na Vercel: ACR_TOKEN (token da Console API), ACR_CONTAINER (id do container de File Scanning),
// ACR_REGION (eu-west-1 | us-west-2 | ap-southeast-1), ACR_LIMITE_DIA (sets novos por dia, padrao 40).

import { buscarJson, responder, parametros, curto } from '../_dj.js';
import { separarFaixa, chave } from '../../public/dj/inteligencia.js';

const cfg = () => ({
  token: process.env.ACR_TOKEN, container: process.env.ACR_CONTAINER,
  regiao: /^(eu-west-1|us-west-2|ap-southeast-1)$/.test(process.env.ACR_REGION || '') ? process.env.ACR_REGION : 'eu-west-1',
  limite: Math.max(1, Number(process.env.ACR_LIMITE_DIA) || 40)
});
const base = (c) => `https://api-${c.regiao}.acrcloud.com/api/fs-containers/${encodeURIComponent(c.container)}/files`;
const cab = (c) => ({ authorization: 'Bearer ' + c.token });

export function idDoYoutube(texto) {
  let u;
  try { u = new URL(String(texto || '').trim()); } catch { return null; }
  const h = u.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (h === 'youtu.be') id = u.pathname.slice(1);
  else if (h === 'youtube.com') id = u.searchParams.get('v') || (u.pathname.match(/\/(?:live|shorts|embed)\/([\w-]{11})/) || [])[1];
  id = (id || '').slice(0, 11);
  return /^[\w-]{11}$/.test(id) ? id : null;
}

const ESTADO = { 0: 'ouvindo', 1: 'pronto', '-1': 'nada', '-2': 'erro', '-3': 'erro' };
const hms = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };

/** resultados do ACRCloud para a tracklist: junta janelas seguidas da mesma faixa, ordena pelo tempo */
export function tracklistDoAcr(musica) {
  const porFaixa = new Map();
  for (const m of musica || []) {
    const r = m.result || {};
    if (!r.title) continue;
    const artista = (r.artists || []).map((a) => a.name).filter(Boolean).join(', ');
    const f = separarFaixa(`${artista} - ${r.title}`);
    const k = r.acrid || chave(f);
    const inicio = Number(m.offset) || (r.play_offset_ms ? r.play_offset_ms / 1000 : 0);
    const dur = Number(m.played_duration) || 10;
    const atual = porFaixa.get(k);
    if (atual) {
      atual.inicio = Math.min(atual.inicio, inicio);
      atual.tocou += dur;
      atual.nota = Math.max(atual.nota, Number(r.score) || 0);
    } else {
      porFaixa.set(k, {
        artista: f.artista || artista, titulo: f.titulo || r.title, versao: f.versao || '', label: r.label || '',
        inicio, tocou: dur, nota: Number(r.score) || 0,
        isrc: r.external_ids?.isrc || null,
        deezer: r.external_metadata?.deezer?.track?.id || null,
        youtube: r.external_metadata?.youtube?.vid || null,
        lancamento: r.release_date || null
      });
    }
  }
  return [...porFaixa.values()]
    // uma janela solta de 10 s com nota baixa costuma ser engano
    .filter((f) => f.tocou >= 20 || f.nota >= 80)
    .sort((a, b) => a.inicio - b.inicio)
    .map((f, i) => ({ posicao: i + 1, tempo: hms(f.inicio), segundos: Math.round(f.inicio), artista: f.artista, titulo: f.titulo, versao: f.versao, label: f.label, nota: f.nota, tocou: Math.round(f.tocou), isrc: f.isrc, deezer: f.deezer, lancamento: f.lancamento, ouvida: true }));
}

async function acr(c, url, op = {}) {
  const r = await fetch(url, { method: op.metodo || 'GET', headers: { ...cab(c), accept: 'application/json', ...(op.corpo ? { 'content-type': 'application/json' } : {}) }, body: op.corpo ? JSON.stringify(op.corpo) : undefined, signal: AbortSignal.timeout(9000) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error('acr-' + r.status), { status: r.status, d });
  return d;
}

export default async function handler(req, res) {
  const c = cfg();
  const p = parametros(req);
  if (req.method === 'GET' && !p.get('id')) return responder(res, 200, { ativo: !!(c.token && c.container) }, { borda: 300, navegador: 60 });
  if (!c.token || !c.container) return responder(res, 503, { erro: 'nao-configurado' });

  try {
    if (req.method === 'POST') {
      const vid = idDoYoutube(curto(p.get('url'), 500));
      if (!vid) return responder(res, 400, { erro: 'so-youtube' });
      const nome = 'yt:' + vid;
      // o mesmo video ja foi ouvido (por qualquer pessoa): reaproveita, sem pagar de novo
      const ja = await acr(c, `${base(c)}?search=${encodeURIComponent(nome)}&per_page=5`);
      const achado = (ja.data || []).find((f) => f.name === nome && f.state >= 0);
      if (achado) return responder(res, 200, { id: achado.id, estado: ESTADO[achado.state] || 'ouvindo', reaproveitado: true });
      // limite diario de sets novos: o site e publico e cada set ouvido custa
      const hoje = new Date().toISOString().slice(0, 10);
      const recentes = await acr(c, `${base(c)}?per_page=100&page=1`);
      const deHoje = (recentes.data || []).filter((f) => String(f.created_at || '').slice(0, 10) === hoje).length;
      if (deHoje >= c.limite) return responder(res, 429, { erro: 'limite' });
      const novo = await acr(c, base(c), { metodo: 'POST', corpo: { data_type: 'platforms', url: 'https://www.youtube.com/watch?v=' + vid, name: nome } });
      return responder(res, 200, { id: novo.data?.id, estado: 'ouvindo' });
    }
    const id = curto(p.get('id'), 64);
    if (!/^[\w-]{8,64}$/.test(id)) return responder(res, 400, { erro: 'id-invalido' });
    const d = await acr(c, `${base(c)}/${encodeURIComponent(id)}`);
    const f = Array.isArray(d.data) ? d.data[0] : d.data;
    if (!f) return responder(res, 404, { erro: 'nao-achou' });
    const estado = ESTADO[f.state] || 'ouvindo';
    if (estado !== 'pronto') return responder(res, 200, { estado, duracao: f.duration || null });
    const faixas = tracklistDoAcr(f.results?.music);
    // pronto nao muda mais: pode guardar na borda
    responder(res, 200, { estado: faixas.length ? 'pronto' : 'nada', duracao: f.duration || null, faixas }, { borda: 86400, navegador: 3600 });
  } catch (e) {
    const s = e.status === 401 || e.status === 403 ? 503 : 502;
    responder(res, s, { erro: s === 503 ? 'nao-configurado' : 'acr-fora' });
  }
}
