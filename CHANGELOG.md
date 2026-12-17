# Mudanças

Formato livre, mais novo primeiro. Detalhes e decisões em [docs/RETOMADA.md](docs/RETOMADA.md) e [docs/ROADMAP_UX.md](docs/ROADMAP_UX.md).

## 2026-12-17: rodada 11, a obra na noite mais limpa, a tela de título inteira e a cerração de verdade

- **Segurar sem travar (Bateira):** segurar em qualquer lugar da tela carrega o anel sem parar na metade (antes parava em 40% até o barco chegar); armado antes da chegada, a bateira apressa e a tarrafa sai sozinha quando ela chega; soltar cedo não zera; a obra seguinte abre mesmo com a anterior ainda se apagando; no toque, o dedo que escorrega perto da forma não apaga mais a luz.
- **A obra na noite:** uma cartela de museu do lado (hora, posição, título em duas linhas, a frase de chegada, descrição, um botão) e embaixo só "segure para seguir", com uma linha que enche. Hora, rádio, balança e horas somem enquanto a obra está na tela.
- **Tela de título sem tarjas pretas:** a cena inteira à vista, com véus de luz em cima e embaixo; os links de baixo com pontos entre eles.
- **Índice e obra inteira:** o índice deixa a noite à vista atrás; a capa inteira abre a obra; a obra inteira tem fundo de luz da própria obra, ficha organizada, "Remar até ela" e anterior/próxima (setas do teclado).
- **Cerração:** sem estrelas, a cidade some no cinza; véus de névoa na frente e atrás da obra e névoa rasteira na água; a obra cai só onde a névoa está densa, esfiapa nas bordas e nunca fica parede limpa. O facho do farol estava ao contrário (largo na lente); agora nasce fino e abre, acende a névoa por onde passa, e a lente pisca quando o facho passa pelo olho.
- **Texto:** "O nome fica só neste aparelho" estava errado desde o mosaico; agora diz que o nome vai para a praia de todos com o aceite.
- **Projeto:** documentação reorganizada (retomada curta com a tabela de tags para voltar atrás, histórico em `docs/historico/`, índice por assunto no README); `npm run tipos`, `npm run testes` e `npm run testes:rapidos` (bateria num comando, com resumo e código de saída); teste novo `segurar.cjs`; Vite 8.4.4 (o `npm audit` não acusa mais nada); travessões retirados do `/penumbra`.

## 2026-12-15: rodada 10, a praia de cinema, a orla de propaganda e todos os nomes na areia

- **Entrada sem obras:** a tela inicial não mostra nem nomeia obras (confundia); a casa acende vazia e a rede gira só com a ardentia.
- **Luz de cinema na entrada:** brilho das luzes, raios do rancho e da lamparina, risco de lente, curva de filme, cor, vinheta e grão (`src/praia/filme.ts`); sombras de nuvem de dia; câmera que segue o mouse com mola, bem mais viva. Desempenho igual ao de antes, medido lado a lado.
- **Segurar perto da obra (Bateira):** o anel responde em 0,1 s ao apertar; segurar na chegada já carrega; a mira abre antes de o barco parar; soltar cedo não zera. Antes, de 3 a 16 s sem resposta.
- **A orla de propaganda (fim):** em volta do telão do RANCHO, um paredão de dez anúncios e um letreiro da bolsa com piadas sobre especulação imobiliária, ajuste fiscal, mão invisível, marco temporal, o caiçara que morava ali, passeio de lancha e a Caixa d'Aço (`src/bateira/propaganda.ts`, copy em `docs/COPY.md`).
- **Todos os nomes na areia:** o nome escrito no fim vai para `/api/nomes` (com aceite) e, depois da onda, a câmera sobe sobre todos os nomes já assinados, em ardentia, com o seu em brasa no meio. Guarda só o traço e o dia. Precisa do Upstash ligado na Vercel (ver [docs/NOMES.md](docs/NOMES.md)); sem ele, cada pessoa vê os próprios nomes.

## 2026-12-15: bateria de qualidade (branch `qualidade-2026-12-15`)

