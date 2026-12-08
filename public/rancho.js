/*
 * RANCHO: a abertura da galeria. Por dentro de um rancho de pescador, tabua de pe com fresta, a luz da manha entra
 * em faixas pela parede e risca o chao. Enquanto a sala carrega, a cal sobe pelas tabuas (caiacao) e fecha as frestas;
 * no tema escuro e o breu que cobre a madeira. Quando a sala avisa que ja tem quadro pintado (gigantera:sala-pronta),
 * a cal termina, as paredes se afastam ate virar a sala branca (ou preta), e a sala de verdade aparece por baixo.
 *
 * Desenha num Worker com OffscreenCanvas: a thread principal pode travar montando a galeria que o rancho segue liso.
 * Sem Worker, o mesmo motor roda aqui mesmo. Sem WebGL ou com movimento reduzido, nao ha rancho.
 * Script classico, no comeco do <body>, antes de passagem.js: o rancho ja existe no primeiro quadro pintado.
 * A cena e analitica (uma caixa, sem malha): um raio por pixel, 14 passos de luz na poeira, em meia resolucao.
 */
(function () {
  var raiz = document.documentElement, calmo = false;
  try { calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* nada */ }
  if (calmo || !window.WebGLRenderingContext || location.pathname.indexOf('/galeria') !== 0) return;
  // o Worker cria contexto mesmo com WebGL desligado e so nao desenha: a prova e feita aqui, e o contexto de prova e devolvido
  try { var prova = document.createElement('canvas').getContext('webgl'); if (!prova) return; var solta = prova.getExtension('WEBGL_lose_context'); if (solta) solta.loseContext(); } catch (e) { return; }

  var escuro = raiz.getAttribute('data-theme') === 'dark' || /[?&]rancho=breu/.test(location.search);
  var curto = false;
  try { curto = !!sessionStorage.getItem('gigantera-rancho') || /[?&](obra|view)=/.test(location.search); sessionStorage.setItem('gigantera-rancho', '1'); } catch (e) { /* modo privado */ }

  // ---------- o motor: o mesmo codigo no Worker ou aqui ----------
  function motor(tela, o, avisar) {
    var gl = tela.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl || gl.isContextLost()) { avisar({ tipo: 'falhou' }); return null; }
    if (tela.addEventListener) tela.addEventListener('webglcontextlost', function () { avisar({ tipo: 'falhou' }); });
    var VS = 'attribute vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }';
    var FS = [
      'precision highp float;',
      'uniform vec2 R; uniform float T,K,X,B,E; uniform vec3 FIM;',
      'float h1(float n){ return fract(sin(n*127.1)*43758.5453); }',
      'float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
      'float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y); }',
      'float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.; a*=.5; } return s; }',
      // a sala: meia largura, fundo, frente, teto. Cresce com X ate sumir na cor da galeria
      'float W(){ return 2.4*(1.+X*X*7.); } float HT(){ return 2.7*(1.+X*X*4.); } float ZB(){ return -3.6*(1.+X*X*7.); } float ZF(){ return 2.2; }',
      // fresta entre tabuas: u atravessa as tabuas (metros), v sobe. aa: tamanho do pixel em metros
      'float fresta(float u,float v,float s,float aa){ float w=.205,x=u/w+s,i=floor(x),f=fract(x); float hh=h1(i+s*7.); float g=hh<.68?0.:(.01+.07*(hh-.68))*(.2+1.4*vn(vec2(i*3.1,v*1.1+s))); float d=min(f,1.-f)*w; return g<=0.?0.:1.-smoothstep(g*w*.5,g*w*.5+aa,d); }',
      // cal ou breu: a mao do pincel passa em faixas deitadas, cobrindo aos poucos
      'float cal(vec2 q,float s){ float b=fbm(vec2(q.x*.9+s,q.y*5.5))*.8+vn(q*vec2(3.,26.)+s)*.2; return smoothstep(-.04,.04,K*1.15-.1-b); }',
      // a luz que entra pela parede da esquerda e chega no ponto p (0..1), ja descontada a cal que fecha a fresta
      'const vec3 LD=vec3(.93,-.5,-.26);',
      // na poeira (cheia=false) a cal entra so pela media: o feixe todo esmaece, sem pagar o pincel em cada passo
      'float raio(vec3 p,bool cheia,float aa){ vec3 l=normalize(LD); float s=(p.x+W())/l.x; vec3 q=p-l*s; if(q.y<.05||q.y>HT()-.1||q.z<ZB()||q.z>ZF()) return 0.; return fresta(q.z,q.y,3.7,aa)*(cheia?1.-cal(vec2(q.z,q.y),3.7):1.-smoothstep(.2,.85,K)); }',
      'void main(){',
      '  vec2 uv=(gl_FragCoord.xy-.5*R)/min(R.y,R.x*1.15); /* em pe, a sala cabe na largura */ float ta=T;',
      '  vec3 ro=vec3(-.75+sin(ta*.13)*.06+.4*smoothstep(0.,9.,ta),1.45+sin(ta*.37)*.012,1.3-.6*smoothstep(0.,9.,ta)+X*1.2);',
      '  vec3 fw=normalize(vec3(mix(.9,0.,X),mix(1.2,1.32,X),ZB())-ro), rt=normalize(cross(fw,vec3(0.,1.,0.))), up=cross(rt,fw);',
      '  float foco=1.25+.25*X; vec3 rd=normalize(fw*foco+uv.x*rt+uv.y*up);',
      // a caixa por dentro
      '  float tx=((rd.x>0.?W():-W())-ro.x)/rd.x, ty=((rd.y>0.?HT():0.)-ro.y)/rd.y, tz=((rd.z>0.?ZF():ZB())-ro.z)/rd.z; float t=min(tx,min(ty,tz)); vec3 p=ro+rd*t;',
      '  float aa=t*1.6/R.y; vec3 n; vec2 q; float s; float gap=0.,seam=0.;',
      '  if(t==tx){ n=vec3(-sign(rd.x),0.,0.); q=vec2(p.z,p.y); s=rd.x<0.?3.7:9.1; }',
      '  else if(t==ty){ n=vec3(0.,-sign(rd.y),0.); q=vec2(p.x,p.z); s=rd.y<0.?1.3:5.9; }',
      '  else { n=vec3(0.,0.,-sign(rd.z)); q=vec2(p.x,p.y); s=7.7; }',
      '  bool chao=n.y>.5, teto=n.y<-.5, esq=n.x>.5;',
      // madeira: tabua de pe (chao deitado), cada uma num tom, veio e no
      '  float w=chao?.16:.205, xi=floor(q.x/w+s), fi=fract(q.x/w+s);',
      '  float veio=vn(vec2(q.x*24.+h1(xi)*9.,q.y*1.6))*.55+vn(vec2(q.x*48.,q.y*4.))*.25+fbm(q*vec2(6.,.8)+xi)*.35;',
      '  vec3 mad=mix(vec3(.30,.21,.13),vec3(.52,.40,.27),h1(xi*1.7+s))*(.62+.5*veio); mad=mix(mad,vec3(.42,.40,.36)*(.7+.4*veio),.35+.3*h1(xi+2.)); // tabua velha, cinza de sal',
      '  seam=1.-smoothstep(0.,.04+aa/w,min(fi,1.-fi));',
      '  if(!chao&&!teto) gap=fresta(q.x,q.y,s,aa);',
      '  if(teto){ float ca=1.-smoothstep(.0,.05,abs(fract(q.x/.9)-.5)-.42); mad*=.55; mad=mix(mad,vec3(.12,.08,.05),ca); gap=smoothstep(.985,1.,vn(q*vec2(5.,1.)))*.6; }',
      // a porta no fundo, entreaberta: um risco de luz
      '  float porta=0.; if(n.z>.5){ float px=q.x-.55; if(abs(px)<.46&&q.y<2.05){ porta=1.; float tr=smoothstep(.06,.03,abs(q.y-.45))+smoothstep(.06,.03,abs(q.y-1.6)); mad*=.85+.2*tr; gap=max(gap*.2,(1.-smoothstep(.0,.012+aa,abs(px+.44)))*smoothstep(2.05,1.95,q.y)); } }',
      // cal ou breu por cima
      '  float m=cal(q,s); float K2=smoothstep(.65,1.,K);',
      '  vec3 cor=mix(vec3(.93,.92,.88)*(.94+.06*vn(q*vec2(2.,40.))),vec3(.02,.018,.016)*(1.+.6*vn(q*vec2(2.,30.))),B);',
      '  vec3 alb=mix(mad,cor,m); seam*=(1.-K2)*(1.-.6*m); alb*=1.-seam*.55; gap*=1.-m;',
      // luz: o que entra pelas frestas, o ambiente que cresce com a cal (ou some no breu)
      '  vec3 sol=vec3(1.,.83,.6)*3.2; float lit=esq?0.:raio(p+n*.01,true,.02); float ndl=max(dot(n,-normalize(LD)),0.);',
      '  vec3 amb=mix(vec3(.11,.085,.06)+vec3(.05,.035,.02)*(1.-smoothstep(0.,2.5,p.y)),mix(vec3(1.02,1.01,.99),vec3(.05,.05,.055),B),smoothstep(.25,1.,K));',
      '  amb=mix(amb,mix(vec3(.62,.6,.57),vec3(.04),B),m*(1.-smoothstep(.3,1.,K))*.8); vec3 c=alb*(amb+sol*lit*ndl*(1.-K2*.7));',
      '  c+=sol*gap*(1.4+.6*vn(vec2(q.y*3.,ta*.6)))*(1.-K2);',
      // breu brilha um pouco: piche fresco pega o resto de luz da porta
      '  c+=B*m*pow(max(dot(reflect(rd,n),normalize(vec3(.3,.2,1.))),0.),48.)*.12*(1.-X);',
      // poeira nos feixes
      '  float bm=0.; float dt=t/14.; float j=h2(gl_FragCoord.xy+fract(ta)*31.);',
      '  for(int i=0;i<14;i++){ vec3 r=ro+rd*dt*(float(i)+j); float d=.55+.45*vn(r.xz*2.6+vec2(ta*.07,r.y*1.3)); float pz=smoothstep(.93,.99,vn(r.xy*31.+r.z*17.+ta*.2)); bm+=raio(r,false,.06)*(d+pz*3.); }',
      '  c+=sol*bm*dt*.14*(1.-K2);',
      // vinheta, grao; no fim tudo vira a cor da sala
      '  c=mix(c/(1.+c*.55)*1.22,c,K2); c*=1.-.35*dot(uv,uv)*(1.-K2); c+=(h2(gl_FragCoord.xy+ta)-.5)*.025;',
      '  c=mix(c,FIM,smoothstep(.15,1.,X)); c*=E;',
      '  gl_FragColor=vec4(c,1.); }'
    ].join('\n');
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { avisar({ tipo: 'falhou', erro: gl.getShaderInfoLog(s) }); return null; } return s; }
    var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS); if (!v || !f) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { avisar({ tipo: 'falhou' }); return null; }
    gl.useProgram(pr); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var la = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['R', 'T', 'K', 'X', 'B', 'E', 'FIM'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    gl.uniform1f(U.B, o.breu ? 1 : 0); gl.uniform3f(U.FIM, o.fim[0], o.fim[1], o.fim[2]);

    // o tempo do rancho: espera, cal enquanto carrega, cal ate o fim quando a sala fica pronta, e a sala se abre
    var ESPERA = o.curto ? 0.45 : 2.1, t = 0, k = 0, x = 0, pronto = false, tPronto = -1, acabou = false, ultimo = -1, primeiro = true, pressa = 1;
    var proximo = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : function (fn) { return setTimeout(function () { fn(performance.now()); }, 16); };
    function quadro(agora) {
      if (acabou) return;
      var dt = ultimo < 0 ? 0 : Math.min(0.05, (agora - ultimo) / 1000) * o.lento; ultimo = agora; t += dt * pressa;
      if (t > 10 && !pronto) pronto = true;
      if (pronto && tPronto < 0 && t > ESPERA + (o.curto ? 0.2 : 0.7)) tPronto = t;
      if (tPronto < 0) { if (t > ESPERA) k += (0.55 - k) * (1 - Math.exp(-dt * pressa * 0.6)); }
      else { k = Math.min(1, k + dt * pressa / (o.curto ? 0.6 : 1.6)); if (k >= 1) x = Math.min(1, x + dt * pressa / (o.curto ? 0.6 : 1.4)); }
      var e = Math.min(1, t / 0.35);
      gl.viewport(0, 0, tela.width, tela.height); gl.uniform2f(U.R, tela.width, tela.height); gl.uniform1f(U.T, t + 2); gl.uniform1f(U.K, k); gl.uniform1f(U.X, x * x * (3 - 2 * x)); gl.uniform1f(U.E, e);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (primeiro) { primeiro = false; avisar({ tipo: 'quadro' }); }
      if (x >= 1) { acabou = true; avisar({ tipo: 'fim' }); return; }
      proximo(quadro);
    }
    proximo(quadro);
    return {
      receber: function (d) {
        if (d.tipo === 'pronto') pronto = true;
        else if (d.tipo === 'pressa') pressa = 2.2;
        else if (d.tipo === 'tam') { tela.width = d.w; tela.height = d.h; }
      }
    };
  }

  // ---------- a tela ----------
  var dpr = Math.min(window.devicePixelRatio || 1, 2), w0 = innerWidth, h0 = innerHeight;
  function medida() { var px = w0 * h0 * dpr * dpr, k = Math.min(1, Math.sqrt(520000 / Math.max(1, px))) * dpr; return [Math.max(2, Math.round(w0 * k)), Math.max(2, Math.round(h0 * k))]; }
  function novaTela() {
    var t = document.createElement('canvas'); t.id = 'rancho'; t.setAttribute('aria-hidden', 'true');
    var q = medida(); t.width = q[0]; t.height = q[1];
    t.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483100;display:block;background:#0f0b07;transition:opacity .7s ease;cursor:progress;touch-action:none';
    t.addEventListener('pointerdown', function () { if (falar) falar({ tipo: 'pressa' }); });
    return t;
  }
  var c = novaTela(); (document.body || raiz).appendChild(c); raiz.classList.add('com-rancho');
  var fim = escuro ? [0.031, 0.035, 0.039] : [0.961, 0.957, 0.933];
  var salaPronta = false, pintou = false;
  var opcoes = { breu: escuro, curto: curto, fim: fim, lento: /[?&]rancho=lento/.test(location.search) ? 0.2 : 1 }, falar = null, encerrado = false;

  function encerrar() {
    if (encerrado) return; encerrado = true; c.style.opacity = '0'; c.style.pointerEvents = 'none';
    raiz.classList.remove('com-rancho'); try { window.dispatchEvent(new Event('gigantera:rancho-aberto')); } catch (e) { /* nada */ }
    setTimeout(function () { c.remove(); if (trab) trab.terminate(); }, 800);
  }
  function ouvir(d) {
    if (d.tipo === 'quadro') { pintou = true; try { window.dispatchEvent(new Event('gigantera:rancho-quadro')); } catch (e) { /* nada */ } }
    if (d.tipo === 'fim' || d.tipo === 'falhou') encerrar();
  }
  // a tela entregue ao Worker nao volta: se ele falhar antes do primeiro quadro, uma tela nova roda o motor aqui mesmo
  function aqui() {
    var velha = c; c = novaTela(); velha.replaceWith(c); falar = function () {};
    var m = motor(c, opcoes, ouvir); if (!m) { encerrar(); return; } falar = m.receber; if (salaPronta) falar({ tipo: 'pronto' });
  }

  var trab = null;
  try {
    if (c.transferControlToOffscreen && window.Worker && window.OffscreenCanvas) {
      var fonte = 'var motor=' + motor.toString() + ';var m=null;onmessage=function(e){var d=e.data;if(d.tipo==="inicio"){m=motor(d.tela,d.o,function(x){postMessage(x);});}else if(m)m.receber(d);};';
      var url = URL.createObjectURL(new Blob([fonte], { type: 'text/javascript' }));
      trab = new Worker(url); URL.revokeObjectURL(url);
      var off = c.transferControlToOffscreen();
      var viu = false;
      var caiu = function () { if (encerrado) return; if (viu) { encerrar(); return; } viu = true; trab.terminate(); trab = null; aqui(); };
      trab.onmessage = function (e) { var d = e.data; if (d.tipo === 'quadro') viu = true; if (d.tipo === 'falhou') caiu(); else ouvir(d); };
      trab.onerror = caiu;
      trab.postMessage({ tipo: 'inicio', tela: off, o: opcoes }, [off]);
      falar = function (d) { trab.postMessage(d); };
    }
  } catch (e) { if (trab) trab.terminate(); trab = null; falar = null; if (off) aqui(); }
  if (!falar) { var m = motor(c, opcoes, ouvir); if (!m) { encerrar(); return; } falar = m.receber; }

  addEventListener('resize', function () { w0 = innerWidth; h0 = innerHeight; var q = medida(); falar({ tipo: 'tam', w: q[0], h: q[1] }); });
  // a sala avisa quando ja tem quadro pintado; quem nao avisar abre mesmo assim (o motor encerra sozinho aos 10 s)
  addEventListener('gigantera:sala-pronta', function () { salaPronta = true; falar({ tipo: 'pronto' }); });
  // pressa: tocar ou apertar uma tecla acelera
  addEventListener('keydown', function (e) { if (!encerrado && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) falar({ tipo: 'pressa' }); });
  // o rancho nunca prende ninguem
  setTimeout(encerrar, 20000 / opcoes.lento);
  window.__rancho = { ativo: function () { return !encerrado; }, pintou: function () { return pintou; } };
})();
