# Rome. A long painted room, high windows, a sunny courtyard at the door, and four good places to leave a ball.
#   ./build.sh chapel full kloofendal_48d_partly_cloudy_puresky .595 47.9        (LM=2048 SPP=160 for the good one)
# The floor and the ceiling are pictures: their meshes are called 'plastic' and 'vault', and world.js chapel() paints them (art.js).
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from place import *
import streetkit as K
from toys import *
from yardkit import *
Place.cyl=K.cyl
A=sys.argv[sys.argv.index('--')+1:]; OUT,PREV,HDR,SUNU,ELEV=A[0],A[1],A[2],float(A[3]),float(A[4]); MODE=A[5] if len(A)>5 else 'full'
reset(); P=Place('chapel',5); P.reach=(30,30,14.5); S=P.surface
for i,l,m in (('ground','the marble floor','stone'),('wall','the wall','plaster'),('screen','the marble screen','stone'),('bench','the bench','wood'),('candle','the candles','metal'),('vault','the painted ceiling','plaster'),('altar','the altar','stone'),('rope','the velvet rope','cloth'),('post','a rope post','metal'),('window','the high window','glass'),('rug','the red carpet','cloth')): S(i,l,m,risk=3 if i=='window' else 1)
S('tapestry','a tapestry','cloth',risk=1.5); S('organ','the organ pipes','bell',risk=3); S('choir',"the singers' balcony",'wood',risk=2.5); S('scaffold','the scaffold','metal',risk=2); S('dustsheet','the dust sheet','cloth',risk=1.5); S('tub','the plaster tub','plastic',risk=1); S('sign','the NO BALLS sign','wood',risk=2)
S('lodge',"the guards' house",'plaster'); S('chapelwall','the back of the chapel','brick'); S('yard','the courtyard wall','plaster'); S('portico','the porch roof','tiles',risk=2); S('fence','the iron gate','metal',risk=2); S('washing',"the guards' washing",'cloth',risk=2); S('laundry','the washing basket','wood',risk=3); S('fountain','the fountain','stone',risk=2); S('tree','an orange tree','wood',risk=2); S('scooter','the scooter','tin',risk=2); S('campana',"the porter's bell",'bell',risk=3); S('cat','the stone cat','stone',risk=3.5); S('jar','the oil jar','stone',risk=2); S('misc','something','stone',call=False)
X,Z0,Z1,HW=6.7,-20.,18.,8.6
W1,W2,W3='#ded0b0','#d8c9a8','#ece2c8' # walls, bays, trim
def quadmesh(tex,q,uv,n):
    m=P.mesh(tex); b=len(m['p'])
    for p,u in zip(q,uv): m['p'].append(p); m['n'].append(n); m['uv'].append(u); m['c'].append((1,1,1))
    m['f'].append((b,b+1,b+2,b+3))
