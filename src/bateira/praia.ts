/**
 * A PRAIA DO FIM: o arrastao de praia, como na safra da tainha em Santa Catarina.
 * Acaba o querosene e a bateira vai a remo ate a areia da Praia Central. A rede ja esta na agua: a boca de cortica
 * faz um meio circulo no mar e os dois cabos chegam na areia, cada um com uma fila de gente puxando de costas.
 * Quem chega no fim da fila larga o cabo e volta pela beira para a frente, como se faz de verdade.
 * A boca fecha, o copo da rede chega na beira cheio do que brilha, e o que veio volta nadando para o mar.
 * Depois clareia, cada um leva o seu quinhao, e a areia molhada guarda o nome de quem quiser escrever, ate a onda levar.
 *
 * Sistema local: dx para o mar (perpendicular a orla no ponto da rede), dz ao longo da orla. A linha d'agua e a
 * meia-lua de costa.ts; a areia sobe com RAMPA ate o calcadao.
 */
import * as THREE from 'three';
import { RUIDO, movel, entre, rnd } from '../nucleo/comum';
import { L, CEU, materia } from './luz';
import { costaX, alturaAreia, COSTA_GLSL, COSTA_X } from './costa';
import { onda } from './mar';

const CIMA = new THREE.Vector3(0, 1, 0), Y = new THREE.Vector3(0, 1, 0);
const N_FILA = movel ? 9 : 12, ESPACO = 1.45, FRENTE = 1.7, FIM_FILA = FRENTE + N_FILA * ESPACO + 0.6;
/** boca e fundo da rede: do lance ate o copo na areia */
const BOCA0 = 15, BOCA1 = 2.4, FUNDO0 = 58;
const NOME = 1024;

// pecas do corpo: osso unitario (capsula) entre duas juntas, e o tronco com base propria
const ossoG = new THREE.CapsuleGeometry(0.5, 1, 3, 8);
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = new THREE.Vector3(), _d = new THREE.Vector3(), _c = new THREE.Vector3(), _x = new THREE.Vector3(), _z = new THREE.Vector3();
function osso(m: THREE.InstancedMesh, i: number, a: THREE.Vector3, b: THREE.Vector3, esp: number) {
  _d.subVectors(b, a); const l = Math.max(1e-3, _d.length()); _q.setFromUnitVectors(Y, _d.multiplyScalar(1 / l)); _s.set(esp, l * 0.5, esp);
  m.setMatrixAt(i, _m.compose(_c.addVectors(a, b).multiplyScalar(0.5), _q, _s));
}
/** peca orientada: y de a para b, x no lado */
function peca(m: THREE.InstancedMesh, i: number, a: THREE.Vector3, b: THREE.Vector3, lado: THREE.Vector3, sx: number, sz: number, centro?: THREE.Vector3) {
  _d.subVectors(b, a); const l = _d.length(); _d.multiplyScalar(1 / l); _x.copy(lado).addScaledVector(_d, -lado.dot(_d)).normalize(); _z.crossVectors(_x, _d);
  _m.makeBasis(_x.multiplyScalar(sx), _d.clone().multiplyScalar(l), _z.multiplyScalar(sz)); _m.setPosition(centro || _c.addVectors(a, b).multiplyScalar(0.5)); m.setMatrixAt(i, _m);
}
/** dois ossos com a dobra para o lado de `dobra` (joelho para a frente, cotovelo para baixo) */
function perna(j: THREE.Vector3, p: THREE.Vector3, a: number, b: number, dobra: THREE.Vector3, saida: THREE.Vector3) {
  _d.subVectors(p, j); const d = THREE.MathUtils.clamp(_d.length(), 0.05, a + b - 0.002); _d.normalize();
  const ao = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - ao * ao));
  _x.copy(dobra).addScaledVector(_d, -dobra.dot(_d)).normalize(); return saida.copy(j).addScaledVector(_d, ao).addScaledVector(_x, h);
}

// tons de roupa desbotada pelo sol e de pele
const CAMISA = [0x8a3a24, 0x23405e, 0x9c8f6a, 0x2c4a36, 0xb9b3a4, 0x1a1a1c, 0x86642a, 0x5a6b78, 0x6e2f3f];
const PELE = [0x6a4430, 0x4c2f1f, 0x8a6249, 0x3a2416, 0x7a5236];
const CALCAO = [0x1c2233, 0x3d3226, 0x141414, 0x585a5e, 0x24364a];

interface Pessoa { fila: number; d: number; volta: boolean; fase: number; esforco: number; alt: number; atraso: number; sai: number; giro: number }

/** luz do dia nos corpos: sol baixo vindo do mar e a borda acesa pelo horizonte */
const SOL = 'emi+=alb*uSolCor*uSolF*max(dot(n,uSolDir),0.)*1.6; emi+=(uHor*.45+uSolCor*uSolF*.5)*pow(1.-max(dot(n,V),0.),3.)*.4;';
const corDaInstancia = (extra = '') => materia({ cabeca: 'varying vec3 vCI;', vert: '\n#ifdef USE_INSTANCING_COLOR\nvCI=instanceColor;\n#endif\n', cor: `alb=vCI*(.86+.22*vn(l.xy*7.+l.z*3.)); spec=.1; ${extra} ${SOL}` });

