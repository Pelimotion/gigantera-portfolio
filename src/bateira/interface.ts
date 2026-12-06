/**
 * Interface de Bateira: quase nada na tela. Horas, legenda de filme, radio, vigia, ficha, paineis, e a fotografia final.
 *
 * A abertura e tela de titulo de filme: barras de cinema, credito em cima, o modo, o nome escrito no mar (serifa
 * humanista, Cormorant Garamond) e uma pilula so, tudo no eixo. Pausa e fim seguem a gramatica da praia: o modo em
 * italico, uma pilula cheia so, a medida ao lado, e o resto em links pequenos. Manrope conduz, Space Mono e hora e tecla.
 * Os gestos nao se explicam na abertura: a primeira hora ensina na agua, e a Ajuda guarda a tabela inteira.
 */
import { HORAS, OBRAS, FAIXAS, ESCULTURA, ABERTURA, I_CORPO, OBRAS_NO_MAR, horaDaObra, obraPorId, cartaz, fontes, type Fala } from './roteiro';
import type { Artwork } from '../types/art';
import { movel } from '../nucleo/comum';
import { EN, t, descricao, nota, tecnica, glosa } from './idioma';
import { Relogios, entregarImagem } from '../nucleo/robustez';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const PRAIA = EN ? '/en/' : '/';
/** de onde vem o vocabulario da noite */
const FONTES: [string, string][] = [['NEA UFSC', 'https://nea.ufsc.br/2025/06/04/safra-da-tainha-em-santa-catarina/'], ['Tainha na Rede, Pântano do Sul', 'https://tainhanarede.blogspot.com/2019/04/'], ['Catão e Barbosa, Laguna', 'https://www.redalyc.org/jatsRepo/4056/405655387011/html/index.html'], ['Tainhas ao Vento', 'https://tainhasaovento.com.br/a-tainha/']];
/** gestos da noite: a mesma tabela da Ajuda da galeria */
const KB = (k: string) => (movel ? '' : `<kbd class="k-tecla">${k}</kbd>`);
const AJUDA: [string, string][] = movel
  ? [[t('Segure o dedo'), 'acende a lamparina e procura'], [t('Solte sobre a forma'), 'lança a tarrafa, a obra vem na malha'], [t('Arraste no escuro'), 'conduz a bateira'], [t('Toque em "ver a obra"'), 'a obra inteira, com som']]
  : [[`${t('Segure')} ${KB(t('espaço'))} ${t('ou o clique')}`, 'acende a lamparina e procura'], [t('Solte sobre a forma'), 'lança a tarrafa, a obra vem na malha'], [t('Cursor'), 'conduz a bateira no escuro'], [KB('E'), 'a obra inteira, com som'], [`${KB('L')} ${KB('I')}`, 'todas as obras e o disco'], [KB('M'), 'som'], [KB('Esc'), 'pausa: outra hora, obras, galeria']];
export interface Noite { numero: string; tempo: string; boias: number; luz: number; porHora: number[]; devolvida: number; traco: number; pescadas: string[]; assinatura: string; imagem?: HTMLCanvasElement }

export class Interface {
  aoComecar: (continuar: boolean) => void = () => {};
  aoSaltar: (i: number) => void = () => {};
  aoPausar: (p: boolean) => void = () => {};
  aoMudo: () => boolean = () => false;
  aoFilme: (aberto: boolean) => void = () => {};
  aoRecomecar: () => void = () => {};
  aoFaixa: (id: string) => void = () => {};
  aoRadio: () => void = () => {};
  private rel = new Relogios(); private horaAtual = 0; private dizerHora = () => {}; private fila: Fala[] = []; private ocupado = 0; private foco: HTMLElement | null = null; private obra: Artwork | null = null; private guiaAtual = '';

