/**
 * A bateira vista de dentro, como as de Itajai e Bombinhas: tabua, quina viva, fundo chato, popa cortada.
 * Cavernas retas, estrado no fundo, dois bancos e o da popa, toletes na borda. Lamparina na proa, tarrafa e balaio a bordo.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { L, materia } from './luz';
import { casco, matBateira, secaoBateira } from './suportes';

export const BOCA = 1.78;
const COMP = 8.4, PONTAL = 0.46, PROA = 0.5, FUNDO = -0.3, DZ = -0.4;
const S = (u: number) => secaoBateira(u, COMP, BOCA, PONTAL, PROA, FUNDO);
/** largura do costado numa altura y, na secao u */
const meia = (u: number, y: number) => { const s = S(u); return THREE.MathUtils.lerp(s.quina, s.borda, THREE.MathUtils.clamp((y - s.fundo) / (s.topo - s.fundo), 0, 1)); };
const X = new THREE.Vector3(1, 0, 0), Q = new THREE.Quaternion();
/** uma peca reta de madeira entre dois pontos: largura (no plano) e espessura */
function barra(a: THREE.Vector3, b: THREE.Vector3, larg: number, esp: number, giro = 0) {
  const d = b.clone().sub(a), g = new THREE.BoxGeometry(d.length(), esp, larg); g.rotateX(giro); Q.setFromUnitVectors(X, d.normalize()); g.applyQuaternion(Q); const m = a.clone().add(b).multiplyScalar(0.5); return g.translate(m.x, m.y, m.z);
}
const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export class Canoa {
  grupo = new THREE.Group(); chama: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private vidro: THREE.ShaderMaterial; private lata: THREE.ShaderMaterial;
  /** posicao local da chama */
  lamp = new THREE.Vector3(0, 1.3, -3.2);
  constructor() {
    const c = new THREE.Mesh(casco(COMP, BOCA, PONTAL, PROA, FUNDO, true), matBateira('vec3(.66,.64,.58)', 'vec3(.05,.19,.4)', 'vec3(.3,.44,.42)')); c.position.z = DZ;
    const mad = materia({ lado: THREE.DoubleSide, relevo: true, cor: 'float v1=fbm(vec2(l.x*3.,l.z*1.2+l.y*3.)*3.); float v2=vn(vec2(l.x*60.,(l.z+l.y)*4.)); alb=mix(vec3(.17,.11,.065),vec3(.33,.22,.13),v1)*(.7+.4*v2); float liso=smoothstep(.55,.8,vn(l.xz*vec2(3.,.8))); alb=mix(alb,vec3(.42,.34,.25),liso*.35); bump=v2*.006; spec=.15+.15*liso;' });
    // pintado como o interior, gasto onde se pisa e se encosta
    const pintado = materia({ lado: THREE.DoubleSide, relevo: true, cor: 'float v1=vn(vec2(l.x*50.,(l.z+l.y)*3.)); float ga=smoothstep(.45,.75,fbm(l.zy*vec2(2.,7.)+l.x*3.)); alb=mix(vec3(.3,.44,.42)*(.8+.25*v1),mix(vec3(.17,.11,.065),vec3(.3,.2,.12),v1),ga*.7); bump=v1*.004; spec=.12;' });
    const madeira: THREE.BufferGeometry[] = [], tinta: THREE.BufferGeometry[] = [];
    // borda (alcatrate): ripa de secao quadrada sobre a tabua de cima, dos dois lados
    for (const l of [1, -1]) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const u = 0.004 + (i / 40) * 0.996, s = S(u); pts.push(P(l * (s.borda + 0.012), s.topo + 0.02, s.zTopo + DZ)); } madeira.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.042, 4).rotateZ(0)); }
    // cavernas: as costelas retas que seguem a quina, pintadas
    for (let i = 0; i < 9; i++) { const u = 0.24 + i * 0.083, s = S(u), z = s.z + DZ + 0.02, yb = s.fundo + 0.05;
      tinta.push(barra(P(-s.quina + 0.03, yb, z), P(s.quina - 0.03, yb, z), 0.06, 0.07));
      for (const l of [1, -1]) tinta.push(barra(P(l * (s.quina - 0.01), yb, z), P(l * (s.borda - 0.035), s.topo - 0.04, z), 0.06, 0.055)); }
    // estrado: tres tabuas soltas no fundo
    for (const x of [-0.27, 0, 0.27]) { const a = S(0.3), b = S(0.9); madeira.push(barra(P(x, a.fundo + 0.1, a.z + DZ), P(x, b.fundo + 0.1, b.z + DZ), 0.2, 0.024)); }
    // bancos (o da proa segura a tarrafa), e o banco da popa
    for (const u of [0.3, 0.52, 0.86]) { const s = S(u), y = s.topo - 0.2, w = meia(u, y) - 0.02, z = s.z + DZ; madeira.push(barra(P(-w, y, z), P(w, y, z), u > 0.8 ? 0.44 : 0.3, 0.05)); for (const l of [1, -1]) madeira.push(barra(P(l * (w - 0.02), y - 0.05, z - 0.17), P(l * (w - 0.02), y - 0.05, z + 0.17), 0.05, 0.05)); }
    // roda de proa: o pau inclinado onde as tabuas se encontram, um palmo acima da borda
    { const a = S(0.0), b = S(0.05); madeira.push(barra(P(0, b.fundo + 0.05, b.z + DZ + 0.05), P(0, a.topo + 0.13, a.zTopo + DZ - 0.04), 0.09, 0.09)); }
    // espelho: a tabua de cima, mais grossa
    { const s = S(1); madeira.push(barra(P(-s.borda, s.topo - 0.02, s.z + DZ - 0.03), P(s.borda, s.topo - 0.02, s.z + DZ - 0.03), 0.1, 0.06)); }
    // toletes: os pinos do remo
    for (const l of [1, -1]) for (const dz of [-0.13, 0.13]) { const u = 0.6, s = S(u); madeira.push(new THREE.CylinderGeometry(0.018, 0.022, 0.2, 6).translate(l * s.borda, s.topo + 0.12, s.z + DZ + dz)); }
    // conves de proa: fecha o bico e segura o poste da lamparina
    const conves = (() => { const p: number[] = [], ix: number[] = [], n = 14; for (let i = 0; i <= n; i++) { const u = 0.004 + (i / n) * 0.17, s = S(u); for (const k of [-1, -0.5, 0, 0.5, 1]) p.push(k * s.borda, s.topo + 0.03 + 0.03 * (1 - k * k), s.zTopo + DZ + (1 - Math.abs(k)) * 0); } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
    // poste da lamparina, o remo deitado e a pa
    madeira.push(conves, new THREE.CylinderGeometry(0.028, 0.036, 1.1, 8).translate(0, 0.98, -3.42), new THREE.CylinderGeometry(0.022, 0.026, 3.2, 8).rotateX(Math.PI / 2 - 0.06).rotateY(0.06).translate(0.3, 0.3, 0.6), new THREE.BoxGeometry(0.17, 0.02, 0.62).rotateX(-0.06).rotateY(0.06).translate(0.22, 0.22, -1.1), new THREE.CylinderGeometry(0.016, 0.016, 0.34, 6).rotateX(Math.PI / 2).translate(0, 1.5, -3.3));
    const pecas = mergeGeometries(madeira.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => { if (!g.getAttribute('uv')) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 2), 2)); return g; }))!;
    const costelas = mergeGeometries(tinta)!;
    const ferro = materia({ cor: 'alb=vec3(.1,.09,.08)*(.6+.6*vn(l.xy*30.)); spec=.6;' });
    const lp = this.lamp;
    const lampe = mergeGeometries([new THREE.CylinderGeometry(0.085, 0.1, 0.07, 14).translate(lp.x, lp.y - 0.13, lp.z), new THREE.CylinderGeometry(0.02, 0.1, 0.09, 14).translate(lp.x, lp.y + 0.17, lp.z), new THREE.TorusGeometry(0.07, 0.008, 6, 20).rotateX(Math.PI / 2).translate(lp.x, lp.y + 0.02, lp.z)])!;
    this.lata = materia({ lado: THREE.DoubleSide, uniforms: { uChama: { value: 0 } }, cabeca: 'uniform float uChama;', cor: 'alb=vec3(.12,.1,.08)*(.6+.6*vn(l.xy*40.)); spec=.6; float an=atan(l.y,l.x)/6.2832; float ra=length(l.xy)/.14; float anel=floor(ra*5.); vec2 fu=vec2(fract(an*(anel*5.+4.)+anel*.5)-.5,fract(ra*5.)-.5); float furo=smoothstep(.24,.12,length(fu))*step(1.,anel); emi=vec3(1.,.62,.26)*furo*uChama*2.2+vec3(1.,.5,.18)*smoothstep(.86,1.,ra)*uChama*.9;' });
    // refletor de lata atras da chama: por isso quem esta na canoa nao e ofuscado
    const concha = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42).rotateX(Math.PI / 2), this.lata); concha.position.set(lp.x, lp.y + 0.02, lp.z - 0.03);
    this.vidro = new THREE.ShaderMaterial({ uniforms: { ...L, uChama: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN,vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-mv.xyz; gl_Position=projectionMatrix*mv; }', fragmentShader: 'uniform float uChama; varying vec3 vN,vV; void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.); gl_FragColor=vec4(vec3(1.,.7,.4)*f*(.03+.5*uChama),1.); }' });
    const vi = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.22, 16, 1, true), this.vidro); vi.position.copy(lp);
    this.chama = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { ...L, uChama: { value: 0 }, uBrasa: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.); mv.xy+=position.xy*1.1; gl_Position=projectionMatrix*mv; }',
      fragmentShader: `uniform float uChama,uBrasa,uT,uDia; varying vec2 vUv; void main(){ vec2 p=(vUv-.5)*1.1; p.x+=sin(uT*9.+p.y*20.)*.006*(p.y+.1)*uChama*8.; float h=.03+.1*uChama; vec2 q=vec2(p.x/(.022+.012*uChama),(p.y+.03)/h); float f=smoothstep(1.,.2,length(q-vec2(0.,.35*clamp(q.y,0.,1.)))); float hal=exp(-length(p)*9.)*.5*uChama+exp(-length(p)*26.)*(.12*uBrasa+.6*uChama); vec3 c=mix(vec3(1.,.45,.12),vec3(1.,.9,.65),f)*f*(.35*uBrasa+2.2*uChama)+vec3(1.,.55,.2)*hal; gl_FragColor=vec4(c*smoothstep(.55,.3,length(p))*(1.-uDia*.8),1.); }` }));
    this.chama.position.copy(lp); this.chama.renderOrder = 5;
    // a tarrafa colhida no banco, com a chumbada pendurada, e o balaio no estrado
    const rede = new THREE.SphereGeometry(0.34, 30, 18), rp = rede.attributes.position as THREE.BufferAttribute; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), d = 1 + 0.16 * Math.sin(x * 17 + z * 9) * Math.sin(y * 14) + 0.09 * Math.sin(z * 31 + x * 22); rp.setXYZ(i, x * d * 1.25, Math.max(-0.12, y * d * 0.52), z * d * 0.95); } rede.computeVertexNormals(); rede.translate(0.36, 0.4, -2.05);
    const malha = materia({ lado: THREE.DoubleSide, relevo: true, cor: 'vec2 q=vec2((uv.x*70.+uv.y*38.),(uv.x*70.-uv.y*38.)); vec2 lq=abs(fract(q)-.5); float f=smoothstep(.3,.48,max(lq.x,lq.y)); alb=mix(vec3(.05,.07,.075),vec3(.34,.42,.4),f)*(.7+.5*vn(uv*40.)); bump=f*.02; spec=.25;' });
    const chumbo: THREE.BufferGeometry[] = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.3 + 0.12 * Math.sin(i * 5.1); chumbo.push(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 5).rotateZ(1 + i).translate(0.36 + Math.cos(a) * r * 1.2, 0.31 + 0.07 * Math.sin(i * 3.3), -2.05 + Math.sin(a) * r * 0.85)); }
    const balaio = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.34, 22, 6, true).translate(-0.42, -0.02, -1.15), materia({ lado: THREE.DoubleSide, relevo: true, cor: 'float tr=sin(uv.x*88.)*sin(uv.y*40.+step(.5,fract(uv.x*14.))*3.14); alb=mix(vec3(.16,.1,.05),vec3(.36,.25,.13),.5+.5*tr)*(.7+.4*vn(uv*30.)); bump=tr*.012; spec=.1;' }));
    this.grupo.add(new THREE.Mesh(rede, malha), new THREE.Mesh(mergeGeometries(chumbo)!, ferro), balaio);
    this.grupo.add(c, new THREE.Mesh(pecas, mad), new THREE.Mesh(costelas, pintado), new THREE.Mesh(lampe, ferro), concha, vi, this.chama);
  }
  acender(k: number, brasa: number) { this.vidro.uniforms.uChama.value = this.lata.uniforms.uChama.value = k; this.chama.material.uniforms.uChama.value = k; this.chama.material.uniforms.uBrasa.value = brasa; }
}
