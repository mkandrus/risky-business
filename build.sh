#!/bin/zsh
# build.sh <place> <mode> <sky> <sunU> <sunElev>: rebuild a place with Blender. Needs the Poly Haven sources in sources/ph (see README).
cd "${0:a:h}"; SRC="$PWD/sources/ph"; mkdir -p previews
PH="$SRC" TEXOUT="$PWD/textures-src/tex" /Applications/Blender.app/Contents/MacOS/Blender -b -noaudio -P assets-src/$1.py -- "$PWD/game/data" "$PWD/previews" "$SRC/hdri/$3.hdr" $4 $5 $2 2>&1 | grep -E "Error|error:|line |houses|dropped|BAKE|LM|PLACE|UNWRAP|crash|SOLID|WALLS"
