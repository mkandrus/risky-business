# Makes everything you can see solid. A model is taken apart into its loose pieces and each piece becomes the simplest shape that fits it
# (box, cylinder, round bar, ball); what fits nothing becomes a light skin of triangles. Shapes are the ones game/js/physics.js knows.
# Run through Blender it refreshes the solid shapes of our own props:  blender -b -P assets-src/solids.py -- game/data/props.json
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
from mathutils.bvhtree import BVHTree
R4=lambda v:[round(float(q),4) for q in v]
def euler(M): return [math.atan2(M[0][2],M[2][2]),math.asin(max(-1,min(1,-M[1][2]))),math.atan2(M[1][0],M[1][1])] # the yaw,pitch,roll order physics.js uses
def rot(r):
    y,x,z=r; cy,sy,cx,sx,cz,sz=math.cos(y),math.sin(y),math.cos(x),math.sin(x),math.cos(z),math.sin(z)
    return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
def mesh(surf,T):
    """triangles -> one 'mesh' collider with shared corners"""
    v={}; ix=[]
    for t in T:
        k=[v.setdefault(tuple(R4(p)),len(v)) for p in t]
        if len(set(k))==3: ix+=k
    V=np.array(list(v)); lo,hi=V.min(0),V.max(0); return dict(t='mesh',s=surf,c=R4((lo+hi)/2),h=R4((hi-lo)/2),v=[q for p in v for q in p],i=ix)
def rod(surf,a,b,r):
    a,b=np.array(a,float),np.array(b,float); d=np.abs(b-a)/2; l=np.linalg.norm(d) or 1e-6; e=d+r*np.sqrt(np.maximum(0,1-(d/l)**2)); return dict(t='rod',s=surf,c=R4((a+b)/2),h=R4(e),a=R4(a),b=R4(b),r=round(float(r),4))
def tris(c): V=np.array(c['v']).reshape(-1,3); return V[np.array(c['i']).reshape(-1,3)]
def aabb(c):
    C=np.array(c['c'],float)
    if c['t']=='box': h=np.abs(rot(c['r']))@np.array(c['h'],float)
    elif c['t'] in('cyl','cup'): h=np.array([c['r'],c['h'],c['r']],float)
    elif c['t']=='ball': h=np.full(3,c['r'])
    else: h=np.array(c['h'],float)
    return C-h,C+h
def dist(c,P):
    """signed distance from points to a collider, negative inside"""
    t=c['t']
    if t=='mesh':
        b=_bvh.get(id(c))
        if b is None: b=_bvh[id(c)]=(c,BVHTree.FromPolygons([tuple(p) for p in np.array(c['v']).reshape(-1,3)],[tuple(q) for q in np.array(c['i']).reshape(-1,3)]))
        return np.array([(b[1].find_nearest(Vector(p))[3]) for p in P])
    Q=np.asarray(P,float)-np.array(c['c'],float)
    if t=='ball': return np.linalg.norm(Q,axis=1)-c['r']
    if t=='box': q=np.abs(Q@rot(c['r']))-np.array(c['h'])
    else:
        if t=='rod': u=np.array(c['b'],float)-np.array(c['a'],float); L=np.linalg.norm(u) or 1e-6; u=u/L; y=Q@u; l=np.linalg.norm(Q-np.outer(y,u),axis=1); q=np.stack([l-c['r'],np.abs(y)-L/2],1)
        else: l=np.hypot(Q[:,0],Q[:,2]); q=np.stack([np.abs(l-c['r'])-.012 if t=='cup' else l-c['r'],np.abs(Q[:,1])-c['h']],1)
    d=np.linalg.norm(np.maximum(q,0),axis=1)+np.minimum(q.max(1),0)
    if t=='cup': d=np.where(l<c['r'],np.minimum(d,np.abs(Q[:,1]+c['h']-.02)),d)
    return d
