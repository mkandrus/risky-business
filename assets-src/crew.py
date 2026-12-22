# The crew: natural proportions, oversized Japanese streetwear. Garments are draped with a real cloth simulation.
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
import random, time
OUT=sys.argv[sys.argv.index('--')+1]; PREV=sys.argv[sys.argv.index('--')+2]; ONLY=sys.argv[sys.argv.index('--')+3:]
reset(); T0=time.time()
def V3(*a): return Vector(a)
SH=.180; ELB=(.362,.012,1.200); WR=(.520,-.022,1.005)
AD=(Vector(WR)-Vector(ELB)).normalized(); HANDL=.17
def mir(p,s): return (p[0]*s,p[1],p[2])
B=[('hips',-1,(0,0,.95),(0,0,1.05)),('spine',0,(0,0,1.05),(0,.005,1.20)),('chest',1,(0,.005,1.20),(0,.01,1.42)),('neck',2,(0,.012,1.455),(0,-.002,1.535)),('head',3,(0,-.002,1.535),(0,-.01,1.72))]
def addside(s,n):
    b=len(B); a=Vector(mir(WR,s)); d=Vector(mir(AD,s)); f=a+d*.085; e=f+d*.045; g=e+d*.045
    B.extend([('clav'+n,2,mir((.03,.0,1.43),s),mir((SH,.008,1.425),s)),('arm'+n,b,mir((SH,.008,1.425),s),mir(ELB,s)),('fore'+n,b+1,mir(ELB,s),mir(WR,s)),('hand'+n,b+2,tuple(a),tuple(f)),('fing'+n,b+3,tuple(f),tuple(e)),('tips'+n,b+4,tuple(e),tuple(g)),('thumb'+n,b+3,tuple(a+d*.03+V3(0,-.03,0)),tuple(a+d*.075+V3(0,-.062,0)))])
addside(1,'L'); addside(-1,'R')
for s,n in ((1,'L'),(-1,'R')):
    b=len(B); B.extend([('leg'+n,0,mir((.088,0,.93),s),mir((.098,-.008,.505),s)),('shin'+n,b,mir((.098,-.008,.505),s),mir((.104,.018,.095),s)),('foot'+n,b+1,mir((.104,.018,.095),s),mir((.115,-.10,.045),s)),('toe'+n,b+2,mir((.115,-.10,.045),s),mir((.120,-.165,.035),s))])
IX={b[0]:i for i,b in enumerate(B)}
def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)

def handmesh(m,s):
    """our detailed hand, scaled and set on the wrist"""
    F=dict(index=((.032,.045,.002),(.040,.026,.022),.0098,.05),middle=((.010,.052,.004),(.045,.029,.024),.0102,.0),ring=((-.013,.047,.002),(.041,.027,.023),.0096,-.05),pinky=((-.034,.034,-.002),(.032,.021,.020),.0085,-.12)); so=[capsule((0,-.12,-.004),(0,-.055,0),.027,.031)]
    for a,b,r1,r2 in [((.024,-.045,-.004),(.031,.040,-.002),.021,.0145),((.004,-.05,-.005),(.010,.048,-.001),.022,.0145),((-.016,-.045,-.005),(-.013,.043,-.002),.021,.014),((-.026,-.040,-.004),(-.033,.030,-.003),.019,.013),((.026,-.045,.004),(.040,-.012,.008),.021,.018)]: so.append(capsule(a,b,r1,r2,10))
    for n,(base,L,r,sp) in F.items():
        p=Vector(base); ang=.28
        for k,l in enumerate(L): q=p+Vector((math.sin(sp)*l,math.cos(sp)*math.cos(ang)*l,math.sin(ang)*l)); ang+=.30; so.append(capsule(p,q,r*(1-.06*k),r*(.95-.06*k),10)); p=q
    p=Vector((.030,-.038,.006))
    for d,l,r in [((.62,.70,.30),.038,.0150),((.40,.88,.26),.033,.0122),((.22,.96,.20),.027,.0110)]: q=p+Vector(d).normalized()*l; so.append(capsule(p,q,r,r*.9,10)); p=q
    o=blob(so,m,.0042,3,.20); F_=Vector(AD); T=Vector((0,-1,0)); Fr=Vector((-F_.x,F_.y,F_.z)); T=(T-Fr*T.dot(Fr)).normalized(); N=T.cross(Fr)
    M=Matrix((T,Fr,N)).transposed().to_4x4(); w=Vector(mir(WR,-1)); k=.98; o.data.transform(Matrix.Translation(w-(Fr*(-.075)*k))@M@Matrix.Scale(k,4))
    if s>0: o.data.transform(Matrix.Scale(-1,4,(1,0,0))); o.data.flip_normals()
    return o

