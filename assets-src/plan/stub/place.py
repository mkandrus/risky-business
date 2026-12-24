import math, random, sys
from math import pi
class Vector(tuple):
    def __new__(c,v): return super().__new__(c,[float(q) for q in v])
    def __add__(a,b): return Vector([p+q for p,q in zip(a,b)])
    def __sub__(a,b): return Vector([p-q for p,q in zip(a,b)])
    def __mul__(a,k): return Vector([p*k for p in a])
    __rmul__=__mul__
    def __neg__(a): return a*-1
    def __truediv__(a,k): return a*(1/k)
    @property
    def length(a): return math.sqrt(sum(p*p for p in a))
    def normalized(a): return a*(1/(a.length or 1))
    def normalize(a): pass
    def dot(a,b): return sum(p*q for p,q in zip(a,b))
    def cross(a,b): return Vector((a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]))
    x=property(lambda s:s[0]); y=property(lambda s:s[1]); z=property(lambda s:s[2])
TILE={}; FLAT={}
def reset(): pass
def hexrgb(h): return [int(h[i:i+2],16) for i in (1,3,5)]
LOG=[]; D=[0]
def where():
    f=sys._getframe(2); names=[]; line=None
    while f:
        if f.f_code.co_filename=='valparaiso.py':
            if line is None: line=f.f_lineno
            if f.f_code.co_name not in ('<module>','<listcomp>','<lambda>'): names.append(f.f_code.co_name)
            top=f.f_lineno
        f=f.f_back
    return line,top,names
def clean(v):
    if callable(v): return None
    if isinstance(v,dict): return {k:clean(q) for k,q in v.items() if not callable(q)}
    if isinstance(v,(list,tuple)): return [clean(q) for q in v]
    if isinstance(v,float): return round(v,4)
    return v if isinstance(v,(int,str,bool,type(None))) else None
def note(kind,a,k):
    if D[0]: return
    l,t,n=where(); LOG.append(dict(kind=kind,line=t,by=n[-1] if n else None,a=clean(a),k=clean(k),off=bool(P0 and P0.far),of=P0.of if P0 else None))
P0=None
class Surf(dict):
    def __missing__(s,k): s[k]=dict(label=k); return s[k]
class Dyn(list):
    def append(s,d): note('dyn:'+d['kind'],[],d); super().append(d)
    def __iadd__(s,l):
        for d in l: s.append(d)
        return s
class Place:
    def __init__(s,name,seed=1):
        global P0; P0=s
        s.r=random.Random(seed); s.dyn=Dyn(); s.col=[]; s.far=False; s.of=None; s.mute=0; s.surf=Surf(); s.parts=[]; s.lite=False; s.M={}
    def mesh(s,t): return dict(p=[],n=[],uv=[],c=[],f=[])
    def surface(s,id,label,mat='stone',call=True,risk=1,at=None): s.surf[id]=dict(label=label,mat=mat,call=call,risk=risk,at=at)
    def tag(s,id,label,mat=None,risk=None): s.surf[id]=dict(label=label)
    def pane(s,k=None): return None
    def dim(s,c,k): return '#%02x%02x%02x'%tuple(int(v*k) for v in hexrgb(c))
    def facade(s,tex,tint,o,w,h,yaw,openings=(),*a,**k):
        note('facade',[tex,tint,o,w,h,yaw,openings,*a],k)
        if D[0] and LOG: LOG[-1].setdefault('walls',[]).append(clean([o,w,h,yaw,openings])) # the sides of a whole house, with the windows its dice gave it
        cy,sy=math.cos(yaw),math.sin(yaw); R=Vector((cy,0,-sy)); N=Vector((sy,0,cy)); O=Vector(o)
        return lambda u,v,d=0: O+R*u+Vector((0,v,0))+N*d
    def __getattr__(s,name):
        if name.startswith('__'): raise AttributeError(name)
        return lambda *a,**k: note(name,a,k)
class noise:
    noise=staticmethod(lambda v:0)
