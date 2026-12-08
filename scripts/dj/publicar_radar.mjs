#!/usr/bin/env node
// Publica a foto publica do radar em public/dj/dados/radar.json a partir do pipeline da Curadoria Musical.
// So entra o que ja e publico na internet: downloads gratuitos achados e tracklists de sets.
// Nada do acervo pessoal (manifest_curadoria, caminhos, CDN) sai daqui.
// Uso: node scripts/dj/publicar_radar.mjs [--origem "/Volumes/PLM_SSD_01/Dev/apps/Curadoria Musical"]

import fs from 'node:fs';
import path from 'node:path';
import { separarFaixa, chave, normalizar } from '../../public/dj/inteligencia.js';

const RAIZ = path.resolve(import.meta.dirname, '../..');
const arg = (n, padrao) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : padrao; };
const ORIGEM = path.resolve(arg('--origem', '/Volumes/PLM_SSD_01/Dev/apps/Curadoria Musical'));
const RADAR = path.join(ORIGEM, 'radar_sets');
const SAIDA = path.join(RAIZ, 'public/dj/dados/radar.json');

const lerJson = (p, padrao) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return padrao; } };

// --- downloads gratuitos -------------------------------------------------------------------------
const ACESSO = {
  netlabel_master: 'direto', soundcloud_original: 'direto', hearthis_free: 'direto',
  bandcamp_nyp: 'nyp', rss_promo: 'nyp',
  hypeddit_gate: 'gate', toneden_gate: 'gate', gateway_link: 'gate',
  soundcloud_stream: 'pagina'
};
function plataforma(x, url) {
  const h = (() => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } })();
  if (/archive\.org/.test(h)) return 'Internet Archive';
  if (/bandcamp\.com/.test(h)) return 'Bandcamp';
  if (/hypeddit/.test(h)) return 'Hypeddit';
  if (/toneden/.test(h)) return 'ToneDen';
  if (/hearthis/.test(h)) return 'hearthis.at';
  if (/soundcloud/.test(h)) return 'SoundCloud';
  if (/drive\.google/.test(h)) return 'Google Drive';
  if (/dropbox/.test(h)) return 'Dropbox';
  if (/mediafire/.test(h)) return 'MediaFire';
  if (/linktr/.test(h)) return 'Linktree';
  return (x.platform || h || 'Link').replace(/\s*(Free DL|Free Gate|NYP \/ Free|\(CC Master\)|Free Link|Original DL)\s*/gi, '').trim() || h;
}
function acesso(x, url) {
  if (ACESSO[x.source_type]) return ACESSO[x.source_type];
  if (/bandcamp/.test(url)) return 'nyp';
  if (/hypeddit|toneden|gate/.test(url)) return 'gate';
  if (/archive\.org|hearthis/.test(url)) return 'direto';
  return 'link';
}
const urlValida = (u) => /^https:\/\//.test(u || '') && !/googlevideo\.com|sndcdn\.com|\/stream\b|expire=|token=/i.test(u);
function formato(x) {
  const f = String(x.format_ext || x.format_available || '').toLowerCase();
  if (/flac/.test(f)) return 'FLAC';
  if (/wav/.test(f) || /\bwav\b/i.test(x.raw_title || '')) return 'WAV';
  if (/aif/.test(f)) return 'AIFF';
  if (/mp3/.test(f)) return 'MP3';
  if (/ogg|vorbis/.test(f)) return 'OGG';
  return '';
}
function licenca(x) {
  const l = String(x.license || '');
  if (/^cc-/i.test(l)) return l.toUpperCase().replace(/^CC-/, 'CC ');
  if (/creative commons/i.test(l)) return 'Creative Commons';
  return '';
}
function artistaPadrao(x) {
  const a = String(x.artist || '').trim();
  if (!a || /^[,\s]|^(wav|mp3)$/i.test(a) || /[()[\]]/.test(a)) return '';
  // o feed as vezes tirou o "artista" de dentro do proprio titulo: ai nao vale
  if (normalizar(x.raw_title || '').startsWith(normalizar(a)) && !/ - /.test(x.raw_title || '')) return '';
  return a;
}

// canal de repost, usuario sem nome, titulo que e so propaganda
const LIXO = /free\s*(promo|download|dl)|promos?\b.*\/|\buser\d{5,}|^(untitled|track\s*\d+)$|subscribe|no copyright|feel free/i;
const SINONIMOS = { deephouse: 'deep-house', dubtechno: 'dub-techno', techhouse: 'tech-house', 'hypeddit-deep-tech': 'deep-tech', 'hypeddit-minimal-techno': 'minimal-techno', 'bandcamp-minimal': 'minimal', organichouse: 'organic-house', industrial: 'industrial-techno', 'dub-minimal': 'dub-techno' };

