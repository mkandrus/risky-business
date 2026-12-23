import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from place import *
from toys import *
import streetkit as sk, yardkit
from hillkit import *
import hillkit, lifekit
from lifekit import *
A=sys.argv[sys.argv.index('--')+1:]; OUT,PREV,HDR,SUNU,ELEV=A[0],A[1],A[2],float(A[3]),float(A[4]); MODE=A[5] if len(A)>5 else 'full'
reset(); TILE.update(rubble=3.0,ashlar=2.6,slabs=2.4,corr=3.0,wcorr=3.2,scrub=7.0); P=Place('valparaiso',11); P.reach=(34,46,14.5); R=P.r; P.panes=1; P.tuck=.06
S=P.surface
S('ground','the ground','stone',risk=0); S('road','the street','asphalt',risk=1); S('yellow','the yellow house','tin',risk=1); S('mural','the mural','plaster',risk=1,at='above the mural'); S('blue','the blue house','tin',risk=1)
S('ochre','the ochre house','plaster',risk=1); S('stairs','the painted stairs','stone',risk=2); S('steps','the long steps down','stone',risk=3); S('ledge','the ledge','stone',risk=1); S('railing','the railing','metal',risk=3)
S('awning','the shop awning','cloth',risk=2); S('across','the wall across the street','plaster',risk=2,at='across the street'); S('shutter','the shutter across the street','tin',risk=2); S('lamp','the lamp post','metal',risk=3); S('pole','the power pole','wood',risk=3)
S('plant','the potted plant','cloth',risk=2); S('boombox','the boombox','plastic',risk=2); S('cat','the concrete cat','stone',risk=4); S('bench','the bench','wood',risk=1); S('trash','the trash can','metal',risk=2); S('car','the covered car','cloth',risk=2); S('chair','the plastic chair','plastic',risk=2); S('barrier','the road barrier','stone',risk=1)
S('alley','the alley between the roofs','stone',call=False,risk=4); S('roofs','the rooftops below','tin',call=False,risk=4); S('fence','the fence','metal',risk=2); S('misc','something','stone',call=False); S('box','the power box','metal',risk=3); S('ac','the A/C unit','metal',risk=3); S('quay','the quay','stone',call=False); S('crate','the crates','plastic',risk=1); S('door','the red door','wood',risk=2)

S('slide','the slide','metal',risk=2); S('kiosk','the snack stand','tin',risk=2); S('larder','the snack stand kitchen','wood',call=False,risk=4); S('sheet','the washing','cloth',risk=2); S('scope','the telescope','metal',risk=4); S('shipbell',"the ship's bell",'bell',risk=4); S('barrel','the rain barrel','metal',risk=2); S('bigball','the giant ball on the roof','plastic',risk=4); S('gas','the gas bottles','metal',risk=3); S('fish','the fish wall','plaster',risk=2,at='on the fish wall'); S('palm','the palm tree','wood',risk=3); S('seat','the bench on the landing','wood',risk=2)

# the lower street, the quay, and the back lane behind the houses by the rails
S('calle','the painted houses on the lower street','plaster',risk=1); S('toldo','the striped awnings on the lower street','cloth',risk=2); S('hoop','the hoop on the lower street','metal',risk=3); S('gull','the concrete gull','stone',risk=4); S('boot',"the cobbler's giant boot",'wood',risk=3); S('pans','the frying pans','bell',risk=4); S('washtub','the washtub','metal',risk=2); S('port','the tall house over the port','plaster',risk=1); S('chute','the laundry chute','wood',call=False,risk=4)
S('puerto','the fish shops','plaster',risk=1); S('hull','the upturned boat','wood',risk=2); S('fishtub','the fish tub','plastic',risk=3); S('dryfish','the drying fish','cloth',risk=3); S('harbell','the harbour bell','bell',risk=4); S('buoy','the big red buoy','plastic',risk=2); S('tin','the red container','tin',risk=1); S('tin2','the blue container','tin',risk=2); S('anchor','the old anchor','metal',risk=3); S('jetty','the jetty','wood',call=False)
S('hill','the houses by the rails','plaster',risk=1); S('whale','the whale wall','plaster',risk=1,at='on the whale wall'); S('lane','the back lane','stone',call=False); S('lanebell','the goat bell','bell',risk=4); S('tyres','the stack of tyres','plastic',risk=3); S('garden','the garden walls','stone',call=False); S('station','the cable car station','plaster',risk=2)
P.tag('across.shutter','the red shutter across the street','slats'); P.tag('lamp.bulb','a streetlight bulb','glass'); P.tag('cat.head',"the concrete cat's head"); P.tag('bench.back','the back of the bench'); P.tag('boombox.speaker','a boombox speaker')

# ---------- the spot ----------
P.poly('floor','#b8b2a5',[(-9.3,0,7),(6.2,0,7),(6.2,0,-5.6),(-9.3,0,-5.6)]); P.poly('floor','#b8b2a5',[(6.2,0,7),(9,0,7),(9,0,-7),(6.2,0,-7)]); P.poly('cobble','#e9e2d6',[(-9.3,0,-5.6),(6.2,0,-5.6),(6.2,0,-7.1),(-9.3,0,-7.1)])
P.solid('ground',(-.15,-6,-.26),(9.15,6,6.74)); P.solid('ground',(-9.24,-6,26),(.18,5.9,19)); P.solid('ground',(-.15,-.13,6.7),(9.15,.13,.3))
for x in (-6.2,-3.1,0,3.1): P.poly('matte','#4b4842',[(x-.011,.002,7),(x+.011,.002,7),(x+.011,.002,-5.6),(x-.011,.002,-5.6)])
for z in (-2.6,.6,3.8): P.poly('matte','#4b4842',[(-9.3,.002,z+.011),(9,.002,z+.011),(9,.002,z-.011),(-9.3,.002,z-.011)])
# west kerb and street
P.box('conc','#d9d4c8',(-9.42,-.07,0),(.26,.15,90),surf='ground'); P.box('paint','#e0b32c',(-9.42,.006,3.5),(.24,.004,5.6),faces='+y')
P.poly('asphalt','#ffffff',[(-15.6,-.15,45),(-9.5,-.15,45),(-9.5,-.15,-45),(-15.6,-.15,-45)]); P.solid('road',(-12.5,-6.15,0),(3.1,6,45))
for i in range(-14,15): P.box('paint','#e6e2d6',(-12.55,-.147,i*3.1),(.11,.004,1.5),faces='+y')
P.box('conc','#d9d4c8',(-15.72,-.07,0),(.26,.15,90)); P.poly('pave','#ffffff',[(-17.72,.0,45),(-15.6,.0,45),(-15.6,.0,-45),(-17.72,.0,-45)]); P.solid('ground',(-16.6,-6,0),(1.05,6,45))
P.poly('plaster','#f0dcb8',[(-9.3,-12.4,21.4),(-9.3,-12.4,7),(-9.3,0,7),(-9.3,0,21.4)]); P.poly('rubble','#e8dcc6',[(-9.3,-13,46),(-9.3,-13,36.2),(-9.3,0,36.2),(-9.3,0,46)])
for a,b in ((7,21.4),(36.2,46)): # the sea wall, in lengths of about 2.4 m
    n=round((b-a)/2.4); d=(b-a)/n
    for i in range(n): P.box('conc','#d2ccc0',(-9.3,.27,a+d*(i+.5)),(.3,.82,d),surf='misc',faces='+x-x+y-y'+('-z' if i==0 else '')+('+z' if i==n-1 else ''))
P.poly('pave','#ffffff',[(-11.0+1.7,0,-7),(-9.3,0,-7),(-9.3,0,-45),(-9.3,0,-45)])

# yellow house: corrugated iron, shop shutter, awning
W=P.facade('corr','#e8b13a',(-9.3,0,-7),6.1,7.2,0,[(.55,.0,2.3,2.45,'shutter',dict(col='#3f7f83')),(3.75,.12,.98,2.2,'door',dict(col='#8c2f28',surf='door')),(.7,3.9,1.0,1.55,'win',dict(curtain='#d9d2bf')),(2.5,3.9,1.0,1.55,'open',dict(col='#3f7f83',room='#e0a08a',back='#a8604e')),(4.3,3.9,1.0,1.55,'win')],9,'yellow',side=False)
for i in range(7): pot(P,(-6.72+i*.14,3.90-.02,-6.83),.42,flowers=['#e4572e','#ff86b8','#f2b134'][i%3]) if i in(0,6) else None
P.box('plaster','#f1ead8',W(3.05,3.05,.06),(6.2,.20,.18),surf='yellow'); P.box('plaster','#f1ead8',W(3.05,7.15,.10),(6.35,.28,.34),surf='yellow'); P.awning(W,.35,3.0,2.75,1.15,['#d43d34','#f3ead8'],'awning')
P.facade('corr','#e8b13a',(-9.3,0,-16),8.75,7.2,-math.pi/2,[(1.2,3.6,1,1.5,'win'),(4,3.6,1,1.5,'win',dict(curtain='#d9d2bf')),(6.6,3.6,1,1.5,'win'),(1.2,.9,1,1.5,'win'),(5,.1,1,2.2,'door',dict(col='#2f5f52'))],5,'misc',side=False)
whole(P,-9.3,-3.2,-24,-16,0,12.4,'plaster','#c96f5a',sides=dict(n=None,e=(8.2,'auto'),s=(7.2,'auto'),w='shop'),roof='flat')
whole(P,-9.3,-3.0,-36,-24,0,8,'corr','#7fae9f',sides=dict(e=None,s=None,n=(6.6,'plain'),w='door'),roof='z',rc='#7c6a5c'); whole(P,-9.3,-3.0,-44.4,-36,0,6.6,'plaster','#8fb0a0',sides=dict(e=None,s=None,n=None,w='shop'),roof='z',rise=1.0)
P.dyn.append(dict(kind='decal',name='v_luna',o=[-9.0,9.95,-15.985],w=5.5,h=2.25,yaw=0))
whole(P,-3.2,2.6,-24,-16,0,14.2,'corr','#5f8fb4',sides=dict(n=None,s=(8.6,'auto'),w=(12.4,'plain'),e=(4.0,'auto')),roof='x',rc='#9a4c39')
whole(P,5.0,11.3,-24,-16,0,12.8,'plaster','#e0b04a',sides=dict(n=None,s=(6.3,'auto'),w=(3.4,'auto'),e=(4.0,'auto')),roof='x',rc='#a8553f')
whole(P,2.6,5.0,-23,-17.02,3.4,5.6,'plaster','#efe3cf',sides=dict(s=None,w=None,e=None,n=None),roof='z',rise=.9,rc='#7c6a5c'); whole(P,.4,7.4,-32,-25,1,15.5,'plaster','#d9a0a8',sides=dict(n=None,e=(10,'auto'),w=(10,'auto'),s=(7.5,'auto')),roof='x',rc='#8d8a84')
P.poly('plaster','#d98c5f',[(2.602,3.4,-16),(2.602,3.4,-17.05),(2.602,8.6,-17.05),(2.602,8.6,-16)],n=(1,0,0)); P.poly('plaster','#e0b04a',[(4.998,3.4,-16),(4.998,3.4,-17.05),(4.998,8.6,-17.05),(4.998,8.6,-16)],n=(-1,0,0))
# mural house
W=P.facade('plaster','#efe3cf',(-3.2,0,-7),5.8,8.6,0,[(.6,5.5,1.05,1.6,'win',dict(trim='#355c7d')),(2.4,5.5,1.05,1.6,'win',dict(trim='#355c7d',curtain='#e2c9a6')),(4.2,5.5,1.05,1.6,'win',dict(trim='#355c7d'))],9,'mural',sidetex='plaster',sidetint='#d98c5f')
P.box('plaster','#355c7d',W(2.9,8.5,.12),(6.0,.30,.36),surf='mural'); P.box('plaster','#355c7d',W(2.9,5.02,.04),(5.8,.14,.10),surf='mural')
P.dyn.append(dict(kind='decal',name='mural',o=list(W(0,.0,.012)),w=5.8,h=4.94,yaw=0))
for z,y in ((-8.1,5.9),(-10.6,5.9),(-13.6,6.2)): # windows on the side of the mural house, over the stairs
    P.box('plaster','#355c7d',(2.62,y+.75,z),(.10,1.72,1.24),surf='mural',faces='+x-x+y-y+z-z'); P.poly('glass','#26323c',[(2.68,y+.025,z+.49),(2.68,y+.025,z-.49),(2.68,y+1.475,z-.49),(2.68,y+1.475,z+.49)],P.pane(),n=(1,0,0)); P.box('paint','#efe7d6',(2.685,y+.75,z),(.03,1.45,.06),faces='+x+z-z'); P.box('paint','#efe7d6',(2.685,y+1.0,z),(.03,.06,.98),faces='+x+y-y'); P.box('plaster','#355c7d',(2.70,y-.08,z),(.20,.09,1.36),faces='+x+y-y+z-z')
