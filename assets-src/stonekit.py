# Dress plain blocks as an old town. The layout stays a list of axis-aligned boxes; this draws walls on them, and only the parts somebody could ever see.
#   w = Walls(P, boxes, eyes); w.paint(style)        boxes: (surface, x0, x1, y0, y1, z0, z1, tint)
# Everything else here hangs on a wall. A wall is said like this: ax 'x' (it runs along x, and stands at z = face) or 'z' (runs along z, at x = face),
# s = which way it looks (+1 or -1), then u along the wall and v up, in town coordinates.
# Nothing is given a surface name through the solid calls: trim gets its shape from Place.seal(), so the layout's own solids stay the same.
import math, random
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import place
from streetkit import tube, egg, lathe, grid, ring as hoop, disc
place.TILE.update(cotto=1.7, mattone=2.0, coppi=2.6, ashlar=2.4, slabs=3.0, rubble=2.6)
R = random.Random(11)
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, t): return '#%02x%02x%02x' % tuple(round(p + (q - p) * t) for p, q in zip(rgb(a), rgb(b)))
def vary(c, k=.05): t = R.uniform(-k, k); return mix(c, '#ffffff' if t > 0 else '#000000', abs(t))
at = lambda ax, face, s, u, v, d=0: (u, v, face + s * d) if ax == 'x' else (face + s * d, v, u)
nrm = lambda ax, s: (0, 0, s) if ax == 'x' else (s, 0, 0)

WOODY = lambda c: mix(c, '#ffffff', .64)   # the wood texture is dark, so its tints start paler
def quad(P, tex, tint, pts, n, shade=None):
    """a flat face that looks along n, whichever way round the corners were given"""
    a, b, c = (Vector(p) for p in pts[:3])
    if (b - a).cross(c - a).dot(Vector(n)) < 0: pts = pts[::-1]; shade = shade[::-1] if shade else None
    P.poly(tex, tint, pts, n=n, shade=shade)
def plate(P, w, u0, u1, v0, v1, d0, d1, tex, tint, sides='lrtb', name=None, shade=1):
    """a flat thing on a wall, from d0 to d1 in front of it. sides: which edges to draw"""
    ax, face, s = w; u0, u1 = sorted((u0, u1)); v0, v1 = sorted((v0, v1)); f = lambda u, v, d: at(ax, face, s, u, v, d); N = nrm(ax, s); U = (1, 0, 0) if ax == 'x' else (0, 0, 1); neg = tuple(-q for q in U); k = [shade] * 4
    P.mute += 1; quad(P, tex, tint, [f(u0, v0, d1), f(u1, v0, d1), f(u1, v1, d1), f(u0, v1, d1)], N, k)
    if d1 - d0 > .004:
        if 'l' in sides: quad(P, tex, tint, [f(u0, v0, d0), f(u0, v0, d1), f(u0, v1, d1), f(u0, v1, d0)], neg, k)
        if 'r' in sides: quad(P, tex, tint, [f(u1, v0, d0), f(u1, v0, d1), f(u1, v1, d1), f(u1, v1, d0)], U, k)
        if 't' in sides: quad(P, tex, tint, [f(u0, v1, d0), f(u1, v1, d0), f(u1, v1, d1), f(u0, v1, d1)], (0, 1, 0), k)
        if 'b' in sides: quad(P, tex, tint, [f(u0, v0, d0), f(u1, v0, d0), f(u1, v0, d1), f(u0, v0, d1)], (0, -1, 0), k)
    P.mute -= 1
    if d1 > .015 or name:
        d1 = max(d1, .02); c = at(ax, face, s, (u0 + u1) / 2, (v0 + v1) / 2, d1 / 2); h = ((u1 - u0) / 2, (v1 - v0) / 2, d1 / 2) if ax == 'x' else (d1 / 2, (v1 - v0) / 2, (u1 - u0) / 2)
        P.part(name, dict(t='box', c=list(c), h=[max(q, .004) for q in h], r=[0, 0, 0]))

