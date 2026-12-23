#!/usr/bin/env python3
"""The clips the townspeople use (game/js/locals.js), in a file of their own: game/data/moves_locals.json. Same tools and format as moves.py.
  python3 -I assets-src/moves_locals.py
Half as many frames a second as the kids' clips: these are slow movements, and the game glides between frames."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from moves import still, pack, WT
S = lambda n, a=0, b=None, loop=True, fps=15: still(n, a, b, loop=loop, fps=fps)
C = dict(
    fish=S('fishing-reel'), cast=S('fishing-cast', 0, 176, False, 20), rail=S('idle-rail'), call=S('idle-rail-call', 0, 147, False), talk=S('idle-talking'),
    phone=S('idle-talkingphone'), drive=S('driving'), sit=S('sitting-idle'), sittalk=S('sitting-talking'), peg=S('help-two-arms'), lever=S('idle-lantern'),
    ouch=S('hit-head', 0, 30, False, 30), hand=S('interact', 0, 147, False), guitar=S('guitar-playing'), listen=S('idle-listening'))
C.update(water=S('farm-watering', 30, 205), sing=S('singing'), cross=S('meditate'))
def rest(c, sec):
    """after a one-off movement, stand still until sec seconds have passed and glide back into the first frame, so it loops on a beat"""
    n = int(sec * c['fps']); m = len(c['p']); k = min(8, n - m); hold = lambda a: np.concatenate([a, np.repeat(a[-1:], n - m, 0)]).copy()
    def back(a, quat):
        a = hold(a)
        for i in range(k):
            t = (i + 1) / (k + 1); b = a[0] * (np.sign((a[-1 - (k - 1 - i)] * a[0]).sum(-1, keepdims=True)) if quat else 1); j = n - k + i; a[j] = a[j] * (1 - t) + b * t
            if quat: a[j] /= np.linalg.norm(a[j], axis=-1, keepdims=True)
        return a
    L = {b: back(v, True) for b, v in c['L'].items()} if isinstance(c['L'], dict) else back(c['L'], True)
    return dict(c, L=L, p=back(c['p'], False), loop=True, C={q: hold(np.asarray(v)) for q, v in c['C'].items()})
C['kick'] = rest(S('kick-side', 0, 80, False, 20), 3.0) # takraw: a foot at hip height, on the beat of the ball in soi.js
pack(C, WT + '/game/data/moves_locals')
