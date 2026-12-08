// Faixas de exemplo geradas no proprio navegador (nenhum audio de terceiros): servem para
// experimentar a ferramenta sem ter arquivos a mao e tambem como teste do motor.

const EXEMPLOS = [
  { titulo: 'Maré baixa', bpm: 122, raiz: 9, menor: true },   // Am  8A
  { titulo: 'Tarrafa', bpm: 124, raiz: 4, menor: true },      // Em  9A
  { titulo: 'Rancho', bpm: 124, raiz: 0, menor: false },      // C   8B
  { titulo: 'Ardentia', bpm: 126, raiz: 2, menor: true },     // Dm  7A
  { titulo: 'Bateira', bpm: 128, raiz: 11, menor: true },     // Bm  10A
  { titulo: 'Espinhaço', bpm: 100, raiz: 7, menor: false }    // G   9B
];

function wav(buf) {
  const ch = buf.numberOfChannels, sr = buf.sampleRate, n = buf.length;
  const out = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, sr, true);
  out.setUint32(28, sr * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true);
  w(36, 'data'); out.setUint32(40, n * ch * 2, true);
  const dados = []; for (let c = 0; c < ch; c++) dados.push(buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, dados[c][i])); out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
  return out.buffer;
}

async function renderizar(ex, segundos) {
  const sr = 44100, Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const ctx = new Ctx(2, sr * segundos, sr);
  const beat = 60 / ex.bpm, mestre = ctx.createGain(); mestre.gain.value = 0.5; mestre.connect(ctx.destination);
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
  const raiz = 36 + ex.raiz; // oitava grave
  const terca = ex.menor ? 3 : 4;
  // progressao i - VI - iv - v (menor) ou I - IV - V - I (maior), em graus da escala
  const prog = ex.menor ? [[0, 3, 7], [8, 12, 15], [5, 8, 12], [7, 10, 14]] : [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]];
  const ruido = ctx.createBuffer(1, sr, sr), rd = ruido.getChannelData(0);
  for (let i = 0; i < sr; i++) rd[i] = Math.random() * 2 - 1;
  const total = Math.floor(segundos / beat);
  for (let b = 0; b < total; b++) {
    const t = b * beat, compasso = Math.floor(b / 4), entrou = compasso >= 2;
    // bumbo em todo tempo
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(mestre); o.start(t); o.stop(t + 0.32);
    // chimbal no contratempo
    const h = ctx.createBufferSource(), hf = ctx.createBiquadFilter(), hg = ctx.createGain();
    h.buffer = ruido; hf.type = 'highpass'; hf.frequency.value = 7000;
    hg.gain.setValueAtTime(0.18, t + beat / 2); hg.gain.exponentialRampToValueAtTime(0.001, t + beat / 2 + 0.06);
    h.connect(hf).connect(hg).connect(mestre); h.start(t + beat / 2); h.stop(t + beat / 2 + 0.08);
    // baixo e acorde
    const acorde = prog[compasso % 4];
    if (b % 4 === 0 && entrou) {
      for (const iv of acorde) {
        const p = ctx.createOscillator(), pf = ctx.createBiquadFilter(), pg = ctx.createGain();
        p.type = 'sawtooth'; p.frequency.value = hz(raiz + 24 + iv); pf.type = 'lowpass'; pf.frequency.value = 1800;
        pg.gain.setValueAtTime(0.0001, t); pg.gain.linearRampToValueAtTime(0.05, t + 0.05); pg.gain.setValueAtTime(0.05, t + beat * 3.6); pg.gain.linearRampToValueAtTime(0.0001, t + beat * 4);
        p.connect(pf).connect(pg).connect(mestre); p.start(t); p.stop(t + beat * 4);
      }
    }
    const nb = ctx.createOscillator(), ng = ctx.createGain();
    nb.type = 'triangle'; nb.frequency.value = hz(raiz + 12 + (b % 2 ? acorde[0] + (b % 4 === 3 ? terca : 0) : acorde[0]));
    ng.gain.setValueAtTime(0.0001, t + beat / 2); ng.gain.linearRampToValueAtTime(0.35, t + beat / 2 + 0.01); ng.gain.exponentialRampToValueAtTime(0.001, t + beat * 0.95);
    nb.connect(ng).connect(mestre); nb.start(t + beat / 2); nb.stop(t + beat);
  }
  return ctx.startRendering();
}

/** gera as faixas como File (WAV) para entrarem pelo mesmo caminho de um arquivo de verdade */
export async function gerarExemplos(progresso, segundos = 40) {
  const arquivos = [];
  for (const [i, ex] of EXEMPLOS.entries()) {
    if (progresso) progresso(i, EXEMPLOS.length);
    const buf = await renderizar(ex, segundos);
    const nome = `Gigantera (exemplo) - ${ex.titulo}.wav`;
    arquivos.push(new File([wav(buf)], nome, { type: 'audio/wav', lastModified: 1733616000000 + i }));
  }
  return arquivos;
}
export const ESPERADO = EXEMPLOS;
