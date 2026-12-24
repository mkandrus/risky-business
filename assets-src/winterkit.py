"""Things for places in the cold: boulders with edges, walls of wedged stones, snow lying on whatever is under it, firs, bare trees with fine twigs, icicles.
Every maker takes the Place first and makes what it draws solid itself. Used by private places (docs/levels/from-photos.md); towns may use it too."""
import math,random
import numpy as np
import bpy,bmesh
from mathutils import Vector,Matrix,noise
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
        if snow and n[1]>snow and q.random()<.7: caps.append((f,n))
    P.part(surf,tris)
    for f,n in caps: c=sum((Vector(p) for p in f),Vector())/len(f); pillow(P,[tuple(Vector(p).lerp(c,q.uniform(.06,.34))) for p in f],n,q.uniform(.03,.06),surf)
    return tris
def mound(P,poly,t,surf=None,tint=SNOW,step=.13,most=7,rough=1.,q=None):
    """snow on something flat: a low dome whose edge sinks a little below the surface it lies on, so that it has no rim. poly: corners, in order"""
    q=q or random.Random(int(abs(poly[0][0]*97+poly[0][2]*31))); C=[Vector(p) for p in poly]; c=sum(C,Vector())/len(C); E=[]
    for a,b in zip(C,C[1:]+C[:1]): n=max(1,min(most,round((b-a).length/step))); E+=[a.lerp(b,i/n) for i in range(n)]
    n=len(E); up=Vector((0,1,0)); w=[max((p-c).length,1e-4) for p in E]; jit=[q.uniform(-.004,.018)*rough for _ in E]; rim=min(.11,min(w)*.75); L=[]
    for d,h in ((0,-.014),(.10,.30),(.28,.62),(.60,.90),(1,1)): L.append([p.lerp(c,min(.97,(jit[i]+rim*d)/w[i]))+up*(t*h*(1 if h<0 else q.uniform(.92,1.08)) if h>0 else h) for i,p in enumerate(E)])
    m=P.mesh('snow'); b=len(m['p']); col=rgb(tint); dh=[.9,.8,.55,.28,.10]
    for k,ring in enumerate(L):
        for i,p in enumerate(ring): o=p-c; o.y=0; o=o.normalized() if o.length>1e-6 else Vector(); m['p'].append(tuple(p)); m['n'].append(tuple((o*dh[k]*min(1.6,t/rim*1.4)+up).normalized())); m['uv'].append((0,0)); m['c'].append(col)
    m['p'].append(tuple(sum(L[-1],Vector())/n+up*t*.05)); m['n'].append((.06,.998,.02)); m['uv'].append((0,0)); m['c'].append(col); z=b+len(L)*n
    flip=sum(((E[i]-c).cross(E[(i+1)%n]-c)).y for i in range(n))<0; F=lambda *f:m['f'].append(f[::-1] if flip else f)
    for k in range(len(L)-1):
        for i in range(n): j=(i+1)%n; F(b+k*n+i,b+k*n+j,b+(k+1)*n+j,b+(k+1)*n+i)
    for i in range(n): F(b+(len(L)-1)*n+i,b+(len(L)-1)*n+(i+1)%n,z)
    T=[]; A,B=L[1],L[3]
    for i in range(0,n): j=(i+1)%n; T+=[[tuple(E[i]),tuple(E[j]),tuple(B[j])],[tuple(E[i]),tuple(B[j]),tuple(B[i])],[tuple(B[i]),tuple(B[j]),m['p'][z]]]
    P.part(surf,T)
