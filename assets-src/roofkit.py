# A town that climbers see from above: roofs you can stand on, and the back streets behind them. All closed shapes, all solid. Uses hillkit.whole().
#   deck(P,x0,x1,z0,z1,y,'noodle')            a flat roof with a low wall round it; gaps=dict(e=[(z0,z1)]) leaves openings
#   flats(P,x0,x1,z0,z1,0,14,'#8f8468',dict(s=(6.5,'auto')))     a block of flats: caged windows, air conditioners, washing, small awnings, tanks on top
#   tank, ac, ladder, frame, pool, spirit, antenna, planter, tree, hut, tower
import math, random
from place import *
import streetkit as K, hillkit as H
from streetkit import turn, lathe, ring, disc
from lifekit import hang
R=random.Random(77)
CLOTH=['#e8e2d6','#d1473c','#3f7fb0','#e0b33a','#4f9a5a','#d97fae','#f2ece0','#7a4a8a']
def deck(P,x0,x1,z0,z1,Y,surf,tint='#b5aea2',walls='nesw',h=.24,pc='#cfc6b4',gaps={}):
    # h: the climbing rules want less than 34 cm from the top of the wall down to the roof. Higher, and people hang from it and never get up
    X,Z=(x0+x1)/2,(z0+z1)/2; P.poly('conc',tint,[(x0,Y,z1),(x1,Y,z1),(x1,Y,z0),(x0,Y,z0)]); P.solid(surf,(X,Y-.3,Z),((x1-x0)/2,.3,(z1-z0)/2)); t=.16
    for k in walls:
        a,b=(x0,x1) if k in 'ns' else (z0,z1); cut=sorted(gaps.get(k,[])); cur=a; run=[]
        for g0,g1 in cut: run.append((cur,g0)); cur=g1
        run.append((cur,b))
        for u0,u1 in run:
            if u1-u0<.05: continue
            m,l=(u0+u1)/2,u1-u0; c=dict(n=(m,z0+t/2),s=(m,z1-t/2),w=(x0+t/2,m),e=(x1-t/2,m))[k]; s=(l,t) if k in 'ns' else (t,l)
            P.box('plaster',pc,(c[0],Y+h/2,c[1]),(s[0],h,s[1]),surf=surf,faces='+x-x+z-z'); P.box('conc','#c9c2b4',(c[0],Y+h+.03,c[1]),(s[0]+(.08 if k in 'we' else 0),.06,s[1]+(.08 if k in 'ns' else 0)),surf=surf)
def tank(P,x,y,z,s='tank',r=.72,h=1.45,tint='#c2cad0',legs=.7):
    """a steel water tank on legs. It booms"""
    keep=P.far; P.far=True # smooth metal shows every dot of a light map: it is lit by the street's photograph instead
    lathe(P,'metal',tint,(x,y+legs,z),[(r*.96,0),(r,.08),(r,.08+h*.33),(r*1.025,.10+h*.35),(r,.12+h*.37),(r,.08+h*.68),(r*1.025,.10+h*.70),(r,.12+h*.72),(r,h),(r*.72,h+.22),(.16,h+.32)],s,20); lathe(P,'metal','#8a9298',(x,y+legs+h+.30,z),[(.2,0),(.2,.09),(.02,.12)],s,12); P.far=keep
    P.poly('metal','#7c848a',[(x+r*.96*math.cos(2*math.pi*i/14),y+legs,z+r*.96*math.sin(2*math.pi*i/14)) for i in range(14)],n=(0,-1,0))
    if legs>.1:
        for a in range(4): q=a*math.pi/2+.785; P.rod('metal','#5a6066',(x+r*.8*math.cos(q),y,z+r*.8*math.sin(q)),(x+r*.8*math.cos(q),y+legs+.05,z+r*.8*math.sin(q)),.045,6,surf='misc')
        ring(P,'metal','#5a6066',(x,y+legs*.5,z),r*.8,.022,None,seg=12,sides=5)
    P.rod('plastic','#3f7fb0',(x+r*.9,y+.05,z),(x+r*.9,y+legs+.2,z),.03,6)
