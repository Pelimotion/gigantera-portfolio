/**
 * A ORLA QUE VIROU VITRINE. De manha, o telao do RANCHO nao esta sozinho: em volta dele acende um paredao de propaganda,
 * caricatura da orla poluida de anuncio. Cada painel e uma piada sobre o que a regiao virou: especulacao imobiliaria,
 * ajuste fiscal, mao invisivel, terra indigena, o caicara que morava ali, passeio de lancha e a Caixa d'Aco cheia de iate.
 * Marcas inventadas, nenhuma empresa de verdade. O desenho e em canvas 2D (um por painel) e o LED e o mesmo do telao.
 *
 * Espaco local do telao: ele mede 30 x 53,3 e olha para +z. Os paineis ficam em volta, alguns atras, em postes e predios escuros.
 */
import * as THREE from 'three';
import { EN } from './idioma';

const SERIFA = "'Cormorant Garamond', Garamond, Georgia, serif", SEM = "'Helvetica Neue', Helvetica, Arial, sans-serif", COND = "'Arial Narrow', 'Helvetica Neue', Arial, sans-serif";
type X = CanvasRenderingContext2D;
type Painel = { w: number; h: number; px: number; pos: [number, number, number]; giro?: number; desenho: (x: X, W: number, H: number) => void; corre?: boolean; falha?: number; ganho?: number };
const L = (pt: string, en: string) => (EN ? en : pt);

function esp(x: X, txt: string, cx: number, y: number, e: number) {
  const ls = x as unknown as { letterSpacing?: string };
  if (typeof ls.letterSpacing === 'string') { ls.letterSpacing = `${e}px`; x.fillText(txt, cx + (x.textAlign === 'center' ? e / 2 : 0), y); ls.letterSpacing = '0px'; return; }
  x.fillText(txt, cx, y);
}
/** texto que cabe: diminui a fonte ate caber na largura */
function cabe(x: X, txt: string, cx: number, y: number, larg: number, peso: string, tam: number, fam: string, e = 0) {
  x.font = `${peso} ${tam}px ${fam}`; const w = x.measureText(txt).width + e * txt.length; if (w > larg) { tam *= larg / w; x.font = `${peso} ${tam}px ${fam}`; e *= larg / w; } esp(x, txt, cx, y, e); return tam;
}
function linhas(x: X, txt: string, cx: number, y: number, larg: number, alt: number) {
  const ps = txt.split(' '); let l = '', yy = y;
  for (const p of ps) { const t = l ? l + ' ' + p : p; if (x.measureText(t).width > larg && l) { x.fillText(l, cx, yy); l = p; yy += alt; } else l = t; }
  if (l) x.fillText(l, cx, yy); return yy;
}
function grad(x: X, H: number, cores: [number, string][], W = 0, dx = false) { const g = dx ? x.createLinearGradient(0, 0, W, 0) : x.createLinearGradient(0, 0, 0, H); for (const [k, c] of cores) g.addColorStop(k, c); return g; }
const miuda = (x: X, txt: string, cx: number, y: number, larg: number, cor: string, tam = 15) => { x.fillStyle = cor; x.font = `400 ${tam}px ${SEM}`; linhas(x, txt, cx, y, larg, tam * 1.25); };

// ------------------------------------------------------------------ os anuncios

