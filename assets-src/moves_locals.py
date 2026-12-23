#!/usr/bin/env python3
"""The clips the townspeople use (game/js/locals.js), in a file of their own: game/data/moves_locals.json. Same tools and format as moves.py.
  python3 -I assets-src/moves_locals.py
Half as many frames a second as the kids' clips: these are slow movements, and the game glides between frames."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from moves import still, pack, WT
S = lambda n, a=0, b=None, loop=True, fps=15: still(n, a, b, loop=loop, fps=fps)
C = dict(
    fish=S('fishing-reel'), cast=S('fishing-cast', 0, 176, False, 20), rail=S('idle-rail'), call=S('idle-rail-call', 0, 147, False), talk=S('idle-talking'),
    phone=S('idle-talkingphone'), drive=S('driving'), sit=S('sitting-idle'), sittalk=S('sitting-talking'), peg=S('help-two-arms'), lever=S('idle-lantern'),
    ouch=S('hit-head', 0, 30, False, 30), hand=S('interact', 0, 147, False), guitar=S('guitar-playing'), listen=S('idle-listening'))
pack(C, WT + '/game/data/moves_locals')
