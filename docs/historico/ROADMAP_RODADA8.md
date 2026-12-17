# Rodada 8: Pé na areia

Branch `memoria-da-areia-2026-12-08` (sai da rodada 7, commit a719ed3). Sem merge: publicar só com o OK do Felipe.

**Estado (2026-12-08):** etapas 1 a 8 feitas e verificadas contra o build (resultado em "Rodada 8" de [ROADMAP_UX.md](../ROADMAP_UX.md)). Falta a etapa 9, que depende do OK dele.

## O pedido (2026-12-08)

1. O fim está pouco impactante, visual e criativamente.
2. Os personagens têm qualidade gráfica baixa, animação travada e pouco realista.
3. Os pescadores e caiçaras devem aparecer (direta ou indiretamente) como quem está perdendo ou já perdeu o lugar (casa, trabalho, cultura) para a especulação imobiliária e para a pesca industrial. Sem ser literalmente político: sarcasmo, realismo capitalista, nada de termo direto.
4. A pessoa deve ter algum controle na cena final e no registro que leva.
5. Usar a escultura Espinhaço (modelo 3D da espinha de tainha), por exemplo como constelação.
6. Narrativa com fala caiçara catarinense e itajaiense de verdade: tempo, condição de trabalho, gíria do dia a dia ("tá vindo uma lestada aí", "isso aí é vento sul, vai dá tainha!", "vai cair um cacau", cambar, chineli, intizicar, bobiça). Pesquisa regional mais funda.
7. Renomear as obras com nome genérico ou superficial, entendendo cada proposta, sem clichê.

## A ideia central

**A companha só aparece no escuro.** A regra da noite inteira é "o mar tá cheio de uma luz que só aparece pra quem apaga a sua". O fim estende a regra às pessoas: a companha (a turma de terra que puxa a rede) é feita da mesma ardentia. Ela existe, puxa, canta, mas só se vê no escuro. Quando clareia, some. Ficam as pegadas, as sombras e o cabo largado na areia, e o dia mostra o que tomou o lugar: as torres acesas pelo sol e um anúncio.

Isso resolve três coisas de uma vez:
- **o personagem**: em vez de boneco de cápsula tentando parecer gente, um corpo de pontos de luz, como o próprio Espinhaço. Não precisa de rosto nem de roupa; precisa de peso, passo e ritmo. A animação ganha pé plantado (o pé não escorrega na areia), troca de peso, corpo que inclina no tranco e volta;
- **a perda sem discurso**: ninguém fala de especulação. O dia apaga a companha e acende o anúncio;
- **o controle**: no registro, a pessoa escolhe quanta noite quer levar. Mais escuro, mais gente aparece.

## O fim, novo roteiro

| Tempo | O que acontece | Controle da pessoa |
| :- | :- | :- |
| 5h, no mar | a pomboca (lamparina de querosene) seca; a bateira vai a remo para a areia | nenhum, é passagem |
| Chegada | a bateira encalha; a companha de ardentia já está no cabo, nas duas pernas da rede | nenhum |
| Puxada | a companha puxa sozinha, devagar; cada puxada da pessoa dá um tranco. As janelas da cidade apagam no passo em que o copo chega | puxar (arrastar para baixo, dedo, espaço) |
| O copo | chega "uma nisquinha": a manta passou por fora, no cerco dos grandes. A luz que veio no copo é a única coisa grande da noite | nenhum |
| A constelação | a pessoa segura e solta: a luz do copo sobe e vira a **constelação do Espinhaço**, a espinha de tainha desenhada em estrelas sobre o mar | segurar e soltar (o mesmo gesto da tarrafa) |
| Aurora | o sol sai do mar; a companha some, um por um; as sombras ficam um instante a mais que os corpos; as torres pegam o sol e um letreiro acende: **RANCHO Residence, pé na areia, vista mar definitiva, últimas unidades** | nenhum |
| Pé na areia (registro) | a pessoa escreve o nome na areia molhada, escolhe para onde olha (o mar com a constelação, ou a cidade com o letreiro) e quanto escuro quer: no escuro a companha volta em pé na beira, no claro só ficam as pegadas | escrever, olhar (mar ou cidade), luz (noite a dia) |
| A onda | leva o nome e as pegadas; a foto é feita, o vídeo grava a onda | baixar, copiar, compartilhar |