/** imobiliaria de luxo: o sambaqui virou rooftop */
function sambaqui(x: X, W: number, H: number) {
  x.fillStyle = grad(x, H, [[0, '#0b0f14'], [0.55, '#1b2430'], [1, '#3b2c22']]); x.fillRect(0, 0, W, H);
  // a torre, de vidro, em cima do morrinho de concha
  x.fillStyle = '#d9cdb6'; x.beginPath(); x.ellipse(W / 2, H * 0.74, W * 0.42, H * 0.07, 0, Math.PI, 0); x.fill();
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.4})`; x.beginPath(); x.ellipse(W / 2 + (Math.random() - 0.5) * W * 0.7, H * 0.715 + Math.random() * H * 0.03, 4, 2.5, Math.random() * 3, 0, 6.3); x.fill(); }
  x.fillStyle = grad(x, H, [[0, '#7fa6c9'], [1, '#25384d']]); x.fillRect(W * 0.36, H * 0.25, W * 0.28, H * 0.43);
  x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1; for (let y = H * 0.27; y < H * 0.68; y += 9) { x.beginPath(); x.moveTo(W * 0.36, y); x.lineTo(W * 0.64, y); x.stroke(); }
  x.fillStyle = '#e8c77e'; x.fillRect(W * 0.33, H * 0.235, W * 0.34, 5); // o rooftop
  x.textAlign = 'center'; x.fillStyle = '#e8c77e'; cabe(x, L('TORRE SAMBAQUI', 'SAMBAQUI TOWER'), W / 2, H * 0.1, W * 0.86, '600', 46, SERIFA, 6);
  x.fillStyle = '#f3ecdf'; x.font = `italic 500 25px ${SERIFA}`; linhas(x, L('6.000 anos de história. Agora com rooftop.', '6,000 years of history. Now with a rooftop.'), W / 2, H * 0.16, W * 0.84, 28);
  x.fillStyle = '#e8c77e'; x.fillRect(0, H * 0.82, W, H * 0.075); x.fillStyle = '#0b0f14'; cabe(x, L('ÚLTIMAS UNIDADES', 'LAST UNITS'), W / 2, H * 0.872, W * 0.8, '700', 30, SERIFA, 4);
  miuda(x, L('*sítio arqueológico no subsolo da garagem. Ossadas não acompanham o imóvel.', '*archaeological site under the garage. Human remains not included.'), W / 2, H * 0.935, W * 0.86, 'rgba(243,236,223,.7)', 12);
}

/** clube nautico: a Caixa d'Aco no sabado */
function caixa(x: X, W: number, H: number) {
  x.fillStyle = '#f5f2ea'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#0d2346'; for (let i = 0; i < 7; i++) x.fillRect(0, H * 0.84 + i * 6, W, 3); // listras de toldo
  // a enseada, de cima, entupida de lancha
  x.fillStyle = '#2a7fa8'; x.beginPath(); x.ellipse(W * 0.17, H * 0.5, W * 0.13, H * 0.36, 0, 0, 6.3); x.fill();
  for (let i = 0; i < 70; i++) { const a = Math.random() * 6.3, r = Math.sqrt(Math.random()); x.save(); x.translate(W * 0.17 + Math.cos(a) * r * W * 0.115, H * 0.5 + Math.sin(a) * r * H * 0.32); x.rotate(Math.random() * 6.3); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, 0, 7, 2.6, 0, 0, 6.3); x.fill(); x.restore(); }
  x.textAlign = 'left'; x.fillStyle = '#0d2346'; cabe(x, L("CAIXA D'AÇO OPEN SEA", "CAIXA D'AÇO OPEN SEA"), W * 0.34, H * 0.26, W * 0.62, '800', 58, SEM, 2);
  x.fillStyle = '#c8102e'; cabe(x, L('Sábado: 400 lanchas, 1 enseada.', 'Saturday: 400 boats, 1 cove.'), W * 0.34, H * 0.46, W * 0.62, '700', 36, SEM);
  x.fillStyle = '#0d2346'; cabe(x, L('Traga seu iate. O pescador a gente tira da foto.', 'Bring your yacht. We crop the fisherman out of the photo.'), W * 0.34, H * 0.62, W * 0.62, '500', 26, SEM);
  miuda(x, L('Proibido ancorar canoa. Som automotivo liberado.', 'No canoes. Car stereos welcome.'), W * 0.34 + W * 0.3, H * 0.77, W * 0.62, 'rgba(13,35,70,.7)', 15);
}

/** passeio de lancha: o turismo de ver o que sobrou */
function lancha(x: X, W: number, H: number) {
  x.fillStyle = grad(x, H, [[0, '#00b4d8'], [0.6, '#0077b6'], [1, '#03045e']]); x.fillRect(0, 0, W, H);
  // a lancha, rasgando, e a esteira que vira onda na canoa
  x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.moveTo(W * 0.05, H * 0.72); x.lineTo(W * 0.62, H * 0.6); x.lineTo(W * 0.62, H * 0.66); x.closePath(); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(W * 0.55, H * 0.6); x.lineTo(W * 0.86, H * 0.56); x.lineTo(W * 0.8, H * 0.66); x.lineTo(W * 0.56, H * 0.66); x.closePath(); x.fill();
  x.fillStyle = '#ffd166'; x.fillRect(W * 0.66, H * 0.53, W * 0.08, H * 0.04);
  x.fillStyle = '#6b4226'; x.save(); x.translate(W * 0.18, H * 0.8); x.rotate(-0.35); x.fillRect(-26, -4, 52, 8); x.restore(); // a canoa virando
  x.textAlign = 'left'; x.fillStyle = '#ffd166'; cabe(x, L('PASSEIO DE LANCHA', 'SPEEDBOAT TOUR'), W * 0.05, H * 0.2, W * 0.9, '900', 64, SEM, 1);
  x.fillStyle = '#fff'; cabe(x, L('Conheça a vila caiçara a 40 nós', 'See the caiçara village at 40 knots'), W * 0.05, H * 0.33, W * 0.9, '700', 32, SEM);
  x.font = `italic 400 22px ${SEM}`; x.fillText(L('(ela ainda está lá? corra antes que acabe)', "(is it still there? hurry before it's gone)"), W * 0.05, H * 0.43);
  x.fillStyle = '#ffd166'; x.beginPath(); x.arc(W * 0.86, H * 0.2, H * 0.14, 0, 6.3); x.fill(); x.fillStyle = '#03045e'; x.textAlign = 'center';
  cabe(x, L('COM', 'WITH'), W * 0.86, H * 0.17, H * 0.2, '800', 18, SEM); cabe(x, L('ESPUMANTE', 'BUBBLY'), W * 0.86, H * 0.23, H * 0.24, '800', 18, SEM);
}

/** o ajuste fiscal como promocao de banco */
function ajuste(x: X, W: number, H: number) {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H); x.fillStyle = '#0033a0'; x.fillRect(0, 0, W, H * 0.16);
  x.textAlign = 'center'; x.fillStyle = '#fff'; cabe(x, L('BANCO DO MERCADO', 'MARKET BANK'), W / 2, H * 0.105, W * 0.8, '700', 30, SEM, 3);
  x.fillStyle = '#0033a0'; cabe(x, L('AJUSTE', 'FISCAL'), W / 2, H * 0.36, W * 0.86, '900', 110, SEM); cabe(x, L('FISCAL™', 'AUSTERITY™'), W / 2, H * 0.52, W * 0.86, '900', 110, SEM);
  x.fillStyle = '#e4002b'; cabe(x, L('Corte já!', 'Cut now!'), W / 2, H * 0.66, W * 0.7, '800', 58, SEM);
  x.fillStyle = '#222'; x.font = `500 24px ${SEM}`; linhas(x, L('No seu posto de saúde. Não no nosso deck.', 'Your clinic. Not our deck.'), W / 2, H * 0.76, W * 0.84, 30);
  miuda(x, L('Teto de gastos para você. O céu é o limite para nós.', 'A spending cap for you. The sky is the limit for us.'), W / 2, H * 0.92, W * 0.86, '#555', 15);
}

/** a faixa de areia ampliada: mais praia para caber a sombra */
function faixa(x: X, W: number, H: number) {
  x.fillStyle = grad(x, H, [[0, '#ffe8a3'], [1, '#f2b134']], W, true); x.fillRect(0, 0, W, H);
  // as torres e a sombra comprida que come a areia nova
  for (let i = 0; i < 9; i++) { const bx = W * 0.62 + i * W * 0.04, bh = H * (0.4 + ((i * 37) % 5) * 0.1); x.fillStyle = '#4a4a4a'; x.fillRect(bx, H - bh, W * 0.033, bh); }
  x.fillStyle = 'rgba(40,30,20,.35)'; x.beginPath(); x.moveTo(W * 0.62, H); x.lineTo(W * 0.35, H * 0.55); x.lineTo(W * 0.98, H * 0.55); x.lineTo(W, H); x.fill();
  x.textAlign = 'left'; x.fillStyle = '#7a1f00'; cabe(x, L('FAIXA DE AREIA AMPLIADA', 'BEACH WIDENED'), W * 0.03, H * 0.38, W * 0.55, '900', 70, COND, 1);
  x.fillStyle = '#2b1300'; cabe(x, L('+70 metros de praia, para caber a sombra da sua torre.', '+70 meters of beach, to fit the shadow of your tower.'), W * 0.03, H * 0.62, W * 0.55, '700', 30, SEM);
  miuda(x, L('Sol na areia das 11h às 11h15.', 'Sun on the sand from 11:00 to 11:15.'), W * 0.03 + W * 0.15, H * 0.82, W * 0.5, '#2b1300', 20);
}

/** iate nao paga IPVA */
function ipva(x: X, W: number, H: number) {
  x.fillStyle = '#111'; x.fillRect(0, 0, W, H);
  x.textAlign = 'center'; x.fillStyle = '#f5f5f5'; cabe(x, L('IATE NÃO PAGA', 'YACHTS PAY NO'), W / 2, H * 0.13, W * 0.86, '900', 60, COND, 2);
  x.fillStyle = '#ffd400'; cabe(x, L('IPVA.', 'ROAD TAX.'), W / 2, H * 0.27, W * 0.86, '900', 120, COND, 2);
  x.fillStyle = '#f5f5f5'; cabe(x, L('SEU FUSCA SIM.', 'YOUR OLD BEETLE DOES.'), W / 2, H * 0.39, W * 0.86, '800', 50, COND, 2);
  // o iate e o fusca, lado a lado
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(W * 0.1, H * 0.6); x.lineTo(W * 0.9, H * 0.6); x.lineTo(W * 0.78, H * 0.68); x.lineTo(W * 0.18, H * 0.68); x.closePath(); x.fill(); x.fillRect(W * 0.3, H * 0.53, W * 0.38, H * 0.07);
  x.fillStyle = '#2e86de'; x.beginPath(); x.ellipse(W * 0.5, H * 0.83, W * 0.18, H * 0.06, 0, Math.PI, 0); x.fill(); x.fillRect(W * 0.32, H * 0.83, W * 0.36, H * 0.03);
  x.fillStyle = '#111'; x.beginPath(); x.arc(W * 0.4, H * 0.865, 12, 0, 6.3); x.arc(W * 0.6, H * 0.865, 12, 0, 6.3); x.fill();
  miuda(x, L('Navegue livre. Pague quem anda.', 'Sail free. Let the walkers pay.'), W / 2, H * 0.95, W * 0.86, '#ffd400', 18);
}

/** terra indigena como condominio */
function reserva(x: X, W: number, H: number) {
  x.fillStyle = grad(x, H, [[0, '#0f3d2e'], [1, '#062018']]); x.fillRect(0, 0, W, H);
  // a mata, em foto ilustrativa, e o muro
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${40 + Math.random() * 40},${110 + Math.random() * 60},${60 + Math.random() * 30},.9)`; x.beginPath(); x.arc(Math.random() * W * 0.42, H * 0.35 + Math.random() * H * 0.45, 14 + Math.random() * 22, 0, 6.3); x.fill(); }
  x.fillStyle = '#cfc8b8'; x.fillRect(0, H * 0.78, W * 0.46, H * 0.06); x.strokeStyle = '#8a8170'; for (let i = 0; i < 10; i++) { x.beginPath(); x.moveTo(i * W * 0.046, H * 0.78); x.lineTo(i * W * 0.046, H * 0.84); x.stroke(); }
  x.fillStyle = '#fff'; x.font = `600 12px ${SEM}`; x.textAlign = 'left'; x.fillText(L('foto meramente ilustrativa', 'illustrative photo only'), W * 0.02, H * 0.92);
  x.fillStyle = '#d6b36a'; cabe(x, L('RESERVA NATIVA', 'NATIVE RESERVE'), W * 0.5, H * 0.24, W * 0.47, '600', 50, SERIFA, 4); cabe(x, 'RESIDENCE', W * 0.5, H * 0.34, W * 0.47, '500', 30, SERIFA, 10);
  x.fillStyle = '#f2efe6'; x.font = `italic 500 28px ${SERIFA}`; linhas(x, L('Demarcação? Só das vagas da garagem.', 'Land demarcation? Only for parking spaces.'), W * 0.5, H * 0.5, W * 0.46, 32);
  miuda(x, L('Marco temporal: a terra é de quem chegou depois.', 'Time frame thesis: the land belongs to whoever came later.'), W * 0.5 + W * 0.23, H * 0.8, W * 0.46, 'rgba(242,239,230,.75)', 16);
}

