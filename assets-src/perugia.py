"""Perugia, second try: the Via Scura landing in plain grey blocks (steps 1 and 2 of PERUGIA.md).
x east, y up, z south. North (-z) is uphill: broad steps, the arch, a slice of the Corso. South is the long stair down.
Every block is drawn and made solid by the same call, so nothing you can see lets a ball through.
usage: ./build.sh perugia full kloofendal_48d_partly_cloudy_puresky .595 35     (`col` instead of `full` updates only the colliders)"""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from place import *

A = sys.argv[sys.argv.index('--') + 1:]
OUT, PREV, HDR, SUNU, ELEV = A[0], A[1], A[2], float(A[3]), float(A[4])
MODE = A[5] if len(A) > 5 else 'full'
reset(); P = Place('perugia', 7); S_ = P.surface

# ---- sizes to play with ----
W = 4.0                                  # the landing is 2 W wide
N, S = -5.5, 5.5                         # and runs from N to S
UP, RISE, RUN = 8, .15, .45              # broad steps up to the arch
TOP = UP * RISE; AZ = N - UP * RUN       # height of the arch floor, and where its front face stands
DEEP = 3.5                               # how thick the bridge house is
CZ = -16.0                               # the far side of the Corso, close enough to send a ball back through the arch
AR, SPRING = 1.5, TOP + 2.5              # the arch: half its width, and where it starts to curve
SX0, SX1 = -2.6, 1.4                     # the stair down, left and right edge
DN, DRISE, DRUN = 28, 4 / 28, .5
BOT = -DN * DRISE; BZ = S + DN * DRUN    # the foot of the stair

S_('ground', 'the landing', 'pave', risk=0)
S_('stairs', 'the broad steps', 'stone', risk=1)
S_('steps', 'the long stair', 'stone', risk=3)
S_('arch', 'the big arch', 'stone', risk=1)
S_('ochre', 'the bridge room', 'plaster', risk=2)
S_('flying', 'the flying arch', 'stone', risk=2)
S_('pale', 'the pale house', 'plaster', risk=1)
S_('brick', 'the brick house', 'brick', risk=1)
S_('corner', 'the corner house', 'plaster', risk=1)
S_('shutter', 'the green shutters', 'slats', risk=2)
S_('awning', 'the bar awning', 'tin', risk=2)
S_('balcony', "the cat's balcony", 'metal', risk=3)
S_('cat', 'the cat', 'cloth', call=False)
S_('lantern', 'the lantern', 'metal', risk=3)
S_('bell', 'the wall bell', 'bell', risk=4)
S_('basin', 'the stone basin', 'plastic', risk=2)
S_('drain', 'the drain', 'stone', call=False)
S_('corso', 'the house on the Corso', 'stone', risk=3)
S_('misc', 'something', 'stone', call=False)

P.tag('arch.key', 'the keystone of the big arch')
P.tag('flying.key', 'the keystone of the flying arch')
P.tag('lantern.glass', 'the glass of the lantern', 'glass')
P.tag('awning.edge', 'the edge of the bar awning')
P.tag('balcony.rail', "the rail of the cat's balcony")

C = dict(ground='#9a9b9e', stairs='#c4c5c6', riser='#85878c', arch='#ddcfb2', ochre='#d8ad5c', flying='#ab9fc6', pale='#c3c3c0', brick='#adaeb2', corner='#b7b9bd',
         shutter='#5fa173', awning='#4fa3b5', balcony='#d79aa8', cat='#5b5866', lantern='#e2803f', bell='#e6b52e', basin='#7fb2dc', drain='#d08a78', corso='#f3f0e6', far='#a9afb8')

def block(surf, x0, x1, y0, y1, z0, z1, tint=None):
    P.box('matte', tint or C[surf.split('.')[0]], ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), surf=surf)
def slab(surf, c, along_z, thick, across, tilt, tint=None):
    """a box leaning in the x-y plane: `across` runs along x, dropping towards +x as tilt grows"""
    P.box('matte', tint or C[surf.split('.')[0]], c, (along_z, thick, across), math.pi / 2, surf=surf, pitch=tilt)
def ring(surf, cx, cy, r, thick, z0, z1, half, n):
    """an arch built of n wedge stones, `half` radians each side of straight up"""
    d = 2 * half / n
    for i in range(n):
        t = -half + d * (i + .5); m = r + thick / 2
        slab(surf + ('.key' if abs(i - (n - 1) / 2) < 1 else ''), (cx + m * math.sin(t), cy + m * math.cos(t), (z0 + z1) / 2), z1 - z0, thick, 2 * (r + thick) * math.tan(d / 2), t)

# ---- the ground you play on ----
block('ground', -W, W, -.4, 0, N, S)
P.stairs('matte', C['stairs'], -W, W, N, 0, UP, RISE, RUN, -1, 'stairs', [C['riser']])
block('ground', -9, 9, TOP - .4, TOP, CZ, AZ)

