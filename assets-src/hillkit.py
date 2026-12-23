# A hill town that stays whole from behind. Every maker here draws a CLOSED thing: a house has four sides, a roof with an underside and a stone foot in the
# ground, a terrace is a full block. That is the rule that keeps holes away now that players climb: place.facade() alone is only a front.
#   whole(P,x0,x1,z0,z1,y0,h,'corr','#8a5a83',surf='hill',sides=dict(w='door',e='auto',s=None))      x east, y up, z south; sides are n, e, s, w
# A side is: 'auto' windows by rule | 'door' the same with a door | 'shop' a shutter and a door | 'plain' wall only | [openings] as for facade()
#   | (v, any of those): only the wall from v metres up, where a lower neighbour covers the rest | None: never seen, not drawn (check with holes.mjs)
import math, random
from place import *
from streetkit import grid, tube, egg, turn, disc as face
R=random.Random(23)
CURT=['#d9d2bf','#e2c9a6','#b9c7c9',None,None]; DOORS=['#355c7d','#8c2f28','#2f5f52','#e4b13c','#c5473c','#5d4a7a']
def tone(c,k):
    a=[int(c[i:i+2],16) for i in (1,3,5)]; return '#%02x%02x%02x'%tuple(max(0,min(255,round(v+(255-v)*k if k>0 else v*(1+k)))) for v in a)
def windows(w,h,kind='auto',low=.95,col=None):
    """openings by rule: a window about every 1.9 m, a floor every 2.75 m"""
    out=[]; n=max(1,int((w-.5)/1.95)); door=kind in('door','shop') and R.randrange(n)
    for f in range(max(0,int((h-low-1.55-.35)/2.75)+1)):
        for i in range(n):
            u=(i+.5)*w/n; v=low+2.75*f
            if f==0 and door is not False:
                if i==door: out.append((u-.5,.1,1.0,2.15,'door',dict(col=col or R.choice(DOORS)))); continue
                if kind=='shop' and n>1 and i==(door+1)%n: a=min(1.7,w/n-.3); out.append((u-a/2,0,a,2.3,'shutter',dict(col=R.choice(['#5d7d63','#8d979b','#b6463a','#3f7f83'])))); continue
            c=R.choice(CURT); out.append((u-.5,v,1.0,1.45,'win',dict(curtain=c) if c else {}))
    return out
def slab(P,tex,tint,q,th=.07,edge='#d8d2c6',surf=None):
    """a sheet with a thickness: roof planes, seen from above, below and the side. q: four corners, its top looks up"""
    a=[Vector(p) for p in q]; n=(a[1]-a[0]).cross(a[2]-a[0]).normalized()
    if n.y<0: a=a[::-1]; n=-n
    b=[p-n*th for p in a]; keep=P.of; P.of=surf or keep; P.poly(tex,tint,a); P.mute+=1; P.poly('wood','#a08c74',b[::-1]); c=sum(a,Vector((0,0,0)))/4
    for i in range(4):
        j=(i+1)%4; e=[b[i],b[j],a[j],a[i]]; m=(e[1]-e[0]).cross(e[2]-e[0]); P.poly('paint',edge,e if m.dot((a[i]+a[j])/2-c)>0 else e[::-1])
    P.mute-=1; P.part(None,[[b[0],b[1],b[2]],[b[0],b[2],b[3]]]); P.of=keep
