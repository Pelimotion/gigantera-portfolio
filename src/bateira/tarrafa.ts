/**
 * A TARRAFA: rede de lanco, redonda so no desenho. Sai da mao embolada, gira, abre no alto do arco como um guarda-chuva
 * torto (o centro preso a fieira fica para tras e para cima, a borda de chumbo vai na frente e mais baixa), e cai no mar.
 * Na agua a chumbada desce primeiro: a rede vira sino e afunda. Nunca abre perfeita: cada lance tem seus gomos e dobras.
 */
import * as THREE from 'three';
import { RUIDO, movel } from '../nucleo/comum';
import { L } from './luz';

const ANEIS = 22, GOMOS = movel ? 72 : 120, CHUMBOS = 64;
/** voo (uK 0..1) e afundamento (uAf 0..1). Comum a malha, a chumbada e a fieira */
const VOO = /* glsl */ `
uniform vec3 uDe,uAte,uLd,uFw; uniform float uK,uAf,uRaio,uT,uForma,uSem;
vec3 tarrafa(float r,float a){
  float k=uK, af=uAf, ruim=1.-uForma;
  float ab=smoothstep(.04,.62,k); ab=1.-pow(1.-ab,1.6);                                  // abre na subida, no alto ja esta aberta
  float gi=a+(1.-k)*(1.3+.6*ruim)+uSem;                                                 // o giro de quem lanca
  // arco balistico: sobe e cai, sem chegar reto
  vec3 c=mix(uDe,uAte,k); float H=1.5+uRaio*.35; c.y+=4.*H*k*(1.-k);
  // contorno irregular: gomos do proprio pano, mais a dobra que nao abriu num lance ruim
  float irr=.085*sin(3.*a+uSem*1.7)+.055*sin(5.*a+uSem*3.1)+.03*sin(9.*a+uSem*5.3+k*6.)+.018*sin(17.*a+r*8.+uT*3.);
  float dobra=1.-(.22+.5*ruim)*smoothstep(.55,1.,cos(a-uSem*2.3))*(1.-.5*ab);
  float R=uRaio*mix(.05,1.,ab)*(1.+irr*(.6+1.6*ruim)*(.4+.6*ab))*dobra*(1.-.16*af*pow(r,1.2));
  vec3 lado=uLd*cos(gi)+uFw*sin(gi);
  vec3 p=c+lado*R*r;
  // inclinado: no comeco a borda da frente vai mais baixa, depois assenta
  p.y-=sin(gi)*R*r*mix(.42,0.,k);
  // guarda-chuva: o centro, preso a fieira, fica acima da borda de chumbo; achata ao bater na agua
  float domo=mix(.25,.42+uRaio*.1,ab)*(1.-smoothstep(.82,1.,k));
  p.y+=domo*(1.-pow(r,1.6));
  // a fieira puxa o centro para tras; a chumbada adianta a borda
  p-=uFw*(1.-r)*(1.-r)*mix(1.6,.45,ab)*(1.-k*.7);
  p+=uFw*pow(r,3.)*.35*(1.-k);
  // o pano bate no ar
  p.y+=sin(r*9.-k*24.+a*2.+uSem)*.16*r*(1.-k)*(1.-af);
  // na agua: a chumbada afunda primeiro, o centro boia um pouco e depois vai junto
  p.y-=af*(pow(r,1.4)*1.9+.35*smoothstep(.3,1.,af));
  return p;
}`;

