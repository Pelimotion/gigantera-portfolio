/**
 * PAGINAS DE OBRA: a camada silenciosa do site. HTML puro, sem WebGL e sem script obrigatorio, em portugues e ingles.
 * Para quem seleciona, compra, cita ou monta: ficha, video, credito, contato. Nasce do acervo a cada build, entao
 * trocar uma obra troca a pagina dela, o mapa do site e o dossie em PDF (npm run dossie).
 */
const SITE = 'https://gigantera.xyz', CDN = 'https://gigantera-penumbra.b-cdn.net/gigantera-portfolio';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const cam = (p) => { const s = String(p || ''); if (s.startsWith('cdn:')) return `${CDN}/${s.slice(4).replace(/^\//, '')}`; if (s.startsWith('mar:')) return `/bateira/obras/${s.slice(4)}`; if (s.startsWith('site:')) return `/${s.slice(5).replace(/^\//, '')}`; return /^(https?:\/\/|\/)/.test(s) ? s : ''; };
const abs = (u) => (u.startsWith('/') ? SITE + u : u);
const titulo = (s) => String(s).replace(/\s*\/\/\s*/g, ', ');
const seg = (d) => { const m = /(\d+):(\d\d)/.exec(d || ''); return m ? `PT${Number(m[1])}M${Number(m[2])}S` : undefined; };
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

const L = {
  pt: {
    lang: 'pt-BR', og: 'pt_BR', obras: '/obras/', sobre: '/sobre/', praia: '/', nObras: 'Obras', nSobre: 'Sobre', nImprensa: 'Imprensa', outro: 'English', tObras: 'Obras', pula: 'Pular para o conteúdo',
    lObras: 'Fichas, vídeos e créditos de cada obra. Para ver o conjunto em movimento, entre pela <a href="/">praia</a>: a <a href="/galeria/">Galeria</a>, na areia, ou a <a href="/bateira/">Bateira</a>, no mar.',
    ficha: 'Ficha', tit: 'Título', ano: 'Ano', serie: 'Série', tec: 'Técnica', dur: 'Duração', dim: 'Dimensões', exib: 'Exibição', loop: 'Loop contínuo', aquis: 'Aquisição', aquisT: 'Edição e valores sob consulta', retrato: 'Felipe Conceição, retrato', credito: 'Crédito', copiar: 'Copiar crédito', copiado: 'Copiado',
    areia: 'Ver na Galeria', mar: 'Ver do mar, na Bateira', pedir: 'Pedir master, imagens em alta ou condições de exibição e aquisição', assunto: 'Obra', nota: 'Nota', todas: 'Todas as obras', semVideo: 'Ver o vídeo', poster: 'Imagem da obra', prox: 'Próxima', ant: 'Anterior', dossie: 'Baixar portfólio em PDF',
    dObras: 'Todas as obras de Gigantera (Felipe Conceição): videoarte e escultura digital, com ficha técnica, vídeo e crédito.', fim: 'Ao citar ou publicar, use o crédito da ficha.', somNota: 'A trilha de áudio deste arquivo é silenciosa.', disco: 'Som', discoT: '17 faixas em síntese modular e eletrônica. Toque na Galeria ou no índice da Bateira.', exp: 'Experiências', bateira: 'Uma noite de pesca entre as obras, no navegador, em tempo real. Uns dez minutos, com som.', galeria: 'Espaço tridimensional para andar livre entre as obras.', statement: 'Declaração', processo: 'Processo', cv: 'Trajetória', contato: 'Contato', contatoT: 'Exposições, aquisições, comissões, licenciamento e imprensa.', trad: ''
  },
  en: {
    lang: 'en', og: 'en_US', obras: '/en/works/', sobre: '/en/about/', praia: '/en/', nObras: 'Works', nSobre: 'About', nImprensa: 'Press kit', outro: 'Português', tObras: 'Works', pula: 'Skip to content',
    lObras: 'Details, video and credit line for each work. To see them moving together, enter by the <a href="/en/">beach</a>: the <a href="/galeria/">Gallery</a>, on the sand, or <a href="/bateira/?lang=en">Bateira</a>, at sea, with English subtitles.',
    ficha: 'Details', tit: 'Title', ano: 'Year', serie: 'Series', tec: 'Medium', dur: 'Duration', dim: 'Dimensions', exib: 'Display', loop: 'Continuous loop', aquis: 'Acquisition', aquisT: 'Edition and price on request', retrato: 'Felipe Conceição, portrait', credito: 'Credit line', copiar: 'Copy credit line', copiado: 'Copied',
    areia: 'See in the Gallery', mar: 'See from the sea, in Bateira', pedir: 'Request master file, high resolution images or exhibition and acquisition terms', assunto: 'Work', nota: 'Note', todas: 'All works', semVideo: 'Watch the video', poster: 'Image of the work', prox: 'Next', ant: 'Previous', dossie: 'Download portfolio (PDF)',
    dObras: 'All works by Gigantera (Felipe Conceição): video art and digital sculpture, with details, video and credit line.', fim: 'When quoting or publishing, please use the credit line given.', somNota: 'The audio track of this file is silent.', disco: 'Sound', discoT: '17 tracks in modular and electronic synthesis. Listen in the Gallery or in the Bateira index.', exp: 'Experiences', bateira: 'A night of fishing among the works, in the browser, in real time. About ten minutes, with sound, English subtitles available.', galeria: 'A three-dimensional space to walk freely among the works. Interface in Portuguese.', statement: 'Statement', processo: 'Process', cv: 'Background', contato: 'Contact', contatoT: 'Exhibitions, acquisitions, commissions, licensing and press.', trad: ''
  }
};

