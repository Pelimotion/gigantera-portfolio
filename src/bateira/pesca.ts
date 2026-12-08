/** Gente da pesca: o vigia na pedra, que chama o peixe. O arrastao do fim mora na areia (praia.ts). */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { L, materia, projeta } from './luz';
import { bases } from './rota';
import { HORAS } from './roteiro';

const ponto = (cor: string, tam: number) => new THREE.ShaderMaterial({ uniforms: { ...L, uF: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float uAltura,uF; varying float vA; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vA=uF; gl_PointSize=clamp(uAltura*${tam.toFixed(2)}/max(1.,-mv.z),3.,90.); }`,
  fragmentShader: `uniform float uDia,uT; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4((${cor}*exp(-d*5.)*.9+vec3(1.,.92,.75)*smoothstep(.16,.04,d)*1.8)*vA*smoothstep(1.,.6,d)*(1.-uDia),1.); }` });

/** uma pessoa: tronco, cabeca, bracos. Silhueta, nunca retrato */
function pessoa(puxando = false) {
  const p: THREE.BufferGeometry[] = [new THREE.CapsuleGeometry(0.17, 0.42, 4, 10).translate(0, 1.12, 0), new THREE.SphereGeometry(0.125, 12, 10).translate(0, 1.62, 0.02), new THREE.CylinderGeometry(0.1, 0.19, 0.06, 14).translate(0, 1.71, 0.02)];
  if (puxando) for (const l of [-1, 1]) p.push(new THREE.CapsuleGeometry(0.055, 0.55, 3, 8).rotateZ(l * 0.25).rotateX(-1.15).translate(l * 0.2, 1.15, 0.32));
  else p.push(new THREE.CapsuleGeometry(0.055, 0.5, 3, 8).translate(-0.24, 1.12, 0));
  for (const l of [-1, 1]) p.push(new THREE.CylinderGeometry(0.085, 0.07, 0.82, 8).translate(l * 0.1, 0.42, 0));
  return mergeGeometries(p.map((g) => (g.index ? g.toNonIndexed() : g)))!;
}

export class Vigia {
  grupo = new THREE.Group(); private braco = new THREE.Group(); private luz: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>; private hora = -1; private f = 0;
  constructor() {
    const ro = new THREE.IcosahedronGeometry(1, 5), p = ro.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.16 * Math.sin(v.x * 4 + 2) * Math.sin(v.y * 5) + 0.08 * Math.sin(v.z * 9)); p.setXYZ(i, v.x * 3.6, v.y * 3.4, v.z * 3.2); } ro.computeVertexNormals();
    const pedra = new THREE.Mesh(ro, materia({ relevo: true, cor: 'float c1=vn3(l*1.4),c2=vn3(l*5.); alb=vec3(.14,.13,.12)*(.4+.6*c1+.3*c2); alb=mix(alb,vec3(.02,.035,.02),smoothstep(1.6,.2,w.y)); bump=c2*.08; spec=.1+.4*smoothstep(1.5,0.,w.y);' }));
    const roupa = materia({ cor: 'alb=mix(vec3(.5,.36,.08),vec3(.07,.08,.1),step(l.y,.85))*(.7+.4*vn(l.xy*14.)); spec=.15;' });
    const corpo = new THREE.Mesh(pessoa(), roupa); corpo.position.y = 2.95;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.72, 7).translate(0, 0.36, 0), roupa); this.braco.position.set(0.2, 4.4, 0); this.braco.add(b);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.86, 0], 3)); this.luz = new THREE.Points(g, ponto('vec3(1.,.6,.22)', 1.5)); this.luz.frustumCulled = false; this.luz.renderOrder = 4; this.braco.add(this.luz);
    this.grupo.add(pedra, corpo, this.braco); projeta(this.grupo); this.luz.layers.set(0); this.grupo.visible = false;
  }
  /** chama: a luz na mao, abanada, so ate a canoa chegar */
  atualizar(t: number, dt: number, hora: number, folga: number, ativo: boolean) {
    const h = HORAS[hora], vis = ativo && !!h?.suporte && folga < 92 && folga > -60; this.grupo.visible = vis; if (!vis) { this.hora = -1; this.f = 0; return; }
    if (this.hora !== hora) { this.hora = hora; const B = bases[hora]; this.grupo.position.copy(B.centro).addScaledVector(new THREE.Vector3(-B.frente.z, 0, B.frente.x), h.lado * 21).addScaledVector(B.frente, -1); this.grupo.position.y = -0.6; this.grupo.rotation.y = Math.atan2(B.parada.x - this.grupo.position.x, B.parada.z - this.grupo.position.z); }
    this.f = THREE.MathUtils.damp(this.f, folga > 4 && folga < 84 ? 1 : 0, 1.4, dt); const a = Math.sin(t * 3.6);
    this.braco.rotation.z = -0.25 + a * 0.95 * this.f - (1 - this.f) * 2.6; this.luz.material.uniforms.uF.value = this.f * (0.8 + 0.2 * Math.sin(t * 17));
  }
}
