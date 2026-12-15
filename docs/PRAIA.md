# A PRAIA, entrada do site

`/` é a beira vista do alto, em perspectiva (câmera oblíqua, cerca de 52 graus, que gira um pouco com o cursor e respira sozinha devagar). Na areia, **a galeria é um rancho de pesca caiçara**: barraco de tábua em pé, cinza de maresia, esteios roliços nos cantos, porta e janela pintadas de azul, telha capa e canal. Entre uma tábua e outra fica a fresta, e por ela escapa a luz branca de dentro; a luz também sai pela porta, pelas janelas e, de noite, pelas juntas da telha. A meia-água que olha para quem chega está sendo refeita (caibro e ripa à mostra, telhas soltas, telhas empilhadas na areia, uma escada encostada), e por ela se vê por dentro o branco caiado com as obras em painéis de pé, em zigue-zague como as vitrines da galeria 3D, o trilho de luz e os focos. Pegadas levam até a porta. Na areia a luz das frestas deita em leque, uma listra por fresta, a partir do meio do rancho; de dia é um fio, de noite é o que mais brilha na areia. Ao lado, uma canoa caiçara sobre dois rolos. No mar, ondas que empinam e quebram na beira e sobem na areia (o espraiado), e **a bateira** de tábua, com quina e espelho de popa, com a lamparina e o pescador de chapéu, e a rede de cortiça com as mesmas obras nadando.

**Luz de cinema (rodada 10):** a cena é desenhada fora da tela com antisserrilhado e volta com brilho que vaza das luzes, raios do rancho e da lamparina atravessando a bruma (em 1/4 da resolução), risco de lente na lamparina, curva de filme, sombras frias e luzes quentes, vinheta, grão e desvio de cor nas bordas (`src/praia/filme.ts`; sem suporte, desenha direto). De dia, sombras de nuvem atravessam a praia. A câmera segue o cursor com mola amortecida: giro de até 0,17 rad, inclinação de 0,075 e um pouco de aproximação.

Mover o cursor ou arrastar o dedo move a maré e a hora: dia do lado da casa, noite do lado do barco (o rancho acende por dentro, as frestas e as listras na areia crescem, a ardentia acorda na rede).

| Gesto | Leva a |
| :- | :- |
| clicar na casa, na areia ou em "Galeria" | `/galeria/` |
| clicar na bateira, no mar ou em "Bateira" | `/bateira/` |
| toque | escolhe na hora (arrastar move a maré sem escolher) |
| setas, Tab, Enter | escolhem pelo teclado; as teclas aparecem quando o teclado é usado |

**Pouco texto, o resto por aproximação.** Em repouso, cada lado diz só o modo, o nome e a ação: *Andar livre* / **Galeria** / "Entrar na galeria", "sem roteiro"; *Ser levado* / **Bateira** / "Sair para o mar", "10 min, com som". A frase que explica ("Um rancho de pesca, de tábua, com as obras lá dentro..." e "As mesmas obras, numa noite de pesca guiada...") só aparece para quem chega perto: cursor no nome, na casa ou no barco, ou foco do teclado. No toque ela não aparece na tela, mas continua no nome acessível do link. Saíram a legenda central e os pictogramas: a cena mostra o que eles diziam.

A composição se monta pelos textos: a casa cai sobre o nome Galeria e o barco sobre o nome Bateira, na faixa que os textos deixam livre; a escala se ajusta para a casa caber e ela nunca sai pela borda. Em retrato, o mar fica em cima (com a Bateira) e a areia embaixo.

Escolher lança a tarrafa gigante, que abre, cobre a tela e fecha. Termina na cor do destino (claro na galeria, breu no mar).

## Garantias

- Os dois caminhos são `<a>` no HTML: funcionam sem script, sem WebGL e com leitor de tela. Sem cena sobra o degradê de areia e mar.
- `prefers-reduced-motion`: cena parada, navegação direta.
- WebGL2 sem three: cerca de 20 KB de script comprimido (19 KB em 2026-12-05, com a casa). Resolução adaptativa. O rancho e as canoas são malhas montadas no código (`casa.ts`); as frestas são do shader (a tábua mede `CASA.tabua`, e o chão usa a mesma conta para as listras), com sombra projetada no chão (estêncil) e MSAA.
- Endereços antigos da galeria na raiz (`/?view=media`, `/?view=archive`, `/?obra=`) vão para `/galeria/`.
- Quem parou a noite no meio vê "Voltar à noite de onde parou".
- A cor do texto sobre a areia troca com a maré no ponto em que os dois contrastes se igualam, e um halo discreto na cor oposta segura a leitura. Medido em 2026-12-05 (fundo sem o halo): em repouso (maré 0,35 a 0,49) acima de 4,7; no instante da passagem (maré perto de 0,6), 3,6.

`/en/` é a mesma praia em inglês (`en/index.html`), com a Bateira já legendada.

Código: `src/praia/` (`cena.ts` câmera, chão e desenho; `casa.ts` geometria do rancho e das canoas; `main.ts` gesto e composição; `praia.css`) e `index.html` (textos). Sem obras na entrada desde a rodada 10 (2026-12-15): nome e clique de obra aqui confundiam; a casa acende por dentro vazia e a rede gira só com os peixes de ardentia.
