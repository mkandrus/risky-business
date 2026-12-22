"""Dresses a real block: outlines and slope from fetch.py, then walls, windows, shutters, doors, roofs, arches and street things by the rules of a city style.
usage: PH=<poly haven folder> TEXOUT=<texture folder> Blender -b -P assets-src/maps/dress.py -- <map folder> <style> <hdr> <out folder> <view>..      view = name:lat:lon:heading:f35mm:portrait|landscape[:height]"""
import sys,os; H=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[H,os.path.dirname(H)]
from place import *
import place, bisect
A=sys.argv[sys.argv.index('--')+1:]; D,STYLE,HDR,OUT=A[:4]; VIEWS=A[4:]; T0=time.time()
ST=json.load(open(f'{H}/styles/{STYLE}.json')); place.TILE.update(ST['tile']); TILE.update(ST['tile']); reset(); P=Place('map',ST.get('seed',5)); M=json.load(open(D+'/map.json')); C0=M['centre']; KX=111320*math.cos(math.radians(C0[0]))
# ---- the land ----
im=bpy.data.images.load(D+'/t.png'); im.colorspace_settings.name='Non-Color'; px=np.array(im.pixels[:]).reshape(256,256,4)[::-1]*255; E0=px[...,0]*256+px[...,1]+px[...,2]/256-32768; tx,ty,mpp,_=M['tile']
def elev(x,y):
    u=min(254.99,max(0,tx+x/mpp-.5)); v=min(254.99,max(0,ty-y/mpp-.5)); i,j=int(u),int(v); f,h=u-i,v-j; return float((E0[j,i]*(1-f)+E0[j,i+1]*f)*(1-h)+(E0[j+1,i]*(1-f)+E0[j+1,i+1]*f)*h)
for _ in range(3): E0=(E0+np.roll(E0,1,0)+np.roll(E0,-1,0)+np.roll(E0,1,1)+np.roll(E0,-1,1))/5
z0=elev(0,0); G=lambda x,y:elev(x,y)-z0; W3=lambda x,y,h:(x,h,-y); R=P.r; RAD=M['radius']
def inside(q,p):
    c=False; x,y=q; n=len(p); j=n-1
    for i in range(n):
        if (p[i][1]>y)!=(p[j][1]>y) and x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0]: c=not c
        j=i
    return c
B=[]
for k,b in enumerate(M['B']):
    p=[tuple(q) for i,q in enumerate(b['p']) if math.dist(q,b['p'][i-1])>.05]
    if len(p)<3 or min(math.hypot(*q) for q in p)>RAD+10: continue
    a=sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p)))/2
    if a<0: p=p[::-1]
    B.append(dict(b,p=p,a=abs(a),box=(min(q[0] for q in p),min(q[1] for q in p),max(q[0] for q in p),max(q[1] for q in p)),r=random.Random(k*7+3)))
def owner(q,skip=None):
    for b in B:
        x0,y0,x1,y1=b['box']
        if b is not skip and x0<=q[0]<=x1 and y0<=q[1]<=y1 and inside(q,b['p']): return b
WD=ST['width']; S=[]
for s in M['S']:
    if s.get('layer',0)<-1 or s['k'] in ST['skip'] or len(s['p'])<2: continue
    Q=[]
    for a,b in zip(s['p'],s['p'][1:]): m=max(1,int(math.dist(a,b)/1.0)); Q+=[(a[0]+(b[0]-a[0])*i/m,a[1]+(b[1]-a[1])*i/m) for i in range(m)]
    Q.append(tuple(s['p'][-1])); S.append(dict(s,q=[q for q in Q if math.hypot(*q)<RAD+12],w=float(s['w']) if str(s.get('w') or '').replace('.','',1).isdigit() else WD.get(s['k'],3)))
