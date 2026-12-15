import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useAppStore } from '../../core/store';
import { ARTWORKS_CATALOG, BUNNY_CDN_GIGANTERA, cleanBase } from '../../data/artworks';
import { Artwork } from '../../types/art';
import { TOKENS } from '../../tokens';
import { soundEngine } from '../../core/soundEngine';
import { CDViewmodel3D } from './CDViewmodel3D';
import { PlayerController } from '../../core/playerController';
import { computeModularGalleryLayout, ViewingSpotInfo } from '../../core/modularGallery';
import { malhaDoEspinhaco } from '../../core/espinhacoMalha';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/**
 * Gerador procedural de textura de piso: Microcimento / Marmorite Alabastro claro
 * com juntas de dilatação de placas de 2x2 metros, agregados minerais finos e reflexo aveludado suave.
 */
function createFloorTexture(isLight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Tom de base marmorite alabastro contemporâneo (nunca branco estourado)
  ctx.fillStyle = isLight ? '#eae7df' : '#121514';
  ctx.fillRect(0, 0, 1024, 1024);

  const imgData = ctx.getImageData(0, 0, 1024, 1024);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    // Micro-granulação mineral e agregados de quartzo/calcário
    const noise = (Math.random() - 0.5) * (isLight ? 14 : 9);
    data[i] = Math.min(255, Math.max(0, data[i] + noise));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + noise));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + noise));
  }
  ctx.putImageData(imgData, 0, 0);

  // Manchas orgânicas amplas (sujeira e marcas de uso/dedos)
  const smudgeCount = isLight ? 40 : 25;
  for (let i = 0; i < smudgeCount; i++) {
    const sx = Math.random() * 1024;
    const sy = Math.random() * 1024;
    const sSize = 20 + Math.random() * 120;
    const sOpacity = Math.random() * (isLight ? 0.04 : 0.06);
    ctx.beginPath();
    ctx.arc(sx, sy, sSize, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${isLight ? '0,0,0' : '255,255,255'}, ${sOpacity})`;
    ctx.fill();
    // Adicionar também algumas marcas ovais mais afiadas (esfregões/marcas de sapato)
    if (Math.random() > 0.5) {
      ctx.beginPath();
      ctx.ellipse(sx + 50, sy + 50, sSize * 0.4, sSize * 0.1, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${isLight ? '0,0,0' : '200,200,200'}, ${sOpacity * 1.5})`;
      ctx.fill();
    }
  }

  // Juntas de dilatação sutis e elegantes
  ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, 1024, 1024);
  ctx.beginPath();
  ctx.moveTo(512, 0);
  ctx.lineTo(512, 1024);
  ctx.moveTo(0, 512);
  ctx.lineTo(1024, 512);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 44);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Gerador procedural de textura de parede: Gesso arquitectural mate de museu
 * com micro-relevo tátil, leve textura de rolo e suave oclusão ambiental vertical
 */
function createWallTexture(isLight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Tom de cal/gesso arquitetural contemporâneo acolhedor e sólido
  const baseFill = isLight ? '#edeae2' : '#111413';
  ctx.fillStyle = baseFill;
  ctx.fillRect(0, 0, 1024, 1024);

  // Leve gradiente vertical de oclusão ambiental (base e topo suavemente mais profundos)
  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0.0, isLight ? 'rgba(0,0,0,0.06)' : 'rgba(0,0,0,0.22)');
  grad.addColorStop(0.12, 'rgba(0,0,0,0)');
  grad.addColorStop(0.88, 'rgba(0,0,0,0)');
  grad.addColorStop(1.0, isLight ? 'rgba(0,0,0,0.07)' : 'rgba(0,0,0,0.25)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  const imgData = ctx.getImageData(0, 0, 1024, 1024);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = (Math.random() - 0.5) * (isLight ? 9 : 6);
    data[i] = Math.min(255, Math.max(0, data[i] + grain));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + grain));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + grain));
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Gerador procedural de Normal Map para piso marmorite/microcimento:
 * Converte ranhuras das juntas de dilatação e micro-relevo mineral em vetores normais tangentes (RGB).
 */
function createFloorNormalTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const height = new Float32Array(size * size);
  for (let i = 0; i < height.length; i++) {
    height[i] = 128 + (Math.random() - 0.5) * 16;
  }

  // Juntas de dilatação em cruz e bordas
  const drawJoint = (x0: number, y0: number, x1: number, y1: number) => {
    if (x0 === x1) {
      const x = Math.floor(x0);
      for (let y = 0; y < size; y++) {
        for (let dx = -1; dx <= 1; dx++) {
          const px = Math.min(size - 1, Math.max(0, x + dx));
          height[y * size + px] -= (2 - Math.abs(dx)) * 18;
        }
      }
    } else {
      const y = Math.floor(y0);
      for (let x = 0; x < size; x++) {
        for (let dy = -1; dy <= 1; dy++) {
          const py = Math.min(size - 1, Math.max(0, y + dy));
          height[py * size + x] -= (2 - Math.abs(dy)) * 18;
        }
      }
    }
  };

  drawJoint(0, 0, 0, size);
  drawJoint(size - 1, 0, size - 1, size);
  drawJoint(0, 0, size, 0);
  drawJoint(0, size - 1, size, size - 1);
  drawJoint(size / 2, 0, size / 2, size);
  drawJoint(0, size / 2, size, size / 2);

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;
  const strength = 1.8;

  for (let y = 0; y < size; y++) {
    const yPrev = (y - 1 + size) % size;
    const yNext = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xPrev = (x - 1 + size) % size;
      const xNext = (x + 1) % size;

      const dx = (height[y * size + xNext] - height[y * size + xPrev]) * strength;
      const dy = (height[yNext * size + x] - height[yPrev * size + x]) * strength;

      let nx = -dx;
      let ny = -dy;
      let nz = 128.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1.0;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * size + x) * 4;
      data[idx] = Math.floor((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.floor((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.floor((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 44);
  return tex;
}

/**
 * Gerador procedural de Normal Map para paredes:
 * Simula a rugosidade de rolo de lã e micro-ondulações de gesso arquitectural de museu.
 */
function createWallNormalTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const rollerGrain = (Math.random() - 0.5) * 14;
      const ripple = Math.sin(x * 0.12) * Math.cos(y * 0.08) * 4;
      height[y * size + x] = 128 + rollerGrain + ripple;
    }
  }

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;
  const strength = 1.4;

  for (let y = 0; y < size; y++) {
    const yPrev = (y - 1 + size) % size;
    const yNext = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xPrev = (x - 1 + size) % size;
      const xNext = (x + 1) % size;

      const dx = (height[y * size + xNext] - height[y * size + xPrev]) * strength;
      const dy = (height[yNext * size + x] - height[yPrev * size + x]) * strength;

      let nx = -dx;
      let ny = -dy;
      let nz = 140.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1.0;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * size + x) * 4;
      data[idx] = Math.floor((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.floor((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.floor((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 4);
  return tex;
}

/**
 * Gerador procedural de Normal Map para Prata Martelada / Aço Fosco Escovado:
 * Simula facetas convexas/côncavas de batidas sutis de martelo de ourivesaria (Voronoi/micro-células)
 * combinadas com estrias finas de escovação metálica acetinada.
 */
function createHammeredMetalNormalTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const height = new Float32Array(size * size);

  // Sementes esparsas de batida de martelo (dimples/células de ourivesaria)
  const numDimples = 72;
  const dimples: { x: number; y: number; r: number; depth: number }[] = [];
  for (let i = 0; i < numDimples; i++) {
    dimples.push({
      x: Math.random() * size,
      y: Math.random() * size,
      r: 28 + Math.random() * 38,
      depth: 18 + Math.random() * 22
    });
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = 128;
      // Adiciona estrias finas de aço fosco
      h += (Math.random() - 0.5) * 8 + Math.sin(x * 0.45 + y * 0.15) * 4;

      // Adiciona cavidades de martelamento com decaimento suave
      for (let d = 0; d < numDimples; d++) {
        const dimp = dimples[d];
        const dx = Math.min(Math.abs(x - dimp.x), size - Math.abs(x - dimp.x));
        const dy = Math.min(Math.abs(y - dimp.y), size - Math.abs(y - dimp.y));
        const distSq = dx * dx + dy * dy;
        const rSq = dimp.r * dimp.r;
        if (distSq < rSq) {
          const factor = 1.0 - distSq / rSq;
          h -= Math.sin(factor * Math.PI * 0.5) * dimp.depth;
        }
      }
      height[y * size + x] = h;
    }
  }

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let y = 0; y < size; y++) {
    const ym1 = (y - 1 + size) % size;
    const yp1 = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm1 = (x - 1 + size) % size;
      const xp1 = (x + 1) % size;

      const dX = (height[y * size + xp1] - height[y * size + xm1]) * 1.6;
      const dY = (height[yp1 * size + x] - height[ym1 * size + x]) * 1.6;

      let nx = -dX;
      let ny = -dY;
      let nz = 128.0;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1.0;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * size + x) * 4;
      data[idx] = Math.floor((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.floor((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.floor((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const hTex = new THREE.CanvasTexture(canvas);
  hTex.wrapS = THREE.RepeatWrapping;
  hTex.wrapT = THREE.RepeatWrapping;
  hTex.repeat.set(6, 6);
  return hTex;
}

/**
 * Gerador procedural de textura para o piso do Santuário da Obra Interativa:
 * Ardósia/Basalto escuro mineral com degradê longitudinal suave (do tom da galeria para o grafite profundo),
 * agregados finos de quartzo, juntas de dilatação sutis e nunca 100% preto chapado.
 */
function createSanctuaryFloorTexture(isLight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Gradiente longitudinal correto (Three.js V=0 no fundo y=1024 corresponde à entrada Z=-52m):
  // y = 1024 (Entrada): tom original do piso da galeria
  // y = 0    (Fundo): ardósia/basalto escuro mineral texturizado (nunca preto puro)
  const grad = ctx.createLinearGradient(0, 1024, 0, 0);
  if (isLight) {
    grad.addColorStop(0.0, '#eae7df');  // Entrada (Z = -52m): idêntico ao piso da galeria
    grad.addColorStop(0.22, '#d6d2c8'); // Início suave da transição
    grad.addColorStop(0.50, '#757a76'); // Meio-tom ardósia mineral
    grad.addColorStop(0.80, '#353a37'); // Basalto cinza escuro
    grad.addColorStop(1.0, '#242826');  // Fundo (Z = -94m): ardósia profunda (nunca preto chapado)
  } else {
    grad.addColorStop(0.0, '#121514');  // Entrada (Z = -52m): idêntico ao piso da galeria dark
    grad.addColorStop(0.22, '#131615'); // Suave fade
    grad.addColorStop(0.50, '#101312'); // Transição mineral sutil
    grad.addColorStop(0.80, '#0d0f0e'); // Basalto grafite
    grad.addColorStop(1.0, '#0a0c0b');  // Fundo (Z = -94m): mineral profundo elegante (nunca 0x000000)
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Textura mineral tátil realista no piso escuro:
  // Granulação mineral microscópica, microcristais de quartzo e ruído tátil
  const imgData = ctx.getImageData(0, 0, 1024, 1024);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const yCoord = Math.floor((i / 4) / 1024);
    // Mais granulação e detalhes táteis conforme se aproxima do fundo escuro (y < 700)
    const darkZoneWeight = Math.min(1.0, Math.max(0.35, (1024 - yCoord) / 1024));
    const grain = (Math.random() - 0.5) * (isLight ? 14 : 10) * darkZoneWeight;
    const fleck = Math.random() > 0.982 ? (isLight ? 32 : 24) * darkZoneWeight : 0;
    data[i] = Math.min(255, Math.max(0, data[i] + grain + fleck));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + grain + fleck));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + grain + fleck));
  }
  ctx.putImageData(imgData, 0, 0);

  // Manchas minerais orgânicas, veios de pedra e esfumados de abrasão
  for (let s = 0; s < 45; s++) {
    const sx = Math.random() * 1024;
    const sy = Math.random() * 800;
    const sSize = 40 + Math.random() * 140;
    const sOpacity = Math.random() * (isLight ? 0.045 : 0.035);
    ctx.beginPath();
    ctx.arc(sx, sy, sSize, 0, Math.PI * 2);
    ctx.fillStyle = isLight ? `rgba(255,255,255,${sOpacity})` : `rgba(160,200,190,${sOpacity})`;
    ctx.fill();
  }

  // Veios e fissuras sutis de pedra de ardósia natural no trecho escuro
  ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1.0;
  for (let v = 0; v < 8; v++) {
    let vx = Math.random() * 1024;
    let vy = Math.random() * 650;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    for (let seg = 0; seg < 4; seg++) {
      vx += (Math.random() - 0.5) * 80;
      vy += (Math.random() - 0.3) * 60;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  // Juntas de dilatação arquiteturais de placas de ardósia (seccionadas)
  ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(340, 0); ctx.lineTo(340, 750);
  ctx.moveTo(680, 0); ctx.lineTo(680, 750);
  ctx.moveTo(0, 360); ctx.lineTo(1024, 360);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Gerador procedural de textura para as paredes do Santuário:
 * Gesso acústico profundo com degradê que acompanha o piso, micro-relevo tátil e oclusão vertical.
 */
function createSanctuaryWallTexture(isLight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Gradiente horizontal (da entrada da sala ao fundo Z)
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  if (isLight) {
    grad.addColorStop(0.0, '#edeae2');
    grad.addColorStop(0.4, '#8a8d88');
    grad.addColorStop(1.0, '#2b2f2d');
  } else {
    grad.addColorStop(0.0, '#111413');
    grad.addColorStop(0.4, '#0f1110');
    grad.addColorStop(1.0, '#090b0a');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Oclusão vertical (rodapé e teto mais profundos)
  const vGrad = ctx.createLinearGradient(0, 0, 0, 1024);
  vGrad.addColorStop(0.0, 'rgba(0,0,0,0.28)');
  vGrad.addColorStop(0.12, 'rgba(0,0,0,0)');
  vGrad.addColorStop(0.88, 'rgba(0,0,0,0)');
  vGrad.addColorStop(1.0, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 1024, 1024);

  const imgData = ctx.getImageData(0, 0, 1024, 1024);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = (Math.random() - 0.5) * (isLight ? 8 : 5);
    data[i] = Math.min(255, Math.max(0, data[i] + grain));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + grain));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + grain));
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Gerador procedural de mapa de rugosidade para os vidros das vitrines:
 * Simula a presença física do vidro com sutis impressões digitais nas bordas,
 * leves marcas de limpeza de museu e reflexo não uniforme.
 */
function createGlassRoughnessTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base com rugosidade baixa (vidro polido limpo)
  ctx.fillStyle = '#101010';
  ctx.fillRect(0, 0, 512, 512);

  // Micro-marcas e manchas táteis suaves de visitantes nas bordas inferiores
  for (let b = 0; b < 14; b++) {
    const rx = 30 + Math.random() * 452;
    const ry = 340 + Math.random() * 150;
    const rad = 15 + Math.random() * 32;
    const smg = ctx.createRadialGradient(rx, ry, 0, rx, ry, rad);
    smg.addColorStop(0, 'rgba(80, 80, 80, 0.42)');
    smg.addColorStop(0.5, 'rgba(50, 50, 50, 0.22)');
    smg.addColorStop(1, 'rgba(16, 16, 16, 0)');
    ctx.fillStyle = smg;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Marcas de flanela / limpeza suave de museu
  ctx.strokeStyle = 'rgba(60, 60, 60, 0.15)';
  ctx.lineWidth = 18;
  for (let s = 0; s < 4; s++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * 512, Math.random() * 512);
    ctx.bezierCurveTo(
      Math.random() * 512, Math.random() * 512,
      Math.random() * 512, Math.random() * 512,
      Math.random() * 512, Math.random() * 512
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Gerador procedural da Plaquinha Física 3D de cada obra com tipografia brutalista/minimalista
 */
function createPlaqueTexture(art: Artwork, index: number, isLight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 280;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isLight ? '#fbfbfa' : '#141716';
  ctx.fillRect(0, 0, 1024, 280);

  ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, 1012, 268);

  ctx.fillStyle = isLight ? '#b88d34' : '#e4c379';
  ctx.fillRect(28, 28, 6, 220);

  const numStr = String(index + 1).padStart(2, '0');
  ctx.fillStyle = isLight ? '#0d0f0e' : '#f4f3ef';
  // Título maior e mais legível
  ctx.font = 'bold 48px "Space Mono", monospace';
  ctx.textAlign = 'left';
  // Truncar título longo para não ultrapassar a largura
  let titleText = `${numStr}. ${art.title.toUpperCase()}`;
  if (art.medium === 'interactive') {
    titleText += ' ✦ OBRA INTERATIVA';
  }
  if (ctx.measureText(titleText).width > 880) {
    titleText = `${numStr}. ${art.title.toUpperCase().substring(0, 18)}...`;
  }
  ctx.fillText(titleText, 52, 90);

  ctx.fillStyle = isLight ? '#484d4a' : '#c8d0cc';
  ctx.font = '600 28px "Space Mono", monospace';
  const mediumStr = art.medium === 'video'
    ? 'VITRINE CINÉTICA // LOOP'
    : (art.medium === 'interactive' ? 'OBRA INTERATIVA // INSTALAÇÃO' : 'IMPRESSO GICLÉE EM VIDRO');
  ctx.fillText(`${art.year} · ${mediumStr}`, 52, 142);

  ctx.font = '400 22px "Space Mono", monospace';
  ctx.fillStyle = isLight ? '#7a807c' : '#7a8480';
  ctx.fillText(`PELIMOTION // ${art.series || 'GIGANTERA'}`, 52, 190);

  ctx.font = 'bold 20px "Space Mono", monospace';
  ctx.fillStyle = isLight ? '#b88d34' : '#e4c379';
  const ctaText = art.medium === 'interactive' ? '[E] ENTRAR' : '[E] INSPECIONAR';
  ctx.fillText(ctaText, 52, 240);

  ctx.textAlign = 'right';
  ctx.fillStyle = isLight ? '#8a908c' : '#4d5551';
  ctx.font = '18px "Space Mono", monospace';
  ctx.fillText(`PLM-${numStr}`, 990, 90);

  const bcX = 870;
  const bcY = 120;
  ctx.fillStyle = isLight ? '#222' : '#ccc';
  const bars = [2, 1, 3, 1, 2, 4, 1, 2, 3, 1, 4, 2];
  let curX = bcX;
  for (let b = 0; b < bars.length; b++) {
    ctx.fillRect(curX, bcY, bars[b] * 2, 60);
    curX += bars[b] * 2 + 3;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Gerador procedural da Textura Tátil do Móvel de Exibição do CD (Carvalho Ebanizado Canelado / Concreto Grafite)
 */
function createPedestalFurnitureTexture(isLight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Cor base rica e arquitetural (não é preto chapado)
  const baseColor = isLight ? '#dedad0' : '#272b29';
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  // Canelado / ripado arquitetural com relevo e luz simulada (fluted slats)
  const slatWidth = 16;
  for (let x = 0; x < 512; x += slatWidth) {
    // Sombra do friso
    ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(0, 0, 0, 0.32)';
    ctx.fillRect(x, 0, 4, 512);
    // Face principal
    ctx.fillStyle = isLight ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(x + 4, 0, 10, 512);
    // Chanfro direito suave
    ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(0, 0, 0, 0.15)';
    ctx.fillRect(x + 14, 0, 2, 512);
  }

  // Micro-granulação tátil realista
  const imgData = ctx.getImageData(0, 0, 512, 512);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = (Math.random() - 0.5) * (isLight ? 10 : 8);
    data[i] = Math.min(255, Math.max(0, data[i] + grain));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + grain));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + grain));
  }
  ctx.putImageData(imgData, 0, 0);

  // Gradiente vertical de ambient occlusion arquitetural
  const aoGrad = ctx.createLinearGradient(0, 0, 0, 512);
  aoGrad.addColorStop(0.0, isLight ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.38)');
  aoGrad.addColorStop(0.12, 'rgba(0,0,0,0.0)');
  aoGrad.addColorStop(0.85, 'rgba(0,0,0,0.0)');
  aoGrad.addColorStop(1.0, isLight ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.44)');
  ctx.fillStyle = aoGrad;
  ctx.fillRect(0, 0, 512, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 2);
  return texture;
}

/**
 * Gerador procedural da Plaquinha Física 3D do Pedestal de CD
 */
function createPedestalPlaqueTexture(isLight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isLight ? '#fbfbfa' : '#141716';
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.strokeRect(6, 6, 1012, 244);

  ctx.fillStyle = isLight ? '#d94726' : '#ff6b4a';
  ctx.fillRect(28, 28, 6, 200);

  ctx.fillStyle = isLight ? '#0d0f0e' : '#f4f3ef';
  ctx.font = 'bold 34px "Space Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('00. ESTAÇÃO DE ÁUDIO POV // JEWEL CASE', 52, 78);

  ctx.fillStyle = isLight ? '#484d4a' : '#909692';
  ctx.font = '600 22px "Space Mono", monospace';
  ctx.fillText('FELIPE CONCEIÇÃO // ÁLBUM AUTORAL COM 17 FAIXAS ORIGINAIS', 52, 126);

  ctx.font = '400 20px "Space Mono", monospace';
  ctx.fillStyle = isLight ? '#7a807c' : '#68706c';
  ctx.fillText('ESTOJO FÍSICO DE CD 3D INTERATIVO · FOLHEIE AS FAIXAS COM O MOUSE', 52, 170);

  ctx.font = 'bold 18px "Space Mono", monospace';
  ctx.fillStyle = isLight ? '#d94726' : '#ff6b4a';
  ctx.fillText("[E] / [CLIQUE] PEGAR CD EM PRIMEIRA PESSOA", 52, 214);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const GalleryScene3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const theme = useAppStore((s) => s.theme);
  const cameraTargetZ = useAppStore((s) => s.cameraTargetZ);
  const updateCameraZ = useAppStore((s) => s.updateCameraZ);
  const setProximityArtwork = useAppStore((s) => s.setProximityArtwork);
  const setHoveredArtwork = useAppStore((s) => s.setHoveredArtwork);
  const openCinema = useAppStore((s) => s.openCinema);
  const cinemaArtwork = useAppStore((s) => s.cinemaArtwork);
  const isAudioPlaying = useAppStore((s) => s.isAudioPlaying);
  const setIntroPhase = useAppStore((s) => s.setIntroPhase);
  const setIntroSpawnProgress = useAppStore((s) => s.setIntroSpawnProgress);
  const isHoldingCD = useAppStore((s) => s.isHoldingCD);
  const gameControlPrompt = useAppStore((s) => s.gameControlPrompt);
  const setGameControlPrompt = useAppStore((s) => s.setGameControlPrompt);
  const setCurrentAudioTrack = useAppStore((s) => s.setCurrentAudioTrack);
  const setIsAudioPlaying = useAppStore((s) => s.setIsAudioPlaying);
  const isPointerLocked = useAppStore((s) => s.isPointerLocked);
  const hoveredTarget = useAppStore((s) => s.hoveredTarget);
  const isMobile = useAppStore((s) => s.isMobile);
  const hasPlayerMoved = useAppStore((s) => s.hasPlayerMoved);
  const introPhase = useAppStore((s) => s.introPhase);
  const tutorialDocked = useAppStore((s) => s.tutorialDocked);
  const viewMode = useAppStore((s) => s.viewMode);

  const [reticleState, setReticleState] = useState<'idle' | 'artwork' | 'cd'>('idle');
  const [showDragHint, setShowDragHint] = useState(false);
  const [showPointerPrompt, setShowPointerPrompt] = useState(true);
  const [isPromptDocked, setIsPromptDocked] = useState(false);
  const dragHintTimerRef = useRef<number | null>(null);
  const playerControllerRef = useRef<PlayerController | null>(null);
  const [joystickData, setJoystickData] = useState<{
    active: boolean;
    originX: number;
    originY: number;
    currentX: number;
    currentY: number;
  } | null>(null);

  // Auto-dismiss do aviso de mira após 20 segundos
  useEffect(() => {
    if (introPhase === 'ready') {
      const timer = setTimeout(() => {
        setShowPointerPrompt(false);
      }, 20000);
      return () => clearTimeout(timer);
    }
  }, [introPhase]);

  // Se o usuário assumir pointer lock por clique
  useEffect(() => {
    if (isPointerLocked) {
      setIsPromptDocked(true);
    }
  }, [isPointerLocked]);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    let width = container.clientWidth;
    let height = container.clientHeight;
    const isLight = theme === 'light';

    // Helper para cálculo de FOV dinâmico adaptativo:
    // Em smartphones verticais (aspect < 1.0), preserva a amplitude visual horizontal do pavilhão
    const getAdaptiveFov = (w: number, h: number): number => {
      const aspect = w / h;
      const baseFov = TOKENS.navigation.cameraFov;
      if (aspect >= 1.0) return baseFov;
      const baseHFovRad = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(baseFov) / 2) * (16 / 9));
      const adaptiveFovRad = 2 * Math.atan(Math.tan(baseHFovRad / 2) / Math.max(aspect, 0.44));
      return Math.max(55, Math.min(74, THREE.MathUtils.radToDeg(adaptiveFovRad)));
    };

    // 1. Cena, Câmera e Renderizador com Sombras Suaves PCF
    const scene = new THREE.Scene();
    const currentThemeTokens = TOKENS.themes[theme];
    scene.fog = new THREE.FogExp2(currentThemeTokens.canvasFog, 0.014);

    const camera = new THREE.PerspectiveCamera(getAdaptiveFov(width, height), width / height, 0.1, 180);
    camera.position.set(0, 0.4, cameraTargetZ);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isLight ? 0.88 : 0.92;
    renderer.setClearColor(currentThemeTokens.canvasFog);
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    // Ambiente de reflexão PBR com estúdio calibrado (specular de alta fidelidade para metais e vidro)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const studioEnvScene = new RoomEnvironment();
    const studioEnvTex = pmremGenerator.fromScene(studioEnvScene, 0.04).texture;
    scene.environment = studioEnvTex;

    // 2. Sistema de Iluminação Suave tipo Raytracing: Sombras Aveludadas, Tons Quentes e Sem Brancos Estourados
    const hemiLight = new THREE.HemisphereLight(
      isLight ? 0xf4f2ea : 0x1a1e1c,
      isLight ? 0xdcd8cd : 0x0c0e0d,
      isLight ? 0.52 : 0.44
    );
    scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(
      isLight ? 0xf0ede4 : 0x141716,
      isLight ? 0.22 : 0.26
    );
    scene.add(ambientLight);

    // 3. Arquitetura Modular Dinâmica: Salão Procedural Adaptável ao Acervo
    const layout = computeModularGalleryLayout(ARTWORKS_CATALOG);
    const hallCenterZ = (layout.frontWallZ + layout.backWallZ) / 2;
    const hallLen = layout.hallLength;

    const sunLight = new THREE.DirectionalLight(
      isLight ? 0xfbf6ec : 0xf2e4ce,
      isLight ? 0.85 : 1.05
    );
    sunLight.position.set(12, 32, hallCenterZ + 12);
    sunLight.target.position.set(0, 0, hallCenterZ);
    scene.add(sunLight.target);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 160;
    sunLight.shadow.camera.left = -80;
    sunLight.shadow.camera.right = 80;
    sunLight.shadow.camera.top = 40;
    sunLight.shadow.camera.bottom = -40;
    sunLight.shadow.bias = -0.0003;
    sunLight.shadow.normalBias = 0.04;
    scene.add(sunLight);

    // Materiais dinâmicos do Santuário para suporte ao teto escuro e troca de tema
    let sanctuaryCeilingMat: THREE.MeshStandardMaterial | null = null;
    let sanctuaryBeamMat: THREE.MeshStandardMaterial | null = null;

    // Pisos caminháveis para navegação tátil por raycast (Tap-to-Walk)
    const walkableFloors: THREE.Mesh[] = [];

    // Encontrar a posição Z da obra interativa para posicionar a penumbra
    const interactiveArt = layout.artworksWithCoords.find(a => a.medium === 'interactive');
    const penumbraZ = interactiveArt ? interactiveArt.computedCoords.z : -76.5;

    // Teto flutuante invisível para gerar penumbra e contraste em volta da obra Espinhaço
    const penumbraBlockerGeo = new THREE.PlaneGeometry(36, 44);
    const penumbraBlockerMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    const penumbraBlocker = new THREE.Mesh(penumbraBlockerGeo, penumbraBlockerMat);
    penumbraBlocker.position.set(0, 11.5, penumbraZ);
    penumbraBlocker.rotation.x = Math.PI / 2;
    penumbraBlocker.castShadow = false;
    scene.add(penumbraBlocker);

    // ─── NOVA ILUMINAÇÃO CURATORIAL & EXPOGRAFIA DO SANTUÁRIO DO ESPINHAÇO ───
    if (interactiveArt) {
      const sanctuaryFloorLightTex = createSanctuaryFloorTexture(true);
      const sanctuaryFloorDarkTex = createSanctuaryFloorTexture(false);
      const sanctuaryWallLightTex = createSanctuaryWallTexture(true);
      const sanctuaryWallDarkTex = createSanctuaryWallTexture(false);

      // 1. Sculptural Downlight focado suavemente nas partículas (sem sombras duras na GPU)
      const dramaLight = new THREE.SpotLight(
        isLight ? 0xfffcf2 : 0xfcf5e8,
        isLight ? 2.4 : 3.2,
        34,
        Math.PI / 5,
        0.75,
        1.2
      );
      dramaLight.position.set(0, 10.5, penumbraZ + 3.5);
      dramaLight.target.position.set(0, 0.4, penumbraZ);
      dramaLight.castShadow = false; // Partículas não necessitam de shadow mapping custoso
      scene.add(dramaLight);
      scene.add(dramaLight.target);

      // 2. Contraluz Escultural (Rim/Kicker) em cianita suave para silhueta tridimensional
      const rimLight = new THREE.PointLight(
        0x38bdf8,
        isLight ? 0.85 : 1.25,
        18,
        1.2
      );
      rimLight.position.set(0, 1.4, penumbraZ - 3.2);
      scene.add(rimLight);

      // 3. Wall Washers Laterais Suaves (revelam a textura das paredes do santuário)
      const leftWallWasher = new THREE.PointLight(
        isLight ? 0xfff5ea : 0xbed4dc,
        isLight ? 0.65 : 0.85,
        18,
        1.4
      );
      leftWallWasher.position.set(-layout.halfWidth + 2.0, 4.5, penumbraZ);
      scene.add(leftWallWasher);

      const rightWallWasher = new THREE.PointLight(
        isLight ? 0xfff5ea : 0xbed4dc,
        isLight ? 0.65 : 0.85,
        18,
        1.4
      );
      rightWallWasher.position.set(layout.halfWidth - 2.0, 4.5, penumbraZ);
      scene.add(rightWallWasher);

      // 4. Piso em degradê procedural do Santuário (Ardósia/Basalto com transição suave a partir de Z ≈ -52m)
      const sanctuaryFloorLength = Math.abs(layout.backWallZ - (-52));
      const sanctuaryCenterZ = (-52 + layout.backWallZ) / 2;
      const penumbraFloorGeo = new THREE.PlaneGeometry(layout.roomWidth + 4, sanctuaryFloorLength);
      penumbraFloorGeo.rotateX(-Math.PI / 2);
      const penumbraFloorMat = new THREE.MeshStandardMaterial({
        map: isLight ? sanctuaryFloorLightTex : sanctuaryFloorDarkTex,
        roughness: isLight ? 0.62 : 0.68,
        metalness: 0.12
      });
      const penumbraFloorMesh = new THREE.Mesh(penumbraFloorGeo, penumbraFloorMat);
      penumbraFloorMesh.position.set(0, -3.185, sanctuaryCenterZ);
      penumbraFloorMesh.receiveShadow = true;
      scene.add(penumbraFloorMesh);
      walkableFloors.push(penumbraFloorMesh);

      // 4.1 Teto Escuro Mineral Acústico do Santuário (Z: -52m até a parede de fundo)
      // Converte o teto da câmara 3D do Espinhaço em ardósia/basalto escuro monumental (Desktop & Mobile)
      const sanctuaryCeilingGeo = new THREE.PlaneGeometry(layout.roomWidth + 6, sanctuaryFloorLength);
      sanctuaryCeilingGeo.rotateX(Math.PI / 2); // Face virada para baixo (olhando para cima a partir do chão)
      sanctuaryCeilingMat = new THREE.MeshStandardMaterial({
        color: isLight ? 0x161817 : 0x070908,
        roughness: 0.94,
        metalness: 0.02,
        side: THREE.DoubleSide
      });
      const sanctuaryCeilingMesh = new THREE.Mesh(sanctuaryCeilingGeo, sanctuaryCeilingMat);
      sanctuaryCeilingMesh.position.set(0, 11.95, sanctuaryCenterZ);
      sanctuaryCeilingMesh.receiveShadow = true;
      scene.add(sanctuaryCeilingMesh);

      // 5. Paredes do Santuário com degradê acústico harmonizado
      const sanctuaryWallGeo = new THREE.PlaneGeometry(sanctuaryFloorLength, 24);
      const sanctuaryWallMat = new THREE.MeshStandardMaterial({
        map: isLight ? sanctuaryWallLightTex : sanctuaryWallDarkTex,
        roughness: 0.92,
        metalness: 0.02
      });

      const leftSanctuaryWall = new THREE.Mesh(sanctuaryWallGeo, sanctuaryWallMat);
      leftSanctuaryWall.position.set(-layout.halfWidth - 0.98, 6, sanctuaryCenterZ);
      leftSanctuaryWall.rotation.y = Math.PI / 2;
      leftSanctuaryWall.receiveShadow = true;
      scene.add(leftSanctuaryWall);

      // Clona a geometria da parede direita e inverte o eixo U para que ambos os lados
      // transitem do tom claro da galeria (Z = -52m) para o gesso acústico escuro no fundo (Z = -94m)
      const rightSanctuaryWallGeo = sanctuaryWallGeo.clone();
      const uvAttr = rightSanctuaryWallGeo.attributes.uv;
      for (let i = 0; i < uvAttr.count; i++) {
        uvAttr.setX(i, 1.0 - uvAttr.getX(i));
      }
      rightSanctuaryWallGeo.attributes.uv.needsUpdate = true;

      const rightSanctuaryWall = new THREE.Mesh(rightSanctuaryWallGeo, sanctuaryWallMat);
      rightSanctuaryWall.position.set(layout.halfWidth + 0.98, 6, sanctuaryCenterZ);
      rightSanctuaryWall.rotation.y = -Math.PI / 2;
      rightSanctuaryWall.receiveShadow = true;
      scene.add(rightSanctuaryWall);

      // Parede de fundo do Santuário em gesso aveludado profundo
      const sanctuaryBackWallGeo = new THREE.PlaneGeometry(layout.roomWidth + 4, 24);
      const sanctuaryBackWallMat = new THREE.MeshStandardMaterial({
        color: isLight ? 0x242826 : 0x080a09,
        roughness: 0.95,
        metalness: 0.01
      });
      const sanctuaryBackWall = new THREE.Mesh(sanctuaryBackWallGeo, sanctuaryBackWallMat);
      sanctuaryBackWall.position.set(0, 6, layout.backWallZ + 0.02);
      sanctuaryBackWall.receiveShadow = true;
      scene.add(sanctuaryBackWall);
    }

    // Paredes Arquitetônicas Baffle (Foyer -> Journey)
    const baffleGeo = new THREE.BoxGeometry(8, 24, 1.2);
    const baffleWallMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0xeeece5 : 0x111413,
      roughness: 0.9,
      metalness: 0.05
    });
    
    // Parede defletora esquerda no Foyer
    const leftBaffle = new THREE.Mesh(baffleGeo, baffleWallMat);
    leftBaffle.position.set(-9, 6, 14);
    leftBaffle.receiveShadow = true;
    leftBaffle.castShadow = true;
    scene.add(leftBaffle);

    // Parede defletora direita no Foyer
    const rightBaffle = new THREE.Mesh(baffleGeo, baffleWallMat);
    rightBaffle.position.set(9, 6, 14);
    rightBaffle.receiveShadow = true;
    rightBaffle.castShadow = true;
    scene.add(rightBaffle);

    const visitorLight = new THREE.PointLight(
      isLight ? 0xfff3d8 : 0xe4c379,
      isLight ? 0.28 : 0.38,
      18
    );
    scene.add(visitorLight);

    const floorLightTex = createFloorTexture(true);
    const floorDarkTex = createFloorTexture(false);
    const floorNormalTex = createFloorNormalTexture();
    const wallLightTex = createWallTexture(true);
    const wallDarkTex = createWallTexture(false);
    const wallNormalTex = createWallNormalTexture();

    // ─── PROJEÇÃO MONUMENTAL SANTUÁRIO DE FUNDO (SEMANA DA ARTE VERTICAL) ───
    // Projeção imersiva de museu cobrindo quase toda a parede do fundo do Santuário atrás da escultura interativa.
    // O vídeo preserva a sua proporção vertical 9:16 intacta no centro monumental (~9.5m de largura x 17m de altura),
    // enquanto espalha o wash de luz e cor sobre a textura áspera e grânulos minerais da parede de gesso.
    const projVideo = document.createElement('video');
    projVideo.src = `${BUNNY_CDN_GIGANTERA}/projections/projecao-santuario-semana-arte_loop.mp4`;
    projVideo.crossOrigin = 'anonymous';
    projVideo.loop = true;
    projVideo.muted = true;
    projVideo.defaultMuted = true;
    projVideo.playsInline = true;
    projVideo.setAttribute('playsinline', '');
    projVideo.setAttribute('webkit-playsinline', '');
    projVideo.setAttribute('muted', '');
    projVideo.setAttribute('data-projection', 'sanctuary-backwall');
    projVideo.style.position = 'fixed';
    projVideo.style.top = '-9999px';
    projVideo.style.left = '-9999px';
    projVideo.style.width = '1px';
    projVideo.style.height = '1px';
    projVideo.style.opacity = '0';
    projVideo.style.pointerEvents = 'none';
    document.body.appendChild(projVideo);

    let projCenterMat: THREE.MeshStandardMaterial;
    let projWingMat: THREE.MeshStandardMaterial;

    const projLoader = new THREE.TextureLoader();
    const projPosterUrl = `${BUNNY_CDN_GIGANTERA}/projections/projecao-santuario-semana-arte_poster.webp`;
    const projPosterTex = projLoader.load(projPosterUrl, undefined, undefined, () => {
      // Fallback local caso o CDN retorne erro de rede
      projLoader.load(`${cleanBase}works/projections/projecao-santuario-semana-arte_poster.webp`, (fallbackTex) => {
        fallbackTex.colorSpace = THREE.SRGBColorSpace;
        if (!projVideoActive && projCenterMat && projWingMat) {
          projCenterMat.map = fallbackTex;
          projCenterMat.emissiveMap = fallbackTex;
          projCenterMat.needsUpdate = true;
          projWingMat.map = fallbackTex;
          projWingMat.emissiveMap = fallbackTex;
          projWingMat.needsUpdate = true;
        }
      });
    });
    projPosterTex.colorSpace = THREE.SRGBColorSpace;

    const projVideoTex = new THREE.VideoTexture(projVideo);
    projVideoTex.minFilter = THREE.LinearFilter;
    projVideoTex.magFilter = THREE.LinearFilter;
    projVideoTex.generateMipmaps = false;
    projVideoTex.colorSpace = THREE.SRGBColorSpace;

    let projVideoActive = false;
    const switchProjToVideo = () => {
      if (projVideoActive) return;
      projVideoActive = true;
      if (projCenterMat && projWingMat) {
        projCenterMat.map = projVideoTex;
        projCenterMat.emissiveMap = projVideoTex;
        projCenterMat.needsUpdate = true;
        projWingMat.map = projVideoTex;
        projWingMat.emissiveMap = projVideoTex;
        projWingMat.needsUpdate = true;
      }
    };

    projVideo.addEventListener('loadeddata', () => {
      projVideo.play().then(switchProjToVideo).catch(() => {});
    });
    projVideo.addEventListener('playing', switchProjToVideo);
    projVideo.addEventListener('canplay', () => {
      projVideo.play().then(switchProjToVideo).catch(() => {});
    });
    projVideo.play().then(switchProjToVideo).catch(() => {});

    // ─── MONUMENTAL BACK WALL PROJECTION ARCHITECTURE ───
    // 1. Painel Central Monumental (9.56m x 17m): proporção exata vertical 9:16 sem distorção
    const projCenterGeo = new THREE.PlaneGeometry(9.56, 17.0);
    projCenterMat = new THREE.MeshStandardMaterial({
      map: projPosterTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: projPosterTex,
      emissiveIntensity: isLight ? 0.72 : 0.92,
      roughness: 0.92,
      metalness: 0.02,
      normalMap: wallNormalTex,
      normalScale: new THREE.Vector2(0.85, 0.85)
    });
    const projCenterMesh = new THREE.Mesh(projCenterGeo, projCenterMat);
    projCenterMesh.position.set(0, 5.2, layout.backWallZ + 0.06);
    projCenterMesh.receiveShadow = true;
    scene.add(projCenterMesh);

    // 2. Alas Laterais de Wash Atmosférico (7.82m cada): cobrindo os 25.2 metros totais da parede de fundo
    const projWingGeo = new THREE.PlaneGeometry(7.82, 17.0);
    projWingMat = new THREE.MeshStandardMaterial({
      map: projPosterTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: projPosterTex,
      emissiveIntensity: isLight ? 0.28 : 0.42,
      roughness: 0.95,
      metalness: 0.01,
      normalMap: wallNormalTex,
      normalScale: new THREE.Vector2(0.85, 0.85),
      transparent: true,
      opacity: 0.70
    });

    const leftWingMesh = new THREE.Mesh(projWingGeo, projWingMat);
    leftWingMesh.position.set(-8.69, 5.2, layout.backWallZ + 0.05);
    leftWingMesh.receiveShadow = true;
    scene.add(leftWingMesh);

    const rightWingMesh = new THREE.Mesh(projWingGeo, projWingMat);
    rightWingMesh.position.set(8.69, 5.2, layout.backWallZ + 0.05);
    rightWingMesh.receiveShadow = true;
    scene.add(rightWingMesh);

    // Luz ambiente suave de rebatimento da projeção no piso do Santuário
    const projFloorBounceLight = new THREE.PointLight(0xa5c4d4, isLight ? 0.9 : 1.35, 22, 1.4);
    projFloorBounceLight.position.set(0, -1.8, layout.backWallZ + 6.0);
    scene.add(projFloorBounceLight);

    const floorGeo = new THREE.PlaneGeometry(layout.roomWidth + 6, hallLen + 12, 1, 1);
    floorGeo.rotateX(-Math.PI / 2);
    // Piso PBR de Alta Fidelidade Arquitetônica (Microcimento / Marmorite com Verniz Acetinado Clearcoat)
    // Elimina 100% de planar reflectors artificiais (que causam artefatos pretos e dobram o custo de render da GPU)
    const floorMat = new THREE.MeshPhysicalMaterial({
      map: isLight ? floorLightTex : floorDarkTex,
      normalMap: floorNormalTex,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: isLight ? 0.24 : 0.30,
      metalness: 0.04,
      clearcoat: isLight ? 0.48 : 0.58,
      clearcoatRoughness: 0.16,
      reflectivity: 0.88,
      envMapIntensity: isLight ? 1.5 : 1.9
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.set(0, -3.2, hallCenterZ);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);
    walkableFloors.push(floorMesh);

    const wallGeo = new THREE.PlaneGeometry(hallLen + 12, 24);
    const wallMat = new THREE.MeshStandardMaterial({
      map: isLight ? wallLightTex : wallDarkTex,
      normalMap: wallNormalTex,
      normalScale: new THREE.Vector2(0.28, 0.28),
      roughness: 0.88,
      metalness: 0.02
    });

    const leftWall = new THREE.Mesh(wallGeo, wallMat);
    leftWall.position.set(-layout.halfWidth - 1, 6, hallCenterZ);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.receiveShadow = true;
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(wallGeo, wallMat);
    rightWall.position.set(layout.halfWidth + 1, 6, hallCenterZ);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.receiveShadow = true;
    scene.add(rightWall);

    const backWallGeo = new THREE.PlaneGeometry(layout.roomWidth + 4, 24);
    const backWall = new THREE.Mesh(backWallGeo, wallMat);
    backWall.position.set(0, 6, layout.backWallZ);
    backWall.receiveShadow = true;
    scene.add(backWall);

    // Rodapé negativo arquitetural
    const revealMat = new THREE.MeshBasicMaterial({ color: isLight ? 0x222423 : 0x050606 });
    const revealGeo = new THREE.BoxGeometry(0.08, 0.08, hallLen + 12);
    const leftReveal = new THREE.Mesh(revealGeo, revealMat);
    leftReveal.position.set(-layout.halfWidth - 0.94, -3.16, hallCenterZ);
    scene.add(leftReveal);

    const rightReveal = new THREE.Mesh(revealGeo, revealMat);
    rightReveal.position.set(layout.halfWidth + 0.94, -3.16, hallCenterZ);
    scene.add(rightReveal);

    // Bancos Monolíticos Quase Brancos
    const benchesGroup = new THREE.Group();
    const benchGeo = new THREE.BoxGeometry(1.6, 0.52, 4.4);
    const benchMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0xf4f3ee : 0x1b1e1d,
      roughness: 0.86,
      metalness: 0.04
    });
    layout.benchesZ.filter((bz) => bz > -50).forEach((bz) => {
      const bench = new THREE.Mesh(benchGeo, benchMat);
      bench.position.set(0, -2.94, bz);
      bench.castShadow = true;
      bench.receiveShadow = true;
      benchesGroup.add(bench);

      const baseGeo = new THREE.BoxGeometry(1.35, 0.12, 4.1);
      const baseMat = new THREE.MeshStandardMaterial({
        color: isLight ? 0xdedcd4 : 0x090b0a,
        roughness: 0.95
      });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.set(0, -3.14, bz);
      baseMesh.receiveShadow = true;
      benchesGroup.add(baseMesh);
    });
    scene.add(benchesGroup);

    // Vigas Estruturais no Teto com Claraboias
    const ceilingBeamsGroup = new THREE.Group();
    const beamGeo = new THREE.BoxGeometry(layout.roomWidth + 4, 1.4, 1.2);
    const beamMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0xebe9e2 : 0x141716,
      roughness: 0.9
    });

    sanctuaryBeamMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0x181b1a : 0x0a0c0b,
      roughness: 0.92,
      metalness: 0.04
    });

    const lightShaftGroup = new THREE.Group();
    // Cone exterior amplo (luz dispersa suave e aveludada, sem causar grande branco)
    const shaftGeo = new THREE.CylinderGeometry(0.8, 5.2, 18, 16, 1, true);
    const shaftMat = new THREE.MeshBasicMaterial({
      color: isLight ? 0xf4ece1 : 0xebd4b2,
      transparent: true,
      opacity: isLight ? 0.012 : 0.018,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    // Cone interior concentrado (núcleo âmbar sutil)
    const shaftCoreGeo = new THREE.CylinderGeometry(0.25, 1.8, 18, 12, 1, true);
    const shaftCoreMat = new THREE.MeshBasicMaterial({
      color: isLight ? 0xfbf4ea : 0xf4dfbe,
      transparent: true,
      opacity: isLight ? 0.024 : 0.035,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const lightShaftMeshes: { outer: THREE.Mesh; inner: THREE.Mesh; baseX: number; baseZ: number }[] = [];

    // Apenas claraboias estratégicas no salão principal recebem feixes de luz,
    // garantindo que o Sanctuary of Penumbra no fundo permaneça escuro, misterioso e intimista
    const availableBeams = layout.ceilingBeamsZ
      .map((bz, idx) => ({ bz, idx }))
      .filter((b) => b.bz > penumbraZ + 16);
    const midBeamIdx = availableBeams.length > 1 ? availableBeams[Math.floor(availableBeams.length / 2)].idx : 0;
    const lastBrightBeamIdx = availableBeams.length > 2 ? availableBeams[availableBeams.length - 1].idx : 0;
    const skylightIndices = new Set([0, midBeamIdx, lastBrightBeamIdx]);

    layout.ceilingBeamsZ.forEach((bz, bIdx) => {
      const isSanctuary = bz <= -50;
      const beam = new THREE.Mesh(beamGeo, (isSanctuary && sanctuaryBeamMat) ? sanctuaryBeamMat : beamMat);
      beam.position.set(0, 11, bz);
      beam.castShadow = true;
      beam.receiveShadow = true;
      ceilingBeamsGroup.add(beam);

      if (skylightIndices.has(bIdx)) {
        const outerShaft = new THREE.Mesh(shaftGeo, shaftMat.clone());
        outerShaft.position.set(0, 2, bz - 2);
        outerShaft.rotation.z = -0.15;
        lightShaftGroup.add(outerShaft);

        const innerShaft = new THREE.Mesh(shaftCoreGeo, shaftCoreMat.clone());
        innerShaft.position.set(0, 2, bz - 2);
        innerShaft.rotation.z = -0.15;
        lightShaftGroup.add(innerShaft);

        lightShaftMeshes.push({ outer: outerShaft, inner: innerShaft, baseX: 0, baseZ: bz - 2 });
      }
    });
    scene.add(ceilingBeamsGroup);
    scene.add(lightShaftGroup);

    // 3.01 Partículas Atmosféricas Sutis (Dust Motes de Museu em Luz Volumétrica)
    const dustCount = 140;
    const dustGeo = new THREE.BufferGeometry();
    const dustPositions = new Float32Array(dustCount * 3);
    const dustBaseY = new Float32Array(dustCount);
    for (let p = 0; p < dustCount; p++) {
      dustPositions[p * 3] = (Math.random() - 0.5) * 26;
      dustBaseY[p] = -2.5 + Math.random() * 8.5;
      dustPositions[p * 3 + 1] = dustBaseY[p];
      dustPositions[p * 3 + 2] = 25 - Math.random() * 125;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: isLight ? 0xb88d34 : 0xe4c379,
      size: 0.045,
      transparent: true,
      opacity: isLight ? 0.35 : 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // 3.02 CONGELAMENTO DE MATRIZES DA ARQUITETURA ESTÁTICA (Técnica de Game Engines AAA)
    // Elimina centenas de cálculos redundantes de transform na CPU do Mac M1
    const staticMeshes: THREE.Object3D[] = [
      leftWall, rightWall, backWall, floorMesh, leftReveal, rightReveal,
      leftBaffle, rightBaffle,
      projCenterMesh, leftWingMesh, rightWingMesh
    ];
    staticMeshes.forEach((m) => {
      m.matrixAutoUpdate = false;
      m.updateMatrix();
    });
    benchesGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.matrixAutoUpdate = false;
        c.updateMatrix();
      }
    });
    ceilingBeamsGroup.traverse((c) => {
      if ((c as THREE.Mesh).isMesh) {
        c.matrixAutoUpdate = false;
        c.updateMatrix();
      }
    });

    // 3.1 CAIXAS ACÚSTICAS 3D FIXADAS NAS PAREDES (Voltadas das Paredes para o Centro do Salão)
    const speakerCabinets: THREE.Group[] = [];
    const acousticAirHaze: { mesh: THREE.Mesh; speakerIdx: number; puffIdx: number }[] = [];
    const speakerWoofers: THREE.Mesh[] = [];

    // Textura procedural de gradiente radial suave (sem linhas duras de vetor) para distorção de ar
    const hazeCanvas = document.createElement('canvas');
    hazeCanvas.width = 128;
    hazeCanvas.height = 128;
    const hctx = hazeCanvas.getContext('2d')!;
    const grad = hctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.45)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.05)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    hctx.fillStyle = grad;
    hctx.fillRect(0, 0, 128, 128);
    const hazeTexture = new THREE.CanvasTexture(hazeCanvas);

    // Materiais compartilhados das caixas acústicas (alta performance e suporte a troca de tema instantânea)
    const bracketMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0x666866 : 0x242826,
      metalness: 0.8,
      roughness: 0.25
    });
    const spkBodyMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0xeeece5 : 0x181a19,
      roughness: 0.75,
      metalness: 0.15
    });
    const baffleMat = new THREE.MeshBasicMaterial({ color: isLight ? 0x242725 : 0x0c0e0d });
    const coneMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0xd0cec7 : 0x333635,
      roughness: 0.45,
      metalness: 0.3
    });

    layout.speakers.forEach((spk, sIdx) => {
      const spkGroup = new THREE.Group();
      spkGroup.position.set(spk.x, spk.y, spk.z);
      spkGroup.rotation.y = spk.rotY;

      // Suporte metálico de ancoragem na parede de concreto
      const bracketGeo = new THREE.BoxGeometry(0.16, 0.26, 0.22);
      const bracket = new THREE.Mesh(bracketGeo, bracketMat);
      bracket.position.z = -0.25;
      spkGroup.add(bracket);

      // Gabinete acústico elegante
      const spkBodyGeo = new THREE.BoxGeometry(0.52, 0.78, 0.38);
      const spkBody = new THREE.Mesh(spkBodyGeo, spkBodyMat);
      spkBody.castShadow = true;
      spkGroup.add(spkBody);

      // Baffle frontal rebaixado
      const baffleGeo = new THREE.PlaneGeometry(0.46, 0.72);
      const baffle = new THREE.Mesh(baffleGeo, baffleMat);
      baffle.position.z = 0.191;
      spkGroup.add(baffle);

      // Cones de alto-falante (Woofer & Tweeter) - Woofer fixo em z = 0.196 eliminando Z-fighting e piscamento
      const wooferGeo = new THREE.CircleGeometry(0.15, 24);
      const woofer = new THREE.Mesh(wooferGeo, coneMat);
      woofer.position.set(0, -0.13, 0.196);
      spkGroup.add(woofer);
      speakerWoofers.push(woofer);

      const tweeterGeo = new THREE.CircleGeometry(0.065, 20);
      const tweeter = new THREE.Mesh(tweeterGeo, coneMat);
      tweeter.position.set(0, 0.17, 0.196);
      spkGroup.add(tweeter);

      // LED indicador acústico
      const ledGeo = new THREE.CircleGeometry(0.012, 12);
      const ledMat = new THREE.MeshBasicMaterial({ color: isLight ? 0xb88d34 : 0xe4c379 });
      const led = new THREE.Mesh(ledGeo, ledMat);
      led.position.set(0, -0.3, 0.193);
      spkGroup.add(led);

      // Efeito Acústico Volumétrico 3D (Cúpula hemisférica visível tanto de frente quanto de perfil/lado)
      for (let p = 0; p < 4; p++) {
        // Hemisfério 3D aberto apontando para fora da caixa de som (+Z)
        const domeGeo = new THREE.SphereGeometry(0.25, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
        domeGeo.rotateX(Math.PI * 0.5);

        const puffMat = new THREE.MeshBasicMaterial({
          map: hazeTexture,
          color: isLight ? 0xc8baa8 : 0xdfd2b8,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide
        });
        const puffMesh = new THREE.Mesh(domeGeo, puffMat);
        puffMesh.position.set(0, -0.13, 0.20);
        spkGroup.add(puffMesh);
        acousticAirHaze.push({ mesh: puffMesh, speakerIdx: sIdx, puffIdx: p });
      }

      scene.add(spkGroup);
      speakerCabinets.push(spkGroup);
    });

    // 3.2 PONTOS CONTEMPLATIVOS NO PISO (Viewing Spots Sutis)
    const viewingSpotRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; spot: ViewingSpotInfo }[] = [];
    const viewingSpotsGroup = new THREE.Group();

    layout.viewingSpots.forEach((spot) => {
      const color = isLight ? 0xb88d34 : 0xe4c379;

      // Anel fino no piso
      const ringGeo = new THREE.RingGeometry(0.68, 0.76, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(spot.x, -3.191, spot.z);
      viewingSpotsGroup.add(ringMesh);

      // Ponto central
      const dotGeo = new THREE.CircleGeometry(0.045, 16);
      const dotMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide
      });
      const dotMesh = new THREE.Mesh(dotGeo, dotMat);
      dotMesh.rotation.x = -Math.PI / 2;
      dotMesh.position.set(spot.x, -3.19, spot.z);
      viewingSpotsGroup.add(dotMesh);

      viewingSpotRings.push({ mesh: ringMesh, mat: ringMat, spot });
    });
    scene.add(viewingSpotsGroup);

    // 3.3 WAYPOINT LUMINOSO NO PISO (Feedback Tátil/Visual estilo Matterport e Museus Interativos)
    const waypointGroup = new THREE.Group();
    waypointGroup.position.set(0, -3.18, 0);
    waypointGroup.visible = false;

    const waypointOuterGeo = new THREE.RingGeometry(0.35, 0.48, 36);
    waypointOuterGeo.rotateX(-Math.PI / 2);
    const waypointOuterMat = new THREE.MeshBasicMaterial({
      color: isLight ? 0xb88d34 : 0xe4c379,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const waypointOuterRing = new THREE.Mesh(waypointOuterGeo, waypointOuterMat);
    waypointGroup.add(waypointOuterRing);

    const waypointInnerGeo = new THREE.RingGeometry(0.05, 0.12, 24);
    waypointInnerGeo.rotateX(-Math.PI / 2);
    const waypointInnerMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const waypointInnerRing = new THREE.Mesh(waypointInnerGeo, waypointInnerMat);
    waypointGroup.add(waypointInnerRing);

    scene.add(waypointGroup);

    const waypointAnim = {
      active: false,
      startTime: 0,
      duration: 0.75
    };

    const triggerWaypointRing = (x: number, y: number, z: number) => {
      waypointGroup.position.set(x, y, z);
      waypointGroup.visible = true;
      waypointAnim.active = true;
      waypointAnim.startTime = performance.now();
    };

    // 4. Estação do CD Jewel Case logo na Entrada (Z = +18, X = 2.8)
    const cdStationGroup = new THREE.Group();
    cdStationGroup.position.set(2.8, -0.6, 18);
    cdStationGroup.rotation.y = -0.32;

    const cdPedestalTex = createPedestalFurnitureTexture(isLight);

    // Plinto Monolítico Texturizado em Carvalho Ebanizado Canelado / Concreto Grafite Arquitetural
    const plinthGeo = new THREE.BoxGeometry(0.86, 1.9, 0.72);
    const plinthMat = new THREE.MeshStandardMaterial({
      map: cdPedestalTex,
      roughness: 0.62,
      metalness: 0.12
    });
    const cdStand = new THREE.Mesh(plinthGeo, plinthMat);
    cdStand.position.y = -0.95;
    cdStand.castShadow = true;
    cdStand.receiveShadow = true;
    cdStationGroup.add(cdStand);

    // Rodapé de Sombra Negativa da Base
    const plinthBaseGeo = new THREE.BoxGeometry(0.76, 0.12, 0.62);
    const plinthBaseMat = new THREE.MeshBasicMaterial({ color: isLight ? 0x222624 : 0x111413 });
    const plinthBase = new THREE.Mesh(plinthBaseGeo, plinthBaseMat);
    plinthBase.position.y = -1.94;
    cdStationGroup.add(plinthBase);

    // Tampo Cantilever em Bronze Champanhe / Titânio Escovado
    const deckGeo = new THREE.BoxGeometry(0.82, 0.08, 0.64);
    const deckMat = new THREE.MeshStandardMaterial({
      color: isLight ? 0x5a554a : 0x3e3a35,
      roughness: 0.35,
      metalness: 0.65
    });
    const deckMesh = new THREE.Mesh(deckGeo, deckMat);
    deckMesh.position.y = 0.04;
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    cdStationGroup.add(deckMesh);

    // Foco de Luz Cenográfica de Museu dedicado suave sobre o CD e o Móvel (Efeito Raytracing)
    const cdSpotLight = new THREE.SpotLight(
      isLight ? 0xfffaee : 0xffebd0,
      isLight ? 1.6 : 2.0,
      14,
      Math.PI / 4.8,
      0.82,
      1.8
    );
    cdSpotLight.position.set(2.8, 3.8, 19.4);
    cdSpotLight.target = cdStationGroup;
    cdSpotLight.castShadow = true;
    cdSpotLight.shadow.mapSize.width = 1024;
    cdSpotLight.shadow.mapSize.height = 1024;
    cdSpotLight.shadow.bias = -0.0002;
    scene.add(cdSpotLight);
    scene.add(cdSpotLight.target);

    // Plaquinha Arquitetural Metálica Embutida no Plinto
    const cdPlaqueGeo = new THREE.BoxGeometry(0.72, 0.22, 0.02);
    const cdPlaqueTex = createPedestalPlaqueTexture(isLight);
    const cdPlaqueMat = new THREE.MeshStandardMaterial({
      map: cdPlaqueTex,
      roughness: 0.75,
      metalness: 0.15
    });
    const cdPlaqueMesh = new THREE.Mesh(cdPlaqueGeo, cdPlaqueMat);
    cdPlaqueMesh.position.set(0, -0.22, 0.365);
    cdPlaqueMesh.castShadow = true;
    cdPlaqueMesh.receiveShadow = true;
    cdStationGroup.add(cdPlaqueMesh);

    // ESTOJO DE CD FÍSICO REALISTA REPOUSANDO NO SUPORTE (sem caixa de vidro externa!)
    const restingCDGroup = new THREE.Group();
    restingCDGroup.position.set(0, 0.36, 0.02);
    restingCDGroup.rotation.x = -0.42;

    const restingCaseGeo = new THREE.BoxGeometry(0.56, 0.56, 0.045);
    const restingCaseMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.95,
      roughness: 0.06,
      ior: 1.52,
      thickness: 0.06,
      transparent: true,
      opacity: 0.94,
      reflectivity: 0.75
    });
    const cdCaseMesh = new THREE.Mesh(restingCaseGeo, restingCaseMat);
    cdCaseMesh.castShadow = true;
    (cdCaseMesh as any).isCDStation = true;
    restingCDGroup.add(cdCaseMesh);

    const restingSpineGeo = new THREE.BoxGeometry(0.026, 0.54, 0.04);
    const restingSpineMat = new THREE.MeshStandardMaterial({ color: 0x111312, roughness: 0.4 });
    const restingSpine = new THREE.Mesh(restingSpineGeo, restingSpineMat);
    restingSpine.position.set(-0.27, 0, 0);
    restingCDGroup.add(restingSpine);

    const getCDAssetUrl = (fileName: string) => `${cleanBase}cd/${fileName}`;

    const textureLoader = new THREE.TextureLoader();
    const cdCoverTex = textureLoader.load(getCDAssetUrl('capa-opt.jpg'), undefined, undefined, () => {
      textureLoader.load(getCDAssetUrl('CAPA.jpeg'));
    });
    cdCoverTex.colorSpace = THREE.SRGBColorSpace;
    const cdPaperGeo = new THREE.PlaneGeometry(0.53, 0.53);
    const cdPaperMat = new THREE.MeshStandardMaterial({
      map: cdCoverTex,
      roughness: 0.88,
      metalness: 0.04
    });
    const cdPaperMesh = new THREE.Mesh(cdPaperGeo, cdPaperMat);
    cdPaperMesh.position.set(0.005, 0, 0.013);
    (cdPaperMesh as any).isCDStation = true;
    restingCDGroup.add(cdPaperMesh);

    const cdBackTex = textureLoader.load(getCDAssetUrl('contracapa-opt.jpg'), undefined, undefined, () => {
      textureLoader.load(getCDAssetUrl('CONTRACAPA.jpeg'));
    });
    cdBackTex.colorSpace = THREE.SRGBColorSpace;
    const cdBackMat = new THREE.MeshStandardMaterial({
      map: cdBackTex,
      roughness: 0.88,
      metalness: 0.04
    });
    const cdBackMesh = new THREE.Mesh(cdPaperGeo, cdBackMat);
    cdBackMesh.position.set(0.005, 0, -0.013);
    cdBackMesh.rotation.y = Math.PI;
    (cdBackMesh as any).isCDStation = true;
    restingCDGroup.add(cdBackMesh);

    cdStationGroup.add(restingCDGroup);
    scene.add(cdStationGroup);

    // 5. Vitrines de Vidro Flutuantes & Plaquinhas Físicas 3D em Baixo de Cada Obra
    const glassRoughnessTex = createGlassRoughnessTexture();

    const artworkItems: {
      group: THREE.Group;
      glassMesh: THREE.Mesh;
      paperMesh: THREE.Mesh;
      plaqueMesh: THREE.Mesh;
      artwork: Artwork;
      paperMat: THREE.MeshStandardMaterial;
      texture: THREE.Texture;
      posterTex?: THREE.Texture;
      videoTex?: THREE.VideoTexture;
      videoEl?: HTMLVideoElement;
      hallwayPos: THREE.Vector3;
      hallwayRotY: number;
      gridPos: THREE.Vector3;
      gridRotY: number;
      gridScale: number;
      idx: number;
      hitProxy?: THREE.Mesh;
      currentLuminance?: number;
    }[] = [];

    interface EspinhacoTotemController {
      item: any;
      group: THREE.Group;
      spineHolder: THREE.Group;
      totemLight: THREE.PointLight;
      solidMesh: THREE.Mesh | null;
      hitProxy: THREE.Mesh | null;
      pointsCloud: THREE.Points | null;
      wakeFactor: number;
      currentYawOffset: number;
    }
    let espinhacoTotem: EspinhacoTotemController | null = null;

    layout.artworksWithCoords.forEach((art, idx) => {
      const coords = art.computedCoords;
      const group = new THREE.Group();
      group.position.set(coords.x, coords.y, coords.z);
      if (coords.rotY) group.rotation.y = coords.rotY;

      group.scale.set(0.001, 0.001, 0.001);

      // Cálculo de proporção nativa exata (sem achatamento nem distorção)
      const ratio = art.aspectRatioNum || (art.aspectRatio === '16 / 9' ? 1400 / 787 : 781 / 1400);
      const isLandscape = ratio > 1.0;

      let paperW: number;
      let paperH: number;
      if (isLandscape) {
        paperW = 4.8;
        paperH = paperW / ratio; // ~2.70m
      } else {
        paperH = 4.8;
        paperW = paperH * ratio; // ~2.68m
      }

      const isEspinhaco = art.medium === 'interactive' || (art as any).interactiveExperience === 'espinhaco';
      const glassW = paperW + 0.35;  // vitrine mais compacta e minimalista
      const glassH = paperH + 0.50;
      const glassD = isEspinhaco ? 1.10 : 0.45; // Profundidade 3D autêntica para a vitrine escultórica

      let glassMesh: THREE.Mesh;
      
      if (isEspinhaco) {
        // Pedestal Arquitetônico em Basalto Cinzelado (Apoiado com precisão milimétrica no piso y = -3.20m)
        // Bloco principal de basalto (altura 0.80m, de -3.20m a -2.40m)
        const plinthGeo = new THREE.BoxGeometry(2.5, 0.80, 2.5);
        const plinthMat = new THREE.MeshStandardMaterial({
          color: isLight ? 0x222624 : 0x111312,
          roughness: 0.92,
          metalness: 0.06
        });
        glassMesh = new THREE.Mesh(plinthGeo, plinthMat);
        glassMesh.position.y = -2.80; // Centro em -2.80 -> base repousa exatamente em -3.20 (piso)
        glassMesh.receiveShadow = true;
        glassMesh.castShadow = true;
        group.add(glassMesh);

        // Moldura chanfrada superior do pedestal (altura 0.16m, de -2.40m a -2.24m)
        const capGeo = new THREE.BoxGeometry(2.32, 0.16, 2.32);
        const capMesh = new THREE.Mesh(capGeo, plinthMat);
        capMesh.position.y = -2.32;
        capMesh.receiveShadow = true;
        capMesh.castShadow = true;
        group.add(capMesh);

        // Base Orgânica de Calcário / Montagem Curatorial (Conforme referência visual criativo 04.png)
        // Altura 0.22m, de -2.24m a -2.02m
        const mountGeo = new THREE.CylinderGeometry(0.78, 0.92, 0.22, 32);
        const mountMat = new THREE.MeshStandardMaterial({
          color: isLight ? 0xd4d2cc : 0x262a28,
          roughness: 0.88,
          metalness: 0.08
        });
        const mountMesh = new THREE.Mesh(mountGeo, mountMat);
        mountMesh.position.y = -2.13;
        mountMesh.receiveShadow = true;
        mountMesh.castShadow = true;
        group.add(mountMesh);

        // Colar de engaste da coluna vertebral (altura 0.14m, de -2.02m a -1.88m)
        const collarGeo = new THREE.CylinderGeometry(0.50, 0.62, 0.14, 32);
        const collarMat = new THREE.MeshStandardMaterial({
          color: isLight ? 0x2e3330 : 0x181b19,
          roughness: 0.82,
          metalness: 0.20
        });
        const collar = new THREE.Mesh(collarGeo, collarMat);
        collar.position.y = -1.95;
        collar.receiveShadow = true;
        collar.castShadow = true;
        group.add(collar);
        
        // Área de colisão invisível ampliada para a escultura de escala monumental 3x
        const hitGeo = new THREE.CylinderGeometry(2.8, 2.8, 8.8, 16);
        const hitMat = new THREE.MeshBasicMaterial({ visible: false });
        const hitMesh = new THREE.Mesh(hitGeo, hitMat);
        hitMesh.position.y = 1.0;
        group.add(hitMesh);
        (hitMesh as any).artworkData = art;
      } else {
        const glassGeo = new THREE.BoxGeometry(glassW, glassH, glassD);
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transmission: 0.97,
          roughness: isLight ? 0.04 : 0.06,
          roughnessMap: glassRoughnessTex,
          ior: 1.48,
          thickness: 0.40,
          attenuationColor: new THREE.Color(0xe8fff8),
          attenuationDistance: 4.5,
          transparent: true,
          opacity: 0.88,
          reflectivity: 0.65
        });
        glassMesh = new THREE.Mesh(glassGeo, glassMat);
        glassMesh.castShadow = true;
        glassMesh.receiveShadow = true;
        group.add(glassMesh);

        const frameGeo = new THREE.BoxGeometry(glassW + 0.036, glassH + 0.036, glassD + 0.036);
        const frameEdges = new THREE.EdgesGeometry(frameGeo);
        const wireframe = new THREE.LineSegments(frameEdges, new THREE.LineBasicMaterial({
          color: isLight ? 0x4a4d4b : 0x242826,
          linewidth: 1
        }));
        group.add(wireframe);
      }

      let paperMat: THREE.MeshStandardMaterial;
      let videoElement: HTMLVideoElement | undefined;
      let artworkTex: THREE.Texture;
      let posterTexture: THREE.Texture | undefined;
      let videoTexture: THREE.VideoTexture | undefined;

      if (art.medium === 'video' && art.videoSrc) {
        // Carrega SEMPRE a imagem estática de alta definição como poster inicial (elimina 100% o risco de vitrine preta)
        const pTex = textureLoader.load(art.imageSrc);
        pTex.minFilter = THREE.LinearMipmapLinearFilter;
        pTex.colorSpace = THREE.SRGBColorSpace;
        posterTexture = pTex;
        artworkTex = pTex;

        const vid = document.createElement('video');
        vid.src = art.videoSrc;
        vid.crossOrigin = 'anonymous';
        vid.loop = true;
        vid.muted = true;
        vid.defaultMuted = true;
        vid.playsInline = true;
        vid.setAttribute('playsinline', '');
        vid.setAttribute('webkit-playsinline', '');
        vid.setAttribute('muted', '');
        vid.setAttribute('data-art-id', art.id);
        vid.preload = 'none'; // Não sobrecarrega memória e decodificadores da GPU M1 na inicialização
        // Elemento fora da visão mas ativo no layout (evita congelamento da decodificação em Chromium/Safari)
        vid.style.position = 'fixed';
        vid.style.top = '-9999px';
        vid.style.left = '-9999px';
        vid.style.width = '1px';
        vid.style.height = '1px';
        vid.style.opacity = '0';
        vid.style.pointerEvents = 'none';
        document.body.appendChild(vid);

        const vTex = new THREE.VideoTexture(vid);
        vTex.minFilter = THREE.LinearFilter;
        vTex.magFilter = THREE.LinearFilter;
        vTex.generateMipmaps = false;
        vTex.colorSpace = THREE.SRGBColorSpace;
        videoTexture = vTex;

        paperMat = new THREE.MeshStandardMaterial({
          map: pTex,
          emissive: new THREE.Color(0xffffff),
          emissiveMap: pTex,
          emissiveIntensity: 0.08, // Estado de repouso curatorial (fade suave ao aproximar)
          roughness: 0.95,
          metalness: 0.0,
          side: THREE.DoubleSide
        });

        const swapToVideo = () => {
          if (paperMat.map !== vTex) {
            paperMat.map = vTex;
            paperMat.emissiveMap = vTex;
            paperMat.needsUpdate = true;
          }
          const currentCinema = useAppStore.getState().cinemaArtwork;
          if (currentCinema && currentCinema.id === art.id) {
            artPlaneMat.map = vTex;
            artPlaneMat.needsUpdate = true;
          }
        };

        vid.addEventListener('playing', swapToVideo);
        videoElement = vid;
      } else if (isEspinhaco) {
        // Obra Interativa 3D: painel de papel é transparente para visualização 360° da escultura
        const tex = textureLoader.load(art.imageSrc);
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        artworkTex = tex;

        paperMat = new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          opacity: 0.0,
          roughness: 0.96,
          metalness: 0.0
        });
      } else {
        const tex = textureLoader.load(art.imageSrc);
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        artworkTex = tex;

        paperMat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.96,
          metalness: 0.0,
          side: THREE.DoubleSide
        });
      }

      // Painel Físico 3D da Obra (espessura de 3.2cm, passepartout e visibilidade bilateral 360°)
      const boardThickness = 0.032;
      const paperGeo = new THREE.BoxGeometry(paperW, paperH, boardThickness);
      const panelEdgeMat = new THREE.MeshStandardMaterial({
        color: isLight ? 0xc8c6be : 0x161817,
        roughness: 0.92,
        metalness: 0.02
      });

      // BoxGeometry (6 faces: Right, Left, Top, Bottom, Front, Back)
      // Front (+Z) e Back (-Z) exibem a arte, enquanto as laterais têm acabamento fosco de papelaria
      const panelMaterials = [
        panelEdgeMat,
        panelEdgeMat,
        panelEdgeMat,
        panelEdgeMat,
        paperMat,
        paperMat
      ];
      const paperMesh = new THREE.Mesh(paperGeo, panelMaterials);
      // Posição no centro físico e geométrico absoluto da caixa de vidro (Z = 0)
      paperMesh.position.set(0, 0, 0);
      if (isEspinhaco) {
        paperMesh.visible = false;
      }
      (paperMesh as any).artworkData = art;
      (glassMesh as any).artworkData = art;
      group.add(paperMesh);

      // ─── ESCULTURA 3D DO ESPINHAÇO ───
      let espinhacoHitProxyMesh: THREE.Mesh | undefined;
      if (isEspinhaco) {
        const espinhacoTotemGroup = new THREE.Group();

        // Hit Proxy Interativo (Cilindro invisível cobrindo todo o fuste vertebral de ~8.5m)
        const hitGeo = new THREE.CylinderGeometry(1.6, 1.8, 8.8, 16);
        const hitMat = new THREE.MeshBasicMaterial({ visible: false });
        espinhacoHitProxyMesh = new THREE.Mesh(hitGeo, hitMat);
        espinhacoHitProxyMesh.position.y = 1.8;
        (espinhacoHitProxyMesh as any).artworkData = art;
        group.add(espinhacoHitProxyMesh);

        // 1. Grupo Suporte do Modelo (Ondulação Cinética + Giro Interativo)
        const spineHolder = new THREE.Group();
        spineHolder.position.set(0, 0, 0);
        espinhacoTotemGroup.add(spineHolder);

        // 2. Escultura Sólida em Prata / Metal Acetinado Polido (Referência Visual criativo 04.png)
        // Coluna vertebral fóssil fundida em liga nobre de prata e peltre com relevo e oclusão de alta definição
        const spineGltfLoader = new GLTFLoader();
        spineGltfLoader.setMeshoptDecoder(MeshoptDecoder);

        let spineMeshAttached = false;
        const attachSpineMesh = (gltfScene: THREE.Group) => {
          if (spineMeshAttached) return;
          spineMeshAttached = true;

          const solidGeo = malhaDoEspinhaco(gltfScene);
          if (solidGeo) {
            solidGeo.computeBoundingBox();
            const bbox = solidGeo.boundingBox!;
            const scale = 8.45;

            // Se o modelo tiver mapa de oclusão ou normal, garante segundo conjunto de UVs
            if (!solidGeo.getAttribute('uv2') && solidGeo.getAttribute('uv')) {
              solidGeo.setAttribute('uv2', solidGeo.getAttribute('uv'));
            }

            // Material Físico de Alta Fidelidade (Prata Martelada / Aço Fosco Escovado de Museu)
            // Utiliza normal map procedural de martelamento artesanal com dispersão luminosa aveludada
            const hammeredTex = createHammeredMetalNormalTexture();
            const silverMaterial = new THREE.MeshPhysicalMaterial({
              color: new THREE.Color(0xa3a8ae),           // prata: metal pleno, sem corpo difuso. Com as normais certas, o branco de antes vira gesso
              metalness: 1.0,
              roughness: 0.3,
              normalMap: hammeredTex,
              normalScale: new THREE.Vector2(1.2, 1.2),   // Facetas sutis de martelamento artesanal
              clearcoat: 0.12,
              clearcoatRoughness: 0.3,
              envMapIntensity: 0.5,
              side: THREE.DoubleSide
            });

            const spineSolid = new THREE.Mesh(solidGeo, silverMaterial);
            spineSolid.scale.set(scale, scale, scale);

            // Ancoragem milimétrica no colar do pedestal:
            // O crânio se engasta no colar superior em y = -1.90m com zero flutuação ou vão
            const lowestY = bbox.min.y * scale;
            spineSolid.position.y = -1.90 - lowestY;
            spineSolid.position.x = 0;
            spineSolid.position.z = 0;
            spineSolid.castShadow = true;
            spineSolid.receiveShadow = true;
            (spineSolid as any).artworkData = art;

            spineHolder.add(spineSolid);
            if (espinhacoTotem) {
              espinhacoTotem.solidMesh = spineSolid;
            }
          }
        };

        // Carrega prioritariamente o arquivo local para evitar latência ou restrições de CORS
        spineGltfLoader.load(
          `${cleanBase}models/espinhaco-leve.glb`,
          (gltfLocal) => attachSpineMesh(gltfLocal.scene),
          undefined,
          () => {
            // Fallback para Bunny CDN se necessário
            spineGltfLoader.load(`${BUNNY_CDN_GIGANTERA}/models/espinhaco.glb`, (gltf) => {
              attachSpineMesh(gltf.scene);
            });
          }
        );

        // 3. Sistema de Iluminação de Museu Especializado em Metal Esculpido (Highlights + Sombras Vivas Suaves)
        // Key Spotlight rasante de alta definição projetando sombras aveludadas de cada vértebra
        const spineKeySpot = new THREE.SpotLight(0xfffcf5, 5.2, 38, Math.PI / 4.0, 0.40, 1.1);
        spineKeySpot.position.set(3.8, 7.8, 4.2);
        spineKeySpot.target = spineHolder;
        spineKeySpot.castShadow = true;
        spineKeySpot.shadow.bias = -0.0003;
        spineKeySpot.shadow.normalBias = 0.04;
        spineKeySpot.shadow.radius = 3.5;
        spineKeySpot.shadow.mapSize.width = 2048;
        spineKeySpot.shadow.mapSize.height = 2048;
        espinhacoTotemGroup.add(spineKeySpot);
        espinhacoTotemGroup.add(spineKeySpot.target);

        // Preenchimento de chão suave em degradê quente que elimina 100% sombras pretas quadriculadas
        const sanctuaryShadowFillLight = new THREE.PointLight(0xe8edf2, 0.55, 14, 1.4);
        sanctuaryShadowFillLight.position.set(0, -2.6, 2.0);
        espinhacoTotemGroup.add(sanctuaryShadowFillLight);

        // Top Rim Spot para desenhar as cristas da coluna contra o fundo escuro
        const spineTopSpot = new THREE.SpotLight(0xf0f4fc, 3.8, 30, Math.PI / 3.8, 0.40, 1.2);
        spineTopSpot.position.set(-3.2, 9.0, -1.5);
        spineTopSpot.target = spineHolder;
        espinhacoTotemGroup.add(spineTopSpot);

        // Rim light traseiro neutro para recorte nítido da silhueta metálica
        const spineRimLight = new THREE.PointLight(0xdde8f5, 1.4, 24.0, 1.4);
        spineRimLight.position.set(-3.8, 4.5, -3.2);
        espinhacoTotemGroup.add(spineRimLight);

        // Luz Interna Focal da Escultura Monumental (Branco de museu puro)
        const totemLight = new THREE.PointLight(0xffffff, 1.4, 18.0, 1.4);
        totemLight.position.set(0, 2.5, 1.2);
        espinhacoTotemGroup.add(totemLight);

        // Luz suave de preenchimento inferior sobre a base
        const fillLight = new THREE.PointLight(0xedf0f5, 0.9, 14.0, 1.4);
        fillLight.position.set(0, -1.2, 1.2);
        espinhacoTotemGroup.add(fillLight);

        group.add(espinhacoTotemGroup);

        espinhacoTotem = {
          item: null as any,
          group: espinhacoTotemGroup,
          spineHolder,
          totemLight,
          solidMesh: null,
          hitProxy: espinhacoHitProxyMesh || null,
          pointsCloud: null,
          wakeFactor: 0.0,
          currentYawOffset: 0.0
        };
      }

      // Plaquinha Física 3D em Baixo da Obra
      // NOTA: A plaquinha NÃO é adicionada ao group para evitar que flutue com a obra.
      // Ela é adicionada diretamente à cena e segue apenas o X/Z do grupo, com Y fixo perto do chão.
      const plaqueW = Math.min(glassW * 0.72, 2.6);
      const plaqueGeo = new THREE.BoxGeometry(plaqueW, 0.68, 0.04);
      const plaqueTex = createPlaqueTexture(art, idx, isLight);
      const plaqueMat = new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.82,
        metalness: 0.08
      });
      const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
      // Y fixo: quasi-chão sem encostar (-3.2 é o chão; placa fica em -2.85 = 35cm acima)
      const plaqueWorldY = -2.85;
      if (isEspinhaco) {
        // Placa da obra Espinhaço posicionada logo na transição de um piso para o outro (Z ≈ -52m)
        plaqueMesh.position.set(0, plaqueWorldY, -52.2);
        plaqueMesh.rotation.y = 0; // Voltada de frente para o visitante no corredor
      } else {
        plaqueMesh.position.set(coords.x, plaqueWorldY, coords.z);
        if (coords.rotY) plaqueMesh.rotation.y = coords.rotY;
      }
      plaqueMesh.castShadow = true;
      plaqueMesh.receiveShadow = true;
      (plaqueMesh as any).artworkData = art;
      (plaqueMesh as any).isArtworkPlaque = true;
      // Tag para acompanhar qual artworkItem pertence
      (plaqueMesh as any).artworkId = art.id;
      scene.add(plaqueMesh);

      scene.add(group);
      artworkItems.push({
        group,
        glassMesh,
        paperMesh,
        plaqueMesh,
        artwork: art,
        paperMat,
        texture: artworkTex,
        posterTex: posterTexture,
        videoTex: videoTexture,
        videoEl: videoElement,
        hallwayPos: new THREE.Vector3(coords.x, coords.y, coords.z),
        hallwayRotY: coords.rotY || 0,
        gridPos: new THREE.Vector3(0, 0, 0),
        gridRotY: 0,
        gridScale: 0.48,
        idx,
        hitProxy: espinhacoHitProxyMesh,
        currentLuminance: 0.28
      });

      if (isEspinhaco && espinhacoTotem) {
        espinhacoTotem.item = artworkItems[artworkItems.length - 1];
        if (espinhacoHitProxyMesh) espinhacoTotem.hitProxy = espinhacoHitProxyMesh;
      }
    });

    let hoveredArtInGridId: string | null = null;

    // Função de cálculo procedural das coordenadas de grade para o modo Acervo (TAB)
    const computeGridTargets = (filter: string, page: number) => {
      let visibleArts: Artwork[] = [];
      if (filter === 'all') {
        visibleArts = ARTWORKS_CATALOG;
      } else if (filter === 'still') {
        visibleArts = ARTWORKS_CATALOG.filter((a) => a.medium === 'still');
      } else if (filter === 'video') {
        visibleArts = ARTWORKS_CATALOG.filter((a) => a.medium === 'video');
      } else if (filter === 'interactive') {
        visibleArts = ARTWORKS_CATALOG.filter((a) => a.medium === 'interactive');
      } else if (filter === 'sound') {
        visibleArts = []; // No modo som, os quadros recuam suavemente para o console sonoro
      }

      const pageSize = 8;
      const startIndex = page * pageSize;
      const pageArts = visibleArts.slice(startIndex, startIndex + pageSize);

      artworkItems.forEach((item) => {
        const pageIdx = pageArts.findIndex((a) => a.id === item.artwork.id);
        if (pageIdx !== -1) {
          if (filter === 'video') {
            // Vídeos em linha frontal centralizada
            const col = pageIdx;
            const x = -3.6 + col * 3.6;
            const y = 0.5;
            item.gridPos.set(x, y, 0.0);
            item.gridRotY = 0;
            item.gridScale = 0.54;
          } else if (filter === 'interactive') {
            // Obra interativa em destaque central monumental
            item.gridPos.set(0.0, 0.6, 0.0);
            item.gridRotY = 0;
            item.gridScale = 0.68;
          } else if (filter === 'still') {
            // 3 colunas × 2 linhas, mais compactas
            const col = pageIdx % 3;
            const row = Math.floor(pageIdx / 3);
            const x = -3.4 + col * 3.4;
            const y = row === 0 ? 1.6 : -0.8;
            item.gridPos.set(x, y, 0.0);
            item.gridRotY = 0;
            item.gridScale = 0.48;
          } else {
            // 'all': 4 colunas × 2 linhas - vitrines menores e mais arejadas
            const col = pageIdx % 4;
            const row = Math.floor(pageIdx / 4);
            const x = -4.8 + col * 3.2;
            const y = row === 0 ? 1.6 : -0.85;
            item.gridPos.set(x, y, 0.0);
            item.gridRotY = 0;
            item.gridScale = 0.48;
          }
        } else {
          // Obras fora do filtro ou da página recuam elegantemente no salão
          item.gridPos.set(item.hallwayPos.x * 1.5, item.hallwayPos.y + 4.5, -28.0);
          item.gridRotY = item.hallwayRotY;
          item.gridScale = 0.001;
        }
      });
    };

    computeGridTargets('all', 0);

    // ─── AURA DE PARTÍCULAS MAGNÉTICAS - Vitrines Espinhaço ───
    // Sistema de halo orbital para as obras interativas da série Espinhaço.
    // Partículas orbitam com física de ruído, dando presença tátil à obra no salão.
    const espinhacoAuraItems: {
      points: THREE.Points;
      mat: THREE.PointsMaterial;
      positions: Float32Array;
      phases: Float32Array;
      speeds: Float32Array;
      artworkIdx: number;
    }[] = [];

    // Removida qualquer nuvem ou halo de partículas da escultura Espinhaço:
    // A escultura é exibida puramente como monolito fundido de metal maciço e prata lunar.
    const espinhacoItems: typeof artworkItems = [];

    // 7. RIG DE INSPEÇÃO 3D EM PRIMEIRO PLANO (A Obra saindo da vitrine em 3D)
    // Renderizado em cena e câmera de inspeção dedicada com clearDepth() no loop de renderização,
    // tornando matematicamente impossível qualquer chão, parede, viga ou objeto do salão cortar a obra!
    const inspectionScene = new THREE.Scene();
    const inspectionCam = new THREE.PerspectiveCamera(getAdaptiveFov(width, height), width / height, 0.1, 50);
    inspectionCam.position.set(0, 0, 0);

    const inspectionRig = new THREE.Group();
    inspectionRig.position.set(0, 0, -1.9);
    inspectionRig.visible = false;

    // Moldura preta sólida e uniforme
    const backingGeo = new THREE.PlaneGeometry(1.0, 1.0);
    const backingMat = new THREE.MeshBasicMaterial({
      color: isLight ? 0x141615 : 0x050606,
      depthWrite: true,
      depthTest: true
    });
    const inspectionBacking = new THREE.Mesh(backingGeo, backingMat);
    inspectionBacking.renderOrder = 1;
    inspectionRig.add(inspectionBacking);

    // Plano da Obra em Primeiro Plano (Imunidade total à iluminação externa e sem corte geométrico)
    // z = 0.005 para ficar perfeitamente colado na moldura sem distorção angular nem z-fighting
    const artPlaneGeo = new THREE.PlaneGeometry(1.0, 1.0);
    const artPlaneMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.FrontSide,
      toneMapped: false, // Imunidade a sombras ou luzes externas da galeria
      depthWrite: true,
      depthTest: true
    });
    const inspectionArtMesh = new THREE.Mesh(artPlaneGeo, artPlaneMat);
    inspectionArtMesh.position.z = 0.005;
    inspectionArtMesh.renderOrder = 2;
    inspectionRig.add(inspectionArtMesh);

    inspectionScene.add(inspectionRig);

    // Variáveis de controle de inspeção 3D (Rotação, Pan e Zoom fluidos)
    let targetInspRotX = 0;
    let targetInspRotY = 0;
    let curInspRotX = 0;
    let curInspRotY = 0;
    let targetInspZoom = 1.0;
    let curInspZoom = 1.0;
    let targetPanX = 0;
    let targetPanY = 0;
    let curPanX = 0;
    let curPanY = 0;
    let currentArtW = 1.0;
    let currentArtH = 1.3;
    let inspectionTransition = 0.0;
    let activeCinemaArtId: string | null = null;
    let isMouseDown = false;

    // 8. Viewmodel 3D do CD Jewel Case em POV com Mão Low-Poly
    const cdViewmodel = new CDViewmodel3D((track) => {
      setCurrentAudioTrack(track);
      setIsAudioPlaying(true);
    });
    camera.add(cdViewmodel.rootGroup);
    scene.add(camera);

    // 9. Motor de Jogabilidade em Primeira Pessoa (Player Controller FPS)
    const playerController = new PlayerController(camera, container, {
      walkSpeed: 10.5,
      sprintMultiplier: 1.65,
      minZ: layout.playerBounds.minZ,
      maxZ: layout.playerBounds.maxZ,
      minX: layout.playerBounds.minX,
      maxX: layout.playerBounds.maxX
    });
    playerControllerRef.current = playerController;
    playerController.updateBounds(layout.playerBounds);
    // Colisao com a medida real de cada objeto (caixas no chao). Antes eram circulos: paravam longe da vitrine
    // de frente e deixavam atravessar as pontas e os bancos.
    playerController.obstacles = [];
    playerController.colliders = layout.artworksWithCoords.map((a) => {
      const c = a.computedCoords;
      if (a.medium === 'interactive' || (a as any).interactiveExperience === 'espinhaco') return { x: c.x, z: c.z, hx: 1.25, hz: 1.25, rot: 0 }; // pedestal 2,5 x 2,5
      const ratio = a.aspectRatioNum || (a.aspectRatio === '16 / 9' ? 1400 / 787 : 781 / 1400);
      const paperW = ratio > 1 ? 4.8 : 4.8 * ratio;
      return { x: c.x, z: c.z, hx: (paperW + 0.35) / 2, hz: 0.45 / 2, rot: c.rotY || 0 }; // vitrine
    });
    playerController.colliders.push({ x: 2.8, z: 18, hx: 0.43, hz: 0.36, rot: 0 }); // pedestal do CD
    playerController.colliders.push({ x: -9, z: 14, hx: 4, hz: 0.6, rot: 0 }, { x: 9, z: 14, hx: 4, hz: 0.6, rot: 0 }); // defletores do foyer
    layout.benchesZ.filter((bz) => bz > -50).forEach((bz) => playerController.colliders.push({ x: 0, z: bz, hx: 0.8, hz: 2.2, rot: 0 })); // bancos

    if (import.meta.env.DEV || /[?&]teste/.test(location.search)) (window as any).__galeria = { pc: playerController, layout };

    // Enquadramento cinematográfico inicial na entrada: CD em primeiro plano e galeria em perspectiva
    camera.position.set(0, 0.4, 23.5);
    playerController.position.set(0, 0.4, 23.5);
    playerController.yaw = -0.16;
    camera.rotation.y = -0.16;

    playerController.onStepTrackCD = (step) => {
      cdViewmodel.stepTrack(step);
    };

    playerController.onPointerLockChange = (locked) => {
      useAppStore.getState().setPointerLocked(locked);
    };

    playerController.onTouchJoystickChange = (data) => {
      setJoystickData(data);
    };

    playerController.onSectorSelect = (sectorNum) => {
      const state = useAppStore.getState();
      if (sectorNum === 1) state.warpToSector('entrance-audio');
      else if (sectorNum === 2) state.warpToSector('tetrapode');
      else if (sectorNum === 3) state.warpToSector('costa-critica');
      else if (sectorNum === 4) state.warpToSector('espinhaco-vitrines');
      else if (sectorNum === 5) state.warpToSector('interactive-sanctuary');
    };

    playerController.onInteract = () => {
      const state = useAppStore.getState();
      if (state.cinemaArtwork) {
        state.closeCinema();
        return;
      }
      if (state.isHoldingCD) {
        state.stowCD();
        cdViewmodel.stow();
        return;
      }

      // 1. Raycast frontal central com prioridade estrita para obras de arte
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      const candidates = [
        ...artworkItems.map((m) => m.glassMesh),
        ...artworkItems.map((m) => m.paperMesh),
        ...artworkItems.map((m) => m.plaqueMesh),
        ...artworkItems.filter((m) => m.hitProxy).map((m) => m.hitProxy!),
        cdCaseMesh,
        cdPaperMesh,
        cdBackMesh
      ];
      const maxArtDist = camera.position.z < -50 ? 15.0 : 7.0;
      const hits = raycaster.intersectObjects(candidates);
      const validHits = hits.filter((h) => ((h.object as any).isCDStation ? h.distance <= 3.5 : h.distance <= maxArtDist));
      if (validHits.length > 0) {
        const hitObj = validHits[0].object as any;
        if (hitObj.artworkData) {
          soundEngine.playGlassPassSound();
          openCinema(hitObj.artworkData as Artwork);
          return;
        } else if (hitObj.isCDStation && validHits[0].distance <= 3.5) {
          const isFirst = !useAppStore.getState().hasInspectedCDBefore;
          state.takeCD();
          cdViewmodel.take(isFirst);
          return;
        }
      }

      // 2. Interação direcional de proximidade estreita:
      const camDir = new THREE.Vector3();
      camera.getWorldDirection(camDir);
      const toObj = new THREE.Vector3();

      for (const item of artworkItems) {
        const dist = camera.position.distanceTo(item.group.position);
        const isSpine = item.artwork.medium === 'interactive' || (item.artwork as any).interactiveExperience === 'espinhaco';
        const maxDist = isSpine ? 14.0 : 3.5;
        if (dist <= maxDist) {
          toObj.subVectors(item.group.position, camera.position).normalize();
          const minDot = isSpine ? 0.35 : 0.65;
          if (camDir.dot(toObj) > minDot) {
            soundEngine.playGlassPassSound();
            openCinema(item.artwork);
            return;
          }
        }
      }

      // 3. Estação de CD: se estiver a menos de 3.0m e olhando para o pedestal
      const distToCD = Math.hypot(camera.position.x - 2.8, camera.position.z - 18);
      if (distToCD < 3.0) {
        toObj.set(2.8 - camera.position.x, 0, 18 - camera.position.z).normalize();
        if (camDir.dot(toObj) > 0.5) {
          const isFirst = !useAppStore.getState().hasInspectedCDBefore;
          state.takeCD();
          cdViewmodel.take(isFirst);
          return;
        }
      }
    };

    playerController.onCancelAction = () => {
      const state = useAppStore.getState();
      if (state.cinemaArtwork) {
        state.closeCinema();
      } else if (state.isHoldingCD) {
        state.stowCD();
        cdViewmodel.stow();
      }
    };

    playerController.onTouchTap = (clientX: number, clientY: number) => {
      const state = useAppStore.getState();
      if (state.cinemaArtwork) return;

      const rect = container.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * 2 - 1;
      const y = -((clientY - rect.top) / rect.height) * 2 + 1;
      const tapCoord = new THREE.Vector2(x, y);
      mouseCoord.copy(tapCoord);

      // CASO A: Usuário segurando o CD Jewel Case 3D
      if (state.isHoldingCD) {
        raycaster.setFromCamera(tapCoord, camera);
        if (state.cdFlipped && cdViewmodel.backInlayMesh) {
          const cdHits = raycaster.intersectObject(cdViewmodel.backInlayMesh);
          if (cdHits.length > 0 && cdHits[0].uv) {
            const trackIdx = cdViewmodel.getTrackIndexAtUV(cdHits[0].uv);
            if (trackIdx !== null) {
              cdViewmodel.selectTrackByIndex(trackIdx);
              return;
            }
          }
        }
        const caseHits = raycaster.intersectObjects(cdViewmodel.caseGroup.children, true);
        if (caseHits.length > 0) {
          state.flipCD();
          cdViewmodel.flip();
          return;
        }
        return;
      }

      // CASO B: Usuário no Modo Acervo 3D em Grade (TAB)
      if (state.viewMode === 'archive') {
        raycaster.setFromCamera(tapCoord, camera);
        const gridCandidates = artworkItems
          .filter((item) => item.gridScale > 0.1)
          .flatMap((item) => [item.glassMesh, item.paperMesh, item.plaqueMesh]);
        const gridHits = raycaster.intersectObjects(gridCandidates, false);
        const validGridHits = gridHits.filter((h) => h.distance <= 25.0);
        if (validGridHits.length > 0) {
          const hitObj = validGridHits[0].object as any;
          if (hitObj.artworkData) {
            soundEngine.playGlassPassSound();
            openCinema(hitObj.artworkData as Artwork);
            return;
          }
        }
        return;
      }

      // CASO C: Salão 3D Espacial
      raycaster.setFromCamera(tapCoord, camera);

      // 1. Toque no CD / Pedestal na entrada
      const cdCandidates = [restingCDGroup, cdPlaqueMesh, cdStand, deckMesh];
      const cdHits = raycaster.intersectObjects(cdCandidates, true);
      if (cdHits.length > 0 && cdHits[0].distance < 16) {
        if (cdHits[0].distance < 5.0) {
          const isFirst = !useAppStore.getState().hasInspectedCDBefore;
          state.takeCD();
          cdViewmodel.take(isFirst);
        } else {
          playerController.glideTo(2.8, 21.0, 0);
        }
        return;
      }

      // 2. Toque em uma vitrine ou obra de arte
      const artCandidates = [
        ...artworkItems.map((m) => m.glassMesh),
        ...artworkItems.map((m) => m.paperMesh),
        ...artworkItems.map((m) => m.plaqueMesh),
        ...artworkItems.filter((m) => m.hitProxy).map((m) => m.hitProxy!)
      ];
      const artHits = raycaster.intersectObjects(artCandidates, true);
      if (artHits.length > 0) {
        const hit = artHits[0];
        const hitArt = (hit.object as any).artworkData as Artwork | undefined;
        if (hitArt) {
          const foundItem = artworkItems.find((a) => a.artwork.id === hitArt.id);
          if (foundItem) {
            const artIdx = layout.artworksWithCoords.findIndex((a) => a.id === hitArt.id);
            if (artIdx !== -1) {
              state.setCurrentArtworkIndex(artIdx);
            }
            const isSpine = hitArt.medium === 'interactive' || (hitArt as any).interactiveExperience === 'espinhaco';
            if (hit.distance <= (isSpine ? 16.0 : 12.0)) {
              soundEngine.playGlassPassSound();
              openCinema(hitArt);
            } else {
              const spot = layout.viewingSpots.find((s) => s.artworkId === hitArt.id);
              if (spot) {
                const dx = foundItem.group.position.x - spot.x;
                const dz = foundItem.group.position.z - spot.z;
                const targetYaw = Math.atan2(-dx, -dz);
                playerController.glideTo(spot.x, spot.z, targetYaw);
              }
            }
            return;
          }
        }
      }

      // 3. Toque nos anéis contemplativos no piso
      const ringCandidates = viewingSpotRings.map((r) => r.mesh);
      const ringHits = raycaster.intersectObjects(ringCandidates, true);
      if (ringHits.length > 0) {
        const hitRing = viewingSpotRings.find((r) => r.mesh === ringHits[0].object);
        if (hitRing) {
          const foundItem = artworkItems.find((a) => a.artwork.id === hitRing.spot.artworkId);
          if (foundItem) {
            const dx = foundItem.group.position.x - hitRing.spot.x;
            const dz = foundItem.group.position.z - hitRing.spot.z;
            const targetYaw = Math.atan2(-dx, -dz);
            playerController.glideTo(hitRing.spot.x, hitRing.spot.z, targetYaw);
            const artIdx = layout.artworksWithCoords.findIndex((a) => a.id === hitRing.spot.artworkId);
            if (artIdx !== -1) {
              state.setCurrentArtworkIndex(artIdx);
            }
            return;
          }
        }
      }

      // 4. Toque Livre no Piso para Caminhar (Tap-to-Walk Waypoint - Padrão Obras Imersivas / Matterport)
      const floorHits = raycaster.intersectObjects(walkableFloors, false);
      if (floorHits.length > 0) {
        const hitPoint = floorHits[0].point;
        // Limites de segurança arquitetônica para manter o visitante dentro do salão
        // o destino fica onde se pode estar: dentro dos limites e fora dos objetos (o anel marca onde vai parar)
        const { x: clampedX, z: clampedZ } = playerController.livrar(hitPoint.x, hitPoint.z);

        triggerWaypointRing(clampedX, -3.18, clampedZ);
        soundEngine.playFootstepSound();
        playerController.glideTo(clampedX, clampedZ);
        useAppStore.getState().setHasPlayerMoved(true);
        return;
      }
    };

    playerController.onToggleArchive = () => {
      const cur = useAppStore.getState().viewMode;
      const next = cur === 'spatial' ? 'archive' : 'spatial';
      useAppStore.getState().setViewMode(next);
      if (next === 'spatial') {
        playerController.requestLock();
      } else {
        playerController.exitLock();
      }
    };

    playerController.onToggleGuide = () => {
      useAppStore.getState().toggleGuideModal();
    };

    playerController.onPlayerActivity = () => {
      if (!useAppStore.getState().hasPlayerMoved) {
        useAppStore.getState().setHasPlayerMoved(true);
      }
    };

    playerController.onNextStill = () => {
      useAppStore.getState().nextStillSheet();
    };

    playerController.onPrevStill = () => {
      useAppStore.getState().prevStillSheet();
    };

    playerController.onResetStillZoom = () => {
      useAppStore.getState().toggleLoupeMode();
    };

    playerController.onToggleVideoAudio = () => {
      useAppStore.getState().toggleVideoAudio();
    };

    playerController.onFlipCD = () => {
      const state = useAppStore.getState();
      if (state.isHoldingCD) {
        state.flipCD();
        cdViewmodel.flip();
      }
    };

    playerController.onScrollCD = (delta) => {
      cdViewmodel.scrollTracks(delta);
    };

    // 10. Interação por Raycasting & Clique
    const raycaster = new THREE.Raycaster();
    const mouseCoord = new THREE.Vector2();

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0) {
        isMouseDown = true;
      }
    };

    const onMouseUp = () => {
      isMouseDown = false;
      const state = useAppStore.getState();
      if (state.cinemaArtwork) {
        try {
          document.body.style.cursor = state.isLoupeMode ? 'move' : 'default';
        } catch {}
      }
    };

    const onPointerMove = (e: MouseEvent) => {
      const state = useAppStore.getState();
      const isCinema = Boolean(state.cinemaArtwork);
      const holding = state.isHoldingCD;

      const rect = container.getBoundingClientRect();
      mouseCoord.x = ((e.clientX - rect.left) / width) * 2 - 1;
      mouseCoord.y = -((e.clientY - rect.top) / height) * 2 + 1;

      // Se estiver no Modo Cinema (Inspeção 3D da Obra)
      if (isCinema) {
        if (state.isLoupeMode) {
          // Pan fluido do Modo Lupa de Crítico
          targetPanX -= e.movementX * 0.0035;
          targetPanY += e.movementY * 0.0035;
          const maxPanX = Math.max(0.35, (currentArtW * (curInspZoom - 1.0)) * 0.45);
          const maxPanY = Math.max(0.35, (currentArtH * (curInspZoom - 1.0)) * 0.45);
          targetPanX = Math.max(-maxPanX, Math.min(maxPanX, targetPanX));
          targetPanY = Math.max(-maxPanY, Math.min(maxPanY, targetPanY));
          document.body.style.cursor = 'move';
        } else if (isMouseDown) {
          targetInspRotY += e.movementX * 0.0035;
          targetInspRotX += e.movementY * 0.0035;
          targetInspRotY = Math.max(-0.55, Math.min(0.55, targetInspRotY));
          targetInspRotX = Math.max(-0.4, Math.min(0.4, targetInspRotX));
          document.body.style.cursor = 'grabbing';
        } else {
          document.body.style.cursor = 'default';
        }
        return;
      }

      // Se estiver segurando o CD na mão
      if (holding) {
        // Sem sway de cursor para manter a precisão e estabilidade total do clique nas faixas!
        if (cdViewmodel.backInlayMesh) {
          raycaster.setFromCamera(mouseCoord, camera);
          const cdHits = raycaster.intersectObject(cdViewmodel.backInlayMesh);
          if (cdHits.length > 0 && cdHits[0].uv) {
            const trackIdx = cdViewmodel.getTrackIndexAtUV(cdHits[0].uv);
            cdViewmodel.setHoveredTrack(trackIdx);
            useAppStore.getState().setHoveredTrackIndex(trackIdx);
            document.body.style.cursor = 'pointer';
            return;
          } else {
            cdViewmodel.setHoveredTrack(null);
            useAppStore.getState().setHoveredTrackIndex(null);
          }
        }
        document.body.style.cursor = 'default';
        return;
      }

      // MODO ACERVO 3D EM GRADE (TAB): Raycasting livre com o cursor do mouse sem Pointer Lock
      if (state.viewMode === 'archive' && !state.cinemaArtwork) {
        if ((e.target as HTMLElement).closest('button, aside, nav, header, footer, .archive-brutalist-filters, .archive-portfolio-header, .archive-sound-drawer, [role="dialog"]')) {
          if (hoveredArtInGridId) {
            hoveredArtInGridId = null;
            document.body.style.cursor = 'default';
          }
          return;
        }

        raycaster.setFromCamera(mouseCoord, camera);
        const gridCandidates = artworkItems
          .filter((item) => item.gridScale > 0.1)
          .flatMap((item) => [item.glassMesh, item.paperMesh, item.plaqueMesh]);

        const gridHits = raycaster.intersectObjects(gridCandidates, false);
        const validGridHits = gridHits.filter((h) => h.distance <= 18.0);

        if (validGridHits.length > 0) {
          const hitObj = validGridHits[0].object as any;
          if (hitObj.artworkData) {
            const hitArt = hitObj.artworkData as Artwork;
            if (hoveredArtInGridId !== hitArt.id) {
              hoveredArtInGridId = hitArt.id;
              soundEngine.playTactileHoverTick();
            }
            document.body.style.cursor = 'pointer';
            return;
          }
        }

        if (hoveredArtInGridId) {
          hoveredArtInGridId = null;
          document.body.style.cursor = 'default';
        }
        return;
      }

      // Chama updateRaycaster ao mover o mouse (se não estiver travado)
      if (!playerController.isLocked) {
        updateRaycaster();
      }
    };

    const updateRaycaster = () => {
      const state = useAppStore.getState();
      if (state.cinemaArtwork || state.isHoldingCD || state.viewMode === 'archive') return;

      const candidates = [
        ...artworkItems.map((m) => m.glassMesh),
        ...artworkItems.map((m) => m.paperMesh),
        ...artworkItems.map((m) => m.plaqueMesh),
        ...artworkItems.filter((m) => m.hitProxy).map((m) => m.hitProxy!),
        cdCaseMesh,
        cdPaperMesh,
        cdBackMesh,
        cdPlaqueMesh,
        cdStand,
        deckMesh
      ];

      const maxArtDist = camera.position.z < -50 ? 15.0 : 7.0;

      // 1. Testa retículo central (0, 0) com alcance focado
      raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
      let hits = raycaster.intersectObjects(candidates);
      let validHits = hits.filter((h) => ((h.object as any).isCDStation ? h.distance <= 3.5 : h.distance <= maxArtDist));

      // 2. Se não acertou pelo centro e o cursor do mouse estiver livre, testa pelas coordenadas do cursor
      if (validHits.length === 0 && !playerController.isLocked) {
        raycaster.setFromCamera(mouseCoord, camera);
        hits = raycaster.intersectObjects(candidates);
        validHits = hits.filter((h) => ((h.object as any).isCDStation ? h.distance <= 3.5 : h.distance <= maxArtDist));
      }

      if (validHits.length > 0) {
        const hitObj = validHits[0].object as any;
        if (hitObj.artworkData) {
          setHoveredArtwork(hitObj.artworkData as Artwork);
          useAppStore.getState().setHoveredTarget('artwork');
          setReticleState('artwork');
          document.body.style.cursor = 'pointer';
        } else if (hitObj.isCDStation) {
          useAppStore.getState().setHoveredTarget('cd');
          setReticleState('cd');
          document.body.style.cursor = 'pointer';
        }
      } else {
        setHoveredArtwork(null);
        useAppStore.getState().setHoveredTarget(null);
        setReticleState('idle');
        document.body.style.cursor = 'default';
      }
    };

    const onClick = (e: MouseEvent) => {
      soundEngine.unlockAudio();

      if ((e.target as HTMLElement).closest('button, aside, nav, .cd-viewmodel-hud-dock, .cinema-bottom-feather-bar, .cinema-top-inspection-hud, .still-prancheta-dock, .modal-backdrop, .controls-guide-card, .controls-guide-card-graphic, header, footer, [role="dialog"], .archive-brutalist-filters, .archive-portfolio-header, .archive-sound-drawer')) {
        return;
      }

      const state = useAppStore.getState();

      const rect = container.getBoundingClientRect();
      const currentMouseCoord = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );

      // MODO ACERVO 3D EM GRADE (TAB): Clique com o mouse livre abre a obra no Cinema sem Pointer Lock
      if (state.viewMode === 'archive' && !state.cinemaArtwork) {
        raycaster.setFromCamera(currentMouseCoord, camera);
        const gridCandidates = artworkItems
          .filter((item) => item.gridScale > 0.1)
          .flatMap((item) => [item.glassMesh, item.paperMesh, item.plaqueMesh]);

        const gridHits = raycaster.intersectObjects(gridCandidates, false);
        const validGridHits = gridHits.filter((h) => h.distance <= 18.0);

        if (validGridHits.length > 0) {
          const hitObj = validGridHits[0].object as any;
          if (hitObj.artworkData) {
            soundEngine.playDiscreteClickSound();
            openCinema(hitObj.artworkData as Artwork);
            return;
          }
        }
        return;
      }

      // Se uma ação acabou de ser fechada (cooldown anti-clique fantasma de 350ms)
      if (Date.now() - state.lastActionCloseTime < 350) {
        return;
      }

      // Se estiver no Modo Cinema, não interage com a galeria de fundo
      if (state.cinemaArtwork) {
        return;
      }

      // Se estiver segurando o CD na mão
      if (state.isHoldingCD) {
        raycaster.setFromCamera(currentMouseCoord, camera);
        if (state.cdFlipped && cdViewmodel.backInlayMesh) {
          const cdHits = raycaster.intersectObject(cdViewmodel.backInlayMesh);
          if (cdHits.length > 0 && cdHits[0].uv) {
            const trackIdx = cdViewmodel.getTrackIndexAtUV(cdHits[0].uv);
            if (trackIdx !== null) {
              cdViewmodel.selectTrackByIndex(trackIdx);
              return;
            }
          }
        }
        // Se clicou no estojo de CD (capa ou acrílico)
        const caseHits = raycaster.intersectObjects(cdViewmodel.caseGroup.children, true);
        if (caseHits.length > 0) {
          if (!state.cdFlipped) {
            state.flipCD();
            cdViewmodel.flip();
          } else {
            // Na contracapa, só vira se o clique for explicitamente na moldura externa
            const hitFrame = caseHits.some((h) => h.object !== cdViewmodel.backInlayMesh);
            if (hitFrame) {
              state.flipCD();
              cdViewmodel.flip();
            }
          }
          return;
        }
        return;
      }

      // Raycast em tempo de clique com validação física estrita de distância
      const candidates = [
        ...artworkItems.map((m) => m.glassMesh),
        ...artworkItems.map((m) => m.paperMesh),
        ...artworkItems.map((m) => m.plaqueMesh),
        ...artworkItems.filter((m) => m.hitProxy).map((m) => m.hitProxy!),
        cdCaseMesh,
        cdPaperMesh,
        cdBackMesh
      ];

      const maxArtDist = camera.position.z < -50 ? 15.0 : 7.0;

      // Se estiver em Pointer Lock (modo FPS), o clique sempre usa o centro da mira (0, 0)
      // Se estiver sem lock, testa o ponto clicado pelo cursor na tela
      const targetPoint = playerController.isLocked ? new THREE.Vector2(0, 0) : currentMouseCoord;
      raycaster.setFromCamera(targetPoint, camera);
      let hits = raycaster.intersectObjects(candidates);
      let validHits = hits.filter((h) => ((h.object as any).isCDStation ? h.distance <= 3.5 : h.distance <= maxArtDist));

      // Se não acertou no ponto clicado e o mouse estava livre, confere também o centro da tela
      if (validHits.length === 0 && !playerController.isLocked) {
        raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
        hits = raycaster.intersectObjects(candidates);
        validHits = hits.filter((h) => ((h.object as any).isCDStation ? h.distance <= 3.5 : h.distance <= maxArtDist));
      }

      if (validHits.length > 0) {
        const hitObj = validHits[0].object as any;
        if (hitObj.artworkData) {
          soundEngine.playGlassPassSound();
          openCinema(hitObj.artworkData as Artwork);
          return;
        } else if (hitObj.isCDStation && validHits[0].distance <= 3.5) {
          const isFirst = !useAppStore.getState().hasInspectedCDBefore;
          useAppStore.getState().takeCD();
          cdViewmodel.take(isFirst);
          return;
        }
      }

      // Se clicou no espaço vazio da galeria (chão, teto, paredes ou ar):
      // NUNCA abre obras fantasmas por proximidade!
      // Solicita Pointer Lock para travar a mira e segurar o giro 360° fluido!
      if (!playerController.isLocked && !state.isMobile) {
        playerController.requestLock();
      }
    };

    // Zoom fluido com Roda do Mouse no Modo Cinema 3D
    // Mínimo 0.85 para a obra nunca desaparecer; duplo-clique reseta para 100%
    const onWheel = (e: WheelEvent) => {
      const state = useAppStore.getState();
      if (state.cinemaArtwork) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -0.15 : 0.15;
        targetInspZoom = Math.max(0.95, Math.min(3.5, targetInspZoom + delta));
        // Snap to 1.0 if close to it, avoiding getting lost in strange zoom scales
        if (Math.abs(targetInspZoom - 1.0) < 0.08) {
          targetInspZoom = 1.0;
        }
        state.setInspectionZoom(targetInspZoom);
        if (targetInspZoom > 1.8 && !state.isLoupeMode) {
          state.setLoupeMode(true);
        } else if (targetInspZoom <= 1.2 && state.isLoupeMode) {
          state.setLoupeMode(false);
        }
        return;
      }
    };

    // Duplo-clique na obra reseta zoom para 100%
    const onDblClick = () => {
      const state = useAppStore.getState();
      if (state.cinemaArtwork) {
        targetInspZoom = 1.0;
        state.setInspectionZoom(1.0);
        state.setLoupeMode(false);
      }
    };
    window.addEventListener('dblclick', onDblClick);

    // Escuta global para atalhos táteis de jogabilidade (R, Q, E, Escape)
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      const state = useAppStore.getState();
      if (e.key === 'r' || e.key === 'R') {
        if (state.cinemaArtwork) {
          e.preventDefault();
          e.stopPropagation();
          state.toggleLoupeMode();
        }
      } else if (e.key === 'i' || e.key === 'I') {
        if (state.cinemaArtwork) {
          if (state.cinemaArtwork.medium === 'interactive') {
            // Permite que o componente interativo Espinhaço gerencie seus atalhos e fichas
            return;
          }
          e.preventDefault();
          e.stopPropagation();
          state.toggleCinemaInfo();
          soundEngine.playTactileHoverTick();
        } else if (!state.isHoldingCD && state.hoveredArtwork) {
          // Na galeria aberta: mirar numa obra e apertar I abre a obra no cinema já com a ficha expandida!
          e.preventDefault();
          e.stopPropagation();
          soundEngine.playDiscreteClickSound();
          openCinema(state.hoveredArtwork);
        }
      } else if (e.key === 'q' || e.key === 'Q' || e.key === 'Escape' || e.key === 'e' || e.key === 'E') {
        if (state.cinemaArtwork || state.isHoldingCD) {
          e.preventDefault();
          e.stopPropagation();
          if (state.cinemaArtwork) state.closeCinema();
          if (state.isHoldingCD) {
            state.stowCD();
            cdViewmodel.stow();
          }
          playerController.resumeAimControl();
          handleRequestLock();
        }
      } else if (!state.cinemaArtwork && !state.isHoldingCD && state.viewMode === 'spatial') {
        if (e.code === 'Digit1' || e.code === 'Numpad1' || e.key === '1') {
          e.preventDefault();
          state.warpToSector('entrance-audio');
        } else if (e.code === 'Digit2' || e.code === 'Numpad2' || e.key === '2') {
          e.preventDefault();
          state.warpToSector('tetrapode');
        } else if (e.code === 'Digit3' || e.code === 'Numpad3' || e.key === '3') {
          e.preventDefault();
          state.warpToSector('costa-critica');
        } else if (e.code === 'Digit4' || e.code === 'Numpad4' || e.key === '4') {
          e.preventDefault();
          state.warpToSector('espinhaco-vitrines');
        } else if (e.code === 'Digit5' || e.code === 'Numpad5' || e.key === '5') {
          e.preventDefault();
          state.warpToSector('interactive-sanctuary');
        }
      }
    };

    // Sincronização direta com o estado da store para alternância do Modo Lupa
    const unsubLoupe = useAppStore.subscribe((state, prev) => {
      if (state.isLoupeMode !== prev.isLoupeMode) {
        if (state.isLoupeMode) {
          targetInspZoom = 2.8;
          targetInspRotX = 0;
          targetInspRotY = 0;
        } else {
          targetInspZoom = 1.0;
          targetInspRotX = 0;
          targetInspRotY = 0;
          targetPanX = 0;
          targetPanY = 0;
        }
      }
    });

    const handleRequestLock = () => {
      try {
        (document.activeElement as HTMLElement)?.blur?.();
      } catch {}
      playerController.resumeAimControl();
      playerController.requestLock();
    };

    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('click', onClick);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onGlobalKeyDown, { capture: true });
    window.addEventListener('gigantera:request-lock', handleRequestLock);

    const handleFlipCDEvent = () => {
      const state = useAppStore.getState();
      if (state.isHoldingCD) {
        cdViewmodel.flip();
      }
    };
    window.addEventListener('gigantera:flip-cd', handleFlipCDEvent);

    const onResize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      camera.aspect = width / height;
      camera.fov = getAdaptiveFov(width, height);
      camera.updateProjectionMatrix();

      inspectionCam.aspect = width / height;
      inspectionCam.fov = getAdaptiveFov(width, height);
      inspectionCam.updateProjectionMatrix();

      renderer.setSize(width, height);
    };
    window.addEventListener('resize', onResize);

    // ─── GESTÃO DE CICLO DE VIDA DA ABA (Visibilidade / Suspensão de Recursos AAA) ───
    // Quando o usuário muda de aba ou abre múltiplas janelas, a galeria suspende o loop da GPU
    // e pausa os decodificadores de vídeo para não engasgar a memória unificada do Mac M1
    let isPageVisible = typeof document !== 'undefined' ? document.visibilityState === 'visible' : true;
    const onVisibilityChange = () => {
      isPageVisible = document.visibilityState === 'visible';
      if (!isPageVisible) {
        artworkItems.forEach((item) => {
          if (item.videoEl && !item.videoEl.paused) {
            item.videoEl.pause();
          }
        });
        if (projVideo && !projVideo.paused) {
          projVideo.pause();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Assinatura dinâmica da qualidade gráfica com PBR adaptativo para Mac M1 / Retina
    const applyQualitySettings = (q: 'light' | 'med' | 'high') => {
      if (q === 'high') {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        sunLight.castShadow = true;
        floorMat.roughness = isLight ? 0.22 : 0.28;
        floorMat.clearcoat = 0.58;
        floorMat.clearcoatRoughness = 0.14;
        floorMat.normalScale.set(0.35, 0.35);
        wallMat.normalScale.set(0.28, 0.28);
      } else if (q === 'med') {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
        sunLight.castShadow = false; // Foco nos spots curatoriais do Espinhaço, aliviando a GPU do Mac M1
        floorMat.roughness = isLight ? 0.28 : 0.34;
        floorMat.clearcoat = 0.38;
        floorMat.clearcoatRoughness = 0.18;
        floorMat.normalScale.set(0.20, 0.20);
        wallMat.normalScale.set(0.15, 0.15);
      } else {
        renderer.shadowMap.enabled = false;
        sunLight.castShadow = false;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.0));
        floorMat.roughness = 0.48;
        floorMat.clearcoat = 0.0;
        floorMat.normalScale.set(0.0, 0.0);
        wallMat.normalScale.set(0.0, 0.0);
        // Pausa todos os vídeos imediatamente no modo leve
        artworkItems.forEach((item) => {
          if (item.videoEl && !item.videoEl.paused) {
            item.videoEl.pause();
          }
          if (item.posterTex && item.paperMat.map !== item.posterTex) {
            item.paperMat.map = item.posterTex;
            item.paperMat.emissiveMap = item.posterTex;
            item.paperMat.needsUpdate = true;
          }
        });
      }
      renderer.shadowMap.needsUpdate = true;
      floorMat.needsUpdate = true;
      wallMat.needsUpdate = true;
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && (obj as THREE.Mesh).material) {
          const mat = (obj as THREE.Mesh).material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => { m.needsUpdate = true; });
          } else {
            mat.needsUpdate = true;
          }
        }
      });
    };

    applyQualitySettings(useAppStore.getState().graphicsQuality);

    // so quando a qualidade muda: sem o filtro, qualquer mudanca da loja (o fps a cada segundo) reaplicava o dpr do nivel
    // e brigava com o governador de dpr do laco, trocando o tamanho do canvas a cada quadro no celular
    const unsubQuality = useAppStore.subscribe((state, prev) => {
      if (state.graphicsQuality !== prev.graphicsQuality) applyQualitySettings(state.graphicsQuality);
    });

    // Função de transição instantânea de tema sem recriar a cena Three.js nem o PlayerController
    const applyTheme3D = (currentTheme: 'light' | 'dark') => {
      const isL = currentTheme === 'light';
      const tokens = TOKENS.themes[currentTheme];
      scene.fog = new THREE.FogExp2(tokens.canvasFog, 0.014);
      renderer.setClearColor(tokens.canvasFog);
      renderer.toneMappingExposure = isL ? 0.98 : 1.08;

      hemiLight.color.set(isL ? 0xf4f2ea : 0x181c1a);
      hemiLight.groundColor.set(isL ? 0xdcd8cd : 0x0a0c0b);
      hemiLight.intensity = isL ? 0.90 : 0.75;

      ambientLight.color.set(isL ? 0xf0ede4 : 0x141716);
      ambientLight.intensity = isL ? 0.38 : 0.42;

      sunLight.color.set(isL ? 0xfff8ed : 0xffebd0);
      sunLight.intensity = isL ? 1.65 : 1.95;

      visitorLight.color.set(isL ? 0xfff3d8 : 0xe4c379);
      visitorLight.intensity = isL ? 0.85 : 1.45;

      floorMat.map = isL ? floorLightTex : floorDarkTex;
      floorMat.roughness = isL ? 0.24 : 0.30;
      floorMat.clearcoat = isL ? 0.48 : 0.58;
      floorMat.needsUpdate = true;

      wallMat.map = isL ? wallLightTex : wallDarkTex;
      wallMat.needsUpdate = true;

      plinthMat.color.set(isL ? 0x222625 : 0x161918);
      deckMat.color.set(isL ? 0x333836 : 0x242826);
      spkBodyMat.color.set(isL ? 0xeeece5 : 0x181a19);
      baffleMat.color.set(isL ? 0x242725 : 0x0c0e0d);
      coneMat.color.set(isL ? 0xd0cec7 : 0x333635);
      bracketMat.color.set(isL ? 0x666866 : 0x242826);
      backingMat.color.set(isL ? 0x141615 : 0x050606);
      if (sanctuaryCeilingMat) {
        sanctuaryCeilingMat.color.set(isL ? 0x161817 : 0x070908);
      }
      if (sanctuaryBeamMat) {
        sanctuaryBeamMat.color.set(isL ? 0x181b1a : 0x0a0c0b);
      }
    };

    const unsubTheme = useAppStore.subscribe((state, prev) => {
      if (state.theme !== prev.theme) {
        applyTheme3D(state.theme);
      }
    });

    const unsubGlide = useAppStore.subscribe((state) => {
      if (state.targetGlideSpot) {
        playerController.glideTo(
          state.targetGlideSpot.x,
          state.targetGlideSpot.z,
          state.targetGlideSpot.targetYaw
        );
        useAppStore.getState().setTargetGlideSpot(null);
      }
    });

    // so quando o giroscopio liga ou desliga: senao cada mudanca da loja recalibrava a mira e vibrava o celular
    const unsubGyro = useAppStore.subscribe((state, prev) => {
      if (state.isGyroscopeActive !== prev.isGyroscopeActive) playerController.setGyroActive(state.isGyroscopeActive);
    });

    // Inscrição para controle de estado do CD POV (Mobile Bottom Dock e Atalhos)
    if (useAppStore.getState().isHoldingCD) {
      cdViewmodel.take(false);
    }

    const unsubCD = useAppStore.subscribe((state, prev) => {
      if (state.isHoldingCD !== prev.isHoldingCD) {
        if (state.isHoldingCD) {
          const isFirst = !state.hasInspectedCDBefore;
          cdViewmodel.take(isFirst);
          useAppStore.getState().setHasInspectedCDBefore(true);
        } else {
          cdViewmodel.stow();
        }
      }
      if (state.cdFlipped !== prev.cdFlipped) {
        if (state.cdFlipped && Math.abs(cdViewmodel.getTargetFlipAngle() - Math.PI) > 0.2) {
          cdViewmodel.flip();
        } else if (!state.cdFlipped && Math.abs(cdViewmodel.getTargetFlipAngle()) > 0.2) {
          cdViewmodel.flip();
        }
      }
      if (state.currentAudioTrack.id !== prev.currentAudioTrack.id) {
        cdViewmodel.setActiveTrack(state.currentAudioTrack.id);
      }
    });

    const checkMobile = () => {
      const isMob = window.innerWidth <= 960 || ('ontouchstart' in window);
      useAppStore.getState().setIsMobile(isMob);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);

    // 11. Loop de Animação a 60 FPS com Frustum Culling Otimizado e Monitor de Performance
    let rafId: number;
    let prevCamZ = camera.position.z;
    let prevTargetZ = useAppStore.getState().cameraTargetZ;

    let wasInArchive = false;
    let archiveTransition = 0.0;
    const playerSavedPos = new THREE.Vector3();
    let playerSavedYaw = 0;
    let playerSavedPitch = 0;
    const archiveCamPos = new THREE.Vector3(0, 0.6, 9.5);
    const camDirVec = new THREE.Vector3();
    const toArtVec = new THREE.Vector3();

    let lastTime = performance.now();
    let clockElapsedTime = 0;
    const cameraFrustum = new THREE.Frustum();
    const cameraProjScreenMatrix = new THREE.Matrix4();

    // ─── DYNAMIC RESOLUTION SCALING (DRS) FRAME GOVERNOR (PADRÃO AAA) ───
    // Amortecedor EMA que monitora o orçamento de frame da GPU (alvo 16.6ms / 60 FPS)
    // Se múltiplas abas abertas ou tarefas do sistema gerarem pressão na GPU/RAM do Mac M1,
    // o DRS reduz suavemente o DPR para preservar fluidez de 60 FPS cravados;
    // assim que o sistema respira, recupera a resolução plena Retina instantaneamente.
    let emaFrameTime = 16.6;
    let currentDprScale = 1.0;

    const fpsRingBuffer: number[] = [];
    let lastFpsReportTime = performance.now();
    const benchmarkStartTime = performance.now();
    let benchmarkEvaluated = false;
    let lastRenderedSheetIndex = -1;

    let quadrosPintados = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);

      // Suspensão de recursos: se a aba estiver oculta ou minimizada, não consome GPU no M1
      if (!isPageVisible) return;

      try {
        const currentTimeMs = performance.now();
        const delta = Math.min((currentTimeMs - lastTime) / 1000, 0.08);
        lastTime = currentTimeMs;
        clockElapsedTime += delta;
        const elapsedTime = clockElapsedTime;

        // Atualização da matriz de projeção e frustum para culling direcional
        cameraProjScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        cameraFrustum.setFromProjectionMatrix(cameraProjScreenMatrix);

        const storeState = useAppStore.getState();
        const currentCinemaArt = storeState.cinemaArtwork;
        const holdingCD = storeState.isHoldingCD;
        const isAudioPlaying = storeState.isAudioPlaying;

        // Execução do DRS Frame Governor
        const rawDeltaMs = delta * 1000;
        emaFrameTime = emaFrameTime * 0.92 + rawDeltaMs * 0.08;

        const baseTargetDpr = storeState.graphicsQuality === 'high' ? 1.75 : storeState.graphicsQuality === 'med' ? 1.25 : 1.0;
        const maxNativeDpr = Math.min(window.devicePixelRatio || 1, baseTargetDpr);

        if (emaFrameTime > 20.0) { // < 50 FPS: pressão de recursos
          currentDprScale = Math.max(0.72, currentDprScale - 0.015);
        } else if (emaFrameTime < 15.5) { // > 64 FPS: folga de GPU
          currentDprScale = Math.min(1.0, currentDprScale + 0.008);
        }

        const dynamicDpr = Math.max(0.85, maxNativeDpr * currentDprScale);
        if (Math.abs(renderer.getPixelRatio() - dynamicDpr) > 0.06) {
          renderer.setPixelRatio(dynamicDpr);
        }

      // Transição fluida entre Exploração FPS e Modo Acervo 3D em Grade (TAB)
      const isArchiveMode = storeState.viewMode === 'archive' && !currentCinemaArt;
      const targetArchT = isArchiveMode ? 1.0 : 0.0;

      if (isArchiveMode) {
        if (!wasInArchive) {
          playerSavedPos.copy(playerController.position);
          playerSavedYaw = playerController.yaw;
          playerSavedPitch = playerController.pitch;
          wasInArchive = true;
          playerController.isArchiveActive = true;
          if (playerController.isLocked) {
            playerController.exitLock();
          }
        }
      } else {
        if (wasInArchive && archiveTransition < 0.02) {
          wasInArchive = false;
          playerController.isArchiveActive = false;
        }
      }

      archiveTransition = THREE.MathUtils.lerp(archiveTransition, targetArchT, 0.075);

      playerController.isHoldingCD = holdingCD;
      playerController.isCinemaActive = Boolean(currentCinemaArt);
      if (currentCinemaArt && playerController.isLocked) {
        playerController.exitLock();
      }

      // Oculta o CD no pedestal quando estiver na mão
      restingCDGroup.visible = !holdingCD;

      // Monitor de performance rolling FPS e auto-benchmark inicial
      const now = performance.now();
      fpsRingBuffer.push(delta);
      if (fpsRingBuffer.length > 60) fpsRingBuffer.shift();

      if (now - lastFpsReportTime > 300) {
        const avgD = fpsRingBuffer.reduce((a, b) => a + b, 0) / fpsRingBuffer.length;
        const curFps = Math.round(1 / Math.max(0.001, avgD));
        useAppStore.getState().setCurrentFps(curFps);
        lastFpsReportTime = now;

        if (!benchmarkEvaluated && now - benchmarkStartTime > 3500) {
          benchmarkEvaluated = true;
          if (curFps < 45 && storeState.graphicsQuality === 'high') {
            useAppStore.getState().setGraphicsQuality('med');
            useAppStore.getState().setPerformanceSuggestion('Performance ajustada para Médio');
            setTimeout(() => useAppStore.getState().setPerformanceSuggestion(null), 5000);
          }
        } else if (benchmarkEvaluated) {
          if (curFps < 40 && storeState.graphicsQuality === 'high') {
            useAppStore.getState().setPerformanceSuggestion('Taxa reduzida: recomendamos Médio');
          } else if (curFps < 32 && storeState.graphicsQuality === 'med') {
            useAppStore.getState().setPerformanceSuggestion('Taxa reduzida: recomendamos Baixo');
          } else if (curFps >= 57 && storeState.performanceSuggestion) {
            useAppStore.getState().setPerformanceSuggestion(null);
          }
        }
      }

      // Transição suave de Z por botões da interface
      const currentStoreTargetZ = storeState.cameraTargetZ;
      if (Math.abs(currentStoreTargetZ - prevTargetZ) > 0.5) {
        playerController.position.z = THREE.MathUtils.lerp(playerController.position.z, currentStoreTargetZ, 0.12);
        if (Math.abs(playerController.position.z - currentStoreTargetZ) < 0.2) {
          prevTargetZ = currentStoreTargetZ;
        }
      } else {
        prevTargetZ = currentStoreTargetZ;
      }

      // Atualiza física do jogador (só anda se não estiver inspecionando obra nem em acervo)
      playerController.update(delta);
      cdViewmodel.update(elapsedTime, playerController.isMoving());

      if (archiveTransition > 0.001) {
        computeGridTargets(storeState.activeFilter, storeState.archiveGridPage);

        // Suaviza a câmera do jogador para a posição frontal monumental do acervo
        // Em telas verticais (mobile portrait), afasta a câmera sutilmente para acomodar a grade sem cortes
        const isMobPortrait = width < height;
        const targetArchZ = isMobPortrait ? 13.5 : 9.5;
        const targetArchY = isMobPortrait ? 0.75 : 0.6;
        archiveCamPos.set(0, targetArchY, targetArchZ);

        camera.position.lerpVectors(playerSavedPos, archiveCamPos, archiveTransition);

        const curCamYaw = THREE.MathUtils.lerp(playerSavedYaw, 0, archiveTransition);
        const curCamPitch = THREE.MathUtils.lerp(playerSavedPitch, 0, archiveTransition);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = curCamYaw;
        camera.rotation.x = curCamPitch;
        camera.rotation.z = 0;
      }

      // Rotina de Materialização das Obras (Intro 4s)
      if (elapsedTime <= 4.2) {
        const progress = Math.min(1, elapsedTime / 4.0);
        setIntroSpawnProgress(progress);

        artworkItems.forEach((item, idx) => {
          const spawnDelay = 0.3 + (idx / artworkItems.length) * 2.8;
          if (elapsedTime > spawnDelay) {
            const itemT = Math.min(1, (elapsedTime - spawnDelay) / 0.8);
            const easeScale = 1 - Math.pow(1 - itemT, 3);
            item.group.scale.set(easeScale, easeScale, easeScale);
          }
        });

        if (elapsedTime >= 4.0) {
          setIntroPhase('ready');
        }
      }

      // ─── SISTEMA ULTRA-INTELIGENTE DE PROXIMIDADE, BUFFER E FADING DE VÍDEOS ───
      // Garante fluidez absoluta a 60 FPS no MacBook M1 8GB e GPUs integradas
      const camPos = camera.position;
      const currentQuality = storeState.graphicsQuality;
      const maxConcurrentVideos = currentQuality === 'high' ? 2 : currentQuality === 'med' ? 1 : 0;
      const videoTriggerDist = currentQuality === 'high' ? 14.0 : 10.5;

      // Se estiver no Modo Cinema, apenas a obra em exibição toca; todas as outras do salão pausam
      if (currentCinemaArt) {
        artworkItems.forEach((item) => {
          if (!item.videoEl) return;
          if (item.artwork.id === currentCinemaArt.id) {
            if (item.videoEl.paused) item.videoEl.play().catch(() => {});
          } else {
            if (!item.videoEl.paused) item.videoEl.pause();
          }
        });
      } else {
        // ─── FRUSTUM & DIRECTIONAL STREAMING DE VÍDEOS (GAME ENGINE PATTERN) ───
        // Só consome decodificador de vídeo para obras que o jogador está realmente encarando
        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);
        const toArt = new THREE.Vector3();

        const videoCandidates: { item: typeof artworkItems[0]; dist: number; inView: boolean }[] = [];
        artworkItems.forEach((item) => {
          if (!item.videoEl) return;
          const dist = Math.hypot(camPos.x - item.hallwayPos.x, camPos.z - item.hallwayPos.z);
          toArt.set(item.hallwayPos.x - camPos.x, 0, item.hallwayPos.z - camPos.z).normalize();
          const dot = camDir.dot(toArt);
          const inFrustum = cameraFrustum.containsPoint(item.group.position);
          // Obra só é candidata ativa se estiver no campo de visão (dot > -0.15) e dentro do frustum
          const inView = dot > -0.15 && inFrustum;
          videoCandidates.push({ item, dist, inView });
        });

        // Ordena: primeiro as que estão no campo de visão do jogador, depois por menor distância
        videoCandidates.sort((a, b) => {
          if (a.inView && !b.inView) return -1;
          if (!a.inView && b.inView) return 1;
          return a.dist - b.dist;
        });

        let activePlayingCount = 0;
        videoCandidates.forEach(({ item, dist, inView }) => {
          const isEligible = inView && dist <= videoTriggerDist && activePlayingCount < maxConcurrentVideos;
          
          if (isEligible) {
            activePlayingCount++;
            if (item.videoEl && item.videoEl.paused) {
              item.videoEl.play().catch(() => {});
            }
            if (item.videoTex && item.videoEl && item.videoEl.readyState >= 2) {
              if (item.paperMat.map !== item.videoTex) {
                item.paperMat.map = item.videoTex;
                item.paperMat.emissiveMap = item.videoTex;
                item.paperMat.needsUpdate = true;
              }
            }
            // Revelação suave de luminosidade ao se aproximar (Curatorial Fade-In)
            const targetEmissive = isLight ? 0.22 : 0.26;
            item.paperMat.emissiveIntensity = THREE.MathUtils.lerp(
              item.paperMat.emissiveIntensity,
              targetEmissive,
              delta * 3.5
            );
          } else {
            // Obra fora do campo ou distância: pausa o vídeo imediatamente para liberar o hardware M1
            if (item.videoEl && !item.videoEl.paused) {
              item.videoEl.pause();
            }
            // Retorna ao pôster estático de alta definição (zero carga de decodificação)
            if (item.posterTex && item.paperMat.map !== item.posterTex) {
              item.paperMat.map = item.posterTex;
              item.paperMat.emissiveMap = item.posterTex;
              item.paperMat.needsUpdate = true;
            }
            // Fica suavemente escurecida / em repouso contemplativo quando distante
            const idleEmissive = isLight ? 0.08 : 0.05;
            item.paperMat.emissiveIntensity = THREE.MathUtils.lerp(
              item.paperMat.emissiveIntensity,
              idleEmissive,
              delta * 2.0
            );
          }
        });
      }

      // DINÂMICA DO MODO DE INSPEÇÃO 3D (Obra no Primeiro Plano saindo da vitrine)
      if (currentCinemaArt) {
        // Dispara hint de arrastar por 3s na entrada de cada obra
        if (activeCinemaArtId !== currentCinemaArt.id) {
          setShowDragHint(true);
          if (dragHintTimerRef.current) clearTimeout(dragHintTimerRef.current);
          dragHintTimerRef.current = window.setTimeout(() => setShowDragHint(false), 3000);
        }

        // Se a obra acabou de ser aberta ou se mudou de prancheta
        if (activeCinemaArtId !== currentCinemaArt.id || lastRenderedSheetIndex !== storeState.currentStillSheetIndex) {
          if (activeCinemaArtId && activeCinemaArtId !== currentCinemaArt.id) {
            const prevFound = artworkItems.find((a) => a.artwork.id === activeCinemaArtId);
            if (prevFound) prevFound.group.visible = true;
          }

          const found = artworkItems.find((a) => a.artwork.id === currentCinemaArt.id);
          if (found) {
            // Oculta completamente a vitrine do salão para eliminar camadas duplicadas
            found.group.visible = false;

            const isVid = currentCinemaArt.medium === 'video';
            if (isVid && found.videoEl) {
              // Se o vídeo já estiver pronto e com dados, usa a videoTexture;
              // Caso contrário, usa o posterTex para garantir que a obra nunca apareça preta
              if (found.videoEl.readyState >= 2 && !found.videoEl.error && found.videoTex) {
                artPlaneMat.map = found.videoTex;
              } else if (found.posterTex) {
                artPlaneMat.map = found.posterTex;
              } else {
                artPlaneMat.map = found.texture;
              }
              found.videoEl.play().catch(() => {});
            } else {
              // Se for imagem estática e tiver galeria, carrega a imagem da galeria sob demanda
              if (currentCinemaArt.medium === 'still' && currentCinemaArt.galleryImages && currentCinemaArt.galleryImages.length > 1) {
                const imgUrl = currentCinemaArt.galleryImages[storeState.currentStillSheetIndex];
                if (imgUrl) {
                   const tex = textureLoader.load(imgUrl);
                   tex.colorSpace = THREE.SRGBColorSpace;
                   artPlaneMat.map = tex;
                } else {
                   artPlaneMat.map = found.texture;
                }
              } else {
                artPlaneMat.map = found.texture;
              }
            }
            artPlaneMat.needsUpdate = true;

            // Cálculo de proporção rigorosa no rig de inspeção em primeiro plano
            const ratio = currentCinemaArt.aspectRatioNum || (currentCinemaArt.aspectRatio === '16 / 9' ? 1400 / 787 : 781 / 1400);
            let w: number;
            let h: number;

            if (ratio > 1.0) {
              w = Math.min(1.80, 1.30 * ratio);
              h = w / ratio;
            } else {
              h = 1.30;
              w = h * ratio;
            }

            currentArtW = w;
            currentArtH = h;

            inspectionArtMesh.geometry.dispose();
            inspectionArtMesh.geometry = new THREE.PlaneGeometry(w, h);
            inspectionBacking.geometry.dispose();
            inspectionBacking.geometry = new THREE.PlaneGeometry(w + 0.08, h + 0.08);

            inspectionRig.visible = true;
            inspectionTransition = 0.1;
            targetInspRotX = 0;
            targetInspRotY = 0;
            curInspRotX = 0;
            curInspRotY = 0;
            targetInspZoom = 1.0;
            curInspZoom = 1.0;
            curPanX = 0;
            curPanY = 0;
            targetPanX = 0;
            targetPanY = 0;
            activeCinemaArtId = currentCinemaArt.id;
            lastRenderedSheetIndex = storeState.currentStillSheetIndex;
          } else {
            // Obra aberta externamente ou via catálogo/admin
            const isVid = currentCinemaArt.medium === 'video';
            if (isVid && currentCinemaArt.videoSrc) {
              const posterTex = textureLoader.load(currentCinemaArt.imageSrc);
              posterTex.colorSpace = THREE.SRGBColorSpace;
              artPlaneMat.map = posterTex;

              const tempVid = document.createElement('video');
              tempVid.src = currentCinemaArt.videoSrc;
              tempVid.crossOrigin = 'anonymous';
              tempVid.loop = true;
              tempVid.muted = false;
              tempVid.playsInline = true;
              tempVid.setAttribute('playsinline', '');
              tempVid.setAttribute('webkit-playsinline', '');
              tempVid.style.position = 'fixed';
              tempVid.style.top = '-9999px';
              tempVid.style.left = '-9999px';
              tempVid.style.width = '1px';
              tempVid.style.height = '1px';
              tempVid.style.opacity = '0';
              tempVid.style.pointerEvents = 'none';
              document.body.appendChild(tempVid);

              const vidTex = new THREE.VideoTexture(tempVid);
              vidTex.colorSpace = THREE.SRGBColorSpace;
              tempVid.addEventListener('canplay', () => {
                artPlaneMat.map = vidTex;
                artPlaneMat.needsUpdate = true;
              });
              tempVid.play().then(() => {
                artPlaneMat.map = vidTex;
                artPlaneMat.needsUpdate = true;
              }).catch(() => {});
            } else if (currentCinemaArt.imageSrc) {
              const images = currentCinemaArt.galleryImages || [currentCinemaArt.imageSrc];
              const texUrl = images[storeState.currentStillSheetIndex] || currentCinemaArt.imageSrc;
              const tex = textureLoader.load(texUrl);
              tex.colorSpace = THREE.SRGBColorSpace;
              artPlaneMat.map = tex;
            }
            artPlaneMat.needsUpdate = true;

            const ratio = currentCinemaArt.aspectRatioNum || 1.0;
            const h = 1.30;
            const w = h * ratio;
            currentArtW = w;
            currentArtH = h;
            inspectionArtMesh.geometry.dispose();
            inspectionArtMesh.geometry = new THREE.PlaneGeometry(w, h);
            inspectionBacking.geometry.dispose();
            inspectionBacking.geometry = new THREE.PlaneGeometry(w + 0.08, h + 0.08);

            inspectionRig.visible = true;
            inspectionTransition = 0.1;
            // CRÍTICO: resetar rotação INSTANTANEAMENTE (não via lerp) para evitar obra rotacionada residual
            targetInspRotX = 0;
            targetInspRotY = 0;
            curInspRotX = 0;
            curInspRotY = 0;
            targetInspZoom = 1.0;
            curInspZoom = 1.0;
            curPanX = 0;
            curPanY = 0;
            targetPanX = 0;
            targetPanY = 0;
            activeCinemaArtId = currentCinemaArt.id;
          }
        }

        // Animação de interpolação da inspeção 3D
        inspectionTransition = THREE.MathUtils.lerp(inspectionTransition, 1.0, 0.1);

        if (storeState.isLoupeMode) {
          curInspZoom = THREE.MathUtils.lerp(curInspZoom, 2.8, 0.14);
          curInspRotX = THREE.MathUtils.lerp(curInspRotX, 0, 0.18);
          curInspRotY = THREE.MathUtils.lerp(curInspRotY, 0, 0.18);
          curPanX = THREE.MathUtils.lerp(curPanX, targetPanX, 0.15);
          curPanY = THREE.MathUtils.lerp(curPanY, targetPanY, 0.15);
        } else {
          curInspZoom = THREE.MathUtils.lerp(curInspZoom, targetInspZoom, 0.14);
          curInspRotX = THREE.MathUtils.lerp(curInspRotX, targetInspRotX, 0.12);
          curInspRotY = THREE.MathUtils.lerp(curInspRotY, targetInspRotY, 0.12);
          curPanX = THREE.MathUtils.lerp(curPanX, 0, 0.18);
          curPanY = THREE.MathUtils.lerp(curPanY, 0, 0.18);
        }

        inspectionRig.position.set(curPanX, curPanY, -1.9);
        inspectionRig.rotation.x = curInspRotX;
        inspectionRig.rotation.y = curInspRotY;
        const totalScale = curInspZoom * inspectionTransition;
        inspectionRig.scale.set(totalScale, totalScale, totalScale);

        // Nivelamento suave da inclinação vertical da câmera para enquadramento equilibrado
        playerController.pitch = THREE.MathUtils.lerp(playerController.pitch, 0, 0.08);
        camera.rotation.x = playerController.pitch;

        // A iluminação externa da galeria apaga suavemente, isolando a obra em 3D
        ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, 0.02, 0.08);
        sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, 0.02, 0.08);
      } else {
        // Se saiu da inspeção, devolve a obra à vitrine original no salão
        if (activeCinemaArtId) {
          const found = artworkItems.find((a) => a.artwork.id === activeCinemaArtId);
          if (found) {
            found.group.visible = true; // Vitrine completa reaparece no salão
          }
          inspectionRig.visible = false;
          activeCinemaArtId = null;
          curPanX = 0;
          curPanY = 0;
          targetPanX = 0;
          targetPanY = 0;
        }

        const defAmbient = isLight ? 0.75 : 0.55;
        const defSun = isLight ? 1.9 : 2.2;
        ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, defAmbient, 0.08);
        sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, defSun, 0.08);

        // Pulsação sutil dos pontos contemplativos no piso quando livre no salão
        viewingSpotRings.forEach(({ mesh, mat, spot }) => {
          const dist = Math.hypot(camera.position.x - spot.x, camera.position.z - spot.z);
          const isNear = dist < 2.2;
          const targetOpacity = isNear
            ? 0.5 + Math.sin(elapsedTime * 3.2) * 0.15
            : (spot.medium === 'video' ? 0.22 : 0.14);
          mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity, 0.1);
          if (isNear) {
            mesh.scale.setScalar(1.0 + Math.sin(elapsedTime * 2.8) * 0.04);
          } else {
            mesh.scale.setScalar(1.0);
          }
        });

        // Animação de expansão suave do Waypoint Ring de caminhada no piso
        if (waypointAnim.active) {
          const elapsedSec = (currentTimeMs - waypointAnim.startTime) / 1000;
          const t = Math.min(1.0, elapsedSec / waypointAnim.duration);
          if (t >= 1.0) {
            waypointAnim.active = false;
            waypointGroup.visible = false;
          } else {
            const scale = 0.4 + Math.sin(t * Math.PI * 0.5) * 1.5;
            waypointOuterRing.scale.set(scale, 1, scale);
            waypointInnerRing.scale.set(scale * 0.75, 1, scale * 0.75);
            const fade = Math.sin((1.0 - t) * Math.PI * 0.5);
            waypointOuterMat.opacity = fade * 0.85;
            waypointInnerMat.opacity = Math.max(0, 1.0 - t * 2.2) * 0.95;
          }
        }
      }

      // DISTORÇÃO DE AR ACÚSTICO & ATENUAÇÃO ESPACIAL FÍSICA
      if (isAudioPlaying) {
        const energy = soundEngine.getEnergy();

        // Efeito elegante de cúpula sônica 3D saindo das caixas (visível de frente e de lado)
        // Nota: O cone do woofer permanece estático em z = 0.196 eliminando qualquer Z-fighting ou piscamento
        acousticAirHaze.forEach(({ mesh, puffIdx }) => {
          const progress = ((elapsedTime * 0.70 + puffIdx * 0.25) % 1.0);
          // Expansão volumétrica tridimensional (X, Y e Z)
          mesh.scale.set(
            0.65 + progress * 2.8,
            0.65 + progress * 2.8,
            0.45 + progress * 2.3
          );
          // O domo avança para fora da parede em direção ao salão
          mesh.position.z = 0.20 + progress * 2.6;
          // Turbulência de ar sutil
          mesh.position.x = Math.sin(elapsedTime * 1.8 + puffIdx * 1.5) * 0.04 * progress;
          mesh.position.y = -0.13 + Math.cos(elapsedTime * 1.4 + puffIdx * 1.2) * 0.03 * progress;
          // Opacidade acústica sutil (sem linhas duras)
          (mesh.material as THREE.MeshBasicMaterial).opacity = Math.sin(progress * Math.PI) * (0.05 + energy * 0.09);
        });

        // Atualização de áudio espacial físico com atenuação e panner estéreo
        soundEngine.updateSpatialAcoustics(
          camera.position.x,
          camera.position.z,
          playerController.yaw,
          layout.speakers,
          storeState.soundVolume
        );
      } else {
        acousticAirHaze.forEach(({ mesh }) => {
          const mat = mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = THREE.MathUtils.lerp(mat.opacity, 0, 0.15);
        });
      }

      // Telemetria Z
      const velocityZ = camera.position.z - prevCamZ;
      prevCamZ = camera.position.z;
      updateCameraZ(camera.position.z, velocityZ);

      visitorLight.position.set(camera.position.x, camera.position.y + 1.0, camera.position.z);

      // ─── REATIVIDADE DA ILUMINAÇÃO AO ÁUDIO & AO FILTRO DJ ───
      const isAudioActive = isAudioPlaying && !storeState.isGlobalMuted;
      const audioDetail = isAudioActive ? soundEngine.getFrequenciesDetail() : { bass: 0, mid: 0, treble: 0, overall: 0 };
      const djFilter = storeState.djFilterValue;

      // Micro-respiração da luz do visitante com os sub-graves
      const baseVisitorInt = isLight ? 0.28 : 0.38;
      visitorLight.intensity = baseVisitorInt + audioDetail.bass * 0.14;

      // Micro-respiração da luz solar e claraboias com o ritmo da música
      const baseSunInt = isLight ? 0.85 : 1.05;
      sunLight.intensity = baseSunInt + (audioDetail.bass * 0.15) + (audioDetail.mid * 0.08);

      // Modulação de temperatura de cor e mood pelo Filtro DJ:
      // djFilter < 0 (Submerso): clima oceânico/mineral frio sutil
      // djFilter > 0 (Rarefeito): clima dourado champanhe aéreo sutil
      if (djFilter < -0.02) {
        const factor = Math.abs(djFilter);
        sunLight.color.setRGB(
          THREE.MathUtils.lerp(isLight ? 0.98 : 0.95, 0.75, factor * 0.3),
          THREE.MathUtils.lerp(isLight ? 0.96 : 0.89, 0.88, factor * 0.2),
          THREE.MathUtils.lerp(isLight ? 0.92 : 0.81, 1.0, factor * 0.4)
        );
        visitorLight.color.setRGB(
          THREE.MathUtils.lerp(isLight ? 1.0 : 0.89, 0.70, factor * 0.35),
          THREE.MathUtils.lerp(isLight ? 0.95 : 0.76, 0.90, factor * 0.2),
          THREE.MathUtils.lerp(isLight ? 0.85 : 0.47, 1.0, factor * 0.4)
        );
      } else if (djFilter > 0.02) {
        const factor = djFilter;
        sunLight.color.setRGB(
          THREE.MathUtils.lerp(isLight ? 0.98 : 0.95, 1.0, factor * 0.2),
          THREE.MathUtils.lerp(isLight ? 0.96 : 0.89, 0.94, factor * 0.2),
          THREE.MathUtils.lerp(isLight ? 0.92 : 0.81, 0.70, factor * 0.3)
        );
        visitorLight.color.setRGB(
          THREE.MathUtils.lerp(isLight ? 1.0 : 0.89, 1.0, factor * 0.2),
          THREE.MathUtils.lerp(isLight ? 0.95 : 0.76, 0.88, factor * 0.2),
          THREE.MathUtils.lerp(isLight ? 0.85 : 0.47, 0.55, factor * 0.2)
        );
      } else {
        sunLight.color.setHex(isLight ? 0xfbf6ec : 0xf2e4ce);
        visitorLight.color.setHex(isLight ? 0xfff3d8 : 0xe4c379);
      }

      // Micro-pulso volumétrico nos feixes de claraboia
      if (lightShaftMeshes.length > 0) {
        const shaftPulse = (isLight ? 0.012 : 0.018) + (audioDetail.mid * 0.015) + (Math.abs(djFilter) * 0.008);
        lightShaftMeshes.forEach((meshObj) => {
          (meshObj.outer.material as THREE.MeshBasicMaterial).opacity = shaftPulse;
          (meshObj.inner.material as THREE.MeshBasicMaterial).opacity = shaftPulse * 1.8;
        });
      }

      // Atualiza matriz de frustum para culling de vídeos e objetos fora do campo de visão
      cameraProjScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      cameraFrustum.setFromProjectionMatrix(cameraProjScreenMatrix);

      // Animação sutil dos dust motes atmosféricos
      const dustPosAttr = dustGeo.attributes.position as THREE.BufferAttribute;
      const dustPosArr = dustPosAttr.array as Float32Array;
      for (let p = 0; p < dustCount; p++) {
        dustPosArr[p * 3 + 1] = dustBaseY[p] + Math.sin(elapsedTime * 0.4 + p * 0.2) * 0.35;
        dustPosArr[p * 3] += Math.sin(elapsedTime * 0.3 + p) * 0.001;
      }
      dustPosAttr.needsUpdate = true;

      // ─── LÓGICA DE INTERAÇÃO DO TOTEM ESPINHAÇO (WAKE-ON-INTERACTION) ───
      // O fóssil fica em repouso preservado no totem e só desperta quando o visitante interage (proximidade < 4.8m ou mira/hover)
      const audioEnergy = isAudioPlaying ? soundEngine.getEnergy() : 0;
      let espinhacoWakeFactor = 0;

      if (espinhacoTotem && espinhacoTotem.item) {
        const item = espinhacoTotem.item;
        const distToCamera = Math.hypot(camera.position.x - item.hallwayPos.x, camera.position.z - item.hallwayPos.z);
        const isHovered = (storeState.hoveredArtwork?.id === item.artwork.id) || (storeState.proximityArtwork?.id === item.artwork.id);
        const shouldBeAwake = (distToCamera <= 5.8 || isHovered) && !currentCinemaArt && !isArchiveMode;

        // Suavização do estado de vigília: desperta em ~0.55s, retorna ao repouso fossilizado em ~1.2s
        if (shouldBeAwake) {
          espinhacoTotem.wakeFactor = Math.min(1.0, espinhacoTotem.wakeFactor + delta * 2.4);
        } else {
          espinhacoTotem.wakeFactor = Math.max(0.0, espinhacoTotem.wakeFactor - delta * 1.0);
        }

        espinhacoWakeFactor = espinhacoTotem.wakeFactor;
        const wf = espinhacoWakeFactor;

        // Rotação contínua 360° em turntable clássico de museu
        espinhacoTotem.spineHolder.rotation.y += delta * 0.40;
        espinhacoTotem.spineHolder.position.y = 0; // Fixa e solidamente ancorada sobre o pedestal

        if (wf > 0.001) {
          // Ondulação cinética acoplada ao áudio ao se aproximar
          const waveFreq = 2.2 + audioEnergy * 1.5;
          const spinePitch = Math.cos(elapsedTime * (waveFreq * 0.75)) * 0.05 * wf;
          espinhacoTotem.spineHolder.rotation.z = spinePitch;
          espinhacoTotem.spineHolder.rotation.x = Math.sin(elapsedTime * 1.1) * 0.03 * wf;

          // Luz interna intensifica suavemente com a presença
          espinhacoTotem.totemLight.intensity = 1.4 + (1.2 * wf) + (audioEnergy * 0.8 * wf);
          espinhacoTotem.totemLight.color.setHex(0xffffff);
        } else {
          espinhacoTotem.spineHolder.rotation.z = THREE.MathUtils.lerp(espinhacoTotem.spineHolder.rotation.z, 0, 0.05);
          espinhacoTotem.spineHolder.rotation.x = THREE.MathUtils.lerp(espinhacoTotem.spineHolder.rotation.x, 0, 0.05);
          espinhacoTotem.totemLight.intensity = 1.4;
          espinhacoTotem.totemLight.color.setHex(0xffffff);
        }

        // Modulação da escultura sólida prateada (criativo 04.png):
        // Em repouso brilha como prata lunar maciça escovada sob as luzes de galeria;
        // Ao interagir adquire luminescência orgânica sutil em tom de aço temperado
        if (espinhacoTotem.solidMesh) {
          const solidMat = espinhacoTotem.solidMesh.material as THREE.MeshPhysicalMaterial;
          solidMat.emissive.setHex(0x16202c); // Azul-aço temperado discreto e profundo
          solidMat.emissiveIntensity = wf * (0.12 + audioEnergy * 0.16);
        }

        // Acopla o drone acústico de proximidade do fóssil vivente ao wakeFactor
        soundEngine.setEspinhacoProximityHum(espinhacoWakeFactor);
      } else {
        soundEngine.setEspinhacoProximityHum(0);
      }

      // Otimização de Performance: só reproduz o vídeo de projeção se a câmera estiver no Santuário ou aproximando
      if (projVideo && !projVideo.paused && camera.position.z > -20.0) {
        projVideo.pause();
      } else if (projVideo && projVideo.paused && camera.position.z <= -20.0 && projVideoActive) {
        projVideo.play().catch(() => {});
      }

      // ─── ANIMAÇÃO DA AURA MAGNÉTICA ESPINHAÇO (Acoplada ao Wake-on-Interaction) ───
      espinhacoAuraItems.forEach((aura, aIdx) => {
        const artItem = espinhacoItems[aIdx];
        if (!artItem) return;

        // Aura só se torna visível quando o fóssil é despertado
        const targetOpacity = espinhacoWakeFactor * (0.22 + audioEnergy * 0.28);
        aura.mat.opacity = THREE.MathUtils.lerp(aura.mat.opacity, targetOpacity, 0.06);

        if (aura.mat.opacity > 0.005) {
          // Animate particle positions (orbital noise drift)
          const posArr = aura.positions;
          const attr = aura.points.geometry.attributes.position as THREE.BufferAttribute;
          const count = posArr.length / 3;
          for (let p = 0; p < count; p++) {
            const phase = aura.phases[p];
            const speed = aura.speeds[p];
            const orbitT = elapsedTime * speed * 0.35 + phase;
            // Noise-driven perturbation
            const pertX = Math.sin(orbitT * 1.3 + p * 0.07) * 0.008;
            const pertY = Math.cos(orbitT * 0.9 + p * 0.05) * 0.006;
            const pertZ = Math.sin(orbitT * 1.1 + p * 0.09) * 0.005;
            posArr[p * 3]     += pertX;
            posArr[p * 3 + 1] += pertY;
            posArr[p * 3 + 2] += pertZ;
            // Soft re-centering (keeps particles in ~spherical shell)
            const newR = Math.sqrt(
              posArr[p * 3] ** 2 + posArr[p * 3 + 1] ** 2 + posArr[p * 3 + 2] ** 2
            );
            const targetR = 1.2 + (aura.phases[p] / (Math.PI * 2)) * 1.8;
            const correction = (targetR - newR) * 0.01;
            if (newR > 0.01) {
              posArr[p * 3]     += (posArr[p * 3] / newR) * correction;
              posArr[p * 3 + 1] += (posArr[p * 3 + 1] / newR) * correction;
              posArr[p * 3 + 2] += (posArr[p * 3 + 2] / newR) * correction;
            }
            // Pulse with audio (burst outward on beat)
            if (audioEnergy > 0.5 && Math.random() < audioEnergy * 0.002) {
              posArr[p * 3]     *= 1.0 + audioEnergy * 0.04;
              posArr[p * 3 + 1] *= 1.0 + audioEnergy * 0.03;
            }
          }
          (attr as THREE.BufferAttribute).needsUpdate = true;
          // Size pulse with audio
          aura.mat.size = 0.028 + audioEnergy * 0.018;
        }
      });

      // Animação dos raios de luz volumétrica - oscilação lenta e orgânica
      if (!currentCinemaArt) {
        const shaftSwaySpeed = 0.18; // lento e hipnótico
        lightShaftMeshes.forEach(({ outer, inner, baseX, baseZ }, li) => {
          // Oscilação de rotação Z suave (imitando luz solar através de claraboia)
          const sway = Math.sin(elapsedTime * shaftSwaySpeed + li * 0.9) * 0.055;
          outer.rotation.z = -0.15 + sway;
          inner.rotation.z = -0.15 + sway * 0.7;
          // Translação X sutil para simular deslocamento da nuvem de luz
          outer.position.x = baseX + Math.sin(elapsedTime * 0.12 + li * 1.3) * 0.45;
          inner.position.x = baseX + Math.sin(elapsedTime * 0.12 + li * 1.3) * 0.28;
          // Pulsação de opacidade muito sutil e translúcida
          const baseOpOuter = isLight ? 0.012 : 0.018;
          const baseOpInner = isLight ? 0.024 : 0.035;
          const pulse = Math.sin(elapsedTime * 0.22 + li * 0.7) * 0.004;
          (outer.material as THREE.MeshBasicMaterial).opacity = Math.max(0.005, baseOpOuter + pulse);
          (inner.material as THREE.MeshBasicMaterial).opacity = Math.max(0.010, baseOpInner + pulse);
        });
      }

      // Coreografia espacial das vitrines 3D: Corredor ↔ Grade 4x2 do Acervo
      if (!currentCinemaArt) {
        artworkItems.forEach((item) => {
          if (elapsedTime <= 4.2) return; // respeita animação inicial de materialização

          if (archiveTransition > 0.001) {
            const targetX = THREE.MathUtils.lerp(item.hallwayPos.x, item.gridPos.x, archiveTransition);
            // Flutuação suave: amplitude 0.09, sem pitch mais rápido
            const floatAmp = 0.09;
            const naturalBreathingY = item.hallwayPos.y + Math.sin(elapsedTime * 0.65 + item.idx * 0.85) * floatAmp;
            const targetY = THREE.MathUtils.lerp(naturalBreathingY, item.gridPos.y, archiveTransition);
            let targetZ = THREE.MathUtils.lerp(item.hallwayPos.z, item.gridPos.z, archiveTransition);

            // Elevação tátil tridimensional ao passar o mouse sobre a vitrine na grade
            const isHoveredInGrid = hoveredArtInGridId === item.artwork.id && archiveTransition > 0.75;
            if (isHoveredInGrid) {
              targetZ += 0.35;
            }

            item.group.position.set(targetX, targetY, targetZ);

            const targetRotY = THREE.MathUtils.lerp(item.hallwayRotY, item.gridRotY, archiveTransition);
            item.group.rotation.y = targetRotY;

            const baseScale = THREE.MathUtils.lerp(1.0, item.gridScale, archiveTransition);
            const hoverScale = isHoveredInGrid ? baseScale * 1.03 : baseScale;
            item.group.scale.set(hoverScale, hoverScale, hoverScale);

            // Plaquinha acompanha X/Z do grupo em modo acervo mas mantém Y fixo
            const plaqueWorldY = -2.85;
            const blendX = targetX;
            const blendZ = targetZ;
            const plaqueRotY = THREE.MathUtils.lerp(item.hallwayRotY, item.gridRotY, archiveTransition);
            item.plaqueMesh.position.set(blendX, plaqueWorldY, blendZ);
            item.plaqueMesh.rotation.y = plaqueRotY;
            // Escalar a placa junto com a vitrine no acervo
            item.plaqueMesh.scale.set(hoverScale, hoverScale, hoverScale);

            // Em modo acervo, todas as obras têm luminosidade plena (100% visibilidade de catálogo)
            item.currentLuminance = 1.0;
            item.paperMat.color.setRGB(1.0, 1.0, 1.0);
            if (item.paperMat.emissive) {
              item.paperMat.emissiveIntensity = 0.18;
            }
          } else {
            // Exploração livre em primeira pessoa
            const isInteractive = item.artwork.medium === 'interactive' || (item.artwork as any).interactiveExperience === 'espinhaco';
            // Escultura interativa e pedestal assentam-se estaticamente no solo (zero flutuação da base)
            const floatAmp = isInteractive ? 0.0 : 0.09;
            const floatY = item.hallwayPos.y + (isInteractive ? 0 : Math.sin(elapsedTime * 0.65 + item.idx * 0.85) * floatAmp);
            item.group.position.x = item.hallwayPos.x;
            item.group.position.y = floatY;
            item.group.position.z = item.hallwayPos.z;
            item.group.rotation.y = item.hallwayRotY;
            item.group.scale.set(1.0, 1.0, 1.0);

            // Plaquinha estática no mundo, segue X/Z da hallway position mas Y fixo
            item.plaqueMesh.position.set(item.hallwayPos.x, -2.85, item.hallwayPos.z);
            item.plaqueMesh.rotation.y = item.hallwayRotY;
            item.plaqueMesh.scale.set(1.0, 1.0, 1.0);

            // Filtro Dinâmico de Proximidade (Dim to Awake):
            // As obras têm baixa luminosidade à distância e acendem suavemente conforme o visitante se aproxima,
            // atingindo 100% de brilho normal em frente a elas.
            if (!isInteractive) {
              const d3D = camera.position.distanceTo(item.group.position);
              // Distância distante (> 9.2m) = 0.25 (misteriosa, escura, baixa luminosidade)
              // Distância próxima (< 3.8m) = 1.0 (brilho e saturação plenos)
              const proximityNorm = THREE.MathUtils.clamp((9.2 - d3D) / (9.2 - 3.8), 0.0, 1.0);
              const targetLuminance = isArchiveMode ? 1.0 : (0.25 + 0.75 * proximityNorm);

              item.currentLuminance = THREE.MathUtils.lerp(
                item.currentLuminance ?? 0.25,
                targetLuminance,
                Math.min(1.0, delta * 4.5)
              );

              const lum = item.currentLuminance;
              item.paperMat.color.setRGB(lum, lum, lum);
              if (item.paperMat.emissive) {
                item.paperMat.emissiveIntensity = 0.02 + 0.16 * lum;
              }
            }
          }
        });
      }

      // 1. Culling Inteligente de Vídeo baseado no Frustum
      for (const item of artworkItems) {
        if (item.videoEl) {
          if (currentCinemaArt) {
            if (currentCinemaArt.id !== item.artwork.id && !item.videoEl.paused) {
              item.videoEl.pause();
            }
          } else if (isArchiveMode && item.gridScale > 0.1) {
            if (item.videoEl.paused) {
              item.videoEl.play().catch(() => {});
            }
          } else {
            const isNear = Math.abs(camera.position.z - item.group.position.z) < 32;
            const inFrustum = cameraFrustum.containsPoint(item.group.position);
            if (isNear && inFrustum) {
              if (item.videoEl.paused) {
                item.videoEl.play().catch(() => {});
              }
            } else if (!item.videoEl.paused) {
              item.videoEl.pause();
            }
          }
        }
      }

      // 2. Detecção Precisa de Proximidade Espacial + Vetor de Olhar (Gaze-Aware Scoring)
      let detectedArt: Artwork | null = null;
      let detectedDist = Infinity;

      const camZ = camera.position.z;
      const isSanctuaryZone = camZ <= -50.0;
      const isEntranceFoyer = camZ >= 13.8;

      if (!currentCinemaArt && !isArchiveMode) {
        if (isSanctuaryZone) {
          // No Santuário ao fundo (Z <= -50m), a escultura monumental Espinhaço domina a nave
          const espinhacoItem = artworkItems.find(
            (item) => item.artwork.medium === 'interactive' || (item.artwork as any).interactiveExperience === 'espinhaco'
          );
          if (espinhacoItem) {
            const dEsp = camera.position.distanceTo(espinhacoItem.group.position);
            if (dEsp <= 30.0) {
              detectedArt = espinhacoItem.artwork;
              detectedDist = dEsp;
            }
          }
        } else if (!isEntranceFoyer) {
          // No Corredor Arquitetural (Z de +13.8m até -50m):
          // Calcula a distância física 3D ponderada pelo vetor do olhar do visitante
          camera.getWorldDirection(camDirVec);
          let bestScore = Infinity;

          for (const item of artworkItems) {
            if (item.artwork.medium === 'interactive') continue;

            const d3D = camera.position.distanceTo(item.group.position);
            const deltaZ = Math.abs(camZ - item.hallwayPos.z);

            // Se o visitante está a mais de 7.2m no eixo Z ou a mais de 14m da vitrine, ignora
            if (deltaZ > 7.2 || d3D > 14.0) continue;

            toArtVec.subVectors(item.group.position, camera.position).normalize();
            const gazeDot = camDirVec.dot(toArtVec);

            let score = d3D;
            if (gazeDot > 0.15) {
              score *= (1.0 - 0.42 * gazeDot); // Bônus curatorial: olhar voltado para a obra
            } else if (gazeDot < -0.1) {
              score *= (1.0 + 0.35 * Math.abs(gazeDot)); // Penalidade: de costas para a obra
            }

            if (deltaZ < 4.8) {
              score *= 0.82; // Bônus de alinhamento frontal na baía
            }

            if (score < bestScore) {
              bestScore = score;
              detectedArt = item.artwork;
              detectedDist = d3D;
            }
          }
        }
      }

      // Aplica a obra detectada se estiver dentro do raio contemplativo da baía
      if (detectedArt && (detectedDist <= 12.8 || (isSanctuaryZone && detectedDist <= 30.0))) {
        setProximityArtwork(detectedArt);
        const artIdx = layout.artworksWithCoords.findIndex((a) => a.id === detectedArt!.id);
        if (artIdx !== -1 && storeState.currentArtworkIndex !== artIdx) {
          storeState.setCurrentArtworkIndex(artIdx);
        }
      } else {
        setProximityArtwork(null);
      }

      // Atualiza raycaster continuamente, garantindo que detectar obras funciona mesmo andando sem mexer o mouse
      updateRaycaster();

      // Atualização dos Prompts Táticos de Jogo (Minimalista & Contextual - sem sobreposições)
      const distToCD = Math.hypot(camera.position.x - 2.8, camera.position.z - 18);
      const currentHoveredTarget = storeState.hoveredTarget;

      const activeHoverArt = storeState.hoveredArtwork || detectedArt;
      if (currentCinemaArt || holdingCD || isArchiveMode) {
        setGameControlPrompt(null);
      } else if (currentHoveredTarget === 'cd' && distToCD < 3.8) {
        setGameControlPrompt('cd');
      } else if ((currentHoveredTarget === 'artwork' || currentHoveredTarget === 'plaque') && activeHoverArt) {
        setGameControlPrompt(`art:${activeHoverArt.title.toUpperCase()}`);
      } else {
        setGameControlPrompt(null);
      }

      renderer.autoClear = false;
      renderer.clear();
      renderer.render(scene, camera);
      // o rancho (public/rancho.js) espera a sala ter quadro de verdade na tela para se abrir
      if (quadrosPintados < 4 && ++quadrosPintados === 4) window.dispatchEvent(new Event('gigantera:sala-pronta'));

      if (currentCinemaArt && inspectionRig.visible) {
        renderer.clearDepth();
        renderer.render(inspectionScene, inspectionCam);
      }
      } catch (renderErr) {
        console.warn('[Gigantera 3D Render Non-fatal Error]:', renderErr);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('click', onClick);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('dblclick', onDblClick);
      window.removeEventListener('keydown', onGlobalKeyDown, { capture: true });
      window.removeEventListener('gigantera:request-lock', handleRequestLock);
      window.removeEventListener('gigantera:flip-cd', handleFlipCDEvent);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (dragHintTimerRef.current) clearTimeout(dragHintTimerRef.current);
      window.removeEventListener('resize', checkMobile);
      unsubQuality();
      unsubTheme();
      unsubLoupe();
      unsubGlide();
      unsubGyro();
      unsubCD();

      playerController.dispose();
      soundEngine.setEspinhacoProximityHum(0);
      cdViewmodel.rootGroup.removeFromParent();
      inspectionRig.removeFromParent();
      inspectionCam.removeFromParent();
      inspectionScene.clear();
      dustGeo.dispose();
      dustMat.dispose();
      hazeTexture.dispose();
      studioEnvTex.dispose();
      pmremGenerator.dispose();

      artworkItems.forEach((item) => {
        if (item.videoEl) {
          item.videoEl.pause();
          item.videoEl.removeAttribute('src');
          item.videoEl.load();
        }
      });

      if (projVideo) {
        projVideo.pause();
        projVideo.removeAttribute('src');
        projVideo.load();
        if (projVideo.parentNode) {
          projVideo.parentNode.removeChild(projVideo);
        }
      }
      projVideoTex.dispose();
      projPosterTex.dispose();
      projCenterGeo.dispose();
      projCenterMat.dispose();
      projWingGeo.dispose();
      projWingMat.dispose();

      floorLightTex.dispose();
      floorDarkTex.dispose();
      floorNormalTex.dispose();
      wallLightTex.dispose();
      wallDarkTex.dispose();
      wallNormalTex.dispose();
      renderer.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      wallGeo.dispose();
      wallMat.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      id="gallery-3d-viewport"
      className="gallery-3d-container"
      aria-label="Espaço 3D Brutalista Realista: caminhe livremente pela galeria entre vitrines de vidro, plaquinhas 3D e o álbum de CD"
    >
      {/* Retículo Central Tático Minimalista Brutalista */}
      {!isHoldingCD && !cinemaArtwork && viewMode !== 'archive' && (
        <div className={`tactile-center-reticle ${reticleState !== 'idle' ? 'is-targeting' : ''}`} aria-hidden="true">
          <span className="reticle-bracket">[</span>
          <span className="reticle-dot">
            {reticleState === 'artwork' ? '⌕' : reticleState === 'cd' ? '☊' : '·'}
          </span>
          <span className="reticle-bracket">]</span>
        </div>
      )}

      {/* Hint de Arrastar - aparece 3s ao entrar no cinema, depois some */}
      {cinemaArtwork && showDragHint && (
        <div className="cinema-drag-hint font-mono" aria-hidden="true">
          <span className="mouse-badge">
            <span className="mouse-icon mouse-look" />
          </span>
          <span>ARRASTE PARA GIRAR</span>
        </div>
      )}

      {/* Floating Tactical Game Action Prompt (Minimalista com Keycaps e Ícones) */}
      {gameControlPrompt && !cinemaArtwork && viewMode !== 'archive' && (
        <div className="game-action-prompt-overlay" aria-live="polite">
          <div className="game-action-prompt-badge font-mono">
            {gameControlPrompt === 'cd' ? (
              <>
                <kbd className="keycap">E</kbd>
                <span className="keycap-label">/</span>
                <span className="mouse-badge">
                  <span className="mouse-icon mouse-left-click" />
                </span>
                <span className="keycap-label">PEGAR ÁLBUM CD</span>
              </>
            ) : gameControlPrompt.startsWith('art:') ? (
              <>
                <kbd className="keycap">E</kbd>
                <span className="keycap-label">/</span>
                <span className="mouse-badge">
                  <span className="mouse-icon mouse-left-click" />
                </span>
                <span className="keycap-label">
                  {gameControlPrompt.includes('ESPINHAÇO') ? 'ENTRAR' : 'INSPECIONAR'} {gameControlPrompt.replace('art:', '')}
                </span>
              </>
            ) : (
              <span className="keycap-label">{gameControlPrompt}</span>
            )}
          </div>
        </div>
      )}

      {/* Dynamic Floating Touchscreen Virtual Joystick (Padrão AAA Mobile) */}
      {isMobile && joystickData?.active && (
        <div
          className="mobile-touch-joystick-base"
          style={{
            left: `${joystickData.originX}px`,
            top: `${joystickData.originY}px`,
          }}
          aria-hidden="true"
        >
          <div
            className="mobile-touch-joystick-knob"
            style={{
              transform: `translate(${joystickData.currentX - joystickData.originX}px, ${joystickData.currentY - joystickData.originY}px)`,
            }}
          />
        </div>
      )}

      {/* Guia Intuitivo Tátil Inicial para Mobile (Some suavemente assim que o usuário se move) */}
      {isMobile && tutorialDocked && !hasPlayerMoved && !cinemaArtwork && !isHoldingCD && viewMode !== 'archive' && (
        <div className="mobile-walk-gesture-hint gal-dica-toque" aria-hidden="true">
          <span>esquerda anda</span>
          <span className="walk-gesture-separator">·</span>
          <span>direita olha</span>
          <span className="walk-gesture-separator">·</span>
          <span>toque vai até lá</span>
        </div>
      )}

      {/* O aviso de clique para mirar foi removido conforme solicitação do usuário. */}
    </div>
  );
};