P.solid('ground',(0,-1,-1),(X+1,1,20)); P.solid('ground',(0,-1,24.),(X+1,1,5.))
# inlaid floor: half the width is painted, the other half is its mirror
for z0,z1 in ((Z0,-10.5),(-10.5,-1),(-1,8.5),(8.5,Z1)): quadmesh('plastic',[(-X,0,z1),(X,0,z1),(X,0,z0),(-X,0,z0)],[(-1,z1/9.5),(1,z1/9.5),(1,z0/9.5),(-1,z0/9.5)],(0,1,0))
# side walls with tall arched windows: painted curtains, painted stories, windows
n=6; bay=(Z1-Z0)/n; ORG=8.5
for s in (-1,1):
    x=s*X; N=(-s,0,0)
    def W(z,y,d=0): return (x+s*d,y,z)
    def q(z0,z1,y0,y1,tex,c,d=0): a=[W(z0,y0,d),W(z1,y0,d),W(z1,y1,d),W(z0,y1,d)]; P.poly(tex,c,a if s>0 else a[::-1],n=N)
    q(Z0,Z1,.44,HW-2.9,'plaster',W2); P.solid('wall',(x+s*.5,3.025,-1),(.5,3.025,19.5)) # solid up to the sills; above, the drawn walls and arches are solid by themselves
    P.solid('window',(x+s*.51,7.6,-1),(.01,1.6,19)) # the glass, behind the bars
    P.far=True; P.box('matte','#6a5a44',(x+s*.62,2.9,-1),(.1,5.9,39)); P.box('matte','#6a5a44',(x+s*.62,10.3,-1),(.1,2.3,39)); P.far=False # keeps daylight from leaking in at the seams
    P.box('plaster',W3,(x-s*.10,5.55,-1),(.20,.22,37.96),surf='wall'); P.box('plaster',W3,(x-s*.06,2.75,-1),(.12,.14,37.96),surf='wall'); P.box('marble','#ddd2bd',(x-s*.16,.24,-1),(.32,.48,37.96),surf='bench',faces='+x-x+y')
    for k in range(n):
        z0=Z0+k*bay; m=z0+bay/2; w=.95; yb,yt=6.05,8.0
        q(z0,m-w,HW-2.9,HW+.9,'plaster',W1); q(m+w,z0+bay,HW-2.9,HW+.9,'plaster',W1); q(m-w,m+w,HW-2.9,yb,'plaster',W1)
        seg=10 # arch head
        for i in range(seg):
            a0,a1=math.pi*i/seg,math.pi*(i+1)/seg; p0=(m-w*math.cos(a0),yt+w*.45*math.sin(a0)); p1=(m-w*math.cos(a1),yt+w*.45*math.sin(a1)); a=[W(p0[0],p0[1]),W(p1[0],p1[1]),W(p1[0],HW+.9),W(p0[0],HW+.9)]; P.poly('plaster',W1,a if s>0 else a[::-1],n=N); b=[W(p0[0],p0[1]),W(p0[0],p0[1],.5),W(p1[0],p1[1],.5),W(p1[0],p1[1])]; P.poly('plaster',W3,b if s>0 else b[::-1])
        for zz,o in ((m-w,1),(m+w,-1)): a=[W(zz,yb),W(zz,yb,.5),W(zz,yt,.5),W(zz,yt)]; P.poly('plaster',W3,a if s*o<0 else a[::-1],n=(0,0,o))
        P.poly('plaster',W3,[W(m-w,yb),W(m+w,yb),W(m+w,yb,.5),W(m-w,yb,.5)][::(1 if s>0 else -1)],n=(0,1,0))
        for d in (-.32,.32): P.box('metal','#3a352f',(x+s*.42,yb+1.15,m+d),(.03,2.4,.03))
        for y in (6.6,7.2,7.8): P.box('metal','#3a352f',(x+s*.42,y,m),(.03,.03,1.9))
        if k: P.box('plaster',W3,(x-s*.09,4.34,z0),(.17,8.3,.62),surf='wall',faces='+x-x+y+z-z'); P.box('paint','#b98a3a',(x-s*.12,8.42,z0),(.24,.18,.76),surf='wall') # pilaster and its gilded cap
        org=s>0 and z0<ORG<z0+bay
        if not org: P.dyn.append(dict(kind='decal',name='panel%d'%((k+(s>0)*3)%6),o=[x-s*.012,2.95,(z0+.42) if s>0 else (z0+bay-.42)],w=bay-.84,h=2.45,yaw=-s*math.pi/2,d=0))
        P.dyn.append(dict(kind='decal',name='drape%d'%(k%2),o=[x-s*.012,.52,(z0+.36) if s>0 else (z0+bay-.36)],w=bay-.72,h=2.14,yaw=-s*math.pi/2,d=0))
