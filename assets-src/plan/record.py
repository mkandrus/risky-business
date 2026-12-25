# Reads the plan of the big Valparaíso without Blender: runs assets-src/valparaiso.py with a place that draws nothing and writes every call down.
#   python assets-src/plan/record.py      -> assets-src/plan/valparaiso.calls.json
# One line per call: kind (whole, facade, stairs, box, ...), its numbers (a, k), the line of the script, and the little maker it was in (by).
# Everything up to "the city beyond" is read. The far hills need Blender's noise, and our own kit draws those.
import sys, os, json, inspect
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=os.path.dirname(HERE)
sys.dont_write_bytecode=True; sys.path[:0]=[os.path.join(HERE,'stub'),SRC]
import place
KITS=('toys','hillkit','lifekit','streetkit','yardkit')
for m in KITS:
    M=__import__(m)
    for n,f in list(vars(M).items()):
        if inspect.isfunction(f) and f.__module__==m and not n.startswith('_') and list(inspect.signature(f).parameters)[:1]==['P']:
            def wrap(f=f,n=n):
                def g(P,*a,**k): # the piece itself is written down, not the hundred boxes it is made of
                    place.note(n,a,k); place.D[0]+=1
                    try: return f(P,*a,**k)
                    finally: place.D[0]-=1
                return g
            w=wrap()
            for q in KITS:
                if q in sys.modules and getattr(sys.modules[q],n,None) is f: setattr(sys.modules[q],n,w)
src=open(os.path.join(SRC,'valparaiso.py'),encoding='utf8').read().split('# ---------- the city beyond')[0].replace('sys.path.insert(0, os.path.dirname(__file__))','0')
sys.argv=['x','--','','','','.5','40']
exec(compile(src,'valparaiso.py','exec'),{'__name__':'plan'})
json.dump(dict(surf=place.P0.surf,calls=place.LOG),open(os.path.join(HERE,'valparaiso.calls.json'),'w',encoding='utf8'),separators=(',',':'))
print(len(place.LOG),'calls')
