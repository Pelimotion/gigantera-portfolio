import { controle } from './robustez';

/** Entrada: conduzir e nadar. Mouse, toque, teclado e controle. Sem entrada, a corrente leva. */
export class Entrada {
  x = 0; y = 0;            // -1..1
  nadando = false;
  ociosa = 0;              // segundos sem conduzir
  arrasto = { x: 0, y: 0 };
  ativo = false;
  private teclas = new Set<string>(); private ponteiro = false; private gp = false; private toque: { id: number; x: number; y: number; bx: number; by: number } | null = null; private ult = { x: 0, y: 0 };
  aoPressionar: () => void = () => {};

  constructor(el: HTMLElement) {
    el.addEventListener('pointerdown', (e) => {
      if (!this.ativo) return;
      this.ociosa = 0; this.ult = { x: e.clientX, y: e.clientY };
      if (e.pointerType === 'touch') { if (!this.toque) this.toque = { id: e.pointerId, x: e.clientX, y: e.clientY, bx: this.x, by: this.y }; }
      else { if (e.button !== 0) return; this.mover(e.clientX, e.clientY); }
      this.ponteiro = true; this.aoPressionar();
    });
    addEventListener('pointermove', (e) => {
      if (!this.ativo) return;
      if (this.ponteiro) { this.arrasto.x += e.clientX - this.ult.x; this.arrasto.y += e.clientY - this.ult.y; }
      this.ult = { x: e.clientX, y: e.clientY };
      if (e.pointerType === 'touch') { const t = this.toque; if (t && t.id === e.pointerId) { const k = 2.6 / Math.min(innerWidth, innerHeight); this.x = Math.max(-1, Math.min(1, t.bx + (e.clientX - t.x) * k)); this.y = Math.max(-1, Math.min(1, t.by - (e.clientY - t.y) * k)); this.ociosa = 0; } }
      else { this.mover(e.clientX, e.clientY); this.ociosa = 0; }
    });
    const fim = (e: PointerEvent) => { if (this.toque && this.toque.id === e.pointerId) this.toque = null; this.ponteiro = false; };
    addEventListener('pointerup', fim); addEventListener('pointercancel', fim);
    addEventListener('contextmenu', (e) => { if (this.ativo && e.target === el) e.preventDefault(); });
    addEventListener('blur', () => { this.teclas.clear(); this.ponteiro = false; this.toque = null; });
    addEventListener('keydown', (e) => {
      if (!this.ativo || e.metaKey || e.ctrlKey || e.altKey) return;
      const alvo = e.target as HTMLElement; if (alvo && alvo.closest && alvo.closest('button,a,input,[role=dialog]') && (e.code === 'Space' || e.code === 'Enter')) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (['Space', 'ShiftLeft', 'ShiftRight', 'Enter'].includes(e.code) && !e.repeat) this.aoPressionar();
      this.teclas.add(e.code); this.ociosa = 0;
    });
    addEventListener('keyup', (e) => this.teclas.delete(e.code));
  }
  private mover(px: number, py: number) { this.x = Math.max(-1, Math.min(1, (px / innerWidth - 0.5) * 2.3)); this.y = Math.max(-1, Math.min(1, -(py / innerHeight - 0.5) * 2.3)); }
  soltar() { this.teclas.clear(); this.ponteiro = false; this.toque = null; }

  atualizar(dt: number) {
    this.ociosa += dt; const t = this.teclas; let dx = 0, dy = 0;
    if (t.has('ArrowLeft') || t.has('KeyA')) dx--; if (t.has('ArrowRight') || t.has('KeyD')) dx++;
    if (t.has('ArrowUp') || t.has('KeyW')) dy++; if (t.has('ArrowDown') || t.has('KeyS')) dy--;
    const g = controle(); let gp = false;
    if (g) { const ax = g.axes[0] ?? 0, ay = g.axes[1] ?? 0; if (Math.abs(ax) > 0.15 || Math.abs(ay) > 0.15) { this.x = ax; this.y = -ay; this.ociosa = 0; } gp = !!(g.buttons[0]?.pressed || g.buttons[7]?.pressed); if (gp && !this.gp) this.aoPressionar(); if (gp) this.ociosa = 0; this.gp = gp; }
    if (dx || dy) { this.x = Math.max(-1, Math.min(1, this.x + dx * dt * 1.9)); this.y = Math.max(-1, Math.min(1, this.y + dy * dt * 1.9)); this.ociosa = 0; }
    this.nadando = this.ativo && (this.ponteiro || t.has('Space') || t.has('ShiftLeft') || t.has('ShiftRight') || t.has('Enter') || gp);
    if (this.nadando) this.ociosa = 0;
  }
  lerArrasto() { const a = { ...this.arrasto }; this.arrasto.x = this.arrasto.y = 0; return a; }
}
