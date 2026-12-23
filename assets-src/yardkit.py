# Things for a room or a courtyard: scaffold, organ, wall fountain, clipped trees, a scooter, washing over a basket. All solid.
# Same rules as toys.py: P is the place, o the point on the ground in the middle of the front, yaw 0 faces south (+z), pi north, pi/2 east, -pi/2 west.
# Declare the surface with P.surface first; parts are named here.
import math
from toys import frame
from streetkit import egg, lathe, ring, tube, grid, disc as face
def topiary(P,o,surf='tree',k=1.0,fruit='#e8842a',pot='#b5623f',seed=1):
    """a clipped orange tree in a terracotta pot, 2.6 m high at k=1. The crown is soft and round, 1.2 m across: a ball drops out of it"""
    import random; r=random.Random(seed); x,y,z=o; lathe(P,'plaster',pot,o,[(.24*k,0),(.33*k,.40*k),(.36*k,.42*k),(.36*k,.50*k),(.31*k,.50*k)],surf,16); P.cyl('matte','#4a3626',(x,y+.47*k,z),.31*k,.02,surf)
    P.tag(surf+'.crown','the crown of an orange tree','cloth'); P.cyl('wood','#7a5c40',(x,y+1.05*k,z),.05*k,1.2*k,surf)
    c=(x,y+2.0*k,z); egg(P,'leaf','#4f7a3a',c,(.60*k,.56*k,.60*k),0,surf+'.crown',14,8)
    for i in range(26): # lumps and fruit break the outline
        a=i*2.39996; h=1-2*(i+.5)/26; q=math.sqrt(1-h*h); n=(q*math.cos(a),h,q*math.sin(a)); p=[c[j]+n[j]*.585*k for j in range(3)]
        if i%3==0: P.of=surf+'.crown'; egg(P,'paint',fruit,p,(.052*k,)*3,0,surf+'.crown',7,5); P.of=None; continue
        egg(P,'leaf',['#5f8a42','#476f34'][i%2],[c[j]+n[j]*.47*k for j in range(3)],(.17*k,)*3,0,surf+'.crown',8,6) # lumps
def wallfountain(P,o,yaw=0,surf='fountain',tint='#ddd2bd',R=.46):
    """a stone bowl at a wall. o is on the ground at the wall. The bowl is a cup, so it can be called with 'into'; its middle is .56 m out"""
    L=frame(o,yaw); B=lambda c,u,v,d,s:P.box('marble',c,L(u,v,d),s,yaw,surf='misc'); B(tint,0,1.05,.06,(1.5,2.1,.12)); B('#cfc3ac',0,2.16,.09,(1.7,.14,.22)); B('#cfc3ac',0,2.32,.08,(1.1,.18,.16)); B('#cfc3ac',0,.10,.40,(1.5,.2,.8))
    x,y,z=L(0,0,.56); lathe(P,'marble',tint,(x,y+.2,z),[(.20,0),(.15,.10),(.18,.16)],'misc',16); at=lambda q,h:[(x+q*math.cos(2*math.pi*i/20),y+h,z+q*math.sin(2*math.pi*i/20)) for i in range(20)]
    N=[(math.cos(2*math.pi*i/20),.2,math.sin(2*math.pi*i/20)) for i in range(20)]; P.of=None
    grid(P,'marble',tint,[at(.18,.36),at(R*.8,.42),at(R,.56),at(R+.02,.78)],[[(a,-.9,c) for a,_,c in N],[(a,-.6,c) for a,_,c in N],N,N]); grid(P,'marble',tint,[at(R+.02,.78),at(R-.05,.78)],[[(0,1,0)]*20]*2); grid(P,'marble','#b7ab95',[at(R-.05,.78),at(R-.06,.46)],[[(-a,.2,-c) for a,_,c in N]]*2)
    P.col.append(dict(t='cup',s=surf,c=[x,y+.57,z],r=R+.02,h=.21,wall=.06)); P.solidcyl(surf,(x,y+.42,z),R*.86,.035); face(P,'glass','#5f9aa0',(x,y+.462,z),R-.06,flat=True)
    P.tag(surf+'.face','the stone face over the fountain','stone'); egg(P,'marble','#d2c6ae',L(0,1.42,.14),(.20,.24,.13),yaw,surf+'.face',14,8)
    for u in (-.075,.075): egg(P,'matte','#4a4238',L(u,1.48,.255),(.022,.028,.02),yaw,surf+'.face',7,5)
    for u in (-.10,.10): egg(P,'marble','#dfd4bf',L(u,1.38,.235),(.06,.05,.04),yaw,surf+'.face',8,5) # puffed cheeks
    P.rod('chrome','#8a7a4a',L(0,1.33,.24),L(0,1.31,.40),.022,8,'misc'); pts=[(0,1.31,.40),(0,1.22,.50),(0,.95,.555),(0,.47,.57)]
    for a,b in zip(pts,pts[1:]): P.rod('glass','#bfe0e4',L(*a),L(*b),.012,6,'misc')
