# Pack the small texture files into one download: game/data/textures.json, one record per line.
import base64,glob,json,os
fs=sorted(glob.glob('textures-src/tex/*.jpg')+glob.glob('textures-src/ph/*.jpg'))
with open('game/data/textures.json','w') as f: f.write('[\n'+',\n'.join(json.dumps(dict(name='data/'+os.path.relpath(p,'textures-src'),jpg=base64.b64encode(open(p,'rb').read()).decode())) for p in fs)+'\n]')
print(len(fs),'textures',os.path.getsize('game/data/textures.json')//1024,'KB')
