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
  'Seis da tarde. Quem é da praia volta. Quem é do mar sai.': 'Six in the evening. Beach people go home. Sea people go out.',
  'segure para acender · solte para seguir no escuro': 'hold to light the lamp · release to move on in the dark',
  'Hoje tem ardentia: o mar acende quando alguém mexe nele.': 'Tonight there is ardentia: the sea lights up when someone stirs it.',
  'embarcação sem luz na saída da praia, canal dezesseis. identifique-se.': 'unlit vessel leaving the beach, channel sixteen. identify yourself.',
  'úúúú! Tem peixe por fora!': 'úúúú! Fish on the sea side!', 'Debaixo de luz, toda vela vira tela.': 'Under light, every sail becomes a screen.',
  // 19h
  'Cada vez que você acende, o mar paga. Olhe a costa.': 'Every time you light up, the sea pays. Look at the coast.',
  'Fizeram pedra de quatro pernas para segurar a água.': 'They made four-legged rocks to hold back the water.', 'De dia parecem bicho. De noite são.': 'By day they look like animals. By night they are.',
  'úúúú! Manta encostada na pedra!': 'úúúú! A shoal up against the rock!', 'Pedra também segura imagem.': 'Rock holds images too.',
  // 20h
  'O porto guarda, caixa por caixa, o que ainda não tem dono.': 'The port stores, box by box, what nobody owns yet.', 'as boias de sino guardam o som · passe perto': 'the bell buoys hold the sound · pass close by',
  'movimento no canal. acenda o que tiver.': 'movement in the channel. light whatever you have.', 'úúúú! Passou para dentro do cais!': 'úúúú! It went inside the quay!', 'Ninguém declarou essa carga.': 'Nobody declared this cargo.',
  // 21h
  'Cerração é o mar falando baixo.': 'Fog is the sea speaking low.', 'A luz bate na água do ar e volta. Quem fica cego é quem ilumina.': 'Light hits the water in the air and comes back. The one who lights is the one who goes blind.',
  'visibilidade zero. varredura ligada. nenhum movimento se perde.': 'zero visibility. scan on. no movement is lost.', 'úúúú! Daqui não se vê nada. Vai pelo ouvido!': 'úúúú! Can\'t see a thing from here. Go by ear!',
  'Aqui a imagem não tem parede. Fica no ar.': 'Here the image has no wall. It stays in the air.',
  // 22h
  'Cada barco leva uma vela. Nenhuma precisa ser vista de longe.': 'Each boat carries a candle. None needs to be seen from afar.', 'trezentas luzes na barra. todas registradas.': 'three hundred lights at the harbor mouth. all of them logged.',
  'úúúú! Vai no meio das velas!': 'úúúú! In among the candles!', 'Quem acende está pedindo alguma coisa.': 'Whoever lights one is asking for something.',
  // 23h
  'Rede secando no escuro parece gente em pé.': 'Nets drying in the dark look like people standing.', 'Tarrafa se faz malha por malha, para durar mais que a mão.': 'A cast net is made mesh by mesh, to outlast the hand.',
  'Pano guarda a forma do que passou por ele.': 'Cloth keeps the shape of what passed through it.', 'úúúú! Na beira, nas estacas!': 'úúúú! Close in, by the stakes!', 'Veio na malha.': 'It came in the mesh.',
  // 0h
  'barco industrial em manobra. pequenos, saiam da frente.': 'industrial vessel maneuvering. small boats, clear the way.', 'Ninguém sabe o nome de quem manda. Mas tem família nos dois barcos.': 'Nobody knows the owner\'s name. But there is family on both boats.',
  'Eles também pescam com luz. Só que a deles não apaga.': 'They fish with light too. Only theirs never goes out.', 'úúúú! Isso aí não é pedra, abre!': 'úúúú! That is no rock, steer off!', 'No aço, tudo parece maior do que é.': 'On steel, everything looks bigger than it is.',
  // 1h
  'Cada janela daquelas já foi um peixe de luz.': 'Each of those windows was once a fish of light.', 'sua luz foi incorporada. obrigado.': 'your light has been incorporated. thank you.',
  'Escala é isso: muita coisa pequena, obrigada a brilhar junto.': 'That is scale: many small things, forced to shine together.', 'úúúú! Na beira, onde era praia!': 'úúúú! Close in, where the beach used to be!',
  'De longe é uma imagem. De perto é gente pagando aluguel.': 'From afar it is an image. Up close it is people paying rent.',
  // 2h
  'Ouve. É chuva sem nuvem: é peixe.': 'Listen. Rain without a cloud: it is fish.', 'O vigia olhava da pedra, sem acender nada, e via a manta pelo clarão.': 'The lookout watched from the rock, lighting nothing, and saw the shoal by its glow.',
  'úúúú! Tainha! Tainha pulando por fora!': 'úúúú! Mullet! Mullet jumping on the sea side!', 'Um segundo fora da água e já virou imagem.': 'One second out of the water and it is already an image.',
  // 3h
  'O mar devolve aparelho por aparelho.': 'The sea gives back set after set.', '(chiado)': '(static)', 'Dentro de cada tubo tem um rio querendo correr.': 'Inside every tube there is a river wanting to run.',
  'úúúú! Na beira! Isso brilha mas não nada!': 'úúúú! Close in! It shines but it doesn\'t swim!', 'O vidro guarda o que passa por ele.': 'Glass keeps what passes through it.',
  // 4h e 5h
  'Agora não acenda. Nem tarrafa.': 'Now light nothing. And no net.', 'Ela passa por baixo. Sempre passou.': 'It passes underneath. It always has.', 'Ninguém filmou. Por isso continua inteira.': 'Nobody filmed it. That is why it is still whole.',
  'bom dia. a cidade agradece a sua luz.': 'good morning. the city thanks you for your light.',
  // integracao com a galeria (2026-12-04)
  'Ser levado, pelo mar': 'Be carried, by the sea', 'espaço': 'space', 'Uns dez minutos, com som, melhor com fones. Se preferir só assistir, não faça nada: a noite segue sozinha. Dá para parar a qualquer hora.': 'About ten minutes, with sound, best with headphones. If you only want to watch, do nothing: the night goes on by itself. You can stop at any time.', '← Praia': '← Beach', 'Galeria, andar livre': 'Gallery, walk freely', 'Obras': 'Works', 'Ajuda': 'Help', 'ajuda': 'help', 'menu': 'menu', 'Sem tocar em nada por alguns segundos, a noite anda sozinha, como um filme.': 'Touch nothing for a few seconds and the night moves on by itself, like a film.', 'Prefere andar livre? Galeria': 'Rather walk freely? Gallery', 'Galeria, andar livre entre as mesmas obras': 'Gallery, walk freely among the same works', 'Segure o dedo': 'Hold your finger down', 'Solte sobre a forma': 'Release over the shape', 'Arraste no escuro': 'Drag in the dark', 'conduz a bateira': 'steers the boat', 'Toque em "ver a obra"': 'Tap "see the whole work"', 'a obra inteira, com som': 'the whole work, with sound', 'Segure': 'Hold', 'ou o clique': 'or the mouse button', 'Cursor': 'Cursor', 'conduz a bateira no escuro': 'steers the boat in the dark', 'todas as obras e o disco': 'all the works and the record', 'menu: pausa, recomeçar, galeria': 'menu: pause, start over, gallery',
  // guias
  'Lua nova. O mar está cheio de uma luz que só aparece para quem apaga a sua.': 'New moon. The sea is full of a light that only shows itself to those who put out their own.',
  'Viu? Foi embora. Apague e espere.': 'See? It left. Put out the lamp and wait.', 'segure a luz sobre a forma': 'hold the light over the shape', 'solte para lançar a tarrafa': 'release to cast the net', 'caiu curta · segure até a malha abrir': 'fell short · hold until the mesh opens',
  'Acabou o querosene.': 'The kerosene is gone.', 'Tem rede na água. Dá a mão.': 'There is a net in the water. Lend a hand.', 'A luz que você gastou está toda lá, acesa nas janelas.': 'The light you spent is all there, lit in the windows.',
  'úúúú! Puxa, que é de todo mundo!': 'úúúú! Pull, it belongs to everyone!', 'puxe a rede · arraste na água': 'pull the net · drag across the water', 'puxe a rede · arraste na água ou segure o espaço': 'pull the net · drag across the water or hold space',
  'A cidade dorme. O que veio na rede já está nadando.': 'The city sleeps. What came in the net is already swimming.', 'Amanhece. Cada um leva o seu quinhão.': 'Daybreak. Each one takes a share of the catch.',
  'A ardentia continua lá. Só não dá mais para ver.': 'The ardentia is still there. It just can\'t be seen any more.', 'Escala vence. O resto é o que sobra.': 'Scale wins. The rest is what is left.', 'Escala vence. O resto é o que arde.': 'Scale wins. The rest is what burns.'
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
