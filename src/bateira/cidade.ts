/**
 * A costa a oeste e Balneario Camboriu, mais ou menos como ela e vista do mar, mas abandonada.
 * A Praia Central e uma meia-lua entre dois morros. No sul (onde a noite comeca) a Barra Sul: as torres mais altas,
 * duas gemeas de coroa, a roda-gigante parada e o bondinho que sobe o morro. Depois o paredao continuo da Avenida
 * Atlantica, com a ilhota na frente, o Cristo no morro de tras, e no fim, ao norte, o Pontal.
 * Quase tudo apagado: vidro quebrado, topo comido, esqueletos de obra com grua enferrujada. A luz que a bateira gasta
 * acende janelas ali (fogo de quem mora no escuro, fluorescente que pisca) e faz os esqueletos subirem mais um andar.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { entre, rnd, movel } from '../nucleo/comum';
import { VideoSeguro } from '../nucleo/robustez';
import { L, materia, VAZIO } from './luz';
import { marcos, em, novoPonto } from './rota';
import { TELAO } from './roteiro';
import { Propaganda } from './propaganda';

import { ZS, ZN, costaX, giroOrla } from './costa';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3();
/** anda sobre a orla por comprimento de arco, do sul para o norte */
function aoLongo(passo: number, f: (z: number) => void) { let z = ZS - 30; while (z > ZN + 40) { f(z); const d = (costaX(z - 1) - costaX(z)); z -= passo / Math.sqrt(1 + d * d); } }

/** tipo: 0 torre abandonada, 1 esqueleto de obra (sobe com a luz), 2 marco de coroa. quebrado: topo comido */
interface Torre { x: number; z: number; w: number; d: number; h: number; giro: number; tipo: number; quebrado: number; sem: number; extra: number }