SIDE=dict(s=(0,lambda x0,x1,z0,z1:(x0,z1,x1-x0)),n=(math.pi,lambda x0,x1,z0,z1:(x1,z0,x1-x0)),e=(math.pi/2,lambda x0,x1,z0,z1:(x1,z1,z1-z0)),w=(-math.pi/2,lambda x0,x1,z0,z1:(x0,z0,z1-z0)))
def whole(P,x0,x1,z0,z1,y0,h,tex,tint,surf='misc',sides={},trim='#efe7d6',roof='z',rise=1.2,rc='#a8553f',foot=0,foottex='rubble',core=True,lite=True,out=.3,band=None,low=.95):
    """a house with all its sides. roof: 'x' or 'z' the ridge runs that way, 'flat' has a parapet you can stand behind. Gives back {side: W}, the wall's own coordinates, for signs"""
    S={**dict(n='auto',e='auto',s='auto',w='auto'),**sides}; back={}; keep=P.lite; P.lite=lite; Y=y0+h
    for k,(yaw,f) in SIDE.items():
        q=S[k]
        if q is None: continue
        v0,q=q if isinstance(q,tuple) else (0,q); a,b,w=f(x0,x1,z0,z1); hh=h-v0; op=[] if q=='plain' else q if isinstance(q,list) else windows(w,hh,q,low if v0==0 else .7)
        W=back[k]=P.facade(tex,tint,(a,y0+v0,b),w,hh,yaw,op,.34,surf,trim=trim,side=False,top=False); B=lambda t,c,u,v,d,s,fs='+x-x+y-y+z':P.box(t,c,tuple(W(u,v,d)),s,yaw,surf=surf,faces=fs)
        if roof!='flat': B('plaster',trim,w/2,hh-.10,.06,(w+.12,.20,.13))
        for u in (.09,w-.09): B('plaster',trim,u,hh/2,.02,(.20,hh,.05),'+x-x+z')
        if v0==0 and hh>4.6: B('plaster',trim,w/2,low+2.05 if op else hh/2,.02,(w,.13,.06),'+y-y+z')
        if v0==0 and band: B('plaster',band,w/2,.31,.02,(w,.62,.05),'+y+z')
    P.lite=keep; X,Z=(x0+x1)/2,(z0+z1)/2
    if core: a,b,c,d=(0 if S[k] is None else .165 if isinstance(S[k],tuple) else .3 for k in 'wens'); P.solid(surf,(X+(a-b)/2,y0+h/2,Z+(c-d)/2),((x1-x0-a-b)/2,h/2,(z1-z0-c-d)/2)) # filled right up to a neighbour, so nobody ends up between two houses
    if foot: P.box(foottex,'#d8cfc0',(X,y0-foot/2,Z),(x1-x0+.08,foot,z1-z0+.08),surf=surf,faces='+x-x+z-z+y')
    if roof=='flat':
        P.box('conc','#bdb6a8',(X,Y-.05,Z),(x1-x0,.10,z1-z0),surf=surf,faces='+y')
        for (c,s) in (((X,Y+.2,z0+.08),(x1-x0,.40,.16)),((X,Y+.2,z1-.08),(x1-x0,.40,.16)),((x0+.08,Y+.2,Z),(.16,.40,z1-z0-.32)),((x1-.08,Y+.2,Z),(.16,.40,z1-z0-.32))): P.box('plaster',tint if tex=='plaster' else trim,c,s,surf=surf,faces='+x-x+z-z'); P.box('conc',trim,(c[0],Y+.43,c[2]),(s[0]+.10,.07,s[2]+.10),surf=surf)
    elif roof in('x','z'):
        for i in range(4): k=1-(i+1)/4; P.solid(surf,(X,Y+rise*(i+.5)/4-.04,Z),((x1-x0)/2*(k if roof=='z' else 1)-.02 if k or roof=='x' else .05,rise/8,(z1-z0)/2*(k if roof=='x' else 1)-.02 if k or roof=='z' else .05)) # the attic is filled too
        T=(lambda a,y,b:(a,y,b)) if roof=='z' else (lambda a,y,b:(b,y,a)); a0,a1,b0,b1=(x0,x1,z0,z1) if roof=='z' else (z0,z1,x0,x1); m=(a0+a1)/2; d=rise*out/((a1-a0)/2)
        for e in (a0-out,a1+out): slab(P,'wcorr' if rc not in('tile',) else 'roof',rc if rc!='tile' else '#ffffff',[T(e,Y-d+.05,b0-.12),T(e,Y-d+.05,b1+.12),T(m,Y+rise+.05,b1+.12),T(m,Y+rise+.05,b0-.12)],edge=trim,surf=surf)
        for b,g in ((b0,-1),(b1,1)):
            q=[T(a0,Y,b),T(a1,Y,b),T(m,Y+rise,b)]; n=(0,0,g) if roof=='z' else (g,0,0); u,v=Vector(q[1])-Vector(q[0]),Vector(q[2])-Vector(q[0]); P.poly(tex,tint,q if u.cross(v).dot(Vector(n))>0 else q[::-1],n=n)
    return back