def ac(P,W,u,v,yaw,surf=None,far=False):
    """an air conditioner on a wall, without the 2,000 triangles of the scanned one. W: wall coordinates, u its middle, v its foot"""
    c=['#d8d4c8','#c9c4b6','#b9b8b0'][R.randrange(3)]; P.box('paint',c,tuple(W(u,v+.28,.24)),(.80,.56,.32),yaw,surf=surf); P.mute+=1
    P.box('matte','#3a3b3e',tuple(W(u-.10,v+.28,.402)),(.46,.44,.008),yaw,faces='+z'); disc(P,'metal','#85888a',tuple(W(u-.10,v+.28,.412)),.19,yaw,seg=12); disc(P,'matte','#2b2c30',tuple(W(u-.10,v+.28,.416)),.055,yaw,seg=8); P.mute-=1
    for q in (-.3,.3): P.rod('metal','#5a5652',tuple(W(u+q,v-.02,0)),tuple(W(u+q,v-.02,.38)),.015,4)
    P.rod('plastic','#cfcabe',tuple(W(u+.36,v+.1,.2)),tuple(W(u+.36,v-1.1,.03)),.014,4)
def cage(P,W,u,v,a,b,yaw,surf,col='#4a5a52',things=True):
    """the steel cage outside a Bangkok window, with plants or washing in it"""
    d=.42; P.box('conc','#a9a296',tuple(W(u+a/2,v-.10,d/2)),(a+.3,.07,d),yaw,surf=surf); P.box('wcorr','#8a8078',tuple(W(u+a/2,v+b+.16,d/2+.04)),(a+.42,.04,d+.16),yaw,surf=surf,pitch=.12)
    for h in (0,b*.5,b): P.rod('paint',col,tuple(W(u-.12,v+h,d)),tuple(W(u+a+.12,v+h,d)),.014,4)
    n=max(4,int(a/.22))
    for i in range(n+1): q=u-.12+(a+.24)*i/n; P.rod('paint',col,tuple(W(q,v-.06,d)),tuple(W(q,v+b,d)),.010,4)
    if things and R.random()<.8:
        for i in range(2): K.pot(P,*tuple(W(u+a*(.25+.5*i),v-.07,.22)),R,None,.42,R.choice(['#a05a3a','#3f5a6a','#8a7a5a']))
def flats(P,x0,x1,z0,z1,y0,h,tint,sides,surf='flats',trim='#d8d0c0',life=.9,top=True,tex='plaster',low=1.1):
    """a block of flats with its life hanging out of the windows"""
    S={}
    for k in 'nesw':
        q=sides.get(k); 
        if q is None: S[k]=None; continue
        v0,q=q if isinstance(q,tuple) else (0,q); w=(x1-x0) if k in 'ns' else (z1-z0)
        if q=='auto':
            n=max(1,int((w-.4)/2.0)); q=[]
            for f in range(int((h-v0-.7-2.0)/2.75)+1):
                for i in range(n): a=[1.25,1.0,1.4][(i+f*2)%3] if R.random()<.8 else .7; q.append(((i+.5)*w/n-a/2,.7+2.75*f,a,1.35,'win',dict(lintel=0)))
        S[k]=(v0,q)
    B=H.whole(P,x0,x1,z0,z1,y0,h,tex,tint,surf,{k:(q if q is None or q[0] else (0,q[1])) for k,q in S.items()},trim=trim,roof='flat',lite=True)
    for k,W in B.items():
        yaw=H.SIDE[k][0]; q=S[k][1]
        if not isinstance(q,list): continue
        for (u,v,a,b,kind,*_) in q:
            if kind!='win' or R.random()>life: continue
            c=R.random()
            if c<.34: cage(P,W,u,v,a,b,yaw,surf,R.choice(['#4a5a52','#3a4a5a','#7a5a4a','#cfc8b8']))
            elif c<.60: ac(P,W,u+a/2,v-.78,yaw,surf)
            elif c<.80:
                n=5; cs=R.choice([('#2e7d6b','#e8dcc0'),('#b0483a','#e8dcc0'),('#3f6a9a','#d8d8d0')]); keep=P.of; P.of=surf
                P.awning(W,u-.15,v+b+.28,a+.3,.6,list(cs),None,drop=.28); P.of=keep
            else: # washing on a pole
                P.rod('metal','#8a8e94',tuple(W(u-.1,v+.35,0)),tuple(W(u-.1,v+.35,.75)),.014,4); P.rod('metal','#8a8e94',tuple(W(u+a+.1,v+.35,0)),tuple(W(u+a+.1,v+.35,.75)),.014,4); P.rod('metal','#8a8e94',tuple(W(u-.15,v+.35,.7)),tuple(W(u+a+.15,v+.35,.7)),.012,4)
                for i in range(int(a/.42)): t=R.choice(['shirt','towel','trousers','towel']); hang(P,tuple(W(u+.22+i*.44,v+.34,.7)),yaw,t,R.choice(CLOTH),R.choice(CLOTH),surf='washing',**(dict(h=.5) if t!='trousers' else dict(h=.62)))
        w=(x1-x0) if k in 'ns' else (z1-z0); u=.32; P.rod('plastic','#9a958a',tuple(W(u,.1,.09)),tuple(W(u,h-S[k][0]-.3,.09)),.045,6,surf=surf) # a drain pipe
    if top: 
        Y=y0+h; tank(P,x0+(x1-x0)*R.uniform(.3,.7),Y,(z0+z1)/2,'misc',.6,1.2,legs=.5); antenna(P,x0+(x1-x0)*.2,Y+.1,(z0+z1)/2)
    return B
