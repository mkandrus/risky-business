# Modelling kit: small helpers over bpy, plus a compact exporter for the game.
import bpy, bmesh, math, json, base64, sys, os
import numpy as np
from mathutils import Vector, Matrix, noise

ASSETS = {}
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def hexrgb(h):
    h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))

_mats={}
def mat(color, pid=0, glow=0):
    """colour + ink id. Different ids get an ink line between them."""
    key=f"{color}|{pid}|{glow}"
    m=bpy.data.materials.get(key)
    if not m:
        m=bpy.data.materials.new(key); c=hexrgb(color)
        m.diffuse_color=tuple((v/255)**2.2 for v in c)+(1,)
    return m

def _finish(o, m, smooth=40):
    if m: 
        o.data.materials.clear(); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=True
    o['smooth']=smooth
    return o

def _new(bm,name='o'):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o

def apply(o):
    dg=bpy.context.evaluated_depsgraph_get()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    old=o.data; o.modifiers.clear(); o.data=me; return o

def xf(o, loc=(0,0,0), rot=(0,0,0), scale=(1,1,1)):
    M=Matrix.LocRotScale(Vector(loc), __import__('mathutils').Euler(rot), Vector(scale))
    o.data.transform(M); o.data.update(); return o

def box(size, loc=(0,0,0), m=None, bevel=0.01, seg=2, rot=(0,0,0), taper=None):
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        v.co=Vector((v.co.x*size[0],v.co.y*size[1],v.co.z*size[2]))
        if taper and v.co.z>0: v.co.x*=taper[0]; v.co.y*=taper[1]
    if bevel>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bevel,segments=seg,profile=.5,affect='EDGES')
    o=_new(bm); xf(o,loc,rot); return _finish(o,m)

def cyl(r, h, loc=(0,0,0), m=None, seg=24, r2=None, rot=(0,0,0), bevel=0.0):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r,radius2=r if r2 is None else r2,depth=h)
    if bevel>0:
        e=[e for e in bm.edges if len(e.link_faces)==2 and any(len(f.verts)>4 for f in e.link_faces)]
        bmesh.ops.bevel(bm,geom=e,offset=bevel,segments=2,profile=.5,affect='EDGES')
    o=_new(bm); xf(o,loc,rot); return _finish(o,m)

def ball(r, loc=(0,0,0), m=None, scale=(1,1,1), seg=20, rot=(0,0,0)):
    bm=bmesh.new(); bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=max(6,seg*2//3),radius=r)
    o=_new(bm); xf(o,(0,0,0),(0,0,0),scale); xf(o,loc,rot); return _finish(o,m)

def torus(R, r, loc=(0,0,0), m=None, rot=(0,0,0), seg=28, rs=8):
    bm=bmesh.new(); rings=[]
    for i in range(seg):
        a=2*math.pi*i/seg; ring=[]
        for j in range(rs):
            b=2*math.pi*j/rs; q=R+r*math.cos(b)
            ring.append(bm.verts.new((q*math.cos(a),q*math.sin(a),r*math.sin(b))))
        rings.append(ring)
    for i in range(seg):
        for j in range(rs):
            bm.faces.new((rings[i][j],rings[(i+1)%seg][j],rings[(i+1)%seg][(j+1)%rs],rings[i][(j+1)%rs]))
    o=_new(bm); xf(o,loc,rot); return _finish(o,m)

def lathe(profile, loc=(0,0,0), m=None, seg=32, rot=(0,0,0)):
    """profile: [(radius,z)...] bottom to top"""
    bm=bmesh.new(); rings=[]
    for r,z in profile:
        if r<1e-5: rings.append([bm.verts.new((0,0,z))]*seg)
        else: rings.append([bm.verts.new((r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z)) for i in range(seg)])
    for a,b in zip(rings,rings[1:]):
        for i in range(seg):
            vs=[]
            for v in (a[i],a[(i+1)%seg],b[(i+1)%seg],b[i]):
                if v not in vs: vs.append(v)
            if len(vs)>2: bm.faces.new(vs)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    o=_new(bm); xf(o,loc,rot); return _finish(o,m)

def tube(pts, r, m=None, seg=10, res=6, radii=None):
    cu=bpy.data.curves.new('c','CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=max(1,seg//4); cu.use_fill_caps=True; cu.resolution_u=res
    sp=cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts)-1)
    for i,p in enumerate(pts):
        b=sp.bezier_points[i]; b.co=p; b.handle_left_type=b.handle_right_type='AUTO'
        if radii: b.radius=radii[i]
    o=bpy.data.objects.new('t',cu); bpy.context.scene.collection.objects.link(o)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    n=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(n); bpy.data.objects.remove(o)
    return _finish(n,m)

