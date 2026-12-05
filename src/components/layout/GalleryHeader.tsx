import React, { useEffect } from 'react';
import { useAppStore } from '../../core/store';
import { soundEngine } from '../../core/soundEngine';

export const GalleryHeader: React.FC = () => {
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setBioOpen = useAppStore((s) => s.setBioOpen);
  const warpToSector = useAppStore((s) => s.warpToSector);
  const viewMode = useAppStore((s) => s.viewMode);
  const setViewMode = useAppStore((s) => s.setViewMode);
  const openMediaKit = useAppStore((s) => s.openMediaKit);

  const graphicsQuality = useAppStore((s) => s.graphicsQuality);
  const setGraphicsQuality = useAppStore((s) => s.setGraphicsQuality);
  const currentFps = useAppStore((s) => s.currentFps);
  const performanceSuggestion = useAppStore((s) => s.performanceSuggestion);

  const currentAudioTrack = useAppStore((s) => s.currentAudioTrack);
  const isAudioPlaying = useAppStore((s) => s.isAudioPlaying);
  const setIsAudioPlaying = useAppStore((s) => s.setIsAudioPlaying);
  const takeCD = useAppStore((s) => s.takeCD);
  const isHoldingCD = useAppStore((s) => s.isHoldingCD);
  const cinemaArtwork = useAppStore((s) => s.cinemaArtwork);
  const isMobile = useAppStore((s) => s.isMobile);
  const isGlobalMuted = useAppStore((s) => s.isGlobalMuted);
  const toggleGlobalMute = useAppStore((s) => s.toggleGlobalMute);
  const hasInspectedCDBefore = useAppStore((s) => s.hasInspectedCDBefore);

  // Atalhos de teclado intuitivos para não obrigar o usuário a apertar ESC para clicar com o mouse
  useEffect(() => {
    const handleHeaderKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') {
        return;
      }
      if (e.code === 'KeyG' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        const nextQ = graphicsQuality === 'high' ? 'med' : graphicsQuality === 'med' ? 'light' : 'high';
        setGraphicsQuality(nextQ);
      } else if (e.code === 'KeyT' && !e.metaKey && !e.ctrlKey) {
        toggleTheme();
      } else if (e.code === 'KeyC' && !e.metaKey && !e.ctrlKey) {
        setBioOpen(true);
      } else if (e.code === 'KeyM' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        soundEngine.toggleGlobalMute();
        toggleGlobalMute();
      }
    };

    window.addEventListener('keydown', handleHeaderKey);
    return () => window.removeEventListener('keydown', handleHeaderKey);
  }, [graphicsQuality, setGraphicsQuality, toggleTheme, setBioOpen, viewMode, setViewMode]);

  const handleAudioToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isAudioPlaying) {
      soundEngine.pause();
      setIsAudioPlaying(false);
    } else {
      soundEngine.playTrackPreview(currentAudioTrack);
      setIsAudioPlaying(true);
    }
  };

  const handleOpenCD = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isHoldingCD) {
      takeCD();
    }
  };

  return (
    <header className={`minimal-feathered-header ${cinemaArtwork || isHoldingCD ? 'is-hidden-in-cinema' : ''}`} role="banner">
      {/* Esquerda: a marca leva ao começo da galeria; a praia e a porta de entrada do site */}
      <div className="header-brand-group">
        <button onClick={() => warpToSector('entrance-audio')} className="header-brand-name" title="Voltar ao começo da galeria">
          Gigantera
        </button>
        <a href="/" className="k-botao gal-topo-link gal-topo-praia" title="Voltar à praia, a entrada do site"><span aria-hidden="true">←</span> Praia</a>
      </div>

      {/* Centro: Cápsula Dinâmica "Now Playing" */}
      {(isAudioPlaying || hasInspectedCDBefore) && (
        <div
          className={`header-now-playing-capsule font-mono ${!isAudioPlaying ? 'is-paused' : ''} ${isGlobalMuted ? 'is-muted' : ''}`}
          onClick={handleOpenCD}
          title={isAudioPlaying ? "Faixa em reprodução · Toque para abrir o CD" : "Música pausada · Toque para abrir o CD"}
        >
          {/* Barrinhas animadas do equalizador ou estáticas quando pausado */}
          <div className="header-sound-equalizer" aria-hidden="true">
            <span className="eq-bar eq-bar-1" style={{ animationPlayState: isAudioPlaying && !isGlobalMuted ? 'running' : 'paused' }} />
            <span className="eq-bar eq-bar-2" style={{ animationPlayState: isAudioPlaying && !isGlobalMuted ? 'running' : 'paused' }} />
            <span className="eq-bar eq-bar-3" style={{ animationPlayState: isAudioPlaying && !isGlobalMuted ? 'running' : 'paused' }} />
            <span className="eq-bar eq-bar-4" style={{ animationPlayState: isAudioPlaying && !isGlobalMuted ? 'running' : 'paused' }} />
          </div>

          <div className="header-track-info" style={{ opacity: isAudioPlaying && !isGlobalMuted ? 1 : 0.6 }}>
            {!isMobile && <span className="header-track-label">{isAudioPlaying && !isGlobalMuted ? 'TOCANDO:' : 'PAUSADO:'}</span>}
            <span className="header-track-title">
              {currentAudioTrack.title.toUpperCase()}
            </span>
            {!isMobile && <span className="header-track-bpm">[{currentAudioTrack.bpm} BPM]</span>}
          </div>

          <button
            onClick={handleAudioToggle}
            className="header-pause-btn"
            title="Pausar / Retomar áudio"
            aria-label="Pausar áudio"
          >
            {isAudioPlaying ? '❚❚' : '▶'}
          </button>
        </div>
      )}

      {/* Direita: a outra forma de ver, o tema e o artista. Qualidade grafica mora na Ajuda (G continua valendo) */}
      <div className="header-actions-group gal-topo-acoes">
        <a href="/bateira/" className="k-botao gal-topo-link gal-topo-bateira" title="As mesmas obras, do mar: uma noite de pesca guiada, 10 min">
          Bateira <span aria-hidden="true">↗</span>
        </a>
        {viewMode === 'media' && (
          <button onClick={() => setViewMode('spatial')} className="k-botao gal-topo-link" title="Sair da imprensa e voltar para a galeria">
            Voltar à galeria
          </button>
        )}
        <button onClick={toggleTheme} className="k-botao gal-topo-link gal-topo-tema" aria-label={theme === 'dark' ? 'Galeria clara' : 'Galeria escura'} title={theme === 'dark' ? 'Galeria clara (T)' : 'Galeria escura (T)'}>
          <span aria-hidden="true">{theme === 'dark' ? '☼' : '☾'}</span>
        </button>
        <button onClick={() => setBioOpen(true)} className="k-botao gal-topo-link" title="Biografia e contato">
          Sobre {!isMobile && <kbd className="k-tecla">C</kbd>}
        </button>
      </div>
    </header>
  );
};
