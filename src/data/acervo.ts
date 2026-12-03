/**
 * ACERVO: fonte unica das obras. Galeria, Bateira e entrada leem daqui.
 *
 * Ordem de origem:
 *   1. previa local (o painel /admin grava neste navegador; some ao sair da previa)
 *   2. VITE_ACERVO_URL, se definida: troca de obras sem novo deploy
 *   3. acervo.json embutido no build (sempre existe: e o reserva dos outros dois)
 *
 * Prefixos de caminho:  cdn: Bunny   mar: /bateira/obras   site: raiz publica
 */
import semente from './acervo.json';
import type { Artwork } from '../types/art';

const env = (typeof import.meta !== 'undefined' && import.meta.env) || ({} as ImportMetaEnv);
export const CDN = env.VITE_BUNNY_PULL_ZONE_URL ? `${env.VITE_BUNNY_PULL_ZONE_URL}/gigantera-portfolio` : 'https://gigantera-penumbra.b-cdn.net/gigantera-portfolio';
const BASE = String(env.BASE_URL || '/').replace(/\/?$/, '/');
export const CHAVE_PREVIA = 'gigantera_previa_acervo';

export interface Vela { imagem: string; proporcao: number }
export interface Acervo { obras: Artwork[]; velas: Vela[]; telao: string; previa: boolean }

export function caminho(p: unknown): string {
  const s = typeof p === 'string' ? p.trim() : '';
  if (s.startsWith('cdn:')) return `${CDN}/${s.slice(4).replace(/^\//, '')}`;
  if (s.startsWith('mar:')) return `${BASE}bateira/obras/${s.slice(4)}`;
  if (s.startsWith('site:')) return BASE + s.slice(5).replace(/^\//, '');
  // so http(s) e caminho relativo: nada de javascript: ou data: vindo de JSON editado
  return /^(https?:)?\/\//.test(s) || /^[./\w]/.test(s) && !/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : '';
}
export function proporcao(v: unknown, padrao = 9 / 16): number {
  if (typeof v === 'number' && v > 0.2 && v < 5) return v;
  const m = typeof v === 'string' && /^\s*([\d.]+)\s*[/:x]\s*([\d.]+)\s*$/.exec(v); const n = m ? Number(m[1]) / Number(m[2]) : NaN;
  return n > 0.2 && n < 5 ? n : padrao;
}

/** nunca lanca: obra quebrada fica de fora, e o resto do site abre */
export function normalizar(bruto: unknown, previa = false): Acervo | null {
  const a = bruto as { obras?: unknown[]; velas?: unknown[]; telao?: string } | null;
  if (!a || !Array.isArray(a.obras)) return null;
  const vistos = new Set<string>(), obras: Artwork[] = [];
  for (const x of a.obras as Partial<Artwork>[]) {
    if (!x || typeof x.id !== 'string' || !x.id || vistos.has(x.id) || x.status === 'hidden') continue;
    vistos.add(x.id); const medium = x.medium || (x.videoSrc || x.previewSrc ? 'video' : 'still'), r = proporcao(x.aspectRatioNum ?? x.aspectRatio);
    const o = {
      ...x, medium, title: x.title || x.id, series: x.series || '', categoryLabel: x.categoryLabel || '', year: Number(x.year) || new Date().getFullYear(),
      materials: x.materials || '', description: x.description || '', imageSrc: caminho(x.imageSrc), aspectRatioNum: r, aspectRatio: x.aspectRatio || (r >= 1 ? '16 / 9' : '9 / 16')
    } as Artwork;
    if (x.previewSrc || x.videoSrc) { o.previewSrc = caminho(x.previewSrc || x.videoSrc); o.videoSrc = caminho(x.videoSrc || x.previewSrc); }
    if (x.galleryImages) o.galleryImages = x.galleryImages.map(caminho).filter(Boolean);
    if (medium !== 'interactive' && !o.imageSrc && !o.previewSrc) continue;
    obras.push(o);
  }
  if (!obras.length) return null;
  const velas = (Array.isArray(a.velas) ? a.velas : []).map((v) => { const y = v as { imagem?: string; proporcao?: unknown }; return { imagem: caminho(y?.imagem), proporcao: proporcao(y?.proporcao) }; }).filter((v) => v.imagem);
  return { obras, velas, telao: caminho(a.telao), previa };
}

async function ler(): Promise<Acervo> {
  const embutido = normalizar(semente)!;
  if (typeof window === 'undefined') return embutido;
  try { const p = localStorage.getItem(CHAVE_PREVIA); if (p) { const a = normalizar(JSON.parse(p), true); if (a) return a; } } catch { /* previa invalida: ignora */ }
  if (env.VITE_ACERVO_URL) {
    try { const r = await fetch(env.VITE_ACERVO_URL, { signal: AbortSignal.timeout(2000), cache: 'no-cache' }); const a = r.ok ? normalizar(await r.json()) : null; if (a) return a; } catch { /* sem rede: embutido */ }
  }
  return embutido;
}
export const ACERVO: Acervo = await ler();

/** na previa, um aviso discreto com saida. Vale para as tres portas */
if (ACERVO.previa && typeof document !== 'undefined') {
  const b = document.createElement('button'); b.textContent = 'prévia do acervo, sair';
  b.style.cssText = 'position:fixed;z-index:9999;left:50%;top:10px;transform:translateX(-50%);font:500 13px/1 Manrope,system-ui,sans-serif;color:#160c02;background:#ffb765;border:0;border-radius:20px;padding:9px 16px;cursor:pointer';
  b.onclick = () => { try { localStorage.removeItem(CHAVE_PREVIA); } catch { /* nada */ } location.reload(); };
  document.body.append(b);
}

/**
 * Distribui as obras pelos lugares do mar. Quem tem mar.lugar vai para ele; o resto ocupa os vagos na ordem do acervo.
 * O que nao couber (e o que pedir mar.lugar = "barco") vira vela de barco fundeado.
 */
export function distribuir(obras: Artwork[], lugares: readonly string[]): { lugar: Map<string, Artwork>; sobra: Artwork[] } {
  const lugar = new Map<string, Artwork>(), espera: Artwork[] = [], sobra: Artwork[] = [];
  for (const o of obras) {
    if (o.medium === 'interactive' || o.medium === 'sound' || o.mar?.lugar === 'fora') continue;
    if (o.mar?.lugar === 'barco') { sobra.push(o); continue; }
    if (o.mar?.lugar && lugares.includes(o.mar.lugar) && !lugar.has(o.mar.lugar)) lugar.set(o.mar.lugar, o); else espera.push(o);
  }
  for (const l of lugares) { if (!lugar.has(l) && espera.length) lugar.set(l, espera.shift()!); }
  return { lugar, sobra: [...sobra, ...espera] };
}

/** imagem de espera, miniatura e fontes de video da obra, da mais leve a mais pesada */
export const cartaz = (o: Artwork) => (o.leve ? caminho(`mar:${o.leve}.jpg`) : o.imageSrc);
export const miniatura = (o: Artwork) => (o.leve ? caminho(`mar:${o.leve}-mini.jpg`) : o.imageSrc);
export const fontes = (o: Artwork): string[] => (o.medium === 'still' ? [] : [...new Set([o.leve ? caminho(`mar:${o.leve}.mp4`) : '', o.previewSrc || '', o.videoSrc || ''].filter(Boolean))]);

/** a obra aparece na Bateira? (a escultura interativa esta na hora das 4h) */
export const estaNoMar = (o: Artwork) => o.medium !== 'sound' && o.mar?.lugar !== 'fora';