def body(L):
    m=mat(L['skin'],1); w=L.get('w',1.0); so=[]
    so+=[capsule((0,.004,1.00),(0,.006,1.16),.118*w,.112*w),capsule((0,.004,1.16),(0,.010,1.34),.115*w,.120*w),capsule((-.085,.008,1.385),(.085,.008,1.385),.075,.075),capsule((-.05,.005,.955),(.05,.005,.955),.110*w,.110*w)]
    so+=[ball(.10*w,(sx*.045,.045,.95)) for sx in (1,-1)]
    for s in (1,-1): so+=[ball(.062,(s*SH*.96,.008,1.415)),capsule(mir((SH,.008,1.41),s),mir(ELB,s),.050,.040),capsule(mir((.088,0,.93),s),mir((.098,-.008,.52),s),.086,.057)]
    so+=[capsule((0,.022,1.40),(0,.008,1.55),.060,.054)]
    torso=blob(so,m,.012,4,.35)
    limbs=[]
    for s in (1,-1):
        limbs.append(blob([capsule(mir((.30,.010,1.275),s),mir(ELB,s),.043,.038),capsule(mir(ELB,s),tuple(Vector(mir(ELB,s)).lerp(Vector(mir(WR,s)),.35)),.040,.042),capsule(tuple(Vector(mir(ELB,s)).lerp(Vector(mir(WR,s)),.35)),tuple(Vector(mir(WR,s))+Vector(mir(AD,s))*.03),.042,.0265)],m,.008,4,.35)); limbs.append(handmesh(m,s))
        limbs.append(blob([capsule(mir((.093,-.004,.72),s),mir((.098,-.008,.52),s),.070,.054),ball(.050,mir((.098,-.022,.505),s)),capsule(mir((.099,.012,.47),s),mir((.102,.030,.36),s),.047,.056),capsule(mir((.102,.030,.36),s),mir((.104,.020,.10),s),.054,.034)],m,.010,4,.35))
    return torso,join(limbs)


def sculpt(prims,lo,hi,cell,m,ratio=1.0,relax=1):
    """prims: (op,shape,args,k). Smooth unions/cuts evaluated on a grid, meshed with surface nets."""
    lo=np.array(lo);n=np.ceil((np.array(hi)-lo)/cell).astype(int)+1; g=np.stack(np.meshgrid(*[lo[i]+cell*np.arange(n[i]) for i in range(3)],indexing='ij'),-1).astype('f4'); D=np.full(n,9.,'f4')
    for op,sh,a,k in prims:
        if sh=='ell':
            c,r=np.array(a[0],'f4'),np.array(a[1],'f4'); q=g-c
            if len(a)>2: R=np.array(__import__('mathutils').Euler(a[2]).to_matrix(),'f4'); q=q@R
            k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1)+1e-6; d=k0*(k0-1)/k1
        else:
            p0,p1,r0,r1=np.array(a[0],'f4'),np.array(a[1],'f4'),a[2],a[3]; ba=p1-p0; t=np.clip(((g-p0)@ba)/(ba@ba),0,1); d=np.linalg.norm(g-(p0+t[...,None]*ba),axis=-1)-(r0+(r1-r0)*t)
        if op=='sub': d=-d; h=np.clip(k-np.abs(D-d),0,None)/k; D=np.maximum(D,d)+h*h*k*.25
        else: h=np.clip(k-np.abs(D-d),0,None)/k; D=np.minimum(D,d)-h*h*k*.25
    S=D<0; c=[D[i:n[0]-1+i,j:n[1]-1+j,l:n[2]-1+l] for i in(0,1) for j in(0,1) for l in(0,1)]; off=np.array([(i,j,l) for i in(0,1) for j in(0,1) for l in(0,1)],'f4'); acc=np.zeros(c[0].shape+(3,),'f4'); cnt=np.zeros(c[0].shape,'f4')
    for a in range(8):
        for b in range(a+1,8):
            if np.abs(off[a]-off[b]).sum()!=1: continue
            x=(c[a]<0)!=(c[b]<0); t=np.where(x,c[a]/np.where(x,c[a]-c[b],1),0); acc+=(off[a]+(off[b]-off[a])*t[...,None])*x[...,None]; cnt+=x
    act=cnt>0; idx=np.full(act.shape,-1,'i4'); idx[act]=np.arange(act.sum()); V=lo+(np.argwhere(act)+acc[act]/cnt[act][:,None])*cell; F=[]
    for ax in range(3):
        u,v=[(1,2),(2,0),(0,1)][ax]; A=np.take(S,range(n[ax]-1),ax); C=np.take(S,range(1,n[ax]),ax); e=np.argwhere(A!=C); e=e[(e[:,u]>0)&(e[:,v]>0)&(e[:,u]<n[u]-1)&(e[:,v]<n[v]-1)]
        du=np.zeros(3,int);du[u]=1;dv=np.zeros(3,int);dv[v]=1; q=np.stack([idx[tuple((e-w).T)] for w in (du*0,du,du+dv,dv)],1); fl=A[tuple(e.T)]; q[~fl]=q[~fl][:,::-1]; F.append(q)
    F=np.concatenate(F); F=F[(F>=0).all(1)]; me=bpy.data.meshes.new('s'); me.from_pydata(V.tolist(),[],F.tolist()); me.update(); o=bpy.data.objects.new('s',me); bpy.context.scene.collection.objects.link(o)
    if relax: w=o.modifiers.new('w','SMOOTH'); w.iterations=relax; w.factor=.35
    if ratio<1: d=o.modifiers.new('d','DECIMATE'); d.ratio=ratio
    apply(o); return _finish_(o,m)

