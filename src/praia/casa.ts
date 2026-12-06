/**
 * O RANCHO E AS CANOAS da praia, feitos de caixas e de um casco torneado. So geometria: a luz e as cores ficam no shader.
 *
 * O rancho de pesca e a galeria: barraco de tabua em pe, cinza de maresia, esteio roliço nos cantos, porta e janela
 * pintadas de azul, telha capa e canal. Entre uma tabua e outra fica a fresta, e por ela escapa a luz branca de dentro.
 * A meia-agua da frente esta sendo refeita (caibro e ripa a mostra, telhas empilhadas na areia, uma escada encostada):
 * por ela se ve o branco de dentro, com as obras em paineis, o trilho de luz e o banco.
 *
 * Unidades: as do chao da praia (a tela tem pouco mais de 1 de altura). Origem no centro da planta, y para cima,
 * x ao comprido (+x a empena do lado do mar), z para a frente (+z olha para quem chega).
 */
type V3 = [number, number, number];
type Cel = [number, number, number, number];

/** materiais (o shader decide a cor de 1, 2, 4, 5, 6, 7, 9; os outros usam a cor do vertice) */
export const MAT = { cor: 0, cal: 1, telha: 2, madeira: 3, obra: 4, lume: 5, janela: 6, piso: 7, casco: 8, tabua: 9 } as const;

const L = 0.44, D = 0.27, Hw = 0.13, Hr = 0.105, t = 0.009, o = 0.035;
export const CASA = {
  L, D, Hw, Hr, t, o,
  /** largura de uma tabua da parede: as frestas ficam nos multiplos dela (o chao usa a mesma conta para as listras de luz) */
  tabua: 0.017,
  porta: { x: 0.1, w: 0.062, h: 0.104 },
  janela: { x: -0.11, w: 0.058, y0: 0.054, y1: 0.104 },
  /** a parte da meia-agua da frente que ja tem telha (do lado do mar) */
  telhaFrente: 0.12,
  alturaObra: 0.078,
  /** os paineis de pe no meio da sala, em zigue-zague como as vitrines da galeria 3D (y e o centro, z a face) */
  obras: [{ x: -0.15, y: 0.064, z: -0.03 }, { x: -0.05, y: 0.064, z: 0.012 }, { x: 0.05, y: 0.064, z: -0.03 }, { x: 0.15, y: 0.064, z: 0.012 }],
};
/** largura e altura de uma obra na parede, para caber no vao entre as outras */
export const medidaObra = (asp: number): [number, number] => { const h = CASA.alturaObra, w = h * asp; return w > 0.082 ? [0.082, 0.082 / asp] : [w, h]; };

const soma = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const esc = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export class Malha {
  d: number[] = [];
  v(p: V3, n: V3, c: V3, uv: [number, number], mat: number, k: number) { this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], uv[0], uv[1], mat, k); }
  quad(a: V3, b: V3, c: V3, d: V3, n: V3, cor: V3, mat: number, k = 0, uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    this.v(a, n, cor, uv[0], mat, k); this.v(b, n, cor, uv[1], mat, k); this.v(c, n, cor, uv[2], mat, k);
    this.v(a, n, cor, uv[0], mat, k); this.v(c, n, cor, uv[2], mat, k); this.v(d, n, cor, uv[3], mat, k);
  }
  /** caixa orientada: centro, tres eixos (unitarios) e meias medidas. As uv de cada face sao as medidas locais, em unidades do mundo */
  caixa(c: V3, ex: V3, ey: V3, ez: V3, h: V3, cor: V3, mat: number, k = 0, sem = '') {
    const E = [ex, ey, ez], nomes = 'xyz';
    for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
      if (sem.includes((s > 0 ? '+' : '-') + nomes[a])) continue;
      const b = (a + 1) % 3, q = (a + 2) % 3, n = esc(E[a], s), cf = soma(c, esc(E[a], s * h[a]));
      const P = (i: number, j: number): V3 => soma(soma(cf, esc(E[b], i * h[b])), esc(E[q], j * h[q]));
      // uv: o eixo x (ou z, nas faces de x) primeiro
      const [ub, uq] = a === 0 ? [h[2], h[1]] : a === 1 ? [h[0], h[2]] : [h[0], h[1]];
      const uv = (i: number, j: number): [number, number] => (a === 0 ? [j * ub, i * uq] : a === 1 ? [j * ub, i * uq] : [i * ub, j * uq]);
      this.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), n, cor, mat, k, [uv(-1, -1), uv(1, -1), uv(1, 1), uv(-1, 1)]);
    }
  }
  /** caixa alinhada aos eixos, por dois cantos */
  bloco(a: V3, b: V3, cor: V3, mat: number, k = 0, sem = '') { this.caixa(esc(soma(a, b), 0.5), [1, 0, 0], [0, 1, 0], [0, 0, 1], [Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, Math.abs(b[2] - a[2]) / 2], cor, mat, k, sem); }
  /** viga de um ponto a outro, com secao (largura no eixo `lado`, altura no resto) */
  viga(a: V3, b: V3, larg: number, alt: number, cor: V3, mat: number, lado: V3 = [1, 0, 0]) {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(...d), ez = unit(d); let ey = unit(cruz(ez, lado)); if (ey[1] < 0) ey = esc(ey, -1); const ex = cruz(ey, ez);
    this.caixa(esc(soma(a, b), 0.5), ex, ey, ez, [larg / 2, alt / 2, len / 2], cor, mat);
  }
  tri(a: V3, b: V3, c: V3, n: V3, cor: V3, mat: number) { this.v(a, n, cor, [0, 0], mat, 0); this.v(b, n, cor, [1, 0], mat, 0); this.v(c, n, cor, [0, 1], mat, 0); }
}

