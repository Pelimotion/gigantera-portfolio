/**
 * BATEIRA, uma noite de pesca.
 * Um barco pequeno, uma lamparina, uma tarrafa. Segurar acende e procura. Soltar sobre a forma lanca a rede e traz a obra.
 * Apagar faz a bateira seguir e devolve o mar.
 * Roteiro e textos: roteiro.ts
 */
import * as THREE from 'three';
import './bateira.css';
import { EN, FALTAM, t } from './idioma';
import { lerp, clamp, suave, amortece, movel, calmo } from '../nucleo/comum';
import { Entrada } from '../nucleo/entrada';
import { carregarEspinhaco } from '../nucleo/espinhaco';
import { guardar, lerInteiro, inteiro, Relogios, guardarContexto, laco as criarLaco, Qualidade, avisoFatal, temWebGL2, VideoSeguro } from '../nucleo/robustez';
import { HORAS, FIM, MIRE, LANCE, CURTO, CHEGANDO, MOSAICO, ESPANTOU, I_FIM, I_CORPO, OBRAS_NO_MAR, FAIXAS, arq, cartaz, fontes, horaDaObra, obraPorId, type Ceu, type Fala } from './roteiro';
import { COMPRIMENTO, bases, em, inicio, marcos, naHora, novoPonto, OBSTACULOS, AJUSTES } from './rota';
import { Casco } from './fisica';
import { L, Projetor, VAZIO } from './luz';
import { Mar, novoCeu, onda } from './mar';
import { Cidade } from './cidade';
import { criarFormas, criarBarcos } from './suportes';
import { Canoa } from './canoa';
import { Tarrafa } from './tarrafa';
import { Vigia } from './pesca';
import { Praia } from './praia';
import { Constelacao } from './constelacao';
import { alturaAreia } from './costa';
import { Registro, type Amostra } from './registro';
import { Boias, Corpo, LuzRoubada, Peixes, Tracos } from './vida';
import { Imagem } from './imagem';
import { Som } from './som';
import { Interface } from './interface';
import { trocarNomes, desenharMosaico, type Mosaico } from './mosaico';

type Fase = 'abertura' | 'deriva' | 'mira' | 'lance' | 'pega' | 'remanso' | 'mao' | 'aurora' | 'areia' | 'fim';
const CHAVE = 'gigantera-bateira', ULT = I_FIM, ARMA = 0.45, ARRASTA = 6.4, OLHO = 1.5, INCL = THREE.MathUtils.degToRad(17.6), CIMA = new THREE.Vector3(0, 1, 0);
const url = new URLSearchParams(location.search), auto = url.has('auto');
const SAIDAS: [string, string][] = [[t('recarregar'), location.pathname], [t('ver da areia, na galeria'), '/galeria/'], [t('voltar à praia'), EN ? '/en/' : '/']];
const ui = new Interface(document.getElementById('bateira')!), som = new Som(), rel = new Relogios();
const tela = document.getElementById('tela') as HTMLCanvasElement;

let r: THREE.WebGLRenderer;
try { if (!temWebGL2()) throw new Error('sem webgl2'); r = new THREE.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' }); }
catch (e) { ui.erro('Este navegador não abriu o WebGL. As obras continuam no índice e na galeria.'); throw e; }
r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0x000000, 1);
guardarContexto(tela, () => { r.setAnimationLoop(null); avisoFatal(t('A lamparina apagou.'), t('A placa de vídeo reiniciou. A noite volta sozinha da hora em que você estava.'), SAIDAS); }, () => { const u = new URL(location.href); if (hora > 0) u.searchParams.set('hora', String(hora)); location.replace(u); });

const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(54, 1, 0.12, 2200);
cam.layers.enable(2);
const ceu = novoCeu(), mar = new Mar(), cidade = new Cidade(), formas = criarFormas(), barcos = criarBarcos(), canoa = new Canoa(), peixes = new Peixes(), boias = new Boias(), tracos = new Tracos(), imagem = new Imagem(r), tarrafa = new Tarrafa(), vigia = new Vigia();
/** a praia do fim: a areia da Praia Central na altura da ultima parada */
const praia = new Praia(em(marcos[I_FIM], novoPonto()).p.z + 6);
const forcaBloom = imagem.bloom.strength;
const roubo = new LuzRoubada(cidade.janelas), facho = new Projetor(movel ? 512 : 768, 64), proj = new Projetor(1024, 50, 2, 200);
cena.add(ceu, mar.malha, peixes.malha, tracos.malha, cidade.grupo, canoa.grupo, boias.grupo, barcos.grupo, roubo.pontos, tarrafa.grupo, vigia.grupo, praia.grupo, ...formas.map((f) => f.grupo));
mar.ocultos.push(praia.areia);
{ const p = praia.noChao(-40, 11, 0, new THREE.Vector3()); p.y += 0.45 * 53.3 * 0.5 + 2.5; cidade.moverTelao(p, praia.noChao(-4, -2, 0, new THREE.Vector3()), 0.45); }
let corpo: Corpo | null = null;
/** a constelacao do Espinhaco: nasce do copo do arrastao */
let constel: Constelacao | null = null;
/** o casco de verdade: segue a rota como um piloto, com inercia, quilha e choque */
const casco = new Casco();
const entrada = new Entrada(tela);
L.uSombraF.value = facho.profundidade; L.uSombraI.value = proj.profundidade;

// ---------- estado ----------
let fase: Fase = 'abertura', pausado = false, hora = 0, s = 4, v = 0, ox = 0, vox = 0, relogio = 0, tJogo = 0, tFase = 0, semente = 0;
let luz = 0, cid = 0.04, lamp = 0, querLuz = false, kR = 0, acerto = 0, pAp = 0, soltou = true, yaw = 0, pit = 0, kOlha = 0, kMao = 0, kAur = 0, kAlto = 0, alto = 0, imgHora = -1, tImg = 0, grave = 0, negro = 1, alvoNegro = 0, clarao = 0, espanto = 0, tEsp = 0, quando = 0, tTit = -1, cidadeMao = 0, apagou = false, tApagou = 0, aceso = false, fechado = false, guiaLuz = 0, rumo = 0, rolo = 0;
/** a obra em que a camera esta parada. So troca quando a camera ja voltou ao barco: senao, ao passar de hora, ela voava ate a parada da obra seguinte antes de voltar */
let hCam = 0, tBaque = 0, tremor = 0;
let porHora = new Array(HORAS.length).fill(0) as number[], forma = 1, pesc = new Set<string>(), curtos = 0; const ditas = new Set<string>();
/** o fim na areia: chegada, puxada, o copo, o que volta para o mar, a gente indo embora, o nome e a onda */
let naPraia = false, tPraia = 0, tPuxa = 0, encalhou = false, veio = 0, puxao = 0, vCabo = 0, solta = 0, saindo = 0, luzCopo = 0, pyA = NaN, puxadas = 0, acumLuz = 0, tLava = -1, tEscrita = 0, registro: Registro | null = null;
/** o ceu do fim: a luz do copo subiu? quanto a pessoa segurou. O registro: para onde olha e quanta noite leva */
/** a areia tem dois passos: escrever o nome (de cima) e enquadrar a foto (baixo, com o ceu) */
/** a frase da aurora fica escolhida: e a mesma que vai impressa no registro */
let fraseFim = '';
let etapa = 1, tEtapa = 0, cidadeAcesa = false, subiu = false, tSubiu = 0, carga = 0, olharReg: 'mar' | 'cidade' = 'mar', noiteReg = 0.55;
const camP = new THREE.Vector3(), camA = new THREE.Vector3(), alvoP = new THREE.Vector3(), alvoA = new THREE.Vector3(), naAreia = new THREE.Vector3();
/** o caminho da noite, para o registro: onde o casco andou e quando a lamparina acendeu */
const traco: Amostra[] = []; let tAmostra = 0; const qa = novoPonto();
const q = novoPonto(), q2 = novoPonto(), pC = new THREE.Vector3(), pCam = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), t3 = new THREE.Vector3(), olhar = new THREE.Vector3(0, 0, -1), dirR = new THREE.Vector3(), raio = new THREE.Vector3(), alvoLuz = new THREE.Vector3(), lampP = new THREE.Vector3(), m1 = new THREE.Matrix4(), maoP = new THREE.Vector3(), maoA = new THREE.Vector3(NaN, 0, 0), prua = new THREE.Vector3(), pruaA = new THREE.Vector3(NaN, 0, 0);
const ret = new THREE.Vector4(0, 0.12, 0.4, 0.74); // retangulo da obra na tela (centro e meia medida, em ndc)
const ponteiro = { x: 0, y: 0, t: 0, baixo: false, toque: false, x0: 0, y0: 0, t0: 0, gesto: '' as '' | 'arrasta' | 'segura' };
addEventListener('pointermove', (e) => { ponteiro.x = (e.clientX / innerWidth) * 2 - 1; ponteiro.y = 1 - (e.clientY / innerHeight) * 2; ponteiro.t = relogio; ponteiro.toque = e.pointerType === 'touch'; if (ponteiro.baixo && ponteiro.toque && ponteiro.gesto === '' && Math.hypot(e.clientX - ponteiro.x0, e.clientY - ponteiro.y0) > 16) ponteiro.gesto = 'arrasta'; });
tela.addEventListener('pointerdown', (e) => { ponteiro.baixo = true; ponteiro.x = (e.clientX / innerWidth) * 2 - 1; ponteiro.y = 1 - (e.clientY / innerHeight) * 2; ponteiro.t = relogio; ponteiro.toque = e.pointerType === 'touch'; ponteiro.x0 = e.clientX; ponteiro.y0 = e.clientY; ponteiro.t0 = relogio; ponteiro.gesto = ''; maoA.x = NaN; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { ponteiro.baixo = false; if (ponteiro.toque) maoA.x = NaN; });

// ---------- a obra em luz ----------
let vid: VideoSeguro | null = null, vTex: THREE.Texture | null = null, pTex: THREE.Texture | null = null;
function abrirObra(i: number) {
  if (imgHora === i) return; fecharObra(); const id = HORAS[i].obraId; if (!id) return; imgHora = i;
  const o = obraPorId(id)!, ft = fontes(o), p = new THREE.TextureLoader().setCrossOrigin('anonymous').load(o.medium === 'still' ? o.imageSrc || cartaz(o) : cartaz(o), undefined, undefined, () => { if (o.imageSrc && p.userData.r !== 1) { p.userData.r = 1; new THREE.TextureLoader().setCrossOrigin('anonymous').load(o.imageSrc, (x) => { if (pTex === p) { p.image = x.image; p.needsUpdate = true; } }); } }); p.generateMipmaps = false; p.minFilter = THREE.LinearFilter; pTex = p; L.uVideo.value = p;
  medirObra(o.aspectRatioNum || 9 / 16); if (!ft.length) return; // imagem parada: e ela mesma que se projeta
  const sg: VideoSeguro = new VideoSeguro(ft, () => { if (vid !== sg || vTex) return; const t = new THREE.VideoTexture(sg.el); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; vTex = t; L.uVideo.value = t; }); vid = sg;
}
function fecharObra() { vid?.encerrar(); vTex?.dispose(); pTex?.dispose(); vid = null; vTex = pTex = null; imgHora = -1; L.uVideo.value = VAZIO.negro; L.uImg.value = L.uPega.value = L.uLimpo.value = 0; }

// ---------- titulo escrito no mar: o mesmo nome, na mesma letra, que a praia mostra ----------
const tc = document.createElement('canvas'); tc.width = 2048; tc.height = 1152; const tTex = new THREE.CanvasTexture(tc); tTex.generateMipmaps = false; tTex.minFilter = THREE.LinearFilter; mar.titulo.uTitulo.value = tTex;
/** letra da agua: serifa humanista (Cormorant Garamond). O nome em pe e cheio, as horas em italico */
const LETRA = "'Cormorant Garamond', 'EB Garamond', Garamond, Georgia, serif";
function escrever(txt: string, centro = 0.66, altura = 0.15, meio = 0.5, largura = 0.86, estilo = '600', espaco = 0.03) {
  const x = tc.getContext('2d'); if (!x) return; const W = tc.width, H = tc.height; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  // compensa a proporcao da tela: a letra nao pode esticar em retrato
  const ax = (W / H) / cam.aspect; let tam = H * altura; const fonte = () => { x.font = `${estilo} ${tam}px ${LETRA}`; if ('letterSpacing' in x) (x as unknown as { letterSpacing: string }).letterSpacing = `${(tam * espaco).toFixed(1)}px`; };
  fonte(); const larg = x.measureText(txt).width * ax, cabe = W * largura; if (larg > cabe) tam *= cabe / larg;
  x.save(); x.translate(W * meio, H * centro); x.scale(ax, 1); fonte(); x.filter = 'none'; x.shadowColor = 'rgba(255,255,255,.5)'; x.shadowBlur = tam * 0.14; x.fillText(txt, 0, 0); x.restore(); tTex.needsUpdate = true;
}
function gravarTitulo() { (mar.titulo.uVPT.value as THREE.Matrix4).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); }