def head(L):
    m=mat(L['skin'],1); J=L.get('jaw',1.0); A=[]
    add=lambda sh,a,k:A.append(('add',sh,a,k)); sub=lambda sh,a,k:A.append(('sub',sh,a,k))
    add('cap',((0,.026,1.40),(0,.014,1.565),.054,.048),.01); add('ell',((0,.012,1.662),(.082,.098,.087)),.02); add('ell',((0,-.022,1.622),(.074*J,.072,.078)),.05); add('ell',((0,-.050,1.560),(.040*J,.036,.028)),.055)
    for s in (1,-1): add('ell',((s*.043,-.050,1.598),(.030,.030,.030)),.045); add('ell',((s*.052*J,-.012,1.578),(.022,.034,.022)),.045)
    for s in (1,-1): sub('ell',((s*.034,-.1130,1.632),(.026,.020,.020)),.030)
    add('ell',((0,-.0905,1.6035),(.0095,.0130,.0085)),.013)
    for s in (1,-1): add('ell',((s*.0855,.012,1.622),(.0080,.0195,.0290),(.20,0,s*.30)),.010); sub('ell',((s*.0935,.006,1.625),(.0050,.0110,.0175),(.20,0,s*.30)),.007)
    return sculpt(A,(-.115,-.135,1.415),(.115,.125,1.765),.0030,m,.42,2)

def join2(objs):
    """join keeping several materials per object"""
    bm=bmesh.new(); mats=[]
    for o in objs:
        n0=len(bm.faces); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); mp=[]
        for q in o.data.materials:
            if q not in mats: mats.append(q)
            mp.append(mats.index(q))
        for f in bm.faces[n0:]: f.material_index=mp[min(f.material_index,len(mp)-1)] if mp else 0
    me=bpy.data.meshes.new('j'); bm.to_mesh(me); bm.free(); r=bpy.data.objects.new('j',me); bpy.context.scene.collection.objects.link(r)
    for q in mats: me.materials.append(q)
    for o in objs: bpy.data.objects.remove(o)
    r['smooth']=180; return r