- **Galeria:** as assinaturas do store reaplicavam a qualidade gráfica a cada segundo e brigavam com a resolução dinâmica (1803 redimensionamentos do canvas em 20 s no celular; agora 6). Com o giroscópio ligado, cada mudança recalibrava e vibrava.
- **Bateira, registro e cartão:** o nome na areia cai acima dos controles e entra na foto em qualquer tela; a onda espera a câmera assentar; a foto do cartão sai na resolução cheia; botões segmentados com espaçamento de volta e 44 px no toque; botões do cartão presos no rodapé em retrato baixo; cartão rola no celular deitado; o título da etapa 2 some devagar.
- **Bateira, noite:** véu atrás da legenda sobre a companha; no teclado, bater o espaço no ritmo puxa a rede (23,7 s contra 45,9 s); textura das pegadas sobe para a GPU no máximo 8 vezes por segundo; a página chega com o título e a brasa antes do código.
- **Páginas:** `apple-touch-icon.png` e `favicon.ico`; na página de obras as primeiras capas carregam sem espera.
- **Relatório:** [docs/QUALIDADE.md](docs/QUALIDADE.md), com a autocrítica por área e o que fica como recomendação. Achado fora do código: produção atrás do desafio da Vercel.

## 2026-12-08: curadoria só com fontes gratuitas, em alta, prévia em cascata e filtro eletrônico

- **Reconhecimento por áudio medido e descartado:** AcoustID acertou 0 de 73 faixas em mixes (só reconhece o arquivo original desde o início); serviços pagos ficam de fora por regra. Medição em `scripts/dj/medir_acoustid.mjs`.
- **Scanner do YouTube auditado em 30 sets:** tira frases de divulgação e créditos, aceita capítulos só com título (fonte `descricao-titulos`), cruza sozinho cada faixa com os downloads grátis.
- **Filtro de faixa eletrônica** (`public/dj/eletronica.js`): gênero, tags, título e duração; recusa sets, podcasts, lofi, rap, rock, gospel, trilha e "type beat". Vale para varredura, tendências e achados já guardados.
- **Em alta agora** (Radar, `/api/dj/tendencias`): trending da semana do Audius, populares e novas do hearthis.at e busca pelo subgênero; afinidade com o subgênero, no máximo 2 por artista, filtro "Só grátis". O que é grátis entra no catálogo.
- **Prévia em cascata** (`/api/dj/faixa`): Deezer, iTunes, Audius, hearthis.at; lançamentos do Internet Archive tocam o próprio MP3 (`?ia=`). Faixa que já traz prévia toca sem consulta; passar o mouse adianta a busca. CSP do /dj libera mídia e imagem `https:`.
- **Onde achar:** Traxsource, Audius, hearthis.at e 1001Tracklists no menu.
- **Testes:** `dj_curadoria.cjs` com 86 conferências; `dj.cjs` 81.

## 2026-12-08: scanner do YouTube ouve o áudio (impressão digital)

- **Reconhecimento por áudio:** links do YouTube no Scanner são ouvidos de verdade pelo File Scanning do ACRCloud (impressão digital, como o Shazam), com cada faixa no minuto em que tocou. Reaproveita vídeos já ouvidos, teto diário configurável, acompanha o andamento e retoma se a pessoa sair. Fica ativo quando `ACR_TOKEN` e `ACR_CONTAINER` estiverem na Vercel (`scripts/dj/acr_container.mjs` cria o container).
- **Testes:** fluxo testado com um ACRCloud simulado; `dj_curadoria.cjs` com 73 conferências nos três motores.

## 2026-12-08: varredura de downloads grátis na hora e scanner do YouTube pronto

- **Varredura sob demanda:** "Varrer a internet agora" (aba Grátis), "Varrer downloads grátis" (Scanner) e a busca vazia oferecem varrer Audius, Internet Archive e hearthis.at pela API oficial de cada um. Só faixas liberadas pelo artista; o que é achado entra no catálogo do aparelho.
- **YouTube:** o scanner lê descrição e comentários pela API oficial assim que `YT_API_KEY` estiver na Vercel (testado com respostas simuladas da API em links watch, youtu.be, live e shorts).
- **Testes:** `dj_curadoria.cjs` com 71 conferências nos três motores.

## 2026-12-08: /dj vira estúdio de curadoria público; o set pessoal fica editável e trancado

