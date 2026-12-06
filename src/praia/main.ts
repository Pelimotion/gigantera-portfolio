/**
 * A PRAIA: porta de entrada. Os dois <a> do HTML ja funcionam sozinhos; aqui a cena os encena.
 * Na areia, o rancho de pesca (barraco de tabua) que e a galeria; no mar, a bateira e a rede com as mesmas obras.
 * Cursor ou dedo move a mare. Tocar na casa (ou na areia) leva a galeria; tocar no barco (ou no mar) leva a Bateira;
 * tocar numa obra leva direto a ela, do lado em que ela esta.
 * A frase que explica cada lado so aparece para quem chega perto (cursor na casa, no barco ou no nome; foco do teclado).
 */
import { ACERVO, miniatura } from '../data/acervo';
import { Qualidade, guardarContexto, laco, lerInteiro } from '../nucleo/robustez';
import { Cena, type Alvos } from './cena';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const tela = $<HTMLCanvasElement>('#mare'), areia = $<HTMLAnchorElement>('#areia'), mar = $<HTMLAnchorElement>('#mar'), legenda = $('#legenda'), dica = $('#dica'), raiz = document.documentElement;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, dedo = matchMedia('(pointer:coarse)').matches;
/** a praia em ingles (/en/) usa esta mesma cena */
const EN = raiz.lang === 'en', tr = (pt: string, en: string) => (EN ? en : pt), BAT = EN ? '/bateira/?lang=en' : '/bateira/';
const comLang = (u: string) => (EN ? `${u}&lang=en` : u);
const prende = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// quem ja saiu para pescar pode voltar a hora em que estava
const hora = lerInteiro('gigantera-bateira', 0, 11), HORAS = ['18h', '19h', '20h', '21h', '22h', '23h', '0h', '1h', '2h', '3h', '4h', '5h'];
/** quem chega pelo teclado ve as teclas */
const teclas = () => { dica.style.opacity = '1'; dica.innerHTML = tr('<kbd class="k-tecla">←</kbd><kbd class="k-tecla">→</kbd> escolhe, <kbd class="k-tecla">Enter</kbd> entra', '<kbd class="k-tecla">←</kbd><kbd class="k-tecla">→</kbd> to choose, <kbd class="k-tecla">Enter</kbd> to go in'); };
if (hora > 0) { const a = document.createElement('a'); a.href = comLang(`/bateira/?hora=${hora}`); a.textContent = `${tr('Voltar à noite de onde parou', 'Back to the night where you left it')}, ${HORAS[hora] || ''}`.replace(/, $/, ''); dica.replaceChildren(a); a.addEventListener('click', (e) => sair(e, a.href, 'mar')); }

// quatro obras na parede da casa; as que vao ao mar nadam na rede
const vaiAoMar = (id: string) => { const o = ACERVO.obras.find((x) => x.id === id); return !!o && o.mar?.lugar !== 'fora'; };
const visuais = ACERVO.obras.filter((o) => o.medium !== 'interactive' && o.medium !== 'sound');
const naCasa = visuais.slice(0, 4), naRede = visuais.slice(4).filter((o) => vaiAoMar(o.id)).slice(0, 6), obras = [...naCasa, ...naRede];

let mare = 0.5, alvo = 0.5, foco = -1, rede = 0, saindo = '', t0 = 0, fuga = 0, dentro = false; const ponto: [number, number] = [0.5, 0.5], chama: [number, number, number] = [0, 0, 0], rastro = new Float32Array(80), dicaLuz: [number, number] = [0, 0]; let nR = 0, uX = 0, uY = 0, cor: [number, number, number] = [0, 0, 0], fio: [number, number, number] = [0.95, 0.93, 0.87];
let cena: Cena | null = null, sobre: '' | 'casa' | 'barco' = '', olhoX = 0, olhoY = 0, mirX = 0, mirY = 0;

// ---------- som do lance: so depois do gesto, curto ----------
function soar() {
  try {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext, c = new C(), m = c.createGain(); m.gain.value = 0.32; m.connect(c.destination); const a = c.currentTime;
    const b = c.createBuffer(1, c.sampleRate * 1.2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(380, a); f.frequency.exponentialRampToValueAtTime(2300, a + 0.4); f.frequency.exponentialRampToValueAtTime(300, a + 1.1); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.7, a + 0.28); g.gain.exponentialRampToValueAtTime(0.001, a + 1.1); s.connect(f).connect(g).connect(m); s.start(a);
    for (let i = 0; i < 16; i++) { const q = a + 0.46 + Math.random() * 0.16, o = c.createOscillator(), k = c.createGain(); o.frequency.setValueAtTime(900 + Math.random() * 1500, q); o.frequency.exponentialRampToValueAtTime(260, q + 0.06); k.gain.setValueAtTime(0.09, q); k.gain.exponentialRampToValueAtTime(0.001, q + 0.07); o.connect(k).connect(m); o.start(q); o.stop(q + 0.08); }
    setTimeout(() => c.close().catch(() => {}), 1600);
  } catch { /* sem audio, a rede fecha em silencio */ }
}

