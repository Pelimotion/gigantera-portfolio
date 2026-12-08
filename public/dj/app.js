// Gigantera DJ: biblioteca, analise, o que combina, set e exportacao. Tudo no aparelho de quem usa.
import { TEXTOS } from './textos.js';
import { TONS, tomDeCamelot, transicao, relacaoTom, VERSAO_MOTOR } from './motor.js';
import { lerTags } from './tags.js';
import { rekordboxXml, m3u, csv, texto, tempo, baixar, nomeDeArquivo } from './exportar.js';

/* ================================================================== utilidades */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pausa = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const EXT_AUDIO = /\.(mp3|wav|wave|aif|aiff|flac|m4a|aac|ogg|oga|opus|alac|mp4)$/i;
const ehIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const temPasta = !ehIOS && ('showDirectoryPicker' in window || 'webkitdirectory' in document.createElement('input'));
const memoriaBaixa = (navigator.deviceMemory || 8) <= 2;

/* ================================================================== idioma */

let idioma = (() => {
  try { const s = localStorage.getItem('gdj.idioma'); if (s === 'pt' || s === 'en') return s; } catch { /* sem storage */ }
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'pt') return q;
  return /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en';
})();
function t(k, v) {
  let s = (TEXTOS[idioma] && TEXTOS[idioma][k]) ?? TEXTOS.pt[k] ?? k;
  if (v && typeof s === 'string') s = s.replace(/\{(\w+)\}/g, (_, x) => (v[x] ?? ''));
  return s;
}
function aplicarIdioma() {
  document.documentElement.lang = idioma === 'pt' ? 'pt-BR' : 'en';
  document.title = t('doc.titulo');
  $$('[data-t]').forEach((el) => { const v = t(el.dataset.t); if (typeof v === 'string') el.textContent = v; });
  $$('[data-t-ph]').forEach((el) => { el.placeholder = t(el.dataset.tPh); });
  $$('[data-t-label]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.tLabel)); });
  $('#btnIdioma').lang = idioma === 'pt' ? 'en' : 'pt';
  $('.pular').textContent = t('pular');
  montarAjuda();
}

/* ================================================================== banco (IndexedDB) */

const banco = (() => {
  let db = null, falhou = false;
  const abrir = () => new Promise((ok) => {
    if (db || falhou) return ok(db);
    try {
      const r = indexedDB.open('gigantera-dj', 1);
      r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('faixas')) d.createObjectStore('faixas', { keyPath: 'id' }); if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta'); };
      r.onsuccess = () => { db = r.result; db.onversionchange = () => db.close(); ok(db); };
      r.onerror = r.onblocked = () => { falhou = true; ok(null); };
    } catch { falhou = true; ok(null); }
  });
  const op = async (loja, modo, f) => {
    const d = await abrir(); if (!d) return null;
    return new Promise((ok) => {
      try {
        const tx = d.transaction(loja, modo), st = tx.objectStore(loja); let res = null;
        const r = f(st); if (r) r.onsuccess = () => { res = r.result; };
        tx.oncomplete = () => ok(res); tx.onerror = tx.onabort = () => ok(null);
      } catch { ok(null); }
    });
  };
  return {
    abrir, get falhou() { return falhou; },
    todas: () => op('faixas', 'readonly', (s) => s.getAll()),
    gravar: (f) => op('faixas', 'readwrite', (s) => s.put(paraGravar(f))),
    apagar: (id) => op('faixas', 'readwrite', (s) => s.delete(id)),
    limpar: () => Promise.all([op('faixas', 'readwrite', (s) => s.clear()), op('meta', 'readwrite', (s) => s.clear())]),
    ler: (k) => op('meta', 'readonly', (s) => s.get(k)),
    escrever: (k, v) => op('meta', 'readwrite', (s) => s.put(v, k))
  };
})();
function paraGravar(f) { const c = { ...f }; delete c.capaUrl; if (c.estado === 'analisando') c.estado = 'fila'; return c; }
const gravarDepois = (() => {
  const sujos = new Set(); let tm = null;
  return (f) => { sujos.add(f.id); clearTimeout(tm); tm = setTimeout(() => { for (const id of sujos) { const x = estado.faixas.get(id); if (x) banco.gravar(x); } sujos.clear(); }, 400); };
})();
const gravarSet = () => banco.escrever('set', { ids: estado.set, nome: estado.nomeSet });

/* ================================================================== estado */

const estado = {
  faixas: new Map(),      // id -> faixa
  arquivos: new Map(),    // id -> File (so nesta sessao)
  sel: null,
  set: [],
  nomeSet: '',
  busca: '',
  ordenar: 'chegada',
  soCombina: false,
  aba: 'faixa',
  fila: [],
  pausado: false,
  rodando: false,
  feitas: 0, totalLote: 0,
  base: '',
  pastas: [],             // FileSystemDirectoryHandle salvos (Chromium)
  tocando: null
};
const pronta = (f) => f && f.estado === 'pronta' && f.bpm > 0 && f.camelot;
const idDe = (file) => `${file.name}|${file.size}|${file.lastModified}`;

/* ================================================================== analise */

let worker = null, workerOk = null, seq = 0;
const pendentes = new Map();
function iniciarWorker() {
  return new Promise((ok) => {
    if (workerOk === false) return ok(null);
    if (worker && workerOk) return ok(worker);
    try {
      const w = new Worker(new URL('./analise.worker.js', import.meta.url), { type: 'module' });
      const tm = setTimeout(() => { workerOk = false; try { w.terminate(); } catch { /* */ } ok(null); }, 6000);
      w.onmessage = (e) => {
        const d = e.data || {};
        if (d.pronto) { clearTimeout(tm); worker = w; workerOk = true; return ok(w); }
        const p = pendentes.get(d.id); if (!p) return;
        pendentes.delete(d.id);
        d.ok ? p.ok(d.r) : p.falha(new Error(d.erro));
      };
      w.onerror = (e) => {
        e.preventDefault?.();
        clearTimeout(tm);
        for (const p of pendentes.values()) p.falha(new Error('memoria'));
        pendentes.clear();
        if (worker === w) worker = null;
        if (workerOk === null) workerOk = false; // nunca subiu: usa a pagina
        ok(null);
      };
    } catch { workerOk = false; ok(null); }
  });
}
async function rodarMotor(mono, sr, op) {
  const w = await iniciarWorker();
  if (!w) { const m = await import('./motor.js'); await pausa(30); return m.analisar(mono, sr, op); }
  return new Promise((ok, falha) => {
    const id = ++seq;
    const tm = setTimeout(() => { pendentes.delete(id); try { w.terminate(); } catch { /* */ } worker = null; falha(new Error('tempo')); }, 150000);
    pendentes.set(id, { ok: (r) => { clearTimeout(tm); ok(r); }, falha: (e) => { clearTimeout(tm); falha(e); } });
    w.postMessage({ id, mono, sr, op }, [mono.buffer]);
  });
}

let ctxDecodificar = null;
function decodificar(buf) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!C) return Promise.reject(new Error('formato'));
  if (!ctxDecodificar) ctxDecodificar = new C(1, 44100, 44100);
  return new Promise((ok, falha) => {
    let feito = false;
    const fim = (f) => (x) => { if (!feito) { feito = true; f(x); } };
    try { const p = ctxDecodificar.decodeAudioData(buf, fim(ok), fim(() => falha(new Error('formato')))); if (p && p.then) p.then(fim(ok), fim(() => falha(new Error('formato')))); }
    catch { fim(falha)(new Error('formato')); }
  });
}

function limiteDeTamanho(ext) {
  const comprimido = /^(mp3|m4a|aac|ogg|oga|opus|mp4)$/i.test(ext);
  const mb = comprimido ? 60 : 320;
  return (memoriaBaixa ? mb / 2 : mb) * 1048576;
}

async function analisarArquivo(file, f) {
  if (file.size > limiteDeTamanho(f.extensao)) throw new Error('grande');
  let buf;
  try { buf = await file.arrayBuffer(); } catch { throw new Error('leitura'); }
  // tags completas (MP4 guarda tudo no fim do arquivo)
  if (!f.tagsCompletas) { aplicarTags(f, lerTags(new Uint8Array(buf), file.name)); f.tagsCompletas = true; }
  const audio = await decodificar(buf);
  buf = null;
  const dur = audio.duration;
  if (dur < 4) throw new Error('curta');
  if (dur > (memoriaBaixa ? 15 : 30) * 60) throw new Error('grande');
  const n = audio.length, ch = audio.numberOfChannels, mono = new Float32Array(n);
  let pico = 0;
  for (let c = 0; c < ch; c++) {
    const d = audio.getChannelData(c);
    for (let i = 0; i < n; i++) { const v = d[i]; mono[i] += v / ch; const a = v < 0 ? -v : v; if (a > pico) pico = a; }
  }
  return rodarMotor(mono, audio.sampleRate, { extensao: f.extensao, pico: Math.round(20 * Math.log10(pico || 1e-9) * 10) / 10, bpmEscrito: f.bpmEscrito || null });
}

function classificarErro(e) {
  const m = String((e && (e.message || e.name)) || '');
  if (/grande|curta|formato|tempo|memoria|leitura/.test(m)) return m.match(/grande|curta|formato|tempo|memoria|leitura/)[0];
  if (/EncodingError|decode|Unable/i.test(m)) return 'formato';
  if (/RangeError|allocation|memory|Array buffer/i.test(m)) return 'memoria';
  return 'outro';
}

