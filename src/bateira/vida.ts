/** O que vive na agua: peixes em rastro, luz que muda de dono, boias, o Espinhaco, e o desenho que sai nadando. */
import * as THREE from 'three';
import { RUIDO, entre, rnd, movel } from '../nucleo/comum';
import { NADO } from '../nucleo/espinhaco';
import { L, materia } from './luz';
import { ONDA, onda } from './mar';
import { BOIAS } from './roteiro';
import { naHora, em, novoPonto, livre } from './rota';
import { Boia } from './fisica';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** camada submersa (layer 2): aditiva, sem teste com o mar, pintada logo depois dele, fora do reflexo */
const SUBMERSO = { transparent: false, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending } as const;

// ---------- cardume em rastro ----------
export class Peixes {
  malha: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>; u = { uCanoa: { value: new THREE.Vector3() }, uAlvo: { value: new THREE.Vector3() }, uChama: { value: 0 }, uRumo: { value: new THREE.Vector2(0, -1) }, uQtd: { value: 1 } };
  constructor() {
    const n = movel ? 320 : 820, g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 8, 1) as unknown as THREE.InstancedBufferGeometry), a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = rnd(); g.setAttribute('aF', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    this.malha = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, ...SUBMERSO, side: THREE.DoubleSide,
      vertexShader: `${RUIDO} attribute vec4 aF; uniform float uT,uChama,uAltura,uQtd; uniform vec3 uCanoa,uAlvo; uniform vec2 uRumo; varying vec2 vU; varying float vA,vL;
        vec2 cam(float t,float gr){ float c=floor(aF.w*9.); vec2 b=vec2(h21(vec2(c,1.)),h21(vec2(c,7.)))*90.; vec2 o=vec2(aF.x-.5,aF.y-.5)*vec2(11.,15.); float v=.9+h21(vec2(c,3.))*.9; b+=uRumo*t*v; b+=vec2(sin(t*.11+c*2.),cos(t*.09+c))*7.; o+=vec2(sin(t*.7+aF.x*30.),cos(t*.6+aF.y*30.))*.7; return b+o; }
        void main(){ vU=uv; float t=uT; vec2 w=cam(t,0.), w1=cam(t-.25,0.); vec2 cx=uCanoa.xz; vec2 bo=vec2(90.); vec2 r=mod(w-cx+bo*.5,bo)-bo*.5; vec2 d=normalize(w-w1+1e-5);
          // chamados pela luz: giram dentro do clarao
          vec2 al=uAlvo.xz-cx; float ch=uChama*smoothstep(34.,6.,length(r-al)); float an=aF.x*6.28+t*(1.+aF.z); vec2 rd=al+vec2(cos(an),sin(an))*(1.2+aF.y*4.5); r=mix(r,rd,ch*.85); d=normalize(mix(d,vec2(-sin(an),cos(an)),ch));
          // fogem da canoa e acendem com o susto
          float l=length(r); float su=smoothstep(5.,1.5,l); r+=normalize(r+1e-4)*su*2.2; d=normalize(d+normalize(r+1e-4)*su*1.2);
          float comp=(.4+aF.z*.45)*(1.+su*1.4); float on=sin(t*9.+aF.x*40.+uv.x*5.)*.1*(1.-uv.x)*comp; vec2 n2=vec2(-d.y,d.x); vec2 p=r+d*(uv.x-1.)*comp*1.9+n2*((uv.y-.5)*(.1+.07*aF.z)*(.25+uv.x)*(1.+ch*.5)+on);
          vec3 W=vec3(p.x+cx.x,-.12-.5*aF.y,p.y+cx.y); gl_Position=projectionMatrix*viewMatrix*vec4(W,1.); float D=length(W-cameraPosition); vA=step(aF.z*.999,uQtd)*smoothstep(44.,10.,l)*smoothstep(60.,14.,D)*smoothstep(2.2,6.,D)*(.3+.7*pow(.5+.5*sin(t*.8+aF.y*50.),2.)+su*1.5); vL=ch; }`,
      fragmentShader: `uniform float uVivo,uEscuro,uDia; varying vec2 vU; varying float vA,vL; void main(){ vec2 vu=clamp(vU,.0005,.9995); float y=1.-abs(vu.y-.5)*2.; float c=smoothstep(0.,.15,1.-vu.x)*pow(vu.x,1.6); float k=smoothstep(0.,.8,y); vec3 frio=mix(vec3(.02,.3,.65),vec3(.4,.9,1.),pow(vu.x,4.)); vec3 pr=vec3(.75,.6,.42)*step(.42,vu.x)*.7; gl_FragColor=vec4((frio*(.15+.85*uEscuro)*uVivo*.6*(1.-vL*.8)+pr*vL*.5)*c*k*vA*(1.-uDia),1.); }` }));
    this.malha.frustumCulled = false; this.malha.renderOrder = -4; this.malha.layers.set(2);
  }
}

