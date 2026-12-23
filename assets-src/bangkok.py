# Bangkok, just after dark: a wet lane between shophouses and a canal.
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from place import *
import streetkit as K
from streetkit import turn
Place.cyl=K.cyl
A=sys.argv[sys.argv.index('--')+1:]; OUT,PREV,HDR,SUNU,ELEV=A[0],A[1],A[2],float(A[3]),float(A[4]); MODE=A[5] if len(A)>5 else 'full'
reset(); P=Place('bangkok',23); P.reach=(36,32,14.5); R=P.r; R2=random.Random(5); S=P.surface; LI=[]
def light(p,e,c,r=.25): LI.append((p,e,c,r))
S('ground','the ground','stone',risk=0); S('road','the crossing','asphalt',risk=1); S('noodle','the noodle shop','plaster',risk=1); S('shutter','the big shutter','tin',risk=1); S('hotel','the pink hotel','plaster',risk=1); S('mart','the all-night shop','glass',risk=1)
S('awning','the tarp','cloth',risk=2); S('plant','the potted plant','cloth',risk=2); S('boombox','the boombox','plastic',risk=2); S('cat','the concrete cat','stone',risk=4); S('chair','the plastic chair','plastic',risk=2); S('lantern','the lanterns','cloth',risk=3); S('cart','the pad thai cart','metal',risk=2); S('umbrella','the umbrella','cloth',risk=2); S('stool','the stools','plastic',risk=2); S('sign','the noodle sign','metal',risk=3); S('hsign','the hotel sign','metal',risk=3); S('wall','the temple wall','plaster',risk=1); S('gate','the temple gate','wood',risk=2)
S('pole','the power pole','stone',risk=3); S('lamp','the street lamp','metal',risk=3); S('ledge','the canal ledge','stone',risk=2); S('railing','the canal railing','metal',risk=3); S('trash','the bin','metal',risk=2); S('crate','the crates','plastic',risk=1); S('vend','the drinks machine','metal',risk=1); S('ac','the A/C unit','metal',risk=3); S('bike','the bicycle','metal',risk=2); S('bridge','the footbridge','wood',risk=2); S('far','the houses across the canal','wood',risk=4); S('misc','something','stone',call=False); S('fridge','the ice box','plastic',risk=1); S('speaker','the speaker','wood',risk=2)
S('chime','the temple bells','bell',risk=2); S('drum','the temple drum','wood',risk=1); P.tag('drum.skin','the skin of the temple drum','cloth'); S('elephant','the stone elephant','stone',risk=2); P.tag('elephant.trunk',"the elephant's trunk"); S('tree','the frangipani tree','cloth',risk=2); S('jar','the dragon jars','stone',risk=2); S('bigjar','the open dragon jar','stone',risk=2); S('troof','the temple roof','tiles',risk=2); S('hall','the temple hall','plaster',risk=1); S('naga','the naga','stone',risk=2); S('pond','the turtle pond','cloth',call=False); S('pondrim','the edge of the turtle pond','stone',risk=2)
S('catfish','the catfish mural','plaster',risk=1); S('hoop','the takraw hoop','wood',risk=3); S('tyres','the tyre stack','plastic',risk=2); S('hung','the hanging tyres','plastic',risk=2); S('garage','the tyre shop','plaster',risk=1); S('toolbox','the red tool chest','metal',risk=2); S('barber','the barber shop','plaster',risk=1); S('swirl',"the barber's pole",'glass',risk=3); S('karaoke','the karaoke bar','plaster',risk=1); S('green','the green shophouse','plaster',risk=1); S('parapet','the bridge wall','stone',risk=2); S('gatepost','the road barrier','wood',risk=2); S('washing','the washing','cloth',risk=2); S('oldhouse','the crumbling shophouse','plaster',risk=1); S('balcony','the balcony','plaster',risk=2); S('dish','the satellite dish','metal',risk=3); S('sampan','the fruit boat','wood',risk=3); P.tag('sampan.parasol',"the fruit boat's parasol",'cloth'); S('fence','the footbridge gate','wood',risk=2)
P.tag('lamp.bulb','the street lamp bulb','glass'); P.tag('umbrella.bulb','the bulb under the umbrella','glass'); P.tag('cat.head',"the concrete cat's head"); P.tag('boombox.speaker','a boombox speaker')
# ---------- the lane ----------
P.poly('wet','#8d8a88',[(-15,0,4.6),(13.4,0,4.6),(13.4,0,-3.7),(-15,0,-3.7)]); P.poly('pave','#a39c94',[(-15,.10,-3.7),(13.4,.10,-3.7),(13.4,.10,-5.4),(-15,.10,-5.4)]); P.box('conc','#a9a49a',(-.8,.05,-3.66),(28.4,.11,.16)); P.solid('ground',(-.8,-1,.45),(14.2,1,4.15)); P.solid('ground',(-.8,-.9,-4.55),(14.2,1,.87))
for i in range(5): P.poly('metal','#3c3d40',[(-10+i*5.2,.004,3.1),(-9.2+i*5.2,.004,3.1),(-9.2+i*5.2,.004,2.7),(-10+i*5.2,.004,2.7)])
P.box('paint','#c9a227',(-.8,.004,4.2),(28,.004,.10),faces='+y')
# crossing street on the west side
Y=lambda z:-.06+(.96*math.cos(math.pi*(z-8.5)/9.8)**2 if abs(z-8.5)<4.9 else 0) # the same sum is in world.js, for the tuk-tuk
P.poly('wet','#77757a',[(-23,-.06,3.6),(-15,-.06,3.6),(-15,-.06,-34),(-23,-.06,-34)]); P.solid('road',(-19,-1.06,-15.2),(4,1,18.8)); P.poly('wet','#77757a',[(-23,-.06,34),(-15,-.06,34),(-15,-.06,13.4),(-23,-.06,13.4)]); P.solid('road',(-19,-1.06,23.7),(4,1,10.3)); K.slope(P,'asphalt','#8d8a88',-23,-15,3.6,13.4,Y,18,'road'); P.box('conc','#a9a49a',(-15.05,-.02,-19),(.2,.12,28))
for i in range(-9,10):
    if abs(i*3.6-8.5)>5.4: P.box('paint','#cfcabc',(-19,-.055,i*3.6),(.12,.004,1.7),faces='+y')