  constructor(private raiz: HTMLElement) {
    raiz.innerHTML = `
    <section class="abertura" id="abertura">
      <div class="tarja cima"><a class="k-botao" href="${PRAIA}">${t('← Praia')}</a><a class="k-botao lingua" href="?lang=${EN ? 'pt' : 'en'}" hreflang="${EN ? 'pt-BR' : 'en'}" lang="${EN ? 'pt-BR' : 'en'}">${EN ? 'Português' : 'English'}</a></div>
      <h1 class="invis">${t('Bateira, uma noite de pesca')}</h1>
      <p class="apresenta" aria-hidden="true">${t('Felipe Conceição apresenta')}</p>
      <p class="modo">${t('Ser levado')}</p>
      <div class="pe">
        <p class="nota">${t('Uma noite de pesca entre as obras. Sem tocar em nada, ela segue sozinha.')}</p>
        <div class="carga" id="carga" role="progressbar" aria-label="${t('Carregando')}"><i></i></div>
        <div class="acoes" id="acoes" hidden><button class="k-pilula cheia sair" id="b-comecar"><span>${t('Sair para o mar')}</span></button></div>
        <p class="meta">${t('10 min, com som')}${movel ? '' : ` <kbd class="k-tecla">Enter</kbd>`}</p>
        <button class="k-botao seco" id="b-continuar" hidden></button>
      </div>
      <div class="tarja baixo"><nav aria-label="${t('Antes de sair')}"><button class="k-botao" data-abre="indice">${t('Obras')}</button><button class="k-botao" data-abre="ajuda">${t('Como se pesca')}</button><button class="k-botao" data-abre="sobre">${t('Sobre')}</button></nav></div>
    </section>
    <div class="epigrafe" id="epigrafe" aria-hidden="true"><p>${t(ABERTURA)}</p></div>
    <div class="hud" id="hud" hidden>
      <div class="hora" id="hora" aria-live="polite"></div>
      <div class="radio" id="radio" aria-live="off"></div>
      <div class="vigia" id="vigia" aria-live="polite"></div>
      <div class="faixa" id="faixa" aria-live="polite"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2c3 0 4.6 2.2 4.6 5.4 0 3.4.6 5 1.9 6.1H3.500C4.800 12.400 5.400 10.800 5.400 7.400 5.400 4.200 7 2 10 2zM8.200 15.300h3.600a1.800 1.800 0 0 1-3.600 0z"/></svg><span></span></div>
      <div class="legenda" id="legenda" aria-live="polite"></div>
      <div class="guia" id="guia" aria-live="polite"></div>
      <div class="mira" id="mira" aria-hidden="true"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26"/><circle class="pr" cx="30" cy="30" r="26"/></svg></div>
      <div class="balanca" id="balanca" role="img" aria-label="${t('Luz no mar e luz na cidade')}"><span>${t('mar')}</span><i><u></u></i><span>${t('cidade')}</span></div>
      <nav class="horas" id="horas" aria-label="${t('Horas da noite')}"></nav>
      <div class="botoes"><button id="b-mudo" class="k-botao" aria-label="${t('Ligar ou desligar o som')}"><span>${t('som')}</span>${KB('M')}</button><button id="b-pausa" class="k-botao" aria-label="${t('Pausar')}"><span>${t('pausa')}</span>${KB('Esc')}</button></div>
      <aside class="ficha" id="ficha" hidden><div></div></aside>
    </div>
    <section class="painel" id="indice" role="dialog" aria-modal="true" aria-label="${t('Índice das obras')}" hidden><button class="fechar k-botao" data-fecha>${t('fechar')}${KB('Esc')}</button><div class="rol"></div></section>
    <section class="painel estreito" id="ajuda" role="dialog" aria-modal="true" aria-label="${t('Como se pesca')}" hidden><div class="rol menu ajuda"><p class="modo">${t('Segure e solte')}</p><h2>${t('Como se pesca')}</h2><ul class="k-ajuda">${AJUDA.map(([g, d]) => `<li><span class="g">${g}</span><span>${t(d)}</span></li>`).join('')}</ul><p class="auto">${t('Sem tocar em nada por alguns segundos, a noite anda sozinha, como um filme.')}</p><div class="acoes"><button id="a-voltar" class="k-pilula cheia"><span>${t('Entendi')}</span></button></div></div></section>
    <section class="painel" id="sobre" role="dialog" aria-modal="true" aria-label="${t('Sobre')}" hidden><button class="fechar k-botao" data-fecha>${t('fechar')}${KB('Esc')}</button><div class="rol texto"></div></section>
    <section class="painel estreito" id="pausa" role="dialog" aria-modal="true" aria-label="${t('Pausa')}" hidden><div class="rol menu">
      <p class="modo">${t('A maré segura')}</p><h2>${t('Pausa')}</h2>
      <div class="acoes"><button id="p-voltar" class="k-pilula cheia"><span>${t('Continuar')}</span></button>${movel ? '' : `<span class="meta">${t('ou')} ${KB('Esc')}</span>`}</div>
      <section class="saltos" aria-labelledby="p-saltos"><h3 id="p-saltos">${t('Ir para outra hora')}</h3><div class="fichas" id="p-horas"></div><p class="qual" id="p-qual" aria-hidden="true"></p></section>
      <nav class="links"><button class="k-botao" data-abre="indice">${t('Obras')}${KB('L')}</button><button class="k-botao" data-abre="ajuda">${t('Como se pesca')}${KB('?')}</button><button class="k-botao" data-abre="sobre">${t('Sobre')}</button></nav>
      <nav class="sai"><a class="k-botao" href="/galeria/">${t('Trocar para a Galeria')}</a><a class="k-botao" href="${PRAIA}">${t('← Praia')}</a></nav>
    </div></section>
    <section class="filme" id="filme" role="dialog" aria-modal="true" aria-label="${t('Obra')}" hidden><button class="fechar k-botao" data-fecha>${t('fechar')}${KB('Esc')}</button><div class="filme-corpo"><div class="filme-midia"><video controls playsinline loop></video><img alt="" hidden></div><div class="filme-texto"></div></div></section>
    <section class="fim" id="fim" hidden><canvas id="cartao" width="1080" height="1350"></canvas><div><p class="modo">${t('Amanheceu')}</p><p class="assin"></p>
      <div class="acoes"><button id="d-baixar" class="k-pilula cheia"><span>${t('Guardar a fotografia')}</span></button><button id="d-recomecar" class="k-botao">${t('Pescar de novo, do começo')}</button></div>
      <nav class="links"><button class="k-botao" data-abre="indice">${t('Obras')}</button><a class="k-botao" href="/galeria/">${t('Trocar para a Galeria')}</a><a class="k-botao" href="${PRAIA}">${t('← Praia')}</a></nav></div></section>`;
    $('#horas').innerHTML = HORAS.map((h, i) => `<button data-hora="${i}" title="${h.hora}, ${t(h.titulo)}" aria-label="${t('Ir para')} ${h.hora}, ${t(h.titulo)}"></button>`).join('');
    // pausa: as horas viram fichas; a primeira diz que e o comeco. A legenda embaixo diz o nome da hora sob o cursor
    $('#p-horas').innerHTML = HORAS.map((h, i) => `<button data-hora="${i}" aria-label="${t('Ir para')} ${h.hora}, ${esc(t(h.titulo))}${i ? '' : ', ' + t('o começo da noite')}" data-nome="${esc(t(h.titulo))}"><b>${h.hora}</b>${i ? '' : `<small>${t('começo')}</small>`}</button>`).join('');
    const qual = $('#p-qual'), dizer = (b: HTMLElement | null) => { const i = b ? Number(b.dataset.hora) : this.horaAtual; qual.innerHTML = `<b>${HORAS[i].hora}</b> ${esc(t(HORAS[i].titulo))}${b ? '' : ` <span>${t('agora')}</span>`}`; };
    $('#p-horas').addEventListener('pointerover', (e) => dizer((e.target as HTMLElement).closest('button'))); $('#p-horas').addEventListener('focusin', (e) => dizer((e.target as HTMLElement).closest('button')));
    $('#p-horas').addEventListener('pointerleave', () => dizer(null)); this.dizerHora = () => dizer(null);
    this.montar();
    raiz.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-abre],[data-fecha],[data-hora],[data-obra],[data-faixa]'); if (!b) return;
      if (b.dataset.abre) this.abrir(b.dataset.abre); else if (b.dataset.fecha !== undefined) this.fechar(); else if (b.dataset.obra) this.abrirFilme(b.dataset.obra);
      else if (b.dataset.faixa) { this.aoFaixa(b.dataset.faixa); raiz.querySelectorAll('[data-faixa]').forEach((x) => x.classList.toggle('toca', x === b)); }
      else if (b.dataset.hora) { this.fecharTudo(); this.aoSaltar(Number(b.dataset.hora)); b.blur(); }
    });
    $('#b-comecar').onclick = () => this.aoComecar(false); $('#b-continuar').onclick = () => this.aoComecar(true);
    const mudo = $('#b-mudo'); mudo.onclick = () => { mudo.querySelector('span')!.textContent = t(this.aoMudo() ? 'mudo' : 'som'); mudo.blur(); };
    $('#a-voltar').onclick = () => this.fecharTudo();
    $('#b-pausa').onclick = () => this.abrir('pausa'); $('#p-voltar').onclick = () => this.fecharTudo(); $('#d-recomecar').onclick = () => this.aoRecomecar();
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape') { e.preventDefault(); if (this.modal) this.fechar(); else if (!$('#hud').hidden) this.abrir('pausa'); }
      if (this.modal) { if (e.code === 'Tab') this.prender(e); else if (this.modal.id === 'ajuda' && (e.key === '?' || e.code === 'KeyH')) this.fechar(); else if (this.modal.id === 'pausa' && !e.metaKey && !e.ctrlKey && !e.altKey) { if (e.code === 'KeyL' || e.code === 'KeyI') this.abrir('indice'); else if (e.key === '?' || e.code === 'KeyH') this.abrir('ajuda'); } return; }
      if (e.metaKey || e.ctrlKey || e.altKey || $('#hud').hidden) return;
      if (e.code === 'KeyM') mudo.click(); if (e.code === 'KeyI' || e.code === 'KeyL') this.abrir('indice'); if (e.code === 'KeyE' && this.obra) this.abrirFilme(this.obra.id);
      if (e.key === '?' || e.code === 'KeyH') this.abrir('ajuda');
    });
  }
  private prender(e: KeyboardEvent) { const f = [...this.modal!.querySelectorAll<HTMLElement>('button,a,video')].filter((x) => x.offsetParent); if (!f.length) return; const i = f.indexOf(document.activeElement as HTMLElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  get modal(): HTMLElement | null { for (const id of ['filme', 'sobre', 'indice', 'ajuda', 'pausa']) { const e = $('#' + id); if (!e.hidden) return e; } return null; }
  abrir(id: string) { if (id === 'pausa') { $('#p-horas').querySelectorAll('button').forEach((b, k) => { b.classList.toggle('feita', k < this.horaAtual); b.classList.toggle('atual', k === this.horaAtual); }); this.dizerHora(); }
    if (!this.modal) this.foco = document.activeElement as HTMLElement; $('#pausa').hidden = true; if (id !== 'ajuda') $('#ajuda').hidden = true; const e = $('#' + id); e.hidden = false; e.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }); this.aoPausar(true); }
  fechar() { const m = this.modal; if (!m) return; m.hidden = true; if (m.id === 'filme') { const v = $<HTMLVideoElement>('#filme video'); v.onerror = null; v.pause(); v.removeAttribute('src'); v.load(); this.aoFilme(false); } if (!this.modal) { this.aoPausar(false); (this.foco && this.foco.offsetParent ? this.foco : document.body).focus?.(); } }
  fecharTudo() { let n = 0; while (this.modal && n++ < 5) this.fechar(); (document.activeElement as HTMLElement)?.blur?.(); }
  abrirFilme(id: string) {
    const o = obraPorId(id); if (!o) return; const v = $<HTMLVideoElement>('#filme video'), im = $<HTMLImageElement>('#filme .filme-midia img'), parada = o.medium === 'still';
    $('.filme-midia').style.setProperty('--asp', String(o.aspectRatioNum || 9 / 16)); v.hidden = parada; im.hidden = !parada;
    if (parada) { im.src = o.imageSrc || cartaz(o); im.alt = o.title; }
    else { v.poster = cartaz(o); const ft = [...new Set([o.videoSrc || '', ...fontes(o)].filter(Boolean))]; let k = 0; v.onerror = () => { if (++k < ft.length) { v.src = ft[k]; v.play().catch(() => {}); } }; if (ft[0]) { v.src = ft[0]; v.play().catch(() => {}); } }
    $('.filme-texto').innerHTML = `<p class="num">${esc(o.series)}, ${o.year}</p><h2>${esc(o.title)}</h2>${glosa(o) ? `<p class="num">${esc(glosa(o))}</p>` : ''}<p>${esc(descricao(o))}</p><p class="cur">${esc(nota(o))}</p><dl><dt>${t('Técnica')}</dt><dd>${esc(tecnica(o))}</dd><dt>${t('Formato')}</dt><dd>${esc(o.dimensionsOrDuration || '')}</dd></dl><p class="elo"><a href="/galeria/?obra=${encodeURIComponent(o.id)}">${t('ver esta obra da areia, na galeria')}</a></p><p class="elo"><a href="${EN ? '/en/works' : '/obras'}/${encodeURIComponent(o.id)}/">${t('ficha da obra')}</a></p>`;
    this.abrir('filme'); this.aoFilme(true);
  }
  private async montar() {
    const rol = [...HORAS.filter((h) => h.obra).map((h) => h.obra!), ...OBRAS.filter((o) => o.medium !== 'interactive' && horaDaObra(o.id) < 0)];
    $('#indice .rol').innerHTML = `<h2>${t('O que a noite guarda')}</h2><div class="grade">${rol.map((o) => { const i = horaDaObra(o.id), h = HORAS[i]; return `<article><button class="capa" data-obra="${esc(o.id)}" aria-label="${t('Ver')} ${esc(o.title)}"><img loading="lazy" src="${esc(cartaz(o))}" alt=""></button><h3>${esc(o.title)}</h3><p>${h ? `${h.hora}, ${esc(t(h.titulo))}` : t('na vela de um barco fundeado')}</p><div><button data-obra="${esc(o.id)}">${t('ver a obra')}</button>${h ? `<button data-hora="${i}">${t('ir até lá')}</button>` : ''}</div></article>`; }).join('')}${ESCULTURA ? `<article class="esc"><h3>${esc(ESCULTURA.title)}</h3><p>${HORAS[I_CORPO].hora}, ${t('por baixo da bateira')}</p><div><button data-hora="${I_CORPO}">${t('ir até lá')}</button></div></article>` : ''}</div>
      <h2>${t('Dezessete boias de sino')}</h2><ol class="disco">${FAIXAS.map((f) => `<li><button data-faixa="${f.id}"><b>${f.trackNumber}</b><span>${esc(f.title)}</span><i>${f.bpm} bpm</i></button></li>`).join('')}</ol>`;
    const m = await import('../data/mediaKitData').catch(() => null); if (!m) return; const { GIGANTERA_TEXTOS_CANONICOS: T, CURATORIAL_STATEMENTS: C, ARTIST_INFO: A } = m;
    $('#sobre .rol').innerHTML = `<h2>${esc(EN ? C.taglineEn : T.tagline)}</h2>${(EN ? C.bioEn : T.bioShort).split('\n\n').map((p) => `<p>${esc(p)}</p>`).join('')}<h2>Bateira</h2><p>${t('Bateira é o barco pequeno, de tábua, de quem pesca perto de casa. Esta noite pega emprestado o que se faz com ele: o vigia que lê a água da pedra e grita o peixe, a tarrafa que sai da mão e abre no ar, o arrastão que ninguém puxa sozinho, o quinhão que sobra para cada um.')}</p><p>${t('As palavras são de quem pesca e de quem estudou a pesca de tainha em Santa Catarina:')} ${FONTES.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(', ')}.</p><h2>${t('Declaração')}</h2>${(EN ? C.statementEn : T.artistStatement).split('\n\n').map((p) => `<p>${esc(p)}</p>`).join('')}<p class="contato"><a href="mailto:${A.contactEmail}">${A.contactEmail}</a><a href="${A.portfolioUrl}" rel="noopener" target="_blank">pelimotion.art</a></p>`;
  }

  carregando(f: number) { $('#carga').style.setProperty('--f', String(f)); }
  pronto(hora: number, alvo = -1) { $('#carga').classList.add('ok'); $('#acoes').hidden = false; const b = $('#b-comecar'), c = $('#b-continuar');
    if (hora > 0 && HORAS[hora]) { c.hidden = false; c.textContent = `${t('Continuar das')} ${HORAS[hora].hora}`; }
    if (alvo >= 0) { const o = HORAS[alvo].obra; b.firstElementChild!.textContent = `${t('Remar até')} ${(o?.title || ESCULTURA?.title || HORAS[alvo].titulo).replace(' //', ',')}`; b.onclick = () => this.aoSaltar(alvo); c.hidden = false; c.textContent = t('Começar do começo, às 18h'); c.onclick = () => this.aoComecar(false); }
    b.focus({ preventScroll: true }); }
  erro(msg: string) { $('#carga').classList.add('ok'); $('.abertura .nota').textContent = t(msg); }
  entrar(epigrafe: boolean) {
    this.rel.limpar(); const a = $('#abertura'), p = $('#epigrafe'); a.classList.add('sai'); p.classList.remove('on'); (document.activeElement as HTMLElement)?.blur?.(); this.rel.depois(1300, () => (a.hidden = true));
    $('#hud').hidden = true; $('#fim').hidden = true; $('#fim').classList.remove('on'); if (epigrafe) { p.classList.add('on'); this.rel.depois(6000, () => p.classList.remove('on')); }
    this.rel.depois(epigrafe ? 6200 : 700, () => { if ($('#fim').hidden) $('#hud').hidden = false; });
  }
  hora(i: number) { this.horaAtual = i; const e = $('#hora'); e.innerHTML = `<b>${HORAS[i].hora}</b><span>${esc(t(HORAS[i].titulo))}</span>`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); document.querySelectorAll('#horas button').forEach((b, k) => { b.classList.toggle('feita', k < i); b.classList.toggle('atual', k === i); }); }
  balanca(cidade: number, aceso: boolean) { const e = $('#balanca'); e.style.setProperty('--c', cidade.toFixed(4)); e.classList.toggle('aceso', aceso); }
  faixa(id: string) { const f = FAIXAS.find((x) => x.id === id); if (!f) return; const e = $('#faixa'); e.querySelector('span')!.textContent = `${f.trackNumber} ${f.title}, ${f.bpm} bpm`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  get guiando() { return this.guiaAtual !== ''; }
  mira(f: number, x: number, y: number, armada = false) { $('#mira').classList.toggle('armada', armada); this.mirar(f, x, y); }
  private mirar(f: number, x: number, y: number) { const e = $('#mira'); e.style.setProperty('--p', String(f)); e.style.transform = `translate(${x}px,${y}px)`; e.classList.toggle('on', f > 0.01); }

  falar(f0: Fala) {
    const f = { ...f0, texto: t(f0.texto) };
    if (f.voz === 'guia') { this.guia(f.texto, 6); return; }
    if (f.voz === 'radio') { this.aoRadio(); const r = $('#radio'), p = document.createElement('p'); r.prepend(p); let k = 0; const id = setInterval(() => { k += 2; p.textContent = f.texto.slice(0, k); if (k >= f.texto.length) clearInterval(id); }, 34); while (r.children.length > 2) r.lastChild!.remove(); setTimeout(() => p.classList.add('vai'), 7000); setTimeout(() => p.remove(), 8200); return; }
    if (f.voz === 'vigia') { const v = $('#vigia'); v.innerHTML = `<p>${esc(f.texto)}</p>`; const p = v.firstElementChild!; setTimeout(() => p.classList.add('vai'), 4200); setTimeout(() => p.remove(), 5200); return; }
    this.fila.push(f); if (this.fila.length > 2) this.fila.shift();
  }
  private tGuia = 0;
  guia(original: string, dur = 4) { const e = $('#guia'), x = t(original); if (x !== this.guiaAtual) { this.guiaAtual = x; e.innerHTML = x ? `<p>${esc(x)}</p>` : ''; } this.tGuia = x ? dur : 0; }
  calar() { this.fila = []; this.ocupado = 0; this.guiaAtual = ''; $('#legenda').innerHTML = ''; $('#guia').innerHTML = ''; $('#radio').innerHTML = ''; $('#vigia').innerHTML = ''; }
  tique(dt: number) {
    if (this.tGuia > 0) { this.tGuia -= dt; if (this.tGuia <= 0) { const g = $('#guia p'); g?.classList.add('vai'); this.guiaAtual = ''; } }
    this.ocupado -= dt; const el = $('#legenda'), p = el.firstElementChild; if (this.ocupado <= 0.8 && p && !p.classList.contains('vai')) p.classList.add('vai');
    if (this.ocupado <= 0 && this.fila.length) { const f = this.fila.shift()!; el.innerHTML = `<p>${esc(f.texto)}</p>`; this.ocupado = 3.2 + f.texto.length * 0.052; } else if (this.ocupado <= 0 && p) el.innerHTML = '';
  }
  ficha(i: number | null) {
    const e = $('#ficha'), o = i === null ? null : HORAS[i].obra; this.obra = o; $('#hud').classList.toggle('em-obra', !!o);
    if (!o) { e.classList.remove('on'); this.rel.depois(600, () => { if (!this.obra) e.hidden = true; }); return; }
    e.firstElementChild!.innerHTML = `<h2>${esc(o.title.replace(' //', ','))}</h2><p class="mt">${esc(o.series)}, ${o.year}. ${esc(o.duration?.split(' ')[0] || '')}</p><p class="ds">${esc(descricao(o))}</p><div class="ac"><button data-obra="${esc(o.id)}">${t(o.medium === 'still' || o.hasAudio === false ? 'ver a obra inteira' : 'ver a obra inteira, com som')}${movel ? '' : ' <kbd>E</kbd>'}</button></div><p class="at"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><circle class="pr" cx="18" cy="18" r="15"/></svg><span>${t('segure para apagar e seguir')}</span></p>`;
    e.hidden = false; void e.offsetWidth; e.classList.add('on');
  }
  apagar(f: number) { $('#ficha').style.setProperty('--p', String(f)); }
  modo(m: '' | 'mao' | 'aurora') { const h = $('#hud'); h.classList.toggle('na-mao', m === 'mao'); h.classList.toggle('na-aurora', m === 'aurora'); }
  fim(n: Noite) { const e = $('#fim'); $('#hud').hidden = true; e.hidden = false; void e.offsetWidth; e.classList.add('on'); n.assinatura = t(n.assinatura); $('.assin').textContent = n.assinatura; void this.cartao(n); $('#d-baixar').onclick = () => void entregarImagem($<HTMLCanvasElement>('#cartao'), `gigantera-bateira-noite-${n.numero}.png`, movel); }
  private async cartao(n: Noite) {
    await document.fonts?.ready?.catch(() => {}); const c = $<HTMLCanvasElement>('#cartao'), x = c.getContext('2d'); if (!x) return; x.fillStyle = '#02050a'; x.fillRect(0, 0, 1080, 1350);
    if (n.imagem) { const im = n.imagem, al = 860, k = Math.max(1080 / im.width, al / im.height), w = im.width * k, h = im.height * k; x.save(); x.beginPath(); x.rect(0, 0, 1080, al); x.clip(); x.drawImage(im, (1080 - w) / 2, (al - h) / 2, w, h); x.restore(); const g = x.createLinearGradient(0, al - 200, 0, al); g.addColorStop(0, 'rgba(2,5,10,0)'); g.addColorStop(1, '#02050a'); x.fillStyle = g; x.fillRect(0, al - 200, 1080, 201); }
    // a noite hora a hora: ambar o que ficou aceso, azul o que ficou no escuro
    const NH = HORAS.length, x0 = 70, lw = 940 / NH, mx = Math.max(6, ...n.porHora); for (let i = 0; i < NH; i++) { const a = (n.porHora[i] / mx) * 74; x.fillStyle = '#123247'; x.fillRect(x0 + i * lw, 900, lw - 8, 84); x.fillStyle = '#4fc3ef'; for (let k = 0; k < 16; k++) { const r = Math.sin(i * 91.7 + k * 37.3) * 0.5 + 0.5, r2 = Math.sin(i * 17.1 + k * 71.9) * 0.5 + 0.5; x.globalAlpha = 0.2 + 0.6 * r2; x.fillRect(x0 + i * lw + r * (lw - 11), 902 + r2 * 78, 2, 2); } x.globalAlpha = 1; x.fillStyle = '#ffb765'; x.fillRect(x0 + i * lw, 984 - a, lw - 8, a); x.fillStyle = '#7d93a0'; x.font = '18px "Space Mono", monospace'; x.fillText(HORAS[i].hora, x0 + i * lw, 1010); }
    x.fillStyle = '#eaf4f7'; x.font = '300 46px Fraunces, Georgia, serif'; let l = '', y = 1088; for (const p of n.assinatura.split(' ')) { if (x.measureText(l + p).width > 940 && l) { x.fillText(l, 70, y); l = ''; y += 54; } l += p + ' '; } x.fillText(l, 70, y);
    const linhas = [[t('bateira, noite'), n.numero], [t('tempo no mar'), n.tempo], [t('quinhão'), `${n.pescadas.length} ${t('de')} ${OBRAS_NO_MAR} ${t('obras')}`], [t('luz gasta'), `${Math.round(n.luz)} s`], [t('devolvida ao mar'), `${n.devolvida}%`], [t('boias'), `${n.boias} ${t('de')} ${FAIXAS.length}`]]; x.font = '23px "Space Mono", monospace'; linhas.forEach(([a, b], i) => { const yy = 1132 + i * 28; x.fillStyle = '#7d93a0'; x.fillText(a, 70, yy); x.fillStyle = '#eaf4f7'; x.fillText(b, 400, yy); });
    x.fillStyle = '#eaf4f7'; x.font = '400 34px Fraunces, Georgia, serif'; x.fillText('Gigantera', 70, 1318); x.font = '21px "Space Mono", monospace'; x.fillStyle = '#7d93a0'; x.textAlign = 'right'; x.fillText('Felipe Conceição, 2026', 1010, 1318); x.textAlign = 'left';
  }
}