P.box('plaster','#355c7d',(2.64,8.42,-11.5),(.14,.30,9.0),surf='mural'); P.box('plaster','#355c7d',(2.62,5.09,-11.5),(.08,.14,9.0),surf='mural')
P.dyn.append(dict(kind='decal',name='v_colibri',o=[2.604,1.1,-7.12],w=3.6,h=3.7,yaw=math.pi/2)) # its foot goes behind the stairs
# painted stairs climbing north between the houses
cols=['#e4572e','#f2b134','#2a9d8f','#355c7d','#e07a9a','#f4e9d0']
P.stairs('conc','#d8d2c6',2.6,5.0,-7,0,20,.17,.32,-1,'stairs',risers=cols)
P.poly('floor','#b8b2a5',[(2.6,3.4,-13.4),(5,3.4,-13.4),(5,3.4,-17),(2.6,3.4,-17)]); P.solid('ground',(3.8,-4.3,-15.2),(1.2,7.7,1.8)); 
W=P.facade('damaged','#ffffff',(2.6,3.4,-17),2.4,4.6,0,[],1.5,'misc',side=False); P.box('conc','#d8d2c6',(3.8,8.1,-16.85),(2.7,.22,.6),surf='misc')
for x in (3.1,4.5): P.box('damaged','#ffffff',(x,6.9+1.9,-16.9),(.34,1.8,.5),surf='misc')
P.box('conc','#d8d2c6',(3.8,9.8,-16.9),(2.0,.24,.62),surf='misc'); P.dyn.append(dict(kind='bell',pos=[3.8,9.45,-16.45]))
P.rod('paint','#2f4858',(2.72,.95,-7.1),(2.72,4.35,-13.4),.024,8); P.rod('paint','#2f4858',(4.88,.95,-7.1),(4.88,4.35,-13.4),.024,8)
for x in (2.72,4.88): P.solid('railing',(x,2.65,-10.25),(.026,.026,math.hypot(6.3,3.4)/2),0,math.atan2(3.4,6.3))
# blue house
W=P.facade('corr','#3f7fb0',(5.0,0,-7),5.4,6.3,0,[(.45,.12,.98,2.2,'door',dict(col='#e4b13c')),(1.95,.95,1.15,1.5,'win',dict(curtain='#efe7d6')),(.5,3.5,1.0,1.5,'win'),(2.2,3.5,1.0,1.5,'win',dict(curtain='#d3a99b'))],9,'blue',sidetint='#3f7fb0')
P.box('plaster','#f1ead8',W(2.7,2.95,.05),(5.4,.18,.16),surf='blue'); P.box('plaster','#f1ead8',W(2.7,6.25,.10),(5.6,.26,.34),surf='blue')
P.put('exterior_aircon_unit',(8.0,2.95,-6.78),0,.85,obj='exterior_aircon_unit_rusted',ratio=.25,surf='ac',exact=True,center=(0,0,0),solid='box'); P.put('power_box_01',(4.99-.0,1.35,-6.93),0,1,ratio=.07,surf='box',solid='box')
# ochre house on the east side, facing the street
W=P.facade('damaged','#ffffff',(9,0,-7.0),6.0,7.4,-math.pi/2,[(.8,3.9,1.0,1.6,'win',dict(trim='#7c4a35')),(2.6,3.9,1.0,1.6,'win',dict(trim='#7c4a35',curtain='#d9d2bf')),(4.4,3.9,1.0,1.6,'win',dict(trim='#7c4a35')),(3.9,.12,1.0,2.2,'door',dict(col='#355c7d',trim='#7c4a35')),(.7,1.0,1.2,1.4,'win',dict(trim='#7c4a35'))],2.35,'ochre') # no deeper: the cable car passes right behind it
P.box('conc','#cbb69a',tuple(W(3,7.3,.08)),(6.2,.26,.32),-math.pi/2,surf='ochre')
P.lite=True; W=P.facade('damaged','#ffffff',(11.35,0,-1.0),6.0,7.4,math.pi/2,[(.7,4.3,1.0,1.5,'win'),(2.5,4.3,1.0,1.5,'win',dict(curtain='#d9d2bf')),(4.3,4.3,1.0,1.5,'win')],.3,'ochre',side=False,top=False); P.box('conc','#cbb69a',tuple(W(3,7.3,.05)),(6.2,.26,.16),math.pi/2,surf='ochre')
# the blue house looks out over the rails too
W=P.facade('corr','#3f7fb0',(10.58,2.6,-7.05),4.6,3.7,math.pi/2,[(.7,1.0,1.0,1.5,'win',dict(curtain='#efe7d6')),(2.8,1.0,1.0,1.5,'win')],.18,'blue'); P.lite=False; P.box('plaster','#f1ead8',tuple(W(2.3,3.62,.06)),(4.7,.26,.16),math.pi/2,surf='blue'); P.box('plaster','#f1ead8',tuple(W(2.3,.5,.03)),(4.6,.16,.08),math.pi/2,surf='blue')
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
        for z,y,g in ((z0,y0,-1),(z1,y1,1)): P.poly('damaged','#ffffff',[(x-.12*g,y-3,z),(x+.12*g,y-3,z),(x+.12*g,y+.42,z),(x-.12*g,y+.42,z)],n=(0,0,g))
        P.box('conc','#d8d2c6',(x,(y0+y1)/2+.45,(z0+z1)/2),(.32,.10,math.hypot(dz,5.1)),pitch=.4884,surf='misc')
P.box('damaged','#ffffff',(9.1,-4.75,17.6),(.28,5.0,2.1),surf='fish'); P.box('conc','#d8d2c6',(9.1,-2.2,17.6),(.40,.12,2.2),surf='fish')
P.rod('paint','#c5473c',(7.6,.92,7.0),(7.6,-4.18,16.6),.027,8); P.rod('paint','#c5473c',(7.6,-4.18,18.6),(7.6,-9.28,28.2),.027,8)
for k in range(8): z=7.3+k*1.32; P.rod('paint','#c5473c',(7.6,.92-(z-7)*.531,z),(7.6,-.17*int((z-7)/.32)-.0,z),.022,6)
P.solid('railing',(7.6,-1.63,11.8),(.028,.028,5.43),0,.4884); P.solid('railing',(7.6,-6.73,23.4),(.028,.028,5.43),0,.4884)
for z0,z1,y0,y1 in ((7,16.6,0,-5.1),(18.6,28.2,-5.1,-10.2)):
    for i in range(8): a=z0+(z1-z0)*i/8; b=a+(z1-z0)/8; t=y0+(y1-y0)*(i+1)/8-.45; P.solid('steps',(7.6,(t-11)/2,(a+b)/2),(1.52,(t+11)/2,(b-a)/2))
P.solid('steps',(7.6,-8.3,17.6),(1.52,2.7,1.0))
for i in range(6): t=3.4*i/6-.45; P.solid('stairs',(3.8,(t-9)/2,-7-6.4*(i+.5)/6),(1.2,(t+9)/2,6.4/12)) if t>-8 else None
# ---------- the mirador: a deck over the roofs, level with the square so that matches and scouts work on it ----------
MX0,MX1,MZ=-.6,6.0,13.4
P.box('wood','#ecc896',((MX0+MX1)/2,-.08,(6.95+MZ)/2),(MX1-MX0,.16,MZ-6.95),surf='ground')
P.rail([(MX0+.05,0,6.98),(MX0+.05,0,MZ-.06),(MX1-.05,0,MZ-.06),(MX1-.05,0,6.98)],1.02,'railing',tint='#35636b')
kiosk(P,(1.05,0,11.0),math.pi/2); slide(P,(5.25,0,9.3),math.pi); sheets(P,(-.32,0,7.25),(-.32,0,9.45)); telescope(P,(2.35,0,12.95)); bellframe(P,(3.7,0,13.02)); barrel(P,(5.5,0,8.2)); sphere(P,(.2,3.75,11.0),.42,['#e4572e','#f4e9d0','#2a9d8f','#f2b134'],'bigball')
P.cyl('metal','#55606a',(.2,2.98,11.0),.05,.75,'kiosk',10)

# rooftops below the railing: three rows of whole houses, each against the next, so there are no slots between them
RF=[]
def roof(x0,x1,z0,z1,y0,y1,t,c,wall,base=-10.6):
    RF.append((x0,x1,z0,z1,y0,y1)); slab(P,t,c,[(x0,y1,z1+.12),(x1,y1,z1+.12),(x1,y0,z0),(x0,y0,z0)],.09)
    P.poly('plaster',wall,[(x0,base,z1),(x1,base,z1),(x1,y1,z1),(x0,y1,z1)]); P.poly('plaster',wall,[(x1,base,z0),(x0,base,z0),(x0,y0,z0),(x1,y0,z0)]); P.poly('plaster',wall,[(x1,base,z1),(x1,base,z0),(x1,y0,z0),(x1,y1,z1)]); P.poly('plaster',wall,[(x0,base,z0),(x0,base,z1),(x0,y1,z1),(x0,y0,z0)])
    for i in range(4): t=y0+(y1-y0)*(i+1)/4-.12; P.solid('roofs',((x0+x1)/2,(t+base)/2,z0+(z1-z0)*(i+.5)/4),((x1-x0)/2,(t-base)/2,(z1-z0)/8)) # nothing is hollow under a roof
    a=math.atan2(y0-y1,z1-z0); P.solid('roofs',((x0+x1)/2,(y0+y1)/2-.04,(z0+z1)/2),((x1-x0)/2,.04,math.hypot(z1-z0,y0-y1)/2),0,a); P.solid('roofs',((x0+x1)/2,(base+min(y0,y1)-.1)/2,(z0+z1)/2),((x1-x0)/2,(min(y0,y1)-.1-base)/2,(z1-z0)/2))
def roofy(x,z): return next(y0+(y1-y0)*(z-z0)/(z1-z0) for x0,x1,z0,z1,y0,y1 in RF if x0<=x<=x1 and z0<=z<=z1)
roof(-9.3,-3.8,6.9,13.6,-2.2,-3.6,'wcorr','#c9beb0','#5a9a9b'); roof(-3.8,1.4,6.9,13.6,-1.7,-3.3,'roof','#ffffff','#e3a24a'); roof(1.4,6.07,6.9,13.6,-2.5,-3.7,'wcorr','#a8553f','#d9cdb8')
roof(-9.3,-2.6,13.6,21.4,-4.9,-6.2,'roof','#ffffff','#c96f5a'); roof(-2.6,3.35,13.6,21.4,-4.9,-6.3,'wcorr','#b9b3a6','#7aa07f'); roof(3.35,6.07,18.58,21.4,-6.0,-6.5,'roof','#ffffff','#7aa07f'); P.box('plaster','#7aa07f',(4.71,-8.1,16.1),(2.72,5.0,5.04),surf='roofs',faces='+x-x+z-z')
roof(-4.6,.6,21.4,28.2,-6.7,-7.5,'wcorr','#8fa3a8','#e8b13a'); roof(.6,6.07,21.4,28.2,-6.6,-7.5,'roof','#ffffff','#5b7fa8')
for (x,y,z) in ((-6,-2.6,9),(-1.5,-5.6,17)): # water tanks on little frames, standing level
    y=roofy(x,z); P.cyl('plastic','#2d3f55',(x,y+.95,z),.55,1.1,'roofs',18); P.box('wood','#8a7a68',(x,y+.33,z),(1.1,.10,1.1),surf='roofs')
    for a in (-.45,.45):
        for b in (-.45,.45): P.box('wood','#8a7a68',(x+a,y+.08,z+b),(.10,.52,.10),surf='roofs')
# quay
P.box('cobble','#d6d0c4',(8,-10.6,32.05),(34,.8,8.1),surf='quay'); P.box('cobble','#d6d0c4',(20.5,-10.6,27.5),(11,.8,1.7),surf='quay'); P.box('conc','#bfb8aa',(8,-11.4,36.2),(34.6,2.5,.5),surf='quay')

BO=[-4.3,-1.6,1.4,4.4,7.7,11.3,14.2,17.2,20.2,22.9]
for x in BO: P.cyl('paint','#2b2e33',(x,-9.83,36.05),.13,.74,'quay',12); P.cyl('paint','#e4b13c',(x,-9.42,36.05),.17,.09,'quay',12)
for a,b in zip(BO,BO[1:]): # a chain along the edge of the quay, open where the jetty begins
    if a==7.7: continue
    for y in (-9.55,-9.9): P.cable((a,y,36.05),(b,y,36.05),.07,.016,8,'#6d7276')
# far shore road under the ochre block / funicular bed
S('rails','the rails','stone',call=False); P.box('conc','#b9b2a4',(13.4,-.95-.632,2.25+.21),(3.6,1.2,math.hypot(55.5,18.5)),pitch=.3217,surf='rails')

for x in (12.5,14.3): P.rod('metal','#7d6a58',(x,-10.0,30),(x,8.5,-25.5),.05,6)
for i in range(46): t=i/45; P.box('wood','#8a7a68',(13.4,-10.12+18.5*t,30-55.5*t),(2.5,.10,.22),pitch=.3217)
bed=lambda z:-10.2+(30-z)*18.5/55.5
for x in (11.6,15.2): P.poly('conc','#a59e90',[(x,-10.6,30),(x,8.3-1.2,-25.5),(x,8.3,-25.5),(x,-10.2,30)],n=(-1 if x<12 else 1,0,0))
# gardens in stone terraces, all the way down between the steps and the rails: the slope is never a bare slope
for z0,z1,off in [(-17.05,-11.6,.30),(-11.6,-7.05,.25)]: terrace(P,10.4,11.6,z0,z1,-2,bed(z0)+off,'garden')
for z0,z1 in ((-1.0,1.9),(1.9,4.6),(4.6,7.02)): terrace(P,9.2,11.6,z0,z1,-11,bed(z0)+.12,'garden')
P.box('rubble','#d8cfc0',(9.1,-5.5,3.0),(.21,11.0,8.04),surf='fence',faces='+x+z-z'); P.box('rubble','#d8cfc0',(10.3,-4,-1.02),(2.5,9,.06),surf='garden',faces='+z')
T=[(7.02,9.9),(9.9,12.8),(12.8,15.7),(15.7,18.7),(18.7,21.7),(21.7,24.9),(24.9,28.42)]
for z0,z1 in T: terrace(P,9.14,11.6,z0,z1,-11,bed(z0)-.02,'garden')
for i,(z0,z1) in enumerate([(-16,-11.6),(-11.6,-7.05),(-1.0,1.9),(1.9,4.6),(4.6,7.02)]+T):
    y=bed(z0)+(.30 if i==0 else .25 if i==1 else .12 if i<5 else -.02); xa=10.4 if i<2 else 9.3
    for k in range(4 if i>1 else 3):
        x=R.uniform(xa+.45,11.25); z=z0+(z1-z0)*(k+.5)/(4 if i>1 else 3)+R.uniform(-.2,.2); q=(i*3+k)%7
        if q in(2,): agave(P,x,y+.02,z,R.uniform(.42,.6))
        elif q==5: pot(P,(x,y+.02,z),1.3,flowers=R.choice(['#d6417f','#ff86b8','#c2378f']))
        else: bush(P,x,y+.02,z,R.uniform(.30,.55),flowers=[None,['#ff5f9e','#f04488'],['#f2b134','#ffd36a'],None][(i+k)%4])

# ---------- across the street (faces east) ----------
def across(z,w,h,tex,tint,op,surf='across',trim='#efe7d6'):
    W=P.facade(tex,tint,(-17.6,0,z),w,h,math.pi/2,op,8,surf,trim=trim); P.box('plaster',trim,tuple(W(w/2,h-.08,.1)),(w+.1,.26,.32),math.pi/2,surf=surf); return W
