#!/bin/sh
# Double-click to play in the living room: this computer hosts, phones on the same Wi-Fi join. Close the window to stop.
cd "$(dirname "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is not installed. Get it from https://nodejs.org, then double-click this again."
  read -r _
  exit 1
fi
PORT="${PORT:-5218}" node serve.mjs --living || { echo; echo "Press Return to close."; read -r _; }
