"""Perugia in stone, the parts that came with climbing: the roofs and what stands on them, the places where the people sit, and everything far away.
Called by dress() in perugia_stone.py. The same rule holds here: the layout's own solids (perugia.py) are drawn with P.mute, trim gets its shape from Place.seal()."""
import math
from stonekit import *
import stonekit as K
from lifekit import _cloth
place.TILE.update(scrub=7.0)
CREAM, IRON = '#eadfca', '#3a403f'
GREEN = ('#7f9583', '#8a9c85', '#74897b')
WALLT = ('#ecd3ab', '#dca28a', '#e9b98c', '#e8bd7c', '#d9c4a2', '#cfa184')
WALLS = dict(ochre=('plaster', '#e9b45f'), pale=('plaster', '#ecd3ab'), brick=('mattone', '#f7e6d8'), rose=('plaster', '#dca28a'), corso=('plaster', '#efe0c4'), loggia=('plaster', '#e8bd7c'), palazzo=('plaster', '#d39a80'), cafe=('plaster', '#f0d092'), convent=('plaster', '#ffdcab'), corner=('plaster', '#efd7ae'))

def cloth(P, x0, x1, y0, y1, z, tint, tint2=None, k0=0., bands=0):
    """a sheet of washing that sways, drawn round the layout's flat one"""
    w, h = x1 - x0, y1 - y0; n = max(6, int(w / .1))
    col = lambda a, b: tint2 if tint2 and bands and int(a * bands * 2 + .5) % 2 else tint2 if tint2 and not bands and (.70 < b < .82 or .88 < b < .92) else None
    _cloth(P, lambda a, b: ((x0 + a * w, y1 - b * h + .012 * math.sin(a * math.pi * 3 + k0) * (1 - b), z + .016 * math.sin(a * w * 13 + k0) * (.35 + b * 1.3)), b * h, col(a, b)), n, 7, tint)
    P.mute += 1
    for a in (.06, .5, .94): P.box('wood', WOODY('#d8b27a'), (x0 + w * a, y1 - .005, z), (.018, .09, .035))
    P.mute -= 1

def pitched(P, R_, eaves=True):
    """tiles on one of the layout's pitched roofs, a row of round tiles along the ridge, closed gable ends"""
    surf, x0, x1, z0, z1, y, along, rise, out = R_; a0, a1, b0, b1 = (x0, x1, z0, z1) if along == 'z' else (z0, z1, x0, x1); half = (a1 - a0) / 2; m = (a0 + a1) / 2; t = rise / half; pitch = math.atan(t); tex, tint = WALLS[surf]
    at_ = lambda a, v, b: (a, v, b) if along == 'z' else (b, v, a); L = (half + out) / math.cos(pitch); P.mute += 1; roof = vary('#f3e4d8', .03)
    for s in (-1, 1):
        yaw = s * math.pi / 2 if along == 'z' else (0 if s > 0 else math.pi)
        P.box('coppi', roof, at_(m + s * (half + out) / 2, y + rise - t * (half + out) / 2 + .03, (b0 + b1) / 2), (b1 - b0, .06, L), yaw, pitch=pitch)
    for b, s in ((b0, -1), (b1, 1)):
        quad(P, tex, tint, [at_(a0, y, b + s * .002), at_(a1, y, b + s * .002), at_(m, y + rise, b + s * .002)], at_(0, 0, s))
        if half > 2.4 and surf in ('pale', 'brick', 'rose', 'convent'):
            c = at_(m, y + rise * .06, b + s * .012); ux, uz = (1, 0) if along == 'z' else (0, 1); disc_ = lambda r_, k: [(c[0] + ux * r_ * math.cos(6.2832 * i / 18) + (0 if ux else s * k), c[1] + r_ * math.sin(6.2832 * i / 18), c[2] + uz * r_ * math.cos(6.2832 * i / 18) + (s * k if ux else 0)) for i in range(18)]; quad(P, 'plaster', STONE, disc_(.36, 0), at_(0, 0, s)); quad(P, 'glass', '#2a3238', disc_(.25, .006), at_(0, 0, s))
            for k in (0, 1): P.box('paint', '#d8cfba', (c[0] + (0 if ux else s * .008), c[1], c[2] + (s * .008 if ux else 0)), ((.03 if k else .5) if ux else .01, .5 if k else .03, .01 if ux else (.03 if k else .5)))
    P.mute -= 1; n = max(1, round((b1 - b0) / .42))
    for i in range(n): p, q = b0 + (b1 - b0) * i / n, b0 + (b1 - b0) * (i + 1) / n; P.rod('plaster', vary('#cf8a66', .13), at_(m, y + rise + .035, p), at_(m, y + rise + .05, q + .03), .085, 7)

def openwin(P, w, u, v0, v1, half, green, d=.02):
    """a window that stands open: a dark room, the glass folded in, shutters back, a deep sill. Somebody leans out of it"""
    g = d + .006; plate(P, w, u - half, u + half, v0, v1, d, g, 'matte', '#4a3a34', '', shade=.75)
    for a, b in ((-half, -half * .62), (half * .62, half)): plate(P, w, u + a, u + b, v0 + .02, v1, g, g + .004, 'matte', '#efe6d4', '')
    plate(P, w, u - half, u + half, v1 - .10, v1, g + .004, g + .02, 'paint', '#d8cfba', ''); surround(P, w, u, half, v0, v1, STONE, out=.10)
    t = vary(green, .05); leaf(P, w, u - half * 2 - .10, u - half - .12, v0, v1, .076, .115, t); leaf(P, w, u + half + .12, u + half * 2 + .10, v0, v1, .076, .115, t)

def hedge(P, G, c, r, n, cols, lit=True, k=.07): P.mute += 1; egg(P, 'matte', '#46563a', c, (r * .72,) * 3, seg=9, rows=6); P.mute -= 1; G.ball(c, r, n, cols, lit, k, 1, .5, .1)