// ---------- ceu da hora ----------
const cor = { topo: new THREE.Color(), meio: new THREE.Color(), hor: new THREE.Color(), sol: new THREE.Color(), bruma: new THREE.Color() }, num = { solForca: 0, estrelas: 1, densidade: 0.004 }, cx = new THREE.Color();
function tingir(a: Ceu, k: number) { (['topo', 'meio', 'hor', 'sol', 'bruma'] as const).forEach((n) => cor[n].lerp(cx.set(a[n]), k)); (['solForca', 'estrelas', 'densidade'] as const).forEach((n) => (num[n] = lerp(num[n], a[n], k))); }
const MANHA: Ceu = { topo: 0x3d6b96, meio: 0x9fb7c4, hor: 0xf0c39a, sol: 0xffd2a0, solForca: 0.75, ladoSol: 1, estrelas: 0, bruma: 0xb8b6b2, densidade: 0.0035 };
const ladoSol = { v: -1 };

// ---------- navegar ----------
const salvar = (i: number) => guardar(CHAVE, String(i));
function irPara(i: number, prologo = false) {
  rel.limpar(); sairDaPraia(); if (i === 0) traco.length = 0; fase = 'deriva'; acerto = 0; pendente = 0; acesoAntes = false; hora = i; s = i === 0 ? 4 : marcos[i - 1] + 4; v = 0; ox = vox = 0; hCam = i; kR = acerto = pAp = tFase = kOlha = kMao = kAur = kAlto = alto = 0; espanto = tEsp = 0; apagou = fechado = false; tApagou = 0; lamp = 0; L.uLamp.value = 0; L.uDia.value = 0; L.uVivo.value = 1; mar.decai.value = 0.42; ladoSol.v = -1;
  if (i === 0) { luz = 0; tJogo = 0; porHora = new Array(HORAS.length).fill(0); pesc = new Set(); } else { const feito = porHora.reduce((a, b) => a + b, 0); if (feito < 1) { for (let k = 0; k < Math.min(i, I_CORPO); k++) porHora[k] = 6; luz = Math.min(i, I_CORPO) * 6; } }
  cid = alvoCidade(); fecharObra(); formas.forEach((f) => { if (f.cai) f.cai.value = 0; }); boias.reiniciar(i === 0); tracos.reiniciar(); roubo.reiniciar(); tarrafa.recolher(); onda0 = -1; acesoAntes = false; cidade.ligarTelao(false); if (corpo) { corpo.pontos.visible = false; corpo.u.uForca.value = corpo.u.uEspanto.value = 0; }
  ditas.clear(); ui.calar(); ui.ficha(null); ui.modo(''); tingir(HORAS[i].ceu, 1); mar.limpar(r); pruaA.x = NaN; maoA.x = NaN; em(s, q); rumo = Math.atan2(q.t.x, -q.t.z); casco.colocar(q.p.x, q.p.z, rumo); yaw = pit = 0; olhar.copy(q.t);
  negro = 1; alvoNegro = 0; canoa.grupo.visible = true; tTit = -1; quando = tJogo + (prologo ? 7 : 1.4); ui.hora(i); abrirHora(i, prologo ? 7400 : 1700); som.tocar(HORAS[i].faixa); som.volume(0.85); salvar(i);
}
function abrirHora(i: number, ms: number) { rel.depois(ms, () => { if (hora !== i || fase !== 'deriva') return; escrever(HORAS[i].titulo.toLowerCase(), 0.6, 0.13, 0.5, 0.86, 'italic 500', 0.01); gravarTitulo(); tTit = 0; mar.titulo.uTitA.value = 1.3; }); }
const alvoCidade = () => clamp(0.04 + Math.min(hora, 11) * 0.012 + 0.82 * (1 - Math.exp(-luz / 85)), 0, 1);
function dizer(lista: Fala[], f: number, chave: string) { lista.forEach((x, i) => { const id = chave + i; if (f >= x.em && !ditas.has(id)) { ditas.add(id); ui.falar(x); } }); }

ui.aoComecar = (c) => { som.iniciar(); entrada.ativo = true; irPara(c ? lerInteiro(CHAVE, 0, ULT) : 0, !c); ui.entrar(!c); };
ui.aoSaltar = (i) => { som.iniciar(); entrada.ativo = true; irPara(clamp(i, 0, ULT)); ui.entrar(false); };
ui.aoRecomecar = () => { som.iniciar(); entrada.ativo = true; irPara(0, true); ui.entrar(true); };
ui.aoPausar = (p) => { pausado = p; entrada.soltar(); entrada.ativo = !p && fase !== 'abertura' && fase !== 'fim' && fase !== 'areia'; vid?.pausar(p); som.volume(p ? 0.35 : 0.85, 0.4); if (p) som.noite(0.4, 0, 0, 0); };
ui.aoFilme = (a) => som.volume(a ? 0 : fase === 'abertura' ? 0 : 0.85, 0.3);
ui.aoMudo = () => som.alternarMudo();
ui.aoFaixa = (id) => { som.iniciar(); som.volume(0.85, 0.2); som.noite(1, 0, 0, 0); som.tocar(id, 1); };
ui.aoRadio = () => som.radio();
document.addEventListener('visibilitychange', () => { const o = document.hidden; som.suspender(o); vid?.pausar(o || pausado); entrada.soltar(); ponteiro.baixo = false; });

// ---------- tamanho e qualidade ----------
const teto = Math.min(devicePixelRatio || 1, movel ? 1.5 : 1.6); let qRefl = movel ? 0.35 : 0.5;
/** comeca por um orcamento de pixels (a pos-producao custa por pixel) e sobe se sobrar */
const dpr0 = Math.min(teto, Math.max(0.75, Math.sqrt((movel ? 1.6e6 : 2.3e6) / Math.max(1, innerWidth * innerHeight))));
const qual = new Qualidade(url.has('fixo') ? teto : dpr0, teto, 0.65, () => medir(), (n) => { if (n === 1) { imagem.feixes = false; qRefl = 0.3; medir(); } else if (n === 2) imagem.bloom.enabled = false; else { qRefl = 0.18; medir(); } }, url.has('fixo'));
function medir() {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), d = qual.dpr; r.setPixelRatio(d); r.setSize(w, h, false); cam.aspect = w / h; imagem.tamanho(w, h, d); mar.tamanho(w * d, h * d, qRefl); L.uAltura.value = h * d;
  medirObra(aspObra);
}
let aspObra = 9 / 16;
/** obra inteira, acima da linha da agua, em qualquer proporcao */
function medirObra(asp: number) {
  aspObra = asp; L.uAspecto.value = asp; const cy = cam.aspect < 1 ? 0.33 : 0.12; let mh = cam.aspect < 1 ? 0.5 : 0.74, mw = (mh * asp) / cam.aspect; const mx = cam.aspect < 1 ? 0.92 : 0.43; // a ficha e a frase moram dos lados
  if (mw > mx) { mw = mx; mh = (mw * cam.aspect) / asp; } ret.set(0, cy, mw, mh);
}
addEventListener('resize', () => { medir(); if (pausado) imagem.desenhar(cena, cam); }); addEventListener('orientationchange', () => rel.depois(250, medir)); medir();