def drape(name,solids,cuts,col,frames,pin=None,voxel=.017,shrink=0.0,thick=.0045,stiff=8,m=None,seed=1,bend=.25,dec=.5):
    """Build an oversized shell, cut the openings, and let it fall onto the body."""
    t=time.time(); o=blob(solids,m,voxel,3,1.0); bm=bmesh.new(); bm.from_mesh(o.data)
    for co,no,sel in cuts:
        fs=[f for f in bm.faces if sel is None or sel(f.calc_center_median())]; ge=list({v for f in fs for v in f.verts})+list({e for f in fs for e in f.edges})+fs
        bmesh.ops.bisect_plane(bm,geom=ge,plane_co=co,plane_no=no,clear_outer=True)
    # keep the largest piece
    seen=set(); best=[]
    bm.verts.ensure_lookup_table()
    for v in bm.verts:
        if v in seen: continue
        st=[v]; seen.add(v); comp=[]
        while st:
            x=st.pop(); comp.append(x)
            for e in x.link_edges:
                y=e.other_vert(x)
                if y not in seen: seen.add(y); st.append(y)
        if len(comp)>len(best): best=comp
    keep=set(best); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v not in keep],context='VERTS'); bm.to_mesh(o.data); bm.free()
    for p in o.data.polygons: p.use_smooth=True
    R=random.Random(seed)
    for v in o.data.vertices: v.co+=Vector((noise.noise(v.co*9+Vector((seed,0,0))),noise.noise(v.co*9+Vector((0,seed,0))),0))*.006
    cl=o.modifiers.new('cloth','CLOTH'); s=cl.settings; s.quality=9; s.mass=.16; s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=stiff*.6; s.bending_stiffness=bend; s.tension_damping=8; s.air_damping=1.6; s.shrink_min=shrink; cs=cl.collision_settings; cs.distance_min=.006; cs.collision_quality=3; cs.use_self_collision=False
    if pin:
        g=o.vertex_groups.new(name='pin')
        for v in o.data.vertices:
            w=pin(v.co)
            if w>0: g.add([v.index],w,'REPLACE')
        s.vertex_group_mass='pin'
    col.modifiers.new('c','COLLISION') if not col.modifiers.get('c') else None; col.collision.thickness_outer=.004; col.collision.cloth_friction=12
    cl.point_cache.frame_start=1; cl.point_cache.frame_end=frames+1; sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=frames+1
    for f in range(1,frames+2): sc.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me; sc.frame_set(1)
    sb=o.modifiers.new('ss','SMOOTH'); sb.iterations=2; sb.factor=.5
    if dec<1: dd=o.modifiers.new('d','DECIMATE'); dd.ratio=dec
    if thick: so=o.modifiers.new('s','SOLIDIFY'); so.thickness=thick; so.offset=-1; so.use_rim=True
    apply(o); z=[v.co.z for v in o.data.vertices]; print('DRAPE',name,len(o.data.vertices),'verts z',round(min(z),2),round(max(z),2),round(time.time()-t,1),'s'); return _finish_(o,m)
def _finish_(o,m):
    o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=True
    o['smooth']=180; return o

def collider(L):
    """slightly fattened body the cloth can rest on"""
    t,l=body(L); o=join([t,l]); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.018; apply(o); return o

def hips(col):
    """body plus the bulk of loose trousers, as one closed solid for the tee to hang on"""
    n=bpy.data.objects.new('k',col.data.copy()); bpy.context.scene.collection.objects.link(n); n.data.materials.clear(); h=[n]
    for s in (1,-1): h.append(capsule((s*.050,.010,1.00),(s*.075,.010,.68),.142,.158,24))
    o=join(h); r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=.016; q=o.modifiers.new('q','SMOOTH'); q.iterations=6; apply(o); return o
def over(col,*gs):
    """body + garments already draped, as one collider"""
    cp=[]
    for q in (col,*gs): n=bpy.data.objects.new('k',q.data.copy()); bpy.context.scene.collection.objects.link(n); cp.append(n)
    for q in cp: q.data.materials.clear()
    return join(cp)
def tee(col,m,wide=1.0,hem=.80,slv=.62,seed=1,neck=1.476):
    so=[capsule((0,.006,hem-.05),(0,.008,1.28),.222*wide,.200*wide,28)]; xf(so[0],(0,.0015,0),scale=(1,.86,1)); so+=[capsule((-.09*wide,.008,1.335),(.09*wide,.008,1.335),.112,.112),capsule((0,.012,1.40),(0,.006,1.58),.082,.074,24)]
    E=Vector(ELB); S=Vector((SH-.015,.008,1.385))
    for s in (1,-1): so+=[capsule(mir((.055,.010,1.425),s),mir((SH,.008,1.385),s),.066,.080),capsule(mir(S,s),mir(S.lerp(E,min(1.4,slv+.55)),s),.088,.108)]
    d=(E-S).normalized(); far=S+(E-S)*slv*1.15
    cuts=[((0,0,hem),(0,0,-1),None),((0,-.07,neck-.010),(0,-.20,1),lambda c:abs(c.x)<.11 and c.z>1.44)]
    for s in (1,-1): cuts.append((mir(far,s),mir(d,s),lambda c,s=s:c.x*s>.225 and c.z>1.02))
    return drape('tee',so,cuts,col,22,m=m,seed=seed,stiff=30,voxel=.0155,pin=lambda c:1.0 if c.z>neck-.022 and abs(c.x)<.10 else 0)
