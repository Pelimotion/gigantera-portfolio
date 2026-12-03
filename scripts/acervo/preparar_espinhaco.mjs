// Deriva do espinhaco.glb (2M triangulos) uma malha leve para o CORSO, com eixo do corpo em Z,
// mais 50 mil pontos amostrados da mesma superficie. Formato binario proprio, ver src/nucleo/espinhaco.ts (hoje o .bin do site guarda so os pontos; confira o formato antes de regerar).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';

const TRIS = Number(process.argv[2] || 90000);
const PONTOS = 50000;
const raw = fs.readFileSync('public/models/espinhaco.glb');
const jl = raw.readUInt32LE(12);
const j = JSON.parse(raw.subarray(20, 20 + jl).toString());
const bin = raw.subarray(20 + jl + 8);
await MeshoptDecoder.ready; await MeshoptSimplifier.ready;

function view(i) {
  const bv = j.bufferViews[i]; const x = bv.extensions?.EXT_meshopt_compression;
  if (!x) return { data: bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength), stride: bv.byteStride };
  const out = new Uint8Array(x.count * x.byteStride);
  MeshoptDecoder.decodeGltfBuffer(out, x.count, x.byteStride, bin.subarray(x.byteOffset || 0, (x.byteOffset || 0) + x.byteLength), x.mode, x.filter);
  return { data: out, stride: x.byteStride };
}
function accessor(i) {
  const a = j.accessors[i]; const v = view(a.bufferView);
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type];
  const T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType];
  const st = v.stride || n * T.BYTES_PER_ELEMENT; const out = new T(a.count * n);
  const dv = new DataView(v.data.buffer, v.data.byteOffset + (a.byteOffset || 0));
  const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[get](k * st + c * T.BYTES_PER_ELEMENT, true);
  return { data: out, a };
}
const prim = j.meshes[0].primitives[0];
const pos = accessor(prim.attributes.POSITION).data;
const nor = accessor(prim.attributes.NORMAL); const uv = accessor(prim.attributes.TEXCOORD_0);
const idx = new Uint32Array(accessor(prim.indices).data);
console.log('normal', nor.a, 'uv', uv.a);
const nScale = nor.a.normalized ? { 5120: 127, 5122: 32767 }[nor.a.componentType] : 1;
const uScale = uv.a.normalized ? { 5121: 255, 5123: 65535, 5122: 32767, 5120: 127 }[uv.a.componentType] : 1;
const matTex = j.materials[0].normalTexture; console.log('texinfo', JSON.stringify(j.materials[0]));

let [simp, err] = MeshoptSimplifier.simplifyWithAttributes
  ? (() => { const at = new Float32Array(pos.length / 3 * 5); for (let i = 0; i < pos.length / 3; i++) { at[i*5]=nor.data[i*3]/nScale; at[i*5+1]=nor.data[i*3+1]/nScale; at[i*5+2]=nor.data[i*3+2]/nScale; at[i*5+3]=uv.data[i*2]/uScale; at[i*5+4]=uv.data[i*2+1]/uScale; }
    return MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, at, 5, [0.35,0.35,0.35,0.2,0.2], null, TRIS * 3, 0.05, ['Permissive']); })()
  : MeshoptSimplifier.simplify(idx, pos, 3, TRIS * 3, 0.05);
console.log('tris', simp.length / 3, 'erro', err);
if (simp.length > TRIS * 3 * 1.6) { [simp, err] = MeshoptSimplifier.simplifySloppy(idx, pos, 3, null, TRIS * 3, 0.05); console.log('sloppy', simp.length / 3, err); }

