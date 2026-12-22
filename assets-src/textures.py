# Prepare web-sized texture sets. "Tintable" ones become neutral so vertex colour can paint them.
import subprocess, sys, os, numpy as np, concurrent.futures as cf
SRC,OUT=sys.argv[1],sys.argv[2]; os.makedirs(OUT,exist_ok=True)
T=dict(floor=('concrete_floor_worn_001',.62),pave=('concrete_pavement',.55),conc=('concrete_wall_006',.60),crack=('cracked_concrete_wall',None),asphalt=('worn_asphalt',.33),
 plaster=('painted_plaster_wall',.86),damaged=('damaged_plaster',None),corr=('corrugated_iron_02',.80),wcorr=('worn_corrugated_iron',.74),shutter=('painted_metal_shutter',.78),cobble=('cobblestone_floor_08',None),
 roof=('clay_roof_tiles_02',None),brick=('red_brick_plaster_patch_02',None),block=('concrete_block_wall',.68),wood=('wood_planks_dirt',.55),rust=('rusty_painted_metal',.62),tiles=('marble_tiles',None),

 rubble=('plaster_stone_wall_02',None),ashlar=('white_sandstone_blocks_02',.72),slabs=('rectangular_paving',.60),herring=('herringbone_pavement',None),
 denim=('denim_fabric_04',.80),jersey=('cotton_jersey',.86),cord=('ribbed_corduroy',.80))
def rd(f,n):
    b=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-vf',f'scale={n}:{n}','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True,check=True).stdout
    return np.frombuffer(b,'u1').reshape(n,n,3).astype('f4')/255
def wr(a,f,q):
    n=a.shape[0]; subprocess.run(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{n}x{n}','-i','-','-q:v',str(q),'-pix_fmt','yuvj420p',f],input=(np.clip(a,0,1)*255+.5).astype('u1').tobytes(),check=True)
def go(k):
    s,g=T[k]; d=rd(f'{SRC}/{s}_Diffuse.jpg',1024)
    if g:
        l=d@np.array([.3,.59,.11],'f4'); sat=.25 if k in('floor','pave','conc','asphalt','block','wood','rust','wcorr') else .06
        d=l[...,None]+(d-d.mean((0,1))-(l-l.mean())[...,None]+0)*sat; m=l.mean(); d=(d-m)*1.12*(g/m)**.6+g
    wr(d,f'{OUT}/{k}_c.jpg',4); wr(rd(f'{SRC}/{s}_nor_gl.jpg',1024 if k in('floor','asphalt','plaster','corr','wcorr','cobble','brick','rubble','ashlar') else 512),f'{OUT}/{k}_n.jpg',4); wr(rd(f'{SRC}/{s}_arm.jpg',512),f'{OUT}/{k}_r.jpg',5)
with cf.ThreadPoolExecutor(6) as ex: list(ex.map(go,T))
