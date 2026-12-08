// Leitura de tags (titulo, artista, album, genero, BPM, tom, capa) sem bibliotecas externas.
// ID3v2.2/2.3/2.4 (MP3, e dentro de WAV/AIFF), FLAC (Vorbis comment), MP4/M4A (ilst), RIFF INFO.
// Qualquer falha aqui devolve o que conseguiu ler: tag quebrada nunca impede a analise.

const dec = (enc) => { try { return new TextDecoder(enc); } catch { return new TextDecoder('utf-8'); } };
const latin1 = dec('latin1'), utf8 = dec('utf-8'), utf16le = dec('utf-16le'), utf16be = dec('utf-16be');
const limpa = (s) => String(s || '').replace(/\u0000+$/g, '').replace(/\u0000/g, ' / ').trim();

function txt(b, enc) {
  if (!b.length) return '';
  if (enc === 0) return limpa(latin1.decode(b));
  if (enc === 3) return limpa(utf8.decode(b));
  if (enc === 1) {
    if (b[0] === 0xff && b[1] === 0xfe) return limpa(utf16le.decode(b.subarray(2)));
    if (b[0] === 0xfe && b[1] === 0xff) return limpa(utf16be.decode(b.subarray(2)));
    return limpa(utf16le.decode(b));
  }
  if (enc === 2) return limpa(utf16be.decode(b));
  return limpa(latin1.decode(b));
}
const sincSafe = (b, i) => ((b[i] & 0x7f) << 21) | ((b[i + 1] & 0x7f) << 14) | ((b[i + 2] & 0x7f) << 7) | (b[i + 3] & 0x7f);
const u32 = (b, i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
const u32le = (b, i) => b[i] + (b[i + 1] << 8) + (b[i + 2] << 16) + ((b[i + 3] << 24) >>> 0);
const id4 = (b, i) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);

function id3(b, ini, out) {
  if (b[ini] !== 0x49 || b[ini + 1] !== 0x44 || b[ini + 2] !== 0x33) return false;
  const v = b[ini + 3], flags = b[ini + 5], tam = sincSafe(b, ini + 6);
  let i = ini + 10;
  const fim = Math.min(b.length, ini + 10 + tam);
  if (flags & 0x40) i += v === 4 ? sincSafe(b, i) : u32(b, i) + 4; // cabecalho estendido
  const curto = v === 2;
  const mapa = curto
    ? { TT2: 'titulo', TP1: 'artista', TAL: 'album', TCO: 'genero', TBP: 'bpm', TKE: 'tom', TYE: 'ano', PIC: 'capa' }
    : { TIT2: 'titulo', TPE1: 'artista', TALB: 'album', TCON: 'genero', TBPM: 'bpm', TKEY: 'tom', TYER: 'ano', TDRC: 'ano', APIC: 'capa' };
  while (i + (curto ? 6 : 10) < fim) {
    const nome = curto ? String.fromCharCode(b[i], b[i + 1], b[i + 2]) : id4(b, i);
    if (!/^[A-Z0-9]{3,4}$/.test(nome)) break;
    const t = curto ? (b[i + 3] << 16) + (b[i + 4] << 8) + b[i + 5] : v === 4 ? sincSafe(b, i + 4) : u32(b, i + 4);
    const corpo = i + (curto ? 6 : 10);
    if (t <= 0 || corpo + t > fim) break;
    const campo = mapa[nome];
    if (campo && !out[campo]) {
      const f = b.subarray(corpo, corpo + t);
      if (campo === 'capa') {
        try {
          const enc = f[0]; let j = 1, mime = 'image/jpeg';
          if (curto) { mime = String.fromCharCode(f[1], f[2], f[3]).toLowerCase() === 'png' ? 'image/png' : 'image/jpeg'; j = 4; }
          else { const z = f.indexOf(0, j); mime = latin1.decode(f.subarray(j, z)) || mime; j = z + 1; }
          j++; // tipo da imagem
          if (enc === 1 || enc === 2) { while (j + 1 < f.length && !(f[j] === 0 && f[j + 1] === 0)) j += 2; j += 2; }
          else { while (j < f.length && f[j] !== 0) j++; j++; }
          if (f.length - j > 64) out.capa = { mime: mime.includes('/') ? mime : 'image/' + mime, dados: f.slice(j) };
        } catch { /* capa quebrada: segue sem */ }
      } else out[campo] = txt(f.subarray(1), f[0]);
    }
    i = corpo + t;
  }
  return true;
}

