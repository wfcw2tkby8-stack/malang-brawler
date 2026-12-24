// 빛 엔진(WebGL2): 층(하늘·배경·바닥·캐릭터…)을 받아 조명·그림자·반사·안개·빛줄기·번짐을 입힘
import { GROUND } from './bg.js';
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
`;
// 뒤 배경 합치기(하늘+먼 산) → 살짝 흐리게
const F_BACK = HEAD + `uniform sampler2D uSky,uFar; uniform vec4 uFog; uniform float uGY,uSkyK,uNow,uCam,uAur,uStar;
float h2(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ vec2 t=vec2(uv.x,1.-uv.y); vec2 hp=vec2(.5/768.,.5/432.); vec4 s=texture(uSky,t), f=(texture(uFar,t+hp)+texture(uFar,t-hp))*.5; // 반 칸 어긋나게 읽어 살짝 부드럽게
 // 별 반짝임 · 오로라 커튼
 if(uStar>0.&&t.y<.45){ vec3 nb=max(texture(uSky,t+vec2(.006,0.)).rgb,texture(uSky,t-vec2(.006,0.)).rgb); if(s.g-nb.g>.12) s.rgb=mix(nb,s.rgb,.75+.5*sin(uNow*2.2+h2(floor(t*vec2(96.,54.)))*40.)); }
 if(uAur>0.){ vec2 q=floor(t*vec2(384.,216.)*2.)/2.; float X=q.x+uCam*.03; for(int i=0;i<3;i++){ float k=float(i); float b=62.+k*9.+sin(X*.014+uNow*.16+k*2.1)*15.+(ns(vec2(X*.03+uNow*.12,k*7.))-.5)*22.; float d=b-q.y; float H=34.+30.*ns(vec2(X*.05-uNow*.2,k*3.+2.)); float a=smoothstep(-2.5,1.5,d)*exp(-max(d,0.)/H*2.)*(.35+.65*ns(vec2(X*.32+sin(uNow*.3)*3.,uNow*.35+k*9.)))*(.45+.55*ns(vec2(X*.012-uNow*.05,k*5.+uNow*.04)));
   s.rgb+=mix(vec3(.18,1.,.62),vec3(.55,.3,1.),clamp(d/H*.95,0.,1.))*a*uAur*(1.-k*.22); } }
 float h=clamp(t.y*216./uGY,0.,1.);
 vec3 fog=uFog.rgb; vec3 fc=mix(f.rgb, fog*f.a, uFog.a*(.35+.65*h*h));
 vec3 c=s.rgb*uSkyK*(1.-f.a)+fc; o=vec4(c,1.); }`;
const F_BLUR = HEAD + `uniform sampler2D uT; uniform vec2 uD;
void main(){ vec3 c=texture(uT,uv).rgb*.227; c+=(texture(uT,uv+uD*1.385).rgb+texture(uT,uv-uD*1.385).rgb)*.316; c+=(texture(uT,uv+uD*3.23).rgb+texture(uT,uv-uD*3.23).rgb)*.0703; o=vec4(c,1.); }`;
const F_SCENE = HEAD + `
uniform sampler2D uBack,uNear,uGround,uSpr,uSh,uRef,uFg,uAir,uFx;
uniform float uNow,uCam,uGY,uPB,uHi; uniform int uN; uniform vec4 uLp[14]; uniform vec3 uLc[14];
uniform vec3 uAmb,uKey,uDir,uRayC; uniform vec4 uFog,uRay; uniform vec2 uWet; uniform vec2 uIce[3]; uniform float uShK,uEm,uEmG;
const vec2 R=vec2(384.,216.);
float h2(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return ns(p)*.55+ns(p*2.1+7.3)*.3+ns(p*4.3+1.7)*.15; }
float lum(vec3 c){ return dot(c,vec3(.3,.55,.15)); }
vec3 sq(vec3 c){ return c*c; }
vec4 px(sampler2D t,vec2 q){ return texelFetch(t,ivec2(clamp(q/R,vec2(0.),vec2(.9999))*vec2(textureSize(t,0))),0); }
// 그림의 밝고 어두움과 가장자리로 볼록한 정도를 짐작
vec3 bump(sampler2D t,vec2 q,float k,float e){
  vec2 e1=R/vec2(textureSize(t,0)); vec4 l=px(t,q-vec2(e1.x,0)),r=px(t,q+vec2(e1.x,0)),u=px(t,q-vec2(0,e1.y)),d=px(t,q+vec2(0,e1.y));
  vec2 g=vec2(lum(l.rgb)-lum(r.rgb),lum(u.rgb)-lum(d.rgb))*k;
  if(e>0.){ vec2 s=1./R, v=q/R; g+=vec2(texture(t,v+vec2(3.5,0)*s).a-texture(t,v-vec2(3.5,0)*s).a,texture(t,v+vec2(0,3.5)*s).a-texture(t,v-vec2(0,3.5)*s).a)*-e; }
  return normalize(vec3(g,1.)); }
