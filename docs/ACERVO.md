# ACERVO: trocar as obras

Uma fonte só, `src/data/acervo.json`, alimenta a praia, a galeria, a Bateira, as páginas das obras, o PDF, o media kit e o painel. Ver também [PAGINAS.md](PAGINAS.md). Qualquer proporção, vídeo ou imagem parada.

## Pelo painel (`/admin`)

1. Editar, criar, reordenar. Escolher "Lugar no mar" e a frase. Quem estava no lugar troca com a obra.
2. **Ver prévia no site**: o site inteiro mostra o rascunho, só neste navegador, com um aviso para sair.
3. **Baixar acervo.json** e substituir `src/data/acervo.json`. Entra no ar no próximo deploy.

## Pelo terminal

```
npm run acervo                                    # lista
npm run acervo -- trocar <id> <arquivo> --videoSrc cdn:videos/novo.mp4
npm run acervo -- adicionar <id> <arquivo> --titulo "..." --tecnica "..." --serie "..." --lugar pedra --fala "..."
npm run acervo -- lugar <id> <lugar>
npm run acervo -- ordem <id> <posicao>
npm run acervo -- remover <id>
npm run acervo -- cartoes                         # refaz as imagens de compartilhamento das obras
npm run acervo -- validar
npm run dossie                                    # refaz os PDFs
```

`trocar` e `adicionar` só leem o arquivo e geram em `public/bateira/obras/` a versão leve (720 px, muda), o cartaz e a miniatura, mais o cartão de compartilhamento. Detectam se há som. Mudar o texto em português apaga o inglês da obra, para não ficar tradução velha: preencher de novo em `en`. Sem `--videoSrc` a galeria também usa a versão leve, sem som.

## Campos

| Campo | Uso |
| :- | :- |
| `imageSrc`, `previewSrc`, `videoSrc` | `cdn:` Bunny, `mar:` `/bateira/obras`, `site:` raiz pública, ou `https://` |
| `leve` | nome base da versão leve (mp4, jpg, -mini.jpg). Opcional: sem ele a Bateira usa o vídeo do Bunny |
| `aspectRatio`, `aspectRatioNum` | proporção real |
| `mar.lugar` | um dos dez lugares, `barco` (vela de barco fundeado), `fora` (só na galeria) ou vazio (primeiro vago) |
| `mar.fala` | frase curta ao lado da obra no mar |
| `tecnica` | técnica para ficha, edital e PDF (o painel avisa quando falta) |
| `en` | `title`, `tecnica`, `description`, `curatorialNotes`, `fala` em inglês; sem eles aparece o português |
| `status: "hidden"` | fora de tudo |

## Trocar sem deploy (opcional)

Definir `VITE_ACERVO_URL` no build com o endereço de um `acervo.json` (por exemplo no Bunny). O site lê esse arquivo na abertura; se falhar em 2 s, usa o que foi embutido. As mídias novas precisam estar no Bunny.

## O que acontece com erro

JSON inválido: vale o embutido. Obra sem id, sem imagem ou com caminho estranho: fica de fora e o resto abre. Vídeo que não carrega: aparece o cartaz. `npm run acervo -- validar` acusa antes.