# canal edge: a chunky ledge, a gap with steps down to the water, and railing
P.box('floor','#a8a196',(-9.3,.22,4.85),(11.2,.44,.55),surf='ledge'); P.box('floor','#a8a196',(5.2,.22,4.85),(6.6,.44,.55),surf='ledge'); P.box('conc','#8f8a80',(-.8,-1.2,4.85),(28.4,2.4,.55),surf='misc')
P.rail([(8.6,0,4.75),(11.35,0,4.75)],1.02,'railing',tint='#7a2f3a',bars=.16); P.stairs('conc','#9a948a',-3.6,1.8,5.12,0,8,-.17,.30,1,'misc')
# ---------- shophouses (north, facing +z) ----------
LW='#ffcf8a'
def lit(W,u,v,a,b,c='#c08040',of=None): P.of=of; P.poly('neon',c,[W(u,v,-.10),W(u+a,v,-.10),W(u+a,v+b,-.10),W(u,v+b,-.10)]); P.of=None
W=P.facade('plaster','#c9b48c',(-15,0,-5.4),7.0,10.8,0,[(.5,0,4.3,2.9,'win',dict(glass='#3a2413',lintel=0,trim='#6b4a32')),(5.3,.1,1.05,2.3,'door',dict(col='#3f6b52')),(.7,4.2,1.5,1.5,'win',dict(glass='#6a4a26')),(2.8,4.2,1.5,1.5,'win'),(4.9,4.2,1.5,1.5,'win',dict(curtain='#a86a4a')),(.7,7.4,1.5,1.5,'win'),(2.8,7.4,1.5,1.5,'win',dict(glass='#7a5a30')),(4.9,7.4,1.5,1.5,'win')],7,'noodle',trim='#8a5a3a'); lit(W,.62,.35,4.05,2.45,'#7d4a1e','noodle.window'); P.awning(W,.3,3.35,4.7,1.5,['#2e7d6b','#e8dcc0'],'awning',drop=.45); K.shelf(P,W,.7,.95,1.5,3,R2,cols=('#e8e2d6','#c03a2a','#3f6b52','#d8b26a')); P.box('metal','#4a4e54',tuple(W(3.3,.75,-.07)),(1.9,.5,.05))
for i,x in enumerate((2.75,3.35,3.95)): P.cyl('metal','#8a8e94',tuple(W(x,1.12,-.05)),.17,.26,seg=12)
for i in range(6): K.egg(P,'paint','#9a4a22',tuple(W(2.55+i*.3,1.95,-.06)),(.07,.15,.035),0,None,8,5); P.rod('metal','#6a6e74',W(2.55+i*.3,2.09,-.06),W(2.55+i*.3,2.3,-.06),.006,4)
P.rod('metal','#6a6e74',W(2.4,2.3,-.06),W(4.25,2.3,-.06),.014,6)
for i in range(4): P.box('wood','#6b4a32',W(1.0+i*1.05,1.25+.0*i,-.05),(.9,.05,.05))
W=P.facade('damaged','#d8d0c4',(-8,0,-5.4),6.6,9.8,0,[(.45,0,5.7,3.1,'shutter',dict(col='#5f7f8c',surf='shutter')),(.8,4.3,1.3,1.5,'win',dict(glass='#4a3a55')),(2.7,4.3,1.3,1.5,'win'),(4.6,4.3,1.3,1.5,'win',dict(glass='#7a5a30')),(.8,7.0,1.3,1.5,'win'),(2.7,7.0,1.3,1.5,'win',dict(curtain='#4f6b7a')),(4.6,7.0,1.3,1.5,'win')],7,'oldhouse',trim='#7c6a58')
P.dyn.append(dict(kind='decal',name='deng',o=list(W(.75,.45,-.06)),w=5.1,h=2.2,yaw=0,d=0))
W=P.facade('plaster','#c97a92',(-1.4,0,-5.4),6.8,12.4,0,[(.5,.1,1.3,2.6,'door',dict(col='#7a2f3a',trim='#e8dcc0')),(2.5,.7,3.6,2.0,'win',dict(glass='#5a2f45',trim='#e8dcc0'))]+[(.7+2.0*i,4.3+2.7*j,1.3,1.6,'win',dict(trim='#e8dcc0',glass=['#26323c','#7a5630','#4a3048'][(i+j*2)%3])) for i in range(3) for j in range(3)],7,'hotel',trim='#e8dcc0'); lit(W,2.62,.85,3.35,1.72,'#6a2a4c','hotel.window')
for q,w in ((2.62,.62),(5.36,.6)): P.box('matte','#5a1a3a',tuple(W(q+w/2,1.71,-.075)),(w,1.7,.03))
P.box('wood','#3a1a28',tuple(W(4.2,1.02,-.07)),(1.7,.3,.04)); P.box('paint','#c79a2e',tuple(W(4.2,2.15,-.075)),(.5,.5,.03)); K.pot(P,3.65,1.1,-5.44,R2,None,.55)
for j in range(3): P.box('plaster','#e8dcc0',W(3.4,3.75+2.7*j,.12),(6.9,.16,.34),surf='hotel')
W=P.facade('plaster','#d6d2c8',(5.4,0,-5.4),8.0,8.6,0,[(.4,.1,5.2,2.8,'win',dict(glass='#b9e0e8',trim='#e8f0f0',lintel=0)),(6.0,.1,1.5,2.7,'win',dict(glass='#b9e0e8',trim='#e8f0f0',lintel=0)),(.8,4.6,1.6,1.6,'win'),(3.2,4.6,1.6,1.6,'win',dict(glass='#7a5a30')),(5.6,4.6,1.6,1.6,'win')],7,'mart',trim='#9a958a'); lit(W,.5,.25,5.0,2.6,'#9ab8b4','mart.window'); lit(W,6.1,.25,1.3,2.5,'#9ab8b4','mart.window')
P.box('neon','#d8742a',W(4.0,3.45,.16),(7.9,.26,.30)); P.box('neon','#d8d8d0',W(4.0,3.72,.16),(7.9,.26,.30)); P.box('neon','#2a9a58',W(4.0,3.18,.16),(7.9,.26,.30)); P.solid('mart',tuple(W(4.0,3.45,.16)),(3.95,.40,.15))
for i in range(5): K.shelf(P,W,.55+i*1.02,.42,.94,5,R2,-.05)
K.shelf(P,W,6.15,.42,1.2,5,R2,-.05)
# temple wall at the east end, facing -x
for z0,z1 in ((-6.6,.25),(2.95,5.35)):
    zm,l=(z0+z1)/2,z1-z0; P.box('plaster','#e6e0d2',(13.7,1.45,zm),(.6,2.9,l),surf='wall'); P.box('roof','#d88a4a',(13.7,3.02,zm),(1.0,.26,l+.1),surf='wall'); P.box('paint','#c79a2e',(13.7,3.22,zm),(.34,.16,l+.1),surf='wall')
for z,q in ((.36,1),(2.84,-1)):
    P.box('wood','#8c2f28',(14.42,1.35,z),(1.25,2.6,.09),surf='gate')
    for h in (.5,1.35,2.2): P.box('paint','#c79a2e',(14.42,h,z+q*.05),(1.1,.05,.02),surf='gate')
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
# ---------- the temple yard, through the gate ----------
P.solid('ground',(18.87,-1,-1.55),(5.53,1,6.7)); P.poly('floor','#b9a48c',[(13.4,.002,5.15),(24.2,.002,5.15),(24.2,.002,-8.2),(13.4,.002,-8.2)]); P.box('conc','#8f8a80',(18.9,-1.2,4.99),(10.7,2.38,.32),surf='misc')
for i in range(6): P.box('paint','#a5563c',(14.6+i*1.85,.004,-.1),(.07,.004,10.2),faces='+y') # rows of old tile
for z0,z1,s in ((-7.6,5.35,'wall'),): zm,l=(z0+z1)/2,z1-z0; P.box('plaster','#e6e0d2',(24.3,1.45,zm),(.6,2.9,l),surf=s); P.box('roof','#d88a4a',(24.3,3.02,zm),(1.0,.26,l+.1),surf=s); P.box('paint','#c79a2e',(24.3,3.22,zm),(.34,.16,l+.1),surf=s)
for z in (-6.6,5.05): 
    P.box('plaster','#f0eadc',(24.3,1.8,z),(.7,3.6,.7),surf='wall'); K.lathe(P,'paint','#c79a2e',(24.3,3.6,z),[(.3,0),(.34,.1),(.2,.3),(.22,.42),(.02,.95)],None,10)