export class Cidade {
  grupo = new THREE.Group();
  /** o paredao de anuncios em volta do telao, aceso de manha junto com o RANCHO */
  readonly propaganda = new Propaganda(L);
  /** topos, destino da luz roubada */
  janelas: THREE.Vector3[] = [];
  /** a faixa de areia escura vista do mar: some quando a noite chega na praia de verdade (praia.ts) */
  orla!: THREE.Mesh;
  private telao: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; private video: VideoSeguro | null = null; private tex: THREE.VideoTexture | null = null;
  constructor() {
    const torres: Torre[] = [];
    const nova = (x: number, z: number, w: number, d: number, h: number, tipo = 0, extra = rnd()) => torres.push({ x, z, w, d, h, giro: giroOrla(z) + entre(-0.05, 0.05), tipo, quebrado: tipo === 0 && rnd() < 0.22 ? 1 : 0, sem: rnd(), extra });
    // ---- marcos da Barra Sul: as gemeas de coroa, a mais alta, e mais duas
    for (const [z, h, w, k] of [[62, 205, 22, 0], [36, 205, 22, 0], [-8, 228, 26, 1], [-170, 190, 24, 1], [-690, 168, 30, 0]] as number[][]) nova(costaX(z) - 52, z, w, w * 0.9, h, 2, k);
    // ---- o paredao: fileiras paralelas a orla, a da frente mais alta e mais densa; no sul tudo cresce
    const filas = movel ? [[50, 30, 58, 100], [92, 38, 44, 88], [150, 44, 32, 70], [225, 56, 18, 46]] : [[50, 27, 58, 100], [92, 33, 44, 92], [150, 38, 34, 76], [225, 44, 22, 54], [300, 52, 12, 34]];
    for (const [rec, passo, base, faixa] of filas) aoLongo(passo, (z) => {
      if (rnd() < 0.1) return; const t = (ZS - z) / (ZS - ZN), sul = 1 + 0.45 * Math.exp(-t * 9) + 0.15 * Math.exp(-Math.pow((t - 0.55) / 0.12, 2));
      const x = costaX(z) - rec - entre(0, 14), h = (base + Math.pow(rnd(), 1.4) * faixa) * sul; if (torres.some((o) => Math.hypot(o.x - x, o.z - z) < 26)) return;
      nova(x, z, entre(17, 27), entre(16, 24), h, rec < 200 && h > 45 && rnd() < 0.16 ? 1 : 0);
    });
    // ---- torres
    const n = torres.length, g = new THREE.BoxGeometry(1, 1, 1, 3, 16, 3).translate(0, 0.5, 0);
    const aT = new Float32Array(n * 4);
    const predios = new THREE.InstancedMesh(g, materia({
      cabeca: 'varying vec3 vE; varying float vG; varying vec4 vT;',
      vert: `vT=aT; float gr=1.; if(aT.x>.5&&aT.x<1.5){ float th=aT.w*.8; gr=smoothstep(th,th+.22,uCid*1.06+.05); }
        float corte=1.-aT.y*(.05+.16*h21(floor(position.xz*3.+.5)+aT.z*31.)); p.y=min(p.y,corte); p.y*=mix(.12,1.,gr); vG=gr; vE=p*vec3(length(im[0].xyz),length(im[1].xyz),length(im[2].xyz));`,
      uniforms: { uCid: L.uCidade }, semBruma: true,
      cor: `float tipo=vT.x, sem=vT.z; float pe=step(abs(n.y),.5); float lado=abs(n.x)>.5?vE.z:vE.x;
        float fl=tipo>1.5?2.9:3.1, cw=tipo>1.5?2.3:3.4; vec2 q=vec2(lado/cw,vE.y/fl); vec2 id=floor(q),f=fract(q);
        float jan=step(.1,f.x)*step(f.x,.9)*step(.26,f.y)*step(f.y,.94)*pe; float laje=smoothstep(.2,.06,f.y)*pe; float r=h21(id+floor(sem*400.));
        float c1=fbm(vec2(lado*.12,vE.y*.03)+sem*20.); float esc=smoothstep(.5,.85,fbm(vec2(lado*.45+sem*9.,vE.y*.014))); float limo=smoothstep(14.,0.,vE.y)*.5;
        vec3 conc=mix(vec3(.1,.1,.105),vec3(.2,.19,.18),c1)*(1.-.6*esc)*(1.-limo); if(tipo>1.5) conc=mix(conc,vec3(.22,.24,.27),.55);
        float semVidro=step(.62,fract(r*7.)); alb=mix(conc,mix(vec3(.02,.025,.032),vec3(.004),semVidro),jan); alb=mix(alb,conc*1.55,laje); spec=mix(.05,.7,jan*(1.-semVidro));
        if(tipo>.5&&tipo<1.5){ float pil=step(f.x,.1)+step(.9,f.x); alfa=max(max(pil,step(f.y,.18)),1.-pe); alb=conc*.85; spec=.04; jan=0.; }
        // quem mora no escuro se junta: as janelas acesas vem em bolsoes, e ha andares inteiros mortos
        float bolsao=smoothstep(.35,.8,vn(vec2(id.x*.3+sem*40.,id.y*.16+sem*13.))); float morto=step(.3,h21(vec2(id.y,floor(sem*91.))));
        float quer=(.006+.34*uCidade)*(.25+1.9*bolsao)*morto*(1.-step(.5,tipo)*step(tipo,1.5)); float ac=step(1.-quer,r)*jan;
        float fogo=step(.2,fract(r*13.)); float pis=mix(step(.14,h21(vec2(floor(uT*(1.4+r*6.)),r*91.))),.66+.34*sin(uT*(5.+r*7.)+r*50.)*sin(uT*2.3+r*20.),fogo);
        vec3 cj=mix(vec3(.62,.8,1.),mix(vec3(1.,.36,.1),vec3(1.,.58,.26),fract(r*31.)),fogo);
        emi=cj*ac*pis*mix(.9,.28+.7*fract(r*71.),fogo)*(1.-uDia*.92);
        float coroa=smoothstep(.0,.012,vL.y-.968)*step(1.5,tipo)*pe; float seg=step(.38,h21(vec2(floor(lado/5.),sem*17.))); float neon=seg*(.55+.45*step(.22,h21(vec2(floor(uT*3.+sem*9.),floor(lado/5.)))));
        emi+=mix(vec3(.3,.6,1.),vec3(1.,.2,.1),step(.5,vT.w))*coroa*neon*(.2+1.3*uCidade)*(1.-uDia);`
    }), n);
    predios.material.vertexShader = predios.material.vertexShader.replace('uniform float uT,uGrave;', 'uniform float uT,uGrave,uCid; attribute vec4 aT;');
    torres.forEach((o, k) => {
      predios.setMatrixAt(k, M.compose(V.set(o.x, 0.5, o.z), Q.setFromAxisAngle(E, o.giro), S.set(o.d, o.h, o.w)));
      aT.set([o.tipo, o.quebrado, o.sem, o.extra], k * 4);
      if (o.h > 40 && o.tipo !== 1) for (let j = 0; j < 3; j++) this.janelas.push(new THREE.Vector3(o.x + o.d * 0.5 + 1, entre(8, o.h * (o.quebrado ? 0.8 : 0.95)), o.z + entre(-o.w, o.w) * 0.4));
    });
    g.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 4)); predios.frustumCulled = false;

    // ---- coroas pontudas das gemeas e da mais alta; gruas paradas nos esqueletos
    const marcosT = torres.filter((o) => o.tipo === 2), coroas = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0), materia({ semBruma: true, cor: 'alb=vec3(.16,.17,.19)*(.7+.4*vn(l.xy*9.)); spec=.5; emi=vec3(1.,.15,.08)*smoothstep(.93,.97,l.y)*(.5+.5*step(.5,fract(uT*.5)))*(1.-uDia);' }), marcosT.length);
    marcosT.forEach((o, k) => coroas.setMatrixAt(k, M.compose(V.set(o.x, o.h, o.z), Q.setFromAxisAngle(E, o.giro), S.set(o.d * 0.55, o.h * 0.16, o.w * 0.55)))); coroas.frustumCulled = false;
    const obras = torres.filter((o) => o.tipo === 1 && o.h > 70).slice(0, 7), aG = new Float32Array(Math.max(1, obras.length) * 4);
    const gGrua = mergeGeometries([new THREE.BoxGeometry(1.8, 30, 1.8).translate(0, 15, 0), new THREE.BoxGeometry(46, 1.5, 1.5).translate(17, 30.5, 0), new THREE.BoxGeometry(3, 3, 3).translate(-9, 29, 0), new THREE.BoxGeometry(2.4, 2.4, 2.4).translate(0, 28, 1.8), new THREE.CylinderGeometry(0.15, 0.15, 20, 4).translate(34, 21, 0)].map((x) => x.toNonIndexed()))!;
    const gruas = new THREE.InstancedMesh(gGrua, materia({ semBruma: true, cabeca: 'varying vec4 vT;', vert: 'vT=aT;', vertMundo: 'float th=aT.y*.8; float gr=smoothstep(th,th+.22,uCid*1.06+.05); wp.y-=aT.x*(1.-mix(.12,1.,gr));', uniforms: { uCid: L.uCidade }, cor: 'alb=mix(vec3(.2,.08,.03),vec3(.32,.22,.08),vn(l.xy*.3))*(.6+.5*vn(l.xz*2.)); spec=.3; emi=vec3(1.,.12,.06)*step(38.,l.x)*step(29.,l.y)*step(.5,fract(uT*.4+vT.y*3.))*(1.-uDia);' }), Math.max(1, obras.length));
    gruas.material.vertexShader = gruas.material.vertexShader.replace('uniform float uT,uGrave;', 'uniform float uT,uGrave,uCid; attribute vec4 aT;');
    obras.forEach((o, k) => { gruas.setMatrixAt(k, M.compose(V.set(o.x, o.h, o.z), Q.setFromAxisAngle(E, entre(0, 6.28)), S.set(1, 1, 1))); aG.set([o.h, o.extra, 0, 0], k * 4); }); gGrua.setAttribute('aT', new THREE.InstancedBufferAttribute(aG, 4)); gruas.count = obras.length; gruas.frustumCulled = false;

    // ---- luz de aviacao no topo das altas: vermelha, piscando, algumas mortas
    const av: number[] = []; for (const o of torres) if (o.h > 95 && o.tipo !== 1) av.push(o.x, o.h * (o.quebrado ? 0.8 : 1) + (o.tipo === 2 ? o.h * 0.16 : 0.5), o.z);
    const aviacao = pontos(new Float32Array(av), 'uniform float uT,uDia; varying float vA,vF; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.08,.04)*exp(-d*4.)*1.6*vA*smoothstep(1.,.5,d)*(1.-uDia),1.); }', 3.2, 'vA=step(.3,f)*step(.5,fract(uT*.55+f*7.));');

    // ---- areia da meia-lua e calcadao com postes (quase todos mortos)
    const NZ = 160, ag = new THREE.PlaneGeometry(1, 1, 3, NZ), ap = ag.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < ap.count; k++) { const a = ap.getX(k) + 0.5, b = ap.getY(k) + 0.5, z = THREE.MathUtils.lerp(ZS + 60, ZN - 60, b), c = costaX(z); ap.setXYZ(k, c + 6 - a * 62, 0.1 + a * a * 1.6, z); } ag.computeVertexNormals();
    const areia = new THREE.Mesh(ag, materia({ lado: THREE.DoubleSide, semBruma: true, cor: 'alb=vec3(.07,.064,.056)*(.6+.6*fbm(w.xz*.1)); emi=vec3(1.,.55,.25)*uCidade*.025*(1.-uDia)*smoothstep(.6,1.,fbm(w.xz*.02));' }));
    this.orla = areia;
    const pp: number[] = []; aoLongo(13, (z) => pp.push(costaX(z) - 48, 8, z)); const postes = pontos(new Float32Array(pp), 'uniform float uDia; varying float vA,vF; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(mix(vec3(1.,.58,.24),vec3(.75,.9,1.),step(.86,vF))*(exp(-d*5.)*1.2)*vA*smoothstep(1.,.6,d)*(1.-uDia),1.); }', 3.6,
      'vA=smoothstep(f*.7,f*.7+.15,uCidade*.9+.05)*step(.55,fract(f*13.))*mix(1.,step(.2,fract(sin(floor(uT*(2.+f*6.))*91.7+f*30.)*43.)),step(.8,fract(f*29.)));');

    // ---- os morros: o do sul com o bondinho, o do norte (Pontal), a serra de tras e o morro do Cristo
    const morro = (cx: number, cz: number, rx: number, rz: number, H: number, sem: number) => { const m = new THREE.PlaneGeometry(rx * 2, rz * 2, 56, 56).rotateX(-Math.PI / 2), p = m.attributes.position as THREE.BufferAttribute; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), d = (x / rx) ** 2 + (z / rz) ** 2, ru = 0.75 + 0.3 * Math.sin(x * 0.031 + sem) * Math.sin(z * 0.027 + sem * 2) + 0.12 * Math.sin(x * 0.11 + z * 0.07 + sem); p.setY(k, H * Math.pow(Math.max(0, 1 - d), 1.2) * ru - 8); } m.computeVertexNormals(); return m.translate(cx, 0, cz); };
    const mato = materia({ semBruma: true, cor: 'float t=fbm(w.xz*.05)*.6+fbm(w.xz*.3)*.4; alb=mix(vec3(.012,.02,.016),vec3(.035,.05,.032),t); alb=mix(alb,vec3(.06,.055,.05),smoothstep(6.,0.,w.y)*.7); spec=.05;' });
    const sul = morro(-330, 360, 250, 240, 165, 1), norte = morro(-310, -2010, 250, 230, 115, 4), ilhota = morro(-208, -760, 26, 19, 17, 7), cristoM = morro(-610, -1180, 120, 110, 150, 9);
    const morros = new THREE.Mesh(mergeGeometries([sul, norte, ilhota, cristoM])!, mato);
    const mg = new THREE.PlaneGeometry(2600, 1, 260, 10), mp = mg.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < mp.count; k++) { const u = mp.getX(k), v = mp.getY(k) + 0.5; const h = 50 + 55 * (Math.sin(u * 0.006) * 0.5 + 0.5) + 26 * Math.sin(u * 0.017 + 2) + 10 * Math.sin(u * 0.05) + 4 * Math.sin(u * 0.13); mp.setXYZ(k, u, v * Math.max(14, h), -v * 160); }
    mg.computeVertexNormals();
    const serra = new THREE.Mesh(mg, materia({ lado: THREE.DoubleSide, semBruma: true, cor: 'float t=fbm(w.zy*.06)*.6+fbm(w.zy*.4)*.4; alb=mix(vec3(.01,.017,.014),vec3(.026,.04,.028),t);' }));
    serra.rotation.y = Math.PI / 2; serra.position.set(-720, 0, -800); serra.frustumCulled = false;

    // ---- a roda-gigante da Barra Sul, parada; e o bondinho que sobe o morro do sul, com as cabines penduradas
    const ferro = materia({ semBruma: true, lado: THREE.DoubleSide, cor: 'alb=mix(vec3(.16,.16,.17),vec3(.22,.1,.05),smoothstep(.4,.8,vn(l.xy*.2)))*(.6+.4*vn(l.xz*3.)); spec=.4;' });
    const RODA = 31, roda: THREE.BufferGeometry[] = [new THREE.TorusGeometry(RODA, 0.55, 5, 80), new THREE.TorusGeometry(RODA - 2.2, 0.3, 4, 80), new THREE.CylinderGeometry(2, 2, 5, 12).rotateX(Math.PI / 2)];
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; roda.push(new THREE.BoxGeometry(RODA, 0.35, 0.35).translate(RODA / 2, 0, 0).rotateZ(a)); const gx = Math.cos(a) * RODA, gy = Math.sin(a) * RODA; roda.push(new THREE.BoxGeometry(2.6, 2.4, 2.4).translate(gx, gy - 2.2, 0)); }
    for (const l of [-1, 1]) for (const zz of [-5, 5]) roda.push(new THREE.BoxGeometry(1.2, 40, 1.2).translate(0, -20, 0).rotateZ(l * 0.32).translate(0, 0, zz));
    const rg = mergeGeometries(roda.map((x) => x.toNonIndexed()))!; rg.rotateY(Math.PI / 2).translate(-195, RODA + 6, 120);
    const rodaLuz: number[] = []; for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2; rodaLuz.push(-195, RODA + 6 + Math.sin(a) * RODA, 120 + Math.cos(a) * RODA); }
    const luzRoda = pontos(new Float32Array(rodaLuz), 'uniform float uDia; varying float vA,vF; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(mix(vec3(1.,.2,.6),vec3(.3,.7,1.),step(.5,vF))*exp(-d*4.)*1.3*vA*smoothstep(1.,.5,d)*(1.-uDia),1.); }', 2.2, 'vA=step(.55,fract(f*17.))*(.15+.85*uCidade)*step(.25,fract(sin(floor(uT*3.+f*9.))*43.1+f));');
    const base = new THREE.Vector3(-212, 12, 160), topo = new THREE.Vector3(-330, 160, 360), cabo: THREE.BufferGeometry[] = [];
    for (const lz of [-2.5, 2.5]) { const pts: THREE.Vector3[] = []; for (let k = 0; k <= 20; k++) { const t = k / 20; pts.push(new THREE.Vector3().lerpVectors(base, topo, t).add(new THREE.Vector3(0, -Math.sin(t * Math.PI) * 9, lz))); } cabo.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.22, 3).toNonIndexed()); }
    for (const t of [0.3, 0.62]) { const p = new THREE.Vector3().lerpVectors(base, topo, t), hh = p.y - 10 * t; cabo.push(new THREE.BoxGeometry(2, hh, 2).translate(p.x, p.y - hh / 2 - 4, p.z).toNonIndexed(), new THREE.BoxGeometry(2, 2, 9).translate(p.x, p.y - 4, p.z).toNonIndexed()); }
    for (const t of [0.16, 0.44, 0.8]) { const p = new THREE.Vector3().lerpVectors(base, topo, t); p.y -= Math.sin(t * Math.PI) * 9 + 4; cabo.push(new THREE.BoxGeometry(3, 3.2, 4).translate(p.x, p.y, p.z + 2.5).toNonIndexed(), new THREE.BoxGeometry(0.3, 4, 0.3).translate(p.x, p.y + 3.5, p.z + 2.5).toNonIndexed()); }
    cabo.push(new THREE.BoxGeometry(18, 10, 14).translate(topo.x - 4, topo.y - 6, topo.z).toNonIndexed());
    const ferragem = new THREE.Mesh(mergeGeometries([rg, ...cabo].map((x) => { if (!x.getAttribute('uv')) x.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(x.getAttribute('position').count * 2), 2)); return x; }))!, ferro);

    // ---- o Cristo no morro de tras: bracos abertos, a lamparina na mao quase sem luz
    const cr = new THREE.Vector3(-610, 150 * 0.75 - 10, -1180), cristoG = mergeGeometries([new THREE.CylinderGeometry(1.6, 3.4, 22, 10).translate(0, 11, 0), new THREE.BoxGeometry(24, 2.2, 2.2).translate(0, 20, 0), new THREE.SphereGeometry(1.9, 10, 8).translate(0, 24.5, 0), new THREE.BoxGeometry(6, 5, 6).translate(0, -2, 0)].map((x) => x.toNonIndexed()))!.translate(cr.x, cr.y, cr.z);
    const cristo = new THREE.Mesh(cristoG, materia({ semBruma: true, cor: 'alb=vec3(.3,.3,.32)*(.6+.4*vn(l.xy*.5)); spec=.2; float ci=.5+.5*sin(uT*.21); emi=mix(vec3(.2,.35,1.),vec3(1.,.3,.5),ci)*.09*(.3+uCidade)*step(.3,fract(sin(floor(uT*1.3))*43.7))*(1.-uDia);' }));
    const brilhoCristo = pontos(new Float32Array([cr.x + 12, cr.y + 21, cr.z]), 'uniform float uDia; varying float vA,vF; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(1.,.8,.5)*exp(-d*3.)*vA*smoothstep(1.,.5,d)*(1.-uDia),1.); }', 9, 'vA=.25+.35*uCidade+.1*sin(uT*7.);');

    // ---- a festa: feixes que varrem o ceu no tempo da musica, de um ponto da areia
    const nf = 9, fp: number[] = [];
    for (let k = 0; k < nf; k++) fp.push(-0.5, 0, k, 0.5, 0, k, 0.5, 1, k, -0.5, 0, k, 0.5, 1, k, -0.5, 1, k);
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3));
    const fx = costaX(-600) - 30;
    const festa = new THREE.Mesh(fg, new THREE.ShaderMaterial({ uniforms: { ...L }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `uniform float uT,uGrave; varying vec2 vU; varying float vK; void main(){ vU=position.xy; vK=position.z; vec3 b=vec3(${fx.toFixed(1)},14.,-600.+(position.z-4.)*3.); float a=sin(uT*(.5+.07*vK)+vK*1.7)*.75, e=.5+.3*sin(uT*.31+vK*2.3); vec3 d=normalize(vec3(.25+.2*sin(uT*.2+vK),e,sin(a)*1.2)); vec3 w=b+d*position.y*420.; vec3 l=normalize(cross(d,cameraPosition-w)); w+=l*position.x*(1.+position.y*9.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      fragmentShader: 'uniform float uGrave,uCidade,uDia,uT; varying vec2 vU; varying float vK; void main(){ float x=max(0.,1.-abs(vU.x)*2.); vec3 c=mod(vK,3.)<1.?vec3(.15,1.,.45):(mod(vK,3.)<2.?vec3(1.,.15,.6):vec3(.2,.5,1.)); float liga=step(.25,fract(uT*.5+vK*.37))*step(.3,fract(vK*.618)); gl_FragColor=vec4(c*x*x*pow(max(0.,1.-vU.y),1.6)*(.04+.5*uGrave*uGrave)*liga*smoothstep(.03,.4,uCidade)*(1.-uDia),1.); }' }));
    festa.frustumCulled = false;
    // ---- telao do fim, na areia
    this.telao = new THREE.Mesh(new THREE.PlaneGeometry(30, 53.3), new THREE.ShaderMaterial({ uniforms: { ...L, uMapa: { value: VAZIO.negro as THREE.Texture }, uLiga: { value: 0 }, uAnuncio: { value: 0 } }, transparent: true,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform sampler2D uMapa; uniform float uLiga,uDia,uAnuncio; varying vec2 vUv; void main(){ vec2 g=vUv*vec2(160.,284.); vec2 f=fract(g)-.5; float p=smoothstep(.62,.3,length(f)); vec3 c=pow(texture2D(uMapa,(floor(g)+.5)/vec2(160.,284.)).rgb,vec3(2.2)); gl_FragColor=vec4(c*(.55+p)*1.25*uLiga*mix(1.-uDia,1.6,uAnuncio),uLiga); }' }));
    const q = em(marcos[marcos.length - 1], novoPonto()), zt = q.p.z - 62; this.telao.position.set(costaX(zt) - 22, 34, zt); this.telao.rotation.y = Math.PI / 2 - 0.25; this.telao.visible = false; this.telao.renderOrder = 1;
    for (const o of [morros, serra, areia, predios, ferragem, cristo]) o.frustumCulled = false;
    this.grupo.add(serra, morros, areia, predios, coroas, gruas, ferragem, cristo, aviacao, postes, luzRoda, brilhoCristo, festa, this.telao, this.propaganda.grupo);
    this.propaganda.seguir(this.telao);
  }
  /** o telao vai para a frente da praia do arrastao, de frente para quem esta na areia */
  moverTelao(p: THREE.Vector3, olha: THREE.Vector3, escala: number) { this.telao.position.copy(p); this.telao.scale.setScalar(escala); this.telao.rotation.set(0, Math.atan2(olha.x - p.x, olha.z - p.z), 0); this.propaganda.seguir(this.telao); }
  /** onde o telao esta (para a camera do registro olhar a cidade) */
  get telaoPos() { return this.telao.position; }
  private placa: THREE.CanvasTexture | null = null;
  /**
   * de manha o telao para de passar o video e passa o anuncio. O rancho de pesca virou nome de condominio, a tarrafa
   * virou logotipo, e "ultimas unidades" vale para os apartamentos e para quem puxava a rede.
   */
  anuncio(on: boolean) {
    const u = this.telao.material.uniforms;
    this.propaganda.ligar(on);
    if (!on) { u.uAnuncio.value = 0; return; }
    if (!this.placa) this.placa = new THREE.CanvasTexture(desenharAnuncio());
    this.ligarTelao(false); this.telao.visible = true; u.uMapa.value = this.placa; u.uAnuncio.value = 1;
  }
  ligarTelao(on: boolean) {
    if (on && !this.video) { this.video = new VideoSeguro([TELAO], () => {}); const t = this.tex = new THREE.VideoTexture(this.video.el); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; this.telao.material.uniforms.uMapa.value = t; }
    this.video?.pausar(!on); this.telao.visible = on;
    if (!on && this.video) { this.video.encerrar(); this.video = null; this.tex?.dispose(); this.tex = null; this.telao.material.uniforms.uMapa.value = VAZIO.negro; }
    if (on) this.telao.material.uniforms.uAnuncio.value = 0;
  }
  atualizar(dt: number, forca: number) { const u = this.telao.material.uniforms; u.uLiga.value = THREE.MathUtils.damp(u.uLiga.value, Math.max(forca, u.uAnuncio.value), u.uAnuncio.value > 0.5 ? 0.6 : 1.6, dt); this.video?.vigiar(dt); this.propaganda.atualizar(dt); }
}

/** pontos de luz da cidade: f e um acaso por ponto; corpo decide vA (quanto acende) */
function pontos(p: Float32Array, frag: string, tam: number, corpo: string) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...L }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uAltura,uCidade,uDia,uT; varying float vA,vF; void main(){ vec4 mv=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; float f=fract(sin(dot(position.xz,vec2(7.1,3.7)))*43758.); vF=f; ${corpo} vA*=(1.-uDia); gl_PointSize=clamp(uAltura*${tam.toFixed(2)}/max(1.,-mv.z),1.5,14.); }`,
    fragmentShader: frag }));
  m.frustumCulled = false; return m;
}

