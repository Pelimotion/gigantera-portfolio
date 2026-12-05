# Mudanças

Formato livre, mais novo primeiro. Detalhes e decisões em [docs/RETOMADA.md](docs/RETOMADA.md) e [docs/ROADMAP_UX.md](docs/ROADMAP_UX.md).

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
