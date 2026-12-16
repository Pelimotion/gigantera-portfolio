# Retomada (estado em 2026-12-15)

Leia primeiro. Depois [ROADMAP_UX.md](ROADMAP_UX.md) (integração de 2026-12-04), [PRAIA.md](PRAIA.md), [BATEIRA.md](BATEIRA.md), [ACERVO.md](ACERVO.md), [PAGINAS.md](PAGINAS.md), [IMPRENSA.md](IMPRENSA.md), [DECLARACAO_IA.md](DECLARACAO_IA.md).

**No ar desde 2026-12-15 (noite):** a rodada 10 (branch `rodada10-2026-12-15`), publicada com OK do Felipe ("quando estiver tudo ok, pode publicar"): home sem obras e com luz de cinema, segurar perto da obra sem esperar, a cidade das propagandas satíricas e o mosaico dos nomes assinados na areia. Volta: tag `producao/antes-da-rodada10-2026-12-15` (72249fc). Detalhe e verificação em "Rodada 10" de [ROADMAP_UX.md](ROADMAP_UX.md). Em 2026-12-16 o banco dos nomes foi ligado (Upstash gratuito `gigantera-nomes` pela Vercel, `NOMES_CHAVE` e `NOMES_SAL` em Production) e o mosaico foi verificado em produção; ver [NOMES.md](NOMES.md).

**No ar desde 2026-12-15:** a bateria de qualidade (8568efe, fast-forward de `qualidade-2026-12-15`), publicada com OK do Felipe. Volta: tag `producao/antes-da-qualidade-2026-12-15` (18f31e8). Produção verificada: `jornadas` 39 de 39 sem erros de console, `paginas` 30 rotas sem falhas, `final tecla` sem erros. O desafio da Vercel tinha saído sozinho na hora do deploy. Relatório em [QUALIDADE.md](QUALIDADE.md).

**No ar desde 2026-12-08 (antes em branch):** `memoria-da-areia-2026-12-08`, a rodada 8, "pé na areia": a companha de ardentia que só aparece no escuro, a constelação do Espinhaço, o anúncio do RANCHO na aurora, o registro com olhar (mar ou cidade) e luz (noite a dia), falas de Itajaí com fonte e oito obras com nome novo. Plano em [ROADMAP_RODADA8.md](ROADMAP_RODADA8.md), fontes em [FALA_CAICARA.md](FALA_CAICARA.md), verificação em "Rodada 8" de [ROADMAP_UX.md](ROADMAP_UX.md). Inclui a rodada 7 (a719ed3). **Publicar só com confirmação dele:** tag `producao/antes-do-pe-na-areia-2026-12-08` no `main` atual (ec0c27a), merge, e repetir `jornadas`, `paginas`, `final tecla`, `tela` contra produção.

**Antes, em branch (2026-12-07), agora commitada e incluída na rodada 8:** `arrastao-e-rancho-2026-12-06`, a rodada 7: o arrastão de praia na areia, o registro único de cada noite (nome escrito na areia, traço da noite, lua, papel ou cianótipo, story ou post, vídeo da onda) e a galeria que abre por dentro do rancho (`public/rancho.js`). Mais `docs/COPY.md`, toda a copy para o Felipe revisar. Bateria completa contra o build, sem erros (ver "Rodada 7" em [ROADMAP_UX.md](ROADMAP_UX.md)). **Publicar só com confirmação dele.**

**No ar desde 2026-12-06 (tarde):** a rodada 6 (física do barco, fim das piscadas pretas, tela de título, passagens da praia para a galeria e para a Bateira), publicada a pedido do Felipe para ele testar online. Commit 6990c43 (fast-forward de `bateira-fisica-2026-12-06`). Volta: tag `producao/antes-da-fisica-2026-12-06` (commit 017cf9a). **Produção verificada:** `jornadas.cjs` 39 de 39 sem erros de console, `paginas.cjs`, `passagem.cjs` mar e areia, `tela.cjs` (895 quadros, 0 pretos, 59,9 fps), `rota.cjs` (folga 4,69 m). Detalhe em "Rodada 6" de [ROADMAP_UX.md](ROADMAP_UX.md). Próximo passo: ouvir o que ele achou ao testar online e ajustar em branch nova, pedindo confirmação antes de mergear.

