#!/usr/bin/env bash
# Bateria de testes de ponta a ponta contra um servidor local (build + vite preview).
#   npm run build && npx vite preview --port 5198 &
#   PORTA=5198 scripts/testes/bateria.sh            # completa, ~35 min
#   PORTA=5198 scripts/testes/bateria.sh rapida     # jornadas, paginas, segurar, praia, galeria, ~6 min
# Imagens e folhas em SAIDA (padrao: pasta temporaria). Resumo no fim; sai com 1 se algo falhar.
# Cuidado: final.cjs assina um nome em /api/nomes. Contra producao (por proxy), limpar o banco depois (docs/NOMES.md).
set -u
cd "$(dirname "$0")/../.."
export PORTA="${PORTA:-5198}"
export SAIDA="${SAIDA:-$(mktemp -d -t gigantera-testes)}"
mkdir -p "$SAIDA"
if ! curl -sf -o /dev/null "http://localhost:$PORTA/"; then echo "Nada respondendo em localhost:$PORTA (npm run build && npx vite preview --port $PORTA)"; exit 2; fi

rapida=("jornadas.cjs" "paginas.cjs" "segurar.cjs" "praia.cjs" "galeria.cjs")
completa=("${rapida[@]}" "falhas.cjs" "acervo.cjs" "bateira.cjs 0,5" "bateira.cjs 3 390 844"
  "final.cjs tecla" "final.cjs mouse 390 844" "final.cjs tecla 768 1024" "final.cjs tecla 1920 1080"
  "auditoria.cjs" "navegadores.cjs" "tela.cjs 20 1" "painel.cjs" "saida.cjs" "compartilhar.cjs"
  "passagem.cjs areia" "passagem.cjs mar" "rota.cjs nav" "auto.cjs")
if [ "${1:-completa}" = "rapida" ]; then lista=("${rapida[@]}"); else lista=("${completa[@]}"); fi

# Erros que nao sao do site: a /api/nomes nao existe no vite preview, e avisos conhecidos do Firefox.
ignorar='api/nomes|status of 404|vibrate|WebGL warning|orientation sensor|BindAttributeLocation'
ruins=()
for item in "${lista[@]}"; do
  read -r -a partes <<< "$item"
  log="$SAIDA/${item// /_}.log"
  echo "### $item"
  perl -e 'alarm 1200; exec @ARGV' node "scripts/testes/${partes[0]}" "${partes[@]:1}" > "$log" 2>&1
  codigo=$?
  grep -v '^\s*at \|^\s*- ' "$log" | tail -6 | cut -c1-220
  if [ $codigo -ne 0 ] || grep -E 'FALHA|PAGEERR|TEMPO|TimeoutError|^error: ' "$log" | grep -vqE "$ignorar"; then ruins+=("$item"); fi
done
echo
echo "Saida em $SAIDA"
if [ ${#ruins[@]} -eq 0 ]; then echo "BATERIA OK (${#lista[@]} testes)"; exit 0; fi
echo "FALHARAM: ${ruins[*]}"; exit 1