W=across(5.2,7.4,6.6,'plaster','#d7683f',[(.5,0,2.9,2.7,'shutter',dict(col='#8d979b',surf='shutter')),(4.2,.0,2.6,2.7,'shutter',dict(col='#5d7d63',surf='shutter')),(.8,3.9,1.1,1.6,'win'),(3.0,3.9,1.1,1.6,'win',dict(curtain='#efe7d6')),(5.2,3.9,1.1,1.6,'win')])
P.dyn+= [dict(kind='decal',name='tagA',o=[-17.595+.0,.55,5.0-.55],w=2.7,h=1.7,yaw=math.pi/2,d=-.08),dict(kind='decal',name='throwup',o=[-17.59,.5,-1.75-.6],w=4.2,h=2.0,yaw=math.pi/2,d=.02)]
across(-2.2,7.6,8.4,'corr','#5fa392',[(.8,4.6,1.1,1.6,'win'),(3.2,4.6,1.1,1.6,'win'),(5.6,4.6,1.1,1.6,'win',dict(curtain='#efe7d6')),(5.9,.1,1,2.2,'door',dict(col='#c5473c'))])
across(-9.8,8,6.8,'brick','#ffffff',[(.8,3.9,1.1,1.6,'win'),(3.2,3.9,1.1,1.6,'win'),(5.6,3.9,1.1,1.6,'win'),(1,.9,1.2,1.5,'win'),(4,.1,1,2.2,'door')]); across(-17.8,9,13,'plaster','#c7a0ae',[(1+3*i,4+2.9*k,1.1,1.6,'win') for i in range(3) for k in range(3)]+[(1,.9,1.2,1.5,'win'),(4,.9,1.2,1.5,'win')]); across(-26.8,16,7,'corr','#c9853a',[(1+3*i,3.8,1.1,1.6,'win') for i in range(5)])
across(12.6,7.4,7.8,'damaged','#ffffff',[(.8,4.4,1.1,1.6,'win'),(3.2,4.4,1.1,1.6,'win'),(5.4,4.4,1.1,1.6,'win'),(.8,0,2.4,2.6,'shutter',dict(col='#b6463a')),(5,.1,1,2.2,'door')],surf='calle'); across(21,8.4,6.2,'corr','#8a5a83',[(1+2.6*i,3.6,1.1,1.6,'win') for i in range(3)]+[(.9,0,2.7,2.6,'shutter',dict(col='#5d8d86',surf='calle')),(4.3,.1,1,2.2,'door',dict(col='#e4b13c')),(6.2,.9,1.3,1.4,'win')],surf='calle'); across(30,9,7.6,'plaster','#e0c06a',[(1+2.6*i,3.9,1.1,1.6,'win') for i in range(3)]+[(1.6,0,2.6,2.6,'shutter',dict(col='#b6463a',surf='calle')),(5.2,.1,1,2.2,'door',dict(col='#355c7d')),(7.1,.9,1.2,1.4,'win')],surf='calle'); across(36.4,6.4,6.6,'plaster','#6e9db0',[(.7+2.0*i,3.9,1.1,1.6,'win') for i in range(3)]+[(.6,.1,1,2.2,'door',dict(col='#c5473c')),(2.6,0,2.8,2.6,'shutter',dict(col='#8d979b',surf='calle'))],surf='calle'); across(44.6,8.2,12.2,'corr','#e07a5a',[(.9+2.6*i,3.9+2.8*k,1.1,1.6,'win') for i in range(3) for k in range(3)]+[(1,.9,1.2,1.4,'win'),(4,.1,1,2.2,'door')],surf='calle')

WEST=[(-17.8,-9.8,6.8),(-9.8,-2.2,8.4),(-2.2,5.2,6.6),(5.2,12.6,7.8),(12.6,21,6.2),(21,30,7.6),(30,36.4,6.6)]
for i,((z0,z1,h),(t,c,hh,rf,rc)) in enumerate(zip(WEST,[('corr','#d9a441',12.6,'z','#7c6a5c'),('plaster','#5a9a9b',14.4,'flat',''),('corr','#c96f5a',12.2,'x','#8d8a84'),('plaster','#efe3cf',13.6,'z','#a8553f'),('corr','#6e9db0',11.9,'x','#7c6a5c'),('plaster','#e3a4b4',13.8,'flat',''),('corr','#7aa07f',12.6,'z','#a8553f')])):
    lo=h-.05; whole(P,-31.4,-25.55,z0,z1,-3,hh+3,t,c,surf='misc',roof=rf,rc=rc or '#a8553f',sides=dict(e=(lo+3,'auto'),w=None,n=(max(lo+3,9),'plain'),s=(max(lo+3,9),'plain')),low=.9)
def rooftop():
    # what people keep up there
    lifekit.sheets(P,(-23.2,6.8,-14.8),(-19.6,6.8,-14.8),1.95,(('#f4e9d0','#5a9a9b'),('#f4e9d0','#e07a9a'),('#f2b134','#f4e9d0')),surf='sheet'); tank(-24.3,8.4,-7.6); tank(-23.9,7.8,10.8,'#7c6a5c'); tank(-24.4,6.6,34.6)
    for x,y,z in ((-21,8.4,-4.0),(-19.4,6.2,19.4),(-20.5,7.6,27.5)): P.box('brick','#ffffff',(x,y+.6,z),(.5,1.2,.5),surf='roofs'); P.box('conc','#c9c4ba',(x,y+1.23,z),(.62,.08,.62),surf='roofs'); P.cyl('metal','#55504a',(x,y+1.42,z),.11,.32,None,10)
    for x,y,z,a in ((-18.6,6.6,3.4,.9),(-19.0,7.8,6.6,1.8),(-22.2,7.6,22.6,1.2)): hillkit.dish(P,x,y,z,a,surf='roofs')
    for x,y,z in ((-19.4,8.4,-9.0),(-24.0,6.2,14.2),(-18.7,6.6,31.4)): antenna(x,y,z,1.9)
    lifekit.linen(P,(-19.2,6.6+1.9,-1.2),(-19.2,6.6+1.9,3.0),[('shirt','#e4572e'),('trousers','#355c7d'),('towel','#f4e9d0','#c5473c'),('shirt','#f4e9d0'),('socks','#f2b134','#2a9d8f')])
    for z in (-1.2,3.0): P.cyl('wood','#8f8578',(-19.2,6.6+1.0,z),.04,2.0,'pole',8)
    P.put('plastic_monobloc_chair_01',(-18.9,6.2,16.2),math.pi/2,1,ratio=.2,surf='chair'); crate(P,(-18.9,6.2,17.2),.4,1.1); pot(P,(-18.5,6.2,14.0),1.4,flowers='#ff86b8'); pot(P,(-18.4,7.6,24.4),1.5,flowers='#f2b134'); pot(P,(-18.5,6.8,-11.0),1.4,flowers='#d6417f')
    P.box('plaster','#efe7d6',(-22.6,7.6+1.05,28.4),(2.0,2.1,1.6),surf='roofs'); P.box('wood','#355c7d',(-21.58,7.6+.95,28.4),(.05,1.8,.85),surf='roofs'); P.box('wcorr','#9a4c39',(-22.6,7.6+2.16,28.4),(2.4,.08,2.0),surf='roofs') # the stair up to the roof
    sphere(P,(-20.6,6.8+.42,-16.6),.42,['#2a9d8f','#f4e9d0','#e4572e','#f2b134'],'bigball')

# two tall houses that stand on the quay and look out on the street: the street has a second side, and the quay an end
W1=whole(P,-9.3,-4.6,21.4,28.2,-10.6,16.4,'corr','#c5473c',surf='port',sides=dict(s=None,n=(4.2,'auto'),e=(2.8,'auto'),w=(10.6,[(.6,.1,1.0,2.2,'door',dict(col='#e4b13c')),(2.2,.9,1.1,1.45,'win',dict(curtain='#efe7d6')),(4.0,0,2.2,2.5,'shutter',dict(col='#5d7d63')),(.6,3.5,1.0,1.5,'win'),(2.7,3.5,1.0,1.5,'win',dict(curtain='#d9d2bf')),(4.9,3.5,1.0,1.5,'win')])),roof='flat')
W2=whole(P,-9.3,-4.6,28.2,36.2,-10.6,18.4,'plaster','#e3b04f',surf='port',core=False,sides=dict(n=(16.4,'plain'),s='auto',e=(0,[(.7,1.45,1.0,1.45,'win'),(2.5,.42,1.0,2.15,'door',dict(col='#355c7d')),(4.6,.4,2.3,2.4,'shutter',dict(col='#c5473c'))]+[(.7+2.1*i,4.2+2.75*k,1.0,1.45,'win',dict(curtain=['#d9d2bf','#b9c7c9','#e2c9a6'][(i+k)%3])) for k in range(5) for i in range(4) if not(k==4 and i==3)]),w=(11.5,[(.7,.15,1.0,1.45,'win'),(4.9,.15,1.0,1.45,'win',dict(curtain='#e2c9a6')),(6.6,.15,1.0,1.45,'win')]+[(.7+2.0*i,3.2,1.0,1.5,'win',dict(curtain='#d9d2bf') if i%2 else {}) for i in range(4)])),roof='flat')
P.solid('port',(-6.97,-5.5,32.1),(2.03,5.1,3.9)); P.solid('port',(-6.97,4.36,32.1),(2.03,3.44,3.9)); P.solid('port',(-6.53,.1,32.1),(1.59,.82,3.9))
for z0,z1 in ((28.2,29.58),(32.42,36.0)): P.solid('port',(-8.6,.2,(z0+z1)/2),(.5,.72,(z1-z0)/2))
# the laundry chute: a wide mouth at the foot of the house. A ball that rolls in is in the wash
for z0,z1 in ((28.2,29.6),(32.4,36.2)): P.box('plaster','#355c7d',(-9.0,.40,(z0+z1)/2),(.6,1.02,z1-z0),surf='port')
P.poly('wood','#b98a5c',[(-9.3,-.02,29.6),(-9.3,-.02,32.4),(-8.2,-.30,32.4),(-8.2,-.30,29.6)][::-1],n=(.2,1,0)); P.of='chute'; P.poly('matte','#3a3430',[(-8.2,-.3,32.4),(-8.2,-.3,29.6),(-8.2,.95,29.6),(-8.2,.95,32.4)],n=(-1,0,0)); P.poly('wood','#a9805a',[(-9.3,-.05,29.6),(-9.3,-.05,32.4),(-8.2,-.28,32.4),(-8.2,-.28,29.6)][::-1],n=(.2,1,0)); P.poly('matte','#4a423a',[(-9.3,.90,29.6),(-9.3,.90,32.4),(-8.2,.90,32.4),(-8.2,.90,29.6)],n=(0,-1,0)); P.of=None
for z,g in ((29.6,1),(32.4,-1)): P.poly('plaster','#c9b48c',[(-9.3,-.3,z),(-8.2,-.3,z),(-8.2,.9,z),(-9.3,.9,z)],n=(0,0,g))
P.box('paint','#f4e9d0',(-9.33,.93,31.0),(.12,.10,3.0),surf='port'); P.rod('paint','#f4e9d0',(-9.27,.52,29.6),(-9.27,.52,32.4),.028,8,surf='port') # a bar: balls go in, people do not; P.dyn.append(dict(kind='decal',name='v_lavanderia',o=[-9.312,2.75,29.5],w=3.0,h=.56,yaw=-math.pi/2))
P.poly('conc','#c9c2b4',[(-9.42,-.02,28.2),(-9.42,-.02,36.2),(-9.3,-.02,36.2),(-9.3,-.02,28.2)],n=(0,1,0))

# ---------- dressing ----------
P.put('painted_wooden_bench',(-5.6,0,5.6),math.pi,1,ratio=.5,surf='bench',bits=dict(back=lambda p,c:p[1]>.72)); P.col.append(dict(t='cup',s='trash',c=[1.33,.40,-6.02],r=.235,h=.40)); P.put('metal_trash_can',(1.75,0,-6.2),.4,.9,obj=['metal_trash_can_rust'],ratio=.35,center=(0,0,0),surf='trash',solid='rest')
P.put('plastic_monobloc_chair_01',(-3.9,0,-6.15),-.45,1,ratio=.35,surf='chair'); P.put('plastic_monobloc_chair_01',(-5.0,0,-5.9),.5,1,ratio=.35,surf='chair'); P.put('plastic_monobloc_chair_01',(-6.35,0,-6.1),.35,1,ratio=.35,surf='chair')
P.put('concrete_road_barrier_02',(-8.6,0,-3.6),math.pi/2+.08,1,ratio=.07,surf='barrier'); P.put('covered_car',(-16.7+1.55,-.15,-12.6),0,1,ratio=.3,surf='car',tol=.03,most=2000)
for i,(x,z,y) in enumerate(((-9.0+.45,-6.4,0),(-8.95+.45,-6.4,.30),(-8.1,-6.45,0))): P.put('plastic_crate_02',(x,y,z),.12*i,1,ratio=.13,surf='crate',solid='tub')
P.put('potted_plant_04',(8.45,0,-6.3),1,1.3,ratio=.25,surf='plant'); P.put('potted_plant_01',(4.95-.0+.45-.35,0,-6.6),0,.9,ratio=.5) if False else None; P.put('potted_plant_04',(8.5,0,-2.0),2.2,1.0,ratio=.25,surf='plant')
P.put('water_manhole_cover',(-12.0,-.148,1.6),.3,1,ratio=.12); P.put('spray_paint_bottles',(-2.6,0,-6.45),.4,1,ratio=.3); P.put('boombox',(.9,.44,2.55),.25,.8,ratio=.25,surf='boombox',bits=dict(speaker=lambda p,c:c['t']=='rod' and c['r']>.05)); P.put('concrete_cat_statue',(9.05,.70,-.72),-1.4,1,ratio=.2,surf='cat',bits=dict(head=lambda p,c:p[1]>.16))
P.box('paint','#f4e9d0',(5.6,-9.35,28.41),(.8,.9,.05),surf='misc'); P.put('lifebuoy',(5.6,-9.35,28.52),0,.8,ratio=.12)

for x,z in ((-9.0,.6),(-1.2,6.5),(-3.9,31.0),(-9.0,18),(21.3,29.0)): P.prop('lamp',(x,0 if z<20 else -10.2,z),math.pi/2,1.25,surf='lamp',bits=dict(bulb=lambda p,c:math.hypot(p[0],p[2])>.375 and p[1]<3.5))
P.prop('boat',(-6,-11.7,41),1.2,1.5); P.prop('boat',(3.4,-11.7,40),1.9,1.3); P.prop('boat',(14.4,-11.7,41),.4,1.6); P.prop('crate',(5.2,-10.2,30.6),.3,1.15,surf='crate',tex='wood')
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
arcade(P,along('z',7.0,-9.3,6.2),-3.95,-.02,[(-7.6,1.0,-1.35,-2.14),(-5.15,1.0,-1.35,-2.14),(-1.9,1.05,-1.35,-1.64),(.55,.85,-1.35,-1.64),(2.9,.95,-1.35,-2.44),(5.0,.85,-1.35,-2.44)],.5,'rubble','#e6dccb',backs=['#5a9a9b','#e3a24a','#c96f5a','#e8dcc6'])
P.box('conc','#d2ccc0',(-1.55,-.12,7.03),(15.5,.24,.12));
for x in (-3.55,1.75): P.pipe('metal','#55606a',[(x,-.3,7.07),(x,-1.75,7.07)],.05)
for x,r in ((-9.0,.42),(-6.35,.36),(-3.2,.30),(-.45,.34)): bush(P,x,-.22,7.05,r,flowers=['#ff5f9e','#f04488','#ff86b8'] if r>.35 else None)
bed=lambda z:-10.2+(30-z)*18.5/55.5
LAMPS=[]
for i,(x,z) in enumerate(((.6,8.4),(2.9,8.4),(5.1,8.4),(1.6,11.4),(4.2,11.4))): sphere(P,(x,-.62,z),.075,['#ffe2ac'],'misc',10,6,tex='glow'); P.rod('plastic','#2b2723',(x,-.55,z),(x,-.16,z),.010,5); LAMPS.append(((x,-.85,z),26,(1,.74,.42),.12))
sphere(P,(.45,2.12,11.0),.07,['#ffe2ac'],'larder',10,6,tex='glow'); P.rod('plastic','#2b2723',(.45,2.18,11.0),(.45,2.4,11.0),.008,5); LAMPS.append(((.5,1.98,11.0),30,(1,.78,.48),.1))
for z in (8.4,11.4): P.cable((-.5,-.2,z),(5.95,-.2,z),.10,.008,6)
# posts that hold the mirador up, and a beam along its edges
for x in (MX0+.2,2.7,MX1-.2):
    for z in (9.6,13.2): P.box('wood','#8a7a68',(x,-1.95,z),(.16,3.6,.16)); P.rod('wood','#7d7468',(x,-1.1,z),(x,-.2,z-.9),.05,6)
