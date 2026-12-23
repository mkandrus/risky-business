# Small things a street needs, made from place.py calls, so all of them are solid. Every maker takes the Place first, then where it stands.
# `s` is the surface name (declare it with P.surface first). x east, y up, z south; yaw 0 faces south (+z), pi/2 east, -pi/2 west.
import math, solids
V=lambda a,b,t:tuple(a[i]+(b[i]-a[i])*t for i in range(3))
def turn(p,yaw):
    """local (x, y, z) -> town, for something standing at p"""
    c,n=math.cos(yaw),math.sin(yaw); return lambda x,y,z:(p[0]+x*c+z*n,p[1]+y,p[2]-x*n+z*c)
def grid(P,tex,tint,rows,normals,loop=True,tile=1):
    """rows of points joined into one smooth sheet with shared corners: one piece in the light map instead of hundreds. Draws only: make it solid yourself"""
    m=P.mesh(tex); b=len(m['p']); n=len(rows[0]); c=tuple(int(tint.lstrip('#')[i:i+2],16)/255 for i in (0,2,4)); w=n if not loop else n
    for j,(r,q) in enumerate(zip(rows,normals)):
        for i,(p,k) in enumerate(zip(r,q)): L=math.sqrt(sum(v*v for v in k)) or 1; m['p'].append(tuple(p)); m['n'].append(tuple(v/L for v in k)); m['uv'].append((i/n*tile,p[1]/tile)); m['c'].append(c)
    for j in range(len(rows)-1):
        for i in range(n if loop else n-1): k=(i+1)%n; m['f'].append((b+j*n+i,b+(j+1)*n+i,b+(j+1)*n+k,b+j*n+k))
def cyl(P,tex,tint,c,r,h,surf=None,seg=14,r2=None):
    """the same as Place.cyl, but smooth and in one piece. Use it for a whole town with: Place.cyl=streetkit.cyl"""
    r2=r if r2 is None else r2; e=[(math.cos(2*math.pi*i/seg),math.sin(2*math.pi*i/seg)) for i in range(seg)]; k=(r-r2)/h
    grid(P,tex,tint,[[(c[0]+q*x,c[1]+y,c[2]+q*z) for x,z in e] for q,y in ((r,-h/2),(r2,h/2))],[[(x,k,z) for x,z in e]]*2); P.mute+=1; P.poly(tex,tint,[(c[0]+r2*x,c[1]+h/2,c[2]+r2*z) for x,z in e[::-1]],n=(0,1,0)); P.mute-=1
    if surf: P.solidcyl(surf,c,max(r,r2),h/2); return
    n=max(1,min(8,round(abs(r-r2)/.04)))
    for i in range(n): P.part(None,dict(t='cyl',c=[c[0],c[1]-h/2+h*(i+.5)/n,c[2]],r=r+(r2-r)*(i+.5)/n,h=h/2/n))
def lathe(P,tex,tint,c,prof,s=None,seg=16,solid=True):
    """a turned shape. prof: [(radius, height), ...] from the bottom up; every step becomes a solid slice"""
    e=[(math.cos(2*math.pi*i/seg),math.sin(2*math.pi*i/seg)) for i in range(seg)]; K=[((a[1]-b[1]),(a[0]-b[0])) for a,b in zip(prof,prof[1:])]; K=[(-dy,dr) for dy,dr in K] # outward slope of every slice
    N=[(K[max(0,j-1)][0]+K[min(j,len(K)-1)][0],K[max(0,j-1)][1]+K[min(j,len(K)-1)][1]) for j in range(len(prof))]
    grid(P,tex,tint,[[(c[0]+r*x,c[1]+y,c[2]+r*z) for x,z in e] for r,y in prof],[[(x*a,b,z*a) for x,z in e] for a,b in N])
    for (r0,y0),(r1,y1) in zip(prof,prof[1:]):
        if abs(y1-y0)<1e-4: continue
        n=max(1,min(6,round(abs(r1-r0)/.05)))
        for i in range(n if solid else 0):
            r=r0+(r1-r0)*(i+.5)/n; sh=dict(t='cyl',c=[c[0],c[1]+y0+(y1-y0)*(i+.5)/n,c[2]],r=r,h=(y1-y0)/n/2)
            P.solidcyl(s,sh['c'],r,sh['h']) if s else P.part(None,sh)
