# Qualidade: bateria de 2026-12-15

Rodada de testes e autocrítica depois da rodada 8 ir ao ar (2026-12-08). Primeiro contra produção (gigantera.xyz), depois contra o build da branch `qualidade-2026-12-15`, com as correções. Cada área foi lida como faria um especialista sênior dela: o que está bom, o que quebra, o que foi corrigido e o que fica como recomendação.

Ferramentas: os testes de `scripts/testes/` (cópia apontando para produção para a primeira passada), Chromium com ANGLE Metal, Firefox e WebKit pelo Playwright, CDP para métricas, perfil de CPU, toque, rede e CPU limitadas e coleta de lixo forçada.

## 0. Achado mais grave: produção atrás do desafio da Vercel

Em 2026-12-15, depois da bateria, **todas as rotas** de gigantera.xyz, inclusive `robots.txt` e `/og/bateira.jpg`, passaram a responder `403` com `x-vercel-mitigated: challenge` e a página "Vercel Security Checkpoint". Visto daqui (São Paulo, `gru1`) com qualquer agente (Safari, Googlebot, facebookexternalhit, WhatsApp, Twitterbot, curl) e também de outra rede (a ferramenta de leitura da web, fora desta máquina). Um Chromium automatizado ficou preso no desafio por 20 s (automação é justamente o que o desafio barra, então isso não prova que gente de verdade fica presa).

O que isso significa:

- Visitante com navegador comum normalmente passa por um desafio em JavaScript (alguns segundos de tela da Vercel antes do site). Ruim para a primeira impressão, pior em 4G.
- Leitores de link (WhatsApp, Instagram, Facebook, LinkedIn, Slack) não rodam JavaScript: **a prévia do link some**. Buscadores verificados costumam passar, mas `robots.txt` desafiado é sinal de risco.
- Não dá para resolver no código: é configuração do projeto na Vercel.

Causa provável: o modo de ataque (Attack Challenge Mode), uma regra do firewall ou a proteção contra bots ligada no projeto `gigantera-web`, ou a mitigação automática da Vercel reagindo ao volume de testes automáticos desta bateria (milhares de pedidos em poucas horas, com navegador automatizado).

**O que o Felipe precisa olhar** (painel da Vercel, projeto `gigantera-web`, aba Firewall):

1. Se "Attack Challenge Mode" estiver ligado: desligar.
2. Se houver regra própria com ação "Challenge" para todo o tráfego, ou "Bot Protection" em modo desafio: trocar para "Log" ou desligar, ou pelo menos liberar `robots.txt`, `/og/*`, `/dossie/*` e os leitores de link.
3. Se nada estiver ligado: é mitigação automática. Esperar algumas horas e testar de novo (pelo celular no 4G, fora do wifi de casa).
4. Depois, conferir a prévia do link com o depurador de compartilhamento do Facebook ou mandando o link no WhatsApp.

**Lição:** baterias pesadas contra produção podem acionar a proteção da Vercel. As próximas rodam contra o build local (`vite preview`) e, contra produção, só o mínimo depois do deploy (`jornadas`, `paginas`, `final tecla`, `tela`).

## 1. O que foi testado

| Frente | Como | Resultado em produção (antes do desafio) |
| :- | :- | :- |
| Regressão | `jornadas`, `paginas`, `praia`, `galeria`, `falhas`, `bateira` (0,5 e 390x844), `final` (tecla 1280x720, 768x1024, 1920x1080; mouse 390x844), `auditoria`, `navegadores`, `tela 20 1`, `painel`, `saida`, `passagem` areia e mar, `rota nav` | 39 de 39 jornadas, 30 rotas e 160 endereços, zero erros do site; Firefox e WebKit só com avisos do próprio navegador; auditoria com estouro 0 em 15 telas |
| Noite inteira sem mão | `auto.cjs` | 662 s, fps mínimo 30, sem erros |
| Matriz de aparelhos | 11 perfis: iPhone SE, iPhone 15, Pixel 7, Android pequeno, iPad mini, iPad Pro, celular deitado, MacBook, 1080p, 4K, ultrawide | todos terminam a noite, gesto funciona, zero erros; abertura em 1,1 a 3,6 s |
| Vitais da web | celular, 4G (1,6 Mbps), CPU 4x mais lenta | ver seção 4 |
| Memória | 3 noites seguidas com coleta de lixo forçada | heap 8,7 MB no início, 10,1 a 10,3 MB depois de cada noite; nós do DOM, vídeos e canvas constantes: **sem vazamento** |
| Cabeçalhos e estáticos | curl | brotli, `immutable` nos arquivos com hash, HSTS, nosniff, XFO; nenhum segredo em `dist` |
| SEO | leitura das páginas geradas | canonical, hreflang, JSON-LD, títulos e descrições em todas as rotas; 271 chaves em inglês, nenhuma faltando |

