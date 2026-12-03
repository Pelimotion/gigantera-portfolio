#!/usr/bin/env node
/** npm run dossie : regrava public/dossie/gigantera-portfolio-{pt,en}.pdf a partir do acervo e dos textos. Precisa de playwright-core e Chromium. */
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createRequire } from 'node:module'; import { dossie } from './paginas.mjs';
const R = path.resolve(import.meta.dirname, '..'), req = createRequire(import.meta.url), ler = (p) => JSON.parse(fs.readFileSync(path.join(R, p), 'utf8'));
const { chromium } = req(process.env.PW_CORE || '/Volumes/PLM_SSD_01/Dev/apps/Aura Motion Design System/node_modules/playwright-core');
const acervo = ler('src/data/acervo.json'), textos = ler('src/data/textos.json'), PUB = path.join(R, 'public'), TIPO = { '.css': 'text/css', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png' };
const s = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), g = /^\/(pt|en)$/.exec(u)?.[1]; if (g) { r.setHeader('content-type', 'text/html; charset=utf-8'); return r.end(dossie(acervo, textos, g)); }
  const f = path.join(PUB, path.normalize(u)); if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', TIPO[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1');
await new Promise((ok) => s.once('listening', ok)); fs.mkdirSync(path.join(PUB, 'dossie'), { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/Applications/Chromium.app/Contents/MacOS/Chromium' });
for (const g of ['pt', 'en']) {
  const p = await b.newPage(), falhas = []; p.on('requestfailed', (x) => falhas.push(x.url())); p.on('response', (x) => { if (x.status() >= 400) falhas.push(`${x.status()} ${x.url()}`); });
  await p.goto(`http://127.0.0.1:${s.address().port}/${g}`, { waitUntil: 'networkidle' });
  // imagem de PDF: JPEG na medida da pagina, para o arquivo caber num formulario de edital
  await p.evaluate(async () => { for (const im of document.images) { const bl = await (await fetch(im.src)).blob(), bm = await createImageBitmap(bl), k = Math.min(1, 1300 / Math.max(bm.width, bm.height)), c = document.createElement('canvas'); c.width = bm.width * k; c.height = bm.height * k; c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height); im.src = c.toDataURL('image/jpeg', 0.84); await im.decode(); } await document.fonts.ready; });
  const estouro = await p.evaluate(() => [...document.querySelectorAll('section')].filter((x) => x.scrollHeight > x.clientHeight + 2).map((x) => x.innerText.slice(0, 40)));
  const arq = path.join(PUB, 'dossie', `gigantera-portfolio-${g}.pdf`); await p.pdf({ path: arq, preferCSSPageSize: true, printBackground: true });
  console.log(path.basename(arq), (fs.statSync(arq).size / 1e6).toFixed(1) + ' MB', falhas.length ? 'FALHAS ' + falhas.join(' ') : '', estouro.length ? 'ESTOUROU: ' + estouro.join(' | ') : ''); await p.close();
}
await b.close(); s.close();
