/** Gente da pesca: o vigia na pedra, que chama o peixe, e o arrastao do fim, puxado por todo mundo. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { L, materia, projeta } from './luz';
import { bases } from './rota';
import { HORAS } from './roteiro';
import { casco, matBarco } from './suportes';
import { onda, type Mar } from './mar';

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

const CORTICAS = 120, BARCOS = 5;
export class Arrastao {
  grupo = new THREE.Group(); aberto = 0; fecha = 0; private alvo = 0; private cort: THREE.InstancedMesh; private barcos: THREE.Group[] = []; private luzes: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>[] = []; private m = new THREE.Matrix4(); private p = new THREE.Vector3(); private q = new THREE.Vector3(); private a = new THREE.Vector3(); private o = new THREE.Vector3(); private cabo: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private cp: THREE.BufferAttribute;
  centro = new THREE.Vector3(); puxada = 0;
  constructor() {
    this.cort = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 10, 8).scale(1, 0.8, 1), materia({ relevo: true, cor: 'alb=mix(vec3(.34,.2,.1),vec3(.5,.36,.2),vn3(l*30.))*(.8+.3*i); emi=vec3(.04,.36,.5)*uVivo*uEscuro*(.1+.4*i*i)*(1.-uDia); spec=.08;' }), CORTICAS); this.cort.frustumCulled = false;
    const bm = matBarco('vec3(.12,.24,.3)', 'vec3(.5,.35,.1)'), gm = casco(5.6, 1.5, 0.5, 0.5, -0.28, true), es = new THREE.BoxGeometry(1.1, 0.95, 0.05).translate(0, 0.3, 2.84), pe = pessoa(true), roupa = materia({ cor: 'alb=mix(vec3(.3,.12,.07),vec3(.07,.08,.1),step(l.y,.9))*(.7+.4*vn(l.xy*12.)); spec=.1;' });
    for (let i = 0; i < BARCOS; i++) {
      const g = new THREE.Group(); g.add(new THREE.Mesh(gm, bm), new THREE.Mesh(es, bm)); for (const z of i % 2 ? [-0.6, 0.9] : [0.3]) { const q = new THREE.Mesh(pe, roupa); q.position.set(0, -0.28, z); q.rotation.set(0.28, Math.PI / 2, 0, 'YXZ'); g.add(q); }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 1.1, -2.2], 3)); const l = new THREE.Points(lg, ponto('vec3(1.,.55,.18)', 0.9)); l.renderOrder = 4; l.frustumCulled = false; g.add(l); this.luzes.push(l); this.barcos.push(g); this.grupo.add(g);
    }
    // o cabo que vem a mao
    const cg = new THREE.BufferGeometry(); this.cp = new THREE.BufferAttribute(new Float32Array(33 * 6), 3); cg.setAttribute('position', this.cp); const ix: number[] = []; for (let i = 0; i < 32; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } cg.setIndex(ix);
    this.cabo = new THREE.Mesh(cg, new THREE.ShaderMaterial({ uniforms: { ...L }, side: THREE.DoubleSide, vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uDia; void main(){ gl_FragColor=vec4(mix(vec3(.05,.1,.12),vec3(.3,.26,.2),uDia),1.); }' })); this.cabo.frustumCulled = false;
    this.grupo.add(this.cort, this.cabo); this.grupo.visible = false;
  }
  comecar(c: THREE.Vector3) { this.o.copy(c); this.aberto = 0; this.fecha = this.alvo = 0; this.puxada = 0; this.grupo.visible = true; }
  recolher() { this.grupo.visible = false; }
  /** k 0..1 ao longo da rede: do punho (na bateira) ao outro barco, com o copo no meio, por terra */
  ponto(k: number, v: THREE.Vector3, t: number) {
    const f = this.fecha, ang = (k - 0.5) * Math.PI, boca = THREE.MathUtils.lerp(9.5, 3, f), fundo = THREE.MathUtils.lerp(19, 6, f);
    v.set(this.o.x - 3.2 - Math.cos(ang) * fundo, 0, this.o.z - 1.5 + Math.sin(ang) * boca); const s = this.alvo > 0 ? 1 - this.aberto : 1; v.x -= (1 - s) * 6 * Math.abs(k - 0.5); v.z += (1 - s) * Math.sign(k - 0.5) * 5;
    v.y = onda(v.x, v.z, t) + 0.02; return v;
  }
  soltar() { this.alvo = 1; }
  atualizar(t: number, dt: number, progresso: number, mao: THREE.Vector3, cam: THREE.Vector3, mar: Mar) {
    if (!this.grupo.visible) return;
    this.fecha = THREE.MathUtils.damp(this.fecha, progresso, 1.4, dt); this.aberto = THREE.MathUtils.damp(this.aberto, this.alvo, 0.8, dt); this.puxada = Math.max(0, this.puxada - dt * 1.6);
    for (let i = 0; i < CORTICAS; i++) { this.ponto(i / (CORTICAS - 1), this.p, t); this.m.makeRotationZ(Math.sin(t * 1.4 + i) * 0.3 + Math.PI / 2); this.m.setPosition(this.p); this.cort.setMatrixAt(i, this.m); } this.cort.instanceMatrix.needsUpdate = true;
    this.ponto(0.5, this.centro, t); this.centro.x += 2.5 * (1 - this.fecha) + 1;
    // a rede mexe a agua: o contorno inteiro acende, mais quando se puxa
    const j = 5, base = (t * 0.31) % 1; for (let i = 0; i < j; i++) { const k = (base + i / j) % 1; this.ponto(k, this.p, t); this.ponto(Math.min(1, k + 0.06), this.a, t); mar.mexer(this.p.x, this.p.z, this.a.x, this.a.z, 0.4, (0.25 + this.puxada * 1.3) * (1 - this.aberto * 0.7)); }
    for (let i = 0; i < BARCOS; i++) { const k = 0.1 + (i / (BARCOS - 1)) * 0.88, g = this.barcos[i]; this.ponto(k, this.p, t); this.a.copy(this.p); this.a.x -= 2.6 * Math.cos((k - 0.5) * Math.PI) + 0.4; this.a.z += (k - 0.5) * 7; g.position.set(this.a.x, onda(this.a.x, this.a.z, t) - 0.02, this.a.z); this.ponto(Math.min(1, k + 0.02), this.q, t); g.rotation.set(Math.sin(t * 1.1 + i) * 0.03, Math.atan2(this.q.x - this.p.x, this.q.z - this.p.z), Math.sin(t * 0.9 + i * 2) * 0.04 - this.puxada * 0.1, 'YXZ'); this.luzes[i].material.uniforms.uF.value = 0.75 + 0.25 * Math.sin(t * 9 + i * 4); }
    this.ponto(0, this.a, t); for (let i = 0; i <= 32; i++) { const k = i / 32; this.p.lerpVectors(mao, this.a, k); this.p.y -= Math.sin(k * Math.PI) * (0.5 - this.puxada * 0.35); const w = 0.012 + 0.0016 * this.p.distanceTo(cam); this.cp.setXYZ(i * 2, this.p.x, this.p.y - w, this.p.z - w); this.cp.setXYZ(i * 2 + 1, this.p.x, this.p.y + w, this.p.z + w); } this.cp.needsUpdate = true;
  }
}