/** o museu do caicara */
function museu(x: X, W: number, H: number) {
  x.fillStyle = '#ece6d8'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#1b1b1b'; x.lineWidth = 3; x.strokeRect(W * 0.08, H * 0.08, W * 0.84, H * 0.84);
  x.textAlign = 'center'; x.fillStyle = '#1b1b1b'; cabe(x, L('MUSEU DO', 'MUSEUM OF THE'), W / 2, H * 0.2, W * 0.7, '500', 30, SERIFA, 8); cabe(x, L('CAIÇARA', 'CAIÇARA'), W / 2, H * 0.34, W * 0.72, '700', 84, SERIFA, 6);
  // a vitrine: um chapeu de palha e uma tarrafa, etiquetados
  x.strokeStyle = '#1b1b1b'; x.lineWidth = 2; x.strokeRect(W * 0.22, H * 0.42, W * 0.56, H * 0.24);
  x.fillStyle = '#c9a25e'; x.beginPath(); x.ellipse(W / 2, H * 0.58, W * 0.16, H * 0.025, 0, 0, 6.3); x.fill(); x.beginPath(); x.ellipse(W / 2, H * 0.55, W * 0.07, H * 0.04, 0, Math.PI, 0); x.fill();
  x.fillStyle = '#1b1b1b'; x.font = `italic 400 16px ${SERIFA}`; x.fillText(L('chapéu, c. 2026', 'hat, c. 2026'), W / 2, H * 0.64);
  x.font = `600 26px ${SEM}`; x.fillText(L('Entrada R$ 60', 'Admission $15'), W / 2, H * 0.75);
  x.font = `500 20px ${SEM}`; linhas(x, L('Caiçaras não pagam (não sobrou nenhum).', "Caiçaras get in free (there are none left)."), W / 2, H * 0.82, W * 0.74, 24);
}

