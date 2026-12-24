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

**Controllers.** Ordinary ones just work. Switch 2 Joy-Cons and the Pro Controller 2 connect over Bluetooth from the title screen or the scrotum (J, the pouch your balls travel in), in Chrome or Edge: press Connect, hold the small sync button until the lights run, and pick it from the list. Joy-Cons connect one at a time. Don't pair them in the Mac's Bluetooth settings. If one drops out, hold its sync button and the game picks it up again. To keep them across page reloads too, turn on `chrome://flags/#enable-web-bluetooth-new-permissions-backend`, restart the browser and connect them once more. Left stick runs, right stick aims, A or ZR throws and catches, + opens the scrotum

- **Be exact.** While calling, point at the bulb, a window sill or the cat's eye to call just that. X switches to the whole thing. Smaller pays more, and hitting the cheek doesn't count
- **Loss is real.** A ball that goes into the water has a few seconds. After that it's gone.
- **Risk is not style.** While you wind up, a word above the ring says how likely this throw is to lose the ball. Water, slopes, height, strength and where you stand all count. Both risk and style bring you closer, risk more
- **Go and find it.** A ball you miss rolls off and stays where it stops. R asks around: only somebody it bounced past, or who stands near it, can tell you
- **The bug net.** Hold E near a ball that lies behind or under something, and turn until the hoop is over it
- **Mind the traffic.** The front of the bus launches a ball, a tire crushes it
- **Mind the gutters.** They take a ball for good. Under a grate you can still see it, but you need a drain hook, and you have to find one first
- **Every ball has a secret** of its own, made from what you two did, where you were and what you called it. Dare something, or be good to it in quiet ways, and it tells you
- **Places remember.** Chalk marks where a ball was lost, or told you its dream
- **Bounce as you walk.** Tap Q each time the ball comes up. Stop tapping to hold it. It is the easy way to get to know a ball
- **Mash for a ball you like** when the machine gives it to you
- **Balls can ascend.** When its dream has come true and you are best friends, let it go up. You can visit it in Rome, and it leaves you a golden token for a junior
- **Every ball has a passport.** Where it has bounced, your riskiest shots, close calls and a photo of you two. A ball that hardly knows you won't travel: it waits where you left it
- **Luck grows with risk.** The more you have dared with a ball, the more often the world gives it back: a bird, a fisherman, a driver, or a puddle in an alley days later. Odds are at the top of `game/js/luck.js`
- **Nothing plays itself.** Running under the ball and turning the camera to it are up to you. Both can be switched on in the scrotum (J), under Settings
- **Play with people.** 2 to 8 of you on one computer, each with your own name, ball and settings. Walk up to Juno or Teo, press E, then Pick the players
- **Spinning** is running in a full circle while the ball is in the air
- **Tapes.** A shot worth a replay goes on the shelf, from matches too. Watch it again from the scrotum: Your tapes
- **Scouts.** Juno in Valparaíso and Teo in Bangkok look for hard shots and wait by an X. Press E near them to try it
- **The ground matters.** Marble barely disturbs a bounce, cobbles send it anywhere. Amber on the aiming meter means a rough landing
- **Places:** Valparaíso, Bangkok and the Sistine Chapel, all from the scrotum (J). A ball left in the chapel stays there. Everything that makes a place itself is in `game/js/places.js`

## Where things are
- `game/` is the whole game: plain JavaScript modules, with three.js from a CDN. No build step
  - `main.js` start-up, keys, travel · `game.js` a place, its kids, throwing, input, the frame loop · `loop.js` aiming, winding up and dare runs
  - `catching.js` catches, results and attachment · `machine.js` buying and naming a ball · `match.js` calling, matches and how the kids think · `luck.js` lost balls coming back
  - `reach.js` where you can stand and what you can get hold of · `net-tool.js` the bug net · `holes.js` and `drains.js` gutters, grates and the hook · `tires.js` and `traffic.js` balls under wheels
  - `search.js` looking for a ball · `secrets.js` what balls dream of · `goodbyes.js` what is said when one is gone · `marks.js` chalk on the ground
  - `bouncing.js` and `rhythm.js` bouncing as you walk · `relics.js` ascending, the shelf in Rome · `junior.js` a ball's child
  - `danger.js` how risky a throw is · `bond.js` risk and familiarity, the two sides of a relationship · `story.js` what each ball remembers, and balls left behind · `passport.js` the scrotum's list and the passports
  - `camera.js` camera and replay · `hud.js` hints, sheets and the bag · `ui.js` the stickers and tape on screen · `lines.js` things the kids say, and the dares
  - `pads.js` game controllers, and Switch 2 ones over Bluetooth
  - `parts.js` exact parts you can call · `shots.js` judging and finding shots · `tapes.js` kept replays · `players.js` settings and group games · `scouts.js` kids who find hard shots · `physics.js` the bounce
  - `places.js` what makes each place itself · `world.js` street life · `locals.js`, `sew.js` and `animals.js` the people and animals who live there · `chapel.js` and `art.js` the Sistine Chapel
  - `people.js`, `moves.js` and `face.js` characters and how they move (`MOVEMENT.md`) · `cloth.js` and `refine.js` the clothes · `ball.js` the balls
  - `render.js` drawing · `fx.js` and `audio.js` feedback · `util.js` small helpers
  - `game.js`, `loop.js`, `catching.js`, `match.js` and the like are parts of one `Game`: each is an object mixed into it at the bottom of `game.js`
- `assets-src/` holds the Blender and Python scripts that model and bake everything
  - `./build.sh <place>` rebuilds a place. How to make a new one: `docs/levels/README.md`
  - `./crew.sh` rebuilds the characters and re-fits their clothes (`reskin.py`)
  - `python3 -I assets-src/moves.py` turns recorded movement into `game/data/moves.json`
  - `python3 assets-src/bundle.py` packs the textures
- `node assets-src/physics.test.mjs` and `node assets-src/shots.test.mjs` check bounces and shot finding; `node assets-src/parts.mjs` measures how hittable every exact part is
- `assets-src/autoplay.js` plays the game by itself; `assets-src/PLAYTEST.md` explains how to use it

Street textures, skies and some props: Poly Haven (CC0). The bodies start from Blender's Human Base Meshes. The Perugia map test uses data © OpenStreetMap contributors (ODbL). Everything else was made for this game.

Movement: walking, jogging and standing are adapted from [The 100STYLE Dataset - Ian Mason](https://zenodo.org/records/8127870), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The clips here are modified: trimmed, looped, retargeted and compressed. Full runs, throws, jumps, cheers and habits are adapted from [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app) (CC0).

## Not in git
`sources/` (174 MB of Poly Haven models, textures and skies) and `previews/` are only on this computer. The game runs without them; rebuilding places in Blender needs `sources/ph`. Everything in it can be downloaded again from polyhaven.com.
