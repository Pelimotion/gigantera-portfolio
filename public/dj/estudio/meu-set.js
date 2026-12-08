// Meu set: o set pessoal aberto do cofre. Editar, adicionar, remover, organizar e montar o pendrive.
// As edicoes ficam cifradas (AES-GCM, mesma chave do cofre) no IndexedDB deste navegador.
// O pendrive e montado pelo navegador (File System Access): copia as faixas e grava o XML do Rekordbox.

import { rekordboxXml, m3u, csv, baixar, nomeDeArquivo, tempo } from '../exportar.js';
import { lerTags } from '../tags.js';
import { TONS, tomDeCamelot } from '../motor.js';
import { normalizar, buscar } from '../inteligencia.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
function h(tag, at = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(at)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'texto') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) if (f != null && f !== false) el.append(f.nodeType ? f : document.createTextNode(f));
  return el;
}

// ---------- banco (mesmo do abrir.js) ----------
function banco() {
  return new Promise((ok) => {
    try {
      const r = indexedDB.open('gigantera-estudio', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('k');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
    } catch { ok(null); }
  });
}
async function bd(op, chave, valor) {
  const db = await banco(); if (!db) return null;
  return new Promise((ok) => {
    try {
      const tx = db.transaction('k', op === 'ler' ? 'readonly' : 'readwrite'), st = tx.objectStore('k');
      const r = op === 'ler' ? st.get(chave) : op === 'apagar' ? st.delete(chave) : st.put(valor, chave);
      r.onsuccess = () => ok(r.result ?? null); r.onerror = () => ok(null);
    } catch { ok(null); }
  });
}

// ---------- cifra das edicoes ----------
async function cifrar(chave, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const gz = await new Response(new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  return { iv, dados: new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chave, gz)) };
}
async function decifrar(chave, pacote) {
  const claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: pacote.iv }, chave, pacote.dados);
  return JSON.parse(await new Response(new Blob([claro]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}

// ---------- modelo ----------
const CORES = ['Rosa', 'Vermelho', 'Laranja', 'Amarelo', 'Verde', 'Aqua', 'Azul', 'Roxo'];
const COR_HEX = { Rosa: '#ff6fb5', Vermelho: '#ff5a5a', Laranja: '#ff9a3c', Amarelo: '#f2d24e', Verde: '#7fdc6a', Aqua: '#5fe0e0', Azul: '#5a8dff', Roxo: '#b07cff' };
const POPM = [0, 51, 102, 153, 204, 255];
const pastaNome = (p) => String(p || '').replace(/^\d+_/, '').replace(/_/g, ' ') || 'Sem pasta';
const ext = (n) => (String(n).match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || 'mp3';

/** manifesto do pipeline para o formato do estudio */
function daManifesto(t) {
  return {
    id: 't' + t.track_id, titulo: t.title || '', artista: t.artist || '', album: t.album || '',
    pasta: t.dest_folder || '', arquivo: t.filename || '', bpm: t.bpm || null, beat0: t.downbeat || 0,
    tom: t.key || '', camelot: t.camelot || '', nota: t.rating_stars || 0, cor: t.color_tag || '',
    tier: t.tier || '', khz: t.cutoff_khz || null, duracao: t.duracao ?? t.duration ?? null, comentario: t.comment || '',
    cues: t.cues || {}, cdn: t.cdn_url || '', massa: !!t.is_set_massa
  };
}

const E = {
  chave: null, sal: '', base: '', faixas: [], removidas: new Set(), selecao: new Set(),
  filtro: { q: '', pasta: '', ordem: 'pasta' }, arquivos: new Map(), origem: null, salvando: null, sujo: false
};

// ---------- salvar ----------
let tSalvar = null;
function mudou() {
  E.sujo = true;
  status('Salvando…');
  clearTimeout(tSalvar);
  tSalvar = setTimeout(salvar, 500);
}
async function salvar() {
  try {
    const pacote = await cifrar(E.chave, { versao: 1, base: E.base, faixas: E.faixas, removidas: [...E.removidas], quando: Date.now() });
    await bd('gravar', 'edicoes:' + E.sal, pacote);
    E.sujo = false;
    status('Salvo neste aparelho às ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));
  } catch (e) {
    console.error(e);
    status('Não salvou. Baixe um backup pelo menu Mais.', true);
  }
}
function status(t, erro) { const s = $('#status'); if (s) { s.textContent = t; s.classList.toggle('erro', !!erro); } }
window.addEventListener('beforeunload', (e) => { if (E.sujo) { e.preventDefault(); e.returnValue = ''; } });

// ---------- avisos ----------
function aviso(msg, acao, ms) {
  const caixa = $('#avisos');
  const el = h('div', { class: 'aviso' }, h('span', { texto: msg }));
  if (acao) el.append(h('button', { type: 'button', texto: acao.rotulo, onclick: () => { acao.fn(); el.remove(); } }));
  caixa.append(el);
  while (caixa.children.length > 3) caixa.firstChild.remove();
  setTimeout(() => el.remove(), ms || (acao ? 7000 : 3500));
}

// ---------- audio ----------
const audio = new Audio();
audio.preload = 'none';
let tocandoId = null;
async function urlDoAudio(f) {
  const local = await arquivoDe(f, false).catch(() => null);
  if (local) return URL.createObjectURL(local);
  return f.cdn || null;
}
async function tocar(f, inicio) {
  if (tocandoId === f.id && inicio == null) { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); return; }
  const u = await urlDoAudio(f);
  if (!u) { aviso('Sem áudio para esta faixa: escolha a pasta da curadoria no pendrive ou adicione o arquivo.'); return; }
  if (audio.src.startsWith('blob:')) URL.revokeObjectURL(audio.src);
  tocandoId = f.id;
  audio.src = u;
  if (inicio != null) audio.addEventListener('loadedmetadata', () => { audio.currentTime = inicio; }, { once: true });
  audio.play().catch(() => aviso('Não tocou. Confira a conexão ou a pasta da curadoria.'));
  marcarTocando();
}
function marcarTocando() {
  for (const b of $$('[data-tocar]')) {
    const sim = b.dataset.tocar === tocandoId && !audio.paused;
    b.textContent = sim ? '❚❚' : '▶';
    b.classList.toggle('ativa', b.dataset.tocar === tocandoId);
  }
}
audio.addEventListener('play', marcarTocando);
audio.addEventListener('pause', marcarTocando);
audio.addEventListener('error', () => { if (tocandoId) aviso('O áudio não carregou.'); });

// ---------- pasta da curadoria (origem dos arquivos) ----------
const temFsa = 'showDirectoryPicker' in window;
async function permissao(handle, modo = 'read', pedir = false) {
  if (!handle) return false;
  try {
    if ((await handle.queryPermission({ mode: modo })) === 'granted') return true;
    return pedir && (await handle.requestPermission({ mode: modo })) === 'granted';
  } catch { return false; }
}
async function escolherOrigem() {
  try {
    const h0 = await window.showDirectoryPicker({ id: 'curadoria', mode: 'readwrite' });
    E.origem = h0;
    await bd('gravar', 'origem', h0);
    aviso(`Pasta da curadoria: ${h0.name}`);
    renderTopo();
    return h0;
  } catch { return null; }
}
async function arquivoDe(f, pedir) {
  if (E.arquivos.has(f.id)) return E.arquivos.get(f.id);
  if (!E.origem || !(await permissao(E.origem, 'read', pedir))) return null;
  try {
    let d = E.origem;
    if (f.pasta) d = await d.getDirectoryHandle(f.pasta);
    return await (await d.getFileHandle(f.arquivo)).getFile();
  } catch { return null; }
}

// ---------- lista ----------
function filtradas() {
  let l = E.faixas;
  if (E.filtro.pasta) l = l.filter((f) => f.pasta === E.filtro.pasta);
  if (E.filtro.q) l = buscar(l, E.filtro.q, (f) => [f.artista, f.titulo, f.album, pastaNome(f.pasta), f.camelot, f.comentario]);
  else {
    const o = E.filtro.ordem;
    const por = {
      pasta: (a, b) => a.pasta.localeCompare(b.pasta) || a.artista.localeCompare(b.artista),
      artista: (a, b) => a.artista.localeCompare(b.artista, undefined, { sensitivity: 'base' }),
      bpm: (a, b) => (a.bpm || 999) - (b.bpm || 999),
      camelot: (a, b) => (parseInt(a.camelot) || 99) - (parseInt(b.camelot) || 99) || String(a.camelot).localeCompare(String(b.camelot)) || (a.bpm || 0) - (b.bpm || 0),
      nota: (a, b) => (b.nota || 0) - (a.nota || 0),
      novas: (a, b) => (b.adicionada || 0) - (a.adicionada || 0)
    }[o];
    if (por) l = [...l].sort(por);
  }
  return l;
}
function estrelas(f) {
  const el = h('span', { class: 'estrelas', role: 'radiogroup', 'aria-label': 'Nota' });
  for (let i = 1; i <= 5; i++) {
    const b = h('button', { type: 'button', role: 'radio', 'aria-checked': String(f.nota === i), 'aria-label': i + ' estrela' + (i > 1 ? 's' : ''), texto: i <= (f.nota || 0) ? '★' : '☆' });
    b.addEventListener('click', (e) => { e.stopPropagation(); f.nota = f.nota === i ? 0 : i; mudou(); el.replaceWith(estrelas(f)); });
    el.append(b);
  }
  return el;
}
function linha(f) {
  const sel = E.selecao.has(f.id);
  const marca = h('input', { type: 'checkbox', 'aria-label': 'Selecionar ' + f.titulo });
  marca.checked = sel;
  marca.addEventListener('click', (e) => e.stopPropagation());
  marca.addEventListener('change', () => { if (marca.checked) E.selecao.add(f.id); else E.selecao.delete(f.id); li.classList.toggle('sel', marca.checked); renderSelecao(); });
  const play = h('button', { type: 'button', class: 'redondo', 'data-tocar': f.id, 'aria-label': 'Ouvir ' + f.titulo, texto: tocandoId === f.id && !audio.paused ? '❚❚' : '▶' });
  play.addEventListener('click', (e) => { e.stopPropagation(); tocar(f); });
  const li = h('li', { class: 'faixa' + (sel ? ' sel' : ''), tabindex: '0', 'data-id': f.id },
    marca, play,
    h('div', { class: 'info' },
      h('div', { class: 't' }, f.cor ? h('i', { class: 'cor', style: `background:${COR_HEX[f.cor] || '#888'}`, title: f.cor }) : null, f.titulo || '(sem título)'),
      h('div', { class: 'a' }, f.artista || '', f.local ? h('span', { class: 'selo gate', texto: 'só nesta sessão' }) : null)),
    h('span', { class: 'col pasta', texto: pastaNome(f.pasta) }),
    h('span', { class: 'col num', texto: f.bpm ? (Math.round(f.bpm * 10) / 10).toFixed(1) : '·' }),
    h('span', { class: 'col num cam', texto: f.camelot || '·' }),
    estrelas(f));
  li.addEventListener('click', () => abrirEdicao(f));
  li.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target === li) abrirEdicao(f); });
  return li;
}
let pagina = 1;
const POR_PAGINA = 120;
function renderLista(manter) {
  const l = filtradas();
  if (!manter) pagina = 1;
  const ol = $('#lista');
  const vis = l.slice(0, pagina * POR_PAGINA);
  if (manter) ol.append(...vis.slice(ol.children.length).map(linha));
  else ol.replaceChildren(...vis.map(linha));
  $('#conta').textContent = `${l.length} de ${E.faixas.length} faixas`;
  $('#maisLinhas').hidden = vis.length >= l.length;
  if (!l.length) ol.replaceChildren(h('li', { class: 'vazio' }, h('p', { texto: 'Nada com esse filtro.' })));
}
function renderPastas() {
  const conta = new Map();
  for (const f of E.faixas) conta.set(f.pasta, (conta.get(f.pasta) || 0) + 1);
  const el = $('#pastas');
  const chip = (valor, rotulo, n) => {
    const b = h('button', { type: 'button', class: 'chip', 'aria-pressed': String(E.filtro.pasta === valor) }, rotulo, h('span', { class: 'x', texto: String(n) }));
    b.addEventListener('click', () => { E.filtro.pasta = valor; renderPastas(); renderLista(); });
    return b;
  };
  el.replaceChildren(chip('', 'Todas', E.faixas.length), ...[...conta.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([p, n]) => chip(p, pastaNome(p), n)));
}
function renderSelecao() {
  const n = E.selecao.size;
  const mv = $('#moverPara');
  if (n && mv) mv.replaceChildren(h('option', { value: '', texto: 'Mover para…' }), ...pastas().map((p) => h('option', { value: p, texto: pastaNome(p) })));
  $('#barraSel').hidden = !n;
  $('#nSel').textContent = n === 1 ? '1 selecionada' : `${n} selecionadas`;
}
function renderTopo() {
  $('#origemNome').textContent = E.origem ? E.origem.name : 'não escolhida';
}
function tudo() { renderPastas(); renderLista(); renderSelecao(); renderTopo(); }

