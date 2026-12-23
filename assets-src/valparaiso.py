import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from place import *
from toys import *
A=sys.argv[sys.argv.index('--')+1:]; OUT,PREV,HDR,SUNU,ELEV=A[0],A[1],A[2],float(A[3]),float(A[4]); MODE=A[5] if len(A)>5 else 'full'
reset(); TILE.update(rubble=3.0,ashlar=2.6,slabs=2.4); P=Place('valparaiso',11); P.reach=(30,46,14.5); R=P.r
S=P.surface
S('ground','the ground','stone',risk=0); S('road','the street','asphalt',risk=1); S('yellow','the yellow house','tin',risk=1); S('mural','the mural','plaster',risk=1,at='above the mural'); S('blue','the blue house','tin',risk=1)
S('ochre','the ochre house','plaster',risk=1); S('stairs','the painted stairs','stone',risk=2); S('steps','the long steps down','stone',risk=3); S('ledge','the ledge','stone',risk=1); S('railing','the railing','metal',risk=3)
S('awning','the shop awning','cloth',risk=2); S('across','the wall across the street','plaster',risk=2,at='across the street'); S('shutter','the shutter across the street','tin',risk=2); S('lamp','the lamp post','metal',risk=3); S('pole','the power pole','wood',risk=3)
S('plant','the potted plant','cloth',risk=2); S('boombox','the boombox','plastic',risk=2); S('cat','the concrete cat','stone',risk=4); S('bench','the bench','wood',risk=1); S('trash','the trash can','metal',risk=2); S('car','the covered car','cloth',risk=2); S('chair','the plastic chair','plastic',risk=2); S('barrier','the road barrier','stone',risk=1)
S('alley','the alley between the roofs','stone',call=False,risk=4); S('roofs','the rooftops below','tin',call=False,risk=4); S('fence','the fence','metal',risk=2); S('misc','something','stone',call=False); S('box','the power box','metal',risk=3); S('ac','the A/C unit','metal',risk=3); S('quay','the quay','stone',call=False); S('crate','the crates','plastic',risk=1); S('door','the red door','wood',risk=2)

S('slide','the slide','metal',risk=2); S('kiosk','the snack stand','tin',risk=2); S('larder','the snack stand kitchen','wood',call=False,risk=4); S('sheet','the washing','cloth',risk=2); S('scope','the telescope','metal',risk=4); S('shipbell',"the ship's bell",'bell',risk=4); S('barrel','the rain barrel','metal',risk=2); S('bigball','the giant ball on the roof','plastic',risk=4); S('gas','the gas bottles','metal',risk=3); S('fish','the fish wall','plaster',risk=2,at='on the fish wall'); S('palm','the palm tree','wood',risk=3); S('seat','the bench on the landing','wood',risk=2)

P.tag('across.shutter','the red shutter across the street','slats'); P.tag('lamp.bulb','a streetlight bulb','glass'); P.tag('cat.head',"the concrete cat's head"); P.tag('bench.back','the back of the bench'); P.tag('boombox.speaker','a boombox speaker')

# ---------- the spot ----------
P.poly('floor','#b8b2a5',[(-9.3,0,7),(6.2,0,7),(6.2,0,-5.6),(-9.3,0,-5.6)]); P.poly('floor','#b8b2a5',[(6.2,0,7),(9,0,7),(9,0,-7),(6.2,0,-7)]); P.poly('cobble','#e9e2d6',[(-9.3,0,-5.6),(6.2,0,-5.6),(6.2,0,-7),(-9.3,0,-7)])
P.solid('ground',(-.15,-1,0),(9.15,1,7.0))
for x in (-6.2,-3.1,0,3.1): P.poly('matte','#4b4842',[(x-.011,.002,7),(x+.011,.002,7),(x+.011,.002,-5.6),(x-.011,.002,-5.6)])
for z in (-2.6,.6,3.8): P.poly('matte','#4b4842',[(-9.3,.002,z+.011),(9,.002,z+.011),(9,.002,z-.011),(-9.3,.002,z-.011)])
# west kerb and street
P.box('conc','#d9d4c8',(-9.42,-.07,0),(.26,.15,90),surf='ground'); P.box('paint','#e0b32c',(-9.42,.006,3.5),(.24,.004,5.6),faces='+y')
P.poly('asphalt','#ffffff',[(-15.6,-.15,45),(-9.5,-.15,45),(-9.5,-.15,-45),(-15.6,-.15,-45)]); P.solid('road',(-12.5,-1.15,0),(3.1,1,45))
for i in range(-14,15): P.box('paint','#e6e2d6',(-12.55,-.147,i*3.1),(.11,.004,1.5),faces='+y')
P.box('conc','#d9d4c8',(-15.72,-.07,0),(.26,.15,90)); P.poly('pave','#ffffff',[(-17.6,.0,45),(-15.6,.0,45),(-15.6,.0,-45),(-17.6,.0,-45)]); P.solid('ground',(-16.6,-1,0),(1.05,1,45))
P.poly('plaster','#f0dcb8',[(-9.3,-12.4,45),(-9.3,-12.4,7),(-9.3,0,7),(-9.3,0,45)]); P.box('conc','#d2ccc0',(-9.3,.30,26),(.3,.75,38),surf='misc')
P.poly('pave','#ffffff',[(-11.0+1.7,0,-7),(-9.3,0,-7),(-9.3,0,-45),(-9.3,0,-45)])