// ---------- a luz muda de dono ----------
const NL = 900;
export class LuzRoubada {
  pontos: THREE.Points; private de: THREE.InstancedBufferAttribute | THREE.BufferAttribute; private para: THREE.BufferAttribute; private t0: THREE.BufferAttribute; private i = 0; private acum = 0; mudou = false;
  constructor(private destinos: THREE.Vector3[]) {
    const g = new THREE.BufferGeometry(); this.de = new THREE.BufferAttribute(new Float32Array(NL * 3), 3); this.para = new THREE.BufferAttribute(new Float32Array(NL * 3), 3); this.t0 = new THREE.BufferAttribute(new Float32Array(NL * 2).fill(-999), 2);
    g.setAttribute('position', this.de); g.setAttribute('aPara', this.para); g.setAttribute('aT', this.t0);
    this.pontos = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...L }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec3 aPara; attribute vec2 aT; uniform float uT,uAltura; varying float vA,vK; void main(){ float k=(uT-aT.x)/aT.y; float f=fract(aT.x*91.7+position.x*3.1); float e=k*k*(3.-2.*k); vec3 p=mix(position,aPara,pow(e,1.35)); p.y+=sin(k*3.1416)*(9.+f*26.); p.x+=sin(k*9.+f*30.)*1.6*(1.-k); p.z+=cos(k*7.+f*20.)*1.6*(1.-k); vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; vA=step(0.,k)*step(k,1.)*smoothstep(0.,.04,k)*smoothstep(1.,.93,k); vK=aPara.x<position.x?k:1.-k; gl_PointSize=clamp(uAltura*.055/max(1.,-mv.z)*(1.+f),1.6,8.)*step(.001,vA); }',
      fragmentShader: 'varying float vA,vK; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(mix(vec3(.25,.85,1.),vec3(1.,.66,.3),smoothstep(.15,.75,vK))*vA*(exp(-d*4.)*1.5)*smoothstep(1.,.6,d),1.); }' }));
    this.pontos.frustumCulled = false; this.pontos.renderOrder = 4;
  }
  reiniciar() { (this.t0.array as Float32Array).fill(-999); this.t0.needsUpdate = true; }
  private um(a: THREE.Vector3, b: THREE.Vector3, raio: number) { const j = this.i = (this.i + 1) % NL; this.de.setXYZ(j, a.x + entre(-raio, raio), Math.max(0.05, a.y + entre(-0.1, 0.2)), a.z + entre(-raio, raio)); this.para.setXYZ(j, b.x, b.y, b.z); this.t0.setXY(j, L.uT.value + rnd() * 0.15, entre(3.6, 6.5)); this.mudou = true; }
  private perto(z: number) { let m = this.destinos[0], md = 1e9; for (let k = 0; k < 7; k++) { const d = this.destinos[(rnd() * this.destinos.length) | 0], q = Math.abs(d.z - z + 160) + rnd() * 150; if (q < md) { md = q; m = d; } } return m; }
  /** mar para a cidade */
  subir(dt: number, ritmo: number, origem: THREE.Vector3, raio: number) { this.acum += dt * ritmo; while (this.acum > 1) { this.acum--; this.um(origem, this.perto(origem.z), raio); } }
  /** cidade para a mao */
  voltar(n: number, mao: THREE.Vector3) { for (let k = 0; k < n; k++) this.um(this.perto(mao.z), mao, 0.4); }
  enviar() { if (!this.mudou) return; this.mudou = false; this.de.needsUpdate = this.para.needsUpdate = this.t0.needsUpdate = true; }
}

