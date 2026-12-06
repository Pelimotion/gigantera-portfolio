# Testes (praia, galeria, Bateira, acervo)

Playwright-core e o Chromium do macOS. Não fazem parte do build.

```
npx vite --port 5199                # ou: npm run build && npx vite preview --port 5198
export SAIDA=/tmp/gig PORTA=5199 && mkdir -p $SAIDA
node scripts/testes/praia.cjs        # maré, escolha, tarrafa, retrato
node scripts/testes/galeria.cjs      # chegada, ?obra=, links, celular
node scripts/testes/bateira.cjs 0,5  # lance em cada hora [w h]
node scripts/testes/final.cjs tecla  # 4h, arrastão, aurora, cartão (sem "tecla": arrasto)
node scripts/testes/auto.cjs         # noite inteira sozinha, ~10 min
node scripts/testes/acervo.cjs       # troca de obras nas três portas
node scripts/testes/painel.cjs       # painel /admin
node scripts/testes/falhas.cjs       # sem script, sem WebGL, sem mídia, histórico, endereços antigos
node scripts/testes/navegadores.cjs  # Firefox e WebKit (PLAYWRIGHT_BROWSERS_PATH)
node scripts/testes/paginas.cjs      # obras, sobre, inglês, 404: links, contraste, estouro (só sobre o build)
node scripts/testes/jornadas.cjs     # primeira visita: so teclado, so toque, ingles, movimento reduzido, ordem do Tab, pausa da Bateira (38 conferencias)
node scripts/testes/auditoria.cjs    # 5 tamanhos de tela: alvos de toque, texto miudo, estouro
node scripts/testes/compartilhar.cjs # regrava as imagens 1200x630 em SAIDA
node scripts/testes/tela.cjs 20 1    # quadros que o navegador mostra (screencast), acusa quadros pretos; DSF=2, FIXO=1, JANELA=1
node scripts/testes/rota.cjs nav     # folga da rota e das boias; com nav, a noite inteira com o cursor puxando, mede choques
node scripts/testes/passagem.cjs mar # grava a travessia praia -> Bateira (ou areia: praia -> galeria) e monta a folha
node scripts/testes/saida.cjs        # quadros da saída de cada parada
```

Firefox e WebKit: `node <playwright-core>/cli.js install firefox webkit` (uma vez; o cache fica em `~/Library/Caches/ms-playwright`). `PW_CORE` troca o caminho do playwright-core. macOS não tem `timeout`: `perl -e 'alarm 110; exec @ARGV' node ...`. `window.__praia` existe sempre; `window.__bateira` só com `?teste`.
