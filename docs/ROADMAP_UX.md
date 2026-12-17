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

---

## Rodada 3 (2026-12-05, tarde): a casa na praia e a navegação

Branch `casa-na-praia-2026-12-05`. Pedido do Felipe depois de testar online: a galeria tem que parecer um espaço construído (uma casa de pescador de beira-mar, autêntica e com ideia artística), a câmera não pode ser totalmente zenital, a escolha tem que ser mais simples e com menos texto, e três defeitos de navegação.

### Autocrítica do que estava no ar

| Onde | Problema | Causa | O que foi feito |
| :- | :- | :- | :- |
| Praia | "Galeria" era um nome sobre a areia; nada dizia que é um lugar | a cena só mostrava obras soltas | a galeria virou uma casa de pescador com o telhado em obra, e por ele se vê o cubo branco por dentro |
| Praia | vista de cima, chapada | câmera zenital em 2D | câmera em perspectiva, oblíqua, com paralaxe leve do cursor |
| Praia | muito texto: título, frase, pergunta central, modo, nome, descrição, pictograma, meta, rodapé | cada rodada acrescentou uma explicação | em repouso: modo, nome, ação; a frase só por aproximação; pergunta central e pictogramas fora |
| Galeria | entrava nos bancos e nas pontas das vitrines | bancos sem colisão; vitrine de 4,8 m tratada como círculo de 1,8 m | caixas com a medida real |
| Galeria | batia sem encostar | círculo parava a 1,6 m da frente da vitrine; parede invisível a 3,5 m das paredes | caixas, deslizamento na superfície, limite a um passo da parede |
| Galeria | clique no chão travava o passeio | destino aceito até z 31 com limite em 26; o deslizar nunca chegava | destino sempre num lugar livre; desiste quando bloqueado |
| Bateira | depois da obra a câmera ia longe antes de voltar ao barco | no quadro da troca de hora a câmera usava a folga da hora anterior e se prendia à parada da obra seguinte (127 m) | folga da hora atual e parada da câmera só troca quando ela já voltou |

### Partido da casa

Casa caiçara: cal, barrado azul, porta e janela azuis, telha capa e canal, cumeeira, tesouras nas empenas. A meia-água da frente em reforma (caibro e ripa, telhas soltas, telhas empilhadas na areia, escada encostada): o "espaço construído" é literal, e a obra no telhado é a janela para o cubo branco. Por dentro: piso de cimento claro, painéis de pé em zigue-zague (como as vitrines da galeria 3D), trilho de luz e focos. De dia o interior é branco; de noite a casa acende como uma lamparina na areia. Na água, a bateira tem lamparina e pescador; a rede de cortiça segura as mesmas obras.

### Verificação

`jornadas.cjs` 33 de 33 (dev e build), `paginas.cjs` 30 rotas, `praia.cjs` (60 fps no Mac, 54 no celular emulado), `falhas.cjs`, `galeria.cjs`, `auditoria.cjs` (praia sem estouro e com alvos de 44 px em 5 tamanhos), `navegadores.cjs` (Firefox 60 fps, WebKit 59 fps), `bateira.cjs 0,5`. Sondas desta rodada (no relatório da sessão): volta da câmera da Bateira (máximo 1,2 m do barco, antes 127 m); colisão da galeria (17 objetos, 68 aproximações, nenhuma entrada, todas encostando); contraste do nome Galeria varrendo a maré.

### Ideias para depois

- Som de porta rangendo ao entrar na casa, remo ao sair de bateira (o clique já é gesto do usuário).
- A casa podia mostrar a obra que a pessoa viu por último acesa num painel (ponte com "continuar de onde parou").
- Fumaça de fogão de lenha saindo da casa ao entardecer; roupa e rede no varal ao lado.

## Rodada 4 (2026-12-05, noite): o rancho de tábua e a Bateira na mesma língua

Mesma branch. Pedido do Felipe: em vez de alvenaria, um barraco de madeira como os ranchos caiçaras da beira de praia, com luz branca saindo de dentro pelas frestas e aberturas; a abertura da Bateira ainda poluída, pouco intuitiva e com muito texto; menu e interface desconexos da identidade da praia; nomes confusos ("recomeçar a noite" parecia mudar a hora, mas reiniciava a navegação).

### Partido do rancho

O rancho de pesca (o "rancho de canoa" de Pântano do Sul, Armação, Ribeirão) é o barraco de tábua onde se guarda a canoa e a rede: tábua em pé, sem pintura, cinza de maresia, esteio roliço nos cantos, porta e janela com tinta que sobrou do barco, telha. É mais verdadeiro para a galeria do que a casa caiada: é o lugar onde o pescador guarda o que tem de valor.

- **Frestas como linguagem.** A luz de dentro é branca (a da galeria), e o rancho não segura ela: escapa entre as tábuas. A fresta abre e fecha ao longo da tábua (madeira empenada), cada uma com uma força; a borda da tábua escurece junto dela. Antisserrilhado pela área do pixel coberta, então de longe vira um brilho fino em vez de cintilar.
- **A areia confirma a luz.** O chão usa a mesma conta de tábua: cada fresta deita uma listra em leque a partir do meio do rancho, que alarga e esmaece com a distância; porta e janelas são frestas largas. De dia é um fio; de noite (maré para o lado do mar) é o que mais brilha na areia, e o rancho vira uma lanterna, rima com a lamparina da bateira.
- **Telha vã.** De noite um pouco de luz escapa pelas juntas da telha, esparso.
- O resto da história ficou: o telhado sendo refeito (por onde se vê as obras), a escada, as telhas empilhadas, a canoa nos rolos, as pegadas até a porta.

