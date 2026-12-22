# The player's hand, the two rivals, the dog and the cat.
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
import math
OUT=sys.argv[sys.argv.index('--')+1]; PREV=sys.argv[sys.argv.index('--')+2]
reset()

# ---------- hand: palm up, fingers toward +Y, thumb toward +X ----------
SKIN='#e2a27c'
def hand():
    B=[('fore',-1,(0,-.30,-.02),(0,-.07,0)),('palm',0,(0,-.07,0),(0,.045,0))]
    F=dict(index=((.032,.045,.002),(.040,.034,.024),.0098,.03),middle=((.010,.052,.004),(.045,.030,.026),.0102,.005),
           ring=((-.013,.047,.002),(.041,.028,.024),.0096,-.03),pinky=((-.034,.034,-.002),(.032,.022,.021),.0085,-.11))
    solids=[capsule((0,-.30,-.022),(0,-.09,-.004),.040,.029),capsule((0,-.095,-.004),(0,-.055,0),.029,.031)]
    # palm: overlapping lobes read better than a slab
    for a,b,r1,r2 in [((.024,-.045,-.004),(.031,.040,-.002),.021,.0145),((.004,-.05,-.005),(.010,.048,-.001),.022,.0145),((-.016,-.045,-.005),(-.013,.043,-.002),.021,.014),((-.026,-.040,-.004),(-.033,.030,-.003),.019,.013),((.026,-.045,.004),(.040,-.012,.008),.021,.018),((-.024,-.040,.003),(-.028,-.008,.003),.017,.014)]:
        solids.append(capsule(a,b,r1,r2))
    for n,(base,L,r,sp) in F.items():
        p=Vector(base); par=1; ang=.10
        for k,l in enumerate(L):
            q=p+Vector((math.sin(sp)*l,math.cos(sp)*math.cos(ang)*l,math.sin(ang)*l)); ang+=.12
            B.append((f'{n}{k}',par,tuple(p),tuple(q))); par=len(B)-1
            solids.append(capsule(p,q,r*(1-.06*k),r*(.95-.06*k))); p=q
    p=Vector((.030,-.038,.006)); par=1
    for k,(d,l,r) in enumerate([((.72,.62,.20),.040,.0155),((.52,.82,.16),.034,.0125),((.36,.92,.12),.028,.0112)]):
        q=p+Vector(d).normalized()*l; B.append((f'thumb{k}',par,tuple(p),tuple(q))); par=len(B)-1
        solids.append(capsule(p,q,r,r*.9)); p=q
    sk=blob(solids,mat(SKIN,1),.0032,5,.5)
    parts={'skin':(sk,'skin',seg_weights(sk,B,.009))}
    # finger nails are on the back of the hand; draw only the thumb's, which the player sees
    sleeve=lathe([(.046,-.33),(.050,-.26),(.047,-.20),(.049,-.158),(.044,-.150),(.036,-.156)],m=mat('#2f5d8c',2),seg=28,rot=(-math.pi/2,0,0),loc=(0,0,-.013))
    # rot maps z->y
    parts['sleeve']=(sleeve,'skin',seg_weights(sleeve,B,.01,0))
    cols=['#f25c54','#ffd166','#2ec4b6','#fff3d6']; beads=[]
    for i in range(18):
        a=2*math.pi*i/18; beads.append(ball(.0052,(.0335*math.cos(a),-.118+.002*math.sin(3*a),-.006+.0325*math.sin(a)),mat(cols[i%4],3+i%4),seg=8))
    br=join(beads); parts['beads']=(br,'skin',seg_weights(br,B,.01,0))
    return parts,B
P,B=hand()
if PREV!='-': preview(PREV+'/hand.png',(.12,-.42,.42),(0,-.04,0))
asset('hand',P,B)

