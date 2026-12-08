/**
 * O REGISTRO DA NOITE: o quinhao de cada um.
 * Ninguem leva a mesma coisa: a fotografia e de cima, na areia molhada, com o nome que a pessoa escreveu com o dedo
 * (ou so as pegadas), a rede e o que ficou dela; embaixo, o traco da noite inteira (o caminho que o casco fez, onde a
 * lamparina acendeu, as obras que vieram), a data, a lua daquela noite de verdade e o numero da noite.
 * Duas revelacoes (papel e cianotipo), dois formatos (story 9:16 e post 4:5) e um video curto: a onda levando o nome.
 * Tudo e desenhado aqui, neste aparelho. Nada sai dele sem a pessoa mandar.
 */
import { EN, t } from './idioma';

export type Formato = 'story' | 'post';
export type Revelacao = 'papel' | 'ciano';
export interface Amostra { s: number; ox: number; luz: boolean }
export interface DadosNoite {
  numero: string; fim: Date; segundos: number; boias: number; boiasTotal: number; assinatura: string; pescadas: number; obras: number;
  /** o caminho: s ao longo da rota, desvio lateral, lamparina acesa */
  traco: Amostra[]; comprimento: number;
  /** cada hora: onde comeca (s), rotulo, se tinha obra e se ela veio */
  horas: { s: number; hora: string; obra: boolean; veio: boolean }[];
  nome: boolean;
}

const MEDIDA: Record<Formato, [number, number]> = { story: [1080, 1920], post: [1080, 1350] };
/** retangulo da foto em cada formato */
const FOTO: Record<Formato, [number, number, number, number]> = { story: [64, 64, 952, 1176], post: [64, 64, 952, 760] };
const SERIFA = "'Cormorant Garamond', Garamond, Georgia, serif", MONO = "'Space Mono', ui-monospace, monospace";
const TINTA: Record<Revelacao, { papel: string; tinta: string; fraca: string; luz: string; lamp: string }> = {
  papel: { papel: '#ece6da', tinta: '#1d1f22', fraca: '#6f6a60', luz: '#c98a2e', lamp: '#d48a22' },
  ciano: { papel: '#123a6b', tinta: '#eef4f8', fraca: '#9fb8d2', luz: '#ffffff', lamp: '#ffffff' }
};