### Bateira: autocrítica da interface

| Onde | Problema | Causa | O que foi feito |
| :- | :- | :- | :- |
| Abertura | cerca de 70 palavras em oito blocos do mesmo peso (crédito, idioma, modo, subtítulo, botão, três gestos, nota, cinco links) | cada rodada acrescentou uma explicação | a gramática da porta da praia: *Ser levado*, uma pílula cheia, "10 min, com som", uma frase, três links. Cerca de 25 palavras |
| Abertura | ensinar três gestos antes de a pessoa ter um barco na mão | instrução fora de contexto não fica na memória | a primeira hora ensina na água ("segure para acender · solte para seguir"); a tabela inteira fica em "Como se pesca" |
| Identidade | "bateira" na água e a hora do HUD em Syne 800, letra que não existe na praia nem na galeria | herança da ARDENTIA | o nome na água e os nomes das horas em Fraunces, como a praia; a hora em Space Mono, como o kit manda; a Syne saiu da página (um arquivo de fonte a menos) |
| Identidade | botão âmbar contornado, menu de texto solto, cinco pesos de cinza | a cor da lamparina usada como cor de interface | interface branca como a da praia (pílula cheia "luar"); o âmbar ficou só dentro da noite: lamparina, mira, guia, rádio |
| Pausa | sete itens do mesmo peso; "recomeçar a noite" ambíguo (parece mudar a hora); título poético sem dizer que é pausa | lista de atalhos sem hierarquia | "A maré segura" vira o modo e "Pausa" o título; "Continuar" é a pílula; "Ir para outra hora" com uma ficha por hora (18h marcada "começo", a de agora destacada, o nome da hora sob o cursor ou o foco); depois Obras, Como se pesca, Sobre; por último a saída: "Trocar para a Galeria", "← Praia" |
| HUD | quatro botões no canto (som, obras, ajuda, menu) | atalhos promovidos a botões | "som" e "pausa"; obras e ajuda moram na pausa e continuam nas teclas L e ? |
| Ajuda | "voltar para a bateira" na abertura, antes de existir bateira | o mesmo painel nos dois momentos | "Entendi", que serve nos dois |
| Fim | "sair de novo" ambíguo; seis links iguais | idem | "Amanheceu" e a frase da noite; uma pílula "Guardar a fotografia"; "Pescar de novo, do começo"; três links |
| Retorno | "Voltar às 21h" e "Começar do fim da tarde" | nomes da hora no lugar da ação | "Continuar das 21h" e "Começar do começo, às 18h" |

Princípios que valem para as três portas: uma ação cheia por tela; o modo em itálico diz o que é, o título diz onde está, a pílula diz o que acontece; o resto é link pequeno; nomes de botão são verbos com o objeto ("Continuar", "Ir para outra hora", "Trocar para a Galeria"), nunca metáforas; a metáfora fica no modo ("A maré segura", "Amanheceu").

### Verificação

`jornadas.cjs` 38 de 38 (dev e build; novas: abertura com até 30 palavras, uma pílula cheia, fichas de hora na pausa levam à hora, nenhum "recomeçar"), `paginas.cjs` 30 rotas, `praia.cjs` (60 fps no Mac e no celular emulado), `bateira.cjs 0,5`, `final.cjs tecla` (noite inteira até o cartão, sem erros), `auditoria.cjs` (abertura da Bateira sem estouro e sem alvo pequeno), `falhas.cjs`, `galeria.cjs`, `navegadores.cjs` (Firefox 60 fps, WebKit 59 fps). Script da praia: 19,8 KB comprimido (mais 0,8 KB pelo rancho e pela luz). Não testado: celular físico, fones, leitor de tela.

### Ideias para depois

- Na pausa, a ficha de cada hora podia mostrar a miniatura da obra daquela hora ao passar o cursor.
- A fresta podia piscar quando alguém passa por dentro (a sombra de um visitante cortando a luz), ligada ao número de pessoas na galeria naquele momento.
- Som baixo de rádio de pilha vindo de dentro do rancho quando o cursor chega perto.

## Rodada 5 (2026-12-06): a Bateira de Itajaí, Balneário abandonado e o mar que acende a obra

Mesma branch (`casa-na-praia-2026-12-05`), sem commit e sem merge. Pedido do Felipe, depois de olhar as rodadas 3 e 4: o Espinhaço (a escultura que passa em 3D por baixo do barco às 4h) sumia de repente; as frases entre as obras no linguajar pexeiro de Itajaí; o gráfico mais realista e bonito; a praia de entrada com ondas animadas, mais realista e com um pequeno movimento de câmera; a bateira com quina, como as de Itajaí e Bombinhas, e não arredondada; os prédios iluminados baseados na orla de Balneário Camboriú, decadente, como se abandonada; a tarrafa fisicamente mais apurada, caindo no mar, e o mar levando uma onda de energia luminescente até a projeção. (A mensagem chegou cortada em "faz a proje": lido como "faz a projeção aparecer".)