class Gente {
  grupo = new THREE.Group(); pessoas: Pessoa[] = [];
  private tronco: THREE.InstancedMesh; private cabeca: THREE.InstancedMesh; private chapeu: THREE.InstancedMesh; private coxa: THREE.InstancedMesh; private canela: THREE.InstancedMesh; private braco: THREE.InstancedMesh;
  private comChapeu: number[] = [];
  /** onde estao as maos de cada um (o cabo passa por elas) */
  maos: THREE.Vector3[] = [];
  /** pes no chao: sombra na areia */
  pes: THREE.Vector4[] = [];
  constructor() {
    const n = N_FILA * 2, cor = new THREE.Color();
    const tg = new THREE.CylinderGeometry(0.5, 0.4, 1, 10, 1); tg.translate(0, 0, 0);
    this.tronco = new THREE.InstancedMesh(tg, corDaInstancia(), n);
    this.cabeca = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 12, 9), corDaInstancia(), n);
    const ch = [new THREE.CylinderGeometry(0.27, 0.27, 0.018, 18).translate(0, 0.06, 0), new THREE.CylinderGeometry(0.115, 0.13, 0.11, 14).translate(0, 0.12, 0)].map((g) => g.toNonIndexed());
    const chG = new THREE.BufferGeometry(); const pos = new Float32Array(ch.reduce((a, g) => a + g.attributes.position.count * 3, 0)), nor = new Float32Array(pos.length); let o = 0; for (const g of ch) { pos.set(g.attributes.position.array as Float32Array, o); nor.set(g.attributes.normal.array as Float32Array, o); o += g.attributes.position.count * 3; }
    chG.setAttribute('position', new THREE.BufferAttribute(pos, 3)); chG.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); chG.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    this.chapeu = new THREE.InstancedMesh(chG, corDaInstancia('alb*=.75+.5*vn(vec2(atan(l.x,l.z)*30.,length(l.xz)*90.));'), n);
    this.coxa = new THREE.InstancedMesh(ossoG, corDaInstancia(), n * 2); this.canela = new THREE.InstancedMesh(ossoG, corDaInstancia(), n * 2); this.braco = new THREE.InstancedMesh(ossoG, corDaInstancia(), n * 4);
    for (let i = 0; i < n; i++) {
      const pele = PELE[(rnd() * PELE.length) | 0], semCamisa = rnd() < 0.28;
      this.tronco.setColorAt(i, cor.setHex(semCamisa ? pele : CAMISA[(rnd() * CAMISA.length) | 0]).convertSRGBToLinear()); this.cabeca.setColorAt(i, cor.setHex(pele).convertSRGBToLinear());
      const calcao = CALCAO[(rnd() * CALCAO.length) | 0]; for (const k of [0, 1]) { this.coxa.setColorAt(i * 2 + k, cor.setHex(calcao).convertSRGBToLinear()); this.canela.setColorAt(i * 2 + k, cor.setHex(pele).convertSRGBToLinear()); }
      for (let k = 0; k < 4; k++) this.braco.setColorAt(i * 4 + k, cor.setHex(semCamisa || k % 2 ? pele : CAMISA[i % CAMISA.length]).convertSRGBToLinear());
      if (rnd() < 0.55) { this.chapeu.setColorAt(this.comChapeu.length, cor.setHex(rnd() < 0.7 ? 0xb39a63 : 0x2b2b2b).convertSRGBToLinear()); this.comChapeu.push(i); }
      const fila = i < N_FILA ? 1 : -1, k = i % N_FILA;
      this.pessoas.push({ fila, d: k * ESPACO + entre(-0.2, 0.2), volta: false, fase: rnd() * 6.28, esforco: 0, alt: entre(0.94, 1.06), atraso: entre(0, 0.35), sai: entre(0, 0.6), giro: entre(-0.3, 0.3) });
      this.maos.push(new THREE.Vector3()); this.pes.push(new THREE.Vector4());
    }
    this.chapeu.count = this.comChapeu.length;
    for (const m of [this.tronco, this.cabeca, this.chapeu, this.coxa, this.canela, this.braco]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.grupo.add(m); }
  }
  reiniciar() { this.pessoas.forEach((p, i) => { p.d = (i % N_FILA) * ESPACO + entre(-0.2, 0.2); p.volta = false; p.esforco = 0; }); }
  /**
   * u: velocidade do cabo (m/s, para a terra). puxao: o tranco de agora (0..1). saindo: 0..1, cada um vai embora com o seu.
   * boca: meia distancia entre as filas. frame: a praia
   */
  atualizar(t: number, dt: number, u: number, puxao: number, saindo: number, boca: number, pr: Praia) {
    const H = new THREE.Vector3(), S = new THREE.Vector3(), cab = new THREE.Vector3(), B = new THREE.Vector3(), f = new THREE.Vector3(), w = new THREE.Vector3(), lado = new THREE.Vector3(), up = new THREE.Vector3(), jt = new THREE.Vector3(), pe = new THREE.Vector3(), jo = new THREE.Vector3(), ombro = new THREE.Vector3(), mao = new THREE.Vector3(), cot = new THREE.Vector3(), baixo = new THREE.Vector3(0, -1, 0);
    let ih = 0;
    this.pessoas.forEach((p, i) => {
      const sai = THREE.MathUtils.clamp((saindo - p.sai * 0.5) * 1.6, 0, 1);
      // quem chega no fim da fila larga o cabo e volta pela beira
      if (sai > 0) p.volta = false;
      else if (!p.volta) { p.d += u * dt; if (p.d > FIM_FILA) p.volta = true; }
      else { p.d -= 1.55 * dt; if (p.d < 0.15) { p.volta = false; p.d = 0.15; } }
      const pux = !p.volta && sai === 0; p.esforco = THREE.MathUtils.damp(p.esforco, pux ? puxao : 0, 6 - p.atraso * 8, dt);
      const fora = p.volta ? p.fila * 1.35 : 0, dx = -FRENTE - p.d - sai * sai * 34, dz = p.fila * (boca + fora + sai * (3 + p.giro * 8));
      pr.noChao(dx, dz, 0, B);
      // de frente para o mar; indo embora, de costas para ele
      f.copy(pr.n); if (sai > 0.02) f.lerp(pr.n.clone().negate().addScaledVector(pr.t, p.giro), Math.min(1, sai * 3)).normalize();
      lado.set(f.z, 0, -f.x);
      const anda = p.volta ? 1.55 : sai > 0.02 ? 1.15 : u; const sentido = pux ? -1 : 1; p.fase += (anda * dt / (pux ? 0.55 : 0.68)) * Math.PI;
      w.copy(f).multiplyScalar(sentido);
      const inclina = pux ? 0.3 + 0.26 * p.esforco + 0.04 * Math.sin(t * 1.3 + i) : 0.05;
      up.copy(CIMA).multiplyScalar(Math.cos(inclina)).addScaledVector(f, -Math.sin(inclina));
      H.copy(B).addScaledVector(CIMA, (0.9 - 0.07 * p.esforco) * p.alt).addScaledVector(f, -Math.sin(inclina) * 0.26);
      S.copy(H).addScaledVector(up, 0.52 * p.alt); cab.copy(S).addScaledVector(up, 0.25 * p.alt);
      peca(this.tronco, i, H, S, lado, 0.42 * p.alt, 0.27);
      this.cabeca.setMatrixAt(i, _m.compose(cab, _q.identity(), _s.set(1, 1, 1).multiplyScalar(p.alt)));
      const hc = this.comChapeu.indexOf(i); if (hc >= 0) { _x.copy(lado); _z.crossVectors(_x, up); _m.makeBasis(_x, up, _z); _m.setPosition(cab); this.chapeu.setMatrixAt(hc, _m); ih++; }
      // pernas: passo curto de costas puxando, passo de andar voltando
      const passo = pux ? 0.42 : 0.62;
      for (const k of [0, 1]) {
        const ph = p.fase + k * Math.PI, sobe = Math.max(0, Math.sin(ph)) * (pux ? 0.06 : 0.11);
        pe.copy(B).addScaledVector(w, -Math.cos(ph) * passo * 0.5).addScaledVector(lado, (k ? -1 : 1) * 0.12).addScaledVector(CIMA, 0.05 + sobe);
        if (pux) pe.addScaledVector(f, k ? 0.2 : -0.08); // um pe firmado para a frente
        jt.copy(H).addScaledVector(lado, (k ? -1 : 1) * 0.1);
        perna(jt, pe, 0.47 * p.alt, 0.47 * p.alt, f, jo);
        osso(this.coxa, i * 2 + k, jt, jo, 0.19); osso(this.canela, i * 2 + k, jo, pe, 0.13);
      }
      // bracos: no cabo, ou soltos
      for (const k of [0, 1]) {
        ombro.copy(S).addScaledVector(lado, (k ? -1 : 1) * 0.2).addScaledVector(up, -0.05);
        if (pux) { pr.noChao(dx + 0.5 + k * 0.24, p.fila * boca, 0.98, mao); mao.y = B.y + 0.98 + 0.05 * p.esforco; }
        else mao.copy(ombro).addScaledVector(CIMA, -0.58).addScaledVector(w, 0.14 * Math.sin(p.fase + k * Math.PI)).addScaledVector(lado, (k ? -1 : 1) * 0.06);
        perna(ombro, mao, 0.3, 0.29, baixo.set(0, -1, 0).addScaledVector(lado, (k ? -1 : 1) * 0.5), cot);
        osso(this.braco, i * 4 + k * 2, ombro, cot, 0.11); osso(this.braco, i * 4 + k * 2 + 1, cot, mao, 0.095);
        if (k === 0) this.maos[i].copy(mao).setY(pux ? mao.y : -99);
      }
      this.pes[i].set(B.x, B.z, 1 - sai * sai, 0);
    });
    for (const m of [this.tronco, this.cabeca, this.chapeu, this.coxa, this.canela, this.braco]) m.instanceMatrix.needsUpdate = true;
    return ih;
  }
}