# the hall: a porch, four red columns, two tiers of roof. A ball on the roof comes back down
P.box('floor','#c9b8a0',(18.95,.3,-6.95),(9.3,.6,3.3),surf='hall'); P.box('paint','#c79a2e',(18.95,.56,-5.31),(9.32,.07,.05),surf='hall')
for i in range(2): P.box('floor','#d6c6ae',(18.95,.1+.2*i,-4.7-.3*i),(2.6,.2+.0*i,.62-.0*i),surf='hall')
W=P.facade('plaster','#efe6d2',(14.4,.6,-8.0),9.1,4.6,0,[(3.55,.02,2.0,2.9,'win',dict(glass='#4a2a10',lintel=0,trim='#c79a2e')),(1.1,.9,1.2,1.7,'win',dict(trim='#c79a2e',glass='#3a220e')),(6.8,.9,1.2,1.7,'win',dict(trim='#c79a2e',glass='#3a220e'))],3,'hall',trim='#c79a2e',side=False,top=False)
for u,v,a,b,c in ((3.65,.12,1.8,2.7,'#8a4f1c'),(1.2,1.0,1.0,1.5,'#6a3a14'),(6.9,1.0,1.0,1.5,'#6a3a14')): lit(W,u,v,a,b,c)
for q in (-1,1):
    P.box('wood','#8c1f1a',tuple(W(4.55+q*.68,1.48,-.05)),(.52,2.7,.04))
    for y in (.6,1.2,1.8,2.4): K.disc(P,'paint','#d8a93a',tuple(W(4.55+q*.68,y,-.025)),.13,0,seg=8)
P.box('paint','#c79a2e',tuple(W(4.55,.55,-.06)),(.7,.8,.05)); K.lathe(P,'glass','#8a5a2a',tuple(W(4.55,.95,-.04)),[(.05,0),(.12,.05),(.10,.14),(.13,.18)],None,10)
for x in (14.95,17.35,20.55,22.95):
    P.cyl('paint','#a8281f',(x,2.45,-5.75),.19,3.7,surf='hall',seg=14)
    for y in (.75,1.0,3.75,4.1): K.lathe(P,'paint','#c79a2e',(x,y,-5.75),[(.21,0),(.24,.05),(.21,.1)],None,14)
P.box('paint','#8c2f28',(18.95,4.36,-5.75),(9.4,.26,.3),surf='hall')
for y0,z0,y1,z1,x,w in ((4.35,-4.95,6.15,-7.75,18.95,10.2),(6.0,-6.75,7.9,-8.9,18.95,8.2)):
    p=math.atan2(y1-y0,z0-z1); L=math.hypot(y1-y0,z1-z0); c,m=math.cos(p),math.sin(p); mid=lambda t,h=0:(x,y0+(y1-y0)*t+h*c,z0+(z1-z0)*t+h*m)
    P.box('roof','#d8682e',mid(.5),(w,.14,L),pitch=p,surf='troof'); P.box('paint','#2f7a4a',mid(.045,.09),(w,.05,L*.09),pitch=p,surf='troof'); P.box('paint','#c79a2e',mid(0,-.02),(w+.1,.2,.09),pitch=p,surf='troof')
    for q in (-1,1):
        e=[(x+q*(w/2+.03),mid(t)[1]+.06,mid(t)[2]) for t in (-.02,1.02)]; P.rod('paint','#c79a2e',e[0],e[1],.09,8,surf='troof')
        a=e[0]; b=(a[0],a[1]+.10,a[2]+.28); d=(a[0],a[1]+.42,a[2]+.36); P.rod('paint','#c79a2e',a,b,.07,7,surf='troof'); P.rod('paint','#c79a2e',b,d,.045,7,surf='troof')
        a=e[1]; b=(a[0]+q*.10,a[1]+.45,a[2]); d=(a[0]+q*.42,a[1]+.95,a[2]); P.rod('paint','#c79a2e',a,b,.08,7); P.rod('paint','#c79a2e',b,d,.045,7)
P.box('paint','#c79a2e',(18.95,7.95,-8.95),(8.4,.18,.22)); P.far=True; P.box('plaster','#6a6458',(18.95,3.8,-10.9),(9.1,7.4,3.8),faces='+x-x+z+y'); P.far=False
# bells in a row, straight across from the gate. Struck ones swing (world.js draws them)
for z in (-.35,3.55): P.box('wood','#6b2f24',(22.9,1.25,z),(.16,2.5,.16),surf='misc'); K.lathe(P,'paint','#c79a2e',(22.9,2.5,z),[(.11,0),(.13,.05),(.02,.28)],None,8)
P.box('wood','#6b2f24',(22.9,2.42,1.6),(.18,.16,4.3),surf='misc'); P.box('roof','#c8542e',(22.9,2.72,1.6),(.75,.08,4.5),surf='misc')
import solids
for i in range(5):
    c=[22.9,2.24,.20+i*.70]; P.dyn.append(dict(kind='chime',pos=c)); k=.92
    for q in P.pieces('bell'): 
        if q['t']=='mesh': P.col.append(solids.move(solids.grow(q,k),(c[0],c[1]-.64*k,c[2]),0,'chime'))
# the drum, up in the corner and turned to face the yard
K.drum(P,(22.7,1.12,-3.2),-math.pi*.30,'drum',.55,1.0,'drum.skin')
K.elephant(P,15.5,0,-3.35,.75,'elephant','elephant.trunk',1.0)
TIPS=K.frangipani(P,22.6,0,4.15,random.Random(4),'tree',.92); P.box('conc','#b0a898',(22.6,.18,4.15),(1.3,.36,1.3),surf='misc')
K.jar(P,14.65,0,4.45,'jar',.95); K.jar(P,15.5,0,4.55,'jar',.8,'#3f4a2e'); K.jar(P,16.35,0,4.1,'bigjar',1.0,cup=True)
# the pond: a ball that settles in it belongs to the turtles
PX,PZ=19.3,3.2
for (x,z,w,d) in ((PX,PZ-1.0,2.7,.24),(PX,PZ+1.0,2.7,.24),(PX-1.23,PZ,.24,1.76),(PX+1.23,PZ,.24,1.76)): P.box('conc','#c2b7a4',(x,.17,z),(w,.34,d),surf='pondrim')
P.box('glass','#0c3a34',(PX,.06,PZ),(2.3,.12,1.8),surf='pond')
for x,z,r in ((-.6,-.3,.24),(.2,.5,.20),(.75,-.45,.17),(-.1,-.55,.15),(-.85,.5,.17)): K.disc(P,'leaf','#4f8a4a',(PX+x,.135,PZ+z),r,flat=True,seg=11)
for x,z in ((-.6,-.3),(.75,-.45)):
    for i in range(7): a=6.283*i/7; P.poly('leaf','#f0a0c0',[(PX+x,.15,PZ+z),(PX+x+.10*math.cos(a-.3),.21,PZ+z+.10*math.sin(a-.3)),(PX+x+.13*math.cos(a),.28,PZ+z+.13*math.sin(a)),(PX+x+.10*math.cos(a+.3),.21,PZ+z+.10*math.sin(a+.3))],n=(0,1,0))
