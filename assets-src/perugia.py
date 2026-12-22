"""Playable Perugia: Corso Vannucci meeting the Via Scura arch and stepped alley.
Built from OpenStreetMap outlines + open terrain tiles (previews/maps/perugia/map.json, t.png) and the Umbria style.
usage: via build.sh -> ./build.sh perugia full kloofendal_48d_partly_cloudy_puresky <sunU> <sunElev>"""
import sys, os, json, math, random, time, bisect
sys.path.insert(0, os.path.dirname(__file__))
from place import *
import place

A = sys.argv[sys.argv.index('--') + 1:]
OUT, PREV, HDR, SUNU, ELEV = A[0], A[1], A[2], float(A[3]), float(A[4])
MODE = A[5] if len(A) > 5 else 'full'
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maps')
D = os.path.join(ROOT, 'previews', 'maps', 'perugia')

ST = json.load(open(f'{H}/styles/umbria.json'))
place.TILE.update(ST['tile']); TILE.update(ST['tile'])
reset(); P = Place('perugia', 7); R = P.r
M = json.load(open(D + '/map.json')); C0 = M['centre']; KX = 111320 * math.cos(math.radians(C0[0]))

# Shift origin so (0, 0) sits on Corso Vannucci right across from the Via Scura arch
OX, OY = -43.5, 2.5
S_ = P.surface
S_('ground', 'the stone street', 'pave', risk=0)
S_('steps', 'the Via Scura steps', 'brick', risk=3)
S_('arch', 'the stone arch', 'stone', risk=2)
S_('palazzo', 'the pale palazzo', 'stone', risk=1)
S_('ochre', 'the ochre house', 'plaster', risk=1)
S_('stonewall', 'the alley wall', 'rough', risk=1)
S_('shutter', 'the shutters', 'wood', risk=2)
S_('door', 'the arched door', 'wood', risk=2)
S_('awning', 'the cafe awning', 'cloth', risk=2)
S_('parasol', 'the cafe umbrella', 'cloth', risk=2)
S_('table', 'the cafe table', 'metal', risk=2)
S_('sign', 'the shop sign', 'wood', risk=3)
S_('lamp', 'the street lantern', 'metal', risk=3)
S_('bench', 'the stone bench', 'stone', risk=1)
S_('bollard', 'the stone bollard', 'stone', risk=2)
S_('trash', 'the bin', 'metal', risk=2)
S_('bell', 'the alley bell', 'bell', risk=4)
S_('misc', 'something', 'stone', call=False)

# ---- terrain height (in shifted OSM coords: x east, y north; game coords W3 = (x, h, -y)) ----
im = bpy.data.images.load(D + '/t.png'); im.colorspace_settings.name = 'Non-Color'
px = np.array(im.pixels[:]).reshape(256, 256, 4)[::-1] * 255
E0 = px[..., 0] * 256 + px[..., 1] + px[..., 2] / 256 - 32768
for _ in range(3): E0 = (E0 + np.roll(E0, 1, 0) + np.roll(E0, -1, 0) + np.roll(E0, 1, 1) + np.roll(E0, -1, 1)) / 5
tx, ty, mpp, _ = M['tile']
def elev_raw(wx, wy):
    u = min(254.99, max(0, tx + wx / mpp - .5)); v = min(254.99, max(0, ty - wy / mpp - .5))
    i, j = int(u), int(v); f, h = u - i, v - j
    return float((E0[j, i] * (1 - f) + E0[j, i + 1] * f) * (1 - h) + (E0[j + 1, i] * (1 - f) + E0[j + 1, i + 1] * f) * h)
z0 = elev_raw(OX, OY)
# Corso Vannucci runs along the flat ridge; smooth blend to real hillside drop down Via Scura
CORSO_SLOPE = 0.025  # rises gently northward (+y in OSM = -z in game)
def smooth01(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)
def G(x, y):
    """Height in game y at shifted OSM (x east, y north)."""
    raw = elev_raw(x + OX, y + OY) - z0
    corso_y = y * CORSO_SLOPE
    # Inside Corso Vannucci promenade (x in -7.2..12, y in -24..24): clean flat ridge grade
    wx = smooth01(-12.0, -7.2, x) * (1.0 - smooth01(12.0, 20.0, x))
    wy = smooth01(-30.0, -22.0, y) * (1.0 - smooth01(22.0, 30.0, y))
    w = wx * wy
    return raw * (1.0 - w) + corso_y * w

W3 = lambda x, y, h: (x, h, -y)
RAD = 108.0

def inside(q, p):
    c = False; x, y = q; n = len(p); j = n - 1
    for i in range(n):
        if (p[i][1] > y) != (p[j][1] > y) and x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]: c = not c
        j = i
    return c

