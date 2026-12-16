/** As dez formas no escuro. Cada obra cai sobre uma: vela, pedra, caixa, nevoa, estandarte, rede, casco, torre, peixe, tubo. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { entre, rnd, movel, RUIDO } from '../nucleo/comum';
import { L, materia, projeta } from './luz';
import { HORAS, BARCOS } from './roteiro';
import { bases, marcos, naHora, em, novoPonto, livre, OBSTACULOS } from './rota';
import { PROCISSAO, CAIXAS } from './pegadas';
import { noMundo } from './fisica';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), CIMA = new THREE.Vector3(0, 1, 0);
export interface Forma { grupo: THREE.Group; hora: number; atualizar?: (t: number, dt: number) => void; cai?: { value: number } }

// ---------- pecas comuns ----------
const MADEIRA = (a = 'vec3(.16,.1,.06)', b = 'vec3(.3,.2,.12)') => `float v1=fbm(vec2(l.x*2.+l.y*2.,l.z*.7)*3.); float v2=vn(vec2((l.x+l.y)*40.,l.z*2.)); alb=mix(${a},${b},v1)*(.7+.5*v2); spec=.1;`;
const geoTetra = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const perfil = [[0.5, -0.2], [0.62, -0.05], [0.55, 0.35], [0.46, 0.9], [0.37, 1.44], [0.355, 1.53], [0.31, 1.59], [0.22, 1.615], [0.001, 1.62]].map(([x, y]) => new THREE.Vector2(x, y));
    const dirs = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.943, -0.333, 0), new THREE.Vector3(-0.471, -0.333, 0.816), new THREE.Vector3(-0.471, -0.333, -0.816)];
    return (g = mergeGeometries(dirs.map((d) => new THREE.LatheGeometry(perfil, 18).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(CIMA, d))))!);
  };
})();
const CONCRETO = `float c1=vn3(l*2.6+w*.1),c2=vn3(l*9.),c3=vn3(l*28.); float poro=smoothstep(.62,.9,vn3(l*44.)); alb=vec3(.4,.36,.3)*(.4+.45*c1+.3*c2)*(1.-.4*poro); alb=mix(alb,vec3(.2,.09,.04),smoothstep(.6,.85,vn3(vec3(l.x*4.,l.y*.7,l.z*4.)+i*9.))*.6); alb=mix(alb,vec3(.5,.48,.42),smoothstep(.55,.8,c1*.5+c2*.5)*smoothstep(.45,.8,c3)*.6); alb=mix(alb,vec3(.03,.05,.025),smoothstep(3.5,.2,w.y)*.8); bump=(c2*.5+c3*.3-poro*.3)*.09; spec=.1+.5*smoothstep(3.,0.,w.y);`;
/** plano que recolhe o que passa pelos vaos, so enquanto a imagem esta inteira */
const fundo = (w: number, h: number, z: number, y = h / 2, limpo?: string) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(w, 78), h), materia({ transparente: true, pano: true, limpo, cor: 'alfa=0.; mk=.16*smoothstep(.3,.75,fbm(w.xy*.35+uT*.06)); alb=vec3(.5);' })); m.position.set(0, y, z); m.renderOrder = 1; return m; };
const caixa = (w: number, h: number, d: number, x: number, y: number, z: number, rz = 0, ry = 0) => { const b = new THREE.BoxGeometry(w, h, d); b.rotateZ(rz); b.rotateY(ry); b.translate(x, y, z); return b; };
const instancias = (g: THREE.BufferGeometry, m: THREE.Material, n: number, f: (i: number, p: THREE.Vector3, e: THREE.Euler, s: THREE.Vector3) => void) => {
  const im = new THREE.InstancedMesh(g, m, n); for (let i = 0; i < n; i++) { V.set(0, 0, 0); E.set(0, 0, 0); S.set(1, 1, 1); f(i, V, E, S); im.setMatrixAt(i, M.compose(V, Q.setFromEuler(E), S)); } im.frustumCulled = false; return im;
};
/** meia largura relativa ao longo do casco: fecha em quilha nas duas pontas */
export const bojo = (u: number) => Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.66);
/**
 * BATEIRA de Itajai e Bombinhas: tabua, quina viva, fundo chato. Vista de cima a proa e um bico reto, a popa e cortada
 * (espelho) e o costado abre para fora em linha reta. O fundo sobe na proa (arfada) e a roda de proa se inclina para a frente.
 * u: 0 na proa, 1 na popa. Tudo relativo a boca (meia largura) e ao pontal.
 */
