# Bangkok, just after dark: a wet lane between shophouses and a canal.
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from place import *
A=sys.argv[sys.argv.index('--')+1:]; OUT,PREV,HDR,SUNU,ELEV=A[0],A[1],A[2],float(A[3]),float(A[4]); MODE=A[5] if len(A)>5 else 'full'
reset(); P=Place('bangkok',23); P.reach=(36,32,14.5); R=P.r; S=P.surface; LI=[]
def light(p,e,c,r=.25): LI.append((p,e,c,r))
S('ground','the ground','stone',risk=0); S('road','the crossing','asphalt',risk=1); S('noodle','the noodle shop','plaster',risk=1); S('shutter','the big shutter','tin',risk=1); S('hotel','the pink hotel','plaster',risk=1); S('mart','the all-night shop','glass',risk=1)
S('awning','the tarp','cloth',risk=2); S('plant','the potted plant','cloth',risk=2); S('boombox','the boombox','plastic',risk=2); S('cat','the concrete cat','stone',risk=4); S('chair','the plastic chair','plastic',risk=2); S('lantern','the lanterns','cloth',risk=3); S('cart','the pad thai cart','metal',risk=2); S('umbrella','the umbrella','cloth',risk=2); S('stool','the stools','plastic',risk=2); S('sign','the noodle sign','metal',risk=3); S('hsign','the hotel sign','metal',risk=3); S('wall','the temple wall','plaster',risk=1); S('gate','the temple gate','wood',risk=2)
S('pole','the power pole','stone',risk=3); S('lamp','the street lamp','metal',risk=3); S('ledge','the canal ledge','stone',risk=2); S('railing','the canal railing','metal',risk=3); S('trash','the bin','metal',risk=2); S('crate','the crates','plastic',risk=1); S('vend','the drinks machine','metal',risk=1); S('ac','the A/C unit','metal',risk=3); S('bike','the bicycle','metal',risk=2); S('bridge','the footbridge','wood',risk=2); S('far','the far bank','wood',call=False,risk=4); S('misc','something','stone',call=False); S('fridge','the ice box','plastic',risk=1); S('speaker','the speaker','wood',risk=2)
P.tag('lamp.bulb','the street lamp bulb','glass'); P.tag('umbrella.bulb','the bulb under the umbrella','glass'); P.tag('cat.head',"the concrete cat's head"); P.tag('boombox.speaker','a boombox speaker')
# ---------- the lane ----------
P.poly('wet','#8d8a88',[(-15,0,4.6),(13.4,0,4.6),(13.4,0,-3.7),(-15,0,-3.7)]); P.poly('pave','#a39c94',[(-15,.10,-3.7),(13.4,.10,-3.7),(13.4,.10,-5.4),(-15,.10,-5.4)]); P.box('conc','#a9a49a',(-.8,.05,-3.66),(28.4,.11,.16)); P.solid('ground',(-.8,-1,.45),(14.2,1,4.15)); P.solid('ground',(-.8,-.9,-4.55),(14.2,1,.87))
for i in range(5): P.poly('metal','#3c3d40',[(-10+i*5.2,.004,3.1),(-9.2+i*5.2,.004,3.1),(-9.2+i*5.2,.004,2.7),(-10+i*5.2,.004,2.7)])
P.box('paint','#c9a227',(-.8,.004,4.2),(28,.004,.10),faces='+y')
# crossing street on the west side
P.poly('wet','#77757a',[(-23,-.06,34),(-15,-.06,34),(-15,-.06,-34),(-23,-.06,-34)]); P.solid('road',(-19,-1.06,0),(4,1,34)); P.box('conc','#a9a49a',(-15.05,-.02,0),(.2,.12,68))
for i in range(-9,10): P.box('paint','#cfcabc',(-19,-.055,i*3.6),(.12,.004,1.7),faces='+y')
# canal edge: a chunky ledge, a gap with steps down to the water, and railing
P.box('floor','#a8a196',(-9.3,.22,4.85),(11.2,.44,.55),surf='ledge'); P.box('floor','#a8a196',(5.2,.22,4.85),(6.6,.44,.55),surf='ledge'); P.box('conc','#8f8a80',(-.8,-1.2,4.85),(28.4,2.4,.55),surf='misc')
P.rail([(8.6,0,4.75),(13.3,0,4.75)],1.02,'railing',tint='#7a2f3a',bars=.16); P.stairs('conc','#9a948a',-3.6,1.8,5.12,0,8,-.17,.30,1,'misc')
# ---------- shophouses (north, facing +z) ----------
LW='#ffcf8a'
def lit(W,u,v,a,b,c='#c08040',of=None): P.of=of; P.poly('neon',c,[W(u,v,-.10),W(u+a,v,-.10),W(u+a,v+b,-.10),W(u,v+b,-.10)]); P.of=None
W=P.facade('plaster','#c9b48c',(-15,0,-5.4),7.0,10.8,0,[(.5,0,4.3,2.9,'win',dict(glass='#3a2413',lintel=0,trim='#6b4a32')),(5.3,.1,1.05,2.3,'door',dict(col='#3f6b52')),(.7,4.2,1.5,1.5,'win',dict(glass='#6a4a26')),(2.8,4.2,1.5,1.5,'win'),(4.9,4.2,1.5,1.5,'win',dict(curtain='#a86a4a')),(.7,7.4,1.5,1.5,'win'),(2.8,7.4,1.5,1.5,'win',dict(glass='#7a5a30')),(4.9,7.4,1.5,1.5,'win')],7,'noodle',trim='#8a5a3a'); lit(W,.62,.35,4.05,2.45,'#7d4a1e','noodle.window'); P.awning(W,.3,3.35,4.7,1.5,['#2e7d6b','#e8dcc0'],'awning',drop=.45)
for i in range(4): P.box('wood','#6b4a32',W(1.0+i*1.05,1.25+.0*i,-.05),(.9,.05,.05))
W=P.facade('damaged','#d8d0c4',(-8,0,-5.4),6.6,9.8,0,[(.45,0,5.7,3.1,'shutter',dict(col='#5f7f8c',surf='shutter')),(.8,4.3,1.3,1.5,'win',dict(glass='#4a3a55')),(2.7,4.3,1.3,1.5,'win'),(4.6,4.3,1.3,1.5,'win',dict(glass='#7a5a30')),(.8,7.0,1.3,1.5,'win'),(2.7,7.0,1.3,1.5,'win',dict(curtain='#4f6b7a')),(4.6,7.0,1.3,1.5,'win')],7,'misc',trim='#7c6a58')
P.dyn.append(dict(kind='decal',name='deng',o=list(W(.75,.45,-.06)),w=5.1,h=2.2,yaw=0,d=0))
W=P.facade('plaster','#c97a92',(-1.4,0,-5.4),6.8,12.4,0,[(.5,.1,1.3,2.6,'door',dict(col='#7a2f3a',trim='#e8dcc0')),(2.5,.7,3.6,2.0,'win',dict(glass='#5a2f45',trim='#e8dcc0'))]+[(.7+2.0*i,4.3+2.7*j,1.3,1.6,'win',dict(trim='#e8dcc0',glass=['#26323c','#7a5630','#4a3048'][(i+j*2)%3])) for i in range(3) for j in range(3)],7,'hotel',trim='#e8dcc0'); lit(W,2.62,.85,3.35,1.72,'#6a2a4c','hotel.window')
for j in range(3): P.box('plaster','#e8dcc0',W(3.4,3.75+2.7*j,.12),(6.9,.16,.34),surf='hotel')
W=P.facade('plaster','#d6d2c8',(5.4,0,-5.4),8.0,8.6,0,[(.4,.1,5.2,2.8,'win',dict(glass='#b9e0e8',trim='#e8f0f0',lintel=0)),(6.0,.1,1.5,2.7,'win',dict(glass='#b9e0e8',trim='#e8f0f0',lintel=0)),(.8,4.6,1.6,1.6,'win'),(3.2,4.6,1.6,1.6,'win',dict(glass='#7a5a30')),(5.6,4.6,1.6,1.6,'win')],7,'mart',trim='#9a958a'); lit(W,.5,.25,5.0,2.6,'#9ab8b4','mart.window'); lit(W,6.1,.25,1.3,2.5,'#9ab8b4','mart.window')
P.box('neon','#d8742a',W(4.0,3.45,.16),(7.9,.26,.30)); P.box('neon','#d8d8d0',W(4.0,3.72,.16),(7.9,.26,.30)); P.box('neon','#2a9a58',W(4.0,3.18,.16),(7.9,.26,.30)); P.solid('mart',tuple(W(4.0,3.45,.16)),(3.95,.40,.15))
for i in range(5):
    for j in range(3): P.box('paint',R.choice(['#d1473c','#e0b33a','#3f7fb0','#4f9a5a','#e8e2d6']),W(.85+i*1.05,.55+j*.62,.02),(.8,.34,.10))