def pants(col,m,hem=.26,wide=.125,seed=1,waist=1.04,flare=1.0):
    so=[capsule((-.045,.010,1.01),(.045,.010,1.01),.128,.128,24),capsule((-.062,.010,.90),(.062,.010,.90),.132,.132,24)]
    for s in (1,-1): so.append(capsule(mir((.112,.008,.86),s),mir((.034+wide*flare,.012,hem-.08),s),.128,wide*flare,24))
    for o in so: xf(o,(0,0,0),scale=(1,.96,1))
    return drape('pants',so,[((0,0,hem),(0,0,-1),None),((0,0,waist),(0,0,1),None)],col,20,m=m,seed=seed,stiff=34,voxel=.0145,bend=.5,pin=lambda c:1.0 if c.z>waist-.06 else 0)
def longsleeve(m):
    so=[]
    for s in (1,-1): E=Vector(mir(ELB,s)); W=Vector(mir(WR,s)); so.append(blob([capsule(mir((.23,.008,1.36),s),tuple(E),.056,.052),capsule(tuple(E),tuple(E.lerp(W,.96)),.052,.041)]+[torus(.043-.002*i+.002*(i%2),.007,tuple(E.lerp(W,.70+.085*i)),rot=(0,(math.pi/2-.68)*s*0+s*-.683*-1,0)) for i in range(4)],m,.0075,3,.4))
    return join(so)
def sneakers(a,b,c,chunk=1.0):
    P=[]
    for s in (1,-1):
        x=lambda p:mir(p,s)
        P.append(blob([capsule(x((.104,.045,.022)),x((.120,-.150,.020)),.046,.050),capsule(x((.112,-.05,.030)),x((.120,-.150,.026)),.050,.049)],mat(b,30),.007,2,.4)); xf(P[-1],(0,0,.004),scale=(1,1,.86*chunk))
        P.append(blob([capsule(x((.104,.036,.078)),x((.108,-.02,.085)),.043,.044),capsule(x((.108,-.03,.078)),x((.120,-.140,.058)),.043,.036),capsule(x((.104,.020,.10)),x((.104,.018,.135)),.046,.046)],mat(a,31),.0065,3,.45))
        for i in range(5): t=i/4; P.append(tube([x((.083+.012*t,-.005-.090*t,.126-.032*t)),x((.108,-.024-.090*t,.137-.036*t)),x((.132+.008*t,-.005-.090*t,.124-.032*t))],.0042,mat('#f7f3ea',32),6))
        P.append(torus(.0455,.009,x((.104,.020,.148)),mat(c,33),seg=18,rs=6)); P.append(box((.012,.10,.030),x((.151,-.02,.075)),mat(c,33),.004,1,rot=(.18,0,s*.05)))
        P.append(box((.03,.016,.05),x((.104,.068,.115)),mat(c,33),.006,1))
    return join(P)
def socks(c,c2,top=.27):
    P=[]
    for s in (1,-1):
        P.append(lathe([(.040,.10),(.0405,.15),(.047,.20),(.053,top),(.056,top+.004),(.050,top-.004)],mir((.104,.021,0),s),mat(c,34),22)); P+=[torus(.0525+.001*i,.0036,mir((.104,.021,top-.035+.014*i),s),mat(c2,35),seg=20,rs=5) for i in range(2)]
    return join(P)
def bag(c,c2,side=1):
    P=[box((.19,.065,.135),(side*-.10,-.178,1.02),mat(c,40),.016,3,rot=(0,0,side*.18)),box((.165,.022,.055),(side*-.104,-.216,1.000),mat(c2,41),.008,2,rot=(0,0,side*.18)),box((.15,.006,.007),(side*-.105,-.213,1.062),mat('#d9dce0',42),.001,1,rot=(0,0,side*.18))]
    P.append(tube([(side*-.185,-.150,1.075),(side*-.225,.02,1.16),(side*-.10,.185,1.28),(side*.085,.150,1.43),(side*.120,.0,1.505),(side*.105,-.125,1.40),(side*.02,-.190,1.20),(side*-.02,-.185,1.075)],.0085,mat(c2,41),8)); P.append(box((.03,.016,.04),(side*.075,-.168,1.31),mat('#1c1b1f',43),.004,1)); 
    P+= [ball(.017,(side*-.03,-.205,.945),mat('#ff5d8f',44)),tube([(side*-.03,-.200,1.0),(side*-.03,-.206,.96)],.0022,mat('#d9dce0',42),5)]
    return join(P)
