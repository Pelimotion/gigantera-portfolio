// Moderacao do mosaico de nomes (/api/nomes). Desenha os nomes recentes num HTML local e esconde os que nao devem ficar.
//   node scripts/nomes.mjs ver [n]            -> grava nomes.html (abre no navegador) com os n mais recentes e o id de cada um
//   NOMES_CHAVE=... node scripts/nomes.mjs ocultar <id> [id...]
// SITE=http://localhost:5195 para testar no servidor local.
import fs from 'node:fs';
const SITE = process.env.SITE || 'https://gigantera.xyz', [cmd, ...args] = process.argv.slice(2);

if (cmd === 'ver') {
  const n = +(args[0] || 200), r = await fetch(`${SITE}/api/nomes`), d = await r.json();
  if (d.semBanco) { console.log('sem banco ligado na Vercel (ver docs/NOMES.md)'); process.exit(0); }
  const itens = (d.nomes || []).slice(0, n).map((x) => `<figure><canvas data-d="${x.d || ''}" data-s="${(x.s || '').replace(/"/g, '&quot;')}" width="220" height="110"></canvas><figcaption>${x.i} · ${x.dia || ''}</figcaption></figure>`).join('');
  fs.writeFileSync('nomes.html', `<!doctype html><meta charset=utf-8><title>nomes</title><style>body{background:#06121b;color:#9fd;font:12px ui-monospace,monospace;display:flex;flex-wrap:wrap;gap:10px;padding:16px}figure{margin:0;background:#0b1d29;padding:6px}canvas{display:block}</style><p style="width:100%">total ${d.total}. Para esconder: NOMES_CHAVE=... node scripts/nomes.mjs ocultar &lt;id&gt;</p>${itens}<script>for(const c of document.querySelectorAll('canvas')){const x=c.getContext('2d');x.strokeStyle=x.fillStyle='#7ef';x.lineWidth=2.5;x.lineCap=x.lineJoin='round';if(c.dataset.s){x.font='italic 30px Georgia';x.textAlign='center';x.fillText(c.dataset.s,110,65);continue}const b=atob(c.dataset.d);let k=0;while(k<b.length){const n=b.charCodeAt(k++);x.beginPath();for(let j=0;j<n;j++){const px=b.charCodeAt(k++)/254*220,py=b.charCodeAt(k++)/254*220-55;j?x.lineTo(px,py):x.moveTo(px,py)}x.stroke()}}</script>`);
  console.log(`nomes.html: ${Math.min(n, (d.nomes || []).length)} de ${d.total}`);
} else if (cmd === 'ocultar') {
  if (!process.env.NOMES_CHAVE) { console.log('falta NOMES_CHAVE'); process.exit(1); }
  for (const i of args) { const r = await fetch(`${SITE}/api/nomes?i=${encodeURIComponent(i)}`, { method: 'DELETE', headers: { 'x-chave': process.env.NOMES_CHAVE } }); console.log(i, r.status, await r.text()); }
} else console.log('uso: node scripts/nomes.mjs ver [n] | ocultar <id>...');
