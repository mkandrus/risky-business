# Signs of life, for any town: washing that is cloth (it sways, see 'linen' in render.js), ships and small boats that read as ships from far away.
#   from lifekit import *
#   linen(P,(x,y,z),yaw,[('shirt','#e4572e'),('sheet','#f4e9d0','#355c7d')],surf='sheet')     hung from a point along yaw, about .7 m apiece
#   ship(P,x,z,length,hull colour,1 or -1)      cutter(P,x,z,yaw,length,colour)      crate and bench are elsewhere
import math, random
from place import *
from streetkit import grid
R=random.Random(41)
def _tone(c,k):
    a=[int(c[i:i+2],16) for i in (1,3,5)]; return '#%02x%02x%02x'%tuple(max(0,min(255,round(v+(255-v)*k if k>0 else v*(1+k)))) for v in a)
def _cloth(P,f,cols,rows,tint,top=0):
    """a sheet of cloth with shared corners. f(i/cols, j/rows) -> point, how far it hangs below the line, colour or None"""
    keep=P.far; P.far=True; m=P.mesh('linen'); P.far=keep; b=len(m['p']); pts=[[f(i/cols,j/rows) for i in range(cols+1)] for j in range(rows+1)]
    for j in range(rows+1):
        for i in range(cols+1):
            p,h,c=pts[j][i]; a=Vector(pts[j][min(i+1,cols)][0])-Vector(pts[j][max(i-1,0)][0]); d=Vector(pts[max(j-1,0)][i][0])-Vector(pts[min(j+1,rows)][i][0]); n=a.cross(d); n=n.normalized() if n.length>1e-9 else Vector((0,0,1))
            m['p'].append(tuple(p)); m['n'].append(tuple(n)); m['uv'].append((i/cols,h)); m['c'].append(tuple(v/255 for v in hexrgb(c or tint)))
    for j in range(rows):
        for i in range(cols): q=b+j*(cols+1)+i; m['f'].append((q,q+cols+1,q+cols+2,q+1))
def hang(P,o,yaw,kind,tint,tint2=None,w=None,h=None,surf='sheet',solid=True):
    """one thing on a line. o: the middle of its top edge"""
    cy,sy=math.cos(yaw),math.sin(yaw); k0=R.uniform(0,6); W=lambda u,v,d:(o[0]+u*cy+d*sy,o[1]-v,o[2]-u*sy+d*cy); t2=tint2 or tint
    wave=lambda u,v:.016*math.sin(u*13+k0)*(.35+v*1.3)+.022*math.sin(u*5+v*3+k0)*v
    if kind in('sheet','towel'):
        w=w or (.95 if kind=='sheet' else .46); h=h or (1.0 if kind=='sheet' else .72); n=max(6,int(w/.09))
        _cloth(P,lambda a,b:(W((a-.5)*w,b*h+.012*math.sin(a*math.pi*3+k0)*(1-b),wave((a-.5)*w,b*h)),b*h,(t2 if int(a*n*.5)%2 else tint) if kind=='sheet' else (t2 if b>.72 and b<.88 else tint)),n,6,tint)
    elif kind=='shirt':
        w=w or .50; h=h or .66; e=lambda b:(1.0 if b>.3 else .94+.2*b)
        _cloth(P,lambda a,b:(W((a-.5)*w*e(b),b*h+(.05*(1-abs(a-.5)*2)**2 if b==0 else 0),wave(a*w,b*h)+.03*math.sin(a*math.pi)*(.4+b)),b*h,None),7,6,tint)
        for s in (-1,1): _cloth(P,lambda a,b,s=s:(W(s*(w*.45+b*.20*.62),.02+a*.17+b*.27,wave(a,b*.4)*.6+.012),.02+b*.3,t2 if b>.85 else None),3,4,tint)
    elif kind=='trousers':
        w=w or .40; h=h or .92; _cloth(P,lambda a,b:(W((a-.5)*w,b*.24,wave(a*w,b*.2)+.02),b*.24,None),6,2,tint)
        for s in (-1,1): _cloth(P,lambda a,b,s=s:(W(s*w*(.255+.03*b)+(a-.5)*w*.47,.24+b*(h-.24),wave(a*.3+s,b*h)+.02*math.cos((a-.5)*3)),.24+b*(h-.24),None),4,5,tint)
    elif kind=='socks':
        w=w or .34; h=h or .3
        for s in (-1,1): _cloth(P,lambda a,b,s=s:(W(s*.085+(a-.5)*.085+(.05*max(0,b-.6)*2.5),b*h,wave(a*.1+s,b*h)),b*h,t2 if b<.2 or b>.8 else None),2,4,tint)
    if solid: P.solid(surf,W(0,h/2,0),(w/2,h/2,.012),yaw)
    P.mute+=1
    for u in (-w*.42,w*.42): P.box('paint',R.choice(['#e4b13c','#c5473c','#3f7f83']),W(u,-.01,0),(.018,.07,.024),yaw)
    P.mute-=1; return w