| Pedido | Causa ou partido | O que foi feito |
| :- | :- | :- |
| Espinhaço some de repente | na virada das 4h para as 5h a escultura era desligada no mesmo quadro, ainda acesa pela metade e uns 30 m à frente do barco; o susto da luz apagava em 0,3 s | ela segue o mesmo nado depois que a hora vira, desce até 22 m e apaga em uns 6 s; o susto espalha e afunda em 1,5 s (`main.ts`, `passoCorpo`) |
| Falas em pexeiro | as falas eram de narrador neutro | 44 falas reescritas (noite, vigia, rádio, fim): "ó", "tás vendo?", "tás tolo?", "tu acendesse", "pra", plural comido ("as janela", "dois barco"), "Credo", "Ixi", Navegantes, Itajaí-Açu. O rádio continua seco (é quem administra), só ganhou a Praia Central e o canal do porto. Instruções de gesto ficaram claras. As frases de chegada de cada obra (no acervo) não mudaram, são do artista. Inglês acompanha, coloquial |
| Bateira arredondada | o casco era uma seção em potência, curva do fundo à borda | casco de tábua com quina viva: fundo chato com arfada na proa, costado reto aberto em três tábuas, roda de proa inclinada, espelho de popa; por dentro cavernas retas, estrado, três bancos, toletes, borda de ripa; pintura gasta (costado claro, faixa azul, interior verde-água, tinta de fundo e limo). Barcos pequenos da procissão e os fundeados também. Na praia, a bateira com lamparina virou o mesmo barco em miniatura |
| Balneário abandonado | prédios em caixa espalhados numa costa reta | a costa é uma meia-lua entre dois morros (sul com o bondinho e cabines penduradas, norte o Pontal), paredão em cinco fileiras paralelas à orla, as mais altas na Barra Sul (gêmeas de coroa, a mais alta, mais dois marcos), roda-gigante parada, ilhota na frente, o Cristo no morro de trás. Decadência: vidro quebrado, topo comido, manchas de escorrido, esqueletos de obra com grua enferrujada, andares inteiros mortos, janelas acesas em bolsões (fogo fraco, fluorescente que pisca), coroa de neon com segmentos mortos, luz de aviação piscando com falhas, postes quase todos apagados |
| Tarrafa reta e perfeita | a rede era um disco que abria redondo e batia na forma | arco balístico, giro, guarda-chuva (o centro preso na fieira fica acima, a borda de chumbo adiantada e mais baixa), contorno com gomos e dobra diferentes a cada lance (mais torto quando o lance é ruim), pano que bate no ar. Cai no mar entre a bateira e a forma, a chumbada afunda primeiro e a rede vira sino |
| Onda de energia | a obra aparecia quando a rede encostava | a rede bate na água (anéis, som da chumbada) e acorda uma frente de ardentia em leque que corre até o pé da forma em 1,15 s, deixando anéis no caminho; só quando ela chega a obra acende, subindo da água |
| Praia com ondas e câmera | água desenhada plana, linhas de arrebentação, câmera quase parada | relevo de quatro trens de onda vindos de fora, a crista empina e afina no raso; céu refletido (Fresnel), brilho do sol em centelha e a lamparina riscando a água; corpo turquesa no raso; espuma de quebra e espuma que fica; o espraiado sobe na areia depressa, volta devagar, deixa renda e areia molhada. A câmera respira: giro lento, um pouco de inclinação, aproxima e afasta 2%. Movimento reduzido continua parado |
| Gráfico | | além do casco e da cidade: mar de fundo (swell longo) no mar da Bateira, faixa de brilho do ar (verde-pálida, a uns dez graus) e bruma acesa no horizonte |

### Verificação

`jornadas.cjs` 39 de 39 (sem nada sem tradução na Bateira em inglês), `final.cjs tecla` (4h, arrastão, aurora, cartão, sem erros), `bateira.cjs 0,5` (lance nas duas horas, sem erros), `praia.cjs` (escolha, toque, celular a 60 fps), `npm run build`. Sequências quadro a quadro do lance (rede, anel na água, onda, obra subindo) e da saída do Espinhaço (força 0,5 na virada da hora caindo a 0,01 em 6 s). Não testado: celular físico, fones, leitor de tela.

### Bateria antes de publicar (2026-12-06)

Pedido do Felipe: publicar com uma bateria de testes e análises. Tudo contra o build de produção (`vite preview`), em sequência para não disputar a GPU.

| Teste | Resultado |
| :- | :- |
| `jornadas.cjs` | 39 de 39, zero erros de console |
| `paginas.cjs` | 30 rotas, 160 endereços, tudo certo |
| `praia.cjs`, `galeria.cjs`, `acervo.cjs`, `falhas.cjs`, `painel.cjs` | sem erros; sem WebGL2 a Bateira avisa e a praia segue viva |
| `bateira.cjs` 0,2,5 / 7,9 / 1 em 390x844 | lances em seis horas, no computador e no celular, sem erros |
| `final.cjs` tecla, arrasto, tecla em 390x844 | 4h, arrastão, aurora, cartão, sem erros |
| `auditoria.cjs` (5 tamanhos) | sem estouro; alvos de toque todos com 44 px depois das correções abaixo |
| `navegadores.cjs` | Firefox e WebKit sem erros do site (os dois avisos do Firefox já existem no ar) |

