# A PRAIA, entrada do site

`/` é a linha da maré vista de cima. As mesmas obras dos dois lados: secas e em fileira na areia, nadando dentro da rede no mar. Mover o cursor ou arrastar o dedo move a maré, e as obras trocam de lado conforme a água passa.

| Gesto | Leva a |
| :- | :- |
| clicar na areia ou em "Galeria" | `/galeria/` |
| clicar no mar ou em "Bateira" | `/bateira/` |
| clicar numa obra seca | `/galeria/?obra=id` |
| clicar numa obra na água | `/bateira/?obra=id` |
| toque num lado | escolhe na hora (arrastar move a maré sem escolher) |
| setas, Tab, Enter | escolhem pelo teclado; as teclas aparecem quando o teclado é usado (não há outra dica fixa: cada porta tem seu botão) |

Cada porta diz o modo antes do nome: **Andar livre, na areia** (Galeria, "sem roteiro", pictograma de pegadas) e **Ser levado, pelo mar** (Bateira, "10 min, com som", pictograma da noite de 18h a 5h com o barco andando). No centro, sobre a linha da praia, a legenda "As mesmas obras, de dois jeitos." (no celular, no topo). Os botões dizem o mesmo verbo do destino: "Entrar na galeria" e "Sair para o mar" A interface usa o kit comum `src/nucleo/kit.css` (ver [ROADMAP_UX.md](ROADMAP_UX.md)).

Escolher lança a tarrafa gigante, que abre, cobre a tela e fecha. Termina na cor do destino (claro na galeria, breu no mar).

## Garantias

- Os dois caminhos são `<a>` no HTML: funcionam sem script, sem WebGL e com leitor de tela. Sem cena sobra o degradê de areia e mar.
- `prefers-reduced-motion`: cena parada, navegação direta.
- WebGL2 sem three: cerca de 20 KB de script comprimido. Resolução adaptativa.
- Endereços antigos da galeria na raiz (`/?view=media`, `/?view=archive`, `/?obra=`) vão para `/galeria/`.
- Quem parou a noite no meio vê "Voltar à noite de onde parou".
- A cor do texto sobre a areia troca com a maré no ponto em que os dois contrastes se igualam. Em repouso fica acima de 4,6; no pior instante da passagem, 4,0.

`/en/` é a mesma praia em inglês (`en/index.html`), com a Bateira já legendada.

Código: `src/praia/` (`cena.ts` GLSL e disposição, `main.ts` gesto, `praia.css`) e `index.html` (textos). Mostra até 12 obras.
