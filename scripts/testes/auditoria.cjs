// auditoria de interface em 5 tamanhos: alvos de toque (24 px no mouse, 44 no dedo), texto abaixo de 12 px, estouro
const { pw, CHROMIUM } = require('./lib.cjs');
const PORTA = process.env.PORTA || 5199;
const VPS = [['d1440', { width: 1440, height: 810 }, {}], ['d1024', { width: 1024, height: 640 }, {}], ['m390', { width: 390, height: 844 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['m320', { width: 320, height: 568 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['paisagem', { width: 844, height: 390 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]];
const medir = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
  const alvos = [...document.querySelectorAll('a[href],button,[role=button],input,select,summary')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.id || e.tagName).trim().slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) }; });
  const miudo = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const t = n.textContent.trim(); if (t.length < 3) continue; const e = n.parentElement; if (!e || !vis(e) || /SCRIPT|STYLE|NOSCRIPT/.test(e.tagName)) continue; const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 12) miudo.push(`${fs}px "${t.slice(0, 26)}"`); }
  const fora = [...document.querySelectorAll('body *')].filter((e) => { if (!vis(e)) return false; const r = e.getBoundingClientRect(); return (r.right > innerWidth + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed' && !e.closest('canvas'); }).slice(0, 4).map((e) => e.tagName + '.' + e.className);
  return { alvos, miudo: [...new Set(miudo)], estouro: document.documentElement.scrollWidth - innerWidth, fora };
};
(async () => {
  const b = await pw.chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
  const PAGS = [['praia', '', 3500], ['galeria-entrada', 'galeria/', 5500], ['bateira-abertura', 'bateira/?teste', 0]];
  for (const [nome, vp, opt] of VPS) for (const [pn, q, esp] of PAGS) {
    const c = await b.newContext({ viewport: vp, ...opt }), p = await c.newPage(); await p.goto(`http://localhost:${PORTA}/${q}`);
    if (pn === 'bateira-abertura') await p.waitForFunction(() => !document.querySelector('#acoes')?.hidden, null, { timeout: 90000 }); await p.waitForTimeout(esp || 900);
    const r = await p.evaluate(medir); const toque = opt.hasTouch ? 44 : 24;
    const pequenos = r.alvos.filter((a) => a.h < toque || a.w < toque).map((a) => `${a.t}(${a.w}x${a.h})`);
    console.log(`\n[${nome}] ${pn}: ${r.alvos.length} alvos, estouro ${r.estouro}${r.fora.length ? ', FORA ' + r.fora : ''}`);
    if (pequenos.length) console.log('  alvos < ' + toque + 'px:', pequenos.join(' | '));
    if (r.miudo.length) console.log('  texto < 12px:', r.miudo.join(' | '));
    await c.close();
  }
  await b.close();
})();
