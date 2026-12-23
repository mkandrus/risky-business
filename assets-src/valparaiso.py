import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from place import *
A=sys.argv[sys.argv.index('--')+1:]; OUT,PREV,HDR,SUNU,ELEV=A[0],A[1],A[2],float(A[3]),float(A[4]); MODE=A[5] if len(A)>5 else 'full'
reset(); P=Place('valparaiso',11); P.reach=(30,46,14.5); R=P.r
S=P.surface
S('ground','the ground','stone',risk=0); S('road','the street','asphalt',risk=1); S('yellow','the yellow house','tin',risk=1); S('mural','the mural','plaster',risk=1,at='above the mural'); S('blue','the blue house','tin',risk=1)
S('ochre','the ochre house','plaster',risk=1); S('stairs','the painted stairs','stone',risk=2); S('steps','the long steps down','stone',risk=3); S('ledge','the ledge','stone',risk=1); S('railing','the railing','metal',risk=3)
S('awning','the shop awning','cloth',risk=2); S('across','the wall across the street','plaster',risk=2,at='across the street'); S('shutter','the shutter across the street','tin',risk=2); S('lamp','the lamp post','metal',risk=3); S('pole','the power pole','wood',risk=3)
S('plant','the potted plant','cloth',risk=2); S('boombox','the boombox','plastic',risk=2); S('cat','the concrete cat','stone',risk=4); S('bench','the bench','wood',risk=1); S('trash','the trash can','metal',risk=2); S('car','the covered car','cloth',risk=2); S('chair','the plastic chair','plastic',risk=2); S('barrier','the road barrier','stone',risk=1)
S('alley','the alley between the roofs','stone',call=False,risk=4); S('roofs','the rooftops below','tin',call=False,risk=4); S('fence','the fence','metal',risk=2); S('misc','something','stone',call=False); S('box','the power box','metal',risk=3); S('ac','the A/C unit','metal',risk=3); S('quay','the quay','stone',call=False); S('crate','the crates','plastic',risk=1); S('door','the red door','wood',risk=2)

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
P.poly('conc','#cfc8ba',[(-9.3,-6,45),(-9.3,-6,7),(-9.3,0,7),(-9.3,0,45)][::-1]); P.box('conc','#d2ccc0',(-9.3,.30,26),(.3,.75,38),surf='misc')
P.poly('pave','#ffffff',[(-11.0+1.7,0,-7),(-9.3,0,-7),(-9.3,0,-45),(-9.3,0,-45)])

