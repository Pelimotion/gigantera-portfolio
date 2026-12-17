# BATEIRA, uma noite de pesca entre as obras

Experiência em `/bateira/`. Bateira é o nome do barco pequeno, de tábua, de quem pesca perto de casa. O visitante sai sozinho numa noite de lua nova e pesca obras com tarrafa. O mesmo acervo está na galeria (`/galeria/`), vista da areia. A entrada do site (`/`) é a praia entre as duas: ver [PRAIA.md](PRAIA.md).

## Ideia

Ardentia é o mar que acende quando se mexe nele, a luz que o pescador usa para achar o cardume. Só existe para quem apaga a própria lanterna.

- **segurar** acende a lamparina e arma a tarrafa: a forma no escuro aparece;
- **soltar sobre a forma** lança a tarrafa: ela cai no mar, a água leva uma onda de ardentia até a forma e a obra acende, inteira e limpa;
- **no escuro** a bateira anda, o mar acende, a música abre.

Para ver é preciso gastar luz. A luz não se cria, muda de dono: o que se gasta vira janela acesa na cidade. A balança no rodapé (mar, cidade) é o único número.

## Pesca artesanal

| Elemento | Onde |
| :- | :- |
| tarrafa, chumbada, fieira | `tarrafa.ts`: o lance em arco, a abertura torta, a queda no mar em sino; a onda até a forma em `main.ts` (`caiu`, `passoOnda`) |
| bateira de tábua (Itajaí, Bombinhas) | `suportes.ts` (`secaoBateira`, casco de quina viva) e `canoa.ts` (cavernas, estrado, bancos) |
| a costa: Balneário Camboriú abandonada | `cidade.ts` (meia-lua da Praia Central, Barra Sul, bondinho, roda-gigante, Cristo) |
| vigia na pedra, com lanterna e apupo ("úúú!") | `pesca.ts`, anuncia cada obra como cardume |
| arrastão de praia, cortiças, camaradas puxando o cabo | última hora (5h), na areia (`praia.ts`): a bateira encalha, a fila de camaradas puxa o cabo, as cortiças fecham a meia-lua e o copo sai na beira. A fila puxa sozinha; a pessoa acelera |
| quinhão | o registro final (`registro.ts`): a parte que cabe a cada um, diferente em cada noite |
| tainha | o Espinhaço, às 4h, e o cardume |

Termos checados em fonte: vigia ou olheiro, apupo, lanço, quinhão, camaradas, patrão, fieira, chumbada, "mostrar peixe". "Manta" tem fonte (Tainhas ao Vento: quantidade entre magote e cardume). "Por fora" fica: no uso náutico é o lado do mar, oposto à costa. "Por terra" não tinha fonte e virou "na beira" (2026-12-04).

**Interface (2026-12-04):** a abertura diz o modo ("Ser levado, pelo mar"), avisa que a noite anda sozinha para quem só quer assistir e mostra as teclas. HUD com o glossário comum (som M, obras L, ajuda ?, menu Esc), painel de Ajuda (? ou H) e ponte nomeada para a Galeria na abertura, na ajuda, na pausa e no fim.

## Horas e lugares

Os **lugares são fixos** e as **obras são trocáveis** (ver [ACERVO.md](ACERVO.md)). Lugar sem obra some da noite; obra além dos dez lugares vira vela de barco fundeado.

18h `vela`, 19h `pedra`, 20h `cais`, 21h `cerracao`, 22h `procissao`, 23h `rede`, 0h `casco`, 1h `torre`, 2h `lanco`, 3h `tubos`, 4h a escultura Espinhaço, 5h o arrastão.

## Controles

Segurar e soltar (clique, dedo ou espaço). Cursor aponta e inclina o rumo.

Desde a rodada 11, perto de uma forma (a 16 m dela ou na mira), segurar em qualquer ponto da tela carrega o anel em cerca de 1 s (`CARGA` em `main.ts`), sem depender de o cursor estar sobre a forma: a câmera já a enquadra, e o cursor só escolhe de que lado a obra sobe. Armado antes de o barco chegar, soltar guarda o lance (`pendente`) e a bateira apressa; a tarrafa sai na chegada. Cheio e ainda segurando, sai 1 s depois. Soltar cedo deixa a carga cair devagar (0,25 por segundo), sem zerar. No toque, perto da forma, o dedo que escorrega continua segurando.

A cerração (21h) é a única forma sem parede: a obra cai em fatias de névoa com `materia({ limpo: '.45' })` (a obra nunca limpa por inteiro), a máscara esfiapa nas bordas (`#define NEVOA` em `imagemEm`) e o pós-processamento não emoldura a obra (`uMoldura` 0). Véus (`veu()`) na frente e atrás e névoa rasteira na água; o facho do farol é um cone fino na lente e largo longe, e a função `facho()` acende a névoa onde ele passa. `E` obra inteira com som, `I` índice, `M` mudo, `Esc` pausa. Sem entrada por 6 s a noite anda sozinha. `?obra=id` abre na hora da obra, `?hora=0..11`, `?auto`, `?teste` (expõe `window.__bateira`), `?fixo`.

## Código (`src/bateira/`)

