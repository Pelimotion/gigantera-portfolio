# /dj: estúdio de curadoria público, pendrive e set privado

## O que é

- **gigantera.xyz/dj**: estúdio de curadoria para qualquer pessoa, sem conta. Quatro abas:
  - **Radar**: sets novos ou populares do Mixcloud por gênero (API oficial), downloads grátis escolhidos pelo gosto de quem usa (gênero escolhido ou o que está na caixa) e as faixas mais tocadas nos sets escaneados (pesa DJs diferentes acima de repetição do mesmo DJ; cada scan da pessoa entra na conta do aparelho dela).
  - **Scanner**: link do Mixcloud (lê a tracklist oficial ou a descrição), YouTube (descrição e comentários, se `YT_API_KEY` estiver na Vercel; sem ela, pede para colar), SoundCloud (só título; pede para colar) ou tracklist colada. Cada faixa sai com prévia de 30 s e capa do Deezer, download grátis quando está no catálogo e busca em Bandcamp, SoundCloud, Beatport, Juno, Discogs e YouTube.
  - **Varredura na hora** ("Varrer a internet agora" na aba Grátis, "Varrer downloads grátis" no resultado do Scanner, e a busca sem resultado oferece varrer): `api/dj/varrer.js` consulta ao mesmo tempo Audius, Internet Archive (netlabels) e hearthis.at, todos por API pública e oficial, e traz só faixas que o artista liberou para baixar (sets, podcasts e mixtapes ficam de fora). O que é achado entra no catálogo daquele aparelho (localStorage, até 600) e passa a valer no scanner.
  - **Grátis**: o catálogo de downloads gratuitos achados pelo pipeline da Curadoria (Creative Commons, Bandcamp "pague quanto quiser", gates do Hypeddit/ToneDen, download na página), com busca, filtros por acesso, gênero e qualidade, e ordem "para você". O filtro fica no link.
  - **Caixa**: as faixas guardadas (localStorage), com lista para copiar, planilha e atalho para o pendrive.
- **gigantera.xyz/dj/pendrive**: a ferramenta de preparar o pendrive (BPM, tom, energia, qualidade, set e exportação para Rekordbox) que antes era a página principal. Tudo roda no aparelho.
- **gigantera.xyz/dj/estudio**: o set pessoal do Felipe, cifrado. Nenhum link aponta para lá. Abre com o código do `.env` (`DJ_ESTUDIO_CODIGO`) e permite editar, adicionar (arquivo ou arrastar), tirar, mover de pasta, dar nota e cor, ouvir, baixar backup cifrado e montar o pendrive (copia as faixas da pasta da curadoria para o pendrive e grava `rekordbox.xml` e uma playlist por pasta). Precisa de Chrome ou Edge no computador para gravar em pastas.

Pesquisa e validação do motor: `docs/DJ_PESQUISA.md`.

## Arquivos

| arquivo | papel |
|---|---|
| `public/dj/index.html`, `curadoria.css`, `curadoria.js` | estúdio público (abas, tocador, caixa, rotas por `#`) |
| `public/dj/inteligencia.js` | leitor de tracklist, limpeza de títulos, comparação aproximada, busca, perfil de gosto, radar. Sem DOM: roda no navegador, nas funções e no script |
| `public/dj/dados/radar.json` | foto pública do radar (downloads e sets). Gerado, não editar |
| `api/dj/sets.js`, `faixa.js`, `scan.js`, `api/_dj.js` | funções da Vercel: Mixcloud, Deezer, YouTube (oficial) e oEmbed. Cache na borda |
| `public/dj/pendrive/index.html` + `app.js`, `motor.js`, `analise.worker.js`, `tags.js`, `exportar.js`, `exemplos.js`, `textos.js`, `dj.css` | ferramenta de pendrive |
| `public/dj/estudio/index.html`, `abrir.js` | desbloqueio |
| `public/dj/estudio/cofre.bin` | dados do set cifrados (AES-256-GCM, PBKDF2-SHA256 600 mil rodadas) |
| `public/dj/estudio/meu-set.js`, `meu-set.css` | interface do set. Pública, mas não mostra nada sem o cofre aberto |

`vercel.json`: CSP no `/dj` liberando só capas e prévias do Deezer, capas do Mixcloud/YouTube e o player do Mixcloud; CSP estrita no `/dj/pendrive`; `no-store` e `noindex` no estúdio; cache curto no `radar.json`.

## Atualizar

**Radar público** (depois que o pipeline da Curadoria achar coisas novas):

```
node scripts/dj/publicar_radar.mjs    # lê Curadoria Musical/radar_sets e grava public/dj/dados/radar.json
```

Só entra o que já é público: downloads com link https estável (links do googlevideo e de stream que expiram ficam de fora), sem artista genérico nem título que seja só propaganda, e sets com link de origem e artista em pelo menos 60% das linhas (os capítulos automáticos do YouTube, tipo "Opening rhythmic sequence", não passam; os sets da pasta `exemplos` também não). Commitar `radar.json`.