SP=[(q,s) for s in S for q in s['q']]; cell={}
for q,s in SP: cell.setdefault((int(q[0]//8),int(q[1]//8)),[]).append((q,s))
def street(q,r=9):
    best=(r,None,None)
    for i in(-1,0,1):
        for j in(-1,0,1):
            for a,s in cell.get((int(q[0]//8)+i,int(q[1]//8)+j),()):
                d=math.dist(a,q)
                if d<best[0]: best=(d,s,a)
    return best
# ---- a street is as wide as the gap between its houses ----
def gap(a,n,mx=8):
    return next((x for x in np.arange(.2,mx,.2) if owner((a[0]+n[0]*x,a[1]+n[1]*x))),mx)
for s in S:
    q=s['q']; W=[]
    for k in range(0,len(q)-1,3):
        a,b=q[k],q[k+1]; l=math.dist(a,b) or 1; n=(-(b[1]-a[1])/l,(b[0]-a[0])/l)
        if owner(a) is None: W.append(gap(a,n)+gap(a,(-n[0],-n[1])))
    if W: s['w']=max(1.3,min(s['w'],sorted(W)[len(W)//3]))
# ---- heights: what the map knows, else what the style says ----
for b in B:
    r=b['r']; h=None
    try: h=float(str(b['h']).split()[0]) if b['h'] else float(b['l'])*ST['floor']+1 if b['l'] else None
    except Exception: pass
    g=[G(*q) for q in b['p']]; b['g0'],b['g1']=min(g),max(g); lv=r.choices(ST['levels'],ST['levelw'])[0]+(1 if b['a']>450 else 0)-(1 if b['a']<45 else 0); b['H']=h or lv*ST['floor']+r.uniform(.6,1.8); b['top']=sum(g)/len(g)+b['H']; b['known']=h is not None
    k=r.choices(list(ST['walls']),[w['p'] for w in ST['walls'].values()])[0]
    if b['a']>500: k=r.choice(ST['grand'])
    b['w']=ST['walls'][k]; b['tint']=r.choice(b['w']['tints']); b['trim']=r.choice(ST['trim']); b['sh']=r.choice(ST['shutters']); b['base']=r.choice([0,0,1.1,2.4,3.4]) if k=='plaster' else 0
NP=f'{H}/places/{os.path.basename(D.rstrip("/"))}.json'
if os.path.exists(NP): # what a person saw in the photos: each note finds its building by looking from where the photo was taken
    J=json.load(open(NP))
    for t in J['notes']:
        f=J['photos'][t['photo']]; x,y=(f['at'][1]-C0[1])*KX,(f['at'][0]-C0[0])*111320; half=math.atan((12 if f['portrait'] else 18)/f['f35']); h=math.radians(f['heading'])+math.atan((t['x']-.5)*2*math.tan(half)); b=None
        for d in np.arange(1.5,95,.3):
            b=owner((x+math.sin(h)*d,y+math.cos(h)*d))
            if b: break
        if not b: print('note found no building',t); continue
        if 'wall' in t: b['w']=ST['walls'][t['wall']]; b['base']=t.get('base',b['base'] if t['wall']=='plaster' else 0)
        b['tint']=t.get('tint',b['w']['tints'][0] if 'wall' in t else b['tint']); b['sh']=t.get('shutters',b['sh']); b['ivy']=t.get('ivy',0)
        if 'levels' in t: b['H']=t['levels']*ST['floor']+1.2; b['top']=sum(G(*q) for q in b['p'])/len(b['p'])+b['H']
# ---- a wall with true openings ----
_poly=P.poly
def poly(tex,tint,pts,uvs=None,n=None,shade=None):
    '''anything meant to face up really does'''
    if n is not None and tuple(n)[1]>.9:
        a=sum(pts[i-1][2]*pts[i][0]-pts[i][2]*pts[i-1][0] for i in range(len(pts)))
        if a<0: pts=list(pts)[::-1]; uvs=list(uvs)[::-1] if uvs else None; shade=list(shade)[::-1] if shade else None
    _poly(tex,tint,pts,uvs,n,shade)
P.poly=poly
class Wall:
    def __init__(s,a,b,y0,top,b_): # a->b along a counter-clockwise outline; seen from outside, left is a
        s.L=math.dist(a,b); s.a=a; s.d=((b[0]-a[0])/s.L,(b[1]-a[1])/s.L); s.n=(s.d[1],-s.d[0]); s.y0=y0; s.top=top; s.b=b_; s.N=(s.n[0],0,-s.n[1]); s.yaw=math.atan2(s.n[0],-s.n[1])
    def at(s,u,v,o=0): return (s.a[0]+s.d[0]*u+s.n[0]*o,v,-(s.a[1]+s.d[1]*u+s.n[1]*o))
    def quad(s,tex,tint,u0,v0,u1,v1,o=0,shade=None,n=None): P.poly(tex,tint,[s.at(u0,v0,o),s.at(u1,v0,o),s.at(u1,v1,o),s.at(u0,v1,o)],[(u0+s.a[0],v0),(u1+s.a[0],v0),(u1+s.a[0],v1),(u0+s.a[0],v1)],n or s.N,shade)
    def bx(s,tex,tint,u,v,o,su,sv,so,shade=1): P.box(tex,tint,s.at(u,v,o),(su,sv,so),s.yaw,shade=shade)
    def face(s,tex,tint,ops,bands=()):
        us=sorted({0,s.L}|{round(x,3) for q in ops for x in(q[0],q[0]+q[2]) if 0<x<s.L}); vs=sorted({s.y0,s.top}|{round(x,3) for q in ops for x in(q[1],q[1]+q[3]) if s.y0<x<s.top}|{x for x,_,_ in bands if s.y0<x<s.top}|{x for x in(s.y0+.9,) if x<s.top})
        for v0,v1 in zip(vs,vs[1:]):
            vm=(v0+v1)/2; t=(tex,tint)
            for y,tt,ti in bands:
                if vm<y: t=(tt,ti); break
            cut=[q for q in ops if q[1]<vm<q[1]+q[3]]; run=None
            for u0,u1 in zip(us,us[1:]):
                um=(u0+u1)/2; hole=any(q[0]<um<q[0]+q[2] for q in cut)
                if not hole: run=(run[0],u1) if run else (u0,u1)
                if (hole or u1==us[-1]) and run: s.quad(*t,run[0],v0,run[1],v1,0,None); run=None
    def reveal(s,q,tint,depth,arch=0,tex='plaster'):
        u,v,w,h=q; N=[(u,v),(u,v+h-arch)]+[(u+w/2-w/2*math.cos(math.pi*i/10),v+h-arch+arch*math.sin(math.pi*i/10)) for i in range(1,10)]*(arch>0)+[(u+w,v+h-arch),(u+w,v)]
        for (a0,b0),(a1,b1) in zip(N,N[1:]): P.poly(tex,tint,[s.at(a0,b0),s.at(a0,b0,-depth),s.at(a1,b1,-depth),s.at(a1,b1)],shade=[.92,.62,.62,.92])
        return N
    def arch(s,q,tex,tint,depth,ring=None,proud=.05):
        """round the top of an opening: fill the corners, line it, add a ring of stones"""
        u,v,w,h=q; r=w/2; vs=v+h-r; N=s.reveal(q,ring or tint,depth,r,'ashlar'); pts=[(u+r-r*math.cos(math.pi*i/12),vs+r*math.sin(math.pi*i/12)) for i in range(13)]
        for i in range(12):
            (a,b),(c,d)=pts[i],pts[i+1]; q4=[s.at(a,b),s.at(c,d),s.at(c,v+h),s.at(a,v+h)]; P.poly(tex,tint,q4,[(a+s.a[0],b),(c+s.a[0],d),(c+s.a[0],v+h),(a+s.a[0],v+h)],s.N)
        if ring:
            k=max(9,int(w*7)|1); rr=.20+.05*w
            for i in range(k):
                t0,t1=math.pi*(i+.04)/k,math.pi*(i+.96)/k; f=lambda t,R_,o:s.at(u+r-R_*math.cos(t),vs+R_*math.sin(t),o); R2=r+rr*(1.12 if i==k//2 else 1); c=.90+.14*((i*37)%5)/5
                P.poly('ashlar',ring,[f(t0,r,proud),f(t1,r,proud),f(t1,R2,proud),f(t0,R2,proud)],[(t0*r,0),(t1*r,0),(t1*r,rr),(t0*r,rr)],s.N,[c]*4); P.poly('ashlar',ring,[f(t0,R2,proud),f(t1,R2,proud),f(t1,R2,0),f(t0,R2,0)],shade=[.8]*4)
            for x in(u-rr/2,u+w+rr/2):
                y=v
                while y<vs-.05: hh=min(.42+.12*R.random(),vs-y); s.bx('ashlar',ring,x,y+hh/2,.0,rr,hh-.012,proud*2,.9+.12*R.random()); y+=hh
        return N
LIGHT=[]; stat=dict(windows=0,doors=0,shops=0,passages=0,lamps=0,steps=0)
def window(w,u,v,ww,h,b,barred=False,arched=False):
    r=b['r']; q=(u,v,ww,h); stat['windows']+=1; w.reveal(q,b['trim'],.20)
    lit=r.random()<ST.get('lit',.05); w.quad('glass','#6b5636' if lit else r.choice(['#1d2429','#252c30','#2c2f2e']),u,v,u+ww,v+h,-.18)
    if not barred and r.random()<.5: w.quad('matte',r.choice(['#d9d2c2','#cfc8b8','#b9b09c']),u+.04,v+.1,u+ww*.46,v+h,-.175,[.6]*4)
    fr='#efe9dc' if r.random()<.45 else '#5a4632'
    for x,y,a,c in((u+ww/2,v+.03,ww,.06),(u+ww/2,v+h-.03,ww,.06),(u+.03,v+h/2,.06,h),(u+ww-.03,v+h/2,.06,h),(u+ww/2,v+h/2,.07,h),(u+ww/2,v+h*.66,ww,.045)): w.bx('paint',fr,x,y,-.15,a,c,.05)
    if ST.get('surround'):
        for x,y,a,c in((u-.07,v+h/2,.14,h+.02),(u+ww+.07,v+h/2,.14,h+.02),(u+ww/2,v+h+.09,ww+.34,.18)): w.bx('ashlar',b['trim'],x,y,.015,a,c,.07)
        w.bx('ashlar',b['trim'],u+ww/2,v-.06,.05,ww+.40,.12,.20)
        if b.get('grand'): w.bx('ashlar',b['trim'],u+ww/2,v+h+.27,.09,ww+.56,.10,.26)
    if barred:
        for i in range(1,5): p=u+ww*i/5; P.rod('metal','#2a2623',w.at(p,v,-.05),w.at(p,v+h,-.05),.012,5)
        for i in(1,2,3): y=v+h*i/4; P.rod('metal','#2a2623',w.at(u,y,-.05),w.at(u+ww,y,-.05),.010,5)
        return
    m=r.random(); c=b['sh']; hw=ww/2
    def leaf(x0,x1,o,sh=1):
        w.bx('shutter',c,(x0+x1)/2,v+h/2,o,x1-x0-.02,h,.035,sh)
        for x,y,a,d in((x0+.035,v+h/2,.07,h),(x1-.035,v+h/2,.07,h),((x0+x1)/2,v+.04,x1-x0,.08),((x0+x1)/2,v+h-.04,x1-x0,.08),((x0+x1)/2,v+h*.45,x1-x0,.07)): w.bx('paint',c,x,y,o+.012,a-.02,d,.045,.92*sh)
    if b.get('noshut'): return
    if m<.34: leaf(u,u+hw,-.03); leaf(u+hw,u+ww,-.03)
    elif m<.86: leaf(u-hw-.03,u-.03,.075); leaf(u+ww+.03,u+ww+hw+.03,.075)
    elif m<.95: leaf(u,u+hw,-.03); leaf(u+ww+.03,u+ww+hw+.03,.075)
def door(w,u,v,ww,h,b):
    stat['doors']+=1; q=(u,v,ww,h); r=ww/2; w.arch(q,b['w']['tex'] if not b['base'] else 'rubble',b['tint'] if not b['base'] else ST['basetint'],.32,b['trim']); c=b['r'].choice(ST['doors']); w.quad('wood',c,u,v,u+ww,v+h-r,-.30)
    P.poly('glass','#1f2224',[w.at(u+r-r*math.cos(math.pi*i/12),v+h-r+r*math.sin(math.pi*i/12),-.30) for i in range(13)][::-1],n=w.N)
    for i in range(1,6): t=math.pi*i/6; P.rod('metal','#26221f',w.at(u+r,v+h-r,-.27),w.at(u+r-r*math.cos(t)*.97,v+h-r+r*math.sin(t)*.97,-.27),.014,5)
    w.bx('wood',c,u+r,v+h-r,-.27,ww,.10,.08,.8)
    for k in(0,1):
        for l in range(3): w.bx('wood',c,u+ww*(.26+.48*k),v+(h-r)*(.18+.30*l),-.275,ww*.36,(h-r)*.22,.04,.86)
    w.bx('metal','#b0904a',u+r+.09,v+1.05,-.24,.05,.05,.07); w.bx('ashlar',b['trim'],u+r,v+.05,.10,ww+.5,.16,.5)
def shop(w,u,v,ww,h,b,name=None):
    stat['shops']+=1; r=b['r']; q=(u,v,ww,h); arched=ww<3 and r.random()<.7
    if arched: w.arch(q,b['w']['tex'] if not b['base'] else 'rubble',b['tint'] if not b['base'] else ST['basetint'],.34,b['trim'])
    else: w.reveal(q,b['trim'],.30,tex='ashlar'); [w.bx('ashlar',b['trim'],x,y,.02,a,c,.09) for x,y,a,c in((u-.13,v+h/2,.26,h),(u+ww+.13,v+h/2,.26,h),(u+ww/2,v+h+.14,ww+.6,.28))]
    warm=r.choice(['#c79b62','#d8b684','#b98a55']); w.quad('glow' if r.random()<ST.get('shoplit',.55) else 'glass','#8a6a42' if r.random()<.6 else '#5c4a34',u,v+.35,u+ww,v+h,-.95); fr=r.choice(['#2b2723','#3d2f24','#5b3a2a','#2f4038','#e3dccb'])
    w.quad('glass','#39352f',u,v,u+ww,v+.45,-.29); n=max(2,round(ww/.95))
    for i in range(n+1): w.bx('paint',fr,u+ww*i/n,v+h/2,-.27,.07,h,.07)
    for y in(v+.42,v+h-.62,v+h-.04): w.bx('paint',fr,u+ww/2,y,-.27,ww,.07,.07)
    pal=r.sample(['#c9a36b','#a7442f','#e4dbc5','#567a43','#33566b','#d8c9a8','#7a5236','#c4b7a0','#8c3b2c'],4)
    for y in(v+.52,v+1.02,v+1.52):
        w.bx('wood','#6b4a33',u+ww/2,y,-.66,ww,.03,.30); x=u+.12
        while x<u+ww-.15: e=r.uniform(.07,.20); hh=r.uniform(.10,.34); r.random()<.8 and w.bx('matte',r.choice(pal),x+e/2,y+hh/2+.015,-.66+r.uniform(-.06,.06),e*.9,hh,.16); x+=e+.02
    if not arched and r.random()<.45:
        c=r.choice(ST['awnings']); P.awning(P,lambda x,y,d=0:Vector(w.at(x,y,d)),u-.15,v+h+.02,ww+.3,1.25,c,None) if 0 else Place.awning(P,lambda x,y,d=0:w.at(x,y,d),u-.15,v+h+.05,ww+.3,1.25,c,None,.45)
    if name: sign(w,u+ww/2,v+h+(.52 if arched else .30),name,ww+.7,b)
def sign(w,u,v,name,ww,b):
    name=name.split(' - ')[0].strip()[:20]; c=bpy.data.curves.new('t','FONT'); c.body=name.upper(); c.align_x='CENTER'; c.align_y='CENTER'; c.size=.30; c.resolution_u=2; o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(o); L=max(.3,max(x.co.x for x in me.vertices)*2) if len(me.vertices) else 1; k=min(1.15,(ww-.3)/L); r=b['r']; bg,fg=r.choice(ST['signs'])
    w.bx('paint',bg,u,v,.07,min(ww,L*k+.5),.46,.07)
    for f in me.polygons: P.poly('paint',fg,[w.at(u+me.vertices[i].co.x*k,v+me.vertices[i].co.y*k,.112) for i in f.vertices],n=w.N)
    bpy.data.objects.remove(o,do_unlink=True)
# ---- where alleys run under buildings ----
holes={}; COV={(round(q[0],1),round(q[1],1)) for s in S if s.get('cov') and len(s['q'])>1 for q in(s['q'][0],s['q'][-1])}; touch=lambda q:(round(q[0],1),round(q[1],1)) in COV
for s in S:
    q=s['q']; ow=[owner(x) for x in q]; i=0
    while i<len(q):
        if ow[i] is None: i+=1; continue
        j=i
        while j+1<len(q) and ow[j+1] is not None: j+=1
        if (s.get('cov') or ST['passages'] or (i==0 and touch(q[0])) or (j==len(q)-1 and touch(q[-1]))) and s['k']!='service' and j-i<45: s.setdefault('under',[]).append((i,j))
        i=j+1
    for a in range(len(q)-1):
        if ow[a] is ow[a+1]: continue
        for b in {id(x):x for x in(ow[a],ow[a+1]) if x}.values():
            if any(i-1<=a<=j for i,j in s.get('under',[])): holes.setdefault(id(b),[]).append((((q[a][0]+q[a+1][0])/2,(q[a][1]+q[a+1][1])/2),s))
# ---- shops and names go to the wall they stand by ----
names={}
for t in M['P']:
    if not t['name'] or t['k'] in('historic','tree'): continue
    best=(7,None)
    for b in B:
        x0,y0,x1,y1=b['box']
        if not(x0-7<t['p'][0]<x1+7 and y0-7<t['p'][1]<y1+7): continue
        for i in range(len(b['p'])):
            a,c=b['p'][i-1],b['p'][i]; L=math.dist(a,c)
            if L<3: continue
            u=max(1.4,min(L-1.4,((t['p'][0]-a[0])*(c[0]-a[0])+(t['p'][1]-a[1])*(c[1]-a[1]))/L)); w=(a[0]+(c[0]-a[0])*u/L,a[1]+(c[1]-a[1])*u/L); d=math.dist(w,t['p']); n=((c[1]-a[1])/L,-(c[0]-a[0])/L); f=(w[0]+n[0]*2,w[1]+n[1]*2)
            d+=6*(owner(f) is not None)+(0 if street(f,7)[1] else 4)
            if d<best[0]: best=(d,(id(b),i-1 if i else len(b['p'])-1,u))
    if best[1]: names.setdefault(best[1][:2],[]).append((best[1][2],t['name']))
# ---- every wall of every building ----
arches=[]; PH_=ST['floor']
for b in B:
    p=b['p']; r=b['r']; b['grand']=b['a']>500; b['noshut']=b['grand'] and r.random()<.6; tw=b['w']; hs=holes.get(id(b),[])
    for i in range(len(p)):
        a,c=p[i],p[(i+1)%len(p)]; L=math.dist(a,c)
        if L<.15: continue
        n=((c[1]-a[1])/L,-(c[0]-a[0])/L); near=lambda u,o:(a[0]+(c[0]-a[0])*u/L+n[0]*o,a[1]+(c[1]-a[1])*u/L+n[1]*o); nb=[owner(near(L*t,.6),b) for t in(.12,.5,.88)]; ga,gc=G(*a),G(*c); gm=max(ga,gc); lo=min(ga,gc)-.6
        party=sum(x is not None for x in nb)>=2
        if party:
            t=min(x['top'] for x in nb if x)
            if t<b['top']-.3: Wall(a,c,t-.4,b['top'],b).face(tw['tex'],b['tint'],[])
            my=[h for h in hs if abs((h[0][0]-a[0])*n[0]+(h[0][1]-a[1])*n[1])<1.0]
            continue
        w=Wall(a,c,lo,b['top'],b); d,s,_=street(near(L/2,1.5),11); far=math.hypot(*near(L/2,0)); ops=[]; todo=[]; free=[]; bands=[(gm+b['base'],'rubble',ST['basetint'])] if b['base'] else []
        for (hx,hy),st in hs:
            u=(hx-a[0])*(c[0]-a[0])/L+(hy-a[1])*(c[1]-a[1])/L; o=abs((hx-a[0])*n[0]+(hy-a[1])*n[1])
            if o<1.0 and -.5<u<L+.5:
                ww=min(L-.3,max(1.9,min(3.4,st['w']*.95))); u=max(ww/2+.1,min(L-ww/2-.1,u)); g=G(*near(u,0))
                if ww<1.2 or any(abs(u-(x[0]+x[2]/2))<ww for x in ops): continue
                q=(u-ww/2,g-.5,ww,min(3.5,1.2+ww)+.5); ops.append(q); free.append((q[0]-.5,q[0]+ww+.5)); todo.append(('pass',q)); stat['passages']+=1
        alley=s is not None and (s['w']<=ST['alley'] or s['k'] in('steps','footway')) and b['a']<900; busy=s is not None and not alley and s['k'] in ST['busy']
        def clear(x0,x1): return x0>.25 and x1<L-.25 and all(x1<f0 or x0>f1 for f0,f1 in free)
        if L>2.2 and far<RAD+6:
            pitch=r.uniform(*ST['pitch']); k=max(1,int((L-1.0)/pitch)); xs=[L/2+(j-(k-1)/2)*pitch for j in range(k)]; g1=max(ga,gc)
            nm=sorted(names.get((id(b),i),[])); used=[]
            for u,name in nm:
                ww=min(2.6,L-1.2); u=max(ww/2+.4,min(L-ww/2-.4,u))
                if clear(u-ww/2-.35,u+ww/2+.35): g=G(*near(u,.3)); q=(u-ww/2,g+.02,ww,2.9); ops.append(q); free.append((q[0]-.4,q[0]+ww+.4)); todo.append(('shop',q,name))
            for j,u in enumerate(xs): # the ground floor
                g=G(*near(u,.3)); x=r.random()
                if s is None: continue
                if busy and x<.62: ww=min(2.5,pitch-.8); q=(u-ww/2,g+.02,ww,2.95)
                elif x<(.30 if alley else .80): ww=r.choice([1.15,1.3,1.6]); q=(u-ww/2,g+.04,ww,1.95+ww*.5)
                else:
                    if r.random()<.55: q=(u-.36,g+1.7+r.random()*.5,.72,.62); 
                    else: continue
                if clear(q[0]-.3,q[0]+q[2]+.3) and q[1]+q[3]<b['top']-.5: ops.append(q); free.append((q[0]-.3,q[0]+q[2]+.3)); todo.append((('shop',q,None) if q[2]>2 else ('door',q) if q[3]>1.8 else ('bar',q)))
            ww,hh=r.uniform(.92,1.10),r.uniform(1.55,1.95); fl=1
            while g1+fl*PH_+hh+.9<b['top'] and fl<9:
                att=g1+(fl+1)*PH_+hh+.9>=b['top'] and fl>1; h2=hh*(.62 if att else 1); 
                for u in xs:
                    if r.random()<(ST['blankalley'] if alley or s is None else .06): continue
                    q=(u-ww/2,g1+fl*PH_+.75,ww,h2)
                    if .55<q[0] and q[0]+ww<L-.55 and not any(o[0]-.2<q[0]+ww and q[0]<o[0]+o[2]+.2 and o[1]<q[1]+h2+.1 and q[1]<o[1]+o[3]+.3 for o in ops): ops.append(q); todo.append(('win',q))
                fl+=1
        w.face(tw['tex'],b['tint'],ops,bands)
        for t in todo:
            q=t[1]
            if t[0]=='win': window(w,*q,b)
            elif t[0]=='bar': window(w,*q,b,True)
            elif t[0]=='door': door(w,*q,b)
            elif t[0]=='shop': shop(w,*q,b,t[2])
            else: w.arch(q,'rubble' if b['base'] else tw['tex'],ST['basetint'] if b['base'] else b['tint'],.7,b['trim'],.07)
        if L>1.5 and s is not None:
            if b['grand']: # string courses on the big palazzi
                for f in(1,2): y=max(ga,gc)+f*PH_+.32; y<b['top']-1 and w.bx('ashlar',b['trim'],L/2,y,.05,L,.20,.16)
            if tw['tex']=='plaster' and r.random()<.7: # cornerstones
                y=max(ga,gc)+b['base']-.2
                while y<b['top']-.7: e=.34 if int(y/.38)%2 else .52; w.bx('ashlar',b['trim'],e/2,y+.17,.012,e,.34,.05,.9+.14*r.random()); y+=.38
            x=r.choice([.22,L-.22]); 
            if r.random()<.6: P.rod('metal',r.choice(ST['pipes']),w.at(x,b['top']-.25,.11),w.at(x,min(ga,gc)+.1,.11),.052,8)
            if r.random()<.5: y=max(ga,gc)+PH_+r.random(); P.rod('plastic','#2b2926',w.at(.1,y,.03),w.at(L-.1,y+.05,.03),.011,4)
            if b.get('ivy') or r.random()<ST['ivy']*(1.6 if alley else .6): # ivy climbs one side of the wall
                iw=L*.92 if b.get('ivy') else min(L*.5,r.uniform(1.5,3.5)); iu=r.uniform(0,max(.1,L-iw)); ih=(b['top']-gm)*(.93 if b.get('ivy') else r.uniform(.5,.95))
                for _ in range(int(min(9000,iw*ih*95))):
                    x,y=iu+iw*r.random(),r.random()
                    if r.random()>1.15-.8*y*abs((x-iu)/iw-.5)*2: continue
                    y=gm+ih*y; e=r.uniform(.055,.105); t=r.random()*6.3; o=.03+.13*r.random()
                    if any(q[0]<x<q[0]+q[2] and q[1]<y<q[1]+q[3] for q in ops) and r.random()<.8: continue
                    P.poly('leaf',r.choice(['#3f5f2b','#4d6f33','#365325','#5a7d3a']),[w.at(x+e*math.cos(t+k*1.57),y+e*math.sin(t+k*1.57),o+.03*math.sin(k*2+t)) for k in range(4)],n=(w.N[0]+r.uniform(-.4,.4),.5,w.N[2]+r.uniform(-.4,.4)))
            if alley and L>4 and r.random()<.55 or busy and L>7 and r.random()<.6: # lantern on a bracket
                u=r.uniform(1,L-1); y=G(*near(u,.5))+3.7; stat['lamps']+=1; P.rod('metal','#221f1c',w.at(u,y+.35,.02),w.at(u,y+.42,.62),.018,6); P.rod('metal','#221f1c',w.at(u,y-.05,.02),w.at(u,y+.40,.45),.012,5); c_=w.at(u,y+.13,.62); P.cyl('metal','#221f1c',(c_[0],c_[1]+.24,c_[2]),.16,.10,seg=6,r2=.03); P.cyl('glow','#ffd79a',(c_[0],c_[1]+.05,c_[2]),.09,.26,seg=6,r2=.13); P.cyl('metal','#221f1c',(c_[0],c_[1]-.10,c_[2]),.10,.03,seg=6); LIGHT.append((w.at(u,y,.8),18))
            if r.random()<.35 and L>3: u=r.uniform(.8,L-.8); P.put('potted_plant_04' if r.random()<.6 else 'potted_plant_01',W3(*near(u,.24),G(*near(u,.24))+.02),r.random()*6,.8+r.random()*.5,ratio=.25) if clear(u-.2,u+.2) and alley and s['w']>2.2 else None
    # ---- roof: tiles over deep eaves ----
    m=len(p); off=[]; mw=min(b['box'][2]-b['box'][0],b['box'][3]-b['box'][1]); dn=min(3.2,mw*.30)
    for i in range(m):
        a,o,c=p[i-1],p[i],p[(i+1)%m]; d1=((o[0]-a[0]),(o[1]-a[1])); d2=((c[0]-o[0]),(c[1]-o[1])); l1,l2=math.hypot(*d1),math.hypot(*d2); n1=(d1[1]/l1,-d1[0]/l1); n2=(d2[1]/l2,-d2[0]/l2); bx=(n1[0]+n2[0],n1[1]+n2[1]); k=max(.45,(bx[0]**2+bx[1]**2)/2); off.append((bx[0]/k/1,bx[1]/k/1))
    ev=ST['eave']; tp=b['top']; A2=lambda q:sum(q[i-1][0]*q[i][1]-q[i][0]*q[i-1][1] for i in range(len(q)))
    def good(d): q=[(o[0]-f[0]*d,o[1]-f[1]*d) for o,f in zip(p,off)]; return A2(q)>0 and all((q[(i+1)%m][0]-q[i][0])*(p[(i+1)%m][0]-p[i][0])+(q[(i+1)%m][1]-q[i][1])*(p[(i+1)%m][1]-p[i][1])>-.02 for i in range(m)) and all(inside(k,p) for k in q)
    dn=next((dn*k for k in(1,.7,.45,.28,.15) if good(dn*k)),.05); out=[(q[0]+f[0]*ev,q[1]+f[1]*ev) for q,f in zip(p,off)]; inn=[(q[0]-f[0]*dn,q[1]-f[1]*dn) for q,f in zip(p,off)]; rt=r.choice(ST['roofs']); sl=ST['slope']
    for i in range(m):
        j=(i+1)%m; L=math.dist(p[i],p[j])
        if L<.1: continue
        qs=[W3(*out[i],tp-ev*sl+.16),W3(*out[j],tp-ev*sl+.16),W3(*inn[j],tp+dn*sl+.16),W3(*inn[i],tp+dn*sl+.16)]; P.poly('roof',rt,qs,[(0,0),(L,0),(L*.7,dn+ev),(L*.3,dn+ev)]); P.poly('wood',ST['soffit'],[W3(*p[i],tp+.05),W3(*p[j],tp+.05),W3(*out[j],tp-ev*sl+.06),W3(*out[i],tp-ev*sl+.06)],n=(0,-1,0)); P.poly('metal','#6b4a35',[W3(*out[i],tp-ev*sl+.02),W3(*out[j],tp-ev*sl+.02),W3(*out[j],tp-ev*sl+.17),W3(*out[i],tp-ev*sl+.17)])
        if L>1 and math.hypot(*p[i])<RAD and owner(((p[i][0]+p[j][0])/2+off[i][0]*.8,(p[i][1]+p[j][1])/2+off[i][1]*.8),b) is None: # rafter tails
            w=Wall(p[i],p[j],0,1,b)
            for t in range(int(L/.62)+1): u=min(L-.05,.05+t*.62); P.box('wood',ST['soffit'],w.at(u,tp-.10-ev*sl*.4,ev*.45),(.09,.12,ev*.95),w.yaw,shade=.8,faces='+x-x-y+z')
    from mathutils.geometry import tessellate_polygon
    for t in tessellate_polygon([[Vector((q[0],q[1],0)) for q in inn]]): q=[inn[k] for k in t]; ar=(q[1][0]-q[0][0])*(q[2][1]-q[0][1])-(q[2][0]-q[0][0])*(q[1][1]-q[0][1]); q=q if ar>0 else q[::-1]; P.poly('roof',rt,[W3(*k,tp+dn*sl+.16) for k in q],n=(0,1,0))
    if r.random()<.8:
        q=inn[0]; x,y=(q[0]*.7+sum(k[0] for k in inn)/m*.3,q[1]*.7+sum(k[1] for k in inn)/m*.3); P.box('plaster',b['tint'],W3(x,y,tp+dn*sl+.6),(.6,1.2,.8)); P.box('roof',rt,W3(x,y,tp+dn*sl+1.25),(.8,.1,1.0))
# ---- under the buildings: a stone tunnel ----
for s in S:
    for i,j in s.get('under',[]):
        q=s['q'][max(0,i-1):j+2]; hw=max(1.9,min(3.4,s['w']*.95))/2+.12; prev=None
        for k,a in enumerate(q):
            c,d=q[max(0,k-1)],q[min(len(q)-1,k+1)]; l=math.dist(c,d) or 1; n=(-(d[1]-c[1])/l,(d[0]-c[0])/l); g=G(*a); hh=min(3.5,1.2+2*hw)-hw
            ring=[(a[0]+n[0]*x,a[1]+n[1]*x,g+y) for x,y in [(hw,-.3),(hw,hh)]+[(hw*math.cos(math.pi*t/8),hh+hw*math.sin(math.pi*t/8)) for t in range(1,8)]+[(-hw,hh),(-hw,-.3)]]
            if prev:
                ln=0
                for t in range(len(ring)-1):
                    A_,B_,C_,D_=prev[t],prev[t+1],ring[t+1],ring[t]; w_=math.dist(A_,B_); mid=(a[0],a[1],g+1.4); q4=[W3(*A_),W3(*B_),W3(*C_),W3(*D_)]; v=Vector(W3(*mid))-Vector(q4[0]); nn=(Vector(q4[1])-Vector(q4[0])).cross(Vector(q4[2])-Vector(q4[0]))
                    uv=[(k-1,ln),(k-1,ln+w_),(k,ln+w_),(k,ln)]; 
                    if nn.dot(v)<0: q4,uv=q4[::-1],uv[::-1]
                    P.poly('rubble',ST['basetint'],q4,uv); ln+=w_
            prev=ring
# ---- the ground, then the streets on it ----
n=int(RAD/1.1); hx=RAD+14
for j in range(-n,n):
    for i in range(-n,n):
        q=[(i/n*hx,j/n*hx),((i+1)/n*hx,j/n*hx),((i+1)/n*hx,(j+1)/n*hx),(i/n*hx,(j+1)/n*hx)]; P.poly('slabs',ST['ground'],[W3(*k,G(*k)-.012) for k in q],[(k[0],k[1]) for k in q])
order=dict(service=0,residential=1,tertiary=1,unclassified=1,footway=2,pedestrian=3,steps=4)
for s in sorted(S,key=lambda s:order.get(s['k'],2)):
    q=s['q']; tex,tint=ST['paving'].get(s['k'],ST['paving']['pedestrian']); hw=s['w']/2; lift=.0025*(1+order.get(s['k'],2))
    if len(q)<2 or s.get('area'): continue
    nrm=[]
    for k in range(len(q)): c,d=q[max(0,k-1)],q[min(len(q)-1,k+1)]; l=math.dist(c,d) or 1; nrm.append((-(d[1]-c[1])/l,(d[0]-c[0])/l))
    if s['k']=='steps' or (s['w']<=ST['alley'] and abs(G(*q[0])-G(*q[-1]))>.07*len(q) and len(q)>4): # real steps, brick with a pale stone lip
        run=0; g=[G(*k) for k in q]; tot=sum(math.dist(a,b) for a,b in zip(q,q[1:])); drop=g[-1]-g[0]; N_=max(3,int(tot/(.62 if s['k']!='steps' else .42))); acc=[0]
        for a,b in zip(q,q[1:]): acc.append(acc[-1]+math.dist(a,b))
        def pt(t): k=min(len(q)-2,max(0,bisect.bisect_right(acc,t)-1)); f=(t-acc[k])/max(1e-6,acc[k+1]-acc[k]); return tuple(q[k][c]+(q[k+1][c]-q[k][c])*f for c in(0,1)),nrm[k]
        for k in range(N_):
            (a,n0),(b,n1)=pt(tot*k/N_),pt(tot*(k+1)/N_); y=max(G(*a),G(*b))+.03; stat['steps']+=1; up=G(*b)>G(*a); f,nf=((a,n0) if up else (b,n1)); L_=lambda c,nn,x,h:W3(c[0]+nn[0]*x,c[1]+nn[1]*x,h); P.poly('herring',ST['steptint'],[L_(a,n0,-hw,y),L_(b,n1,-hw,y),L_(b,n1,hw,y),L_(a,n0,hw,y)],[(k*.6,-hw),(k*.6+.6,-hw),(k*.6+.6,hw),(k*.6,hw)],n=(0,1,0))
            dx,dy=(b[0]-a[0]),(b[1]-a[1]); l=math.hypot(dx,dy) or 1; e=.13*(1 if up else -1); f2=(f[0]+dx/l*e,f[1]+dy/l*e); r1=[L_(f,nf,-hw,y+.004),L_(f2,nf,-hw,y+.004),L_(f2,nf,hw,y+.004),L_(f,nf,hw,y+.004)]; P.poly('ashlar',ST['lip'],r1 if up else r1[::-1],n=(0,1,0)); P.poly('ashlar',ST['lip'],[L_(f,nf,-hw,y-.24),L_(f,nf,hw,y-.24),L_(f,nf,hw,y+.004),L_(f,nf,-hw,y+.004)],shade=[.7]*4)
        continue
    d=0
    for k in range(len(q)-1):
        a,b=q[k],q[k+1]; e=math.dist(a,b); V=[(a[0]-nrm[k][0]*hw,a[1]-nrm[k][1]*hw),(b[0]-nrm[k+1][0]*hw,b[1]-nrm[k+1][1]*hw),(b[0]+nrm[k+1][0]*hw,b[1]+nrm[k+1][1]*hw),(a[0]+nrm[k][0]*hw,a[1]+nrm[k][1]*hw)]
        P.poly(tex,tint,[W3(*c,G(*c)+lift) for c in V],[(d,-hw),(d+e,-hw),(d+e,hw),(d,hw)],n=(0,1,0)); d+=e
    if s['k'] in('residential','tertiary'):
        for sg in(-1,1): [P.box('ashlar',ST['lip'],W3(a[0]+nrm[k][0]*hw*sg,a[1]+nrm[k][1]*hw*sg,G(*a)+.04),(1.02,.16,.22),math.atan2(q[k+1][1]-a[1],q[k+1][0]-a[0])) for k,a in enumerate(q[:-1])]
    if s['k']=='pedestrian' and s['w']>ST['alley']: # a paler gutter line down each side, and drains
        for sg in(-1,1):
            for k in range(len(q)-1): a,b=q[k],q[k+1]; o0,o1=hw*sg*.78,hw*sg*.78+.22*sg; V=[(a[0]+nrm[k][0]*o0,a[1]+nrm[k][1]*o0),(b[0]+nrm[k+1][0]*o0,b[1]+nrm[k+1][1]*o0),(b[0]+nrm[k+1][0]*o1,b[1]+nrm[k+1][1]*o1),(a[0]+nrm[k][0]*o1,a[1]+nrm[k][1]*o1)]; V=V[::sg*-1]; P.poly('ashlar',ST['lip'],[W3(*c,G(*c)+lift+.008) for c in V],n=(0,1,0))
    for k in range(6,len(q)-1,17): a=q[k]; P.box('metal','#4b4a47',W3(a[0]+nrm[k][0]*.5,a[1]+nrm[k][1]*.5,G(*a)+lift+.004),(.62,.012,.42),math.atan2(nrm[k][1],nrm[k][0]),shade=.8)
# ---- life: cafe tables by the restaurants, cables, bollards, parked things ----
def cafe(x,y,yaw,r):
    g=G(x,y); c=r.choice(ST['parasols']); P.cyl('wood','#8a6a48',W3(x,y,g+1.3),.03,2.6,seg=6)
    for k in range(8):
        a,b=[(1.35*math.cos(yaw+.39+k*math.pi/4+d),1.35*math.sin(yaw+.39+k*math.pi/4+d)) for d in(0,math.pi/4)]; A_,B_,T_=W3(x+a[0],y+a[1],g+2.25),W3(x+b[0],y+b[1],g+2.25),W3(x,y,g+2.75); P.poly('matte',c,[A_,B_,T_]); P.poly('matte',c,[B_,A_,W3(x,y,g+2.72)],shade=[.55]*3); lo=lambda p:(p[0],p[1]-.17,p[2]); P.poly('matte',c,[lo(A_),lo(B_),B_,A_])
    P.cyl('metal','#3a3633',W3(x+.02,y,g+.38),.03,.74,seg=6); P.cyl('metal','#c9c2b4',W3(x,y,g+.75),.36,.03,seg=14)
    for k in range(3): t=yaw+k*2.1; cx,cy=x+.72*math.cos(t),y+.72*math.sin(t); P.box('matte','#6b4a33',W3(cx,cy,g+.45),(.40,.04,.40),t); P.box('matte','#6b4a33',W3(x+.92*math.cos(t),y+.92*math.sin(t),g+.70),(.04,.42,.38),t); [P.rod('metal','#2c2825',W3(cx+.17*math.cos(t+e),cy+.17*math.sin(t+e),g),W3(cx+.17*math.cos(t+e),cy+.17*math.sin(t+e),g+.45),.012,4) for e in(.8,2.4,3.9,5.5)]
def flat(q,r_): return owner(q) is None and all(owner((q[0]+r_*math.cos(t),q[1]+r_*math.sin(t))) is None for t in(0,1.57,3.14,4.71))
nc=0
for t in M['P']:
    if t['k'] in('restaurant','cafe','bar','ice_cream','pub') and math.hypot(*t['p'])<RAD:
        d,s,a=street(t['p'],12)
        if not s or s['w']<=ST['alley'] or s['k'] not in('pedestrian',): continue
        for k in range(R.choice([2,3,4])):
            f=.35+.12*(k%2); x,y=a[0]+(t['p'][0]-a[0])*f+R.uniform(-3.2,3.2),a[1]+(t['p'][1]-a[1])*f+R.uniform(-3.2,3.2)
            if flat((x,y),1.3): cafe(x,y,R.random()*3,R); nc+=1
for s in S:
    q=s['q']
    if s['w']<=ST['alley']+1 and not s.get('area'):
        for k in range(5,len(q)-2,9):
            a=q[k]; c,d=q[k-1],q[k+1]; l=math.dist(c,d) or 1; n=(-(d[1]-c[1])/l,(d[0]-c[0])/l); L_=next((x for x in np.arange(.5,7,.3) if owner((a[0]+n[0]*x,a[1]+n[1]*x))),None); R_=next((x for x in np.arange(.5,7,.3) if owner((a[0]-n[0]*x,a[1]-n[1]*x))),None)
            if L_ and R_ and L_+R_>1.4 and owner(a) is None:
                h=G(*a)+R.uniform(4.5,7); P.cable(W3(a[0]+n[0]*L_,a[1]+n[1]*L_,h),W3(a[0]-n[0]*R_,a[1]-n[1]*R_,h+R.uniform(-.8,.8)),.25,.012,8)
                if R.random()<ST['buttress'] and L_+R_<6.5: # the small arches that prop one house against the next
                    h=G(*a)+R.uniform(4.0,5.6); w_=(L_+R_)/2; m_=(a[0]+n[0]*(L_-w_),a[1]+n[1]*(L_-w_)); t_=(-n[1],n[0])
                    for u in range(10):
                        t0,t1=math.pi*u/10,math.pi*(u+1)/10; f=lambda t,z,o:W3(m_[0]+n[0]*w_*math.cos(t)+t_[0]*o,m_[1]+n[1]*w_*math.cos(t)+t_[1]*o,z); y0,y1=h+w_*.55*math.sin(t0),h+w_*.55*math.sin(t1); top_=h+w_*.55+.35
                        for o,sg in((.3,1),(-.3,-1)): v=[f(t0,y0,o),f(t1,y1,o),f(t1,top_,o),f(t0,top_,o)]; v=v if sg<0 else v[::-1]; P.poly('rubble',ST['basetint'],v,n=(t_[0]*sg,0,-t_[1]*sg))
                        P.poly('ashlar',ST['trim'][0],[f(t0,y0,-.3),f(t0,y0,.3),f(t1,y1,.3),f(t1,y1,-.3)],n=(0,-1,0)); P.poly('roof',ST['roofs'][0],[f(t0,top_,.36),f(t0,top_,-.36),f(t1,top_,-.36),f(t1,top_,.36)],n=(0,1,0))
print('DRESSED',len(B),'buildings',stat,'cafe sets',nc,'known heights',sum(b['known'] for b in B),round(time.time()-T0,1),'s',{k:len(v['f']) for k,v in P.M.items()})
bpy.context.scene.view_settings.exposure=ST.get('exposure',0); O=P.objects(); az,el=[math.radians(v) for v in ST['sun']]; sun=(math.cos(el)*math.sin(az),math.sin(el),-math.cos(el)*math.cos(az)); P.sky(HDR,ST.get('skyrot',0),sun,ST['sunpower'],strength=ST.get('sky',1))
for k,o in O.items(): # give the walls their relief
    f=f'{TEX}/{k}_n.jpg'
    if k in TILE and os.path.exists(f): nt=o.data.materials[0].node_tree; i=nt.nodes.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(f,check_existing=True); i.image.colorspace_settings.name='Non-Color'; uv=nt.nodes.new('ShaderNodeUVMap'); uv.uv_map='UV0'; nm=nt.nodes.new('ShaderNodeNormalMap'); nm.uv_map='UV0'; nm.inputs[0].default_value=1.0; nt.links.new(uv.outputs[0],i.inputs[0]); nt.links.new(i.outputs[0],nm.inputs[1]); nt.links.new(nm.outputs[0],nt.nodes['Principled BSDF'].inputs['Normal'])
print('MESHES',round(time.time()-T0,1),'s')
for v in VIEWS:
    f=v.split(':'); name=f[0]; bpy.context.scene.render.image_settings.file_format='JPEG'
    if name=='air': P.look(f'{OUT}/air.jpg',(95,95,130),(0,0,0),fov=48,res=(1400,900),spp=40); continue
    la,lo,hd,f35=[float(x) for x in f[1:5]]; x,y=(lo-C0[1])*KX,(la-C0[0])*111320; port=f[5][0]=='p'; e=float(f[6]) if len(f)>6 else 1.6
    if owner((x,y)): d,s,a=street((x,y),14); print(name,'photo point is inside a building by the map; moved',round(math.dist(a,(x,y)),1) if a else None,'m'); x,y=a or (x,y)
    bpy.context.scene.view_settings.exposure=ST.get('exposure',0)+(float(f[8]) if len(f)>8 else 0) # a phone brightens a dark alley; so do we
    h=math.radians(hd); g=G(x,y)+e; bpy.context.scene.cycles.samples=40; long=2*math.degrees(math.atan(18/f35)); P.look(f'{OUT}/{name}.jpg',W3(x,y,g),W3(x+math.sin(h),y+math.cos(h),g+float(f[7]) if len(f)>7 else g+.10),fov=long,res=(720,960) if port else (960,720),spp=40)
print('DONE',round(time.time()-T0,1),'s')