# yellow house: corrugated iron, shop shutter, awning
W=P.facade('corr','#e8b13a',(-9.3,0,-7),6.1,7.2,0,[(.55,.0,2.3,2.45,'shutter',dict(col='#3f7f83')),(3.75,.12,.98,2.2,'door',dict(col='#8c2f28',surf='door')),(.7,3.9,1.0,1.55,'win',dict(curtain='#d9d2bf')),(2.5,3.9,1.0,1.55,'win'),(4.3,3.9,1.0,1.55,'win',dict(curtain='#b9c7c9'))],9,'yellow',side=False)
P.box('plaster','#f1ead8',W(3.05,3.05,.06),(6.2,.20,.18),surf='yellow'); P.box('plaster','#f1ead8',W(3.05,7.15,.10),(6.35,.28,.34),surf='yellow'); P.awning(W,.35,3.0,2.75,1.15,['#d43d34','#f3ead8'],'awning')
for z in (-14,-24,-34): P.facade('corr' if z!=-24 else 'plaster',{-14:'#e8b13a',-24:'#c96f5a',-34:'#7fae9f'}[z],(-9.3,0,z-2),9 if z!=-14 else 8.75,{-14:7.2,-24:6.0,-34:8}[z],-math.pi/2,[(1.2,3.6,1,1.5,'win'),(4,3.6,1,1.5,'win',dict(curtain='#d9d2bf')),(6.6,3.6,1,1.5,'win'),(1.2,.9,1,1.5,'win'),(5,.1,1,2.2,'door',dict(col='#2f5f52'))],5,'misc') 
# mural house
W=P.facade('plaster','#efe3cf',(-3.2,0,-7),5.8,8.6,0,[(.6,5.5,1.05,1.6,'win',dict(trim='#355c7d')),(2.4,5.5,1.05,1.6,'win',dict(trim='#355c7d',curtain='#e2c9a6')),(4.2,5.5,1.05,1.6,'win',dict(trim='#355c7d'))],9,'mural',sidetex='plaster',sidetint='#d98c5f')
P.box('plaster','#355c7d',W(2.9,8.5,.12),(6.0,.30,.36),surf='mural'); P.box('plaster','#355c7d',W(2.9,5.02,.04),(5.8,.14,.10),surf='mural')
P.dyn.append(dict(kind='decal',name='mural',o=list(W(0,.0,.012)),w=5.8,h=4.94,yaw=0))
# painted stairs climbing north between the houses
cols=['#e4572e','#f2b134','#2a9d8f','#355c7d','#e07a9a','#f4e9d0']
P.stairs('conc','#d8d2c6',2.6,5.0,-7,0,20,.17,.32,-1,'stairs',risers=cols)
P.poly('floor','#b8b2a5',[(2.6,3.4,-13.4),(5,3.4,-13.4),(5,3.4,-17),(2.6,3.4,-17)]); P.solid('ground',(3.8,2.4,-15.2),(1.2,1,1.8)); 
W=P.facade('damaged','#ffffff',(2.6,3.4,-17),2.4,4.6,0,[],1.5,'misc',side=False); P.box('conc','#d8d2c6',(3.8,8.1,-16.85),(2.7,.22,.6),surf='misc')
for x in (3.1,4.5): P.box('damaged','#ffffff',(x,6.9+1.9,-16.9),(.34,1.8,.5),surf='misc')
P.box('conc','#d8d2c6',(3.8,9.8,-16.9),(2.0,.24,.62),surf='misc'); P.dyn.append(dict(kind='bell',pos=[3.8,9.45,-16.45]))
P.rod('paint','#2f4858',(2.72,.95,-7.1),(2.72,4.35,-13.4),.024,8); P.rod('paint','#2f4858',(4.88,.95,-7.1),(4.88,4.35,-13.4),.024,8)
for x in (2.72,4.88): P.solid('railing',(x,2.65,-10.25),(.026,.026,math.hypot(6.3,3.4)/2),0,math.atan2(3.4,6.3))
# blue house
W=P.facade('corr','#3f7fb0',(5.0,0,-7),5.4,6.3,0,[(.45,.12,.98,2.2,'door',dict(col='#e4b13c')),(1.95,.95,1.15,1.5,'win',dict(curtain='#efe7d6')),(.5,3.5,1.0,1.5,'win'),(2.2,3.5,1.0,1.5,'win',dict(curtain='#d3a99b'))],9,'blue',sidetint='#3f7fb0')
P.box('plaster','#f1ead8',W(2.7,2.95,.05),(5.4,.18,.16),surf='blue'); P.box('plaster','#f1ead8',W(2.7,6.25,.10),(5.6,.26,.34),surf='blue')
P.put('exterior_aircon_unit',(8.0,2.95,-6.78),0,.85,obj='exterior_aircon_unit_rusted',ratio=.25,surf='ac',exact=True,center=(0,0,0),solid='box'); P.put('power_box_01',(4.99-.0,1.35,-6.93),0,1,ratio=.12,surf='box',solid='box')
# ochre house on the east side, facing the street
W=P.facade('damaged','#ffffff',(9,0,-7.0),6.0,7.4,-math.pi/2,[(.8,3.9,1.0,1.6,'win',dict(trim='#7c4a35')),(2.6,3.9,1.0,1.6,'win',dict(trim='#7c4a35',curtain='#d9d2bf')),(4.4,3.9,1.0,1.6,'win',dict(trim='#7c4a35')),(3.9,.12,1.0,2.2,'door',dict(col='#355c7d',trim='#7c4a35')),(.7,1.0,1.2,1.4,'win',dict(trim='#7c4a35'))],5,'ochre')
P.box('conc','#cbb69a',tuple(W(3,7.3,.08)),(6.2,.26,.32),-math.pi/2,surf='ochre')
# east edge: block parapet and chain-link over the funicular cut
P.box('block','#ffffff',(9.1,.35,3.0),(.2,.7,8.0),surf='fence'); 
P.poly('chain','#aab0b3',[(9.1,.70,-1.0),(9.1,.70,7.0),(9.1,2.95,7.0),(9.1,2.95,-1.0)])
for z in (-.95,1.0,3.0,5.0,6.95): P.rod('chrome','#9aa1a4',(9.1,.6,z),(9.1,3.0,z),.03,8); P.solidcyl('fence',(9.1,1.8,z),.032,1.2)
for y in (.74,2.95): P.rod('chrome','#9aa1a4',(9.1,y,-.95),(9.1,y,6.95),.022,8)
P.solid('fence',(9.1,2.95,3.0),(.024,.024,3.95))
P.solid('fence',(9.1,1.8,2.9),(.02,1.15,3.9))
# the ledge, waxed black along its edge
P.box('floor','#e8e4da',(-.8,.22,2.6),(4.4,.44,.62),surf='ledge'); P.box('metal','#3a3836',(-.8,.425,2.905),(4.41,.05,.03)); P.box('matte','#26221f',(-.8,.4415,2.84),(3.6,.002,.10),faces='+y')
SEA=['#f4e9d0','#bfe0dc','#7fc3c8','#2a9d8f','#2a6f97','#355c7d','#2a6f97','#2a9d8f','#7fc3c8','#bfe0dc']
# railing over the drop, and the long steps to the water
P.rail([(-9.15,0,6.92),(1.0,0,6.92)],1.02,'railing',tint='#35636b'); P.cyl('paint','#35636b',(6.2,.51,6.92),.03,1.02,'railing',8); P.rail([(6.2,0,6.92),(6.2,0,5.9)],1.02,'railing',tint='#35636b',bars=.13)
P.stairs('conc','#cfc9bd',6.3,8.9,7,0,30,-.17,.32,1,'steps',risers=SEA); P.poly('floor','#fff',[(6.3,-5.1,18.4),(8.9,-5.1,18.4),(8.9,-5.1,16.6),(6.3,-5.1,16.6)]) if False else P.box('floor','#ffffff',(7.6,-5.35,17.6),(2.6,.5,2.0),surf='steps'); P.stairs('conc','#cfc9bd',6.3,8.9,18.6,-5.1,30,-.17,.32,1,'steps',risers=SEA[::-1])
P.box('damaged','#ffffff',(6.1,-5.2,17.8),(.4,12.0,21.6),surf='misc',faces='+x-x+z') if False else None
for x in (6.18,9.02):
    for z0,z1,y0 in ((7,16.6,0),(18.6,28.2,-5.1)):
        y1=y0-5.1; dz=z1-z0
        for sx,nx in ((x-.12,-1),(x+.12,1)):
            q=[(sx,y1-3,z1),(sx,y0-3,z0),(sx,y0+.42,z0),(sx,y1+.42,z1)]; q=q if nx>0 else q[::-1]; P.poly('damaged','#ffffff',q,n=(nx,0,0))
        P.box('conc','#d8d2c6',(x,(y0+y1)/2+.45,(z0+z1)/2),(.32,.10,math.hypot(dz,5.1)),pitch=.4884,surf='misc')
P.box('damaged','#ffffff',(9.1,-4.75,17.6),(.28,5.0,2.1),surf='fish'); P.box('conc','#d8d2c6',(9.1,-2.2,17.6),(.40,.12,2.2),surf='fish')
P.rod('paint','#c5473c',(7.6,.92,7.0),(7.6,-4.18,16.6),.027,8); P.rod('paint','#c5473c',(7.6,-4.18,18.6),(7.6,-9.28,28.2),.027,8)
for k in range(8): z=7.3+k*1.32; P.rod('paint','#c5473c',(7.6,.92-(z-7)*.531,z),(7.6,-.17*int((z-7)/.32)-.0,z),.022,6)
P.solid('railing',(7.6,-1.63,11.8),(.028,.028,5.43),0,.4884); P.solid('railing',(7.6,-6.73,23.4),(.028,.028,5.43),0,.4884)
# ---------- the mirador: a deck over the roofs, level with the square so that matches and scouts work on it ----------
MX0,MX1,MZ=-.6,6.0,13.4
P.box('wood','#ecc896',((MX0+MX1)/2,-.08,(6.95+MZ)/2),(MX1-MX0,.16,MZ-6.95),surf='ground')
P.rail([(MX0+.05,0,6.98),(MX0+.05,0,MZ-.06),(MX1-.05,0,MZ-.06),(MX1-.05,0,6.98)],1.02,'railing',tint='#35636b')
kiosk(P,(1.05,0,11.0),math.pi/2); slide(P,(5.25,0,9.3),math.pi); sheets(P,(-.32,0,7.25),(-.32,0,9.45)); telescope(P,(2.35,0,12.95)); bellframe(P,(3.7,0,13.02)); barrel(P,(5.5,0,8.2)); sphere(P,(.2,3.75,11.0),.42,['#e4572e','#f4e9d0','#2a9d8f','#f2b134'],'bigball')
P.cyl('metal','#55606a',(.2,2.98,11.0),.05,.75,'kiosk',10)

# rooftops below the railing
def roof(x0,x1,z0,z1,y0,y1,t,c,wall):
    P.poly(t,c,[(x0,y1,z1),(x1,y1,z1),(x1,y0,z0),(x0,y0,z0)]); P.poly('plaster',wall,[(x0,y1-5,z1),(x1,y1-5,z1),(x1,y1,z1),(x0,y1,z1)]); P.poly('plaster',wall,[(x1,y1-5,z1),(x1,y1-5,z0),(x1,y0,z0),(x1,y1,z1)]); P.poly('plaster',wall,[(x0,y0-5,z0),(x0,y1-5,z1),(x0,y1,z1),(x0,y0,z0)])
    a=math.atan2(y0-y1,z1-z0); P.solid('roofs',((x0+x1)/2,(y0+y1)/2-.03,(z0+z1)/2),((x1-x0)/2,.03,math.hypot(z1-z0,y0-y1)/2),0,a)