def antenna(P,x,y,z,h=2.2):
    P.rod('metal','#7a7e82',(x,y,z),(x,y+h,z),.022,5); P.rod('metal','#8a8e92',(x-.5,y+h-.1,z),(x+.5,y+h-.1,z),.012,4)
    for i in range(6): q=x-.5+i*.2; P.rod('metal','#8a8e92',(q,y+h-.1,z-.3+.03*i),(q,y+h-.1,z+.3-.03*i),.008,4)
def ladder(P,W,u,y0,y1,yaw,s='scaffold',tint='#e0b33a'):
    """a fixed steel ladder on a wall, made to be climbed. Its top hooks over the edge"""
    for q in (-.23,.23): P.rod('paint',tint,tuple(W(u+q,y0,.17)),tuple(W(u+q,y1,.17)),.026,7,surf=s)
    n=int((y1-y0)/.32)
    for i in range(n): y=y0+.16+i*.32; P.rod('paint',tint,tuple(W(u-.23,y,.17)),tuple(W(u+.23,y,.17)),.02,6)
    for y in (y0+.5,(y0+y1)/2,y1-.5):
        for q in (-.23,.23): P.rod('paint',tint,tuple(W(u+q,y,.17)),tuple(W(u+q,y,-.02)),.018,5)
    P.solid(s,tuple(W(u,(y0+y1)/2,.17)),(.23,(y1-y0)/2,.02),yaw)
def tree(P,x,y,z,h=5,r=1.7,tint='#4f6a34',n=5,flowers=None):
    """a big tree behind a wall: a trunk and a few clumps of leaves"""
    P.rod('wood','#6a5a4a',(x,y,z),(x+.2,y+h*.75,z),.2,8)
    for i in range(n): a=i*2.4+x; q=r*(.62 if i else 0); H.bush(P,x+q*math.cos(a),y+h*.72+(.35*r if not i else R.uniform(-.25,.2)*r),z+q*math.sin(a),r*(.72 if i else .8),'trees',H.tone(tint,R.uniform(-.12,.12)),flowers,n=90)