# temple wall at the east end, facing -x
P.box('plaster','#e6e0d2',(13.7,1.45,.2),(.6,2.9,13.6),surf='wall'); P.box('roof','#d88a4a',(13.7,3.02,.2),(1.0,.26,13.8),surf='wall'); P.box('paint','#c79a2e',(13.7,3.22,.2),(.34,.16,13.8),surf='wall')
P.box('wood','#8c2f28',(13.36,1.35,1.6),(.10,2.6,2.6),surf='gate'); 
for s in (-1,1):
    P.box('plaster','#f0eadc',(13.45,1.9,1.6+s*1.62),(.62,3.8,.62),surf='wall'); P.box('paint','#c79a2e',(13.45,3.9,1.6+s*1.62),(.80,.22,.80),surf='wall'); 
    for i in range(4): P.cyl('paint','#c79a2e',(13.45,4.1+i*.24,1.6+s*1.62),.30-.07*i,.24,seg=10,r2=.24-.07*i)
for k in range(5): 
    w=4.6-k*.8; P.box('roof',['#c8542e','#d88a4a'][k%2],(13.45,4.55+k*.36,1.6),(1.7-k*.24,.20,w),surf='wall'); 
P.cyl('paint','#d9b24a',(13.45,6.7,1.6),.16,1.0,seg=10,r2=.01)
P.dyn.append(dict(kind='bell',pos=[12.6,2.75,-2.6],gong=1)); P.box('wood','#6b2f24',(12.6,1.45,-3.35),(.16,2.9,.16),surf='misc'); P.box('wood','#6b2f24',(12.6,1.45,-1.85),(.16,2.9,.16),surf='misc'); P.box('wood','#6b2f24',(12.6,2.92,-2.6),(.22,.18,2.1),surf='misc')
# ---------- signs ----------
def vsign(name,x,y,w,h,z,c,surf,art):
    P.box('metal','#2b2c30',(x,y+h/2,z+w/2),(.22,h,w),surf=surf); P.dyn.append(dict(kind='neon',name=art,o=[x-.125,y,z],w=w,h=h,yaw=-math.pi/2,d=0)); P.dyn.append(dict(kind='neon',name=art,o=[x+.125,y,z+w],w=w,h=h,yaw=math.pi/2,d=0)); P.rod('metal','#2b2c30',(x,y+h-.2,z),(x,y+h-.2,z-.5),.03,surf=surf); light((x-.7,y+h/2,z+w/2),70,c,.5); light((x+.7,y+h/2,z+w/2),70,c,.5)
