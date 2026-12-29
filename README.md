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

## Playing together in the living room
**The easy way on a Mac: double-click `Play.command`.** It lists every Risky Business server that runs on this computer, with its folder, its branch and whether anything from `main` is missing. Return starts the game (or opens it, if it runs), a number opens that one, `stop 1` stops it. `node play.mjs --list` only shows the list.

On a Mac, double-click `Living room.command` in this folder (elsewhere: `node serve.mjs --living`). The browser opens on a room with a square code. Everybody on the same Wi-Fi points their phone's camera at it, picks who they are and presses Ready; then press Start. If the Mac asks whether `node` may accept incoming connections, allow it. Guest networks usually keep devices apart, so use the main one.

In Free play everybody can press G (on a phone: Dare) for a dare run of their own, all at the same time. The board at the top shows who leads.

**Top Shot.** Pick it under Game in the room. Five rounds, up to eight people, also one alone for practice.
1. **Set a shot, one minute.** Everybody throws at once, anywhere. Call it with C and make it: it counts its full style. Or just bounce it off something and catch it: that counts for the things you really hit, at three quarters. Two bounces on the ground in a row and it is dead, unless you called them; they are never worth more than one.
2. **The best one becomes the set shot.** Everybody is taken to where it was thrown from and lent the same move and ball trick.
3. **Do it, two minutes, or until everybody has.** Throw from within a couple of steps of the X. Wandered off? T (on a phone, tap "Back to the spot").
4. **Points:** the style times ten. The first of the others to do it gets half again. Whoever set it gets a quarter more for doing it too, and another quarter if nobody else manages.

When it is over the host presses Enter, or "Again". Where several share one device, only the first of them plays this one.

