# The fitting room: clay pictures of the draped clothes on the body.  Blender -b -P assets-src/fitting.py -- out.jpg you juno teo [old]
import bpy,sys,math,json
from mathutils import Vector
A=sys.argv[sys.argv.index('--')+1:]; out=A[0]; W=[w for w in A[1:] if '=' not in w]; OPT=dict(a.split('=') for a in A[1:] if '=' in a); TP=OPT.get('t','down'); PP=OPT.get('p','stand'); bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene
def mat(n,c,r=.85):
    m=bpy.data.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; return m
sk=mat('skin',(.55,.33,.22),.6); T=[mat('t0',(.80,.79,.76)),mat('t1',(.10,.10,.12)),mat('t2',(.80,.22,.08)),mat('t3',(.05,.09,.2))]; P=[mat('p0',(.18,.26,.12)),mat('p1',(.18,.32,.62)),mat('p2',(.72,.67,.55)),mat('p3',(.05,.08,.16))]
def add(o,m,x,rot):
    o.data.materials.clear(); o.data.materials.append(m); o.rotation_euler=(0,0,rot); o.location=(x,0,0)
    for f in o.data.polygons: f.use_smooth=True
def cap(a,b,r0,r1):
    V=lambda p:Vector((p[0],-p[2],p[1])); a,b=V(a),V(b); d=b-a; os=[]
    bpy.ops.mesh.primitive_cone_add(radius1=r0,radius2=r1,depth=d.length,location=(a+b)/2,vertices=32); o=bpy.context.object; o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); os.append(o)
    for p,r in((a,r0),(b,r1)): bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=p,segments=28,ring_count=16); os.append(bpy.context.object)
    return os
B=[((-.05,.955,-.005),(.05,.955,-.005),.112,.112),((0,1.02,-.004),(0,1.18,-.006),.12,.116),((0,1.18,-.006),(0,1.33,-.01),.118,.122),((-.085,1.385,-.008),(.085,1.385,-.008),.08,.08),((0,1.42,-.018),(0,1.56,-.012),.056,.052),((0,1.62,.005),(0,1.68,.005),.095,.10)]
for s in(1,-1): B+=[((.10*s,1.408,-.008),(.172*s,1.415,-.008),.066,.066),((.18*s,1.415,-.008),(.362*s,1.2,-.012),.056,.05),((.362*s,1.2,-.012),(.52*s,1.005,.022),.05,.036),((.52*s,1.005,.022),(.575*s,.935,.035),.036,.03),((.088*s,.93,0),(.098*s,.505,.008),.09,.06),((.098*s,.505,.008),(.104*s,.12,-.018),.055,.045),((.110*s,.035,-.038),(.114*s,.035,.145),.055,.055),((.104*s,.115,-.022),(.109*s,.08,.07),.055,.048)]
from mathutils import Matrix
LIFT=dict(down=-.46,up=1.75)[TP]; R=lambda p,c,ax,a:tuple(Matrix.Rotation(a,3,ax)@(Vector(p)-Vector(c))+Vector(c))
def pose(b):
    p,q=b[0],b[1]; s=1 if p[0]+q[0]>0 else -1
    if min(abs(p[0]),abs(q[0]))>.17 and max(p[1],q[1])>.96:
        S=(.18*s,1.415,-.008); E=(.362*s,1.2,-.012); el=dict(down=.25,up=.35)[TP]; fw=dict(down=.10,up=.25)[TP]; f=lambda v:R(R(R(v,E,'X',-el) if v[1]<1.19 else v,S,'Z',LIFT*s),S,'X',-fw); return (f(p),f(q))+b[2:]
    if PP=='bent' and p[1]<.94 and abs(p[0])>.08:
        H=(.088*s,.93,0); K=(.098*s,.505,.008); f=lambda v:R(R(v,K,'X',1.35) if v[1]<.5 else v,H,'X',-1.05); return (f(p),f(q))+b[2:]
    return b
B=[pose(tuple(b)) for b in B]
def body():
    os=[]; [os.extend(cap(*b)) for b in B]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in os]; bpy.context.view_layer.objects.active=os[0]; bpy.ops.object.join(); o=bpy.context.object; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); return o
b0=body(); x=0; first=True
def obj(path):
    bpy.ops.wm.obj_import(filepath=path,forward_axis='NEGATIVE_Z',up_axis='Y'); o=bpy.context.object; bpy.ops.object.transform_apply(rotation=True); return o
ROT=(math.pi*.12,-math.pi*.42,math.pi) if len(W)<=2 else (math.pi*.12,math.pi)
for w in W:
    i=['you','juno','teo','guard'].index(w)
    for r in ROT:
        c=b0.copy(); c.data=b0.data.copy(); S.collection.objects.link(c); add(c,sk,x,r)
        for k,m in(('tee',T[i]),('pants',P[i])): o=obj(f'previews/tailor/{w}_{k}_{TP if k=="tee" else PP}.obj'); add(o,m,x,r)
        x+=.95
b0.hide_render=True; n=x/.95
bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(mat('floor',(.42,.42,.44)))
w=bpy.data.worlds.new('w'); S.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.82,.95,1); w.node_tree.nodes['Background'].inputs[1].default_value=.55
l=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN')); l.data.energy=3.2; l.data.angle=.08; l.rotation_euler=(.9,.25,-.7); S.collection.objects.link(l)
c=bpy.data.objects.new('c',bpy.data.cameras.new('c')); c.data.type='ORTHO'; c.data.ortho_scale=max(x,1.85*x/1.85); c.location=((x-.95)/2,-6,1.15); c.rotation_euler=(math.radians(88),0,0); S.collection.objects.link(c); S.camera=c
S.render.engine='BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
S.render.resolution_x=int(330*n); S.render.resolution_y=int(330*n*1.85/x); S.render.image_settings.file_format='JPEG'; S.render.filepath=out; S.view_settings.view_transform='AgX'; bpy.ops.render.render(write_still=True)
