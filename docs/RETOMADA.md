# Retomada (estado em 2026-12-17)

Leia primeiro. O histórico completo das rodadas 2 a 10 (o que entrou quando, o que foi verificado em cada publicação) está em [historico/RETOMADA_2026-12-03_a_12-16.md](historico/RETOMADA_2026-12-03_a_12-16.md); o detalhe de cada rodada, em [ROADMAP_UX.md](ROADMAP_UX.md); a lista curta, em [../CHANGELOG.md](../CHANGELOG.md).

## Onde estamos

**No ar em https://gigantera.xyz.** Push em `main` publica sozinho (Vercel, projeto `gigantera-web`).

A versão no ar é a **rodada 11** (2026-12-17): a cartela da obra na noite, a tela de título sem tarjas, o índice e a obra inteira novos, o segurar que não trava, a cerração e o facho do farol. Junto foram a arrumação da documentação, o Vite 8.4 (sem vulnerabilidades no `npm audit`) e a bateria de testes num comando só (`npm run testes`). Detalhe e verificação em "Rodada 11" de [ROADMAP_UX.md](ROADMAP_UX.md).

| Rota | O quê |
| :- | :- |
| `/`, `/en/` | a praia: escolher entre andar livre (galeria) e ser levado (Bateira) |
| `/galeria/` | galeria 3D, com passagens para a praia e para o mar e `?obra=id` |
| `/bateira/` | a noite de pesca, `?lang=en` para legenda em inglês |
| `/obras/`, `/sobre/`, `/en/works/`, `/en/about/`, `/dossie/*.pdf` | fichas, biografia, PDF |
| `/api/nomes` | os nomes assinados no fim da Bateira (Upstash Redis, ver [NOMES.md](NOMES.md)) |
| `/admin` | painel, lendo o acervo único |
| `/dj`, `/dj/estudio` | ferramenta de set e curadoria (outra frente, ver [DJ.md](DJ.md)) |
| `/ar`, `/penumbra` | Espinhaço em realidade aumentada; cockpit de VJ |
| `/ardentia`, `/corso` | redirecionam |

## Como trabalhar

1. **Branch e worktree.** A pasta principal do repositório costuma ter alterações de outras frentes (o `/dj`). Trabalhar num worktree: `git worktree add ../gigantera-<rodada> -b <branch> origin/main`, e `npm ci` dentro dele.
2. **Tipos e build:** `npm run tipos`, `npm run build`.
3. **Testes:** `npx vite preview --port 5198` e, em outro terminal, `PORTA=5198 npm run testes:rapidos` (6 min) ou `npm run testes` (bateria inteira, ~35 min). Ver [../scripts/testes/README.md](../scripts/testes/README.md).
4. **Antes de publicar:** varrer o diff por segredos e por travessões; não incluir `public/dj/index.html`, `scripts/process_media.py`, `graphify-out/`, `AGENTS.md`.
5. **Publicar** (só com OK do Felipe para aquela entrega): tag `producao/antes-da-<rodada>-<data>` no `main` atual, push da tag, fast-forward de `main`, conferir o deploy (`vercel ls gigantera-web`), repetir `jornadas` e `paginas` contra produção.
6. **Testar contra produção:** um proxy local para `https://gigantera.xyz` numa porta e `PORTA=<porta>`. **Não rodar `final.cjs` contra produção** sem limpar o banco depois: ele assina um nome de verdade no mosaico ([NOMES.md](NOMES.md)).

## Voltar atrás

Imediato, sem git: "Instant Rollback" na Vercel (`vercel promote <deploy anterior>`). Por git, `git reset --hard <tag>` numa branch e push forçado em `main` (só com o Felipe).

| Tag | Commit | Volta para |
| :- | :- | :- |
| `producao/antes-da-rodada11-2026-12-17` | 5eceafe | a rodada 10 com o banco dos nomes ligado |
| `producao/antes-da-rodada10-2026-12-15` | 72249fc | a bateria de qualidade |
| `producao/antes-da-qualidade-2026-12-15` | 18f31e8 | a rodada 8 e o `/dj` |
| `producao/antes-do-radar-tracklist-2026-12-09` | 4a25cb8 | `/dj` antes do radar |
| `producao/antes-da-curadoria-gratuita-2026-12-08`, `antes-do-dj-estudio-2026-12-08`, `antes-do-dj-aberto-2026-12-08` | 237125f, b08f5dd, a154f2b | etapas do `/dj` |
| `producao/antes-do-pe-na-areia-2026-12-08` | ec0c27a | a rodada 6 |
| `producao/antes-da-fisica-2026-12-06` | 017cf9a | as rodadas 3, 4 e 5 |
| `producao/antes-da-casa-na-praia-2026-12-06` | a5a3486 | a rodada 2 |
| `producao/antes-do-refino-2026-12-05` | e2192a5 | a integração de 12-04 |
| `producao/antes-da-integracao-2026-12-04` | f700b21 | a praia e a Bateira, antes da interface única |
| `producao/antes-da-praia-2026-12-03` | 6c25d9f | antes da praia e da Bateira |

## Ainda não verificado

- Celular físico, som de ouvido, leitor de tela real. Tudo foi medido em Chromium, Firefox e WebKit no Mac, com toque simulado.
- A galeria segue pesada (a escultura roda a 32 a 35 fps no Mac).
- Uma linha verde diagonal perto do farol quando a tarrafa cai, na cerração (21h). Já existia antes da rodada 11.

## Com o Felipe

1. Testar a rodada 11 no celular dele: segurar perto da obra, a cartela, a cerração, o índice e a obra inteira.
2. Origem do som das obras e das imagens de Cine Itajaí: confirmar para completar a [declaração de IA](DECLARACAO_IA.md).
3. Direitos de material de terceiros em algumas obras (tratado fora do repositório, que é público).
4. A interface da galeria só existe em português.

## Fora dos commits

`scripts/process_media.py`, `graphify-out/cache/stat-index.json`, `AGENTS.md` (alterações locais do Felipe) e, na pasta principal, o trabalho em andamento do `/dj` de outra sessão. O painel da Curadoria Musical vai cifrado em `public/dj/estudio/cofre.bin`; nunca copiar o painel nem os JSONs da curadoria para `public/dj/` ([DJ.md](DJ.md)).

## Backups

- `/Volumes/PLM_SSD_01/Dev/arquivo/backups/gigantera-portfolio_corso-ardentia_2026-12-03/`: CORSO e ARDENTIA completos, mais `retirados/`.
- Tag `backup/galeria-livre-2026-12-02` e a pasta `gigantera-portfolio_galeria-livre_2026-12-02/`.
