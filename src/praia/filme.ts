/**
 * A LUZ DE CINEMA da praia. A cena e desenhada fora da tela (com antisserrilhado) e volta com o que faz um quadro de filme:
 * o brilho que vaza das luzes (bloom), os raios que saem do rancho e da lamparina atravessando a bruma, o risco horizontal
 * de lente na lamparina, a curva de luz que segura os brancos, a cor (sombra fria, luz quente), vinheta, grao e um desvio de
 * cor nas bordas. Se a placa nao aceitar algo, desliga e a cena desenha direto, como antes.
 */
const VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;
/** limiar e reducao a 1/4: so o que e luz passa */
const CLARO = `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uPx;
void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 d=vec2(float(i%2),float(i/2))*2.-1.; c+=texture(uT,v+d*uPx).rgb; } c*=.25;
  float l=dot(c,vec3(.299,.587,.114)); o=vec4(c*smoothstep(.7,1.,l)*1.5,1.); }`;
/** desfoque gaussiano de 9 pontos (5 leituras com filtro linear), numa direcao */
const BORRA = `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uD;
void main(){ vec3 c=texture(uT,v).rgb*.2270; c+=(texture(uT,v+uD*1.3846).rgb+texture(uT,v-uD*1.3846).rgb)*.3162; c+=(texture(uT,v+uD*3.2308).rgb+texture(uT,v-uD*3.2308).rgb)*.0703; o=vec4(c,1.); }`;
/** os raios, em 1/4 da resolucao: cada pixel caminha ate a luz somando o brilho (o rancho e a lamparina) */
const RAIOS = `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec3 uLuz0,uLuz1; uniform float uTempo,uAsp;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec3 raios(vec3 L){ if(L.z<.002) return vec3(0.); vec2 d=(v-L.xy)*(1./28.); vec2 p=v-d*h(v*913.+uTempo)*.9; float w=1.; vec3 s=vec3(0.);
  for(int i=0;i<28;i++){ p-=d; s+=texture(uT,p).rgb*w; w*=.93; } return s*L.z*(1./28.); }
void main(){ vec3 c=raios(uLuz0)*vec3(1.,.97,.92)+raios(uLuz1)*vec3(1.,.72,.42);
  // o risco de lente: a lamparina deita uma linha horizontal, de noite
  if(uLuz1.z>.01){ vec3 r=vec3(0.); for(int i=-6;i<=6;i++){ float x=float(i)*.035; r+=texture(uT,vec2(v.x+x,uLuz1.y)).rgb*exp(-abs(x)*9.); } c+=r*exp(-abs(v.y-uLuz1.y)*uAsp*90.)*.16*uLuz1.z*vec3(1.,.75,.5); }
  o=vec4(c,1.); }`;
