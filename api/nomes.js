// Os nomes na areia: cada noite termina com um nome escrito na areia, e todos os nomes ficam, juntos, num mosaico.
// GET  /api/nomes                       -> { total, nomes: [{ i, d | s, dia }] }  (os mais recentes primeiro, ate 3000)
// POST /api/nomes  { d } ou { s }       -> { i, total }   d: traco do dedo (base64), s: nome digitado
// DELETE /api/nomes?i=<id>  x-chave     -> esconde um nome (moderacao do Felipe, chave em NOMES_CHAVE)
//
// Guarda so o traco ou o texto e o dia. Nada de IP: o limite por pessoa usa um resumo do IP que expira em um dia.
// Banco: Upstash Redis pela API REST (instalado pela Vercel: KV_REST_API_URL/TOKEN ou UPSTASH_REDIS_REST_URL/TOKEN).
// Sem banco, responde { semBanco: true } e o site guarda o nome so no aparelho.

import { createHash } from 'node:crypto';
import { responder, parametros } from './_dj.js';

const LISTA = 'nomes:lista', OCULTOS = 'nomes:ocultos', TOTAL = 'nomes:total', MAX_LISTA = 50000, MOSTRA = 3000, POR_DIA = 6;

function banco() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL, token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}
async function redis(b, comandos) {
  const r = await fetch(`${b.url}/pipeline`, { method: 'POST', headers: { authorization: `Bearer ${b.token}`, 'content-type': 'application/json' }, body: JSON.stringify(comandos) });
  if (!r.ok) throw new Error('redis-' + r.status);
  const out = await r.json(); for (const x of out) if (x.error) throw new Error('redis: ' + x.error);
  return out.map((x) => x.result);
}

/** o traco: para cada risco, n (1..255) e n pares (x, y) de 0 a 254. Volta os bytes validados, ou null */
export function validarTraco(b64) {
  if (typeof b64 !== 'string' || b64.length > 4000 || !/^[A-Za-z0-9+/=]+$/.test(b64)) return null;
  const by = Buffer.from(b64, 'base64'); if (by.length < 5 || by.length > 2400) return null;
  let k = 0, pontos = 0, riscos = 0;
  while (k < by.length) { const n = by[k++]; if (!n || k + n * 2 > by.length) return null; for (let j = 0; j < n * 2; j++) if (by[k + j] > 254) return null; k += n * 2; pontos += n; riscos++; }
  return pontos >= 4 && riscos <= 60 ? by.toString('base64') : null;
}

// palavras que nao entram. Curtas: so a palavra inteira (Paulo e Rolando passam). Longas: em qualquer lugar.
const INTEIRAS = new Set(['cu', 'pau', 'pica', 'rola', 'puta', 'puto', 'fdp', 'vsf', 'pqp', 'tnc', 'merda', 'bosta', 'viado', 'corno', 'foda', 'foder', 'xota', 'cuzao', 'vadia', 'fuck', 'shit', 'cunt', 'dick', 'cock', 'pussy', 'bitch', 'whore', 'slut', 'fag', 'kkk', 'nazi', 'nazista', 'macaco', 'macaca']);
const DENTRO = ['caralh', 'buceta', 'piroca', 'porra', 'arromba', 'xoxota', 'vagabund', 'fuck', 'nigg', 'fagg', 'hitler', 'retardad'];
export function limparTexto(s) {
  if (typeof s !== 'string') return null;
  const t = s.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (t.length < 1 || t.length > 28 || !/^[\p{L}\p{M}' .-]+$/u.test(t)) return null;
  const base = t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/@/g, 'a');
  const junto = base.replace(/[^a-z]/g, '');
  if (base.split(/[^a-z]+/).some((w) => INTEIRAS.has(w)) || DENTRO.some((w) => junto.includes(w))) return null;
  return t;
}

async function corpo(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  let raw = ''; for await (const c of req) { raw += c; if (raw.length > 8000) break; }
  try { return JSON.parse(raw || '{}'); } catch { return {}; }
}
const resumoIp = (req) => createHash('sha256').update(String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() + (process.env.NOMES_SAL || 'gigantera-areia')).digest('hex').slice(0, 20);

export default async function handler(req, res) {
  const b = banco();
  if (req.method === 'GET') {
    if (!b) return responder(res, 200, { semBanco: true, total: 0, nomes: [] }, { borda: 60, navegador: 30 });
    try {
      const [lista, ocultos, total] = await redis(b, [['LRANGE', LISTA, 0, MOSTRA - 1], ['SMEMBERS', OCULTOS], ['GET', TOTAL]]);
      const fora = new Set(ocultos || []), nomes = [];
      for (const x of lista || []) { try { const o = JSON.parse(x); if (!fora.has(o.i)) nomes.push(o); } catch { /* registro estragado: pula */ } }
      return responder(res, 200, { total: Number(total) || nomes.length, nomes }, { borda: 20, navegador: 10 });
    } catch { return responder(res, 502, { erro: 'banco' }); }
  }
  if (req.method === 'POST') {
    if (!b) return responder(res, 200, { semBanco: true });
    const c = await corpo(req), d = c.d ? validarTraco(c.d) : null, s = !d && c.s ? limparTexto(c.s) : null;
    if (!d && !s) return responder(res, 400, { erro: c.s ? 'nome-recusado' : 'traco-invalido' });
    try {
      const chave = `nomes:ip:${resumoIp(req)}:${new Date().toISOString().slice(0, 10)}`;
      const [n] = await redis(b, [['INCR', chave], ['EXPIRE', chave, 90000]]);
      if (n > POR_DIA) return responder(res, 429, { erro: 'limite' });
      const i = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), dia = new Date().toISOString().slice(0, 10);
      const reg = JSON.stringify(d ? { i, d, dia } : { i, s, dia });
      const [, , total] = await redis(b, [['LPUSH', LISTA, reg], ['LTRIM', LISTA, 0, MAX_LISTA - 1], ['INCR', TOTAL]]);
      return responder(res, 200, { i, total });
    } catch { return responder(res, 502, { erro: 'banco' }); }
  }
  if (req.method === 'DELETE') {
    const p = parametros(req), i = String(p.get('i') || '').slice(0, 40);
    if (!b || !process.env.NOMES_CHAVE || req.headers['x-chave'] !== process.env.NOMES_CHAVE) return responder(res, 403, { erro: 'chave' });
    if (!i) return responder(res, 400, { erro: 'id' });
    try { await redis(b, [['SADD', OCULTOS, i]]); return responder(res, 200, { ok: true }); } catch { return responder(res, 502, { erro: 'banco' }); }
  }
  res.setHeader('allow', 'GET, POST, DELETE'); return responder(res, 405, { erro: 'metodo' });
}