for z in (9.6,13.28): P.box('wood','#8a7a68',((MX0+MX1)/2,-.26,z),(MX1-MX0+.1,.20,.12))
for x in (MX0-.03,MX1+.03): P.box('wood','#8a7a68',(x,-.10,10.18),(.05,.24,6.5))
P.box('wood','#9b7a52',(3.45,.004,6.97),(4.9,.012,.16)); bunting(P,(1.0,2.6,6.92),(5.92,2.6,6.92),.4,16)
for x in (1.0,5.92): P.cyl('paint','#35636b',(x,1.3,6.92),.035,2.6,'railing',8)
P.dyn+=[dict(kind='decal',name='v_empanadas',o=[1.05+.01,1.93,11.0+1.02],w=2.04,h=.36,yaw=math.pi/2)]
P.dyn.append(dict(kind='decal',name='v_menu',o=[-.25,.35,9.795],w=1.1,h=1.75,yaw=math.pi)) if False else P.dyn.append(dict(kind='decal',name='v_menu',o=[.85,.35,9.795],w=1.1,h=1.75,yaw=math.pi)); P.prop('stool',(1.75,0,10.35),.3,1.25,surf='misc'); P.prop('stool',(1.8,0,11.6),1.1,1.25,surf='misc')

P.box('plaster','#f1ead8',(-9.42,3.6,-7.13),(.24,7.2,.27),surf='yellow'); 
for i in range(3): # blind arches along the street wall
    z=9.4+i*3.6; c=['#5fa392','#e07a9a','#6e9db0','#f2b134','#c96f5a'][i%5]; y1=-1.9; r=1.25; q=[(-9.29,-12,z+r),(-9.29,-12,z-r)]+[(-9.29,y1-r+r*math.sin(math.pi*k/10),z-r*math.cos(math.pi*k/10)) for k in range(11)]; P.poly('plaster',c,q,n=(1,0,0)); P.box('ashlar','#e4d8c0',(-9.22,-6.2,z+1.8),(.30,12.0,.55))
P.box('conc','#e4ddcd',(-9.2,-.95,14.2),(.28,.22,14.4))

# ---------- the landing half-way down: a fish wall, gas bottles, a bench ----------
P.box('floor','#ffffff',(4.72,-5.35,16.6),(2.74,.5,4.08),surf='steps'); P.rail([(3.45,-5.1,18.55),(6.15,-5.1,18.55)],1.02,'railing',tint='#c5473c'); P.rail([(3.42,-5.1,14.75),(3.42,-5.1,18.55)],1.02,'railing',tint='#c5473c')
P.box('plaster','#e3a24a',(4.72,-4.0,14.1),(2.74,2.6,1.04),surf='misc'); P.box('conc','#d8d2c6',(4.72,-2.66,14.1),(2.84,.10,1.14),surf='misc')
P.dyn.append(dict(kind='decal',name='v_sol',o=[3.55,-4.95,14.632],w=2.35,h=2.15,yaw=0)); gas(P,(5.1,-5.1,14.95),3); P.prop('bench',(4.0,-5.1,16.9),math.pi/2,1,surf='seat'); pot(P,(5.95,-5.1,16.35),.9*1.25); pot(P,(3.85,-5.1,15.1),.9*1.25)
P.dyn+=[dict(kind='decal',name='v_pez',o=[8.955,-4.95,16.62],w=1.96,h=2.6,yaw=-math.pi/2)]
P.prop('lamp',(5.8,-5.1,18.2),0,1.1,surf='lamp',bits=dict(bulb=lambda p,c:math.hypot(p[0],p[2])>.33 and p[1]<3.1))

# ---------- houses on the far side of the cable car, stepping down to the port ----------
def balcony(W,u,v,w,tint='#2f4858'):
    P.box('conc','#c9c4ba',tuple(W(u+w/2,v,.42)),(w,.12,.84),-math.pi/2)
    for t in (0,1): P.rod('paint',tint,W(u,v+.9*t+.06*(1-t),.80),W(u+w,v+.9*t+.06*(1-t),.80),.022,6)
    for i in range(int(w/.22)+1): P.rod('paint',tint,W(min(w,i*.22)+u,v+.06,.80),W(min(w,i*.22)+u,v+.96,.80),.011,4)
    for q in (u,u+w): P.rod('paint',tint,W(q,v+.96,0),W(q,v+.96,.80),.022,6)
def wash(W,u,v,w,cols):
    K=['shirt','towel','trousers','shirt','socks']; linen(P,tuple(W(u,v,.55)),tuple(W(u+w,v,.55)),[(K[i%5],c,cols[(i+2)%len(cols)]) for i,c in enumerate(cols)],surf='sheet')
w3=lambda v,n,w,d=0:[(.7+i*(w-.9)/n,v,1.05,1.5,'win',dict(curtain=['#d9d2bf','#e2c9a6','#b9c7c9'][(i+d)%3])) for i in range(n)]
HILL=[(-20.5,-13.0,5.4,7.6,'plaster','#c96f5a','#a8553f'),(-13.0,-6.2,3.4,5.6,'corr','#8a5a83','#a8553f'),(-6.2,.6,1.0,6.6,'plaster','#f1ead8','#a8553f'),(.6,7.2,-1.3,6.9,'corr','#e8b13a','#9a4c39'),(7.2,13.8,-3.7,6.6,'plaster','#5a9a9b','#7c6a5c'),(13.8,20.6,-6.0,6.0,'corr','#c5473c','#a8553f'),(20.6,26.8,-8.2,5.0,'plaster','#e0c06a','#a8553f')]
WW=[]
for i,(z0,z1,y,h,tex,c,rc) in enumerate(HILL):
    w=z1-z0; low=max(0,HILL[i+1][2]+HILL[i+1][3]-y-.4) if i<6 else 0; west=[w3(3.6,3,w)+w3(.9,3,w,1),w3(3.4,3,w)+w3(.9,3,w,2),w3(4.3,3,w),w3(4.2,3,w,1)+[(.8,1.6,1.1,1.5,'win'),(2.7,1.0,1.1,2.2,'door',dict(col='#355c7d')),(4.6,1.6,1.1,1.5,'win')],w3(4.0,3,w)+[(.8,1.2,1.1,1.5,'win'),(2.6,1.0,1.1,2.2,'door',dict(col='#8c2f28')),(4.5,1.2,1.1,1.5,'win')],w3(3.6,3,w,2)+w3(1.0,3,w),w3(2.7,3,w)][i]
    w0=6.0; WW.append(whole(P,16,22,z0,z1,y,h,tex,c,surf='hill',roof='z',rise=1.25,rc=rc,foot=3.4,sides=dict(w=west,e=('door','shop')[i%2],s=(low,'auto' if y+h>0 and h-low>2.62 else [(.38,1.02,.85,.66,'win'),(w0-1.23,1.02,.85,.66,'win')] if h-low>1.75 else 'plain') # clear of the neighbour's roof, which is highest in the middle
         if i<6 else 'auto',n='plain' if i==0 else None)))
for i,(z0,z1,y,h,tex,c,rc) in enumerate(HILL): # a little round window or a vent under each ridge, on the side that looks down the hill
    if i<6: P.rod('paint','#efe7d6',(19,y+h+.42,z1-.02),(19,y+h+.42,z1+.05),.36,20,surf='hill'); P.poly('glass','#26323c',[(19+.27*math.cos(2*math.pi*k/14),y+h+.42+.27*math.sin(2*math.pi*k/14),z1+.056) for k in range(14)],n=(0,0,1)); P.box('paint','#efe7d6',(19,y+h+.42,z1+.06),(.04,.54,.02)); P.box('paint','#efe7d6',(19,y+h+.42,z1+.06),(.54,.04,.02))
P.dyn+=[dict(kind='decal',name='v_carros',o=list(WW[6]['w'](.2,.55,.012)),w=5.8,h=1.95,yaw=-math.pi/2)]
wash(WW[1]['w'],.4,3.1,3.2,['#f4e9d0','#e4572e','#7fc3c8','#f2b134','#f4e9d0']); P.dyn+=[dict(kind='decal',name='v_pulpo',o=list(WW[2]['w'](.15,.15,.012)),w=6.3,h=3.95,yaw=-math.pi/2)]
balcony(WW[3]['w'],2.0,.9,2.6); wash(WW[3]['w'],3.6,3.9,2.6,['#e07a9a','#f4e9d0','#2a9d8f','#f4e9d0']); balcony(WW[4]['w'],1.9,.9,2.6); wash(WW[5]['w'],.5,3.3,3.0,['#f2b134','#f4e9d0','#355c7d','#f4e9d0','#e07a9a'])
# the back lane: a landing at every back door, and steps between them, from the quay to the top. A high stone wall on the other side, with houses on it
LX0,LX1=21.9,25.08; RISERS=['#e4572e','#f2b134','#2a9d8f','#355c7d','#e07a9a','#f4e9d0']
for i,(z0,z1,y,h,tex,c,rc) in enumerate(HILL):
    yn=HILL[i+1][2] if i<6 else -10.2; n=round((y-yn)/.17); run=.29; L=n*run; top=y+4.6
    P.box('cobble','#d6d0c4',((LX0+LX1)/2,(y+yn-1.2)/2,(z0+z1-L)/2),(LX1-LX0,y-yn+1.2,z1-L-z0),surf='lane',faces='+y+z')
    P.stairs('conc','#cfc9bd',LX0,LX1,z1-L,y,n,-(y-yn)/n,run,1,'lane',risers=None if i%2 else RISERS[i%3:]+RISERS[:i%3])
    zb=z1 if i<6 else 31.4; P.box('rubble' if i not in(3,) else 'plaster','#d8cfc0' if i!=3 else '#e8dcc6',(26,(top+yn-1.4)/2,(z0+zb)/2),(2.0,top-yn+1.4,zb-z0),surf='whale' if i==3 else 'garden',faces='-x+z-z+y')
    P.box('conc','#d8d2c6',(25.0,top+.05,(z0+zb)/2),(.34,.14,zb-z0+.02),surf='garden'); P.rod('paint','#2f4858',(24.93,y+.9,z1-L),(24.93,yn+.9,z1),.024,7)
    for e in (.02,.5,.98): P.rod('paint','#2f4858',(24.93,y+.9-(y-yn)*e,z1-L+L*e),(25.0,y+.82-(y-yn)*e,z1-L+L*e),.018,6)
    for k in range(3): bush(P,25.45,top+.05,z0+(k+.5)*(zb-z0)/3+R.uniform(-.5,.5),R.uniform(.38,.62),flowers=['#ff5f9e','#f04488','#ff86b8'] if (i+k)%2 else None)
    P.box('scrub','#c9c4ae',(28.6,top-.1,(z0+zb)/2),(5.2,.2,zb-z0),surf='garden',faces='+y+z') if i<6 else P.box('scrub','#c9c4ae',(28.6,top-.6,(z0+zb)/2),(5.2,1.2,zb-z0),surf='garden',faces='+y+z')
for i,(z0,z1,y,h,tex,c,rc) in enumerate(HILL): P.box('rubble','#d8cfc0',(28.8,y+.6,(z0+(z1 if i<6 else 31.4))/2),(5.6,7.4,(z1 if i<6 else 31.4)-z0),surf='garden',faces='+z+x') # what the gardens above the lane stand on
up=[('corr','#6e9db0',6.4),('plaster','#e07a5a',7.6),('plaster','#7fae9f',6.2),('corr','#d9a441',8.0),('plaster','#c7a0ae',6.6),('plaster','#efe3cf',7.4),('corr','#5f8fb4',6.6)]
for i,(z0,z1,y,h,tex,c,rc) in enumerate(HILL):
    a,b,hh=up[i]; d=.35 if i%2 else 0; whole(P,27.0+d,33,z0+.5,z1-.3 if i<6 else 27.6,y+4.55,hh,a,b,surf='garden',roof='x' if i%2 else 'z',rc=['#7c6a5c','#a8553f','#8d8a84'][i%3],sides=dict(w='door',e=None,n='plain',s='auto'))
whole(P,22.0,28.5,-23.5,-16.98,5.4,7.0,'corr','#3f8f86',surf='garden',roof='x',rc='#9a4c39',sides=dict(n=None,e=None,w=None,s='door')) # the lane ends at a house
EW=lambda u,v,d:(25.0-d,v,u)
for i,(z0,z1,y,h,tex,c,rc) in enumerate(HILL):
    top=y+4.6; zb=z1 if i<6 else 31.0
    for k in range(3): a=z0+.4+(zb-z0)*k/3+R.uniform(0,.6); 0 if i==3 and k<2 else ivy(P,EW,a,a+R.uniform(1.0,1.7),top+.08,R.uniform(1.8,3.4),flowers=[None,['#ff5f9e','#f04488','#ff86b8'],['#f2b134','#ffd36a']][(i+k)%3])
for i,(col,a,b) in enumerate((('#7fae9f',.3,3.6),('#e0a08a',.2,3.0),('#efc46a',.3,2.7),('#f4e9d0',9,9),('#8fb8d0',.2,2.6),('#e3a4b4',.2,2.6),('#7fc3b8',.3,2.4))): # painted stretches of wall beside the landings
    z0,y=HILL[i][0],HILL[i][2]
    if a<9: P.box('plaster',col,(24.985,y+1.15,z0+(a+b)/2),(.03,2.3,b-a),surf='garden',faces='-x+y+z-z'); P.box('plaster','#f4e9d0',(24.965,y+2.33,z0+(a+b)/2),(.07,.08,b-a+.06),surf='garden',faces='-x+y-y+z-z')
P.dyn+=[dict(kind='decal',name='v_gatos',o=[24.985,2.75,-9.9],w=3.8,h=2.1,yaw=-math.pi/2),dict(kind='decal',name='v_pez',o=[24.985,.35,-3.0],w=1.7,h=2.25,yaw=-math.pi/2),dict(kind='decal',name='v_sardinas',o=[24.985,-7.75,22.75],w=5.4,h=1.75,yaw=-math.pi/2),dict(kind='decal',name='v_escala',o=[24.985,-5.6,16.6],w=3.6,h=2.0,yaw=-math.pi/2)]
def lanedoor(z,y,col,w=1.05,h=2.15): # a garden door in the long wall
    P.box('conc','#d8d2c6',(24.97,y+h/2+.06,z),(.14,h+.36,w+.42),surf='garden'); P.box('wood',col,(24.89,y+h/2,z),(.06,h,w),surf='garden'); P.box('conc','#c9c4ba',(24.80,y+.05,z),(.4,.10,w+.3),surf='garden')
    for q in (-.25,.25): P.box('wood',tone(col,-.25),(24.855,y+h/2,z+q*w),(.02,h-.2,.03),faces='-x+z-z')
    P.box('chrome','#c9b27a',(24.84,y+1.0,z+w*.36),(.05,.14,.04))