def hut(P,x,z,w,d,h,c,y0=-.4,rc='#6f6a64',lit=.7):
    """a small far house, closed, with a roof and glowing windows towards the canal"""
    P.box('wood' if R.random()<.5 else 'corr',c,(x,y0+h/2,z),(w,h,d),faces='+x-x+z-z'); g=.5
    H.slab(P,'wcorr',rc,[(x-w/2-g,y0+h-.15,z-d/2-g),(x+w/2+g,y0+h-.15,z-d/2-g),(x+w/2+g,y0+h+.9,z),(x-w/2-g,y0+h+.9,z)]); H.slab(P,'wcorr',rc,[(x-w/2-g,y0+h-.15,z+d/2+g),(x+w/2+g,y0+h-.15,z+d/2+g),(x+w/2+g,y0+h+.9,z),(x-w/2-g,y0+h+.9,z)])
    for s in (-1,1): P.poly('wood',c,[(x+s*w/2,y0+h-.05,z-d/2),(x+s*w/2,y0+h-.05,z+d/2),(x+s*w/2,y0+h+.85,z)],n=(s,0,0))
    n=int(w/1.9)
    for i in range(n):
        for f in range(int(h/2.7)):
            if R.random()>lit: continue
            u=x-w/2+(i+.5)*w/n; v=y0+1.4+f*2.6; P.poly('neon',R.choice(['#8a5a24','#6a4a20','#4a5a6a','#7a4a3a']),[(u+.45,v,z-d/2-.02),(u-.45,v,z-d/2-.02),(u-.45,v+1,z-d/2-.02),(u+.45,v+1,z-d/2-.02)],n=(0,0,-1))
def tower(P,x,z,w,d,h,c,faces='nesw',lit=.52,y0=-.5,cols=('#7a5426','#5a6a74','#6a3a4a','#8a6a34')):
    """a far block with windows on the sides that are seen"""
    P.box('plaster',c,(x,y0+h/2,z),(w,h,d),faces='+x-x+z-z'); P.box('conc','#3a3842',(x,y0+h+.15,z),(w+.3,.3,d+.3))
    for k in faces:
        n=dict(n=(0,0,-1),s=(0,0,1),e=(1,0,0),w=(-1,0,0))[k]; W_=w if k in 'ns' else d; m=max(1,int(W_/2.2)); D=(d if k in 'ns' else w)/2+.05
        for f in range(int((h-1)/3)):
            for i in range(m):
                on=R.random()<lit; u=(i+.5)*W_/m-W_/2; v=y0+1.7+f*3; a=.6; p=lambda q,y:(x+q,y,z+n[2]*D) if k in 'ns' else (x+n[0]*D,y,z+q); P.poly('neon' if on else 'matte',R.choice(cols) if on else '#20222c',[p(u-a,v),p(u+a,v),p(u+a,v+1.4),p(u-a,v+1.4)],n=n)
def planter(P,x,y,z,w,s='garden',flowers=None,k=1.0):
    """a wooden trough full of green: soft"""
    P.box('wood','#8a6a4a',(x,y+.18,z),(w,.36,.44),surf='misc'); n=max(1,round(w/.5))
    for i in range(n): H.bush(P,x-w/2+(i+.5)*w/n,y+.34,z,.32*k,s,R.choice(['#5f8a3a','#4f7a3a','#7a8a3a']),flowers,n=34)
def banana(P,x,y,z,s='garden',h=1.7):
    """a banana plant in an old paint bucket"""
    P.cyl('paint','#3f7fb0',(x,y+.2,z),.24,.4,seg=12,surf='misc',r2=.27); P.rod('leaf','#7a9a4a',(x,y+.35,z),(x,y+h*.6,z),.06,7); P.of=s; keep=P.far; P.far=True
    for i in range(7):
        a=i*2.4; l=h*R.uniform(.55,.8); e=R.uniform(.5,1.1); pts=[(x+math.cos(a)*l*t*math.cos(e*(1-t*.4)),y+h*.55+l*(math.sin(e)*t-.75*t*t*.7),z+math.sin(a)*l*t*math.cos(e*(1-t*.4))) for t in (0,.3,.65,1)]; w=[.03,.15,.16,.02]; q=(-math.sin(a),0,math.cos(a))
        for j in range(3): f=lambda m,g:(pts[m][0]+q[0]*w[m]*g,pts[m][1]-.03*abs(g),pts[m][2]+q[2]*w[m]*g); P.poly('leaf',H.tone('#6a9a3f',R.uniform(-.15,.12)),[f(j,-1),f(j,1),f(j+1,1),f(j+1,-1)],n=(0,1,0))
    P.of=None; P.far=keep