def roofs(P, L, R, G, lamp):
    from perugia_stone import cup, lampost, under
    Y, S, SX0, SX1, RY, CX, C = L.Y, L.S, L.SX0, L.SX1, L.RY, L.CX, L.C
    for r in L.ROOFS: pitched(P, r)
    # the bell tower gets a proper cap
    P.mute += 1; e = 1.64; x, z, y = (-23.8 + L.TW) / 2, 16.0, 3.2; q = [(x - e, y, z - e), (x + e, y, z - e), (x + e, y, z + e), (x - e, y, z + e)]; P.mute -= 1
    for i in range(4): a, b = q[i], q[(i + 1) % 4]; m = ((a[0] + b[0]) / 2 - x, 0, (a[2] + b[2]) / 2 - z); quad(P, 'coppi', '#ecd9cc', [a, b, (x, y + 1.46, z)], (m[0], 1.2, m[2]))
    quad(P, 'plaster', '#d9c4a4', q, (0, -1, 0))
    for i in range(4): P.rod('plaster', '#cf8a66', q[i], (x, y + 1.46, z), .07, 7)
    P.rod('metal', IRON, (x, y + 1.3, z), (x, y + 2.2, z), .02, 6); P.rod('metal', IRON, (x, y + 1.95, z - .22), (x, y + 1.95, z + .22), .016, 6)
    # ---- walls that only somebody on a roof sees ----
    convW, paleS, brickS, roseE, houseS, convS = ('z', CX, -1), ('x', S, 1), ('x', S, 1), ('z', L.LX0, 1), ('x', 21.5, 1), ('x', 27, 1)
    G1 = lambda col, lit=True: (G, col, lit)
    course(P, convW, S, 27, 8.95, .13, .06); eave(P, convW, S, 27, L.CTOP - .14, .42)
    door(P, convW, L.NZ, RY, RY + 2.05, .5, None, '#b98a5e', d=.03)
    P.box('coppi', '#ecd9cc', (CX - .30, RY + 2.52, L.NZ), (1.6, .07, .74), -math.pi / 2, pitch=.35)
    for zz in (L.NZ - .62, L.NZ + .62): P.box('wood', WOODY('#6e5038'), (CX - .22, RY + 2.36, zz), (.44, .09, .08))
    for z in (14.4, 21.4): window(P, convW, z, RY + 2.9, RY + 4.2, .45, None, 'open', GREEN[0], d=.03, box=G1('#d2443a') if z > 20 else None)
    for z in (7.6, 11.2, 18.0, 24.6): window(P, convW, z, RY + 2.9, RY + 4.2, .45, 'convent', R.choice(('open', 'half')), GREEN[0])
    window(P, convW, 21.4, RY + .95, RY + 2.0, .36, 'convent', bars=True); window(P, convW, 11.4, RY + 1.0, RY + 2.1, .4, 'convent', 'closed', GREEN[1])
    # a stone niche round the convent bell
    z = L.QZ; top = L.QY + .62
    for s in (-1, 1): plate(P, convW, z + s * .5 - .1, z + s * .5 + .1, L.QY - .55, top, 0, .12, 'plaster', vary(STONE))
    plate(P, convW, z - .72, z + .72, top, top + .16, 0, .2, 'plaster', vary(STONE)); plate(P, convW, z - .4, z + .4, L.QY - .55, top, 0, .012, 'plaster', '#c98f72', ''); plate(P, convW, z - .72, z + .72, L.QY - .67, L.QY - .55, 0, .2, 'plaster', vary(STONE))
    P.mute += 1; quad(P, 'plaster', '#f3e8d4', [(CX - .1, top + .16, z - .72), (CX - .1, top + .16, z + .72), (CX - .1, top + .62, z)], (-1, 0, 0)); P.mute -= 1
    for a in (-1, 1): P.box('coppi', '#ecd9cc', (CX - .14, top + .42, z + a * .39), (.28, .05, .95), 0, pitch=a * .588)
    P.mute += 1; lathe(P, 'chrome', '#b88f4a', (L.QX, L.QY - .22, z), [(.225, 0), (.205, .03), (.165, .08), (.148, .16), (.11, .21 * 1.0), (.03, .235)], None, 20, solid=False); lathe(P, 'chrome', '#b88f4a', (L.QX, L.QY - .02, z), [(.13, 0), (.12, .10), (.07, .20), (.02, .24)], None, 18, solid=False); under(P, L.QX, L.QY - .216, z, .222)
    P.rod('paint', IRON, (CX, L.QY + .27, z), (L.QX - .03, L.QY + .27, z), .028, 7); P.rod('paint', IRON, (CX, L.QY - .02, z), (L.QX + .12, L.QY + .25, z), .014, 6); P.rod('paint', IRON, (L.QX, L.QY - .2, z), (L.QX, L.QY - .27, z), .03, 7); P.mute -= 1
    # the big painted advertisement on the brick house, and a sign by the convent door
    dec = lambda name, o, w, h, yaw, d=.02: P.dyn.append(dict(kind='decal', name=name, o=o, w=w, h=h, yaw=yaw, d=d))
    dec('p_ciocco', [4.55, RY + .75, S], 4.0, 2.45, 0); dec('p_convento', [CX, RY + 1.15, 17.0], .82, .55, -math.pi / 2); dec('p_muro', [L.LX1, Y + 1.0, -2.95], 2.75, 2.45, -math.pi / 2); dec('p_jazz', [L.LX0, Y + 1.15, 13.55], .72, 1.02, math.pi / 2, .006); dec('p_jazz', [L.LX0, Y + 1.15, -11.25], .72, 1.02, math.pi / 2, .006); dec('p_jazz', [L.QX1, Y + 1.0, -26.2], .72, 1.02, -math.pi / 2, .006)
    window(P, paleS, -7.9, RY + 1.0, RY + 2.3, .42, 'pale', 'half', GREEN[0], box=G1('#e06a86')); window(P, paleS, -5.0, RY + 1.0, RY + 2.3, .42, 'pale', 'closed', GREEN[0])
    window(P, brickS, 8.0 + .0, 5.0, 5.01, .01, None) if 0 else None
    quoins(P, -4, S, 1, 1, RY, 9.85) if 0 else None
    # ---- edges of the flat roofs: a stone curb, so the floor does not end like paper ----
    for w, u0, u1 in ((('z', -9, -1), S, L.RW0), (('z', SX0, 1), S, L.RW0), (('z', SX1, -1), L.RE1, 23.9)): P.box('plaster', vary(STONE), at(*w, (u0 + u1) / 2, RY + .035, -.10), (.2, .07, u1 - u0) if w[0] == 'z' else (u1 - u0, .07, .2))
    P.box('plaster', vary(STONE), ((-9 + SX0) / 2, RY + .035, S + .10), (6.4, .07, .2))
    P.mute += 1
    for x0, x1, z, y in ((SX1, 9, 24.45, RY + .85), (-9, SX1, 24.48, 1.25)): P.box('coppi', '#ecd9cc', ((x0 + x1) / 2, y + .02, z), (x1 - x0, .05, 1.2))
    P.mute -= 1; P.part(None, dict(t='box', c=[(SX1 + 9) / 2, RY + .87, 24.45], h=[(9 - SX1) / 2, .025, .6], r=[0, 0, 0])); P.part(None, dict(t='box', c=[(SX1 - 9) / 2, 1.27, 24.48], h=[(SX1 + 9) / 2, .025, .6], r=[0, 0, 0]))
    # bands in the paving
    P.mute += 1
    def band(x0, x1, z0, z1, y, tint='#eee0ca', d=.004): quad(P, 'plaster', vary(tint, .03), [(x0, y + d, z0), (x1, y + d, z0), (x1, y + d, z1), (x0, y + d, z1)], (0, 1, 0))
    for z in (15.7, 18.6, 21.5): band(SX1 + .2, 9, z, z + .16, RY)
    for x in (3.9, 6.4): band(x, x + .16, L.RE1, 23.95, RY, d=.005)
    band(-8.8, SX0 - .2, 8.1, 8.26, RY)
    # ---- ladders and the bridge ----
    for w, u0, u1, v0, v1 in ((('z', -9, -1), L.LA0, L.LA1, Y, RY), (('x', 21.5, 1), L.LB0, L.LB1, .5, RY)):
        wood = WOODY('#a9825a')
        for u in (u0 + .03, u1 - .03): P.rod('wood', wood, at(*w, u, v0, .05), at(*w, u, v1 + .02, .05), .032, 7)
        for i in range(int((v1 - v0) / .30)): P.rod('wood', vary(wood, .06), at(*w, u0, v0 + .22 + .30 * i, .048), at(*w, u1, v0 + .22 + .30 * i, .048), .02, 6)
        plate(P, w, u0 + .03, u1 - .03, v0, v1, 0, .008, 'plaster', '#cdb48e', '')
        P.mute -= 1
        for u in (u0 - .02, u1 + .02): c = at(*w, u, v1 + .45, .05); P.rod('paint', IRON, at(*w, u, v1 - .3, .05), c, .022, 7); P.rod('paint', IRON, c, at(*w, u, v1 + .45, -.35), .022, 7); P.rod('paint', IRON, at(*w, u, v1 + .45, -.35), at(*w, u, v1, -.35), .022, 7)
        P.mute += 1
    n = 14
    for i in range(n): x = SX0 + (SX1 - SX0) * (i + .5) / n; P.box('wood', vary('#f3dcb8', .07), (x, RY - .03, (L.PZ0 + L.PZ1) / 2), ((SX1 - SX0) / n - .012, .06, L.PZ1 - L.PZ0))
    for z in (L.PZ0 + .16, L.PZ1 - .16): P.box('wood', WOODY('#8a6a4c'), ((SX0 + SX1) / 2, RY - .13, z), (SX1 - SX0, .14, .16))
    P.box('wood', WOODY('#7a5c42'), ((SX0 + SX1) / 2, RY - .13, (L.PZ0 + L.PZ1) / 2), (SX1 - SX0, .10, 1.3), faces='-y')
    for b in L.BOX:                                        # its rails, thinner than the solid ones
        if b[0] == 'passerella' and b[3] >= RY - .001: x0, x1, y0, y1, z0, z1 = b[1:7]; P.box('paint', '#8a6648', ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, min(z1 - z0, .06)))
    P.mute -= 1
    for s, z in ((-1, L.PZ0), (1, L.PZ1)):                 # flower boxes hang on the outside of the bridge
        w = ('x', z, s); planter(P, w, -1.5, RY + .30, .55, 0, G1('#d2443a')); planter(P, w, .3, RY + .30, .55, 0, G1('#f4eede'))
    # ---- west roof ----

    cup(P, L.WX, RY + .41, L.WZ, .46, .40, .05, 'wood', '#e6cfae', rim='#d8c2a0', water=True); P.mute += 1
    for v in (.16, .62): hoop(P, 'metal', '#8d9498', (L.WX, RY + v, L.WZ), .515, .014, None, 'y', 0, 24, 5)
    for x in (-8.5, -4.7): P.box('wood', WOODY('#8a6a4c'), (x, RY + 1.0, L.WL), (.08, 2.0, .08)); P.box('wood', WOODY('#8a6a4c'), (x, RY + 1.96, L.WL), (.07, .07, .5)) if 0 else None
    P.rod('plastic', '#e9e2d0', (-8.5, RY + 1.94, L.WL), (-4.7, RY + 1.94, L.WL), .010, 5); P.mute -= 1
    for i, (a, b) in enumerate((('#f4eede', '#c23a4a'), ('#d7607f', None), ('#7fb0c8', '#f4eede'))): cloth(P, -8.3 + i * 1.18, -7.25 + i * 1.18, RY + .72, RY + 1.93, L.WL, a, b, i * 2., 3 if i == 2 else 0)
    # a basket, a stool, a cat's cushion
    P.mute += 1; lathe(P, 'wood', '#e2c596', (-3.9, RY, 9.0), [(.20, 0), (.27, .26), (.29, .27), (.27, .285), (.24, .27), (.18, .06), (.02, .05)], None, 16, solid=False); egg(P, 'matte', '#f4eede', (-3.9, RY + .22, 9.0), (.2, .10, .2), seg=10, rows=6); P.mute -= 1; P.part(None, dict(t='cyl', c=[-3.9, RY + .14, 9.0], r=.26, h=.14)); P.part(None, dict(t='cyl', c=[-3.9, RY + .27, 9.0], r=.18, h=.05))
    # the dish: a shallow bowl over the flat plate the layout has
    x, y, z = L.DX, L.DY, L.DZ; e = .35; ce, se = math.cos(e), math.sin(e); f = lambda q, a, d: (x + q * math.cos(a), y + q * math.sin(a) * ce + d * se, z - q * math.sin(a) * se + d * ce); seg = 24; P.mute += 1
    for sg, c in ((1, '#eef0ee'), (-1, '#b9bfc2')):
        for k in range(3):
            r0, r1 = .43 * k / 3, .43 * (k + 1) / 3; dd = lambda r: -.03 + .30 * r * r + sg * .004
            for i in range(seg):
                a, b = 2 * math.pi * i / seg, 2 * math.pi * (i + 1) / seg; q_ = [f(r1, a, dd(r1)), f(r1, b, dd(r1))] + ([f(r0, b, dd(r0)), f(r0, a, dd(r0))] if k else [f(0, 0, dd(0))]); m = a + math.pi / seg; quad(P, 'paint', c, q_, tuple(sg * v for v in (-.3 * math.cos(m) * r1 * 2, se - .2 * math.sin(m) * r1, ce)))
    hoop_ = [f(.43, 2 * math.pi * i / seg, .028) for i in range(seg)]
    for a, b in zip(hoop_, hoop_[1:] + hoop_[:1]): P.rod('paint', '#d3d7d6', a, b, .012, 5)
    P.mute -= 1
    for a in (.7, 2.4, 4.71): P.rod('metal', '#6a6e74', f(.40, a, .02), f(0, 0, .40), .008, 5)
    P.rod('paint', '#5b6064', f(0, 0, .40), f(0, 0, .32), .035, 9); P.rod('paint', '#8d9498', (x, y - .42, S), (x, y - .42, S + .30), .022, 7); P.rod('paint', '#8d9498', (x, y - .42, S + .30), f(0, 0, -.04), .022, 7)
    # the weathercock
    x, z, g = L.GX, L.GZ_, L.GH; y = g + 1.35; gold = '#c9a04a'; P.mute += 1; P.rod('paint', IRON, (x, g - .05, z), (x, y + .1, z), .024, 7); q = lambda a, b: (z + a, y + b); body = [(-.30, .13), (-.24, .30), (-.33, .46), (-.20, .42), (-.10, .24), (.04, .20), (.12, .30), (.14, .42), (.20, .45), (.27, .385), (.225, .345), (.23, .22), (.16, .10), (.04, .03), (-.12, .03)]
    for sx in (-1, 1):
        for i in range(1, len(body) - 1): P.mute += 0; quad(P, 'metal', gold, [(x + sx * .026, q(*p)[1], q(*p)[0]) for p in ((0, .15), body[i], body[i + 1])], (sx, 0, 0))
        quad(P, 'metal', gold, [(x + sx * .026, q(*p)[1], q(*p)[0]) for p in ((0, .15), body[-1], body[0])], (sx, 0, 0)); quad(P, 'metal', gold, [(x + sx * .026, q(*p)[1], q(*p)[0]) for p in ((0, .15), body[0], body[1])], (sx, 0, 0)); quad(P, 'paint', '#b8423a', [(x + sx * .028, q(*p)[1], q(*p)[0]) for p in ((.13, .42), (.12, .52), (.17, .47), (.20, .53), (.215, .445))], (sx, 0, 0)); egg(P, 'matte', '#2a2118', (x + sx * .03, y + .405, z + .19), (.004, .014, .014), seg=6, rows=4)
    for a, b in zip(body, body[1:] + body[:1]): P.rod('metal', '#a8823a', (x, q(*a)[1], q(*a)[0]), (x, q(*b)[1], q(*b)[0]), .027, 5)
    P.mute -= 1; P.rod('paint', IRON, (x - .3, y - .22, z), (x + .3, y - .22, z), .013, 6); P.rod('paint', IRON, (x, y - .22, z - .3), (x, y - .22, z + .3), .013, 6)
    for d in ((.3, 0), (-.3, 0), (0, .3), (0, -.3)): P.box('metal', gold, (x + d[0], y - .22, z + d[1]), (.05, .06, .05))
    # ---- east roof ----
    K4 = L.KX, L.KZ; KH = L.KH; o = L.KR + .16                    # the big chimney: the bricks are a wall like any other, this is its stone lip
    for a, b, c, d in ((-o, o, -o, -L.KR), (-o, o, L.KR, o), (-o, -L.KR, -L.KR, L.KR), (L.KR, o, -L.KR, L.KR)):
        P.box('plaster', vary(STONE), (K4[0] + (a + b) / 2, KH + .03, K4[1] + (c + d) / 2), (b - a, .06, d - c))
    for i in range(2): P.box('plaster', vary(STONE), (K4[0], KH - .28 + .0, K4[1] + (-1, 1)[i] * (o + .015)), (2 * o + .06, .08, .03)); P.box('plaster', vary(STONE), (K4[0] + (-1, 1)[i] * (o + .015), KH - .28, K4[1]), (.03, .08, 2 * o))
    for x, z, h in ((3.0, 7.0, 1.0), (3.45, 7.0, .8), (-4.4, 18.6, .95), (-7.6, 12.4, .9)):         # small chimneys with a pot on top
        g = RY + math.tan(.22) * (3.8 - abs(x - 5.2) if x > 0 else 3.2 - abs(x + 5.8)); P.box('mattone', '#f7e6d8', (x, g + h / 2 - .15, z), (.42, h + .3, .42)); P.box('plaster', vary(STONE), (x, g + h + .03, z), (.52, .07, .52)); lathe(P, 'plaster', '#c97f5c', (x, g + h + .06, z), [(.13, 0), (.11, .22), (.14, .24), (.14, .28), (.02, .29)], None, 10)
    # pigeon house: white boards, a green roof, holes with perches
    x, z = L.HX, L.HZ; P.mute += 1; P.box('wood', WOODY('#8a6a4c'), (x, RY + .52, z), (.16, 1.05, .16)); P.box('paint', '#efe8d8', (x, RY + 1.375, z), (.90, .65, .80))
    for s in (-1, 1): P.box('paint', '#5f8a72', (x + s * .29, RY + 1.83, z), (1.0, .05, .72), math.pi / 2, pitch=s * .5)
    P.mute -= 1
    for sz in (-1, 1):
        quad(P, 'paint', '#efe8d8', [(x - .45, RY + 1.70, z + sz * .4), (x + .45, RY + 1.70, z + sz * .4), (x, RY + 1.95, z + sz * .4)], (0, 0, sz)); P.mute += 1
        for hx, hy in ((-.24, 1.25), (0, 1.25), (.24, 1.25), (-.12, 1.52), (.12, 1.52)):
            c = (x + hx, RY + hy, z + sz * .403); q_ = [(c[0] + .055 * math.cos(t), c[1] + .02 + .055 * math.sin(t), c[2]) for t in [math.pi * i / 6 for i in range(7)]] + [(c[0] - .055, c[1] - .06, c[2]), (c[0] + .055, c[1] - .06, c[2])]; quad(P, 'matte', '#2f2721', q_, (0, 0, sz))
        P.mute -= 1
        for v in (1.15, 1.42): P.box('wood', WOODY('#8a6a4c'), (x, RY + v, z + sz * .45), (.8, .025, .10))
    for s in (-1, 1):
        for a in (-1, 1): P.rod('wood', WOODY('#8a6a4c'), (x + a * .08, RY + .72, z + s * .0), (x + a * .36, RY + 1.05, z), .025, 6)
    for dx, dz, ry in ((-.2, .45, 1.15), (.28, .45, 1.42), (.1, -.45, 1.42), (.0, .0, 2.03)):          # pigeons: two eggs and a beak
        P.mute += 1; c = (x + dx, RY + ry + .07, z + dz); g = R.choice(('#8d97a3', '#e9e6df', '#a9978a')); egg(P, 'matte', g, c, (.095, .06, .055), seg=10, rows=6); egg(P, 'matte', mix(g, '#3f6f62', .35), (c[0] + .075, c[1] + .06, c[2]), (.036, .042, .034), seg=8, rows=6); P.rod('matte', '#d9a45c', (c[0] + .10, c[1] + .06, c[2]), (c[0] + .135, c[1] + .052, c[2]), .009, 4); P.mute -= 1; P.part(None, dict(t='box', c=[c[0] + .01, c[1] + .025, c[2]], h=[.10, .06, .045], r=[0, 0, 0]))
    # tomatoes in a brick box, tied to canes
    a, b, c, d = L.OX0, L.OX1, L.OZ0, L.OZ1; P.mute += 1; P.box('mattone', '#f7e6d8', ((a + b) / 2, RY + .21, (c + d) / 2), (b - a, .42, d - c), faces='+x-x+z-z'); P.box('matte', '#5a4534', ((a + b) / 2, RY + .405, (c + d) / 2), (b - a - .12, .03, d - c - .12), faces='+y')
    for u0, u1, v0, v1 in ((a, b, c, c + .07), (a, b, d - .07, d), (a, a + .07, c, d), (b - .07, b, c, d)): P.box('plaster', vary(STONE), ((u0 + u1) / 2, RY + .42, (v0 + v1) / 2), (u1 - u0, .03, v1 - v0))
    n = 7
    for i in range(n):
        x = a + .28 + (b - a - .56) * i / (n - 1); z = (c + d) / 2; P.rod('wood', WOODY('#c9b27a'), (x, RY + .4, z), (x + .02, RY + 1.32, z), .013, 5); P.rod('matte', '#5d7a42', (x + .02, RY + .4, z), (x - .02, RY + 1.18, z + .02), .010, 4)
        for j in range(3): G.ball((x, RY + .64 + .21 * j, z), .20 - .02 * j, 34, ('#5f8a45', '#4d743a', '#75a052', '#6a9148'), True, .062, 1, .62, .15)
        for j in range(6): t = R.uniform(0, 6.28); egg(P, 'plastic', R.choice(('#d2392c', '#d2392c', '#e0702e', '#c9c04a')), (x + .17 * math.cos(t), RY + .58 + .1 * j, z + .17 * math.sin(t)), (.036,) * 3, seg=8, rows=5)
    P.mute -= 1
    # her watering can, pots along the wall, a lamp by the door, ivy that found its way up
    x, z = 8.45, 19.75; lathe(P, 'paint', '#7f9f8c', (x, RY, z), [(.13, 0), (.13, .24), (.05, .27), (.05, .28), (.02, .28)], None, 14); P.rod('paint', '#7f9f8c', (x - .12, RY + .06, z), (x - .34, RY + .29, z), .016, 6); tube(P, 'paint', '#6b8a78', [(x + .12, RY + .05, z), (x + .24, RY + .18, z), (x + .14, RY + .32, z), (x, RY + .29, z)], [.012] * 4, None, 6, 4)
    for x, z, k, col in ((8.65, 17.6, 1.4, '#d2443a'), (8.68, 20.7, 1.2, '#f0c8d0'), (8.7, 13.5, 1.5, '#e06a86'), (1.75, 23.5, 1.4, '#d2443a'), (1.7, 14.1, 1.2, '#f4eede'), (-8.6, 6.0, 1.4, '#d2443a'), (-8.55, 7.0, 1.1, '#e06a86'), (-3.0, 5.95, 1.3, '#f0c8d0'), (-3.0, 10.5, 1.2, '#d2443a')): G.pot(x, RY, z, k, col)
    for x, z, h in ((1.95, 19.4, 1.25), (6.9, 13.6, 1.1)):     # lemon trees in big pots
        lathe(P, 'plaster', '#c07a55', (x, RY, z), [(.20, 0), (.27, .34), (.31, .345), (.31, .42), (.25, .425), (.24, .36)], None, 16); P.cyl('matte', '#3a2c22', (x, RY + .37, z), .24, .02, seg=12); P.rod('wood', WOODY('#a39884'), (x, RY + .36, z), (x + .03, RY + h, z), .03, 7); c = (x + .03, RY + h + .28, z); hedge(P, G, c, .46, 260, ('#4f7a3c', '#5f8a45', '#3f6833', '#74994f'), True, .085); P.part(None, dict(t='ball', c=list(c), r=.42, h=[.42] * 3)); P.mute += 1
        for i in range(11): v = 1 - 2 * (i + .5) / 11; q = math.sqrt(1 - v * v); a = i * 2.4; egg(P, 'plastic', '#f0c93a', (c[0] + q * math.cos(a) * .45, c[1] + v * .43, c[2] + q * math.sin(a) * .45), (.038, .05, .038), seg=8, rows=6)
        P.mute -= 1
    lampost(P, convW, 17.75, RY + 1.9); lamp((CX - .42, RY + 1.8, 17.75), 22)
    K.Green.ivy(G, convW, [(23.2, RY + .5), (23.5, RY + 1.2), (23.1, RY + 1.9), (23.6, RY + 2.5), (23.4, RY + .2)], .5, 60, True); K.Green.ivy(G, paleS, [(-4.4, RY + .4), (-4.35, RY + 1.1), (-4.5, RY + 1.8)], .42, 60, True, flower='#c85a9a'); K.Green.ivy(G, brickS, [(8.8, RY + .6), (8.7, RY + 1.6), (8.75, RY + 2.4)], .4, 50, True)
    # a small bench against the parapet, for the view
    P.box('wood', WOODY('#a9825a'), (2.9, RY + .44, 23.6), (1.7, .05, .36))
    for x in (2.25, 3.55): P.box('plaster', vary(STONE), (x, RY + .21, 23.6), (.12, .42, .30))
    # ---- places to sit ----
    sx, sz = L.SCX, L.SCZ; P.mute += 1; lathe(P, 'plaster', '#efe3ce', (sx, Y, sz), [(.20, 0), (.20, .05), (.10, .10), (.09, .55), (.15, .66), (.39, .675), (.41, .69), (.41, .72), (.39, .731), (.02, .732)], None, 24, solid=False)
    for i in range(8):
        for j in range(8): q0 = .058; quad(P, 'paint', '#f4ead4' if (i + j) % 2 else '#7a5240', [(sx + (i - 4 + a) * q0, Y + .735, sz + (j - 4 + b) * q0) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))], (0, 1, 0))
    for i in range(15): c = ('#f7f1e2', '#3a2c26')[i % 2]; px, pz = R.randrange(8), R.randrange(4) + (4 if i % 2 else 0); lathe(P, 'plastic', c, (sx + (px - 3.5) * .058, Y + .735, sz + (pz - 3.5) * .058), [(.018, 0), (.017, .008), (.008, .014), (.007, .036), (.013, .042), (.011, .054 + .02 * (i % 3 == 0)), (.001, .060 + .02 * (i % 3 == 0))], None, 7, solid=False)
    for s in (-1, 1): z = sz + s * .78; lathe(P, 'wood', WOODY('#a9825a'), (sx, Y, z), [(.15, 0), (.15, .03), (.05, .05), (.045, .40), (.19, .405), (.195, .43), (.19, .455), (.02, .457)], None, 16, solid=False)
    P.mute -= 1; P.part(None, dict(t='box', c=[sx, Y + .765, sz], h=[.22, .025, .22], r=[0, 0, 0]))
    b0, b1, TE, T = L.BNZ0, L.BNZ1, L.TE, L.T; P.mute += 1
    for i in range(3): P.box('wood', WOODY('#a9825a'), (TE - .43 + .15 * i, T + .425, (b0 + b1) / 2), (.13, .05, b1 - b0))
    for z in (b0 + .1, b1 - .22): P.box('plaster', vary(STONE), (TE - .28, T + .195, z + .06), (.36, .39, .12))
    P.mute -= 1
    # the open window over the long stair
    openwin(P, ('z', SX0, 1), L.PNZ, 2.6, 4.0, .45, GREEN[1])
    # more light in the lane
    lampost(P, ('z', L.LX1, -1), -3.2, 4.3); lamp((L.LX1 - .42, 4.2, -3.2), 46); lampost(P, ('z', L.LX0, 1), 6.9, 4.0); lamp((L.LX0 + .42, 3.9, 6.9), 44); lampost(P, ('z', L.LX0, 1), -8.5, 4.0); lamp((L.LX0 + .42, 3.9, -8.5), 40)

    # ---- the passage through the corner house: a dado of old bricks, a niche with somebody's collection of lost balls, posters ----
    for w in (('x', L.LK0, 1), ('x', L.LK1, -1)):
        plate(P, w, -9, SX0, Y, Y + .95, 0, .012, 'mattone', '#fbeee2', 't'); course(P, w, -9, SX0, Y + .95, .07, .035)
        for u in (-7.6, -4.2): plate(P, w, u - .09, u + .09, Y + 1.02, L.PASS, 0, .03, 'plaster', vary(STONE), 'lr')
    w = ('x', L.LK0, 1); surround(P, w, -5.9, .55, Y + 1.25, Y + 2.05, STONE, .10, .09); plate(P, w, -6.45, -5.35, Y + 1.25, Y + 2.05, 0, .01, 'plaster', '#6f8fa0', '', shade=.8); plate(P, w, -6.45, -5.35, Y + 1.63, Y + 1.66, 0, .09, 'wood', WOODY('#a9825a'))
    P.mute += 1
    for i, (u, v, r, c) in enumerate(((-6.3, 1.25, .045, '#d2443a'), (-6.12, 1.25, .035, '#f2b134'), (-5.95, 1.25, .05, '#3f8f86'), (-5.75, 1.25, .035, '#e07a9a'), (-5.55, 1.25, .04, '#f4eede'), (-6.25, 1.66, .035, '#355c7d'), (-6.0, 1.66, .045, '#e4572e'), (-5.8, 1.66, .035, '#7fb0c8'), (-5.5, 1.66, .05, '#8fae6b'))): egg(P, 'plastic', c, (u, Y + v + r, L.LK0 + .05), (r, r, min(r, .042)), seg=12, rows=8)
    P.mute -= 1
    dec('p_trovati', [-6.5, Y + 2.2, L.LK0], 1.2, .3, 0); dec('p_cercasi', [-3.35, Y + 1.25, L.LK0], .42, .58, 0, .006); dec('p_jazz', [-5.6, Y + 1.2, L.LK1], .72, 1.02, math.pi, .006); dec('p_cercasi', [-6.5, Y + 1.3, L.LK1], .42, .58, math.pi, .006)
    # the way round the bend was the darkest corner of the town
    T = L.BOT; lampost(P, ('x', 24, -1), -3.35, T + 2.0); lamp((-3.35, T + 1.9, 23.58), 40); lampost(P, ('x', 24, -1), -7.5, T + 1.75); lamp((-7.5, T + 1.65, 23.5), 30)