/** o coach do mar */
function patrao(x: X, W: number, H: number) {
  x.fillStyle = grad(x, H, [[0, '#ff6b35'], [1, '#7b2cbf']], W, true); x.fillRect(0, 0, W, H);
  x.textAlign = 'center'; x.fillStyle = '#fff'; cabe(x, L('SEJA SEU', 'BE YOUR'), W / 2, H * 0.22, W * 0.86, '900', 70, SEM); cabe(x, L('PRÓPRIO', 'OWN'), W / 2, H * 0.38, W * 0.86, '900', 70, SEM); cabe(x, L('PATRÃO', 'BOSS'), W / 2, H * 0.54, W * 0.86, '900', 70, SEM);
  x.font = `italic 600 26px ${SEM}`; x.fillText(L('(o patrão continua sendo ele)', '(the boss is still him)'), W / 2, H * 0.65);
  x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(W * 0.1, H * 0.73, W * 0.8, H * 0.15); x.fillStyle = '#fff'; x.font = `700 24px ${SEM}`;
  linhas(x, L('Mentoria: perca a casa, ganhe resiliência.', 'Mentorship: lose your house, gain resilience.'), W / 2, H * 0.79, W * 0.74, 28);
}

/** a pesca artesanal como experiencia */
function experiencia(x: X, W: number, H: number) {
  x.fillStyle = '#2a2a2e'; x.fillRect(0, 0, W, H); x.strokeStyle = '#f5f5f7'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6);
  x.textAlign = 'left'; x.fillStyle = '#f5f5f7'; cabe(x, L('Pesca Artesanal', 'Artisanal Fishing'), W * 0.05, H * 0.3, W * 0.6, '600', 60, SEM);
  x.fillStyle = '#a1a1a6'; cabe(x, 'Experience™', W * 0.05, H * 0.5, W * 0.5, '300', 52, SEM);
  x.fillStyle = '#f5f5f7'; x.font = `500 24px ${SEM}`; x.fillText(L('Puxe a rede com um caiçara de verdade*.', 'Haul the net with a real caiçara*.'), W * 0.05, H * 0.68);
  x.fillStyle = '#2997ff'; x.font = `600 30px ${SEM}`; x.fillText(L('R$ 890 por pessoa', '$180 per person'), W * 0.05, H * 0.84);
  x.fillStyle = '#86868b'; x.font = `400 14px ${SEM}`; x.fillText(L('*caiçara sujeito a disponibilidade. Peixe congelado incluso.', '*caiçara subject to availability. Frozen fish included.'), W * 0.05, H * 0.94);
  // o peixe, com o adesivo de preco
  x.fillStyle = '#c0c6cc'; x.beginPath(); x.ellipse(W * 0.82, H * 0.48, W * 0.11, H * 0.16, 0, 0, 6.3); x.fill(); x.beginPath(); x.moveTo(W * 0.92, H * 0.48); x.lineTo(W * 0.98, H * 0.34); x.lineTo(W * 0.98, H * 0.62); x.fill();
  x.fillStyle = '#ffd400'; x.fillRect(W * 0.74, H * 0.42, W * 0.1, H * 0.12); x.fillStyle = '#111'; x.font = `800 16px ${SEM}`; x.textAlign = 'center'; x.fillText('-0%', W * 0.79, H * 0.5);
}