def spirit(P,x,y,z,yaw=0,k=1.0):
    """a spirit house on its post. Nobody throws at it: it has no name to call"""
    T=turn((x,y,z),yaw); B=lambda t,c,p,s,**o:P.box(t,c,T(*[v*k for v in p]),tuple(v*k for v in s),yaw,surf='misc',**o); P.cyl('conc','#e8e0d0',T(0,.5*k,0),.10*k,1.0*k,seg=10,surf='misc',r2=.08*k); B('paint','#efe6d2',(0,1.03,0),(.86,.07,.80)); B('paint','#c79a2e',(0,1.08,0),(.80,.04,.74)); B('paint','#f0e6d0',(0,1.30,-.08),(.46,.42,.40)); B('neon','#e8902e',(0,1.28,.125),(.22,.30,.01)); 
    for q in (-1,1): P.rod('paint','#c03a2a',T(q*.27*k,1.08*k,.24*k),T(q*.27*k,1.5*k,.24*k),.02*k,6)
    for i,(w,h) in enumerate(((.72,.0),(.54,.13),(.34,.25))):
        for q in (-1,1): B('roof',['#c8542e','#d8842e','#c8542e'][i],(0,1.60+h,q*w*.28),(w*.95,.04,w*.72),pitch=q*.62)
    P.rod('paint','#c79a2e',T(0,1.95*k,0),T(0,2.25*k,0),.018*k,5); 
    for q,c in ((-.3,'#f2b134'),(.3,'#f2b134'),(-.18,'#e07a3a'),(.18,'#e07a3a')): K.egg(P,'paint',c,T(q*k,1.13*k,.30*k),(.045*k,.035*k,.045*k),0,None,7,5)
def pool(P,x,y,z,s='pool',r=.95,h=.5):
    """a children's paddling pool. Balls stay in it: the water is soft"""
    for i,c in enumerate(('#3fa0d0','#f2ece0','#e8604a','#f2c63f')): ring(P,'plastic',c,(x,y+.07+i*(h-.1)/3,z),r,.075,None,seg=22,sides=8)
    P.col.append(dict(t='cup',s=s,c=[x,y+h/2,z],r=r-.06,h=h/2,wall=.12)); P.solidcyl('water',(x,y+.09,z),r-.08,.09); disc(P,'glass','#2f8fae',(x,y+.18,z),r-.05,flat=True,seg=22)
def soup(P,x,y,z,s='soup',w=1.5,h=.62):
    """the noodle shop's kitchen hatch: a warm hole in the roof. A ball that goes in is in the soup"""
    t=.1; a=w/2
    for (c,q) in (((x,z-a),(w+t,t)),((x,z+a),(w+t,t)),((x-a,z),(t,w-t)),((x+a,z),(t,w-t))): P.box('metal','#9aa2a8',(c[0],y+h/2,c[1]),(q[0],h,q[1]),surf='hatch'); P.box('metal','#c9d0d4',(c[0],y+h+.02,c[1]),(q[0]+.06,.05,q[1]+.06),surf='hatch')
    P.box('neon','#e08a30',(x,y+.02,z),(w-t,.04,w-t),surf=s,faces='+y'); lathe(P,'metal','#c2c8cc',(x,y+.03,z),[(.40,0),(.42,.02),(.42,.22),(.46,.24)],s,18); disc(P,'neon','#e8a040',(x,y+.22,z),.41,flat=True)
    for i in range(6): q=i*1.05; K.egg(P,'paint',['#f2ece0','#c8d08a'][i%2],(x+.22*math.cos(q),y+.24,z+.22*math.sin(q)),(.05,.03,.05),0,s,7,4)