# barrel vault
seg=20; R_=X; vh=3.3; Y0=HW+.9
for i in range(seg):
    a0,a1=math.pi*i/seg,math.pi*(i+1)/seg; p0=(-R_*math.cos(a0),Y0+vh*math.sin(a0)); p1=(-R_*math.cos(a1),Y0+vh*math.sin(a1)); m=P.mesh('vault'); b=len(m['p'])
    for (px,py),aa,z,u,v in ((p0,a0,Z0,i/seg,0),(p1,a1,Z0,(i+1)/seg,0),(p1,a1,Z1,(i+1)/seg,1),(p0,a0,Z1,i/seg,1)): m['p'].append((px,py,z)); m['n'].append((math.cos(aa),-math.sin(aa)*.8,0)); m['uv'].append((u,v)); m['c'].append((1,1,1))
    m['f'].append((b,b+1,b+2,b+3)); q=[(p0[0],p0[1],Z0),(p1[0],p1[1],Z0),(p1[0],p1[1],Z1),(p0[0],p0[1],Z1)]; P.part('vault',[[q[0],q[1],q[2]],[q[0],q[2],q[3]]])
def arch(x0,x1,y0,z,f,tint): # an end wall whose top follows the ceiling
    n=16; xs=[x0+(x1-x0)*i/n for i in range(n+1)]; T=lambda x:Y0+vh*math.sqrt(max(0,1-(x/X)**2))+.02
    for a,b in zip(xs,xs[1:]): q=[(a,y0,z),(b,y0,z),(b,T(b),z),(a,T(a),z)]; P.poly('plaster',tint,q if f>0 else q[::-1],n=(0,0,f))
arch(-X,X,0,Z0,1,W2); P.solid('wall',(0,6.5,Z0-.5),(X,6.5,.5))
P.dyn.append(dict(kind='decal',name='judgment',o=[-X+.02,2.6,Z0+.015],w=2*X-.04,h=10.2,yaw=0,d=0))
P.box('plaster',W3,(0,2.52,Z0+.08),(2*X,.16,.15),surf='wall')
for s in (-1,1): # two small doors under the big painting, and more painted curtain
    P.box('marble','#ddd2bd',(s*4.75,1.30,Z0+.07),(1.42,2.3,.13),surf='wall'); P.box('wood','#b98058',(s*4.75,1.22,Z0+.10),(1.10,2.08,.12),surf='wall')
    for v in (.75,1.65): P.box('wood','#cc9466',(s*4.75,v,Z0+.165),(.82,.62,.02),surf='wall')
    egg(P,'chrome','#d9b24a',(s*4.35,1.18,Z0+.20),(.035,.035,.035),0,'wall',8,5)
    P.dyn.append(dict(kind='decal',name='drape2',o=[(-3.9 if s<0 else 1.72),.52,Z0+.015],w=2.18,h=1.92,yaw=0,d=0)); P.dyn.append(dict(kind='decal',name='drape2',o=[(-X+.05 if s<0 else 5.55),.52,Z0+.015],w=1.1,h=1.92,yaw=0,d=0))
# the entrance: an open door to the courtyard, tapestries, and a story over the door
DW,DH=1.2,3.1
arch(-X,X,DH,Z1,-1,W2)
for s in (-1,1): a=[(s*DW,0,Z1),(s*X,0,Z1),(s*X,DH,Z1),(s*DW,DH,Z1)]; P.poly('plaster',W2,a[::-1] if s>0 else a,n=(0,0,-1)); P.solid('wall',(s*(X+DW)/2,6.5,Z1+.35),((X-DW)/2,6.5,.35)); P.box('marble','#ddd2bd',(s*(DW+.14),DH/2,Z1+.33),(.30,DH,.86),surf='wall')
P.solid('wall',(0,(13+DH)/2,Z1+.35),(DW,(13-DH)/2,.35)); P.box('marble','#ddd2bd',(0,DH+.14,Z1+.33),(2*DW+.58,.30,.88),surf='wall'); P.box('marble','#e6dcc8',(0,DH+.36,Z1-.06),(2*DW+.95,.14,.34),surf='wall'); P.box('marble','#cfc4b2',(0,.012,Z1+.35),(2*DW,.025,.72),surf='ground')
for s in (-1,1): # two leaves, folded back into the courtyard
    P.box('wood','#b98560',(s*(DW+.62),DH/2,Z1+.83),(1.16,DH-.06,.07),surf='wall')
    for v in (.62,1.55,2.48): P.box('wood','#cc9870',(s*(DW+.62),v,Z1+.875),(.9,.74,.03),surf='wall')
