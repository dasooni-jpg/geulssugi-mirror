/* 필터·효과·전환·움직임·글자 꾸미기 목록 */
(function (G) {
'use strict';
const DC = G.DC;

/* ── 필터: grade 값(-1~1) ── */
DC.FILTERS = [
  { id: 'clear', name: '또렷', g: { contrast: .16, sat: .16, sh: .1, exposure: .04 } },
  { id: 'fresh', name: '싱그러움', g: { sat: .2, temp: -.08, tint: -.12, exposure: .1, sh: .2 } },
  { id: 'sunny', name: '햇살', g: { temp: .28, exposure: .12, sat: .12, hiT: [.05, .03, -.03] } },
  { id: 'cream', name: '크림', g: { contrast: -.14, exposure: .14, fade: .22, temp: .1, sat: -.12 } },
  { id: 'peach', name: '복숭아', g: { temp: .14, tint: .16, exposure: .1, fade: .12, hiT: [.05, 0, .01] } },
  { id: 'food', name: '맛있게', g: { temp: .2, sat: .3, contrast: .12, exposure: .06 } },
  { id: 'cinema', name: '영화', g: { contrast: .2, sat: -.06, shT: [-.05, .01, .07], hiT: [.07, .03, -.05] } },
  { id: 'teal', name: '청록 영화', g: { contrast: .24, sat: .04, shT: [-.09, .03, .09], hiT: [.1, .03, -.07], fade: .06 } },
  { id: 'night', name: '깊은 밤', g: { exposure: -.24, temp: -.32, contrast: .16, sat: -.12, shT: [-.03, 0, .08] } },
  { id: 'dawn', name: '새벽', g: { temp: -.24, tint: .1, fade: .18, exposure: .02, shT: [.02, 0, .08] } },
  { id: 'sunset', name: '노을', g: { temp: .36, tint: .16, contrast: .1, sat: .16, shT: [.05, -.02, .06], hiT: [.09, .02, -.08] } },
  { id: 'forest', name: '숲', g: { tint: -.2, sat: -.04, contrast: .12, shT: [-.03, .04, 0], exposure: -.04 } },
  { id: 'ocean', name: '바다', g: { temp: -.22, sat: .2, hiT: [-.04, .03, .05], contrast: .08 } },
  { id: 'film', name: '필름', g: { fade: .2, contrast: .1, sat: -.14, shT: [0, .03, .03], hiT: [.05, .03, -.02] } },
  { id: 'retro', name: '레트로', g: { fade: .3, temp: .22, sat: -.2, shT: [.06, 0, .05], hiT: [.05, .04, -.06] } },
  { id: 'polar', name: '즉석 사진', g: { fade: .24, exposure: .12, contrast: -.05, shT: [0, .02, .06], hiT: [.05, .04, 0], sat: -.05 } },
  { id: 'dusty', name: '먼지 쌓인', g: { fade: .34, sat: -.4, contrast: -.05, temp: .08 } },
  { id: 'vivid', name: '생생', g: { sat: .5, contrast: .18 } },
  { id: 'neon', name: '네온', g: { sat: .36, contrast: .26, shT: [.05, -.04, .13], hiT: [.03, -.02, .06] } },
  { id: 'matte', name: '무광', g: { contrast: -.2, fade: .26, sat: -.1 } },
  { id: 'mono', name: '흑백', g: { sat: -1, contrast: .1 } },
  { id: 'noir', name: '진한 흑백', g: { sat: -1, contrast: .5, exposure: -.04 } },
  { id: 'softmono', name: '부드러운 흑백', g: { sat: -1, contrast: -.12, fade: .24 } },
  { id: 'sepia', name: '갈색 사진', g: { sat: -.92, shT: [.07, .02, -.05], hiT: [.09, .04, -.09], fade: .1 } },
  { id: 'bluep', name: '파란 인화', g: { sat: -.95, shT: [-.09, -.01, .15], hiT: [-.05, .02, .07], contrast: .15 } },
];

/* ── 효과: glsl 은 vec3 fx(vec2 uv). T=시간 A=세기(0~1) S=크기(0~1) R=화면 크기 P=클립 진행도, tex()=아래 화면, blr()=흐린 화면 ── */
DC.EFFECTS = [
  { id: 'mosaic', name: '모자이크', cat: '가리기·강조', region: 1, amt: .5, tip: '얼굴·이름표 가리기', glsl: `float n=mix(110.,9.,sqrt(A));vec2 g=vec2(n*R.x/R.y,n);return tex((floor(uv*g)+.5)/g);` },
  { id: 'blur', name: '흐리게', cat: '가리기·강조', region: 1, amt: .6, blur: 70, glsl: `return blr(uv);` },
  { id: 'cover', name: '색으로 덮기', cat: '가리기·강조', region: 1, amt: 1, color: '#111111', glsl: `return mix(tex(uv),C,A);` },
  { id: 'spot', name: '스포트라이트', cat: '가리기·강조', region: 1, inv: 1, amt: .7, feather: .25, glsl: `return tex(uv)*(1.-A*.92);` },
  { id: 'lens', name: '돋보기', cat: '가리기·강조', region: 1, amt: .5, glsl: `vec2 c=uReg.xy;return tex(c+(uv-c)/(1.+A*2.5));` },
  { id: 'focus', name: '주변 흐리게', cat: '가리기·강조', region: 1, inv: 1, amt: .5, blur: 40, feather: .35, glsl: `return blr(uv);` },
  { id: 'bars', name: '영화 막대', cat: '화면', amt: .4, glsl: `float h=A*.3;float y=abs(uv.y-.5);return y>.5-h?vec3(0):tex(uv);` },
  { id: 'vignette', name: '비네트', cat: '화면', amt: .6, glsl: `vec2 q=(uv-.5)*vec2(R.x/R.y,1.)*1.1;return tex(uv)*(1.-A*smoothstep(.25,.95,length(q)));` },
  { id: 'progress', name: '진행 막대', cat: '화면', amt: 1, size: .25, color: '#ff6a3d', glsl: `float h=.006+S*.05;if(uv.y>1.-h)return uv.x<P?C:mix(tex(uv),vec3(0),.55);return tex(uv);` },
  { id: 'glow', name: '뽀얀 빛', cat: '화면', amt: .5, blur: 36, glsl: `vec3 c=tex(uv),b=blr(uv);return 1.-(1.-c)*(1.-b*A*.75);` },
  { id: 'dream', name: '꿈속', cat: '화면', amt: .6, blur: 28, glsl: `vec3 b=blr(uv),c=tex(uv);float d=length(uv-.5);c=mix(c,b,A*smoothstep(.15,.6,d));return mix(c,c*vec3(1.05,.98,1.1)+.06,A);` },
  { id: 'shake', name: '흔들림', cat: '움직임', amt: .4, size: .5, glsl: `float f=mix(5.,24.,S);vec2 o=vec2(ns(vec2(T*f,1.))-.5,ns(vec2(3.,T*f))-.5)*A*.09;return tex((uv-.5)*(1.-A*.09)+.5+o);` },
  { id: 'pulse', name: '두근두근', cat: '움직임', amt: .5, size: .5, glsl: `float b=pow(1.-fract(T*mix(.8,3.5,S)),3.);return tex((uv-.5)/(1.+b*A*.28)+.5);` },
  { id: 'zoomblur', name: '줌 블러', cat: '움직임', amt: .5, glsl: `vec3 s=vec3(0);for(int i=0;i<18;i++){float k=1.-A*.3*(float(i)+hs(uv*R))/18.;s+=tex((uv-.5)*k+.5);}return s/18.;` },
  { id: 'wave', name: '물결', cat: '움직임', amt: .4, size: .4, glsl: `float f=mix(5.,40.,S);return tex(uv+vec2(sin(uv.y*f+T*3.),cos(uv.x*f+T*2.6))*A*.035);` },
  { id: 'flash', name: '번쩍', cat: '움직임', amt: .7, size: .4, glsl: `float b=pow(1.-fract(T*mix(.6,5.,S)),6.);return mix(tex(uv),vec3(1),b*A);` },
  { id: 'fisheye', name: '볼록 거울', cat: '움직임', amt: .5, glsl: `vec2 p=(uv-.5)*2.;float r=length(p);return tex(p*mix(1.,pow(r+.0001,A)*.85+.0,1.)*.5+.5);` },
  { id: 'glitch', name: '글리치', cat: '화면 깨짐', amt: .5, glsl: `float t=floor(T*14.);float g=step(.55,hs(vec2(t,7.)));float l=floor(uv.y*mix(8.,40.,hs(vec2(t,2.))));float o=(hs(vec2(l,t))-.5)*step(.72,hs(vec2(t,l+3.)))*A*.3*g;vec2 u=uv+vec2(o,0);float s=A*.018*(.4+g);return vec3(tex(u+vec2(s,0)).r,tex(u).g,tex(u-vec2(s,0)).b);` },
  { id: 'rgb', name: '색 번짐', cat: '화면 깨짐', amt: .4, glsl: `vec2 o=(uv-.5)*A*.07;return vec3(tex(uv+o).r,tex(uv).g,tex(uv-o).b);` },
  { id: 'vhs', name: '비디오테이프', cat: '화면 깨짐', amt: .6, glsl: `float w=sin(uv.y*9.+T*2.)*.0015+(ns(vec2(uv.y*60.,T*12.))-.5)*.008;float tr=smoothstep(.03,.0,abs(fract(uv.y+T*.09)-.5));vec2 u=uv+vec2((w+tr*.03*(hs(vec2(floor(uv.y*200.),T))-.5))*A*1.6,0);vec3 c=vec3(tex(u+vec2(.005*A,0)).r,tex(u).g,tex(u-vec2(.006*A,0)).b);c*=1.-A*.16*(.5+.5*sin(uv.y*R.y*1.6));c+=(hs(uv*R+T*60.)-.5)*.16*A+tr*.08*A;return mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.04,1.,1.06),A*.25);` },
  { id: 'crt', name: '브라운관', cat: '화면 깨짐', amt: .6, glsl: `vec2 p=(uv-.5)*2.;p*=1.+dot(p.yx,p.yx)*A*.07;vec2 u=p*.5+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0);vec3 c=tex(u);float s=sin(u.y*R.y*1.1)*.5+.5;c*=1.-A*.32*s;vec3 m=mod(floor(uv.x*R.x),3.)==0.?vec3(1.15,.9,.9):mod(floor(uv.x*R.x),3.)==1.?vec3(.9,1.15,.9):vec3(.9,.9,1.15);return c*mix(vec3(1),m,A*.7)*(1.+A*.25);` },
  { id: 'pixel', name: '옛날 게임기', cat: '화면 깨짐', amt: .4, glsl: `float n=mix(260.,46.,A);vec2 g=vec2(n*R.x/R.y,n);vec3 c=tex((floor(uv*g)+.5)/g);float d=(hs(floor(uv*g))-.5)*.12;return floor((c+d)*6.+.5)/6.;` },
  { id: 'oldfilm', name: '옛날 영화', cat: '화면 깨짐', amt: .7, glsl: `float t=floor(T*14.);vec2 u=uv+vec2(hs(vec2(t,1.))-.5,hs(vec2(t,2.))-.5)*.006*A;vec3 c=tex(u);float l=dot(c,vec3(.3,.59,.11));c=mix(c,l*vec3(1.08,.95,.74)+vec3(.04,.02,0),A);c*=1.+(hs(vec2(t,5.))-.5)*.22*A;for(int i=0;i<3;i++){float x=hs(vec2(t,float(i)+9.));if(hs(vec2(t,float(i)+20.))>.6)c+=smoothstep(.0016,.0,abs(uv.x-x))*.45*A;}c+=(hs(uv*R+t)-.5)*.2*A;vec2 q=uv-.5;return c*(1.-A*.9*smoothstep(.3,.85,length(q)));` },
  { id: 'comic', name: '만화', cat: '그림처럼', amt: .7, glsl: `vec2 e=1.6/R;float a=lm(uv+e*vec2(-1,-1)),b=lm(uv+e*vec2(0,-1)),c=lm(uv+e*vec2(1,-1)),d=lm(uv+e*vec2(-1,0)),f=lm(uv+e*vec2(1,0)),g=lm(uv+e*vec2(-1,1)),h=lm(uv+e*vec2(0,1)),i=lm(uv+e*vec2(1,1));float s=length(vec2(-a-2.*d-g+c+2.*f+i,-a-2.*b-c+g+2.*h+i));vec3 k=tex(uv);vec3 p=floor(k*5.+.5)/5.;p=mix(vec3(dot(p,vec3(.33))),p,1.35);return mix(k,p*(1.-smoothstep(.25,.7,s)),A);` },
  { id: 'sketch', name: '연필 스케치', cat: '그림처럼', amt: .9, blur: 10, glsl: `vec3 c=tex(uv),b=blr(uv);float l=dot(c,vec3(.33)),m=dot(b,vec3(.33));float d=clamp(l/(m+.02),0.,1.);d=pow(d,5.);d*=.9+.1*hs(floor(uv*R/1.5));return mix(c,vec3(d)*vec3(1.,.99,.96),A);` },
  { id: 'half', name: '신문 망점', cat: '그림처럼', amt: .6, size: .3, glsl: `float n=mix(150.,40.,S);vec2 p=uv*vec2(R.x/R.y,1.)*n;p=mat2(.7,-.7,.7,.7)*p;vec2 g=fract(p)-.5;float l=lm(uv);float d=smoothstep(.0,.12,length(g)-sqrt(1.-l)*.62);vec3 c=tex(uv);return mix(c,mix(c*.25,vec3(1.,.98,.93),d),A);` },
  { id: 'mirror', name: '거울', cat: '그림처럼', amt: 1, glsl: `vec2 u=uv;if(u.x>.5)u.x=1.-u.x;return tex(u);` },
  { id: 'kaleido', name: '만화경', cat: '그림처럼', amt: .5, glsl: `vec2 p=(uv-.5)*vec2(R.x/R.y,1.);float r=length(p),a=atan(p.y,p.x)+T*.15;float n=floor(mix(4.,14.,A));float s=6.28318/n;a=abs(mod(a,s)-s*.5);return tex(abs(fract(vec2(cos(a),sin(a))*r*.9+.5)*2.-1.)*.98+.01);` },
  { id: 'split3', name: '세 칸 나누기', cat: '그림처럼', amt: 1, glsl: `vec2 u=uv;u.y=fract(uv.y*3.);u.y=u.y/3.+.333;vec3 c=tex(u);float l=min(fract(uv.y*3.),1.-fract(uv.y*3.));return c*step(.012,l+step(uv.y,.02)+step(.98,uv.y));` },
  { id: 'snow', name: '눈', cat: '날씨·반짝임', amt: .6, size: .4, glsl: `vec3 c=tex(uv);float s=0.;for(int i=1;i<7;i++){float f=float(i);vec2 p=uv*vec2(R.x/R.y,1.)*(3.+f*2.2);p.y-=T*(.7+.16*f);p.x+=sin(T*.5+f*2.+p.y*.5)*.3;vec2 g=floor(p);vec2 q=fract(p)-.5;vec2 o=vec2(hs(g+f),hs(g+f*3.1))-.5;float r=mix(.03,.1,S)*(.5+hs(g+f*7.));s+=smoothstep(r,r*.2,length(q-o*.7))*step(1.-A*.8,hs(g+f*5.3));}return mix(c,vec3(1),clamp(s,0.,1.)*.92);` },
  { id: 'rain', name: '비', cat: '날씨·반짝임', amt: .6, glsl: `vec3 c=tex(uv)*(1.-A*.2)*vec3(.95,.98,1.05);float s=0.;for(int i=1;i<5;i++){float f=float(i);vec2 p=uv*vec2(R.x/R.y,1.)*vec2(18.+f*13.,2.+f*.7);p.x+=p.y*.35;p.y-=T*(6.5+f);vec2 g=floor(p);vec2 q=fract(p);float x=hs(g+f);s+=step(1.-A*.5,hs(g+f*4.))*smoothstep(.07,.0,abs(q.x-x))*smoothstep(.0,.6,q.y)*smoothstep(1.,.6,q.y)*.35;}return c+s*vec3(.75,.85,1.);` },
  { id: 'petal', name: '꽃잎', cat: '날씨·반짝임', amt: .5, size: .4, glsl: `vec3 c=tex(uv);for(int i=1;i<6;i++){float f=float(i);vec2 p=uv*vec2(R.x/R.y,1.)*(2.4+f*1.5);p.y-=T*(.35+.09*f);p.x+=T*.18+sin(T*.7+f)*.25;vec2 g=floor(p);vec2 q=fract(p)-.5-(vec2(hs(g+f),hs(g+f*2.7))-.5)*.6;float a=T*(1.+hs(g))+hs(g*3.)*6.28;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;q.y*=1.6+.8*sin(a*1.3);float r=mix(.05,.14,S);float d=length(q)-r*(1.-.35*smoothstep(-.02,.1,q.x));float m=smoothstep(.012,-.012,d)*step(1.-A*.8,hs(g+f*9.));c=mix(c,mix(vec3(1.,.72,.8),vec3(1.,.9,.93),hs(g+f*2.)),m*.93);}return c;` },
  { id: 'confetti', name: '색종이', cat: '날씨·반짝임', amt: .6, size: .4, glsl: `vec3 c=tex(uv);for(int i=1;i<7;i++){float f=float(i);vec2 p=uv*vec2(R.x/R.y,1.)*(3.+f*1.6);p.y-=T*(.8+.13*f);p.x+=sin(T+f*2.)*.15;vec2 g=floor(p);vec2 q=fract(p)-.5-(vec2(hs(g+f),hs(g+f*2.7))-.5)*.6;float a=T*(2.+3.*hs(g))+hs(g)*6.28;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;q.y/=.25+.75*abs(cos(a*1.7));float r=mix(.05,.13,S);float m=smoothstep(.01,-.01,max(abs(q.x)-r,abs(q.y)-r*.55))*step(1.-A*.8,hs(g+f*9.));float h=hs(g+f*4.);vec3 k=h<.2?vec3(1.,.35,.3):h<.4?vec3(1.,.78,.2):h<.6?vec3(.25,.75,.5):h<.8?vec3(.25,.6,1.):vec3(.95,.5,.8);c=mix(c,k*(.75+.35*abs(cos(a*1.7))),m);}return c;` },
  { id: 'sparkle', name: '반짝반짝', cat: '날씨·반짝임', amt: .6, size: .4, glsl: `vec3 c=tex(uv);for(int i=1;i<4;i++){float f=float(i);vec2 p=uv*vec2(R.x/R.y,1.)*(4.+f*2.);vec2 g=floor(p);vec2 q=fract(p)-.5-(vec2(hs(g+f),hs(g+f*2.7))-.5)*.6;float tw=pow(max(0.,sin(T*2.5+hs(g+f)*20.)),6.)*step(1.-A*.6,hs(g+f*5.));float r=mix(.05,.16,S)*tw+.0001;float s=smoothstep(1.,0.,length(q)/r)+.7*smoothstep(r*3.,0.,abs(q.x))*smoothstep(r*.16,0.,abs(q.y))+.7*smoothstep(r*3.,0.,abs(q.y))*smoothstep(r*.16,0.,abs(q.x));c+=s*tw*vec3(1.,.95,.75);}return c;` },
  { id: 'leak', name: '빛샘', cat: '날씨·반짝임', amt: .6, glsl: `vec3 c=tex(uv);float a=ns(uv*1.6+vec2(T*.25,T*.13)),b=ns(uv*1.3-vec2(T*.2,-T*.17)+5.);vec3 l=vec3(1.,.45,.15)*smoothstep(.45,1.,a+uv.x*.35)+vec3(1.,.2,.35)*smoothstep(.55,1.,b+(1.-uv.x)*.3);return 1.-(1.-c)*(1.-clamp(l*A,0.,1.));` },
  { id: 'bokeh', name: '빛망울', cat: '날씨·반짝임', amt: .5, size: .5, glsl: `vec3 c=tex(uv);for(int i=1;i<5;i++){float f=float(i);vec2 p=uv*vec2(R.x/R.y,1.)*(1.6+f*.8);p+=vec2(T*.05*f,-T*.07);vec2 g=floor(p);vec2 q=fract(p)-.5-(vec2(hs(g+f),hs(g+f*2.7))-.5)*.5;float r=mix(.08,.26,S)*(.6+.5*hs(g+f*3.));float d=length(q);float m=smoothstep(r,r*.92,d)*(.55+.45*smoothstep(r*.6,r,d))*step(1.-A*.8,hs(g+f*8.))*(.5+.5*sin(T*.8+hs(g)*9.));c+=m*.32*mix(vec3(1.,.75,.4),vec3(.6,.8,1.),hs(g+f));}return c;` },
];

/* ── 전환: vec4 tr(vec2 uv), a()=앞 장면 b()=뒤 장면, p=진행도, Q=가로세로비 ── */
DC.TRANS = [
  { id: 'fade', name: '겹쳐 바뀜', cat: '기본', glsl: `return mix(a(uv),b(uv),p);` },
  { id: 'black', name: '검게', cat: '기본', glsl: `return p<.5?mix(a(uv),K(vec3(0)),p*2.):mix(K(vec3(0)),b(uv),p*2.-1.);` },
  { id: 'white', name: '하얗게', cat: '기본', glsl: `return p<.5?mix(a(uv),K(vec3(1)),p*2.):mix(K(vec3(1)),b(uv),p*2.-1.);` },
  { id: 'blur', name: '흐려지며', cat: '기본', glsl: `float r=sin(p*PI)*.035;vec4 s=vec4(0);for(int i=0;i<20;i++){float t=float(i)*2.4,q=sqrt((float(i)+.5)/20.)*r;vec2 o=vec2(cos(t)/Q,sin(t))*q;s+=mix(a(uv+o),b(uv+o),smoothstep(.3,.7,p));}return s/20.;` },
  { id: 'pushl', name: '왼쪽으로 밀기', cat: '밀기', glsl: `float e=E(p);vec2 u=uv+vec2(e,0);return u.x<1.?a(u):b(u-vec2(1,0));` },
  { id: 'pushr', name: '오른쪽으로 밀기', cat: '밀기', glsl: `float e=E(p);vec2 u=uv-vec2(e,0);return u.x>0.?a(u):b(u+vec2(1,0));` },
  { id: 'pushu', name: '위로 밀기', cat: '밀기', glsl: `float e=E(p);vec2 u=uv+vec2(0,e);return u.y<1.?a(u):b(u-vec2(0,1));` },
  { id: 'cover', name: '덮으며 들어오기', cat: '밀기', glsl: `float e=E(p);vec2 u=uv-vec2(1.-e,0);if(u.x>=0.)return b(u);vec4 c=a(uv+vec2(e*.3,0));c.rgb*=1.-.45*e-.25*smoothstep(-.08,0.,u.x);return c;` },
  { id: 'whip', name: '휙 넘기기', cat: '밀기', glsl: `float e=E(p),v=sin(p*PI)*.16;vec4 s=vec4(0);for(int i=0;i<16;i++){float x=uv.x+e*2.+(float(i)/15.-.5)*v;x=mod(x,2.);s+=e*2.+uv.x<1.?a(vec2(M(x),uv.y)):x<1.&&e>.5?b(vec2(M(x),uv.y)):e<.5?a(vec2(M(x),uv.y)):b(vec2(M(x),uv.y));}return s/16.;` },
  { id: 'wipel', name: '닦아 내기', cat: '모양', glsl: `return mix(b(uv),a(uv),smoothstep(-.03,.03,uv.x-(1.06*p-.03)));` },
  { id: 'diag', name: '비스듬히', cat: '모양', glsl: `float d=(uv.x*Q+uv.y)/(Q+1.);return mix(b(uv),a(uv),smoothstep(-.01,.01,d-(1.02*p-.01)));` },
  { id: 'circle', name: '동그라미 열기', cat: '모양', glsl: `vec2 q=(uv-.5)*vec2(Q,1.);float r=E(p)*length(vec2(Q,1.))*.52;return mix(b(uv),a(uv),smoothstep(-.006,.006,length(q)-r));` },
  { id: 'heart', name: '하트 열기', cat: '모양', glsl: `vec2 q=(uv-vec2(.5,.47))*vec2(Q,-1.)/(.001+pow(p,1.7)*2.6);q.y+=.25;q.x=abs(q.x);float d=q.x+q.y>1.?length(q-vec2(.25,.75))-.3535:sqrt(min(dot(q-vec2(0,1),q-vec2(0,1)),dot(q-.5*max(q.x+q.y,0.),q-.5*max(q.x+q.y,0.))))*sign(q.x-q.y);return mix(b(uv),a(uv),smoothstep(-.01,.01,d));` },
  { id: 'star', name: '별 열기', cat: '모양', glsl: `vec2 q=(uv-.5)*vec2(Q,-1.);float n=atan(q.x,q.y)/6.28318*5.;n=abs(fract(n+.5)-.5)*2.;float r=pow(p,1.6)*2.9*mix(1.,.45,n);return mix(b(uv),a(uv),smoothstep(-.008,.008,length(q)-r));` },
  { id: 'clock', name: '시계 방향', cat: '모양', glsl: `vec2 q=(uv-.5)*vec2(Q,-1.);float n=fract(atan(q.x,q.y)/6.28318+1.);return mix(b(uv),a(uv),smoothstep(-.004,.004,n-p*1.01));` },
  { id: 'blinds', name: '블라인드', cat: '모양', glsl: `float n=fract(uv.x*10.);return n<E(p)?b(uv):a(uv);` },
  { id: 'check', name: '바둑판', cat: '모양', glsl: `vec2 g=floor(uv*vec2(floor(8.*Q+.5),8.));float d=(g.x/(8.*Q)+g.y/8.)*.5;float q=clamp((p*1.6-d*.9)/.6,0.,1.);vec2 f=abs(fract(uv*vec2(floor(8.*Q+.5),8.))-.5);return max(f.x,f.y)<q*.501?b(uv):a(uv);` },
  { id: 'doors', name: '문 열기', cat: '모양', glsl: `float e=E(p)*.5;float x=uv.x<.5?uv.x+e:uv.x-e;if((uv.x<.5&&x<.5)||(uv.x>=.5&&x>=.5))return a(vec2(x,uv.y));vec4 c=b((uv-.5)*(1.12-.12*p*1.)+.5);return c;` },
  { id: 'zoomin', name: '빨려 들어가기', cat: '줌', glsl: `float v=sin(p*PI)*.22;vec4 s=vec4(0);for(int i=0;i<14;i++){float k=1.-v*float(i)/14.;vec2 q=(uv-.5)*k;s+=mix(a(q*(1.-.55*p)+.5),b(q*(1.6-.6*p)+.5),smoothstep(.35,.65,p));}return s/14.;` },
  { id: 'zoomout', name: '뒤로 빠지기', cat: '줌', glsl: `float v=sin(p*PI)*.22;vec4 s=vec4(0);for(int i=0;i<14;i++){float k=1.-v*float(i)/14.;vec2 q=(uv-.5)*k;s+=mix(a(W(q*(1.+.7*p)+.5)),b(q*(.45+.55*p)+.5),smoothstep(.35,.65,p));}return s/14.;` },
  { id: 'spin', name: '빙글', cat: '줌', glsl: `float an=(p<.5?p*p*2.:-(1.-p)*(1.-p)*2.)*3.,v=sin(p*PI)*.35;vec4 s=vec4(0);for(int i=0;i<14;i++){float t=an+v*(float(i)/14.-.5);vec2 q=(uv-.5)*vec2(Q,1.);q=mat2(cos(t),-sin(t),sin(t),cos(t))*q/vec2(Q,1.);q*=1.-.3*sin(p*PI);s+=p<.5?a(W(q+.5)):b(W(q+.5));}return s/14.;` },
  { id: 'cube', name: '상자 돌리기', cat: '줌', glsl: `float e=E(p),x=uv.x+e;bool f=x<1.;float u=f?x:x-1.;float w=f?1.-e:e;float edge=f?1.-e:1.-e;float k=f?(1.-uv.x/max(1.-e,.001)):((uv.x-(1.-e))/max(e,.001));float d=1.+(f?k*e:k*(1.-e))*.45;float y=(uv.y-.5)*d+.5;float ux=f?uv.x/max(1.-e,.001):(uv.x-(1.-e))/max(e,.001);if(y<0.||y>1.)return K(vec3(.02));vec4 c=f?a(vec2(ux,y)):b(vec2(ux,y));c.rgb*=1.-.5*(f?e:1.-e);return c;` },
  { id: 'glitch', name: '글리치', cat: '특수', glsl: `float t=floor(p*14.),g=sin(p*PI);float l=floor(uv.y*mix(6.,40.,hs(vec2(t,1.))));float o=(hs(vec2(l,t))-.5)*g*.35*step(.45,hs(vec2(t,l+4.)));vec2 u=M2(uv+vec2(o,0));float s=.02*g;bool f=hs(vec2(t,l*.5))<smoothstep(.2,.8,p);vec4 c=f?b(u):a(u);c.r=(f?b(M2(u+vec2(s,0))):a(M2(u+vec2(s,0)))).r;c.b=(f?b(M2(u-vec2(s,0))):a(M2(u-vec2(s,0)))).b;return c;` },
  { id: 'pixel', name: '모자이크', cat: '특수', glsl: `float n=mix(200.,14.,sin(p*PI));vec2 g=vec2(n*Q,n);vec2 u=sin(p*PI)<.02?uv:(floor(uv*g)+.5)/g;return mix(a(u),b(u),smoothstep(.4,.6,p));` },
  { id: 'ripple', name: '물결', cat: '특수', glsl: `vec2 d=(uv-.5)*vec2(Q,1.);float r=length(d);vec2 o=normalize(d+.0001)*sin(r*34.-p*22.)*.03*sin(p*PI);return mix(a(M2(uv+o)),b(M2(uv+o)),smoothstep(.25,.75,p));` },
  { id: 'burn', name: '타들어 가기', cat: '특수', glsl: `float n=ns(uv*vec2(Q,1.)*5.)*.65+ns(uv*vec2(Q,1.)*17.)*.35;float d=n-p*1.25+.12;vec4 c=d<0.?b(uv):a(uv);float g=smoothstep(.13,0.,d)*step(0.,d);c.rgb=mix(c.rgb,vec3(1.,.42,.08),g)+vec3(1.,.75,.3)*smoothstep(.035,0.,d)*step(0.,d);return c;` },
  { id: 'dream', name: '꿈처럼', cat: '특수', glsl: `float g=sin(p*PI);vec2 u=M2(uv+vec2(sin(uv.y*14.+p*12.),cos(uv.x*12.+p*10.))*.02*g);vec4 c=mix(a(u),b(u),smoothstep(.2,.8,p));c.rgb+=g*.22;return c;` },
  { id: 'flash', name: '찰칵', cat: '특수', glsl: `vec4 c=p<.4?a(uv):b((uv-.5)*(1.-.12*(1.-smoothstep(.4,1.,p)))+.5);float f=p<.4?smoothstep(.25,.4,p):1.-smoothstep(.4,.85,p);return mix(c,K(vec3(1)),f);` },
];

/* ── 움직임: f(진행도 0→1) → 변화량. 나타나기 기준이며 사라지기는 거꾸로 씀 ── */
const E = DC.EASE;
DC.ANIMS = [
  { id: 'fade', name: '서서히', f: (p) => ({ op: p }) },
  { id: 'up', name: '아래에서', f: (p) => ({ dy: .22 * (1 - E.out(p)), op: Math.min(1, p * 2) }) },
  { id: 'down', name: '위에서', f: (p) => ({ dy: -.22 * (1 - E.out(p)), op: Math.min(1, p * 2) }) },
  { id: 'left', name: '왼쪽에서', f: (p) => ({ dx: -1.1 * (1 - E.out(p)) }) },
  { id: 'right', name: '오른쪽에서', f: (p) => ({ dx: 1.1 * (1 - E.out(p)) }) },
  { id: 'zoomin', name: '커지며', f: (p) => ({ s: .4 + .6 * E.out(p), op: Math.min(1, p * 2) }) },
  { id: 'zoomout', name: '작아지며', f: (p) => ({ s: 1.7 - .7 * E.out(p), op: Math.min(1, p * 2) }) },
  { id: 'pop', name: '통통', f: (p) => ({ s: Math.max(.001, E.back(p)), op: Math.min(1, p * 4) }) },
  { id: 'elastic', name: '탱글탱글', f: (p) => ({ s: Math.max(.001, E.elastic(p)) }) },
  { id: 'drop', name: '쿵 떨어지기', f: (p) => ({ dy: -1.1 * (1 - E.bounce(p)) }) },
  { id: 'spin', name: '돌며', f: (p) => ({ rot: -200 * (1 - E.out(p)), s: .2 + .8 * E.out(p), op: Math.min(1, p * 2) }) },
  { id: 'swing', name: '흔들', f: (p) => ({ rot: 26 * Math.cos(p * 11) * (1 - p), op: Math.min(1, p * 4) }) },
  { id: 'flip', name: '뒤집기', f: (p) => ({ sx: Math.max(.001, Math.sin(E.out(p) * Math.PI / 2)), op: Math.min(1, p * 3) }) },
  { id: 'blur', name: '흐림에서', f: (p) => ({ blur: 50 * (1 - E.out(p)), op: Math.min(1, p * 1.6) }) },
  { id: 'wipe', name: '닦아 내듯', f: (p) => ({ wipe: E.smooth(p) }) },
  { id: 'stamp', name: '도장 쾅', f: (p) => ({ s: p < .6 ? 3 - 2 * Math.pow(p / .6, 2) * 1.02 : 1 - .06 * Math.sin((p - .6) / .4 * Math.PI), op: Math.min(1, p * 3) }) },
];
DC.TANIMS = [ // 글자마다 움직이기 (글자 전용)
  { id: 't-type', name: '타자 치기' }, { id: 't-fade', name: '한 글자씩 서서히' }, { id: 't-pop', name: '한 글자씩 톡톡' }, { id: 't-up', name: '한 글자씩 위로' },
  { id: 't-drop', name: '한 글자씩 떨어짐' }, { id: 't-spin', name: '한 글자씩 돌며' }, { id: 't-blur', name: '한 글자씩 또렷' },
];
DC.LOOPS = [
  { id: 'float', name: '둥실둥실', f: (t) => ({ dy: Math.sin(t * 2.4) * .016 }) },
  { id: 'beat', name: '두근두근', f: (t) => ({ s: 1 + .07 * Math.pow(Math.max(0, Math.sin(t * 5)), 3) }) },
  { id: 'sway', name: '좌우 흔들', f: (t) => ({ rot: Math.sin(t * 3.2) * 6 }) },
  { id: 'shake', name: '부들부들', f: (t) => ({ dx: Math.sin(t * 61) * .004, dy: Math.cos(t * 53) * .004 }) },
  { id: 'jump', name: '폴짝폴짝', f: (t) => ({ dy: -Math.abs(Math.sin(t * 4)) * .05 }) },
  { id: 'blink', name: '깜빡깜빡', f: (t) => ({ op: .5 + .5 * Math.cos(t * 6) > .4 ? 1 : .15 }) },
  { id: 'rotate', name: '빙글빙글', f: (t) => ({ rot: t * 90 }) },
  { id: 'kenin', name: '천천히 다가가기', f: (t, d) => ({ s: 1 + .16 * (t / d) }) },
  { id: 'kenout', name: '천천히 멀어지기', f: (t, d) => ({ s: 1.16 - .16 * (t / d) }) },
];
DC.TLOOPS = [{ id: 't-wave', name: '글자 물결' }, { id: 't-rainbow', name: '무지개' }, { id: 't-jump', name: '글자 폴짝' }, { id: 't-jitter', name: '손글씨 떨림' }];
const byId = (a) => Object.fromEntries(a.map((x) => [x.id, x]));
DC.F = byId(DC.FILTERS); DC.FX = byId(DC.EFFECTS); DC.TR = byId(DC.TRANS); DC.AN = byId(DC.ANIMS); DC.LP = byId(DC.LOOPS);
/* 클립의 움직임 합치기 */
DC.animState = (c, lt, skip) => {
  const o = { dx: 0, dy: 0, s: 1, sx: 1, rot: 0, op: 1, blur: 0, wipe: null }, a = c.anim || {};
  const add = (r) => { if (!r) return; o.dx += r.dx || 0; o.dy += r.dy || 0; o.s *= r.s == null ? 1 : r.s; o.sx *= r.sx == null ? 1 : r.sx; o.rot += r.rot || 0; o.op *= r.op == null ? 1 : r.op; o.blur += r.blur || 0; if (r.wipe != null) o.wipe = r.wipe; };
  if (skip !== 'in' && a.in && DC.AN[a.in.id] && lt < a.in.dur) add(DC.AN[a.in.id].f(DC.clamp(lt / a.in.dur, 0, 1)));
  if (skip !== 'out' && a.out && DC.AN[a.out.id] && lt > c.dur - a.out.dur) add(DC.AN[a.out.id].f(DC.clamp((c.dur - lt) / a.out.dur, 0, 1)));
  if (a.loop && DC.LP[a.loop.id]) add(DC.LP[a.loop.id].f(lt * (a.loop.sp || 1), c.dur * (a.loop.sp || 1)));
  return o;
};

/* ── 글꼴 ── */
DC.FONTS = [
  ['Pretendard', '프리텐다드', 'p'], ['Noto Sans KR', '본고딕', '100..900'], ['Black Han Sans', '검은고딕'], ['Do Hyeon', '도현'], ['Jua', '주아'], ['Gasoek One', '가석체'], ['Bagel Fat One', '베이글팻'],
  ['Dongle', '동글', '300;400;700'], ['Gugi', '구기'], ['Sunflower', '해바라기', '300;500;700'], ['Gowun Dodum', '고운돋움'], ['Gowun Batang', '고운바탕', '400;700'], ['Nanum Myeongjo', '나눔명조', '400;700;800'], ['Song Myung', '송명'],
  ['Hahmlet', '함렛', '100..900'], ['Nanum Pen Script', '나눔손글씨 펜'], ['Nanum Brush Script', '나눔손글씨 붓'], ['Gaegu', '개구', '300;400;700'], ['Hi Melody', '하이멜로디'], ['Gamja Flower', '감자꽃'], ['Poor Story', '푸어스토리'], ['Cute Font', '큐트폰트'],
  ['Single Day', '싱글데이'], ['East Sea Dokdo', '동해독도'], ['Yeon Sung', '연성'], ['Kirang Haerang', '기랑해랑'], ['Stylish', '스타일리시'], ['Black And White Picture', '흑백사진'], ['IBM Plex Sans KR', '플렉스', '300;400;500;700'], ['Orbit', '오빗'], ['Moirai One', '모이라이'], ['Grandiflora One', '그랑디플로라'],
];

/* ── 글자 꾸미기 ── */
const S = (id, name, cat, t, o = {}) => ({ id, name, cat, t, ...o });
DC.TEXTS = [
  S('plain', '기본 글자', '기본', { s: '글자를 입력하세요', font: 'Pretendard', size: 90, bold: true }),
  S('title', '큰 제목', '기본', { s: '제목을 입력하세요', font: 'Black Han Sans', size: 170, shadow: { on: true, color: '#000000', op: .45, x: 0, y: 6, blur: 18 } }, { anim: { in: { id: 'pop', dur: .5 } } }),
  S('sub', '본문', '기본', { s: '내용을 입력하세요', font: 'Pretendard', size: 58, bold: false, shadow: { on: true, color: '#000000', op: .5, x: 0, y: 2, blur: 10 } }),
  S('var', '예능 자막', '예능', { s: '이게 바로 실화?!', font: 'Black Han Sans', size: 130, color: '#ffe14a', stroke: { on: true, color: '#1a1a1a', w: 12 }, shadow: { on: true, color: '#000000', op: .5, x: 6, y: 8, blur: 0 } }, { y: .3, anim: { in: { id: 'pop', dur: .35 } } }),
  S('var2', '놀람 자막', '예능', { s: '헉! 깜짝이야', font: 'Do Hyeon', size: 140, color: '#ffffff', stroke: { on: true, color: '#e5332a', w: 14 }, shadow: { on: true, color: '#5c0b06', op: 1, x: 7, y: 7, blur: 0 } }, { y: .28, rot: -4, anim: { in: { id: 'stamp', dur: .4 }, loop: { id: 'shake' } } }),
  S('var3', '속마음', '예능', { s: '(이거 맞나…?)', font: 'Gaegu', size: 96, bold: true, color: '#3c3c3c', box: { on: true, color: '#ffffff', op: .94, pad: 30, r: 60 } }, { y: -.28, anim: { in: { id: 'fade', dur: .3 }, loop: { id: 'float' } } }),
  S('var4', '두 색 제목', '예능', { s: '오늘의 하이라이트', font: 'Gasoek One', size: 120, grad: ['#fff36b', '#ff7a2f'], stroke: { on: true, color: '#402008', w: 12 } }, { anim: { in: { id: 't-pop', dur: .8 } } }),
  S('edu1', '학습 목표', '수업', { s: '비율을 두 가지 방법으로\n나타내 봅시다', font: 'Jua', size: 84, color: '#ffffff', box: { on: true, color: '#1f6f4e', op: 1, pad: 44, r: 22 }, lh: 1.35 }, { anim: { in: { id: 'up', dur: .5 } } }),
  S('edu2', '문제 카드', '수업', { s: 'Q. 비 3:4의 비율은?', font: 'Jua', size: 92, color: '#20304a', box: { on: true, color: '#ffffff', op: 1, pad: 42, r: 28 }, shadow: { on: false } }, { anim: { in: { id: 'zoomin', dur: .4 } } }),
  S('edu3', '핵심 낱말', '수업', { s: '비율', font: 'Black Han Sans', size: 190, color: '#ffffff', box: { on: true, color: '#e8472b', op: 1, pad: 30, r: 0 } }, { anim: { in: { id: 'wipe', dur: .4 } } }),
  S('edu4', '형광펜', '수업', { s: '여기가 중요해요', font: 'Pretendard', bold: true, size: 84, color: '#1c1c1c', box: { on: true, color: '#fff04d', op: 1, pad: 12, r: 4 } }, { anim: { in: { id: 'wipe', dur: .5 } } }),
  S('edu5', '칠판 글씨', '수업', { s: '오늘 배운 내용', font: 'Nanum Pen Script', size: 150, color: '#f4f7ee' }, { anim: { in: { id: 't-type', dur: 1.2 } } }),
  S('down', '카운트다운', '수업', { s: '3', font: 'Black Han Sans', size: 380, color: '#ffffff', dyn: 'down', stroke: { on: true, color: '#1a1a1a', w: 16 } }, { dur: 5 }),
  S('timer', '타이머 (분:초)', '수업', { s: '1:00', font: 'Pretendard', bold: true, size: 220, color: '#ffffff', dyn: 'timer', box: { on: true, color: '#151515', op: .75, pad: 40, r: 40 } }, { dur: 60 }),
  S('lower1', '이름 자막', '소개', { s: '다람초 6학년 3반\n우리들의 이야기', font: 'Pretendard', bold: true, size: 56, align: 'left', color: '#ffffff', box: { on: true, color: '#14191f', op: .82, pad: 30, r: 8 }, lh: 1.4 }, { x: -.26, y: .33, anim: { in: { id: 'left', dur: .6 }, out: { id: 'left', dur: .4 } } }),
  S('lower2', '장소·날짜', '소개', { s: '2026. 12. 24. 학교 강당', font: 'Gowun Dodum', size: 52, color: '#ffffff', shadow: { on: true, color: '#000000', op: .7, x: 0, y: 2, blur: 12 }, ls: 2 }, { x: -.27, y: .4, anim: { in: { id: 't-fade', dur: .8 } } }),
  S('end', '마무리', '소개', { s: '끝까지 봐 주셔서\n고맙습니다', font: 'Gowun Batang', bold: true, size: 100, color: '#ffffff', lh: 1.5 }, { anim: { in: { id: 'blur', dur: 1 }, out: { id: 'fade', dur: .8 } } }),
  S('neon', '네온 간판', '꾸밈', { s: '빛나는 밤', font: 'Yeon Sung', size: 170, color: '#ffffff', glow: { on: true, color: '#ff3da5', size: 34 }, stroke: { on: true, color: '#ff8fd0', w: 2 } }, { anim: { in: { id: 'fade', dur: .6 } } }),
  S('neon2', '파란 빛', '꾸밈', { s: '미래 과학자', font: 'Orbit', size: 130, color: '#e9fbff', glow: { on: true, color: '#21b8ff', size: 30 } }, { anim: { in: { id: 't-blur', dur: .9 } } }),
  S('rainbow', '무지개', '꾸밈', { s: '우리 반 최고!', font: 'Bagel Fat One', size: 150, color: '#ff5a5a', stroke: { on: true, color: '#ffffff', w: 14 }, shadow: { on: true, color: '#000000', op: .3, x: 0, y: 8, blur: 10 } }, { anim: { loop: { id: 't-rainbow' } } }),
  S('candy', '사탕', '꾸밈', { s: '달콤한 하루', font: 'Jua', size: 150, grad: ['#ffd1e8', '#ff6fae'], stroke: { on: true, color: '#ffffff', w: 14 }, shadow: { on: true, color: '#c23a78', op: .7, x: 0, y: 8, blur: 0 } }, { anim: { loop: { id: 't-wave' } } }),
  S('ice', '얼음', '꾸밈', { s: '겨울 이야기', font: 'Do Hyeon', size: 150, grad: ['#ffffff', '#86cdf5'], stroke: { on: true, color: '#1d5d92', w: 10 }, shadow: { on: true, color: '#0c2f4f', op: .6, x: 0, y: 7, blur: 4 } }),
  S('gold', '금빛', '꾸밈', { s: '축하합니다', font: 'Song Myung', size: 170, grad: ['#fff3b8', '#c98a1b'], stroke: { on: true, color: '#4a2d05', w: 6 }, shadow: { on: true, color: '#000000', op: .55, x: 0, y: 6, blur: 14 } }, { anim: { in: { id: 'zoomout', dur: .7 } } }),
  S('hand', '손글씨 일기', '꾸밈', { s: '오늘은 참 즐거웠다', font: 'Gamja Flower', size: 110, color: '#ffffff', shadow: { on: true, color: '#000000', op: .5, x: 0, y: 3, blur: 8 } }, { anim: { in: { id: 't-type', dur: 1.4 }, loop: { id: 't-jitter' } } }),
  S('brush', '붓글씨', '꾸밈', { s: '도전', font: 'East Sea Dokdo', size: 300, color: '#ffffff', shadow: { on: true, color: '#000000', op: .6, x: 0, y: 6, blur: 20 } }, { anim: { in: { id: 'wipe', dur: .6 } } }),
  S('outline', '속 빈 글자', '꾸밈', { s: 'VLOG', font: 'Black Han Sans', size: 260, color: '#ffffff', hollow: true, stroke: { on: true, color: '#ffffff', w: 5 }, ls: 10 }, { anim: { in: { id: 't-up', dur: .7 } } }),
  S('news', '뉴스 속보', '꾸밈', { s: '속보  급식에 치킨 나온다', font: 'Pretendard', bold: true, size: 70, color: '#ffffff', box: { on: true, color: '#c4161c', op: 1, pad: 26, r: 0 } }, { y: .38, anim: { in: { id: 'wipe', dur: .5 } } }),
];
DC.CAPS = [ // 자막 모양
  { id: 'c1', name: '깔끔', t: { font: 'Pretendard', bold: true, size: 58, color: '#ffffff', stroke: { on: true, color: '#000000', w: 5 }, box: { on: false }, shadow: { on: true, color: '#000000', op: .5, x: 0, y: 2, blur: 8 } } },
  { id: 'c2', name: '검은 상자', t: { font: 'Pretendard', bold: false, size: 54, color: '#ffffff', stroke: { on: false }, box: { on: true, color: '#000000', op: .68, pad: 18, r: 8 }, shadow: { on: false } } },
  { id: 'c3', name: '노란 예능', t: { font: 'Do Hyeon', bold: false, size: 72, color: '#ffe54a', stroke: { on: true, color: '#111111', w: 9 }, box: { on: false }, shadow: { on: true, color: '#000000', op: .6, x: 3, y: 4, blur: 0 } } },
  { id: 'c4', name: '흰 말풍선', t: { font: 'Jua', bold: false, size: 60, color: '#222222', stroke: { on: false }, box: { on: true, color: '#ffffff', op: .95, pad: 22, r: 40 }, shadow: { on: false } } },
  { id: 'c5', name: '따라 읽기', t: { font: 'Black Han Sans', bold: false, size: 74, color: '#ffffff', stroke: { on: true, color: '#111111', w: 9 }, box: { on: false }, shadow: { on: false }, kara: { on: true, color: '#ffd52e' } } },
  { id: 'c6', name: '동화책', t: { font: 'Gowun Batang', bold: true, size: 58, color: '#fffaf0', stroke: { on: false }, box: { on: false }, shadow: { on: true, color: '#000000', op: .85, x: 0, y: 2, blur: 14 } } },
];

/* ── 스티커 ── */
const svg = (b, w = 200, h = 200) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 3}" height="${h * 3}">${b}</svg>`;
const star = (cx, cy, R, r, n = 5, rot = -90) => { let s = ''; for (let i = 0; i < n * 2; i++) { const a = (rot + i * 180 / n) * Math.PI / 180, q = i % 2 ? r : R; s += (i ? 'L' : 'M') + (cx + q * Math.cos(a)).toFixed(1) + ' ' + (cy + q * Math.sin(a)).toFixed(1); } return s + 'Z'; };
const Tt = (s, y, sz, f, st, x = 150, r = 0) => `<!--T${JSON.stringify([s, x, y, sz, f, st || '', r])}-->`; // 글자는 웹 글꼴을 쓰려고 캔버스에 따로 그림
const D = (id, name, cat, c, f, w = 200, h = 200, a) => ({ id, name, cat, c, f: (k) => svg(f(...k), w, h), w, h, anim: a });
DC.STICKERS = [
  D('rect', '네모', '도형', ['#ff6a3d'], (a) => `<rect x="10" y="40" width="180" height="120" fill="${a}"/>`), D('rrect', '둥근 네모', '도형', ['#2f8f83'], (a) => `<rect x="10" y="40" width="180" height="120" rx="26" fill="${a}"/>`),
  D('circ', '동그라미', '도형', ['#3c78d8'], (a) => `<circle cx="100" cy="100" r="90" fill="${a}"/>`), D('tri', '세모', '도형', ['#f2b632'], (a) => `<path d="M100 14 190 176H10Z" fill="${a}" stroke="${a}" stroke-width="10" stroke-linejoin="round"/>`),
  D('ring', '동그라미 표시', '도형', ['#ff3b30'], (a) => `<ellipse cx="100" cy="100" rx="88" ry="66" fill="none" stroke="${a}" stroke-width="12"/>`), D('box', '네모 표시', '도형', ['#ff3b30'], (a) => `<rect x="14" y="44" width="172" height="112" rx="10" fill="none" stroke="${a}" stroke-width="12"/>`),
  D('line', '선', '도형', ['#ffffff'], (a) => `<rect x="6" y="12" width="288" height="10" rx="5" fill="${a}"/>`, 300, 34), D('dash', '점선', '도형', ['#ffffff'], (a) => `<path d="M10 17H290" stroke="${a}" stroke-width="10" stroke-dasharray="24 18" stroke-linecap="round"/>`, 300, 34),
  D('arrow', '화살표', '화살표', ['#ff3b30'], (a) => `<path d="M14 76H170V40L286 100 170 160V124H14Z" fill="${a}" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>`, 300, 200, { loop: { id: 'beat' } }),
  D('arrow2', '굽은 화살표', '화살표', ['#ffffff'], (a) => `<path d="M24 160C30 60 110 36 200 74" fill="none" stroke="${a}" stroke-width="16" stroke-linecap="round"/><path d="M166 26 216 80 146 106" fill="none" stroke="${a}" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>`, 240, 190),
  D('arrow3', '손그림 화살표', '화살표', ['#ffd52e'], (a) => `<path d="M20 108c50-18 96 26 142-2 18-11 26-30 56-34" fill="none" stroke="${a}" stroke-width="13" stroke-linecap="round"/><path d="M176 40c18 8 36 18 52 30-12 14-20 28-26 46" fill="none" stroke="${a}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`, 250, 160),
  D('down', '아래 화살표', '화살표', ['#ff6a3d'], (a) => `<path d="M72 14h56v88h48L100 186 24 102h48Z" fill="${a}" stroke="#fff" stroke-width="8" stroke-linejoin="round"/>`, 200, 200, { loop: { id: 'jump' } }),
  D('cursor', '손가락 누르기', '화살표', ['#ffffff'], (a) => `<path d="M82 100V34a14 14 0 0 1 28 0v52l46 10c12 3 18 12 16 24l-8 42c-3 14-12 24-28 24H98c-12 0-20-5-27-15l-34-46c-10-14 8-30 21-19Z" fill="${a}" stroke="#222" stroke-width="9" stroke-linejoin="round"/>`, 200, 200, { loop: { id: 'beat' } }),
  D('ok', '맞음', '정답·평가', ['#ff3b30'], (a) => `<circle cx="100" cy="100" r="78" fill="none" stroke="${a}" stroke-width="20"/>`, 200, 200, { in: { id: 'stamp', dur: .4 } }), D('no', '틀림', '정답·평가', ['#2f6fe0'], (a) => `<path d="M36 36 164 164M164 36 36 164" stroke="${a}" stroke-width="24" stroke-linecap="round"/>`, 200, 200, { in: { id: 'stamp', dur: .4 } }),
  D('check', '체크', '정답·평가', ['#19a463'], (a) => `<path d="M24 108 78 162 178 44" fill="none" stroke="#fff" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 108 78 162 178 44" fill="none" stroke="${a}" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>`, 200, 200, { in: { id: 'wipe', dur: .4 } }),
  D('ans', '정답!', '정답·평가', ['#ff5a36', '#ffffff'], (a, b) => `<path d="${star(150, 100, 98, 78, 16)}" transform="translate(-75 0) scale(1.5 1)" fill="${a}" stroke="#fff" stroke-width="7"/>` + Tt('정답!', DC.en ? 118 : 128, DC.en ? 54 : 84, b), 300, 200, { in: { id: 'pop', dur: .4 } }),
  D('wrong', '땡!', '정답·평가', ['#3b5bdb', '#ffffff'], (a, b) => `<path d="${star(150, 100, 98, 74, 12)}" transform="translate(-75 0) scale(1.5 1)" fill="${a}" stroke="#fff" stroke-width="7"/>` + Tt('땡!', DC.en ? 120 : 130, DC.en ? 62 : 92, b), 300, 200, { in: { id: 'swing', dur: .6 } }),
  D('good', '참 잘했어요', '정답·평가', ['#e03131'], (a) => `<g fill="none" stroke="${a}"><circle cx="150" cy="150" r="136" stroke-width="10"/><circle cx="150" cy="150" r="118" stroke-width="4"/></g>${Tt('참 잘', 146, 74, a, '', 150, -10)}${Tt('했어요', 214, 70, a, '', 150, -10)}<path d="${star(150, 54, 18, 8)}" fill="${a}"/>`, 300, 300, { in: { id: 'stamp', dur: .45 } }),
  D('quiz', '퀴즈', '정답·평가', ['#7048e8', '#ffffff'], (a, b) => `<rect x="12" y="24" width="276" height="140" rx="34" fill="${a}" stroke="#fff" stroke-width="8"/><path d="M84 160 74 196 126 162Z" fill="${a}"/>` + Tt('퀴즈!', 122, 84, b), 300, 200, { in: { id: 'pop', dur: .4 } }),
  D('num1', '1', '정답·평가', ['#ff6a3d', '#ffffff'], (a, b) => `<circle cx="100" cy="100" r="86" fill="${a}" stroke="#fff" stroke-width="8"/>` + Tt('1', 142, 118, b, '', 100)), D('num2', '2', '정답·평가', ['#2f8f83', '#ffffff'], (a, b) => `<circle cx="100" cy="100" r="86" fill="${a}" stroke="#fff" stroke-width="8"/>` + Tt('2', 142, 118, b, '', 100)), D('num3', '3', '정답·평가', ['#3c78d8', '#ffffff'], (a, b) => `<circle cx="100" cy="100" r="86" fill="${a}" stroke="#fff" stroke-width="8"/>` + Tt('3', 142, 118, b, '', 100)),
  D('bub1', '말풍선', '말풍선', ['#ffffff', '#222222'], (a, b) => `<path d="M40 14H260a28 28 0 0 1 28 28v80a28 28 0 0 1-28 28H120l-46 40 8-40H40a28 28 0 0 1-28-28V42a28 28 0 0 1 28-28Z" fill="${a}" stroke="${b}" stroke-width="7" stroke-linejoin="round"/>`, 300, 200, { in: { id: 'pop', dur: .35 } }),
  D('bub2', '생각 풍선', '말풍선', ['#ffffff', '#222222'], (a, b) => `<g fill="${a}" stroke="${b}" stroke-width="7"><path d="M70 126c-40 4-62-30-38-56-10-36 34-58 62-38 20-30 74-28 90 0 36-18 82 6 70 42 26 26 2 60-36 54-22 26-66 24-80 4-20 14-54 12-68-6Z"/><circle cx="82" cy="160" r="13"/><circle cx="56" cy="184" r="8"/></g>`, 300, 200, { loop: { id: 'float' } }),
  D('bub3', '외침 풍선', '말풍선', ['#ffe14a', '#222222'], (a, b) => `<path d="${star(150, 100, 94, 68, 14)}" transform="translate(-75 0) scale(1.5 1)" fill="${a}" stroke="${b}" stroke-width="6" stroke-linejoin="round"/>`, 300, 200, { in: { id: 'stamp', dur: .35 } }),
  D('cloud', '구름 이름표', '말풍선', ['#ffffff'], (a) => `<path d="M58 150a44 44 0 0 1-4-88 62 62 0 0 1 112-22 52 52 0 0 1 84 32 40 40 0 0 1-4 78Z" fill="${a}"/>`, 300, 170, { loop: { id: 'float' } }),
  D('ribbon', '리본 이름표', '말풍선', ['#ff6a3d', '#c4431b'], (a, b) => `<path d="M6 60h60v84H6l26-42ZM294 60h-60v84h60l-26-42Z" fill="${b}"/><rect x="40" y="34" width="220" height="88" fill="${a}"/>`, 300, 170),
  D('star1', '별', '꾸미기', ['#ffd43b'], (a) => `<path d="${star(100, 106, 90, 42)}" fill="${a}" stroke="#fff" stroke-width="9" stroke-linejoin="round"/>`, 200, 200, { loop: { id: 'sway' } }),
  D('heart1', '하트', '꾸미기', ['#ff4d6d'], (a) => `<path d="M100 178C40 134 14 104 14 68a43 43 0 0 1 86-12 43 43 0 0 1 86 12c0 36-26 66-86 110Z" fill="${a}" stroke="#fff" stroke-width="9" stroke-linejoin="round"/>`, 200, 200, { loop: { id: 'beat' } }),
  D('spark', '반짝', '꾸미기', ['#fff3a3'], (a) => `<path d="M100 8c8 60 32 84 92 92-60 8-84 32-92 92-8-60-32-84-92-92 60-8 84-32 92-92Z" fill="${a}"/>`, 200, 200, { loop: { id: 'beat' } }),
  D('burst', '집중선', '꾸미기', ['#ffffff'], (a) => { let s = ''; for (let i = 0; i < 48; i++) { const t = i * 7.5 * Math.PI / 180, w = .02 + (i * 37 % 11) / 420, r = 78 + (i * 53 % 17) * 2; s += `<path d="M${160 + 300 * Math.cos(t - w)} ${90 + 300 * Math.sin(t - w)}L${160 + r * 1.35 * Math.cos(t)} ${90 + r * .72 * Math.sin(t)}L${160 + 300 * Math.cos(t + w)} ${90 + 300 * Math.sin(t + w)}Z"/>`; } return `<g fill="${a}">${s}</g>`; }, 320, 180),
  D('sweat', '땀 삐질', '꾸미기', ['#66c7ff'], (a) => `<path d="M100 14c44 62 58 92 58 116a58 58 0 0 1-116 0c0-24 14-54 58-116Z" fill="${a}" stroke="#fff" stroke-width="9"/><path d="M72 128a30 30 0 0 0 26 34" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`, 200, 200, { loop: { id: 'float' } }),
  D('angry', '빠직', '꾸미기', ['#e03131'], (a) => `<g fill="none" stroke="${a}" stroke-width="17" stroke-linecap="round"><path d="M76 24c0 34-18 52-52 52M124 24c0 34 18 52 52 52M76 176c0-34-18-52-52-52M124 176c0-34 18-52 52-52"/></g>`, 200, 200, { in: { id: 'pop', dur: .3 }, loop: { id: 'beat' } }),
  D('bulb', '번뜩', '꾸미기', ['#ffd43b'], (a) => `<path d="M100 40a50 50 0 0 0-28 91c6 5 8 11 8 19h40c0-8 2-14 8-19a50 50 0 0 0-28-91Z" fill="${a}" stroke="#222" stroke-width="7"/><path d="M82 164h36M86 180h28" stroke="#222" stroke-width="9" stroke-linecap="round"/><path d="M100 8v16M30 34l12 12M170 34l-12 12M10 96h18M172 96h18" stroke="${a}" stroke-width="10" stroke-linecap="round"/>`, 200, 200, { in: { id: 'pop', dur: .4 } }),
  D('bang', '느낌표', '꾸미기', ['#ff3b30'], (a) => `<path d="M76 14h48l-10 112H86Z" fill="${a}" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><circle cx="100" cy="162" r="22" fill="${a}" stroke="#fff" stroke-width="9"/>`, 200, 200, { in: { id: 'drop', dur: .6 } }),
  D('ques', '물음표', '꾸미기', ['#3c78d8'], (a) => Tt('?', 176, 210, a, '#fff', 100), 200, 200, { loop: { id: 'sway' } }),
  D('note', '음표', '꾸미기', ['#ffffff'], (a) => `<g fill="${a}"><ellipse cx="58" cy="156" rx="30" ry="22" transform="rotate(-18 58 156)"/><ellipse cx="150" cy="136" rx="30" ry="22" transform="rotate(-18 150 136)"/><path d="M74 44 182 20v116h-14V66L88 84v72H74Z"/></g>`, 200, 200, { loop: { id: 'float' } }),
  D('rec', '녹화 화면', '화면틀', ['#ff3b30'], (a) => `<g fill="none" stroke="#fff" stroke-width="3"><path d="M14 44V14H44M276 14H306V44M306 136V166H276M44 166H14V136"/></g><circle cx="32" cy="32" r="6" fill="${a}"/><text x="44" y="37" font-family="Pretendard,sans-serif" font-weight="700" font-size="14" fill="#fff">REC</text>`, 320, 180),
  D('frame', '사진틀', '화면틀', ['#ffffff'], (a) => `<path fill-rule="evenodd" d="M0 0H320V180H0ZM9 9V171H311V9Z" fill="${a}"/>`, 320, 180), D('frame2', '둥근 틀', '화면틀', ['#fff3d6'], (a) => `<path fill-rule="evenodd" d="M0 0H320V180H0ZM30 10a20 20 0 0 0-20 20V150a20 20 0 0 0 20 20H290a20 20 0 0 0 20-20V30a20 20 0 0 0-20-20Z" fill="${a}"/>`, 320, 180),
  D('film', '필름 틀', '화면틀', ['#111111'], (a) => { let h = ''; for (let i = 0; i < 16; i++) h += `<rect x="${6 + i * 20}" y="5" width="10" height="8" rx="2"/><rect x="${6 + i * 20}" y="167" width="10" height="8" rx="2"/>`; return `<rect width="320" height="18" fill="${a}"/><rect y="162" width="320" height="18" fill="${a}"/><g fill="#fff">${h}</g>`; }, 320, 180),
];
DC.ST = byId(DC.STICKERS);
DC.EMOJI = [...'😀😂🤣😊😍🤩😎🤔😮😱😭😡🥳😴🤯🙄😇🤗👍👎👏🙌🙏💪👀✌👌🤝👋🖐🔥✨⭐🌟💯❤🧡💛💚💙💜💔💥💦💤❗❓⭕❌✅⚠🎉🎊🎈🎁🏆🥇🥈🥉🎵🎬📷📚📝📌📢💡🔍⏰🎯🧩🎨⚽🏀🏃🚀🌈☀🌙☁⛄❄🌸🍀🍁🌎🐿🐶🐱🐰🐻🐼🦁🐸🐥🦄🍎🍕🍦🍪👑💎🔔🔑'].filter((c) => c !== '\uFE0F');
})(globalThis);
