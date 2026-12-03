/**
 * A PRAIA: porta de entrada. Os dois <a> do HTML ja funcionam sozinhos; aqui a mare os encena.
 * Cursor ou dedo move a agua. Tocar na areia leva a galeria, tocar no mar leva a bateira,
 * tocar numa obra leva direto a ela, do lado em que ela esta.
 */
import { ACERVO, miniatura } from '../data/acervo';
import { Qualidade, guardarContexto, laco, lerInteiro } from '../nucleo/robustez';
import { Cena } from './cena';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const tela = $<HTMLCanvasElement>('#mare'), areia = $<HTMLAnchorElement>('#areia'), mar = $<HTMLAnchorElement>('#mar'), legenda = $('#legenda'), dica = $('#dica'), raiz = document.documentElement;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, dedo = matchMedia('(pointer:coarse)').matches;
/** a praia em ingles (/en/) usa esta mesma cena */
const EN = raiz.lang === 'en', tr = (pt: string, en: string) => (EN ? en : pt), BAT = EN ? '/bateira/?lang=en' : '/bateira/';
const comLang = (u: string) => (EN ? `${u}&lang=en` : u);
const prende = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// quem ja saiu para pescar pode voltar a hora em que estava
const hora = lerInteiro('gigantera-bateira', 0, 11), HORAS = ['18h', '19h', '20h', '21h', '22h', '23h', '0h', '1h', '2h', '3h', '4h', '5h'];
const frase = dedo ? tr('Arraste para mover a maré.', 'Drag to move the tide.') : tr('Mova o cursor: a maré vai junto.', 'Move the cursor: the tide follows.');
if (hora > 0) { const a = document.createElement('a'); a.href = comLang(`/bateira/?hora=${hora}`); a.textContent = `${tr('Voltar à noite de onde parou', 'Back to the night where you left it')}, ${HORAS[hora] || ''}`.replace(/, $/, ''); dica.replaceChildren(a); a.addEventListener('click', (e) => sair(e, a.href, 'mar')); } else dica.textContent = frase;

const obras = ACERVO.obras.filter((o) => o.medium !== 'interactive' && o.medium !== 'sound').slice(0, 12);
const vaiAoMar = (id: string) => { const o = ACERVO.obras.find((x) => x.id === id); return !!o && o.mar?.lugar !== 'fora'; };

let mare = 0.5, alvo = 0.5, foco = -1, rede = 0, saindo = '', t0 = 0, fuga = 0, mexeu = false, dentro = false; const ponto: [number, number] = [0.5, 0.5], chama: [number, number, number] = [0, 0, 0], rastro = new Float32Array(80), dicaLuz: [number, number] = [0, 0]; let nR = 0, uX = 0, uY = 0, cor: [number, number, number] = [0, 0, 0], fio: [number, number, number] = [0.95, 0.93, 0.87];
let cena: Cena | null = null;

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
function sair(e: Event | null, href: string, lado: 'areia' | 'mar') {
  const m = e as MouseEvent | null; if (m && (m.metaKey || m.ctrlKey || m.shiftKey || m.altKey || m.button > 0)) return;
  if (!cena || calmo) return void (e ? 0 : location.assign(href));
  e?.preventDefault(); if (saindo) return; saindo = href; t0 = performance.now(); fuga = 1; mostrar(-1); alvo = lado === 'mar' ? 0.85 : 0.15; cor = lado === 'mar' ? [0.008, 0.02, 0.04] : [0.961, 0.957, 0.937]; fio = lado === 'mar' ? [0.5, 0.88, 1] : [0.95, 0.93, 0.87];
  if (m && m.detail > 0) { ponto[0] = m.clientX / innerWidth; ponto[1] = 1 - m.clientY / innerHeight; } else { const r = (lado === 'mar' ? mar : areia).getBoundingClientRect(); ponto[0] = (r.left + r.width / 2) / innerWidth; ponto[1] = 1 - (r.top + r.height / 2) / innerHeight; }
  raiz.classList.add('lanca'); soar(); setTimeout(() => location.assign(href), 1250);
}
areia.addEventListener('click', (e) => sair(e, areia.href, 'areia')); mar.addEventListener('click', (e) => sair(e, mar.href, 'mar'));

