# Retomada (estado em 2026-12-05)

Leia primeiro. Depois [ROADMAP_UX.md](ROADMAP_UX.md) (integração de 2026-12-04), [PRAIA.md](PRAIA.md), [BATEIRA.md](BATEIRA.md), [ACERVO.md](ACERVO.md), [PAGINAS.md](PAGINAS.md), [IMPRENSA.md](IMPRENSA.md), [DECLARACAO_IA.md](DECLARACAO_IA.md).

**No ar desde 2026-12-04** (merge de `integracao-ux-2026-12-04` em `main`, autorizado pelo Felipe): pendências do artista respondidas e as três experiências com a mesma interface (kit comum, glossário, Ajuda única, modo dito antes do nome). Lista das mudanças em [../CHANGELOG.md](../CHANGELOG.md).

## Onde estamos

**No ar em https://gigantera.xyz desde 2026-12-03.** Push em `main` publica sozinho.

| Rota | O quê |
| :- | :- |
| `/`, `/en/` | a praia: escolher entre andar livre (galeria) e ser levado (Bateira) |
| `/galeria/` | galeria 3D, com passagens para a praia e para o mar e `?obra=id` |
| `/bateira/` | a noite de pesca, `?lang=en` para legenda em inglês |
| `/obras/`, `/sobre/`, `/en/works/`, `/en/about/`, `/dossie/*.pdf` | fichas, biografia, PDF |
| `/admin` | painel, lendo o acervo único |
| `/ardentia`, `/corso` | redirecionam |

## Voltar atrás

Tag `producao/antes-da-integracao-2026-12-04` (commit f700b21: a praia e a Bateira, antes da integração de interface). Mais antigo: tag `producao/antes-da-praia-2026-12-03` (commit 6c25d9f). Imediato, sem git: `vercel promote` ou "Instant Rollback" para `dpl_PDn9kQkeKtKQtjijqoMWHyY6tj5C`.

**Branch `refino-ux-2026-12-05`** (rodada 2: mais intuitivo e mais limpo, ver "Rodada 2" em [ROADMAP_UX.md](ROADMAP_UX.md)): testada, **aguardando confirmação do Felipe** para ir a `main`.

## Verificado (2026-12-05, rodada 2)

- `jornadas.cjs` 32 de 32 (dev e build), `auditoria.cjs` sem estouro em 5 tamanhos, `paginas.cjs` 30 rotas, `praia.cjs`, `galeria.cjs`, `acervo.cjs`, `falhas.cjs`, `bateira.cjs 0,5`, `final.cjs tecla`, `navegadores.cjs` (Firefox e WebKit): sem erros do site.

## Verificado (2026-12-04, integração)

Chromium no Mac sobre o servidor de desenvolvimento. Scripts em `scripts/testes/README.md`.

- `paginas.cjs`, `praia.cjs` (um toque escolhe), `galeria.cjs`, `acervo.cjs`, `falhas.cjs`, `bateira.cjs 0,5`, `final.cjs tecla`, `navegadores.cjs` (Firefox e WebKit, que agora estão instalados no cache do Playwright): sem erros do site.
- Bateira em inglês: `__bateira.faltam()` vazio na abertura, na ajuda, na pausa e no fim.
- Galeria: o cartão de entrada fica até a pessoa agir; Tab anda pelos botões; `?` e H abrem e fecham a Ajuda; L alterna a lista; celular 360 e 390 sem estouro.

## NÃO verificado

- Celular físico. Som de ouvido. Leitor de tela real.
- A galeria segue pesada (a escultura roda a 32 a 35 fps no Mac).

## Pendências do artista (respondidas em 2026-12-04)

| Item | Resposta |
| :- | :- |
| Tetrápode I sem som | Confirmado: a faixa de áudio do master é silêncio (-91 dB), exportado mudo. Ficha segue "sem som". Para ter som, reexportar do projeto (ver [IMPRENSA.md](IMPRENSA.md)) |
| Download dos vídeos | Retirado. A galeria oferece só o cartaz; masters sob pedido |
| Retrato, edição, preço, exibição, masters | Retrato em `/sobre/`; "Edição e valores sob consulta"; especificação medida e pasta de masters em [IMPRENSA.md](IMPRENSA.md) |
| Textos en e Bateira | Lidos; grafia unificada (inglês americano); afirmação de técnica sem prova retirada (Navier-Stokes, fotogrametria). Frase do Casco mantida |
| "por fora", "por terra" | "por fora" fica (náutico); "por terra" virou "na beira" |
| Currículo 2026 | Conferido no cofre: TOCA, Circuito de Ateliês do Centro, Semana de Arte do Rio, 18 e 19 de setembro |
| Declaração de IA | [DECLARACAO_IA.md](DECLARACAO_IA.md), pt e en, com a evidência por projeto; parágrafo também em "Processo" |

## Com o Felipe

1. Origem do som das obras e das imagens de Cine Itajaí: confirmar para completar a declaração de IA.
2. Direitos de material de terceiros em algumas obras (ver relatório da sessão de 2026-12-04, não registrado aqui porque o repositório é público).
3. A interface da galeria só existe em português.
4. Testar em celular físico, com fones e com leitor de tela (ver "NÃO verificado").

## Fora dos commits (alterações locais do Felipe)

`public/dj/index.html`, `scripts/process_media.py`, `graphify-out/cache/stat-index.json`, `AGENTS.md`.

## Backups

- `/Volumes/PLM_SSD_01/Dev/arquivo/backups/gigantera-portfolio_corso-ardentia_2026-12-03/`: CORSO e ARDENTIA completos, mais `retirados/`.
- tag git `backup/galeria-livre-2026-12-02` e `gigantera-portfolio_galeria-livre_2026-12-02/`.