// ---------- um passo da noite ----------
function passo(dt: number) {
  relogio += dt; tFase += dt; L.uT.value = relogio; entrada.atualizar(dt); if (fase !== 'abertura' && fase !== 'fim') tJogo += dt;
  const parado = entrada.ociosa > 6 || auto, H = HORAS[hora], noMar = fase === 'deriva' || fase === 'mira' || fase === 'lance' || fase === 'pega' || fase === 'remanso';
  let dedo = entrada.nadando; const folga = marcos[hora] - s, temForma = !!H.suporte;

  // conducao sozinha: o filme anda
  let mx = entrada.x / 1.15, my = entrada.y / 1.15;
  // no toque: arrastar conduz no escuro, segurar parado acende e o dedo vira o cursor
  const perto = fase === 'mira' || (fase === 'deriva' && temForma && hora < ULT && folga < 16);
  if (ponteiro.toque && ponteiro.baixo && noMar) { if (perto && ponteiro.gesto === 'arrasta') ponteiro.gesto = 'segura'; if (ponteiro.gesto === '' && relogio - ponteiro.t0 > (perto ? 0.08 : 0.2)) ponteiro.gesto = 'segura'; if (fase !== 'remanso') dedo = dedo && ponteiro.gesto === 'segura'; if (ponteiro.gesto === 'segura') { mx = clamp(ponteiro.x, -1, 1); my = clamp(ponteiro.y, -1, 1); } }
  if (parado && noMar) { mx = Math.sin(relogio * 0.21) * 0.34; my = Math.sin(relogio * 0.17 + 1) * 0.16; if (fase === 'mira') { mx = ret.x + Math.sin(relogio * 0.6) * 0.1; my = ret.y + Math.sin(relogio * 0.5) * 0.15; } }
  if (fase === 'abertura') { mx = Math.sin(relogio * 0.1) * 0.1; my = 0; dedo = false; }
  if (parado) dedo = fase === 'mira' ? tFase > (auto ? 1.2 : 5) && acerto < 1 : fase === 'deriva' ? auto && hora !== I_CORPO && Math.sin(relogio * 0.35) > 0.86 && folga > 40 : false;

  // ---------- lamparina ----------
  const podeLuz = fase === 'deriva' || fase === 'mira'; querLuz = podeLuz && dedo && negro < 0.6;
  if (querLuz !== aceso) { aceso = querLuz; if (aceso) { som.acende(); navigator.vibrate?.(12); } else if (podeLuz) som.apaga(); }
  lamp = amortece(lamp, querLuz ? 1 : 0, querLuz ? 7 : fase === 'lance' ? 9 : 4.5, dt); const tremula = 1 + Math.sin(relogio * 13) * 0.035 + Math.sin(relogio * 23.7) * 0.03 + Math.sin(relogio * 5.1) * 0.03;
  L.uLamp.value = lamp * tremula * 1.15; canoa.acender(lamp * tremula, fase === 'mao' || fase === 'aurora' || fase === 'fim' ? Math.max(0, 1 - tFase * 0.5) * (fase === 'mao' ? 1 : 0) : 1);
  const custa = (querLuz ? 1 : 0) + (fase === 'pega' ? 1 : 0); if (custa) { luz += dt * custa; porHora[hora] += dt * custa; }
  if (fase !== 'mao' && fase !== 'aurora' && fase !== 'fim') cid = amortece(cid, alvoCidade(), 0.5, dt);
  L.uCidade.value = cid * (fase === 'abertura' ? 0.5 : 1);

  // ---------- andar ----------
  let alvoV = 0;
  if (fase === 'abertura') alvoV = 0; else if (fase === 'deriva') { alvoV = lerp(ARRASTA, 0.35, lamp); if (hora === I_CORPO) alvoV = Math.min(alvoV, 4.2); if (folga < 24 && (temForma || hora === ULT)) alvoV = perto ? Math.min(acerto > ARMA || pendente > 0 ? 4.5 : 2.4, 0.6 + folga * 0.3) : Math.min(alvoV, 0.4 + folga * 0.24); if (negro > 0.7 || tJogo < quando - 3) alvoV *= 0.35; }
  v = amortece(v, alvoV, fase === 'deriva' ? 0.75 : 2.6, dt);
  // o coelho da rota espera o casco: se ele encostou ou desviou, a noite nao foge na frente
  em(s, q); const longe = Math.hypot(casco.x - q.p.x - q.d.x * ox, casco.z - q.p.z - q.d.z * ox); if (!dbg.congela) s = Math.min(COMPRIMENTO - 3, s + v * dt * clamp(1.7 - longe / 5, 0.12, 1));
  const alvoX = fase === 'deriva' ? mx * 7.5 * (1 - kR) : 0; vox = amortece(vox, clamp((alvoX - ox) * 0.75, -3.4, 3.4) * (fase === 'deriva' ? clamp(v / 3, 0, 1) : 0.5), 2, dt); ox += vox * dt; if (fase !== 'deriva') ox = amortece(ox, 0, 1.2, dt);
  em(s, q); pC.copy(q.p).addScaledVector(q.d, ox); em(s + 5 + Math.max(0, v) * 1.4, q2); t1.copy(q2.p).addScaledVector(q2.d, ox);
  const fimNoite = fase === 'aurora' || fase === 'fim';
  if (!naPraia) {
  casco.passo(dt, pC.x, pC.z, t1.x, t1.z, v, fimNoite ? 1.15 : null, OBSTACULOS, boias.perto, relogio, onda);
  pC.set(casco.x, 0, casco.z); rumo = casco.psi; rolo = casco.rol;
  if (casco.choque > 0.18 && relogio - tBaque > 0.35) { tBaque = relogio; som.baque(casco.choque); mar.anel(casco.cx, casco.cz, Math.min(1.2, casco.choque)); mar.mexer(casco.cx, casco.cz, casco.cx + Math.cos(rumo) * 0.6, casco.cz + Math.sin(rumo) * 0.6, 0.7, casco.choque * 1.5); navigator.vibrate?.(Math.round(10 + casco.choque * 20)); tremor = Math.max(tremor, Math.min(1, casco.choque)); }
  if (casco.boia) { som.sino(0.55); mar.anel(casco.boia.x, casco.boia.z, 0.7); }
  canoa.grupo.position.set(pC.x, casco.y, pC.z); canoa.grupo.rotation.set(casco.cab + Math.sin(relogio * 0.9) * 0.006, -rumo, casco.rol + Math.sin(relogio * 0.7 + 1) * 0.008, 'YXZ');
  }
  const on = onda(pC.x, pC.z, relogio); canoa.grupo.updateMatrixWorld(true); mar.canoaI.copy(canoa.grupo.matrixWorld).invert();

  // ---------- fases ----------
  if (fase === 'deriva') {
    if (tJogo > quando) dizer(H.falas, (s - inicio(hora)) / (marcos[hora] - inicio(hora)), 'h' + hora + '_');
    if (hora < ULT && folga < 62 && temForma && imgHora !== hora && L.uImg.value < 0.02) abrirObra(hora);
    if (perto && imgHora !== hora) abrirObra(hora); // a obra de antes ainda se apagando nao pode travar a chegada
    if (perto && folga >= 6) { // chegando: segurar em qualquer lugar carrega sem parar; armado antes da hora, o lance fica guardado para a chegada
      acerto = clamp(acerto + dt * (querLuz && lamp > 0.5 ? CARGA : querLuz ? 0 : -0.25), 0, 1); ui.mira(Math.max(acerto, querLuz ? 0.03 : 0, pendente > 0 ? 1 : 0), (mx * 0.5 + 0.5) * innerWidth, (0.5 - my * 0.5) * innerHeight, acerto > ARMA || pendente > 0);
      if (querLuz) ui.guia(acerto > ARMA ? LANCE : CHEGANDO, 3); if (sobreForma(mx, my)) { miraX = mx; miraY = my; }
      if (acesoAntes && !querLuz && !pausado && acerto > ARMA) { pendente = suave(acerto, ARMA - 0.1, 0.92); ui.guia(''); } acesoAntes = querLuz;
    } else if ((acerto > 0 || pendente > 0) && folga >= 6) { acerto = 0; pendente = 0; ui.mira(0, 0, 0); }
    if (temForma && folga < 6) { if (imgHora !== hora) abrirObra(hora); fase = 'mira'; tFase = 0; ui.calar(); som.fundo(); curtos = 0; if (pendente > 0) { const q0 = pendente; pendente = 0; lancar(q0); } else { acesoAntes = querLuz; ui.guia(querLuz && acerto > ARMA ? LANCE : MIRE, 30); } }
    else if (hora === I_CORPO && folga < 1) proxima();
    else if (hora === ULT && folga < 0.6) { fase = 'mao'; tFase = 0; cidadeMao = Math.max(0.25, cid); cid = cidadeMao; ui.calar(); ui.modo('mao'); som.fundo(); mar.decai.value = 0.16; entrada.ociosa = 0; }
    if (H.vigia && temForma && folga < 52 && folga > 8 && tJogo > quando && !ditas.has('v' + hora)) { ditas.add('v' + hora); som.apupo(H.lado); ui.falar({ em: 0, voz: 'vigia', texto: H.vigia }); }
  } else if (fase === 'mira') {
    // dentro do retangulo da forma?
    // segurar em qualquer lugar carrega: a camera ja enquadra a forma, a mira so escolhe de que lado a obra sobe
    const dentro = querLuz && lamp > 0.5;
    acerto = clamp(acerto + dt * (dentro ? CARGA : querLuz ? 0 : -0.25), 0, 1); ui.mira(Math.max(acerto, querLuz ? 0.03 : 0), (mx * 0.5 + 0.5) * innerWidth, (0.5 - my * 0.5) * innerHeight, acerto > ARMA);
    if (dentro && acerto > ARMA) ui.guia(LANCE, 3); else if (tFase > 1 && !ui.guiando) ui.guia(MIRE, 30);
    if (sobreForma(mx, my)) { miraX = mx; miraY = my; }
    // soltar lanca. Antes de armar, a rede cai curta e volta. Cheia demais, sai sozinha
    const solta = acesoAntes && !querLuz && !pausado; acesoAntes = querLuz;
    if (acerto >= 1 && (parado || (tCheia += dt) > 1)) lancar(1); else if (solta && acerto > ARMA) lancar(suave(acerto, ARMA - 0.1, 0.92)); else if (solta && acerto > 0.12) { ui.guia(CURTO, 3.5); som.sopro(0.2, 900, 2400, 0.4); curtos++; }
    if (acerto < 1) tCheia = 0;
  } else if (fase === 'lance') {
    ui.mira(0, 0, 0); // a rede no ar; quem decide agora e ela
    if (tFase > 6) { onda0 = -1; pOnda = 0; colher(); } // rede e onda levam ~2,5 s: se algo falhar, a obra vem mesmo assim
  } else if (fase === 'pega') {
    L.uPega.value = clamp(tFase / 3.2, 0, 1); L.uLimpo.value = suave(tFase, 2.2, 4); if (tFase > 4) { fase = 'remanso'; tFase = 0; pAp = 0; soltou = !entrada.nadando; ui.ficha(hora); if (H.obraId) pesc.add(H.obraId); som.volume(0.55, 1.5); /* a frase de chegada mora na cartela */ }
  } else if (fase === 'remanso') {
    if (!entrada.nadando) soltou = true; const sozinho = (entrada.ociosa > 6 && tFase > 17) || (auto && tFase > 6);
    pAp = clamp(pAp + dt * (soltou && entrada.nadando && tFase > 0.8 ? 1 / 1.1 : sozinho ? 1 / 1.5 : -1.8), 0, 1); ui.apagar(pAp);
    if (pAp >= 1) { som.apaga(); som.quebra(); som.volume(0.85, 1); ui.calar(); ui.ficha(null); kOlha = 1; tImg = 0; proxima(); }
  } else if (fase === 'mao') passoMao(dt);
  else if (fase === 'aurora') passoAurora(dt);
  else if (fase === 'areia') passoAreia(dt);

  // a imagem que ficou para tras se parte com o ponto de vista
  if (L.uImg.value > 0 && fase === 'deriva') {
    tImg += dt; L.uLimpo.value = amortece(L.uLimpo.value, 0, 3.4, dt); if (L.uLimpo.value < 0.004) L.uLimpo.value = 0;
    const f = formas.find((x) => x.hora === imgHora); if (f?.cai && HORAS[f.hora].suporte === 'lanco') { const a = f.cai.value; f.cai.value = Math.max(0, tImg - 2.4) * 0.8; if (a === 0 && f.cai.value > 0) { for (let k = 0; k < 4; k++) mar.anel(bases[f.hora].centro.x + (k - 1.5) * 4, bases[f.hora].centro.z, 1.1); som.sopro(0.6, 2600, 300, 2.4); } }
    L.uImg.value = suave(13 - tImg, 0, 4.5) || 0; if (L.uImg.value <= 0.002) fecharObra();
  }

  // ---------- camera ----------
  // a hora pode ter virado neste mesmo passo (proxima): folga e forma da hora de agora, nao as do inicio do passo
  const folgaJa = marcos[hora] - s, naForma = (fase === 'mira' || fase === 'lance' || fase === 'pega' || fase === 'remanso') ? 1 : fase === 'deriva' && !!HORAS[hora].suporte ? suave(24 - folgaJa, 0, 22) : 0; kR = amortece(kR, naForma, fase === 'deriva' ? 1.6 : 2.4, dt);
  const livre = 1 - kR; yaw = amortece(yaw, mx * (movel ? 0.5 : 0.62) * livre, 2.4, dt); pit = amortece(pit, (my * 0.24 - 0.02) * livre, 2.4, dt);
  t2.set(Math.sin(rumo + yaw), 0, -Math.cos(rumo + yaw)); t2.y = Math.tan(pit - (cam.aspect < 1 ? 0.06 : 0.03)); t2.normalize();
  // olhar para a forma que fica: a imagem se abrindo em pedacos
  kOlha = amortece(kOlha, fase === 'deriva' && L.uImg.value > 0.05 && tImg < 7.5 ? 1 : 0, fase === 'deriva' && tImg < 1 ? 3 : 0.9, dt);
  if (kOlha > 0.002 && imgHora >= 0) { t3.copy(bases[imgHora].centro).setY(8.5 * (1 - 0.95 * clamp((formas.find((x) => x.hora === imgHora)?.cai?.value ?? 0) / 1.6, 0, 1))).sub(pC).normalize(); t2.lerp(t3, kOlha * 0.86).normalize(); }
  if (naForma > 0.001 || kR < 0.01) hCam = hora; const B = bases[hCam]; dirR.copy(B.frente).multiplyScalar(Math.cos(INCL)).addScaledVector(CIMA, Math.sin(INCL)); const ke = kR * kR * (3 - 2 * kR); if (ke > 0.001) t2.lerp(dirR, ke).normalize();
  pCam.copy(pC).addScaledVector(t3.set(Math.sin(rumo), 0, -Math.cos(rumo)), -1.15); pCam.y = OLHO + casco.y * 0.9 - Math.sin(casco.cab) * 1.15 * (calmo ? 0.3 : 0.8); tremor = amortece(tremor, 0, 5, dt); if (tremor > 0.01 && !calmo) { pCam.x += Math.sin(relogio * 47) * tremor * 0.04; pCam.y += Math.sin(relogio * 61) * tremor * 0.05; } if (ke > 0.001) { t3.copy(B.parada); t3.y = OLHO; pCam.lerp(t3, ke); }
  const resp = calmo ? 0.2 : 1; pCam.x += Math.sin(relogio * 0.6) * 0.025 * resp * livre; pCam.y += Math.sin(relogio * 0.87) * 0.022 * resp * (fase === 'remanso' || fase === 'pega' ? 0 : 1); let rolCam = (Math.sin(relogio * 0.7 + 1) * 0.011 + rolo * 0.35) * resp * livre, fov = lerp(cam.aspect < 1 ? 68 : 56, cam.aspect < 1 ? 60 : 50, ke);
  if (fase === 'abertura') { const a = rumo - (cam.aspect < 1 ? 0.7 : 0.92) + Math.sin(relogio * 0.1) * 0.02; t2.set(Math.sin(a), -0.1, -Math.cos(a)).normalize(); }
  kMao = amortece(kMao, fase === 'mao' ? 1 : 0, 0.7, dt); kAur = amortece(kAur, fase === 'aurora' || fase === 'fim' ? 1 : 0, 0.4, dt);
  if (kMao > 0.001) { const k = kMao * kMao * (3 - 2 * kMao); t3.set(-1, cam.aspect < 1 ? -0.3 : -0.2, -0.22).normalize(); t2.lerp(t3, k).normalize(); t3.copy(pC); t3.x -= 0.75; t3.y = 2 + on * 0.4; pCam.lerp(t3, k); rolCam *= 1 - k; fov = lerp(fov, cam.aspect < 1 ? 66 : 52, k); }
  if (kAur > 0.001) { const k = kAur * kAur * (3 - 2 * kAur); t2.y = lerp(t2.y, 0.05, k); t2.normalize(); fov = lerp(fov, 54, k); }
  // 4h: a unica vez em que o filme sai do corpo. Se a luz acende, volta
  alto = fase === 'deriva' && hora === I_CORPO && lamp < 0.2 && espanto < 0.5 ? suave(naCorpo(), 0.3, 0.42) * (1 - suave(naCorpo(), 0.86, 0.96)) : 0; kAlto = amortece(kAlto, alto, alto < kAlto ? 1.1 : 0.55, dt);
  if (kAlto > 0.001) { const k = kAlto * kAlto * (3 - 2 * kAlto); t3.copy(pC).addScaledVector(t1.set(Math.sin(rumo), 0, -Math.cos(rumo)), lerp(-1.15, -11, k)); t3.x += 2.5 * k; t3.y = lerp(pCam.y, cam.aspect < 1 ? 21 : 15.5, k); pCam.copy(t3); t3.copy(pC).addScaledVector(t1, 7 + mx * 2).sub(pCam).normalize(); t2.lerp(t3, k).normalize(); rolCam = lerp(rolCam, Math.sin(relogio * 0.23) * 0.03, k); }
  if (naPraia) { enquadrar(dt); pCam.copy(camP); t2.copy(camA).sub(camP).normalize(); rolCam = Math.sin(relogio * 0.47) * 0.005 * resp; fov = fase === 'areia' || (fase === 'fim' && naPraia) ? (etapa === 2 && olharReg === 'cidade' ? (cam.aspect < 1 ? 80 : 60) : cam.aspect < 1 ? 58 : 46) : cam.aspect < 1 ? 66 : 50; }
  cam.position.copy(pCam); cam.up.copy(CIMA); if (olhar.lengthSq() < 0.1) olhar.copy(t2); olhar.copy(t2); cam.lookAt(t3.copy(pCam).add(t2)); cam.rotateZ(rolCam); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); L.uCam.value.copy(cam.position);

  // ---------- facho: do cursor para o mundo ----------
  raio.set(mx, my, 0.5).unproject(cam).sub(cam.position).normalize(); lampP.copy(canoa.lamp).applyMatrix4(canoa.grupo.matrixWorld); alvoLuz.copy(cam.position).addScaledVector(raio, 34);
  t3.copy(alvoLuz).sub(lampP).normalize(); L.uLampP.value.copy(lampP); L.uLampD.value.lerp(t3, 1 - Math.exp(-dt * 9)).normalize();
  // onde a luz toca a agua
  const dy = raio.y < -0.02 ? Math.min(30, -cam.position.y / raio.y) : 16; alvoLuz.copy(cam.position).addScaledVector(t1.copy(raio).setY(0).normalize(), Math.max(3, Math.min(24, dy))).setY(0);
  peixes.u.uAlvo.value.copy(alvoLuz); peixes.u.uChama.value = amortece(peixes.u.uChama.value, lamp, 0.8, dt); peixes.u.uQtd.value = amortece(peixes.u.uQtd.value, fase === 'mao' ? 0.3 : 1, 1, dt); peixes.u.uCanoa.value.copy(pC); peixes.u.uRumo.value.set(q.t.x, q.t.z).multiplyScalar(0.5);
  if (lamp > 0.3 && podeLuz) roubo.subir(dt, 24 * lamp, alvoLuz, 3.4); if (fase === 'pega') roubo.subir(dt, 34, t1.copy(B.centro).setY(0.2).addScaledVector(B.frente, -6), 7); roubo.enviar();

  // ---------- agua ----------
  t1.copy(canoa.grupo.position); prua.set(0, 0, -4.3).applyMatrix4(canoa.grupo.matrixWorld); const vc = Math.max(0, casco.u); if (!Number.isNaN(pruaA.x) && vc > 0.05 && pruaA.distanceTo(prua) < 6) { const fz = Math.min(1, vc / ARRASTA) * (fase === 'abertura' ? 0 : 1); t2.set(Math.cos(rumo), 0, Math.sin(rumo)); for (const l of [1, -1]) mar.mexer(pruaA.x + t2.x * l * 0.28, pruaA.z + t2.z * l * 0.28, prua.x + t2.x * l * 0.4, prua.z + t2.z * l * 0.4, 0.55, fz * dt * 11); t3.set(0, 0, 3.6).applyMatrix4(canoa.grupo.matrixWorld); mar.mexer(t3.x, t3.z, t3.x + Math.sin(relogio * 2.3) * 0.5, t3.z, 0.75, fz * dt * 6); }
  pruaA.copy(prua);
  // remada: duas mexidas por vez, uma de cada lado
  if (fase === 'deriva' && v > 1.5 && relogio - semente > 2.3) { semente = relogio; const l = Math.round(relogio / 2.3) % 2 ? 1 : -1; t2.set(Math.cos(rumo), 0, Math.sin(rumo)); t3.copy(pC).addScaledVector(t2, l * 1.15); mar.mexer(t3.x, t3.z, t3.x - q.t.x * 1.3, t3.z - q.t.z * 1.3, 0.8, 1.5); som.sopro(0.06, 400, 1300, 0.7); }
  if (fase === 'abertura') { const a = relogio * 0.35, rx = pC.x - 11 + Math.cos(a) * 5, rz = pC.z - 9 + Math.sin(a * 1.6) * 4; if (!Number.isNaN(maoA.x)) mar.mexer(maoA.x, maoA.z, rx, rz, 0.5, dt * 8); maoA.set(rx, 0, rz); }
  const boia = fase === 'deriva' ? boias.atualizar(relogio, dt, s, pC) : (boias.atualizar(relogio, dt, -999, pC), null);
  if (boia) { som.sino(); mar.anel(boia.p.x, boia.p.z, 1.5); ui.faixa(boia.faixa); som.tocar(boia.faixa, 2.5); }
  const jc = naPraia ? t1.copy(praia.copo).addScaledVector(praia.n, 6) : fase === 'mao' ? t1.set(pC.x - 9, 0, pC.z - 2) : t1.copy(pC).addScaledVector(q.t, 24); mar.simular(r, dt, jc.x, jc.z, naPraia ? 80 : fase === 'mao' ? 44 : 110); mar.malha.position.set(cam.position.x, 0, cam.position.z);

  // ---------- tarrafa, vigia, arrastao ----------
  if (tarrafa.atualizar(dt) && fase === 'lance') caiu(); passoOnda();
  vigia.atualizar(relogio, dt, hora, folga, fase !== 'abertura' && fase !== 'mao' && fase !== 'aurora' && fase !== 'fim');
  if (naPraia) { praia.gente.espalhar(cam.aspect < 1); praia.atualizar(relogio, dt, veio, Math.min(vCabo, 1.25), puxao, apagou, saindo, luzCopo, solta, cam.position); praia.gente.u.uMostra.value = fase === 'areia' || fase === 'fim' ? 0.35 + 0.65 * noiteReg : 1; mexerBoca(); }

  // ---------- Espinhaco ----------
  passoCorpo(dt);
  if (constel) constel.u.uCeu.value = amortece(constel.u.uCeu.value, fase === 'areia' || fase === 'fim' ? noiteReg * noiteReg : 1 - L.uDia.value * 0.94, 2, dt);

  // ---------- ceu e som ----------
  if (!naPraia && fase !== 'aurora' && fase !== 'fim') { tingir(HORAS[hora].ceu, 1 - Math.exp(-dt * 0.35)); ladoSol.v = amortece(ladoSol.v, HORAS[hora].ceu.ladoSol, 0.3, dt); }
  L.uTopo.value.copy(cor.topo); L.uMeio.value.copy(cor.meio); L.uHor.value.copy(cor.hor); L.uBruma.value.copy(cor.bruma); L.uSolCor.value.copy(cor.sol); L.uSolF.value = num.solForca; L.uDens.value = num.densidade; L.uEstrelas.value = num.estrelas; L.uSolDir.value.set(ladoSol.v, lerp(0.03, 0.09, kAur) + 0.2 * L.uDia.value * kAur, lerp(-0.25, -0.5, kAur)).normalize(); L.uGiro.value = 0.1 + (s / COMPRIMENTO) * 1.1 + relogio * 0.0008;
  const alvoEsc = fase === 'abertura' ? 0.9 : lamp > 0.1 ? 0 : fase === 'lance' ? 0.9 : fase === 'pega' || fase === 'remanso' ? 0.3 : L.uImg.value > 0.2 ? 0.55 : 1; L.uEscuro.value = amortece(L.uEscuro.value, alvoEsc, alvoEsc < L.uEscuro.value ? 4 : 0.75, dt);
  if (fase !== 'mao' && fase !== 'aurora' && fase !== 'fim') L.uVivo.value = amortece(L.uVivo.value, 1.05 - cid * 0.5, 0.6, dt);
  grave = amortece(grave, som.energia(), 9, dt); L.uGrave.value = (calmo ? 0.4 : 1) * grave;
  som.noite(fase === 'abertura' ? 0.2 : clamp(L.uEscuro.value * 0.9 + (fase === 'remanso' ? 0.25 : 0), 0, 1), lamp, fase === 'aurora' || fase === 'fim' ? 0 : cid, v);
  cidade.atualizar(dt, fase === 'mao' ? clamp(cid * 1.6, 0, 1) : 0); vid?.vigiar(dt);
  for (const f of formas) { const d = marcos[f.hora] - s; const vis = d < 150 && d > -70 && !naPraia && fase !== 'aurora' && fase !== 'fim'; f.grupo.visible = vis; if (vis) f.atualizar?.(relogio, dt); } barcos.atualizar(relogio, s); 

  // titulo no mar
  if (tTit >= 0) { tTit += dt; mar.titulo.uTit.value = (tTit < 2.4 ? suave(tTit, 0, 2.4) : 1 - suave(tTit, 4.2, 7.4)); if (tTit > 7.6) { tTit = -1; mar.titulo.uTit.value = 0; } }
  else if (fase === 'abertura') mar.titulo.uTitA.value = 2.4, mar.titulo.uTit.value = amortece(mar.titulo.uTit.value, 1, 0.5, dt); else mar.titulo.uTit.value = amortece(mar.titulo.uTit.value, 0, 1.4, dt);

  // o caminho da noite, para o registro
  if (!naPraia && fase !== 'abertura' && fase !== 'fim' && (tAmostra += dt) > 0.5) { tAmostra = 0; em(s, qa); traco.push({ s, ox: (casco.x - qa.p.x) * qa.d.x + (casco.z - qa.p.z) * qa.d.z, luz: lamp > 0.3 }); if (traco.length > 3000) traco.shift(); }

  // ---------- imagem final ----------
  negro = amortece(negro, alvoNegro, 1.3, dt); clarao = amortece(clarao, 0, 6, dt); const u = imagem.u; u.uMoldura.value = HORAS[imgHora >= 0 ? imgHora : hora]?.suporte === 'cerracao' ? 0 : 1; u.uNegro.value = clamp(negro, 0, 1); u.uClarao.value = clarao; u.uExp.value = lerp(1.05, 1.5, L.uEscuro.value) * lerp(1, 0.78, L.uDia.value); u.uRet.value.copy(ret); u.uEspanto.value = amortece(u.uEspanto.value as number, espanto, 2, dt); imagem.bloom.strength = forcaBloom * (1 - 0.75 * L.uDia.value);
  ui.balanca(cid, lamp > 0.3); ui.tique(dt);
  if (guiaLuz > 0) guiaLuz -= dt;
}

