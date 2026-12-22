# Rome. A long painted room, high windows, and three good places to leave a ball.
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from place import *
A=sys.argv[sys.argv.index('--')+1:]; OUT,PREV,HDR,SUNU,ELEV=A[0],A[1],A[2],float(A[3]),float(A[4]); MODE=A[5] if len(A)>5 else 'full'
reset(); P=Place('chapel',5); P.reach=(30,30,14.5); S=P.surface
for i,l,m in (('ground','the marble floor','stone'),('wall','the wall','plaster'),('screen','the marble screen','stone'),('bench','the bench','wood'),('candle','the candles','metal'),('vault','the painted ceiling','plaster'),('altar','the altar','stone'),('rope','the velvet rope','cloth'),('post','a rope post','metal'),('window','the high window','glass'),('misc','something','stone')): S(i,l,m,risk=3 if i=='window' else 1)
X,Z0,Z1,HW=6.7,-20.,18.,8.6
P.solid('ground',(0,-1,-1),(X+1,1,20)); 
# inlaid floor
t=1.12
for i in range(int(2*X/t)):
    for j in range(int((Z1-Z0)/t)):
        x=-X+i*t; z=Z0+j*t; k=(i*3+j*5)%7; c=['#eee6d8','#a89c90','#d8c6ac','#b8604c','#f2ecdf','#8f9c93','#ded0ba'][k if (i+j)%2 else (0 if abs(i-5.5)<1 else 4)]
        P.poly('marble',c,[(x+.02,0,z+t-.02),(x+t-.02,0,z+t-.02),(x+t-.02,0,z+.02),(x+.02,0,z+.02)])
P.poly('marble','#7d7266',[(-X,-.006,Z1),(X,-.006,Z1),(X,-.006,Z0),(-X,-.006,Z0)])
# side walls with tall arched windows: lower drapery band, painted band, window band
n=6; bay=(Z1-Z0)/n
for s in (-1,1):
    x=s*X; N=(-s,0,0)
    def W(z,y,d=0): return (x+s*d,y,z)
    def q(z0,z1,y0,y1,tex,c,d=0): a=[W(z0,y0,d),W(z1,y0,d),W(z1,y1,d),W(z0,y1,d)]; P.poly(tex,c,a if s>0 else a[::-1],n=N)
    q(Z0,Z1,0,.5,'marble','#cfc4b2'); q(Z0,Z1,.5,HW-2.9,'plaster','#d8c9a8'); P.solid('wall',(x+s*.5,3.025,-1),(.5,3.025,19.5)) # solid up to the sills; above, the drawn walls and arches are solid by themselves
    P.solid('window',(x+s*.51,7.6,-1),(.01,1.6,19)) # the glass, behind the bars
    P.box('plaster','#e6dabd',(x-s*.10,5.55,-1),(.24,.22,38),surf='wall'); P.box('plaster','#e6dabd',(x-s*.06,2.75,-1),(.16,.14,38),surf='wall'); P.box('marble','#d8cdb8',(x-s*.16,.24,-1),(.34,.48,38),surf='bench')
    for k in range(n):
        z0=Z0+k*bay; m=z0+bay/2; w=.95; yb,yt=6.05,8.0
        q(z0,m-w,HW-2.9,HW+.9,'plaster','#cdbb95'); q(m+w,z0+bay,HW-2.9,HW+.9,'plaster','#cdbb95'); q(m-w,m+w,HW-2.9,yb,'plaster','#cdbb95')
        # arch head
        seg=10
        for i in range(seg):
            a0,a1=math.pi*i/seg,math.pi*(i+1)/seg; p0=(m-w*math.cos(a0),yt+w*.45*math.sin(a0)); p1=(m-w*math.cos(a1),yt+w*.45*math.sin(a1)); a=[W(p0[0],p0[1]),W(p1[0],p1[1]),W(p1[0],HW+.9),W(p0[0],HW+.9)]; P.poly('plaster','#cdbb95',a if s>0 else a[::-1],n=N); b=[W(p0[0],p0[1]),W(p0[0],p0[1],.5),W(p1[0],p1[1],.5),W(p1[0],p1[1])]; P.poly('plaster','#e6dabd',b if s>0 else b[::-1])
        for zz,o in ((m-w,1),(m+w,-1)): a=[W(zz,yb),W(zz,yb,.5),W(zz,yt,.5),W(zz,yt)]; P.poly('plaster','#e6dabd',a if s*o<0 else a[::-1],n=(0,0,o))
        P.poly('plaster','#e6dabd',[W(m-w,yb),W(m+w,yb),W(m+w,yb,.5),W(m-w,yb,.5)][::(1 if s>0 else -1)],n=(0,1,0))
        for d in (-.32,.32): P.box('metal','#3a352f',(x+s*.42,yb+1.15,m+d),(.03,2.4,.03))
        for y in (6.6,7.2,7.8): P.box('metal','#3a352f',(x+s*.42,y,m),(.03,.03,1.9))
        P.box('plaster','#e6dabd',(x-s*.09,4.2,z0),(.20,8.6,.62),surf='wall') if k else None
        P.dyn.append(dict(kind='decal',name='panel%d'%((k+(s>0)*3)%4),o=[x-s*.012,2.95,(z0+.42) if s>0 else (z0+bay-.42)],w=bay-.84,h=2.45,yaw=-s*math.pi/2,d=0))
        P.dyn.append(dict(kind='decal',name='drape%d'%(k%2),o=[x-s*.012,.62,(z0+.42) if s>0 else (z0+bay-.42)],w=bay-.84,h=2.0,yaw=-s*math.pi/2,d=0))