/** um cabo de rede: fita virada para a camera, pelos pontos dados */
class Cabo {
  malha: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private p: THREE.BufferAttribute; private n = 72;
  constructor() {
    const g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(this.n * 6), 3); g.setAttribute('position', this.p);
    const ix: number[] = []; for (let i = 0; i < this.n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    this.malha = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...L }, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `${RUIDO}${CEU} varying vec3 vW; void main(){ vec3 c=vec3(.21,.17,.11)*(uMeio*1.3+uHor*.6+uSolCor*uSolF*.7)+vec3(.012); vec3 dv=vW-cameraPosition; float d=length(dv); c=mix(c,cBruma(dv/d),fBruma(d)); gl_FragColor=vec4(c,1.); }` }));
    this.malha.frustumCulled = false;
  }
  /** pontos na ordem; a fita afina longe e engrossa perto */
  tracar(pts: THREE.Vector3[], cam: THREE.Vector3) {
    // reamostra a polilinha em n pontos com barriga entre os apoios
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1])); const tot = cum[cum.length - 1] || 1;
    const a = new THREE.Vector3(), d = new THREE.Vector3(), o = new THREE.Vector3(), v = new THREE.Vector3(); let j = 0;
    for (let i = 0; i < this.n; i++) {
      const s = (i / (this.n - 1)) * tot; while (j < pts.length - 2 && cum[j + 1] < s) j++; const k = (s - cum[j]) / Math.max(1e-4, cum[j + 1] - cum[j]);
      a.lerpVectors(pts[j], pts[j + 1], k); const vao = cum[j + 1] - cum[j]; a.y -= Math.sin(k * Math.PI) * Math.min(0.25, vao * 0.03);
      d.subVectors(pts[j + 1], pts[j]).normalize(); v.subVectors(cam, a); o.crossVectors(d, v).normalize().multiplyScalar(0.016 + 0.0011 * v.length());
      this.p.setXYZ(i * 2, a.x - o.x, a.y - o.y, a.z - o.z); this.p.setXYZ(i * 2 + 1, a.x + o.x, a.y + o.y, a.z + o.z);
    }
    this.p.needsUpdate = true;
  }
}

