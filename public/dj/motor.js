// Motor de analise do Gigantera DJ: BPM, grade, tom (Camelot), volume, qualidade, energia, onda e cues.
// Roda dentro de analise.worker.js; se o Worker falhar, a pagina importa e roda aqui mesmo.
// Tudo acontece no aparelho de quem usa: nenhum audio sai do navegador.

export const VERSAO_MOTOR = 1;

/* ------------------------------------------------------------------ teoria musical */

const NOMES_MAIOR = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const NOMES_MENOR = ['Cm', 'C#m', 'Dm', 'D#m', 'Em', 'Fm', 'F#m', 'Gm', 'G#m', 'Am', 'Bbm', 'Bm'];

/** pc: 0 = C ... 11 = B; menor: true/false. Devolve "8A", "11B"... */
export function camelotDe(pc, menor) {
  const relMaior = menor ? (pc + 3) % 12 : pc;
  return (((relMaior * 7) % 12 + 7) % 12 + 1) + (menor ? 'A' : 'B');
}
export function nomeDoTom(pc, menor) { return (menor ? NOMES_MENOR : NOMES_MAIOR)[((pc % 12) + 12) % 12]; }

/** "8A" -> { pc: 9, menor: true, nome: "Am" } ou null */
export function tomDeCamelot(c) {
  const m = /^\s*(\d{1,2})\s*([ABab])\s*$/.exec(String(c || ''));
  if (!m) return null;
  const n = +m[1]; if (n < 1 || n > 12) return null;
  const menor = m[2].toUpperCase() === 'A';
  const quinta = ((n - 8) % 12 + 12) % 12;          // posicao no ciclo de quintas a partir de C
  const relMaior = (quinta * 7) % 12;               // 7 e o inverso de 7 em mod 12
  const pc = menor ? (relMaior + 9) % 12 : relMaior;
  return { pc, menor, nome: nomeDoTom(pc, menor), camelot: n + (menor ? 'A' : 'B') };
}

/** os 24 tons na ordem da roda: 1A, 1B, 2A, 2B ... */
export const TONS = [];
for (let n = 1; n <= 12; n++) for (const l of ['A', 'B']) TONS.push(tomDeCamelot(n + l));

/** le um tom escrito em tag (Am, A min, 8A, F#m, Gb major, "Abm"...) */
export function lerTomEscrito(s) {
  s = String(s || '').trim();
  if (!s) return null;
  const c = tomDeCamelot(s);
  if (c) return c;
  const m = /^([A-Ga-g])\s*([#b♯♭]?)\s*(m|min|minor|maj|major|dur|moll)?\s*$/i.exec(s.replace(/\s+/g, ' '));
  if (!m) return null;
  const base = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1].toLowerCase()];
  const acid = m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0;
  const q = (m[3] || '').toLowerCase();
  const menor = q === 'm' || q === 'min' || q === 'minor' || q === 'moll';
  const pc = ((base + acid) % 12 + 12) % 12;
  return { pc, menor, nome: nomeDoTom(pc, menor), camelot: camelotDe(pc, menor) };
}

/** relacao harmonica de a para b (strings Camelot) */
export function relacaoTom(a, b) {
  const ta = tomDeCamelot(a), tb = tomDeCamelot(b);
  if (!ta || !tb) return { s: 0, tipo: 'sem' };
  const na = parseInt(a, 10), nb = parseInt(b, 10);
  const d = ((nb - na) % 12 + 12) % 12;
  if (ta.menor === tb.menor) {
    if (d === 0) return { s: 1, tipo: 'mesmo' };
    if (d === 1 || d === 11) return { s: 0.9, tipo: 'vizinho' };
    if (d === 2) return { s: 0.6, tipo: 'sobe' };
    if (d === 7) return { s: 0.55, tipo: 'semitom' };
    if (d === 10 || d === 5) return { s: 0.45, tipo: 'desce' };
  } else {
    if (d === 0) return { s: 0.85, tipo: 'relativo' };
    if (d === 1 || d === 11) return { s: 0.5, tipo: 'diagonal' };
  }
  return { s: 0.1, tipo: 'distante' };
}