_bvh={}
def move(c,pos,yaw,surf=None):
    """turn a shape about the vertical and put it somewhere"""
    M=rot((yaw,0,0)); pos=np.array(pos,float); W=lambda p:R4(M@np.array(p,float)+pos); d=dict(c); s=surf(W(c['c'])) if callable(surf) else surf or c.get('s'); d['s']=s
    if c['t']=='mesh': return mesh(s,(tris(c)@M.T)+pos)
    if c['t']=='rod': return rod(s,W(c['a']),W(c['b']),c['r'])
    d['c']=W(c['c'])
    if c['t']=='box': d['r']=R4(euler(M@rot(c['r'])))
    return d
def grow(c,k):
    """the same shape, k times as big, measured from the model's own origin"""
    return dict(c,**{q:(np.array(c[q],float)*k).tolist() for q in ('c','h','a','b','v','r') if q in c and not (q=='r' and c['t']=='box')})
def apart(T,gap=.1):
    """split triangles into groups that stand apart, like the two globes of one lamp"""
    G=[]
    for t in T:
        lo,hi=t.min(0)-gap/2,t.max(0)+gap/2; near=[g for g in G if (g[1]<hi).all() and (g[2]>lo).all()]; G=[g for g in G if not any(g is n for n in near)]
        G.append(([t]+[q for n in near for q in n[0]],np.min([lo]+[n[1] for n in near],0),np.max([hi]+[n[2] for n in near],0)))
    return [np.array(g[0]) for g in G]
def scatter(T,step=.05,cap=400):
    """points spread over triangles: corners, middles, and more where they are big"""
    T=np.asarray(T,float); out=[T.reshape(-1,3),T.mean(1)]; A=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1)/2; n=int(min(cap,A.sum()/step**2))
    if n>0 and A.sum()>0:
        r=np.random.default_rng(1); k=r.choice(len(T),n,p=A/A.sum()); a,b=r.random((2,n)); f=a+b>1; a[f],b[f]=1-a[f],1-b[f]; out.append(T[k,0]+(T[k,1]-T[k,0])*a[:,None]+(T[k,2]-T[k,0])*b[:,None])
    return np.concatenate(out)
def faces(c,seg=12):
    """a shape's own surface as triangles, to see how much of it is really there"""
    if c['t']=='mesh': return tris(c)
    if c['t']=='box':
        h=np.array(c['h']); M=rot(c['r']); T=[]
        for i in range(3):
            for s in (-1,1):
                j,k=(i+1)%3,(i+2)%3; q=np.zeros((4,3)); q[:,i]=s; q[:,j]=(-1,1,1,-1); q[:,k]=(-1,-1,1,1); q=(q*h)@M.T+c['c']; T+=[q[[0,1,2]],q[[0,2,3]]]
        return np.array(T)
    if c['t']=='ball':
        T=[]; f=lambda i,j:np.array([math.sin(math.pi*j/6)*math.cos(2*math.pi*i/seg),math.cos(math.pi*j/6),math.sin(math.pi*j/6)*math.sin(2*math.pi*i/seg)])*c['r']+c['c']
        for i in range(seg):
            for j in range(6): T+=[[f(i,j),f(i+1,j),f(i+1,j+1)],[f(i,j),f(i+1,j+1),f(i,j+1)]]
        return np.array(T)
    if c['t']=='rod': a,b=np.array(c['a']),np.array(c['b'])
    else: a,b=np.array(c['c'])-[0,c['h'],0],np.array(c['c'])+[0,c['h'],0]
    u=(b-a)/(np.linalg.norm(b-a) or 1); v=np.cross(u,[1,0,0] if abs(u[0])<.8 else [0,1,0]); v/=np.linalg.norm(v); w=np.cross(u,v); T=[]
    for i in range(seg):
        p,q=[(v*math.cos(2*math.pi*k/seg)+w*math.sin(2*math.pi*k/seg))*c['r'] for k in (i,i+1)]; T+=[[a+p,a+q,b+q],[a+p,b+q,b+p],[a,a+p,a+q],[b,b+p,b+q]]
    return np.array(T)
