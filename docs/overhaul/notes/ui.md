# Interface

**One idea: two halves and a seam.** The capsule from the machine. Halves together: caught, yours, on, ready, done. Halves apart: bailed, lost, off, not yet. The seam leans one way everywhere, and it is also the edge between lit and shadow paint. Look at `game/ui/kit.html` first: it shows every part with its code.

## What there is
- **Our own letters**: `game/data/ui/risky.ttf` and `risky-split.ttf` (with the seam), cut by `assets-src/lettering.py`. Capitals only, so small text uses the computer's own narrow face.
- **Our own shapes**: brush slabs, painted paper, capsules, coins, travel posters. All SVG made in code, nothing downloaded.
- **Drawn things**: a sticker per dare (`stickers.js`), every sample garment (`drop.js`), a poster per town.
- **Every old screen** in that style: loading, title, play, calling, matches, dares, stamps, naming, bag (now five pages), tapes, line-up, replay, goodbye. The bag has two new settings: Text size and Key hints. Each part has its own colour along the paper.
- **Hints that leave**: a key hint goes once you have done the thing a few times, three at most. It returns when newly useful (new town, new ball, your turn to call, a dropped ball). H brings them all back; so does standing still with a controller.
- **New screens for others to fill**: online rooms, dressing up, the editor's panels.

## The opening menu and the saves
| File | What |
|---|---|
| `ui/menu.js` | Play, Online, Saves, Settings, over the living town. The ball you love most waits on the end of Play. `openMenu(M)`; `g.menu()` brings it back for whoever covered it (`net/lobby.js`) |
| `saves.js` | three slots, no screens: `openSaves()`, `best(save)`, `started(save)`. The keys and what lies where are at its top |

- **Same storage as origin/main** (`risky-business-slots`, `risky-business-active`): slots made in their version just open
- **The save from before slots** (`risky-business`), ours or theirs, moves into the first empty slot. The old text is never changed or removed. Three full slots: it waits. The browser is full: you play on in the old place
- **Not understood is not thrown away**: a slot from a newer version cannot be opened or written, a broken ball stays in `odd`, unknown words stay
- **Another save builds the street again** (`swap` in `main.js`), with the loading picture. So nothing of the last one stays behind. Each `Game` writes only to its own slot (`g.keep`)
- **Erase** asks once more, and Keep has the focus
- **Settings** are the bag's own pages (`settingsHtml`, `controlsHtml` in `bag.js`, `bindSettings` in `hud.js`)
- (Older, before the quiet screen) **The big words** (`#stamp`): the small strip stands on top, right under the score, and in a match the letters are smaller. Beneath them stands a person: at 1.98 m the hair begins at 246 of 720, the words end at about 215

## The screen while you play: quiet
The user found it too noisy. The rules now, shared with `throwfx/` (what hangs in the street is theirs):
- **One key hint**, the one that matters now. It goes once you did the thing a few times. H shows the whole list for a while. On a touch screen the list stays: there a hint is the button.
- **Words** (`ui.stamp`) are small, at the top, at most 1.6 s (2.4 s with a second line), one at a time. Kinds: `good` says it, `yes` a success (mint), `bad` a miss. Only `win` and `lose` are big letters. Signature moves keep theirs, over the head (`callout`).
- **While a ball is in the air** (`ui.hush(true)`, from `feedback()`): the ball plate, the score and one hint, nothing else. Words and talk wait; what waited longer than 6 s is dropped.
- **Plates** are flat ink with one slanted end, all the same (`hud.css`, top). In the street: cream text with an ink edge, no plate. Cream `#fffaf0`, ink `#1e1b45`, mint `#8fe3cf` only for "now" and "it works", red `#f2552c` only for "wrong". Lines 2.5 px at 720 high with a 1 px ink edge, arrows 14 px and 40 px from the edge.
- **The ball plate** shows friendship and its bar only for a moment when they grow (`ui.news(text)`). Nothing tilts, bounces, turns or pulses.
- `tools/scenes/ui-quiet.mjs` takes six moments of play and counts what is on the screen. In the air: three at most.

