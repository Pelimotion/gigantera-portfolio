/**
 * A PRAIA EM PERSPECTIVA. WebGL2 puro, sem three: a porta de entrada tem que abrir na hora.
 *
 * Na areia, a galeria e um rancho de pesca caicara: barraco de tabua, telha capa e canal. De dentro sai uma luz branca
 * que escapa pelas frestas entre as tabuas, pela porta e pela janela, e deita listras na areia. A meia-agua que olha
 * para quem chega esta sendo refeita, so caibro e ripa, e por entre eles se ve o que o rancho guarda: as obras acesas.
 * No mar, a bateira com a lamparina, e a rede com as mesmas obras nadando.
 * A mare (0 areia, 1 mar) move a linha da agua e a hora: o dia fica do lado da casa, a noite do lado do barco.
 *
 * Mundo: y para cima, chao em y = 0. P = (x, z) no chao; x cresce da terra para o mar.
 */
import { CASA, medidaObra, montarCanoa, montarCasa, Malha } from './casa';
import { Filme } from './filme';

const RUIDO = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }`;
/** a linha da agua: uC.x na mare baixa (areia toda a mostra), uC.y na mare cheia (a agua chega perto da casa) */
const MUNDO = `
uniform float uT,uM; uniform vec2 uC;
float costa(float z){ float onda=.018*sin(uT*.55)+.012*sin(uT*.37+z*3.); return mix(uC.x,uC.y,uM)+.04*sin(z*2.1+.6)+.018*sin(z*5.3-1.)+onda*(1.+.6*sin(z*4.+uT*.2)); }`;
const VS = `#version 300 es
in vec2 a; out vec2 vUv; void main(){ vUv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;

// ---------------------------------------------------------------- chao: areia, agua, rede, pegadas, luz da porta
const FUNDO = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; ${RUIDO}${MUNDO}
uniform mat4 uIVP; uniform vec3 uSol; uniform vec4 uRastro[20]; uniform vec4 uBarco; uniform float uDia; uniform vec2 uDica; uniform vec4 uRede; uniform vec4 uTrilha; uniform vec4 uCasa; uniform vec2 uCasaE; uniform vec2 uLampXZ;
vec2 chao(vec2 uv){ vec2 n=uv*2.-1.; vec4 a=uIVP*vec4(n,-1.,1.), b=uIVP*vec4(n,1.,1.); vec3 p=a.xyz/a.w, q=b.xyz/b.w, d=q-p; return (p+d*(-p.y/min(d.y,-1e-4))).xz; }
vec3 raio(vec2 uv){ vec2 n=uv*2.-1.; vec4 a=uIVP*vec4(n,-1.,1.), b=uIVP*vec4(n,1.,1.); return normalize(b.xyz/b.w-a.xyz/a.w); }
/** o mar: quatro trens de onda vindos de fora, a crista empina e afina perto da beira. rk: 0 longe, 1 na arrebentacao */
float fase1(vec2 p){ return dot(p,vec2(-34.,3.4))-uT*1.15+.6*sin(p.y*4.+uT*.2); }
float hOnda(vec2 p,float rk){ float q=.3+1.6*rk; float w1=2.*pow(.5+.5*sin(fase1(p)),1.+q)-1.; float w2=2.*pow(.5+.5*sin(dot(p,vec2(-54.,-17.))-uT*1.5),1.+q*.5)-1.;
  return .0042*(1.+2.6*rk)*w1+.0018*w2+.0009*sin(dot(p,vec2(-86.,43.))-uT*1.95)+.0004*sin(dot(p,vec2(-160.,-8.))-uT*2.6+p.y*9.); }
void main(){
  vec2 P=chao(vUv); float px=length(fwidth(P)); float fino=smoothstep(.006,.0018,px); // longe, o grao some em vez de cintilar
  float c=costa(P.y); float d=P.x-c;                                                     // d>0 agua
  float dia=uDia; float claro=clamp(dia+.34*smoothstep(.05,.9,-d),0.,1.); float noite=1.-claro;
  // ---- areia
  float g=(vn(P*340.)*.5+vn(P*170.)*.3+vn(P*700.)*.2-.5)*fino+.5; float ma=fbm(P*5.+3.), ru=sin((P.x+fbm(P*4.)*.12)*150.+fbm(P*9.)*5.)*.5+.5;
  vec3 seca=mix(vec3(.15,.14,.135),vec3(.80,.745,.665),claro); vec3 areia=seca*(.80+.20*ma)*(.90+.14*(g-.5)*2.)*(1.-.05*ru*fino*smoothstep(.0,-.5,d));
  float lim=.085+.03*sin(P.y*6.+uT*.1)+.025*fbm(P*7.); float molhada=smoothstep(-lim,-.0,d); float pelicula=smoothstep(-.06,0.,d);
  vec3 ceu=mix(vec3(.02,.035,.06),vec3(.52,.56,.58),claro); areia=mix(areia,areia*.46,molhada*.9); areia=mix(areia,ceu,pelicula*.34*(.6+.4*ma));
  // a casa assenta: a areia escurece rente a parede
  { vec2 h=P-uCasa.xy; h=vec2(dot(h,uCasaE),dot(h,vec2(-uCasaE.y,uCasaE.x))); vec2 e=abs(h)-uCasa.zw; float sd=length(max(e,0.))+min(max(e.x,e.y),0.); areia*=1.-.42*exp(-max(sd,0.)*55.)*(.5+.5*claro); }
  // pegadas: o caminho de quem chega ate a porta
  { vec2 A=uTrilha.xy, B=uTrilha.zw, ab=B-A; float L=length(ab); vec2 dr=ab/L, nr=vec2(-dr.y,dr.x), r=P-A; float t=dot(r,dr); float s=dot(r,nr)-.022*sin(t*6.+1.)*smoothstep(L,L*.6,t); float pas=.03; float id=floor(t/pas); float ld=mod(id,2.)*2.-1.;
    vec2 q=vec2((fract(t/pas)-.5)*pas,s-ld*.011); float pe=smoothstep(1.,.55,length(q/vec2(.0082,.0046)))*step(0.,t)*step(t,L-.012)*smoothstep(0.,.25,t/L)*(.6+.4*h21(vec2(id,3.)));
    areia*=1.-.3*pe*smoothstep(-.06,-.12,d); }
  // a luz branca de dentro: cada fresta, a porta e as janelas deitam um raio na areia, em leque a partir do meio do rancho
  { vec2 h=P-uCasa.xy; h=vec2(dot(h,uCasaE),dot(h,vec2(-uCasaE.y,uCasaE.x))); float lu=0.;
    for(int w=0;w<4;w++){ float fw=float(w); bool fr=w<2; float sg=(w==0||w==2)?1.:-1.; float meia=fr?${CASA.D / 2}:${CASA.L / 2}; float ao=fr?${CASA.L / 2 - 0.007}:${CASA.D / 2 - 0.007};
      float fora=(fr?h.y:h.x)*sg-meia; if(fora<=0.||fora>.3) continue; float s=(fr?h.x:h.y)*meia/(meia+fora); float ab=fora/(meia+fora);
      float wd=.0009+fora*.045, k0=floor(s/${CASA.tabua}+.5), r=0.;
      for(int j=-1;j<=1;j++){ float k=k0+float(j), x=k*${CASA.tabua}; if(abs(x)>ao) continue; float g=fract(k*.618034+fw*.29+.13), S=.3+.7*smoothstep(.35,.95,g); float ds=s-x; r+=S*exp(-ds*ds/(wd*wd))*(.0009/wd); }
      // as aberturas sao frestas largas: a porta e a janela da frente, a janela da empena do mar
      if(w==0){ r+=1.5*smoothstep(.006,-.004,abs(s-(${CASA.porta.x}))-${CASA.porta.w / 2})+.8*smoothstep(.006,-.004,abs(s-(${CASA.janela.x}))-${CASA.janela.w / 2})*smoothstep(.0,.05,fora); }
      if(w==2){ r+=.8*smoothstep(.006,-.004,abs(s)-.022)*smoothstep(.0,.05,fora); }
      lu+=r*smoothstep(0.,.006,fora)*exp(-fora*8.)*(1.-.5*ab); }
    areia+=vec3(1.,.98,.95)*min(lu,1.6)*(.07+.6*noite)*(.8+.4*uDica.x)*(1.-.5*molhada); }
  // ---- agua: relevo das ondas, ceu refletido, sol e lamparina nas facetas, corpo turquesa no raso
  float rk=smoothstep(.5,.03,d); float h0=hOnda(P,rk), ee=.0025; vec2 gh=vec2(hOnda(P+vec2(ee,0.),rk)-h0,hOnda(P+vec2(0.,ee),rk)-h0)/ee;
  vec2 w=P*vec2(1.,.8); float n1=fbm(w*7.+vec2(uT*.09,uT*.05)), n2=fbm(w*16.-vec2(uT*.12,-uT*.07)+n1*1.5); gh+=(vec2(n1,n2)-.5)*.12*fino;
  vec3 N=normalize(vec3(-gh.x,1.,-gh.y)); vec3 Dr=raio(vUv), V=-Dr, R=reflect(Dr,N); float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);
  vec3 ceuR=mix(mix(vec3(.025,.04,.07),vec3(.5,.6,.66),claro),mix(vec3(.008,.018,.04),vec3(.22,.4,.6),claro),smoothstep(0.,.7,R.y));
  vec3 funda=mix(vec3(.004,.012,.022),vec3(.03,.12,.16),claro*.8), rasa=mix(vec3(.02,.07,.085),vec3(.2,.42,.42),claro); vec3 agua=mix(rasa,funda,smoothstep(.0,.34,d+(n1-.5)*.08));
  float crista=smoothstep(.0,.012,h0)*rk; agua+=mix(vec3(.01,.05,.05),vec3(.12,.32,.28),claro)*crista*.8; // a crista fina deixa passar luz
  agua=mix(agua,ceuR,clamp(fr*1.15,0.,1.));
  if(claro>.15){ float sr=max(dot(R,uSol),0.); float cint=smoothstep(.82,.97,fbm(P*vec2(230.,170.)+vec2(uT*1.3,-uT*.8)))*fino; agua+=vec3(1.,.9,.76)*(pow(sr,60.)*cint*1.6+pow(sr,8.)*.05)*smoothstep(.15,.6,claro); } // so de dia: a noite nao tem sol para cintilar
  { vec3 Lp=normalize(vec3(uLampXZ.x-P.x,.07,uLampXZ.y-P.y)); float dl=length(uLampXZ-P); agua+=vec3(1.,.6,.25)*pow(max(dot(R,Lp),0.),40.)*uBarco.z*noite*1.4*exp(-dl*3.); }
  float cau=pow(1.-abs(2.*fract(n1*2.2+n2*.8+uT*.03)-1.),9.); agua+=mix(vec3(.02,.12,.16),vec3(.28,.3,.25),claro)*cau*.22*smoothstep(.4,.02,d)*fino;
  // o espraiado: a agua sobe na areia depressa e volta devagar, deixando a renda de espuma
  float ph=fract(uT*.085+.07*sin(P.y*2.3)+.03*sin(P.y*7.)), sobe=smoothstep(0.,.16,ph)*(1.-smoothstep(.16,1.,ph)); float run=.05*sobe*(.7+.3*sin(P.y*5.+1.)); float dS=d+run;
  agua=mix(areia*vec3(.55,.75,.78)+ceuR*.25,agua,smoothstep(.0,.07,dS));
  // ---- ardentia: rastro do cursor
  float e=0.; for(int i=0;i<20;i++){ vec4 r=uRastro[i]; if(r.z<=0.) continue; vec2 q=P-r.xy; float rr=.018+(1.-r.z)*.05; e+=r.z*r.w*exp(-dot(q,q)/(rr*rr))*(.5+vn(P*60.+uT)); }
  // linhas de arrebentacao
  float esp=0.; if(d>-.12&&d<.5){ // espuma so na faixa da beira: no fundo ela vale zero e custa caro
  for(int k=0;k<4;k++){ float f=float(k); float fase=fract(uT*.045+f*.25); float on=mix(.42,.0,fase)+.02*sin(P.y*(5.+f)+f*3.+uT*.2)+.03*(fbm(vec2(P.y*4.+f*9.,uT*.06))-.5); float q=d-on; float cr=exp(-abs(q)*mix(70.,130.,fase))*smoothstep(0.,.25,fase); float rl=smoothstep(-.002,.06,q)*smoothstep(.11,.0,q)*smoothstep(.35,.72,vn(P*46.+vec2(uT*.2,f))*.6+vn(P*110.)*.4); esp+=(cr*(.45+.75*vn(P*80.+f))+rl*.5*fase)*smoothstep(0.,.5,fase)*smoothstep(1.,.93,fase); }
  float beira=smoothstep(.013,.0,abs(dS-.004+.01*(vn(P*38.+uT*.3)-.5)))*(.35+.65*vn(P*95.+uT*.2)); esp+=beira*.8;
  { float tx=smoothstep(.42,.78,fbm(P*vec2(48.,28.)+vec2(uT*.22,uT*.04))); float q1=.5+.5*sin(fase1(P)); float quebra=smoothstep(.72,.98,q1)*smoothstep(.3,.07,d)*smoothstep(-.005,.03,d);
    float resto=smoothstep(.5,.85,fbm(P*vec2(36.,22.)+vec2(uT*.12,uT*.05)))*smoothstep(.2,.02,d)*.55; float renda=smoothstep(.05,.0,abs(dS-.012-.02*sobe))*smoothstep(.45,.75,fbm(P*vec2(70.,46.)+uT*.3))*(.4+.6*(1.-sobe));
    esp+=quebra*(.35+.9*tx)+resto*tx+renda*.9; } }
  // ---- a rede da bateira: cortica em volta, malha por dentro
  vec2 rq=(P-uRede.xy)/uRede.zw; float rl=length(rq); float rd=(rl-1.)*min(uRede.z,uRede.w); float ang=atan(rq.y,rq.x);
  float nn=64.; float fa=abs(fract(ang/6.2832*nn)-.5)/nn*6.2832*mix(uRede.w,uRede.z,.5); float cort=smoothstep(.0058,.0034,length(vec2(fa,rd)))*step(0.,d);
  e+=exp(-abs(rd)*46.)*.45*(.5+.5*vn(P*30.+uT*.6))*step(0.,d); { vec2 mq=abs(fract(vec2(P.x+P.y,P.x-P.y)*70.)-.5); float malha=smoothstep(.44,.5,max(mq.x,mq.y))*smoothstep(1.,.85,rl)*fino; agua+=vec3(.12,.2,.2)*malha*.35*(.3+.7*claro); agua+=vec3(.0,.03,.05)*smoothstep(1.,.6,rl)*noite; }
  // ---- cena
  float ag=smoothstep(-.004,.006,dS); vec3 col=mix(areia,agua,ag); col=mix(col,col*.82,smoothstep(-.07,-.0,d)*(1.-ag)*.6); // a areia que o espraiado acabou de deixar
  vec3 ard=vec3(.004,.22,.5)*(1.-exp(-e*1.1))+vec3(.35,.9,1.)*pow(min(e,1.6)*.6,3.); float cin=smoothstep(.93,1.,vn(P*150.+uT*.4))*min(e,1.); ard+=vec3(.6,.95,1.)*cin*.8;
  col+=ard*ag*(.25+.75*noite); vec3 cesp=mix(vec3(.09,.42,.62),vec3(.93,.94,.92),smoothstep(.15,.55,claro)); col=mix(col,cesp,clamp(esp,0.,1.)*ag*mix(.62,.8,claro));
  col=mix(col,mix(vec3(.16,.09,.05)+vec3(.02,.2,.28)*noite,vec3(.62,.36,.2),claro),cort);
  // ---- a bateira acende a agua em volta
  { float db=length(P-uBarco.xy); col+=vec3(.01,.2,.4)*exp(-db*16.)*noite*.7*ag; float dl=length(P-uLampXZ); float lu=exp(-dl*13.)*.45+exp(-dl*60.)*.9; col+=vec3(1.,.6,.24)*lu*uBarco.z*(.3+.7*noite)*(.92+.08*sin(uT*11.))*mix(.5,1.,ag); }
  // sombras de nuvem: manchas largas que atravessam a praia devagar, so de dia (o sol vem de tras, da terra)
  { float nuv=smoothstep(.42,.78,fbm(P*1.3+vec2(uT*.016,uT*.009))+.25*fbm(P*3.1-vec2(uT*.02,0.))-.12); col*=1.-nuv*.26*smoothstep(.2,.7,claro); }
  // a escolha da vez esquenta o seu lado
  col+=uDica.x*vec3(.035,.03,.022)*(1.-ag)+uDica.y*vec3(.0,.014,.024)*ag;
  // ar: o que esta longe clareia um pouco (ou escurece, de noite)
  col=mix(col,mix(vec3(.05,.07,.09),vec3(.72,.72,.70),claro),smoothstep(.45,1.,vUv.y)*.16);
  float r2=dot(vUv-.5,vUv-.5); col*=1.-r2*.2;
  col+=(h21(gl_FragCoord.xy+fract(uT)*61.)-.5)*.02; o=vec4(pow(max(col,0.),vec3(.82)),1.); }`;

// ---------------------------------------------------------------- casa e canoas
const MALHA_V = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec2 aUv; layout(location=4) in vec2 aMK;
uniform mat4 uVP, uMod; out vec3 vW, vN, vC, vL; out vec2 vUv; flat out float vMat; flat out float vK;
void main(){ vec4 w=uMod*vec4(aP,1.); vW=w.xyz; vL=aP; vN=mat3(uMod)*aN; vC=aC; vUv=aUv; vMat=aMK.x; vK=aMK.y; gl_Position=uVP*w; }`;
const MALHA_F = `#version 300 es
precision highp float; in vec3 vW, vN, vC, vL; in vec2 vUv; flat in float vMat; flat in float vK; out vec4 o; ${RUIDO}
uniform vec3 uSol, uOlho; uniform float uDia, uT, uAcesa, uLamp, uFoco, uDentro; uniform sampler2D uAtlas; uniform vec4 uLuzes[4];
void main(){
  vec3 N=normalize(vN); vec3 V=normalize(uOlho-vW); float dia=uDia, noite=1.-dia; int m=int(vMat+.5);
  vec3 alb=vC; vec3 emi=vec3(0.); float brilho=0.;
  // o que fica dentro da casa: a face olha para o centro e o ponto esta dentro da planta
  bool dentro=uDentro>.5 && abs(vL.x)<${CASA.L / 2 - CASA.t * 0.5} && abs(vL.z)<${CASA.D / 2 - CASA.t * 0.5} && vL.y<${CASA.Hw + 0.002};
  if(m==1){ // parede caiada (sobrou para o que ainda for de cal)
    float k=fbm(vL.xy*vec2(60.,80.)+vL.z*40.); alb=dentro?vec3(.95,.945,.93):mix(vec3(.90,.87,.80),vec3(.97,.95,.90),k);
  } else if(m==9){ // tabua em pe, cinza de maresia; entre uma e outra a fresta, por onde escapa a luz branca de dentro
    vec3 nL=normalize(cross(dFdx(vL),dFdy(vL))); bool fr=abs(nL.z)>abs(nL.x); float s=fr?vL.x:vL.z; float w=fr?(vL.z>0.?0.:1.):(vL.x>0.?2.:3.);
    float id=floor(s/${CASA.tabua}), hp=fract(id*.618034+w*.29+.13);
    alb=mix(vec3(.36,.31,.26),vec3(.60,.57,.52),hp)*(.78+.3*vn(vec2(s*900.,vL.y*30.)+id*7.))*(.9+.1*vn(vL.xy*vec2(40.,200.)));
    alb*=1.-.3*smoothstep(.035,.0,vL.y); // o pe da tabua, molhado de maresia
    if(dentro) alb=vec3(.93,.925,.91)*(.96+.05*hp); // por dentro, caiada de branco
    else if(abs(nL.y)<.3 && (fr?nL.z*vL.z:nL.x*vL.x)>0. && abs(s)<(fr?${CASA.L / 2 - 0.007}:${CASA.D / 2 - 0.007}) && vL.y>.004){
      float k=floor(s/${CASA.tabua}+.5), e=abs(s-k*${CASA.tabua}), g=fract(k*.618034+w*.29+.13), S=.3+.7*smoothstep(.35,.95,g);
      float gw=(.0004+.0014*S)*smoothstep(.2,.55,vn(vec2(k*3.7+w*11.,vL.y*26.))); // a tabua empena: a fresta abre e fecha
      float pw=max(fwidth(s),1e-5), cob=max(0.,min(gw,e+.5*pw)-max(-gw,e-.5*pw))/pw;
      emi+=vec3(1.,.98,.95)*(cob*S*(1.1+2.4*noite)+exp(-e/.0022)*S*.12*(.2+noite))*(.85+.3*uAcesa);
      alb*=1.-.35*smoothstep(.003,.0,e); // a borda da tabua escurece junto da fresta
    }
  } else if(m==2){ // telha capa e canal: colunas pela agua da chuva, fiadas sobrepostas
    float cu=vUv.x/.019, cv=vUv.y/.031; vec2 id=floor(vec2(cu,cv)+vec2(0.,mod(floor(cu),2.)*.5)); float onda=sin(fract(cu)*3.1416); float fi=fract(cv+mod(floor(cu),2.)*.5);
    float hv=h21(id); alb=mix(vec3(.52,.26,.17),vec3(.68,.42,.29),hv); alb=mix(alb,vec3(.30,.30,.22),smoothstep(.8,1.,h21(id+7.))*.6); alb*=.62+.38*onda; alb*=1.-.35*smoothstep(.16,.0,fi);
    if(uDentro>.5 && vL.y>${CASA.Hw}) emi+=vec3(1.,.98,.95)*smoothstep(.06,.0,fi)*step(.78,h21(id+3.))*(.5+.5*h21(id+9.))*noite*.45*(.8+.4*uAcesa); // telha va: de noite a luz escapa pelas juntas
  } else if(m==3){ // madeira
    alb=vC*(.82+.3*vn(vL.xy*vec2(900.,40.)+vL.z*300.));
  } else if(m==4){ // obra pendurada no cubo branco
    alb=texture(uAtlas,vUv).rgb*1.05; emi=alb*(.18+.55*noite)*(1.+.8*step(abs(vK-uFoco),.1)); brilho=1.;
  } else if(m==5){ // lamparina
    emi=vec3(1.,.66,.3)*(1.2+2.*uLamp)*(.92+.08*sin(uT*11.)); alb=vec3(0.);
  } else if(m==7){ // piso de dentro: cimento queimado claro
    alb=vec3(.82,.81,.78)*(.94+.08*vn(vL.xz*90.));
  } else if(m==8){ // casco pintado: costado num tom, faixa na borda
    alb=vC*(.9+.12*vn(vL.xz*120.));
  }
  // luz do sol baixo, ceu, e o rebote da areia
  vec3 sol=mix(vec3(.0),vec3(1.,.82,.62)*1.15,smoothstep(.02,.6,dia)); float l=max(dot(N,uSol),0.);
  vec3 amb=mix(vec3(.10,.13,.18),vec3(.62,.64,.68),dia)*(.7+.3*N.y)+mix(vec3(.03,.03,.035),vec3(.36,.30,.22),dia)*max(-N.y,0.)*.8+mix(vec3(.02),vec3(.16,.13,.1),dia)*(1.-abs(N.y));
  float ao=.72+.28*smoothstep(.0,.035,vW.y); vec3 cor=alb*(amb*ao+sol*l*.95);
  if(dentro){ // o branco de dentro acende: luz de trilho sobre cada obra e uma luz branca que cresce de noite
    vec3 li=vec3(0.); for(int i=0;i<4;i++){ vec3 q=vW-uLuzes[i].xyz; li+=uLuzes[i].w*vec3(1.,.98,.95)*exp(-dot(q,q)/.0028); }
    float acesa=(.55+.45*noite)*(.8+.4*uAcesa); cor=alb*(vec3(.86,.87,.88)*(.45+.5*dia)+sol*l*.5+vec3(1.,.98,.95)*.55*acesa+li*acesa*1.2);
  }
  if(m==6){ cor=mix(vec3(.04,.05,.06),vec3(1.,.98,.95)*1.45,(.15+.85*noite)*(.7+.3*uAcesa)); }
  cor+=emi;
  // aro de luz no contorno contra o sol baixo
  cor+=vec3(1.,.7,.45)*pow(1.-max(dot(N,V),0.),4.)*max(dot(-V,uSol),0.)*.25*dia*(1.-brilho);
  o=vec4(pow(max(cor,0.),vec3(.82)),1.); }`;