vsign('noodle',-8.6,3.7,1.15,3.6,-5.0,(1,.42,.10),'sign','n_noodle'); vsign('hotel',5.15,4.3,1.1,4.6,-5.0,(1,.18,.62),'hsign','n_hotel')
P.dyn.append(dict(kind='neon',name='n_padthai',o=[-14.6,3.55,-5.28],w=4.4,h=.95,yaw=0,d=0)); P.dyn.append(dict(kind='neon',name='n_24',o=[10.8,3.05,-4.96],w=2.1,h=.92,yaw=0,d=.0)); P.dyn.append(dict(kind='neon',name='n_ball',o=[.4,3.05,-5.24],w=2.9,h=.62,yaw=0,d=0))
# ---------- things in the lane ----------
P.prop('cart',(-11.6,.0,-2.1),.12,1.05,surf=lambda c:'umbrella.bulb' if c[1]>2.2 else 'umbrella' if c[1]>1.6 else 'cart'); light((-12.0,2.15,-1.9),46,(1,.72,.36),.12)
for i,(x,z) in enumerate(((-9.9,-1.4),(-9.3,-2.2),(-10.0,-2.9),(-13.6,-1.3))): P.prop('stool',(x,0,z),i*.7,1.0,surf='stool')
for i in range(4): P.prop('stool',(-7.4,.10+i*.13,-4.5),i*.4,1.0,surf='stool')
for (x,z,y) in ((-6.7,-4.7,.10),(-6.7,-4.7,.40),(-6.05,-4.65,.10)): P.put('plastic_crate_02',(x,y,z),.1,1,ratio=.35,surf='crate',solid='tub')
P.box('paint','#c4d4d8',(-2.2,.62,-4.75),(1.15,1.04,.62),surf='fridge'); P.box('paint','#3f7fb0',(-2.2,1.17,-4.75),(1.2,.08,.66),surf='fridge'); P.box('paint','#d1473c',(-2.2,.70,-4.43),(.8,.34,.02))
P.box('paint','#c23b3b',(4.75,1.05,-4.75),(.95,1.9,.72),surf='vend'); P.box('neon','#b8c8c8',(4.75,1.35,-4.385),(.78,1.05,.02)); light((4.75,1.4,-3.9),16,(.8,.95,1),.3)
for i in range(4):
    for j in range(3): P.box('paint',R.choice(['#d1473c','#e0b33a','#3f7fb0','#4f9a5a','#d97fae']),(4.47+i*.19,1.02+j*.34,-4.37),(.11,.24,.03))
