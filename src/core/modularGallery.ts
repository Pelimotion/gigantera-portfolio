/**
 * MODULAR GALLERY - Gerador Arquitetural Procedural da Galeria 3D Gigantera
 * Calcula dinamicamente o comprimento do salão, espaçamento e coordenadas de vitrines,
 * pontos contemplativos no piso, caixas acústicas fixadas nas paredes voltadas para o centro,
 * vigas do teto, bancos centrais e limites de movimentação (minZ, maxZ) com base no acervo.
 */

import { Artwork } from '../types/art';

export interface ViewingSpotInfo {
  artworkId: string;
  x: number;
  z: number;
  medium: 'still' | 'video' | 'interactive';
  title: string;
}

export interface SpeakerPlacement {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number; // Radianos: voltada para o centro do salão
  wall: 'left' | 'right';
}

export interface ModularGalleryLayout {
  // Limites da sala
  roomWidth: number;       // Largura total (ex: 28m)
  halfWidth: number;       // x: -14m a +14m
  roomHeight: number;      // Altura total (ex: 12m)
  hallLength: number;      // Comprimento total calculado
  zStart: number;          // Início da galeria (ex: +30m)
  zEnd: number;            // Fim da galeria (ex: -95m)
  entranceZ: number;       // Posição inicial da câmera (ex: +22m)
  backWallZ: number;       // Parede de fundo (ex: zEnd - 4m)
  frontWallZ: number;      // Parede de entrada (ex: zStart + 4m)

  // Layout das Obras
  artworksWithCoords: (Artwork & {
    computedCoords: { x: number; y: number; z: number; rotY: number };
    viewingSpot: ViewingSpotInfo;
  })[];

  // Elementos Arquiteturais
  viewingSpots: ViewingSpotInfo[];
  speakers: SpeakerPlacement[];
  ceilingBeamsZ: number[];
  benchesZ: number[];

  // Limites para o PlayerController
  playerBounds: {
    minZ: number;
    maxZ: number;
    minX: number;
    maxX: number;
  };
}

