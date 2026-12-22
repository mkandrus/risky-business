import json,math,urllib.request,sys
# usage: python3 -I assets-src/maps/fetch.py <lat> <lon> <radius m> <out folder>
import os
la,lo,R=[float(v) for v in sys.argv[1:4]]; W=sys.argv[4]; os.makedirs(W,exist_ok=True); UA={'User-Agent':'map-research/0.1'}
g=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
d=R/111320; e=d/math.cos(math.radians(la)); E=json.loads(g(f'https://api.openstreetmap.org/api/0.6/map.json?bbox={lo-e:.5f},{la-d:.5f},{lo+e:.5f},{la+d:.5f}'))['elements']
N={q['id']:(q['lon'],q['lat']) for q in E if q['type']=='node'}; kx=111320*math.cos(math.radians(la)); xy=lambda i:((N[i][0]-lo)*kx,(N[i][1]-la)*111320)
# height of the land: open terrain tiles (elevation packed into RGB)
z=15; n=2**z; tx=(lo+180)/360*n; ty=(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n; open(W+'/t.png','wb').write(g(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{int(tx)}/{int(ty)}.png'))
B=[];S=[];P=[]
WY={q['id']:q for q in E if q['type']=='way'}
def rings(r):
    '''join the pieces of a big building's outline end to end'''
    L=[list(WY[m['ref']]['nodes']) for m in r['members'] if m['type']=='way' and m['role']!='inner' and m['ref'] in WY]; out=[]
    while L:
        c=L.pop()
        while c[0]!=c[-1]:
            k=next((i for i,x in enumerate(L) if c[-1] in(x[0],x[-1])),None)
            if k is None: break
            x=L.pop(k); c+=x[1:] if x[0]==c[-1] else x[::-1][1:]
        if c[0]==c[-1] and len(c)>3 and all(i in N for i in c): out.append(c)
    return out
info=lambda t:dict(h=t.get('height'),l=t.get('building:levels'),name=t.get('name'),kind=t.get('building','yes'),mat=t.get('building:material'),col=t.get('building:colour'),lay=t.get('layer'),roof=t.get('roof:shape'))
done=set()
for q in E:
    if q['type']=='relation' and 'building' in q.get('tags',{}):
        for c in rings(q): B.append(dict(p=[xy(i) for i in c[:-1]],**info(q['tags'])))
        done|={m['ref'] for m in q['members']}
for q in E:
    t=q.get('tags',{})
    if q['type']=='way' and 'building' in t and q['id'] not in done and all(i in N for i in q['nodes']): B.append(dict(p=[xy(i) for i in q['nodes'][:-1]],h=t.get('height'),l=t.get('building:levels'),name=t.get('name'),kind=t['building'],mat=t.get('building:material'),col=t.get('building:colour'),part=t.get('building:part'),lay=t.get('layer'),roof=t.get('roof:shape')))
    elif q['type']=='way' and 'highway' in t: S.append(dict(p=[xy(i) for i in q['nodes'] if i in N],k=t['highway'],area=t.get('area')=='yes' or (q['nodes'][0]==q['nodes'][-1] and t['highway'] in('pedestrian','footway')),name=t.get('name'),cov=t.get('tunnel')=='building_passage' or t.get('covered') in('yes','arcade') or t.get('tunnel')=='yes',layer=int(float(t.get('layer',0))),surf=t.get('surface'),w=t.get('width')))
    elif q['type']=='node' and ('shop' in t or 'amenity' in t or t.get('natural')=='tree' or t.get('historic')): P.append(dict(p=xy(q['id']),k=t.get('shop') or t.get('amenity') or t.get('natural') or 'historic',name=t.get('name')))
json.dump(dict(centre=[la,lo],radius=R,B=B,S=S,P=P,tile=[tx%1*256,ty%1*256,kx*360/n/256,z]),open(W+'/map.json','w')); print(len(B),'buildings',len(S),'streets',len(P),'things'); print('named streets:',sorted({s['name'] for s in S if s['name']})[:14]); print('places:',[p['name'] for p in P if p['name']][:12])
