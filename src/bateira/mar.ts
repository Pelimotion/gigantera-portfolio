/** Ceu e mar. A ardentia e uma simulacao: tudo o que mexe na agua deixa energia, e a energia brilha e some. */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { RUIDO, movel } from '../nucleo/comum';
import { L, CEU, LUZ, VAZIO } from './luz';
import { AGUA_BATEIRA_GLSL } from './suportes';
import { COSTA_GLSL, COSTA_X, RAMPA } from './costa';

export const ONDA = /* glsl */ `
float onda(vec2 p,float t){ return .15*sin(p.x*.11+t*.6)+.12*sin(p.y*.16-t*.75+p.x*.04)+.06*sin((p.x+p.y)*.31+t*1.1)+.09*sin(p.x*.047-p.y*.031+t*.41); }`;
/** tres ondas curtas e o mar de fundo (swell longo que vem de fora) */
export const onda = (x: number, z: number, t: number) => 0.15 * Math.sin(x * 0.11 + t * 0.6) + 0.12 * Math.sin(z * 0.16 - t * 0.75 + x * 0.04) + 0.06 * Math.sin((x + z) * 0.31 + t * 1.1) + 0.09 * Math.sin(x * 0.047 - z * 0.031 + t * 0.41);

export function novoCeu() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 32), new THREE.ShaderMaterial({
    uniforms: { ...L }, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `${RUIDO}${CEU} varying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=ceuBase(d); float o=max(-d.x,0.); float b=smoothstep(.0,.3,d.y);
      c+=estrelas(d)*uEstrelas*(.3+.7*uEscuro)*(1.-uDia)*mix(1.-uCidade*(.55+.4*o),1.,b*.35)*smoothstep(.0,.09,d.y);
      // noite sem lua: a faixa verde-palida do brilho do ar, a uns dez graus, e a bruma acesa rente ao horizonte
      c+=vec3(.012,.03,.016)*exp(-pow((d.y-.13)/.08,2.))*(.6+.4*fbm(d.xz*3.+uT*.002))*uEstrelas*(1.-uDia)*(1.-uCidade*.6*o); c+=uBruma*.18*exp(-max(d.y,0.)*28.)*(1.-uDia*.5);
      // nuvens baixas, iluminadas por baixo pela cidade ou pelo sol
      vec2 q=d.xz/(d.y+.12); float n=fbm(q*.8+uT*.006)*fbm(q*2.1-uT*.004+7.); float nu=smoothstep(.2,.5,n)*smoothstep(.02,.16,d.y)*smoothstep(.75,.3,d.y);
      float s=max(dot(d,uSolDir),0.); c=mix(c,uMeio*.55+vec3(1.,.5,.2)*uCidade*.05*o+uSolCor*uSolF*(.1+.5*pow(s,4.)),nu*(.35+.4*uSolF));
      gl_FragColor=vec4(c,1.); }`
  }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

const MAXS = 20;
export class Mar {
  malha: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** janela simulada: centro x, centro z, lado */
  jan = new THREE.Vector3(0, 0, 110);
  private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private q: FullScreenQuad; private sim: THREE.ShaderMaterial;
  private seg = Array.from({ length: MAXS }, () => new THREE.Vector4()); private par = Array.from({ length: MAXS }, () => new THREE.Vector2()); private n = 0;
  private reflexo: THREE.WebGLRenderTarget; private camR = new THREE.PerspectiveCamera(); private matR = new THREE.Matrix4();
  private aneis = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)); private ia = 0;
  /** inversa da canoa: a agua nao entra no casco */
  canoaI = new THREE.Matrix4(); canoaOn = { value: 1 };
  decai = { value: 0.42 };
  titulo = { uTitulo: { value: VAZIO.negro as THREE.Texture }, uVPT: { value: new THREE.Matrix4() }, uTit: { value: 0 }, uTitA: { value: 1 } };

  constructor() {
    const R = movel ? 130 : 200, A = movel ? 180 : 300, pos: number[] = [], ix: number[] = [];
    for (let i = 0; i <= R; i++) { const k = i / R, r = 0.4 + Math.pow(k, 3.2) * 1500; for (let j = 0; j <= A; j++) { const a = (j / A) * Math.PI * 2; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
    for (let i = 0; i < R; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
    const lado = movel ? 384 : 768, op = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.a = new THREE.WebGLRenderTarget(lado, lado, op); this.b = new THREE.WebGLRenderTarget(lado, lado, op);
    this.reflexo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.sim = new THREE.ShaderMaterial({
      uniforms: { uAnt: { value: null }, uDesl: { value: new THREE.Vector2() }, uJan: { value: this.jan }, uSeg: { value: this.seg }, uPar: { value: this.par }, uN: { value: 0 }, uDt: { value: 0.016 }, uT: L.uT, uDecai: this.decai, uPx: { value: 1 / lado } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `${RUIDO} uniform sampler2D uAnt; uniform vec2 uDesl; uniform vec3 uJan; uniform vec4 uSeg[${MAXS}]; uniform vec2 uPar[${MAXS}]; uniform int uN; uniform float uDt,uT,uDecai,uPx; varying vec2 vUv;
        void main(){ vec2 w=(vUv-.5)*uJan.z+uJan.xy; vec2 f=vec2(vn(w*.35+uT*.15)-.5,vn(w*.35-uT*.13+9.)-.5)*.55*uDt; vec2 u=vUv+uDesl-f/uJan.z;
          float e=0.; if(u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.){ float c=texture2D(uAnt,u).r; float m=(texture2D(uAnt,u+vec2(uPx,0.)).r+texture2D(uAnt,u-vec2(uPx,0.)).r+texture2D(uAnt,u+vec2(0.,uPx)).r+texture2D(uAnt,u-vec2(0.,uPx)).r)*.25; e=mix(c,m,.06); }
          e*=exp(-uDt*uDecai*(.7+.8*(1.-smoothstep(0.,1.2,e))));
          for(int i=0;i<${MAXS};i++){ if(i>=uN) break; vec2 a=uSeg[i].xy,b=uSeg[i].zw; vec2 ba=b-a; float t=clamp(dot(w-a,ba)/max(dot(ba,ba),1e-5),0.,1.); float d=length(w-a-ba*t); float r=uPar[i].x; e+=uPar[i].y*smoothstep(r,r*.15,d)*(.5+vn(w*5.+uT)); }
          gl_FragColor=vec4(min(e,2.4),0.,0.,1.); }`
    });
    this.q = new FullScreenQuad(this.sim);
    this.malha = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { ...L, ...this.titulo, uSim: { value: null }, uJan: { value: this.jan }, uRefl: { value: this.reflexo.texture }, uMatR: { value: this.matR }, uAneis: { value: this.aneis }, uCanoaI: { value: this.canoaI }, uCanoaOn: this.canoaOn },
      vertexShader: `${ONDA}${COSTA_X} uniform float uT,uPraia; varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); float l=length(position.xz); w.y+=onda(w.xz,uT)*smoothstep(160.,30.,l)*mix(1.,smoothstep(costaX(w.z)+1.,costaX(w.z)+45.,w.x),uPraia); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `${RUIDO}${CEU}${LUZ}${ONDA}${AGUA_BATEIRA_GLSL}${COSTA_GLSL} uniform float uPraia; uniform sampler2D uSim,uRefl,uTitulo; uniform vec3 uJan; uniform mat4 uMatR,uVPT; uniform float uTit,uTitA; uniform vec4 uAneis[6]; uniform mat4 uCanoaI; uniform float uCanoaOn; varying vec3 vP;
        vec2 brilho(vec2 p,float esc,float lim){ float a=esc*.37; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p+vn(p*.7+esc)*.5; vec2 c=mod(floor(p*esc),vec2(211.,197.)),f=fract(p*esc)-.5; float h=h21(c+esc); vec2 o=(vec2(h21(c+3.1),h21(c+8.7))-.5)*.8; return vec2(h,smoothstep(.2,.02,length(f-o))*smoothstep(lim,1.02,h)); }
        float rip(vec2 p){ return fbm(p*.5+uT*vec2(.11,.07))*.62+fbm(p*1.7-uT*vec2(.16,.2))*.24+vn(p*5.+uT*.6)*.06; }
        void main(){ float dxp=uPraia>.5?vP.x-costaX(vP.z):99.; if(dxp<-1.5) discard; if(uCanoaOn>.5){ vec3 q=(uCanoaI*vec4(vP,1.)).xyz; float cu=(q.z+.4)/8.4+.5; if(cu>0.&&cu<1.&&abs(q.x)<.89*aguaB(cu)) discard; }
          vec3 dv=vP-cameraPosition; float D=length(dv); vec3 V=-dv/D; vec2 p=vP.xz; float per=smoothstep(140.,6.,D);
          float e0=.14; float r0=rip(p); vec2 gr=vec2(rip(p+vec2(e0,0.))-r0,rip(p+vec2(0.,e0))-r0)/e0; gr*=mix(.1,.2,per);
          vec2 go=vec2(onda(p+vec2(.5,0.),uT)-onda(p,uT),onda(p+vec2(0.,.5),uT)-onda(p,uT))/.5*smoothstep(160.,30.,D)*smoothstep(1.,45.,dxp);
          vec3 N=normalize(vec3(-gr.x-go.x,1.,-gr.y-go.y)); float nv=max(dot(N,V),0.); float fr=.025+.975*pow(1.-nv,5.);
          vec4 pr=uMatR*vec4(vP,1.); vec2 ru=pr.xy/pr.w; vec2 des=vec2(N.x*.16,-abs(N.z)*.1)*mix(1.,.45,smoothstep(10.,120.,D));
          vec3 R=vec3(0.); float tw=0.; for(int k=0;k<5;k++){ float f=(float(k)-2.)/2.; float pw=1.-.3*abs(f); R+=min(texture2D(uRefl,clamp(ru+des+vec2(f*.002,f*.016*smoothstep(4.,40.,D)),.001,.999)).rgb,vec3(6.))*pw; tw+=pw; } R/=tw;
          vec3 deep=mix(vec3(.0012,.005,.009),uHor*.12,.25)+uHor*.12*uDia; vec3 c=mix(deep,R,fr*.96);
          // --- lamparina dentro da agua
          vec3 h; float k=coneLamp(vP,h); if(k>.0005){ k*=sombraF(vP+vec3(0.,.05,0.)); vec3 ag=vec3(.12,.3,.2)*(.5+.5*fbm(p*1.3+N.xz*2.+uT*.1)); c+=QUEROSENE*k*(ag*.55*(1.-fr)+vec3(1.)*pow(max(dot(reflect(-V,N),h),0.),60.)*1.5); }
          // --- na praia: agua rasa mostra a areia, a arrebentacao corre para a beira em faixas de espuma
          if(dxp<60.){ float prof=max(dxp*${RAMPA}+.04,0.); vec3 luzA=ceuBase(vec3(0.,.62,0.))*1.3+uSolCor*uSolF*max(uSolDir.y,0.)*1.7; vec3 fundo=areiaCor(p,1.)*luzA;
            float tr=exp(-prof*1.4); c=mix(min(c,vec3(.6)),fundo*mix(vec3(.5,.66,.7),vec3(.9),tr)+min(R,vec3(1.1))*fr*.7,clamp(tr*1.2,0.,1.)*(1.-fr*.85)); /* o reflexo vem em HDR: no raso, sem o brilho das nuvens */
            float fa=dxp*.3+uT*1.05+fbm(p*.035)*3.; float banda=pow(max(0.,sin(fa)),26.)*smoothstep(52.,6.,dxp)*smoothstep(-.6,3.,dxp);
            float renda=smoothstep(.42,.7,fbm(p*vec2(2.4,.8)+vec2(uT*.3,0.)))*(.45+.55*smoothstep(.3,.7,vn(p*7.+uT*.5))); /* renda fina: de cima, espuma larga parece nuvem */ float beira=exp(-max(dxp+.6,0.)*1.1)*smoothstep(.35,.66,fbm(p*1.3+uT*.25));
            c+=(ceuBase(vec3(0.,.8,0.))*1.6+uSolCor*uSolF*.8+vec3(.02))*(banda*renda*.75+beira*.55); }
          // --- ardentia
          vec2 su=(p-uJan.xy)/uJan.z+.5; float e=0.; vec2 bo=min(su,1.-su); if(min(bo.x,bo.y)>0.) e=texture2D(uSim,su+N.xz*.0012).r*smoothstep(0.,.06,min(bo.x,bo.y));
          for(int j=0;j<6;j++){ float ag=uT-uAneis[j].z; if(ag<0.||ag>7.||uAneis[j].w<.01) continue; float rr=length(p-uAneis[j].xy)-ag*7.; float fl=vn(p*1.1+float(j)*7.)*.6+vn(p*4.+uT*.3)*.4; e+=uAneis[j].w*(exp(-rr*rr*(1.4+ag))*.8+exp(-pow(rr+1.6,2.)*.5)*.25)*exp(-ag*.55)*smoothstep(.2,.75,fl); }
          // cristas que acendem sozinhas e o pulso da musica correndo na agua
          float cr=smoothstep(.45,1.,vn(p*.09+uT*.07)*.6+vn(p*.31-uT*.12)*.5); e+=cr*smoothstep(.4,.85,r0)*smoothstep(.35,.75,vn(p*3.1+uT*.4))*.3*smoothstep(200.,20.,D)*(.5+1.2*uGrave);
          float ond=sin(length(p-uCam.xz)*.42-uT*3.2); e+=uGrave*uGrave*.5*smoothstep(.72,1.,ond)*smoothstep(90.,14.,D)*smoothstep(.3,.8,vn(p*.8+uT*.2))*smoothstep(.3,.8,r0)*.6;
          // titulo escrito na agua
          if(uTit>.004){ vec4 pt=uVPT*vec4(vP,1.); if(pt.w>.5){ vec2 tu=pt.xy/pt.w*.5+.5; tu+=N.xz*.006; if(tu.x>0.&&tu.x<1.&&tu.y>0.&&tu.y<1.){ float tt=texture2D(uTitulo,tu).r; float ds=vn(p*2.2+uT*.25)*.6+vn(p*9.)*.4; e+=tt*smoothstep(ds-.18,ds+.18,uTit*1.3-.12)*uTitA*(.85+.2*sin(uT*2.+p.x))*(.35+.65*smoothstep(5.,16.,D)); } } }
          float viv=uVivo*(.07+.93*uEscuro)*(1.-uDia*.96); vec2 g1=brilho(p,17.,1.02-min(e,1.)*.38), g2=brilho(p,7.,1.05-min(e,1.)*.28), g3=brilho(p+.37,34.,1.02-min(e,1.)*.36); float pi=.35+.65*pow(.5+.5*sin(uT*(2.+g1.x*8.)+g1.x*50.),3.);
          float gl=g1.y*pi+g2.y*(.4+.6*sin(uT*3.+g2.x*80.)*sin(uT*3.+g2.x*80.))+g3.y*.6*smoothstep(16.,3.,D); float fin=smoothstep(60.,8.,D);
          float n1=.35+.9*fbm(p*2.6+N.xz*1.5-uT*.2); e=min(e,2.); float e1=1.-exp(-e*1.1); vec3 em=vec3(.004,.17,.42)*e1*n1+vec3(.03,.46,.66)*e1*e1*n1*n1*.75+vec3(.5,.95,1.)*gl*e1*fin*1.1+vec3(.5,.9,1.)*pow(e1*n1,5.)*.35;
          c+=em*viv*(1.-fr*.8);
          float f=fBruma(D); c=mix(c,cBruma(dv/D),f);
          gl_FragColor=vec4(c,1.); }`
    }));
    this.malha.frustumCulled = false; this.malha.renderOrder = -5;
  }
  /** a praia do fim espelha o mesmo reflexo na areia molhada */
  get reflexoTex() { return this.reflexo.texture; }
  get matReflexo() { return this.matR; }
  /** o reflexo e borrado na agua (cinco amostras na vertical): nunca precisa de mais que ~0,9 milhao de pixels */
  tamanho(w: number, h: number, q: number) { const k = Math.min(q, Math.sqrt(0.9e6 / Math.max(1, w * h))); this.reflexo.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))); }
  /** mexer na agua: de (x0,z0) a (x1,z1) */
  mexer(x0: number, z0: number, x1: number, z1: number, raio: number, forca: number) { if (this.n >= MAXS) return; this.seg[this.n].set(x0, z0, x1, z1); this.par[this.n].set(raio, forca); this.n++; }
  anel(x: number, z: number, forca = 1) { this.aneis[this.ia].set(x, z, L.uT.value, forca); this.ia = (this.ia + 1) % 6; }
  limpar(r: THREE.WebGLRenderer) { for (const t of [this.a, this.b]) { r.setRenderTarget(t); r.setClearColor(0, 1); r.clear(); } r.setRenderTarget(null); this.aneis.forEach((x) => x.set(0, 0, -99, 0)); this.n = 0; }
  simular(r: THREE.WebGLRenderer, dt: number, cx: number, cz: number, lado: number) {
    const u = this.sim.uniforms, p = lado / this.a.width; const ax = this.jan.x, az = this.jan.y;
    const nx = Math.round(cx / p) * p, nz = Math.round(cz / p) * p;
    if (this.jan.z !== lado) { this.limpar(r); this.jan.set(nx, nz, lado); (u.uDesl.value as THREE.Vector2).set(0, 0); }
    else { (u.uDesl.value as THREE.Vector2).set((nx - ax) / lado, (nz - az) / lado); this.jan.set(nx, nz, lado); }
    u.uAnt.value = this.a.texture; u.uN.value = this.n; u.uDt.value = dt; r.setRenderTarget(this.b); this.q.render(r); r.setRenderTarget(null); this.n = 0;
    const t = this.a; this.a = this.b; this.b = t; this.malha.material.uniforms.uSim.value = this.a.texture;
  }
  /** reflexo plano: a cena vista de baixo da agua */
  private dir = new THREE.Vector3(); private alvo = new THREE.Vector3();
  /** o que le o reflexo e nao pode entrar nele (a areia molhada): desenhar na textura que se le e laco no WebGL */
  ocultos: THREE.Object3D[] = [];
  refletir(r: THREE.WebGLRenderer, cena: THREE.Scene, cam: THREE.PerspectiveCamera) {
    const c = this.camR; c.position.setFromMatrixPosition(cam.matrixWorld); c.position.y *= -1; this.dir.set(0, 0, -1).transformDirection(cam.matrixWorld); this.dir.y *= -1; this.alvo.copy(c.position).add(this.dir);
    c.up.set(0, 1, 0).transformDirection(cam.matrixWorld); c.up.y *= -1; c.lookAt(this.alvo); c.far = cam.far; c.near = cam.near; c.projectionMatrix.copy(cam.projectionMatrix); c.projectionMatrixInverse.copy(cam.projectionMatrixInverse); c.updateMatrixWorld();
    this.matR.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    this.malha.visible = false; const vis = this.ocultos.map((o) => o.visible); this.ocultos.forEach((o) => (o.visible = false)); L.uReflexo.value = 1; r.setRenderTarget(this.reflexo); r.clear(); r.render(cena, c); r.setRenderTarget(null); L.uReflexo.value = 0; this.malha.visible = true; this.ocultos.forEach((o, i) => (o.visible = vis[i]));
  }
}
