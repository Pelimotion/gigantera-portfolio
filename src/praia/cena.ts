/**
 * A PRAIA VISTA DE CIMA. WebGL2 puro: a porta de entrada tem que abrir na hora.
 * Um eixo so: areia de um lado, mar do outro. A mare (0 areia, 1 mar) move a linha da agua,
 * e as mesmas obras ficam em pe na areia ou nadando, conforme a agua passa por elas.
 */
const RUIDO = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return s; }`;
/** tudo o que a cena sabe do mundo. P.x cresce da areia para o mar, P.y corre ao longo da praia */
const MUNDO = `
uniform vec2 uRes; uniform float uT,uM,uL,uEmPe,uCy; uniform vec4 uRede;
float costa(float y){ float onda=.018*sin(uT*.55)+.012*sin(uT*.37+y*3.); return uL*mix(.76,.25,uM)+.045*sin(y*2.1+.6)+.02*sin(y*5.3-1.)+onda*(1.+.6*sin(y*4.+uT*.2)); }
vec2 paraP(vec2 uv){ return uEmPe>.5?vec2((uv.y)*uL,uv.x):vec2(uv.x*uL,uv.y); }
vec2 paraTela(vec2 P){ return uEmPe>.5?vec2(P.y,P.x/uL):vec2(P.x/uL,P.y); }`;
const VS = `#version 300 es
in vec2 a; out vec2 vUv; void main(){ vUv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;

const FUNDO = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; ${RUIDO}${MUNDO}
uniform vec4 uRastro[20]; uniform vec3 uBarco; uniform float uLanterna,uPx; uniform vec2 uDica;
float casco(vec2 q){ float u=clamp(q.x/.062*.5+.5,0.,1.); float w=.0165*(u>.5?pow(max(0.,sin(3.1416*u)),.6):1.-.22*pow((.5-u)*2.,2.)); return max(abs(q.y)-w,abs(q.x)-.062); }
void main(){
  vec2 P=paraP(vUv); float c=costa(P.y); float d=P.x-c;                       // d>0 agua
  float dia=mix(.75,.0,smoothstep(.15,1.,uM)); float claro=clamp(dia+.28*smoothstep(uL*.75,0.,P.x),0.,1.);
  // ---- areia
  float g=vn(P*340.)*.5+vn(P*170.)*.3+vn(P*700.)*.2; float ma=fbm(P*5.+3.), ru=sin((P.x+fbm(P*4.)*.12)*150.+fbm(P*9.)*5.)*.5+.5;
  vec3 seca=mix(vec3(.165,.145,.128),vec3(.80,.745,.665),claro); vec3 areia=seca*(.80+.20*ma)*(.90+.14*(g-.5)*2.)*(1.-.05*ru*smoothstep(.0,-.5,d));
  float lim=.085+.03*sin(P.y*6.+uT*.1)+.025*fbm(P*7.); float molhada=smoothstep(-lim,-.0,d); float pelicula=smoothstep(-.06,0.,d);
  vec3 ceu=mix(vec3(.02,.035,.06),vec3(.52,.56,.58),claro); areia=mix(areia,areia*.46,molhada*.9); areia=mix(areia,ceu,pelicula*.34*(.6+.4*ma));
  // pegadas: duas trilhas de quem veio puxar a rede
  for(int k=0;k<2;k++){ float yy=uCy+(k==0?-1.:1.)*uRede.w+sin(P.x*3.+float(k)*2.)*.02+.035; float px=P.x*26.; float id=floor(px); vec2 q=vec2((fract(px)-.5)/26.,P.y-yy-(mod(id,2.)-.5)*.018); float f=smoothstep(.011,.004,length(q*vec2(1.,1.9))); areia*=1.-.2*f*smoothstep(-.1,-.2,d); }
  // ---- agua
  vec2 w=P*vec2(1.,.8); float n1=fbm(w*7.+vec2(uT*.09,uT*.05)), n2=fbm(w*16.-vec2(uT*.12,-uT*.07)+n1*1.5); float pr=smoothstep(0.,.5,d);
  vec3 funda=mix(vec3(.004,.012,.022),vec3(.06,.17,.2),claro*.8), rasa=mix(vec3(.02,.07,.085),vec3(.33,.48,.46),claro); vec3 agua=mix(rasa,funda,smoothstep(.0,.34,d+(n1-.5)*.08));
  agua+=mix(vec3(.02,.05,.07),vec3(.2,.22,.2),claro)*pow(n2,3.)*.9; float cau=pow(1.-abs(2.*fract(n1*2.2+n2*.8+uT*.03)-1.),9.); agua+=mix(vec3(.02,.12,.16),vec3(.28,.3,.25),claro)*cau*.28*smoothstep(.4,.02,d);
  agua=mix(areia*vec3(.55,.75,.78),agua,smoothstep(.0,.07,d));
  // ---- ardentia: rastro do cursor, ondas, rede
  float e=0.; for(int i=0;i<20;i++){ vec4 r=uRastro[i]; if(r.z<=0.) continue; vec2 q=P-r.xy; float rr=.018+(1.-r.z)*.05; e+=r.z*r.w*exp(-dot(q,q)/(rr*rr))*(.5+vn(P*60.+uT)); }
  // linhas de arrebentacao, uma atras da outra
  float esp=0.; for(int k=0;k<4;k++){ float f=float(k); float fase=fract(uT*.045+f*.25); float on=mix(.42,.0,fase)+.02*sin(P.y*(5.+f)+f*3.+uT*.2)+.03*(fbm(vec2(P.y*4.+f*9.,uT*.06))-.5); float q=d-on; float cr=exp(-abs(q)*mix(70.,130.,fase))*smoothstep(0.,.25,fase); float rl=smoothstep(-.002,.06,q)*smoothstep(.11,.0,q)*smoothstep(.35,.72,vn(P*46.+vec2(uT*.2,f))*.6+vn(P*110.)*.4); esp+=(cr*(.45+.75*vn(P*80.+f))+rl*.5*fase)*smoothstep(0.,.5,fase)*smoothstep(1.,.93,fase); }
  float beira=smoothstep(.013,.0,abs(d-.004+.01*(vn(P*38.+uT*.3)-.5)))*(.35+.65*vn(P*95.+uT*.2)); esp+=beira*.8;
  // ---- rede de arrasto: meia lua de cortica, cabos na areia
  vec2 rc=vec2(c,uCy); vec2 rq=(P-rc)/vec2(uRede.z,uRede.w); float rl=length(rq); float rd=(rl-1.)*min(uRede.z,uRede.w); float ang=atan(rq.y,rq.x); float naAgua=step(0.,rq.x);
  float cort=0.; if(naAgua>.5){ float nn=58.; float fa=abs(fract(ang/3.1416*nn)-.5)/nn*3.1416*mix(uRede.w,uRede.z,.5); cort=smoothstep(.0056,.0034,length(vec2(fa,rd))); e+=exp(-abs(rd)*46.)*.5*(.5+.5*vn(P*30.+uT*.6)); float malha=smoothstep(.06,.0,rl<1.?1.-rl:1.)*.12; agua+=vec3(.1,.2,.22)*malha*(.4+.6*claro); }
  float cabo=0.; if(d<.0){ cabo=smoothstep(.0028,.0012,abs(abs(P.y-uCy)-uRede.w-.006*sin(P.x*9.)))*smoothstep(c-.38,c-.28,P.x); }
  float cab2=0.; { float yk=abs(P.y-uCy)-uRede.w; if(abs(d)<.02) cab2=smoothstep(.0028,.0012,abs(yk)); }
  areia=mix(areia,mix(vec3(.16,.12,.08),vec3(.30,.23,.15),claro),max(cabo,cab2)*.9);
  // ---- cena
  float ag=smoothstep(-.004,.006,d); vec3 col=mix(areia,agua,ag);
  float noite=1.-claro; vec3 ard=vec3(.004,.22,.5)*(1.-exp(-e*1.1))+vec3(.35,.9,1.)*pow(min(e,1.6)*.6,3.); float cin=smoothstep(.93,1.,vn(P*150.+uT*.4))*min(e,1.); ard+=vec3(.6,.95,1.)*cin*.8;
  col+=ard*ag*(.25+.75*noite); vec3 cesp=mix(vec3(.09,.42,.62),vec3(.93,.94,.92),smoothstep(.15,.55,claro)); col=mix(col,cesp,clamp(esp,0.,1.)*ag*mix(.62,.8,claro));
  col=mix(col,mix(vec3(.16,.09,.05)+vec3(.02,.2,.28)*noite,vec3(.62,.36,.2),claro),cort*ag);
  // ---- bateira
  { vec2 q=P-uBarco.xy; float cs=cos(uBarco.z),sn=sin(uBarco.z); q=mat2(cs,-sn,sn,cs)*q; q*=uPx; float k=casco(q); col+=vec3(.01,.2,.4)*exp(-max(k,0.)*42.)*noite*.8; col*=1.-.4*smoothstep(.03,0.,casco(q+vec2(.004,.006))); float dn=smoothstep(.0012,-.0012,k); vec3 mad=mix(vec3(.10,.17,.22),vec3(.16,.34,.44),claro); float borda=smoothstep(-.0048,-.0026,k); vec3 ct=mix(mix(vec3(.10,.075,.05),vec3(.42,.32,.22),claro)*(.8+.25*sin(q.y*900.)),mad+vec3(.22)*borda*(.35+claro),borda); ct=mix(ct,ct*.6,step(abs(abs(q.x+.006)-.022),.0026)); col=mix(col,ct,dn);
    vec2 la=q-vec2(.05,0.); float lu=exp(-length(la)*26.)*.5+exp(-length(la)*120.)*1.6; col+=vec3(1.,.6,.24)*lu*uLanterna*(.35+.65*noite)*(.92+.08*sin(uT*11.)); }
  // ---- gente na areia, segurando os cabos: cabeca, ombro, sombra comprida
  for(int k=0;k<8;k++){ float s=k<4?-1.:1.; float i=mod(float(k),4.); float bal=.006*sin(uT*1.3+i*1.7+s); vec2 pe=vec2(costa(uCy+s*uRede.w)-.11-i*.062+bal,uCy+s*(uRede.w+.004)+.006*sin(i*3.)); vec2 q=(P-pe)*uPx; vec2 sb=q-vec2(-.5,-.32)*clamp(dot(q,vec2(-.5,-.32))/.3524,0.,.085); float so=smoothstep(.009,.003,length(sb)); col*=1.-.42*so*(.35+.65*claro); float om=smoothstep(.0012,-.0008,length(q*vec2(1.5,.82))-.0098); float cb=smoothstep(.001,-.001,length(q)-.0052); vec3 cr=mix(vec3(.03,.035,.04),.5+.5*cos(vec3(0.,1.2,2.4)+i*2.1+s)*.35-.15,.35+.4*claro); col=mix(col,cr*(.35+.5*claro),om); col=mix(col,mix(vec3(.05,.045,.04),vec3(.62,.5,.32),claro),cb); }
  // luz da escolha
  float r2=dot(vUv-.5,vUv-.5); col*=1.-r2*.3; col+=uDica.x*vec3(.03,.028,.022)*(1.-ag)+uDica.y*vec3(.0,.012,.02)*ag;
  col+=(h21(gl_FragCoord.xy+fract(uT)*61.)-.5)*.022; o=vec4(pow(max(col,0.),vec3(.82)),1.); }`;

const OBRA_V = `#version 300 es
precision highp float; layout(location=0) in vec2 a; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; out vec2 vQ; out vec4 vC; out vec4 vS; out vec2 vPp;
${RUIDO}${MUNDO}
// i0: pos da celula no atlas (x,y,w,h)  i1: centro P.xy, meia medida, foco ; medidas reais por aspecto em w/h da celula
uniform vec4 uMed[16]; 
void main(){ int id=gl_InstanceID; vec4 m=uMed[id]; float ag=m.x, gira=m.y, asp=m.z, some=m.w; vec2 h=vec2(i1.z*asp,i1.z)*(1.+.07*i1.w); vQ=a*1.9; vec2 q=a*1.9*h; float c=cos(gira),s=sin(gira); q=mat2(c,s,-s,c)*q; vec2 P=uEmPe>.5?i1.xy+vec2(q.y,q.x):i1.xy+q; vPp=P; vec2 uv=paraTela(P); gl_Position=vec4(uv*2.-1.,0.,1.); vC=i0; vS=vec4(ag,i1.w,some,asp); }`;
const OBRA_F = `#version 300 es
precision highp float; in vec2 vQ; in vec4 vC; in vec4 vS; in vec2 vPp; out vec4 o; uniform sampler2D uAtlas; uniform float uT,uM,uL; ${RUIDO}
void main(){ float ag=vS.x,foco=vS.y; vec2 q=vQ; vec2 on=vec2(sin(q.y*5.+uT*2.1+vC.x*40.),cos(q.x*4.+uT*1.7+vC.y*30.))*.045*ag; q+=on*(1.-.6*foco);
  // dentro da agua o retangulo amolece e afina na cauda, como peixe
  float rab=mix(0.,.22*smoothstep(0.,1.,-q.y),ag*(1.-.7*foco)); vec2 b=vec2(abs(q.x)/(1.-rab),abs(q.y)); float ca=max(b.x*1.,b.y); float sd=(max(b.x-1.,b.y-1.)); float dentro=smoothstep(.012,-.012,sd+ag*(1.-foco)*.04*(vn(q*9.+uT)-.5));
  vec2 u=clamp(vec2(q.x/(1.-rab),q.y)*.5+.5,0.,1.); vec3 c=texture(uAtlas,vC.xy+vec2(u.x,1.-u.y)*vC.zw).rgb;
  float claro=clamp(mix(.75,0.,smoothstep(.15,1.,uM))+.28*(1.-smoothstep(0.,uL*.75,vPp.x)),0.,1.);
  vec3 seco=c*mix(.92,1.,claro); float cau=pow(1.-abs(2.*fract(vn(vPp*26.+uT*.2)*1.6+uT*.1)-1.),6.); vec3 mol=mix(c*vec3(.5,.78,.9),c*1.12,.4+.6*foco)+vec3(.012,.03,.04)+vec3(.05,.35,.5)*cau*.28*(1.-claro*.6);
  vec3 k=mix(seco,mol,ag); float bor=smoothstep(.07,.0,abs(sd))*(1.-dentro*.0); k+=vec3(.2,.75,1.)*bor*ag*(.35+.65*foco)*(1.-claro*.7)*.7; k+=mix(vec3(0.),vec3(.12),(1.-ag)*foco);
  // moldura fina e sombra comprida na areia; halo de ardentia na agua
  vec2 sh=vQ-vec2(-.34,-.2); float som=(1.-smoothstep(-.1,.5,max(abs(sh.x)-.9,abs(sh.y)-.94)))*.5*(1.-ag); vec2 qq=abs(vQ)-vec2(.98,.99); float dst=length(max(qq,0.)); float halo=exp(-dst*5.)*ag*(1.-claro*.75)*(.22+.5*foco);
  float al=dentro*mix(1.,.9,ag); vec3 fora=vec3(.01,.25,.5)*halo+vec3(.3,.85,1.)*pow(halo,3.); float af=som*(1.-dentro);
  o=vec4(k*al+fora*(1.-al),al+af*(1.-al))*vS.z; }`;

const PEIXE_V = `#version 300 es
precision highp float; layout(location=0) in vec2 a; layout(location=1) in vec4 f; out vec2 vU; out float vA; ${RUIDO}${MUNDO} uniform vec2 uChama; uniform float uChamaF,uFuga;
vec2 cam(float t){ float an=t*(.22+f.z*.16)+f.x*6.283; float rx=uRede.z*(.18+.62*f.y), ry=uRede.w*(.2+.62*f.w); vec2 ce=vec2(costa(uCy)+uRede.z*.5,uCy); vec2 p=ce+vec2(cos(an)*rx*.62,sin(an)*ry)+vec2(sin(t*.5+f.y*20.),cos(t*.43+f.w*20.))*.02; vec2 d=uChama-p; p+=d*uChamaF*smoothstep(.5,.05,length(d))*.55; vec2 e=p-uChama; p+=normalize(e+1e-4)*uFuga*smoothstep(.45,.0,length(e))*.3; return p; }
void main(){ vU=a*.5+.5; vec2 p=cam(uT),q=cam(uT-.12); vec2 d=normalize(p-q+1e-5),n=vec2(-d.y,d.x); float L2=.011+.012*f.z; float on=sin(uT*8.+f.x*40.+vU.x*4.)*.0022*(1.-vU.x); vec2 P=p+d*(vU.x-.5)*L2*2.+n*(a.y*.0021*(1.+f.z)+on); float dd=P.x-costa(P.y); vA=smoothstep(.015,.07,dd)*(.25+.75*pow(.5+.5*sin(uT*1.1+f.y*60.),2.)); gl_Position=vec4(paraTela(P)*2.-1.,0.,1.); }`;
const PEIXE_F = `#version 300 es
precision highp float; in vec2 vU; in float vA; out vec4 o; uniform float uM; void main(){ float y=1.-abs(vU.y-.5)*2.; float noite=smoothstep(0.,.8,uM+.15); vec3 c=mix(vec3(.10,.17,.19),mix(vec3(.02,.4,.8),vec3(.6,1.,1.),pow(vU.x,3.)),noite); float k=pow(vU.x,1.1)*smoothstep(0.,.15,1.-vU.x)*smoothstep(0.,.7,y)*vA; o=vec4(c*k*mix(0.,1.,noite),k*(1.-noite)*.5); }`;

/** a tarrafa gigante: abre do ponto tocado, cobre a tela, e fecha. O que sobra e a cor do outro lado */
const REDE_F = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform vec2 uRes,uPonto; uniform float uK; uniform vec3 uCor,uFio; ${RUIDO}
void main(){ vec2 p=(vUv-uPonto)*uRes/min(uRes.x,uRes.y); float far=length(max(uPonto,1.-uPonto)*uRes/min(uRes.x,uRes.y)); float ab=smoothstep(0.,.48,uK); ab=1.-pow(1.-ab,2.2); float fe=smoothstep(.5,.97,uK); fe=fe*fe*(3.-2.*fe);
  float a=atan(p.y,p.x)+(1.-ab)*2.4-fe*.9; float R=max(.02,(far+.12)*ab)*(1.-fe); float lob=1.+.06*sin(a*3.+uK*8.)*(1.-ab)+.012*sin(a*11.+uK*20.); float r=length(p)/max(R*lob,1e-3); float dentro=step(r,1.);
  float at=a/6.28318; float n=58.; float m=log(max(r,.004))*n/6.28318; vec2 q=vec2(at*n+m,at*n-m); vec2 dq=abs(fract(q)-.5); float fpx=1./min(uRes.x,uRes.y)/max(R,1e-3); vec2 fw=vec2(min(.4,n/(6.28318*max(r,.02))*fpx*1.5)); vec2 li=smoothstep(.5-fw-.02,vec2(.5),dq); float fio=max(li.x,li.y)*smoothstep(.0,.16,r)*.95+.05,no=li.x*li.y*smoothstep(.04,.2,r);
  float ch=smoothstep(.3,.1,length(vec2(fract(at*72.)-.5,(r-1.)*R*34.)));
  float vis=smoothstep(0.,.06,uK)*(1.-smoothstep(.95,1.,uK)); vec3 clr=uFio; vec3 c=clr*(fio*.5+no*.6)*dentro; c+=clr*(ch*1.2+exp(-abs(r-1.)*R*40.)*.32);
  float al=(fio*.55+no*.4)*dentro+ch; float fora=(1.-dentro)*smoothstep(.48,.54,uK); vec3 f=mix(c*vis,uCor,fora); o=vec4(f*max(fora,vis),max(fora,clamp(al*vis,0.,1.)*.85)); if(uK>.97) o=vec4(uCor,1.); }`;

export interface Peca { id: string; img: string; asp: number }
interface Estado { mare: number; foco: number; rastro: Float32Array; dica: [number, number]; rede: number; ponto: [number, number]; cor: [number, number, number]; fio: [number, number, number]; chama: [number, number, number]; fuga: number }
const NP = 170;

export class Cena {
  gl: WebGL2RenderingContext; L = 1.78; emPe = false; cy = 0.56; private p: Record<string, WebGLProgram> = {}; private u = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>(); private quad: WebGLVertexArrayObject; private vObra: WebGLVertexArrayObject; private vPeixe: WebGLVertexArrayObject; private bObra: WebGLBuffer; private atlas: WebGLTexture;
  /** centro e meia medida de cada obra, em P; para o toque */
  lugares: { x: number; y: number; h: number; asp: number; agua: number; gira: number }[] = []; private dados: Float32Array; private med = new Float32Array(64); private surge = 0; private pronta: number[];
  constructor(private tela: HTMLCanvasElement, private pecas: Peca[], private calmo: boolean) {
    const gl = tela.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem webgl2'); this.gl = gl;
    this.p = { fundo: this.prog(VS, FUNDO), obra: this.prog(OBRA_V, OBRA_F), peixe: this.prog(PEIXE_V, PEIXE_F), rede: this.prog(VS, REDE_F) };
    const q = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const vao = (f?: () => void) => { const v = gl.createVertexArray()!; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); f?.(); return v; };
    this.quad = vao(); this.bObra = gl.createBuffer()!; this.dados = new Float32Array(pecas.length * 8); this.pronta = pecas.map(() => 0);
    this.vObra = vao(() => { gl.bindBuffer(gl.ARRAY_BUFFER, this.bObra); gl.bufferData(gl.ARRAY_BUFFER, this.dados.byteLength, gl.DYNAMIC_DRAW); for (const [l, o] of [[1, 0], [2, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); } });
    this.vPeixe = vao(() => { const f = new Float32Array(NP * 4); let s = 7; for (let i = 0; i < f.length; i++) { s = (s * 16807) % 2147483647; f[i] = s / 2147483647; } gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1); });
    this.atlas = gl.createTexture()!; this.montarAtlas();
  }
  private prog(v: string, f: string) {
    const gl = this.gl, pr = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader'); gl.attachShader(pr, sh); }
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'link'); this.u.set(pr, new Map()); return pr;
  }
  private loc(p: WebGLProgram, n: string) { const m = this.u.get(p)!; if (!m.has(n)) m.set(n, this.gl.getUniformLocation(p, n)); return m.get(n)!; }
  /** atlas 4x: cada obra entra inteira na sua celula quando chega. Falhou, a celula fica em agua escura e o resto segue */
  private montarAtlas() {
    const gl = this.gl, W = 1024, H = 1024, col = 4, lin = Math.ceil(Math.max(1, this.pecas.length) / col), cw = W / col, ch = H / lin, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d')!; x.fillStyle = '#12222b'; x.fillRect(0, 0, W, H);
    gl.bindTexture(gl.TEXTURE_2D, this.atlas); const sobe = () => { gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }; sobe();
    this.pecas.forEach((p, i) => {
      const cx = (i % col) * cw, cy = Math.floor(i / col) * ch, k = i * 8; this.dados.set([(cx + 1) / W, (cy + 1) / H, (cw - 2) / W, (ch - 2) / H], k);
      const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; im.onload = () => { x.drawImage(im, cx, cy, cw, ch); sobe(); this.pronta[i] = performance.now(); }; im.src = p.img;
    });
  }
  /** livre: faixa vertical (0..1, de cima para baixo) que os textos deixam para as obras, em paisagem */
  private livre = 0.5;
  tamanho(w: number, h: number, dpr: number, livre: [number, number] = [0.15, 0.65]) { this.tela.width = Math.max(2, Math.round(w * dpr)); this.tela.height = Math.max(2, Math.round(h * dpr)); this.emPe = h > w; this.L = Math.max(w, h) / Math.min(w, h); this.livre = Math.min(0.52, Math.max(0.22, livre[1] - livre[0])); this.cy = this.emPe ? 0.5 : Math.min(0.64, Math.max(0.5, 1 - (livre[0] + livre[1]) / 2)); }
  costa(y: number, t: number, m: number) { const o = 0.018 * Math.sin(t * 0.55) + 0.012 * Math.sin(t * 0.37 + y * 3); return this.L * (0.76 + (0.25 - 0.76) * m) + 0.045 * Math.sin(y * 2.1 + 0.6) + 0.02 * Math.sin(y * 5.3 - 1) + o * (1 + 0.6 * Math.sin(y * 4 + t * 0.2)); }
  /** tela (0..1, y para baixo) para P */
  praP(x: number, y: number): [number, number] { return this.emPe ? [(1 - y) * this.L, x] : [x * this.L, 1 - y]; }
  /**
   * Na areia, em fileira e de pe. No mar, soltas dentro da meia lua, em tijolo para nao se cobrirem.
   * Cada uma vai com a agua: a hora de ir depende de quao perto do mar ela estava.
   */
  private arrumar(t: number, e: Estado) {
    const n = this.pecas.length, L = this.L, em = this.emPe, sm = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
    const cols = em ? 4 : Math.max(5, Math.ceil(n / 2)), lin = Math.max(1, Math.ceil(n / cols)), passo = em ? 0.112 : Math.min(0.098, 0.44 / cols), h = em ? (lin > 3 ? 0.07 : 0.092) : Math.min(0.1, passo * L * 0.56, (this.livre - 0.035 * (lin - 1)) / lin / 2), cs = this.costa(this.cy, t, e.mare), rx = this.redeX(e.mare), ry = this.redeY();
    const la = em ? 4 : 3, ca = Math.ceil(n / la), maior = em ? (lin - 1) * passo : (cols - 1) * passo;
    this.pecas.forEach((p, i) => {
      const c = i % cols, l = Math.floor(i / cols), a2 = Math.abs((Math.sin(i * 78.233) * 12543.123) % 1), fundo = em ? l * passo : (cols - 1 - c) * passo, x0 = em ? 0.615 : 0.075 + (cols - 1) * passo;
      const nl = l === lin - 1 && n % cols ? n % cols : cols, ax = L * (x0 - fundo), ay = em ? 0.5 + (c - (nl - 1) / 2) * 0.233 : this.cy + ((lin - 1) / 2 - l) * (h * 2 + 0.035);
      const th = (em ? 0.36 : 0.26) + (maior ? fundo / maior : 0.5) * 0.4 + (a2 - 0.5) * 0.1, m = sm(th - 0.13, th + 0.11, e.mare);
      const k2 = Math.floor(i / la), r2 = i % la, u = 0.14 + 0.72 * ((k2 + (r2 % 2 ? 0.5 : 0.1)) / ca), an = t * (0.35 + a2 * 0.25) + i * 2.4, v = em ? (r2 - 1.5) * 0.56 : (r2 - 1) * 0.9;
      const bx = cs + rx * u + Math.sin(an) * 0.014, by = this.cy + ry * 0.74 * v * Math.sqrt(Math.max(0.3, 1 - u * u * 0.75)) + Math.cos(an * 0.8) * 0.014, arco = Math.sin(m * Math.PI) * 0.05 * (a2 - 0.5);
      const x = ax + (bx - ax) * m, y = ay + (by - ay) * m + arco, ag = sm(-0.02, 0.07, x - this.costa(y, t, e.mare)), foco = e.foco === i ? 1 : 0, o = (this.lugares[i] ||= { x, y, h, asp: p.asp, agua: ag, gira: 0 }), asp = p.asp, base = (asp > 0.75 ? (h * 0.66) / asp : h) * (1 - 0.2 * m);
      o.x = x; o.y = y; o.h = base; o.asp = asp; o.agua = ag; const alvo = ag * (1 - foco) * (Math.sin(i * 1.9) * 0.3 + Math.sin(an) * 0.1); o.gira += (alvo - o.gira) * 0.06;
      const k = i * 8; this.dados[k + 4] = x; this.dados[k + 5] = y; this.dados[k + 6] = base; this.dados[k + 7] += (foco - this.dados[k + 7]) * 0.14; const z = this.pronta[i] ? Math.min(1, (performance.now() - this.pronta[i]) / 900) : 0; this.med.set([ag, o.gira, asp, z * this.surge], i * 4);
    });
  }
  redeX(m: number) { const l = this.L; return this.emPe ? Math.max(0.13 * l, 0.69 * l - this.costa(0.5, 0, m)) : l * (0.15 + 0.48 * m); }
  redeY() { return this.emPe ? 0.42 : 0.258; }
  desenhar(t: number, e: Estado) {
    const gl = this.gl, W = this.tela.width, H = this.tela.height; if (gl.isContextLost()) return; this.surge = Math.min(1, this.surge + 0.02); this.arrumar(t, e); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const mundo = (p: WebGLProgram) => { gl.useProgram(p); gl.uniform2f(this.loc(p, 'uRes'), W, H); gl.uniform1f(this.loc(p, 'uT'), t); gl.uniform1f(this.loc(p, 'uM'), e.mare); gl.uniform1f(this.loc(p, 'uL'), this.L); gl.uniform1f(this.loc(p, 'uEmPe'), this.emPe ? 1 : 0); gl.uniform1f(this.loc(p, 'uCy'), this.cy); gl.uniform4f(this.loc(p, 'uRede'), 0, 0, this.redeX(e.mare), this.redeY()); };
    const f = this.p.fundo; mundo(f); gl.uniform4fv(this.loc(f, 'uRastro'), e.rastro); const cs = this.costa(this.cy, t, e.mare); const bk = 0.6 + Math.sin(t * 0.1) * 0.06, bx = cs + this.redeX(e.mare) * Math.cos(bk) + 0.05, by = this.cy + this.redeY() * Math.sin(bk) + 0.03; gl.uniform3f(this.loc(f, 'uBarco'), bx, by, 0.9 + Math.sin(t * 0.5) * 0.06); gl.uniform1f(this.loc(f, 'uLanterna'), 0.5 + 0.6 * e.mare); gl.uniform1f(this.loc(f, 'uPx'), this.emPe ? 0.62 : 0.8); gl.uniform2f(this.loc(f, 'uDica'), e.dica[0], e.dica[1]);
    gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const px = this.p.peixe; mundo(px); gl.uniform2f(this.loc(px, 'uChama'), e.chama[0], e.chama[1]); gl.uniform1f(this.loc(px, 'uChamaF'), e.chama[2]); gl.uniform1f(this.loc(px, 'uFuga'), e.fuga); gl.bindVertexArray(this.vPeixe); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, NP);
    if (this.pecas.length) { const o = this.p.obra; mundo(o); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.uniform1i(this.loc(o, 'uAtlas'), 0); gl.uniform4fv(this.loc(o, 'uMed'), this.med); gl.bindVertexArray(this.vObra); gl.bindBuffer(gl.ARRAY_BUFFER, this.bObra); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.dados); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.pecas.length); }
    if (e.rede > 0) { const r = this.p.rede; gl.useProgram(r); gl.uniform2f(this.loc(r, 'uRes'), W, H); gl.uniform2f(this.loc(r, 'uPonto'), e.ponto[0], e.ponto[1]); gl.uniform1f(this.loc(r, 'uK'), e.rede); gl.uniform3f(this.loc(r, 'uCor'), ...e.cor); gl.uniform3f(this.loc(r, 'uFio'), ...e.fio); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  /** qual obra esta sob o ponto P (ou -1) */
  sob(x: number, y: number) { let m = -1, md = 1e9; this.lugares.forEach((l, i) => { if (!this.pronta[i]) return; const dx = this.emPe ? y - l.y : x - l.x, dy = this.emPe ? x - l.x : y - l.y, w = l.h * l.asp; if (Math.abs(dx) < w * 1.15 && Math.abs(dy) < l.h * 1.1) { const d = dx * dx + dy * dy; if (d < md) { md = d; m = i; } } }); return m; }
}