- **/dj público é um estúdio de curadoria:** Radar (sets novos do Mixcloud por gênero, downloads grátis escolhidos pelo gosto de quem usa, faixas mais tocadas nos sets escaneados), Scanner (link do Mixcloud, YouTube ou SoundCloud, ou tracklist colada; cada faixa com prévia e capa do Deezer, download grátis quando existe e busca nas lojas), Grátis (1.275 downloads legais limpos e filtráveis) e Caixa. Funciona com o Mac desligado: funções da Vercel com APIs oficiais e uma foto pública do radar (`scripts/dj/publicar_radar.mjs`).
- **Pendrive vira secundário:** a ferramenta de preparar set mudou para /dj/pendrive.
- **Set privado editável:** /dj/estudio abre o set de 561 faixas (não mais o painel antigo, que dependia do servidor local aberto sem senha). Editar, adicionar, tirar, mover, nota, cor, ouvir, backup cifrado e montar o pendrive pelo navegador (cópia + `rekordbox.xml` + playlists). Edições cifradas com a mesma chave do cofre.
- **Dados honestos:** os sets do pipeline com capítulos automáticos do YouTube no lugar de faixas e os sets de teste da pasta `exemplos` ficam fora do radar público.
- **Testes:** `scripts/testes/dj_curadoria.cjs` (63 conferências) e `dj.cjs` (81) passando em Chromium, Firefox e WebKit.

## 2026-12-08: /dj aberto para qualquer pessoa, curadoria trancada (no ar em b08f5dd)

- **/dj público:** ferramenta de preparação de set no navegador. Escolher músicas ou pasta (ou arrastar, ou 6 exemplos gerados na hora), e cada faixa ganha BPM com grade, tom Camelot, energia de 1 a 10, volume em LUFS, qualidade (Alta, Média, Baixa, Falso lossless) e onda em 3 faixas. "Combina com esta" diz o que entra depois e por quê; o set tem passagens comentadas, curva de energia, "Organizar para mim" com desfazer, e exporta para Rekordbox (XML com grade e cues), M3U8, CSV e texto. Nada sai do aparelho; tudo fica salvo no navegador. Português e inglês, teclado completo, celular com painel deslizante.
- **Motor novo** (`public/dj/motor.js`): a análise antiga de tom não media altura de nota. Medido contra o Essentia em 103 faixas: BPM 92% (98% nas que não serviram de calibração), tom 65% idêntico e 78% compatível na roda, com selo "incerto" onde erra mais. Detector de qualidade acerta 8 de 8 casos, incluindo WAV e FLAC feitos de MP3.
- **Curadoria fora do ar público:** o painel e os dados (que estavam abertos no HTML e em três JSONs) foram para `public/dj/estudio/cofre.bin`, cifrado (AES-256-GCM, PBKDF2 600 mil rodadas). Abre em /dj/estudio com o código do `.env`; nenhum link aponta para lá. `node scripts/dj/trancar.mjs` regrava o cofre.
- **Segurança:** CSP estrita no /dj, `no-store` e `noindex` no estúdio, `.gitignore` barrando os JSONs da curadoria.
- **Testes:** `scripts/testes/dj.cjs` (81 conferências; Chromium, Firefox e WebKit). Pesquisa e decisões em `docs/DJ_PESQUISA.md`; operação em `docs/DJ.md`.

## 2026-12-08: pé na areia (branch `memoria-da-areia-2026-12-08`, sem merge)

- **Bateira, a companha:** os camaradas de cápsula deram lugar à companha de ardentia, corpos de pontos de luz com esqueleto, pé plantado, troca de peso e tranco com mola. Cada passo deixa pegada na areia. Só aparece no escuro: quando clareia, cada um se desfaz em faíscas e a sombra demora mais que o corpo.
- **Bateira, o fim:** a rede vem quase vazia ("uma nisquinha", a manta passou no cerco dos grandes). Segurar e soltar manda a luz do copo para o céu, onde ela vira a constelação do Espinhaço, a espinha da tainha em estrelas. Na aurora, o telão da orla acende o anúncio do RANCHO Residence Club ("Pé na areia. Vista mar definitiva. Últimas unidades").
- **Bateira, registro:** depois de escrever o nome, a pessoa escolhe a foto: olhar o mar (a companha na beira e a constelação) ou a cidade (o anúncio), e quanta noite levar (mais escuro, mais gente). A frase da aurora é a mesma impressa no registro.
- **Bateira, falas:** fala de Itajaí e da pesca da tainha em todas as horas (terral, mar de almirante, lestada, vento sul, cacau, cambar, pomboca e cilibrim, pombeiro, talha, quinhão, chineli, intizicar, bobiça), com legenda em inglês. Glossário e fontes em `docs/FALA_CAICARA.md`.
- **Obras:** oito títulos novos, com a nota curatorial explicando cada um (Ressaca, Sambaqui, Vista mar definitiva, Visibilidade zero, Escalada, Fração ideal, Antes da praia, Em conserva). Ids e endereços iguais; páginas e PDF regenerados.