// ---------- escolher ----------
/**
 * A passagem (public/passagem.js): para a areia, a camera anda ate o rancho e as tabuas se fecham com luz nas frestas;
 * para o mar, a noite cai e fica so a lamparina do barco. A pagina de destino continua a mesma cena.
 * pt: ponto de partida na tela (0..1, de cima); sem ele, a casa ou o barco.
 */
function sair(e: Event | null, href: string, lado: 'areia' | 'mar', pt?: [number, number]) {
  const m = e as MouseEvent | null; if (m && (m.metaKey || m.ctrlKey || m.shiftKey || m.altKey || m.button > 0)) return;
  if (!cena || calmo) return void (e ? 0 : location.assign(href));
  e?.preventDefault(); if (saindo) return; saindo = href; t0 = performance.now(); fuga = 1; mostrar(-1); acender(''); alvo = lado === 'mar' ? 0.85 : 0.15;
  const A = alvos(), [x, y] = pt || (lado === 'mar' ? A.barco : A.casa);
  raiz.classList.add('lanca'); if (lado === 'mar') soar();
  const P = (window as unknown as { __passagem?: { sair: (l: string, x: number, y: number, h: string, t: HTMLElement) => boolean } }).__passagem;
  if (!P?.sair(lado, prende(x), prende(y), href, tela)) location.assign(href);
}
areia.addEventListener('click', (e) => sair(e, areia.href, 'areia')); mar.addEventListener('click', (e) => sair(e, mar.href, 'mar'));