def tube(P,tex,tint,pts,rs,s=None,sides=10,steps=4):
    """a smooth bending pipe through points: snakes, trunks, hoses. rs: one radius, or one per point"""
    rs=rs if isinstance(rs,(list,tuple)) else [rs]*len(pts); n=len(pts); at=lambda i:pts[max(0,min(n-1,i))]; C=[]; Q=[]
    for i in range(n-1):
        for k in range(steps):
            t=k/steps; a,b,c,d=at(i-1),at(i),at(i+1),at(i+2); C.append(tuple(.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t**3) for q in range(3))); Q.append(rs[i]+(rs[i+1]-rs[i])*t)
    C.append(tuple(pts[-1])); Q.append(rs[-1]); A,B=[],[]; u=None
    for i,p in enumerate(C):
        a,b=C[max(0,i-1)],C[min(len(C)-1,i+1)]; d=[b[q]-a[q] for q in range(3)]; L=math.sqrt(sum(v*v for v in d)); d=[v/L for v in d]; u=u or ([0,1,0] if abs(d[1])<.8 else [1,0,0]); k=sum(u[q]*d[q] for q in range(3)); u=[u[q]-d[q]*k for q in range(3)]; L=math.sqrt(sum(v*v for v in u)); u=[v/L for v in u]; w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]]
        N=[[u[q]*math.cos(t)+w[q]*math.sin(t) for q in range(3)] for t in (2*math.pi*j/sides for j in range(sides))]; B.append(N); A.append([tuple(p[q]+v[q]*Q[i] for q in range(3)) for v in N])
    grid(P,tex,tint,A[::-1],B[::-1])
    for a,b,r in zip(C,C[1:],Q[1:]):
        q=solids.rod('',a,b,r); P.col.append(dict(q,s=s)) if s else P.part(None,q)
    P.of=s
    for p,o,k in ((C[0],A[0],1),(C[-1],A[-1],-1)): P.poly(tex,tint,o[::k])
    P.of=None; return C
def disc(P,tex,tint,c,r,yaw=0,flat=False,seg=20):
    """a flat round face: upright and facing yaw, or lying down"""
    T=turn(c,yaw); f=(lambda a:(c[0]+r*math.cos(a),c[1],c[2]-r*math.sin(a))) if flat else (lambda a:T(r*math.cos(a),r*math.sin(a),0))
    P.poly(tex,tint,[f(2*math.pi*i/seg) for i in range(seg)],n=(0,1,0) if flat else (math.sin(yaw),0,math.cos(yaw)))
def ring(P,tex,tint,c,R,r,s=None,axis='y',yaw=0,seg=16,sides=7):
    """a doughnut: tyres, hoops, rims. axis y lies flat, z stands up facing yaw"""
    T=turn(c,yaw); f=lambda a:T(R*math.cos(a),0,R*math.sin(a)) if axis=='y' else T(R*math.cos(a),R*math.sin(a),0)
    U=(lambda a:(math.cos(a),0,math.sin(a))) if axis=='y' else (lambda a:(math.cos(a)*math.cos(yaw),math.sin(a),-math.cos(a)*math.sin(yaw))); X=(0,1,0) if axis=='y' else (math.sin(yaw),0,math.cos(yaw)); A,B=[],[]
    for i in range(seg+1):
        a=2*math.pi*i/seg; o=f(a); u=U(a); k=[[u[q]*math.cos(t)+X[q]*math.sin(t) for q in range(3)] for t in (2*math.pi*j/sides for j in range(sides))]; B.append(k); A.append([tuple(o[q]+v[q]*r for q in range(3)) for v in k])
    grid(P,tex,tint,A if axis!='y' else A[::-1],B if axis!='y' else B[::-1])
    for i in range(seg):
        q=dict(solids.rod('',f(2*math.pi*i/seg),f(2*math.pi*(i+1)/seg),r)); P.col.append(dict(q,s=s)) if s else P.part(None,q)
