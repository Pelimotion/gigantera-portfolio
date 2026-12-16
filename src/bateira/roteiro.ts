/**
 * ROTEIRO DE BATEIRA, uma noite de pesca.
 * Bateira e o barco pequeno, de tabua, de quem pesca perto de casa.
 * Uma noite de lua nova, das seis da tarde as cinco da manha. Acender para o barco e deixa procurar.
 * Soltar sobre a forma lanca a tarrafa e traz a obra. Apagar faz a bateira andar e devolve o mar.
 * A luz nao se cria, muda de dono: cada lampejo sai do mar e vira janela acesa na cidade.
 * No fim, o arrastao: puxar junto a rede que traz a luz de volta.
 *
 * Vozes:
 *   noite   legenda, quem conta
 *   vigia   quem le a agua da pedra e grita o peixe (o apupo)
 *   radio   VHF da barra, canal 16: quem administra
 *   guia    instrucao curta
 *
 * LUGARES sao do mar e nao mudam. As OBRAS vem de src/data/acervo.json e podem ser trocadas:
 * cada uma ocupa um lugar (mar.lugar) e traz a propria frase de chegada (mar.fala).
 */
import { ACERVO, cartaz, distribuir, caminho, type Vela } from '../data/acervo';
import { AUTHORIAL_TRACKS_CATALOG } from '../data/artworks';
import type { Artwork } from '../types/art';
import { JA, EN } from './idioma';

export type Voz = 'noite' | 'vigia' | 'radio' | 'guia';
export interface Fala { em: number; voz: Voz; texto: string; n?: number }
export type Suporte = 'vela' | 'pedra' | 'cais' | 'cerracao' | 'procissao' | 'rede' | 'casco' | 'torre' | 'lanco' | 'tubos';

export interface Ceu { topo: number; meio: number; hor: number; sol: number; solForca: number; ladoSol: number; estrelas: number; bruma: number; densidade: number }
interface Lugar {
  hora: string; titulo: string; suporte: Suporte | null;
  /** desvio lateral do ponto de parada, lado em que a forma aparece (-1 na beira, do lado de terra; 1 por fora, do lado do mar) e distancia */
  x: number; lado: number; dist: number;
  faixa: string; ceu: Ceu; falas: Fala[];
  /** grito do vigia e frase de chegada quando a obra nao traz a sua */
  vigia?: string; chegada?: string;
}
export interface Hora extends Lugar { obra: Artwork | null; obraId: string | null }

const noite: Ceu = { topo: 0x01030a, meio: 0x030914, hor: 0x07121d, sol: 0x000000, solForca: 0, ladoSol: -1, estrelas: 1, bruma: 0x050d16, densidade: 0.0042 };