**Antes, no ar desde 2026-12-06:** as rodadas 3, 4 e 5 (branch `casa-na-praia-2026-12-05`), publicadas a pedido do Felipe depois da bateria de testes descrita em "Rodada 5" de [ROADMAP_UX.md](ROADMAP_UX.md). O rancho de tábua na praia, a Bateira na gramática da praia, a bateira de Itajaí, Balneário Camboriú abandonado, a tarrafa que cai no mar e acende a obra.

Merge 25fe491, deploy Vercel `dpl_Fh8fnigtSiKxEwCBZBpUDvfUUNEr`. **Produção verificada depois do deploy:** `jornadas.cjs` 39 de 39 com zero erros de console, `paginas.cjs` 30 rotas, `praia.cjs`, `galeria.cjs`, `falhas.cjs`, `bateira.cjs 0,5` e `3 390 844`, `final.cjs tecla`, `auditoria.cjs`: sem erros. Para rodar contra produção, copiar `scripts/testes/` e trocar a base da URL em `lib.cjs`, `jornadas.cjs` e `auditoria.cjs`.

**Antes, desde 2026-12-05** (merge 66f4adc de `refino-ux-2026-12-05`, a rodada 2: mais intuitivo e mais limpo, autorizada pelo Felipe para ele testar online). Antes, desde 2026-12-04: pendências do artista respondidas e as três experiências com a mesma interface (kit comum, glossário, Ajuda única, modo dito antes do nome). Lista das mudanças em [../CHANGELOG.md](../CHANGELOG.md).

**Histórico da branch (já no ar):** branch `casa-na-praia-2026-12-05` com as rodadas 3 e 4 (a galeria como rancho de tábua na praia em perspectiva, com luz branca pelas frestas; menos texto; colisão da galeria e volta da câmera da Bateira; abertura, pausa e fim da Bateira na gramática da praia). Ver "Rodada 3" e "Rodada 4" em [ROADMAP_UX.md](ROADMAP_UX.md). Em 2026-12-06 entrou a rodada 5 na mesma branch (Espinhaço sem sumir, falas em pexeiro, bateira de tábua de Itajaí, Balneário Camboriú abandonado, tarrafa que cai no mar e onda de luz até a obra, praia com ondas e câmera que respira): ver "Rodada 5". Publicada em 2026-12-06.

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

Tag `producao/antes-da-fisica-2026-12-06` (commit 017cf9a: as rodadas 3, 4 e 5, antes da rodada 6). Antes dela, tag `producao/antes-da-casa-na-praia-2026-12-06` (commit a5a3486: a rodada 2, antes das rodadas 3, 4 e 5). Antes dela, tag `producao/antes-do-refino-2026-12-05` (commit e2192a5: a integração de 12-04, antes da rodada 2). Antes dela, tag `producao/antes-da-integracao-2026-12-04` (commit f700b21: a praia e a Bateira, antes da integração de interface). Mais antigo: tag `producao/antes-da-praia-2026-12-03` (commit 6c25d9f). Imediato, sem git: `vercel promote` ou "Instant Rollback" para `dpl_PDn9kQkeKtKQtjijqoMWHyY6tj5C`.

A rodada 2 (ver "Rodada 2" em [ROADMAP_UX.md](ROADMAP_UX.md)) já está em `main`. A branch `refino-ux-2026-12-05` pode ser apagada.

## Próximos passos (quando o Felipe voltar do teste online)