const feed = lerJson(path.join(RADAR, 'inflow_downloads_feed.json'), []);
const downloads = [], vistos = new Map();
let descartados = 0;
for (const x of feed) {
  const url = [x.bandcamp_url, x.download_url, x.page_url, x.preview_url].find(urlValida);
  if (!url) { descartados++; continue; }
  const f = separarFaixa(x.raw_title || `${x.artist} - ${x.title}`, artistaPadrao(x));
  if (!f.titulo || f.titulo.length < 2 || !f.artista || LIXO.test(f.artista) || LIXO.test(f.titulo)) { descartados++; continue; }
  const generos = [...new Set([x.tag, x.subgenre].filter(Boolean).map((g) => String(g).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')).map((g) => SINONIMOS[g] || g))];
  const item = {
    id: String(x.id || x.preview_hash || '').replace(/^inflow_/, '') || null,
    artista: f.artista, titulo: f.titulo, versao: f.versao || undefined,
    generos, plataforma: plataforma(x, url), acesso: acesso(x, url), url,
    pagina: urlValida(x.page_url) && x.page_url !== url ? x.page_url : undefined,
    duracao: Number(x.duration) > 30 ? Math.round(x.duration) : undefined,
    formato: formato(x) || undefined, licenca: licenca(x) || undefined,
    data: String(x.discovered_at || '').slice(0, 10) || undefined
  };
  const k = chave(item);
  const ja = vistos.get(k);
  // repetida: fica a de menor atrito
  if (ja) { if (['direto', 'nyp', 'pagina', 'gate', 'link'].indexOf(item.acesso) < ['direto', 'nyp', 'pagina', 'gate', 'link'].indexOf(ja.acesso)) Object.assign(ja, item); descartados++; continue; }
  if (!item.id) item.id = Buffer.from(k).toString('base64url').slice(0, 12);
  vistos.set(k, item);
  downloads.push(item);
}
downloads.sort((a, b) => (b.data || '').localeCompare(a.data || '') || a.artista.localeCompare(b.artista));

// --- sets escaneados ------------------------------------------------------------------------------
const pasta = path.join(RADAR, 'sets_minerados');
const sets = [];
for (const nome of fs.existsSync(pasta) ? fs.readdirSync(pasta).filter((n) => n.endsWith('.json')) : []) {
  const s = lerJson(path.join(pasta, nome), null);
  if (!s || !Array.isArray(s.tracklist) || !s.tracklist.length) continue;
  // so sets com origem publica verificavel: os da pasta exemplos sao de teste
  if (!/^https:\/\//.test(s.source_url || '')) continue;
  let dj = String(s.dj_name || '').split(/\s+@\s+/)[0].trim(), titulo = String(s.set_title || s.event_or_show || '').trim();
  if (/^set_/i.test(dj) || /^set_/i.test(titulo)) {
    // sets digitados a partir de arquivo: "set_priku_arapu_sunwaves"
    const limpo = (titulo || dj).replace(/^set_/i, '').replace(/_/g, ' ');
    titulo = limpo.replace(/\b\w/g, (c) => c.toUpperCase());
    if (/^set_/i.test(dj)) dj = '';
  }
  const url = /^https:\/\//.test(s.source_url || '') ? s.source_url : undefined;
  const faixas = s.tracklist.map((t, i) => {
    const sep = separarFaixa(`${t.artist || ''} - ${t.title || ''}${t.remix && !/original/i.test(t.remix) ? ` (${t.remix})` : ''}`);
    return { posicao: t.position || i + 1, tempo: t.timestamp && t.timestamp !== '00:00:00' ? t.timestamp.replace(/^00:/, '') : undefined, artista: sep.artista, titulo: sep.titulo, versao: sep.versao || undefined };
  }).filter((f) => f.titulo && f.artista && !/^id$/i.test(f.titulo));
  // capitulos automaticos do YouTube viram "faixas" sem artista: set assim nao entra
  if (faixas.length < 4 || faixas.length < 0.6 * s.tracklist.length) continue;
  sets.push({ id: String(s.set_id || nome).slice(0, 40), dj: dj || faixas[0].artista, titulo: titulo || 'Set', evento: s.event_or_show && s.event_or_show !== 'Arquivo Local' ? s.event_or_show : undefined, url, plataforma: url ? s.platform : undefined, data: s.recorded_date || undefined, faixas });
}
// o mesmo set publicado duas vezes (arquivo local e YouTube): fica o que tem link
const porNome = new Map();
for (const s of sets) {
  const k = s.faixas.slice(0, 3).map((f) => normalizar(f.titulo)).join(',');
  const ja = porNome.get(k);
  if (!ja || (!ja.url && s.url)) porNome.set(k, s);
}
const setsFinais = [...porNome.values()].sort((a, b) => (b.data || '').localeCompare(a.data || ''));

const saida = { versao: 1, gerado: new Date().toISOString(), downloads, sets: setsFinais };
fs.mkdirSync(path.dirname(SAIDA), { recursive: true });
fs.writeFileSync(SAIDA, JSON.stringify(saida));
const porAcesso = downloads.reduce((m, d) => ((m[d.acesso] = (m[d.acesso] || 0) + 1), m), {});
console.log(`radar: ${path.relative(RAIZ, SAIDA)} (${(fs.statSync(SAIDA).size / 1024).toFixed(0)} KB)`);
console.log(`downloads: ${downloads.length} (descartados ${descartados} sem link valido, sem artista ou repetidos)`, porAcesso);
console.log(`sets: ${setsFinais.length}, faixas: ${setsFinais.reduce((n, s) => n + s.faixas.length, 0)}`);
