# Testes (praia, galeria, Bateira, acervo)

Playwright-core e o Chromium do macOS. Não fazem parte do build.

## Bateria num comando

```
npm run build && npx vite preview --port 5198     # num terminal
PORTA=5198 npm run testes:rapidos                 # jornadas, paginas, segurar, praia, galeria (~6 min)
PORTA=5198 npm run testes                         # tudo o que está abaixo, menos dj e mosaico (~35 min)
```

`bateria.sh` guarda o log de cada teste em `SAIDA` (padrão: uma pasta temporária), mostra as últimas linhas de cada um e termina com `BATERIA OK` ou `FALHARAM: ...` (código 1). Conta como falha: código de saída diferente de zero, `FALHA`, `PAGEERR`, `TEMPO`, `TimeoutError` ou `error:` no console, menos o que não é do site (a `/api/nomes` não existe no `vite preview`, avisos conhecidos do Firefox). Rodar antes de toda publicação.

**Contra produção:** um proxy local para `https://gigantera.xyz` e `PORTA` dele. O `final.cjs` assina um nome de verdade no mosaico; limpar o banco depois ([docs/NOMES.md](../../docs/NOMES.md)) ou deixar `final.cjs` de fora.

## Um a um

```
npx vite --port 5199                # ou: npm run build && npx vite preview --port 5198
export SAIDA=/tmp/gig PORTA=5199 && mkdir -p $SAIDA
node scripts/testes/praia.cjs        # maré, escolha, tarrafa, retrato
node scripts/testes/galeria.cjs      # chegada, ?obra=, links, celular
node scripts/testes/bateira.cjs 0,5  # lance em cada hora [w h]
node scripts/testes/final.cjs tecla  # 4h, chegada a remo, arrastão na areia, copo, aurora, nome na areia, onda, registro (papel, cianótipo, vídeo); sem "tecla": puxa arrastando e escreve com o mouse; [w h]
node scripts/testes/auto.cjs         # noite inteira sozinha, ~10 min
node scripts/testes/acervo.cjs       # troca de obras nas três portas
node scripts/testes/painel.cjs       # painel /admin
node scripts/testes/falhas.cjs       # sem script, sem WebGL, sem mídia, histórico, endereços antigos
node scripts/testes/navegadores.cjs  # Firefox e WebKit (PLAYWRIGHT_BROWSERS_PATH)
node scripts/testes/paginas.cjs      # obras, sobre, inglês, 404: links, contraste, estouro (só sobre o build)
node scripts/testes/jornadas.cjs     # primeira visita: so teclado, so toque, ingles, movimento reduzido, ordem do Tab, pausa da Bateira (39 conferências)
node scripts/testes/auditoria.cjs    # 5 tamanhos de tela: alvos de toque, texto miudo, estouro
node scripts/testes/compartilhar.cjs # regrava as imagens 1200x630 em SAIDA
node scripts/testes/tela.cjs 20 1    # quadros que o navegador mostra (screencast), acusa quadros pretos; DSF=2, FIXO=1, JANELA=1
node scripts/testes/rota.cjs nav     # folga da rota e das boias; com nav, a noite inteira com o cursor puxando, mede choques
node scripts/testes/passagem.cjs mar # grava a travessia praia -> Bateira (ou areia: praia -> galeria, com o rancho) e monta a folha
node scripts/testes/saida.cjs        # quadros da saída de cada parada
node scripts/testes/segurar.cjs      # segurar perto da obra: mouse (4 cenários) e toque (dedo parado, escorregando, segurar para seguir); o anel nunca para no meio
node scripts/testes/mosaico.cjs r 1280 720   # mosaico dos nomes: precisa de servenomes.mjs (porta 5195, banco falso)
node scripts/testes/servenomes.mjs dist 5195 # serve o dist com /api/nomes em memória (mesmo protocolo do Upstash)
node scripts/testes/dj.cjs           # /dj (outra frente); dj_curadoria.cjs para o estúdio
```

Firefox e WebKit: `node <playwright-core>/cli.js install firefox webkit` (uma vez; o cache fica em `~/Library/Caches/ms-playwright`). `PW_CORE` troca o caminho do playwright-core. macOS não tem `timeout`: `perl -e 'alarm 110; exec @ARGV' node ...`. `window.__praia` existe sempre; `window.__bateira` só com `?teste`.

**Rancho da galeria** (`public/rancho.js`): `/galeria/?rancho=lento` deixa a abertura 5x mais lenta para olhar quadro a quadro; `?rancho=breu` força o tema escuro (o rancho se dissolve no preto). `window.__rancho.ativo()` e `.pintou()` dizem se ele está na tela e se já desenhou. Em WebKit sem janela, tirar screenshot derruba o contexto do Worker e o rancho fecha cedo: para conferir, tirar uma só foto, depois de uns 4 s.

**Fps lado a lado:** `git worktree add <pasta> main`, `node_modules` ligado por link só na pasta temporária, `npx vite build && npx vite preview --port 5197`, e os dois `final.cjs` ao mesmo tempo (um com `PORTA=5198`, outro com `PORTA=5197`), com `node scripts/testes/fpslado.cjs <pasta do repo> <rotulo> tecla 390 844` (anota o fps por fase).
