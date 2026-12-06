// Rota e fisica. 1: a rota em cada meio metro contra o contorno de todas as formas, e as boias.
// 2 (node rota.cjs nav): navega da chegada a saida de cada hora com o cursor jogando o barco de um lado ao outro,
// e mede a menor distancia real do casco (popa, meio, proa) a qualquer forma, os choques e as boias esbarradas.
const { abrir } = require('./lib.cjs');
const FOL = `(x, z) => { let m = 1e9; for (const o of __bateira.obstaculos) { const dx = x - o.x, dz = z - o.z; let d; if (o.tipo === 1) d = Math.hypot(dx, dz) - o.r; else { const lx = Math.abs(dx * o.c - dz * o.s) - o.hx, lz = Math.abs(dx * o.s + dz * o.c) - o.hz; d = Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) + Math.min(Math.max(lx, lz), 0); } m = Math.min(m, d); } return m; }`;
(async () => {
  const nav = process.argv[2] === 'nav', W = 960, H = 540;
  const { b, p, erros } = await abrir('bateira/?teste&fixo', { width: W, height: H }); await p.waitForTimeout(800);
  const r = await p.evaluate((F) => { const fol = eval(F), B = __bateira, V = B.cam.position.constructor, q = { p: new V(), t: new V(), d: new V() };
    let pior = 1e9, onde = 0; const L = B.marcos[B.marcos.length - 1] + 30; for (let s = 0; s < L; s += 0.5) { B.em(s, q); const f = fol(q.p.x, q.p.z); if (f < pior) { pior = f; onde = s; } }
    return { ajustes: B.ajustes, obstaculos: B.obstaculos.length, folgaRota: +pior.toFixed(2), em: +onde.toFixed(1), folgaBoias: +Math.min(...B.pecas.boias.itens.map((i) => fol(i.f.ax, i.f.az))).toFixed(1) }; }, FOL);
  console.log('ROTA', JSON.stringify(r)); let ok = r.folgaRota >= 4 && r.folgaBoias >= 2;
  if (nav) {
    await p.evaluate(() => document.querySelector('#acoes button')?.click()); await p.waitForTimeout(500);
    await p.evaluate((F) => { const fol = eval(F); window.__fol = { min: 1e9, choques: 0, boias: 0, porHora: {} }; const B = __bateira, c = B.casco;
      const passo = () => { const h = B.estado.hora; for (const k of [-3.4, 0, 3.2]) { const f = fol(c.x + Math.sin(c.psi) * k, c.z - Math.cos(c.psi) * k); if (f < window.__fol.min) window.__fol.min = f; if (f < (window.__fol.porHora[h] ?? 1e9)) window.__fol.porHora[h] = +f.toFixed(2); } if (c.choque > 0.18) window.__fol.choques++; if (c.boia) window.__fol.boias++; requestAnimationFrame(passo); }; passo(); }, FOL);
    let k = 0;
    for (let h = 0; h < 10; h++) {
      await p.evaluate((h) => { __bateira.irPara(h); __bateira.por(__bateira.marcos[h] - 30); }, h);
      const t0 = Date.now(); while (Date.now() - t0 < 40000) { const e = await p.evaluate(() => __bateira.estado); if (e.fase === 'mira') break; k++; await p.mouse.move(W / 2 + Math.sin(k * 0.4) * W * 0.49, H / 2); await p.waitForTimeout(70); }
      await p.evaluate(() => __bateira.pular());
      // saida: 55 m depois da parada, com o cursor batendo de um lado a outro
      const fimH = await p.evaluate((h) => __bateira.marcos[h] + 70, h), t1 = Date.now(); while (Date.now() - t1 < 30000) { const e = await p.evaluate(() => __bateira.estado); if (e.s > fimH || e.fase !== 'deriva') break; k++; await p.mouse.move(W / 2 + Math.sign(Math.sin(k * 0.15)) * W * 0.49, H / 2); await p.waitForTimeout(70); }
    }
    const f = await p.evaluate(() => window.__fol); console.log('NAVEGANDO', JSON.stringify(f)); ok = ok && f.min > 0;
  }
  console.log(ok ? 'OK' : 'FALHOU'); console.log([...new Set(erros)].join('\n') || 'sem erros'); await b.close();
})();
