/** Rota da bateira: pontos de parada ao longo da costa. A terra fica a oeste (-x), o mar aberto a leste (+x). */
import * as THREE from 'three';
import { HORAS } from './roteiro';

export const PASSO = 128;
const CIMA = new THREE.Vector3(0, 1, 0);
const paradas3 = HORAS.map((h, i) => new THREE.Vector3(h.x, 0, -PASSO * (i + 1) + 20));
const pts: THREE.Vector3[] = [new THREE.Vector3(-14, 0, 36), new THREE.Vector3(-8, 0, 6)];
HORAS.forEach((h, i) => {
  const p = paradas3[i];
  pts.push(p.clone().add(new THREE.Vector3(0, 0, 22)), p.clone(), p.clone().add(new THREE.Vector3(-h.lado * 7, 0, -26)));
});
const curva = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curva.arcLengthDivisions = 3000;
export const COMPRIMENTO = curva.getLength();
const N = Math.ceil(COMPRIMENTO * 2);
const P: THREE.Vector3[] = [], T: THREE.Vector3[] = [];
for (let i = 0; i <= N; i++) { P.push(curva.getPointAt(i / N)); T.push(curva.getTangentAt(i / N).setY(0).normalize()); }

export interface Ponto { p: THREE.Vector3; t: THREE.Vector3; d: THREE.Vector3 }
export const novoPonto = (): Ponto => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), d: new THREE.Vector3() });
export function em(s: number, a: Ponto): Ponto {
  const f = THREE.MathUtils.clamp(s / COMPRIMENTO, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i;
  a.p.lerpVectors(P[i], P[i + 1], k); a.t.lerpVectors(T[i], T[i + 1], k).normalize(); a.d.crossVectors(a.t, CIMA).normalize(); return a;
}
export const marcos = paradas3.map((l) => { let b = 0, md = 1e9; for (let i = 0; i <= N; i++) { const q = P[i].distanceToSquared(l); if (q < md) { md = q; b = i; } } return (b / N) * COMPRIMENTO; });
export const inicio = (i: number) => (i === 0 ? 0 : marcos[i - 1]);
export const naHora = (i: number, f: number) => THREE.MathUtils.lerp(inicio(i), marcos[i], f);

/** base de cada forma: centro na agua e direcao que olha para a parada */
export const bases = HORAS.map((h, i) => {
  const q = em(marcos[i], novoPonto());
  const ang = THREE.MathUtils.degToRad(17) * h.lado;
  const frente = q.t.clone().multiplyScalar(Math.cos(ang)).addScaledVector(q.d, Math.sin(ang)).normalize();
  return { parada: q.p.clone(), frente, centro: q.p.clone().addScaledVector(frente, h.dist), giro: Math.atan2(-frente.x, -frente.z) };
});
