"""Tailors the shirts and trousers as clean quad shells. They are not draped here: the game drapes them live (game/js/cloth.js).
usage: python3 assets-src/garments.py   -> game/data/garments.json, and strips the old baked garments from the crew files"""
import json,base64,sys,numpy as np
np.seterr(all='ignore'); C=.030
def cap(q,a,b,ra,rb,ys=1.0):
    a,b=np.array(a,float),np.array(b,float); s=np.array([1,1/ys,1]); q=q*s; a=a*s; b=b*s; ba=b-a; t=np.clip((q-a)@ba/(ba@ba),0,1); return np.linalg.norm(q-a-t[...,None]*ba,axis=-1)-(ra+(rb-ra)*t)
def smin(a,b,k): h=np.clip(k-np.abs(a-b),0,None)/k; return np.minimum(a,b)-h*h*k*.25
def field(prims,k):
    def f(q):
        D=None
        for p in prims: d=cap(q,*p); D=d if D is None else smin(D,d,k)
        return D
    return f
def nets(f,lo,hi,c=C):
    lo=np.round(np.array(lo)/c)*c; n=np.ceil((np.array(hi)-lo)/c).astype(int)+1; g=np.stack(np.meshgrid(*[lo[i]+c*np.arange(n[i]) for i in range(3)],indexing='ij'),-1); D=f(g); S=D<0
    cs=[D[i:n[0]-1+i,j:n[1]-1+j,l:n[2]-1+l] for i in(0,1) for j in(0,1) for l in(0,1)]; off=np.array([(i,j,l) for i in(0,1) for j in(0,1) for l in(0,1)],float); acc=np.zeros(cs[0].shape+(3,)); cnt=np.zeros(cs[0].shape)
    for a in range(8):
        for b in range(a+1,8):
            if np.abs(off[a]-off[b]).sum()!=1: continue
            x=(cs[a]<0)!=(cs[b]<0); t=np.where(x,cs[a]/np.where(x,cs[a]-cs[b],1),0); acc+=(off[a]+(off[b]-off[a])*t[...,None])*x[...,None]; cnt+=x
    act=cnt>0; idx=np.full(act.shape,-1); idx[act]=np.arange(act.sum()); V=lo+(np.argwhere(act)+acc[act]/cnt[act][:,None])*c; F=[]
    for ax in range(3):
        u,v=[(1,2),(2,0),(0,1)][ax]; A=np.take(S,range(n[ax]-1),ax); B=np.take(S,range(1,n[ax]),ax); e=np.argwhere(A!=B); e=e[(e[:,u]>0)&(e[:,v]>0)&(e[:,u]<n[u]-1)&(e[:,v]<n[v]-1)]
        du=np.zeros(3,int);du[u]=1;dv=np.zeros(3,int);dv[v]=1; q=np.stack([idx[tuple((e-w).T)] for w in(du*0,du,du+dv,dv)],1); fl=A[tuple(e.T)]; q[~fl]=q[~fl][:,::-1]; F.append(q)
    F=np.concatenate(F); return V,F[(F>=0).all(1)]
def grad(f,p,h=1e-3):
    g=np.stack([f(p+np.eye(3)[i]*h)-f(p-np.eye(3)[i]*h) for i in range(3)],1)/(2*h); return g