const naCorpo = () => (s - inicio(I_CORPO)) / (marcos[I_CORPO] - inicio(I_CORPO));
/** CARGA: o anel enche em ~1 s; pendente: o lance armado antes da chegada, guardado (0 = nada) */
const CARGA = 1 / 1.05; let pendente = 0; const sobreForma = (x: number, y: number) => Math.abs(x - ret.x) / (ret.z + 0.22) < 1 && Math.abs(y - ret.y) / (ret.w + 0.26) < 1;
let acesoAntes = false, tCheia = 0, miraX = 0, miraY = 0; const mao = new THREE.Vector3(), alvoR = new THREE.Vector3();
/** a onda de ardentia que a rede acorda: corre do ponto em que ela caiu ate o pe da forma, e la acende a obra */
let onda0 = -1, pOnda = 0; const fonte = new THREE.Vector3(), foz = new THREE.Vector3(), frenteA = new THREE.Vector3(), frenteB = new THREE.Vector3(), lateral = new THREE.Vector3();
const ONDA_DUR = calmo ? 0.8 : 1.15;
/** q 0..1: lance cheio abre menos torto. A rede cai no mar, entre a bateira e a forma, no rumo da mira */
function lancar(q: number) {
  fase = 'lance'; tFase = 0; forma = q; tCheia = 0; acesoAntes = false; onda0 = -1; ui.guia(''); ui.mira(0, 0, 0); const B = bases[hora];
  mao.set(0.55, 1.25, 0.4).applyMatrix4(canoa.grupo.matrixWorld); raio.set(clamp(miraX, ret.x - ret.z * 0.7, ret.x + ret.z * 0.7), clamp(miraY, ret.y - ret.w * 0.6, ret.y + ret.w * 0.6), 0.5).unproject(cam).sub(cam.position).normalize();
  const ux = clamp((miraX - ret.x) / (2 * ret.z) + 0.5, 0.15, 0.85); L.uPonto.value.set(ux, 0.1); // a obra sobe da agua, do lado em que a onda chega
  t1.copy(raio).setY(0).normalize(); const longe = clamp(B.parada.distanceTo(B.centro) * (0.36 + 0.12 * q), 6.5, 11.5);
  alvoR.copy(pC).addScaledVector(t1, longe); alvoR.y = onda(alvoR.x, alvoR.z, relogio) - 0.05; fonte.copy(alvoR).setY(0);
  lateral.set(-B.frente.z, 0, B.frente.x); foz.copy(B.centro).addScaledVector(B.frente, -4.5).addScaledVector(lateral, (ux - 0.5) * 9).setY(0);
  tarrafa.lancar(mao, alvoR, lerp(2.1, 2.8, q), q, calmo ? 0.75 : 1.3); som.lanca(); navigator.vibrate?.([14, 30, 22]);
}
/** a chumbada bate na agua: aneis, e a onda comeca a correr para a forma */
function caiu() {
  onda0 = relogio; som.chumbada(); navigator.vibrate?.(18); frenteA.copy(fonte);
  mar.anel(fonte.x, fonte.z, 1.5); mar.anel(fonte.x + 0.6, fonte.z - 0.4, 0.8);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; mar.mexer(fonte.x, fonte.z, fonte.x + Math.cos(a) * 2.2, fonte.z + Math.sin(a) * 2.2, 0.6, 1.6); }
}
/** a frente da onda: um leque que abre enquanto corre, com o miolo mais forte */
function passoOnda() {
  if (onda0 < 0 || fase !== 'lance') return; const p = clamp((relogio - onda0) / ONDA_DUR, 0, 1), e = 1 - Math.pow(1 - p, 1.6);
  frenteB.lerpVectors(fonte, foz, e); t1.copy(foz).sub(fonte).setY(0).normalize(); t2.set(-t1.z, 0, t1.x); const abre = 0.6 + e * 3.2;
  mar.mexer(frenteA.x, frenteA.z, frenteB.x, frenteB.z, 0.85 + e * 0.8, 3.6);
  for (const l of [-1, 1]) mar.mexer(frenteA.x + t2.x * l * abre * 0.8, frenteA.z + t2.z * l * abre * 0.8, frenteB.x + t2.x * l * abre, frenteB.z + t2.z * l * abre, 0.5 + e * 0.5, 2.2);
  // a frente deixa aneis pelo caminho, como pedra quicando
  if (Math.floor(p * 4) !== Math.floor(pOnda * 4) && p < 1) mar.anel(frenteB.x, frenteB.z, 0.7);
  pOnda = p; frenteA.copy(frenteB); if (p >= 1) { onda0 = -1; pOnda = 0; mar.anel(foz.x, foz.z, 1.4); colher(); }
}
/** a chumbada encosta na forma: a obra vem na malha */
function colher() {
  fase = 'pega'; tFase = 0; L.uImg.value = 1; L.uPega.value = 0; L.uLimpo.value = 0; som.pega(); navigator.vibrate?.(40); clarao = Math.max(clarao, calmo ? 0 : 0.05 + 0.05 * forma);
  const c = bases[hora].centro; mar.anel(c.x, c.z, 1); mar.anel(c.x + 3, c.z + 2, 0.6);
}
function proxima() { hora = Math.min(ULT, hora + 1); fase = 'deriva'; tFase = 0; acerto = 0; pendente = 0; kR = Math.min(kR, 1); ditas.forEach((x) => { if (x.startsWith('h' + hora)) ditas.delete(x); }); ui.hora(hora); salvar(hora); som.tocar(HORAS[hora].faixa, 5); abrirHora(hora, hora >= I_CORPO ? 1500 : 6200); quando = tJogo + 5; }