def pillow(P,f,n,t,surf=None,inset=.16,tint=SNOW): mound(P,[tuple(Vector(p)) for p in f],t*.8,surf,tint,.16,3)
def soft(P,tex,tint,c,size,yaw=0,surf=None,e=.32,seg=20,rows=10,sag=0,seed=1):
    """a cushion or a padded thing: a box with everything rounded off, closed all round"""
    q=random.Random(seed); a,b,d=[v/2 for v in size]; sg=lambda v,k:math.copysign(abs(v)**k,v); cy,sy=math.cos(yaw),math.sin(yaw); R=[]; N=[]
    for j in range(rows+1):
        ph=math.pi*j/rows-math.pi/2; r=[]; o=[]
        for i in range(seg):
            th=2*math.pi*i/seg; x,y,z=a*sg(math.cos(ph),e)*sg(math.cos(th),e),b*sg(math.sin(ph),e),d*sg(math.cos(ph),e)*sg(math.sin(th),e); y-=sag*(1-(x/a)**2)*(1-(z/d)**2)*(y>0); nx,ny,nz=sg(math.cos(ph),2-e)*sg(math.cos(th),2-e)/a,sg(math.sin(ph),2-e)/b,sg(math.cos(ph),2-e)*sg(math.sin(th),2-e)/d
            r.append((c[0]+x*cy+z*sy,c[1]+y,c[2]-x*sy+z*cy)); o.append((nx*cy+nz*sy,ny,-nx*sy+nz*cy))
        R.append(r); N.append(o)
    import streetkit as K_
    P.mute+=1; K_.grid(P,tex,tint,R,N); g=P.mesh(tex); k=rows*seg; F=g['f'][-k:]; f=F[k//2]; A,B,C_=[Vector(g['p'][v]) for v in f[:3]]; O=(A+B+C_)/3-Vector(c)
    if (B-A).cross(C_-A).dot(O)<0: g['f'][-k:]=[t[::-1] for t in F]
    P.mute-=1; T=[t for j in range(rows) for i in range(seg) for t in ([R[j][i],R[j][(i+1)%seg],R[j+1][(i+1)%seg]],[R[j][i],R[j+1][(i+1)%seg],R[j+1][i]])]
    for i in range(0,len(T),60): P.part(surf,T[i:i+60])
def clip(poly,a,n):
    o=[]
    for p,r in zip(poly,poly[1:]+poly[:1]):
        d,e=(p[0]-a[0])*n[0]+(p[1]-a[1])*n[1],(r[0]-a[0])*n[0]+(r[1]-a[1])*n[1]
        if d<=0: o.append(p)
        if d*e<0: t=d/(d-e); o.append((p[0]+(r[0]-p[0])*t,p[1]+(r[1]-p[1])*t))
    return o
def stonewall(P,path,y0,y1,size=.55,surf='rocks',tints=('#8d8371','#75736f','#9a7f5c','#6b6a69','#a08e72','#85704f'),seed=1,depth=.34,lean=.16,snow=.74,tex='conc',back='#2e2a25'):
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
    sites=[]; ALL=[]
    for _ in range(4000):
        s,y=q.uniform(0,L),q.uniform(0,H); r=size*(1.18-.5*y/H)*q.uniform(.62,1.25)
        if all(math.hypot((s-a)*.86,(y-b)*1.12)>(r+c)*.5 for a,b,c in sites): sites.append((s,y,r))
    for i,(s,y,r) in enumerate(sites):
        c=[(-.04,-.12),(L+.04,-.12),(L+.04,H),(-.04,H)]
        for j,(a,b,e) in enumerate(sites):
            if j!=i and c: d=math.hypot(a-s,b-y); w=.5+.5*(r*r-e*e)/max(d*d,1e-6)*.35; c=clip(c,(s+(a-s)*w,y+(b-y)*w),((a-s)/d,(b-y)/d))
        if len(c)<3: continue
        cx,cy=sum(p[0] for p in c)/len(c),sum(p[1] for p in c)/len(c); top=max(p[1] for p in c)>H-.02; g=1-.028/size; bulge=depth*q.uniform(.55,1.05); tx,ty=q.uniform(-.25,.25),q.uniform(-.3,.12); pts=[]
        for a,b in c:
            a,b=cx+(a-cx)*g,cy+(b-cy)*g+(q.uniform(-.10,.06) if top and b>H-.02 else 0); pts.append(W(a,y0+b,-.14)[0]); pts.append(W(a,y0+b,bulge*q.uniform(.12,.42))[0]); k=q.uniform(.70,.84); u,v=cx+(a-cx)*k,cy+(b-cy)*k; pts.append(W(u,y0+v,bulge*(1+tx*(a-cx)/size+ty*(b-cy)/size)*q.uniform(.97,1.02))[0])
        ALL+=stone(P,pts,q.choice(tints),surf,q,tex,0 if top else snow,.34,None,16)
    for k in range(len(N)): a,b=S[k],S[k+1]; P.of=surf; P.poly('matte',back,[W(a+.001,y0-.1,.05)[0],W(b-.001,y0-.1,.05)[0],W(b-.001,y1-.1,.05)[0],W(a+.001,y1-.1,.05)[0]],n=tuple(N[k]))
    P.of=None; return ALL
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
            if k>-du*1.3: e=max(0,min(1,k/edge)); e=math.sqrt(max(0,1-(1-e)**2)); Q[i,j]=(u,H(u,v)+(.006 if k>0 else k*.7-.004)+t*e*(1+.16*math.sin(u*7+1)*math.cos(v*6)+.22*math.sin(u*17+v*5)*math.sin(v*19+u*3)+.12*math.sin(u*31+v*23)),v)
    m=P.mesh('snow'); b=len(m['p']); ix={k:b+n for n,k in enumerate(Q)}; col=rgb(tint); g=lambda i,j,k:Vector(T(*Q.get((i,j),k)))
    for (i,j),p in Q.items():
        n=(g(i+1,j,p)-g(i-1,j,p)).cross(g(i,j+1,p)-g(i,j-1,p)); n=n if n.y>0 else -n; n=n.normalized() if n.length>1e-9 else Vector((0,1,0)); n=n if n.y<.9975 else Vector((.07,.9975,.02)); m['p'].append(tuple(T(*p))); m['n'].append(tuple(n)); m['uv'].append((0,0)); m['c'].append(col)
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
CARS=dict( # along the car from tail to nose: how high it is, and where the glass begins
 suv=dict(top=((-2.42,.72),(-2.38,1.02),(-2.30,1.20),(-2.08,1.60),(-1.6,1.71),(-.6,1.75),(.2,1.69),(.52,1.60),(1.24,1.12),(1.7,1.05),(2.1,.95),(2.32,.82),(2.42,.62)),belt=1.04,roof=.68,w=.95,pillars=(-1.52,-.48,.42),rear=(-2.30,-2.08),front=(.52,1.24),wheels=(-1.45,1.46)),
 sedan=dict(top=((-2.35,.66),(-2.28,.92),(-1.75,1.0),(-1.05,1.38),(-.4,1.45),(.1,1.42),(.42,1.34),(1.15,.96),(1.6,.90),(2.05,.80),(2.28,.70),(2.35,.55)),belt=.92,roof=.62,w=.90,pillars=(-.95,-.25,.38),rear=(-1.75,-1.05),front=(.42,1.15),wheels=(-1.38,1.40)))
def car(P,T,kind='suv',tint='#eef0f0',snow=.12,seed=1,surf='car',wipe=.35):
    """a parked car with round shoulders, real glass and snow on it. T(x,y,z): from the car (nose to +x) to the world. wipe: how much of the windscreen is clear"""
    k=CARS[kind]; q=random.Random(seed); tops=k['top']; f=tops[-1][0]; W=k['w']
    def top(u):
        for a,b in zip(tops,tops[1:]):
            if u<=b[0]: t=max(0,(u-a[0])/(b[0]-a[0])); return a[1]+(b[1]-a[1])*t
        return tops[-1][1]
    U=sorted({round(a,3) for a,_ in tops}|{round(p+s,3) for p in k['pillars'] for s in (-.045,.045)}|{round(-f+f*2*i/15,3) for i in range(1,15)}|{round(w+s,3) for w in k['wheels'] for s in (-.42,.42)})
    def ring(u):
        t=top(u); e=min(1,(f-abs(u))/.45); w=W*(.80+.20*math.sqrt(max(0,1-(1-e)**2))); b=min(k['belt']+.03*(-u/f),t-.03); g=max(0,min(1,(t-b)/.45)); rw=w*(.90-.90*g)+k['roof']*g; lo=.30+.10*max(0,1-(f-abs(u))/.4)
        return [(w*.90,lo),(w*.98,min(lo+.14,b-.1)),(w,min(.66,b-.05)),(w*.985,b-.07 if b>.75 else b-.02),(w*.955,b),(rw,t-.06 if g>.5 else t-.025),(rw*.88,t-.018 if g>.5 else t-.006),(rw*.45,t),(0,t+.004)]
    S=[ring(u) for u in U]; n=len(S[0]); lum=rgb(tint); pil=lambda a,b:any(abs((a+b)/2-p)<.05 for p in k['pillars']); G=[]
    N={}
    pt=lambda i,j,s:Vector((U[i],S[i][j][1],s*S[i][j][0]))
    for s in (1,-1):
        for i in range(len(U)-1):
            for j in range(n-1):
                a,b,c,d=pt(i,j,s),pt(i+1,j,s),pt(i+1,j+1,s),pt(i,j+1,s); nn=(b-a).cross(d-a)+(c-b).cross(d-c); o=(a+c)/2-Vector(((a.x+c.x)/2,.72,0)); nn=nn if nn.dot(o)>0 else -nn
                if nn.length<1e-9: continue
                nn.normalize(); gl=0
                if j==4 and all(top(x)-k['belt']>.30 for x in (U[i],U[i+1])) and not pil(U[i],U[i+1]): gl=1
                if j>=5 and any(l[0]-.01<=U[i] and U[i+1]<=l[1]+.01 for l in (k['front'],k['rear'])) : gl=1
                G.append((i,j,s,nn,gl))
                for v in ((i,j),(i+1,j),(i+1,j+1),(i,j+1)): key=(v,s if v[1]<n-1 else 0); N[key]=N.get(key,Vector())+nn
    T0=Vector(T(0,0,0)); R=lambda v:Vector(T(*v))-T0; tris=[]; m=P.mesh('paint'); ix={}
    for i,j,s,nn,gl in G:
        vs=((i,j),(i+1,j),(i+1,j+1),(i,j+1)); p=[tuple(T(*pt(a,b,s))) for a,b in vs]; tris+=[[p[0],p[1],p[2]],[p[0],p[2],p[3]]]
        if gl: tri(P,'glass',p,[R(nn)]*4,[(.07,.09,.11)]*4,[(0,0)]*4); continue
        fc=[] # paint is one skin with shared corners, so that the light runs over it smoothly
        for v,q_ in zip(vs,p):
            key=(v,s if v[1]<n-1 else 0)
            if key not in ix: ix[key]=len(m['p']); m['p'].append(q_); m['n'].append(tuple(R(N[key].normalized()).normalized())); m['uv'].append((0,0)); m['c'].append(lum)
            fc.append(ix[key])
        g=(Vector(p[1])-Vector(p[0])).cross(Vector(p[2])-Vector(p[0])); g=g if g.length>1e-7 else (Vector(p[2])-Vector(p[0])).cross(Vector(p[3])-Vector(p[0])); fc=list(dict.fromkeys(fc)); len(fc)>2 and m['f'].append(tuple(fc if g.dot(R(nn))>0 else fc[::-1]))
    for i in range(0,len(tris),40): P.part(surf,tris[i:i+40])
    k0,P.of=P.of,surf; box=lambda t,c,x,y,z,a,b,d:[P.poly(t,c,[tuple(T(x+sx*a/2,y+sy*b/2,z+sz*d/2)) for sx,sy,sz in F],n=tuple(R(m))) for F,m in ((((1,-1,-1),(1,-1,1),(1,1,1),(1,1,-1)),(1,0,0)),(((-1,-1,-1),(-1,-1,1),(-1,1,1),(-1,1,-1)),(-1,0,0)),(((-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)),(0,0,1)),(((-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1)),(0,0,-1)),(((-1,1,-1),(1,1,-1),(1,1,1),(-1,1,1)),(0,1,0)))]
    for u in k['wheels']:
        for s in (-1,1):
            w=W*.99; P.rod('matte','#0c0c0e',tuple(T(u,.37,s*(w-.30))),tuple(T(u,.37,s*(w+.004))),.41,20); P.rod('matte','#1a1a1c',tuple(T(u,.335,s*(w-.24))),tuple(T(u,.335,s*(w+.022))),.335,20); P.rod('metal','#3a3d41',tuple(T(u,.335,s*w)),tuple(T(u,.335,s*(w+.028))),.235,16)
            P.mute+=1
            for i in range(7): # spokes
                a=i*.8976; d=Vector((math.cos(a),math.sin(a),0)); e=Vector((-d.y,d.x,0)); c=Vector((u,.335,s*(w+.034))); P.poly('chrome','#d4d8dc',[tuple(T(*(c+d*.03+e*.035))),tuple(T(*(c+d*.03-e*.035))),tuple(T(*(c+d*.225-e*.022))),tuple(T(*(c+d*.225+e*.022)))],n=tuple(R((0,0,s))))
            P.mute-=1
    P.mute+=1
    for s in (-1,1):
        for u in k['pillars'][:2]+(k['pillars'][2]+.42,): # door lines and handles
            r=ring(u); L=[(r[1][0],r[1][1]),(r[2][0],r[2][1]),(r[3][0],r[3][1]),(r[4][0],r[4][1])]
            for a,b in zip(L,L[1:]): P.poly('matte','#26282b',[tuple(T(u-.006,a[1],s*(a[0]+.003))),tuple(T(u+.006,a[1],s*(a[0]+.003))),tuple(T(u+.006,b[1],s*(b[0]+.003))),tuple(T(u-.006,b[1],s*(b[0]+.003)))],n=tuple(R((0,0,s))))
        for u in (k['pillars'][1]+.16,k['pillars'][0]+.2): box('paint',tint,u,.86,s*(W*.985),.17,.03,.05)
        box('paint','#1d1f22',0,.33,s*W*.93,k['wheels'][1]*2-1.0,.10,.05)
        box('glow','#cfd8de',f-.16,.74,s*W*.62,.10,.10,.36); box('paint','#9c1f1a',-f+.10,.95,s*W*.72,.08,.26,.16)
    P.mute-=1
    for s in (-1,1): box('paint',tint,k['front'][1]-.32,k['belt']+.09,s*(W+.07),.12,.13,.17)
    box('matte','#17181a',f-.045,.60,0,.09,.20,W*1.15); box('paint',tint,f-.03,.42,0,.10,.13,W*1.5); box('paint','#e9e9e4',f+.025,.45,0,.02,.11,.30); box('paint','#e9e9e4',-f-.01,.80,0,.03,.11,.30); box('matte','#17181a',-f+.03,.44,0,.10,.14,W*1.5); P.of=k0
    if snow:
        hw=lambda u:ring(u)[5][0]*.99; H=lambda u,v:top(u)-.05*min(1,abs(v)/max(hw(u),.1))**6; m=(k['front'][0]+k['front'][1])/2
        def keep(u,v):
            e=min(hw(u)-abs(v)-.02+.025*math.sin(u*8+seed),u+f-.10,f-.16-u)
            if k['front'][0]-.02<u<k['front'][1]: e=min(e,abs(v+.1)-W*wipe+.05*math.sin(u*9))
            return e
        blanket(P,T,H,keep,(-f,f,-W,W),.095,snow,surf,q,.2)

def around(poly,per):
    """an outline cut into even steps: per points on every side"""
    return [(a[0]+(b[0]-a[0])*i/per,a[1]+(b[1]-a[1])*i/per) for a,b in zip(poly,poly[1:]+poly[:1]) for i in range(per)]
def crag(P,rings,tint,surf,tex='conc',amp=.035,crack=.045,layers=9,seed=1,lump=2.6):
    """weathered rock from rings of points (bottom to top; the last ones may close it): layers that stand out and fall back, cracks and hollows.
    One skin with shared corners. Darker where it is hollow. Gives back its triangles, so that snow can be laid on the real thing"""
    n=len(rings[0]); R=[[Vector(p) for p in r] for r in rings]; C=sum((p for r in R for p in r),Vector())/(n*len(R)); off=Vector((seed*3.1,seed*1.7,seed*2.3)); D=[]; dep=[]
    def nrm(G,j,i): a=G[min(j+1,len(G)-1)][i]-G[max(j-1,0)][i]; b=G[j][(i+1)%n]-G[j][i-1]; k=a.cross(b); k=k if k.dot(G[j][i]-C)>0 else -k; return k.normalized() if k.length>1e-9 else Vector((0,1,0))
    for j,r in enumerate(R):
        o=[]; h=[]
        for i,p in enumerate(r):
            w=p+off; tilt=p.y+.10*noise.noise(w*1.1)+.05*p.x; l=noise.noise(Vector((3.3,tilt*layers,seed)))+.5*noise.noise(Vector((1.1,tilt*layers*2.7,seed+4))); m=noise.fractal(w*lump,1.,2.,4); c1=abs(noise.noise(w*1.9)); c2=abs(noise.noise(w*3.7+Vector((9,2,5)))); d=amp*(l*1.1+m*1.2)-crack*(math.exp(-(c1/.05)**2)+.5*math.exp(-(c2/.06)**2)); o.append(p+nrm(R,j,i)*d); h.append(d)
        D.append(o); dep.append(h)
    m=P.mesh(tex); b0=len(m['p']); t=tile(tex); base=rgb(tint); arc=[0]
    for i in range(n): arc.append(arc[-1]+(R[0][(i+1)%n]-R[0][i]).length)
    k=arc[-1]/max(t,round(arc[-1]/t)*t); up=0
    for j,r in enumerate(D):
        up+=(R[j][0]-R[j-1][0]).length if j else 0
        for i in range(n+1):
            q=i%n; g=max(.45,min(1.18,1+dep[j][q]*7)); w=noise.noise(r[q]*2.3+off)*.12; m['p'].append(tuple(r[q])); m['n'].append(tuple(nrm(D,j,q))); m['uv'].append((arc[i]/k/t,up/t)); m['c'].append((min(1,base[0]*g*(1+w)),min(1,base[1]*g),min(1,base[2]*g*(1-w))))
    T=[]
    for j in range(len(D)-1):
        for i in range(n):
            a,b_,c,d=D[j][i],D[j][(i+1)%n],D[j+1][(i+1)%n],D[j+1][i]; f=(b0+j*(n+1)+i,b0+j*(n+1)+i+1,b0+(j+1)*(n+1)+i+1,b0+(j+1)*(n+1)+i); g=(c-a).cross(d-b_); m['f'].append(f if g.dot(nrm(D,j,i))>0 else f[::-1]); T+=[[tuple(a),tuple(b_),tuple(c)],[tuple(a),tuple(c),tuple(d)]]
    for i in range(0,len(T),36): P.part(surf,T[i:i+36])
    return T
def ground_of(T):
    """how high these triangles are at (x, z), or None"""
    from mathutils.bvhtree import BVHTree
    V=[p for t in T for p in t]; B=BVHTree.FromPolygons(V,[(i,i+1,i+2) for i in range(0,len(V),3)]); return lambda x,z:(lambda h:h[0].y if h[0] else None)(B.ray_cast(Vector((x,50,z)),Vector((0,-1,0))))
