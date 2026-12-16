/**
 * IDIOMA. O original da Bateira e em portugues. Em ingles ela funciona como filme legendado: ?lang=en, o link da
 * praia em ingles ou o botao da abertura. A chave do dicionario e o proprio texto original: sem traducao, aparece o original.
 */
import type { Artwork } from '../types/art';

const CHAVE = 'gigantera-idioma';
function escolher(): 'pt' | 'en' {
  const u = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('lang');
  try { if (u === 'en' || u === 'pt') localStorage.setItem(CHAVE, u); return (u || localStorage.getItem(CHAVE)) === 'en' ? 'en' : 'pt'; } catch { return u === 'en' ? 'en' : 'pt'; }
}
export const IDIOMA = escolher();
export const EN = IDIOMA === 'en';

const D: Record<string, string> = {
  // abertura e interface
  'Felipe Conceição apresenta': 'Felipe Conceição presents',
  'Bateira, uma noite de pesca': 'Bateira, a night of fishing',
  'uma noite de pesca entre as obras': 'a night of fishing among the works',
  'Carregando': 'Loading', 'Sair para o mar': 'Go out to sea', 'Como se pesca aqui': 'How to fish here',
  'segure': 'hold', 'acende a lamparina e procura': 'lights the lamp and searches',
  'solte sobre a forma': 'release over the shape', 'lança a tarrafa, a obra vem na malha': 'casts the net, the work comes in the mesh',
  'no escuro': 'in the dark', 'a bateira anda, arraste para conduzir': 'the boat moves, drag to steer', 'a bateira anda, o cursor conduz': 'the boat moves, the cursor steers',
  'Uns dez minutos, com som. Dá para parar a qualquer hora.': 'About ten minutes, with sound. You can stop at any time.',
  'Voltar à praia': 'Back to the beach', 'Ver da areia': 'See from the sand', 'Índice das obras': 'Index of works', 'Sobre': 'About', 'Horas da noite': 'Hours of the night',
  'Luz no mar e luz na cidade': 'Light in the sea and light in the city', 'mar': 'sea', 'cidade': 'city', 'Ligar ou desligar o som': 'Turn sound on or off',
  'som': 'sound', 'mudo': 'muted', 'índice': 'index', 'pausa': 'pause', 'Pausar': 'Pause', 'Pausa': 'Pause', 'fechar': 'close', 'A maré segura.': 'The tide holds.',
  'voltar para a bateira': 'back to the boat', 'índice das obras': 'index of works', 'recomeçar a noite': 'start the night over', 'sobre o artista': 'about the artist',
  'ver da areia, na galeria': 'see from the sand, in the gallery', 'voltar à praia': 'back to the beach', 'Obra': 'Work',
  'guardar a fotografia desta noite': 'keep the photograph of this night', 'sair de novo': 'go out again', 'ver tudo da areia, na galeria': 'see everything from the sand, in the gallery',
  'Ir para': 'Go to', 'Ver': 'See', 'ver a obra': 'see the work', 'ir até lá': 'go there', 'ver a obra inteira': 'see the whole work', 'ver a obra inteira, com som': 'see the whole work, with sound',
  'ver esta obra da areia, na galeria': 'see this work from the sand, in the gallery', 'ficha da obra': 'work details', 'segure para apagar e seguir': 'hold to put out the lamp and move on',
  'O que a noite guarda': 'What the night keeps', 'Dezessete boias de sino': 'Seventeen bell buoys', 'na vela de um barco fundeado': 'on the sail of an anchored boat', 'por baixo da bateira': 'beneath the boat',
  'Técnica': 'Medium', 'Formato': 'Format', 'Declaração': 'Statement', 'Remar até': 'Row to', 'Começar do fim da tarde': 'Start at dusk', 'Voltar às': 'Back to',
  'bateira, noite': 'bateira, night', 'tempo no mar': 'time at sea', 'quinhão': 'share of the catch', 'obras': 'works', 'de': 'of', 'luz gasta': 'light spent', 'devolvida ao mar': 'returned to sea', 'boias': 'buoys',
  'recarregar': 'reload', 'Este navegador não abriu o WebGL. As obras continuam no índice e na galeria.': 'This browser could not open WebGL. The works are still in the index and the gallery.',
  'A lamparina apagou.': 'The lamp went out.', 'A placa de vídeo reiniciou. A noite volta sozinha da hora em que você estava.': 'The graphics card restarted. The night comes back by itself at the hour you were in.',
  'A bateira parou.': 'The boat stopped.', 'Algo quebrou no meio da noite. Sua hora está salva.': 'Something broke in the middle of the night. Your hour is saved.',
  'A noite não carregou. Confira a conexão e recarregue, ou veja as obras pelo índice.': 'The night did not load. Check the connection and reload, or see the works in the index.',
  'Bateira é o barco pequeno, de tábua, de quem pesca perto de casa. Esta noite pega emprestado o que se faz com ele: o vigia que lê a água da pedra e grita o peixe, a tarrafa que sai da mão e abre no ar, o arrastão que ninguém puxa sozinho, o quinhão que sobra para cada um.':
    'A bateira is the small plank boat of people who fish close to home. This night borrows what is done with it: the lookout who reads the water from the rock and calls the fish, the cast net that leaves the hand and opens in the air, the beach seine nobody pulls alone, the share of the catch left to each one.',
  'As palavras são de quem pesca e de quem estudou a pesca de tainha em Santa Catarina:': 'The words belong to those who fish, and to those who studied mullet fishing in Santa Catarina, southern Brazil:',
  // lugares
  'Ave-Maria': 'Angelus', 'Pedra': 'Rock', 'Cais': 'Quay', 'Cerração': 'Sea fog', 'Procissão': 'Procession', 'Rede estendida': 'Hung net', 'Casco': 'Hull', 'Torre': 'Tower', 'Lanço': 'The cast', 'Chiado': 'Static', 'Espinhaço': 'Backbone', 'Arrastão': 'Beach seine',
  // 18h
  'Ó, seis da tarde. Quem é da praia vai pra casa. Quem é do mar se apronta.': 'Look, six in the evening. Beach folk head home. Sea folk get ready.',
  'segure para acender · solte para seguir no escuro': 'hold to light the lamp · release to move on in the dark',
  'Hoje o mar tá de ardentia, tás vendo? Mexeu, ele acende.': 'The sea\'s got ardentia tonight, see? Stir it and it lights up.',
  'canal dezesseis. bateira sem luz saindo da Praia Central. identifique-se.': 'channel sixteen. unlit boat leaving Praia Central. identify yourself.',
  'úúúú! Ó o peixe por fora, rapaz!': 'úúúú! Fish out on the sea side, man!', 'Debaixo de luz, toda vela vira tela.': 'Under light, every sail becomes a screen.',
  // 19h
  'Tu acendesse, o mar pagou. Ó lá na costa, ó.': 'You lit up, the sea paid for it. Look over at the coast.',
  'Inventaram pedra de quatro perna pra segurar o mar. Tás tolo?': 'They invented four-legged rocks to hold back the sea. Can you believe it?', 'De dia parece bicho. De noite é, ó.': 'By day they look like animals. By night they are, see.',
  'úúúú! A manta encostou na pedra, ó lá!': 'úúúú! The shoal\'s up against the rock, over there!', 'Pedra também segura imagem.': 'Rock holds images too.',
  // 20h
  'Lá no porto é caixa em cima de caixa, e nada tem dono. Ninguém sabe de quem é, ó.': 'Down at the port it\'s box on top of box, and none of it has an owner. Nobody knows whose it is.', 'as boias de sino guardam o som · passe perto': 'the bell buoys hold the sound · pass close by',
  'movimento no canal do porto. acenda o que tiver.': 'movement in the port channel. light whatever you have.', 'úúúú! Entrou pra dentro do cais, rapaz!': 'úúúú! It went right inside the quay, man!', 'Ninguém declarou essa carga.': 'Nobody declared this cargo.',
  // 21h
  'Cerração, ó. É o mar falando baixinho.': 'Sea fog, see. That\'s the sea speaking softly.', 'A luz bate na água do ar e volta na cara. Quem fica cego é quem acende, tás vendo?': 'The light hits the water in the air and comes back in your face. The one who lights is the one who goes blind, see?',
  'visibilidade zero. varredura ligada. nenhum movimento se perde.': 'zero visibility. scan on. no movement is lost.', 'úúúú! Daqui não se enxerga nada! Vai de ouvido, homi!': 'úúúú! Can\'t see a thing from here! Go by ear, man!',
  'Aqui a imagem não tem parede. Fica no ar.': 'Here the image has no wall. It stays in the air.',
  // 22h
  'Dia de Navegantes cada barco leva a sua vela. Nenhuma precisa de ser vista de longe.': 'On Navegantes day every boat carries its own candle. None of them needs to be seen from afar.', 'trezentas luzes na barra. todas registradas.': 'three hundred lights at the harbor mouth. all of them logged.',
  'úúúú! Tá no meio das velas, ó!': 'úúúú! It\'s in among the candles, look!', 'Quem acende está pedindo alguma coisa.': 'Whoever lights one is asking for something.',
  // 23h
  'Credo, rede secando no escuro parece gente em pé.': 'Lord, nets drying in the dark look like people standing.', 'Tarrafa se faz malha por malha, pra durar mais que a mão de quem fez.': 'A cast net is made mesh by mesh, to outlast the hand that made it.',
  'O pano fica com o jeito do que passou por ele.': 'Cloth keeps the shape of whatever passed through it.', 'úúúú! Na beira, lá nas estaca!': 'úúúú! Close in, over by the stakes!', 'Veio na malha.': 'It came in the mesh.',
  // 0h
  'barco industrial em manobra. pequenos, saiam da frente.': 'industrial vessel maneuvering. small boats, clear the way.', 'Ninguém sabe o nome do dono. Mas tem parente nos dois barco, isso tem.': 'Nobody knows the owner\'s name. But there\'s family on both boats, that there is.',
  'Eles também pescam com luz, ó. Só que a deles não apaga nunca.': 'They fish with light too, see. Only theirs never goes out.', 'úúúú! Isso aí não é pedra não, abre, abre!': 'úúúú! That\'s no rock, steer off, steer off!', 'No aço, tudo parece maior do que é.': 'On steel, everything looks bigger than it is.',
  // 1h
  'Ó as janela lá. Cada uma já foi um peixe de luz.': 'Look at those windows. Each one was once a fish of light.', 'sua luz foi incorporada. obrigado.': 'your light has been incorporated. thank you.',
  'Escala é isso, ó: muita coisinha pequena obrigada a brilhar junto.': 'That\'s scale, see: lots of little things forced to shine together.', 'úúúú! Na beira, ali onde era praia!': 'úúúú! Close in, right where the beach used to be!',
  'De longe é uma imagem. De perto é gente pagando aluguel.': 'From afar it is an image. Up close it is people paying rent.',
  // 2h
  'Escuta. Chuva sem nuvem, ó: é peixe!': 'Listen. Rain without a cloud, see: it\'s fish!', 'O vigia ficava lá na pedra sem acender nada, e enxergava a manta pelo clarão.': 'The lookout stayed up on the rock lighting nothing, and spotted the shoal by its glow.',
  'úúúú! Tainha! Ó a tainha pulando por fora!': 'úúúú! Mullet! Look at the mullet jumping out there!', 'Um segundo fora da água e já virou imagem.': 'One second out of the water and it is already an image.',
  // 3h
  'O mar vai devolvendo, aparelho por aparelho.': 'The sea keeps giving them back, set after set.', '(chiado)': '(static)', 'Dentro de cada tubo tem um Itajaí-Açu doido pra correr.': 'Inside every tube there\'s an Itajaí-Açu river itching to run.',
  'úúúú! Na beira! Isso brilha mas não nada, ó!': 'úúúú! Close in! It shines but it doesn\'t swim, look!', 'O vidro guarda o que passa por ele.': 'Glass keeps what passes through it.',
  // 4h e 5h
  'Agora não acende nada, hein. Nem tarrafa.': 'Now don\'t light anything, okay. And no net.', 'Ela passa por baixo. Sempre passou, desde os antigo.': 'It passes underneath. It always has, since the old folks\' time.', 'Ninguém filmou. Por isso que continua inteira.': 'Nobody filmed it. That\'s why it\'s still whole.',
  'bom dia. a cidade agradece a sua luz.': 'good morning. the city thanks you for your light.',
  // integracao com a galeria (2026-12-04)
  'Ser levado, pelo mar': 'Be carried, by the sea', 'espaço': 'space', 'Dez minutos, com som (melhor com fones). Só quer assistir? Não toque em nada: a noite segue sozinha.': 'Ten minutes, with sound (best with headphones). Just want to watch? Touch nothing: the night goes on by itself.', '← Praia': '← Beach', 'Galeria, andar livre': 'Gallery, walk freely', 'Obras': 'Works', 'Ajuda': 'Help', 'ajuda': 'help', 'menu': 'menu', 'Sem tocar em nada por alguns segundos, a noite anda sozinha, como um filme.': 'Touch nothing for a few seconds and the night moves on by itself, like a film.', 'Prefere andar livre? Galeria': 'Rather walk freely? Gallery', 'Galeria, andar livre entre as mesmas obras': 'Gallery, walk freely among the same works', 'Segure o dedo': 'Hold your finger down', 'Solte sobre a forma': 'Release over the shape', 'Arraste no escuro': 'Drag in the dark', 'conduz a bateira': 'steers the boat', 'Toque em "ver a obra"': 'Tap "see the whole work"', 'a obra inteira, com som': 'the whole work, with sound', 'Segure': 'Hold', 'ou o clique': 'or the mouse button', 'Cursor': 'Cursor', 'conduz a bateira no escuro': 'steers the boat in the dark', 'todas as obras e o disco': 'all the works and the record', 'menu: pausa, recomeçar, galeria': 'menu: pause, start over, gallery',
  // rodada 4 (2026-12-05): a mesma gramatica da praia, menos texto, nomes que dizem o que fazem
  'Ser levado': 'Be carried', '10 min, com som': '10 min, with sound', 'Uma noite de pesca entre as obras. Sem tocar em nada, ela segue sozinha.': 'A night of fishing among the works. Touch nothing and it goes on by itself.',
  'Antes de sair': 'Before you go out', 'Como se pesca': 'How to fish', 'Segure e solte': 'Hold, then release', 'Entendi': 'Got it', 'Continuar': 'Continue', 'A maré segura': 'The tide holds',
  'Ir para outra hora': 'Go to another hour', 'o começo da noite': 'the start of the night', 'começo': 'start', 'agora': 'now', 'ou': 'or', 'Trocar para a Galeria': 'Switch to the Gallery',
  // o fim na areia e o registro
  'Bora pra areia, que o pessoal tá no arrastão.': 'Off to the sand, the folks are hauling the beach seine.', 'Olha o copo chegando, ó!': 'Look, here comes the bag!',
  'segure para seguir': 'hold to move on', 'segure o clique ou espaço para seguir': 'hold click or space to move on', 'Ver a obra inteira': 'See the whole work', 'com som': 'with sound',
  'Remar até ela': 'Row to it', 'Outras obras': 'Other works', 'Obra anterior': 'Previous work', 'Próxima obra': 'Next work', 'anterior': 'previous', 'próxima': 'next', 'remar até lá': 'row there',
  '{n} obras, das 18h às 3h. Toque numa para ver inteira, ou reme até ela.': '{n} works, from 18h to 3h. Tap one to see it whole, or row to it.',
  'O nome vai para a praia de todos se você deixar marcado lá embaixo.': 'Your name joins everyone\'s beach if you leave the box below ticked.',
  'puxe o cabo · arraste para baixo': 'pull the rope · drag downwards', 'deixar meu nome na praia de todos': "leave my name on everyone's beach", 'O traço do nome fica público, num mosaico com todos os nomes. Sem e-mail, sem conta.': 'The stroke of your name becomes public, in a mosaic with every name. No email, no account.', 'seu nome, entre {n} nomes nesta praia': 'your name, among {n} names on this beach', 'o primeiro nome desta praia': 'the first name on this beach', 'os nomes que você deixou nesta praia': 'the names you left on this beach', 'segure · a bateira está chegando na forma': 'keep holding · the boat is reaching the shape', 'puxe o cabo · mouse para baixo ou bata o espaço no ritmo': 'pull the rope · move the mouse down or tap space in rhythm',
  'Antes da onda': 'Before the wave', 'Escreve teu nome na areia': 'Write your name in the sand', 'com o dedo, na areia molhada': 'with your finger, on the wet sand', 'segure o clique e escreva na areia molhada': 'hold the click and write on the wet sand',
  'ou digite': 'or type', 'Pronto, pode vir a onda': 'Done, let the wave come', 'Deixar só as pegadas': 'Leave only footprints', 'O nome fica só neste aparelho.': 'Your name stays on this device.',
  'O registro desta noite': 'The record of this night', 'Teu quinhão desta noite. Ninguém leva o mesmo: o caminho, a luz e o nome são teus.': 'Your share of tonight. Nobody takes the same one: the path, the light and the name are yours.',
  'O que guardar': 'What to keep', 'Foto': 'Photo', 'Vídeo da onda': 'Video of the wave', 'Revelação': 'Print', 'Papel': 'Paper', 'Cianótipo': 'Cyanotype', 'Copiar imagem': 'Copy image',
  'Compartilhar o vídeo': 'Share the video', 'Compartilhar a foto': 'Share the photo', 'Baixar o vídeo': 'Download the video', 'Baixar a foto': 'Download the photo',
  'Guardado nos downloads.': 'Saved to downloads.', 'Não deu para guardar. Tente de novo.': 'Could not save. Try again.', 'Copiada. É só colar.': 'Copied. Just paste it.', 'Não deu para copiar.': 'Could not copy.',
  'noite nº': 'night no.', 'lua nova': 'new moon', 'lua crescente': 'waxing moon', 'lua cheia': 'full moon', 'lua minguante': 'waning moon', 'no mar': 'at sea',
  'Amanheceu': 'Daybreak', 'Guardar a fotografia': 'Save the photograph', 'Pescar de novo, do começo': 'Fish again, from the start', 'Continuar das': 'Continue from', 'Começar do começo, às 18h': 'Start from the beginning, at 6 pm',
  'pausa: outra hora, obras, galeria': 'pause: another hour, works, gallery',
  // guias
  'Lua nova, ó. O mar tá cheio de uma luz que só aparece pra quem apaga a sua.': 'New moon, see. The sea is full of a light that only shows itself to those who put out their own.',
  'Tás vendo? Espantou. Apaga e espera.': 'See that? You scared it off. Put the lamp out and wait.', 'segure a luz sobre a forma': 'hold the light over the shape', 'solte para lançar a tarrafa': 'release to cast the net', 'caiu curta · segure até a malha abrir': 'fell short · hold until the mesh opens',
  'Ixi, acabou o querosene.': 'Uh oh, the kerosene\'s gone.', 'Tem rede na água. Dá uma mão aqui!': 'There\'s a net in the water. Give us a hand here!', 'A luz que tu gastasse tá toda lá, acesa nas janela.': 'The light you spent is all over there, lit up in the windows.',
  'úúúú! Puxa, pessoal, que é de todo mundo!': 'úúúú! Pull, everyone, it belongs to all of us!', 'puxe a rede · arraste na água': 'pull the net · drag across the water', 'puxe a rede · arraste na água ou segure o espaço': 'pull the net · drag across the water or hold space',
  'A cidade dormiu. O que veio na rede já tá nadando de volta.': 'The city\'s asleep. Whatever came in the net is already swimming back.', 'Clareou. Cada um leva o seu quinhão.': 'Day\'s broken. Each one takes a share of the catch.',
  'Para onde olhar': 'Where to look', 'o mar': 'the sea', 'a cidade': 'the city', 'noite': 'night', 'dia': 'day', 'Luz da foto: mais escuro, mais gente': 'Light of the photo: the darker, the more people', 'mais escuro, mais gente': 'the darker, the more people',
  'Pé na areia': 'Feet in the sand', 'O que a foto leva': 'What the photo keeps', 'Pronto': 'Done', 'Pode vir a onda': 'Let the wave come',
  // rodada 8: falas de tempo, trabalho e girias de Itajai, e o fim na areia
  'Terral, mar de almirante. Aproveita, que amanhã vem uma lestada aí.': 'Land breeze, sea flat as a table. Make the most of it, there\'s an easterly coming tomorrow.',
  'Ó, cambou o vento. Era terral, virou nordeste. Entendesse?': 'See, the wind swung round. It was a land breeze, now it is a northeaster. Get it?',
  'Meu cunhado embarcou na traineira. Volta de dois em dois mês, com dinheiro e sem conversa.': 'My brother-in-law shipped out on a purse seiner. He comes home every two months, with money and no stories.',
  'Pedi pra santa bom tempo e peixe na rede. Bom tempo ela deu.': 'I asked the saint for good weather and fish in the net. Good weather, she gave.',
  'E o pombeiro paga o peixe pelo preço da isca. Tás tolo?': 'And the middleman pays for the fish what you would pay for bait. Can you believe it?',
  'A gente na pomboca, eles no cilibrim. Quem vê o cardume primeiro, leva.': 'We have a kerosene lamp, they have searchlights. Whoever sees the shoal first takes it.',
  'Aquele ali botaram o nome de Rancho. Rancho mesmo, só tinha o do meu avô.': 'That one they named Rancho. The only real rancho was my grandfather\'s.',
  'Isso aí é vento sul, nego. Vai dá tainha!': 'That\'s a south wind, mate. There\'ll be mullet!',
  'De dia os chineli de jet ski espantam a manta. De noite ela é nossa.': 'By day the jet ski show-offs scare the shoal away. By night it is ours.',
  'Vai cair um cacau, ó. Deixa de bobiça e recolhe a tralha.': 'A downpour\'s coming, see. Quit fooling around and haul in the gear.',
  'Ixi, secou a pomboca. Acabou o querosene.': 'Uh oh, the lamp\'s dry. The kerosene\'s gone.',
  'Bora pra areia, que a companha tá no arrastão.': 'Off to the sand, the crew is hauling the beach seine.',
  'Tem rede na água. Dá uma mão aqui, ó!': 'There\'s a net in the water. Give us a hand here!',
  'Tás vendo eles? É no escuro que se enxerga a companha.': 'See them? It\'s in the dark that you can see the crew.',
  'úúúú! Para de intizicar e puxa, que é de todo mundo!': 'úúúú! Quit teasing and pull, it belongs to all of us!',
  'Antigamente era cem talha num lanço. Cem talha, nego.': 'It used to be ten thousand fish in one haul. Ten thousand, mate.',
  'Entrou areia, ó. Uma nisquinha. A manta passou por fora, no cerco dos grande.': 'Sand got in, see. A handful. The shoal went by out at sea, into the big boats\' nets.',
  'segure e solte · devolva a luz pro céu': 'hold, then release · give the light back to the sky',
  'segure e solte o espaço · devolva a luz pro céu': 'hold, then release space · give the light back to the sky',
  'úúúú! Ó ela lá em cima!': 'úúúú! Look at her up there!',
  'Antigamente a gente olhava o céu pra saber se dava tainha. Agora é lá que ela dá.': 'We used to read the sky to know if the mullet would come. Now the sky is the only place it does.',
  'A companha continua lá, ó. Só não dá mais pra ver.': 'The crew is still there, see. You just can\'t see them any more.',
  'A ardentia continua lá, ó. Só não dá mais pra ver.': 'The ardentia is still there, see. You just can\'t see it any more.', 'Escala vence. O resto é o que sobra.': 'Scale wins. The rest is what is left.', 'Escala vence. O resto é o que arde.': 'Scale wins. The rest is what burns.'
};
/** textos que ficaram sem traducao: so para os testes */
export const FALTAM = new Set<string>();
/** frases que ja chegam em ingles */
export const JA = new Set(Object.values(D));
export function t(s: string): string { if (!EN || !s) return s; const r = D[s]; if (r === undefined) { if (!JA.has(s)) FALTAM.add(s); return s; } return r; }
/** ficha da obra no idioma da noite. O titulo original sempre vem primeiro */
export const descricao = (o: Artwork) => (EN && o.en?.description) || o.description;
export const nota = (o: Artwork) => (EN && o.en?.curatorialNotes) || o.curatorialNotes || '';
export const tecnica = (o: Artwork) => (EN && o.en?.tecnica) || o.tecnica || o.materials;
export const glosa = (o: Artwork) => (EN && o.en?.title && o.en.title !== o.title ? o.en.title : '');
if (EN && typeof document !== 'undefined') document.documentElement.lang = 'en';
