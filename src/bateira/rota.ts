/**
 * Rota da bateira: pontos de parada ao longo da costa. A terra fica a oeste (-x), o mar aberto a leste (+x).
 * Depois de cada parada a bateira contorna a forma pelo lado de dentro: a saida e montada e conferida contra o
 * contorno da forma na linha d'agua (pegadas.ts) ate a rota inteira passar com folga. Antes ela atravessava as obras.
 */
import * as THREE from 'three';
import { HORAS } from './roteiro';
import { PEGADAS, type Pegada } from './pegadas';
import { noMundo, folgaEm, type Obst } from './fisica';

export const PASSO = 128;
/** meia boca da bateira mais o que o piloto quer de agua entre ela e qualquer coisa */
export const MARGEM = 4.5;
const CIMA = new THREE.Vector3(0, 1, 0), ANG = THREE.MathUtils.degToRad(17);
const paradas3 = HORAS.map((h, i) => new THREE.Vector3(h.x, 0, -PASSO * (i + 1) + 20));
export interface Ponto { p: THREE.Vector3; t: THREE.Vector3; d: THREE.Vector3 }
export const novoPonto = (): Ponto => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), d: new THREE.Vector3() });
type Base = { parada: THREE.Vector3; frente: THREE.Vector3; centro: THREE.Vector3; giro: number };

