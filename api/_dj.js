// Utilidades das funcoes do estudio DJ. Arquivo com "_" na frente: a Vercel nao publica como rota.

export async function buscarJson(url, { tempo = 8000, cabecalhos = {} } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), tempo);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { accept: 'application/json', 'user-agent': 'GiganteraDJ/1.0 (+https://www.gigantera.xyz/dj)', ...cabecalhos } });
    if (!r.ok) { const e = new Error('http-' + r.status); e.status = r.status; throw e; }
    return await r.json();
  } finally { clearTimeout(t); }
}

/** responde JSON com cache na borda da Vercel (s-maxage) e no navegador (max-age) */
export function responder(res, status, corpo, { borda = 0, navegador = 0 } = {}) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('x-content-type-options', 'nosniff');
  res.setHeader('cache-control', status === 200 && borda ? `public, max-age=${navegador}, s-maxage=${borda}, stale-while-revalidate=${borda * 4}` : 'no-store');
  res.end(JSON.stringify(corpo));
}

export function parametros(req) {
  return new URL(req.url, 'http://local').searchParams;
}

export const curto = (s, n = 200) => String(s ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