# ---------- people ----------
def person(name, look):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    S=look['skin']
    B=[('hips',-1,(0,0,.80),(0,0,.90)),('spine',0,(0,0,.90),(0,0,1.08)),('chest',1,(0,0,1.08),(0,0,1.26)),('head',2,(0,-.005,1.32),(0,-.005,1.56)),
       ('armL',2,(.145,0,1.235),(.235,0,1.02)),('foreL',4,(.235,0,1.02),(.300,-.02,.82)),('handL',5,(.300,-.02,.82),(.325,-.035,.735)),
       ('armR',2,(-.145,0,1.235),(-.235,0,1.02)),('foreR',7,(-.235,0,1.02),(-.300,-.02,.82)),('handR',8,(-.300,-.02,.82),(-.325,-.035,.735)),
       ('legL',0,(.085,0,.80),(.095,0,.44)),('shinL',10,(.095,0,.44),(.100,.01,.09)),('footL',11,(.100,.01,.06),(.105,-.12,.035)),
       ('legR',0,(-.085,0,.80),(-.095,0,.44)),('shinR',13,(-.095,0,.44),(-.100,.01,.09)),('footR',14,(-.100,.01,.06),(-.105,-.12,.035))]
    ix={b[0]:i for i,b in enumerate(B)}; parts={}
    def skin(k,o,force=None,blend=.05): parts[k]=(o,'skin',seg_weights(o,B,blend,ix[force] if force else None))
    # head
    hd=blob([ball(.128,(0,-.008,1.475),scale=(.96,1.0,1.06)),ball(.085,(0,-.040,1.405),scale=(1,.95,.85)),capsule((0,.012,1.24),(0,.004,1.40),.050,.046),
             ball(.020,(0,-.137,1.448),scale=(.9,1,1)),ball(.028,(.124,.004,1.458),scale=(.5,.9,1.2)),ball(.028,(-.124,.004,1.458),scale=(.5,.9,1.2))],mat(S,1),.010,4,.5)
    skin('head',hd,'head')
    face=[ball(.0125,(sx*.047,-.127,1.478),mat('#1d1a2b',9),scale=(1,.5,1.45),seg=12) for sx in (1,-1)]
    face+=[tube([(sx*.030,-.128,1.515+look.get('brow',0)),(sx*.050,-.128,1.522),(sx*.068,-.116,1.514)],.0045,mat(look['hair'],10),6) for sx in (1,-1)]
    face+=[tube([(-.026,-.124,1.405),(-.004,-.134,1.396),(.030,-.121,1.411)],.0040,mat('#7a2f35',11),6)]
    face+=[ball(.017,(sx*.074,-.104,1.432),mat(look['blush'],1),scale=(1,.35,.7),seg=10,rot=(0,0,sx*.55)) for sx in (1,-1)]
    skin('face',join(face),'head')
    # arms and legs
    fl=[]
    for s in (1,-1):
        fl.append(blob([capsule((s*.155,0,1.21),(s*.235,0,1.02),.042,.036),capsule((s*.235,0,1.02),(s*.300,-.02,.82),.036,.027),ball(.036,(s*.312,-.030,.785),scale=(.62,.95,1.15)),
               capsule((s*.302,-.055,.800),(s*.296,-.075,.765),.012,.010),capsule((s*.322,-.045,.755),(s*.328,-.048,.712),.013,.010),capsule((s*.320,-.022,.750),(s*.325,-.022,.708),.013,.010),capsule((s*.314,-.002,.755),(s*.318,.002,.722),.012,.010)],mat(S,1),.0085,3,.5))
        fl.append(blob([capsule((s*.088,0,.62),(s*.095,0,.44),.062,.050),capsule((s*.095,0,.44),(s*.100,.008,.12),.050,.034)],mat(S,1),.012,4,.45))
    skin('limbs',join(fl))
    # shirt, shorts
    sh=[capsule((0,.005,.92),(0,.003,1.19),.128,.118),capsule((-.07,.003,1.215),(.07,.003,1.215),.078,.078),ball(.12,(0,.01,.89),scale=(1.08,.92,.7))]
    for s in (1,-1): sh+=[capsule((s*.12,0,1.225),(s*(.208 if not look['long'] else .235),0,(1.085 if not look['long'] else 1.02)),.066,.060)]
    if look['long']:
        for s in (1,-1): sh+=[capsule((s*.235,0,1.02),(s*.292,-.017,.845),.058,.050)]
    skin('shirt',blob(sh,mat(look['shirt'],2),.014,5,.5))
    if look.get('stripe'):
        st=[]
        for z in (.94,1.0,1.06,1.12): st.append(torus(.1335,.0055,(0,.004,z),mat(look['stripe'],3),seg=32,rs=6))
        skin('stripes',join(st))
    so=[capsule((-.05,0,.84),(.05,0,.84),.105,.105)]
    for s in (1,-1): so+=[capsule((s*.078,0,.80),(s*.098,0,look['hem']),.088,.092)]
    skin('shorts',blob(so,mat(look['shorts'],4),.015,4,.5))
    # shoes and socks
    sho=[]
    for s in (1,-1):
        sho.append(cyl(.042,.07,(s*.100,.008,.135),mat('#fff6e6',5),16,.044,bevel=.01))
        sho.append(blob([capsule((s*.100,.030,.058),(s*.106,-.105,.045),.048,.043),ball(.05,(s*.100,.012,.085))],mat(look['shoes'],6),.010,4,.5))
        sho.append(blob([capsule((s*.100,.032,.018),(s*.106,-.108,.018),.051,.047)],mat('#fff6e6',7),.010,2,.5)); xf(sho[-1],(0,0,.006),scale=(1,1,.62))
    skin('shoes',join(sho),blend=.03)
    look['extra'](skin,mat,look)
    if PREV!='-': preview(f'{PREV}/{name}.png',(1.1,-2.9,1.45),(0,0,.86),res=(700,1000))
    asset(name,parts,B)