// ---------- edicao ----------
function pastas() { return [...new Set(E.faixas.map((f) => f.pasta).filter(Boolean))].sort(); }
function abrirEdicao(f) {
  const d = $('#edicao');
  const campo = (rot, input) => h('label', { class: 'campo' }, h('span', { texto: rot }), input);
  const inp = (nome, valor, tipo = 'text', extra = {}) => { const i = h('input', { name: nome, type: tipo, ...extra }); i.value = valor ?? ''; return i; };
  const selPasta = h('select', { name: 'pasta' }, ...pastas().map((p) => h('option', { value: p, texto: pastaNome(p) })), h('option', { value: '__nova', texto: 'Nova pasta…' }));
  selPasta.value = f.pasta;
  const selCam = h('select', { name: 'camelot' }, h('option', { value: '', texto: 'sem tom' }), ...TONS.map((t) => h('option', { value: t.camelot, texto: `${t.camelot} · ${t.nome}` })));
  selCam.value = f.camelot || '';
  const selCor = h('select', { name: 'cor' }, h('option', { value: '', texto: 'sem cor' }), ...CORES.map((c) => h('option', { value: c, texto: c })));
  selCor.value = CORES.includes(f.cor) ? f.cor : '';
  const nota = h('select', { name: 'nota' }, ...[0, 1, 2, 3, 4, 5].map((n) => h('option', { value: String(n), texto: n ? '★'.repeat(n) : 'sem nota' })));
  nota.value = String(f.nota || 0);
  const cues = Object.entries(f.cues || {}).filter(([, t]) => t >= 0 && (!f.duracao || t <= f.duracao + 1)).sort((a, b) => a[1] - b[1]);
  const form = h('form', { class: 'edicao-form' },
    h('div', { class: 'edicao-topo' },
      h('h2', { texto: 'Editar faixa' }),
      h('button', { type: 'button', class: 'redondo leve', 'aria-label': 'Fechar', texto: '✕', onclick: () => d.close() })),
    campo('Título', inp('titulo', f.titulo, 'text', { required: true })),
    campo('Artista', inp('artista', f.artista)),
    campo('Álbum', inp('album', f.album)),
    h('div', { class: 'duas' }, campo('Pasta', selPasta), campo('Cor', selCor)),
    h('div', { class: 'tres' }, campo('BPM', inp('bpm', f.bpm ? Math.round(f.bpm * 100) / 100 : '', 'number', { step: '0.01', min: '40', max: '250', inputmode: 'decimal' })), campo('Tom', selCam), campo('Nota', nota)),
    campo('Comentário', inp('comentario', f.comentario)),
    h('p', { class: 'nota' }, [f.duracao ? tempo(f.duracao) : '', f.khz ? `corte em ${f.khz} kHz` : '', f.tier, f.arquivo].filter(Boolean).join(' · ')),
    cues.length ? h('div', { class: 'cues' }, ...cues.map(([k, t]) => h('button', { type: 'button', class: 'chip', onclick: () => tocar(f, t) }, k, h('span', { class: 'x', texto: tempo(t) })))) : null,
    h('div', { class: 'edicao-acoes' },
      h('button', { type: 'button', class: 'btn-texto perigo', texto: 'Tirar do set', onclick: () => { d.close(); remover([f.id]); } }),
      h('button', { type: 'submit', class: 'btn primario', texto: 'Salvar' })));
  selPasta.addEventListener('change', () => {
    if (selPasta.value !== '__nova') return;
    const n = prompt('Nome da nova pasta');
    if (!n) { selPasta.value = f.pasta; return; }
    const id = n.trim().replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_');
    selPasta.insertBefore(h('option', { value: id, texto: pastaNome(id) }), selPasta.lastChild);
    selPasta.value = id;
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    f.titulo = v.titulo.trim() || f.titulo; f.artista = v.artista.trim(); f.album = v.album.trim();
    f.pasta = v.pasta === '__nova' ? f.pasta : v.pasta; f.cor = v.cor; f.nota = +v.nota; f.comentario = v.comentario;
    const b = parseFloat(String(v.bpm).replace(',', '.'));
    f.bpm = b > 40 && b < 250 ? b : f.bpm;
    if (v.camelot !== f.camelot) { const k = tomDeCamelot(v.camelot); f.camelot = k ? k.camelot : ''; f.tom = k ? k.nome : ''; }
    d.close(); mudou(); tudo();
    aviso('Faixa salva.');
  });
  d.replaceChildren(form);
  d.showModal();
  form.querySelector('input').focus();
}