/** quanto b precisa mudar de velocidade para casar com a (considera metade e dobro) */
export function relacaoBpm(a, b) {
  if (!(a > 0) || !(b > 0)) return { s: 0, pct: null };
  let melhor = null;
  for (const r of [1, 2, 0.5]) {
    const pct = (a - b * r) / (b * r) * 100;
    if (!melhor || Math.abs(pct) < Math.abs(melhor.pct)) melhor = { pct, r };
  }
  const d = Math.abs(melhor.pct);
  const s = d <= 1.5 ? 1 : d <= 3 ? 0.85 : d <= 5 ? 0.6 : d <= 8 ? 0.3 : 0;
  return { s, pct: melhor.pct, dobro: melhor.r !== 1 };
}

/** nota de transicao de a para b: 0..1 e um rotulo */
export function transicao(a, b) {
  const ka = a && (a.camelot), kb = b && (b.camelot);
  if (!ka || !kb || !(a.bpm > 0) || !(b.bpm > 0)) return null;
  const tom = relacaoTom(ka, kb), bpm = relacaoBpm(a.bpm, b.bpm);
  let en = 0.7;
  if (a.energia && b.energia) {
    const de = b.energia - a.energia;
    en = de >= 0 && de <= 2 ? 1 : de === -1 ? 0.8 : Math.max(0, 1 - Math.abs(de) / 5);
  }
  let s = 0.55 * tom.s + 0.35 * bpm.s + 0.1 * en;
  if (bpm.s < 0.3 || tom.s <= 0.1) s = Math.min(s, 0.45);
  const nivel = s >= 0.8 ? 'otima' : s >= 0.62 ? 'boa' : s >= 0.45 ? 'possivel' : 'arriscada';
  return { s, nivel, tom, bpm };
}

/* ------------------------------------------------------------------ sinal */

const tabelas = new Map();
function tabelasFFT(n) {
  let t = tabelas.get(n);
  if (t) return t;
  const bits = Math.round(Math.log2(n));
  const rev = new Uint32Array(n);
  for (let i = 0; i < n; i++) { let r = 0, x = i; for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; } rev[i] = r; }
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = -Math.sin(2 * Math.PI * i / n); }
  const hann = new Float64Array(n);
  for (let i = 0; i < n; i++) hann[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
  t = { rev, cos, sin, hann };
  tabelas.set(n, t);
  return t;
}

/** FFT complexa radix-2, no lugar */
export function fft(re, im) {
  const n = re.length, { rev, cos, sin } = tabelasFFT(n);
  for (let i = 0; i < n; i++) {
    const j = rev[i];
    if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let i = 0; i < n; i += size) {
      for (let j = 0, k = 0; j < half; j++, k += step) {
        const a = i + j, b = a + half;
        const tr = re[b] * cos[k] - im[b] * sin[k];
        const ti = re[b] * sin[k] + im[b] * cos[k];
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
      }
    }
  }
}

