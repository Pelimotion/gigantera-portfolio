#!/bin/bash
# Gera as versoes leves das obras usadas como no mar (Bateira) (720x1280, sem audio, faststart).
# Os masters nao sao tocados. A obra inteira, com som, continua vindo do Bunny CDN.
set -e
cd "$(dirname "$0")/../.."
SAIDA=public/bateira/obras; mkdir -p "$SAIDA"
for f in tetrapode-concreto-pixel tetrapode-tecnologia-morta nostalgia-monolito-costeiro cine-itajai-molhes \
         aparecida-rogai-por-nos espinhaco-projecao-tecido espinhaco-giant-mullets espinhaco-matriz-pontos \
         espinhaco-abissal-tracao espinhaco-mockup-tv; do
  ffmpeg -v error -y -i "public/works/video/${f}_loop.mp4" -an -map 0:v:0 -vf "scale=720:1280:flags=lanczos" \
    -c:v libx264 -preset slow -crf 24 -maxrate 3200k -bufsize 6400k -pix_fmt yuv420p -g 48 -movflags +faststart "$SAIDA/$f.mp4"
  ffmpeg -v error -y -i "public/works/posters/$f.jpg" -vf "scale=540:960" -q:v 5 "$SAIDA/$f.jpg"
done
# Projecao do final: trechos da Semana da Arte
ffmpeg -v error -y -ss 104 -t 16 -i public/works/projections/projecao-santuario-semana-arte_loop.mp4 -an \
  -vf "scale=720:1280" -c:v libx264 -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart "$SAIDA/semana-arte.mp4"
# Stills do arquivo (laminas suspensas)
for s in espinhaco-cinetica-prata espinhaco-descida-crepuscular espinhaco-registro-abissal espinhaco-relevo-neotribal \
         espinhaco-vitrine-aquario sedimento-litificacao-final zimbro-estudo-espectral zimbro-rastreamento-vetorial; do
  ffmpeg -v error -y -i "public/works/$s.jpg" -vf "scale=720:-2" -q:v 5 "$SAIDA/still-$s.jpg"
done
du -sh "$SAIDA"
