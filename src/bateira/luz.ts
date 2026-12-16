/**
 * LUZ: tudo o que ilumina a noite.
 * Lamparina (cone com sombra) e imagem projetada (a obra) sao projecoes verdadeiras: a imagem cai sobre
 * qualquer geometria e so fica inteira do ponto de onde foi lancada. Quem segue adiante a ve se partir.
 */
import * as THREE from 'three';
import { RUIDO } from '../nucleo/comum';

const branco = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();
const negro = (() => { const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })();
export const VAZIO = { branco, negro };

export const L = {
  uT: { value: 0 }, uGrave: { value: 0 }, uAltura: { value: 900 }, uCam: { value: new THREE.Vector3() }, uReflexo: { value: 0 },
  uTopo: { value: new THREE.Color() }, uMeio: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBruma: { value: new THREE.Color() },
  uSolCor: { value: new THREE.Color() }, uSolDir: { value: new THREE.Vector3(-1, 0.02, -0.25).normalize() }, uSolF: { value: 0 },
  uEstrelas: { value: 1 }, uDens: { value: 0.004 }, uCidade: { value: 0.02 }, uEscuro: { value: 1 }, uVivo: { value: 1 }, uGiro: { value: 0 }, uDia: { value: 0 },
  uLampP: { value: new THREE.Vector3() }, uLampD: { value: new THREE.Vector3(0, 0, -1) }, uLamp: { value: 0 }, uVPF: { value: new THREE.Matrix4() }, uSombraF: { value: branco as THREE.Texture },
  uImgP: { value: new THREE.Vector3() }, uVPI: { value: new THREE.Matrix4() }, uSombraI: { value: branco as THREE.Texture }, uVideo: { value: negro as THREE.Texture },
  uRet: { value: new THREE.Vector4(0, 0, 0.4, 0.7) }, uImg: { value: 0 }, uPega: { value: 0 }, uPonto: { value: new THREE.Vector2(0.5, 0.5) }, uLimpo: { value: 0 }, uAspecto: { value: 9 / 16 }, uMedia: { value: new THREE.Color(0.2, 0.25, 0.3) }, uSoProf: { value: 0 },
  /** 1 quando a noite chega na praia (praia.ts): o mar amansa na beira e mostra a areia */
  uPraia: { value: 0 }
};

export const CEU = /* glsl */ `
uniform vec3 uTopo,uMeio,uHor,uSolCor,uSolDir,uBruma,uCam; uniform float uSolF,uEstrelas,uCidade,uEscuro,uGiro,uT,uDens,uDia;
vec3 ceuBase(vec3 d){ float y=max(d.y,0.);
  vec3 c=mix(uHor,uMeio,smoothstep(0.,.2,y)); c=mix(c,uTopo,smoothstep(.1,.75,y));
  float s=max(dot(normalize(vec3(d.x,d.y*1.5,d.z)),uSolDir),0.);
  c+=uSolCor*uSolF*(pow(s,2.)*.16*exp(-y*3.5)+pow(s,9.)*.5*exp(-y*6.)+pow(s,60.)*.6*exp(-y*9.));
  float o=max(dot(normalize(d.xz+1e-5),vec2(-1.,0.)),0.);
  c+=vec3(1.,.52,.2)*uCidade*(exp(-y*4.5)*.085+exp(-y*20.)*.15)*pow(o,1.3);
  return c; }
vec3 estrelas(vec3 d){ if(d.y<0.||uEstrelas<.01) return vec3(0.);
  float a=uGiro; float ca=cos(a),sa=sin(a); vec3 ex=normalize(vec3(.1,.42,1.)); d=d*ca+cross(ex,d)*sa+ex*dot(ex,d)*(1.-ca);
  vec3 s=vec3(0.);
  for(int i=0;i<3;i++){ float esc=i==0?70.:(i==1?150.:300.); vec3 p=d*esc; vec3 c=floor(p); float h=h31(c); if(h>(i==0?.982:(i==1?.978:.966))){ vec3 o=vec3(h31(c+7.),h31(c+13.),h31(c+29.))*.5+.25; float l=length(p-c-o); float m=fract(h*917.); float ci=.72+.28*sin(uT*(1.+m*3.)+m*60.); s+=mix(vec3(.65,.8,1.),vec3(1.,.86,.66),m)*smoothstep(i==2?.5:.3,0.,l)*ci*(i==0?2.2:(i==1?.95:.42)); } }
  float b=dot(d,normalize(vec3(.75,.35,.35))); float via=exp(-b*b*15.); float n=fbm(d.xy*5.+d.z*3.), n2=fbm(d.zy*13.+4.);
  s+=via*(vec3(.1,.13,.2)*n*n*1.7+vec3(.2,.15,.12)*pow(n2*n,2.)*1.6)*(1.-.8*smoothstep(.45,.7,fbm(d.xz*8.+9.))*exp(-b*b*60.));
  return s; }
vec3 cBruma(vec3 d){ d.y=.015; return mix(ceuBase(normalize(d)),uBruma,.45); }
float fBruma(float l){ return 1.-exp(-pow(l*uDens,1.25)); }
`;

