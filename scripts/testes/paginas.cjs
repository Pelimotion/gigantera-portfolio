// Paginas de obra, sobre, ingles e 404: estouro, contraste, imagens, hreflang e links internos. node scripts/testes/paginas.cjs
const { pw, saida, url, CHROMIUM, folha } = require('./lib.cjs');
(async () => {
  const b = await pw.chromium.launch({ executablePath: CHROMIUM, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const mapa = await (await fetch(url('sitemap.xml'))).text(), rotas = [...mapa.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1].slice(1)), vistos = new Map(), f = []; let falhas = 0;
  const diz = (...a) => { falhas++; console.log('FALHA', ...a); };
  const raiz = await (await fetch(url(''))).text(); // o preview do Vite devolve a raiz no lugar de 404
  if (rotas.length < 10) diz('sitemap curto', rotas.length);
  for (const r of [...rotas, 'en/', '404.html']) for (const vp of [{ width: 360, height: 740 }, { width: 1440, height: 900 }]) {
    const c = await b.newContext({ viewport: vp }), p = await c.newPage(), er = []; p.on('pageerror', (e) => er.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') er.push(m.text().slice(0, 160)); }); p.on('response', (x) => { if (x.status() >= 400 && !/favicon/.test(x.url())) er.push(x.status() + ' ' + x.url()); });
    await p.goto(url(r), { waitUntil: 'load' }); await p.waitForTimeout(250);
    const d = await p.evaluate(() => {
      const lum = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }, rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
      const fundo = (e) => { for (; e; e = e.parentElement) { const k = rgb(getComputedStyle(e).backgroundColor); if (k.length && (k[3] ?? 1) > 0.9) return k; } return [255, 255, 255]; };
      const baixo = []; if (/^\/(obras|sobre|404|en\/(works|about))/.test(location.pathname)) for (const e of document.querySelectorAll('p,a,h1,h2,h3,dt,dd,li,span,figcaption,button')) { if (!e.offsetParent || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue; const a = lum(rgb(getComputedStyle(e).color)), k = lum(fundo(e)), x = (Math.max(a, k) + 0.05) / (Math.min(a, k) + 0.05); if (x < 4.5) baixo.push(x.toFixed(1) + ' ' + e.textContent.trim().slice(0, 30)); }
      return { estouro: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll('h1').length, lang: document.documentElement.lang, titulo: document.title, desc: document.querySelector('meta[name=description]')?.content.length, semAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length, quebradas: [...document.images].filter((i) => i.getAttribute('src') && i.complete && !i.naturalWidth && i.loading !== 'lazy').map((i) => i.src), baixo, hrefs: [...document.querySelectorAll('a[href]')].map((a) => a.href), alt: [...document.querySelectorAll('link[hreflang]')].map((l) => l.href), traco: /[\u2013\u2014]/.test(document.body.innerText), ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { JSON.parse(s.textContent); return 1; } catch { return 0; } }) };
    });
    const n = '/' + r + ' ' + vp.width; if (d.estouro > 0) diz(n, 'estouro', d.estouro); if (d.h1 !== 1 && r !== 'galeria/' && r !== 'bateira/') diz(n, 'h1', d.h1); if (!d.titulo || (!d.desc && r !== '404.html')) diz(n, 'titulo/descricao', d.titulo, d.desc); if (d.semAlt) diz(n, 'sem alt', d.semAlt); if (d.quebradas.length) diz(n, 'imagem', d.quebradas); if (d.baixo.length) diz(n, 'contraste', d.baixo.slice(0, 6)); if (d.traco) diz(n, 'travessao no texto'); if (d.ld.includes(0)) diz(n, 'json-ld'); if (er.length) diz(n, [...new Set(er)].slice(0, 4)); if (/^en\//.test(r) !== (d.lang === 'en')) diz(n, 'lang', d.lang);
    for (const h of [...d.hrefs, ...d.alt]) if (!vistos.has(h)) vistos.set(h, n);
    if (vp.width === 360 && /(obras\/$|sobre|en\/$|obras\/espinhaco-mockup|404)/.test(r)) { const s = saida(`pg-${f.length}.png`); await p.screenshot({ path: s }); f.push(s); }
    await c.close();
  }
  for (const [h, n] of vistos) { const u = new URL(h); if (!/^http/.test(u.protocol)) continue; if (/gigantera\.(xyz|com)|localhost/.test(u.host)) { const x = await fetch(url(u.pathname.slice(1) + u.search)); const engano = u.pathname !== '/' && /html/.test(x.headers.get('content-type') || '') && (await x.text()) === raiz; if (x.status >= 400 || engano) diz('link', u.pathname, engano ? 'cai na raiz' : x.status, 'em', n); } }
  console.log(rotas.length, 'rotas', vistos.size, 'enderecos', falhas ? falhas + ' falhas' : 'tudo certo'); if (f.length) folha(f, saida('paginas.jpg'), 4, 1800); await b.close(); process.exit(falhas ? 1 : 0);
})();
