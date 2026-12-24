"""Draws the game's own display typeface, "Risky", and writes it as two font files. Nothing here comes from another font:
every letter is cut below out of discs, boxes and wedges, the way you would cut it from coloured paper with a knife.

    python assets-src/lettering.py            -> game/data/ui/risky.ttf  and  risky-split.ttf

risky-split has the seam: every letter is two halves, the lower one nudged along, like a capsule that has been twisted.
Capitals only; small letters give the same shapes. Needs numpy and Pillow, only to run this script. The game just loads the files.
"""
import math, os, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SS = 2                       # pixels per unit while drawing
PAD, BASE, TOPY = 120, 260, 1000   # room left of the letter, under the baseline and above it
CAP = 720

class Pen:
    def __init__(s, w):
        s.w = w; s.im = Image.new('L', (int((w + 2 * PAD) * SS), int((BASE + TOPY) * SS)), 0); s.d = ImageDraw.Draw(s.im)
    def X(s, x): return (x + PAD) * SS
    def Y(s, y): return (TOPY - y) * SS
    def poly(s, pts, v=255): s.d.polygon([(s.X(x), s.Y(y)) for x, y in pts], fill=v); return s
    def box(s, x0, y0, x1, y1, r=0, v=255):
        q = [s.X(x0), s.Y(y1), s.X(x1), s.Y(y0)]
        s.d.rounded_rectangle(q, radius=min(r * SS, (q[2] - q[0]) / 2 - .5, (q[3] - q[1]) / 2 - .5), fill=v) if r else s.d.rectangle(q, fill=v); return s
    def disc(s, x, y, r, v=255, ry=None):
        ry = ry or r; s.d.ellipse([s.X(x - r), s.Y(y + ry), s.X(x + r), s.Y(y - ry)], fill=v); return s
    # the knife: take away
    def cbox(s, *a, r=0): return s.box(*a, r=r, v=0)
    def cpoly(s, p): return s.poly(p, 0)
    def cdisc(s, x, y, r, ry=None): return s.disc(x, y, r, 0, ry)

G = {}
def glyph(ch, w):
    def f(fn): G[ch] = (w, fn); return fn
    return f