export function computeModularGalleryLayout(artworks: Artwork[]): ModularGalleryLayout {
  const roomWidth = 28.0;
  const halfWidth = 14.0;
  const roomHeight = 12.0;

  const zStart = 30.0;
  const entranceZ = 24.0;
  const cdStationZ = 18.0;

  // Separação por setor
  const interactiveWorks = artworks.filter((a) => a.medium === 'interactive');
  const videoWorks = artworks.filter((a) => a.medium === 'video');
  const stillWorks = artworks.filter((a) => a.medium === 'still');

  // Intercalar para que os vídeos não fiquem todos juntos
  const interleavedWorks: Artwork[] = [];
  let vIndex = 0;
  let sIndex = 0;
  while (vIndex < videoWorks.length || sIndex < stillWorks.length) {
    if (sIndex < stillWorks.length) interleavedWorks.push(stillWorks[sIndex++]);
    if (sIndex < stillWorks.length) interleavedWorks.push(stillWorks[sIndex++]);
    if (vIndex < videoWorks.length) interleavedWorks.push(videoWorks[vIndex++]);
  }

  const artworksWithCoords: ModularGalleryLayout['artworksWithCoords'] = [];
  const viewingSpots: ViewingSpotInfo[] = [];
  const viewingOffset = 3.6; 

  // 1. The Journey (Staggered Zig-Zag layout for works)
  // Distribuição harmoniosa de Z = +12.0m até Z = -49.2m (logo antes do umbral do Santuário Z = -52.0m)
  const journeyStart = 12.0;
  const journeyTargetEnd = -49.2;
  const count = Math.max(1, interleavedWorks.length - 1);
  const spacingZ = interleavedWorks.length > 1 ? (journeyStart - journeyTargetEnd) / count : 8.5;
  const sideX = 7.5; // Distância da obra do eixo central

  let currentZ = journeyStart;
  interleavedWorks.forEach((art, i) => {
    // Alterna esquerda e direita
    const isLeft = i % 2 === 0;
    const x = isLeft ? -sideX : sideX;
    const z = currentZ;
    
    // Obra encosta na "parede" imaginária (ou defletor), apontando para o centro
    // Esquerda: rotY = Math.PI/2 (90 graus)
    // Direita: rotY = -Math.PI/2 (-90 graus)
    const rotY = isLeft ? Math.PI / 2 : -Math.PI / 2;

    const computedCoords = { x, y: 0.45, z, rotY };

    const spotX = isLeft ? x + viewingOffset : x - viewingOffset;
    const spotZ = z;

    const viewingSpot: ViewingSpotInfo = {
      artworkId: art.id,
      x: spotX,
      z: spotZ,
      medium: art.medium as 'video' | 'still',
      title: art.title
    };

    artworksWithCoords.push({ ...art, computedCoords, viewingSpot });
    viewingSpots.push(viewingSpot);

    currentZ -= spacingZ;
  });

  // 2. The Penumbra Sanctuary (Epic climax at the end - Z = -52m a -94m)
  const centerInteractiveZ = -76.5; // Centro monumental da escultura interativa

  interactiveWorks.forEach((art) => {
    const x = 0.0;
    const z = centerInteractiveZ;
    const rotY = 0.0; // Voltada para a entrada (+Z)

    // Base grounded on floor (world floor is at y = -3.20m)
    const computedCoords = { x, y: 0.0, z, rotY };

    // Ponto de visualização ótimo
    const spotX = x;
    const spotZ = z + viewingOffset * 1.35;

    const viewingSpot: ViewingSpotInfo = {
      artworkId: art.id,
      x: spotX,
      z: spotZ,
      medium: 'interactive',
      title: art.title
    };

    artworksWithCoords.push({ ...art, computedCoords, viewingSpot });
    viewingSpots.push(viewingSpot);
  });

  // Fim do salão do santuário e parede de fundo da projeção
  const zEnd = -90.0;
  const backWallZ = -94.0;
  const frontWallZ = zStart + 4.0;
  const hallLength = Math.abs(frontWallZ - backWallZ);

  // 3. Distribuição de Vigas de Teto (A cada 14m)
  const ceilingBeamsZ: number[] = [];
  for (let z = zStart + 2; z >= zEnd - 2; z -= 14.0) {
    ceilingBeamsZ.push(z);
  }

  // 4. Distribuição de Bancos Monolíticos no Corredor Central (termina antes do santuário do Espinhaço Z ≈ -52m)
  const benchesZ: number[] = [];
  const benchSpacing = 22.0;
  for (let z = 8.0; z >= -48.0; z -= benchSpacing) {
    benchesZ.push(z);
  }

  // 5. Caixas Acústicas Montadas nas Paredes Laterais Voltadas para o Centro
  // Parede Esquerda (x = -13.2m): rotY = Math.PI / 2 (90°) -> aponta para +X (centro)
  // Parede Direita (x = +13.2m): rotY = -Math.PI / 2 (-90°) -> aponta para -X (centro)
  const speakers: SpeakerPlacement[] = [];
  const spkWallOffset = 13.2;
  const spkInterval = 18.0;
  let spkCount = 0;

  for (let z = cdStationZ; z >= zEnd + 6.0; z -= spkInterval) {
    speakers.push({
      id: `spk-left-${spkCount}`,
      x: -spkWallOffset,
      y: 1.8,
      z,
      rotY: Math.PI / 2, // Aponta da parede esquerda para o centro
      wall: 'left'
    });

    speakers.push({
      id: `spk-right-${spkCount}`,
      x: spkWallOffset,
      y: 1.8,
      z: z - 4.0, // Levemente defasado para enriquecer o campo acústico difuso
      rotY: -Math.PI / 2, // Aponta da parede direita para o centro
      wall: 'right'
    });

    spkCount++;
  }

  return {
    roomWidth,
    halfWidth,
    roomHeight,
    hallLength,
    zStart,
    zEnd,
    entranceZ,
    backWallZ,
    frontWallZ,
    artworksWithCoords,
    viewingSpots,
    speakers,
    ceilingBeamsZ,
    benchesZ,
    playerBounds: {
      // a parede lateral esta em x = +-15 e a do fundo em backWallZ: o visitante chega a um passo delas
      minZ: backWallZ + 1.8,
      maxZ: zStart - 4.0,
      minX: -13.9,
      maxX: 13.9
    }
  };
}

let cachedOrderedArtworks: ModularGalleryLayout['artworksWithCoords'] | null = null;
export function getGalleryOrderedArtworks(artworks: Artwork[]): ModularGalleryLayout['artworksWithCoords'] {
  if (!cachedOrderedArtworks || cachedOrderedArtworks.length !== artworks.length) {
    const layout = computeModularGalleryLayout(artworks);
    cachedOrderedArtworks = layout.artworksWithCoords;
  }
  return cachedOrderedArtworks;
}
