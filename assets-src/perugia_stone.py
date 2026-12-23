"""How Perugia looks in stone. perugia.py has made every solid by now; this throws away the blocks it drew and draws the same shapes as an Umbrian hill town.
Nothing in here may add to P.col. Trim is drawn without a name and Place.seal() makes it solid; P.of names the few extra things worth calling (windows).
Walls are said as (axis, face, side): see stonekit.py. Returns the lamps, for the bake: (place, watts, colour, size)."""
import math, random
from stonekit import *
import stonekit as K
from toys import disc as flatdisc
CREAM, GREY, ROSE = '#eadfca', '#cfc4b2', '#d8a48e'
GREEN = ('#7f9583', '#8a9c85', '#74897b')
IRON = '#3a403f'
FLOORS = ('ground', 'steps', 'stairs', 'steep')

def dress(L):
    P, C = L.P, L; W, N, S, AZ, DEEP, CZ, TOP, AR, SPRING, SX0, SX1, BOT, BZ, T, Y = (getattr(L, k) for k in 'W N S AZ DEEP CZ TOP AR SPRING SX0 SX1 BOT BZ T Y'.split())
    QX0, QX1, QN, QS, LX0, LX1, TS, TW, TE, TZ = (getattr(L, k) for k in 'QX0 QX1 QN QS LX0 LX1 TS TW TE TZ'.split())
    P.M.clear(); P.parts.clear(); P.reach = (31, 67, 14.5); lamps = []; sun = L.sun; R = K.R; G = Green(P, sun)
    lamp = lambda p, e, c=(1, .66, .34), r=.12: lamps.append((p, e * 3.2, c, r))
    def tagged(name, f, *a, **k): P.of = name; f(*a, **k); P.of = None

    # ==== walls and floors ====
    HAND = {'shutter', 'awning', 'balcony', 'cat', 'lantern', 'bell', 'basin', 'bowl', 'parasol', 'clock', 'griffin', 'tenda', 'gate', 'lane', 'shrine', 'linen', 'lookout', 'stairshut', 'post', 'canopy', 'belvedere', 'well', 'campana', 'lean', 'olive', 'vespa', 'misc', 'flying', 'little', 'view'}
    mass = [b for b in L.BOX if '.' not in b[0] and b[0] not in HAND and not (b[0] == 'bridge' and b[2] - b[1] < 1.2)]
    mass += [('stairs', -W, W, L.RISE * i - .35, L.RISE * (i + 1), N - L.RUN * (i + 1), N - L.RUN * i, None) for i in range(L.UP)]
    mass += [('steps', SX0, SX1, -L.DRISE * (i + 1) - .35, -L.DRISE * i, S + L.DRUN * i, S + L.DRUN * (i + 1), None) for i in range(L.DN)]
    ROOMS = ((-4, 4, -12.6, 5.6, 0, 9), (-2.6, 1.4, 5.6, 24, -3.9, 6), (-9, -1.6, 10, 12.4, 1.3, 3.7), (2.5, 14.5, -28.7, -12.6, 1.3, 9), (-11.6, 2.5, -16, -12.6, 1.3, 9), (-11.6, -9, -12.6, 15.4, 1.3, 9), (-9, 1.4, 21.5, 24, -3.9, 6), (-21, -9, 12, 24, -3.9, 9))
    eyes = [(x0 + (x1 - x0) * i, y0 + (y1 - y0) * j, z0 + (z1 - z0) * k) for x0, x1, z0, z1, y0, y1 in ROOMS for i in (.04, .35, .65, .96) for j in (.02, .2, .45, .7, 1) for k in (.03, .2, .4, .6, .8, .97)]   # only where a ball or a camera can be
    walls = Walls(P, mass, eyes)
    ARCHBAND = SPRING + 2.1
    def style(f):
        s, a, g, lo, hi, n = f['surf'], f['a'], f['g'], f['lo'], f['hi'], f['n']; mx, my, mz = ((p + q) / 2 for p, q in zip(lo, hi)); pl = f['pl']
        if a == 1 and g > 0:                               # floors, and the tops of walls
            if s == 'stairs' or s == 'steps' and lo[0] == SX0: return dict(tex='cotto', tint='#f6ece2')
            if s == 'steps' and mx < TW: return dict(tex='slabs', tint='#e8dcc8')
            if s == 'steep': return dict(tex='cotto', tint='#f3e6da')
            if s == 'steps': return dict(tex='slabs', tint='#eadcc6')
            if s == 'ground':
                if mz > N and mz < S and abs(mx) < 1: return dict(tex='cotto', tint='#f4e8dc')                              # the landing
                if hi[0] <= LX1 + .01 and lo[0] >= LX0 - .01 and pl > 1: return dict(tex='cotto', tint='#efe0d2')            # the lane
                if pl < -3: return dict(tex='cobble', tint='#fff4e2')                                                       # the terrace
                return dict(tex='slabs', tint='#ffe6c2')
            if s == 'garden': return dict(tex='ashlar', tint='#e2d3bb')
            if s == 'fountain': return None
            return dict(tex='coppi', tint='#f0e2d6') if pl < 8.9 else None
        if a == 1: return dict(tex='wood', tint='#a88a68') if s in ('bridge',) else dict(tex='plaster', tint='#d9c4a4')
        if s in ('stairs', 'steps'): return dict(tex='ashlar' if mx < TW else 'plaster', tint='#e6d9c3') if a == 2 or mx < TW else dict(tex='rubble', tint='#e2d2ba')
        if s == 'steep': return dict(tex='rubble', tint='#f2e2ca') if a == 2 else dict(tex='plaster', tint='#e2d4bd')
        if s == 'arch': return dict(tex='rubble', tint='#fff0d8') if a == 2 else dict(tex='ashlar', tint='#f0dfc4')
        if s == 'ochre': return dict(tex='plaster', tint='#e9b45f', patch=('mattone', '#f0dccb', 1.0))
        if s == 'pale': return dict(tex='plaster', tint='#ecd3ab', base=('mattone', '#f4e2d2', 1.5 if a == 0 else 1.2, .20), patch=('mattone', '#efdccc', .5))
        if s == 'brick': return dict(tex='mattone', tint='#f7e6d8', base=('rubble', '#f0e0c6', .75, .12))
        if s == 'corner':
            if a == 0 and pl < -8: return dict(tex='plaster', tint='#e6bd8a', base=('rubble', '#fff0d8', 1.3, .18), patch=('rubble', '#f0dfc6', .6))
            if pl == SX1 or a == 2 and mz > 24: return dict(tex='plaster', tint='#e9b98c' if a == 0 else '#e4c49a', base=('rubble', '#fff0da', 1.5, .2), patch=('mattone', '#f0dccb', .6))
            if a == 0: return dict(tex='plaster', tint='#efd7ae', base=('mattone', '#f7e6d6', 1.3, .18), patch=('mattone', '#efdccc', .6))
            return dict(tex='plaster', tint='#ecc292', base=('mattone', '#f3e0d0', 1.1, .15), patch=('mattone', '#efdccc', .4))
        if s == 'corso':
            if a == 2: return dict(tex='plaster', tint='#efe0c4', base=('ashlar', '#fbeedb', 0, 0) if 0 else None, patch=('mattone', '#efdccc', .25))
            return dict(tex='mattone', tint='#fbeadc', base=('ashlar', '#f4e6d0', 1.1, .02))
        if s == 'loggia': return dict(tex='plaster', tint='#e8bd7c' if pl > QN - .2 or a == 0 else '#e2c190', patch=('mattone', '#efdccc', .4), base=None if pl > QN - .2 else ('plaster', '#e6d8c0', .5, .01))
        if s == 'palazzo': return dict(tex='plaster', tint='#d39a80', base=('ashlar', '#f6e8d4', 1.15, .015), patch=('mattone', '#efdccc', .3))
        if s == 'cafe': return dict(tex='plaster', tint='#f0d092', base=('plaster', '#e2d2b8', .7, .015), patch=('mattone', '#efdccc', 0 if a == 2 else .4))
        if s == 'rose':
            if a == 2: return dict(tex='plaster', tint='#dba288', base=('rubble', '#fff0da', 1.5, .2), patch=('mattone', '#efdccc', .6))
            return dict(tex='plaster', tint='#dca28a', base=('mattone', '#f6e6d8', 1.25, .18), patch=('mattone', '#efdccc', .5))
        if s == 'bridge': return dict(tex='mattone', tint='#fbe9da')
        if s == 'garden': return dict(tex='rubble', tint='#fbecd4')
        if s == 'tower': return dict(tex='rubble', tint='#f4e7d2')
        if s == 'drain': return dict(tex='conc', tint='#4a433b')
        if s == 'cellar': return dict(tex='rubble', tint='#6f5f4d')
        if s == 'mobile': return None
        return dict(tex='plaster', tint='#e6d3b2')
    walls.paint(style, FLOORS, dict(corso=(TOP + 3.7,)))
    print('WALLS cells drawn', walls.kept, 'never seen', walls.lost)

    # ---- named walls: (axis, face, side)
    landW, landE, archF, archB = ('z', -W, 1), ('z', W, -1), ('x', AZ, 1), ('x', AZ - DEEP, -1)
    corsoF, corsoE, brickN, paleN, cafeN = ('x', CZ, 1), ('z', QX0, 1), ('x', QS, -1), ('x', QS, -1), ('x', QS, -1)
    palF, logF, logB = ('z', QX1, -1), ('x', QN, 1), ('x', -28.7, 1)
    laneW, laneE, stW, stE, roseS, terE, terS, cornN = ('z', LX0, 1), ('z', LX1, -1), ('z', SX0, 1), ('z', SX1, -1), ('x', TS, 1), ('z', TE, -1), ('x', TZ, -1), ('x', S, -1)
    end = ('x', 24, -1)

    # ==== paving: stone lips on the brick steps, stone bands in the brick floors ====
    def band(x0, x1, z0, z1, y, tint='#eee0ca', tex='plaster', d=.004): quad(P, tex, vary(tint, .03), [(x0, y + d, z0), (x1, y + d, z0), (x1, y + d, z1), (x0, y + d, z1)], (0, 1, 0))
    P.mute += 1
    for i in range(L.UP): z = N - L.RUN * i; band(-W, W, z - .13, z, L.RISE * (i + 1))
    for i in range(L.DN): z = S + L.DRUN * (i + 1); band(SX0, SX1, z - .13, z, -L.DRISE * i)
    for i in range(L.n - 1): x = LX0 - L.run * (i + 1); band(x, x + .09, TS, 14, TOP - L.rise * (i + 1))
    for x0, x1, z0, z1 in ((-W, -W + .45, N, S), (W - .45, W, N, S), (-W + .45, W - .45, S - .5, S), (-W + .45, W - .45, N, N + .4), (-.18, .18, N + .4, S - .5)): band(x0, x1, z0, z1, 0)
    for x in (LX0, LX1 - .3): band(x, x + .3, CZ, 15.4, Y)
    for z in range(-12, 15, 3): band(LX0 + .3, LX1 - .3, z, z + .16, Y)
    for x in (2.5, 5.5, 8.5, 11.5, 14.32): band(x, x + .18, -26.4, QS, Y, '#f3e2d4', 'cotto')
    for z in (-24.4, -20.6, -16.8, -13.0): band(QX0, QX1, z - .09, z + .09, Y, '#f3e2d4', 'cotto', .005)
    for x in (-9, -5, 5): band(x, x + .18, CZ, AZ - DEEP, Y, '#f3e2d4', 'cotto')
    for r in (2.6,): flatdisc(P, (-15.2, 18), r, '#eadcc4', 30, 'plaster', r - .3, T + .004); flatdisc(P, (-15.2, 18), 1.1, '#eadcc4', 24, 'plaster', .55, T + .004)
    band(TW, TE, TZ - .5, TZ, T); band(TE - .5, TE, 14, TZ, T, d=.005)
    P.mute -= 1

    # ==== the big arch: pink and cream stones in turn, as Perugia builds them ====
    def wedge(surf, cx, cy, r, thick, z0, z1, half, n, tints, out=.0):
        d = 2 * half / n
        for i in range(n):
            t = -half + d * (i + .5); m = r + thick / 2; P.mute += 1
            P.box('plaster', vary(tints[i % len(tints)], .04), (cx + m * math.sin(t), cy + m * math.cos(t), (z0 + z1) / 2), (z1 - z0 + 2 * out, thick, 2 * (r + thick) * math.tan(d / 2) - .012), math.pi / 2, pitch=t); P.mute -= 1
        P.mute += 1                                        # dark joints behind
        for i in range(n * 2):
            a, b = -half + half * i / n, -half + half * (i + 1) / n
            for z, k in ((z0 - out + .006, -1), (z1 + out - .006, 1)): quad(P, 'plaster', '#9a8a74', [(cx + q * math.sin(t), cy + q * math.cos(t), z) for q, t in ((r + .01, a), (r + .01, b), (r + thick, b), (r + thick, a))], (0, 0, k))
        P.mute -= 1
    PINK, WHITE = '#dba893', '#f3e8d4'
    wedge('arch', 0, SPRING, AR, .5, AZ - DEEP, AZ + .08, math.pi / 2, 10, (WHITE, PINK))
    for s in (-1, 1):                                      # striped jambs, and a moulding where the curve starts
        y = TOP; i = 0
        while y < SPRING - .13:
            h = min(.312, SPRING - .13 - y); t = vary((PINK, WHITE)[i % 2], .04); plate(P, archF, s * AR, s * (AR + .5), y, y + h - .006, 0, .08, 'plaster', t); plate(P, ('z', s * AR, -s), AZ - .5, AZ, y, y + h - .006, 0, .012, 'plaster', t); y += h; i += 1
        plate(P, archF, s * (AR - .03), s * (AR + .56), SPRING - .13, SPRING, 0, .12, 'plaster', WHITE)
        quoins(P, s * W, AZ, 0, 1, 0, 0) if 0 else None
    course(P, archF, -W, W, 5.52, .2, .09, WHITE); course(P, archF, -W, W, 8.35, .12, .05, WHITE); course(P, archB, -W, W, 5.52, .2, .08, WHITE)
    hang(P, 0, SPRING + .92, -11.0, SPRING + 1.5, .9); lamp((0, SPRING + .75, -11.0), 70); lamp((-1.6, 5.9, CZ + 1.2), 30, (1, .74, .46), .3); lamp((1.6, 5.9, CZ + 1.2), 30, (1, .74, .46), .3)
    G1 = lambda col, lit=True: (G, col, lit)
    def toyshut(w, u, v0, v1, half, name, thick, sill=True):
        """green shutters that the layout made solid, now with slats and a stone frame"""
        for a, b in ((-half, -.02), (.02, half)): leaf(P, w, u + a, u + b, v0, v1, 0, thick, '#6f9a80')
        plate(P, w, u - .03, u + .03, v0, v1, 0, .01, 'matte', '#20241f', ''); surround(P, w, u, half + .02, v0 - .01, v1 + .01, STONE, .13, thick + .02, sill=sill)
        for a in (-1, 1):
            for v in (.18, .82): plate(P, w, u + a * (half - .16), u + a * (half + .02), v0 + (v1 - v0) * v, v0 + (v1 - v0) * v + .035, thick, thick + .012, 'paint', IRON)
    toyshut(archF, 0, 6.0, 7.5, .65, 'shutter', .07)
    for x in (-2.55, 2.55): window(P, archF, x, 6.15, 7.4, .36, 'ochre', 'open', R.choice(GREEN), box=G1('#d2443a') if x < 0 else None)
    for x in (-2.1, 0, 2.1): window(P, archB, x, 6.3, 7.8, .45, 'ochre', R.choice(('open', 'half')), R.choice(GREEN))
    eave(P, archF, -W, W, 9.86, .4); eave(P, archB, -W, W, 9.86, .4)

    # ==== the landing: the bar and the cat's house on the left, the brick house on the right ====
    window(P, landW, 1.35, 1.15, 2.05, .30, 'pale', bars=True)
    for z in (-1.95, 1.35, 4.05): window(P, landW, z, 5.5, 7.0, .45, 'pale', ('open', 'half', 'open')[int(z + 2) // 3], GREEN[0], box=G1('#d2443a') if z > 0 and z < 2 else None)
    for z in (-1.95, 1.35, 4.05): window(P, landW, z, 8.1, 9.1, .36, 'pale', 'none' if z == 1.35 else 'closed', GREEN[0])
    window(P, landW, -6.9, 3.2, 4.5, .38, 'pale', 'closed', GREEN[2])
    course(P, landW, AZ, S, 4.98, .12, .05); course(P, landW, AZ, S, 7.62, .09, .04); eave(P, landW, AZ, S, 9.86, .38)
    door(P, landW, 4.42, 0, 2.14, .40, 'pale', '#59705f', glassy=True); BZ0, BZ1 = 2.72, 3.72      # the bar
    plate(P, landW, BZ0, BZ1, .92, 2.08, 0, .013, 'glow', '#5a4022', '', name='pale.window'); surround(P, landW, 3.22, .5, .92, 2.08, STONE, .10, .085)
    for j, v in enumerate((1.02, 1.42, 1.80)):
        plate(P, landW, BZ0, BZ1, v - .025, v, .013, .03, 'wood', WOODY('#6b4a2e')); u = BZ0 + .06
        while u < BZ1 - .1: b = R.uniform(.045, .075); h = R.uniform(.13, .27); plate(P, landW, u, u + b, v, v + h, .013, .028, 'glass', R.choice(('#7a3b22', '#3e5a34', '#b08a3a', '#8c3a30', '#d8c89a', '#4a5f6a')), ''); plate(P, landW, u + b * .32, u + b * .68, v + h, v + h + .065, .013, .028, 'glass', '#3a3a2c', ''); u += b + R.uniform(.012, .05)
    plate(P, landW, 3.20, 3.24, .92, 2.08, .03, .05, 'wood', WOODY('#59705f')); lamp((-3.35, 1.9, 3.3), 26, (1, .70, .38), .3)
    P.dyn.append(dict(kind='decal', name='p_bar', o=[-W, 2.98, 4.75], w=2.3, h=.72, yaw=math.pi / 2, d=.055)); plate(P, landW, 2.45, 4.75, 2.98, 3.70, 0, .055, 'paint', '#a8322a')
    AC = ('#f2e7d0', '#5f7f6d'); AW0, AW1 = L.AW0, L.AW1; n = 10     # its awning: striped tin
    for i in range(n): a = AW0 + (AW1 - AW0) * (i + .5) / n; P.mute += 1; P.box('paint', AC[i % 2], (-W + .62, 2.62, a), ((AW1 - AW0) / n, .05, 1.32), math.pi / 2, pitch=.33); P.mute -= 1; plate(P, ('z', -W + 1.22, 1), a - .12, a + .12, 2.2, 2.42, 0, .04, 'paint', AC[i % 2])
    for z in (AW0 + .06, AW1 - .06): P.mute += 1; P.box('paint', IRON, (-W + .61, 2.32, z), (.04, .04, 1.24), math.pi / 2, pitch=-.12); P.mute -= 1
    BA0, BA1, BY, BX1 = L.BA0, L.BA1, L.BY, L.BX1                    # the cat's balcony
    door(P, landW, -1.95, BY + .03, 4.78, .42, 'pale', '#7d9682', glassy=True)
    for a, b in ((-3.18, -2.62), (-1.28, -.72)): leaf(P, landW, a, b, BY + .05, 4.78, .0, .045, GREEN[0])
    P.mute += 1; P.box('plaster', STONE, ((-W + BX1) / 2, BY - .08, (BA0 + BA1) / 2), (BX1 + W, .16, BA1 - BA0)); P.mute -= 1; plate(P, ('z', BX1, 1), BA0, BA1, BY - .05, BY, 0, .03, 'plaster', WHITE)
    for z in (-3.0, -.9): P.box('plaster', STONE, (-W + .28, BY - .26, z), (.56, .20, .16)); P.box('plaster', STONE, (-W + .17, BY - .42, z), (.34, .14, .16))
    def ironpanel(w, u0, u1, v0, v1, thick=.08):
        """a railing that is solid to a ball, so it looks it: a sheet of painted iron with bars and a row of rings"""
        plate(P, w, u0, u1, v0, v1, -thick + .01, -.012, 'paint', '#4f6358', 't'); plate(P, w, u0, u1, v1 - .045, v1, -.012, .004, 'paint', IRON); plate(P, w, u0, u1, v0, v0 + .04, -.012, .004, 'paint', IRON); n = max(1, round((u1 - u0) / .12))
        for i in range(n + 1): a = u0 + .012 + (u1 - u0 - .024) * i / n; plate(P, w, a - .010, a + .010, v0, v1, -.012, .002, 'paint', IRON, 'lr')
    ironpanel(('z', BX1, 1), BA0, BA1, BY, BY + .42)
    for z, s in ((BA0, -1), (BA1, 1)): ironpanel(('x', z, s), -W, BX1, BY, BY + .42)
    P.mute += 1
    for x0, x1, z0, z1 in ((BX1 - .08, BX1, BA0, BA1), (-W, BX1, BA0, BA0 + .08), (-W, BX1, BA1 - .08, BA1)): band(x0, x1, z0, z1, BY + .42, IRON, 'paint', 0)
    band(-W, BX1 - .08, BA0 + .08, BA1 - .08, BY + .05, '#c9977a', 'cotto', 0); P.mute -= 1
    tagged('cat', cat, P, (-3.16, BY + .05, -1.80), R)
    G.pot(-3.72, BY + .05, -3.0, .75, '#e06a86'); G.pot(-3.70, BY + .05, -.88, .85, '#d2443a')
    LZ = L.LZ; lantern(P, (-3.45, 3.12, LZ), .34, .44, [(-W, 3.65, LZ), (-3.42, 3.65, LZ)]); lamp((-3.45, 3.0, LZ), 34)

    window(P, landE, 3.35, 2.3, 3.6, .40, 'brick', 'closed', GREEN[1])
    for z in (-3.4, -.9, 2.6): window(P, landE, z, 5.55, 7.05, .45, 'brick', ('open', 'open', 'half')[int(z + 4) // 3], GREEN[2], box=G1('#e06a86', False) if z == 2.6 else None)
    for z in (-3.4, -.9, 2.6): window(P, landE, z, 8.15, 9.1, .36, 'brick', 'none')
    window(P, landE, -7.0, 3.2, 4.5, .38, 'brick', bars=True)
    course(P, landE, AZ, S, 5.0, .13, .06); course(P, landE, AZ, S, 7.66, .09, .04); eave(P, landE, AZ, S, 9.86, .38)
    toyshut(landE, -1.0, 1.6, 3.3, .95, 'shutter', .07, False); plate(P, landE, -2.05, .05, 1.48, 1.58, 0, .16, 'plaster', STONE)
    DZ0, DZ1, DH = L.DZ0, L.DZ1, L.DH                       # the drain: a stone mouth with one iron bar over it
    for a, b in ((DZ0 - .22, DZ0), (DZ1, DZ1 + .22)): plate(P, landE, a, b, 0, DH + .2, 0, .06, 'plaster', vary(GREY))
    plate(P, landE, DZ0, DZ1, DH, DH + .2, 0, .06, 'plaster', vary(GREY)); P.mute += 1; band(W - .22, W, DZ0 - .1, DZ1 + .1, 0, '#8d8272', 'plaster', .008); P.mute -= 1
    bell(P, L.BX, L.BLY, L.BLZ, .17, .40); P.mute += 1; P.rod('paint', IRON, (W, L.BLY + .25, L.BLZ), (L.BX - .03, L.BLY + .25, L.BLZ), .022, 7); P.rod('paint', IRON, (W, L.BLY + .02, L.BLZ), (L.BX + .06, L.BLY + .24, L.BLZ), .014, 6); P.mute -= 1
    plate(P, landE, L.BLZ - .07, L.BLZ + .07, L.BLY - .02, L.BLY + .34, 0, .015, 'paint', IRON)
    cup(P, 3.2, .62, -4.7, .36, .30, .04, 'plaster', CREAM, foot=(.26, .32), water=True)
    P.dyn.append(dict(kind='decal', name='p_via', o=[-3.35, 2.4, AZ], w=.96, h=.5, yaw=0, d=.02)); plate(P, archF, -2.62, -1.72 + .0, 2.38, 2.86, 0, .02, 'plaster', '#f4efe2') if 0 else None
    # the flying arch: brick, with a stone back
    H = math.asin(W / 10.4); wedge('flying', 0, 4.7 - 10.4, 10.4, .5, .6, 1.4, H, 8, ('#e4c2ac', '#efdcc4')); P.mute += 1
    for i in range(24):
        a, b = -H + 2 * H * i / 24, -H + 2 * H * (i + 1) / 24; q = lambda r, t, z: (r * math.sin(t), 4.7 - 10.4 + r * math.cos(t), z)
        for z, k in ((.594, -1), (1.406, 1)): quad(P, 'mattone', '#fbeadd', [q(10.44, a, z), q(10.44, b, z), q(10.78, b, z), q(10.78, a, z)], (0, 0, k))
    P.mute -= 1; K.Green.ivy(G, ('x', 1.408, 1), [(-3.6, 4.25), (-3.0, 4.45), (3.6, 4.25)], .22, 40, True)

    # the corner houses' faces to the landing
    for x, h in ((-3.32, .34), (2.75, .42)): window(P, cornN, x, 2.5, 3.9, h, 'corner', 'none' if h < .4 else 'closed', GREEN[1])
    course(P, cornN, -W, SX0, 6.32, .16, .07); course(P, cornN, SX1, W, 6.32, .16, .07)
    quoins(P, SX0, S, 1, -1, 0, 6.3); quoins(P, SX1, S, -1, -1, 0, 6.3)
    for w in (stW, stE): eave(P, w, S, 21.5 if w is stW else 24, 6.4, .30)
    lampost(P, stE, 6.4, 2.6); lamp((SX1 - .42, 2.55, 6.4), 30)

    # ==== the Corso and the square ====
    course(P, corsoF, LX0, QX0, TOP + 3.62, .18, .08, WHITE); course(P, corsoF, LX0, QX0, 8.35, .12, .06, WHITE); eave(P, corsoF, LX0, QX0 + .3, 12.4, .5)
    rust(P, corsoF, LX0, QX0, TOP, TOP + 3.62)
    for x in (-8, -4.2, -.4): window(P, corsoF, x, Y + 4.4, Y + 6.0, .55, None if x < -1 else 'corso.window', 'open', GREEN[0], d=.03 if x < -1 else 0, trim=WHITE, box=G1('#e06a86') if x == -4.2 else None); window(P, corsoF, x, Y + 7.7, Y + 9.2, .5, 'corso', 'open', GREEN[0], trim=WHITE)
    window(P, corsoF, 1.6, Y + 7.7, Y + 9.2, .5, 'corso', 'half', GREEN[0], trim=WHITE)
    P.dyn.append(dict(kind='decal', name='p_meridiana', o=[-1.25, Y + .95, CZ], w=2.5, h=2.5, yaw=0, d=.02))
    door(P, corsoF, -6.1, Y, Y + 2.7, .75, 'corso', '#5f4a38', trim=WHITE)
    for x in (-9.9, -3.3): window(P, corsoF, x, Y + 1.2, Y + 2.5, .48, 'corso', bars=True, trim=WHITE)
    for z in (-19, -24.6): window(P, corsoE, z, Y + 4.6, Y + 6.2, .55, None, 'open', GREEN[0], d=.03, trim=WHITE)
    for z in (-19, -21.8, -24.6): window(P, corsoE, z, Y + 7.3, Y + 8.4, .42, 'corso', 'none', trim=WHITE)
    door(P, corsoE, -19.0, Y, Y + 2.5, .62, 'corso', '#4f6457', trim=WHITE); window(P, corsoE, -24.4, Y + 1.3, Y + 2.7, .5, 'corso', bars=True, trim=WHITE)
    course(P, corsoE, -28.7, CZ, Y + 3.62, .18, .08, WHITE); eave(P, corsoE, -28.7, CZ, 9.86, .4); quoins(P, QX0, CZ, 1, 1, TOP, 12.3, WHITE)
    # the brick house's back, with a little shop
    window(P, brickN, 6.6, Y + 4.4, Y + 5.9, .5, None, 'open', GREEN[2], d=.03); window(P, brickN, 6.6, 8.1, 9.2, .4, 'brick', 'none'); door(P, brickN, 5.35, Y, Y + 2.2, .5, 'brick', '#7a4a36', glassy=True)
    shopwin(P, brickN, 7.25, Y + .75, Y + 2.15, .78, 'brick', R); lamp((7.2, Y + 1.7, QS - .5), 22, (1, .74, .42), .3); P.dyn.append(dict(kind='decal', name='p_bottega', o=[8.35, Y + 2.62, QS], w=3.6, h=.52, yaw=math.pi, d=.03)); course(P, brickN, W, 9, Y + 3.62, .14, .06)
    eave(P, brickN, W, 9, 9.86, .4); quoins(P, W, QS, -1, -1, TOP, 5.5) if 0 else None
    window(P, paleN, -6.6, Y + 1.6, Y + 3.1, .5, None, 'open', GREEN[0], d=.03, box=G1('#d2443a', False)); window(P, paleN, -6.6, 6.3, 7.8, .45, 'pale', 'half', GREEN[0]); course(P, paleN, -9, -W, 5.0, .12, .05); eave(P, paleN, -9, -W, 9.86, .4)
    quoins(P, LX1, QS, -1, -1, TOP, 9.8)
    # the loggia
    for i in range(3): x = QX0 + .375 + (i + .5) * L.PITCH; wedge('loggia', x, L.LS, 1.5, .375, -27.1, QN + .015, math.pi / 2, 11, (WHITE, PINK))
    for i in range(4):
        x = QX0 + .375 + i * L.PITCH
        for y0, y1, e in ((Y, Y + .3, 0), (Y + 2.1, L.LS, 0)): P.mute += 1; P.box('plaster', WHITE, (x, (y0 + y1) / 2, -26.8), (.72, y1 - y0, .64), faces='+x-x+y-y+z-z'); P.mute -= 1
        lathe(P, 'plaster', '#efe3ce', (x, Y + .3, -26.8), [(.31, 0), (.31, .06), (.275, .10), (.265, .9), (.25, 1.62), (.275, 1.66), (.31, 1.74), (.33, 1.8)], None, 18, solid=False)
        lion = lambda: None
    course(P, logF, QX0, QX1, Y + 4.3, .16, .07, WHITE); course(P, logF, QX0, QX1, 8.55, .1, .05, WHITE); eave(P, logF, QX0, QX1, 10.38, .5, rafters=True)
    for x in (4.6, 8.5, 12.4): window(P, logF, x, Y + 5.6, Y + 7.3, .55, None, 'open', GREEN[1], d=.03, trim=WHITE, box=G1('#d2443a') if x != 8.5 else None)
    for x in (4.6, 8.5, 12.4): window(P, logF, x, 9.05, 9.95, .4, 'loggia', 'none', trim=WHITE)
    door(P, logB, 8.5, Y, Y + 2.5, .75, 'loggia', '#6b4632', trim=WHITE)
    for x in (4.75, 12.25): surround(P, logB, x, .85, Y + .95, Y + 2.65, WHITE, .1, .05)
    P.dyn.append(dict(kind='decal', name='p_fresco', o=[3.9, Y + .95, -28.7], w=1.7, h=1.7, yaw=0, d=.004)); P.dyn.append(dict(kind='decal', name='p_fresco2', o=[11.4, Y + .95, -28.7], w=1.7, h=1.7, yaw=0, d=.004))
    P.mute += 1
    for x in (3.4, 5.1, 6.8, 8.5, 10.2, 11.9, 13.6): P.box('wood', WOODY('#7a5c42'), (x, Y + 4.33, -27.9), (.16, .14, 1.6))
    P.mute -= 1
    for x in (6.62, 10.38): hang(P, x, Y + 2.85, -27.9, Y + 4.3); lamp((x, Y + 2.75, -27.9), 46)
    # the red palace
    EZ0, EZ1, EH, CK = L.EZ0, L.EZ1, L.EH, L.CK
    for z in (-25, -15.6): window(P, palF, z, Y + 4.2, Y + 5.9, .55, None, 'open', GREEN[2], d=.03, trim=WHITE)
    for z in (-25, -21, -15.6): window(P, palF, z, Y + 7.3, Y + 8.7, .48, 'palazzo', 'open' if z != -21 else 'half', GREEN[2], trim=WHITE)
    window(P, palF, -24.4, Y + 1.45, Y + 2.75, .5, 'palazzo', bars=True, trim=WHITE); door(P, palF, -21, Y, Y + 2.5, .8, None, '#5c3f30', d=.03, trim=WHITE)
    course(P, palF, -26.5, QS, Y + 3.0 + .62, .18, .08, WHITE); course(P, palF, -26.5, QS, 8.0, .1, .05, WHITE); eave(P, palF, -26.5, QS, 11.4, .46); quoins(P, QX1, EZ0, -1, 1, TOP + 1.2, Y + EH) if 0 else None
    clock(P, palF, -21, CK)
    surround(P, palF, (EZ0 + EZ1) / 2, (EZ1 - EZ0) / 2, Y, Y + EH, WHITE, .16, .06, sill=False)
    P.dyn.append(dict(kind='decal', name='p_scala', o=[QX1, Y + EH + .28, EZ0 + .35], w=2.9, h=.5, yaw=-math.pi / 2, d=.035)); plate(P, palF, EZ0 + .35, EZ0 + 3.25, Y + EH + .28, Y + EH + .78, 0, .035, 'paint', '#2f5f86')
    escalator(P, L); lamp((QX1 + 1.8, Y + 1.7, (EZ0 + EZ1) / 2), 60, (.95, .97, 1), .5)
    gate(P, ('z', QX1, -1), EZ0, EZ1, Y, .95, 1.05)
    # the cafe
    for x in (10.2, 12.6): window(P, cafeN, x, Y + 4.4, Y + 5.9, .5, None, 'open', GREEN[1], d=.03, box=G1('#e06a86', False) if x > 11 else None)
    door(P, cafeN, 10.3, Y, Y + 2.1, .5, None, '#5f7a68', d=.03, glassy=True); shopwin(P, cafeN, 12.0, Y + .8, Y + 2.1, .75, None, R, .03, 'cakes'); lamp((11.4, Y + 1.8, QS - .55), 34, (1, .72, .4), .35)
    course(P, cafeN, 9, QX1, 6.9 + .6, .1, .05); eave(P, cafeN, 9, QX1, 8.36, .36); P.dyn.append(dict(kind='decal', name='p_caffe', o=[13.1, Y + 3.2, QS], w=3.8, h=.68, yaw=math.pi, d=.006))
    TX, TY = L.TX, L.TY; P.mute += 1
    for i in range(14): x = TX - 1.75 + 3.5 * (i + .5) / 14; P.box('matte', ('#f2e7d0', '#c07a5c')[i % 2], (x, TY, QS - .72), (.25, .05, 1.5), pitch=-.33); P.box('matte', ('#f2e7d0', '#c07a5c')[i % 2], (x, TY - .37, QS - 1.44), (.25, .22, .04))
    P.mute -= 1
    fountain(P, L, R, (PINK, WHITE)); parasol(P, L); griffin(P, L)
    G.pot(9.35, Y, QS - .28, 1.1, '#e06a86', False); G.pot(13.35, Y, QS - .28, 1.2, '#d2443a', False); G.pot(QX0 + .3, Y, -17.7, 1.15, '#d2443a'); G.pot(QX0 + .3, Y, -20.2, 1.15, '#f0c8d0')

    # ==== the lane ====
    for z in (-9.6, 8.6): window(P, laneW, z, Y + 1.5, Y + 2.9, .5, None, 'open' if z > 0 else 'half', GREEN[1], d=.03, box=G1('#e06a86') if z > 0 else None)
    door(P, laneW, -14.3, Y, Y + 2.1, .55, None, '#6a4a38', d=.03); door(P, laneW, 3.2, Y, Y + 2.1, .5, None, '#4f6a5c', d=.03)
    for a in (-1, 1): leaf(P, laneW, -14.3 + min(0, a * .6) + (.02 if a > 0 else 0), -14.3 + max(0, a * .6) - (.02 if a < 0 else 0), Y + 3.2, Y + 4.6, 0, .08, GREEN[1])
    surround(P, laneW, -14.3, .62, Y + 3.19, Y + 4.61, STONE, .12, .10)
    for z in (-10.6, -1.1, 3.2, 8.6, 12.6 - 1.2): window(P, laneW, z, 5.6, 7.0, .45, 'rose', R.choice(('open', 'half', 'open')), GREEN[1], box=G1('#d2443a') if z == 3.2 else None)
    window(P, laneW, 5.35 + .55, Y + 1.0, Y + 1.75, .26, 'rose', bars=True); window(P, laneW, -7.6, Y + 1.2, Y + 1.95, .26, 'rose', bars=True)
    course(P, laneW, CZ, TS, 5.0, .12, .05); eave(P, laneW, CZ, TS, 8.86, .36)
    window(P, laneE, -10.9, Y + 1.3, Y + 2.6, .42, 'pale', 'closed', GREEN[0]); door(P, laneE, -8.3, Y, Y + 2.1, .48, 'pale', '#7a5440')
    for z in (-10.4, -1.4, 2.6): window(P, laneE, z, 5.7, 7.1, .45, 'pale', R.choice(('open', 'half')), GREEN[0], box=G1('#e06a86', False) if z == 2.6 else None)
    course(P, laneE, QS, S, 5.0, .12, .05); eave(P, laneE, QS, S, 9.86, .36); toyshut(laneE, 1.0, Y + 1.5, Y + 3.1, .85, 'lane', .08)
    window(P, laneE, 7.6, Y + 1.3, Y + 2.7, .45, 'corner', 'open', GREEN[1]); window(P, laneE, 14.2, Y + 1.3, Y + 2.7, .4, 'corner', 'closed', GREEN[1]); eave(P, laneE, S, 21.5, 6.4, .30); surround(P, laneE, 11.2, 1.2, Y, L.PASS, STONE, .15, .07, sill=False, keyed=True)
    downpipe(P, laneE, 5.3, Y, 9.8); downpipe(P, laneW, -12.9, Y, 8.8); downpipe(P, landW, 5.3, 0, 9.8); downpipe(P, stE, 9.2, -1.0, 6.4)
    wedge('little', (LX0 + LX1) / 2, Y + 2.1, 1.3, .4, QS + .1, QS + .8, math.pi / 2, 8, (WHITE, PINK))
    for s in (-1, 1): m = (LX0 + LX1) / 2; P.mute += 1; P.box('plaster', STONE, (m + s * 1.24, Y + 1.05, QS + .45), (.12, 2.1, .7)); P.mute -= 1
    for w, s in ((('x', -6.2, -1), 0), (('x', -3.4, 1), 1)): window(P, w, -10.3, Y + 3.7, Y + 4.8, .45, None, 'half', GREEN[2], d=.03); course(P, w, LX0, LX1, Y + 3.0, .16, .06); eave(P, w, LX0, LX1, 6.72, .3)
    P.mute += 1
    for z in (-5.9, -5.35, -4.8, -4.25, -3.7): P.box('wood', WOODY('#6e5038'), ((LX0 + LX1) / 2, Y + 2.93, z), (LX1 - LX0, .14, .16))
    P.mute -= 1; hang(P, -10.3, Y + 2.3, -4.8, Y + 2.9, .8); lamp((-10.3, Y + 2.2, -4.8), 34); lampost(P, laneE, -13.2 + 1.4, 3.6); lamp((LX1 - .42, 3.5, -11.8), 40); lampost(P, laneW, 10.3, 3.9); lamp((LX0 + .42, 3.8, 10.3), 36)
    shrine(P, laneW, Y, G); lamp((LX0 + .5, Y + 1.9, -1.1), 9, (1, .7, .35), .06)
    linen(P, [(LX0 + .15, 1.05, '#d7607f', 0), (LX0 + 1.4, 1.05, '#f4eede', 1)], Y + 2.05, Y + 3.35, 5.515, LX0, LX1)
    G.pot(LX0 + .3, Y, 4.15, 1.2, '#d2443a'); G.pot(LX0 + .28, Y, 2.35, 1., '#f0c8d0'); G.pot(LX1 - .28, Y, 6.5, 1.1, '#e06a86', False); G.pot(LX1 - .28, Y, -9.2, 1.15, '#d2443a', False); G.pot(LX0 + .3, Y, -13.3, 1.1, '#e06a86', False)
    # the high balcony and the stair balcony: open iron railings, as solid as they look
    rails(P, L, 'belvedere'); rails(P, L, 'lookout')
    P.mute += 1; P.box('plaster', STONE, (SX0 + .475, Y - .08, (L.LK0 + L.LK1) / 2), (.95, .16, L.LK1 - L.LK0)); P.mute -= 1
    for z in (L.LK0 + .3, L.LK1 - .3): P.box('plaster', STONE, (SX0 + .3, Y - .27, z), (.6, .22, .18)); P.box('plaster', STONE, (SX0 + .18, Y - .45, z), (.36, .15, .18))
    surround(P, stW, (L.LK0 + L.LK1) / 2, (L.LK1 - L.LK0) / 2, Y, L.PASS, STONE, .15, .06, sill=False, keyed=True); hang(P, -5.8, Y + 1.95, 11.2, L.PASS, .8); lamp((-5.8, Y + 1.8, 11.2), 60); lamp((-3.6, Y + 1.8, 11.2), 20)
    P.mute += 1
    for x in (-8, -6.9, -4.7, -3.6): P.box('wood', WOODY('#6e5038'), (x, L.PASS - .06, 11.2), (.16, .13, L.LK1 - L.LK0))
    P.mute -= 1

    # ==== the long stair ====
    fall = L.fall
    for z in (13.0, 19.0): window(P, stW, z, 2.4, 3.8, .5, None, 'open', GREEN[1], d=.03, box=G1('#d2443a') if z > 14 else None)
    window(P, stW, 8.0, 2.6, 4.0, .45, 'corner', 'half', GREEN[1]); window(P, stW, 11.2, 4.7, 5.8, .4, 'corner', 'none'); window(P, stW, 16.0, 2.5, 3.8, .42, 'corner', 'closed', GREEN[1]); window(P, stW, 18.6, -.9, .4, .42, 'corner', 'open', GREEN[1]); door(P, stW, 16.75, fall(16.6), fall(16.6) + 2.05, .46, 'corner', '#5f7a68')
    toyshut(stE, 11.2, Y + .55, Y + 2.1, .95, 'stairshut', .08)
    window(P, stE, 7.7, 2.9, 4.3, .45, 'corner', 'open', GREEN[2], box=G1('#d2443a')); window(P, stE, 14.6, 2.9, 4.3, .45, 'corner', 'half', GREEN[2]); window(P, stE, 17.6, 2.4, 3.8, .45, 'corner', 'open', GREEN[2]); window(P, stE, 20.9, .6, 1.9, .42, 'corner', 'closed', GREEN[2]); window(P, stE, 14.2, .1, .9, .26, 'corner', bars=True); window(P, stE, 21.9, -2.3, -1.3, .3, 'corner', bars=True)
    for v0, v1, u0, u1 in ((3.0, 3.0, 0, 0),): pass
    course(P, stE, S, 24, 4.98, .1, .045); course(P, stW, S, 21.5, 4.98 - .6, .1, .045) if 0 else None
    FD = L.FD; door(P, stE, 17.4, FD, FD + 2.0, .5, None, '#6a3f34', d=.03); tiles(P, (SX1 - .48, FD + 2.28, 17.4), 1.7, .05, 1.0, -math.pi / 2, .3)
    for z in (16.65, 18.15): P.mute += 1; P.rod('wood', WOODY('#6e5038'), (SX1, FD + 1.85, z), (SX1 - .75, FD + 2.16, z), .03, 6); P.mute -= 1; P.part(None, dict(t='box', c=[SX1 - .35, FD + 2.0, z], h=[.36, .15, .025], r=[0, 0, 0]))
    postbox(P, L)
    linen(P, [(SX0 + .2, 1.1, '#f4eede', 2), (SX0 + 1.5, 1.1, '#d7607f', 0), (SX0 + 2.75, 1.1, '#7fb0c8', 1)], fall(14.6) + 2.15, fall(14.6) + 3.35, 14.615, SX0, SX1)
    lampost(P, stW, 14.35, 1.9); lamp((SX0 + .42, 1.8, 14.35), 24); lampost(P, stE, 19.4, -.7); lamp((SX1 - .42, -.8, 19.4), 24)
    HX0, HX1, HH = L.HX0, L.HX1, L.HH; surround(P, end, (HX0 + HX1) / 2, (HX1 - HX0) / 2, BOT, BOT + HH, GREY, .16, .06, sill=False); P.dyn.append(dict(kind='decal', name='p_cantina', o=[.55, BOT + .95, 24], w=2.3, h=.8, yaw=math.pi, d=.004)); window(P, end, -4.6, BOT + 1.0, BOT + 1.8, .4, 'corner', bars=True)
    P.mute += 1; P.box('coppi', '#f0e0d4', (-3.8, .53, 24.35), (10.6, .07, 1.5), pitch=.03); P.mute -= 1; eave(P, end, -6.4, SX1, .36, .22)
    eave(P, ('x', 20.5, -1), -9, -6.4, .36, .2, rafters=False); K.Green.ivy(G, end, [(-5.7, -.4), (-5.2, -.6), (-5.6, -.9), (.8, -.3)], .5, 80, False)
    G.pot(SX1 - .3, fall(16.2), 16.25, 1.1, '#d2443a'); G.pot(SX0 + .3, fall(15.6), 15.7, 1.05, '#e06a86', False); G.pot(1.05, BOT, 23.5, 1.4, '#d2443a', False); G.pot(-3.0, BOT, 23.6, 1.2, '#f0c8d0', False)
    window(P, ('x', 21.5, 1), -4.6, BOT + 1.2, BOT + 2.4, .45, 'corner', 'open', GREEN[1]); window(P, ('x', 21.5, 1), -7.6, BOT + 1.2, BOT + 2.4, .45, 'corner', 'closed', GREEN[1]); window(P, ('x', 21.5, 1), -6.1, 2.4, 3.7, .45, 'corner', 'open', GREEN[1]); eave(P, ('x', 21.5, 1), -9, SX0, 6.4, .28)

    # ==== the terrace ====
    for x in (-14.2, -17.4): window(P, roseS, x, Y + 1.9, Y + 3.4, .55, None, 'open', GREEN[1], d=.03, box=G1('#d2443a'))
    for x in (-12.5, -14.95, -17.4, -19.85): window(P, roseS, x, 6.2, 7.6, .45, 'rose', R.choice(('open', 'half')), GREEN[1])
    window(P, roseS, -20.1, 3.1, 4.6, .4, 'rose', 'closed', GREEN[1]); course(P, roseS, TW, LX0, 5.3, .12, .05); eave(P, roseS, TW, LX0, 8.86, .4)
    K.Green.ivy(G, ('x', 14, 1), [(-9.8, -.8), (-10.4, -.4), (-10.7, -1.2), (-9.8, -2.2), (-10.6, -.2), (-10.1, -1.6)], .65, 130, True, flower='#c85a9a')
    K.Green.ivy(G, ('x', 14, 1), [(-16.6, -3.2), (-15.9, -3.5)], .5, 60, True)
    downpipe(P, roseS, -19.0, -2.6, 8.8); lampost(P, roseS, -19.45, -.9); lamp((-19.45, -1.0, TS + .42), 22)
    door(P, roseS, -20.35, T, T + 1.95, .38, 'rose', '#5f7a68'); window(P, roseS, -18.55, -1.55, -.75, .28, 'rose', bars=True); lamp((-.6, BOT - 1.0, 24.9), 22, (1, .6, .28), .2)
    door(P, terE, 17.9, T, T + 2.0, .55, None, '#5f7a68', d=.03)
    for z in (15.7, 19.9): window(P, terE, z, 2.6, 4.1, .5, None, 'open', GREEN[2], d=.03)
    window(P, terE, 14.9, T + 1.6, T + 2.7, .38, 'corner', 'open', GREEN[2]); window(P, terE, 20.7, T + 1.5, T + 2.6, .36, 'corner', bars=True); window(P, terE, 17.8, -.5, .75, .45, 'corner', 'half', GREEN[2], box=G1('#e06a86')); course(P, terE, 12.4, 21.5, 1.6, .12, .05); eave(P, terE, 12.4, 21.5, 6.4, .34); quoins(P, TE, 21.5, -1, 1, T, 6.3)
    tiles(P, (TE - .85, T + 2.45, 17.9), 3.4, .10, 1.8, -math.pi / 2, .36)
    for z in (16.35, 19.45): P.mute += 1; P.box('wood', WOODY('#c9a67c'), (TE - 1.55, T + 1.06, z), (.1, 2.12, .1)); P.mute -= 1
    cup(P, -15.2, T + .46, 18.0, .52, .46, .07, 'rubble', '#f6e8d2', rim='#efe3ce', water=True)
    campanile(P, L); olive(P, L, R, G); vespa(P, L); gate(P, ('z', TW, 1), L.GA, L.GB, T, .95, 1.15)
    VX0, VX1, VR = L.VX0, L.VX1, L.VR; wedge('view', (VX0 + VX1) / 2, T + 3.1 + 1.2 - VR, VR, .45, TZ + .05, TZ + .75, math.asin(3.5 / VR), 9, (WHITE, PINK)); P.mute += 1
    P.box('plaster', STONE, ((VX0 + VX1) / 2, T + .98, TZ + .2), (VX1 - VX0, .06, .46), faces='+y+z-z')
    for a, b in ((-22.2, VX0), (VX1, TE)): P.box('coppi', '#f0e0d4', ((a + b) / 2, .3, 24.6), (b - a + .2, .2, 1.4))
    P.mute -= 1
    for a, b in ((TW, VX0), (VX1, TE)): eave(P, terS, a, b, .24, .16, rafters=False)
    for z0, z1, h in ((12, 14.6, 1.0), (17.4, L.GA, .2), (L.GB, 24, .2)): plate(P, ('z', TW, 1), z0, z1, h - .10, h, 0, .05, 'plaster', STONE)
    quoins(P, VX0, TZ, 1, -1, T, .2); quoins(P, VX1, TZ, -1, -1, T, .2); K.Green.ivy(G, terS, [(-20.3, -.5), (-19.8, -.4), (-19.3, -.7), (-10.4, -.45), (-9.7, -.7)], .5, 90, False); K.Green.ivy(G, ('z', TW, 1), [(13.6, .3), (14.0, -.4), (20.6, -.45), (19.8, -.4)], .55, 90, False)
    for p in ((-20.6, 23.5), (-9.45, 23.45), (-9.4, 15.95), (-11.95, 14.35)): G.pot(p[0], T, p[1], 1.25, R.choice(('#d2443a', '#e06a86')), p[1] < 20)
    lampost(P, terE, 21.1, -.6); lamp((TE - .42, -.7, 21.1), 26); P.dyn.append(dict(kind='decal', name='p_cercasi', o=[TE, T + 1.05, 16.75], w=.42, h=.58, yaw=-math.pi / 2, d=.004)); P.dyn.append(dict(kind='decal', name='p_cercasi', o=[W, 1.5, 5.15 - .0], w=.42, h=.58, yaw=-math.pi / 2, d=.004)); P.dyn.append(dict(kind='decal', name='p_palio', o=[-1.75 - .95, Y + 1.0, QS], w=.01, h=.01, yaw=math.pi, d=.004)) if 0 else None
    backdrop(P, L, R, G)
    P.of = None; P.far = False
    return lamps

# ==== the things themselves ====
def cat(P, c, R):
    """a ginger cat, sitting, looking down at you (+x). About 90 cm of cat"""
    x, y, z = c; G1, G2, CR = '#cf8a4a', '#a9622e', '#f3e3c8'; P.mute += 1
    egg(P, 'matte', G1, (x, y + .24, z - .05), (.165, .25, .27)); egg(P, 'matte', G1, (x + .02, y + .40, z + .12), (.135, .24, .16)); egg(P, 'matte', CR, (x + .07, y + .36, z + .14), (.10, .17, .12)); egg(P, 'matte', G1, (x + .04, y + .69, z + .18), (.15, .145, .165))
    egg(P, 'matte', CR, (x + .14, y + .645, z + .18), (.06, .05, .075)); egg(P, 'matte', '#c2625a', (x + .195, y + .665, z + .18), (.014, .012, .018), seg=8, rows=5)
    for s in (-1, 1):
        egg(P, 'glass', '#c9d85a', (x + .155, y + .725, z + .18 + s * .06), (.026, .032, .028), seg=10, rows=6); egg(P, 'matte', '#15130f', (x + .176, y + .725, z + .18 + s * .06), (.01, .024, .010), seg=8, rows=5); egg(P, 'matte', CR, (x + .13, y + .03, z + .14 + s * .07), (.075, .035, .045), seg=10, rows=6); egg(P, 'matte', G1, (x + .09, y + .17, z + .14 + s * .08), (.05, .17, .05), seg=10, rows=6)
        b = (x + .02, y + .79, z + .18 + s * .085); lathe(P, 'matte', G1, b, [(.052, 0), (.035, .055), (.004, .115)], None, 8, solid=False)
        for k in (-1, 0, 1): P.rod('plastic', '#f6efe0', (x + .17, y + .65, z + .18 + s * .04), (x + .20, y + .65 + .03 * k, z + .18 + s * .17), .0025, 3)
    for i in range(5): a = -.19 + i * .075; k = math.sqrt(1 - (a / .27) ** 2); egg(P, 'matte', G2, (x, y + .245, z - .05 + a), (.168 * k, .254 * k, .014), seg=14, rows=8)
    for i in (-1, 0, 1): egg(P, 'matte', G2, (x + .10, y + .80, z + .18 + i * .045), (.05, .03, .011), seg=8, rows=5)
    tube(P, 'matte', G1, [(x - .02, y + .05, z - .26), (x + .10, y + .045, z - .30), (x + .19, y + .045, z - .20), (x + .20, y + .05, z - .04), (x + .19, y + .06, z + .06)], [.045, .045, .042, .038, .03], None, 8, 4); P.parts.pop() if 0 else None
    P.mute -= 1
def lantern(P, c, w, h, arm):
    """an iron street lantern, c the middle of its foot"""
    x, y, z = c; P.mute += 1; P.rod('paint', IRON, arm[0], arm[1], .024, 7); P.box('neon', '#ffc47a', (x, y + h / 2, z), (w - .05, h - .04, w - .05), faces='+x-x+z-z-y'); q = w / 2 - .012
    for a in (-1, 1):
        for b in (-1, 1): P.box('paint', IRON, (x + a * q, y + h / 2, z + b * q), (.026, h, .026))
        for k in (.012, h - .012): P.box('paint', IRON, (x + a * q, y + k, z), (.026, .026, w)); P.box('paint', IRON, (x, y + k, z + a * q), (w, .026, .026))
    for i, (r, t) in enumerate(((.23, .02), (.17, .05), (.09, .05))): P.box('paint', IRON, (x, y + h + .01 + (.0, .035, .085)[i], z), (2 * r, t, 2 * r))
    P.mute -= 1; P.part(None, dict(t='box', c=[x, y + h + .06, z], h=[.17, .05, .17], r=[0, 0, 0]))
def lampost(P, w, u, v):
    """a small lantern on a wall bracket. Add its light yourself"""
    c = at(*w, u, v, .42); P.mute += 1; P.rod('paint', IRON, at(*w, u, v + .42, 0), at(*w, u, v + .42, .44), .018, 6); P.rod('paint', IRON, at(*w, u, v + .18, 0), at(*w, u, v + .40, .26), .012, 6); P.box('neon', '#ffc27a', (c[0], c[1] + .17, c[2]), (.15, .24, .15), faces='+x-x+z-z-y')
    for a in (-1, 1):
        for b in (-1, 1): P.box('paint', IRON, (c[0] + a * .085, c[1] + .17, c[2] + b * .085), (.018, .28, .018))
    P.box('paint', IRON, (c[0], c[1] + .32, c[2]), (.24, .025, .24)); P.box('paint', IRON, (c[0], c[1] + .355, c[2]), (.14, .05, .14)); P.box('paint', IRON, (c[0], c[1] + .035, c[2]), (.19, .02, .19)); P.mute -= 1
    P.part(None, dict(t='box', c=[c[0], c[1] + .18, c[2]], h=[.10, .18, .10], r=[0, 0, 0])); m = at(*w, u, v + .42, .22); P.part(None, dict(t='box', c=list(m), h=[.22 if w[0] == 'z' else .018, .018, .22 if w[0] == 'x' else .018], r=[0, 0, 0]))
def hang(P, x, y, z, top, k=1.):
    """a lantern on a chain"""
    P.mute += 1; P.rod('paint', IRON, (x, y + .36 * k, z), (x, top, z), .010, 5); P.box('neon', '#ffc27a', (x, y + .16 * k, z), (.18 * k, .26 * k, .18 * k), faces='+x-x+z-z-y')
    for a in (-1, 1):
        for b in (-1, 1): P.box('paint', IRON, (x + a * .10 * k, y + .16 * k, z + b * .10 * k), (.02, .30 * k, .02))
    P.box('paint', IRON, (x, y + .32 * k, z), (.28 * k, .03, .28 * k)); P.box('paint', IRON, (x, y + .01, z), (.22 * k, .02, .22 * k)); P.mute -= 1; P.part(None, dict(t='box', c=[x, y + .17 * k, z], h=[.12 * k, .17 * k, .12 * k], r=[0, 0, 0])); P.part(None, dict(t='box', c=[x, (y + .34 * k + top) / 2, z], h=[.01, (top - y - .34 * k) / 2, .01], r=[0, 0, 0]))
def bell(P, x, y, z, r, h):
    P.mute += 1; lathe(P, 'chrome', '#b88f4a', (x, y - h / 2, z), [(r * 1.12, 0), (r * 1.02, .05 * h / .4), (r * .82, .15 * h / .4), (r * .74, .28 * h / .4), (r * .55, .37 * h / .4), (.03, h)], None, 20, solid=False); lathe(P, 'matte', '#2a2118', (x, y - h / 2 + .01, z), [(r * 1.05, .002), (.02, .003)], None, 16, solid=False); P.rod('paint', IRON, (x, y + h / 2 - .02, z), (x, y + h / 2 + .06, z), .03, 7); P.rod('paint', IRON, (x, y - h / 2 + .02, z), (x, y - h / 2 - .05, z), .025, 7); P.mute -= 1
def cup(P, x, y, z, r, h, w, tex, tint, foot=None, rim=None, water=False):
    """the look of a tub the layout made solid: outside, rim, dark inside, a little water"""
    P.mute += 1; o, n, lo, hi = r + w, r - w, y - h, y + h; e = [(math.cos(2 * math.pi * i / 28), math.sin(2 * math.pi * i / 28)) for i in range(28)]; ring_ = lambda q, v: [(x + q * a, v, z + q * b) for a, b in e]; out = [(a, .0, b) for a, b in e]; inn = [(-a, 0, -b) for a, b in e]; up = [(0, 1, 0)] * 28
    grid(P, tex, tint, [ring_(o - .02, lo), ring_(o - .005, (lo + hi) / 2), ring_(o, hi - .09)], [out] * 3, tile=round(2 * math.pi * o / 1.3)); grid(P, 'plaster', rim or tint, [ring_(o + .02, hi - .09), ring_(o + .025, hi - .01)], [out] * 2, tile=3); grid(P, 'plaster', rim or tint, [ring_(o + .025, hi), ring_(n, hi)], [up] * 2, tile=3); grid(P, 'plaster', mix(rim or tint, '#000000', .25), [ring_(n, hi), ring_(n, lo + .02)], [inn] * 2, tile=3)
    P.poly('glass' if water else 'plaster', '#4f7f86' if water else mix(tint, '#000000', .4), ring_(n, lo + .035)[::-1], n=(0, 1, 0))
    if foot: lathe(P, 'plaster', tint, (x, lo - foot[1], z), [(foot[0] * 1.02, 0), (foot[0] * 1.0, .06), (foot[0] * .72, .12), (foot[0] * .8, foot[1])], None, 20, solid=False)
    P.mute -= 1
def rust(P, w, u0, u1, v0, v1):
    """a ground floor of big pale blocks: thin shadow lines, no bumps"""
    P.mute += 1; n = 7; h = (v1 - v0) / n; ax, f, s = w
    quad(P, 'ashlar', '#f6e8d2', [at(ax, f, s, u0, v0, .003), at(ax, f, s, u1, v0, .003), at(ax, f, s, u1, v1, .003), at(ax, f, s, u0, v1, .003)], nrm(ax, s))
    P.mute -= 1; plate(P, w, u0, u1, v0, v0 + .34, 0, .035, 'plaster', '#d9ccb6', 't')
def shopwin(P, w, u, v0, v1, half, name, R, d=0., goods='things'):
    """a lit shop window with goods in it, so it is never a blank cream sheet"""
    g = d + .012; plate(P, w, u - half, u + half, v0, v1, 0, g, 'glow', '#6a4a26', '', name=name and name + '.window'); surround(P, w, u, half, v0, v1, STONE, .10, d + .08)
    for v in (v0 + .04, v0 + (v1 - v0) * .40, v0 + (v1 - v0) * .72):
        plate(P, w, u - half, u + half, v - .03, v, g, g + .02, 'wood', WOODY('#5c3e28')); x = u - half + .06
        while x < u + half - .16:
            if goods == 'cakes': b, h, c = R.uniform(.13, .22), R.uniform(.07, .16), R.choice(('#f1d9a8', '#8a4a2c', '#e9a0ac', '#f6efe0', '#c98a3f'))
            else: b, h, c = R.uniform(.08, .18), R.uniform(.12, .28), R.choice(('#e6d2b0', '#7fa0a8', '#b5583f', '#d9b25a', '#6f8a6a', '#f0e8d8'))
            plate(P, w, x, x + b, v, v + h, g, g + .012, 'paint', c, ''); 
            if goods == 'cakes': plate(P, w, x + b * .35, x + b * .65, v + h, v + h + .035, g, g + .012, 'paint', '#c23a3a', '')
            x += b + R.uniform(.02, .07)
    for a in (-half, 0, half): plate(P, w, u + a - .02 if a >= 0 else u + a, u + a + .02 if a <= 0 else u + a, v0, v1, g, g + .034, 'wood', WOODY('#5f7a68'))
def clock(P, w, u, v):
    ax, f, s = w; plate(P, w, u - .75, u + .75, v - .75, v + .75, 0, .16, 'plaster', '#efe3ce'); c = at(ax, f, s, u, v, .205); yaw = -math.pi / 2; P.mute += 1
    disc(P, 'paint', IRON, at(ax, f, s, u, v, .166), .66, yaw, seg=36); disc(P, 'paint', '#f8f2e2', c, .585, yaw, seg=36); hoop(P, 'metal', '#b08d4a', at(ax, f, s, u, v, .19), .61, .035, None, 'z', yaw, 36, 6)
    for i in range(12):
        a = i * math.pi / 6; r0 = .44 if i % 3 else .40; k = .020 if i % 3 else .034; e = (math.sin(a), math.cos(a)); p = lambda r, t: at(ax, f, s, u - r * e[0] - t * e[1], v + r * e[1] - t * e[0], .209); quad(P, 'paint', '#3a332c', [p(r0, -k), p(.54, -k), p(.54, k), p(r0, k)], nrm(ax, s))
    for a, l, k in ((math.radians(305), .30, .03), (math.radians(48), .46, .02)):
        e = (math.sin(a), math.cos(a)); p = lambda r, t: at(ax, f, s, u - r * e[0] - t * e[1], v + r * e[1] - t * e[0], .216); quad(P, 'paint', '#2b2622', [p(-.07, -k), p(l, -k * .5), p(l, k * .5), p(-.07, k)], nrm(ax, s))
    disc(P, 'metal', '#b08d4a', at(ax, f, s, u, v, .222), .04, yaw, seg=12); P.mute -= 1
def escalator(P, L):
    X, Y, a, b, H = L.QX1, L.Y, L.EZ0, L.EZ1, L.EH; m = (a + b) / 2; P.mute += 1; top = lambda x: Y - (x - X) * 3.4 / 6; k = lambda x0, x1, y0, y1, z0, z1, t, c, **q: P.box(t, c, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), **q)
    P.box('metal', '#6d7276', (X + 2.95, Y - 1.8, m), (b - a, .2, math.hypot(6, 3.4)), math.pi / 2, pitch=L.ED)
    for i in range(9): x = X + .5 + i * .6; k(x, x + .08, top(x) - .1, top(x) + .05, a, b, 'metal', '#9aa0a4'); k(x, x + .082, top(x) + .03, top(x) + .052, a, b, 'paint', '#d9b23a')
    for z, s in ((a, 1), (b, -1)): quad(P, 'plaster', '#e9e2d2', [(X, Y + H, z + s * .003), (X + 6.1, Y + H, z + s * .003), (X + 6.1, Y - 3.6, z + s * .003), (X, Y - 3.6, z + s * .003)], (0, 0, s)); q = z + s * .012; quad(P, 'paint', '#26292b', [(X + .2, top(X + .2) + .95, q), (X + 6, top(X + 6) + .95, q), (X + 6, top(X + 6) + .82, q), (X + .2, top(X + .2) + .82, q)], (0, 0, s)); quad(P, 'metal', '#8d9498', [(X + .2, top(X + .2) + .82, q - s * .004), (X + 6, top(X + 6) + .82, q - s * .004), (X + 6, top(X + 6) - .1, q - s * .004), (X + .2, top(X + .2) - .1, q - s * .004)], (0, 0, s))
    quad(P, 'plaster', '#d5cbb8', [(20.597, -3.4, a), (20.597, -3.4, b), (20.597, Y + H, b), (20.597, Y + H, a)], (-1, 0, 0)); quad(P, 'plaster', '#ece4d2', [(X, Y + H - .003, a), (20.8, Y + H - .003, a), (20.8, Y + H - .003, b), (X, Y + H - .003, b)], (0, -1, 0))
    for x in (X + 1.3, X + 3.4): P.box('neon', '#e8eef0', (x, Y + H - .02, m), (.14, .03, 2.4), faces='-y')
    P.mute -= 1
def gate(P, w, u0, u1, y, h, post):
    """a low iron gate you can roll a ball under"""
    P.mute += 1; ax, f, s = w; q = lambda u, v, d=.05: at(ax, f, s, u, v, d)
    plate(P, w, u0, u1, y + .55, y + h, .012, .07, 'paint', '#4f6358'); n = round((u1 - u0) / .13)
    for i in range(1, n): a = u0 + (u1 - u0) * i / n; plate(P, w, a - .011, a + .011, y + .55, y + h, .07, .088, 'paint', IRON, 'lr')
    for v in (y + .55, y + h - .04): plate(P, w, u0, u1, v, v + .04, 0, .095, 'paint', IRON)
    for u in (u0, u1): c = q(u, y + post / 2); P.box('paint', IRON, c, (.13, post, .13)); 
    P.mute -= 1
def rails(P, L, name):
    """thin iron where the layout has thick bars"""
    P.mute += 1
    for b in L.BOX:
        if b[0] != name: continue
        _, x0, x1, y0, y1, z0, z1, _ = b; dx, dy, dz = x1 - x0, y1 - y0, z1 - z0
        if dx > .5 and dz > .5: continue
        P.box('paint', IRON, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (min(dx, .055) if dx < .1 else dx, dy, min(dz, .055) if dz < .1 else dz))
        if dy > .5: hoop(P, 'paint', IRON, ((x0 + x1) / 2, y0 + .62, (z0 + z1) / 2), .055, .012, None, 'z', 0 if z1 - z0 < .09 and (z0 > 15 or 0) else math.pi / 2, 10, 4)
    P.mute -= 1
def shrine(P, w, Y, G):
    """a street shrine: a small stone house with a blue back, a picture and a lamp"""
    P.mute += 1; plate(P, w, -1.45, -.75, Y + 1.5, Y + 2.35, 0, .20, 'plaster', CREAM); plate(P, w, -1.36, -.84, Y + 1.6, Y + 2.26, .20, .222, 'plaster', '#5f86a8', ''); plate(P, w, -1.55, -.65, Y + 1.4, Y + 1.5, 0, .34, 'plaster', CREAM); plate(P, w, -1.55, -.65, Y + 2.35, Y + 2.45, 0, .34, 'plaster', CREAM)
    f = lambda u, v, d: at(*w, u, v, d); quad(P, 'plaster', CREAM, [f(-1.55, Y + 2.45, .30), f(-.65, Y + 2.45, .30), f(-1.1, Y + 2.72, .30)], nrm(w[0], w[2]))
    for a, b in ((-1.55, -1.1), (-.65, -1.1)): quad(P, 'coppi', '#f0e0d4', [f(a, Y + 2.45, 0), f(a, Y + 2.45, .33), f(b, Y + 2.73, .33), f(b, Y + 2.73, 0)], (0, 1, 0))
    plate(P, w, -1.32, -.88, Y + 1.65, Y + 2.2, .222, .285, 'neon', '#e8a24a', ''); 
    for a in (-1.33, -1.115, -.90): plate(P, w, a, a + .03, Y + 1.64, Y + 2.21, .285, .30, 'paint', IRON)
    for v in (Y + 1.63, Y + 2.19): plate(P, w, -1.33, -.87, v, v + .03, .285, .30, 'paint', IRON)
    P.mute -= 1; P.part(None, dict(t='box', c=list(f(-1.1, Y + 2.54, .15)), h=[.15, .09, .30], r=[0, 0, 0])); P.part(None, dict(t='box', c=list(f(-1.1, Y + 2.68, .15)), h=[.15, .05, .1], r=[0, 0, 0]))
    for i in range(26): G.leaf(f(-1.1 + K.R.uniform(-.38, .38), Y + 1.5 + K.R.uniform(.01, .09), .27 + K.R.uniform(0, .05)), (.6, 1, 0), .045, K.R.choice(('#e06a86', '#f4eede', '#5f7f45', '#5f7f45')), True)
def linen(P, items, y0, y1, z, x0, x1):
    """washing: sheets that sag and ripple a little round the flat solid. items: (left edge, width, colour, pattern)"""
    P.mute += 1; P.rod('plastic', '#e9e2d0', (x0, y1 + .01, z), (x1, y1 + .01, z), .010, 5)
    for x, w, c, k in items:
        nx, ny = 11, 6; f = lambda i, j: (x + w * i / nx, y1 - (y1 - y0) * j / ny, z + .022 * math.sin(i * 1.25 + k * 2) * (j / ny) ** .5)
        for g in (1, -1):
            for s in range(3 if k else 1):                 # stripes are separate strips
                a, b = (0, nx) if not k else ((0, 3), (3, 8), (8, nx))[s]; tint = c if not k or s == 1 else mix(c, '#5f86a8' if k == 2 else '#c23a4a', .55 if k == 2 else .25); rows = [[(p[0], p[1], p[2] + g * .004) for p in (f(i, j) for i in range(a, b + 1))] for j in range(ny + 1)]; N = [[(-.35 * math.cos(i * 1.25 + k * 2) * g, .05, g) for i in range(a, b + 1)] for j in range(ny + 1)]
                if g < 0: rows = [r[::-1] for r in rows]; N = [r[::-1] for r in N]
                grid(P, 'matte', tint, rows, N, loop=False)
        for t in (.06, .5, .94): P.box('wood', WOODY('#d8b27a'), (x + w * t, y1 - .01, z), (.018, .09, .04))
    P.mute -= 1
def postbox(P, L):
    x, y, z0, z1 = L.SX0, L.fall(8) + 1.05, 7.75, 8.2; w = ('z', x, 1); P.mute += 1; plate(P, w, z0, z1, y, y + .55, 0, .24, 'paint', '#b23a30'); plate(P, w, z0 - .015, z1 + .015, y + .50, y + .57, 0, .265, 'paint', '#8c2c26'); plate(P, w, z0 + .07, z1 - .07, y + .37, y + .42, .24, .252, 'matte', '#1a1614'); plate(P, w, z0 + .10, z1 - .10, y + .10, y + .26, .24, .246, 'paint', '#f2e7d0'); P.mute -= 1
def fountain(P, L, R, two):
    X, Y, Z = L.FX, L.Y, L.FZ; P.mute += 1; lathe(P, 'plaster', '#e2d5be', (X, Y, Z), [(1.75, 0), (1.75, .11), (1.72, .14), (1.3, .141)], None, 40, solid=False); n = 20
    for i in range(n):                                     # carved panels, pink and white in turn, between little posts
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; q = lambda r, t, v: (X + r * math.cos(t), Y + v, Z + r * math.sin(t)); m = (a + b) / 2; quad(P, 'plaster', vary(two[i % 2], .04), [q(1.345, a, .14), q(1.345, b, .14), q(1.345, b, .56), q(1.345, a, .56)], (math.cos(m), 0, math.sin(m)))
        quad(P, 'plaster', mix(two[i % 2], '#000000', .10), [q(1.352, a + .05, .22), q(1.352, b - .05, .22), q(1.352, b - .05, .48), q(1.352, a + .05, .48)], (math.cos(m), 0, math.sin(m))); P.rod('plaster', two[1], q(1.355, a, .14), q(1.355, a, .55), .022, 6)
    lathe(P, 'plaster', '#efe3ce', (X, Y, Z), [(1.36, .53), (1.385, .55), (1.385, .60), (1.35, .612), (1.18, .612), (1.17, .58)], None, 40, solid=False); P.poly('glass', '#4f8a90', [(X + 1.185 * math.cos(-2 * math.pi * i / 40), Y + .60, Z + 1.185 * math.sin(-2 * math.pi * i / 40)) for i in range(40)], n=(0, 1, 0))
    lathe(P, 'plaster', '#e6d9c3', (X, Y + .6, Z), [(.24, 0), (.22, .06), (.13, .14), (.12, .36), (.17, .44), (.30, .58)], None, 20, solid=False); P.mute -= 1
    cup(P, X, Y + 1.38, Z, .52, .17, .05, 'plaster', '#efe3ce', water=True); P.mute += 1
    for i in range(4): a = i * math.pi / 2 + .4; egg(P, 'metal', '#8f7a48', (X + .56 * math.cos(a), Y + 1.36, Z + .56 * math.sin(a)), (.05, .05, .05), seg=10, rows=6)
    P.mute -= 1
def parasol(P, L):
    X, Y, Z = L.UX, L.Y, L.UZ; P.mute += 1; P.rod('wood', WOODY('#8a6a4c'), (X, Y, Z), (X, Y + 2.62, Z), .035, 8); n = 16; pr = [(1.17, 2.09), (1.15, 2.20), (.87, 2.29), (.51, 2.44), (.03, 2.645)]
    for i in range(n):
        a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; c = ('#f3e8d0', '#d9a95c')[(i // 2) % 2]; q = lambda k, t: (X + pr[k][0] * math.cos(t), Y + pr[k][1], Z + pr[k][0] * math.sin(t)); m = (a + b) / 2
        for k in range(4): quad(P, 'matte', c, [q(k, a), q(k, b), q(k + 1, b), q(k + 1, a)], (math.cos(m), .02 if k == 0 else 2.2, math.sin(m)))
        
        for k in range(1, 4): quad(P, 'matte', mix(c, '#000000', .08), [tuple(v - (.012 if h == 1 else 0) for h, v in enumerate(p)) for p in (q(k, a), q(k, b), q(k + 1, b), q(k + 1, a))], (-.3 * math.cos(m), -1, -.3 * math.sin(m)))
    lathe(P, 'paint', '#efe6d4', (X, Y + .695, Z), [(.40, 0), (.42, .01), (.42, .045), (.41, .052), (.02, .053)], None, 22, solid=False); lathe(P, 'paint', IRON, (X, Y, Z), [(.24, 0), (.24, .05), (.06, .07)], None, 16); 
    P.mute -= 1
    for x, z, c in ((.18, .1, '#f6f1e4'), (-.16, -.12, '#f6f1e4')): lathe(P, 'paint', c, (X + x, Y + .745, Z + z), [(.03, 0), (.04, .06), (.035, .061)], None, 10)
def griffin(P, L):
    """Perugia's bronze griffin, with a ball under one paw. It looks up the square (-z)"""
    X, Y, Z = L.QX0, L.GY, L.GZ; B, D = '#8c7647', '#6b7a5e'; E = lambda c, a, b, r, **k: egg(P, 'metal', c, (X + a[0], Y + a[1], Z + a[2]), r, seg=b, rows=max(6, b // 2), **k); P.mute += 1
    P.box('plaster', CREAM, (X + .375, Y - .05, Z - .075), (.75, .10, 1.35)); P.box('plaster', CREAM, (X + .33, Y - .15, Z - .075), (.62, .10, 1.2)); 
    E(B, (.37, .47, .06), 18, (.22, .20, .46)); E(B, (.37, .58, -.32), 16, (.20, .27, .21)); E(B, (.37, .83, -.42), 14, (.13, .20, .14)); E(B, (.37, .93, -.48), 14, (.125, .12, .15)); 
    lathe(P, 'metal', '#c9a552', (X + .37, Y + .80, Z - .62), [(.0, 0)], None, 6, solid=False) if 0 else None; E('#c9a552', (.37, .87, -.64), 10, (.05, .06, .10)); E('#c9a552', (.37, .82, -.72), 8, (.025, .06, .03))
    for s in (-1, 1):
        E(B, (.37 + s * .085, 1.05, -.40), 8, (.03, .09, .04)); E('#1c1a14', (.37 + s * .115, .95, -.56), 8, (.014, .02, .02))
        for z in (-.36, .28):
            x = X + .37 + s * .14; E(B, (.37 + s * .12, .42, z), 14, (.10, .19, .15)); tube(P, 'metal', B, [(x, Y + .42, Z + z + .03), (x, Y + .22, Z + z + .03), (x, Y + .04, Z + z - .03)], [.085, .055, .05], None, 9, 3)
            for k in (-1, 0, 1): E(B, (.37 + s * .14 + k * .035, .03, z - .10), 8, (.022, .028, .06))
        for i in range(7):                                 # a wing: long feathers that fan out and curl back
            t = i / 6; x = X + .37 + s * (.20 + .02 * t); q = X + .37 + s * .275; c = mix(B, D, .25 + .5 * t); tube(P, 'metal', c, [(x, Y + .62 + .03 * i, Z - .06), (q, Y + .72 + .085 * i, Z + .10 + .01 * i), (q, Y + .70 + .098 * i, Z + .30 + .012 * i), (q, Y + .64 + .11 * i, Z + .50 - .01 * i)], [.05, .052, .042, .012], None, 7, 4)
    tube(P, 'metal', B, [(X + .37, Y + .5, Z + .46), (X + .37, Y + .52, Z + .62), (X + .37, Y + .78, Z + .68), (X + .37, Y + .92, Z + .56)], [.035, .03, .028, .05], None, 8, 4); P.mute -= 1
def campanile(P, L):
    T_, TW = L.T, L.TW; b = L.BOX; P.mute += 1; k = lambda x0, x1, y0, y1, z0, z1, t, c: P.box(t, c, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0))
    lathe(P, 'chrome', '#c29a4e', (-21.75, .2, 16), [(.64, 0), (.62, .05), (.55, .16), (.48, .36), (.44, .60), (.36, .78), (.18, .88), (.03, .90)], None, 28, solid=False); lathe(P, 'matte', '#2a2118', (-21.75, .215, 16), [(.6, 0), (.03, .002)], None, 20, solid=False); P.rod('wood', WOODY('#6e5038'), (-21.75, 1.05, 16), (-21.75, 2.72, 16), .07, 8); P.rod('wood', WOODY('#6e5038'), (-21.75, 2.3, 15.05), (-21.75, 2.3, 16.95), .08, 8); P.rod('metal', IRON, (-21.75, .3, 16), (-21.75, .12, 16), .06, 9); P.mute -= 1
    for z in (14.6, 17.4): 
        pass
    for z0, z1 in ((14.6, 15.05), (16.95, 17.4)):
        w = ('z', TW, 1); y = -.3; i = 0
        while y < 2.68: plate(P, w, z0, z1, y, y + .33, 0, .012, 'plaster', vary((WHITE_, PINK_)[i % 2], .04)); y += .335; i += 1
    course(P, ('z', TW, 1), 14.5, 17.5, -.42, .14, .08, WHITE_); eave(P, ('z', TW + .15, 1), 14.45, 17.55, 3.0, .12, rafters=False)
WHITE_, PINK_ = '#f3e8d4', '#dba893'
def olive(P, L, R, G):
    X, Y, Z = L.OX, L.T, L.OZ; P.mute += 1
    P.mute -= 1; plate(P, ('x', Z - .5, -1), X - .53, X + .53, Y + .40, Y + .47, 0, .04, 'plaster', CREAM); plate(P, ('z', X + .5, 1), Z - .53, Z + .53, Y + .40, Y + .47, 0, .04, 'plaster', CREAM); P.mute += 1
    P.box('matte', '#5a4534', (X, Y + .455, Z), (.96, .02, .96)); tube(P, 'wood', WOODY('#a39884'), [(X + .02, Y + .42, Z), (X - .05, Y + .8, Z + .03), (X + .06, Y + 1.2, Z - .02), (X + .02, Y + 1.7, Z)], [.13, .10, .09, .085], None, 9, 5)
    for x, y, z in ((.5, 1.95, .22), (-.42, 2.0, -.36), (0, 2.4, 0)): P.rod('wood', WOODY('#a39884'), (X + .03, Y + 1.5, Z), (X + x, Y + y, Z + z), .045, 6)
    for x, y, z, r in ((0, 2.35, 0, .78), (.55, 1.95, .25, .5), (-.45, 2.0, -.4, .52)):
        egg(P, 'matte', '#46563a', (X + x, Y + y, Z + z), (r * .74,) * 3, seg=12, rows=8); G.ball((X + x, Y + y, Z + z), r * .86, int(1300 * r * r), ('#6f8260', '#7f9268', '#5d7050', '#8fa07a'), True, .085, 1, .3, .1)
        for i in range(11):                                # small clumps, so the outline is broken
            v = 1 - 2 * (i + .5) / 11; q = math.sqrt(1 - v * v); a = i * 2.4; k = r * .74; G.ball((X + x + q * math.cos(a) * k, Y + y + v * k, Z + z + q * math.sin(a) * k), r * .30, int(150 * r), ('#8fa07a', '#a3b08a', '#73865f', '#b3bd9c', '#66784f'), True, .075, 1, .28, .12)
    P.mute -= 1
def vespa(P, L):
    """a scooter, side on, front to the right"""
    X, Y, Z = L.MX, L.T, L.MZ; B, D, S = '#3f9ea6', '#2f7f88', '#d8dcd8'; E = lambda t, c, a, r, n=14: egg(P, t, c, (X + a[0], Y + a[1], Z + a[2]), r, seg=n, rows=8); P.mute += 1
    for x in (-.55, .55): hoop(P, 'matte', '#1f1e20', (X + x, Y + .215, Z), .165, .055, None, 'z', 0, 20, 8); P.rod('chrome', S, (X + x, Y + .215, Z - .05), (X + x, Y + .215, Z + .05), .10, 14); 
    E('paint', B, (-.42, .52, 0), (.40, .22, .175), 18)
    for s in (-1, 1): E('paint', D, (-.45, .46, s * .10), (.29, .17, .105), 16); P.rod('chrome', S, (X - .68, Y + .47, Z + s * .195), (X - .24, Y + .47, Z + s * .195), .012, 6)
    P.box('paint', B, (X + .17, Y + .28, Z), (.60, .075, .30)); P.box('matte', '#26282a', (X + .17, Y + .322, Z), (.5, .012, .24)); P.box('paint', B, (X + .455, Y + .62, Z), (.05, .72, .38), pitch=0); E('paint', B, (.47, .92, 0), (.075, .14, .15)); E('paint', B, (.56, .36, 0), (.235, .15, .10))
    P.rod('paint', B, (X + .53, Y + .3, Z), (X + .43, Y + .95, Z), .05, 9); E('paint', B, (.44, 1.0, 0), (.10, .075, .10)); P.rod('chrome', S, (X + .40, Y + 1.02, Z - .30), (X + .40, Y + 1.02, Z + .30), .018, 7); E('chrome', S, (.545, .93, 0), (.05, .075, .075)); E('glow', '#fff0cc', (.575, .93, 0), (.03, .06, .06), 12)
    for s in (-1, 1): P.rod('matte', '#26282a', (X + .40, Y + 1.02, Z + s * .19), (X + .40, Y + 1.02, Z + s * .32), .028, 8)
    E('matte', '#7a4a34', (-.35, .785, 0), (.37, .062, .135), 16); E('paint', '#c23a30', (-.80, .52, 0), (.03, .04, .05), 10); P.box('paint', '#f2efe6', (X - .80, Y + .40, Z), (.02, .10, .15)); P.rod('metal', '#8d9498', (X - .15, Y + .28, Z - .1), (X - .22, Y + .04, Z - .2), .014, 6); P.mute -= 1

# ==== far away ====
def gable(P, x, z, w, d, base, wall, roof, tint, R, windows=True, back=False):
    """a simple house seen from the north: walls, a pitched roof with its slope towards you, small dark windows with green shutters"""
    P.box('plaster', tint, (x + w / 2, (base + wall) / 2, z + d / 2), (w, wall - base, d), faces='+x-x-z'); P.box('coppi', vary('#e8d4c6', .06), (x + w / 2, wall + roof / 2 - .02, z + d / 4 - .15), (w + .5, .14, math.hypot(d / 2 + .3, roof)), pitch=-math.atan2(roof, d / 2 + .3))
    for q in (x, x + w): quad(P, 'plaster', tint, [(q, wall, z), (q, wall, z + d), (q, wall + roof, z + d / 2)], (-1 if q == x else 1, 0, 0))
    P.mute += 1; P.box('coppi', '#dcc6b8', (x + w / 2, wall + roof / 2 - .02, z + d * .75 + .15), (w + .5, .14, math.hypot(d / 2 + .3, roof)), pitch=math.atan2(roof, d / 2 + .3)); P.mute -= 1
    if windows:
        P.mute += 1; n = max(1, int(w / 2.2)); g = R.choice(('#7f9583', '#74897b', '#8c7358'))
        for j in range(max(1, int((wall - base - 1) / 2.9))):
            y = wall - 2.1 - 2.9 * j
            if y < base + .5: break
            for i in range(n):
                u = x + w * (i + .5) / n; quad(P, 'matte', '#3c3a38', [(u - .4, y, z - .02), (u + .4, y, z - .02), (u + .4, y + 1.3, z - .02), (u - .4, y + 1.3, z - .02)], (0, 0, -1))
                for s in (-1, 1): quad(P, 'matte', g, [(u + s * .42, y - .02, z - .03), (u + s * .80, y - .02, z - .03), (u + s * .80, y + 1.32, z - .03), (u + s * .42, y + 1.32, z - .03)], (0, 0, -1))
                quad(P, 'matte', '#eadcc4', [(u - .5, y - .14, z - .03), (u + .5, y - .14, z - .03), (u + .5, y - .03, z - .03), (u - .5, y - .03, z - .03)], (0, 0, -1))
        P.mute -= 1
def cypress(P, x, y, z, h, R): lathe(P, 'matte', vary('#4a5f42', .08), (x, y, z), [(h * .03, 0), (h * .085, h * .10), (h * .095, h * .30), (h * .07, h * .62), (h * .03, h * .88), (.01, h)], None, 9)
def backdrop(P, L, R, G):
    P.far = True; WALLT = ('#ecd3ab', '#dca28a', '#e9b98c', '#e8bd7c', '#d9c4a2', '#cfa184')
    # fields that climb as they go away: over the garden wall you see all of them
    def h(x, z): d = max(0, z - 34); return -11 + d * .098 + 1.3 * math.sin(x * .11 + 1) * min(1, d / 20) + .9 * math.sin(z * .09 + x * .05) * min(1, d / 15) + max(0, -x - 38) * .10
    nx, nz = 26, 24; X = lambda i: -72 + i * 4.6; Z = lambda j: 25.3 + j * 5.0 + (j / nz) ** 2 * 25; FIELD = ('#8d9a5f', '#b3a968', '#788b52', '#c4ae6c', '#99995e', '#a78c5a'); P.of = 'valley'
    for i in range(nx):
        for j in range(nz):
            x0, x1, z0, z1 = X(i), X(i + 1), Z(j), Z(j + 1); c = vary(FIELD[((i // 3) * 2 + (j // 3) * 3 + (i // 3) * (j // 3)) % 6], .03); quad(P, 'matte', c, [(x0, h(x0, z0), z0), (x1, h(x1, z0), z0), (x1, h(x1, z1), z1), (x0, h(x0, z1), z1)], (0, 1, 0))
    for (cx, cz, a, b, col) in ((-24, 52, 6, 5, '#6d7c55'), (-13, 60, 6, 5, '#74845a'), (-33, 66, 7, 5, '#6d7c55'), (-18, 82, 8, 5, '#6b7b54'), (-42, 50, 5, 5, '#74845a')):   # olive groves in rows
        for i in range(a):
            for j in range(b):
                x, z = cx + (i - a / 2) * 2.6 + (j % 2) * .6, cz + (j - b / 2) * 3.0; r = R.uniform(.6, .9); y = h(x, z) + .25; P.mute += 1; lathe(P, 'matte', vary(col, .09), (x, y, z), [(r * .25, r * .04), (r * .72, r * .32), (r, r), (r * .72, r * 1.68), (.02, r * 2)], None, 9, solid=False); P.mute -= 1; P.part('valley', dict(t='ball', c=[x, y + r, z], r=r * .96, h=[r * .96] * 3))
    for j in range(9):                                     # vines
        z = 41 + j * 1.5; P.mute += 1; P.box('matte', '#8a9a5a', (-31.5, h(-31.5, z) + .5, z), (10, 1.0, .5)); P.mute -= 1; P.part('valley', dict(t='box', c=[-31.5, h(-31.5, z) + .5, z], h=[5, .5, .25], r=[0, 0, 0]))
    for x, z, q in ((-23, 34, 5), (-21.6, 36, 6), (-20, 38, 5.4), (-10.5, 40, 6), (-9, 38, 7), (-30, 44, 6), (-32, 46, 7), (-15, 74, 7), (-13.6, 74.5, 6), (-26, 90, 8), (-24, 91, 7), (-38, 72, 7), (-40, 73, 8), (-7, 58, 7)): cypress(P, x, h(x, z) - .3, z, q * 1.05, R)
    P.of = None
    for x, z, w, d in ((-17, 71, 5, 5), (-35, 62, 4.4, 5), (-25, 94, 6, 6), (-10, 86, 5, 5), (-46, 80, 6, 6), (-29, 78, 4, 4)): gable(P, x, z, w, d, h(x, z) - 1, h(x, z) + 3.4, 1.4, R.choice(WALLT), R)
    # the town going down the hill behind the long stair, in three steps
    for z, y, x0, x1, d in ((44, -2.6, -6, 30, 7), (57, -.9, -8, 40, 8), (72, 1.2, -10, 52, 9)):
        x = x0
        while x < x1: w = R.uniform(4, 7.5); t = y + R.uniform(-1, 1.2); gable(P, x, z + R.uniform(-1.2, 1.2), w, d, -16, t, R.uniform(1.0, 1.7), R.choice(WALLT), R); x += w + (R.choice((0, 0, 0, 1.6)))
        for k in range(4): cypress(P, R.uniform(x0, x1), y - 5, z + d + 1.5, R.uniform(7, 9.5), R)
    for x, z, w, y in ((2.2, 84, 3.6, 10.5),):              # one bell tower
        P.box('rubble', '#f0e2cc', (x, y / 2 - 8, z), (w, y + 16, w), faces='+x-x-z'); P.box('plaster', '#efe3ce', (x, y + .15, z), (w + .5, .3, w + .5)); P.mute += 1
        for u in (-.7, .7): quad(P, 'matte', '#4a3f34', [(x + u - .42, y - 3.4, z - w / 2 - .02), (x + u + .42, y - 3.4, z - w / 2 - .02), (x + u + .42, y - 1.2, z - w / 2 - .02), (x + u, y - .75, z - w / 2 - .02), (x + u - .42, y - 1.2, z - w / 2 - .02)], (0, 0, -1))
        P.mute -= 1
        for s in range(4): a = s * math.pi / 2; e = w / 2 + .25; p = [(x + e * (math.cos(a) - math.sin(a)), y + .3, z + e * (math.sin(a) + math.cos(a))), (x + e * (math.cos(a) + math.sin(a)), y + .3, z + e * (math.sin(a) - math.cos(a))), (x, y + 2.3, z)]; quad(P, 'coppi', '#e8d4c6', p, (math.cos(a), .7, math.sin(a)))
    # hills: soft ridges, bluer the further they are
    P.mute += 1
    for z, y, amp, c, c2, x0, x1 in ((150, 5.5, 4, '#7f9468', '#a3b096', -190, 190), (210, 13, 7, '#8fa596', '#aab9b2', -270, 270), (300, 22, 11, '#a5bccb', '#b9c8cd', -390, 390)):
        n = 60; f = lambda x: y + amp * (.55 * math.sin(x * .021 + z) + .3 * math.sin(x * .053 + z * 2) + .15 * math.sin(x * .13 + z)); q = [x0 + (x1 - x0) * i / n for i in range(n + 1)]
        for a, b in zip(q, q[1:]): quad(P, 'matte', c, [(a, f(a), z), (b, f(b), z), (b, -30, z - 34), (a, -30, z - 34)], (0, .55, -.83), [1, 1, .9, .9])
    for i in range(46):                                    # a small town on the first ridge, with its own tower
        t = R.uniform(-1, 1); x = -34 + t * 19; w = R.uniform(2.2, 4.4); z = 149 - R.uniform(0, 6); g = 5.5 + 4 * (.55 * math.sin(x * .021 + 150) + .3 * math.sin(x * .053 + 300) + .15 * math.sin(x * .13 + 150)) - (149 - z) * 1.0; u = g + R.uniform(1.2, 2.6) * (1.3 - t * t) + (5 if i == 7 else 0); P.box('matte', vary(R.choice(WALLT), .05), (x, (u + g) / 2 - 1, z), (w if i != 7 else 1.6, u - g + 2, 1.6), faces='+x-x+y-z'); P.box('matte', '#b87a5c', (x, u + .15, z), ((w if i != 7 else 1.6) + .3, .5, 2), faces='+x-x+y-z')
    # and west of the terrace, over the wall
    for x, y, amp, c in ((-95, 4, 3, '#7f9468'), (-150, 11, 5, '#8fa596')):
        n = 30; f = lambda z: y + amp * (.6 * math.sin(z * .035 + x) + .4 * math.sin(z * .09)); q = [-90 + 260 * i / n for i in range(n + 1)]
        for a, b in zip(q, q[1:]): quad(P, 'matte', c, [(x, f(a), a), (x, f(b), b), (x + 25, -30, b), (x + 25, -30, a)], (.83, .55, 0), [1, 1, .9, .9])
    P.mute -= 1
    for x, z, q in ((-25, 13, 9), (-26.4, 19.6, 8), (-25.4, 21.5, 7.4), (-27, 24, 9)): cypress(P, x, -7, z, q, R)
    P.far = False
