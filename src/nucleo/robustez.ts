/**
 * NUCLEO DE ROBUSTEZ, comum as experiencias em tempo real (praia e Bateira).
 * Regra: nenhuma falha de rede, de midia, de GPU ou de codigo pode deixar a tela muda e parada.
 */

// ---------- armazenamento ----------
export const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* modo privado */ } };
export function lerInteiro(k: string, min: number, max: number, padrao = min) {
  try { return inteiro(localStorage.getItem(k), min, max, padrao); } catch { return padrao; }
}
/** converte texto de origem duvidosa (URL, armazenamento) em inteiro dentro da faixa */
export function inteiro(v: string | null, min: number, max: number, padrao = min) {
  if (v === null || v.trim() === '') return padrao;
  const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : padrao;
}

// ---------- temporizadores que morrem juntos ----------
export class Relogios {
  private ids = new Set<number>();
  depois(ms: number, f: () => void) { const id = window.setTimeout(() => { this.ids.delete(id); f(); }, ms); this.ids.add(id); return id; }
  limpar() { this.ids.forEach((i) => clearTimeout(i)); this.ids.clear(); }
}

// ---------- rede ----------
const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** baixa com novas tentativas, progresso e corte por inatividade (conexao que abre e nao entrega) */
export async function baixar(url: string, prog: (f: number) => void = () => {}, tamanho = 0, tentativas = 4): Promise<ArrayBuffer> {
  let erro: unknown;
  for (let k = 0; k < tentativas; k++) {
    const ab = new AbortController(); let t = window.setTimeout(() => ab.abort(), 15000);
    const vivo = () => { clearTimeout(t); t = window.setTimeout(() => ab.abort(), 15000); };
    try {
      const r = await fetch(url, { signal: ab.signal });
      if (!r.ok) throw new Error(`${url} ${r.status}`);
      // um SPA mal configurado devolve HTML com 200
      if ((r.headers.get('content-type') || '').includes('text/html')) throw new Error(`${url} devolveu html`);
      if (!r.body) { const b = await r.arrayBuffer(); clearTimeout(t); prog(1); return b; }
      const total = tamanho || Number(r.headers.get('content-length')) || 0;
      const leitor = r.body.getReader(), partes: Uint8Array[] = []; let lido = 0;
      for (;;) { const { done, value } = await leitor.read(); if (done) break; vivo(); partes.push(value); lido += value.length; if (total) prog(Math.min(1, lido / total)); }
      clearTimeout(t); const u = new Uint8Array(lido); let o = 0; for (const p of partes) { u.set(p, o); o += p.length; }
      prog(1); return u.buffer;
    } catch (e) { clearTimeout(t); erro = e; if (k < tentativas - 1) await espera(500 * 2 ** k); }
  }
  throw erro;
}
/** tenta de novo; se nao der, devolve o reserva em vez de derrubar o filme */
export async function comReserva<T>(f: () => Promise<T>, reserva: () => T, tentativas = 3): Promise<T> {
  for (let k = 0; k < tentativas; k++) { try { return await f(); } catch { if (k < tentativas - 1) await espera(400 * 2 ** k); } }
  return reserva();
}

// ---------- video ----------
/**
 * Video mudo em laco que se recupera sozinho: tenta de novo ao falhar, cai para a fonte reserva,
 * reage a travamento e volta a tocar no primeiro gesto quando o navegador bloqueia.
 */
export class VideoSeguro {
  el = document.createElement('video'); morto = false; falhou = false;
  private i = 0; private k = 0; private ultT = -1; private parado = 0; private desejado = true;
  private tocando = false; private rel = new Relogios();
  private gesto = () => { if (!this.morto && this.desejado && this.el.paused) this.tocar(); };
  constructor(private fontes: string[], private aoVivo: () => void) {
    const v = this.el; v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.disableRemotePlayback = true;
    v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.addEventListener('playing', () => { if (!this.morto && !this.tocando) { this.tocando = true; this.aoVivo(); } });
    v.addEventListener('error', () => { if (!this.morto) this.denovo(); });
    addEventListener('pointerdown', this.gesto); addEventListener('keydown', this.gesto);
    v.src = fontes[0]; this.tocar();
  }
  private tocar() { const p = this.el.play(); if (p) p.catch(() => {}); }
  private denovo() {
    this.k++; if (this.k > 2) { this.k = 0; this.i++; }
    if (this.i >= this.fontes.length) { this.falhou = true; return; }
    this.rel.depois(400 * 2 ** this.k, () => { if (this.morto) return; this.el.src = this.fontes[this.i]; if (this.desejado) this.tocar(); });
  }
  /** chamar a cada quadro: destrava video congelado */
  vigiar(dt: number) {
    if (this.morto || !this.desejado || this.falhou || document.hidden) return;
    const t = this.el.currentTime; if (t !== this.ultT) { this.ultT = t; this.parado = 0; return; }
    this.parado += dt; if (this.parado > 3) { this.parado = -4; if (this.el.readyState >= 2) this.tocar(); else if (this.el.networkState !== 2) this.denovo(); }
  }
  pausar(p: boolean) { this.desejado = !p; if (this.morto) return; if (p) this.el.pause(); else this.tocar(); }
  get pronto() { return !this.morto && this.el.readyState >= 2 && this.el.videoWidth > 0; }
  encerrar() {
    this.morto = true; this.rel.limpar(); removeEventListener('pointerdown', this.gesto); removeEventListener('keydown', this.gesto);
    this.el.pause(); this.el.removeAttribute('src'); this.el.load();
  }
}

