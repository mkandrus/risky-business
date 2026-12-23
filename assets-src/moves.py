#!/usr/bin/env python3
"""Turns recorded and hand-made animation into game/data/moves.bin + moves.json, on our own skeleton.

  python3 -I assets-src/moves.py            build everything in CLIPS
  python3 -I assets-src/moves.py look OUT side|front|q clip[:from:to] ...   draw stick figures of the results
  python3 -I assets-src/moves.py raw OUT side|front|q source[:from:to] ...  draw a source file before using it

Needs only numpy and Pillow (and unpacked files in sources/mocap, which are not in git). How it works: MOVEMENT.md
The source files are only ever read as numbers. Nothing in them is run."""
import sys, os, json, struct
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WT = HERE
M2M = HERE + '/sources/mocap/mesh2motion/'
STY = HERE + '/sources/mocap/unpacked/100style/'

# ---- reading Mesh2Motion .glb files (packed with meshopt) ----
def meshopt(b,count,stride):
    assert b[0]==0xa0,hex(b[0])
    out=np.zeros((count,stride),np.uint8)
    tail=max(stride,32); last=np.frombuffer(b[len(b)-stride:],np.uint8).copy()
    bs=min((8192//stride)&~15,256); p=1; i=0
    while i<count:
        n=min(bs,count-i); ng=(n+15)//16
        for k in range(stride):
            hd=b[p:p+(ng+3)//4]; p+=(ng+3)//4; v=[]
            for g in range(ng):
                m=(hd[g//4]>>((g%4)*2))&3
                if m==0: v+=[0]*16
                elif m==3: v+=list(b[p:p+16]); p+=16
                else:
                    bits=2 if m==1 else 4; per=8//bits; nb=16//per; s=(1<<bits)-1
                    raw=[(b[p+a]>>(8-bits*(c+1)))&s for a in range(nb) for c in range(per)]; p+=nb
                    for r in raw:
                        if r==s: v.append(b[p]); p+=1
                        else: v.append(r)
            d=np.array(v[:n],int); d=(d>>1)^-(d&1)
            col=(np.cumsum(d)+int(last[k]))&255; out[i:i+n,k]=col; last[k]=col[-1]
        i+=n
    return out
def quatf(o):
    a=np.frombuffer(o.tobytes(),np.int16).reshape(-1,4).astype(int); r=np.zeros((len(a),4))
    one=(a[:,3]|3).astype(float); m=a[:,3]&3; s=1/np.sqrt(2)/one
    x,y,z=a[:,0]*s,a[:,1]*s,a[:,2]*s; w=np.sqrt(np.maximum(0,1-x*x-y*y-z*z)); I=np.arange(len(a))
    r[I,(m+1)%4]=x;r[I,(m+2)%4]=y;r[I,(m+3)%4]=z;r[I,m]=w
    return r
class Glb:
    def __init__(s,p):
        b=open(p,'rb').read(); o=12
        while o<len(b):
            n,t=struct.unpack('<II',b[o:o+8]); d=b[o+8:o+8+n]; o+=8+n
            if t==0x4E4F534A: s.J=json.loads(d)
            elif t==0x004E4942: s.B=d
        s.V={}
    def view(s,i):
        if i not in s.V:
            v=s.J['bufferViews'][i]; e=v.get('extensions',{}).get('EXT_meshopt_compression')
            if e:
                o=e.get('byteOffset',0); r=meshopt(s.B[o:o+e['byteLength']],e['count'],e['byteStride'])
                if e.get('filter')=='QUATERNION': s.V[i]=('q',quatf(r))
                elif e.get('filter')=='EXPONENTIAL':
                    a=np.frombuffer(r.tobytes(),np.int32); s.V[i]=('b',((a<<8>>8).astype(float)*np.exp2((a>>24).astype(float))).astype(np.float32).tobytes())
                else: s.V[i]=('b',r.tobytes())
            else: o=v.get('byteOffset',0); s.V[i]=('b',s.B[o:o+v['byteLength']])
        return s.V[i]
    def acc(s,i):
        a=s.J['accessors'][i]; k,v=s.view(a['bufferView']); c={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]; o=a.get('byteOffset',0)
        if k=='q': return v[o//8:o//8+a['count']]
        assert a['componentType']==5126
        return np.frombuffer(v,np.float32,a['count']*c,o).reshape(-1,c).astype(float)

# ---- turning a source skeleton into ours ----
def qm(a,b):
    x1,y1,z1,w1=np.moveaxis(np.asarray(a,float),-1,0); x2,y2,z2,w2=np.moveaxis(np.asarray(b,float),-1,0)
    return np.stack([w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2],-1)
def qi(a): return np.asarray(a)*np.array([-1,-1,-1,1])
def qr(q,v):
    q=np.asarray(q,float);v=np.asarray(v,float);u=q[...,:3];t=2*np.cross(u,v); return v+q[...,3:]*t+np.cross(u,t)
def arc(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);q=np.append(np.cross(a,b),1+a@b); return q/np.linalg.norm(q)
def ax(axis,ang):
    ang=np.asarray(ang,float);r=np.zeros(ang.shape+(4,));r[...,'xyz'.index(axis)]=np.sin(ang/2);r[...,3]=np.cos(ang/2);return r
def m2q(m):
    from math import sqrt
    m=np.asarray(m);t=np.trace(m)
    if t>0: s=sqrt(t+1)*2;q=[(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(m)));j=(i+1)%3;k=(i+2)%3;s=sqrt(max(1e-9,1+m[i,i]-m[j,j]-m[k,k]))*2;q=[0,0,0,0]
        q[i]=s/4;q[j]=(m[j,i]+m[i,j])/s;q[k]=(m[k,i]+m[i,k])/s;q[3]=(m[k,j]-m[j,k])/s
    q=np.array(q);return q/np.linalg.norm(q)
_d=json.load(open(WT+'/game/data/crew_you.json'));_d=_d[0] if isinstance(_d,list) else _d
ALL=[b['n'] for b in _d['bones']]
BN=[n for n in ALL if not n.startswith(('fing','tips','thumb'))]
H={b['n']:np.array(b['h'],float) for b in _d['bones']};T={b['n']:np.array(b['t'],float) for b in _d['bones']}
P={b['n']:(ALL[b['p']] if b['p']>=0 else None) for b in _d['bones']}
DIR={n:T[n]-H[n] for n in BN}
class Src: pass  # names,parent, W (frames,j,4) world rot, X (frames,j,3) world pos, R0 (j,4) rest world rot, X0 rest pos, fps
def m2m(name,D=M2M):
    g=Glb(D+name+'.glb');N=g.J['nodes'];par=[-1]*len(N)
    for i,n in enumerate(N):
        for c in n.get('children',[]): par[c]=i
    an=g.J['animations'][0];dur=max(g.acc(s['input'])[-1,0] for s in an['samplers']);fps=60;F=max(2,int(round(dur*fps))+1);t=np.arange(F)/fps
    L=np.zeros((F,len(N),4));X=np.zeros((F,len(N),3))
    for i,n in enumerate(N): L[:,i]=n.get('rotation',[0,0,0,1]);X[:,i]=n.get('translation',[0,0,0])
    for c in an['channels']:
        s=an['samplers'][c['sampler']];tt=g.acc(s['input'])[:,0];v=g.acc(s['output']);i=c['target']['node'];p=c['target']['path']
        if p=='scale': continue
        if p=='rotation':
            v=v.copy()
            for k in range(1,len(v)):
                if v[k]@v[k-1]<0:v[k]*=-1
        o=np.stack([np.interp(t,tt,v[:,k]) for k in range(v.shape[1])],1)
        if p=='rotation': L[:,i]=o/np.linalg.norm(o,axis=1,keepdims=True)
        else: X[:,i]=o
    W=np.zeros_like(L);XX=np.zeros_like(X);done=set()
    def go(i):
        if i in done:return
        q=par[i]
        if q<0:W[:,i]=L[:,i];XX[:,i]=X[:,i]
        else: go(q);W[:,i]=qm(W[:,q],L[:,i]);XX[:,i]=XX[:,q]+qr(W[:,q],X[:,i])
        done.add(i)
    for i in range(len(N)):go(i)
    sk=g.J['skins'][0];ib=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);R0=np.zeros((len(N),4));R0[:,3]=1;X0=np.zeros((len(N),3))
    for j,m in zip(sk['joints'],ib):
        b=np.linalg.inv(m);r=b[:3,:3]/np.linalg.norm(b[:3,:3],axis=0);R0[j]=m2q(r);X0[j]=b[:3,3]
    s=Src();s.names=[n.get('name') for n in N];s.W=W;s.X=XX;s.R0=R0;s.X0=X0;s.fps=fps;s.parent=par
    s.map=dict(hips='pelvis',spine='spine_02',chest='spine_03',neck='neck_01',head='head',**{a+S:b+'_'+S.lower() for S in 'LR' for a,b in dict(clav='clavicle',arm='upperarm',fore='lowerarm',hand='hand',leg='thigh',shin='calf',foot='foot',toe='ball').items()})
    s.tip={'handL':'middle_01_l','handR':'middle_01_r'};s.leg='thigh_l';return s
CH=dict(Xrotation='x',Yrotation='y',Zrotation='z')
def bvh(path,a=0,b=None,step=1):
    f=open(path);names=[];par=[];off=[];ch=[];st=[];cur=-1
    for ln in f:
        w=ln.split()
        if not w: continue
        if w[0] in('ROOT','JOINT'): names.append(w[1]);par.append(cur);cur=len(names)-1;off.append(None);ch.append([]);st.append(par[cur])
        elif w[0]=='End': names.append(names[cur]+'_end');par.append(cur);cur=len(names)-1;off.append(None);ch.append([])
        elif w[0]=='OFFSET': off[cur]=[float(v) for v in w[1:4]]
        elif w[0]=='CHANNELS': ch[cur]=w[2:]
        elif w[0]=='}': cur=par[cur]
        elif w[0]=='Frames:': nf=int(w[1])
        elif w[0]=='Frame': dt=float(w[2]);break
    D=[]
    for i,ln in enumerate(f):
        if i<a: continue
        if b is not None and i>=b: break
        if (i-a)%step==0 and ln.strip(): D.append(np.array(ln.split(),float))
    D=np.array(D);F=len(D);n=len(names);off=np.array(off,float);W=np.zeros((F,n,4));X=np.zeros((F,n,3));c=0
    X0=np.zeros((n,3))
    for i in range(n):
        q=np.zeros((F,4));q[:,3]=1;pos=np.repeat(off[i][None],F,0)
        if any('position' in k for k in ch[i]): pos=pos*0
        for k in ch[i]:
            v=D[:,c];c+=1
            if 'position' in k: pos[:,'XYZ'.index(k[0])]=v
            else: q=qm(q,ax(CH[k],np.radians(v)))
        p=par[i]
        if p<0: W[:,i]=q;X[:,i]=pos
        else: W[:,i]=qm(W[:,p],q);X[:,i]=X[:,p]+qr(W[:,p],pos);X0[i]=X0[p]+off[i]
    s=Src();s.names=names;s.W=W;s.X=X/100;s.X0=X0/100;s.R0=np.tile([0,0,0,1.],(n,1));s.fps=1/dt/step;s.parent=par
    s.map=dict(hips='Hips',spine='Chest2',chest='Chest4',neck='Neck',head='Head',**{a+S:N+b for S,N in(('L','Left'),('R','Right')) for a,b in dict(clav='Collar',arm='Shoulder',fore='Elbow',hand='Wrist',leg='Hip',shin='Knee',foot='Ankle',toe='Toe').items()})
    s.tip={};s.leg='LeftHip';return s
def retarget(s):
    """-> dict world quats per bone (F,4), hips pos (F,3) ground units scaled"""
    ix={n:i for i,n in enumerate(s.names)};out={}
    kid={'arm':'fore','fore':'hand','leg':'shin','shin':'foot'}
    # source axes: make sure x is left, z forward, y up at rest
    L=s.X0[ix[s.map['armL']]]-s.X0[ix[s.map['armR']]]
    yaw=np.arctan2(-L[2],L[0]);C=ax('y',-yaw)
    for n in BN:
        i=ix[s.map[n]];D=qm(s.W[:,i],qi(s.R0[i]));base=n[:-1]
        D=qm(qm(C,D),qi(C))
        A=np.array([0,0,0,1.])
        if n[-1] in 'LR' and base in kid:
            d=qr(C,s.X0[ix[s.map[kid[base]+n[-1]]]]-s.X0[i]);A=arc(DIR[n],d)
        elif base=='hand':
            j=ix[s.map['fore'+n[-1]]]
            d=qr(C,(s.X0[ix[s.tip[n]]]-s.X0[i]) if n in s.tip else s.X0[i]-s.X0[j]);A=arc(DIR[n],d)
        out[n]=qm(D,np.broadcast_to(A,D.shape))
    foot=min(s.X0[ix[s.map['toeL']]][1],s.X0[ix[s.map['footL']]][1]);
    k=(H['legL'][1]-H['footL'][1])/(s.X0[ix[s.leg]][1]-s.X0[ix[s.map['footL']]][1])
    hp=qr(C,s.X[:,ix[s.map['hips']]]);hp0=qr(C,s.X0[ix[s.map['hips']]]);legm=(s.X0[ix[s.leg]]-s.X0[ix[s.map['hips']]])
    pos=hp*k; pos[:,1]=(hp[:,1]-hp0[1])*k+H['hips'][1]
    if abs(hp0[1])<1e-6: pos[:,1]=hp[:,1]*k  # bvh: hips have absolute height
    s.k=k;return out,pos
def local(w): return {n:(w[n] if P[n] is None else qm(qi(w[P[n]]),w[n])) for n in BN}
def fk(w,pos):
    X={}
    for n in BN: X[n]=pos.copy() if P[n] is None else X[P[n]]+qr(w[P[n]],H[n]-H[P[n]])
    for n in BN: X[n+'_t']=X[n]+qr(w[n],DIR[n])
    return X
def sheet(rows,out,cols=16,w=110,h=170,sc=80,view='side'):
    im=Image.new('RGB',(cols*w,len(rows)*h),'#f4f1ea');d=ImageDraw.Draw(im)
    for r,(lab,X,fr) in enumerate(rows):
        for c in range(cols):
            if c>=len(fr):break
            f=fr[c];o=X['hips'][f]
            def pj(p):
                q=p-np.array([o[0],0,o[2]]);u=(q[2] if view=='side' else -q[0] if view=='front' else q[0]*-.75+q[2]*.66)
                return (c*w+w/2+u*sc, r*h+h-14-q[1]*sc)
            d.line([(c*w,r*h+h-14),(c*w+w,r*h+h-14)],fill='#bbb')
            for n in BN:
                col='#d2452c' if n[-1]=='R' and n!='R' and n[0].islower() and n not in('hips',) and n[-1]=='R' else '#2c6bd2' if n[-1]=='L' else '#222'
                d.line([pj(X[n][f]),pj(X[n+'_t'][f])],fill=col,width=4 if n in('spine','chest','hips') else 3)
            hd=pj((X['head'][f]+X['head_t'][f])/2);d.ellipse([hd[0]-8,hd[1]-9,hd[0]+8,hd[1]+9],outline='#222')
            fw=pj((X['head'][f]+X['head_t'][f])/2+(X['toeL_t'][f]*0));
            d.text((c*w+3,r*h+h-13),str(f),fill='#666')
        d.text((4,r*h+3),lab,fill='#000')
    im.save(out,quality=88)

# ---- clips ----
def smoothg(x, s):
    """gaussian smoothing along time, ends held"""
    if s <= 0: return x.copy()
    r = int(3 * s + 1); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    p = np.concatenate([np.repeat(x[:1], r, 0), x, np.repeat(x[-1:], r, 0)])
    return np.stack([np.convolve(p[:, i], k, 'valid') for i in range(x.shape[1])], 1)
def qlog(q):
    q = np.where(q[..., 3:] < 0, -q, q); s = np.linalg.norm(q[..., :3], axis=-1, keepdims=True); a = 2 * np.arctan2(s, q[..., 3:])
    return np.where(s > 1e-8, q[..., :3] / np.maximum(s, 1e-8) * a, 0)
def qexp(v):
    a = np.linalg.norm(v, axis=-1, keepdims=True); k = np.where(a > 1e-8, np.sin(a / 2) / np.maximum(a, 1e-8), .5)
    return np.concatenate([v * k, np.cos(a / 2)], -1)
def yawof(q):
    f = qr(q, np.array([0, 0, 1.])); return np.arctan2(f[..., 0], f[..., 2])
def turn(w, pos, yaw):
    """turn a whole clip about the vertical by yaw (an array over time, or one number)"""
    y = ax('y', np.broadcast_to(yaw, (len(pos),))); return {n: qm(y, w[n]) for n in w}, qr(y, pos)
def seams(w, pos, a, b):
    """cut [a,b) and spread the mismatch between its ends over the whole loop"""
    n = b - a; u = (np.arange(n) / n)[:, None]; L = local(w); out = {}
    for k in BN:
        q = L[k][a:b + 1]; d = qlog(qm(qi(q[-1]), q[0])); out[k] = qm(q[:-1], qexp(d[None] * u))
    p = pos[a:b + 1]; return out, p[:-1] + (p[0] - p[-1]) * u
def world(L):
    w = {}
    for n in BN: w[n] = L[n] if P[n] is None else qm(w[P[n]], L[n])
    return w
def resample(L, pos, fps, out=30, loop=False):
    n = len(pos); m = max(2, int(round(n / fps * out))); t = np.arange(m) * n / m if loop else np.linspace(0, n - 1, m)
    i = np.floor(t).astype(int); f = (t - i)[:, None]; j = (i + 1) % n if loop else np.minimum(i + 1, n - 1); R = {}
    for k in BN:
        a, b = L[k][i], L[k][j]; b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b); q = a * (1 - f) + b * f; R[k] = q / np.linalg.norm(q, axis=-1, keepdims=True)
    return R, pos[i] * (1 - f) + pos[j] * f
def contacts(X, vel, fps, loop, fast=0):
    """is the ball of the foot standing still on the ground? vel = how fast the ground goes by (x,z)"""
    C = {}
    for s in 'LR':
        p = X['toe' + s]; g = p.copy(); t = np.arange(len(p))[:, None] / fps; g[:, [0, 2]] += np.array(vel)[None] * t
        q = np.concatenate([g[-1:] - np.array([[vel[0], 0, vel[1]]]) * len(p) / fps, g, g[:1] + np.array([[vel[0], 0, vel[1]]]) * len(p) / fps]) if loop else np.concatenate([g[:1], g, g[-1:]])
        v = np.linalg.norm((q[2:] - q[:-2]) * fps / 2, axis=1); lo = np.percentile(p[:, 1], 3)
        c = (v < max(.45, .24 * np.hypot(*vel)) + 1.1 * (not loop) * (p[:, 1] < lo + .02) * fast) & (p[:, 1] < lo + .045); k = np.arange(-2, 3)
        C[s] = np.array([np.sum(c[(i + k) % len(c)] if loop else c[np.clip(i + k, 0, len(c) - 1)]) >= 3 for i in range(len(c))])
    return C
def slip(X, fps):
    """for walking on the spot: the ground goes by as fast as the lowest foot goes back"""
    V = []
    for s in 'LR':
        p = X['toe' + s]; v = np.gradient(p, axis=0) * fps; lo = np.percentile(p[:, 1], 3); k = p[:, 1] < lo + .012; V.append(-v[k][:, [0, 2]])
    return np.median(np.concatenate(V), 0)
def onground(L, pos):
    """put the lowest sole of the clip on the floor"""
    X = fk(world(L), pos); lo = np.percentile(np.minimum(X['toeL'][:, 1], X['toeR'][:, 1]), 4); pos = pos.copy(); pos[:, 1] += H['toeL'][1] - lo; return pos

def still(name, a=0, b=None, loop=False, tags=None, src=None, face=0, cut=None, fps=30):
    """a clip that stays on one spot. a, b in 60ths of a second. cut: [(from, to)] ranges to leave out"""
    s = src or m2m(name); w, p = retarget(s); b = b or len(p) - 1; keep = np.arange(a, b + 1)
    for f, t in cut or []: keep = keep[(keep <= f) | (keep >= t)]
    w = {n: w[n][keep] for n in w}; p = p[keep]
    if face is not None:
        y = yawof(w['hips'][0]) * 0 - face; w, p = turn(w, p, y)
    o = (p.mean(0) if loop else p[0]) * [1, 0, 1]
    fx = fk(w, p); mid = (fx['footL'][0] + fx['footR'][0]) / 2 * [1, 0, 1] if not loop else o; p = p - mid
    if loop: L, p = seams(w, p, 0, len(p) - 1)
    else: L = local(w)
    L, p = resample(L, p, s.fps, fps, loop); p = onground(L, p); X = fk(world(L), p)
    v = [0, 0]; at = lambda t: float(np.sum(keep < t)) * fps / s.fps  # where a source frame ended up
    return dict(L=L, p=p, loop=loop, v=v, fps=fps, C=contacts(X, v, fps, loop), tags={k: (round(at(t), 2) if k not in ('rate',) else t) for k, t in (tags or {}).items()})
def stride(name, speed=None):
    """a walk or run on the spot from Mesh2Motion: one stride, looped. speed: say it when the feet slide in the source"""
    s = m2m(name); w, p = retarget(s); L, p = seams(w, p, 0, len(p) - 1); L, p = resample(L, p, s.fps, 30, True); p = onground(L, p); X = fk(world(L), p)
    v = slip(X, 30); C = contacts(X, v, 30, True)
    if speed: v = (0, speed); C = {k: X['toe' + k][:, 1] < X['toe' + k][:, 1].min() + .03 for k in 'LR'}
    return begin(dict(L=L, p=p, loop=True, v=[0, float(v[1])], C=C, tags={}))

def strikes(c):
    """frames where a foot lands, and how long it stays, as (start, length), in order round the loop"""
    n = len(c); st = [i for i in range(n) if c[i] and not c[i - 1]]; out = []
    for i in st:
        k = 0
        while c[(i + k) % n] and k < n: k += 1
        if k >= 2: out.append((i, k))
    return out
def pack(CL, out=WT + '/game/data/moves'):
    B = []; J = dict(bones=BN, fps=30, rest=[[round(float(v), 5) for v in H[n]] for n in BN], parent=[BN.index(P[n]) if P[n] else -1 for n in BN], clips={}); o = 0
    for n, c in CL.items():
        F = len(c['p']); a = np.zeros((F, 21 * 3 + 4), np.int16)
        for i, k in enumerate(BN):
            q = c['L'][k]; q = np.where(q[:, 3:] < 0, -q, q); a[:, i * 3:i * 3 + 3] = np.round(q[:, :3] * 32767)
        a[:, 63:66] = np.round((c['p'] - [0, 0, 0]) * 10000); a[:, 66] = c['C']['L'] + 2 * c['C']['R']; B.append(a)
        J['clips'][n] = {k: v for k, v in dict(o=o, n=F, fps=c.get('fps', 30), loop=int(c['loop']), v=[round(x, 3) for x in c['v']], L=strikes(c['C']['L']) if c['loop'] and any(c['v']) else None, R=strikes(c['C']['R']) if c['loop'] and any(c['v']) else None, **c['tags']).items() if v is not None}; o += F
    import base64; J['data'] = base64.b64encode(np.concatenate(B).astype('<i2').tobytes()).decode(); json.dump(J, open(out + '.json', 'w'), separators=(',', ':'))
    print(f"{len(CL)} clips, {o} frames, {os.path.getsize(out+'.json')/1024:.0f} KB")
    for n, c in J['clips'].items(): print(f"  {n:12s} {c['n']/c['fps']:5.2f} s  v {c['v']}  L {c.get('L')} R {c.get('R')}")

CUTS = None
def styled(name):
    """a 100STYLE file on our skeleton, without the T-poses at its ends"""
    global CUTS
    if CUTS is None:
        rows = [l.strip().split(',') for l in open(STY + 'Frame_Cuts.csv')]; CUTS = {r[0]: dict(zip(rows[0], r)) for r in rows[1:]}
    st, k = name.split('_'); c = CUTS[st]; s = bvh(STY + name + '.bvh', int(c[k + '_START']), int(c[k + '_STOP'])); w, p = retarget(s)
    return s, w, p
def mirror(L, p):
    M = lambda n: n[:-1] + {'L': 'R', 'R': 'L'}[n[-1]] if n[-1] in 'LR' else n
    return {n: L[M(n)] * [1, -1, -1, 1] for n in BN}, p * [-1, 1, 1]
def loop(name, strides=3, way='F', least=0, show=False):
    """the best few strides of a recorded walk or run: straight, steady, and ending as they began"""
    s, w, p = styled(name); fps = 60; hz = smoothg(p[:, [0, 2]], 22); v = np.gradient(hz, axis=0) * fps; sp = np.linalg.norm(v, axis=1); X = fk(w, p)
    fast = min(1, max(0, np.percentile(sp, 80) - .9)); C = contacts(X, (0, 0), fps, False, fast); L = local(w)
    hit = [i for i in range(1, len(p)) if C['L'][i] and not C['L'][i - 1] and C['L'][i:i + 4].all()]
    body = np.stack([L[n] for n in BN], 1); face = np.unwrap(yawof(smoothq(w['hips'], 22))); go = np.unwrap(np.arctan2(v[:, 0], v[:, 1])); best = None; top = np.percentile(sp, 88)
    for q in range(len(hit) - strides):
        a, b = hit[q], hit[q + strides]; seg = slice(a, b + 1)
        if b - a > 60 * 2.2 * strides or sp[seg].min() < .5 * top or sp[seg].mean() < least: continue
        rel = np.degrees(np.angle(np.exp(1j * (go[seg] - face[seg])))).mean()
        if way == 'F' and abs(rel) > 35 or way == 'B' and abs(rel) < 140 or way == 'S' and not 55 < abs(rel) < 125: continue
        gap = 2 * np.degrees(np.arccos(np.clip(np.abs((body[a] * body[b]).sum(-1)), 0, 1))).sum() / 21
        bend = np.degrees(np.ptp(go[seg])); cost = gap * 1.2 + bend * .12 + sp[seg].std() / sp[seg].mean() * 40 - sp[seg].mean() / top * 25 + 6 * np.std(np.diff(hit[q:q + strides + 1])) / 10
        if best is None or cost < best[0]: best = (cost, a, b, gap, bend, sp[seg].mean(), rel)
    c, a, b, gap, bend, vv, rel = best
    if show: print(f'   {name}: frames {a}-{b}, ends differ {gap:.1f} deg, path bends {bend:.0f}, {vv:.2f} m/s, way {rel:.0f}')
    # The room was small, so people walked in curves. Unroll the path: each frame is turned to face straight ahead and measured from the smoothed path
    seg = slice(a, b + 1); n = b - a; q = go if way == 'F' else face; q = smoothg(q[:, None], 14)[:, 0][seg]; path = smoothg(p[:, [0, 2]], 20)[seg]
    P_ = p[seg].copy(); P_[:, 0] -= path[:, 0]; P_[:, 2] -= path[:, 1]; W, P_ = turn({k: w[k][seg] for k in w}, P_, -q)
    vel = qr(ax('y', -q), np.stack([v[seg][:, 0], 0 * q, v[seg][:, 1]], 1)).mean(0); C = {k: C[k][seg][:-1] for k in C}
    L, P_ = seams(W, P_, 0, n); P_[:, [0, 2]] -= P_[:, [0, 2]].mean(0); L, P_ = resample(L, P_, fps, 30, True); m = len(P_); C = {k: C[k][np.minimum((np.arange(m) * n / m).round().astype(int), n - 1)] for k in C}
    vv = [float(vel[0]), float(vel[2])]; name = None
    if way == 'S' and vv[0] < 0: L, P_ = mirror(L, P_); vv[0] *= -1; C = dict(L=C['R'], R=C['L'])
    return begin(dict(L=L, p=onground(L, P_), loop=True, v=vv, C=C, tags={}))
def armfrom(c, d, side):
    """one arm of c taken from clip d of the same length"""
    n = min(len(c['p']), len(d['p'])); return {**c, 'L': {k: (d if k in [b + side for b in ('clav', 'arm', 'fore', 'hand')] else c)['L'][k][:n] for k in BN}, 'p': c['p'][:n], 'C': {k: v[:n] for k, v in c['C'].items()}}
def flipped(c):
    L, p = mirror(c['L'], c['p']); return {**c, 'L': L, 'p': p, 'C': dict(L=c['C']['R'], R=c['C']['L'])}
def begin(c):
    """start a loop on a left foot landing"""
    st = strikes(c['C']['L'])
    if not st: return c
    k = st[0][0]; r = lambda x: np.roll(x, -k, 0); return {**c, 'L': {n: r(q) for n, q in c['L'].items()}, 'p': r(c['p']), 'C': {n: r(q) for n, q in c['C'].items()}}
def smoothq(q, s):
    q = q.copy()
    for i in range(1, len(q)):
        if q[i] @ q[i - 1] < 0: q[i] *= -1
    q = smoothg(q, s); return q / np.linalg.norm(q, axis=1, keepdims=True)
def stand(name, sec=9, show=False, calm=.1):
    """the best stretch of standing about: feet still, ends alike"""
    s, w, p = styled(name); v = np.linalg.norm(np.gradient(smoothg(p[:, [0, 2]], 12), axis=0), axis=1) * 60; X = fk(w, p); L = local(w); body = np.stack([L[n] for n in BN], 1); n = int(sec * 60); best = None
    f = sum(np.linalg.norm(np.gradient(smoothg(X['toe' + k][:, [0, 2]], 4), axis=0), axis=1) * 60 for k in 'LR')
    while best is None:
        for a in range(0, len(p) - n, 6):
            if v[a:a + n].max() > calm: continue
            gap = 2 * np.degrees(np.arccos(np.clip(np.abs((body[a] * body[a + n - 1]).sum(-1)), 0, 1))).sum() / 21; c = gap + f[a:a + n].mean() * 20
            if best is None or c < best[0]: best = (c, a, gap)
        if best is None: n = int(n * .85)
    c, a, gap = best
    if show: print(f'   {name}: frames {a}-{a + n} of {len(p)}, {n / 60:.1f} s, ends differ {gap:.1f} deg')
    seg = slice(a, a + n); W = {k: w[k][seg] for k in w}; P_ = p[seg]; W, P_ = turn(W, P_, -np.median(yawof(W['chest'])));
    x = fk(W, P_); P_ = P_ - (x['footL'].mean(0) + x['footR'].mean(0)) / 2 * [1, 0, 1]
    L, P_ = seams(W, P_, 0, n - 1); L, P_ = resample(L, P_, 60, 30, True); P_ = onground(L, P_); X = fk(world(L), P_)
    return dict(L=L, p=P_, loop=True, v=[0, 0], C=dict(L=np.ones(len(P_), bool), R=np.ones(len(P_), bool)), tags={})

# ---- which clips the game uses. Frame numbers are 60ths of a second in the source ----
def build():
    C = {}
    # throws: w0 = start of the wind-up, hold = furthest back, out = the ball leaves, thru = arm has stopped, end
    C['throw_you'] = still('grenade-throw', 20, 104, fps=60, tags=dict(hold=46, out=56, thru=68, end=100))
    C['throw_teo'] = still('overhandthrow', 0, 77, fps=60, tags=dict(hold=15, out=21, thru=30, end=76), cut=[(30, 54)])
    C['throw_juno'] = still('throw-ball', 5, 62, fps=60, tags=dict(hold=22, out=36, thru=48, end=60))
    # in the air
    C['leap'] = still('jump-running', 0, 73); C['hop'] = still('jump-start', 10, 80)
    # cheers, sulks, habits
    C['w_fist'] = still('victory-fist-pump', 45, 140); C['w_jump'] = still('victory', 8, 100); C['w_one'] = still('cheer-one-arms', loop=True); C['w_two'] = still('cheer-two-arms', loop=True)
    C['w_dab'] = still('dab', 12, 104); C['w_groove'] = still('dance-arm-pump', loop=True); C['w_dance'] = still('dance-simple', loop=True); C['w_clap'] = still('clapping', loop=True)
    C['l_no'] = still('reject', 14, 165); C['l_head'] = still('confused', 8, 140); C['l_arms'] = still('angry', loop=True)
    C['f_shake'] = still('idle-shakeoff', 0, 146); C['f_scratch'] = still('confused', 8, 150); C['f_wave'] = still('greeting', 20, 280); C['f_fold'] = still('idle-foldarms', 0, 146)
    # walks and runs, slow to fast. 100STYLE's were recorded; it stops at a jog, so full runs are Mesh2Motion's
    C['walk_you'] = loop('Neutral_FW'); C['walk_juno'] = loop('Strutting_FW'); C['walk_teo'] = loop('Elated_FW'); C['walk_guard'] = loop('ArmsBehindBack_FW')
    C['brisk'] = loop('Rushed_FW', 2); C['jog'] = loop('Neutral_FR'); C['jog_teo'] = loop('Elated_FR', 2)
    C['run_you'] = stride('sprint'); C['run_juno'] = stride('run-female', 4.9); C['run_teo'] = stride('jog')
    C['side_walk'] = loop('Neutral_SW', 2, 'S'); C['side_run'] = loop('Neutral_SR', 3, 'S'); C['back_walk'] = loop('Neutral_BW', 2, 'B'); C['back_run'] = loop('Neutral_BR', 3, 'B')
    # standing about
    C['idle_you'] = stand('Neutral_ID', 10); C['idle_you2'] = armfrom(stand('HandsInPockets_ID', 9), stand('Neutral_ID', 9), 'R'); C['idle_juno'] = stand('Strutting_ID', 9); C['idle_teo'] = stand('Elated_ID', 7); C['idle_teo2'] = stand('BouncyLeft_ID', 4); C['idle_guard'] = stand('ArmsBehindBack_ID', 9)
    C['idle_juno2'] = flipped(still('idle-listening', loop=True)); C['sulk'] = stand('Depressed_ID', 7)
    return C
CLIPS = build
if __name__ == '__main__':
    if len(sys.argv) > 1:
        kind, out, view, *names = sys.argv[1:]; rows = []; CL = build() if kind == 'look' else None
        for a in names:
            n, *r = a.split(':')
            if CL: X = fk(world(CL[n]['L']), CL[n]['p'])
            else: s = m2m(n); X = fk(*retarget(s))
            F = len(X['hips']); rows.append((f'{n} F{F}', X, np.linspace(int(r[0]) if r else 0, int(r[1]) if len(r) > 1 else F - 1, 16).astype(int)))
        sheet(rows, out, view=view)
    else: pack(build())