def tyre(P,c,s=None,axis='y',yaw=0,R=.29): ring(P,'matte','#1d1c20',c,R*.76,R*.27,s,axis,yaw,14,8); 
def tyres(P,x,y,z,s,n=4,cup=True):
    """a stack of tyres. cup: a ball that drops in stays in, so it can be called with 'into'"""
    for i in range(n): lathe(P,'matte',['#1d1c20','#26252a'][i%2],(x,y+i*.15,z),[(.25,0),(.31,.03),(.32,.075),(.31,.12),(.25,.15)],None if cup else s,16,solid=not cup)
    h=n*.15/2
    if cup:
        P.col.append(dict(t='cup',s=s,c=[x,y+h,z],r=.29,h=h,wall=.03)); disc(P,'matte','#0c0c0e',(x,y+.03,z),.27,flat=True)
        for i in range(12): # the dark inside, so you can see it is hollow
            a,b=2*math.pi*i/12,2*math.pi*(i+1)/12; q=lambda t,v:(x+.262*math.cos(t),y+v,z+.262*math.sin(t)); P.mute+=1; P.poly('matte','#111114',[q(a,0),q(b,0),q(b,2*h),q(a,2*h)],n=(-math.cos(a),0,-math.sin(a))); P.mute-=1
        ring(P,'matte','#1d1c20',(x,y+2*h-.01,z),.285,.028)
def basket(P,x,y,z,s,R=.36,h=.42,arm=None):
    """a rattan takraw hoop with a net: a high thing to land a ball in. y is the rim. arm: where it is held, a point on a wall"""
    ring(P,'paint','#d9932f',(x,y,z),R+.02,.022,axis='y'); P.col.append(dict(t='cup',s=s,c=[x,y-h/2,z],r=R,h=h/2,wall=.012)); q=lambda i,k:(x+R*(1-.22*k)*math.cos(2*math.pi*(i+k*.5)/12),y-h*k,z+R*(1-.22*k)*math.sin(2*math.pi*(i+k*.5)/12))
    for i in range(12):
        for k in range(3): P.rod('plastic','#e9e2d0',q(i,k/3),q(i,(k+1)/3),.006,4); P.rod('plastic','#e9e2d0',q(i,(k+1)/3),q(i+1,(k+1)/3),.006,4)
    disc(P,'matte','#cfc6b0',(x,y-h+.012,z),R*.78,flat=True)
    if arm:
        for d in (-.5,.5): P.rod('metal','#4a4f54',(x+d*R*(0 if abs(arm[0]-x)>.01 else 1),y,z+d*R*(1 if abs(arm[0]-x)>.01 else 0)),arm,.018)
def jar(P,x,y,z,s,k=1.0,tint='#5a3524',water=False,cup=False):
    """a big glazed dragon jar, 0.9 m high at k=1. cup: open, so it can be called with 'into'"""
    pr=[(.22,0),(.34,.14),(.41,.34),(.42,.52),(.36,.70),(.27,.80),(.30,.86),(.31,.90)]; lathe(P,'glass',tint,(x,y,z),[(r*k,h*k) for r,h in pr],None if cup else s,20,solid=not cup)
    for h,r in ((.30,.415),(.60,.41)): ring(P,'paint','#c79a2e',(x,y+h*k,z),r*k,.012*k,seg=18,sides=5)
    if cup:
        P.col.append(dict(t='cup',s=s,c=[x,y+.45*k,z],r=.30*k,h=.45*k,wall=.03)) # the belly is wider than the mouth: a skirt of slices around the cup
        for r0,h0,h1 in ((.37,.12,.70),(.41,.30,.58)):
            for i in range(10): a=2*math.pi*(i+.5)/10; P.solid(s,(x+(r0-.035)*k*math.cos(a),y+(h0+h1)/2*k,z+(r0-.035)*k*math.sin(a)),(.035*k,(h1-h0)/2*k,r0*k*math.sin(math.pi/10)),-a)
        disc(P,'matte','#0a0c0c',(x,y+.05,z),.26*k,flat=True); ring(P,'glass',tint,(x,y+.89*k,z),.30*k,.022*k)
    else: disc(P,'glass','#0d2a2a' if water else '#120d0a',(x,y+.86*k,z),.29*k,flat=True)
def laundry(P,a,b,s,items,sag=.12,drop=.62):
    """washing on a line between two points. items: colours; it hangs square to the line"""
    n=len(items); d=math.hypot(b[0]-a[0],b[2]-a[2]); yaw=math.atan2(-(b[2]-a[2]),b[0]-a[0]); P.cable(a,b,sag,.007,8)
    for i,c in enumerate(items):
        t=(i+.5)/n; x,y,z=V(a,b,t); y-=sag*4*t*(1-t); w=min(.56,d/n*.8); k=drop*(1 if i%3 else .8); P.box('matte',c,(x,y-k/2,z),(w,k,.02),yaw,surf=s)
        if i%3==1: # a shirt has sleeves
            T=turn((x,y,z),yaw)
            for q in (-1,1): P.box('matte',c,T(q*(w/2+.06),-.12,0),(.16,.2,.018),yaw,surf=s)