roof(-9.1,-3.8,7.2,13.2,-2.2,-3.6,'wcorr','#c9beb0','#5a9a9b'); roof(-3.8,1.4,7.2,12.6,-1.7,-3.3,'roof','#ffffff','#e3a24a'); roof(1.4,6.05,7.2,13.6,-2.5,-3.7,'wcorr','#a8553f','#d9cdb8')
roof(-9.1,-2.6,14.6,20.6,-5.2,-6.6,'roof','#ffffff','#c96f5a'); roof(-2.6,3.35,14.8,21.4,-5.0,-6.9,'wcorr','#b9b3a6','#7aa07f'); roof(3.35,6.05,18.7,22.4,-6.0,-7.0,'roof','#ffffff','#7aa07f'); roof(-9.1,0,22.6,28.2,-7.6,-8.8,'wcorr','#8fa3a8','#e8b13a'); roof(0,6.05,22.8,28.2,-7.4,-8.9,'roof','#ffffff','#5b7fa8')
for (x,y,z) in ((-6,-2.6,9),(2.6,-2.7,9.6),(-1.5,-5.6,17)): P.cyl('plastic','#2d3f55',(x,y+.45,z),.55,1.1,seg=18)
P.box('conc','#bdb4a6',(-2,-4.4,13.9),(14.4,1.4,1.2)); P.solid('alley',(-1.6,-8.6,22.0),(7.7,1.2,.9)) # the bottom of the dark gap between the roofs, too deep to see
# quay
P.box('cobble','#d6d0c4',(-1,-10.45,32.2),(52,.5,7.6),surf='quay'); P.box('conc','#bfb8aa',(-1,-10.9,36.1),(52,1.6,.6)); 
for x in range(-20,24,6): P.cyl('paint','#2b2e33',(x,-9.95,35.6),.16,.5)
# far shore road under the ochre block / funicular bed
P.poly('conc','#b9b2a4',[(11.6,-10.2,30),(15.2,-10.2,30),(15.2,8.3,-25.5),(11.6,8.3,-25.5)]); 
for x in (12.5,14.3): P.rod('metal','#7d6a58',(x,-10.0,30),(x,8.5,-25.5),.05,6)
for i in range(46): t=i/45; P.box('wood','#8a7a68',(13.4,-10.12+18.5*t,30-55.5*t),(2.5,.10,.22),pitch=.3217)
P.poly('leaf','#66744a',[(9.2,-.2,7),(11.6,-2.4,7),(11.6,2.4,-7),(9.2,-.2,-7)]); P.poly('leaf','#5c6b43',[(9.2,-10,30),(11.6,-10.2,30),(11.6,-2.4,7),(9.2,-.2,7)])

# ---------- across the street (faces east) ----------
def across(z,w,h,tex,tint,op,surf='across',trim='#efe7d6'):
    W=P.facade(tex,tint,(-17.6,0,z),w,h,math.pi/2,op,8,surf,trim=trim); P.box('plaster',trim,tuple(W(w/2,h-.08,.1)),(w+.1,.26,.32),math.pi/2,surf=surf); return W
W=across(5.2,7.4,6.6,'plaster','#d7683f',[(.5,0,2.9,2.7,'shutter',dict(col='#8d979b',surf='shutter')),(4.2,.0,2.6,2.7,'shutter',dict(col='#5d7d63',surf='shutter')),(.8,3.9,1.1,1.6,'win'),(3.0,3.9,1.1,1.6,'win',dict(curtain='#efe7d6')),(5.2,3.9,1.1,1.6,'win')])
P.dyn+= [dict(kind='decal',name='tagA',o=[-17.595+.0,.55,5.0-.55],w=2.7,h=1.7,yaw=math.pi/2,d=-.08),dict(kind='decal',name='throwup',o=[-17.59,.5,-1.75-.6],w=4.2,h=2.0,yaw=math.pi/2,d=.02)]
across(-2.2,7.6,8.4,'corr','#5fa392',[(.8,4.6,1.1,1.6,'win'),(3.2,4.6,1.1,1.6,'win'),(5.6,4.6,1.1,1.6,'win',dict(curtain='#efe7d6')),(5.9,.1,1,2.2,'door',dict(col='#c5473c'))])
across(-9.8,8,6.8,'brick','#ffffff',[(.8,3.9,1.1,1.6,'win'),(3.2,3.9,1.1,1.6,'win'),(5.6,3.9,1.1,1.6,'win'),(1,.9,1.2,1.5,'win'),(4,.1,1,2.2,'door')]); across(-17.8,9,8,'plaster','#c7a0ae',[(1,4,1.1,1.6,'win'),(4,4,1.1,1.6,'win'),(7,4,1.1,1.6,'win'),(1,.9,1.2,1.5,'win'),(4,.9,1.2,1.5,'win')]); across(-26.8,16,7,'corr','#c9853a',[(1+3*i,3.8,1.1,1.6,'win') for i in range(5)])
across(12.6,7.4,7.8,'damaged','#ffffff',[(.8,4.4,1.1,1.6,'win'),(3.2,4.4,1.1,1.6,'win'),(5.4,4.4,1.1,1.6,'win'),(.8,0,2.4,2.6,'shutter',dict(col='#b6463a')),(5,.1,1,2.2,'door')]); across(21,8.4,6.2,'corr','#8a5a83',[(1+2.6*i,3.6,1.1,1.6,'win') for i in range(3)]+[(.9,0,2.7,2.6,'shutter',dict(col='#5d8d86',surf='shutter')),(4.3,.1,1,2.2,'door',dict(col='#e4b13c')),(6.2,.9,1.3,1.4,'win')]); across(30,9,7.6,'plaster','#e0c06a',[(1+2.6*i,3.9,1.1,1.6,'win') for i in range(3)]+[(1.6,0,2.6,2.6,'shutter',dict(col='#b6463a',surf='shutter')),(5.2,.1,1,2.2,'door',dict(col='#355c7d')),(7.1,.9,1.2,1.4,'win')]); across(44,14,6.6,'plaster','#6e9db0',[(1+3*i,3.9,1.1,1.6,'win') for i in range(4)]+[(6.2,.9,1.2,1.4,'win'),(8.2,.1,1,2.2,'door',dict(col='#c5473c')),(10.2,0,2.8,2.6,'shutter',dict(col='#8d979b',surf='shutter'))])

P.poly('conc','#b0a898',[(-9.3,-12.4,47),(-9.3,-12.4,36.3),(-9.3,0,36.3),(-9.3,0,47)][::-1],n=(1,0,0)); P.poly('conc','#b0a898',[(-27,-12.4,47),(-9.3,-12.4,47),(-9.3,4,47),(-27,4,47)],n=(0,0,1))

# ---------- dressing ----------
P.put('painted_wooden_bench',(-5.6,0,5.6),math.pi,1,ratio=.5,surf='bench',bits=dict(back=lambda p,c:p[1]>.72)); P.col.append(dict(t='cup',s='trash',c=[1.33,.40,-6.02],r=.235,h=.40)); P.put('metal_trash_can',(1.75,0,-6.2),.4,.9,obj=['metal_trash_can_rust'],ratio=.35,center=(0,0,0),surf='trash',solid='rest')
P.put('plastic_monobloc_chair_01',(-3.9,0,-6.15),-.45,1,ratio=.35,surf='chair'); P.put('plastic_monobloc_chair_01',(-5.0,0,-5.9),.5,1,ratio=.35,surf='chair')
P.put('concrete_road_barrier_02',(-8.6,0,-3.6),math.pi/2+.08,1,ratio=.12,surf='barrier'); P.put('covered_car',(-16.7+1.55,-.15,-6.4),0,1,ratio=.5,surf='car',tol=.03,most=2000)
for i,(x,z,y) in enumerate(((-9.0+.45,-6.4,0),(-8.95+.45,-6.4,.30),(-8.1,-6.45,0))): P.put('plastic_crate_02',(x,y,z),.12*i,1,ratio=.22,surf='crate',solid='tub')
P.put('potted_plant_04',(8.45,0,-6.3),1,1.3,ratio=.4,surf='plant'); P.poly('rubble','#d8cfc0',[(8.9,-10.4,28.5),(11.7,-10.4,28.5),(11.7,-9.0,28.5),(8.9,-9.0,28.5)],n=(0,0,1)); P.put('potted_plant_01',(4.95-.0+.45-.35,0,-6.6),0,.9,ratio=.5) if False else None; P.put('potted_plant_04',(8.5,0,-2.0),2.2,1.0,ratio=.4,surf='plant')
P.put('water_manhole_cover',(-12.0,-.148,1.6),.3,1,ratio=.3); P.put('spray_paint_bottles',(-2.6,0,-6.45),.4,1,ratio=.3); P.put('boombox',(.9,.44,2.55),.25,.8,ratio=.35,surf='boombox',bits=dict(speaker=lambda p,c:c['t']=='rod' and c['r']>.05)); P.put('concrete_cat_statue',(9.05,.70,-.72),-1.4,1,ratio=.2,surf='cat',bits=dict(head=lambda p,c:p[1]>.16))
P.put('lifebuoy',(5.0,-9.0,35.6),0,1,ratio=.2)

for x,z in ((-9.0,.6),(-1.2,6.5),(-3.4,34.5),(-9.0,18)): P.prop('lamp',(x,0 if z<20 else -10.2,z),math.pi/2,1.25,surf='lamp',bits=dict(bulb=lambda p,c:math.hypot(p[0],p[2])>.375 and p[1]<3.5))
P.prop('boat',(-6,-11.7,41),1.2,1.5); P.prop('boat',(3.4,-11.7,40),1.9,1.3); P.prop('boat',(14,-11.7,45),.4,1.6); P.prop('crate',(4.2,-10.2,33.4),.3,1.15,surf='crate',tex='wood')
for x,z in ((-9.0,-5.0),(-9.0,6.4),(8.7,6.4),(-16.0,9),(-16.0,-13),(-9.0,-20)):
    P.cyl('wood','#8f8578',(x,3.9,z),.12,7.8,surf='pole',seg=10,r2=.095); 
    for y in (7.1,6.5): P.box('wood','#7d7468',(x,y,z),(1.5 if x>-15 else 1.3,.10,.09),0)
    for y in (7.1,6.5):
        for d in (-.62,-.25,.25,.62): P.cyl('paint','#d8d2c4',(x+d,y+.10,z),.03,.12,seg=6)
    P.put('modular_electricity_poles',(x+.02,5.2,z+.2),0,1,obj='transformer_02',exact=True,ratio=.4,center=(0,0,0)) if z in (-5.0,9) else None
