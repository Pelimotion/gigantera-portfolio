# COPY: todo o texto do site, para revisão

Levantamento de 2026-12-07 (rodada 7), atualizado em 2026-12-08 (rodada 8: falas de Itajaí, o fim na areia, nomes novos de obras). Cada texto vem com **onde** aparece, **quando** e **por quê** está ali. A tradução inglesa aparece ao lado quando existe. Os textos longos (bio, declaração, fichas) estão inteiros.

Para mudar um texto, o arquivo de origem está no título de cada seção. Duas fontes alimentam várias telas ao mesmo tempo:
- [src/data/textos.json](../src/data/textos.json): tagline, bios, declaração, processo e trajetória. Vai para Sobre, Imprensa, Bateira (Sobre) e o PDF.
- [src/data/acervo.json](../src/data/acervo.json): as fichas das obras. Vão para a galeria, a Bateira, as páginas de obra e o PDF.

---

## 0. Pontos para decidir na revisão

Achados do levantamento. Nada disso foi mudado sem você.

1. **Ano do disco.** O estojo de CD da galeria diz "PELIMOTION // GIGANTERA (2024)" e "ÁLBUM GIGANTERA (2024)". A trajetória (textos.json) diz "2026, Gigantera, 17 faixas". Qual vale?
2. **Placa das imagens na galeria.** A placa 3D de uma obra still diz "IMPRESSO GICLÉE EM VIDRO". Isso afirma um suporte físico que as fichas não registram. Pela regra das fichas (nada inventado), sugiro "IMAGEM DIGITAL" ou a técnica da ficha.
3. **Fichas que soam físicas.** Algumas descrições falam de material como se fosse objeto real: "fundida em liga metálica prateada" (Espinhaço), "fundidas em aço inoxidável e prata bruta" (Giant Mullets), "Monitor de fósforo com tubo de raios catódicos" (Registro Catódico). A técnica diz "vídeo digital". Se a intenção é descrever a imagem, vale um "em imagem de" ou "simulação de" para não parecer peça física.
4. **Duas vozes.** A praia e a Bateira falam baixo, em português caiçara, frases curtas. A galeria (imprensa, CD, ficha aberta) fala em CAIXA ALTA de painel técnico ("[BIOGRAFIA EM 3ª PESSOA]", "BAIXAR ARQUIVO ↓", "AUDIO CHAMBER // SALA DE ESCUTA", "00. ESTAÇÃO DE ÁUDIO POV // JEWEL CASE"). Pode ser escolha (o arquivo frio contra a praia quente), mas hoje parece só herança. Decidir.
5. **Galeria no compartilhamento.** O meta da galeria ainda vende "Vitrines tridimensionais", "Pavilhão imersivo" e "escultura biomecânica". A praia e a nova abertura dizem "rancho de pesca, de tábua". O texto de compartilhar a galeria pode acompanhar o rancho.
6. **Inglês misturado na interface em português.** "Now Playing" (cabeçalho da galeria), "Artist Statement" (imprensa), "Story 9:16 / Post 4:5" (registro). Os dois últimos são nomes de formato que todo mundo usa; o primeiro pode ser "Tocando".
7. **"TOCA.HUB"** aparece na biografia da galeria. Confirmar se é o nome certo (a trajetória diz "TOCA, Circuito de Ateliês do Centro").
8. **A frase do fim muda com a noite.** "Escala vence. O resto é o que sobra." (se a cidade ficou acesa) ou "...o que arde." (se apagou). A primeira é a última frase da sua declaração. Confirmar que as duas leituras estão certas.
9. **Erro de digitação de origem**: a faixa "track-09-talking-peoplr" (nome de arquivo; o título exibido vem do catálogo de faixas, conferir lá).

---

## 1. Praia (a entrada do site, `/` e `/en/`)

Fonte: [index.html](../index.html), [en/index.html](../en/index.html), [src/praia/main.ts](../src/praia/main.ts).

A praia é a porta: uma tela, duas formas de ver as mesmas obras. Todo texto ali é curto porque a imagem (a maré, o rancho, a bateira) já explica.

| Texto (PT) | EN | Onde e quando | Por quê |
|---|---|---|---|
| Gigantera | Gigantera | Topo, sempre | Nome do projeto |
| Memória caiçara em atrito com máquina e som sintético. | Caiçara memory in friction with machine and synthetic sound. | Logo abaixo do nome | A tagline: diz o assunto antes de qualquer clique |
| Andar livre | Walk freely | Porta da areia (esquerda), linha pequena em itálico acima do nome | O **modo** vem antes do nome: a pessoa escolhe como quer ver, não um título |
| Galeria | Gallery | Porta da areia, nome grande | |
| Um rancho de pesca, de tábua, com as obras lá dentro. Você escolhe o caminho e o tempo. | A wooden fishing shack with the works inside. You choose the path and the pace. | Porta da areia, aparece ao passar o mouse ou focar | Diz o que tem do outro lado e quanto controle a pessoa tem |
| Entrar na galeria · sem roteiro | Enter the gallery · no script | Pílula da porta da areia, com a medida ao lado | Ação única e o que esperar |
| Ser levado | Be carried | Porta do mar (direita), o modo | O par de "Andar livre" |
| Bateira | Bateira | Porta do mar, nome grande | Nome próprio, não se traduz |
| As mesmas obras, numa noite de pesca guiada, como um filme que você conduz. | The same works, on a guided night of fishing, like a film you steer. | Porta do mar, ao passar o mouse | Diz que são as mesmas obras (ninguém perde nada escolhendo um lado) |
| Sair para o mar · 10 min, com som | Go out to sea · 10 min, with sound | Pílula da porta do mar | Ação, duração e aviso de som |
| ← → escolhe, Enter entra | ← → to choose, Enter to go in | Rodapé, só no computador, depois de alguns segundos | Ensina o teclado sem tutorial |
| Voltar à noite de onde parou, 21h | Back to the night where you left it, 9 pm | Rodapé, no lugar da dica, quando a pessoa já saiu da Bateira no meio | Retomar sem procurar |
| *título da obra* + "ver na galeria" | *title* + "see in the gallery" | Legenda que segue o cursor sobre uma obra pendurada no rancho | Cada obra da praia é um atalho |
| *título da obra* + "ver do mar, na Bateira" | "see from the sea, in Bateira" | Mesma legenda, sobre uma obra da rede no mar | |
| Obras · Sobre · Imprensa · English | Works · About · Press kit · Português | Rodapé, sempre | Caminhos sem experiência 3D (acessível, rápido, para curadoria) |

Textos invisíveis (leitores de tela e compartilhamento):

| Texto | Onde | Por quê |
|---|---|---|
| Duas formas de ver as mesmas obras / Two ways to see the same works | Rótulo da área das portas | Leitor de tela entende a escolha |
| Outros caminhos / Other paths | Rótulo do rodapé | |
| GIGANTERA // Felipe Conceição | Aba do navegador e título de compartilhamento | |
| Videoarte, escultura e som de Felipe Conceição. A maré separa duas formas de ver as mesmas obras: andar pela galeria, na areia, ou sair de bateira numa noite de pesca. | Descrição no Google e no card de link (PT) | Resume o site em uma frase |
| Video art, sculpture and sound by Felipe Conceição. The tide parts two ways of seeing the same works: walk the gallery on the sand, or take a small boat out for a night of fishing. | Idem, EN | |
| Um rancho de pesca de tábua na areia, com luz branca escapando pelas frestas e as obras por dentro, e uma bateira com lamparina no mar escuro, ao lado de uma rede com as mesmas obras | Descrição da imagem de compartilhamento (PT; existe a versão EN) | Acessibilidade da imagem do card |

---

## 2. Passagens (praia para galeria, praia para Bateira) e a abertura do rancho

Fonte: [public/passagem.js](../public/passagem.js), [public/rancho.js](../public/rancho.js).

**Sem texto, de propósito.** A travessia é só imagem: as tábuas fecham (galeria) ou a noite cai e fica a lamparina (Bateira). A abertura nova da galeria (o rancho por dentro que é caiado até virar a sala branca) também não tem palavra. Toque, Enter ou Esc só aceleram. Com "movimento reduzido" ligado no aparelho, nada disso aparece.

---

## 3. Galeria (`/galeria/`)

Fonte: componentes em [src/components/](../src/components/). A galeria é só em português (a página de obras em inglês avisa "Interface in Portuguese").

### 3.1 Cartão de entrada
[IntroSequence.tsx](../src/components/ui/IntroSequence.tsx). Aparece por cima da sala assim que o rancho se abre e fica até a pessoa agir. Quem chega por link de obra não vê.

| Texto | Quando | Por quê |
|---|---|---|
| Andar livre, na areia | Linha do modo | Mesmo vocabulário da porta da praia |
| Galeria | Nome | |
| As obras de pé, num espaço aberto. Você escolhe o caminho e o tempo. | Sempre | Promessa do modo |
| W A S D e o mouse · andar e olhar em volta | Computador | Só os dois gestos que importam; o resto mora na Ajuda |
| E ou clique · abrir a obra, com som | Computador | |
| Arraste o dedo · à esquerda anda, à direita olha | Celular | |
| Toque numa obra · para abrir, com som | Celular | |
| Entrar na galeria [Enter] | Pílula principal | Ação única |
| Ver em lista [L] | Pílula secundária | Quem não quer andar em 3D |
| Prefere ser levado? Bateira, noite guiada de 10 min | Rodapé do cartão | Ponte para o outro modo |

### 3.2 Cabeçalho e barra de baixo
[GalleryHeader.tsx](../src/components/layout/GalleryHeader.tsx), [MinimalBottomBar.tsx](../src/components/layout/MinimalBottomBar.tsx), [MobileBottomDock.tsx](../src/components/layout/MobileBottomDock.tsx).