export const LUZ = /* glsl */ `
uniform vec3 uLampP,uLampD,uImgP,uMedia; uniform float uLamp,uImg,uPega,uLimpo,uVivo,uGrave,uAspecto; uniform mat4 uVPF,uVPI; uniform sampler2D uSombraF,uSombraI,uVideo; uniform vec4 uRet; uniform vec2 uPonto;
float sombraDe(sampler2D m,vec3 n,float vi){ vec2 u=n.xy*.5+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return 1.; float z=n.z*.5+.5-vi; float s=0.; vec2 e=vec2(1./700.); s+=step(z,texture2D(m,u+e*vec2(-.5,-.5)).r)+step(z,texture2D(m,u+e*vec2(.7,-.4)).r)+step(z,texture2D(m,u+e*vec2(-.3,.8)).r)+step(z,texture2D(m,u+e*vec2(.5,.6)).r); return s*.25; }
float coneLamp(vec3 w,out vec3 l){ vec3 v=w-uLampP; float d=length(v); l=-v/d; float c=dot(-l,uLampD); float a=smoothstep(.86,.995,c); return uLamp*(a*a*.8+pow(a,8.)*.75+.01)/(1.+d*d*.0034); }
float sombraF(vec3 w){ vec4 p=uVPF*vec4(w,1.); if(p.w<.3) return 1.; return sombraDe(uSombraF,p.xyz/p.w,.0011); }
const vec3 QUEROSENE=vec3(1.,.66,.33);
/** rgb da obra neste ponto do mundo e mascara (0 fora) */
vec4 imagemEm(vec3 w,out float brasa){ brasa=0.; if(uImg<.002) return vec4(0.);
  vec4 p=uVPI*vec4(w,1.); if(p.w<.5) return vec4(0.); vec3 n=p.xyz/p.w; vec2 uv=(n.xy-uRet.xy)/(2.*uRet.zw)+.5; vec2 b=min(uv,1.-uv); if(min(b.x,b.y)<0.) return vec4(0.);
  float s=sombraDe(uSombraI,n,.0009); s=mix(s,1.,uLimpo*.999);
  vec2 q=(uv-uPonto)*vec2(uAspecto,1.)/max(1.,uAspecto); float dist=length(q)+(fbm(uv*vec2(5.,9.)+3.)-.5)*.05*(1.-uPega); float r=.12+uPega*1.3;
  float m=smoothstep(r,r-.03,dist)*step(.001,uPega);
  #ifdef NEVOA
  m*=smoothstep(0.,.17,min(b.x,b.y)+(vn(uv*vec2(4.,7.)+vec2(uT*.04,-uT*.025))*.7+vn(uv*vec2(11.,19.)-uT*.03)*.3-.5)*.2); // na nevoa a obra nao tem borda: esfiapa e anda
  #endif
  // a borda da tarrafa correndo sobre a forma: malha de losango atras, chumbada na frente
  float a6=atan(q.y,q.x)/6.28318; vec2 ml=vec2(a6*56.+dist*34.,a6*56.-dist*34.); vec2 dm=abs(fract(ml)-.5); float fio=smoothstep(.40,.5,max(dm.x,dm.y)); float faixa=smoothstep(r-.42,r-.02,dist)*smoothstep(r+.012,r-.004,dist);
  float ch=smoothstep(.36,.12,length(vec2((fract(a6*56.)-.5)*.9,(dist-r)*38.)));
  brasa=(fio*faixa*faixa*.55+ch*1.3+exp(-abs(dist-r)*60.)*.35)*step(.004,uPega)*smoothstep(1.,.8,uPega);
  vec3 c=pow(texture2D(uVideo,uv).rgb,vec3(2.2));
  return vec4(c,m*s*uImg); }
`;