# ---- shifted buildings & streets ----
B = []
for k, b in enumerate(M['B']):
    p = [(q[0] - OX, q[1] - OY) for i, q in enumerate(b['p']) if math.dist(q, b['p'][i - 1]) > .05]
    if len(p) < 3 or min(math.hypot(*q) for q in p) > RAD: continue
    a = sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p))) / 2
    if a < 0: p = p[::-1]
    bx = (min(q[0] for q in p), min(q[1] for q in p), max(q[0] for q in p), max(q[1] for q in p))
    cx_, cy_ = (bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2
    # Near playable zone: buildings bordering Corso Vannucci or Via Scura
    near = any((-38 <= q[0] <= 18 and -24 <= q[1] <= 24) for q in p)
    B.append(dict(b, p=p, a=abs(a), box=bx, near=near, r=random.Random(k * 7 + 3)))

def owner(q, skip=None):
    for b in B:
        x0, y0, x1, y1 = b['box']
        if b is not skip and x0 <= q[0] <= x1 and y0 <= q[1] <= y1 and inside(q, b['p']): return b

WD = ST['width']; S = []
for s in M['S']:
    if s.get('layer', 0) < -1 or s['k'] in ST['skip'] or len(s['p']) < 2: continue
    pts = [(q[0] - OX, q[1] - OY) for q in s['p']]
    Q = []
    for a, b in zip(pts, pts[1:]):
        m = max(1, int(math.dist(a, b) / 1.0))
        Q += [(a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m) for i in range(m)]
    Q.append(tuple(pts[-1]))
    Q = [q for q in Q if math.hypot(*q) < RAD + 8]
    if len(Q) < 2: continue
    S.append(dict(s, q=Q, w=float(s['w']) if str(s.get('w') or '').replace('.', '', 1).isdigit() else WD.get(s['k'], 3)))

SP = [(q, s) for s in S for q in s['q']]; cell = {}
for q, s in SP: cell.setdefault((int(q[0] // 8), int(q[1] // 8)), []).append((q, s))
def street(q, r=9):
    best = (r, None, None)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for a, s in cell.get((int(q[0] // 8) + i, int(q[1] // 8) + j), ()):
                d = math.dist(a, q)
                if d < best[0]: best = (d, s, a)
    return best

def gap(a, n, mx=8):
    return next((x for x in np.arange(.2, mx, .2) if owner((a[0] + n[0] * x, a[1] + n[1] * x))), mx)
for s in S:
    q = s['q']; W = []
    for k in range(0, len(q) - 1, 3):
        a, b = q[k], q[k + 1]; l = math.dist(a, b) or 1; n = (-(b[1] - a[1]) / l, (b[0] - a[0]) / l)
        if owner(a) is None: W.append(gap(a, n) + gap(a, (-n[0], -n[1])))
    if W: s['w'] = max(1.5, min(s['w'], sorted(W)[len(W) // 3]))

# Heights & Umbrian materials (plus perugia.json photo notes)
for b in B:
    r = b['r']; h = None
    try: h = float(str(b['h']).split()[0]) if b['h'] else float(b['l']) * ST['floor'] + 1 if b['l'] else None
    except Exception: pass
    g = [G(*q) for q in b['p']]; b['g0'], b['g1'] = min(g), max(g)
    lv = r.choices(ST['levels'], ST['levelw'])[0] + (1 if b['a'] > 450 else 0) - (1 if b['a'] < 45 else 0)
    b['H'] = h or lv * ST['floor'] + r.uniform(.6, 1.8); b['top'] = sum(g) / len(g) + b['H']
    k = r.choices(list(ST['walls']), [w['p'] for w in ST['walls'].values()])[0]
    if b['a'] > 500: k = r.choice(ST['grand'])
    b['w'] = ST['walls'][k]; b['tint'] = r.choice(b['w']['tints']); b['trim'] = r.choice(ST['trim']); b['sh'] = r.choice(ST['shutters'])
    b['base'] = r.choice([0, 0, 1.1, 2.4, 3.4]) if k == 'plaster' else 0

NP = f'{H}/places/perugia.json'
if os.path.exists(NP):
    J = json.load(open(NP))
    for t in J['notes']:
        f = J['photos'][t['photo']]; x, y = (f['at'][1] - C0[1]) * KX - OX, (f['at'][0] - C0[0]) * 111320 - OY
        half = math.atan((12 if f['portrait'] else 18) / f['f35']); h = math.radians(f['heading']) + math.atan((t['x'] - .5) * 2 * math.tan(half)); b = None
        for d in np.arange(1.5, 95, .3):
            b = owner((x + math.sin(h) * d, y + math.cos(h) * d))
            if b: break
        if not b: continue
        if 'wall' in t: b['w'] = ST['walls'][t['wall']]; b['base'] = t.get('base', b['base'] if t['wall'] == 'plaster' else 0)
        b['tint'] = t.get('tint', b['w']['tints'][0] if 'wall' in t else b['tint']); b['sh'] = t.get('shutters', b['sh'])
        if 'levels' in t: b['H'] = t['levels'] * ST['floor'] + 1.2; b['top'] = sum(G(*q) for q in b['p']) / len(b['p']) + b['H']

# Merge B[88]'s split arch-mouth vertices into clean single east/west span edges and mark it as the Via Scura bridge house
for b in B:
    x0, y0, x1, y1 = b['box']
    if -14 < x0 < -11 and -8.5 < x1 < -6.5 and -2.0 < y0 < 0.0 and 1.0 < y1 < 3.5:
        b['bridge'] = True
        b['p'] = [(-7.26, 1.02), (-12.57, 2.33), (-12.91, 0.52), (-8.14, -0.82)]
        b['box'] = (min(q[0] for q in b['p']), min(q[1] for q in b['p']), max(q[0] for q in b['p']), max(q[1] for q in b['p']))
# Assign distinct playable building looks & callable surfaces right around Corso Vannucci + Via Scura
for b in B:
    x0, y0, x1, y1 = b['box']
    if b.get('bridge'):
        b['surf'] = 'ochre'; b['w'] = ST['walls']['plaster']; b['tint'] = '#e6ae4c'; b['base'] = 3.2
    elif x0 > 5.0 and y0 < 22 and y1 > -20:  # east palazzo on Corso Vannucci
        b['surf'] = 'palazzo'; b['w'] = ST['walls']['ashlar']; b['tint'] = '#f7e5c8'; b['base'] = 0; b['grand'] = True
    elif x1 < -5.5 and y0 > -20 and y1 < 22:  # west buildings flanking Via Scura
        if y1 < 1.5 and x1 > -14:  # south corner ochre house
            b['surf'] = 'ochre'; b['w'] = ST['walls']['plaster']; b['tint'] = '#dfa458'; b['base'] = 2.4
        elif y0 > -1.0 and x1 > -14:  # north corner ochre/stone house
            b['surf'] = 'ochre'; b['w'] = ST['walls']['plaster']; b['tint'] = '#d89b60'; b['base'] = 3.0
        else:
            b['surf'] = 'stonewall'; b['w'] = ST['walls']['rubble']; b['tint'] = '#e6d8c3'; b['base'] = 0
    else:
        b['surf'] = 'misc'

# Ensure upward polygons really point up
_poly = P.poly
def poly(tex, tint, pts, uvs=None, n=None, shade=None):
    if n is not None and tuple(n)[1] > .9:
        a = sum(pts[i - 1][2] * pts[i][0] - pts[i][2] * pts[i - 1][0] for i in range(len(pts)))
        if a < 0: pts = list(pts)[::-1]; uvs = list(uvs)[::-1] if uvs else None; shade = list(shade)[::-1] if shade else None
    _poly(tex, tint, pts, uvs, n, shade)
P.poly = poly

# Playful invented Umbrian shop names (no real business names)
SHOP_NAMES = [
    'FORNO RIMBALZO', 'CAFFE BOING', 'GELATERIA SALTO', 'BOTTEGA PALLA',
    'LIBRERIA TONDINA', 'OSTERIA DEL SALTO', 'BAR GOMMA', 'PASTICCERIA LUNA',
    'CIRCOLO RIMBALZO', 'PANETTERIA SFERA', 'TRATTORIA BOING', 'CAFFE DEL VICOLO'
]
shop_idx = 0

class Wall:
    def __init__(s, a, b, y0, top, b_):
        s.L = math.dist(a, b); s.a = a; s.d = ((b[0] - a[0]) / s.L, (b[1] - a[1]) / s.L); s.n = (s.d[1], -s.d[0])
        s.y0 = y0; s.top = top; s.b = b_; s.N = (s.n[0], 0, -s.n[1]); s.yaw = math.atan2(s.n[0], -s.n[1])
    def at(s, u, v, o=0): return (s.a[0] + s.d[0] * u + s.n[0] * o, v, -(s.a[1] + s.d[1] * u + s.n[1] * o))
    def quad(s, tex, tint, u0, v0, u1, v1, o=0, shade=None, n=None):
        P.poly(tex, tint, [s.at(u0, v0, o), s.at(u1, v0, o), s.at(u1, v1, o), s.at(u0, v1, o)],
               [(u0 + s.a[0], v0), (u1 + s.a[0], v0), (u1 + s.a[0], v1), (u0 + s.a[0], v1)], n or s.N, shade)
    def bx(s, tex, tint, u, v, o, su, sv, so, shade=1, surf=None):
        P.box(tex, tint, s.at(u, v, o), (su, sv, so), s.yaw, surf=surf, shade=shade)
    def solid_box(s, surf, u, v, o, su, sv, so):
        P.solid(surf, s.at(u, v, o), (su / 2, sv / 2, so / 2), s.yaw)
    def face(s, tex, tint, ops, bands=(), col_surf=None):
        us = sorted({0, s.L} | {round(x, 3) for q in ops for x in (q[0], q[0] + q[2]) if 0 < x < s.L})
        vs = sorted({s.y0, s.top} | {round(x, 3) for q in ops for x in (q[1], q[1] + q[3]) if s.y0 < x < s.top} | {x for x, _, _ in bands if s.y0 < x < s.top})
        for v0, v1 in zip(vs, vs[1:]):
            vm = (v0 + v1) / 2; t = (tex, tint)
            for y, tt, ti in bands:
                if vm < y: t = (tt, ti); break
            cut = [q for q in ops if q[1] < vm < q[1] + q[3]]; run = None
            for u0, u1 in zip(us, us[1:]):
                um = (u0 + u1) / 2; hole = any(q[0] < um < q[0] + q[2] for q in cut)
                if not hole: run = (run[0], u1) if run else (u0, u1)
                if (hole or u1 == us[-1]) and run:
                    s.quad(*t, run[0], v0, run[1], v1, 0, None)
                    # Emit segmented wall colliders (only for near walls below 12 m) so openings & passages stay truly recessed/open!
                    if col_surf and v0 < s.y0 + 13.0:
                        s.solid_box(col_surf, (run[0] + run[1]) / 2, (v0 + v1) / 2, -.22, run[1] - run[0], v1 - v0, .44)
                    run = None
    def reveal(s, q, tint, depth, arch=0, tex='plaster'):
        u, v, w, h = q
        N = [(u, v), (u, v + h - arch)] + [(u + w / 2 - w / 2 * math.cos(math.pi * i / 8), v + h - arch + arch * math.sin(math.pi * i / 8)) for i in range(1, 8)] * (arch > 0) + [(u + w, v + h - arch), (u + w, v)]
        for (a0, b0), (a1, b1) in zip(N, N[1:]):
            P.poly(tex, tint, [s.at(a0, b0), s.at(a0, b0, -depth), s.at(a1, b1, -depth), s.at(a1, b1)], shade=[.92, .62, .62, .92])
        return N
    def arch(s, q, tex, tint, depth, ring=None, proud=.05, col_surf=None):
        u, v, w, h = q; r = w / 2; vs = v + h - r; N = s.reveal(q, ring or tint, depth, r, 'ashlar')
        pts = [(u + r - r * math.cos(math.pi * i / 10), vs + r * math.sin(math.pi * i / 10)) for i in range(11)]
        for i in range(10):
            (a, b), (c, d) = pts[i], pts[i + 1]
            P.poly(tex, tint, [s.at(a, b), s.at(c, d), s.at(c, v + h), s.at(a, v + h)],
                   [(a + s.a[0], b), (c + s.a[0], d), (c + s.a[0], v + h), (a + s.a[0], v + h)], s.N)
        if ring:
            k = max(7, int(w * 5) | 1); rr = .20 + .05 * w
            for i in range(k):
                t0, t1 = math.pi * (i + .04) / k, math.pi * (i + .96) / k
                f = lambda t, R_, o: s.at(u + r - R_ * math.cos(t), vs + R_ * math.sin(t), o)
                R2 = r + rr * (1.12 if i == k // 2 else 1); c_ = .90 + .14 * ((i * 37) % 5) / 5
                P.poly('ashlar', ring, [f(t0, r, proud), f(t1, r, proud), f(t1, R2, proud), f(t0, R2, proud)], [(t0 * r, 0), (t1 * r, 0), (t1 * r, rr), (t0 * r, rr)], s.N, [c_] * 4)
                P.poly('ashlar', ring, [f(t0, R2, proud), f(t1, R2, proud), f(t1, R2, 0), f(t0, R2, 0)], shade=[.8] * 4)
            for x in (u - rr / 2, u + w + rr / 2):
                s.bx('ashlar', ring, x, (v + vs) / 2, 0, rr, max(.2, vs - v), proud * 2, .95, surf=col_surf)
        return N

LIGHT = []; stat = dict(windows=0, doors=0, shops=0, passages=0, lamps=0, steps=0)

def window(w, u, v, ww, h, b, barred=False, col_wall=None):
    r = b['r']; q = (u, v, ww, h); stat['windows'] += 1; w.reveal(q, b['trim'], .20)
    lit = r.random() < ST.get('lit', .05)
    w.quad('glass', '#6b5636' if lit else r.choice(['#1d2429', '#252c30', '#2c2f2e']), u, v, u + ww, v + h, -.18)
    if col_wall: w.solid_box(col_wall, u + ww / 2, v + h / 2, -.20, ww, h, .06)  # recessed glass backstop
    if not barred and r.random() < .5: w.quad('matte', r.choice(['#d9d2c2', '#cfc8b8', '#b9b09c']), u + .04, v + .1, u + ww * .46, v + h, -.175, [.6] * 4)
    fr = '#efe9dc' if r.random() < .45 else '#5a4632'
    for x, y, a, c in ((u + ww / 2, v + .03, ww, .06), (u + ww / 2, v + h - .03, ww, .06), (u + .03, v + h / 2, .06, h), (u + ww - .03, v + h / 2, .06, h), (u + ww / 2, v + h / 2, .06, h)):
        w.bx('paint', fr, x, y, -.15, a, c, .05)
    # Stone surrounds + protruding sill & lintel with REAL 3D colliders!
    if ST.get('surround'):
        low = col_wall and v < w.y0 + 7.5
        for x, y, a, c in ((u - .07, v + h / 2, .14, h + .02), (u + ww + .07, v + h / 2, .14, h + .02), (u + ww / 2, v + h + .09, ww + .34, .18)):
            w.bx('ashlar', b['trim'], x, y, .02, a, c, .08, surf=col_wall if low else None)
        w.bx('ashlar', b['trim'], u + ww / 2, v - .06, .06, ww + .40, .12, .22, surf=col_wall if low else None)
        if b.get('grand'): w.bx('ashlar', b['trim'], u + ww / 2, v + h + .27, .09, ww + .56, .10, .26, surf=col_wall if low else None)
    if barred:
        for i in range(1, 5): p = u + ww * i / 5; P.rod('metal', '#2a2623', w.at(p, v, -.05), w.at(p, v + h, -.05), .012, 4)
        for i in (1, 2, 3): y = v + h * i / 4; P.rod('metal', '#2a2623', w.at(u, y, -.05), w.at(u + ww, y, -.05), .010, 4)
        return
    if b.get('noshut'): return
    m = r.random(); c = b['sh']; hw = ww / 2
    sh_surf = 'shutter' if (col_wall and v < w.y0 + 7.5) else None
    def leaf(x0, x1, o, sh=1):
        w.bx('shutter', c, (x0 + x1) / 2, v + h / 2, o, x1 - x0 - .02, h, .045, sh, surf=sh_surf)
    if m < .34: leaf(u, u + hw, -.03); leaf(u + hw, u + ww, -.03)
    elif m < .86: leaf(u - hw - .03, u - .03, .08); leaf(u + ww + .03, u + ww + hw + .03, .08)
    elif m < .95: leaf(u, u + hw, -.03); leaf(u + ww + .03, u + ww + hw + .03, .08)

def door(w, u, v, ww, h, b, col_wall=None):
    stat['doors'] += 1; q = (u, v, ww, h); r = ww / 2
    w.arch(q, b['w']['tex'] if not b['base'] else 'rubble', b['tint'] if not b['base'] else ST['basetint'], .32, b['trim'], col_surf=col_wall)
    c = b['r'].choice(ST['doors']); w.quad('wood', c, u, v, u + ww, v + h - r, -.30)
    if col_wall: w.solid_box('door', u + ww / 2, v + h / 2, -.32, ww, h, .08)
    P.poly('glass', '#1f2224', [w.at(u + r - r * math.cos(math.pi * i / 10), v + h - r + r * math.sin(math.pi * i / 10), -.30) for i in range(11)][::-1], n=w.N)
    w.bx('wood', c, u + r, v + h - r, -.27, ww, .10, .08, .8)
    for k in (0, 1):
        for l in range(3): w.bx('wood', c, u + ww * (.26 + .48 * k), v + (h - r) * (.18 + .30 * l), -.275, ww * .36, (h - r) * .22, .04, .86)
    w.bx('ashlar', b['trim'], u + r, v + .05, .10, ww + .5, .16, .48, surf=col_wall)

def sign(w, u, v, name, ww, b, col_on=False):
    c = bpy.data.curves.new('t', 'FONT'); c.body = name.upper(); c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.size = .28; c.resolution_u = 1
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o); L = max(.3, max(x.co.x for x in me.vertices) * 2) if len(me.vertices) else 1
    k = min(1.1, (ww - .3) / L); r = b['r']; bg, fg = r.choice(ST['signs'])
    sw = min(ww, L * k + .5)
    w.bx('paint', bg, u, v, .07, sw, .46, .08, surf='sign' if col_on else None)
    for f in me.polygons:
        P.poly('paint', fg, [w.at(u + me.vertices[i].co.x * k, v + me.vertices[i].co.y * k, .115) for i in f.vertices], n=w.N)
    bpy.data.objects.remove(o, do_unlink=True)

def shop(w, u, v, ww, h, b, name=None, col_wall=None):
    stat['shops'] += 1; r = b['r']; q = (u, v, ww, h); arched = ww < 3 and r.random() < .65
    if arched: w.arch(q, b['w']['tex'] if not b['base'] else 'rubble', b['tint'] if not b['base'] else ST['basetint'], .34, b['trim'], col_surf=col_wall)
    else:
        w.reveal(q, b['trim'], .30, tex='ashlar')
        for x, y, a, c in ((u - .13, v + h / 2, .26, h), (u + ww + .13, v + h / 2, .26, h), (u + ww / 2, v + h + .14, ww + .6, .28)):
            w.bx('ashlar', b['trim'], x, y, .02, a, c, .10, surf=col_wall)
    w.quad('glow' if r.random() < ST.get('shoplit', .55) else 'glass', '#8a6a42' if r.random() < .6 else '#5c4a34', u, v + .35, u + ww, v + h, -.75)
    fr = r.choice(['#2b2723', '#3d2f24', '#5b3a2a', '#2f4038', '#e3dccb'])
    w.quad('glass', '#39352f', u, v, u + ww, v + .45, -.29)
    if col_wall: w.solid_box(col_wall, u + ww / 2, v + h / 2, -.30, ww, h, .08)
    n = max(2, round(ww / .95))
    for i in range(n + 1): w.bx('paint', fr, u + ww * i / n, v + h / 2, -.27, .07, h, .07)
    for y in (v + .42, v + h - .62, v + h - .04): w.bx('paint', fr, u + ww / 2, y, -.27, ww, .07, .07)
    if not arched and r.random() < .55:
        c = r.choice(ST['awnings'])
        Place.awning(P, lambda x, y, d=0: w.at(x, y, d), u - .15, v + h + .05, ww + .3, 1.25, c, 'awning' if col_wall else None, .45)
    if name: sign(w, u + ww / 2, v + h + (.52 if arched else .30), name, ww + .7, b, col_on=bool(col_wall))

# ---- covered passages under buildings (Via Scura arch!) ----
holes = {}
COV = {(round(q[0], 1), round(q[1], 1)) for s in S if s.get('cov') and len(s['q']) > 1 for q in (s['q'][0], s['q'][-1])}
touch = lambda q: (round(q[0], 1), round(q[1], 1)) in COV
for s in S:
    q = s['q']; ow = [owner(x) for x in q]; i = 0
    while i < len(q):
        if ow[i] is None: i += 1; continue
        j = i
        while j + 1 < len(q) and ow[j + 1] is not None: j += 1
        if (s.get('cov') or (i == 0 and touch(q[0])) or (j == len(q) - 1 and touch(q[-1]))) and s['k'] != 'service' and j - i < 45:
            s.setdefault('under', []).append((i, j))
        i = j + 1
    for a in range(len(q) - 1):
        if ow[a] is ow[a + 1]: continue
        for b in {id(x): x for x in (ow[a], ow[a + 1]) if x}.values():
            if any(i - 1 <= a <= j for i, j in s.get('under', [])):
                holes.setdefault(id(b), []).append((((q[a][0] + q[a + 1][0]) / 2, (q[a][1] + q[a + 1][1]) / 2), s))

# ---- every building: full detail + colliders in playable zone, lightweight far: shells outside ----
PH_ = ST['floor']
for b in B:
    p = b['p']; r = b['r']; near_b = b['near']; P.far = not near_b
    b['grand'] = b.get('grand', b['a'] > 500); b['noshut'] = b['grand'] and r.random() < .45
    tw = b['w']; hs = holes.get(id(b), []); csurf = b['surf'] if near_b else None
    for i in range(len(p)):
        a, c = p[i], p[(i + 1) % len(p)]; L = math.dist(a, c)
        if L < .2: continue
        n = ((c[1] - a[1]) / L, -(c[0] - a[0]) / L)
        near_pt = lambda u, o: (a[0] + (c[0] - a[0]) * u / L + n[0] * o, a[1] + (c[1] - a[1]) * u / L + n[1] * o)
        nb = [owner(near_pt(L * t, .6), b) for t in (.12, .5, .88)]
        ga, gc = G(*a), G(*c); gm = max(ga, gc); lo = min(ga, gc) - .7
        if sum(x is not None for x in nb) >= 2:
            t = min(x['top'] for x in nb if x)
            if t < b['top'] - .3: Wall(a, c, t - .4, b['top'], b).face(tw['tex'], b['tint'], [])
            continue
        w = Wall(a, c, lo, b['top'], b)
        mid = near_pt(L / 2, 0)
        wall_near = near_b and (-36 <= mid[0] <= 18 and -25 <= mid[1] <= 25)
        d_st, s, _ = street(near_pt(L / 2, 1.5), 11)
        bands = [(gm + b['base'], 'rubble', ST['basetint'])] if b['base'] else []

        # Far buildings: lightweight wall + flat window quads only (zero 3D trim/plants/signs)
        if not wall_near:
            P.far = True
            w.face(tw['tex'], b['tint'], [], bands)
            if L > 2.8 and s is not None and math.hypot(*mid) < 88:
                k = max(1, int((L - 1.2) / 3.4)); xs = [L / 2 + (j - (k - 1) / 2) * 3.4 for j in range(k)]
                fl = 1
                while gm + fl * PH_ + 2.3 < b['top'] and fl < 6:
                    for u in xs:
                        w.quad('glass', '#232a30', u - .48, gm + fl * PH_ + .7, u + .48, gm + fl * PH_ + 2.2, .03)
                    fl += 1
            continue

        P.far = False
        ops = []; todo = []; free = []
        # Bridge house over Via Scura: carve a wide-open full-height stone archway on BOTH Corso (east) and Via Scura (west) faces!
        if b.get('bridge') and abs(n[0]) > .6:
            ww = max(1.65, L - .16); g = G(*near_pt(L / 2, 0))
            q = ((L - ww) / 2, g - .6, ww, 3.6 + .6)
            ops.append(q); free.append((0, L)); todo.append(('pass', q)); stat['passages'] += 1
        else:
            for (hx, hy), st in hs:
                u = (hx - a[0]) * (c[0] - a[0]) / L + (hy - a[1]) * (c[1] - a[1]) / L
                o = abs((hx - a[0]) * n[0] + (hy - a[1]) * n[1])
                if o < 1.2 and -.5 < u < L + .5:
                    ww = min(L - .3, max(2.2, min(3.4, st['w'] * .98))); u = max(ww / 2 + .1, min(L - ww / 2 - .1, u))
                    g = G(*near_pt(u, 0))
                    if ww < 1.2 or any(abs(u - (x[0] + x[2] / 2)) < ww for x in ops): continue
                    q = (u - ww / 2, g - .5, ww, min(3.7, 1.3 + ww) + .5)
                    ops.append(q); free.append((q[0] - .5, q[0] + ww + .5)); todo.append(('pass', q)); stat['passages'] += 1
        alley = s is not None and (s['w'] <= ST['alley'] or s['k'] in ('steps', 'footway')) and b['a'] < 900
        busy = s is not None and not alley and s['k'] in ST['busy']
        def clear(x0, x1): return x0 > .25 and x1 < L - .25 and all(x1 < f0 or x0 > f1 for f0, f1 in free)
        if L > 2.2:
            pitch = r.uniform(*ST['pitch']); k = max(1, int((L - 1.0) / pitch))
            xs = [L / 2 + (j - (k - 1) / 2) * pitch for j in range(k)]; g1 = max(ga, gc)
            for j, u in enumerate(xs):
                g = G(*near_pt(u, .3)); x = r.random()
                if s is None: continue
                if busy and x < .65:
                    ww = min(2.5, pitch - .8); q = (u - ww / 2, g + .02, ww, 2.95)
                    if clear(q[0] - .35, q[0] + q[2] + .35) and q[1] + q[3] < b['top'] - .5:
                        nm = None
                        if r.random() < .65 and -16 < mid[1] < 16:
                            nm = SHOP_NAMES[shop_idx % len(SHOP_NAMES)]; shop_idx += 1
                        ops.append(q); free.append((q[0] - .35, q[0] + q[2] + .35)); todo.append(('shop', q, nm))
                elif x < (.32 if alley else .80):
                    ww = r.choice([1.15, 1.3, 1.55]); q = (u - ww / 2, g + .04, ww, 1.95 + ww * .5)
                    if clear(q[0] - .3, q[0] + q[2] + .3) and q[1] + q[3] < b['top'] - .5:
                        ops.append(q); free.append((q[0] - .3, q[0] + q[2] + .3)); todo.append(('door', q))
                elif r.random() < .5:
                    q = (u - .36, g + 1.7 + r.random() * .5, .72, .62)
                    if clear(q[0] - .2, q[0] + q[2] + .2):
                        ops.append(q); free.append((q[0] - .2, q[0] + q[2] + .2)); todo.append(('bar', q))
            ww, hh = r.uniform(.92, 1.08), r.uniform(1.55, 1.90); fl = 1
            while g1 + fl * PH_ + hh + .9 < b['top'] and fl < 5:
                att = g1 + (fl + 1) * PH_ + hh + .9 >= b['top'] and fl > 1; h2 = hh * (.65 if att else 1)
                for u in xs:
                    if r.random() < (ST['blankalley'] if alley or s is None else .06): continue
                    q = (u - ww / 2, g1 + fl * PH_ + .75, ww, h2)
                    if .55 < q[0] and q[0] + ww < L - .55 and not any(o[0] - .2 < q[0] + ww and q[0] < o[0] + o[2] + .2 and o[1] < q[1] + h2 + .1 and q[1] < o[1] + o[3] + .3 for o in ops):
                        ops.append(q); todo.append(('win', q))
                fl += 1
        w.face(tw['tex'], b['tint'], ops, bands, col_surf=csurf)
        for t in todo:
            q = t[1]
            if t[0] == 'win': window(w, *q, b, col_wall=csurf)
            elif t[0] == 'bar': window(w, *q, b, True, col_wall=csurf)
            elif t[0] == 'door': door(w, *q, b, col_wall=csurf)
            elif t[0] == 'shop': shop(w, *q, b, t[2], col_wall=csurf)
            else:
                w.arch(q, 'rubble' if b['base'] else tw['tex'], ST['basetint'] if b['base'] else b['tint'], .7, b['trim'], .08, col_surf='arch')
                # Put a ringable Umbrian alley bell right above the Corso-facing Via Scura arch!
                if mid[0] > -9.0 and abs(mid[1]) < 4.0 and w.n[0] > .5:
                    bp = w.at(q[0] + q[2] / 2, q[1] + q[3] + .55, .36)
                    P.rod('metal', '#2a2623', w.at(q[0] + q[2] / 2, q[1] + q[3] + .72, .0), (bp[0], bp[1] + .18, bp[2]), .022, 6)
                    P.dyn.append(dict(kind='bell', pos=[round(bp[0], 3), round(bp[1], 3), round(bp[2], 3)]))
        if L > 1.5 and s is not None:
            if b['grand']:
                for f in (1, 2):
                    y = max(ga, gc) + f * PH_ + .32
                    if y < b['top'] - 1: w.bx('ashlar', b['trim'], L / 2, y, .06, L, .20, .18, surf=csurf)
            x = r.choice([.22, L - .22])
            if r.random() < .55: P.rod('metal', r.choice(ST['pipes']), w.at(x, b['top'] - .25, .11), w.at(x, min(ga, gc) + .1, .11), .05, 6)
            if (alley and L > 4 and r.random() < .55) or (busy and L > 6 and r.random() < .65):
                u = r.uniform(1.2, L - 1.2); y = G(*near_pt(u, .5)) + 3.6; stat['lamps'] += 1
                P.rod('metal', '#221f1c', w.at(u, y + .35, .02), w.at(u, y + .42, .62), .018, 6)
                P.rod('metal', '#221f1c', w.at(u, y - .05, .02), w.at(u, y + .40, .45), .012, 5)
                c_ = w.at(u, y + .13, .62)
                P.cyl('metal', '#221f1c', (c_[0], c_[1] + .24, c_[2]), .16, .10, seg=6, r2=.03)
                P.cyl('glow', '#ffd79a', (c_[0], c_[1] + .05, c_[2]), .09, .26, seg=6, r2=.13)
                P.cyl('metal', '#221f1c', (c_[0], c_[1] - .10, c_[2]), .10, .03, seg=6)
                P.solidcyl('lamp', (c_[0], c_[1] + .05, c_[2]), .17, .22)
                LIGHT.append((w.at(u, y, .8), 18))

    # ---- roof: hipped clay tiles ----
    P.far = not near_b
    m = len(p); off = []; mw = min(b['box'][2] - b['box'][0], b['box'][3] - b['box'][1]); dn = min(3.2, mw * .30)
    for i in range(m):
        a, o, c = p[i - 1], p[i], p[(i + 1) % m]
        d1 = (o[0] - a[0], o[1] - a[1]); d2 = (c[0] - o[0], c[1] - o[1])
        l1, l2 = math.hypot(*d1) or 1, math.hypot(*d2) or 1
        n1 = (d1[1] / l1, -d1[0] / l1); n2 = (d2[1] / l2, -d2[0] / l2)
        bx = (n1[0] + n2[0], n1[1] + n2[1]); k = max(.45, (bx[0] ** 2 + bx[1] ** 2) / 2); off.append((bx[0] / k, bx[1] / k))
    ev = ST['eave'] if near_b else .45; tp = b['top']
    A2 = lambda q: sum(q[i - 1][0] * q[i][1] - q[i][0] * q[i - 1][1] for i in range(len(q)))
    def good(d):
        q = [(o[0] - f[0] * d, o[1] - f[1] * d) for o, f in zip(p, off)]
        return A2(q) > 0 and all((q[(i + 1) % m][0] - q[i][0]) * (p[(i + 1) % m][0] - p[i][0]) + (q[(i + 1) % m][1] - q[i][1]) * (p[(i + 1) % m][1] - p[i][1]) > -.02 for i in range(m)) and all(inside(k, p) for k in q)
    dn = next((dn * k for k in (1, .7, .45, .28, .15) if good(dn * k)), .05)
    out = [(q[0] + f[0] * ev, q[1] + f[1] * ev) for q, f in zip(p, off)]
    inn = [(q[0] - f[0] * dn, q[1] - f[1] * dn) for q, f in zip(p, off)]
    rt = r.choice(ST['roofs']); sl = ST['slope']
    for i in range(m):
        j = (i + 1) % m; L = math.dist(p[i], p[j])
        if L < .1: continue
        qs = [W3(*out[i], tp - ev * sl + .16), W3(*out[j], tp - ev * sl + .16), W3(*inn[j], tp + dn * sl + .16), W3(*inn[i], tp + dn * sl + .16)]
        P.poly('roof', rt, qs, [(0, 0), (L, 0), (L * .7, dn + ev), (L * .3, dn + ev)])
        if near_b:
            P.poly('wood', ST['soffit'], [W3(*p[i], tp + .05), W3(*p[j], tp + .05), W3(*out[j], tp - ev * sl + .06), W3(*out[i], tp - ev * sl + .06)], n=(0, -1, 0))
            P.poly('metal', '#6b4a35', [W3(*out[i], tp - ev * sl + .02), W3(*out[j], tp - ev * sl + .02), W3(*out[j], tp - ev * sl + .17), W3(*out[i], tp - ev * sl + .17)])
    from mathutils.geometry import tessellate_polygon
    for t in tessellate_polygon([[Vector((q[0], q[1], 0)) for q in inn]]):
        q = [inn[k] for k in t]; ar = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); q = q if ar > 0 else q[::-1]
        P.poly('roof', rt, [W3(*k, tp + dn * sl + .16) for k in q], n=(0, 1, 0))

# ---- vaulted stone tunnel for Via Scura (clean open arch connecting Corso Vannucci to the stepped alley!) ----
P.far = False
tun_pts = [(-7.5, .20), (-8.8, .48), (-10.1, .78), (-11.4, 1.10), (-12.8, 1.42)]
hw_t = .94; prev = None
for k, a in enumerate(tun_pts):
    c_, d_ = tun_pts[max(0, k - 1)], tun_pts[min(len(tun_pts) - 1, k + 1)]
    l = math.dist(c_, d_) or 1; n = (-(d_[1] - c_[1]) / l, (d_[0] - c_[0]) / l)
    g = G(*a); hh = 2.45
    ring = [(a[0] + n[0] * x, a[1] + n[1] * x, g + y) for x, y in [(hw_t, -.5), (hw_t, hh)] + [(hw_t * math.cos(math.pi * t / 8), hh + hw_t * math.sin(math.pi * t / 8)) for t in range(1, 8)] + [(-hw_t, hh), (-hw_t, -.5)]]
    if prev:
        ln = 0
        for t in range(len(ring) - 1):
            A_, B_, C_, D_ = prev[t], prev[t + 1], ring[t + 1], ring[t]; w_ = math.dist(A_, B_); mid = (a[0], a[1], g + 1.4)
            q4 = [W3(*A_), W3(*B_), W3(*C_), W3(*D_)]; v = Vector(W3(*mid)) - Vector(q4[0])
            nn = (Vector(q4[1]) - Vector(q4[0])).cross(Vector(q4[2]) - Vector(q4[0]))
            uv = [(k - 1, ln), (k - 1, ln + w_), (k, ln + w_), (k, ln)]
            if nn.dot(v) < 0: q4, uv = q4[::-1], uv[::-1]
            P.poly('rubble', ST['basetint'], q4, uv); ln += w_
        p0, p1 = tun_pts[k - 1], a; slen = math.dist(p0, p1); syaw = math.atan2(p1[0] - p0[0], -(p1[1] - p0[1]))
        mx, my = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2; mg = (G(*p0) + G(*p1)) / 2
        for sg in (-1, 1):
            P.solid('arch', W3(mx + n[0] * (hw_t + .18) * sg, my + n[1] * (hw_t + .18) * sg, mg + hh / 2), (.18, hh / 2 + .3, slen / 2 + .04), syaw)
        P.solid('arch', W3(mx, my, mg + hh + hw_t * .88), (hw_t + .18, .22, slen / 2 + .04), syaw)
    prev = ring

# ---- seamless ground: smooth Corso Vannucci slabs + stepped Via Scura brick alley + far terrain ----
# 1. Playable Corso Vannucci seamless stone promenade (exact match with tilted box collider!)
P.far = False
cx0, cx1, cy0, cy1 = -11.0, 14.0, -24.0, 24.0
nx, ny = 14, 24
for j in range(ny):
    for i in range(nx):
        xa, xb = cx0 + (cx1 - cx0) * i / nx, cx0 + (cx1 - cx0) * (i + 1) / nx
        ya, yb = cy0 + (cy1 - cy0) * j / ny, cy0 + (cy1 - cy0) * (j + 1) / ny
        pts = [(xa, ya), (xb, ya), (xb, yb), (xa, yb)]
        P.poly('slabs', '#b8aea2', [W3(x, y, G(x, y)) for x, y in pts], [(x, y) for x, y in pts], n=(0, 1, 0))
# Subtle pale ashlar drainage gutters running cleanly along Corso Vannucci (no seam gaps!)
for gx_off in (-5.6, 5.4):
    for j in range(ny):
        ya, yb = cy0 + (cy1 - cy0) * j / ny, cy0 + (cy1 - cy0) * (j + 1) / ny
        xa = gx_off + ya * .20; xb = gx_off + yb * .20
        P.poly('ashlar', ST['lip'], [W3(xa - .14, ya, G(xa, ya) + .005), W3(xa + .14, ya, G(xa, ya) + .005), W3(xb + .14, yb, G(xb, yb) + .005), W3(xb - .14, yb, G(xb, yb) + .005)], [(0, ya), (.28, ya), (.28, yb), (0, yb)], n=(0, 1, 0))
# Exact tilted Corso ground collider matching y = y_osm * CORSO_SLOPE = -z_game * CORSO_SLOPE
corso_pitch = math.atan(CORSO_SLOPE)
P.solid('ground', (1.5, -1.0, 0.0), (11.0, 1.0, 25.0), 0.0, corso_pitch)

# 2. Via Scura stepped alley (from the arch at gx=-7.3 down to gx=-34): herringbone brick + pale stone lip + per-step colliders!
scura_pts = [(-6.8, .1), (-12.7, 1.4), (-32.3, 4.5), (-37.5, 5.4)]
Qsc = []
for a, b in zip(scura_pts, scura_pts[1:]):
    m = max(1, int(math.dist(a, b) / 1.0))
    Qsc += [(a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m) for i in range(m)]
Qsc.append(scura_pts[-1])
acc = [0.0]
for a, b in zip(Qsc, Qsc[1:]): acc.append(acc[-1] + math.dist(a, b))
tot = acc[-1]; nrm = []
for k in range(len(Qsc)):
    c, d = Qsc[max(0, k - 1)], Qsc[min(len(Qsc) - 1, k + 1)]; l = math.dist(c, d) or 1; nrm.append((-(d[1] - c[1]) / l, (d[0] - c[0]) / l))
def pt_sc(t):
    k = min(len(Qsc) - 2, max(0, bisect.bisect_right(acc, t) - 1))
    f = (t - acc[k]) / max(1e-6, acc[k + 1] - acc[k])
    return (Qsc[k][0] + (Qsc[k + 1][0] - Qsc[k][0]) * f, Qsc[k][1] + (Qsc[k + 1][1] - Qsc[k][1]) * f), nrm[k]
N_st = 48; hw_sc = 2.0
for k in range(N_st):
    (a, n0), (b, n1) = pt_sc(tot * k / N_st), pt_sc(tot * (k + 1) / N_st)
    ya, yb = G(*a), G(*b); ytop = max(ya, yb) + .02; stat['steps'] += 1
    L_ = lambda c, nn, x, h: W3(c[0] + nn[0] * x, c[1] + nn[1] * x, h)
    P.poly('herring', ST['steptint'], [L_(a, n0, -hw_sc, ytop), L_(b, n1, -hw_sc, ytop), L_(b, n1, hw_sc, ytop), L_(a, n0, hw_sc, ytop)], [(k * .6, -hw_sc), (k * .6 + .6, -hw_sc), (k * .6 + .6, hw_sc), (k * .6, hw_sc)], n=(0, 1, 0))
    dx, dy = b[0] - a[0], b[1] - a[1]; l = math.hypot(dx, dy) or 1; f2 = (b[0] - dx / l * .12, b[1] - dy / l * .12)
    P.poly('ashlar', ST['lip'], [L_(f2, n1, -hw_sc, ytop + .004), L_(b, n1, -hw_sc, ytop + .004), L_(b, n1, hw_sc, ytop + .004), L_(f2, n1, hw_sc, ytop + .004)], n=(0, 1, 0))
    P.poly('ashlar', ST['lip'], [L_(b, n1, -hw_sc, ytop - .26), L_(b, n1, hw_sc, ytop - .26), L_(b, n1, hw_sc, ytop + .004), L_(b, n1, -hw_sc, ytop + .004)], shade=[.72] * 4)
    # Real per-step box collider!
    mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; syaw = math.atan2(dx, -dy)
    P.solid('steps', W3(mx, my, ytop - .35), (hw_sc, .35, l / 2 + .02), syaw)

# Overhead flying buttress stone arches across Via Scura (signature Perugia look + real colliders!)
for t_f in (.32, .52, .72):
    a, n0 = pt_sc(tot * t_f); h_arch = G(*a) + 4.3; w_ = 1.9; t_ = (-n0[1], n0[0])
    for u in range(8):
        t0, t1 = math.pi * u / 8, math.pi * (u + 1) / 8
        f = lambda t, z, o: W3(a[0] + n0[0] * w_ * math.cos(t) + t_[0] * o, a[1] + n0[1] * w_ * math.cos(t) + t_[1] * o, z)
        y0, y1 = h_arch + w_ * .55 * math.sin(t0), h_arch + w_ * .55 * math.sin(t1); top_ = h_arch + w_ * .55 + .40
        for o, sg in ((.32, 1), (-.32, -1)):
            v = [f(t0, y0, o), f(t1, y1, o), f(t1, top_, o), f(t0, top_, o)]
            P.poly('rubble', ST['basetint'], v if sg < 0 else v[::-1], n=(t_[0] * sg, 0, -t_[1] * sg))
        P.poly('ashlar', ST['trim'][0], [f(t0, y0, -.32), f(t0, y0, .32), f(t1, y1, .32), f(t1, y1, -.32)], n=(0, -1, 0))
        P.poly('roof', ST['roofs'][0], [f(t0, top_, .36), f(t0, top_, -.36), f(t1, top_, -.36), f(t1, top_, .36)], n=(0, 1, 0))
    P.solid('arch', W3(a[0], a[1], h_arch + w_ * .55 + .15), (w_ + .2, .42, .35), math.atan2(t_[0], -t_[1]))

# 3. Far surrounding terrain mesh (low-poly, P.far = True)
P.far = True
fn = 24; fhx = RAD + 16
for j in range(-fn, fn):
    for i in range(-fn, fn):
        xa, xb = i / fn * fhx, (i + 1) / fn * fhx; ya, yb = j / fn * fhx, (j + 1) / fn * fhx
        # Skip inside the Corso Vannucci playable slab so no z-fighting
        if -10.5 <= (xa + xb) / 2 <= 13.5 and -23.5 <= (ya + yb) / 2 <= 23.5: continue
        pts = [(xa, ya), (xb, ya), (xb, yb), (xa, yb)]
        P.poly('slabs', ST['ground'], [W3(x, y, G(x, y) - .06) for x, y in pts], [(x, y) for x, y in pts], n=(0, 1, 0))

# ---- street life on Corso Vannucci: cafe parasols & tables, stone bollards, bench, trash bin, plants ----
P.far = False
def cafe(x, y, yaw):
    g = G(x, y); c = R.choice(ST['parasols'])
    P.cyl('wood', '#8a6a48', W3(x, y, g + 1.3), .03, 2.6, seg=6, surf='parasol')
    for k in range(8):
        a, b = [(1.30 * math.cos(yaw + .39 + k * math.pi / 4 + d), 1.30 * math.sin(yaw + .39 + k * math.pi / 4 + d)) for d in (0, math.pi / 4)]
        A_, B_, T_ = W3(x + a[0], y + a[1], g + 2.25), W3(x + b[0], y + b[1], g + 2.25), W3(x, y, g + 2.75)
        P.poly('matte', c, [A_, B_, T_]); P.poly('matte', c, [B_, A_, W3(x, y, g + 2.72)], shade=[.55] * 3)
        P.poly('matte', c, [(A_[0], A_[1] - .16, A_[2]), (B_[0], B_[1] - .16, B_[2]), B_, A_])
    P.solidcyl('parasol', W3(x, y, g + 2.45), 1.25, .24)
    P.cyl('metal', '#3a3633', W3(x, y, g + .38), .035, .74, seg=6)
    P.cyl('metal', '#d4cdc0', W3(x, y, g + .75), .40, .035, seg=14, surf='table')
    for k in range(3):
        t = yaw + k * 2.1; cx_, cy_ = x + .74 * math.cos(t), y + .74 * math.sin(t)
        P.box('wood', '#6b4a33', W3(cx_, cy_, g + .45), (.38, .04, .38), t)
        P.box('wood', '#6b4a33', W3(x + .93 * math.cos(t), y + .93 * math.sin(t), g + .70), (.04, .40, .36), t)
        for e in (.8, 2.4, 3.9, 5.5):
            P.rod('metal', '#2c2825', W3(cx_ + .16 * math.cos(t + e), cy_ + .16 * math.sin(t + e), g), W3(cx_ + .16 * math.cos(t + e), cy_ + .16 * math.sin(t + e), g + .45), .012, 4)

# Outdoor cafe sets along the east palazzo side of Corso Vannucci
for (cx_, cy_, cyaw) in ((4.8, 5.2, .3), (5.5, 9.2, 1.1), (3.6, -5.2, .7), (2.9, -9.2, 2.0)):
    if owner((cx_, cy_)) is None: cafe(cx_, cy_, cyaw)

# Classic stone bollards flanking the Via Scura arch & Corso edge
for (bx, by) in ((-6.3, 2.2), (-6.8, -2.0), (-5.2, 7.6), (-4.0, 12.2), (-8.2, -7.2)):
    if owner((bx, by)) is None:
        g = G(bx, by)
        P.cyl('ashlar', '#e8dcc6', W3(bx, by, g + .38), .14, .76, seg=10, r2=.12, surf='bollard')
        P.cyl('ashlar', '#efe5d2', W3(bx, by, g + .80), .12, .10, seg=10, r2=.06)

# Carved Umbrian stone bench + boombox resting on it
bg = G(4.5, 1.2)
P.box('ashlar', '#eadec8', W3(4.5, 1.2, bg + .42), (.62, .12, 2.3), -.20, surf='bench')
for dz in (-.75, .75):
    P.box('ashlar', '#dcd0ba', W3(4.5 - dz * .2, 1.2 + dz, bg + .19), (.48, .38, .24), -.20)
P.put('boombox', W3(4.45, 1.85, bg + .48), -1.3, .8, ratio=.35, surf=None)

# Metal trash bin (open-topped cup collider!) near the arch corner
tg = G(-5.8, -3.2)
P.put('metal_trash_can', W3(-5.8, -3.2, tg), .3, .9, obj=['metal_trash_can_rust'], ratio=.35, center=(0, 0, 0))
P.col.append(dict(t='cup', s='trash', c=[round(-5.8 - .42 * math.cos(.3), 3), round(tg + .40, 3), round(-(-3.2) + .18, 3)], r=.235, h=.40))

# A few lightweight terracotta-style potted plants by doorways (decimated lean!)
for (px_, py_, sc) in ((-6.6, 3.6, 1.0), (-5.6, -5.2, .9), (5.8, 2.8, 1.1), (4.6, -2.8, .95)):
    if owner((px_, py_)) is None:
        P.put('potted_plant_04', W3(px_, py_, G(px_, py_)), R.random() * 6, sc, ratio=.18)

# Overhead street cables across Via Scura
for t_f in (.25, .45, .65, .82):
    a, n0 = pt_sc(tot * t_f); h = G(*a) + 5.6
    P.cable(W3(a[0] + n0[0] * 2.1, a[1] + n0[1] * 2.1, h), W3(a[0] - n0[0] * 2.1, a[1] - n0[1] * 2.1, h + .2), .25, .012, 8)

print('PERUGIA DRESSED', len(B), 'buildings', stat, 'near', sum(b['near'] for b in B),
      'tris_est', sum(len(v['f']) for v in P.M.values()), 'colliders', len(P.col))

O = P.objects()
tb = math.atan2(math.sin(math.radians(48)) * -1, math.cos(math.radians(48)))
ub = (SUNU - .5) * 2 * math.pi; db = math.atan2(math.sin(ub), -math.cos(ub))
el = math.radians(ELEV); az = math.radians(48)
sun = (math.cos(el) * math.cos(az), math.sin(el), math.cos(el) * math.sin(az))
so = P.sky(HDR, db - tb, sun, (4.8, (1, .94, .84)), clip=8, strength=1.05)

if 'look' in MODE:
    P.look(PREV + '/p1.png', (2.2, 1.75, 4.2), (-7.8, 1.8, -.3), fov=68, res=(960, 540), spp=24)
    P.look(PREV + '/p2.png', (-6.2, 1.35, -.1), (-24.0, -3.5, -3.5), fov=68, res=(960, 540), spp=24)
if 'full' in MODE:
    P.bake(O, so, int(os.environ.get('LM', '2048')), OUT + '/lm_perugia.jpg', int(os.environ.get('SPP', '48')))
    P.export(O, OUT + '/perugia.json', dict(sun=sun, seaY=-14.0))
elif 'col' in MODE:
    P.export_col(OUT + '/perugia.json')