const LUGARES: Lugar[] = [
  { hora: '18h', titulo: 'Ave-Maria', suporte: 'vela', x: 0, lado: 1, dist: 24, faixa: 'track-13-calmaria',
    ceu: { ...noite, topo: 0x0c1830, meio: 0x2a3a52, hor: 0x8a5a48, sol: 0xff9a55, solForca: 1, estrelas: 0.35, bruma: 0x2a3242, densidade: 0.0038 },
    falas: [
      { em: 0.06, voz: 'noite', texto: 'Ó, seis da tarde. Quem é da praia vai pra casa. Quem é do mar se apronta.' },
      { em: 0.24, voz: 'guia', texto: 'segure para acender · solte para seguir no escuro' },
      { em: 0.4, voz: 'noite', texto: 'Hoje o mar tá de ardentia, tás vendo? Mexeu, ele acende.' },
      { em: 0.56, voz: 'noite', texto: 'Terral, mar de almirante. Aproveita, que amanhã vem uma lestada aí.' },
      { em: 0.74, voz: 'radio', texto: 'canal dezesseis. bateira sem luz saindo da Praia Central. identifique-se.' }
    ], vigia: 'úúúú! Ó o peixe por fora, rapaz!', chegada: 'Debaixo de luz, toda vela vira tela.' },
  { hora: '19h', titulo: 'Pedra', suporte: 'pedra', x: 10, lado: -1, dist: 25, faixa: 'track-06-un-disney',
    ceu: { ...noite, topo: 0x040a18, meio: 0x0b1728, hor: 0x2c2630, sol: 0xd0603a, solForca: 0.35, estrelas: 0.7, bruma: 0x0e1622 },
    falas: [
      { em: 0.16, voz: 'noite', texto: 'Tu acendesse, o mar pagou. Ó lá na costa, ó.' },
      { em: 0.46, voz: 'noite', texto: 'Inventaram pedra de quatro perna pra segurar o mar. Tás tolo?' },
      { em: 0.62, voz: 'noite', texto: 'De dia parece bicho. De noite é, ó.' },
      { em: 0.8, voz: 'noite', texto: 'Ó, cambou o vento. Era terral, virou nordeste. Entendesse?' }
    ], vigia: 'úúúú! A manta encostou na pedra, ó lá!', chegada: 'Pedra também segura imagem.' },
  { hora: '20h', titulo: 'Cais', suporte: 'cais', x: -8, lado: 1, dist: 26, faixa: 'track-05-notalgia', ceu: { ...noite },
    falas: [
      { em: 0.12, voz: 'noite', texto: 'Lá no porto é caixa em cima de caixa, e nada tem dono. Ninguém sabe de quem é, ó.' },
      { em: 0.3, voz: 'noite', texto: 'Meu cunhado embarcou na traineira. Volta de dois em dois mês, com dinheiro e sem conversa.' },
      { em: 0.46, voz: 'guia', texto: 'as boias de sino guardam o som · passe perto' },
      { em: 0.7, voz: 'radio', texto: 'movimento no canal do porto. acenda o que tiver.' }
    ], vigia: 'úúúú! Entrou pra dentro do cais, rapaz!', chegada: 'Ninguém declarou essa carga.' },
  { hora: '21h', titulo: 'Cerração', suporte: 'cerracao', x: 6, lado: -1, dist: 22, faixa: 'track-08-fisherman',
    ceu: { ...noite, topo: 0x060b10, meio: 0x0f181e, hor: 0x1c272e, estrelas: 0.02, bruma: 0x18242b, densidade: 0.018 }, // cerracao de verdade: sem estrelas, a cidade some no cinza
    falas: [
      { em: 0.16, voz: 'noite', texto: 'Cerração, ó. É o mar falando baixinho.' },
      { em: 0.44, voz: 'noite', texto: 'A luz bate na água do ar e volta na cara. Quem fica cego é quem acende, tás vendo?' },
      { em: 0.7, voz: 'radio', texto: 'visibilidade zero. varredura ligada. nenhum movimento se perde.' }
    ], vigia: 'úúúú! Daqui não se enxerga nada! Vai de ouvido, homi!', chegada: 'Aqui a imagem não tem parede. Fica no ar.' },
  { hora: '22h', titulo: 'Procissão', suporte: 'procissao', x: -10, lado: 1, dist: 24, faixa: 'track-03-apenas', ceu: { ...noite },
    falas: [
      { em: 0.16, voz: 'noite', texto: 'Dia de Navegantes cada barco leva a sua vela. Nenhuma precisa de ser vista de longe.' },
      { em: 0.4, voz: 'noite', texto: 'Pedi pra santa bom tempo e peixe na rede. Bom tempo ela deu.' },
      { em: 0.64, voz: 'radio', texto: 'trezentas luzes na barra. todas registradas.' }
    ], vigia: 'úúúú! Tá no meio das velas, ó!', chegada: 'Quem acende está pedindo alguma coisa.' },
  { hora: '23h', titulo: 'Rede estendida', suporte: 'rede', x: 4, lado: -1, dist: 23, faixa: 'track-17-sobnome', ceu: { ...noite },
    falas: [
      { em: 0.16, voz: 'noite', texto: 'Credo, rede secando no escuro parece gente em pé.' },
      { em: 0.44, voz: 'noite', texto: 'Tarrafa se faz malha por malha, pra durar mais que a mão de quem fez.' },
      { em: 0.62, voz: 'noite', texto: 'O pano fica com o jeito do que passou por ele.' },
      { em: 0.8, voz: 'noite', texto: 'E o pombeiro paga o peixe pelo preço da isca. Tás tolo?' }
    ], vigia: 'úúúú! Na beira, lá nas estaca!', chegada: 'Veio na malha.' },
  { hora: '0h', titulo: 'Casco', suporte: 'casco', x: -6, lado: 1, dist: 27, faixa: 'track-04-giant-mullets', ceu: { ...noite },
    falas: [
      { em: 0.14, voz: 'radio', texto: 'barco industrial em manobra. pequenos, saiam da frente.' },
      { em: 0.36, voz: 'noite', texto: 'Ninguém sabe o nome do dono. Mas tem parente nos dois barco, isso tem.' },
      { em: 0.6, voz: 'noite', texto: 'Eles também pescam com luz, ó. Só que a deles não apaga nunca.' },
      { em: 0.8, voz: 'noite', texto: 'A gente na pomboca, eles no cilibrim. Quem vê o cardume primeiro, leva.' }
    ], vigia: 'úúúú! Isso aí não é pedra não, abre, abre!', chegada: 'No aço, tudo parece maior do que é.' },
  { hora: '1h', titulo: 'Torre', suporte: 'torre', x: -12, lado: -1, dist: 28, faixa: 'track-02-danse', ceu: { ...noite },
    falas: [
      { em: 0.16, voz: 'noite', texto: 'Ó as janela lá. Cada uma já foi um peixe de luz.' },
      { em: 0.44, voz: 'radio', texto: 'sua luz foi incorporada. obrigado.' },
      { em: 0.64, voz: 'noite', texto: 'Escala é isso, ó: muita coisinha pequena obrigada a brilhar junto.' },
      { em: 0.82, voz: 'noite', texto: 'Aquele ali botaram o nome de Rancho. Rancho mesmo, só tinha o do meu avô.' }
    ], vigia: 'úúúú! Na beira, ali onde era praia!', chegada: 'De longe é uma imagem. De perto é gente pagando aluguel.' },
  { hora: '2h', titulo: 'Lanço', suporte: 'lanco', x: 6, lado: 1, dist: 22, faixa: 'track-16-techno-1', ceu: { ...noite },
    falas: [
      { em: 0.1, voz: 'noite', texto: 'Isso aí é vento sul, nego. Vai dá tainha!' },
      { em: 0.3, voz: 'noite', texto: 'Escuta. Chuva sem nuvem, ó: é peixe!' },
      { em: 0.52, voz: 'noite', texto: 'O vigia ficava lá na pedra sem acender nada, e enxergava a manta pelo clarão.' },
      { em: 0.74, voz: 'noite', texto: 'De dia os chineli de jet ski espantam a manta. De noite ela é nossa.' }
    ], vigia: 'úúúú! Tainha! Ó a tainha pulando por fora!', chegada: 'Um segundo fora da água e já virou imagem.' },
  { hora: '3h', titulo: 'Chiado', suporte: 'tubos', x: 0, lado: -1, dist: 23, faixa: 'track-11-assuviu', ceu: { ...noite },
    falas: [
      { em: 0.16, voz: 'noite', texto: 'O mar vai devolvendo, aparelho por aparelho.' },
      { em: 0.48, voz: 'radio', texto: '(chiado)' },
      { em: 0.64, voz: 'noite', texto: 'Dentro de cada tubo tem um Itajaí-Açu doido pra correr.' },
      { em: 0.82, voz: 'noite', texto: 'Vai cair um cacau, ó. Deixa de bobiça e recolhe a tralha.' }
    ], vigia: 'úúúú! Na beira! Isso brilha mas não nada, ó!', chegada: 'O vidro guarda o que passa por ele.' },
  { hora: '4h', titulo: 'Espinhaço', suporte: null, x: -4, lado: 1, dist: 20, faixa: 'track-15-tranca', ceu: { ...noite, estrelas: 1.25 },
    falas: [
      { em: 0.2, voz: 'noite', texto: 'Agora não acende nada, hein. Nem tarrafa.' },
      { em: 0.46, voz: 'noite', texto: 'Ela passa por baixo. Sempre passou, desde os antigo.' },
      { em: 0.76, voz: 'noite', texto: 'Ninguém filmou. Por isso que continua inteira.' }
    ] },
  { hora: '5h', titulo: 'Arrastão', suporte: null, x: 0, lado: 1, dist: 20, faixa: 'track-01-automar',
    ceu: { ...noite, topo: 0x030915, meio: 0x081426, hor: 0x142436, estrelas: 1, ladoSol: 1 },
    falas: [
      { em: 0.3, voz: 'radio', texto: 'bom dia. a cidade agradece a sua luz.' }
    ] }
];