# yellow house: corrugated iron, shop shutter, awning
W=P.facade('corr','#e8b13a',(-9.3,0,-7),6.1,7.2,0,[(.55,.0,2.3,2.45,'shutter',dict(col='#3f7f83')),(3.75,.12,.98,2.2,'door',dict(col='#8c2f28',surf='door')),(.7,3.9,1.0,1.55,'win',dict(curtain='#d9d2bf')),(2.5,3.9,1.0,1.55,'win'),(4.3,3.9,1.0,1.55,'win',dict(curtain='#b9c7c9'))],9,'yellow',side=True)
P.box('plaster','#f1ead8',W(3.05,3.05,.06),(6.2,.20,.18),surf='yellow'); P.box('plaster','#f1ead8',W(3.05,7.15,.10),(6.35,.28,.34),surf='yellow'); P.awning(W,.35,3.0,2.75,1.15,['#d43d34','#f3ead8'],'awning')
for z in (-14,-24,-34): P.facade('corr' if z!=-24 else 'plaster',{-14:'#e8b13a',-24:'#c96f5a',-34:'#7fae9f'}[z],(-9.3,0,z-2 if z!=-14 else -16),9 if z!=-14 else 8.7,{-14:7.2,-24:6.0,-34:8}[z],-math.pi/2,[(1.2,3.6,1,1.5,'win'),(4,3.6,1,1.5,'win',dict(curtain='#d9d2bf')),(6.6,3.6,1,1.5,'win'),(1.2,.9,1,1.5,'win'),(5,.1,1,2.2,'door',dict(col='#2f5f52'))],5,'misc') 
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
P.put('exterior_aircon_unit',(8.0,2.95,-6.78),0,.85,obj='exterior_aircon_unit_rusted',ratio=.25,surf='ac',exact=True,center=(0,0,0),solid='box'); P.put('power_box_01',(4.99-.0,1.35,-6.93),0,1,ratio=.5,surf='box',solid='box')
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
# railing over the drop, and the long steps to the water
P.rail([(-9.15,0,6.92),(6.2,0,6.92)],1.02,'railing',tint='#35636b'); P.rail([(6.2,0,6.92),(6.2,0,5.9)],1.02,'railing',tint='#35636b',bars=.13)
P.stairs('conc','#cfc9bd',6.3,8.9,7,0,30,-.17,.32,1,'steps'); P.poly('floor','#fff',[(6.3,-5.1,18.4),(8.9,-5.1,18.4),(8.9,-5.1,16.6),(6.3,-5.1,16.6)]) if False else P.box('floor','#ffffff',(7.6,-5.35,17.6),(2.6,.5,2.0),surf='steps'); P.stairs('conc','#cfc9bd',6.3,8.9,18.6,-5.1,30,-.17,.32,1,'steps')
P.box('damaged','#ffffff',(6.1,-5.2,17.8),(.4,12.0,21.6),surf='misc',faces='+x-x+z') if False else None
for x in (6.18,9.02):
    for z0,z1,y0 in ((7,16.6,0),(18.6,28.2,-5.1)):
        y1=y0-5.1; dz=z1-z0
        for sx,nx in ((x-.12,-1),(x+.12,1)):
            q=[(sx,y1-3,z1),(sx,y0-3,z0),(sx,y0+.42,z0),(sx,y1+.42,z1)]; q=q if nx>0 else q[::-1]; P.poly('damaged','#ffffff',q,n=(nx,0,0))
        P.box('conc','#d8d2c6',(x,(y0+y1)/2+.45,(z0+z1)/2),(.32,.10,math.hypot(dz,5.1)),pitch=.4884,surf='misc')
for x in (6.18,9.02): P.box('damaged','#ffffff',(x,-6.3,17.6),(.24,3.9,2.1))
P.rod('paint','#c5473c',(7.6,.92,7.0),(7.6,-4.18,16.6),.027,8); P.rod('paint','#c5473c',(7.6,-4.18,18.6),(7.6,-9.28,28.2),.027,8)
for k in range(8): z=7.3+k*1.32; P.rod('paint','#c5473c',(7.6,.92-(z-7)*.531,z),(7.6,-.17*int((z-7)/.32)-.0,z),.022,6)
P.solid('railing',(7.6,-1.63,11.8),(.028,.028,5.43),0,.4884); P.solid('railing',(7.6,-6.73,23.4),(.028,.028,5.43),0,.4884)
# rooftops below the railing
def roof(x0,x1,z0,z1,y0,y1,t,c,wall):
    P.poly(t,c,[(x0,y1,z1),(x1,y1,z1),(x1,y0,z0),(x0,y0,z0)]); P.poly('plaster',wall,[(x0,y1-5,z1),(x1,y1-5,z1),(x1,y1,z1),(x0,y1,z1)]); P.poly('plaster',wall,[(x1,y1-5,z1),(x1,y1-5,z0),(x1,y0,z0),(x1,y1,z1)]); P.poly('plaster',wall,[(x0,y0-5,z0),(x0,y1-5,z1),(x0,y1,z1),(x0,y0,z0)])
    a=math.atan2(y0-y1,z1-z0); P.solid('roofs',((x0+x1)/2,(y0+y1)/2-.03,(z0+z1)/2),((x1-x0)/2,.03,math.hypot(z1-z0,y0-y1)/2),0,a)
