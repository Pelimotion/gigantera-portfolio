// Mede a taxa de acerto da AcoustID em sets do YouTube com tracklist minutada (gabarito).
// Para cada faixa: corta 25 s do meio, tira a impressao com fpcalc e consulta a AcoustID.
// Precisa de yt-dlp, ffmpeg e fpcalc (brew install chromaprint).
//   ACOUSTID_KEY=... node scripts/dj/medir_acoustid.mjs <pasta-temporaria> <id-youtube> [<id> ...]
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { melhorLeitura } from '../../api/dj/scan.js';
import { mesmaFaixa } from '../../public/dj/inteligencia.js';

const KEY = process.env.ACOUSTID_KEY;
const [pasta, ...ids] = process.argv.slice(2);
if (!KEY || !pasta || !ids.length) { console.error('uso: ACOUSTID_KEY=... node scripts/dj/medir_acoustid.mjs <pasta> <id> [...]'); process.exit(1); }
fs.mkdirSync(pasta, { recursive: true });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const JANELA = 25;

let total = 0, acertos = 0, achou = 0;
for (const id of ids) {
  const info = JSON.parse(execFileSync('yt-dlp', ['-j', '--no-warnings', '--skip-download', 'https://youtu.be/' + id], { encoding: 'utf8', maxBuffer: 1 << 26 }));
  const { faixas } = melhorLeitura([['descricao', info.description || '']], '');
  const minutadas = faixas.filter((f) => f.segundos != null && f.artista);
  if (minutadas.length < 3) { console.log(`${id}: sem tracklist minutada, pulei`); continue; }
  const audio = path.join(pasta, id + '.m4a');
  if (!fs.existsSync(audio)) execFileSync('yt-dlp', ['-q', '--no-warnings', '-f', 'bestaudio[ext=m4a]/bestaudio', '-o', audio, 'https://youtu.be/' + id]);
  console.log(`\n${id} ${info.title.slice(0, 60)} (${minutadas.length} faixas)`);
  for (let i = 0; i < minutadas.length; i++) {
    const f = minutadas[i];
    const fim = minutadas[i + 1]?.segundos ?? info.duration;
    const ini = Math.max(f.segundos, Math.round((f.segundos + fim) / 2 - JANELA / 2));
    const wav = path.join(pasta, `${id}_${i}.wav`);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(ini), '-t', String(JANELA), '-i', audio, '-ac', '1', '-ar', '11025', wav]);
    const fp = execFileSync('fpcalc', ['-plain', wav], { encoding: 'utf8' }).trim();
    const corpo = new URLSearchParams({ client: KEY, meta: 'recordings', duration: String(JANELA), fingerprint: fp });
    const r = await (await fetch('https://api.acoustid.org/v2/lookup', { method: 'POST', body: corpo })).json();
    if (r.status !== 'ok') { console.log('  erro AcoustID:', JSON.stringify(r.error)); process.exit(2); }
    const rec = (r.results || []).filter((x) => x.score > 0.4).flatMap((x) => (x.recordings || []).map((g) => ({ ...g, score: x.score })))
      .find((g) => g.title);
    const ouvida = rec ? { artista: (rec.artists || []).map((a) => a.name).join(', '), titulo: rec.title } : null;
    const bate = ouvida && mesmaFaixa(f, ouvida) > 0;
    total++; if (ouvida) achou++; if (bate) acertos++;
    console.log(`  ${bate ? 'OK ' : ouvida ? 'ERR' : ' - '} ${f.tempo} ${f.artista} - ${f.titulo}${ouvida ? `  =>  ${ouvida.artista} - ${ouvida.titulo}` : ''}`);
    fs.rmSync(wav);
    await esperar(400); // limite da AcoustID: 3 consultas por segundo
  }
}
console.log(`\nfaixas: ${total}  identificadas: ${achou}  corretas: ${acertos}  acerto: ${total ? Math.round((100 * acertos) / total) : 0}%`);