def organ(P,o,yaw=0,w=2.5,d=.95,surf='organ',box='choir',n=11,rail=.72):
    """a singers' balcony on a wall with a little pipe organ. o: on the wall, at the height of its floor. Give surf the material 'bell' and the pipes ring"""
    L=frame(o,yaw); B=lambda t,c,u,v,q,s,sf=box:P.box(t,c,L(u,v,q),s,yaw,surf=sf)
    B('marble','#e6dcc8',0,-.08,d/2,(w+.16,.16,d+.10)); B('marble','#d8cdb8',0,-.24,d/2-.05,(w-.1,.16,d-.12))
    for u in (-w/2+.25,0,w/2-.25): B('marble','#cfc4b2',u,-.45,.22,(.2,.30,.40)); B('marble','#cfc4b2',u,-.66,.12,(.16,.14,.2))
    B('wood','#b98058',0,rail/2,d-.03,(w,rail,.06)); B('wood','#b98058',-w/2+.03,rail/2,d/2,(.06,rail,d)); B('wood','#b98058',w/2-.03,rail/2,d/2,(.06,rail,d)); B('paint','#d9b24a',0,rail+.03,d-.03,(w+.06,.06,.12))
    for s in (-1,1): B('paint','#d9b24a',s*(w/2-.03),rail+.03,d/2,(.12,.06,d))
    m=5
    for i in range(m): u=-w/2+w*(i+.5)/m; B('paint','#d9b24a',u,rail*.5,d+.004,(w/m-.08,rail*.72,.02)); B('paint','#7f2b30',u,rail*.5,d+.012,(w/m-.16,rail*.56,.02))
    B('wood','#cc9466',0,.55,.26,(w*.72,1.1,.40)); B('paint','#d9b24a',0,1.12,.27,(w*.74,.06,.44))
    for i in range(n): # tall in the middle and at the ends
        t=abs(i-(n-1)/2)/((n-1)/2); h=1.45-.75*math.sin(math.pi*min(1,t*1.05))**.8 if t<.96 else 1.15; u=(i-(n-1)/2)*w*.70/n; r=.075; x,y,z=L(u,1.14,.30)
        P.cyl('chrome','#e2c36a',(x,y+.10,z),r*.35,.20,surf,12,r2=r); P.cyl('chrome','#e9cf80',(x,y+.20+h/2,z),r,h,surf,12); B('matte','#3a2a16',u,1.14+.33,.30+r+.001,(.07,.045,.006),surf)
def tubbucket(P,o,r=.44,h=.82,surf='tub',tint='#8a8f8c',fill='#efe7d6'):
    """a restorer's plaster tub: a wide open cup on the floor. depth matters more than width: .52 m deep kept 2 throws of 12, .82 m deep kept 4 of 9"""
    from toys import barrel; barrel(P,o,r,h,surf,tint,'#d9d3c4'); face(P,'matte',fill,(o[0],o[1]+.055,o[2]),r-.03,flat=True)
