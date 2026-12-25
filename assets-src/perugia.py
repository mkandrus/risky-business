"""Perugia in two looks from one layout: three linked rooms round the Via Scura landing.
This file is the layout: every size, every solid, every name. LOOK=blocks draws it in flat colour blocks. Otherwise perugia_stone.py dresses the same solids as a stone town.
x east, y up, z south. North (-z) is uphill. Three heights: the Corso +1.2, the landing 0, the terrace -4.
  landing    x -4..4      z -5.5..5.5    unchanged: broad steps, the arch, its toys
  square     x 2.5..14.5  z -28.7..-12.6 through the arch and to the right: fountain, loggia, cafe, clock, escalator
  terrace    x -21..-9    z 12..24       down the long stair and round the bend: well, tower bell, low roof, olive, the valley
  the loop   x -11.6..-9  z -16..15.4    a lane from the Corso to a balcony over the terrace, then the steep stair down. A passage off it looks out over the long stair
Every block is drawn and made solid by the same call, so nothing you can see lets a ball through.
Colours say what a thing is: green shutters, teal awnings, blue things a ball can land in, yellow things that ring, pink cloth and balconies, lilac thin arches,
orange lamps, brick red places a ball gets lost.
usage: ./build.sh perugia full kloofendal_48d_partly_cloudy_puresky .595 35     (`col` instead of `full` updates only the colliders)
       LOOK=blocks ./build.sh ...   writes previews/perugia_blocks.json, so the look the owner liked is safe. Add SAVE=1 to put it in the game after a layout change
       node assets-src/looks.mjs    checks that both looks are the same to a ball"""
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from place import *
from toys import sphere

A = sys.argv[sys.argv.index('--') + 1:]
OUT, PREV, HDR, SUNU, ELEV = A[0], A[1], A[2], float(A[3]), float(A[4])
MODE = A[5] if len(A) > 5 else 'full'
LOOK = os.environ.get('LOOK', 'stone'); BLOCKS = LOOK == 'blocks'
if BLOCKS and not os.environ.get('SAVE'): OUT = PREV
FILE = 'perugia_blocks' if BLOCKS else 'perugia'
BOX = []                                 # every plain box of the layout, for the stone look to draw walls on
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

S_('ground', 'the ground', 'pave', risk=0)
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
S_('cellar', 'the cellar', 'stone', call=False)
S_('misc', 'something', 'stone', call=False)
# the square
S_('loggia', 'the loggia', 'plaster', risk=1)
S_('palazzo', 'the red palace', 'plaster', risk=1)
S_('cafe', 'the cafe', 'plaster', risk=1)
S_('fountain', 'the fountain', 'stone', risk=1)
S_('bowl', 'the top bowl of the fountain', 'plastic', risk=2)
S_('parasol', 'the parasol', 'cloth', risk=2)
S_('clock', 'the town clock', 'metal', risk=2)
S_('griffin', 'the griffin', 'metal', risk=3)
S_('tenda', 'the cafe awning', 'tin', risk=2)
S_('mobile', 'the escalator', 'metal', call=False)
S_('gate', 'the little gate', 'metal', risk=3)
# the lane and the long stair
S_('rose', 'the rose house', 'plaster', risk=1)
S_('little', 'the little arch', 'stone', risk=2)
S_('bridge', 'the bridge house', 'plaster', risk=2)
S_('lane', 'the lane shutters', 'slats', risk=2)
S_('shrine', 'the little shrine', 'metal', risk=3)
S_('linen', 'the washing', 'cloth', risk=2)
S_('lookout', 'the stair balcony', 'metal', risk=2)
S_('stairshut', 'the stair shutters', 'slats', risk=2)
S_('post', 'the letter box', 'tin', risk=3)
S_('canopy', 'the door canopy', 'tin', risk=2)
# the terrace
S_('steep', 'the steep stair', 'stone', risk=1)
S_('garden', 'the garden wall', 'brick', risk=1)
S_('belvedere', 'the high balcony', 'metal', risk=2)
S_('well', 'the well', 'plastic', risk=2)
S_('campana', 'the tower bell', 'bell', risk=3)
S_('tower', 'the bell tower', 'stone', risk=2)
S_('lean', 'the low roof', 'tiles', risk=2)
S_('olive', 'the olive tree', 'wood', risk=2)
S_('view', 'the valley arch', 'stone', risk=2)
S_('vespa', 'the scooter', 'tin', risk=2)
S_('valley', 'the valley', 'cloth', call=False)
# the roofs
S_('convent', 'the convent', 'plaster', risk=2)
S_('scaffold', 'the ladder', 'wood', risk=3)               # this name is one the hands know how to climb (climb.js)
S_('passerella', 'the rooftop bridge', 'wood', call=False)
S_('tinozza', 'the wash tub', 'plastic', risk=3)
S_('gallo', 'the weathercock', 'metal', risk=4)
S_('parabola', 'the satellite dish', 'tin', risk=3)
S_('colombaia', 'the pigeon house', 'wood', risk=2)
S_('camino', 'the convent chimney', 'brick', risk=2)
S_('fumo', 'the convent kitchen', 'stone', call=False)
S_('squilla', 'the convent bell', 'bell', risk=3)
S_('orto', "the nun's tomatoes", 'cloth', risk=2)

