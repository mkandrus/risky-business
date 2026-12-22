#!/bin/zsh
# cut, sew and drape every garment at once, then put them in the game. usage: ./tailor.sh [--fit] for clay pictures too
cd "${0:a:h}"; mkdir -p previews/tailor
for w in you juno teo guard; do for k in tee pants; do node assets-src/tailor.mjs $w $k --obj & done; done; wait
node assets-src/tailor.mjs --join || exit 1
if [[ "$1" == "--fit" ]]; then B=/Applications/Blender.app/Contents/MacOS/Blender; $B -b -noaudio -P assets-src/fitting.py -- "$PWD/previews/tailor/fit.jpg" you juno teo t=down p=stand 2>&1 | grep -E "Error|line " & $B -b -noaudio -P assets-src/fitting.py -- "$PWD/previews/tailor/fit2.jpg" you teo t=up p=bent 2>&1 | grep -E "Error|line " & wait; fi