# barrel vault
seg=20; R_=X; vh=3.3; Y0=HW+.9
for i in range(seg):
    a0,a1=math.pi*i/seg,math.pi*(i+1)/seg; p0=(-R_*math.cos(a0),Y0+vh*math.sin(a0)); p1=(-R_*math.cos(a1),Y0+vh*math.sin(a1)); m=P.mesh('vault'); b=len(m['p'])
    for (px,py),aa,z,u,v in ((p0,a0,Z0,i/seg,0),(p1,a1,Z0,(i+1)/seg,0),(p1,a1,Z1,(i+1)/seg,1),(p0,a0,Z1,i/seg,1)): m['p'].append((px,py,z)); m['n'].append((math.cos(aa),-math.sin(aa)*.8,0)); m['uv'].append((u,v)); m['c'].append((1,1,1))
    m['f'].append((b,b+1,b+2,b+3)); q=[(p0[0],p0[1],Z0),(p1[0],p1[1],Z0),(p1[0],p1[1],Z1),(p0[0],p0[1],Z1)]; P.part('vault',[[q[0],q[1],q[2]],[q[0],q[2],q[3]]])
for z,f,nm in ((Z0,1,'judgment'),(Z1,-1,None)):
    a=[(-X,0,z),(X,0,z),(X,Y0+vh,z),(-X,Y0+vh,z)]; P.poly('plaster','#c9b68f',a if f>0 else a[::-1],n=(0,0,f)); P.solid('wall',(0,5.5,z-f*.5),(X,5.5,.5))
P.dyn.append(dict(kind='decal',name='judgment',o=[-X+.35,1.7,Z0+.015],w=2*X-.7,h=9.2,yaw=0,d=0))
P.box('wood','#6b4a32',(0,1.6,Z1-.06),(2.4,3.2,.1),surf='wall'); P.box('marble','#d8cdb8',(0,3.35,Z1-.1),(3.0,.3,.3),surf='wall')
# altar steps
for i in range(3): P.box('marble',['#d8cdb8','#cfc4b2','#c6b9a4'][i],(0,.08+.16*i,Z0+2.4-.5*i),(2*X-.6-1.6*i,.16,4.4-1.0*i),surf='altar')
P.box('marble','#e2d8c6',(0,.98,Z0+1.3),(3.0,1.0,.9),surf='altar'); P.box('matte','#f1ebdd',(0,1.50,Z0+1.3),(3.3,.04,1.1),surf='altar')
for x in (-1.2,-.6,.6,1.2): P.cyl('chrome','#d9b24a',(x,1.72,Z0+1.2),.05,.40,r2=.03,surf='candle'); P.cyl('matte','#f6f0e0',(x,2.06,Z0+1.2),.022,.30,surf='candle'); P.cyl('glow','#ffd98a',(x,2.235,Z0+1.2),.012,.05,r2=.002)
# marble screen dividing the room
zs=-4.5
for s in (-1,1):
    P.box('marble','#d5c9b3',(s*4.35,.62,zs),(4.3,1.24,.34),surf='screen'); P.box('marble','#e6dcc8',(s*4.35,1.28,zs),(4.45,.12,.48),surf='screen')
    for i in range(3):
        x=s*(2.5+i*1.75); P.box('marble','#e6dcc8',(x,1.42,zs),(.46,.18,.46),surf='screen'); P.cyl('marble','#dcd1bd',(x,2.75,zs),.155,2.5,surf='screen',seg=20,r2=.135); P.box('marble','#e6dcc8',(x,4.08,zs),(.46,.20,.46),surf='screen'); P.box('paint','#a4523f',(x+s*.87,.64,zs+.18),(1.2,.72,.02)) if i<2 else None
    P.box('marble','#e2d7c3',(s*4.3,4.32,zs),(4.6,.30,.52),surf='screen')