// ---------- boias de sino ----------
export class Boias {
  grupo = new THREE.Group(); itens: { faixa: string; s: number; p: THREE.Vector3; pega: boolean; g: THREE.Group; balanco: number; x: number; f: Boia }[] = [];
  /** as boias que estao perto, para o casco poder esbarrar */
  perto: Boia[] = [];
  constructor() {
    const q = novoPonto(), ferro = materia({ relevo: true, cor: 'float f=smoothstep(.45,.7,fbm(l.xy*4.+l.z*3.)); alb=mix(vec3(.42,.09,.05),vec3(.2,.08,.035),f); alb=mix(alb,vec3(.5),step(abs(l.y-.35),.1)*(1.-f)); spec=.4; bump=f*.02;' }), lata = materia({ cor: 'alb=vec3(.4,.32,.14); spec=.9;' });
    const corpo = mergeGeometries([new THREE.CylinderGeometry(0.62, 0.45, 0.8, 18).translate(0, 0.2, 0), new THREE.CylinderGeometry(0.2, 0.6, 0.2, 18).translate(0, 0.7, 0), ...[0, 1, 2].map((k) => new THREE.CylinderGeometry(0.025, 0.03, 1.5, 6).rotateZ(0.22).translate(0.24, 1.4, 0).rotateY(k * 2.094))])!;
    const sino = new THREE.LatheGeometry([[0.22, 0], [0.18, 0.06], [0.13, 0.2], [0.11, 0.3], [0.001, 0.33]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
    for (const b of BOIAS) { const s = naHora(b.hora, b.em); em(s, q); let x = b.x; for (const k of [1, -1, 0.5, -0.5, 1.6, -1.6]) { if (livre(q.p.x + q.d.x * b.x * k, q.p.z + q.d.z * b.x * k, 2.5)) { x = b.x * k; break; } } const p = q.p.clone().addScaledVector(q.d, x); const g = new THREE.Group(), m = new THREE.Mesh(corpo, ferro), n = new THREE.Mesh(sino, lata); n.position.y = 1.55; g.add(m, n); g.position.copy(p); g.traverse((o) => o.layers.enable(1)); this.grupo.add(g); this.itens.push({ faixa: b.faixa, s, p, pega: false, g, balanco: 0, x, f: new Boia(p.x, p.z) }); }
  }
  reiniciar(limpar: boolean) { if (limpar) this.itens.forEach((b) => (b.pega = false)); this.itens.forEach((b) => { const f = b.f; f.x = f.ax; f.z = f.az; f.vx = f.vz = f.ix = f.iz = f.vix = f.viz = 0; }); }
  get total() { return this.itens.filter((b) => b.pega).length; }
  proxima(s: number) { return this.itens.find((b) => !b.pega && b.s > s + 2 && b.s < s + 46) || null; }
  atualizar(t: number, dt: number, s: number, canoa: THREE.Vector3) {
    let soou: (typeof this.itens)[number] | null = null;
    this.perto.length = 0;
    for (const b of this.itens) {
      b.g.visible = Math.abs(b.s - s) < 110; if (!b.g.visible) continue; const f = b.f; f.passo(dt); if (Math.abs(b.s - s) < 30) this.perto.push(f);
      // a boia sobe e desce com a onda e deita com a encosta dela; a batida do casco soma por cima
      b.balanco = Math.max(0, b.balanco - dt * 0.4); const k = 0.06 + b.balanco * 0.2, h = onda(f.x, f.z, t), ix = (onda(f.x + 0.6, f.z, t) - h) / 0.6, iz = (onda(f.x, f.z + 0.6, t) - h) / 0.6;
      b.g.position.set(f.x, h - 0.05, f.z); b.g.rotation.set(iz * 0.5 + Math.sin(t * 1.3 + b.s) * k + f.iz, 0, -ix * 0.5 + Math.cos(t * 1.1 + b.s) * k - f.ix);
      if (!b.pega && ((Math.abs(b.s - s) < 4.5 && Math.hypot(f.x - canoa.x, f.z - canoa.z) < 6) || f.batida > 0.7)) { b.pega = true; b.balanco = 1; soou = b; }
    }
    return soou;
  }
}

// ---------- o Espinhaco aceso por baixo ----------
export class Corpo {
  pontos: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  u = { uFase: { value: 0 }, uAmp: { value: 0.9 }, uOnda: { value: 4.6 }, uCurvaX: { value: 0 }, uCurvaY: { value: 0 }, uForca: { value: 0 }, uEspanto: { value: 0 }, uEscala: { value: 20 }, uMaos: { value: 0 } };
  constructor(g: THREE.BufferGeometry) {
    this.pontos = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, ...SUBMERSO,
      vertexShader: `${RUIDO}${NADO} attribute float aR; uniform float uT,uAltura,uForca,uEspanto,uEscala,uGrave; varying float vA,vR; void main(){ vec3 p=position,n=vec3(0.,1.,0.); nado(p,n); float r2=fract(aR*91.7),r3=fract(aR*517.3); vec3 dir=normalize(vec3(aR-.5,r2-.5,r3-.5)+1e-4); p+=dir*(.004+.014*r3*(.6+uGrave))*(1.+sin(uT*1.4+aR*40.)); p+=dir*uEspanto*(.3+1.6*r2); vec4 w=modelMatrix*vec4(p,1.); float fundo=max(0.,-w.y); w.x+=sin(w.z*.5+uT*1.1)*.18; w.z+=cos(w.x*.45-uT*.9)*.16; w.y=min(w.y,-.2); vec4 mv=viewMatrix*w; gl_Position=projectionMatrix*mv; vR=r3; vA=uForca*(1.-.85*uEspanto)*exp(-fundo*.13)*(.35+.65*pow(.5+.5*sin(uT*(1.+r2*2.)+aR*70.),2.)); float tp=uAltura*(.045+.06*r3)/max(1.,-mv.z)*(1.+uGrave*.5); gl_PointSize=clamp(tp,1.5,8.); vA*=min(1.,tp*tp/2.25); }`,
      fragmentShader: 'uniform float uDia; varying float vA,vR; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.) discard; gl_FragColor=vec4(mix(vec3(.03,.4,.75),vec3(.45,.95,1.),vR)*pow(1.-d,1.7)*vA*.85*(1.-uDia),1.); }' }));
    this.pontos.frustumCulled = false; this.pontos.renderOrder = -4; this.pontos.layers.set(2); this.pontos.visible = false;
  }
}