def scaffold(P,o,yaw=0,w=2.6,d=1.5,h=2.5,surf='scaffold',cloth='dustsheet'):
    """a restorer's scaffold with a dust sheet down its front (soft, silent, and nobody can see through it) and a bucket on a rope at its right end"""
    L=frame(o,yaw); P.tag(surf+'.bucket',"the restorer's bucket",'metal'); T='#9aa4a8'
    for u in (-w/2,w/2):
        for q in (0,-d): P.rod('metal',T,L(u,0,q),L(u,h+1.05,q),.028,8,surf); P.cyl('metal','#5a6064',L(u,.02,q),.07,.04,surf)
        for v in (.9,h-.08,h+1.0): P.rod('metal',T,L(u,v,0),L(u,v,-d),.022,7,surf)
        P.rod('metal',T,L(u,.2,0),L(u,h-.1,-d),.018,6,surf)
    for q in (0,-d):
        for v in (h-.08,h+.55,h+1.0): P.rod('metal',T,L(-w/2,v,q),L(w/2,v,q),.022,7,surf)
    for i in range(5): P.box('wood',['#c39a63','#b98f58','#cda670'][i%3],L(0,h,-d*(i+.5)/5),(w+.2,.045,d/5-.015),yaw,surf=surf)
    n=11; Z=lambda u:.03*math.sin(u*7)+.045; H=h-.02 # dust sheet: folds
    for i in range(n):
        a,b=-w/2+.05+(w*.80)*i/n,-w/2+.05+(w*.80)*(i+1)/n; P.mute+=1
        for f in (1,-1): q=[L(a,.10+.05*math.sin(a*3),Z(a)),L(b,.10+.05*math.sin(b*3),Z(b)),L(b,H,Z(b)),L(a,H,Z(a))]; P.poly('matte','#efe8da' if i%4 else '#e2d6c0',q[::f])
        P.mute-=1
    P.solid(cloth,L(-w/2+.05+w*.40,(H+.1)/2,.045),(w*.40,(H-.1)/2,.035),yaw)
    for i,c in enumerate(('#c4584a','#e0a04e','#5f86a8','#7d9b6f')): p=L(-w/2+.4+i*.28,h+.12,-.35-.2*(i%2)); P.cyl('paint',c,p,.075,.18,surf,12); P.cyl('metal','#d8dde0',(p[0],p[1]+.095,p[2]),.08,.02,surf,12)
    P.rod('metal',T,L(w/2,h+1.0,0),L(w/2+.55,h+1.0,.35),.022,7,surf); a=L(w/2+.55,h+1.0,.35); b=(a[0],a[1]-1.35,a[2]); P.rod('matte','#c9b48c',a,b,.010,5,surf)
    P.cyl('metal','#b9c2c6',(b[0],b[1]-.17,b[2]),.13,.34,surf+'.bucket',16,r2=.18); ring(P,'metal','#8d979b',(b[0],b[1],b[2]),.18,.012,surf+'.bucket',seg=16,sides=5); P.cyl('matte','#5f86a8',(b[0],b[1]+.004,b[2]),.165,.01,surf+'.bucket',14)
    for i in range(8): v=.3+i*.28; P.rod('metal',T,L(-w/2,v,-d+.35),L(-w/2,v,-d),.014,6,surf)
def board(P,o,yaw=0,surf='sign',w=.62,h=1.0):
    """a folding board on the floor, about 1 m high; its front is upright, .155 m out from o: put a decal there"""
    L=frame(o,yaw)
    P.box('paint','#f4ead2',L(0,h/2,.14),(w,h,.03),yaw,surf=surf); P.box('paint','#e2d6ba',L(0,h/2-.01,-.02),(w,h,.03),yaw,surf=surf,pitch=.26); P.box('wood','#b98058',L(0,h+.01,.13),(w+.05,.05,.07),yaw,surf=surf)
def washing(P,a,b,surf='washing',basket='laundry',at=.62,cols=(('#c0392f','#e8b83a','#2f56a0'),('#f4ecdc','#f4ecdc','#cfd8e0'),('#1f2f6a','#26397a','#1f2f6a'),('#f4ecdc','#e2584a','#f4ecdc'))):
    """washing on a line over a basket. Hit the washing and the ball drops: catch it before the basket does. Give the town a ride named after the basket"""
    n=len(cols); yaw=math.atan2(-(b[2]-a[2]),b[0]-a[0]); l=math.hypot(b[0]-a[0],b[2]-a[2]); V=lambda t:[a[i]+(b[i]-a[i])*t-(.16*4*t*(1-t) if i==1 else 0) for i in range(3)]
    from place import B3; q=12
    for i in range(q): P.rod('matte','#efe8da',V(i/q),V((i+1)/q),.007,4,'misc')
    ux,uz=math.cos(yaw),-math.sin(yaw); w=l*.6/n
    for i,c in enumerate(cols):
        t=at+(i-(n-1)/2)*.6/n; m=V(t); d=1.15 if i%2==0 else .95; k=9; ww=w*.88
        for j in range(k):
            u0,u1=-ww/2+ww*j/k,-ww/2+ww*(j+1)/k; z=lambda u:.02*math.sin(u*11+i); f=lambda u,y:(m[0]+ux*u+uz*z(u),y,m[2]+uz*u-ux*z(u)); r=[f(u0,m[1]-d),f(u1,m[1]-d),f(u1,m[1]),f(u0,m[1])]; P.mute+=1; P.poly('matte',c[j%3],r); P.poly('matte',c[j%3],r[::-1],shade=[.85]*4); P.mute-=1
        P.solid(surf,(m[0],m[1]-d/2,m[2]),(ww/2,d/2,.022),yaw)
        for u in (-ww*.42,ww*.42): P.box('paint','#e4b13c',(m[0]+ux*u,m[1]+.02,m[2]+uz*u),(.02,.08,.03),yaw)
