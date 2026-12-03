/** Uniforms e trechos GLSL compartilhados por todo o mundo. */
import * as THREE from 'three';

export const G = {
  uT: { value: 0 },
  uNevoa: { value: new THREE.Color(0x34505f) },
  uDens: { value: 0.016 },
  uGrave: { value: 0 },
  uLuz: { value: new THREE.Color(0xffffff) },
  uCamera: { value: new THREE.Vector3() },
  uPeixe: { value: new THREE.Vector3() },
  uPx: { value: 1 },
  uAltura: { value: 900 }
};

export const RUIDO = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float h31(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
export const NEVOA = /* glsl */ `
uniform vec3 uNevoa; uniform float uDens;
float fatorNevoa(float d){ return 1.0-exp(-d*d*uDens*uDens); }
`;

export function sh(
  vertexShader: string, fragmentShader: string,
  uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}
) {
  return new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...G, ...uniforms }, ...extra });
}

export const lerp = THREE.MathUtils.lerp;
export const clamp = THREE.MathUtils.clamp;
export const suave = THREE.MathUtils.smoothstep;
export const amortece = THREE.MathUtils.damp;

let semente = 20261202;
export const rnd = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; };
export const entre = (a: number, b: number) => a + rnd() * (b - a);

export const movel = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
export const calmo = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