function coef(tipo, f, fs, Q = Math.SQRT1_2, G = 0) {
  const w = 2 * Math.PI * f / fs, c = Math.cos(w), s = Math.sin(w), al = s / (2 * Q);
  let b0, b1, b2, a0, a1, a2;
  if (tipo === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else if (tipo === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
  else { // prateleira alta
    const A = Math.pow(10, G / 40), r = 2 * Math.sqrt(A) * al;
    b0 = A * ((A + 1) + (A - 1) * c + r); b1 = -2 * A * ((A - 1) + (A + 1) * c); b2 = A * ((A + 1) + (A - 1) * c - r);
    a0 = (A + 1) - (A - 1) * c + r; a1 = 2 * ((A - 1) - (A + 1) * c); a2 = (A + 1) - (A - 1) * c - r;
  }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}
function filtrar(x, k, out = new Float32Array(x.length)) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const { b0, b1, b2, a1, a2 } = k;
  for (let i = 0; i < x.length; i++) {
    const xi = x[i];
    let y = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    if (y > -1e-25 && y < 1e-25) y = 0; // evita numeros subnormais (lentos)
    x2 = x1; x1 = xi; y2 = y1; y1 = y; out[i] = y;
  }
  return out;
}

/** reduz para sr/4 com passa-baixa de 4a ordem antes (evita que pratos virem notas falsas) */
export function reduzir4(x, sr) {
  const k = coef('lp', Math.min(4200, sr / 9), sr);
  const y = filtrar(filtrar(x, k), k);
  const n = Math.floor(y.length / 4), out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = y[i * 4];
  return out;
}

/* ------------------------------------------------------------------ ataque e andamento */

function forcaDeAtaque(x, sr) {
  const N = 1024, H = 128;
  const nq = Math.floor((x.length - N) / H) + 1;
  const fps = sr / H;
  if (nq < 16) return { o: new Float32Array(0), fps, N, H };
  const { hann } = tabelasFFT(N);
  const re = new Float64Array(N), im = new Float64Array(N);
  const kmax = Math.floor(N / 2 * 0.95);
  let ant = new Float32Array(kmax), atu = new Float32Array(kmax);
  const o = new Float32Array(nq);
  for (let t = 0; t < nq; t++) {
    const s = t * H;
    for (let i = 0; i < N; i++) { re[i] = x[s + i] * hann[i]; im[i] = 0; }
    fft(re, im);
    let fl = 0;
    for (let k = 1; k < kmax; k++) {
      const m = Math.log1p(100 * Math.sqrt(re[k] * re[k] + im[k] * im[k]));
      atu[k] = m;
      const d = m - ant[k];
      if (d > 0) fl += d;
    }
    o[t] = t === 0 ? 0 : fl;
    const tt = ant; ant = atu; atu = tt;
  }
  // tira a tendencia lenta e normaliza
  const w = Math.max(3, Math.round(fps * 0.4)), lim = new Float32Array(nq);
  let soma = 0;
  for (let i = 0; i < nq; i++) {
    soma += o[i]; if (i >= w) soma -= o[i - w];
    const media = soma / Math.min(i + 1, w);
    lim[i] = Math.max(0, o[i] - media);
  }
  let m2 = 0; for (let i = 0; i < nq; i++) m2 += lim[i] * lim[i];
  const dp = Math.sqrt(m2 / nq) || 1;
  const sua = new Float32Array(nq);
  for (let i = 0; i < nq; i++) sua[i] = (0.25 * (lim[i - 1] || 0) + 0.5 * lim[i] + 0.25 * (lim[i + 1] || 0)) / dp;
  return { o: sua, fps, N, H };
}

function preferencia(bpm) { const z = Math.log2(bpm / 126) / 0.8; return Math.exp(-0.5 * z * z); }

function andamento(o, fps) {
  const n = o.length;
  if (n < fps * 6) return null;
  const MIN = 55, MAX = 215;
  const Lmax = Math.min(n - 2, Math.ceil(60 * fps / MIN) * 4 + 4);
  const acf = new Float64Array(Lmax + 1);
  for (let L = 1; L <= Lmax; L++) {
    let s = 0; const lim = n - L;
    for (let i = 0; i < lim; i++) s += o[i] * o[i + L];
    acf[L] = s / lim;
  }
  const ac = (x) => { const i = Math.floor(x), f = x - i; return i + 1 > Lmax ? 0 : acf[i] * (1 - f) + acf[i + 1] * f; };
  const pesos = [1, 0.5, 0.33, 0.25];
  let melhor = { b: 120, s: -Infinity }, cand = [];
  for (let b = MIN; b <= MAX; b += 0.25) {
    const L = 60 * fps / b;
    let s = 0;
    for (let k = 1; k <= 4; k++) s += pesos[k - 1] * ac(k * L);
    s *= preferencia(b);
    cand.push({ b, s });
    if (s > melhor.s) melhor = { b, s };
  }
  // confianca: pico contra a media dos candidatos
  const media = cand.reduce((a, c) => a + c.s, 0) / cand.length;
  // refina com pente de fase sobre a faixa inteira
  let fino = { b: melhor.b, s: -Infinity, fase: 0 };
  for (let b = melhor.b - 1.2; b <= melhor.b + 1.2; b += 0.01) {
    const P = 60 * fps / b, nb = Math.floor((n - 1) / P);
    if (nb < 4) continue;
    let melhorFase = 0, ms = -Infinity;
    for (let f = 0; f < P; f += 1) {
      let s = 0;
      for (let j = 0; j < nb; j++) { const i = Math.round(f + j * P); if (i < n) s += o[i]; }
      if (s > ms) { ms = s; melhorFase = f; }
    }
    const s = ms / nb;
    if (s > fino.s) fino = { b, s, fase: melhorFase };
  }
  let bpm = fino.b;
  if (Math.abs(bpm - Math.round(bpm)) < 0.06) bpm = Math.round(bpm);
  bpm = Math.round(bpm * 100) / 100;
  return { bpm, fase: fino.fase, confianca: Math.max(0, Math.min(1, (melhor.s / (media || 1) - 1) / 3)) };
}

/* ------------------------------------------------------------------ tom */

// perfis de Sha'ath (KeyFinder, Mixxx), ordem a partir da tonica. Calibrado contra o Essentia em 60 faixas
// de house, techno e brasilidades: soma de 4 harmonicos e leve preferencia por menor (a pista e menor).
const PERFIL_MAIOR = [6.6, 2.0, 3.5, 2.3, 4.6, 4.0, 2.5, 5.2, 2.4, 3.7, 2.3, 3.4];
const PERFIL_MENOR = [6.5, 2.7, 3.5, 5.4, 2.6, 3.5, 2.5, 5.2, 4.0, 2.7, 4.3, 3.2];
const VIES_MENOR = 0.03;

function pearson(a, b) {
  let ma = 0, mb = 0; for (let i = 0; i < 12; i++) { ma += a[i]; mb += b[i]; }
  ma /= 12; mb /= 12;
  let n = 0, da = 0, db = 0;
  for (let i = 0; i < 12; i++) { const x = a[i] - ma, y = b[i] - mb; n += x * y; da += x * x; db += y * y; }
  return n / (Math.sqrt(da * db) || 1);
}

export function croma(x, sr, op = {}) {
  const N = 8192, H = 4096, fmin = op.fmin || 55, fmax = op.fmax || 1760;
  const harm = op.harm ?? 4, branco = op.branco ?? false;
  const { hann } = tabelasFFT(N);
  const re = new Float64Array(N), im = new Float64Array(N), mag = new Float64Array(N / 2), med = new Float64Array(N / 2);
  const cr = new Float64Array(12);
  const kMin = Math.max(2, Math.ceil(fmin * N / sr)), kMax = Math.min(N / 2 - 3, Math.floor(fmax * N / sr));
  const pesoH = [1, 0.64, 0.41, 0.26, 0.17].slice(0, Math.max(1, harm));
  let quadros = 0;
  for (let s = 0; s + N <= x.length; s += H) {
    let e = 0;
    for (let i = 0; i < N; i++) { const v = x[s + i]; re[i] = v * hann[i]; im[i] = 0; e += v * v; }
    if (e / N < 1e-6) continue; // silencio
    fft(re, im);
    for (let k = 0; k < N / 2; k++) mag[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]);
    if (branco) {
      // media local num terco de oitava: so conta pico que sobressai do ruido (bumbo, pratos)
      let soma = 0, a = 0, z = 0;
      for (let k = kMin; k <= kMax; k++) {
        const lo = Math.max(1, Math.floor(k / 1.12)), hi = Math.min(N / 2 - 1, Math.ceil(k * 1.12));
        while (z < hi) { z++; soma += mag[z]; }
        while (a < lo) { soma -= mag[a]; a++; }
        med[k] = soma / Math.max(1, z - a + 1);
      }
    }
    const f = new Float64Array(12); let tot = 0;
    for (let k = kMin; k <= kMax; k++) {
      const m0 = mag[k];
      if (!(m0 > mag[k - 1] && m0 >= mag[k + 1])) continue;
      if (branco && m0 < med[k] * 1.4) continue;
      // interpolacao parabolica: frequencia real do pico
      const al = Math.log(mag[k - 1] + 1e-12), be = Math.log(m0 + 1e-12), ga = Math.log(mag[k + 1] + 1e-12);
      const d = 0.5 * (al - ga) / (al - 2 * be + ga || 1e-12);
      const fr = (k + (d > -1 && d < 1 ? d : 0)) * sr / N;
      const v = branco ? m0 / (med[k] || 1) - 1 : m0;
      for (let h = 0; h < pesoH.length; h++) {
        const fh = fr / (h + 1);
        if (fh < 27) break;
        const midi = 69 + 12 * Math.log2(fh / 440), r = Math.round(midi), c = Math.cos(Math.PI * (midi - r));
        const w = v * c * c * pesoH[h];
        f[((r % 12) + 12) % 12] += w; tot += w;
      }
    }
    if (tot <= 0) continue;
    for (let i = 0; i < 12; i++) cr[i] += f[i] / tot;
    quadros++;
  }
  return quadros ? cr : null;
}