roof(-9.1,-3.8,7.2,13.2,-2.2,-3.6,'wcorr','#c9beb0','#5a9a9b'); roof(-3.8,1.4,7.2,12.6,-1.7,-3.3,'roof','#ffffff','#e3a24a'); roof(1.4,6.05,7.2,13.6,-2.5,-3.7,'wcorr','#a8553f','#d9cdb8')
roof(-9.1,-2.6,14.6,20.6,-5.2,-6.6,'roof','#ffffff','#c96f5a'); roof(-2.6,6.05,14.8,21.4,-5.0,-6.9,'wcorr','#b9b3a6','#7aa07f'); roof(-9.1,0,22.6,28.2,-7.6,-8.8,'wcorr','#8fa3a8','#e8b13a'); roof(0,6.05,22.8,28.2,-7.4,-8.9,'roof','#ffffff','#5b7fa8')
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
across(12.6,7.4,7.8,'damaged','#ffffff',[(.8,4.4,1.1,1.6,'win'),(3.2,4.4,1.1,1.6,'win'),(5.4,4.4,1.1,1.6,'win'),(.8,0,2.4,2.6,'shutter',dict(col='#b6463a')),(5,.1,1,2.2,'door')]); across(21,8.4,6.2,'corr','#8a5a83',[(1+2.6*i,3.6,1.1,1.6,'win') for i in range(3)]); across(30,9,7.6,'plaster','#e0c06a',[(1+2.6*i,3.9,1.1,1.6,'win') for i in range(3)]); across(44,14,6.6,'plaster','#6e9db0',[(1+3*i,3.9,1.1,1.6,'win') for i in range(4)])

for z,f in ((45.2,-1),(-45.2,1)):
    P.box('conc','#b9b2a4',(-12.6,5.6,z),(9.4,2.6,1.2)); P.box('conc','#b9b2a4',(-16.6,2,z),(1.6,5,1.2)); P.box('conc','#b9b2a4',(-8.7,2,z),(1.4,5,1.2)); P.box('damaged','#ffffff',(-12.6,8.4,z-f*2.2),(12.5,8,3.4)); q=[(-15.9,-.2,z-f*.3),(-9.3,-.2,z-f*.3),(-9.3,4.5,z-f*.3),(-15.9,4.5,z-f*.3)]; P.poly('matte','#050506',q if f>0 else q[::-1],n=(0,0,f))
P.poly('conc','#b0a898',[(-9.3,-12.4,47),(-9.3,-12.4,36.3),(-9.3,0,36.3),(-9.3,0,47)][::-1],n=(1,0,0)); P.poly('conc','#b0a898',[(-27,-12.4,47),(-9.3,-12.4,47),(-9.3,4,47),(-27,4,47)],n=(0,0,1))

# ---------- dressing ----------
P.put('painted_wooden_bench',(-5.6,0,5.6),math.pi,1,ratio=.5,surf='bench',bits=dict(back=lambda p,c:p[1]>.72)); P.col.append(dict(t='cup',s='trash',c=[1.33,.40,-6.02],r=.235,h=.40)); P.put('metal_trash_can',(1.75,0,-6.2),.4,.9,obj=['metal_trash_can_rust'],ratio=.35,center=(0,0,0),surf='trash',solid='rest')
P.put('plastic_monobloc_chair_01',(-3.9,0,-6.15),-.45,1,ratio=.35,surf='chair'); P.put('plastic_monobloc_chair_01',(-5.0,0,-5.9),.5,1,ratio=.35,surf='chair')
P.put('concrete_road_barrier_02',(-8.6,0,-3.6),math.pi/2+.08,1,ratio=.12,surf='barrier'); P.put('covered_car',(-16.7+1.55,-.15,-6.4),0,1,ratio=.5,surf='car',tol=.03,most=2000)
for i,(x,z,y) in enumerate(((-9.0+.45,-6.4,0),(-8.95+.45,-6.4,.30),(-8.1,-6.45,0))): P.put('plastic_crate_02',(x,y,z),.12*i,1,ratio=.4,surf='crate',solid='tub')
P.put('potted_plant_04',(8.45,0,-6.3),1,1.3,ratio=.5,surf='plant'); P.put('potted_plant_01',(4.95-.0+.45-.35,0,-6.6),0,.9,ratio=.5) if False else None; P.put('potted_plant_04',(8.5,0,-2.0),2.2,1.0,ratio=.5,surf='plant')
P.put('water_manhole_cover',(-12.0,-.148,1.6),.3,1,ratio=.3); P.put('spray_paint_bottles',(-2.6,0,-6.45),.4,1,ratio=.3); P.put('boombox',(.9,.44,2.55),.25,.8,ratio=.35,surf='boombox',bits=dict(speaker=lambda p,c:c['t']=='rod' and c['r']>.05)); P.put('concrete_cat_statue',(9.05,.70,-.72),-1.4,1,ratio=.2,surf='cat',bits=dict(head=lambda p,c:p[1]>.16))
P.put('lifebuoy',(5.0,-9.0,35.6),0,1,ratio=.2)