# free-standing post bases near the walls: where a ball could disappear
for (x,z) in ((-5.55,7.2),(5.55,2.2),(-5.55,-9.5),(5.55,-11.6)):
    P.box('marble','#d8cdb8',(x,.20,z),(.74,.40,.74),surf='screen'); P.cyl('marble','#cbbda4',(x,2.6,z),.23,4.4,surf='screen',seg=22,r2=.20); P.box('marble','#e6dcc8',(x,4.9,z),(.74,.24,.74),surf='screen')
# benches and rope posts
for z in (10.5,5.2,-13.4):
    for s in (-1,1):
        if z<0 and s>0: continue
        P.box('wood','#7a5638',(s*2.6,.44,z),(2.6,.07,.42),surf='bench'); 
        for d in (-1.1,1.1): P.box('wood','#6b4a32',(s*2.6+d,.21,z),(.09,.42,.36),surf='bench')
rp=[(-1.5,1.5),(-1.5,-.8),(-1.5,-3.1),(1.5,1.5),(1.5,-.8),(1.5,-3.1),(-2.6,-15.2),(0,-15.0),(2.6,-15.2)]
for x,z in rp: P.prop('stanchion',(x,0,z),0,1,tex='chrome',surf='post')
for a,b in ((0,1),(1,2),(3,4),(4,5),(6,7),(7,8)): P.cable((rp[a][0],.94,rp[a][1]),(rp[b][0],.94,rp[b][1]),.20,.018,10,'#7c1f28',surf='rope')
P.box('paint','#1d1a16',(-6.3,1.55,14.4),(.05,.60,.44)); P.box('paint','#f3eee0',(-6.27,1.55,14.4),(.02,.52,.36))
O=P.objects()
ub=(SUNU-.5)*2*math.pi; db=math.atan2(math.sin(ub),-math.cos(ub)); az=math.radians(155); el=math.radians(ELEV); tb=math.atan2(-math.sin(az),math.cos(az)); sun=(math.cos(el)*math.cos(az),math.sin(el),math.cos(el)*math.sin(az)); so=P.sky(HDR,db-tb,sun,(5.0,(1,.92,.78)),clip=8,strength=2.2)
for z in (-14,-5,4,13): l=bpy.data.lights.new('f','AREA'); l.energy=150; l.size=5; l.color=(1,.86,.66); o=bpy.data.objects.new('f',l); o.location=B3((0,Y0-.4,z)); bpy.context.scene.collection.objects.link(o)
if 'look' in MODE: P.look(PREV+'/c1.png',(1.2,1.7,14),(-.6,2.6,-12),fov=78)
if 'full' in MODE: P.bake(O,so,int(os.environ.get('LM','1024')),OUT+'/lm_chapel.jpg',int(os.environ.get('SPP','96')),5); P.export(O,OUT+'/chapel.json',dict(sun=sun,sky='chapel',sunPower=5.0,spots=[[-5.55,0,6.55],[5.55,0,1.55],[5.55,0,-12.3]]))
elif 'col' in MODE: P.export_col(OUT+'/chapel.json')