P.dyn.append(dict(kind='decal',name='entry',o=[X-.02,DH+.5,Z1-.015],w=2*X-.04,h=9.18,yaw=math.pi,d=0))

for i,xc in enumerate((-3.25,3.25)):
    P.rod('chrome','#d9b24a',(xc-1.45,3.42,Z1-.10),(xc+1.45,3.42,Z1-.10),.028,10,'wall'); P.box('matte','#7a2a30',(xc,1.92,Z1-.075),(2.5,2.9,.05),surf='tapestry'); P.dyn.append(dict(kind='decal',name='tapestry%d'%i,o=[xc+1.25,.47,Z1-.101],w=2.5,h=2.9,yaw=math.pi,d=0))
    for k in range(9): P.rod('chrome','#d9b24a',(xc-1.2+k*.3,3.36,Z1-.10),(xc-1.2+k*.3,3.44,Z1-.10),.04,8,'wall')
# altar steps
for i in range(3): P.box('marble',['#ddd2bd','#d5c9b5','#cdbfa8'][i],(0,.08+.16*i,Z0+2.4-.5*i),(2*X-.6-1.6*i,.16,4.4-1.0*i),surf='altar')
P.box('marble','#e8dfcf',(0,.98,Z0+1.3),(3.0,1.0,.9),surf='altar'); P.box('matte','#f6f1e6',(0,1.50,Z0+1.3),(3.3,.04,1.1),surf='altar'); P.box('matte','#f6f1e6',(0,1.30,Z0+1.86),(3.3,.40,.02),surf='altar'); P.box('paint','#d9b24a',(0,1.14,Z0+1.873),(3.3,.05,.012),surf='altar')
for x in (-1.2,-.6,.6,1.2): P.cyl('chrome','#d9b24a',(x,1.72,Z0+1.2),.05,.40,r2=.03,surf='candle'); P.cyl('matte','#f6f0e0',(x,2.06,Z0+1.2),.022,.30,surf='candle'); P.cyl('glow','#ffd98a',(x,2.235,Z0+1.2),.012,.05,r2=.002)
S('bigcandle','a big brass candlestick','metal',risk=2.5)
for s in (-1,1): # tall candlesticks beside the altar
    K.lathe(P,'chrome','#d9b24a',(s*2.7,.48,Z0+1.5),[(.24,0),(.20,.05),(.07,.16),(.05,.40),(.09,.48),(.05,.56),(.04,1.10),(.08,1.18),(.15,1.24),(.15,1.27)],'bigcandle',18); P.cyl('matte','#f6f0e0',(s*2.7,2.0,Z0+1.5),.055,.5,surf='bigcandle'); P.cyl('glow','#ffd98a',(s*2.7,2.29,Z0+1.5),.018,.08,r2=.003)
# marble screen dividing the room
zs=-4.5
for s in (-1,1):
    P.box('marble','#ddd2bd',(s*4.35,.62,zs),(4.3,1.24,.34),surf='screen'); P.box('marble','#ece2d0',(s*4.35,1.28,zs),(4.45,.12,.48),surf='screen')
    for i in range(3):
        x=s*(2.5+i*1.75); P.box('marble','#ece2d0',(x,1.42,zs),(.46,.18,.46),surf='screen'); P.cyl('marble','#e4dac6',(x,2.75,zs),.155,2.5,surf='screen',seg=20,r2=.135); P.box('marble','#ece2d0',(x,4.08,zs),(.46,.20,.46),surf='screen')
        if i<2:
            for f in (-1,1): P.box('paint','#c79a3e',(x+s*.87,.64,zs+f*.18),(1.3,.82,.016)); P.box('paint','#8e3b3f' if i else '#4f7560',(x+s*.87,.64,zs+f*.186),(1.12,.64,.02)); K.disc(P,'paint','#e9dcc0',(x+s*.87,.64,zs+f*.1985),.24,0 if f>0 else math.pi)
    P.box('marble','#e8ddca',(s*4.3,4.32,zs),(4.6,.30,.52),surf='screen')
