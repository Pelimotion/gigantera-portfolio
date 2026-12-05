# ROADMAP UX: praia, galeria e Bateira como um site só (2026-12-04)

**Estado (2026-12-04): F1 a F7 feitas, testadas e mescladas em `main` com a confirmação do Felipe.** Este documento fica como registro das decisões e do glossário.

Trabalho feito na branch `integracao-ux-2026-12-04`. `main` publica sozinho: qualquer nova entrega pede confirmação do Felipe.
Base de comparação: fotos em `scratchpad/antes` tiradas antes de qualquer mudança (praia, galeria, Bateira, desktop e celular).

## 0. Diagnóstico (o que estava errado)

| Onde | Problema | Gravidade |
| :- | :- | :- |
| Praia | Os nomes "Galeria" e "Bateira" não dizem o que cada um é. Nada mostra que um é andar livre e o outro é uma noite guiada, com começo e fim | alta |
| Praia, celular | Tocar a cena exige dois toques ("toque de novo"). Ninguém espera isso | alta |
| Galeria | Outra língua visual (Syne e Space Mono em caixa alta) que a praia e a Bateira (Fraunces e Manrope). Parecem dois sites | alta |
| Galeria, entrada | Texto de jargão ("pavilhão arquitetural brutalista", "escultura fóssil em WebGL"). No celular aparece "pressione qualquer tecla" e a tecla TAB. A dica "arraste p/ andar" vaza por trás do cartão | alta |
| Galeria | `Tab` sequestrado: quem navega por teclado não consegue andar pelos botões (acessibilidade) | alta |
| Galeria, topo | Seletor BAIXO, MÉDIO, ALTO, tema, "PAVILHÃO DIGITAL", mar, sobre: poluído | média |
| Galeria e Bateira | Mesma ação com nomes e teclas diferentes: "índice" (I) e "acervo" (TAB); "guia" (H) e nada na Bateira; "ver do mar" e "ver da areia" | média |
| Bateira, entrada | Não diz que a noite anda sozinha para quem só quer assistir (já anda, em 6 s) | média |
| Bateira | Não há ajuda de controles depois da abertura | média |
| Galeria | Teclas 1 a 5 tratadas em três lugares | baixa |

## 1. Pendências do Felipe, respondidas (detalhe no relatório da sessão)

| | Decisão | Aplicado em |
| :- | :- | :- |
| a | Tetrápode I: o master tem trilha de áudio, mas é silêncio digital (-91 dB). As fontes tinham som. Foi exportado mudo. A ficha segue verdadeira ("sem som"). Para ter som: reexportar do `Tetrapodes.aep` | nada a mudar no site |
| b | Downloads abertos dos vídeos inteiros saem do kit de imprensa. Fica: cartaz em alta, PDF, textos e "pedir master" | `MediaKitView.tsx` |
| c | Retrato: `foto felipe.png` (Drive) entra em `/sobre/` e no PDF. Edição e preço: não inventar; ficha diz "edição e valores sob consulta". Especificação de exibição: só o medido (resolução, proporção, duração, fps, som). Masters: `docs/IMPRENSA.md` aponta a pasta ONLINE | `paginas.mjs`, `public/sobre/` |
| d | Textos revistos: inglês em grafia americana única, vírgulas, "Pray for us, Brazilians". A frase do Casco fica (tem base na biografia) | `textos.json`, `acervo.json`, `idioma.ts` |
| e | "por fora" fica (náutico: do lado do mar). "por terra" sem fonte vira "na beira" | `roteiro.ts`, `idioma.ts` |
| f | Currículo confirmado pelo histórico da TOCA: coletiva na TOCA, Rua dos Inválidos 8, Circuito de Ateliês do Centro, Semana de Arte do Rio, 18 e 19 de setembro de 2026. Texto da plaquinha: "Espinhaço, 2026. Manifesto generativo, projeção mapeada" | `textos.json` |
| g | Os arquivos de origem têm C2PA "Created by Google Generative AI" e SynthID; o modelo 3D do Espinhaço é do Tripo. Declaração pronta em `docs/DECLARACAO_IA.md`. "Construção da imagem" (termos técnicos não verificáveis, como fotogrametria e Navier-Stokes) sai da ficha pública | `paginas.mjs`, `acervo.json`, `textos.json` |

## 2. Princípios de desenho

1. **Um site, duas formas.** A mesma tipografia (Fraunces para nomes, Manrope para interface, Space Mono só para teclas e horas), os mesmos botões em pílula com tecla ao lado, as mesmas palavras.
2. **Dizer o modo antes do nome.** "Andar livre" e "Ser levado" vêm antes de "Galeria" e "Bateira". O nome poético fica; a promessa clara vem junto.
3. **Mostrar, não só dizer.** Cada porta tem um pictograma vivo: pegadas que vagam (galeria, sem roteiro) e uma linha do tempo de 18h a 5h com o barco andando (Bateira, roteiro com começo e fim).
4. **Um toque escolhe.** Arrastar mexe a maré; tocar escolhe. Igual ao mouse.
5. **Nada que não ajude a decidir ou a agir.** Configuração técnica (qualidade gráfica) vai para a Ajuda.
6. **Teclado e leitor de tela em primeiro lugar.** `Tab` não é sequestrado; tudo tem nome acessível.