/** 4h: ela passa por baixo. Se a luz acender, ela foge para o fundo. Nunca some de uma vez: quando a hora vira, segue nadando e mergulha ate apagar */
const nado = new THREE.Vector3(0, 0, -1);
function passoCorpo(dt: number) {
  if (!corpo) return; const g = corpo.pontos, U = corpo.u;
  if (hora === I_CORPO && fase === 'deriva') {
    const f = clamp(naCorpo(), 0, 1); if (f <= 0.2 && U.uForca.value < 0.004) { g.visible = false; return; } g.visible = true;
    if (lamp > 0.35) { espanto = 1; tEsp = 0; } else { tEsp += dt; if (tEsp > 2.6) espanto = 0; }
    if (espanto > 0.5 && lamp > 0.35 && guiaLuz <= 0) { guiaLuz = 9; ui.falar({ em: 0, voz: 'noite', texto: ESPANTOU }); }
    // o susto espalha e afunda devagar; a volta e mais lenta ainda
    U.uEspanto.value = amortece(U.uEspanto.value, espanto, espanto > U.uEspanto.value ? 1.3 : 0.45, dt); U.uForca.value = amortece(U.uForca.value, suave(f, 0.24, 0.42) * (1 - suave(f, 0.9, 1) * 0.55), 1.1, dt) as number;
    const av = lerp(-46, 30, clamp((f - 0.3) / 0.66, 0, 1)); em(s + av, q2); g.position.copy(q2.p).addScaledVector(q2.d, ox * 0.5 + Math.sin(f * 5) * 3); g.position.y = lerp(-9, -4, suave(f, 0.3, 0.6)) - U.uEspanto.value * 5 - suave(f, 0.86, 1) * 3; em(s + av + 14, q2); t1.copy(q2.p).setY(g.position.y); nado.copy(t1).sub(g.position).setY(0).normalize(); m1.lookAt(g.position, t1, CIMA); g.quaternion.setFromRotationMatrix(m1); g.scale.setScalar(U.uEscala.value); U.uFase.value += dt * 1.5; U.uAmp.value = 0.85;
    if (!ditas.has('corpo') && f > 0.4) { ditas.add('corpo'); som.fundo(); }
  } else if (!naPraia && ((fase === 'mao' && apagou) || fase === 'aurora')) {
    g.visible = true; const k = fase === 'aurora' ? 1 : clamp(tApagou / 13, 0, 1); U.uEspanto.value = amortece(U.uEspanto.value, 0, 1, dt); U.uForca.value = amortece(U.uForca.value, fase === 'aurora' ? 0 : 1, 0.9, dt);
    t1.set(pC.x - 20, -2.6, pC.z - 34 + k * 46); g.position.copy(t1); m1.lookAt(t1, t2.copy(t1).add(t3.set(0.35, 0, 1)), CIMA); g.quaternion.setFromRotationMatrix(m1); g.scale.setScalar(12); U.uFase.value += dt * 1.9;
  } else if (g.visible && U.uForca.value > 0.004 && fase !== 'abertura' && fase !== 'fim') {
    // a hora virou com ela ainda a vista: continua o mesmo nado, desce e apaga aos poucos
    U.uForca.value = amortece(U.uForca.value, 0, 0.55, dt); U.uEspanto.value = amortece(U.uEspanto.value, 0, 0.5, dt);
    g.position.addScaledVector(nado, dt * 5.5); g.position.y = Math.max(-22, g.position.y - dt * 1.8); U.uFase.value += dt * 1.5;
  } else { g.visible = false; U.uForca.value = 0; }
}