// ---------- o desenho sai nadando ----------
const NT = 1400;
export class Tracos {
  malha: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private i = 0; total = 0; metros = 0; u = { uSai: { value: 3.2 } };
  constructor() {
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1, 8, 1) as unknown as THREE.InstancedBufferGeometry);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(NT * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(NT * 2).fill(-999), 2); g.setAttribute('aA', this.a); g.setAttribute('aB', this.b); g.instanceCount = NT;
    this.malha = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, ...SUBMERSO, side: THREE.DoubleSide,
      vertexShader: `${RUIDO}${ONDA} attribute vec4 aA; attribute vec2 aB; uniform float uT,uSai; varying vec2 vU; varying float vA; void main(){ vU=uv; float t=uT-aB.x, f=aB.y; float nd=max(0.,t-uSai-f*2.); vec2 d=normalize(aA.zw+1e-5); vec2 mar=normalize(vec2(1.,-.45)); float k=smoothstep(0.,5.,nd); vec2 dd=normalize(mix(d,mar,k*.9)+vec2(sin(nd*1.1+f*20.),cos(nd*.9+f*17.))*.35*k); vec2 c=aA.xy+d*nd*.5*(1.-k)+mar*nd*nd*.14*(.6+.8*f)+vec2(sin(nd*.8+f*30.),cos(nd*.7+f*20.))*.8*k; float comp=mix(.2,.34+f*.3,smoothstep(0.,1.5,nd)); vec2 n=vec2(-dd.y,dd.x); float on=sin(uT*11.+f*40.+uv.x*5.)*.06*(1.-uv.x)*smoothstep(0.,1.,nd); vec2 p=c+dd*(uv.x-.5)*comp*2.+n*((uv.y-.5)*.1*(.3+uv.x)+on); vec3 w=vec3(p.x,onda(p,uT)-.03,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); vA=smoothstep(0.,.25,t)*(.35+.65*smoothstep(3.,8.,distance(w,cameraPosition)))*smoothstep(70.,20.,length(c-aA.xy))*step(0.,t)*(.55+.45*smoothstep(0.,2.,nd)); }`,
      fragmentShader: 'uniform float uDia; varying vec2 vU; varying float vA; void main(){ vec2 vu=clamp(vU,.0005,.9995); float y=1.-abs(vu.y-.5)*2.; gl_FragColor=vec4(mix(vec3(.03,.4,.8),vec3(.6,1.,1.),pow(vu.x,3.))*y*pow(vu.x,1.2)*smoothstep(0.,.12,1.-vu.x)*vA*.9*(1.-uDia),1.); }' }));
    this.malha.frustumCulled = false; this.malha.renderOrder = -3; this.malha.layers.set(2);
  }
  reiniciar() { (this.b.array as Float32Array).fill(-999); this.b.needsUpdate = true; this.total = 0; this.metros = 0; }
  riscar(x0: number, z0: number, x1: number, z1: number) {
    const d = Math.hypot(x1 - x0, z1 - z0); if (d < 0.02) return; this.metros += d; const n = Math.min(14, Math.max(1, Math.round(d / 0.16)));
    for (let k = 0; k < n; k++) { const f = (k + rnd()) / n, j = this.i = (this.i + 1) % NT; this.a.setXYZW(j, x0 + (x1 - x0) * f + entre(-0.07, 0.07), z0 + (z1 - z0) * f + entre(-0.07, 0.07), x1 - x0, z1 - z0); this.b.setXY(j, L.uT.value, rnd()); this.total++; }
    this.a.needsUpdate = this.b.needsUpdate = true;
  }
}