const CORTICAS = movel ? 110 : 150, PEIXES = movel ? 160 : 260;

export class Praia {
  grupo = new THREE.Group();
  /** ponto da linha d'agua no meio da rede, e os eixos locais */
  O = new THREE.Vector3(); n = new THREE.Vector3(); t = new THREE.Vector3(); zc = 0;
  /** onde o copo esta agora (mundo) */
  copo = new THREE.Vector3();
  /** 0..1, quanto a rede ja veio */
  veio = 0;
  boca = BOCA0; fundo = FUNDO0;
  gente = new Gente();
  u = {
    uSurto: { value: 0 }, uLava: { value: 0 }, uNome: { value: null as THREE.Texture | null }, uNomeA: { value: new THREE.Vector4(0, 0, 9, 0) },
    uGente: { value: Array.from({ length: N_FILA * 2 }, () => new THREE.Vector4()) }, uCopo: { value: new THREE.Vector4(0, 0, 1.4, 0) }, uFila: { value: new THREE.Vector4(BOCA0, BOCA0, 0, 0) },
    uRefl: { value: null as THREE.Texture | null }, uMatR: { value: new THREE.Matrix4() }, uFrame: { value: new THREE.Vector4() }, uO: { value: new THREE.Vector3() },
    uCopoP: { value: new THREE.Vector3() }, uSolta: { value: 0 }, uPeixeLuz: { value: 0 }
  };
  /** a areia: le o reflexo do mar, entao fica fora dele (mar.ocultos) */
  readonly areia: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private cortica: THREE.InstancedMesh; private copoM: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; private peixes: THREE.Points;
  private cabos = [new Cabo(), new Cabo()]; private m = new THREE.Matrix4(); private a = new THREE.Vector3(); private b = new THREE.Vector3();
  private nomeC: HTMLCanvasElement; private nomeX: CanvasRenderingContext2D | null; private nomeT: THREE.CanvasTexture; private ultimo: THREE.Vector2 | null = null;
  /** quanto foi escrito (em metros de traco) */
  escrito = 0;