// ---------- GPU ----------
export function temWebGL2() {
  try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); const ok = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext(); return ok; } catch { return false; }
}
/** perda de contexto: pausa, e ao voltar recarrega no ponto salvo (nenhum estado de GPU sobrevive com seguranca) */
export function guardarContexto(tela: HTMLCanvasElement, perdeu: () => void, voltar: () => void) {
  let t = 0;
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); perdeu(); t = window.setTimeout(voltar, 4500); });
  tela.addEventListener('webglcontextrestored', () => { clearTimeout(t); voltar(); });
}

// ---------- laco ----------
/** executa o quadro; um erro isolado e absorvido, erros em sequencia param o filme com mensagem */
export function laco(quadro: (dt: number) => void, fatal: (e: unknown) => void) {
  let ult = 0, erros = 0, vivo = true;
  return (agora: number) => {
    if (!vivo) return;
    const dt = Math.min(0.05, Math.max(0.0005, (agora - ult) / 1000)); ult = agora;
    try { quadro(dt); erros = 0; } catch (e) { if (erros === 0) console.error(e); if (++erros > 12) { vivo = false; fatal(e); } }
  };
}

// ---------- resolucao adaptativa ----------
/**
 * Mede em janelas pela mediana e espera depois de cada troca, para nao oscilar.
 * Regras (as piscadas pretas da Bateira vinham daqui):
 * - chame tique() NO COMECO do quadro, antes de desenhar: trocar o tamanho do canvas depois de desenhar apaga o quadro
 *   que vai para a tela, e o navegador mostra preto;
 * - uma resolucao que ja ficou lenta vira teto: nunca mais sobe ate ela (sem gangorra sobe-desce);
 * - subir e devagar e pouco; descer e logo.
 */
export class Qualidade {
  fps = 60; trocas = 0; private am: number[] = []; private t = 0; private calma = 2; private subidas = 0; private limite = Infinity;
  constructor(public dpr: number, private teto: number, private piso: number, private aplicar: (dpr: number) => void, private socorro: (nivel: number) => void, private fixo = false) {}
  private nivel = 0;
  tique(dt: number) {
    if (document.hidden) { this.am.length = 0; return; }
    // um quadro muito longo (aba voltando, compilacao) nao e medida
    if (dt > 0.2) return;
    this.am.push(dt); this.t += dt; this.calma -= dt; if (this.t < 1.6) return; this.t = 0;
    const o = this.am.sort((a, b) => a - b), m = o[o.length >> 1] || 1 / 60; this.am = []; this.fps = 1 / m;
    if (this.fixo || this.calma > 0) return;
    if (this.fps < 46) {
      if (this.dpr > this.piso + 0.01) { this.limite = Math.min(this.limite, this.dpr); this.dpr = Math.max(this.piso, this.dpr * (this.fps < 34 ? 0.78 : 0.88)); this.trocas++; this.aplicar(this.dpr); this.calma = 2; }
      else if (this.fps < 34 && this.nivel < 3) { this.nivel++; this.socorro(this.nivel); this.calma = 2.5; }
    } else if (this.fps > 57 && this.subidas < 6) {
      const novo = Math.min(this.teto, this.dpr * 1.1, this.limite * 0.94);
      if (novo > this.dpr + 0.02) { this.subidas++; this.dpr = novo; this.trocas++; this.aplicar(this.dpr); this.calma = 4 + this.nivel * 3; }
    }
  }
}

// ---------- controle ----------
export function controle(): Gamepad | null { try { const g = navigator.getGamepads?.(); return (g && [...g].find((x) => x && x.connected)) || null; } catch { return null; } }

// ---------- mensagem final ----------
export function avisoFatal(titulo: string, texto: string, acoes: [string, string][]) {
  if (document.getElementById('aviso-fatal')) return;
  const d = document.createElement('div'); d.id = 'aviso-fatal'; d.setAttribute('role', 'alert');
  d.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-content:center;gap:18px;padding:8vw;background:rgba(3,6,9,.94);color:#eef3f4;font:17px/1.5 Manrope,system-ui,sans-serif';
  const h = document.createElement('h1'); h.textContent = titulo; h.style.cssText = 'margin:0;font:italic 300 clamp(30px,5vw,56px)/1.1 Fraunces,Georgia,serif';
  const p = document.createElement('p'); p.textContent = texto; p.style.cssText = 'margin:0;max-width:52ch';
  const a = document.createElement('p'); a.style.cssText = 'margin:0;display:flex;gap:26px;flex-wrap:wrap';
  acoes.forEach(([t, u]) => { const l = document.createElement('a'); l.textContent = t; l.href = u; l.style.cssText = 'color:inherit;pointer-events:auto;padding:8px 0'; a.append(l); });
  d.append(h, p, a); document.body.append(d);
}
/** compartilha no celular, baixa no computador */
export async function entregarImagem(c: HTMLCanvasElement, nome: string, tocavel: boolean) {
  const b = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png')); if (!b) return;
  const f = new File([b], nome, { type: 'image/png' });
  if (tocavel && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000);
}