# ---- the arch, and the room above it ----
for s in (-1, 1):
    block('arch', *sorted((s * AR, s * W)), TOP - .4, SPRING, AZ - DEEP, AZ)
    block('arch', *sorted((s * (AR + .5), s * W)), SPRING, 5.6, AZ - DEEP, AZ)
    block('arch', *sorted((s * AR, s * (AR + .5))), TOP, SPRING, AZ, AZ + .08)
ring('arch', 0, SPRING, AR, .5, AZ - DEEP, AZ + .08, math.pi / 2, 10)
for i in range(20):
    a, b = -2 + i * .2, -1.8 + i * .2; lo, hi = sorted((abs(a), abs(b)))
    y = SPRING + (math.sqrt(max(0, 2 ** 2 - hi ** 2)) + math.sqrt(max(0, AR ** 2 - lo ** 2))) / 2
    block('arch', a, b, y, 5.6, AZ - DEEP, AZ)
block('ochre', -W, W, 5.6, 10, AZ - DEEP, AZ)
def shutters(face, axis, mid, y0, y1, half, sign):
    for a, b in ((-half, -.02), (.02, half)):
        q = sorted((face, face + sign * .07)); r = (mid + a, mid + b)
        block('shutter', *(r if axis == 'x' else q), y0, y1, *(q if axis == 'x' else r))
shutters(AZ, 'x', 0, 6.0, 7.5, .65, 1)

# ---- the slice of the Corso you see through it ----
block('corso', -10, 10, TOP - .4, 13, CZ - 1, CZ)
for s in (-1, 1): block('corso', *sorted((s * 9, s * 10)), TOP - .4, 11, CZ, AZ - DEEP)

# ---- the two side houses; the drain is a mouth at the foot of the brick one ----
DZ0, DZ1, DH = .9, 3.3, .5
block('pale', -9, -W, -.4, 10, AZ - DEEP, S)
block('brick', W, 9, DH, 10, AZ - DEEP, S)
block('brick', W, 9, -.4, DH, AZ - DEEP, DZ0); block('brick', W, 9, -.4, DH, DZ1, S)
block('drain', W, 5.2, -2.0, -1.8, DZ0, DZ1)
block('drain', 5.2, 5.4, -2.0, DH, DZ0, DZ1)
block('drain', W - .2, W, -2.0, -.4, DZ0, DZ1)
for a, b in ((DZ0 - .2, DZ0), (DZ1, DZ1 + .2)): block('drain', W, 5.2, -2.0, -.4, a, b)

# ---- the stair down, between the corner houses, to a covered passage that turns left ----
block('corner', -9, SX0, -5, 6.5, S, 21.5)
block('corner', SX1, 9, -5, 6.5, S, 25)
P.stairs('matte', C['stairs'], SX0, SX1, S, 0, DN, -DRISE, DRUN, 1, 'steps', [C['riser']])
block('steps', -9, SX1, BOT - .4, BOT, BZ, 24, C['stairs'])
block('corner', -9, SX1, -1.3, .5, 20.5, 25)               # the roof over the passage
block('corner', -9, SX1, -5, -1.3, 24, 25, '#e2e3e4')       # its end wall
block('corner', -9, -8, -4.4, -1.3, 21.5, 24, '#e2e3e4')    # round the bend

# ---- toys ----
ring('flying', 0, 4.7 - 10.4, 10.4, .5, .6, 1.4, math.asin(W / 10.4), 8)
shutters(W, 'z', -1.0, 1.6, 3.3, .95, -1)
block('shutter', W - .16, W, 1.48, 1.58, -2.05, .05)

AW0, AW1 = 2.5, 4.9                                        # the bar awning: sheet, front lip, two struts
slab('awning', (-W + .62, 2.62, (AW0 + AW1) / 2), AW1 - AW0, .05, 1.32, .33)
block('awning.edge', -W + 1.22, -W + 1.26, 2.2, 2.42, AW0, AW1)
for z in (AW0 + .06, AW1 - .06): slab('awning', (-W + .61, 2.32, z), .04, .04, 1.24, -.12)

BA0, BA1, BY, BX1 = -3.3, -.6, 2.7, -2.75                              # the balcony, and the cat that keeps what lands in it
block('balcony', -W, BX1, BY - .16, BY, BA0, BA1)
block('balcony.rail', BX1 - .08, BX1, BY, BY + .42, BA0, BA1)
for z in (BA0, BA1 - .08): block('balcony.rail', -W, BX1 - .08, BY, BY + .42, z, z + .08)
block('cat', -W, BX1 - .08, BY, BY + .05, BA0 + .08, BA1 - .08, '#c98190')
block('cat', -3.30, -3.02, BY + .05, BY + .58, -2.15, -1.55)
block('cat', -3.25, -2.99, BY + .58, BY + .88, -1.78, -1.46)
for x in (-3.25, -3.06): block('cat', x, x + .07, BY + .88, BY + 1.0, -1.66, -1.58)