**Set privado** (depois de mudar o `manifest_curadoria.json`):

```
node scripts/dj/trancar.mjs           # regrava public/dj/estudio/cofre.bin com o código do .env
```

As edições feitas no navegador ficam cifradas no IndexedDB daquele aparelho. Quando o cofre é regravado, as faixas novas do pipeline entram no set editado, menos as que foram tiradas. Para levar edições a outro aparelho: Mais > Baixar backup cifrado, e Restaurar no outro. **Nunca** copiar o manifesto nem os JSONs da Curadoria para `public/`: o repositório é público.

Trocar o código: apagar `DJ_ESTUDIO_CODIGO` e `DJ_ESTUDIO_SAL` do `.env` e rodar `trancar.mjs`. Edições salvas com o código antigo deixam de abrir (baixe um backup antes, restaure depois: o backup também é cifrado com o código antigo, então exporte a planilha se for trocar).

**Ouvir o áudio (reconhecimento tipo Shazam)**: `api/dj/ouvir.js` manda o link do YouTube para o File Scanning do ACRCloud, que busca o áudio por conta própria, varre o set inteiro em janelas de 10 s e devolve cada faixa com o minuto em que tocou. O site acompanha a cada 8 s; a pessoa pode sair e voltar (o trabalho fica lembrado no aparelho). O mesmo vídeo nunca é pago duas vezes (o arquivo no ACRCloud se chama `yt:<id do vídeo>` e é reaproveitado), e há um teto de sets novos por dia (`ACR_LIMITE_DIA`, padrão 40). Janelas seguidas da mesma faixa viram uma linha; acerto isolado de 10 s com nota abaixo de 80 é descartado. Sem as variáveis, o botão some e o scanner funciona como antes.

Configurar:
1. Criar conta em https://console.acrcloud.com/signup (14 dias grátis, sem cartão; depois paga por hora varrida).
2. Em https://console.acrcloud.com/account#/developer, criar um token da Console API e copiar.
3. Rodar `ACR_TOKEN=<token> node scripts/dj/acr_container.mjs` (cria o container "gigantera-dj" em eu-west-1 e imprime `ACR_CONTAINER` e `ACR_REGION`).
4. `vercel env add ACR_TOKEN production`, `vercel env add ACR_CONTAINER production`, `vercel env add ACR_REGION production` e um novo deploy.

**YouTube no scanner**: com `YT_API_KEY` (YouTube Data API v3, grátis) nas variáveis de ambiente da Vercel, qualquer pessoa cola o link (watch, youtu.be, live, shorts) e o scanner lê a descrição e os 40 comentários mais relevantes, ficando com o texto que tem mais faixas (capítulos automáticos sem artista não contam). Cada scan gasta 2 de 10 mil unidades diárias da cota, e o cache da borda guarda o resultado por 1 hora. Sem a chave, o scanner pede para colar a tracklist. Para criar: console.cloud.google.com > APIs e serviços > ativar "YouTube Data API v3" > Credenciais > Criar chave de API (restringir à YouTube Data API v3). Depois: `vercel env add YT_API_KEY production` e um novo deploy.

## Testes

```
npm run build && node <servidor que imite a Vercel, com /api> # ou vercel dev
PORTA=5199 node scripts/testes/dj_curadoria.cjs --env .env    # estúdio público e set privado (63)
PORTA=5199 node scripts/testes/dj.cjs --env .env              # pendrive (81)
NAVEGADOR=firefox|webkit ... repete nos outros motores
```

`dj_curadoria.cjs`: leitor de tracklist e limpeza, radar publicado sem vazamento, funções (Mixcloud, Deezer, recusa de link estranho), radar, troca de gênero, filtros e busca no link, scanner com exemplo, prévia, capas, caixa, planilha, desfazer, idioma, atalho, celular (abas na base, sem rolagem lateral, alvos de toque), e o set privado (código errado, edição salva cifrada, recarga lembrada, tirar e desfazer, backup cifrado, pendrive, voltar ao publicado). As partes 2 e 3 dependem do Mixcloud e do Deezer.

## Limites conhecidos

- O Mixcloud quase nunca devolve a tracklist estruturada; o scanner lê a descrição, e muitos sets não têm tracklist publicada.
- YouTube e SoundCloud não entregam tracklist sem chave oficial; SoundCloud só por colagem.
- A prévia do Deezer só existe para faixas lançadas lá; IDs e edits não têm.
- O catálogo grátis é a foto da última vez que `publicar_radar.mjs` rodou.
- O pendrive é montado com cópia de arquivos e XML; os CDJs leem o banco do Rekordbox, então o último passo é exportar pelo Rekordbox (o estúdio explica). Formatar em FAT32/MBR continua fora do navegador.
- Ferramenta de pendrive: limites do motor em `docs/DJ_PESQUISA.md` (tom 65% idêntico ao Essentia, 78% compatível; BPM 92%).
