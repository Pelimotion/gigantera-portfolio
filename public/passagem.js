/*
 * PASSAGEM: a travessia entre a praia e cada lado, contada em duas metades que se encaixam.
 *
 * Areia (praia -> galeria), "entrar no rancho": a camera anda pela areia ate a casa, as tabuas do rancho se fecham
 * dos dois lados e a luz branca acende nas frestas. Na galeria a mesma parede espera a sala carregar e se abre como
 * porta, do meio para fora; a luz se dissolve na sala.
 *
 * Mar (praia -> Bateira), "a noite cai e fica a lamparina": a camera vai ate o barco, a noite desce do ceu com a faixa
 * do por do sol, e sobra so a chama da lamparina onde o barco estava. Na Bateira a mesma chama tremula enquanto a
 * noite carrega e cresce com ela; pronta, a noite se abre em iris a partir da chama.
 *
 * As duas metades se encontram pelo sessionStorage (lado, ponto na tela, hora). Script classico, sem modulo, no
 * comeco do <body> das paginas de destino: a parede (ou a noite) existe ja no primeiro quadro pintado.
 * Movimento reduzido: nada disso, a troca e direta.
 */
(function () {
  var CHAVE = 'gigantera-passagem', calmo = false;
  try { calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* nada */ }
  var raiz = document.documentElement;

  function tabuas() {
    // tabua de rancho: largura, tom e prumo diferentes; a ordem e fixa para as duas metades baterem
    var h = '', n = innerWidth < 600 ? 9 : 15, s = 7;
    for (var i = 0; i < n; i++) {
      s = (s * 9301 + 49297) % 233280; var r = s / 233280;
      s = (s * 9301 + 49297) % 233280; var r2 = s / 233280;
      var lado = i < n / 2 ? -1 : 1, ordem = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2);
      s = (s * 9301 + 49297) % 233280; var r3 = s / 233280;
      h += '<i style="--s:' + (r3 * 0.32).toFixed(2) + ';--n:' + (8 + r2 * 10).toFixed(1) + '%;--w:' + (0.8 + r * 0.5).toFixed(2) + ';--t:' + Math.round(-6 + r2 * 12) + ';--g:' + ((r - 0.5) * 0.5).toFixed(2) + 'deg;--l:' + lado + ';--o:' + ordem.toFixed(2) + '"></i>';
    }
    return '<div class="luz"></div><div class="tabuas">' + h + '</div>';
  }
  function montar(lado, x, y) {
    var d = document.getElementById('passagem'); if (d) d.remove();
    d = document.createElement('div'); d.id = 'passagem'; d.setAttribute('aria-hidden', 'true'); d.className = 'p-' + lado;
    d.style.setProperty('--px', (x * 100).toFixed(2) + '%'); d.style.setProperty('--py', (y * 100).toFixed(2) + '%');
    d.innerHTML = lado === 'areia' ? tabuas() : '<div class="noite"></div><div class="chama"><b></b></div>';
    (document.body || raiz).appendChild(d); return d;
  }
  var proximo = function (f) { requestAnimationFrame(function () { requestAnimationFrame(f); }); };

  window.__passagem = {
    /** praia: encena a saida e navega. Devolve false se nao houver encenacao (movimento reduzido) */
    sair: function (lado, x, y, href, tela) {
      if (calmo) return false;
      try { sessionStorage.setItem(CHAVE, JSON.stringify({ lado: lado, x: x, y: y, t: Date.now() })); } catch (e) { /* modo privado: so a primeira metade */ }
      var d = montar(lado, x, y);
      if (tela) { tela.style.transformOrigin = (x * 100) + '% ' + (y * 100) + '%'; tela.style.transition = 'transform 1.5s cubic-bezier(.55,0,.25,1), filter 1.5s'; }
      proximo(function () { d.classList.add('p-vai'); if (tela) { tela.style.transform = lado === 'areia' ? 'scale(2.6)' : 'scale(1.55)'; tela.style.filter = lado === 'areia' ? 'blur(2px)' : 'brightness(.7)'; } });
      setTimeout(function () { location.assign(href); }, lado === 'areia' ? 1450 : 1500);
      return true;
    },
    /** destino: a parede (ou a chama) abre */
    abrir: function () {
      var d = document.getElementById('passagem'); if (!d || d.classList.contains('p-abre')) return;
      d.classList.add('p-abre'); raiz.classList.remove('chegando');
      setTimeout(function () { d.remove(); raiz.classList.remove('chega-areia', 'chega-mar'); }, d.classList.contains('p-mar') ? 2300 : 2000);
    },
    /** destino Bateira: a chama cresce com o carregamento */
    carga: function (f) { var d = document.getElementById('passagem'); if (d) d.style.setProperty('--carga', String(Math.max(0, Math.min(1, f)))); }
  };

  // voltou pelo historico: a pagina guardada ainda tinha a passagem por cima
  addEventListener('pageshow', function (e) { if (!e.persisted) return; var x = document.getElementById('passagem'); if (x) x.remove(); raiz.classList.remove('chegando', 'chega-areia', 'chega-mar'); var c = document.getElementById('mare'); if (c) { c.style.transition = 'none'; c.style.transform = ''; c.style.filter = ''; } });

  // ---------- chegada ----------
  var p = null;
  try { p = JSON.parse(sessionStorage.getItem(CHAVE) || 'null'); sessionStorage.removeItem(CHAVE); } catch (e) { p = null; }
  var aqui = location.pathname.indexOf('/galeria') === 0 ? 'areia' : location.pathname.indexOf('/bateira') === 0 ? 'mar' : '';
  if (!p || calmo || !aqui || p.lado !== aqui || Date.now() - p.t > 9000) return;
  // na galeria o rancho (rancho.js) ja e a parede de tabua por dentro: a parede fechada fica por cima so ate o primeiro quadro dele
  if (aqui === 'areia' && window.__rancho && window.__rancho.ativo()) {
    var w = montar('areia', +p.x || 0.5, +p.y || 0.5); w.classList.add('p-vai', 'p-chega', 'p-rancho');
    var sumir = function () { if (w.classList.contains('p-some')) return; w.classList.add('p-some'); setTimeout(function () { w.remove(); }, 600); };
    if (window.__rancho.pintou()) sumir();
    addEventListener('gigantera:rancho-quadro', sumir); addEventListener('gigantera:rancho-aberto', sumir); setTimeout(sumir, 5000);
    return;
  }
  raiz.classList.add('chegando', 'chega-' + aqui);
  var d = montar(aqui, +p.x || 0.5, +p.y || 0.5); d.classList.add('p-vai', 'p-chega');
  var t0 = Date.now();
  // a casa (ou o mar) que nao avisar que esta pronta abre mesmo assim: a passagem nunca prende ninguem
  setTimeout(window.__passagem.abrir, aqui === 'mar' ? 14000 : 8000);
  if (aqui === 'areia') {
    // a galeria nao sabe da passagem: abre quando a sala ja tem quadro pintado
    var olhar = function () {
      if (document.querySelector('#root canvas') && Date.now() - t0 > 900) proximo(function () { proximo(window.__passagem.abrir); });
      else setTimeout(olhar, 120);
    };
    olhar();
  }
})();