def hair(L,tufts,seed=3,r=.013,hat=False):
    """clumps of hair combed from the crown"""
    R=random.Random(seed); m=mat(L['hair'],50); P=[ball(.101,(0,.016,1.662),m,scale=(.875,1.06,.98),seg=20)]
    for (a0,a1,n,length,out,front) in tufts:
        for i in range(n):
            a=a0+(a1-a0)*(i+R.random()*.7)/n; x,y=math.sin(a),-math.cos(a); top=Vector((x*.020,.022+y*.020,1.764)); mid=Vector((x*.090,.014+y*.108,1.700+R.uniform(-.006,.006))); l=length*R.uniform(.82,1.12); end=Vector((x*(.092+out),.012+y*(.110+out),1.700-l)); q=mid.lerp(end,.55)+Vector((x,y,0))*.010
            P.append(tube([top,mid,q,end+Vector((R.uniform(-.008,.008),R.uniform(-.006,.006),0))],r*R.uniform(.85,1.2),m,7,4,radii=[.7,1.25,1.1,.12]))
    o=join(P)
    if hat:
        for v in o.data.vertices:
            if v.co.z>1.700: k=.88 if v.co.z<1.72 else .80; v.co.z=1.700+(v.co.z-1.700)*.75; v.co.x*=k; v.co.y=.014+(v.co.y-.014)*k
    return o
def bucket(c,c2):
    o=lathe([(.157,1.655),(.160,1.659),(.112,1.706),(.107,1.712),(.098,1.782),(.088,1.792),(0,1.796),(0,1.788),(.084,1.784),(.100,1.708),(.150,1.652),(.157,1.655)],m=mat(c,60),seg=36); xf(o,(0,.014,0),scale=(.98,1.08,1)); st=[torus(r,.0014,(0,.014,z),mat(c2,61),seg=36,rs=4) for r,z in ((.124,1.698),(.135,1.686),(.146,1.673))]
    for t in st: xf(t,(0,0,0),scale=(.98,1.06,1))
    return join([o]+st+[box((.04,.006,.026),(0,-.104,1.738),mat(c2,61),.002,1,rot=(.13,0,0))])
def beanie(c,c2):
    o=lathe([(.098,1.688),(.1065,1.691),(.1085,1.712),(.1065,1.735),(.1015,1.738),(.1015,1.747),(.097,1.768),(.080,1.789),(.050,1.803),(.020,1.808),(0,1.8085)],m=mat(c,60),seg=160)
    for v in o.data.vertices:
        r=math.hypot(v.co.x,v.co.y)
        if r>.01: k=1+(.022 if v.co.z<1.737 else .012)*(abs(math.cos(20*math.atan2(v.co.y,v.co.x)))-.5)*min(1,r/.08); v.co.x*=k; v.co.y*=k
    xf(o,(0,.014,-.014),scale=(.91,1.08,1)); return join([o,box((.036,.005,.022),(0,-.1055,1.6995),mat(c2,61),.002,1)])
def lenses(lens,rr=.0265):
    return join([cyl(rr,.0012,(s*.0345,-.1080,1.6330),mat(lens,71),26,rot=(math.pi/2,0,0)) for s in (1,-1)])
def glasses(c,lens,rr=.0265):
    P=[]
    for s in (1,-1): P+=[torus(rr,.0024,(s*.0345,-.1080,1.6330),mat(c,70),rot=(math.pi/2,0,0),seg=26,rs=6),tube([(s*.0610,-.1070,1.638),(s*.083,-.080,1.638),(s*.092,.008,1.637),(s*.091,.030,1.620)],.0021,mat(c,70),5)]
    P.append(tube([(-.0085,-.1090,1.637),(0,-.1125,1.6400),(.0085,-.1090,1.637)],.0021,mat(c,70),5)); return join(P)
def chain(c):
    P=[]; n=44
    for i in range(n): a=2*math.pi*i/n; P.append(torus(.0052,.0016,(.076*math.cos(a),.010+(.088 if math.sin(a)<0 else .062)*math.sin(a),1.452-.060*max(0,-math.sin(a))**1.6+.012*max(0,math.sin(a))),mat(c,72),rot=(1.57*(i%2),0,a),seg=8,rs=4))
    return join(P)

def side_weights(o,jw,zc=.80):
    """below the crotch a vertex may only follow the leg it belongs to"""
    J,W=jw; names=[b[0] for b in B]; other={1:{i for i,n in enumerate(names) if n in('legR','shinR','footR','toeR')},-1:{i for i,n in enumerate(names) if n in('legL','shinL','footL','toeL')}}
    co=np.array([v.co for v in o.data.vertices]); t=np.clip((zc+.05-co[:,2])/.10,0,1); left=co[:,0]>0; W=W.astype('f4')
    bad=np.where(left[:,None],np.isin(J,list(other[1])),np.isin(J,list(other[-1]))); W=W*np.where(bad,(1-t)[:,None],1); z=W.sum(1)<1; J[z,0]=np.where(left[z],names.index('legL'),names.index('legR')); W[z,0]=255
    W=np.floor(W*255/W.sum(1,keepdims=True)).astype('i4'); r=np.arange(len(W)); W[r,W.argmax(1)]+=255-W.sum(1)
    return J,W