for y in (7.2,6.6):
    for d in (-.62,-.25,.25,.62):
        P.cable((-9+d,y,-20),(-9+d,y,-5),.35); P.cable((-9+d,y,-5),(-9+d,y,6.4),.30); P.cable((-16+d,y,-13),(-16+d,y,9),.45,n=12); P.cable((-9+d,y,6.4),(8.7+d,y,6.4),.6,n=14)
for a,b,c in (((-9,6.5,-5),(-16,6.5,-13),.4),((-9,6.5,6.4),(-16,6.6,9),.3),((-9,6.4,-5),(-6.5,6.6,-7),.2),((-9,6.4,-5),(-1,7.6,-7),.35),((8.7,6.4,6.4),(9,6.6,-3),.35),((8.7,6.3,6.4),(6.4,5.8,-7),.5),((-9,6.3,-5),(-17.6,5.6,-4),.4),((-9,6.3,6.4),(-17.6,5.8,1),.4),((-9,6.9,-5),(5.4,5.9,-7),.7),((8.7,6.2,6.4),(2.4,7.4,-7),.7)): P.cable(a,b,c,.013); P.cable(a,(b[0]+.4,b[1]-.2,b[2]),c*1.5,.009)
# bus wires
for x in (-10.7,-11.3): P.cable((x,5.05,-45),(x,5.05,45),.0,.010,2)
# washing line between the mural house and the blue house
P.cable((2.6,5.6,-7.6),(5.0,5.5,-7.6),.10,.006)
# downpipes and wires on the walls
for x,h in ((-3.28,7.0),(5.08,6.1)): P.pipe('paint','#c9beb0' if x<0 else '#2c5f86',[(x+.0,h,-6.93),(x,.15,-6.93),(x,.05,-6.80)],.045); P.solidcyl('yellow' if x<0 else 'blue',(x,(h+.15)/2,-6.93),.045,(h-.15)/2)
for i in range(3): P.rod('plastic','#1b1a1e',(-3.05+.03*i,7.8,-6.985),(-3.05+.03*i,5.1,-6.985),.009,4)

P.surf['across.sill']['call']=False # too far away: nobody can hit one and catch it (node assets-src/parts.mjs valparaiso)


# ---------- under the town: what the square and the street stand on ----------
P.poly('rubble','#d8cfc0',[(-9.3,-8,7.0),(6.2,-8,7.0),(6.2,-.02,7.0),(-9.3,-.02,7.0)],n=(0,0,1)); P.box('conc','#d2ccc0',(-1.55,-.12,7.03),(15.5,.24,.12))
for x in (-7.6,-4.2,-.9): P.box('ashlar','#cfc6b4',(x,-1.6,7.12),(.5,3.2,.26)); P.rod('metal','#55606a',(x+1.5,-.9,7.0),(x+1.5,-1.0,7.35),.09,10)
for x in range(6): P.poly('leaf',['#5f7a3c','#6d8a44'][x%2],[(-8.6+x*2.6,-.25,7.06),(-7.2+x*2.6,-.25,7.06),(-7.5+x*2.6,-1.5-.5*(x%3),7.1),(-8.2+x*2.6,-1.1-.6*(x%2),7.1)],n=(0,0,1))
bed=lambda z:-10.2+(30-z)*18.5/55.5
# posts that hold the mirador up, and a beam along its edges
for x in (MX0+.2,2.7,MX1-.2):
    for z in (9.6,13.2): P.box('wood','#8a7a68',(x,-1.95,z),(.16,3.6,.16)); P.rod('wood','#7d7468',(x,-1.1,z),(x,-.2,z-.9),.05,6)
for z in (9.6,13.28): P.box('wood','#8a7a68',((MX0+MX1)/2,-.26,z),(MX1-MX0+.1,.20,.12))
for x in (MX0-.03,MX1+.03): P.box('wood','#8a7a68',(x,-.10,10.18),(.05,.24,6.5))
P.box('wood','#9b7a52',(3.45,.004,6.97),(4.9,.012,.16)); bunting(P,(1.0,2.6,6.92),(5.92,2.6,6.92),.4,16)
for x in (1.0,5.92): P.cyl('paint','#35636b',(x,1.3,6.92),.035,2.6,'railing',8)
P.dyn+=[dict(kind='decal',name='v_empanadas',o=[1.05+.01,1.93,11.0+1.02],w=2.04,h=.36,yaw=math.pi/2)]
P.dyn.append(dict(kind='decal',name='v_menu',o=[-.25,.35,9.795],w=1.1,h=1.75,yaw=math.pi)) if False else P.dyn.append(dict(kind='decal',name='v_menu',o=[.85,.35,9.795],w=1.1,h=1.75,yaw=math.pi)); P.prop('stool',(1.75,0,10.35),.3,1.25,surf='misc'); P.prop('stool',(1.8,0,11.6),1.1,1.25,surf='misc')

P.box('plaster','#f1ead8',(-9.42,3.6,-7.13),(.24,7.2,.27),surf='yellow'); P.box('damaged','#ffffff',(-9.75,2.6,-16.5),(.6,5.2,1.04)); P.box('conc','#d8d2c6',(-9.7,5.25,-16.5),(.8,.14,1.04))
for i in range(8): # blind arches along the street wall
    z=9.4+i*3.6; c=['#5fa392','#e07a9a','#6e9db0','#f2b134','#c96f5a'][i%5]; y1=-1.9; r=1.25; q=[(-9.29,-12,z+r),(-9.29,-12,z-r)]+[(-9.29,y1-r+r*math.sin(math.pi*k/10),z-r*math.cos(math.pi*k/10)) for k in range(11)]; P.poly('plaster',c,q,n=(1,0,0)); P.box('ashlar','#e4d8c0',(-9.22,-6.2,z+1.8),(.30,12.0,.55))
P.box('conc','#e4ddcd',(-9.2,-.95,26),(.28,.22,38))

# ---------- the landing half-way down: a fish wall, gas bottles, a bench ----------
P.box('floor','#ffffff',(4.83,-5.35,16.62),(2.94,.5,4.0),surf='steps'); P.rail([(3.45,-5.1,18.55),(6.15,-5.1,18.55)],1.02,'railing',tint='#c5473c'); P.rail([(3.42,-5.1,14.75),(3.42,-5.1,18.55)],1.02,'railing',tint='#c5473c')
P.poly('plaster','#e3a24a',[(3.4,-5.1,14.62),(6.1,-5.1,14.62),(6.1,-2.75,14.62),(3.4,-2.75,14.62)],n=(0,0,1)); P.box('plaster','#e3a24a',(4.75,-3.9,14.5),(2.7,2.4,.22),surf='misc'); P.box('conc','#d8d2c6',(4.75,-2.66,14.5),(2.8,.10,.34),surf='misc')
gas(P,(5.1,-5.1,14.95),3); P.prop('bench',(4.0,-5.1,16.9),math.pi/2,1,surf='seat'); pot(P,(5.95,-5.1,16.35),.9*1.25); pot(P,(3.85,-5.1,15.1),.9*1.25)
P.dyn+=[dict(kind='decal',name='v_pez',o=[8.955,-4.95,16.62],w=1.96,h=2.6,yaw=-math.pi/2)]
P.prop('lamp',(5.8,-5.1,18.2),0,1.1,surf='lamp',bits=dict(bulb=lambda p,c:math.hypot(p[0],p[2])>.33 and p[1]<3.1))

# ---------- houses on the far side of the cable car, stepping down to the port ----------
def front(z0,w,y,h,tex,tint,op,trim='#efe7d6',x=16.0,foot=3.4,roof='#a8553f'):
    W=P.facade(tex,tint,(x,y,z0),w,h,-math.pi/2,op,6,None,trim=trim); P.poly('rubble','#d8cfc0',[(x,y-foot,z0),(x,y-foot,z0+w),(x,y,z0+w),(x,y,z0)],n=(-1,0,0)); P.poly('rubble','#d8cfc0',[(x,y-foot,z0+w),(x+6,y-foot,z0+w),(x+6,y,z0+w),(x,y,z0+w)],n=(0,0,1)); P.box('plaster',trim,tuple(W(w/2,h-.06,.08)),(w+.1,.24,.30),-math.pi/2); P.box('plaster',trim,tuple(W(w/2,.06,.04)),(w,.16,.12),-math.pi/2)
    for q in (1.2,3.4): P.poly('paint','#efe7d6',[(x+q,y+h*.35,z0+w+.012),(x+q+1.1,y+h*.35,z0+w+.012),(x+q+1.1,y+h*.35+1.5,z0+w+.012),(x+q,y+h*.35+1.5,z0+w+.012)],n=(0,0,1)); P.poly('glass','#26323c',[(x+q+.1,y+h*.35+.1,z0+w+.02),(x+q+1.0,y+h*.35+.1,z0+w+.02),(x+q+1.0,y+h*.35+1.4,z0+w+.02),(x+q+.1,y+h*.35+1.4,z0+w+.02)],n=(0,0,1))
    a,b,c=(x-.35,y+h,z0-.1),(x-.35,y+h,z0+w+.1),y+h+1.25; m=x+3; P.poly('wcorr',roof,[a,b,(m,c,z0+w+.1),(m,c,z0-.1)]); P.poly('wcorr',roof,[(m,c,z0-.1),(m,c,z0+w+.1),(x+6.35,y+h,z0+w+.1),(x+6.35,y+h,z0-.1)]); P.poly(tex,tint,[(x,y+h,z0+w),(x+6,y+h,z0+w),(m,c,z0+w)],n=(0,0,1)); P.poly(tex,tint,[(x+6,y+h,z0),(x,y+h,z0),(m,c,z0)],n=(0,0,-1))
    return W