for x,z,a in ((.35,.05,.6),(-.35,.35,2.4)):
    T=turn((PX+x,.12,PZ+z),a); K.egg(P,'paint','#5a6a3a',T(0,.05,0),(.15,.085,.19),a,'pondrim',10,6); K.egg(P,'paint','#8a9a5a',T(0,.07,.22),(.045,.04,.06),a,'pondrim',7,5)
# two nagas for a railing, and the black canal behind them
P.box('plaster','#e6dcc8',(19.0,.16,4.98),(9.9,.32,.30),surf='naga')
for q in (-1,1):
    pt=[(19.0+q*(4.75-4.2*i/14),.54+.13*math.sin(i*1.5),4.98) for i in range(15)]+[(19.0+q*.30,.95,4.98),(19.0+q*.26,1.22,4.92),(19.0+q*.24,1.30,4.70),(19.0+q*.24,1.22,4.52)]; C=K.tube(P,'glass','#2f8a62',pt,[.05,.10]+[.135]*13+[.13,.13,.12,.07],'naga',12,4)
    for i,a in enumerate(C[4:58:2]): P.box('paint','#c79a2e',(a[0],a[1]+.15,a[2]),(.09,.10,.04),pitch=.0,surf='naga') # the crest
    h=C[-5]
    for i in range(5): t=-.9+.45*i; P.rod('paint','#c79a2e',(h[0],h[1]-.05,4.95),(h[0]+.36*math.sin(t),h[1]+.40*math.cos(t),5.04),.036,6,surf='naga')
    for e in (-1,1): K.egg(P,'paint','#f4ead0',(h[0]+e*.09,h[1]+.05,4.66),(.03,.035,.03),0,'naga',7,5)
for (x,y,z,c) in ((17.35,3.3,-5.2,'#c8842a'),(20.55,3.3,-5.2,'#c8842a'),(17.6,2.55,4.7,'#c03a2a'),(21.0,2.55,4.7,'#b03a6a')): 
    K.lantern(P,x,y,z,c,'lantern'); light((x,y-.2,z+(.3 if z<0 else -.3)),30,(1,.62,.28),.2)
    if z>0: P.rod('wood','#5a2a20',(x,0,z+.12),(x,3.0,z+.12),.04,8,surf='misc'); P.rod('wood','#5a2a20',(x,2.95,z+.12),(x,2.85,z-.05),.025,6,surf='misc'); P.cable((x,2.88,z),(x,2.6,z),.0,.008,1)
    else: P.cable((x,4.25,z-.3),(x,3.36,z),.0,.008,1)
light((22.2,2.95,1.6),70,(1,.72,.36),.3); light((21.9,2.6,-2.4),42,(1,.70,.4),.3); light((18.95,2.4,-7.0),60,(1,.62,.28),.6); light((15.6,2.9,-1.6),60,(1,.75,.45),.4); light((18.95,1.6,-4.0),26,(1,.7,.4),.4)
# the golden chedi behind it, seen from the whole lane
P.far=False; K.lathe(P,'paint','#c99a35',(30.5,0,1.2),[(3.6,0),(3.6,.7),(3.2,.7001),(3.2,1.4),(2.8,1.4001),(2.8,2.1),(2.45,2.1001),(2.6,2.7),(2.3,4.0),(1.75,5.4),(1.2,6.3),(1.2,6.9),(.95,6.9001),(.8,7.6),(.66,8.2),(.52,8.8),(.38,9.6),(.24,10.6),(.10,12.0),(.02,13.4)],None,20); light((26.4,1.6,1.6),150,(1,.74,.36),.5); light((29.5,1.2,-4.2),110,(1,.74,.36),.5); light((26.8,5.0,-1.6),90,(1,.74,.36),.5)
# ---------- the crossing: shops down both sides, a hump bridge, a swinging barrier at each end ----------
P.box('pave','#a39c94',(-23.55,-.45,-15.0),(1.1,1.0,38.9),surf='ground'); P.box('conc','#a9a49a',(-23.02,-.0,-15.0),(.12,.12,38.9)); P.box('conc','#8f8a80',(-24.5,-1.2,4.62),(3.2,2.4,.4),surf='misc')
def shop(o,w,h,yaw,op,surf,tint,tex='plaster',trim='#e8dcc0',depth=6,**k): return P.facade(tex,tint,o,w,h,yaw,op,depth,surf,trim=trim,**k)
up=lambda v,n,w,g,s=1.25,**k:[(.7+i*(w-1.4-s)/max(1,n-1),v,s,1.5,'win',dict(glass=g[i%len(g)],**k)) for i in range(n)]
LIT=['#8a5a2a','#26323c','#4a3a55']; E2=math.pi/2
# the barber, on the corner by the canal
W=shop((-24,.05,4.2),6.2,8.8,E2,[(.4,.5,3.5,2.3,'win',dict(glass='#b9d8d8',trim='#f0eadc')),(4.4,.05,1.2,2.4,'door',dict(col='#2f6b7a',trim='#f0eadc'))]+up(4.2,3,6.2,LIT)+up(6.6,3,6.2,LIT[::-1]),'barber','#7fae9f'); lit(W,.5,.6,3.3,2.1,'#a8b8a8','barber.window'); P.awning(W,.2,3.35,5.8,1.2,['#d1473c','#efe9dc','#3f7fb0','#efe9dc'],'awning',drop=.35)
c=W(4.15,1.75,.16); P.cyl('neon','#c8ccd0',tuple(c),.10,.95,surf='swirl',seg=12)
for i in range(9): a=c[1]-.44+i*.11; K.ring(P,'neon',['#c0302a','#2a50b0'][i%2],(c[0],a,c[2]),.095,.02,'swirl',seg=12,sides=5)
for y in (-.53,.53): P.cyl('metal','#8a8e94',(c[0],c[1]+y,c[2]),.13,.10,surf='swirl',seg=12)
for u in (.95,2.1,3.25): # mirrors, bottles and chairs in the window
    P.box('paint','#c79a2e',tuple(W(u,1.95,-.075)),(.78,1.02,.02),E2); P.box('neon','#5f7f88',tuple(W(u,1.95,-.06)),(.66,.9,.02),E2); P.box('paint',['#d1473c','#d1473c','#3f7fb0'][int(u)%3],tuple(W(u,1.05,-.05)),(.5,.62,.05),E2); P.box('metal','#8a8e94',tuple(W(u,.70,-.05)),(.62,.09,.05),E2)