def terrace(P,x0,x1,z0,z1,y0,y1,surf='misc',soil='scrub',tint='#d8cfc0',cap=True,faces='+x-x+z-z'):
    """a stone retaining wall full of earth: a closed block"""
    X,Z=(x0+x1)/2,(z0+z1)/2; P.box('rubble',tint,(X,(y0+y1)/2,Z),(x1-x0,y1-y0,z1-z0),surf=surf,faces=faces); c=.16
    if cap: P.box('scrub','#c9c4ae',(X,y1+.005,Z),(x1-x0,.03,z1-z0),faces='+y')
    if cap:
        for (a,b),(u,v),k in (((X,z0+c/2),(x1-x0,c),'-z'),((X,z1-c/2),(x1-x0,c),'+z'),((x0+c/2,Z),(c,z1-z0),'-x'),((x1-c/2,Z),(c,z1-z0),'+x')):
            if k in faces: P.box('conc','#d2ccc0',(a,y1+.03,b),(u+.04,.10,v+.04),surf=surf,faces='+x-x+y+z-z')
def bush(P,x,y,z,r=.5,surf='plant',tint=None,flowers=None,far=False,n=None):
    """a leafy bush: a dark heart in one piece, and a thick coat of loose leaves over it. Soft"""
    tint=tint or R.choice(['#5a7338','#64803e','#4c6634','#6f7a48']); seg,rows=(8,4) if not far else (7,3); k0=R.uniform(0,6); P.mute+=1
    f=lambda i,j:r*(.76+.12*math.sin(i*2.1+j*1.7+k0)+.08*math.sin(i*3.7-j*2.3+k0)); A=[]; N=[]
    for j in range(rows+1):
        e=(j/rows)*math.pi*.56; A.append([(x+f(i%seg,j)*math.sin(e)*math.cos(2*math.pi*i/seg),y+f(i%seg,j if j else 9)*math.cos(e)*1.05+.02,z+f(i%seg,j)*math.sin(e)*math.sin(2*math.pi*i/seg)) for i in range(seg)]); N.append([(math.sin(e)*math.cos(2*math.pi*i/seg)*.8,math.cos(e)+.2,math.sin(e)*math.sin(2*math.pi*i/seg)*.8) for i in range(seg)])
    A[0]=[(x,y+r*.86,z)]*seg; keep=P.far; P.far=True; grid(P,'leaf',tone(tint,-.52 if not far else -.3),A[::-1],N[::-1])
    P.mute-=1; P.part(surf,[t for j in range(rows) for i in range(seg) for t in ([A[j][i],A[j][(i+1)%seg],A[j+1][i]],[A[j][(i+1)%seg],A[j+1][(i+1)%seg],A[j+1][i]])]); keepof=P.of; P.of=surf; m=n if n is not None else int(48+54*(r-.3)/.3) if not far else 8
    for i in range(m): # leaves lie on the bush like shingles, brighter towards the top
        h=1-1.12*(i+R.random())/m; a=i*2.39996+R.uniform(-.3,.3); g=math.sqrt(max(0,1-h*h)); d=Vector((g*math.cos(a),h,g*math.sin(a))); q=r*R.uniform(.84,1.02); c=Vector((x+d.x*q,y+max(.03,d.y*q*1.05),z+d.z*q)); l=(r*.11+.06)*R.uniform(.9,1.5) if not far else r*.5
        u=d.cross(Vector((R.uniform(-1,1),R.uniform(-.4,.4),R.uniform(-1,1)))); u=(u if u.length>1e-3 else d.orthogonal()).normalized(); v=(u.cross(d)+d*R.uniform(.15,.7)).normalized(); fl=flowers and i%4==0; col=R.choice(flowers) if fl else tone(tint,-.26+.34*max(0,h)+R.uniform(-.08,.10)); l*=.62 if fl else 1
        P.poly('leaf',col,[tuple(c-v*l),tuple(c+u*l*.52),tuple(c+v*l),tuple(c-u*l*.52)],n=tuple(d*.8+Vector((0,.45,0))))
    P.of=keepof; P.far=keep