Corrigido nesta passada:

- **Bateira:** saída de segurança no lance: se em 6 s a rede não tiver caído e a onda chegado (rede e onda levam uns 2,5 s), a obra vem mesmo assim. A noite não trava.
- **Praia:** a canoa redonda na areia, ao lado do rancho, virou a mesma bateira de tábua do mar, puxada sobre dois roletes.
- **Praia, desempenho:** a comparação lado a lado com o que estava no ar (celular emulado, 3x) mostrou a praia nova caindo a 51 fps contra 60. A espuma e a arrebentação agora só são calculadas na faixa da beira e o brilho do sol só de dia; voltou a 60 fps, sem diferença visível.
- **Galeria, toque:** o link "Bateira, noite guiada" (28 px de altura), o botão de tema (32 px de largura) e o cartão da obra no celular deitado (41 px) passaram a 44 px.
- **Compartilhamento:** imagens novas da praia e da Bateira (a da Bateira ainda mostrava o barco redondo e a cidade antiga).

Medidas de quadro por segundo nesta máquina variaram muito entre repetições (de 20 a 60) por causa de outros programas usando a GPU; por isso a comparação foi sempre lado a lado com a versão do ar, na mesma hora.

### Para olhar com o Felipe

- Se as falas soam pexeiro de verdade (foi escrito de fora; um ouvido de Itajaí corrige rápido).
- Se a cidade está reconhecível como Balneário sem virar maquete literal.
- A rede cai um pouco mais perto do barco do que a forma; a obra demora 1,2 s a mais para acender por causa da onda.


## Rodada 6 (2026-12-06): o barco com corpo, a tela de título e as duas travessias

Branch `bateira-fisica-2026-12-06`, sem merge. Pedido do Felipe: na Bateira o barco atravessava as boias e às vezes batia nas obras ao sair de uma parada; física mais realista. O nome "Bateira" na água com uma serifada humanista. A tela antes de sair com cara de início de filme ou jogo, centralizada, artística. As passagens da praia para a galeria e para a Bateira como obras, cada uma com a sua narrativa. A tela da Bateira piscava preto durante toda a navegação. Bateria de testes, gráfico e otimização.

| Pedido | Causa | O que foi feito |
| :- | :- | :- |
| Piscadas pretas | a resolução adaptativa trocava o tamanho do canvas depois do quadro desenhado: o navegador apresentava o buffer limpo. Sem histerese, oscilava sem parar | `Qualidade.tique` no começo do quadro; uma resolução que já foi lenta vira teto, sobe só com folga (57 fps) e no máximo 6 vezes. Medido com o screencast do Chromium (`tela.cjs`): o ar mostra 5 quadros pretos em 20 s, a branch 0 (987 quadros, com 7 trocas de resolução) |
| Barco atravessa boias e obras | a canoa seguia a curva da rota sem corpo; a curva saía de cada parada passando por dentro da forma (a direção da forma vinha da própria curva, então alargar a saída girava a forma para dentro do caminho) | **rota:** contorno de cada forma na linha d'água (`pegadas.ts`); a saída de cada parada é alargada até a rota passar a 4,5 m de tudo (folga mínima medida 4,69 m); a forma olha para a chegada, fixa; barquinhos da procissão e caixas do Chiado saem do canal. **casco** (`fisica.ts`): corpo rígido 2D, piloto que persegue um ponto à frente e desvia do que vem, quilha (o barco não anda de lado), inércia de giro, cinco círculos contra caixas e rodas; encostar é choque com atrito, baque de madeira, anel na água e tremor; arfagem, caturro e balanço pelas ondas da proa, popa e bordos, e adernar na curva. **boias:** corpos amarrados com cabo frouxo; o casco empurra, ela balança e o sino toca. Navegação inteira com o cursor puxando de um lado a outro: o centro do casco nunca chegou a menos de 4,5 m de uma forma, zero choques |
| Letra do nome | Fraunces, de display | Cormorant Garamond 600 com espaçamento aberto; os nomes das horas em itálico 500 |
| Tela de título | cartão no canto | composição centrada de cinema: tarjas em cima e embaixo (letterbox), "Felipe Conceição apresenta" em caixa alta espaçada, *Ser levado* sobre o nome na água, uma frase em itálico, a pílula "Sair para o mar" respirando como a chama, "10 min, com som". As tarjas se recolhem ao sair |
| Praia para a galeria | troca seca de página | **entrar no rancho:** a câmera anda pela areia até a casa, as tábuas do rancho se fecham dos dois lados e a luz branca acende nas frestas. Na galeria a mesma parede espera a sala carregar e abre como porta, do meio para fora |
| Praia para a Bateira | troca seca de página | **a noite cai e fica a lamparina:** a câmera vai até o barco, a noite desce do céu com a faixa do pôr do sol e sobra a chama onde o barco estava. Na Bateira a mesma chama tremula e cresce com o carregamento; pronta, a noite se abre em íris a partir dela, sobre o título |
| Otimização | | resolução de partida pelo orçamento de pixels (2,3 milhões no computador, 1,6 no celular), MSAA da cena 4x só em telas menores (2x nas grandes, 0 no celular), reflexo limitado a 0,9 milhão de pixels |