export function normal(acervo) { const v = new Set(); return (acervo.obras || []).filter((o) => o && typeof o.id === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(o.id) && o.status !== 'hidden' && !v.has(o.id) && v.add(o.id)); }
const campos = (o, g) => {
  const en = g === 'en' ? o.en || {} : {}, dm = /^(.*?)\s*·/.exec(o.dimensionsOrDuration || ''), dur = /\d+:\d\d/.exec(o.duration || '')?.[0] || '';
  return { tecnica: en.tecnica || o.tecnica || o.materials || '', descricao: en.description || o.description || '', nota: en.curatorialNotes || o.curatorialNotes || '', glosa: g === 'en' && en.title && en.title !== o.title ? titulo(en.title) : '', traduzida: g !== 'en' || !!en.description, dim: g === 'en' ? (dm ? dm[1] : (o.dimensionsOrDuration || '').replace('Dimensões variáveis, tempo real', 'Variable dimensions, real time')) : dm ? dm[1] : o.dimensionsOrDuration || '', dur };
};
const credito = (o, g) => { const c = campos(o, g); return `CONCEIÇÃO, Felipe (Gigantera). ${titulo(o.title)}${c.glosa ? ` (${c.glosa})` : ''}, ${o.year}. ${[c.tecnica, c.dur, c.dim].filter(Boolean).join('. ')}. ${SITE}${L[g].obras}${o.id}/`; };
const cartaz = (o) => (o.leve ? `/bateira/obras/${o.leve}.jpg` : cam(o.imageSrc));
const grande = (o) => cam(o.imageSrc) || cartaz(o);
const prop = (o) => { const n = Number(o.aspectRatioNum); if (n > 0.2 && n < 5) return n; const m = /([\d.]+)\s*[/:x]\s*([\d.]+)/.exec(o.aspectRatio || ''); return m ? m[1] / m[2] : 9 / 16; };

