# Retomada (estado em 2026-12-03)

Leia primeiro. Depois [PRAIA.md](PRAIA.md), [BATEIRA.md](BATEIRA.md), [ACERVO.md](ACERVO.md).

## Onde estamos

Felipe escolheu a ARDENTIA, que virou **BATEIRA**. O CORSO foi retirado. Tudo **local, sem commit e sem deploy**.

| Rota | O quê |
| :- | :- |
| `/` | a praia: escolher entre areia e mar |
| `/galeria/` | galeria 3D de sempre, com passagens para a praia e para o mar e `?obra=id` |
| `/bateira/` | a noite de pesca |
| `/admin` | painel, agora lendo o acervo único |
| `/ardentia`, `/corso` | redirecionam (vercel.json) |

## Verificado (2026-12-03)

Chromium no Mac, sobre build de produção salvo indicação. Detalhe dos scripts em `scripts/testes/README.md`.

- `tsc` e `npm run build` limpos.
- Praia: escolha por mouse, toque emulado, teclado, obra; oito tamanhos de tela sem sobreposição nem corte; sem script, sem WebGL, GPU perdida, mídia bloqueada, movimento reduzido, voltar do histórico. Firefox e WebKit sem erros.
- Bateira: as dez horas com lance, em paisagem; duas em retrato; final por arrasto e por tecla. Firefox e WebKit abrem sem erros de página.
- Galeria: chegada, `?obra=id`, links, celular emulado sem estouro.
- Troca de obras nas três portas: 16:9, quadrada, poucas, muitas, mídia inexistente, JSON quebrado. Painel e comando de terminal.

## NÃO verificado

- Celular físico. Som de ouvido. Leitor de tela real.
- Preview na Vercel (rewrites e redirects novos).
- Firefox a 32 fps na praia em modo headless; medir em Firefox normal.
- A galeria é pesada em WebKit headless (9 fps local, 3 fps no site que está no ar hoje): já era assim.

## Com o Felipe

1. Aprovar os textos (`index.html`, `src/bateira/roteiro.ts`), todos escritos pelo Claude, e os termos "manta", "por fora", "por terra".
2. Teste em celular e de som.
3. Commit e deploy só com pedido.

## Commits, quando chegar a hora

Não são desta entrega: `public/dj/index.html`, `scripts/process_media.py`, `graphify-out/cache/stat-index.json`, `AGENTS.md`.

1. `feat(acervo)`: `src/data/`, `src/types/art.ts`, `scripts/acervo*`, `public/admin/`, `package.json`, `vite.config.ts`, `docs/ACERVO.md`.
2. `feat(bateira)`: `src/bateira/`, `src/nucleo/`, `bateira/`, `public/bateira/`, `docs/BATEIRA.md`, `scripts/testes/`.
3. `feat(praia)`: `index.html`, `src/praia/`, `galeria/`, `src/App.tsx`, `src/core/obraNoEndereco.ts`, `src/components/`, `src/index.css`, `public/compartilhar/`, `vercel.json`, `docs/`, `README.md`, `HANDOVER_NEXT_SESSION.md`.

## Backups

- `/Volumes/PLM_SSD_01/Dev/arquivo/backups/gigantera-portfolio_corso-ardentia_2026-12-03/`: CORSO e ARDENTIA completos, mais `retirados/`.
- tag git `backup/galeria-livre-2026-12-02` e `gigantera-portfolio_galeria-livre_2026-12-02/`.