// ---------- mare e destaque ----------
function inclinar(a: number) { alvo = a; lado(a > 0.5 ? 'mar' : 'areia'); }
function lado(l: string) { if (raiz.dataset.lado !== l) raiz.dataset.lado = l; }
/** cursor sobre a casa ou o barco: o nome daquele lado mostra a frase que explica */
function acender(o: '' | 'casa' | 'barco') { if (o === sobre) return; sobre = o; areia.classList.toggle('ve', o === 'casa'); mar.classList.toggle('ve', o === 'barco'); }
/** 0 no fundo da areia, 1 no mar alto */
const eixo = (x: number, y: number) => (innerHeight > innerWidth ? 1 - y / innerHeight : x / innerWidth);
for (const [a, v] of [[areia, 0.2], [mar, 0.82]] as [HTMLElement, number][]) { a.addEventListener('focus', () => inclinar(v)); a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') inclinar(v); }); }
function mostrar(i: number, x = 0, y = 0) {
  if (i !== foco) { foco = i; if (i < 0) legenda.classList.remove('ve'); else { const o = obras[i], s = document.createElement('small'); s.textContent = i >= naCasa.length ? tr('ver do mar, na Bateira', 'see from the sea, in Bateira') : tr('ver na galeria', 'see in the gallery'); legenda.replaceChildren(o.title, s); legenda.classList.add('ve'); } }
  if (i >= 0) { const w = legenda.offsetWidth, h = legenda.offsetHeight; legenda.style.setProperty('--x', `${prende(x + 18, 8, innerWidth - w - 8)}px`); legenda.style.setProperty('--y', `${prende(y + 18 + h > innerHeight ? y - h - 18 : y + 18, 8, innerHeight - h - 8)}px`); }
}
const alvoDaObra = (i: number): [string, 'areia' | 'mar'] => { const id = encodeURIComponent(obras[i].id); return i >= naCasa.length ? [comLang(`/bateira/?obra=${id}`), 'mar'] : [`/galeria/?obra=${id}`, 'areia']; };
const sob = (x: number, y: number) => (cena ? cena.sob(x / innerWidth, y / innerHeight) : -1);
const objeto = (x: number, y: number) => (cena ? cena.objeto(x / innerWidth, y / innerHeight) : '');
function rastrear(x: number, y: number, forca: number) { if (!cena) return; const [a, b] = cena.praP(x / innerWidth, y / innerHeight); chama[0] = a; chama[1] = b; chama[2] = 1; if (Math.hypot(a - uX, b - uY) < 0.014) return; uX = a; uY = b; rastro.set([a, b, 1, forca], (nR++ % 20) * 4); }

addEventListener('pointermove', (e) => {
  if (saindo || e.pointerType !== 'mouse') return; dentro = true; rastrear(e.clientX, e.clientY, 0.8); mirX = (e.clientX / innerWidth) * 2 - 1; mirY = (e.clientY / innerHeight) * 2 - 1;
  if (e.target === tela) {
    const i = sob(e.clientX, e.clientY), ob = i >= 0 ? '' : objeto(e.clientX, e.clientY); acender(ob); mostrar(i, e.clientX, e.clientY); tela.classList.toggle('mao', i >= 0 || !!ob);
    if (ob) inclinar(ob === 'casa' ? 0.2 : 0.82); else { const k = eixo(e.clientX, e.clientY); inclinar(prende(0.5 + (k - 0.5) * 1.25, 0.14, 0.86)); }
  } else { if (foco >= 0) mostrar(-1); acender(''); }
}, { passive: true });
document.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'mouse') return; dentro = false; mirX = mirY = 0; chama[2] = 0; if (!saindo) { alvo = 0.5; mostrar(-1); acender(''); } });
/** dedo: arrastar move a agua; um toque escolhe, como o clique do mouse */
let d0: { x: number; y: number; m: number; mov: boolean } | null = null;
tela.addEventListener('pointerdown', (e) => { if (saindo || !e.isPrimary || e.button > 0) return; d0 = { x: e.clientX, y: e.clientY, m: alvo, mov: false }; if (e.pointerType !== 'mouse') { rastrear(e.clientX, e.clientY, 1); try { tela.setPointerCapture(e.pointerId); } catch { /* nada */ } } });
tela.addEventListener('pointermove', (e) => { if (!d0 || e.pointerType === 'mouse' || saindo) return; rastrear(e.clientX, e.clientY, 1); if (Math.hypot(e.clientX - d0.x, e.clientY - d0.y) > 10) { d0.mov = true; mostrar(-1); const em = innerHeight > innerWidth, v = em ? (e.clientY - d0.y) / innerHeight : -(e.clientX - d0.x) / innerWidth; inclinar(prende(d0.m + v * 1.7, 0.08, 0.92)); } });
const soltar = (e: PointerEvent) => {
  const d = d0; d0 = null; if (!d || saindo) return; chama[2] = e.pointerType === 'mouse' ? 1 : 0; if (d.mov && e.pointerType !== 'mouse') return; if (e.type === 'pointercancel') return;
  const i = sob(e.clientX, e.clientY), ob = i >= 0 ? '' : objeto(e.clientX, e.clientY);
  let l: 'areia' | 'mar' = 'areia'; if (ob) l = ob === 'casa' ? 'areia' : 'mar'; else if (cena) { const [a, b] = cena.praP(e.clientX / innerWidth, e.clientY / innerHeight); l = a > cena.costa(b, tempo, mare) ? 'mar' : 'areia'; }
  const ev = { clientX: e.clientX, clientY: e.clientY, detail: 1, button: 0, metaKey: e.metaKey, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, preventDefault() {} } as unknown as Event;
  const [href, q] = i >= 0 ? alvoDaObra(i) : ([l === 'mar' ? BAT : '/galeria/', l] as [string, 'areia' | 'mar']);
  if (e.metaKey || e.ctrlKey) { open(href, '_blank', 'noopener'); return; }
  if (e.pointerType !== 'mouse') inclinar(q === 'mar' ? 0.85 : 0.15);
  if (calmo) location.assign(href); else sair(ev, href, q, i >= 0 ? [e.clientX / innerWidth, e.clientY / innerHeight] : undefined);
};
tela.addEventListener('pointerup', soltar); tela.addEventListener('pointercancel', soltar);
addEventListener('keydown', (e) => { if (saindo || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; if (k === 'ArrowLeft' || k === 'ArrowDown') { areia.focus(); e.preventDefault(); teclas(); } else if (k === 'ArrowRight' || k === 'ArrowUp') { mar.focus(); e.preventDefault(); teclas(); } else if (k === 'Tab' && hora === 0) teclas(); });
// voltou pelo historico: a rede tem que estar recolhida
addEventListener('pageshow', () => { saindo = ''; rede = 0; fuga = 0; raiz.classList.remove('lanca'); alvo = 0.5; });

// ---------- quadro ----------
let tempo = 3.1, quadros = 0;
function quadro(dt: number) {
  if (!cena) return; tempo += calmo ? 0 : dt; const k = 1 - Math.exp(-dt * (saindo ? 3.4 : 2.1)); if (!dentro && !d0 && !saindo && !dedo && !document.activeElement?.closest('.porta') && quadros > 90) alvo = 0.42 + Math.sin(tempo * 0.22) * 0.07; mare += (alvo - mare) * (calmo ? 1 : k);
  for (let i = 0; i < 20; i++) rastro[i * 4 + 2] = Math.max(0, rastro[i * 4 + 2] - dt * 0.55); fuga = Math.max(0, fuga - dt * 0.2);
  // a escolha da vez: o lado inclinado e, mais forte, o objeto sob o cursor
  const q = raiz.dataset.lado; dicaLuz[0] += ((q === 'areia' ? 0.5 : 0) + (sobre === 'casa' || document.activeElement === areia ? 0.5 : 0) - dicaLuz[0]) * k; dicaLuz[1] += ((q === 'mar' ? 0.5 : 0) + (sobre === 'barco' || document.activeElement === mar ? 0.5 : 0) - dicaLuz[1]) * k;
  const claro = Cena.dia(mare) > 0.34 /* onde os dois contrastes se igualam */; raiz.style.setProperty('--na-areia', claro ? 'var(--tinta)' : 'var(--luar)'); raiz.style.setProperty('--contra-areia', claro ? '#f5f4ef' : '#15120e');
  if (!calmo) { const kk = 1 - Math.exp(-dt * 1.6); olhoX += (mirX - olhoX) * kk; olhoY += (mirY - olhoY) * kk; cena.mirar(olhoX + Math.sin(tempo * 0.07) * 0.25, olhoY, tempo); }
  cena.desenhar(tempo, { mare, foco, rastro, dica: dicaLuz, rede, ponto, cor, fio, chama, fuga }); if (++quadros === 2) raiz.classList.add('viva');
}
/**
 * Composicao: a casa fica sobre o nome Galeria e o barco sobre o nome Bateira, na faixa que os textos deixam livre.
 * Em retrato, o mar fica em cima (com a Bateira) e a areia embaixo (com a Galeria).
 */
function alvos(): Alvos {
  const W = innerWidth, H = innerHeight, topo = $('.topo').getBoundingClientRect(), ra = areia.getBoundingClientRect(), rm = mar.getBoundingClientRect();
  if (H > W) { const a = rm.bottom + 8, b = ra.top - 8, f = (k: number) => (a + (b - a) * k) / H; return { casa: [0.52, f(0.74)], barco: [0.72, f(0.12)], rede: [0.42, f(0.36)], escala: 1 }; }
  const a = topo.bottom + 10, b = Math.min(ra.top, rm.top) - 6, f = (k: number) => (a + (b - a) * k) / H;
  // a casa (com telhado e sombra) ocupa cerca de 0,6/alto da altura da tela: a escala garante que ela caiba na faixa livre
  const faixa = Math.max(0.12, (b - a) / H), escala = Math.max(1, 0.6 / faixa / 1.2);
  return { casa: [Math.max(0.235, (ra.left + Math.min(ra.width, W * 0.22) * 0.75) / W), f(0.56)], barco: [Math.min(0.84, (rm.right - Math.min(rm.width, W * 0.2) * 0.45) / W), f(0.4)], rede: [0.6, f(0.62)], escala };
}
function ligar() {
  const medir = () => { cena?.tamanho(innerWidth, innerHeight, dpr, alvos()); }; const teto = Math.min(devicePixelRatio || 1, dedo ? 1.6 : 1.75); let dpr = Math.min(teto, Math.sqrt(2.6e6 / Math.max(1, innerWidth * innerHeight)));
  cena = new Cena(tela, obras.map((o) => ({ id: o.id, img: miniatura(o), asp: o.aspectRatioNum || 9 / 16 })), calmo, naCasa.length); medir(); addEventListener('resize', medir); document.fonts?.ready.then(medir);
  const q = new Qualidade(dpr, teto, 0.6, (v) => { dpr = v; medir(); }, () => {}); let parado = false; const semCena = () => { parado = true; cena = null; raiz.classList.remove('viva'); };
  guardarContexto(tela, semCena, () => location.reload()); const passo = laco((dt) => { q.tique(dt); quadro(dt); }, semCena);
  const volta = (a: number) => { if (parado) return; passo(a); requestAnimationFrame(volta); }; requestAnimationFrame(volta); (window as unknown as Record<string, unknown>).__praia = { get mare() { return mare; }, set alvo(v: number) { dentro = true; alvo = v; }, get cena() { return cena; }, q, set rede(v: number) { rede = v; }, obras: obras.map((o) => o.id), naCasa: naCasa.length };
}
try { ligar(); } catch (e) { console.warn('[praia] sem cena:', e); dica.textContent = ''; }