// ---------- remover, mover ----------
function remover(ids) {
  const antes = E.faixas.slice();
  const tirar = new Set(ids);
  E.faixas = E.faixas.filter((f) => !tirar.has(f.id));
  for (const id of ids) { E.removidas.add(id); E.selecao.delete(id); }
  mudou(); tudo();
  aviso(ids.length === 1 ? 'Faixa tirada do set.' : `${ids.length} faixas tiradas do set.`, { rotulo: 'Desfazer', fn: () => { E.faixas = antes; for (const id of ids) E.removidas.delete(id); mudou(); tudo(); } });
}
function mover(ids, pasta) {
  const s = new Set(ids);
  for (const f of E.faixas) if (s.has(f.id)) f.pasta = pasta;
  mudou(); tudo();
  aviso(`${ids.length} faixa${ids.length > 1 ? 's' : ''} em ${pastaNome(pasta)}.`);
}

// ---------- adicionar faixas ----------
let worker = null;
function analisar(mono, sr, op) {
  return new Promise((ok, falha) => {
    try {
      if (!worker) worker = new Worker(new URL('../analise.worker.js', import.meta.url), { type: 'module' });
      const id = Math.random();
      const tm = setTimeout(() => falha(new Error('tempo')), 120000);
      const fn = (e) => { if (e.data.id !== id) return; worker.removeEventListener('message', fn); clearTimeout(tm); e.data.ok ? ok(e.data.r) : falha(new Error(e.data.erro)); };
      worker.addEventListener('message', fn);
      worker.postMessage({ id, mono, sr, op }, [mono.buffer]);
    } catch (e) { falha(e); }
  });
}
async function adicionar(arquivos) {
  const audios = [...arquivos].filter((a) => /\.(mp3|wav|aiff?|flac|m4a|aac|ogg|opus)$/i.test(a.name));
  if (!audios.length) { aviso('Nenhum arquivo de áudio.'); return; }
  const pasta = E.filtro.pasta || pastas().find((p) => /novas/i.test(p)) || 'Novas';
  const prog = $('#progresso');
  prog.hidden = false;
  let feitas = 0;
  const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 44100, 44100);
  for (const a of audios) {
    prog.textContent = `Analisando ${++feitas} de ${audios.length}: ${a.name}`;
    const buf = await a.arrayBuffer();
    const tags = lerTags(new Uint8Array(buf), a.name);
    const f = { id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), titulo: tags.titulo || a.name, artista: tags.artista || '', album: tags.album || '', pasta, arquivo: a.name, bpm: tags.bpm || null, beat0: 0, tom: '', camelot: '', nota: 0, cor: '', tier: '', khz: null, duracao: null, comentario: '', cues: {}, cdn: '', adicionada: Date.now(), tamanho: a.size };
    try {
      const dec = await ctx.decodeAudioData(buf.slice(0));
      const n = dec.length, ch = dec.numberOfChannels, mono = new Float32Array(n);
      for (let c = 0; c < ch; c++) { const d = dec.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / ch; }
      const r = await analisar(mono, dec.sampleRate, { extensao: ext(a.name), bpmEscrito: tags.bpm || null });
      Object.assign(f, { bpm: r.bpm || f.bpm, beat0: r.beat0 || 0, camelot: r.camelot || '', tom: r.tom || '', duracao: r.duracao || dec.duration, khz: r.corte ? Math.round(r.corte / 100) / 10 : null, cues: r.cues ? { intro: r.cues.entrada, drop: r.cues.drop, outro: r.cues.saida } : {} });
    } catch { /* fica so com as tags */ }
    // copia para a pasta da curadoria quando ela esta liberada para escrita
    let copiada = false;
    if (E.origem && (await permissao(E.origem, 'readwrite', true))) {
      try {
        const d = await E.origem.getDirectoryHandle(pasta, { create: true });
        const fh = await d.getFileHandle(a.name, { create: true });
        const w = await fh.createWritable(); await w.write(a); await w.close();
        copiada = true;
      } catch { /* sem permissao */ }
    }
    if (!copiada) { f.local = true; E.arquivos.set(f.id, a); }
    E.faixas.push(f);
  }
  prog.hidden = true;
  E.filtro.ordem = 'novas'; $('#ordem').value = 'novas';
  mudou(); tudo();
  aviso(`${audios.length} faixa${audios.length > 1 ? 's' : ''} adicionada${audios.length > 1 ? 's' : ''} em ${pastaNome(pasta)}.` + (E.origem ? '' : ' Escolha a pasta da curadoria para guardar os arquivos.'), null, 6000);
}