K.shelf(P,W,.55,1.36,3.2,1,R2)
K.balcony(P,W,2.3,4.05,1.8,'balcony',.8,yaw=E2); light((-22.7,2.1,2.6),95,(.8,1,.95),.6)
P.put('potted_plant_04',(-23.6,.05,-1.5),.4,1.4,ratio=.4,surf='plant'); P.put('plastic_monobloc_chair_01',(-23.5,.05,1.0),E2,1,ratio=.3,surf='chair')
# the tyre shop: an open room, so a ball can go in and rattle about
W=shop((-24,3.1,-2.2),7.0,5.0,E2,up(1.0,3,7.0,LIT[1:]+LIT[:1])+up(3.0,3,7.0,LIT),'garage','#a99a86','damaged',side=False)
for z in (-2.35,-9.05): P.box('damaged','#b8ab94',(-25.4,1.55,z),(2.8,3.1,.3),surf='garage')
P.box('damaged','#c2b69e',(-26.9,1.55,-5.7),(.3,3.1,7.0),surf='garage'); P.box('conc','#6a655c',(-25.4,3.05,-5.7),(2.8,.12,6.6),surf='garage'); P.box('floor','#7a736a',(-25.4,-.42,-5.7),(3.0,.94,6.8),surf='ground')
P.box('rust','#c23b3b',(-23.9,3.28,-5.7),(.3,.5,6.9),surf='garage'); P.box('shutter','#6a7f8c',(-24.05,2.86,-5.7),(.08,.34,6.4),surf='garage')
for i,(y,z) in enumerate(((2.05,-3.6),(2.05,-4.45),(1.25,-4.0),(2.05,-7.4),(1.3,-7.85))): K.tyre(P,(-26.62,y,z),'hung','z',E2,.36)
K.tyres(P,-23.35,.05,-3.1,'tyres',4,True); K.tyres(P,-23.4,.05,-8.6,'hung',2,False); K.tyres(P,-25.9,.05,-8.4,'hung',5,False)
P.box('paint','#c0302a',(-26.35,.55,-5.6),(.6,1.0,1.1),surf='toolbox')
for i in range(4): P.box('metal','#c9ccd0',(-26.03,.26+.24*i,-5.6),(.03,.03,.8),surf='toolbox')
P.prop('bike',(-24.9,.05,-6.6),.5,1.0,surf='bike'); P.cable((-25.2,3.0,-5.7),(-25.2,2.45,-5.7),0,.01,1); P.cyl('neon','#ffd9a0',(-25.2,2.38,-5.7),.07,.12,seg=8); light((-25.1,2.2,-5.7),38,(1,.86,.62),.15) # a lamp by your head must be weak: the game also shines it on people
for z in (-3.9,-7.6): P.box('neon','#c8d8d8',(-25.9,2.92,z),(1.5,.05,.08)); light((-25.7,2.75,z),150,(.92,1,.92),.4)
# karaoke, all pink
W=shop((-24,.05,-9.2),6.2,10.4,E2,[(.5,.05,1.4,2.5,'door',dict(col='#5a2a6b',trim='#ff9ad0')),(2.4,.0,3.3,2.9,'shutter',dict(col='#7d5a8a'))]+up(4.4,3,6.2,['#7a3060','#4a2a6a'])+up(7.2,3,6.2,['#26323c','#7a3060']),'karaoke','#8a5a94'); P.dyn.append(dict(kind='neon',name='n_karaoke',o=list(W(.7,3.1,.10)),w=4.8,h=1.0,yaw=E2,d=0)); light((-22.9,2.9,-12.2),110,(1,.25,.75),.6)
P.box('metal','#2b2c30',tuple(W(3.1,3.6,.05)),(4.9,1.06,.08),E2,surf='karaoke'); P.put('exterior_aircon_unit',tuple(W(5.6,3.4,.18)),E2,.8,obj='exterior_aircon_unit_rusted',ratio=.2,surf='ac',exact=True,center=(0,0,0),solid='box')
# east side: the blank end wall of the noodle shop gets a giant catfish going for a takraw hoop, then the green shophouse
P.dyn.append(dict(kind='decal',name='catfish',o=[-15.0,.35,-12.2],w=6.6,h=4.4,yaw=-E2,d=0)); P.solid('catfish',(-15.004,2.55,-8.9),(.012,2.2,3.3))
K.basket(P,-15.62,3.05,-6.55,'hoop',arm=(-15.0,2.75,-6.55)); light((-16.6,4.6,-9.0),120,(1,.86,.62),.3); P.box('metal','#3a3f45',(-15.5,5.0,-9.0),(1.0,.05,.05)); P.box('neon','#c8a878',(-15.95,4.95,-9.0),(.3,.05,.5)); light((-15.9,4.7,-7.0),40,(1,.86,.62),.3)
W=shop((-15.0,.0,-19.0),6.6,9.2,-E2,[(.5,.05,3.6,2.9,'shutter',dict(col='#b0703a')),(4.7,.05,1.2,2.4,'door',dict(col='#8c5a2f'))]+up(4.2,3,6.6,LIT)+up(6.8,3,6.6,LIT[::-1]),'green','#7d9a6a'); P.awning(W,.3,3.5,4.0,1.0,['#d98a2f','#e8dcc0'],'awning',drop=.35); K.balcony(P,W,1.0,4.0,2.0,'balcony',.75,yaw=-E2,rail='#3f5a4a')
K.jar(P,-15.45,-.06,-13.1,'jar',.85,'#4a3a2a'); K.jar(P,-15.5,-.06,-12.5,'jar',.6)
K.laundry(P,(-24,6.0,-3.4),(-15,5.6,-6.2),'washing',['#e8e2d6','#3f7fb0','#d97fae','#e0b33a','#e8e2d6','#d1473c','#4f9a5a','#e8e2d6'],.35)
# both ends: striped barriers, and an arm in the middle that swings open for the tuk-tuk (world.js moves it)
for z,q in ((-14.95,-1),(13.75,1)):
    for x in (-22.3,-20.75): K.barrier(P,x,-.06,z,0,'gatepost',1.4)
    K.barrier(P,-15.55,-.06,z,0,'gatepost',.9); P.box('paint','#e0b33a',(-16.35,.5,z),(.3,1.12,.3),surf='gatepost'); P.dyn.append(dict(kind='arm',pos=[-16.35,1.0,z],l=3.55,out=q)); light((-16.4,1.9,z-q*.9),46,(1,.55,.2),.2); P.cyl('neon','#ff8a2a',(-16.35,1.14,z),.09,.16,seg=10,surf='gatepost')
for (x,y,z) in ((-23.3,5.1,-9.1),(-23.3,5.1,-20)): # street lamps
    P.cyl('metal','#3a3f45',(x,y/2,z),.055,y,surf='lamp',seg=8); P.rod('metal','#3a3f45',(x,y-.05,z),(x+1.3,y+.15,z),.04,surf='lamp'); P.box('metal','#3a3f45',(x+1.45,y+.13,z),(.55,.08,.22),surf='lamp'); P.box('neon','#c8a878',(x+1.45,y+.08,z),(.45,.03,.16),surf='lamp.bulb'); light((x+1.45,y-.05,z),300,(1,.80,.55),.18)
