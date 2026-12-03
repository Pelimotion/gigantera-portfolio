import * as THREE from 'three';

/**
 * Malha do Espinhaço pronta para receber material: atributos em float, centrada e de pé.
 * As normais vêm do arquivo. Recalcular com computeVertexNormals sobre o atributo de 8 bits do GLB arredonda
 * tudo para zero, e a escultura fica preta sob qualquer luz.
 * Modelos: espinhaco.glb (original, 2 milhões de triângulos), -medio (400 mil) e -leve (160 mil), mesma forma.
 */
export function malhaDoEspinhaco(cena: THREE.Object3D): THREE.BufferGeometry | null {
  let m: THREE.Mesh | null = null;
  cena.updateMatrixWorld(true);
  cena.traverse((o) => { if ((o as THREE.Mesh).isMesh && !m) m = o as THREE.Mesh; });
  if (!m) return null;
  const orig = (m as THREE.Mesh).geometry, g = new THREE.BufferGeometry();
  for (const [nome, n] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
    const a = orig.getAttribute(nome); if (!a) continue;
    const f = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) { f[i * n] = a.getX(i); f[i * n + 1] = a.getY(i); if (n === 3) f[i * n + 2] = a.getZ(i); }
    g.setAttribute(nome, new THREE.BufferAttribute(f, n));
  }
  g.setIndex(orig.getIndex());
  g.applyMatrix4((m as THREE.Mesh).matrixWorld);
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  g.center();
  // -90 graus em Z: a coluna fica ereta, com o crânio para cima
  g.rotateZ(-Math.PI / 2);
  return g;
}