As passagens (`public/passagem.js` e `passagem.css`) são script clássico no começo do `<body>` das quatro páginas: o par se encontra pelo `sessionStorage` (lado, ponto na tela, hora), com validade de 9 s. Nunca prende: a galeria abre quando tem canvas, a Bateira quando 18 quadros foram desenhados, e as duas têm saída de segurança (8 e 14 s). Movimento reduzido: troca direta. Voltar pelo histórico limpa a passagem.

### Verificação

Contra o build (`vite preview`), em sequência:

| Teste | Resultado |
| :- | :- |
| `jornadas.cjs` | 39 de 39, zero erros (as conferências da abertura seguem o novo desenho: rodapé na tarja de baixo, até 34 palavras com o crédito) |
| `paginas.cjs` | 30 rotas, 160 endereços |
| `praia.cjs`, `galeria.cjs`, `falhas.cjs` | sem erros do site |
| `bateira.cjs 0,2,5`, `final.cjs tecla` | lances, 4h, arrastão, aurora, cartão, sem erros |
| `auditoria.cjs` | sem estouro; a abertura da Bateira sem texto abaixo de 12 px (corrigido o crédito e a tecla Enter) |
| `navegadores.cjs` | Firefox e WebKit sem erros do site |
| `tela.cjs` | zero quadros pretos |
| `rota.cjs nav` | folga da rota 4,69 m, das boias 3,9 m; navegando, menor distância 4,54 m, zero choques |
| `passagem.cjs mar` e `areia` | as duas metades se encontram; folhas de contato conferidas |

Lado a lado com `main` (worktree, mesma hora, 1920x1080 a 2x, as duas disputando a GPU): adaptativo, branch 747 quadros e 0 pretos contra 684 e 5 pretos; resolução fixa 1,6, as duas a 20 fps (limite da GPU). A física não pesa.

### Para olhar com o Felipe

- O tempo da parede de tábuas na chegada à galeria depende de a sala carregar (uns 3 a 4 s no build local); na rede de verdade pode ser mais.
- Se a Cormorant na água tem o peso certo, ou se quer mais fina.
- Choques só acontecem quando a pessoa força o rumo contra uma forma; o piloto evita. Se quiser o barco mais solto (mais deriva de lado), é a quilha em `fisica.ts`.

## Rodada 7 (2026-12-07): o arrastão na areia, o registro de cada noite e o rancho que vira galeria

Branch `arrastao-e-rancho-2026-12-06`, sem merge. Pedido do Felipe: a cena final estava estranha e não se entendia que se puxava uma rede; o arrastão que ele queria é o de praia, gente puxando a rede na areia. A foto do fim deve ser única de cada noite, feita à mão ou personalizável, e fácil de compartilhar. Toda a copy do site com onde, quando e por quê, para revisão. A galeria, ao abrir, deve lembrar o barraco de tábua da praia e se transformar na galeria branca (ou preta), com clima de cinema, servindo de carregamento, leve e liso.

| Pedido | Antes | O que foi feito |
| :- | :- | :- |
| Arrastão | o barco no mar e um cabo abstrato | **na areia** (`praia.ts`, `costa.ts`): a bateira chega a remo e encalha; uma fila de camaradas (12 no computador, 9 no celular, corpo de cápsulas instanciadas com joelho e cotovelo por IK de dois ossos) puxa o cabo, inclina o corpo e anda para trás; as cortiças fecham a meia-lua na água; o copo da rede sai na beira cheio de ardentia. A praia tem areia molhada que espelha o céu, espraiado, espuma em renda e pegadas |
| Entender que se puxa | um gesto e acabava em 14 puxadas | o cabo tem **velocidade**: a fila puxa sozinha (devagar, cerca de 46 s) e cada puxada da pessoa (arrastar para baixo, dedo, ou espaço) dá um puxão que acelera, com vibração, o coro a cada três braçadas e o rangido do cabo. Puxando com vontade, cerca de 18 s. A luz que a noite tirou da cidade volta junto com a rede: as janelas apagam no mesmo passo em que o copo chega. Câmeras: plano alto de chegada, lateral ao longo da fila, o copo de perto |
| O registro | uma foto genérica | **o quinhão de cada noite** (`registro.ts`): de cima, na areia molhada, o **nome que a pessoa escreve com o dedo ou o mouse** (ou digita, ou deixa só as pegadas); a onda vem e leva. Embaixo, o **traço da noite inteira** (o caminho que o casco fez, onde a lamparina acendeu, as obras que vieram), a data, a **lua daquela noite de verdade** e o número da noite. Duas revelações (papel, cianótipo), dois formatos (story 9:16, post 4:5), foto ou **vídeo da onda levando o nome**. Baixar, copiar imagem e, no celular, a folha de compartilhar do sistema. Tudo desenhado no aparelho; o nome não sai dele |
| Copy | | [COPY.md](COPY.md): todo o texto do site (praia, galeria, Bateira hora a hora, fim, páginas, `textos.json`, as 11 fichas em português e inglês), cada item com onde, quando e por quê. A seção 0 lista o que parece pedir revisão |
| Galeria abre como rancho | parede de tábuas em CSS que abria como porta | **o rancho por dentro** (`public/rancho.js`): um shader de tela inteira (caixa analítica, tábuas com frestas, poeira, feixes de luz de 14 passos entrando pelas frestas, câmera em diagonal que avança). Enquanto a sala carrega é madeira escura com luz nas frestas; com a sala pronta, uma caiação branca corre em pinceladas pelas tábuas, o quarto se abre e se dissolve no branco da galeria (ou no preto, no tema escuro). Roda num Worker com OffscreenCanvas (a montagem da galeria não trava a animação), em resolução reduzida (520 mil pixels) esticada pelo CSS |