P.col.append(dict(t='cup',s='trash',c=[7.93,.50,-4.32],r=.235,h=.40)); P.put('metal_trash_can',(8.35,.10,-4.5),.4,.9,obj=['metal_trash_can_rust'],ratio=.35,center=(0,0,0),surf='trash',solid='rest')
P.prop('bike',(10.6,.0,3.75),.15,1.0,surf='bike')
P.box('wood','#2b2320',(1.9,.52,-4.6),(.62,.84,.5),surf='speaker'); P.cyl('matte','#15131a',(1.9,.40,-4.34),.19,.02); P.put('boombox',(2.9,.10,-4.55),-.15,.8,ratio=.35,surf='boombox',bits=dict(speaker=lambda p,c:c['t']=='rod' and c['r']>.05))
P.put('exterior_aircon_unit',(-6.6,3.3,-5.22),0,.8,obj='exterior_aircon_unit_rusted',ratio=.2,surf='ac',exact=True,center=(0,0,0),solid='box'); P.put('exterior_aircon_unit',(3.6,6.6,-5.2),0,.8,obj='exterior_aircon_unit_rusted',ratio=.2,surf='ac',exact=True,center=(0,0,0),solid='box'); P.put('exterior_aircon_unit',(-12.0,6.5,-5.2),0,.8,obj='exterior_aircon_unit_rusted',ratio=.2,surf='ac',exact=True,center=(0,0,0),solid='box')
P.put('potted_plant_04',(-.95,.10,-4.9),1,1.5,ratio=.4,surf='plant'); P.put('potted_plant_04',(1.15,.10,-4.95),2,1.3,ratio=.4,surf='plant'); P.put('plastic_monobloc_chair_01',(-3.3,.10,-4.6),.3,1,ratio=.3,surf='chair'); P.put('concrete_cat_statue',(-5.0,.44,4.85),2.8,1.1,ratio=.2,surf='cat',bits=dict(head=lambda p,c:p[1]>.175))
# power poles and the famous tangle
for x,z in ((-6.6,-3.45),(7.0,-3.45),(-14.4,4.0)):
    P.cyl('conc','#8f8a82',(x,4.4,z),.15,8.8,surf='pole',seg=8,r2=.11)
    for y in (6.0,6.5,7.6): P.box('metal','#5a5652',(x,y,z),(.09,.09,1.4))
    if z<0: P.put('modular_electricity_poles',(x+.02,5.3,z+.25),0,1.1,obj='transformer_02',exact=True,ratio=.4,center=(0,0,0))
for i in range(26): y=5.5+R.random()*2.1; dz=(R.random()-.5)*1.1; P.cable((-24,y+.3,-3.45+dz),(-6.6,y,-3.45+dz),.25+R.random()*.7,.010+.008*R.random(),10); P.cable((-6.6,y,-3.45+dz),(7.0,y,-3.45+dz),.25+R.random()*.9,.010+.008*R.random(),11); P.cable((7.0,y,-3.45+dz),(16,y+.4,-4.5+dz),.2+R.random()*.5,.012,7)
for i in range(9): a=(R.uniform(-14,12),R.uniform(5.2,9),-5.3); P.cable((-6.6 if a[0]<0 else 7.0,5.8+R.random(),-3.45),a,.3,.010,6)
for k in range(3):
    c=(-6.6+(k-1)*.12,5.55-k*.1,-3.3); 
    for i in range(16): t0,t1=2*math.pi*i/16,2*math.pi*(i+1)/16; r=.34-.05*k; P.rod('plastic','#141318',(c[0]+r*math.cos(t0),c[1]+r*math.sin(t0),c[2]),(c[0]+r*math.cos(t1),c[1]+r*math.sin(t1),c[2]),.013,4)