# ==== far away ====
def farhouse(P, x0, x1, z0, z1, y0, top, along, tint, R, look='nsew', win=None, rise=None):
    """a simple house with every side it can be seen from, a closed roof, small dark windows with shutters"""
    X, Z = (x0 + x1) / 2, (z0 + z1) / 2; F = dict(n='-z', s='+z', e='+x', w='-x'); half = (x1 - x0 if along == 'z' else z1 - z0) / 2; rise = rise or half * R.uniform(.34, .5); t = rise / half; o = .3; roof = vary('#e6d0c2', .07); P.box('plaster', tint, (X, (y0 + top) / 2, Z), (x1 - x0, top - y0, z1 - z0), faces=''.join(F[k] for k in look)); L = (half + o) * math.sqrt(1 + t * t)
    for s in (-1, 1):
        yaw = s * math.pi / 2 if along == 'z' else (0 if s > 0 else math.pi); d = s * (half + o) / 2; P.box('coppi', roof, (X + d if along == 'z' else X, top + rise - t * (half + o) / 2 + .05, Z if along == 'z' else Z + d), ((z1 - z0 if along == 'z' else x1 - x0) + .4, .12, L), yaw, pitch=math.atan(t))
    for k, b in (('n', z0), ('s', z1)) if along == 'z' else (('w', x0), ('e', x1)):
        g = -1 if k in 'nw' else 1; p = [(x0, top, b), (x1, top, b), (X, top + rise, b)] if along == 'z' else [(b, top, z0), (b, top, z1), (b, top + rise, Z)]; quad(P, 'plaster', tint, p, (0, 0, g) if along == 'z' else (g, 0, 0))
    P.mute += 1; gr = R.choice(('#7f9583', '#74897b', '#8c7358'))
    for k in (look if win is None else win):
        w = dict(n=('x', z0, -1), s=('x', z1, 1), e=('z', x1, 1), w=('z', x0, -1))[k]; a, b = (x0, x1) if w[0] == 'x' else (z0, z1); n = max(1, int((b - a) / 2.2))
        for j in range(max(1, int((top - y0 - 1) / 2.9))):
            v = top - 2.1 - 2.9 * j
            if v < y0 + .5 or j > 3: break
            for i in range(n):
                if R.random() < .12: continue
                u = a + (b - a) * (i + .5) / n; f = lambda q, h, d=.02: at(*w, u + q, v + h, d); N = nrm(w[0], w[2])
                quad(P, 'matte', '#3c3a38', [f(-.4, 0), f(.4, 0), f(.4, 1.3), f(-.4, 1.3)], N)
                for s in (-1, 1): quad(P, 'matte', gr, [f(s * .42, -.02, .03), f(s * .8, -.02, .03), f(s * .8, 1.32, .03), f(s * .42, 1.32, .03)], N)
    P.mute -= 1