/** o letreiro corrido da bolsa, na base do paredao */
function corrido(x: X, W: number, H: number) {
  x.fillStyle = '#050505'; x.fillRect(0, 0, W, H);
  const itens = EN
    ? [['DOLLAR', '▲', '#3ddc84'], ['RENT', '▲', '#3ddc84'], ['SEA VIEW / m²', '▲', '#3ddc84'], ['TIDE', '▲', '#3ddc84'], ['MULLET', '▼', '#ff3b30'], ['CAIÇARAS', '▼', '#ff3b30'], ['PUBLIC BEACH ACCESS', '▼', '#ff3b30'], ['YACHTS', '▲', '#3ddc84'], ['MANGROVE', '▼', '#ff3b30'], ['INVISIBLE HAND', '▲▲', '#3ddc84']]
    : [['DÓLAR', '▲', '#3ddc84'], ['ALUGUEL', '▲', '#3ddc84'], ['M² FRENTE-MAR', '▲', '#3ddc84'], ['MARÉ', '▲', '#3ddc84'], ['TAINHA', '▼', '#ff3b30'], ['CAIÇARA', '▼', '#ff3b30'], ['ACESSO À PRAIA', '▼', '#ff3b30'], ['IATE', '▲', '#3ddc84'], ['MANGUE', '▼', '#ff3b30'], ['MÃO INVISÍVEL', '▲▲', '#3ddc84']];
  x.textAlign = 'left'; x.textBaseline = 'middle'; let px = 20; x.font = `700 ${H * 0.56}px ${COND}`;
  for (const [n, s, c] of itens) { x.fillStyle = '#ffb000'; x.fillText(n, px, H / 2); px += x.measureText(n).width + 14; x.fillStyle = c; x.fillText(s, px, H / 2); px += x.measureText(s).width + 46; if (px > W - 60) break; }
}

