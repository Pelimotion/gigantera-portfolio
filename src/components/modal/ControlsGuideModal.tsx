import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../../core/store';
import { PlayerController } from '../../core/playerController';

/**
 * AJUDA DA GALERIA (? ou H): o mesmo painel da Bateira. Gestos do lugar onde a pessoa esta (sala ou obra aberta),
 * a qualidade da imagem (antes no topo) e a ponte para a outra forma de ver.
 */
const K: React.FC<{ k: string }> = ({ k }) => <kbd className="k-tecla">{k}</kbd>;
type Linha = [React.ReactNode, string];

export const ControlsGuideModal: React.FC = () => {
  const showGuideModal = useAppStore((s) => s.showGuideModal);
  const setShowGuideModal = useAppStore((s) => s.setShowGuideModal);
  const setViewMode = useAppStore((s) => s.setViewMode);
  const isMobile = useAppStore((s) => s.isMobile);
  const cinemaArtwork = useAppStore((s) => s.cinemaArtwork);
  const graphicsQuality = useAppStore((s) => s.graphicsQuality);
  const setGraphicsQuality = useAppStore((s) => s.setGraphicsQuality);
  const fechar = useRef<HTMLButtonElement>(null);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const giro = useAppStore((s) => s.isGyroscopeActive);
  const setGiro = useAppStore((s) => s.setGyroscopeActive);
  const [avisoGiro, setAvisoGiro] = useState('');
  const ligarGiro = async (ligar: boolean) => {
    if (!ligar) { setGiro(false); setAvisoGiro(''); return; }
    const ok = await PlayerController.requestOrientationPermission();
    if (ok) { setGiro(true); setAvisoGiro('Incline o celular para olhar em volta.'); } else setAvisoGiro('O navegador não deu acesso ao movimento. Arraste para olhar.');
  };

  const handleClose = () => {
    try { (document.activeElement as HTMLElement)?.blur?.(); document.body.style.cursor = 'default'; } catch { /* nada */ }
    setShowGuideModal(false);
    // so reativa a mira se nao estiver numa obra aberta
    if (!cinemaArtwork) window.dispatchEvent(new CustomEvent('gigantera:request-lock'));
  };
  const handleOpenArchive = () => { handleClose(); if (isMobile) window.dispatchEvent(new CustomEvent('gigantera:lista')); else setViewMode('archive'); };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showGuideModal && (e.key === 'Escape' || e.key === 'h' || e.key === 'H' || e.key === '?')) { e.preventDefault(); handleClose(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showGuideModal, cinemaArtwork]);

  useEffect(() => { if (showGuideModal) fechar.current?.focus({ preventScroll: true }); }, [showGuideModal]);

  if (!showGuideModal) return null;

  const sala: Linha[] = isMobile
    ? [['Arraste à esquerda', 'andar'], ['Arraste à direita', 'olhar em volta'], ['Toque no chão', 'ir até lá'], ['Toque na obra', 'abrir a obra']]
    : [
        [<><K k="W" /><K k="A" /><K k="S" /><K k="D" /> ou setas</>, 'andar; Shift corre'],
        ['Mouse', 'olhar em volta; clique prende a mira, Esc solta'],
        [<><K k="E" /> ou clique</>, 'ver a obra de perto'],
        [<><K k="1" /> a <K k="5" /></>, 'saltar de sala'],
        [<K k="L" />, 'obras em lista'],
        [<><K k="M" /> <K k="T" /> <K k="C" /></>, 'som, tema claro ou escuro, sobre o artista']
      ];
  const obra: Linha[] = isMobile
    ? [['Arraste', 'girar'], ['Pinça', 'aproximar até 300%'], ['Dois toques', 'lupa'], ['Deslize', 'próxima obra']]
    : [['Arraste', 'girar a obra'], ['Rolagem', 'aproximar'], [<K k="R" />, 'lupa'], [<K k="I" />, 'mostrar ou esconder a ficha'], [<><K k="←" /> <K k="→" /></>, 'obra anterior, próxima'], [<><K k="Esc" /> ou <K k="E" /></>, 'voltar à sala']];
  const lista = (l: Linha[]) => <ul className="k-ajuda">{l.map(([g, t], i) => <li key={i}><span className="g">{g}</span><span>{t}</span></li>)}</ul>;
  const Q: [typeof graphicsQuality, string][] = [['light', 'leve'], ['med', 'média'], ['high', 'alta']];

  return (
    <div className={`guide-backdrop ${cinemaArtwork ? 'is-contextual' : ''}`} onClick={handleClose} role="dialog" aria-modal="true" aria-labelledby="gal-ajuda-t">
      <div className={`gal-ajuda ${cinemaArtwork ? 'is-contextual' : ''}`} onClick={(e) => e.stopPropagation()}>
        <header className="gal-ajuda-topo">
          <h2 id="gal-ajuda-t">Ajuda</h2>
          <button ref={fechar} onClick={handleClose} className="k-botao" aria-label="Fechar ajuda">fechar {!isMobile && <K k="Esc" />}</button>
        </header>
        {!cinemaArtwork && <section><h3>Na sala</h3>{lista(sala)}</section>}
        <section><h3>Com a obra aberta</h3>{lista(obra)}</section>
        {!cinemaArtwork && (
          <section className="gal-ajuda-qual">
            <h3>Ajustes</h3>
            <div className="gal-ajuste">
              <span className="gal-ajuste-nome">Imagem {!isMobile && <K k="G" />}</span>
              <div role="group" aria-label="Qualidade da imagem" className="gal-ajuda-seg">
                {Q.map(([v, n]) => (
                  <button key={v} type="button" className={`k-pilula ${graphicsQuality === v ? 'cheia' : ''}`} aria-pressed={graphicsQuality === v} onClick={() => setGraphicsQuality(v)}>{n}</button>
                ))}
              </div>
            </div>
            <div className="gal-ajuste">
              <span className="gal-ajuste-nome">Sala {!isMobile && <K k="T" />}</span>
              <div role="group" aria-label="Tema da galeria" className="gal-ajuda-seg">
                {([['light', 'clara'], ['dark', 'escura']] as const).map(([v, n]) => (
                  <button key={v} type="button" className={`k-pilula ${theme === v ? 'cheia' : ''}`} aria-pressed={theme === v} onClick={() => setTheme(v)}>{n}</button>
                ))}
              </div>
            </div>
            {isMobile && (
              <div className="gal-ajuste">
                <span className="gal-ajuste-nome">Olhar movendo o celular</span>
                <div role="group" aria-label="Olhar movendo o celular" className="gal-ajuda-seg">
                  <button type="button" className={`k-pilula ${!giro ? 'cheia' : ''}`} aria-pressed={!giro} onClick={() => ligarGiro(false)}>não</button>
                  <button type="button" className={`k-pilula ${giro ? 'cheia' : ''}`} aria-pressed={giro} onClick={() => ligarGiro(true)}>sim</button>
                </div>
              </div>
            )}
            <p className="gal-ajuda-nota" role="status">{avisoGiro || 'Se a imagem engasgar, escolha leve.'}</p>
          </section>
        )}
        {!cinemaArtwork && (
          <footer className="gal-ajuda-pe">
            <button type="button" className="k-pilula" onClick={handleOpenArchive}>Obras em lista {!isMobile && <K k="L" />}</button>
            <a className="k-botao" href="/bateira/">Prefere ser levado? Bateira, noite guiada ↗</a>
          </footer>
        )}
      </div>
    </div>
  );
};
