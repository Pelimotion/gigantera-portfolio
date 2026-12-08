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

## Plano da proxima sessao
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