export const POPA = 0.8;
/** meia largura da borda, 0..1 */
export const bordaBateira = (u: number) => { if (u < 0.56) { const x = u / 0.56; return 1 - Math.pow(1 - x, 1.75); } const x = (u - 0.56) / 0.44; return 1 - (1 - POPA) * x * x; };
/** quanto do costado o fundo ocupa (a quina fica para dentro: o costado abre) */
const QUINA = 0.68;
/** meia largura na linha d'agua, 0..1 da boca: e o que a agua respeita (mar.ts usa a mesma conta) */
export const aguaBateira = (u: number) => 0.8 * bordaBateira(u) * THREE.MathUtils.smoothstep(u, 0.02, 0.13);
export const AGUA_BATEIRA_GLSL = /* glsl */ `float bordaB(float u){ if(u<.56){ float x=u/.56; return 1.-pow(1.-x,1.75); } float x=(u-.56)/.44; return 1.-${(1 - 0.8).toFixed(2)}*x*x; }
float aguaB(float u){ return .8*bordaB(u)*smoothstep(.02,.13,u); }`;
export interface Secao { z: number; zTopo: number; borda: number; quina: number; topo: number; fundo: number }
/** a secao do casco em u: meia largura na borda e na quina, altura da borda e do fundo, e o z (a roda de proa se inclina) */
export function secaoBateira(u: number, comp: number, boca: number, pontal: number, proa: number, fundoY: number): Secao {
  const wg = boca * 0.5 * bordaBateira(u), wb = wg * QUINA * THREE.MathUtils.smoothstep(u, 0.0, 0.22);
  const arfada = 0.5 * Math.pow(Math.max(0, (0.34 - u) / 0.34), 2.1) + 0.05 * Math.pow(Math.max(0, (u - 0.85) / 0.15), 2);
  const topo = pontal + proa * Math.pow(Math.max(0, 1 - u / 0.5), 2.3) + 0.1 * Math.pow(Math.max(0, (u - 0.6) / 0.4), 2);
  const z = (u - 0.5) * comp, lanca = 0.42 * Math.pow(Math.max(0, 1 - u / 0.16), 2);
  return { z, zTopo: z - lanca, borda: wg, quina: wb, topo, fundo: fundoY + arfada };
}
/** casco de bateira: costado de tres tabuas, fundo e espelho, com quina viva (vertices separados) */
function cascoBateira(comp: number, boca: number, pontal: number, proa: number, fundoY: number) {
  const N = 44, KS = 6, KB = 3, pos: number[] = [], uv: number[] = [], ix: number[] = [];
  const ponto = (sc: Secao, lado: number, k: number) => { const f = k / KS; return [lado * THREE.MathUtils.lerp(sc.quina, sc.borda, f), THREE.MathUtils.lerp(sc.fundo + 0.035, sc.topo, f), THREE.MathUtils.lerp(sc.z, sc.zTopo, f)]; };
  const secs = Array.from({ length: N + 1 }, (_, i) => secaoBateira(i / N, comp, boca, pontal, proa, fundoY));
  // costados
  for (const lado of [1, -1]) {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) for (let k = 0; k <= KS; k++) { pos.push(...ponto(secs[i], lado, k)); uv.push(i / N, 0.22 + 0.78 * (k / KS)); }
    for (let i = 0; i < N; i++) for (let k = 0; k < KS; k++) { const a = base + i * (KS + 1) + k, b = a + KS + 1; if (lado > 0) ix.push(a, a + 1, b, b, a + 1, b + 1); else ix.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  // fundo, quase chato (um pouco de cava no meio)
  { const base = pos.length / 3;
    for (let i = 0; i <= N; i++) for (let k = -KB; k <= KB; k++) { const sc = secs[i], f = k / KB; pos.push(sc.quina * f, sc.fundo + 0.035 * Math.abs(f), sc.z); uv.push(i / N, 0.2 * Math.abs(f)); }
    const W = 2 * KB + 1; for (let i = 0; i < N; i++) for (let k = 0; k < W - 1; k++) { const a = base + i * W + k, b = a + W; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
  // espelho de popa
  { const sc = secs[N], base = pos.length / 3, pts = [[-sc.borda, sc.topo], [-sc.quina, sc.fundo + 0.035], [0, sc.fundo], [sc.quina, sc.fundo + 0.035], [sc.borda, sc.topo]];
    pos.push(0, (sc.topo + sc.fundo) * 0.5, sc.z); uv.push(1, 0.6); for (const [x, y] of pts) { pos.push(x, y, sc.z); uv.push(1, 0.6); }
    for (let k = 0; k < 4; k++) ix.push(base, base + 1 + k, base + 2 + k); ix.push(base, base + 5, base + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** bateira pintada: costado claro de cal e tinta desbotada, faixa na borda, por dentro uma cor so, gasta onde se pisa e se encosta */
export const matBateira = (fora: string, faixa: string, dentro: string) => materia({ lado: THREE.DoubleSide, relevo: true, cor: `${MADEIRA('vec3(.2,.13,.08)', 'vec3(.36,.25,.15)')}
  float ladoD=gl_FrontFacing?0.:1.; float v=uv.y;
  // tres tabuas no costado, a junta entre elas e uma linha de massa; pregos em fila nas cavernas
  float tq=fract((v-.22)/.78*3.); float junta=smoothstep(.03,.0,min(tq,1.-tq))*step(.22,v); float prego=step(.97,fract(uv.x*16.))*smoothstep(.06,.0,abs(tq-.5)-.38)*step(.22,v);
  float gasto=smoothstep(.42,.7,fbm(l.zy*vec2(1.1,4.5)+ladoD*7.)*.65+.35*vn(l.zy*vec2(22.,9.)));
  vec3 tinta=mix(${fora},${faixa},step(.86,v)); tinta=mix(tinta,vec3(.24,.07,.05),step(v,.3)*step(.21,v)); // costado, faixa da borda, tinta de fundo abaixo da agua
  vec3 tintaD=mix(${dentro},${dentro}*.8,step(v,.22));
  vec3 cor=mix(tinta,tintaD,ladoD); cor*=.78+.3*vn(l.zy*vec2(3.,12.)); cor=mix(cor,cor*vec3(.92,.95,.9),fbm(l.zy*vec2(.8,6.))*.4); // maresia
  alb=mix(cor,alb,gasto*(.25+.5*ladoD)); alb*=1.-.45*junta; alb=mix(alb,vec3(.1,.07,.05),prego*.6);
  // limo na linha d'agua, por fora
  alb=mix(alb,vec3(.06,.1,.06),smoothstep(.34,.3,v)*step(.22,v)*(1.-ladoD)*.6);
  bump=-junta*.012+gasto*.004; spec=.14+.2*(1.-gasto);` });
/** casco de baleeira ou canoa: comprimento, boca, pontal */
export function casco(comp: number, boca: number, pontal: number, proa = 0.5, fundoY = -0.35, chato = false) {
  if (chato) return cascoBateira(comp, boca, pontal, proa, fundoY);
  const bj = bojo, ex = 1.9, la = 0.62;
  const N = 36, K = 14, pos: number[] = [], ix: number[] = [], uv: number[] = [];
  for (let i = 0; i <= N; i++) { const u = i / N, z = (u - 0.5) * comp, b = boca * 0.5 * bj(u), top = pontal + proa * Math.pow(Math.abs(u * 2 - 1), 3) * (u < 0.5 ? 1 : 0.6);
    for (let k = 0; k <= K; k++) { const a = (k / K - 0.5) * 2, f = Math.pow(Math.abs(a), la) * Math.sign(a); const y = fundoY + (top - fundoY) * Math.pow(Math.abs(a), ex); pos.push(f * b, y, z * (1 + 0.04 * Math.abs(a))); uv.push(u, Math.abs(a)); } }
  for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const matBarco = (cor: string, faixa: string) => materia({ lado: THREE.DoubleSide, relevo: true, cor: `${MADEIRA()} float dentro=gl_FrontFacing?0.:1.; float tb=sin(uv.y*34.); float gasto=smoothstep(.35,.6,fbm(l.zy*vec2(1.3,5.))*.7+.3*vn(l.zy*14.)); vec3 tinta=mix(${cor},${faixa},step(.8,uv.y)); alb=mix(alb,tinta*(.7+.3*vn(l.zy*9.)),gasto*(1.-dentro*.85)*step(.25,uv.y)); alb*=.86+.14*tb; bump=tb*.006; spec=.2;` });
const mastro = (r: number, h: number) => new THREE.CylinderGeometry(r * 0.7, r, h, 10).translate(0, h / 2, 0);
const PANO = (amp: string) => `float q1=uv.y*(1.-uv.y)*4.*uv.x*(1.-uv.x)*4.; p.z+=${amp}*q1*(1.+.25*sin(uT*.7+p.y*.3))+sin(p.y*.5+uT*1.3+p.x*.4)*.14*q1+sin(p.x*1.1-uT*1.7)*.07*q1; float dzx=cos(p.x*1.1-uT*1.7)*.08+${amp}*(1.-2.*uv.x)*.16, dzy=cos(p.y*.5+uT*1.3)*.07+${amp}*(1.-2.*uv.y)*.1; nn=normalize(vec3(-dzx,-dzy,1.));`;

// ---------- as formas ----------
function vela(g: THREE.Group) {
  const lona = materia({ lado: THREE.DoubleSide, relevo: true, vert: PANO('1.5'), cor: `float tr=sin(uv.x*420.)*sin(uv.y*760.); float cos1=smoothstep(.49,.5,abs(fract(uv.x*5.)-.5)); float rem=step(.8,vn(floor(uv*vec2(5.,8.))*7.3)); alb=mix(vec3(.46,.4,.31),vec3(.3,.22,.16),fbm(uv*vec2(5.,9.))); alb=mix(alb,vec3(.34,.16,.11),rem*.5); alb*=.9+.1*tr-.25*cos1; alb*=.75+.25*smoothstep(0.,.1,uv.y); bump=tr*.004+cos1*.02; spec=.03;` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 21.5, 40, 64), lona); m.position.set(0, 12.2, 0);
  const pau = materia({ cor: MADEIRA() });
  const mt = new THREE.Mesh(mergeGeometries([mastro(0.28, 25).translate(-7.2, 0, -0.3), new THREE.CylinderGeometry(0.13, 0.16, 15, 8).rotateZ(Math.PI / 2 - 0.05).translate(0, 23.2, -0.2), new THREE.CylinderGeometry(0.15, 0.12, 14.6, 8).rotateZ(Math.PI / 2).translate(0, 1.5, -0.1)])!, pau);
  const b = new THREE.Mesh(casco(20, 5, 1.5, 1.4, -0.8), matBarco('vec3(.06,.16,.3)', 'vec3(.5,.1,.06)')); b.rotation.y = Math.PI / 2; b.position.set(-1, 0.1, -1.2);
  g.add(m, mt, b, fundo(26, 40, -8));
  return (t: number) => { g.rotation.z = Math.sin(t * 0.5) * 0.012; };
}
function pedra(g: THREE.Group) {
  g.add(instancias(geoTetra(), materia({ relevo: true, cor: CONCRETO }), movel ? 170 : 300, (_i, p, e, s) => { const y = Math.pow(rnd(), 1.15) * 24, larg = 17 - y * 0.42; p.set((rnd() * 2 - 1) * larg, y - 1.2, -y * 0.42 + entre(-2.6, 1.4) - 2); e.set(rnd() * 6, rnd() * 6, rnd() * 6); s.setScalar(entre(1.6, 2.9)); }));
  const rocha = new THREE.IcosahedronGeometry(1, 12), p = rocha.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); V.multiplyScalar(1 + 0.12 * Math.sin(V.x * 5 + 1) * Math.sin(V.y * 4) + 0.06 * Math.sin(V.z * 11)); p.setXYZ(i, V.x, V.y, V.z); } rocha.computeVertexNormals();
  const r = new THREE.Mesh(rocha, materia({ relevo: true, cor: CONCRETO.replace('vec3(.4,.36,.3)', 'vec3(.16,.15,.14)') })); r.scale.set(17, 25, 8); r.position.set(0, -1, -13); g.add(r, fundo(26, 40, -12));
}
function cais(g: THREE.Group) {
  const cont = materia({ relevo: true, cor: `vec3 pal=i<.2?vec3(.42,.09,.05):(i<.38?vec3(.06,.14,.24):(i<.55?vec3(.36,.2,.05):(i<.72?vec3(.08,.2,.13):(i<.86?vec3(.34,.34,.32):vec3(.3,.05,.1))))); float fr=abs(n.z)>.5||abs(n.x)>.5?1.:0.; float co=abs(n.z)>.5?l.x:l.z; float on=sin(co*16.); float bo=step(.47,abs(l.y/2.5))+step(.485,abs(l.x/4.6)); float fe=smoothstep(.52,.72,fbm(vec2(l.x+i*30.,l.y*.7)*1.7)+.25*vn(vec2(l.x*9.,l.y*1.2)))*.8; alb=pal*(.75+.25*vn(l.xy*8.+i*50.)); alb=mix(alb,vec3(.17,.07,.03),fe); alb*=1.-.5*clamp(bo,0.,1.); bump=on*.04*fr*(1.-clamp(bo,0.,1.)); spec=.25; 
    float num=step(.86,h21(floor(vec2(l.x*3.2,l.y*2.4))+floor(i*99.)))*step(abs(l.y-.55),.35)*step(abs(l.x-.9),.9); alb=mix(alb,vec3(.6),num*.7*(1.-fe));` });
  const cols = 4, lin = 10; const im = new THREE.InstancedMesh(new THREE.BoxGeometry(4.6, 2.5, 6), cont, cols * lin); let k = 0;
  for (let c = 0; c < cols; c++) for (let y = 0; y < lin; y++) { const sumiu = y > 7 && rnd() < 0.18; V.set((c - 1.5) * 4.75 + entre(-0.12, 0.12), 2 + y * 2.56, -3 + entre(-1.1, 1.1)); E.set(0, entre(-0.02, 0.02), 0); im.setMatrixAt(k++, M.compose(V, Q.setFromEuler(E), S.setScalar(sumiu ? 0.0001 : 1))); }
  im.frustumCulled = false; g.add(im);
  const sil = materia({ cor: 'alb=vec3(.12,.1,.07)*(.6+.5*vn(w.xy*2.)); spec=.2;' });
  const ps: THREE.BufferGeometry[] = [caixa(34, 1.6, 12, 0, 0.1, -4)];
  for (const x of [-16, -24, 18]) { ps.push(caixa(1, 34, 1, x, 17, -8), caixa(1, 34, 1, x + 7, 17, -16), caixa(1, 1, 30, x + 2, 33, -6), caixa(0.5, 14, 0.5, x + 2, 40, -10), caixa(0.4, 0.4, 24, x + 2, 41, -4)); for (let j = 0; j < 8; j++) ps.push(caixa(0.3, 6, 0.3, x + 3, 4 + j * 4, -12, j % 2 ? 0.9 : -0.9)); }
  g.add(new THREE.Mesh(mergeGeometries(ps)!, sil), fundo(30, 42, -7));
  const nl = 16, lp = new Float32Array(nl * 3); for (let j = 0; j < nl; j++) lp.set([entre(-26, 26), entre(6, 41), entre(-16, -8)], j * 3);
  g.add(pontosLuz(lp, 'vec3(1.,.72,.4)', 0.9));
}
function pontosLuz(p: Float32Array, cor: string, tam: number) {
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(bg, new THREE.ShaderMaterial({ uniforms: { ...L }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uAltura,uT,uReflexo; varying float vA; void main(){ vec4 w=modelMatrix*vec4(position,1.); float f=fract(sin(dot(position,vec3(12.9,78.2,37.7)))*437.); w.y+=sin(uT*.9+f*30.)*.08; vec4 mv=viewMatrix*w; gl_Position=projectionMatrix*mv; vA=(.7+.3*sin(uT*(5.+f*6.)+f*90.)*sin(uT*2.3+f*40.))*smoothstep(260.,60.,-mv.z); gl_PointSize=clamp(uAltura*${tam.toFixed(2)}*(.6+.7*f)/max(1.,-mv.z),2.,70.); }`,
    fragmentShader: `uniform float uDia; varying float vA; void main(){ vec2 c=gl_PointCoord-.5; float d=length(c)*2.; gl_FragColor=vec4((${cor}*exp(-d*5.5)*.8+vec3(1.,.9,.7)*smoothstep(.14,.03,d)*1.6)*vA*smoothstep(1.,.6,d)*(1.-uDia),1.); }` }));
  m.frustumCulled = false; return m;
}
/**
 * CERRACAO. A obra nao tem parede: cai em fatias de nevoa, que se abrem e fecham com o vento, e nunca fica inteira.
 * Veus passam na frente e atras dela, uma nevoa rasteira deita na agua, e o farol varre tudo: o facho nasce fino na lente,
 * abre no ar e so aparece onde ha nevoa. Quando o facho passa pelo olho, a lente pisca.
 */
const FAROL = { p: new THREE.Vector3(), d: new THREE.Vector3(0, 0, 1) };
const uFarol = { uFP: { value: FAROL.p }, uFD: { value: FAROL.d }, uFlash: { value: 0 } };
/** luz do facho num ponto do mundo: cone que abre com a distancia, suave nas bordas */
const FACHO = `uniform vec3 uFP,uFD; float facho(vec3 w){ vec3 r=w-uFP; float z=dot(r,uFD); if(z<.5) return 0.; float d=length(r-uFD*z), raio=.35+z*.075; return exp(-d*d/(raio*raio))*exp(-z*.012)*smoothstep(.5,6.,z); }`;
function veu(w: number, h: number, a: number, semente: number, rasteiro = false) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 1), new THREE.ShaderMaterial({ uniforms: { ...L, ...uFarol, uS: { value: semente }, uA: { value: a } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vW; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${RUIDO} ${FACHO} uniform vec3 uBruma,uCam; uniform float uT,uS,uA,uDia,uCidade,uImg; varying vec3 vW; varying vec2 vUv; void main(){
      vec2 q=${rasteiro ? 'vW.xz*.035' : 'vec2(vW.x*.04,vW.y*.07)'}+vec2(uT*.018+uS*7.,-uT*.006+uS*3.);
      float n=fbm(q)*.75+vn(q*3.1+vec2(uT*.03,0.))*.25; vec2 b=min(vUv,1.-vUv); float borda=smoothstep(0.,.28,b.x)*smoothstep(0.,${rasteiro ? '.28' : '.4'},b.y);
      float d=length(vW-uCam); float a=smoothstep(.3,.78,n)*uA*borda*smoothstep(2.5,12.,d);
      float f=facho(vW); vec3 c=uBruma*2.2+vec3(.05,.06,.065)+vec3(1.,.55,.25)*uCidade*.05+vec3(1.,.95,.82)*f*1.6*(1.-uDia)+vec3(.45,.55,.6)*uImg*.05;
      gl_FragColor=vec4(c,a*(1.+f*1.4)); }` }));
}
function cerracao(g: THREE.Group) {
  const n = movel ? 6 : 8;
  // fatias que recolhem a obra: a imagem so pega onde a nevoa esta densa, e a nevoa anda
  for (let k = 0; k < n; k++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(30 + k * 2, 34), materia({ transparente: true, pano: true, limpo: '.45', cabeca: `uniform float uK; ${FACHO}`, uniforms: { uK: { value: k }, ...uFarol },
      cor: `float ne=fbm(vec2(w.x*.09+uT*.03+uK*5.,w.y*.12-uT*.015+uK*3.)); vec2 bo=min(uv,1.-uv); float m=smoothstep(0.,.3,bo.x)*smoothstep(0.,.22,bo.y); alfa=smoothstep(.35,.85,ne)*.3*m; float sl=fbm(vec2(l.x*.32,l.y*.26)+11.)*${n}.*1.25-1.; float rasga=smoothstep(.2,.72,vn(vec2(w.x*.13-uT*.045,w.y*.1+uT*.02)+uK*2.3)*.7+vn(vec2(w.x*.37,w.y*.31)+uT*.05)*.3); mk=smoothstep(.95,.35,abs(sl-uK))*mix(.18,.95,rasga)*m; alb=vec3(.55,.6,.63); spec=0.; gan=.38; emi=vec3(1.,.95,.82)*facho(w)*alfa*1.2*(1.-uDia);` }));
    m.position.set(Math.sin(k * 2.1) * 1.5, 13, -k * 1.6 + 3); m.renderOrder = 2 + (n - k) * -1; g.add(m);
  }
  g.add(fundo(34, 40, -11, 20, '.3'));
  // veus: atras, na frente da obra e entre ela e a bateira; e a nevoa rasteira na agua
  const veus: [number, number, number, number, number, number, number][] = [[90, 40, 0, 18, -16, 0.5, 1], [70, 30, -8, 14, -6, 0.32, 2], [60, 26, 10, 12, 6, 0.3, 3], [80, 22, -4, 9, 9.5, 0.26, 4], [56, 16, 6, 6.5, 13, 0.22, 5]];
  for (const [w, h, x, y, z, a, s] of veus.filter((_, i) => i !== 3).slice(0, movel ? 3 : 4)) { const v = veu(w, h, a, s); v.position.set(x, y, z); v.renderOrder = 6 + s; g.add(v); }
  const ra = veu(150, 110, 0.72, 9, true); ra.rotation.x = -Math.PI / 2; ra.position.set(0, 1.1, -6); ra.renderOrder = 5; g.add(ra);
  // o farol
  const farol = new THREE.Mesh(mergeGeometries([new THREE.CylinderGeometry(1.4, 2.3, 24, 20).translate(0, 12, 0), new THREE.CylinderGeometry(2, 2, 0.5, 20).translate(0, 24, 0), new THREE.CylinderGeometry(1, 1, 2.2, 14).translate(0, 25.2, 0), new THREE.ConeGeometry(1.4, 1.6, 14).translate(0, 27, 0)])!, materia({ cor: 'float f=step(.5,fract(l.y*.11)); alb=mix(vec3(.25,.05,.04),vec3(.4),f)*(.7+.4*vn(l.xy*3.)); if(l.y>24.35&&l.y<26.2&&length(l.xz)<1.08) emi=vec3(1.,.86,.62)*.55;' }));
  farol.position.set(-24, 0, -20); g.add(farol);
  // o facho: fino na lente, largo longe. Brilha nas bordas do cone so de leve; o corpo da luz vem da nevoa que ele acende
  const fx = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 0.3, 130, 32, 1, true).rotateX(Math.PI / 2).translate(0, 0, 65), new THREE.ShaderMaterial({ uniforms: { ...L }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP,vN,vV,vW; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vN=normalize(mat3(modelMatrix)*normal); vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*mv; }',
    fragmentShader: `${RUIDO} uniform float uImg,uDia,uT; varying vec3 vP,vN,vV,vW; void main(){ float z=vP.z/130.; float f=pow(abs(dot(normalize(vN),normalize(vV))),1.4);
      float poeira=.55+.45*fbm(vec2(vW.x*.06+uT*.05,vW.y*.08+vW.z*.06)); float corpo=exp(-z*3.2)*smoothstep(0.,.015,z);
      gl_FragColor=vec4(vec3(1.,.94,.8)*f*corpo*poeira*.26*(1.-uImg*.6)*(1.-uDia)*smoothstep(4.,20.,length(vV)),1.); }` }));
  fx.position.set(-24, 25.2, -20); fx.frustumCulled = false; g.add(fx);
  // a lente: um ponto que estoura quando o facho passa pelo olho
  const lente = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-24, 25.2, -20]), 3)), new THREE.ShaderMaterial({ uniforms: { ...L, ...uFarol }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uAltura,uFlash; varying float vF; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; vF=uFlash; gl_PointSize=clamp(uAltura*(3.+uFlash*16.)/max(1.,-mv.z),3.,uAltura*.4); }',
    fragmentShader: 'uniform float uDia; varying float vF; void main(){ vec2 c=gl_PointCoord-.5; float d=length(c)*2.; float raio=exp(-abs(c.y)*60.)*exp(-abs(c.x)*3.)*vF; gl_FragColor=vec4(vec3(1.,.93,.78)*(exp(-d*6.)*(.5+1.8*vF)+raio*.8)*(1.-uDia)*smoothstep(1.,.5,d),1.); }' }));
  lente.frustumCulled = false; g.add(lente);
  const eixo = new THREE.Vector3(), olho = new THREE.Vector3();
  return (t: number) => {
    fx.rotation.set(0.03, t * 0.45, 0, 'YXZ'); fx.updateMatrixWorld();
    FAROL.p.setFromMatrixPosition(fx.matrixWorld); FAROL.d.set(0, 0, 1).transformDirection(fx.matrixWorld);
    olho.copy(L.uCam.value).sub(FAROL.p).normalize(); eixo.copy(FAROL.d); uFarol.uFlash.value = Math.pow(Math.max(0, eixo.dot(olho)), 24);
  };
}
function procissao(g: THREE.Group) {
  const pano = materia({ lado: THREE.DoubleSide, vert: PANO('.8'), cor: `float tr=sin(uv.x*300.)*sin(uv.y*500.); float borda=step(min(min(uv.x,1.-uv.x)*13.,min(uv.y,1.-uv.y)*21.),.5); float fl=step(.55,sin(uv.x*60.)*sin(uv.y*96.)); alb=mix(vec3(.2,.22,.4)*(.8+.2*tr),vec3(.65,.5,.2),borda*.8+fl*.06); spec=.2+.5*borda;` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(13, 21, 40, 60), pano); m.position.set(0, 12.2, 0);
  const pau = materia({ cor: MADEIRA('vec3(.3,.22,.1)', 'vec3(.5,.38,.16)') });
  g.add(m, new THREE.Mesh(mergeGeometries([mastro(0.2, 25).translate(-6.8, 0, -0.2), mastro(0.2, 25).translate(6.8, 0, -0.2), new THREE.CylinderGeometry(0.14, 0.14, 14.4, 8).rotateZ(Math.PI / 2).translate(0, 23, -0.2)])!, pau));
  const b = new THREE.Mesh(casco(19, 5, 1.2, 1.2, -0.8), matBarco('vec3(.5,.5,.46)', 'vec3(.06,.2,.42)')); b.rotation.y = Math.PI / 2; b.position.z = -1; g.add(b);
  const nb = PROCISSAO.length, bm = matBateira('vec3(.62,.6,.55)', 'vec3(.08,.22,.42)', 'vec3(.3,.42,.4)');
  g.add(instancias(casco(6.4, 2.1, 0.62, 0.5, -0.36, true), bm, nb, (i, p, e) => { const x = PROCISSAO[i]; p.set(x.x, 0, x.z); e.set(0, x.giro, 0); }));
  const nv = movel ? 260 : 460, vp = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) { const l = rnd() < 0.5 ? -1 : 1; let x = l * Math.pow(rnd(), 0.7) * 60, z = entre(-60, 20); if (Math.abs(x) < 9 && z > -3) x = l * entre(9, 14); vp.set([x, 0.25 + (rnd() < 0.25 ? entre(0.8, 2.2) : 0), z], i * 3); }
  g.add(pontosLuz(vp, 'vec3(1.,.55,.18)', 0.75), fundo(26, 36, -5));
}
function rede(g: THREE.Group) {
  const n = 17, tira = materia({ lado: THREE.DoubleSide, vert: `float q=1.-uv.y; p.z+=sin(p.y*.24+uT*.8+i*20.)*1.1*q+sin(p.y*.7-uT*1.4+i*9.)*.25*q+sin(position.x*4.+i*11.)*.1; p.x+=sin(p.y*.17+uT*.45+i*7.)*.35*q; nn=normalize(vec3(sin(i*30.+p.y*.3)*.4,0.,1.));`,
    cor: `vec2 m=vec2(uv.x*9.,uv.y*170.); vec2 r=abs(fract(vec2(m.x+m.y,m.x-m.y))-.5); float fio=smoothstep(.40,.46,max(r.x,r.y)); float pano=step(.45,i); alfa=mix(fio*.95,1.,pano); float ra=smoothstep(.35,.42,fbm(uv*vec2(3.,26.)+i*9.)); alfa*=mix(1.,ra,.8); alb=mix(vec3(.2,.34,.36),vec3(.4,.37,.31),pano)*(.65+.35*vn(uv*vec2(30.,400.))); if(alfa<.35&&im.a*uLimpo<.01) discard; spec=.08; gan=2.;` });
  g.add(instancias(new THREE.PlaneGeometry(1.15, 23, 4, 70), tira, n, (i, p, e) => { p.set((i - (n - 1) / 2) * 0.86 + entre(-0.15, 0.15), 12.6, entre(-4.2, 1.6)); e.set(0, entre(-0.16, 0.16), 0); }));
  const pau = materia({ cor: MADEIRA() }), ps: THREE.BufferGeometry[] = [];
  for (const [x, z] of [[-8.4, -4], [8.4, -4], [-8.4, 1.4], [8.4, 1.4], [-14, -9], [15, -10]] as number[][]) ps.push(mastro(0.2, 25.5).rotateZ(entre(-0.04, 0.04)).translate(x, -0.5, z));
  for (const z of [-4, -1.3, 1.4]) ps.push(new THREE.CylinderGeometry(0.05, 0.05, 17.4, 6).rotateZ(Math.PI / 2).translate(0, 24.2, z));
  g.add(new THREE.Mesh(mergeGeometries(ps)!, pau), fundo(22, 38, -5.5));
}
function cascoGrande(g: THREE.Group) {
  const NU = 60, NV = 40, H = 25, B = 15, C = 46, pos: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let l = 0; l < 2; l++) { const s = l ? -1 : 1, base = pos.length / 3; for (let i = 0; i <= NU; i++) for (let k = 0; k <= NV; k++) { const u = i / NU, v = k / NV; const ru = u * C, lar = B * Math.pow(Math.min(1, u * 1.7), 0.62 - 0.22 * v) * (0.42 + 0.58 * Math.pow(v, 0.7)); const topo = H * (1 + 0.1 * Math.pow(1 - u, 3)); pos.push(s * lar, -1 + v * topo, -ru + (1 - u) * v * 7); uv.push(u, v); }
    for (let i = 0; i < NU; i++) for (let k = 0; k < NV; k++) { const a = base + i * (NV + 1) + k, b = a + NV + 1; if (l) ix.push(a, a + 1, b, b, a + 1, b + 1); else ix.push(a, b, a + 1, b, b + 1, a + 1); } }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); ge.setIndex(ix); ge.computeVertexNormals();
  const aco = materia({ lado: THREE.DoubleSide, relevo: true, cor: `vec2 ch=vec2(uv.x*18.,uv.y*9.); vec2 fc=abs(fract(ch)-.5); float solda=smoothstep(.485,.5,max(fc.x,fc.y)); float esc=vn3(w*vec3(1.6,.22,1.6)); float fe=smoothstep(.42,.75,fbm(w.xy*.28+w.z*.2)*.75+esc*.35); float linha=step(uv.y,.2); alb=mix(vec3(.1,.13,.16),vec3(.25,.05,.035),linha); alb=mix(alb,vec3(.2,.085,.035),fe*.85); alb*=.75+.35*vn(w.xy*5.); alb=mix(alb,vec3(.45,.47,.44),smoothstep(.0,.02,uv.y-.93)*.7); bump=solda*.05+fbm(w.xy*.7+w.z)*.14+fe*.03; spec=.45*(1.-fe*.6);` });
  const m = new THREE.Mesh(ge, aco); m.rotation.y = 0.5; m.position.set(1.5, 0, 1); g.add(m);
  const sup = materia({ cor: 'alb=vec3(.3,.31,.3)*(.6+.5*vn(w.xy*.7)); spec=.2; vec2 q=fract(vec2(w.x*.4,w.y*.35)); emi=vec3(.75,.9,1.)*step(.7,q.x)*step(q.y,.3)*step(.4,h21(floor(vec2(w.x*.4,w.y*.35))))*.9*(1.-uDia)*step(27.,w.y);' });
  const s = new THREE.Mesh(mergeGeometries([caixa(17, 9, 10, 0, 29, -32), caixa(13, 6, 8, 0, 36, -33), caixa(0.6, 22, 0.6, 0, 40, -24), caixa(16, 0.5, 0.5, 0, 47, -24), caixa(0.5, 24, 0.5, -9, 34, -12, 0.5), caixa(0.5, 24, 0.5, 9, 34, -12, -0.5)])!, sup); s.rotation.y = 0.5; g.add(s, fundo(34, 46, -16));
  const lp = new Float32Array(10 * 3); for (let j = 0; j < 10; j++) lp.set([entre(-16, 4), entre(30, 48), entre(-30, -14)], j * 3); g.add(pontosLuz(lp, 'vec3(.8,.95,1.)', 2.2));
  return (t: number) => { g.position.y = Math.sin(t * 0.4) * 0.12; };
}
function torre(g: THREE.Group) {
  const fa = materia({ relevo: true, cor: `vec2 q=vec2(l.x/1.55+.5,l.y/2.35); vec2 id=floor(q),f=fract(q); float frente=step(.5,n.z*1.)+step(.5,abs(n.x)); float jan=step(.12,f.x)*step(f.x,.88)*step(.22,f.y)*step(f.y,.9); float r=h21(id+3.); alb=mix(vec3(.3,.3,.31)*(.7+.3*vn(l.xy*3.)),vec3(.04,.06,.08),jan); spec=mix(.1,.9,jan); float ac=step(.35,r)*jan; vec3 cj=mix(vec3(1.,.66,.32),vec3(.8,.9,1.),step(.6,fract(r*9.))); float cort=.55+.45*smoothstep(.0,.6,f.x+sin(id.y*7.)*.4); emi=cj*ac*(.35+.75*fract(r*17.))*cort*(1.-uDia)*(1.-.94*smoothstep(0.,.5,uPega))*.9; bump=-jan*.1; gan=2.6;` });
  const ps = [caixa(16.4, 33, 9, 0, 17, -4.5)]; g.add(new THREE.Mesh(mergeGeometries(ps)!, fa));
  const laje = materia({ cor: 'alb=vec3(.34,.33,.32)*(.6+.4*vn(w.xy*4.)); spec=.1; gan=2.6;' }), ls: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 14; k++) { ls.push(caixa(17, 0.28, 2.2, 0, 1.4 + k * 2.35, 0.9)); for (const x of [-8.2, -2.8, 2.8, 8.2]) ls.push(caixa(0.22, 2.1, 1.8, x, 2.55 + k * 2.35, 0.8)); }
  for (const x of [-7, -2.4, 2.4, 7]) ls.push(new THREE.CylinderGeometry(0.4, 0.4, 5, 8).translate(x, -1.4, 0.6).toNonIndexed());
  g.add(new THREE.Mesh(mergeGeometries(ls.map((x) => (x.index ? x.toNonIndexed() : x)))!, laje));
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(16.6, 33), materia({ transparente: true, lado: THREE.DoubleSide, cor: 'vec2 q=vec2(l.x/1.55+.5,l.y/2.35+.1); alfa=.05; alb=vec3(.1,.14,.16); spec=.8;' })); gr.position.set(0, 17, 1.9); g.add(gr, fundo(24, 40, -10));
}
function lanco(g: THREE.Group, cai: { value: number }) {
  const perfil = [[0.02, -1], [0.13, -0.86], [0.2, -0.55], [0.225, -0.15], [0.19, 0.25], [0.11, 0.6], [0.05, 0.82]].map(([x, y]) => new THREE.Vector2(x, y));
  const c = new THREE.LatheGeometry(perfil, 8).rotateX(Math.PI / 2).rotateY(Math.PI / 2).scale(1, 1.25, 0.6).toNonIndexed();
  const tp = [0.78, 0, 0, 1.2, 0.36, 0, 1.0, 0, 0, 0.78, 0, 0, 1.0, 0, 0, 1.2, -0.36, 0], ta = new THREE.BufferGeometry(); ta.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); ta.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); ta.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
  const ge = mergeGeometries([c, ta])!;
  const mat = materia({ lado: THREE.DoubleSide, cabeca: 'uniform float uCai;', uniforms: { uCai: cai },
    vert: `p.z+=sin(p.x*2.4+uT*9.+i*40.)*.14*(p.x+1.); `,
    vertMundo: `float tc=max(0.,uCai*(1.6+i*.8)-i*.9); wp.y+=sin(uT*.8+i*30.)*.12-tc*tc*9.; wp.xz+=vec2(sin(i*90.),cos(i*70.))*tc*2.6;`,
    cor: `vec2 es=vec2(l.x*26.,l.y*34.); es.x+=mod(floor(es.y),2.)*.5; float esc=smoothstep(.6,.2,length(fract(es)-.5)); float dorso=smoothstep(.03,.18,l.y); alb=mix(vec3(.5,.55,.6)*(.75+.35*esc),vec3(.07,.1,.13),dorso); spec=.95; if(w.y<-.1) discard; alfa=1.;` });
  const n = movel ? 520 : 1100;
  g.add(instancias(ge, mat, n, (_i, p, e, s) => { const y = 0.6 + Math.pow(rnd(), 0.85) * 23; p.set((rnd() * 2 - 1) * (8.2 + Math.max(0, 3 - y * 0.2)), y, entre(-5, 2.4)); e.set(entre(-0.5, 0.5), entre(-0.7, 0.7) + (rnd() < 0.5 ? Math.PI : 0), entre(-1, 1)); s.setScalar(entre(0.7, 1.5)); }));
  g.add(fundo(26, 40, -6));
}
function tubos(g: THREE.Group) {
  const cx = materia({ relevo: true, cor: 'alb=mix(vec3(.06,.055,.05),vec3(.2,.13,.07),step(.55,i))*(.7+.4*vn(l.xy*6.)); float cr=smoothstep(.6,.8,vn3(l*7.+i*20.))*smoothstep(.4,.7,vn3(l*2.+i*9.)); alb=mix(alb,vec3(.4,.39,.34),cr); bump=cr*.06; spec=.25;' });
  const cols = 5, lin = 9, n = cols * lin, A = new THREE.InstancedMesh(new THREE.BoxGeometry(2.9, 2.5, 2.2), cx, n);
  const tg = new THREE.PlaneGeometry(2.25, 1.75, 10, 8), tp = tg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < tp.count; i++) tp.setZ(i, 0.22 * (1 - Math.pow(tp.getX(i) / 1.2, 2)) * (1 - Math.pow(tp.getY(i) / 0.95, 2))); tg.computeVertexNormals();
  const vd = materia({ cor: `vec2 b=min(uv,1.-uv); float m=smoothstep(0.,.06,min(b.x,b.y)); alb=mix(vec3(.02),vec3(.22,.25,.23),m); spec=1.; float liga=step(.5,fract(i*7.+floor(uT*.35+i*9.)*.37)); float ch=h21(floor(uv*vec2(90.,70.))+floor(uT*24.)); float ba=smoothstep(.12,0.,abs(fract(uv.y-uT*.4+i)-.5)); emi=vec3(.55,.7,.8)*(ch*.5+ba*.2)*m*liga*(.35+.5*i)*(1.-smoothstep(0.,.4,uPega))*(1.-uDia)*.55; emi*=.8+.2*sin(uv.y*260.);` });
  const B = new THREE.InstancedMesh(tg, vd, n); let k = 0;
  for (let y = 0; y < lin; y++) for (let c = 0; c < cols; c++) { const m = new THREE.Matrix4(); V.set((c - (cols - 1) / 2) * 2.95 + entre(-0.2, 0.2) + (y % 2 ? 0.5 : -0.3), 1.1 + y * 2.5, -1.4 + entre(-1.1, 0.7) - y * 0.12); E.set(entre(-0.05, 0.05), entre(-0.28, 0.28), entre(-0.07, 0.07)); m.compose(V, Q.setFromEuler(E), S.setScalar(1)); A.setMatrixAt(k, m); B.setMatrixAt(k, M.copy(m).multiply(new THREE.Matrix4().makeTranslation(-0.22, 0.05, 1.08))); k++; }
  A.frustumCulled = B.frustumCulled = false; g.add(A, B, fundo(24, 40, -5));
  g.add(instancias(new THREE.BoxGeometry(2.4, 2, 1.8), cx, CAIXAS.length, (i, p, e) => { const c = CAIXAS[i]; p.set(c.x, c.y, c.z); e.set(c.rx, c.ry, c.rz); }));
}