## 2026-12-07: o arrastão na areia, o registro de cada noite e o rancho que vira galeria (branch, sem merge)

- **Bateira, 5h:** o arrastão agora é de praia. A bateira chega a remo, uma fila de camaradas puxa o cabo na areia e o copo da rede sai cheio de ardentia. A fila puxa sozinha; cada puxada da pessoa acelera, com coro, rangido e vibração. A luz da cidade volta junto com a rede.
- **Bateira, fim:** a pessoa escreve o nome na areia molhada com o dedo ou o mouse (ou digita, ou deixa só as pegadas) e a onda leva. O registro da noite é único: a foto de cima, o traço da noite inteira, a data, a lua daquela noite e o número da noite; papel ou cianótipo, story ou post, foto ou vídeo da onda; baixar, copiar ou compartilhar. Nada sai do aparelho sem a pessoa mandar.
- **Galeria, abertura:** a galeria abre por dentro do rancho de tábua, com luz nas frestas; quando a sala está pronta, a caiação corre pelas tábuas e o quarto se dissolve na galeria branca (ou preta). É o carregamento. Vindo da praia, a parede da passagem se funde nele.
- **Copy:** `docs/COPY.md` com todo o texto do site para revisão.

## 2026-12-06 (tarde): o barco com corpo, a tela de título e as duas travessias (no ar)

- **Bateira, piscadas pretas:** acabaram. A resolução adaptativa trocava o tamanho da tela depois do quadro desenhado; agora troca antes e não oscila.
- **Bateira, física:** o barco tem corpo (quilha, inércia, casco contra o contorno de cada forma, baque com atrito), balança com as ondas e aderna na curva. A rota sai de cada parada contornando a forma com 4,5 m de folga. As boias são corpos amarrados: o casco empurra, ela balança e toca.
- **Bateira, abertura:** tela de título de cinema, centrada, com tarjas, "Felipe Conceição apresenta" e o nome "Bateira" na água em Cormorant Garamond.
- **Passagens:** da praia para a galeria, as tábuas do rancho se fecham e a luz acende nas frestas; na galeria a parede abre como porta. Da praia para a Bateira, a noite cai e fica a lamparina; na Bateira a chama cresce com o carregamento e a noite se abre em íris.
- **Desempenho:** resolução de partida pelo tamanho da tela, MSAA e reflexo proporcionais.
- **Testes:** `tela.cjs` (quadros pretos), `rota.cjs` (folga da rota e navegação), `passagem.cjs` (as duas travessias), `saida.cjs`.

## 2026-12-06: a bateira de Itajaí, Balneário abandonado e o mar que acende a obra

- **Bateira, Espinhaço:** não some mais de uma vez na virada das 4h: segue nadando, desce e apaga devagar.
- **Bateira, falas:** as frases entre as obras no linguajar pexeiro de Itajaí (o inglês acompanha).
- **Bateira, barco:** casco de tábua com quina viva, fundo chato, roda de proa e espelho, como as bateiras de Itajaí e Bombinhas; cavernas, estrado, bancos, toletes, pintura gasta. Também na praia.
- **Bateira, cidade:** a costa é a meia-lua da Praia Central de Balneário Camboriú, abandonada: paredão de torres, gêmeas de coroa e roda-gigante na Barra Sul, bondinho no morro, ilhota, Cristo; vidro quebrado, topos comidos, esqueletos com grua, janelas acesas em bolsões.
- **Bateira, tarrafa:** voo com arco, giro, gomos e dobra; cai no mar e afunda em sino; uma onda de ardentia corre da rede até a forma e acende a obra.
- **Praia:** ondas com relevo, céu refletido, espuma e espraiado na areia; a câmera respira devagar.
- **Mar da Bateira:** mar de fundo e brilho do ar no horizonte.
- **Antes de publicar:** a canoa na areia também virou bateira; a praia ficou tão leve quanto antes (espuma só na beira); alvos de toque da galeria com 44 px; saída de segurança no lance da tarrafa; imagens de compartilhamento novas.

## 2026-12-05 (noite): o rancho de tábua e a Bateira mais limpa