const BRANCO: V3 = [1, 1, 1], AZUL: V3 = [0.15, 0.36, 0.52], AZUL2: V3 = [0.2, 0.44, 0.5], CAIBRO: V3 = [0.46, 0.33, 0.22], ESCURO: V3 = [0.12, 0.12, 0.13], TELHA: V3 = [0.66, 0.36, 0.22];

export function montarCasa(obras: { asp: number; cel: Cel }[]): Malha {
  const m = new Malha(), x0 = -L / 2, x1 = L / 2, zf = D / 2, zb = -D / 2, P = CASA.porta, J = CASA.janela;
  // ---- paredes de tabua. A da frente tem a porta e a janela
  const TB = MAT.tabua, cT: V3 = [0.5, 0.46, 0.4];
  m.bloco([x0, 0, zb], [x1, Hw, zb + t], cT, TB);
  m.bloco([x0, 0, zb + t], [x0 + t, Hw, zf - t], cT, TB); m.bloco([x1 - t, 0, zb + t], [x1, Hw, zf - t], cT, TB);
  const fz0 = zf - t, jx0 = J.x - J.w / 2, jx1 = J.x + J.w / 2, px0 = P.x - P.w / 2, px1 = P.x + P.w / 2;
  m.bloco([x0, 0, fz0], [jx0, Hw, zf], cT, TB); m.bloco([jx0, 0, fz0], [jx1, J.y0, zf], cT, TB); m.bloco([jx0, J.y1, fz0], [jx1, Hw, zf], cT, TB);
  m.bloco([jx1, 0, fz0], [px0, Hw, zf], cT, TB); m.bloco([px0, P.h, fz0], [px1, Hw, zf], cT, TB); m.bloco([px1, 0, fz0], [x1, Hw, zf], cT, TB);
  // empenas: o triangulo de tabua ate a cumeeira, por fora e por dentro
  for (const s of [-1, 1]) for (const xx of [s * L / 2, s * (L / 2 - t)]) { const n: V3 = [xx === s * L / 2 ? s : -s, 0, 0]; m.tri([xx, Hw, zb], [xx, Hw, zf], [xx, Hw + Hr - 0.004, 0], n, cT, TB); }
  // esteios rolicos nos quatro cantos
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.bloco([sx * L / 2 - 0.0065, 0, sz * D / 2 - 0.0065], [sx * L / 2 + 0.0065, Hw + 0.006, sz * D / 2 + 0.0065], [0.3, 0.24, 0.19], MAT.madeira);
  // ---- porta aberta para fora, marco azul; janela com as duas folhas abertas
  const mz = zf + 0.003;
  m.bloco([px0 - 0.005, 0, fz0 - 0.001], [px0, P.h + 0.005, mz], AZUL, MAT.madeira); m.bloco([px1, 0, fz0 - 0.001], [px1 + 0.005, P.h + 0.005, mz], AZUL, MAT.madeira); m.bloco([px0 - 0.005, P.h, fz0 - 0.001], [px1 + 0.005, P.h + 0.006, mz], AZUL, MAT.madeira);
  { const fi = 1.25, dir: V3 = [-Math.cos(fi), 0, Math.sin(fi)], h: V3 = [px1, 0, zf]; m.caixa(soma(soma(h, esc(dir, P.w / 2)), [0, P.h / 2, 0]), dir, [0, 1, 0], cruz(dir, [0, 1, 0]), [P.w / 2 - 0.002, P.h / 2 - 0.002, 0.003], AZUL, MAT.madeira); }
  m.bloco([jx0 - 0.005, J.y0 - 0.005, fz0 - 0.001], [jx1 + 0.005, J.y0, mz + 0.004], AZUL2, MAT.madeira); m.bloco([jx0 - 0.005, J.y1, fz0 - 0.001], [jx1 + 0.005, J.y1 + 0.005, mz], AZUL2, MAT.madeira);
  m.bloco([jx0 - 0.005, J.y0, fz0 - 0.001], [jx0, J.y1, mz], AZUL2, MAT.madeira); m.bloco([jx1, J.y0, fz0 - 0.001], [jx1 + 0.005, J.y1, mz], AZUL2, MAT.madeira);
  for (const s of [-1, 1]) { const fi = 1.35, dir: V3 = [s * Math.cos(fi), 0, Math.sin(fi)], h: V3 = [s < 0 ? jx0 - 0.005 : jx1 + 0.005, (J.y0 + J.y1) / 2, zf + 0.001]; m.caixa(soma(h, esc(dir, J.w / 4)), dir, [0, 1, 0], cruz(dir, [0, 1, 0]), [J.w / 4, (J.y1 - J.y0) / 2, 0.0025], AZUL2, MAT.madeira); }
  // a janela da empena do mar, que acende de noite (luz branca)
  m.quad([x1 + 0.0015, 0.062, -0.022], [x1 + 0.0015, 0.062, 0.022], [x1 + 0.0015, 0.1, 0.022], [x1 + 0.0015, 0.1, -0.022], [1, 0, 0], BRANCO, MAT.janela);
  m.bloco([x1, 0.058, -0.026], [x1 + 0.004, 0.062, 0.026], AZUL2, MAT.madeira); m.bloco([x1, 0.1, -0.026], [x1 + 0.004, 0.104, 0.026], AZUL2, MAT.madeira); m.bloco([x1, 0.062, -0.026], [x1 + 0.004, 0.1, -0.022], AZUL2, MAT.madeira); m.bloco([x1, 0.062, 0.022], [x1 + 0.004, 0.1, 0.026], AZUL2, MAT.madeira);
  // uma tabua grossa de degrau na frente da porta
  m.bloco([px0 - 0.012, 0, zf], [px1 + 0.012, 0.006, zf + 0.026], [0.46, 0.38, 0.3], MAT.madeira);

  // ---- dentro: piso, trilho de luz, banco, as obras e as plaquinhas
  m.bloco([x0 + t, 0, zb + t], [x1 - t, 0.004, zf - t], BRANCO, MAT.piso);
  m.bloco([x0 + 0.04, 0.04, zb + t + 0.01], [x0 + 0.08, 0.044, zb + t + 0.014], BRANCO, MAT.cor);
  m.bloco([x0 + 0.03, Hw + 0.026, -0.03], [x1 - 0.03, Hw + 0.03, -0.026], ESCURO, MAT.cor);
  obras.forEach((ob, i) => {
    const o2 = CASA.obras[i]; if (!o2) return; const [w, h] = medidaObra(ob.asp), z = o2.z, [u0, v0, cw, ch] = ob.cel, a = w / 2, b = h / 2;
    m.quad([o2.x - a, o2.y - b, z], [o2.x + a, o2.y - b, z], [o2.x + a, o2.y + b, z], [o2.x - a, o2.y + b, z], [0, 0, 1], BRANCO, MAT.obra, i, [[u0, v0 + ch], [u0 + cw, v0 + ch], [u0 + cw, v0], [u0, v0]]);
    // o painel: borda escura e corpo fino; um pe, a plaquinha no chao, o foco no trilho
    m.bloco([o2.x - a - 0.003, o2.y - b - 0.003, z - 0.007], [o2.x + a + 0.003, o2.y + b + 0.003, z - 0.0004], [0.82, 0.81, 0.78], MAT.cor);
    m.bloco([o2.x - 0.004, 0.004, z - 0.006], [o2.x + 0.004, o2.y - b, z - 0.002], [0.3, 0.3, 0.3], MAT.cor);
    m.bloco([o2.x - 0.016, 0.004, z - 0.012], [o2.x + 0.016, 0.007, z + 0.004], [0.86, 0.85, 0.82], MAT.cor);
    m.bloco([o2.x + a - 0.014, 0.004, z + 0.01], [o2.x + a, 0.008, z + 0.018], [0.95, 0.94, 0.9], MAT.cor);
    m.viga([o2.x, Hw + 0.026, -0.028], [o2.x, Hw + 0.008, z + 0.02], 0.007, 0.007, ESCURO, MAT.cor);
  });

  // ---- telhado. A linha de cima dos caibros vai da cumeeira ao beiral
  const tg = Hr / (D / 2), R: V3 = [0, Hw + Hr, 0], Eb: V3 = [0, Hw - o * tg, -(D / 2 + o)], Ef: V3 = [0, Hw - o * tg, D / 2 + o];
  const ladoDe = (E: V3) => { const uz = unit([E[0] - R[0], E[1] - R[1], E[2] - R[2]]); let n = unit(cruz([1, 0, 0], uz)); if (n[1] < 0) n = esc(n, -1); return { uz, n, len: Math.hypot(E[1] - R[1], E[2] - R[2]) }; };
  const B = ladoDe(Eb), F = ladoDe(Ef), xa = L / 2 - CASA.telhaFrente, th = 0.009;
  // atras: toda telhada
  m.caixa(soma(soma(esc(soma(R, Eb), 0.5), esc(B.n, th / 2)), [0, 0, 0]), [1, 0, 0], B.n, B.uz, [L / 2 + o, th / 2, B.len / 2], TELHA, MAT.telha);
  // na frente: telha so do lado do mar; o resto e caibro e ripa
  m.caixa(soma(soma(esc(soma(R, Ef), 0.5), esc(F.n, th / 2)), [(xa + L / 2 + o) / 2, 0, 0]), [1, 0, 0], F.n, F.uz, [(L / 2 + o - xa) / 2, th / 2, F.len / 2], TELHA, MAT.telha);
  const rw = 0.007, rh = 0.01;
  for (let x = -L / 2 - o + 0.004; x < xa - 0.01; x += 0.056) { const a: V3 = soma([x, R[1], R[2]], esc(F.n, -rh / 2)), b: V3 = soma([x, Ef[1], Ef[2]], esc(F.n, -rh / 2)); m.viga(a, b, rw, rh, CAIBRO, MAT.madeira); }
  for (const f of [0.3, 0.62, 0.9]) { const c = soma(soma(R, esc([0, Ef[1] - R[1], Ef[2] - R[2]], f)), esc(F.n, 0.0025)); m.caixa([(-L / 2 - o + xa) / 2, c[1], c[2]], [1, 0, 0], F.n, F.uz, [(xa + L / 2 + o) / 2, 0.0022, 0.0035], [0.56, 0.42, 0.28], MAT.madeira); }
  // umas telhas soltas nas ripas, como quem parou o servico no meio
  for (const [x, f] of [[xa - 0.03, 0.9], [xa - 0.03, 0.62], [xa - 0.06, 0.9]] as [number, number][]) { const c = soma(soma(R, esc([0, Ef[1] - R[1], Ef[2] - R[2]], f)), esc(F.n, 0.007)); m.caixa([x, c[1], c[2]], [1, 0, 0], F.n, F.uz, [0.0095, 0.004, 0.016], TELHA, MAT.telha); }
  // cumeeira, frechais, tesouras das empenas
  m.viga([-L / 2 - o, R[1] - 0.006, 0], [L / 2 + o, R[1] - 0.006, 0], 0.012, 0.012, CAIBRO, MAT.madeira, [0, 0, 1]);
  m.caixa([(xa + L / 2 + o) / 2, R[1] + th * 0.9, 0], [1, 0, 0], unit([0, 1, 1]), unit([0, -1, 1]), [(L / 2 + o - xa) / 2, 0.008, 0.008], TELHA, MAT.telha);
  for (const z of [zf - t / 2, zb + t / 2]) m.bloco([x0 - 0.004, Hw, z - t / 2 - 0.002], [x1 + 0.004, Hw + 0.008, z + t / 2 + 0.002], CAIBRO, MAT.madeira);
  for (const s of [-1, 1]) for (const E of [Eb, Ef]) { const x = s * (L / 2 + o - 0.003); m.viga([x, R[1] + 0.002, 0], [x, E[1] + 0.002, E[2]], 0.006, 0.016, [0.4, 0.29, 0.19], MAT.madeira); }

  // ---- obra em andamento: telhas empilhadas na areia e uma escada encostada no beiral
  for (let k = 0; k < 5; k++) m.caixa([x0 - 0.045, 0.004 + k * 0.0075, zf - 0.03 + (k % 2) * 0.002], [Math.cos(k * 0.2), 0, Math.sin(k * 0.2)], [0, 1, 0], [-Math.sin(k * 0.2), 0, Math.cos(k * 0.2)], [0.02, 0.0035, 0.012], TELHA, MAT.telha);
  for (let k = 0; k < 3; k++) m.caixa([x0 - 0.075, 0.004 + k * 0.0075, zf - 0.015], [0, 0, 1], [0, 1, 0], [-1, 0, 0], [0.02, 0.0035, 0.012], TELHA, MAT.telha);
  { const ex = -0.03, pe: V3 = [ex, 0, zf + 0.085], topo: V3 = [ex, Hw + 0.012, zf + o - 0.004]; for (const s of [-1, 1]) m.viga(soma(pe, [s * 0.014, 0, 0]), soma(topo, [s * 0.014, 0, 0]), 0.004, 0.004, [0.62, 0.5, 0.36], MAT.madeira);
    for (let k = 1; k < 7; k++) { const f = k / 7, c: V3 = [ex, pe[1] + (topo[1] - pe[1]) * f, pe[2] + (topo[2] - pe[2]) * f]; m.bloco([c[0] - 0.014, c[1] - 0.0015, c[2] - 0.0015], [c[0] + 0.014, c[1] + 0.0015, c[2] + 0.0015], [0.62, 0.5, 0.36], MAT.madeira); } }
  return m;
}

