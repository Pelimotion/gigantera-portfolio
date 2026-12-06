/**
 * PEGADAS: o contorno de cada forma na linha d'agua, no sistema local da forma
 * (x de lado, z positivo na direcao da parada, de onde a bateira olha). E o que a rota contorna e o casco respeita.
 * Os barcos da procissao e as caixas que boiam no Chiado moram aqui, sorteados com a propria semente:
 * a malha (suportes.ts) e a colisao leem as mesmas posicoes.
 */
/** solto: aponta o item de PROCISSAO ou CAIXAS que a rota pode afastar do canal */
export type Pegada = { tipo: 'caixa'; x: number; z: number; hx: number; hz: number; a?: number } | { tipo: 'roda'; x: number; z: number; r: number; solto?: { x: number; z: number } };

let sem = 0x5eed;
const rnd = () => { sem = (sem * 1664525 + 1013904223) >>> 0; return sem / 4294967296; };
const entre = (a: number, b: number) => a + rnd() * (b - a);
const caixa = (x: number, z: number, hx: number, hz: number, a = 0): Pegada => ({ tipo: 'caixa', x, z, hx, hz, a });
const roda = (x: number, z: number, r: number, solto?: { x: number; z: number }): Pegada => ({ tipo: 'roda', x, z, r, solto });

/** os barquinhos da procissao: dos dois lados, nunca na frente da parada */
export const PROCISSAO = Array.from({ length: 16 }, () => { const l = rnd() < 0.5 ? -1 : 1; return { x: l * entre(13, 50), z: entre(-46, 12), giro: entre(-0.8, 0.8) }; });
/** caixas de som que boiam em volta da pilha do Chiado */
export const CAIXAS = Array.from({ length: 26 }, () => { const l = rnd() < 0.5 ? -1 : 1; return { x: l * entre(9, 18), y: entre(-0.9, 0.4), z: entre(-8, 6), rx: rnd(), ry: rnd() * 6, rz: rnd() }; });

export const PEGADAS: Record<string, Pegada[]> = {
  // o casco atravessado e a vela que desce ate perto da agua
  vela: [caixa(-1, -0.8, 10.4, 3.2)],
  // tetrapodes espalhados na base e o rochedo atras
  pedra: [caixa(0, -3, 19.5, 5.8), caixa(0, -13, 16.5, 7.6)],
  // a balsa de conteineres e as pernas dos guindastes
  cais: [caixa(0, -4, 17.2, 6.2), ...[-16, -24, 18].flatMap((x) => [roda(x, -8, 0.9), roda(x + 7, -16, 0.9)])],
  // o farol na pedra; a cerracao nao tem corpo
  cerracao: [roda(-24, -20, 2.8)],
  procissao: [caixa(0, -1, 9.8, 2.8), ...PROCISSAO.map((b) => roda(b.x, b.z, 3.4, b))],
  rede: [caixa(0, -1.3, 9, 3.4), roda(-14, -9, 0.7), roda(15, -10, 0.7)],
  // o casco grande, girado, com o bojo que abre acima da agua
  casco: [caixa(1.5 - 23 * Math.sin(0.5), 1 - 23 * Math.cos(0.5), 9, 23.6, 0.5)],
  torre: [caixa(0, -3.2, 8.8, 5.8)],
  lanco: [caixa(0, -1.3, 11, 4.2)],
  tubos: [caixa(0, -2.2, 8.6, 3.2), ...CAIXAS.map((c) => roda(c.x, c.z, 1.6, c))]
};
