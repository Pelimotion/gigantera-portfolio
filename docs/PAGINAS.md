# PÁGINAS DAS OBRAS, SOBRE E DOSSIÊ

Para quem chega por link, busca, edital ou imprensa e precisa da ficha sem passar pela experiência. Sem senha, sem script obrigatório.

| Endereço | Conteúdo |
| :- | :- |
| `/obras/`, `/en/works/` | índice por série |
| `/obras/<id>/`, `/en/works/<id>/` | vídeo, ficha técnica, texto, crédito, imagem de compartilhamento própria |
| `/sobre/`, `/en/about/` | biografia, declaração, processo, currículo, contato |
| `/dossie/gigantera-portfolio-{pt,en}.pdf` | portfólio em PDF |
| `/en/` | a praia em inglês |
| `404.html`, `sitemap.xml`, `robots.txt` | gerados no build |

`scripts/paginas.mjs` gera tudo no build a partir de `src/data/acervo.json` e `src/data/textos.json`. **Nunca editar em `dist/`.** Mudou obra ou texto: `npm run dossie` refaz os PDFs (precisa do Chromium do Mac), e o build refaz o resto.

`vercel.json` não tem mais regra que devolve a raiz para qualquer endereço: o que não existe responde 404. Rota nova precisa de arquivo ou rewrite próprio.

## De onde vem cada texto

- pt: `textos.json` e as fichas já existentes do artista. en: tradução.
- O currículo só tem o que há em fonte (vault ou publicação). Não há edição, preço, formato de master nem especificação inventada.
- Série, técnica e duração saem do `acervo.json`. Resolução e peso dos arquivos foram medidos.
