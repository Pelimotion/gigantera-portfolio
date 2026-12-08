// Qualifica se um achado e faixa eletronica de pista (e nao set, podcast, rap, rock, trilha...).
// Usado no servidor (varredura, tendencias) e no navegador. Sem dependencias.
// Sinais: genero declarado pela fonte, tags/assuntos, termos do titulo e duracao.

const ELETRONICO = /\b(techno|tech[\s-]?house|house|deep[\s-]?(house|tech)|micro[\s-]?house|minimal|rominimal|dub[\s-]?techno|acid|electro(nic|nica)?|electronica|edm|idm|trance|psy[\s-]?trance|goa|progressive|melodic[\s-]?(house|techno)|afro[\s-]?(house|tech)|organic[\s-]?house|amapiano|drum[\s-]?(&|and|n)?[\s-]?bass|dnb|d&b|jungle|breaks?|breakbeat|breakcore|dubstep|garage|ukg|2[\s-]?step|bass[\s-]?(music|house)|future[\s-]?(bass|garage)|footwork|juke|hardstyle|hardcore|gabber|hard[\s-]?(techno|groove)|hardgroove|industrial[\s-]?techno|rave|club|dance|disco|nu[\s-]?disco|italo|leftfield|downtempo|ambient|synthwave|electroclash|ebm|bassline|grime|baile|funk[\s-]?(carioca|brasileiro)|jersey[\s-]?club|uk[\s-]?funky|lo[\s-]?fi[\s-]?house|outsider[\s-]?house|balearic|chillout|experimental[\s-]?electronic|glitch|wonky|halftime|neurofunk|liquid)\b/i;

// generos que nao sao de pista eletronica (vencem quando sao o genero declarado)
const FORA = /\b(hip[\s-]?hop|rap|trap(?![\s-]?(edm|bass))|drill|r&b|rnb|soul|rock|metal|punk|indie(?![\s-]?dance)|folk|country|bluegrass|blues|jazz|classical|orchestral|opera|pop(?![\s-]?(dance|house))|singer[\s-]?songwriter|acoustic|reggae|raggae|dancehall|reggaeton|latin(?![\s-]?house)|gospel|worship|christian|spiritual|religious|spoken[\s-]?word|audiobook|podcast|comedy|kids|children|soundtrack|score|film|game[\s-]?music|schlager|bollywood|k[\s-]?pop|j[\s-]?pop|sertanejo|pagode|forro|samba|mpb|lo[\s-]?fi(?![\s-]?house)|chillhop|beats?[\s-]?to[\s-]?(study|relax)|type[\s-]?beat|meditation|asmr|nature[\s-]?sounds|sleep|white[\s-]?noise)\b/i;

// titulos que indicam faixa feita para pista
const TERMO_PISTA = /\b(original|extended|club|dub|vip|remix|rmx|edit|rework|bootleg|mix\)|instrumental)\b/i;
// gravacoes longas que nao sao faixa
const NAO_FAIXA = /\b(podcast|mix\s*set|mixset|mixtape|dj[\s-]?set|live[\s-]?set|live[\s-]?at|live[\s-]?@|b2b|episode|ep\.?\s*\d{2,}|radio[\s-]?show|session\s*#?\d+|guest[\s-]?mix|showcase|takeover|full[\s-]?album|album[\s-]?mix|continuous|livestream|stream[\s-]?\d|warm[\s-]?up|closing[\s-]?set|#\d+)\b/i;

/**
 * Nota de 0 a 1 e veredito para um achado { titulo, versao, generos[], tags, duracao, artista }.
 * `exigirSinal`: fontes sem genero (Internet Archive) so passam com sinal eletronico positivo.
 */
export function qualificar(f, { exigirSinal = false } = {}) {
  const genero = [].concat(f.generos || [], f.genero || []).join(' ').replace(/-/g, ' ');
  const tags = String(f.tags || '').replace(/[_,]/g, ' ');
  const titulo = `${f.titulo || ''} ${f.versao || ''}`;
  const dur = +f.duracao || 0;
  const motivos = [];
  let nota = 0.4;

  if (NAO_FAIXA.test(titulo)) return { ok: false, nota: 0, motivo: 'set-ou-programa' };
  if (dur && dur > 15 * 60) return { ok: false, nota: 0, motivo: 'longa-demais' };
  if (dur && dur < 90) return { ok: false, nota: 0, motivo: 'curta-demais' };

  if (genero) {
    if (ELETRONICO.test(genero)) { nota += 0.45; motivos.push('genero'); }
    else if (FORA.test(genero)) return { ok: false, nota: 0.05, motivo: 'genero-fora' };
  }
  if (tags) {
    const e = ELETRONICO.test(tags), x = FORA.test(tags);
    if (e && !x) { nota += 0.25; motivos.push('tags'); }
    else if (x && !e) nota -= 0.35;
  }
  if (FORA.test(titulo) && !ELETRONICO.test(titulo)) nota -= 0.25;
  if (ELETRONICO.test(titulo)) { nota += 0.1; motivos.push('titulo'); }
  if (TERMO_PISTA.test(titulo)) { nota += 0.1; motivos.push('pista'); }
  // faixa de pista costuma ter de 3 a 10 minutos
  if (dur >= 180 && dur <= 600) nota += 0.08;
  else if (dur && dur < 150) nota -= 0.1;

  const comSinal = motivos.some((m) => m === 'genero' || m === 'tags' || m === 'titulo');
  if (exigirSinal && !comSinal) return { ok: false, nota: Math.max(0, nota - 0.2), motivo: 'sem-sinal' };
  nota = Math.max(0, Math.min(1, nota));
  return { ok: nota >= 0.55, nota: Math.round(nota * 100) / 100, motivo: motivos.join('+') || 'fraco' };
}

/** "Deep House" -> "deep-house" */
export const slugGenero = (g) => String(g || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// generos do /dj para as fontes: Audius (generos fixos) e hearthis (categorias)
export const MAPA_GENERO = {
  'minimal-techno': { audius: ['Techno', 'Electronic'], hearthis: ['techno', 'electro'], q: 'minimal techno' },
  'deep-tech': { audius: ['Tech House', 'Deep House'], hearthis: ['techhouse', 'deephouse'], q: 'deep tech' },
  microhouse: { audius: ['House', 'Electronic'], hearthis: ['house', 'techhouse'], q: 'microhouse' },
  rominimal: { audius: ['Techno', 'Tech House'], hearthis: ['techhouse', 'techno'], q: 'rominimal' },
  'minimal-house': { audius: ['House', 'Tech House'], hearthis: ['house', 'techhouse'], q: 'minimal house' },
  'tech-house': { audius: ['Tech House'], hearthis: ['techhouse'], q: 'tech house' },
  'dub-techno': { audius: ['Techno', 'Ambient'], hearthis: ['dubtechno'], q: 'dub techno' },
  'deep-house': { audius: ['Deep House'], hearthis: ['deephouse', 'organichouse'], q: 'deep house' },
  techno: { audius: ['Techno'], hearthis: ['techno'], q: 'techno' },
  'acid-house': { audius: ['House', 'Electronic'], hearthis: ['house'], q: 'acid house' },
  breakbeat: { audius: ['Breakbeat', 'Drum & Bass'], hearthis: ['breakbeat', 'drumandbass'], q: 'breakbeat' },
  electro: { audius: ['Electro', 'Electronic'], hearthis: ['electro'], q: 'electro' },
  house: { audius: ['House'], hearthis: ['house'], q: 'house' }
};