## 3. Glossário único de interface

| Ação | Nome na tela | Tecla | Galeria | Bateira |
| :- | :- | :- | :- | :- |
| voltar à entrada | Praia | | sim | sim |
| ir para a outra forma | Bateira / Galeria | | topo | menu, abertura, fim |
| lista das obras | Obras | L | (Tab só com a mira presa) | (I também) |
| ajuda de controles | Ajuda | ? ou H | sim | novo |
| som | Som | M | sim | sim |
| obra inteira | Ver a obra | E | sim | sim |
| menu, pausa, sair | Menu | Esc | sim | sim |

## 4. Fases

### F1. Dados e textos (pendências)
1. `textos.json`: currículo, processo com uso de IA, inglês revisto. ✔ critério: `npm run acervo -- validar` passa.
2. `acervo.json`: nota da Tração Abissal sem Navier-Stokes; "Pray for us, Brazilians".
3. `paginas.mjs`: remove "Construção da imagem"; acrescenta "Aquisição: edição e valores sob consulta"; retrato no Sobre; processo e IA no Sobre.
4. `roteiro.ts` e `idioma.ts`: "por terra" vira "na beira"; `__bateira.faltam()` vazio.
5. `MediaKitView.tsx`: sem baixar vídeo inteiro.
6. `docs/DECLARACAO_IA.md`, `docs/IMPRENSA.md`.
7. `npm run dossie`, build, `paginas.cjs`.

### F2. Praia que explica
1. HTML (pt e en): portas com modo, promessa, pictograma, botão com tecla.
2. CSS: pílulas do kit, pictogramas animados (SVG + CSS, parados com `prefers-reduced-motion`).
3. `main.ts`: um toque escolhe; dica nova; teclado ← → Enter.
4. ✔ critérios: entende-se em 3 s sem mexer o cursor (foto em repouso legível); 360, 390, 768, 1440 px sem sobreposição; contraste ≥ 4,5 em repouso; `praia.cjs` e `falhas.cjs` passam.

### F3. Kit comum
1. `src/nucleo/kit.css`: fontes, pílula, tecla, painel de ajuda.
2. Importado por praia, Bateira e galeria.

### F4. Galeria
1. Entrada nova (`IntroSequence.tsx`): modo, três gestos, "Entrar na galeria", "Ver em lista", ponte para a Bateira. Sem "qualquer tecla" e sem TAB no celular. Esconde a dica de toque por trás.
2. Topo: Gigantera, Praia, música, Bateira, tema, Sobre. Qualidade vai para a Ajuda (G continua).
3. Base: "Ajuda ?" e "Obras L"; teclas 1 a 5 num só lugar.
4. `Tab` só alterna a lista com a mira presa; `L` sempre.
5. Fontes do kit no topo, base, entrada e ajuda.
6. ✔ `galeria.cjs`, `acervo.cjs`, `falhas.cjs`, foto da entrada em 390 e 1440.

### F5. Bateira
1. Abertura: modo ("Ser levado"), "a noite anda sozinha se você só quiser assistir", fones, teclas.
2. Botões do HUD com o glossário; painel novo de Ajuda (? e H).
3. Menu (pausa) e fim com ponte nomeada para a Galeria.
4. ✔ `bateira.cjs 0,5`, `final.cjs tecla`, `__bateira.faltam()` vazio, `navegadores.cjs`.

### F6. Varredura das duas experiências
Galeria e Bateira inteiras, desktop e celular emulado: erros de console, sobreposição, foco, textos cortados, inglês faltando. Corrigir o que for do site.

### F7. Entrega
Docs (`RETOMADA.md`, `PRAIA.md`, `BATEIRA.md`), varredura de segredos no diff, resumo com fotos antes e depois. **Esperar confirmação** para `main`.

## 5. Riscos e travas

| Risco | Trava |
| :- | :- |
| Quebrar a galeria (4.390 linhas na cena) | Mexer só na interface (React e CSS), não na cena. Build e testes a cada fase |
| Publicar sem querer | Trabalhar em branch; nunca `git push` |
| Misturar alterações locais do Felipe | `git add` só por caminho explícito |
| Travessão | `grep` por U+2014 e U+2013 no diff antes de cada commit |
| Dado inventado | Ficha só com o medido ou o que está em fonte |

---

## Rodada 2 (2026-12-05): mais intuitivo e mais limpo

Branch `refino-ux-2026-12-05`.

### O que a pesquisa diz (e o que tiramos disso)

