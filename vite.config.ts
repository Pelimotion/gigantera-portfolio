import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import glsl from 'vite-plugin-glsl';
import path from 'path';
import fs from 'fs';
import { paginas } from './scripts/paginas.mjs';

/** publica src/data/acervo.json em /acervo.json: o painel /admin le daqui o que esta no ar */
const ARQ = path.resolve(import.meta.dirname, 'src/data/acervo.json');
const acervoPublico = () => ({
  name: 'acervo-publico',
  configureServer(s: import('vite').ViteDevServer) {
    s.middlewares.use('/acervo.json', (_q, r) => { r.setHeader('content-type', 'application/json'); r.end(fs.readFileSync(ARQ)); });
  },
  generateBundle(this: { emitFile(f: { type: 'asset'; fileName: string; source: string }): void }) {
    this.emitFile({ type: 'asset', fileName: 'acervo.json', source: fs.readFileSync(ARQ, 'utf8') });
  }
});

/** fichas das obras, sobre, mapa do site e 404: HTML puro gerado do acervo e dos textos */
const RAIZ = import.meta.dirname;
const paginasDoAcervo = () => {
  const gerar = (): { arquivo: string; html: string }[] => {
    const d = path.resolve(RAIZ, 'public/compartilhar/obras'), cartoes = new Set(fs.existsSync(d) ? fs.readdirSync(d).map((f) => f.replace(/\.jpg$/, '')) : []);
    return paginas(JSON.parse(fs.readFileSync(ARQ, 'utf8')), JSON.parse(fs.readFileSync(path.resolve(RAIZ, 'src/data/textos.json'), 'utf8')), cartoes);
  };
  return {
    name: 'paginas-do-acervo',
    configureServer(s: import('vite').ViteDevServer) {
      s.middlewares.use((q, r, segue) => {
        const u = (q.url || '').split('?')[0].replace(/^\//, ''), p = gerar().find((x) => x.arquivo === u || x.arquivo === `${u.replace(/\/$/, '')}/index.html`);
        if (!p) return segue(); r.setHeader('content-type', u.endsWith('.xml') ? 'application/xml' : u.endsWith('.txt') ? 'text/plain' : 'text/html; charset=utf-8'); r.end(p.html);
      });
    },
    generateBundle(this: { emitFile(f: { type: 'asset'; fileName: string; source: string }): void }) { for (const p of gerar()) this.emitFile({ type: 'asset', fileName: p.arquivo, source: p.html }); }
  };
};

export default defineConfig({
  plugins: [
    react(),
    acervoPublico(),
    paginasDoAcervo(),
    glsl({
      include: [
        '**/*.glsl', '**/*.wgsl',
        '**/*.vert', '**/*.frag',
        '**/*.vs', '**/*.fs'
      ],
      defaultExtension: 'glsl',
      compress: false,
      watch: true
    })
  ],
  base: '/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: {
        main: path.resolve(import.meta.dirname, 'index.html'),
        // main = a praia: escolhe entre ver da areia (galeria) e ver do mar (bateira)
        en: path.resolve(import.meta.dirname, 'en/index.html'),
        galeria: path.resolve(import.meta.dirname, 'galeria/index.html'),
        bateira: path.resolve(import.meta.dirname, 'bateira/index.html'),
        ar: path.resolve(import.meta.dirname, 'ar/index.html')
      }
    }
  },
  server: {
    port: 5173,
    open: false
  }
});