/** sombra projetada no chao, na direcao do sol; mais fraca sobre a agua */
const SOMBRA_V = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; uniform mat4 uVP, uMod; uniform vec3 uSol; out vec2 vP;
void main(){ vec4 w=uMod*vec4(aP,1.); w.xz-=uSol.xz*(w.y/max(uSol.y,.08)); w.y=.0004; vP=w.xz; gl_Position=uVP*w; }`;
const SOMBRA_F = `#version 300 es
precision highp float; in vec2 vP; out vec4 o; ${MUNDO} uniform float uForca;
void main(){ float ag=smoothstep(-.01,.04,vP.x-costa(vP.y)); float k=1.-uForca*mix(1.,.35,ag); o=vec4(vec3(k),1.); }`;
/** o halo da lamparina, um ponto que cresce com a proximidade */
const BRILHO_V = `#version 300 es
precision highp float; uniform mat4 uVP; uniform vec3 uPos; uniform float uTam; void main(){ gl_Position=uVP*vec4(uPos,1.); gl_PointSize=min(uTam/gl_Position.w,512.); }`;
const BRILHO_F = `#version 300 es
precision highp float; out vec4 o; uniform vec3 uCor; uniform float uK; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d)*2.; float g=exp(-r*r*6.)*.55+exp(-r*r*60.)*.9; o=vec4(uCor*g*uK*smoothstep(1.,.8,r),0.); }`;

// ---------------------------------------------------------------- as obras na rede
const OBRA_V = `#version 300 es
precision highp float; layout(location=0) in vec2 a; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; out vec2 vQ; out vec4 vC; out vec4 vS; out vec2 vPp;
uniform mat4 uVP; uniform vec2 uEx, uEy; uniform vec4 uMed[16];
void main(){ int id=gl_InstanceID; vec4 m=uMed[id]; float gira=m.y, asp=m.z, some=m.w; vec2 h=vec2(i1.z*asp,i1.z)*(1.+.07*i1.w); vQ=a*1.9; vec2 q=a*1.9*h; float c=cos(gira),s=sin(gira); q=mat2(c,s,-s,c)*q; vec2 P=i1.xy+uEx*q.x+uEy*q.y; vPp=P; gl_Position=uVP*vec4(P.x,.004,P.y,1.); vC=i0; vS=vec4(1.,i1.w,some,asp); }`;
const OBRA_F = `#version 300 es
precision highp float; in vec2 vQ; in vec4 vC; in vec4 vS; in vec2 vPp; out vec4 o; uniform sampler2D uAtlas; uniform float uT,uDia; ${RUIDO}
void main(){ float foco=vS.y; vec2 q=vQ; vec2 on=vec2(sin(q.y*5.+uT*2.1+vC.x*40.),cos(q.x*4.+uT*1.7+vC.y*30.))*.045; q+=on*(1.-.6*foco);
  // dentro da agua o retangulo amolece e afina na cauda, como peixe
  float rab=.22*smoothstep(0.,1.,-q.y)*(1.-.7*foco); vec2 b=vec2(abs(q.x)/(1.-rab),abs(q.y)); float sd=max(b.x-1.,b.y-1.); float dentro=smoothstep(.012,-.012,sd+(1.-foco)*.04*(vn(q*9.+uT)-.5));
  vec2 u=clamp(vec2(q.x/(1.-rab),q.y)*.5+.5,0.,1.); vec3 c=texture(uAtlas,vC.xy+vec2(u.x,1.-u.y)*vC.zw).rgb;
  float claro=uDia; float cau=pow(1.-abs(2.*fract(vn(vPp*26.+uT*.2)*1.6+uT*.1)-1.),6.); vec3 k=mix(c*vec3(.5,.78,.9),c*1.12,.4+.6*foco)+vec3(.012,.03,.04)+vec3(.05,.35,.5)*cau*.28*(1.-claro*.6);
  float bor=smoothstep(.07,.0,abs(sd)); k+=vec3(.2,.75,1.)*bor*(.35+.65*foco)*(1.-claro*.7)*.7;
  vec2 qq=abs(vQ)-vec2(.98,.99); float dst=length(max(qq,0.)); float halo=exp(-dst*5.)*(1.-claro*.75)*(.22+.5*foco);
  float al=dentro*.9; vec3 fora=vec3(.01,.25,.5)*halo+vec3(.3,.85,1.)*pow(halo,3.);
  o=vec4(k*al+fora*(1.-al),al)*vS.z; }`;

const PEIXE_V = `#version 300 es
precision highp float; layout(location=0) in vec2 a; layout(location=1) in vec4 f; out vec2 vU; out float vA; ${RUIDO}${MUNDO} uniform mat4 uVP; uniform vec4 uRede; uniform vec2 uChama; uniform float uChamaF,uFuga;
vec2 cam(float t){ float an=t*(.22+f.z*.16)+f.x*6.283; float rx=uRede.z*(.18+.7*f.y), ry=uRede.w*(.2+.7*f.w); vec2 p=uRede.xy+vec2(cos(an)*rx,sin(an)*ry)+vec2(sin(t*.5+f.y*20.),cos(t*.43+f.w*20.))*.02; vec2 d=uChama-p; p+=d*uChamaF*smoothstep(.5,.05,length(d))*.55; vec2 e=p-uChama; p+=normalize(e+1e-4)*uFuga*smoothstep(.45,.0,length(e))*.3; return p; }
void main(){ vU=a*.5+.5; vec2 p=cam(uT),q=cam(uT-.12); vec2 d=normalize(p-q+1e-5),n=vec2(-d.y,d.x); float L2=.011+.012*f.z; float on=sin(uT*8.+f.x*40.+vU.x*4.)*.0022*(1.-vU.x); vec2 P=p+d*(vU.x-.5)*L2*2.+n*(a.y*.0021*(1.+f.z)+on); float dd=P.x-costa(P.y); vA=smoothstep(.015,.07,dd)*(.25+.75*pow(.5+.5*sin(uT*1.1+f.y*60.),2.)); gl_Position=uVP*vec4(P.x,.002,P.y,1.); }`;
const PEIXE_F = `#version 300 es
precision highp float; in vec2 vU; in float vA; out vec4 o; uniform float uDia; void main(){ float y=1.-abs(vU.y-.5)*2.; float noite=1.-uDia; vec3 c=mix(vec3(.10,.17,.19),mix(vec3(.02,.4,.8),vec3(.6,1.,1.),pow(vU.x,3.)),noite); float k=pow(vU.x,1.1)*smoothstep(0.,.15,1.-vU.x)*smoothstep(0.,.7,y)*vA; o=vec4(c*k*noite,k*(1.-noite)*.5); }`;

/** a tarrafa gigante: abre do ponto tocado, cobre a tela, e fecha. O que sobra e a cor do outro lado */
const REDE_F = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform vec2 uRes,uPonto; uniform float uK; uniform vec3 uCor,uFio; ${RUIDO}
void main(){ vec2 p=(vUv-uPonto)*uRes/min(uRes.x,uRes.y); float far=length(max(uPonto,1.-uPonto)*uRes/min(uRes.x,uRes.y)); float ab=smoothstep(0.,.48,uK); ab=1.-pow(1.-ab,2.2); float fe=smoothstep(.5,.97,uK); fe=fe*fe*(3.-2.*fe);
  float a=atan(p.y,p.x)+(1.-ab)*2.4-fe*.9; float R=max(.02,(far+.12)*ab)*(1.-fe); float lob=1.+.06*sin(a*3.+uK*8.)*(1.-ab)+.012*sin(a*11.+uK*20.); float r=length(p)/max(R*lob,1e-3); float dentro=step(r,1.);
  float at=a/6.28318; float n=58.; float m=log(max(r,.004))*n/6.28318; vec2 q=vec2(at*n+m,at*n-m); vec2 dq=abs(fract(q)-.5); float fpx=1./min(uRes.x,uRes.y)/max(R,1e-3); vec2 fw=vec2(min(.4,n/(6.28318*max(r,.02))*fpx*1.5)); vec2 li=smoothstep(.5-fw-.02,vec2(.5),dq); float fio=max(li.x,li.y)*smoothstep(.0,.16,r)*.95+.05,no=li.x*li.y*smoothstep(.04,.2,r);
  float ch=smoothstep(.3,.1,length(vec2(fract(at*72.)-.5,(r-1.)*R*34.)));
  float vis=smoothstep(0.,.06,uK)*(1.-smoothstep(.95,1.,uK)); vec3 clr=uFio; vec3 c=clr*(fio*.5+no*.6)*dentro; c+=clr*(ch*1.2+exp(-abs(r-1.)*R*40.)*.32);
  float al=(fio*.55+no*.4)*dentro+ch; float fora=(1.-dentro)*smoothstep(.48,.54,uK); vec3 f=mix(c*vis,uCor,fora); o=vec4(f*max(fora,vis),max(fora,clamp(al*vis,0.,1.)*.85)); if(uK>.97) o=vec4(uCor,1.); }`;