export interface Opcoes {
  /** corpo GLSL: recebe l (posicao local), w (mundo), n (normal mundo), i (id da instancia), uv; escreve alb, emi, alfa, spec */
  cor: string;
  /** deslocamento: altera p (local) ou wp (mundo), conhece i */
  vert?: string; vertMundo?: string; cabeca?: string;
  uniforms?: Record<string, THREE.IUniform>; lado?: THREE.Side; transparente?: boolean; duro?: boolean; relevo?: boolean; pano?: boolean; semBruma?: boolean;
  /** quanto a obra pode ficar limpa nesta materia (1 = parede; a nevoa fica abaixo disso) */
  limpo?: string;
}
/** toda materia da noite: ambiente, cidade, reflexo do mar aceso, lamparina com sombra, obra projetada, bruma */
export function materia(o: Opcoes) {
  return new THREE.ShaderMaterial({
    uniforms: { ...L, ...(o.uniforms || {}) }, defines: o.limpo ? { NEVOA: '' } : {}, side: o.lado ?? THREE.FrontSide, transparent: !!o.transparente, depthWrite: !o.transparente,
    vertexShader: `${RUIDO} uniform float uT,uGrave; ${o.cabeca || ''}
      varying vec3 vW,vN,vL; varying vec2 vUv; varying float vI;
      void main(){ vec3 p=position; vec3 nn=normal; float i=0.; mat4 im=mat4(1.);
        #ifdef USE_INSTANCING
        im=instanceMatrix; i=h31(im[3].xyz*.317+.13);
        #endif
        vL=position; vUv=uv; vI=i; ${o.vert || ''}
        vec4 wp=modelMatrix*im*vec4(p,1.); ${o.vertMundo || ''}
        vW=wp.xyz; mat3 nm=mat3(modelMatrix)*mat3(im); vN=normalize(nm*nn); gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `${RUIDO}${CEU}${LUZ} uniform float uReflexo,uSoProf; ${o.cabeca || ''}
      varying vec3 vW,vN,vL; varying vec2 vUv; varying float vI;
      void main(){ if(uReflexo>.5&&vW.y<.0) discard;
        float LP=uLimpo*${o.limpo ?? '1.'}; vec3 w=vW,l=vL; vec2 uv=vUv; float i=vI; vec3 V=normalize(cameraPosition-w); vec3 n=normalize(vN); ${o.duro ? 'n=normalize(cross(dFdx(vW),dFdy(vW)));' : ''} if(dot(n,V)<0.) n=-n;
        float br=0.; vec4 im=vec4(0.); if(uSoProf<.5) im=imagemEm(w,br); float mk=1.;
        vec3 alb=vec3(.3),emi=vec3(0.); float alfa=1.,spec=.15,bump=0.,gan=1.; ${o.cor}
        alfa=max(alfa,im.a*LP); ${o.pano ? 'alfa=max(alfa,im.a*mk);' : ''}
        if(alfa<.006) discard; if(uSoProf>.5){ gl_FragColor=vec4(1.); return; }
        ${o.relevo ? 'vec3 dpx=dFdx(w),dpy=dFdy(w); vec3 r1=cross(dpy,n),r2=cross(n,dpx); float det=dot(dpx,r1); vec3 gg=sign(det)*(dFdx(bump)*r1+dFdy(bump)*r2); n=normalize((abs(det)+1e-7)*n-gg);' : ''}
        float ceuA=.5+.5*n.y; vec3 amb=ceuBase(vec3(n.x*.3,.35,n.z*.3))*(.35+.65*ceuA)*1.3;
        amb+=vec3(1.,.55,.24)*uCidade*.05*max(dot(n,normalize(vec3(-1.,.25,0.))),0.);
        amb+=vec3(.02,.2,.32)*uVivo*uEscuro*(1.-uDia)*(1.-ceuA)*exp(-max(w.y,0.)*.45)*(.5+uGrave);
        vec3 c=alb*amb+emi; vec3 h; float k=coneLamp(w,h); if(k>.0005){ k*=sombraF(w); float nl=max(dot(n,h),0.)*.85+.15; c+=QUEROSENE*k*(alb*nl*3.1+spec*pow(max(dot(reflect(-V,n),h),0.),24.)); }
        vec3 li=normalize(uImgP-w); float lam=.3+.7*max(dot(n,li),0.);
        vec3 pj=im.rgb*mix(mix(alb*2.6,vec3(.95),.35)*lam+spec*.3*pow(max(dot(reflect(-V,n),li),0.),8.),vec3(1.),LP); pj*=mix(gan,1.,LP); c=mix(c,c*.35+pj,im.a*mk*(1.-LP));
        c+=vec3(.62,1.,1.12)*br*uImg*(1.-uDia)*mk;
        vec3 dv=w-cameraPosition; float d=length(dv); c=mix(c,cBruma(dv/d),fBruma(d)${o.semBruma ? '*.15' : ''});
        c=mix(c,im.rgb,im.a*LP);
        gl_FragColor=vec4(c,alfa); }`
  });
}

/** profundidade vista de um projetor: sombra da lamparina e da obra */
export class Projetor {
  cam: THREE.PerspectiveCamera; rt: THREE.WebGLRenderTarget; vp = new THREE.Matrix4();
  constructor(tam: number, fov: number, perto = 0.6, longe = 160) {
    this.cam = new THREE.PerspectiveCamera(fov, 1, perto, longe); this.cam.layers.set(1);
    this.rt = new THREE.WebGLRenderTarget(tam, tam, { depthTexture: new THREE.DepthTexture(tam, tam, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  }
  get profundidade() { return this.rt.depthTexture as THREE.Texture; }
  matriz() { this.cam.updateMatrixWorld(); this.cam.updateProjectionMatrix(); this.vp.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse); return this.vp; }
  desenhar(r: THREE.WebGLRenderer, cena: THREE.Scene) {
    // nenhum material pode ler o mapa que esta sendo escrito
    const f = L.uSombraF.value, i = L.uSombraI.value; L.uSombraF.value = L.uSombraI.value = VAZIO.branco; L.uSoProf.value = 1;
    r.setRenderTarget(this.rt); r.clear(); r.render(cena, this.cam); r.setRenderTarget(null);
    L.uSombraF.value = f; L.uSombraI.value = i; L.uSoProf.value = 0;
  }
}
/** entra no mapa de sombra. Transparente nao escreve profundidade: ficaria so o custo */
export const projeta = (o: THREE.Object3D) => { o.traverse((x) => { const m = (x as THREE.Mesh).material as THREE.Material | undefined; if (!m?.transparent) x.layers.enable(1); }); return o; };
