/** Som da noite de pesca. No escuro a musica abre inteira. Com a luz acesa ela abafa e sobra o chiado do pavio. */
import { FAIXAS } from './roteiro';

interface Deck { el: HTMLAudioElement; g: GainNode; id: string }
export class Som {
  ctx: AudioContext | null = null; mudo = false; faixaId = '';
  private master!: GainNode; private trilha!: GainNode; private lp!: BiquadFilterNode; private an!: AnalyserNode; private rev!: ConvolverNode; private molhado!: GainNode;
  private decks: Deck[] = []; private atual = 0; private dados = new Uint8Array(64); private ruido!: AudioBuffer;
  private agua!: GainNode; private aguaF!: BiquadFilterNode; private pavio!: GainNode; private cid!: GainNode; private cidF!: BiquadFilterNode; private chi!: GainNode;

  iniciar() {
    if (this.ctx) { this.ctx.resume().catch(() => {}); return; }
    try {
      const c = this.ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const retoma = () => { if (document.hidden) return; if (c.state !== 'running') c.resume().catch(() => {}); const d = this.decks[this.atual]; if (d && d.id && d.el.paused) d.el.play().catch(() => {}); };
      addEventListener('pointerdown', retoma); addEventListener('keydown', retoma); addEventListener('touchend', retoma);
      this.master = c.createGain(); this.master.gain.value = this.mudo ? 0 : 0.9; const cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 4; this.master.connect(cp).connect(c.destination);
      this.an = c.createAnalyser(); this.an.fftSize = 128; this.an.smoothingTimeConstant = 0.78;
      this.trilha = c.createGain(); this.trilha.gain.value = 0; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 700; this.lp.Q.value = 0.7;
      this.trilha.connect(this.an); this.trilha.connect(this.lp).connect(this.master);
      const ir = c.createBuffer(2, c.sampleRate * 4, c.sampleRate); for (let h = 0; h < 2; h++) { const x = ir.getChannelData(h); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 2.4); }
      this.rev = c.createConvolver(); this.rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.45; this.rev.connect(rg).connect(this.master); this.molhado = c.createGain(); this.molhado.gain.value = 0.12; this.lp.connect(this.molhado).connect(this.rev);
      for (let i = 0; i < 2; i++) { const el = new Audio(); el.crossOrigin = 'anonymous'; el.loop = true; el.preload = 'auto'; const g = c.createGain(); g.gain.value = 0; c.createMediaElementSource(el).connect(g).connect(this.trilha); const d: Deck = { el, g, id: '' }; el.addEventListener('error', () => { const f = FAIXAS.find((x) => x.id === d.id); if (f && el.src !== f.previewSrc) { el.src = f.previewSrc; el.play().catch(() => {}); } }); this.decks.push(d); }
      const n = c.sampleRate * 3; this.ruido = c.createBuffer(1, n, c.sampleRate); const d = this.ruido.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.2; }
      const fonte = (tipo: BiquadFilterType, f: number, q: number, v: number) => { const s = c.createBufferSource(); s.buffer = this.ruido; s.loop = true; const fl = c.createBiquadFilter(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q; const g = c.createGain(); g.gain.value = v; s.connect(fl).connect(g).connect(this.master); s.start(0, Math.random() * 2); return { fl, g }; };
      const ag = fonte('lowpass', 420, 0.6, 0.16); this.agua = ag.g; this.aguaF = ag.fl;
      // marola lenta
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.06; lfo.connect(lg).connect(ag.g.gain); lfo.start();
      this.pavio = fonte('highpass', 3800, 0.5, 0).g; this.chi = fonte('bandpass', 1900, 1.2, 0).g;
      this.cid = c.createGain(); this.cid.gain.value = 0; this.cidF = c.createBiquadFilter(); this.cidF.type = 'lowpass'; this.cidF.frequency.value = 240; this.cidF.connect(this.cid).connect(this.master);
      for (const f of [60, 60.4, 120, 180.6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const g = c.createGain(); g.gain.value = 0.16; o.connect(g).connect(this.cidF); o.start(); }
    } catch (e) { console.warn('[bateira] audio indisponivel', e); this.ctx = null; }
  }
  private get t() { return this.ctx!.currentTime; }
  tocar(id: string, fade = 4) {
    if (!this.ctx || id === this.faixaId) return; const f = FAIXAS.find((x) => x.id === id); if (!f) return; this.faixaId = id;
    const v = this.decks[this.atual]; this.atual ^= 1; const n = this.decks[this.atual]; n.id = id; n.el.src = f.fullSrc; n.el.play().catch(() => {});
    for (const [d, a] of [[n, 1], [v, 0]] as [Deck, number][]) { d.g.gain.cancelScheduledValues(this.t); d.g.gain.setValueAtTime(d.g.gain.value, this.t); d.g.gain.linearRampToValueAtTime(a, this.t + fade); }
    setTimeout(() => { if (this.decks[this.atual] !== v) { v.el.pause(); v.id = ''; } }, fade * 1000 + 300);
  }
  volume(v: number, tau = 1) { if (this.ctx) this.trilha.gain.setTargetAtTime(v, this.t, tau); }
  /** escuro 0..1 abre o som; luz 0..1 chia; cidade 0..1 zumbe */
  noite(escuro: number, luz: number, cidade: number, vel: number) {
    if (!this.ctx) return; const t = this.t; this.lp.frequency.setTargetAtTime(340 * Math.pow(52, escuro), t, 0.3); this.molhado.gain.setTargetAtTime(0.06 + escuro * 0.2, t, 0.4); this.pavio.gain.setTargetAtTime(luz * 0.5, t, 0.06); this.agua.gain.setTargetAtTime(0.1 + vel * 0.03, t, 0.5); this.aguaF.frequency.setTargetAtTime(300 + vel * 110, t, 0.5); this.cid.gain.setTargetAtTime(cidade * cidade * 0.1, t, 0.8); this.cidF.frequency.setTargetAtTime(140 + cidade * 260, t, 0.8);
  }
  energia() { if (!this.ctx) return 0; this.an.getByteFrequencyData(this.dados); let s = 0; for (let i = 1; i < 6; i++) s += this.dados[i]; return s / 5 / 255; }
  alternarMudo() { this.mudo = !this.mudo; if (this.ctx) this.master.gain.setTargetAtTime(this.mudo ? 0 : 0.9, this.t, 0.1); return this.mudo; }
  suspender(p: boolean) { if (this.ctx) (p ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  private nota(f: number, dur: number, vol: number, tipo: OscillatorType = 'sine', atraso = 0, ataque = 0.006) { if (!this.ctx) return; const t = this.t + atraso, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(this.master); g.connect(this.rev); o.start(t); o.stop(t + dur + 0.1); }
  /** sino de boia: parciais inarmonicas */
  sino(v = 1) { for (const [k, a, d] of [[1, 0.16, 5], [2.04, 0.09, 3.6], [2.71, 0.07, 2.8], [4.1, 0.05, 1.7], [5.43, 0.03, 1.1]]) this.nota(311 * k, d, a * v); }
  /** apupo do vigia: um grito longo que sobe, segura e cai, vindo da pedra */
  apupo(lado = 1) {
    if (!this.ctx) return; const t = this.t, c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter(), g = c.createGain(), pan = c.createStereoPanner(), vib = c.createOscillator(), vg = c.createGain();
    o.type = 'sawtooth'; o2.type = 'triangle'; vib.frequency.value = 5.4; vg.gain.value = 5; vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    for (const x of [o, o2]) { x.frequency.setValueAtTime(196, t); x.frequency.exponentialRampToValueAtTime(318, t + 0.28); x.frequency.setValueAtTime(318, t + 0.95); x.frequency.exponentialRampToValueAtTime(214, t + 1.5); x.start(t); x.stop(t + 1.7); }
    f1.type = 'bandpass'; f1.frequency.value = 360; f1.Q.value = 4; f2.type = 'lowpass'; f2.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.18); g.gain.setValueAtTime(0.2, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 1.6); pan.pan.value = 0.65 * lado; vib.start(t); vib.stop(t + 1.7);
    o.connect(f1); o2.connect(f1); f1.connect(f2).connect(g).connect(pan); pan.connect(this.rev); const seco = c.createGain(); seco.gain.value = 0.35; pan.connect(seco).connect(this.master);
  }
  /** a tarrafa no ar: pano abrindo e a fieira correndo */
  lanca() { this.sopro(0.5, 500, 5200, 0.9); this.sopro(0.16, 3800, 1400, 1.1); this.nota(74, 0.5, 0.14, 'triangle'); }
  /** a chumbada batendo: chuva curta de pingos */
  chumbada() { for (let i = 0; i < 26; i++) this.nota(700 + Math.random() * 2600, 0.12 + Math.random() * 0.12, 0.02, 'sine', Math.random() * 0.16, 0.002); this.sopro(0.6, 5200, 500, 0.7); this.nota(58, 0.8, 0.2, 'sine'); }
  /** puxada no cabo: madeira e corda */
  puxa(f: number) { this.nota(86 + f * 60, 0.28, 0.06, 'sawtooth', 0, 0.05); this.sopro(0.14, 240, 900, 0.4); }
  acende() { if (!this.ctx) return; this.sopro(0.22, 900, 4200, 0.35); this.nota(92, 0.4, 0.12, 'triangle'); }
  apaga() { this.sopro(0.28, 2600, 300, 0.5); }
  pega() { this.sopro(0.4, 300, 3600, 1.8); [196, 293.7, 440].forEach((f, i) => this.nota(f, 4.5, 0.07, 'sine', i * 0.12, 0.5)); }
  quebra() { for (let i = 0; i < 7; i++) this.nota(900 + Math.random() * 2400, 1.6 + Math.random(), 0.018, 'triangle', Math.random() * 0.7); this.sopro(0.3, 2000, 200, 1.4); }
  gota(y: number) { this.nota(420 + y * 900, 0.5, 0.03, 'sine', 0, 0.004); }
  radio() { if (!this.ctx) return; const t = this.t; this.chi.gain.cancelScheduledValues(t); this.chi.gain.setValueAtTime(0.9, t); this.chi.gain.setValueAtTime(0.28, t + 0.14); this.chi.gain.setValueAtTime(0.28, t + 2.2); this.chi.gain.linearRampToValueAtTime(0, t + 2.6); this.nota(1050, 0.12, 0.03, 'square', 0.02); this.nota(1050, 0.08, 0.03, 'square', 2.4); }
  /** o casco bate em madeira, ferro ou pedra: um toque surdo de tabua e a agua que espirra */
  baque(f: number) { const v = Math.min(1, f); this.nota(92 + Math.random() * 24, 0.38, 0.2 * v, 'triangle', 0, 0.003); this.nota(176 + Math.random() * 30, 0.14, 0.06 * v, 'square', 0, 0.002); this.sopro(0.3 * v, 1500, 240, 0.4); }
  /** a onda na areia: sobe grave, espalha em chiado e volta puxando */
  onda(f = 1) { this.sopro(0.16 * f, 140, 760, 2.4); this.sopro(0.09 * f, 2800, 800, 3.6); }
  /** o coro do arrastao: muita gente puxando junto */
  coro(f = 1) { this.sopro(0.1 * f, 420, 1150, 0.4); this.nota(104 + Math.random() * 18, 0.32, 0.045 * f, 'sawtooth', 0, 0.04); this.nota(156 + Math.random() * 20, 0.26, 0.03 * f, 'sawtooth', 0.04, 0.04); }
  /** o som da noite como fluxo: entra no video do registro */
  private destino: MediaStreamAudioDestinationNode | null = null;
  saida() { if (!this.ctx) return null; try { if (!this.destino) { this.destino = this.ctx.createMediaStreamDestination(); this.master.connect(this.destino); } return this.destino.stream; } catch { return null; } }
  fundo() { this.nota(41, 7, 0.4, 'sine', 0, 1.6); this.nota(61.5, 6, 0.16, 'sine', 0.3, 1.8); }
  sopro(vol = 0.3, de = 300, ate = 3000, dur = 0.8) { if (!this.ctx) return; const t = this.t, s = this.ctx.createBufferSource(); s.buffer = this.ruido; s.loop = true; const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(de, t); f.frequency.exponentialRampToValueAtTime(ate, t + dur * 0.6); const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g); g.connect(this.master); g.connect(this.rev); s.start(t, Math.random()); s.stop(t + dur + 0.05); }
}