O sarcasmo mora nos detalhes, nunca dito: o letreiro usa o nome "Rancho" (o rancho de pesca virou marca de condomínio), o logotipo é uma tarrafa dourada, e "últimas unidades" vale para os apartamentos e para a companha. O rádio da barra, a voz que administra, agradece a luz.

## Etapas

### 1. Pesquisa regional (feito)
[FALA_CAICARA.md](../FALA_CAICARA.md): glossário com fonte (Itajaipedia, dicionários peixeiros de Itajaí, NEA UFSC), o que já existe nas falas e o que entra.

### 2. Falas da noite, hora a hora (`roteiro.ts`, `idioma.ts`)
- Cada hora ganha uma fala de tempo (lestada, vento sul, cacau, viração, terral, cabeça de vento, tribuzana, mar de almirante) e, onde couber, uma de trabalho (pomboca contra cilibrim, cerco dos grandes, pombeiro, talha, nisquinha, tranqueira, quinhão).
- Gíria do cotidiano no meio da fala, sem virar dicionário: tás tolo, ó, entendesse, não tem?, eh eh, chineli, intizicar, bobiça, cambar, entrou areia, segue reto toda vida, bagrinho.
- Inglês como legenda, com o mesmo tom (sem tentar traduzir a gíria ao pé da letra).
- Conferir com `__bateira.faltam()` vazio.

### 3. As obras com nome novo (`src/data/acervo.json`)
Ids não mudam (links continuam valendo). Título, título em inglês e a nota curatorial que explica o nome. Tabela e motivos em [FALA_CAICARA.md](../FALA_CAICARA.md#obras-nomes-novos). Regenerar páginas e PDF.

### 4. A companha de ardentia (`praia.ts`, classe `Companha`)
- Esqueleto por pessoa (bacia, tronco, cabeça, braços e pernas com IK de dois ossos), animado por: pé plantado com troca de passo por distância, tranco do cabo com mola (inclinação e volta), respiração, cabeça que acompanha, atraso individual.
- Corpo em pontos (cerca de 550 por pessoa no computador, 300 no celular), calculados na CPU a partir dos ossos, desenhados aditivos com cintilação de ardentia; somem com o dia (`uDia`) e com o controle de luz do registro.
- Pegadas de verdade: cada pé que assenta carimba uma pegada numa textura da areia; a onda do fim lava.
- Sombras sem corpo: a sombra de cada um demora mais que o corpo para sumir.

### 5. A constelação do Espinhaço (`constelacao.ts`)
- Do modelo da escultura (`espinhaco.bin`, já carregado), cerca de 170 estrelas por agrupamento em grade; linhas por árvore mínima entre vizinhas, como desenho de constelação.
- Nasce do copo: cada estrela sobe numa curva e acende quando chega; depois as linhas aparecem.
- Fica no céu por cima do mar, longe do sol; vale para o registro.

### 6. O letreiro (`cidade.ts`)
- Na aurora o telão deixa o vídeo e mostra o anúncio desenhado em canvas: tarrafa dourada, "RANCHO Residence Club", "pé na areia · vista mar definitiva", "últimas unidades".

### 7. O registro com controle (`main.ts`, `interface.ts`, `registro.ts`)
- Câmera baixa na areia: olhando o mar (nome embaixo, mar no meio, constelação em cima) ou a cidade (nome embaixo, torres e letreiro em cima). O nome é lido direito dos dois lados.
- Controle de luz, de "noite" a "dia", com a dica "mais escuro, mais gente".
- Compartilhamento como antes (papel, cianótipo, story, post, vídeo da onda).

### 8. Testes e documentação
- `final.cjs` com as fases novas (constelação, olhar, luz), `jornadas.cjs`, `paginas.cjs`, `bateira.cjs`, `tela.cjs`, `auditoria.cjs`, fps lado a lado com `main`.
- COPY.md, BATEIRA.md, RETOMADA.md, CHANGELOG.

### 9. Publicação (com o Felipe)
Tag `producao/antes-do-pe-na-areia-2026-12-08` no `main` atual, merge, e a bateria de testes repetida contra produção. Só depois do OK.

## Para olhar com o Felipe

- Os nomes novos das obras (a lista tem o motivo de cada um; dá para trocar qualquer um).
- O letreiro: o tom do sarcasmo ("RANCHO Residence Club") e se a palavra "últimas unidades" pesa demais ou de menos.
- O ouvido de Itajaí nas falas novas.