// ---------- exportar ----------
function paraExportar(f) {
  return { titulo: f.titulo, artista: f.artista, album: f.album, genero: pastaNome(f.pasta), extensao: ext(f.arquivo), caminho: (f.pasta ? f.pasta + '/' : '') + f.arquivo, tamanho: f.tamanho || 0, duracao: f.duracao, bpm: f.bpm, beat0: f.beat0, tom: f.tom, camelot: f.camelot, nota: f.nota, cues: { entrada: f.cues?.intro, drop: f.cues?.drop, saida: f.cues?.outro } };
}
function baixarBackup() {
  cifrar(E.chave, { versao: 1, base: E.base, faixas: E.faixas, removidas: [...E.removidas], quando: Date.now() }).then((p) => {
    const b = new Uint8Array(4 + 12 + p.dados.length);
    b.set([0x47, 0x44, 0x4a, 0x45]); b.set(p.iv, 4); b.set(p.dados, 16);
    baixar(b, `meu-set-${new Date().toISOString().slice(0, 10)}.gdjset`, 'application/octet-stream');
  });
}
async function restaurarBackup(arq) {
  try {
    const b = new Uint8Array(await arq.arrayBuffer());
    if (String.fromCharCode(...b.subarray(0, 4)) !== 'GDJE') throw new Error('formato');
    const o = await decifrar(E.chave, { iv: b.slice(4, 16), dados: b.slice(16) });
    if (!confirm(`Trocar o set atual (${E.faixas.length} faixas) pelo backup de ${new Date(o.quando).toLocaleString('pt-BR')} (${o.faixas.length} faixas)?`)) return;
    E.faixas = o.faixas; E.removidas = new Set(o.removidas || []);
    mudou(); tudo(); aviso('Backup restaurado.');
  } catch { aviso('Este arquivo não é um backup deste set ou foi feito com outro código.'); }
}

