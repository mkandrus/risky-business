// The last touch: bend the lens, a little light around true highlights, grade, encode. Nothing here adds texture. What moves the
// whole picture (streaks, two-tone, vignette) is asked for with setGrade() and always fades by itself.
export const fsv = 'out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
export const blurF =
  'precision highp float; in vec2 v; out vec4 o; uniform sampler2D tA; uniform vec2 uD; uniform float uT; float dark(float a){ return clamp(a<.215?(.18-a)*7.15:(a<.62?.5-a:1.-a)*4.,0.,1.); } void main(){ vec3 s=vec3(0.); float k=0.,a=0.; for(int i=-5;i<=5;i++){ float w=exp(-float(i*i)/11.); vec3 c=texture(tA,v+uD*float(i)).rgb; c=min(max(c-uT,0.),vec3(3.)); s+=c*w; float d=texture(tA,v+uD*float(i)).a; a+=(uT>0.?dark(d):d)*w; k+=w; } o=vec4(s/k,a/k); }';
export const finalF = /* glsl */ `
precision highp float; in vec2 v; out vec4 o; uniform sampler2D tA,tB; uniform highp sampler2D tD; uniform vec4 uCam; uniform vec3 uTouch; uniform vec2 uRes;
uniform float uTime,uTape,uSlow,uExpo,uSat,uFade,uPunch,uFish,uAsp,uBase,uBloom,uCon,uLift,uVig,uStreak,uImp,uImpT; uniform vec3 uFadeC,uTint,uStreakC,uImpA,uImpB,uInk; uniform vec2 uMid;
vec2 bend(vec2 p){ if(uFish<.01) return p; float m=length(vec2(uAsp,1.)); vec2 q=vec2(p.x*uAsp,p.y)/m; float r=length(q); float s=tan(r*uFish)/tan(uFish); q*=s/max(r,1e-4); return vec2(q.x/uAsp,q.y)*m; }
#ifdef CRISP
// a phone: the picture is made larger here, so no row can be skipped. One look, pushed away from its four neighbours and never past them
vec3 src(vec2 p){ vec2 u=p*.5+.5, t=1./vec2(textureSize(tA,0)); vec3 c=texture(tA,u).rgb, n=texture(tA,u+vec2(0.,t.y)).rgb, s=texture(tA,u-vec2(0.,t.y)).rgb, e=texture(tA,u+vec2(t.x,0.)).rgb, w=texture(tA,u-vec2(t.x,0.)).rgb;
  return clamp(c+(c-(n+s+e+w)*.25)*CRISP, min(c,min(min(n,s),min(e,w))), max(c,max(max(n,s),max(e,w)))); }
#else
// four looks around each spot, so bending the picture never skips or doubles a row of it
vec3 src(vec2 p){ vec2 a=.55/uRes, b=vec2(-a.y,a.x)*.45; p=p*.5+.5; return (texture(tA,p+a*.5+b).rgb+texture(tA,p-a*.5-b).rgb+texture(tA,p+vec2(a.x,-a.y)*.5-b*.2).rgb+texture(tA,p-vec2(a.x,-a.y)*.5+b*.2).rgb)*.25; }
#endif
vec3 src1(vec2 p){ return texture(tA,p*.5+.5).rgb; }
vec3 enc(vec3 c){ return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c)); }
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
// one over the distance: straight across a flat surface, so whatever is left over is a step from one form to another
float inv(ivec2 p){ return uCam.x-texelFetch(tD,clamp(p,ivec2(0),textureSize(tD,0)-1),0).r*uCam.y; }
// the short dark line under a chin, a sleeve, a hem, a sill: only just below something that hangs 2 to 9 cm in front. Not an outline.
// It counts in whole pixels of the picture: anything between them beats against the screen and turns the line into dashes
float under(vec2 q){
  float skin=1.-smoothstep(.55,.7,texture(tA,q*.5+.5).a); if(skin<=0.) return 0.; // on skin only: under a chin, a sleeve, a hem. Folds of cloth get no lines
  ivec2 n=textureSize(tD,0), p=ivec2((q*.5+.5)*vec2(n)); float i=inv(p), z=1./max(i,1e-4); if(z>8.) return 0.;
  int s=int(clamp(.0065*float(n.y)/(z*uCam.z)+.5,2.,24.)); float zz=z*z, b=(i-inv(p-ivec2(0,s)))*zz; if(abs(b)>.02) return 0.;
  int a=max(2,s/2), b2=2*a; vec4 k=vec4(inv(p+ivec2(-b2,s)),inv(p+ivec2(b2,s)),inv(p+ivec2(-a,s)),inv(p+ivec2(a,s)))-i; // a hem is straight, a fringe of hair is not k=k*zz-b;
  k=smoothstep(.018,.026,k)*(1.-smoothstep(.07,.10,k));
  // skin over skin must still be in front 5 cm further up. A chin is; the tip of a nose is not, and its line looked like a scab. From the side a jaw
  // and the ends of hair lie along the neck, not in front of it: a line there comes out torn, so there is none. A visor keeps its own
  float up=(inv(p+ivec2(0,int(.025*float(n.y)/(z*uCam.z))))-i)*zz, own=1.-smoothstep(.55,.7,texture(tA,q*.5+.5+vec2(0.,float(s)/float(n.y))).a); skin*=mix(1.,smoothstep(.034,.066,up),own);
  vec2 e=1.5/vec2(n), w=q*.5+.5; if(min(min(texture(tA,w).a,texture(tA,w-vec2(0.,e.y)).a),min(texture(tA,w-vec2(e.x,0.)).a,texture(tA,w+vec2(e.x,0.)).a))<.215) skin*=(1.-own)*(1.-smoothstep(.018,.03,up));
  return skin*smoothstep(.55,.95,dot(k,vec4(.25)))*(1.-smoothstep(4.5,8.,z)); }
float lin(vec3 c){ return dot(c,vec3(.30,.55,.15))+1e-4; }
// Shade is a big coloured shape or it is no colour at all. A strip of it a few pixels wide between two other things (the side of a window
// frame, the line under a sill) reads as a coloured fringe: it takes the colour of what it lies next to and stays only as a darker tone.
// Small shadows, and the rim of large ones, lose about a third of their colour. wide: how much of the picture round here is in shade
vec3 calm(vec3 c,vec2 q,float wide){
  vec4 m=texture(tA,q*.5+.5); if(m.a>.985||m.a<.6) return c; float sh=smoothstep(.98,.85,m.a), l=lin(c); vec3 h=c/l;
  c=mix(c,vec3(l)*mix(vec3(1.),h,.64),sh*(1.-smoothstep(.3,.75,wide)));
  float s=max(1.,uRes.y/1080.); vec3 to=vec3(0.); float tw=0.;
  for(int i=0;i<2;i++){ vec2 d=(i==0?vec2(1.,0.):vec2(0.,1.))*2.*s/uRes; float w[2]; vec3 t[2];
    for(int j=0;j<2;j++){ w[j]=0.; t[j]=vec3(0.); for(int k=1;k<=2;k++){ vec3 a=src1(q+d*(j==0?3.:-3.)*float(k)); float f=smoothstep(.18,.45,length(a/lin(a)-h)); if(f>w[j]){ w[j]=f; t[j]=a; } } }
    float f=w[0]*w[1]; to+=f*(t[0]+t[1]); tw=max(tw,f); }
  vec3 g=to/lin(to)-1.; g*=min(1.,length(c/lin(c)-1.)/max(length(g),1e-3)); // never more colourful than it was
  c=mix(c,lin(c)*(1.+g),tw*sh*.85*step(1e-3,lin(to)-1e-4)); return max(c,0.); }
void main(){
  vec2 p=v*2.-1., p0=p;
  if(uTape>0.){ float tr=smoothstep(.985,1.,sin(v.y*3.+uTime*.7)); p.x+=uTape*tr*.004*sin(v.y*90.+uTime*30.); }
  vec2 q=bend(p); vec3 c=src(q);
  if(uPunch>.02) for(int i=1;i<5;i++) c=mix(c,src(bend(mix(uMid,p,1.-uPunch*.012*float(i)*smoothstep(.25,1.,length(p))))),1./float(i+1));
  if(uCam.w>0.) c=mix(c,c*vec3(.30,.10,.16)+uTouch*.18,under(q)*uCam.w);
  vec4 near=texture(tB,q*.5+.5); c=calm(c,q,near.a);
  c+=near.rgb*uBloom;
  c*=uExpo/uBase*uTint;
  // too bright to show: keep the hue, let it whiten a little
  float m=max(c.r,max(c.g,c.b)); if(m>.92){ float k=.92+.08*(1.-exp(-(m-.92)*2.2)); c=mix(c*(k/m),vec3(k),clamp((m-1.)*.12,0.,.6)); }
  c=enc(clamp(c,0.,1.));
  float l=dot(c,vec3(.30,.55,.15)); c=max(mix(vec3(l),c,uSat/1.12*mix(1.,.72,uTape)),0.);
  c=mix(c,c*c*(3.-2.*c),uCon);
  c=mix(uInk,vec3(1.),clamp(mix(c,sqrt(c)*c,-uLift),0.,1.)); // below zero: middles go deep and rich, the brightest stay
  float r=length(vec2(p0.x*uAsp,p0.y))/length(vec2(uAsp,1.));
  c=mix(c,c*vec3(.55,.42,.62),smoothstep(.55,1.15,r)*clamp(uVig+uSlow*.55+uTape*.35,0.,1.));
  if(uImp>.001){ float w=l+.02*sin(atan(p0.y-uMid.y,(p0.x-uMid.x)*uAsp)*46.)*r; float k=clamp((w-uImpT)/max(fwidth(w),.004)+.5,0.,1.); c=mix(c,mix(uImpA,uImpB,k),uImp); }
  if(uStreak>.001){ vec2 s=vec2((p0.x-uMid.x)*uAsp,p0.y-uMid.y); float an=(atan(s.y,s.x)/6.2831853+.5)*72.,i=floor(an),f=fract(an)-.5,sd=floor(uTime*18.),g=h1(i+sd*13.),L=length(s);
    float from=mix(.62,1.5,g)/(.55+.45*uStreak), w=(L-from)*mix(.10,.34,h1(i*3.1+sd)), k=clamp((w-abs(f))/max(fwidth(an),1e-3)*(1./1.)+.5,0.,1.)*step(from,L)*step(.45,h1(i*7.7+sd));
    c=mix(c,uStreakC,k*min(1.,uStreak*1.4)*.9); }
  c=mix(c,uFadeC,uFade); o=vec4(clamp(c,0.,1.),1.); }`;
