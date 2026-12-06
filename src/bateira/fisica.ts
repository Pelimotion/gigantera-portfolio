/**
 * FISICA da bateira. Sem dependencias do resto da noite (a rota usa estas contas antes de existir cena).
 *
 * O casco e um corpo no plano da agua: tem massa, inercia de giro e quilha (anda facil para a frente, resiste de lado,
 * e por isso escorrega um pouco na curva). Quem pilota e um piloto: persegue um ponto da rota um pouco adiante,
 * desvia do que ve pela proa e acerta a velocidade com o "coelho" da rota (s). Colisao: o casco e uma fileira de
 * circulos da popa a proa contra caixas e rodas no chao do mar; o choque devolve pouco, freia, gira e balanca.
 * Em cima disso, o mar: arfagem, cabeceio e balanco seguem a onda por molas amortecidas, e a curva aderna.
 * Boias de sino sao corpos leves presos a poita: o casco empurra, ela deita, badala e volta.
 */
export interface Obst { tipo: 0 | 1; x: number; z: number; hx: number; hz: number; c: number; s: number; r: number; raio: number }

/** caixa ou roda no mundo, a partir de uma pegada local girada por g em torno de (cx, cz) */
export function noMundo(p: { tipo: 'caixa' | 'roda'; x: number; z: number; hx?: number; hz?: number; a?: number; r?: number }, cx: number, cz: number, g: number): Obst {
  const cg = Math.cos(g), sg = Math.sin(g), x = cx + p.x * cg + p.z * sg, z = cz - p.x * sg + p.z * cg;
  if (p.tipo === 'roda') return { tipo: 1, x, z, hx: 0, hz: 0, c: 1, s: 0, r: p.r!, raio: p.r! };
  const a = g + (p.a || 0);
  return { tipo: 0, x, z, hx: p.hx!, hz: p.hz!, c: Math.cos(a), s: Math.sin(a), r: 0, raio: Math.hypot(p.hx!, p.hz!) };
}
/** distancia com sinal do ponto a forma (negativa dentro) */
export function dist(o: Obst, px: number, pz: number) {
  const dx = px - o.x, dz = pz - o.z;
  if (o.tipo === 1) return Math.hypot(dx, dz) - o.r;
  const lx = Math.abs(dx * o.c - dz * o.s) - o.hx, lz = Math.abs(dx * o.s + dz * o.c) - o.hz;
  return Math.hypot(Math.max(lx, 0), Math.max(lz, 0)) + Math.min(Math.max(lx, lz), 0);
}
/** normal para fora (gradiente da distancia) */
const N = { x: 0, z: 0 };
export function normal(o: Obst, px: number, pz: number) {
  if (o.tipo === 1) { const dx = px - o.x, dz = pz - o.z, l = Math.hypot(dx, dz) || 1; N.x = dx / l; N.z = dz / l; return N; }
  const e = 0.06, gx = dist(o, px + e, pz) - dist(o, px - e, pz), gz = dist(o, px, pz + e) - dist(o, px, pz - e), l = Math.hypot(gx, gz) || 1; N.x = gx / l; N.z = gz / l; return N;
}
/** a menor distancia de um ponto a qualquer forma da lista */
export function folgaEm(lista: Obst[], px: number, pz: number) { let m = 1e9; for (const o of lista) { if (Math.hypot(px - o.x, pz - o.z) - o.raio > m) continue; m = Math.min(m, dist(o, px, pz)); } return m; }

const envolve = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** boia de sino: presa a poita por um cabo frouxo, deita quando empurrada */
export class Boia {
  x: number; z: number; vx = 0; vz = 0; ix = 0; iz = 0; vix = 0; viz = 0; r = 0.68; batida = 0;
  constructor(public ax: number, public az: number) { this.x = ax; this.z = az; }
  passo(dt: number) {
    // o cabo so puxa quando estica; a agua freia
    const dx = this.x - this.ax, dz = this.z - this.az, d = Math.hypot(dx, dz), k = d > 0.6 ? 2.2 * (d - 0.6) / d : 0;
    this.vx += (-dx * k - this.vx * 0.9) * dt; this.vz += (-dz * k - this.vz * 0.9) * dt; this.x += this.vx * dt; this.z += this.vz * dt;
    // o lastro endireita: pendulo amortecido
    this.vix += (-this.ix * 7 - this.vix * 1.6) * dt; this.viz += (-this.iz * 7 - this.viz * 1.6) * dt; this.ix += this.vix * dt; this.iz += this.viz * dt;
    this.batida = Math.max(0, this.batida - dt);
  }
}