def juno(skin,mat,L):
    H=mat(L['hair'],8)
    cap=[ball(.137,(0,.012,1.498),scale=(1.0,1.02,1.03)),ball(.10,(0,.050,1.42),scale=(1.05,.9,1.1)),ball(.055,(.070,-.085,1.575),scale=(1.3,.9,.75)),ball(.055,(-.045,-.092,1.580),scale=(1.5,.8,.7)),ball(.070,(0,.118,1.645))]
    o=blob(cap,H,.011,3,.5)
    # carve the face opening: push hair verts in front of the hairline back into the skull
    for v in o.data.vertices:
        if v.co.y<-.055 and v.co.z<1.535: v.co.y=-.02; v.co.x*=.80
    skin('hair',o,'head')
    skin('tie',torus(.040,.013,(0,.095,1.605),mat('#ffd166',12),rot=(.75,0,0),seg=16),'head')
    bp=[box((.235,.115,.29),(0,.172,1.085),mat('#ffb627',13),.045,3),box((.17,.05,.13),(0,.238,1.02),mat('#f08a24',14),.02,3),box((.05,.012,.03),(0,.268,1.06),mat('#fff6e6',15),.004,1)]
    for s in (1,-1): bp.append(tube([(s*.085,.13,1.22),(s*.092,.02,1.300),(s*.095,-.102,1.20),(s*.105,-.118,1.06),(s*.105,.02,.965),(s*.09,.13,.985)],.0135,mat('#f08a24',14),8))
    skin('pack',join(bp),'chest')

def teo(skin,mat,L):
    H=mat(L['hair'],8); curls=[]
    import random; R=random.Random(4)
    for i in range(46):
        a=R.uniform(0,2*math.pi); z=R.uniform(-.25,.45); r=.128*math.sqrt(1-z*z)
        x,y=r*math.cos(a),r*math.sin(a)
        if y<-.045 and z<.40: continue
        curls.append(ball(R.uniform(.030,.041),(x*1.02,y*1.02+.006,1.485+z*.135)))
    curls.append(ball(.130,(0,.012,1.498)))
    o=blob(curls,H,.010,2,.45)
    for v in o.data.vertices:
        if v.co.y<-.07 and v.co.z<1.528: v.co.y=-.02; v.co.x*=.80
    skin('hair',o,'head')
    hat=lathe([(.192,1.548),(.196,1.553),(.150,1.592),(.142,1.600),(.132,1.672),(.110,1.690),(0,1.694)],m=mat('#e9e2c8',12),seg=32)
    under=lathe([(.140,1.592),(.190,1.546),(.192,1.548)],m=mat('#cfc6a6',12),seg=32)
    band=lathe([(.1445,1.600),(.1405,1.628)],m=mat('#d1495b',13),seg=32)
    skin('hat',join([hat,under,band]),'head')
    cam=[tube([(.075,.03,1.305),(.070,-.105,1.215),(.02,-.150,1.09),(-.045,-.172,.99)],.006,mat('#1d1a2b',14),6),box((.085,.05,.058),(-.045,-.168,.965),mat('#40434e',15),.01),cyl(.021,.035,(-.045,-.205,.963),mat('#9aa5b1',16),16,rot=(math.pi/2,0,0))]
    skin('camera',join(cam),'spine')

person('juno',dict(skin='#c98557',hair='#3a2230',shirt='#f4e9d0',stripe='#d1495b',shorts='#35608f',shoes='#d1495b',blush='#c4674a',long=False,hem=.63,extra=juno))
person('teo',dict(skin='#f0c09a',hair='#8a4b2a',shirt='#2a9d8f',shorts='#e0b15e',shoes='#40434e',blush='#eb9378',long=True,hem=.56,extra=teo,brow=.004))

