#!/bin/zsh
# build every character in parallel, then make contact sheets
cd "${0:a:h}"; mkdir -p previews
for n in you juno teo guard; do /Applications/Blender.app/Contents/MacOS/Blender -b -noaudio -P assets-src/crew.py -- game/data previews $n 2>&1 | grep -E "Error|line |CREW" & done; wait
python3 assets-src/reskin.py game/data/crew_{you,juno,teo,guard}.json || exit 1
python3 assets-src/garments.py || exit 1
python3 assets-src/arms.py || exit 1
./tailor.sh || exit 1   # the real shirts and trousers; garments.py only leaves the bags
cd previews; ffmpeg -y -loglevel error -i you.png -i juno.png -i teo.png -i you_b.png -i juno_b.png -i teo_b.png -filter_complex "hstack=6,scale=1920:-1" crew.png; ffmpeg -y -loglevel error -i you_f.png -i juno_f.png -i teo_f.png -filter_complex "hstack=3" faces.png; ffmpeg -y -loglevel error -i crew.png -i faces.png -filter_complex "vstack" sheet.png