def balcony(W,u,v,w,tint='#2f4858'):
    P.box('conc','#c9c4ba',tuple(W(u+w/2,v,.42)),(w,.12,.84),-math.pi/2)
    for t in (0,1): P.rod('paint',tint,W(u,v+.9*t+.06*(1-t),.80),W(u+w,v+.9*t+.06*(1-t),.80),.022,6)
    for i in range(int(w/.22)+1): P.rod('paint',tint,W(min(w,i*.22)+u,v+.06,.80),W(min(w,i*.22)+u,v+.96,.80),.011,4)
    for q in (u,u+w): P.rod('paint',tint,W(q,v+.96,0),W(q,v+.96,.80),.022,6)
def wash(W,u,v,w,cols):
    P.cable(tuple(W(u,v,.55)),tuple(W(u+w,v,.55)),.08,.006,4)
    for i,c in enumerate(cols):
        t=(i+.5)/len(cols)*w; k=.17+.05*(i%3); l=.45+.16*(i%2); q=[W(u+t-k,v-.06-l,.55),W(u+t+k,v-.06-l,.55),W(u+t+k,v-.06,.55),W(u+t-k,v-.06,.55)]; P.poly('matte',c,q); P.mute+=1; P.poly('matte',c,q[::-1]); P.mute-=1
w3=lambda v,n,w,d=0:[(.7+i*(w-.9)/n,v,1.05,1.5,'win',dict(curtain=['#d9d2bf','#e2c9a6','#b9c7c9'][(i+d)%3])) for i in range(n)]
W=front(-20.5,7.3,5.4,6.0,'plaster','#c96f5a',w3(3.6,3,7.3)+w3(.9,3,7.3,1))
W=front(-13,6.6,3.4,5.6,'corr','#8a5a83',w3(3.4,3,6.6)+w3(.9,3,6.6,2)); wash(W,.4,3.1,3.2,['#f4e9d0','#e4572e','#7fc3c8','#f2b134','#f4e9d0'])
W=front(-6.2,6.6,1.0,6.6,'plaster','#f1ead8',w3(4.3,3,6.6)); P.dyn+=[dict(kind='decal',name='v_pulpo',o=list(W(.15,.15,.012)),w=6.3,h=3.95,yaw=-math.pi/2)]
W=front(.6,6.4,-1.3,6.9,'corr','#e8b13a',w3(4.2,3,6.4,1)+[(.8,1.6,1.1,1.5,'win'),(2.7,1.0,1.1,2.2,'door',dict(col='#355c7d')),(4.6,1.6,1.1,1.5,'win')]); balcony(W,2.0,.9,2.6); wash(W,3.6,3.9,2.6,['#e07a9a','#f4e9d0','#2a9d8f','#f4e9d0'])
W=front(7.2,6.4,-3.7,6.6,'plaster','#5a9a9b',w3(4.0,3,6.4)+[(.8,1.2,1.1,1.5,'win'),(2.6,1.0,1.1,2.2,'door',dict(col='#8c2f28')),(4.5,1.2,1.1,1.5,'win')],roof='#7c6a5c'); balcony(W,1.9,.9,2.6)
W=front(13.8,6.6,-6.0,6.0,'corr','#c5473c',w3(3.6,3,6.6,2)+w3(1.0,3,6.6)); wash(W,.5,3.3,3.0,['#f2b134','#f4e9d0','#355c7d','#f4e9d0','#e07a9a'])
W=front(20.6,6.2,-8.2,5.0,'plaster','#e0c06a',w3(2.7,3,6.2),foot=2.6)
P.box('conc','#c9c2b4',(15.6,bed(2)-.32,2.25),(.8,.2,math.hypot(55.5,18.5)),pitch=.3217) # the footpath beside the rails
P.rod('paint','#2f4858',(15.25,bed(29)+.75,29),(15.25,bed(-24)+.75,-24),.025,6)
for z in range(-24,30,3): P.rod('paint','#2f4858',(15.25,bed(z)-.3,z),(15.25,bed(z)+.75,z),.02,5)

# ---------- both ends of the street: a tunnel under the hill, and a gate for the bus ----------
def tunnel(z,f):
    """z: the dark end. f: which way it faces, 1 south, -1 north"""
    zf=z+f*2.4; y=0 if f>0 else math.pi; q=lambda a:a if f>0 else a[::-1]; e=zf+f*.02
    for x,w in ((-16.75,2.2),(-8.5,1.7)): P.box('ashlar','#d8cdb8',(x,2.5,(z+zf)/2),(w,5.4,2.4))
    P.box('ashlar','#d8cdb8',(-12.75,6.15,(z+zf)/2),(10.2,1.9,2.4)); P.box('conc','#d8d2c6',(-12.75,7.16,zf-f*1.1),(10.7,.22,2.9)); P.box('conc','#e4ddcd',(-12.75,5.28,zf+f*.03),(6.6,.24,.12))
    for i in range(9): P.box('conc','#e4ddcd' if i%2 else '#c96f5a',(-15.5+i*.70,5.42,zf+f*.06),(.62,.46,.14))
    P.poly('matte','#0a0b0e',q([(-15.7,-.2,z),(-9.3,-.2,z),(-9.3,5.3,z),(-15.7,5.3,z)]),n=(0,0,f))
    for x in (-15.55,-9.45): P.box('glow','#ffcf8a',(x,3.4,zf-f*1.3),(.08,.14,.9))
    P.dyn.append(dict(kind='decal',name='v_tunel',o=[-14.75 if f>0 else -10.75,5.78,zf+f*.01],w=4.0,h=1.1,yaw=y))
    cols=[('corr','#5fa392',4.6),('plaster','#e8b13a',5.6),('corr','#c96f5a',4.2)]
    for i,(t,c,h) in enumerate(cols):
        x0=-17.6+i*3.4 if f>0 else -7.6-i*3.4; W=P.facade(t,c,(x0,7.25,zf-f*(1.0+.5*(i%2))),3.3,h,y,[(.45,1.6,.9,1.3,'win',dict(curtain='#d9d2bf')),(1.95,1.6,.9,1.3,'win')],4,None); P.box('plaster','#efe7d6',tuple(W(1.65,h-.05,.06)),(3.4,.2,.25),y)
    for i in range(9):
        x=-17.4+i*1.18
        if -15.2<x<-10.3: continue # the sign
        P.poly('leaf',['#5f7a3c','#6d8a44','#4f6a36'][i%3],q([(x-.7,7.0,e+f*.12),(x+.7,7.0,e+f*.12),(x+.35,6.2-.35*(i%3),e+f*.06),(x-.3,6.3-.4*(i%2),e+f*.06)]),n=(0,0,f))
tunnel(-46,1); tunnel(46,-1)
P.facade('plaster','#8fb0a0',(-9.3,0,-44.5),8.5,6.6,-math.pi/2,[(1,3.6,1,1.5,'win'),(4,3.6,1,1.5,'win'),(6.4,3.6,1,1.5,'win'),(1.2,.9,1,1.5,'win'),(5,.1,1,2.2,'door')],5,'misc')
for z,f in ((-17.2,-1),(36.2,1)): # road works take one lane and both pavements. The gate over the other lane is in world.js: it swings open for the 802
    for x in (-14.9,-13.3): P.put('concrete_road_barrier_02',(x,-.15,z),.04,1,ratio=.035,surf='barrier')
    for x in (-15.55,-12.55): P.cyl('paint','#f07030',(x,.10,z-f*.55),.16,.5,'barrier',10,r2=.03); P.cyl('paint','#f4e9d0',(x,.16,z-f*.55),.105,.10,None,10,r2=.08); P.box('matte','#2a2622',(x,-.13,z-f*.55),(.38,.04,.38))
    P.box('wood','#b98a5c',(-16.6,.42,z),(1.7,.84,.5),surf='barrier'); pot(P,(-16.95,.84,z),.8*1.25); pot(P,(-16.25,.84,z),.8*1.25); P.cyl('paint','#355c7d',(-9.62,.65,z),.08,1.6,'barrier',12)
P.prop('noentry',(-12.55,-.15,-17.05),0,1,surf='misc'); P.prop('noentry',(-12.55,-.15,36.0),math.pi,1,surf='misc')

