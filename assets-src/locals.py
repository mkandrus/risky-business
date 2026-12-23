# Light bodies for the townspeople: heads, hands and shoes of the kids with far fewer triangles. Clothes and hair are made in the game (game/js/locals.js).
#   /Applications/Blender.app/Contents/MacOS/Blender -b -noaudio -P assets-src/locals.py -- "$PWD/game/data"
import bpy, json, base64, sys, os
import numpy as np
from mathutils import Vector
D=sys.argv[sys.argv.index('--')+1]; OUT={}
def raw(s,t): return np.frombuffer(base64.b64decode(s),t)
def crew(n):
    d=json.load(open(f'{D}/crew_{n}.json')); return d[0] if isinstance(d,list) else d
def read(p):
    n=p['n']; P=raw(p['p'],'u2').reshape(n,-1)[:,:3]/65535*np.array(p['ext'])+np.array(p['min']) if len(raw(p['p'],'u2'))==n*3 else None
    if P is None: P=raw(p['p'],'u2')[:n*3].reshape(n,3)/65535*np.array(p['ext'])+np.array(p['min'])
    c=raw(p['c'],'u1'); C=c.reshape(n,len(c)//n)[:,:3]; I=raw(p['i'],'u4' if p['wide'] else 'u2').reshape(-1,3); return P,C/255.,I
def lighten(name,parts,keep,want):
    """parts: [(P,C,I)]. keep(P) -> which corners. want: about how many triangles"""
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    A=[];K=[];F=[];b=0
    for P,C,I in parts:
        m=keep(P); I=I[m[I].all(1)]; A.append(P);K.append(C);F.append(I+b);b+=len(P)
    A=np.concatenate(A);K=np.concatenate(K);F=np.concatenate(F)
    me=bpy.data.meshes.new(name); me.from_pydata(A.tolist(),[],F.tolist()); a=me.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([K,np.ones((len(K),1))],1).astype('f4').ravel())
    o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o
    w=o.modifiers.new('w','WELD'); w.merge_threshold=.0004; d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,want/max(1,len(F)))
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); used=sorted({v for t in e.loop_triangles for v in t.vertices}); ix={v:i for i,v in enumerate(used)}
    P=np.array([e.vertices[v].co[:] for v in used]); N=np.array([e.vertices[v].normal[:] for v in used]); C=np.array([e.color_attributes['Col'].data[v].color[:3] for v in used]); I=np.array([[ix[v] for v in t.vertices] for t in e.loop_triangles],'u2')
    lo=P.min(0); ext=np.maximum(P.max(0)-lo,1e-5); b6=lambda q:base64.b64encode(q.tobytes()).decode()
    OUT[name]=dict(n=len(P),min=[round(float(v),5) for v in lo],ext=[round(float(v),5) for v in ext],p=b6(np.round((P-lo)/ext*65535).astype('u2')),nr=b6(np.round(np.clip(N,-1,1)*127).astype('i1')),c=b6(np.round(np.clip(C,0,1)*255).astype('u1')),i=b6(I),wide=False)
    print('PART',name,len(P),'corners',len(I),'triangles',[round(float(v),3) for v in lo],[round(float(v),3) for v in lo+ext])
K={n:crew(n) for n in ('you','juno','guard')}
for n in K: lighten('head_'+n,[read(K[n]['parts']['head']),read(K[n]['parts']['neck'])],lambda P:P[:,1]>1.40,3000)
lighten('handL',[read(K['you']['parts']['limbs'])],lambda P:(P[:,0]>.47)&(P[:,1]>.7),700)
lighten('shoeL',[read(K['you']['parts']['shoes'])],lambda P:P[:,0]>0,700)
json.dump(OUT,open(D+'/locals.json','w'),separators=(',',':')); print('PART size',os.path.getsize(D+'/locals.json')//1024,'KB')