@glyph('A', 730)
def _(p): p.poly([(0,0),(232,720),(498,720),(730,0),(500,0),(462,128),(268,128),(230,0)]).cpoly([(365,556),(424,276),(306,276)])
@glyph('B', 645)
def _(p): p.box(0,0,330,720).box(0,345,600,720,185).box(0,0,645,392,196).cbox(208,508,398,578,r=34).cbox(208,158,430,232,r=36)
@glyph('C', 660)
def _(p): p.disc(362,360,362,ry=370).cdisc(362,360,128,ry=150).cpoly([(362,310),(700,236),(724,470),(362,420)])
@glyph('D', 680)
def _(p): p.box(0,0,320,720).box(20,0,680,720,330).cbox(208,162,430,558,r=110)
@glyph('E', 560)
def _(p): p.box(0,0,560,720).cpoly([(210,440),(600,440),(600,562),(210,562)]).cpoly([(210,166),(600,166),(600,292),(210,292)]).cbox(512,280,600,450)
@glyph('F', 540)
def _(p): p.box(0,0,540,720).cbox(210,436,600,560).cpoly([(210,-10),(600,-10),(600,278),(210,278)]).cbox(494,270,600,446)
@glyph('G', 700)
def _(p): p.disc(362,360,362,ry=370).box(420,60,700,408).cdisc(356,360,126,ry=152).cpoly([(362,410),(800,410),(800,520),(362,470)]).cbox(356,276,476,420,r=30)
@glyph('H', 680)
def _(p): p.box(0,0,214,720).box(466,0,680,720).box(100,276,600,446)
@glyph('I', 214)
def _(p): p.box(0,0,214,720)
@glyph('J', 540)
def _(p): p.box(326,180,540,720).box(0,-10,540,440,215).cbox(208,196,326,600).cbox(-10,262,212,600)
@glyph('K', 700)
def _(p): p.box(0,0,214,720).poly([(190,250),(190,420),(410,720),(684,720),(470,408),(712,0),(446,0),(306,262)])
@glyph('L', 530)
def _(p): p.box(0,0,214,720).box(0,0,530,170)
@glyph('M', 860)
def _(p): p.box(0,0,204,720).box(656,0,860,720).poly([(0,720),(262,720),(430,408),(598,720),(860,720),(660,360),(496,92),(364,92),(200,360)])
@glyph('N', 700)
def _(p): p.box(0,0,206,720).box(494,0,700,720).poly([(0,720),(236,720),(700,0),(464,0)])
@glyph('O', 740)
def _(p): p.disc(370,360,370).cdisc(370,360,112)
@glyph('P', 630)
def _(p): p.box(0,0,212,720).box(0,222,320,720).box(20,222,630,720,248).cbox(210,408,416,538,r=60)
@glyph('Q', 760)
def _(p): p.disc(370,360,370).cdisc(370,360,112).poly([(420,250),(600,250),(800,-60),(540,-60)])
@glyph('R', 670)
def _(p): p.box(0,0,212,720).box(0,244,320,720).box(20,244,634,720,236).poly([(270,300),(500,300),(690,0),(446,0)]).cbox(210,424,416,546,r=58)
@glyph('S', 620)
def _(p): p.box(0,-6,620,726,206).cpoly([(244,446),(700,446),(700,560),(400,540),(244,528)]).cdisc(244,487,41).cpoly([(-80,160),(220,178),(376,192),(376,274),(-80,274)]).cdisc(376,233,41)
@glyph('T', 620)
def _(p): p.box(0,548,620,720).box(203,0,417,720)
@glyph('U', 690)
def _(p): p.box(0,-10,690,900,310).cbox(212,190,478,1000,r=130).cbox(-10,720,720,1000)
@glyph('V', 730)
def _(p): p.poly([(0,720),(242,720),(365,250),(488,720),(730,720),(496,0),(234,0)])
@glyph('W', 1040)
def _(p): p.poly([(0,720),(226,720),(300,262),(410,720),(630,720),(740,262),(814,720),(1040,720),(868,0),(624,0),(520,400),(416,0),(172,0)])
@glyph('X', 730)
def _(p): p.poly([(6,720),(268,720),(724,0),(462,0)]).poly([(462,720),(724,720),(268,0),(6,0)])
@glyph('Y', 720)
def _(p): p.poly([(0,720),(248,720),(360,492),(472,720),(720,720),(467,268),(467,0),(253,0),(253,268)])
@glyph('Z', 600)
def _(p): p.box(0,554,600,720).box(0,0,600,166).poly([(330,560),(600,560),(270,160),(0,160)])

@glyph('0', 640)
def _(p): p.box(0,-8,640,728,318).cbox(218,190,422,530,r=100)
@glyph('1', 400)
def _(p): p.box(176,0,390,720).poly([(0,436),(0,590),(196,720),(330,720),(330,560),(190,476)])
@glyph('2', 610)
def _(p): p.box(0,200,610,728,240).box(0,0,610,300).cpoly([(-80,444),(366,458),(366,540),(-80,560)]).cdisc(366,499,41).cpoly([(236,166),(700,166),(700,262),(236,250)]).cdisc(236,208,42)
@glyph('3', 610)
def _(p): p.box(0,-8,610,728,216).cpoly([(-80,436),(350,458),(350,540),(-80,560)]).cdisc(350,499,41).cpoly([(-80,160),(350,180),(350,262),(-80,280)]).cdisc(350,221,41).cbox(-10,250,150,470)
@glyph('4', 660)
def _(p): p.poly([(0,140),(0,320),(258,720),(556,720),(556,0),(342,0),(342,140)]).box(100,140,660,304).cpoly([(342,304),(342,540),(192,304)])
@glyph('5', 610)
def _(p): p.box(0,-8,610,600,206).box(0,440,610,720).cpoly([(240,452),(700,440),(700,548),(240,534)]).cdisc(244,493,41).cpoly([(-80,160),(220,178),(366,192),(366,274),(-80,274)]).cdisc(366,233,41)
@glyph('6', 620)
def _(p): p.box(0,-8,620,728,290).cpoly([(330,470),(700,462),(700,580),(330,552)]).cdisc(330,511,41).cbox(214,168,410,296,r=62)
@glyph('7', 590)
def _(p): p.box(0,550,590,720).poly([(330,600),(590,600),(590,540),(384,0),(136,0)])
@glyph('8', 630)
def _(p): p.box(22,330,608,728,190).box(0,-8,630,398,196).cbox(216,506,414,576,r=34).cbox(208,156,422,232,r=36)
@glyph('9', 620)
def _(p): p.box(0,-8,620,728,290).cpoly([(290,250),(-80,258),(-80,140),(290,168)]).cdisc(290,209,41).cbox(210,424,406,552,r=62)