# lamps and lantern strings
for x in (-3.0,10.2):
    P.cyl('metal','#3a3f45',(x,2.6,4.35),.055,5.2,surf='lamp',seg=8); P.rod('metal','#3a3f45',(x,5.15,4.35),(x,5.35,3.1),.04,surf='lamp'); P.box('metal','#3a3f45',(x,5.33,2.95),(.22,.08,.55),surf='lamp'); P.box('neon','#c8a878',(x,5.28,2.95),(.16,.03,.45),surf='lamp.bulb'); light((x,5.15,2.95),190,(1,.80,.55),.18)
for n,(a,b,cc) in enumerate((((-6.6,5.2,-3.4),(-3.0,5.0,4.35),0),((7.0,5.2,-3.4),(10.2,5.0,4.35),1),((-1.4,5.4,-5.3),(-3.0,4.9,4.35),2),((5.4,5.6,-5.3),(10.2,4.9,4.35),0))):
    P.cable(a,b,.5,.008,9)
    for i in range(1,7):
        t=i/7; x,y,z=[a[k]+(b[k]-a[k])*t for k in range(3)]; y-=.5*4*t*(1-t)+.20; col=['#c03a2a','#c8842a','#b03a6a'][(i+cc)%3]
        for q in range(4): r0,r1=[.05,.13,.13,.05][q],[.13,.13,.05,.03][q]; P.cyl('neon',col,(x,y+.12-q*.075,z),r1,.075,seg=9,r2=r0,surf='lantern')
        if i%2: light((x,y,z),7,[(1,.35,.2),(1,.65,.2),(1,.3,.55)][(i+cc)%3],.13)
light((-12.6,1.9,-4.4),60,(1,.62,.28),.8); light((3.0,1.8,-4.4),34,(1,.35,.6),.8); light((8.0,1.9,-4.3),150,(.82,1,.98),1.2); light((9.4,3.4,-4.5),50,(1,.6,.3),1.0); light((12.4,3.6,1.6),40,(1,.8,.5),.4); light((-4.7,3.6,-3.9),26,(.5,.75,1),.3)
# ---------- across the canal ----------
P.far=False
for i,(x,w,h,c) in enumerate(((-17,6.5,5.2,'#5a7a72'),(-9.8,6.6,6.4,'#8a5a42'),(-2.4,6.4,4.8,'#6a6f86'),(4.8,6.8,6.8,'#7f8a5a'),(12.2,6.6,5.4,'#8a4a4a'))):
    P.box('corr' if i%2 else 'wood',c,(x+w/2,-.4+h/2,15.2),(w,h,4.6),faces='-z+x-x',surf='far'); P.box('wcorr','#6f6a64',(x+w/2,-.35+h,14.9),(w+.7,.12,5.8),pitch=-.08,surf='far')
    P.box('wood','#6b5138',(x+w/2,-.45,12.2),(w,.10,1.6),surf='far'); 
    for k in range(4): P.cyl('wood','#4a3a2c',(x+.4+k*(w-.8)/3,-1.6,11.6),.08,2.4,seg=6)
    for k in range(2):
        u=x+1.0+k*(w-3.2); q=[(u+1.3,1.2,12.885),(u,1.2,12.885),(u,2.5,12.885),(u+1.3,2.5,12.885)]; P.poly('neon',R.choice(['#8a5a24','#7a4a1e','#3a5a6a','#2a2018']),q,n=(0,0,-1)); P.box('wood','#3a2c20',(u+.65,1.85,12.87),(.06,1.3,.04)); P.box('wood','#3a2c20',(u+.65,1.15,12.85),(1.5,.08,.1))
    light((x+w/2,2.2,11.6),26,(1,.68,.35),.3)
# footbridge at the east end
for i in range(24): t=i/23; y=1.0+1.15*math.sin(math.pi*t); P.box('wood','#7a5a40',(12.4,y-.6,4.9+t*7.2),(1.7,.07,.30),surf='bridge')
for s in (-1,1): 
    for i in range(8):
        t0,t1=i/8,(i+1)/8; f=lambda t:(12.4+s*.85,1.35+1.15*math.sin(math.pi*t),4.9+t*7.2); p0,p1=f(t0),f(t1)
        P.rod('paint','#7a2f3a',p0,p1,.035,6); P.rod('paint','#7a2f3a',p0,(p0[0],p0[1]-.9,p0[2]),.022,5)
        dy,dz=p1[1]-p0[1],p1[2]-p0[2]; P.solid('bridge',(p0[0],(p0[1]+p1[1])/2,(p0[2]+p1[2])/2),(.035,.035,math.hypot(dy,dz)/2),0,-math.atan2(dy,dz))