function flac(b, out) {
  if (id4(b, 0) !== 'fLaC') return false;
  let i = 4;
  for (let g = 0; g < 64 && i + 4 <= b.length; g++) {
    const ult = b[i] & 0x80, tipo = b[i] & 0x7f, t = (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
    const c = i + 4;
    if (c + t > b.length) break;
    if (tipo === 4) {
      let j = c + 4 + u32le(b, c);
      const n = u32le(b, j); j += 4;
      for (let k = 0; k < n && j + 4 <= c + t; k++) {
        const l = u32le(b, j); j += 4;
        const s = utf8.decode(b.subarray(j, j + l)); j += l;
        const p = s.indexOf('='); if (p < 0) continue;
        const ch = s.slice(0, p).toUpperCase(), val = s.slice(p + 1).trim();
        const campo = { TITLE: 'titulo', ARTIST: 'artista', ALBUM: 'album', GENRE: 'genero', BPM: 'bpm', TEMPO: 'bpm', INITIALKEY: 'tom', KEY: 'tom', DATE: 'ano' }[ch];
        if (campo && !out[campo]) out[campo] = val;
      }
    } else if (tipo === 6 && !out.capa) {
      try {
        let j = c + 4; const lm = u32(b, j); j += 4; const mime = latin1.decode(b.subarray(j, j + lm)); j += lm;
        const ld = u32(b, j); j += 4 + ld + 16; const li = u32(b, j); j += 4;
        out.capa = { mime, dados: b.slice(j, j + li) };
      } catch { /* sem capa */ }
    }
    i = c + t;
    if (ult) break;
  }
  return true;
}

function mp4(b, out) {
  if (id4(b, 4) !== 'ftyp') return false;
  const campos = { '©nam': 'titulo', '©ART': 'artista', '©alb': 'album', '©gen': 'genero', '©day': 'ano', tmpo: 'bpm', covr: 'capa' };
  const anda = (a, z, prof) => {
    let i = a;
    while (i + 8 <= z && prof < 8) {
      let t = u32(b, i); const tipo = latin1.decode(b.subarray(i + 4, i + 8));
      let cab = 8;
      if (t === 1) { t = u32(b, i + 8) * 4294967296 + u32(b, i + 12); cab = 16; }
      else if (t === 0) t = z - i;
      if (t < 8 || i + t > z) break;
      if (['moov', 'udta', 'ilst'].includes(tipo)) anda(i + cab, i + t, prof + 1);
      else if (tipo === 'meta') anda(i + cab + 4, i + t, prof + 1);
      else if (campos[tipo]) {
        const d = i + cab;
        if (latin1.decode(b.subarray(d + 4, d + 8)) === 'data') {
          const tl = u32(b, d), kind = u32(b, d + 8) & 0xffffff, corpo = b.subarray(d + 16, d + tl);
          const campo = campos[tipo];
          if (campo === 'capa') out.capa = out.capa || { mime: kind === 14 ? 'image/png' : 'image/jpeg', dados: corpo.slice() };
          else if (campo === 'bpm') out.bpm = out.bpm || String((corpo[0] << 8) + corpo[1]);
          else if (!out[campo]) out[campo] = utf8.decode(corpo).trim();
        }
      }
      i += t;
    }
  };
  anda(0, b.length, 0);
  return true;
}

function riff(b, out) {
  const tipo = id4(b, 0);
  const le = tipo === 'RIFF';
  if (!le && tipo !== 'FORM') return false;
  let i = 12;
  for (let g = 0; g < 200 && i + 8 <= b.length; g++) {
    const nome = id4(b, i), t = le ? u32le(b, i + 4) : u32(b, i + 4), c = i + 8;
    if (c + t > b.length) break;
    if (nome === 'id3 ' || nome === 'ID3 ') id3(b, c, out);
    else if (nome === 'LIST' && id4(b, c) === 'INFO') {
      let j = c + 4;
      while (j + 8 <= c + t) {
        const n = id4(b, j), l = le ? u32le(b, j + 4) : u32(b, j + 4);
        const campo = { INAM: 'titulo', IART: 'artista', IPRD: 'album', IGNR: 'genero' }[n];
        if (campo && !out[campo]) out[campo] = limpa(utf8.decode(b.subarray(j + 8, j + 8 + l)));
        j += 8 + l + (l & 1);
      }
    }
    i = c + t + (t & 1);
  }
  return true;
}

/** titulo e artista a partir do nome do arquivo: "01 - Artista - Titulo (Mix).mp3" */
export function doNome(nome) {
  let s = String(nome || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/^\(?\d{1,3}[\s.)\-_]+(?=\D)/, '').trim();
  const p = s.split(/\s+[-\u2013\u2014]\s+/);
  if (p.length >= 2) return { artista: p[0].trim(), titulo: p.slice(1).join(' - ').trim() };
  return { artista: '', titulo: s };
}

/** b: Uint8Array com o arquivo (ou o comeco dele). Nunca lanca erro. */
export function lerTags(b, nome) {
  const out = {};
  try {
    if (!id3(b, 0, out)) if (!flac(b, out)) if (!mp4(b, out)) riff(b, out);
  } catch { /* tag ilegivel */ }
  const n = doNome(nome);
  if (!out.titulo) { out.titulo = n.titulo; if (!out.artista) out.artista = n.artista; }
  if (!out.artista) out.artista = n.artista || '';
  const bpm = parseFloat(String(out.bpm || '').replace(',', '.'));
  out.bpm = bpm > 40 && bpm < 300 ? bpm : null;
  if (out.capa && out.capa.dados && out.capa.dados.length > 1500000) delete out.capa;
  for (const k of ['titulo', 'artista', 'album', 'genero', 'ano', 'tom']) if (out[k]) out[k] = String(out[k]).slice(0, 300);
  return out;
}
