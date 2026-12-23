# Draws the hillside ground of Valparaiso: dry grass, earth and low scrub seen from above. Made here from noise, so there is no licence to keep.
#   python3 assets-src/tex-scrub.py        writes textures-src/tex/scrub_{c,n,r}.jpg. Then: python3 assets-src/bundle.py
import numpy as np, subprocess, os
N=1024; rng=np.random.default_rng(5); out=os.path.join(os.path.dirname(__file__),'..','textures-src','tex')
def noise(p,o=5,k=.5):
    """tiles at the edges"""
    s=np.zeros((N,N)); a=1; t=0
    for _ in range(o):
        g=rng.random((p,p)); x=np.arange(N)*p/N; i=x.astype(int); f=x-i; f=f*f*(3-2*f); j=(i+1)%p; r=g[:,i]*(1-f)+g[:,j]*f; s+=a*(r[i]*(1-f)[:,None]+r[j]*f[:,None]); t+=a; a*=k; p*=2
        if p>N: break
    s/=t; return (s-s.min())/(s.max()-s.min())
S=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
h=noise(8,6)*.35; col=np.empty((N,N,3)); earth,dry,green=np.array([.60,.49,.36]),np.array([.70,.63,.42]),np.array([.42,.48,.26])
g=noise(6,5); col[:]=earth; col=col*(1-S(.32,.55,g))[...,None]+dry*S(.32,.55,g)[...,None]; col*=(.82+.36*noise(64,4))[...,None]
yy,xx=np.mgrid[0:N,0:N]
def blob(x,y,r,c,up):
    R=int(r*1.4)+2; ys=(np.arange(int(y)-R,int(y)+R+1))%N; xs=(np.arange(int(x)-R,int(x)+R+1))%N; b,a=np.mgrid[-R:R+1,-R:R+1]; t=np.arctan2(b,a); d=np.hypot(a,b)/(r*(1+.12*np.sin(t*2+x)+.10*np.sin(t*3+y*3)+.07*np.sin(t*7+x*5)+.16*rng.random(a.shape))); k=np.clip(1-d*d,0,1)**.5; w=np.clip((1-d)*3,0,1); ix=np.ix_(ys,xs)
    lit=.62+.62*k+.18*(rng.random(k.shape)-.5); col[ix]=col[ix]*(1-w[...,None])+np.clip(np.array(c)*lit[...,None],0,1)*w[...,None]; h[ix]=np.maximum(h[ix],h[ix]*(1-w)+(up*k+.25)*w)
for _ in range(9000): # tufts of dry grass
    blob(*rng.random(2)*N,rng.uniform(2,6),dry*rng.uniform(.72,.98),.10)
q=noise(5,3)
for _ in range(5200):
    x,y=rng.random(2)*N
    if q[int(y),int(x)]<.40: continue
    blob(x,y,rng.uniform(5,17),green*rng.uniform(.62,1.0)+np.array([.12,.07,.02])*rng.random(),rng.uniform(.3,.7))
for _ in range(160): # stones
    v=rng.uniform(.42,.58); blob(*rng.random(2)*N,rng.uniform(3,9),(v,v*.95,v*.86),.2)
def wr(a,n,k): subprocess.run(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{N}x{N}','-i','-','-vf',f'scale={n}:{n}','-q:v','4','-pix_fmt','yuvj420p',f'{out}/scrub_{k}.jpg'],input=(np.clip(a,0,1)*255+.5).astype('u1').tobytes(),check=True)
gx=(np.roll(h,-1,1)-np.roll(h,1,1))*7; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*7; l=np.sqrt(gx**2+gy**2+1); nrm=np.stack([-gx/l,gy/l,1/l],2)*.5+.5
m=col.mean(); wr(col*(.62/m),1024,'c'); wr(nrm,512,'n'); wr(np.stack([.75+.25*np.clip(h*1.6,0,1),np.full((N,N),.92),np.zeros((N,N))],2),256,'r')
