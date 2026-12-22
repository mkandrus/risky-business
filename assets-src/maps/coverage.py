import json,urllib.request,time
P={'Perugia old town':(43.1107,12.3890),'Valparaiso Cerro Alegre':(-33.0417,-71.6278),'Bangkok Chinatown':(13.7405,100.5085),'Seattle Capitol Hill':(47.6145,-122.3205),'Tokyo Shimokitazawa':(35.6617,139.6668)}
import math
for k,(la,lo) in P.items():
    d=.0011; e=d/math.cos(math.radians(la)); u=f'https://api.openstreetmap.org/api/0.6/map.json?bbox={lo-e:.5f},{la-d:.5f},{lo+e:.5f},{la+d:.5f}'
    try: E=json.loads(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'map-research/0.1'}),timeout=40).read())['elements']
    except Exception as x: print(k,x); continue
    T=[(q['type'],q.get('tags',{})) for q in E]; b=[t for y,t in T if y!='node' and ('building' in t or 'building:part' in t)]
    print(k,{'buildings':len(b),'height/levels':sum('height' in t or 'building:levels' in t for t in b),'roof':sum('roof:shape' in t for t in b),'colour/material':sum(any(c in t for c in('building:colour','building:material','building:color')) for t in b),'streets':sum(y=='way' and 'highway' in t for y,t in T),'steps':sum(t.get('highway')=='steps' for _,t in T),'trees':sum(t.get('natural')=='tree' for _,t in T),'lamps/bins/benches':sum(t.get('highway')=='street_lamp' or t.get('amenity') in('waste_basket','bench') for _,t in T),'named shops etc':sum('name' in t and any(c in t for c in('shop','amenity')) for _,t in T)}); time.sleep(1)
