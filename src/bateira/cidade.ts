/** A costa a oeste: morro, predios que crescem com a luz gasta, a festa, e o telao do fim. */
import * as THREE from 'three';
import { entre, rnd } from '../nucleo/comum';
import { VideoSeguro } from '../nucleo/robustez';
import { L, materia, VAZIO } from './luz';
import { marcos, em, novoPonto } from './rota';
import { TELAO } from './roteiro';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3();
export class Cidade {
  grupo = new THREE.Group();
  /** topos, destino da luz roubada */
  janelas: THREE.Vector3[] = [];
  private telao: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private video: VideoSeguro | null = null; private tex: THREE.VideoTexture | null = null;
  constructor() {
    const n = 300, g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const predios = new THREE.InstancedMesh(g, materia({
      cabeca: 'varying vec3 vE; varying float vG;',
      vert: `float th=i*.8; float gr=smoothstep(th,th+.22,uCid*1.06+.05); p.y*=mix(.1,1.,gr); vG=gr; vE=p*vec3(length(im[0].xyz),length(im[1].xyz),length(im[2].xyz));`,
      uniforms: { uCid: L.uCidade }, semBruma: true,
      cor: `float lado=abs(n.x)>.5?vE.z:vE.x; vec2 q=vec2(lado/3.1,vE.y/3.3); vec2 id=floor(q),f=fract(q); float jan=step(.16,f.x)*step(f.x,.84)*step(.28,f.y)*step(f.y,.8)*step(abs(n.y),.5);
        float r=h21(id+floor(i*400.)); float ac=step(1.-clamp(uCidade*1.05,0.,.97)*(.3+.7*vG),r); float pis=.8+.2*sin(uT*(.5+r*3.)+r*90.);
        vec3 cj=mix(vec3(1.,.62,.28),mix(vec3(.75,.88,1.),vec3(1.,.82,.55),step(.4,fract(r*31.))),step(.55,fract(r*17.)));
        alb=vec3(.035,.04,.05); emi=cj*jan*ac*pis*(.9+1.3*fract(r*71.))*(1.-uDia*.9); emi+=vec3(1.,.15,.08)*step(vE.y,1.5)*0.;
        float coroa=smoothstep(.0,.02,vL.y-.975); emi+=mix(vec3(1.,.2,.1),vec3(.2,.5,1.),step(.6,i))*coroa*step(.35,i)*uCidade*1.6*(1.-uDia);`
    }), n);
    predios.material.vertexShader = predios.material.vertexShader.replace('uniform float uT,uGrave;', 'uniform float uT,uGrave,uCid;');
    for (let k = 0; k < n; k++) {
      const z = entre(140, -1780), cl = Math.sin(z * 0.011) * 0.5 + 0.5, prox = rnd();
      const x = -300 - prox * 300, h = (10 + Math.pow(rnd(), 2.2) * (40 + 120 * cl)) * (0.75 + prox * 0.5), w = entre(10, 24);
      predios.setMatrixAt(k, M.compose(V.set(x, 3, z), Q.setFromAxisAngle(E.set(0, 1, 0), entre(-0.25, 0.25)), new THREE.Vector3(w, h, entre(10, 24))));
      if (h > 36) for (let j = 0; j < 3; j++) this.janelas.push(new THREE.Vector3(x + 8, entre(8, h * 0.95), z + entre(-w, w) * 0.4));
    }
    predios.frustumCulled = false;
    // morro e faixa de areia
    const mg = new THREE.PlaneGeometry(2300, 1, 260, 10), mp = mg.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < mp.count; k++) { const u = mp.getX(k), v = mp.getY(k) + 0.5; const h = 40 + 55 * (Math.sin(u * 0.006) * 0.5 + 0.5) + 26 * Math.sin(u * 0.017 + 2) + 10 * Math.sin(u * 0.05) + 4 * Math.sin(u * 0.13); mp.setXYZ(k, u, v * Math.max(14, h), -v * 120); }
    mg.computeVertexNormals();
    const morro = new THREE.Mesh(mg, materia({ lado: THREE.DoubleSide, semBruma: true, cor: 'float t=fbm(w.zy*.06)*.6+fbm(w.zy*.4)*.4; alb=mix(vec3(.012,.02,.016),vec3(.03,.045,.03),t);' }));
    morro.rotation.y = Math.PI / 2; morro.position.set(-640, 0, -800); morro.frustumCulled = false;
    const areia = new THREE.Mesh(new THREE.BoxGeometry(400, 5, 2200), materia({ semBruma: true, cor: 'alb=vec3(.06,.055,.05)*(.6+.6*fbm(w.xz*.1)); emi=vec3(1.,.6,.3)*uCidade*.05*(1.-uDia);' })); areia.position.set(-470, 0.6, -800);
    // calcadao: fileira de postes
    const np = 190, pp = new Float32Array(np * 3); for (let k = 0; k < np; k++) pp.set([-268 + Math.sin(k * 0.7) * 4, 7, 150 - k * 10.2], k * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const postes = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: { ...L }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'uniform float uAltura,uCidade,uDia; varying float vA; void main(){ vec4 mv=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float i=fract(sin(position.z*7.1)*43.); vA=smoothstep(i*.7,i*.7+.15,uCidade*1.1+.12)*(1.-uDia); gl_PointSize=clamp(uAltura*3.6/max(1.,-mv.z),2.,14.); }',
      fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.6,.25)*(exp(-d*5.)*1.2)*vA*smoothstep(1.,.6,d),1.); }' }));
    postes.frustumCulled = false;
    // a festa: feixes que varrem o ceu no tempo da musica
    const nf = 9, fp: number[] = [], fi: number[] = [];
    for (let k = 0; k < nf; k++) { fp.push(-0.5, 0, k, 0.5, 0, k, 0.5, 1, k, -0.5, 0, k, 0.5, 1, k, -0.5, 1, k); void fi; }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
    const festa = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: { ...L }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'uniform float uT,uGrave; varying vec2 vU; varying float vK; void main(){ vU=position.xy; vK=position.z; vec3 b=vec3(-290.,14.,-600.+(position.z-4.)*3.); float a=sin(uT*(.5+.07*vK)+vK*1.7)*.75, e=.5+.3*sin(uT*.31+vK*2.3); vec3 d=normalize(vec3(.25+.2*sin(uT*.2+vK),e,sin(a)*1.2)); vec3 w=b+d*position.y*420.; vec3 l=normalize(cross(d,cameraPosition-w)); w+=l*position.x*(1.+position.y*9.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: 'uniform float uGrave,uCidade,uDia,uT; varying vec2 vU; varying float vK; void main(){ float x=max(0.,1.-abs(vU.x)*2.); vec3 c=mod(vK,3.)<1.?vec3(.15,1.,.45):(mod(vK,3.)<2.?vec3(1.,.15,.6):vec3(.2,.5,1.)); float liga=step(.25,fract(uT*.5+vK*.37)); gl_FragColor=vec4(c*x*x*pow(max(0.,1.-vU.y),1.6)*(.04+.5*uGrave*uGrave)*liga*smoothstep(.03,.4,uCidade)*(1.-uDia),1.); }' }));
    festa.frustumCulled = false;
    // telao
    this.telao = new THREE.Mesh(new THREE.PlaneGeometry(30, 53.3), new THREE.ShaderMaterial({ uniforms: { ...L, uMapa: { value: VAZIO.negro as THREE.Texture }, uLiga: { value: 0 } }, transparent: true,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform sampler2D uMapa; uniform float uLiga,uDia; varying vec2 vUv; void main(){ vec2 g=vUv*vec2(160.,284.); vec2 f=fract(g)-.5; float p=smoothstep(.62,.3,length(f)); vec3 c=pow(texture2D(uMapa,(floor(g)+.5)/vec2(160.,284.)).rgb,vec3(2.2)); gl_FragColor=vec4(c*(.55+p)*1.25*uLiga*(1.-uDia),uLiga); }' }));
    const q = em(marcos[marcos.length - 1], novoPonto()); this.telao.position.set(-262, 34, q.p.z - 62); this.telao.rotation.y = Math.PI / 2 - 0.25; this.telao.visible = false; this.telao.renderOrder = 1;
    this.grupo.add(morro, areia, predios, postes, festa, this.telao);
  }
  ligarTelao(on: boolean) {
    if (on && !this.video) { this.video = new VideoSeguro([TELAO], () => {}); const t = this.tex = new THREE.VideoTexture(this.video.el); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; this.telao.material.uniforms.uMapa.value = t; }
    this.video?.pausar(!on); this.telao.visible = on;
    if (!on && this.video) { this.video.encerrar(); this.video = null; this.tex?.dispose(); this.tex = null; this.telao.material.uniforms.uMapa.value = VAZIO.negro; }
  }
  atualizar(dt: number, forca: number) { const u = this.telao.material.uniforms; u.uLiga.value = THREE.MathUtils.damp(u.uLiga.value, forca, 1.6, dt); this.video?.vigiar(dt); }
}