| Texto | Onde e quando | Por quê |
|---|---|---|
| ← Praia (dica: "Voltar à praia, a entrada do site") | Cabeçalho, sempre | Saída para a entrada |
| Galeria clara / Galeria escura (T) | Botão de tema | |
| TOCANDO: *faixa* / PAUSADO: *faixa* · "Now Playing" | Cabeçalho, quando o disco toca | Mostra o som em curso (ver ponto 6) |
| Faixa em reprodução · Toque para abrir o CD / Música pausada · Toque para abrir o CD | Dica do botão de música | |
| As mesmas obras, do mar: uma noite de pesca guiada, 10 min | Dica do link da Bateira | |
| Biografia e contato | Dica do botão de bio | |
| W A S D andar · mouse olha · E abre a obra | Barra de baixo, computador | Lembrete permanente e discreto |
| Salas: Espinhaço, Santuário, Território, Tetrápode (teclas 1 a 5) | Barra de baixo | Pular de sala |
| Lista / Voltar à galeria (L) | Barra de baixo | |
| Ajuda (? ou H) | Barra de baixo | |
| Entrar · Galeria · Lista · Ver a obra · Ouvir · Disco · Ajuda · "Entrada, som" · VÍDEO · INTERATIVO | Barra do celular | Rótulos curtos para o polegar |
| Obra anterior / Próxima obra / Fechar lista | Celular, rótulos de acessibilidade | |
| Performance ajustada para Médio · Taxa reduzida: recomendamos Médio / Baixo | Aviso que surge quando a sala fica lenta | Explica a troca de qualidade em vez de esconder |

### 3.3 Placas das obras (texto dentro da sala 3D)
[GalleryScene3D.tsx](../src/components/canvas/GalleryScene3D.tsx). Desenhadas na placa ao lado de cada obra.

| Texto | Por quê |
|---|---|
| *TÍTULO* | |
| *ano* · VITRINE CINÉTICA // LOOP (vídeo) · OBRA INTERATIVA // INSTALAÇÃO (interativa) · IMPRESSO GICLÉE EM VIDRO (imagem) | Tipo da obra (ver ponto 2) |
| PELIMOTION // *SÉRIE* | Série |
| PLM-*número* | Número de catálogo |
| [E] INSPECIONAR / [E] ENTRAR | Gesto para abrir |
| 00. ESTAÇÃO DE ÁUDIO POV // JEWEL CASE · FELIPE CONCEIÇÃO // ÁLBUM AUTORAL COM 17 FAIXAS ORIGINAIS · ESTOJO FÍSICO DE CD 3D INTERATIVO · FOLHEIE AS FAIXAS COM O MOUSE · [E] / [CLIQUE] PEGAR CD EM PRIMEIRA PESSOA | Placa do disco |

### 3.4 Obra aberta (modo cinema)
[CinemaView.tsx](../src/components/modal/CinemaView.tsx). Abre ao apertar E ou tocar numa obra.

| Texto | Por quê |
|---|---|
| Voltar à sala | Saída (E ou Esc) |
| Ficha / Esconder ficha / RECOLHER (I) | Mostra a ficha da obra (texto da seção 7) |
| TÉCNICA: · DIMENSÕES / DURAÇÃO: · MASTER: | Rótulos da ficha |
| ÁUDIO · Tocar / Pausar (Espaço) · ZOOM · Lupa ligada (R) | Controles |
| Ver do mar, na Bateira | Leva para a mesma obra na noite |
| Prancheta anterior / Próxima prancheta (← → / A D) | Navegação entre obras |

### 3.5 Ajuda
[ControlsGuideModal.tsx](../src/components/modal/ControlsGuideModal.tsx). Abre com ? ou H, ou o botão Ajuda.

| Texto | Por quê |
|---|---|
| Ajuda · Na sala · Com a obra aberta · Ajustes | Títulos das partes |
| Mouse, W A S D ou setas, E ou clique, Esc · Arraste, Arraste à esquerda, Arraste à direita, Toque no chão, Toque na obra, Deslize, Pinça, Dois toques, Rolagem | Gestos (computador ou celular) |
| obra anterior, próxima · lupa · mostrar ou esconder a ficha | Gestos com a obra aberta |
| Olhar movendo o celular (sim/não) · Incline o celular para olhar em volta. · O navegador não deu acesso ao movimento. Arraste para olhar. | Giroscópio |
| Qualidade da imagem · Se a imagem engasgar, escolha leve. · Tema da galeria | Ajustes |
| Prefere ser levado? Bateira, noite guiada ↗ | Ponte para a Bateira |

### 3.6 Lista de obras
[ArchiveIndex.tsx](../src/components/layout/ArchiveIndex.tsx). Tecla L, ou "Ver em lista".

Obras em lista · a galeria sem andar · Todas / Vídeos / Imagens / Interativa / Som · Clique numa obra para abrir (toque, no celular) · O disco, 17 faixas · síntese modular e eletrônica · Escolha uma faixa para ouvir · Voltar à galeria.

### 3.7 O disco (estojo de CD)
[CDJewelCasePOV.tsx](../src/components/audio/CDJewelCasePOV.tsx), [FloatingMiniPlayer.tsx](../src/components/ui/FloatingMiniPlayer.tsx), [DJFilterKnob.tsx](../src/components/ui/DJFilterKnob.tsx). Ao pegar o CD na sala.

AUDIO CHAMBER // SALA DE ESCUTA · 17 FAIXAS AUTORAIS · ÁLBUM GIGANTERA (2024) · PELIMOTION // GIGANTERA (2024) · CAPA FRONTAL DO ÁLBUM · CONTRACAPA · 17 FAIXAS · VER CAPA / VER CONTRACAPA / VER FAIXAS · FAIXAS (17) ▾ / OCULTAR FAIXAS ▴ · CLIQUE NA FAIXA P/ TOCAR · CLIQUE NO CD OU [F] P/ VER CAPA · CLIQUE NO CD OU [F] P/ VER CONTRACAPA E FAIXAS · GUARDAR · NAVEGAR. Mini player: TRILHA: · VER CD · Mutar/Desmutar som (M). Filtro: DJ · FILTRO · BYPASS // FLAT.

(Ver pontos 1 e 4.)

### 3.8 Biografia e contato
[ArtistBioModal.tsx](../src/components/modal/ArtistBioModal.tsx). Botão de bio no cabeçalho.

Gigantera · [ATELIÊ & PIPELINE] · [TRANSMISSÃO DIRETA] · Escultura digital e fotogrametria mineral · Cinética e simulação estocástica de partículas · Síntese de música eletrônica e dispersão acústica · TOCA.HUB · INSTAGRAM · PELIMOTION · OBRAS E FICHAS · felipe@pelimotion.art (botão copia o e-mail). Os textos de bio vêm de textos.json (seção 6).

### 3.9 Imprensa (`/galeria/?view=media`)
[MediaKitView.tsx](../src/components/layout/MediaKitView.tsx). Link "Imprensa" do rodapé da praia. Para galeristas, curadores, editais e imprensa.