/** o anuncio do lancamento, em 9:16, com a gramatica de todo anuncio de frente-mar */
function desenharAnuncio() {
  const W = 576, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); if (!x) return c;
  const SERIFA = "'Cormorant Garamond', Garamond, Georgia, serif", OURO = '#e2c27a';
  let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#08162a'); g.addColorStop(0.62, '#13304e'); g.addColorStop(0.86, '#b9774a'); g.addColorStop(1, '#f0b878'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // o mar do anuncio: limpo, sem ninguem
  g = x.createLinearGradient(0, H * 0.8, 0, H); g.addColorStop(0, 'rgba(10,30,50,0)'); g.addColorStop(1, 'rgba(10,30,50,.65)'); x.fillStyle = g; x.fillRect(0, H * 0.8, W, H * 0.2);
  x.fillStyle = 'rgba(255,230,190,.9)'; x.beginPath(); x.arc(W * 0.5, H * 0.86, 44, Math.PI, 0); x.fill();
  // a tarrafa como logotipo: aneis, raios e as chumbadas na borda
  const cx = W / 2, cy = 215, R = 88; x.strokeStyle = OURO; x.lineWidth = 2.2;
  for (const r of [R, R * 0.74, R * 0.5, R * 0.27]) { x.beginPath(); x.arc(cx, cy, r, 0, 6.29); x.stroke(); }
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; x.beginPath(); x.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.stroke(); }
  x.fillStyle = OURO; for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283 + 0.11; x.beginPath(); x.arc(cx + Math.cos(a) * (R + 9), cy + Math.sin(a) * (R + 9), 3.4, 0, 6.29); x.fill(); }
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#f6eedd';
  x.font = `600 118px ${SERIFA}`; espacado(x, 'RANCHO', cx, 420, 14);
  x.fillStyle = OURO; x.font = `500 24px ${SERIFA}`; espacado(x, 'RESIDENCE  CLUB', cx, 462, 9);
  x.fillRect(cx - 40, 500, 80, 1.5);
  x.fillStyle = '#f6eedd'; x.font = `italic 500 50px ${SERIFA}`; x.fillText('Pé na areia.', cx, 584); x.fillText('Vista mar definitiva.', cx, 642);
  x.font = `400 21px ${SERIFA}`; x.fillStyle = 'rgba(246,238,221,.8)'; espacado(x, 'PRAIA CENTRAL  ·  LANÇAMENTO', cx, 700, 4);
  x.fillStyle = OURO; x.fillRect(0, 752, W, 78); x.fillStyle = '#0a1a2e'; x.font = `700 38px ${SERIFA}`; espacado(x, 'ÚLTIMAS UNIDADES', cx, 804, 6);
  return c;
}
function espacado(x: CanvasRenderingContext2D, txt: string, cx: number, y: number, esp: number) {
  const ls = x as unknown as { letterSpacing?: string };
  if (typeof ls.letterSpacing === 'string') { ls.letterSpacing = `${esp}px`; x.fillText(txt, cx + esp / 2, y); ls.letterSpacing = '0px'; return; }
  const w = [...txt].map((ch) => x.measureText(ch).width), tot = w.reduce((a, b) => a + b, 0) + esp * (txt.length - 1); let px = cx - tot / 2; x.textAlign = 'left';
  [...txt].forEach((ch, i) => { x.fillText(ch, px, y); px += w[i] + esp; }); x.textAlign = 'center';
}