// ---------------------------------------------------------------- matematica pequena (matrizes em coluna, como o GL)
type V3 = [number, number, number];
type M4 = Float32Array;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const pto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function vezes(a: M4, b: M4): M4 { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
function olhar(e: V3, alvo: V3): M4 { const z = unit(sub(e, alvo)), x = unit(cruz([0, 1, 0], z)), y = cruz(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -pto(x, e), -pto(y, e), -pto(z, e), 1]); }
function perspectiva(fovy: number, asp: number, n: number, f: number): M4 { const t = 1 / Math.tan(fovy / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]); }
function inversa(m: M4): M4 {
  const [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12, b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  const d = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  return new Float32Array([(a11 * b11 - a12 * b10 + a13 * b09) * d, (a02 * b10 - a01 * b11 - a03 * b09) * d, (a31 * b05 - a32 * b04 + a33 * b03) * d, (a22 * b04 - a21 * b05 - a23 * b03) * d, (a12 * b08 - a10 * b11 - a13 * b07) * d, (a00 * b11 - a02 * b08 + a03 * b07) * d, (a32 * b02 - a30 * b05 - a33 * b01) * d, (a20 * b05 - a22 * b02 + a23 * b01) * d, (a10 * b10 - a11 * b08 + a13 * b06) * d, (a01 * b08 - a00 * b10 - a03 * b06) * d, (a30 * b04 - a31 * b02 + a33 * b00) * d, (a21 * b02 - a20 * b04 - a23 * b00) * d, (a11 * b07 - a10 * b09 - a12 * b06) * d, (a00 * b09 - a01 * b07 + a02 * b06) * d, (a31 * b01 - a30 * b03 - a32 * b00) * d, (a20 * b03 - a21 * b01 + a22 * b00) * d]);
}
/** modelo: posicao, giro em y, depois inclinacoes pequenas (balanço) em x e z */
function modelo(p: V3, gy: number, gx = 0, gz = 0): M4 {
  const cy = Math.cos(gy), sy = Math.sin(gy), cx = Math.cos(gx), sx = Math.sin(gx), cz = Math.cos(gz), sz = Math.sin(gz);
  const Ry = new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, p[0], p[1], p[2], 1]), Rx = new Float32Array([1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1]), Rz = new Float32Array([cz, sz, 0, 0, -sz, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  return vezes(vezes(Ry, Rx), Rz);
}
const aplicar = (m: M4, p: V3): [number, number, number, number] => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]];

