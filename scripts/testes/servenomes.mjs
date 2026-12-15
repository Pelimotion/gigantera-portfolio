// Servidor de teste: serve o dist da branch e /api/nomes com um Redis falso em memoria (o mesmo protocolo REST do Upstash).
// node scripts/testes/servenomes.mjs dist 5195 [semente]   semente: quantos nomes de teste por na praia antes (tracos sinteticos, so para medir)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [dist, porta, semente] = [process.argv[2], +process.argv[3], +(process.argv[4] || 0)];
const db = new Map();
const redisFalso = http.createServer(async (req, res) => {
  let raw = ''; for await (const c of req) raw += c; const cmds = JSON.parse(raw || '[]'); const out = [];
  for (const [c, k, ...a] of cmds) {
    const C = c.toUpperCase(); let r = null;
    if (C === 'LPUSH') { const l = db.get(k) || []; l.unshift(...a); db.set(k, l); r = l.length; }
    else if (C === 'LTRIM') { const l = db.get(k) || []; db.set(k, l.slice(+a[0], +a[1] + 1)); r = 'OK'; }
    else if (C === 'LRANGE') r = (db.get(k) || []).slice(+a[0], +a[1] + 1);
    else if (C === 'INCR') { r = (+(db.get(k) || 0)) + 1; db.set(k, String(r)); }
    else if (C === 'EXPIRE') r = 1; else if (C === 'GET') r = db.get(k) ?? null;
    else if (C === 'SADD') { const s = db.get(k) || new Set(); a.forEach((x) => s.add(x)); db.set(k, s); r = a.length; }
    else if (C === 'SMEMBERS') r = [...(db.get(k) || [])];
    out.push({ result: r });
  }
  res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(out));
}).listen(porta + 1000);
process.env.KV_REST_API_URL = `http://localhost:${porta + 1000}`; process.env.KV_REST_API_TOKEN = 'teste'; process.env.NOMES_CHAVE = 'chave-teste';
const { default: nomes } = await import(new URL('../../api/nomes.js', import.meta.url).href);
// semente: rabiscos com cara de assinatura (ondas e lacos), so para ver o mosaico cheio
if (semente) {
  const l = []; for (let n = 0; n < semente; n++) { const by = []; const riscos = 1 + (n % 3); for (let r = 0; r < riscos; r++) { const pts = 20 + ((n * 7 + r * 13) % 30); by.push(pts); for (let j = 0; j < pts; j++) { const t = j / pts; by.push(Math.round(40 + t * 170 + r * 10), Math.round(127 + Math.sin(t * (8 + (n % 5)) + r) * (25 + (n % 4) * 8))); } } l.push(JSON.stringify({ i: 's' + n, d: Buffer.from(by).toString('base64'), dia: '2026-12-01' })); }
  db.set('nomes:lista', l); db.set('nomes:total', String(semente));
}
const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon' };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/nomes') { res.status = (c) => { res.statusCode = c; return res; }; return nomes(req, res); }
  let f = path.join(dist, decodeURIComponent(u.pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.statusCode = 404; return res.end('nao'); }
  res.setHeader('content-type', tipos[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(res);
}).listen(porta, () => console.log('pronto', porta));