# free-standing post bases near the walls: where a ball could disappear
for (x,z) in ((-5.55,7.2),(5.55,2.2),(-5.55,-9.5),(5.55,-11.6)):
    P.box('marble','#ddd2bd',(x,.20,z),(.74,.40,.74),surf='screen'); P.cyl('marble','#d6c9b2',(x,2.6,z),.23,4.4,surf='screen',seg=22,r2=.20); P.box('marble','#ece2d0',(x,4.9,z),(.74,.24,.74),surf='screen')
# benches, ropes, the carpet
for z in (10.5,5.2,-13.4):
    for s in (-1,1):
        if z<0 and s>0: continue
        P.box('wood','#d8a878',(s*2.6,.44,z),(2.6,.07,.42),surf='bench'); P.box('matte','#8a2a34',(s*2.6,.50,z),(2.4,.05,.36),surf='bench')
        for d in (-1.1,1.1): P.box('wood','#c4946a',(s*2.6+d,.21,z),(.09,.42,.36),surf='bench')
P.box('matte','#8a2430',(0,.011,-6.2),(1.7,.022,17.4),surf='rug',faces='+y+x-x+z-z')
for s in (-1,1): P.box('matte','#d9b24a',(s*.74,.0235,-6.2),(.07,.003,17.3),surf='rug',faces='+y')
rp=[(-1.5,1.5),(-1.5,-.8),(-1.5,-3.1),(1.5,1.5),(1.5,-.8),(1.5,-3.1),(-3.6,-15.0),(-1.2,-15.0),(1.2,-15.0),(3.6,-15.0)]
for x,z in rp: P.prop('stanchion',(x,0,z),0,1,tex='chrome',surf='post')
for a,b in ((0,1),(1,2),(3,4),(4,5),(6,7),(8,9)):
    a,b=(rp[a][0],.94,rp[a][1]),(rp[b][0],.94,rp[b][1]); f=lambda t:tuple(a[i]+(b[i]-a[i])*t-(.8*t*(1-t) if i==1 else 0) for i in range(3))
    for i in range(10): P.rod('matte','#9a2832',f(i/10),f((i+1)/10),.024,7,'rope')
# toys in the room
scaffold(P,(-5.0,0,13.0),math.pi,2.3,1.7,2.5); tubbucket(P,(-3.25,0,14.6)); P.box('matte','#e6dcc8',(-4.6,.008,14.5),(3.4,.014,2.6),.06,surf='rug',faces='+y')
board(P,(2.1,0,13.0)); L=frame((2.1,0,13.0),0); P.dyn.append(dict(kind='decal',name='noballs',o=[2.1-.27,.09,13.162],w=.54,h=.80,yaw=0,d=0))
organ(P,(X-.01,3.0,ORG),-math.pi/2,2.7,1.0)


# ---------------- the guards' courtyard ----------------
YX,Y1,Y2=5.2,18.7,27.8

nx=8; nz=7
for i in range(nx): # big worn slabs, two tones, a drain line in the middle
    for j in range(nz):
        x0,x1=-YX+2*YX*i/nx,-YX+2*YX*(i+1)/nx; z0,z1=Y1+(Y2-Y1)*j/nz,Y1+(Y2-Y1)*(j+1)/nz; P.poly('pave',['#d9cbb4','#cfbfa6','#ddd0ba','#c9b89e'][(i*5+j*3)%4],[(x0,0,z1),(x1,0,z1),(x1,0,z0),(x0,0,z0)])