def balcony(P,W,u,v,w,s,d=.85,tint='#e8dcc0',rail='#7a2f3a',yaw=0,h=.85):
    """a slab and railing on a facade; W is what facade() gave back"""
    P.box('plaster',tint,W(u+w/2,v,d/2),(w,.14,d),yaw,surf=s); q=[W(u+.04,v+.07,0),W(u+.04,v+.07,d-.05),W(u+w-.04,v+.07,d-.05),W(u+w-.04,v+.07,0)]; P.rail([tuple(p) for p in q],h,s,rail,.13)
def dish(P,c,s,yaw,R=.45,up=.5,tint='#c8ccd0'):
    """a satellite dish looking along yaw and up"""
    T=turn(c,yaw); cu,su=math.cos(up),math.sin(up); f=lambda r,a,dpt:T(r*math.cos(a),r*math.sin(a)*cu+dpt*su,-r*math.sin(a)*su+dpt*cu); N=14
    for k in range(3):
        r0,r1=R*k/3,R*(k+1)/3
        for i in range(N):
            a,b=2*math.pi*i/N,2*math.pi*(i+1)/N; q=[f(r0,a,r0*r0*.7),f(r1,a,r1*r1*.7),f(r1,b,r1*r1*.7),f(r0,b,r0*r0*.7)]; q=q if k else [q[0],q[1],q[2]]; P.of=s; P.poly('metal',tint,q); P.poly('metal','#8a8e94',[tuple(v) for v in q[::-1]]); P.of=None
    for a in (.6,2.5,4.7): P.rod('metal','#6a6e74',f(R*.9,a,R*R*.55),f(0,0,R*.9),.008,5)
    P.rod('metal','#4a4e54',f(0,0,-.01),T(0,-.35,-.25),.025,6); P.cyl('metal','#4a4e54',f(0,0,R*.9),.04,.08)
def lantern(P,x,y,z,col,s=None,k=1.0): # y is where the top of the paper is
    """a round paper lantern, glowing. Add a light() yourself"""
    lathe(P,'neon',col,(x,y-.40*k,z),[(.07*k,0),(.09*k,.02*k),(.165*k,.09*k),(.20*k,.2*k),(.165*k,.31*k),(.09*k,.38*k),(.07*k,.40*k)],s,14)
    for q in (-.41,.02): P.cyl('paint','#c79a2e',(x,y+q*k,z),.08*k,.035*k,seg=10,surf=s)
    P.rod('plastic','#c03a2a',(x,y-.43*k,z),(x,y-.66*k,z),.012*k,5)
def drum(P,c,yaw,s,R=.52,L=1.0,skin=None):
    """a big barrel drum lying on a stand, one skin facing yaw. skin: the part's name"""
    T=turn(c,yaw); P.rod('wood','#8c2f28',T(0,0,-L/2),T(0,0,L/2),R,22,surf=s)
    for z in (-.32,0,.32): ring(P,'paint','#c79a2e',T(0,0,z*L),R,.022,s,'z',yaw,22,5)
    for q in (-1,1): 
        disc(P,'matte','#e8d8b4',T(0,0,q*(L/2+.012)),R*.97,yaw+(0 if q>0 else math.pi)); disc(P,'matte','#2b2320',T(0,0,q*(L/2+.02)),R*.3,yaw+(0 if q>0 else math.pi)); a,b=T(0,0,q*L/2),T(0,0,q*(L/2+.02)); P.rod('matte','#c9b48c',a,b,R*.985,22,surf=skin or s)
    for z in (-.3,.3):
        for x in (-1,1): P.rod('wood','#5a2a20',T(x*.55,-c[1],z*L),T(x*.38,-R*.72,z*L),.05,8,surf=s)
        P.rod('wood','#5a2a20',T(-.52,-c[1]+.2,z*L),T(.52,-c[1]+.2,z*L),.035,8,surf=s)