def dot(p, x, y, r=112): p.disc(x, y, r)
@glyph('.', 224)
def _(p): dot(p,112,104)
@glyph(',', 230)
def _(p): dot(p,115,104); p.poly([(60,60),(224,90),(150,-130),(40,-130)])
@glyph(':', 224)
def _(p): dot(p,112,104); dot(p,112,440)
@glyph(';', 230)
def _(p): dot(p,115,104); dot(p,115,440); p.poly([(60,60),(224,90),(150,-130),(40,-130)])
@glyph('!', 250)
def _(p): dot(p,125,100,108); p.poly([(0,720),(250,720),(200,250),(50,250)])
@glyph('?', 580)
def _(p): dot(p,280,100,108); p.box(0,300,580,728,214).box(174,250,386,420).cpoly([(-80,436),(320,450),(320,540),(-80,560)]).cdisc(320,495,45).cbox(-10,290,174,460)
@glyph("'", 200)
def _(p): p.poly([(0,720),(200,720),(150,430),(50,430)])
@glyph('"', 440)
def _(p): p.poly([(0,720),(200,720),(150,430),(50,430)]).poly([(240,720),(440,720),(390,430),(290,430)])
@glyph('\u2019', 220)
def _(p): p.disc(112,608,112).poly([(60,560),(224,600),(150,390),(40,390)])
@glyph('\u2018', 220)
def _(p): p.disc(108,502,112).poly([(160,550),(-4,510),(70,720),(180,720)])
@glyph('\u201d', 460)
def _(p):
    for o in (0,240): p.disc(112+o,608,112).poly([(60+o,560),(224+o,600),(150+o,390),(40+o,390)])
@glyph('\u201c', 460)
def _(p):
    for o in (0,240): p.disc(108+o,502,112).poly([(160+o,550),(-4+o,510),(70+o,720),(180+o,720)])