for z,y,col in ((-18.6,5.4,'#7fae9f'),(-11.4,3.4,'#c5473c'),(12.0-3.0,-3.7,'#3f7fb0'),(21.6,-8.2,'#e4b13c')): lanedoor(z,y,col)
# lamps on the backs of the houses: the lane is in the shade most of the day
for z,y in ((-11.4,3.4),(-5.4,1.0),(1.8,-1.3),(8.6,-3.7),(14.2,-6.0),(21.9,-8.2)):
    P.box('metal','#2f3a40',(22.10,y+2.95,z),(.12,.10,.10),surf='hill'); P.rod('metal','#2f3a40',(22.1,y+2.97,z),(22.42,y+2.97,z),.016,6,surf='hill'); P.cyl('metal','#2f3a40',(22.42,y+2.90,z),.13,.09,'hill',12,r2=.05); sphere(P,(22.42,y+2.80,z),.075,['#ffe2ac'],'hill',10,6,tex='glow'); LAMPS.append(((22.55,y+2.55,z),50,(1,.80,.52),.15))
P.dyn.append(dict(kind='decal',name='tagA',o=[24.992,-9.6,30.9],w=2.9,h=1.85,yaw=-math.pi/2))
# a little shrine in the wall, the kind drivers leave flowers at
P.box('plaster','#f4e9d0',(24.96,-4.65,14.7),(.16,1.5,1.1),surf='garden'); P.box('plaster','#3f7fb0',(24.90,-4.6,14.7),(.06,1.1,.74),faces='-x+y-y+z-z'); P.box('conc','#d8d2c6',(24.78,-5.2,14.7),(.42,.10,1.2),surf='garden'); sk.lathe(P,'paint','#2a6f97',(24.78,-5.15,14.7),[(.15,0),(.14,.12),(.10,.32),(.085,.42),(.04,.48)],'garden',12); sk.egg(P,'paint','#c98f6a',(24.77,-4.62,14.7),(.062,.075,.062),0,'garden',10,6); sk.egg(P,'paint','#f4e9d0',(24.795,-4.60,14.7),(.066,.092,.082),0,'garden',10,6); sk.ring(P,'chrome','#e0b04a',(24.84,-4.58,14.7),.14,.012,'garden','z',-math.pi/2,18,5); slab(P,'roof','#ffffff',[(24.52,-3.86,14.05),(24.52,-3.86,15.35),(25.0,-3.66,15.35),(25.0,-3.66,14.05)],.05)
for q in (-.42,.42): pot(P,(24.72,-5.15,14.7+q),.55,flowers='#e4572e')
# what hangs and stands in the lane
P.dyn.append(dict(kind='decal',name='v_ballena',o=[24.992,-.75,1.0],w=5.9,h=3.6,yaw=-math.pi/2)); sk.tyres(P,24.35,-3.7,7.55,'tyres',5); yardkit.wallbell(P,(22.0,-6.0+2.75,15.2),math.pi/2,'lanebell',.21,.62)
for (z,y,q) in ((-10.6,3.4,[('sheet','#f4e9d0','#7fc3c8'),('shirt','#e4572e'),('sheet','#f4e9d0','#e07a9a')]),(9.4,-3.7,[('shirt','#f2b134'),('sheet','#f4e9d0','#2a9d8f'),('towel','#f4e9d0','#c5473c'),('shirt','#7fc3c8')]),(21.4,-8.2,[('trousers','#355c7d'),('sheet','#f4e9d0','#e07a9a'),('shirt','#f4e9d0'),('socks','#c5473c','#f4e9d0')])): linen(P,(22.0,y+3.45,z),(25.0,y+3.3,z+.25),q,surf='sheet',sag=.12)
# Carmen's line: low, along the wall of the green house, with a basket under it
for z in (7.35,9.55): P.rod('metal','#55606a',(22.0,-3.7+1.98,z),(22.62,-3.7+1.98,z),.014,6,surf='hill')
linen(P,(22.6,-3.7+1.98,7.35),(22.6,-3.7+1.98,9.55),[('towel','#f4e9d0','#2a9d8f'),('shirt','#e07a9a'),('towel','#7fc3c8','#f4e9d0')],surf='sheet',sag=.03)
S('basket','the washing basket','wood',risk=3); sk.lathe(P,'wood','#d8b482',(22.55,-3.7,9.9),[(.20,0),(.25,.02),(.29,.30),(.31,.32),(.27,.32),(.24,.06)],'basket',16)
for k in range(5): sk.egg(P,'matte',['#f4e9d0','#e4572e','#7fc3c8','#f4e9d0','#f2b134'][k],(22.55+.10*math.cos(k*2.2),-3.7+.31,9.9+.10*math.sin(k*2.2)),(.13,.07,.11),k,'basket',8,5)
gas(P,(22.35,1.0,-4.2),2,math.pi/2); gas(P,(22.35,-8.2,22.8),2,math.pi/2)
for i,(x,z,y) in enumerate(((24.6,-16.75,5.4),(22.5,-10.7,3.4),(24.6,-5.2,1.0),(22.5,1.4,-1.3),(24.6,2.6,-1.3),(22.45,10.9,-3.7),(22.5,16.5,-6.0),(24.6,21.3,-8.2))): pot(P,(x,y,z),1.35+.25*(i%3),flowers=['#d6417f','#ff86b8','#c2378f'][i%3])
for i,(x,z,y) in enumerate(((24.5,-12.3,3.4),(24.45,-12.2,3.86),(24.5,15.6,-6.0),(24.5,-3.6,1.0))): crate(P,(x,y,z),.3*i,1.15)
for z,y in ((-10.5,3.4),(2.9,-1.3),(16.5,-6.0)): P.prop('lamp',(24.65,y,z),0,1.0,surf='lamp',bits=dict(bulb=lambda p,c:math.hypot(p[0],p[2])>.3 and p[1]<2.8))
P.box('conc','#c9c2b4',(15.6,bed(2)-.72,2.25),(.8,1.0,math.hypot(55.5,18.5)),pitch=.3217,faces='+y+z-z+x') # the footpath beside the rails
P.rod('paint','#2f4858',(15.25,bed(29)+.75,29),(15.25,bed(-24)+.75,-24),.025,6)
for z in range(-24,30,3): P.rod('paint','#2f4858',(15.25,bed(z)-.3,z),(15.25,bed(z)+.75,z),.02,5)

# ---------- the cable car: a stop at the foot with buffers, and a dark mouth at the top. The gate across it is in world.js
def stop_():
    for x in (11.15,15.65): P.box('wood','#b98a5c',(x,-8.35,28.75),(.20,3.7,.20),surf='station'); P.box('ashlar','#cfc6b4',(x,-9.95,28.75),(.42,.5,.42),surf='station')
    P.box('wood','#b98a5c',(13.4,-6.45,28.75),(4.9,.22,.24),surf='station'); slab(P,'wcorr','#c5473c',[(10.8,-6.55,29.75),(16.0,-6.55,29.75),(16.0,-6.1,27.75),(10.8,-6.1,27.75)],.06)
    P.box('paint','#1f4f73',(13.4,-5.75,28.80),(4.2,.72,.10),surf='station'); P.dyn.append(dict(kind='decal',name='v_ascensor',o=[11.35,-6.09,28.852],w=4.1,h=.68,yaw=0))
    P.dyn.append(dict(kind='decal',name='v_ascensor',o=[15.45,-6.09,28.748],w=4.1,h=.68,yaw=math.pi))
    P.box('conc','#c9c2b4',(13.4,-10.1,31.0),(3.6,.24,2.0),surf='station')
    for x in (12.5,14.3): P.box('wood','#8a7a68',(x,-9.55,31.75),(.34,.95,.34),surf='station'); P.rod('paint','#c5473c',(x,-9.45,31.58),(x,-9.45,31.40),.17,14,surf='station'); P.rod('metal','#55606a',(x,-9.45,31.40),(x,-9.45,31.36),.21,14,surf='station')
    P.box('wood','#8a7a68',(13.4,-9.35,31.78),(2.3,.24,.2),surf='station')
stop_()
for x0,x1 in ((11.3,11.85),(14.95,16.02)): P.box('ashlar','#d8cdb8',((x0+x1)/2,8.0,-18.2),(x1-x0,8.4,2.4),surf='station')
P.box('ashlar','#d8cdb8',(13.66,11.0,-18.2),(4.72,2.4,2.4),surf='station'); P.box('conc','#e4ddcd',(13.4,9.95,-16.98),(3.5,.26,.14),surf='station'); P.poly('matte','#0b0c10',[(11.85,4,-19.4),(14.95,4,-19.4),(14.95,9.85,-19.4),(11.85,9.85,-19.4)],n=(0,0,1)); P.box('conc','#d8d2c6',(13.66,12.27,-18.2),(4.9,.16,2.7),surf='station')
for x,n in ((11.85,1),(14.95,-1)): P.box('glow','#ffcf8a',(x+n*.04,8.2,-18.0),(.08,.14,.7))
P.dyn.append(dict(kind='decal',name='v_ascensor',o=[11.55,10.5,-16.985],w=3.9,h=.65,yaw=0)); bush(P,12.2,12.35,-17.4,.55); bush(P,14.9,12.35,-17.5,.7)

S('hoarding','the fence round the road works','tin',risk=1); S('parada','the bus stop','metal',risk=4)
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
for z,f in ((-17.2,-1),(36.2,1)): # road works take one lane and both pavements. The gate over the other lane is in world.js: it swings open for the 802
    for x in (-14.9,-13.3): P.put('concrete_road_barrier_02',(x,-.15,z),.04,1,ratio=.035,surf='barrier')
    for x in (-15.55,-12.55): P.cyl('paint','#f07030',(x,.10,z-f*.55),.16,.5,'barrier',10,r2=.03); P.cyl('paint','#f4e9d0',(x,.16,z-f*.55),.105,.10,None,10,r2=.08); P.box('matte','#2a2622',(x,-.13,z-f*.55),(.38,.04,.38))
    zh=z-f*.62*-1; P.box('corr','#3f7f83' if f<0 else '#c5473c',(-14.92,1.5,zh),(5.3,3.1,.07),surf='hoarding'); P.box('wood','#b98a5c',(-14.92,3.08,zh),(5.4,.10,.14),surf='hoarding')
    for x in (-17.5,-15.8,-14.0,-12.35): P.box('wood','#8a7a68',(x,1.5,zh-f*.09),(.10,3.1,.10),surf='hoarding')
    P.dyn.append(dict(kind='decal',name='v_obras',o=[-16.9 if f<0 else -12.9,.75,zh-f*.045],w=4.0,h=1.7,yaw=0 if f<0 else math.pi))
    P.box('wood','#b98a5c',(-16.6,.42,z),(1.7,.84,.5),surf='barrier'); pot(P,(-16.95,.84,z),.8*1.25); pot(P,(-16.25,.84,z),.8*1.25); P.cyl('paint','#355c7d',(-9.62,.65,z),.08,1.6,'barrier',12)
P.prop('noentry',(-12.55,-.15,-17.05),0,1,surf='misc'); P.prop('noentry',(-12.55,-.15,36.0),math.pi,1,surf='misc')

# ---------- the street: shop fronts, a painted sea wall ----------
wave=['#2a9d8f','#355c7d','#7fc3c8','#e4572e','#f2b134','#e07a9a']
for i in range(9): # waves along the sea wall
    z=7.95+i*1.56; c=wave[(i*5)%6]; r=.52; q=[(-9.452,.0+r*math.sin(math.pi*k/8),z+.76*math.cos(math.pi*k/8)) for k in range(9)]; P.poly('paint',c,q[::-1],n=(-1,0,0)); q=[(-9.456,.0+r*.55*math.sin(math.pi*k/8),z+.42*math.cos(math.pi*k/8)) for k in range(9)]; P.poly('paint','#f4e9d0',q[::-1],n=(-1,0,0))
for a,b in ((7,21.4),(36.2,46)): P.box('conc','#e4ddcd',(-9.3,.70,(a+b)/2),(.38,.07,b-a),surf='misc')
for z,w,cols in ((20.4,3.0,['#2a9d8f','#f3ead8']),(28.6,2.6,['#f2b134','#f3ead8']),(11.8,2.4,['#d43d34','#f3ead8'])):
    L=lambda u,v,d,z=z:Vector((-17.6+d,v,z-u)); P.awning(L,.2,3.05,w,1.0,cols,'toldo')
for z,n in ((3.6,'v_pan'),(-3.0,'v_relojes')): P.dyn.append(dict(kind='decal',name=n,o=[-17.59,2.98,z],w=2.6,h=.62,yaw=math.pi/2))

# ---------- the lower street: things to throw at ----------
S('net','the net under the hoop','cloth',call=False); sk.basket(P,-16.75,2.55,15.6,'hoop',R=.38,h=.58,arm=(-17.6,2.75,15.6)); P.solidcyl('net',(-16.75,2.04,15.6),.36,.055); sk.disc(P,'matte','#d8cfb8',(-16.75,2.096,15.6),.33,flat=True); P.box('paint','#f4e9d0',(-17.52,3.05,15.6),(.08,.95,1.3),surf='calle')
for a,b,c,d in ((2.85,.62,.05,0),(3.25,.62,.05,0),(3.05,.05,.45,-.285),(3.05,.05,.45,.285)): P.box('paint','#e4572e',(-17.475,a,15.6+d),(.012,c,b),faces='+x')
def gull(o,yaw):
    x,y,z=o; T=sk.turn(o,yaw); P.box('conc','#d2ccc0',(x,y+.05,z),(.34,.12,.34),surf='gull'); e=lambda c,p,r,s='gull':sk.egg(P,'paint',c,T(*p),r,yaw,s,12,8)
    P.tag('gull.beak',"the gull's beak",'stone'); e('#f1ede2',(0,.36,0),(.125,.13,.22)); e('#f1ede2',(0,.58,.15),(.085,.095,.10)); e('#f1ede2',(0,.47,.10),(.085,.13,.09))
    for q in (-1,1): e('#8d979b',(q*.105,.39,-.05),(.035,.095,.23)); P.rod('paint','#e4a13c',T(q*.05,.10,.02),T(q*.05,.26,.02),.018,7,surf='gull'); e('#1c1b2e',(q*.068,.61,.19),(.016,.020,.020))
    P.rod('paint','#e4a13c',T(0,.57,.23),T(0,.55,.36),.028,9,surf='gull.beak'); e('#3a3f44',(0,.36,-.24),(.06,.04,.10))