vec3 pt(vec2 q,vec3 n,bool ground,out vec3 spec){
  vec3 s=vec3(0.); spec=vec3(0.);
  for(int i=0;i<uN;i++){ vec4 L=uLp[i]; vec3 d;
    if(ground) d=vec3(L.x-q.x,(L.y-q.y)*1.7,L.z*.7); else d=vec3(L.x-q.x,(L.y-L.z)-q.y,16.);
    float a=max(0.,1.-length(d)/L.w); a*=a;
    vec3 w=normalize(d); float nd=ground? max(0.,dot(normalize(vec3(n.x,n.y,n.z*1.2)),vec3(w.x,w.y,w.z)))*.75+.35 : max(0.,dot(n,w))*.85+.22;
    s+=uLc[i]*a*nd;
    if(ground){ float g=max(0.,1.-abs(L.x-q.x+n.x*14.)/(7.+L.z*.18)); float b=max(0.,1.-abs(q.y-L.y-L.z*.6)/(L.z*.7+26.)); spec+=uLc[i]*g*g*b*a; }
  } return s; }
void main(){
  vec2 t=vec2(uv.x,1.-uv.y), q=t*R, ip=floor(q)+.5; float wx=q.x+uCam;
  vec3 dir=normalize(uDir);
  vec3 col=sq(texture(uBack,uv).rgb), sp;
  // 배경 앞 안개
  float gh=clamp(q.y/uGY,0.,1.);
  float fg1=fbm(vec2((q.x+uCam*.35)*.018-uNow*.06,q.y*.045+uNow*.02));
  vec3 fogc=sq(uFog.rgb);
  col=mix(col,fogc,uFog.a*smoothstep(.45,1.,gh)*(.25+.75*fg1));
  // 가까운 배경
  vec4 n=px(uNear,q);
  if(n.a>.01){ vec3 nn=bump(uNear,q,1.6,.9);
    vec3 l=uAmb*.82+uKey*max(0.,dot(nn,normalize(vec3(uDir.xy,.35))))*.62+pt(q,nn,false,sp);
    vec2 gp=floor(vec2(q.x+uCam*.75,q.y)*2.); vec3 nb=n.rgb/n.a; float mx=max(nb.r,max(nb.g,nb.b)), em=uEm*smoothstep(.62,.9,mx)*smoothstep(.38,.6,(mx-min(nb.r,min(nb.g,nb.b)))/mx); l=mix(l,vec3(1.25+.8*em),em); vec3 c=sq(nb)*l*1.25*(1.+(h2(gp)-.5)*.14+(fbm(vec2((q.x+uCam*.75)*.12,q.y*.2))-.5)*.3); c=mix(c,fogc,uFog.a*.55*smoothstep(.55,1.,gh)*fg1);
    col=mix(col,c,n.a); }
  // 빛줄기
  float ray=0.;
  if(uRay.x>1.5){ float cs=uCam*.6; float sl=.55; float u=mod(q.x-(q.y-24.)*sl+cs-15.+60.,120.)-60.; float w=11.+q.y*.05; ray=smoothstep(w,w*.35,abs(u))*smoothstep(10.,34.,q.y)*(1.-smoothstep(150.,205.,q.y))*(.65+.35*fbm(vec2(q.x*.03+uNow*.1,q.y*.03))); }
  else if(uRay.x>.5){ vec2 d=q-uRay.yz+vec2(uCam*.015,0.); float a=atan(d.x,d.y); ray=(.35+.65*smoothstep(.35,.75,ns(vec2(a*9.+uNow*.05,uNow*.09))*.6+ns(vec2(a*23.-uNow*.07,3.))*.4))*exp(-length(d)/150.)*smoothstep(14.,40.,length(d)); }
  vec3 rayc=uRayC*ray*uRay.w;
  // 바닥
  vec4 g=px(uGround,q); float wet=0.;
  if(g.a>.01){
    vec3 nn=bump(uGround,q,2.2,0.);
    float road=smoothstep(uGY+5.,uGY+8.,q.y);
    float pud=uWet.x*smoothstep(.56,.62,fbm(vec2(wx*.021,q.y*.06)+3.))*road;
    float ice=0.; for(int i=0;i<3;i++) if(uIce[i].y>uIce[i].x) ice=max(ice,step(uIce[i].x+2.,q.x)*step(q.x,uIce[i].y-2.)*road);
    wet=clamp(max(max(pud*.8,ice*.62),uWet.y*road*(.7+.3*ns(vec2(wx*.05,q.y*.1)))),0.,1.);
    vec2 s=1./R; float sh=0.;
    sh+=texture(uSh,t).a*.28; sh+=(texture(uSh,t+vec2(1.1,.4)*s).a+texture(uSh,t+vec2(-1.1,-.4)*s).a+texture(uSh,t+vec2(.4,-1.)*s).a+texture(uSh,t+vec2(-.4,1.)*s).a)*.18;
    vec3 nf=mix(nn,vec3(0,0,1),pud*.9);
    float cloud=.86+.28*fbm(vec2(wx*.012+uNow*.05,q.y*.02));
    vec3 pl=pt(q,nf,true,sp);
    vec3 l=(uAmb*(1.-sh*uShK*.45)+uKey*(.35+.55*max(0.,dot(nn,normalize(vec3(uDir.xy*.6,.7)))))*(1.-sh*uShK*1.3)*cloud)+pl*(1.-sh*.4);
    vec2 gp=floor(vec2(wx,q.y)*2.); float gr=(h2(gp)-.5)*.16+(h2(floor(gp/vec2(3.,2.))+9.)-.5)*.14+(fbm(vec2(wx*.16,q.y*.32))-.5)*.42;
    vec3 base=sq(g.rgb/g.a)*(1.-pud*.55)*(1.+gr);
    vec3 gb=g.rgb/g.a; float gm=max(gb.r,max(gb.g,gb.b)), ge=uEmG*smoothstep(.7,.95,gm)*smoothstep(.5,.72,(gm-min(gb.r,min(gb.g,gb.b)))/max(gm,.01)); l=mix(l,vec3(.9),ge); // 용암처럼 스스로 빛나는 바닥
    vec3 c=base*l*1.18;
    if(wet>.01){
      float rp=(ns(vec2(wx*.35,q.y*1.1-uNow*1.2))-.5)*(pud>.1?2.2:1.2);
      vec2 rq=vec2(q.x+rp+nn.x*2.,q.y+rp*.4);
      vec4 rf=texture(uRef,rq/R); vec2 bq=vec2(q.x+rp,max(2.,uGY-(q.y-uGY)*1.15)); 
      vec3 env=sq(texture(uBack,vec2(bq.x/R.x,1.-bq.y/R.y)).rgb); vec4 nr=texture(uNear,bq/R); env=mix(env,sq(nr.rgb)*uAmb*1.2,nr.a);
      vec3 rc=mix(env,sq(rf.rgb/max(rf.a,.01))*(uAmb+uKey*.3+pl*.6),rf.a);
      float fr=wet*(.75-.25*clamp((q.y-uGY)/70.,0.,1.));
      c=mix(c,rc,fr)+sp*wet*1.1; }
    c+=sp*.05;
    col=mix(col,c,g.a);
    col=mix(col,fogc,uFog.a*.35*(1.-smoothstep(uGY,uGY+26.,q.y))*fg1);
  }
  col+=rayc*(g.a>.5?.28:.5);
  // 캐릭터
  vec4 s=px(uSpr,q);
  if(s.a>.01){ vec3 nn=bump(uSpr,q,.45,.8);
    float k=max(0.,dot(nn,normalize(vec3(uDir.xy,.55))));
    float rim=pow(clamp(1.-nn.z,0.,1.),1.)*max(0.,dot(normalize(nn.xy+.0001),normalize(uDir.xy)));
    vec3 l=uAmb*.95+uKey*(k*.62)+pt(q,nn,false,sp);
    vec3 b=sq(s.rgb/s.a); vec3 c=b*l*1.12+uKey*rim*(.12+b)*1.2;
    col=mix(col,c+rayc*.12,s.a); }
  // 공기 속 눈·먼지, 맨 앞 풀(초점 밖이라 흐림)
  vec4 a=texture(uAir,t); col=mix(col,sq(a.rgb/max(a.a,.01))*(uAmb+.35),a.a);
  if(q.y>uPB-14.){ vec4 f=vec4(0.); for(int i=0;i<8;i++){ float an=float(i)*.785; f+=texture(uFg,t+vec2(cos(an),sin(an))*(i%2==0?2.2:1.2)/R); } f/=8.;
    col=mix(col,sq(f.rgb/max(f.a,.01))*uAmb*.55,f.a); }
  // 떠다니는 옅은 안개
  col=mix(col,fogc*1.1,uFog.a*.16*smoothstep(.35,.8,fbm(vec2(wx*.011+uNow*.09,q.y*.03-uNow*.03)))*smoothstep(uGY-60.,uGY+10.,q.y));
  // 스스로 빛나는 것
  vec4 x=px(uFx,q); col=mix(col,sq(x.rgb/max(x.a,.01))*1.5,x.a);
  o=vec4(col*uHi,1.);
}`;
const F_BRIGHT = HEAD + `uniform sampler2D uT; uniform vec2 uD; uniform float uHi;
void main(){ vec3 c=(texture(uT,uv+uD).rgb+texture(uT,uv-uD).rgb+texture(uT,uv+vec2(uD.x,-uD.y)).rgb+texture(uT,uv+vec2(-uD.x,uD.y)).rgb)*.25/uHi; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.55,1.15,l)*uHi,1.); }`;
const F_FINAL = HEAD + `uniform sampler2D uT,uB1,uB2; uniform float uHi,uNow; uniform vec3 uGrade; uniform vec4 uFlash;
void main(){ vec3 c=texture(uT,uv).rgb/uHi; c+=texture(uB1,uv).rgb/uHi*.42+texture(uB2,uv).rgb/uHi*.5;
 c=c*(1.+c*.12)/(1.+c*.38); c=sqrt(max(c,0.)); c*=uGrade; c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12);
 vec2 d=uv-.5; c*=1.-dot(d,d)*.62; c+=(fract(sin(dot(gl_FragCoord.xy+uNow,vec2(12.98,78.23)))*43758.5)-.5)*.012;
 c=mix(c,uFlash.rgb,uFlash.a); o=vec4(c,1.); }`;
const V_PT = `#version 300 es
in vec4 a; in vec4 c; out vec4 k; void main(){ k=c; gl_Position=vec4(a.x/192.-1.,1.-a.y/108.,0.,1.); gl_PointSize=a.z; }`;
const F_PT = `#version 300 es
precision highp float; in vec4 k; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); o=vec4(k.rgb*k.a*(a*a+smoothstep(.35,.1,d)*.8),1.); }`;

const fr = x => x - Math.floor(x), hh = i => fr(Math.sin(i * 91.7 + 13.1) * 43758.55);
export class Lit {
  constructor(w, h) {
    this.w = w; this.h = h; this.q = 2; this.ok = false; this.slow = 0; this.lastT = 0; this.nF = 0;
    const p = new URLSearchParams(location.search).get('q'); if (p !== null) { this.q = Math.max(0, Math.min(2, +p || 0)); this.fixed = true; }
    this.cv = document.createElement('canvas');
    this.cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.ok = false; });
    this.cv.addEventListener('webglcontextrestored', () => this.init());
    this.init();
  }
  init() {
    try {
      const gl = this.gl = this.gl || this.cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
      if (!gl) return;
      const hf = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
      this.hf = !!hf; this.hi = hf ? 1 : 0.5;
      const prog = (vs, fs) => {
        const P = gl.createProgram();
        for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); }
        gl.bindAttribLocation(P, 0, vs === VS ? 'p' : 'a'); gl.bindAttribLocation(P, 1, 'c'); gl.linkProgram(P);
        if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P));
        const u = {}; for (let i = 0, n = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i < n; i++) { const nm = gl.getActiveUniform(P, i).name; u[nm.replace('[0]', '')] = gl.getUniformLocation(P, nm); }
        return { P, u };
      };
      this.pBack = prog(VS, F_BACK); this.pBlur = prog(VS, F_BLUR); this.pScene = prog(VS, F_SCENE); this.pBright = prog(VS, F_BRIGHT); this.pFinal = prog(VS, F_FINAL); this.pPt = prog(V_PT, F_PT);
      this.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      this.pbuf = gl.createBuffer();
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      this.tex = {}; this.fbo = null; this.size(); this.ok = true;
    } catch (e) { console.warn('빛 엔진을 못 켬:', e.message); this.ok = false; }
  }
  mk(w, h, hf) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (hf && this.hf) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  size() { // 화질: 2 = 4배(1536x864) · 1 = 2배 · 0 = 2배에 반사 없음
    const gl = this.gl, k = [2, 2, 4][this.q], W = this.w * k, H = this.h * k; this.cv.width = W; this.cv.height = H;
    if (this.fbo) for (const o of Object.values(this.fbo)) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); }
    const m = (w, h, hf) => this.mk(Math.round(w), Math.round(h), hf);
    this.fbo = { b0: m(this.w * (this.q ? 2 : 1), this.h * (this.q ? 2 : 1)), b1: m(this.w * (this.q ? 2 : 1), this.h * (this.q ? 2 : 1)), sc: m(W, H, true), h0: m(W / 4, H / 4, true), h1: m(W / 4, H / 4, true), l0: m(W / 12, H / 12, true), l1: m(W / 12, H / 12, true) };
  }
  // 버벅이면 화질을 한 단계씩 낮춤
  watch(now) {
    const d = now - this.lastT; this.lastT = now; if (this.fixed || d <= 0 || d > 0.25) return;
    this.slow = this.slow * 0.98 + d * 0.02; this.nF++;
    if (this.nF > 150 && this.slow > 0.024 && this.q > 0) { this.q--; this.nF = 0; this.slow = 0.016; this.size(); }
  }
  up(name, cv, unit, ver) {
    const gl = this.gl; let t = this.tex[name]; gl.activeTexture(gl.TEXTURE0 + unit);
    if (t && ver && t.ver === ver) { gl.bindTexture(gl.TEXTURE_2D, t); return; } // 안 바뀐 그림은 다시 안 보냄
    if (!t) { t = this.tex[name] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); }
    else { gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, cv); }
    t.ver = ver;
  }
  pass(p, dst, tex, set) {
    const gl = this.gl; gl.useProgram(p.P);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); gl.viewport(0, 0, dst ? dst.w : this.cv.width, dst ? dst.h : this.cv.height);
    let i = 0; for (const n in tex) { if (typeof tex[n] === 'number') gl.uniform1i(p.u[n], tex[n]); else { gl.activeTexture(gl.TEXTURE9 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n].t); gl.uniform1i(p.u[n], 9 + i); i++; } }
    if (set) set(p.u);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.disableVertexAttribArray(1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  render(Ly, M, o) {
    if (!this.ok || this.gl.isContextLost()) return null;
    if (!o.busy) this.watch(o.now); else this.lastT = o.now;
    const gl = this.gl, F = this.fbo, T = { uSky: 0, uFar: 1, uNear: 2, uGround: 3, uSpr: 4, uSh: 5, uRef: 6, uFg: 7, uAir: 8 };
    [Ly.sky, Ly.far, Ly.near, Ly.ground, Ly.spr, Ly.sh, Ly.ref, Ly.fg, Ly.air].forEach((c, i) => this.up('t' + i, c.canvas, i, c.ver));
    this.up('fx', Ly.fx.canvas, 13);
    this.pass(this.pBack, F.b0, { uSky: 0, uFar: 1 }, u => { gl.uniform4fv(u.uFog, M.fog); gl.uniform1f(u.uGY, GROUND.GY); gl.uniform1f(u.uSkyK, M.sky); gl.uniform1f(u.uNow, o.now % 1000); gl.uniform1f(u.uCam, o.cam); gl.uniform1f(u.uAur, M.aur || 0); gl.uniform1f(u.uStar, M.star || 0); });
    if (!this.q) { this.pass(this.pBlur, F.b1, { uT: F.b0 }, u => gl.uniform2f(u.uD, 0.55 / F.b0.w, 0)); this.pass(this.pBlur, F.b0, { uT: F.b1 }, u => gl.uniform2f(u.uD, 0, 0.55 / F.b0.h)); }
    const L = o.lights.slice(0, this.q ? 14 : 8), lp = new Float32Array(56), lc = new Float32Array(42);
    L.forEach((l, i) => { lp.set([l.x, l.y, l.h, l.r], i * 4); lc.set(l.c.map(v => v * v * l.k), i * 3); });
    const ice = new Float32Array(6); o.ice.filter(a => a[1] > -20 && a[0] < 404).slice(0, 3).forEach((a, i) => ice.set(a, i * 2));
    const { uSky, uFar, ...ST } = T;
    this.pass(this.pScene, F.sc, { ...ST, uFx: 13, uBack: F.b0 }, u => {
      gl.uniform1f(u.uNow, o.now % 1000); gl.uniform1f(u.uCam, o.cam); gl.uniform1f(u.uGY, GROUND.GY); gl.uniform1f(u.uPB, GROUND.PB); gl.uniform1f(u.uHi, this.hi);
      gl.uniform1i(u.uN, L.length); gl.uniform4fv(u.uLp, lp); gl.uniform3fv(u.uLc, lc); gl.uniform3fv(u.uAmb, M.amb); gl.uniform3fv(u.uKey, M.key); gl.uniform3fv(u.uDir, M.dir); gl.uniform3fv(u.uRayC, M.rayC);
      gl.uniform4fv(u.uFog, M.fog); gl.uniform4fv(u.uRay, M.ray); gl.uniform2fv(u.uWet, M.wet); gl.uniform2fv(u.uIce, ice); gl.uniform1f(u.uShK, M.shK); gl.uniform1f(u.uEm, M.em || 0); gl.uniform1f(u.uEmG, M.emg || 0);
    });
    this.points(M.part, o, F.sc);
    this.pass(this.pBright, F.h0, { uT: F.sc }, u => { gl.uniform2f(u.uD, 1 / F.sc.w, 1 / F.sc.h); gl.uniform1f(u.uHi, this.hi); });
    const bl = (a, b) => { this.pass(this.pBlur, b, { uT: a }, u => gl.uniform2f(u.uD, 1 / a.w, 0)); this.pass(this.pBlur, a, { uT: b }, u => gl.uniform2f(u.uD, 0, 1 / a.h)); };
    bl(F.h0, F.h1); this.pass(this.pBlur, F.l0, { uT: F.h0 }, u => gl.uniform2f(u.uD, 1 / F.h0.w, 0)); bl(F.l0, F.l1); if (this.q) bl(F.l0, F.l1);
    this.pass(this.pFinal, null, { uT: F.sc, uB1: F.h0, uB2: F.l0 }, u => { gl.uniform1f(u.uHi, this.hi); gl.uniform1f(u.uNow, o.now % 10); gl.uniform3fv(u.uGrade, M.grade); gl.uniform4fv(u.uFlash, o.flash ? [...o.flash[0], o.flash[1]] : [0, 0, 0, 0]); });
    return this.cv;
  }
  // 반딧불(1) · 햇빛 먼지(2) · 불티(3)
  points(kind, o, dst) {
    if (!kind) return;
    const gl = this.gl, n = [0, 26, 46, 40][kind], a = new Float32Array(n * 8), t = o.now, k = dst.w / 384;
    for (let i = 0; i < n; i++) {
      const w = 404, par = 0.7 + hh(i + 5) * 0.6; let x, y, s, c, al;
      if (kind === 1) { x = hh(i) * w - o.cam * par + Math.sin(t * 0.5 + i) * 14; y = 90 + hh(i + 2) * 105 + Math.sin(t * 0.8 + i * 2) * 8; s = 7 + hh(i + 3) * 5; c = [0.75, 1, 0.35]; al = Math.max(0, Math.sin(t * 1.4 + i * 1.7)) * 0.9; }
      else if (kind === 2) { x = hh(i) * w - o.cam * par + t * (6 + hh(i + 1) * 14); y = 60 + hh(i + 2) * 145 + Math.sin(t * 0.6 + i) * 6; s = 3 + hh(i + 3) * 4; c = [1, 0.85, 0.6]; al = 0.28 + 0.15 * Math.sin(t + i); }
      else { const u = fr(t * (0.06 + hh(i + 1) * 0.08) + hh(i)); x = hh(i + 7) * w - o.cam * par + Math.sin(t * 1.3 + i) * 8; y = 206 - u * 190; s = 3 + hh(i + 3) * 3; c = [1, 0.5, 0.15]; al = Math.sin(u * 3.14) * 0.9; }
      x = ((x % w) + w) % w - 10; a.set([x, y, s * k, 0, ...c, al * this.hi], i * 8);
    }
    gl.useProgram(this.pPt.P); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.w, dst.h);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.POINTS, 0, n); gl.disable(gl.BLEND);
  }
}