def crew(name,L):
    if ONLY and name not in ONLY: return
    clear(); t=time.time(); col=collider(L); parts={}
    def add(k,o,force=None,blend=.055):
        jw=seg_weights(o,B,blend,IX[force] if force else None); parts[k]=(o,'skin',side_weights(o,jw) if k in('pants','socks','shoes','limbs') else jw)
    garments=L['wear'](col,L); bpy.data.objects.remove(col); torso,limbs=body(L)
    # hide skin that clothes cover, so nothing pokes through
    bm=bmesh.new(); bm.from_mesh(torso.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<1.415],context='VERTS'); bm.to_mesh(torso.data); bm.free()
    add('neck',torso); 
    hide=L.get('hide'); 
    if hide: bm=bmesh.new(); bm.from_mesh(limbs.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if hide(v.co)],context='VERTS'); bm.to_mesh(limbs.data); bm.free()
    G_={k:o for k,o,_,_ in garments}; hem=min(v.co.z for v in G_['tee'].data.vertices)
    def trim(o,f):
        bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[v for v in bm.verts if f(v.co)],context='VERTS'); bm.to_mesh(o.data); bm.free()
    trim(G_['pants'],lambda c:c.z>hem+.15)
    # the waist runs well up inside the shirt and narrows there, so neither the band nor its edge ever shows (the inseam is opened in reskin.py)
    for v in G_['pants'].data.vertices:
        k=max(0,min(1,(v.co.z-hem-.005)/.07)); v.co.x*=1-.24*k; v.co.y=.010+(v.co.y-.010)*(1-.24*k)
    if 'sleeve' in G_: trim(G_['sleeve'],lambda c:abs(c.x)<L.get('cuff',.295))
    trim(limbs,lambda c:(abs(c.x)<.30 and c.z>1.15) or (c.z>.62 and abs(c.x)<.2))
    if 'sleeve' in G_: trim(limbs,lambda c:abs(c.x)>.2 and c.z>1.045)
    add('limbs',limbs,blend=.028)
    for k,o,f,bl in garments: add(k,o,f,bl)
    h=head(L); J,W=seg_weights(h,B,.05,IX['head']); parts['head']=(h,'skin',(J,W))
    if PREV!='-':
        preview(f'{PREV}/{name}.png',(.95,-3.1,1.35),(0,0,.90),res=(640,1000)); preview(f'{PREV}/{name}_b.png',(-1.2,3.0,1.5),(0,0,.90),res=(640,1000)); preview(f'{PREV}/{name}_f.png',(.22,-.62,1.68),(0,0,1.62),res=(640,640))
    asset(name,parts,B); print('CREW',name,round(time.time()-t,1),'s')

def wear_you(col,L):
    P_=pants(col,mat('#5d6b4a',4),.20,.126,2); K=hips(col); T_=tee(K,mat('#ece6d8',2),1.06,.80,.66,3); bpy.data.objects.remove(K)
    return [('tee',T_,None,.07),('sleeve',longsleeve(mat('#f4f0e6',3)),None,.05),('pants',P_,None,.07),('shoes',sneakers('#e9e4d8','#f7f4ec','#ef6a3a',1.15),None,.02),('socks',socks('#f4f0e6','#3e7cb1',.195),None,.03),('bag',bag('#ef6a3a','#22242b',1),'chest',.05),('hat',beanie('#e8b13a','#22242b'),'head',.05),('hair',hair(L,[(-3.1,-1.12,22,.120,.004,0),(1.12,3.1,22,.120,.004,0),(-1.05,-.12,10,.036,.010,1),(.12,1.05,10,.030,.010,1)],5,.0125,hat=True),'head',.05)]