for x,z in ((-9.0,.6),(5.2,6.5),(-3.4,34.5),(-9.0,18)): P.prop('lamp',(x,0 if z<20 else -10.2,z),math.pi/2,1.25,surf='lamp',bits=dict(bulb=lambda p,c:math.hypot(p[0],p[2])>.375 and p[1]<3.5))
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

# ---------- the city beyond ----------
P.far=True; pal=['#d7683f','#e8b13a','#3f7fb0','#5fa392','#c96f5a','#efe3cf','#c7a0ae','#6e9db0','#8a5a83','#e0c06a','#b6463a','#f1ead8','#7aa07f']
def H(x,z):
    n=noise.noise(Vector((x*.028,z*.028,3)))*9+noise.noise(Vector((x*.09,z*.09,9)))*2.4
    north=max(0,-z-16)*.50+max(0,abs(x+4)-60)*.05; west=max(0,-x-27)*.52*smoothz(z,62,18); east=max(0,x-18)*.42*smoothz(z,75,10)
    b=-10.6+10.4*smoothz(z,30,6); h=b+max(north,west,east); return min(h+(n if h>2 else n*max(0,h+10)/14),64+n*.8)
def smoothz(z,a,b): t=max(0,min(1,(a-z)/(a-b))); return t*t*(3-2*t)
g=5; V={}
for i in range(-30,37):
    for j in range(-34,18): V[i,j]=(i*g,H(i*g,j*g)-.6,j*g)
for i in range(-30,36):
    for j in range(-34,17):
        x,z=(i+.5)*g,(j+.5)*g
        if (-29<x<19 and -19<z<36) or (z>29 and max(v[1] for v in (V[i,j],V[i+1,j],V[i,j+1],V[i+1,j+1]))<-6): continue
        q=[V[i,j+1],V[i+1,j+1],V[i+1,j],V[i,j]]; k=.8+.4*R.random(); P.poly('leaf',R.choice(['#59653c','#666a43','#4c5b38','#736b48']),q,shade=[k]*4)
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
    if y<-3 or y>58: continue
    w,d,h=R.uniform(5,9),R.uniform(5,8),R.choice([4.4,6.9,6.9,9.4])+1.5
    if any(abs(x-a)<(w+b)*.55 and abs(z-c)<6.6 for a,b,c in placed): continue
    placed.append((x,w,z)); yaw=R.uniform(-.25,.25)+(math.pi/2*.8 if x<-50 and z>-40 else -math.pi/2*.8 if x>45 and z>-40 else 0); house(x,z,yaw,w,d,h); n+=1
    if n>430: break
# row directly behind the spot
for x,z,w,h in ((-6,-22,7,11),(-14.5+22,-20.5,7,12.5),(1,-24,7,13.5),(13+6,-10,6,9),(19.5,2,6,8),(20,13,6,4)): house(x,z,0,w,7,h,-1)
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
    P.bake(O,so,int(os.environ.get('LM','2048')),OUT+'/lm_valparaiso.jpg',int(os.environ.get('SPP','96'))); P.export(O,OUT+'/valparaiso.json',dict(sun=sun))
elif 'col' in MODE:
    P.export_col(OUT+'/valparaiso.json')