# beyond the barriers: nobody goes there, but you can see it
P.of=None
for o,w,h,yaw,t,n in (((-24,0,-15.6),6.6,8.4,E2,'#8f8468',3),((-24,0,-22.4),7.4,11.5,E2,'#6f7a8a',3),((-15,0,-26.4),7.2,10.8,-E2,'#9a6f5a',3),((-15,0,-33.2),6.6,7.6,-E2,'#6a7a6a',3),((-24,0,20.6),7.0,7.4,E2,'#8a7a5a',3),((-24,0,28),7.2,9.8,E2,'#7a6a86',3)):
    shop(o,w,h,yaw,side=abs(o[2]-20.6)<.1 or abs(o[2]+33.2)<.1,surf=None,tint=t,op=[(.5,.05,w-1.0,2.8,'shutter',dict(col=R2.choice(['#5f7f8c','#8a6a4a','#6a7a5a'])))]+[q for v in (4.0,6.4,8.8) if v+1.9<h for q in up(v,n,w,R2.sample(LIT+['#26323c'],4))])
for z,f in ((-34.6,'+z'),(34.6,'-z')): # the street goes on through a dark passage under a building
    s1=1 if z<0 else -1
    for x,w in ((-23.6,3.2),(-14.6,3.6)): P.box('damaged','#6a6472',(x,2.0,z),(w,4.2,2.6),faces=f+'+x-x',)
    P.box('damaged','#7a7280',(-19.2,8.2,z),(12.8,8.4,2.6),faces=f+'-y'); P.box('matte','#050508',(-19.2,2.0,z-s1*1.2),(6,4.2,.1),faces=f)
    for i in range(5):
        for j in range(2):
            if R2.random()<.7: P.box('neon',R2.choice(['#6a4a20','#3a4654','#6a3a4a','#8a5a24']),(-23.8+i*2.3,6.2+j*2.7,z+s1*1.32),(1.2,1.4,.04))
P.box('conc','#8a857c',(-14.4,-.4,-24),(1.2,.8,23.4)); 
# the bridge walls follow the hump, with a lotus bud on every post
for x in (-23.1,-14.95):
    n=7; z0=(4.4 if x<-20 else 5.2); zs=[z0+(12.9-z0)*i/n for i in range(n+1)]
    for a,b in zip(zs,zs[1:]):
        ya,yb=Y(a),Y(b); p=-math.atan2(yb-ya,b-a); L=math.hypot(b-a,yb-ya); m=((ya+yb)/2,(a+b)/2); P.box('plaster','#d8cfbc',(x,m[0]+.78,m[1]),(.24,.12,L),pitch=p,surf='parapet'); P.box('plaster','#c4bba8',(x,m[0]+.10,m[1]),(.2,.34,L),pitch=p,surf='parapet')
        for t in (.25,.5,.75): P.cyl('plaster','#d8cfbc',(x,Y(a+(b-a)*t)+.48,a+(b-a)*t),.05,.52,surf='parapet',seg=7)
    for z in zs: P.box('plaster','#d8cfbc',(x,Y(z)+.36,z),(.3,1.1,.3),surf='parapet'); K.lathe(P,'plaster','#e0d6c2',(x,Y(z)+.91,z),[(.12,0),(.16,.08),(.11,.2),(.01,.32)],'parapet',9)
for z in (4.4,8.5): P.rod('metal','#3a3f45',(-23.1,Y(z)+.9,z),(-23.1,Y(z)+2.6,z),.035,8,surf='lamp'); K.lantern(P,-23.1,Y(z)+2.75,z,'#c8a050','lantern'); light((-22.7,Y(z)+2.5,z),60,(1,.75,.42),.2)
# ---------- more for the lane: upper floors, washing, the fruit boat ----------
W=turn((-1.4,0,-5.4),0); K.balcony(P,W,4.55,4.02,1.55,'balcony',.9); K.laundry(P,(-7.7,6.35,-4.75),(-1.7,6.35,-4.75),'washing',['#e8e2d6','#d1473c','#e8e2d6','#3f7fb0','#e0b33a','#4f9a5a','#d97fae'],.1,.6)
for x in (-7.7,-1.7): P.rod('metal','#6a6e74',(x,6.35,-5.4),(x,6.35,-4.7),.02,6)
K.dish(P,(8.6,5.3,-4.85),'dish',-.35,.46); P.rod('metal','#4a4e54',(8.6,5.0,-5.4),(8.65,4.95,-5.05),.03,6,surf='dish')
for x,z in ((-5.4,-7.5),(9.5,-7.2)): 
    h=9.8 if x<0 else 8.6
    K.lathe(P,'metal','#b8c0c6',(x,h+.7,z),[(.65,0),(.68,.1),(.68,1.5),(.5,1.75),(.1,1.85)],None,16)
    for a in range(4): P.rod('metal','#4a4e54',(x+.5*math.cos(a*1.57+.78),h,z+.5*math.sin(a*1.57+.78)),(x+.5*math.cos(a*1.57+.78),h+.72,z+.5*math.sin(a*1.57+.78)),.04,6)
# a sampan tied up under the ledge, selling fruit off its deck
SX,SZ=5.6,6.15; T=lambda x,y,z:(SX+x,-1.62+y,SZ+z)
for i in range(8):
    a,b=-2.3+4.6*i/8,-2.3+4.6*(i+1)/8; g=lambda x:(.52*(1-(abs(x)/2.35)**3)+.02,.18+.34*(abs(x)/2.3)**2.2); (wa,ha),(wb,hb)=g(a),g(b)
    P.of='sampan'
    for q in (-1,1): 
        f=[T(a,ha+.22,q*wa),T(b,hb+.22,q*wb),T(b,hb-.14,q*wb*.6),T(a,ha-.14,q*wa*.6)]; P.poly('wood','#8a5a3a',f if q<0 else f[::-1]); P.poly('wood','#6a4630',f[::-1] if q<0 else f)
    P.poly('wood','#7a5238',[T(a,ha-.10,wa*.62),T(b,hb-.10,wb*.62),T(b,hb-.10,-wb*.62),T(a,ha-.10,-wa*.62)],n=(0,1,0)); P.of=None