async function processarFila() {
  if (estado.rodando) return;
  estado.rodando = true;
  try {
    while (estado.fila.length && !estado.pausado) {
      const id = estado.fila.shift();
      const f = estado.faixas.get(id), file = estado.arquivos.get(id);
      if (!f || !file) continue;
      f.estado = 'analisando'; atualizarLinha(id); atualizarProgresso();
      const t0 = performance.now();
      try {
        const r = await analisarArquivo(file, f);
        const editado = f.editado || {};
        Object.assign(f, r, { estado: 'pronta', erro: null });
        f.bpmMotor = r.bpm; f.camelotMotor = r.camelot;
        if (editado.bpm) f.bpm = editado.bpm;
        if (editado.camelot) { const k = tomDeCamelot(editado.camelot); if (k) { f.camelot = k.camelot; f.tom = k.nome; } }
      } catch (e) {
        f.estado = 'erro'; f.erro = classificarErro(e);
        if (f.erro === 'memoria') await pausa(400);
      }
      estado.feitas++;
      estado.tempos = (estado.tempos || []).concat(performance.now() - t0).slice(-12);
      banco.gravar(f);
      atualizarLinha(id); atualizarProgresso();
      if (estado.sel === id || (estado.sel && f.estado === 'pronta')) agendarDetalhe();
      if (estado.set.includes(id)) agendarSet();
      if (estado.ordenar !== 'chegada' || estado.busca) agendarLista();
      await pausa(16);
    }
  } finally {
    estado.rodando = false;
    if (!estado.fila.length) { estado.feitas = 0; estado.totalLote = 0; }
    atualizarProgresso();
  }
}
function enfileirar(ids) {
  for (const id of ids) if (!estado.fila.includes(id)) { estado.fila.push(id); estado.totalLote++; }
  atualizarProgresso();
  processarFila();
}

/* ================================================================== adicionar arquivos */

function aplicarTags(f, tg) {
  if (tg.titulo && (!f.titulo || f.tituloDoNome)) { f.titulo = tg.titulo; f.tituloDoNome = false; }
  if (tg.artista && !f.artista) f.artista = tg.artista;
  for (const k of ['album', 'genero', 'ano']) if (tg[k] && !f[k]) f[k] = tg[k];
  if (tg.bpm) f.bpmEscrito = tg.bpm;
  if (tg.capa && !f.capa) { try { f.capa = new Blob([tg.capa.dados], { type: tg.capa.mime }); } catch { /* */ } }
}

