/* 화면 합성기 (WebGL2). 미리보기와 내보내기가 같은 코드를 씀 */
(function (G) {
'use strict';
const DC = G.DC;
const VS = `#version 300 es
in vec2 p;uniform mat3 uM;out vec2 v;void main(){v=p;vec3 q=uM*vec3(p,1.);gl_Position=vec4(q.xy,0.,1.);}`;
const HD = `#version 300 es
precision highp float;precision highp int;in vec2 v;out vec4 O;
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
const vec3 LW=vec3(.2126,.7152,.0722);
`;
const LAYER = HD + `
struct Gr{float exposure,bright,contrast,sat,temp,tint,hi,sh,fade,hue;vec3 shT,hiT;};
uniform sampler2D uT;uniform vec4 uCrop;uniform int uRot;uniform bvec2 uFlip;uniform vec2 uTex;uniform float uOp;uniform vec2 uSize;
uniform bool uUseF,uUseA;uniform Gr uF,uA;uniform float uFamt,uSharp,uVig,uGrain,uTime;
uniform bool uCh;uniform vec3 uKey;uniform vec3 uKp;
uniform int uMask;uniform vec4 uMr;uniform float uMrot,uMf;uniform bool uMinv;uniform float uRad,uWipe;
vec3 hue(vec3 c,float a){float s=sin(a),k=cos(a);vec3 w=vec3(.57735);return c*k+cross(w,c)*s+w*dot(w,c)*(1.-k);}
vec3 grade(vec3 c,Gr g){
 c*=exp2(g.exposure*1.4);c+=g.bright*.22;
 c*=vec3(1.+g.temp*.2+g.tint*.06,1.-g.tint*.14,1.-g.temp*.24+g.tint*.06);
 float l=clamp(dot(c,LW),0.,1.);c+=g.sh*.34*l*pow(1.-l,2.)*2.2+g.sh*.05*(1.-l);c+=g.hi*.3*l*l;
 c=(c-.5)*(1.+g.contrast*(g.contrast>0.?.95:.75))+.5;
 l=dot(c,LW);c=mix(vec3(l),c,1.+g.sat);l=clamp(l,0.,1.);
 c+=g.shT*(1.-l)*(1.-l)*1.3+g.hiT*l*l*1.1;
 if(g.hue!=0.)c=hue(c,g.hue*3.14159);
 c=clamp(c,0.,1.);if(g.fade>0.)c=c*(1.-.3*g.fade)+.2*g.fade;
 return c;}
vec2 src(vec2 u){u=uCrop.xy+u*uCrop.zw;if(uFlip.x)u.x=1.-u.x;if(uFlip.y)u.y=1.-u.y;
 if(uRot==1)u=vec2(u.y,1.-u.x);else if(uRot==2)u=1.-u;else if(uRot==3)u=vec2(1.-u.y,u.x);return u;}
vec4 sm(vec2 u){vec4 t=texture(uT,u);return t.a>0.?vec4(t.rgb/t.a,t.a):vec4(0);}
vec2 cc(vec3 c){float y=dot(c,vec3(.299,.587,.114));return vec2((c.b-y)*.565,(c.r-y)*.713);}
float sdHeart(vec2 p){p.y=-p.y+.5;p*=1.05;p.x=abs(p.x);if(p.y+p.x>1.)return length(p-vec2(.25,.75))-.35355;vec2 a=p-vec2(0,1),b=p-.5*max(p.x+p.y,0.);return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y);}
float sdStar(vec2 p){float a=atan(p.x,-p.y)/6.28318*5.;a=abs(fract(a+.5)-.5)*2.;return length(p)-.5*mix(1.,.46,a);}
void main(){
 vec2 u=src(v);vec4 t=sm(u);vec3 c=t.rgb;float a=t.a;
 if(uSharp>0.){vec2 e=uTex*1.2;vec3 b=(sm(u+vec2(e.x,0)).rgb+sm(u-vec2(e.x,0)).rgb+sm(u+vec2(0,e.y)).rgb+sm(u-vec2(0,e.y)).rgb)*.25;c=clamp(c+(c-b)*uSharp*2.2,0.,1.);}
 if(uCh){float d=distance(cc(c),cc(uKey));a*=smoothstep(uKp.x,uKp.x+uKp.y+.001,d);
  if(uKey.g>uKey.r&&uKey.g>uKey.b)c.g=min(c.g,mix(c.g,max(c.r,c.b),uKp.z));else if(uKey.b>uKey.r)c.b=min(c.b,mix(c.b,max(c.r,c.g),uKp.z));else c.r=min(c.r,mix(c.r,max(c.g,c.b),uKp.z));}
 if(uUseA)c=grade(c,uA);
 if(uUseF)c=mix(c,grade(c,uF),uFamt);
 if(uVig!=0.){float q=smoothstep(.35,.85,length(v-.5)*1.15);c=uVig>0.?c*(1.-uVig*q):mix(c,vec3(1),-uVig*q);}
 if(uGrain>0.)c+=(hs(floor(v*uSize)+fract(uTime)*91.)-.5)*uGrain*.22;
 vec2 px=(v-.5)*uSize;
 if(uRad>0.){vec2 h=uSize*.5;float r=uRad*min(h.x,h.y);vec2 q=abs(px)-h+r;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;a*=1.-smoothstep(-.7,.7,d);}
 if(uMask>0){vec2 q=px-uMr.xy*uSize;float s=sin(-uMrot),k=cos(-uMrot);q=mat2(k,s,-s,k)*q;vec2 h=uMr.zw*uSize*.5;float d,f=max(uMf*min(uSize.x,uSize.y)*.35,.8);
  if(uMask==1)d=q.y;else if(uMask==2)d=abs(q.y)-h.y;else if(uMask==3)d=(length(q/h)-1.)*min(h.x,h.y);else if(uMask==4){vec2 w=abs(q)-h;d=max(w.x,w.y);}
  else if(uMask==5)d=sdHeart(q/(2.*h))*min(h.x,h.y)*2.;else d=sdStar(q/(2.*h))*min(h.x,h.y)*2.;
  float m=1.-smoothstep(-f,f,d);a*=uMinv?1.-m:m;}
 if(uWipe<1.)a*=1.-smoothstep(uWipe*1.1-.1,uWipe*1.1,v.x);
 a*=uOp;O=vec4(clamp(c,0.,1.)*a,a);}`;
const COPY = HD + `uniform sampler2D uT;uniform float uOp;void main(){O=texture(uT,v)*uOp;}`;
const GAUSS = HD + `uniform sampler2D uT;uniform vec2 uD;uniform float uS;void main(){vec4 s=vec4(0);float w=0.;for(int i=-10;i<=10;i++){float x=float(i);float g=exp(-x*x/(2.*uS*uS));s+=texture(uT,v+uD*x)*g;w+=g;}O=s/w;}`;
const BLEND = HD + `uniform sampler2D uT,uB;uniform int uMode;uniform float uOp;
float ov(float b,float s){return b<.5?2.*b*s:1.-2.*(1.-b)*(1.-s);}
float sl(float b,float s){return s<.5?b-(1.-2.*s)*b*(1.-b):b+(2.*s-1.)*((b<.25?((16.*b-12.)*b+4.)*b:sqrt(b))-b);}
void main(){vec4 s=texture(uT,v)*uOp,d=texture(uB,v);vec3 c=s.a>0.?s.rgb/s.a:vec3(0),b=d.rgb,r=c;
 if(uMode==1)r=b*c;else if(uMode==2)r=1.-(1.-b)*(1.-c);else if(uMode==3)r=vec3(ov(b.r,c.r),ov(b.g,c.g),ov(b.b,c.b));else if(uMode==4)r=min(b+c,1.);else if(uMode==5)r=min(b,c);else if(uMode==6)r=max(b,c);else if(uMode==7)r=abs(b-c);else if(uMode==8)r=vec3(sl(b.r,c.r),sl(b.g,c.g),sl(b.b,c.b));else if(uMode==9)r=min(b/max(1.-c,.003),1.);
 O=vec4(mix(b,r,s.a),1.);}`;
DC.BLENDS = [['normal', '기본'], ['multiply', '곱하기'], ['screen', '스크린'], ['overlay', '오버레이'], ['add', '더하기'], ['darken', '어둡게'], ['lighten', '밝게'], ['diff', '차이'], ['soft', '부드러운 빛'], ['dodge', '닷지']];
DC.MASKS = [['none', '없음'], ['linear', '반쪽'], ['strip', '띠'], ['circle', '동그라미'], ['rect', '네모'], ['heart', '하트'], ['star', '별']];
const FXH = HD + `uniform sampler2D uT,uBl;uniform vec2 R;uniform float T,A,S,P,uFe,uRr;uniform vec3 C;uniform vec4 uReg;uniform int uShape;uniform bool uInv;
vec3 tex(vec2 u){return texture(uT,clamp(u,.0005,.9995)).rgb;}vec3 blr(vec2 u){return texture(uBl,clamp(u,0.,1.)).rgb;}float lm(vec2 u){return dot(tex(u),LW);}
`;
const FXT = `
void main(){vec3 b=tex(v);float m=1.;if(uShape>0){vec2 q=(v-uReg.xy)*R;float s=sin(-uRr),k=cos(-uRr);q=mat2(k,s,-s,k)*q;vec2 h=uReg.zw*R*.5;float d;if(uShape==1)d=(length(q/h)-1.)*min(h.x,h.y);else{vec2 w=abs(q)-h;d=length(max(w,0.))+min(max(w.x,w.y),0.);}float f=max(uFe*min(h.x,h.y),.8);m=1.-smoothstep(-f,f*.2,d);if(uInv)m=1.-m;}
 O=vec4(m>0.?mix(b,clamp(fx(v),0.,1.),m):b,1.);}`;
const TRH = HD + `const float PI=3.14159265;uniform sampler2D uA,uB;uniform float p,Q;
vec4 a(vec2 u){return texture(uA,u);}vec4 b(vec2 u){return texture(uB,u);}vec4 K(vec3 c){return vec4(c,1.);}float E(float x){return x*x*x*(x*(x*6.-15.)+10.);}
vec2 W(vec2 u){return 1.-abs(1.-mod(u,2.));}float M(float x){return 1.-abs(1.-mod(x,2.));}vec2 M2(vec2 u){return clamp(u,.001,.999);}
vec4 tr(vec2 uv){`;
const hex = DC.hex = (h) => { h = (h || '#000').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const GK = ['exposure', 'bright', 'contrast', 'sat', 'temp', 'tint', 'hi', 'sh', 'fade', 'hue'];

/* 클립의 화면 속 상자 (프로젝트 좌표, 가운데 기준) */
DC.baseSize = (P, c, w, h) => {
  if (c.type === 'video' || c.type === 'image') { const cr = c.crop || { l: 0, t: 0, r: 0, b: 0 }, W = w * (1 - cr.l - cr.r), H = h * (1 - cr.t - cr.b), k = Math.min(P.w / W, P.h / H); return [W * k, H * k]; }
  if (c.type === 'sticker') { const s = Math.min(P.w, P.h) * .34, full = c.full; if (full) return [P.w, P.h]; const k = s / Math.max(Math.min(w, h), Math.max(w, h) * .55); return [w * k, h * k]; }
  return [w, h];
};
DC.geom = (P, c, lt, w, h, an) => {
  const [bw, bh] = DC.baseSize(P, c, w, h), s = DC.val(c, 'scale', lt); an = an || { dx: 0, dy: 0, s: 1, sx: 1, rot: 0 };
  return { cx: P.w * (.5 + DC.val(c, 'x', lt) + an.dx), cy: P.h * (.5 + DC.val(c, 'y', lt) + an.dy), w: bw * s * an.s * an.sx, h: bh * s * an.s, rot: DC.val(c, 'rot', lt) + an.rot };
};

DC.Compositor = class {
  constructor(canvas) {
    this.cv = canvas; const g = this.g = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!g) throw new Error('이 컴퓨터에서 그래픽 가속(WebGL2)을 쓸 수 없음. 브라우저 설정에서 하드웨어 가속을 켤 것');
    this.progs = {}; this.pool = []; this.tex = new Map(); this.k = 1; this.W = 0; this.H = 0; this.lost = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.progs = {}; this.pool = []; this.tex.clear(); this._init(); this.onrestore && this.onrestore(); });
    this._init();
  }
  _init() { const g = this.g; this.maxTex = g.getParameter(g.MAX_TEXTURE_SIZE); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.disable(g.DEPTH_TEST); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); }
  resize(w, h) { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); if (w === this.W && h === this.H) return; this.W = w; this.H = h; this.cv.width = w; this.cv.height = h; for (const f of this.pool) { this.g.deleteTexture(f.t); this.g.deleteFramebuffer(f.f); } this.pool = []; }
  prog(key, fs) {
    let p = this.progs[key]; if (p) return p; const g = this.g, mk = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error('셰이더 오류 [' + key + '] ' + g.getShaderInfoLog(x)); return x; };
    const o = g.createProgram(); g.attachShader(o, mk(g.VERTEX_SHADER, VS)); g.attachShader(o, mk(g.FRAGMENT_SHADER, fs)); g.bindAttribLocation(o, 0, 'p'); g.linkProgram(o);
    p = this.progs[key] = { o, u: {} }; const n = g.getProgramParameter(o, g.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(o, i); p.u[a.name] = g.getUniformLocation(o, a.name); } return p;
  }
  fbo(w = this.W, h = this.H) { const g = this.g; let f = this.pool.find((x) => !x.busy && x.w === w && x.h === h); if (!f) { f = { w, h, t: g.createTexture(), f: g.createFramebuffer() }; g.bindTexture(g.TEXTURE_2D, f.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.bindFramebuffer(g.FRAMEBUFFER, f.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, f.t, 0); this.pool.push(f); } f.busy = true; return f; }
  free(...a) { for (const f of a) if (f) f.busy = false; }
  target(f, clear) { const g = this.g; g.bindFramebuffer(g.FRAMEBUFFER, f ? f.f : null); g.viewport(0, 0, f ? f.w : this.W, f ? f.h : this.H); if (clear) { g.clearColor(...clear); g.clear(g.COLOR_BUFFER_BIT); } }
  bind(p, name, t, unit) { const g = this.g; g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(p.u[name], unit); }
  quad(p, m) { const g = this.g; g.uniformMatrix3fv(p.u.uM, false, m || [2, 0, 0, 0, 2, 0, -1, -1, 1]); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); }
  use(key, fs) { const p = this.prog(key, fs); this.g.useProgram(p.o); return p; }

  /* 텍스처 올리기. ver 가 같으면 다시 올리지 않음 */
  upload(key, src, ver, w, h, mip) {
    const g = this.g; let t = this.tex.get(key);
    if (!t) { t = { t: g.createTexture(), ver: null }; this.tex.set(key, t); g.bindTexture(g.TEXTURE_2D, t.t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); }
    t.used = this.tick; if (t.ver === ver && (!mip || t.mip)) return t;
    g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t.t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (t.ver !== ver) { const s = typeof src === 'function' ? src() : src; if (!s) return t.ver == null ? null : t; g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, s); if (typeof src === 'function' && s.close) s.close(); t.mip = false; }
    if (mip) { g.generateMipmap(g.TEXTURE_2D); t.mip = true; } g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR);
    t.ver = ver; t.w = w; t.h = h; return t;
  }
  gc(max = 48) { if (this.tex.size <= max) return; const a = [...this.tex.entries()].filter(([, t]) => t.used < this.tick - 30).sort((x, y) => x[1].used - y[1].used); for (const [k, t] of a.slice(0, this.tex.size - max)) { this.g.deleteTexture(t.t); this.tex.delete(k); } }

  /* 흐리게: 줄여서 가우시안 → 부드럽게 확대 */
  blur(src, px) {
    const g = this.g; px = Math.max(.01, px * this.k); let d = 1; while (px / d > 4.5 && d < 32) d *= 2;
    let cur = src, own = null; for (let i = 2; i <= d; i *= 2) { const f = this.fbo(Math.max(2, Math.round(this.W / i)), Math.max(2, Math.round(this.H / i))); this.target(f); g.disable(g.BLEND); const p = this.use('copy', COPY); g.uniform1f(p.u.uOp, 1); this.bind(p, 'uT', cur.t, 0); this.quad(p); if (own) this.free(own); cur = own = f; }
    const s = px / d, p = this.prog('gauss', GAUSS); const a = this.fbo(cur.w, cur.h), b = this.fbo(cur.w, cur.h); g.useProgram(p.o); g.disable(g.BLEND); g.uniform1f(p.u.uS, Math.max(.3, s));
    this.target(a); this.bind(p, 'uT', cur.t, 0); g.uniform2f(p.u.uD, 1 / cur.w, 0); this.quad(p); this.target(b); this.bind(p, 'uT', a.t, 0); g.uniform2f(p.u.uD, 0, 1 / cur.h); this.quad(p);
    this.free(a, own); return b;
  }
  copy(src, dst, op = 1, blend = false) { const g = this.g; this.target(dst); if (blend) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); } else g.disable(g.BLEND); const p = this.use('copy', COPY); g.uniform1f(p.u.uOp, op); this.bind(p, 'uT', src.t, 0); this.quad(p); }

  /* 원본 텍스처 한 장을 화면(또는 FBO)에 얹기 */
  layer(dst, P, c, lt, src, gm, an, o = {}) {
    const g = this.g, k = this.k, p = this.use('layer', LAYER), U = p.u;
    this.target(dst); if (o.over) { g.disable(g.BLEND); } else { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); }
    const w = gm.w * k, h = gm.h * k, r = gm.rot * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r), cx = gm.cx * k, cy = gm.cy * k, W = dst ? this.W : this.W, H = this.H;
    const M = [2 * w * cs / W, 2 * w * sn / H, 0, -2 * h * sn / W, 2 * h * cs / H, 0, 2 * (cx - (w * cs - h * sn) / 2) / W - 1, 2 * (cy - (w * sn + h * cs) / 2) / H - 1, 1];
    this.bind(p, 'uT', src.t, 0); const cr = !o.nocrop && c.crop || { l: 0, t: 0, r: 0, b: 0 };
    g.uniform4f(U.uCrop, cr.l, cr.t, 1 - cr.l - cr.r, 1 - cr.t - cr.b); g.uniform1i(U.uRot, src.rot || 0); g.uniform2i(U.uFlip, (c.flipX ? 1 : 0) ^ (src.flip ? 1 : 0), c.flipY ? 1 : 0);
    g.uniform2f(U.uTex, 1 / src.w, 1 / src.h); g.uniform1f(U.uOp, o.op == null ? 1 : o.op); g.uniform2f(U.uSize, w, h); g.uniform1f(U.uTime, lt);
    const ad = c.adj || {}, f = c.filter && DC.F[c.filter.id], setG = (n, v) => { for (const q of GK) g.uniform1f(U[n + '.' + q], v[q] || 0); g.uniform3fv(U[n + '.shT'], v.shT || [0, 0, 0]); g.uniform3fv(U[n + '.hiT'], v.hiT || [0, 0, 0]); };
    const useA = GK.some((q) => ad[q]); g.uniform1i(U.uUseA, useA ? 1 : 0); if (useA) { const v = {}; for (const q of GK) v[q] = (ad[q] || 0) / 100; if (v.fade < 0) v.fade = 0; setG('uA', v); }
    g.uniform1i(U.uUseF, f ? 1 : 0); if (f) { setG('uF', f.g); g.uniform1f(U.uFamt, c.filter.amt == null ? 1 : c.filter.amt); }
    g.uniform1f(U.uSharp, Math.max(0, (ad.sharp || 0) / 100)); g.uniform1f(U.uVig, (ad.vig || 0) / 100); g.uniform1f(U.uGrain, Math.max(0, (ad.grain || 0) / 100));
    const ch = c.chroma; g.uniform1i(U.uCh, ch && ch.on ? 1 : 0); if (ch && ch.on) { g.uniform3fv(U.uKey, hex(ch.color)); g.uniform3f(U.uKp, .02 + ch.sim * .32, ch.smooth * .2, ch.spill); }
    const m = o.nomask ? null : c.mask, mi = m ? DC.MASKS.findIndex((x) => x[0] === m.type) : 0; g.uniform1i(U.uMask, Math.max(0, mi)); if (mi > 0) { g.uniform4f(U.uMr, m.x || 0, m.y || 0, m.w || .7, m.h || .7); g.uniform1f(U.uMrot, (m.rot || 0) * Math.PI / 180); g.uniform1f(U.uMf, m.feather || 0); g.uniform1i(U.uMinv, m.inv ? 1 : 0); }
    g.uniform1f(U.uRad, o.nomask ? 0 : c.radius || 0); g.uniform1f(U.uWipe, an && an.wipe != null ? an.wipe : 1);
    this.quad(p, M);
  }
  /* 클립 하나 그리기 (배경 채우기 포함) */
  clip(dst, P, c, lt, src, o = {}) {
    if (!src) return; const an = DC.animState(c, lt, o.skip), op = DC.clamp(DC.val(c, 'op', lt), 0, 1) * an.op; const gm = DC.geom(P, c, lt, src.dw || src.w, src.dh || src.h, an);
    if (c.bgfill === 'blur' && (c.type === 'video' || c.type === 'image')) { // 남는 자리를 흐린 화면으로 채움
      const f = this.fbo(); this.target(f, [0, 0, 0, 1]); const k = Math.max(P.w / gm.w, P.h / gm.h) * 1.12; this.layer(f, P, c, lt, src, { cx: P.w / 2, cy: P.h / 2, w: Math.max(P.w * 1.12, P.h * 1.12 * gm.w / gm.h), h: Math.max(P.h * 1.12, P.w * 1.12 * gm.h / gm.w), rot: 0 }, null, { nomask: true });
      const b = this.blur(f, 46); this.copy(b, dst, .82 * op, true); this.free(f, b);
    }
    if (an.blur > .5) { const f = this.fbo(); this.target(f, [0, 0, 0, 0]); this.layer(f, P, c, lt, src, gm, an, { op }); const b = this.blur(f, an.blur); this.copy(b, dst, 1, true); this.free(f, b); }
    else this.layer(dst, P, c, lt, src, gm, an, { op });
  }
  effect(src, dst, P, c, lt) {
    const g = this.g, e = DC.FX[c.fx.id]; if (!e) return this.copy(src, dst); const amt = (c.fx.amt == null ? e.amt : c.fx.amt), size = c.fx.size == null ? (e.size == null ? .5 : e.size) : c.fx.size, fade = c.fx.fade ? Math.min(1, lt / Math.max(.001, c.fx.fade), (c.dur - lt) / Math.max(.001, c.fx.fade)) : 1, op = DC.val(c, 'op', lt) * fade;
    const bl = e.blur ? this.blur(src, e.blur * (e.id === 'blur' || e.id === 'focus' ? .06 + amt : 1)) : null;
    const p = this.use('fx_' + e.id, FXH + 'vec3 fx(vec2 uv){' + e.glsl + '}' + FXT), U = p.u; this.target(dst); g.disable(g.BLEND);
    this.bind(p, 'uT', src.t, 0); if (bl && U.uBl) this.bind(p, 'uBl', bl.t, 1);
    if (U.R) g.uniform2f(U.R, this.W / this.k, this.H / this.k); g.uniform1f(U.T, lt); g.uniform1f(U.A, (e.id === 'blur' || e.id === 'focus' ? 1 : amt) * (e.region ? 1 : op)); g.uniform1f(U.S, size); g.uniform1f(U.P, lt / c.dur); if (U.C) g.uniform3fv(U.C, hex(c.fx.color || e.color));
    const reg = c.fx.region == null ? !!e.region : c.fx.region; g.uniform1i(U.uShape, reg ? (c.fx.shape === 'rect' ? 2 : 1) : 0); g.uniform4f(U.uReg, .5 + DC.val(c, 'x', lt), .5 + DC.val(c, 'y', lt), DC.val(c, 'rw', lt) * DC.val(c, 'scale', lt), DC.val(c, 'rh', lt) * DC.val(c, 'scale', lt)); g.uniform1f(U.uRr, DC.val(c, 'rot', lt) * Math.PI / 180); g.uniform1f(U.uFe, c.fx.feather == null ? (e.feather == null ? .06 : e.feather) : c.fx.feather); g.uniform1i(U.uInv, (c.fx.inv == null ? e.inv : c.fx.inv) ? 1 : 0);
    this.quad(p); this.free(bl);
    if (e.region && op < .999) { this.copy(src, dst, 1 - op, true); }
  }
  transition(id, A, B, p, dst) { const g = this.g, t = DC.TR[id] || DC.TR.fade, q = this.use('tr_' + t.id, TRH + t.glsl + '}void main(){O=tr(v);}'); this.target(dst); g.disable(g.BLEND); this.bind(q, 'uA', A.t, 0); this.bind(q, 'uB', B.t, 1); g.uniform1f(q.u.p, DC.clamp(p, 0, 1)); g.uniform1f(q.u.Q, this.W / this.H); this.quad(q); }

  /* 한 장면 전체. get(clip, lt) → 텍스처 원본 */
  render(P, ops, get) {
    const g = this.g; if (this.lost) return; this.tick = (this.tick || 0) + 1; this.k = this.W / P.w; let acc = this.fbo(); this.target(acc, [...hex(P.bg), 1]);
    for (const o of ops) {
      if (o.k === 'fx') { const n = this.fbo(); this.effect(acc, n, P, o.c, o.lt); this.free(acc); acc = n; }
      else if (o.k === 'trans') {
        const A = this.fbo(), B = this.fbo(); this.target(A, [0, 0, 0, 0]); this.target(B, [0, 0, 0, 0]);
        this.clip(A, P, o.a, o.lta, get(o.a, o.lta), { skip: 'out' }); this.clip(B, P, o.b, o.ltb, get(o.b, o.ltb), { skip: 'in' });
        const X = this.fbo(); this.transition(o.id, A, B, o.p, X); this.copy(X, acc, 1, true); this.free(A, B, X);
      } else if (o.c.blend && o.c.blend !== 'normal') {
        const L = this.fbo(); this.target(L, [0, 0, 0, 0]); this.clip(L, P, o.c, o.lt, get(o.c, o.lt)); const n = this.fbo(); this.target(n); g.disable(g.BLEND); const p = this.use('blend', BLEND); this.bind(p, 'uT', L.t, 0); this.bind(p, 'uB', acc.t, 1); g.uniform1i(p.u.uMode, DC.BLENDS.findIndex((x) => x[0] === o.c.blend)); g.uniform1f(p.u.uOp, 1); this.quad(p); this.free(L, acc); acc = n;
      } else this.clip(acc, P, o.c, o.lt, get(o.c, o.lt));
    }
    this.target(null, [0, 0, 0, 1]); g.disable(g.BLEND); const p = this.use('copy', COPY); g.uniform1f(p.u.uOp, 1); this.bind(p, 'uT', acc.t, 0); this.quad(p, [2, 0, 0, 0, -2, 0, -1, 1, 1]); this.free(acc); this.gc();
  }
};
})(globalThis);
