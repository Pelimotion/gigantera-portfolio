/**
 * TODOS OS NOMES NA AREIA. Quem termina a noite escreve o nome; a onda leva, e a praia devolve todos os nomes que
 * ja passaram por ela, acesos em ardentia, com o seu no meio, em brasa.
 *
 * O nome vai para /api/nomes (traco do dedo ou texto) e fica guardado tambem no aparelho: sem rede ou sem banco,
 * a pessoa ainda ve os nomes que ela mesma deixou. Nenhum nome e inventado: com a praia vazia, so aparece o seu.
 * O desenho e um canvas quadrado: vermelho, os outros nomes; verde, o seu. Disposicao em espiral de girassol,
 * do centro para fora, os mais recentes mais perto.
 */
import * as THREE from 'three';

export type Assinatura = { d?: string; s?: string };
type Registro = Assinatura & { i?: string; dia?: string };
export type Mosaico = { tex: THREE.CanvasTexture; lado: number; total: number; semBanco: boolean; nomes: number };

const LOCAL = 'gigantera-nomes', LADO = 2048, OURO = 2.39996323; // angulo de ouro, em radianos

function meus(): Registro[] { try { const v = JSON.parse(localStorage.getItem(LOCAL) || '[]'); return Array.isArray(v) ? v.slice(0, 40) : []; } catch { return []; } }
function guardar(r: Registro) { try { localStorage.setItem(LOCAL, JSON.stringify([r, ...meus()].slice(0, 40))); } catch { /* sem armazenamento: segue */ } }

async function comPrazo(url: string, op: RequestInit, ms: number) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { ...op, signal: c.signal }); } finally { clearTimeout(t); }
}

/**
 * Manda o nome e traz os outros. Tudo junto, em paralelo, com prazo curto: a noite nao espera a rede.
 * Volta a lista (o seu primeiro), o total e se ha banco.
 */
