import { STAND_LOOKS } from './stand-looks.js';
// How every ball is painted. One small shader per ball, only made when that ball is on screen.
//
// LIB is shared: noise, shapes drawn with distance functions, and the light. LOOKS[id] = { f, v?, glass?, sheer? }
//   f      GLSL body that fills `m`: c colour, e light it gives off, gl how shiny (0..1), glass 1 for see-through balls
//   v      GLSL body for the outline: takes the unit direction p, returns where the surface is. Leave out for a round ball
// What a look can use: P the point on the ball (turns with it), O the same point but level with the world, F from the eye into the
// ball, bx by the screen's right and up, rd the ray after it went into the glass, A B C D the four colours, uT time, S a number
// for this one ball, px how wide one pixel is there (so that lines never sparkle when the ball is far away).
// Colours are the ones you see (sRGB). The light is two flat values with a brushed edge, and shadows change hue: see shade().
// Noise comes out of one small table (see noise() in look.js): one look-up instead of eight sums, for the outline and the paint alike
export const NOISE = /* glsl */ `uniform sampler2D uN;
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 g=textureLod(uN,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.,0.).xy; return mix(g.x,g.y,f.z); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return textureLod(uN,(i+f+.5)/256.,0.).z; }
// cells: x nearest, y second nearest, z a random number for the cell
vec3 cells(vec3 p){ vec3 i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int k=0;k<27;k++){ vec3 g=vec3(k%3,(k/3)%3,k/9)-1.,c=i+g; vec4 h=texelFetch(uN,ivec2(c.xy+vec2(37.,17.)*c.z)&255,0); vec3 r=g+h.xzw-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=fract(h.x*7.3+h.w*3.1); } else if(d<b) b=d; } return vec3(sqrt(a),sqrt(b),id); }
`;
export const LIB = /* glsl */ `in vec3 vL,vW,vN,vO; out vec4 o;
uniform vec3 uA,uB,uC,uD,uSun,uKey,uMid,uGaze; uniform mat3 uInv; uniform float uT,uS,uVis,uDamp,uGain,uRaw,uFlash; uniform vec4 uSc[24]; uniform vec3 uFlashC;
struct M { vec3 c,e; float gl,glass,flat_,a,wear; };
vec3 V,N,P,O,F,bx,by,rd,lo,lr,A,B,C,D; float S,px,nv,nl,T;
const float PI=3.14159265;
float h1(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 h33(vec3 p){ return vec3(h3(p),h3(p+17.3),h3(p+41.7)); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float cut(float d){ return smoothstep(px,-px,d); }
float cutw(float d,float w){ return smoothstep(w,-w,d); }
void put(inout vec3 c,vec3 k,float d){ c=mix(c,k,cut(d)); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,r=b-a; return length(q-r*clamp(dot(q,r)/dot(r,r),0.,1.)); }
float ell(vec2 p,vec2 r){ float k=length(p/r),g=length(p/(r*r)); return k<1e-4?-min(r.x,r.y):k*(k-1.)/g; }
float ell3(vec3 p,vec3 r){ float k=length(p/r),g=length(p/(r*r)); return k<1e-4?-min(r.x,min(r.y,r.z)):k*(k-1.)/g; }
float box(vec2 p,vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
float star(vec2 p,float r,float f){ float a=atan(p.x,p.y),n=2.*PI/5.; a=mod(a+n*.5,n)-n*.5; vec2 q=length(p)*vec2(cos(a),abs(sin(a))),u=vec2(r,0.),v=r*f*vec2(cos(n*.5),sin(n*.5)); vec2 e=v-u; return dot(q-u,vec2(-e.y,e.x))/-length(e); }
float tri(vec2 p,vec2 a,vec2 b,vec2 c){ vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c,q0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),q1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),q2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.); float s=sign(e0.x*e2.y-e0.y*e2.x); vec2 d=min(min(vec2(dot(q0,q0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(q1,q1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(q2,q2),s*(v2.x*e2.y-v2.y*e2.x))); return -sqrt(d.x)*sign(d.y); }
float arc(vec2 p,float r,float a){ p.x=abs(p.x); vec2 e=vec2(sin(a),cos(a))*r; return e.y*p.x>e.x*p.y?length(p-e):abs(length(p)-r); }
// the twelve corners of an icosahedron: twelve evenly spread places. xy: flat coordinates round the nearest one. z: which one
vec3 ico(vec3 p){ const float g=.8506508,k=.5257311; vec3 b=vec3(0.,0.,1.); float m=-1.,id=0.; for(int i=0;i<12;i++){ float s=(i&1)==0?1.:-1.,t=(i&2)==0?1.:-1.; vec3 q=i<4?vec3(0.,s*k,t*g):i<8?vec3(s*k,t*g,0.):vec3(t*g,0.,s*k); float d=dot(p,q); if(d>m){ m=d; b=q; id=float(i); } } vec3 u=normalize(cross(abs(b.y)>.9?vec3(1,0,0):vec3(0,1,0),b)),w=cross(b,u); return vec3(dot(p,u),dot(p,w),id); }
vec3 mx(vec3 a,vec3 b,float k){ return mix(a,b,clamp(k,0.,1.)); }
/** shadow side of a colour: whites go lilac, hot colours magenta, greens and blues navy */
vec3 shade(vec3 c){ float h=max(c.r,max(c.g,c.b)),l=min(c.r,min(c.g,c.b)),s=(h-l)/max(h,.001),w=smoothstep(-.12,.3,c.r-max(c.b,c.g*.82)); vec3 cool=c*vec3(.34,.50,.78)+vec3(.05,.03,.11),hot=c*vec3(.76,.40,.50)+vec3(.03,.0,.10),neu=c*vec3(.68,.60,.86); return mix(neu,mix(cool,hot,w),smoothstep(.14,.45,s)); }
/** where the ray meets a flat card that stands at c inside the ball and faces you. xy on the card, z how far in. Miss: z<0 */
vec3 card(vec3 c){ float d=dot(rd,F),t=dot(c-O,F)/max(d,.05); vec3 h=O+rd*t-c; return vec3(dot(h,bx),dot(h,by),t); }
float heart(vec2 p){ p.x=abs(p.x); if(p.y+p.x>1.) return length(p-vec2(.25,.75))-.35355; vec2 a=p-vec2(0.,1.),b=p-.5*max(p.x+p.y,0.); return sqrt(min(dot(a,a),dot(b,b)))*sign(p.x-p.y); }
float dry(vec2 p,float k){ return n2(vec2(p.x*k*.35,p.y*k*2.4)); }
void look(inout M m);
`;
export const MAIN = /* glsl */ `
void main(){ V=normalize(vW-cameraPosition); N=normalize(vN); P=normalize(vL); O=normalize(vO); T=uT; S=uS; A=uA; B=uB; C=uC; D=uD;
 vec3 fw=fwidth(vL); px=clamp(max(fw.x,max(fw.y,fw.z))*.75,.0015,.4); F=normalize(uMid-cameraPosition); bx=normalize(cross(F,vec3(0,1,0)+F.zxy*.001)); by=cross(bx,F); nv=clamp(dot(N,-V),0.,1.); nl=dot(N,uSun);
 rd=refract(V,O,1./1.22); if(dot(rd,rd)<.1) rd=normalize(V-O*.5); lo=uInv*O; lr=uInv*rd;
 M m=M(A,vec3(0.),.6,0.,0.,1.,1.); look(m);
 // scuffs: chalk where it hit things, dragged along like dry paint
 float sc=0.; for(int i=0;i<24;i++){ float r=uSc[i].w; if(r<=0.) continue; vec3 d=P-uSc[i].xyz; float l=length(d)/r; if(l<1.5){ vec3 q=P*vec3(9.,46.,30.)+float(i)*3.1; sc=max(sc,(1.-smoothstep(.55,1.,l+(vn(P*14.+float(i))-.5)*.7))*smoothstep(.42,.55,vn(q))); } } sc*=m.wear;
 // light: two values. The edge wobbles as a brush does, round the light and not round the ball, so spinning never makes it boil
 vec3 l1=normalize(cross(uSun,vec3(.13,1.,.21))),l2=cross(uSun,l1); float an=atan(dot(N,l1),dot(N,l2)),w=n2(vec2(an*2.2+3.,nl*3.))-.5,w2=n2(vec2(an*9.,nl*2.+7.))-.5,e=px*.8+.02;
 float lit=smoothstep(-e,e,nl+.06+w*.26+w2*.10)*uVis; vec3 c=m.c;
 if(m.glass>.5){
  // glass: the light goes in on one side and pools on the other. Dark at the rim, one bright sickle, one hard highlight
  vec3 dk=mix(shade(D),D,.35); float rim=smoothstep(.40-e,.40+e*.5,1.-nv-.18+w*.10+w2*.05); vec3 toS=normalize(uSun-F*.35-dot(uSun,-F)*F*.2);
  c=mix(c,shade(c),(1.-lit)*.16+(1.-uVis)*.34); c=mix(c,dk,rim*.72); vec2 dq=vec2(dot(O,bx),dot(O,by)),ds=normalize(vec2(dot(uSun,bx),dot(uSun,by))+1e-4); float si=max(length(dq)-.925,.905-length(dq-ds*.125*(1.+w*.25))); si=max(si,dot(normalize(dq+1e-4),ds)+.34+w2*.5); c=mix(c,mix(C,vec3(1.,.98,.9),.45),smoothstep(e*.6,-e*.6,si)*(.35+.5*uVis)); 
 } else {
  vec3 L=mix(c,min(c*vec3(1.24,1.17,1.02)+vec3(.055,.04,.0),vec3(1.)),smoothstep(.70-e,.70+e,nl+w*.22+w2*.12)*.75); float low=smoothstep(.42-e*2.,.42+e*2.,-N.y+w*.2)*smoothstep(.75,.45,nv); vec3 sh=shade(c); sh=mix(sh,sh+c*vec3(.40,.20,.10),low*.8); float sky=smoothstep(.50-e,.50+e,N.y+w*.25)*(1.-uVis); sh=mix(sh,sh*1.16+vec3(.02,.03,.06),sky); c=mix(mix(sh,L,lit),m.c,m.flat_);
 }
 c=mix(c,mix(vec3(.80,.72,.86),vec3(1.,.95,.86),lit),sc*.8); c=mix(c,c*vec3(.62,.60,.78),uDamp*.6);
 // one slab of near-white, like a window seen in it, near the edge and curved with it. One side of it is broken, as a dry brush does
 vec3 R=reflect(V,N),ta=normalize(uSun*dot(-V,uSun)+V+1e-4),tb=cross(ta,uSun); vec2 hu=vec2(dot(R,tb),dot(R,ta)-mix(.34,.52,m.glass)); hu.y+=hu.x*hu.x*.55; float hs=mix(.10,.25,m.gl)*mix(1.,.80,m.glass),hd=box(hu,vec2(hs*1.45,hs*.46))-.035; hd=max(hd,.020-abs(hu.x-hs*.62)); hd+=(n2(vec2(hu.x*5.+S*9.,hu.y*34.))-.45)*.20*smoothstep(-.02,hs*1.5,-hu.x); float hi=smoothstep(px*2.+.008,-px*2.-.008,hd)*step(0.,dot(R,uSun))*smoothstep(.02,.35,m.gl)*(1.-sc); c=mix(c,vec3(1.,.985,.95),hi*mix(.30,.94,uVis));
 vec3 E=m.e; c=mix(c,uFlashC,uFlash); E*=1.-uFlash;
 if(uRaw>.5){ c=1.-(1.-clamp(c,0.,1.))*(1.-clamp(E,0.,1.)); o=vec4(c,m.a); return; }
 vec3 li=ink(c)*mix(uKey,vec3(1.),uFlash)*uGain+pow(max(E,0.),vec3(2.2))*uGain*1.35; o=vec4(li,m.a); }
`;
export const VERT = (
  shape,
) => /* glsl */ `${NOISE}uniform vec4 uSq; uniform float uGrow,uT,uWob,uS; out vec3 vL,vW,vN,vO;
float sm(float a,float b,float x){ return smoothstep(a,b,x); }
float h3v(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
vec3 icoV(int i){ const float g=.8506508,k=.5257311; float s=(i&1)==0?1.:-1.,t=(i&2)==0?1.:-1.; return i<4?vec3(0.,s*k,t*g):i<8?vec3(s*k,t*g,0.):vec3(t*g,0.,s*k); }
vec3 dodV(int i){ const float a=.5773503,b=.3568221,c=.9341724; if(i<8) return vec3((i&1)==0?a:-a,(i&2)==0?a:-a,(i&4)==0?a:-a); float s=(i&1)==0?1.:-1.,t=(i&2)==0?1.:-1.; return i<12?vec3(0.,s*b,t*c):i<16?vec3(s*b,t*c,0.):vec3(t*c,0.,s*b); }
vec3 shape(vec3 p){ ${shape || 'return p;'} }
void main(){ vec3 p0=normalize(position); vL=p0; mat3 R=mat3(modelMatrix); float r=length(R[0]); vec3 s=shape(p0),n=p0;
${shape ? 'vec3 a=normalize(cross(abs(p0.y)>.9?vec3(1,0,0):vec3(0,1,0),p0)),b=cross(p0,a); n=normalize(cross(shape(normalize(p0+a*.03))-s,shape(normalize(p0+b*.03))-s)); if(dot(n,p0)<0.) n=-n;' : ''}
 vec3 q=R*s*uGrow; vO=R*p0/r; float k=uSq.w; k+=uWob*sin(uT*21.)*.5; vec3 ax=uSq.xyz; float d=dot(q,ax); q-=ax*d*k; q+=(q-ax*dot(q,ax))*k*.45; vN=normalize(R*n+ax*dot(R*n,ax)/r*0.); vec4 w=vec4(modelMatrix[3].xyz+q,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const ears = (x, y, z, h, w) =>
  `for(int i=0;i<2;i++){ vec3 e=normalize(vec3(i==0?${x}:-${x},${y},${z})); float d=length(p-e)/${w}; r+=${h}*pow(max(0.,1.-d),1.25); }`;
// seam of a tennis ball or a baseball: how far P is from it, and how far along it
const SEAM = `float th=atan(P.z,P.x),la=asin(clamp(P.y,-1.,1.)),sd=(la-.78*cos(2.*th))/sqrt(1.+pow(1.56*sin(2.*th),2.)/max(cos(la)*cos(la),.12));`;
// stitches along the same line, evenly spaced: `d` is how far P is from the nearest. q: x across the line, y along it
const sewn = (n, q) =>
  `float st=9.; for(int i=0;i<${n};i++){ float u=float(i)*2.*PI/${n}.,t=u+.11*sin(4.*u),l=.78*cos(2.*t),l2=.78*cos(2.*t+.04); vec3 c=vec3(cos(t)*cos(l),sin(l),sin(t)*cos(l)),e=vec3(cos(t+.02)*cos(l2),sin(l2),sin(t+.02)*cos(l2)); vec3 w=P-c,g=normalize(e-c); if(dot(w,w)>.09) continue; vec2 q=vec2(abs(dot(w,cross(c,g))),dot(w,g)); st=min(st,${q}); }`;
// the plain side of a ball with a face: one darker brush shape, off to one side, so that you see it spin
const BACK = `{ vec3 bd=normalize(vec3(-.42,.30,-.86)),bu=normalize(cross(vec3(0,1,0),bd)),bv=cross(bd,bu); vec2 bq=vec2(dot(P,bu),dot(P,bv)); float ba=atan(bq.y,bq.x),br=acos(clamp(dot(P,bd),-1.,1.)); put(m.c,mix(A,D,.56),br-.86-.10*sin(ba*3.+1.)-.05*sin(ba*7.)); put(m.c,A,max(br-.60-.07*sin(ba*3.+1.6),.16-length(bq-vec2(.20,-.10)))); }`;
// crochet: rows of stitches round and round, each row half a stitch further. kn: how high the yarn is here, 0 between stitches .. 1
const KNIT = (p) =>
  `float la=asin(clamp(${p}.y,-1.,1.))/3.14159265*11.+5.5,ri=floor(la),rf=(la-ri)*2.-1.,kc=max(4.,floor(cos((ri-5.)/11.*3.14159265)*21.+.5)),sf=fract(atan(${p}.x,${p}.z)/6.2831853*kc+ri*.5+rf*.24)*2.-1.,kn=sqrt(max(0.,1.-rf*rf*.92-sf*sf*.80));`;
// where the bird has what: eyes, beak, feet, wings. e: the point, with its left and right side folded together
const BIRD = (p) =>
  `vec3 e=vec3(abs(${p}.x),${p}.y,${p}.z); float de=length(e-normalize(vec3(.47,.06,.88))),db=length((e-normalize(vec3(0.,.07,1.)))*vec3(1.,2.1,1.)),df=length(e-normalize(vec3(.40,-.74,.62))),dw=length((e-normalize(vec3(1.,-.24,-.12)))*vec3(1.,1.25,1.));`;
export const LOOKS = {
  jawbreaker: {
    v: `vec3 d=normalize(vec3(.25,.3,1.)); float k=dot(p,d); return k>.72?p-d*(k-.72):p;`,
    f: `vec3 d=normalize(vec3(.25,.3,1.)); float k=dot(P,d); m.c=A; vec3 q=ico(P); float n=vn(P*7.+S*9.); put(m.c,B,.62-n); put(m.c,C,.70-vn(P*9.-S*7.)); put(m.c,D,.72-vn(P*8.+20.));
     if(k>.72-px){ float r=sqrt(1.-k*k)/.694*.72/k*1.0+(vn(P*6.)-.5)*.05; float i=r*8.5,j=floor(i); vec3 a=mod(j,4.)<.5?A:mod(j,4.)<1.5?B:mod(j,4.)<2.5?C:D; float f=fract(i); vec3 z=a; put(z,mix(a,shade(a),.6),(f-.14)*.12); if(j>7.) z=B; m.c=mix(m.c,z,cut(.72-k)); m.gl=mix(m.gl,.25,cut(.72-k)); }`,
  },
  halfhalf: {
    f: `float w=.07*sin(atan(P.z,P.y)*3.+S*6.)+.03*sin(atan(P.z,P.y)*7.),d=P.x+w; vec3 q=ico(P.yzx); m.c=d>0.?A:B; if(d<0.) put(m.c,mix(B,C,.85),length(q.xy)-.17); else { float s=P.y*.7+P.z*.7; put(m.c,mix(A,shade(A),.55),abs(fract(s*3.2)-.5)/3.2-.035); } put(m.c,C,abs(d)-.055); put(m.c,D,abs(abs(d)-.066)-.011);`,
  },
  fuzz: {
    f: `${SEAM} float f=vn(P*vec3(26.,60.,26.)),g=vn(P*11.); m.c=A; put(m.c,mix(A,D,.45),(g-.34)*.3); put(m.c,mix(A,C,.8),(.60-vn(P*13.+5.))*.3); m.c=mix(m.c,m.c*.86+C*.14,step(.6,f)*step(px,.03)); float s=abs(sd)-.075+(f-.5)*.05; put(m.c,mix(A,D,.75),s-.035); put(m.c,B,s); m.c=mix(m.c,C,smoothstep(.42,.12,nv+(f-.5)*.35)*.7); m.gl=0.;`,
    v: `float f=h3v(floor(p*22.)); return p*(1.+.022*f);`,
  },
  slice: {
    v: `vec3 d=normalize(vec3(.22,.30,1.)); float k=dot(p,d); return abs(k)>.50?p-d*(k-sign(k)*.50)*.72:p;`,
    f: `vec3 d=normalize(vec3(.22,.30,1.)),u=normalize(cross(vec3(0,1,0),d)),v=cross(d,u); float k=dot(P,d); vec2 q=vec2(dot(P,u)*sign(k),dot(P,v)); k=abs(k); float r=length(q),a=atan(q.y,q.x),n=vn(P*7.); float f=abs(fract(atan(P.z,P.x)*7./(2.*PI)+(n-.5)*.4)-.5); m.c=A; put(m.c,B,(f-.17)*.5); if(k>0.){ float e=r-.835+(n-.5)*.03; put(m.c,mix(C,vec3(1.,1.,.92),.55),e); put(m.c,mix(D,vec3(1.,.95,.85),.45),e+.085); put(m.c,D,e+.125); put(m.c,mix(D,vec3(1.,.75,.55),.35),r-.34-.05*sin(a*4.+S*6.)); for(int i=0;i<11;i++){ float g=float(i),t=g*2.39996+S*3.,l=i<4?.24:.54; if(i>=4) t=(g-4.)*2.*PI/7.+.3; vec2 w=rot(t-PI*.5)*(q-l*vec2(cos(t),sin(t))); put(m.c,vec3(.16,.09,.16),ell(w,vec2(.036,.064)+px*.35)); put(m.c,vec3(.55,.40,.42),ell(w-vec2(-.010,.020),vec2(.008,.020))); } m.gl=mix(.75,.35,cut(e)); } else m.gl=.75;`,
  },
  onigiri: {
    v: `float a=atan(p.x,p.y),k=cos(3.*a); float r=1.+.13*k; vec3 q=vec3(p.xy*r,p.z*.76); q.y-=.04; return q*(1.+.012*sin(p.x*23.)*sin(p.y*21.+1.)*sin(p.z*19.));`,
    f: `vec3 g=cells(P*vec3(7.,11.,7.)); m.c=A; put(m.c,mix(A,vec3(.78,.70,.86),.55),.10-(g.y-g.x)); put(m.c,C,(.86-g.z)*.5+g.x-.35); vec2 q=P.xy; float n=max(abs(P.x)-.40-.02*sin(P.y*20.),P.y+.10+.015*sin(P.x*24.)); put(m.c,B,n); put(m.c,mix(B,vec3(.25,.42,.45),.7),max(n+.03,.02+abs(fract(P.x*4.+P.y*2.6)-.5)*.3-.05)); m.gl=mix(.12,.55,cut(n));
     if(P.z>0.){ vec2 e=vec2(abs(q.x),q.y); put(m.c,mix(A,D,.75),ell(e-vec2(.36,.10),vec2(.085,.05))); put(m.c,vec3(.16,.10,.20),ell(e-vec2(.235,.20),vec2(.042,.06))); put(m.c,vec3(1.),length(e-vec2(.225,.225))-.014); put(m.c,vec3(.16,.10,.20),arc(vec2(q.x,-(q.y-.155)),.065,1.1)-.014); }`,
  },
  taffy: {
    v: `float a=atan(p.y,p.x)+acos(clamp(p.z,-1.,1.))*1.9; return p*(1.+.035*cos(a*5.)*length(p.xy));`,
    f: `float a=atan(P.y,P.x)+acos(clamp(P.z,-1.,1.))*1.9,s=length(P.xy),f=abs(fract(a*5./(2.*PI))-.5)*2.*PI/5.*max(s,.03); m.c=B; put(m.c,mix(A,D,.0),.32*s+.02-f+.06*sin(P.z*9.)*s); put(m.c,D,abs(f-.32*s-.02)-.018); put(m.c,C,.60*s-f); m.gl=.8;`,
  },
  ladybird: {
    v: `float r=1.+.05*sm(.62,.80,p.z)*(1.-sm(.80,1.,p.z)); r-=.05*(1.-sm(0.,.06,abs(p.x)))*sm(.0,.4,p.y)*step(p.z,.6); return p*r;`,
    f: `vec3 q=vec3(abs(P.x),P.y,P.z); m.c=A; float s=9.; s=min(s,length(q-normalize(vec3(.55,.75,.38)))-.21); s=min(s,length(q-normalize(vec3(.80,.52,-.30)))-.24); s=min(s,length(q-normalize(vec3(.42,.62,-.72)))-.19); s=min(s,length(q-normalize(vec3(.95,-.02,.25)))-.15); s=min(s,length(q-normalize(vec3(0.,.98,.36)))-.17); put(m.c,B,s); put(m.c,B,step(P.z,-9.)+max(abs(P.x)-.022,-P.y)); put(m.c,mix(B,D,.10),P.y+.42+.04*sin(P.x*9.)); float h=.60-P.z; put(m.c,B,h);
     if(P.z>0.){ vec2 e=vec2(abs(P.x),P.y); put(m.c,D,ell(e-vec2(.30,.18),vec2(.15,.17))); put(m.c,B,ell(e-vec2(.27,.16),vec2(.078,.095))); put(m.c,vec3(1.),length(e-vec2(.245,.205))-.026); put(m.c,A,ell(e-vec2(.42,-.10),vec2(.09,.055))); put(m.c,D,arc(vec2(P.x,-(P.y+.02)),.11,.9)-.017); } m.gl=.9;`,
  },
  denim: {
    f: `${SEAM} m.c=A; put(m.c,mix(A,D,.45),(vn(P*4.)-.38)*.4); put(m.c,mix(A,C,.35),(.62-vn(P*5.+4.))*.4); float a=abs(sd); put(m.c,mix(A,D,.85),a-.026-px*.2); ${sewn(34, 'box(q-vec2(.105,0.),vec2(.006,.050))')} st-=.014+px*.2; put(m.c,mix(A,D,.8),st-.014); put(m.c,B,st); if(P.z>0.){ vec2 q=rot(.10)*(P.xy-vec2(.02,-.04)); float l=box(q,vec2(.135,.085))-.02; put(m.c,mix(A,D,.8),l-.022); put(m.c,vec3(.93,.20,.18),l); put(m.c,vec3(1.,.96,.88),star(q,.075,.45)-.004); } m.gl=.08;`,
  },
  monday: {
    f: `m.c=A; put(m.c,D,step(0.,P.z)*.0+P.y+.80+.03*sin(P.x*8.)); if(P.z>0.){ vec2 q=P.xy,e=vec2(abs(q.x),q.y); put(m.c,mix(A,D,.55),ell(e-vec2(.52,-.10),vec2(.12,.07))); float a=ell(e-vec2(.27,.12),vec2(.105,.15)); put(m.c,vec3(1.,.98,.92),a); put(m.c,B,max(a,length(e-vec2(.25,.05))-.072)); put(m.c,mix(A,D,.45),max(a-.012,.145-e.y+.0-e.x*.12)); put(m.c,B,seg(e,vec2(.15,.17),vec2(.39,.195))-.016); float y=q.y+.30-.022*sin(q.x*19.); put(m.c,B,max(abs(y)-.020,abs(q.x)-.20)); float d=length((q-vec2(.56,.40))*vec2(1.,.8))-.06; d=min(d,tri(q,vec2(.505,.42),vec2(.615,.42),vec2(.58,.56))); put(m.c,vec3(.45,.75,.98),d); put(m.c,vec3(.95,1.,1.),length(q-vec2(.545,.39))-.017); } m.gl=.7;`,
  },
  egg: {
    v: `float d=length(p-vec3(0.,0.,1.)); float y=sm(.62,.46,d); vec3 q=p*vec3(1.,1.,.93); return q+vec3(0.,0.,1.)*(y*sqrt(max(0.,1.-d*d/.42))*.20)+p*.035*sm(-.12,.05,p.z+.10*sin(atan(p.y,p.x)*5.+uS*6.));`,
    f: `float a=atan(P.y,P.x),w=P.z+.10*sin(a*5.+S*6.)+.05*sin(a*9.+2.),d=length(P-vec3(0.,0.,1.)); vec3 to=vec3(.93,.66,.36); m.c=to; put(m.c,vec3(.78,.42,.24),(vn(P*6.)-.42)*.4); put(m.c,vec3(.98,.80,.52),(.68-vn(P*7.+9.))*.4); m.gl=.1; put(m.c,mix(D,vec3(.6,.25,.15),.5),-.12-w); put(m.c,A,-.07-w); put(m.c,mix(A,vec3(.80,.74,.90),.8),abs(w-.18+.05*sin(a*4.))-.022); m.gl=mix(m.gl,.55,cut(-.07-w)); put(m.c,mix(A,B,.35),d-.60); put(m.c,B,d-.54); put(m.c,mix(B,D,.75),max(d-.54,.20-length(P.xy-vec2(-.10,.12))+.18)); m.gl=mix(m.gl,.95,cut(d-.54));`,
  },
  terrazzo: {
    f: `vec3 g=cells(P*2.6+S*11.),k=cells(P*5.2+S*5.+3.); m.c=A; put(m.c,mix(A,shade(A),.30),(vn(P*4.)-.38)*.4); float e=.10+.16*g.z; vec3 a=g.z<.33?B:g.z<.62?C:g.z<.88?D:mix(B,vec3(1.),.55); float z=k.z; put(m.c,z<.4?C:z<.7?B:D,(.42-(k.y-k.x))*.25+(z>.9?1.:0.)); put(m.c,A,.05-(g.y-g.x)); put(m.c,a,(e-(g.y-g.x))*.5); put(m.c,mix(a,vec3(1.),.22),(e+.16-(g.y-g.x))*.5+max(0.,vn(P*8.)-.5)*.2); m.gl=.85;`,
  },
  satsuma: {
    v: `float c=cos(.62),n=sin(.62); vec3 q=vec3(p.x,c*p.y+n*p.z,c*p.z-n*p.y); float r=1.-.10*sm(.80,1.,q.y); q*=vec3(1.04,.90,1.04)*r*(1.-.018*sm(.45,.6,vn(p*9.))); return vec3(q.x,c*q.y-n*q.z,c*q.z+n*q.y);`,
    f: `P.yz=vec2(cos(.62)*P.y+sin(.62)*P.z,cos(.62)*P.z-sin(.62)*P.y); vec3 g=cells(P*6.5); m.c=A; put(m.c,mix(A,D,.45),g.x-.20); put(m.c,mix(A,C,.75),length(vec2(g.x-.10,g.z))-.16); float r=length(P.xz),a=atan(P.z,P.x); if(P.y>0.){ put(m.c,mix(A,D,.6),r-.34-.05*sin(a*5.)); put(m.c,mix(B,vec3(.85,.9,.4),.35),r-.10-.07*cos(a*5.)); put(m.c,mix(B,vec3(.1,.2,.2),.5),r-.045); vec2 q=rot(.5)*(P.xz-vec2(.26,.16)); float l=max(length(q-vec2(0.,.17))-.30,length(q+vec2(0.,.17))-.30); put(m.c,B,l); put(m.c,mix(B,vec3(.85,.95,.45),.5),max(l+.02,-q.y+.01)); put(m.c,mix(B,vec3(.1,.2,.2),.4),max(l,abs(q.y)-.010)); } else put(m.c,mix(D,B,.3),r-.05); m.gl=.5;`,
  },
  maybe: {
    f: `m.c=A; put(m.c,mix(A,C,.5),(.70-vn(P*3.+S*7.))*.5); if(P.z>0.){ float r=length(P.xy); put(m.c,shade(B),r-.60); put(m.c,B,length(P.xy-vec2(-.01,.012))-.56); put(m.c,mix(A,vec3(0.),.35),r-.42); vec2 q=rot(sin(T*.7+S*9.)*.22)*P.xy; float t=tri(q,vec2(-.33,.19),vec2(.33,.19),vec2(0.,-.37))-.02; put(m.c,D,t); put(m.c,mix(D,vec3(1.),.35),max(t,-(q.y+q.x*.4-.12))); q-=vec2(0.,.045); float d=arc(rot(-.55)*(q-vec2(0.,.035)),.068,2.0)-.020; d=min(d,seg(q,vec2(.0,-.03),vec2(0.,-.075))-.020); d=min(d,length(q-vec2(0.,-.145))-.026); put(m.c,vec3(1.,.98,.92),d); } else { float r=length(P.xy); put(m.c,B,r-.44); float d=min(abs(length(P.xy-vec2(0.,.115))-.095)-.032,abs(length(P.xy+vec2(0.,.105))-.12)-.034); put(m.c,A,d); } m.gl=1.;`,
  },
  cateye: {
    glass: 1,
    f: `vec3 bg=mix(D,C,.42+.38*smoothstep(-.7,.8,O.y)); m.c=bg; float t=0.,w=0.; vec3 k=vec3(0.); float L=max(-2.*dot(lo,lr),.05); for(int i=0;i<64;i++){ vec3 p=lo+lr*(L*(float(i)+.5)/64.); p.xz=rot(p.y*1.5+S*6.)*p.xz; float a=atan(p.z,p.x),r=length(p.xz),R=.66*sqrt(max(0.,1.-p.y*p.y*1.12)),s=2.*PI/3.; float id=floor(a/s+.5); a-=id*s; float d=abs(a)*r-.085*(1.-r/max(R,.01))-.018; if(d<0.&&r<R){ k=mod(id+3.,3.)<.5?A:mod(id+3.,3.)<1.5?B:mix(A,vec3(1.,.97,.9),.8); if(r<.16) k=mix(k,vec3(1.),.5); k=r>R*.72?mix(k,D,.25):k; w=1.; break; } } m.c=mix(m.c,k,w); m.gl=1.; m.glass=1.;`,
  },
  bubble: {
    sheer: 1,
    f: `float f=vn(vec3(O.x*1.6,O.y*2.6-T*.12,O.z*1.6)+S*9.)+.5*vn(O*3.4+vec3(0.,-T*.2,4.)),b=fract(f*2.6+(1.-nv)*1.6+T*.03); vec3 k=b<.25?A:b<.5?C:b<.75?B:D; float e=min(abs(b-.25),min(abs(b-.5),abs(b-.75))); k=mix(k,vec3(1.),.34); m.c=k; m.flat_=.85; float r=1.-nv+(vn(O*4.+T*.1)-.5)*.30; m.a=r>.62?.96:r>.36?.78:.52; vec2 q=vec2(dot(O,bx),dot(O,by)); float h=max(abs(length(q-vec2(-.0,.0))-.74)-.045,-dot(normalize(q),normalize(vec2(.6,-.75)))+.90); float hh=cut(h); m.c=mix(m.c,vec3(1.),hh); m.a=max(m.a,hh*.95); m.gl=1.;`,
  },
  disco: {
    v: `return p;`,
    f: `float n=9.,la=asin(clamp(P.y,-1.,1.))/PI+.5,i=floor(la*n),lc=((i+.5)/n-.5)*PI,c=floor(2.*n*cos(lc)+.5),lo_=atan(P.z,P.x)/(2.*PI)+.5,j=floor(lo_*c); float lm=((j+.5)/c-.5)*2.*PI; vec3 tn=vec3(cos(lc)*cos(lm),sin(lc),cos(lc)*sin(lm)); vec3 wn=normalize(transpose(uInv)*tn),R=reflect(V,normalize(wn+(h33(vec3(i,j,S))-.5)*.35)); float h=h2(vec2(i,j)+S*31.); m.c=R.y>.45?C:R.y>.05?mix(A,C,.3):R.y>-.3?A:D; m.c=mix(m.c,B,step(.80,h)*step(-.3,R.y)); m.c=mix(m.c,mix(D,B,.6),step(.55,h)*step(R.y,-.3)); vec2 g=vec2(abs(fract(la*n)-.5)*PI/n,abs(fract(lo_*c)-.5)*2.*PI*cos(lc)/c); float gd=max(g.x-.5*PI/n,g.y-PI*cos(lc)/c)+.022; put(m.c,mix(D,vec3(.1,.05,.2),.5),-gd*1.); m.c=mix(m.c,m.c,1.); float s=step(.94,dot(R,uSun)*.5+.5+.12*(h-.5))+step(.985,fract(h*7.+T*.21)); m.c=mix(m.c,vec3(1.),min(s,1.)*cut(gd-.0)); m.e=vec3(.8,.75,.65)*min(s,1.)*cut(gd); m.flat_=.65; m.gl=0.;`,
  },
  glowstar: {
    v: `return p;`,
    f: `vec3 q=ico(P); vec2 u=rot(q.z*1.7+S)*q.xy; m.c=mix(A,B,.62); put(m.c,mix(A,B,.95),(vn(P*4.+S)-.40)*.4); float d=star(u,.36,.46)-.03; put(m.c,mix(B,D,.7),d-.035); put(m.c,C,d); put(m.c,A,star(u,.20,.46)-.02); float g=1.-smoothstep(.0,.6,nl*uVis); m.e=(mix(B*.35,C*.9,cut(d)))*mix(.18,.85,g); m.gl=.45;`,
  },
  jelly: {
    glass: 1,
    v: `float a=atan(p.z,p.x),f=1.-sm(.55,.95,abs(p.y)); float r=1.+.075*cos(a*7.)*f; vec3 q=p*r; q.y*=.94; q.x+=.05*sin(uT*6.+p.y*2.)*uWob*4.; return q;`,
    f: `m.c=mix(A,C,smoothstep(-.35,.55,O.y+.12*sin(O.x*5.))*.42); put(m.c,mix(A,D,.45),O.y+.45+.05*sin(O.x*7.)); mat3 W=transpose(uInv); for(int i=0;i<5;i++){ float f=float(i); vec3 c=W*((h33(vec3(f,S*9.,2.))-.5)*1.05); vec3 u=card(c); vec2 q=rot(f*1.3+S*5.)*u.xy; float d; vec3 k; if(i<2){ d=ell(q,vec2(.19,.17)); k=vec3(.98,.86,.35); put(m.c,mix(A,D,.35),d-.05); put(m.c,mix(B,D,.2),d); put(m.c,k,ell(q-vec2(-.02,.025),vec2(.13,.11))); } else if(i<4){ d=star(q,.24,.62)-.03; put(m.c,mix(A,D,.35),d-.05); put(m.c,B,d); put(m.c,mix(B,vec3(1.),.5),star(q,.12,.6)-.01); } else { d=length(q)-.16; put(m.c,mix(A,D,.35),d-.045); put(m.c,D,d); put(m.c,mix(D,vec3(1.),.55),length(q-vec2(-.05,.05))-.04); } } for(int i=0;i<7;i++){ float f=float(i); vec3 c=W*((h33(vec3(f+20.,S*3.,1.))-.5)*1.4); vec3 u=card(c); put(m.c,mix(C,vec3(1.),.4),abs(length(u.xy)-.05-.02*h1(f))-.012); } m.glass=1.; m.gl=1.;`,
  },
  globe: {
    f: `float n=vn(P*2.0+S*13.+2.)+.5*vn(P*4.3+9.)+.22*vn(P*9.); vec3 g=cells(P*2.6+4.); vec3 k=g.z<.25?B:g.z<.5?vec3(.95,.45,.36):g.z<.75?vec3(.52,.74,.42):vec3(.96,.62,.70); m.c=A; float la=P.y,lo_=atan(P.z,P.x); float lat=abs(fract(asin(clamp(P.y,-1.,1.))*6./PI+.5)-.5)*PI/6.,lon=abs(fract(lo_*12./(2.*PI))-.5)*2.*PI/12.*length(P.xz); put(m.c,mix(A,C,.55),min(lat,lon)-.007); float d=(.86-n)*.55; put(m.c,C,d-.035); put(m.c,k,d); if(d<0.) put(m.c,mix(k,vec3(.3,.15,.3),.5),(g.y-g.x)*.5-.012); float q=abs(P.y); put(m.c,vec3(1.,.99,.96),.90-q+.02*sin(lo_*7.)); put(m.c,vec3(.9,.25,.2),abs(P.y)-.012); put(m.c,vec3(.85,.62,.25),.985-q); m.gl=.75;`,
  },
  yarn: {
    v: `return p*(1.+.012*sin(p.x*40.+p.y*31.));`,
    f: `vec3 k=mix(A,D,.4); float dn=0.; for(int i=0;i<7;i++){ float f=float(i); vec3 a=normalize(h33(vec3(f*3.1,S*7.+1.,f))-.5); float d=dot(P,a),w=.20+.16*h1(f+S*5.),e=abs(d-(h1(f+9.)-.5)*.5)-w; float st=(d+.004*sin(dot(P,a.yzx)*70.))*15.; float s=abs(fract(st)-.5); vec3 c=h1(floor(st)*1.7+f)<.22?B:A; c=mix(c,C,cutw(s-.16,.06+px*8.)*.65); c=mix(c,D,cutw(.40-s,.05+px*8.)*.8); float u=fract(dot(P,normalize(cross(a,vec3(.3,.9,.1))))*13.+st); c=mix(c,D,.22*step(.75,u)*step(px,.012)); m.c=i==0?c:mix(mix(m.c,D,.55*cut(e-.03)),c,cut(e)); } m.gl=0.; m.wear=.6;`,
  },
  puffer: {
    v: `float r=1.; for(int i=0;i<20;i++){ vec3 e=dodV(i); if(e.z>.75&&abs(e.x)<.6) continue; float d=length(p-e)/.20; r+=.20*pow(max(0.,1.-d),1.1); } r+=.10*sm(.24,.0,length(p-normalize(vec3(0.,-.16,1.)))); return p*r*.95;`,
    f: `m.c=A; put(m.c,mix(A,D,.65),(.34-vn(P*vec3(4.,5.,4.)+S*5.))*-.4*step(0.,-1.)+(.63-vn(P*4.4+S*5.))*.4); float b=P.y+.12+.06*sin(P.x*6.)-.22*P.z; put(m.c,B,b); for(int i=0;i<20;i++){ float a=.5773503,bb=.3568221,c=.9341724; float s=(i&1)==0?1.:-1.,t=(i&2)==0?1.:-1.; vec3 e=i<8?vec3(s*a,t*a,(i&4)==0?a:-a):i<12?vec3(0.,s*bb,t*c):i<16?vec3(s*bb,t*c,0.):vec3(t*c,0.,s*bb); if(e.z>.75&&abs(e.x)<.6) continue; put(m.c,C,length(P-e)-.085); }
     if(P.z>0.){ vec2 e=vec2(abs(P.x),P.y); put(m.c,vec3(1.,.99,.95),length(e-vec2(.47,.24))-.20); put(m.c,vec3(.13,.08,.2),length(e-vec2(.43,.21))-.125); put(m.c,vec3(1.),length(e-vec2(.385,.27))-.040); put(m.c,mix(A,D,.75),max(length(e-vec2(.47,.24))-.215,.375-e.y+(e.x-.47)*.35)); put(m.c,vec3(1.,.55,.5),ell(e-vec2(.62,-.04),vec2(.10,.06))); vec2 q=P.xy+vec2(0.,.15); put(m.c,mix(D,vec3(.9,.35,.35),.5),ell(q,vec2(.13,.095))); put(m.c,vec3(.25,.08,.2),ell(q,vec2(.065,.045))); } float f=ell((P.zy-vec2(-.12,-.05))*rot(.3),vec2(.26,.17)); if(abs(P.x)>.6){ put(m.c,mix(A,D,.8),f); put(m.c,C,max(f+.03,abs(fract((P.z*.9+P.y*.4)*9.)-.5)*.11-.016)); } m.gl=.6;`,
  },
  glitter: {
    glass: 1,
    f: `m.c=mix(A,C,.18+.35*smoothstep(-.6,.7,O.y)); put(m.c,mix(A,D,.35),O.y+.50+.05*sin(O.x*6.)); mat3 W=transpose(uInv); for(int k=0;k<3;k++){ float r=.94-.2*float(k),b=dot(lo,lr),q=b*b-(1.-r*r); if(q<0.) break; vec3 p=lo+lr*(-b-sqrt(q)),g=cells(p*(5.+2.*float(k))+S*7.); float tw=step(.72,fract(g.z*9.+dot(P,vec3(1.3,.7,2.1))*1.7+T*.05)); vec3 kk=g.z<.4?B:g.z<.75?C:vec3(1.); float d=g.x-.17-.10*g.z; put(m.c,mix(mix(A,kk,.75),vec3(1.),tw*.8),d*.3); m.e+=vec3(.6,.55,.45)*tw*cut(d*.3)*.6; } for(int i=0;i<9;i++){ float f=float(i); vec3 c=(h33(vec3(f*2.,S*13.,5.))-.5)*1.25; c.y+=.05*sin(T*.8+f); vec3 u=card(W*c); vec2 q=rot(f*2.+T*.15*(h1(f)-.5))*u.xy; q.x/=.45+.55*abs(cos(T*.4+f*1.7+dot(P.xy,vec2(1.)))); float s=.13+.07*h1(f+3.),d=i%3==0?star(q,s*1.3,.48)-.015:i%3==1?min(length(q-vec2(s*.36,s*.2)),length(q-vec2(-s*.36,s*.2)))-s*.48:length(q)-s*.55; if(i%3==1) d=min(d,tri(q,vec2(-s*.82,s*.08),vec2(s*.82,s*.08),vec2(0.,-s*.9))); vec3 kk=i%3==0?B:i%3==1?mix(A,vec3(1.,.2,.3),.5):vec3(1.,.98,.9); put(m.c,mix(A,D,.6),d-.028); put(m.c,kk,d); } m.glass=1.; m.gl=1.;`,
  },
  cactus: {
    v: `float a=atan(p.z,p.x),l=length(p.xz); float r=1.+.085*cos(a*9.)*sm(.08,.5,l); r-=.10*sm(.80,1.,p.y); float f=sm(.44,.30,l)*step(0.,p.y); r+=f*(.17+.07*cos(a*6.)); return p*r;`,
    f: `float a=atan(P.z,P.x),l=length(P.xz),k=cos(a*9.); m.c=A; put(m.c,mix(A,D,.75),(k+.62)*.09*max(l,.1)*1.2); put(m.c,mix(A,C,.75),(.72-k)*.09); float y=fract(asin(clamp(P.y,-1.,1.))*4.6),g=fract(a*9./(2.*PI)+.5)-.5; vec2 q=vec2(g*2.*PI/9.*l,(y-.5)/4.6); float s=min(seg(q,vec2(-.055,-.045),vec2(.055,.045)),min(seg(q,vec2(.055,-.045),vec2(-.055,.045)),seg(q,vec2(0.,-.065),vec2(0.,.065))))-.010; if(l>.35) put(m.c,vec3(1.,.97,.86),s); if(P.y>0.){ float r=l-.36-.055*cos(a*6.); put(m.c,mix(A,D,.8),r-.04); put(m.c,B,r); put(m.c,mix(B,vec3(1.),.45),abs(fract(a*6./(2.*PI))-.5)*l*1.-.02+step(l,.16)); put(m.c,mix(B,vec3(.5,.05,.4),.55),l-.17); put(m.c,vec3(1.,.83,.25),l-.115); } m.gl=.35;`,
  },
  eyeball: {
    v: `return p;`,
    f: `vec3 g=normalize(uGaze); vec3 u=normalize(cross(vec3(.02,1.,.01),g)),v=cross(g,u); vec2 q=vec2(dot(P,u),dot(P,v)); float r=length(q)+(dot(P,g)<0.?9.:0.),a=atan(q.y,q.x); m.c=C; float ve=vn(P*4.5+S*5.),vd=abs(ve-.5)*.4-.012*(1.-clamp(dot(P,g)*1.2,0.,1.)); put(m.c,mix(C,D,.28),(-.25-dot(P,g)+.15*vn(P*3.))*.8); if(dot(P,g)<.45) put(m.c,D,vd); put(m.c,mix(A,vec3(.08,.05,.2),.72),r-.50); put(m.c,A,r-.455); float f=n2(vec2(a*7.,S*20.)); put(m.c,mix(A,B,.8),max(r-.41+.10*f,.0)); put(m.c,mix(B,vec3(1.),.35),max(r-.44,.34+.05*f-r)+max(0.,dot(normalize(q+1e-4),vec2(.5,.85))*.3)); put(m.c,vec3(.06,.03,.13),r-.235-.02*sin(T*.9)); put(m.c,vec3(1.),box(rot(.3)*(q-vec2(-.15,.17)),vec2(.055,.04))-.02); put(m.c,mix(B,vec3(1.),.7),length(q-vec2(.13,-.14))-.034); m.gl=.75; m.wear=.6;`,
  },
  geode: {
    v: `vec3 d=normalize(vec3(.1,.18,1.)); vec3 g=cells(p*2.4+uS*5.); float n=.12*g.z+.10*(g.y-g.x)-.05*vn(p*6.); vec3 q=p*(.96+n); float k=dot(q,d); return k>.42?q-d*(k-.42)*1.0:q;`,
    f: `vec3 d=normalize(vec3(.1,.18,1.)),u=normalize(cross(vec3(0,1,0),d)),v=cross(d,u); float k=dot(P,d); vec3 fN=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(fN,V)>0.) fN=-fN; m.c=A; put(m.c,mix(A,D,.35),(vn(P*4.)-.42)*.4); put(m.c,mix(A,vec3(1.,.95,.85),.35),(.64-vn(P*5.+3.))*.4); m.gl=.08;
     if(k>.42){ vec2 q=vec2(dot(P,u),dot(P,v))/k*.42; float a=atan(q.y,q.x),r=length(q)+.05*sin(a*3.+S*6.)+.03*sin(a*7.+1.); m.c=mix(A,D,.5); N=mix(N,d,0.); put(m.c,vec3(1.,.95,.86),r-.82); put(m.c,D,r-.75); put(m.c,mix(B,D,.35),r-.70); put(m.c,mix(B,C,.6),r-.64); put(m.c,mix(B,D,.55),r-.60); if(r<.60){ vec3 g=cells(vec3(q*5.2,S*5.)); float ang=g.z*6.28; vec2 w=vec2(cos(ang),sin(ang)); float s=dot(fract(q*5.2)-.5,w); vec3 c=g.z<.3?B:g.z<.55?mix(B,C,.55):g.z<.8?mix(B,D,.45):C; c=mix(c,c*1.18+.06,step(0.,s)); put(c,D,(g.y-g.x)*.12-.010); c=mix(c,D,smoothstep(.32,.0,r)*.45); float tw=step(.80,fract(g.z*5.+dot(V,uSun)*3.+T*.06)); m.c=mix(m.c,mix(c,vec3(1.),tw*.7),cut(r-.585)); m.e=C*tw*.55+B*.20; } m.flat_=.72; m.gl=.5; }`,
  },
  lava: {
    v: `vec3 g=cells(p*2.1+uS*7.); return p*(.955+.075*sm(.05,.24,g.y-g.x));`,
    f: `vec3 g=cells(P*2.1+S*7.); float e=g.y-g.x+(vn(P*9.)-.5)*.10,pu=.5+.5*sin(T*1.6+g.z*4.); m.c=A; put(m.c,mix(A,vec3(.55,.30,.45),.55),(.36+.2*g.z-e)*-.5); put(m.c,mix(A,D,.55),(e-.27)*.5); float h=.17+.03*pu; vec3 k=D; put(k,B,(e-h*.72)*.5); put(k,C,(e-h*.36)*.5); float z=cut((e-h)*.5); m.c=mix(m.c,k,z); m.e=k*z*(.75+.35*pu); m.flat_=z; m.gl=.15; m.wear=.5;`,
  },
  snowglobe: {
    glass: 1,
    f: `m.c=mix(D,A,smoothstep(-.35,.45,O.y)); put(m.c,mix(A,vec3(1.),.35),max(.10-O.y+.05*sin(O.x*4.),O.y-.62)); vec3 q=card(F*.42); put(m.c,mix(A,D,.45),q.y+.30-.22*exp(-pow((q.x-.45)*2.6,2.))-.16*exp(-pow((q.x+.55)*3.,2.))); q=card(F*.12+bx*.30-by*.12); vec3 gn=vec3(.18,.42,.42); for(int i=0;i<3;i++){ float f=float(i); float t=tri(q.xy-vec2(0.,.02+f*.16),vec2(-.21+f*.045,-.08),vec2(.21-f*.045,-.08),vec2(0.,.17)); put(m.c,gn,t); put(m.c,vec3(1.),max(t,-(q.y-.02-f*.16-.035+.02*sin(q.x*30.)))); }
     q=card(-bx*.20-by*.20-F*.10); float w=box(q.xy,vec2(.23,.17)); put(m.c,vec3(1.,.88,.70),w); put(m.c,vec3(.86,.62,.60),max(w,q.x-.0+.10)*1.+0.*q.y); vec2 z=q.xy-vec2(.07,-.0); float wi=box(z,vec2(.065,.07)); put(m.c,vec3(1.,.80,.30),wi); m.e=vec3(1.,.62,.15)*cut(wi)*.8; put(m.c,B,min(abs(z.x),abs(z.y))-.010+max(0.,wi)*9.); float ro=tri(q.xy,vec2(-.33,.15),vec2(.33,.15),vec2(0.,.44)); put(m.c,B,ro); put(m.c,vec3(1.),max(ro-.02,-(q.y-.26+.03*sin(q.x*20.)-abs(q.x)*-.55-.10))); put(m.c,mix(B,D,.4),box(q.xy-vec2(.17,.38),vec2(.035,.09))); put(m.c,vec3(1.),box(q.xy-vec2(.17,.475),vec2(.045,.018)));
     q=card(-F*.30); put(m.c,vec3(1.,.99,.97),q.y+.34-.06*sin(q.x*3.+.6)); put(m.c,mix(A,vec3(1.),.45),q.y+.50-.05*sin(q.x*4.+2.)); for(int i=0;i<26;i++){ float f=float(i); float y=fract(h1(f+3.)-T*(.05+.05*h1(f)))*1.9-.95; vec3 u=card(bx*((h1(f+7.)-.5)*1.5+.07*sin(T*.7+f))+by*y+F*(h1(f+11.)-.5)*1.1); put(m.c,vec3(1.),length(u.xy)-.018-.022*h1(f+1.)); } m.glass=1.; m.gl=1.;`,
  },
  mercury: {
    v: `return p*(1.-.012*(1.-sm(.0,.075,abs(p.y))));`,
    f: `float n=vn(P*1.7+S*9.)*.62+vn(P*4.2+3.)*.26+vn(P*11.+7.)*.12,gr=vn(P*24.+S)*.6+vn(P*47.)*.4; n+=(gr-.5)*.16; m.c=A; put(m.c,mix(A,B,.42),(.445-n)*.45); put(m.c,mix(A,B,.80),(.365-n)*.45); put(m.c,mix(B,D,.35),(.285-n)*.45); put(m.c,mix(A,C,.38),(n-.525)*-.45); put(m.c,mix(A,C,.72),(n-.595)*-.45);
     // light flecks, thrown out by small hits, and the grain of the print
     vec3 q1=cells(P*5.2+S*5.+vec3(gr*.35)),q2=cells(P*11.+S); put(m.c,mix(m.c,C,.72),q1.x-.13+step(q1.z,.45)); put(m.c,mix(m.c,C,.45),q2.x-.17+step(q2.z,.62)); put(m.c,mix(m.c,B,.45),(.27-gr)*.25); put(m.c,mix(m.c,C,.30),(gr-.73)*-.25);
     // two halves pressed together: wrinkles run up to the seam, and the skin folds a little over it
     float y=abs(P.y),th=atan(P.x,P.z),wr=vn(vec3(P.x*30.,y*7.,P.z*30.)); put(m.c,mix(m.c,B,.40),max(y-.20,.34-wr)*.4); put(m.c,mix(m.c,C,.34),max(P.y-.034+.012*sin(th*9.),.012-P.y)); put(m.c,mix(B,D,.75),y-.011-px*.12);
     // its name, small and black, just above the seam
     if(P.z>.3){ vec2 q=vec2(th,P.y-.105)*.62; float d=min(min(seg(q,vec2(-.210,0.),vec2(-.210,.075)),seg(q,vec2(-.210,.075),vec2(-.178,.018))),min(seg(q,vec2(-.178,.018),vec2(-.146,.075)),seg(q,vec2(-.146,.075),vec2(-.146,0.)))); vec2 w=q-vec2(-.098,.024); d=min(d,max(abs(length(w)-.022),-max(max(-w.x,w.y+.003),-(w.y+.016)))); d=min(d,seg(q,vec2(-.118,.024),vec2(-.078,.024))); w=q-vec2(.006,.024); d=min(d,max(abs(length(w)-.022),-max(.010-w.x,abs(w.y)-.013))); vec2 q3=vec2(q.x<.092?q.x:q.x-.158,q.y); d=min(d,min(seg(q3,vec2(-.056,0.),vec2(-.056,.046)),min(seg(q3,vec2(-.056,.030),vec2(-.043,.045)),seg(q3,vec2(-.043,.045),vec2(-.032,.044))))); d=min(d,min(min(seg(q,vec2(.044,.046),vec2(.045,.014)),seg(q,vec2(.045,.014),vec2(.058,.001))),min(seg(q,vec2(.058,.001),vec2(.080,.014)),seg(q,vec2(.081,.046),vec2(.081,0.))))); d=min(d,min(seg(q,vec2(.142,.046),vec2(.161,.002)),min(seg(q,vec2(.181,.046),vec2(.154,-.024)),seg(q,vec2(.154,-.024),vec2(.142,-.026))))); put(m.c,vec3(.10,.05,.06),(d-.0062)*1.6); } m.gl=.85;`,
  },
  bluebird: {
    v: `${KNIT('p')} ${BIRD('p')} float bare=sm(.17,.23,de)*sm(.22,.28,db)*sm(.19,.25,df)*sm(.18,.26,dw); float r=.95+.105*(kn-.5)*bare; r+=.13*sqrt(max(0.,1.-de*de/.0400)); r+=.11*sqrt(max(0.,1.-db*db/.0676)); r+=.17*sqrt(max(0.,1.-df*df/.0529))+.25*sqrt(max(0.,1.-dw*dw/.0484)); return p*r*vec3(1.-.05*p.y,.97,1.-.05*p.y);`,
    f: `${KNIT('P')} ${BIRD('P')} float fz=vn(P*vec3(46.,60.,46.)),near=step(px,.03); m.c=mix(A,D,.10); put(m.c,mix(A,D,.75),(kn-.42+(fz-.5)*.20)*.4); put(m.c,mix(A,C,.75),(.90-kn+(vn(P*19.)-.5)*.34)*.4); m.c=mix(m.c,C,step(.70,fz)*near*.45); m.c=mix(m.c,C,smoothstep(.45,.10,nv+(fz-.5)*.3)*.55); m.gl=0.;
     float w=dw-.215; put(m.c,mix(A,D,.75),w-.035); put(m.c,mix(A,C,.35+.4*step(.55,fz)*near),w); vec3 y=mix(B,vec3(1.,.95,.62),step(.62,fz)*near*.5+.25*step(.55,vn(P*13.))),yd=vec3(.86,.58,.16); float b=min(db-.245,df-.220); put(m.c,mix(A,D,.75),b-.030); put(m.c,mix(B,yd,.6),b); put(m.c,y,b+.030);
     float i=de-.195; put(m.c,mix(A,D,.85),i-.026); put(m.c,vec3(.075,.06,.10),i); put(m.c,vec3(.15,.13,.22),max(i+.035,.10-length(e-normalize(vec3(.49,.12,.86))))); put(m.c,vec3(1.),length((P-normalize(vec3(P.x>0.?.43:-.51,.15,.87)))*vec3(1.,1.3,1.))-.040); put(m.c,vec3(1.),length(P-normalize(vec3(P.x>0.?.53:-.41,.0,.86)))-.017); m.gl=mix(0.,.95,cut(i));`,
  },
  callisto: {
    v: `float r=1.; for(int i=0;i<12;i++){ vec3 e=icoV(i); float h=h3v(e*3.+uS*9.+1.),w=.12+.17*h,d=length(p-normalize(e+(h-.5)*.6))/w; r-=.040*(1.-sm(.55,.85,d))-.018*sm(.62,.95,d)*(1.-sm(.95,1.2,d)); } float rc=length(p-normalize(vec3(.35,.42,.84))); r-=.035*(1.-sm(.08,.13,rc)); return p*r;`,
    f: `vec3 ho=vec3(.97,.74,.50); m.c=A; put(m.c,mix(A,B,.60),(.54-vn(P*1.7+S*9.+3.)+(vn(P*6.)-.5)*.14)*.6); put(m.c,mix(A,ho,.38),(vn(P*1.5+8.+S*5.)-.38)*.6);
     vec3 cc=normalize(vec3(-.78,-.16,.60)); float cd=length(P-cc)+.05*(vn(P*7.)-.5); put(m.c,mix(B,D,.25),cd-.50); put(m.c,mix(A,ho,.62),cd-.465); put(m.c,mix(A,ho,.30),abs(cd-.33)-.012); put(m.c,mix(A,ho,.30),abs(cd-.20)-.010);
     // the young crater: thin bright rays, half round the ball, under all the others
     vec3 rc=normalize(vec3(.35,.42,.84)),ru=normalize(cross(vec3(0,1,0),rc)),rv=cross(rc,ru); vec2 w2=normalize(vec2(dot(P,ru),dot(P,rv))+1e-5); float rl=length(P-rc),ry=vn(vec3(w2*11.,2.+S)),rz=vn(vec3(w2*5.+9.,7.)); put(m.c,mix(A,C,.72),(rl-.20-1.5*smoothstep(.60,.92,ry)*(.45+.9*rz))*.35);
     vec3 sc=cells(P*4.4+S*3.); float no=step(sc.z,.42); put(m.c,mix(A,C,.55),sc.x-.215+no); put(m.c,mix(B,D,.22),sc.x-.155+no);
     const float g=.8506508,k=.5257311; vec3 sl=uInv*uSun; for(int i=0;i<12;i++){ float s=(i&1)==0?1.:-1.,t=(i&2)==0?1.:-1.; vec3 e=i<4?vec3(0.,s*k,t*g):i<8?vec3(s*k,t*g,0.):vec3(t*g,0.,s*k); float h=h3(e*3.+S*9.+1.),w=.12+.17*h; vec3 c=normalize(e+(h-.5)*.6); float d=length(P-c); put(m.c,mix(A,C,.75),d-w); put(m.c,mix(B,D,.42),d-w*.80); put(m.c,mix(A,B,.45),length(P-c-(sl-c*dot(sl,c))*w*-.22)-w*.60); }
     put(m.c,C,rl-.165); put(m.c,mix(B,D,.35),rl-.110); put(m.c,C,rl-.030); m.gl=.10;`,
  },
  moon: {
    v: `float r=1.; for(int i=0;i<12;i++){ vec3 e=icoV(i); float h=h3v(e*3.+uS*9.+1.),w=.18+.24*h,d=length(p-normalize(e+(h-.5)*.5))/w; r-=.055*(1.-sm(.55,.85,d))-.025*sm(.62,.95,d)*(1.-sm(.95,1.2,d)); } return p*r;`,
    f: `m.c=A; put(m.c,B,(.60-vn(P*1.9+S*9.+3.)+(vn(P*7.)-.5)*.12)*.6); const float g=.8506508,k=.5257311; for(int i=0;i<12;i++){ float s=(i&1)==0?1.:-1.,t=(i&2)==0?1.:-1.; vec3 e=i<4?vec3(0.,s*k,t*g):i<8?vec3(s*k,t*g,0.):vec3(t*g,0.,s*k); float h=h3(e*3.+S*9.+1.),w=.18+.24*h; vec3 c=normalize(e+(h-.5)*.5); float d=length(P-c); put(m.c,C,d-w); put(m.c,mix(B,D,.40),d-w*.80); vec3 sl=uInv*uSun; put(m.c,mix(A,B,.45),length(P-c-(sl-c*dot(sl,c))*w*-.22)-w*.62); }
     vec3 d=normalize(vec3(.35,.25,1.)),u=normalize(cross(vec3(0,1,0),d)),v=cross(d,u); if(dot(P,d)>.3){ vec2 q=rot(.6)*vec2(dot(P,u),dot(P,v)); float b=box(q,vec2(.30,.085))-.07; put(m.c,mix(D,B,.3),b-.02); put(m.c,vec3(1.,.62,.55),b); put(m.c,vec3(1.,.84,.76),box(q,vec2(.105,.12))-.01); vec2 h=abs(q)-vec2(.26,0.); put(m.c,vec3(.85,.40,.42),length(vec2(abs(h.x)-.045,h.y-.05))-.014); put(m.c,vec3(.85,.40,.42),length(vec2(abs(h.x)-.045,h.y-.0))-.014); } m.gl=.05; m.e=A*.10;`,
  },
  maneki: {
    v: `float r=1.; ${ears('.56', '.79', '.14', '.66', '.40')} float d=length(p-normalize(vec3(.66,.20,.72))); r+=.16*sm(.30,.12,d); vec3 q=p*r; q.y*=.98; return q;`,
    f: `m.c=A; float dk=step(A.r+A.g+A.b,1.2); vec3 ink=mix(vec3(.18,.10,.22),vec3(1.,.93,.85),dk); vec3 e2=normalize(vec3(.52,.80,.16)); float ed=length(vec3(abs(P.x),P.yz)-e2); vec3 pat=mix(vec3(1.,.55,.22),vec3(1.,.95,.88),dk); put(m.c,pat,length(P-normalize(vec3(-.55,.62,-.35)))-.55+.05*sin(P.y*14.)); put(m.c,mix(pat,vec3(.25,.13,.2),.8*(1.-dk)),length(P-normalize(vec3(.75,.45,-.55)))-.42+.04*sin(P.x*15.)); put(m.c,D,max(ed-.17,.20-P.z-(P.y-.8)*.4)); put(m.c,B,abs(P.y+.55+.10*P.z)-.085);
     if(P.z>0.){ vec2 q=P.xy,e=vec2(abs(q.x),q.y); put(m.c,D,ell(e-vec2(.47,-.08),vec2(.12,.075))); put(m.c,ink,arc(e-vec2(.30,.08),.105,1.15)-.024); put(m.c,mix(B,vec3(1.,.5,.5),.3),tri(q,vec2(-.055,.02),vec2(.055,.02),vec2(0.,-.045))-.012); put(m.c,ink,arc(vec2(abs(q.x)-.065,-(q.y+.075)),.065,1.4)-.015); put(m.c,ink,min(seg(e,vec2(.44,.02),vec2(.70,.07)),seg(e,vec2(.44,-.05),vec2(.70,-.06)))-.011); float pd=length(P-normalize(vec3(.66,.20,.72))); put(m.c,mix(A,ink,.35),abs(pd-.235)-.012); put(m.c,A,pd-.22); vec3 pq=P-normalize(vec3(.66,.20,.72)); put(m.c,D,length(pq+vec3(0.,.03,0.))-.065); for(int i=-1;i<2;i++) put(m.c,D,length(pq-vec3(float(i)*.075,.085-abs(float(i))*.025,0.))-.030); float bl=length(q-vec2(0.,-.645))-.14; put(m.c,mix(C,vec3(.6,.2,.1),.6),bl-.018); put(m.c,C,bl); put(m.c,mix(C,vec3(.6,.2,.1),.75),max(bl,min(abs(q.y+.63)-.012,max(abs(q.x)-.014,q.y+.66)))); } m.gl=.8;`,
  },
  cloud: {
    v: `float r=.86; for(int i=0;i<12;i++){ vec3 e=icoV(i); float h=h3v(e*5.+uS*3.),w=.52+.12*h,d=length(p-normalize(e+vec3(h-.5,0.,.5-h)*.35)); r=max(r,.86+(.17+.05*h)*sqrt(max(0.,1.-d*d/(w*w)))); } return p*r;`,
    f: `float u=N.y*.75+P.y*0.+O.y*.35+(vn(P*3.4+S)-.5)*.30; m.c=mix(A,D,.45); put(m.c,A,(-.35-u)*.5); put(m.c,C,(.18-u)*.5); put(m.c,B,(.62-u)*.5); float ti=fract(T*.23+S),fl=step(ti,.05)+step(.09,ti)*step(ti,.13); if(P.z>0.){ vec2 q=P.xy,e=vec2(abs(q.x),q.y); vec3 ink=vec3(.16,.10,.30); put(m.c,mix(A,vec3(1.,.55,.70),.6),ell(e-vec2(.46,-.04),vec2(.11,.065))); put(m.c,vec3(1.,.99,.94),max(length(e-vec2(.26,.09))-.135,q.y-.13-(e.x-.26)*-.35)); put(m.c,ink,max(length(e-vec2(.25,.075))-.082,q.y-.12-(e.x-.26)*-.35)); put(m.c,vec3(1.),length(e-vec2(.225,.075))-.022); put(m.c,ink,seg(e,vec2(.12,.125),vec2(.41,.225).yx*0.+vec2(.40,.09))*0.+seg(e,vec2(.11,.155),vec2(.41,.075))-.024); put(m.c,ink,arc(q-vec2(0.,-.215),.095,1.)-.020); }
     vec2 z=vec2(atan(P.x,-P.z),P.y); float b=min(tri(z,vec2(-.10,.34),vec2(.16,.34),vec2(-.16,-.04)),tri(z,vec2(.18,.06),vec2(-.10,.06),vec2(-.06,-.48))); vec3 yl=vec3(1.,.86,.25); if(P.z<.2){ put(m.c,D,b-.035); put(m.c,yl,b); m.e=yl*cut(b)*(.35+fl); } m.e+=vec3(.30,.28,.45)*fl; m.c=mix(m.c,vec3(1.),fl*.35); m.flat_=.45; m.gl=0.; m.wear=.3;`,
  },
  mended: {
    f: `vec3 q=P*1.35+S*8.+vn(P*3.)*.25,g=cells(q); m.c=A; put(m.c,mix(A,C,.8),(.60-vn(P*2.4+S*3.))*.6); float dr=P.y-.38-.16*sin(atan(P.z,P.x)*5.+S*3.)-.10*sin(atan(P.z,P.x)*9.+1.); put(m.c,mix(D,C,.25),-dr-.022); put(m.c,D,-dr); put(m.c,mix(D,C,.35),max(-dr+.03,abs(P.y-.72)-.05)); float d=(g.y-g.x)*.5; put(m.c,mix(D,vec3(.45,.15,.1),.6),d-.058); put(m.c,mix(B,vec3(.9,.45,.1),.45),d-.044); put(m.c,B,d-.030+.012*vn(P*20.)); put(m.c,vec3(1.,.96,.72),abs(d-.012)-.008+max(0.,.45-vn(P*7.))*.1); m.e=B*cut(d-.036)*.16; m.gl=.95;`,
  },
  terrarium: {
    glass: 1,
    f: `m.c=mix(C,vec3(.55,.82,.86),smoothstep(-.1,.8,O.y)); vec3 q=card(F*.45); put(m.c,mix(vec3(.55,.82,.86),D,.35),q.y+.22-.30*exp(-pow((q.x+.35)*2.2,2.))-.18*exp(-pow((q.x-.5)*2.6,2.))); put(m.c,vec3(1.,.93,.80),length(q.xy-vec2(.36,.36))-.13); q=card(F*.15); float hl=q.y+.36-.16*cos(q.x*1.9+.3); put(m.c,mix(A,D,.45),hl); put(m.c,A,hl+.05+.02*sin(q.x*17.));
     q=card(bx*.36-by*.17+F*.12); vec3 rd_=vec3(.92,.24,.17); float to=min(box(vec2(abs(q.x)-.115,q.y),vec2(.018,.15)),min(box(q.xy-vec2(0.,.095),vec2(.15,.014)),box(q.xy-vec2(0.,.155+q.x*q.x*.9),vec2(.19,.022)))); put(m.c,rd_,to); q=card(-bx*.12-by*.05-F*.10); vec3 bk=vec3(.40,.20,.20); vec2 z=q.xy; float tr=min(seg(z,vec2(.02,-.34),vec2(-.10,-.10)),min(seg(z,vec2(-.10,-.10),vec2(.06,.12)),min(seg(z,vec2(-.05,-.02),vec2(-.30,.10)),seg(z,vec2(.0,.03),vec2(.24,.08)))))-.036+z.y*.03; put(m.c,bk,tr); put(m.c,mix(bk,vec3(1.,.6,.4),.45),tr+.02+max(0.,z.x+.04+z.y*.2)); for(int i=0;i<4;i++){ float f=float(i); vec2 c=i==0?vec2(-.32,.17):i==1?vec2(.05,.29):i==2?vec2(.30,.15):vec2(-.12,.33); float sw=.012*sin(T*1.1+f),r=i==1?.21:.17; vec2 w=z-c-vec2(sw,0.); float bu=ell(w,vec2(r*1.25,r*.78))+.018*sin(atan(w.y,w.x)*7.+f*2.); put(m.c,mix(B,D,.45),bu); put(m.c,B,max(bu,-(w.y+.03-.02*sin(w.x*24.)))); put(m.c,mix(B,vec3(1.,.95,.9),.65),max(bu+.025,-(w.y-.045-.03*sin(w.x*18.+f)+w.x*.35))); }
     q=card(-F*.36); float fg=q.y+.50-.07*sin(q.x*3.2+1.); put(m.c,mix(A,vec3(.95,.95,.45),.38),fg); put(m.c,vec3(.96,.86,.68),max(fg+.0,abs(q.x-.12-(q.y+.5)*.9)-.07-.2*max(0.,-q.y-.5))); put(m.c,D,ell(q.xy-vec2(-.36,-.45),vec2(.12,.075))); put(m.c,mix(D,vec3(1.),.35),ell(q.xy-vec2(-.38,-.425),vec2(.075,.035))); for(int i=0;i<10;i++){ float f=float(i),y=.6-fract(h1(f)+T*(.045+.03*h1(f+2.)))*1.2; vec3 u=card(bx*((h1(f+5.)-.5)*1.3+.12*sin(T*.9+f*2.))+by*y+F*(h1(f+9.)-.6)*.7); put(m.c,mix(B,vec3(1.),.45),ell(rot(T+f)*u.xy,vec2(.030,.017))); } m.glass=1.; m.gl=1.;`,
  },
  galaxy: {
    glass: 1,
    f: `m.c=D; put(m.c,mix(D,B,.32),(.55-vn(O*2.2+S*5.+T*.02))*.7); for(int k=0;k<2;k++){ vec3 g=cells(lo*(4.+3.*float(k))+S*9.+lr*.6*float(k)); float s=g.x-.05-.07*step(.8,g.z); put(m.c,g.z<.5?C:mix(B,vec3(1.),.6),s*.25); m.e+=C*cut(s*.25)*.35*step(.55,fract(g.z*13.+T*.12)); } vec3 n=normalize(by*.80-F*.62+bx*.24); float t=dot(-O,n)/dot(rd,n); vec3 h=O+rd*t; if(t>0.&&dot(h,h)<.92){ vec3 u=normalize(cross(n,bx)),v=cross(n,u); vec2 q=vec2(dot(h,u),dot(h,v)); float r=length(q),a=atan(q.y,q.x)+3.6*log(r+.10)-T*.35,k=cos(a*2.),w=(n2(q*7.+S*9.)-.5)*.55; float d1=(-.42+r*.95-k*.55+w*.6)*.3; float ed=(r-.86+w*.1); d1=max(d1,ed); put(m.c,mix(B,D,.35),d1-.055); put(m.c,B,d1); put(m.c,A,d1+.07+w*.05); put(m.c,mix(A,C,.75),d1+.14+w*.06); float co=ell(q,vec2(.20,.20)); put(m.c,mix(A,C,.6),co-.05-w*.05); put(m.c,vec3(1.,.98,.9),co+.05); m.e+=mix(B,A,.6)*cut(d1)*.45+C*cut(co)*.8; } m.glass=1.; m.gl=1.;`,
  },
  window: {
    f: `vec3 z=P; float s=z.z<0.?-1.:1.,la=acos(min(abs(z.z),1.)),a=atan(z.y,z.x*s),n; vec3 k; float d,r=la; vec3 pal[6]=vec3[6](A,B,C,vec3(.95,.45,.62),vec3(.22,.66,.56),vec3(1.,.92,.75)); float w8=2.*PI/8.,q8=mod(a,w8)-w8*.5,i8=floor(a/w8),sr=sin(r); d=abs(r-.24); if(r<.24){ k=C; d=min(d,9.); } else { float pet=.80-.20*pow(abs(q8/(w8*.5)),1.6); if(r<pet){ k=mod(i8+20.,2.)<.5?A:pal[3]; d=min(d,min((pet-r),(w8*.5-abs(q8))*sr)); float inn=ell(vec2(q8*sr,r-.52),vec2(.075,.14)); d=min(d,abs(inn)); if(inn<0.) k=C; } else if(r<1.02){ k=mod(i8+20.,2.)<.5?B:pal[4]; k=mod(a+w8*.5,w8)>w8*.5?k:mix(k,pal[5],.0); d=min(min(r-pet,1.02-r),abs(q8)*sr); } else { float w=2.*PI/16.,q=mod(a,w)-w*.5,i=floor(a/w); d=min(r-1.02,min((w*.5-abs(q))*sr,PI*.5-r)); float tp=box(vec2(q*sr,r-1.30),vec2(.045,.12))-.05; k=mod(i+32.,3.)<.5?B:mod(i+32.,3.)<1.5?pal[5]:A; d=min(d,abs(tp)); if(tp<0.) k=mod(i+32.,2.)<.5?C:pal[4]; } } float g=vn(P*5.+S*4.); vec3 gl=k; gl=mix(gl,gl*1.15+.07,step(.55,g)); gl=mix(gl,shade(gl),step(g,.34)*.35); float bk=smoothstep(-.1,.7,dot(O,normalize(-uSun+F*-.5))+(g-.5)*.3); m.c=gl; m.e=gl*(.10+.55*bk*uVis+.12); float ld=d-.026; put(m.c,mix(D,vec3(1.,.8,.6),.35),ld-.0); m.c=mix(m.c,D,cut(d-.021)); m.e*=1.-cut(ld); m.flat_=.30*(1.-cut(ld)); m.gl=1.; m.wear=.7;`,
  },
  moonjelly: {
    glass: 1,
    f: `m.c=mix(D,mix(D,B,.42),smoothstep(-.5,.8,O.y+.1*sin(O.x*4.))); for(int i=0;i<4;i++){ float f=float(i); vec2 a=vec2((f-1.5)*.36,1.1); vec3 q=card(F*.5); float w=abs(q.x-a.x+(q.y)*.32)-.05-.02*sin(T*.5+f*2.); put(m.c,mix(m.c,B,.22),max(w,-q.y-.30)); } for(int j=0;j<3;j++){ float f=float(j); float pu=sin(T*(1.5-.2*f)+f*2.1),y=j==0?.10+.05*sin(T*.75):(j==1?.42:-.15)+.04*sin(T*.6+f); vec3 q=card((j==0?vec3(0.):j==1?-bx*.52+F*.35:bx*.54+F*.42)+by*y); float s=j==0?1.:.36; vec2 z=q.xy/s; z.x/=1.-.10*pu; z.y/=1.+.10*pu; float bw=.44; float te=9.; if(j==0){ for(int i=0;i<7;i++){ float k=(float(i)-3.)*.115; float x=z.x-k*(1.+.4*z.y)-.055*sin(z.y*9.+T*2.2+k*9.)*smoothstep(-.02,-.5,z.y); float L=-.62-.10*sin(k*14.); te=min(te,max(abs(x)-.013*(1.-z.y*.0),max(z.y+.02,L-z.y))); } for(int i=0;i<3;i++){ float k=(float(i)-1.)*.10; float x=z.x-k-.035*sin(z.y*8.+T*2.4+k*5.); te=min(te,max(abs(x)-.040-.05*z.y,max(z.y+.02,-.40-z.y))); } } else { for(int i=0;i<3;i++){ float k=(float(i)-1.)*.2; te=min(te,max(abs(z.x-k-.07*sin(z.y*8.+T*2.+f))-.03,max(z.y,-.6-z.y))); } } vec3 mc=mix(A,D,j==0?0.:.4); put(m.c,mix(mc,B,.35),te*s); m.e+=A*cut(te*s)*.18; float be=max(ell(z,vec2(bw,.36)),-(z.y+.035*cos(z.x*26.)-.0)); put(m.c,mix(mc,D,.22),be*s); put(m.c,mc,max(be,-(z.y-.07-.03*sin(z.x*9.)))*s); put(m.c,mix(mc,C,.85),max(ell(z-vec2(-.05,.06),vec2(bw*.68,.24)),-(z.y-.14+z.x*.12))*s); if(j==0) for(int i=0;i<4;i++){ float k=(float(i)-1.5)*.155; put(m.c,mix(B,C,.35),abs(ell(z-vec2(k,.10-abs(k)*.12),vec2(.062,.05)))-.012); } m.e+=mc*cut(be*s)*(j==0?.42+.16*pu:.15); } for(int i=0;i<8;i++){ float f=float(i); vec3 u=card(bx*(h1(f)-.5)*1.4+by*(fract(h1(f+3.)+T*.05)*1.8-.9)+F*(h1(f+6.)-.5)); put(m.c,mix(B,vec3(1.),.4),length(u.xy)-.012-.012*h1(f+8.)); } m.glass=1.; m.gl=1.;`,
  },
  kitsune: {
    v: `float r=1.; ${ears('.52', '.82', '.05', '.85', '.40')} float d=length(p-normalize(vec3(0.,-.20,1.))); r+=.22*pow(sm(.46,.0,d),1.4); return p*r*vec3(.97,1.,.97);`,
    f: `float dk=step(A.r+A.g+A.b,1.2); vec3 ink=mix(vec3(.17,.09,.20),vec3(1.,.92,.84),dk); m.c=A; vec3 q3=vec3(abs(P.x),P.yz); vec3 er=normalize(vec3(.50,.84,.05)); float ed=length(q3-er); put(m.c,B,max(ed-.20,.06-P.z)); put(m.c,mix(B,C,.7),max(ed-.09,.06-P.z)); float bk=P.z+.10+.10*sin(P.y*7.+T*1.2)+.05*sin(P.x*11.-T*1.7);
     if(P.z>0.){ vec2 q=P.xy,e=vec2(abs(q.x),q.y); vec2 u=rot(-.42)*(e-vec2(.34,.13)); float ey=max(length(u-vec2(0.,.17))-.235,length(u+vec2(0.,.17))-.235); put(m.c,B,ey-.045); put(m.c,ink,ey-.012); put(m.c,C,ey+.018); put(m.c,vec3(.14,.06,.16),max(ey+.018,ell(u,vec2(.026,.10)))); m.e=C*cut(ey+.018)*.35; vec2 f=q-vec2(0.,.47); float fl=min(length(f+vec2(0.,.06))-.085,tri(f,vec2(-.080,-.03),vec2(.080,-.03),vec2(0.,.20))); vec2 g=vec2(abs(f.x)-.115,f.y+.02); fl=min(fl,min(length(g+vec2(0.,.05))-.042,tri(g,vec2(-.04,-.04),vec2(.04,-.04),vec2(.035,.10)))); put(m.c,B,fl); put(m.c,C,length(f+vec2(0.,.075))-.042); for(int i=0;i<3;i++){ float k=float(i); put(m.c,B,seg(e,vec2(.47,-.10-k*.085),vec2(.70-k*.05,-.02-k*.12))-.022+.018*(e.x-.47)*4.); } put(m.c,ink,ell(q-vec2(0.,-.16),vec2(.075,.05))); put(m.c,ink,arc(vec2(abs(q.x)-.085,-(q.y+.215)),.085,1.45)-.016); put(m.c,B,ell(q-vec2(0.,-.335),vec2(.05,.028))); } vec3 bl=D; float z=cut(bk); vec3 k=mix(bl,vec3(.10,.08,.35),.62); put(k,bl,bk+.16+.08*sin(P.y*12.+T*2.)); put(k,mix(bl,vec3(1.),.65),bk+.42+.10*sin(P.y*9.+T*2.6+P.x*5.)); m.c=mix(m.c,k,z); m.e=mix(m.e,k*.55,z); put(m.c,mix(B,ink,.2),abs(bk-.03)-.026); m.gl=.75*(1.-z);`,
  },
  clockwork: {
    f: `m.c=A; put(m.c,mix(A,C,.65),(.60-vn(P*2.6+S*3.))*.6); put(m.c,mix(A,B,.35),(vn(P*3.1+7.)-.36)*.6); vec3 a=abs(P),sg=step(0.,P)*2.-1.; float mz=step(max(a.x,a.y),a.z),m1=(1.-mz)*step(a.y,a.x),my=1.-mz-m1,id=mz+2.*m1+3.*my; vec3 n=vec3(m1,my,mz)*sg; vec2 q=mz*vec2(P.x*sg.z,P.y)+m1*vec2(-P.z*sg.x,P.y)+my*vec2(P.x,-P.z*sg.y); float r=length(q),an=atan(q.y,q.x); vec3 cl=sg*.5773503; put(m.c,mix(A,B,.7),length(P-cl)-.115); put(m.c,C,length(P-cl)-.085); put(m.c,B,seg(P.xy-cl.xy,vec2(-.05),vec2(.05))-.014+max(0.,length(P-cl)-.085)*9.);
     put(m.c,B,r-.565); put(m.c,mix(A,C,.45),r-.545); put(m.c,B,abs(fract(an*24./(2.*PI))-.5)*r*.26-.010+step(r,.50)+step(.55,r)); if(id>2.5){ put(m.c,B,r-.485); put(m.c,vec3(1.,.96,.84),r-.465); for(int i=0;i<12;i++){ vec2 w=rot(float(i)*PI/6.)*q; put(m.c,B,box(w-vec2(0.,.40),vec2(i%3==0?.016:.008,i%3==0?.040:.026))); } put(m.c,B,seg(rot(T*.05+1.)*q,vec2(0.),vec2(0.,.22))-.020); put(m.c,vec3(.88,.22,.15),seg(rot(floor(T*2.)*.105+.02*exp(-fract(T*2.)*9.)*sin(fract(T*2.)*40.))*q,vec2(0.,-.08),vec2(0.,.36))-.011); put(m.c,B,length(q)-.035); }
     else { put(m.c,B,r-.485); float ds=dot(lr,n); vec3 h=lr/max(-ds,.25); vec2 pr=id<1.5?vec2(h.x*n.z,h.y):vec2(-h.z*n.x,h.y); vec3 k=mix(D,vec3(.07,.05,.14),.45); for(int i=0;i<3;i++){ float f=float(i); vec2 w=q+pr*(.42-.15*f)-(i==0?vec2(.16,.20):i==1?vec2(-.20,-.06):vec2(.17,-.21)); float R=i==0?.27:i==1?.24:.17,nt=i==0?14.:i==1?12.:9.,sp=(i==1?-1.:1.)*T*.8*12./nt; float aa=atan(w.y,w.x)+sp,l=length(w); float g=l-R-.028*clamp(cos(aa*nt)*2.4,-1.,1.); vec3 gc=i==0?mix(D,A,.55):i==1?mix(A,B,.18):C; put(k,vec3(.08,.05,.14),length(w+vec2(-.02,.03))-R-.03); put(k,gc,g); put(k,mix(gc,vec3(1.),.35),max(g+.02,-(dot(normalize(w+1e-4),vec2(-.6,.8))-.55)*.1)); float ho=max(abs(l-R*.52)-R*.20,.045-abs(fract(aa*5./(2.*PI))-.5)*l*1.1+.0); put(k,mix(D,vec3(.07,.05,.14),.4),ho); put(k,vec3(.88,.24,.2),l-.042); put(k,vec3(1.,.8,.7),length(w-vec2(-.012,.014))-.013); } m.c=mix(m.c,k,cut(r-.465)); m.flat_=.55*cut(r-.465); } m.gl=.85;`,
  },
  koi: {
    glass: 1,
    f: `float e=O.y+.06*sin(O.x*5.+T*.6); m.c=mix(D,mix(D,C,.55),smoothstep(-.6,.7,e)); put(m.c,mix(D,C,.62),max(.36-e,e-.60)); vec3 q=card(F*.5); for(int i=0;i<4;i++){ float f=float(i); vec2 z=q.xy-vec2(-.55+f*.36,-.55); float x=z.x-.07*sin(z.y*4.+T*.8+f*2.); put(m.c,mix(D,vec3(.10,.42,.40),.7),max(abs(x)-.045*(1.-z.y*1.1),max(-z.y,z.y-.42-.2*h1(f)))); } put(m.c,mix(D,vec3(.95,.80,.55),.28),q.y+.62-.07*sin(q.x*4.));
     // two koi, going round each other. Real bodies, so they are right from every side
     vec3 ink=vec3(.16,.09,.22); float t=.0; vec3 hit=vec3(0.); int id=-1; float su=0.,la=0.,vt=0.; float L=2.2; vec3 ax=normalize(by*.42-F*.91); vec3 e1=bx,e2=cross(ax,e1); for(int s=0;s<34;s++){ vec3 p=O+rd*t; if(dot(p,p)>1.02&&t>.2) break; float best=9.; for(int k=0;k<2;k++){ float ph=T*.62+float(k)*PI,hgt=(k==0?.13:-.11)+.05*sin(T*.9+float(k)*2.); float x=dot(p,e1),y=dot(p,e2),v=dot(p,ax)-hgt,R=.50; float r=length(vec2(x,y)),a=atan(y,x)-ph; a=mod(a+PI,2.*PI)-PI; float s_=a*R,u=s_/.44; float w=r-R-.055*sin(u*3.2+T*4.5)*(.5-.5*u); float b=clamp(.5-.5*u,0.,1.),pr=.155*pow(max(sin(PI*pow(clamp(b*.93+.035,0.,1.),.62)),0.),.8); float d=length(vec2(w,v*.92))-pr; d=max(d,abs(u)-1.02); float tf=max(abs(w)-.015,max(u+.86,-(u+1.42))); tf=max(tf,abs(v)-.14*(-.62-u)-.02); float df=max(abs(w)-.012,max(abs(u-.02)-.30,v-pr-.075+.22*abs(u-.1))); df=max(df,-v); float pf=max(abs(v+.03+abs(w)*.25)-.012,max(length(vec2(u-.42+abs(w)*1.2,abs(w)-.17))-.115,0.-abs(w)+.05)); float dd=min(min(d,tf),min(df,pf)); if(dd<best){ best=dd; if(best<.012){ id=k; su=u; la=w; vt=v; hit=vec3(d<=min(tf,min(df,pf))?1.:0.,pr,v); } } } if(best<.008) break; id=-1; t+=clamp(best*.55,.012,.2); }
     if(id>=0){ vec3 k=B; float pn=n2(vec2(su*2.3+(id==0?1.3:7.7)+S*9.,la*7.+vt*5.)); if(id==0) put(k,A,(.52-pn)*.5); else { put(k,A,(.70-pn)*.5); put(k,ink,(.68-n2(vec2(su*3.+3.,la*8.+4.)))*.5); } if(hit.x<.5) k=mix(k,mix(B,A,.35),.75); if(hit.x>.5&&su>.66){ float ey=length(vec2((su-.76)*.44,abs(la)-hit.y*.86))-.020; put(k,ink,ey); } float sh=smoothstep(-.012,.012,vt*.8+la*.5*sign(dot(uSun,bx))*0.+hit.y*.05+.012*sin(su*9.)); k=mix(shade(k),k,max(sh,.0)); if(hit.x>.5) k=mix(k,vec3(1.),.85*step(hit.y*.80,vt)*step(abs(la),hit.y*.22)*step(abs(su-.10),.50)*step(.35,n2(vec2(su*14.,2.)))); m.c=mix(k,m.c,smoothstep(.9,1.9,t)*.35); m.e=k*.10; }
     // lily pads and a petal on the surface, and the moon in it
     float ty=(.52-dot(O,ax))/dot(rd,ax); vec3 h=O+rd*ty; if(ty>0.&&dot(h,h)<.98){ vec2 z=vec2(dot(h,e1),dot(h,e2)); for(int i=0;i<3;i++){ float f=float(i); vec2 w=z-(i==0?vec2(-.50,.40):i==1?vec2(.56,-.42):vec2(.40,.58))-.02*vec2(sin(T*.4+f),cos(T*.5+f)); float a=atan(w.y,w.x)+f*2.+T*.05,l=length(w)-(i==0?.25:.19); l=max(l,.045-abs(mod(a+PI,2.*PI)-PI)*length(w)); vec3 g=vec3(.33,.68,.38); put(m.c,mix(D,g,.35),l-.022); put(m.c,g,l); put(m.c,vec3(.68,.88,.45),max(l+.03,abs(fract(a*9./(2.*PI))-.5)*length(w)*.7-.012)); } vec2 w=z-vec2(-.46,.44); float a=atan(w.y,w.x); put(m.c,vec3(1.,.60,.72),length(w)-.085-.035*cos(a*6.)); put(m.c,vec3(1.,.90,.92),length(w)-.055-.02*cos(a*6.+PI)); put(m.c,vec3(1.,.82,.3),length(w)-.024); } m.glass=1.; m.gl=1.;`,
  },
  planet: {
    v: `float n=vn(p*2.1+uS*9.)+.5*vn(p*4.6+3.); float l=sm(.78,.84,n)*.020+sm(.96,1.12,n)*.030+sm(1.06,1.26,n)*.040; float t=length(p-normalize(vec3(.55,.45,.72))); l=mix(l,.03,sm(.34,.26,t)); l+=.15*sm(.075,.055,length(p-normalize(vec3(.70,.60,.42)))); return p*(.955+l);`,
    f: `float n=vn(P*2.1+S*9.)+.5*vn(P*4.6+3.); vec3 vl=normalize(vec3(.55,.45,.72)); float vd=length(P-vl); n=mix(n,.90,smoothstep(.34,.26,vd)); m.c=B; put(m.c,mix(B,D,.45),(n-.58)*.5); put(m.c,mix(B,C,.40),(.735-n)*.5); put(m.c,C,(.775-n)*.5); put(m.c,vec3(.98,.86,.60),(.79-n)*.5); put(m.c,A,(.83-n)*.5); put(m.c,mix(A,vec3(.10,.35,.35),.45),(1.0-n)*.5); put(m.c,vec3(.72,.55,.62),(1.09-n)*.5); put(m.c,C,(1.20-n)*.5); put(m.c,C,(.90-abs(P.y)+.04*sin(atan(P.z,P.x)*6.))); vec3 tr=cells(P*15.); if(n>.84&&n<1.05&&vd>.24&&abs(P.y)<.84) put(m.c,mix(A,vec3(.05,.28,.32),.70),(tr.x-.30)*.07+step(tr.z,.45));
     vec3 u=normalize(cross(vec3(0,1,0),vl)),v=cross(vl,u); vec2 q=vec2(dot(P,u),dot(P,v)); float ng=1.-smoothstep(-.05,.12,nl*uVis+.0); if(vd<.4){ put(m.c,vec3(.97,.88,.66),abs(q.y-.03*sin(q.x*14.)+.02)-.014+max(0.,abs(q.x)-.21)); put(m.c,vec3(.97,.88,.66),abs(q.x+.02)-.012+max(0.,abs(q.y)-.17)); for(int i=0;i<11;i++){ float f=float(i); vec2 c=vec2((mod(f,4.)-1.5)*.105+.02*sin(f*3.),(floor(f/4.)-1.)*.105+.015*cos(f*5.)); vec2 w=q-c; float hb=box(w+vec2(0.,.012),vec2(.028,.018)); put(m.c,vec3(1.,.95,.84),hb); put(m.c,i%4==2?vec3(.25,.45,.75):i%3==0?vec3(.96,.62,.25):vec3(.90,.30,.22),tri(w,vec2(-.040,.004),vec2(.040,.004),vec2(0.,.042))); float wi=box(w+vec2(0.,.013),vec2(.010,.009)); put(m.c,mix(vec3(.4,.3,.45),vec3(1.,.85,.4),ng),wi); m.e+=vec3(1.,.72,.25)*cut(wi-.004)*ng; } }
     vec3 lp=normalize(vec3(.70,.60,.42)); float ld=length(P-lp); put(m.c,mod(floor(ld*46.),2.)<.5?vec3(.92,.25,.2):vec3(1.,.97,.9),ld-.068); put(m.c,vec3(1.,.9,.5),ld-.022); m.e+=vec3(1.,.8,.35)*cut(ld-.03)*(.6+.6*sin(T*2.)); 
     vec3 cq=P*vec3(1.6,3.4,1.6)+vec3(T*.05,S*7.,0.); vec3 sl=uInv*uSun,vl_=uInv*V; vec3 cp=P-vl_*.05; cp.xz=rot(T*.05)*cp.xz; vec3 cs=P+sl*.05; cs.xz=rot(T*.05)*cs.xz; float c1=vn(cp*vec3(1.7,3.2,1.7)+S*7.)+.5*vn(cp*vec3(4.,6.,4.)),c2=vn(cs*vec3(1.7,3.2,1.7)+S*7.)+.5*vn(cs*vec3(4.,6.,4.)); m.c=mix(m.c,shade(m.c),cut((1.06-c2)*.5)*.55); float cd=(1.06-c1)*.5; put(m.c,mix(C,vec3(.72,.70,.92),.65),cd); put(m.c,C,cd+.022); m.e*=1.-cut(cd); m.c=mix(m.c,mix(B,vec3(.8,.95,1.),.6),smoothstep(.34,.10,nv)*.8); m.gl=.12; m.wear=.6;`,
  },
  dragon: {
    glass: 1,
    f: `float br=.5+.5*sin(T*1.3); vec2 q0=vec2(dot(O,bx),dot(O,by)); vec3 am=mix(D,vec3(.95,.42,.12),.55); m.c=mix(D,am,smoothstep(1.0,.35,length(q0)+(vn(O*3.+S)-.5)*.25)); vec3 g0=card(vec3(0.)); float gr=length(g0.xy-vec2(.02,-.02)); put(m.c,B,gr-.40-.05*br+(n2(g0.xy*6.+T*.3)-.5)*.10); put(m.c,C,gr-.24-.04*br+(n2(g0.xy*8.-T*.4)-.5)*.08); m.e=mix(vec3(0.),B*.55,cut(gr-.42))+C*.5*cut(gr-.25)*(.6+.4*br);
     // it lies curled in a ring, facing you, nose on its tail
     float t=.0,b0=9.; int hitk=-1; vec3 hq=vec3(0.); float hs=0.,hr=0.; for(int s=0;s<40;s++){ vec3 p=O+rd*t; if(dot(p,p)>1.05&&t>.2) break; vec3 q=vec3(dot(p,bx),dot(p,by),-dot(p,F)); float a=atan(q.x,q.y)+2.55; a=mod(a,2.*PI); float u=a/(2.*PI*.90),R=.56-.03*u; float th=u<1.?mix(.055,.205,pow(sin(min(u*1.02,.88)*PI*.56),1.3))*(1.+.05*br*smoothstep(.4,.8,u)):.0; float d=length(vec2(length(q.xy)-R,q.z*.94+.04-.16*(1.-u)*.0))-th; if(u>1.) d=max(d,.2); float sp=9.; if(u<.92&&u>.03){ float rr=length(q.xy)-R; float k=fract(u*17.)-.5; sp=max(abs(q.z-.02)-.016,max(rr-th-.085*(1.-abs(k)*2.)*sin(u*PI),-rr)); } vec3 h=q-vec3(-.17,-.45,.25); h.x=-h.x; h.xy=rot(-.42)*h.xy; float hd=ell3(h,vec3(.215,.15,.155)); hd=min(hd,ell3(h-vec3(.185,-.045,.02),vec3(.135,.085,.105))); vec3 e=vec3(h.x,h.y,h.z); float ho=length(vec2(length(e.xy-vec2(-.13,.13))-.0,0.)); ho=max(seg(e.xy,vec2(-.07,.10),vec2(-.30,.235))-.040+.10*length(e.xy-vec2(-.07,.10))*.8,abs(abs(e.z)-.07)-.04); vec3 w=q-vec3(.40,.02,.21); w.xy=rot(.10)*w.xy; float wi=max(min(tri(w.xy,vec2(.02,-.34),vec2(-.26,.18),vec2(-.02,.40)),tri(w.xy,vec2(.02,-.34),vec2(-.02,.40),vec2(.18,.22)))-.012,abs(w.z+.25*w.x*w.x)-.018); wi=max(wi,.135-length(w.xy-vec2(-.19,.36))); wi=max(wi,.115-length(w.xy-vec2(.11,.40))); float bb=min(d,min(hd,min(ho,min(wi,sp)))); if(bb<.006){ hitk=bb==hd?1:bb==ho?2:bb==wi?3:bb==sp?4:0; hq=hitk==1?h:hitk==3?w:q; hs=u; hr=length(q.xy)-R; break; } t+=clamp(bb*.7,.010,.22); }
     if(hitk>=0){ vec3 k=A; vec3 sun2=vec3(dot(uSun,bx),dot(uSun,by),-dot(uSun,F)); float l; if(hitk==0){ float up=-hr; vec2 sc=vec2(hs*38.,atan(hq.z,hr)*3.2); sc.x+=.5*mod(floor(sc.y),2.); vec2 f=fract(sc)-.5; put(k,mix(A,D,.40),(.40-length(f*vec2(.9,1.)+vec2(.15,0.)))*-.0+(length(f+vec2(.2,0.))-.58)*-.12); float be=up-.07+.02*step(.5,fract(hs*34.)); put(k,mix(B,C,.35),-be); if(be>0.) put(k,mix(B,D,.35),abs(fract(hs*34.)-.5)*.05-.006); l=hr*.8+hq.z*.6; } else if(hitk==1){ float op=smoothstep(.82,.90,sin(T*.45+S*6.))*1.; vec2 e=hq.xy-vec2(.045,.035); float ey=ell(e,vec2(.060,.048)); put(k,mix(A,vec3(.75,.95,.55),.35),max(-(hq.y-.055),-.5)); put(k,mix(B,C,.5),hq.y+.075); if(op>.05){ put(k,vec3(.12,.05,.12),max(ey-.014,abs(e.y)-.055*op)); float in_=max(ey,abs(e.y)-.046*op); put(k,C,in_); put(k,vec3(.12,.05,.12),max(in_,abs(e.x)-.013)); m.e+=C*cut(in_)*.7; } else put(k,vec3(.10,.12,.18),arc(vec2(e.x,-(e.y-.02)),.055,1.05)-.013); put(k,vec3(.10,.12,.18),length(hq.xy-vec2(.275,-.015))-.014); put(k,vec3(.10,.12,.18),seg(hq.xy,vec2(.31,-.075),vec2(.12,-.085))-.009); l=hq.y*3.+hq.z*1.5-.1; } else if(hitk==2){ k=mix(C,vec3(1.),.3); l=1.; } else if(hitk==3){ k=mix(B,vec3(.95,.35,.2),.45); put(k,mix(A,vec3(.08,.2,.3),.35),min(seg(hq.xy,vec2(-.26,.18),vec2(.02,-.34)),min(seg(hq.xy,vec2(-.02,.40),vec2(.02,-.34)),seg(hq.xy,vec2(.18,.22),vec2(.02,-.34))))-.020); l=hq.x*-.6+hq.y*.6+.10; } else { k=B; l=.5; } float li=smoothstep(-.03,.03,l+(n2(vec2(hs*30.,l*6.))-.5)*.10); vec3 un=mix(shade(k),k*vec3(1.,.55,.35),.45); m.c=mix(un,k,li); m.e*=0.; m.e+=k*vec3(1.,.5,.2)*.22*smoothstep(.1,-.12,hr)*(.6+.5*br)*float(hitk==0); } 
     vec3 q=card(-F*.5-bx*.0); for(int i=0;i<3;i++){ float f=float(i),ph=fract(T*.22+f*.33); vec2 z=q.xy-vec2(-.02+.10*sin(ph*6.+f),-.30+ph*.75); float s=abs(length(z)-.045-.03*ph)-.014; m.c=mix(m.c,vec3(1.,.93,.80),cut(s)*(1.-ph)*.75); } m.glass=1.; m.gl=1.;`,
  },
  whale: {
    glass: 1,
    f: `m.c=mix(vec3(.98,.70,.52),D,smoothstep(-.10,.42,O.y+.06*sin(O.x*4.))); vec3 q=card(F*.62); vec2 z=q.xy; put(m.c,B,length(z-vec2(.30,.30))-.17); put(m.c,mix(D,A,.45),min(min(ell(z-vec2(-.30,.52),vec2(.42,.13)),ell(z-vec2(.05,.60),vec2(.40,.12))),ell(z-vec2(.52,.50),vec2(.30,.09)))+.02*sin(z.x*18.)); put(m.c,mix(D,A,.75),min(ell(z-vec2(-.34,.60),vec2(.34,.09)),ell(z-vec2(.18,.67),vec2(.30,.07)))+.015*sin(z.x*22.)); float li=fract(T*.17+S); if(li<.05){ float b=min(tri(z,vec2(-.40,.44),vec2(-.28,.44),vec2(-.46,.16)),tri(z,vec2(-.33,.24),vec2(-.47,.24),vec2(-.42,-.10))); put(m.c,vec3(1.,.95,.6),b); m.e=vec3(.5,.45,.5)*.5+vec3(1.,.9,.5)*cut(b); }
     for(int i=0;i<4;i++){ float f=float(i); q=card(F*(.42-.27*f)); z=q.xy; if(i==2){ float ph=T*.55,rise=sin(ph)*.5+.5; vec2 w=z-vec2(-.04-.05*cos(ph),-.34+.36*rise); w=rot(.75-.55*cos(ph)*.6)*w; vec3 wh=mix(A,D,.45); float ta=w.x+.42; float bd=ell(w-vec2(.05,0.),vec2(.46,.215+.02*sin(ph)))+.0; float tl=seg(w,vec2(-.30,-.03),vec2(-.60,.10))-.085+.10*(-.30-w.x)*.9; bd=min(bd,tl); float fk=min(ell(rot(.9)*(w-vec2(-.67,.21)),vec2(.17,.06)),ell(rot(-.35)*(w-vec2(-.74,.07)),vec2(.17,.055))); bd=min(bd,fk); put(m.c,wh,bd); put(m.c,mix(A,C,.30),max(bd,-(w.y-.10+.3*w.x*w.x))); float be=max(bd,w.y+.045-.10*w.x); put(m.c,B,be); put(m.c,mix(B,A,.55),max(be,abs(fract((w.y+.02*w.x)*15.)-.5)*.066-.010+max(0.,-w.x+.0)*.2)); put(m.c,vec3(1.),length(w-vec2(.27,.015))-.036); put(m.c,vec3(.08,.05,.18),length(w-vec2(.275,.012))-.026); put(m.c,vec3(1.),length(w-vec2(.268,.022))-.009); float fi=ell(rot(-.9+.2*sin(ph*2.))*(w-vec2(.06,-.19)),vec2(.18,.055)); put(m.c,mix(wh,D,.4),fi); vec2 sp=w-vec2(.16,.20); float s1=min(arc(vec2(sp.x-.075,sp.y-.05),.075,1.6),arc(vec2(sp.x+.075,sp.y-.05),.075,1.6))-.018; if(rise>.55) put(m.c,vec3(.92,1.,1.),max(s1,-sp.y)); }
      float sp=T*(.55+.18*f)*(mod(f,2.)<.5?1.:-1.),k=3.6-.35*f,y=-.02-.155*f+.05*sin(T*.8+f*1.7); float x=z.x*k+sp+f*2.1; float c=fract(x/PI),cr=.115*(1.-pow(abs(2.*c-1.),1.35))+.055*smoothstep(.55,.95,c)*smoothstep(1.,.95,c); float d=(z.y-y-cr); vec3 wv=i==0?mix(D,A,.55):i==1?mix(A,D,.25):i==2?mix(A,C,.30):mix(A,D,.10); put(m.c,mix(B,C,.12),d*.8-.014); put(m.c,wv,(d+.030+.022*sin(x*7.)*step(.3,c))*.8); put(m.c,mix(wv,C,.55),(abs(d+.115+.02*sin(x*3.))-.013)*.8+step(.62,n2(vec2(x*1.7,f)))*.1); put(m.c,mix(wv,D,.35),(d+.24+.03*sin(x*2.+1.))*.8);
      if(i==1||i==2){ if(i==2){ vec2 w=z-vec2(.44,y+.115+.02*sin(T*1.1)); w=rot(.12*sin(T*1.1+1.))*w; put(m.c,vec3(.90,.28,.18),max(ell(w-vec2(0.,.045),vec2(.13,.085)),w.y-.035)); put(m.c,vec3(1.,.95,.85),max(abs(w.y-.026)-.012,abs(w.x)-.125)); put(m.c,vec3(.35,.18,.2),box(w-vec2(-.01,.13),vec2(.007,.10))); put(m.c,vec3(1.,.85,.35),tri(w,vec2(.012,.06),vec2(.012,.235),vec2(.105,.07))); } } } m.glass=1.; m.gl=1.;`,
  },
  summer: {
    glass: 1,
    f: `float y=O.y+.05*sin(O.x*3.); m.c=D; put(m.c,mix(D,vec3(.50,.22,.60),.62),y-.42); put(m.c,mix(vec3(.62,.25,.58),B,.35),y-.20); put(m.c,mix(B,vec3(.85,.25,.45),.35),y-.02); put(m.c,mix(B,A,.45),y+.14); for(int i=0;i<16;i++){ float f=float(i); vec3 u=card(F*.7+bx*(h1(f+S*7.)-.5)*1.7+by*(.22+.75*h1(f+31.))); float r=.012+.016*h1(f+5.),d=min(ell(u.xy,vec2(r*2.1,r*.42)),ell(u.xy,vec2(r*.42,r*2.1))); float tw=.6+.4*sin(T*(1.+h1(f)*2.)+f*4.); put(m.c,C,d); m.e+=C*cut(d)*.75*tw; } float sh=fract(T*.09+S*3.); if(sh<.10){ vec3 u=card(F*.7); vec2 a=vec2(-.5+sh*9.,.72-sh*3.); float d=seg(u.xy,a,a-vec2(.26,-.09))-.012; put(m.c,C,d); m.e+=C*cut(d); }
     vec3 q=card(F*.45); put(m.c,mix(D,vec3(.45,.20,.50),.55),q.y+.18-.14*sin(q.x*2.+1.)); vec3 gr=mix(D,vec3(.07,.10,.22),.35); q=card(F*.10); vec2 z=q.xy; put(m.c,mix(gr,vec3(.35,.18,.45),.45),z.y+.30-.05*sin(z.x*5.)-.15*pow(abs(sin(z.x*21.+.25*sin(T*.9+z.x*3.))),7.));
     // the cat
     float up=smoothstep(.2,.9,sin(T*.35+S*5.)); vec2 w=z-vec2(-.10,-.20); vec3 ck=mix(D,vec3(.06,.03,.13),.65); float bo=ell(w-vec2(0.,.01),vec2(.17,.235)); bo=min(bo,ell(w-vec2(-.03,-.12),vec2(.215,.15))); vec2 hd=rot(-.45*up)*(w-vec2(.055+.0*up,.27)); float he=ell(hd,vec2(.138,.115)); he=min(he,tri(hd,vec2(-.125,.03),vec2(-.03,.09),vec2(-.115,.205))-.008); he=min(he,tri(hd,vec2(.125,.03),vec2(.03,.09),vec2(.115,.205))-.008); float sw=sin(T*1.1),tl=9.; vec2 pt=vec2(-.18,-.20); for(int i=0;i<5;i++){ float f=float(i)+1.; vec2 nx=pt+vec2(-.075+.022*f*(1.+.55*sw),.040+.016*f); tl=min(tl,seg(w,pt,nx)-.030); pt=nx; } float ca=min(min(bo,he),tl); vec3 ri=mix(B,A,.6); put(m.c,ri,ca-.010); put(m.c,ck,ca); put(m.c,ri,max(ca+.0,-(ca+.030))+max(0.,-w.x*.6+.02-w.y*.1)); vec2 ey=vec2(abs(hd.x-.022)-.052,hd.y-.012); float ee=ell(ey,vec2(.024,.021*(1.-.92*step(.965,fract(T*.23))))); put(m.c,A,ee); m.e+=A*cut(ee)*.6; put(m.c,vec3(.05,.02,.1),max(ee,abs(ey.x)-.007));
     q=card(-F*.38); z=q.xy; float g2=z.y+.52-.08*cos(z.x*2.)-.20*pow(abs(sin(z.x*23.+z.y*3.+.5*sin(T*1.1+z.x*4.)+1.)),4.)*(.55+.45*sin(z.x*7.+2.))-.10*pow(abs(sin(z.x*37.-z.y*5.+.4*sin(T*.9))),5.); put(m.c,gr*.75,g2); put(m.c,mix(gr,B,.35),abs(g2+.018)-.007); for(int i=0;i<13;i++){ float f=float(i); vec3 c=bx*(.72*sin(T*(.21+.1*h1(f))+f*2.4))+by*(-.18+.40*sin(T*(.33+.1*h1(f+3.))+f*1.7))+F*(.45*cos(T*.27+f*3.1)); vec3 u=card(c); float on=smoothstep(-.35,.5,sin(T*(1.1+h1(f+8.))+f*5.)); float d=length(u.xy); vec3 ye=mix(A,vec3(.85,1.,.40),.35); m.c=mix(m.c,ye,cut(d-.075+.01*sin(f))*.30*on); put(m.c,mix(gr,ye,.35+.65*on),d-.028); put(m.c,mix(ye,vec3(1.),on),d-.016); m.e+=ye*(cut(d-.028)*1.0+cut(d-.075)*.28)*on; } m.glass=1.; m.gl=1.;`,
  },
  miniball: {
    f: `${SEAM} m.c=A; put(m.c,mix(A,D,.30),(vn(P*3.4)-.36)*.4); put(m.c,C,(.64-vn(P*4.+4.))*.4); float a=abs(sd); put(m.c,mix(A,D,.75),a-.012-px*.15); ${sewn(36, 'seg(q,vec2(.026,-.034),vec2(.135,.040))')} st-=.025+px*.10; put(m.c,mix(A,D,.55),st-.013); put(m.c,B,st); m.gl=.35;`,
  },
  rind: {
    f: `float th=atan(P.z,P.x),a=th*8./(2.*PI),w=vn(vec3(th*3.,P.y*6.,1.))*.5+vn(vec3(th*9.,P.y*17.,4.))*.25-.37,f=abs(fract(a+w*.55)-.5)/8.*2.*PI*max(length(P.xz),.05); m.c=A; put(m.c,mix(A,C,.55),f-.30+w*.2); put(m.c,A,f-.20+w*.2); put(m.c,B,f-.115-w*.10); put(m.c,C,length(P.xz+vec2(.02,0.))-.10-w*.05); put(m.c,vec3(.45,.30,.18),step(P.y,0.)+length(P.xz)-.045); put(m.c,mix(C,vec3(1.),.4),step(0.,P.y)+length(P.xz*vec2(.8,1.))-.24-w*.12); m.gl=.75;`,
    v: `return p*vec3(1.,1.04,1.)*(1.-.05*sm(.93,1.,abs(p.y)));`,
  },
  soccer: {
    f: `const float b=.3568221,c=.9341724,a3=.5773503; vec3 q=abs(P); float p1=max(dot(q,vec3(0.,.5257311,.8506508)),max(dot(q,vec3(.5257311,.8506508,0.)),dot(q,vec3(.8506508,0.,.5257311))))/2.3274,h1_=-1.,h2_=-1.; for(int i=0;i<20;i++){ float s=(i&1)==0?1.:-1.,t=(i&2)==0?1.:-1.; vec3 n=i<8?vec3(s,t,(i&4)==0?1.:-1.)*a3:i<12?vec3(s*b,0.,t*c):i<16?vec3(0.,s*c,t*b):vec3(s*c,t*b,0.); float d=dot(P,n)/2.2673; if(d>h1_){ h2_=h1_; h1_=d; } else h2_=max(h2_,d); } float pe=(h1_-p1)*3.5,hx=(h1_-h2_)*3.2; m.c=A; put(m.c,C,(.60-vn(P*3.+S*5.))*.4); put(m.c,mix(A,D,.75),min(hx,abs(pe))-.030-px*.15); put(m.c,B,pe-.012-px*.12); put(m.c,mix(B,D,.45),max(pe+.055,(.52-vn(P*5.))*.4)); m.gl=.6;`,
  },
  hoops: {
    f: `m.c=A; put(m.c,mix(A,D,.30),(vn(P*2.8+S*4.)-.36)*.4); put(m.c,mix(A,C,.7),(.64-vn(P*3.2+7.))*.4); float d=min(min(abs(P.y),abs(P.z)),abs(abs(P.x)-.56+.17*(P.y*P.y-P.z*P.z))*.92); put(m.c,mix(A,D,.75),d-.052-px*.2); put(m.c,B,d-.032-px*.22); m.gl=.25;`,
  },
  volley: {
    f: `vec3 q=abs(P); vec2 u; float f; if(q.x>=q.y&&q.x>=q.z){ u=P.yz/q.x; f=0.; } else if(q.y>=q.x&&q.y>=q.z){ u=P.zx/q.y; f=1.; } else { u=P.xy/q.z; f=2.; } float w=.36-.07*u.x*u.x,e=abs(u.y)-w,ed=min(abs(e)*.72,(1.-max(abs(u.x),abs(u.y)))*.62); m.c=e<0.?B:A; if(e>0.) put(m.c,C,(.55-vn(P*3.+f*7.))*.4); else { put(m.c,mix(B,D,.35),(vn(P*3.4+f*3.)-.40)*.4); put(m.c,mix(B,vec3(1.,.55,.40),.45),(.66-vn(P*3.8+f*5.))*.4); } put(m.c,D,ed-.020-px*.10); m.gl=.45;`,
  },
  greentennis: {
    f: `${SEAM} float n=n2(vec2(th*9.,sd*26.)),g=vn(P*4.+S*3.); m.c=A; put(m.c,mix(A,D,.40),(g-.36)*.4); put(m.c,C,(.66-vn(P*4.6+8.))*.4); float a=abs(sd)-.120+(n-.5)*.045-px*.1; put(m.c,mix(A,D,.70),a-.030); put(m.c,B,a); put(m.c,mix(B,A,.35),max(a+.030,(.70-n)*.3)); m.gl=.04;`,
  },
  limecream: {
    f: `vec3 q=P+.16*(vec3(vn(P*2.4+S*7.),vn(P*2.4+5.),vn(P*2.4+11.))-.5); float r=length(q.xz),a=atan(q.z,q.x)+q.y*2.7,f=abs(fract(a*3./(2.*PI))-.5)*2.*PI/3.*max(r,.05); m.c=B; put(m.c,mix(B,D,.16),f-.62*r); put(m.c,B,f-.56*r); put(m.c,mix(A,D,.75),f-.44*r-.05); put(m.c,A,f-.44*r-.020); put(m.c,C,abs(f-.20*r)-.055*r-.02*vn(q*6.)); m.gl=.8;`,
  },
  biggrin: {
    f: `m.c=A; ${BACK} if(P.z>0.){ vec2 q=P.xy; for(int i=0;i<2;i++){ vec2 e=q-(i==0?vec2(-.20,.36):vec2(.22,.33)); put(m.c,B,length(e)-.095-px*.35); put(m.c,vec3(1.),length(e-vec2(-.025,.035))-.028); } vec2 w=rot(.13)*(q-vec2(0.,-.10)); float to=w.y-.10-.16*w.x*w.x,bo=-(w.y+.42-.98*w.x*w.x),mo=max(max(to,bo),abs(w.x)-.62); put(m.c,B,mo-.045-px*.15); put(m.c,vec3(.86,.22,.34),max(mo+.03,length(w-vec2(.04,-.47))-.25)); float tx=(w.x+.60)/.20,id=floor(tx),u=(fract(tx)-.5)*.20,te=max(max(abs(u)-.082,to+.012),-(w.y+.105-.30*w.x*w.x+.03*sin(id*2.4))); if(id==3.||mo>0.) te=1.; put(m.c,C,te); put(m.c,mix(C,A,.25),max(te,-(w.y+.055-.30*w.x*w.x+.03*sin(id*2.4))*-1.-.0)); vec2 b=w-vec2(-.13,-.315); put(m.c,C,max(box(b,vec2(.055,.05))-.015,mo+.02)); } m.gl=.75;`,
  },
  cherry: {
    glass: 1,
    f: `m.c=mix(mix(A,D,.35),A,smoothstep(-.6,.5,O.y)); for(int k=0;k<2;k++){ float R=k==0?.62:.93,b=dot(lo,lr),q=b*b-(1.-R*R); if(q<0.) continue; vec3 p=lo+lr*(-b-sqrt(q)); vec3 g=cells(p*3.1+S*9.+float(k)*7.); float z=vn(p*1.7+S*13.+float(k)*4.),d=(g.x-.80*smoothstep(.36,.66,z))*.32,up=dot(p,normalize(uInv*vec3(0.,1.,0.))); vec3 w=k==0?mix(A,C,.75):B; put(m.c,mix(A,D,.45),d-.030); put(m.c,mix(w,C,k==0?.0:.55),d); if(k==1) put(m.c,B,d+.045+.05*step(up,-.2)); } m.glass=1.; m.gl=1.;`,
  },
  citrus: {
    f: `vec3 q=P+.34*(vec3(vn(P*2.1+S*17.),vn(P*2.1+7.1),vn(P*2.1+13.4))-.5); float d=q.x*.9+q.y*.35+.13*sin(q.y*4.2+S*9.)+.10*sin(q.z*5.); m.c=d>0.?A:B; put(m.c,mix(A,vec3(.85,1.,.45),.45),d<0.?1.:abs(d-.30-.05*sin(q.z*7.))-.050); put(m.c,mix(A,D,.45),d<0.?1.:abs(d-.62)-.035); put(m.c,mix(B,vec3(1.,.80,.50),.50),d>0.?1.:abs(d+.34+.05*sin(q.y*8.))-.055); put(m.c,mix(B,D,.40),d>0.?1.:abs(d+.66)-.035); put(m.c,D,abs(d)-.100); put(m.c,C,abs(d)-.072-px*.1); m.gl=.8;`,
  },
  shards: {
    f: `vec3 w=P+.10*(vec3(vn(P*4.+S*5.),vn(P*4.+11.7),vn(P*4.+21.3))-.5); w=w*mat3(.92,.30,-.24,-.36,.88,-.31,.12,.37,.92)*vec3(1.35,2.3,1.75); vec3 g=cells(w+S*4.); float z=fract(g.z*7.),e=g.y-g.x; bool pk=g.z<.55; m.c=pk?(z<.55?A:mix(A,D,.40)):(z<.65?B:C); put(m.c,pk?mix(A,vec3(1.,.70,.72),.45):mix(B,vec3(1.),.65),max((.34-e)*.4,(fract(w.y*.9+w.x*.45)-.30)*.3)); put(m.c,D,e*.50-.010); m.gl=.4;`,
  },
  lavender: {
    f: `vec3 q=P+.42*(vec3(vn(P*1.9+S*17.),vn(P*1.9+7.1),vn(P*1.9+13.4))-.5); q+=.12*(vec3(vn(q*4.6-S),vn(q*4.6+3.7),vn(q*4.6+19.2))-.5); float f=(vn(q*2.0+S*17.)-.5); float d=f*.62; m.c=d>0.?A:B; put(m.c,mix(A,vec3(.86,.78,1.),.55),d<0.?1.:abs(d-.095)-.018); put(m.c,mix(A,D,.45),d<0.?1.:.150-d); put(m.c,mix(B,A,.32),d>0.?1.:abs(d+.100)-.022); put(m.c,D,abs(d)-.050); put(m.c,C,abs(d)-.034-px*.1); put(m.c,mix(C,vec3(1.,.98,.80),.65),abs(d-.012)-.007); m.gl=.75;`,
  },
  heart: {
    f: `m.c=A; put(m.c,mix(A,D,.40),(vn(P*2.4+S*5.)-.38)*.4); put(m.c,mix(A,C,.50),(.62-vn(P*2.8+6.))*.4); { vec2 q=(abs(P.z)>abs(P.x)?P.xy:P.zy)*1.02+vec2(0.,.56); float h=heart(q),n=n2(vec2(q.x*9.,q.y*30.+S*7.)); put(m.c,mix(A,D,.60),abs(h+.115)-.118); put(m.c,mix(A,C,.75),h+.20); put(m.c,B,abs(h+.115)-.088+(n-.5)*.010-px*.08); } m.gl=.35;`,
  },
  pinkweb: {
    glass: 1,
    f: `m.c=mix(mix(A,D,.30),mix(A,C,.35),smoothstep(-.7,.6,O.y)); for(int k=0;k<2;k++){ float R=k==0?.60:.95,b=dot(lo,lr),q=b*b-(1.-R*R); if(q<0.) continue; vec3 p=lo+lr*(-b-sqrt(q)); p+=.10*(vec3(vn(p*3.),vn(p*3.+5.),vn(p*3.+9.))-.5); vec3 g=cells(p*(k==0?2.5:2.05)+S*6.+float(k)*3.); float e=(g.y-g.x)*.40; if(k==0) put(m.c,mix(A,C,.60),e-.022); else { put(m.c,mix(A,D,.45),e-.046-px*.1); put(m.c,B,e-.028-px*.12); put(m.c,mix(A,D,.45),max(g.x*.45-.052,step(.42,g.z))); put(m.c,B,max(g.x*.45-.036,step(.42,g.z))); } } m.glass=1.; m.gl=1.;`,
  },
  bugeyes: {
    f: `m.c=A; ${BACK} if(P.z>0.){ vec2 q=P.xy,l=vec2(-.265,.19),r=vec2(.255,.21); float e=min(ell(q-l,vec2(.265,.30)),ell(q-r,vec2(.250,.275))); put(m.c,B,e-.050-px*.1); put(m.c,C,e); put(m.c,mix(C,A,.35),max(e,min(ell(q-l-vec2(.03,.05),vec2(.265,.30)),ell(q-r-vec2(.03,.05),vec2(.250,.275)))*-1.)); put(m.c,B,abs(q.x+.005+.03*q.y)-.022+max(0.,abs(q.y-.19)-.20)); vec2 lk=.020*vec2(sin(T*.8),cos(T*1.1)); put(m.c,B,min(length(q-l-vec2(.055,-.01)-lk),length(q-r-vec2(-.045,.01)-lk))-.068-px*.3); float o=ell(q-vec2(.0,-.42),vec2(.135,.165)); put(m.c,B,o-px*.1); put(m.c,vec3(.90,.28,.38),max(o+.03,length(q-vec2(0.,-.58))-.115)); put(m.c,B,min(arc(q-vec2(-.29,.44),.16,.75),arc(q-vec2(.29,.47),.16,.75))-.026); } m.gl=.75;`,
  },
  neonblocks: {
    v: `return p*(1.+.030*sm(.35,.75,vn(p*2.4+uS*5.)));`,
    f: `const float g=.8506508,k5=.5257311; m.c=B; put(m.c,mix(B,D,.12),(.42-vn(P*3.+S*5.))*.4); for(int i=0;i<12;i++){ float s=(i&1)==0?1.:-1.,t=(i&2)==0?1.:-1.,f=float(i); vec3 n=i<4?vec3(0.,s*k5,t*g):i<8?vec3(s*k5,t*g,0.):vec3(t*g,0.,s*k5); if(dot(P,n)<.60) continue; vec3 u=normalize(cross(abs(n.y)>.9?vec3(1,0,0):vec3(0,1,0),n)),v=cross(n,u); float h=h1(f+S*7.),h4=h1(f+31.); vec2 q=rot((h-.5)*.9)*vec2(dot(P,u),dot(P,v)); vec2 z=vec2(.255+.050*h4,.300-.050*h4); float d=box(q,z)-.040; vec3 k=mod(f,3.)<1.5?A:mix(A,C,.55); put(m.c,mix(B,A,.28),d-.050); put(m.c,mix(A,D,.75),box(q-vec2(-.022,-.036),z)-.046); put(m.c,k,d); put(m.c,mix(k,C,.65),box(q-vec2(.030,.040),z*vec2(.62,.52))-.026); m.e+=k*cut(d)*.03; } m.gl=.30;`,
  },
  puzzle: {
    f: `vec3 w=P+.06*(vec3(vn(P*4.+S*5.),vn(P*4.+11.7),vn(P*4.+21.3))-.5),g=cells(w*1.95+S*4.); float e=(g.y-g.x)*.44,z=g.z; vec3 k=z<.24?A:z<.46?B:z<.68?C:z<.85?vec3(.12,.60,.30):vec3(.96,.50,.14); m.c=D; put(m.c,mix(k,vec3(.12,.07,.25),.35),.050+px*.10-e); put(m.c,k,.068+px*.10-e); put(m.c,mix(k,vec3(1.,.97,.85),.32),max(.125-e,(vn(P*3.+z*20.)-.50)*.4)); m.gl=.7;`,
  },
  skull: {
    f: `m.c=A; ${BACK} if(P.z>0.){ vec2 q=P.xy*.92+vec2(0.,.02),e=vec2(abs(q.x),q.y); float bo=seg(e,vec2(0.,-.14),vec2(.55,-.44))-.056; bo=min(bo,seg(e,vec2(0.,-.14),vec2(.55,.16))-.056); bo=min(bo,min(length(e-vec2(.585,-.395)),length(e-vec2(.545,-.49)))-.080); bo=min(bo,min(length(e-vec2(.585,.115)),length(e-vec2(.545,.21)))-.080); float sk=min(ell(q-vec2(0.,.16),vec2(.40,.37)),box(q-vec2(0.,-.245),vec2(.165,.105))-.05); put(m.c,D,bo-.040); put(m.c,B,bo); put(m.c,mix(B,A,.30),max(bo,sk-.12)); put(m.c,D,sk-.048-px*.1); put(m.c,B,sk); put(m.c,mix(B,vec3(.80,.62,.80),.65),max(sk,-(ell(q-vec2(-.05,.20),vec2(.40,.38))))); put(m.c,D,ell(rot(.18*sign(q.x))*(e-vec2(.155,.07))*vec2(1.,1.),vec2(.108,.120)+px*.2)); put(m.c,D,tri(q,vec2(-.050,-.115),vec2(.050,-.115),vec2(0.,-.020))-.010); put(m.c,D,max(abs(abs(q.x)-.065)-.013,abs(q.y+.285)-.085)); put(m.c,D,max(abs(q.x)-.012,abs(q.y+.285)-.085)*1.+max(0.,.0)); float ba=max(sk-.012,-(q.y-.275-.10*q.x*q.x)); put(m.c,D,max(sk-.048,-(q.y-.240-.10*q.x*q.x))); put(m.c,C,ba); put(m.c,B,max(ba,min(min(length(q-vec2(-.19,.36)),length(q-vec2(0.,.42))),length(q-vec2(.19,.36)))-.035)); } m.gl=.6;`,
  },
  // ---- the nine from the first machine, in their own old colours ----
  'old-swirl': {
    glass: 1,
    f: `m.c=mix(mix(A,D,.5),C,.55+.3*smoothstep(-.6,.7,O.y)); float L=max(-2.*dot(lo,lr),.05); for(int i=0;i<24;i++){ vec3 p=lo+lr*(L*(float(i)+.5)/24.); float r=length(p); p.xz=rot(p.y*3.0+S*17.)*p.xz; float d=abs(p.x+.12*sin(p.y*5.+S*17.))-.055; if(d<0.&&r<.90){ m.c=p.z>0.?A:mix(A,vec3(1.),.25); break; } if(abs(p.z-.10*sin(p.y*4.))-.035<0.&&r<.84){ m.c=B; break; } } m.glass=1.; m.gl=1.;`,
  },
  'old-cloud': {
    f: `float n=vn(P*2.1+S*17.)+.5*vn(P*4.6-S*17.+vn(P*3.)); m.c=A; put(m.c,mix(A,B,.5),(.70-n)*.5); put(m.c,B,(.80-n)*.5); put(m.c,C,(1.02-n)*.5); put(m.c,mix(A,D,.5),(n-.46)*.5); m.gl=.9;`,
  },
  'old-confetti': {
    glass: 1,
    f: `m.c=mix(mix(C,A,.18),vec3(1.),.25); mat3 W=transpose(uInv); for(int i=0;i<16;i++){ float f=float(i); vec3 u=card(W*((h33(vec3(f,S*9.,3.))-.5)*1.45)); vec2 q=rot(f*2.3)*u.xy; float d=box(q,vec2(.13,.075)*(.6+.6*h1(f+2.))); vec3 k=i%3==0?A:i%3==1?B:vec3(1.); put(m.c,mix(C,D,.4),d-.02); put(m.c,k,d); put(m.c,mix(k,vec3(1.),.4),max(d,q.x)); } m.glass=1.; m.gl=1.;`,
  },
  'old-planet': {
    f: `float b=P.y+.07*sin(P.x*5.+S*9.)+.10*(vn(P*3.+S*9.)-.5),k=fract(b*2.6+.2); m.c=k<.38?A:k<.68?B:C; put(m.c,mix(A,D,.45),(min(abs(k-.38),abs(k-.68))/2.6)-.012); put(m.c,mix(B,vec3(1.),.4),ell(vec2(atan(P.x,P.z),P.y+.18),vec2(.26,.12))); put(m.c,A,ell(vec2(atan(P.x,P.z),P.y+.18),vec2(.17,.07))); m.gl=.7;`,
  },
  // ---- the collection of 2015 ----
  grid: {
    f: `vec3 w=P+.075*(vec3(vn(P*3.6+S*7.),vn(P*3.6+9.3),vn(P*3.6+17.1))-.5); w=normalize(w); float cl=length(w.xz),a=atan(w.z,w.x)*8./(2.*PI)+.5,b=asin(clamp(w.y,-1.,1.))*6./PI+.5; vec2 q=vec2(fract(a)-.5,fract(b)-.5),e=vec2((.5-abs(q.x))*2.*PI/8.*cl,(.5-abs(q.y))*PI/6.); float d=min(e.x,e.y); m.c=A; put(m.c,mix(A,C,.45),max(.16-q.x-q.y,.085-d)*.4); put(m.c,mix(A,D,.35),max(.30+q.x+q.y,.085-d)*.4); d=min(d,abs(cl-.16)+.0); put(m.c,mix(A,D,.8),d-.060-.012*vn(P*9.)-px*.2); put(m.c,B,d-.038-.010*vn(P*11.+4.)-px*.22); put(m.c,A,cl-.105); m.gl=.35;`,
  },
  pinksmile: {
    f: `m.c=A; ${BACK} if(P.z>0.){ vec2 q=P.xy; put(m.c,mix(A,D,.45),ell(vec2(abs(q.x)-.60,q.y+.08),vec2(.115,.075))); vec2 e=vec2(abs(q.x)-.235,q.y-.25); put(m.c,B,ell(e,vec2(.100,.185)+px*.45)); put(m.c,vec3(1.,.97,.94),ell(vec2(q.x-sign(q.x)*.235+.028,q.y-.325),vec2(.030,.048))); vec2 s=vec2(abs(q.x),q.y-.06); float w=.055+.010*sin(q.x*7.+1.)+px*.30; put(m.c,B,arc(vec2(s.x,-s.y),.47,1.22)-w); put(m.c,B,seg(s,vec2(.375,-.115),vec2(.505,-.215)*vec2(1.,.92)+vec2(.0,.02))-.040); } m.gl=.75;`,
  },
  coralcore: {
    v: `return p*(1.+.022*sm(.35,.75,vn(p*3.+uS*5.)));`,
    f: `vec3 g=cells(P*2.35+S*9.); float d=g.y-g.x,n=vn(P*6.); vec3 k=g.z<.34?A:g.z<.72?mix(A,C,.55):C; m.c=B; put(m.c,mix(A,D,.50),(.085-d+(n-.5)*.04)*.5); put(m.c,k,(.120-d+(n-.5)*.04)*.5); put(m.c,mix(k,vec3(1.,.80,.50),.42),(.44-d+(n-.5)*.12)*.5); m.e=vec3(1.,.40,.16)*cut((.44-d+(n-.5)*.12)*.5)*.05; float r=1.-nv+(n-.5)*.10; put(m.c,mix(m.c,B,.30),(.52-r)*.7); put(m.c,mix(m.c,vec3(1.,.97,.95),.62),(.76-r)*.7); m.e*=step(r,.52); m.gl=.22;`,
  },
  starfoil: {
    glass: 1,
    f: `m.c=mix(A,C,.20+.45*smoothstep(-.5,.7,O.y)); put(m.c,mix(A,D,.30),O.y+.48+.06*sin(O.x*5.)); mat3 W=transpose(uInv); float cr=abs(vn(P*3.4+S*9.)-.5)-.012; put(m.c,mix(C,vec3(1.),.4),cr); for(int i=0;i<11;i++){ float f=float(i),h=f*2.39996+S*6.,y=1.-2.*(f+.5)/11.,r=.68-.30*mod(f,2.); vec3 c=vec3(sqrt(1.-y*y)*cos(h),y,sqrt(1.-y*y)*sin(h))*r; vec3 z=W*c; vec3 u=card(z); float nr=dot(z,F); vec2 q=rot(f*1.7+.25*sin(T*.5+f))*u.xy; float s=(.27+.07*h1(f+S))*(nr<0.?1.:.80),d=star(q,s,.47)-.018; int j=i%4; vec3 k=j==0?B:j==1?vec3(.16,.38,.84):j==2?vec3(.10,.58,.33):vec3(1.,.72,.12); if(nr>.15) k=mix(k,A,.38); float n5=2.*PI/5.,an=atan(q.x,q.y); float fa=mod(an+n5*.5,n5)-n5*.5; put(m.c,mix(k,D,.55)*.72,d-.026); put(m.c,k,d); put(m.c,mix(k,vec3(1.,.97,.85),.42+.25*step(.6,sin(T*.9+f*2.1+dot(P,vec3(2.))))),max(d+.012,-fa*length(q))); } m.glass=1.; m.gl=1.;`,
  },
  bear: {
    glass: 1,
    f: `m.c=mix(mix(A,D,.22),A,smoothstep(-.5,.6,O.y)); put(m.c,mix(A,D,.45),O.y+.46+.05*sin(O.x*6.)); vec3 ro=lo/1.12+vec3(0.,.05,0.),sl=normalize(uInv*uSun); float t=0.,mn=9.,h=1.; for(int i=0;i<40;i++){ vec3 p=ro+lr*t; vec3 a=vec3(abs(p.x),p.yz); float d=ell3(p-vec3(0.,.25,0.),vec3(.335,.295,.29)); d=min(d,length(a-vec3(.255,.50,-.02))-.125); d=min(d,ell3(p-vec3(0.,-.22,0.),vec3(.30,.30,.26))); d=min(d,ell3(a-vec3(.31,-.12,.12),vec3(.10,.15,.11))); d=min(d,ell3(a-vec3(.19,-.49,.12),vec3(.135,.115,.17))); d=min(d,ell3(p-vec3(0.,.17,.25),vec3(.145,.105,.10))); mn=min(mn,d/(1.+t*.1)); h=d; if(d<.004||t>2.2) break; t+=max(d,.008)*.9; }
     if(h<.012){ vec3 p=ro+lr*t,a=vec3(abs(p.x),p.yz); vec3 k=B,sh=mix(B,D,.42); float up=dot(normalize(p-vec3(0.,p.y>-.02?.25:-.22,0.)),sl)+(vn(p*9.)-.5)*.12; k=mix(sh,B,smoothstep(-.10-px,-.10+px,up)); float pt=px*1.2,be=ell3(p-vec3(0.,-.21,.24),vec3(.18,.20,.12)); k=mix(k,mix(k,vec3(1.),.6),smoothstep(pt,-pt,be)); k=mix(k,vec3(.98,.55,.42),smoothstep(pt,-pt,length(a.xy-vec2(.255,.50))-.065)*step(-.02,p.z)); k=mix(k,vec3(1.,.97,.88),smoothstep(pt,-pt,ell(p.xy-vec2(0.,.17),vec2(.135,.095)))*step(.1,p.z)); k=mix(k,vec3(.99,.62,.45),smoothstep(pt,-pt,length(a.xy-vec2(.235,.17))-.050)*step(.05,p.z)); vec3 bk=vec3(.13,.09,.16); k=mix(k,bk,smoothstep(pt,-pt,ell(a.xy-vec2(.135,.295),vec2(.048,.060)))*step(.05,p.z)); k=mix(k,vec3(1.),smoothstep(pt,-pt,length(vec2(p.x-sign(p.x)*.135+.015,p.y-.318))-.015)*step(.05,p.z)); k=mix(k,bk,smoothstep(pt,-pt,ell(p.xy-vec2(0.,.205),vec2(.052,.034)))*step(.1,p.z)); k=mix(k,bk,smoothstep(pt,-pt,arc(vec2(a.x-.035,-(p.y-.165)),.035,1.3)-.010)*step(.1,p.z)); k=mix(k,vec3(.98,.55,.42),smoothstep(pt,-pt,length(a.xy-vec2(.19,-.50))-.070)*step(.2,p.z)); m.c=k; } else put(m.c,mix(A,D,.95),mn-.040);
     for(int i=0;i<4;i++){ float f=float(i); vec3 u=card(transpose(uInv)*((h33(vec3(f+4.,S*3.,6.))-.5)*1.5)); put(m.c,mix(C,vec3(1.),.5),abs(length(u.xy)-.045-.02*h1(f))-.012); } m.glass=1.; m.gl=1.;`,
  },
  strata: {
    f: `vec3 q=P; vec3 ey=normalize(vec3(.20,-.26,.94)),u=normalize(cross(vec3(0,1,0),ey)),v=cross(ey,u); vec2 e=vec2(dot(P,u),dot(P,v)); float el=length(e*vec2(.80,1.15)),tw=step(0.,dot(P,ey))*exp(-el*el*15.); e=rot(tw*(3.4+.25*sin(T*.25)))*e; q=mix(q,u*e.x+v*e.y+ey*dot(P,ey),step(.001,tw)); float b=q.y*3.5+.30*sin(q.x*2.9+S*17.+T*.05)+.16*sin(q.z*4.7-T*.04)+(vn(q*2.6+S*5.)-.5)*.85+(vn(q*7.)-.5)*.13+3.; float i=floor(b*2.),f=fract(b*2.); int j=int(mod(i,7.)); vec3 k=j==0?A:j==1?vec3(1.,.93,.76):j==2?B:j==3?C:j==4?vec3(.86,.20,.34):j==5?A:B; if(int(mod(i,14.))==13) k=D; m.c=k; float w=max(fwidth(b)*1.3,.02); bool sp=int(mod(i,14.))==13; vec3 lk=sp?vec3(.36,.24,.62):mix(k,vec3(1.,.97,.88),.38); m.c=mix(m.c,lk,smoothstep(w,-w,abs(f-.72)-.055-.05*sin(q.x*5.+i))); m.c=mix(m.c,mix(k,D,.55),smoothstep(w,-w,f-.10)); if(sp){ vec3 g=cells(P*6.+S*3.); float sd=g.x-.06-.09*g.z; put(m.c,vec3(1.,.95,.70),sd*.5); m.e=vec3(1.,.85,.5)*cut(sd*.5)*.5; } put(m.c,D,el-.120); put(m.c,B,el-.092); put(m.c,vec3(1.,.93,.76),el-.040); m.gl=.8;`,
  },
};
// ---- some old kinds are painted exactly like a new one ----
LOOKS['old-glitter'] = LOOKS.glitter;
LOOKS['old-cateye'] = LOOKS.cateye;
LOOKS['old-half'] = LOOKS.halfhalf;
LOOKS['old-eyeball'] = LOOKS.eyeball;
LOOKS['old-galaxy'] = LOOKS.galaxy;
// ---- balls that are no longer in the machine (`retired` in catalogue.js), exactly as they were ----
LOOKS.melon = LOOKS.rind;
LOOKS.rosewindow = LOOKS.window;
LOOKS.stitch = {
  f: `${SEAM} m.c=A; put(m.c,mix(A,D,.35),(vn(P*5.)-.36)*.4); put(m.c,C,(.66-vn(P*6.+4.))*.4); float a=abs(sd); put(m.c,mix(A,D,.75),a-.016); float k=fract(th*24./(2.*PI)+a*2.2),t=max(abs(a-.095)-.070,abs(k-.5)*.25-.040); put(m.c,mix(A,D,.75),t-.014+.006*step(.5,k)); put(m.c,B,t); m.gl=.3;`,
};
Object.assign(LOOKS, STAND_LOOKS);
