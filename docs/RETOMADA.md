# Retomada (estado em 2026-12-03)

Leia primeiro. Depois [PRAIA.md](PRAIA.md), [BATEIRA.md](BATEIRA.md), [ACERVO.md](ACERVO.md), [PAGINAS.md](PAGINAS.md).

## Onde estamos

**No ar em https://gigantera.xyz desde 2026-12-03.** Push em `main` publica sozinho.

| Rota | O quê |
| :- | :- |
| `/`, `/en/` | a praia: escolher entre areia e mar |
| `/galeria/` | galeria 3D, com passagens para a praia e para o mar e `?obra=id` |
| `/bateira/` | a noite de pesca, `?lang=en` para legenda em inglês |
| `/obras/`, `/sobre/`, `/en/works/`, `/en/about/`, `/dossie/*.pdf` | fichas, biografia, PDF |
| `/admin` | painel, lendo o acervo único |
| `/ardentia`, `/corso` | redirecionam |

## Voltar atrás

Tag `producao/antes-da-praia-2026-12-03` (commit 6c25d9f). Imediato, sem git: `vercel promote` ou "Instant Rollback" para `dpl_PDn9kQkeKtKQtjijqoMWHyY6tj5C`.

## Verificado (2026-12-03)

Chromium no Mac sobre o build, e navegador com janela sobre a produção. Scripts em `scripts/testes/README.md`.

- Praia, galeria, Bateira (lances, final por tecla, noite inteira em inglês, duas horas em retrato), troca de acervo, painel, falhas, Firefox e WebKit: sem erros do site.
- Páginas: 30 rotas em 360 e 1440 px, links, contraste de 4,5, textos alternativos, sem estouro.
- Produção: rotas, 404 real, redirecionamentos, vídeo tocando, 60 fps na praia e na Bateira.

## NÃO verificado

- Celular físico. Som de ouvido. Leitor de tela real.
- A galeria segue pesada (a escultura roda a 32 a 35 fps no Mac, era 11).

## Com o Felipe

1. Ler os textos: `src/data/textos.json` (en é tradução do Claude), `src/bateira/roteiro.ts` (inclusive a frase do Casco), "por fora" e "por terra".
2. Tetrápode I não tem som nem no master (-91 dB): confirmar se é assim.
3. Vídeos inteiros podem ser baixados: decidir se a edição permite.
4. Faltam: retrato, edição e preço, especificação de exibição, pasta de masters para imprensa.
5. Currículo inclui a Semana de Arte do Rio 2026 (projeção mapeada, Toca). Conferir.
6. A interface da galeria só existe em português.
7. Editais e festivais podem exigir declaração de uso de IA.

## Fora dos commits (alterações locais do Felipe)

`public/dj/index.html`, `scripts/process_media.py`, `graphify-out/cache/stat-index.json`, `AGENTS.md`.

## Backups

- `/Volumes/PLM_SSD_01/Dev/arquivo/backups/gigantera-portfolio_corso-ardentia_2026-12-03/`: CORSO e ARDENTIA completos, mais `retirados/`.
- tag git `backup/galeria-livre-2026-12-02` e `gigantera-portfolio_galeria-livre_2026-12-02/`.