# ---------- the city ----------
P.far=True
for i in range(70):
    x=R.uniform(-150,150); z=R.choice([-1,-1,1])*R.uniform(34,150); h=R.uniform(16,46)*(1+(abs(z)>80)*1.1); w,d=R.uniform(10,20),R.uniform(10,18)
    if abs(z)<40 and abs(x)<30 and z>0: z=60
    c=R.choice(['#2c3142','#343a4c','#3b3648','#2a3440','#403a44']); P.box('paint',c,(x,h/2-2,z),(w,h,d),faces='+x-x+z-z')
    nx,ny=int(w/2.4),int(h/3.2)
    for a in range(nx):
        for b in range(ny):
            if R.random()<.46: continue
            u=x-w/2+(a+.5)*w/nx; v=(b+.5)*h/ny-2; s=1 if z<0 else -1; zz=z+s*(d/2+.06); q=[(u-.62*s,v-.7,zz),(u+.62*s,v-.7,zz),(u+.62*s,v+.7,zz),(u-.62*s,v+.7,zz)]; P.poly('neon',R.choice(['#5a4422','#6a4a20','#3a4654','#4a3a1c','#2a3440']),q,n=(0,0,s))
    if h>50: P.box('neon','#c02a20',(x,h-1.4,z),(.7,.7,.7))
for x,w,h,c in ((-44,18,11,'#4a4a52'),(-34,9,13,'#5a4a4a'),(24,14,12,'#4a5058'),(40,18,14,'#50484e')):
    P.box('plaster',c,(x,h/2-.5,-12),(w,h,12),faces='+x-x+z'); 
    for a in range(int(w/2.2)):
        for b in range(int(h/3)):
            if R.random()<.5: u=x-w/2+1.1+a*2.2; P.poly('neon',R.choice(['#7a5426','#5a6a74','#6a3a4a']),[(u-.6,1.4+b*3,-5.93),(u+.6,1.4+b*3,-5.93),(u+.6,2.9+b*3,-5.93),(u-.6,2.9+b*3,-5.93)],n=(0,0,1))
for z0,s in ((18,1),(-18,-1)): P.box('plaster','#4c4a54',(-30,5,z0*1.35),(12,11,26),faces='+x-x+z-z')
# skytrain viaduct beyond the far bank
P.box('conc','#6a6a72',(0,11.0,27),(220,1.1,7.5)); P.box('conc','#7a7a82',(0,12.0,23.4),(220,1.1,.3)); 
for i in range(-6,7): P.cyl('conc','#5e5e66',(i*17,4.4,27),1.1,13,seg=12); P.box('neon','#8a6a3a',(i*17+8,12.3,23.2),(.3,.3,.1))
P.far=False
print('houses',{k:len(v['f']) for k,v in P.M.items() if len(v['f'])>3000})
O=P.objects()
for (p,e,c,r) in LI: l=bpy.data.lights.new('p','POINT'); l.energy=e*2.6; l.color=c; l.shadow_soft_size=r; o=bpy.data.objects.new('p',l); o.location=B3(p); bpy.context.scene.collection.objects.link(o)
az=math.radians(205); el=math.radians(32); tb=math.atan2(-math.sin(az),math.cos(az)); ub=(SUNU-.5)*2*math.pi; db=math.atan2(math.sin(ub),-math.cos(ub)); sun=(math.cos(el)*math.cos(az),math.sin(el),math.cos(el)*math.sin(az)); so=P.sky(HDR,db-tb,sun,(.35,(.62,.68,1)),clip=2,strength=.11)
if 'look' in MODE: P.look(PREV+'/b1.png',(-1.5,1.6,3.6),(-6,1.8,-6),fov=80); P.look(PREV+'/b2.png',(-7,1.7,-2.4),(6,1.2,3),fov=80)
if 'full' in MODE: P.bake(O,so,int(os.environ.get('LM','2048')),OUT+'/lm_bangkok.jpg',int(os.environ.get('SPP','96')),1,True); P.export(O,OUT+'/bangkok.json',dict(sun=sun,sunPower=.35,sunColor=[.62,.68,1],lights=[dict(p=list(p),e=e,c=list(c)) for p,e,c,r in LI if e>=40],seaY=-1.55,skyRange=.34))
elif 'col' in MODE: P.export_col(OUT+'/bangkok.json')