@glyph('-', 340)
def _(p): p.box(0,280,340,440)
@glyph('\u2013', 480)
def _(p): p.box(0,280,480,440)
@glyph('_', 500)
def _(p): p.box(0,-140,500,0)
@glyph('+', 560)
def _(p): p.box(0,276,560,444).box(195,80,365,640)
@glyph('\u00d7', 520)
def _(p): p.poly([(0,520),(120,640),(520,200),(400,80)]).poly([(400,640),(520,520),(120,80),(0,200)])
@glyph('/', 480)
def _(p): p.poly([(270,780),(480,780),(210,-60),(0,-60)])
@glyph('(', 330)
def _(p): p.disc(370,340,370,ry=460).cdisc(500,340,300,ry=330).cbox(330,-300,900,900)
@glyph(')', 330)
def _(p): p.disc(-40,340,370,ry=460).cdisc(-170,340,300,ry=330).cbox(-900,-300,0,900)
@glyph('=', 520)
def _(p): p.box(0,400,520,540).box(0,180,520,320)
@glyph('#', 700)
def _(p): p.box(20,420,700,550).box(0,170,680,300).poly([(200,720),(350,720),(270,0),(120,0)]).poly([(440,720),(590,720),(510,0),(360,0)])
@glyph('%', 860)
def _(p): p.poly([(560,720),(740,720),(300,0),(120,0)]).disc(180,540,180).cdisc(180,540,56).disc(680,180,180).cdisc(680,180,56)
@glyph('&', 740)
def _(p): p.box(60,330,560,728,190).box(0,-8,620,420,204).poly([(400,330),(740,430),(740,300),(560,250)]).poly([(330,420),(520,420),(760,0),(510,0)]).cbox(230,500,390,576,r=36).cbox(206,156,400,244,r=42)
@glyph('*', 460)
def _(p):
    for a in (90,210,330):
        c,s=math.cos(math.radians(a)),math.sin(math.radians(a)); q=lambda u,v:(230+u*c-v*s,500+u*s+v*c)
        p.poly([q(-210,-62),q(210,-62),q(210,62),q(-210,62)])
@glyph('\u00b7', 224)
def _(p): dot(p,112,360,100)
@glyph('\u2026', 760)
def _(p):
    for i in range(3): dot(p,112+268*i,104)
@glyph('\u00a1', 250)
def _(p): dot(p,125,620,108); p.poly([(0,0),(250,0),(200,470),(50,470)])
@glyph('\u00bf', 580)
def _(p):
    dot(p,300,620,108); p.box(0,-8,580,420,214).box(194,300,406,470).cpoly([(660,284),(260,270),(260,180),(660,160)]).cdisc(260,225,45).cbox(406,260,590,430)
@glyph('\u25b6', 520)
def _(p): p.poly([(0,40),(0,680),(520,360)])
@glyph('\u2713', 700)
def _(p): p.poly([(0,330),(150,470),(270,340),(560,720),(700,600),(280,20)])

G['\u00d8'] = (740, lambda p: (G['O'][1](p), p.poly([(560,800),(680,740),(180,-80),(60,-20)])))
G['\u00c6'] = (900, lambda p: p.poly([(0,0),(260,720),(900,720),(900,562),(610,562),(610,440),(850,440),(850,292),(610,292),(610,166),(900,166),(900,0),(400,0),(400,128),(268,128),(230,0)]).cpoly([(400,556),(400,276),(306,276)]))
G['\u0152'] = (1060, lambda p: (p.disc(370,360,370), p.box(420,0,1060,720), p.cdisc(370,360,112), p.cbox(630,440,1100,562), p.cbox(630,166,1100,292), p.cbox(1010,280,1100,450)))
G['\u00df'] = (1290, lambda p: (G['S'][1](p), None))   # drawn as SS below

# ---- marks over and under ----
MARK = {
 'acute': lambda p,x: p.poly([(x-70,776),(x+30,930),(x+170,930),(x+40,776)]),
 'grave': lambda p,x: p.poly([(x+70,776),(x-30,930),(x-170,930),(x-40,776)]),
 'circ': lambda p,x: p.poly([(x-180,776),(x-70,930),(x+70,930),(x+180,776),(x+50,776),(x,850),(x-50,776)]),
 'caron': lambda p,x: p.poly([(x-180,930),(x-70,776),(x+70,776),(x+180,930),(x+50,930),(x,856),(x-50,930)]),
 'tilde': lambda p,x: p.poly([(x-190,780),(x-170,900),(x-70,926),(x+80,864),(x+130,926),(x+190,926),(x+170,806),(x+70,780),(x-80,842),(x-130,780)]),
 'dier': lambda p,x: p.disc(x-120,852,82).disc(x+120,852,82),
 'ring': lambda p,x: p.disc(x,868,108).cdisc(x,868,38),
 'macron': lambda p,x: p.box(x-170,790,x+170,900),
 'ced': lambda p,x: p.poly([(x-60,40),(x+70,40),(x+50,-50),(x+130,-90),(x+90,-210),(x-110,-190),(x-90,-110),(x+10,-116),(x-30,-60)]),
}
def comp(ch, base, mark):
    w, f = G[base]; x = {'I':107,'E':290,'L':300}.get(base, w/2)
    G[ch] = (w, lambda p: (f(p), MARK[mark](p, x)))