def cypress(P, x, y, z, h, R):
    k = R.uniform(0, 6); lathe(P, 'matte', vary('#4a5f42', .10), (x, y, z), [(h * .02, 0), (h * .03, h * .05), (h * .085, h * .12), (h * .098, h * .30), (h * .082, h * .52), (h * .055, h * .74), (h * .022, h * .92), (.01, h)], None, 9)
def tree(P, x, y, z, r, col, R):
    """an olive tree from far away: a bent trunk and three uneven lumps, dark underneath"""
    P.mute += 1; P.rod('matte', '#6d6252', (x, y - .3, z), (x + .12 * r, y + r * .8, z), r * .11, 5)
    for i in range(3):
        a = i * 2.1 + R.uniform(0, 1); q = r * R.uniform(.62, .80); c = (x + .42 * r * math.cos(a), y + r * R.uniform(1.0, 1.35), z + .42 * r * math.sin(a)); seg = 7; V = []
        for j, (e, w) in enumerate(((-.62, .55), (-.1, 1.), (.5, .78))): V.append([(c[0] + q * w * R.uniform(.82, 1.12) * math.cos(6.2832 * k / seg + j * .4), c[1] + q * e * .85, c[2] + q * w * R.uniform(.82, 1.12) * math.sin(6.2832 * k / seg + j * .4)) for k in range(seg)])
        g = vary(col, .10)
        for j in (0, 1):
            for k in range(seg): p, s = V[j][k], V[j + 1][(k + 1) % seg]; quad(P, 'matte', g, [V[j][k], V[j][(k + 1) % seg], s, V[j + 1][k]], ((p[0] + s[0]) / 2 - c[0], .1 + (p[1] + s[1]) / 2 - c[1], (p[2] + s[2]) / 2 - c[2]), [.62, .62, .95, .95] if j == 0 else [.95, .95, 1.1, 1.1])
        P.poly('matte', mix(g, '#ffffff', .08), V[2][::-1], n=(0, 1, 0)); P.part('valley', dict(t='ball', c=[round(v, 3) for v in c], r=round(q * .93, 3), h=[round(q * .93, 3)] * 3))
    P.mute -= 1; 
