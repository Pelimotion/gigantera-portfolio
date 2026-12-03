import { useEffect } from 'react';
import { useAppStore } from './store';
import { ARTWORKS_CATALOG } from '../data/artworks';
import { getGalleryOrderedArtworks } from './modularGallery';

/** Liga a obra aberta ao endereço: quem vem da praia ou do mar chega nela, e o link pode ser compartilhado. */
export function useObraNoEndereco(): void {
  const cinemaArtwork = useAppStore((s) => s.cinemaArtwork);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('obra');
    const ordem = getGalleryOrderedArtworks(ARTWORKS_CATALOG);
    const indice = id ? ordem.findIndex((a) => a.id === id) : -1;
    if (indice < 0) return;

    const s = useAppStore.getState();
    s.setTutorialDocked(true);
    s.setIntroPhase('ready');
    s.setViewMode('spatial');
    s.navigateToArtworkIndex(indice);

    // abre só depois que a pessoa chegou diante da obra; se ela se mexer antes, a caminhada é dela
    let desistiu = false;
    const desistir = () => { desistiu = true; };
    window.addEventListener('keydown', desistir, { once: true });
    window.addEventListener('pointerdown', desistir, { once: true });
    const inicio = performance.now();
    const espera = window.setInterval(() => {
      const agora = useAppStore.getState();
      if (desistiu || agora.cinemaArtwork || agora.isHoldingCD) { window.clearInterval(espera); return; }
      const passou = performance.now() - inicio;
      if (passou > 900 && (!agora.targetGlideSpot || passou > 7000)) {
        window.clearInterval(espera);
        agora.openCinema(ordem[indice]);
      }
    }, 120);

    return () => {
      window.clearInterval(espera);
      window.removeEventListener('keydown', desistir);
      window.removeEventListener('pointerdown', desistir);
    };
  }, []);

  useEffect(() => {
    if (!cinemaArtwork) return;
    const u = new URL(window.location.href);
    u.searchParams.set('obra', cinemaArtwork.id);
    window.history.replaceState(null, '', u);
    return () => {
      const v = new URL(window.location.href);
      v.searchParams.delete('obra');
      window.history.replaceState(null, '', v);
    };
  }, [cinemaArtwork]);
}