## 2. Autocrítica por área

### Direção de arte

- **Bom:** a noite tem uma linguagem só (praia, mar, companha de ardentia, constelação); o fim agora tem peso.
- **Problema:** a legenda some sobre a companha (pontos claros atrás de texto claro). **Corrigido:** um véu escuro e radial atrás da legenda, só quando há fala.
- **Problema:** em telas pequenas o nome escrito na areia ficava atrás dos controles do registro, e na foto do cartão ele às vezes nem aparecia. **Corrigido:** a câmera da foto calcula a inclinação para o nome cair logo acima dos controles (medidos na tela), e a constelação desce junto em retrato. O nome agora cai entre 62% e 75% da altura em iPhone SE, iPhone 15, iPad, celular deitado e desktop.
- **Problema:** a foto do cartão saía com a resolução que a qualidade adaptativa tinha no momento (no iPad mini, 0,89 do pixel da tela: foto mole). **Corrigido:** o quadro da foto é desenhado na resolução cheia e a qualidade volta ao que era no quadro seguinte. Foto de 1152 px numa tela de 614 px.
- **Recomendação:** a imagem de compartilhamento `/og/bateira.jpg` mostra botões da interface ("← Praia", "English", "Ser levado"). Trocar por um quadro limpo, de preferência da constelação ou do nome na areia.
- **Recomendação:** em retrato, o título da etapa 2 ocupava o céu o tempo todo. **Corrigido:** some devagar depois de alguns segundos (fica parado com movimento reduzido).

### UX e interação

- **Problema:** tocar "a onda leva" antes da câmera assentar fazia a foto sair com o nome fora do quadro. **Corrigido:** a onda espera a câmera chegar (no máximo 1,2 s, com a câmera acelerada); foto em 844 ms com o nome a 71% da altura.
- **Problema:** no teclado, bater o espaço no ritmo da puxada não fazia nada (a puxada levava 45,9 s, igual a não fazer nada). **Corrigido:** cada batida conta e segurar rende mais.

  | Puxada | Produção | Branch |
  | :- | :- | :- |
  | espaço no ritmo | 45,9 s | 23,7 s |
  | espaço segurado | 39,5 s | 33,1 s |
  | mouse | 18 s | 18 s |
  | sem mexer | 46 s | 46 s |

- **Problema:** primeiro paint da Bateira era tela vazia por 4,8 s em 4G. **Corrigido:** a página já chega com o título "Bateira" e a brasa piscando, no próprio HTML, até o código carregar.
- **Problema:** no celular deitado o título do cartão saía pelo topo; no iPhone SE e Android pequeno o botão principal do cartão ficava fora da tela. **Corrigido:** cartão rola no celular deitado; em retrato baixo a imagem do cartão encolhe e os botões ficam presos no rodapé com fundo.
- **Corrigido também:** o guia do teclado na puxada dizia "segure o espaço"; agora diz "bata o espaço no ritmo" (o jeito mais rápido), em português, inglês e em `COPY.md`.

### 3D e desempenho

- **Achado grave (galeria):** as assinaturas do Zustand sem filtro em `GalleryScene3D.tsx` rodavam a cada mudança do store. Como o fps é gravado no store a cada segundo, a qualidade gráfica era reaplicada todo segundo e brigava com o controle de resolução dinâmica: **1803 redimensionamentos do canvas em 20 s** no celular, 8,2 s de 14 s de CPU em `setSize`. Com o giroscópio ligado, cada mudança recalibrava o giroscópio e vibrava o aparelho. **Corrigido:** as duas assinaturas comparam com o estado anterior. 6 redimensionamentos em 20 s.
- **Bateira:** a textura das pegadas (4 MB) subia para a GPU a cada passo da companha. **Corrigido:** sobe no máximo 8 vezes por segundo.
- **Medido:** o JavaScript não é o gargalo da Bateira (perfil em produção: 1,5 ms por quadro do programa, 0,24 ms da pele da companha). O limite é preenchimento da GPU em telas grandes: ultrawide no piso de 0,65 roda perto de 30 fps, 4K entre 41 e 52, MacBook entre 50 e 60. Celulares a 60, com quedas para 44 a 52 na puxada em alguns perfis.
- **Recomendação:** orçamento de pixels em vez de piso de DPR (por exemplo, no máximo 3,5 milhões de pixels desenhados), para ultrawide e 4K chegarem a 60.
- **Lição:** em Zustand v5, `subscribe((s, prev) => ...)` sem seletor dispara a cada mudança do store. Sempre comparar `s.x !== prev.x`.