# the back of the chapel: plain tall brick with a stone door
def bk(x0,x1,y0,y1): P.poly('brick','#ffe0c8',[(x0,y0,Y1),(x1,y0,Y1),(x1,y1,Y1),(x0,y1,Y1)],n=(0,0,1))
bk(-7.5,-DW,0,DH); bk(DW,7.5,0,DH); bk(-7.5,7.5,DH,13.6); P.solid('chapelwall',(-(7.5+DW)/2,6.8,Y1-.1),((7.5-DW)/2,6.8,.1)); P.solid('chapelwall',((7.5+DW)/2,6.8,Y1-.1),((7.5-DW)/2,6.8,.1)); P.solid('chapelwall',(0,(13.6+DH)/2,Y1-.1),(DW,(13.6-DH)/2,.1))
for y in (5.2,9.0,13.5): P.box('marble','#ddd2bd',(0,y,Y1+.06),(15,.18,.16),surf='chapelwall')
for s in (-1,1): P.box('brick','#f6d2b8',(s*4.4,6.7,Y1+.12),(.8,13.4,.26),surf='chapelwall')
K.ring(P,'marble','#e6dcc8',(0,7.1,Y1+.04),.92,.12,'chapelwall','z',0,22,6); K.disc(P,'glass','#3a4a58',(0,7.1,Y1+.03),.86)
P.box('marble','#e6dcc8',(0,DH+.40,Y1+.12),(3.3,.20,.34),surf='chapelwall'); P.box('marble','#ddd2bd',(0,.05,Y1+.33),(3.0,.10,.5),surf='ground')
# the guards' house to the west, with a porch
win=lambda u,v,c='#5f7f62':(u,v,.95,1.35,'win',dict(trim='#efe6d2',glass='#2c3a44',curtain='#e8dcc0'))
LW=P.facade('plaster','#f6cf92',(-YX,0,Y2),Y2-Y1,6.6,math.pi/2,[(1.0,1.0,.95,1.35,'win',dict(trim='#efe6d2')),(4.4,0,1.05,2.2,'door',dict(col='#7fae88',trim='#efe6d2')),(6.6,1.0,.95,1.35,'win',dict(trim='#efe6d2')),win(1.0,4.3),win(4.0,4.3),win(7.0,4.3)],2.4,'lodge',side=False)
def shutters(W,u,v,h,yaw,c): # green, open
    for q in (-1,1): P.box('wood',c,W(u+.475+q*.80,v+h/2,.05),(.46,h,.05),yaw,surf='lodge'); [P.box('wood','#8fbd98',W(u+.475+q*.80,v+h*(i+.5)/6,.08),(.38,.05,.02),yaw,surf='lodge',faces='+z+y') for i in range(6)]
for u,v in ((1.0,4.3),(4.0,4.3),(7.0,4.3),(1.0,1.0)): shutters(LW,u,v,1.35,math.pi/2,'#7fae88')