async function adicionarArquivos(lista, origem = 'arquivos') {
  const arquivos = Array.from(lista || []);
  const audio = arquivos.filter((a) => EXT_AUDIO.test(a.name) || /^audio\//.test(a.type));
  const ignorados = arquivos.length - audio.length;
  if (!audio.length) { avisar(arquivos.length ? t('add.ignorados', { n: ignorados }) : t('add.nada')); return; }
  let novas = 0, repetidas = 0, reconectadas = 0;
  const paraAnalisar = [];
  for (const [i, file] of audio.entries()) {
    const id = idDe(file);
    const ja = estado.faixas.get(id);
    estado.arquivos.set(id, file);
    if (ja) {
      if (ja.estado !== 'pronta' || (ja.motor || 0) < VERSAO_MOTOR) { ja.estado = 'fila'; paraAnalisar.push(id); }
      if (ja.semArquivo) { ja.semArquivo = false; reconectadas++; } else repetidas++;
      if (file.webkitRelativePath || file.caminho) ja.caminho = file.caminho || file.webkitRelativePath;
      atualizarLinha(id);
      continue;
    }
    const ext = (file.name.match(/\.([a-z0-9]+)$/i) || [, ''])[1].toLowerCase();
    const f = { id, nome: file.name, caminho: file.caminho || file.webkitRelativePath || file.name, extensao: ext, tamanho: file.size, adicionada: Date.now() + i / 1000, estado: 'fila', tituloDoNome: true };
    try { aplicarTags(f, lerTags(new Uint8Array(await file.slice(0, 1048576).arrayBuffer()), file.name)); } catch { aplicarTags(f, lerTags(new Uint8Array(0), file.name)); }
    if (f.extensao === 'm4a' || f.extensao === 'mp4' || f.extensao === 'aac') f.tagsCompletas = false; else f.tagsCompletas = true;
    estado.faixas.set(id, f);
    banco.gravar(f);
    paraAnalisar.push(id);
    novas++;
    if (i % 50 === 49) { mostrarMesa(); renderizarLista(); await pausa(0); }
  }
  marcarRepetidas();
  mostrarMesa();
  renderizarLista();
  const msgs = [];
  if (novas) msgs.push(novas === 1 ? t('add.um') : t('add.ok', { n: novas }));
  if (reconectadas) msgs.push(t('add.reconectados', { n: reconectadas }));
  if (repetidas) msgs.push(t('add.repetidos', { n: repetidas }));
  if (ignorados) msgs.push(t('add.ignorados', { n: ignorados }));
  if (msgs.length) avisar(msgs.join(' '));
  if (!estado.sel && novas) selecionar(paraAnalisar[0], { semFoco: true, semAbrir: true });
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch { /* */ }
  enfileirar(paraAnalisar);
  if (origem === 'exemplo') { estado.ordenar = 'chegada'; }
}

async function lerPastaHandle(dir, caminho = '', saida = [], prof = 0) {
  if (prof > 8 || saida.length > 8000) return saida;
  for await (const [nome, h] of dir.entries()) {
    if (nome.startsWith('.')) continue;
    if (h.kind === 'file') { if (EXT_AUDIO.test(nome)) { try { const f = await h.getFile(); f.caminho = caminho + dir.name + '/' + nome; saida.push(f); } catch { /* sem permissao */ } } }
    else await lerPastaHandle(h, caminho + dir.name + '/', saida, prof + 1);
  }
  return saida;
}
async function escolherPasta() {
  if ('showDirectoryPicker' in window) {
    let dir;
    try { dir = await window.showDirectoryPicker({ id: 'gigantera-dj', mode: 'read' }); } catch (e) { if (e && e.name === 'AbortError') return; return $('#entradaPasta').click(); }
    avisar('…');
    const arquivos = await lerPastaHandle(dir);
    estado.pastas = [dir, ...estado.pastas.filter((d) => d.name !== dir.name)].slice(0, 6);
    banco.escrever('pastas', estado.pastas).catch?.(() => {});
    adicionarArquivos(arquivos, 'pasta');
  } else $('#entradaPasta').click();
}
async function reconectarPastas() {
  let arquivos = [];
  for (const d of estado.pastas) {
    try {
      let p = await d.queryPermission({ mode: 'read' });
      if (p !== 'granted') p = await d.requestPermission({ mode: 'read' });
      if (p === 'granted') arquivos = arquivos.concat(await lerPastaHandle(d));
    } catch { /* pasta sumiu */ }
  }
  if (arquivos.length) adicionarArquivos(arquivos, 'reconectar');
  else avisar(t('add.nada'));
}

async function arquivosDoArraste(dt) {
  const itens = Array.from(dt.items || []).filter((i) => i.kind === 'file');
  const entradas = itens.map((i) => (i.webkitGetAsEntry ? i.webkitGetAsEntry() : null));
  if (!entradas.some((e) => e && e.isDirectory)) return Array.from(dt.files || []);
  const saida = [];
  const lerEntrada = (e, prof = 0) => new Promise((ok) => {
    if (!e || prof > 8 || saida.length > 8000) return ok();
    if (e.isFile) return e.file((f) => { f.caminho = e.fullPath.replace(/^\//, ''); saida.push(f); ok(); }, () => ok());
    const leitor = e.createReader(), todas = [];
    const ler = () => leitor.readEntries(async (lote) => {
      if (!lote.length) { for (const x of todas) await lerEntrada(x, prof + 1); return ok(); }
      todas.push(...lote); ler();
    }, () => ok());
    ler();
  });
  for (const e of entradas) await lerEntrada(e);
  return saida;
}

/* ================================================================== lista */

let tmLista = null, tmDetalhe = null, tmSet = null;
const agendarLista = () => { clearTimeout(tmLista); tmLista = setTimeout(renderizarLista, 120); };
const agendarDetalhe = () => { clearTimeout(tmDetalhe); tmDetalhe = setTimeout(renderizarDetalhe, 150); };
const agendarSet = () => { clearTimeout(tmSet); tmSet = setTimeout(renderizarSet, 150); };

function corDoTom(c) {
  const k = tomDeCamelot(c); if (!k) return null;
  const n = parseInt(c, 10), h = (n * 30 + 125) % 360;
  return { h, menor: k.menor };
}
function pilulaTom(f, extra = '') {
  if (!f.camelot) return f.estado === 'fila' || f.estado === 'analisando' ? `<span class="tom esqueleto ${extra}" aria-hidden="true"></span>` : `<span class="tom vazio ${extra}">·</span>`;
  const c = corDoTom(f.camelot);
  return `<span class="tom ${extra}" style="--h:${c.h}" title="${esc(f.tom || '')}">${esc(f.camelot)}${f.confTom < 0.4 && !(f.editado && f.editado.camelot) ? '<i aria-hidden="true">?</i>' : ''}</span>`;
}
function barraEnergia(e) {
  if (!e) return '<span class="energia vazia" aria-hidden="true"></span>';
  return `<span class="energia" style="--e:${e}" role="img" aria-label="${t('m.energia')} ${e}/10"><i></i><b>${e}</b></span>`;
}
const fmtBpm = (b) => (b > 0 ? (Math.round(b * 10) / 10).toLocaleString(idioma === 'pt' ? 'pt-BR' : 'en', { maximumFractionDigits: 1 }) : '');

function filtradas() {
  const sel = estado.faixas.get(estado.sel);
  const q = norm(estado.busca).trim();
  let l = Array.from(estado.faixas.values());
  if (q) {
    const termos = q.split(/\s+/);
    l = l.filter((f) => {
      const alvo = norm(`${f.titulo} ${f.artista} ${f.album || ''} ${f.genero || ''} ${f.nome} ${f.camelot || ''} ${f.tom || ''}`);
      return termos.every((x) => {
        if (/^\d{2,3}([.,]\d)?$/.test(x)) { const b = parseFloat(x.replace(',', '.')); return f.bpm > 0 && Math.abs(f.bpm - b) <= 2; }
        if (/^\d{1,2}[ab]$/.test(x)) return norm(f.camelot) === x;
        return alvo.includes(x);
      });
    });
  }
  const comp = new Map();
  if (pronta(sel)) for (const f of l) if (f.id !== sel.id && pronta(f)) { const tr = transicao(sel, f); if (tr) comp.set(f.id, tr); }
  if (estado.soCombina && pronta(sel)) l = l.filter((f) => f.id === sel.id || (comp.get(f.id) && comp.get(f.id).s >= 0.62));
  const por = {
    chegada: (a, b) => a.adicionada - b.adicionada,
    titulo: (a, b) => norm(a.titulo).localeCompare(norm(b.titulo)),
    artista: (a, b) => norm(a.artista).localeCompare(norm(b.artista)) || norm(a.titulo).localeCompare(norm(b.titulo)),
    bpm: (a, b) => (a.bpm || 999) - (b.bpm || 999),
    tom: (a, b) => ordemTom(a.camelot) - ordemTom(b.camelot) || (a.bpm || 0) - (b.bpm || 0),
    energia: (a, b) => (b.energia || 0) - (a.energia || 0),
    combina: (a, b) => (a.id === estado.sel ? -1 : b.id === estado.sel ? 1 : (comp.get(b.id)?.s ?? -1) - (comp.get(a.id)?.s ?? -1))
  }[estado.ordenar] || ((a, b) => a.adicionada - b.adicionada);
  l.sort(por);
  return { l, comp };
}
const ordemTom = (c) => { const k = tomDeCamelot(c); return k ? parseInt(c, 10) * 2 + (k.menor ? 0 : 1) : 999; };

function htmlLinha(f, tr) {
  const nome = f.titulo || f.nome;
  const noSet = estado.set.includes(f.id);
  const tocando = estado.tocando === f.id && !$('#audio').paused;
  let estadoTxt = '';
  if (f.estado === 'fila' && !f.semArquivo) estadoTxt = `<span class="etiqueta">${t('linha.fila')}</span>`;
  else if (f.estado === 'analisando') estadoTxt = `<span class="etiqueta viva">${t('linha.analisando')}</span>`;
  else if (f.estado === 'erro') estadoTxt = `<span class="etiqueta erro" title="${esc(t('erro.' + f.erro))}">${t('linha.erro')}</span>`;
  if (f.semArquivo) estadoTxt += `<span class="etiqueta" title="${esc(t('reabrir'))}">${t('linha.semArquivo')}</span>`;
  const q = f.qualidade && /baixa|falsa/.test(f.qualidade) ? `<span class="etiqueta q-${f.qualidade}" title="${esc(t('q.' + f.qualidade + 'D', { khz: f.corte ? (f.corte / 1000).toFixed(1) : '' }))}">${t('q.' + f.qualidade)}</span>` : '';
  const rep = f.repetida ? `<span class="etiqueta" title="${esc(t('linha.repetidaDica'))}">${t('linha.repetida')}</span>` : '';
  const comb = tr ? `<span class="passagem n-${tr.nivel}" title="${esc(t('rel.' + tr.tom.tipo))}"><i aria-hidden="true"></i>${t('nivel.' + tr.nivel)}</span>` : '';
  return `<li class="linha${f.id === estado.sel ? ' sel' : ''}${noSet ? ' no-set' : ''}${tocando ? ' tocando' : ''}" data-id="${esc(f.id)}">
    <button type="button" class="tocar" data-acao="tocar" aria-label="${esc(t(tocando ? 'linha.pausar' : 'linha.tocar', { t: nome }))}">${tocando ? '❚❚' : '▶'}</button>
    <button type="button" class="info" data-acao="sel" aria-current="${f.id === estado.sel}"><strong>${esc(nome)}</strong><span>${esc(f.artista || '')}${estadoTxt}${q}${rep}${comb}</span></button>
    <span class="c-bpm">${fmtBpm(f.bpm)}</span>
    <span class="c-tom">${pilulaTom(f)}</span>
    <span class="c-energia">${barraEnergia(f.energia)}</span>
    <span class="c-tempo">${tempo(f.duracao)}</span>
    <button type="button" class="add" data-acao="set" aria-pressed="${noSet}" aria-label="${esc(t(noSet ? 'linha.tirar' : 'linha.add', { t: nome }))}">${noSet ? '✓' : '+'}</button>
  </li>`;
}

let compAtual = new Map();
function renderizarLista() {
  clearTimeout(tmLista);
  const ul = $('#lista');
  const { l, comp } = filtradas();
  compAtual = comp;
  const foco = document.activeElement && ul.contains(document.activeElement) ? { id: document.activeElement.closest('.linha')?.dataset.id, acao: document.activeElement.dataset.acao } : null;
  ul.innerHTML = l.map((f) => htmlLinha(f, comp.get(f.id))).join('');
  if (foco && foco.id) { const b = ul.querySelector(`.linha[data-id="${CSS.escape(foco.id)}"] [data-acao="${foco.acao}"]`); if (b) b.focus({ preventScroll: true }); }
  const total = estado.faixas.size;
  $('#listaVazia').hidden = !(total && !l.length);
  $('#contagem').textContent = total ? t('mesa.contagem', { n: l.length === total ? total : `${l.length} / ${total}` }) : '';
  $('#chaveCombina').hidden = !pronta(estado.faixas.get(estado.sel));
}
function atualizarLinha(id) {
  const li = $(`#lista .linha[data-id="${CSS.escape(id)}"]`);
  const f = estado.faixas.get(id);
  if (!li || !f) return;
  const tmp = document.createElement('ul');
  tmp.innerHTML = htmlLinha(f, compAtual.get(id));
  const novo = tmp.firstElementChild;
  const foco = li.contains(document.activeElement) ? document.activeElement.dataset.acao : null;
  li.replaceWith(novo);
  if (foco) novo.querySelector(`[data-acao="${foco}"]`)?.focus({ preventScroll: true });
}
function marcarRepetidas() {
  const vistos = new Map();
  for (const f of estado.faixas.values()) {
    const k = norm(f.artista) + '|' + norm(f.titulo).replace(/\s*[([].*?(original|extended|radio|mix|edit).*?[)\]]/g, '').trim();
    f.repetida = false;
    if (!norm(f.titulo)) continue;
    if (vistos.has(k)) { f.repetida = true; vistos.get(k).repetida = true; } else vistos.set(k, f);
  }
}

function atualizarProgresso() {
  const p = $('#progresso');
  const naFila = estado.fila.length + (estado.rodando ? 1 : 0);
  if (!naFila && !estado.pausado) { p.hidden = true; return; }
  p.hidden = false;
  const tot = Math.max(estado.totalLote, estado.feitas + naFila);
  if (estado.pausado) $('#progressoTexto').textContent = t('mesa.pausado', { n: estado.fila.length });
  else {
    let txt = t('mesa.analisando', { n: Math.min(tot, estado.feitas + 1), t: tot });
    const tm = estado.tempos || [];
    if (tm.length >= 3) { const min = Math.round((tm.reduce((a, b) => a + b, 0) / tm.length) * naFila / 60000); if (min >= 1) txt += ' · ' + t('mesa.resta', { m: min }); }
    $('#progressoTexto').textContent = txt;
  }
  $('#progressoBarra').style.width = (tot ? (estado.feitas / tot) * 100 : 0) + '%';
  $('#btnPausarAnalise').textContent = t(estado.pausado ? 'mesa.continuar' : 'mesa.pausar');
  if (estado.pausado && !estado.fila.length) p.hidden = true;
}

/* ================================================================== selecao e detalhe */

function selecionar(id, op = {}) {
  if (!estado.faixas.has(id)) return;
  const mudou = estado.sel !== id;
  estado.sel = id;
  $$('#lista .linha.sel').forEach((li) => { li.classList.remove('sel'); li.querySelector('.info')?.setAttribute('aria-current', 'false'); });
  const li = $(`#lista .linha[data-id="${CSS.escape(id)}"]`);
  if (li) { li.classList.add('sel'); li.querySelector('.info').setAttribute('aria-current', 'true'); if (!op.semFoco) li.scrollIntoView({ block: 'nearest' }); }
  trocarAba('faixa', { semFoco: true });
  renderizarDetalhe();
  if (mudou) { const ul = $('#lista'), topo = ul.scrollTop; renderizarLista(); ul.scrollTop = topo; if (!op.semFoco) $(`#lista .linha[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' }); }
  $('#chaveCombina').hidden = !pronta(estado.faixas.get(id));
  if (!op.semAbrir) abrirPainelCelular();
  banco.escrever('sel', id);
}

const CAMPOS_Q = (f) => t('q.' + (f.qualidade || 'indefinida') + 'D', { khz: f.corte ? (f.corte / 1000).toFixed(1) : '' });

function renderizarDetalhe() {
  clearTimeout(tmDetalhe);
  const v = $('#vistaFaixa');
  const f = estado.faixas.get(estado.sel);
  if (!f) { v.innerHTML = `<p class="vazio-painel">${t('faixa.nenhuma')}</p>`; return; }
  const tocando = estado.tocando === f.id && !$('#audio').paused;
  const ok = f.estado === 'pronta';
  const ed = f.editado || {};
  let corpo = '';
  if (f.estado === 'erro') corpo = `<p class="aviso-erro">${esc(t('erro.' + f.erro))}</p>${estado.arquivos.has(f.id) && f.erro !== 'grande' ? `<button type="button" class="btn" data-acao="reanalisar">${t('erro.tentar')}</button>` : ''}`;
  else if (!ok && f.semArquivo) corpo = `<p class="vazio-painel">${t('reabrir')}</p>`;
  else if (!ok) corpo = `<p class="analisando-painel"><span class="giro" aria-hidden="true"></span>${t(f.estado === 'analisando' ? 'linha.analisando' : 'linha.fila')}…</p>`;
  if (ok) {
    const opcoesTom = TONS.map((k) => `<option value="${k.camelot}"${k.camelot === f.camelot ? ' selected' : ''}>${k.camelot} · ${k.nome}</option>`).join('');
    corpo = `
    <div class="metricas">
      <div class="metrica m-bpm">
        <span class="rotulo">${t('m.bpm')}${f.confBpm < 0.15 && !ed.bpm ? ` <em>${t('m.incerto')}</em>` : ''}${ed.bpm ? ` <em>${t('m.ajustado')}</em>` : ''}</span>
        <label class="so-leitor" for="campoBpm">${t('bpm.editar')}</label>
        <input id="campoBpm" class="valor" inputmode="decimal" value="${fmtBpm(f.bpm)}" autocomplete="off">
        <div class="mini-acoes">
          <button type="button" class="btn mini" data-acao="bpm-metade" aria-label="${t('bpm.metadeRotulo')}">${t('bpm.metade')}</button>
          <button type="button" class="btn mini" data-acao="bpm-dobro" aria-label="${t('bpm.dobroRotulo')}">${t('bpm.dobro')}</button>
          <button type="button" class="btn mini" data-acao="bater" title="${t('bpm.baterDica')}">${t('bpm.bater')}</button>
        </div>
      </div>
      <div class="metrica m-tom">
        <span class="rotulo">${t('m.tom')}${f.confTom < 0.4 && !ed.camelot ? ` <em>${t('m.incerto')}</em>` : ''}${ed.camelot ? ` <em>${t('m.ajustado')}</em>` : ''}</span>
        <div class="tom-linha">${pilulaTom(f, 'grande')}<span class="tom-nome">${esc(f.tom || '')}</span></div>
        <label class="so-leitor" for="campoTom">${t('tom.editar')}</label>
        <select id="campoTom" class="mini-select">${opcoesTom}</select>
      </div>
      <div class="metrica"><span class="rotulo">${t('m.energia')}</span><span class="valor">${f.energia || '·'}<small>/10</small></span>${barraEnergia(f.energia).replace(/<b>\d+<\/b>/, '')}<small class="dica">${t('e.d')}</small></div>
      <div class="metrica q-${f.qualidade}"><span class="rotulo">${t('m.qualidade')}</span><span class="valor txt">${t('q.' + (f.qualidade || 'indefinida'))}</span><small class="dica">${esc(CAMPOS_Q(f))}</small></div>
      <div class="metrica"><span class="rotulo">${t('m.volume')}</span><span class="valor">${f.lufs != null ? String(f.lufs).replace('.', idioma === 'pt' ? ',' : '.') : '·'}<small> LUFS</small></span><small class="dica">${t('v.d')}</small></div>
      <div class="metrica"><span class="rotulo">${t('m.duracao')}</span><span class="valor">${tempo(f.duracao)}</span></div>
    </div>
    ${ed.bpm || ed.camelot ? `<button type="button" class="btn-texto restaurar" data-acao="restaurar">${t('m.restaurar')}</button>` : ''}
    ${htmlCombina(f)}`;
  }
  const capa = f.capa ? (f.capaUrl ||= URL.createObjectURL(f.capa)) : null;
  v.innerHTML = `
    <div class="faixa-cab">
      <div class="capa"${capa ? ` style="background-image:url('${capa}')"` : ''} aria-hidden="true">${capa ? '' : '♪'}</div>
      <div class="faixa-nome"><h2>${esc(f.titulo || f.nome)}</h2><p>${esc([f.artista, f.album].filter(Boolean).join(' · '))}</p></div>
    </div>
    ${ok && f.onda ? `<canvas class="onda" id="ondaDetalhe" role="img" aria-label="${esc(t('faixa.onda'))}" title="${esc(t('faixa.onda'))}"></canvas>` : ''}
    <div class="transporte">
      <button type="button" class="btn primario" data-acao="tocar-sel">${tocando ? '❚❚ ' + t('faixa.pausar') : '▶ ' + t('faixa.tocar')}</button>
      ${ok && f.cues && f.cues.drop != null ? `<button type="button" class="btn" data-acao="drop">${t('faixa.drop')}</button>` : ''}
      <button type="button" class="btn" data-acao="set-sel" aria-pressed="${estado.set.includes(f.id)}">${estado.set.includes(f.id) ? '✓ ' + t('set.tirar') : '+ ' + t('aba.set')}</button>
    </div>
    ${corpo}`;
  desenharOndaDetalhe();
}

function htmlCombina(f) {
  const l = [];
  for (const o of estado.faixas.values()) { if (o.id === f.id || !pronta(o)) continue; const tr = transicao(f, o); if (tr && tr.s >= 0.45) l.push({ o, tr }); }
  l.sort((a, b) => b.tr.s - a.tr.s);
  const top = l.slice(0, 8);
  const itens = top.map(({ o, tr }) => {
    const pct = tr.bpm.pct;
    const bpmTxt = Math.abs(pct) < 0.05 ? t('bpm.igual') : t('bpm.ajuste', { pct: (pct > 0 ? '+' : '') + pct.toFixed(1).replace('.', idioma === 'pt' ? ',' : '.') });
    const noSet = estado.set.includes(o.id);
    return `<li data-id="${esc(o.id)}">
      ${pilulaTom(o)}
      <button type="button" class="info" data-acao="sel"><strong>${esc(o.titulo || o.nome)}</strong><span>${esc(o.artista || '')}</span></button>
      <span class="porque"><span class="passagem n-${tr.nivel}"><i aria-hidden="true"></i>${t('nivel.' + tr.nivel)}</span><small>${t('rel.' + tr.tom.tipo)} · ${bpmTxt}${tr.bpm.dobro ? ' · ' + t('bpm.dobro2') : ''}</small></span>
      <button type="button" class="add" data-acao="set" aria-pressed="${noSet}" aria-label="${esc(t(noSet ? 'linha.tirar' : 'linha.add', { t: o.titulo || o.nome }))}">${noSet ? '✓' : '+'}</button>
    </li>`;
  }).join('');
  return `<section class="combina" aria-labelledby="combinaT">
    <div class="combina-cab"><h3 id="combinaT">${t('combina.titulo')}</h3>${rodaCamelot(f.camelot)}</div>
    ${top.length ? `<ul class="combina-lista">${itens}</ul>` : `<p class="vazio-painel">${t('combina.vazio')}</p>`}
  </section>`;
}

function rodaCamelot(atual) {
  const cx = 60, cy = 60, R = 58, r1 = 40, r0 = 22;
  const fatias = [];
  for (let n = 1; n <= 12; n++) {
    const a0 = ((n - 1) * 30 - 105) * Math.PI / 180, a1 = (n * 30 - 105) * Math.PI / 180;
    for (const [l, ri, re] of [['A', r0, r1], ['B', r1, R]]) {
      const c = `${n}${l}`, h = (n * 30 + 125) % 360, rel = atual ? relacaoTom(atual, c) : { s: 0 };
      const p = (rr, a) => `${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`;
      const d = `M${p(ri, a0)} L${p(re, a0)} A${re},${re} 0 0 1 ${p(re, a1)} L${p(ri, a1)} A${ri},${ri} 0 0 0 ${p(ri, a0)} Z`;
      const classe = c === atual ? 'atual' : rel.s >= 0.85 ? 'perto' : '';
      const am = (a0 + a1) / 2, rt = (ri + re) / 2;
      fatias.push(`<g class="fatia ${classe}" data-tom="${c}" style="--h:${h}" tabindex="-1"><path d="${d}"><title>${c} · ${tomDeCamelot(c).nome}</title></path><text x="${(cx + rt * Math.cos(am)).toFixed(1)}" y="${(cy + rt * Math.sin(am) + 2.6).toFixed(1)}">${c}</text></g>`);
    }
  }
  return `<svg class="roda" viewBox="0 0 120 120" role="img" aria-label="${esc(t('combina.roda'))}"><title>${esc(t('combina.roda'))}</title>${fatias.join('')}</svg>`;
}

/* ================================================================== onda */

function desenharOnda(canvas, f, progresso = 0, op = {}) {
  if (!canvas || !f || !f.onda) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  const { graves, medios, agudos } = f.onda, n = graves.length, meio = h / 2;
  const colunas = Math.min(n, Math.floor(w / (op.fino ? 1 : 2)));
  const bw = w / colunas;
  const camada = (arr, cor, esc2) => {
    c.fillStyle = cor;
    c.beginPath();
    for (let i = 0; i < colunas; i++) {
      const a = Math.floor(i * n / colunas), z = Math.max(a + 1, Math.floor((i + 1) * n / colunas));
      let m = 0; for (let k = a; k < z; k++) if (arr[k] > m) m = arr[k];
      const alt = Math.max(0.5, (m / 255) * meio * esc2);
      c.rect(i * bw, meio - alt, Math.max(1, bw - (op.fino ? 0 : 0.6)), alt * 2);
    }
    c.fill();
  };
  camada(graves, '#2f6fe4', 0.98);
  camada(medios, '#f2a93b', 0.78);
  camada(agudos, '#f4f3ef', 0.5);
  if (progresso > 0) {
    c.fillStyle = 'rgba(13,15,16,0.55)';
    c.fillRect(0, 0, progresso * w, h);
    c.fillStyle = '#7cf2d0';
    c.fillRect(progresso * w - 1, 0, 2, h);
  }
  if (op.cues && f.cues && f.duracao) {
    const marcas = [['entrada', 'E'], ['drop', 'D'], ['saida', 'S']];
    c.font = '600 10px system-ui, sans-serif';
    for (const [k, l] of marcas) {
      const tc = f.cues[k]; if (tc == null) continue;
      const x = (tc / f.duracao) * w;
      c.fillStyle = 'rgba(124,242,208,0.9)'; c.fillRect(x, 0, 1, h);
      c.fillRect(x, 0, 12, 12); c.fillStyle = '#0d0f10'; c.fillText(l, x + 3, 10);
    }
  }
}
function desenharOndaDetalhe() {
  const f = estado.faixas.get(estado.sel), a = $('#audio');
  const p = estado.tocando === estado.sel && a.duration ? a.currentTime / a.duration : 0;
  desenharOnda($('#ondaDetalhe'), f, p, { cues: true });
}

/* ================================================================== tocador */

let urlAtual = null;
function tocar(id, inicio) {
  const a = $('#audio'), f = estado.faixas.get(id);
  if (!f) return;
  if (estado.tocando === id && inicio == null) { if (a.paused) a.play().catch(() => {}); else a.pause(); return; }
  const file = estado.arquivos.get(id);
  if (!file) { avisar(t('reabrir')); return; }
  if (urlAtual) URL.revokeObjectURL(urlAtual);
  urlAtual = URL.createObjectURL(file);
  const anterior = estado.tocando;
  estado.tocando = id;
  a.src = urlAtual;
  const ir = () => { if (inicio != null) { try { a.currentTime = inicio; } catch { /* */ } } a.play().catch(() => {}); };
  if (inicio != null) a.addEventListener('loadedmetadata', ir, { once: true }); else ir();
  $('#tocador').hidden = false;
  document.body.classList.add('com-tocador');
  $('#tocadorTitulo').textContent = f.titulo || f.nome;
  $('#tocadorArtista').textContent = f.artista || '';
  const capa = f.capa ? (f.capaUrl ||= URL.createObjectURL(f.capa)) : null;
  $('#tocadorCapa').style.backgroundImage = capa ? `url('${capa}')` : '';
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: f.titulo || f.nome, artist: f.artista || '', album: 'Gigantera DJ', artwork: capa ? [{ src: capa }] : [] });
    } catch { /* */ }
  }
  if (anterior) atualizarLinha(anterior);
  atualizarLinha(id);
}
function vizinha(d) {
  const ids = $$('#lista .linha').map((l) => l.dataset.id);
  const i = ids.indexOf(estado.tocando ?? estado.sel);
  const id = ids[i + d];
  if (id) { tocar(id); selecionar(id, { semAbrir: true }); }
}
function irPara(seg) {
  const a = $('#audio');
  if (!estado.tocando || !isFinite(a.duration)) return;
  a.currentTime = Math.max(0, Math.min(a.duration - 0.1, seg));
}
function laçoDoTocador() {
  const a = $('#audio');
  const f = estado.faixas.get(estado.tocando);
  if (f && isFinite(a.duration) && a.duration > 0) {
    const p = a.currentTime / a.duration;
    $('#tocadorTempo').textContent = `${tempo(a.currentTime)} / ${tempo(a.duration)}`;
    const cv = $('#tocadorOnda');
    cv.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    cv.setAttribute('aria-valuetext', `${tempo(a.currentTime)} / ${tempo(a.duration)}`);
    if (f.onda) desenharOnda(cv, f, p, { fino: true });
    else { const c = cv.getContext('2d'); const w = cv.width = cv.clientWidth, h = cv.height = cv.clientHeight; c.fillStyle = '#262a2b'; c.fillRect(0, h / 2 - 2, w, 4); c.fillStyle = '#7cf2d0'; c.fillRect(0, h / 2 - 2, w * p, 4); }
    if (estado.sel === estado.tocando) desenharOndaDetalhe();
  }
  if (!a.paused) requestAnimationFrame(laçoDoTocador);
}
function aoMudarPlay() {
  const a = $('#audio');
  const parado = a.paused;
  $('#tocadorPlay').textContent = parado ? '▶' : '❚❚';
  $('#tocadorPlay').setAttribute('aria-label', t(parado ? 'faixa.tocar' : 'faixa.pausar'));
  if (estado.tocando) atualizarLinha(estado.tocando);
  if (estado.sel === estado.tocando) { const b = $('#vistaFaixa [data-acao="tocar-sel"]'); if (b) b.textContent = parado ? '▶ ' + t('faixa.tocar') : '❚❚ ' + t('faixa.pausar'); }
  if (!parado) requestAnimationFrame(laçoDoTocador); else laçoDoTocador();
}
function cliqueNaOnda(e, canvas, id) {
  const f = estado.faixas.get(id); if (!f) return;
  const r = canvas.getBoundingClientRect();
  const p = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  const dur = f.duracao || $('#audio').duration;
  if (!dur) return;
  if (estado.tocando === id) irPara(p * dur); else tocar(id, p * dur);
}

/* ================================================================== edicao */

function definirBpm(f, b) {
  if (!(b >= 40 && b <= 300)) return;
  f.bpm = Math.round(b * 100) / 100;
  f.editado = { ...(f.editado || {}), bpm: f.bpm };
  if (Math.abs(f.bpm - (f.bpmMotor || 0)) < 0.001) delete f.editado.bpm;
  gravarDepois(f); atualizarLinha(f.id); renderizarDetalhe(); agendarSet();
}
function definirTom(f, c) {
  const k = tomDeCamelot(c); if (!k) return;
  f.camelot = k.camelot; f.tom = k.nome;
  f.editado = { ...(f.editado || {}), camelot: k.camelot };
  if (k.camelot === f.camelotMotor) delete f.editado.camelot;
  gravarDepois(f); atualizarLinha(f.id); renderizarDetalhe(); agendarSet();
}
let toques = [];
function baterRitmo(f, botao) {
  const agora = performance.now();
  if (toques.length && agora - toques[toques.length - 1] > 2500) toques = [];
  toques.push(agora);
  if (toques.length > 12) toques.shift();
  if (toques.length >= 4) {
    const iv = []; for (let i = 1; i < toques.length; i++) iv.push(toques[i] - toques[i - 1]);
    iv.sort((a, b) => a - b);
    const med = iv[Math.floor(iv.length / 2)];
    const b = Math.round(60000 / med * 10) / 10;
    f.bpm = b; f.editado = { ...(f.editado || {}), bpm: b };
    gravarDepois(f); atualizarLinha(f.id);
    const campo = $('#campoBpm'); if (campo) campo.value = fmtBpm(b);
  }
  if (botao) botao.textContent = t('bpm.batendo', { n: toques.length });
  clearTimeout(baterRitmo.tm);
  baterRitmo.tm = setTimeout(() => { toques = []; renderizarDetalhe(); agendarSet(); }, 2600);
}

/* ================================================================== set */

function alternarSet(id) {
  const f = estado.faixas.get(id); if (!f) return;
  const antes = estado.set.slice();
  const i = estado.set.indexOf(id);
  if (i >= 0) { estado.set.splice(i, 1); avisar(t('set.tirada', { t: f.titulo || f.nome }), () => { estado.set = antes; depoisDoSet(); }); }
  else { estado.set.push(id); anunciar(t('set.posta', { t: f.titulo || f.nome })); }
  depoisDoSet([id]);
}
function depoisDoSet(ids) {
  gravarSet();
  if (ids) for (const id of ids) atualizarLinha(id); else renderizarLista();
  renderizarSet();
  if (estado.sel) { const b = $('#vistaFaixa [data-acao="set-sel"]'); if (b) renderizarDetalhe(); }
  const n = estado.set.length;
  $('#contadorSet').textContent = n; $('#contadorSet2').textContent = n;
}
function contarBoas(ids) {
  let ok = 0;
  for (let i = 1; i < ids.length; i++) { const tr = transicao(estado.faixas.get(ids[i - 1]), estado.faixas.get(ids[i])); if (tr && tr.s >= 0.62) ok++; }
  return ok;
}
function organizar() {
  const ids = estado.set.filter((id) => estado.faixas.has(id));
  if (ids.length < 3) return;
  const prontas = ids.filter((id) => pronta(estado.faixas.get(id))), outras = ids.filter((id) => !pronta(estado.faixas.get(id)));
  if (prontas.length < 3) return;
  const F = (id) => estado.faixas.get(id);
  const N = prontas.length;
  const e0 = F(prontas[0]).energia || 5, emax = Math.max(...prontas.map((id) => F(id).energia || 5));
  const alvo = (p) => (p < 0.75 ? e0 + (emax - e0) * (p / 0.75) : emax - (p - 0.75) * 4);
  // matriz de passagens calculada uma vez: o 2-opt so consulta
  const pos = new Map(prontas.map((id, i) => [id, i]));
  const M = prontas.map((a) => prontas.map((b) => { if (a === b) return 0; const tr = transicao(F(a), F(b)); return tr ? tr.s : 0; }));
  const custo = (a, b) => M[pos.get(a)][pos.get(b)];
  // guloso: a primeira fica, depois sempre a que melhor combina, puxando a energia para a curva
  const usado = new Set([prontas[0]]), ordem = [prontas[0]];
  while (ordem.length < N) {
    const atual = ordem[ordem.length - 1], p = ordem.length / (N - 1 || 1);
    let melhor = null, ms = -Infinity;
    for (const id of prontas) {
      if (usado.has(id)) continue;
      const s = custo(atual, id) + 0.25 * (1 - Math.abs(alvo(p) - (F(id).energia || 5)) / 9);
      if (s > ms) { ms = s; melhor = id; }
    }
    ordem.push(melhor); usado.add(melhor);
  }
  // 2-opt: desfaz cruzamentos que pioram as passagens (a primeira continua no lugar)
  const total = (o) => { let s = 0; for (let i = 1; i < o.length; i++) s += custo(o[i - 1], o[i]); return s; };
  let melhorou = true, voltas = 0, base = total(ordem);
  const limite = performance.now() + 350;
  while (melhorou && voltas++ < 40 && performance.now() < limite) {
    melhorou = false;
    for (let i = 1; i < N - 1; i++) for (let k = i + 1; k < N; k++) {
      const nova = ordem.slice(0, i).concat(ordem.slice(i, k + 1).reverse(), ordem.slice(k + 1));
      const s = total(nova);
      if (s > base + 1e-9) { ordem.splice(0, N, ...nova); base = s; melhorou = true; }
    }
  }
  const antes = estado.set.slice(), boasAntes = contarBoas(ids);
  estado.set = ordem.concat(outras);
  depoisDoSet();
  avisar(t('set.organizado', { antes: boasAntes, depois: contarBoas(estado.set) }), () => { estado.set = antes; depoisDoSet(); });
}
function mover(id, delta) {
  const i = estado.set.indexOf(id), j = i + delta;
  if (i < 0 || j < 0 || j >= estado.set.length) return;
  estado.set.splice(i, 1); estado.set.splice(j, 0, id);
  gravarSet(); renderizarSet();
  $(`#vistaSet .set-item[data-id="${CSS.escape(id)}"] .alca`)?.focus();
}

function curvaEnergia(ids) {
  const vals = ids.map((id) => estado.faixas.get(id)?.energia || null);
  if (vals.filter(Boolean).length < 2) return '';
  const w = 300, h = 56, n = vals.length;
  const x = (i) => (n === 1 ? w / 2 : 6 + i * (w - 12) / (n - 1)), y = (e) => h - 6 - ((e - 1) / 9) * (h - 12);
  const pts = vals.map((e, i) => (e ? `${x(i).toFixed(1)},${y(e).toFixed(1)}` : null)).filter(Boolean);
  const bolas = ids.map((id, i) => { const f = estado.faixas.get(id); if (!f?.energia) return ''; const c = corDoTom(f.camelot); return `<circle cx="${x(i).toFixed(1)}" cy="${y(f.energia).toFixed(1)}" r="3.4" style="--h:${c ? c.h : 160}"><title>${esc(f.titulo)}: ${f.energia}</title></circle>`; }).join('');
  return `<svg class="curva" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${esc(t('set.energia'))}"><polyline points="${pts.join(' ')}"/>${bolas}</svg>`;
}

function renderizarSet() {
  clearTimeout(tmSet);
  const v = $('#vistaSet');
  const ids = estado.set.filter((id) => estado.faixas.has(id));
  if (ids.length !== estado.set.length) { estado.set = ids; gravarSet(); }
  $('#contadorSet').textContent = ids.length; $('#contadorSet2').textContent = ids.length;
  const nome = estado.nomeSet || t('set.nomePadrao');
  if (!ids.length) {
    v.innerHTML = `<div class="set-topo"><label class="so-leitor" for="nomeSet">${t('set.nome')}</label><input id="nomeSet" class="nome-set" value="${esc(nome)}" maxlength="80"></div><p class="vazio-painel">${t('set.vazio')}</p>`;
    return;
  }
  const dur = ids.reduce((s, id) => s + (estado.faixas.get(id).duracao || 0), 0);
  const boas = contarBoas(ids);
  const itens = ids.map((id, i) => {
    const f = estado.faixas.get(id);
    let pass = '';
    if (i > 0) {
      const tr = transicao(estado.faixas.get(ids[i - 1]), f);
      if (tr) {
        const pct = tr.bpm.pct;
        pass = `<li class="set-passagem" aria-hidden="false"><span class="passagem n-${tr.nivel}"><i aria-hidden="true"></i>${t('nivel.' + tr.nivel)}</span><small>${t('rel.' + tr.tom.tipo)}${Math.abs(pct) >= 0.05 ? ' · ' + (pct > 0 ? '+' : '') + pct.toFixed(1) + '%' : ''}</small></li>`;
      }
    }
    return `${pass}<li class="set-item${estado.tocando === id ? ' tocando' : ''}" data-id="${esc(id)}">
      <button type="button" class="alca" aria-label="${esc(t('set.mover', { t: f.titulo || f.nome }))}" aria-describedby="setDica">⋮⋮</button>
      <span class="num">${i + 1}</span>
      <button type="button" class="info" data-acao="sel"><strong>${esc(f.titulo || f.nome)}</strong><span>${esc(f.artista || '')}</span></button>
      <span class="c-bpm">${fmtBpm(f.bpm)}</span>
      ${pilulaTom(f)}
      <span class="set-botoes">
        <button type="button" class="btn icone mini" data-acao="subir" aria-label="${t('set.subir')}"${i === 0 ? ' disabled' : ''}>↑</button>
        <button type="button" class="btn icone mini" data-acao="descer" aria-label="${t('set.descer')}"${i === ids.length - 1 ? ' disabled' : ''}>↓</button>
        <button type="button" class="btn icone mini" data-acao="tirar" aria-label="${t('set.tirar')}">×</button>
      </span>
    </li>`;
  }).join('');
  v.innerHTML = `
    <div class="set-topo">
      <label class="so-leitor" for="nomeSet">${t('set.nome')}</label>
      <input id="nomeSet" class="nome-set" value="${esc(nome)}" maxlength="80">
      <p class="set-resumo">${t('set.resumo', { n: ids.length, tempo: tempo(dur) })}${ids.length > 1 ? ' · ' + t('set.passagens', { ok: boas, t: ids.length - 1 }) : ''}</p>
      ${curvaEnergia(ids)}
    </div>
    <ol class="set-lista" id="setLista">${itens}</ol>
    <p class="so-leitor" id="setDica">${t('set.mover', { t: '' })}</p>
    <div class="set-acoes">
      <button type="button" class="btn" data-acao="organizar" title="${esc(t('set.organizarDica'))}"${ids.length < 3 ? ' disabled' : ''}>${t('set.organizar')}</button>
      <button type="button" class="btn primario" data-acao="exportar">${t('set.exportar')}</button>
      <button type="button" class="btn-texto perigo" data-acao="esvaziar">${t('set.limpar')}</button>
    </div>`;
}

/* arrastar para reordenar (mouse e toque) */
function ativarArraste() {
  let arr = null;
  const v = $('#vistaSet');
  v.addEventListener('pointerdown', (e) => {
    const alca = e.target.closest('.alca'); if (!alca) return;
    const li = alca.closest('.set-item');
    e.preventDefault();
    alca.setPointerCapture(e.pointerId);
    arr = { li, id: li.dataset.id, y0: e.clientY, mexeu: false };
    li.classList.add('arrastando');
  });
  v.addEventListener('pointermove', (e) => {
    if (!arr) return;
    const dy = e.clientY - arr.y0;
    if (Math.abs(dy) > 4) arr.mexeu = true;
    arr.li.style.transform = `translateY(${dy}px)`;
  });
  const soltar = (e) => {
    if (!arr) return;
    const { li, id, mexeu } = arr; arr = null;
    li.classList.remove('arrastando'); li.style.transform = '';
    if (!mexeu) return;
    const itens = $$('#setLista .set-item').filter((x) => x !== li);
    let destino = itens.length;
    for (let i = 0; i < itens.length; i++) { const r = itens[i].getBoundingClientRect(); if (e.clientY < r.top + r.height / 2) { destino = i; break; } }
    const ids = estado.set.filter((x) => x !== id);
    ids.splice(destino, 0, id);
    estado.set = ids; gravarSet(); renderizarSet();
    $(`#vistaSet .set-item[data-id="${CSS.escape(id)}"] .alca`)?.focus();
  };
  v.addEventListener('pointerup', soltar);
  v.addEventListener('pointercancel', soltar);
  v.addEventListener('keydown', (e) => {
    const alca = e.target.closest('.alca'); if (!alca) return;
    const id = alca.closest('.set-item').dataset.id;
    if (e.key === 'ArrowUp') { e.preventDefault(); mover(id, -1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); mover(id, 1); }
  });
}

/* ================================================================== exportar */

function abrirExportar() {
  const d = $('#dlgExportar');
  $('#basePasta').value = estado.base || '';
  atualizarFormato();
  abrirDialogo(d);
}
function atualizarFormato() {
  const f = $('#formatos input:checked').value;
  $('#campoPasta').hidden = !(f === 'rb' || f === 'm3u');
  $('#btnCopiar').hidden = f !== 'txt';
}
function faixasDoSet() { return estado.set.map((id) => estado.faixas.get(id)).filter(Boolean); }
function exportar() {
  const fmt = $('#formatos input:checked').value;
  estado.base = $('#basePasta').value.trim();
  banco.escrever('base', estado.base);
  const fx = faixasDoSet(), nome = estado.nomeSet || t('set.nomePadrao'), arq = nomeDeArquivo(nome);
  let ok = false, n = '';
  if (fmt === 'rb') ok = baixar(rekordboxXml(fx, nome, estado.base, { entrada: t('cue.entrada'), drop: t('cue.drop'), saida: t('cue.saida') }), n = arq + '.xml', 'application/xml');
  else if (fmt === 'm3u') ok = baixar(m3u(fx, estado.base), n = arq + '.m3u8', 'audio/x-mpegurl');
  else if (fmt === 'csv') ok = baixar(csv(fx, t('exp.cab'), idioma === 'pt' ? ';' : ','), n = arq + '.csv', 'text/csv;charset=utf-8');
  else ok = baixar(texto(fx, nome), n = arq + '.txt', 'text/plain;charset=utf-8');
  avisar(ok ? t('exp.baixado', { n }) : t('exp.falhou'));
  if (ok) $('#dlgExportar').close();
}
async function copiarTexto() {
  const s = texto(faixasDoSet(), estado.nomeSet || t('set.nomePadrao'));
  try { await navigator.clipboard.writeText(s); avisar(t('exp.copiado')); }
  catch {
    const ta = document.createElement('textarea'); ta.value = s; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); avisar(t('exp.copiado')); } catch { avisar(t('exp.falhou')); }
    ta.remove();
  }
}

/* ================================================================== avisos, dialogos, paineis */

function avisar(msg, desfazer) {
  const box = $('#avisos');
  const el = document.createElement('div');
  el.className = 'aviso';
  el.innerHTML = `<span>${esc(msg)}</span>`;
  if (desfazer) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn-texto'; b.textContent = t('desfazer');
    b.onclick = () => { desfazer(); el.remove(); };
    el.appendChild(b);
  }
  box.appendChild(el);
  while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(() => { el.classList.add('saindo'); setTimeout(() => el.remove(), 400); }, desfazer ? 7000 : 4200);
}
/** so para leitor de tela: o + ja mostra o resultado na tela */
function anunciar(msg) { const r = $('#anuncio'); r.textContent = ''; setTimeout(() => { r.textContent = msg; }, 30); }
function abrirDialogo(d) {
  try { d.showModal(); } catch { d.setAttribute('open', ''); }
}
function confirmar(titulo, textoC, sim) {
  return new Promise((ok) => {
    const d = $('#dlgConfirmar');
    $('#dlgConfirmarT').textContent = titulo; $('#dlgConfirmarTexto').textContent = textoC; $('#dlgConfirmarSim').textContent = sim;
    d.returnValue = '';
    d.addEventListener('close', () => ok(d.returnValue === 'sim'), { once: true });
    abrirDialogo(d);
  });
}
function montarAjuda() {
  const atalhos = t('atalhos').map(([k, v]) => `<tr><td><kbd>${esc(k)}</kbd></td><td>${esc(v)}</td></tr>`).join('');
  $('#ajudaCorpo').innerHTML = `${t('ajuda.html')}<h3>${t('ajuda.atalhos')}</h3><table class="atalhos">${atalhos}</table>`;
}

const celular = () => window.matchMedia('(max-width: 899px)').matches;
function abrirPainelCelular(aba) {
  if (!celular()) return;
  if (aba) trocarAba(aba, { semFoco: true });
  document.body.classList.add('painel-aberto');
  $('#navMusicas').setAttribute('aria-pressed', 'false');
  $('#navSet').setAttribute('aria-pressed', String(estado.aba === 'set'));
  setTimeout(() => $('#painel').querySelector('.vista:not([hidden])')?.focus({ preventScroll: true }), 50);
}
function fecharPainelCelular() {
  document.body.classList.remove('painel-aberto');
  $('#navMusicas').setAttribute('aria-pressed', 'true');
  $('#navSet').setAttribute('aria-pressed', 'false');
  const li = $(`#lista .linha[data-id="${CSS.escape(estado.sel || '')}"] .info`);
  if (li) li.focus({ preventScroll: true });
}
function trocarAba(aba, op = {}) {
  estado.aba = aba;
  $('#abaFaixa').setAttribute('aria-selected', String(aba === 'faixa'));
  $('#abaSet').setAttribute('aria-selected', String(aba === 'set'));
  $('#vistaFaixa').hidden = aba !== 'faixa';
  $('#vistaSet').hidden = aba !== 'set';
  if (aba === 'set') renderizarSet();
  else desenharOndaDetalhe();
  if (!op.semFoco) $(aba === 'set' ? '#abaSet' : '#abaFaixa').focus();
}
function mostrarMesa() {
  const tem = estado.faixas.size > 0;
  $('#inicio').hidden = tem;
  $('#mesa').hidden = !tem;
  $('#navBaixo').hidden = !tem;
  document.body.classList.toggle('com-mesa', tem);
}

/* ================================================================== eventos */

function ligar() {
  // escolher arquivos
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-acao="musicas"], [data-acao="pasta"]');
    if (!b) return;
    fecharMenus();
    if (b.dataset.acao === 'musicas') $('#entradaArquivos').click(); else escolherPasta();
  });
  $('#entradaArquivos').addEventListener('change', (e) => { adicionarArquivos(e.target.files); e.target.value = ''; });
  $('#entradaPasta').addEventListener('change', (e) => { adicionarArquivos(e.target.files, 'pasta'); e.target.value = ''; });
  if (!temPasta) $$('[data-so-pasta]').forEach((b) => (b.hidden = true));

  // arrastar arquivos para a pagina
  let profundidade = 0;
  const temArquivos = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');
  window.addEventListener('dragenter', (e) => { if (!temArquivos(e)) return; e.preventDefault(); profundidade++; $('#soltarTela').hidden = false; });
  window.addEventListener('dragover', (e) => { if (temArquivos(e)) e.preventDefault(); });
  window.addEventListener('dragleave', () => { profundidade = Math.max(0, profundidade - 1); if (!profundidade) $('#soltarTela').hidden = true; });
  window.addEventListener('drop', async (e) => {
    if (!temArquivos(e)) return;
    e.preventDefault(); profundidade = 0; $('#soltarTela').hidden = true;
    adicionarArquivos(await arquivosDoArraste(e.dataTransfer), 'arraste');
  });

  // exemplos
  $('#btnExemplo').addEventListener('click', async () => {
    const b = $('#btnExemplo'); b.disabled = true;
    try {
      const { gerarExemplos } = await import('./exemplos.js');
      const arquivos = await gerarExemplos((n, tt) => { b.textContent = t('ini.gerando', { n: n + 1, t: tt }); });
      await adicionarArquivos(arquivos, 'exemplo');
    } catch { avisar(t('erro.geral')); }
    finally { b.disabled = false; b.textContent = t('ini.exemplo'); }
  });

  // menus
  const menus = [['#btnAdicionar', '#menuAdicionar'], ['#btnMais', '#menuMais']];
  for (const [b, m] of menus) $(b).addEventListener('click', (e) => {
    e.stopPropagation();
    const aberto = !$(m).hidden;
    fecharMenus();
    if (!aberto) { $(m).hidden = false; $(b).setAttribute('aria-expanded', 'true'); $(m).querySelector('button:not([hidden])')?.focus(); }
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.menu')) fecharMenus(); });
  $('#btnReconectar').addEventListener('click', () => { fecharMenus(); reconectarPastas(); });
  $('#btnExportarBib').addEventListener('click', () => {
    fecharMenus();
    const { l } = filtradas();
    baixar(csv(l, t('exp.cab'), idioma === 'pt' ? ';' : ','), 'gigantera-dj-biblioteca.csv', 'text/csv;charset=utf-8');
  });
  $('#btnLimparBib').addEventListener('click', async () => {
    fecharMenus();
    if (!(await confirmar(t('limpar.titulo'), t('limpar.texto'), t('limpar.sim')))) return;
    estado.fila = []; estado.faixas.clear(); estado.arquivos.clear(); estado.set = []; estado.sel = null; estado.pastas = [];
    $('#audio').pause(); $('#audio').removeAttribute('src'); estado.tocando = null; $('#tocador').hidden = true; document.body.classList.remove('com-tocador');
    await banco.limpar();
    mostrarMesa(); renderizarLista(); renderizarDetalhe(); renderizarSet(); fecharPainelCelular();
    $('#btnReconectar').hidden = true;
    avisar(t('limpar.feito'));
  });

  // busca e ordem
  let tmBusca = null;
  $('#busca').addEventListener('input', (e) => { estado.busca = e.target.value; clearTimeout(tmBusca); tmBusca = setTimeout(renderizarLista, 90); });
  $('#btnLimparBusca').addEventListener('click', () => { $('#busca').value = ''; estado.busca = ''; estado.soCombina = false; $('#soCombina').checked = false; renderizarLista(); $('#busca').focus(); });
  $('#ordenar').addEventListener('change', (e) => { estado.ordenar = e.target.value; banco.escrever('ordenar', estado.ordenar); renderizarLista(); });
  $('#soCombina').addEventListener('change', (e) => { estado.soCombina = e.target.checked; renderizarLista(); });
  $('#btnPausarAnalise').addEventListener('click', () => { estado.pausado = !estado.pausado; atualizarProgresso(); if (!estado.pausado) processarFila(); });

  // lista
  $('#lista').addEventListener('click', (e) => {
    const b = e.target.closest('[data-acao]'); const li = e.target.closest('.linha'); if (!li) return;
    const id = li.dataset.id, a = b ? b.dataset.acao : 'sel';
    if (a === 'tocar') { tocar(id); if (estado.sel !== id) selecionar(id, { semFoco: true, semAbrir: true }); }
    else if (a === 'set') alternarSet(id);
    else selecionar(id);
  });
  $('#lista').addEventListener('dblclick', (e) => { const li = e.target.closest('.linha'); if (li && !e.target.closest('button.add,button.tocar')) tocar(li.dataset.id); });

  // painel da faixa
  $('#vistaFaixa').addEventListener('click', (e) => {
    const f = estado.faixas.get(estado.sel); if (!f) return;
    const roda = e.target.closest('.fatia');
    if (roda) { $('#busca').value = roda.dataset.tom; estado.busca = roda.dataset.tom; renderizarLista(); if (celular()) fecharPainelCelular(); return; }
    const cv = e.target.closest('#ondaDetalhe');
    if (cv) return cliqueNaOnda(e, cv, f.id);
    const b = e.target.closest('[data-acao]'); if (!b) return;
    const a = b.dataset.acao, li = b.closest('li[data-id]');
    if (li && a === 'sel') return selecionar(li.dataset.id);
    if (li && a === 'set') return alternarSet(li.dataset.id);
    if (a === 'tocar-sel') tocar(f.id);
    else if (a === 'drop') { if (f.cues?.drop != null) tocar(f.id, f.cues.drop); }
    else if (a === 'set-sel') alternarSet(f.id);
    else if (a === 'bpm-metade') definirBpm(f, f.bpm / 2);
    else if (a === 'bpm-dobro') definirBpm(f, f.bpm * 2);
    else if (a === 'bater') baterRitmo(f, b);
    else if (a === 'restaurar') { f.editado = {}; f.bpm = f.bpmMotor; const k = tomDeCamelot(f.camelotMotor); if (k) { f.camelot = k.camelot; f.tom = k.nome; } gravarDepois(f); atualizarLinha(f.id); renderizarDetalhe(); agendarSet(); }
    else if (a === 'reanalisar') { f.estado = 'fila'; f.erro = null; enfileirar([f.id]); renderizarDetalhe(); atualizarLinha(f.id); }
  });
  $('#vistaFaixa').addEventListener('change', (e) => {
    const f = estado.faixas.get(estado.sel); if (!f) return;
    if (e.target.id === 'campoBpm') { const b = parseFloat(e.target.value.replace(',', '.')); if (b >= 40 && b <= 300) definirBpm(f, b); else e.target.value = fmtBpm(f.bpm); }
    if (e.target.id === 'campoTom') definirTom(f, e.target.value);
  });
  $('#vistaFaixa').addEventListener('keydown', (e) => { if (e.target.id === 'campoBpm' && e.key === 'Enter') e.target.blur(); });

  // painel do set
  $('#vistaSet').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-acao]'); if (!b) return;
    const a = b.dataset.acao, li = b.closest('.set-item'), id = li?.dataset.id;
    if (a === 'sel' && id) { selecionar(id); }
    else if (a === 'subir') mover(id, -1);
    else if (a === 'descer') mover(id, 1);
    else if (a === 'tirar') alternarSet(id);
    else if (a === 'organizar') organizar();
    else if (a === 'exportar') abrirExportar();
    else if (a === 'esvaziar') { const antes = estado.set.slice(); estado.set = []; depoisDoSet(); avisar(t('set.limpo'), () => { estado.set = antes; depoisDoSet(); }); }
  });
  $('#vistaSet').addEventListener('dblclick', (e) => { const li = e.target.closest('.set-item'); if (li && !e.target.closest('button')) tocar(li.dataset.id); });
  $('#vistaSet').addEventListener('change', (e) => { if (e.target.id === 'nomeSet') { estado.nomeSet = e.target.value.trim().slice(0, 80); gravarSet(); } });
  ativarArraste();

  // abas e navegacao do celular
  $('#abaFaixa').addEventListener('click', () => trocarAba('faixa'));
  $('#abaSet').addEventListener('click', () => trocarAba('set'));
  $('.abas').addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); trocarAba(estado.aba === 'faixa' ? 'set' : 'faixa'); } });
  $('#btnFecharPainel').addEventListener('click', fecharPainelCelular);
  $('#navMusicas').addEventListener('click', fecharPainelCelular);
  $('#navSet').addEventListener('click', () => abrirPainelCelular('set'));

  // exportar
  $('#formatos').addEventListener('change', atualizarFormato);
  $('#btnBaixar').addEventListener('click', exportar);
  $('#btnCopiar').addEventListener('click', copiarTexto);

  // ajuda e idioma
  $('#btnAjuda').addEventListener('click', () => abrirDialogo($('#dlgAjuda')));
  $('#btnIdioma').addEventListener('click', () => {
    idioma = idioma === 'pt' ? 'en' : 'pt';
    try { localStorage.setItem('gdj.idioma', idioma); } catch { /* */ }
    aplicarIdioma(); renderizarLista(); renderizarDetalhe(); renderizarSet(); atualizarProgresso(); aoMudarPlay();
  });

  // tocador
  const a = $('#audio');
  a.addEventListener('play', aoMudarPlay); a.addEventListener('pause', aoMudarPlay); a.addEventListener('ended', aoMudarPlay);
  a.addEventListener('error', () => { if (a.getAttribute('src')) { avisar(t('erro.formato')); } });
  $('#tocadorPlay').addEventListener('click', () => { if (estado.tocando) tocar(estado.tocando); });
  $('#tocadorAnt').addEventListener('click', () => vizinha(-1));
  $('#tocadorProx').addEventListener('click', () => vizinha(1));
  try { navigator.mediaSession?.setActionHandler('nexttrack', () => vizinha(1)); navigator.mediaSession?.setActionHandler('previoustrack', () => vizinha(-1)); } catch { /* */ }
  $('#tocadorOnda').addEventListener('click', (e) => cliqueNaOnda(e, e.currentTarget, estado.tocando));
  $('#tocadorOnda').addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); irPara(a.currentTime + (e.key === 'ArrowRight' ? 10 : -10)); }
  });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', () => a.play());
      navigator.mediaSession.setActionHandler('pause', () => a.pause());
      navigator.mediaSession.setActionHandler('seekto', (d) => irPara(d.seekTime));
    } catch { /* */ }
  }
  window.addEventListener('resize', () => { desenharOndaDetalhe(); laçoDoTocador(); });

  // teclado
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const alvo = e.target, digitando = alvo.closest('input, select, textarea, [contenteditable]') || $('dialog[open]');
    if (e.key === 'Escape') { fecharMenus(); if (document.body.classList.contains('painel-aberto')) fecharPainelCelular(); return; }
    if (digitando) return;
    const naLista = alvo.closest('#lista');
    if (e.key === '/') { e.preventDefault(); $('#busca').focus(); $('#busca').select(); }
    else if (e.key === '?') { e.preventDefault(); abrirDialogo($('#dlgAjuda')); }
    else if (e.key === ' ' && !alvo.closest('button, [role="slider"]')) { e.preventDefault(); if (estado.tocando) tocar(estado.tocando); else if (estado.sel) tocar(estado.sel); }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && (naLista || alvo === document.body || alvo.id === 'principal')) {
      e.preventDefault();
      const linhas = $$('#lista .linha');
      if (!linhas.length) return;
      let i = linhas.findIndex((l) => l.dataset.id === (naLista ? alvo.closest('.linha').dataset.id : estado.sel));
      i = Math.max(0, Math.min(linhas.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
      const id = linhas[i].dataset.id;
      selecionar(id, { semAbrir: true });
      $(`#lista .linha[data-id="${CSS.escape(id)}"] .info`)?.focus();
    }
    else if (e.key === 'n' || e.key === 'N') vizinha(1);
    else if (e.key === 'p' || e.key === 'P') vizinha(-1);
    else if ((e.key === 'a' || e.key === 'A') && estado.sel) alternarSet(estado.sel);
    else if ((e.key === 'd' || e.key === 'D') && estado.sel) { const f = estado.faixas.get(estado.sel); if (f?.cues?.drop != null) tocar(f.id, f.cues.drop); }
    else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && estado.tocando && !alvo.closest('[role="tab"]')) { e.preventDefault(); irPara(a.currentTime + (e.key === 'ArrowRight' ? 10 : -10)); }
  });

  // erros inesperados: avisa uma vez, nunca derruba a pagina
  let ultimoErro = 0;
  const aoErrar = (ev) => {
    console.error('[gigantera-dj]', ev.error || ev.reason || ev.message);
    if (Date.now() - ultimoErro > 20000) { ultimoErro = Date.now(); avisar(t('erro.geral')); }
  };
  window.addEventListener('error', (ev) => { if (ev.target && ev.target !== window) return; aoErrar(ev); });
  window.addEventListener('unhandledrejection', aoErrar);
}
function fecharMenus() {
  for (const [b, m] of [['#btnAdicionar', '#menuAdicionar'], ['#btnMais', '#menuMais']]) { $(m).hidden = true; $(b).setAttribute('aria-expanded', 'false'); }
}