function casca({ g, titulo: t, desc, url, par, corpo, ld, img, classe = '', extra = '' }) {
  const l = L[g], b = { pt: g === 'pt' ? url : par, en: g === 'en' ? url : par };
  return `<!DOCTYPE html>
<html lang="${l.lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<link rel="alternate" hreflang="pt-BR" href="${SITE}${b.pt}">
<link rel="alternate" hreflang="en" href="${SITE}${b.en}">
<link rel="alternate" hreflang="x-default" href="${SITE}${b.pt}">
<meta property="og:type" content="website"><meta property="og:site_name" content="GIGANTERA"><meta property="og:locale" content="${l.og}">
<meta property="og:url" content="${SITE}${url}"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(abs(img))}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/gif" href="/favicon.gif"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#f5f4ef">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..400,0..100;1,9..144,400,0..100&family=Manrope:wght@400;500;600&display=swap">
<link rel="stylesheet" href="/obras/obras.css">
${extra}<script type="application/ld+json">${json(ld)}</script>
</head>
<body class="${classe}">
<a class="pula" href="#c">${l.pula}</a>
<header class="cab"><a class="marca" href="${l.praia}">Gigantera</a><nav aria-label="${g === 'pt' ? 'Principal' : 'Main'}"><a href="${l.obras}"${url.startsWith(l.obras) ? ' aria-current="true"' : ''}>${l.nObras}</a><a href="${l.sobre}"${url === l.sobre ? ' aria-current="true"' : ''}>${l.nSobre}</a><a href="/galeria/?view=media">${l.nImprensa}</a><a href="${par}" hreflang="${g === 'pt' ? 'en' : 'pt-BR'}" lang="${g === 'pt' ? 'en' : 'pt-BR'}">${l.outro}</a></nav></header>
<main id="c">
${corpo}
</main>
<footer class="rod"><p>© ${new Date().getFullYear()} Felipe Conceição. ${l.fim}</p><p><a href="mailto:felipe@pelimotion.art">felipe@pelimotion.art</a> <a href="https://www.instagram.com/gigantera_" rel="noopener">@gigantera_</a></p></footer>
</body>
</html>
`;
}

const artista = { '@type': 'Person', name: 'Felipe Conceição', alternateName: 'Gigantera', url: `${SITE}/sobre/`, sameAs: ['https://www.instagram.com/gigantera_', 'https://pelimotion.art'] };
const ldObra = (o, g) => { const c = campos(o, g); return { '@context': 'https://schema.org', '@type': 'VisualArtwork', name: titulo(o.title), ...(o.en?.title ? { alternateName: titulo(o.en.title) } : {}), url: `${SITE}${L[g].obras}${o.id}/`, image: abs(grande(o)), dateCreated: String(o.year), artMedium: c.tecnica, artform: o.medium === 'video' ? 'Video art' : o.medium === 'interactive' ? 'Digital sculpture' : 'Digital image', description: c.descricao, creator: artista, isPartOf: { '@type': 'CreativeWorkSeries', name: o.series }, ...(o.videoSrc ? { video: { '@type': 'VideoObject', name: titulo(o.title), description: c.descricao || titulo(o.title), thumbnailUrl: abs(cartaz(o)), contentUrl: abs(cam(o.videoSrc)), uploadDate: `${o.year}-01-01`, ...(seg(o.duration) ? { duration: seg(o.duration) } : {}) } } : {}) }; };

