/** A TARRAFA: rede de lanco, redonda. Sai da mao fechada, abre no ar girando, chega como circulo. A borda de chumbo vai na frente. */
import * as THREE from 'three';
import { RUIDO, movel } from '../nucleo/comum';
import { L } from './luz';

const ANEIS = 22, GOMOS = movel ? 72 : 120, CHUMBOS = 64;
/** voo (0..1): do punho ao alvo. Comum a malha, a chumbada e a fieira */
const VOO = /* glsl */ `
uniform vec3 uDe,uAte,uLd,uLc; uniform float uK,uRaio,uT,uForma;
vec3 tarrafa(float r,float a){
  float k=uK; float ab=pow(smoothstep(.06,.82,k),.8);                       // quanto abriu
  float gi=(1.-k)*2.6+a;                                                     // giro do corpo de quem lanca
  vec3 c=mix(uDe,uAte,k); c.y+=sin(k*3.1416)*(2.6+uRaio*.16);                // arco
  float R=uRaio*mix(.03,1.,ab)*(1.+.07*sin(a*3.+k*9.)*(1.-k)+.016*sin(a*9.-k*13.));
  float lobo=mix(1.+.42*sin(gi+1.2),1.,uForma);                              // lance ruim abre torto
  vec3 dir=normalize(uAte-uDe);
  float atras=(1.-r)*(1.-r)*mix(3.2,uRaio*.5,ab)*(1.-smoothstep(.8,1.,k)*.75); // o punho puxa o centro
  float bate=sin(r*9.-k*24.+a*2.)*.22*r*(1.-k);
  return c+(uLd*cos(gi)+uLc*sin(gi))*R*r*lobo-dir*(atras+bate);
}`;

export class Tarrafa {
  grupo = new THREE.Group(); ativa = false; k = 0; private sai = 0; private dur = 1.15;
  u = { uDe: { value: new THREE.Vector3() }, uAte: { value: new THREE.Vector3() }, uLd: { value: new THREE.Vector3(1, 0, 0) }, uLc: { value: new THREE.Vector3(0, 1, 0) }, uK: { value: 0 }, uRaio: { value: 8 }, uForma: { value: 1 }, uAlfa: { value: 0 } };
  constructor() {
    const pos: number[] = [], ix: number[] = [];
    for (let i = 0; i <= ANEIS; i++) for (let j = 0; j <= GOMOS; j++) pos.push(i / ANEIS, (j / GOMOS) * Math.PI * 2, 0);
    for (let i = 0; i < ANEIS; i++) for (let j = 0; j < GOMOS; j++) { const a = i * (GOMOS + 1) + j, b = a + GOMOS + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
    const op = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending } as const;
    const pano = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, ...op, side: THREE.DoubleSide,
      vertexShader: `${RUIDO}${VOO} varying vec2 vP; void main(){ vP=position.xy; vec4 mv=viewMatrix*vec4(tarrafa(position.x,position.y),1.); gl_Position=projectionMatrix*mv; }`,
      // malha de losango: a tarrafa cresce por carreiras, a malha e do mesmo tamanho do centro a borda
      fragmentShader: `uniform float uAlfa,uK,uT,uDia; varying vec2 vP; void main(){ float r=vP.x, a=vP.y/6.28318; float n=r<.25?24.:(r<.5?48.:96.); float m=r*30.; vec2 q=vec2(a*n+m*.5,a*n-m*.5); vec2 d=abs(fract(q)-.5); vec2 f=fwidth(q)*.9; vec2 li=smoothstep(.5-f-.012,vec2(.5),d); float fio=max(li.x,li.y); float no=li.x*li.y; float den=clamp(1.-max(f.x,f.y),0.,1.); fio=mix(.28,fio,den);
        float gota=step(.93,fract(sin(dot(floor(q),vec2(12.9,78.2)))*437.5))*no; float corre=.55+.45*sin(r*22.-uT*14.);
        vec3 c=vec3(.10,.34,.46)*fio*(.3+.7*r)*corre+vec3(.6,.95,1.05)*(no*.4+gota*2.4)*den; c+=vec3(.2,.6,.8)*smoothstep(.975,1.,r)*.5;
        gl_FragColor=vec4(c*uAlfa*(1.-uDia),1.); }` }));
    const cg = new THREE.BufferGeometry(), cp = new Float32Array(CHUMBOS * 3); for (let i = 0; i < CHUMBOS; i++) cp.set([1, (i / CHUMBOS) * Math.PI * 2, 0], i * 3); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3));
    const chumbada = new THREE.Points(cg, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, ...op,
      vertexShader: `${RUIDO}${VOO} uniform float uAltura; void main(){ vec4 mv=viewMatrix*vec4(tarrafa(1.,position.y),1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(uAltura*.16/max(1.,-mv.z),2.5,16.); }`,
      fragmentShader: 'uniform float uAlfa,uDia; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4((vec3(.75,.97,1.)*smoothstep(.42,.1,d)*1.5+vec3(.2,.7,1.)*exp(-d*3.5)*.8)*smoothstep(1.,.6,d)*uAlfa*(1.-uDia),1.); }' }));
    const fg = new THREE.BufferGeometry(), fp: number[] = [], fi: number[] = []; for (let i = 0; i <= 24; i++) { fp.push(i / 24, -1, 0, i / 24, 1, 0); if (i < 24) { const a = i * 2; fi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setIndex(fi);
    const fieira = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: { ...L, ...this.u }, ...op, side: THREE.DoubleSide,
      vertexShader: `${RUIDO}${VOO} void main(){ vec3 b=tarrafa(0.,0.); vec3 p=mix(uDe,b,position.x); p.y-=sin(position.x*3.1416)*(1.1-uK*.7); vec3 l=normalize(cross(b-uDe,cameraPosition-p)); p+=l*position.y*.0011*(1.5+length(cameraPosition-p)); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: 'uniform float uAlfa,uDia; void main(){ gl_FragColor=vec4(vec3(.3,.6,.7)*.5*uAlfa*(1.-uDia),1.); }' }));
    for (const m of [pano, chumbada, fieira]) { m.frustumCulled = false; m.renderOrder = 6; this.grupo.add(m); } this.grupo.visible = false;
  }
  /** forma 0..1: quanto o lance abriu redondo */
  lancar(de: THREE.Vector3, ate: THREE.Vector3, raio: number, forma: number, dur = 1.15) {
    this.u.uDe.value.copy(de); this.u.uAte.value.copy(ate); this.u.uRaio.value = raio; this.u.uForma.value = forma; this.dur = dur; this.k = 0; this.sai = 0; this.ativa = true; this.grupo.visible = true; this.u.uAlfa.value = 1;
    const d = ate.clone().sub(de).normalize(); this.u.uLd.value.crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(); this.u.uLc.value.crossVectors(this.u.uLd.value, d).normalize();
  }
  /** devolve true no quadro em que a rede chega */
  atualizar(dt: number) {
    if (!this.grupo.visible) return false;
    if (this.ativa) { this.k = Math.min(1, this.k + dt / this.dur); const k = this.k; this.u.uK.value = 1 - Math.pow(1 - k, 1.7); this.u.uAlfa.value = Math.min(1, k * 9); if (k >= 1) { this.ativa = false; return true; } }
    else { this.sai += dt; this.u.uAlfa.value = Math.max(0, 1 - this.sai / 0.7); if (this.sai > 0.7) this.grupo.visible = false; }
    return false;
  }
  recolher() { this.ativa = false; this.grupo.visible = false; }
}
