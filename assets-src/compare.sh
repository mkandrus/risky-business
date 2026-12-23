#!/bin/zsh
# Before and after, without touching your work:
#   assets-src/compare.sh old 5202 [commit]           serves the game as it was at a commit (default HEAD) on that port. Take the same look() spots in both
#   assets-src/compare.sh sheet out.jpg a.jpg b.jpg [a2.jpg b2.jpg ...]      puts pairs side by side: before on the left, after on the right
cd "${0:a:h}/.."; set -e
if [[ $1 == old ]]; then D=$(mktemp -d); git archive ${3:-HEAD} game | tar -x -C $D; echo "old version in $D, http://127.0.0.1:$2/ (stop it with Ctrl-C)"; ROOT=$D/game PORT=$2 exec node serve.mjs
elif [[ $1 == sheet ]]; then O=$2; shift 2; n=$#; I=(); F=""; for f in "$@"; do I+=(-i "$f"); done
  for ((k=0;k<n;k+=2)); do F+="[$k]scale=960:-2[l$k];[$((k+1))]scale=960:-2[r$k];[l$k][r$k]hstack[h$k];"; done
  for ((k=0;k<n;k+=2)); do F+="[h$k]"; done; ((n>2)) && F+="vstack=inputs=$((n/2))" || F+="null"; ffmpeg -y -loglevel error "${I[@]}" -filter_complex "$F" -q:v 3 "$O"; echo "$O"; fi