function paginaObra(o, i, obras, g, cartoes) {
  const l = L[g], c = campos(o, g), url = `${l.obras}${o.id}/`, par = `${L[g === 'pt' ? 'en' : 'pt'].obras}${o.id}/`, r = prop(o), cr = credito(o, g), v = o.medium === 'video' && cam(o.videoSrc || o.previewSrc);
  const noMar = o.medium !== 'sound' && o.mar?.lugar !== 'fora', viz = (k) => obras[(i + k + obras.length) % obras.length];
  const midia = v ? `<video controls playsinline loop preload="none" poster="${esc(grande(o))}" width="${Math.round(1080)}" height="${Math.round(1080 / r)}"><source src="${esc(v)}" type="video/mp4"><a href="${esc(v)}">${l.semVideo}</a></video>` : `<img src="${esc(grande(o))}" alt="${esc(`${l.poster}: ${titulo(o.title)}`)}" width="1080" height="${Math.round(1080 / r)}">`;
  const linhas = [[l.serie, o.series], [l.ano, o.year], [l.tec, c.tecnica], [l.dur, c.dur], [l.dim, c.dim], [l.exib, o.medium === 'video' && /loop/i.test(o.duration || '') ? l.loop : ''], [l.aquis, o.medium === 'sound' ? '' : l.aquisT]].filter(([, x]) => x);
  const corpo = `<article class="obra" style="--r:${r.toFixed(4)}">
<div class="midia">${midia}</div>
<div class="etiqueta">
<h1>${esc(titulo(o.title))}</h1>${c.glosa ? `<p class="glosa">${esc(c.glosa)}</p>` : ''}
<p class="desc"${c.traduzida ? '' : ' lang="pt-BR"'}>${esc(c.descricao)}</p>${c.nota ? `<p class="nota"${c.traduzida ? '' : ' lang="pt-BR"'}>${esc(c.nota)}</p>` : ''}
<dl>${linhas.map(([k, x]) => `<div><dt>${k}</dt><dd>${esc(x)}</dd></div>`).join('')}</dl>
<p class="cred"><span>${l.credito}</span><q id="cr">${esc(cr)}</q><button type="button" hidden data-copia="${esc(l.copiado)}">${l.copiar}</button></p>
<p class="acoes"><a class="pede" href="mailto:felipe@pelimotion.art?subject=${encodeURIComponent(`${l.assunto}: ${titulo(o.title)}`)}">${l.pedir}</a></p>
<p class="passagens"><a href="/galeria/?obra=${o.id}">${l.areia}</a>${noMar ? `<a href="/bateira/?obra=${o.id}${g === 'en' ? '&amp;lang=en' : ''}">${l.mar}</a>` : ''}</p>
</div>
</article>
<nav class="vizinhas" aria-label="${l.tObras}"><a rel="prev" href="${l.obras}${viz(-1).id}/"><span>${l.ant}</span>${esc(titulo(viz(-1).title))}</a><a href="${l.obras}">${l.todas}</a><a rel="next" href="${l.obras}${viz(1).id}/"><span>${l.prox}</span>${esc(titulo(viz(1).title))}</a></nav>
<script>(()=>{const b=document.querySelector('[data-copia]');if(!b||!navigator.clipboard)return;b.hidden=false;b.onclick=()=>navigator.clipboard.writeText(document.getElementById('cr').textContent).then(()=>{const t=b.textContent;b.textContent=b.dataset.copia;setTimeout(()=>b.textContent=t,2200)}).catch(()=>{})})()</script>`;
  return { arquivo: `${url.slice(1)}index.html`, html: casca({ g, titulo: `${titulo(o.title)}, ${o.year} // Gigantera`, desc: `${c.tecnica}${c.dur ? `, ${c.dur}` : ''}. ${c.descricao}`.slice(0, 300), url, par, corpo, ld: ldObra(o, g), img: cartoes.has(o.leve || o.id) ? `/compartilhar/obras/${o.leve || o.id}.jpg` : '/compartilhar/galeria.jpg' }) };
}
function paginaIndice(obras, g) {
  const l = L[g], url = l.obras, par = L[g === 'pt' ? 'en' : 'pt'].obras, series = [...new Set(obras.map((o) => o.series))];
  let n = 0; // as primeiras capas aparecem sem rolar: sem lazy, e a primeira com prioridade (LCP)
  const carga = () => (n++ === 0 ? 'fetchpriority="high"' : n <= 4 ? 'decoding="async"' : 'loading="lazy"');
  const corpo = `<div class="intro"><h1>${l.tObras}</h1><p>${l.lObras}</p><p><a class="fio" href="/dossie/gigantera-portfolio-${g}.pdf" download>${l.dossie}</a></p></div>
${series.map((s) => `<section class="serie"><h2>${esc(s)}</h2><ul>${obras.filter((o) => o.series === s).map((o) => { const c = campos(o, g), r = prop(o); return `<li style="--r:${r.toFixed(4)}"><a href="${l.obras}${o.id}/"><img src="${esc(cartaz(o))}" alt="" ${carga()} width="540" height="${Math.round(540 / r)}"><span class="leg"><b>${esc(titulo(o.title))}</b>${c.glosa ? `<i>${esc(c.glosa)}</i>` : ''}<span>${o.year}. ${esc(c.tecnica)}${c.dur ? `, ${c.dur}` : ''}</span></span></a></li>`; }).join('')}</ul></section>`).join('\n')}
<section class="serie som"><h2>${l.disco}</h2><p>${l.discoT}</p></section>`;
  return { arquivo: `${url.slice(1)}index.html`, html: casca({ g, titulo: `${l.tObras} // Gigantera, Felipe Conceição`, desc: l.dObras, url, par, corpo, classe: 'p-indice', img: '/compartilhar/galeria.jpg', ld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${l.tObras}, Gigantera`, url: SITE + url, inLanguage: l.lang, author: artista, mainEntity: { '@type': 'ItemList', itemListElement: obras.map((o, i) => ({ '@type': 'ListItem', position: i + 1, name: titulo(o.title), url: `${SITE}${l.obras}${o.id}/` })) } } }) };
}
function paginaSobre(textos, g) {
  const l = L[g], T = textos[g], url = l.sobre, par = L[g === 'pt' ? 'en' : 'pt'].sobre, par2 = (s) => String(s || '').split('\n\n').map((p) => `<p>${esc(p)}</p>`).join('');
  const corpo = `<div class="intro com-retrato"><img class="retrato" src="/sobre/felipe-conceicao.jpg" alt="${esc(l.retrato)}" width="571" height="890"><div><h1>Felipe Conceição</h1><p class="tag">${esc(T.tagline)}</p></div></div>
<div class="sobre"><section>${par2(T.bio)}</section>
<section><h2>${l.statement}</h2>${par2(T.statement)}</section>
${T.processo ? `<section><h2>${l.processo}</h2>${par2(T.processo)}</section>` : ''}
<section><h2>${l.cv}</h2>${T.cv.map(([h, it]) => `<h3>${esc(h)}</h3><ul class="cv">${it.map(([a, b]) => `<li><span>${esc(a)}</span>${esc(b)}</li>`).join('')}</ul>`).join('')}</section>
<section><h2>${l.exp}</h2><p><a class="fio" href="/bateira/${g === 'en' ? '?lang=en' : ''}">Bateira</a>. ${l.bateira}</p><p><a class="fio" href="/galeria/">${g === 'en' ? 'Gallery' : 'Galeria'}</a>. ${l.galeria}</p></section>
<section><h2>${l.contato}</h2><p>${l.contatoT}</p><p><a class="fio" href="mailto:felipe@pelimotion.art">felipe@pelimotion.art</a></p><p><a class="fio" href="https://www.instagram.com/gigantera_" rel="noopener">@gigantera_</a></p><p><a class="fio" href="/dossie/gigantera-portfolio-${g}.pdf" download>${l.dossie}</a></p></section></div>`;
  return { arquivo: `${url.slice(1)}index.html`, html: casca({ g, titulo: `Felipe Conceição // Gigantera`, desc: T.mini, url, par, corpo, img: '/compartilhar/praia.jpg', ld: { '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: { ...artista, description: T.mini, email: 'felipe@pelimotion.art' } } }) };
}
/** base do PDF: capa, texto, trajetoria e uma obra por pagina. Nao vai para o site, so para npm run dossie */
export function dossie(acervo, textos, g, base = '') {
  const l = L[g], T = textos[g], obras = normal(acervo), p = (s) => String(s || '').split('\n\n').map((x) => `<p>${esc(x)}</p>`).join('');
  return `<!DOCTYPE html><html lang="${l.lang}"><head><meta charset="UTF-8"><title>Gigantera, Felipe Conceição. ${g === 'pt' ? 'Portfólio' : 'Portfolio'}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..400,0..100;1,9..144,400,0..100&family=Manrope:wght@400;500;600&display=block"><link rel="stylesheet" href="${base}/obras/dossie.css"></head><body>
<section class="capa"><div><h1>Gigantera</h1><p>Felipe Conceição</p></div><p class="tag">${esc(T.tagline)}</p><p class="pe">${g === 'pt' ? 'Portfólio' : 'Portfolio'}, ${new Date().getFullYear()}<br>gigantera.xyz<br>felipe@pelimotion.art<br>@gigantera_</p></section>
<section class="txt"><h2>${l.nSobre}</h2><div class="col"><img class="retrato" src="${base}/sobre/felipe-conceicao.jpg" alt="">${p(T.bio)}</div></section><section class="txt"><h2>${l.statement}</h2><div class="col">${p(T.statement)}</div></section>${T.processo ? `<section class="txt"><h2>${l.processo}</h2><div class="col">${p(T.processo)}</div></section>` : ''}
<section class="txt"><h2>${l.cv}</h2><div class="col">${T.cv.map(([h, it]) => `<h3>${esc(h)}</h3>${it.map(([a, b]) => `<p class="li"><span>${esc(a)}</span>${esc(b)}</p>`).join('')}`).join('')}</div></section>
${obras.map((o) => { const c = campos(o, g), r = prop(o), u = `${SITE}${l.obras}${o.id}/`; return `<section class="ob" style="--r:${r.toFixed(4)}"><img src="${esc(grande(o).startsWith('/') ? base + grande(o) : grande(o))}" alt=""><div><h2>${esc(titulo(o.title))}</h2>${c.glosa ? `<p class="glosa">${esc(c.glosa)}</p>` : ''}<p class="f">${o.year}<br>${esc(c.tecnica)}${c.dur ? `<br>${c.dur}${/loop/i.test(o.duration || '') ? `, loop` : ''}` : ''}${c.dim ? `<br>${esc(c.dim)}` : ''}</p><p>${esc(c.descricao)}</p><p class="nota">${esc(c.nota)}</p><p class="u"><a href="${u}">${u.replace('https://', '')}</a></p></div></section>`; }).join('')}
</body></html>`;
}
function naoAchou() {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>A maré levou // Gigantera</title><link rel="icon" type="image/gif" href="/favicon.gif"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..400,0..100;1,9..144,400,0..100&family=Manrope:wght@400;500;600&display=swap"><link rel="stylesheet" href="/obras/obras.css"></head><body class="p-404"><main id="c"><h1>A maré levou.</h1><p>Esta página não existe, ou mudou de lugar.</p><p><a class="fio" href="/">Voltar à praia</a> <a class="fio" href="/obras/">Ver as obras</a></p><p lang="en"><a class="fio" href="/en/">The tide took this page. Back to the beach</a></p></main></body></html>\n`;
}
export function mapa(acervo, hoje) {
  const obras = normal(acervo), pares = [['/', '/en/'], ['/obras/', '/en/works/'], ['/sobre/', '/en/about/'], ...obras.map((o) => [`/obras/${o.id}/`, `/en/works/${o.id}/`])];
  const url = (u, p) => `<url><loc>${SITE}${u}</loc><lastmod>${hoje}</lastmod>${p ? `<xhtml:link rel="alternate" hreflang="pt-BR" href="${SITE}${p[0]}"/><xhtml:link rel="alternate" hreflang="en" href="${SITE}${p[1]}"/>` : ''}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pares.flatMap((p) => [url(p[0], p), url(p[1], p)]).join('\n')}\n${['/galeria/', '/bateira/'].map((u) => url(u)).join('\n')}\n</urlset>\n`;
}
export function paginas(acervo, textos, cartoes = new Set()) {
  const obras = normal(acervo), hoje = new Date().toISOString().slice(0, 10);
  return [...['pt', 'en'].flatMap((g) => [paginaIndice(obras, g), paginaSobre(textos, g), ...obras.map((o, i) => paginaObra(o, i, obras, g, cartoes))]), { arquivo: '404.html', html: naoAchou() }, { arquivo: 'sitemap.xml', html: mapa(acervo, hoje) }, { arquivo: 'robots.txt', html: `User-agent: *\nDisallow: /admin\nDisallow: /dj\n\nSitemap: ${SITE}/sitemap.xml\n` }];
}