**Rancho, regras:** só em `/galeria`; sem WebGL ou com movimento reduzido não aparece. Abre quando a sala pinta 4 quadros (`gigantera:sala-pronta`) e, sem esse aviso, sozinho aos 10 s; nunca passa de 20 s. Toque, Enter, espaço ou Esc apressam. Segunda visita na mesma sessão, ou `?obra=`/`?view=`: versão curta. Se o Worker falhar antes do primeiro quadro (Safari mais antigo), uma tela nova roda o mesmo motor na página; contexto perdido depois disso encerra. Vindo da praia, a parede fechada da passagem cobre o rancho até ele pintar o primeiro quadro e some por baixo da luz dele (sem quadro escuro no meio). Parâmetros de teste: `?rancho=lento` (5x mais lento), `?rancho=breu` (tema escuro).

**Armadilhas encontradas:** um material que lê o reflexo do mar não pode ser desenhado no passe do reflexo (`mar.ocultos` esconde a areia nesse passe); comentário `//` dentro de GLSL ou de JS de uma linha só quebra o resto da linha: usar `/* */`; o Worker cria contexto WebGL mesmo com WebGL desligado e só não desenha, por isso a prova é feita na página.

### Verificação

Contra o build (`vite preview`):

| Teste | Resultado |
| :- | :- |
| `jornadas.cjs` | 39 de 39, zero erros |
| `paginas.cjs` | 30 rotas, 160 endereços |
| `praia.cjs`, `galeria.cjs`, `falhas.cjs`, `bateira.cjs 0,5` | sem erros; deep links da galeria abrem |
| `final.cjs`, `final.cjs tecla`, `final.cjs tecla 390 844` | chegada, puxada, copo, aurora, nome na areia, onda, cartão em papel e cianótipo, vídeo gravado |
| `auditoria.cjs` | sem estouro |
| `navegadores.cjs` | Firefox e WebKit sem erros do site; o rancho abre e fecha nos dois |
| `tela.cjs` | zero quadros pretos, 0 quedas |
| `passagem.cjs areia` | tábuas fecham, a mesma parede segue com luz nas frestas e se funde no rancho; nenhum quadro escuro |
| sem WebGL, movimento reduzido | galeria sem rancho, direto |

Lado a lado com `main` (worktree, mesma hora, as duas disputando a GPU), fps medidos durante o `final.cjs`: 1280x720, puxada mediana 56 contra 54, aurora e areia 60; 390x844, 60 em todas as fases nas duas.

### Para olhar com o Felipe

- A revisão da copy em [COPY.md](COPY.md), começando pela seção 0 (ano do CD, placa "impresso giclée em vidro", fichas que soam físicas, as duas vozes da galeria, títulos em inglês).
- Se o tempo da puxada está bom (sozinha 46 s, puxando com vontade uns 18 s).
- No retrato, o plano do nome mostra a espuma da arrebentação no alto; conferir no celular se lê como espuma.
- O rancho na rede de verdade: com a sala demorando mais, a madeira escura fica mais tempo (até 10 s) antes da caiação.

## Rodada 8 (2026-12-08): pé na areia

Branch `memoria-da-areia-2026-12-08` (sai da rodada 7, a719ed3), sem merge. Pedido, ideia central e etapas em [ROADMAP_RODADA8.md](historico/ROADMAP_RODADA8.md); falas, fontes e nomes novos das obras em [FALA_CAICARA.md](FALA_CAICARA.md).

| Pedido | Antes | O que foi feito |
| :- | :- | :- |
| Fim pouco impactante | aurora e nome na areia | a rede vem quase vazia; segurar e soltar manda a luz do copo para o céu, onde vira a **constelação do Espinhaço** (`constelacao.ts`, cerca de 170 estrelas tiradas do `espinhaco.bin`, linhas por árvore mínima); na aurora o telão da orla acende o anúncio do **RANCHO Residence Club** |
| Personagens travados | cápsulas instanciadas | **a companha de ardentia** (`companha.ts`): esqueleto, pé plantado, troca de peso, tranco com mola, corpo de pontos; pegadas carimbadas na areia; some no dia em faíscas, a sombra demora mais |
| Caiçaras perdendo o lugar, sem discurso | | a companha só aparece no escuro; o dia apaga a gente e acende o anúncio; nas falas, o cunhado da traineira, o pombeiro, a pomboca contra o cilibrim, o prédio chamado Rancho |
| Controle no registro | só escrever o nome | duas etapas: escrever; depois "Pé na areia": olhar o mar ou a cidade, e a luz de noite a dia ("mais escuro, mais gente") |
| Fala de Itajaí | | falas novas em todas as horas e no fim, com legenda em inglês; glossário com fonte |
| Nomes das obras | oito títulos genéricos | Ressaca, Sambaqui, Vista mar definitiva, Visibilidade zero, Escalada, Fração ideal, Antes da praia, Em conserva; páginas e PDF regenerados |