export interface Peca { id: string; img: string; asp: number }
export interface Estado { mare: number; foco: number; rastro: Float32Array; dica: [number, number]; rede: number; ponto: [number, number]; cor: [number, number, number]; fio: [number, number, number]; chama: [number, number, number]; fuga: number }
/** onde cada coisa fica na tela (0..1, y para baixo). A cena e montada para que a casa caia sobre o nome Galeria e o barco sobre o nome Bateira */
export interface Alvos { casa: [number, number]; barco: [number, number]; rede: [number, number]; escala: number }
const NP = 150;
const STRIDE = 13;

interface Objeto { vao: WebGLVertexArrayObject; n: number; mod: M4; sombra: boolean; dentro: boolean }

export class Cena {
  gl: WebGL2RenderingContext; emPe = false;
  private p: Record<string, WebGLProgram> = {}; private u = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();
  private quad: WebGLVertexArrayObject; private vObra: WebGLVertexArrayObject; private vPeixe: WebGLVertexArrayObject; private vPonto: WebGLVertexArrayObject; private bObra: WebGLBuffer; private atlas: WebGLTexture;
  private cel: [number, number, number, number][] = [];
  /** as obras na rede: centro e meia medida, em P; para o toque */
  lugares: { x: number; y: number; h: number; asp: number; agua: number; gira: number }[] = []; private dados: Float32Array; private med = new Float32Array(64); private surge = 0; private pronta: number[];
  /** quantas pecas vao para a casa; o resto vai para a rede */
  readonly nCasa: number; private nRede: number;
  // camera e composicao
  private vp: M4 = new Float32Array(16); private ivp: M4 = new Float32Array(16); private olho: V3 = [0, 1, 1]; private ex: [number, number] = [1, 0]; private ey: [number, number] = [0, -1];
  private C: [number, number] = [0.5, 0.2]; private redeC: [number, number] = [0.6, 0]; private redeR: [number, number] = [0.16, 0.2];
  private casaP: V3 = [0, 0, 0]; private casaA = 0; private casaM: M4 = new Float32Array(16); private canoaM: M4 = new Float32Array(16); private barcoP: V3 = [0.8, 0, 0]; private barcoA = 0; private rumo = 0;
  private obj: { casa: Objeto; canoa: Objeto; bateira: Objeto } | null = null; private sol: V3 = [-0.6, 0.45, -0.3]; private lampW: V3 = [0, 0, 0];
  private trilha = [0, 0, 0, 0]; private luzes = new Float32Array(16);
  private malhaCanoa: Malha; private malhaCasa: Malha; private malhaBateira: Malha; private filme: Filme;

