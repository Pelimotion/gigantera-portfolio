# /dj: pesquisa, decisões e validação (2026-12-08)

O que guiou o redesenho de gigantera.xyz/dj: comportamento de quem prepara set, o que as plataformas grandes fazem, o que está surgindo, e como o motor de análise foi medido.

## 1. Comportamento de quem usa

A pesquisa não achou levantamento formal com DJs; as fontes são fóruns e guias de comunidade (Digital DJ Tips, DJ TechTools, Crossfader, VirtualDJ). Os padrões se repetem:

- **A biblioteca vira bagunça.** Duplicatas, arquivos perdidos, pastas inchadas de músicas que nunca tocam. Há relatos de quem trava só de pensar em organizar.
- **Na hora de tocar não há tempo de procurar.** A pergunta real é "o que entra depois desta?", não "onde está tal música".
- **Arquivo ruim é medo de cabine.** Existem apps só para isso (Fakin' The Funk, Spectro, Losselot): MP3 de 128 kbps ou WAV feito de MP3 soam abafados no sistema grande.
- **O iniciante trava no jargão.** "Camelot", "tonalidade", "energia" precisam de explicação curta no lugar, não de manual.
- **Ninguém quer subir música para servidor.** Ferramentas de navegador anunciam "nada sai do seu aparelho" como argumento principal.
- **O set é levado para o programa de verdade.** Rekordbox domina a cabine; Serato, Traktor, VirtualDJ e Engine DJ leem playlists M3U.

## 2. Como as plataformas mostram isso

| Plataforma | O que ensina | O que adotamos |
|---|---|---|
| Rekordbox | biblioteca em tabela densa, onda em 3 faixas (graves azuis, médios âmbar, agudos brancos), XML como ponte | lista densa no computador, onda de 3 faixas com as mesmas cores, exportação XML com BPM, grade e cues |
| Mixed In Key | Camelot (número + A/B) como linguagem comum, energia de 1 a 10, roda colorida | tom sempre em Camelot com o nome musical ao lado, energia 1 a 10, roda clicável |
| Lexicon / DJ.Studio | sugestão do que combina, ordem automática do set, curva de energia | "Combina com esta" com motivo em palavras, "Organizar para mim" com desfazer, curva de energia |
| Spotify / Apple Music | lista à esquerda, painel do que está selecionado à direita, tocador fixo embaixo, busca única | a mesma geografia; no celular, lista + painel que sobe + navegação de baixo |
| Fakin' The Funk / Spectro | o corte de agudos denuncia a origem do arquivo | selo de qualidade em linguagem simples: Alta, Média, Baixa, Falso lossless |

## 3. Tendências e vanguarda

- **Tudo no aparelho.** Web Audio e WebAssembly já fazem análise e até separação de stems no navegador. Adotado: análise inteira local, num Worker, sem servidor, funcionando sem internet depois de abrir.
- **Ordem automática do set** pelo tom, BPM e curva de energia aparece em várias ferramentas novas. Adotado como sugestão reversível, nunca como imposição.
- **Stems por IA** (acapella, graves isolados) é a próxima fronteira; pede modelos de 50 a 200 MB no navegador. Fica como próximo passo possível, fora desta entrega.
- **Biblioteca na nuvem** ainda é incerta; quem usa prefere controlar os próprios arquivos.

## 4. Decisões de experiência

1. **Primeiro contato sem fricção:** uma frase, dois botões (músicas ou pasta), arrastar, e "experimentar com 6 faixas de exemplo" geradas na hora, para quem chega sem arquivo (celular, curioso).
2. **Uma pergunta por tela:** a lista responde "o que eu tenho"; o painel responde "o que é esta e o que combina com ela"; o set responde "em que ordem".
3. **Palavras antes de siglas:** passagens "ótima, boa, possível, arriscada" com o motivo ("tom vizinho, +1,6% no pitch"); cada métrica tem uma linha de explicação.
4. **A máquina erra, a pessoa corrige:** ÷2, ×2, bater no ritmo, trocar o tom, "voltar ao calculado"; selo "incerto" onde o motor tem pouca certeza.
5. **Nada se perde:** biblioteca, correções e set ficam no navegador; desfazer em toda ação que apaga ou reordena; recarregar a página volta igual.
6. **Qualquer condição:** teclado completo (Espaço, setas, A, D, /, ?), leitor de tela (rótulos, regiões vivas), toque com alvos grandes, movimento reduzido, português e inglês automáticos pelo idioma do aparelho.

## 5. Validação do motor

Referência: Essentia (biblioteca acadêmica da Universitat Pompeu Fabra), `RhythmExtractor2013` e `KeyExtractor` com perfil EDMA, sobre faixas da Curadoria_Preparada (lidas no computador, nada enviado).

| Medida | Calibração (60 faixas) | Faixas novas (43) |
|---|---|---|
| BPM igual ao Essentia (±0,6) | 88% | 98% |
| Tom idêntico ao Essentia | 67% | 63% |
| Tom compatível na roda (mesmo, vizinho ou relativo) | 77% | 79% |

- Onde o motor marca "incerto" (20 de 103 faixas), o acerto cai para 35%; nas demais é 72% idêntico e 84% compatível. O selo aparece onde deve.
- O Essentia também erra uma parte dos tons em música eletrônica (e um teste de 2025 achou Rekordbox e Mixed In Key discordando em 38% das faixas), então concordância não é gabarito. O motor fica no nível de ferramenta séria, abaixo dos especialistas pagos; por isso o tom é corrigível em um toque.
- Qualidade: 8 de 8 casos certos (WAV autoral seu, MP3 192 e 128, AAC 128, WAV e FLAC feitos de MP3). Seus WAVs autorais não são acusados. Na Curadoria_Preparada, 15 de 103 faixas saíram com corte entre 14,5 e 17 kHz (vale conferir a origem delas).
- O manifesto antigo da curadoria marcava 16 kHz em todas as faixas e BPMs quantizados (123,05; 129,2): aquele cálculo antigo não era confiável.

## Fontes

- [Digital DJ Tips: DJ library is a mess](https://www.digitaldjtips.com/dj-library-is-a-mess/)
- [Digital DJ Tips: 7 things a good DJ music organisation system needs](https://www.digitaldjtips.com/7-things-good-dj-music-organisation-system-needs/)
- [DJ TechTools fórum: biggest frustrations](https://forum.djtechtools.com/t/what-are-you-biggest-frustrations/63562)
- [Crossfader: 5 biggest struggles for new DJs](https://wearecrossfader.co.uk/blog/5-new-dj-struggles/)
- [Crossfader: Mixed In Key 11](https://wearecrossfader.co.uk/blog/mixed-in-key-11/)
- [Mixed In Key: how to use the Camelot wheel](https://mixedinkey.com/workflows/how-to-use-the-camelot-wheel/)
- [DJ.Studio: best DJ software 2026](https://dj.studio/blog/best-dj-software?)
- [Digital DJ Tips: DJ software 2026](https://www.digitaldjtips.com/best-dj-software-2026/)
- [DJ TechTools fórum: auditar WAV falso](https://forum.djtechtools.com/t/i-stop-playing-fake-wavs-at-gigs-heres-how-to-audit-your-entire-library-in-minutes/154703)
- [Losselot: análise de áudio](https://notactuallytreyanastasio.github.io/losselot/audio-analysis)
- [Hydrogenaudio: corte espectral como sinal](https://hydrogenaudio.org/index.php/topic,114402.0.html)
- [dev.to: BPM e tom no navegador sem upload](https://dev.to/tagmybeat/i-built-a-free-music-tool-i4l)
- [dev.to: stems por rede neural no navegador](https://dev.to/aralroca/i-ran-a-neural-network-in-a-browser-tab-to-split-a-song-into-stems-10mk)