/** a lua daquela noite: fracao do ciclo (0 nova, .5 cheia) e quanto dela esta acesa */
export function lua(d: Date) {
  const S = 29.530588853, f = ((((d.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % S) + S) % S / S, acesa = Math.round(((1 - Math.cos(2 * Math.PI * f)) / 2) * 100);
  const nome = f < 0.035 || f > 0.965 ? 'lua nova' : f < 0.465 ? 'lua crescente' : f < 0.535 ? 'lua cheia' : 'lua minguante';
  return { f, acesa, nome: t(nome) };
}
const dataLonga = (d: Date) => {
  const h = `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`;
  try { return `${d.toLocaleDateString(EN ? 'en-GB' : 'pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}, ${h}`; } catch { return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}, ${h}`; }
};

/** a copia em papel: um pouco de contraste e o morno de foto revelada (o filtro do canvas roda na placa; onde nao houver, sai a foto crua) */
const PAPEL = 'contrast(1.14) saturate(1.12) sepia(.2) brightness(1.03)';
/** papel: grao e fibra, uma vez so */
function papel(w: number, h: number, cor: string, ciano: boolean) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.fillStyle = cor; x.fillRect(0, 0, w, h);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 2600; i++) { x.fillStyle = ciano ? `rgba(255,255,255,${r() * 0.05})` : `rgba(60,45,20,${r() * 0.05})`; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
  x.lineWidth = 0.6; for (let i = 0; i < 420; i++) { const a = r() * 6.28, l = 4 + r() * 16, px = r() * w, py = r() * h; x.strokeStyle = ciano ? `rgba(255,255,255,${r() * 0.06})` : `rgba(80,60,30,${r() * 0.07})`; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 1) * l * 0.5, py + Math.sin(a + 1) * l * 0.5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  // a borda do papel escurece um pouco, como cianotipo exposto a mao
  const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, ciano ? 'rgba(0,10,30,.35)' : 'rgba(70,50,20,.16)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  return c;
}

export class Registro {
  foto: HTMLCanvasElement | null = null; video: Blob | null = null; tipoVideo = '';
  private grav: { rec: MediaRecorder; partes: Blob[]; c: HTMLCanvasElement; x: CanvasRenderingContext2D; fundo: HTMLCanvasElement; r: number[]; fim: Promise<void> } | null = null;
  private papeis = new Map<string, HTMLCanvasElement>();
  constructor(public d: DadosNoite) {}

  /** guarda o quadro que esta na tela agora (chamar logo depois de desenhar, no mesmo quadro) */
  fotografar(tela: HTMLCanvasElement) { const c = document.createElement('canvas'); c.width = tela.width; c.height = tela.height; c.getContext('2d')?.drawImage(tela, 0, 0); this.foto = c; }

  private papel(w: number, h: number, r: Revelacao) { const k = `${w}x${h}${r}`; if (!this.papeis.has(k)) this.papeis.set(k, papel(w, h, TINTA[r].papel, r === 'ciano')); return this.papeis.get(k)!; }

  /** a imagem cobrindo o retangulo, sem esticar */
  private cobrir(x: CanvasRenderingContext2D, im: CanvasImageSource & { width: number; height: number }, rx: number, ry: number, rw: number, rh: number) {
    const k = Math.max(rw / im.width, rh / im.height), sw = rw / k, sh = rh / k; x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, rx, ry, rw, rh);
  }
  /** cianotipo: a luz vira branco, a sombra vira azul da Prussia */
  private tonalizar(x: CanvasRenderingContext2D, rx: number, ry: number, rw: number, rh: number) {
    const im = x.getImageData(rx, ry, rw, rh), p = im.data;
    for (let i = 0; i < p.length; i += 4) { const l = Math.min(1, Math.pow((p[i] * 0.3 + p[i + 1] * 0.55 + p[i + 2] * 0.15) / 255, 0.85) * 1.12); p[i] = 18 + l * 222; p[i + 1] = 58 + l * 186; p[i + 2] = 107 + l * 141; }
    x.putImageData(im, rx, ry);
  }

  /** o painel de baixo: nome da noite, data e lua, o traco, a frase, a assinatura */
  private painel(x: CanvasRenderingContext2D, f: Formato, r: Revelacao) {
    const [W, H] = MEDIDA[f], [, fy, , fh] = FOTO[f], T = TINTA[r], d = this.d, lu = lua(d.fim), M = 64; let y = fy + fh + (f === 'story' ? 92 : 66);
    x.textBaseline = 'alphabetic'; x.fillStyle = T.tinta; x.font = `600 ${f === 'story' ? 66 : 54}px ${SERIFA}`; x.textAlign = 'left'; x.fillText('Bateira', M, y);
    x.font = `400 ${f === 'story' ? 24 : 21}px ${MONO}`; x.textAlign = 'right'; x.fillStyle = T.fraca; x.fillText(`${t('noite nº')} ${d.numero}`, W - M, y - 8);
    y += f === 'story' ? 50 : 40; x.textAlign = 'left'; x.fillText(`${dataLonga(d.fim)}  ·  ${lu.nome}, ${lu.acesa}%`, M, y);
    // o traco da noite: o casco de 18h a 5h, com a lamparina em cor e as obras em ponto
    const tx = M, tw = W - 2 * M, ty = y + (f === 'story' ? 92 : 70), th = f === 'story' ? 64 : 46, X = (s: number) => tx + (s / d.comprimento) * tw;
    x.strokeStyle = T.fraca; x.globalAlpha = 0.35; x.lineWidth = 1; x.setLineDash([2, 6]); x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx + tw, ty); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
    const mx = Math.max(4, ...d.traco.map((a) => Math.abs(a.ox))); x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 1; i < d.traco.length; i++) { const a = d.traco[i - 1], b = d.traco[i]; if (b.s < a.s - 1 || b.s - a.s > 40) continue; /* volta ou salto de hora: nao liga os pontos */ x.strokeStyle = b.luz ? T.lamp : T.tinta; x.lineWidth = b.luz ? 3.4 : 1.6; x.beginPath(); x.moveTo(X(a.s), ty - (a.ox / mx) * th * 0.5); x.lineTo(X(b.s), ty - (b.ox / mx) * th * 0.5); x.stroke(); }
    x.font = `400 ${f === 'story' ? 17 : 15}px ${MONO}`; x.textAlign = 'center';
    d.horas.forEach((h, i) => { const hx = X(h.s); if (h.obra) { x.beginPath(); x.arc(hx, ty + th * 0.62, 6.5, 0, 6.29); if (h.veio) { x.fillStyle = T.luz; x.fill(); } else { x.strokeStyle = T.fraca; x.lineWidth = 1.4; x.stroke(); } } if (i % 2 === 0 || f === 'story') { x.fillStyle = T.fraca; x.fillText(h.hora, hx, ty + th * 0.62 + 30); } });
    // a frase da noite e a medida
    y = ty + th + (f === 'story' ? 118 : 84); x.textAlign = 'left'; x.fillStyle = T.tinta; x.font = `italic 500 ${f === 'story' ? 50 : 40}px ${SERIFA}`; x.fillText(d.assinatura, M, y, tw);
    y += f === 'story' ? 56 : 44; x.font = `400 ${f === 'story' ? 21 : 18}px ${MONO}`; x.fillStyle = T.fraca;
    const min = Math.floor(d.segundos / 60), seg = d.segundos % 60;
    x.fillText(`${t('quinhão')} ${d.pescadas} ${t('de')} ${d.obras} ${t('obras')}  ·  ${min} min ${String(seg).padStart(2, '0')} s ${t('no mar')}  ·  ${d.boias} ${t('de')} ${d.boiasTotal} ${t('boias')}`, M, y, tw);
    // rodape
    x.font = `500 ${f === 'story' ? 30 : 26}px ${SERIFA}`; x.fillStyle = T.tinta; x.fillText('Gigantera', M, H - M + 4); x.font = `400 ${f === 'story' ? 19 : 17}px ${MONO}`; x.fillStyle = T.fraca; x.textAlign = 'right'; x.fillText('Felipe Conceição  ·  gigantera.xyz/bateira', W - M, H - M);
    x.textAlign = 'left';
  }

  /** a foto composta, no canvas dado (que ganha a medida do formato) */
  compor(alvo: HTMLCanvasElement, f: Formato, r: Revelacao) {
    const [W, H] = MEDIDA[f], [fx, fy, fw, fh] = FOTO[f]; alvo.width = W; alvo.height = H; const x = alvo.getContext('2d'); if (!x) return;
    x.drawImage(this.papel(W, H, r), 0, 0);
    if (this.foto) { if (r === 'papel') x.filter = PAPEL; this.cobrir(x, this.foto, fx, fy, fw, fh); x.filter = 'none'; if (r === 'ciano') this.tonalizar(x, fx, fy, fw, fh); }
    // a moldura: fina, como foto colada no caderno
    x.strokeStyle = TINTA[r].tinta; x.globalAlpha = 0.5; x.lineWidth = 1.2; x.strokeRect(fx + 0.5, fy + 0.5, fw - 1, fh - 1); x.globalAlpha = 1;
    this.painel(x, f, r);
  }

  /** o video da onda levando o nome: story, papel, 30 quadros por segundo, com o som da noite se houver */
  static podeGravar() { try { return typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream && !!Registro.tipo(); } catch { return false; } }
  private static tipo() { for (const m of ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']) if (MediaRecorder.isTypeSupported?.(m)) return m; return ''; }
  gravar(audio: MediaStream | null, pequeno: boolean) {
    if (!Registro.podeGravar() || this.grav) return false;
    const k = pequeno ? 2 / 3 : 1, W = Math.round(1080 * k), H = Math.round(1920 * k), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); if (!x) return false;
    // o fundo (papel e painel) e desenhado uma vez; a cada quadro so a foto muda
    const fundo = document.createElement('canvas'); fundo.width = 1080; fundo.height = 1920; const fx = fundo.getContext('2d')!; fx.drawImage(this.papel(1080, 1920, 'papel'), 0, 0); this.painel(fx, 'story', 'papel');
    const f = FOTO.story, r = f.map((v) => v * k);
    try {
      const st = c.captureStream(30); audio?.getAudioTracks().forEach((tr) => st.addTrack(tr));
      this.tipoVideo = Registro.tipo(); const rec = new MediaRecorder(st, { mimeType: this.tipoVideo, videoBitsPerSecond: pequeno ? 4e6 : 7e6 }), partes: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); };
      const fim = new Promise<void>((ok) => { rec.onstop = () => ok(); });
      rec.start(250); this.grav = { rec, partes, c, x, fundo, r, fim }; return true;
    } catch { this.grav = null; return false; }
  }
  quadro(tela: HTMLCanvasElement) {
    const g = this.grav; if (!g || g.rec.state !== 'recording') return; const [rx, ry, rw, rh] = g.r;
    g.x.drawImage(g.fundo, 0, 0, g.c.width, g.c.height); g.x.filter = PAPEL; this.cobrir(g.x, tela, rx, ry, rw, rh); g.x.filter = 'none'; g.x.strokeStyle = '#1d1f22'; g.x.globalAlpha = 0.5; g.x.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1); g.x.globalAlpha = 1;
  }
  async parar() { const g = this.grav; if (!g) return; try { if (g.rec.state !== 'inactive') g.rec.stop(); await Promise.race([g.fim, new Promise((ok) => setTimeout(ok, 1500))]); } catch { /* fica so a foto */ } this.video = g.partes.length ? new Blob(g.partes, { type: this.tipoVideo.split(';')[0] }) : null; this.grav = null; }
  get gravando() { return !!this.grav; }

  /** entrega: o painel de compartilhar do aparelho, ou o arquivo baixado, ou a imagem copiada */
  async entregar(o: { midia: 'foto' | 'video'; formato: Formato; revelacao: Revelacao; modo: 'compartilhar' | 'baixar' | 'copiar' }) {
    const nome = `gigantera-bateira-noite-${this.d.numero}`;
    let b: Blob | null, arq: string;
    if (o.midia === 'video' && this.video) { b = this.video; arq = `${nome}.${this.video.type.includes('mp4') ? 'mp4' : 'webm'}`; }
    else { const c = document.createElement('canvas'); this.compor(c, o.formato, o.revelacao); b = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png')); arq = `${nome}-${o.formato}.png`; }
    if (!b) return 'falhou';
    if (o.modo === 'copiar') { try { await navigator.clipboard.write([new ClipboardItem({ [b.type]: b })]); return 'copiado'; } catch { return 'falhou'; } }
    const file = new File([b], arq, { type: b.type });
    if (o.modo === 'compartilhar' && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Bateira' }); return 'enviado'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelado'; } }
    const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = arq; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 15000); return 'baixado';
  }
  /** o aparelho sabe compartilhar arquivo? (celular, Safari) */
  static podeCompartilhar() { try { return !!navigator.canShare?.({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' })] }); } catch { return false; } }
  static podeCopiar() { return typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write; }
}