const AMOSTRAS = [-3.5, -1.8, 0, 1.8, 3.3], LARG = [0.82, 0.92, 0.92, 0.8, 0.5];
export type Onda = (x: number, z: number, t: number) => number;

export class Casco {
  x = 0; z = 0; vx = 0; vz = 0; psi = 0; w = 0;
  y = 0; vy = 0; cab = 0; vcab = 0; rol = 0; vrol = 0;
  /** forca do ultimo choque (para som, camera e agua), e onde foi */
  choque = 0; cx = 0; cz = 0; boia: Boia | null = null;
  get u() { return this.vx * Math.sin(this.psi) - this.vz * Math.cos(this.psi); }
  colocar(x: number, z: number, psi: number) { this.x = x; this.z = z; this.psi = psi; this.vx = this.vz = this.w = 0; this.vy = this.vcab = this.vrol = 0; this.cab = this.rol = 0; }
  /**
   * alvo: onde o coelho da rota esta agora. mira: o ponto adiante que o piloto persegue. uAlvo: a velocidade da noite.
   * rumoFixo: quando a noite manda olhar para um lado (aurora), o piloto so gira.
   */
  passo(dt: number, ax: number, az: number, mx: number, mz: number, uAlvo: number, rumoFixo: number | null, obst: Obst[], boias: Boia[], t: number, onda: Onda, solto = 1) {
    const n = Math.ceil(dt / 0.017), h = dt / n; this.choque = Math.max(0, this.choque - dt * 3); this.boia = null;
    for (let k = 0; k < n; k++) this.sub(h, ax, az, mx, mz, uAlvo, rumoFixo, obst, boias, solto);
    this.mar(dt, t, onda);
  }
  private sub(dt: number, ax: number, az: number, mx: number, mz: number, uAlvo: number, rumoFixo: number | null, obst: Obst[], boias: Boia[], solto: number) {
    let hx = Math.sin(this.psi), hz = -Math.cos(this.psi); const u0 = this.vx * hx + this.vz * hz;
    // o piloto olha pela proa e desvia do que vem
    const olho = 3.2 + Math.max(0, u0) * 1.3, ox = this.x + hx * olho, oz = this.z + hz * olho; let sx = mx, sz = mz;
    for (const o of obst) { if (Math.hypot(ox - o.x, oz - o.z) - o.raio > 9) continue; const d = dist(o, ox, oz); if (d < 5.5) { const nn = normal(o, ox, oz); const f = (5.5 - d) * 1.6; sx += nn.x * f; sz += nn.z * f; } }
    for (const b of boias) { const dx = ox - b.x, dz = oz - b.z, d = Math.hypot(dx, dz); if (d < 3.4 && d > 0.01) { const f = (3.4 - d) * 0.9; sx += (dx / d) * f; sz += (dz / d) * f; } }
    // leme e remo: a proa procura o ponto; com o barco parado o giro e de remo, mais fraco
    const quer = rumoFixo ?? (Math.hypot(sx - this.x, sz - this.z) > 0.4 ? Math.atan2(sx - this.x, -(sz - this.z)) : this.psi), erro = envolve(quer - this.psi);
    const efe = 0.4 + 0.6 * clamp(Math.abs(u0) / 2.5, 0, 1);
    this.w += (clamp(erro, -1, 1) * 2.6 * efe * solto - this.w * 2.5) * dt; this.w = clamp(this.w, -0.85, 0.85); this.psi = envolve(this.psi + this.w * dt);
    hx = Math.sin(this.psi); hz = -Math.cos(this.psi); const dx = Math.cos(this.psi), dz = Math.sin(this.psi);
    // velocidade: acompanha o coelho sem passar dele; a quilha come a velocidade de lado
    let u = this.vx * hx + this.vz * hz, l = this.vx * dx + this.vz * dz; const frente = (ax - this.x) * hx + (az - this.z) * hz;
    const uq = clamp(uAlvo + frente * 0.9, -0.5, uAlvo + 3.2) * (rumoFixo === null ? Math.max(0.25, Math.cos(erro)) : 0.3);
    u += clamp((uq - u) * 1.5, -2.4, 1.7) * dt * solto; u -= u * Math.abs(u) * 0.006 * dt; l *= Math.exp(-dt * 2.3);
    this.vx = hx * u + dx * l; this.vz = hz * u + dz * l; this.x += this.vx * dt; this.z += this.vz * dt;
    // choques: estaticos
    for (let i = 0; i < AMOSTRAS.length; i++) {
      const k = AMOSTRAS[i], R = LARG[i], px = this.x + hx * k, pz = this.z + hz * k;
      for (const o of obst) {
        if (Math.hypot(px - o.x, pz - o.z) - o.raio > R) continue; const d = dist(o, px, pz); if (d >= R) continue;
        const nn = normal(o, px, pz), pen = R - d; this.x += nn.x * pen; this.z += nn.z * pen; this.bater(nn.x, nn.z, k, 1, px, pz);
      }
      // boias: leves, levam quase toda a correcao
      for (const b of boias) {
        const ddx = px - b.x, ddz = pz - b.z, d = Math.hypot(ddx, ddz), min = R + b.r; if (d >= min || d < 1e-4) continue;
        const nx = ddx / d, nz = ddz / d, pen = min - d; this.x += nx * pen * 0.12; this.z += nz * pen * 0.12; b.x -= nx * pen * 0.88; b.z -= nz * pen * 0.88;
        const rel = (this.vx - b.vx) * nx + (this.vz - b.vz) * nz;
        if (rel < 0) { const j = -1.3 * rel; b.vx -= nx * j * 0.88; b.vz -= nz * j * 0.88; this.vx += nx * j * 0.12; this.vz += nz * j * 0.12; b.vix -= nx * j * 1.4; b.viz -= nz * j * 1.4; if (j > 0.25 && b.batida <= 0) { b.batida = 0.8; this.boia = b; } this.choque = Math.max(this.choque, j * 0.12); this.cx = b.x; this.cz = b.z; }
      }
    }
  }
  /** choque com algo que nao se mexe: devolve 15%, raspa, gira pelo braco e sacode o casco */
  private bater(nx: number, nz: number, k: number, massa: number, px: number, pz: number) {
    const vn = this.vx * nx + this.vz * nz; if (vn >= 0) return;
    const j = -(1.15 * vn) * massa, tx = -nz, tz = nx, vt = this.vx * tx + this.vz * tz;
    this.vx += nx * j - tx * vt * 0.08; this.vz += nz * j - tz * vt * 0.08;
    const dx = Math.cos(this.psi), dz = Math.sin(this.psi); this.w += (j * k * (nx * dx + nz * dz)) / 5.9;
    this.vrol += j * 0.5 * (nx * dx + nz * dz); this.vcab -= j * 0.12 * Math.sign(k); this.choque = Math.max(this.choque, j); this.cx = px; this.cz = pz;
  }
  /** arfagem, cabeceio e balanco: molas amortecidas atras da onda; a curva aderna para fora, a remada levanta a proa */
  private mar(dt: number, t: number, onda: Onda) {
    const hx = Math.sin(this.psi), hz = -Math.cos(this.psi), dx = Math.cos(this.psi), dz = Math.sin(this.psi);
    const pr = onda(this.x + hx * 3, this.z + hz * 3, t), po = onda(this.x - hx * 3, this.z - hz * 3, t), bo = onda(this.x + dx * 0.85, this.z + dz * 0.85, t), be = onda(this.x - dx * 0.85, this.z - dz * 0.85, t);
    const u = this.u, yA = (pr + po + bo + be) * 0.25 * 0.85 - 0.02, cA = Math.atan2(pr - po, 6) * 0.8 + clamp(u, 0, 7) * 0.006, rA = Math.atan2(bo - be, 1.7) * 0.45 + clamp(this.w * u * 0.05, -0.09, 0.09);
    const n = Math.ceil(dt / 0.017), h = dt / n;
    for (let k = 0; k < n; k++) {
      this.vy += ((yA - this.y) * 16 - this.vy * 4.5) * h; this.y += this.vy * h;
      this.vcab += ((cA - this.cab) * 12 - this.vcab * 4) * h; this.cab += this.vcab * h;
      this.vrol += ((rA - this.rol) * 9 - this.vrol * 2.2) * h; this.rol += this.vrol * h;
    }
    this.cab = clamp(this.cab, -0.25, 0.25); this.rol = clamp(this.rol, -0.3, 0.3);
  }
}
