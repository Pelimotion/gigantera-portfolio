// Utilitarios de teste dos filmes. Rode com o servidor no ar (PORTA, padrao 5199) e SAIDA=pasta para as imagens.
const path = require('path'), os = require('os');
const PW = process.env.PW_CORE || '/Volumes/PLM_SSD_01/Dev/apps/Aura Motion Design System/node_modules/playwright-core';
const pw = require(PW);
exports.pw = pw;
exports.saida = (n) => path.join(process.env.SAIDA || os.tmpdir(), n);
exports.url = (q = '') => `http://localhost:${process.env.PORTA || 5199}/${q}`;
exports.CHROMIUM = '/Applications/Chromium.app/Contents/MacOS/Chromium';
exports.abrir = async (q = '', vp = { width: 1440, height: 810 }, opt = {}) => {
  const b = await pw.chromium.launch({ executablePath: exports.CHROMIUM, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const c = await b.newContext({ viewport: vp, ...opt }); const p = await c.newPage(); const erros = [];
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) erros.push(m.type() + ': ' + m.text().slice(0, 600)); });
  p.on('pageerror', (e) => erros.push('PAGEERR ' + e.message));
  p.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText || '')) erros.push('REQ ' + r.url() + ' ' + r.failure()?.errorText); });
  await p.goto(exports.url(q));
  await p.waitForFunction(() => !document.querySelector('#acoes')?.hidden || document.querySelector('#hud')?.hidden === false, null, { timeout: 60000 });
  return { b, p, erros };
};
exports.est = (p) => p.evaluate(() => __bateira.estado);
exports.ate = async (p, f, ms = 25000) => { const t = Date.now(); while (Date.now() - t < ms) { const e = await exports.est(p); if (f(e)) return e; await p.waitForTimeout(80); } console.log('TEMPO', JSON.stringify(await exports.est(p))); return null; };
/** folha de contato */
exports.folha = (fotos, nome, c = 4, larg = 2000) => { const { execSync } = require('child_process'); c = Math.min(c, fotos.length); execSync(`ffmpeg -v error -y ${fotos.map((x) => '-i ' + x).join(' ')} -filter_complex "${fotos.map((_, k) => '[' + k + ']').join('')}xstack=inputs=${fotos.length}:layout=${fotos.map((_, k) => { const x = k % c, y = Math.floor(k / c); return (x ? Array(x).fill('w0').join('+') : '0') + '_' + (y ? Array(y).fill('h0').join('+') : '0'); }).join('|')},scale=${larg}:-1" ${nome}`); console.log('folha:', nome); };