def backdrop(P, L, R, G):
    P.far = True; sin, cos = math.sin, math.cos
    def h(x, z):
        d = max(0, math.hypot(x + 6, z - 8) - 30); return -11 + d * .098 + 1.3 * sin(x * .11 + 1) * min(1, d / 20) + .9 * sin(z * .09 + x * .05) * min(1, d / 15)
    # ---- fields: a patchwork, wherever you can look out ----
    FIELD = ('#b3bd84', '#d9cd92', '#9fb077', '#e0c98a', '#bdbd85', '#cfb27e', '#a9b87e'); st = 5.0; P.of = 'valley'
    def field(x, z): i, j = math.floor((x + .25 * z) / 15.5), math.floor((z - .2 * x) / 13); return FIELD[(i * 3 + j * 5 + i * j) % 7]
    for i in range(-32, 32):
        for j in range(-12, 32):
            x0, z0 = i * st + 2, j * st + .3; x1, z1 = x0 + st, z0 + st; m = ((x0 + x1) / 2, (z0 + z1) / 2)
            if not (m[1] > 25.3 or m[0] < -25) or math.hypot(m[0], m[1]) > 156: continue
            quad(P, 'scrub', vary(field(*m), .035), [(x0, h(x0, z0), z0), (x1, h(x1, z0), z0), (x1, h(x1, z1), z1), (x0, h(x0, z1), z1)], (0, 1, 0))
    # a white road winds down to the river of trees, with cypresses beside it
    road = [(-20 + 9 * sin(t * .9) - t * 2.2, 30 + t * 9.) for t in [i * .5 for i in range(24)]]
    for (a, b), (c, d) in zip(road, road[1:]): l = math.hypot(c - a, d - b); u, v = -(d - b) / l * 1.0, (c - a) / l * 1.0; quad(P, 'matte', '#e9dcc0', [(a - u, h(a - u, b - v) + .16, b - v), (a + u, h(a + u, b + v) + .16, b + v), (c + u, h(c + u, d + v) + .16, d + v), (c - u, h(c - u, d - v) + .16, d - v)], (0, 1, 0))
    for i, (a, b) in enumerate(road[2:-3]):
        if i % 2 == 0: cypress(P, a + 2.2, h(a + 2.2, b) - .3, b, R.uniform(5.5, 8), R)
    for (cx, cz, a, b, col) in ((-34, 52, 6, 5, '#7d8c66'), (-9, 60, 6, 5, '#84946b'), (-44, 72, 7, 5, '#7d8c66'), (-14, 84, 7, 4, '#7a8a62'), (-56, 44, 5, 5, '#84946b')):   # olive groves in rows
        for i in range(a):
            for j in range(b): x, z = cx + (i - a / 2) * 3.1 + (j % 2) * .7 + R.uniform(-.3, .3), cz + (j - b / 2) * 3.4 + R.uniform(-.3, .3); tree(P, x, h(x, z), z, R.uniform(.85, 1.2), col, R)
    for k in range(70):                                    # hedgerows and single trees where fields meet
        a = R.uniform(-1.5, 1.2); r = R.uniform(48, 148); x, z = r * sin(a), r * cos(a)
        if z > 27 or x < -30:
            if field(x, z) != field(x + 3, z) or k % 3 == 0:
                for i in range(R.choice((1, 2, 3))): tree(P, x + i * 2.4, h(x + i * 2.4, z + i * .7), z + i * .7, R.uniform(1.1, 1.8), R.choice(('#66784f', '#5d7050', '#70825a')), R)
    for j in range(9):                                     # vines
        z = 41 + j * 1.6
        for i in range(5): x = -25.5 + i * 2.4; P.box('matte', vary('#8a9a5a', .10), (x, h(x, z) + .5, z), (2.2, 1.0 + R.uniform(-.15, .15), .5))
    for x, z, q in ((-23, 34, 5), (-21.6, 36, 6), (-10.5, 40, 6), (-9, 38, 7), (-32, 46, 7), (-13.6, 74.5, 6), (-26, 90, 8), (-24, 91, 7), (-40, 73, 8), (-62, 30, 8), (-60, 32, 7), (-75, 55, 9), (-40, 14, 8), (-42, 11, 9), (-39, 8, 7)): cypress(P, x, h(x, z) - .3, z, q * 1.05, R)
    P.of = None
    for x, z, w, d in ((-17, 71, 5, 5), (-37, 62, 5.4, 4.6), (-27, 97, 7, 6), (-9, 92, 6, 5), (-52, 86, 6, 6), (-30, 80, 4.4, 4.4), (-70, 40, 7, 6), (-64, 58, 5, 5), (-88, 66, 7, 6)): farhouse(P, x, x + w, z, z + d, h(x, z) - 2, h(x, z) + 3.4, 'x', R.choice(WALLT), R, 'nsew', 'ne')
    # ---- the town going down the hill behind the long stair, in three steps ----
    for z, y, x0, x1, d in ((44, -2.6, -4, 40, 7), (57, -.9, -7, 52, 8), (72, 1.2, -10, 64, 9)):
        x = x0
        while x < x1: w = R.uniform(4, 7.5); t = y + R.uniform(-1, 1.2); zz = z + R.uniform(-1.2, 1.2); farhouse(P, x, x + w, zz, zz + d, -16, t, R.choice('xxz'), R.choice(WALLT), R, 'new', 'n'); x += w + R.choice((0, 0, 0, 1.6))
        for k in range(5): cypress(P, R.uniform(x0, x1), y - 5, z + d + 1.5, R.uniform(7, 9.5), R)
    # ---- the town going on up the hill behind the Corso, and round the west side ----
    for z, y in ((-36, 14.6), (-47, 18.6), (-59, 23)):
        x = -58
        while x < 56: w = R.uniform(5, 9); t = y + R.uniform(-1.5, 1.6); farhouse(P, x, x + w, z - 8, z + R.uniform(-1, 1), t - 9, t, R.choice('xxz'), R.choice(WALLT), R, 'sew', 's'); x += w + R.choice((0, 0, 1.2))
    for i, (x, z, y) in enumerate(((-31, -30, 9.5), (-33, -22, 8.6), (-30.5, -14, 7), (-34, -6, 5.4), (-41, -26, 10), (-43, -16, 8), (-42, -5, 5), (-52, -12, 6), (-50, 2, 2), (-36, 2, 2.4))): farhouse(P, x - 3.6, x + 3.4, z, z + 7, -16, y, 'xz'[i % 2], WALLT[i % 6], R, 'nsew', 'es')
    # ---- towers: one plain and square with battlements, one with a pointed cap, one below by the valley ----
    def tower(x, z, w, y0, y, tint, tex='rubble', cap='tip'):
        P.box(tex, tint, (x, (y0 + y) / 2, z), (w, y - y0, w), faces='+x-x+z-z'); P.box('plaster', '#efe3ce', (x, y + .15, z), (w + .5, .3, w + .5))
        for ax, f, s in (('x', z + w / 2, 1), ('x', z - w / 2, -1), ('z', x + w / 2, 1), ('z', x - w / 2, -1)):
            P.mute += 1; o = x if ax == 'x' else z
            for u in (-w * .2, w * .2): quad(P, 'matte', '#4a3f34', [at(ax, f, s, o + u + a, y + b, .03) for a, b in ((-.42, -3.4), (.42, -3.4), (.42, -1.2), (0, -.75), (-.42, -1.2))], nrm(ax, s))
            P.mute -= 1
        if cap == 'tip':
            e = w / 2 + .25; q = [(x - e, y + .3, z - e), (x + e, y + .3, z - e), (x + e, y + .3, z + e), (x - e, y + .3, z + e)]
            for i in range(4): a, b = q[i], q[(i + 1) % 4]; quad(P, 'coppi', '#e8d4c6', [a, b, (x, y + .3 + w * .75, z)], ((a[0] + b[0]) / 2 - x, 1.4, (a[2] + b[2]) / 2 - z))
        else:
            for i in range(4):
                for s in (-1, 1): k = (i - 1.5) * w / 3.4; P.box('plaster', '#efe3ce', (x + k, y + .75, z + s * (w / 2 + .1)), (w / 7, .9, .35)); P.box('plaster', '#efe3ce', (x + s * (w / 2 + .1), y + .75, z + k), (.35, .9, w / 7))
    tower(4, 86, 3.6, -8, 10.5, '#f0e2cc'); tower(-14, -45, 4.0, 5, 30, '#f2dcc4', 'mattone'); tower(12, -42, 4.6, 5, 25.5, '#f3e6cf', 'rubble', 'teeth'); tower(-36, -34, 3.4, 0, 19, '#f0e2cc')
    # ---- hills, all the way round: woods in the folds, fields on the backs, bluer the further they are ----
    P.mute += 1
    for k, (r, y, amp, wood, open_, wide) in enumerate(((158, 8, 5, '#7e9468', '#b9bd88', 46), (225, 21, 8, '#8ea594', '#b0bda6', 60), (320, 46, 10, '#a3b8c6', '#b4c4cc', 80), (430, 66, 16, '#bccad2', '#c6d1d6', 90))):
        n = 160; crest = lambda a: y + amp * (.5 * sin(a * 3 + k * 2) + .32 * sin(a * 7 + k) + .18 * sin(a * 17 + k * 3)); rows = (0, .3, .55, .8, 1.); V = []
        for t in rows: V.append([((r - wide * (1 - t)) * sin(a), -14 + (crest(a) + 14) * t ** .75 + (0 if t in (0, 1) else amp * .16 * sin(a * 23 + t * 9 + k)), (r - wide * (1 - t)) * cos(a)) for a in [2 * math.pi * i / n for i in range(n + 1)]])
        m = P.mesh('matte'); base = len(m['p']); W_, O_ = ([v / 255 for v in rgb(c)] for c in (wood, open_))
        for j in range(5):
            for i in range(n + 1):
                a = 2 * math.pi * i / n; v = .5 + .30 * sin(a * 13 + j * 1.3 + k + 1.5 * sin(a * 5)) + .30 * sin(a * 31 - j * 2.2 + 2 * sin(a * 9 + j)) + .12 * sin(a * 83 + j * 3); v = max(0, min(1, (v - .28) / .5)); d_ = V[j][(i + 1) % n], V[j][i - 1 if i else n - 1], V[min(j + 1, 4)][i], V[max(j - 1, 0)][i]
                g = (Vector(d_[0]) - Vector(d_[1])).cross(Vector(d_[2]) - Vector(d_[3])); g = (g if g.y > 0 else -g).normalized() + Vector((0, .35, 0)); m['p'].append(V[j][i]); m['n'].append(tuple(g.normalized())); m['uv'].append((0, 0)); m['c'].append(tuple(p + (q - p) * v for p, q in zip(W_, O_)))
        for j in range(4):
            for i in range(n):
                q = [base + j * (n + 1) + i, base + j * (n + 1) + i + 1, base + (j + 1) * (n + 1) + i + 1, base + (j + 1) * (n + 1) + i]; g = (Vector(m['p'][q[1]]) - Vector(m['p'][q[0]])).cross(Vector(m['p'][q[3]]) - Vector(m['p'][q[0]])); m['f'].append(tuple(q if g.y > 0 else q[::-1]))
        if k == 0:                                         # a small town on the first ridge, with its own tower
            for i in range(46):
                u = R.uniform(-1, 1); a = -.23 + u * .13; q = 157 - R.uniform(0, 6); x, z = q * sin(a), q * cos(a); g = crest(a) - (157 - q) * .55 - .6; w = R.uniform(2.2, 4.4) if i != 7 else 1.7; t = g + R.uniform(1.2, 2.6) * (1.3 - u * u) + (5 if i == 7 else 0); P.box('matte', vary(R.choice(WALLT), .05), (x, (t + g) / 2 - 1, z), (w, t - g + 2, 1.8), a); P.box('matte', '#b87a5c', (x, t + .15, z), (w + .3, .5, 2.2), a)
    P.mute -= 1
    for x, z, q in ((-25, 13, 9), (-26.4, 19.6, 8), (-25.4, 21.5, 7.4), (-27, 24, 9)): cypress(P, x, -8, z, q, R)
    P.far = False