/** canoa caicara de um pau so: casco torneado, borda azul, fundo cor de zarcao, dois bancos. A bateira leva a lamparina na popa */
/**
 * A bateira do mar, como as de Itajai e Bombinhas: tabua de quina viva, fundo chato, bico na proa e popa cortada.
 * Proa em -x (onde fica a lamparina), espelho em +x. Mesma planta da Bateira (src/bateira/suportes.ts), sem three.
 */
function montarBateira(noMar: boolean): Malha {
  const m = new Malha(), Lc = 0.3, B = 0.036, H = 0.024, N = 26, dy = noMar ? 0 : -0.012; // na areia desce ate encostar nos roletes
  const borda = (u: number) => { if (u < 0.56) { const x = u / 0.56; return 1 - Math.pow(1 - x, 1.75); } const x = (u - 0.56) / 0.44; return 1 - 0.2 * x * x; };
  const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const sec = (i: number) => { const u = i / N, wg = B * borda(u), wb = wg * 0.68 * ss(0, 0.22, u), fundo = 0.002 + 0.012 * Math.pow(Math.max(0, (0.34 - u) / 0.34), 2.1), topo = H + 0.012 * Math.pow(Math.max(0, 1 - u / 0.5), 2.3); const x = -Lc / 2 + u * Lc; return { x, xt: x - 0.009 * Math.pow(Math.max(0, 1 - u / 0.16), 2), wg, wb, fundo: fundo + dy, topo: topo + dy }; };
  const fora: V3 = [0.86, 0.85, 0.79], faixa: V3 = [0.08, 0.26, 0.5], fundoC: V3 = [0.42, 0.14, 0.09], dentro: V3 = [0.4, 0.53, 0.5];
  const tri = (a: V3, b: V3, c: V3, cor: V3, mat: number, ext: V3) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; if (n[0] * ext[0] + n[1] * ext[1] + n[2] * ext[2] < 0) n = [-n[0], -n[1], -n[2]]; for (const p of [a, b, c]) m.v(p, n, cor, [0, 0], mat, 0); };
  const qd = (a: V3, b: V3, c: V3, d: V3, cor: V3, mat: number, ext: V3) => { tri(a, b, c, cor, mat, ext); tri(a, c, d, cor, mat, ext); };
  const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  for (let i = 0; i < N; i++) {
    const A = sec(i), C = sec(i + 1);
    for (const l of [1, -1]) {
      const qa: V3 = [A.x, A.fundo, l * A.wb], qc: V3 = [C.x, C.fundo, l * C.wb], ta: V3 = [A.xt, A.topo, l * A.wg], tc: V3 = [C.xt, C.topo, l * C.wg];
      // costado por fora em tres faixas: tinta de fundo, o claro do costado, a faixa da borda
      const ks = [0, 0.3, 0.8, 1], cs = [fundoC, fora, faixa];
      for (let k = 0; k < 3; k++) qd(lerp3(qa, ta, ks[k]), lerp3(qc, tc, ks[k]), lerp3(qc, tc, ks[k + 1]), lerp3(qa, ta, ks[k + 1]), cs[k], MAT.casco, [0, 0, l]);
      // por dentro, um pouco para dentro
      const di = (p: V3): V3 => [p[0], p[1] + 0.0015, p[2] * 0.9];
      qd(di(qa), di(qc), di(tc), di(ta), dentro, MAT.casco, [0, 0, -l]);
      // a borda de cima
      qd(ta, tc, di(tc), di(ta), [0.3, 0.2, 0.12], MAT.madeira, [0, 1, 0]);
    }
    // fundo por fora e o assoalho por dentro
    qd([A.x, A.fundo, -A.wb], [C.x, C.fundo, -C.wb], [C.x, C.fundo, C.wb], [A.x, A.fundo, A.wb], fundoC, MAT.casco, [0, -1, 0]);
    qd([A.x, A.fundo + 0.0018, -A.wb * 0.9], [C.x, C.fundo + 0.0018, -C.wb * 0.9], [C.x, C.fundo + 0.0018, C.wb * 0.9], [A.x, A.fundo + 0.0018, A.wb * 0.9], [0.34, 0.26, 0.17], MAT.madeira, [0, 1, 0]);
  }
  // espelho de popa
  { const S = sec(N), c: V3 = [S.x, (S.topo + S.fundo) / 2, 0], pts: V3[] = [[S.x, S.topo, -S.wg], [S.x, S.fundo, -S.wb], [S.x, S.fundo, S.wb], [S.x, S.topo, S.wg]]; for (let k = 0; k < 3; k++) tri(c, pts[k], pts[k + 1], fora, MAT.casco, [1, 0, 0]); tri(c, pts[3], pts[0], fora, MAT.casco, [1, 0, 0]); }
  // bancos
  for (const u of [0.32, 0.6, 0.9]) { const S = sec(Math.round(u * N)), y = S.topo - 0.006; m.bloco([S.x - 0.006, y - 0.002, -S.wg * 0.86], [S.x + 0.006, y + 0.0015, S.wg * 0.86], [0.5, 0.38, 0.25], MAT.madeira); }
  // na areia: puxada sobre dois roletes, sem ninguem
  if (!noMar) { for (const x of [-0.08, 0.07]) m.viga([x, -0.016, -0.05], [x, -0.016, 0.05], 0.012, 0.012, [0.5, 0.42, 0.32], MAT.madeira, [1, 0, 0]); return m; }
  // poste e lamparina na proa, o pescador de chapeu sentado no banco da popa
  m.bloco([-0.132, H, -0.0015], [-0.128, H + 0.045, 0.0015], [0.3, 0.24, 0.18], MAT.madeira);
  m.bloco([-0.135, H + 0.044, -0.005], [-0.125, H + 0.055, 0.005], BRANCO, MAT.lume);
  m.bloco([0.085, H - 0.006, -0.009], [0.105, H + 0.018, 0.009], [0.16, 0.2, 0.24], MAT.cor);
  m.bloco([0.09, H + 0.018, -0.0055], [0.1, H + 0.029, 0.0055], [0.36, 0.25, 0.18], MAT.cor);
  m.bloco([0.083, H + 0.028, -0.012], [0.107, H + 0.031, 0.012], [0.74, 0.64, 0.42], MAT.cor);
  return m;
}
export function montarCanoa(lampada = false): Malha {
  return montarBateira(lampada);
}