// ---------- as obras entram no mar ----------
export const LUGARES_OBRA = LUGARES.filter((l) => l.suporte).map((l) => l.suporte as string);
const { lugar: noLugar, sobra } = distribuir(ACERVO.obras, LUGARES_OBRA);
/** lugar sem obra nao entra na noite: com menos obras a noite e mais curta */
export const HORAS: Hora[] = LUGARES.filter((l) => !l.suporte || noLugar.has(l.suporte)).map((l) => {
  const obra = l.suporte ? noLugar.get(l.suporte)! : null;
  if (EN && obra?.en?.fala) JA.add(obra.en.fala);
  return { ...l, obra, obraId: obra?.id ?? null, chegada: (EN && obra?.en?.fala) || obra?.mar?.fala || l.chegada };
});
export const I_FIM = HORAS.length - 1, I_CORPO = HORAS.length - 2;
export const OBRAS_NO_MAR = HORAS.filter((h) => h.obra).length;
export const horaDaObra = (id: string | null) => { if (!id) return -1; const i = HORAS.findIndex((h) => h.obraId === id); return i >= 0 ? i : ESCULTURA?.id === id ? I_CORPO : -1; };
const hora12 = (h: number) => Math.round((h / 11) * I_FIM);

export const ABERTURA = 'Lua nova, ó. O mar tá cheio de uma luz que só aparece pra quem apaga a sua.';
export const ESPANTOU = 'Tás vendo? Espantou. Apaga e espera.';
export const MIRE = 'segure a luz sobre a forma';
export const LANCE = 'solte para lançar a tarrafa';
export const CURTO = 'caiu curta · segure até a malha abrir';
export const CHEGANDO = 'segure · a bateira está chegando na forma';
/** depois da onda: o nome entre todos os que ja passaram pela praia ({n} vira o numero) */
export const MOSAICO = { varios: 'seu nome, entre {n} nomes nesta praia', primeiro: 'o primeiro nome desta praia', aparelho: 'os nomes que você deixou nesta praia' };
export const FIM = {
  mao: [
    { em: 1, voz: 'noite', texto: 'Ixi, secou a pomboca. Acabou o querosene.' }
  ] as Fala[],
  /** na areia: o arrastao de praia. A companha e feita da mesma ardentia: so aparece no escuro */
  praia: [
    { em: 1.5, voz: 'noite', texto: 'Bora pra areia, que a companha tá no arrastão.' },
    { em: 8.5, voz: 'noite', texto: 'Tem rede na água. Dá uma mão aqui, ó!' },
    { em: 15, voz: 'noite', texto: 'Tás vendo eles? É no escuro que se enxerga a companha.' },
    { em: 24, voz: 'noite', texto: 'A luz que tu gastasse tá toda lá, acesa nas janela.' },
    { em: 32, voz: 'vigia', texto: 'úúúú! Para de intizicar e puxa, que é de todo mundo!' },
    { em: 42, voz: 'noite', texto: 'Antigamente era cem talha num lanço. Cem talha, nego.' }
  ] as Fala[],
  copo: 'Olha o copo chegando, ó!',
  guia: 'puxe o cabo · arraste para baixo',
  guiaTecla: 'puxe o cabo · mouse para baixo ou bata o espaço no ritmo',
  /** o copo chegou: pouco peixe, muita luz */
  apagou: 'Entrou areia, ó. Uma nisquinha. A manta passou por fora, no cerco dos grande.',
  /** a luz do copo vai para o ceu e vira a constelacao do Espinhaco */
  soltar: 'segure e solte · devolva a luz pro céu',
  soltarTecla: 'segure e solte o espaço · devolva a luz pro céu',
  subiu: [
    { em: 2.5, voz: 'vigia', texto: 'úúúú! Ó ela lá em cima!' },
    { em: 6.5, voz: 'noite', texto: 'Antigamente a gente olhava o céu pra saber se dava tainha. Agora é lá que ela dá.' }
  ] as Fala[],
  aurora: [
    { em: 1.5, voz: 'noite', texto: 'Clareou. Cada um leva o seu quinhão.' },
    { em: 7, voz: 'noite', texto: 'A companha continua lá, ó. Só não dá mais pra ver.' }
  ] as Fala[],
  sobra: 'Escala vence. O resto é o que sobra.',
  arde: 'Escala vence. O resto é o que arde.'
};