za,zb=20.6,25.0; dx=1.75; a=math.atan2(.72,dx) # porch: the tiles bring a lob back
P.box('roof','#ffc4a0',(-YX+dx/2,3.24,(za+zb)/2),(zb-za,.09,math.hypot(dx,.72)),math.pi/2,surf='portico',pitch=a); P.tag('portico.edge','the edge of the porch roof'); P.box('wood','#b98058',(-YX+dx-.03,2.80,(za+zb)/2),(.10,.14,zb-za+.1),surf='portico.edge')
S('pillar','a porch pillar','stone',risk=2)
for z in (za+.25,zb-.25): P.box('marble','#ddd2bd',(-YX+dx-.10,.15,z),(.42,.30,.42),surf='pillar'); P.cyl('marble','#e4dac6',(-YX+dx-.10,1.5,z),.14,2.4,surf='pillar',seg=16,r2=.12); P.box('marble','#ece2d0',(-YX+dx-.10,2.70,z),(.34,.10,.34),surf='pillar')
P.box('wood','#d8a878',(-YX+.42,.45,24.1),(.44,.06,1.3),surf='misc') 
for z in (23.6,24.6): P.box('wood','#c4946a',(-YX+.42,.21,z),(.36,.42,.08),surf='misc')
P.cyl('metal','#c9d2d6',(-YX+.40,.55,24.0),.055,.14,surf='misc',seg=8,r2=.04); P.cyl('paint','#f4ecdc',(-YX+.50,.51,24.25),.035,.06,surf='misc',seg=10,r2=.04)
# east: a low garden wall under a stone cat
P.box('plaster','#f0b498',(YX+.25,1.9,(Y1+Y2)/2),(.5,3.8,Y2-Y1),surf='yard',faces='-x+y'); P.box('roof','#ffc4a0',(YX+.18,3.86,(Y1+Y2)/2),(.72,.10,Y2-Y1),surf='yard'); P.box('plaster','#dd9478',(YX-.015,.30,(Y1+Y2)/2),(.03,.6,Y2-Y1),surf='yard',faces='-x+y')
P.put('concrete_cat_statue',(YX+.02,3.91,24.7),-math.pi/2,1.35,ratio=.12,surf='cat')
wallfountain(P,(YX-.02,0,21.6),-math.pi/2)
# south: an arch with an iron gate, a lane behind it
G=1.5
for s in (-1,1): P.box('plaster','#f0b498',(s*(YX+G)/2,1.9,Y2+.25),(YX-G,3.8,.5),surf='yard',faces='-z+z+x-x+y'); P.box('marble','#ddd2bd',(s*(G+.02),1.55,Y2+.22),(.34,3.1,.64),surf='yard')
P.box('plaster','#f0b498',(0,3.5,Y2+.25),(2*G,.6,.5),surf='yard'); P.box('marble','#e6dcc8',(0,3.14,Y2+.22),(2*G+.7,.22,.70),surf='yard'); P.box('roof','#ffc4a0',(0,3.86,Y2+.18),(2*YX,.10,.72),surf='yard')
P.rail([(-G+.15,0,Y2+.10),(0,0,Y2+.10),(G-.15,0,Y2+.10)],3.0,'fence','#2c3a34',.125)
for i in range(5): egg(P,'chrome','#d9b24a',(-1.2+i*.6,1.5,Y2+.10),(.045,.045,.045),0,'fence',8,5)
topiary(P,(3.9,0,26.7),'tree',1.12,seed=2); topiary(P,(2.35,0,27.25),'tree',.72,seed=3)

K.jar(P,-3.35,0,26.55,'jar',1.25,'#b5623f'); K.jar(P,-2.55,0,27.25,'jar',.85,'#9a5236')
washing(P,(-YX+.05,2.95,25.35),(YX-.05,2.95,23.6)); wicker(P,(2.15,0,24.55),.17)
scooter(P,(3.3,0,19.55),0); wallbell(P,(2.15,3.45,Y1+.0),0)
P.dyn.append(dict(kind='decal',name='guardia',o=[-YX+.012,2.32,23.05],w=.94,h=.36,yaw=math.pi/2,d=0))
# beyond the gate: the lane, houses and a dome. Nobody gets there
P.far=True
P.poly('cobble','#b7a48c',[(-14,-.02,40),(14,-.02,40),(14,-.02,Y2),(-14,-.02,Y2)]); P.solid('ground',(0,-1,29.4),(X+1,.98,1.5))
R=random.Random(4)
for x,w,h,c in ((-13,6.2,9.5,'#f0c090'),(-6.8,5.0,7.4,'#e6c48c'),(1.8,5.4,8.6,'#eaa890'),(7.2,6.2,7.0,'#f4d09c')):
    P.facade('plaster',c,(x+w,0,34.5),w,h,math.pi,[(.7+i*1.6,1.1+j*2.7,.9,1.4,'win',dict(trim='#efe6d2')) for i in range(int((w-.6)/1.6)) for j in range(int(h/2.8))],3,None); P.box('roof','#ffc4a0',(x+w/2,h+.15,35.6),(w+.4,.3,3.4))