# ---------- the street: shop fronts, a painted sea wall ----------
wave=['#2a9d8f','#355c7d','#7fc3c8','#e4572e','#f2b134','#e07a9a']
for i in range(24): # waves along the sea wall
    z=7.8+i*1.56; c=wave[(i*5)%6]; r=.52; q=[(-9.452,.0+r*math.sin(math.pi*k/8),z+.76*math.cos(math.pi*k/8)) for k in range(9)]; P.poly('paint',c,q[::-1],n=(-1,0,0)); q=[(-9.456,.0+r*.55*math.sin(math.pi*k/8),z+.42*math.cos(math.pi*k/8)) for k in range(9)]; P.poly('paint','#f4e9d0',q[::-1],n=(-1,0,0))
P.box('conc','#e4ddcd',(-9.3,.70,26),(.38,.07,38),surf='misc')
for z,w,cols in ((20.4,3.0,['#2a9d8f','#f3ead8']),(28.6,2.6,['#f2b134','#f3ead8']),(11.8,2.4,['#d43d34','#f3ead8'])):
    L=lambda u,v,d,z=z:Vector((-17.6+d,v,z-u)); P.awning(L,.2,3.05,w,1.0,cols,None)
for z,n in ((3.6,'v_pan'),(-3.0,'v_relojes')): P.dyn.append(dict(kind='decal',name=n,o=[-17.59,2.98,z],w=2.6,h=.62,yaw=math.pi/2))

# ---------- the square's floor: something to look at when you look down ----------
for i in range(26): x,z=-9.3+3.1*R.randrange(5),-2.6+3.2*R.randrange(3); a,b=R.uniform(.1,2.2),R.uniform(.1,2.2); w,d=R.uniform(.5,.9),R.uniform(.4,.9); P.poly('floor',R.choice(['#a39d90','#c6c0b2','#9a948a']),[(x+a,.0012,z+b+d),(x+a+w,.0012,z+b+d),(x+a+w,.0012,z+b),(x+a,.0012,z+b)],n=(0,1,0))
C=(1.6,-1.2) # a mosaic sun with a paw in it
disc(P,C,1.42,'#355c7d',36,y=.003); disc(P,C,1.34,'#f4e9d0',36,y=.0045)
for i in range(12): disc(P,C,1.24,['#e4572e','#f2b134'][i%2],3,y=.006,a0=i*math.pi/6,a1=(i+.86)*math.pi/6)
disc(P,C,.80,'#f4e9d0',28,y=.0075); disc(P,C,.74,'#2a9d8f',28,y=.009); disc(P,(C[0],C[1]+.14),.26,'#f4e9d0',18,y=.0105)
for a,b in ((-.34,-.06),(-.13,-.32),(.13,-.32),(.34,-.06)): disc(P,(C[0]+a,C[1]+b),.115,'#f4e9d0',12,y=.0105)
for i,(u,v) in enumerate(((0,0),(0,1),(-.5,2),(.5,2),(0,3),(-.5,4),(.5,4),(0,5))): # hopscotch, the "luche"
    x,z=-6.0+u*.52,2.6-v*.52; c=['#e4572e','#f2b134','#2a9d8f','#e07a9a'][i%4]; stripe(P,[(x-.24,z-.24),(x+.24,z-.24),(x+.24,z+.24),(x-.24,z+.24),(x-.24,z-.24)],.045,c,.003)
disc(P,(-6.0,-.62),.42,'#355c7d',18,r0=.375,y=.003,a0=math.pi,a1=2*math.pi)
P.box('metal','#55504a',(-1.6,.003,-5.42),(15.2,.006,.20),faces='+y')
for i in range(76): P.box('matte','#1d1b19',(-9.1+i*.2,.0066,-5.42),(.05,.001,.15),faces='+y')
for i in range(7): P.box('paint','#e6e2d6',(-15.1+i*.86,-.1465,-1.4),(.46,.004,2.4),faces='+y') # a crossing to the shops
palm(P,(-7.9,0,4.3),3.9,seed=4); bunting(P,(-3.3,6.6,-6.9),(8.7,5.6,6.4),1.2,30); bunting(P,(-9.0,5.6,-4.9),(8.7,5.4,6.4),1.3,36)
# flowers over the fence and round the wall that holds it
P.far=True; P.of='fence'
for i in range(760):
    k=i%3; z=[.1,2.6,5.6][k]+R.gauss(0,.62); z=max(-.95,min(6.95,z)); y=.75+abs(R.gauss(0,.42 if k!=1 else .62)); s_=R.uniform(.018,.042); a=R.uniform(0,6.28); c=R.choice(['#ff5f9e','#ff86b8','#f04488','#7f9a4c','#6d8a44']); x=9.03-R.random()*.09
    P.poly('leaf',c,[(x,y+s_*math.cos(a+q*1.2566),z+s_*math.sin(a+q*1.2566)) for q in range(5)],n=(-.45,.88,.1))
P.far=False; P.of=None
for i in range(8): P.poly('paint',wave[i%6],[(8.995,.12,-.85+i*.98),(8.995,.12,.02+i*.98),(8.995,.56,.02+i*.98),(8.995,.56,-.85+i*.98)],n=(-1,0,0))

# ---------- the top of the painted stairs: a chapel door, windows, pots ----------
P.box('paint','#3f9c86',(3.8,4.55,-16.97),(1.3,2.3,.08)); P.box('paint','#2d7a68',(3.8,4.55,-16.92),(.05,2.3,.05)); P.cyl('conc','#d8d2c6',(3.8,3.44,-16.86),.8,.09,None,16)
for q in (-1,1): P.box('conc','#d8d2c6',(3.8+q*.74,4.55,-16.93),(.18,2.35,.16)); P.box('chrome','#c9b27a',(3.8+q*.12,4.5,-16.90),(.04,.2,.05)); pot(P,(3.8+q*.92,3.4,-16.35),.75*1.25)
for i in range(8): a,b=math.pi*i/8,math.pi*(i+1)/8; P.poly('conc','#d8d2c6',[(3.8+.84*math.cos(b),5.70+.84*math.sin(b),-16.90),(3.8+.62*math.cos(b),5.70+.62*math.sin(b),-16.90),(3.8+.62*math.cos(a),5.70+.62*math.sin(a),-16.90),(3.8+.84*math.cos(a),5.70+.84*math.sin(a),-16.90)],n=(0,0,1)); P.poly('glass',['#e4572e','#f2b134','#2a9d8f','#355c7d'][i%4],[(3.8,5.70,-16.93),(3.8+.62*math.cos(a),5.70+.62*math.sin(a),-16.93),(3.8+.62*math.cos(b),5.70+.62*math.sin(b),-16.93)],n=(0,0,1))
for x,n in ((2.615,1),(4.985,-1)):
    for z,y,c in ((-14.9,4.55,'#355c7d'),(-10.6,3.5,'#e4572e')):
        P.box('paint','#efe7d6',(x+n*.03,y+.6,z),(.06,1.2,.95)); P.box('paint','#efe7d6',(x+n*.05,y-.06,z),(.14,.08,1.1))
        for q in (-1,1):
            P.box('paint',c,(x+n*.05,y+.6,z+q*.215),(.05,1.05,.40))
            for i in range(6): P.box('paint','#f4e9d0' if i%2 else c,(x+n*.078,y+.16+i*.17,z+q*.215),(.012,.05,.32))
        P.box('paint','#c96f5a',(x+n*.16,y-.12,z),(.20,.16,.9)); P.far=True; P.of='misc'
        for i in range(26): e=R.uniform(.035,.065); u,v,a=z+R.uniform(-.42,.42),y+R.uniform(-.06,.16),R.uniform(0,6); P.poly('leaf',R.choice(['#ee6aa6','#f2b134','#6d8a44','#5f7a3c']),[(x+n*(.12+.12*R.random()),v+e*math.cos(a+q*1.2566),u+e*math.sin(a+q*1.2566)) for q in range(5)],n=(n*.4,.9,0))
        P.far=False; P.of=None
P.dyn.append(dict(kind='decal',name='v_volantin',o=[2.612,4.35,-11.9],w=1.5,h=1.5,yaw=math.pi/2))

# ---------- on the roofs and the quay ----------
def antenna(x,y,z,h=1.6):
    P.rod('chrome','#9aa1a4',(x,y,z),(x,y+h,z),.018,6); P.rod('chrome','#9aa1a4',(x-.5,y+h-.1,z),(x+.5,y+h-.1,z),.01,5)
    for i in range(5): P.rod('chrome','#9aa1a4',(x-.4+i*.2,y+h-.1,z-.28+.03*i),(x-.4+i*.2,y+h-.1,z+.28-.03*i),.007,4)
def dish(x,y,z,yaw):
    c,s_=math.cos(yaw),math.sin(yaw); P.rod('metal','#777c80',(x,y,z),(x,y+.7,z),.025,6); P.rod('paint','#e8e4da',(x,y+.75,z),(x+s_*.05,y+.79,z+c*.05),.42,18); P.rod('metal','#777c80',(x,y+.6,z),(x+s_*.45,y+.85,z+c*.45),.012,5)
