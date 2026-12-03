/** ESPINHACO em pontos: a forma da escultura, lida de um binario compacto, e a onda de nado. */
import * as THREE from 'three';
import { movel } from './comum';
import { baixar } from './robustez';

export async function carregarEspinhaco(url: string, prog: (f: number) => void): Promise<THREE.BufferGeometry> {
  const buf = await baixar(url, prog, 400032);
  const h = new Uint32Array(buf, 0, 8);
  if (h[0] !== 0x43525330) throw new Error('espinhaco.bin invalido');
  const [, nv, ni, isz, np] = h, pad = (n: number) => (n + 3) & ~3;
  // o formato admite malha antes dos pontos; a copia publicada so tem pontos
  const o = 32 + pad(nv * 8) + pad(nv * 4) + pad(nv * 4) + pad(ni * isz);
  const ib = new THREE.InterleavedBuffer(new Int16Array(buf, o, np * 4), 4), pontos = new THREE.BufferGeometry();
  pontos.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0, true));
  pontos.setAttribute('aR', new THREE.InterleavedBufferAttribute(ib, 1, 3, true));
  pontos.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400);
  if (movel) pontos.setDrawRange(0, 24000);
  return pontos;
}

/** onda de nado, comum a malha e aos pontos */
export const NADO = /* glsl */ `
uniform float uFase,uAmp,uOnda,uCurvaX,uCurvaY;
void nado(inout vec3 p, inout vec3 n){
  float t=clamp((p.z+1.)*.5,0.,1.);
  float a=uAmp*(.035+.2*t*t), ph=t*uOnda-uFase;
  float da=uAmp*.4*t;
  float g=t-.3;
  float x=a*sin(ph)+uCurvaX*g*abs(g)*1.6;
  float dx=.5*(a*uOnda*cos(ph)+da*sin(ph)+uCurvaX*3.2*abs(g));
  float y=uCurvaY*g*abs(g)*1.6, dy=.5*uCurvaY*3.2*abs(g);
  float th=atan(dx), c=cos(th), s=sin(th);
  p=vec3(p.x*c+x, p.y, p.z-p.x*s);
  n=vec3(n.x*c+n.z*s, n.y, n.z*c-n.x*s);
  float tv=atan(dy); float c2=cos(tv), s2=sin(tv);
  p=vec3(p.x, p.y*c2+y, p.z-p.y*s2);
  n=vec3(n.x, n.y*c2+n.z*s2, n.z*c2-n.y*s2);
}`;