def guard(skin,mat,L):
    H=mat(L['hair'],8)
    o=blob([ball(.133,(0,.018,1.490))],H,.012,2,.4)
    for v in o.data.vertices:
        if v.co.y<-.05 and v.co.z<1.55: v.co.y=-.02; v.co.x*=.80
    skin('hair',o,'head')
    cap=lathe([(.136,1.545),(.140,1.590),(.172,1.632),(.165,1.650),(0,1.668)],m=mat('#1f2a48',12),seg=28)
    peak=blob([ball(.10,(0,-.125,1.548),scale=(1.15,.75,.12))],mat('#141a2b',13),.009,2,.5)
    skin('hat',join([cap,peak,ball(.017,(0,-.142,1.600),mat('#e8b84a',14),scale=(1,.4,1),seg=10),torus(.140,.006,(0,0,1.556),mat('#e8b84a',14),seg=28,rs=6)]),'head')
    t=[box((.045,.016,.24),(0,-.128,1.10),mat('#0f1424',15),.006),box((.16,.02,.12),(0,-.118,1.19),mat('#f5f1e6',16),.01),tube([(-.09,-.132,1.405),(0,-.143,1.418),(.09,-.132,1.405)],.013,H,8,radii=[.4,1.2,.4])]
    skin('trim',join(t[:2]),'chest'); skin('tache',xf(t[2],(0,.008,.004)),'head')
person('guard',dict(skin='#e6b08c',hair='#4a3b35',shirt='#26345c',shorts='#26345c',shoes='#17151f',blush='#d98871',long=True,hem=.16,extra=guard,brow=-.010))

# ---------- street dog (faces -Y) ----------
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
C=mat('#c98a4b',1); W=mat('#f6ead2',2); K=mat('#2b2230',3)
body=blob([capsule((0,-.16,.40),(0,.17,.385),.108,.088),ball(.10,(0,-.19,.385),scale=(.95,.9,1.15)),capsule((0,-.24,.44),(0,-.29,.53),.066,.056)],C,.014,5,.5)
bib=blob([ball(.075,(0,-.245,.365),scale=(.85,.65,1.25))],W,.012,3,.5)
col=torus(.066,.011,(0,-.262,.487),mat('#d1495b',4),rot=(.55,0,0),seg=20)
head=blob([ball(.083,(0,-.315,.575),scale=(.95,1,.95)),capsule((0,-.355,.555),(0,-.435,.535),.045,.034)],C,.010,4,.5)
hb=[head,ball(.017,(0,-.470,.550),K,scale=(1.2,.8,.9),seg=12)]
hb+=[ball(.0115,(s*.040,-.385,.597),K,seg=10) for s in (1,-1)]
for s in (1,-1):
    e=blob([capsule((s*.050,-.290,.640),(s*.092,-.285,.660),.030,.026),capsule((s*.092,-.285,.660),(s*.108,-.320,.600),.026,.013)],mat('#8f5a30',5),.009,3,.6); xf(e,(0,0,0)); hb.append(e)
def leg(x,y,back):
    p=[capsule((x,y,.36),(x,y+(.03 if back else 0),.21),.050 if back else .042,.028),capsule((x,y+(.03 if back else 0),.21),(x,y,.045),.027,.023)]
    return join([blob(p,C,.010,3,.5),ball(.033,(x,y-.018,.026),W,scale=(.9,1.25,.75),seg=12)])
tail=blob([capsule((0,.24,.43),(0,.32,.52),.026,.024),capsule((0,.32,.52),(0,.30,.62),.024,.013)],C,.008,3,.5)
D={'body':join([body,bib,col]),'head':(join(hb),(0,-.26,.52)),'tail':(tail,(0,.23,.42))}
for n,x,y,b in (('fl',.062,-.17,0),('fr',-.062,-.17,0),('bl',.062,.17,1),('br',-.062,.17,1)): D[n]=(leg(x,y,b),(x,y,.36))
if PREV!='-': preview(PREV+'/dog.png',(.9,-1.1,.8),(0,-.05,.33))
asset('dog',D)

# ---------- cat, loafing ----------
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
G=mat('#40384a',1)
cb=blob([capsule((0,-.06,.085),(0,.10,.090),.078,.092),ball(.052,(0,-.10,.045),scale=(1.3,1,.8))],G,.010,5,.5)
ch=[blob([ball(.062,(0,-.135,.185),scale=(1.08,.92,.9)),capsule((.034,-.130,.215),(.044,-.128,.258),.024,.006),capsule((-.034,-.130,.215),(-.044,-.128,.258),.024,.006)],G,.007,3,.5)]
ch+=[ball(.0105,(s*.025,-.190,.192),mat('#ffd166',2,1),scale=(1,.5,1),seg=10) for s in (1,-1)]+[ball(.005,(0,-.196,.174),mat('#f2a0a0',3),seg=8)]
ct=blob([capsule((.05,.17,.05),(.11,.05,.035),.024,.022),capsule((.11,.05,.035),(.095,-.09,.030),.022,.016)],G,.008,3,.5)
if PREV!='-': preview(PREV+'/cat.png',(.4,-.6,.45),(0,0,.1))
asset('cat',{'body':cb,'head':(join(ch),(0,-.10,.15)),'tail':ct})
save(OUT+'/people.json')