# ---- walls ----
class Walls:
    def __init__(s, P, boxes, eyes):
        s.P = P; s.B = boxes; V = []; F = []
        for b in boxes:
            _, x0, x1, y0, y1, z0, z1, _ = b; k = len(V); V += [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]; F += [tuple(k + i for i in f) for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
        s.tree = BVHTree.FromPolygons(V, F); inside = lambda p: any(b[1] < p[0] < b[2] and b[3] < p[1] < b[4] and b[5] < p[2] < b[6] for b in boxes)
        s.eyes = [Vector(p) for p in eyes if not inside(p)]; R.shuffle(s.eyes); s.kept = s.lost = 0; s.faces = []
    def seen(s, p, n):
        p = Vector(p) + Vector(n) * .02
        for e in s.eyes:
            d = e - p
            if d.dot(n) <= 0: continue
            L = d.length; h = s.tree.ray_cast(p, d / L, L)
            if h[0] is None: return True
        return False
    def floor(s, x, z, top, names):
        """the highest floor under a point"""
        y = [b[4] for b in s.B if b[0] in names and b[1] - .01 <= x <= b[2] + .01 and b[5] - .01 <= z <= b[6] + .01 and b[4] <= top + .01]; return max(y) if y else None
    def cells(s, cuts, most=2.6):
        """every face, cut where another box covers it. Yields a face with a list of its bare, visible cells"""
        for i, b in enumerate(s.B):
            surf, *q, tint = b; lo, hi = q[0::2], q[1::2]
            for a in range(3):
                U, V = ((2, 1), (0, 2), (0, 1))[a]
                for g in (-1, 1):
                    pl = hi[a] if g > 0 else lo[a]; pr = pl + g * .002; O = []
                    for j, o in enumerate(s.B):
                        if j == i: continue
                        ol, oh = o[1:7:2], o[2:7:2]
                        if ol[a] < pr < oh[a] and ol[U] < hi[U] and oh[U] > lo[U] and ol[V] < hi[V] and oh[V] > lo[V]: O.append((ol[U], oh[U], ol[V], oh[V]))
                        elif j < i and abs((oh if g > 0 else ol)[a] - pl) < 1e-6 and ol[U] < hi[U] and oh[U] > lo[U] and ol[V] < hi[V] and oh[V] > lo[V]: O.append((ol[U], oh[U], ol[V], oh[V]))   # two faces in one plane: the first box draws it
                    def lines(L, H, E):
                        e = sorted({L, H} | {round(v, 4) for v in E if L + .004 < v < H - .004}); out = []
                        for p, r in zip(e, e[1:]): n = max(1, math.ceil((r - p) / most)); out += [p + (r - p) * k / n for k in range(n)]
                        return out + [H]
                    us = lines(lo[U], hi[U], [v for o in O for v in o[:2]]); vs = lines(lo[V], hi[V], [v for o in O for v in o[2:]] + list(cuts.get(surf, ()) if a != 1 else ()))
                    P3 = lambda u, v: tuple(pl if k == a else u if k == U else v for k in range(3)); N = [0, 0, 0]; N[a] = g; C = []
                    for u0, u1 in zip(us, us[1:]):
                        for v0, v1 in zip(vs, vs[1:]):
                            um, vm = (u0 + u1) / 2, (v0 + v1) / 2
                            if u1 - u0 < 1e-5 or v1 - v0 < 1e-5 or any(o[0] < um < o[1] and o[2] < vm < o[3] for o in O): continue
                            e = .06
                            if any(s.seen(P3(u, v), N) for u, v in ((um, vm), (u0 + (u1 - u0) * e, v0 + (v1 - v0) * e), (u1 - (u1 - u0) * e, v1 - (v1 - v0) * e), (u0 + (u1 - u0) * e, v1 - (v1 - v0) * e), (u1 - (u1 - u0) * e, v0 + (v1 - v0) * e))): C.append((u0, u1, v0, v1)); s.kept += 1
                            else: s.lost += 1
                    if C: yield dict(surf=surf, tint=tint, a=a, g=g, pl=pl, P3=P3, n=tuple(N), C=C, lo=lo, hi=hi, U=U, V=V)
    def emit(s, f, C, tex, tint, d=0, shade=None):
        """cells of one face as one sheet with shared corners: one piece in the light map"""
        m = s.P.mesh(tex); t = place.TILE.get(tex, 1); c = [v / 255 for v in rgb(tint)]; n = f['n']; K = {}; flip = {0: f['g'] > 0, 1: f['g'] > 0, 2: f['g'] < 0}[f['a']]
        def vert(u, v):
            k = (round(u, 4), round(v, 4))
            if k not in K:
                p = f['P3'](u, v); p = tuple(p[i] + n[i] * d for i in range(3)); q = shade(u, v) if shade else 1; K[k] = len(m['p']); m['p'].append(p); m['n'].append(n); m['c'].append(tuple(x * q for x in c))
                m['uv'].append((p[0] / t, -p[2] / t) if f['a'] == 1 else ((-p[2] * f['g'] if f['a'] == 0 else p[0] * f['g']) / t, p[1] / t))
            return K[k]
        for u0, u1, v0, v1 in C: q = [vert(u0, v0), vert(u1, v0), vert(u1, v1), vert(u0, v1)]; m['f'].append(tuple(q[::-1] if flip else q))
    def paint(s, style, floors, cuts={}):
        """style(face) -> dict(tex, tint, base=(tex, tint, height, raggedness), patch=(tex, tint, how many per 10 m2), top=...) or None to leave it"""
        for f in s.cells(cuts):
            k = style(f)
            if not k: continue
            s.faces.append(f); s.emit(f, f['C'], k['tex'], k['tint'], shade=k.get('shade'))
            if f['a'] == 1: continue
            along = lambda u, o=.3: (f['P3'](u, 0)[0] + f['n'][0] * o, f['P3'](u, 0)[2] + f['n'][2] * o)
            bare = lambda u, v: any(c[0] <= u <= c[1] and c[2] <= v <= c[3] for c in f['C'])
            f['bare'] = bare; f['wall'] = k['tint']
            if k.get('base'): s.foot(f, k['base'], floors, along, bare)
            if k.get('patch'):
                tex, tint, dens = k['patch']; A = sum((c[1] - c[0]) * (c[3] - c[2]) for c in f['C'])
                for _ in range(int(A * dens / 10 + R.random())):
                    r = R.uniform(.22, .75); u = R.uniform(f['lo'][f['U']], f['hi'][f['U']]); v = R.uniform(f['lo'][1], f['hi'][1])
                    if all(bare(u + a * r * 1.35, v + b * r) for a in (-1, 0, 1) for b in (-1, 0, 1)): s.blob(f, u, v, r, tex, tint, k['tint'])
    def foot(s, f, base, floors, along, bare):
        """brick or stone at the foot of a plastered wall. The plaster above it has come away brick by brick, so its edge has little steps in it.
        Neighbours share corners, so the whole foot is one piece in the light map"""
        tex, tint, h, rag = base; U0, U1 = f['lo'][f['U']], f['hi'][f['U']]; m = s.P.mesh(tex); t = place.TILE.get(tex, 1); flip = f['a'] == 0 and f['g'] > 0 or f['a'] == 2 and f['g'] < 0; ST = .075; k0, k1 = R.uniform(0, 6), R.uniform(0, 6); us = [U0]
        while us[-1] < U1 - (1.5 if rag < .1 else .45): us.append(us[-1] + (1.2 if rag < .1 else R.choice((.24, .36, .36, .48, .60))))
        us.append(U1); lim = f['hi'][1]; jag = 0; at_ = lambda u: s.floor(*along(min(max(u, U0 + .02), U1 - .02)), lim, floors); S = []; H = {}
        def smooth(u): q = [v for v in (at_(u + e) for e in (-.75, -.5, -.25, -.1, 0, .1, .25, .5, .75)) if v is not None]; return sum(q) / len(q) if q else -99
        wave = lambda u: .7 * rag * (.55 * math.sin(u * 1.1 + k0) + .45 * math.sin(u * 2.7 + k1)) if rag >= .1 else 0
        for i, (a, b) in enumerate(zip(us, us[1:])):
            um = (a + b) / 2; ys = [q for q in (at_(a + .02), at_(um), at_(b - .02)) if q is not None]; S.append(None)
            if not ys: continue
            jag = max(-1, min(1, jag + R.choice((-1, 0, 0, 1)))) if rag >= .1 else 0; lo = max(f['lo'][1], min(ys) - .02); T = [min(lim, smooth(u) + h + wave(u) + jag * ST) for u in (a, b)]
            if min(T) < lo + .4 or not bare(um, min(lim - .05, lo + .3)) or not bare(um, min(T) - .06): continue
            S[-1] = (a, b, lo, *(round(v, 4) for v in T))
            for u, v in ((a, T[0]), (b, T[1])): H.setdefault(u, set()).update((round(lo, 4), round(lo + .32, 4), round(v, 4)))
        K = {}; c = [v / 255 for v in rgb(tint)]
        def vert(u, v, q):
            if (u, v) not in K: p = f['P3'](u, v); p = tuple(p[i] + f['n'][i] * .006 for i in range(3)); K[u, v] = len(m['p']); m['p'].append(p); m['n'].append(f['n']); m['c'].append(tuple(x * q for x in c)); m['uv'].append(((-p[2] * f['g'] if f['a'] == 0 else p[0] * f['g']) / t, p[1] / t))
            return K[u, v]
        for q in S:
            if not q: continue
            a, b, lo, ta, tb = q; mid = round(lo + .32, 4); lo = round(lo, 4)
            for (l0, l1), (r0, r1) in (((lo, mid), (lo, mid)), ((mid, ta), (mid, tb))):
                sh = lambda v: .66 + .34 * min(1, max(0, (v - lo) / .34)); L = [vert(a, v, sh(v)) for v in sorted(H[a]) if l0 - 1e-6 <= v <= l1 + 1e-6]; Q = [vert(b, v, sh(v)) for v in sorted(H[b]) if r0 - 1e-6 <= v <= r1 + 1e-6]; z = Q + L[::-1]; m['f'].append(tuple(z[::-1] if flip else z))
            if rag >= .1 and max(ta, tb) + .08 < lim: e = [f['P3'](u, v) for u, v in ((a, ta - .01), (b, tb - .01), (b, tb + R.uniform(.02, .05)), (a, ta + R.uniform(.02, .05)))]; s.P.mute += 1; quad(s.P, 'plaster', mix(f['wall'], '#ffffff', .22), [tuple(p[i] + f['n'][i] * .003 for i in range(3)) for p in e], f['n']); s.P.mute -= 1
    def blob(s, f, u, v, r, tex, tint, wall):
        """plaster that fell off: rows of brick show, each row a little longer or shorter than the last"""
        s.P.mute += 1; n = max(3, round(r * 1.1 / .075)); a = b = r * .5
        for i in range(n):
            q = math.sin(math.pi * (i + .7) / (n + .4)); a = max(.06, r * q * R.uniform(.75, 1.15)); b = max(.06, r * q * R.uniform(.75, 1.15)); y = v + (i - n / 2) * .075
            for k, d, tx, c in ((.035, .003, 'plaster', mix(wall, '#ffffff', .25)), (0, .006, tex, tint)): quad(s.P, tx, c, [tuple(p + g * d for p, g in zip(f['P3'](uu, vv), f['n'])) for uu, vv in ((u - a - k, y - k), (u + b + k, y - k), (u + b + k, y + .0752 + k), (u - a - k, y + .0752 + k))], f['n'])
        s.P.mute -= 1

# ---- things on walls ----
STONE = '#dfcfb4'
def surround(P, w, u, half, v0, v1, tint=STONE, wide=.13, out=.10, sill=True, keyed=False):
    """dressed stone round an opening"""
    plate(P, w, u - half - wide, u - half, v0, v1, 0, out, 'plaster', vary(tint), 'lr'); plate(P, w, u + half, u + half + wide, v0, v1, 0, out, 'plaster', vary(tint), 'lr')
    plate(P, w, u - half - wide - .03, u + half + wide + .03, v1, v1 + wide * 1.25, 0, out + .015, 'plaster', vary(tint))
    if sill: plate(P, w, u - half - wide - .06, u + half + wide + .06, v0 - .09, v0, 0, out + .05, 'plaster', vary(tint))
    if keyed: plate(P, w, u - .09, u + .09, v1 - .02, v1 + wide * 1.7, 0, out + .045, 'plaster', vary(tint))
FRAME = '#5b4a3a'
def leaf(P, w, u0, u1, v0, v1, d0, d1, tint, name=None):
    """one louvred shutter: slats inside a frame"""
    plate(P, w, u0, u1, v0, v1, d0, d1, 'shutter', tint, name=name); e = .055; k = mix(tint, '#ffffff', .10)
    for a, b, c, d in ((u0, u0 + e, v0, v1), (u1 - e, u1, v0, v1), (u0 + e, u1 - e, v1 - e, v1), (u0 + e, u1 - e, v0, v0 + e * 1.4), (u0 + e, u1 - e, (v0 + v1) / 2 - e / 2, (v0 + v1) / 2 + e / 2)): plate(P, w, a, b, c, d, d1, d1 + .003, 'paint', k, '')
def window(P, w, u, v0, v1, half, name=None, shut='open', green='#7d9682', trim=STONE, d=.0, bars=False, curtain=None, lit=False, box=None):
    """a window. d: how far the glass stands out (the layout's own panes are 6 cm thick: use .03). shut: open, half (one closed), closed, none"""
    g = d + .014; plate(P, w, u - half, u + half, v0, v1, 0, g, 'glass', '#2a3238' if not lit else '#8a6a3c', '', name=name); fr = .05; k = FRAME if R.random() < .5 else '#d8cfba'
    if curtain is None: curtain = R.choice((None, '#e8e0d0', '#d9cdb8', '#c9d2cf'))
    if curtain and shut != 'closed':
        for a, b in ((-half, -half * .45), (half * .5, half)): plate(P, w, u + a, u + b, v0 + .05, v1, g, g + .003, 'matte', curtain, '', shade=.62)
    for a, b, c, e in ((-half, half, v0, v0 + fr), (-half, half, v1 - fr, v1), (-half, -half + fr, v0 + fr, v1 - fr), (half - fr, half, v0 + fr, v1 - fr), (-.03, .03, v0 + fr, v1 - fr), (-half + fr, half - fr, v0 + (v1 - v0) * .62, v0 + (v1 - v0) * .62 + .035)): plate(P, w, u + a, u + b, c, e, g, g + .02, 'paint', k, '')
    surround(P, w, u, half, v0, v1, trim, out=d + .075)
    if bars:
        P.mute += 1
        for i in range(1, 6): a = u - half + 2 * half * i / 6; P.rod('paint', '#33383a', at(*w, a, v0, d + .045), at(*w, a, v1, d + .045), .011, 5)
        for i in range(1, 4): a = v0 + (v1 - v0) * i / 4; P.rod('paint', '#33383a', at(*w, u - half, a, d + .045), at(*w, u + half, a, d + .045), .009, 5)
        P.mute -= 1; plate(P, w, u - .001, u + .001, v0, v0 + .01, 0, .01, 'paint', '#33383a', '')
        shut = 'none'
    t = vary(green, .07)
    if shut in ('open', 'half'): leaf(P, w, u - half * 2 - .10, u - half - .12 + .0, v0, v1, d + .076, d + .115, t)
    if shut == 'open': leaf(P, w, u + half + .12, u + half * 2 + .10, v0, v1, d + .076, d + .115, t)
    if shut == 'half': leaf(P, w, u + .01, u + half - .01, v0, v1, g, d + .06, t)
    if shut == 'closed': leaf(P, w, u - half + .01, u - .008, v0, v1, g, d + .06, t); leaf(P, w, u + .008, u + half - .01, v0, v1, g, d + .06, t)
    if box: planter(P, w, u, v0 + .0, half * .9, d + .13, box)
def door(P, w, u, v0, v1, half, name=None, tint='#6b4f3a', trim=STONE, d=0., arch=False, glassy=False):
    """a plank door with a stone frame. arch: a half-round light over it"""
    tint = mix(WOODY(tint), '#ffffff', .35); g = d + .014; plate(P, w, u - half, u + half, v0, v1, 0, g, 'wood', tint, '', name=name); n = 2
    for i in range(n):
        a, b = u - half + 2 * half * i / n + .05, u - half + 2 * half * (i + 1) / n - .05
        for lo, hi in ((.06, .34), (.40, .66), (.72, .95)):
            q = glassy and hi > .39; plate(P, w, a, b, v0 + (v1 - v0) * lo, v0 + (v1 - v0) * hi, g, g + (.004 if q else .018), 'glass' if q else 'wood', '#33302a' if q else mix(tint, '#000000', .12))
    plate(P, w, u - .008, u + .008, v0, v1, g, g + .003, 'matte', '#1c1712', ''); c = at(*w, u + half * .16, v0 + (v1 - v0) * .47, g + .02); P.mute += 1; P.rod('metal', '#b08d4a', c, at(*w, u + half * .16, v0 + (v1 - v0) * .47, g + .05), .028, 9); P.mute -= 1
    surround(P, w, u, half, v0, v1, trim, .17, d + .085, sill=False, keyed=True); plate(P, w, u - half - .2, u + half + .2, v0, v0 + .035, 0, d + .16, 'plaster', vary(trim))
def course(P, w, u0, u1, v, h=.16, out=.07, tint=STONE, tex='plaster'):
    """a stone band along a wall"""
    plate(P, w, u0, u1, v, v + h, 0, out, tex, vary(tint, .03))
def quoins(P, x, z, sx, sz, y0, y1, tint=STONE, out=.028):
    """dressed corner stones, long and short in turn. sx, sz: which way the two walls look"""
    y = y0; i = 0
    while y < y1 - .1:
        h = min(R.uniform(.30, .40), y1 - y); a, b = (.50, .30) if i % 2 else (.30, .50); a *= R.uniform(.85, 1.12); b *= R.uniform(.85, 1.12); t = vary(mix(tint, '#c9a98c', R.uniform(0, .45)), .09); wx, wz = ('x', z, sz), ('z', x, sx)
        plate(P, wx, x + sx * out, x - sx * a, y + .008, y + h - .008, 0, out, 'plaster', t, 'lrt'); plate(P, wz, z + sz * out, z - sz * b, y + .008, y + h - .008, 0, out, 'plaster', t, 'lrt'); y += h; i += 1
def eave(P, w, u0, u1, v, out=.42, tint='#ffffff', rafters=True):
    """the edge of a tiled roof: tiles, boards and rafter ends"""
    ax, face, s = w; yaw = {('x', 1): 0, ('x', -1): math.pi, ('z', 1): math.pi / 2, ('z', -1): -math.pi / 2}[ax, s]; c = at(ax, face, s, (u0 + u1) / 2, v + .10, out / 2 - .12)
    P.box('coppi', tint, c, (u1 - u0, .10, out + .30), yaw, pitch=.22); P.box('wood', WOODY('#8a6a4c'), at(ax, face, s, (u0 + u1) / 2, v + .015, out / 2 - .14), (u1 - u0, .05, out + .18), yaw, pitch=.22, faces='-y+z')
    n = round((u1 - u0) / .26); P.mute += 1
    for i in range(n): a = u0 + (u1 - u0) * (i + .5) / n; P.rod('coppi', vary('#e8d6c6', .12), at(ax, face, s, a, v + .115, out - .02), at(ax, face, s, a, v + .10, out + .035), .075, 8); q = at(ax, face, s, a, v + .10, out + .036); P.poly('matte', '#5e4234', [tuple(q[k] + (.06 * math.cos(t * 1.0472) * ((1, 0, 0) if ax == 'x' else (0, 0, 1))[k]) + (.06 * math.sin(t * 1.0472) if k == 1 else 0) for k in range(3)) for t in (range(6) if (s > 0) == (ax == 'x') else range(5, -1, -1))], n=nrm(ax, s))
    P.mute -= 1; c = at(ax, face, s, (u0 + u1) / 2, v + .105, out + .0); P.part(None, dict(t='box', c=list(c), h=[(u1 - u0) / 2, .075, .035] if ax == 'x' else [.035, .075, (u1 - u0) / 2], r=[0, 0, 0]))
    if rafters:
        for i in range(round((u1 - u0) / .62)): a = u0 + .3 + i * .62; plate(P, w, a - .045, a + .045, v - .10, v - .01, 0, out - .12, 'wood', WOODY('#6e5038'), 'lrb')
def tiles(P, c, along, thick, down, yaw, pitch, name=None):
    """a small tiled roof with real rounded rows"""
    P.box('coppi', '#f0e0d4', c, (along, thick, down), yaw, pitch=pitch); cy, sy, cp, sp = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch); n = round(along / .21); P.mute += 1
    def W(x, y, z): y, z = y * cp - z * sp, y * sp + z * cp; return (c[0] + x * cy + z * sy, c[1] + y, c[2] - x * sy + z * cy)
    for i in range(n): x = -along / 2 + along * (i + .5) / n; P.rod('plaster', vary('#cf8a66', .12), W(x, thick / 2 - .02, -down / 2), W(x, thick / 2 - .02, down / 2 + .02), .055, 7)
    P.mute -= 1