function montar(sai: number[]) {
  const pts: THREE.Vector3[] = [new THREE.Vector3(-14, 0, 36), new THREE.Vector3(-8, 0, 6)];
  HORAS.forEach((h, i) => {
    const p = paradas3[i], k = sai[i]; pts.push(p.clone().add(new THREE.Vector3(0, 0, 22)), p.clone());
    // sem forma, a saida de sempre; com forma, primeiro vira para longe dela, depois passa ao largo
    if (!h.suporte) pts.push(p.clone().add(new THREE.Vector3(-h.lado * 7, 0, -26)));
    else pts.push(p.clone().add(new THREE.Vector3(-h.lado * (2.5 + k * 0.55), 0, -10)), p.clone().add(new THREE.Vector3(-h.lado * (7 + k), 0, -30 - k * 0.25)));
  });
  const curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curva.arcLengthDivisions = 3000;
  const C = curva.getLength(), N = Math.ceil(C * 2), P: THREE.Vector3[] = [], T: THREE.Vector3[] = [];
  for (let i = 0; i <= N; i++) { P.push(curva.getPointAt(i / N)); T.push(curva.getTangentAt(i / N).setY(0).normalize()); }
  const marcos = paradas3.map((l) => { let b = 0, md = 1e9; for (let i = 0; i <= N; i++) { const q = P[i].distanceToSquared(l); if (q < md) { md = q; b = i; } } return (b / N) * C; });
  const pontoEm = (s: number, a: Ponto) => { const f = THREE.MathUtils.clamp(s / C, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i; a.p.lerpVectors(P[i], P[i + 1], k); a.t.lerpVectors(T[i], T[i + 1], k).normalize(); a.d.crossVectors(a.t, CIMA).normalize(); return a; };
  /**
   * base de cada forma: centro na agua e direcao que olha para a parada. A direcao vem da chegada (e da saida de
   * sempre), nao da curva: assim alargar a saida nao gira a forma para dentro do caminho
   */
  const bases: Base[] = HORAS.map((h, i) => {
    const p = paradas3[i], t = new THREE.Vector3(-h.lado * 7, 0, -48).normalize(), d = new THREE.Vector3().crossVectors(t, CIMA).normalize(), ang = ANG * h.lado;
    const frente = t.multiplyScalar(Math.cos(ang)).addScaledVector(d, Math.sin(ang)).normalize();
    return { parada: p.clone(), frente, centro: p.clone().addScaledVector(frente, h.dist), giro: Math.atan2(-frente.x, -frente.z) };
  });
  // o que esta no mar: o contorno de cada forma e a pedra do vigia, cada um com a hora a que pertence
  const obst: (Obst & { hora: number; solto?: { x: number; z: number }; pg?: Pegada })[] = [];
  HORAS.forEach((h, i) => {
    if (!h.suporte) return; const B = bases[i];
    for (const pg of PEGADAS[h.suporte] || []) obst.push({ ...noMundo(pg, B.centro.x, B.centro.z, B.giro), hora: i, solto: pg.tipo === 'roda' ? pg.solto : undefined, pg });
    if (h.vigia) { const v = B.centro.clone().addScaledVector(new THREE.Vector3(-B.frente.z, 0, B.frente.x), h.lado * 21).addScaledVector(B.frente, -1); obst.push({ ...noMundo({ tipo: 'roda', x: 0, z: 0, r: 3.9 }, v.x, v.z, 0), hora: i }); }
  });
  return { C, N, P, T, marcos, pontoEm, bases, obst };
}

// monta, confere a folga em cada metro, e alarga a saida da hora cuja forma ficou perto demais
const sai = HORAS.map(() => 0); let R = montar(sai); export const AJUSTES: number[] = sai;
for (let volta = 0; volta < 40; volta++) {
  const ruins = new Set<number>(), q = novoPonto();
  for (let s = 0; s < R.C; s += 1) {
    R.pontoEm(s, q); let pior = 1e9, dono = -1;
    for (const o of R.obst) { if (o.solto || Math.hypot(q.p.x - o.x, q.p.z - o.z) - o.raio > MARGEM) continue; const d = folgaEm([o], q.p.x, q.p.z); if (d < pior) { pior = d; dono = o.hora; } }
    // so a saida e ajustada: na chegada a rota vem por tras da parada, longe da forma
    if (pior < MARGEM && dono >= 0 && s > R.marcos[dono] - 2) ruins.add(dono);
  }
  if (!ruins.size) break;
  ruins.forEach((i) => (sai[i] += 1.5)); R = montar(sai);
}

// o que boia solto (barquinhos da procissao, caixas do Chiado) sai do canal: afasta para o lado de fora ate dar folga
{
  const q = novoPonto(), perto = (x: number, z: number) => { let m = 1e9; for (let s = 0; s < R.C; s += 1) { R.pontoEm(s, q); m = Math.min(m, Math.hypot(q.p.x - x, q.p.z - z)); } return m; };
  for (const o of R.obst) {
    if (!o.solto || !o.pg || o.pg.tipo !== 'roda') continue; const B = R.bases[o.hora];
    for (let k = 0; k < 30 && perto(o.x, o.z) - o.r < MARGEM + 1.5; k++) { o.solto.x *= 1.1; o.solto.z -= 1.2; o.pg.x = o.solto.x; o.pg.z = o.solto.z; Object.assign(o, noMundo(o.pg, B.centro.x, B.centro.z, B.giro)); }
  }
}
const { P, T, N } = R;
export const COMPRIMENTO = R.C;
export function em(s: number, a: Ponto): Ponto {
  const f = THREE.MathUtils.clamp(s / COMPRIMENTO, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i;
  a.p.lerpVectors(P[i], P[i + 1], k); a.t.lerpVectors(T[i], T[i + 1], k).normalize(); a.d.crossVectors(a.t, CIMA).normalize(); return a;
}
export const marcos = R.marcos;
export const inicio = (i: number) => (i === 0 ? 0 : marcos[i - 1]);
export const naHora = (i: number, f: number) => THREE.MathUtils.lerp(inicio(i), marcos[i], f);
export const bases = R.bases;
/** o que nao se mexe no mar: formas e pedras. suportes.ts acrescenta os barcos fundeados */
export const OBSTACULOS: Obst[] = R.obst;
/** ponto livre para por uma boia ou um barco: longe de toda forma */
export const livre = (x: number, z: number, folga: number) => folgaEm(OBSTACULOS, x, z) > folga;