// ---------- pendrive ----------
async function montarPendrive() {
  const d = $('#pendrive');
  const sel = E.selecao.size;
  const pastasSet = pastas();
  const escolhaPastas = h('div', { class: 'chips' }, ...pastasSet.map((p) => {
    const n = E.faixas.filter((f) => f.pasta === p).length;
    const l = h('label', { class: 'chip marcavel' }, h('input', { type: 'checkbox', value: p, checked: true }), pastaNome(p), h('span', { class: 'x', texto: String(n) }));
    return l;
  }));
  const escopo = h('div', { class: 'segmento', role: 'radiogroup' },
    ...[['tudo', `Set inteiro (${E.faixas.length})`], ['pastas', 'Escolher pastas'], ...(sel ? [['sel', `Selecionadas (${sel})`]] : [])].map(([v, r], i) =>
      h('button', { type: 'button', 'data-escopo': v, 'aria-pressed': String(sel ? v === 'sel' : i === 0), texto: r })));
  const caminhoUsb = h('input', { type: 'text', placeholder: '/Volumes/NOME_DO_PENDRIVE' });
  const estadoTxt = h('p', { class: 'nota' });
  const barra = h('div', { class: 'barra-prog', hidden: true }, h('i'));
  const resumo = h('div', { class: 'resumo-pendrive' });
  const btnOrigem = h('button', { type: 'button', class: 'btn', texto: E.origem ? `Pasta da curadoria: ${E.origem.name}` : 'Escolher pasta da curadoria' });
  const btnUsb = h('button', { type: 'button', class: 'btn', texto: 'Escolher o pendrive' });
  const btnIr = h('button', { type: 'button', class: 'btn primario', texto: 'Copiar para o pendrive', disabled: true });
  const btnXml = h('button', { type: 'button', class: 'btn-texto', texto: 'Só baixar XML e playlists' });
  let usb = null, cancelado = false, rodando = false;
  const escolhidas = () => {
    const v = $('[data-escopo][aria-pressed="true"]', d)?.dataset.escopo || 'tudo';
    if (v === 'sel') return E.faixas.filter((f) => E.selecao.has(f.id));
    if (v === 'pastas') { const ok = new Set($$('input[type=checkbox]:checked', escolhaPastas).map((i) => i.value)); return E.faixas.filter((f) => ok.has(f.pasta)); }
    return E.faixas;
  };
  const atualizar = () => {
    const l = escolhidas();
    escolhaPastas.hidden = ($('[data-escopo][aria-pressed="true"]', d)?.dataset.escopo) !== 'pastas';
    const seg = l.reduce((s, f) => s + (f.duracao || 0), 0);
    resumo.textContent = `${l.length} faixas · ${Math.round(seg / 60)} min · cerca de ${(l.reduce((s, f) => s + (f.tamanho || (f.duracao || 300) * 40000), 0) / 1e9).toFixed(1)} GB`;
    btnIr.disabled = !l.length || !usb || !E.origem || rodando;
  };
  for (const b of $$('[data-escopo]', escopo)) b.addEventListener('click', () => { for (const x of $$('[data-escopo]', escopo)) x.setAttribute('aria-pressed', String(x === b)); atualizar(); });
  escolhaPastas.addEventListener('change', atualizar);
  btnOrigem.addEventListener('click', async () => { if (await escolherOrigem()) btnOrigem.textContent = `Pasta da curadoria: ${E.origem.name}`; atualizar(); });
  btnUsb.addEventListener('click', async () => {
    try {
      usb = await window.showDirectoryPicker({ id: 'pendrive', mode: 'readwrite' });
      btnUsb.textContent = `Pendrive: ${usb.name}`;
      if (!caminhoUsb.value) caminhoUsb.value = '/Volumes/' + usb.name;
    } catch { /* cancelou */ }
    atualizar();
  });
  const playlistsDe = (l, base) => {
    const porPasta = new Map();
    for (const f of l) { if (!porPasta.has(f.pasta)) porPasta.set(f.pasta, []); porPasta.get(f.pasta).push(f); }
    return { xml: rekordboxXml(l.map(paraExportar), 'Gigantera', base, { entrada: 'Intro', drop: 'Drop', saida: 'Outro' }), porPasta };
  };
  btnXml.addEventListener('click', () => {
    const l = escolhidas();
    const base = (caminhoUsb.value.trim() || '/Volumes/PENDRIVE') + '/GIGANTERA_DJ';
    const { xml } = playlistsDe(l, base);
    baixar(xml, 'rekordbox.xml', 'application/xml');
    baixar(m3u(l.map(paraExportar), base), 'gigantera.m3u8', 'audio/x-mpegurl');
  });
  btnIr.addEventListener('click', async () => {
    if (rodando) { cancelado = true; return; }
    const l = escolhidas();
    if (!(await permissao(E.origem, 'read', true)) || !(await permissao(usb, 'readwrite', true))) { estadoTxt.textContent = 'Sem permissão para ler a curadoria ou gravar no pendrive.'; return; }
    rodando = true; cancelado = false;
    btnIr.textContent = 'Parar'; btnIr.disabled = false; barra.hidden = false;
    const raiz = await usb.getDirectoryHandle('GIGANTERA_DJ', { create: true });
    let feitas = 0, puladas = 0, faltando = [], bytes = 0;
    const t0 = performance.now();
    for (const f of l) {
      if (cancelado) break;
      estadoTxt.textContent = `${feitas + puladas + faltando.length + 1} de ${l.length}: ${f.artista} - ${f.titulo}`;
      try {
        const arq = await arquivoDe(f, false);
        if (!arq) { faltando.push(f); continue; }
        f.tamanho = arq.size;
        const dir = f.pasta ? await raiz.getDirectoryHandle(f.pasta, { create: true }) : raiz;
        let existe = null;
        try { existe = await (await dir.getFileHandle(f.arquivo)).getFile(); } catch { /* nao existe */ }
        if (existe && existe.size === arq.size) { puladas++; }
        else {
          const w = await (await dir.getFileHandle(f.arquivo, { create: true })).createWritable();
          await arq.stream().pipeTo(w);
          feitas++; bytes += arq.size;
        }
      } catch (e) {
        if (/QuotaExceeded|NoModificationAllowed|space/i.test(String(e && (e.name || e.message)))) { estadoTxt.textContent = 'O pendrive encheu. Escolha menos faixas ou libere espaço.'; cancelado = true; break; }
        faltando.push(f);
      }
      $('i', barra).style.width = (100 * (feitas + puladas + faltando.length) / l.length) + '%';
    }
    // XML do Rekordbox e uma playlist por pasta, so com o que esta no pendrive
    const no = l.filter((f) => !faltando.includes(f));
    const base = (caminhoUsb.value.trim() || '/Volumes/' + usb.name) + '/GIGANTERA_DJ';
    try {
      const { xml, porPasta } = playlistsDe(no, base);
      const gravar = async (nome, txt) => { const w = await (await raiz.getFileHandle(nome, { create: true })).createWritable(); await w.write(txt); await w.close(); };
      await gravar('rekordbox.xml', xml);
      for (const [p, fs] of porPasta) await gravar(nomeDeArquivo(pastaNome(p)) + '.m3u8', m3u(fs.map(paraExportar), '.'));
      if (faltando.length) await gravar('faltando.csv', csv(faltando.map(paraExportar), ['#', 'Título', 'Artista', 'BPM', 'Camelot', 'Tom', 'Energia', 'Duração', 'Qualidade', 'LUFS', 'Arquivo']));
    } catch { /* o principal ja foi */ }
    rodando = false; mudou();
    btnIr.textContent = 'Copiar para o pendrive'; atualizar();
    const s = Math.round((performance.now() - t0) / 1000);
    estadoTxt.textContent = (cancelado ? 'Parado. ' : 'Pronto. ') + `${feitas} copiadas, ${puladas} já estavam lá` + (faltando.length ? `, ${faltando.length} sem arquivo (lista em faltando.csv)` : '') + ` · ${(bytes / 1e6).toFixed(0)} MB em ${s} s.`;
    $('.depois', d).hidden = false;
  });
  d.replaceChildren(h('form', { method: 'dialog', class: 'edicao-form' },
    h('div', { class: 'edicao-topo' }, h('h2', { texto: 'Montar pendrive' }), h('button', { type: 'button', class: 'redondo leve', 'aria-label': 'Fechar', texto: '✕', onclick: () => { cancelado = true; d.close(); } })),
    temFsa ? null : h('div', { class: 'colar' }, h('p', { texto: 'Este navegador não grava em pastas. Para copiar as faixas, abra o estúdio no Chrome ou no Edge do computador. Aqui dá para baixar o XML e as playlists.' })),
    h('h3', { texto: '1. O que vai' }), escopo, escolhaPastas, resumo,
    h('h3', { texto: '2. De onde e para onde' }),
    h('div', { class: 'barra' }, btnOrigem, btnUsb),
    h('label', { class: 'campo' }, h('span', { texto: 'Caminho do pendrive no computador (para o Rekordbox achar os arquivos)' }), caminhoUsb),
    h('h3', { texto: '3. Copiar' }),
    h('div', { class: 'barra' }, btnIr, btnXml), barra, estadoTxt,
    h('div', { class: 'depois colar', hidden: true },
      h('p', {}, h('strong', { texto: 'Para tocar nos CDJs:' })),
      h('ol', {},
        h('li', { texto: 'No Rekordbox, abra Preferências > Avançado > Banco de dados e aponte o “rekordbox xml” para GIGANTERA_DJ/rekordbox.xml do pendrive.' }),
        h('li', { texto: 'Na barra lateral, em rekordbox xml, importe a playlist Gigantera.' }),
        h('li', { texto: 'Arraste a playlist para o pendrive (Dispositivos) para exportar. Os cues de intro, drop e outro vão junto.' })))));
  if (!temFsa) { btnOrigem.hidden = true; btnUsb.hidden = true; btnIr.hidden = true; }
  atualizar();
  d.showModal();
}