**Armadilhas:** `#bateira button{padding:0}` tem id e vence `.escrita .seg button` (os botões do mar e da cidade encolhiam): usar `#areia`. Em retrato a fila na beira fugia da tela: `Companha.espalhar(retrato)` aperta o vão. A frase da aurora e a do registro eram calculadas em momentos diferentes (a cidade reacende no meio): agora `fraseFim` é escolhida uma vez. Testar contra o servidor de dev enquanto se edita faz o Vite recarregar a página no meio do teste.

### Verificação

Contra o build (`vite preview`, porta 5198):

| Teste | Resultado |
| :- | :- |
| `jornadas.cjs` | 39 de 39, zero erros de console |
| `paginas.cjs` | 30 rotas, 160 endereços |
| `praia.cjs`, `galeria.cjs`, `falhas.cjs`, `bateira.cjs 0,5` | sem erros do site (o aviso de `navigator.vibrate` sem toque é do Chromium) |
| `final.cjs tecla` (1280x720) e `final.cjs mouse 390 844` | chegada, puxada, copo, segurar e soltar, constelação (168 estrelas), aurora com o anúncio, nome, olhar mar e cidade, luz noite e dia, onda, cartão em papel e cianótipo, vídeo; 60 fps |
| `auditoria.cjs` | 15 telas, estouro 0 |
| `navegadores.cjs` | Firefox e WebKit sem erros do site |
| `tela.cjs 20 1` | 1200 quadros, 0 quedas |

### Para olhar com o Felipe