export class Tarrafa {
  grupo = new THREE.Group(); ativa = false; k = 0; private sai = 0; private dur = 1.15; private afundando = false;
  u = { uDe: { value: new THREE.Vector3() }, uAte: { value: new THREE.Vector3() }, uLd: { value: new THREE.Vector3(1, 0, 0) }, uFw: { value: new THREE.Vector3(0, 0, -1) }, uK: { value: 0 }, uAf: { value: 0 }, uRaio: { value: 2.6 }, uForma: { value: 1 }, uSem: { value: 0 }, uAlfa: { value: 0 } };
  constructor() {
    const pos: number[] = [], ix: number[] = [];
    for (let i = 0; i <= ANEIS; i++) for (let j = 0; j <= GOMOS; j++) pos.push(i / ANEIS, (j / GOMOS) * Math.PI * 2, 0);
    for (let i = 0; i < ANEIS; i++) for (let j = 0; j < GOMOS; j++) { const a = i * (GOMOS + 1) + j, b = a + GOMOS + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
    const op = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending } as const;
    const pano = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, ...op, side: THREE.DoubleSide,
      vertexShader: `${RUIDO}${VOO} varying vec2 vP; varying float vY; void main(){ vP=position.xy; vec3 w=tarrafa(position.x,position.y); vY=w.y; vec4 mv=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mv; }`,
      // malha de losango: a tarrafa cresce por carreiras, a malha e do mesmo tamanho do centro a borda. Debaixo d'agua, so o fio aceso pela ardentia
      fragmentShader: `uniform float uAlfa,uK,uAf,uT,uDia; varying vec2 vP; varying float vY; void main(){ float r=vP.x, a=vP.y/6.28318; float n=r<.25?24.:(r<.5?48.:96.); float m=r*30.; vec2 q=vec2(a*n+m*.5,a*n-m*.5); vec2 d=abs(fract(q)-.5); vec2 f=fwidth(q)*.9; vec2 li=smoothstep(.5-f-.012,vec2(.5),d); float fio=max(li.x,li.y); float no=li.x*li.y; float den=clamp(1.-max(f.x,f.y),0.,1.); fio=mix(.28,fio,den);
        float gota=step(.93,fract(sin(dot(floor(q),vec2(12.9,78.2)))*437.5))*no; float corre=.55+.45*sin(r*22.-uT*14.);
        float fundo=exp(min(vY,0.)*1.3); float molha=smoothstep(.0,-.15,vY);
        vec3 c=vec3(.10,.34,.46)*fio*(.3+.7*r)*corre+vec3(.6,.95,1.05)*(no*.4+gota*2.4*(1.-molha))*den; c+=vec3(.2,.6,.8)*smoothstep(.975,1.,r)*.5;
        c=mix(c,vec3(.03,.45,.8)*fio*(.6+.8*r)+vec3(.4,.9,1.)*no*.5,molha*.85);
        gl_FragColor=vec4(c*uAlfa*fundo*(1.-uDia),1.); }` }));
    const cg = new THREE.BufferGeometry(), cp = new Float32Array(CHUMBOS * 3); for (let i = 0; i < CHUMBOS; i++) cp.set([1, (i / CHUMBOS) * Math.PI * 2, 0], i * 3); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3));
    const chumbada = new THREE.Points(cg, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, ...op,
      vertexShader: `${RUIDO}${VOO} uniform float uAltura; varying float vY; void main(){ vec3 w=tarrafa(1.,position.y); vY=w.y; vec4 mv=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uAltura*.16/max(1.,-mv.z),2.5,16.); }`,
      fragmentShader: 'uniform float uAlfa,uDia; varying float vY; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4((vec3(.75,.97,1.)*smoothstep(.42,.1,d)*1.5+vec3(.2,.7,1.)*exp(-d*3.5)*.8)*smoothstep(1.,.6,d)*uAlfa*exp(min(vY,0.)*.9)*(1.-uDia),1.); }' }));
    const fg = new THREE.BufferGeometry(), fp: number[] = [], fi: number[] = []; for (let i = 0; i <= 24; i++) { fp.push(i / 24, -1, 0, i / 24, 1, 0); if (i < 24) { const a = i * 2; fi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setIndex(fi);
    const fieira = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, ...op, side: THREE.DoubleSide,
      vertexShader: `${RUIDO}${VOO} void main(){ vec3 b=tarrafa(0.,0.); vec3 p=mix(uDe,b,position.x); p.y-=sin(position.x*3.1416)*(1.1-uK*.6+uAf*.4); vec3 l=normalize(cross(b-uDe,cameraPosition-p)); p+=l*position.y*.0011*(1.5+length(cameraPosition-p)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: 'uniform float uAlfa,uDia; void main(){ gl_FragColor=vec4(vec3(.3,.6,.7)*.5*uAlfa*(1.-uDia),1.); }' }));
    for (const m of [pano, chumbada, fieira]) { m.frustumCulled = false; m.renderOrder = 6; this.grupo.add(m); } this.grupo.visible = false;
  }
  /** forma 0..1: quanto o lance abriu redondo. ate: ponto na agua */
  lancar(de: THREE.Vector3, ate: THREE.Vector3, raio: number, forma: number, dur = 1.15) {
    this.u.uDe.value.copy(de); this.u.uAte.value.copy(ate); this.u.uRaio.value = raio; this.u.uForma.value = forma; this.u.uSem.value = Math.random() * 6.283; this.u.uAf.value = 0;
    this.dur = dur; this.k = 0; this.sai = 0; this.ativa = true; this.afundando = false; this.grupo.visible = true; this.u.uAlfa.value = 1;
    const d = ate.clone().sub(de).setY(0).normalize(); this.u.uFw.value.copy(d); this.u.uLd.value.crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize();
  }
  /** devolve true no quadro em que a rede bate na agua */
  atualizar(dt: number) {
    if (!this.grupo.visible) return false;
    if (this.ativa) { this.k = Math.min(1, this.k + dt / this.dur); const k = this.k; this.u.uK.value = 1 - Math.pow(1 - k, 1.35); this.u.uAlfa.value = Math.min(1, k * 9); if (k >= 1) { this.ativa = false; this.afundando = true; this.sai = 0; return true; } }
    else if (this.afundando) { this.sai += dt; const a = Math.min(1, this.sai / 2.4); this.u.uAf.value = 1 - Math.pow(1 - a, 1.8); this.u.uAlfa.value = 1 - THREE.MathUtils.smoothstep(a, 0.35, 1); if (a >= 1) { this.afundando = false; this.grupo.visible = false; } }
    return false;
  }
  recolher() { this.ativa = this.afundando = false; this.grupo.visible = false; }
}