/** os paineis: tamanho em unidades do telao, resolucao do canvas e onde ficam (x pela orla, y para cima, z para quem olha) */
const PAINEIS: Painel[] = [
  // a esquerda do telao
  { w: 44, h: 11, px: 1024, pos: [-61, 24, -16], giro: 0.18, desenho: faixa },
  { w: 18, h: 18, px: 448, pos: [-30, 17, -8], giro: 0.1, desenho: ajuste, falha: 1, ganho: 0.62 },
  { w: 17, h: 30.2, px: 288, pos: [-30, -14, -6], giro: 0.14, desenho: sambaqui },
  { w: 30, h: 15, px: 640, pos: [-62, 3, -14], giro: 0.3, desenho: reserva },
  { w: 17, h: 22.7, px: 384, pos: [-54, -20.5, -4], giro: 0.36, desenho: museu, ganho: 0.6 },
  { w: 15, h: 15, px: 384, pos: [-74, -23, 6], giro: 0.5, desenho: patrao, falha: 0.6 },
  // a direita
  { w: 36, h: 12, px: 768, pos: [35, 16, 8], giro: -0.14, desenho: caixa, ganho: 0.62 },
  { w: 27, h: 15.2, px: 640, pos: [32, -18, 10], giro: -0.2, desenho: lancha },
  { w: 12, h: 21.3, px: 288, pos: [52, -14, 12], giro: -0.32, desenho: ipva },
  { w: 30, h: 10, px: 768, pos: [62, 3, 16], giro: -0.22, desenho: experiencia },
  // embaixo, o letreiro da bolsa
  { w: 62, h: 4.4, px: 2048, pos: [0, -29.6, 3], desenho: corrido, corre: true },
];

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
/** o mesmo LED do telao: um ponto por pixel, mais uns defeitos de orla (linha morta, piscada) */
const FRAG = `uniform sampler2D uMapa; uniform float uLiga,uDia,uT,uFalha,uCorre,uGanho; uniform vec2 uGrade; varying vec2 vUv;
float h(float n){ return fract(sin(n)*43758.5453); }
void main(){ vec2 uv=vUv; uv.x=fract(uv.x+uT*uCorre); vec2 g=uv*uGrade; vec2 f=fract(g)-.5; float p=smoothstep(.62,.3,length(f));
  vec3 c=pow(texture2D(uMapa,(floor(g)+.5)/uGrade).rgb,vec3(2.2));
  float linha=floor(g.y); float morta=uFalha*step(.985,h(linha*7.1+floor(uT*.2))); float pisca=1.-uFalha*.85*step(.93,h(floor(uT*6.)));
  gl_FragColor=vec4(c*(.55+p)*1.2*uGanho*uLiga*mix(.9,1.5,uDia)*(1.-morta)*pisca,uLiga); }`;