def thin(T,n):
    """fewer triangles, same shape"""
    v={}; F=[]
    for t in T:
        k=tuple(v.setdefault(tuple(np.round(p,4)),len(v)) for p in t)
        if len(set(k))==3: F.append(k)
    me=bpy.data.meshes.new('t'); me.from_pydata([tuple(map(float,p)) for p in v],[],F); me.update(); me.validate(); o=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(o)
    if len(F)>n: d=o.modifiers.new('d','DECIMATE'); d.ratio=n/len(F)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); out=np.array([[tuple(e.vertices[i].co) for i in t.vertices] for t in e.loop_triangles]); bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return out
def error(c,P,bvh):
    """how far apart shape and model are at worst, both ways round"""
    a=np.abs(dist(c,P)).max()
    if not a<.12: return 9. # also when it is not a number
    S=scatter(faces(c),.04,160); q=[bvh.find_nearest(Vector(p))[3] for p in S]; return 9. if None in q else max(a,np.quantile(q,.97))
def shape(T,tol):
    """the simplest shape for one loose piece, or None"""
    V=np.unique(np.round(T.reshape(-1,3),5),axis=0); P=scatter(T,.05,200); bvh=BVHTree.FromPolygons([tuple(p) for p in T.reshape(-1,3)],[(i,i+1,i+2) for i in range(0,len(T)*3,3)]); best=(tol,None)
    N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); A=np.linalg.norm(N,axis=1); N=N[A>1e-12]/A[A>1e-12,None]; A=A[A>1e-12]
    if not len(A): return None
    n1=N[np.argmax((np.abs(N@N.T)>.995)@A)] if len(N)<3000 else np.array([0,1.,0]); k=np.abs(N@n1)<.08; n2=N[k][np.argmax((np.abs(N[k]@N[k].T)>.995)@A[k])] if 0<k.sum()<3000 else np.cross(n1,[1,0,0] if abs(n1[0])<.8 else [0,1,0]); n2=n2-n1*(n1@n2); n2/=np.linalg.norm(n2) or 1
    C=V.mean(0); _,E=np.linalg.eigh(np.cov((V-C).T)+np.eye(3)*1e-12); long=E[:,2]
    def tryit(c):
        nonlocal best
        e=error(c,P,bvh)
        if e<best[0]: best=(e,c)
    for M in (np.eye(3),np.stack([n1,n2,np.cross(n1,n2)],1)):
        q=V@M; lo,hi=q.min(0),q.max(0); tryit(dict(t='box',s='',c=R4(M@((lo+hi)/2)),h=R4(np.maximum((hi-lo)/2,.002)),r=R4(euler(M))))
    for u in (np.array([0,1.,0]),np.array([1.,0,0]),np.array([0,0,1.]),n1,long):
        y=V@u; mid=(V-np.outer(y,u)); m=(mid.max(0)+mid.min(0))/2; m=m-u*(m@u); r=np.linalg.norm(mid-m,axis=1).max()
        if u[1]>.9999: tryit(dict(t='cyl',s='',c=R4(m+u*(y.min()+y.max())/2),r=round(float(r),4),h=round(float((y.max()-y.min())/2),4)))
        else: tryit(rod('',m+u*y.min(),m+u*y.max(),r))
    m=(V.max(0)+V.min(0))/2; r=round(float(np.linalg.norm(V-m,axis=1).max()),4); tryit(dict(t='ball',s='',c=R4(m),h=[r]*3,r=r))
    return best[1]
