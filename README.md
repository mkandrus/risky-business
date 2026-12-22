# Risky Business
HORSE with bouncy balls you name, love and put at risk.

**Play it:** you need [Node.js](https://nodejs.org), then
```bash
git clone https://github.com/mkandrus/risky-business.git
```
```bash
cd risky-business && node serve.mjs
```
and open http://localhost:5188. Best on a laptop, in Chrome, with sound.

**Working on it with an AI tool?** Point it at `AGENTS.md`. Gemini CLI reads it by itself.

## How it plays
Hold Space (or click) to wind up, let go in the green, tap Space to catch. C calls a shot, G starts a dare run, E plays Juno or Teo for letters. WASD runs; the mouse, trackpad or arrow keys aim.

- **Loss is real.** A ball that goes into the water has a few seconds. After that it's gone.
- **Luck grows with love.** The closer you are to a ball, the more often the world gives it back: a bird, a fisherman, a driver, or a puddle in an alley days later. Odds are at the top of `game/js/luck.js`
- **Nothing plays itself.** Running under the ball and turning the camera to it are up to you. Both can be switched on in the bag (J), under Settings
- **Scouts.** Juno in Valparaíso and Teo in Bangkok look for hard shots and wait by an X. Press E near them to try it
- **The ground matters.** Marble barely disturbs a bounce, cobbles send it anywhere. Amber on the aiming meter means a rough landing
- **Places:** Valparaíso, Bangkok and the Sistine Chapel, all from the bag (J). A ball left in the chapel stays there. Everything that makes a place itself is in `game/js/places.js`

## Where things are
- `game/` is the whole game: plain JavaScript modules, with three.js from a CDN. No build step
  - `loop.js` throw, catch and dare runs · `game.js` matches, camera, journal · `shots.js` calling, judging and finding shots · `physics.js` the bounce
  - `scouts.js` kids who find hard shots · `cloth.js` and `refine.js` the clothes
  - `people.js` and `face.js` characters · `fx.js` and `audio.js` feedback · `world.js` street life
- `assets-src/` holds the Blender and Python scripts that model and bake everything
  - `./build.sh <place> full <sky> <sunU> <sunElev>` rebuilds a place
  - `./crew.sh` rebuilds the characters and re-fits their clothes (`reskin.py`)
  - `python3 assets-src/bundle.py` packs the textures
- `node assets-src/physics.test.mjs` and `node assets-src/shots.test.mjs` check bounces and shot finding
- `assets-src/autoplay.js` plays the game by itself; `assets-src/PLAYTEST.md` explains how to use it

Street textures, skies and some props: Poly Haven (CC0). The bodies start from Blender's Human Base Meshes. The Perugia map test uses data © OpenStreetMap contributors (ODbL). Everything else was made for this game.

## Not in git
`sources/` (174 MB of Poly Haven models, textures and skies) and `previews/` are only on this computer. The game runs without them; rebuilding places in Blender needs `sources/ph`. Everything in it can be downloaded again from polyhaven.com.
