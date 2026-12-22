# Turn an HDRI into a compact sky: rolled so its sun sits where the place wants it, cube-root encoded.
import sys, subprocess, numpy as np, json, math
def read_hdr(f):
    b=open(f,'rb').read(); i=b.index(b'\n\n')+2; j=b.index(b'\n',i); t=b[i:j].split(); h,w=int(t[1]),int(t[3]); p=j+1; out=np.empty((h,w,4),'u1'); d=np.frombuffer(b,'u1')
    for y in range(h):
        p+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(d[p]); p+=1
                if n>128: out[y,x:x+n-128,c]=d[p]; p+=1; x+=n-128
                else: out[y,x:x+n,c]=d[p:p+n]; p+=n; x+=n
    return out[...,:3].astype('f4')*np.exp2(out[...,3:].astype('f4')-136)
def sun_of(a):
    h,w,_=a.shape; l=a[:h//2].sum(2); y,x=np.unravel_index(l.argmax(),l.shape); return (x+.5)/w,(1-(y+.5)/h-.5)*math.pi
if __name__=='__main__':
    src,out,az,rng=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]) # az: game azimuth of the sun, atan2(z,x) degrees
    a=read_hdr(src); h,w,_=a.shape; u,el=sun_of(a); tu=(math.radians(az)/(2*math.pi)+.5)%1; a=np.roll(a,round((tu-u)*w),1)
    e=np.cbrt(np.clip(a/rng,0,1)); subprocess.run(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-i','-','-q:v','2','-pix_fmt','yuvj444p',out],input=(e*255+.5).astype('u1').tobytes(),check=True)
    print(json.dumps(dict(sunU=u,elev=math.degrees(el),median=float(np.median(a[:h//2])),horizon=[float(v) for v in a[h//2-20:h//2-5].mean((0,1))])))