| Princípio | Fonte | Aplicação aqui |
| :- | :- | :- |
| Ensinar o essencial no momento em que faz falta; adiar o resto | [Roblox, técnicas de onboarding](https://create.roblox.com/docs/production/game-design/onboarding-techniques), [Apple, onboarding para jogos](https://developer.apple.com/app-store/onboarding-for-games/) | Cartão da galeria com 2 gestos (andar, abrir a obra); o resto na Ajuda. A dica de teclas some no primeiro passo |
| A instrução se dissolve na interface, sem excesso de explicação | [UX Collective sobre MTG Arena](https://uxdesign.cc/using-video-games-to-learn-about-product-onboarding-15e3d431ae79), [Inworld](https://inworld.ai/blog/game-ux-best-practices-for-video-game-onboarding) | Praia sem dica fixa: cada porta já tem botão. Teclas só aparecem para quem usa teclado |
| Navegação consistente libera atenção para a obra | [Bristol Digital Scholarship](https://digitalscholarship.blogs.bristol.ac.uk/?p=1103) | Mesmo verbo antes e depois da escolha ("Sair para o mar" na praia e na Bateira); mesma frase da galeria na praia e no cartão |
| Alvo de toque: 24 px é o piso (WCAG 2.2 AA), 44 px é o alvo (AAA, Apple) | [W3C, 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum), [Smashing](https://smashingmagazine.com/2024/07/getting-bottom-minimum-wcag-conformant-interactive-element-size/) | Todo botão do kit com 44 px em tela de toque; rodapés com 44 px |
| Conteúdo crítico alcançável sem navegação espacial | [three.js, acessibilidade 3D](https://discourse.threejs.org/t/accessibility-for-3d-websites/87092), [W3C WebXR](https://www.w3.org/WAI/APA/wiki/WebXR_Standards_and_Accessibility_Architecture_Issues) | "Lista" a um gesto em todo lugar; no celular, a gaveta nativa (a grade 3D cortava) |
| Respeitar quem pede menos movimento | [web.dev, motion](https://web.dev/learn/accessibility/motion) | Já valia na praia (sem tarrafa, vai direto); agora testado na jornada J5 |

### Diagnóstico medido (auditoria em 5 tamanhos) e correção

| Antes | Depois |
| :- | :- |
| Galeria estourava em 1024 px (barra) e 320 px (topo, dica, barra) | nada estoura em 1440, 1024, 390, 320 e paisagem |
| Alvos de 18 a 32 px (rodapé da Bateira, topo e barra da galeria no celular) | 44 px no toque, 24 px ou mais no mouse |
| Texto de 8 a 10 px ("▲ lista", "18h", teclas) | mínimo de 11,5 px, só em rótulo de tecla e hora |
| Duas listas diferentes no celular (grade 3D cortada e gaveta) | uma só: a gaveta |
| Filtro "Imagens [0]" levava a tela vazia | filtro sem obra não aparece |
| Nome da obra cortado no cartão do celular ("O di...") | verbo curto no botão ("Ver", "Ouvir"), nome em até duas linhas |

### Decisões

1. **Praia:** a pergunta "As mesmas obras, de dois jeitos." virou a legenda central, sobre a linha da praia (no celular fica no topo). Sem dica fixa. No celular, só a informação ("10 min, com som", "sem roteiro"), sem pictograma.
2. **Galeria:** topo em uma linha em qualquer largura; no celular estreito o tema vai para a Ajuda. A Ajuda ganhou **Ajustes**: imagem (G), sala clara ou escura (T) e, no celular, olhar movendo o aparelho (antes um botão confuso, "Girar o celular"). Barra do celular com três botões: Disco, Lista, Ajuda.
3. **Bateira:** o modo no mesmo itálico das outras portas; nota de abertura em duas frases ("Dez minutos, com som (melhor com fones). Só quer assistir? Não toque em nada: a noite segue sozinha.").

### Testes novos (ficam no projeto)

`scripts/testes/jornadas.cjs` (32 conferências de primeira visita: só teclado, só toque, inglês, movimento reduzido, ordem do Tab) e `scripts/testes/auditoria.cjs` (alvos, texto miúdo, estouro em 5 tamanhos).

### Ideias para depois (artísticas, para o Felipe decidir)

- **Continuar de onde parou na galeria**, como a praia já faz com a Bateira ("Voltar à noite, 23h"): "Voltar à obra Tetrápode II".
- **A Bateira termina na areia:** no fim da noite, a obra pescada por último abre na galeria (`?obra=`), costurando os dois jeitos de ver.
- **Som de chegada diferente em cada porta** (passos na areia, remo na água), tocado no clique, que já é um gesto do usuário (o navegador permite).
- **Etiquetas de parede na galeria** com a mesma tipografia das fichas (`/obras/`), legíveis de perto, para quem não abre a obra.
- **Modo "só assistir" na galeria:** um passeio de câmera lento pelas salas, para quem quer a galeria como filme (a ponte inversa da Bateira).
