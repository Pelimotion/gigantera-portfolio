import { Artwork, PressKitAsset, MasterWorkAsset } from '../types/art';
import { ACERVO } from './acervo';
import textos from './textos.json';
import { AUTHORIAL_TRACKS_CATALOG } from './artworks';

export const ARTIST_INFO = {
  name: 'Felipe Conceição',
  alias: 'Gigantera',
  role: 'Vídeo Arte, Mídia Generativa & Som Experimental',
  location: 'Itajaí, Santa Catarina, Brasil',
  contactEmail: 'felipe@pelimotion.art',
  portfolioUrl: 'https://pelimotion.art',
  galleryUrl: 'https://gigantera.xyz',
  instagramUrl: 'https://www.instagram.com/gigantera_',
  /** pasta publica de masters. Vazio = o site oferece o pedido por e-mail. Edital desclassifica link que nao abre */
  cloudDriveUrl: ''
};

/** series do acervo, na ordem em que aparecem: trocar obras atualiza o curriculo */
const SERIES = [...new Map(ACERVO.obras.map((o) => [o.series, o.year] as const)).entries()].map(([n, a]) => `${a}  ${n}`).join('\n');

/**
 * Textos Institucionais Canônicos do Projeto GIGANTERA
 * Fonte unica: textos.json (tambem usada por /sobre/, /en/about/ e pelo dossie)
 * O pavilhão 3D é o portfólio imersivo do artista.
 * O projeto artístico substantivo é GIGANTERA.
 */
export const GIGANTERA_TEXTOS_CANONICOS = {
  tagline: textos.pt.tagline,
  miniBio: textos.pt.mini,
  bioShort: textos.pt.bio,
  bioInstitutional: textos.pt.bioLonga,
  artistStatement: textos.pt.statement,
  processNotes: textos.pt.processo,
  cvSkeleton: `FELIPE CONCEIÇÃO (GIGANTERA)\nItajaí, Santa Catarina, Brasil\nfelipe@pelimotion.art · https://gigantera.xyz · https://www.instagram.com/gigantera_\n\n${textos.pt.cv.map(([h, itens]) => `${String(h).toUpperCase()}\n${(itens as string[][]).map(([a, b]) => `${a.padEnd(6)}${b}`).join('\n')}`).join('\n\n')}\n\nSÉRIES\n${SERIES}`
};

export const CURATORIAL_STATEMENTS = {
  tagline: GIGANTERA_TEXTOS_CANONICOS.tagline,
  miniBio: GIGANTERA_TEXTOS_CANONICOS.miniBio,
  bioPt: GIGANTERA_TEXTOS_CANONICOS.bioShort,
  bioShort: GIGANTERA_TEXTOS_CANONICOS.bioShort,
  bioInstitutional: GIGANTERA_TEXTOS_CANONICOS.bioInstitutional,
  bioEn: textos.en.bio,
  taglineEn: textos.en.tagline,
  statementPt: GIGANTERA_TEXTOS_CANONICOS.artistStatement,
  statementEn: textos.en.statement,
  processNotes: GIGANTERA_TEXTOS_CANONICOS.processNotes,
  cvSkeleton: GIGANTERA_TEXTOS_CANONICOS.cvSkeleton
};

/** tamanho do arquivo web no Bunny, medido em 2026-12-03. Sem medida, a ficha nao mostra peso */
export const PESO_WEB: Record<string, string> = {
  'tetrapode-concreto-pixel': '71,8 MB', 'tetrapode-tecnologia-morta': '60,7 MB', 'nostalgia-monolito-costeiro': '56,9 MB', 'cine-itajai-molhes': '48,7 MB', 'aparecida-rogai-por-nos': '21,9 MB',
  'espinhaco-projecao-tecido': '55,6 MB', 'espinhaco-giant-mullets': '19,3 MB', 'espinhaco-matriz-pontos': '41,4 MB', 'espinhaco-abissal-tracao': '65,6 MB', 'espinhaco-mockup-tv': '60,0 MB'
};
/** legenda de catalogo: CONCEICAO, Felipe. Titulo, ano. Tecnica, duracao, dimensoes. */
export const creditoDaObra = (o: Artwork) => `CONCEIÇÃO, Felipe (Gigantera). ${o.title}, ${o.year}. ${[o.tecnica || o.materials, o.dimensionsOrDuration].filter(Boolean).join('. ')}. https://gigantera.xyz/obras/${o.id}/`;