export function criarFormas(): Forma[] {
  const faz: Record<string, (g: THREE.Group, cai: { value: number }) => ((t: number, dt: number) => void) | void> = { vela, pedra, cais, cerracao, procissao, rede, casco: cascoGrande, torre, lanco, tubos };
  return HORAS.flatMap((h, i) => {
    if (!h.suporte) return [];
    const fora = new THREE.Group(), g = new THREE.Group(), cai = { value: 0 }; fora.add(g); fora.position.copy(bases[i].centro); fora.rotation.y = bases[i].giro; fora.visible = false;
    const at = faz[h.suporte](g, cai) || undefined; projeta(fora);
    return [{ grupo: fora, hora: i, atualizar: at, cai }];
  });
}

// ---------- barcos fundeados com as imagens do arquivo na vela, boias, estacas de cerco ----------
export function criarBarcos() {
  const gr = new THREE.Group(), q = novoPonto(), car = new THREE.TextureLoader(), lista: { s: number; g: THREE.Group; pedir: () => void }[] = [];
  const pau = materia({ cor: MADEIRA() }), cs = casco(7.6, 2.3, 0.7, 0.6, -0.42, true), mb = matBateira('vec3(.58,.56,.5)', 'vec3(.45,.1,.07)', 'vec3(.28,.38,.42)');
  for (const b of BARCOS) {
    const s = naHora(b.hora, b.em); em(s, q); const h = b.proporcao < 1 ? 7.6 : 4.6, w = h * b.proporcao, g = new THREE.Group();
    const tx = { value: null as THREE.Texture | null }, tem = { value: 0 };
    const v = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 16, 20), materia({ lado: THREE.DoubleSide, cabeca: 'uniform sampler2D uMapa; uniform float uTem;', uniforms: { uMapa: tx, uTem: tem }, vert: PANO('.35'), cor: 'vec3 f=pow(texture2D(uMapa,uv).rgb,vec3(2.2)); alb=mix(vec3(.4,.36,.3),f*1.1,uTem); spec=.02; vec2 bo=min(uv,1.-uv); alb=mix(alb,vec3(.4,.36,.28),smoothstep(.012,.008,min(bo.x,bo.y)));' }));
    v.position.set(0.3, h / 2 + 1.5, 0); const mt = new THREE.Mesh(mergeGeometries([mastro(0.1, h + 2.4).translate(-w / 2, 0, -0.1), new THREE.CylinderGeometry(0.05, 0.05, w + 0.8, 6).rotateZ(Math.PI / 2).translate(0.2, h + 1.55, -0.05)])!, pau);
    const c = new THREE.Mesh(cs, mb); c.rotation.y = Math.PI / 2; c.position.z = -0.5; g.add(v, mt, c);
    // fundeado longe das formas: se o lugar cai dentro de uma, troca de lado ou se afasta
    let bx = b.x; for (const k of [1, -1, 1.5, -1.5, 2, -2]) { const x = b.x * k; if (livre(q.p.x + q.d.x * x, q.p.z + q.d.z * x, 6)) { bx = x; break; } }
    g.position.copy(q.p).addScaledVector(q.d, bx); const ol = em(s - 18, novoPonto()).p; g.rotation.y = Math.atan2(ol.x - g.position.x, ol.z - g.position.z); projeta(g); g.visible = false; gr.add(g); OBSTACULOS.push(noMundo({ tipo: 'caixa', x: 0, z: -0.5, hx: 3.9, hz: 1.3 }, g.position.x, g.position.z, g.rotation.y));
    let pediu = false; lista.push({ s, g, pedir: () => { if (pediu) return; pediu = true; car.load(b.imagem, (t) => { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; tx.value = t; tem.value = 1; }, undefined, () => { pediu = false; }); } });
  }
  // cercos: estacas fincadas, com rede entre elas
  const est: THREE.Vector3[] = []; for (let k = 0; k < 26; k++) { const h = 1 + (k % Math.max(1, HORAS.length - 2)), s = naHora(h, entre(0.2, 0.8)); em(s, q); const l = rnd() < 0.5 ? -1 : 1, c = q.p.clone().addScaledVector(q.d, l * entre(16, 44)), r = entre(3, 9); for (let j = 0; j < 9; j++) { const a = (j / 9) * 5; est.push(c.clone().add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r))); } }
  const im = instancias(new THREE.CylinderGeometry(0.07, 0.11, 4.6, 6), materia({ cor: MADEIRA() }), est.length, (i, p, e) => { p.copy(est[i]); p.y = 0.6 + rnd() * 0.7; e.set(entre(-0.12, 0.12), 0, entre(-0.12, 0.12)); }); im.layers.enable(1); gr.add(im);
  return { grupo: gr, atualizar: (t: number, s: number) => { for (const x of lista) { const v = Math.abs(x.s - s) < 130; x.g.visible = v; if (v) { x.pedir(); x.g.rotation.z = Math.sin(t * 0.6 + x.s) * 0.03; x.g.position.y = Math.sin(t * 0.7 + x.s) * 0.08; } } } };
}
export { marcos };
