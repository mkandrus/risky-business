// Custom GLSL3 procedural shader looks for the 27 map-themed Stand balls.
// Uses the exact helpers from balls/looks.js (NOISE, LIB, VERT).
export const STAND_LOOKS = {
  // ---- Valparaíso ----
  valpotin: {
    v: `float a=atan(p.z,p.x),l=length(p.xz); return p*(1.+.024*cos(a*22.)*sm(.12,.55,l));`,
    f: `float a=atan(P.z,P.x),l=length(P.xz),rib=cos(a*22.)*smoothstep(.12,.55,l); float blk=P.y+.18*sin(a*2.+S*6.); m.c=blk>0.?A:B; put(m.c,C,abs(blk)-.055); put(m.c,mix(m.c,D,.48),(.35-rib)*.22); put(m.c,mix(m.c,C,.35),(rib-.55)*-.22); float seam=abs(P.y-.42)-.018; put(m.c,D,seam); float rv=length(vec2((fract(a*11./(2.*PI))-.5)*2.*PI/11.*l,P.y-.42))-.026; put(m.c,C,rv); put(m.c,mix(D,vec3(.55,.22,.16),.6),(.30-vn(P*9.+S*5.))*.35); m.gl=.65;`,
  },
  ascensor: {
    v: `float r=1.+.025*sm(.72,.92,abs(p.y)); r-=.022*(1.-sm(.0,.06,abs(p.x))); return p*r;`,
    f: `m.c=A; put(m.c,B,P.y-.32); put(m.c,D,abs(P.y-.32)-.035); put(m.c,D,abs(P.y+.44)-.030); put(m.c,mix(A,D,.45),P.y+.46); float cab=abs(P.x)-.030; put(m.c,D,cab); put(m.c,mix(D,C,.5),abs(P.x)-.012); if(abs(P.z)>.35){ float wn=box(vec2(abs(P.x)-.24,P.y-.04),vec2(.13,.16))-.02; put(m.c,D,wn-.026); put(m.c,C,wn); m.e+=C*cut(wn)*.32; put(m.c,B,max(wn,abs(P.y-.06)-.014)); } if(abs(P.y)>.72){ float pr=length(P.xz); put(m.c,D,abs(pr-.30)-.045); put(m.c,B,pr-.12); } m.gl=.55;`,
  },
  valpocat: {
    v: `float r=1.; for(int i=0;i<2;i++){ vec3 e=normalize(vec3(i==0?.54:-.54,.80,.14)); float d=length(p-e)/.38; r+=.56*pow(max(0.,1.-d),1.25); } return p*r;`,
    f: `m.c=A; put(m.c,B,(.56-vn(P*3.2+S*7.))*.55); put(m.c,C,(.68-vn(P*5.1-S*4.))*.45); vec3 er=normalize(vec3(.52,.80,.15)); float ed=length(vec3(abs(P.x),P.yz)-er); put(m.c,D,max(ed-.22,.10-P.z)); put(m.c,C,max(ed-.11,.10-P.z)); if(P.z>0.){ vec2 q=P.xy,e=vec2(abs(q.x),q.y); vec2 u=rot(-.24)*(e-vec2(.30,.14)); float ey=max(length(u-vec2(0.,.14))-.21,length(u+vec2(0.,.14))-.21); put(m.c,D,ey-.036); put(m.c,C,ey); put(m.c,D,max(ey,ell(u,vec2(.032,.11)))); m.e+=C*cut(ey)*.45; put(m.c,D,tri(q,vec2(-.07,.01),vec2(.07,.01),vec2(0.,-.06))-.012); put(m.c,D,arc(vec2(abs(q.x)-.075,-(q.y+.11)),.075,1.35)-.018); for(int i=0;i<3;i++){ float k=float(i); put(m.c,D,seg(e,vec2(.42,-.04-k*.075),vec2(.72,-.01-k*.10))-.014); } } m.gl=.72;`,
  },

  // ---- Bangkok ----
  tuktuk: {
    f: `m.c=A; float roof=P.y-.34-.04*sin(atan(P.z,P.x)*10.); put(m.c,D,roof-.025); put(m.c,B,roof); put(m.c,C,abs(P.y+.08)-.048); put(m.c,D,abs(P.y+.08)-.062+step(.055,abs(P.y+.08))); if(P.z>0.){ vec2 e=vec2(abs(P.x),P.y); float hl=length(e-vec2(.30,-.16))-.155; put(m.c,D,hl-.032); put(m.c,C,hl); put(m.c,vec3(1.,.99,.92),hl+.045); m.e+=C*cut(hl)*.65; float gr=box(P.xy-vec2(0.,-.22),vec2(.12,.14))-.02; put(m.c,D,gr); put(m.c,B,max(gr,abs(fract(P.y*18.)-.5)*.055-.012)); } else { float st=abs(fract(P.x*5.)-.5)*.2-.035; put(m.c,B,max(st,P.y-.30)); } m.gl=.88;`,
  },
  neonbowl: {
    glass: 1,
    f: `m.c=mix(D,mix(D,A,.22),smoothstep(-.6,.7,O.y)); vec3 g=card(vec3(0.)); vec2 q=g.xy; float bw=max(ell(q-vec2(0.,-.10),vec2(.44,.32)),q.y+.08); put(m.c,mix(A,D,.4),bw-.035); put(m.c,A,bw); put(m.c,B,max(bw,abs(q.y+.24)-.024)); m.e+=A*cut(abs(bw)-.022)*.75; float rim=ell(q-vec2(0.,-.08),vec2(.44,.07)); put(m.c,C,rim); for(int i=0;i<3;i++){ float k=float(i)-1.; float sx=q.x-k*.15-.05*sin(q.y*12.-T*2.6+k*2.); float sm_=max(abs(sx)-.018,max(.02-q.y,q.y-.56)); put(m.c,B,sm_); m.e+=B*cut(sm_)*.85; } float ch=min(seg(q,vec2(-.12,-.04),vec2(.52,.36)),seg(q,vec2(-.02,-.06),vec2(.56,.22)))-.016; put(m.c,C,ch); m.e+=C*cut(ch)*.55; m.glass=1.; m.gl=1.;`,
  },
  goldgong: {
    v: `float d=length(vec2(p.x,p.y)),k=(1.-sm(.0,.42,d))*sm(.55,.85,abs(p.z)); return p*(1.+.13*k);`,
    f: `float r=length(P.xy),a=atan(P.y,P.x); vec3 hm=cells(P*11.+S*5.); m.c=A; put(m.c,mix(A,C,.55),(.42-hm.x)*.35); put(m.c,mix(A,D,.42),(hm.x-.55)*-.35); if(abs(P.z)>.2){ put(m.c,B,abs(r-.78)-.095); put(m.c,D,abs(r-.68)-.022); put(m.c,D,abs(r-.88)-.022); put(m.c,mix(A,C,.65),abs(r-.50)-.025); put(m.c,C,r-.24); put(m.c,vec3(1.,.98,.85),length(P.xy-vec2(-.07,.08))-.075); float rs=abs(fract(a*12./(2.*PI))-.5)*r*.52-.014; if(r>.45&&r<.66) put(m.c,D,rs); m.e+=A*cut(r-.28)*.22; } else { put(m.c,B,abs(P.z)-.18); } m.gl=.92;`,
  },

  // ---- The Alley ----
  gachacup: {
    glass: 1,
    f: `float eq=P.y; if(eq<0.){ m.c=A; put(m.c,mix(A,D,.45),(vn(P*5.+S)-.38)*.35); put(m.c,B,abs(eq)-.055); m.gl=.85; } else { m.c=mix(C,vec3(1.,.98,.94),.42+.35*smoothstep(0.,.8,O.y)); mat3 W=transpose(uInv); for(int i=0;i<6;i++){ float k=float(i); vec3 p0=W*((h33(vec3(k+2.,S*7.,4.))-.5)*1.05+vec3(0.,.18,0.)); vec3 u=card(p0); vec3 col=i%3==0?A:i%3==1?C:B; float d=length(u.xy)-.16; put(m.c,D,d-.022); put(m.c,col,d); put(m.c,vec3(1.),length(u.xy-vec2(-.05,.05))-.04); } put(m.c,B,eq-.055); m.glass=1.; m.gl=1.; } put(m.c,D,abs(abs(eq)-.055)-.012);`,
  },
  sentotub: {
    glass: 1,
    f: `m.c=mix(B,mix(B,vec3(.08,.36,.55),.55),1.-smoothstep(-.6,.5,O.y)); vec3 g=card(vec3(0.)); vec2 q=g.xy+vec2(0.,-.04*sin(T*2.2)); float bd=ell(q-vec2(-.04,-.12),vec2(.32,.20)); float hd=length(q-vec2(.16,.14))-.18; float tl=tri(q,vec2(-.28,-.06),vec2(-.42,.10),vec2(-.34,-.18)); float dk=min(min(bd,hd),tl); put(m.c,mix(A,D,.35),dk-.026); put(m.c,A,dk); put(m.c,C,ell(q-vec2(.11,.19),vec2(.08,.05))); float bk=ell(q-vec2(.34,.11),vec2(.11,.055)); put(m.c,D,bk); put(m.c,vec3(.12,.08,.18),length(q-vec2(.21,.18))-.036); put(m.c,vec3(1.),length(q-vec2(.20,.195))-.012); for(int i=0;i<7;i++){ float k=float(i); float y=fract(h1(k+3.)+T*.12)*1.5-.75; vec3 u=card(bx*((h1(k+8.)-.5)*1.3)+by*y+F*(h1(k+1.)-.5)*.6); put(m.c,vec3(1.,.99,.96),abs(length(u.xy)-.045-.02*h1(k))-.012); } m.glass=1.; m.gl=1.;`,
  },
  spintop: {
    v: `float a=atan(p.z,p.x); float fac=1.+.03*cos(a*10.)*(1.-sm(.65,.95,abs(p.y))); vec3 q=p*fac; q.y*=1.+.08*sm(.55,1.,-p.y); q.xz*=1.-.10*sm(.25,.95,-p.y); return q;`,
    f: `float a=atan(P.z,P.x)+T*.6,r=length(P.xz); m.c=A; float rg=abs(fract(P.y*5.+.5)-.5)*.2-.035; put(m.c,B,rg); put(m.c,C,abs(P.y-.14)-.040); put(m.c,D,abs(P.y+.18)-.035); float sp=abs(fract((a+P.y*3.2)*6./(2.*PI))-.5)*r*.38-.035; if(abs(P.y)<.52) put(m.c,C,sp); if(P.y>.58){ put(m.c,D,r-.36); put(m.c,C,abs(r-.22)-.035); put(m.c,B,r-.12); } if(P.y<-.68) put(m.c,D,r-.28); m.gl=.92;`,
  },

  // ---- Mexico City ----
  talavera: {
    f: `vec3 q=ico(P); vec2 u=q.xy; float r=length(u),a=atan(u.y,u.x); m.c=B; float pet=r-.27-.08*cos(a*8.); put(m.c,A,pet); put(m.c,B,r-.16-.03*cos(a*8.+PI/8.)); put(m.c,C,r-.085); put(m.c,D,abs(r-.38)-.022); float dot_=length(u-vec2(cos(floor(a*4./PI+.5)*PI/4.),sin(floor(a*4./PI+.5)*PI/4.))*.43)-.034; put(m.c,A,dot_); m.gl=.96;`,
  },
  picado: {
    f: `float a=atan(P.z,P.x),y=P.y,row=floor((y+1.)*3.5),f=fract((y+1.)*3.5); vec3 col=mod(row,4.)<.5?A:mod(row,4.)<1.5?B:mod(row,4.)<2.5?C:D; m.c=col; float sc=f-.14-.06*abs(sin(a*10.+row)); put(m.c,mix(col,D,.48),abs(sc)-.025); vec2 u=vec2((fract(a*8./(2.*PI)+row*.5)-.5)*2.*PI/8.*max(length(P.xz),.2),f-.55); float cut1=star(u,.12,.45); float cut2=abs(u.x)+abs(u.y)-.07; put(m.c,vec3(1.,.97,.90),min(cut1,cut2)); m.gl=.24;`,
  },
  axolotl: {
    v: `float r=1.; for(int i=0;i<3;i++){ float k=float(i)-1.; for(int j=0;j<2;j++){ float s=j==0?-1.:1.; vec3 g=normalize(vec3(s*.94,k*.32,.18)); float d=length(p-g)/.25; r+=.24*pow(max(0.,1.-d),1.2); } } return p*r;`,
    f: `m.c=A; put(m.c,C,P.y+.24+.06*sin(P.x*5.)); for(int i=0;i<3;i++){ float k=float(i)-1.; vec3 g=normalize(vec3(.94,k*.32,.18)); float d=length(vec3(abs(P.x),P.yz)-g)-.20; put(m.c,B,d); put(m.c,mix(B,C,.45),d+.06); } put(m.c,B,max(abs(P.x)-.045,P.z+.10)); if(P.z>0.){ vec2 q=P.xy,e=vec2(abs(q.x),q.y); put(m.c,mix(A,B,.5),ell(e-vec2(.44,-.06),vec2(.11,.065))); put(m.c,vec3(.12,.08,.18),length(e-vec2(.27,.14))-.082); put(m.c,vec3(1.),length(e-vec2(.245,.17))-.028); put(m.c,D,arc(vec2(q.x,-(q.y+.06)),.20,1.05)-.020); } m.gl=.78;`,
  },

  // ---- Perugia ----
  archkey: {
    v: `float n=vn(p*8.+uS*5.); vec2 q=p.xy; float k=step(.4,p.z)*(1.-sm(.28,.42,max(abs(q.x)-.18-q.y*.12,abs(q.y)-.32))); return p*(.98+.025*n+.045*k);`,
    f: `vec3 st=cells(P*3.6+S*7.); m.c=A; put(m.c,mix(A,B,.45),(.52-vn(P*5.+S*3.))*.5); put(m.c,D,.075-(st.y-st.x)); if(P.z>0.){ vec2 q=P.xy; float w=.22+q.y*.14; float ks=max(abs(q.x)-w,abs(q.y)-.36); put(m.c,D,ks-.035); put(m.c,C,ks); put(m.c,B,ks+.065); put(m.c,D,abs(ks+.12)-.016); } m.gl=.16;`,
  },
  townclock: {
    f: `m.c=A; put(m.c,mix(A,D,.45),(.48-vn(P*4.+S))*.4); vec2 q=vec2(P.x*(P.z>=0.?1.:-1.),P.y); float r=length(q); if(abs(P.z)>.2){ put(m.c,B,abs(r-.66)-.075); put(m.c,D,abs(r-.73)-.016); put(m.c,D,abs(r-.58)-.016); put(m.c,C,r-.57); put(m.c,A,r-.53); for(int i=0;i<12;i++){ vec2 u=rot(float(i)*PI/6.)*q; put(m.c,B,box(u-vec2(0.,.44),vec2(i%3==0?.024:.012,i%3==0?.065:.042))); } put(m.c,B,seg(rot(T*.08)*q,vec2(0.),vec2(0.,.26))-.024); put(m.c,C,seg(rot(T*.55)*q,vec2(0.),vec2(0.,.38))-.015); put(m.c,B,length(q)-.055); } else { put(m.c,B,abs(P.z)-.06); } m.gl=.88;`,
  },
  griffin: {
    f: `m.c=A; put(m.c,mix(A,D,.48),(.45-vn(P*4.+S*6.))*.5); float a=atan(P.y,abs(P.x)); float wg=abs(fract(a*6./PI)-.5)*length(P.xy)-.045; if(abs(P.x)>.35&&P.y>-.35&&P.y<.55){ put(m.c,B,wg); put(m.c,C,wg+.028); } if(P.z>0.){ vec2 q=P.xy; float sh=max(abs(q.x)-.38+max(0.,-q.y-.05)*.55,max(q.y-.36,-q.y-.44)); put(m.c,D,sh-.038); put(m.c,B,sh); put(m.c,A,sh+.055); float hd=min(ell(q-vec2(-.02,.08),vec2(.16,.14)),tri(q,vec2(.08,.12),vec2(.28,.04),vec2(.08,-.04))); put(m.c,C,hd); put(m.c,D,length(q-vec2(.02,.11))-.032); m.e+=B*cut(abs(sh)-.025)*.35; } m.gl=.82;`,
  },

  // ---- Zuma Beach / Malibu ----
  surfstripe: {
    f: `m.c=A; float x=P.x; put(m.c,C,abs(x)-.24); put(m.c,B,abs(x)-.16); put(m.c,C,abs(x)-.055); put(m.c,D,abs(x)-.018); float d=abs(P.x)-.24; put(m.c,D,abs(d)-.016); put(m.c,mix(A,D,.35),(.42-vn(P*4.+S))*.3); m.gl=.96;`,
  },
  tidepool: {
    glass: 1,
    f: `m.c=mix(D,A,smoothstep(-.5,.7,O.y)); vec3 g=card(F*.25); put(m.c,mix(C,vec3(.88,.76,.56),.7),g.y+.34-.05*sin(g.x*6.)); vec3 u=card(vec3(0.)); vec2 q=rot(.35+sin(T*.5)*.08)*(u.xy-vec2(-.04,-.06)); float sf=star(q,.36,.44)-.035; put(m.c,D,sf-.025); put(m.c,B,sf); put(m.c,C,star(q,.16,.45)-.015); for(int i=0;i<5;i++){ float k=float(i); vec3 p0=card(bx*((h1(k+4.)-.5)*1.2)+by*((h1(k+9.)-.5)*1.1)); put(m.c,vec3(1.,.99,.96),abs(length(p0.xy)-.045-.02*h1(k))-.012); } m.glass=1.; m.gl=1.;`,
  },
  zumaswell: {
    glass: 1,
    f: `m.c=mix(D,A,smoothstep(-.3,.8,O.y)); vec3 bg=card(F*.55); put(m.c,C,length(bg.xy-vec2(.32,.36))-.18); vec3 g=card(vec3(0.)); vec2 q=g.xy; float ph=T*.9; float w1=q.y+.06-.16*sin(q.x*3.5+ph)-.12*exp(-pow((q.x+.08)*3.2,2.)); put(m.c,A,w1); put(m.c,B,max(w1,-(w1+.14))); float cr=arc(rot(-.35)*(q-vec2(-.06,.08)),.24,1.9)-.055; put(m.c,B,cr); put(m.c,C,cr+.028); for(int i=0;i<8;i++){ float k=float(i); vec2 sp=vec2(-.32+k*.09,.18+.06*sin(k*2.3+ph)); put(m.c,C,length(q-sp)-.025-.015*h1(k)); } m.glass=1.; m.gl=1.;`,
  },

  // ---- The Mall in Orem ----
  malltoken: {
    v: `float a=atan(p.y,p.x); float rim=1.-sm(.0,.18,abs(p.z)); return p*(1.+.018*cos(a*36.)*rim);`,
    f: `vec2 q=vec2(P.x*(P.z>=0.?1.:-1.),P.y); float r=length(q); m.c=A; put(m.c,mix(A,C,.5),(.58-vn(P*6.+S))*.35); if(abs(P.z)>.16){ put(m.c,B,abs(r-.68)-.055); put(m.c,D,abs(r-.74)-.018); put(m.c,D,abs(r-.62)-.018); float st=star(q,.38,.44)-.02; put(m.c,D,st-.025); put(m.c,C,st); put(m.c,B,star(q,.20,.44)-.012); } else { float fl=abs(fract(atan(P.y,P.x)*18./(2.*PI))-.5)*.2-.03; put(m.c,D,fl); } m.gl=.95;`,
  },
  neonpalms: {
    f: `m.c=D; float y=P.y,a=atan(P.z,P.x); float zz=abs(fract(a*4./(2.*PI)+y*1.4)-.5); put(m.c,A,abs(y+.34+zz*.26)-.055); put(m.c,B,abs(y+.18+zz*.26)-.045); m.e+=B*cut(abs(y+.18+zz*.26)-.035)*.45; if(P.z>0.){ vec2 q=P.xy; float sun=length(q-vec2(0.,.14))-.36; put(m.c,B,sun); put(m.c,C,max(sun,q.y-.22)); put(m.c,D,max(sun,abs(fract(q.y*11.)-.5)*.09-.018+step(.18,q.y))); m.e+=B*cut(sun)*.35; float tr=seg(q,vec2(-.02,-.36),vec2(.04,.08))-.028; put(m.c,D,tr); for(int i=0;i<5;i++){ float an=.55+float(i)*.50; vec2 tip=vec2(.04,.08)+vec2(cos(an),sin(an))*.26; put(m.c,A,seg(q,vec2(.04,.08),tip)-.024); } } m.gl=.78;`,
  },
  wasatch: {
    glass: 1,
    f: `m.c=mix(D,A,smoothstep(-.2,.85,O.y)); put(m.c,B,max(.05-O.y,O.y-.42)); vec3 g=card(F*.25); vec2 q=g.xy; float pk=q.y+.18-.42*max(0.,1.-abs(q.x+.18)*2.3)-.34*max(0.,1.-abs(q.x-.28)*2.6); put(m.c,D,pk); put(m.c,C,max(pk,-(q.y-.04+.10*sin(q.x*16.)))); put(m.c,mix(A,C,.7),max(pk,q.x+.18)); for(int i=0;i<14;i++){ float k=float(i); float y=fract(h1(k+5.)-T*.06)*1.6-.8; vec3 u=card(bx*((h1(k+1.)-.5)*1.4)+by*y+F*(h1(k+9.)-.5)*.8); put(m.c,C,length(u.xy)-.018-.014*h1(k)); } m.glass=1.; m.gl=1.;`,
  },

  // ---- The Snow House ----
  knitmitt: {
    v: `float la=asin(clamp(p.y,-1.,1.))*10.,lo_=atan(p.x,p.z)*14.; return p*(1.+.018*sin(la)*sin(lo_));`,
    f: `float la=asin(clamp(P.y,-1.,1.))/PI*10.+5.,lo_=atan(P.x,P.z)/(2.*PI)*14.+7.; vec2 st=fract(vec2(lo_,la))-.5; m.c=A; float band=abs(P.y); put(m.c,B,abs(band-.18)-.14); put(m.c,C,abs(band-.18)-.045); float dm=abs(fract(lo_*.5)-.5)+abs(fract(la*.5)-.5)-.34; if(band<.26) put(m.c,A,dm); if(P.y<-.55){ put(m.c,B,P.y+.56); put(m.c,D,abs(fract(lo_)-.5)*.14-.018); } put(m.c,mix(m.c,D,.35),length(st)-.34); m.gl=.05; m.wear=.7;`,
  },
  frostrime: {
    glass: 1,
    f: `m.c=mix(D,A,.42+.45*smoothstep(-.5,.7,O.y)); vec3 cr=cells(lo*3.6+S*7.); float e=(cr.y-cr.x)*.45; put(m.c,C,e-.035); put(m.c,B,e-.014); float rim=1.-nv; put(m.c,B,(.54-rim+(vn(P*12.)-.5)*.22)*.5); vec3 g=card(vec3(0.)); float sf=min(min(abs(g.x),abs(g.y)),min(abs(g.x+g.y)*.7,abs(g.x-g.y)*.7))-.012; put(m.c,B,max(sf,length(g.xy)-.38)); m.glass=1.; m.gl=1.;`,
  },
  hearthfire: {
    glass: 1,
    f: `m.c=mix(D,mix(D,A,.35),1.-smoothstep(-.6,.6,O.y)); vec3 g=card(vec3(0.)); vec2 q=g.xy; put(m.c,mix(D,vec3(.12,.08,.14),.7),q.y+.42-.05*sin(q.x*14.)); float sway=.06*sin(q.y*9.-T*4.2); float f1=ell(q-vec2(sway,-.14),vec2(.30*(1.-q.y*.6),.44)); float f2=ell(q-vec2(sway*.6,-.20),vec2(.19*(1.-q.y*.5),.30)); float f3=ell(q-vec2(0.,-.28),vec2(.10,.16)); put(m.c,A,f1); put(m.c,B,f2); put(m.c,C,f3); m.e+=A*cut(f1)*.55+B*cut(f2)*.65+C*cut(f3)*.7; for(int i=0;i<8;i++){ float k=float(i),ph=fract(h1(k)+T*.28); vec2 sp=vec2((h1(k+4.)-.5)*.55+.08*sin(ph*6.+k),-.32+ph*.95); float d=length(q-sp)-.022*(1.-ph*.6); put(m.c,C,d); m.e+=C*cut(d)*.9; } m.glass=1.; m.gl=1.;`,
  },

  // ---- Cappadocia / Anatolia ----
  nazar: {
    f: `m.c=A; put(m.c,mix(A,D,.48),(.45-vn(P*3.5+S))*.45); vec2 q=vec2(P.x*(P.z>=0.?1.:-1.),P.y); float r=length(q); if(abs(P.z)>.15){ put(m.c,B,r-.66); put(m.c,C,r-.46); put(m.c,D,r-.24); put(m.c,vec3(1.),length(q-vec2(-.09,.10))-.055); } m.gl=.98;`,
  },
  kilim: {
    f: `float a=atan(P.z,P.x)/(2.*PI)*6.,y=P.y*3.; vec2 u=fract(vec2(a,y))-.5; vec2 q=floor(abs(u)*6.)/6.; float d=q.x+q.y; m.c=A; put(m.c,D,d-.42); put(m.c,B,d-.30); put(m.c,C,d-.18); put(m.c,A,d-.08); float th=abs(fract(P.y*36.)-.5)*.08-.012; put(m.c,mix(m.c,D,.28),th); m.gl=.08; m.wear=.75;`,
  },
  dawnfloat: {
    v: `float a=atan(p.z,p.x),l=length(p.xz); float g=1.+.042*abs(sin(a*6.))*sm(.1,.6,l); vec3 q=p*g; q.xz*=1.-.16*sm(.35,1.,-p.y); return q;`,
    f: `float a=atan(P.z,P.x),gore=floor(mod(a*12./(2.*PI)+12.,12.)); m.c=mod(gore,3.)<.5?A:mod(gore,3.)<1.5?B:C; float seam=abs(fract(a*12./(2.*PI))-.5)*length(P.xz)*.52-.012; put(m.c,D,seam); float chev=abs(P.y-.04-.08*abs(fract(a*6./(2.*PI))-.5))-.075; put(m.c,D,chev-.016); put(m.c,C,chev); if(P.y<-.68){ float r=length(P.xz); put(m.c,D,r-.34); put(m.c,B,r-.22); m.e+=B*cut(r-.24)*.85; } m.gl=.55;`,
  },
};
