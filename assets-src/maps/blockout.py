# usage: Blender -b -P assets-src/maps/blockout.py -- <folder from fetch.py>   -> blockout.jpg
import bpy,json,math,sys,bmesh,random
from mathutils import Vector
from mathutils.geometry import tessellate_polygon
D=sys.argv[sys.argv.index('--')+1]; M=json.load(open(D+'/map.json')); bpy.ops.wm.read_factory_settings(use_empty=True)
im=bpy.data.images.load(D+'/t.png'); im.colorspace_settings.name='Non-Color'; px=list(im.pixels); W=256; tx,ty,mpp,z=M['tile']
def elev1(i,j): i=max(0,min(255,i)); j=max(0,min(255,j)); k=((255-j)*W+i)*4; r,g,b=[px[k+c]*255 for c in range(3)]; return r*256+g+b/256-32768
def elev(x,y):
    u=tx+x/mpp-.5; v=ty-y/mpp-.5; i,j=int(math.floor(u)),int(math.floor(v)); f,h=u-i,v-j; return (elev1(i,j)*(1-f)+elev1(i+1,j)*f)*(1-h)+(elev1(i,j+1)*(1-f)+elev1(i+1,j+1)*f)*h
z0=elev(0,0)
def mat(n,c,r=.9):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*[(v/255)**2.2 for v in c],1); b.inputs['Roughness'].default_value=r; return m
WL=[mat('w%d'%i,c) for i,c in enumerate([(222,196,160),(214,176,138),(232,212,184),(204,164,128),(226,188,150),(216,202,180)])]; RF=mat('roof',(176,98,70)); ST=mat('street',(150,146,142)); SP=mat('steps',(240,120,60)); GR=mat('ground',(186,178,166)); TR=mat('tree',(110,142,86)); PN=mat('pin',(239,90,42))
def obj(n,V,F,mats,mi=None):
    me=bpy.data.meshes.new(n); me.from_pydata(V,[],F); o=bpy.data.objects.new(n,me); [me.materials.append(m) for m in mats]; bpy.context.scene.collection.objects.link(o)
    if mi: [setattr(p,'material_index',mi[i]) for i,p in enumerate(me.polygons)]
    return o
n=70; R=140; V=[(x,y,elev(x,y)-z0-.05) for j in range(n+1) for i in range(n+1) for x,y in [(-R+2*R*i/n,-R+2*R*j/n)]]; o=obj('land',V,[(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(n) for i in range(n)],[GR]); [setattr(p,'use_smooth',True) for p in o.data.polygons]
rnd=random.Random(4); known=0
for b in M['B']:
    P=b['p']; 
    if max(math.hypot(*q) for q in P)>150 or len(P)<3: continue
    A=sum(P[i][0]*P[(i+1)%len(P)][1]-P[(i+1)%len(P)][0]*P[i][1] for i in range(len(P)))/2
    if A<0: P=P[::-1]
    try: h=float(str(b['h']).split()[0]) if b['h'] else float(b['l'])*3.3 if b['l'] else None
    except Exception: h=None
    known+=h is not None; h=h or 3.3*(3+min(2,abs(A)//180)+rnd.choice([0,0,1])); g=[elev(*q)-z0 for q in P]; lo,top=min(g)-1.5,sum(g)/len(g)+h; k=len(P); V=[(x,y,lo) for x,y in P]+[(x,y,top) for x,y in P]; F=[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]; T=[tuple(k+c for c in t) for t in tessellate_polygon([[Vector((x,y,0)) for x,y in P]])]; obj('b',V,F+T,[rnd.choice(WL),RF],[0]*len(F)+[1]*len(T))
WD=dict(pedestrian=6,residential=5,living_street=4.5,unclassified=5,tertiary=7,secondary=8,primary=9,service=3.5,footway=2.4,steps=2.8,path=2)
for s in M['S']:
    P=s['p']; w=WD.get(s['k'],3)/2; V=[];F=[]; Q=[]
    for a,b in zip(P,P[1:]):
        L=math.dist(a,b); m=max(1,int(L//2)); Q+=[(a[0]+(b[0]-a[0])*i/m,a[1]+(b[1]-a[1])*i/m) for i in range(m)]
    Q.append(P[-1]); Q=[q for q in Q if math.hypot(*q)<142]
    if len(Q)<2: continue
    for i,q in enumerate(Q): a,b=Q[max(0,i-1)],Q[min(len(Q)-1,i+1)]; dx,dy=b[0]-a[0],b[1]-a[1]; l=math.hypot(dx,dy) or 1; e=elev(*q)-z0+(.22 if s['k']=='steps' else .12); V+=[(q[0]-dy/l*w,q[1]+dx/l*w,e),(q[0]+dy/l*w,q[1]-dx/l*w,e)]
    for i in range(len(Q)-1): F.append((2*i,2*i+1,2*i+3,2*i+2))
    obj('s',V,F,[SP if s['k']=='steps' else ST])
for p in M['P']:
    x,y=p['p']
    if math.hypot(x,y)>135: continue
    e=elev(x,y)-z0
    if p['k']=='tree': bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=2.6,location=(x,y,e+5)); bpy.context.object.data.materials.append(TR)
sc=bpy.context.scene; sun=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN')); sun.data.energy=3.6; sun.data.angle=.02; sun.rotation_euler=(.85,.15,.9); sc.collection.objects.link(sun); wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.62,.74,.9,1); wd.node_tree.nodes['Background'].inputs[1].default_value=.75
c=bpy.data.cameras.new('c'); c.lens=40; c.clip_end=2000; co=bpy.data.objects.new('c',c); co.location=(150,-205,170); co.rotation_euler=(Vector((0,0,2))-co.location).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(co); sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=48; sc.cycles.use_denoising=True; sc.render.resolution_x=1400; sc.render.resolution_y=900; sc.view_settings.view_transform='AgX'; sc.render.image_settings.file_format='JPEG'; sc.render.filepath=D+'/blockout.jpg'; bpy.ops.render.render(write_still=True)