def text(s, size, loc, m, rot=(math.pi/2,0,0), depth=0.004, bold=0.0):
    cu=bpy.data.curves.new('x','FONT'); cu.body=s; cu.size=size; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.extrude=depth; cu.offset=bold; cu.resolution_u=3
    o=bpy.data.objects.new('x',cu); bpy.context.scene.collection.objects.link(o)
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    n=bpy.data.objects.new('x',me); bpy.context.scene.collection.objects.link(n); bpy.data.objects.remove(o)
    xf(n,loc,rot); return _finish(n,m,30)

def capsule(a,b,ra,rb,seg=16):
    a=Vector(a); b=Vector(b); d=b-a; L=max(d.length,1e-5)
    prof=[]; n=6
    for i in range(n+1):
        t=-math.pi/2+math.pi/2*i/n; prof.append((ra*math.cos(t),ra*math.sin(t)))
    for i in range(n+1):
        t=math.pi/2*i/n; prof.append((rb*math.cos(t),L+rb*math.sin(t)))
    o=lathe(prof,seg=seg); q=d.to_track_quat('Z','Y')
    o.data.transform(Matrix.Translation(a)@q.to_matrix().to_4x4()); return o

def join(objs):
    bm=bmesh.new(); mats=[]
    for o in objs:
        n0=len(bm.faces); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
        mm=o.data.materials[0] if len(o.data.materials) else None
        if mm not in mats: mats.append(mm)
        for f in bm.faces[n0:]: f.material_index=mats.index(mm)
    r=_new(bm)
    for q in mats: r.data.materials.append(q)
    for o in objs: bpy.data.objects.remove(o)
    return r

def blob(objs, m, voxel, smooth=6, ratio=0.35, factor=.5):
    """Fuse overlapping solids into one skin: voxel remesh, relax, decimate."""
    for o in objs: 
        o.data.materials.clear()
    o=join(objs)
    md=o.modifiers.new('r','REMESH'); md.mode='VOXEL'; md.voxel_size=voxel
    s=o.modifiers.new('s','SMOOTH'); s.iterations=smooth; s.factor=factor
    if ratio<1:
        d=o.modifiers.new('d','DECIMATE'); d.ratio=ratio
    apply(o); return _finish(o,m,180)

def b64(a): return base64.b64encode(a.tobytes()).decode()