P.tag('arch.key', 'the keystone of the big arch')
P.tag('flying.key', 'the keystone of the flying arch')
P.tag('lantern.glass', 'the glass of the lantern', 'glass')
P.tag('awning.edge', 'the edge of the bar awning')
P.tag('balcony.rail', "the rail of the cat's balcony")
P.tag('loggia.column', 'a column of the loggia', 'stone')
P.tag('loggia.key', 'the keystone of the loggia')
P.tag('clock.face', 'the face of the town clock', 'glass')
P.tag('griffin.wing', 'a wing of the griffin')
P.tag('tenda.edge', 'the edge of the cafe awning')
P.tag('little.key', 'the keystone of the little arch')
P.tag('view.key', 'the keystone of the valley arch')
P.tag('olive.leaves', 'the leaves of the olive tree', 'cloth')
P.tag('vespa.seat', 'the seat of the scooter', 'cloth')
P.tag('shrine.lamp', 'the lamp of the little shrine', 'glass')
for h, n in (('corso', 'the house on the Corso'), ('brick', 'the brick house'), ('pale', 'the pale house'), ('palazzo', 'the red palace'), ('loggia', 'the loggia'), ('rose', 'the rose house'), ('cafe', 'the cafe'), ('corner', 'the corner house'), ('convent', 'the convent')):
    P.tag(h + '.window', 'a window on ' + n, 'glass')
    if h in ('palazzo', 'rose', 'cafe', 'corner', 'convent'): P.tag(h + '.door', 'the door of ' + n if h in ('palazzo', 'cafe', 'convent') else 'a door of ' + n, 'wood')

C = dict(ground='#cfc3b2', stairs='#ddd4c6', riser='#a89a8a', arch='#ddcfb2', ochre='#d8ad5c', flying='#ab9fc6', pale='#eedfc6', brick='#d3a088', corner='#e6c79c',
         shutter='#5fa173', awning='#4fa3b5', balcony='#d79aa8', cat='#5b5866', lantern='#e2803f', bell='#e6b52e', basin='#7fb2dc', drain='#c4604f', cellar='#c4604f', corso='#f3f0e6',
         loggia='#e9c79a', palazzo='#cf8a72', cafe='#efd9a8', fountain='#e4dccd', bowl='#7fb2dc', parasol='#e58fa3', clock='#e6b52e', griffin='#e6b52e', tenda='#4fa3b5', mobile='#c4604f', gate='#c4604f',
         rose='#dda48f', little='#ab9fc6', bridge='#d8ad5c', lane='#5fa173', shrine='#e2803f', linen='#e58fa3', lookout='#d79aa8', stairshut='#5fa173', post='#e6b52e', canopy='#4fa3b5',
         steep='#ddd4c6', garden='#d9b48c', belvedere='#d79aa8', well='#7fb2dc', campana='#e6b52e', tower='#eedfc6', lean='#d9774a', olive='#8fae6b', view='#ab9fc6', vespa='#4fa3b5', valley='#a9bd7f',
         convent='#efd9b8', scaffold='#9b7a5c', passerella='#9b7a5c', tinozza='#7fb2dc', gallo='#e6b52e', parabola='#fbf6ea', colombaia='#fbf6ea', camino='#c98a6e', fumo='#c4604f', squilla='#e6b52e', orto='#8fae6b')
GLASS, DOOR, WHITE, WOOD = '#6d86a0', '#8f4a45', '#fbf6ea', '#9b7a5c'

def block(surf, x0, x1, y0, y1, z0, z1, tint=None):
    x0, x1 = sorted((x0, x1)); y0, y1 = sorted((y0, y1)); z0, z1 = sorted((z0, z1))   # a box the wrong way round is drawn but not solid
    if not P.far: BOX.append((surf, x0, x1, y0, y1, z0, z1, tint))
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

# ---- the slice of the Corso you see through it. The square opens to the right, behind the brick house ----
QX0, QX1, QN, QS = 2.5, 14.5, -26.5, AZ - DEEP            # the square: west, east, the front of the loggia, the south side
block('corso', -11.6, QX0, TOP - .4, 13, CZ - 1, CZ)

# ---- the two side houses; the drain is a mouth at the foot of the brick one ----
DZ0, DZ1, DH = .9, 3.3, .5
block('pale', -9, -W, -.4, 10, AZ - DEEP, S)
block('brick', W, 9, DH, 10, AZ - DEEP, S)
block('brick', W, 9, -.4, DH, AZ - DEEP, DZ0); block('brick', W, 9, -.4, DH, DZ1, S)
block('drain', W, 5.2, -2.0, -1.8, DZ0, DZ1)
block('drain', 5.2, 5.4, -2.0, DH, DZ0, DZ1)
block('drain', W - .2, W, -2.0, -.4, DZ0, DZ1)
for a, b in ((DZ0 - .2, DZ0), (DZ1, DZ1 + .2)): block('drain', W, 5.2, -2.0, -.4, a, b)

# ---- the stair down, between the corner houses, to a way round the bend that opens onto the terrace ----
LK0, LK1, PASS = 10.0, 12.4, TOP + 2.6                     # the passage through the corner house, from the lane to a balcony over the stair
block('corner', -9, SX0, -5, 6.5, S, LK0); block('corner', -9, SX0, -5, 6.5, LK1, 21.5)
block('corner', -9, SX0, -5, TOP - .3, LK0, LK1); block('ground', -9, SX0, TOP - .3, TOP, LK0, LK1); block('corner', -9, SX0, PASS, 6.5, LK0, LK1)
block('corner', SX1, 9, -5, 6.5, S, 25)
P.stairs('matte', C['stairs'], SX0, SX1, S, 0, DN, -DRISE, DRUN, 1, 'steps', [C['riser']])
block('steps', -9, SX1, BOT - .4, BOT, BZ, 24, C['stairs'])
block('corner', -9, -6.4, -1.3, .5, 20.5, 25)              # a low roof over the last bit, so the terrace opens up after a pinch
block('corner', -6.4, SX1, -1.3, .5, 24, 25)
# its end wall, with a cellar hatch along the foot of it: what comes straight down the stair goes in
HX0, HX1, HH = -2.3, 1.1, .5
block('corner', -9, SX1, BOT + HH, -1.3, 24, 25); block('corner', -9, HX0, -12, BOT + HH, 24, 25); block('corner', HX1, SX1, -12, BOT + HH, 24, 25)
block('cellar', HX0, HX1, -6.2, -6, 24, 25.4); block('cellar', HX0, HX1, -6.2, BOT + HH, 25.2, 25.4); block('cellar', HX0, HX1, -6.2, BOT - .4, 23.8, 24)
for a, b in ((HX0 - .2, HX0), (HX1, HX1 + .2)): block('cellar', a, b, -6.2, BOT + HH, 25, 25.4)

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