**Everybody has the game?** Press Online, then **Join server**: you all land in the same world. Or press Host and tell your friends the code. You need the same version of the game. It works best while one computer somewhere runs `Online play.cmd` (Windows) or `Online play.command` (Mac), which needs [cloudflared](https://github.com/cloudflare/cloudflared/releases).

**Some of you somewhere else?** Keep that running and also double-click `Invite far away.command`. The room page then has a button "Copy link for far away". Send that link: they play in their browser, in the same room as the phones on the sofa. It needs [Tailscale](https://tailscale.com) on the hosting computer only, signed in. The first time, Tailscale asks you to allow Funnel: open the link it prints. Close the window and the way in is shut again.

## How it plays
Pick who you are: sixteen people, or one you make yourself. Each has their own six stats and one signature move. Then you get a ball out of the machine, give it a name, and throw it at the town.

| Do | Keys |
|---|---|
| Run, sprint, jump, slide | WASD, Shift, Space (hold: higher), Z. Sprint at a ledge or a low wall, or jump at it, and you go over or up it. Hanging from an edge: Space climbs, Z lets go |
| Throw | Hold the mouse button until the ring closes on the mark, let go |
| Catch | Click |
| Call your shot | C |
| Signature move | R |
| The ball's own trick, while it flies | F, once its dream has come true |
| High arc, behind the back | X, F while you wind up |
| Bounce it as you walk | Q, again each time it comes up |
| Ask who saw your lost ball, bug net, everything else you can do here | E |
| The bag | J |
| All keys | H |
| Sound on or off | M, or the button on the main menu, in Settings and on the room page |
| How loud the music and the effects are | Two sliders in Settings, and on the room page while you play |
| Change any key or button | Settings, Controls |

**Controllers.** Ordinary ones just work. Switch 2 Joy-Cons and the Pro Controller 2 connect over Bluetooth from the title screen or the scrotum (J, the pouch your balls travel in), in Chrome or Edge: press Connect, hold the small sync button until the lights run, and pick it from the list. Joy-Cons connect one at a time. Don't pair them in the Mac's Bluetooth settings. If one drops out, hold its sync button and the game picks it up again. To keep them across page reloads too, turn on `chrome://flags/#enable-web-bluetooth-new-permissions-backend`, restart the browser and connect them once more. Left stick runs, right stick aims, A or ZR throws and catches, + opens the scrotum

- **Risk is not style.** While you wind up, a word above the ring says how likely this throw is to lose the ball. Water, slopes, height, strength and where you stand all count. Both risk and style bring you closer, risk more
- **Go and find it.** A ball you miss rolls off and stays where it stops. E asks around: only somebody it bounced past, or who stands near it, can tell you
- **The bug net.** Hold E near a ball that lies behind or under something, and turn until the hoop is over it
- **Mind the traffic.** The front of the bus launches a ball, a tire crushes it
- **Mind the gutters.** They take a ball for good. Under a grate you can still see it, but you need a drain hook, and you have to find one first
- **Every ball has a secret** of its own, made from what you two did, where you were and what you called it. Dare something, or be good to it in quiet ways, and it tells you
- **Places remember.** Chalk marks where a ball was lost, or told you its dream
- **Bounce as you walk.** Tap Q each time the ball comes up. Stop tapping to hold it. It is the easy way to get to know a ball
- **Mash for a ball you like** when the machine gives it to you
- **Balls can ascend.** When its dream has come true and you are best friends, let it go up. You can visit it in Rome, and it leaves you a golden token for a junior
- **Play together.** Hotseat RISKY on the main menu: 2 to 8 people take turns on one computer, each with a name, character and ball of their own. Balls come home by themselves and nothing counts
- **Other towns are earned.** You begin in Valparaíso. Under Places you pay for the way to a new town, once: Bangkok 20 coins, Perugia 35, the snow house 50. Freeplay and online have everything open
- **Freeplay.** Also on the main menu: pick a place, a character and a ball, one of the family's or a copy of your own, and throw. Nothing gets lost. B, or E at the ball machine, picks another ball. Main menu, in the scrotum (J), takes you back to your own story
- **Every ball has a passport.** Where it has bounced, your riskiest shots, close calls and a photo of you two.
- **Games for points.** In Adventure somebody in every town hosts three: Jam (a minute, everything adds up), Best Shot (five throws, the best one counts) and The Box (eight throws from a chalk box). A throw pays for how hard it really was, a called one three times as much, and a target less each time you use it
- **Exactly.** While calling, 7 promises that the ball touches nothing else. It pays more in the games for points, and nothing at all after one extra bounce
- **Be exact.** While calling, point at the bulb, a window sill or the cat's eye to call just that. X switches to the whole thing. Smaller pays more, and hitting the cheek doesn't count
- **Loss is real.** A ball that goes into the water has a few seconds. After that it's gone.
- **Luck grows with love.** The closer you are to a ball, the more often the world gives it back: a bird, a fisherman, a driver, or a puddle in an alley days later. Odds are at the top of `game/js/luck.js`
- **Nothing plays itself.** Running under the ball and turning the camera to it are up to you. Both can be switched on in the bag (J), under Settings
- **HORSE.** Whoever copies a shot is lent the move and the ball's trick it was made with, so every shot can be matched. On one computer everybody then throws with equal numbers; everywhere else you keep your own
- **Adventure with friends.** Online, Adventure: your own save and your own balls, and friends in the same town are there with you. Help them find a ball, challenge them, travel to them
- **Your saves are in your browser.** Under Saves, Save a copy gives you a file to keep or to load on another device
- **Play with people.** 2 to 8 of you on one computer, or online with a room code: one person hosts, the others type the code. Tried with several computers in tests, not yet between two real homes
- **Spinning** is running in a full circle while the ball is in the air
- **Tapes.** A shot worth a replay goes on the shelf, from matches too. Watch it again from the bag: Your tapes
- **Scouts.** Some kids look for hard shots and wait by an X. Press E near them to try it
- **The ground matters.** Marble barely disturbs a bounce, cobbles send it anywhere
- **Places:** Valparaíso, Bangkok, Perugia, the Sistine Chapel and a house in the snow, all from the bag (J). A ball left in the chapel stays there. Everything that makes a place itself is in `game/js/places.js`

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
  - `net/top.js` the rules of Top Shot, `net/land.js` being taken to its spot
  - `sim/` the rules of the world, 60 steps a second and the same on every computer: running, climbing, throwing, bouncing, moves, tricks · `net/` rooms and rollback on top of it
  - `cast/` one file per person · `body/` how they are built and dressed · `anim/` how they move · `dogs/` the dogs
  - `map/` the parts Valparaíso is built from · `paint/` the painted look · `throwfx/` what you see of a throw · `ceremony/` the ball machine · `balls/` every kind of ball · `ui/` the screens
  - `people.js`, `moves.js`, `face.js`, `cloth.js`, `refine.js`, `ball.js` the older characters and balls (`MOVEMENT.md`)
  - `render.js` drawing · `fx.js` and `audio.js` feedback · `util.js` small helpers
  - `game.js`, `loop.js`, `catching.js`, `match.js` and the like are parts of one `Game`: each is an object mixed into it at the bottom of `game.js`
- `assets-src/` holds the Blender and Python scripts that model and bake everything
  - `./build.sh <place>` rebuilds a place. How to make a new one: `docs/levels/README.md`
  - `./crew.sh` rebuilds the characters and re-fits their clothes (`reskin.py`)
  - `python3 -I assets-src/moves.py` turns recorded movement into `game/data/moves.json`
  - `python3 assets-src/bundle.py` packs the textures
- Tests: `node assets-src/<name>.test.mjs`. Quick: `sim`, `physics`, `abilities`, `balls`, `ball`, `names`. Slow: `net`, `mover`, `clear`, `solid <place>`. `node tools/look.mjs <scene>` plays a scene from `tools/scenes/` in a hidden browser and takes pictures
- `docs/overhaul/` says how all of it is built and why, one note per part

Street textures, skies and some props: Poly Haven (CC0). The bodies start from Blender's Human Base Meshes. The Perugia map test uses data © OpenStreetMap contributors (ODbL). Everything else was made for this game.

Movement: walking, jogging and standing are adapted from [The 100STYLE Dataset - Ian Mason](https://zenodo.org/records/8127870), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The clips here are modified: trimmed, looped, retargeted and compressed. Full runs, throws, jumps, cheers and habits are adapted from [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app) (CC0).

## Not in git
`sources/` (174 MB of Poly Haven models, textures and skies) and `previews/` are only on this computer. The game runs without them; rebuilding places in Blender needs `sources/ph`. Everything in it can be downloaded again from polyhaven.com.
