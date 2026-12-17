# Gigantera

Portfólio em tempo real de Felipe Conceição ([Pelimotion](https://pelimotion.art)): as mesmas obras vistas de dois jeitos. Uma **galeria** para andar livre e uma **noite de pesca guiada** (a Bateira), escolhidas numa **praia** que serve de entrada.

| | |
| :- | :- |
| Produção | https://gigantera.xyz (push em `main` publica sozinho, via Vercel) |
| Repositório | https://github.com/Pelimotion/gigantera-portfolio (**público**: nunca versionar segredos, chaves ou dados pessoais) |
| CDN de mídia | https://gigantera-penumbra.b-cdn.net/gigantera-portfolio (Bunny.net, São Paulo, com Byte-Range) |
| Contato | felipe@pelimotion.art |
| Pilha | React 19, TypeScript, Three.js, Zustand, Tone.js, GSAP, Vite 8 |

## Comece por aqui

1. **[docs/RETOMADA.md](docs/RETOMADA.md)**: estado atual, como voltar atrás, o que foi e o que não foi verificado, pendências.
2. Depois, conforme a tarefa: [PRAIA](docs/PRAIA.md), [BATEIRA](docs/BATEIRA.md), [ACERVO](docs/ACERVO.md), [PAGINAS](docs/PAGINAS.md).

## As três experiências

| Rota | O quê | Código |
| :- | :- | :- |
| `/`, `/en/` | **Praia.** Duas portas que dizem o modo: *Andar livre, na areia* (Galeria) e *Ser levado, pelo mar* (Bateira). Um toque escolhe | `src/praia/` (WebGL2) |
| `/galeria/` | **Galeria 3D.** Salas, vitrines, escultura Espinhaço, disco de 17 faixas, lista de obras, `?obra=id` | `src/components/`, `src/core/` (React, Three.js, Zustand) |
| `/bateira/` | **Bateira.** Uma noite de pesca de 18h às 5h, uns dez minutos, com som; anda sozinha se a pessoa só quiser assistir. `?lang=en` legenda em inglês | `src/bateira/` (Three.js, Web Audio) |

Páginas estáticas para link, busca, edital e imprensa: `/obras/`, `/sobre/`, `/en/works/`, `/en/about/` e o portfólio em PDF (`/dossie/`). Também existem `/ar` (Espinhaço em realidade aumentada), `/admin` (painel do acervo e media kit) e `/penumbra` (cockpit de VJ). `/ardentia` e `/corso` redirecionam.

### Uma interface só

Praia, galeria e Bateira compartilham nomes, teclas e visual (`src/nucleo/kit.css`).

| Ação | Tecla |
| :- | :- |
| Lista de obras | `L` |
| Ajuda | `?` ou `H` |
| Som | `M` |
| Ver a obra inteira | `E` |
| Menu ou fechar | `Esc` |

Atalhos completos e comportamento no celular: [docs/CONTROLS_AND_INTERACTION.md](docs/CONTROLS_AND_INTERACTION.md).

## Dados: uma fonte só

- `src/data/acervo.json`: as obras (trocáveis; a praia, a galeria, a Bateira, as páginas, o PDF e o `/admin` leem daqui). Ver [docs/ACERVO.md](docs/ACERVO.md).
- `src/data/textos.json`: biografia, declaração, processo, currículo (pt e en).
- Regra editorial: **nada de dado inventado** em ficha de obra (edição, preço, formato, técnica). Edição e valores aparecem como "sob consulta".

## Desenvolvimento

```bash
npm install
npm run dev                  # servidor com HMR
npm run tipos                # só a checagem de tipos
npm run build                # tsc + vite build + páginas estáticas
npm run preview -- --port 5198
PORTA=5198 npm run testes:rapidos   # jornadas, páginas, segurar, praia, galeria (~6 min)
PORTA=5198 npm run testes           # a bateria inteira (~35 min); resumo no fim, código 1 se algo falhar
npm run dossie               # refaz os PDFs (precisa do Chromium do Mac); rode antes do build se textos ou obras mudaram
npm run acervo               # utilitário do acervo (ver docs/ACERVO.md)
```

- **`dist/` é gerado.** Nunca editar. As páginas de `/obras`, `/sobre` e `/en` saem de `scripts/paginas.mjs`.
- Testes de ponta a ponta (Playwright, Chromium, Firefox, WebKit): [scripts/testes/README.md](scripts/testes/README.md). Rodar a bateria antes de toda publicação.
- Node 20.12 ou mais novo. `npm ci` (não `npm install`) para respeitar o `package-lock.json`, que é o que a Vercel usa.

## Publicar e voltar atrás

1. Branch (de preferência num worktree), `npm run tipos`, `npm run build` e `npm run testes` limpos; `npm run dossie` se textos ou obras mudaram.
2. Varrer o diff por segredos e por travessões (a regra do projeto é não usar).
3. Tag `producao/antes-da-<rodada>-<data>` no `main` atual, merge em `main` e push: a Vercel publica sozinha.
4. Voltar atrás: "Instant Rollback" na Vercel, ou a tag da tabela em [docs/RETOMADA.md](docs/RETOMADA.md#voltar-atrás). Detalhes em [docs/OPERATIONS_AND_DEPLOYMENT.md](docs/OPERATIONS_AND_DEPLOYMENT.md).

Mídia pesada vive no Bunny CDN, não no repositório. Os masters ficam fora do site (ver [docs/IMPRENSA.md](docs/IMPRENSA.md)).

## Documentação

| Documento | Assunto |
| :- | :- |
| **Estado e histórico** | |
| [RETOMADA](docs/RETOMADA.md) | estado atual, como trabalhar, tags para voltar atrás, pendências (leia primeiro) |
| [CHANGELOG](CHANGELOG.md) | o que mudou em cada publicação, mais novo primeiro |
| [ROADMAP_UX](docs/ROADMAP_UX.md) | cada rodada (2 a 11): pedido, pesquisa, o que foi feito, verificação |
| [QUALIDADE](docs/QUALIDADE.md) | bateria de qualidade de 2026-12-15 e autocrítica por área |
| [historico/](docs/historico/) | retomada até a rodada 10, plano da rodada 8, sessões antigas |
| **As experiências** | |
| [PRAIA](docs/PRAIA.md), [BATEIRA](docs/BATEIRA.md) | as duas portas e a noite de pesca |
| [ARCHITECTURE](docs/ARCHITECTURE.md), [CONTROLS_AND_INTERACTION](docs/CONTROLS_AND_INTERACTION.md) | engine da galeria, controles |
| [AUDIO_SYSTEM](docs/AUDIO_SYSTEM.md), [EXPOGRAPHY_AND_CATALOG](docs/EXPOGRAPHY_AND_CATALOG.md) | áudio, expografia e escultura |
| [NOMES](docs/NOMES.md) | o mosaico dos nomes na areia: API, banco, privacidade |
| **Conteúdo** | |
| [COPY](docs/COPY.md) | todos os textos, pt e en, com o porquê |
| [FALA_CAICARA](docs/FALA_CAICARA.md) | falas de Itajaí e fontes |
| [ACERVO](docs/ACERVO.md), [PAGINAS](docs/PAGINAS.md) | dados, páginas estáticas, dossiê |
| [IMPRENSA](docs/IMPRENSA.md), [DECLARACAO_IA](docs/DECLARACAO_IA.md) | política de masters e preço; uso de IA para editais e festivais |
| **Operação** | |
| [OPERATIONS_AND_DEPLOYMENT](docs/OPERATIONS_AND_DEPLOYMENT.md) | Vercel, Bunny CDN, pipeline de mídia |
| [scripts/testes](scripts/testes/README.md) | testes de ponta a ponta |
| [DJ](docs/DJ.md), [DJ_PESQUISA](docs/DJ_PESQUISA.md), [HANDOFF_ACOUSTID](docs/HANDOFF_ACOUSTID.md) | o `/dj` (outra frente) |
| [FUTURE_IMPROVEMENTS](docs/FUTURE_IMPROVEMENTS.md) | ideias futuras |