def export_obj(o, weights=None):
    """-> dict with quantised, de-duplicated, Y-up vertex data"""
    me=o.data; ang=o.get('smooth',40)
    if ang<179:
        try: me.set_sharp_from_angle(angle=math.radians(ang))
        except Exception: pass
    me.calc_loop_triangles()
    nl=len(me.loops); co=np.empty(len(me.vertices)*3,'f4'); me.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    nr=np.empty(nl*3,'f4'); me.corner_normals.foreach_get('vector',nr); nr=nr.reshape(-1,3)
    nt=len(me.loop_triangles); tl=np.empty(nt*3,'i4'); me.loop_triangles.foreach_get('loops',tl)
    tm=np.empty(nt,'i4'); me.loop_triangles.foreach_get('material_index',tm)
    lv=np.empty(nl,'i4'); me.loops.foreach_get('vertex_index',lv)
    cols=[]
    for q in me.materials:
        c,pid,glow=(q.name.split('|') if q else ('#cccccc','0','0')); cols.append((*hexrgb(c),int(pid)|(128 if int(glow[0]) else 0)))
    if not cols: cols=[(200,200,200,0)]
    cols=np.array(cols,'i4'); vc=cols[np.repeat(tm,3)]
    vi=lv[tl]; P=co[vi]; N=nr[tl]
    P=np.stack([P[:,0],P[:,2],-P[:,1]],1); N=np.stack([N[:,0],N[:,2],-N[:,1]],1)
    lo=P.min(0); hi=P.max(0); ext=np.maximum(hi-lo,1e-6)
    Pq=np.round((P-lo)/ext*65535).astype('u2'); Nq=np.clip(np.round(N*127),-127,127).astype('i1')
    key=np.concatenate([Pq.astype('i4'),Nq.astype('i4'),vc],1)
    if weights is not None: key=np.concatenate([key,vi[:,None]],1)
    u,first,inv=np.unique(key,axis=0,return_index=True,return_inverse=True); inv=inv.reshape(-1)
    d=dict(n=len(u),min=[float(x) for x in lo],ext=[float(x) for x in ext],p=b64(Pq[first]),nr=b64(Nq[first]),c=b64(vc[first].astype('u1')),
           i=b64(inv.astype('u4' if len(u)>65535 else 'u2')),wide=len(u)>65535)
    if weights is not None:
        J,W=weights; d['j']=b64(J[vi][first].astype('u1')); d['w']=b64(W[vi][first].astype('u1'))
    return d

def seg_weights(o, bones, blend, force=None):
    """bones: [(name,parent,head,tail)]. Nearest-segment skinning."""
    co=np.array([v.co for v in o.data.vertices]); D=[]
    for _,_,a,b in bones:
        a=np.array(a);b=np.array(b);d=b-a; t=np.clip(((co-a)@d)/(d@d),0,1); D.append(np.linalg.norm(co-(a+t[:,None]*d),axis=1))
    D=np.stack(D,1)
    if force is not None: 
        D[:]=9; D[:,force]=0
    w=np.clip(1-(D-D.min(1,keepdims=True))/blend,0,1)**2
    J=np.argsort(-w,1)[:,:4]; W=np.take_along_axis(w,J,1); W=W/W.sum(1,keepdims=True)
    Wq=np.floor(W*255).astype('i4'); Wq[:,0]+=255-Wq.sum(1)
    return J,Wq

def asset(name, parts, bones=None):
    """parts: {name: obj | (obj, pivot) | (obj,'skin',weights)}"""
    out={}
    for k,v in parts.items():
        if isinstance(v,tuple) and v[1]=='skin': out[k]=export_obj(v[0],v[2])
        else:
            o,piv=(v if isinstance(v,tuple) else (v,(0,0,0)))
            xf(o,tuple(-x for x in piv)); e=export_obj(o); e['pivot']=[piv[0],piv[2],-piv[1]]; out[k]=e
    a=dict(parts=out)
    if bones: a['bones']=[dict(n=n,p=p,h=[h[0],h[2],-h[1]],t=[t[0],t[2],-t[1]]) for n,p,h,t in bones]
    ASSETS[name]=a
    print('ASSET',name,sum(p['n'] for p in out.values()),'verts',{k:len(p['i'])*3//4//(4 if p['wide'] else 2)//3 for k,p in out.items()})

def save(path):
    with open(path,'w') as f:
        f.write('[\n'+',\n'.join(json.dumps(dict(name=k,**v),separators=(',',':')) for k,v in ASSETS.items())+'\n]')
    print('SAVED',path,os.path.getsize(path)//1024,'KB')

def preview(path, cam=(1,-1.6,1), look=(0,0,0), ortho=None, res=(900,700)):
    """Workbench render for checking a model by eye."""
    s=bpy.context.scene; s.render.engine='BLENDER_WORKBENCH'; s.display.shading.light='STUDIO'; s.display.shading.color_type='MATERIAL'
    s.display.shading.show_cavity=True; s.display.shading.show_object_outline=True
    c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); s.collection.objects.link(co)
    co.location=cam; co.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat('-Z','Y').to_euler()
    if ortho: c.type='ORTHO'; c.ortho_scale=ortho
    s.camera=co; s.render.resolution_x,s.render.resolution_y=res; s.render.filepath=path; bpy.ops.render.render(write_still=True)