## Your own person
**The door**: the last place in the list on the select screen, an open capsule "New". Once made they stand in the list, with a button Change.

**The screen** (`ui/maker.js`, stood up by `openMaker` in `ui/stage.js`): the select screen's own place. Left: Face, Hair, Top, Legs, Shoes, each as pictures of *your* person wearing it, and the colours. Right: name, 36 points to spread (2 to 10 each, as in the cast), the hand, the move. Shuffle rolls a whole person and leaves name, points and move alone. For Face and Hair the camera goes close (`g.stage.head`). On a phone the right side is one more tab, "You".

**Sizes**: checked upright at 390x844 and at 390x664 (what is left under a phone browser's own bars), and in a low window of 1280x600. `--cut` in `select.css` is where the paper begins on a phone; under 740 high there is less street, and `stageCam` steps back at the same height (`low`): change both together. Nothing has to scroll at these sizes. Lower still, the pictures scroll and the colours stay.

**Six faces to tell apart**: `FORM` in `cast/mine.js` is added to the body maker's shapes, only for people made here, so the cast stays as it was drawn. Their pictures are taken like a passport picture: along the direction of the head, the sun in front, hair combed back (`piece(R, f, 'shape')` in `ui/figure.js`).

**Light**: `raise()` looks for the first place near the start with the sun on somebody's face (`sunny()`), and turns them closer to it. The shade from straight above (`uEdge.w`) is off while they stand there: made for cars, it is a jagged stain on a throat. What is left under a chin is meant: a coral border where the light ends, and with short hair the short dark red line where two forms touch (`uTouch` in `paint/glsl.js`).

**What it keeps**: `save.me`, a flat list of choices (`cast/mine.js`). `person(me)` makes an entry like `cast/p01.js` out of it, id `me`. Everything goes through `clean()`: known names, six-digit colours, no more points than there are, the name is text.

**The move**: any signature move you have *seen* thrown, by anybody. `game.js` writes each one into `save.seen`. The move of whoever you play now counts.

**From the other half** (`wardrobe.js`, 9ad840c): their lists of colours, in our tones, and `fromTheirs(save.look)`: who they made there is where ours starts.

**Online**: the whole person travels inside `pick`, as one long id (net/cast.js `carry`, `find`, `known`). Somebody of your own stands on the list in a room too, and can be made there while the others look around (`make()` in `ui/table.js`). Always ask `find(id)`, compare ids as they are, never put one into a selector or into HTML.

**Not in it**: eyes, brows, nose, mouth, hat, glasses, beard, height and build (Shuffle does roll eyes, brows, nose and mouth). The romper, because it has its own legs.

## Playing online
`ui/lobby.js` has the pages, `ui/table.js` stands between them, the select screen and `net/lobby.js`. `Table` puts `lobby.draw` out of work: the plain page in net/lobby.js and lobby.css are not used any more.
- **Online**: name, Host, or four letters and Join. A whole link pasted into the code works too. "I have a message" is the way without a server: an invite as text.
- **Joining**: can take 20 s. "Still trying" after 7 s, Cancel only if `act.cancel` exists.
- **Picking** (the select screen, everybody at once) comes first. The button Room leads to the **Room**: code, Copy link and where it works, who is here with their face in the colour of their seat, bars for the connection (the number only over 120 ms), On this device, Game, Place, Start. If the browser will not copy, the link stands there to be selected; it is shown at no other time, since it can hold a key.
- **On this device**: up to four. A click on a face opens the select screen for that one alone; the others do not see them looking around. A name goes out when the field is left; typing is not disturbed by whatever happens meanwhile.
- **Connection lost**: in play a line on top after 2.5 s of silence. When it is over, a page with Join again.
- A room takes eight at once (`act.size`), there is no setting for it.

## The select screen
Opens on the first start and from Bag > Character. Any arrow flicks, dragging turns the person, Enter picks.

| File | What |
|---|---|
| `ui/select.js`, `css/select.css` | the page: names, numbers, height, the move and its looping demo (`ui/demo.js`, one drawing per move) |
| `ui/stage.js` | the camera, the dark curtain behind the person, picking. Everybody is built while you look, the neighbours first |
| `ui/figure.js` | `new Figure(R, person, 'show' or 'cool')`: the person in a hand-made pose, with breath, blinks and one throw. `portrait(R, figure)`: their face as a small canvas, drawn by the game from `cast/<id>.js`, never from a photo |

- **The figure is the same body as in the street** (`body/body.js`), standing in a pose of its own. In the street and online it is moved by `anim/actor.js` (`newActor` in `anim/pick.js`)
- **Height** comes from `look.body.height`, through `heightOf()` in `net/cast.js`. One camera scale for all grown-ups, made so that 1.98 m with a hat just fits (`span` in `stageCam`). Only people under 1.35 m are shown closer (0.7), and stay small
- **Fallback**: somebody without a look borrows one, with a shirt in their colour. Without a face picture the row shows a capsule with their first letter
- **Direction**: everybody faces the sun, whatever the town, so every face is lit. The camera stands a little beside it, and what lies between camera and person is cut away
- **Their ball** is on its own layer (`ALONE`), so it is never in the picture of the street that it mirrors
- **Paint**: the person is in the game's own paint. The curtain's colour goes through `R.ink()`, so it is seen as written. Hair here has no gloss (`figure.js`): every haircut has its shine drawn on, and the paint's gloss over it made pale patches. `body/body.js` still has it, so the street shows them
- **The black town** after fast swaps was not the swaps. `render.js` lowers the picture size when the game runs slowly, and a new size wipes the canvas; it did that after drawing. Now it waits for the next picture (`stale`)
- **The move window** (`ui/demo.js`): one drawing per move (`MOVES`), in front of the real cat wall (`drawn('mural')` from the map) and the painted steps. The person in it is their own body: `film(R, figure)` in `figure.js` takes 12 small pictures of the throw, once per person, while the screen is idle. Until they are there `sketch(person)` draws a plain figure in their colours
- **As many people as the list has**: the layout counts `CAST` (`--half`), two columns on a wide screen, two rows on a phone. Made for up to 16. They stand in the order of their names (`LINE` in `stage.js`), on the screen only: ids and `CAST` stay as they are
- **Sharp**: `R.sharpen(true)` while the screen is open: every pixel the screen has, and never under one for one, however slow
- **Behind them** hangs a curtain in two layers (`stage.js`): the first squares the town's light, so dark sinks away and lit things come through, the second is a thin veil in their colour. `lamp` in `places.js` is one real window of the town, lit in front of the curtain. Only Valparaíso has one so far: three corners, bottom left, bottom right, top left
- **Online** (`ui/table.js`): in a room everybody is on this screen at the same time. Where you look goes to the room at most every 110 ms. A tag in the colour of the seat shows where the others are, the list beside it shows who has picked. Pick is ready, Change takes it back, the host gets Start. Two may be the same person. The button Room opens the settings (place, game, invites: `Lobby.draw`), Players leads back. Leaving the room without playing leaves you who you were

## Exports (all in `game/js/ui/`)
| File | What |
|---|---|
| `shapes.js` | `install()`, `capsule(role, {open})`, `coin()`, `ROLE` |
| `controls.js` | `slider numberField vector toggle choice colour field group search toolbar tree panel ICON`, and `tuning(Tune, {side})`: the whole panel from tuning.js |
| `lobby.js` | `openLobby(ui, callbacks)` then `.set({phase, code, players, error})`; `sampleRoom()`, `pingBars(ms)`, `codeEntry()` |
| `wardrobe.js` | `openWardrobe(ui, {WARDROBE, look, onChange, onTurn, onView, thumb, onDone, saves, onSave})`; `.look .set() .undo() .redo()` |
| `balls.js` | `badge(rarity)`, `bars(stats)`, `pod(ball, rarity)`, `bond()`, `catalogue(fn)` |
| `bag.js` | `door({where: 'title' or 'bag', label, go, when})`: a button to any new screen |
| `drop.js` | `draw(slot, item, look, colors)`, `SAMPLE`, `sampleLook()`: our streetwear, drawn |
| `shout.js` | `shout(text, 'good', 'big' or 'bad')`, `RECIPE`: the big words |
| `stickers.js` | `sticker(dare, done)`, `TARGET` |
| `hints.js` | `hints.want(id, why)`, `.did(id)`, `.recall()`, `.mode()` |
| `glyphs.js`, `nav.js` | `draw(html, device)`; moving around a screen by arrows |

On `ui`: `hint(html, busy)`, `hold('keys' | 'pad' | 'touch')`, `nav(dx, dy)`, `page(step)`. Everything that was there before still works the same.

## Shared files I touched
- `index.html`: stylesheets, our fonts. The Google link now only fetches Dela Gothic One and Kanit, which `world.js` and `people.js` paint on signs.
- `main.js`: three imports; `textSize(save)` and `hints.set`, `hints.listen` before "Mixing concrete"; the title sheet and the two lines after it.
- `hud.js`: imports; `journal()` builds the bag from `ui/bag.js`; the block that fills `h` asks `hints.want()` first; `ui.hint` gets a second argument (busy: fold the small print away).
- `game.js`: in `frame()`, the street keeps living behind an open page unless a throw, match or dare is waiting.
- `ui.js`, `css/`: rewritten, they are mine. Key names always go through `keyed()` or `inked()`.

## To connect when merging
1. **Controller** (`pads.js`, mover): in `menu()`, d-pad and stick should call `ui.nav(dx, dy)`, and L and R `ui.page(-1)` and `ui.page(1)`. Until then a controller steps through buttons in order, and cannot change sliders.
2. **Online**: `draw()` in `net/lobby.js` and `lobby.css` can go, `ui/table.js` replaces them
3. **The drop** (dressing up): pass the real `WARDROBE`. Pieces with the same `id` as in `drop.js` keep their drawing, others need `thumb()`. `ways` (ready colour pairs) is optional. The game puts the person in the middle third (top third on a phone) and turns them on `onTurn`.
4. **Balls**: `catalogue((b) => ({ ...entryOf(b), stats: statsOf(b), ability: abilityOf(b).id, level: 1 }))`, all from gacha's `catalogue.js`. Without it every ball is Common and close to 50.
5. **Editor**: `document.body.append(tuning(Tune, { side: 'right' }))`, and hide the HUD while editing.
6. **One way to shout**: `shout.js`. The pull's ball names can use `shout(name)`, or copy `.shout` in `style.css`. Throwing's word sheet can use the font "Risky" and the numbers in `RECIPE`. Throwing owns `#meter` and `#pops`.

7. **Touch buttons** (`touch.js`, mover) still have their own round look and a font that is no longer loaded for them.

## Next
- **A lent move in a match** (every set shot can be matched): `ui.lend(name, colour)` is ready: the name in the setter's colour with "Yours this turn", and the same tag by the ball until `ui.lend(null)`. Nobody calls it yet. The loan is `p.lent` in `sim/loan.js` (swarm/ball) and `net/lender.js` (swarm/net), neither merged here. Not looked at in a match

## Weak spots
- The editor's panels are for a computer. On a phone they overlap.
- Our letters are capitals of the Latin alphabet with accents. Other scripts fall back to the computer's own face.
- Tapes and line-up got the new look but no new idea.
- Controllers were checked through `ui.nav` and pictures, not with a real one in hand.

## Checking it
`assets-src/saves.test.mjs` (the saves), `tools/scenes/ui-menu.mjs` (the opening menu and three saves), `tools/scenes/ui-tour.mjs` (every screen; `ONLY=16,08` for some), `ui-own.mjs --size 1924x600` (somebody of your own from beginning to end, two windows, real saving: made, page loaded again, select screen, a throw, a room code, the waiting room, start, a throw as the other sees it), `ui-maker.mjs` (the maker, every page on a phone too), `ui-rooms.mjs` (new screens, with made-up rooms), `ui-kit.mjs --url /ui/kit.html`, `ui-select.mjs` (the select screen with real keys), `ui-table.mjs --size 1674x720` (two people in one room, a wide screen and a phone), `ui-people.mjs` (a picture of each person), `ui-swaps.mjs` (150 fast swaps: blank pictures, WebGL errors, memory), `ui-keys.mjs` (real key presses, and whether arrows reach every button).