| Arquivo | Papel |
| :- | :- |
| `roteiro.ts` | **todo o texto, horas, céus, boias, lugares** |
| `idioma.ts` | inglês como legenda: dicionário, `?lang=en` ou `?lang=pt`, lembra a escolha. Frase nova em `roteiro.ts` ou `interface.ts` precisa entrar aqui (`__bateira.faltam()` lista as que faltam) |
| `main.ts` | fases (deriva, mira, lance, pega, remanso, mão, aurora, fim), câmera |
| `rota.ts`, `pegadas.ts` | a rota e o contorno de cada forma na linha d'água; a saída de cada parada é alargada até passar a 4,5 m de tudo; barquinhos e caixas soltos saem do canal |
| `fisica.ts` | o casco (corpo rígido 2D com quilha, inércia de giro, cinco círculos contra caixas e rodas, choque com atrito e baque), arfagem, caturro e balanço pelas ondas, e as boias amarradas que o casco empurra |
| `tarrafa.ts`, `pesca.ts` | a rede, o vigia, o arrastão |
| `luz.ts`, `mar.ts`, `suportes.ts`, `cidade.ts`, `canoa.ts`, `vida.ts` | cena |
| `praia.ts`, `costa.ts` | o fim na areia: a costa comum (`costaX`, `alturaAreia`, o mesmo GLSL na areia e no mar), o cabo, as cortiças, o copo, a areia molhada com espraiado, as pegadas carimbadas numa textura (`pisar`, a onda lava), o nome escrito e girado para quem olha |
| `companha.ts` | a companha de ardentia: esqueleto por pessoa com IK de dois ossos, pé plantado (troca o passo pelo erro maior, carimba a pegada ao assentar), tranco com mola, corpo de pontos calculado na CPU (cerca de 700 por pessoa, 55% no celular), chapéu em metade deles. Modos `puxa`, `volta` e `beira`; na beira, em retrato, a fila aperta (`espalhar`) |
| `constelacao.ts` | a espinha do Espinhaço como constelação: cerca de 170 estrelas por agrupamento em grade do `espinhaco.bin`, linhas por árvore mínima entre vizinhas; nasce do copo em curva e se posiciona no céu (`posicionar`), em outro enquadramento na foto |
| `registro.ts` | o quinhão: compõe a foto com o painel (traço, data, lua, número), papel ou cianótipo, story ou post, grava o vídeo da onda, baixa, copia e compartilha |
| `imagem.ts`, `som.ts`, `interface.ts`, `bateira.css` | imagem final, áudio, DOM |

`src/nucleo/` é comum: robustez, entrada, GLSL, Espinhaço.

## O fim (5h, areia, céu, aurora, registro)

Rodada 8: a companha só aparece no escuro. Roteiro e motivos em [ROADMAP_RODADA8.md](historico/ROADMAP_RODADA8.md); falas e fontes em [FALA_CAICARA.md](FALA_CAICARA.md).

1. **Chegada:** seca a pomboca, a bateira vem a remo e encalha; plano alto.
2. **Puxada:** o cabo tem velocidade (`vCabo`), que vira caminho da rede (`veio`, 27 m de percurso). Sozinha a companha puxa a 0,24 m/s e sobe até 0,99 entre 24 e 46 s; cada puxada (arrastar para baixo, dedo ou espaço) soma um puxão. A luz da cidade cai no mesmo passo (`cid = cidadeMao * (1 - veio)`) e volta como pontos para o copo. Acaba com a rede inteira ou aos 75 s.
3. **O copo:** vem "uma nisquinha". A companha larga o cabo e vai ficar em pé na beira, olhando o mar.
4. **O céu:** segurar carrega (`carga`), soltar manda a luz do copo para cima (`soltarCeu`); a constelação do Espinhaço nasce do copo. Sem gesto, sobe sozinha (inatividade, 40 s ou modo automático).
5. **Aurora:** clareia; a companha se desfaz em faíscas, a sombra demora mais que o corpo; aos 8,5 s o telão da orla acende o anúncio (`cidade.anuncio`), e a câmera vira para ele. A frase final (`fraseFim`, "sobra" ou "arde") é escolhida aqui e é a mesma impressa no registro.
6. **Areia, etapa 1:** de cima, a pessoa escreve o nome (dedo, mouse, ou digita) ou deixa só as pegadas, e toca "Pronto".
7. **Areia, etapa 2, Pé na areia:** câmera baixa atrás do nome. Para onde olhar: o mar (companha na beira, constelação) ou a cidade (telão com o anúncio); luz de noite a dia (`noiteReg`): mais escuro, mais gente. "Pode vir a onda" lava o nome e faz a foto.
8. **Registro:** ver `registro.ts`. O nome fica só no canvas do aparelho.

Ganchos de teste: `__bateira.fimDireto()` pula para a areia; `estado()` traz `subiu`, `tSubiu`, `olhar`, `noite`, `estrelas`.

## Regras

1. Com a obra inteira (`uLimpo` = 1) nada a cobre nem a trata: nem grão, nem vinheta, nem cor.
2. Um vídeo de obra por vez.
3. Nenhum material pode ler o mapa de sombra que está sendo escrito.
4. Nenhum material pode ler o reflexo do mar no passe em que ele é desenhado: ponha o objeto em `mar.ocultos`.
5. Em GLSL e em JS de uma linha só, comentário é `/* */`.
4. Tudo que fica debaixo da água usa layer 2.
5. `ShaderPass` recebe sempre um `ShaderMaterial` pronto.
6. `medirObra` aceita qualquer proporção. Em paisagem a obra ocupa até 43% da largura: a ficha e a frase moram dos lados.
7. Resolução adaptativa (`Qualidade.tique`) só no começo do quadro: trocar o tamanho do canvas depois de desenhar mostra um quadro preto.
8. Forma nova ou objeto no mar: contorno em `pegadas.ts` (ou `OBSTACULOS.push` com `noMundo`), e `node scripts/testes/rota.cjs nav` confere a folga.