def linen(P,a,b,items,surf='sheet',sag=.08,line=True):
    """washing on a line from a to b, evenly spread. items: (kind, colour[, second colour])"""
    A,B=Vector(a),Vector(b); D=B-A; yaw=math.atan2(-D.z,D.x); L=math.hypot(D.x,D.z)
    if line: P.cable(tuple(a),tuple(b),sag,.006,8)
    for i,q in enumerate(items): t=(i+.5)/len(items); p=A+D*t; hang(P,(p.x,p.y-sag*4*t*(1-t)-.005,p.z),yaw,q[0],q[1],q[2] if len(q)>2 else None,surf=surf)
def sheets(P,a,b,h=2.0,cols=(('#f4e9d0','#e4572e'),('#f4e9d0','#2a9d8f')),surf='sheet',drop=1.2,low=.0):
    """the same as toys.sheets, with cloth instead of boards: posts, a line and sheets. Its solid shapes are the same too"""
    A,B=Vector(a),Vector(b); D=B-A; l=D.length; Q=D/l; yaw=math.atan2(-Q.z,Q.x); n=len(cols); g=.12; w=(l-.3-g*(n-1))/n
    for p in (A,B): P.cyl('wood','#8f8578',(p.x,p.y+(h+.12)/2,p.z),.04,h+.12,surf='pole' if 'pole' in P.surf else None,seg=8)
    P.cable(tuple(A+Vector((0,h,0))),tuple(B+Vector((0,h,0))),.0,.008,2)
    for i,(c0,c1) in enumerate(cols): M=A+Q*(.15+i*(w+g)+w/2); hang(P,(M.x,A.y+h-.01,M.z),yaw,'sheet',c1,c0,w,drop,surf=surf)
# ---------- ships ----------
def _side(P,tex,c,q,out):
    f=(Vector(q[1])-Vector(q[0])).cross(Vector(q[2])-Vector(q[0])); P.poly(tex,c,q if f.dot(Vector(out))>0 else q[::-1],n=tuple(Vector(out).normalized()))
def ship(P,x,z,l,c,dr=1,sea=-12.0,load=.8,line='#f1ede2'):
    """a cargo ship: a hull with sheer and flare, a stripe, a deckhouse with rows of windows and a bridge, a funnel, cranes, and an uneven load"""
    w=l*.072; H=l*.085; T=lambda a,y,b:(x+dr*a*l,sea+y,z+b*w)
    st=[(-.5,.55,.70,1.25),(-.47,.80,.90,1.18),(-.40,.96,1.0,1.06),(-.2,1,1,1),(.15,1,1,1),(.30,.90,1.0,1.06),(.40,.62,.90,1.22),(.46,.32,.66,1.42),(.505,.02,.10,1.62)] # along, half beam at the water, at the deck, height of the deck
    for (a0,b0,d0,h0),(a1,b1,d1,h1) in zip(st,st[1:]):
        for s in (1,-1):
            o=(dr*(-(d1-d0)*w)/max(.01,(a1-a0)*l)*0+dr*(b0-b1)*w/((a1-a0)*l),.12,s); lv=lambda a,b,d,h,t:T(a+(.02*t if a>.45 else 0),H*h*t,s*(b+(d-b)*t))
            for t0,t1,cc in ((-.12,.10,'#8c2f28'),(.10,.80,c),(.80,.88,line),(.88,1.0,c)): _side(P,'paint',cc,[lv(a0,b0,d0,h0,t0),lv(a1,b1,d1,h1,t0),lv(a1,b1,d1,h1,t1),lv(a0,b0,d0,h0,t1)],o)
        P.poly('paint','#7c6a5c',[T(a0,H*h0*.97,-d0),T(a1,H*h1*.97,-d1),T(a1,H*h1*.97,d1),T(a0,H*h0*.97,d0)],n=(0,1,0))
    q=st[0]; P.poly('paint',c,[T(-.5,-.12*H,-q[1]),T(-.5,-.12*H,q[1]),T(-.5,H*q[3],q[2]),T(-.5,H*q[3],-q[2])],n=(-dr,0,0))
    Y=sea+H*1.05; B=lambda t,cc,a,y,b,s:P.box(t,cc,(x+dr*a*l,Y+y,z+b*w),s,faces='+x-x+y+z-z'); d=l*.026
    for i in range(5): # the deckhouse
        k=1-.05*i; B('paint','#f1ede2' if i%2==0 else '#e6e0d2',-.385-.004*i,d*(i+.5),0,(l*.085*k,d*.97,w*1.75*k)); 
        for s in (1,-1): B('glass','#26323c',-.385-.004*i,d*(i+.55),s*.885*k,(l*.075*k,d*.32,.12))
        B('glass','#26323c',-.385-.004*i+.0428*k,d*(i+.55),0,(.12,d*.34,w*1.6*k)); B('paint','#d8d2c4',-.385-.004*i,d*(i+.99),0,(l*.093*k,d*.07,w*1.85*k))
    B('paint','#f1ede2',-.372,d*5.45,0,(l*.05,d*.9,w*2.15)); B('glass','#1f2a33',-.3465,d*5.55,0,(.14,d*.42,w*2.05)); B('paint','#f1ede2',-.375,d*6.0,0,(l*.055,d*.14,w*2.2)); P.rod('paint','#f1ede2',(x-dr*l*.38,Y+d*6,z),(x-dr*l*.38,Y+d*8.6,z),l*.0022,5); B('paint','#f1ede2',-.38,d*7.6,0,(.3,.3,w*.8))
    for y,h,cc in ((3.4,4.2,c),(5.0,1.1,line),(5.9,.8,'#26222f')): B('paint',cc,-.452,d*y,0,(l*.030,d*h,w*.55))
    n=int(l*.60/6.6); full=lambda i:.45+.55*math.sin(i*1.7+x)**2
    for i in range(n):
        if i%5==4: # a crane between the stacks
            a=-.31+(i+.5)*6.6/l; P.box('paint','#e4b13c',(x+dr*a*l,Y+l*.05,z),(1.5,l*.10,1.6),faces='+x-x+y+z-z'); P.rod('paint','#e4b13c',(x+dr*a*l,Y+l*.095,z),(x+dr*(a+.09)*l,Y+l*.125,z+w*.4),.45,5); continue
        for j in range(-3,4):
            if abs(j)*2.6>w*.86: continue
            for t in range(int(round(load*5*full(i)-abs(j)*.3+R.uniform(-.8,.6)))): P.box('corr',R.choice(['#b6463a','#3f7fb0','#d98032','#e8e4da','#5fa392','#7c8790','#8c2f28','#27425f']),(x+dr*(-.31+(i+.5)*6.6/l)*l,Y+1.3+t*2.6,z+j*2.6),(6.1,2.5,2.4),faces='+x-x+y+z-z')
    for s in (1,-1): P.rod('paint','#2b2e33',T(.44,H*1.1,s*.35),T(.47,-.5,s*.5),.25,5)
    P.rod('paint','#f1ede2',T(.43,H*1.3,0),T(.43,H*1.3+l*.07,0),l*.0025,5)
