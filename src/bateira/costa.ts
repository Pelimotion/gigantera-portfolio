/**
 * A COSTA: a meia-lua da Praia Central de Balneario Camboriu, a oeste da rota. Uma funcao so, em TypeScript e em GLSL,
 * para a cidade (onde as torres ficam), o mar (onde ele acaba) e a areia do fim (onde a rede chega).
 * O sul e +z, o norte -z; a linha d'agua fica em costaX(z) e o mar cresce para +x.
 */
import * as THREE from 'three';

export const ZS = 170, ZN = -1850;
/** x da linha d'agua em cada z */
export const costaX = (z: number) => { const t = THREE.MathUtils.clamp((ZS - z) / (ZS - ZN), 0, 1); return -150 - 175 * Math.pow(Math.sin(Math.PI * t), 0.7); };
/** angulo da orla em z: as torres olham para o mar */
export const giroOrla = (z: number) => Math.atan2(costaX(z + 2) - costaX(z - 2), 4);
/** inclinacao da praia (metro de altura por metro para dentro) e altura do calcadao */
export const RAMPA = 0.055, CALCADAO = 3.2;
/** altura da areia: abaixo da agua no mar, sobe ate o calcadao */
export const alturaAreia = (x: number, z: number) => THREE.MathUtils.clamp((costaX(z) - x) * RAMPA, -2.2, CALCADAO) - 0.04;

/** so a linha d'agua: serve ao shader de vertice, que nao tem ruido */
export const COSTA_X = /* glsl */ `
float costaX(float z){ float t=clamp((${ZS.toFixed(1)}-z)/${(ZS - ZN).toFixed(1)},0.,1.); return -150.-175.*pow(sin(3.14159265*t),.7); }
`;
/** linha d'agua, altura e cor da areia (pede RUIDO antes) */
export const COSTA_GLSL = COSTA_X + /* glsl */ `
float alturaAreia(vec2 p){ return clamp((costaX(p.y)-p.x)*${RAMPA},-2.2,${CALCADAO.toFixed(1)})-.04; }
/** areia, seca ou molhada: graos, manchas e o escuro da agua */
vec3 areiaCor(vec2 p,float molhada){ float g=fbm(p*.9),f=vn(p*19.),m=vn(p*.08); vec3 s=vec3(.64,.58,.49)*(.82+.28*g)*(.92+.12*f)*(.9+.15*m); return mix(s,s*vec3(.42,.44,.48),molhada); }
`;