/* ================================================================== inicio */

async function iniciar() {
  aplicarIdioma();
  ligar();
  await banco.abrir();
  const salvas = (await banco.todas()) || [];
  for (const f of salvas) {
    if (!f || !f.id) continue;
    f.semArquivo = true;
    if (f.estado === 'analisando' || f.estado === 'fila') f.estado = 'fila';
    estado.faixas.set(f.id, f);
  }
  const s = await banco.ler('set');
  if (s && Array.isArray(s.ids)) { estado.set = s.ids.filter((id) => estado.faixas.has(id)); estado.nomeSet = s.nome || ''; }
  estado.base = (await banco.ler('base')) || '';
  const ord = await banco.ler('ordenar'); if (ord) { estado.ordenar = ord; $('#ordenar').value = ord; }
  try { const p = await banco.ler('pastas'); if (Array.isArray(p) && p.length) { estado.pastas = p; $('#btnReconectar').hidden = false; } } catch { /* */ }
  const sel = await banco.ler('sel');
  marcarRepetidas();
  mostrarMesa();
  renderizarLista();
  if (sel && estado.faixas.has(sel)) { estado.sel = sel; selecionar(sel, { semFoco: true, semAbrir: true }); } else renderizarDetalhe();
  renderizarSet();
  if (banco.falhou) avisar(t('erro.semBanco'));
  document.body.classList.add('pronto');
  window.__dj = { estado, versao: VERSAO_MOTOR };
}
iniciar();