for s, m in (('ÁÉÍÓÚÝĆŃŚŹ','acute'),('ÀÈÌÒÙ','grave'),('ÂÊÎÔÛ','circ'),('ČŠŽĚŘ','caron'),('ÃÑÕ','tilde'),('ÄËÏÖÜŸ','dier'),('ÅŮ','ring'),('ĀĒĪŌŪ','macron'),('ÇŞ','ced')):
    import unicodedata
    for ch in s: comp(ch, unicodedata.normalize('NFD', ch)[0], m)

# ---- from pixels to outlines ----
def contours(a):
    """marching squares at half height, with the crossing point found between pixels"""
    H, W = a.shape; seg = {}
    b = a > .5
    t = lambda p, q: (.5 - p) / (q - p)
    ys, xs = np.nonzero((b[:-1,:-1] != b[:-1,1:]) | (b[:-1,:-1] != b[1:,:-1]) | (b[1:,1:] != b[:-1,1:]) | (b[1:,1:] != b[1:,:-1]))
    for y, x in zip(ys.tolist(), xs.tolist()):
        tl, tr, br, bl = a[y,x], a[y,x+1], a[y+1,x+1], a[y+1,x]
        c = (tl>.5)*8 + (tr>.5)*4 + (br>.5)*2 + (bl>.5)
        T=(('h',y,x),(x+(t(tl,tr) if tl!=tr else 0),y)); B=(('h',y+1,x),(x+(t(bl,br) if bl!=br else 0),y+1))
        L=(('v',y,x),(x,y+(t(tl,bl) if tl!=bl else 0))); R=(('v',y,x+1),(x+1,y+(t(tr,br) if tr!=br else 0)))
        for p,q in {1:[(L,B)],2:[(B,R)],3:[(L,R)],4:[(R,T)],5:[(L,T),(R,B)],6:[(B,T)],7:[(L,T)],8:[(T,L)],9:[(T,B)],10:[(T,R),(B,L)],11:[(T,R)],12:[(R,L)],13:[(R,B)],14:[(B,L)]}[c]:
            seg[p[0]] = (p[1], q[0])
    out = []
    while seg:
        k0 = k = next(iter(seg)); c = []
        while k in seg: pt, n = seg.pop(k); c.append(pt); k = n
        if len(c) > 12: out.append(c)
    return out
def simplify(c, eps):
    P = np.array(c); n = len(P)
    i0 = 0; i1 = int(((P - P[0])**2).sum(1).argmax()); keep = {i0, i1}
    st = [(i0, i1), (i1, n)]
    Q = np.vstack([P, P[:1]])
    while st:
        a, b = st.pop()
        if b - a < 2: continue
        d = Q[b] - Q[a]; l = math.hypot(*d) or 1
        s = Q[a+1:b] - Q[a]; h = np.abs(d[0]*s[:,1] - d[1]*s[:,0]) / l
        j = int(h.argmax())
        if h[j] > eps: j += a + 1; keep.add(j); st += [(a, j), (j, b)]
    return [tuple(P[i]) for i in sorted(keep)]
def hand(x, y, s):
    """nobody cuts perfectly straight: a slow wander of a few units"""
    a = 3.1
    return (x + a*math.sin(y*.0131+s) + a*.5*math.sin(y*.037+s*2.3), y + a*math.sin(x*.0117+s*1.7) + a*.5*math.sin(x*.031+s*.6))
