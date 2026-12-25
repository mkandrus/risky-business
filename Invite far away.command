#!/bin/sh
# Double-click while "Living room" runs, to let people in other houses into the same room. Close the window to stop.
# It opens this computer's game to the internet through Tailscale. Coming into your room takes the code that is in the link.
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
for need in node tailscale; do
  if ! command -v "$need" >/dev/null 2>&1; then
    echo "$need is not installed. The README says where to get it."
    read -r _
    exit 1
  fi
done
stop() { trap - EXIT INT TERM HUP; node share.mjs off; exit 0; }
trap stop EXIT INT TERM HUP
if ! PORT="${PORT:-5218}" node share.mjs; then
  echo
  echo "It did not work. The first time, Tailscale shows a link above: open it, allow Funnel, then double-click this again."
  read -r _
  exit 1
fi
echo
echo "The link is on the room page now: \"Copy link for far away\"."
echo "Leave this window open while you play. Press Return or close it to stop."
read -r _