def cutter(P,x,z,yaw,l=7,c='#e4572e',c2='#f4e9d0',sea=-11.95,net=True):
    """a small fishing boat at anchor: pointed, painted, with a wheelhouse, a mast and lines"""
    cy,sy=math.cos(yaw),math.sin(yaw); W=lambda a,y,b:(x+a*cy+b*sy,sea+y,z-a*sy+b*cy); w=l*.17
    st=[(-.5,.72,.86,1.0),(-.3,.92,1.0,.94),(0,1,1,.95),(.25,.80,.92,1.08),(.42,.34,.52,1.28),(.52,.02,.05,1.5)]; H=l*.15
    for (a0,b0,d0,h0),(a1,b1,d1,h1) in zip(st,st[1:]):
        for s in (1,-1):
            o=Vector(W(0,.15,s))-Vector(W(0,0,0)); f=lambda a,b,d,h,t:W(a*l,H*h*t,s*w*(b+(d-b)*t))
            for t0,t1,cc in ((-.2,.18,'#2a6f97'),(.18,.78,c),(.78,1.0,c2)): _side(P,'paint',cc,[f(a0,b0,d0,h0,t0),f(a1,b1,d1,h1,t0),f(a1,b1,d1,h1,t1),f(a0,b0,d0,h0,t1)],o)
        P.poly('wood','#b98a5c',[W(a0*l,H*h0*.8,-d0*w),W(a1*l,H*h1*.8,-d1*w),W(a1*l,H*h1*.8,d1*w),W(a0*l,H*h0*.8,d0*w)],n=(0,1,0))
    P.poly('paint',c,[W(-.5*l,-.2*H,-.72*w),W(-.5*l,-.2*H,.72*w),W(-.5*l,H,.86*w),W(-.5*l,H,-.86*w)],n=tuple(Vector(W(-1,0,0))-Vector(W(0,0,0))))
    B=lambda t,cc,a,y,b,s:P.box(t,cc,W(a*l,y,b),s,yaw); k=l/7
    B('paint','#f4e9d0',-.2,H*.8+.75*k,0,(1.5*k,1.5*k,1.35*k)); B('glass','#26323c',-.2,H*.8+1.08*k,0,(1.54*k,.42*k,1.1*k)); B('glass','#26323c',-.2,H*.8+1.08*k,0,(1.2*k,.42*k,1.39*k)); B('paint',c,-.2,H*.8+1.56*k,0,(1.8*k,.12*k,1.6*k))
    P.rod('wood','#8a7a68',W(.12*l,H*.8,0),W(.12*l,H*.8+3.2*k,0),.05*k,6); P.rod('wood','#8a7a68',W(.12*l,H*.8+1.3*k,0),W(-.42*l,H*.8+2.6*k,0),.035*k,5); P.rod('matte','#2b2e33',W(.12*l,H*.8+3.2*k,0),W(.5*l,H*1.45,0),.012,4); P.rod('matte','#2b2e33',W(.12*l,H*.8+3.2*k,0),W(-.42*l,H*.8+2.6*k,0),.012,4)
    if net: P.box('matte','#3f7f83',W(-.42*l,H*.8+.14*k,0),(.7*k,.28*k,1.1*k),yaw)