def turned(T):
    """a thin turned post: a stack of cylinders"""
    V=np.unique(np.round(T.reshape(-1,3),4),axis=0); m=(V.max(0)+V.min(0))/2; r=np.hypot(V[:,0]-m[0],V[:,2]-m[2])
    if r.max()>.30 or np.ptp(V[:,1])<4*r.max(): return None
    ys=np.unique(np.round(V[:,1],3)); R=[]
    for y in ys:
        k=r[(np.abs(V[:,1]-y)<.0015)&(r>1e-3)]
        if len(k) and len(k)<6: return None
        R.append((k.min(),k.max()) if len(k) else (0,0))
    out=[]
    for (y0,(a0,b0)),(y1,(a1,b1)) in zip(zip(ys,R),list(zip(ys,R))[1:]):
        if y1-y0<.012: continue
        n=max(1,min(6,int(abs(b0-a1)/.03)))
        for i in range(n): t0,t1=i/n,(i+1)/n; out.append(dict(t='cyl',s='',c=R4((m[0],y0+(y1-y0)*(t0+t1)/2,m[2])),r=round(float(b0+(a1-b0)*(t0+t1)/2),4),h=round(float((y1-y0)*(t1-t0)/2),4)))
    return [c for c in out if c['r']>.004] or None
def fit(T,tol=.02,most=700):
    """triangles (n,3,3) -> list of colliders"""
    T=np.asarray(T,float); ids={}; par=[]
    def root(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    F=[]
    for t in T:
        k=[]
        for p in t:
            q=tuple(np.round(p/.0015).astype(int)); i=ids.setdefault(q,len(par))
            if i==len(par): par.append(i)
            k.append(i)
        F.append(k); a=root(k[0]); par[root(k[1])]=a; par[root(k[2])]=root(a)
    G={}
    for t,k in zip(T,F): G.setdefault(root(k[0]),[]).append(t)
    parts=sorted((np.array(g) for g in G.values()),key=lambda g:-np.ptp(g.reshape(-1,3),axis=0).max()); out=[]; rest=[]
    for g in parts:
        size=np.ptp(g.reshape(-1,3),axis=0).max(); P=scatter(g,.05,60)
        if out and size<.45:
            near=np.full(len(P),9.)
            for c in out: near=np.minimum(near,dist(c,P))
            if near.max()<.014: continue # already inside something solid, or lying flat on it
        c=shape(g,min(tol+.012*(size>.6),max(.008,size*.2)))
        if c: out.append(c); continue
        c=turned(g)
        if c: out+=c
        else: rest.append(g)
    if rest:
        S=np.concatenate(rest); P=scatter(S,.06,900)
        for n in (60,120,250,450,most):
            q=thin(S,n)
            if not len(q): continue
            c=mesh('',q); e=np.quantile(np.abs(dist(c,P)),.985)
            if e<tol*.8 or n==most or len(q)>=len(S): break
        if len(c['i']): out.append(c)
    return out
def unpack(d,scale=1):
    dec=lambda k,t:np.frombuffer(base64.b64decode(d[k]),t); P=(dec('p','u2').reshape(-1,3)/65535*np.array(d['ext'])+np.array(d['min'])+np.array(d.get('pivot',(0,0,0))))*scale; return P[dec('i','u4' if d['wide'] else 'u2').reshape(-1,3)]
def props(path):
    D=json.load(open(path))
    for a in D:
        T=np.concatenate([unpack(p) for k,p in a['parts'].items() if k!='wheel'])
        if a['name']=='dispenser': T=T[~((np.linalg.norm(T-np.array([0,1.172,0]),axis=2)<.205).all(1)&(T[:,:,1]>.99).all(1))] # the balls in the globe
        a['solid']=fit(T)
        if a['name']=='dispenser': a['solid'].append(dict(t='ball',s='',c=[0,1.172,0],h=[.212]*3,r=.212)) # its glass is made in world.js
        print('SOLID',a['name'],len(T),'->',{t:sum(c['t']==t for c in a['solid']) for t in {c['t'] for c in a['solid']}},'triangles',sum(len(c.get('i',()))//3 for c in a['solid']))
    with open(path,'w') as f: f.write('[\n'+',\n'.join(json.dumps(a,separators=(',',':')) for a in D)+'\n]')
if __name__=='__main__': reset(); props(sys.argv[sys.argv.index('--')+1])