def wear_juno(col,L):
    P_=pants(col,mat('#6f8fb5',4),.115,.132,5,flare=1.12); K=hips(col); T_=tee(K,mat('#26242b',2),1.12,.76,.72,7); bpy.data.objects.remove(K)
    return [('tee',T_,None,.07),('pants',P_,None,.07),('shoes',sneakers('#f3a6c0','#fbf7f0','#2ec4b6',1.35),None,.02),('socks',socks('#f7f3ea','#f25c54'),None,.03),('bag',bag('#a7d3c8','#e9e4d8',-1),'chest',.05),('hat',bucket('#f2e9d0','#d1495b'),'head',.05),('hair',hair(L,[(-2.95,-.62,26,.190,-.004,0),(.62,2.95,26,.190,-.004,0),(-.90,.90,18,.024,.008,1)],8,.0125,True),'head',.05)]
def wear_teo(col,L):
    P_=pants(col,mat('#d9cfb8',4),.40,.134,9,flare=1.06); K=hips(col); T_=tee(K,mat('#e4572e',2),1.10,.78,.74,11); bpy.data.objects.remove(K)
    return [('tee',T_,None,.07),('sleeve',longsleeve(mat('#2b2a33',3)),None,.05),('pants',P_,None,.07),('shoes',sneakers('#2f3a56','#f1ece0','#e8b13a',1.25),None,.02),('socks',socks('#f7f3ea','#2f3a56',.31),None,.03),('glasses',glasses('#d8b45a','#e08a3c'),'head',.05),('lens',lenses('#f2a24a'),'head',.05),('hair',hair(L,[(-3.14,-.95,30,.062,.012,0),(.95,3.14,30,.062,.012,0),(-1.0,1.0,20,.018,.018,1),(-3.1,3.1,30,.036,.020,0)],13,.0150),'head',.05)]
crew('you',dict(skin='#d79c74',hair='#2a1c18',browc='#2a1c18',lip='#bb7a62',eye='#4a2f1e',wear=wear_you))
crew('juno',dict(skin='#e8b591',hair='#e58fb0',browc='#5a3a30',lip='#cf7470',eye='#5a3b22',w=.92,jaw=.92,lid=.95,wear=wear_juno))
crew('teo',dict(cuff=.318,skin='#b9794f',hair='#2b1d1a',browc='#2b1d1a',lip='#9a5f4c',eye='#2e1c12',brow=-.002,jaw=1.06,wear=wear_teo))
def cap(c,c2):
    o=lathe([(.108,1.700),(.110,1.735),(.140,1.768),(.134,1.782),(0,1.792)],m=mat(c,60),seg=36); xf(o,(0,.012,.002),scale=(.95,1.10,1)); pk=blob([ball(.075,(0,-.100,1.700),scale=(1.12,.72,.13),rot=(.22,0,0))],mat('#0e1018',62),.006,2,.6)
    return join([o,pk,torus(.111,.005,(0,.012,1.712),mat(c2,61),seg=36,rs=5),ball(.014,(0,-.118,1.745),mat(c2,61),scale=(1,.4,1.1),seg=12)])
def wear_guard(col,L):
    P_=pants(col,mat('#1d2740',4),.075,.098,4); K=hips(col); T_=tee(K,mat('#1d2740',2),.98,.83,.70,21); bpy.data.objects.remove(K)
    fr=lambda x,z:min(v.co.y for v in T_.data.vertices if abs(v.co.x-x)<.035 and abs(v.co.z-z)<.03)  # where the shirt front really is
    a_,b_=fr(0,1.42),fr(0,1.25); tie=join([box((.038,.010,.20),(0,(a_+b_)/2-.006,1.335),mat('#0c0f1a',40),.004,1,rot=(math.atan2(a_-b_,.17),0,0)),box((.05,.016,.034),(0,a_-.004,1.440),mat('#0c0f1a',40),.006,1),box((.07,.006,.022),(.09,fr(.09,1.33)-.003,1.33),mat('#d9b24a',41),.002,1)])
    return [('tee',T_,None,.07),('sleeve',longsleeve(mat('#1d2740',3)),None,.05),('pants',P_,None,.07),('shoes',sneakers('#121218','#1a1a20','#121218',.9),None,.02),('socks',socks('#121218','#121218'),None,.03),('bag',tie,'chest',.05),('hat',cap('#1d2740','#d9b24a'),'head',.05),('hair',hair(L,[(-3.1,-1.2,20,.060,.0,0),(1.2,3.1,20,.060,.0,0)],4,.011,True),'head',.05)]
crew('guard',dict(cuff=.306,skin='#e2ae88',hair='#5b4a3e',browc='#4a3b32',lip='#b87562',eye='#33423a',brow=-.0035,jaw=1.12,w=1.12,open=.0052,wear=wear_guard))
save(OUT+'/crew_'+(ONLY[0] if ONLY else 'all')+'.json')
print('TOTAL',round(time.time()-T0,1),'s')