def edges(F):
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,3]],F[:,[3,0]]]); s=np.sort(e,1); u,c=np.unique(s,axis=0,return_counts=True); return u,c
def tailor(f,lo,hi,cuts,relax=30,cell=C):
    """mesh the shell, open it at each cut plane with a clean straight edge, then even out the weave"""
    V,F=nets(f,lo,hi,cell); tag=np.zeros(len(V),int)
    for k,(co,no,sel) in enumerate(cuts):
        co=np.array(co,float); no=np.array(no,float); no/=np.linalg.norm(no); m=V[F].mean(1); out=((m-co)@no>0)&(sel(m) if sel else True); F=F[~out]
    # keep the biggest piece
    par=np.arange(len(V))
    def fd(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for q in F:
        r=fd(q[0])
        for b in q[1:]: par[fd(b)]=r
    lab=np.array([fd(i) for i in range(len(V))]); used=np.unique(F); best=np.bincount(lab[used]).argmax(); F=F[lab[F[:,0]]==best]
    # drop dangling faces that hang on by a corner or stick out as single teeth
    for _ in range(4):
        u,c=edges(F); bd={tuple(x) for x in u[c==1]}; nb=np.array([sum(tuple(sorted((q[i],q[(i+1)%4]))) in bd for i in range(4)) for q in F]); 
        if not (nb>=3).any(): break
        F=F[nb<3]
    ids=np.unique(F); mp=np.full(len(V),-1); mp[ids]=np.arange(len(ids)); V=V[ids]; F=mp[F]; n=len(V)
    u,c=edges(F); be=u[c==1]; isb=np.zeros(n,bool); isb[be]=1; tag=np.full(n,-1)
    pl=[(np.array(co,float),np.array(no,float)/np.linalg.norm(no)) for co,no,_ in cuts]
    # each open edge belongs to the cut plane it lies nearest, decided per loop so none is shared
    bp=np.arange(n)
    def fb(a):
        while bp[a]!=a: bp[a]=bp[bp[a]]; a=bp[a]
        return a
    for a,b in be: bp[fb(a)]=fb(b)
    L=np.array([fb(i) if isb[i] else -1 for i in range(n)])
    for l in np.unique(L[L>=0]):
        m=L==l; d=[np.abs((V[m]-co)@no).mean() for co,no in pl]; tag[m]=int(np.argmin(d))
    A=np.zeros((n,n),bool) if n<6000 else None; A[u[:,0],u[:,1]]=A[u[:,1],u[:,0]]=1; B=np.zeros((n,n),bool); B[be[:,0],be[:,1]]=B[be[:,1],be[:,0]]=1; W=A/np.maximum(A.sum(1,keepdims=True),1); WB=B/np.maximum(B.sum(1,keepdims=True),1)
    for it in range(relax):
        T=np.where(isb[:,None],WB@V,W@V); V=V+(T-V)*.5
        for _ in range(2): g=grad(f,V); d=f(V); V=V-g*(d/np.maximum((g*g).sum(1),1e-6))[:,None]
        for k,(co,no) in enumerate(pl): m=tag==k; V[m]-=((V[m]-co)@no)[:,None]*no
    return V,F,tag
SH=.180; ELB=np.array((.362,.012,1.200)); mir=lambda p,s:(p[0]*s,p[1],p[2])
def tee(wide=1.0,hem=.80,slv=.62,neck=1.476,depth=.73):
    S=np.array((SH-.015,.008,1.379)); d=(ELB-S)/np.linalg.norm(ELB-S); far=S+(ELB-S)*slv*1.15
    torso=[((0,.0075,hem-.10),(0,.0095,1.28),.218*wide,.192*wide,depth),((-.092*wide,.008,1.340),(.092*wide,.008,1.335),.106,.106),((0,.010,1.41),(0,.000,1.62),.074,.066)]; arms=[]
    for s in(1,-1): arms+=[(mir((.055,.010,1.425),s),mir((SH,.008,1.374),s),.060,.066),(mir(S,s),mir(S+(ELB-S)*min(1.5,slv+.6),s),.076,.080)]
    f=field(torso+arms,.036); ft=field(torso,.055)
    cuts=[((0,0,hem),(0,0,-1),None),((0,-.07,neck),(0,-.34,1),lambda c:(np.abs(c[:,0])<.13)&(c[:,2]>1.43))]+[(mir(far,s),mir(d,s),lambda c,s=s:(c[:,0]*s>.235)&(c[:,2]>1.0)&(ft(c)>.004)) for s in(1,-1)]
    V,F,tag=tailor(f,(-.52,-.30,hem-.15),(.52,.30,1.62),cuts); a=np.clip((ft(V)+.004)/.050,0,1); a=a*a*(3-2*a)
    # a whole cuff belongs to its arm, inside edge included: measure along the cloth from the cuff, so the armpit is where it hands over
    u,_=edges(F); L=np.linalg.norm(V[u[:,0]]-V[u[:,1]],axis=1); D=np.where(tag>=2,0.,9.)
    for _ in range(30): np.minimum.at(D,u[:,0],D[u[:,1]]+L); np.minimum.at(D,u[:,1],D[u[:,0]]+L)
    t=np.clip((D-.045)/.085,0,1); a=np.maximum(a,1-t*t*(3-2*t))
    for _ in range(3): n=np.bincount(u.reshape(-1),minlength=len(V)); m=np.bincount(u[:,0],a[u[:,1]],len(V))+np.bincount(u[:,1],a[u[:,0]],len(V)); a=np.where(tag>=2,1,.5*a+.5*m/n)
    return V,F,tag,a,D
def pants(hem=.26,wide=.125,waist=1.04,flare=1.0,crotch=.80):
    # legs are cut well apart, then brought together, so they are always two separate tubes
    sp=lambda z:.055*np.clip((crotch+.03-z)/.07,0,1); un=lambda q:np.stack([q[...,0]-np.sign(q[...,0])*np.minimum(sp(q[...,2]),np.abs(q[...,0])),q[...,1],q[...,2]],-1)
    P=[((-.045,.010,1.02),(.045,.010,1.02),.130,.130,.98),((-.060,.010,.92),(.060,.010,.92),.134,.134,.98)]; legs=[(mir((.112,.008,.86),s),mir((.036+wide*flare,.012,hem-.10),s),.128,wide*flare,.98) for s in(1,-1)]
    top=field(P,.05); one=[field([l],.05) for l in legs]
    def f(q):
        x,z=q[...,0],q[...,2]; s=sp(z); L=np.minimum(one[0](q-np.stack([s,0*s,0*s],-1)),one[1](q+np.stack([s,0*s,0*s],-1))); wall=.012-np.abs(x)+0*s; L=np.where(z<crotch-.02,np.maximum(L,wall),L); return smin(top(q),L,.05)
    V,F,tag=tailor(f,(-.42,-.26,hem-.15),(.42,.26,waist+.16),[((0,0,hem),(0,0,-1),None),((0,0,waist),(0,0,1),None)],relax=24,cell=.034); s=sp(V[:,2]); sg=np.sign(V[:,0]); x=V[:,0]-sg*s; low=V[:,2]<crotch-.01; V[:,0]=np.where(low,sg*np.maximum(np.abs(V[:,0])-s,.004),x); return V,F,tag
def wts(names,cols):
    n=len(next(iter(cols.values()))); M=np.stack([cols.get(k,np.zeros(n)) for k in names],1); j=np.argsort(-M,1)[:,:4]; w=np.take_along_axis(M,j,1); w/=w.sum(1,keepdims=True); return j,w
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def pack(V,F,tag,J,W,**k):
    P=np.stack([V[:,0],V[:,2],-V[:,1]],1); return dict(n=len(P),p=[round(float(x),4) for x in P.reshape(-1)],q=[int(x) for x in F.reshape(-1)],b=[int(x) for x in tag],j=[int(x) for x in J.reshape(-1)],w=[round(float(x),3) for x in W.reshape(-1)],**k)
WEAR=dict(you=(dict(wide=1.07,hem=.79,slv=.655),dict(hem=.172,wide=.112)),juno=(dict(wide=1.12,hem=.765,slv=.67),dict(hem=.200,wide=.118,flare=1.02)),teo=(dict(wide=1.10,hem=.785,slv=.655),dict(hem=.40,wide=.130,flare=1.02)),guard=(dict(wide=.97,hem=.86,slv=.60),dict(hem=.085,wide=.096)))
def bag(A):
    """keep the bag itself; the strap is woven live, on top of the shirt"""
    p=A['parts'].get('bag') or A['parts'].get('bagbody')
    if not p or A['name']=='guard': return None
    B=lambda k,t:np.frombuffer(base64.b64decode(p[k]),t); E=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode(); n=p['n']; I=B('i','u4' if p['wide'] else 'u2').astype(int).reshape(-1,3); R=B('p','u2').reshape(n,-1)[:,:3]; P=R/65535*np.array(p['ext'])+np.array(p['min'])
    key={}; par=np.arange(n)
    def fd(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for i,q in enumerate(map(tuple,R)):
        if q in key: par[fd(i)]=fd(key[q])
        else: key[q]=i
    for t in I: par[fd(t[0])]=fd(t[1]); par[fd(t[1])]=fd(t[2])
    lab=np.array([fd(i) for i in range(n)]); keep=np.zeros(n,bool)
    for l in np.unique(lab):
        m=lab==l
        if P[m][:,1].max()<1.17: keep|=m
    ids=np.where(keep)[0]; mp=np.full(n,-1); mp[ids]=np.arange(len(ids)); T=mp[I[keep[I].all(1)]]; Q=P[ids]; c=(Q.min(0)+Q.max(0))/2; c[1]=Q[:,1].max(); Q=Q-c; lo=Q.min(0); ex=np.maximum(np.ptp(Q,axis=0),1e-6)
    return dict(n=len(ids),min=[float(v) for v in lo],ext=[float(v) for v in ex],p=E(np.round((Q-lo)/ex*65535).astype('u2')),nr=E(B('nr','i1').reshape(n,-1)[ids]),c=E(B('c','u1').reshape(n,-1)[ids]),i=E(T.astype('u2')),wide=False,at=[float(v) for v in c])
if __name__=='__main__':
    import os
    out={}; old=json.load(open('game/data/garments.json')) if os.path.exists('game/data/garments.json') else {}
    for who,(t,p) in WEAR.items():
        A=json.load(open(f'game/data/crew_{who}.json'))[0]; names=[b['n'] for b in A['bones']]
        V,F,tag,a,D=tee(**t); z=V[:,2]; x=V[:,0]; h1=sm(1.00,1.12,z); h2=sm(1.16,1.30,z); core=1-a; cl=.55*sm(.06,.16,np.abs(x))*sm(1.30,1.40,z); e=sm(.17,.30,np.linalg.norm(V-np.array([SH,.008,1.425])*np.stack([np.sign(x),1+0*x,1+0*x],1),axis=1))*0
        W={'hips':core*(1-h1),'spine':core*h1*(1-h2),'chest':core*h1*h2*(1-cl),'clavL':core*h1*h2*cl*(x>0),'clavR':core*h1*h2*cl*(x<=0),'armL':a*(x>0),'armR':a*(x<=0)}; J,w=wts(names,W); T=pack(V,F,tag,J,w,a=[round(float(q),2) for q in a],s=[round(float(min(q,.5)),3) for q in D])
        V,F,tag=pants(**p); z=V[:,2]; x=V[:,0]; l=1-sm(.80,.98,z); k=1-sm(.35,.67,z); lf=np.where(z<.80,(x>0)*1.,np.clip(.5+x/.10,0,1)); W={'hips':1-l,'legL':l*(1-k)*lf,'legR':l*(1-k)*(1-lf),'shinL':l*k*lf,'shinR':l*k*(1-lf)}; J,w=wts(names,W); Q=pack(V,F,tag,J,w)
        out[who]=dict(tee=T,pants=Q); bg=bag(A) or old.get(who,{}).get('bag')
        if bg: out[who]['bag']=bg; print(who,'bag',bg['n'],[round(v,2) for v in bg['at']])
        q=np.array(T['p']).reshape(-1,3)[np.array(T['q']).reshape(-1,4)]; el=np.linalg.norm(q-np.roll(q,1,1),axis=2); print(who,'tee',T['n'],'verts, edges',(el.min()*100).round(1),'to',(el.max()*100).round(1),'cm, open edges',sorted(set(T['b'])),'| pants',Q['n'],sorted(set(Q['b'])))
    json.dump(out,open('game/data/garments.json','w'),separators=(',',':'))
    # the baked shirts, trousers and bags in the character files were only patterns; the game doesn't need to download them
    for who in WEAR:
        f=f'game/data/crew_{who}.json'; d=json.load(open(f))
        for k in('tee','pants','bag'): d[0]['parts'].pop(k,None)
        json.dump(d,open(f,'w'),separators=(',',':'))