def downpipe(P, w, u, v0, v1, tint='#7a6a58', r=.045):
    P.mute += 1; P.rod('paint', tint, at(*w, u, v0, r + .01), at(*w, u, v1, r + .01), r, 8); P.mute -= 1; P.part(None, dict(t='box', c=list(at(*w, u, (v0 + v1) / 2, r)), h=[r, (v1 - v0) / 2, r], r=[0, 0, 0]))
    for k in range(int((v1 - v0) / 2.2) + 1): plate(P, w, u - .06, u + .06, v0 + .3 + 2.2 * k, v0 + .34 + 2.2 * k, 0, .1, 'paint', '#5e5246')

# ---- green things. Leaves carry no baked light, so `shade` says how dark the place is; `sun` is which way the light comes from ----
class Green:
    def __init__(s, P, sun): s.P = P; s.sun = sun
    def leaf(s, p, n, size, c, lit, thin=.55):
        """one leaf lying across n. In the shade its normal turns away from the sun, so it only gets the sky's light"""
        P = s.P; a = Vector(n).orthogonal().normalized(); t = R.uniform(0, 6.28); b = Vector(n).cross(a); u = a * math.cos(t) + b * math.sin(t); v = b * math.cos(t) - a * math.sin(t); p = Vector(p); N = tuple(n) if lit else (-s.sun[0], .35, -s.sun[2])
        far, P.far = P.far, True; P.mute += 1; up = Vector(n) * size * thin * .3; a, b, l, r = p - u * size, p + u * size, p + u * size * .12 + v * size * thin + up, p + u * size * .12 - v * size * thin + up   # folded along its middle, wider near the stalk
        for q, g in (([a, l, b], -1), ([a, r, b], 1)): P.poly('leaf', c, [tuple(k) for k in q], n=tuple((Vector(N) + v * g * .55).normalized()))
        P.mute -= 1; P.far = far
    def ivy(s, w, pts, r=.45, n=70, lit=True, cols=('#5f7a42', '#6f8a4c', '#4c6638', '#7d8f55'), flower=None, size=.10):
        """leaves flat on a wall, round each of the points (u, v)"""
        N = Vector(nrm(w[0], w[2]))
        for u, v in pts:
            for i in range(int(n * 2.2)):
                q = R.random() ** .75 * r; a = R.uniform(0, 6.28); c = R.choice(cols); fl = flower and R.random() < .22; m = (N + Vector((R.uniform(-.35, .35), R.uniform(-.1, .5), R.uniform(-.35, .35)))).normalized()
                s.leaf(at(*w, u + q * math.cos(a) * 1.2, v + q * math.sin(a), R.uniform(.006, .016)), m, size * R.uniform(.55, 1.15), flower if fl else mix(c, '#26331f', .22) if lit else mix(c, '#20261c', .30), lit)
    def ball(s, c, r, n, cols, lit=True, size=.09, flat=1, thin=.55, loose=.0):
        """leaves all over a ball"""
        for i in range(n):
            y = 1 - 2 * (i + .5) / n; q = math.sqrt(1 - y * y); a = i * 2.39996 + R.uniform(-.2, .2); d = Vector((q * math.cos(a), y * flat, q * math.sin(a))); k = r * R.uniform(.86, 1.0 + loose)
            s.leaf((c[0] + d.x * k, c[1] + d.y * k, c[2] + d.z * k), (d + Vector((R.uniform(-.4, .4), R.uniform(0, .5), R.uniform(-.4, .4)))).normalized(), size * R.uniform(.7, 1.3), R.choice(cols), lit, thin)
    def pot(s, x, y, z, k=1., flower='#d2443a', lit=True, tint='#b86f4c', n=34):
        """a terracotta pot of geraniums"""
        lathe(s.P, 'plaster', tint, (x, y, z), [(.105 * k, 0), (.15 * k, .22 * k), (.17 * k, .222 * k), (.17 * k, .27 * k), (.13 * k, .272 * k), (.125 * k, .225 * k)], None, 12); s.P.cyl('matte', '#3a2c22', (x, y + .24 * k, z), .13 * k, .02, seg=10)
        s.ball((x, y + .40 * k, z), .21 * k, n, ('#5f7f45', '#4d6b3a', '#74904f'), lit, .06 * k, .8); s.ball((x, y + .44 * k, z), .22 * k, n // 3, (flower,), lit, .045 * k, .8); s.P.part(None, dict(t='cyl', c=[x, y + .42 * k, z], r=.19 * k, h=.15 * k))
def planter(P, w, u, v, half, d, G):
    """a flower box on a window sill. G: (Green, flower colour, lit)"""
    g, col, lit = G; plate(P, w, u - half, u + half, v, v + .15, max(0, d - .02), d + .16, 'plaster', '#b06a48', 'lrtb'); P.mute += 1; quad(P, 'plaster', '#b06a48', [at(*w, u + a * half, v + b, max(0, d - .02) + .001) for a, b in ((-1, 0), (1, 0), (1, .15), (-1, .15))], tuple(-q for q in nrm(w[0], w[2]))); P.mute -= 1; P.part(None, dict(t='box', c=list(at(*w, u, v + .21, d + .09)), h=[half if w[0] == 'x' else .08, .06, .08 if w[0] == 'x' else half], r=[0, 0, 0]))
    for i in range(int(half * 9)):
        a = u - half + 2 * half * (i + .5) / int(half * 9)
        for j in range(9): p = at(*w, a + R.uniform(-.09, .09), v + R.uniform(.12, .30) - (.16 if j > 6 else 0), d + R.uniform(.02, .19)); g.leaf(p, (R.uniform(-1, 1), 1, R.uniform(-1, 1)) if lit else (0, 1, 0), .05, col if j % 3 == 0 else R.choice(('#5f7f45', '#4d6b3a', '#74904f')), lit)
