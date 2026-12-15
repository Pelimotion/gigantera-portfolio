/**
 * A PRAIA DO FIM: o arrastao de praia, como na safra da tainha em Santa Catarina.
 * Acaba o querosene e a bateira vai a remo ate a areia da Praia Central. A rede ja esta na agua: a boca de cortica
 * faz um meio circulo no mar e os dois cabos chegam na areia, cada um com uma fila da companha puxando de costas.
 * A companha e de ardentia (companha.ts): so aparece no escuro. Quem chega no fim da fila larga o cabo e volta
 * pela beira para a frente, como se faz de verdade. Cada pe que assenta deixa pegada na areia (textura uPeg).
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
import { Companha, N_FILA, FRENTE, FIM_FILA } from './companha';

const CIMA = new THREE.Vector3(0, 1, 0);
/** boca e fundo da rede: do lance ate o copo na areia */
const BOCA0 = 15, BOCA1 = 2.4, FUNDO0 = 58;
const NOME = 1024, PEG = 1024;
/** a area das pegadas: centro (dx, dz) e lado, em metros */
const PEG_A = [-14, 0, 40] as const;

/** luz do dia nos corpos: sol baixo vindo do mar e a borda acesa pelo horizonte */
const SOL = 'emi+=alb*uSolCor*uSolF*max(dot(n,uSolDir),0.)*1.6; emi+=(uHor*.45+uSolCor*uSolF*.5)*pow(1.-max(dot(n,V),0.),3.)*.4;';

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
  gente = new Companha();
  u = {
    uSurto: { value: 0 }, uLava: { value: 0 }, uNome: { value: null as THREE.Texture | null }, uNomeA: { value: new THREE.Vector4(0, 0, 9, 0) },
    uMos: { value: null as THREE.Texture | null }, uMosA: { value: new THREE.Vector4(0, 0, 60, 0) }, uMosK: { value: 0 },
    uGente: { value: Array.from({ length: N_FILA * 2 }, () => new THREE.Vector4()) }, uCopo: { value: new THREE.Vector4(0, 0, 1.4, 0) }, uFila: { value: new THREE.Vector4(BOCA0, BOCA0, 0, 0) },
    uRefl: { value: null as THREE.Texture | null }, uMatR: { value: new THREE.Matrix4() }, uFrame: { value: new THREE.Vector4() }, uO: { value: new THREE.Vector3() },
    uCopoP: { value: new THREE.Vector3() }, uSolta: { value: 0 }, uPeixeLuz: { value: 0 },
    uPeg: { value: null as THREE.Texture | null }, uPegA: { value: new THREE.Vector4(PEG_A[0], PEG_A[1], PEG_A[2], 0) }
  };
  /** a areia: le o reflexo do mar, entao fica fora dele (mar.ocultos) */
  readonly areia: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private cortica: THREE.InstancedMesh; private copoM: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; private peixes: THREE.Points;
  private cabos = [new Cabo(), new Cabo()]; private m = new THREE.Matrix4(); private a = new THREE.Vector3(); private b = new THREE.Vector3();
  private pegC: HTMLCanvasElement; private pegX: CanvasRenderingContext2D | null; private pegT: THREE.CanvasTexture; private tMar = 0;
  /** a textura das pegadas (4 MB) sobe para a GPU no maximo 8 vezes por segundo, nao a cada passo */
  private pegSujo = false; private tPeg = 0;
  private nomeC: HTMLCanvasElement; private nomeX: CanvasRenderingContext2D | null; private nomeT: THREE.CanvasTexture; private ultimo: THREE.Vector2 | null = null;
  /** quanto foi escrito (em metros de traco) */
  escrito = 0;

  constructor(zc: number) {
    this.zc = zc; const d1 = (costaX(zc + 1) - costaX(zc - 1)) / 2;
    this.O.set(costaX(zc), 0, zc); this.t.set(d1, 0, 1).normalize(); this.n.set(1, 0, -d1).normalize();
    this.u.uFrame.value.set(this.n.x, this.n.z, this.t.x, this.t.z); this.u.uO.value.copy(this.O);
    // o nome na areia: um canvas que so mora neste aparelho
    this.nomeC = document.createElement('canvas'); this.nomeC.width = this.nomeC.height = NOME; this.nomeX = this.nomeC.getContext('2d'); this.nomeT = new THREE.CanvasTexture(this.nomeC); this.nomeT.generateMipmaps = false; this.nomeT.minFilter = THREE.LinearFilter; this.u.uNome.value = this.nomeT; this.limparNome();
    this.pegC = document.createElement('canvas'); this.pegC.width = this.pegC.height = PEG; this.pegX = this.pegC.getContext('2d'); this.pegT = new THREE.CanvasTexture(this.pegC); this.pegT.generateMipmaps = false; this.pegT.minFilter = THREE.LinearFilter; this.u.uPeg.value = this.pegT; this.limparPegadas();
    this.gente.aoPisar = (p, f, l) => this.pisar(p, f, l);

    // ---- areia: da agua rasa ate o calcadao, seguindo a meia-lua
    const ag = new THREE.PlaneGeometry(1, 1, 90, 60), ap = ag.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < ap.count; k++) { const a = ap.getX(k) + 0.5, b = ap.getY(k) + 0.5, z = zc - 520 + b * 1040, dx = THREE.MathUtils.lerp(46, -150, Math.pow(a, 1.5)), x = costaX(z) + dx; ap.setXYZ(k, x, alturaAreia(x, z), z); }
    ag.computeVertexNormals();
    this.areia = new THREE.Mesh(ag, new THREE.ShaderMaterial({
      uniforms: { ...L, ...this.u },
      vertexShader: 'varying vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: `${RUIDO}${CEU}${COSTA_GLSL}
        uniform float uReflexo,uSurto,uLava,uMosK; uniform sampler2D uNome,uRefl,uPeg,uMos; uniform vec4 uMosA; uniform vec4 uNomeA,uCopo,uFila,uFrame,uPegA; uniform vec4 uGente[${N_FILA * 2}]; uniform mat4 uMatR; uniform vec3 uO; varying vec3 vW;
        /** ate onde o espraiado sobe agora (metros para dentro da linha d'agua): sobe depressa e volta devagar */
        float alcance(float z){ float ph=uT/8.5+vn(vec2(z*.03,3.1))*1.4; float s=fract(ph); float r=s<.18?smoothstep(0.,.18,s):1.-smoothstep(.18,1.,s); return .9+pow(r,1.3)*(1.9+1.7*vn(vec2(z*.05,floor(ph))))+uSurto*9.5; }
        vec2 local(vec2 p){ vec2 q=p-uO.xz; return vec2(dot(q,uFrame.xy),dot(q,uFrame.zw)); }
        /** as pegadas de verdade: cada pe que assentou, numa textura; a agua do espraiado apaga */
        float pisadas(vec2 lq, out vec2 g){ vec2 u=vec2(lq.y-uPegA.y,lq.x-uPegA.x)/uPegA.z+.5; g=vec2(0.); if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return 0.; float e=1./${PEG}.; float a=texture2D(uPeg,u).r; g=vec2(texture2D(uPeg,u+vec2(e,0.)).r-texture2D(uPeg,u-vec2(e,0.)).r,texture2D(uPeg,u+vec2(0.,e)).r-texture2D(uPeg,u-vec2(0.,e)).r); g=vec2(g.x*uFrame.z+g.y*uFrame.x,g.x*uFrame.w+g.y*uFrame.y); return a; }
        float sombras(vec2 p){ vec2 L2=normalize(-uSolDir.xz+1e-4), P2=vec2(-L2.y,L2.x); float comp=1.2+6.*smoothstep(.25,.02,uSolDir.y), s=0.; for(int i=0;i<${N_FILA * 2};i++){ vec4 g=uGente[i]; if(g.z<.01) continue; vec2 d=p-g.xy; float al=dot(d,L2), ac=abs(dot(d,P2)); s=max(s,g.z*smoothstep(.24,.06,ac+max(0.,-al)*1.4)*smoothstep(comp,0.,al)); } return s; }
        void main(){ if(uReflexo>.5) discard;
          vec3 w=vW; vec2 p=w.xz; float dx=w.x-costaX(w.z); vec2 lq=local(p); vec3 V=normalize(cameraPosition-w); float D=length(cameraPosition-w);
          float al=alcance(w.z), xr=-al; float sob=smoothstep(xr-.04,xr+.35,dx); // debaixo do espraiado
          float molhada=smoothstep(-11.-uSurto*4.-vn(p*.4)*1.6,-7.8-uSurto*4.,dx); molhada=max(molhada,sob);
          // o nome: sulco na areia, que a onda lava
          vec2 no=lq-uNomeA.xy; float ca=cos(uNomeA.w),sa=sin(uNomeA.w); no=vec2(no.x*ca+no.y*sa,-no.x*sa+no.y*ca); vec2 nu=vec2(no.y,no.x)/uNomeA.z+.5; float nm=0.; vec2 ng=vec2(0.);
          if(nu.x>0.&&nu.y>0.&&nu.x<1.&&nu.y<1.){ float e=1.6/${NOME}.; float lav=1.-uLava*smoothstep(.25,.75,vn(p*1.9)*.7+vn(p*7.)*.3+.15); float a=texture2D(uNome,nu).r; nm=a*lav; ng=vec2(texture2D(uNome,nu+vec2(e,0.)).r-texture2D(uNome,nu-vec2(e,0.)).r,texture2D(uNome,nu+vec2(0.,e)).r-texture2D(uNome,nu-vec2(0.,e)).r)*lav; ng=vec2(ng.y*ca-ng.x*sa,ng.y*sa+ng.x*ca); ng=vec2(ng.y*uFrame.z+ng.x*uFrame.x,ng.y*uFrame.w+ng.x*uFrame.y); }
          // marcas de onda na areia molhada, pisadas, o rastro do copo
          float on=(vn(vec2(dx*2.4+vn(p*.25)*4.,lq.y*.35))-.5)*molhada; vec2 pg; float pis=pisadas(lq,pg)*(1.-sob*.8)*(1.-uLava*.85); pg*=(1.-sob*.8)*(1.-uLava*.85);
          float cd=length((lq-uCopo.xy)/vec2(1.3,1.8)); float copo=smoothstep(1.7,.6,cd)*uCopo.w; float trilha=smoothstep(.9,.25,abs(lq.y-uCopo.y))*step(uCopo.x,lq.x)*uCopo.w;
          vec3 n=normalize(vec3(-ng.x*3.2+pg.x*.9+on*.25,1.,-ng.y*3.2+pg.y*.9));
          vec3 alb=areiaCor(p,max(molhada,max(copo,trilha*.8))); alb*=1.-.4*nm; alb*=1.-.38*pis; alb*=1.+.08*on;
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
          // todos os nomes que ja passaram por esta praia acendem em ardentia; o de quem acabou de escrever, em brasa, no meio
          if(uMosK>.001){ vec2 mo=lq-uMosA.xy; float cm=cos(uMosA.w),sm=sin(uMosA.w); mo=vec2(mo.x*cm+mo.y*sm,-mo.x*sm+mo.y*cm); vec2 mu=vec2(mo.y,mo.x)/uMosA.z+.5;
            if(mu.x>0.&&mu.y>0.&&mu.x<1.&&mu.y<1.){ vec4 mz=texture2D(uMos,mu); float pul=.6+.4*vn(p*.7+vec2(uT*.35,-uT*.2));
              c+=(vec3(.16,.82,1.)*mz.r*pul*1.25+vec3(1.,.52,.16)*mz.g*(1.5+.3*sin(uT*2.)))*uMosK*(1.-uDia*.55)*(.55+.45*molhada); } }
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

    this.grupo.add(this.areia, this.cortica, this.copoM, this.peixes, this.gente.pontos, ...this.cabos.map((c) => c.malha)); this.grupo.visible = false;
  }

  /** do sistema da praia para o mundo, no chao (y relativo a areia) */
  noChao(dx: number, dz: number, y: number, out: THREE.Vector3) { out.copy(this.O).addScaledVector(this.n, dx).addScaledVector(this.t, dz); out.y = alturaAreia(out.x, out.z) + y; return out; }
  /** no mar: y relativo a onda, nunca abaixo da areia */
  naAgua(dx: number, dz: number, y: number, tt: number, out: THREE.Vector3) { out.copy(this.O).addScaledVector(this.n, dx).addScaledVector(this.t, dz); const k = THREE.MathUtils.smoothstep(dx, 2, 45); out.y = Math.max(onda(out.x, out.z, tt) * k + y, alturaAreia(out.x, out.z) + Math.max(0, y)); return out; }
  /** do mundo para (dx, dz) */
  local(p: THREE.Vector3, out: THREE.Vector2) { const x = p.x - this.O.x, z = p.z - this.O.z; return out.set(x * this.n.x + z * this.n.z, x * this.t.x + z * this.t.z); }

  montar(refl: THREE.Texture, matR: THREE.Matrix4) { this.grupo.visible = true; this.recolher(false); this.u.uRefl.value = refl; this.u.uMatR.value = matR; this.veio = 0; this.boca = BOCA0; this.fundo = FUNDO0; this.gente.reiniciar(); this.u.uSurto.value = this.u.uLava.value = this.u.uSolta.value = this.u.uMosK.value = 0; this.u.uCopo.value.w = 0; this.limparNome(); this.limparPegadas(); }
  desmontar() { this.grupo.visible = false; }
  /** de manha a rede ja foi recolhida: sobra a areia */
  recolher(sim: boolean) { this.cortica.visible = this.copoM.visible = !sim; this.cabos.forEach((c) => (c.malha.visible = !sim)); }

  /** ponto da boca da rede: k 0..1 de um cabo ao outro, passando pelo copo */
  boca_(k: number, tt: number, out: THREE.Vector3) {
    const a = (k - 0.5) * Math.PI, c = Math.cos(a), dx = 0.4 + this.fundo * Math.pow(c, 0.72) + Math.sin(k * 23 + tt * 0.4) * 0.15 * c, dz = this.boca * Math.sin(a) * (1 + 0.18 * c);
    return this.naAgua(dx, dz, 0.03, tt, out);
  }
  /**
   * veio: 0..1 quanto a rede ja chegou. u: velocidade do cabo. puxao: tranco. solto: a rede chegou e a companha larga o cabo.
   * some: 0..1, a manha (ou a luz do registro) apagando a companha.
   * luz: quanto o que veio brilha. solta: o que veio voltando para o mar
   */
  atualizar(tt: number, dt: number, veio: number, u: number, puxao: number, solto: boolean, some: number, luz: number, solta: number, cam: THREE.Vector3) {
    if (!this.grupo.visible) return;
    this.veio = veio; const e = Math.pow(veio, 0.9);
    this.boca = THREE.MathUtils.lerp(BOCA0, BOCA1, Math.pow(veio, 0.75)); this.fundo = THREE.MathUtils.lerp(FUNDO0, -1.4, e);
    this.gente.atualizar(tt, dt, u, puxao, solto, some, this.boca, this);
    // a agua do espraiado vai apagando as pegadas da beira
    if ((this.tMar += dt) > 0.4 && this.pegX) { this.tMar = 0; const A = PEG_A, y1 = (1 - ((-1.6 - A[0]) / A[2] + 0.5)) * PEG; this.pegX.fillStyle = 'rgba(0,0,0,.09)'; this.pegX.fillRect(0, 0, PEG, y1); this.pegSujo = true; }
    if (this.pegSujo && (this.tPeg += dt) > 0.12) { this.tPeg = 0; this.pegSujo = false; this.pegT.needsUpdate = true; }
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

  altura(x: number, z: number) { return alturaAreia(x, z); }
  // ---------- as pegadas ----------
  limparPegadas() { const x = this.pegX; if (!x) return; x.fillStyle = '#000'; x.fillRect(0, 0, PEG, PEG); this.pegT.needsUpdate = true; }
  /** um pe assentou: a pegada vai para a textura, virada para onde a pessoa olha */
  pisar(p: THREE.Vector3, f: THREE.Vector3, lado: number) {
    const x = this.pegX; if (!x) return; const l = this.local(p, new THREE.Vector2()), A = PEG_A, k = PEG / A[2];
    const cx = ((l.y - A[1]) / A[2] + 0.5) * PEG, cy = (1 - ((l.x - A[0]) / A[2] + 0.5)) * PEG; if (cx < 0 || cy < 0 || cx > PEG || cy > PEG) return;
    const fx = f.x * this.n.x + f.z * this.n.z, fz = f.x * this.t.x + f.z * this.t.z, ang = Math.atan2(-fx, fz);
    x.save(); x.translate(cx, cy); x.rotate(ang); x.fillStyle = 'rgba(255,255,255,.34)';
    x.beginPath(); x.ellipse(0.05 * k, lado * 0.01 * k, 0.075 * k, 0.05 * k, 0, 0, 6.29); x.fill(); // a planta e os dedos
    x.beginPath(); x.ellipse(-0.09 * k, 0, 0.05 * k, 0.04 * k, 0, 0, 6.29); x.fill(); // o calcanhar
    x.restore(); this.pegSujo = true;
  }

  // ---------- o nome ----------
  limparNome() { const x = this.nomeX; if (!x) return; x.fillStyle = '#000'; x.fillRect(0, 0, NOME, NOME); this.nomeT.needsUpdate = true; this.escrito = 0; this.ultimo = null; this.u.uLava.value = 0; this.riscos = []; this.texto = ''; }
  /** a assinatura guardada para o mosaico: os riscos (0..254 no quadrado do nome) ou o texto digitado */
  private riscos: number[][] = []; private texto = '';
  assinatura(): { d?: string; s?: string } | null {
    if (this.texto) return { s: this.texto };
    const r = this.riscos.filter((k) => k.length >= 2).slice(0, 60); if (r.reduce((a, k) => a + k.length / 2, 0) < 4) return null;
    const by: number[] = []; for (const k of r) { const n = Math.min(255, k.length / 2); by.push(n, ...k.slice(0, n * 2)); if (by.length > 2300) break; }
    let bin = ''; for (const b of by) bin += String.fromCharCode(b); return { d: btoa(bin) };
  }
  /** o quadrado de areia que recebe o nome, centrado em (dx, dz), com lado em metros. No canvas, x anda pela orla e o alto e o mar: quem olha da areia para o mar le o nome direito */
  areaDoNome(dx: number, dz: number, lado: number, giro = 0) { this.u.uNomeA.value.set(dx, dz, lado, giro); }
  /** o nome gira no lugar para ficar de frente para quem olha (giro: do mar, +dx, para a orla, +dz) */
  girarNome(giro: number) { this.u.uNomeA.value.w = giro; }
  private uvDe(p: THREE.Vector3) { const l = this.local(p, new THREE.Vector2()), A = this.u.uNomeA.value, c = Math.cos(A.w), s = Math.sin(A.w), ox = l.x - A.x, oz = l.y - A.y, x = ox * c + oz * s, z = -ox * s + oz * c; return new THREE.Vector2((z / A.z + 0.5) * NOME, (1 - (x / A.z + 0.5)) * NOME); }
  /** um traco do dedo na areia: novo comeca outro risco */
  riscar(p: THREE.Vector3, novo: boolean) {
    const x = this.nomeX; if (!x) return; const q = this.uvDe(p); if (q.x < 0 || q.y < 0 || q.x > NOME || q.y > NOME) { this.ultimo = null; return; }
    const de = novo || !this.ultimo ? q : this.ultimo; const larg = NOME / this.u.uNomeA.value.z * 0.13;
    x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = larg * 0.6; x.lineWidth = larg; x.beginPath(); x.moveTo(de.x, de.y); x.lineTo(q.x + 0.01, q.y); x.stroke();
    this.escrito += de.distanceTo(q) / NOME * this.u.uNomeA.value.z; this.ultimo = q; this.nomeT.needsUpdate = true;
    // grava o risco em 255 passos por lado; ponto novo so quando anda, para o traco caber em pouco espaco
    const qx = Math.round((q.x / NOME) * 254), qy = Math.round((q.y / NOME) * 254); if (de === q || !this.riscos.length) this.riscos.push([]); const k = this.riscos[this.riscos.length - 1];
    if (k.length < 2 || Math.abs(k[k.length - 2] - qx) + Math.abs(k[k.length - 1] - qy) >= 2) { if (k.length >= 510) this.riscos.push([qx, qy]); else k.push(qx, qy); } this.texto = '';
  }
  soltarDedo() { this.ultimo = null; }
  /** quem prefere o teclado: o nome escrito por inteiro, em italico, no meio da area */
  digitar(txt: string, fonte: string) {
    const x = this.nomeX; if (!x) return; x.fillStyle = '#000'; x.fillRect(0, 0, NOME, NOME); txt = txt.trim().slice(0, 28); if (!txt) { this.limparNome(); return; }
    let tam = 190; x.font = `italic 500 ${tam}px ${fonte}`; const w = x.measureText(txt).width; if (w > NOME * 0.86) { tam *= (NOME * 0.86) / w; x.font = `italic 500 ${tam}px ${fonte}`; }
x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#fff'; x.shadowBlur = 6; x.fillText(txt, NOME / 2, NOME / 2); this.nomeT.needsUpdate = true; this.riscos = []; this.texto = txt; this.escrito = txt.length * 0.6;
  }
}