  constructor(private tela: HTMLCanvasElement, private pecas: Peca[], private calmo: boolean, nCasa = 4) {
    const gl = tela.getContext('webgl2', { antialias: false, alpha: false, stencil: true, depth: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem webgl2'); this.gl = gl;
    this.nCasa = Math.min(nCasa, pecas.length); this.nRede = pecas.length - this.nCasa;
    this.p = { fundo: this.prog(VS, FUNDO), obra: this.prog(OBRA_V, OBRA_F), peixe: this.prog(PEIXE_V, PEIXE_F), rede: this.prog(VS, REDE_F), malha: this.prog(MALHA_V, MALHA_F), sombra: this.prog(SOMBRA_V, SOMBRA_F), brilho: this.prog(BRILHO_V, BRILHO_F) };
    const q = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const vao = (f?: () => void) => { const v = gl.createVertexArray()!; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); f?.(); return v; };
    this.quad = vao(); this.bObra = gl.createBuffer()!; this.dados = new Float32Array(Math.max(1, this.nRede) * 8); this.pronta = pecas.map(() => 0);
    this.vObra = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, this.bObra); gl.bufferData(gl.ARRAY_BUFFER, this.dados.byteLength, gl.DYNAMIC_DRAW); for (const [l, o] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); } });
    this.vPeixe = vao(() => { const f = new Float32Array(NP * 4); let s = 7; for (let i = 0; i < f.length; i++) { s = (s * 16807) % 2147483647; f[i] = s / 2147483647; } gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1); });
    this.vPonto = gl.createVertexArray()!; this.filme = new Filme(gl, this.quad);
    this.atlas = gl.createTexture()!; this.montarAtlas();
    this.malhaCasa = montarCasa(this.pecas.slice(0, this.nCasa).map((p, i) => ({ asp: p.asp, cel: this.cel[i] })));
    this.malhaCanoa = montarCanoa(); this.malhaBateira = montarCanoa(true);
  }
  private prog(v: string, f: string) {
    const gl = this.gl, pr = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader'); gl.attachShader(pr, sh); }
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link'); this.u.set(pr, new Map()); return pr;
  }
  private loc(p: WebGLProgram, n: string) { const m = this.u.get(p)!; if (!m.has(n)) m.set(n, this.gl.getUniformLocation(p, n)); return m.get(n)!; }
  private subir(m: Malha): { vao: WebGLVertexArrayObject; n: number } {
    const gl = this.gl, v = gl.createVertexArray()!, b = gl.createBuffer()!, d = new Float32Array(m.d); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    for (const [l, n, o] of [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 2, 9], [4, 2, 11]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, STRIDE * 4, o * 4); }
    gl.bindVertexArray(null); return { vao: v, n: d.length / STRIDE };
  }
  /** atlas 4x: cada obra entra inteira na sua celula quando chega. Falhou, a celula fica em agua escura e o resto segue */
  private montarAtlas() {
    const gl = this.gl, W = 1024, H = 1024, col = 4, lin = Math.ceil(Math.max(1, this.pecas.length) / col), cw = W / col, ch = H / lin, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!; x.fillStyle = '#12222b'; x.fillRect(0, 0, W, H);
    gl.bindTexture(gl.TEXTURE_2D, this.atlas); const sobe = () => { gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }; sobe();
    this.pecas.forEach((p, i) => {
      const cx = (i % col) * cw, cy = Math.floor(i / col) * ch; this.cel[i] = [(cx + 1) / W, (cy + 1) / H, (cw - 2) / W, (ch - 2) / H];
      if (i >= this.nCasa) this.dados.set(this.cel[i], (i - this.nCasa) * 8);
      const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; im.onload = () => { x.drawImage(im, cx, cy, cw, ch); sobe(); this.pronta[i] = performance.now(); }; im.src = p.img;
    });
  }

  // ---------------------------------------------------------------- camera e composicao
  /** tela (0..1, y para baixo) para o ponto no chao */
  praP(x: number, y: number): [number, number] {
    const n: V3 = [x * 2 - 1, 1 - y * 2, 0], a = aplicar(this.ivp, [n[0], n[1], -1]), b = aplicar(this.ivp, [n[0], n[1], 1]);
    const p: V3 = [a[0] / a[3], a[1] / a[3], a[2] / a[3]], q: V3 = [b[0] / b[3], b[1] / b[3], b[2] / b[3]], d = sub(q, p), t = -p[1] / Math.min(d[1], -1e-4);
    return [p[0] + d[0] * t, p[2] + d[2] * t];
  }
  /** mundo para tela (0..1, y para baixo) */
  tela2(p: V3): [number, number] { const c = aplicar(this.vp, p); return [(c[0] / c[3]) * 0.5 + 0.5, 0.5 - (c[1] / c[3]) * 0.5]; }
  private alvos: Alvos | null = null; private w = 1; private h = 1;
  tamanho(w: number, h: number, dpr: number, alvos?: Alvos) {
    this.tela.width = Math.max(2, Math.round(w * dpr)); this.tela.height = Math.max(2, Math.round(h * dpr)); this.filme.medir(this.tela.width, this.tela.height); this.w = w; this.h = h; this.emPe = h > w; if (alvos) this.alvos = alvos;
    const asp = w / h, em = this.emPe, A = this.alvos || (em ? { casa: [0.5, 0.66], barco: [0.7, 0.24], rede: [0.4, 0.37], escala: 1 } : { casa: [0.25, 0.44], barco: [0.8, 0.33], rede: [0.6, 0.47], escala: 1 }) as Alvos;
    // camera: obliqua, ~52 graus abaixo do horizonte; olha ao longo da praia (paisagem) ou da terra para o mar (retrato)
    const yaw = em ? (Math.PI / 2) * 0.86 : 0.1, pit = em ? 0.98 : 0.92, fov = em ? 0.72 : 0.6, alto = Math.max(em ? 1.25 : 1.2, (em ? 1.25 : 1.06) / asp) * (A.escala || 1), dist = alto / 2 / Math.tan(fov / 2);
    this.camB = { yaw, pit, fov, asp, dist }; this.mirar(0, 0);
    this.ex = [Math.cos(yaw), Math.sin(yaw)]; this.ey = [Math.sin(yaw), -Math.cos(yaw)];
    // a casa: de frente para quem olha, um pouco de tres quartos para mostrar a empena do lado do mar
    let [cx, cz] = this.praP(A.casa[0], A.casa[1]);
    // se o contorno da casa passa da borda esquerda (ou de cima), puxa para dentro
    { const ang = -yaw + (em ? -0.32 : -0.42), m0 = modelo([cx, 0, cz], ang); let x0 = 1, y0 = 1; for (const v of [[-CASA.L / 2 - CASA.o, 0, -CASA.D / 2 - CASA.o], [CASA.L / 2 + CASA.o, 0, -CASA.D / 2 - CASA.o], [-CASA.L / 2 - CASA.o, 0, CASA.D / 2 + 0.09], [-CASA.L / 2 - CASA.o, CASA.Hw + CASA.Hr, 0], [CASA.L / 2 + CASA.o, CASA.Hw + CASA.Hr, 0]] as V3[]) { const w = aplicar(m0, v), [sx, sy] = this.tela2([w[0], w[1], w[2]]); x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); }
      const dx = Math.max(0, 0.035 - x0); if (dx > 0) [cx, cz] = this.praP(A.casa[0] + dx, A.casa[1]); }
    this.casaA = -yaw + (em ? -0.32 : -0.42); this.casaP = [cx, 0, cz]; this.casaM = modelo(this.casaP, this.casaA);
    const lx: [number, number] = [Math.cos(this.casaA), -Math.sin(this.casaA)], lz: [number, number] = [Math.sin(this.casaA), Math.cos(this.casaA)];
    const noMundo = (x: number, z: number): [number, number] => [cx + lx[0] * x + lz[0] * z, cz + lx[1] * x + lz[1] * z];
    // a canoa descansa ao lado da casa, de bico para o mar, sobre dois rolos
    const [kx, kz] = noMundo(CASA.L / 2 + 0.1, CASA.D / 2 + 0.06); this.canoaM = modelo([kx, 0.022, kz], this.casaA + (em ? 0.25 : -0.35), 0, 0.035);
    // a bateira e a rede
    const [bx, bz] = this.praP(A.barco[0], A.barco[1]); this.barcoP = [bx, 0, bz]; this.barcoA = (em ? -0.2 : 0.55) - yaw;
    const [rx, rz] = this.praP(A.rede[0], A.rede[1]); this.redeC = [rx, rz]; const rr = em ? 0.15 : 0.15; this.redeR = [rr * 1.15, rr * (em ? 1.5 : 1.25)];
    // mare: na cheia a agua para antes da canoa da casa; na baixa, antes da rede
    let maxCasa = -1e9; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) maxCasa = Math.max(maxCasa, noMundo((a * CASA.L) / 2, (b * CASA.D) / 2)[0]);
    const c1 = Math.max(maxCasa + 0.07, kx - 0.02), c0 = Math.max(c1 + 0.12, Math.min(rx - this.redeR[0] - 0.06, bx - 0.2)); this.C = [c0, c1];
    // o caminho das pegadas: da borda de baixo ate a porta
    const [px, pz] = noMundo(CASA.porta.x, CASA.D / 2 + 0.03), [ax, az] = this.praP(em ? 0.18 : 0.06, 1.02); this.trilha = [ax, az, px, pz];
    this.luzes.fill(0); CASA.obras.slice(0, this.nCasa).forEach((o, i) => { const [x, z] = noMundo(o.x, o.z + 0.004); this.luzes.set([x, o.y + 0.02, z, 0.9], i * 4); });
    if (!this.obj) { const casa = this.subir(this.malhaCasa), canoa = this.subir(this.malhaCanoa), bat = this.subir(this.malhaBateira); this.obj = { casa: { ...casa, mod: this.casaM, sombra: true, dentro: true }, canoa: { ...canoa, mod: this.canoaM, sombra: true, dentro: false }, bateira: { ...bat, mod: this.canoaM, sombra: true, dentro: false } }; }
    this.obj.casa.mod = this.casaM; this.obj.canoa.mod = this.canoaM;
  }
  private camB = { yaw: 0, pit: 0.9, fov: 0.6, asp: 1, dist: 2 };
  /** a camera gira um pouco em volta do centro (paralaxe de maquete). dx, dy em -1..1 */
  mirar(dx: number, dy: number, t = 0) {
    // alem do cursor, a camera respira sozinha: um giro lento, um pouco mais perto e mais longe, como quem esta num barco parado
    const { yaw: y0, pit: p0, fov, asp, dist: d0 } = this.camB, yaw = y0 + dx * 0.17 + 0.024 * Math.sin(t * 0.11) + 0.009 * Math.sin(t * 0.27 + 1), pit = p0 + dy * 0.075 + 0.012 * Math.sin(t * 0.09 + 2), dist = d0 * (1 + 0.018 * Math.sin(t * 0.07 + 0.5) - 0.045 * Math.hypot(dx, dy));
    const f: V3 = [Math.sin(yaw) * Math.cos(pit), -Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)]; this.olho = [-f[0] * dist, -f[1] * dist, -f[2] * dist];
    this.vp = vezes(perspectiva(fov, asp, 0.05, 20), olhar(this.olho, [0, 0, 0])); this.ivp = inversa(this.vp);
  }
  costa(z: number, t: number, m: number) { const o = 0.018 * Math.sin(t * 0.55) + 0.012 * Math.sin(t * 0.37 + z * 3); return this.C[0] + (this.C[1] - this.C[0]) * m + 0.04 * Math.sin(z * 2.1 + 0.6) + 0.018 * Math.sin(z * 5.3 - 1) + o * (1 + 0.6 * Math.sin(z * 4 + t * 0.2)); }
  /** a casa ou o barco sob o ponto da tela (0..1) */
  objeto(x: number, y: number): 'casa' | 'barco' | '' {
    const dentro = (pts: V3[], m: M4, folga: number) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of pts) { const w = aplicar(m, p), [sx, sy] = this.tela2([w[0], w[1], w[2]]); a = Math.min(a, sx); b = Math.max(b, sx); c = Math.min(c, sy); d = Math.max(d, sy); } return x > a - folga && x < b + folga && y > c - folga && y < d + folga; };
    const L = CASA.L / 2 + 0.03, D = CASA.D / 2 + 0.03, H = CASA.Hw + CASA.Hr; if (dentro([[-L, 0, -D], [L, 0, -D], [L, 0, D], [-L, 0, D], [-L, H, 0], [L, H, 0], [-L, CASA.Hw, D], [L, CASA.Hw, D]], this.casaM, 0)) return 'casa';
    const bm = this.obj?.bateira.mod; if (bm && dentro([[-0.2, 0, -0.05], [0.2, 0, 0.05], [-0.2, 0.12, 0], [0.2, 0, -0.05]], bm, 0.015)) return 'barco';
    return '';
  }

  /** As obras na rede: em tijolo, soltas, nadando devagar */
  private arrumar(t: number, e: Estado) {
    const n = this.nRede, em = this.emPe, col = em ? 3 : 3, lin = Math.ceil(n / col), h = em ? 0.05 : 0.046;
    for (let j = 0; j < n; j++) {
      const i = j + this.nCasa, p = this.pecas[i], c = j % col, l = Math.floor(j / col), a2 = Math.abs((Math.sin(i * 78.233) * 12543.123) % 1), an = t * (0.35 + a2 * 0.25) + i * 2.4;
      const u = (c - (col - 1) / 2) * this.redeR[0] * 0.62 + (l % 2 ? this.redeR[0] * 0.18 : 0), v = ((lin - 1) / 2 - l) * this.redeR[1] * 0.62;
      const x = this.redeC[0] + this.ex[0] * u + this.ey[0] * v + Math.sin(an) * 0.012, y = this.redeC[1] + this.ex[1] * u + this.ey[1] * v + Math.cos(an * 0.8) * 0.012;
      const foco = e.foco === i ? 1 : 0, asp = p.asp, base = asp > 0.75 ? (h * 0.66) / asp : h, o = (this.lugares[j] ||= { x, y, h: base, asp, agua: 1, gira: 0 });
      o.x = x; o.y = y; o.h = base; o.asp = asp; const alvo = (1 - foco) * (Math.sin(i * 1.9) * 0.3 + Math.sin(an) * 0.1); o.gira += (alvo - o.gira) * 0.06;
      const k = j * 8; this.dados[k + 4] = x; this.dados[k + 5] = y; this.dados[k + 6] = base; this.dados[k + 7] += (foco - this.dados[k + 7]) * 0.14; const z = this.pronta[i] ? Math.min(1, (performance.now() - this.pronta[i]) / 900) : 0; this.med.set([1, o.gira, asp, z * this.surge], j * 4);
    }
  }
  /** a hora do dia pela mare: claro do lado da casa, noite do lado do barco */
  static dia(m: number) { const k = Math.min(1, Math.max(0, (m - 0.15) / 0.85)); return 0.75 * (1 - k * k * (3 - 2 * k)); }

  desenhar(t: number, e: Estado) {
    const gl = this.gl, W = this.tela.width, H = this.tela.height; if (gl.isContextLost() || !this.obj) return; this.surge = Math.min(1, this.surge + 0.02); this.arrumar(t, e);
    const dia = Cena.dia(e.mare), noite = 1 - dia;
    // sol baixo vindo da terra, um pouco de tras: sombras compridas para o mar
    const el = 0.4 + 0.3 * dia, hx = -this.ex[0] * 0.6 - this.ey[0] * 0.8, hz = -this.ex[1] * 0.6 - this.ey[1] * 0.8; this.sol = unit([hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)]);
    // a bateira balança
    const bal = this.calmo ? 0 : 1, by = (Math.sin(t * 1.15 - this.barcoP[0] * 34) * 0.006 + Math.sin(t * 1.6) * 0.002) * bal; this.rumo = this.barcoA + Math.sin(t * 0.21) * 0.06 * bal;
    const bm = modelo([this.barcoP[0], 0.012 + by, this.barcoP[2]], this.rumo, Math.sin(t * 0.9) * 0.05 * bal, Math.sin(t * 1.1 + 1) * 0.035 * bal); this.obj.bateira.mod = bm;
    const lw = aplicar(bm, [-0.13, 0.073, 0]); this.lampW = [lw[0], lw[1], lw[2]]; const lamp = 0.45 + 0.55 * e.mare + 0.5 * e.dica[1];
    this.filme.comecar(); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clearStencil(0); gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    const mundo = (p: WebGLProgram) => { gl.useProgram(p); gl.uniform1f(this.loc(p, 'uT'), t); gl.uniform1f(this.loc(p, 'uM'), e.mare); gl.uniform2f(this.loc(p, 'uC'), this.C[0], this.C[1]); gl.uniformMatrix4fv(this.loc(p, 'uVP'), false, this.vp); gl.uniform1f(this.loc(p, 'uDia'), dia); gl.uniform4f(this.loc(p, 'uRede'), this.redeC[0], this.redeC[1], this.redeR[0], this.redeR[1]); };
    // chao
    const f = this.p.fundo; mundo(f); gl.uniformMatrix4fv(this.loc(f, 'uIVP'), false, this.ivp); gl.uniform4fv(this.loc(f, 'uRastro'), e.rastro);
    gl.uniform4f(this.loc(f, 'uBarco'), this.barcoP[0], this.barcoP[2], lamp, 0); gl.uniform2f(this.loc(f, 'uLampXZ'), this.lampW[0], this.lampW[2]); gl.uniform2f(this.loc(f, 'uDica'), e.dica[0], e.dica[1]);
    gl.uniform3f(this.loc(f, 'uSol'), ...this.sol); gl.uniform4fv(this.loc(f, 'uTrilha'), this.trilha); gl.uniform4f(this.loc(f, 'uCasa'), this.casaP[0], this.casaP[2], CASA.L / 2, CASA.D / 2); gl.uniform2f(this.loc(f, 'uCasaE'), Math.cos(this.casaA), -Math.sin(this.casaA));
    gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // sombras: cada pixel escurece uma vez so (estencil)
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO);
    const s = this.p.sombra; mundo(s); gl.uniform3f(this.loc(s, 'uSol'), ...this.sol); gl.uniform1f(this.loc(s, 'uForca'), 0.1 + 0.42 * dia);
    for (const o of [this.obj.casa, this.obj.canoa, this.obj.bateira]) { gl.uniformMatrix4fv(this.loc(s, 'uMod'), false, o.mod); gl.bindVertexArray(o.vao); gl.drawArrays(gl.TRIANGLES, 0, o.n); }
    gl.disable(gl.STENCIL_TEST);
    // peixes e obras na rede
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const px = this.p.peixe; mundo(px); gl.uniform2f(this.loc(px, 'uChama'), e.chama[0], e.chama[1]); gl.uniform1f(this.loc(px, 'uChamaF'), e.chama[2]); gl.uniform1f(this.loc(px, 'uFuga'), e.fuga); gl.bindVertexArray(this.vPeixe); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NP);
    if (this.nRede) { const o = this.p.obra; mundo(o); gl.uniform2f(this.loc(o, 'uEx'), this.ex[0], this.ex[1]); gl.uniform2f(this.loc(o, 'uEy'), this.ey[0], this.ey[1]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.uniform1i(this.loc(o, 'uAtlas'), 0); gl.uniform4fv(this.loc(o, 'uMed'), this.med); gl.bindVertexArray(this.vObra); gl.bindBuffer(gl.ARRAY_BUFFER, this.bObra); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.dados); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.nRede); }
    // casa e canoas
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    const m = this.p.malha; mundo(m); gl.uniform3f(this.loc(m, 'uSol'), ...this.sol); gl.uniform3f(this.loc(m, 'uOlho'), ...this.olho); gl.uniform1f(this.loc(m, 'uAcesa'), e.dica[0]); gl.uniform1f(this.loc(m, 'uLamp'), lamp); gl.uniform1f(this.loc(m, 'uFoco'), e.foco >= 0 && e.foco < this.nCasa ? e.foco : -9);
    gl.uniform4fv(this.loc(m, 'uLuzes'), this.luzes); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.uniform1i(this.loc(m, 'uAtlas'), 0);
    for (const o of [this.obj.casa, this.obj.canoa, this.obj.bateira]) { gl.uniformMatrix4fv(this.loc(m, 'uMod'), false, o.mod); gl.uniform1f(this.loc(m, 'uDentro'), o.dentro ? 1 : 0); gl.bindVertexArray(o.vao); gl.drawArrays(gl.TRIANGLES, 0, o.n); }
    gl.disable(gl.DEPTH_TEST);
    // halo da lamparina
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const b = this.p.brilho; gl.useProgram(b); gl.uniformMatrix4fv(this.loc(b, 'uVP'), false, this.vp); gl.uniform3f(this.loc(b, 'uPos'), ...this.lampW); gl.uniform1f(this.loc(b, 'uTam'), H * 0.22); gl.uniform3f(this.loc(b, 'uCor'), 1, 0.62, 0.28); gl.uniform1f(this.loc(b, 'uK'), lamp * (0.35 + 0.65 * noite) * (0.94 + 0.06 * Math.sin(t * 11)));
    gl.bindVertexArray(this.vPonto); gl.drawArrays(gl.POINTS, 0, 1);
    // e o rancho: um bafo de luz branca sobre o telhado aberto, que cresce com a noite e com a escolha
    { const c = aplicar(this.casaM, [-0.05, CASA.Hw * 0.9, 0.02]); gl.uniform3f(this.loc(b, 'uPos'), c[0], c[1], c[2]); gl.uniform1f(this.loc(b, 'uTam'), H * 0.9); gl.uniform3f(this.loc(b, 'uCor'), 1, 0.98, 0.95); gl.uniform1f(this.loc(b, 'uK'), (0.05 + 0.32 * noite) * (0.8 + 0.5 * e.dica[0])); gl.drawArrays(gl.POINTS, 0, 1); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (e.rede > 0) { const r = this.p.rede; gl.useProgram(r); gl.uniform2f(this.loc(r, 'uRes'), W, H); gl.uniform2f(this.loc(r, 'uPonto'), e.ponto[0], e.ponto[1]); gl.uniform1f(this.loc(r, 'uK'), e.rede); gl.uniform3f(this.loc(r, 'uCor'), ...e.cor); gl.uniform3f(this.loc(r, 'uFio'), ...e.fio); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    // a luz de cinema: raios do rancho (mais de noite, mais com a escolha) e da lamparina
    const cc = aplicar(this.casaM, [-0.05, CASA.Hw * 0.95, 0.02]), [x0, y0] = this.tela2([cc[0], cc[1], cc[2]]), [x1, y1] = this.tela2(this.lampW);
    this.filme.terminar(t, noite, dia, [x0, 1 - y0, (0.12 + 0.55 * noite) * (0.75 + 0.5 * e.dica[0])], [x1, 1 - y1, lamp * noite * 0.7], this.calmo);
  }
  /** qual obra esta sob o ponto da tela (0..1): na rede pelo chao, na casa pela parede. Devolve o indice da peca, ou -1 */
  sob(x: number, y: number) {
    // na casa: o retangulo da obra projetado na tela
    for (let i = 0; i < this.nCasa; i++) {
      if (!this.pronta[i]) continue; const o = CASA.obras[i], [w2, h2] = medidaObra(this.pecas[i].asp), hh = h2 / 2 + 0.004, ww = w2 / 2 + 0.004, z = o.z + 0.001;
      const q = ([[o.x - ww, o.y - hh, z], [o.x + ww, o.y - hh, z], [o.x + ww, o.y + hh, z], [o.x - ww, o.y + hh, z]] as V3[]).map((v) => { const w = aplicar(this.casaM, v); return this.tela2([w[0], w[1], w[2]]); });
      let pos = 0, neg = 0; for (let k = 0; k < 4; k++) { const [ax, ay] = q[k], [bx, by] = q[(k + 1) % 4], c = (bx - ax) * (y - ay) - (by - ay) * (x - ax); if (c > 0) pos++; else if (c < 0) neg++; }
      if (!pos || !neg) return i;
    }
    const [a, b] = this.praP(x, y); let m = -1, md = 1e9;
    this.lugares.forEach((l, j) => { if (!this.pronta[j + this.nCasa]) return; const dx = a - l.x, dy = b - l.y, u = dx * this.ex[0] + dy * this.ex[1], v = dx * this.ey[0] + dy * this.ey[1], w = l.h * l.asp; if (Math.abs(u) < w * 1.15 && Math.abs(v) < l.h * 1.1) { const d = u * u + v * v; if (d < md) { md = d; m = j + this.nCasa; } } });
    return m;
  }
}