**Rodada 11 (branch `rodada11-2026-12-16`, commitada, esperando o OK do Felipe para publicar):** cartela da obra, tela de título sem tarjas, índice e obra inteira novos, segurar sem travar, cerração e facho do farol. Detalhes em "Rodada 11" no [ROADMAP_UX.md](ROADMAP_UX.md). Para publicar: tag `producao/antes-da-rodada11-2026-12-16` em 5eceafe, push rápido da branch em `main`, conferir `/bateira/?hora=3` e `/bateira/?obra=cine-itajai-molhes` em produção. Não rodar `final.cjs` contra produção (assina nomes no banco de verdade).

**Rodada 7 (branch `arrastao-e-rancho-2026-12-06`, tudo ainda sem commit):**
1. O Felipe revisa [COPY.md](COPY.md) (seção 0 primeiro) e testa o fim da Bateira (`/bateira/?hora=11`) e a abertura da galeria (`/galeria/?rancho=lento`). Aplicar as correções de copy que ele ditar em `roteiro.ts`, `idioma.ts`, `public/textos.json` e `acervo.json`, e regenerar o COPY.md.
2. Se ele aprovar: commit na branch (não incluir `public/dj/index.html`, `scripts/process_media.py`, `graphify-out/`, `AGENTS.md`), tag `producao/antes-do-arrastao-2026-12-07` no commit atual de `main` (ec0c27a), **pedir confirmação**, merge, e repetir `jornadas`, `paginas`, `passagem areia`, `tela`, `final tecla` contra produção.
3. Ajustes que ele pode pedir: ritmo da puxada (`PERCURSO`, `sozinha` e o ganho de `puxao` em `main.ts`), espuma no plano do nome em retrato (`praia.ts`), tempos do rancho (`ESPERA` e a caiação em `public/rancho.js`), formatos extras do registro (`registro.ts`).
4. Fps lado a lado com `main`: `scripts/testes/fpslado.cjs` (ver README dos testes).
5. Ideias ainda não feitas: registro com som da onda no vídeo, QR ou link para a noite, a noite terminar na areia com a última obra abrindo na galeria (já listada na Rodada 2).

**Antes da rodada 7:**

1. Ouvir o que ele achou ao testar em https://gigantera.xyz (celular dele, fones) e ajustar. Qualquer correção: branch nova, testes, e **pedir confirmação antes de mergear** (push em `main` publica).
   Em especial, da rodada 5: se as falas soam pexeiro de verdade, se a cidade lembra Balneário, se a demora de 1,2 s até a obra acender incomoda ("Para olhar com o Felipe" em ROADMAP_UX).
2. Ideias artísticas registradas e ainda não feitas (seção "Rodada 2" do ROADMAP_UX): continuar de onde parou na galeria, a noite da Bateira terminar na areia com a última obra abrindo na galeria, som de chegada por porta, etiquetas de parede, modo "só assistir" na galeria.
3. Pendências "Com o Felipe" abaixo.
4. Retomar testando: `node scripts/testes/jornadas.cjs <pasta>` (dev, com `PORTA`) e `auditoria.cjs`. Para rodar contra produção, trocar a base da URL no início do arquivo.

## Verificado (2026-12-05, rodada 2)

- **Produção, depois do deploy:** `jornadas.cjs` contra https://gigantera.xyz, 32 de 32, zero erros de console.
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

`scripts/process_media.py`, `graphify-out/cache/stat-index.json`, `AGENTS.md`.

O `/dj` deixou de ser cópia do painel da Curadoria Musical (2026-12-08): `public/dj/index.html` agora é a ferramenta pública e o painel vai cifrado em `public/dj/estudio/cofre.bin`. Ver `docs/DJ.md`. Nunca copiar o painel nem os JSONs da curadoria para `public/dj/`.

## Backups

- `/Volumes/PLM_SSD_01/Dev/arquivo/backups/gigantera-portfolio_corso-ardentia_2026-12-03/`: CORSO e ARDENTIA completos, mais `retirados/`.
- tag git `backup/galeria-livre-2026-12-02` e `gigantera-portfolio_galeria-livre_2026-12-02/`.