def cup(surf, x, y, z, r, h, w=.04, foot=0, seg=24):
    """something a ball can land in: a round tub, y in its middle, h half its height. foot: how thick the leg under it is"""
    P.col.append(dict(t='cup', s=surf, c=[x, y, z], r=r, h=h, wall=w))   # first, because the shot finder takes the first piece with the name
    if foot: P.cyl('matte', C[surf], (x, y - h - foot[1] / 2, z), foot[0], foot[1], surf=surf, seg=16)
    f = lambda q, t, v: (x + q * math.cos(t), v, z + q * math.sin(t)); o, n, lo, hi = r + w, r - w, y - h, y + h
    for i in range(seg):
        a, b = [2 * math.pi * k / seg for k in (i, i + 1)]
        P.poly('matte', C[surf], [f(o, b, lo), f(o, a, lo), f(o, a, hi), f(o, b, hi)])
        P.poly('matte', C[surf], [f(n, a, lo), f(n, b, lo), f(n, b, hi), f(n, a, hi)], shade=[.75] * 4)
        P.poly('matte', C[surf], [f(n, b, hi), f(o, b, hi), f(o, a, hi), f(n, a, hi)], n=(0, 1, 0))
        P.poly('matte', C[surf], [f(n, b, lo + .02), f(n, a, lo + .02), (x, lo + .02, z)], n=(0, 1, 0), shade=[.75] * 3)
cup('basin', 3.2, .62, -4.7, .36, .30, foot=(.26, .32))    # the stone basin

# ==== helpers for the new rooms ====
def pane(surf, face, axis, mid, y0, y1, half, sign, tint, thick=.06):
    """a flat thing on a wall: window, door, shutter. The wall is at x or z = face, `sign` says which way it looks"""
    q = sorted((face, face + sign * thick)); r = (mid - half, mid + half)
    block(surf, *(r if axis == 'x' else q), y0, y1, *(q if axis == 'x' else r), tint)
def pair(surf, face, axis, mid, y0, y1, half, sign, tint=None):
    """two shutters"""
    for m in (-half / 2, half / 2): pane(surf, face, axis, mid + m, y0, y1, half / 2 - .02, sign, tint or C[surf], .08)
def archwall(surf, cx, spring, r, top, z0, z1, rim=.35, n=12):
    """a wall with a round hole in it, x from cx-r-rim to cx+r+rim, from the spring of the arch up to `top`"""
    q = r + rim; f = lambda k, x: math.sqrt(max(0, k * k - x * x))
    for i in range(n):
        a, b = -q + 2 * q * i / n, -q + 2 * q * (i + 1) / n; lo, hi = sorted((abs(a), abs(b)))
        block(surf, a + cx, b + cx, spring + (f(q, hi) + f(r, lo)) / 2, top, z0, z1)
    ring(surf, cx, spring, r, rim, z0, z1, math.pi / 2, n)
def rail(surf, x0, x1, y, z0, z1, h=.95):
    """a balcony rail of posts and a bar. Balls slip out between the posts"""
    t = .07; L = max(x1 - x0, z1 - z0); n = max(1, round(L / .42)); along = x1 - x0 > z1 - z0
    block(surf, x0, x1, y + h - .09, y + h, z0, z1); block(surf, x0, x1, y, y + .08, z0, z1)
    for i in range(n + 1):
        k = (L - t) * i / n
        if along: block(surf, x0 + k, x0 + k + t, y + .08, y + h - .09, z0, z1)
        else: block(surf, x0, x1, y + .08, y + h - .09, z0 + k, z0 + k + t)

# ==== the square on the Corso, one floor height with the slice ====
Y = TOP
block('ground', 9, QX1, Y - .4, Y, CZ, QS); block('ground', QX0, QX1, Y - .4, Y, -28.7, CZ)
block('corso', QX0 - 1, QX0, Y - .4, 10, -28.7, CZ - 1)
for x in (-8, -4.2): pane('corso.window', CZ, 'x', x, Y + 4.4, Y + 6.0, .55, 1, GLASS)       # high up, clear of the shot through the arch
pane('brick.window', QS, 'x', 6.6, Y + 4.4, Y + 5.9, .5, -1, GLASS); pane('pale.window', QS, 'x', -6.6, Y + 1.6, Y + 3.1, .5, -1, GLASS)
for z in (-19, -24.6): pane('corso.window', QX0, 'z', z, Y + 4.6, Y + 6.2, .55, 1, GLASS)
# the loggia: three round arches on four columns, with a room behind to bounce about in
PITCH = 3.75; LS = Y + 2.3
for i in range(4):
    x = QX0 + .375 + i * PITCH
    block('loggia.column', x - .36, x + .36, Y, Y + .3, -27.12, -26.48, WHITE); P.cyl('matte', WHITE, (x, Y + 1.2, -26.8), .27, 1.8, surf='loggia.column', seg=16); block('loggia.column', x - .36, x + .36, Y + 2.1, LS, -27.12, -26.48, WHITE)
