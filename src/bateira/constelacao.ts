/**
 * A CONSTELACAO DO ESPINHACO. A luz que veio no copo do arrastao nao fica: volta para o ceu e vira a espinha de tainha
 * desenhada em estrelas, por cima do mar. Antigamente se olhava o ceu para saber se dava tainha; agora e la que ela da.
 *
 * As estrelas saem do proprio modelo da escultura (espinhaco.bin): os pontos sao agrupados numa grade, cada grupo vira
 * uma estrela (mais pontos, mais brilho) e as linhas do desenho sao a arvore minima entre vizinhas, como num atlas.
 * Elas nascem do copo: cada uma sobe numa curva e acende quando chega; as linhas aparecem depois.
 */
import * as THREE from 'three';
import { L } from './luz';

const DIST = 900;

export class Constelacao {
  grupo = new THREE.Group();
  /** 0..1 quanto do ceu ela ocupa agora (o dia apaga) e quanto das linhas */
  u = { uNasce: { value: -999 }, uCeu: { value: 1 }, uLinhas: { value: 1 }, uOrigem: { value: new THREE.Vector3() } };
  /** o desenho no plano do ceu: (comprimento, altura) de cada estrela, entre -1 e 1 */
  private plano: Float32Array; private alvo: THREE.BufferAttribute; private alvoL: THREE.BufferAttribute; private pares: number[] = [];
  readonly n: number;
  /** a direcao do centro dela, para quem quer olhar */
  centro = new THREE.Vector3();