def ivy(P,w,u0,u1,top,drop,surf='garden',flowers=None,n=None,k=1):
    """a curtain of leaves hanging down a wall. w(u,v,d) gives a point: along, up, out of the wall"""
    keep=P.far,P.of; P.far,P.of=True,surf; o=Vector(w(0,0,0)); N=(Vector(w(0,0,1))-o); U=(Vector(w(1,0,0))-o); k0=R.uniform(0,6); L=lambda u:drop*(.55+.28*math.sin(u*2.3+k0)+.17*math.sin(u*5.1+k0*2)); n=n or int((u1-u0)*drop*34/k/k)
    for i in range(n):
        u=R.uniform(u0,u1); t=R.random()**1.9; c=Vector(w(u+R.uniform(-.05,.05),top-L(u)*t,R.uniform(.02,.09)*k)); l=R.uniform(.08,.14)*k; a=R.uniform(-.7,.7); v=(Vector((0,-1,0))*math.cos(a)+U*math.sin(a)+N*.35).normalized(); s_=v.cross(N).normalized(); fl=flowers and i%5==0; t_=R.choice(flowers) if fl else tone(R.choice(['#5a7338','#64803e','#4c6634']),R.uniform(-.28,.12)); l*=.7 if fl else 1
        P.poly('leaf',t_,[tuple(c-v*l),tuple(c+s_*l*.6),tuple(c+v*l),tuple(c-s_*l*.6)],n=tuple(N+Vector((0,.5,0))))
    P.far,P.of=keep
def agave(P,x,y,z,r=.5,surf='plant',tint='#7f9a86'):
    """a spiky plant of folded blades"""
    keep=P.far,P.of; P.far,P.of=True,surf
    for i in range(15):
        a=i*2.4; e=.35+.9*(i/15); l=r*(1.1-.3*i/15); u=(math.cos(a)*math.cos(e),math.sin(e),math.sin(a)*math.cos(e)); w=(-math.sin(a)*.09*r*2,0,math.cos(a)*.09*r*2); g=lambda t,k,dy=0:(x+u[0]*l*t+w[0]*k,y+.03+u[1]*l*t+dy,z+u[2]*l*t+w[2]*k)
        for s in (1,-1): P.poly('leaf',tone(tint,.06*(i%3)),[g(0,0),g(.35,s*.9,.03),g(1,0),g(.4,0,-.03)],n=(-u[0]*.4,1,-u[2]*.4))
    P.far,P.of=keep
