# Todos os nomes na areia (mosaico)

No fim da Bateira a pessoa escreve o nome na areia molhada. A onda leva, e a praia devolve **todos os nomes que já passaram por ela**: a câmera sobe, os nomes acendem em ardentia (azul) na areia molhada e o de quem acabou de escrever fica no meio, em brasa, no lugar exato onde foi escrito. A legenda diz "seu nome, entre N nomes nesta praia". Tocar pula para o cartão.

## Como funciona

- **O que se guarda:** o traço do dedo (pontos de 0 a 254, uns 100 a 500 bytes) ou o nome digitado, e o dia. Nada de IP, e-mail ou conta. O limite de 6 nomes por dia por pessoa usa um resumo (hash) do IP que expira em um dia.
- **Aceite:** antes da onda aparece "deixar meu nome na praia de todos", marcado. Desmarcado, nada é enviado nem guardado: o nome aparece só na tela da pessoa, no meio dos outros.
- **Nada inventado:** com a praia vazia aparece só o nome da pessoa ("o primeiro nome desta praia"). Sem banco ligado, aparecem os nomes que a própria pessoa deixou em noites anteriores, guardados no aparelho ("os nomes que você deixou nesta praia").
- **Filtro:** nome digitado só com letras, espaço, apóstrofo e hífen, até 28 caracteres, sem palavrão nem ofensa (lista em `api/nomes.js`; Paulo, Rolando e Nazira passam). O traço desenhado não tem filtro automático: por isso a moderação.
- **Desenho:** `src/bateira/mosaico.ts` desenha um canvas de 2048 px (vermelho, os outros; verde, o seu) em espiral de girassol, os mais recentes perto do centro, até 3000 nomes. O shader da areia (`praia.ts`, `uMos`) acende o canal vermelho em ardentia e o verde em brasa.
- **API:** `api/nomes.js` (GET lista, POST grava, DELETE esconde). Cache de 20 s na borda.

## O banco (ligado em 2026-12-16)

Os nomes ficam no **Upstash Redis** gratuito `gigantera-nomes` (região iad1, a mesma das funções da Vercel), criado pelo Marketplace da Vercel e ligado ao projeto `gigantera-web`. A Vercel criou `KV_REST_API_URL`, `KV_REST_API_TOKEN` e as outras `KV_*`/`REDIS_URL` em Production, Preview e Development. Em Production também existem:

- `NOMES_CHAVE`: a chave da moderação.
- `NOMES_SAL`: o sal do resumo do IP (limite de 6 por dia).

Cópia das duas, só neste Mac: `~/.config/gigantera/nomes.env` (permissão 600, fora do repositório). Painel do banco: Vercel, projeto `gigantera-web`, aba Storage, `gigantera-nomes`.

Verificado em produção em 2026-12-16: gravar, recusar palavrão, listar, chave errada recebe 403, chave certa oculta, e na cena "o primeiro nome desta praia" e "seu nome, entre 2 nomes nesta praia". Os nomes de teste foram apagados e o banco começou vazio.

Se o banco cair ou as variáveis sumirem, o site continua: cada pessoa vê só os próprios nomes (`semBanco`).

## Moderação

```bash
set -a; source ~/.config/gigantera/nomes.env; set +a
node scripts/nomes.mjs ver 300          # grava nomes.html com os 300 mais recentes e o id de cada um
node scripts/nomes.mjs ocultar <id>     # esconde (some do mosaico em até 20 s)
```

## Testar sem banco de verdade

O servidor de teste usado na rodada 10 serve o `dist` e imita o Upstash em memória (com `semente` de rabiscos sintéticos só para ver o mosaico cheio). A sonda `mos.cjs` escreve um nome a mão, chama a onda e fotografa a subida.