- **Praia:** a casa de alvenaria virou um rancho de pesca caiçara, barraco de tábua em pé, cinza de maresia, esteios nos cantos. A luz de dentro é branca e escapa pelas frestas entre as tábuas, pela porta, pelas janelas e pelas juntas da telha; na areia ela deita em leque, uma listra por fresta, e cresce com a noite.
- **Bateira, abertura:** de cerca de 70 palavras para 25. A mesma forma da praia: *Ser levado*, uma pílula cheia "Sair para o mar", "10 min, com som", uma frase e três links (Obras, Como se pesca, Sobre). Os gestos saíram da abertura: a primeira hora ensina na água e a Ajuda guarda a tabela. O nome na água agora é "Bateira" em Fraunces, a mesma letra da praia (a Syne saiu da página).
- **Bateira, pausa:** "recomeçar a noite" saiu. A pausa diz o que cada coisa faz: "Continuar" (pílula), "Ir para outra hora" com uma ficha por hora (18h marcada como começo, a hora de agora destacada, o nome da hora sob o cursor), depois Obras, Como se pesca, Sobre, e "Trocar para a Galeria", "← Praia".
- **Bateira, HUD e fim:** no canto só "som" e "pausa" (obras e ajuda moram na pausa e nas teclas L e ?); hora em Space Mono e nome em itálico, como o kit manda. No fim: "Amanheceu", uma pílula "Guardar a fotografia" e "Pescar de novo, do começo". A interface é branca como a da praia; o âmbar ficou só para a lamparina e o que ela acende.
- **Testes:** `jornadas.cjs` com 38 conferências (abertura com até 30 palavras, uma pílula cheia, fichas de hora na pausa).

## 2026-12-05 (tarde): a casa na praia

- **Praia:** a galeria virou uma casa de pescador na areia, em perspectiva, com a meia-água em obra mostrando o cubo branco e as obras por dentro; bateira com lamparina e pescador; canoa na areia, pegadas até a porta, luz da porta de noite. Menos texto: modo, nome e ação; a frase de cada lado só aparece por aproximação. Clicar na casa ou no barco escolhe. Nova imagem de compartilhamento.
- **Galeria:** colisão com a medida real de cada objeto (vitrines, bancos, defletores, pedestais), deslizando na superfície; sem parede invisível a 3,5 m das paredes; o clique no chão para onde dá, sem travar.
- **Bateira:** ao fechar uma obra, a câmera voltava ao barco passando pela parada da obra seguinte (até 127 m longe); agora volta direto.

## 2026-12-05: mais intuitivo e mais limpo

- **Praia:** "As mesmas obras, de dois jeitos." vira a legenda central; sem dica fixa; "Sair para o mar" igual ao botão da Bateira; no celular, sem pictograma.
- **Galeria:** cartão de entrada com dois gestos; Ajuda com Ajustes (imagem, sala clara ou escura, movimento do celular); no celular, uma lista só (a gaveta) e três botões de 44 px; topo e barra sem estouro em nenhuma largura; filtro vazio escondido; nome da obra inteiro no cartão.
- **Bateira:** modo no mesmo itálico; nota de abertura em duas frases; rodapé com alvos de 44 px.
- **Testes:** `jornadas.cjs` (32 conferências de primeira visita) e `auditoria.cjs` (5 tamanhos de tela).
- Pesquisa, decisões e ideias para depois em [docs/ROADMAP_UX.md](docs/ROADMAP_UX.md) (Rodada 2).

## 2026-12-04: interface integrada

- **Praia:** portas que dizem o modo (*Andar livre, na areia* e *Ser levado, pelo mar*), pictogramas, um toque escolhe.
- **Galeria:** cartão de entrada que fica até a pessoa agir, topo limpo, Ajuda única (`?` ou `H`) com a qualidade da imagem, `L` para a lista, `Tab` livre para o teclado, ficha e ajuda da obra sem cobrir a barra.
- **Bateira:** abertura que diz o modo e avisa que a noite anda sozinha, HUD com o glossário comum, painel de Ajuda, ponte nomeada para a Galeria. Inglês completo.
- **Kit comum** (`src/nucleo/kit.css`) e glossário único de nomes e teclas nas três experiências.
- **Dados e textos:** sem download de vídeo inteiro (só cartaz); retrato no Sobre; "edição e valores sob consulta"; parágrafo de uso de IA em Processo e [declaração](docs/DECLARACAO_IA.md); currículo 2026 conferido; "por terra" virou "na beira"; afirmações de técnica sem prova removidas.
- **Docs:** README reescrito, glossário de controles, política de imprensa, checklist de publicação, histórico em `docs/historico/`, travessões removidos.

## 2026-12-03: a praia e a Bateira no ar

- A raiz virou a praia; ARDENTIA virou Bateira; acervo único trocável; páginas de obra, inglês, PDF, sitemap e 404 real.
