/**
 * A COMPANHA: a turma de terra que puxa a rede do arrastao. E feita da mesma ardentia do mar: so aparece no escuro.
 * De dia ela continua la, ninguem ve. Ficam as pegadas, as sombras um instante, e o cabo largado na areia.
 *
 * Cada pessoa e um esqueleto (bacia, tronco, cabeca, bracos e pernas com IK de dois ossos) animado por:
 * pe plantado (o pe nao escorrega: so sai do lugar quando o corpo se afasta dele, e assenta adiante), troca de peso
 * (a bacia desce quando os pes abrem), tranco do cabo com mola (inclina no puxao e volta), respiracao, atraso de cada um.
 * O corpo e uma nuvem de pontos presa aos ossos, calculada aqui na CPU e desenhada aditiva, com cintilacao.
 *
 * Tres modos: 'puxa' (no cabo, de costas para a terra), 'volta' (quem chegou no fim da fila larga e volta pela beira)
 * e 'beira' (a rede chegou: cada um larga o cabo e vai ficar em pe na beira, olhando o mar).
 */
import * as THREE from 'three';
import { movel, entre, rnd } from '../nucleo/comum';
import { L } from './luz';

export const N_FILA = movel ? 9 : 12;
export const ESPACO = 1.45, FRENTE = 1.7, FIM_FILA = FRENTE + N_FILA * ESPACO + 0.6;

/** o que a companha precisa saber da praia (sem importar praia.ts) */
export interface Chao { n: THREE.Vector3; t: THREE.Vector3; noChao(dx: number, dz: number, y: number, out: THREE.Vector3): THREE.Vector3; altura(x: number, z: number): number }

const CIMA = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _x = new THREE.Vector3(), _z = new THREE.Vector3();

/** dois ossos: a junta do meio sai para o lado de `dobra` */
function ik(j: THREE.Vector3, p: THREE.Vector3, a: number, b: number, dobra: THREE.Vector3, saida: THREE.Vector3) {
  _d.subVectors(p, j); const d = THREE.MathUtils.clamp(_d.length(), 0.05, a + b - 0.002); _d.normalize();
  const ao = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - ao * ao));
  _x.copy(dobra).addScaledVector(_d, -dobra.dot(_d)).normalize(); return saida.copy(j).addScaledVector(_d, ao).addScaledVector(_x, h);
}
const mola = (x: number, v: number, alvo: number, k: number, amort: number, dt: number) => { const a = (alvo - x) * k - v * amort; v += a * dt; return [x + v * dt, v]; };
const suave = (x: number) => x * x * (3 - 2 * x);

// juntas
const J = { bacia: 0, peito: 1, cabeca: 2, ombroE: 3, cotE: 4, maoE: 5, ombroD: 6, cotD: 7, maoD: 8, quadE: 9, joelhoE: 10, tornE: 11, quadD: 12, joelhoD: 13, tornD: 14, pontaE: 15, pontaD: 16, topo: 17, pescoco: 18 } as const;
const NJ = 19;
/** segmentos do corpo: de, para, raio (largura, fundura), pontos (computador). Raio negativo: esfera em `de` */
const SEG: [number, number, number, number, number][] = [
  [J.bacia, J.peito, 0.155, 0.1, 190], [J.peito, J.pescoco, 0.05, 0.05, 10], [J.cabeca, J.cabeca, -0.105, 0, 78],
  [J.ombroE, J.cotE, 0.046, 0.046, 26], [J.cotE, J.maoE, 0.038, 0.038, 22], [J.maoE, J.maoE, -0.04, 0, 8],
  [J.ombroD, J.cotD, 0.046, 0.046, 26], [J.cotD, J.maoD, 0.038, 0.038, 22], [J.maoD, J.maoD, -0.04, 0, 8],
  [J.quadE, J.joelhoE, 0.075, 0.07, 36], [J.joelhoE, J.tornE, 0.052, 0.05, 28], [J.tornE, J.pontaE, 0.035, 0.03, 10],
  [J.quadD, J.joelhoD, 0.075, 0.07, 36], [J.joelhoD, J.tornD, 0.052, 0.05, 28], [J.tornD, J.pontaD, 0.035, 0.03, 10],
  [J.topo, J.topo, 0, 0, 52] // chapeu de palha (aba e copa); quem nao tem chapeu ganha mais cabeca
];