def dish(P,x,y,z,yaw,r=.42,surf='misc'):
    """a satellite dish with a real bowl, on a pole: smooth, and with a back"""
    T=turn((x+math.sin(yaw)*.12,y+.9,z+math.cos(yaw)*.12),yaw); e=.45; ce,se=math.cos(e),math.sin(e); f=lambda q,a,d:T(q*math.cos(a),q*math.sin(a)*ce+d*se,-q*math.sin(a)*se+d*ce); seg=18; rr=[.001,.35,.7,1]
    A=[[f(r*q,2*math.pi*i/seg,r*.30*q*q) for i in range(seg)] for q in rr]; o=T(0,0,0); ax=[f(0,0,1)[k]-o[k] for k in range(3)]; N=[[tuple(ax[k]-(p[k]-o[k])*1.1/r*.6 for k in range(3)) for p in row] for row in A]; keep=P.far; P.far=True; grid(P,'plaster','#e9e5da',A,N); B=[[tuple(p[k]-ax[k]*.02 for k in range(3)) for p in row] for row in A]; grid(P,'plaster','#cfcabd',B[::-1],[[tuple(-v for v in n) for n in row] for row in N][::-1]); P.far=keep
    P.part(surf,[t for j in range(3) for i in range(seg) for t in ([A[j][i],A[j+1][i],A[j+1][(i+1)%seg]],[A[j][i],A[j+1][(i+1)%seg],A[j][(i+1)%seg]])]); sk_ring(P,'paint','#d8d2c6',[f(r,2*math.pi*i/seg,r*.30) for i in range(seg)],.016)
    P.rod('metal','#6a6e74',f(r*.9,-1.57,r*.26),f(0,0,r*.95),.012,6); P.rod('metal','#4a4e54',f(0,0,r*.95),f(0,0,r*.80),.045,9); P.rod('metal','#777c80',(x,y,z),T(0,0,-.03),.03,8)
def sk_ring(P,tex,tint,pts,r):
    for a,b in zip(pts,pts[1:]+pts[:1]): P.rod(tex,tint,a,b,r,5)
def fish(P,x,y,z,l=.42,tint='#9fb4bd',surf='dryfish'):
    """a fish hung up by its tail, y is the hook. Round enough to look like one"""
    pr=[(0,.02),(.10,.05),(.30,.105),(.55,.12),(.78,.09),(.93,.05),(1,.01)]; seg=8; A=[];N=[]
    for t,r in pr:
        A.append([(x+r*l*1.05*math.cos(2*math.pi*i/seg),y-.12*l-t*l,z+r*l*.5*math.sin(2*math.pi*i/seg)) for i in range(seg)]); N.append([(math.cos(2*math.pi*i/seg),0,1.6*math.sin(2*math.pi*i/seg)) for i in range(seg)])
    keep=P.far; P.far=True; grid(P,'metal',tint,A[::-1],N[::-1]); P.solidcyl(surf,(x,y-.62*l,z),.085*l/.42*1.0,.46*l); P.mute+=1
    for q in ([(x,y-.14*l,z),(x-.13*l,y+.03*l,z),(x+.13*l,y+.03*l,z)],[(x+.10*l,y-.5*l,z),(x+.10*l,y-.72*l,z),(x+.20*l,y-.55*l,z)]): P.poly('leaf',tone(tint,-.2),q)
    for s in (-1,1): P.rod('matte','#1c1b1e',(x+.03*l,y-1.0*l,z+s*.028*l),(x+.03*l,y-1.0*l,z+s*.040*l),.018*l,6)
    P.mute-=1; P.far=keep; P.rod('matte','#c9b48c',(x,y,z),(x,y-.1*l,z),.006,4)
