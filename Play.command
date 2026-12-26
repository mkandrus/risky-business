#!/bin/sh
# Double-click to play, and to see or stop the servers that run on this computer. Close the window to stop the game it started.
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Get it from https://nodejs.org, then double-click this again."
  read -r _
  exit 1
fi
node play.mjs || { echo; echo "Press Return to close."; read -r _; }
