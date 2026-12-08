# Handoff: reconhecimento de audio gratuito no /dj (AcoustID)

Estado em 2026-12-08.

## Ja feito
- YouTube Data API v3: chave `gigantera-dj-youtube` criada no projeto Google Cloud `gerenciador-de-projetos-496219`, restrita a YouTube Data API v3, gravada na Vercel como `YT_API_KEY` (production). Deploy 49f40e5 testado: scan de set do YouTube le a descricao em producao.
- ACRCloud (`api/dj/ouvir.js`) segue pronto e desligado (servico pago apos 14 dias). Nao usar: regra do operador e tudo gratuito.

## Falta o operador
1. Entrar em https://acoustid.org/login e clicar "Continue with Google".
2. Abrir https://acoustid.org/new-application e preencher: Name `Gigantera DJ`, Version `1.0`, Website `https://gigantera.xyz/dj`.
3. Copiar a "API key" mostrada (lista em https://acoustid.org/applications).
4. Na proxima sessao, passar a chave para o Claude gravar: `vercel env add ACOUSTID_KEY production`.

## Sessao 2026-12-08 (tarde)
- Chave passada pelo operador recusada pela AcoustID: `invalid API key` (GET e POST). Conferir em https://acoustid.org/applications a coluna "API key" da aplicacao (nao o id do usuario nem a "user API key").
- Medicao pronta: `ACOUSTID_KEY=... node scripts/dj/medir_acoustid.mjs <pasta> RvRhUHTV_8k Vm0lZAelVAk PfR3cmpEzrU cvd2cp09YSo` (gabarito = tracklist minutada; 25 s do meio de cada faixa).
- Scanner do YouTube auditado em 30 sets reais: com tracklist na descricao/comentarios a extracao bate com a referencia; corrigidos falsos positivos (frases de divulgacao), creditos em listas minutadas e capitulos so com titulo (fonte `descricao-titulos`). Sets sem tracklist (Boiler Room Tokyo, Cercle Bon Entendeur, lofi) so com reconhecimento por audio.

## Resultado da medicao (2026-12-08, chave valida da aplicacao "gigantera")
- 4 sets, 73 faixas, janelas de 25 s no meio: 0 identificadas.
- Mesmo set, janelas de 25/60/120 s em 3 pontos: 0. Trecho alinhado ao inicio exato da faixa no mix, com a duracao verdadeira (288 s): 0.
- Controle: a faixa original (Ben Bohmer - Fade to Blue) inteira e os primeiros 120 s com duracao 288 sao reconhecidos (score 0,96).
- Conclusao: a AcoustID so identifica o arquivo original do comeco, com a duracao total; trecho de mixagem (mixado, com outra faixa por cima, sem duracao conhecida) nunca casa. **Nao construir a escuta com AcoustID.** O plano abaixo fica arquivado.

## Plano da proxima sessao (arquivado, ver resultado acima)
1. Medir acerto: `brew` ja instalou `fpcalc` (chromaprint). Cortar trechos de 20 a 30 s do meio de faixas conhecidas e consultar `https://api.acoustid.org/v2/lookup?client=KEY&meta=recordings&duration=N&fingerprint=FP`. Mostrar a taxa de acerto ao operador antes de construir.
2. Se o acerto for aceitavel, construir no navegador (processamento do usuario):
   - Captura: `getDisplayMedia({audio:true, video:true})` na aba onde o set toca (Chrome/Edge desktop; mostrar aviso em Safari/Firefox e mobile).
   - Janelas de ~20 s, reamostradas para 11025 Hz mono, fingerprint com `@unimusic/chromaprint` (WASM, MIT) servido estatico em `public/dj/`.
   - Consulta via proxy `api/dj/acoustid.js` (chave na Vercel, limite 3 req/s da AcoustID, cache na borda), juntar janelas consecutivas da mesma gravacao, mostrar na lista do scanner com selo "ouvida no audio" (ja existe: `f.ouvida`).
   - Ajustar CSP de `/dj` em `vercel.json` (wasm-unsafe-eval, connect-src) e cobrir em `scripts/testes/dj_curadoria.cjs`.
3. Atualizar `docs/DJ.md`, `CHANGELOG.md` e a memoria `dj-estudio-decisoes`.

## Limites conhecidos
- AcoustID e gratuito para uso nao comercial/aberto.
- AcoustID indexa principalmente o inicio das faixas; trechos do meio de mixagem podem falhar. Por isso a medicao vem antes.
- Ferramentas da sessao: Chromium com CDP na porta 9333 e perfil em scratchpad (temporario, pode sumir).