// ---------- mare ----------
function inclinar(a: number) { alvo = a; lado(a > 0.5 ? 'mar' : 'areia'); }
function lado(l: string) { if (raiz.dataset.lado !== l) raiz.dataset.lado = l; }
/** 0 no fundo da areia, 1 no mar alto */
const eixo = (x: number, y: number) => (innerHeight > innerWidth ? 1 - y / innerHeight : x / innerWidth);
for (const [a, v] of [[areia, 0.2], [mar, 0.82]] as [HTMLElement, number][]) { a.addEventListener('focus', () => inclinar(v)); a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') inclinar(v); }); }
function mostrar(i: number, x = 0, y = 0) {
  if (i !== foco) { foco = i; tela.classList.toggle('mao', true); if (i < 0) legenda.classList.remove('ve'); else { const o = obras[i], s = document.createElement('small'); s.textContent = naAgua(i) && vaiAoMar(o.id) ? (dedo ? tr('toque de novo para ver do mar', 'tap again to see from the sea') : tr('ver do mar', 'see from the sea')) : dedo ? tr('toque de novo para ver na galeria', 'tap again to see in the gallery') : tr('ver na galeria', 'see in the gallery'); legenda.replaceChildren(o.title, s); legenda.classList.add('ve'); } }
  if (i >= 0) { const w = legenda.offsetWidth, h = legenda.offsetHeight; legenda.style.setProperty('--x', `${prende(x + 18, 8, innerWidth - w - 8)}px`); legenda.style.setProperty('--y', `${prende(y + 18 + h > innerHeight ? y - h - 18 : y + 18, 8, innerHeight - h - 8)}px`); }
}
const naAgua = (i: number) => (cena?.lugares[i]?.agua ?? 0) > 0.5;
const alvoDaObra = (i: number): [string, 'areia' | 'mar'] => { const id = encodeURIComponent(obras[i].id); return naAgua(i) && vaiAoMar(obras[i].id) ? [comLang(`/bateira/?obra=${id}`), 'mar'] : [`/galeria/?obra=${id}`, 'areia']; };
const sob = (x: number, y: number) => { if (!cena) return -1; const [a, b] = cena.praP(x / innerWidth, y / innerHeight); return cena.sob(a, b); };
function rastrear(x: number, y: number, forca: number) { if (!cena) return; const [a, b] = cena.praP(x / innerWidth, y / innerHeight); chama[0] = a; chama[1] = b; chama[2] = 1; if (Math.hypot(a - uX, b - uY) < 0.014) return; uX = a; uY = b; rastro.set([a, b, 1, forca], (nR++ % 20) * 4); }

addEventListener('pointermove', (e) => {
  if (saindo || e.pointerType !== 'mouse') return; dentro = true; rastrear(e.clientX, e.clientY, 0.8); if (!mexeu) { mexeu = true; if (hora === 0) setTimeout(() => { dica.style.opacity = '0'; }, 5000); }
  if (e.target === tela) { const k = eixo(e.clientX, e.clientY); inclinar(prende(0.5 + (k - 0.5) * 1.25, 0.14, 0.86)); mostrar(sob(e.clientX, e.clientY), e.clientX, e.clientY); } else if (foco >= 0) mostrar(-1);
}, { passive: true });
document.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'mouse') return; dentro = false; chama[2] = 0; if (!saindo) { alvo = 0.5; mostrar(-1); } });
/** dedo: arrastar move a agua; toque inclina, segundo toque no mesmo lugar escolhe. Mouse: um clique basta */
let d0: { x: number; y: number; m: number; mov: boolean; era: number; l: string } | null = null, armado = '';
tela.addEventListener('pointerdown', (e) => { if (saindo || !e.isPrimary || e.button > 0) return; d0 = { x: e.clientX, y: e.clientY, m: alvo, mov: false, era: foco, l: armado }; if (e.pointerType !== 'mouse') { rastrear(e.clientX, e.clientY, 1); try { tela.setPointerCapture(e.pointerId); } catch { /* nada */ } } });
tela.addEventListener('pointermove', (e) => { if (!d0 || e.pointerType === 'mouse' || saindo) return; rastrear(e.clientX, e.clientY, 1); if (Math.hypot(e.clientX - d0.x, e.clientY - d0.y) > 10) { d0.mov = true; mostrar(-1); const em = innerHeight > innerWidth, v = em ? (e.clientY - d0.y) / innerHeight : -(e.clientX - d0.x) / innerWidth; inclinar(prende(d0.m + v * 1.7, 0.08, 0.92)); if (hora === 0) dica.style.opacity = '0'; } });
const soltar = (e: PointerEvent) => {
  const d = d0; d0 = null; if (!d || saindo) return; chama[2] = e.pointerType === 'mouse' ? 1 : 0; if (d.mov && e.pointerType !== 'mouse') return; if (e.type === 'pointercancel') return;
  const i = sob(e.clientX, e.clientY); const [a, b] = cena ? cena.praP(e.clientX / innerWidth, e.clientY / innerHeight) : [0, 0]; const l: 'areia' | 'mar' = cena && a > cena.costa(b, tempo, mare) ? 'mar' : 'areia';
  const ev = { clientX: e.clientX, clientY: e.clientY, detail: 1, button: 0, metaKey: e.metaKey, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, preventDefault() {} } as unknown as Event;
  const ir = () => { const [href, q] = i >= 0 ? alvoDaObra(i) : ([l === 'mar' ? BAT : '/galeria/', l] as [string, 'areia' | 'mar']); if (e.metaKey || e.ctrlKey) { open(href, '_blank', 'noopener'); return; } if (calmo) location.assign(href); else sair(ev, href, q); };
  if (e.pointerType === 'mouse') return ir();
  const chave = i >= 0 ? `o${i}` : l; if (d.l === chave) return ir();
  armado = chave; if (i >= 0) mostrar(i, e.clientX, e.clientY); else { mostrar(-1); inclinar(l === 'mar' ? 0.8 : 0.2); dica.style.opacity = '1'; dica.textContent = l === 'mar' ? tr('Toque de novo no mar para embarcar.', 'Tap the sea again to get aboard.') : tr('Toque de novo na areia para entrar.', 'Tap the sand again to go in.'); }
};
tela.addEventListener('pointerup', soltar); tela.addEventListener('pointercancel', soltar);
addEventListener('keydown', (e) => { if (saindo || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key; if (k === 'ArrowLeft' || k === 'ArrowDown') { areia.focus(); e.preventDefault(); } else if (k === 'ArrowRight' || k === 'ArrowUp') { mar.focus(); e.preventDefault(); } });
// voltou pelo historico: a rede tem que estar recolhida
addEventListener('pageshow', () => { saindo = ''; rede = 0; fuga = 0; raiz.classList.remove('lanca'); alvo = 0.5; });

// ---------- quadro ----------
let tempo = 3.1, quadros = 0;
function quadro(dt: number) {
  if (!cena) return; tempo += calmo ? 0 : dt; const k = 1 - Math.exp(-dt * (saindo ? 3.4 : 2.1)); if (!dentro && !d0 && !saindo && !dedo && !document.activeElement?.closest('.porta') && quadros > 90) alvo = 0.42 + Math.sin(tempo * 0.22) * 0.09; mare += (alvo - mare) * (calmo ? 1 : k);
  for (let i = 0; i < 20; i++) rastro[i * 4 + 2] = Math.max(0, rastro[i * 4 + 2] - dt * 0.55); fuga = Math.max(0, fuga - dt * 0.2);
  const q = raiz.dataset.lado; dicaLuz[0] += ((q === 'areia' ? 1 : 0) - dicaLuz[0]) * k; dicaLuz[1] += ((q === 'mar' ? 1 : 0) - dicaLuz[1]) * k;
  if (saindo) rede = prende((performance.now() - t0) / 1150); const em = innerHeight > innerWidth; raiz.style.setProperty('--na-areia', mare > 0.57 ? 'var(--luar)' : 'var(--tinta)');
  cena.desenhar(tempo, { mare, foco, rastro, dica: dicaLuz, rede, ponto, cor, fio, chama, fuga }); if (++quadros === 2) raiz.classList.add('viva');
}
function ligar() {
  const medir = () => { const a = $('.topo').getBoundingClientRect().bottom + 14, b = areia.getBoundingClientRect().top - 12; cena?.tamanho(innerWidth, innerHeight, dpr, [a / innerHeight, b / innerHeight]); }; const teto = Math.min(devicePixelRatio || 1, dedo ? 1.6 : 1.75); let dpr = Math.min(teto, Math.sqrt(2.6e6 / Math.max(1, innerWidth * innerHeight)));
  cena = new Cena(tela, obras.map((o) => ({ id: o.id, img: miniatura(o), asp: o.aspectRatioNum || 9 / 16 })), calmo); medir(); addEventListener('resize', medir); document.fonts?.ready.then(medir);
  const q = new Qualidade(dpr, teto, 0.6, (v) => { dpr = v; medir(); }, () => {}); let parado = false; const semCena = () => { parado = true; cena = null; raiz.classList.remove('viva'); };
  guardarContexto(tela, semCena, () => location.reload()); const passo = laco((dt) => { q.tique(dt); quadro(dt); }, semCena);
  const volta = (a: number) => { if (parado) return; passo(a); requestAnimationFrame(volta); }; requestAnimationFrame(volta); (window as unknown as Record<string, unknown>).__praia = { get mare() { return mare; }, set alvo(v: number) { dentro = true; alvo = v; }, get cena() { return cena; }, q, set rede(v: number) { rede = v; } };
}
try { ligar(); } catch (e) { console.warn('[praia] sem cena:', e); dica.textContent = ''; }