antenna(-7.4,-2.4,8.2); antenna(-2.6,-2.3,11.0); antenna(-4.2,-5.6,15.6); antenna(.6,-6.3,20); antenna(4.8,-7.9,24); dish(-4.6,-2.8,10.0,.3); dish(-7.8,-5.8,17.6,-.4); dish(1.2,-5.6,16.4,.2); dish(-3.8,-8.0,24.6,.5)
for x,y,z,c in ((-8.0,-3.0,11.4,'#7c6a5c'),(-5.6,-6.0,18.6,'#9a4c39'),(2.4,-6.4,20.2,'#7c6a5c'),(-6.4,-8.2,25.2,'#9a4c39'),(3.0,-8.0,25.0,'#7c6a5c')): P.box('brick','#ffffff',(x,y+.45,z),(.5,1.3,.5)); P.box('conc','#c9c4ba',(x,y+1.13,z),(.62,.08,.62)); P.cyl('metal','#55504a',(x,y+1.32,z),.11,.32,None,10)
for x0,z0,z1,y in ((-8.6,15.4,19.6,-4.0),): # washing between two roofs
    sheets(P,(-7.0,-6.2,18.6),(-3.0,-6.2,18.6),1.9,(('#f4e9d0','#e07a9a'),('#f4e9d0','#355c7d'),('#7fc3c8','#f4e9d0')),surf='misc')
for x0,x1,z,y,t in ((-9.1,0,28.2,-8.8,'#efe7d6'),(0,6.05,28.2,-8.9,'#efe7d6'),(-9.1,-3.8,13.2,-3.6,'#efe7d6'),(-3.8,1.4,12.6,-3.3,'#355c7d'),(-9.1,-2.6,20.6,-6.6,'#efe7d6'),(-2.6,3.35,21.4,-6.9,'#efe7d6')):
    n=max(2,int((x1-x0)/2.1)); dy=1.15 if y<-8 else .9
    for i in range(n):
        x=x0+(i+.5)*(x1-x0)/n; P.box('paint',t,(x,y-.30-dy/2,z+.02),(1.1,dy,.06)); P.box('glass','#26323c',(x,y-.30-dy/2,z+.035),(.92,dy-.18,.06)); P.box('wood','#8a5a3a',(x,y-.36-dy,z+.10),(1.2,.07,.2))
# the end of the quay: containers, nets, a shed
for y,z,c,w in ((-8.9,31.6,'#b6463a',6.1),(-6.3,31.9,'#3f7fb0',6.1)): P.box('corr',c,(23.0,y,z),(2.44,2.55,w)); P.box('metal','#3a3f44',(21.77,y,z),(.03,2.3,.06))
P.box('corr','#5fa392',(22.7,-8.9,35.2-.9),(3.0,2.55,.0)) if False else None
P.poly('rubble','#cfc6b4',[(9.0,-10.2,28.45),(24.5,-10.2,28.45),(24.5,-7.0,28.45),(9.0,-7.0,28.45)],n=(0,0,1)) if False else None
for x in (15.3,): P.poly('rubble','#d8cfc0',[(x,-10.3,28.9),(25,-10.3,28.9),(25,-8.0,28.9),(x,-9.6,28.9)],n=(0,0,1))
W=P.facade('corr','#2a6f97',(-8.6,-10.2,31.2),4.2,2.7,0,[(.4,.0,1.5,2.1,'shutter',dict(col='#f2b134')),(2.5,.9,1.2,1.0,'win')],2.4,'misc'); P.box('wcorr','#a8553f',(-6.5,-7.42,30.2),(4.6,.08,3.0),pitch=.08,surf='misc'); P.dyn.append(dict(kind='decal',name='v_caleta',o=[-8.3,-7.98,31.21],w=3.6,h=.42,yaw=0))
for i,(x,z,y) in enumerate(((10.2,29.4,0),(10.95,29.5,0),(10.5,29.4,.46),(12.0,29.2,0),(-3.6,31.0,0),(-3.6,31.0,.46),(-2.9,31.3,0),(17.5,33.4,0),(18.2,33.7,0),(17.8,33.5,.46))): crate(P,(x,-10.2+y,z),.2*i,1.15)
for x,z,c in ((12.9,29.5,'#2a6f97'),(13.4,30.1,'#c5473c'),(-1.9,30.6,'#2a9d8f'),(19.6,30.0,'#f2b134')): P.cyl('rust',c,(x,-9.77,z),.29,.86,'gas',14); P.cyl('metal','#55504a',(x,-9.33,z),.30,.03,None,14)
for x,z,c in ((15.8,33.9,'#2a9d8f'),(-.2,34.2,'#e4572e'),(9.4,34.3,'#355c7d')): # nets with floats
    P.cyl('matte',c,(x,-10.09,z),.85,.22,None,12,r2=.5); P.cyl('matte',c,(x+.1,-9.92,z),.5,.16,None,10,r2=.2)
    for i in range(6): a=i*1.05; sphere(P,(x+.72*math.cos(a),-10.07,z+.72*math.sin(a)),.085,['#f07030'],'misc',8,5)
for x in (13.0,16.4): P.rod('wood','#8a7a68',(x,-10.2,35.0),(x,-8.4,35.0),.05,8)
P.rod('wood','#8a7a68',(13.0,-8.5,35.0),(16.4,-8.5,35.0),.035,8)
for i in range(9): x=13.35+i*.35; P.poly('leaf','#9fb4bd' if i%2 else '#b9c7c9',[(x-.02,-8.55,35.0),(x-.09,-8.75,35.0),(x,-9.08,35.0),(x+.09,-8.75,35.0)],n=(0,0,1)); P.poly('leaf','#8aa0a8',[(x,-9.05,35.0),(x-.08,-9.18,35.0),(x+.08,-9.18,35.0)],n=(0,0,1))

# ---------- the city beyond ----------
P.far=True; pal=['#d7683f','#e8b13a','#3f7fb0','#5fa392','#c96f5a','#efe3cf','#c7a0ae','#6e9db0','#8a5a83','#e0c06a','#b6463a','#f1ead8','#7aa07f']
def H(x,z):
    n=noise.noise(Vector((x*.028,z*.028,3)))*9+noise.noise(Vector((x*.09,z*.09,9)))*2.4
    north=max(0,-z-16)*.50+max(0,abs(x+4)-60)*.05; west=max(0,-x-27)*.52*smoothz(z,62,18); east=max(0,x-18)*.42*smoothz(z,75,10)
    b=-10.6+10.4*smoothz(z,30,6); h=b+max(north,west,east); return min(h+(n if h>2 else n*max(0,h+10)/14),64+n*.8)
def smoothz(z,a,b): t=max(0,min(1,(a-z)/(a-b))); return t*t*(3-2*t)
green=lambda v:.92+.42*noise.noise(Vector((v[0]*.06,v[2]*.06,5)))+.22*noise.noise(Vector((v[0]*.21,v[2]*.21,1)))
g=5; V={}
for i in range(-30,37):
    for j in range(-34,18): V[i,j]=(i*g,H(i*g,j*g)-.6,j*g)
for i in range(-30,36):
    for j in range(-34,17):
        x,z=(i+.5)*g,(j+.5)*g
        if (-29<x<19 and -19<z<36) or (-20<x<-5 and z>-46) or (z>29 and max(v[1] for v in (V[i,j],V[i+1,j],V[i,j+1],V[i+1,j+1]))<-6): continue
        q=[V[i,j+1],V[i+1,j+1],V[i+1,j],V[i,j]]; R.random(); R.choice([1,2,3,4]); P.poly('leaf','#5f6340',q,shade=[green(v) for v in q])
P.far=False
for j in range(-6,6):
    a,b=(15.2,bed(j*g+g)-.15,j*g+g),(15.2,bed(j*g)-.15,j*g); q=[a,V[4,j+1],V[4,j],b]; P.poly('leaf','#5f6340',q,shade=[green(v) for v in q])
