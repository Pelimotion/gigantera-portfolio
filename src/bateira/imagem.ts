/** Revelacao: cena, feixes volumetricos, brilho, e o negativo da noite. */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { RUIDO, movel, calmo } from '../nucleo/comum';
import { L, LUZ } from './luz';

const TELA = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Imagem {
  cena: THREE.WebGLRenderTarget; private vol: THREE.WebGLRenderTarget; private vm: THREE.ShaderMaterial; private vq: FullScreenQuad; comp: EffectComposer; bloom: UnrealBloomPass; u: Record<string, THREE.IUniform>; feixes = true;
  constructor(private r: THREE.WebGLRenderer) {
    this.cena = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: movel ? 0 : 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.vol = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });
    this.vm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false,
      uniforms: { ...L, tZ: { value: this.cena.depthTexture }, uInv: { value: new THREE.Matrix4() }, uOlho: { value: new THREE.Vector3() }, uPeq: { value: null } },
      vertexShader: TELA,
      fragmentShader: `${RUIDO}${LUZ} uniform float uT,uDens,uDia; uniform sampler2D tZ,uPeq; uniform mat4 uInv; uniform vec3 uOlho; varying vec2 vUv;
        void main(){ float z=texture2D(tZ,vUv).r; vec4 p=uInv*vec4(vUv*2.-1.,z*2.-1.,1.); vec3 w=p.xyz/p.w; vec3 d=w-uOlho; float l=min(length(d),64.); d=normalize(d); const int N=${movel ? 18 : 30}; float ps=l/float(N); float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))+uT*7.); vec3 s=vec3(0.); float hz=.35+uDens*52.;
          float vi=uImg*(1.-uLimpo);
          for(int i=0;i<N;i++){ float t=(float(i)+j)*ps; vec3 q=uOlho+d*t; if(q.y<0.) break; float n=hz*(.45+.9*vn3(q*.16+vec3(uT*.12,-uT*.05,0.)))*exp(-q.y*.02);
            if(uLamp>.01){ vec3 h; float k=coneLamp(q,h); if(k>.002) s+=QUEROSENE*k*sombraF(q)*n*(.011+.05*exp(-length(q-uLampP)*.28))*ps*smoothstep(.2,1.6,length(q-uLampP)); }
            if(vi>.01){ vec4 a=uVPI*vec4(q,1.); if(a.w>1.){ vec3 m=a.xyz/a.w; vec2 uv=(m.xy-uRet.xy)/(2.*uRet.zw)+.5; vec2 b=min(uv,1.-uv); if(min(b.x,b.y)>0.){ float sh=sombraDe(uSombraI,m,.0009); vec3 c=pow(texture2D(uVideo,uv).rgb,vec3(2.2)); s+=c*sh*n*vi*smoothstep(.0,.2,uPega)*.06/(1.+hz*hz*1.6)*ps*smoothstep(0.,.03,min(b.x,b.y)); } } } }
          gl_FragColor=vec4(s*(1.-uDia),1.); }` });
    this.vq = new FullScreenQuad(this.vm);
    this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }));
    // material pronto: o ShaderPass clonaria uniforms e texturas de alvo
    const comb = new ShaderPass(new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tC: { value: this.cena.texture }, tV: { value: this.vol.texture }, tZ: { value: this.cena.depthTexture }, uP: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: 'uniform sampler2D tC,tV,tZ; uniform vec2 uP; varying vec2 vUv; float li(vec2 u){ float z=texture2D(tZ,u).r; return .12*2200./(2200.-z*(2200.-.12)); } void main(){ vec3 v=vec3(0.); float tw=0.; float z0=min(li(vUv),70.); for(int x=-2;x<=2;x++) for(int y=-2;y<=2;y++){ vec2 o=vUv+vec2(float(x),float(y))*uP; float w=1./(.02+abs(min(li(o),70.)-z0)/z0); v+=texture2D(tV,o).rgb*w; tw+=w; } v/=tw; vec3 c=texture2D(tC,vUv).rgb; c=mix(c,vec3(0.),vec3(any(isnan(c))||any(isinf(c)))); gl_FragColor=vec4(min(c,vec3(12.))+v,1.); }' }));
    this.comb = comb.uniforms; this.comp.addPass(comb);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), movel ? 0.32 : 0.42, 0.7, 0.85); this.comp.addPass(this.bloom);
    const p = new ShaderPass(new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, uT: L.uT, uNegro: { value: 1 }, uExp: { value: 1 }, uLimpo: L.uLimpo, uRet: { value: new THREE.Vector4() }, uClarao: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uTarja: { value: 0 }, uDia: L.uDia, uFrio: { value: 1 }, uEspanto: { value: 0 }, uMoldura: { value: 1 } },
      vertexShader: TELA,
      fragmentShader: `${RUIDO} uniform sampler2D tDiffuse; uniform float uT,uNegro,uExp,uLimpo,uClarao,uDia,uFrio,uEspanto,uMoldura; uniform vec4 uRet; uniform vec2 uRes; varying vec2 vUv;
        vec3 am(vec2 u){ return max(texture2D(tDiffuse,u).rgb,0.); }
        vec3 tom(vec3 c){ vec3 a=min(c,.7); vec3 b=max(c-.7,0.); return a+.3*(1.-exp(-b*1.7)); }
        void main(){ vec2 c=vUv-.5; float r2=dot(c,c);
          // dentro da obra inteira nada e tratado
          vec2 m=abs((vUv*2.-1.)-uRet.xy)-uRet.zw; float dentro=smoothstep(.004,-.004,max(m.x,m.y))*uLimpo*uMoldura; // na cerracao a obra nao tem moldura
          vec2 d=c*(.0006+.005*r2+.006*uEspanto)*(1.-dentro); vec3 k=vec3(am(vUv+d).r,am(vUv).g,am(vUv-d).b); vec3 limpo=k;
          k*=uExp; float l=dot(k,vec3(.2126,.7152,.0722)); k=mix(k,k*vec3(.86,.98,1.16),uFrio*smoothstep(.12,.0,l)*.6); k=tom(k); k*=1.-smoothstep(.14,.62,r2)*.6*(1.-.5*uDia);
          k=mix(k,tom(limpo),dentro); k=mix(k,vec3(1.,.8,.55),uClarao); k*=1.-uNegro;
          vec3 o=mix(k*12.92,1.055*pow(max(k,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,k));
          float g=h21(gl_FragCoord.xy+fract(uT)*vec2(91.7,37.3))-.5; o+=g*${calmo ? '.018' : '.034'}*(1.-uNegro)*(1.-.8*dentro)*mix(1.,.7,smoothstep(.0,.5,l));
          gl_FragColor=vec4(o,1.); }` }));
    this.u = p.uniforms; this.comp.addPass(p);
  }
  private comb: Record<string, THREE.IUniform>;
  /**
   * Antisserrilhado por quantidade de pixel: com densidade alta, 2 amostras bastam e a resolucao das amostras e a
   * parte mais cara do quadro (cor em ponto flutuante e profundidade, multiplicadas pelas amostras).
   */
  tamanho(w: number, h: number, dpr: number) { const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr));
    const am = movel ? 0 : W * H > 2.2e6 ? 2 : 4; if (this.cena.samples !== am) { this.cena.samples = am; this.cena.dispose(); } this.cena.setSize(W, H); this.vol.setSize(Math.max(2, W >> 2), Math.max(2, H >> 2)); this.comb.uP.value.set(4 / W, 4 / H); this.comp.setPixelRatio(1); this.comp.setSize(W, H); this.bloom.setSize(W * 0.5, H * 0.5); this.u.uRes.value.set(W, H); }
  desenhar(cena: THREE.Scene, cam: THREE.PerspectiveCamera) {
    const r = this.r; r.setRenderTarget(this.cena); r.clear(); r.render(cena, cam);
    r.setRenderTarget(this.vol); if (this.feixes && (L.uLamp.value > 0.01 || (L.uImg.value > 0.01 && L.uLimpo.value < 0.99))) { (this.vm.uniforms.uInv.value as THREE.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).invert(); (this.vm.uniforms.uOlho.value as THREE.Vector3).setFromMatrixPosition(cam.matrixWorld); this.vq.render(r); } else { r.setClearColor(0, 1); r.clear(); }
    r.setRenderTarget(null); this.comp.render();
  }
}
