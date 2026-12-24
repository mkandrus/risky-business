# Place kit. Works in game coordinates: x east, y up, z south. Geometry and colliders come from the same calls.
# Everything drawn is solid: give things a `surf` name if a player may call them. Whatever is left without a collider gets one in seal(),
# named after the thing it is attached to, or 'misc'. New towns get this for free as long as they are drawn with these calls.
# Exact parts ("the bulb of the lamp post"): give any piece surf='lamp.bulb' and name it with P.tag('lamp.bulb','the bulb'). facade() and awning()
# name their own windows, sills, doors, steps, shutters and edges. `bits` cuts a named part out of a scanned model. See game/js/parts.js.
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
import solids
import random, time
PH=os.environ['PH']; TEX=os.environ['TEXOUT']
TILE=dict(floor=3.2,pave=2.6,conc=3,crack=2.6,asphalt=3,plaster=3.2,damaged=2.8,corr=2.3,wcorr=2.6,shutter=2.2,cobble=2.8,roof=3.0,brick=2.4,block=2.6,wood=2.0,rust=2.4,tiles=1.6,marble=2.4,wet=3,wet2=3,chain=.085)
FLAT=dict(neon=(1,0),vault=(.9,0),metal=(.45,.85),paint=(.55,0),glass=(.08,0),plastic=(.42,0),matte=(.9,0),chrome=(.2,1),leaf=(.75,0),glow=(1,0),linen=(.9,0))
def B3(p): return (p[0],-p[2],p[1])
class Place:
    def __init__(s,name,seed=1):
        s.name=name; s.M={}; s.col=[]; s.surf={}; s.far=False; s.r=random.Random(seed); s.dyn=[]; s.more=[]; s.parts=[]; s.mute=0; s.lite=False; s.of=None; s.at={}; s.used={}; s.panes=0; s.tuck=0; s.reach=(40,40,14.5) # how far balls get: x, z, height; match `bounds` in places.js
    def mesh(s,tex):
        k=('far:' if s.far else '')+tex; return s.M.setdefault(k,dict(p=[],n=[],uv=[],c=[],f=[]))
    def surface(s,id,label,mat='stone',call=True,risk=1,at=None):
        """at: how to say where its parts are, if 'of <label>' sounds wrong"""
        s.surf[id]=dict(label=label,mat=mat,call=call,risk=risk); s.at[id]=at; return id
    def tag(s,id,label,mat=None,risk=None):
        """name an exact part, like tag('lamp.bulb','the bulb'). The game works out the risk from its size unless you give one"""
        s.surf[id]=dict(label=label,call=True,**({'mat':mat} if mat else {}),**({'risk':risk} if risk else {})); return id
    KIND=dict(sill=('a window sill','on','stone'),window=('a window','of','glass'),door=('the door','of','wood'),step=('the doorstep','of','stone'),shutter=('the shop shutter','of','slats'),edge=('the edge','of',None))
    def bit(s,surf,kind):
        """the usual parts of a house, named after it. Nothing if the house itself has no name"""
        if not surf or not s.surf.get(surf,{}).get('call') : return surf
        id=f'{surf}.{kind}'; w,j,mat=s.KIND[kind]
        n=s.used[id]=s.used.get(id,0)+1
        if id not in s.surf: s.tag(id,f"{w} {s.at.get(surf) or j+' '+s.surf[surf]['label']}",mat)
        elif n>1 and s.surf[id]['label'].startswith('the ') and kind in('door','step','shutter'): s.surf[id]['label']='a '+s.surf[id]['label'][4:] # more than one
        return id
    def part(s,surf,c): s.parts.append((surf or s.of or ('city' if s.far else None),c)) # something drawn that nobody made solid yet
    def poly(s,tex,tint,pts,uvs=None,n=None,shade=None):
        if not s.mute: s.part(None,[[pts[0],a,b] for a,b in zip(pts[1:],pts[2:])])
        m=s.mesh(tex); b=len(m['p']); P=[Vector(p) for p in pts]
        if n is None: n=(P[1]-P[0]).cross(P[2]-P[0]).normalized()
        n=Vector(n); t=TILE.get(tex,1); g=(P[1]-P[0]).cross(P[2]-P[0])
        if g.dot(n)<-.3*g.length*n.length: P=P[::-1]; uvs=uvs and uvs[::-1]; shade=shade and shade[::-1] # n says which way it looks. Corners the other way round would draw a wall nobody can see
        if uvs is None:
            a=[abs(x) for x in n]
            uvs=[(p.x,-p.z) if a[1]>max(a[0],a[2]) else ((-p.z*(1 if n.x>0 else -1),p.y) if a[0]>a[2] else (p.x*(1 if n.z>0 else -1),p.y)) for p in P]
        c=[v/255 for v in hexrgb(tint)]
        for i,p in enumerate(P):
            m['p'].append(tuple(p)); m['n'].append(tuple(n)); m['uv'].append((uvs[i][0]/t,uvs[i][1]/t)); k=shade[i] if shade else 1; m['c'].append((c[0]*k,c[1]*k,c[2]*k))
        m['f'].append(tuple(range(b,b+len(P))))
    def pane(s,k=None):
        """corners for one pane of glass: set P.panes=1 and the game draws a room, curtains or plants behind it, different for every number. See glassy() in render.js"""
        if not s.panes: return None
        s.panes+=1; k=1000+(s.panes*7)%997 if k is None else 1000+k; return [(k+.001,0),(k+.999,0),(k+.999,1),(k+.001,1)]
    def solid(s,surf,c,h,yaw=0,pitch=0,roll=0):
        s.col.append(dict(t='box',s=surf,c=[round(v,4) for v in c],h=[round(v,4) for v in h],r=[yaw,pitch,roll]))
    def solidcyl(s,surf,c,r,h): s.col.append(dict(t='cyl',s=surf,c=list(c),r=r,h=h))
    def box(s,tex,tint,c,size,yaw=0,surf=None,faces='+x-x+y-y+z-z',pitch=0,shade=1):
        """c centre; pitch tilts about the local x axis"""
        h=[v/2 for v in size]; cy,sy=math.cos(yaw),math.sin(yaw); cp,sp=math.cos(pitch),math.sin(pitch)
        def W(x,y,z):
            y,z=y*cp-z*sp,y*sp+z*cp
            return (c[0]+x*cy+z*sy,c[1]+y,c[2]-x*sy+z*cy)
        F={'+x':((1,-1,1),(1,-1,-1),(1,1,-1),(1,1,1)),'-x':((-1,-1,-1),(-1,-1,1),(-1,1,1),(-1,1,-1)),'+y':((-1,1,1),(1,1,1),(1,1,-1),(-1,1,-1)),'-y':((-1,-1,-1),(1,-1,-1),(1,-1,1),(-1,-1,1)),'+z':((-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)),'-z':((1,-1,-1),(-1,-1,-1),(-1,1,-1),(1,1,-1))}
        s.mute+=1
        for i in range(0,len(faces),2):
            q=F[faces[i:i+2]]; ax='xyz'.index(faces[i+1])
            uv=[((a[2]*-h[2]*(1 if faces[i]=='+' else -1)+c[2]) if ax==0 else a[0]*h[0]*(1 if ax==1 or faces[i]=='+' else -1)+c[0], a[1]*h[1]+c[1] if ax!=1 else -a[2]*h[2]-c[2]) for a in q]
            s.poly(tex,tint,[W(a[0]*h[0],a[1]*h[1],a[2]*h[2]) for a in q],uv,shade=[shade]*4)
        s.mute-=1
        if surf: s.solid(surf,c,h,yaw,pitch)
        else: s.part(None,dict(t='box',c=[round(v,4) for v in c],h=[round(max(v,.001),4) for v in h],r=[yaw,pitch,0]))
    def cyl(s,tex,tint,c,r,h,surf=None,seg=14,r2=None):
        r2=r if r2 is None else r2; s.mute+=1
        for i in range(seg):
            a,b=2*math.pi*i/seg,2*math.pi*(i+1)/seg
            p=[(c[0]+r*math.cos(b),c[1]-h/2,c[2]+r*math.sin(b)),(c[0]+r*math.cos(a),c[1]-h/2,c[2]+r*math.sin(a)),(c[0]+r2*math.cos(a),c[1]+h/2,c[2]+r2*math.sin(a)),(c[0]+r2*math.cos(b),c[1]+h/2,c[2]+r2*math.sin(b))]
            s.poly(tex,tint,p,[(b*r,0),(a*r,0),(a*r,h),(b*r,h)]); s.poly(tex,tint,[p[3],p[2],(c[0],c[1]+h/2,c[2])],n=(0,1,0))
        s.mute-=1
        if surf: s.solidcyl(surf,c,max(r,r2),h/2)
        else:
            k=max(1,min(8,round(abs(r-r2)/.04))) # a cone is a few steps
            for i in range(k): s.part(None,dict(t='cyl',c=[c[0],c[1]-h/2+h*(i+.5)/k,c[2]],r=r+(r2-r)*(i+.5)/k,h=h/2/k))
    def rod(s,tex,tint,a,b,r,seg=6,surf=None):
        if surf: s.col.append(solids.rod(surf,a,b,r))
        elif not s.mute: s.part(None,solids.rod(None,a,b,r))
        a,b=Vector(a),Vector(b); d=(b-a).normalized(); u=d.orthogonal().normalized(); v=d.cross(u); m=s.mesh(tex); c=[x/255 for x in hexrgb(tint)]; k=len(m['p'])
        for e in (a,b):
            for i in range(seg):
                w=2*math.pi*i/seg; n=u*math.cos(w)+v*math.sin(w); m['p'].append(tuple(e+n*r)); m['n'].append(tuple(n)); m['uv'].append((i/seg,0)); m['c'].append(tuple(c))
        for i in range(seg): j=(i+1)%seg; m['f'].append((k+i,k+j,k+seg+j,k+seg+i))
        if r>=.045: # thick enough to look into: close both ends
            s.mute+=1
            for e,g in ((a,-1),(b,1)): s.poly(tex,tint,[tuple(e+(u*math.cos(2*math.pi*i/seg)+v*math.sin(2*math.pi*i/seg))*r) for i in range(seg)],n=tuple(d*g))
            s.mute-=1
    def cable(s,a,b,sag=.4,r=.011,n=9,tint='#17161a',surf='wire'):
        a,b=Vector(a),Vector(b); prev=a; at=lambda t:a.lerp(b,t)-Vector((0,sag*4*t*(1-t),0)); k=max(1,min(n,math.ceil(math.sqrt(sag/.03)))); s.mute+=1
        for i in range(1,n+1): p=at(i/n); s.rod('plastic',tint,prev,p,r,4); prev=p
        s.mute-=1
        if surf not in s.surf: s.surface(surf,'the wires','plastic',risk=4)
        for i in range(k): s.part(surf,solids.rod(None,at(i/k),at((i+1)/k),max(r,.008)))
    def pipe(s,tex,tint,pts,r,seg=8):
        for a,b in zip(pts,pts[1:]): s.rod(tex,tint,a,b,r,seg)
    def facade(s,tex,tint,o,w,h,yaw,openings=(),depth=6,surf=None,trim='#e8e2d2',side=True,top=True,y0=0,sidetex=None,sidetint=None):
        """Front wall with true recessed openings. o = bottom-left corner seen from outside; yaw 0 faces +z.
        openings: (u,v,w,h,kind,opts)"""
        cy,sy=math.cos(yaw),math.sin(yaw); R=Vector((cy,0,-sy)); N=Vector((sy,0,cy)); O=Vector(o)
        def W(u,v,d=0): return O+R*u+Vector((0,v,0))+N*d
        us=sorted({0,w}|{round(a,4) for q in openings for a in (q[0],q[0]+q[2])}); vs=sorted({0,.45,h}|{round(a,4) for q in openings for a in (q[1],q[1]+q[3])}); shared={}; fr_='+z' if s.lite else '+x-x+y-y+z-z'
        for v0,v1 in zip(vs,vs[1:]):
            for u0,u1 in zip(us,us[1:]):
                um,vm=(u0+u1)/2,(v0+v1)/2
                if any(q[0]<um<q[0]+q[2] and q[1]<vm<q[1]+q[3] for q in openings): continue
                q=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)]; s.part(None,[[W(*q[0]),W(*q[1]),W(*q[2])],[W(*q[0]),W(*q[2]),W(*q[3])]]); m=s.mesh(tex); f=[]
                for u_,v_ in q: # neighbours share corners: the whole wall is one piece in the light map
                    if (u_,v_) not in shared: k=.74 if v_==0 else 1; t=TILE.get(tex,1); shared[u_,v_]=len(m['p']); m['p'].append(tuple(W(u_,v_-(s.tuck if v_==0 else 0)))); m['n'].append(tuple(N)); m['uv'].append(((u_+o[0]*.37)/t,v_/t)); m['c'].append(tuple(c/255*k for c in hexrgb(tint)))
                    f.append(shared[u_,v_])
                m['f'].append(tuple(f))
        det=bool(surf and openings); Dmax=.16
        for (u,v,a,b,kind,*op) in openings:
            op=op[0] if op else {}; D=.16 if kind!='shutter' else .10; t2=op.get('trim',trim); osurf=op.get('surf',surf) if det else None; fsurf=surf if det else None
            own=det and osurf==surf; wsurf=s.bit(surf,dict(win='window',open='window').get(kind,kind)) if own else osurf; ssurf=s.bit(fsurf,'sill' if kind=='win' else 'step') if kind!='shutter' else None
            if kind=='open': s.nook(W,u,v,a,b,yaw,t2,op,fsurf,ssurf); continue
            for q in ([(u,v),(u,v+b)],[(u+a,v+b),(u+a,v)],[(u,v+b),(u+a,v+b)],[(u+a,v),(u,v)]):
                (a0,b0),(a1,b1)=q; s.poly('plaster',t2,[W(a0,b0),W(a0,b0,-D),W(a1,b1,-D),W(a1,b1)],shade=[.9]*4)
            if kind=='win':
                s.poly('glass',op.get('glass','#26323c'),[W(u,v,-D),W(u+a,v,-D),W(u+a,v+b,-D),W(u,v+b,-D)],s.pane(),n=N)
                if op.get('curtain') and not s.panes: s.poly('matte',op['curtain'],[W(u+.04,v+b*.12,-D+.004),W(u+a*.47,v+b*.12,-D+.004),W(u+a*.42,v+b,-D+.004),W(u+.04,v+b,-D+.004)],n=N,shade=[.75]*4)
                fr=.055; s.of=wsurf if det else None
                for (x,y,sx,syy) in [(u+a/2,v+fr/2,a,fr),(u+a/2,v+b-fr/2,a,fr),(u+fr/2,v+b/2,fr,b),(u+a-fr/2,v+b/2,fr,b),(u+a/2,v+b/2,fr*.8,b),(u+a/2,v+b*.64,a,fr*.7)]:
                    c=W(x,y,-D+.03); s.box('paint',t2,c,(sx,syy,.05),yaw,faces=fr_)
                s.of=None; s.box('plaster',t2,W(u+a/2,v-.04,.05),(a+.22,.08,.16),yaw,surf=ssurf)
                if op.get('lintel',1): s.box('plaster',t2,W(u+a/2,v+b+.06,.03),(a+.22,.12,.08),yaw,surf=fsurf)
                if det and wsurf!=surf: s.solid(wsurf,W(u+a/2,v+b/2,-D-.008),(a/2,b/2,.01),yaw)
            elif kind=='door':
                c=op.get('col','#7b2d26'); s.box('wood',c,W(u+a/2,v+b/2,-D-.02),(a,b,.05),yaw,surf=wsurf,faces='+z'); s.of=wsurf if det else None
                for k in range(2):
                    for l in range(3): s.box('wood',c,W(u+a*(.28+.44*k),v+b*(.17+.31*l),-D+.012),(a*.32,b*.22,.014),yaw,shade=.9)
                s.box('chrome','#c9b27a',W(u+a*.88,v+b*.46,-D+.04),(.035,.16,.04),yaw); s.of=None; s.box('conc','#c9c4ba',W(u+a/2,v+.05,.14),(a+.3,.12,.34),yaw,surf=ssurf)
                for (x,y,sx,syy) in [(u-.06,v+b/2,.12,b+.1),(u+a+.06,v+b/2,.12,b+.1),(u+a/2,v+b+.07,a+.24,.14)]: s.box('plaster',t2,W(x,y,.03),(sx,syy,.08),yaw,surf=fsurf)
            elif kind=='shutter':
                c=op.get('col','#7f8c93'); s.poly('shutter',c,[W(u,v,-D),W(u+a,v,-D),W(u+a,v+b,-D),W(u,v+b,-D)],[(u,v),(u+a,v),(u+a,v+b),(u,v+b)],N)
                if det: s.solid(wsurf,W(u+a/2,v+b/2,-(Dmax+D)/2),(a/2,b/2,(Dmax-D)/2),yaw)
                s.box('metal','#4a4f54',W(u+a/2,v+.04,-D+.03),(a,.08,.05),yaw,surf=wsurf); s.box('rust','#8a8f92',W(u+a/2,v+b+.10,.10),(a+.16,.24,.24),yaw,surf=wsurf)
        if side:
            st,sc=sidetex or tex,sidetint or tint
            s.poly(st,sc,[W(0,0,-depth),W(0,0),W(0,h),W(0,h,-depth)],[(0,0),(depth,0),(depth,h),(0,h)],-R); s.poly(st,sc,[W(w,0),W(w,0,-depth),W(w,h,-depth),W(w,h)],[(0,0),(depth,0),(depth,h),(0,h)],R)
        if top: s.poly('wcorr','#8d8a84',[W(0,h),W(w,h),W(w,h,-depth),W(0,h,-depth)],n=(0,1,0))
        if det:
            deep=[q for q in openings if q[4]=='open']; D1=.95 if deep else Dmax; bd=max(.04,depth-D1); s.solid(surf,W(w/2,h/2,-(D1+bd/2)),(w/2,h/2,bd/2),yaw)
            if deep: s.strips(surf,W,w,h,yaw,deep,Dmax,D1)
            s.strips(surf,W,w,h,yaw,openings,0,Dmax)
        elif surf:
            c=W(w/2,h/2,-depth/2); s.solid(surf,c,(w/2,h/2,depth/2),yaw)
        return W
    def strips(s,surf,W,w,h,yaw,openings,d0,d1):
        """solid wall between d0 and d1 metres deep, with holes where the openings are"""
        cvs=sorted({0,round(h,4)}|{round(max(0,min(h,v)),4) for q in openings for v in (q[1],q[1]+q[3])})
        active={}
        for v0,v1 in zip(cvs,cvs[1:]):
            if v1-v0<1e-4: continue
            vm=(v0+v1)/2
            cuts=sorted((max(0,q[0]),min(w,q[0]+q[2])) for q in openings if q[1]<vm<q[1]+q[3])
            segs=[]; cur=0.0
            for a0,a1 in cuts:
                if a0>cur+1e-4: segs.append((round(cur,4),round(a0,4)))
                cur=max(cur,a1)
            if w>cur+1e-4: segs.append((round(cur,4),round(w,4)))
            seen=set(segs)
            for k in list(active):
                if k not in seen:
                    y0_,y1_=active.pop(k); s.solid(surf,W((k[0]+k[1])/2,(y0_+y1_)/2,-(d0+d1)/2),((k[1]-k[0])/2,(y1_-y0_)/2,(d1-d0)/2),yaw)
            for k in segs:
                if k in active and abs(active[k][1]-v0)<1e-4: active[k][1]=v1
                else: active[k]=[v0,v1]
        for k,(y0_,y1_) in active.items():
            s.solid(surf,W((k[0]+k[1])/2,(y0_+y1_)/2,-(d0+d1)/2),((k[1]-k[0])/2,(y1_-y0_)/2,(d1-d0)/2),yaw)
    def nook(s,W,u,v,a,b,yaw,trim,op,surf,sill,D=.95):
        """an open window: a real hole with a bit of room behind it, shutters folded back and a flower box. Somebody can stand in it (locals.js, window: 1)"""
        w1,w2=op.get('room','#c98f6a'),op.get('back','#8c5a4a'); F=lambda *q:[W(*p) for p in q]
        s.poly('plaster',w2,F((u,v,-D),(u+a,v,-D),(u+a,v+b,-D),(u,v+b,-D)),shade=[.62]*4)
        for q in ([(u,v,0),(u,v+b,0),(u,v+b,-D),(u,v,-D)],[(u+a,v+b,0),(u+a,v,0),(u+a,v,-D),(u+a,v+b,-D)],[(u,v+b,0),(u+a,v+b,0),(u+a,v+b,-D),(u,v+b,-D)],[(u+a,v,0),(u,v,0),(u,v,-D),(u+a,v,-D)]):
            c=Vector(W(u+a/2,v+b/2,-D/2)); m=sum((Vector(W(*p)) for p in q),Vector((0,0,0)))/4; s.poly('plaster',w1,[W(*p) for p in q],n=tuple((c-m).normalized()),shade=[.95,.95,.7,.7])
        s.box('paint','#f4e9d0',W(u+a*.5,v+b*.62,-D+.02),(a*.42,b*.26,.02),yaw); s.box('paint','#2a9d8f',W(u+a*.5,v+b*.62,-D+.035),(a*.34,b*.19,.012),yaw)
        for (x,y,sx,sy) in [(u-.05,v+b/2,.10,b+.12),(u+a+.05,v+b/2,.10,b+.12),(u+a/2,v+b+.06,a+.22,.13)]: s.box('plaster',trim,W(x,y,.03),(sx,sy,.08),yaw,surf=surf)
        s.box('plaster',trim,W(u+a/2,v-.04,.06),(a+.24,.08,.18),yaw,surf=sill)
        for g in (-1,1):
            x=u+a/2+g*(a/2+.12+a*.25); c=op.get('col','#2f5f52'); s.box('wood',c,W(x,v+b/2,.045),(a*.5,b,.05),yaw,surf=surf)
            for i in range(9): s.box('wood',s.dim(c,.82),W(x,v+b*(i+.7)/9.6,.074),(a*.40,b*.05,.012),yaw)
    def dim(s,c,k): return '#%02x%02x%02x'%tuple(int(v*k) for v in hexrgb(c))
    def awning(s,W,u,v,w,d,cols,surf,drop=.55):
        n=max(4,int(w/.28))
        for i in range(n):
            a,b=u+w*i/n,u+w*(i+1)/n; c=cols[i%len(cols)]
            s.poly('matte',c,[W(a,v-drop,d),W(b,v-drop,d),W(b,v,.02),W(a,v,.02)]); s.poly('matte',c,[W(a,v-.012,.02),W(b,v-.012,.02),W(b,v-drop-.012,d),W(a,v-drop-.012,d)],shade=[.6]*4)
            s.poly('matte',c,[W(a,v-drop-.17,d),W(b,v-drop-.17,d),W(b,v-drop,d),W(a,v-drop,d)]); s.mute+=1; s.poly('matte',c,[W(b,v-drop-.17,d-.004),W(a,v-drop-.17,d-.004),W(a,v-drop,d-.004),W(b,v-drop,d-.004)],shade=[.7]*4); s.mute-=1
        for x in (u+.05,u+w-.05): s.rod('metal','#777c80',W(x,v-drop,d),W(x,v-drop-.25,.02),.014)
        if surf:
            p0=Vector(W(u,v,0)); r=(Vector(W(u+1,v,0))-p0).normalized(); yaw=math.atan2(-r.z,r.x)
            dd=d-.02; L=math.hypot(dd,drop); pit=math.atan2(drop,dd)
            s.solid(surf,W(u+w/2,v-drop/2-.006,(.02+d)/2),(w/2,.016,L/2),yaw,pit)
            s.solid(s.bit(surf,'edge'),W(u+w/2,v-drop-.085,d),(w/2,.085,.016),yaw)
            Ls=math.hypot(dd,.25); ps=-math.atan2(.25,dd)
            for x in (u+.05,u+w-.05): s.solid(surf,W(x,v-drop-.125,(.02+d)/2),(.018,.018,Ls/2),yaw,ps)
    def stairs(s,tex,tint,x0,x1,z0,y0,n,rise,run,dirz,surf,risers=None):
        """climbs along dirz; dirz=-1 north. rise may be negative to descend."""
        for i in range(n):
            zc=z0+dirz*run*(i+.5); top=y0+rise*(i+1) if rise>0 else y0+rise*i
            bot=top-abs(rise)-.35; zz=[zc-run/2,zc+run/2]
            s.poly(tex,tint,[(x0,top,zz[1]),(x1,top,zz[1]),(x1,top,zz[0]),(x0,top,zz[0])],n=(0,1,0))
            nz=(-dirz if rise>0 else dirz); zf=zc+nz*run/2; c=risers[i%len(risers)] if risers else tint
            q=[(x0,top-abs(rise),zf),(x1,top-abs(rise),zf),(x1,top,zf),(x0,top,zf)]
            if nz<0: q=[q[1],q[0],q[3],q[2]]
            s.poly('paint' if risers else tex,c,q,n=(0,0,nz)); s.poly('metal','#6d6a64',[(x0,top+.003,zf-nz*.035),(x1,top+.003,zf-nz*.035),(x1,top+.003,zf),(x0,top+.003,zf)][::(1 if nz>0 else -1)],n=(0,1,0))
            s.solid(surf,((x0+x1)/2,(top+bot)/2,zc),((x1-x0)/2,(top-bot)/2,run/2))
    def rail(s,pts,h=1.0,surf=None,tint='#2f4858',bars=.13,closed=True):
        posts=set()
        for a,b in zip(pts,pts[1:]):
            a,b=Vector(a),Vector(b); L=(b-a).length; n=max(1,round(L/1.8)); up=Vector((0,h,0))
            s.rod('paint',tint,a+up,b+up,.028,8); s.rod('paint',tint,a+up*.12,b+up*.12,.016,6)
            for i in range(n+1):
                p=a.lerp(b,i/n); s.rod('paint',tint,p,p+up,.025,8)
                if surf:
                    pk=(round(p.x,3),round(p.y,3),round(p.z,3))
                    if pk not in posts: posts.add(pk); s.solidcyl(surf,(p.x,p.y+h/2,p.z),.028,h/2)
            if bars:
                k=int(L/bars)
                for i in range(1,k): p=a.lerp(b,i/k); s.rod('paint',tint,p+up*.12,p+up,.009,5)
            if surf:
                d=b-a; yaw=math.atan2(-d.z,d.x); fl=math.hypot(d.x,d.z); pit=math.atan2(d.y,fl)
                s.solid(surf,(a+b)/2+up,(L/2,.028,.028),yaw,0,pit)
                s.solid(surf,(a+b)/2+up*.56,(L/2,h*.44,.014),yaw,0,pit)
    # ---- imported models ----
    _cache={}
    def model(s,asset,obj=None,ratio=1.0,exact=False):
        key=(asset,str(obj),ratio)
        if key in s._cache: return s._cache[key]
        have=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}/{asset}/{asset}.gltf'); new=[o for o in bpy.data.objects if o not in have]; out=[]
        for o in new:
            if o.type!='MESH' or (obj and not any((o.name.split('.')[0]==q if exact else o.name.startswith(q)) for q in ([obj] if isinstance(obj,str) else obj))): continue
            if ratio<1: d=o.modifiers.new('d','DECIMATE'); d.ratio=ratio
            dg=bpy.context.evaluated_depsgraph_get(); me=o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); nm=me.corner_normals; uvl=me.uv_layers.active; mw=o.matrix_world; mr=mw.to_3x3()
            for t in me.loop_triangles:
                mt=me.materials[t.material_index].name.split('.')[0] if me.materials else asset
                out.append((asset+'/'+mt,[tuple(mw@me.vertices[me.loops[l].vertex_index].co) for l in t.loops],[tuple((mr@nm[l].vector).normalized()) for l in t.loops],[tuple(uvl.data[l].uv) if uvl else (0,0) for l in t.loops]))
        for o in new: bpy.data.objects.remove(o,do_unlink=True)
        s._cache[key]=out; return out
    def put(s,asset,pos,yaw=0,scale=1,obj=None,ratio=1.0,surf=None,tint='#ffffff',center=None,shrink=1.0,exact=False,solid='fit',tol=.03,most=700,bits=None):
        """place a scanned model. solid: 'fit' follows its shape, 'box' is one plain box, 'tub' is an open box a ball can land in, 'rest' follows only what no collider covers yet.
        bits: {name: test(point, shape)} names parts, point measured from the model's own origin"""
        T=s.model(asset,obj,ratio,exact); cy,sy=math.cos(yaw),math.sin(yaw); c=[v/255 for v in hexrgb(tint)]; lo=[9e9]*3; hi=[-9e9]*3
        off=Vector(center) if center else Vector((0,0,0)); seen={}
        for tex,P,N,U in T:
            m=s.mesh('ph:'+tex); b=len(m['p'])
            f=[]
            for p,n,u in zip(P,N,U):
                key=(tex,tuple(round(v,5) for v in (*p,*n,*u))) # corners that are the same are shared, so the light map can keep neighbours together
                if key in seen: f.append(seen[key]); continue
                seen[key]=len(m['p']); f.append(len(m['p'])); g=Vector((p[0],p[2],-p[1]))-off; g*=scale
                for i in range(3): lo[i]=min(lo[i],g[i]); hi[i]=max(hi[i],g[i])
                m['p'].append((pos[0]+g.x*cy+g.z*sy,pos[1]+g.y,pos[2]-g.x*sy+g.z*cy)); q=(n[0],n[2],-n[1]); m['n'].append((q[0]*cy+q[2]*sy,q[1],-q[0]*sy+q[2]*cy)); m['uv'].append(u); m['c'].append(tuple(c))
            m['f'].append(tuple(f))
        l=[(a+b)/2 for a,b in zip(lo,hi)]; h=[(b-a)/2*shrink for a,b in zip(lo,hi)]
        if solid=='box': F=[dict(t='box',c=l,h=h,r=[0,0,0])]
        elif solid=='tub': w=.012; F=[dict(t='box',c=[l[0],lo[1]+w,l[2]],h=[h[0],w,h[2]],r=[0,0,0])]+[dict(t='box',c=[l[0]+q*(h[0]-w),l[1],l[2]],h=[w,h[1],h[2]],r=[0,0,0]) for q in (-1,1)]+[dict(t='box',c=[l[0],l[1],l[2]+q*(h[2]-w)],h=[h[0],h[1],w],r=[0,0,0]) for q in (-1,1)]
        elif solid=='rest':
            W=lambda q:(pos[0]+q[0]*cy+q[2]*sy,pos[1]+q[1],pos[2]-q[0]*sy+q[2]*cy); K=[q for q in s.col if np.abs(np.array(q['c'])-W(l)).max()<1.5]; U=np.array([[((p[0]-off.x)*scale,(p[2]-off.y)*scale,(-p[1]-off.z)*scale) for p in P] for _,P,_,_ in T])
            d=np.min([np.abs(solids.dist(q,np.array([W(p) for p in U.reshape(-1,3)]))) for q in K],0).reshape(-1,3).max(1); F=solids.fit(U[d>.035],tol,most)
        else:
            key=('fit',asset,str(obj),ratio,scale,str(center)); F=s._cache.get(key)
            if F is None: F=s._cache[key]=solids.fit(np.array([[((p[0]-off.x)*scale,(p[2]-off.y)*scale,(-p[1]-off.z)*scale) for p in P] for _,P,_,_ in T]),tol,most)
        s.shapes(F,pos,yaw,surf,bits)
        return lo,hi
    def shapes(s,F,pos,yaw,surf,bits=None):
        if bits: # sort the pieces, and the triangles of a skin, into their parts
            G=[]; name=lambda p,c:next((f'{surf}.{k}' for k,f in bits.items() if f(p,c)),surf)
            for c in F:
                if c['t']!='mesh': G.append((c,name(c['c'],c))); continue
                T={}
                for t in solids.tris(c): T.setdefault(name(t.mean(0),c),[]).append(t)
                G+=[(solids.mesh('',g),k) for k,v in T.items() for g in solids.apart(np.array(v))]
            s.col+=[solids.move(c,pos,yaw,k) for c,k in G]; return
        for c in F:
            c=solids.move(c,pos,yaw,surf)
            if surf: s.col.append(c)
            else: s.part(None,c)
    def prop(s,asset,pos,yaw=0,scale=1,part='body',surf=None,tex='paint',bits=None):
        """place one of our own modelled props (props.json) as painted geometry. surf: a name, or a function from a piece's centre to its name"""
        if not hasattr(Place,'_props'): Place._props={a['name']:a for a in json.load(open(os.path.join(os.path.dirname(__file__),'..','game','data','props.json')))}
        d=Place._props[asset]['parts'][part]; dec=lambda k,t:np.frombuffer(base64.b64decode(d[k]),t)
        P=dec('p','u2').reshape(-1,3)/65535*np.array(d['ext'])+np.array(d['min']); N=dec('nr','i1').reshape(-1,3)/127; C=dec('c','u1').reshape(-1,4); I=dec('i','u4' if d['wide'] else 'u2').reshape(-1,3); cy,sy=math.cos(yaw),math.sin(yaw)
        for glow in (0,1):
            m=s.mesh('glow' if glow else tex); g=(C[:,3]>=128); sel=[t for t in I.tolist() if bool(g[t[0]])==bool(glow)]; mp={}
            for t in sel:
                f=[]
                for v in t:
                    if v not in mp:
                        mp[v]=len(m['p']); q=P[v]*scale; n=N[v]; m['p'].append((pos[0]+q[0]*cy+q[2]*sy,pos[1]+q[1],pos[2]-q[0]*sy+q[2]*cy)); m['n'].append((n[0]*cy+n[2]*sy,n[1],-n[0]*sy+n[2]*cy)); m['uv'].append((0,0)); m['c'].append(tuple(C[v,:3]/255))
                    f.append(mp[v])
                m['f'].append(tuple(f))
        s.shapes([dict(c,**{k:(np.array(c[k])*scale).tolist() for k in ('c','h','a','b','v','r') if k in c and not (k=='r' and c['t']=='box')}) for c in Place._props[asset]['solid']],pos,yaw,surf,bits)
    def budget(s,size=2048,margin=3.2):
        """how sharp the baked light will be, without baking. Every loose piece of surface needs a border in the light map, so many tiny pieces make ALL walls blurry.
        Aim for 14 or more dots a metre; under 8 looks like camouflage. Cure: fewer small things, or shared corners (streetkit.grid)"""
        A=[]; T={}
        for k,m in s.M.items():
            if k.startswith('far:') or k in('glow','chain','neon'): continue
            r=list(range(len(m['p'])))
            def root(i):
                while r[i]!=i: r[i]=r[r[i]]; i=r[i]
                return i
            for f in m['f']:
                for v in f[1:]: r[root(v)]=root(f[0])
            P=np.array(m['p'],float); a={}
            for f in m['f']:
                q=sum(np.linalg.norm(np.cross(P[f[i]]-P[f[0]],P[f[i+1]]-P[f[0]])) for i in range(1,len(f)-1))/2; i=root(f[0]); a[i]=a.get(i,0)+q
            A+=a.values(); T[k]=(len(a),sum(a.values()))
        A=np.sqrt(np.array(A)); lo,hi=0,400
        for _ in range(40):
            d=(lo+hi)/2; lo,hi=(d,hi) if ((A*d+margin)**2).sum()*1.25<size*size else (lo,d)
        print('LM budget:',len(A),'pieces,',round(float((A**2).sum())),'m2, about',round(d,1),'dots a metre at',size); print('LM most pieces:',', '.join(f'{k.split("/")[-1]} {n} ({a:.0f} m2)' for k,(n,a) in sorted(T.items(),key=lambda q:-q[1][0])[:9])); return d
    def pieces(s,asset):
        """the solid shapes of one of our own props, for something the game draws itself (a bell that swings)"""
        if not hasattr(Place,'_props'): Place._props={a['name']:a for a in json.load(open(os.path.join(os.path.dirname(__file__),'..','game','data','props.json')))}
        return Place._props[asset]['solid']
    def seal(s,tol=.015):
        """make everything drawn solid: any part that sticks out of the colliders so far gets its own shape"""
        t0=time.time(); X,Z,Y=s.reach; plain={k for k,v in s.surf.items() if not v['call'] or v.get('risk')==0}|{'road','wire'}
        if 'misc' not in s.surf: s.surface('misc','something','stone',call=False)
        if any(q=='city' for q,_ in s.parts): s.surface('city','the houses up the hill','plaster',call=False,risk=4)
        n=len(s.col); cap=n+len(s.parts); A=np.empty((cap,6)); C=list(s.col); named=np.zeros(cap,bool); left=0; tri={}
        for i,c in enumerate(C): lo,hi=solids.aabb(c); A[i]=(*lo,*hi); named[i]=c['s'] not in plain
        for surf,c in s.parts:
            if isinstance(c,list): T=np.array([[tuple(p) for p in t] for t in c],float); c=None
            else: T=solids.faces(dict(c,s=''),6)
            area=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1).sum()/2; P=solids.scatter(T,max(.12,math.sqrt(area/60)),60); P=P[(np.abs(P[:,0])<X)&(np.abs(P[:,2])<Z)&(P[:,1]<Y)]
            if not len(P): continue
            lo,hi=P.min(0),P.max(0); m=len(C); k=np.nonzero(((A[:m,:3]<hi+.06)&(A[:m,3:]>lo-.06)).all(1))[0]; d=np.full(len(P),9.); near=(.06,None)
            for i in k:
                q=solids.dist(C[i],P); d=np.minimum(d,q)
                if named[i] and q.min()<near[0]: near=(q.min(),C[i]['s'].split('.')[0])
            if d.max()<tol: continue
            name=surf or near[1] or 'misc'; left+=1
            if c is None: tri.setdefault(name,[]).extend(T); c=solids.mesh(name,T)
            else: c=dict(c,s=name); s.more.append(c)
            lo,hi=solids.aabb(c); A[m]=(*lo,*hi); named[m]=False; C.append(c)
        for name,T in tri.items(): s.more+=[solids.mesh(name,T[i:i+400]) for i in range(0,len(T),400)]
        for c in s.col+s.more: # 'lamp.bulb' -> the surface it is, and which part of it
            if '.' in c['s']: c['p']=c['s']; c['s']=c['s'].split('.')[0]
            for k in ('c','h','r'):
                if isinstance(c.get(k),(list,tuple)): c[k]=[round(float(v),4) for v in c[k]]
                elif k in c: c[k]=round(float(c[k]),4)
            if 'v' in c: c['v']=[round(float(v),3) for v in c['v']] # a millimetre is enough
        print('SOLID',len(s.parts),'parts drawn,',left,'needed a shape;',round(time.time()-t0,1),'s; more:',len(s.more))
    # ---- blender side ----
    def bmat(s,tex,far=False):
        if tex in bpy.data.materials: return bpy.data.materials[tex]
        m=bpy.data.materials.new(tex); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']; vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Col'
        f=None; own=tex.startswith('own:')
        if own: f=os.environ['OWNTEX']+'/'+tex[4:]+'_c.jpg' # pictures that belong to one place: see game/js/render.js
        elif tex in TILE and tex!='chain': f=f'{TEX}/{dict(marble="plaster",wet="asphalt",wet2="asphalt").get(tex,tex)}_c.jpg'
        elif tex.startswith('ph:'):
            a=tex[3:].split('/')[0]; import glob; g=[x for x in glob.glob(f'{PH}/{a}/textures/*diff*')]; mt=tex.split('/')[1]; g2=[x for x in g if mt in x]; f=(g2 or g or [None])[0]
        if f:
            im=nt.nodes.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(f,check_existing=True); uv=nt.nodes.new('ShaderNodeUVMap'); uv.uv_map='UV0'; nt.links.new(uv.outputs[0],im.inputs[0])
            mx=nt.nodes.new('ShaderNodeMixRGB'); mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; nt.links.new(im.outputs[0],mx.inputs[1]); nt.links.new(vc.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],b.inputs['Base Color'])
        else: nt.links.new(vc.outputs[0],b.inputs['Base Color'])
        r,me=FLAT.get(tex,(.85,0)); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=0
        if tex in('neon','glow'): nt.links.new(vc.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=2.5
        if tex=='chain': b.inputs['Alpha'].default_value=.25
        return m
    def objects(s):
        out={}
        for k,m in s.M.items():
            far=k.startswith('far:'); tex=k[4:] if far else k
            q=np.array(m['p'],'f8'); q=np.where(np.isfinite(q),q,0); ff=[]
            for f in m['f']:
                a=q[f[1]]-q[f[0]]; b_=q[f[2]]-q[f[0]]; c_=q[f[-1]]-q[f[0]]
                if len(set(f))==len(f) and (np.linalg.norm(np.cross(a,b_))>1e-9 or np.linalg.norm(np.cross(b_,c_))>1e-9): ff.append(f)
            if len(ff)<len(m['f']): print('dropped',len(m['f'])-len(ff),'flat faces from',k)
            m['f']=ff; m['p']=[tuple(v) for v in q]; m['n']=[n if (n[0]**2+n[1]**2+n[2]**2)>.25 else (0,1,0) for n in m['n']]
            me=bpy.data.meshes.new(k); me.from_pydata([B3(p) for p in m['p']],[],m['f']); uv=me.uv_layers.new(name='UV0'); lv=np.empty(len(me.loops),'i4'); me.loops.foreach_get('vertex_index',lv)
            U=np.array(m['uv'],'f4')[lv]; uv.data.foreach_set('uv',U.ravel()); ca=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); C=np.array(m['c'],'f4')**2.2; ca.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1),'f4')],1).ravel())
            me.normals_split_custom_set([B3(m['n'][i]) for i in lv]); me.materials.append(s.bmat(tex)); o=bpy.data.objects.new(k,me); bpy.context.scene.collection.objects.link(o); out[k]=o
        return out
    def sky(s,hdr,rot,sun_dir,sun_e,clip=6.0,strength=1.0):
        w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']; e=nt.nodes.new('ShaderNodeTexEnvironment'); e.image=bpy.data.images.load(hdr)
        mp=nt.nodes.new('ShaderNodeMapping'); tc=nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value=(0,0,rot); nt.links.new(tc.outputs['Generated'],mp.inputs[0]); nt.links.new(mp.outputs[0],e.inputs[0])
        cl=nt.nodes.new('ShaderNodeVectorMath'); cl.operation='MINIMUM'; cl.inputs[1].default_value=(clip,)*3; nt.links.new(e.outputs[0],cl.inputs[0]); nt.links.new(cl.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=strength
        l=bpy.data.lights.new('sun','SUN'); l.energy=sun_e[0]; l.color=sun_e[1]; l.angle=.009; so=bpy.data.objects.new('sun',l); bpy.context.scene.collection.objects.link(so); so.rotation_euler=(-Vector(B3(sun_dir))).to_track_quat('-Z','Y').to_euler(); return so
    def cycles(s,spp):
        sc=bpy.context.scene; sc.render.engine='CYCLES'; pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
        for d in pr.devices: d.use=d.type!='CPU'
        sc.render.use_persistent_data=True; sc.cycles.device='GPU'; sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.cycles.diffuse_bounces=4; sc.cycles.max_bounces=6
    def look(s,path,cam,at,fov=75,res=(960,540),spp=20):
        s.cycles(spp); sc=bpy.context.scene; c=bpy.data.cameras.new('c'); c.angle=math.radians(fov); o=bpy.data.objects.new('c',c); sc.collection.objects.link(o); o.location=B3(cam); o.rotation_euler=(Vector(B3(at))-Vector(B3(cam))).to_track_quat('-Z','Y').to_euler(); sc.camera=o
        sc.view_settings.view_transform='AgX'; sc.render.resolution_x,sc.render.resolution_y=res; sc.render.filepath=path; bpy.ops.render.render(write_still=True)
    def bake(s,objs,sun,size,out,spp=96,passes=2,guided=False,gap=3.2):
        """Lightmap = everything except direct sunlight (that stays live, with moving shadows)."""
        near=[o for k,o in objs.items() if not k.startswith('far:') and k not in('glow','chain','neon')]
        for o in near: o.data.uv_layers.new(name='LM'); o.data.uv_layers['LM'].active=True
        bpy.ops.object.select_all(action='DESELECT')
        for o in near: o.select_set(True)
        bpy.context.view_layer.objects.active=near[0]; t=time.time()
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=0.0,area_weight=0,scale_to_bounds=False,correct_aspect=False)
        bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=False,margin_method='FRACTION',margin=gap/size,shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); print('UNWRAP',round(time.time()-t,1),'s')
        A=0; F=0 # how much of the picture is used. Under 20% means too many loose faces: use cheaper props, or fewer
        for o in near: me=o.data; me.calc_loop_triangles(); U=np.empty(len(me.loops)*2,'f4'); me.uv_layers['LM'].data.foreach_get('uv',U); U=U.reshape(-1,2); T=np.empty(len(me.loop_triangles)*3,'i4'); me.loop_triangles.foreach_get('loops',T); q=U[T].reshape(-1,3,2); a,b=q[:,1]-q[:,0],q[:,2]-q[:,0]; A+=np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0]).sum()/2; F+=len(me.polygons)
        print('LM used',round(float(A)*100,1),'% by',F,'faces','' if A>.2 else '<-- TOO MANY LOOSE FACES, the light will be mush')
        if os.environ.get('UVONLY'): sys.exit() # just how the light map would be packed, 20 s
        s.cycles(spp); sc=bpy.context.scene; sc.cycles.use_denoising=False; sc.render.bake.margin=2; sc.render.bake.use_pass_color=False
        R=[]
        for tag in ('all','sun'):
            im=bpy.data.images.new('lm_'+tag,size,size,float_buffer=True); im.colorspace_settings.name='Non-Color'
            for m in {o.data.materials[0] for o in near}:
                n=m.node_tree.nodes.get('BK') or m.node_tree.nodes.new('ShaderNodeTexImage'); n.name='BK'; n.image=im; m.node_tree.nodes.active=n
            bg=sc.world.node_tree.nodes['Background']; keep=bg.inputs[1].default_value
            if tag=='sun': bg.inputs[1].default_value=0
            sc.cycles.samples=spp if tag=='all' else 24; t=time.time()
            bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'} if tag=='all' else {'DIRECT'},use_clear=True); print('BAKE',tag,round(time.time()-t,1),'s')
            bg.inputs[1].default_value=keep; a=np.empty(size*size*4,'f4'); im.pixels.foreach_get(a); R.append(a.reshape(size,size,4))
        guide=[]
        if guided: # where every texel sits in the world, so the denoiser can follow real surfaces
            for ty in ('POSITION','NORMAL'):
                im=bpy.data.images.new('g_'+ty,size,size,float_buffer=True); im.colorspace_settings.name='Non-Color'
                for m in {o.data.materials[0] for o in near}: m.node_tree.nodes['BK'].image=im
                sc.cycles.samples=1; 
                if ty=='NORMAL': bpy.ops.object.bake(type=ty,use_clear=True,normal_space='OBJECT')
                else: bpy.ops.object.bake(type=ty,use_clear=True)
                a=np.empty(size*size*4,'f4'); im.pixels.foreach_get(a); guide.append(a.reshape(size,size,4)[...,:3].copy())
        L=np.clip(R[0][...,:3]-R[1][...,:3],0,None); L[R[0][...,3]<.5]=0
        if guided:
            t=time.time(); Pg,Ng=guide; Ng=Ng*2-1; Ng/=np.maximum(np.linalg.norm(Ng,axis=2,keepdims=True),1e-3); L=np.minimum(L,np.percentile(L,99.9)); cur=np.log1p(L*6)
            for it,step in enumerate((1,2,4,8,1,2)):
                acc=cur.copy(); w=np.ones(L.shape[:2]+(1,),'f4'); sg=(.10,.18,.32,.5,.10,.18)[it]
                for dy in (-1,0,1):
                    for dx in (-1,0,1):
                        if not(dx or dy): continue
                        o_=(dy*step,dx*step); dp=((np.roll(Pg,o_,(0,1))-Pg)**2).sum(2,keepdims=True); dn=np.clip((np.roll(Ng,o_,(0,1))*Ng).sum(2,keepdims=True),0,1)**12; k=np.exp(-dp/(sg*sg))*dn; acc+=np.roll(cur,o_,(0,1))*k; w+=k
                cur=acc/w
            L=np.expm1(cur)/6; print('BAKE guided denoise',round(time.time()-t,1),'s')
        # texels the bake could not reach take the average of their lit neighbours
        dark=float(np.percentile(L[L.sum(2)>0].mean(1),2))*.5
        for _ in range(14):
            bad=L.mean(2)<dark
            if not bad.any(): break
            acc=np.zeros_like(L); w=np.zeros(L.shape[:2]+(1,),'f4')
            for dy,dx in ((0,1),(1,0),(0,-1),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)): q=np.roll(L,(dy,dx),(0,1)); g_=(np.roll(~bad,(dy,dx),(0,1)))[...,None]; acc+=q*g_; w+=g_
            L=np.where(bad[...,None]&(w>0),acc/np.maximum(w,1),L)
        # denoise with an edge-aware blur in atlas space (cheap, avoids seams)
        for _ in range(passes):
            acc=L.copy(); w=np.ones(L.shape[:2]+(1,),'f4'); lum=L.mean(2,keepdims=True)
            for dy,dx in ((0,1),(1,0),(0,-1),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)):
                q=np.roll(L,(dy,dx),(0,1)); k=np.exp(-((q.mean(2,keepdims=True)-lum)/(lum*.28+.02))**2)*(q.sum(2,keepdims=True)>0); acc+=q*k; w+=k
            L=acc/w
        s.lmrange=float(np.percentile(L[L.sum(2)>0],99.7)); e=np.clip(L/s.lmrange,0,1); e=np.where(e<=.0031308,e*12.92,1.055*e**(1/2.4)-.055)
        rgb=(e[::-1]*255+.5).astype('u1'); import subprocess
        subprocess.run(['/opt/homebrew/bin/ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{size}x{size}','-i','-','-q:v','2','-pix_fmt','yuvj444p',out],input=rgb.tobytes(),check=True); print('LM',out,os.path.getsize(out)//1024,'KB range',round(s.lmrange,2),'fill',round(float((R[0][...,3]>.5).mean()),2))
    def export(s,objs,path,extra={}):
        G={}; s.seal()
        for k,o in objs.items():
            me=o.data; me.calc_loop_triangles(); nl=len(me.loops); nt=len(me.loop_triangles); lv=np.empty(nl,'i4'); me.loops.foreach_get('vertex_index',lv); tl=np.empty(nt*3,'i4'); me.loop_triangles.foreach_get('loops',tl)
            m=s.M[k]; P=np.array(m['p'],'f4')[lv]; N=np.array(m['n'],'f4')[lv]; U=np.array(m['uv'],'f4')[lv]; C=np.clip(np.array(m['c'],'f4')[lv],0,1); far=k.startswith('far:')
            lo=P.min(0); ext=np.maximum(P.max(0)-lo,1e-5); Pq=np.round((P-lo)/ext*65535).astype('u2'); Nq=np.round(np.clip(N,-1,1)*127).astype('i1'); Cq=np.round(C*255).astype('u1')
            flat=k.split(':')[-1] in FLAT and k.split(':')[-1] not in('glass','linen','chain','vault'); U=U*0 if flat else U # plain colours have no picture on them, so where on the picture is not worth a third of the file
            cols=[Pq.astype('i4'),Nq.astype('i4'),Cq.astype('i4'),np.round(U*2048).astype('i4')]; L=None
            if not far and 'LM' in me.uv_layers:
                L=np.empty(nl*2,'f4'); me.uv_layers['LM'].data.foreach_get('uv',L); L=np.clip(L.reshape(-1,2),0,1); L=np.round(L*65535).astype('u2'); cols.append(L.astype('i4'))
            u,first,inv=np.unique(np.concatenate(cols,1),axis=0,return_index=True,return_inverse=True); idx=inv.reshape(-1)[tl]; wide=len(u)>65535
            G[k]=dict(n=len(u),min=lo.tolist(),ext=ext.tolist(),p=b64(Pq[first]),nr=b64(Nq[first]),c=b64(Cq[first]),**({} if flat else dict(uv=b64(U[first].astype('f4')))),i=b64(idx.astype('u4' if wide else 'u2')),wide=wide)
            if L is not None: G[k]['uv1']=b64(L[first])
        if s.panes: extra=dict(extra,panes=2 if getattr(s,'night',0) else 1) # 2: after dark, most rooms have their lamps on
        d=dict(name=s.name,surf=s.surf,col=s.col,more=s.more,dyn=s.dyn,lm=getattr(s,'lmrange',1),mesh=G,**extra)
        with open(path,'w') as f: json.dump(d,f,separators=(',',':'))
        print('PLACE',path,os.path.getsize(path)//1024,'KB','tris',sum(len(o.data.loop_triangles) for o in objs.values()),'colliders',len(s.col),'+',len(s.more))
    def export_col(s,path):
        s.seal()
        with open(path) as f: d=json.load(f)
        d['surf']=s.surf; d['col']=s.col; d['more']=s.more; d['dyn']=s.dyn
        with open(path,'w') as f: json.dump(d,f,separators=(',',':'))
        print('PLACE',path,os.path.getsize(path)//1024,'KB','colliders',len(s.col),'+',len(s.more))