P.far=True
def house(x,z,yaw,w,d,h,y=None):
    y=H(x,z)-1.5 if y is None else y; c=R.choice(pal); cy,sy=math.cos(yaw),math.sin(yaw); P.box(R.choice(['plaster','plaster','corr']),c,(x,y+h/2,z),(w,h,d),yaw,faces='+x-x+z-z'); rc=R.choice(['#a8553f','#8d8a84','#b9b3a6','#7c6a5c','#9a4c39'])
    if R.random()<.6:
        rh=w*.18
        for s_ in (1,-1):
            pt=[(-w/2*s_*-1 if False else s_*(w/2+.2),0,d/2+.2),(s_*(w/2+.2),0,-d/2-.2),(0,rh,-d/2-.2),(0,rh,d/2+.2)]; pt=pt if s_>0 else pt[::-1]; P.poly('wcorr',rc,[(x+a*cy+c_*sy,y+h+b,z-a*sy+c_*cy) for a,b,c_ in pt])
        for s_ in (1,-1):
            pt=[(-w/2,0,s_*d/2),(w/2,0,s_*d/2),(0,rh,s_*d/2)]; pt=pt if s_>0 else pt[::-1]; P.poly('plaster',c,[(x+a*cy+c_*sy,y+h+b,z-a*sy+c_*cy) for a,b,c_ in pt])
    else: P.box('wcorr',rc,(x,y+h+.05,z),(w+.2,.12,d+.2),yaw,faces='+y+z-z+x-x')
    for f in range(int((h-1.6)//2.5)):
        for k in range(max(1,int(w//1.9))):
            u=-w/2+(k+.5)*w/max(1,int(w//1.9)); v=2.6+f*2.5
            for zz,fl in ((d/2+.03,1),(-d/2-.03,-1)):
                if fl<0 and R.random()<.5: continue
                pp=[(u-.42,v),(u+.42,v),(u+.42,v+1.2),(u-.42,v+1.2)]; pp=pp if fl>0 else pp[::-1]
                P.poly('paint','#efe7d6',[(x+a*1.0*cy+zz*sy,y+b,z-a*sy+zz*cy) for a,b in [(u+(p[0]-u)*1.25,v+.6+(p[1]-v-.6)*1.18) for p in pp]]); zz2=zz+.02*fl; P.poly('glass',R.choice(['#26323c','#33424d','#1f2a33']),[(x+a*cy+zz2*sy,y+b,z-a*sy+zz2*cy) for a,b in pp])
n=0; placed=[]
for t in range(5200):
    x,z=R.uniform(-125,160),R.uniform(-125,58)
    if -31<x<20 and -20<z<40: continue
    y=H(x,z)
    if y<-3 or y>58 or (-22<x<-3 and -62<z<0) or (14<x<30 and -20<z<34): continue
    w,d,h=R.uniform(5,9),R.uniform(5,8),R.choice([4.4,6.9,6.9,9.4])+1.5
    if any(abs(x-a)<(w+b)*.55 and abs(z-c)<6.6 for a,b,c in placed): continue
    placed.append((x,w,z)); yaw=R.uniform(-.25,.25)+(math.pi/2*.8 if x<-50 and z>-40 else -math.pi/2*.8 if x>45 and z>-40 else 0); house(x,z,yaw,w,d,h); n+=1
    if n>430: break
# row directly behind the spot
for x,z,w,h in ((-5.2,-22,7,11),(-14.5+22,-20.5,7,12.5),(1,-24,7,13.5)) : house(x,z,0,w,7,h,-1)
P.poly('rubble','#d8cfc0',[(-20,6,-45.6),(-5,6,-45.6),(-5,17,-45.6),(-20,17,-45.6)],n=(0,0,1))
for i in range(420): # bushes and little trees on the hill
    x,z=R.uniform(-90,100),R.uniform(-110,45); y=H(x,z)-.7
    if (-31<x<23 and -22<z<40) or (-21<x<-4 and z>-50) or y<-9 or any(abs(x-a)<b*.7 and abs(z-c)<5.5 for a,b,c in placed): continue
    r=R.uniform(.9,2.0); h=r*R.uniform(1.0,1.9); c=R.choice(['#4f6a36','#5f7a3c','#6d8a44','#7a8450']); a0=R.uniform(0,6)
    for q in range(5): a,b=a0+q*1.2566,a0+(q+1)*1.2566; P.poly('leaf',c,[(x+r*math.cos(b),y,z+r*math.sin(b)),(x+r*math.cos(a),y,z+r*math.sin(a)),(x+r*.75*math.cos(a),y+h*.7,z+r*.75*math.sin(a)),(x+r*.75*math.cos(b),y+h*.7,z+r*.75*math.sin(b))],shade=[.7,.7,1.05,1.05]); P.poly('leaf',c,[(x+r*.75*math.cos(b),y+h*.7,z+r*.75*math.sin(b)),(x+r*.75*math.cos(a),y+h*.7,z+r*.75*math.sin(a)),(x,y+h,z)],shade=[1.05,1.05,1.2])
# port: cranes and containers on the east side of the bay
for i in range(5):
    x,z=92+i*17,86+i*5; 
    for a in (-4,4):
        for b in (-5,5): P.box('paint','#d1553a' if i%2 else '#3b6ea5',(x+a,-10+13,z+b),(.9,26,.9))
    P.box('paint','#d1553a' if i%2 else '#3b6ea5',(x-14,17,z),(48,1.4,2)); P.box('paint','#e8e4da',(x+6,18.5,z),(7,4,5)); P.rod('paint','#d1553a' if i%2 else '#3b6ea5',(x-36,17.6,z),(x+2,29,z),.35)
    P.box('paint','#d1553a' if i%2 else '#3b6ea5',(x+2,23,z),(1.2,13,1.2))
for i in range(150): P.box('corr',R.choice(['#b6463a','#3f7fb0','#d98032','#5fa392','#e8e4da','#7c8790']),(84+R.randrange(9)*12.6,-10.2+2.6*(R.randrange(3)+.5),92+R.randrange(6)*3.0),(12.1,2.55,2.44))
P.box('conc','#aaa498',(130,-11.5,102),(110,2.6,46)); 
# ships at anchor
def ship(x,z,l,c,dr=1):
    w=l*.075; pr=[(-.5,-.8),(-.5,.8),(-.44,1),(.30,1),(.42,.62),(.5,0),(.42,-.62),(.30,-1),(-.44,-1)]; P_=[(x+dr*a*l,z+b*w) for a,b in pr]; H_=l*.075; n=len(P_)
    for i in range(n):
        (x0,z0),(x1,z1)=P_[i],P_[(i+1)%n]; up=lambda q:1.55 if abs((q-x)/l*dr)>.29 and (q-x)*dr>0 else 1.0
        for y0,y1,cc in ((-12.2,-10.2,'#7c2d2a'),(-10.2,-10.2+H_,c)): q=[(x0,y0,z0),(x1,y0,z1),(x1,y1*1 if y1<-10 else -10.2+H_*up(x1),z1),(x0,y1 if y1<-10 else -10.2+H_*up(x0),z0)]; nn=Vector((z1-z0,0,-(x1-x0))); nn=nn if nn.dot(Vector((x0+x1-2*x,0,z0+z1-2*z)))>0 else -nn; fc=(Vector(q[1])-Vector(q[0])).cross(Vector(q[2])-Vector(q[0])); P.poly('paint',cc,q if fc.dot(nn)>0 else q[::-1],n=nn.normalized())
    P.poly('wcorr','#8a8f8c',[(a,-10.2+H_,b) for a,b in P_],n=(0,1,0)); P.box('paint','#f1ede2',(x-dr*l*.38,-10.2+H_+l*.055,z),(l*.075,l*.11,w*1.6)); P.box('glass','#26323c',(x-dr*l*.34,-10.2+H_+l*.092,z),(l*.004,l*.012,w*1.5)); P.box('paint','#e07a3f',(x-dr*l*.43,-10.2+H_+l*.075,z),(l*.03,l*.05,w*.5))
    k=int(l*.56/6.6)
    for i in range(k):
        for j in range(-2,3):
            if abs(j)*2.6>w*.85: continue
            for t in range(R.choice([1,2,3,3])): P.box('corr',R.choice(['#b6463a','#3f7fb0','#d98032','#e8e4da','#5fa392','#7c8790']),(x-dr*l*.29+dr*(i+.5)*6.6,-10.2+H_+1.3+t*2.6,z+j*2.6),(6.2,2.5,2.45))
ship(-46,165,84,'#27425f'); ship(60,255,120,'#7c2d2a',-1); ship(-170,300,96,'#2f5a4d')
P.far=False
print('houses',n,{k:len(v['f']) for k,v in P.M.items() if len(v['f'])>3000})
O=P.objects()
tb=math.atan2(math.sin(math.radians(128))*-1,math.cos(math.radians(128))) # sun azimuth in blender x/y (game z = -y)
ub=(SUNU-.5)*2*math.pi; db=math.atan2(math.sin(ub),-math.cos(ub)); el=math.radians(ELEV); az=math.radians(128); sun=(math.cos(el)*math.cos(az),math.sin(el),math.cos(el)*math.sin(az))
so=P.sky(HDR,db-tb,sun,(4.2,(1,.93,.82)),clip=8,strength=1.0)
me=bpy.data.meshes.new('sea'); me.from_pydata([(-900,900,-12),(900,900,-12),(900,-900,-12),(-900,-900,-12)][::-1],[],[(0,1,2,3)]); sea=bpy.data.objects.new('sea',me); bpy.context.scene.collection.objects.link(sea); m=bpy.data.materials.new('sea'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.02,.07,.09,1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.15; me.materials.append(m)
if 'look' in MODE:
    P.look(PREV+'/v1.png',(4.5,1.6,6.2),(-3,1.6,-7)); P.look(PREV+'/v2.png',(-3,1.7,-5.5),(4,.2,14)); 
if 'full' in MODE:
    P.bake(O,so,int(os.environ.get('LM','2048')),OUT+'/lm_valparaiso.jpg',int(os.environ.get('SPP','96')),gap=1.6); P.export(O,OUT+'/valparaiso.json',dict(sun=sun))
elif 'col' in MODE:
    P.export_col(OUT+'/valparaiso.json')