for i in range(3): archwall('loggia', QX0 + .375 + (i + .5) * PITCH, LS, 1.5, Y + 4.4, -27.1, QN, rim=.375, n=10)
for x in (QX0, QX1 - .375): block('loggia', x, x + .375, LS, Y + 4.4, -27.1, QN)
block('loggia', QX0, QX1, Y - .4, Y + 4.4, -29.7, -28.7, '#d9ae7c'); block('loggia', QX0, QX1, Y + 4.4, 10.5, -29.7, QN)
for x in (4.6, 8.5, 12.4): pane('loggia.window', QN, 'x', x, Y + 5.6, Y + 7.3, .55, 1, GLASS)
block('loggia', QX0, QX1, 10.5, 10.75, -29.7, QN + .4, '#c9704f')
# the red palace: the clock, a door, and the mouth of the escalator
EZ0, EZ1, EH = -17.4, -13.8, 2.3
block('palazzo', QX1, 18, Y - .4, 11.5, -29.7, EZ0); block('palazzo', QX1, 18, Y - .4, 11.5, EZ1, QS); block('palazzo', QX1, 18, Y + EH, 11.5, EZ0, EZ1)
block('palazzo', QX1 - .4, 18, 11.5, 11.75, -29.7, QS, '#c9704f')
for z in (-25, -15.6): pane('palazzo.window', QX1, 'z', z, Y + 4.2, Y + 5.9, .55, -1, GLASS)
pane('palazzo.door', QX1, 'z', -21, Y, Y + 2.5, .8, -1, DOOR)
CK = Y + 4.3; block('clock', QX1 - .16, QX1, CK - .75, CK + .75, -21.75, -20.25); block('clock.face', QX1 - .20, QX1 - .16, CK - .58, CK + .58, -21.58, -20.42, WHITE)
block('clock.face', QX1 - .23, QX1 - .20, CK - .04, CK + .46, -21.04, -20.96, '#5b5866'); block('clock.face', QX1 - .23, QX1 - .20, CK - .04, CK + .04, -21.0, -20.66, '#5b5866')
ED = math.atan2(3.4, 6); slab('mobile', (QX1 + 3 - .05, Y - 1.7 - .1, (EZ0 + EZ1) / 2), EZ1 - EZ0, .2, math.hypot(6, 3.4), ED)
for i in range(9): x = QX1 + .5 + i * .6; block('mobile', x, x + .08, Y - (x - QX1) * 3.4 / 6 - .1, Y - (x - QX1) * 3.4 / 6 + .05, EZ0, EZ1, '#a84d40')
for z in (EZ0, EZ1): block('mobile', 18, 21, -3.4, Y + EH, *sorted((z, z + (.2 if z == EZ1 else -.2)))); block('mobile', QX1, 18, -3.4, Y - .4, *sorted((z, z + (.2 if z == EZ1 else -.2))))
block('mobile', 20.6, 20.8, -3.4, Y + EH, EZ0, EZ1, '#8f4a45'); block('mobile', 18, 20.8, Y + EH, Y + EH + .2, EZ0 - .2, EZ1 + .2)
block('gate', QX1 - .1, QX1, Y + .55, Y + .95, EZ0, EZ1); block('gate', QX1 - .14, QX1 + .02, Y, Y + 1.05, EZ0 - .06, EZ0 + .06); block('gate', QX1 - .14, QX1 + .02, Y, Y + 1.05, EZ1 - .06, EZ1 + .06)
# the cafe under the south wall, with its awning
block('cafe', 9, 18, Y - .4, 8.5, -6, QS); block('cafe', 9, 18, 8.5, 8.75, -6, QS - .4, '#c9704f')
def tilt(surf, c, w, thick, deep, a, tint=None): P.box('matte', tint or C[surf.split('.')[0]], c, (w, thick, deep), surf=surf, pitch=a)
TX, TY = 11.2, Y + 2.62
for i in range(5): tilt('tenda', (TX - 1.4 + .7 * i, TY, QS - .72), .7, .05, 1.5, -.33, WHITE if i % 2 else C['tenda'])
block('tenda.edge', TX - 1.75, TX + 1.75, TY - .48, TY - .26, QS - 1.46, QS - 1.42)
pane('cafe.door', QS, 'x', 10.3, Y, Y + 2.1, .5, -1, DOOR); pane('cafe.window', QS, 'x', 12.0, Y + .8, Y + 2.1, .75, -1, GLASS)
for x in (10.2, 12.6): pane('cafe.window', QS, 'x', x, Y + 4.4, Y + 5.9, .5, -1, GLASS)
# the fountain: a wide step, a drum, and a bowl on a stem you can land a ball in
FX, FZ = 8.5, -20.6
P.cyl('matte', C['fountain'], (FX, Y + .07, FZ), 1.75, .14, surf='fountain', seg=20); P.cyl('matte', C['fountain'], (FX, Y + .37, FZ), 1.35, .46, surf='fountain', seg=20); P.cyl('matte', '#a9d2ea', (FX, Y + .61, FZ), 1.18, .02, surf='fountain', seg=20)
cup('bowl', FX, Y + 1.38, FZ, .52, .17, .05, foot=(.16, .60))
# a parasol over a table
UX, UZ = 5.1, -24.0
P.cyl('matte', WHITE, (UX, Y + 1.15, UZ), .035, 2.3, surf='parasol', seg=8); P.cyl('matte', WOOD, (UX, Y + .72, UZ), .42, .05, surf='misc', seg=14)
for r, y in ((1.15, 2.15), (.85, 2.29), (.5, 2.43), (.16, 2.57)): P.cyl('matte', C['parasol'] if r != .85 else WHITE, (UX, Y + y, UZ), r, .14, surf='parasol', seg=12)
# the griffin, on a bracket on the pale wall
GY, GZ = Y + 2.9, -21.6
block('corso', QX0, QX0 + .75, GY - .2, GY, GZ - .75, GZ + .6)
for a in (-.42, .25):
    for x in (.16, .46): block('griffin', QX0 + x, QX0 + x + .12, GY, GY + .3, GZ + a, GZ + a + .14)
block('griffin', QX0 + .14, QX0 + .60, GY + .3, GY + .66, GZ - .48, GZ + .44); block('griffin', QX0 + .22, QX0 + .52, GY + .6, GY + 1.04, GZ - .62, GZ - .30); block('griffin', QX0 + .29, QX0 + .45, GY + .74, GY + .88, GZ - .78, GZ - .62, C['lantern'])
for x in (.06, .58): block('griffin.wing', QX0 + x, QX0 + x + .09, GY + .56, GY + 1.16, GZ - .1, GZ + .44); block('griffin.wing', QX0 + x, QX0 + x + .09, GY + 1.0, GY + 1.36, GZ + .2, GZ + .62)