const FINAL = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uCena,uBrilho,uRaios; uniform vec2 uRes; uniform float uT,uNoite,uDia,uCalmo;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 c0=v-.5; float r2=dot(c0,c0); vec2 ab=c0*r2*.014*(1.-uCalmo);
  vec3 c=vec3(texture(uCena,v-ab).r,texture(uCena,v).g,texture(uCena,v+ab).b);
  vec3 b=texture(uBrilho,v).rgb;
  c+=b*(.15+.95*uNoite)+texture(uRaios,v).rgb;
  // bruma do fundo da cena: o longe esquenta de dia e esfria de noite
  float longe=pow(clamp(v.y,0.,1.),2.2); c=mix(c,c+mix(vec3(.04,.06,.1),vec3(.07,.045,.02),uDia),longe*.35);
  // curva de filme: linear ate .72, depois o branco encosta devagar
  c=mix(c,.72+.28*(1.-exp(-(c-.72)/.28)),step(.72,c));
  // cor: sombras frias, luzes quentes, um tico mais de contraste
  float l=dot(c,vec3(.299,.587,.114)); c+=mix(vec3(-.012,.004,.022),vec3(.022,.008,-.018),smoothstep(.2,.8,l));
  c=mix(vec3(l),c,1.06); c=clamp((c-.5)*1.05+.5,0.,1.);
  // vinheta e grao
  c*=mix(1.,smoothstep(1.05,.28,length(c0*vec2(uRes.x/uRes.y,1.)*1.05)),.42);
  c+=(h(v*uRes+fract(uT*7.3)*91.)-.5)*.028*(1.-uCalmo);
  o=vec4(c,1.); }`;

type Alvo = { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number };

export class Filme {
  private pr: Record<string, WebGLProgram> = {}; private loc = new Map<string, WebGLUniformLocation | null>();
  private msaa: WebGLFramebuffer | null = null; private rb: WebGLRenderbuffer[] = []; private cena: Alvo | null = null; private b1: Alvo | null = null; private b2: Alvo | null = null;
  private b3: Alvo | null = null; private amostras: number; private w = 0; private h = 0; ok = true;

  constructor(private gl: WebGL2RenderingContext, private quad: WebGLVertexArrayObject) {
    try { this.pr = { claro: this.prog(CLARO), borra: this.prog(BORRA), raios: this.prog(RAIOS), final: this.prog(FINAL) }; } catch (e) { console.warn('[praia] sem luz de cinema:', e); this.ok = false; }
    this.amostras = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
  }
  private prog(f: string) {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, f]] as [number, string][]) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader'); gl.attachShader(p, sh); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link'); return p;
  }
  private u(p: string, n: string) { const k = p + n; if (!this.loc.has(k)) this.loc.set(k, this.gl.getUniformLocation(this.pr[p], n)); return this.loc.get(k)!; }
  private alvo(w: number, h: number, velho: Alvo | null): Alvo {
    const gl = this.gl; if (velho) { gl.deleteFramebuffer(velho.fb); gl.deleteTexture(velho.tex); }
    const tex = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fb, tex, w, h };
  }
  /** (re)cria os quadros fora da tela no tamanho do canvas */
  medir(w: number, h: number) {
    if (!this.ok || (w === this.w && h === this.h)) return; const gl = this.gl; this.w = w; this.h = h;
    try {
      for (const r of this.rb) gl.deleteRenderbuffer(r); if (this.msaa) gl.deleteFramebuffer(this.msaa); this.rb = [];
      this.msaa = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, this.msaa);
      const cor = gl.createRenderbuffer()!, prof = gl.createRenderbuffer()!; this.rb = [cor, prof];
      gl.bindRenderbuffer(gl.RENDERBUFFER, cor); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.amostras, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, cor);
      gl.bindRenderbuffer(gl.RENDERBUFFER, prof); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.amostras, gl.DEPTH24_STENCIL8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, prof);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('quadro incompleto');
      this.cena = this.alvo(w, h, this.cena); const q = Math.max(2, Math.round(w / 4)), r = Math.max(2, Math.round(h / 4)); this.b1 = this.alvo(q, r, this.b1); this.b2 = this.alvo(q, r, this.b2); this.b3 = this.alvo(q, r, this.b3);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('brilho incompleto');
    } catch (e) { console.warn('[praia] sem luz de cinema:', e); this.ok = false; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  }
  /** antes de desenhar a cena: desenha no quadro de fora */
  comecar() { if (this.ok && this.msaa) this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.msaa); }
  /** depois da cena: resolve, acende o brilho e compoe o quadro final na tela */
  terminar(t: number, noite: number, dia: number, luz0: [number, number, number], luz1: [number, number, number], calmo: boolean) {
    const gl = this.gl; if (!this.ok || !this.msaa || !this.cena || !this.b1 || !this.b2 || !this.b3) return;
    const W = this.w, H = this.h; gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.STENCIL_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msaa); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.cena.fb); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindVertexArray(this.quad); gl.activeTexture(gl.TEXTURE0);
    const passo = (p: string, de: WebGLTexture, para: Alvo) => { gl.bindFramebuffer(gl.FRAMEBUFFER, para.fb); gl.viewport(0, 0, para.w, para.h); gl.useProgram(this.pr[p]); gl.bindTexture(gl.TEXTURE_2D, de); gl.uniform1i(this.u(p, 'uT'), 0); };
    passo('claro', this.cena.tex, this.b1); gl.uniform2f(this.u('claro', 'uPx'), 1 / W, 1 / H); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    for (let k = 0; k < 2; k++) { // duas passadas largas: o brilho abre como em lente
      passo('borra', this.b1.tex, this.b2); gl.uniform2f(this.u('borra', 'uD'), (1 + k) / this.b1.w, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      passo('borra', this.b2.tex, this.b1); gl.uniform2f(this.u('borra', 'uD'), 0, (1 + k) / this.b1.h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    passo('raios', this.b1.tex, this.b3); gl.uniform3f(this.u('raios', 'uLuz0'), ...luz0); gl.uniform3f(this.u('raios', 'uLuz1'), ...luz1); gl.uniform1f(this.u('raios', 'uTempo'), t % 100); gl.uniform1f(this.u('raios', 'uAsp'), H / W); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); const f = this.pr.final; gl.useProgram(f);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.cena.tex); gl.uniform1i(this.u('final', 'uCena'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.b1.tex); gl.uniform1i(this.u('final', 'uBrilho'), 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.b3.tex); gl.uniform1i(this.u('final', 'uRaios'), 2); gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(this.u('final', 'uRes'), W, H); gl.uniform1f(this.u('final', 'uT'), t); gl.uniform1f(this.u('final', 'uNoite'), noite); gl.uniform1f(this.u('final', 'uDia'), dia); gl.uniform1f(this.u('final', 'uCalmo'), calmo ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