export class Propaganda {
  readonly grupo = new THREE.Group();
  private mats: THREE.ShaderMaterial[] = [];
  private feito = false;
  constructor(private U: { uT: { value: number }; uDia: { value: number } }) { this.grupo.visible = false; }

  /** desenha na primeira vez que acende: canvas, malhas e os predios escuros que seguram cada painel */
  private montar() {
    this.feito = true; const escuro = new THREE.MeshBasicMaterial({ color: 0x15181d });
    for (const P of PAINEIS) {
      const c = document.createElement('canvas'), H = Math.round((P.px * P.h) / P.w); c.width = P.px; c.height = H; const x = c.getContext('2d'); if (!x) continue;
      x.textBaseline = 'alphabetic'; P.desenho(x, P.px, H);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; if (P.corre) tex.wrapS = THREE.RepeatWrapping;
      const pontos = 5.2; // pontos de LED por unidade, como o telao (160 em 30)
      const m = new THREE.ShaderMaterial({ uniforms: { uMapa: { value: tex }, uLiga: { value: 0 }, uDia: this.U.uDia, uT: this.U.uT, uFalha: { value: P.falha ?? 0 }, uGanho: { value: P.ganho ?? 1 }, uCorre: { value: P.corre ? 0.035 : 0 }, uGrade: { value: new THREE.Vector2(Math.round(P.w * pontos), Math.round(P.h * pontos)) } }, transparent: true, vertexShader: VERT, fragmentShader: FRAG });
      this.mats.push(m);
      const tela = new THREE.Mesh(new THREE.PlaneGeometry(P.w, P.h), m); tela.position.set(...P.pos); tela.rotation.y = P.giro ?? 0; tela.renderOrder = 1; tela.frustumCulled = false;
      // o predio ou o poste atras: uma caixa escura que desce ate o chao (o chao fica em y = -32,2 no espaco do telao)
      const base = P.pos[1] - P.h / 2, fundo = -140, alto = base - fundo;
      const corpo = new THREE.Mesh(new THREE.BoxGeometry(P.w * (P.corre ? 1.02 : 0.9), alto + P.h * 0.92, 4), escuro); const g = P.giro ?? 0; corpo.position.set(P.pos[0] - Math.sin(g) * 2.2, fundo + (alto + P.h * 0.92) / 2, P.pos[2] - Math.cos(g) * 2.2); corpo.rotation.y = P.giro ?? 0; corpo.frustumCulled = false;
      this.grupo.add(corpo, tela);
    }
  }
  /** segue o telao: mesma posicao, giro e escala */
  seguir(t: THREE.Object3D) { this.grupo.position.copy(t.position); this.grupo.rotation.copy(t.rotation); this.grupo.scale.copy(t.scale); }
  ligar(on: boolean) { if (on && !this.feito) this.montar(); this.alvo = on ? 1 : 0; if (on) this.grupo.visible = true; }
  private alvo = 0; private liga = 0;
  /** acendem um a um, como uma orla ligando os letreiros */
  atualizar(dt: number) {
    if (!this.feito) return; this.liga = THREE.MathUtils.damp(this.liga, this.alvo, this.alvo ? 0.5 : 2, dt);
    this.mats.forEach((m, i) => { m.uniforms.uLiga.value = THREE.MathUtils.clamp(this.liga * 1.6 - (i / this.mats.length) * 0.6, 0, 1); });
    if (this.alvo === 0 && this.liga < 0.01) this.grupo.visible = false;
  }
}
