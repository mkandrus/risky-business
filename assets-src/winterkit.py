"""Things for places in the cold: boulders with edges, walls of wedged stones, snow lying on whatever is under it, firs, bare trees with fine twigs, icicles.
Every maker takes the Place first and makes what it draws solid itself. Used by private places (docs/levels/from-photos.md); towns may use it too."""
import math,random
import numpy as np
import bpy,bmesh
from mathutils import Vector,Matrix
SNOW='#f4f7fc'
def rgb(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
def tile(tex):
    import place; return place.TILE.get(tex,1)
def tri(P,tex,pts,normals,cols,uv=None):
    """one loose face with its own light on every corner. Draws only"""
    m=P.mesh(tex); b=len(m['p']); t=tile(tex); g=(Vector(pts[1])-Vector(pts[0])).cross(Vector(pts[2])-Vector(pts[0]))
    if uv is None: a=[abs(v) for v in g]; k=a.index(max(a)); uv=[((p[0],-p[2]) if k==1 else (p[2],p[1]) if k==0 else (p[0],p[1])) for p in pts]
    for p,n,c,u in zip(pts,normals,cols,uv): m['p'].append(tuple(p)); m['n'].append(tuple(Vector(n).normalized())); m['c'].append(tuple(min(1,max(0,v)) for v in c)); m['uv'].append((u[0]/t,u[1]/t))
    m['f'].append(tuple(range(b,b+len(pts))) if g.dot(Vector(normals[0]))>0 else tuple(range(b,b+len(pts)))[::-1])
def hull(pts,soft=9):
    """the tight skin round a cloud of points: flat faces with straight edges, like broken stone. Returns polygons with their outward normals"""
    B=bmesh.new(); [B.verts.new(p) for p in pts]; bmesh.ops.convex_hull(B,input=B.verts[:],use_existing_faces=False); B.verts.ensure_lookup_table()
    loose=[v for v in B.verts if not v.link_faces]; bmesh.ops.delete(B,geom=loose,context='VERTS'); bmesh.ops.dissolve_limit(B,angle_limit=math.radians(soft),verts=B.verts[:],edges=B.edges[:]); bmesh.ops.recalc_face_normals(B,faces=B.faces[:])
    o=[([tuple(v.co) for v in f.verts],tuple(f.normal)) for f in B.faces]; B.free(); return o
def stone(P,pts,tint,surf,q,tex='conc',snow=0,round_=.25,view=None,soft=9):
    """a boulder from a cloud of points. snow: how level a face must be for snow to stay on it (0 = none). view: skip faces that look away from this direction"""
    F=hull(pts,soft); C=sum((Vector(p) for p in pts),Vector())/len(pts); base=rgb(tint); tris=[]; caps=[]
    for f,n in F:
        tris+=[[f[0],a,b] for a,b in zip(f[1:],f[2:])]
        if view and Vector(n).dot(view)<-.35 and n[1]<.5: continue
        g=q.uniform(.78,1.14); w=q.uniform(-.03,.03); c=(base[0]*g+w,base[1]*g,base[2]*g-w); tri(P,tex,f,[Vector(n)*(1-round_)+(Vector(p)-C).normalized()*round_ for p in f],[tuple(v*q.uniform(.94,1.05) for v in c) for _ in f])
        if snow and n[1]>snow: caps.append((f,n))
    P.part(surf,tris)
    for f,n in caps: pillow(P,f,n,q.uniform(.035,.075),surf)
def pillow(P,f,n,t,surf=None,inset=.16,tint=SNOW):
    """snow on one flat face: its edge touches the stone, its top is smaller and higher"""
    c=sum((Vector(p) for p in f),Vector())/len(f); up=Vector((0,1,0)); lo=[Vector(p).lerp(c,.03)+Vector(n)*.004 for p in f]; mi=[Vector(p).lerp(c,inset*.45)+up*t*.75 for p in f]; hi=[Vector(p).lerp(c,inset*1.6)+up*t for p in f]
    m=P.mesh('snow'); b=len(m['p']); k=len(f); col=rgb(tint)
    for ring,u in ((lo,.25),(mi,.9),(hi,4)):
        for p in ring: o=(p-c); o.y=0; m['p'].append(tuple(p)); m['n'].append(tuple((o.normalized()+up*u).normalized() if o.length>1e-5 else up)); m['uv'].append((0,0)); m['c'].append(col)
    flip=(Vector(f[1])-Vector(f[0])).cross(Vector(f[2])-Vector(f[0])).y<0; T=[]
    for r in (0,1):
        for i in range(k): j=(i+1)%k; e=(b+r*k+i,b+r*k+j,b+(r+1)*k+j,b+(r+1)*k+i); m['f'].append(e[::-1] if flip else e)
    e=tuple(b+2*k+i for i in range(k)); m['f'].append(e[::-1] if flip else e)
    for A,B in ((lo,mi),(mi,hi)):
        for i in range(k): j=(i+1)%k; T+=[[tuple(A[i]),tuple(A[j]),tuple(B[j])],[tuple(A[i]),tuple(B[j]),tuple(B[i])]]
    T+=[[tuple(hi[0]),tuple(a),tuple(b_)] for a,b_ in zip(hi[1:],hi[2:])]; P.part(surf,T)
def clip(poly,a,n):
    o=[]
    for p,r in zip(poly,poly[1:]+poly[:1]):
        d,e=(p[0]-a[0])*n[0]+(p[1]-a[1])*n[1],(r[0]-a[0])*n[0]+(r[1]-a[1])*n[1]
        if d<=0: o.append(p)
        if d*e<0: t=d/(d-e); o.append((p[0]+(r[0]-p[0])*t,p[1]+(r[1]-p[1])*t))
    return o
def stonewall(P,path,y0,y1,size=.55,surf='rocks',tints=('#8d8371','#75736f','#9a7f5c','#6b6a69','#a08e72','#85704f'),seed=1,depth=.34,lean=.16,snow=.62,tex='conc',back='#2e2a25'):
    """a retaining wall of boulders of all sizes, wedged together. path: (x, z) points with the open side on the right hand of somebody walking it (x east, z south).
    The face is cut up like cells: scattered points, each owning what is nearest to it, bigger ones low down. So stones fit into each other and never line up"""
    q=random.Random(seed); P2=[Vector((a,0,b)) for a,b in path]; S=[0]
    for a,b in zip(P2,P2[1:]): S.append(S[-1]+(b-a).length)
    L,H=S[-1],y1-y0; N=[]
    for a,b in zip(P2,P2[1:]): d=(b-a).normalized(); N.append(Vector((-d.z,0,d.x)))
    def W(s,y,o):
        k=max(0,min(len(N)-1,next((i for i in range(len(N)) if s<=S[i+1]),len(N)-1))); t=(s-S[k])/(S[k+1]-S[k]); n=N[k].copy(); f=.3
        if t>1-f and k+1<len(N): n=N[k].lerp(N[k+1],(t-1+f)/f*.5)
        elif t<f and k>0: n=N[k].lerp(N[k-1],(f-t)/f*.5)
        n.normalize(); p=P2[k].lerp(P2[k+1],t)+n*(o-(y-y0)*lean); return (p.x,y,p.z),n
    sites=[]
    for _ in range(4000):
        s,y=q.uniform(0,L),q.uniform(0,H); r=size*(1.18-.5*y/H)*q.uniform(.62,1.25)
        if all(math.hypot((s-a)*.86,(y-b)*1.12)>(r+c)*.5 for a,b,c in sites): sites.append((s,y,r))
    for i,(s,y,r) in enumerate(sites):
        c=[(-.04,-.12),(L+.04,-.12),(L+.04,H),(-.04,H)]
        for j,(a,b,e) in enumerate(sites):
            if j!=i and c: d=math.hypot(a-s,b-y); w=.5+.5*(r*r-e*e)/max(d*d,1e-6)*.35; w=max(.25,min(.75,w)); c=clip(c,(s+(a-s)*w,y+(b-y)*w),((a-s)/d,(b-y)/d))
        if len(c)<3: continue
        cx,cy=sum(p[0] for p in c)/len(c),sum(p[1] for p in c)/len(c); top=max(p[1] for p in c)>H-.02; g=1-.028/size; bulge=depth*q.uniform(.55,1.05); tx,ty=q.uniform(-.25,.25),q.uniform(-.3,.12); pts=[]
        for a,b in c:
            a,b=cx+(a-cx)*g,cy+(b-cy)*g+(q.uniform(-.10,.06) if top and b>H-.02 else 0); pts.append(W(a,y0+b,-.14)[0]); pts.append(W(a,y0+b,bulge*q.uniform(.12,.42))[0]); k=q.uniform(.70,.84); u,v=cx+(a-cx)*k,cy+(b-cy)*k; pts.append(W(u,y0+v,bulge*(1+tx*(a-cx)/size+ty*(b-cy)/size)*q.uniform(.97,1.02))[0])
        stone(P,pts,q.choice(tints),surf,q,tex,snow,.34,W(cx,y0+cy,0)[1],16)
    P.mute+=1
    for k in range(len(N)): a,b=S[k],S[k+1]; P.poly('matte',back,[W(a+.001,y0-.1,-.05)[0],W(b-.001,y0-.1,-.05)[0],W(b-.001,y1-.1,-.05)[0],W(a+.001,y1-.1,-.05)[0]],n=tuple(N[k]))
    P.mute-=1
def inside(poly,u,v):
    """how far (u, v) is inside a polygon; negative outside"""
    d=9e9; w=False
    for (a,b),(c,e) in zip(poly,poly[1:]+poly[:1]):
        t=max(0,min(1,((u-a)*(c-a)+(v-b)*(e-b))/max((c-a)**2+(e-b)**2,1e-9))); d=min(d,math.hypot(u-a-(c-a)*t,v-b-(e-b)*t))
        if (b>v)!=(e>v) and u<(c-a)*(v-b)/(e-b)+a: w=not w
    return d if w else -d
def blanket(P,T,H,keep,box,du=.07,t=.09,surf=None,q=None,edge=.16,tint=SNOW):
    """one sheet of snow over an uneven thing. T(u,y,v): place to world. H(u,v): how high the thing is. keep(u,v): how far inside the snow, in metres, negative where there is none.
    Thick in the middle, thin and ragged along the edge"""
    q=q or random.Random(4); u0,u1,v0,v1=box; nu,nv=int((u1-u0)/du)+1,int((v1-v0)/du)+1; Q={}
    for j in range(nv):
        for i in range(nu):
            u,v=u0+i*du+q.uniform(-.2,.2)*du,v0+j*du+q.uniform(-.2,.2)*du; k=keep(u,v)
            if k>0: e=min(1,k/edge); e=math.sqrt(max(0,1-(1-e)**2)); Q[i,j]=(u,H(u,v)+.006+t*e*(1+.16*math.sin(u*7+1)*math.cos(v*6)),v)
    m=P.mesh('snow'); b=len(m['p']); ix={k:b+n for n,k in enumerate(Q)}; col=rgb(tint); g=lambda i,j,k:Vector(T(*Q.get((i,j),k)))
    for (i,j),p in Q.items():
        n=(g(i+1,j,p)-g(i-1,j,p)).cross(g(i,j+1,p)-g(i,j-1,p)); n=n if n.y>0 else -n; n=n.normalized() if n.length>1e-9 else Vector((0,1,0)); m['p'].append(tuple(T(*p))); m['n'].append(tuple(n)); m['uv'].append((0,0)); m['c'].append(col)
    F=[]
    for j in range(nv-1):
        for i in range(nu-1):
            c=[k for k in ((i,j),(i+1,j),(i+1,j+1),(i,j+1)) if k in Q]
            if len(c)>=3: F.append(c)
    up=lambda c:(Vector(T(*Q[c[1]]))-Vector(T(*Q[c[0]]))).cross(Vector(T(*Q[c[2]]))-Vector(T(*Q[c[0]]))).y>0
    T_=[]
    for c in F: c=c if up(c) else c[::-1]; m['f'].append(tuple(ix[k] for k in c)); w=[tuple(T(*Q[k])) for k in c]; T_+=[[w[0],a,b_] for a,b_ in zip(w[1:],w[2:])]
    for i in range(0,len(T_),60): P.part(surf,T_[i:i+60])
def strip(P,a,b,w0,w1,c,tex='leaf'):
    """a twig: one thin flat piece, seen from both sides"""
    a,b=Vector(a),Vector(b); s=(b-a).cross(Vector((.31,.2,.93))); s=s.normalized() if s.length>1e-6 else Vector((1,0,0)); m=P.mesh(tex); k=len(m['p']); n=(b-a).cross(s).normalized(); n=n if n.y>0 else -n; n=(n+Vector((0,.6,0))).normalized()
    P_=[a-s*w0,a+s*w0,b+s*w1,b-s*w1]
    for p in P_: m['p'].append(tuple(p)); m['n'].append(tuple(n)); m['uv'].append((0,0)); m['c'].append(c)
    m['f'].append((k,k+1,k+2,k+3)); w=[tuple(p) for p in P_]; return [[w[0],w[1],w[2]],[w[0],w[2],w[3]]]
def trunk(P,pts,rad,tint,surf='tree',seg=10,seed=1,rough=.10,tex='wood',ring=.35,marks=None):
    """a trunk or thick bough along points, with bark: ridges that run up it, light and dark. marks: colour of birch marks"""
    q=random.Random(seed); C=[]; V=[Vector(p) for p in pts]
    for i,(a,b) in enumerate(zip(V,V[1:])):
        n=max(1,round((b-a).length/ring)); C+=[(a.lerp(b,k/n),rad[i]+(rad[i+1]-rad[i])*k/n) for k in range(n)]
    C.append((V[-1],rad[-1])); rid=[q.uniform(1-rough,1+rough) for _ in range(seg)]; t=tile(tex); m=P.mesh(tex); b0=len(m['p']); base=rgb(tint); y=0; R_=[]
    for i,(p,r) in enumerate(C):
        d=(C[min(i+1,len(C)-1)][0]-C[max(i-1,0)][0]).normalized(); u=d.cross(Vector((0,0,1))).normalized(); w=d.cross(u); y+=(p-C[i-1][0]).length if i else 0; ro=[]
        for j in range(seg+1):
            a=2*math.pi*(j%seg)/seg; e=u*math.cos(a)+w*math.sin(a); k=rid[j%seg]*q.uniform(1-rough*.5,1+rough*.5) if j<seg else None
            if j==seg: ro.append(ro[0]); g=m['c'][-seg]
            else: ro.append(p+e*r*k); g=q.uniform(.8,1.12)*(1+(rid[j]-1)*2.2); g=tuple(v*g for v in base)
            m['p'].append(tuple(ro[-1])); m['n'].append(tuple(e)); m['uv'].append((j/seg*max(.5,round(2*math.pi*rad[0]/t*2)/2),y/t)); m['c'].append(g)
        R_.append(ro)
    for i in range(len(C)-1):
        for j in range(seg): k=b0+i*(seg+1)+j; m['f'].append((k,k+1,k+seg+2,k+seg+1) if (R_[i][j+1]-R_[i][j]).cross(R_[i+1][j]-R_[i][j]).dot(R_[i][j]-C[i][0])>0 else (k,k+seg+1,k+seg+2,k+1))
    for i in range(0,len(C)-1): a,b=C[i],C[i+1]; P.part(surf,[[tuple(x) for x in t_] for j in range(seg) for t_ in ((R_[i][j],R_[i][j+1],R_[i+1][j+1]),(R_[i][j],R_[i+1][j+1],R_[i+1][j]))])
    if marks:
        k,P.far=P.far,True
        for _ in range(int(y*9)):
            i=q.randrange(len(C)-1); p,r=C[i]; a=q.uniform(0,6.28); w=min(.9,.03/r+q.uniform(.1,.6)); h=q.uniform(.008,.03); p=p.lerp(C[i+1][0],q.random()); e=[Vector((math.cos(a+s*w),0,math.sin(a+s*w)))*(r*1.07) for s in (-.5,0,.5)]; up=Vector((0,h,0)); c=rgb(marks)
            tri(P,'matte',[p+e[0],p+e[1]-up,p+e[2],p+e[1]+up],[e[1]]*4,[c]*4)
        P.far=k
def card(P,kind,p,d,l,c=.5):
    """a small painted card with fine twigs or a fir bough: game/js/twigs.js draws them, hundreds for the price of one. kind: fir firsnow twig pale whip bush.
    Put P.cards into the file when you export: P.export(..., dict(cards=P.cards))"""
    if not hasattr(P,'cards'): P.cards={}
    d=Vector(d).normalized(); P.cards.setdefault(kind,[]).append([round(v,3) for v in (*p,*d,l,c)])
def fir(P,x,y,z,h,r,seed=3,surf='spruce',bare=.12,snow=.2,lean=0,whorls=None):
    """a full conifer: a trunk you can see at the foot, a dark solid inside, and boughs that droop"""
    q=random.Random(seed); n=whorls or max(10,int(h*4.4)); y0=y+h*bare; tr=max(.05,h*.017); trunk(P,[(x-lean,y-.1,z),(x-lean*.3,y0,z),(x,y+h*.92,z)],[tr*1.25,tr,.012],'#8a7360',surf,9,seed)
    prof=lambda t:r*min(1,.66+t*2.4)*(1-t)**.74+.06
    for i in range(8): t=i/8; cone(P,(x,y0+h*(1-bare)*(t*.93+.03),z),prof(t)*.60,h*(1-bare)*.17,'#22301d',q)
    for i in range(n):
        t=(i+.5)/n; yy=y0+h*(1-bare)*t*.97; R=prof(t); m=max(5,round(5+R*3.6)); a0=i*2.4
        for j in range(m): a=a0+2*math.pi*j/m+q.uniform(-.25,.25); up=.85*t*t-.12+q.uniform(-.1,.1); k=R*.16; card(P,'firsnow' if q.random()<snow else 'fir',(x+math.cos(a)*k,yy,z+math.sin(a)*k),(math.cos(a),up,math.sin(a)),R*q.uniform(.86,1.16),q.random()*(.55+.45*t))
    card(P,'fir',(x,y+h*.86,z),(0,1,.02),h*.15,.8); card(P,'fir',(x,y+h*.86,z),(.03,1,0),h*.14,.8)
def cone(P,c,r,h,tint,q,seg=9):
    b=[(c[0]+r*math.cos(6.283*i/seg),c[1]-h*.25,c[2]+r*math.sin(6.283*i/seg)) for i in range(seg)]; top=(c[0],c[1]+h,c[2])
    for i in range(seg): a,d=b[i],b[(i+1)%seg]; o=Vector(((a[0]+d[0])/2-c[0],.3*r,(a[2]+d[2])/2-c[2])); P.poly('matte',tint,[a,d,top],n=tuple(o))
def shrub(P,x,y,z,r,seed,n=7,kind='bush'):
    """a bare bush: cards that lean out from one foot"""
    q=random.Random(seed)
    for i in range(n): a=6.283*i/n+q.uniform(-.3,.3); e=q.uniform(.15,.75); card(P,kind,(x+math.cos(a)*.1*r,y-.03,z+math.sin(a)*.1*r),(math.cos(a)*e,1,math.sin(a)*e),r*q.uniform(.8,1.25),q.random())
def icicles(P,a,b,n,seed=1,surf=None,l=.22,tint='#dfeaf5'):
    """along an eave from a to b, in bunches"""
    q=random.Random(seed); a,b=Vector(a),Vector(b); T=[]; k,P.far=P.far,True
    for _ in range(n):
        t=q.random(); t=.5+.5*math.copysign(abs(math.sin(t*9+seed)),math.sin(t*23)) if q.random()<.5 else t; p=a.lerp(b,min(.99,max(.01,t))); L=l*q.uniform(.25,1.2)*(1.4 if q.random()<.15 else 1); r=.008+L*.045; w=[p+Vector((r*math.cos(i*2.094),0,r*math.sin(i*2.094))) for i in range(3)]; e=p-Vector((0,L,0))
        for i in range(3): o=(w[i]+w[(i+1)%3])/2-p; tri(P,'glass' if False else 'plastic',[w[i],w[(i+1)%3],e],[o]*3,[rgb(tint)]*3); T.append([tuple(w[i]),tuple(w[(i+1)%3]),tuple(e)])
    P.far=k; P.part(surf,T)