# ==== the lane: from the west end of the Corso to a balcony over the terrace ====
LX0, LX1, TS = -11.6, -9.0, 12.0                           # the lane, and the north side of the terrace
block('ground', LX0, LX1, Y - .4, Y, CZ, 14); block('ground', LX0, LX1, Y - .3, Y, 14, 15.4)
block('rose', -21, LX0, -5, 9, CZ - 1, TS)
ring('little', (LX0 + LX1) / 2, Y + 2.1, 1.3, .4, QS + .1, QS + .8, math.pi / 2, 8)
for s in (-1, 1): block('little', *sorted(((LX0 + LX1) / 2 + s * 1.3, (LX0 + LX1) / 2 + s * 1.18)), Y, Y + 2.1, QS + .1, QS + .8)
block('bridge', LX0, LX1, Y + 3.0, Y + 5.6, -6.2, -3.4); pane('bridge', -6.2, 'x', -10.3, Y + 3.7, Y + 4.8, .45, -1, GLASS); pane('bridge', -3.4, 'x', -10.3, Y + 3.7, Y + 4.8, .45, 1, GLASS)
pair('lane', LX1, 'z', 1.0, Y + 1.5, Y + 3.1, .85, -1)
block('shrine', LX0, LX0 + .22, Y + 1.5, Y + 2.35, -1.45, -.75); block('shrine', LX0, LX0 + .34, Y + 2.35, Y + 2.45, -1.55, -.65); block('shrine', LX0, LX0 + .34, Y + 1.4, Y + 1.5, -1.55, -.65); block('shrine.lamp', LX0 + .22, LX0 + .30, Y + 1.65, Y + 2.2, -1.32, -.88, '#ffe3a3')
for i, x in enumerate((LX0 + .15, LX0 + 1.4)): block('linen', x, x + 1.05, Y + 2.05, Y + 3.35, 5.5, 5.53, (C['linen'], WHITE)[i])
block('linen', LX0, LX1, Y + 3.35, Y + 3.37, 5.505, 5.525, WHITE)
for z in (-9.6, 8.6): pane('rose.window', LX0, 'z', z, Y + 1.5, Y + 2.9, .5, 1, GLASS)
pane('rose.door', LX0, 'z', -14.3, Y, Y + 2.1, .55, 1, DOOR); pair('rose.window', LX0, 'z', -14.3, Y + 3.2, Y + 4.6, .6, 1, GLASS)
pane('rose.door', LX0, 'z', 3.2, Y, Y + 2.1, .5, 1, DOOR)
# the passage through the corner house to the balcony over the long stair
block('lookout', SX0, SX0 + .95, Y - .16, Y, LK0, LK1); rail('lookout', SX0 + .87, SX0 + .95, Y, LK0, LK1)
for z in (LK0, LK1 - .08): rail('lookout', SX0, SX0 + .87, Y, z, z + .08)
# the high balcony
rail('belvedere', LX0, LX1, Y, 15.32, 15.4); rail('belvedere', LX0, LX0 + .08, Y, 14.0, 15.32)

# ==== things to hit on the long stair ====
fall = lambda z: -DRISE * math.floor((z - S) / DRUN)
pair('stairshut', SX1, 'z', 11.2, Y + .55, Y + 2.1, .95, -1)
block('post', SX0, SX0 + .24, fall(8) + 1.05, fall(8) + 1.6, 7.75, 8.2); block('post', SX0 + .24, SX0 + .26, fall(8) + 1.42, fall(8) + 1.47, 7.82, 8.13, '#5b5866')
for i, x in enumerate((SX0 + .2, SX0 + 1.5, SX0 + 2.75)): block('linen', x, x + 1.1, fall(14.6) + 2.15, fall(14.6) + 3.35, 14.6, 14.63, (WHITE, C['linen'], WHITE)[i])
block('linen', SX0, SX1, fall(14.6) + 3.35, fall(14.6) + 3.37, 14.605, 14.625, WHITE)
FD = fall(17.4); pane('corner.door', SX1, 'z', 17.4, FD, FD + 2.0, .5, -1, DOOR); slab('canopy', (SX1 - .48, FD + 2.28, 17.4), 1.7, .05, 1.0, -.3)
for z in (13.0, 19.0): pane('corner.window', SX0, 'z', z, 2.4, 3.8, .5, 1, GLASS)