/** antes de clarear: a hora azul na praia, o sol ainda debaixo do mar */
const AZUL: Ceu = { topo: 0x081526, meio: 0x1f3a58, hor: 0xb98270, sol: 0xff9d63, solForca: 0.3, ladoSol: 1, estrelas: 0.4, bruma: 0x3e4a60, densidade: 0.0042 };
/** 5h: acabou o querosene. No escuro a bateira vai a remo ate a areia, onde a rede de arrastao ja esta na agua */
function passoMao(dt: number) {
  if (!naPraia) { dizer(FIM.mao, tFase, 'mao'); if (tFase > 2.8) alvoNegro = 1; if (tFase > 4.6 && negro > 0.96) irParaPraia(); return; }
  tPraia += dt; dizer(FIM.praia, tPraia, 'praia');
  // a chegada: a bateira encalha na areia, do lado da fila de cima
  const kc = clamp(tPraia / 9, 0, 1); if (!encalhou) { posicionarCanoa(kc); if (kc >= 1) { encalhou = true; som.baque(0.8); tremor = 0.7; navigator.vibrate?.(30); } }
  const pode = tPraia > 7.5 && !apagou; if (pode) { tPuxa += dt; if (tPuxa > 9 && tPuxa < 9.1 && !apagou) ui.guia(movel ? FIM.guia : FIM.guiaTecla, 6); }
  // o cabo anda no passo de quem puxa: o puxao acelera, a fila sozinha vai devagar e, com o tempo, se anima.
  // A rede vem com o cabo, e a luz da cidade vem com a rede: ninguem acaba o arrastao com dez arrastadas.
  const g = pode ? lerPuxada(dt) : 0;
  puxao = Math.max(puxao * Math.exp(-dt * 1.6), Math.min(1, (g / Math.max(dt, 1e-3)) * 0.14));
  const sozinha = pode ? 0.24 + 0.75 * suave(tPuxa, 24, 46) : 0;
  vCabo = amortece(vCabo, apagou ? 0 : sozinha + 1.2 * puxao, 2.2, dt);
  if (pode) {
    const a0 = veio; veio = Math.min(1, veio + (vCabo * dt) / PERCURSO); const dv = veio - a0; cid = cidadeMao * (1 - veio);
    acumLuz += dv * 220; while (acumLuz > 1) { acumLuz--; roubo.voltar(1, praia.copo); }
    const p0 = puxadas; puxadas += dv * 34; if (Math.floor(puxadas) !== Math.floor(p0)) { som.puxa(clamp(veio, 0, 1)); if (Math.floor(puxadas) % 3 === 0) som.coro(0.8 + puxao * 0.4); if (puxao > 0.2) navigator.vibrate?.(8); }
  }
  if (veio > 0.86 && !ditas.has('copo')) { ditas.add('copo'); ui.falar({ em: 0, voz: 'vigia', texto: FIM.copo }); som.apupo(1); }
  L.uVivo.value = amortece(L.uVivo.value, 1.2 - cid * 0.4, 0.8, dt);
  luzCopo = amortece(luzCopo, apagou ? (subiu ? 0.15 : 1 + carga * 1.3) : 0.35 + veio * 0.5, subiu ? 0.8 : 2, dt);
  if (!apagou && (veio > 0.999 || tPuxa > 75)) {
    apagou = true; tApagou = 0; veio = 1; cid = 0; som.fundo(); som.sopro(0.4, 1800, 120, 3); som.chumbada(); ui.calar(); ui.guia(''); ui.falar({ em: 0, voz: 'noite', texto: FIM.apagou }); mar.anel(praia.copo.x, praia.copo.z, 1.6);
  }
  if (apagou) { tApagou += dt; passoCeu(dt); }
  tingir(AZUL, 1 - Math.exp(-dt * 0.2));
}
/** o copo chegou: segurar junta a luz, soltar manda ela pro ceu, onde vira a constelacao do Espinhaco. Sem ninguem, ela vai sozinha */
function passoCeu(dt: number) {
  if (!subiu) {
    if (tApagou > 4.5 && !ditas.has('soltar')) { ditas.add('soltar'); ui.guia(movel ? FIM.soltar : FIM.soltarTecla, 40); }
    const segura = entrada.nadando && tApagou > 2.5;
    if (segura) { carga = Math.min(1, carga + dt * 0.7); if (Math.random() < dt * 5) mar.anel(praia.copo.x + (Math.random() - 0.5) * 2, praia.copo.z + (Math.random() - 0.5) * 2, 0.6 + carga); }
    else if (carga > 0.2) soltarCeu();
    else carga = Math.max(0, carga - dt * 0.6);
    if (tApagou > 40 || (tApagou > 14 && entrada.ociosa > 6) || (auto && tApagou > 6)) soltarCeu();
    return;
  }
  tSubiu += dt; dizer(FIM.subiu, tSubiu, 'subiu'); solta = clamp((tSubiu - 1) / 6, 0, 1);
  if (tSubiu > 15) { fase = 'aurora'; tFase = 0; ui.calar(); ui.modo('aurora'); ladoSol.v = 1; som.tocar('track-13-calmaria', 6); }
}
function soltarCeu() {
  if (subiu) return; subiu = true; tSubiu = 0; carga = 0; ui.guia(''); posicionarCeu(); constel?.nascer(praia.copo, relogio);
  som.sopro(0.5, 260, 2600, 5); navigator.vibrate?.(25); mar.anel(praia.copo.x, praia.copo.z, 2.2);
}
/** a espinha deitada no ceu largo; em pe, subindo, no ceu do celular. Na foto ela desce para caber em cima do mar */
function posicionarCeu(foto = false) { const ret = cam.aspect < 1; if (foto) constel?.posicionar(praia.O, praia.n, praia.t, 0, ret ? 7.5 : 9.5, ret ? 6.4 : 6.2, ret ? 62 : 14); else constel?.posicionar(praia.O, praia.n, praia.t, ret ? 4 : 9, ret ? 17 : 11, ret ? 10.5 : 8.5, ret ? 64 : 16); }
/** o gesto de puxar: arrastar para baixo (a mao vem para o corpo), segurar o espaco no ritmo, ou deixar a gente puxar sozinha */
let espacoAntes = false;
function lerPuxada(dt: number) {
  let g = 0; const recente = relogio - ponteiro.t < 0.2;
  if (recente && (ponteiro.baixo || !ponteiro.toque)) { if (!Number.isNaN(pyA)) { const d = pyA - ponteiro.y; if (d > 0 && d < 0.6) g += d * 1.25; } pyA = ponteiro.y; } else pyA = NaN;
  // no teclado: cada vez que o espaco desce e uma bracada (como arrastar o mouse); segurado, puxa no ritmo do coro
  if (entrada.nadando && !ponteiro.baixo) { if (!espacoAntes) g += 0.2; const c = Math.sin(relogio * 3.6); if (c > 0) g += dt * 6.5 * c; }
  espacoAntes = entrada.nadando && !ponteiro.baixo;
  if (entrada.ociosa > 5 || auto) g += dt * (auto ? 0.9 : 0.34);
  return g;
}
/** ardentia na boca da rede: a cortica mexe a agua, mais quando se puxa */
const bA = new THREE.Vector3(), bB = new THREE.Vector3();
/** metros de cabo que a fila precisa trazer para a rede chegar (a rede vem mais depressa que o cabo, pela meia-lua) */
const PERCURSO = 27;
function mexerBoca() { if (praia.fundo < 0.5) return; const base = (relogio * 0.31) % 1; for (let i = 0; i < 5; i++) { const k = (base + i / 5) % 1; praia.boca_(k, relogio, bA); praia.boca_(Math.min(1, k + 0.05), relogio, bB); mar.mexer(bA.x, bA.z, bB.x, bB.z, 0.45, 0.3 + puxao * 1.4); } }
function irParaPraia() {
  naPraia = true; tPraia = tPuxa = 0; encalhou = false; veio = puxao = solta = saindo = 0; vCabo = 0.2; luzCopo = 0.35; puxadas = acumLuz = 0; pyA = NaN; tLava = -1;
  praia.montar(mar.reflexoTex, mar.matReflexo); L.uPraia.value = 1; cidade.orla.visible = false; boias.grupo.visible = barcos.grupo.visible = peixes.malha.visible = false; mar.canoaOn.value = 1;
  subiu = cidadeAcesa = false; tSubiu = carga = 0; fraseFim = ''; constel?.esconder(); cidade.anuncio(false);
  tarrafa.recolher(); fecharObra(); cidade.ligarTelao(true); tingir(AZUL, 1); ladoSol.v = 1; L.uDia.value = 0.08; mar.limpar(r); mar.decai.value = 0.22; lamp = 0; L.uLamp.value = 0;
  posicionarCanoa(0); enquadrar(1, true); alvoNegro = 0; som.onda(0.8);
}
function sairDaPraia() {
  if (!naPraia) return; naPraia = false; praia.desmontar(); constel?.esconder(); cidade.anuncio(false); cidade.ligarTelao(false); L.uPraia.value = 0; cidade.orla.visible = true; boias.grupo.visible = barcos.grupo.visible = peixes.malha.visible = true; ui.areia(false); registro = null; tLava = -1;
}
/** k 0..1 da chegada a remo, do largo ate a areia */
function posicionarCanoa(k: number) {
  const e = 1 - Math.pow(1 - k, 2.4), dx = lerp(42, -1.7, e), dz = 19 + (1 - e) * 5; praia.naAgua(dx, dz, 0, relogio, pC);
  const chao = alturaAreia(pC.x, pC.z) + 0.3; pC.y = Math.max(pC.y * suave(dx, 0, 6), chao);
  rumo = Math.atan2(-praia.n.x, praia.n.z) + (1 - e) * 0.25; rolo = encalhou || k >= 1 ? 0.06 : Math.sin(relogio * 0.8) * 0.03;
  canoa.grupo.position.copy(pC); canoa.grupo.rotation.set(k >= 1 ? -0.04 : Math.sin(relogio * 1.1) * 0.02, -rumo, rolo, 'YXZ');
  // remada: duas mexidas por vez, de um lado e do outro
  if (k < 0.92 && relogio - semente > 1.6) { semente = relogio; const l = Math.round(relogio / 1.6) % 2 ? 1 : -1; t3.copy(praia.t).multiplyScalar(l * 1.15).add(pC); mar.mexer(t3.x, t3.z, t3.x + praia.n.x * 1.3, t3.z + praia.n.z * 1.3, 0.8, 1.6); som.sopro(0.05, 400, 1300, 0.7); }
}
/**
 * a camera da praia. Chegada: alto, atras da bateira: o barco, a boca de cortica, as duas filas e a cidade acesa. Puxada: em pe na areia, por fora da fila de
 * cima, na altura de quem assiste; a fila passa na frente, a outra do outro lado, a boca de cortica no mar entre as
 * duas. Copo: perto da beira. Aurora: recua e sobe, o sol sai do mar. Areia: de cima, o nome e a onda
 */
