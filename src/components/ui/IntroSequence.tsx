import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../../core/store';

/**
 * ENTRADA DA GALERIA: diz o modo antes do nome, como a praia. Andar livre, no seu tempo.
 * So o essencial (andar, abrir a obra): o resto mora na Ajuda (? ou H) e na barra de baixo, e aparece quando faz falta.
 * Uma acao principal (entrar), uma alternativa (lista) e a ponte para quem prefere ser levado (Bateira).
 * Nao sequestra o Tab: o teclado anda pelos botoes normalmente. Enter entra, L abre a lista.
 * Fica ate a pessoa agir (antes sumia sozinho em 4 s, quando as obras terminavam de aparecer).
 * Quem chega por ?obra= ou ?view= nao ve o cartao.
 */
export const IntroSequence: React.FC = () => {
  const tutorialDocked = useAppStore((s) => s.tutorialDocked);
  const viewMode = useAppStore((s) => s.viewMode);
  const setIntroPhase = useAppStore((s) => s.setIntroPhase);
  const setTutorialDocked = useAppStore((s) => s.setTutorialDocked);
  const setViewMode = useAppStore((s) => s.setViewMode);
  const hasPlayerMoved = useAppStore((s) => s.hasPlayerMoved);
  const isHoldingCD = useAppStore((s) => s.isHoldingCD);
  const isMobile = useAppStore((s) => s.isMobile);

  const [saindo, setSaindo] = useState(false);
  const [feito, setFeito] = useState(false);
  const entrar = useRef<HTMLButtonElement>(null);

  const dispensar = (ms = 450) => {
    setSaindo(true);
    setTimeout(() => { setFeito(true); setTutorialDocked(true); setIntroPhase('ready'); }, ms);
  };
  const paraDentro = () => { window.dispatchEvent(new CustomEvent('gigantera:request-lock')); dispensar(350); };
  // no celular a lista e a gaveta de baixo (a grade 3D fica cortada em tela estreita)
  const paraLista = () => { if (isMobile) { dispensar(300); setTimeout(() => window.dispatchEvent(new CustomEvent('gigantera:lista')), 320); } else { setViewMode('archive'); dispensar(450); } };

  useEffect(() => { entrar.current?.focus({ preventScroll: true }); }, []);

  useEffect(() => {
    if (feito || tutorialDocked) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'KeyL') { e.preventDefault(); e.stopPropagation(); paraLista(); }
    };
    window.addEventListener('keydown', tecla, { capture: true });
    return () => window.removeEventListener('keydown', tecla, { capture: true });
  }, [feito, tutorialDocked]);

  // quem ja comecou a andar (WASD) ou pegou o CD nao precisa do cartao
  useEffect(() => { if ((hasPlayerMoved || isHoldingCD) && !feito) dispensar(450); }, [hasPlayerMoved, isHoldingCD, feito]);

  if (feito || tutorialDocked || viewMode !== 'spatial') return null;

  const K = ({ k }: { k: string }) => <kbd className="k-tecla">{k}</kbd>;
  const gestos: [React.ReactNode, string][] = isMobile
    ? [
        ['Arraste o dedo', 'à esquerda anda, à direita olha'],
        ['Toque numa obra', 'para abrir, com som']
      ]
    : [
        [<><K k="W" /><K k="A" /><K k="S" /><K k="D" /> e o mouse</>, 'andar e olhar em volta'],
        [<><K k="E" /> ou clique</>, 'abrir a obra, com som']
      ];

  return (
    <div className={`gal-entrada ${saindo ? 'sai' : ''}`} onClick={() => paraDentro()} role="dialog" aria-modal="true" aria-labelledby="gal-entrada-nome">
      <div className="gal-entrada-cartao" onClick={(e) => e.stopPropagation()}>
        <p className="gal-modo">Andar livre, na areia</p>
        <h1 id="gal-entrada-nome" className="gal-nome">Galeria</h1>
        <p className="gal-como">As obras de pé, num espaço aberto. Você escolhe o caminho e o tempo.</p>
        <ul className="k-ajuda gal-gestos">
          {gestos.map(([g, t], i) => <li key={i}><span className="g">{g}</span><span>{t}</span></li>)}
        </ul>
        <div className="gal-acoes">
          <button ref={entrar} type="button" className="k-pilula cheia" onClick={(e) => { e.stopPropagation(); paraDentro(); }}>
            <span>Entrar na galeria</span>{!isMobile && <kbd className="k-tecla">Enter</kbd>}
          </button>
          <button type="button" className="k-pilula" onClick={(e) => { e.stopPropagation(); paraLista(); }}>
            <span>Ver em lista</span>{!isMobile && <kbd className="k-tecla">L</kbd>}
          </button>
        </div>
        <p className="gal-ponte">
          Prefere ser levado? <a href="/bateira/" onClick={(e) => e.stopPropagation()}>Bateira, noite guiada de 10 min</a>
        </p>
      </div>
    </div>
  );
};