# ==== the terrace ====
T = BOT; TW, TE, TZ = -21.0, -9.0, 24.0
block('ground', TW, TE, T - .4, T, TS, TZ)
n = 29; rise = (TOP - T) / n; run = .29
for i in range(n - 1): x = LX0 - run * i; block('steep', x - run, x, T - .4, TOP - rise * (i + 1), TS, 14, (C['stairs'], '#cbbfae')[i % 2])
block('rose', LX0, LX1, T - .4, Y - .4, TS, 14)
for x in (-14.2, -17.4): pane('rose.window', TS, 'x', x, Y + 1.9, Y + 3.4, .55, 1, GLASS)
# the west wall with the bell tower on it, and the gate where the stair runs on down
GA, GB = 21.4, 23.3
block('garden', -22.2, TW, -12, 1.0, TS - 2, 14.6); block('garden', -22.2, TW, -12, .2, 17.4, GA); block('garden', -22.2, TW, -12, .2, GB, 25.2)
block('tower', -23.8, TW, -12, -.3, 14.6, 17.4)
for z in (14.6, 16.95): block('tower', -23.8, TW, -.3, 2.7, z, z + .45)
block('tower', -23.8, -23.5, -.3, 2.7, 15.05, 16.95)
for a, y in ((.15, 2.7), (-.25, 3.0), (-.7, 3.5)): block('tower', -23.8 - a, TW + a, y, y + .5, 14.6 - a, 17.4 + a, C['tower'] if a > 0 else '#c9704f')
for r, h, y in ((.62, .16, .28), (.52, .5, .6), (.36, .22, .95), (.10, 1.7, 1.9)): P.cyl('matte', C['campana'], (-21.75, y, 16), r, h, surf='campana', seg=16)
for i in range(16): x = TW - .32 * i; block('steps', x - .32, x, -12, T - .2 * i, GA, GB, C['stairs'] if i % 2 else '#c4604f')
block('gate', TW - .1, TW, T + .55, T + .95, GA, GB)
for z in (GA, GB): block('gate', TW - .16, TW + .06, T, T + 1.15, z - .09, z + .09)
# the valley side: two piers, a low wall, a thin arch to look through
VX0, VX1 = -18.6, -11.6
block('garden', -21, VX0, -12, .2, TZ, 25.2); block('garden', VX1, TE, -12, .2, TZ, 25.2); block('garden', VX0, VX1, -12, T + .95, TZ, TZ + .4)
for a, b in ((-22.2, VX0), (VX1, TE)): block('garden', a - .1, b + .1, .2, .4, TZ - .1, 25.3, '#c9704f')
VR = (3.5 ** 2 + 1.2 ** 2) / 2.4; ring('view', (VX0 + VX1) / 2, T + 3.1 + 1.2 - VR, VR, .45, TZ + .05, TZ + .75, math.asin(3.5 / VR), 9)
# a low tiled roof that gives the ball back, on two posts
slab('lean', (TE - .85, T + 2.45, 17.9), 3.4, .10, 1.8, -.36)
for z in (16.35, 19.45): block('misc', TE - 1.6, TE - 1.5, T, T + 2.12, z - .05, z + .05, WOOD)
pane('corner.door', TE, 'z', 17.9, T, T + 2.0, .55, -1, DOOR)
for z in (14.2, 18.4): pane('corner.window', TE, 'z', z + 1.5, 2.6, 4.1, .5, -1, GLASS)
cup('well', -15.2, T + .46, 18.0, .52, .46, .07)
# the olive tree in its box
OX, OZ = -18.7, 19.0
block('garden', OX - .5, OX + .5, T, T + .45, OZ - .5, OZ + .5); block('olive', OX - .09, OX + .09, T + .45, T + 1.7, OZ - .09, OZ + .09, WOOD)
for x, y, z, r in ((0, 2.35, 0, .78), (.55, 1.95, .25, .5), (-.45, 2.0, -.4, .52)): sphere(P, (OX + x, T + y, OZ + z), r, [C['olive'], '#9dbb78'], 'olive.leaves', seg=10, rings=6, tex='matte', swirl=0)
# the scooter
MX, MZ = -13.3, 23.35
for x in (-.55, .55): P.rod('matte', '#5b5866', (MX + x, T + .22, MZ - .06), (MX + x, T + .22, MZ + .06), .22, 14, surf='vespa'); block('vespa', MX + x - .14, MX + x + .14, T + .08, T + .36, MZ - .065, MZ + .065, '#5b5866')
block('vespa', MX - .75, MX - .05, T + .3, T + .72, MZ - .17, MZ + .17); block('vespa.seat', MX - .7, MX, T + .72, T + .82, MZ - .13, MZ + .13, '#5b5866'); block('vespa', MX - .1, MX + .45, T + .24, T + .32, MZ - .15, MZ + .15)
block('vespa', MX + .4, MX + .5, T + .24, T + 1.0, MZ - .2, MZ + .2); block('vespa', MX + .36, MX + .44, T + .98, T + 1.04, MZ - .32, MZ + .32, '#5b5866'); block('vespa', MX + .44, MX + .62, T + .84, T + 1.02, MZ - .09, MZ + .09)

# ==== seen from the roofs: every house is closed on top, and there is a way over them ====
# up the ladder on the high balcony, past the washing, over the little bridge to the nun's garden; down the other ladder to the low roof and the terrace
ROOFS = []; PITCH_ = .22; TILE_ = '#c9704f'                # every roof has the slope that the stone look gives its eaves
def gabled(surf, x0, x1, z0, z1, y, along, out=0.):
    """a pitched roof on a house that ends flat at y. along: the way the ridge runs. Filled, so nobody and no ball ends up inside"""
    a0, a1, b0, b1 = (x0, x1, z0, z1) if along == 'z' else (z0, z1, x0, x1); half = (a1 - a0) / 2; m = (a0 + a1) / 2; rise = math.tan(PITCH_) * half; ROOFS.append((surf, x0, x1, z0, z1, y, along, rise, out))
    at_ = lambda a, v, b: (a, v, b) if along == 'z' else (b, v, a); L = (half + out) / math.cos(PITCH_)
    for s in (-1, 1):
        yaw = s * math.pi / 2 if along == 'z' else (0 if s > 0 else math.pi)
        P.box('matte', TILE_, at_(m + s * (half + out) / 2, y + rise - math.tan(PITCH_) * (half + out) / 2 + .03, (b0 + b1) / 2), (b1 - b0, .06, L), yaw, surf=surf, pitch=PITCH_)
    for i in range(3): q = half * (1 - (i + 1) / 4); lo, hi = at_(m - q, y + rise * i / 4, b0 + .03), at_(m + q, y + rise * (i + 1) / 4, b1 - .03); P.box('matte', C[surf], [(p + r) / 2 for p, r in zip(lo, hi)], [r - p for p, r in zip(lo, hi)], surf=surf)
    P.of = surf
    for b, s in ((b0, -1), (b1, 1)): P.poly('matte', C[surf], [at_(a0, y, b), at_(a1, y, b), at_(m, y + rise, b)], n=(0, 0, s) if along == 'z' else (s, 0, 0))
    P.of = None
