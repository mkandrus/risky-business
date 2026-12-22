#!/bin/zsh
# shrink prop textures used by the places. $1 = Poly Haven folder
mkdir -p textures-src/ph
python3 - "$1" <<'PY'
import json,glob,os,subprocess,sys,concurrent.futures as cf
ph=sys.argv[1]; names=set()
for f in glob.glob('game/data/*.json'):
    d=json.load(open(f))
    if isinstance(d,dict) and 'mesh' in d: names|={k.split('ph:')[1] for k in d['mesh'] if 'ph:' in k}
J=[]
for n in names:
    a,m=n.split('/')
    for tag,out,q in (('diff','c',4),('nor_gl','n',4),('arm','r',5)):
        o=f'textures-src/ph/{m}_{out}.jpg'; s=f'{ph}/{a}/textures/{m}_{tag}_1k.jpg'
        if os.path.exists(o): continue
        if os.path.exists(s): J.append(['-i',s,'-vf','scale=512:512','-q:v',str(q),o])
        else: print('no',tag,'for',m); J.append(['-f','lavfi','-i','color=c='+{'c':'0x8a8f92','n':'0x8080ff','r':'0xffa000'}[out]+':s=8x8','-frames:v','1','-q:v','2',o])
with cf.ThreadPoolExecutor(8) as ex: list(ex.map(lambda c:subprocess.run(['ffmpeg','-y','-loglevel','error',*c],check=True),J))
PY
du -sh textures-src/ph