const vNome = new THREE.Vector3();
/** em pe, os controles do registro ocupam de um terco a metade de baixo da tela (depende do aparelho): o nome cai logo acima deles */
let ctlTopo = 0.72, ctlT = -1;
function ndcAcimaDosControles() {
  if (relogio - ctlT > 0.5) { ctlT = relogio; const el = document.querySelector('#areia .baixo.e2'); const r = el?.getBoundingClientRect(); if (r && r.height > 0) ctlTopo = r.top / innerHeight; }
  return clamp(1 - 2 * (ctlTopo - 0.1), -0.45, 0.1);
}
function enquadrar(dt: number, ja = false) {
  const retrato = cam.aspect < 1, b = praia.boca;
  if (fase === 'mao' && tPraia < 9.3 && !encalhou) { alvoP.copy(pC).addScaledVector(praia.n, retrato ? 10 : 8).addScaledVector(praia.t, 2).setY(pC.y + (retrato ? 8 : 6.5)); praia.noChao(-6, 4, 0, alvoA); ja = true; }
  else if (fase === 'mao' && veio < 0.78) { praia.noChao(retrato ? -17 : -14, b + (retrato ? 9 : 7.5), retrato ? 3.6 : 2.7, alvoP); praia.noChao(retrato ? 2 : 4, b * 0.15, 0.2, alvoA); }
  else if (fase === 'mao' && subiu && constel) { // a luz sobe: a camera vai do copo para o ceu
    praia.noChao(retrato ? -11 : -12, retrato ? -4 : -5, 1.5, alvoP); const k = suave(tSubiu, 0.6, 6.5);
    t1.copy(praia.copo).sub(alvoP).normalize(); t3.copy(constel.centro).sub(alvoP).normalize(); t1.lerp(t3, k).normalize(); alvoA.copy(alvoP).addScaledVector(t1, 30); }
  else if (fase === 'mao') { praia.noChao(-7, 6.5, 3.4, alvoP); alvoA.copy(praia.copo).addScaledVector(praia.n, 1.2); alvoA.y += 0.1; }
  else if (fase === 'aurora' && tFase < 10) { praia.noChao(-10 - tFase * 0.15, 1.5, 1.4 + tFase * 0.04, alvoP); praia.noChao(30, 3, 2.6, alvoA); }
  else if (fase === 'aurora') { praia.noChao(-4, 4, 1.9, alvoP); alvoA.copy(cidade.telaoPos); alvoA.y *= 0.62; }
  else { // o registro: atras do nome, olhando o mar ou a cidade
    const A = praia.u.uNomeA.value, w = dirOlhar(t1);
    if (tMos >= 0 && mosaico) { // depois da onda: a camera sobe ate caberem todos os nomes, o seu no meio
      const k = suave(tMos, 0.2, 7), alto = lerp(6, Math.min(140, Math.max(24, mosaico.lado * (retrato ? 0.75 : 0.5))), k), recuo = lerp(8, alto * 0.1, k);
      praia.noChao(A.x - w.x * recuo, A.y - w.z * recuo, alto, alvoP); praia.noChao(A.x, A.y, 0, alvoA); }
    else if (etapa === 1 && tLava < 0) { praia.noChao(A.x - w.x * (retrato ? 4.5 : 6.2), A.y - w.z * (retrato ? 4.5 : 6.2), retrato ? 13 : 9.6, alvoP); praia.noChao(A.x + w.x * 0.9, A.y + w.z * 0.9, 0, alvoA); }
    else { // a foto: baixo, o nome em primeiro plano; o mar com a constelacao, ou a cidade com o anuncio
      // o angulo da camera sai de onde o nome tem de cair na tela (acima dos controles), nao de um numero fixo: vale em qualquer proporcao
      const mar = olharReg === 'mar', atras = mar ? (retrato ? 7.5 : 8.5) : 8, alt = mar ? 1.7 : 1.6, fovF = mar ? (retrato ? 58 : 46) : retrato ? 80 : 60, yNome = retrato ? ndcAcimaDosControles() : -0.4;
      praia.noChao(A.x - w.x * atras, A.y - w.z * atras, alt, alvoP); praia.noChao(A.x, A.y, 0, vNome);
      const e = Math.atan2(vNome.y - alvoP.y, Math.hypot(vNome.x - alvoP.x, vNome.z - alvoP.z)), pitch = e - Math.atan(yNome * Math.tan(THREE.MathUtils.degToRad(fovF / 2)));
      praia.noChao(A.x + w.x * 60, A.y + w.z * 60, 0, alvoA); alvoA.y = alvoP.y + (60 + atras) * Math.tan(pitch); }
  }
  if (ja) { camP.copy(alvoP); camA.copy(alvoA); return; }
  if (esperaOnda >= 0) { esperaOnda += dt; if (assentada() || esperaOnda > 1.2) lavarJa(); }
  const k = esperaOnda >= 0 ? 5 : tMos >= 0 ? 1.5 : fase === 'mao' && tPraia < 12.5 ? 0.9 : fase === 'areia' || fase === 'fim' ? 0.8 : 0.55;
  camP.x = amortece(camP.x, alvoP.x, k, dt); camP.y = amortece(camP.y, alvoP.y, k, dt); camP.z = amortece(camP.z, alvoP.z, k, dt);
  camA.x = amortece(camA.x, alvoA.x, k * 1.3, dt); camA.y = amortece(camA.y, alvoA.y, k * 1.3, dt); camA.z = amortece(camA.z, alvoA.z, k * 1.3, dt);
  if (!calmo && fase !== 'areia' && fase !== 'fim') { camP.y += Math.sin(relogio * 0.83) * 0.004; camP.x += Math.sin(relogio * 0.61) * 0.003; }
}
/** para onde o registro olha, no sistema da praia: (dx, 0, dz) unitario. O mar e +dx; a cidade e o telao */
function dirOlhar(out: THREE.Vector3) {
  if (olharReg === 'mar') return out.set(1, 0, 0);
  const l = praia.local(cidade.telaoPos, new THREE.Vector2()), A = praia.u.uNomeA.value; return out.set(l.x - A.x, 0, l.y - A.y).normalize();
}
/** o nome fica sempre de frente para quem olha */
const angNome = () => { const w = dirOlhar(new THREE.Vector3()); return Math.atan2(w.z, w.x); };
/** um ceu entre a manha e a hora azul */
function misturar(a: Ceu, b: Ceu, k: number): Ceu {
  const c = (x: number, y: number) => new THREE.Color(x).lerp(new THREE.Color(y), k).getHex();
  return { topo: c(a.topo, b.topo), meio: c(a.meio, b.meio), hor: c(a.hor, b.hor), sol: c(a.sol, b.sol), bruma: c(a.bruma, b.bruma), solForca: lerp(a.solForca, b.solForca, k), estrelas: lerp(a.estrelas, b.estrelas, k), densidade: lerp(a.densidade, b.densidade, k), ladoSol: a.ladoSol };
}
/** clareia: o sol sai do mar, a companha some na beira, e a cidade acende o anuncio */
function passoAurora(dt: number) {
  if (!fraseFim) fraseFim = cid > 0.3 ? FIM.sobra : FIM.arde; dizer([...FIM.aurora, { em: 12, voz: 'noite', texto: fraseFim }], tFase, 'aur'); tingir(MANHA, 1 - Math.exp(-dt * 0.3)); L.uDia.value = suave(tFase, 0.5, 13); L.uVivo.value = amortece(L.uVivo.value, 0.4, 0.3, dt);
  if (naPraia) { saindo = clamp((tFase - 2.5) / 9, 0, 1); solta = Math.min(1, solta + dt * 0.15); luzCopo = amortece(luzCopo, 0, 0.5, dt); vCabo = 0; puxao = 0; if (tFase > 8.5 && !cidadeAcesa) { cidadeAcesa = true; cidade.anuncio(true); } if (tFase > 21) irParaAreia(); }
  else if (tFase > 19 && !fechado) irParaAreia();
  if (!subiu && naPraia && constel) { subiu = true; tSubiu = 99; posicionarCeu(); constel.pronta(relogio); }
}
/** a areia molhada de manha: quem quiser escreve o nome, depois a onda vem */
function enquadrarFoto() { if (fase !== 'areia' || etapa === 2) return; etapa = 2; tEtapa = 0; posicionarCeu(true); ui.enquadrar(); }
function irParaAreia() {
  etapa = 1; tEtapa = 0; fase = 'areia'; tFase = 0; tEscrita = 0; tLava = -1; esperaOnda = -1; tMos = -1; mosaico = null; nomesVem = false; praia.u.uMosK.value = 0; entrada.soltar(); entrada.ativo = false; ui.calar(); ui.guia(''); praia.limparNome(); praia.recolher(true); praia.areaDoNome(-8.6, 0, retratoNome(), angNome()); if (!cidadeAcesa) { cidadeAcesa = true; cidade.anuncio(true); } if (naPraia) ui.areia(true); else lavar();
}
const retratoNome = () => (cam.aspect < 1 ? 6 : 8.5);
function passoAreia(dt: number) {
  tingir(misturar(MANHA, AZUL, noiteReg), 1 - Math.exp(-dt * (tFase < 3 ? 0.6 : 2.5))); L.uDia.value = amortece(L.uDia.value, lerp(0.95, 0.05, noiteReg), 2.5, dt); saindo = 1 - noiteReg; L.uVivo.value = amortece(L.uVivo.value, 0.4 + noiteReg * 0.8, 2, dt);
  if (tLava < 0) {
    if (etapa === 1) { if (praia.escrito > 0.25) { tEscrita += dt; if (ponteiro.baixo) tEscrita = 0; if (tEscrita > 9) enquadrarFoto(); } else if (tFase > (auto ? 4 : 40)) enquadrarFoto(); }
    else { tEtapa += dt; if (tEtapa > (auto ? 5 : 45)) lavar(); }
    return;
  }
  tLava += dt; praia.u.uSurto.value = suave(tLava, 0.4, 2.4) * (1 - suave(tLava, 3.2, 6.6)); praia.u.uLava.value = suave(tLava, 1.5, 3.4);
  if (tLava > 2 && tLava - dt <= 2) som.onda(0.7);
  if (tMos < 0 && mosaico && tLava > 5.4) { tMos = 0; const m = mosaico; ui.falar({ em: 0, voz: 'noite', texto: m.semBanco ? MOSAICO.aparelho : m.total > 1 ? MOSAICO.varios : MOSAICO.primeiro, n: m.total }); }
  if (tMos >= 0) { tMos += dt; praia.u.uMosK.value = suave(tMos, 0.6, 3.2); L.uDia.value = amortece(L.uDia.value, 0.05, 1.2, dt); if (tMos > (auto ? 6 : 9.5) && fase === 'areia') terminar(); return; }
  // sem mosaico (sem nome, ou a rede nao respondeu a tempo): o cartao vem como antes, esperando a rede no maximo ate 9 s
  if (fase === 'areia' && tLava > (nomesVem && !mosaico ? 9 : 7.4)) terminar();
}
/** a onda vem: a foto e tirada agora, o video grava a onda levando o nome */
/** a foto so sai com a camera assentada: se a pessoa chama a onda no meio do movimento, a camera se apressa e a onda espera (ate 1,2 s) */
let esperaOnda = -1;
/** o mosaico de nomes: chega da rede durante a onda; tMos conta o tempo da camera subindo sobre todos os nomes */
let mosaico: Mosaico | null = null, nomesVem = false, tMos = -1;
const assentada = () => camP.distanceTo(alvoP) < 0.12 && camA.distanceTo(alvoA) < 0.6;
function lavar() {
  if (tLava >= 0 || esperaOnda >= 0) return;
  if (fase === 'areia' && etapa === 2 && !assentada()) { esperaOnda = 0; ui.areia(false); return; }
  lavarJa();
}
function lavarJa() {
  esperaOnda = -1; if (tLava >= 0) return; tLava = 0; ui.areia(false); som.onda(1.3); const sg = Math.round(tJogo);
  registro = new Registro({ numero: String(1 + (Math.floor(Date.now() / 1000) % 99999)).padStart(5, '0'), fim: new Date(), segundos: sg, boias: boias.total, boiasTotal: FAIXAS.length, assinatura: t(fraseFim || (cid > 0.3 ? FIM.sobra : FIM.arde)), pescadas: pesc.size, obras: OBRAS_NO_MAR,
    traco: [...traco], comprimento: COMPRIMENTO, horas: HORAS.map((h, i) => ({ s: marcos[i], hora: h.hora, obra: !!h.obraId, veio: !!h.obraId && pesc.has(h.obraId) })), nome: praia.escrito > 0.25 });
  fotoPendente = true; gravarDepois = 1;
  // o nome vai para a praia de todos e volta com os outros, enquanto a onda passa
  mosaico = null; tMos = -1; nomesVem = praia.escrito > 0.25; const ass = nomesVem ? praia.assinatura() : null; if (!ass) nomesVem = false;
  if (nomesVem) { const A = praia.u.uNomeA.value.clone(); trocarNomes(ass, ui.todos).then((r) => { if (fase !== 'areia' || tLava < 0) return; mosaico = desenharMosaico(r.lista, A.z, LETRA, r.total, r.semBanco, (praia.u.uMos.value as THREE.CanvasTexture | null) ?? null); praia.u.uMos.value = mosaico.tex; praia.u.uMosA.value.set(A.x, A.y, mosaico.lado, A.w); }).catch(() => { nomesVem = false; }); }
}
async function terminar() {
  fase = 'fim'; fechado = true; entrada.ativo = false; salvar(0); const reg = registro; if (!reg) return; await reg.parar(); if (registro !== reg) return; ui.fim(reg);
}
/** escrever com o dedo: do ponto da tela ate a areia */
function pontoNaAreia(nx: number, ny: number, out: THREE.Vector3) {
  raio.set(nx, ny, 0.5).unproject(cam).sub(cam.position).normalize(); if (raio.y > -0.05) return false; let h = 0.3;
  for (let k = 0; k < 4; k++) { const d = (cam.position.y - h) / -raio.y; out.copy(cam.position).addScaledVector(raio, d); h = alturaAreia(out.x, out.z); } return true;
}
const pularMosaico = () => { if (fase === 'areia' && tMos > 1.5) terminar(); };
addEventListener('pointerdown', pularMosaico); addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') pularMosaico(); });
const escreveAqui = (e: PointerEvent, novo: boolean) => { if (fase !== 'areia' || tLava >= 0 || pausado) return; if (pontoNaAreia((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, naAreia)) { praia.riscar(naAreia, novo); tEscrita = 0; } };
tela.addEventListener('pointerdown', (e) => escreveAqui(e, true)); tela.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') escreveAqui(e, false); }); addEventListener('pointerup', () => praia.soltarDedo());
ui.aoPronto = () => enquadrarFoto(); ui.aoOnda = () => lavar();
ui.aoOlhar = (o) => { olharReg = o; praia.girarNome(angNome()); };
ui.aoLuz = (k) => { noiteReg = clamp(k, 0, 1); }; ui.aoDigitar = (txt) => { praia.digitar(txt, LETRA); tEscrita = 0; };
let fotoPendente = false, gravarDepois = 0;

// ---------- desenhar ----------
function projetar() {
  const grudada = fase === 'mira' || fase === 'lance' || fase === 'pega' || fase === 'remanso';
  if (grudada) { // projetor colado ao olho, recortado no retangulo da obra
    const c = proj.cam, M = 1 / 0.96; c.position.copy(cam.position); c.quaternion.copy(cam.quaternion); c.fov = cam.fov; c.aspect = cam.aspect; c.near = 2; c.far = 200; const W = 2000 * cam.aspect, Hh = 2000, x0 = ((ret.x - ret.z * M) * 0.5 + 0.5) * W, x1 = ((ret.x + ret.z * M) * 0.5 + 0.5) * W, y0 = (0.5 - (ret.y + ret.w * M) * 0.5) * Hh, y1 = (0.5 - (ret.y - ret.w * M) * 0.5) * Hh; c.setViewOffset(W, Hh, x0, y0, x1 - x0, y1 - y0);
    L.uVPI.value.copy(proj.matriz()); L.uImgP.value.copy(cam.position); L.uRet.value.set(0, 0, 0.96, 0.96);
  }
  // a imagem fica presa de onde foi lancada; o que se mexe na frente dela continua fazendo sombra
  if (fase !== 'mira' && L.uImg.value > 0.002) proj.desenhar(r, cena);
  if (L.uLamp.value > 0.01) { const c = facho.cam; c.position.copy(L.uLampP.value); c.up.copy(CIMA); c.lookAt(t1.copy(L.uLampP.value).add(L.uLampD.value)); L.uVPF.value.copy(facho.matriz()); facho.desenhar(r, cena); }
}
/** chaves de teste: desligar cada etapa para medir quanto ela custa */
const dbg = { refl: true, proj: true, congela: false };
let abrirPassagem = 0; let dprVolta = 0;
const quadroAnim = criarLaco((dt) => {
  if (pausado) return; qual.tique(dt); passo(dt);
  // a foto do registro sai na resolucao cheia, mesmo que a qualidade adaptativa tenha baixado na puxada; volta no quadro seguinte, antes de desenhar (mudar o tamanho depois de desenhar mostra preto)
  if (dprVolta > 0) { qual.dpr = dprVolta; dprVolta = 0; medir(); }
  if (fotoPendente && qual.dpr < teto - 0.01) { dprVolta = qual.dpr; qual.dpr = teto; medir(); }
  if (dbg.proj) projetar(); if (dbg.refl) mar.refletir(r, cena, cam); imagem.desenhar(cena, cam);
  // a noite da passagem so se abre depois de quadros de verdade na tela (o primeiro desenho compila e demora)
  if (abrirPassagem > 0 && --abrirPassagem === 0) passagem()?.abrir();
  // o registro: a foto da areia neste quadro, e o video da onda nos seguintes
  if (fotoPendente) { fotoPendente = false; registro?.fotografar(tela); }
  else if (gravarDepois && registro) { gravarDepois = 0; registro.gravar(som.saida(), movel); }
  if (registro?.gravando) registro.quadro(tela);
}, () => { r.setAnimationLoop(null); avisoFatal(t('A bateira parou.'), t('Algo quebrou no meio da noite. Sua hora está salva.'), SAIDAS); });

/** a chama que veio da praia (public/passagem.js) */
const passagem = () => (window as unknown as { __passagem?: { abrir: () => void; carga: (f: number) => void } }).__passagem;
async function iniciar() {
  try {
    const [d] = await Promise.all([carregarEspinhaco(arq('espinhaco.bin'), (f) => { ui.carregando(f * 0.9); passagem()?.carga(f); }), Promise.race([document.fonts ? Promise.all([document.fonts.load(`600 60px ${LETRA}`), document.fonts.load(`italic 500 60px ${LETRA}`), document.fonts.ready]) : Promise.resolve(), new Promise((ok) => setTimeout(ok, 2500))])]);
    corpo = new Corpo(d); cena.add(corpo.pontos); constel = new Constelacao(d, movel ? 140 : 175); cena.add(constel.grupo);
    tingir(HORAS[0].ceu, 1); em(s, q); rumo = Math.atan2(q.t.x, -q.t.z); casco.colocar(q.p.x, q.p.z, rumo); ui.carregando(1); passo(0.016); const tit = cam.aspect < 1 ? 0.52 : 0.585; escrever('Bateira', tit, cam.aspect < 1 ? 0.2 : 0.27, 0.5, cam.aspect < 1 ? 0.86 : 0.62, '600', 0.045); gravarTitulo(); document.getElementById('abertura')?.style.setProperty('--tit', String(tit));
    const vis: [THREE.Object3D, boolean][] = []; cena.traverse((o) => { vis.push([o, o.visible]); o.visible = true; }); r.compile(cena, cam); vis.forEach(([o, b]) => (o.visible = b));
    // quem chega da praia pela passagem ja vem do escuro da chama: a cena comeca acesa e a noite se abre sobre ela
    if (document.documentElement.classList.contains('chega-mar')) { negro = 0.2; mar.titulo.uTit.value = 0.35; abrirPassagem = 18; }
    r.setAnimationLoop(quadroAnim); alvoNegro = 0; ui.pronto(lerInteiro(CHAVE, 0, ULT), horaDaObra(url.get('obra'))); if (url.has('hora')) ui.aoSaltar(inteiro(url.get('hora'), 0, ULT));
  } catch (e) { console.error(e); passagem()?.abrir(); ui.erro('A noite não carregou. Confira a conexão e recarregue, ou veja as obras pelo índice.'); }
}
void iniciar();
if (import.meta.env.DEV || url.has('teste')) Object.assign(window, { __bateira: { faltam: () => [...FALTAM], mosaico: () => ({ tMos, nomesVem, m: mosaico && { lado: mosaico.lado, total: mosaico.total, nomes: mosaico.nomes, semBanco: mosaico.semBanco }, ass: praia.assinatura() }), get estado() { return { fase, hora, s, v, kR, hCam, kOlha, folga: marcos[hora] - s, lamp, luz, cid, fps: qual.fps, dpr: qual.dpr, trocas: qual.trocas, tFase, apagou, boias: boias.total, img: L.uImg.value, limpo: L.uLimpo.value, metros: tracos.metros, acerto, forma, pescadas: pesc.size, naPraia, veio, tPuxa, cidadeMao, tPraia, escrito: praia.escrito, lava: tLava, subiu, tSubiu, olhar: olharReg, noite: noiteReg, estrelas: constel?.n ?? 0, video: !!registro?.video, horas: HORAS.length, obras: OBRAS_NO_MAR, chamadas: r.info.render.calls, ret: ret.toArray() }; }, irPara, dbg, r: () => r, praia, lavar: () => lavar(), forcarDpr: (d: number) => { qual.dpr = d; medir(); }, fotoLargura: () => [registro?.foto?.width ?? 0, tela.width, innerWidth], ondeNome: () => { const A = praia.u.uNomeA.value, v = praia.noChao(A.x, A.y, 0, new THREE.Vector3()).project(cam); return [+(v.x * 0.5 + 0.5).toFixed(3), +(0.5 - v.y * 0.5).toFixed(3)]; }, fimDireto: () => { if (!naPraia) { fase = 'mao'; irParaPraia(); } encalhou = true; veio = 1; apagou = true; tApagou = 20; soltarCeu(); constel?.pronta(relogio); cidadeAcesa = true; cidade.anuncio(true); L.uDia.value = 0.9; tingir(MANHA, 1); irParaAreia(); }, escrever: (txt: string) => ui.aoDigitar(txt), pular: () => { if (fase === 'mira') { fecharObra(); proxima(); } }, por: (x: number) => { s = x; em(s, q); casco.colocar(q.p.x, q.p.z, Math.atan2(q.t.x, -q.t.z)); }, marcos, casco, ajustes: AJUSTES, obstaculos: OBSTACULOS, em, bases, naHora, cam, L, cena, pecas: { ceu, mar, cidade, canoa, peixes, boias, tracos, roubo, imagem, barcos, formas, corpo: () => corpo }, set cid(x: number) { luz = -85 * Math.log(Math.max(0.001, 1 - (x - 0.04) / 0.82)); cid = x; } } });