### Acessibilidade

- **Bom:** movimento reduzido respeitado (`calmo`), legendas em português e inglês, controles com rótulo.
- **Problema:** os botões segmentados do registro (mar ou cidade, noite ou dia) tinham 34 px de altura e os do cartão (Foto, Papel) 33 a 41 px de largura, porque um `padding:0` com id vencia desde a rodada 7. **Corrigido:** espaçamento de volta e, em tela de toque, mínimo de 44 x 44 px.
- **Recomendação:** foco visível conferido com teclado em todas as etapas do registro e do cartão, com leitor de tela (VoiceOver) numa passada manual.

### Conteúdo e idioma

- 271 chaves de interface, nenhuma faltando em inglês. Fichas sem nada inventado.
- O que segue para o Felipe: os pontos de "Para olhar com o Felipe" da rodada 8 continuam valendo (nomes das obras, tom do anúncio, palavras sem fonte).

### SEO e distribuição

- **Bom:** canonical, hreflang, JSON-LD, sitemap e descrições em todas as páginas geradas.
- **Faltava:** `apple-touch-icon` e `favicon.ico` (404, iPhone salvava a tela inicial sem ícone e alguns leitores pedem o `.ico`). **Corrigido:** ícone de 180 px e `.ico` de 48 px, ligados nas páginas e no gerador `scripts/paginas.mjs`.
- `hreflang="x-default"` já existe na página inicial e nas geradas (o primeiro relato desta bateria estava errado).
- **Recomendação:** página de obras com LCP de 3,6 s em 4G: imagem principal com `fetchpriority="high"` e tamanho certo para o celular.

### Infra e segurança

- **Grave, fora do código:** o desafio da Vercel (seção 0).
- **Recomendação:** Content-Security-Policy no site principal (hoje só o /dj tem), começando em modo `Report-Only`.
- **Recomendação:** o `vercel.json` tem reescritas na raiz que vêm de outros projetos (`/app.js` e `/styles.css` para o penumbra, proxy `/bora`). Elas ocupam nomes genéricos na raiz do site: mover para caminhos com prefixo quando o penumbra puder mudar.
- `/admin` só pede a chave do Bunny localmente; nenhum segredo em `dist`.

### QA e processo

- Testar contra o servidor de dev enquanto se edita faz o Vite recarregar a página no meio do teste: testar contra o build.
- O `acervo.cjs` lê `src/data` relativo ao próprio arquivo: rodar do repositório.
- Sondas novas desta rodada viraram ganchos de teste da Bateira (só em dev ou com `?teste`): `forcarDpr`, `fotoLargura`, `ondeNome`.

## 3. Vitais (celular, 4G, CPU 4x)

| Página | Pronta | FCP | LCP | TBT |
| :- | :- | :- | :- | :- |
| praia | 3,0 s | 0,78 s | 0,78 s | 151 ms |
| obras | 3,8 s | - | 3,6 s | - |
| ficha, sobre | cerca de 2 s | - | - | - |
| galeria | 12 s | 3,4 s | 8,4 s | 9,5 s |
| bateira | 9,3 s | 4,8 s | 5,3 s | 4,2 s |

Lado a lado no build local (mesmas condições, duas medições cada):

| | main | branch |
| :- | :- | :- |
| Bateira FCP | 2,8 e 2,5 s | 0,76 e 0,74 s |
| obras LCP | 3,2 e 3,18 s | 2,76 e 2,74 s |
| galeria, redimensionamentos do canvas em 20 s | 311 | 6 |
| galeria TBT no carregamento | 2,4 a 2,6 s | 2,4 a 5,0 s (ruído; o ganho da galeria aparece depois de carregar) |

Fps da Bateira, `final tecla` sozinho, alternando main e branch (três rodadas cada): mediana de 55 a 60 em todas as fases nos dois; sem regressão.

## 4. Ainda não feito (por ordem)

0. Tarefas longas da galeria no carregamento seguem altas (cerca de 2,5 s de TBT em 4G): próximo alvo de desempenho.
1. Desafio da Vercel (seção 0): é o Felipe no painel.
2. Imagem de compartilhamento sem interface.
3. Orçamento de pixels para telas grandes.
4. LCP da página de obras.
6. CSP em `Report-Only`; reescritas da raiz do `vercel.json`.