const mapa = new Map(); const ordem = [];
const ind = new Uint32Array(simp.length);
for (let i = 0; i < simp.length; i++) { const v = simp[i]; let k = mapa.get(v); if (k === undefined) { k = ordem.length; mapa.set(v, k); ordem.push(v); } ind[i] = k; }
const E = 1 / 0.489349365; // meio comprimento = 1
// eixo: x do glb vira z (cabeca em -z definida por SINAL), rotacao propria para nao espelhar
const S = Number(process.env.SINAL || 1);
const P = (v) => { const x = pos[v*3]*E, y = pos[v*3+1]*E, z = pos[v*3+2]*E; return S > 0 ? [z, y, -x] : [-z, y, x]; };
const N = (v) => { const x = nor.data[v*3]/nScale, y = nor.data[v*3+1]/nScale, z = nor.data[v*3+2]/nScale; return S > 0 ? [z, y, -x] : [-z, y, x]; };
const nv = ordem.length; const u32 = nv > 65535;
const p16 = new Int16Array(nv * 4), n8 = new Int8Array(nv * 4), t16 = new Uint16Array(nv * 2);
for (let i = 0; i < nv; i++) { const v = ordem[i]; const p = P(v), n = N(v); const l = Math.hypot(...n) || 1;
  for (let c = 0; c < 3; c++) { p16[i*4+c] = Math.round(Math.max(-1, Math.min(1, p[c])) * 32767); n8[i*4+c] = Math.round(n[c] / l * 127); }
  t16[i*2] = Math.round(Math.max(0, Math.min(1, uv.data[v*2]/uScale)) * 65535); t16[i*2+1] = Math.round(Math.max(0, Math.min(1, uv.data[v*2+1]/uScale)) * 65535); }
// pontos por area
const nt = idx.length / 3; const cdf = new Float64Array(nt); let soma = 0;
for (let t = 0; t < nt; t++) { const a = idx[t*3]*3, b = idx[t*3+1]*3, c = idx[t*3+2]*3;
  const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2];
  soma += Math.hypot(uy*vz-uz*vy, uz*vx-ux*vz, ux*vy-uy*vx); cdf[t] = soma; }
let sem = 7; const rnd = () => { sem = (sem * 1664525 + 1013904223) >>> 0; return sem / 4294967296; };
const pt = new Int16Array(PONTOS * 4);
for (let i = 0; i < PONTOS; i++) { const alvo = rnd() * soma; let lo = 0, hi = nt - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < alvo) lo = m + 1; else hi = m; }
  let r1 = rnd(), r2 = rnd(); if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
  const A = P(idx[lo*3]), B = P(idx[lo*3+1]), C = P(idx[lo*3+2]);
  for (let c = 0; c < 3; c++) pt[i*4+c] = Math.round((A[c] + (B[c]-A[c])*r1 + (C[c]-A[c])*r2) * 32767);
  pt[i*4+3] = Math.round(rnd() * 32767); }
const indices = u32 ? ind : new Uint16Array(ind);
const head = new Uint32Array([0x43525330, nv, indices.length, u32 ? 4 : 2, PONTOS, 0, 0, 0]);
const pad = (b) => { const r = b.byteLength % 4; return r ? Buffer.concat([b, Buffer.alloc(4 - r)]) : b; };
const B = (t) => pad(Buffer.from(t.buffer, t.byteOffset, t.byteLength));
fs.writeFileSync('public/bateira/espinhaco.bin', Buffer.concat([B(head), B(p16), B(n8), B(t16), B(indices), B(pt)]));
console.log('vertices', nv, 'u32', u32, 'bytes', fs.statSync('public/bateira/espinhaco.bin').size);
for (const [i, nome] of [[0,'cor'],[2,'normal']]) { const im = j.images[j.textures[i === 0 ? j.materials[0].pbrMetallicRoughness.baseColorTexture.index : j.materials[0].normalTexture.index].source]; const bv = j.bufferViews[im.bufferView]; const tmp = `/tmp/esp_${nome}.jpg`; fs.writeFileSync(tmp, bin.subarray(bv.byteOffset || 0, (bv.byteOffset||0) + bv.byteLength));
  execFileSync('ffmpeg', ['-v','error','-y','-i',tmp,'-vf','scale=1024:1024','-q:v','4',`public/bateira/espinhaco-${nome}.jpg`]); }