export interface Pessoa {
  fila: number; d: number; modo: 'puxa' | 'volta' | 'beira';
  /** raiz no chao e para onde olha */
  B: THREE.Vector3; f: THREE.Vector3; vB: THREE.Vector3;
  pe: [THREE.Vector3, THREE.Vector3]; de: [THREE.Vector3, THREE.Vector3]; para: [THREE.Vector3, THREE.Vector3]; passo: [number, number]; durPasso: number;
  inclina: number; vInclina: number; ritmo: number; atraso: number; alt: number; corpo: number; chapeu: boolean; maosNaCintura: boolean;
  /** onde fica na beira, e quando some de manha (0..1 na ordem) */
  beira: THREE.Vector2; ordem: number; vis: number; sombra: number; espera: number;
  juntas: THREE.Vector3[];
}

export class Companha {
  pontos: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  pessoas: Pessoa[] = [];
  /** maos no cabo (y -99: soltas) e pes no chao (x, z, sombra) */
  maos: THREE.Vector3[] = []; pes: THREE.Vector4[] = [];
  /** cada pe que assenta deixa uma pegada: (ponto, direcao) */
  aoPisar: (p: THREE.Vector3, f: THREE.Vector3, lado: number) => void = () => {};
  u = { uMostra: { value: 1 } };
  private pos: Float32Array; private fade: Float32Array; private aPos: THREE.BufferAttribute; private aFade: THREE.BufferAttribute;
  /** por ponto: segmento, t ao longo, angulo, raio relativo */
  private ordemBeira: number[] = []; private sorteBeira: number[][] = [];
  /** onde cada um fica na beira; em retrato a fila aperta, senao some pelas bordas da tela */
  espalhar(retrato: boolean) {
    const vao = retrato ? 1.15 : 3.4, passo = retrato ? 0.85 : 1.35;
    this.ordemBeira.forEach((i, j) => { const lado = j % 2 ? 1 : -1, m = Math.floor(j / 2), r = this.sorteBeira[i]; this.pessoas[i].beira.set(-1.5 - r[0] * 1.6, lado * (vao + m * passo + r[1] * passo * 0.45)); });
  }
  private seg: Uint8Array; private prm: Float32Array; private dono: Uint16Array; private n = 0;