// ---------- casca ----------
function casca() {
  document.title = 'Meu set · Gigantera';
  // os estilos da tela de codigo saem: o set usa curadoria.css + meu-set.css
  for (const st of $$('head style')) st.remove();
  for (const href of ['/dj/curadoria.css', '/dj/estudio/meu-set.css']) document.head.append(h('link', { rel: 'stylesheet', href }));
  document.body.className = 'meu-set';
  document.body.replaceChildren(
    h('header', { class: 'topo' },
      h('a', { class: 'marca', href: '/dj/', 'aria-label': 'Estúdio público' }, h('span', { texto: 'GIGANTERA' })),
      h('span', { class: 'marca-sub', texto: 'MEU SET' }),
      h('span', { id: 'status', class: 'status', role: 'status', 'aria-live': 'polite' }),
      h('div', { class: 'topo-acoes' },
        h('button', { type: 'button', class: 'btn primario', id: 'btnPendrive', texto: 'Montar pendrive' }),
        h('button', { type: 'button', class: 'btn', id: 'btnMais', 'aria-haspopup': 'menu', texto: 'Mais' }))),
    h('main', { id: 'conteudo' },
      h('div', { class: 'ferramentas' },
        h('div', { class: 'busca' }, h('label', { class: 'so-leitor', for: 'q', texto: 'Buscar no set' }), h('input', { id: 'q', type: 'search', placeholder: 'Buscar artista, faixa, tom…', autocomplete: 'off' })),
        h('label', { class: 'selecao' }, h('span', { texto: 'Ordem' }), h('select', { id: 'ordem' },
          ...[['pasta', 'Pasta'], ['artista', 'Artista'], ['bpm', 'BPM'], ['camelot', 'Tom (Camelot)'], ['nota', 'Nota'], ['novas', 'Adicionadas']].map(([v, r]) => h('option', { value: v, texto: r })))),
        h('label', { class: 'btn' }, '＋ Adicionar faixas', h('input', { id: 'arquivos', type: 'file', multiple: true, accept: 'audio/*,.mp3,.wav,.aif,.aiff,.flac,.m4a', class: 'so-leitor' }))),
      h('div', { class: 'chips rolagem', id: 'pastas' }),
      h('p', { class: 'contagem' }, h('span', { id: 'conta' }), ' · pasta da curadoria: ', h('button', { type: 'button', class: 'btn-texto', id: 'origemNome', onclick: escolherOrigem })),
      h('p', { class: 'nota', id: 'progresso', hidden: true }),
      h('div', { class: 'cabeca-lista', 'aria-hidden': 'true' }, h('span'), h('span'), h('span', { texto: 'Faixa' }), h('span', { class: 'col pasta', texto: 'Pasta' }), h('span', { class: 'col num', texto: 'BPM' }), h('span', { class: 'col num', texto: 'Tom' }), h('span', { texto: 'Nota' })),
      h('ol', { class: 'lista set', id: 'lista' }),
      h('div', { class: 'mais' }, h('button', { type: 'button', class: 'btn', id: 'maisLinhas', texto: 'Mostrar mais', hidden: true }))),
    h('div', { class: 'barra-sel', id: 'barraSel', hidden: true },
      h('strong', { id: 'nSel' }),
      h('select', { id: 'moverPara', 'aria-label': 'Mover para a pasta' }),
      h('button', { type: 'button', class: 'btn', id: 'selPendrive', texto: 'Pendrive com estas' }),
      h('button', { type: 'button', class: 'btn-texto perigo', id: 'selRemover', texto: 'Tirar do set' }),
      h('button', { type: 'button', class: 'btn-texto', id: 'selLimpar', texto: 'Limpar' })),
    h('dialog', { id: 'edicao', class: 'gaveta' }),
    h('dialog', { id: 'pendrive', class: 'gaveta larga' }),
    h('div', { class: 'avisos', id: 'avisos', role: 'status', 'aria-live': 'polite' }),
    h('input', { type: 'file', id: 'backupArq', accept: '.gdjset', hidden: true }));

  let tq = null;
  $('#q').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { E.filtro.q = e.target.value.trim(); renderLista(); }, 120); });
  $('#ordem').addEventListener('change', (e) => { E.filtro.ordem = e.target.value; renderLista(); });
  $('#arquivos').addEventListener('change', (e) => { adicionar(e.target.files); e.target.value = ''; });
  $('#maisLinhas').addEventListener('click', () => { pagina++; renderLista(true); });
  $('#btnPendrive').addEventListener('click', montarPendrive);
  $('#selPendrive').addEventListener('click', montarPendrive);
  $('#selRemover').addEventListener('click', () => { if (confirm(`Tirar ${E.selecao.size} faixas do set?`)) remover([...E.selecao]); });
  $('#selLimpar').addEventListener('click', () => { E.selecao.clear(); renderLista(); renderSelecao(); });
  $('#moverPara').addEventListener('change', (e) => { if (e.target.value) mover([...E.selecao], e.target.value); e.target.value = ''; });
  $('#backupArq').addEventListener('change', (e) => { if (e.target.files[0]) restaurarBackup(e.target.files[0]); e.target.value = ''; });
  $('#btnMais').addEventListener('click', (e) => menuMais(e.currentTarget));
  // arrastar arquivos para a pagina adiciona ao set
  document.addEventListener('dragover', (e) => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); document.body.classList.add('soltando'); } });
  document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('soltando'); });
  document.addEventListener('drop', (e) => { if (e.dataTransfer?.files?.length) { e.preventDefault(); document.body.classList.remove('soltando'); adicionar(e.dataTransfer.files); } });
  document.addEventListener('keydown', (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey || $('dialog[open]')) return;
    if (e.key === '/') { e.preventDefault(); $('#q').focus(); }
    if (e.key === ' ' && tocandoId) { e.preventDefault(); if (audio.paused) audio.play().catch(() => {}); else audio.pause(); }
  });
}
let menu = null;
function menuMais(ancora) {
  if (menu) { menu.remove(); menu = null; return; }
  const item = (t, fn) => h('button', { type: 'button', role: 'menuitem', texto: t, onclick: () => { menu.remove(); menu = null; fn(); } });
  menu = h('div', { class: 'menu', role: 'menu' },
    item('Baixar backup cifrado', baixarBackup),
    item('Restaurar backup…', () => $('#backupArq').click()),
    h('hr'),
    item('Baixar planilha do set', () => baixar(csv(E.faixas.map(paraExportar), ['#', 'Título', 'Artista', 'BPM', 'Camelot', 'Tom', 'Energia', 'Duração', 'Qualidade', 'LUFS', 'Arquivo']), 'meu-set.csv', 'text/csv;charset=utf-8')),
    item('Baixar XML do Rekordbox (pasta da curadoria)', () => baixar(rekordboxXml(E.faixas.map(paraExportar), 'Gigantera', '/Volumes/PLM_SSD_01/Musica/Curadoria_Preparada', { entrada: 'Intro', drop: 'Drop', saida: 'Outro' }), 'rekordbox-curadoria.xml', 'application/xml')),
    h('hr'),
    item('Escolher pasta da curadoria', escolherOrigem),
    item('Voltar ao set publicado (descarta edições)', async () => {
      if (!confirm('Descartar todas as edições deste aparelho e voltar ao set publicado? Baixe um backup antes, se quiser guardar.')) return;
      await bd('apagar', 'edicoes:' + E.sal); location.reload();
    }),
    item('Sair e esquecer este aparelho', () => { location.href = '/dj/estudio/?sair'; }));
  document.body.append(menu);
  const r = ancora.getBoundingClientRect();
  menu.style.top = r.bottom + 6 + 'px';
  menu.style.left = Math.max(8, Math.min(window.innerWidth - menu.offsetWidth - 8, r.right - menu.offsetWidth)) + 'px';
  menu.querySelector('button').focus();
  setTimeout(() => document.addEventListener('pointerdown', function f(e) { if (menu && !menu.contains(e.target)) { menu.remove(); menu = null; } document.removeEventListener('pointerdown', f, true); }, true));
}