def egg(P,tex,tint,c,r,yaw=0,s=None,seg=14,rows=8):
    """a stretched ball: r is (x, y, z). For statues. Solid as a skin"""
    T=turn(c,yaw); f=lambda i,j:(r[0]*math.sin(math.pi*j/rows)*math.cos(2*math.pi*i/seg),r[1]*math.cos(math.pi*j/rows),r[2]*math.sin(math.pi*j/rows)*math.sin(2*math.pi*i/seg)); at=lambda v:T(*v); J=[.06]+list(range(1,rows))+[rows-.06]
    R=[[f(i,j) for i in range(seg)] for j in J]; O=[[tuple(at((v[0]/r[0]**2,v[1]/r[1]**2,v[2]/r[2]**2))[k]-c[k] for k in range(3)) for v in q] for q in R]; W=[[at(v) for v in q] for q in R]; grid(P,tex,tint,W[::-1],O[::-1])
    P.part(s,[[W[j][i],W[j][(i+1)%seg],W[j+1][i]] for j in range(len(J)-1) for i in range(seg)]+[[W[j][(i+1)%seg],W[j+1][(i+1)%seg],W[j+1][i]] for j in range(len(J)-1) for i in range(seg)])
def elephant(P,x,y,z,yaw,s,trunk=None,k=1.0,tex='conc',tint='#c9c2b4'):
    """a kneeling-height stone elephant with its trunk up, about 1.5 m tall at k=1, on a small block"""
    T0=turn((x,y,z),yaw); T=lambda a,b,c:T0(a*k,b*k+.22,c*k); P.box(tex,'#a89f90',T0(0,.11,0),(1.0*k,.22,1.5*k),yaw,surf=s)
    egg(P,tex,tint,T(0,.78,-.12),(.38*k,.40*k,.58*k),yaw,s); egg(P,tex,tint,T(0,1.05,.50),(.27*k,.30*k,.28*k),yaw,s)
    for a in (-.2,.2):
        for c in (-.42,.24): P.cyl(tex,tint,T(a,.26,c),.13*k,.52*k,surf=s,seg=12,r2=.12*k)
        egg(P,tex,tint,T(a*1.65,1.05,.42),(.05*k,.26*k,.2*k),yaw+a*2,s,10,6); P.rod('paint','#efe6cf',T(a*.7,.92,.70),T(a*.8,.86,.95),.028*k,7,surf=s); egg(P,'matte','#1c1a1c',T(a*.98,1.13,.66),(.03*k,.035*k,.03*k),yaw,s,8,5)
    pt=[(0,.98,.72),(0,.80,.88),(0,.80,1.04),(0,.98,1.15),(0,1.22,1.16),(0,1.40,1.06)]
    tube(P,tex,tint,[T(*a) for a in pt],[(.125-.014*i)*k for i in range(len(pt))],trunk or s,12,4)
    egg(P,'paint','#b3322a',T(0,.86,-.12),(.395*k,.345*k,.33*k),yaw,s); ring(P,'paint','#c79a2e',T(0,.86,.12),.36*k,.018*k,s,'z',yaw,18,5); ring(P,'paint','#c79a2e',T(0,.86,-.36),.345*k,.018*k,s,'z',yaw,18,5)
def frangipani(P,x,y,z,R,s='tree',k=1.0,n=5):
    """the temple tree: bare thick arms, leaves in stars at the tips, white flowers. R is a random.Random"""
    tips=[]
    def arm(p,d,r,l,depth):
        q=(p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l); P.rod('wood','#8f8272',p,q,r,8,surf=s)
        if not depth: tips.append((q,d)); return
        m=2 if depth<2 else 3
        for i in range(m):
            a=2*math.pi*(i+R.random()*.5)/m; e=(d[0]+.75*math.cos(a),d[1]*.8+.25,d[2]+.75*math.sin(a)); L=math.sqrt(sum(v*v for v in e)); arm(q,tuple(v/L for v in e),r*.72,l*.78,depth-1)
    arm((x,y,z),(.08,.99,.05),.13*k,1.15*k,3); P.of=s
    for (p,d) in tips:
        m=8
        for i in range(m):
            a=2*math.pi*i/m+R.random()*.4; e=.15+.35*R.random(); u=(math.cos(a),e,math.sin(a)); w=(-math.sin(a)*.075*k,0,math.cos(a)*.075*k); l=(.34+.12*R.random())*k; c=R.choice(['#3f7a3a','#4f8f42','#2f6a38']); f=lambda t,v,dy=0:(p[0]+u[0]*l*t+w[0]*v,p[1]+u[1]*l*t+dy*k,p[2]+u[2]*l*t+w[2]*v)
            for q in ([f(0,0),f(.45,-1),f(1,0,-.05),f(.45,1)],): P.poly('leaf',c,q,n=(0,1,0)); P.poly('leaf',c,q[::-1],n=(0,-1,0))
        for i in range(3):
            a=R.random()*6.28; c=(p[0]+.09*k*math.cos(a),p[1]+.10*k+.03*i,p[2]+.09*k*math.sin(a)); P.poly('leaf','#fff6e0',[(c[0]+.055*k*math.cos(t*1.2566),c[1]+.01*(t%2),c[2]-.055*k*math.sin(t*1.2566)) for t in range(5)],n=(0,1,0))
    P.of=None; return tips
