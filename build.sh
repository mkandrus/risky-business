#!/bin/zsh
# ./build.sh <place> [mode]: rebuild a place with Blender. Needs the Poly Haven sources in sources/ph (see README).
#   mode: full (default) | col = only what is solid, seconds | budget = how sharp the baked light will be, seconds
#   quick look:  LM=2048 SPP=16 ./build.sh perugia        good one:  ./build.sh perugia
# The sky, and where the sun is in it, are filled in from the table below. Give all of them to try another: <place> <mode> <sky> <sunU> <sunElev>
cd "${0:a:h}"; SRC="$PWD/sources/ph"; mkdir -p previews
DAY=kloofendal_48d_partly_cloudy_puresky
case "$1" in
  valparaiso) set -- $1 "${2:-full}" "${3:-$DAY}" "${4:-.595}" "${5:-47.9}"; : ${LM:=3072} ${SPP:=128};;
  chapel)     set -- $1 "${2:-full}" "${3:-$DAY}" "${4:-.595}" "${5:-47.9}"; : ${LM:=2048} ${SPP:=160};;
  bangkok)    set -- $1 "${2:-full}" "${3:-qwantani_dusk_2_puresky}" "${4:-.609}" "${5:-10}"; : ${LM:=3072} ${SPP:=64};;
  perugia)    set -- $1 "${2:-full}" "${3:-$DAY}" "${4:-.595}" "${5:-35}"; : ${LM:=3072} ${SPP:=96};;
esac
[ -n "$5" ] || { echo "New place? Say: ./build.sh <place> <mode> <sky> <sunU> <sunElev>, then add it to the table in build.sh"; exit 1; }
export LM SPP
PH="$SRC" TEXOUT="$PWD/textures-src/tex" /Applications/Blender.app/Contents/MacOS/Blender -b -noaudio -P assets-src/$1.py -- "$PWD/game/data" "$PWD/previews" "$SRC/hdri/$3.hdr" $4 $5 $2 2>&1 | grep -E "Error|error:|line |houses|dropped|BAKE|LM|PLACE|UNWRAP|crash|SOLID|WALLS"
