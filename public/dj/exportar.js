// Exportacao do set e da biblioteca: Rekordbox (XML), M3U8, CSV e texto para legenda.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]))
  // caracteres de controle quebram o XML do Rekordbox
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

const TIPOS = { mp3: 'MP3 File', wav: 'WAV File', wave: 'WAV File', aif: 'AIFF File', aiff: 'AIFF File', flac: 'FLAC File', m4a: 'M4A File', aac: 'M4A File', alac: 'M4A File', ogg: 'OGG File', opus: 'OGG File' };

/** junta a pasta escolhida pela pessoa com o caminho relativo do arquivo */
export function caminhoCompleto(base, rel) {
  rel = String(rel || '').replace(/\\/g, '/').replace(/^\/+/, '');
  base = String(base || '').trim().replace(/\\/g, '/').replace(/\/+$/, '');
  if (!base) return rel;
  // quem escolheu a pasta "Musicas" e colou ".../Musicas": nao repetir o nome
  const primeira = rel.split('/')[0];
  if (primeira && base.split('/').pop() === primeira) rel = rel.split('/').slice(1).join('/');
  return base + '/' + rel;
}

function locationRekordbox(caminho) {
  let p = caminho.replace(/\\/g, '/');
  if (/^[A-Za-z]:\//.test(p)) p = '/' + p; // Windows: file://localhost/C:/...
  if (!p.startsWith('/')) p = '/' + p;
  return 'file://localhost' + p.split('/').map((s, i) => (i === 1 && /^[A-Za-z]:$/.test(s) ? s : encodeURIComponent(s))).join('/');
}

const r2 = (v) => (Math.round((v || 0) * 100) / 100).toFixed(2);
const r3 = (v) => (Math.round((v || 0) * 1000) / 1000).toFixed(3);

/** faixas: [{...faixa}], nomeSet: string, base: pasta no computador */
export function rekordboxXml(faixas, nomeSet, base, rotulos) {
  const hoje = new Date().toISOString().slice(0, 10);
  const linhas = ['<?xml version="1.0" encoding="UTF-8"?>', '<DJ_PLAYLISTS Version="1.0.0">',
    '  <PRODUCT Name="Gigantera DJ" Version="1.0" Company="Gigantera"/>', `  <COLLECTION Entries="${faixas.length}">`];
  faixas.forEach((f, i) => {
    const ext = (f.extensao || '').toLowerCase();
    const loc = locationRekordbox(caminhoCompleto(base, f.caminho || f.nome));
    const at = [`TrackID="${i + 1}"`, `Name="${esc(f.titulo)}"`, `Artist="${esc(f.artista)}"`, `Album="${esc(f.album)}"`, `Genre="${esc(f.genero)}"`,
      `Kind="${TIPOS[ext] || 'MP3 File'}"`, `Size="${f.tamanho || 0}"`, `TotalTime="${Math.round(f.duracao || 0)}"`,
      `AverageBpm="${r2(f.bpm)}"`, `Tonality="${esc(f.tom || '')}"`, `DateAdded="${hoje}"`, `Rating="${[0, 51, 102, 153, 204, 255][Math.max(0, Math.min(5, Math.round(f.nota || 0)))]}"`,
      `Comments="${esc([f.camelot, f.energia ? 'E' + f.energia : ''].filter(Boolean).join(' '))}"`, `Location="${esc(loc)}"`];
    linhas.push(`    <TRACK ${at.join(' ')}>`);
    if (f.bpm > 0) linhas.push(`      <TEMPO Inizio="${r3(f.beat0)}" Bpm="${r2(f.bpm)}" Metro="4/4" Battito="1"/>`);
    const c = f.cues || {};
    const marcas = [['entrada', c.entrada, 0], ['drop', c.drop, 1], ['saida', c.saida, 2]];
    for (const [k, t, num] of marcas) {
      if (t == null || !(t >= 0)) continue;
      const nome = esc((rotulos && rotulos[k]) || k);
      linhas.push(`      <POSITION_MARK Name="${nome}" Type="0" Start="${r3(t)}" Num="${num}"/>`);
      linhas.push(`      <POSITION_MARK Name="${nome}" Type="0" Start="${r3(t)}" Num="-1"/>`);
    }
    linhas.push('    </TRACK>');
  });
  linhas.push('  </COLLECTION>', '  <PLAYLISTS>', '    <NODE Type="0" Name="ROOT" Count="1">',
    `      <NODE Name="${esc(nomeSet)}" Type="1" KeyType="0" Entries="${faixas.length}">`);
  faixas.forEach((_, i) => linhas.push(`        <TRACK Key="${i + 1}"/>`));
  linhas.push('      </NODE>', '    </NODE>', '  </PLAYLISTS>', '</DJ_PLAYLISTS>', '');
  return linhas.join('\n');
}

export function m3u(faixas, base) {
  const l = ['#EXTM3U'];
  for (const f of faixas) {
    l.push(`#EXTINF:${Math.round(f.duracao || -1)},${(f.artista ? f.artista + ' - ' : '') + (f.titulo || f.nome)}`.replace(/[\r\n]+/g, ' '));
    l.push(caminhoCompleto(base, f.caminho || f.nome));
  }
  return l.join('\n') + '\n';
}

export function csv(faixas, cab, sep = ';') {
  const q = (v) => { const s = String(v ?? ''); return /[";\n,]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const l = [cab.map(q).join(sep)];
  faixas.forEach((f, i) => l.push([i + 1, f.titulo, f.artista, f.bpm ? (sep === ';' ? String(f.bpm).replace('.', ',') : f.bpm) : '', f.camelot || '', f.tom || '', f.energia || '',
    tempo(f.duracao), f.qualidade || '', f.lufs ?? '', f.caminho || f.nome].map(q).join(sep)));
  return '\ufeff' + l.join('\r\n') + '\r\n';
}

export function texto(faixas, nomeSet) {
  const l = [nomeSet, ''];
  faixas.forEach((f, i) => l.push(`${String(i + 1).padStart(2, '0')}. ${f.artista ? f.artista + ' - ' : ''}${f.titulo || f.nome}`));
  return l.join('\n') + '\n';
}

export function tempo(s) {
  if (!(s >= 0)) return '';
  s = Math.round(s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0');
}

/** baixa um arquivo; devolve true se o navegador aceitou */
export function baixar(conteudo, nome, tipo) {
  try {
    const blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = nome; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return true;
  } catch { return false; }
}

export function nomeDeArquivo(s) {
  return (String(s || 'set').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w\s.-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'set');
}