SEAM, GAP, SLIP = 352, 13, 13      # where the halves part, half the gap, how far the lower half has turned
def outline(ch, split):
    w, f = G[ch]; p = Pen(w)
    f(p)
    if ch == '\u00df':
        q = Pen(w); G['S'][1](q); p.im.paste(255, (int(650*SS), 0), q.im.crop((0,0,q.im.width-int(650*SS),q.im.height)))
    im = p.im.filter(ImageFilter.GaussianBlur(3.2*SS/2))
    a = np.asarray(im, dtype=np.float64) / 255
    parts = [(a, 0)]
    if split and ch not in ".,:;-\u2013_'\"\u2018\u2019\u201c\u201d\u00b7\u2026+=*\u00d7\u25b6":
        yy = np.arange(a.shape[0])[:, None]; Y = TOPY - yy / SS
        k = lambda v: np.clip(v * SS + .5, 0, 1)
        parts = [(a * k(Y - SEAM - GAP), 0), (a * k(SEAM - GAP - Y), SLIP)]
    out = []
    for A, dx in parts:
        for c in contours(A):
            seed = ord(ch) * 1.37
            u = [(x/SS - PAD, TOPY - y/SS) for x, y in simplify(c, 1.15*SS)]
            u = [hand(x, y, seed) for x, y in u] if len(u) > 2 else []
            r = []
            for x, y in u:
                q = (round(x + dx), round(y))
                if not r or r[-1] != q: r.append(q)
            if len(r) > 2: out.append(r)
    return w, out