def pot(P,x,y,z,R,s=None,k=1.0,tint='#a05a3a'):
    """a cheap plant in a pot for places nobody walks up to: about 120 triangles, where the prop 'plant' has 5,000"""
    lathe(P,'plaster',tint,(x,y,z),[(.13*k,0),(.19*k,.30*k),(.21*k,.34*k)],s,9); P.of=s
    for i in range(16):
        a=i*2.4; l=(.35+.35*R.random())*k; e=.5+.9*R.random(); w=.05*k; o=(x,y+.32*k,z); u=(math.cos(a),math.sin(a)); f=lambda t,v,h:(o[0]+u[0]*l*t-u[1]*v,o[1]+h,o[2]+u[1]*l*t+u[0]*v); q=[f(.05,0,0),f(.5,-w,l*e*.8),f(1,0,l*e*.85),f(.5,w,l*e*.8)]; c=R.choice(['#3f6a3a','#4f7a42','#2f5a38']); P.poly('leaf',c,q,n=(0,1,0)); P.poly('leaf',c,q[::-1],n=(0,-1,0))
    P.of=None
def shelf(P,W,u,v,w,rows,R,d=-.07,cols=('#d1473c','#e0b33a','#3f7fb0','#4f9a5a','#e8e2d6','#7a4a8a')):
    """goods on shelves standing in a lit shop window, so it is not a blank glowing sheet. d: how far in front of the wall line"""
    for j in range(rows):
        y=v+j*.48; a=W(u+w/2,y,d); yaw=math.atan2(-(W(1,0,0)[2]-W(0,0,0)[2]),W(1,0,0)[0]-W(0,0,0)[0]); P.box('wood','#4a3626',tuple(a),(w,.035,.05),yaw); x=u+.06
        while x<u+w-.12:
            b=.06+.12*R.random(); h=.12+.22*R.random(); q=W(x+b/2,y+.018+h/2,d); P.box('paint',R.choice(cols),tuple(q),(b,h,.04),yaw,faces='+z+x-x+y'); x+=b+.03+(.12 if R.random()<.15 else 0)
def barrier(P,x,y,z,yaw,s,w=1.3,cols=('#d1473c','#efe9dc')):
    """a striped wooden road barrier"""
    T=turn((x,y,z),yaw); n=6
    for h in (.55,.9):
        for i in range(n): P.box('paint',cols[(i+int(h*10))%2],T(-w/2+w*(i+.5)/n,h,0),(w/n,.2,.05),yaw,surf=s)
    for q in (-1,1):
        for e in (-1,1): P.rod('wood','#8a7a66',T(q*w*.36,.02,e*.26),T(q*w*.36,1.02,0),.028,6,surf=s)
def slope(P,tex,tint,x0,x1,z0,z1,Y,n,s,thick=.3):
    """a strip of road from z0 to z1 whose height is Y(z), like a hump bridge"""
    for i in range(n):
        a,b=z0+(z1-z0)*i/n,z0+(z1-z0)*(i+1)/n; ya,yb=Y(a),Y(b); p=-math.atan2(yb-ya,b-a); L=math.hypot(b-a,yb-ya); c,m=math.cos(p),math.sin(p)
        P.box(tex,tint,((x0+x1)/2,(ya+yb)/2-thick/2*c,(a+b)/2-thick/2*m),(x1-x0,thick,L+.01),pitch=p,surf=s)