gull((-9.3,.73,11.6),-math.pi/2)
# the cobbler's boot, on an iron arm
P.rod('metal','#3a3f44',(-17.6,3.95,24.0),(-16.45,3.95,24.0),.028,8,surf='boot'); P.rod('metal','#3a3f44',(-17.6,3.45,24.0),(-16.9,3.95,24.0),.016,6,surf='boot')
sk.lathe(P,'paint','#7a3b26',(-16.75,2.95,24.0),[(.15,0),(.165,.25),(.19,.55),(.205,.78)],'boot',14); sk.ring(P,'paint','#e4b13c',(-16.75,3.72,24.0),.20,.03,'boot',seg=16); sk.egg(P,'paint','#7a3b26',(-16.60,2.90,24.0),(.36,.15,.155),0,'boot'); P.box('matte','#2b2622',(-16.60,2.76,24.0),(.74,.06,.29),surf='boot'); P.box('matte','#2b2622',(-16.86,2.69,24.0),(.2,.1,.27),surf='boot'); sk.disc(P,'matte','#22150f',(-16.75,3.735,24.0),.185,flat=True)
for x in (-16.86,-16.64): P.rod('metal','#55606a',(x,3.72,24.0),(x,3.95,24.0),.010,6)
for i in range(4): P.rod('paint','#f4e9d0',(-16.56,3.08+i*.13,23.90),(-16.56,3.12+i*.13,24.10),.012,6)
# frying pans in front of the hardware shop
P.rod('metal','#3a3f44',(-17.35,2.62,26.7),(-17.35,2.62,28.5),.022,8,surf='calle')
for z in (26.75,28.45): P.rod('metal','#3a3f44',(-17.6,2.62,z),(-17.33,2.62,z),.018,7,surf='calle')
for z,r in ((27.05,.17),(27.6,.23),(28.15,.19)): y=2.62-.34-r; P.rod('metal','#2f3236',(-17.36,y,z),(-17.31,y,z),r,20,surf='pans'); sk.disc(P,'metal','#8d979b',(-17.309,y,z),r*.86,math.pi/2); sk.disc(P,'metal','#2f3236',(-17.361,y,z),r,-math.pi/2); P.rod('wood','#8a5a3a',(-17.335,y+r-.02,z),(-17.335,2.62,z),.018,8,surf='pans')
barrel(P,(-16.5,0,19.6),.40,.86,'washtub','#8d979b','#5f8fb4',22); S('suds','the soap suds','cloth',call=False); P.solidcyl('suds',(-16.5,.20,19.6),.37,.16); sk.disc(P,'matte','#e6f0f4',(-16.5,.365,19.6),.375,flat=True); [sk.egg(P,'matte','#ffffff',(-16.5+.2*math.cos(i*2.1),.37,19.6+.2*math.sin(i*2.1)),(.09,.05,.09),0,'suds',8,5) for i in range(5)]; P.prop('bench',(-17.0,0,11.0),math.pi/2,1,surf='bench'); P.prop('stool',(-16.9,0,25.2),.3,1.25,surf='misc')
for z,k in ((9.2,1.7),(13.2,1.4),(21.2,1.6),(30.4,1.5),(33.6,1.7)): pot(P,(-17.25,0,z),k,flowers=['#d6417f','#ff86b8','#c2378f'][int(z)%3])
bunting(P,(-17.5,5.3,10.5),(-9.3,4.6,21.6),1.0,22); bunting(P,(-17.5,5.2,19.5),(-9.3,5.0,27.5),1.0,22); bunting(P,(-17.5,5.6,33),(-9.3,5.2,28.8),.9,20)
for i in range(7): P.box('paint','#e6e2d6',(-15.1+i*.86,-.1465,24.6),(.46,.004,2.2),faces='+y')
P.put('water_manhole_cover',(-13.4,-.148,17.6),.9,1,ratio=.12)

P.cyl('paint','#2f4858',(-9.12,1.25,1.75),.035,2.5,'parada',10); P.box('paint','#1f4f73',(-9.12,2.28,1.75),(.05,.62,.62),surf='parada'); P.box('paint','#f4e9d0',(-9.12,1.45,1.75),(.03,.44,.30),surf='parada')
for g in (-1,1): P.dyn.append(dict(kind='decal',name='v_parada',o=[-9.12+g*.027,1.98,1.75+g*.3],w=.6,h=.6,yaw=g*math.pi/2))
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
P.dyn.append(dict(kind='decal',name='v_volantin',o=[2.612,4.35,-11.9],w=1.5,h=1.5,yaw=math.pi/2)); P.dyn.append(dict(kind='decal',name='v_volantin',o=[4.988,3.9,-13.7],w=1.9,h=1.9,yaw=-math.pi/2)); P.box('plaster','#f1ead8',(4.97,6.2,-11.5),(.14,.26,9.0),surf='blue')

# ---------- on the roofs above the square: tanks, washing, a chair with the best view ----------
S('tank','the water tank on the roof','plastic',risk=3)
def tank(x,y,z,c='#2d3f55'):
    P.cyl('plastic',c,(x,y+.98,z),.56,1.1,'tank',20); P.cyl('plastic',tone(c,.12),(x,y+1.58,z),.56,.12,'tank',20,r2=.22); P.box('wood','#8a7a68',(x,y+.37,z),(1.15,.10,1.15),surf='tank')
    for a in (-.46,.46):
        for b in (-.46,.46): P.box('wood','#8a7a68',(x+a,y+.16,z+b),(.10,.34,.10),surf='tank')
for a in ((-7.9,7.2,-14.6),(1.3,8.6,-14.4),(9.2,6.3,-14.5),(-8.4,5.8,22.6),(-5.7,7.8,34.9)): tank(*a)
sheets(P,(-7.6,7.2,-10.2),(-4.4,7.2,-10.2),1.9,(('#f4e9d0','#e4572e'),('#f4e9d0','#355c7d'),('#7fc3c8','#f4e9d0'))); P.put('plastic_monobloc_chair_01',(-1.7,8.6,-9.2),0,1,ratio=.2,surf='chair'); crate(P,(-.9,8.6,-9.0),.4,1.1); pot(P,(-2.6,8.6,-8.0),1.5); pot(P,(5.6,6.3,-7.7),1.4,flowers='#f2b134'); crate(P,(6.6,6.3,-9.0),.2,1.1)
for x,y,z in ((-5.2,7.2,-15.2),(9.6,6.3,-10.6),(-6.0,5.8,27.2)): P.box('brick','#ffffff',(x,y+.55,z),(.5,1.2,.5),surf='roofs'); P.box('conc','#c9c4ba',(x,y+1.18,z),(.62,.08,.62),surf='roofs'); P.cyl('metal','#55504a',(x,y+1.37,z),.11,.32,None,10)

# ---------- on the roofs and the quay ----------
def antenna(x,y,z,h=1.6):
    P.rod('chrome','#9aa1a4',(x,y,z),(x,y+h,z),.018,6); P.rod('chrome','#9aa1a4',(x-.5,y+h-.1,z),(x+.5,y+h-.1,z),.01,5)
    for i in range(5): P.rod('chrome','#9aa1a4',(x-.4+i*.2,y+h-.1,z-.28+.03*i),(x-.4+i*.2,y+h-.1,z+.28-.03*i),.007,4)
rooftop()
for z0,z1,ys in ((-2.05,5.05,(3.80,5.74)),(-9.65,-2.35,(4.5,6.44)),(5.35,12.45,(4.3,6.2)),(12.75,20.85,(3.5,5.42)),(21.15,29.85,(3.8,5.76))): # bands along the west street
    for y in ys: P.box('plaster','#efe7d6',(-17.52,y,(z0+z1)/2),(.22,.13,z1-z0),surf='across')
for x,z in ((-7.4,8.2),(-2.6,11.0),(-4.2,15.6),(.6,20),(4.8,24)): antenna(x,roofy(x,z),z)
for x,y,z in ((-4.2,7.2,-8.4),(1.9,8.6,-9.4),(6.2,6.3,-14.6),(9.9,7.4,-2.0),(-8.6,7.8,29.6)): antenna(x,y,z,1.9)
for x,y,z,a in ((-8.6,7.2,-8.0,.3),(9.7,6.3,-8.2,-.5),(-5.3,5.8,24.6,-.6)): hillkit.dish(P,x,y,z,a,surf='roofs')
for x,z,a in ((-4.6,10.0,.3),(-7.8,17.6,-.4),(1.2,16.4,.2),(-2.8,24.6,.5)): hillkit.dish(P,x,roofy(x,z)-.03,z,a,surf='roofs')
for x,z,c in ((-8.0,11.4,'#7c6a5c'),(-5.6,18.6,'#9a4c39'),(2.4,20.2,'#7c6a5c'),(3.0,25.0,'#7c6a5c'),(-3.4,26.4,'#9a4c39')): y=roofy(x,z)-.2; P.box('brick','#ffffff',(x,y+.65,z),(.5,1.3,.5),surf='roofs'); P.box('conc','#c9c4ba',(x,y+1.33,z),(.62,.08,.62),surf='roofs'); P.cyl('metal','#55504a',(x,y+1.52,z),.11,.32,None,10)
for x0,z0,z1,y in ((-8.6,15.4,19.6,-4.0),): # washing between two roofs
    sheets(P,(-7.0,roofy(-7,18.6),18.6),(-3.0,roofy(-3,18.6),18.6),1.9,(('#f4e9d0','#e07a9a'),('#f4e9d0','#355c7d'),('#7fc3c8','#f4e9d0')),surf='misc')
for x0,x1,z,y,t in ((-9.3,-3.8,13.6,-3.6,'#efe7d6'),(-3.8,1.4,13.6,-3.3,'#355c7d'),(1.4,3.3,13.6,-3.7,'#efe7d6')): # a row of small windows where one row of houses looks over the next
    n=max(1,int((x1-x0)/1.7))
    for i in range(n): x=x0+(i+.5)*(x1-x0)/n; P.box('paint',t,(x,y-.72,z+.02),(1.1,.78,.06)); P.poly('glass','#26323c',[(x-.46,y-1.02,z+.066),(x+.46,y-1.02,z+.066),(x+.46,y-.42,z+.066),(x-.46,y-.42,z+.066)],P.pane(),n=(0,0,1)); P.box('paint',t,(x,y-.72,z+.045),(.05,.60,.06)); P.box('wood','#8a5a3a',(x,y-1.15,z+.10),(1.2,.07,.2))
# ---------- the quay: fish shops, a jetty, containers ----------
P.lite=True; W=P.facade('plaster','#f2d9a0',(-4.6,-10.2,28.38),5.2,2.62,0,[(.5,0,1.9,2.2,'shutter',dict(col='#3f7f83')),(2.75,.1,.95,2.1,'door',dict(col='#c5473c')),(4.0,.95,.9,1.05,'win')],.18,'puerto'); P.awning(W,.35,2.5,2.2,.9,['#2a6f97','#f3ead8'],'puerto',.35)
W=P.facade('plaster','#7fc3c8',(.6,-10.2,28.38),5.47,2.62,0,[(.4,.95,.9,1.05,'win'),(1.7,.1,.95,2.1,'door',dict(col='#355c7d'))],.18,'puerto'); P.lite=False
P.dyn.append(dict(kind='decal',name='v_caleta',o=[-1.75,-7.93,28.395],w=2.2,h=.32,yaw=0)); P.dyn.append(dict(kind='decal',name='v_pescado',o=[3.75,-9.85,28.395],w=1.55,h=2.0,yaw=0)) 
# toys: a tub, a bell, a boat upside down, an anchor, a buoy on a derrick, fish on a line, two containers
S('ice','the ice in the fish tub','cloth',call=False)
def tub(o,surf='fishtub',r=.52,h=.84): # half full of ice: soft for a ball, and nobody who jumps in gets stuck
    x,y,z=o; barrel(P,o,r,h,surf,'#2f7fb0','#f4e9d0',22); sk.disc(P,'matte','#d3e6ea',(x,y+.34,z),r-.03,flat=True); P.solidcyl('ice',(x,y+.19,z),r-.03,.15)
    for i in range(4): sk.egg(P,'metal','#9fb4bd',(x-.2+.13*i,y+.36,z-.1+.09*(i%3)),(.17,.04,.06),i*.9,'ice',9,6)