block('corso', LX0, 1.5, TOP - .4, 13, -28.7, CZ - 1)      # behind the Corso stands a whole house now, not a wall
RY = 6.5; CX = 9.0; CTOP = 11.5
block('convent', CX, 16, -12, CTOP, -6, 27)                # the convent: too tall to climb, wall against wall with the rest
gabled('ochre', -W, W, AZ - DEEP, AZ, 10, 'x'); gabled('pale', -9, -W, AZ - DEEP, S, 10, 'z'); gabled('brick', W, 9, AZ - DEEP, S, 10, 'z'); gabled('rose', -21, LX0, CZ - 1, TS, 9, 'z')
gabled('corso', LX0, 1.5, -28.7, CZ, 13, 'x', .35); gabled('loggia', QX0, QX1, -29.7, QN + .4, 10.75, 'x'); gabled('palazzo', QX1 - .4, 18, -29.7, QS, 11.75, 'z'); gabled('cafe', 9, 18, QS - .4, -6, 8.75, 'x'); gabled('convent', CX, 16, -6, 27, CTOP, 'z')
RW0, RE1 = 11.0, 13.0                                      # west: tiles south of this. East: tiles north of this. The rest is flat, to stand on
gabled('corner', -9, SX0, RW0, 21.5, RY, 'z'); gabled('corner', SX1, 9, S, RE1, RY, 'z')
# walls to look over, not to step over: beyond them is the valley, and that is where a ball goes
block('corner', SX1, 9, RY, RY + .85, 23.95, 25); block('corner', -9, SX1, .5, 1.25, 24.0, 25)
# two ladders and a bridge
LA0, LA1 = 14.82, 15.32; block('scaffold', -9.06, -9, Y, RY + .02, LA0, LA1); LB0, LB1 = -8.4, -7.9; block('scaffold', LB0, LB1, .5, RY + .02, 21.5, 21.56)
PZ0, PZ1 = 16.6, 18.2; block('passerella', SX0, SX1, RY - .2, RY, PZ0, PZ1)
for z in (PZ0, PZ1 - .07): rail('passerella', SX0, SX1, RY, z, z + .07, .85)
# west roof: a wash tub, washing on two posts, a satellite dish on the wall behind, a weathercock on the ridge
WX, WZ = -4.2, 7.1; cup('tinozza', WX, RY + .41, WZ, .46, .40, .05)
WL = 9.5
for x in (-8.5, -4.7): block('misc', x - .04, x + .04, RY, RY + 2.0, WL - .04, WL + .04, WOOD)
block('linen', -8.46, -4.74, RY + 1.93, RY + 1.95, WL - .01, WL + .01, WHITE)
for i in range(3): block('linen', -8.3 + i * 1.18, -7.25 + i * 1.18, RY + .72, RY + 1.93, WL - .015, WL + .015, (WHITE, C['linen'], '#7fb2dc')[i])
DX, DY, DZ = -6.6, 8.45, S + .42; P.box('matte', C['parabola'], (DX, DY, DZ), (.86, .86, .06), surf='parabola', pitch=-.35); block('parabola', DX - .03, DX + .03, DY - .45, DY - .39, S, S + .30)
GX, GZ_ = -5.8, 13.6; GH = RY + math.tan(PITCH_) * 3.2; block('gallo', GX - .03, GX + .03, GH, GH + 1.35, GZ_ - .03, GZ_ + .03); block('gallo', GX - .03, GX + .03, GH + 1.35, GH + 1.8, GZ_ - .34, GZ_ + .34)
# east roof: the chimney that leads to the convent kitchen, the bell over the convent door, a pigeon house, tomatoes
KX, KZ, KR, KH = 6.7, 9.4, .5, 8.3
for a, b, c, d in ((-KR - .16, KR + .16, -KR - .16, -KR), (-KR - .16, KR + .16, KR, KR + .16), (-KR - .16, -KR, -KR, KR), (KR, KR + .16, -KR, KR)): block('camino', KX + a, KX + b, RY, KH, KZ + c, KZ + d)
block('fumo', KX - KR, KX + KR, RY, RY + .85, KZ - KR, KZ + KR)   # higher than the tiles that run through it, or a ball lies on the roof inside the chimney
QX, QY, QZ = 8.5, RY + 2.75, 15.9; block('squilla', QX - .03, CX, QY + .24, QY + .30, QZ - .03, QZ + .03); P.cyl('matte', C['squilla'], (QX, QY, QZ), .20, .44, surf='squilla', seg=16); P.cyl('matte', C['squilla'], (QX, QY + .25, QZ), .05, .06, surf='squilla', seg=8)
NZ = 18.6; pane('convent.door', CX, 'z', NZ, RY, RY + 2.05, .5, -1, DOOR)
for z in (14.4, 21.4): pane('convent.window', CX, 'z', z, RY + 2.9, RY + 4.2, .45, -1, GLASS)
HX, HZ = 3.2, 21.3; block('colombaia', HX - .08, HX + .08, RY, RY + 1.05, HZ - .08, HZ + .08, WOOD); block('colombaia', HX - .45, HX + .45, RY + 1.05, RY + 1.7, HZ - .4, HZ + .4)
for s in (-1, 1): slab('colombaia', (HX + s * .29, RY + 1.83, HZ), 1.0, .05, .72, s * .5, '#5fa173')
OX0, OX1, OZ0, OZ1 = 5.0, 8.2, 22.75, 23.35; block('orto', OX0, OX1, RY, RY + .42, OZ0, OZ1, '#d9774a'); block('orto', OX0 + .08, OX1 - .08, RY + .42, RY + 1.25, OZ0 + .1, OZ1 - .1)
# ==== where the people of the town sit (locals.js) ====
def stool(x, z, y): P.cyl('matte', WOOD, (x, y + .43, z), .19, .05, surf='misc', seg=12); P.cyl('matte', WOOD, (x, y + .2, z), .05, .4, surf='misc', seg=8); P.cyl('matte', WOOD, (x, y + .015, z), .15, .03, surf='misc', seg=12)
SCX, SCZ = 13.15, -24.4; P.cyl('matte', WHITE, (SCX, Y + .70, SCZ), .40, .06, surf='misc', seg=16); P.cyl('matte', WHITE, (SCX, Y + .335, SCZ), .10, .67, surf='misc', seg=10)
for s in (-1, 1): stool(SCX, SCZ + s * .78, Y)
BNZ0, BNZ1 = 14.45, 15.75; block('misc', TE - .50, TE - .06, T + .39, T + .45, BNZ0, BNZ1, WOOD)
for z in (BNZ0 + .1, BNZ1 - .22): block('misc', TE - .46, TE - .10, T, T + .39, z, z + .12, WHITE)
PNZ = 8.0; pane('corner.window', SX0, 'z', PNZ, 2.6, 4.0, .45, 1, '#5b4a52', .02)