LZ = -4.5                                                  # the lantern on its arm
block('lantern', -W, -3.42, 3.62, 3.68, LZ - .03, LZ + .03)
block('lantern.glass', -3.62, -3.28, 3.12, 3.56, LZ - .17, LZ + .17)
block('lantern', -3.68, -3.22, 3.56, 3.62, LZ - .23, LZ + .23)

BX, BLY, BLZ = 3.70, 3.1, -3.7                             # the wall bell on its bracket
block('bell', BX - .03, W, BLY + .22, BLY + .28, BLZ - .03, BLZ + .03)
P.cyl('matte', C['bell'], (BX, BLY, BLZ), .17, .40, surf='bell', seg=16)
P.cyl('matte', C['bell'], (BX, BLY + .22, BLZ), .05, .06, surf='bell', seg=8)

QX, QZ, QR, QY, QH, QW = 3.2, -4.7, .36, .62, .30, .04     # the basin: a cup on a foot
P.col.append(dict(t='cup', s='basin', c=[QX, QY, QZ], r=QR, h=QH, wall=QW))   # first, because the shot finder takes the first piece named basin
P.cyl('matte', C['basin'], (QX, .16, QZ), .26, .32, surf='basin', seg=16)
for i in range(24):
    a, b = [2 * math.pi * k / 24 for k in (i, i + 1)]; f = lambda r, t, y: (QX + r * math.cos(t), y, QZ + r * math.sin(t))
    o, n, lo, hi = QR + QW, QR - QW, QY - QH, QY + QH
    P.poly('matte', C['basin'], [f(o, b, lo), f(o, a, lo), f(o, a, hi), f(o, b, hi)])
    P.poly('matte', C['basin'], [f(n, a, lo), f(n, b, lo), f(n, b, hi), f(n, a, hi)], shade=[.75] * 4)
    P.poly('matte', C['basin'], [f(n, b, hi), f(o, b, hi), f(o, a, hi), f(n, a, hi)], n=(0, 1, 0))
    P.poly('matte', C['basin'], [f(n, b, lo + .02), f(n, a, lo + .02), (QX, lo + .02, QZ)], n=(0, 1, 0), shade=[.75] * 3)

# ---- far away: stepped roofs, one tower, two lines of hills ----
P.far = True; R = P.r
for z, top, tint in ((42, -1.5, '#b3b5b9'), (62, .8, '#aeb2ba')):
    x = -46
    while x < 46: w = R.uniform(5, 9); h = R.uniform(-1.6, 1.6); block('misc', x, x + w, -30, top + h, z, z + 8, tint); x += w
block('misc', 1.5, 5, -30, 9, 70, 73.5, '#b9b4ab')
for z, top, tint in ((150, 6, '#aab6c4'), (230, 14, '#b9c5d3')):
    for i in range(-9, 10): block('misc', i * 24 - 12, i * 24 + 12, -30, top + 3.5 * math.sin(i * 1.3 + z) + 2 * math.sin(i * .5), z, z + 30, tint)
P.far = False

def lift(f, floor=.34):
    """grey-box only: raise the darkest baked light so every face reads. Take this out when the real lighting is made"""
    import subprocess
    e = f'val*{1 - floor}+{255 * floor}'; t = f[:-4] + '_t.jpg'
    subprocess.run(['/opt/homebrew/bin/ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-vf', f'format=gbrp,lutrgb=r={e}:g={e}:b={e}', '-q:v', '2', '-pix_fmt', 'yuvj444p', t], check=True); os.replace(t, f)

print('houses', 0, 'colliders', len(P.col))
if 'col' in MODE: P.export_col(OUT + '/perugia.json')
else:
    O = P.objects(); T = math.radians(72)                  # the sun: low in the west, looking up the stair at the arch
    tb = math.atan2(-math.sin(T), math.cos(T)); ub = (SUNU - .5) * 2 * math.pi; db = math.atan2(math.sin(ub), -math.cos(ub)); el = math.radians(ELEV)
    sun = (math.cos(el) * math.cos(T), math.sin(el), math.cos(el) * math.sin(T))
    so = P.sky(HDR, db - tb, sun, (4.8, (1, .94, .84)), clip=8, strength=1.3)
    P.bake(O, so, int(os.environ.get('LM', '2048')), OUT + '/lm_perugia.jpg', int(os.environ.get('SPP', '128')))
    lift(OUT + '/lm_perugia.jpg')
    P.export(O, OUT + '/perugia.json', dict(sun=sun, seaY=-60))
