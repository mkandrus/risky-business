"""Carries each arm on up inside the shirt sleeve, as part of the arm itself, so there is no seam to see when a cuff gapes.
usage: python3 assets-src/arms.py   (safe to run again)"""
import json,base64,numpy as np
np.seterr(all='ignore')
B=lambda s,t:np.frombuffer(base64.b64decode(s),t); E=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); NA=20
def grow(A,part):
    p=A['parts'][part]; nm=[b['n'] for b in A['bones']]; H={b['n']:b for b in A['bones']}; n=p['n']; P=(B(p['p'],'u2').reshape(n,-1)[:,:3]/65535*np.array(p['ext'])+np.array(p['min'])).astype(float); N=B(p['nr'],'i1').reshape(n,-1).copy(); C=B(p['c'],'u1').reshape(n,-1).copy(); J=B(p['j'],'u1').reshape(n,-1).copy(); W=B(p['w'],'u1').reshape(n,-1).copy(); I=B(p['i'],'u4' if p['wide'] else 'u2').astype(int).reshape(-1,3)
    if p.get('grown'): n=p['grown']; I=B(p['i0'],'u4' if p['wide'] else 'u2').astype(int).reshape(-1,3); P,N,C,J,W=[q[:n] for q in(P,N,C,J,W)]
    else: p['i0']=p['i']
    P=P.copy(); V=[P];Nn=[N];Cc=[C];Jj=[J];Ww=[W];F=[]; drop=np.zeros(len(I),bool); base=n; tucked=np.zeros(n)
    for S,sg in(('L',1),('R',-1)):
        h=np.array(H['arm'+S]['h']); e=np.array(H['arm'+S]['t']); D=e-h; L=np.linalg.norm(D); D/=L; e1=np.array([0,0,1.])-D*D[2]; e1/=np.linalg.norm(e1); e2=np.cross(D,e1)*sg
        m=(P[:,0]*sg>.24)&(P[:,1]>1.0); q=P-h; u=q[:,0]*D[0]+q[:,1]*D[1]+q[:,2]*D[2]; a1=q@e1; a2=q@e2; r=np.hypot(a1,a2); r=np.where(m,r/(1-.34*(1-sm(.215,.275,u))) if p.get('tucked') else r,r); an=np.arctan2(a2,a1); m&=(u<L+.12)
        drop|=(m[I]&(u[I]<.262)).any(1)
        # radius, forearm share and colour, measured from the arm that is really there
        us=np.concatenate([np.linspace(.03,.24,8),np.arange(.26,.341,.0133)]); ang=np.arange(NA)/NA*2*np.pi-np.pi; R=np.zeros((len(us),NA)); K=np.zeros(len(us)); col=np.zeros((len(us),C.shape[1])); jf=nm.index('fore'+S); fore=np.where(J==jf,W,0).sum(1)/255.
        full=[k for k,x in enumerate(us) if x>=.285]; ref=None
        for k in range(len(us)-1,-1,-1):
            x=us[k]
            if x>=.285:
                for t,b in enumerate(ang):
                    d=((u-x)/.012)**2+((np.angle(np.exp(1j*(an-b))))/.32)**2; w=np.exp(-d)*m; R[k,t]=(w*r).sum()/max(w.sum(),1e-9)
                ref=R[k]; w=np.exp(-((u-x)/.010)**2)*m; K[k]=(w*fore).sum()/w.sum(); col[k]=(w[:,None]*C).sum(0)/w.sum(); kc=k
            else: t=sm(.285,.10,x); R[k]=ref*(1-t)+min(ref.mean(),.050)*t*.98; K[k]=K[kc]*sm(.21,.285,x); col[k]=col[kc]
        R-=.0007*sm(.25,.27,us)[:,None]; G=np.array([[h+D*us[k]+(e1*np.cos(b)+e2*np.sin(b))*R[k,t] for t,b in enumerate(ang)] for k in range(len(us))]); du=np.gradient(G,axis=0); da=(np.roll(G,-1,1)-np.roll(G,1,1)); nr=np.cross(du,da); nr/=np.linalg.norm(nr,axis=-1,keepdims=True); rad=G-(h+D*us[:,None])[:,None]; nr*=np.sign((nr*rad).sum(-1,keepdims=True)); nr[-1]=nr[-2]
        M=len(us)*NA; V.append(G.reshape(-1,3)); q=np.zeros((M,N.shape[1]),'i1'); q[:,:3]=np.round(nr.reshape(-1,3)*127); Nn.append(q); Cc.append(np.repeat(np.round(col).astype('u1'),NA,0)); j=np.zeros((M,J.shape[1]),'u1'); j[:,0]=nm.index('arm'+S); j[:,1]=jf; w=np.zeros((M,W.shape[1]),'u1'); f=np.round(np.repeat(K,NA)*255); w[:,1]=f; w[:,0]=255-f; Jj.append(j); Ww.append(w)
        for k in range(len(us)-1):
            for t in range(NA):
                a,b,c,d=[base+k*NA+t,base+k*NA+(t+1)%NA,base+(k+1)*NA+(t+1)%NA,base+(k+1)*NA+t]; tri=[(a,b,c),(a,c,d)]; g=np.concatenate(V); x=np.cross(g[b]-g[a],g[c]-g[a])@nr[k,t]; F+=tri if x>0 else [(q[0],q[2],q[1]) for q in tri]
        # what is left of the old upper arm goes back to its true thickness
        kk=m&(u<.285); s=np.where(kk,r/np.maximum(np.hypot(a1,a2),1e-9),1)[:,None]; c0=h+D*u[:,None]; P[:]=np.where(kk[:,None],c0+(P-c0)*s,P); base+=M
    V=np.concatenate(V); lo=V.min(0); ex=np.ptp(V,axis=0); q=np.zeros((len(V),3),'u2'); q[:]=np.round((V-lo)/ex*65535); st=B(p['p'],'u2').reshape(p['n'],-1).shape[1]
    if st>3: q=np.concatenate([q,np.zeros((len(V),st-3),'u2')],1)
    keep=np.concatenate([I[~drop],np.array(F)]); p.update(n=len(V),min=lo.tolist(),ext=ex.tolist(),p=E(q),nr=E(np.concatenate(Nn)),c=E(np.concatenate(Cc)),j=E(np.concatenate(Jj)),w=E(np.concatenate(Ww)),wide=len(V)>65535,i=E(keep.astype('u4' if len(V)>65535 else 'u2')),grown=n); p['tucked0']=1; p.pop('tucked',None); print(A['name'],part,n,'->',len(V),'dropped',int(drop.sum()))
if __name__=='__main__':
    for who in('you','juno','teo','guard'):
        f=f'game/data/crew_{who}.json'; d=json.load(open(f)); grow(d[0],'limbs' if who=='juno' else 'sleeve'); json.dump(d,open(f,'w'),separators=(',',':'))