def frame(P,a,b,y0,y1,n,back,surf='misc',tint='#5a5f66',d=.9):
    """the steel frame that holds a rooftop sign. a, b: its two feet (x, z). back: which way the struts lean (dx, dz)"""
    pt=lambda t,y,k=0:(a[0]+(b[0]-a[0])*t+back[0]*k,y,a[1]+(b[1]-a[1])*t+back[1]*k)
    for i in range(n+1): t=i/n; P.rod('metal',tint,pt(t,y0),pt(t,y1),.04,6,surf=surf); P.rod('metal',tint,pt(t,y0,d),pt(t,(y0+y1)/2+.4),.03,5,surf=surf)
    for y in (y0+.8,(y0+y1)/2+.4,y1-.05): P.rod('metal',tint,pt(0,y),pt(1,y),.03,5,surf=surf)
def bottles(P,x,y,z,s='bottles',n=7):
    """soda bottles hung in a row to ring in the wind"""
    P.rod('wood','#8a6a4a',(x-.8,y+.1,z),(x+.8,y+.1,z),.035,7,surf='misc')
    for i in range(n): u=x-.66+i*1.32/(n-1); l=.12+.05*math.sin(i*1.3); P.rod('matte','#c9b48c',(u,y+.08,z),(u,y-l,z),.006,4); lathe(P,'glass',['#2f8a5a','#c8842a','#d86a8a','#3f8fb0'][i%4],(u,y-l-.34,z),[(.03,0),(.058,.02),(.06,.18),(.028,.26),(.026,.34)],s,10)
def shed(P,small=.045):
    """Take the smallest loose pieces out of the light map: thousands of bolts, bars and leaves each want a border there, and then every wall is mush.
    They are lit by the sky and the photographed street instead. small: square metres"""
    n=0; tot=0
    for k in [k for k in P.M if not k.startswith('far:') and k not in ('glow','chain','neon','glass')]:
        m=P.M[k]; q=np.array(m['p'],float); r=list(range(len(q)))
        def root(i):
            while r[i]!=i: r[i]=r[r[i]]; i=r[i]
            return i
        for f in m['f']:
            for v in f[1:]: r[root(v)]=root(f[0])
        a={}
        for f in m['f']: i=root(f[0]); a[i]=a.get(i,0)+sum(np.linalg.norm(np.cross(q[f[j]]-q[f[0]],q[f[j+1]]-q[f[0]])) for j in range(1,len(f)-1))/2
        lim=small if not k.startswith('ph:') else small*.6; go={i for i,v in a.items() if v<lim}; tot+=len(a); n+=len(go)
        if not go: continue
        keep=P.far; P.far=True; d=P.mesh(k); P.far=keep; mp={}; stay=[]; new=dict(p=[],n=[],uv=[],c=[],f=[]); nm={}
        def put(D,M,f):
            o=[]
            for v in f:
                if v not in M: M[v]=len(D['p']); D['p'].append(m['p'][v]); D['n'].append(m['n'][v]); D['uv'].append(m['uv'][v]); D['c'].append(m['c'][v])
                o.append(M[v])
            D['f'].append(tuple(o))
        for f in m['f']: put(d,mp,f) if root(f[0]) in go else put(new,nm,f)
        m.update(new)
    for k in [k for k,m in P.M.items() if not m['f']]: del P.M[k]
    print('LM pieces',tot,'of which',n,'small ones left out')
def biggest(P,n=24):
    """the largest surfaces in the light map: what to leave out first when it gets too full"""
    L=[]
    for k,m in P.M.items():
        if k.startswith('far:') or k in('glow','chain','neon'): continue
        q=np.array(m['p'],float); g={}
        for f in m['f']:
            a=sum(np.linalg.norm(np.cross(q[f[j]]-q[f[0]],q[f[j+1]]-q[f[0]])) for j in range(1,len(f)-1))/2; c=q[list(f)].mean(0); no=m['n'][f[0]]; i=max(range(3),key=lambda t:abs(no[t])); key=('+' if no[i]>0 else '-')+'xyz'[i],round(float(q[f[0]][i]),1); e=g.setdefault(key,[0,c]); e[0]+=a
        L+=[(v[0],k,key,[round(float(t),1) for t in v[1]]) for key,v in g.items()]
    for v in sorted(L,key=lambda t:-t[0])[:n]: print('LM big',round(v[0]),*v[1:])
