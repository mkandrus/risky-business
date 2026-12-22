"""Re-weights the tees so the side of the shirt belongs to the chest and only the sleeve follows the arm.
Distance is measured along the cloth from the cuff, so an armpit never bridges arm and ribs.
usage: python3 assets-src/reskin.py game/data/crew_you.json ..."""
import json,sys,warnings,base64,heapq,numpy as np
warnings.filterwarnings('ignore') # Accelerate reports phantom overflows
B64=lambda s,t:np.frombuffer(base64.b64decode(s),t)
E64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def fix(A,seam=.17,soft=.06,iters=5):
    names=[b['n'] for b in A['bones']]; ix={n:i for i,n in enumerate(names)}; nb=len(names); p=A['parts']['tee']; n=p['n']
    st=len(B64(p['p'],'u2'))//n; P=B64(p['p'],'u2').reshape(n,st)[:,:3]/65535*np.array(p['ext'])+np.array(p['min']); I=B64(p['i'],'u4' if p['wide'] else 'u2').astype(int).reshape(-1,3)
    J=B64(p['j0'] if 'j0' in p else p['j'],'u1'); W=B64(p['w0'] if 'w0' in p else p['w'],'u1'); J=J[:n*4].reshape(n,4); W=W[:n*4].reshape(n,4)/255.
    F=np.zeros((n,nb)); np.add.at(F,(np.arange(n)[:,None],J),W)
    # weld, and tie the inside of the cloth to its outside
    key=np.round(P/2e-4).astype(int); _,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1); Q=P[first]; m=len(Q); G=np.zeros((m,nb)); G[:]=F[first]
    T=inv[I]; e=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0); e=e[e[:,0]!=e[:,1]]
    cell={}; 
    for i,q in enumerate(Q): cell.setdefault(tuple((q//.008).astype(int)),[]).append(i)
    ex=[]
    for i,q in enumerate(Q):
        c=(q//.008).astype(int)
        for a in(-1,0,1):
            for b in(-1,0,1):
                for d in(-1,0,1):
                    for j in cell.get((c[0]+a,c[1]+b,c[2]+d),()):
                        if j>i and np.sum((Q[j]-q)**2)<.0058**2: ex.append((i,j))
    e=np.concatenate([e,np.array(ex).reshape(-1,2)]).astype(int); L=np.linalg.norm(Q[e[:,0]]-Q[e[:,1]],axis=1); adj=[[] for _ in range(m)]
    for (a,b),l in zip(e,L): adj[a].append((b,l)); adj[b].append((a,l))
    gates=[]; Ds=[]; out={}
    for s,S in enumerate('LR'):
        b=A['bones'][ix['arm'+S]]; h,t=np.array(b['h']),np.array(b['t']); d=(t-h)/np.linalg.norm(t-h); u=((Q-h)*d).sum(1); sg=1 if S=='L' else -1; rad=Q-h-u[:,None]*d; near=(Q[:,0]*sg>.2)&(np.linalg.norm(rad,axis=1)<.115); up=np.array([0,1,0])-d[1]*d; up/=np.linalg.norm(up); below=1-sm(-.045,.0,(rad*up).sum(1)); top=np.sort(u[near])[-12]
        D=np.full(m,9.); H=[]
        for i in np.where(near&(u>top-.015))[0]: D[i]=0; H.append((0.,i))
        while H:
            q,i=heapq.heappop(H)
            if q>D[i] or q>.7: continue
            for j,l in adj[i]:
                if q+l<D[j]: D[j]=q+l; heapq.heappush(H,(q+l,j))
        gates.append(1-below*sm(seam-soft,seam+soft,D)); Ds.append(D); out[S]=round(float(top),3)
    R=G.copy(); mask=np.zeros(m)
    # what the ribs would follow if there were no arm there: the spine bones by height
    tb=[ix['hips'],ix['spine'],ix['chest']]; hz=[A['bones'][i]['h'][1] for i in tb]; y=Q[:,1]; T3=np.zeros((m,nb)); c1=sm(hz[1]-.05,hz[1]+.05,y); c2=sm(hz[2]-.05,hz[2]+.05,y); T3[:,tb[0]]=1-c1; T3[:,tb[1]]=c1*(1-c2); T3[:,tb[2]]=c1*c2
    for s,S in enumerate('LR'):
        ids=[ix[q+S] for q in('arm','fore','hand','fing','tips','thumb')]; keep=gates[s]; lost=R[:,ids].sum(1)*(1-keep); R[:,ids]*=keep[:,None]; R+=T3*lost[:,None]; mask=np.maximum(mask,1-sm(.34,.46,Ds[s]))
    deg=np.zeros(m); np.add.at(deg,e[:,0],1); np.add.at(deg,e[:,1],1); k=(.65*mask)[:,None]
    for _ in range(iters):
        N=np.zeros_like(R); np.add.at(N,e[:,0],R[e[:,1]]); np.add.at(N,e[:,1],R[e[:,0]]); R=(1-k)*R+k*N/np.maximum(deg,1)[:,None]
    F=R[inv]; j=np.argsort(-F,1)[:,:4]; w=np.take_along_axis(F,j,1); w/=w.sum(1,keepdims=True); w=np.floor(w*255).astype(int); w[:,0]+=255-w.sum(1)
    p['j']=E64(j.astype('u1')); p['w']=E64(w.astype('u1')); return out
def tuck(A):
    """whatever is inside a shirt sleeve gets thinner there, so it can't poke through the cuff"""
    ix={b['n']:i for i,b in enumerate(A['bones'])}
    for k in('sleeve','limbs'):
        p=A['parts'].get(k)
        if not p or p.get('tucked'): continue
        n=p['n']; R=B64(p['p'],'u2').reshape(n,-1).copy(); lo,ex=np.array(p['min']),np.array(p['ext']); P=R[:,:3]/65535*ex+lo
        for S,sg in(('L',1),('R',-1)):
            b=A['bones'][ix['arm'+S]]; h,t=np.array(b['h']),np.array(b['t']); d=(t-h)/np.linalg.norm(t-h); u=((P-h)*d).sum(1); r=P-h-u[:,None]*d; q=(P[:,0]*sg>.12)&(P[:,1]>1.05)&(np.linalg.norm(r,axis=1)<.11); z=1-.34*(1-sm(.215,.275,u)); P[q]-=(r*(1-z)[:,None])[q]
        R[:,:3]=np.clip(np.round((P-lo)/ex*65535),0,65535); p['p']=E64(R); p['tucked']=1
def inseam(A,zc=.80):
    """Trousers come out of the cloth sim as one web below the crotch. Give each leg its own copy of the shared faces, so they part instead of stretching."""
    names=[b['n'] for b in A['bones']]; p=A['parts']['pants']
    if p.get('split'): return 0
    n=p['n']; swap={names.index(a+x):names.index(a+y) for a in('leg','shin','foot','toe') for x,y in('LR','RL')}; Lid=[names.index(a+'L') for a in('leg','shin','foot','toe')]; Rid=[names.index(a+'R') for a in('leg','shin','foot','toe')]
    R=B64(p['p'],'u2').reshape(n,-1); lo,ex=np.array(p['min']),np.array(p['ext']); P=R[:,:3]/65535*ex+lo; I=B64(p['i'],'u4' if p['wide'] else 'u2').astype(int).reshape(-1,3)
    J=B64(p['j'],'u1').reshape(n,-1).copy(); W=B64(p['w'],'u1').reshape(n,-1).copy(); side=np.where(P[:,0]>=0,1,-1); s=side[I]; cross=(s.min(1)!=s.max(1))&(P[I][:,:,1].min(1)<zc+.05)
    keep=[I[~cross]]; add=[]; idx={}; new=[]; tri=[]
    for t in I[cross]:
        for sg in(1,-1):
            q=[]
            for v in t:
                if side[v]==sg: q.append(v); continue
                k=(v,sg)
                if k not in idx: idx[k]=n+len(new); new.append(k)
                q.append(idx[k])
            tri.append(q)
    if not new: return 0
    v=np.array([a for a,_ in new]); sg=np.array([b for _,b in new]); y=P[v,1]; t=np.clip((zc+.05-y)/.10,0,1)
    P2=P[v].copy(); P2[:,0]*=(1-t); R2=R[v].copy(); R2[:,:3]=np.clip(np.round((P2-lo)/ex*65535),0,65535)
    J2=J[v].copy(); W2=W[v].copy()
    for i in range(len(v)):
        if t[i]<.5: continue
        bad=Rid if sg[i]>0 else Lid
        for c in range(4):
            if J2[i,c] in bad and W2[i,c]: J2[i,c]=swap[J2[i,c]]
    cat=lambda k,ty,B: E64(np.concatenate([B64(p[k],ty).reshape(n,-1),B]))
    N=B64(p['nr'],'i1').reshape(n,-1)[v]; C=B64(p['c'],'u1').reshape(n,-1)[v]; p['nr']=cat('nr','i1',N); p['c']=cat('c','u1',C); p['p']=E64(np.concatenate([R,R2])); p['j']=E64(np.concatenate([J,J2])); p['w']=E64(np.concatenate([W,W2])); T=np.concatenate([keep[0],np.array(tri)]); p['n']=n+len(new); assert p['n']<65536
    p['i']=E64(T.astype('u4' if p['wide'] else 'u2')); p['split']=1; return int(cross.sum())
def shins(A):
    """slim the part of the leg that hides inside the trousers"""
    ix={b['n']:i for i,b in enumerate(A['bones'])}; q=A['parts']['pants']; hem=q['min'][1]; p=A['parts']['limbs']
    if p.get('shins'): return
    n=p['n']; R=B64(p['p'],'u2').reshape(n,-1).copy(); lo,ex=np.array(p['min']),np.array(p['ext']); P=R[:,:3]/65535*ex+lo
    for S,sg in(('L',1),('R',-1)):
        for a in('leg','shin'):
            b=A['bones'][ix[a+S]]; h,t=np.array(b['h']),np.array(b['t']); y0,y1=max(h[1],t[1]),min(h[1],t[1]); m=(P[:,0]*sg>0)&(np.abs(P[:,0])<.24)&(P[:,1]<=y0)&(P[:,1]>y1); u=((P[:,1]-h[1])/(t[1]-h[1]))[:,None]; ax=h+u*(t-h); z=1-.32*sm(hem+.02,hem+.09,P[:,1]); P[m]=(ax+(P-ax)*z[:,None])[m]
    R[:,:3]=np.clip(np.round((P-lo)/ex*65535),0,65535); p['p']=E64(R); p['shins']=1
def strap(A):
    """lay the bag strap on the shirt and let it move with the cloth; the bag itself hangs from one point"""
    if A['name']=='guard' or 'bag' not in A['parts']: return
    p=A['parts']['bag']; g=A['parts']['tee']
    if p.get('laid'): return
    def rd(p): n=p['n']; R=B64(p['p'],'u2').reshape(n,-1); lo,ex=np.array(p['min']),np.array(p['ext']); return n,R,lo,ex,R[:,:3]/65535*ex+lo
    n,R,lo,ex,P=rd(p); tn,_,_,_,T=rd(g); TN=B64(g['nr'],'i1').reshape(tn,-1)[:,:3]/127.; TJ=B64(g['j'],'u1').reshape(tn,-1); TW=B64(g['w'],'u1').reshape(tn,-1)
    # outer cloth only
    c=T.copy(); c[:,1]=0; o=(TN*np.array([1,0,1])*c).sum(1)>-.02; oi=np.where(o)[0]; I=B64(p['i'],'u4' if p['wide'] else 'u2').astype(int).reshape(-1,3)
    par=np.arange(n)
    def fd(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    key={}
    for i,q in enumerate(np.round(P/1e-4).astype(int)):
        k=tuple(q)
        if k in key: par[fd(i)]=fd(key[k])
        else: key[k]=i
    for t in I: par[fd(t[0])]=fd(t[1]); par[fd(t[1])]=fd(t[2])
    lab=np.array([fd(i) for i in range(n)]); best=max(set(lab),key=lambda l:np.ptp(P[lab==l][:,1])); S=lab==best
    J=B64(p['j'],'u1').reshape(n,-1).copy(); W=B64(p['w'],'u1').reshape(n,-1).copy(); D=((P[:,None]-T[oi][None])**2).sum(2); nn=oi[D.argmin(1)]
    si=np.where(S)[0]; h=((P[si]-T[nn[si]])*TN[nn[si]]).sum(1); d2=((P[si][:,None]-P[si][None])**2).sum(2); w=np.exp(-d2/(2*.022**2)); H=(w@h)/w.sum(1); M=(w@TN[nn[si]]); M/=np.linalg.norm(M,axis=1,keepdims=True)
    hi=P[si][:,1]>P[~S][:,1].max()+.03 if (~S).any() else np.ones(len(si),bool); P2=P.copy(); mv=(.011-H)*np.where(hi,1,.35); mv=(w@mv)/w.sum(1); P2[si]+=M*mv[:,None]
    J[si]=TJ[nn[si]]; W[si]=TW[nn[si]]; lo2=P2.min(0); ex2=np.maximum(P2.max(0)-lo2,1e-6); R2=R.copy(); R2[:,:3]=np.round((P2-lo2)/ex2*65535); p['min']=[float(x) for x in lo2]; p['ext']=[float(x) for x in ex2]
    p['p']=E64(R2); p['j']=E64(J); p['w']=E64(W); p['laid']=1; print('  strap',len(si),'of',n,'verts, floated up to',round(float(H.max()),3),'m, now moved',round(float(np.abs(mv).max()),3))
if __name__=='__main__':
    for f in sys.argv[1:]:
        t=json.load(open(f)); 
        for A in (t if isinstance(t,list) else [t]): print(f.split('/')[-1],fix(A)); tuck(A); shins(A); print('  inseam faces split',inseam(A)); strap(A)
        open(f,'w').write('[\n'+',\n'.join(json.dumps(A,separators=(',',':')) for A in t)+'\n]')