| Texto | Por quê |
|---|---|
| GIGANTERA // IMPRENSA & ACERVO · Material de Imprensa & Acervo · galeristas, curadores, editais e imprensa | Cabeçalho, diz para quem é |
| TEXTOS CANÔNICOS & PRESS KIT · OBRAS COMPLETAS & MASTERS · FOTOS, IDENTIDADE VISUAL E DOCUMENTOS | Abas |
| [TAGLINE INSTITUCIONAL // 1 LINHA] + "Uso: bio de Instagram, assinatura de e-mail e abertura de dossiês" | Tagline com instrução de uso |
| [BIOGRAFIA EM 3ª PESSOA] · [CONCEITO EM 1ª PESSOA] · [PROCESSO & MATERIAIS] · [CRONOLOGIA & TRAJETÓRIA] · [CRÉDITO P/ EDITAL & CATÁLOGO] · [DOWNLOADS DE ARQUIVOS OFICIAIS] | Rótulos dos blocos de texto (conteúdo na seção 6) |
| Biografia do Artista · Artist Statement · Nota de Processo · Currículo do Artista | Títulos |
| PORTFÓLIO PDF ↓ · PORTFOLIO PDF (EN) ↓ · PASTA COMPLETA NO DRIVE ↗ · DRIVE MASTER ↗ · PEDIR MASTER · BAIXAR ARQUIVO ↓ · BAIXAR ARQUIVO WEB ↓ · BAIXAR CARTAZ ↓ · BAIXANDO... | Botões |
| Masters 4K ProRes e TIFFs 300 DPI · FORMATO MASTER: · ESPAÇO DE COR: · EXTENSÃO: · Rec.709 · Otimizado | Dados técnicos |
| TODAS · VÍDEOS · STILLS · TEMPO REAL · ÁUDIO · IMAGEM · VÍDEO LOOP | Filtros |
| Buscar obra pelo título... · [NENHUMA OBRA DISPONÍVEL NO MEDIA KIT PARA ESTA SELEÇÃO] | Busca e vazio |

### 3.10 Compartilhamento da galeria
[galeria/index.html](../galeria/index.html).

- Título da aba: **Galeria // GIGANTERA // Felipe Conceição**
- Descrição: "Portfólio e arquivo de arte imersivo por Felipe Conceição. Vitrines tridimensionais com videoarte cinética, escultura biomecânica em WebGL e síntese de áudio autoral."
- Twitter: "Pavilhão imersivo por Felipe Conceição. Vitrines virtuais suspensas com videoarte, escultura biomecânica sonora em WebGL e síntese de áudio modular."
- Dados estruturados: "Pavilhão arquitetural imersivo com videoarte, escultura computacional em WebGL e síntese de áudio modular autoral."

(Ver ponto 5.)

---

## 4. Bateira (`/bateira/`, EN com `?lang=en`)

Fonte: [src/bateira/roteiro.ts](../src/bateira/roteiro.ts) (falas), [src/bateira/interface.ts](../src/bateira/interface.ts) (tela), [src/bateira/idioma.ts](../src/bateira/idioma.ts) (todas as traduções).

Quatro vozes, cada uma com seu desenho na tela:
- **noite**: legenda de filme, embaixo. Quem conta, em fala caiçara de Itajaí e Balneário (ó, tás vendo, tu acendesse).
- **vigia**: o grito do vigia da pedra (o apupo, "úúúú!"), quando uma obra está perto.
- **rádio**: VHF da barra, canal 16, em minúsculas e sem emoção. Quem administra.
- **guia**: instrução curta, com "·" separando gesto e efeito. Só aparece quando faz falta.

### 4.1 Compartilhamento
- Título: **BATEIRA, uma noite de pesca // Gigantera**
- Descrição: "Bateira, uma noite de pesca entre as obras de Gigantera. Uma lamparina, uma tarrafa, lua nova: acenda para procurar, solte para lançar, apague para ver o mar. Por Felipe Conceição."
- Sem JavaScript: "A Bateira precisa de JavaScript."

### 4.2 Abertura (tela de título)
Aparece ao entrar, sobre o mar escuro, enquanto a noite carrega.

| PT | EN | Por quê |
|---|---|---|
| ← Praia · English / Português | ← Beach | Saída e idioma, no alto |
| Felipe Conceição apresenta | Felipe Conceição presents | Crédito de filme |
| Ser levado | Be carried | O modo, igual à praia |
| Bateira (escrito no mar) | | O nome é imagem, não texto |
| Uma noite de pesca entre as obras. Sem tocar em nada, ela segue sozinha. | A night of fishing among the works. Touch nothing and it goes on by itself. | Tira o medo de "jogo" |
| Sair para o mar · 10 min, com som [Enter] | Go out to sea · 10 min, with sound | Ação única |
| Continuar das 21h | Continue from 9 pm | Só se a pessoa já esteve aqui |
| Remar até *obra* | Row to *work* | Só se chegou por link de obra |
| Obras · Como se pesca · Sobre | Works · How to fish · About | Antes de sair (rodapé) |
| Carregando | Loading | Barra de carga, para leitor de tela |

### 4.3 Epígrafe
Logo depois de "Sair para o mar", sozinha na tela:

> Lua nova, ó. O mar tá cheio de uma luz que só aparece pra quem apaga a sua.
> *New moon, see. The sea is full of a light that only shows itself to those who put out their own.*

Por quê: é a regra da noite inteira (apagar para ver) dita como fala, não como instrução.

### 4.4 Na água (sempre presentes)
| PT | EN | Onde | Por quê |
|---|---|---|---|
| 18h *Ave-Maria* (hora e nome do lugar) | 6 pm *Angelus* | Alto à esquerda | Onde se está na noite |
| mar, uma barra, cidade | sea, a bar, city | Barra embaixo | A luz muda de dono: quanto mais se acende, mais a cidade brilha |
| som [M] · pausa [Esc] | sound · pause | Alto à direita | |
| *número* *faixa*, *bpm* bpm | | Aviso curto ao passar por uma boia de sino | Cada boia toca uma faixa do disco |

### 4.5 Guias e avisos da pesca
| PT | EN | Quando |
|---|---|---|
| segure para acender · solte para seguir no escuro | hold to light the lamp · release to move on in the dark | 18h, primeira instrução |
| segure a luz sobre a forma | hold the light over the shape | Perto de uma obra |
| solte para lançar a tarrafa | release to cast the net | Luz em cima da forma |
| caiu curta · segure até a malha abrir | fell short · hold until the mesh opens | Soltou cedo demais |
| as boias de sino guardam o som · passe perto | the bell buoys hold the sound · pass close by | 20h |
| Tás vendo? Espantou. Apaga e espera. | See that? You scared it off. Put the lamp out and wait. | 4h, se acender perto do Espinhaço |
| segure para apagar e seguir | hold to put out the lamp and move on | Ficha da obra pescada |

### 4.6 As horas da noite
Cada hora é um lugar do mar. As falas aparecem na ordem, ao longo do trecho. O **vigia** grita quando a obra do lugar está perto; a **chegada** é a frase que acompanha a obra quando ela vem na malha (vem da ficha da obra, campo `mar.fala`; a do lugar só vale se a obra não tiver a sua).

**18h, Ave-Maria (Angelus).** Lugar: a vela. Faixa: Calmaria.
| Voz | PT | EN |
|---|---|---|
| noite | Ó, seis da tarde. Quem é da praia vai pra casa. Quem é do mar se apronta. | Look, six in the evening. Beach folk head home. Sea folk get ready. |
| guia | segure para acender · solte para seguir no escuro | hold to light the lamp · release to move on in the dark |
| noite | Hoje o mar tá de ardentia, tás vendo? Mexeu, ele acende. | The sea's got ardentia tonight, see? Stir it and it lights up. |
| noite | Terral, mar de almirante. Aproveita, que amanhã vem uma lestada aí. | Land breeze, sea flat as a table. Make the most of it, there's an easterly coming tomorrow. |
| rádio | canal dezesseis. bateira sem luz saindo da Praia Central. identifique-se. | channel sixteen. unlit boat leaving Praia Central. identify yourself. |
| vigia | úúúú! Ó o peixe por fora, rapaz! | úúúú! Fish out on the sea side, man! |
| chegada | Debaixo de luz, toda vela vira tela. | Under light, every sail becomes a screen. |

**19h, Pedra (Rock).** Faixa: Un Disney.
| Voz | PT | EN |
|---|---|---|
| noite | Tu acendesse, o mar pagou. Ó lá na costa, ó. | You lit up, the sea paid for it. Look over at the coast. |
| noite | Inventaram pedra de quatro perna pra segurar o mar. Tás tolo? | They invented four-legged rocks to hold back the sea. Can you believe it? |
| noite | De dia parece bicho. De noite é, ó. | By day they look like animals. By night they are, see. |
| noite | Ó, cambou o vento. Era terral, virou nordeste. Entendesse? | See, the wind swung round. It was a land breeze, now it is a northeaster. Get it? |
| vigia | úúúú! A manta encostou na pedra, ó lá! | úúúú! The shoal's up against the rock, over there! |
| chegada (do lugar) | Pedra também segura imagem. | Rock holds images too. |

**20h, Cais (Quay).** Faixa: Notalgia.
| Voz | PT | EN |
|---|---|---|
| noite | Lá no porto é caixa em cima de caixa, e nada tem dono. Ninguém sabe de quem é, ó. | Down at the port it's box on top of box, and none of it has an owner. Nobody knows whose it is. |
| noite | Meu cunhado embarcou na traineira. Volta de dois em dois mês, com dinheiro e sem conversa. | My brother-in-law shipped out on a purse seiner. He comes home every two months, with money and no stories. |
| guia | as boias de sino guardam o som · passe perto | the bell buoys hold the sound · pass close by |
| rádio | movimento no canal do porto. acenda o que tiver. | movement in the port channel. light whatever you have. |
| vigia | úúúú! Entrou pra dentro do cais, rapaz! | úúúú! It went right inside the quay, man! |
| chegada (do lugar) | Ninguém declarou essa carga. | Nobody declared this cargo. |

**21h, Cerração (Sea fog).** Faixa: Fisherman.
| Voz | PT | EN |
|---|---|---|
| noite | Cerração, ó. É o mar falando baixinho. | Sea fog, see. That's the sea speaking softly. |
| noite | A luz bate na água do ar e volta na cara. Quem fica cego é quem acende, tás vendo? | The light hits the water in the air and comes back in your face. The one who lights is the one who goes blind, see? |
| rádio | visibilidade zero. varredura ligada. nenhum movimento se perde. | zero visibility. scan on. no movement is lost. |
| vigia | úúúú! Daqui não se enxerga nada! Vai de ouvido, homi! | úúúú! Can't see a thing from here! Go by ear, man! |
| chegada | Aqui a imagem não tem parede. Fica no ar. | Here the image has no wall. It stays in the air. |

**22h, Procissão (Procession).** Faixa: Apenas.
| Voz | PT | EN |
|---|---|---|
| noite | Dia de Navegantes cada barco leva a sua vela. Nenhuma precisa de ser vista de longe. | On Navegantes day every boat carries its own candle. None of them needs to be seen from afar. |
| noite | Pedi pra santa bom tempo e peixe na rede. Bom tempo ela deu. | I asked the saint for good weather and fish in the net. Good weather, she gave. |
| rádio | trezentas luzes na barra. todas registradas. | three hundred lights at the harbor mouth. all of them logged. |
| vigia | úúúú! Tá no meio das velas, ó! | úúúú! It's in among the candles, look! |
| chegada (do lugar) | Quem acende está pedindo alguma coisa. | Whoever lights one is asking for something. |

**23h, Rede estendida (Hung net).** Faixa: Sob Nome.
| Voz | PT | EN |
|---|---|---|
| noite | Credo, rede secando no escuro parece gente em pé. | Lord, nets drying in the dark look like people standing. |
| noite | Tarrafa se faz malha por malha, pra durar mais que a mão de quem fez. | A cast net is made mesh by mesh, to outlast the hand that made it. |
| noite | O pano fica com o jeito do que passou por ele. | Cloth keeps the shape of whatever passed through it. |
| noite | E o pombeiro paga o peixe pelo preço da isca. Tás tolo? | And the middleman pays for the fish what you would pay for bait. Can you believe it? |
| vigia | úúúú! Na beira, lá nas estaca! | úúúú! Close in, over by the stakes! |
| chegada (do lugar) | Veio na malha. | It came in the mesh. |

**0h, Casco (Hull).** Faixa: Giant Mullets.
| Voz | PT | EN |
|---|---|---|
| rádio | barco industrial em manobra. pequenos, saiam da frente. | industrial vessel maneuvering. small boats, clear the way. |
| noite | Ninguém sabe o nome do dono. Mas tem parente nos dois barco, isso tem. | Nobody knows the owner's name. But there's family on both boats, that there is. |
| noite | Eles também pescam com luz, ó. Só que a deles não apaga nunca. | They fish with light too, see. Only theirs never goes out. |
| noite | A gente na pomboca, eles no cilibrim. Quem vê o cardume primeiro, leva. | We have a kerosene lamp, they have searchlights. Whoever sees the shoal first takes it. |
| vigia | úúúú! Isso aí não é pedra não, abre, abre! | úúúú! That's no rock, steer off, steer off! |
| chegada (do lugar) | No aço, tudo parece maior do que é. | On steel, everything looks bigger than it is. |

**1h, Torre (Tower).** Faixa: Danse.
| Voz | PT | EN |
|---|---|---|
| noite | Ó as janela lá. Cada uma já foi um peixe de luz. | Look at those windows. Each one was once a fish of light. |
| rádio | sua luz foi incorporada. obrigado. | your light has been incorporated. thank you. |
| noite | Escala é isso, ó: muita coisinha pequena obrigada a brilhar junto. | That's scale, see: lots of little things forced to shine together. |
| noite | Aquele ali botaram o nome de Rancho. Rancho mesmo, só tinha o do meu avô. | That one they named Rancho. The only real rancho was my grandfather's. |
| vigia | úúúú! Na beira, ali onde era praia! | úúúú! Close in, right where the beach used to be! |
| chegada | De longe é uma imagem. De perto é gente pagando aluguel. | From afar it is an image. Up close it is people paying rent. |

**2h, Lanço (The cast).** Faixa: Techno 1.
| Voz | PT | EN |
|---|---|---|
| noite | Isso aí é vento sul, nego. Vai dá tainha! | That's a south wind, mate. There'll be mullet! |
| noite | Escuta. Chuva sem nuvem, ó: é peixe! | Listen. Rain without a cloud, see: it's fish! |
| noite | O vigia ficava lá na pedra sem acender nada, e enxergava a manta pelo clarão. | The lookout stayed up on the rock lighting nothing, and spotted the shoal by its glow. |
| noite | De dia os chineli de jet ski espantam a manta. De noite ela é nossa. | By day the jet ski show-offs scare the shoal away. By night it is ours. |
| vigia | úúúú! Tainha! Ó a tainha pulando por fora! | úúúú! Mullet! Look at the mullet jumping out there! |
| chegada | Um segundo fora da água e já virou imagem. | One second out of the water and it is already an image. |

**3h, Chiado (Static).** Faixa: Assuviu.
| Voz | PT | EN |
|---|---|---|
| noite | O mar vai devolvendo, aparelho por aparelho. | The sea keeps giving them back, set after set. |
| rádio | (chiado) | (static) |
| noite | Dentro de cada tubo tem um Itajaí-Açu doido pra correr. | Inside every tube there's an Itajaí-Açu river itching to run. |
| noite | Vai cair um cacau, ó. Deixa de bobiça e recolhe a tralha. | A downpour's coming, see. Quit fooling around and haul in the gear. |
| vigia | úúúú! Na beira! Isso brilha mas não nada, ó! | úúúú! Close in! It shines but it doesn't swim, look! |
| chegada (do lugar) | O vidro guarda o que passa por ele. | Glass keeps what passes through it. |

**4h, Espinhaço (Backbone).** Faixa: Tranca. Sem obra para pescar: a escultura passa por baixo da bateira.
| Voz | PT | EN |
|---|---|---|
| noite | Agora não acende nada, hein. Nem tarrafa. | Now don't light anything, okay. And no net. |
| noite | Ela passa por baixo. Sempre passou, desde os antigo. | It passes underneath. It always has, since the old folks' time. |
| noite | Ninguém filmou. Por isso que continua inteira. | Nobody filmed it. That's why it's still whole. |

**5h, Arrastão (Beach seine).** Faixa: Automar. O fim: ver 4.8.
| Voz | PT | EN |
|---|---|---|
| rádio | bom dia. a cidade agradece a sua luz. | good morning. the city thanks you for your light. |

### 4.7 Ficha da obra na água e obra aberta
Quando a obra vem na malha, sobe uma ficha pequena; "ver a obra inteira" abre o vídeo grande.

| PT | EN | Por quê |
|---|---|---|
| *TÍTULO* · *série, ano. duração* · *descrição da ficha* | | O essencial, sem sair da noite |
| ver a obra inteira, com som [E] (ou "ver a obra inteira", se for imagem ou não tiver som) | see the whole work, with sound | |
| segure para apagar e seguir | hold to put out the lamp and move on | Como voltar a navegar |
| Na obra aberta: série, ano · título · título em inglês (se houver) · descrição · nota curatorial · Técnica · Formato | Medium · Format | A ficha completa (seção 7) |
| ver esta obra da areia, na galeria · ficha da obra | see this work from the sand, in the gallery · work details | Ponte para os outros modos |

### 4.8 O fim: o arrastão na areia, a espinha no céu, o nome
Refeito na rodada 8 (glossário e fontes em [FALA_CAICARA.md](FALA_CAICARA.md)). Seca a pomboca às 5h, a bateira vai a remo até a areia e a companha está no arrastão. A companha é feita da mesma ardentia do mar: só aparece no escuro. A rede vem quase vazia; a luz que a noite gastou sobe do copo e vira uma constelação com a forma da espinha da tainha (o Espinhaço). Clareia, a companha some com o dia e, no telão da orla, acende o anúncio do RANCHO Residence Club.

| Voz | PT | EN | Quando |
|---|---|---|---|
| noite | Ixi, secou a pomboca. Acabou o querosene. | Uh oh, the lamp's dry. The kerosene's gone. | Fim das 5h, a tela escurece |
| noite | Bora pra areia, que a companha tá no arrastão. | Off to the sand, the crew is hauling the beach seine. | Chegando a remo |
| noite | Tem rede na água. Dá uma mão aqui, ó! | There's a net in the water. Give us a hand here! | A bateira encalha |
| guia | puxe o cabo · arraste para baixo | pull the rope · drag downwards | Celular, se a pessoa não começou a puxar |
| guia | puxe o cabo · mouse para baixo ou bata o espaço no ritmo | pull the rope · move the mouse down or tap space in rhythm | Computador, idem |
| noite | Tás vendo eles? É no escuro que se enxerga a companha. | See them? It's in the dark that you can see the crew. | Puxando |
| noite | A luz que tu gastasse tá toda lá, acesa nas janela. | The light you spent is all over there, lit up in the windows. | Puxando |
| vigia | úúúú! Para de intizicar e puxa, que é de todo mundo! | úúúú! Quit teasing and pull, it belongs to all of us! | Puxando |
| noite | Antigamente era cem talha num lanço. Cem talha, nego. | It used to be ten thousand fish in one haul. Ten thousand, mate. | Puxando, se demorar |
| vigia | Olha o copo chegando, ó! | Look, here comes the bag! | O copo da rede chega na beira |
| noite | Entrou areia, ó. Uma nisquinha. A manta passou por fora, no cerco dos grande. | Sand got in, see. A handful. The shoal went by out at sea, into the big boats' nets. | A rede chegou quase vazia |
| guia | segure e solte · devolva a luz pro céu | hold, then release · give the light back to the sky | Celular: segurar carrega, soltar manda a luz para o céu |
| guia | segure e solte o espaço · devolva a luz pro céu | hold, then release space · give the light back to the sky | Computador (espaço ou clique) |
| vigia | úúúú! Ó ela lá em cima! | úúúú! Look at her up there! | A espinha se forma no céu |
| noite | Antigamente a gente olhava o céu pra saber se dava tainha. Agora é lá que ela dá. | We used to read the sky to know if the mullet would come. Now the sky is the only place it does. | A constelação pronta |
| noite | Clareou. Cada um leva o seu quinhão. | Day's broken. Each one takes a share of the catch. | Aurora |
| noite | A companha continua lá, ó. Só não dá mais pra ver. | The crew is still there, see. You just can't see them any more. | Aurora, a companha se desfaz em faíscas |
| noite | Escala vence. O resto é o que arde. | Scale wins. The rest is what burns. | Aurora (ou "o que sobra", se a cidade ficou acesa) |

**O anúncio no telão da orla** (desenhado em [src/bateira/cidade.ts](../src/bateira/cidade.ts), igual em PT e EN): RANCHO · Residence Club · *Pé na areia. Vista mar definitiva.* · Praia Central · Lançamento · ÚLTIMAS UNIDADES. Acende na aurora, quando a companha some.

**Antes da onda** (a pessoa escreve o nome):
| PT | EN | Por quê |
|---|---|---|
| Antes da onda | Before the wave | O modo |
| Escreve teu nome na areia | Write your name in the sand | Convite, na segunda pessoa da fala local |
| com o dedo, na areia molhada (celular) / segure o clique e escreva na areia molhada (computador) | with your finger, on the wet sand / hold the click and write on the wet sand | O gesto |
| ou digite | or type | Quem prefere teclado (só computador) |
| Pronto | Done | Passa para o enquadramento da foto |
| Deixar só as pegadas | Leave only footprints | Para quem não quer escrever nada |
| O nome vai para a praia de todos se você deixar marcado lá embaixo. | Your name joins everyone's beach if you leave the box below ticked. | Privacidade (rodada 11): desde o mosaico, o nome só sai do aparelho com o aceite marcado |

**Pé na areia** (a pessoa escolhe a foto, antes da onda):
| PT | EN | Por quê |
|---|---|---|
| Pé na areia | Feet in the sand | O modo; o mesmo slogan do anúncio, devolvido |
| O que a foto leva | What the photo keeps | |
| Para onde olhar: o mar / a cidade | Where to look: the sea / the city | De costas para a cidade, com a companha e a espinha; ou de frente para o telão |
| noite · dia | night · day | A luz da foto |
| mais escuro, mais gente | darker, more people | A companha só aparece no escuro |
| Pode vir a onda | Let the wave come | A onda leva o nome e a foto é feita |

**Amanheceu** (o registro):
| PT | EN | Por quê |
|---|---|---|
| Amanheceu | Daybreak | O modo |
| *a frase da noite* (sobra ou arde) | | Título da tela, em itálico |
| Teu quinhão desta noite. Ninguém leva o mesmo: o caminho, a luz e o nome são teus. | Your share of tonight. Nobody takes the same one: the path, the light and the name are yours. | Diz por que o registro é único |
| O que guardar: Foto / Vídeo da onda | What to keep: Photo / Video of the wave | |
| Formato: Story 9:16 / Post 4:5 | | Para cada rede social |
| Revelação: Papel / Cianótipo | Print: Paper / Cyanotype | Duas cópias, como foto revelada |
| Compartilhar a foto / o vídeo (celular) · Baixar a foto / o vídeo (computador) | Share / Download the photo / video | O botão muda pelo aparelho |
| Copiar imagem | Copy image | Colar direto numa conversa |
| Guardado nos downloads. · Copiada. É só colar. · Não deu para guardar. Tente de novo. · Não deu para copiar. | Saved to downloads. · Copied. Just paste it. · Could not save. Try again. · Could not copy. | Retorno da ação |
| Pescar de novo, do começo | Fish again, from the start | |
| Obras · Trocar para a Galeria · ← Praia | Works · Switch to the Gallery · ← Beach | Saídas |

**Texto impresso no registro** (a imagem ou vídeo que a pessoa leva). Fonte: [src/bateira/registro.ts](../src/bateira/registro.ts).
- **Bateira** (título) e **noite nº 04217** (número da noite)
- *data por extenso* · *fase da lua de verdade daquela data*, *%* acesa (ex.: "7 de dezembro de 2026 · lua crescente, 46%")
- o traçado do caminho da noite: a linha é o barco, em cor onde a lamparina estava acesa, os pontos são as obras (cheios as que vieram na rede), com as horas embaixo
- *a frase da noite*, em itálico
- quinhão *3* de *10* obras · *12* min *05* s no mar · *9* de *17* boias
- rodapé: **Gigantera** · Felipe Conceição · gigantera.xyz/bateira
- nome do arquivo: gigantera-bateira-noite-04217-story.png (ou .mp4/.webm no vídeo)

### 4.9 Painéis (pausa, ajuda, obras, sobre)
| PT | EN | Onde |
|---|---|---|
| A maré segura · Pausa · Continuar (ou Esc) | The tide holds · Pause · Continue | Pausa (Esc) |
| Ir para outra hora · *18h começo · 19h · ...* · "agora" | Go to another hour · start · now | Pausa, as horas como fichas |
| Obras [L] · Como se pesca [?] · Sobre · Trocar para a Galeria · ← Praia | | Pausa, links |
| Segure e solte · Como se pesca | Hold, then release · How to fish | Ajuda |
| Segure espaço ou o clique · acende a lamparina e procura | Hold space or the mouse button · lights the lamp and searches | Ajuda (computador; no celular "Segure o dedo") |
| Solte sobre a forma · lança a tarrafa, a obra vem na malha | Release over the shape · casts the net, the work comes in the mesh | Ajuda |
| Cursor · conduz a bateira no escuro (celular: Arraste no escuro · conduz a bateira) | Cursor · steers the boat in the dark | Ajuda |
| E · a obra inteira, com som (celular: Toque em "ver a obra") | the whole work, with sound | Ajuda |
| L I · todas as obras e o disco · M · som · Esc · pausa: outra hora, obras, galeria | all the works and the record · sound · pause: another hour, works, gallery | Ajuda, só computador |
| Sem tocar em nada por alguns segundos, a noite anda sozinha, como um filme. · Entendi | Touch nothing for a few seconds and the night moves on by itself, like a film. · Got it | Ajuda, rodapé |
| O que a noite guarda · ver a obra · ir até lá · por baixo da bateira · na vela de um barco fundeado | What the night keeps · see the work · go there · beneath the boat · on the sail of an anchored boat | Índice das obras |
| Dezessete boias de sino · *número título bpm* | Seventeen bell buoys | Índice, o disco |
| Sobre: tagline · bio · "Bateira é o barco pequeno, de tábua, de quem pesca perto de casa. Esta noite pega emprestado o que se faz com ele: o vigia que lê a água da pedra e grita o peixe, a tarrafa que sai da mão e abre no ar, o arrastão que ninguém puxa sozinho, o quinhão que sobra para cada um." · "As palavras são de quem pesca e de quem estudou a pesca de tainha em Santa Catarina:" NEA UFSC, Tainha na Rede (Pântano do Sul), Catão e Barbosa (Laguna), Tainhas ao Vento · Declaração · e-mail e pelimotion.art | (todas traduzidas) | Sobre. Credita as fontes do vocabulário |
| fechar [Esc] | close | Em todo painel |

### 4.10 Quando algo falha
| PT | EN | Quando |
|---|---|---|
| Este navegador não abriu o WebGL. As obras continuam no índice e na galeria. · recarregar | This browser could not open WebGL... · reload | Sem 3D |
| A noite não carregou. Confira a conexão e recarregue, ou veja as obras pelo índice. | The night did not load... | Falha de rede |
| A lamparina apagou. · A placa de vídeo reiniciou. A noite volta sozinha da hora em que você estava. | The lamp went out. · The graphics card restarted... | Perda de contexto do WebGL |
| A bateira parou. · Algo quebrou no meio da noite. Sua hora está salva. | The boat stopped. · Something broke in the middle of the night. Your hour is saved. | Erro no meio da noite |

Rótulos de acessibilidade: "Bateira, experiência em tempo real" (a tela), "Luz no mar e luz na cidade" (a balança), "Horas da noite", "Ir para 21h, Cerração", "Ligar ou desligar o som", "Pausar", "Índice das obras", "O registro desta noite".

---

## 5. Páginas geradas (sem 3D)

Fonte: [scripts/paginas.mjs](../scripts/paginas.mjs). HTML puro, rápido e legível por buscador. Existem em PT e EN.

### 5.1 Obras (`/obras/`, `/en/works/`)
| PT | EN | Por quê |
|---|---|---|
| Obras | Works | Título |
| Fichas, vídeos e créditos de cada obra. Para ver o conjunto em movimento, entre pela praia: a Galeria, na areia, ou a Bateira, no mar. | Details, video and credit line for each work. To see them moving together, enter by the beach: the Gallery, on the sand, or Bateira, at sea, with English subtitles. | Explica que aqui é o arquivo e aponta as experiências |
| Todas as obras de Gigantera (Felipe Conceição): videoarte e escultura digital, com ficha técnica, vídeo e crédito. | All works by Gigantera (Felipe Conceição): video art and digital sculpture, with details, video and credit line. | Descrição no Google |
| Som · 17 faixas em síntese modular e eletrônica. Toque na Galeria ou no índice da Bateira. | Sound · 17 tracks in modular and electronic synthesis. Listen in the Gallery or in the Bateira index. | O disco no índice |
| Pular para o conteúdo · Obras · Sobre · Imprensa · English | Skip to content · Works · About · Press kit · Português | Navegação |

### 5.2 Ficha de cada obra (`/obras/<id>/`)
| PT | EN | Por quê |
|---|---|---|
| Ficha: Título · Ano · Série · Técnica · Duração · Dimensões · Exibição (Loop contínuo) · Aquisição (Edição e valores sob consulta) | Details: Title · Year · Series · Medium · Duration · Dimensions · Display (Continuous loop) · Acquisition (Edition and price on request) | Ficha de catálogo |
| Nota | Note | Nota curatorial |
| Crédito: CONCEIÇÃO, Felipe (Gigantera). *Título*, *ano*. *Técnica*. · Copiar crédito · Copiado | Credit line · Copy credit line · Copied | Para imprensa citar certo |
| Ao citar ou publicar, use o crédito da ficha. | When quoting or publishing, please use the credit line given. | |
| A trilha de áudio deste arquivo é silenciosa. | The audio track of this file is silent. | Obras sem som |
| Ver na Galeria · Ver do mar, na Bateira | See in the Gallery · See from the sea, in Bateira | Pontes |
| Pedir master, imagens em alta ou condições de exibição e aquisição | Request master file, high resolution images or exhibition and acquisition terms | Abre e-mail com o assunto "Obra: *título*" |
| Anterior · Próxima · Todas as obras · Ver o vídeo · Imagem da obra | Previous · Next · All works · Watch the video · Image of the work | |
| Dimensões variáveis, tempo real | Variable dimensions, real time | Obra interativa |

### 5.3 Sobre (`/sobre/`, `/en/about/`)
Ordem na página: retrato ("Felipe Conceição, retrato"), **Felipe Conceição**, tagline, bio, Declaração, Processo, Trajetória, Experiências, Contato. Os textos estão inteiros na seção 6.

| PT | EN |
|---|---|
| Experiências · Bateira. Uma noite de pesca entre as obras, no navegador, em tempo real. Uns dez minutos, com som. | Experiences · Bateira. A night of fishing among the works, in the browser, in real time. About ten minutes, with sound, English subtitles available. |
| Galeria. Espaço tridimensional para andar livre entre as obras. | Gallery. A three-dimensional space to walk freely among the works. Interface in Portuguese. |
| Contato · Exposições, aquisições, comissões, licenciamento e imprensa. · felipe@pelimotion.art · @gigantera_ · Baixar portfólio em PDF | Contact · Exhibitions, acquisitions, commissions, licensing and press. · Download portfolio (PDF) |

Descrição no Google: o texto "mini" (seção 6).

### 5.4 Página que não existe (404)
- Aba: **A maré levou // Gigantera**
- **A maré levou.** Esta página não existe, ou mudou de lugar. · Voltar à praia · Ver as obras
- EN: The tide took this page. Back to the beach

Por quê: o erro fala a língua do site, e oferece as duas saídas mais úteis.

---

## 6. Textos institucionais

Fonte única: [src/data/textos.json](../src/data/textos.json). Aparecem em Sobre, Imprensa, painel Sobre da Bateira e no PDF.

### Tagline
- PT: Memória caiçara em atrito com máquina e som sintético.
- EN: Caiçara memory in friction with machine and synthetic sound.

Onde: praia, Sobre, Imprensa (com o uso sugerido "bio de Instagram, assinatura de e-mail e abertura de dossiês"), Bateira.

### Mini (descrição curta)
Onde: descrição do Google da página Sobre; bio curta da Imprensa.

> Gigantera é o projeto artístico de Felipe Conceição, com atuação em vídeo, mídia generativa e som. No audiovisual desde 2015, no motion design desde 2018. A pesquisa nasce da herança caiçara do artista e investiga o atrito entre corpo e automação, tempo orgânico e aceleração, por meio de código, projeção e síntese modular.

> *Gigantera is the art project of Felipe Conceição, working in video, generative media and sound. In audiovisual production since 2015, in motion design since 2018. The research grows from the artist's caiçara heritage and looks into the friction between body and automation, organic time and acceleration, through code, projection and modular synthesis.*

### Bio
Onde: Sobre (primeiro bloco), Imprensa ("Biografia em 3ª pessoa", versão curta), painel Sobre da Bateira.

> Gigantera é o projeto artístico de Felipe Conceição, dedicado a vídeo arte, mídia generativa e som experimental. Antes do código veio o baixo: a música é raiz da prática, hoje deslocada pra síntese modular e processos generativos. É uma escolha deliberada, o sintético como material e não só como técnica.
>
> Descendente de família caiçara (parte na pesca artesanal, parte já dentro da pesca industrial) e criado na Praia Brava, bairro que hoje abriga o Warung, Felipe viu de perto um território sendo absorvido por uma escala maior. Essa fricção atravessa a obra de Gigantera, que coloca o corpo contra a automação e a memória contra o espetáculo, dentro de um tempo cada vez mais acelerado. Com quase uma década na indústria audiovisual e publicitária, o artista usa as mesmas ferramentas que sustentam essa indústria (projeção, código, mídia generativa) pra questioná-la por dentro.

> *Gigantera is the art project of Felipe Conceição, dedicated to video art, generative media and experimental sound. Before code there was the bass: music is the root of the practice, now displaced toward modular synthesis and generative processes. It is a deliberate choice, the synthetic as material and not only as technique.*
>
> *Born to a caiçara family, the traditional fishing people of Brazil's southern coast (part of it in artisanal fishing, part already inside the fishing industry), and raised in Praia Brava, the neighborhood that is now home to the Warung club, Felipe watched at close range a territory being absorbed by a larger scale. That friction runs through the work of Gigantera, which sets the body against automation and memory against spectacle, inside an ever faster time. After almost a decade in the audiovisual and advertising industry, the artist uses the same tools that sustain it (projection, code, generative media) to question it from within.*

### Bio longa (só PT)
Onde: Imprensa, opção "longa".

> Gigantera é o projeto artístico de Felipe Conceição, um espaço à parte da carreira comercial dele em motion design e pós-produção, onde as mesmas ferramentas técnicas servem pra investigar questões que o mercado não dá espaço pra fazer.
>
> No audiovisual desde 2015 e no motion design desde 2018, Felipe fundou a Pelimotion, hub que conecta profissionais do setor criativo. Essa trajetória o colocou, por quase uma década, dentro da máquina que produz o brilho publicitário, e é esse conhecimento de dentro que ele vira contra si mesmo em Gigantera.
>
> A pesquisa nasce de duas heranças territoriais. Uma é a família caiçara, parte pescadores artesanais, parte já absorvida pela pesca industrial, que carrega dentro de casa o mesmo conflito de escala que atravessa a obra. A outra é a Praia Brava, bairro onde cresceu e que hoje abriga o Warung, um dos points de música eletrônica mais conhecidos do mundo. Ali, desde criança, viu o turismo internacional e as elites tomando um território que era da comunidade.
>
> As duas experiências alimentam a mesma questão, o que sobra de uma cultura local quando ela é engolida por uma escala maior, mais rica e mais rápida. Gigantera trabalha essa questão em vídeo, mídia generativa, projeção mapeada e som, usando código e processos algorítmicos pra colocar o gesto orgânico em atrito com o automatismo industrial.
>
> A música é raiz da prática, começou no baixo, e hoje se desloca pra síntese modular e eletrônica, escolhida por ser inteiramente sintética: o som, assim como a imagem, carrega essa tensão entre corpo e máquina. O foco do trabalho não é lamentar o que já foi perdido. É mostrar o mecanismo que segue causando a perda.

### Declaração (statement)
Onde: Sobre, Imprensa ("Conceito em 1ª pessoa"), painel Sobre da Bateira. A última frase é a mesma do fim da Bateira.

> Minha prática como Gigantera nasce de um atrito que carrego de dentro: entre o corpo e a automação, entre o tempo orgânico e a aceleração de um sistema que não parece ter fora.
>
> Uso mídia generativa, código, projeção e som pra colocar essas duas lógicas na mesma imagem, no mesmo espaço. Isso não vem de um lugar nostálgico, é mais um diagnóstico. Não me interessa lamentar o que a indústria apaga. Me interessa expor o mecanismo que continua apagando, e a facilidade com que qualquer cultura vira estética vendável assim que alguém sabe embalar direito.
>
> Essa questão dialoga com o realismo capitalista de Mark Fisher, a sensação de que não existe mais fora do sistema, só velocidade dentro dele. E dialoga também com uma leitura lacaniana do desejo: ele nunca é só nosso, é produzido e mantido em falta pra alimentar o próprio sistema.
>
> A música é onde tudo começou pra mim, antes do código ou da projeção. Hoje trabalho com síntese modular e eletrônica, deliberadamente sintética, sem instrumento acústico, porque o som também precisa carregar essa tensão entre o vivo e o fabricado.
>
> Trago pra dentro do trabalho duas heranças de território: uma família que viveu a pesca, dividida entre o artesanal e o industrial, e um bairro que virou destino turístico da noite eletrônica mundial. As duas me ensinaram, cedo demais, que escala vence. O resto é o que sobra.

> *My practice as Gigantera comes from a friction I carry inside: between body and automation, between organic time and the acceleration of a system that seems to have no outside.*
>
> *I use generative media, code, projection and sound to put these two logics in the same image, in the same space. It does not come from nostalgia; it is closer to a diagnosis. I am not interested in mourning what industry erases. I am interested in exposing the mechanism that keeps erasing, and how easily any culture becomes saleable aesthetics once someone knows how to package it.*
>
> *This question is in dialogue with Mark Fisher's capitalist realism, the sense that there is no longer an outside to the system, only speed within it. It is also in dialogue with a Lacanian reading of desire: it is never only ours; it is produced and kept in lack to feed the system itself.*
>
> *Music is where everything began for me, before code or projection. Today I work with modular and electronic synthesis, deliberately synthetic, with no acoustic instrument, because sound also has to carry this tension between the living and the manufactured.*
>
> *I bring into the work two inheritances of territory: a family that lived from fishing, split between the artisanal and the industrial, and a neighborhood that became a world destination for electronic nightlife. Both taught me, too early, that scale wins. The rest is what is left.*

### Processo
Onde: Sobre, Imprensa ("Processo & materiais"). O segundo parágrafo é a declaração de uso de IA (ver [docs/DECLARACAO_IA.md](DECLARACAO_IA.md)).

> Trabalho com mídia generativa, creative coding, motion design, VFX e projeção mapeada pra construir a camada visual, muitas vezes a partir de objetos ou elementos físicos processados digitalmente e devolvidos em loop. O som segue a mesma lógica: síntese modular e generativa, sem instrumentação acústica, construída com fragmentos de internet, b-rolls e gravações de campo. Não busco conforto acústico nem resolução fácil. O ambiente sonoro é parte do diagnóstico, não trilha de apoio.
>
> Parte das imagens e dos vídeos de origem é gerada com ferramentas de IA generativa (do Google, para imagem e vídeo, e o Tripo, para o modelo 3D do Espinhaço). Esse material entra como matéria-prima: a composição, a animação, o tratamento, a montagem e o código são meus.

> *I work with generative media, creative coding, motion design, VFX and projection mapping to build the visual layer, often from physical objects or elements that are digitally processed and returned in loop. Sound follows the same logic: modular and generative synthesis, with no acoustic instruments, built with internet fragments, b-roll and field recordings. I do not look for acoustic comfort or easy resolution. The sound environment is part of the diagnosis, not a supporting soundtrack.*
>
> *Some of the source images and videos are made with generative AI tools (Google's, for image and video, and Tripo, for the 3D model of Espinhaço). That material comes in as raw matter: the compositing, animation, grading, editing and code are mine.*

### Trajetória
Onde: Sobre, Imprensa ("Cronologia & trajetória"), PDF.

| PT | EN |
|---|---|
| **Formação e atuação** · 2015 Início no mercado audiovisual · 2018 Início em motion design e arte digital · Fundação da Pelimotion, hub de profissionais do setor criativo | **Practice** · 2015 Began working in audiovisual production · 2018 Began working in motion design and digital art · Founded Pelimotion, a hub of creative professionals |
| **Exposições** · 2026 Espinhaço, manifesto generativo em projeção mapeada. Exposição coletiva na TOCA, Circuito de Ateliês do Centro, Semana de Arte do Rio. Rio de Janeiro, 18 e 19 de setembro | **Exhibitions** · 2026 Espinhaço (Backbone), generative manifesto in projection mapping. Group show at TOCA, Circuito de Ateliês do Centro (Downtown Studios Circuit), Semana de Arte do Rio (Rio Art Week). Rio de Janeiro, September 18 and 19 |
| **Disco** · 2026 Gigantera, 17 faixas em síntese modular e eletrônica | **Record** · 2026 Gigantera, 17 tracks in modular and electronic synthesis |

---

## 7. Fichas das obras

Oito títulos mudaram na rodada 8 (o porquê de cada um em [FALA_CAICARA.md](FALA_CAICARA.md#obras-nomes-novos)); os ids e os endereços continuam os mesmos.

Fonte: [src/data/acervo.json](../src/data/acervo.json). Cada ficha aparece em: placa e ficha aberta da galeria, ficha e obra aberta da Bateira, página da obra, Imprensa e PDF. O **rótulo** (categoryLabel) aparece na galeria. Os **materiais** aparecem na galeria e na Imprensa. A **frase do mar** é a fala de chegada na Bateira.

### ESPINHAÇO (BACKBONE)
- Série Espinhaço, 2026 · ESCULTURA MONUMENTAL // INTERATIVA
- Técnica: Escultura digital interativa em tempo real (WebGL, GLSL) / *Real-time interactive digital sculpture (WebGL, GLSL)*
- Materiais: Simulação de liga de prata e aço usinado, shaders GLSL de reflexão física, cinemática biomecânica vertebral
- Formato: Dimensões variáveis, tempo real
- Descrição: Coluna vertebral articulada fundida em liga metálica prateada. Cinemática orgânica de nado transmitida entre vértebras sob meio viscoso, com controle por teclado e órbita 360°. / *Articulated spine cast in silvery metal alloy. Organic swimming motion passed from vertebra to vertebra through a viscous medium, with keyboard control and 360° orbit.*
- Nota: Escultura computacional monumental. A biomecânica fóssil como interface cinemática física e sensorial. / *Monumental computational sculpture. Fossil biomechanics as a physical and sensory interface.*
- Na Bateira: passa por baixo da bateira às 4h (sem frase de chegada).

### TETRÁPODE I // RESSACA (TETRAPOD I // RESSACA (SURGE))
- Série Tetrapode, 2026 · VIDEOARTE MONOCANAL // SIMULAÇÃO MARINHA
- Técnica: Vídeo digital monocanal, vertical, cor, sem som / *Single-channel digital video, vertical, color, silent*
- Materiais: Simulação hidrodinâmica oceânica, fotogrametria brutalista e névoa volumétrica
- Formato: 1080 × 1920 px · 00:59 (loop contínuo)
- Descrição: Monólito de concreto de quatro pontas isolado sob mar revolto. O choque contínuo de ondas salinas como teste de dissipação cinética. / *Four-legged concrete monolith isolated in rough sea. The endless impact of salt waves as a test of how energy is spent.*
- Nota: Ressaca é o mar que sobe na avenida e é a manhã depois da festa. O tetrápode foi feito para segurar a costa; aqui ele está sozinho no mar grosso, sem costa nenhuma para segurar. / *Ressaca is both the storm surge that climbs the avenue and the morning after the party. The tetrapod was made to hold the coast; here it is alone in heavy sea, with no coast left to hold.*
- Frase do mar (18h, vela): Debaixo de luz, toda vela vira tela. / *Under light, every sail becomes a screen.*

### TETRÁPODE II // SAMBAQUI (TETRAPOD II // SAMBAQUI (SHELL MOUND))
- Série Tetrapode, 2026 · ESCULTURA DIGITAL // FÓSSIL TECNOLÓGICO
- Técnica: Vídeo digital monocanal, vertical, cor, som
- Materiais: Fotogrametria de concreto poroso, circuitos integrados analógicos e displays LCD obsoletos
- Formato: 1080 × 1920 px · 00:56
- Descrição: Estrutura de concreto brutalista incrustada de placas de circuito, calculadoras solares e crustáceos marinhos. A litificação do lixo eletrônico na infraestrutura portuária. / *Brutalist concrete structure encrusted with circuit boards, solar calculators and crustaceans. Electronic waste turning to stone inside port infrastructure.*
- Nota: Sambaqui é o monte de concha que os povos do litoral catarinense foram deixando por milhares de anos. Este é o nosso: concreto de molhe, calculadora solar, placa de circuito e craca. O que a costa vai guardar de nós. / *A sambaqui is a shell mound, left by the coastal peoples of Santa Catarina over thousands of years. This one is ours: jetty concrete, solar calculators, circuit boards and barnacles. What the coast will keep of us.*
- Frase do mar (19h, pedra): Concreto também tem memória curta. / *Concrete has a short memory too.*

### NO$TALGIA // VISTA MAR DEFINITIVA (NO$TALGIA // PERMANENT SEA VIEW)
- Série Nostalgia, 2026 · COMPOSIÇÃO VOLUMÉTRICA // PAISAGEM CRÍTICA
- Técnica: Vídeo digital monocanal, vertical, cor, som
- Materiais: Dinâmica de fluidos costeira, espelho dielétrico flutuante e colunas de fumaça portuária
- Formato: 1080 × 1920 px · 00:50
- Descrição: Eixo longitudinal dos molhes sob ressaca. Entre os guindastes industriais e o templo urbano em chamas, uma lâmina espelhada suspende o poente marítimo. / *The long axis of the jetties under storm surge. Between industrial cranes and a burning city temple, a mirrored blade suspends the sunset over the sea.*
- Nota: Vista mar definitiva é a promessa do anúncio: nenhum prédio vai tapar o seu mar. Entre os guindastes do porto e o templo em chamas, o mar cabe num espelho, emoldurado, pronto para vender. / *A permanent sea view is what the ad promises: no building will ever block your sea. Between the port cranes and the burning temple, the sea fits in a mirror, framed and ready to sell.*
- Frase do mar (20h, cais): Saudade também viaja em contêiner. / *Longing also travels by container.*

### CINE ITAJAÍ // VISIBILIDADE ZERO (CINE ITAJAÍ // ZERO VISIBILITY)
- Série Cine Itajaí, 2026 · TELEMETRIA LIDAR // VISÃO COMPUTACIONAL
- Técnica: Vídeo digital monocanal, vertical, cor, som
- Materiais: Rastreamento vetorial em tempo real, nuvem esparsa de pontos de dispersão e névoa advectiva
- Formato: 1080 × 1920 px · 00:30
- Descrição: O caminho de asfalto rachado até o farol da barra envolto em nevoeiro denso. Matriz de coordenadas biométricas e rastros de varredura topográfica cobrem as pedras do quebra-mar. / *The cracked asphalt path to the harbor lighthouse in dense fog. A matrix of biometric coordinates and traces of topographic scanning cover the stones of the breakwater.*
- Nota: Na cerração dos molhes da barra ninguém enxerga o farol. A máquina enxerga tudo: cada pedra ganha coordenada, cada capivara vira alvo. Para quem vigia, a visibilidade nunca é zero. / *In the fog on the harbor jetties nobody can see the lighthouse. The machine sees everything: every stone gets a coordinate, every capybara becomes a target. For whoever is watching, visibility is never zero.*
- Frase do mar (21h, cerração): Aqui a imagem não tem parede. Fica no ar. / *Here the image has no wall. It stays in the air.*

### APARECIDA // ROGAI POR NÓS (APARECIDA // PRAY FOR US)
- Série Bolsomaster, 2026 · ARTE POLÍTICA // ESCULTURA BIOMÓRFICA
- Técnica: Vídeo digital monocanal, vertical, cor, som
- Materiais: Manto em exoesqueleto cromo-níquel, caixas delimitadoras de detecção neural e geometria cívica
- Formato: 1080 × 1920 px · 00:22
- Descrição: A padroeira sob manto de prata orgânica vazada em malha óssea. Caixas de classificação algorítmica escaneiam o corpo sagrado sobre o losango nacional esmaecido. / *The patron saint of Brazil under a mantle of organic silver pierced into a bone lattice. Algorithmic classification boxes scan the sacred body over the faded national rhombus.*
- Nota: Rogai por nós, brasileiros. Análise crítica da apropriação iconográfica e da vigilância teocrática no imaginário nacional. / *Pray for us, Brazilians. A critique of appropriated icons and theocratic surveillance in the national imagination.*
- Frase do mar (22h, procissão): Rogai por nós, que acendemos demais. / *Pray for us, who light too much.*

### ESPINHAÇO // ESCALADA (BACKBONE // ESCALADA (SPLIT AND HUNG))
- Série Espinhaço, 2026 · INSTALAÇÃO DIGITAL // VETOR VERTICAL
- Técnica: Vídeo digital monocanal, vertical, cor, som
- Materiais: Simulação de tecido fragmentado, coordenadas anatômicas e transmissão de torque biomotor
- Formato: 1080 × 1920 px · 00:55
- Descrição: Projeção da coluna vertebral em tiras verticais de tecido suspenso. A imagem oscila com a física do ar e números de telemetria médica. / *The spine projected on vertical strips of hanging fabric. The image sways with the physics of air and the numbers of medical telemetry.*
- Nota: Tainha escalada é a que se abre ao meio, se salga e se pendura ao vento para durar. Aqui a espinha é projetada em tiras de pano, pendurada na sala como peixe no varal. Escalada também é subir: escala vence. / *Tainha escalada is the mullet split open, salted and hung in the wind to last. Here the spine is projected on strips of cloth, hung in a living room like fish on a line. In Portuguese escalada is also a climb: scale wins.*
- Frase do mar (23h, rede): Um corpo em tiras ainda é um corpo. / *A body in strips is still a body.*

### ESPINHAÇO // GIANT MULLETS (BACKBONE // GIANT MULLETS)
- Série Espinhaço, 2026 · ANATOMIA FÓSSIL // MACRO CROMO
- Técnica: Vídeo digital monocanal, vertical, cor, som
- Materiais: Macro-render de liga metálica fundida, botânica estuarina e malha esquelética de tainha gigante
- Formato: 1080 × 1920 px · 00:20
- Descrição: Planos de detalhe extremo das costelas e vértebras da Mugil liza (tainha) fundidas em aço inoxidável e prata bruta. / *Extreme close-ups of the ribs and vertebrae of Mugil liza, the mullet, cast in stainless steel and raw silver.*
- Nota: Espinha, tainha e aço. A ictiofauna costeira catarinense convertida em mecanismo industrial de alta densidade. / *Spine, mullet and steel. The coastal fish of Santa Catarina turned into a dense industrial mechanism.*
- Frase do mar (0h, casco): A maior tainha que já passou aqui é de aço. / *The biggest mullet that ever passed here is made of steel.*

### ESPINHAÇO // FRAÇÃO IDEAL (BACKBONE // IDEAL FRACTION)
- Série Espinhaço, 2026 · SIMULAÇÃO PROCEDURAL // ASCII GLSL
- Técnica: Vídeo digital monocanal, vertical, cor, som
- Materiais: Nuvem de partículas glifadas, tipografia monospaçada e cinemática vertebral em vácuo escuro
- Formato: 1080 × 1920 px · 00:45
- Descrição: Decomposição total da coluna em caracteres tipográficos ASCII e pontos brilhantes que dispersam com a gravidade zero. / *The whole spine broken down into ASCII characters and bright points that scatter in zero gravity.*
- Nota: Fração ideal é a parte do terreno que cabe a cada apartamento. A espinha se desfaz em caracteres e pontos até virar só isso: partes, cada uma com seu número, nenhuma com o peixe inteiro. / *Fração ideal, the ideal fraction, is the share of the land that belongs to each apartment. The spine comes apart into characters and points until that is all it is: shares, each with its number, none with the whole fish.*
- Frase do mar (1h, torre): De longe é uma imagem. De perto é gente pagando aluguel. / *From afar it is an image. Up close it is people paying rent.*

### ESPINHAÇO // ANTES DA PRAIA (BACKBONE // BEFORE THE BEACH)
- Série Espinhaço, 2026 · SIMULAÇÃO HIDRODINÂMICA // LIGA METÁLICA
- Técnica: Vídeo digital monocanal, vertical, cor, som
- Materiais: Câmera volumétrica abissal, prata líquida, marcadores numéricos de telemetria submarina e partículas marinhas
- Formato: 1080 × 1920 px · 00:55
- Descrição: Nado ondulatório diagonal da espinha vertebral prateada cruzando a coluna de água escura sob coordenadas de rastreamento contínuo. / *Diagonal, undulating swim of the silver spine crossing a column of dark water under continuous tracking coordinates.*
- Nota: A tainha sobe a costa no inverno e o arrastão espera por ela na areia. Esta é seguida de perto, coordenada por coordenada, por quem pesca com sonar. Na praia chega o que sobrar. / *The mullet runs up the coast in winter and the beach seine waits for it on the sand. This one is followed closely, coordinate by coordinate, by those who fish with sonar. Whatever is left reaches the beach.*
- Frase do mar (2h, lanço): Um segundo fora da água e já virou imagem. / *One second out of the water and it is already an image.*

### ESPINHAÇO // EM CONSERVA (BACKBONE // CANNED)
- Série Espinhaço, 2026 · VÍDEO-ESCULTURA // CRT & NATUREZA
- Técnica: Vídeo digital monocanal, vertical, cor, som
- Materiais: Monitor de fósforo com tubo de raios catódicos, águas fluviais de montanha e reflexo vítreo arranhado
- Formato: 1080 × 1920 px · 00:25
- Descrição: Coluna vertebral nadando em leito de pedras fluviais cristalinas, exibida através de tela de vidro analógica com reflexos do ambiente. / *A spine swimming over a bed of clear river stones, seen through an analogue glass screen that reflects the room around it.*
- Nota: Na foz do Itajaí-Açu, peixe vira lata. Aqui é o rio que vai para o vidro: pedra, água limpa e a espinha nadando atrás de um tubo de imagem arranhado. Conservado: continua passando, mas não vai mais a lugar nenhum. / *At the mouth of the Itajaí-Açu, fish ends up in a can. Here it is the river that goes under glass: stones, clear water and the spine swimming behind a scratched picture tube. Preserved: it keeps flowing, but it no longer goes anywhere.*
- Frase do mar (3h, chiado): Guardaram o rio no vidro. Ele continua passando. / *They kept the river in the glass. It goes on passing.*

## Rodada 10: o paredão de propaganda (fim, vista da cidade)

De manhã, em volta do telão do RANCHO, acende um paredão de anúncios: a orla como vitrine. Marcas inventadas, nenhuma empresa de verdade. Código e desenho em `src/bateira/propaganda.ts` (um painel por função; trocar a piada é trocar o texto ali).

| Painel | Português | Inglês |
| :- | :- | :- |
| Torre Sambaqui (lançamento de luxo) | TORRE SAMBAQUI · 6.000 anos de história. Agora com rooftop. · ÚLTIMAS UNIDADES · *sítio arqueológico no subsolo da garagem. Ossadas não acompanham o imóvel. | SAMBAQUI TOWER · 6,000 years of history. Now with a rooftop. · LAST UNITS · *archaeological site under the garage. Human remains not included. |
| Caixa d'Aço Open Sea (clube náutico) | Sábado: 400 lanchas, 1 enseada. · Traga seu iate. O pescador a gente tira da foto. · Proibido ancorar canoa. Som automotivo liberado. | Saturday: 400 boats, 1 cove. · Bring your yacht. We crop the fisherman out of the photo. · No canoes. Car stereos welcome. |
| Passeio de lancha | PASSEIO DE LANCHA · Conheça a vila caiçara a 40 nós · (ela ainda está lá? corra antes que acabe) · COM ESPUMANTE | SPEEDBOAT TOUR · See the caiçara village at 40 knots · (is it still there? hurry before it's gone) · WITH BUBBLY |
| Banco do Mercado | AJUSTE FISCAL™ · Corte já! · No seu posto de saúde. Não no nosso deck. · Teto de gastos para você. O céu é o limite para nós. | FISCAL AUSTERITY™ · Cut now! · Your clinic. Not our deck. · A spending cap for you. The sky is the limit for us. |
| Faixa de areia | FAIXA DE AREIA AMPLIADA · +70 metros de praia, para caber a sombra da sua torre. · Sol na areia das 11h às 11h15. | BEACH WIDENED · +70 meters of beach, to fit the shadow of your tower. · Sun on the sand from 11:00 to 11:15. |
| IPVA | IATE NÃO PAGA IPVA. SEU FUSCA SIM. · Navegue livre. Pague quem anda. | YACHTS PAY NO ROAD TAX. YOUR OLD BEETLE DOES. · Sail free. Let the walkers pay. |
| Reserva Nativa Residence | Demarcação? Só das vagas da garagem. · foto meramente ilustrativa · Marco temporal: a terra é de quem chegou depois. | Land demarcation? Only for parking spaces. · illustrative photo only · Time frame thesis: the land belongs to whoever came later. |
| Museu do Caiçara | MUSEU DO CAIÇARA · chapéu, c. 2026 · Entrada R$ 60 · Caiçaras não pagam (não sobrou nenhum). | MUSEUM OF THE CAIÇARA · hat, c. 2026 · Admission $15 · Caiçaras get in free (there are none left). |
| Coach | SEJA SEU PRÓPRIO PATRÃO · (o patrão continua sendo ele) · Mentoria: perca a casa, ganhe resiliência. | BE YOUR OWN BOSS · (the boss is still him) · Mentorship: lose your house, gain resilience. |
| Pesca Artesanal Experience™ | Puxe a rede com um caiçara de verdade*. · R$ 890 por pessoa · *caiçara sujeito a disponibilidade. Peixe congelado incluso. | Haul the net with a real caiçara*. · $180 per person · *caiçara subject to availability. Frozen fish included. |
| Letreiro da bolsa (corre embaixo) | DÓLAR ▲ ALUGUEL ▲ M² FRENTE-MAR ▲ MARÉ ▲ TAINHA ▼ CAIÇARA ▼ ACESSO À PRAIA ▼ IATE ▲ MANGUE ▼ MÃO INVISÍVEL ▲▲ | DOLLAR ▲ RENT ▲ SEA VIEW / m² ▲ TIDE ▲ MULLET ▼ CAIÇARAS ▼ PUBLIC BEACH ACCESS ▼ YACHTS ▲ MANGROVE ▼ INVISIBLE HAND ▲▲ |

Para olhar: "Caixa d'Aço" é o nome do lugar (enseada de Porto Belo), não de empresa. O tom do Museu do Caiçara e do "Marco temporal" é o mais ácido: qualquer um pode suavizar.

## Rodada 10: outros textos novos

| Onde | Português | Inglês |
| :- | :- | :- |
| Bateira, chegando na forma | segure · a bateira está chegando na forma | keep holding · the boat is reaching the shape |
| Registro, antes da onda | deixar meu nome na praia de todos (dica: O traço do nome fica público, num mosaico com todos os nomes. Sem e-mail, sem conta.) | leave my name on everyone's beach |
| Depois da onda | seu nome, entre {n} nomes nesta praia · o primeiro nome desta praia · os nomes que você deixou nesta praia | your name, among {n} names on this beach · the first name on this beach · the names you left on this beach |

## Rodada 11: a obra na noite, o índice e a obra inteira

**Cartela da obra** (quando a obra assenta, no mar):
| PT | EN | Por quê |
|---|---|---|
| 21h CERRAÇÃO · 4 / 10 | 21h FOG · 4 / 10 | Onde e quando, e quantas obras a noite tem; substitui a hora no canto |
| Ver a obra inteira · com som | See the whole work · with sound | A ação principal vira botão; "com som" só nas obras com áudio |
| segure para seguir (celular) / segure o clique ou espaço para seguir (computador) | hold to move on / hold click or space to move on | Antes: "segure para apagar e seguir", ao lado de um anel; agora uma linha que enche embaixo, no centro |

A frase de chegada de cada hora (ex.: "Aqui a imagem não tem parede. Fica no ar.") saiu da legenda solta do lado direito e mora na cartela, em itálico.

**Índice (Obras):**
| PT | EN | Por quê |
|---|---|---|
| {n} obras, das 18h às 3h. Toque numa para ver inteira, ou reme até ela. | {n} works, from 18h to 3h. Tap one to see it whole, or row to it. | Diz o que se pode fazer com a lista |
| remar até lá | row there | Antes "ir até lá"; o verbo do barco |
| ver a obra (sobre a capa) | see the work | A capa inteira abre a obra |

**Obra inteira:**
| PT | EN | Por quê |
|---|---|---|
| Remar até ela | Row to it | Leva a noite até a hora da obra |
| ver da areia, na galeria | see it from the sand, in the gallery | Mais curto que "ver esta obra da areia, na galeria" |
| anterior / próxima (← →) | previous / next | Passar entre as obras sem voltar ao índice |