  constructor(zc: number) {
    this.zc = zc; const d1 = (costaX(zc + 1) - costaX(zc - 1)) / 2;
    this.O.set(costaX(zc), 0, zc); this.t.set(d1, 0, 1).normalize(); this.n.set(1, 0, -d1).normalize();
    this.u.uFrame.value.set(this.n.x, this.n.z, this.t.x, this.t.z); this.u.uO.value.copy(this.O);
    // o nome na areia: um canvas que so mora neste aparelho
    this.nomeC = document.createElement('canvas'); this.nomeC.width = this.nomeC.height = NOME; this.nomeX = this.nomeC.getContext('2d'); this.nomeT = new THREE.CanvasTexture(this.nomeC); this.nomeT.generateMipmaps = false; this.nomeT.minFilter = THREE.LinearFilter; this.u.uNome.value = this.nomeT; this.limparNome();

    // ---- areia: da agua rasa ate o calcadao, seguindo a meia-lua
    const ag = new THREE.PlaneGeometry(1, 1, 90, 60), ap = ag.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < ap.count; k++) { const a = ap.getX(k) + 0.5, b = ap.getY(k) + 0.5, z = zc - 520 + b * 1040, dx = THREE.MathUtils.lerp(46, -150, Math.pow(a, 1.5)), x = costaX(z) + dx; ap.setXYZ(k, x, alturaAreia(x, z), z); }
    ag.computeVertexNormals();
    this.areia = new THREE.Mesh(ag, new THREE.ShaderMaterial({
      uniforms: { ...L, ...this.u },
      vertexShader: 'varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `${RUIDO}${CEU}${COSTA_GLSL}
        uniform float uReflexo,uSurto,uLava; uniform sampler2D uNome,uRefl; uniform vec4 uNomeA,uCopo,uFila,uFrame; uniform vec4 uGente[${N_FILA * 2}]; uniform mat4 uMatR; uniform vec3 uO; varying vec3 vW;
        /** ate onde o espraiado sobe agora (metros para dentro da linha d'agua): sobe depressa e volta devagar */
        float alcance(float z){ float ph=uT/8.5+vn(vec2(z*.03,3.1))*1.4; float s=fract(ph); float r=s<.18?smoothstep(0.,.18,s):1.-smoothstep(.18,1.,s); return .9+pow(r,1.3)*(1.9+1.7*vn(vec2(z*.05,floor(ph))))+uSurto*9.5; }
        vec2 local(vec2 p){ vec2 q=p-uO.xz; return vec2(dot(q,uFrame.xy),dot(q,uFrame.zw)); }
        float pegada(vec2 q){ vec2 e=q/vec2(.12,.05); return smoothstep(1.,.45,length(e)); }
        /** pisadas: a faixa onde as filas andaram */
        float pisadas(vec2 lq){ float az=abs(lq.y); if(lq.x>-.8||lq.x<-25.||az<uFila.x-1.4||az>uFila.y+1.9) return 0.; vec2 g=vec2(lq.x*1.5,az*1.7); vec2 i=floor(g),f=fract(g)-.5; float h=h21(i); if(h<.55) return 0.; float a=(h21(i+3.)-.5)*1.4; vec2 o=(vec2(h21(i+7.),h21(i+11.))-.5)*.45; vec2 q=(f-o)/vec2(1.5,1.7); q=mat2(cos(a),-sin(a),sin(a),cos(a))*q; return pegada(q)*(.45+.55*h); }
        float sombras(vec2 p){ vec2 L2=normalize(-uSolDir.xz+1e-4), P2=vec2(-L2.y,L2.x); float comp=1.2+6.*smoothstep(.25,.02,uSolDir.y), s=0.; for(int i=0;i<${N_FILA * 2};i++){ vec4 g=uGente[i]; if(g.z<.01) continue; vec2 d=p-g.xy; float al=dot(d,L2), ac=abs(dot(d,P2)); s=max(s,g.z*smoothstep(.24,.06,ac+max(0.,-al)*1.4)*smoothstep(comp,0.,al)); } return s; }
        void main(){ if(uReflexo>.5) discard;
          vec3 w=vW; vec2 p=w.xz; float dx=w.x-costaX(w.z); vec2 lq=local(p); vec3 V=normalize(cameraPosition-w); float D=length(cameraPosition-w);
          float al=alcance(w.z), xr=-al; float sob=smoothstep(xr-.04,xr+.35,dx); // debaixo do espraiado
          float molhada=smoothstep(-11.-uSurto*4.-vn(p*.4)*1.6,-7.8-uSurto*4.,dx); molhada=max(molhada,sob);
          // o nome: sulco na areia, que a onda lava
          vec2 nu=vec2(lq.y-uNomeA.y,lq.x-uNomeA.x)/uNomeA.z+.5; float nm=0.; vec2 ng=vec2(0.);
          if(nu.x>0.&&nu.y>0.&&nu.x<1.&&nu.y<1.){ float e=1.6/${NOME}.; float lav=1.-uLava*smoothstep(.25,.75,vn(p*1.9)*.7+vn(p*7.)*.3+.15); float a=texture2D(uNome,nu).r; nm=a*lav; ng=vec2(texture2D(uNome,nu+vec2(e,0.)).r-texture2D(uNome,nu-vec2(e,0.)).r,texture2D(uNome,nu+vec2(0.,e)).r-texture2D(uNome,nu-vec2(0.,e)).r)*lav; ng=vec2(ng.x*uFrame.z+ng.y*uFrame.x,ng.x*uFrame.w+ng.y*uFrame.y); }
          // marcas de onda na areia molhada, pisadas, o rastro do copo
          float on=(vn(vec2(dx*2.4+vn(p*.25)*4.,lq.y*.35))-.5)*molhada; float pis=pisadas(lq)*(1.-sob*.6);
          float cd=length((lq-uCopo.xy)/vec2(1.3,1.8)); float copo=smoothstep(1.7,.6,cd)*uCopo.w; float trilha=smoothstep(.9,.25,abs(lq.y-uCopo.y))*step(uCopo.x,lq.x)*uCopo.w;
          vec3 n=normalize(vec3(-ng.x*3.2+on*.25,1.,-ng.y*3.2));
          vec3 alb=areiaCor(p,max(molhada,max(copo,trilha*.8))); alb*=1.-.4*nm; alb*=1.-.22*pis; alb*=1.+.08*on;
          // o calcadao: concreto e o meio-fio
          float calc=smoothstep(-57.,-58.5,dx); alb=mix(alb,vec3(.16,.155,.15)*(.7+.4*fbm(p*.3)),calc); alb=mix(alb,vec3(.42,.4,.37),smoothstep(-56.8,-57.,dx)*(1.-calc));
          vec3 luz=ceuBase(vec3(n.x*.3,.62,n.z*.3))*1.15+uHor*.3+uSolCor*uSolF*(max(dot(n,uSolDir),0.)*1.7+.18*uDia);
          vec3 c=alb*luz*(1.-.55*sombras(p)*(.4+.6*uSolF));
          // areia molhada espelha: o ceu e quem esta em pe
          vec3 Nr=normalize(vec3(n.x*.5,1.,n.z*.5)); float fr=.02+.98*pow(1.-max(dot(Nr,V),0.),5.); vec4 pr=uMatR*vec4(w.x,0.,w.z,1.); vec2 ru=pr.xy/pr.w+Nr.xz*.025;
          vec3 R=vec3(0.); for(int k=0;k<3;k++){ float f=float(k)-1.; R+=min(texture2D(uRefl,clamp(ru+vec2(0.,f*.006),.001,.999)).rgb,vec3(1.6)); } R/=3.;
          float espelho=molhada*(.3+.7*sob)*(1.-nm*.6); c=mix(c,R,clamp(fr*espelho*1.15,0.,.92));
          // a lamina do espraiado e a renda de espuma na frente dela
          vec3 agua=c*vec3(.62,.74,.78); c=mix(c,agua+R*fr*.4,sob*.55);
          vec3 esp=ceuBase(vec3(0.,.8,0.))*1.6+uSolCor*uSolF*.8+vec3(.02);
          float borda=exp(-pow((dx-xr)*4.2,2.))*smoothstep(.35,.7,fbm(p*vec2(3.,1.6)+uT*.35))*(.55+.45*vn(p*11.));
          float renda=smoothstep(.55,.8,fbm(p*vec2(6.,3.4)+vec2(uT*.25,0.)))*sob*smoothstep(xr+2.6,xr,dx)*.6;
          c+=esp*(borda*.85+renda*.35)*(1.-calc);
          // o que veio na rede acende a areia em volta do copo
          c+=vec3(.04,.4,.62)*copo*(.3+.7*fbm(p*2.+uT*.6))*uCopo.z*(1.-uDia*.8);
          float f=fBruma(D); c=mix(c,cBruma((w-cameraPosition)/D),f);
          gl_FragColor=vec4(c,1.); }`
    }));
    this.areia.frustumCulled = false; this.areia.renderOrder = -4;

    // ---- a boca da rede: cortica sobre a agua, presa no cabo de cima
    this.cortica = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 9, 7).scale(1.2, 0.75, 1), materia({ relevo: true, cor: `alb=mix(vec3(.36,.22,.11),vec3(.55,.4,.22),vn3(l*30.)); emi=vec3(.04,.36,.5)*uVivo*(1.-uDia)*.25; spec=.08; ${SOL}` }), CORTICAS);
    this.cortica.frustumCulled = false; this.cortica.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // ---- o copo: malha de losango, cheia do que brilha
    this.copoM = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: `${RUIDO} uniform float uT; varying vec2 vU; varying vec3 vW; void main(){ vU=uv; vec3 p=position; p+=normal*(vn(uv*vec2(9.,4.)+uT*.8)-.5)*.12; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${RUIDO}${CEU} uniform float uPeixeLuz; varying vec2 vU; varying vec3 vW;
        void main(){ vec2 g=vU*vec2(90.,22.); vec2 dm=abs(fract(vec2(g.x+g.y,g.x-g.y)*.5)-.5); float fio=smoothstep(.07,.0,min(dm.x,dm.y));
          float dentro=(.5+.5*fbm(vW.xz*2.+uT*.9))*smoothstep(1.,.2,vU.y);
          vec3 c=vec3(.18,.15,.1)*(uMeio+uHor*.5+uSolCor*uSolF*.6)*fio+vec3(.05,.55,.85)*dentro*uPeixeLuz*(1.-uDia*.75)*.9;
          gl_FragColor=vec4(c,clamp(fio*.85+dentro*uPeixeLuz*.5,0.,1.)); }` }));
    this.copoM.frustumCulled = false; this.copoM.renderOrder = 2;
    // ---- o que veio: luz que pula na areia e volta nadando
    const pg = new THREE.BufferGeometry(), pa = new Float32Array(PEIXES * 4); for (let i = 0; i < PEIXES * 4; i++) pa[i] = Math.random();
    pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PEIXES * 3), 3)); pg.setAttribute('aR', new THREE.BufferAttribute(pa, 4));
    this.peixes = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `${COSTA_X} uniform float uT,uAltura,uSolta,uPeixeLuz; uniform vec3 uCopoP; uniform vec4 uFrame; attribute vec4 aR; varying float vA,vK;
        void main(){ vec2 n=uFrame.xy, t=uFrame.zw; float k=clamp(uSolta*1.7-aR.w*.7,0.,1.); vec2 o=n*((aR.x-.5)*2.2+k*(5.+aR.x*12.))+t*((aR.y-.5)*3.2*(1.+k*1.5)+sin(uT*2.+aR.z*20.)*k*.6);
          vec3 p=uCopoP+vec3(o.x,0.,o.y); float pula=abs(sin(uT*(5.+aR.w*9.)+aR.z*40.))*(.28+.2*aR.z)*(1.-k)*(1.-k);
          float ch=clamp((costaX(p.z)-p.x)*.055,-2.,4.)-.04; p.y=max(ch,0.)+.06+pula+aR.z*.25*(1.-k); if(p.x>costaX(p.z)) p.y=mix(p.y,-.25,smoothstep(0.,4.,p.x-costaX(p.z)));
          vA=uPeixeLuz*(1.-smoothstep(.6,1.,k))*(.5+.5*sin(uT*(3.+aR.y*7.)+aR.x*30.)); vK=aR.y;
          vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uAltura*.09/max(1.,-mv.z),2.,46.); }`,
      fragmentShader: 'uniform float uDia; varying float vA,vK; void main(){ vec2 q=gl_PointCoord-.5; q.x*=1.8; float d=length(q)*2.; gl_FragColor=vec4(mix(vec3(.15,.7,1.),vec3(.8,1.,1.),vK)*(exp(-d*3.)*1.3+smoothstep(.3,.0,d)*1.2)*vA*(1.-uDia*.6)*smoothstep(1.,.6,d),1.); }' }));
    this.peixes.frustumCulled = false; this.peixes.renderOrder = 5;

    this.grupo.add(this.areia, this.cortica, this.copoM, this.peixes, this.gente.grupo, ...this.cabos.map((c) => c.malha)); this.grupo.visible = false;
  }

  /** do sistema da praia para o mundo, no chao (y relativo a areia) */
  noChao(dx: number, dz: number, y: number, out: THREE.Vector3) { out.copy(this.O).addScaledVector(this.n, dx).addScaledVector(this.t, dz); out.y = alturaAreia(out.x, out.z) + y; return out; }
  /** no mar: y relativo a onda, nunca abaixo da areia */
  naAgua(dx: number, dz: number, y: number, tt: number, out: THREE.Vector3) { out.copy(this.O).addScaledVector(this.n, dx).addScaledVector(this.t, dz); const k = THREE.MathUtils.smoothstep(dx, 2, 45); out.y = Math.max(onda(out.x, out.z, tt) * k + y, alturaAreia(out.x, out.z) + Math.max(0, y)); return out; }
  /** do mundo para (dx, dz) */
  local(p: THREE.Vector3, out: THREE.Vector2) { const x = p.x - this.O.x, z = p.z - this.O.z; return out.set(x * this.n.x + z * this.n.z, x * this.t.x + z * this.t.z); }

  montar(refl: THREE.Texture, matR: THREE.Matrix4) { this.grupo.visible = true; this.recolher(false); this.u.uRefl.value = refl; this.u.uMatR.value = matR; this.veio = 0; this.boca = BOCA0; this.fundo = FUNDO0; this.gente.reiniciar(); this.u.uSurto.value = this.u.uLava.value = this.u.uSolta.value = 0; this.u.uCopo.value.w = 0; this.limparNome(); }
  desmontar() { this.grupo.visible = false; }
  /** de manha a rede ja foi recolhida: sobra a areia */
  recolher(sim: boolean) { this.cortica.visible = this.copoM.visible = !sim; this.cabos.forEach((c) => (c.malha.visible = !sim)); }

  /** ponto da boca da rede: k 0..1 de um cabo ao outro, passando pelo copo */
  boca_(k: number, tt: number, out: THREE.Vector3) {
    const a = (k - 0.5) * Math.PI, c = Math.cos(a), dx = 0.4 + this.fundo * Math.pow(c, 0.72) + Math.sin(k * 23 + tt * 0.4) * 0.15 * c, dz = this.boca * Math.sin(a) * (1 + 0.18 * c);
    return this.naAgua(dx, dz, 0.03, tt, out);
  }
  /**
   * veio: 0..1 quanto a rede ja chegou. u: velocidade do cabo. puxao: tranco. saindo: gente indo embora.
   * luz: quanto o que veio brilha. solta: o que veio voltando para o mar
   */
  atualizar(tt: number, dt: number, veio: number, u: number, puxao: number, saindo: number, luz: number, solta: number, cam: THREE.Vector3) {
    if (!this.grupo.visible) return;
    this.veio = veio; const e = Math.pow(veio, 0.9);
    this.boca = THREE.MathUtils.lerp(BOCA0, BOCA1, Math.pow(veio, 0.75)); this.fundo = THREE.MathUtils.lerp(FUNDO0, -1.4, e);
    this.gente.atualizar(tt, dt, u, puxao, saindo, this.boca, this);
    this.gente.pes.forEach((g, i) => this.u.uGente.value[i].copy(g)); this.u.uFila.value.set(this.boca, BOCA0, 0, 0);
    // cortica
    for (let i = 0; i < CORTICAS; i++) { this.boca_(i / (CORTICAS - 1), tt, this.a); this.m.makeRotationY(i * 1.7); this.m.setPosition(this.a); this.cortica.setMatrixAt(i, this.m); } this.cortica.instanceMatrix.needsUpdate = true;
    // o copo vem no meio da boca; na areia ele assenta e se abre
    this.boca_(0.5, tt, this.copo); const naAreia = THREE.MathUtils.smoothstep(this.fundo, 1.5, -1);
    this.copo.y = THREE.MathUtils.lerp(this.copo.y - 0.45, alturaAreia(this.copo.x, this.copo.z) - 0.05, naAreia);
    this.copoM.position.copy(this.copo); this.m.makeBasis(this.n, CIMA, this.t); this.copoM.quaternion.setFromRotationMatrix(this.m); this.copoM.scale.set(THREE.MathUtils.lerp(1.5, 1.9, naAreia), THREE.MathUtils.lerp(0.55, 0.6, naAreia) * (1 - solta * 0.6), THREE.MathUtils.lerp(2.2, 1.6, naAreia));
    this.u.uCopoP.value.copy(this.copo); this.u.uPeixeLuz.value = luz; this.u.uSolta.value = solta;
    const lc = this.local(this.copo, new THREE.Vector2()); this.u.uCopo.value.set(lc.x, lc.y, luz, naAreia);
    // os cabos: da ponta da rede, pelas maos da fila, ate a rodilha na areia
    for (const l of [1, -1]) {
      const pts: THREE.Vector3[] = [this.boca_(l > 0 ? 1 : 0, tt, new THREE.Vector3())];
      const maos = this.gente.pessoas.map((p, i) => ({ p, m: this.gente.maos[i] })).filter((x) => x.p.fila === l && x.m.y > -50).sort((a, b) => a.p.d - b.p.d);
      if (maos.length) pts.push(this.noChao(-0.6, l * this.boca, 0.35, new THREE.Vector3()));
      for (const x of maos) pts.push(x.m.clone());
      const ult = maos.length ? maos[maos.length - 1].p.d : 0; pts.push(this.noChao(-FRENTE - ult - 1.6, l * this.boca, 0.04, new THREE.Vector3()), this.noChao(-FIM_FILA - 2.4, l * (this.boca + 0.6), 0.05, new THREE.Vector3()));
      this.cabos[l > 0 ? 0 : 1].tracar(pts, cam);
    }
  }

  // ---------- o nome ----------
  limparNome() { const x = this.nomeX; if (!x) return; x.fillStyle = '#000'; x.fillRect(0, 0, NOME, NOME); this.nomeT.needsUpdate = true; this.escrito = 0; this.ultimo = null; this.u.uLava.value = 0; }
  /** o quadrado de areia que recebe o nome, centrado em (dx, dz), com lado em metros. No canvas, x anda pela orla e o alto e o mar: quem olha da areia para o mar le o nome direito */
  areaDoNome(dx: number, dz: number, lado: number) { this.u.uNomeA.value.set(dx, dz, lado, 0); }
  private uvDe(p: THREE.Vector3) { const l = this.local(p, new THREE.Vector2()), A = this.u.uNomeA.value; return new THREE.Vector2(((l.y - A.y) / A.z + 0.5) * NOME, (1 - ((l.x - A.x) / A.z + 0.5)) * NOME); }
  /** um traco do dedo na areia: novo comeca outro risco */
  riscar(p: THREE.Vector3, novo: boolean) {
    const x = this.nomeX; if (!x) return; const q = this.uvDe(p); if (q.x < 0 || q.y < 0 || q.x > NOME || q.y > NOME) { this.ultimo = null; return; }
    const de = novo || !this.ultimo ? q : this.ultimo; const larg = NOME / this.u.uNomeA.value.z * 0.13;
    x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = larg * 0.6; x.lineWidth = larg; x.beginPath(); x.moveTo(de.x, de.y); x.lineTo(q.x + 0.01, q.y); x.stroke();
    this.escrito += de.distanceTo(q) / NOME * this.u.uNomeA.value.z; this.ultimo = q; this.nomeT.needsUpdate = true;
  }
  soltarDedo() { this.ultimo = null; }
  /** quem prefere o teclado: o nome escrito por inteiro, em italico, no meio da area */
  digitar(txt: string, fonte: string) {
    const x = this.nomeX; if (!x) return; x.fillStyle = '#000'; x.fillRect(0, 0, NOME, NOME); txt = txt.trim().slice(0, 28); if (!txt) { this.limparNome(); return; }
    let tam = 190; x.font = `italic 500 ${tam}px ${fonte}`; const w = x.measureText(txt).width; if (w > NOME * 0.86) { tam *= (NOME * 0.86) / w; x.font = `italic 500 ${tam}px ${fonte}`; }
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#fff'; x.shadowBlur = 6; x.fillText(txt, NOME / 2, NOME / 2); this.nomeT.needsUpdate = true; this.escrito = txt.length * 0.6;
  }
}
