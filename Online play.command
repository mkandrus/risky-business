#!/bin/sh
# Double-click to let friends play online through this computer (online.mjs). Close the window to stop.
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Get it from https://nodejs.org, then double-click this again."
  read -r _
  exit 1
fi
echo "Keep this window open, and the computer awake. Closing it stops online play through this computer."
node online.mjs || { echo; echo "Press Return to close."; read -r _; }
