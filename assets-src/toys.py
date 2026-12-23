# Toys: things worth throwing at, ready to drop into any town. Each one draws itself and is solid. Call them from a town script:
#   from toys import *
#   P.surface('slide','the slide','metal',risk=2); slide(P,(5.4,0,9.6),yaw=math.pi)
# o is the point on the ground in the middle of the toy's front; it faces local +z turned by yaw (0 faces south, pi faces north, pi/2 east, -pi/2 west).
# surf is the name balls and calls know it by: make it with P.surface first. Parts ('slide.top') get their names here.
import math
def frame(o,yaw):
    """u to the right as the toy sees it... seen from the front it is to the left; v up; d out of the front"""
    c,s=math.cos(yaw),math.sin(yaw); return lambda u,v,d:(o[0]+u*c+d*s,o[1]+v,o[2]-u*s+d*c)
def sphere(P,c,r,cols,surf,seg=18,rings=10,tex='paint',swirl=.35):
    """a striped ball. cols go round it, twisted by swirl"""
    P.mute+=1; at=lambda i,j:(c[0]+r*math.sin(math.pi*j/rings)*math.cos(2*math.pi*i/seg+swirl*j),c[1]+r*math.cos(math.pi*j/rings),c[2]+r*math.sin(math.pi*j/rings)*math.sin(2*math.pi*i/seg+swirl*j))
    for i in range(seg):
        for j in range(rings):
            q=[at(i+1,j),at(i,j),at(i,j+1),at(i+1,j+1)]; q=[p for k,p in enumerate(q) if k==0 or max(abs(a-b) for a,b in zip(p,q[k-1]))>1e-6]
            if j==rings-1: q=q[:3]
            if j==0: q=[at(0,0),at(i,1),at(i+1,1)][::-1]
            m=[sum(p[k] for p in q)/len(q)-c[k] for k in range(3)]; a=[q[1][k]-q[0][k] for k in range(3)]; b=[q[2][k]-q[0][k] for k in range(3)]; n=(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
            if sum(x*y for x,y in zip(n,m))<0: q=q[::-1]
            P.poly(tex,cols[int(i*len(cols)/seg)%len(cols)],q,n=tuple(m))
    P.mute-=1; P.col.append(dict(t='ball',s=surf,c=list(c),r=r,h=[r,r,r])) # h: the shot finder needs a size to aim at
def slide(P,o,yaw=0,h=1.75,w=.62,surf='slide',tint='#e8b13a',bed='#c9d2d6'):
    """a playground slide, o at its foot. Lob a ball on the top and it comes back down to you"""
    L=frame(o,yaw); k=h/1.75; pr=[(-3.15*k,h),(-2.75*k,h-.02),(-.75*k,.42),(-.35*k,.27),(0,.24)]
    P.tag(surf+'.top','the top of the slide')
    for i,((d0,v0),(d1,v1)) in enumerate(zip(pr,pr[1:])):
        n=math.hypot(d1-d0,v1-v0); a=math.atan2(v0-v1,d1-d0); s=surf+'.top' if i==0 else surf
        P.box('chrome',bed,L(0,(v0+v1)/2-.02,(d0+d1)/2),(w,.04,n+.03),yaw,surf=s,pitch=a)
        for q in (-1,1): P.box('paint',tint,L(q*(w/2+.02),(v0+v1)/2+.05,(d0+d1)/2),(.04,.20,n+.03),yaw,surf=surf,pitch=a)
    for q in (-1,1):
        u=q*(w/2+.02); P.rod('paint',tint,L(u,0,-3.15*k-.42),L(u,h+.62,-3.15*k),.024,8); P.rod('paint',tint,L(u,h+.62,-3.15*k),L(u,h+.1,-2.62*k),.024,8); P.rod('paint',tint,L(u,0,-1.6*k),L(u,h*.55,-1.6*k),.024,8); P.rod('paint',tint,L(u,0,-.3),L(u,.24,-.3),.024,8)
    for i in range(1,6): v=h*i/6; P.rod('chrome',bed,L(-w/2,v,-3.15*k-.42*(1-v/(h+.62))),L(w/2,v,-3.15*k-.42*(1-v/(h+.62))),.016,6)
def sheets(P,a,b,h=2.0,cols=(('#f4e9d0','#e4572e'),('#f4e9d0','#2a9d8f')),surf='sheet',drop=1.2,low=.0):
    """washing between two posts from a to b (ground points). Soft: a ball that hits a sheet just drops"""
    import mathutils; A,B=mathutils.Vector(a),mathutils.Vector(b); D=B-A; l=D.length; R=D/l; yaw=math.atan2(-R.z,R.x); N=mathutils.Vector((-R.z,0,R.x)); n=len(cols); g=.12; w=(l-.3-g*(n-1))/n
    for p in (A,B): P.cyl('wood','#8f8578',(p.x,p.y+(h+.12)/2,p.z),.04,h+.12,surf='pole' if 'pole' in P.surf else None,seg=8)
    P.cable(tuple(A+mathutils.Vector((0,h,0))),tuple(B+mathutils.Vector((0,h,0))),.0,.008,2)
    for i,(c0,c1) in enumerate(cols):
        u=.15+i*(w+g); m=7; y1=A.y+h-.01; y0=y1-drop
        P.mute+=1
        for j in range(m):
            p,q=A+R*(u+w*j/m),A+R*(u+w*(j+1)/m); c=c0 if j%2 else c1; z=lambda t:N*(math.sin(t*2.2)*.012)
            P.poly('matte',c,[(p.x,y0,p.z),(q.x,y0,q.z),(q.x,y1,q.z),(p.x,y1,p.z)]); P.poly('matte',c,[(q.x,y0,q.z),(p.x,y0,p.z),(p.x,y1,p.z),(q.x,y1,q.z)],shade=[.8]*4)
        P.mute-=1; M=A+R*(u+w/2); P.solid(surf,(M.x,(y0+y1)/2,M.z),(w/2,drop/2,.012),yaw)
        for t in (.08,.92): q=A+R*(u+w*t); P.box('paint','#e4b13c',(q.x,y1+.01,q.z),(.02,.08,.03),yaw)
def kiosk(P,o,yaw=0,w=2.4,d=1.5,h=2.3,surf='kiosk',inside='larder',wall='#e07a9a',trim='#f4e9d0',roof='#3f7f83',pitch=.40):
    """a snack stand, o at the middle of its front. Its tin roof slopes to the front, so a lob rolls back to you. The hatch is open: a ball that goes in is
    on the `inside` surface. Give the town a ride called that, and the ball is lost for good"""
    L=frame(o,yaw); y0,y1=1.0,1.88; j=.28; B=lambda tex,c,u,v,q,s,sf=surf,**k:P.box(tex,c,L(u,v,q),s,yaw,surf=sf,**k)
    P.tag(surf+'.roof','the roof of the snack stand'); P.tag(surf+'.counter','the counter of the snack stand','wood')
    B('corr',wall,0,y0/2,-.04,(w,y0,.08)); B('corr',wall,0,(y1+h)/2,-.04,(w,h-y1,.08))
    for q in (-1,1): B('corr',wall,q*(w/2-j/2),(y0+y1)/2,-.04,(j,y1-y0,.08)); B('corr',wall,q*(w/2-.03),h/2,-d/2-.04,(.06,h,d-.08)); B('paint',trim,q*(w/2-.02),h/2,.01,(.09,h,.05))
    B('corr',wall,0,h/2+.1,-d+.03,(w,h+.2,.06))
    B('wood','#c98f52',0,y0+.02,.10,(w-.2,.05,.44),surf+'.counter'); B('paint',trim,0,y1+.04,.02,(w-2*j+.12,.08,.06))
    for a in (.02,): # what is inside: shelf, trays, dark back
        B('wood','#8a5a3a',0,y0-.03,-d/2-.05,(w-.12,.05,d-.16),inside); B('matte','#5b2f33',0,(y0+h)/2,-d+.10,(w-.12,h-y0,.04),inside)
        for q in (-1,1): B('matte','#6b3a3c',q*(w/2-.08),(y0+h)/2,-d/2-.05,(.04,h-y0,d-.2),inside)
        B('wood','#a9714a',0,1.55,-d+.22,(w-.2,.03,.22),inside)
        for i in range(6): B('paint',['#e4572e','#f2b134','#2a9d8f'][i%3],-w/2+.35+i*(w-.7)/5,1.66,-d+.22,(.12,.19,.12),inside)
        for i in range(4): B('paint','#d99a4e',-.45+.3*i,1.03,-.30,(.2,.07,.13),inside)
    dz=d+.65; a=math.atan2(pitch,dz); top=h+.12+pitch/2
    P.box('wcorr',roof,L(0,top,-d/2+.22),(w+.24,.05,math.hypot(dz,pitch)),yaw,surf=surf+'.roof',pitch=a)
    for q in (-1,1): P.box('paint',trim,L(q*(w/2+.12),top+.05,-d/2+.22),(.05,.16,math.hypot(dz,pitch)),yaw,surf=surf,pitch=a)
    B('paint',trim,0,top+pitch/2+.12,-d/2+.22-dz/2,(w+.29,.30,.05))
    n=10
    for i in range(n): B('matte',trim if i%2 else roof,-w/2-.12+(w+.24)*(i+.5)/n,top-pitch/2-.10,-d/2+.22+dz/2+.01,((w+.24)/n,.17,.015),surf+'.roof')
def telescope(P,o,yaw=0,surf='scope',tint='#2f6f8f'):
    """a coin telescope, the kind at every viewpoint. A small hard thing to hit"""
    L=frame(o,yaw); P.tag(surf+'.lens','the glass of the telescope','glass'); P.cyl('metal','#55606a',L(0,.03,0),.17,.06,surf,16); P.cyl('metal','#55606a',L(0,.60,0),.05,1.08,surf,12); P.box('paint','#e4572e',L(0,1.05,.02),(.20,.24,.17),yaw,surf=surf); P.box('chrome','#d8dde0',L(0,1.08,.108),(.05,.09,.012),yaw,surf=surf)
    P.rod('paint',tint,L(0,1.27,-.26),L(0,1.36,.24),.095,14,surf); P.rod('chrome','#c9d2d6',L(0,1.355,.22),L(0,1.372,.30),.115,14,surf+'.lens'); P.rod('glass','#7fc3d8',L(0,1.372,.297),L(0,1.373,.304),.09,14,surf+'.lens'); P.rod('matte','#22252a',L(0,1.27,-.26),L(0,1.25,-.36),.055,12,surf)
def bellframe(P,o,yaw=0,h=2.25,surf='shipbell',tint='#2f4858'):
    """a ship's bell under a beam. Give surf the material 'bell' and it rings"""
    L=frame(o,yaw)
    for q in (-1,1): P.rod('paint',tint,L(q*.42,0,0),L(q*.42,h,0),.035,8)
    P.box('wood','#8a5a3a',L(0,h+.03,0),(1.1,.09,.12),yaw); P.rod('metal','#55606a',L(0,h,0),L(0,h-.12,0),.018,6)
    for v0,v1,r0,r1 in ((h-.19,h-.12,.15,.08),(h-.36,h-.19,.17,.15),(h-.46,h-.36,.235,.17)): P.cyl('chrome','#e0b04a',L(0,(v0+v1)/2,0),r0,v1-v0,surf,18,r2=r1)
    P.rod('metal','#4a3a22',L(0,h-.44,0),L(0,h-.54,0),.03,8); P.rod('plastic','#f4e9d0',L(0,h-.54,0),L(0,h-.80,0),.012,6)
def barrel(P,o,r=.30,h=.86,surf='barrel',tint='#2a6f97',band='#f4e9d0',seg=20):
    """an open drum. t='cup', so it can be called as 'land it in the barrel'"""
    x,y,z=o; P.mute+=1; at=lambda i,q:(x+q*math.cos(2*math.pi*i/seg),z+q*math.sin(2*math.pi*i/seg))
    for i in range(seg):
        a,b=at(i,r),at(i+1,r); c,d=at(i,r-.018),at(i+1,r-.018)
        for v0,v1,t in ((0,.27,tint),(.27,.33,band),(.33,.56,tint),(.56,.62,band),(.62,1,tint)): P.poly('rust' if t==tint else 'paint',t,[(b[0],y+h*v0,b[1]),(a[0],y+h*v0,a[1]),(a[0],y+h*v1,a[1]),(b[0],y+h*v1,b[1])])
        P.poly('rust','#6b7a80',[(c[0],y+.05,c[1]),(d[0],y+.05,d[1]),(d[0],y+h,d[1]),(c[0],y+h,c[1])],shade=[.5,.5,1,1]); P.poly('paint',band,[(b[0],y+h,b[1]),(a[0],y+h,a[1]),(c[0],y+h,c[1]),(d[0],y+h,d[1])],n=(0,1,0)); P.poly('matte','#2b2723',[(d[0],y+.05,d[1]),(c[0],y+.05,c[1]),(x,y+.05,z)],n=(0,1,0))
    P.mute-=1; P.col.append(dict(t='cup',s=surf,c=[x,y+h/2,z],r=r,h=h/2))
def gas(P,o,n=3,yaw=0,surf='gas',cols=('#e4572e','#f2b134','#8d979b','#2a9d8f')):
    """a row of gas bottles. Round and hard: the ball leaves sideways"""
    L=frame(o,yaw)
    for i in range(n):
        c=L((i-(n-1)/2)*.36,0,(i%2)*.10); t=cols[i%len(cols)]; k=1.25 if i%3==1 else 1
        P.cyl('paint',t,(c[0],c[1]+.36*k,c[2]),.16,.62*k,surf,16); P.cyl('paint',t,(c[0],c[1]+.71*k,c[2]),.16,.10*k,surf,16,r2=.07); P.cyl('metal','#55606a',(c[0],c[1]+.80*k,c[2]),.085,.09,surf,12); P.cyl('metal','#4a4f54',(c[0],c[1]+.03,c[2]),.13,.06,surf,14)
def palm(P,o,h=4.2,surf='palm',fronds=13,seed=1,pot=True):
    """a palm in a tiled planter. The leaves are soft and high"""
    import random; r=random.Random(seed); x,y,z=o; P.tag(surf+'.leaves','the palm leaves','cloth'); P.tag(surf+'.trunk','the palm trunk','wood')
    if pot:
        for i,(q,t) in enumerate(((.62,'#f4e9d0'),(.60,'#2a9d8f'),(.62,'#e4572e'))): P.cyl('paint',t,(x,y+.075+i*.15,z),q,.15,surf,16)
        P.cyl('matte','#4a3a2c',(x,y+.455,z),.52,.02,surf,16)
    px,pz=x,z; n=9; y0=y+(.4 if pot else 0)
    for i in range(n):
        a,b=i/n,(i+1)/n; q=(x+.35*a*a,y0+h*a,z); e=(x+.35*b*b,y0+h*b,z); P.rod('wood','#a08a6c' if i%2 else '#8a745a',q,e,.115-.03*a,9,surf+'.trunk')
    top=(x+.35,y0+h,z); P.rod('wood','#7a8a4a',top,(top[0],top[1]+.2,top[2]),.12,9,surf+'.leaves')
    for i in range(fronds):
        t=2*math.pi*i/fronds+r.uniform(-.15,.15); up=r.uniform(.35,.95); l=r.uniform(1.25,1.6); c=['#5f7a3c','#6d8a44','#4f6a36'][i%3]; pts=[]
        for k in range(6): s=k/5; pts.append((top[0]+math.cos(t)*l*s,top[1]+.15+up*s*1.1-1.45*s*s,top[2]+math.sin(t)*l*s))
        for k in range(5):
            w0,w1=.30*math.sin(math.pi*(.12+.80*k/5)),.30*math.sin(math.pi*(.12+.80*(k+1)/5)); p,q=pts[k],pts[k+1]; sx,sz=-math.sin(t),math.cos(t)
            for e in (1,-1):
                a=[p,q,(q[0]+sx*w1*e,q[1]-w1*.45,q[2]+sz*w1*e),(p[0]+sx*w0*e,p[1]-w0*.45,p[2]+sz*w0*e)]; keep=P.of; P.of=surf+'.leaves'; P.poly('leaf',c,a,shade=[.8,.8,1.1,1.1]); P.of=keep # leaf is drawn on both sides
def bunting(P,a,b,sag=.5,n=14,cols=('#e4572e','#f2b134','#2a9d8f','#e07a9a','#f4e9d0')):
    """little flags on a string"""
    P.cable(a,b,sag,.006); k=[b[i]-a[i] for i in range(3)]; l=math.hypot(k[0],k[2]); ux,uz=k[0]/l,k[2]/l
    for i in range(n):
        t=(i+.5)/n; y=a[1]+k[1]*t-sag*4*t*(1-t); x,z=a[0]+k[0]*t,a[2]+k[2]*t; w=.085; q=[(x-ux*w,y,z-uz*w),(x+ux*w,y,z+uz*w),(x,y-.22,z)]; c=cols[i%len(cols)]; P.poly('matte',c,q); P.mute+=1; P.poly('matte',c,q[::-1]); P.mute-=1
def stripe(P,pts,w,tint,y=.004,tex='paint'):
    """a painted line on the ground through pts [(x,z),...]"""
    for (a,b),(c,d) in zip(pts,pts[1:]):
        l=math.hypot(c-a,d-b) or 1; nx,nz=-(d-b)/l*w/2,(c-a)/l*w/2; P.poly(tex,tint,[(a+nx,y,b+nz),(c+nx,y,d+nz),(c-nx,y,d-nz),(a-nx,y,b-nz)],n=(0,1,0))
def disc(P,c,r,tint,seg=20,tex='paint',r0=0,y=.004,a0=0,a1=2*math.pi):
    """a painted disc, ring (r0) or slice (a0..a1) on the ground"""
    for i in range(seg):
        s,t=a0+(a1-a0)*i/seg,a0+(a1-a0)*(i+1)/seg; f=lambda a,q:(c[0]+q*math.cos(a),y,c[1]+q*math.sin(a)); q=[f(t,r),f(s,r),f(s,r0),f(t,r0)] if r0 else [f(t,r),f(s,r),(c[0],y,c[1])]; P.poly(tex,tint,q,n=(0,1,0))
def pot(P,o,s=1,surf='plant',tint='#c96f5a',seed=0,flowers='#d6417f'):
    """a pot plant for 40 triangles (the 'plant' prop costs 5000 and eats the lightmap)"""
    import random; r=random.Random(seed+o[0]*7+o[2]); x,y,z=o; P.cyl('paint',tint,(x,y+.14*s,z),.13*s,.28*s,surf,10,r2=.17*s); P.solidcyl(surf,(x,y+.42*s,z),.17*s,.16*s)
    for i in range(11):
        a=i*2.4; l=r.uniform(.16,.30)*s; h=y+r.uniform(.30,.62)*s; c=flowers if i%4==3 else ['#5f7a3c','#6d8a44','#4f6a36'][i%3]; ux,uz=math.cos(a),math.sin(a); w=.055*s; P.mute+=1
        P.poly('leaf',c,[(x+ux*.03,y+.26*s,z+uz*.03),(x+ux*l*.6-uz*w,h-.02,z+uz*l*.6+ux*w),(x+ux*l,h+.05*s,z+uz*l),(x+ux*l*.6+uz*w,h-.02,z+uz*l*.6-ux*w)]); P.mute-=1
def crate(P,o,yaw=0,s=1,surf='crate',tint='#c39a63'):
    """an open wooden box for 100 triangles, and a ball can sit in it"""
    L=frame(o,yaw); w,d,h=.62*s,.42*s,.40*s; B=lambda u,v,q,z:P.box('wood',tint,L(u,v,q),z,yaw,surf=surf)
    B(0,.015,0,(w,.03,d))
    for v in (.28,.76):
        for q in (-1,1): B(0,h*v,q*(d/2-.01),(w,h*.36,.02)); B(q*(w/2-.01),h*v,0,(.02,h*.36,d-.04))