// The very last step: smooth every stair-step left on the finished picture (after FXAA 3.11, T. Lottes). It walks along an edge to both
// its ends and slides the pixel towards the other side by as much as the line really covers. Flat areas are returned untouched.
export const smoothF = /* glsl */ `
precision highp float; in vec2 v; out vec4 o; uniform sampler2D tA; uniform vec2 uPx;
float lum(vec3 c){ return dot(c,vec3(.30,.55,.15))+.12*(c.r-c.b); }
float at(vec2 p){ return lum(texture(tA,p).rgb); }
void main(){
  vec2 t=uPx; vec3 c=texture(tA,v).rgb; float M=lum(c),n=at(v+vec2(0.,t.y)),s=at(v-vec2(0.,t.y)),e=at(v+vec2(t.x,0.)),w=at(v-vec2(t.x,0.));
  float hi=max(M,max(max(n,s),max(e,w))),lo=min(M,min(min(n,s),min(e,w))),R=hi-lo; o=vec4(c,1.); if(R<max(.02,hi*.07)) return;
  float ne=at(v+t),sw=at(v-t),nw=at(v+vec2(-t.x,t.y)),se=at(v+vec2(t.x,-t.y));
  bool H=abs(nw+sw-2.*w)+2.*abs(n+s-2.*M)+abs(ne+se-2.*e)>=abs(nw+ne-2.*n)+2.*abs(w+e-2.*M)+abs(sw+se-2.*s);
  float a=H?s:w,b=H?n:e,ga=abs(a-M),gb=abs(b-M); bool A=ga>=gb; float g=.25*max(ga,gb),st=(H?t.y:t.x)*(A?-1.:1.),mid=.5*((A?a:b)+M);
  vec2 q=v+(H?vec2(0.,st):vec2(st,0.))*.5,d=H?vec2(t.x,0.):vec2(0.,t.y),p1=q,p2=q; float l1=0.,l2=0.; bool d1=false,d2=false; float k=1.;
  for(int i=0;i<11;i++){ if(!d1){ p1-=d*k; l1=at(p1)-mid; d1=abs(l1)>=g; } if(!d2){ p2+=d*k; l2=at(p2)-mid; d2=abs(l2)>=g; } if(d1&&d2) break; k=i<4?1.:i<7?2.:4.; }
  float x1=H?v.x-p1.x:v.y-p1.y,x2=H?p2.x-v.x:p2.y-v.y; bool near=x1<x2; float off=((near?l1:l2)<0.)!=(M-mid<0.)?.5-min(x1,x2)/(x1+x2):0.;
  float sb=clamp(abs((2.*(n+s+e+w)+ne+nw+se+sw)/12.-M)/R,0.,1.); sb=sb*sb*(3.-2.*sb); off=max(off,sb*sb*.2);
  o.rgb=texture(tA,v+(H?vec2(0.,st):vec2(st,0.))*off).rgb; }`;