export const PRESS_KIT_ASSETS: PressKitAsset[] = [
  {
    id: 'press-tagline',
    category: 'bio',
    title: 'Tagline Oficial // GIGANTERA',
    description: 'Linha sintética para assinatura de e-mail, bio de redes e cabeçalho de apresentações.',
    format: 'TXT',
    resolutionOrSize: '1 linha · 54 chars',
    copyableContent: GIGANTERA_TEXTOS_CANONICOS.tagline,
    status: 'ready'
  },
  {
    id: 'press-bio-short',
    category: 'bio',
    title: 'Biografia Oficial (~150 palavras)',
    description: 'Padrão para editais, festivais, mostras coletivas e catálogos.',
    format: 'TXT / MD',
    resolutionOrSize: '150 palavras · 1.2 KB',
    copyableContent: GIGANTERA_TEXTOS_CANONICOS.bioShort,
    status: 'ready'
  },
  {
    id: 'press-bio-institutional',
    category: 'bio',
    title: 'Biografia Institucional Completa (~280 palavras)',
    description: 'Versão aprofundada para matérias de imprensa, catálogos extensos e inscrições de grande porte.',
    format: 'TXT / MD',
    resolutionOrSize: '280 palavras · 2.1 KB',
    copyableContent: GIGANTERA_TEXTOS_CANONICOS.bioInstitutional,
    status: 'ready'
  },
  {
    id: 'press-statement-gigantera',
    category: 'statement',
    title: 'Artist Statement Oficial (1ª Pessoa)',
    description: 'Declaração conceitual em primeira pessoa sobre a pesquisa artística de Gigantera.',
    format: 'TXT / MD',
    resolutionOrSize: '260 palavras · 1.8 KB',
    copyableContent: GIGANTERA_TEXTOS_CANONICOS.artistStatement,
    status: 'ready'
  },
  {
    id: 'press-process-notes',
    category: 'process',
    title: 'Nota de Processo e Materiais',
    description: 'Como o trabalho é feito: mídia generativa, creative coding, projeção e síntese sonora.',
    format: 'TXT / MD',
    resolutionOrSize: '110 palavras · 800 B',
    copyableContent: GIGANTERA_TEXTOS_CANONICOS.processNotes,
    status: 'ready'
  },
  {
    id: 'press-cv-skeleton',
    category: 'cv',
    title: 'Currículo / Trajetória Artística',
    description: 'Cronologia de atuação, lançamentos das séries e histórico profissional.',
    format: 'TXT / MD',
    resolutionOrSize: 'Estrutura Curatorial',
    copyableContent: GIGANTERA_TEXTOS_CANONICOS.cvSkeleton,
    status: 'ready'
  },
  {
    id: 'press-logos-vector',
    category: 'logos',
    title: 'Logotipo em vetor',
    description: 'Assinatura do projeto para programas, cartazes e catálogos.',
    format: 'SVG',
    resolutionOrSize: 'Vetor Escalável',
    fileUrl: '/logo.svg',
    previewUrl: '/logo.svg',
    status: 'ready'
  },
  {
    id: 'press-exhibition-release',
    category: 'release',
    title: 'Press Release Oficial do Projeto GIGANTERA',
    description: 'Documento oficial com contextualização poética, herança caiçara e sinopses das séries.',
    format: 'PDF / TXT',
    resolutionOrSize: 'Documento Editorial',
    fileUrl: '',
    copyableContent: `# PRESS RELEASE // GIGANTERA\nArtista: Felipe Conceição\nAno: 2026\n\nTAGLINE:\n${GIGANTERA_TEXTOS_CANONICOS.tagline}\n\nBIOGRAFIA:\n${GIGANTERA_TEXTOS_CANONICOS.bioShort}\n\nARTIST STATEMENT:\n${GIGANTERA_TEXTOS_CANONICOS.artistStatement}\n\nPROCESSO & MATERIAIS:\n${GIGANTERA_TEXTOS_CANONICOS.processNotes}\n\nSÉRIES EM EXIBIÇÃO:\n${SERIES}\n- Disco Gigantera, 17 faixas.`,
    status: 'ready'
  }
];

export const MASTER_AUDIO_CATALOG: MasterWorkAsset[] = AUTHORIAL_TRACKS_CATALOG.map((track) => {
  const citationCredit = `CONCEIÇÃO, Felipe (Gigantera). "${track.title}" [Faixa ${track.trackNumber}]. In: GIGANTERA (Álbum Original), ${track.year}. Síntese Modular e Sound Design, ${track.duration}, ${track.bpm} BPM. Disponível em: https://gigantera.xyz.`;

  return {
    id: `master-audio-${track.id}`,
    artworkId: track.id,
    title: `Faixa ${track.trackNumber}: ${track.title}`,
    series: track.series,
    medium: 'sound',
    year: track.year,
    materials: `Síntese Sonora Modular, ${track.genre}, ${track.bpm} BPM`,
    masterFormat: 'Estéreo',
    dimensionsOrDuration: `${track.duration} min · ${track.bpm} BPM`,
    colorSpace: '',
    fileSizeApprox: '',
    previewSrc: track.coverImage,
    downloadUrl: track.fullSrc,
    cloudStorageUrl: ARTIST_INFO.cloudDriveUrl,
    citationCredit,
    curatorialStatement: track.description
  };
});
