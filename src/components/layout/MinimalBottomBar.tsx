import React from 'react';
import { useAppStore } from '../../core/store';
import { SECTORS_CATALOG } from '../../data/artworks';
import { MobileBottomDock } from './MobileBottomDock';

export const MinimalBottomBar: React.FC = () => {
  const viewMode = useAppStore((s) => s.viewMode);
  const setViewMode = useAppStore((s) => s.setViewMode);
  const activeSectorId = useAppStore((s) => s.activeSectorId);
  const warpToSector = useAppStore((s) => s.warpToSector);
  const hasPlayerMoved = useAppStore((s) => s.hasPlayerMoved);
  const toggleGuideModal = useAppStore((s) => s.toggleGuideModal);
  const introPhase = useAppStore((s) => s.introPhase);
  const tutorialDocked = useAppStore((s) => s.tutorialDocked);
  const isHoldingCD = useAppStore((s) => s.isHoldingCD);

  const isIntroActive = introPhase !== 'ready' && !tutorialDocked;

  // teclas 1 a 5 sao tratadas na cena (GalleryScene3D); aqui so os botoes

  if (isHoldingCD) return null;

  return (
    <>
      {/* Dock Especializado para Smartphone / Mobile na Zona do Polegar */}
      <div className={`mobile-dock-container-wrapper ${isIntroActive ? 'is-intro-hidden' : ''}`}>
        <MobileBottomDock />
      </div>

      {/* Dock Minimalista Desktop com Proteção Feather Escura e Alta Sofisticação */}
      <footer
        className={`minimal-feathered-dock desktop-dock-wrapper ${isIntroActive ? 'is-intro-hidden' : ''}`}
        role="toolbar"
        aria-label="Controles da Galeria"
      >
        <div className="bottom-bar-scrim">
          {/* Esquerda: Navegador de Setores Arquiteturais (1 · SOM · 2 · TETRÁPODE · 3 · TERRITÓRIO · 4 · ESPINHAÇO · 5 · SANTUÁRIO) */}
          <div className="bottom-sectors-navigator font-mono">
            <span className="sector-nav-tag">Salas</span>
            <div className="sector-pills-cluster" role="tablist" aria-label="Navegação por setores (Teclas 1, 2, 3, 4, 5)">
              {SECTORS_CATALOG.map((sec) => {
                const isActive = activeSectorId === sec.id;
                const info =
                  sec.id === 'entrance-audio'
                    ? { num: '1', name: 'Som' }
                    : sec.id === 'tetrapode'
                    ? { num: '2', name: 'Tetrápode' }
                    : sec.id === 'costa-critica'
                    ? { num: '3', name: 'Território' }
                    : sec.id === 'espinhaco-vitrines'
                    ? { num: '4', name: 'Espinhaço' }
                    : sec.id === 'interactive-sanctuary' || sec.id === 'interactive'
                    ? { num: '5', name: 'Santuário' }
                    : { num: sec.sectorCode, name: sec.title.split('//')[0].trim() };

                return (
                  <button
                    key={sec.id}
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => warpToSector(sec.id)}
                    className={`sector-nav-pill ${isActive ? 'is-active' : ''}`}
                    title={`Navegar para ${sec.title} (Atalho: Tecla ${info.num})`}
                  >
                    <span className="sector-pill-dot" />
                    <span className="sector-pill-title">{info.name}</span>
                    <kbd className="k-tecla">{info.num}</kbd>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Centro: Dica de Navegação Inicial - Desvanece suavemente assim que o jogador dá o 1º passo */}
          <div
            className={`bottom-dynamic-controls font-mono ${hasPlayerMoved ? 'is-faded-away' : 'is-visible'}`}
            aria-hidden={hasPlayerMoved}
          >
            <div className="controls-hint-capsule">
              {/* Cluster WASD em grid físico 2×3 */}
              <span className="keycap-cluster">
                <span className="wasd-key-grid">
                  {/* Linha 1: espaço, W, espaço */}
                  <span className="wasd-spacer" />
                  <kbd className="keycap keycap-xs">W</kbd>
                  <span className="wasd-spacer" />
                  {/* Linha 2: A, S, D */}
                  <kbd className="keycap keycap-xs">A</kbd>
                  <kbd className="keycap keycap-xs">S</kbd>
                  <kbd className="keycap keycap-xs">D</kbd>
                </span>
                {/* Setas direcionais como alternativa */}
                <span className="arrow-key-cluster">
                  <span className="arrow-key-row">
                    <span className="arrow-spacer" />
                    <kbd className="keycap keycap-xs">↑</kbd>
                    <span className="arrow-spacer" />
                  </span>
                  <span className="arrow-key-row">
                    <kbd className="keycap keycap-xs">←</kbd>
                    <kbd className="keycap keycap-xs">↓</kbd>
                    <kbd className="keycap keycap-xs">→</kbd>
                  </span>
                </span>
                <span className="keycap-label">andar</span>
              </span>
              <span className="hint-sep">·</span>
              <span className="mouse-badge">
                <span className="mouse-icon mouse-look" />
                <span className="keycap-label">olhar</span>
              </span>
              <span className="hint-sep">·</span>
              <span className="keycap-combo">
                <kbd className="keycap keycap-xs">E</kbd>
                <span className="keycap-label">ver a obra</span>
              </span>
            </div>
          </div>

          {/* Direita: Acessos Rápidos - Guia de Comandos On-Demand e Alternador 3D / Grade */}
          <div className="bottom-right-tools font-mono">
            {/* Guia de Atalhos Completo (H) */}
            <button
              onClick={() => toggleGuideModal()}
              className="tool-guide-modal-btn"
              title="Todos os atalhos e a qualidade da imagem (? ou H)"
            >
              <span>Ajuda</span>
              <kbd className="k-tecla">?</kbd>
            </button>


            {/* Alternador de Modo de Visualização (TAB) */}
            <button
              onClick={() => setViewMode(viewMode === 'spatial' ? 'archive' : 'spatial')}
              className={`tool-view-switch-btn ${viewMode === 'archive' ? 'is-active' : ''}`}
              title="Alternar entre a galeria e as obras em lista (L)"
            >
              <span>{viewMode === 'archive' ? 'Voltar à galeria' : 'Lista'}</span>
              <kbd className="k-tecla">L</kbd>
            </button>
          </div>
        </div>
      </footer>
    </>
  );
};