/** 17 boias de sino: uma por faixa do disco */
export const BOIAS: { faixa: string; hora: number; em: number; x: number }[] = ([
  ['track-13-calmaria', 0, 0.34, 1], ['track-10-feed-your-soul', 0, 0.64, -6],
  ['track-06-un-disney', 1, 0.34, 5], ['track-12-bicho-malandro', 1, 0.66, -5],
  ['track-05-notalgia', 2, 0.34, -4], ['track-07-sintetic-olive', 2, 0.62, 6],
  ['track-08-fisherman', 3, 0.4, 3], ['track-09-talking-peoplr', 4, 0.3, -6],
  ['track-03-apenas', 4, 0.6, 4], ['track-17-sobnome', 5, 0.4, -3],
  ['track-04-giant-mullets', 6, 0.34, 6], ['track-14-todas-linguas', 7, 0.3, -6],
  ['track-02-danse', 7, 0.6, 3], ['track-16-techno-1', 8, 0.4, -4],
  ['track-11-assuviu', 9, 0.4, 5], ['track-15-tranca', 10, 0.26, -3],
  ['track-01-automar', 11, 0.4, 2]
] as [string, number, number, number][]).map(([faixa, h, em, x]) => ({ faixa, hora: hora12(h), em, x }));

/** barcos fundeados: obras que nao couberam nos lugares e stills do arquivo, pintados na vela. So a luz mostra */
const PONTOS_BARCO = [[1, 0.3, -14], [2, 0.3, 14], [3, 0.28, -13], [5, 0.28, 14], [6, 0.28, -14], [7, 0.34, 16], [8, 0.3, -14], [9, 0.3, 14], [4, 0.28, 15], [10, 0.6, -15]];
const imagens: Vela[] = [...sobra.map((o) => ({ imagem: cartaz(o), proporcao: o.aspectRatioNum || 9 / 16 })), ...ACERVO.velas].filter((v) => v.imagem);
export const BARCOS = PONTOS_BARCO.slice(0, imagens.length).map(([h, em, x], i) => ({ imagem: imagens[i].imagem, proporcao: imagens[i].proporcao, hora: hora12(h), em, x }));

export const obraPorId = (id: string | null): Artwork | null => (id && ACERVO.obras.find((o) => o.id === id)) || null;
export const OBRAS = ACERVO.obras;
export const FAIXAS = AUTHORIAL_TRACKS_CATALOG;
export const ESCULTURA = ACERVO.obras.find((o) => o.interactiveExperience === 'espinhaco') || null;
export const TELAO = ACERVO.telao || caminho('mar:semana-arte.mp4');
export const arq = (p: string) => caminho('site:bateira/' + p);
export { cartaz, fontes } from '../data/acervo';