  constructor() {
    const total = N_FILA * 2, k = movel ? 0.55 : 1;
    for (let i = 0; i < total; i++) {
      const fila = i < N_FILA ? 1 : -1;
      this.pessoas.push({ fila, d: (i % N_FILA) * ESPACO + entre(-0.2, 0.2), modo: 'puxa', B: new THREE.Vector3(), f: new THREE.Vector3(1, 0, 0), vB: new THREE.Vector3(),
        pe: [new THREE.Vector3(NaN), new THREE.Vector3(NaN)], de: [new THREE.Vector3(), new THREE.Vector3()], para: [new THREE.Vector3(), new THREE.Vector3()], passo: [-1, -1], durPasso: 0.32,
        inclina: 0.2, vInclina: 0, ritmo: rnd() * 6.28, atraso: entre(0, 0.45), alt: entre(0.93, 1.07), corpo: entre(0.9, 1.22), chapeu: rnd() < 0.55, maosNaCintura: rnd() < 0.4,
        beira: new THREE.Vector2(), ordem: rnd(), vis: 1, sombra: 1, espera: 0, juntas: Array.from({ length: NJ }, () => new THREE.Vector3()) });
      this.maos.push(new THREE.Vector3(0, -99, 0)); this.pes.push(new THREE.Vector4());
    }
    // a beira: espalhados ao longo da agua, com um vao no meio para quem escreve o nome
    this.ordemBeira = this.pessoas.map((_, i) => i).sort(() => rnd() - 0.5);
    this.sorteBeira = this.pessoas.map(() => [rnd(), rnd()]);
    this.espalhar(false);

    // a nuvem de pontos: cada pessoa sorteia a sua
    const seg: number[] = [], prm: number[] = [], dono: number[] = [], rr: number[] = [];
    this.pessoas.forEach((p, i) => {
      for (let s = 0; s < SEG.length; s++) {
        let q = Math.round(SEG[s][4] * k); if (s === SEG.length - 1 && !p.chapeu) continue; if (s === 2 && !p.chapeu) q += Math.round(30 * k);
        for (let j = 0; j < q; j++) { seg.push(s); dono.push(i); rr.push(rnd()); prm.push(rnd(), rnd() * Math.PI * 2, rnd() < 0.8 ? entre(0.86, 1.02) : entre(0.3, 0.86)); }
      }
    });
    this.n = seg.length; this.seg = Uint8Array.from(seg); this.prm = Float32Array.from(prm); this.dono = Uint16Array.from(dono);
    this.pos = new Float32Array(this.n * 3); this.fade = new Float32Array(this.n);
    const g = new THREE.BufferGeometry(); this.aPos = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage); this.aFade = new THREE.BufferAttribute(this.fade, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('aF', this.aFade); g.setAttribute('aR', new THREE.BufferAttribute(Float32Array.from(rr), 1));
    this.pontos = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float aF,aR; uniform float uT,uAltura,uMostra,uDia; varying float vA,vR;
        void main(){ vec3 p=position; float r2=fract(aR*91.7),r3=fract(aR*517.3),r4=fract(aR*33.1); float some=1.-aF;
          p+=vec3(sin(uT*1.7+aR*60.),sin(uT*1.3+aR*80.),cos(uT*1.9+aR*40.))*.007;
          /* quem some vira faisca: sobe e espalha */
          p+=vec3(r2-.5,.6+r3*1.4,r4-.5)*some*some*(.5+1.5*r3);
          /* um pouco da luz pinga do corpo na areia */
          float pinga=step(.95,r2)*fract(uT*(.25+.3*r4)+r3); p.y-=pinga*1.3;
          vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
          float tw=.5+.5*pow(.5+.5*sin(uT*(1.2+r2*3.5)+aR*90.),2.);
          vA=aF*tw*(1.-pinga*.6)*uMostra*(1.-smoothstep(.0,.4,some)*.4); vR=r3;
          gl_PointSize=clamp(uAltura*(.02+.022*r3)/max(.6,-mv.z),1.,7.); }`,
      fragmentShader: `uniform float uDia; varying float vA,vR; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard;
          vec3 c=mix(vec3(.04,.42,.85),vec3(.6,1.,1.),vR*vR); gl_FragColor=vec4(c*pow(1.-d,1.5)*vA*1.15*(1.-uDia*.85),1.); }` }));
    this.pontos.frustumCulled = false; this.pontos.renderOrder = 6;
  }

  reiniciar() { this.pessoas.forEach((p, i) => { p.d = (i % N_FILA) * ESPACO + entre(-0.2, 0.2); p.modo = 'puxa'; p.pe[0].set(NaN, 0, 0); p.pe[1].set(NaN, 0, 0); p.passo = [-1, -1]; p.vis = 1; p.sombra = 1; p.inclina = 0.2; p.vInclina = 0; }); }

  /**
   * u: velocidade do cabo (m/s, para a terra). puxao: o tranco de agora (0..1). solto: a rede chegou, cada um larga o cabo.
   * some: 0..1, a manha apagando a companha (cada um na sua vez). boca: meia distancia entre as filas.
   */
  atualizar(t: number, dt: number, u: number, puxao: number, solto: boolean, some: number, boca: number, pr: Chao) {
    dt = Math.min(dt, 0.05);
    const lado = new THREE.Vector3(), up = new THREE.Vector3(), alvo = new THREE.Vector3(), quer = new THREE.Vector3(), B0 = new THREE.Vector3(), ol = new THREE.Vector3();
    this.pessoas.forEach((p, i) => {
      const jj = p.juntas; B0.copy(p.B);
      // ---- onde a raiz quer estar
      if (solto && p.modo !== 'beira') { p.modo = 'beira'; p.espera = 0.4 + p.atraso * 3 + rnd() * 1.5; }
      let anda = 0;
      if (p.modo === 'puxa') { p.d += u * dt; if (p.d > FIM_FILA) p.modo = 'volta'; pr.noChao(-FRENTE - p.d, p.fila * boca, 0, p.B); }
      else if (p.modo === 'volta') { p.d -= 1.45 * dt; if (p.d < 0.2) { p.d = 0.2; p.modo = 'puxa'; } pr.noChao(-FRENTE - p.d, p.fila * (boca + 1.3), 0, p.B); anda = 1.45; }
      else { // vai para a beira e fica
        pr.noChao(p.beira.x, p.beira.y, 0, alvo); quer.subVectors(alvo, p.B).setY(0); const dist = quer.length();
        p.espera -= dt; if (dist > 0.08 && p.espera < 0) { const v = Math.min(1.1, dist * 1.2, -p.espera * 1.5); p.B.addScaledVector(quer.normalize(), Math.min(dist, v * dt)); anda = v; }
        p.B.y = pr.altura(p.B.x, p.B.z);
      }
      if (!Number.isFinite(B0.x) || B0.distanceTo(p.B) > 3) B0.copy(p.B);
      p.vB.subVectors(p.B, B0).multiplyScalar(1 / Math.max(dt, 1e-3));
      // ---- para onde olha: o mar; andando para a beira, para onde vai, e depois o mar
      ol.copy(pr.n); if (p.modo === 'beira' && anda > 0.25) ol.copy(p.vB).setY(0).normalize().lerp(pr.n, 0.25).normalize();
      p.f.lerp(ol, 1 - Math.exp(-dt * 3)).setY(0).normalize(); lado.set(p.f.z, 0, -p.f.x);

      // ---- tranco: cada um no seu ritmo, o puxao da pessoa chega com atraso
      const puxa = p.modo === 'puxa';
      p.ritmo += dt * (1.9 + u * 2.4); const bracada = Math.pow(Math.max(0, Math.sin(p.ritmo)), 2);
      const esforco = puxa ? Math.min(1.2, 0.3 + 0.55 * bracada * (0.4 + u) + puxao * (1 - p.atraso * 0.6)) : 0;
      const respira = Math.sin(t * (1.6 + p.atraso) + i) * 0.02;
      [p.inclina, p.vInclina] = mola(p.inclina, p.vInclina, (puxa ? 0.2 + 0.32 * esforco : p.modo === 'volta' ? 0.07 : 0.03) + respira, 38, 7.5, dt);
      up.copy(CIMA).multiplyScalar(Math.cos(p.inclina)).addScaledVector(p.f, -Math.sin(p.inclina)).normalize();

      // ---- os pes: plantados; so saem quando o corpo se afasta deles
      const largo = 0.11 * p.corpo, limiar = puxa ? 0.2 : 0.3, alto = puxa ? 0.06 : 0.1;
      p.durPasso = THREE.MathUtils.clamp(0.46 - p.vB.length() * 0.12, 0.24, 0.46);
      const lugar = [new THREE.Vector3(), new THREE.Vector3()], erro = [0, 0];
      for (const k of [0, 1] as const) {
        const s = k ? -1 : 1; lugar[k].copy(p.B).addScaledVector(lado, s * largo); if (puxa) lugar[k].addScaledVector(p.f, k ? 0.16 : -0.12); // um pe firmado adiante, o outro atras
        if (!Number.isFinite(p.pe[k].x) || p.pe[k].distanceTo(lugar[k]) > 2) { p.pe[k].copy(lugar[k]); p.passo[k] = -1; }
        erro[k] = p.pe[k].distanceTo(lugar[k]);
        if (p.passo[k] >= 0) {
          p.passo[k] += dt / p.durPasso; const e = suave(Math.min(1, p.passo[k]));
          p.pe[k].lerpVectors(p.de[k], p.para[k], e); p.pe[k].y += Math.sin(Math.PI * Math.min(1, p.passo[k])) * alto;
          if (p.passo[k] >= 1) { p.passo[k] = -1; p.pe[k].copy(p.para[k]); this.aoPisar(p.pe[k], p.f, s); }
        }
      }
      if (p.passo[0] < 0 && p.passo[1] < 0) { const k = erro[0] >= erro[1] ? 0 : 1; if (erro[k] > limiar) { p.passo[k] = 0; p.de[k].copy(p.pe[k]); p.para[k].copy(lugar[k]).addScaledVector(_b.copy(p.vB).setY(0), p.durPasso * 0.6); p.para[k].y = pr.altura(p.para[k].x, p.para[k].z); } }
      else if (Math.max(erro[0], erro[1]) < 0.04 && p.modo === 'beira' && anda < 0.05) { /* parado: o peso passeia de um pe para o outro */ }

      // ---- bacia: entre os pes, desce quando eles abrem; no tranco vai para tras
      const abre = Math.hypot(p.pe[0].x - p.pe[1].x, p.pe[0].z - p.pe[1].z), perna = 0.91 * p.alt;
      const hy = Math.sqrt(Math.max(0.3, perna * perna - (abre * 0.5) ** 2)) * 0.97 - 0.06 * esforco;
      jj[J.bacia].set((p.pe[0].x + p.pe[1].x) * 0.5, p.B.y + hy, (p.pe[0].z + p.pe[1].z) * 0.5).lerp(_a.copy(p.B).setY(p.B.y + hy), 0.55).addScaledVector(p.f, -Math.sin(p.inclina) * 0.2);
      jj[J.bacia].addScaledVector(lado, Math.sin(p.ritmo * 0.5) * 0.015 * (puxa ? 1 : 0) + (p.modo === 'beira' ? Math.sin(t * 0.4 + i * 1.7) * 0.03 : 0));
      jj[J.peito].copy(jj[J.bacia]).addScaledVector(up, 0.5 * p.alt);
      // cabeca compensa: olha o cabo, o mar ou o ceu
      const cab = _x.copy(up).addScaledVector(p.f, puxa ? 0.5 : 0.1).addScaledVector(CIMA, 0.4).normalize();
      jj[J.pescoco].copy(jj[J.peito]).addScaledVector(cab, 0.09 * p.alt); jj[J.cabeca].copy(jj[J.peito]).addScaledVector(cab, 0.21 * p.alt);
      jj[J.topo].copy(jj[J.peito]).addScaledVector(cab, 0.3 * p.alt);
      // pernas
      for (const k of [0, 1] as const) {
        const s = k ? -1 : 1, q = k ? J.quadD : J.quadE, jo = k ? J.joelhoD : J.joelhoE, to = k ? J.tornD : J.tornE, po = k ? J.pontaD : J.pontaE;
        jj[q].copy(jj[J.bacia]).addScaledVector(lado, s * 0.095 * p.corpo);
        jj[to].copy(p.pe[k]).addScaledVector(CIMA, 0.07);
        ik(jj[q], jj[to], 0.46 * p.alt, 0.45 * p.alt, p.f, jj[jo]);
        jj[po].copy(p.pe[k]).addScaledVector(p.f, 0.17).addScaledVector(CIMA, 0.025);
      }
      // bracos: no cabo, soltos andando, na cintura ou caidos na beira
      for (const k of [0, 1] as const) {
        const s = k ? -1 : 1, o = k ? J.ombroD : J.ombroE, c = k ? J.cotD : J.cotE, m = k ? J.maoD : J.maoE;
        jj[o].copy(jj[J.peito]).addScaledVector(lado, s * 0.19 * p.corpo).addScaledVector(up, -0.05);
        if (puxa) { pr.noChao(-FRENTE - p.d + (k ? 0.3 : 0.62), p.fila * boca, 0, jj[m]); jj[m].y = jj[J.bacia].y + 0.06 + 0.03 * esforco; }
        else if (p.modo === 'beira' && anda < 0.25 && p.maosNaCintura) jj[m].copy(jj[J.bacia]).addScaledVector(lado, s * 0.2 * p.corpo).addScaledVector(up, 0.06).addScaledVector(p.f, 0.03);
        else { const bal = Math.sin((p.pe[0].distanceTo(jj[J.bacia]) - p.pe[1].distanceTo(jj[J.bacia])) * 6) * Math.min(1, anda); jj[m].copy(jj[o]).addScaledVector(CIMA, -0.56 * p.alt).addScaledVector(p.f, s * bal * 0.16 + 0.04).addScaledVector(lado, s * 0.06); }
        ik(jj[o], jj[m], 0.3 * p.alt, 0.28 * p.alt, _z.set(0, -1, 0).addScaledVector(lado, s * 0.6).addScaledVector(p.f, puxa ? -0.3 : -0.5), jj[c]);
      }
      this.maos[i].copy(jj[J.maoE]).setY(puxa ? jj[J.maoE].y : -99);
      // ---- some de manha, cada um na sua vez; a sombra fica um pouco mais
      const meu = THREE.MathUtils.clamp((some - p.ordem * 0.6) / 0.4, 0, 1);
      p.vis = 1 - meu; p.sombra = 1 - THREE.MathUtils.clamp((some - p.ordem * 0.6 - 0.25) / 0.4, 0, 1);
      this.pes[i].set(p.B.x, p.B.z, p.sombra, 0);
    });
    this.pele();
  }

  /** os pontos de cada osso */
  private pele() {
    const P = this.pessoas, pos = this.pos, prm = this.prm, seg = this.seg, dono = this.dono;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), ux = new THREE.Vector3(), uz = new THREE.Vector3(), lado = new THREE.Vector3();
    let ult = -1, us = -1, L0 = 0, rx = 0, rz = 0, esf = false, chap = false;
    for (let j = 0; j < this.n; j++) {
      const pi = dono[j], s = seg[j], p = P[pi];
      if (pi !== ult || s !== us) {
        ult = pi; us = s; const [ia, ib, ra, rb] = SEG[s]; a.copy(p.juntas[ia]); b.copy(p.juntas[ib]); lado.set(p.f.z, 0, -p.f.x);
        esf = ra < 0; chap = s === SEG.length - 1; rx = Math.abs(ra) * p.corpo; rz = rb * p.corpo;
        if (!esf && !chap) { d.subVectors(b, a); L0 = d.length(); d.multiplyScalar(1 / Math.max(L0, 1e-4)); ux.copy(lado).addScaledVector(d, -lado.dot(d)).normalize(); uz.crossVectors(ux, d); }
        else { d.subVectors(p.juntas[J.topo], p.juntas[J.cabeca]).normalize(); ux.copy(lado); uz.crossVectors(ux, d).normalize(); }
      }
      const t = prm[j * 3], th = prm[j * 3 + 1], r = prm[j * 3 + 2]; let x: number, y: number, z: number;
      if (esf) { const cz = t * 2 - 1, sz = Math.sqrt(1 - cz * cz), R = rx * r; x = a.x + (ux.x * Math.cos(th) * sz + uz.x * Math.sin(th) * sz + d.x * cz) * R; y = a.y + (ux.y * Math.cos(th) * sz + uz.y * Math.sin(th) * sz + d.y * cz) * R; z = a.z + (ux.z * Math.cos(th) * sz + uz.z * Math.sin(th) * sz + d.z * cz) * R; }
      else if (chap) { // aba larga e fina, copa baixa
        const aba = t < 0.7, rr = aba ? 0.13 + 0.14 * Math.sqrt(t / 0.7) : 0.11 * r, h = aba ? -0.03 : -0.03 + (t - 0.7) * 0.35; x = a.x + (ux.x * Math.cos(th) + uz.x * Math.sin(th)) * rr + d.x * h; y = a.y + (ux.y * Math.cos(th) + uz.y * Math.sin(th)) * rr + d.y * h; z = a.z + (ux.z * Math.cos(th) + uz.z * Math.sin(th)) * rr + d.z * h; }
      else { // capsula achatada que afina nas pontas; o tronco abre no peito
        const tt = t * 1.16 - 0.08, k = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, Math.abs(tt - 0.5) - 0.42) / 0.08, 2))), larg = s === 0 ? 0.82 + 0.3 * tt : 1;
        const cx = Math.cos(th) * rx * r * k * larg, cz = Math.sin(th) * rz * r * k; x = a.x + d.x * tt * L0 + ux.x * cx + uz.x * cz; y = a.y + d.y * tt * L0 + ux.y * cx + uz.y * cz; z = a.z + d.z * tt * L0 + ux.z * cx + uz.z * cz;
      }
      pos[j * 3] = x; pos[j * 3 + 1] = y; pos[j * 3 + 2] = z; this.fade[j] = p.vis;
    }
    this.aPos.needsUpdate = this.aFade.needsUpdate = true;
  }
}
