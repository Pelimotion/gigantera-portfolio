/** A bateira vista de dentro: barco de tabua, fundo chato, popa cortada. Lamparina na proa, tarrafa e balaio a bordo. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { L, materia } from './luz';
import { bojoBateira as bojo, casco, matBarco, POPA } from './suportes';

export const BOCA = 1.78;

export class Canoa {
  grupo = new THREE.Group(); chama: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private vidro: THREE.ShaderMaterial; private lata: THREE.ShaderMaterial;
  /** posicao local da chama */
  lamp = new THREE.Vector3(0, 1.3, -3.2);
  constructor() {
    const c = new THREE.Mesh(casco(8.4, BOCA, 0.46, 0.5, -0.3, true), matBarco('vec3(.07,.2,.34)', 'vec3(.5,.45,.4)')); c.position.z = -0.4;
    const mad = materia({ lado: THREE.DoubleSide, relevo: true, cor: 'float v1=fbm(vec2(l.x*3.,l.z*1.2+l.y*3.)*3.); float v2=vn(vec2(l.x*60.,(l.z+l.y)*4.)); alb=mix(vec3(.17,.11,.065),vec3(.33,.22,.13),v1)*(.7+.4*v2); bump=v2*.006; spec=.15;' });
    const borda = (l: number) => { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 30; i++) { const u = i / 30; const b = BOCA * 0.5 * bojo(u), top = 0.46 + 0.5 * Math.pow(Math.abs(u * 2 - 1), 3) * (u < 0.5 ? 1 : 0.6); pts.push(new THREE.Vector3(l * b, top, (u - 0.5) * 8.4 * 1.04 - 0.4)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.035, 6); };
    // conves de proa: fecha o bico e segura o poste da lamparina
    const conves = (() => { const p: number[] = [], ix: number[] = [], n = 14; for (let i = 0; i <= n; i++) { const u = (i / n) * 0.2, b = BOCA * 0.5 * bojo(u), y = 0.46 + 0.5 * Math.pow(1 - u * 2, 3), z = (u - 0.5) * 8.4 * 1.04 - 0.4; for (const k of [-1, -0.5, 0, 0.5, 1]) p.push(k * b, y + 0.035 * (1 - k * k), z); } for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 5 + k; ix.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
    // espelho de popa e cavernas: as costelas de tabua que fazem dela bateira e nao canoa
    const espelho = new THREE.BoxGeometry(BOCA * POPA, 0.86, 0.06).translate(0, 0.22, 0.5 * 8.4 * 1.02 - 0.4);
    const cavernas: THREE.BufferGeometry[] = []; for (let i = 0; i < 9; i++) { const u = 0.2 + i * 0.087, b = BOCA * 0.5 * bojo(u), z = (u - 0.5) * 8.4 * 1.03 - 0.4, top = 0.46 + 0.5 * Math.pow(Math.abs(u * 2 - 1), 3) * (u < 0.5 ? 1 : 0.6); const pts: THREE.Vector3[] = []; for (let k = -6; k <= 6; k++) { const a = k / 6, f = Math.pow(Math.abs(a), 0.8) * Math.sign(a); pts.push(new THREE.Vector3(f * b * 0.97, -0.27 + (top * 0.93 + 0.27) * Math.pow(Math.abs(a), 3.6), z)); } cavernas.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, 0.028, 5)); }
    const pecas = mergeGeometries([borda(1), borda(-1), conves, new THREE.BoxGeometry(1.36, 0.05, 0.3).translate(0, 0.26, -2.1), new THREE.BoxGeometry(1.66, 0.05, 0.34).translate(0, 0.26, -0.3), espelho, ...cavernas, new THREE.CylinderGeometry(0.028, 0.036, 1.1, 8).translate(0, 0.98, -3.42), new THREE.CylinderGeometry(0.022, 0.026, 3.2, 8).rotateX(Math.PI / 2 - 0.06).rotateY(0.06).translate(0.3, 0.36, 0.6), new THREE.SphereGeometry(0.16, 12, 8).scale(0.75, 0.12, 1.9).rotateX(-0.06).rotateY(0.06).translate(0.19, 0.27, -1.1), new THREE.CylinderGeometry(0.016, 0.016, 0.34, 6).rotateX(Math.PI / 2).translate(0, 1.5, -3.3)])!;
    const ferro = materia({ cor: 'alb=vec3(.1,.09,.08)*(.6+.6*vn(l.xy*30.)); spec=.6;' });
    const lp = this.lamp;
    const lampe = mergeGeometries([new THREE.CylinderGeometry(0.085, 0.1, 0.07, 14).translate(lp.x, lp.y - 0.13, lp.z), new THREE.CylinderGeometry(0.02, 0.1, 0.09, 14).translate(lp.x, lp.y + 0.17, lp.z), new THREE.TorusGeometry(0.07, 0.008, 6, 20).rotateX(Math.PI / 2).translate(lp.x, lp.y + 0.02, lp.z)])!;
    this.lata = materia({ lado: THREE.DoubleSide, uniforms: { uChama: { value: 0 } }, cabeca: 'uniform float uChama;', cor: 'alb=vec3(.12,.1,.08)*(.6+.6*vn(l.xy*40.)); spec=.6; float an=atan(l.y,l.x)/6.2832; float ra=length(l.xy)/.14; float anel=floor(ra*5.); vec2 fu=vec2(fract(an*(anel*5.+4.)+anel*.5)-.5,fract(ra*5.)-.5); float furo=smoothstep(.24,.12,length(fu))*step(1.,anel); emi=vec3(1.,.62,.26)*furo*uChama*2.2+vec3(1.,.5,.18)*smoothstep(.86,1.,ra)*uChama*.9;' });
    // refletor de lata atras da chama: por isso quem esta na canoa nao e ofuscado
    const concha = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42).rotateX(Math.PI / 2), this.lata);  concha.position.set(lp.x, lp.y + 0.02, lp.z - 0.03);
    this.vidro = new THREE.ShaderMaterial({ uniforms: { ...L, uChama: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN,vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-mv.xyz; gl_Position=projectionMatrix*mv; }', fragmentShader: 'uniform float uChama; varying vec3 vN,vV; void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.); gl_FragColor=vec4(vec3(1.,.7,.4)*f*(.03+.5*uChama),1.); }' });
    const vi = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.22, 16, 1, true), this.vidro); vi.position.copy(lp);
    this.chama = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { ...L, uChama: { value: 0 }, uBrasa: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.); mv.xy+=position.xy*1.1; gl_Position=projectionMatrix*mv; }',
      fragmentShader: `uniform float uChama,uBrasa,uT,uDia; varying vec2 vUv; void main(){ vec2 p=(vUv-.5)*1.1; p.x+=sin(uT*9.+p.y*20.)*.006*(p.y+.1)*uChama*8.; float h=.03+.1*uChama; vec2 q=vec2(p.x/(.022+.012*uChama),(p.y+.03)/h); float f=smoothstep(1.,.2,length(q-vec2(0.,.35*clamp(q.y,0.,1.)))); float hal=exp(-length(p)*9.)*.5*uChama+exp(-length(p)*26.)*(.12*uBrasa+.6*uChama); vec3 c=mix(vec3(1.,.45,.12),vec3(1.,.9,.65),f)*f*(.35*uBrasa+2.2*uChama)+vec3(1.,.55,.2)*hal; gl_FragColor=vec4(c*smoothstep(.55,.3,length(p))*(1.-uDia*.8),1.); }` }));
    this.chama.position.copy(lp); this.chama.renderOrder = 5;
    // a tarrafa colhida no banco, com a chumbada pendurada, e o balaio
    const rede = new THREE.SphereGeometry(0.34, 30, 18), rp = rede.attributes.position as THREE.BufferAttribute; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), d = 1 + 0.16 * Math.sin(x * 17 + z * 9) * Math.sin(y * 14) + 0.09 * Math.sin(z * 31 + x * 22); rp.setXYZ(i, x * d * 1.25, Math.max(-0.12, y * d * 0.52), z * d * 0.95); } rede.computeVertexNormals(); rede.translate(0.36, 0.4, -2.05);
    const malha = materia({ lado: THREE.DoubleSide, relevo: true, cor: 'vec2 q=vec2((uv.x*70.+uv.y*38.),(uv.x*70.-uv.y*38.)); vec2 lq=abs(fract(q)-.5); float f=smoothstep(.3,.48,max(lq.x,lq.y)); alb=mix(vec3(.05,.07,.075),vec3(.34,.42,.4),f)*(.7+.5*vn(uv*40.)); bump=f*.02; spec=.25;' });
    const chumbo: THREE.BufferGeometry[] = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.3 + 0.12 * Math.sin(i * 5.1); chumbo.push(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 5).rotateZ(1 + i).translate(0.36 + Math.cos(a) * r * 1.2, 0.31 + 0.07 * Math.sin(i * 3.3), -2.05 + Math.sin(a) * r * 0.85)); }
    const balaio = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.34, 22, 6, true).translate(-0.42, 0.02, -1.15), materia({ lado: THREE.DoubleSide, relevo: true, cor: 'float tr=sin(uv.x*88.)*sin(uv.y*40.+step(.5,fract(uv.x*14.))*3.14); alb=mix(vec3(.16,.1,.05),vec3(.36,.25,.13),.5+.5*tr)*(.7+.4*vn(uv*30.)); bump=tr*.012; spec=.1;' }));
    this.grupo.add(new THREE.Mesh(rede, malha), new THREE.Mesh(mergeGeometries(chumbo)!, ferro), balaio);
    this.grupo.add(c, new THREE.Mesh(pecas, mad), new THREE.Mesh(lampe, ferro), concha, vi, this.chama);
  }
  acender(k: number, brasa: number) { this.vidro.uniforms.uChama.value = this.lata.uniforms.uChama.value = k; this.chama.material.uniforms.uChama.value = k; this.chama.material.uniforms.uBrasa.value = brasa; }
}
