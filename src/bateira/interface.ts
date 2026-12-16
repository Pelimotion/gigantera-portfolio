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
import { Relogios } from '../nucleo/robustez';
import { Registro, type Formato, type Revelacao } from './registro';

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

export class Interface {
  aoComecar: (continuar: boolean) => void = () => {};
  aoSaltar: (i: number) => void = () => {};
  aoPausar: (p: boolean) => void = () => {};
  aoMudo: () => boolean = () => false;
  aoFilme: (aberto: boolean) => void = () => {};
  aoRecomecar: () => void = () => {};
  aoFaixa: (id: string) => void = () => {};
  aoRadio: () => void = () => {};
  /** a areia: pronto para a onda, ou o nome digitado */
  aoPronto: () => void = () => {};
  aoDigitar: (txt: string) => void = () => {};
  /** o registro: para onde olha e quanta noite leva (1 noite, 0 dia) */
  aoOlhar: (o: 'mar' | 'cidade') => void = () => {};
  aoOnda: () => void = () => {};
  aoLuz: (noite: number) => void = () => {};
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
      <aside class="ficha" id="ficha" hidden><div class="cartela"></div><p class="seguir" aria-live="off"><span>${t(movel ? 'segure para seguir' : 'segure o clique ou espaço para seguir')}</span><i><u></u></i></p></aside>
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
    <section class="filme" id="filme" role="dialog" aria-modal="true" aria-label="${t('Obra')}" hidden><div class="ambiente" aria-hidden="true"></div><button class="fechar k-botao" data-fecha>${t('fechar')}${KB('Esc')}</button><div class="filme-corpo"><div class="filme-midia"><video controls playsinline loop></video><img alt="" hidden></div><div class="filme-texto"></div></div></section>
    <section class="escrita" id="areia" hidden aria-labelledby="areia-t">
      <div class="cima e1"><p class="modo">${t('Antes da onda')}</p><h2 id="areia-t">${t('Escreve teu nome na areia')}</h2><p class="dica">${movel ? t('com o dedo, na areia molhada') : t('segure o clique e escreva na areia molhada')}</p></div>
      <div class="cima e2"><p class="modo">${t('Pé na areia')}</p><h2 class="menor">${t('O que a foto leva')}</h2></div>
      <div class="baixo e1">${movel ? '' : `<label class="digita"><span>${t('ou digite')}</span><input id="a-nome" maxlength="28" autocomplete="off" spellcheck="false" enterkeyhint="done"></label>`}
        <div class="acoes"><button id="a-pronto" class="k-pilula cheia"><span>${t('Pronto')}</span></button><button id="a-pular" class="k-botao">${t('Deixar só as pegadas')}</button></div>
        <p class="priv">${t('O nome vai para a praia de todos se você deixar marcado lá embaixo.')}</p></div>
      <div class="baixo e2">
        <div class="ajuste"><div class="seg" role="group" aria-label="${t('Para onde olhar')}"><button type="button" data-olhar="mar" aria-pressed="true">${t('o mar')}</button><button type="button" data-olhar="cidade" aria-pressed="false">${t('a cidade')}</button></div>
          <label class="luz"><span>${t('noite')}</span><input id="a-luz" type="range" min="0" max="100" value="45" aria-label="${t('Luz da foto: mais escuro, mais gente')}"><span>${t('dia')}</span></label></div>
        <p class="dica-luz">${t('mais escuro, mais gente')}</p>
        <label class="todos" title="${t('O traço do nome fica público, num mosaico com todos os nomes. Sem e-mail, sem conta.')}"><input id="a-todos" type="checkbox" checked> <span>${t('deixar meu nome na praia de todos')}</span></label>
        <div class="acoes"><button id="a-onda" class="k-pilula cheia"><span>${t('Pode vir a onda')}</span></button></div></div>
    </section>
    <section class="fim" id="fim" hidden aria-labelledby="fim-t">
      <div class="prova"><canvas id="cartao" width="1080" height="1920" role="img" aria-label="${t('O registro desta noite')}"></canvas><video id="cartao-v" playsinline muted loop hidden></video></div>
      <div class="lado"><p class="modo">${t('Amanheceu')}</p><h2 class="assin" id="fim-t"></h2><p class="quinhao">${t('Teu quinhão desta noite. Ninguém leva o mesmo: o caminho, a luz e o nome são teus.')}</p>
        <div class="escolhas">
          <div class="seg" role="group" aria-label="${t('O que guardar')}" data-grupo="midia"><button data-v="foto" aria-pressed="true">${t('Foto')}</button><button data-v="video" aria-pressed="false">${t('Vídeo da onda')}</button></div>
          <div class="seg" role="group" aria-label="${t('Formato')}" data-grupo="formato"><button data-v="story" aria-pressed="true">Story 9:16</button><button data-v="post" aria-pressed="false">Post 4:5</button></div>
          <div class="seg" role="group" aria-label="${t('Revelação')}" data-grupo="revelacao"><button data-v="papel" aria-pressed="true">${t('Papel')}</button><button data-v="ciano" aria-pressed="false">${t('Cianótipo')}</button></div>
        </div>
        <div class="acoes"><button id="d-entregar" class="k-pilula cheia"><span></span></button><button id="d-copiar" class="k-botao" hidden>${t('Copiar imagem')}</button><span class="aviso" id="d-aviso" aria-live="polite"></span></div>
        <button id="d-recomecar" class="k-botao">${t('Pescar de novo, do começo')}</button>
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
    this.raiz.querySelectorAll<HTMLButtonElement>('[data-olhar]').forEach((b) => (b.onclick = () => { this.raiz.querySelectorAll('[data-olhar]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); this.aoOlhar(b.dataset.olhar as 'mar' | 'cidade'); }));
    const luz = $('#a-luz') as HTMLInputElement; luz.oninput = () => this.aoLuz(1 - +luz.value / 100);
    $('#a-pronto').onclick = () => this.aoPronto(); $('#a-onda').onclick = () => this.aoOnda(); $('#a-pular').onclick = () => { this.aoDigitar(''); this.aoPronto(); };
    const nome = document.getElementById('a-nome') as HTMLInputElement | null; if (nome) { nome.oninput = () => this.aoDigitar(nome.value); nome.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); this.aoPronto(); } }; }
    $('#b-pausa').onclick = () => this.abrir('pausa'); $('#p-voltar').onclick = () => this.fecharTudo(); $('#d-recomecar').onclick = () => this.aoRecomecar();
    addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' && e.code !== 'Escape') return;
      if (e.code === 'Escape') { e.preventDefault(); if (this.modal) this.fechar(); else if (!$('#hud').hidden) this.abrir('pausa'); }
      if (this.modal) { if (this.modal.id === 'filme' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight') && (e.target as HTMLElement)?.tagName !== 'VIDEO') { e.preventDefault(); ($(`#filme .passa button:${e.code === 'ArrowLeft' ? 'first' : 'last'}-child`) as HTMLElement | null)?.click(); return; } if (e.code === 'Tab') this.prender(e); else if (this.modal.id === 'ajuda' && (e.key === '?' || e.code === 'KeyH')) this.fechar(); else if (this.modal.id === 'pausa' && !e.metaKey && !e.ctrlKey && !e.altKey) { if (e.code === 'KeyL' || e.code === 'KeyI') this.abrir('indice'); else if (e.key === '?' || e.code === 'KeyH') this.abrir('ajuda'); } return; }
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
  /** a ordem das obras: as da noite, na hora em que aparecem, e depois as das velas */
  private get rol() { return [...HORAS.filter((h) => h.obra).map((h) => h.obra!), ...OBRAS.filter((o) => o.medium !== 'interactive' && horaDaObra(o.id) < 0)]; }
  abrirFilme(id: string) {
    const o = obraPorId(id); if (!o) return; const v = $<HTMLVideoElement>('#filme video'), im = $<HTMLImageElement>('#filme .filme-midia img'), parada = o.medium === 'still';
    $('.filme-midia').style.setProperty('--asp', String(o.aspectRatioNum || 9 / 16)); v.hidden = parada; im.hidden = !parada;
    $<HTMLElement>('#filme .ambiente').style.backgroundImage = `url("${cartaz(o).replace(/"/g, '%22')}")`;
    if (parada) { im.src = o.imageSrc || cartaz(o); im.alt = o.title; }
    else { v.poster = cartaz(o); const ft = [...new Set([o.videoSrc || '', ...fontes(o)].filter(Boolean))]; let k = 0; v.onerror = () => { if (++k < ft.length) { v.src = ft[k]; v.play().catch(() => {}); } }; if (ft[0]) { v.src = ft[0]; v.play().catch(() => {}); } }
    const rol = this.rol, n = rol.findIndex((x) => x.id === o.id), ant = rol[(n - 1 + rol.length) % rol.length], prox = rol[(n + 1) % rol.length], hi = horaDaObra(o.id), H = HORAS[hi], [nome, sub] = o.title.split(' // ');
    const dur = o.dimensionsOrDuration || '';
    $('.filme-texto').innerHTML = `<p class="sob">${H ? `<b>${H.hora}</b><span>${esc(t(H.titulo))}</span>` : `<span>${t('na vela de um barco fundeado')}</span>`}<em>${n + 1} / ${rol.length}</em></p><h2>${esc(nome)}${sub ? `<small>${esc(sub)}</small>` : ''}</h2><p class="mt">${esc(o.series)}, ${o.year}</p>${glosa(o) ? `<p class="mt">${esc(glosa(o))}</p>` : ''}<p class="cur">${esc(nota(o))}</p><p class="ds">${esc(descricao(o))}</p><dl><div><dt>${t('Técnica')}</dt><dd>${esc(tecnica(o))}</dd></div><div><dt>${t('Formato')}</dt><dd>${esc(dur)}</dd></div></dl><p class="elos">${H ? `<button class="k-pilula" data-hora="${hi}"><span>${t('Remar até ela')}</span></button>` : ''}<a href="${EN ? '/en/works' : '/obras'}/${encodeURIComponent(o.id)}/">${t('ficha da obra')}</a><a href="/galeria/?obra=${encodeURIComponent(o.id)}">${t('ver da areia, na galeria')}</a></p><nav class="passa" aria-label="${t('Outras obras')}"><button data-obra="${esc(ant.id)}" aria-label="${t('Obra anterior')}: ${esc(ant.title)}"><span aria-hidden="true">←</span> ${t('anterior')}</button><button data-obra="${esc(prox.id)}" aria-label="${t('Próxima obra')}: ${esc(prox.title)}">${t('próxima')} <span aria-hidden="true">→</span></button></nav>`;
    const f = $('#filme'); if (f.hidden) { this.abrir('filme'); this.aoFilme(true); } else { f.scrollTop = 0; ($('.passa button:last-child') as HTMLElement).focus({ preventScroll: true }); }
  }
  private async montar() {
    const rol = this.rol;
    $('#indice .rol').innerHTML = `<header class="cab"><p class="modo">${t('Ser levado')}</p><h2>${t('O que a noite guarda')}</h2><p>${t('{n} obras, das 18h às 3h. Toque numa para ver inteira, ou reme até ela.').replace('{n}', String(rol.length))}</p></header><div class="grade">${rol.map((o) => { const i = horaDaObra(o.id), h = HORAS[i], [nome, sub] = o.title.split(' // '); return `<article><button class="capa" data-obra="${esc(o.id)}" aria-label="${t('Ver')} ${esc(o.title)}"><img loading="lazy" src="${esc(cartaz(o))}" alt=""><span class="ver">${t('ver a obra')}</span></button><p class="sob">${h ? `<b>${h.hora}</b> ${esc(t(h.titulo))}` : t('na vela de um barco fundeado')}</p><h3>${esc(nome)}${sub ? `<small>${esc(sub)}</small>` : ''}</h3>${h ? `<button class="ir" data-hora="${i}">${t('remar até lá')} <span aria-hidden="true">→</span></button>` : ''}</article>`; }).join('')}${ESCULTURA ? `<article class="esc"><p class="sob"><b>${HORAS[I_CORPO].hora}</b> ${t('por baixo da bateira')}</p><h3>${esc(ESCULTURA.title)}</h3><button class="ir" data-hora="${I_CORPO}">${t('remar até lá')} <span aria-hidden="true">→</span></button></article>` : ''}</div>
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
    const f = { ...f0, texto: t(f0.texto).replace('{n}', f0.n === undefined ? '' : f0.n.toLocaleString(EN ? 'en-US' : 'pt-BR')) };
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
    if (!o || i === null) { e.classList.remove('on'); this.rel.depois(600, () => { if (!this.obra) e.hidden = true; }); return; }
    // a cartela de museu: onde e quando, o nome, a voz da noite, o que e, e uma acao so
    const H = HORAS[i], comObra = HORAS.filter((h) => h.obra), k = comObra.indexOf(H) + 1, [nome, sub] = o.title.split(' // '), dur = o.duration?.split(' ')[0] || '';
    const som = !(o.medium === 'still' || o.hasAudio === false);
    e.querySelector('.cartela')!.innerHTML = `<p class="sob"><b>${H.hora}</b><span>${esc(t(H.titulo))}</span><em>${k} / ${comObra.length}</em></p><h2>${esc(nome)}${sub ? `<small>${esc(sub)}</small>` : ''}</h2><p class="mt">${esc(o.series)}, ${o.year}${dur ? ` · ${esc(dur)}` : ''}</p>${H.chegada ? `<p class="voz">${esc(t(H.chegada))}</p>` : ''}<p class="ds">${esc(descricao(o))}</p><div class="ac"><button data-obra="${esc(o.id)}"><span>${t('Ver a obra inteira')}</span>${som ? `<small>${t('com som')}</small>` : ''}${movel ? '' : '<kbd>E</kbd>'}</button></div>`;
    e.hidden = false; void e.offsetWidth; e.classList.add('on');
  }
  apagar(f: number) { $('#ficha').style.setProperty('--p', String(f)); }
  modo(m: '' | 'mao' | 'aurora') { const h = $('#hud'); h.classList.toggle('na-mao', m === 'mao'); h.classList.toggle('na-aurora', m === 'aurora'); }
  /** a areia de manha: o convite para escrever e o que fazer depois */
  /** o segundo passo da areia: enquadrar a foto */
  /** a pessoa aceitou deixar o nome no mosaico publico */
  get todos() { return !!($('#a-todos') as HTMLInputElement | null)?.checked; }
  enquadrar() { const e = $('#areia'); e.classList.add('etapa2'); (document.activeElement as HTMLElement)?.blur?.(); ($('#a-onda') as HTMLElement).focus({ preventScroll: true }); }
  areia(on: boolean) { const e = $('#areia'); if (on) { e.classList.remove('etapa2'); e.hidden = false; void e.offsetWidth; e.classList.add('on'); $('#hud').classList.add('na-areia'); } else { e.classList.remove('on'); $('#hud').classList.remove('na-areia'); this.rel.depois(700, () => { if (!e.classList.contains('on')) e.hidden = true; }); (document.activeElement as HTMLElement)?.blur?.(); } }
  /** o registro: escolher o que guardar e mandar para onde quiser */
  fim(reg: Registro) {
    const e = $('#fim'); $('#hud').hidden = true; e.hidden = false; void e.offsetWidth; e.classList.add('on'); $('.assin').textContent = reg.d.assinatura;
    const esc_ = { midia: 'foto' as 'foto' | 'video', formato: 'story' as Formato, revelacao: 'papel' as Revelacao };
    const tem = !!reg.video, comp = movel && Registro.podeCompartilhar(), cv = $<HTMLCanvasElement>('#cartao'), vd = $<HTMLVideoElement>('#cartao-v');
    $('[data-grupo="midia"]').hidden = !tem; let url = '';
    const desenhar = () => {
      const v = esc_.midia === 'video' && tem; $('[data-grupo="formato"]').hidden = v; $('[data-grupo="revelacao"]').hidden = v;
      e.querySelectorAll<HTMLElement>('.seg').forEach((g) => g.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === esc_[g.dataset.grupo as keyof typeof esc_]))));
      cv.hidden = v; vd.hidden = !v; if (v) { if (!url) url = URL.createObjectURL(reg.video!); if (vd.src !== url) vd.src = url; vd.play().catch(() => {}); } else { vd.pause(); reg.compor(cv, esc_.formato, esc_.revelacao); }
      e.classList.toggle('post', !v && esc_.formato === 'post');
      $('#d-entregar span').textContent = t(comp ? (v ? 'Compartilhar o vídeo' : 'Compartilhar a foto') : v ? 'Baixar o vídeo' : 'Baixar a foto');
      $('#d-copiar').hidden = v || comp || !Registro.podeCopiar();
    };
    e.querySelectorAll<HTMLElement>('.seg').forEach((g) => { g.onclick = (ev) => { const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button'); if (!b) return; (esc_ as Record<string, string>)[g.dataset.grupo!] = b.dataset.v!; desenhar(); }; });
    const aviso = (m: string) => { const a = $('#d-aviso'); a.textContent = m; this.rel.depois(3200, () => { if (a.textContent === m) a.textContent = ''; }); };
    $('#d-entregar').onclick = async () => { const r = await reg.entregar({ ...esc_, midia: esc_.midia === 'video' && tem ? 'video' : 'foto', modo: comp ? 'compartilhar' : 'baixar' }); if (r === 'baixado') aviso(t('Guardado nos downloads.')); else if (r === 'falhou') aviso(t('Não deu para guardar. Tente de novo.')); };
    $('#d-copiar').onclick = async () => { const r = await reg.entregar({ ...esc_, midia: 'foto', modo: 'copiar' }); aviso(t(r === 'copiado' ? 'Copiada. É só colar.' : 'Não deu para copiar.')); };
    void document.fonts?.ready?.then(desenhar).catch(desenhar); desenhar(); $<HTMLButtonElement>('#d-entregar').focus({ preventScroll: true });
  }
}