// ---------- inicio ----------
export async function iniciar(dados, chave, sal) {
  E.chave = chave; E.sal = sal; E.base = dados.gerado;
  const publicadas = (dados.faixas || []).map(daManifesto);
  let novasDoPipeline = 0;
  const salvo = await bd('ler', 'edicoes:' + sal);
  if (salvo) {
    try {
      const o = await decifrar(chave, salvo);
      E.faixas = o.faixas; E.removidas = new Set(o.removidas || []);
      // o pipeline publicou faixas novas depois das edicoes: entram, a nao ser que tenham sido tiradas
      if (o.base !== dados.gerado) {
        const tem = new Set(E.faixas.map((f) => f.id));
        for (const f of publicadas) if (!tem.has(f.id) && !E.removidas.has(f.id)) { E.faixas.push(f); novasDoPipeline++; }
        E.base = dados.gerado;
      }
    } catch { E.faixas = publicadas; }
  } else E.faixas = publicadas;
  E.origem = await bd('ler', 'origem');
  casca();
  tudo();
  status(salvo ? 'Edições deste aparelho carregadas' : 'Set publicado em ' + new Date(dados.gerado).toLocaleDateString('pt-BR'));
  if (novasDoPipeline) { aviso(`${novasDoPipeline} faixas novas do pipeline entraram no set.`); mudou(); }
  window.__meuSet = E;
}
