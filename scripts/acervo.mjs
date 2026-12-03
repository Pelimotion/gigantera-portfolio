#!/usr/bin/env node
/**
 * npm run acervo -- <comando>
 *   listar                                   o que esta no acervo, onde fica no mar, o que falta
 *   validar                                  confere caminhos, ids, lugares e arquivos locais (sai com erro se houver)
 *   trocar <id> <midia> [opcoes]             troca a midia de uma obra, mantendo lugar e ficha
 *   adicionar <id> <midia> --titulo "..."    nova obra
 *   lugar <id> <lugar>                       move no mar (quem estava la troca de lugar com ela)
 *   ordem <id> <posicao>                     ordem na galeria (1 = primeira)
 *   cartoes                                  refaz as imagens de compartilhamento de todas as obras
 *   remover <id>                             tira do acervo (os arquivos ficam)
 * opcoes: --tecnica --titulo --serie --ano --materiais --descricao --fala --lugar --categoria
 *         --videoSrc --previewSrc --imageSrc   caminhos finais (cdn:, site:, http). Sem eles, usa a versao leve gerada
 *         --em 3.5                             segundo do video usado como cartaz
 * A midia (video ou imagem, qualquer proporcao) so e lida; as versoes leves saem em public/bateira/obras.
 */
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process';
const RAIZ = path.resolve(import.meta.dirname, '..'), ARQ = process.env.ACERVO || path.join(RAIZ, 'src/data/acervo.json'), SAIDA = process.env.ACERVO_OBRAS || path.join(RAIZ, 'public/bateira/obras');
const LUGARES = ['vela', 'pedra', 'cais', 'cerracao', 'procissao', 'rede', 'casco', 'torre', 'lanco', 'tubos'], ESPECIAIS = ['barco', 'fora'];
const [cmd = 'listar', ...resto] = process.argv.slice(2), op = {}, pos = [];
for (let i = 0; i < resto.length; i++) resto[i].startsWith('--') ? (op[resto[i].slice(2)] = resto[++i]) : pos.push(resto[i]);
const sai = (m) => { console.error(m); process.exit(1); }; const ler = () => { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (e) { sai(`acervo.json ilegivel: ${e.message}`); } };
const A = ler(); const achar = (id) => A.obras.find((o) => o.id === id) || sai(`nao ha obra "${id}". Use: npm run acervo -- listar`);
/** grava em arquivo temporario e troca: nunca deixa o acervo pela metade */
const gravar = () => { const t = ARQ + '.tmp'; fs.writeFileSync(t, JSON.stringify(A, null, 2) + '\n'); fs.renameSync(t, ARQ); };
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: ['ignore', 'inherit', 'inherit'] });
function medir(f) {
  const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:stream_side_data=rotation:format=duration', '-of', 'json', f])), s = j.streams?.[0]; if (!s) sai('o arquivo nao tem imagem');
  const g = Math.abs(Number(s.side_data_list?.find((x) => x.rotation !== undefined)?.rotation || 0)) % 180 === 90; return { w: g ? s.height : s.width, h: g ? s.width : s.height, seg: Number(j.format?.duration) || 0 };
}
const mdc = (a, b) => (b ? mdc(b, a % b) : a);
function preparar(id, midia) {
  if (!midia || !fs.existsSync(midia)) sai(`arquivo nao encontrado: ${midia}`); if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) sai('id so com letras minusculas, numeros e hifen');
  const video = /\.(mp4|mov|webm|m4v|mkv)$/i.test(midia), { w, h, seg } = medir(midia), em = w < h, base = path.join(SAIDA, id), par = (n) => `${em ? `min(${n}\\,iw)` : -2}:${em ? -2 : `min(${n}\\,ih)`}`; fs.mkdirSync(SAIDA, { recursive: true });
  if (video) { ff('-i', midia, '-an', '-map', '0:v:0', '-vf', `scale=${par(720)}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', '3200k', '-bufsize', '6400k', '-pix_fmt', 'yuv420p', '-g', '48', '-movflags', '+faststart', `${base}.mp4`); ff('-ss', String(op.em ?? Math.min(seg * 0.3, 8)), '-i', midia, '-frames:v', '1', '-vf', `scale=${par(540)}`, '-q:v', '5', `${base}.jpg`); }
  else ff('-i', midia, '-frames:v', '1', '-vf', `scale=${par(1080)}`, '-q:v', '4', `${base}.jpg`);
  ff('-i', `${base}.jpg`, '-vf', 'scale=240:-2', '-q:v', '6', `${base}-mini.jpg`); const k = mdc(w, h), mm = seg ? `${String(Math.floor(seg / 60)).padStart(2, '0')}:${String(Math.round(seg % 60)).padStart(2, '0')}` : '';
  cartao(id); return { som: video && temSom(midia), medium: video ? 'video' : 'still', leve: id, aspectRatio: `${w / k} / ${h / k}`, aspectRatioNum: +(w / h).toFixed(4), dim: `${w} × ${h} px${mm ? ` · ${mm}` : ''}`, mm };
}
/** trilha de audio existe e nao e silencio digital */
function temSom(f) { const r = spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-vn', '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }), m = /max_volume: (-?[\d.]+)/.exec(r.stderr || ''); return !!m && Number(m[1]) > -70; }
/** imagem 1200x630 para quando o link da obra e compartilhado */
function cartao(id) { const s = path.join(SAIDA, `${id}.jpg`); if (!fs.existsSync(s)) return; const d = process.env.ACERVO_OBRAS ? path.join(SAIDA, 'cartoes') : path.join(RAIZ, 'public/compartilhar/obras'); fs.mkdirSync(d, { recursive: true }); ff('-i', s, '-filter_complex', '[0:v]scale=1200:630:force_original_aspect_ratio=increase,crop=1200:630,boxblur=40:4,eq=brightness=-0.28:saturation=0.8[f];[0:v]scale=1080:590:force_original_aspect_ratio=decrease[o];[f][o]overlay=(W-w)/2:(H-h)/2', '-frames:v', '1', '-q:v', '4', path.join(d, `${id}.jpg`)); }
function aplicar(o, m) {
  Object.assign(o, { medium: m.medium, leve: m.leve, aspectRatio: m.aspectRatio, aspectRatioNum: m.aspectRatioNum, dimensionsOrDuration: m.dim }); o.tecnica = `${m.medium === 'video' ? 'Vídeo digital monocanal' : 'Imagem digital'}, ${m.aspectRatioNum < 0.95 ? 'vertical' : m.aspectRatioNum > 1.05 ? 'horizontal' : 'quadrado'}, cor${m.medium === 'video' ? (m.som ? ', som' : ', sem som') : ''}`.replace('digital, quadrado', 'digital, quadrada'); if (o.en) delete o.en.tecnica; delete o.galleryImages; delete o.duration; if (m.mm) o.duration = `${m.mm} (Loop Contínuo)`;
  o.imageSrc = op.imageSrc || `mar:${m.leve}.jpg`; if (m.medium === 'video') { o.videoSrc = op.videoSrc || op.previewSrc || `mar:${m.leve}.mp4`; o.previewSrc = op.previewSrc || `mar:${m.leve}.mp4`; o.hasAudio = !!op.videoSrc && m.som; if (!op.videoSrc) console.log('aviso: sem --videoSrc, a galeria toca a versao leve, muda. Suba o master ao Bunny e passe --videoSrc cdn:videos/arquivo.mp4'); } else { delete o.videoSrc; delete o.previewSrc; delete o.hasAudio; }
}
function ficha(o) { for (const [k, c] of [['titulo', 'title'], ['serie', 'series'], ['materiais', 'materials'], ['tecnica', 'tecnica'], ['descricao', 'description'], ['categoria', 'categoryLabel']]) if (op[k]) o[c] = op[k]; if (op.titulo || op.descricao) { if (o.en) console.log('aviso: a ficha em ingles traduzia o texto antigo e saiu. Preencha "en" em src/data/acervo.json'); delete o.en; } if (op.ano) o.year = Number(op.ano); if (op.fala) o.mar = { ...o.mar, fala: op.fala }; if (op.lugar) mover(o, op.lugar); }
function mover(o, l) { if (![...LUGARES, ...ESPECIAIS].includes(l)) sai(`lugar "${l}" nao existe. Lugares: ${[...LUGARES, ...ESPECIAIS].join(', ')}`); const antes = o.mar?.lugar; if (LUGARES.includes(l)) { const d = A.obras.find((x) => x !== o && x.mar?.lugar === l); if (d) { d.mar = { ...d.mar }; if (antes) d.mar.lugar = antes; else delete d.mar.lugar; console.log(`${d.title} foi para ${antes || 'o primeiro lugar vago'}`); } } o.mar = { ...o.mar, lugar: l }; }
function validar() {
  const erros = [], avisos = [], ids = new Set(), lug = {}; const local = (p, n) => { const f = p?.startsWith('mar:') ? path.join(SAIDA, p.slice(4)) : p?.startsWith('site:') ? path.join(RAIZ, 'public', p.slice(5)) : null; if (f && !fs.existsSync(f)) erros.push(`${n}: arquivo nao existe ${f}`); };
  if (!A.obras?.length) erros.push('acervo sem obras');
  for (const o of A.obras || []) {
    const n = o.id || o.title; if (!o.id || !/^[a-z0-9][a-z0-9-]*$/.test(o.id)) erros.push(`${n}: id invalido`); if (ids.has(o.id)) erros.push(`${n}: id repetido`); ids.add(o.id); for (const c of ['title', 'series', 'imageSrc']) if (!o[c]) erros.push(`${n}: falta ${c}`);
    if (o.medium === 'video' && !o.videoSrc && !o.previewSrc) erros.push(`${n}: video sem arquivo`); for (const c of ['imageSrc', 'videoSrc', 'previewSrc']) local(o[c], n); if (o.leve) for (const e of ['.jpg', '-mini.jpg', ...(o.medium === 'video' ? ['.mp4'] : [])]) local(`mar:${o.leve}${e}`, n);
    const l = o.mar?.lugar; if (l && ![...LUGARES, ...ESPECIAIS].includes(l)) erros.push(`${n}: lugar desconhecido ${l}`); if (LUGARES.includes(l)) { if (lug[l]) erros.push(`${n} e ${lug[l]} no mesmo lugar: ${l}`); lug[l] = n; }
    if (['video', 'still'].includes(o.medium) && !o.leve) avisos.push(`${n}: sem versao leve`); if (/[\u2013\u2014]/.test(JSON.stringify(o))) erros.push(`${n}: tem travessao no texto`);
  }
  for (const v of A.velas || []) local(v.imagem, 'vela'); local(A.telao, 'telao'); avisos.forEach((a) => console.log('aviso:', a)); erros.forEach((e) => console.error('ERRO:', e)); return erros.length;
}
const id = pos[0];
if (cmd === 'listar') { A.obras.forEach((o, i) => console.log(String(i + 1).padStart(2), o.id.padEnd(30), (o.medium || '').padEnd(12), (o.mar?.lugar || (o.medium === 'interactive' ? '(4h, escultura)' : 'automatico')).padEnd(16), (o.aspectRatio || '').padEnd(8), o.title)); const usados = A.obras.map((o) => o.mar?.lugar); console.log('lugares vagos:', LUGARES.filter((l) => !usados.includes(l)).join(', ') || 'nenhum (obras a mais viram velas de barco)'); }
else if (cmd === 'validar') process.exit(validar() ? 1 : (console.log('acervo ok'), 0));
else if (cmd === 'trocar') { const o = achar(id); aplicar(o, preparar(id, pos[1])); ficha(o); gravar(); console.log(`${o.title}: midia trocada, ${o.aspectRatio}, lugar ${o.mar?.lugar || 'automatico'}`); validar(); }
else if (cmd === 'adicionar') { if (A.obras.some((o) => o.id === id)) sai('ja existe; use trocar'); if (!op.titulo) sai('falta --titulo'); const o = { id, title: op.titulo, series: op.serie || 'Gigantera', medium: 'video', categoryLabel: op.categoria || 'VIDEOARTE MONOCANAL', year: Number(op.ano) || new Date().getFullYear(), materials: op.materiais || '', description: op.descricao || '', imageSrc: '', status: 'active', availableInMediaKit: false }; aplicar(o, preparar(id, pos[1])); if (o.medium === 'still' && !op.categoria) o.categoryLabel = 'IMAGEM'; A.obras.push(o); ficha(o); gravar(); console.log(`${o.title}: adicionada`); validar(); }
else if (cmd === 'lugar') { mover(achar(id), pos[1]); gravar(); console.log('ok'); }
else if (cmd === 'ordem') { const o = achar(id), n = Number(pos[1]); if (!(n >= 1)) sai('posicao a partir de 1'); A.obras.splice(A.obras.indexOf(o), 1); A.obras.splice(n - 1, 0, o); gravar(); console.log('ok'); }
else if (cmd === 'remover') { const o = achar(id); if (A.obras.length === 1) sai('o acervo nao pode ficar vazio'); A.obras.splice(A.obras.indexOf(o), 1); gravar(); console.log(`${o.title} saiu do acervo; os arquivos ficaram em ${SAIDA}`); }
else if (cmd === 'cartoes') { for (const o of A.obras) { if (o.leve) cartao(o.leve); } console.log('cartoes em public/compartilhar/obras'); }
else sai('comandos: cartoes, listar, validar, trocar, adicionar, lugar, ordem, remover');
