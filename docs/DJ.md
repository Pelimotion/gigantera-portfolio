# /dj: ferramenta pública e estúdio trancado

## O que é

- **gigantera.xyz/dj**: ferramenta para qualquer pessoa preparar set no navegador. BPM, grade, tom Camelot, energia, volume (LUFS), qualidade do arquivo, "o que combina com esta", montagem do set e exportação (Rekordbox XML, M3U8, CSV, texto). Tudo roda no aparelho; nenhum áudio sai dele.
- **gigantera.xyz/dj/estudio**: o painel de curadoria do Felipe, criptografado. Não há link para ele em lugar nenhum. Abre com o código guardado no `.env` (`DJ_ESTUDIO_CODIGO`).

Pesquisa, decisões e números de validação: `docs/DJ_PESQUISA.md`.

## Arquivos (`public/dj/`, estáticos, sem build)

| arquivo | papel |
|---|---|
| `index.html`, `dj.css` | página e visual |
| `app.js` | biblioteca, fila de análise, lista, painel, set, exportação, teclado, IndexedDB |
| `motor.js` | análise (FFT, BPM, grade, tom, volume, qualidade, energia, onda, cues) e teoria (Camelot, passagens) |
| `analise.worker.js` | roda o motor fora da tela; se o Worker não subir, a página roda o motor sozinha |
| `tags.js` | ID3, FLAC, MP4 e RIFF sem bibliotecas |
| `exportar.js` | XML do Rekordbox, M3U8, CSV, texto |
| `exemplos.js` | 6 faixas de exemplo sintetizadas no navegador |
| `textos.js` | português e inglês |
| `estudio/index.html`, `estudio/abrir.js` | desbloqueio do estúdio |
| `estudio/cofre.bin` | painel e dados da curadoria cifrados (AES-256-GCM, PBKDF2-SHA256 600 mil rodadas) |

`vercel.json` aplica CSP estrita ao `/dj` (nada de fora do site), `no-store` e `noindex` ao estúdio.

## Atualizar o estúdio

O painel continua sendo editado em `Curadoria Musical/PAINEL_UNIFICADO_CURADORIA.html`; os dados vêm de lá (`manifest_curadoria.json`, `promos_pools_data.json`). Depois de mudar qualquer um:

```
node scripts/dj/trancar.mjs          # regrava public/dj/estudio/cofre.bin com o código do .env
```

e commitar `public/dj/estudio/cofre.bin`. **Nunca** copiar o painel para `public/dj/index.html` nem os JSONs para `public/dj/`: o repositório é público. O `.gitignore` já barra os três JSONs, porque o sincronizador da Curadoria ainda escreve o manifesto ali.

Trocar o código: apagar `DJ_ESTUDIO_CODIGO` e `DJ_ESTUDIO_SAL` do `.env` e rodar o script (cria um código novo de 12 caracteres). Para usar um código escolhido, pôr `DJ_ESTUDIO_CODIGO=...` (10 letras ou números, no mínimo) antes de rodar. Maiúsculas, espaços e hífens não importam na hora de digitar.

No aparelho: "Lembrar neste aparelho" guarda só a chave (não exportável) no navegador. `/dj/estudio/?sair` esquece.

## Testes

```
node /caminho/servidor-que-imite-a-vercel  # ou: npm run build && npx vite preview --port 5199
PORTA=5199 node scripts/testes/dj.cjs --env .env                 # Chromium
NAVEGADOR=firefox PORTA=5199 node scripts/testes/dj.cjs --env .env
NAVEGADOR=webkit  PORTA=5199 node scripts/testes/dj.cjs --env .env
```

81 conferências: primeira visita, exemplos (BPM e tom esperados), detalhe, roda, busca, correções, set (organizar, desfazer, setas, arrastar), as quatro exportações (XML validado), tocador, arquivos reais e quebrados gerados com ffmpeg (MP3 128, WAV limpo, WAV falso, FLAC, M4A, curto, corrompido, texto), repetidos, recarga, idioma, teclado, travessões, celular com toque, alvos de toque, e o estúdio (dados fora do ar, código errado, código certo). O WebKit do Playwright não traz AAC; o M4A é pulado só nele.

## Limites conhecidos

- Tom: concorda com o Essentia em cerca de 65% (78% compatível na roda); BPM em 92% (98% nas faixas que não serviram de calibração). O selo "incerto" marca os casos fracos; a pessoa corrige em um toque.
- Arquivos acima de 60 MB (MP3/M4A) ou 320 MB (WAV/AIFF), ou com mais de 30 minutos, não são analisados (parecem sets gravados); metade disso em aparelho com pouca memória.
- O navegador não sabe o caminho dos arquivos no disco: para o Rekordbox achar tudo sozinho, a pessoa informa a pasta na exportação (senão, "localizar" no Rekordbox).
- Depois de recarregar, a análise volta na hora, mas para tocar é preciso adicionar os arquivos de novo (no Chrome e Edge, "Reconectar pasta" faz isso com um clique).
- iPhone e iPad não permitem escolher pasta inteira; lá é por arquivos.