- Os nomes novos das obras ([FALA_CAICARA.md](FALA_CAICARA.md#obras-nomes-novos)): qualquer um pode voltar ou mudar.
- O tom do anúncio (RANCHO Residence Club, "últimas unidades") e o ouvido de Itajaí nas falas novas. "Lestada", "cambar" como virada de vento, "manta" e "cerração" não estão nas fontes lidas: vieram dele ou do uso corrente.
- No celular de verdade: se a companha lê como gente, e o peso do controle de luz.

## Rodada 9 (2026-12-15): bateria de qualidade

Branch `qualidade-2026-12-15` (sai de main 18f31e8). Autocrítica por área, achados e recomendações em [QUALIDADE.md](QUALIDADE.md).

### Verificação

Contra o build (`vite preview`, porta 5198): `jornadas` 39 de 39 sem erros de console; `paginas` 30 rotas e 160 endereços; `praia`, `galeria`, `falhas`, `acervo`, `bateira` (0,5 e 390x844), `final` (tecla 1280x720, 768x1024, 1920x1080; mouse 390x844), `navegadores`, `tela 20 1`, `painel`, `saida`, `compartilhar`, `passagem` areia e mar, `rota nav` (folga 4,69, zero choques), `auto` (662 s): sem erros do site. `auditoria`: 15 telas, estouro 0. Fps comparado com main lado a lado: igual.

## Rodada 10 (2026-12-15): tela inicial de cinema, segurar sem esperar, a cidade das propagandas e o mosaico dos nomes

Branch `rodada10-2026-12-15` (sai de main 72249fc). Pedido do Felipe, em cinco partes:

1. **Tela inicial sem obras.** Nada clicável nem nome de obra na praia da home: confundia. Ver [PRAIA.md](PRAIA.md).
2. **Luz de cinema e câmera viva.** `src/praia/filme.ts`: cena em FBO com MSAA, brilho, raios de luz da casa e do lampião (com risco de lente), aberração cromática, corte suave dos claros, vinheta e grão; sombra de nuvem andando na areia de dia. A câmera segue o mouse com mola amortecida (sem tranco) e muda de ângulo e de distância. Se o pós-processamento falhar, a cena desenha direto como antes.
3. **Segurar perto da obra.** O anel aparece na hora em que a pessoa aperta, já na chegada ("segure · a bateira está chegando na forma"), e vai carregando enquanto o barco ainda encosta. Alvo mais largo, carga mais rápida (1,2 s), soltar cedo só perde metade da carga. Medido: anel visível 0,1 s depois do aperto (antes 2,7 a 15,8 s); obra armada 4,3 a 5,0 s depois do aperto (antes 8,9 a 16,5 s).
4. **A cidade das propagandas.** `src/bateira/propaganda.ts`: onze painéis de LED em volta do telão, acendendo um a um na aurora, com marcas fictícias que fazem piada da especulação imobiliária, do ajuste fiscal, do sambaqui virando estacionamento, da reserva indígena virando condomínio, do caiçara expulso, do passeio de lancha e da Caixa d'Aço. Copy completa em [COPY.md](COPY.md).
5. **O mosaico dos nomes.** O nome escrito na areia vai para a nuvem (`api/nomes.js`, Upstash Redis) e volta com todos os outros: depois da onda, a câmera sobe e o nome da pessoa brilha em brasa no meio dos outros, que brilham como ardentia, em espiral. Aceite explícito no registro ("deixar meu nome na praia de todos"); sem aceite, o nome não sai do aparelho. Filtro de palavrões, limite de 6 por dia por aparelho, moderação por chave. Sem banco configurado, mostra os nomes que a própria pessoa deixou em outras noites. Ver [NOMES.md](NOMES.md).

### Verificação

Contra o build (`vite preview`, porta 5196): `jornadas` 39 de 39 sem erros de console; `paginas` 30 rotas e 160 endereços; `praia` (zero obras na home), `galeria`, `falhas`, `acervo`, `bateira` (0,5 e 390x844), `final` (tecla 1280x720, 768x1024, 1920x1080; mouse 390x844; o único erro é o 404 de `/api/nomes`, que não existe no preview), `navegadores` (o aviso do Firefox sobre o atributo 0 já existia), `tela 20 1`, `painel`, `saida`, `compartilhar`, `passagem` areia e mar, `rota nav` (folga 4,69, zero choques), `auto`: sem erros do site. `auditoria`: estouro 0. Mosaico contra o servidor de teste com Redis falso (`scripts/testes/servenomes.mjs` com 400 nomes): "seu nome, entre 402 nomes nesta praia", o nome próprio no centro, o cartão vem depois, zero erros. API: palavrão recusado, nome com acento aceito, chave certa oculta e errada recebe 403. Fps da home lado a lado com main: dentro do ruído da máquina (desktop 1440x900@2 e celular 390x844@3).

### Para o Felipe

Banco ligado em 2026-12-16 e verificado em produção ([NOMES.md](NOMES.md)). Revisar as piadas dos painéis em [COPY.md](COPY.md).

## Rodada 11 (2026-12-16): a obra na noite, a tela de título, a cerração e o segurar

Pedido do Felipe: HUD da obra mais limpo e intuitivo; a tela inicial da Bateira tinha uma tarja preta embaixo que cortava a cena; melhorar o índice (Obras) e a obra inteira; o segurar às vezes travava na metade; a obra da cerração parecia flutuar e não névoa; o facho do farol estava ao contrário.

Referências estudadas: etiquetas de museu (hierarquia de texto do [Canadian Museum for Human Rights](https://id.humanrights.ca/graphic-standards-for-exhibits/text-hierarchy-and-readability), [Te Papa](https://dls.tepapa.govt.nz/_pages/principles/digital-labels), [guia de etiquetas do MGNSW](https://mgnsw.org.au/wp-content/uploads/2025/05/Exhibition-Labelling.pdf)), sites imersivos do [Awwwards](https://www.awwwards.com/websites/immersive/), luz volumétrica barata ([Qt](https://www.qt.io/blog/2016/03/24/poor-mans-volumetric-light), [Unreal](https://docs.unrealengine.com/udk/Three/VolumetricLightbeamTutorial.html)).

Feito:
- **Segurar:** a carga perto da forma não depende mais do cursor sobre ela (o enquadramento já é da câmera) e não para em 40%; cerca de 1 s para armar; armado antes da chegada, o lance fica guardado e a bateira apressa; cheio e segurando, sai em 1 s; soltar cedo cai devagar; a obra seguinte abre mesmo com a anterior se apagando; no toque, dedo que escorrega continua segurando. Medido: anel parado 0,00 s em todos os cenários (antes 2,5 s em 0,41).
- **Cartela:** à esquerda no computador, embaixo no celular: hora e posição (4 / 10), título em duas linhas, série e ano, a frase de chegada em itálico, descrição curta, botão "Ver a obra inteira". Embaixo no centro, "segure para seguir" com uma linha que enche. Hora, rádio, balança e horas somem enquanto a obra está na tela.
- **Tela de título:** sem tarjas pretas, véus de gradiente, links de baixo com pontos.
- **Índice:** translúcido sobre a noite; capas inteiras clicáveis; "remar até lá".
- **Obra inteira:** fundo com a luz da própria obra (pôster desfocado), ficha organizada, "Remar até ela", anterior e próxima (setas).
- **Cerração:** céu sem estrelas e mais denso; véus de névoa na frente e atrás; névoa rasteira; a obra nunca limpa por inteiro e esfiapa nas bordas; sem moldura do pós. Facho do farol: cone fino na lente e largo longe, poeira, acende a névoa por onde passa; a lente pisca quando o facho passa pela câmera.

Verificado (preview local, 5196): bateria inteira sem erros (jornadas 39/39 com inglês, páginas 30 rotas, praia, galeria, falhas, acervo, Bateira 0,5 e 390x844, final, auditoria, navegadores, tela, painel, saída, passagem, rota, auto), segurar no mouse e no toque (`hold.cjs`, `toque.cjs`), cerração no computador e no celular a 60 fps.

Custo: na cerração o quadro ficou cerca de 10% mais caro que em `main` (médias de 39 a 43 ms contra 36 a 39 ms na máquina carregada); a resolução dinâmica absorve.

Ficou como estava: uma linha verde diagonal perto do farol durante a pega já existia em `main`.

Arrumação antes de publicar (2026-12-17, a pedido do Felipe: documentação, boas práticas, testagem completa): retomada reescrita com a tabela de tags, histórico em `docs/historico/`, índice do README por assunto, backlog atual em FUTURE_IMPROVEMENTS; `npm run tipos`, `npm run testes`, `npm run testes:rapidos` (`scripts/testes/bateria.sh`, com resumo e código de saída) e o teste `segurar.cjs`; Vite 8.4.4 com `npm audit` zerado; travessões retirados do `/penumbra`. Bateria inteira de novo sobre o build com o Vite novo: `BATERIA OK (23 testes)`, com a máquina carregada (carga média de 10 a 19; a passagem para o mar levou 22 s para navegar, contra 2 s antes, sem erro).