export async function trocarNomes(a: Assinatura | null, enviar = true): Promise<{ lista: Registro[]; total: number; semBanco: boolean }> {
  const dia = new Date().toISOString().slice(0, 10), proprio: Registro | null = a ? { ...a, dia } : null;
  // sem o aceite, o nome nao sai do aparelho nem fica guardado: so aparece agora, no meio dos outros
  const anteriores = meus(); if (proprio && enviar) guardar(proprio);
  let total = 0, semBanco = true, outros: Registro[] = [], id = '';
  const envio = proprio && enviar ? comPrazo('/api/nomes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(a) }, 5000).then((r) => r.json()).catch(() => null) : Promise.resolve(null);
  const busca = comPrazo('/api/nomes', {}, 5000).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [e, g] = await Promise.all([envio, busca]);
  if (e && e.i) { id = e.i; total = e.total || 0; }
  if (g && !g.semBanco) { semBanco = false; outros = (g.nomes || []).filter((x: Registro) => x.i !== id); total = Math.max(total, g.total || 0); }
  // sem banco: os nomes que a propria pessoa deixou em outras noites
  if (semBanco) outros = anteriores;
  return { lista: proprio ? [proprio, ...outros] : outros, total: semBanco ? outros.length + (proprio ? 1 : 0) : Math.max(total, outros.length + (proprio ? 1 : 0)), semBanco };
}

/** os riscos de um traco guardado: lista de [x0, y0, x1, y1...] de 0 a 254 */
function riscos(d: string): number[][] {
  try { const b = atob(d), out: number[][] = []; let k = 0; while (k < b.length) { const n = b.charCodeAt(k++); const r: number[] = []; for (let j = 0; j < n * 2 && k < b.length; j++) r.push(b.charCodeAt(k++)); out.push(r); } return out; } catch { return []; }
}

/** um nome dentro de uma caixa (centro cx, cy; largura w): traco ou texto, inclinado, no canal da cor */
function desenharNome(x: CanvasRenderingContext2D, r: Registro, cx: number, cy: number, w: number, giro: number, cor: string, fonte: string, larg: number) {
  x.save(); x.translate(cx, cy); x.rotate(giro); x.strokeStyle = x.fillStyle = cor; x.lineCap = x.lineJoin = 'round';
  if (r.d) {
    const rs = riscos(r.d); let x0 = 255, y0 = 255, x1 = 0, y1 = 0;
    for (const k of rs) for (let j = 0; j < k.length; j += 2) { x0 = Math.min(x0, k[j]); x1 = Math.max(x1, k[j]); y0 = Math.min(y0, k[j + 1]); y1 = Math.max(y1, k[j + 1]); }
    const bw = Math.max(8, x1 - x0), bh = Math.max(8, y1 - y0), e = Math.min(w / bw, (w * 0.5) / bh); x.lineWidth = Math.max(1, larg * e * 3.2);
    for (const k of rs) { if (k.length < 2) continue; x.beginPath(); x.moveTo((k[0] - (x0 + x1) / 2) * e, (k[1] - (y0 + y1) / 2) * e); for (let j = 2; j < k.length; j += 2) x.lineTo((k[j] - (x0 + x1) / 2) * e, (k[j + 1] - (y0 + y1) / 2) * e); if (k.length === 2) x.lineTo((k[0] - (x0 + x1) / 2) * e + 0.5, (k[1] - (y0 + y1) / 2) * e); x.stroke(); }
  } else if (r.s) {
    let tam = w * 0.42; x.font = `italic 500 ${tam}px ${fonte}`; const m = x.measureText(r.s).width; if (m > w) { tam *= w / m; x.font = `italic 500 ${tam}px ${fonte}`; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(r.s, 0, 0);
  }
  x.restore();
}

/** o nome de quem acabou de escrever, no lugar exato onde foi escrito (o quadrado do nome, de lado q pixels, no centro) */
function desenharProprio(x: CanvasRenderingContext2D, r: Registro, q: number, fonte: string) {
  x.save(); x.translate(LADO / 2 - q / 2, LADO / 2 - q / 2); x.strokeStyle = x.fillStyle = '#00ff00'; x.lineCap = x.lineJoin = 'round'; x.shadowColor = '#00ff00'; x.shadowBlur = q * 0.02;
  // a largura do risco do dedo: 0,13 m num quadrado de 8,5 m
  if (r.d) { x.lineWidth = q * 0.0153; for (const k of riscos(r.d)) { if (k.length < 2) continue; x.beginPath(); x.moveTo((k[0] / 254) * q, (k[1] / 254) * q); for (let j = 2; j < k.length; j += 2) x.lineTo((k[j] / 254) * q, (k[j + 1] / 254) * q); x.stroke(); } }
  else if (r.s) { let tam = (190 / 1024) * q; x.font = `italic 500 ${tam}px ${fonte}`; const w = x.measureText(r.s).width; if (w > q * 0.86) { tam *= (q * 0.86) / w; x.font = `italic 500 ${tam}px ${fonte}`; } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(r.s, q / 2, q / 2); }
  x.restore();
}

/**
 * O mosaico em canvas. lado0: o lado (m) do quadrado do nome de quem acabou de escrever; os outros nomes sao menores
 * e se espalham em volta. Volta a textura e o lado total em metros (para o shader da areia).
 */
export function desenharMosaico(lista: Registro[], lado0: number, fonte: string, total: number, semBanco: boolean, anterior?: THREE.CanvasTexture | null): Mosaico {
  const n = lista.length, celula = lado0 * 0.36; // metros por nome dos outros
  const raio = Math.max(lado0 * 0.8, celula * 0.62 * Math.sqrt(Math.max(1, n - 1)) + celula), lado = Math.min(420, Math.max(lado0 * 3, raio * 2.2));
  const c = (anterior?.image as HTMLCanvasElement) || document.createElement('canvas'); c.width = c.height = LADO; const x = c.getContext('2d');
  const tex = anterior || new THREE.CanvasTexture(c);
  if (x) {
    x.fillStyle = '#000'; x.fillRect(0, 0, LADO, LADO); x.globalCompositeOperation = 'lighter'; const pm = LADO / lado; // pixels por metro
    // o seu, no meio: mesma medida e orientacao do quadrado do nome (o canvas do nome e o quadrado inteiro)
    if (n && lista[0]) desenharProprio(x, lista[0], lado0 * pm, fonte);
    for (let k = 1; k < n; k++) {
      const r = celula * 0.62 * Math.sqrt(k) + lado0 * 0.62, a = k * OURO, px = LADO / 2 + Math.cos(a) * r * pm, py = LADO / 2 + Math.sin(a) * r * pm;
      if (px < 0 || py < 0 || px > LADO || py > LADO) break;
      const h = Math.sin(k * 12.9898) * 43758.5453, acaso = h - Math.floor(h); // inclina cada nome um pouco, como escrito por gente diferente
      desenharNome(x, lista[k], px, py, celula * pm * (0.8 + acaso * 0.4), (acaso - 0.5) * 0.7, `rgba(255,0,0,${0.55 + acaso * 0.45})`, fonte, (celula * pm) / 254 * 0.5);
    }
    x.globalCompositeOperation = 'source-over';
  }
  tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4; tex.needsUpdate = true;
  return { tex, lado, total, semBanco, nomes: n };
}