def wicker(P,o,yaw=0,surf='laundry',w=1.1,d=.8,h=.42):
    """an open washing basket"""
    L=frame(o,yaw); T='#e8c48c'; P.box('wood',T,L(0,.02,0),(w,.04,d),yaw,surf=surf)
    for s in (-1,1):
        for i in range(4): c=[T,'#d9ae74'][i%2]; P.box('wood',c,L(0,.04+h*(i+.5)/4,s*(d/2-.02)),(w,h/4,.04),yaw,surf=surf); P.box('wood',c,L(s*(w/2-.02),.04+h*(i+.5)/4,0),(.04,h/4,d-.08),yaw,surf=surf)
    for u,q,c in ((-.22,.05,'#f4ecdc'),(.2,-.08,'#c9d6e2')): egg(P,'matte',c,L(u*w,.10,q*d),(.26*w,.09,.3*d),yaw+.3,surf,10,6)
def scooter(P,o,yaw=0,surf='scooter',tint='#8fb8a8'):
    """a small step-through scooter, 1.7 m long, its nose to local +x. o: on the ground in its middle"""
    L=frame(o,yaw); P.tag(surf+'.light','the headlight of the scooter','glass'); P.tag(surf+'.seat','the scooter seat','cloth'); K='#22242a'
    for u in (-.55,.62): P.rod('matte',K,L(u,.22,-.05),L(u,.22,.05),.22,18,surf); P.rod('chrome','#d8dde0',L(u,.22,-.055),L(u,.22,.055),.11,14,surf)
    egg(P,'paint',tint,L(-.48,.48,0),(.40,.25,.21),yaw,surf,14,8); P.box('paint',tint,L(.10,.27,0),(.62,.07,.32),yaw,surf=surf); P.box('paint',tint,L(.40,.60,0),(.05,.66,.40),yaw,surf=surf); P.rod('paint',tint,L(.60,.24,0),L(.40,.98,0),.045,10,surf); egg(P,'paint',tint,L(.62,.40,0),(.22,.10,.09),yaw,surf,12,6)
    egg(P,'matte','#6a3b26',L(-.36,.77,0),(.36,.075,.14),yaw,surf+'.seat',14,6); egg(P,'paint',tint,L(.40,1.02,0),(.13,.09,.12),yaw,surf,12,7); P.rod('chrome','#e8e2c8',L(.49,1.02,0),L(.54,1.02,0),.075,14,surf+'.light'); P.rod('metal',K,L(.36,1.05,-.30),L(.36,1.05,.30),.02,8,surf)
    for s in (-1,1): P.rod('metal','#9aa4a8',L(.34,1.08,s*.22),L(.30,1.30,s*.28),.008,5,surf); P.rod('chrome','#d8dde0',L(.295,1.30,s*.28),L(.285,1.30,s*.28),.06,12,surf)
    P.rod('metal','#5a6064',L(-.1,.22,.0),L(-.16,0,.18),.014,6,surf)
def wallbell(P,o,yaw=0,surf='campana',r=.21,arm=.55):
    """a small bell on an iron arm. o: the arm's root on the wall. The bell hangs `arm` out, its mouth .5 m under o"""
    L=frame(o,yaw); P.box('metal','#3a352f',L(0,0,.02),(.12,.34,.04),yaw,surf='misc'); P.rod('metal','#3a352f',L(0,.06,.02),L(0,.06,arm+.05),.02,8,'misc'); P.rod('metal','#3a352f',L(0,-.13,.02),L(0,.05,arm*.75),.014,6,'misc'); P.rod('metal','#3a352f',L(0,.06,arm),L(0,-.06,arm),.012,6,surf)
    x,y,z=L(0,0,arm); lathe(P,'chrome','#d9a94a',(x,y-.50,z),[(r,0),(r*.86,.06),(r*.66,.16),(r*.55,.30),(r*.42,.40),(r*.12,.45)],surf,18); P.rod('matte','#c9b48c',(x,y-.42,z),(x,y-1.15,z),.010,5,surf); egg(P,'matte','#a03a34',(x,y-1.18,z),(.03,.05,.03),0,surf,8,5)