for i,(x,c) in enumerate(((-1.3,'#e0b33a'),(-.75,'#7aa03a'),(.75,'#d1473c'),(1.3,'#e08a2f'))):
    P.box('wood','#a07a50',T(x,.26,0),(.46,.16,.7),surf='sampan')
    for k in range(9): K.egg(P,'paint',c,T(x-.14+.14*(k%3),.38,-.22+.21*(k//3)),(.075,.07,.075),0,None,6,4)
P.rod('wood','#5a4030',T(0,.1,0),T(0,2.35,0),.025,6,surf='sampan'); K.lathe(P,'matte','#d97fae',T(0,1.95,0),[(1.15,0),(.75,.22),(.35,.36),(.03,.42)],'sampan.parasol',12); K.lantern(P,SX+.5,-.05,SZ,'#c8842a','lantern',.7); P.cable((SX+.5,.42,SZ),(SX+.5,-.02,SZ),0,.006,1); light((SX+.35,-.35,SZ),30,(1,.7,.35),.15)
P.cable((SX-2.2,-1.0,SZ),(SX-2.4,.1,5.1),.1,.014,4)
# ---------- across the canal ----------
P.far=False
def bank(x,w,h,c,i,near=1):
    P.far=not near; bank_(x,w,h,c,i,near); P.far=False
def bank_(x,w,h,c,i,near):
    """one stilt house on the far bank, with its own porch, door, roof and clutter"""
    P.box('corr' if i%2 else 'wood',c,(x+w/2,-.4+h/2,15.2),(w,h,4.6),faces='-z+x-x',surf='far'); P.box('wcorr','#6f6a64',(x+w/2,-.35+h,14.9),(w+.7,.12,5.8),pitch=-.08,surf='far')
    P.box('wood','#6b5138',(x+w/2,-.45,12.2),(w+.5,.10,1.6),surf='far')
    for k in range(4): P.cyl('wood','#4a3a2c',(x+.4+k*(w-.8)/3,-1.6,11.6),.08,2.4,seg=6)
    if not near: P.poly('neon','#7a4a1e',[(x+2.3,1.0,12.885),(x+1,1.0,12.885),(x+1,2.2,12.885),(x+2.3,2.2,12.885)],n=(0,0,-1)); return
    d=x+(.9 if i%2 else w-1.7); P.box('wood',['#3f6b52','#7a2f3a','#2f5a7a'][i%3],(d,.65,12.87),(.95,2.1,.05)); P.box('wood','#2c2018',(d,1.75,12.85),(1.15,.1,.09)) # door
    for k in range(2):
        u=x+(2.3 if i%2 else .5)+k*(w-4.6)*.9; ww=1.0+.3*((i+k)%2); c2=R2.choice(['#a86a2a','#8a5a24','#3a5a6a','#a05a2a']); P.poly('neon',c2,[(u+ww,.95,12.885),(u,.95,12.885),(u,2.1,12.885),(u+ww,2.1,12.885)],n=(0,0,-1)); P.box('wood','#3a2c20',(u+ww/2,1.52,12.87),(.05,1.15,.04)); P.box('wood','#3a2c20',(u+ww/2,.90,12.84),(ww+.2,.08,.12)); P.box('wood','#3a2c20',(u+ww/2,2.14,12.84),(ww+.2,.08,.12))
        if (i+k)%2: P.box('matte',R2.choice(['#a85a4a','#5a7a6a','#8a7a4a']),(u+ww*.25,1.55,12.875),(ww*.45,1.1,.012))
    # a lean-to over the porch on thin posts
    P.box('wcorr','#8a6f5a',(x+w/2,2.75,12.25),(w+.2,.06,1.5),pitch=.16,surf='far')
    for k in (.25,w-.25): P.cyl('wood','#4a3a2c',(x+k,1.1,11.65),.05,3.05,seg=6)
    if h>5: # an upstairs with shutters
        for k in range(2): u=x+1.1+k*(w-3.4); P.poly('neon',R2.choice(['#8a5a24','#2a2018','#4a3a5a']),[(u+1.1,3.6,12.885),(u,3.6,12.885),(u,4.7,12.885),(u+1.1,4.7,12.885)],n=(0,0,-1)); [P.box('wood','#5a6a5a',(u+q,4.15,12.84),(.5,1.15,.04)) for q in (-.28,1.38)]
    z=11.75; f=[lambda u:K.jar(P,u,-.40,z+.35,None,.8),lambda u:K.pot(P,u,-.40,z+.4,R2,None,1.2),lambda u:P.cyl('paint','#c0392b',(u,-.18,z+.35),.13,.44,seg=9,r2=.17),lambda u:K.pot(P,u,-.40,z+.4,R2,None,.9,'#3f5a6a'),lambda u:K.jar(P,u,-.40,z+.4,None,.6,'#4a3a2a')]
    for k in range(4): R2.choice(f)(x+.7+k*(w-1.4)/3)
    for k in range(int(w/1.3)): K.tyre(P,(x+.6+k*1.3,-.62,11.33),None,'z',0,.27)
    K.laundry(P,(x+.3,2.2,11.6),(x+w-.3,2.2,11.6),'washing',[R2.choice(['#e8e2d6','#d1473c','#3f7fb0','#e0b33a','#4f9a5a','#d97fae']) for _ in range(5)],.08,.55) if i%2==0 else None
    light((x+w/2,2.1,11.5),90,(1,.70,.38),.3); K.lantern(P,x+(w-.5 if i%2 else .5),2.25,11.75,R2.choice(['#c8842a','#c03a2a']),None,.8)
for i,(x,w,h,c) in enumerate(((-14.6,4.4,5.2,'#5a7a72'),(-9.8,6.6,6.4,'#8a5a42'),(-2.4,6.4,4.8,'#6a6f86'),(4.8,6.4,6.8,'#7f8a5a'),(11.9,6.9,5.4,'#8a4a4a'),(19.3,6.4,6.2,'#5a6a7a'),(26.2,7.0,5.0,'#7a6a52'))): bank(x,w,h,c,i)
for i,(x,w,h,c) in enumerate(((33.8,7,6.2,'#5a5a72'),(41.4,8,4.8,'#6a5a4a'),(-31.2,6.6,5.6,'#6a5a72'),(-38.4,6.8,6.4,'#5a6a5a'),(-46,7,5,'#7a5a4a'),(-54,7.4,6,'#5a5a6a'))): bank(x,w,h,c,i,0)
# two boats asleep against the far bank
P.prop('boat',(-7.2,-1.72,10.6),1.52,.9); P.prop('longtail',(9.5,-1.75,10.75),-1.60,.7)
# a net on a bamboo arm, and spirit houses, one at each end of the row
for x in (-10.05,18.95):
    P.cyl('conc','#d8d0c0',(x,-.1,11.8),.09,1.5,seg=8); P.box('paint','#e8e2d6',(x,.68,11.8),(.7,.07,.7)); P.box('paint','#c03a4a',(x,.93,11.86),(.42,.42,.36)); P.box('roof','#d8842e',(x,1.22,11.72),(.62,.05,.40),pitch=.6); P.box('roof','#d8842e',(x,1.22,12.02),(.62,.05,.40),pitch=-.6); P.box('neon','#ffb050',(x,.92,11.67),(.2,.26,.02)); P.rod('paint','#c79a2e',(x-.31,1.32,11.87),(x+.31,1.32,11.87),.03,6); light((x,.95,11.4),14,(1,.6,.25),.1)
# footbridge at the east end
for i in range(24): t=i/23; y=1.0+1.15*math.sin(math.pi*t); P.box('wood','#7a5a40',(12.4,y-.6,4.9+t*7.2),(1.7,.07,.30),surf='bridge')
for s in (-1,1): 
    for i in range(8):
        t0,t1=i/8,(i+1)/8; f=lambda t:(12.4+s*.85,1.35+1.15*math.sin(math.pi*t),4.9+t*7.2); p0,p1=f(t0),f(t1)
        P.rod('paint','#7a2f3a',p0,p1,.035,6); P.rod('paint','#7a2f3a',p0,(p0[0],p0[1]-.9,p0[2]),.022,5)
        dy,dz=p1[1]-p0[1],p1[2]-p0[2]; P.solid('bridge',(p0[0],(p0[1]+p1[1])/2,(p0[2]+p1[2])/2),(.035,.035,math.hypot(dy,dz)/2),0,-math.atan2(dy,dz))
for i in range(9): P.box('wood',['#8a6a48','#7a5a40'][i%2],(11.62+i*.195,1.62,11.72),(.17,1.75,.05),surf='fence')
for y in (1.1,2.15): P.box('wood','#5a4030',(12.4,y,11.67),(1.75,.10,.05),surf='fence')
for x in (11.5,13.3): P.box('wood','#5a4030',(x,1.5,11.72),(.14,2.3,.14),surf='fence')
P.box('paint','#e0b33a',(12.4,1.62,11.63),(.62,.42,.03),surf='fence'); K.lantern(P,11.5,3.0,11.5,'#c03a2a','lantern'); P.rod('wood','#5a4030',(11.5,2.6,11.72),(11.5,3.1,11.5),.02,6); light((11.9,2.75,11.0),40,(1,.6,.3),.15)
P.box('neon','#c8a878',(12.4,.05,4.92),(1.2,.03,.03)); light((12.4,1.5,8.4),24,(1,.72,.4),.4)
# ---------- the city ----------

P.far=True
for c,z in (((0,-.45,-65),(260,.6,95)),((-67,-.45,-6.6),(80,.6,23)),((75,-.45,-6.6),(100,.6,23)),((0,-.55,75.6),(260,.6,116)),((-66,-.55,15.5),(84,.6,5)),((-29,-.55,24),(12,.6,22))): P.box('conc','#2a2932',c,z,faces='+y+z-z+x-x')
for i in range(9): # the canal's own bank going off both ways, with a light on each house
    for s1 in (-1,1):
        x=(-33-i*8) if s1<0 else (40+i*8.4); h=R2.uniform(4,9); c=R2.choice(['#4a4450','#50485a','#4a5058','#5a4a44']); P.box('plaster',c,(x,h/2-.2,1.2),(7.4,h,7.2),faces='+x-x+z-z')
        for k in range(3):
            if R2.random()<.75: u=x-2.4+k*2.2; P.poly('neon',R2.choice(['#8a5a24','#5a6a74','#7a3a5a']),[(u,1.4,4.83),(u+1.2,1.4,4.83),(u+1.2,2.8,4.83),(u,2.8,4.83)],n=(0,0,1))
for i in range(70):
    x=R.uniform(-150,150); z=R.choice([-1,-1,1])*R.uniform(34,150); h=R.uniform(16,46)*(1+(abs(z)>80)*1.1); w,d=R.uniform(10,20),R.uniform(10,18)
    if abs(z)<46 and abs(x)<46: z=60 if z>0 else -58
    c=R.choice(['#2c3142','#343a4c','#3b3648','#2a3440','#403a44']); P.box('paint',c,(x,h/2-2,z),(w,h,d),faces='+x-x+z-z')
    nx,ny=int(w/2.4),int(h/3.2)
    for a in range(nx):
        for b in range(ny):
            if R.random()<.46: continue
            u=x-w/2+(a+.5)*w/nx; v=(b+.5)*h/ny-2; s=1 if z<0 else -1; zz=z+s*(d/2+.06); q=[(u-.62*s,v-.7,zz),(u+.62*s,v-.7,zz),(u+.62*s,v+.7,zz),(u-.62*s,v+.7,zz)]; P.poly('neon',R.choice(['#5a4422','#6a4a20','#3a4654','#4a3a1c','#2a3440']),q,n=(0,0,s))
    if h>50: P.box('neon','#c02a20',(x,h-1.4,z),(.7,.7,.7))
for x,w,h,c in ((-46,18,11,'#4a4a52'),(-34.6,8,13,'#5a4a4a'),(56,18,14,'#50484e'),(6,12,17,'#4a5058'),(-7,9,20,'#504a58')):
    P.box('plaster',c,(x,h/2-.5,-12 if abs(x)>20 else -24),(w,h,12),faces='+x-x+z'); 
    zf=-5.93 if abs(x)>20 else -17.93
    for a in range(int(w/2.2)):
        for b in range(int(h/3)):
            if R.random()<.5: u=x-w/2+1.1+a*2.2; P.poly('neon',R.choice(['#7a5426','#5a6a74','#6a3a4a']),[(u-.6,1.4+b*3,zf),(u+.6,1.4+b*3,zf),(u+.6,2.9+b*3,zf),(u-.6,2.9+b*3,zf)],n=(0,0,1))
# skytrain viaduct beyond the far bank
P.box('conc','#6a6a72',(0,11.0,27),(220,1.1,7.5)); P.box('conc','#7a7a82',(0,12.0,23.4),(220,1.1,.3)); 
for i in range(-6,7): P.cyl('conc','#5e5e66',(i*17+5,4.4,27),1.1,13,seg=12); P.box('neon','#8a6a3a',(i*17+8,12.3,23.2),(.3,.3,.1))
P.far=False
print('houses',sum(len(v['f']) for v in P.M.values()),{k:len(v['f']) for k,v in P.M.items() if len(v['f'])>3000})
P.budget(int(os.environ.get('LM','3072')))
if 'budget' in MODE: sys.exit()
O=P.objects()
for (p,e,c,r) in LI: l=bpy.data.lights.new('p','POINT'); l.energy=e*2.6; l.color=c; l.shadow_soft_size=r; o=bpy.data.objects.new('p',l); o.location=B3(p); bpy.context.scene.collection.objects.link(o)
az=math.radians(205); el=math.radians(32); tb=math.atan2(-math.sin(az),math.cos(az)); ub=(SUNU-.5)*2*math.pi; db=math.atan2(math.sin(ub),-math.cos(ub)); sun=(math.cos(el)*math.cos(az),math.sin(el),math.cos(el)*math.sin(az)); so=P.sky(HDR,db-tb,sun,(.35,(.62,.68,1)),clip=2,strength=.11)
if 'look' in MODE: P.look(PREV+'/b1.png',(-1.5,1.6,3.6),(-6,1.8,-6),fov=80); P.look(PREV+'/b2.png',(-7,1.7,-2.4),(6,1.2,3),fov=80)
if 'full' in MODE: P.bake(O,so,int(os.environ.get('LM','3072')),OUT+'/lm_bangkok.jpg',int(os.environ.get('SPP','96')),1,True); P.export(O,OUT+'/bangkok.json',dict(sun=sun,sunPower=.35,sunColor=[.62,.68,1],lights=[dict(p=list(p),e=e,c=list(c)) for p,e,c,r in LI if e>=40],seaY=-1.55,skyRange=.34))
elif 'col' in MODE: P.export_col(OUT+'/bangkok.json')