# ---- the font file ----
def sfnt(name, split):
    order = ['.notdef', ' '] + sorted(G)
    side = 34
    data = {'.notdef': (400, [[(40,0),(40,700),(360,700),(360,0)]]), ' ': (190, [])}
    for ch in sorted(G):
        w, c = outline(ch, split)
        # y runs up here, so contours need turning round to have filled shapes clockwise
        area = lambda q: sum(q[i-1][0]*q[i][1]-q[i][0]*q[i-1][1] for i in range(len(q)))
        big = max(c, key=lambda q: abs(area(q)))
        if area(big) > 0: c = [q[::-1] for q in c]
        data[ch] = (w + side*2, [[(x+side, y) for x, y in q] for q in c])
    glyf = b''; loca = [0]; mtx = b''; XM=[9999,9999,-9999,-9999]; maxp = maxc = 0; minr = 9999; ext=-9999
    for ch in order:
        w, cs = data[ch]
        if cs:
            pts = [p for c in cs for p in c]; x0=min(p[0] for p in pts); x1=max(p[0] for p in pts); y0=min(p[1] for p in pts); y1=max(p[1] for p in pts)
            XM=[min(XM[0],x0),min(XM[1],y0),max(XM[2],x1),max(XM[3],y1)]
            b = struct.pack('>hhhhh', len(cs), x0, y0, x1, y1); e = -1
            for c in cs: e += len(c); b += struct.pack('>H', e)
            b += struct.pack('>H', 0) + bytes([1])*len(pts)
            px = 0
            for p in pts: b += struct.pack('>h', p[0]-px); px = p[0]
            px = 0
            for p in pts: b += struct.pack('>h', p[1]-px); px = p[1]
            b += b'\0' * (-len(b) % 4); glyf += b
            maxp = max(maxp, len(pts)); maxc = max(maxc, len(cs)); lsb = x0; minr=min(minr,w-x1); ext=max(ext,x1)
        else: lsb = 0
        mtx += struct.pack('>Hh', w, lsb); loca.append(len(glyf))
    n = len(order); gid = {c: i for i, c in enumerate(order)}
    cm = {ord(c): i for c, i in gid.items() if len(c) == 1}
    for c in list(gid):
        if len(c) == 1 and c.lower() != c and len(c.lower()) == 1: cm[ord(c.lower())] = gid[c]
    cm[0xa0] = gid[' ']; cm[0x2014] = gid['\u2013']; cm[0x2212] = gid['-']; cm[0x1e9e] = gid['\u00df']; cm[0x2022] = gid['\u00b7']; cm[0x131] = gid['I']
    runs = []
    for c in sorted(cm):
        if runs and runs[-1][1] == c-1 and cm[c]-c == runs[-1][2]: runs[-1][1] = c
        else: runs.append([c, c, cm[c]-c])
    runs.append([0xffff, 0xffff, 1]); sc = len(runs); lg = int(math.log2(sc))
    sub = struct.pack('>HHHH', sc*2, 2*2**lg, lg, sc*2-2*2**lg) + b''.join(struct.pack('>H', r[1]) for r in runs) + b'\0\0' + b''.join(struct.pack('>H', r[0]) for r in runs) + b''.join(struct.pack('>H', r[2] & 0xffff) for r in runs) + b'\0\0'*sc
    cmap = struct.pack('>HHHHI', 0, 1, 3, 1, 12) + struct.pack('>HHH', 4, len(sub)+6, 0) + sub
    asc, desc = 960, -240
    adv = [data[c][0] for c in order]
    head = struct.pack('>HHIIIHHQQhhhhHHhhh', 1, 0, 0x10000, 0, 0x5F0F3CF5, 3, 1000, 3870000000, 3870000000, *XM, 1, 8, 2, 1, 0)
    hhea = struct.pack('>IhhhHhhhhhhhhhhhH', 0x10000, asc, desc, 0, max(adv), XM[0], minr, ext, 1, 0, 0, 0, 0, 0, 0, 0, n)
    mxp = struct.pack('>IHHHHHHHHHHHHHH', 0x10000, n, maxp, maxc, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)
    os2 = struct.pack('>HhHHHhhhhhhhhhhh10sIIII4sHHHhhhHHIIhhHHH', 4, sum(adv)//n, 900, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0, bytes(10), 3, 0, 0, 0, b'RSKY', 0xC0, 32, 0x25b6, asc, desc, 0, asc, -desc, 1, 0, 720, 720, 0, 32, 1)
    names = {0:'Drawn for Risky Business', 1:name, 2:'Regular', 3:name+' 1', 4:name, 5:'Version 1.0', 6:name.replace(' ','')}
    st = b''; rec = b''
    for i, t in names.items(): e = t.encode('utf-16-be'); rec += struct.pack('>HHHHHH', 3, 1, 0x409, i, len(e), len(st)); st += e
    nam = struct.pack('>HHH', 0, len(names), 6+len(rec)) + rec + st
    post = struct.pack('>IIhhIIIII', 0x30000, 0, -100, 50, 0, 0, 0, 0, 0)
    T = {b'OS/2':os2, b'cmap':cmap, b'glyf':glyf, b'head':head, b'hhea':hhea, b'hmtx':mtx, b'loca':b''.join(struct.pack('>I', v) for v in loca), b'maxp':mxp, b'name':nam, b'post':post}
    cs = lambda b: sum(struct.unpack('>%dI' % (len(b+b'\0'*(-len(b)%4))//4), b+b'\0'*(-len(b)%4))) & 0xffffffff
    k = len(T); lg = int(math.log2(k)); o = 12 + 16*k; hd = struct.pack('>IHHHH', 0x10000, k, 16*2**lg, lg, 16*k-16*2**lg); body = b''
    for t in sorted(T): b = T[t]; hd += struct.pack('>4sIII', t, cs(b), o+len(body), len(b)); body += b + b'\0'*(-len(b)%4)
    f = hd + body; adj = (0xB1B0AFBA - cs(f)) & 0xffffffff
    i = 12 + 16*sorted(T).index(b'head'); at = struct.unpack('>I', f[i+8:i+12])[0]
    return f[:at+8] + struct.pack('>I', adj) + f[at+12:]

if __name__ == '__main__':
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', 'data', 'ui'); os.makedirs(here, exist_ok=True)
    for name, file, split in (('Risky', 'risky.ttf', False), ('Risky Split', 'risky-split.ttf', True)):
        b = sfnt(name, split); open(os.path.join(here, file), 'wb').write(b); print(file, len(b)//1024, 'KB', len(G), 'letters')