def arcade(P,at,y0,y1,arches,depth,wall,tint,ring='#d8cdb8',backs=('#5a9a9b',),floor=None,n=10):
    """a wall with real arched niches in it. at(u,v,d) turns wall coordinates into the town's: u along, v up, d out of the wall. arches: (centre, half width, height where the curve begins, bottom)"""
    u0,u1=at.u; V=lambda u,v,d=0:Vector(at(u,v,d)); N=(V(0,0,1)-V(0,0,0)).normalized()
    def q(tex,c,pts,look=None,sh=None):
        a=[Vector(p) for p in pts]; m=(a[1]-a[0]).cross(a[2]-a[0]); m=m if m.length>1e-9 else (a[2]-a[0]).cross(a[3]-a[0]); P.poly(tex,c,a if m.dot(look or N)>0 else a[::-1],shade=sh)
    def fill(a,b,lo,hi): # the stone between the niches is stone, not air
        if b-a>.05 and hi-lo>.05: c=V((a+b)/2,(lo+hi)/2,-depth/2-.01); z=at.size((b-a)/2,(hi-lo)/2,depth/2-.012)[0]; P.solid('misc',tuple(c),z)
    cur=u0
    for i,(c,r,s,b) in enumerate(sorted(arches)):
        q(wall,tint,[V(cur,y0),V(c-r,y0),V(c-r,y1),V(cur,y1)]); fill(cur,c-r,y0,y1); fill(c-r,c+r,y0,b); cur=c+r
        if b>y0+.01: q(wall,tint,[V(c-r,y0),V(c+r,y0),V(c+r,b),V(c-r,b)])
        A=[(c-r*math.cos(math.pi*k/n),s+r*math.sin(math.pi*k/n)) for k in range(n+1)]
        for (a0,h0),(a1,h1) in zip(A,A[1:]):
            q(wall,tint,[V(a0,h0),V(a1,h1),V(a1,y1),V(a0,y1)]); mid=V((a0+a1)/2,(h0+h1)/2,-depth/2); q('conc',tone(ring,-.12),[V(a0,h0),V(a1,h1),V(a1,h1,-depth),V(a0,h0,-depth)],V(c,s,-depth/2)-mid)
            o=lambda a,h,k:(c+(a-c)*k,s+(h-s)*k); e=[o(a0,h0,1),o(a1,h1,1),o(a1,h1,1.2),o(a0,h0,1.2)]; P.mute+=1; q('conc',ring if (A.index((a0,h0)))%2 else tone(ring,-.08),[V(*p,.035) for p in e]); q('conc',ring,[V(*e[2],0),V(*e[3],0),V(*e[3],.035),V(*e[2],.035)],V(*e[2])-V(c,s)); P.mute-=1; P.part(None,[[V(*e[0],.035),V(*e[1],.035),V(*e[2],.035)],[V(*e[0],.035),V(*e[2],.035),V(*e[3],.035)]])
        for g in (-1,1): q('conc',tone(ring,-.12),[V(c+g*r,b),V(c+g*r,s),V(c+g*r,s,-depth),V(c+g*r,b,-depth)],V(-g,0)-V(0,0)); P.box('conc',ring,tuple(V(c+g*(r+.09),(b+s)/2,.01)),*at.size(.18,s-b,.06),faces='+x-x+z-z')
        q('conc','#bdb6a8',[V(c-r,b),V(c+r,b),V(c+r,b,-depth),V(c-r,b,-depth)],Vector((0,1,0))); col=backs[i%len(backs)]; q('plaster',col,[V(c-r,b,-depth),V(c+r,b,-depth),V(c+r,s,-depth),V(c-r,s,-depth)])
        q('plaster',col,[V(a,h,-depth) for a,h in A]); w=r*.92 # a wooden half-round door in the back of it
        if s-b>.5: P.box('wood',R.choice(['#c98f52','#8fb0a0','#d58a6a']),tuple(V(c,(b+s)/2+.05,-depth+.04)),*at.size(w*1.3,s-b-.1,.06),faces='+x-x+y+z-z')
    q(wall,tint,[V(cur,y0),V(u1,y0),V(u1,y1),V(cur,y1)]); fill(cur,u1,y0,y1)
class along:
    """wall coordinates for arcade(): along('z',7.0,-9.3,6.2) is the wall at z = 7 that looks south; along('x',-9.3,28,36) at x = -9.3 looks east"""
    def __init__(s,ax,at,u0,u1): s.ax,s.at,s.u=ax,at,(u0,u1)
    def __call__(s,u,v,d): return (u,v,s.at+d) if s.ax=='z' else (s.at+d,v,u)
    def size(s,a,b,c): return ((a,b,c),0) if s.ax=='z' else ((c,b,a),0)