# ---- far away, in blocks: the valley under the terrace, stepped roofs behind the long stair, one tower, two lines of hills ----
if BLOCKS:
    P.far = True; R = P.r
    FIELD = ('#a9bd7f', '#c2c980', '#8fae6b', '#d9c987', '#b5b276')
    for i in range(8):
        for j in range(9):                                     # fields that climb as they go away, or the garden wall would hide them
            x, z = -62 + i * 11, 24.4 + j * 11; h = -11 + max(0, j - 1) * 1.05 - .4 * ((i * 3 + j * 5) % 3); block('valley', x, x + 11, -20, h, z, z + 11, FIELD[(i * 2 + j * 3) % 5])
    for x, z in ((-23, 31), (-21.4, 33), (-19.6, 35.5), (-9, 38), (-7.5, 36), (-29, 40), (-31, 38)):
        for k in range(3): block('valley', x - .7 + k * .2, x + .7 - k * .2, -12 + k * 1.7, -10.3 + k * 1.7, z - .7 + k * .2, z + .7 - k * .2, '#5f8a5c')
    for x, z, w, y in ((-16.4, 71, 4, -3.6), (-33, 60, 3.4, -5), (-24, 92, 5, -1.6), (-9.5, 82, 4, -2.4)): block('valley', x, x + w, -14, y, z, z + w, C['pale']); block('valley', x - .3, x + w + .3, y, y + .7, z - .3, z + w + .3, '#c9704f')
    for z, top in ((69, -1.5), (82, .8)):
        x = -46
        while x < 46:
            w = R.uniform(5, 9); h = R.uniform(-1.6, 1.6)
            if x < -7: x += w; continue                        # leave the valley open in front of the terrace
            block('misc', x, x + w, -30, top + h, z, z + 8, R.choice((C['pale'], C['rose'], C['corner'], C['loggia']))); block('misc', x - .2, x + w + .2, top + h, top + h + .5, z - .2, z + 8.2, '#c9704f'); x += w
    block('misc', 1.5, 5, -30, 9, 90, 93.5, C['pale']); block('misc', 1.2, 5.3, 9, 9.8, 89.7, 93.8, '#c9704f')
    for r, top, tint in ((150, 7, '#c3d6a4'), (230, 19, '#cfe0cf'), (330, 50, '#dbe6ef')):   # hills all the way round
        for i in range(40): a = i * math.pi / 20; w = r * math.pi / 20; h = top + top * .15 * math.sin(i * 1.3 + r); P.box('matte', tint, (r * math.sin(a), h / 2 - 15, r * math.cos(a)), (w + 2, h + 30, 20), a, surf='misc')
    for z, top in ((-37, 15.5), (-48, 19), (-60, 23)):     # the town goes on up the hill behind the Corso
        x = -52
        while x < 52: w = R.uniform(5, 9); h = R.uniform(-1.3, 1.5); block('misc', x, x + w, 0, top + h, z - 8, z, R.choice((C['pale'], C['rose'], C['corner'], C['loggia']))); block('misc', x - .2, x + w + .2, top + h, top + h + .5, z - 8.2, z + .2, TILE_); x += w
    for x, z, w, y in ((-15, -44, 3.6, 29), (11, -41, 4.2, 26)): block('misc', x, x + w, 0, y, z, z + w, C['pale']); block('misc', x - .3, x + w + .3, y, y + .8, z - .3, z + w + .3, TILE_)
    for i in range(6): block('misc', -36 - (i % 2) * 6, -28 - (i % 2) * 6, -20, 9 - i * .9, -26 + i * 6, -20.2 + i * 6, (C['rose'], C['pale'], C['corner'])[i % 3])
P.far = False

def lift(f, floor=.34):
    """block look only: raise the darkest baked light so every face reads"""
    import subprocess
    e = f'val*{1 - floor}+{255 * floor}'; t = f[:-4] + '_t.jpg'
    subprocess.run(['/opt/homebrew/bin/ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-vf', f'format=gbrp,lutrgb=r={e}:g={e}:b={e}', '-q:v', '2', '-pix_fmt', 'yuvj444p', t], check=True); os.replace(t, f)

SOLIDS = len(P.col); WAY = math.radians(72 if BLOCKS else 78)   # the sun: low in the west, looking up the stair at the arch
sun = tuple(math.cos(math.radians(ELEV)) * v for v in (math.cos(WAY), math.tan(math.radians(ELEV)), math.sin(WAY)))
if not BLOCKS:
    from types import SimpleNamespace
    from perugia_stone import dress
    LAMPS = dress(SimpleNamespace(**globals()))
    assert len(P.col) == SOLIDS, 'the dressing changed the layout: give trim no surf='

print('houses', 0, 'colliders', len(P.col))
if 'budget' in MODE: P.budget(int(os.environ.get('LM', '3072')), 1.6)
elif 'col' in MODE: P.export_col(f'{OUT}/{FILE}.json')
else:
    O = P.objects(); LM, SPP = int(os.environ.get('LM', '2048' if BLOCKS else '3072')), int(os.environ.get('SPP', '128'))
    tb = math.atan2(-math.sin(WAY), math.cos(WAY)); ub = (SUNU - .5) * 2 * math.pi; db = math.atan2(math.sin(ub), -math.cos(ub))
    if BLOCKS:
        so = P.sky(HDR, db - tb, sun, (4.8, (1, .94, .84)), clip=8, strength=1.3); P.bake(O, so, LM, f'{OUT}/lm_{FILE}.jpg', SPP, gap=1.6)
        lift(f'{OUT}/lm_{FILE}.jpg'); P.export(O, f'{OUT}/{FILE}.json', dict(sun=sun, seaY=-60))
    else:
        so = P.sky(HDR, db - tb, sun, (6.2, (1, .86, .68)), clip=8, strength=3.0)
        for (p, e, c, r) in LAMPS: l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('p', l); o.location = B3(p); bpy.context.scene.collection.objects.link(o)
        P.bake(O, so, LM, f'{OUT}/lm_{FILE}.jpg', SPP, 1, True, 1.6); P.export(O, f'{OUT}/{FILE}.json', dict(sun=sun, seaY=-60, sunPower=5.2, sunColor=[1, .87, .70]))