tub((-2.0,-10.2,31.4)); bellframe(P,(1.4,-10.2,34.9),math.pi,2.25,'harbell','#c5473c')
def hull(o,yaw,l=4.4,w=1.7,h=.95):
    T=sk.turn(o,yaw); n,m=14,9; A=[];N=[]
    for i in range(n+1):
        t=i/n; b=math.sin(math.pi*min(1,.10+t*.95))**.55*(1 if t<.86 else 1-(t-.86)*4.6); b=max(.03,b); row=[];nr=[]
        for k in range(m):
            a=math.pi*k/(m-1); row.append(T((t-.5)*l,.34+h*b**.45*math.sin(a)**.8*(.72+.28*b),w/2*b*math.cos(a))); nr.append(tuple(T((t-.5)*.5,math.sin(a)+.05,math.cos(a))[j]-o[j] for j in range(3)))
        A.append(row); N.append(nr)
    for j,c in ((0,'#2a6f97'),(1,'#f4e9d0')): # blue bottom, white band along the gunwale
        ks=range(m) if j==0 else None
    sk.grid(P,'wood','#5f9fc4',A,N,False,2.0); P.part('hull',[t for i in range(n) for k in range(m-1) for t in ([A[i][k],A[i+1][k],A[i+1][k+1]],[A[i][k],A[i+1][k+1],A[i][k+1]])])
    for k in (0,m-1): sk.tube(P,'paint','#f4e9d0',[A[i][k] for i in range(0,n+1,2)],.045,'hull',7,2)
    sk.tube(P,'paint','#c5473c',[tuple(v+(.03 if j==1 else 0) for j,v in enumerate(A[i][m//2])) for i in range(0,n+1,2)],.05,'hull',7,2)
    for d in (-1.25,1.2):
        P.box('wood','#8a7a68',T(d,.30,0),(.14,.12,1.7),yaw,surf='hull')
        for q in (-1,1): P.rod('wood','#8a7a68',T(d,.28,q*.7),T(d-.12,0,q*.8),.04,7,surf='hull'); P.rod('wood','#8a7a68',T(d,.28,q*.7),T(d+.12,0,q*.8),.04,7,surf='hull')
    for e in (0,n): c=[sum(q[j] for q in A[e])/m for j in range(3)]; g=T(-9 if e==0 else 9,0,0); P.poly('wood','#5f9fc4',A[e],n=tuple(g[j]-o[j] for j in range(3)))
    P.poly('matte','#2b2723',[A[i][0] for i in range(n+1)]+[A[i][m-1] for i in range(n,-1,-1)],n=(0,-1,0))
hull((4.6,-10.2,33.3),.12)
P.dyn.append(dict(kind='decal',name='v_colibri',o=[-3.5,-9.6,46.08],w=5.6,h=5.8,yaw=math.pi)) # on the sea wall of the headland
def anchor(o,yaw):
    T=sk.turn(o,yaw); g=lambda x,y,z:T(x,y,z-y*.22); c='#3a4a58'; P.rod('metal',c,g(0,.18,0),g(0,1.95,0),.075,10,surf='anchor'); P.rod('metal',c,g(-.62,1.62,0),g(.62,1.62,0),.055,10,surf='anchor'); sk.ring(P,'metal',c,g(0,2.12,0),.16,.035,'anchor','z',yaw,14)
    pt=[(.72*math.cos(a),.80+.66*math.sin(a)) for a in [math.pi*(1.02+.96*i/8) for i in range(9)]]; sk.tube(P,'metal',c,[g(a,b,0) for a,b in pt],[.05,.065,.075,.085,.09,.085,.075,.065,.05],'anchor',9,2)
    for q in (-1,1): sk.egg(P,'metal',c,g(q*.72,.92,.02),(.11,.20,.05),yaw,'anchor',10,6); sk.egg(P,'metal',c,g(q*.62,1.62,0),(.08,.08,.08),yaw,'anchor',9,6)
anchor((4.85,-10.2,28.95),0)
def derrick(o):
    x,y,z=o; P.box('conc','#bdb6a8',(x,y+.2,z),(.8,.4,.8),surf='quay'); P.rod('metal','#c5473c',(x,y+.4,z),(x,y+4.4,z),.075,10,surf='pole'); P.rod('metal','#c5473c',(x,y+2.7,z),(x-1.9,y+4.3,z),.05,9,surf='pole'); P.rod('metal','#55606a',(x,y+4.35,z),(x-1.9,y+4.3,z),.018,6)
    P.rod('metal','#55606a',(x-1.9,y+4.3,z),(x-1.9,y+3.05,z),.016,6); sphere(P,(x-1.9,y+2.45,z),.52,['#c5302a','#f4e9d0','#c5302a','#f4e9d0'],'buoy',18,12,swirl=0); P.cyl('metal','#55606a',(x-1.9,y+3.0,z),.09,.14,'buoy',10)
derrick((10.4,-10.2,29.4))
for y,z,c,sf in ((-8.92,34.0,'#b6463a','tin'),(-6.36,34.4,'#3f7fb0','tin2')):
    P.box('corr',c,(23.7,y,z),(2.44,2.55,6.0),surf=sf,faces='+x-x+y-y+z-z')
    for x in (22.47,24.93):
        for q in (-3.0,3.0): P.box('metal',c,(x,y,z+q*.985),(.10,2.56,.14),surf=sf)
    for v in (-1.24,1.24): P.box('metal',c,(22.46,y+v,z),(.08,.12,6.0),surf=sf)
    for x in (22.95,23.45,23.95,24.45): P.rod('chrome','#c9d2d6',(x,y-1.15,z-3.05),(x,y+1.15,z-3.05),.022,7,surf=sf); P.box('metal','#8d979b',(x+.06,y-.15,z-3.07),(.18,.07,.05),surf=sf)
    P.box('metal',tone(c,-.4),(23.7,y,z-3.005),(.03,2.4,.02),surf=sf)
P.dyn.append(dict(kind='decal',name='v_cangrejo',o=[22.462,-10.0,31.6],w=4.0,h=2.1,yaw=-math.pi/2))
for i,(x,z,y) in enumerate(((6.9,29.2,0),(-4.0,34.6,0),(-4.0,34.6,.46),(-3.3,35.0,0),(17.3,29.0,0),(18.1,28.9,0),(17.7,28.95,.46),(16.6,31.4,0))): crate(P,(x,-10.2+y,z),.2*i,1.15)
for x,z,c in ((10.2,34.6,'#2a6f97'),(10.75,35.1,'#c5473c'),(-3.9,33.4,'#2a9d8f'),(21.6,31.2,'#f2b134')): P.cyl('rust',c,(x,-9.77,z),.29,.86,'gas',14); P.cyl('metal','#55504a',(x,-9.33,z),.30,.03,'gas',14)
def nets(x,z,c,yaw=0): # a heap of net: loops of rope over a lumpy dark heart, with floats
    n,m=20,7; q0=R.uniform(0,6); hh=lambda r,a:.50*max(0,1-(r/.98)**2)**.62*(1+.30*math.sin(a*2+q0)+.16*math.sin(a*5+q0*2)+.22*math.sin(r*9+a*3)); at=lambda r,a,l=0:(x+r*math.cos(a),-10.2+hh(r,a)+l,z+r*.82*math.sin(a))
    A=[[at(.97*(1-j/m),2*math.pi*i/n) for i in range(n)] for j in range(m+1)]; N=[[(math.cos(2*math.pi*i/n)*(1-j/m),.6+j/m,math.sin(2*math.pi*i/n)*(1-j/m)) for i in range(n)] for j in range(m+1)]
    keep=P.far; P.far=True; sk.grid(P,'matte',tone(c,-.55),A,N); P.far=keep; P.part('misc',[t for j in range(m) for i in range(n) for t in ([A[j][i],A[j+1][i],A[j+1][(i+1)%n]],[A[j][i],A[j+1][(i+1)%n],A[j][(i+1)%n]])]); P.mute+=1; P.far=True
    for k in range(44): # loops of rope
        a0=k*2.4+R.uniform(-.3,.3); r0=.80*math.sqrt((k+.5)/44); cx,cz=r0*math.cos(a0),r0*math.sin(a0); q=R.uniform(.2,.42); e=R.uniform(.4,1); pts=[]
        for i in range(11):
            t=2*math.pi*i/10; u,v=cx+q*math.cos(t)*math.cos(a0)-q*e*math.sin(t)*math.sin(a0),cz+q*math.cos(t)*math.sin(a0)+q*e*math.sin(t)*math.cos(a0); r=min(.97,math.hypot(u,v)); pts.append(at(r,math.atan2(v,u),.012+.018*(k%3)))
        sk.tube(P,'matte',tone(c,R.uniform(-.25,.2)),pts,.013,None,4,1)
    P.mute-=1; P.far=keep
    for i in range(9): r=.25+.6*((i*.37)%1); a=i*.7+q0; sphere(P,at(r,a,.05),.075,['#f07030','#f4e9d0'][i%4==3:][:1],'misc',9,6)
nets(18.6,33.8,'#4f9a94'); nets(-.6,29.5,'#b98a6a')
# the drying line
for x in (16.6,20.4): P.rod('wood','#8a7a68',(x,-10.2,35.2),(x,-8.2,35.2),.055,9,surf='pole'); P.rod('wood','#8a7a68',(x,-10.2,34.6),(x,-8.9,35.2),.035,7,surf='pole')
P.rod('wood','#8a7a68',(16.5,-8.3,35.2),(20.5,-8.3,35.2),.035,8,surf='pole')
for i in range(8): fish(P,16.95+i*.44,-8.33,35.2,.62 if i%3 else .74,['#9fb4bd','#c9a08a','#b9c7c9'][i%3])
# the jetty: a way out to the water and the boats
for i in range(22): P.box('wood',['#ecc896','#e2bd8a','#d8b482'][i%3],(9.5,-10.26,36.55+i*.275),(2.7,.10,.262),surf='jetty')
P.box('wood','#8a7a68',(8.25,-10.42,39.4),(.14,.22,6.0),surf='jetty'); P.box('wood','#8a7a68',(10.75,-10.42,39.4),(.14,.22,6.0),surf='jetty')
for x in (8.2,10.8):
    for z in (36.6,38.5,40.4,42.35): P.cyl('wood','#8a7a68',(x,-11.1,z),.095,3.6,'jetty',10); P.cyl('paint','#f4e9d0',(x,-9.36,z),.105,.12,'jetty',10)
    for a,b in ((36.6,38.5),(38.5,40.4),(40.4,42.35)):
        for y in (-9.5,-9.85): P.cable((x,y,a),(x,y,b),.08,.018,8,'#c9b48c')
for y in (-9.5,-9.85): P.cable((8.2,y,42.35),(10.8,y,42.35),.10,.018,8,'#c9b48c')
P.prop('lamp',(10.45,-10.2,41.9),0,.95,surf='lamp',bits=dict(bulb=lambda p,c:math.hypot(p[0],p[2])>.29 and p[1]<2.7)); crate(P,(8.72,-10.2,40.1),.3,1.1); P.prop('bucket',(9.5,-10.2,41.9),.4,1,surf='misc'); [fish(P,9.47+.05*i,-9.62,41.88+.04*i,.36) for i in range(3)]

# ---------- the city beyond ----------
P.far=True; pal=['#d7683f','#e8b13a','#3f7fb0','#5fa392','#c96f5a','#efe3cf','#c7a0ae','#6e9db0','#8a5a83','#e0c06a','#b6463a','#f1ead8','#7aa07f']
def H(x,z):
    n=noise.noise(Vector((x*.028,z*.028,3)))*9+noise.noise(Vector((x*.09,z*.09,9)))*2.4
    north=max(0,-z-16)*.50+max(0,abs(x+4)-60)*.05; west=max(0,-x-27)*.52*smoothz(z,62,18); east=max(0,x-18)*.42*smoothz(z,75,10)
    S=lambda t:max(0,min(1,t))**2*(3-2*max(0,min(1,t)))
    zz=z-52*S((x-36)/36) # the next hill along: the shore swings out to the south beyond the quay
    east=max(0,x-18)*.42*smoothz(zz,75,10); west=max(0,-x-27)*.52*smoothz(z,125,40)
    south=58*S((1-x)/62)*S((z-43)/42)*(1-S((z-112)/40)) # the headland the street goes into
    b=-10.6+10.4*smoothz(zz,30,6)-6*S((zz-31)/14)*(1 if x>0 else S((x+16)/14)); h=b+max(north,west,east,south); return min(h+(n if h>2 else n*max(0,h+10)/14),64+n*.8)
def smoothz(z,a,b): t=max(0,min(1,(a-z)/(a-b))); return t*t*(3-2*t)
green=lambda v:.92+.42*noise.noise(Vector((v[0]*.06,v[2]*.06,5)))+.22*noise.noise(Vector((v[0]*.21,v[2]*.21,1)))
g=5; V={}; GRID=[]
def hillside(V,cells,green):
    """one sheet with shared corners and smooth light, not loose flat tiles"""
    m=P.mesh('scrub'); ix={}; c=[v/255 for v in hexrgb('#a09c80')]; t=TILE['scrub']
    def vert(k):
        if k not in ix:
            p=V[k]; h=lambda a,b:V.get((k[0]+a,k[1]+b),p)[1]; ix[k]=len(m['p']); m['p'].append(p); m['n'].append(tuple(Vector((h(-1,0)-h(1,0),2*g,h(0,-1)-h(0,1))).normalized())); m['uv'].append(((p[0]+p[1]*.6)/t,(p[1]*.8-p[2])/t)); q=green(p); m['c'].append(tuple(min(1,v*q) for v in c))
        return ix[k]
    for i,j in cells: q=[(i,j+1),(i+1,j+1),(i+1,j),(i,j)]; m['f'].append(tuple(vert(k) for k in q)); P.part('city',[[V[q[0]],V[q[1]],V[q[2]]],[V[q[0]],V[q[2]],V[q[3]]]])
for i in range(-30,37):
    for j in range(-34,27): V[i,j]=(i*g,H(i*g,j*g)-.6,j*g)
for i in range(-30,36):
    for j in range(-34,26):
        x,z=(i+.5)*g,(j+.5)*g
        if (-24<x<30 and -22<z<36) or (-20<x<-3 and -46<z<44) or max(v[1] for v in (V[i,j],V[i+1,j],V[i,j+1],V[i+1,j+1]))<-12.4: continue
        GRID.append((i,j))
hillside(V,GRID,green)
P.far=True
def house(x,z,yaw,w,d,h,y=None):
    """a house up the hill: windows on every side that faces the town, eaves, a door band, and a stone foot that stands in the slope"""
    free=y is None; y=H(x,z)-1.5 if free else y; c=tone(R.choice(pal),R.choice([-.22,-.1,0,0,.12,.3])); cy,sy=math.cos(yaw),math.sin(yaw); L=lambda a,b,e:(x+a*cy+e*sy,y+b,z-a*sy+e*cy); dist=math.hypot(x,z-8); near=dist<78; O=.3 if abs(x)<37 and abs(z)<53 else 1; rc=R.choice(['#a8553f','#8d8a84','#b9b3a6','#7c6a5c','#9a4c39']); tx=R.choice(['plaster','plaster','corr']); tr=R.choice(['#efe7d6','#f4e9d0','#e4ddcd',c])
    faces=[]
    for k,(ax,hw,hd) in enumerate(((0,w/2,d/2),(math.pi/2,d/2,w/2),(math.pi,w/2,d/2),(-math.pi/2,d/2,w/2))):
        ca,sa=math.cos(ax),math.sin(ax); F=lambda u,v,e,ca=ca,sa=sa,hd=hd:L(u*ca+(hd+e)*sa,v,-u*sa+(hd+e)*ca); o=F(0,0,0); n=(F(0,0,1)[0]-o[0],F(0,0,1)[2]-o[2])
        if n[0]*(0-o[0])+n[1]*(10-o[2])<(-24 if not near else -34): continue # looks away from the town: nobody can see it
        P.poly(tx,c,[F(-hw,0,0),F(hw,0,0),F(hw,h,0),F(-hw,h,0)]); gl=min(H(F(q,0,0)[0],F(q,0,0)[2]) for q in (-hw,0,hw))-y-1.2
        if free and gl<-.2: P.poly('rubble','#cfc6b4',[F(-hw,gl,.02),F(hw,gl,.02),F(hw,.02,.02),F(-hw,.02,.02)])
        P.poly('plaster',tone(c,-.3) if k%2 else tone(tr,-.05),[F(-hw,0,.03*O),F(hw,0,.03*O),F(hw,2.1,.03*O),F(-hw,2.1,.03*O)])
        if near: P.poly('plaster',tr,[F(-hw-.1,h-.34,.12*O),F(hw+.1,h-.34,.12*O),F(hw+.1,h-.06,.12*O),F(-hw-.1,h-.06,.12*O)]); P.poly('plaster',tr,[F(-hw-.1,h-.34,.12*O),F(-hw-.1,h-.34,0),F(hw+.1,h-.34,0),F(hw+.1,h-.34,.12*O)])
        m=max(1,int(hw*2//1.9)); door=R.randrange(m) if k in(0,1) else -1
        for f in range(int((h-1.6)//2.5)):
            for i in range(m):
                u=-hw+(i+.5)*hw*2/m; v=2.6+f*2.5; b=v+1.2; hh=.42
                if f==0 and i==door: v=1.5; b=3.7; hh=.46
                elif R.random()<.10: continue
                P.poly('paint',tr if tr!=c else '#efe7d6',[F(u-hh-.11,v-.12,.05*O),F(u+hh+.11,v-.12,.05*O),F(u+hh+.11,b+.12,.05*O),F(u-hh-.11,b+.12,.05*O)]); P.poly('glass' if v>2 else 'paint','#26323c' if v>2 else R.choice(DOORS),[F(u-hh,v,.075*O),F(u+hh,v,.075*O),F(u+hh,b,.075*O),F(u-hh,b,.075*O)],P.pane() if v>2 else None)
                if near and v>2: P.poly('paint',tr if tr!=c else '#efe7d6',[F(u-.03,v,.09*O),F(u+.03,v,.09*O),F(u+.03,b,.09*O),F(u-.03,b,.09*O)]); P.poly('plaster',tone(tr,.2),[F(u-hh-.18,v-.16,.20*O),F(u+hh+.18,v-.16,.20*O),F(u+hh+.18,v-.06,.20*O),F(u-hh-.18,v-.06,.20*O)]); P.poly('plaster',tone(tr,.2),[F(u-hh-.18,v-.06,.20*O),F(u+hh+.18,v-.06,.20*O),F(u+hh+.18,v-.06,0),F(u-hh-.18,v-.06,0)])
        faces.append((F,hw))
    if near and free and faces: # a stone terrace in front, so the ground steps instead of sliding
        F,hw=max(faces,key=lambda q:-math.hypot(q[0](0,0,1)[0],q[0](0,0,1)[2]-8)); a=R.uniform(1.6,2.8); t=1.45; q=[F(-hw-.6,t,0),F(hw+.6,t,0),F(hw+.6,t,a),F(-hw-.6,t,a)]; lo=min(-1,min(H(F(q,0,a)[0],F(q,0,a)[2]) for q in (-hw-.6,0,hw+.6))-y-1.4)
        if lo<-6.5: return finish(x,y,z,yaw,w,d,h,c,tx,rc,L,near)
        P.poly('scrub','#b4b092',q[::-1],n=(0,1,0))
        for u0,e0,u1,e1 in ((-hw-.6,a,hw+.6,a),(hw+.6,a,hw+.6,0),(-hw-.6,0,-hw-.6,a)): P.poly('rubble','#d8cfc0',[F(u0,lo,e0),F(u1,lo,e1),F(u1,t+.12,e1),F(u0,t+.12,e0)]); P.poly('rubble','#d8cfc0',[F(u1,lo,e1),F(u0,lo,e0),F(u0,t+.12,e0),F(u1,t+.12,e1)])
    finish(x,y,z,yaw,w,d,h,c,tx,rc,L,near)
def finish(x,y,z,yaw,w,d,h,c,tx,rc,L,near):
    P.box(tx,tone(c,-.1),(x,y+h/2,z),(w-.1,h-.1,d-.1),yaw,faces='+y')
    kind=R.random()
    if kind<.42:
        rh=w*R.uniform(.14,.30); o=.32
        for s_ in (1,-1):
            pt=[(s_*(w/2+o),-rh*o/(w/2),d/2+o*.7),(s_*(w/2+o),-rh*o/(w/2),-d/2-o*.7),(0,rh,-d/2-o*.7),(0,rh,d/2+o*.7)]; pt=pt if s_>0 else pt[::-1]; P.poly('wcorr',rc,[L(q[0],h+q[1],q[2]) for q in pt]); P.mute+=1; P.poly('wood','#8a7a68',[L(q[0],h+q[1]-.03,q[2]) for q in pt[::-1]]); P.mute-=1
        for s_ in (1,-1): pt=[(-w/2,0,s_*d/2),(w/2,0,s_*d/2),(0,rh,s_*d/2)]; pt=pt if s_>0 else pt[::-1]; P.poly('plaster' if tx=='plaster' else tx,c,[L(q[0],h+q[1],q[2]) for q in pt])
    elif kind<.62: # hipped
        rh=min(w,d)*R.uniform(.22,.34); o=.35; X_,Z_=w/2+o,d/2+o; r_=max(0,w/2-d/2) if w>d else 0; q_=max(0,d/2-w/2) if d>=w else 0; e=-.1; A,B,C_,D_=(-X_,e,Z_),(X_,e,Z_),(X_,e,-Z_),(-X_,e,-Z_); p0,p1=((-r_,rh,0),(r_,rh,0)) if w>d else ((0,rh,q_),(0,rh,-q_))
        for pt in ((A,B,p1,p0),(C_,D_,p0,p1),(B,C_,p1),(D_,A,p0)) if w>d else ((A,B,p0),(C_,D_,p1),(B,C_,p1,p0),(D_,A,p0,p1)): P.poly('wcorr',rc,[L(q[0],h+q[1],q[2]) for q in pt])
        P.poly('wood','#8a7a68',[L(q[0],h+q[1]-.04,q[2]) for q in (A,B,C_,D_)],n=(0,-1,0))
    elif kind<.78: # one slope, higher at the back
        rh=w*.16; o=.3; pt=[(-w/2-o,0,d/2+o),(w/2+o,0,d/2+o),(w/2+o,rh+.3,-d/2-o),(-w/2-o,rh+.3,-d/2-o)]; P.poly('wcorr',rc,[L(q[0],h+q[1],q[2]) for q in pt]); P.poly('wood','#8a7a68',[L(q[0],h+q[1]-.05,q[2]) for q in pt],n=(0,-1,-.2))
        for s_ in (1,-1): pt=[(s_*w/2,0,d/2),(s_*w/2,0,-d/2),(s_*w/2,rh+.2,-d/2)]; P.poly(tx,c,[L(q[0],h+q[1],q[2]) for q in pt],n=tuple(L(s_,0,0)[k]-L(0,0,0)[k] for k in range(3)))
        P.poly(tx,c,[L(-w/2,h,-d/2),L(w/2,h,-d/2),L(w/2,h+rh+.2,-d/2),L(-w/2,h+rh+.2,-d/2)],n=tuple(L(0,0,-1)[k]-L(0,0,0)[k] for k in range(3)))
    else:
        P.box('wcorr',rc,(x,y+h+.05,z),(w+.4,.14,d+.4),yaw,faces='+y-y+z-z+x-x')
        if near and R.random()<.5: P.mute+=1; [P.rod('paint',tone(rc,-.1),L(q0*w/2,h+1.0,d/2*q1),L(q2*w/2,h+1.0,d/2*q3),.05,4) for q0,q1,q2,q3 in ((-1,1,1,1),(1,1,1,-1),(-1,1,-1,-1))]; P.mute-=1
        if near and R.random()<.7: a,b=R.uniform(-w*.25,w*.25),R.uniform(-d*.25,d*.25); q=L(a,h+.75,b); P.box('plaster',tone(c,.2),q,(1.6,1.3,1.6),yaw,faces='+y+z-z+x-x')
n=0; placed=[]
for t in range(9000):
    x,z=(R.uniform(-125,160),R.uniform(-125,112)) if t>1400 else (R.uniform(37,66),R.uniform(-20,72)) # the hill across the rails first: it is seen from everywhere
    if -36<x<37 and -29<z<41: continue
    y=H(x,z); steep=max(abs(H(x+4,z)-H(x-4,z)),abs(H(x,z+4)-H(x,z-4)))/8
    if steep>(1.75 if x>26 or z>44 else 1.15) or y<-6.5 or y>58 or (-22<x<-1.5 and -66<z<0) or (-22<x<-1.5 and 30<z<53) or (x>82 and z>78): continue
    w,d,h=R.choice([R.uniform(3.8,5.5),R.uniform(5,9),R.uniform(6,11)]),R.uniform(4.6,8),R.choice([1.9,4.4,4.4,6.9,6.9,9.4,11.9])+1.5
    if R.random()<.10: continue # gardens between them
    if any(abs(x-a)<(w+b)*.55 and abs(z-c)<5.4+1.8*math.sin(x*.21) for a,b,c in placed): continue
    placed.append((x,w,z)); yaw=R.uniform(-.55,.55)+(math.pi/2*.8 if x<-50 and z>-40 else -math.pi/2*.8 if x>45 and z>-40 else math.pi if z>45 else 0); house(x,z,yaw,w,d,h); n+=1
    if n>500: break
P.poly('rubble','#d8cfc0',[(-27,3,-45.6),(-2,3,-45.6),(-2,20,-45.6),(-27,20,-45.6)],n=(0,0,1))
for i in range(15): bush(P,-26+i*1.6,19.7,-45.4,R.uniform(.8,1.5),surf='city',far=True)
P.box('rubble','#efe6d4',(-13,8.6,46.6),(19.2,3.6,1.6)); P.box('conc','#c9c2b4',(-13,10.45,46.6),(19.6,.16,1.9))
for i in range(15): bush(P,-22+i*1.3,10.5,46.5,R.uniform(.5,1.0),surf='city',far=True)
for x,z,w,d,h in ((-.9,50.4,6.0,4.9,11.5),(-1.2,57.6,6.4,4.3,14.5),(-1.6,64.6,6.0,5.0,12.0)): placed.append((x,w,z)); house(x,z,math.pi/2,w,d,h,-11.35) # their own quay: below
P.box('rubble','#d8cfc0',(.6,-11.4,57.6),(9.0,3.1,21.6),faces='+x-x+y+z-z'); P.box('conc','#d2ccc0',(.7,-9.80,57.6),(9.1,.12,21.7),faces='+x-x+y+z-z')
P.mute+=1
for z in (47.6,51.2,55,58.6,62.2,66,68.0): P.cyl('paint','#2f4858',(4.95,-9.3,z),.07,.95,None,7)
P.rod('paint','#2f4858',(4.95,-8.86,47.6),(4.95,-8.86,68),.045,5); P.rod('paint','#2f4858',(4.95,-9.25,47.6),(4.95,-9.25,68),.03,5)
for i in range(7): P.box('conc','#c9c2b4',(5.5,-10.0-.27*i,49.0+.36*i),(1.1,.27,.4),faces='+x+y+z-z')
P.mute-=1
for z in (48.6,53.6,60.6,66.6): pot(P,(3.9,-9.74,z),1.7,flowers=['#d6417f','#f2b134'][int(z)%2])
P.box('rubble','#efe6d4',(-13,-3,54.6),(19.2,19.6,17),faces='+x-x+y+z-z'); P.box('conc','#c9c2b4',(-13,6.85,54.5),(19.7,.2,17.5))
arcade(P,along('x',-3.38,46.3,62.8),-13,6.7,[(49.2,1.7,-7.5,-13),(54.4,1.7,-7.5,-13),(59.6,1.7,-7.5,-13)],.05,'rubble','#e6dccb',backs=['#8a7f70'],n=8)
for i in range(16): bush(P,-3.7+R.uniform(-.4,.2),6.9,46.6+i*1.05,R.uniform(.6,1.1),surf='city',far=True)
for i in range(9): bush(P,-9+i*.7,6.9,46.4,R.uniform(.5,.9),surf='city',far=True)
for i in range(9): ivy(P,lambda u,v,d:(-3.38+d,v,u),46.4+i*1.8,48.4+i*1.8,7.2,R.uniform(5,12),surf='city',k=3)
for i in range(3): ivy(P,lambda u,v,d:(u,v,46.0-d),-9+i*1.8,-7+i*1.8,7.2,R.uniform(4,9),surf='city',k=2.6)
P.box('rubble','#efe6d4',(-8.45,-6.6,44.8),(1.8,12.9,2.6),faces='+x-x+z-z'); P.box('conc','#d8d2c6',(-8.45,-.12,44.8),(2.0,.22,2.8))
for x,z,w,d,h,y in ((-6.8,50.4,6,6.4,9,6.9),(-14.5,51,8,7,11,6.9),(-20.8,51.5,4.4,8,9,6.9),(-6.8,58.6,6,7,11,6.9),(-15.2,59.4,8,6.6,14,6.9)): placed.append((x,w,z)); house(x,z,math.pi,w,d,h,y)
for i in range(620): # bushes and little trees on the hill, thicker near the town
    x,z=(R.uniform(-90,100),R.uniform(-110,90)) if i%3==0 else (R.uniform(-62,66),R.uniform(-52,62)) if i%3==1 else (R.uniform(31,70),R.uniform(4,78)); y=H(x,z)-.7
    if (-30<x<35 and -26<z<42) or (-22<x<-2 and z>-50) or y<-9 or max(abs(H(x+2,z)-H(x-2,z)),abs(H(x,z+2)-H(x,z-2)))>3.4 or any(abs(x-a)<b*.62 and abs(z-c)<4.6 for a,b,c in placed): continue
    cl=math.hypot(x-24,z-38)<17; bush(P,x,y,z,R.uniform(.9,1.9),surf='city',far=not cl,n=70 if cl else None)
# port: cranes and containers on the east side of the bay
for i in range(5):
    x,z=72+i*19,116+i*4; 
    for a in (-4,4):
        for b in (-5,5): P.box('paint','#d1553a' if i%2 else '#3b6ea5',(x+a,-10+13,z+b),(.9,26,.9))
    P.box('paint','#d1553a' if i%2 else '#3b6ea5',(x-14,17,z),(48,1.4,2)); P.box('paint','#e8e4da',(x+6,18.5,z),(7,4,5)); P.rod('paint','#d1553a' if i%2 else '#3b6ea5',(x-36,17.6,z),(x+2,29,z),.35); [P.box('paint','#d1553a' if i%2 else '#3b6ea5',(x,y,z+b),(8,.7,.7)) for y in (-1,8) for b in (-5,5)]
    P.box('paint','#d1553a' if i%2 else '#3b6ea5',(x+2,23,z),(1.2,13,1.2))
for i in range(150): P.box('corr',R.choice(['#b6463a','#3f7fb0','#d98032','#5fa392','#e8e4da','#7c8790']),(62+R.randrange(9)*12.6,-10.2+2.6*(R.randrange(3)+.5),124+R.randrange(6)*3.0),(12.1,2.55,2.44))
P.box('conc','#aaa498',(112,-11.5,132),(112,2.6,46)); 
# ships at anchor
P.of='city'
ship(P,-46,165,84,'#27425f'); ship(P,62,225,112,'#8c2f28',-1); ship(P,-170,300,96,'#2f5a4d'); ship(P,190,330,130,'#1f4f73',-1,load=.55)
for x,z,a,l,c in ((14,58,.5,7.5,'#e4572e'),(22,66,2.4,6.6,'#2a9d8f'),(7,79,.2,8.2,'#f2b134'),(31,84,1.1,7.2,'#355c7d'),(-9,96,2.8,8,'#c5473c'),(46,104,.7,9,'#e07a9a'),(17,99,1.9,7,'#4f7f9a')): cutter(P,x,z,a,l,c)
P.of=None
P.far=False
print('houses',n,{k:len(v['f']) for k,v in P.M.items() if len(v['f'])>3000})
P.budget(int(os.environ.get('LM','3072')),1.6)
if 'budget' in MODE: sys.exit()
O=P.objects()
tb=math.atan2(math.sin(math.radians(128))*-1,math.cos(math.radians(128))) # sun azimuth in blender x/y (game z = -y)
ub=(SUNU-.5)*2*math.pi; db=math.atan2(math.sin(ub),-math.cos(ub)); el=math.radians(ELEV); az=math.radians(128); sun=(math.cos(el)*math.cos(az),math.sin(el),math.cos(el)*math.sin(az))
so=P.sky(HDR,db-tb,sun,(4.2,(1,.93,.82)),clip=8,strength=1.0)
for q,e,c,r in LAMPS: l=bpy.data.lights.new('l','POINT'); l.energy=e; l.color=c; l.shadow_soft_size=r; o=bpy.data.objects.new('l',l); o.location=B3(q); bpy.context.scene.collection.objects.link(o)
me=bpy.data.meshes.new('sea'); me.from_pydata([(-900,900,-12),(900,900,-12),(900,-900,-12),(-900,-900,-12)][::-1],[],[(0,1,2,3)]); sea=bpy.data.objects.new('sea',me); bpy.context.scene.collection.objects.link(sea); m=bpy.data.materials.new('sea'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.02,.07,.09,1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.15; me.materials.append(m)
if 'look' in MODE:
    P.look(PREV+'/v1.png',(4.5,1.6,6.2),(-3,1.6,-7)); P.look(PREV+'/v2.png',(-3,1.7,-5.5),(4,.2,14)); 
if 'full' in MODE:
    P.bake(O,so,int(os.environ.get('LM','2048')),OUT+'/lm_valparaiso.jpg',int(os.environ.get('SPP','96')),gap=1.6,guided=True); P.export(O,OUT+'/valparaiso.json',dict(sun=sun))
elif 'col' in MODE:
    P.export_col(OUT+'/valparaiso.json')