for (x,z,h) in ((8.6,25.5,7.5),(9.8,22.4,8.6),(7.9,20.2,6.6),(-1.6,37,9),(11,28.5,7)): K.lathe(P,'leaf','#3f5f38',(x,0,z),[(.25,.3),(.75,1.2),(.80,h*.4),(.55,h*.72),(.05,h)],None,12)
o=(-5,0,62); K.lathe(P,'plaster','#d9cdb8',o,[(9.4,0),(9.4,11),(9.9,11.2),(9.9,12)],None,28,solid=False); K.lathe(P,'metal','#8fa3ad',o,[(9.2,12),(9.0,14.5),(7.9,17.5),(5.8,20.2),(3.0,22),(1.5,22.5)],None,28,solid=False); K.lathe(P,'plaster','#e6dcc8',o,[(1.4,22.4),(1.4,25),(1.7,25.1),(.9,26.4),(.12,27.6),(.12,29)],None,16,solid=False)
for i in range(14): a=math.pi*2*i/14; P.rod('plaster','#e6dcc8',(o[0]+9.6*math.cos(a),1,o[2]+9.6*math.sin(a)),(o[0]+9.6*math.cos(a),11,o[2]+9.6*math.sin(a)),.5,8)
P.far=False
if 'budget' in MODE: P.budget(int(os.environ.get('LM','1024')),1.6)
if 'col' in MODE: P.export_col(OUT+'/chapel.json'); d=json.load(open(OUT+'/chapel.json')); d['spots']=[[-5.55,0,6.55],[5.55,0,1.55],[5.55,0,-12.3],[-4.45,0,26.75]]; json.dump(d,open(OUT+'/chapel.json','w'),separators=(',',':')); sys.exit()
if 'budget' in MODE: sys.exit()
O=P.objects()
ub=(SUNU-.5)*2*math.pi; db=math.atan2(math.sin(ub),-math.cos(ub)); az=math.radians(155); el=math.radians(ELEV); tb=math.atan2(-math.sin(az),math.cos(az)); sun=(math.cos(el)*math.cos(az),math.sin(el),math.cos(el)*math.sin(az)); so=P.sky(HDR,db-tb,sun,(5.0,(1,.92,.78)),clip=8,strength=2.2)
for z in (-16,-9,-2,5,12): l=bpy.data.lights.new('f','AREA'); l.energy=230; l.size=6; l.color=(1,.93,.80); o=bpy.data.objects.new('f',l); o.location=B3((0,Y0-.4,z)); bpy.context.scene.collection.objects.link(o)
for z,f in ((-15.5,-1),(13.5,1)): l=bpy.data.lights.new('e','AREA'); l.energy=110; l.size=5; l.color=(1,.93,.82); o=bpy.data.objects.new('e',l); o.location=B3((0,8.2,z)); o.rotation_euler=(Vector(B3((0,6.5,z+f*5)))-Vector(B3((0,8.2,z)))).to_track_quat('-Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o) # the end walls
if 'look' in MODE: P.look(PREV+'/c1.png',(1.2,1.7,14),(-.6,2.6,-12),fov=78)
if 'full' in MODE: P.bake(O,so,int(os.environ.get('LM','1024')),OUT+'/lm_chapel.jpg',int(os.environ.get('SPP','96')),2,guided=True,gap=1.6); P.export(O,OUT+'/chapel.json',dict(sun=sun,sky='chapel',sunPower=5.0,spots=[[-5.55,0,6.55],[5.55,0,1.55],[5.55,0,-12.3],[-4.45,0,26.75]]))