export function tom(cr, perfis = [PERFIL_MAIOR, PERFIL_MENOR], vies = VIES_MENOR) {
  if (!cr) return null;
  const notas = [];
  for (let r = 0; r < 12; r++) {
    const rot = new Float64Array(12);
    for (let i = 0; i < 12; i++) rot[i] = cr[(i + r) % 12];
    notas.push({ pc: r, menor: false, s: pearson(rot, perfis[0]) });
    notas.push({ pc: r, menor: true, s: pearson(rot, perfis[1]) + vies });
  }
  notas.sort((a, b) => b.s - a.s);
  const [m] = notas;
  return { pc: m.pc, menor: m.menor, camelot: camelotDe(m.pc, m.menor), nome: nomeDoTom(m.pc, m.menor), // a correlacao absoluta preve o acerto (as margens nao): abaixo de 0,66 o acerto cai de 72% para 35%
    confianca: Math.max(0, Math.min(1, (m.s - 0.5) / 0.4)) };
}

/* ------------------------------------------------------------------ volume, qualidade, onda */

function volume(x, sr) {
  const k1 = coef('sh', 1500, sr, Math.SQRT1_2, 4), k2 = coef('hp', 38, sr, 0.5);
  const y = filtrar(filtrar(x, k1), k2);
  const B = Math.round(sr * 0.4), H = Math.round(sr * 0.1), blocos = [];
  // soma cumulativa de quadrados para blocos rapidos
  for (let s = 0; s + B <= y.length; s += H) {
    let e = 0; for (let i = s; i < s + B; i++) e += y[i] * y[i];
    blocos.push(e / B);
  }
  if (!blocos.length) return null;
  const lu = (z) => -0.691 + 10 * Math.log10(2 * z + 1e-20); // mono aproximando estereo correlato
  const abs = blocos.filter((z) => lu(z) > -70);
  if (!abs.length) return -70;
  const rel = lu(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
  const fin = abs.filter((z) => lu(z) > rel);
  return Math.round(lu(fin.reduce((a, b) => a + b, 0) / fin.length) * 10) / 10;
}

function espectroMedio(x, sr) {
  const N = 8192, n = x.length;
  const { hann } = tabelasFFT(N);
  const re = new Float64Array(N), im = new Float64Array(N), pot = new Float64Array(N / 2);
  const ini = Math.floor(n * 0.1), fim = Math.floor(n * 0.9) - N;
  if (fim <= ini) return null;
  const Q = 60; let usados = 0;
  for (let q = 0; q < Q; q++) {
    const s = ini + Math.floor((fim - ini) * q / (Q - 1));
    let e = 0;
    for (let i = 0; i < N; i++) { const v = x[s + i]; re[i] = v * hann[i]; im[i] = 0; e += v * v; }
    if (e / N < 1e-5) continue;
    fft(re, im);
    for (let k = 0; k < N / 2; k++) pot[k] += re[k] * re[k] + im[k] * im[k];
    usados++;
  }
  if (!usados) return null;
  for (let k = 0; k < N / 2; k++) pot[k] /= usados;
  return { pot, N };
}

function qualidade(esp, sr, extensao) {
  if (!esp) return { nivel: 'indefinida', corte: null };
  const { pot, N } = esp, hz = sr / N;
  const banda = 100, nb = Math.floor(sr / 2 / banda);
  const db = new Float64Array(nb);
  for (let b = 0; b < nb; b++) {
    let s = 0, c = 0;
    for (let k = Math.floor(b * banda / hz); k < Math.floor((b + 1) * banda / hz) && k < pot.length; k++) { s += pot[k]; c++; }
    db[b] = 10 * Math.log10((c ? s / c : 0) + 1e-30);
  }
  const media = (a, z) => { let s = 0, q = 0; for (let b = Math.max(0, a); b <= Math.min(nb - 1, z); b++) { s += db[b]; q++; } return q ? s / q : -300; };
  const ref = media(10, 50);
  // parede: a maior queda entre 400 Hz antes e 400 Hz depois, procurada de 11 kHz ate perto do fim
  let melhor = { b: -1, queda: 0 };
  for (let b = 110; b < nb - 6; b++) {
    const queda = media(b - 5, b - 1) - media(b + 2, b + 6);
    if (queda > melhor.queda) melhor = { b, queda };
  }
  const corteHz = (melhor.b + 1) * banda;
  // depois da parede o espectro fica raso (piso de ruido); queda natural continua descendo devagar
  const antes = media(melhor.b - 5, melhor.b - 1), acima = media(melhor.b + 2, Math.min(nb - 1, melhor.b + 25));
  const plato = Math.abs(media(melhor.b + 3, melhor.b + 12) - media(melhor.b + 13, melhor.b + 25)) < 4;
  const parede = melhor.b > 0 && melhor.queda > 15 && antes > ref - 70 && (acima < antes - 20 || plato);
  const semPerda = /^(wav|wave|aif|aiff|flac|alac)$/i.test(extensao || '');
  let nivel;
  if (!parede || corteHz >= 19600) nivel = 'alta';
  else if (semPerda) nivel = 'falsa';
  else if (corteHz < 17400) nivel = 'baixa';
  else nivel = 'media';
  return { nivel, corte: parede ? corteHz : null };
}

function brilho(esp, sr) {
  if (!esp) return 0.5;
  const { pot, N } = esp, hz = sr / N;
  let s = 0, p = 0;
  for (let k = Math.ceil(200 / hz); k < Math.min(pot.length, 10000 / hz); k++) { const m = Math.sqrt(pot[k]); s += m * k * hz; p += m; }
  const cent = p ? s / p : 1500;
  return Math.max(0, Math.min(1, (cent - 700) / 2800));
}

/** onda em 3 faixas (graves, medios, agudos) e envelope de graves para achar o drop */
function onda(x, sr, colunas) {
  const low = filtrar(x, coef('lp', 220, sr)), high = filtrar(x, coef('hp', 3200, sr));
  const n = x.length, passo = n / colunas;
  const amp = new Float32Array(colunas), gl = new Float32Array(colunas), gm = new Float32Array(colunas), ga = new Float32Array(colunas);
  for (let c = 0; c < colunas; c++) {
    const a = Math.floor(c * passo), z = Math.min(n, Math.floor((c + 1) * passo));
    let pk = 0, sl = 0, sm = 0, sh = 0;
    for (let i = a; i < z; i++) {
      const v = x[i], l = low[i], h = high[i], m = v - l - h;
      const av = v < 0 ? -v : v; if (av > pk) pk = av;
      sl += l * l; sm += m * m; sh += h * h;
    }
    const q = Math.max(1, z - a);
    amp[c] = pk; gl[c] = Math.sqrt(sl / q); gm[c] = Math.sqrt(sm / q); ga[c] = Math.sqrt(sh / q);
  }
  let mx = 0, mr = 0;
  for (let c = 0; c < colunas; c++) { if (amp[c] > mx) mx = amp[c]; mr = Math.max(mr, gl[c], gm[c], ga[c]); }
  const q8 = (arr, m) => { const o = new Uint8Array(colunas); for (let c = 0; c < colunas; c++) o[c] = Math.min(255, Math.round(arr[c] / (m || 1) * 255)); return o; };
  return { amp: q8(amp, mx), graves: q8(gl, mr), medios: q8(gm, mr), agudos: q8(ga, mr * 0.6), envGraves: gl };
}

/** sugere entrada, drop e saida em blocos de 8 compassos */
function sugerirCues(env, duracao, bpm, beat0) {
  if (!(bpm > 0) || !env.length) return { entrada: beat0 || 0 };
  const seg = 60 / bpm * 32, cols = env.length, porSeg = cols / duracao;
  const blocos = [];
  for (let t = beat0; t < duracao - 1; t += seg) {
    const a = Math.floor(t * porSeg), z = Math.min(cols, Math.floor((t + seg) * porSeg));
    let s = 0; for (let i = a; i < z; i++) s += env[i];
    blocos.push({ t, e: z > a ? s / (z - a) : 0 });
  }
  if (blocos.length < 3) return { entrada: beat0 };
  const max = Math.max(...blocos.map((b) => b.e)) || 1;
  let drop = null;
  for (let i = 1; i < blocos.length; i++) if (blocos[i].e >= 0.82 * max && blocos[i - 1].e < 0.6 * max) { drop = blocos[i].t; break; }
  if (drop == null) { const b = blocos.find((b) => b.e >= 0.82 * max); if (b && b.t > beat0 + 0.5) drop = b.t; }
  let ultimo = -1;
  for (let i = blocos.length - 1; i >= 0; i--) if (blocos[i].e >= 0.82 * max) { ultimo = i; break; }
  const saida = ultimo >= 0 && ultimo + 1 < blocos.length ? blocos[ultimo + 1].t : null;
  const r = (v) => (v == null ? null : Math.round(v * 1000) / 1000);
  return { entrada: r(beat0), drop: r(drop), saida: r(saida) };
}

/* ------------------------------------------------------------------ analise completa */

/**
 * mono: Float32Array do audio (sr normalmente 44100)
 * op: { extensao, pico (dBFS medido nos canais originais), bpmEscrito, colunas }
 */
export function analisar(mono, sr, op = {}) {
  const duracao = mono.length / sr;
  if (duracao < 4) throw new Error('curta');
  const colunas = op.colunas || 600;

  // andamento: no maximo 8 minutos do meio
  const x4 = reduzir4(mono, sr), sr4 = sr / 4;
  const maxA = Math.floor(sr4 * 480);
  const ofs = x4.length > maxA ? Math.floor((x4.length - maxA) / 2) : 0;
  const trecho = ofs ? x4.subarray(ofs, ofs + maxA) : x4;
  const at = forcaDeAtaque(trecho, sr4);
  let an = andamento(at.o, at.fps);
  let bpm = an ? an.bpm : null, beat0 = 0;
  if (bpm && op.bpmEscrito > 0) {
    // tag do arquivo (Beatport, loja) decide a oitava quando o calculo cai na metade ou no dobro
    for (const r of [2, 0.5]) if (Math.abs(bpm * r - op.bpmEscrito) / op.bpmEscrito < 0.03) bpm = Math.round(bpm * r * 100) / 100;
  }
  if (an) {
    const periodo = 60 / bpm;
    // o fluxo espectral acusa o ataque quando ele chega a ~3/4 da janela (medido com bumbos sinteticos)
    const t = (ofs + an.fase * at.H + at.N * 0.78) / sr4;
    beat0 = t - Math.floor(t / periodo) * periodo;
    if (beat0 > periodo - 0.025) beat0 = Math.max(0, beat0 - periodo);
    beat0 = Math.round(beat0 * 1000) / 1000;
  }

  // tom: ate 6 minutos do meio
  const maxK = Math.floor(sr4 * 360);
  const ofk = x4.length > maxK ? Math.floor((x4.length - maxK) / 2) : 0;
  const t = tom(croma(ofk ? x4.subarray(ofk, ofk + maxK) : x4, sr4));

  const lufs = volume(mono, sr);
  const esp = espectroMedio(mono, sr);
  const q = qualidade(esp, sr, op.extensao);
  const on = onda(mono, sr, colunas);

  // energia 1..10: volume, ataques por segundo, brilho e andamento
  let picos = 0;
  for (let i = 1; i < at.o.length - 1; i++) if (at.o[i] > 1.6 && at.o[i] >= at.o[i - 1] && at.o[i] > at.o[i + 1]) picos++;
  const ataques = at.o.length ? picos / (at.o.length / at.fps) : 0;
  const cl = (v) => Math.max(0, Math.min(1, v));
  const e = 0.42 * cl(((lufs ?? -20) + 17) / 11) + 0.23 * cl(ataques / 5) + 0.2 * brilho(esp, sr) + 0.15 * cl(((bpm || 110) - 85) / 55);
  const energia = Math.max(1, Math.min(10, Math.round(1 + e * 9)));

  return {
    motor: VERSAO_MOTOR,
    duracao: Math.round(duracao * 100) / 100,
    bpm, beat0, confBpm: an ? Math.round(an.confianca * 100) / 100 : 0,
    camelot: t ? t.camelot : null, tom: t ? t.nome : null, confTom: t ? Math.round(t.confianca * 100) / 100 : 0,
    lufs, pico: op.pico ?? null,
    qualidade: q.nivel, corte: q.corte,
    energia,
    onda: { amp: on.amp, graves: on.graves, medios: on.medios, agudos: on.agudos },
    cues: sugerirCues(on.envGraves, duracao, bpm, beat0)
  };
}