  constructor(geo: THREE.BufferGeometry, alvoEstrelas = 170) {
    const pos = geo.attributes.position as THREE.BufferAttribute | THREE.InterleavedBufferAttribute, total = Math.min(pos.count, geo.drawRange.count);
    // grade que da perto do numero pedido de estrelas
    const agrupar = (c: number) => { const m = new Map<string, number[]>(); for (let i = 0; i < total; i += 2) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = `${Math.floor(x / c)},${Math.floor(y / c)},${Math.floor(z / c)}`; let g = m.get(k); if (!g) m.set(k, (g = [0, 0, 0, 0])); g[0] += x; g[1] += y; g[2] += z; g[3]++; } return m; };
    let lo = 0.02, hi = 0.6, m = agrupar(0.1);
    for (let it = 0; it < 12; it++) { const c = (lo + hi) / 2; m = agrupar(c); if (m.size > alvoEstrelas) lo = c; else hi = c; }
    const grupos = [...m.values()].filter((g) => g[3] > 3).map((g) => ({ x: g[0] / g[3], y: g[1] / g[3], z: g[2] / g[3], q: g[3] }));
    const lq = grupos.map((g) => Math.log(g.q)), lmin = Math.min(...lq), lmax = Math.max(...lq);
    const ordem = [...grupos.keys()].sort((a, b) => grupos[b].q - grupos[a].q), fortes = new Set(ordem.slice(0, 9));
    this.n = grupos.length;
    // linhas: arvore minima (Kruskal) entre as quatro vizinhas mais perto de cada estrela
    const arestas: [number, number, number][] = [];
    grupos.forEach((a, i) => { const viz = grupos.map((b, j) => [j, Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)] as [number, number]).filter(([j]) => j !== i).sort((p, q) => p[1] - q[1]).slice(0, 4); for (const [j, d] of viz) if (i < j) arestas.push([i, j, d]); });
    arestas.sort((a, b) => a[2] - b[2]); const pai = grupos.map((_, i) => i), raiz = (i: number): number => (pai[i] === i ? i : (pai[i] = raiz(pai[i])));
    const medio = arestas.length ? arestas[Math.floor(arestas.length * 0.5)][2] : 1;
    for (const [i, j, d] of arestas) { if (d > medio * 2.4) continue; const a = raiz(i), b = raiz(j); if (a !== b) { pai[a] = b; this.pares.push(i, j); } }

    // estrelas: o alvo no ceu, quando sobe (pela distancia ao rabo, como se a espinha subisse inteira), brilho, sorte
    this.plano = new Float32Array(this.n * 2); const info = new Float32Array(this.n * 3);
    const zmin = Math.min(...grupos.map((g) => g.z)), zmax = Math.max(...grupos.map((g) => g.z));
    grupos.forEach((g, i) => { this.plano[i * 2] = g.z; this.plano[i * 2 + 1] = g.y; const b = (lq[i] - lmin) / Math.max(1e-3, lmax - lmin); info[i * 3] = ((g.z - zmin) / Math.max(1e-3, zmax - zmin)) * 2.6 + Math.random() * 0.8; info[i * 3 + 1] = fortes.has(i) ? 1 : b * 0.55; info[i * 3 + 2] = Math.random(); });
    const g = new THREE.BufferGeometry(); this.alvo = new THREE.BufferAttribute(new Float32Array(this.n * 3), 3); g.setAttribute('position', this.alvo); g.setAttribute('aInfo', new THREE.BufferAttribute(info, 3));
    const estrelas = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aInfo; uniform float uT,uNasce,uCeu,uAltura; uniform vec3 uOrigem; varying float vA,vB,vK;
        void main(){ float k=clamp((uT-uNasce-aInfo.x)/3.4,0.,1.), e=1.-pow(1.-k,3.);
          vec3 o=uOrigem+vec3(sin(aInfo.z*40.),.2,cos(aInfo.z*40.))*.9; vec3 m=mix(o,position,.3)+vec3(0.,40.+aInfo.z*70.,0.);
          vec3 p=mix(mix(o,m,e),mix(m,position,e),e);
          vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
          float chegou=smoothstep(.8,1.,k), tw=.72+.28*sin(uT*(1.6+aInfo.z*4.)+aInfo.z*70.);
          vA=step(.0001,k)*mix(1.5,tw*uCeu,chegou); vB=aInfo.y; vK=chegou;
          gl_PointSize=mix(clamp(uAltura*.12/max(1.,-mv.z),2.,9.),(2.2+aInfo.y*13.)*uAltura/900.,chegou); }`,
      fragmentShader: `varying float vA,vB,vK; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q)*2.; if(d>1.) discard;
          float nucleo=exp(-d*d*(vB>.9?28.:14.)), halo=exp(-d*3.5)*.3, cruz=(exp(-abs(q.x)*60.)*exp(-abs(q.y)*4.5)+exp(-abs(q.y)*60.)*exp(-abs(q.x)*4.5))*step(.9,vB)*vK*.8;
          vec3 c=mix(vec3(.25,.8,1.),mix(vec3(.72,.88,1.),vec3(1.,.96,.88),vB),vK); gl_FragColor=vec4(c*(nucleo*1.3+halo+cruz)*vA,1.); }` }));
    // linhas: cada par nasce quando as duas pontas ja chegaram
    const lg = new THREE.BufferGeometry(), np = this.pares.length; this.alvoL = new THREE.BufferAttribute(new Float32Array(np * 3), 3); const quando = new Float32Array(np);
    for (let k = 0; k < np; k += 2) { const t = Math.max(info[this.pares[k] * 3], info[this.pares[k + 1] * 3]) + 3.6 + Math.random() * 0.6; quando[k] = quando[k + 1] = t; }
    lg.setAttribute('position', this.alvoL); lg.setAttribute('aQuando', new THREE.BufferAttribute(quando, 1));
    const linhas = new THREE.LineSegments(lg, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aQuando; uniform float uT,uNasce; varying float vA; void main(){ vA=smoothstep(0.,1.8,uT-uNasce-aQuando); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform float uCeu,uLinhas; varying float vA; void main(){ gl_FragColor=vec4(vec3(.5,.72,.95)*vA*uCeu*uLinhas*.32,1.); }' }));
    for (const o of [estrelas, linhas]) { o.frustumCulled = false; o.renderOrder = 3; }
    this.grupo.add(linhas, estrelas); this.grupo.visible = false;
  }

  /**
   * poe no ceu, visto de O: centro na direcao dada (azimute a partir do mar, elevacao, em graus), meia extensao em graus,
   * e o giro da espinha (0 deitada, 90 em pe, subindo)
   */
  posicionar(O: THREE.Vector3, mar: THREE.Vector3, orla: THREE.Vector3, azimute: number, elevacao: number, meia: number, giro: number) {
    const az = THREE.MathUtils.degToRad(azimute), el = THREE.MathUtils.degToRad(elevacao), cima = new THREE.Vector3(0, 1, 0);
    const dir = mar.clone().multiplyScalar(Math.cos(az) * Math.cos(el)).addScaledVector(orla, Math.sin(az) * Math.cos(el)).addScaledVector(cima, Math.sin(el)).normalize();
    const dir2 = new THREE.Vector3().crossVectors(dir, cima).normalize(), cima2 = new THREE.Vector3().crossVectors(dir2, dir);
    const C = O.clone().addScaledVector(dir, DIST), esc = DIST * Math.tan(THREE.MathUtils.degToRad(meia)), g = THREE.MathUtils.degToRad(giro), cg = Math.cos(g), sg = Math.sin(g);
    this.centro.copy(C);
    const P = (i: number, out: THREE.Vector3) => { const a = this.plano[i * 2], b = this.plano[i * 2 + 1]; return out.copy(C).addScaledVector(dir2, (a * cg - b * sg) * esc).addScaledVector(cima2, (a * sg + b * cg) * esc); };
    const v = new THREE.Vector3();
    for (let i = 0; i < this.n; i++) { P(i, v); this.alvo.setXYZ(i, v.x, v.y, v.z); }
    this.pares.forEach((i, k) => { P(i, v); this.alvoL.setXYZ(k, v.x, v.y, v.z); });
    this.alvo.needsUpdate = this.alvoL.needsUpdate = true;
  }
  /** a luz sai do copo agora */
  nascer(origem: THREE.Vector3, agora: number) { this.u.uOrigem.value.copy(origem); this.u.uNasce.value = agora; this.grupo.visible = true; }
  /** ja no ceu, sem a subida (quem entra direto no fim) */
  pronta(agora: number) { this.u.uNasce.value = agora - 30; this.grupo.visible = true; }
  esconder() { this.grupo.visible = false; this.u.uNasce.value = -999; }
}
