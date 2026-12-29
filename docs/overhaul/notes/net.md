# Playing together: what is there, and what to connect

Two to six people (eight if the host picks it), each on their own computer, in the same town with real rollback. Title screen: **Play together**.

## Play at home today
1. On one computer: `node serve.mjs --lan`. It prints an address such as `http://192.168.1.20:5188`. Windows may ask whether Node may use the network: say yes for private networks.
2. Everybody opens that address. One person presses **Open a table** and says the four letters; the others type them in, or open the link shown under the code.
3. Host presses **Start**. Late comers can join any time. **Tab** shows who is here, the ping, and (host) another game.

"Invite somebody by message" does the same without the room codes: the host copies a text to a friend, the friend sends one back.

**Not in the same house: not yet.** Browsers hide the real address of a computer, so without a helper on the internet (STUN) two homes do not find each other. `localStorage['risky-stun'] = '["stun:some.server:3478"]'` on both computers adds one, and then the text invite works between most homes. The default is none, so nothing outside is contacted unless the owner chooses it. This has not been tried between two real homes. Some networks also need a relay (TURN), which we do not have.

## How it works
- Everybody runs the whole simulation. Only inputs travel, through the host. Missing inputs are guessed (movement goes on, presses do not repeat); when the truth differs we go back, replay and let the picture glide over in about 0.1 s
- **A friend's ball is never slid sideways.** It is drawn on its real path but a little late (`placeBall`, `relag`, `hurry` in `net/rollback.js`): a throw we hear of late leaves the hand now and flies somewhat fast for 0.35 s (`net.catchup`), at most at twice its speed (`net.rush`). It stays 4 to 6 ticks behind, as far as we know what its thrower pressed, because a slam or a curve cannot be guessed (`net.news` 0 turns that off). A ball that comes within our reach catches up with this very moment first. Sounds and sparks of friends wait for their ball
- The host never waits. An input that is too late is replaced by the guess, for its sender too. One bad connection troubles its owner only
- Your own buttons wait 2 ticks, up to 7 on slow connections: enough to reach the host in time, and more if the host reports it had to decide for you. Nobody plays more than 12 ticks ahead of the truth: the clock slows first, and stops at 15
- **The rules run on every computer**, on confirmed ticks (`net/rules.js`), instead of the host announcing results. They are part of the state that is compared and sent, so letters cannot disagree, nothing arrives late, and they survive the host leaving
- Every half second the states are compared. If one differs, the first differing number is logged and the host's state is sent
- If the host leaves, the next person takes over with what everybody knows. Every guest keeps a spare connection to that person for this
- Joining compares a fingerprint of the place, the tuning and 1.5 s of play worked out on the spot (`net/digest.js`). The host's simulation tuning is everybody's while playing

## Exports
| File | |
|---|---|
| `net/lobby.js` | `lobby()` → the `Lobby`: `open() close() state() act.* draw(state, act)`. In a room it hands over to the select screen (`ui/table.js`); `draw` is the door and the room's settings. `state` is plain data; escape its words |
| `net/online.js` | `Online`: people and events in the game. `game.net` is this while playing, otherwise empty |
| `net/room.js` | `Room`: seats, ready, start, deal, leave, coming back, a new host |
| `net/rollback.js` | `OnlineSession`: same face as `LocalSession` |
| `net/rules.js` | `Rules`: free, catch, horse |
| `net/party.js` | `Party`: adventure with friends. `F.party` (`net/friends.js`) while there is one. Not a `game.net`: everybody goes on playing alone, with company |
| `net/ghost.js` | how a friend moves, in a few bytes, and `Trail`, which draws it evenly |
| `net/duel.js` | `Duels`: asking somebody to play, and the match inside an adventure room |
| `net/transport.js` | `RtcLink BadNet worsen Mail toInvite fromInvite iceServers` |
| `net/wire.js snap.js clean.js digest.js` | bytes, saved states, checking everything that comes in, the fingerprint |
| `sim/share.js` | catching each other's balls (tuning group `share`) |
| `net/cast.js` | who can be played: `use(CAST)`, once when the game starts, before a table is opened. `heightOf(person)`: their height in metres, for everybody who needs it |
| `rooms.mjs` | the room codes, used by `serve.mjs` |

`COLORS` in `net/online.js` gives every seat its colour (also `seat.color` in the lobby's `state()`). Names float above the heads of others: `Online.names()`, styled by `.tags b` in `net/lobby.css`.

Tuning groups: `net` (delay, prediction, smoothing), `badnet` (a bad connection on purpose, live: for the gym), `share`.

## Characters (PLAYERS.md)
- Only the id travels. Stats, move and height come from each computer's own `cast/` files and are part of the fingerprint at joining: other numbers, no entry
- **Height has one home: `look.body.height` in metres** in `cast/<id>.js`. Read it through `heightOf()` in `net/cast.js`, never directly. It decides where the ball leaves the hand (`p.tall`). One centimetre of difference keeps somebody out
- `lobby.act.pick(id)` for every character somebody looks at: everybody sees it at once (`state().seats[].pick`). "Ready" locks it in. The choice is kept in `save.who`, the same as for playing alone. Two people may take the same one
- **Whoever you pick is who plays, everywhere.** `game.js` calls `use(CAST)` when it loads, and `Kid` calls `become()` when somebody joins and in `be(who)`. So a new town, the select screen and the people in the street all go through one place. Never set `kid.who` by hand
- `game.youAre(person, playing)` (`players.js`): you are this person now, and nobody who is playing also stands in the street. Without arguments: whoever `save.who` says. Leaving the lobby and the end of an online game call it, because picks change in there
- **Several people on one computer** each have a character (`save.people[i].who`, a button in the list of players), and fill their own meter. The first one is you, the others get somebody else until they choose
- How many people there are is written nowhere in `net/`. A move the simulation does not know gives no move at all, silently: `net.test.mjs` fails if anybody in the cast has one
- In the simulation a pick is a command with a tick, like a new ball: `setPlayer()` runs on the same tick everywhere. Changing while playing is fine and empties the meter. In a match for letters it waits for the next game
- The signature button and the meter need nothing of their own: the button is one of the 16 bits of an input, the meter is in the state
- **body**: `NetKid.embody(seat)` in `online.js` makes the actor; `seat.pick` is the id. **ui**: nothing arrives that is not in the cast, but names of people still have to be escaped
- **motion, throwfx**: `sigthrow`, `sig`, `sigend` and `sigturn` of friends arrive in `Online.happened()`, held back until their ball is drawn doing it, and go on to `tfx.begin()`. What is taken back goes to `tfx.undo()`

### The select screen in the lobby
- `S.set({ others: state().seats.filter((p) => !p.me && p.here).map((p) => ({ name: p.name, who: p.pick, ready: p.ready })) })` in `lobby.draw`, which is called at every change
- `onLook: (p) => act.pick(p.id)`. It writes `save.who` at once. So keep the old id, and on Back without a pick call `act.pick(old)`
- Ready does not lock the character: a later `act.pick` still counts. Whoever draws the screen stops picking after Ready
- The host closes the line to anybody who sends more than 80 messages a second. A held arrow key (about 30) is fine
- Codes are four letters, A to Z, no digits (five from an older server still work)
- Do not call `game.you.be()` in the lobby. `act.close()` and the end of a game see to it (`youAre`)
- Open the select screen only while `state().phase` is not `play`: in an online game `game.you` is a friend-shaped person (`NetKid`) without `be()`

## Signature moves
- **Changing places is a cut.** An event with `px py pz` (where they were) says that body and ball were put somewhere else; `respawn` says it for the body alone (`jumpOf` in `session.js`). Any new move that does so must send them too. `OnlineSession.leap()` then forgets every correction still fading and lets the ball stop lagging, so that both are gone and both are there in the same picture
- `session.view(slot).leaps`, online and offline, goes up with every such jump. Anything that remembers the last place (feet, cloth, ribbons, the camera) starts afresh when it changes. The feet and the ball's ribbon already do. **motion: do the same in the new actor** (`show1` in `game.js` sets `a.init = 0`)
- Zip pulls the body fast but on a real path. Heard of late, a friend catches up within 0.1 s, up to a few metres. Not a jump, so it glides
- Where you point is sent while you wind up, and while a move waits or flies. Eight moves never ask for it and are left out (`BLIND` in `rollback.js`). A new move gets the aim without anybody doing anything. If it never asks, add it there: it saves corrections
- `loop.js` used the aim from before the throw for the whole flight. It now asks again while a move waits or runs. This was wrong offline too

## CONTRACT CHANGES, loudly
- `session.on(f)`: **sounds and sparks go by `e.first`**, not by the second argument. Online the same event comes twice, first guessed, then confirmed, with the same `e.key`. The key is `slot:type:tick` of the first sighting, with `#2` for a second one in the same tick; the tick may move by up to 5
- New events: `{ type: 'undo', key, of }` when a guessed event never happened (`cancel` was taken: it means a cancelled wind-up), `{ type: 'rule', what, slot }` from the rules, `steal` when somebody catches another person's ball
- `session.view(slot)` also has `yaw`. Online also `mode` and `own` of the ball and `at`, the tick it is drawn at. **Draw friends' balls by `view().mode`, not by `sim.balls[].mode`**
- `sim.names` is an object, and `sim.surfId()` a hash of the name. It used to count surfaces in the order they were first hit, which differs between computers
- `sim/throw.js`: `throw.arm` 0.1 s, `throw.armBack` 0.117 s; new `swingOf(back)` and `leaveHand(p, yaw, back)`. `loop.js`: `aimHand()` uses it
- `state.js`: players have `grab share`, balls have `own` (0, or 1 + the slot of the owner)

## Lines touched in shared files
- `sim/sim.js`: `names`, `surfId`, `also` (a hook before the throw), `sinks`, `leave` clears the seat. `sim/input.js`: no minus zero
- `session.js`: `e.first`, `e.key`, `v.yaw`. `world.js`: two moving things use `sim/dmath.js`
- `game.js`: `stepBall press frame` ask `this.net`; `charge pw turned` read `this.me`; the body uses `v.yaw`. `loop.js`: first line of `act()`. `hud.js`: first line of `journal()`, and the hints. `after()` in `game.js` asks for the names. `main.js`: the button, and `?table=CODE`

## The integrator must
- run `node assets-src/net.test.mjs` after every merge that touches the simulation. It is the alarm for anything that makes two computers disagree
- **mover**: online, only `inputOf(game.me)` is asked. New keys that change the simulation must travel in the input's 14 bytes. Anything in `press()` that touches the simulation directly does nothing online
- **ball**: every bot in `net.test.mjs` plays with another special ball and does parkour; the test fails if any kind of parkour never happened. Anything new in the simulation has to live in `state.js`, or it is lost when going back
- **throwfx**: events of other people arrive in `Online.happened()`, not in `Game.happened()`. `tfx.begin()` is called there. The big show of a throw and of a catch (`tfx.thrown`, `caughtBy`) is still only for your own. Catching a friend's ball is `steal` and has no grade
- **throwfx**: the aiming line must start at `leaveHand()`, or it lies at a run
- **motion, body**: `online.js` makes `new Actor(game.crew[id], id)`. Change that line for the new actor. `seat.look` is any small JSON (2000 characters, 6 deep)
- **gacha**: `drawable()` in `online.js` falls back to a plain ball for looks it does not know. Pass `specOf()` through `Lobby.me()`
- **editor**: do not call `keep()` while `game.net` is set, or the host's numbers are saved as yours
- **light**: `render.js` lowers its resolution right after drawing, and that wipes the picture: one black frame on slow computers, with or without other people. Change the size before drawing instead. I left it alone
- **map**: `cf.start` needs room for eight. Six more places are made next to the first ones

## What a real server would replace
`rooms.mjs` would become a public address with the same six requests. The host's part (`OnlineSession` with `host: true`, `Room` with `host: true`) needs no page and already runs in Node in the tests, so it can move to a server as it is, which also ends "the host has no ping" and cheating by the host.

## Tests
- All twelve moves over five kinds of network: 531 moves, 230,945 states compared, 0 different (23 December). `JOBS=1` in front of any of these runs one process at a time
- `node assets-src/net.test.mjs`: 2, 4 and 8 people at 0 to 200 ms and 0 to 10% loss, coming and going, matches, rubbish on the wire. Three minutes to twelve, depending on how busy the machine is. `net.test.mjs 4,120,2` runs one table
- `net.test.mjs each`: every move until it was done at least three times by two people at 120 ms, one minute. Part of the full run, so that no move is left to luck. Moves are taken from `SIGS`: a new one is in it by itself. The test players time their volley (press when the ball will be near once the press counts); a move that needs aim or timing of its own may need a line in `Bot.input` (`net-table.mjs`)
- `net.test.mjs moves` (20 minutes, `JOBS=2` for two at a time) or `moves,swap`: four people who all have that move, on five networks up to 200 ms, 80 ms jitter and 10% loss. Every confirmed tick of everybody is compared, not two a second. Also: the move goes where they point now
- `net.test.mjs swap`: what others see when somebody changes places. Without `leap()` it fails. After a short jump the ball flies back through where it just was, so a picture that lies on both ways is not judged
- `tools/scenes/net.mjs`: two windows of the real game, connected by WebRTC, throw and catch. `tools/scenes/net-who.mjs`: presses the real select screen and the real list of players, and compares the simulation with that person's file. `tools/scenes/net-links.mjs`: the text invite, and three people whose host disappears. `tools/scenes/net-throw.mjs`: a friend's hard throw at 200 ms, frame by frame, as the slower side sees it. With `SWAP=1` the thrower changes places with the ball

- `node assets-src/server.test.mjs`: the server with a made-up game on 127.0.0.1. Private places under 18 spellings, the invite, the relay (wrong key, somebody else's id, a forged number, a flood), guessing codes
- `tools/scenes/net-rooms.mjs`: two windows, the second cannot connect directly and plays through the server; two people at the first computer

## Why the ball leaves the hand 6 ticks after letting go
A throw that is heard of before the ball leaves the hand needs no correction at all. So the arm swing (`throw.arm`) went from 4 ticks to 6 (7 behind the back), online and offline alike. Share of throws heard of in time (`net.test.mjs throws,peers,ping,loss,seconds`):

| | ping | 4 ticks | 6 ticks | 8 ticks |
|---|---|---|---|---|
| to or from the host | 120 | 88 to 100% | 94 to 100% | 96 to 100% |
| | 200 | 35 to 60% | 73 to 93% | 92 to 100% |
| from guest to guest | 120 | 0 to 3% | 24 to 56% | 89 to 100% |
| | 200 | 0 to 3% | 2 to 17% | 70 to 92% |

**Aim and preview from `leaveHand()`, not `handOf()`** (`sim/throw.js`): by the time the ball leaves, a runner's hand is 30 cm further, in a jump or slide 70 to 80. The green on the meter used the hand of that moment and was wrong for it, also with 4 ticks. `node assets-src/leave.test.mjs` compares guess and throw. Animations: ask `swingOf(back)`.

## Lending in a match for letters
Decided by the user: whoever copies a shot gets the setter's move and trick for that turn, nothing else. Everybody keeps their own numbers, online also when several people share a computer. No search, no waiting.
- `rules.js` notes `useOf(p, b)` (`sim/loan.js`, ball's) when the set ball leaves the hand. When it is somebody's turn to copy, everybody's rules ask for `lend` in the same tick; it happens `LAG` ticks later, like everything the rules ask for. Throws before that do not count
- The turn begins at once. It lasts 45 s, or 65 s if the shot needs something that drives (`rides`)
- The loan is in the state: whoever comes back has it, a change of host changes nothing, and a throw from the wrong place gives the lent move back (`refill`)
- A new game that starts while a loan or a change of body is still on its way puts that person right just after it arrives
- `net.test.mjs lend`, `tools/scenes/net-lend.mjs`

## Somebody made in the game
Their `pick` is `me:` and the JSON of what they are made of (`carry()` in `net/cast.js`, about 400 characters). So every command, every state and the list of seats carry the whole person, and nobody has to register anything. `known()` cleans one from a stranger with `cast/mine.js` (known pieces, 36 points), `find()` gives the entry. In the save and in `state.here` it is just `me`. Escape such an id before it goes into a page: it contains a name somebody typed

## Finding each other (27 December, from Lil Rippers)
Newer than the parts below about `dial`, `detour` and "Trystero stays out". `hasRooms()` in `net/transport.js` takes the first of these that is there:
| | when | code | carries games too |
|---|---|---|---|
| `own` | the page's own `serve.mjs` says `near: true`: `--lan`, `--living`, sharing is on, or the page was not opened on that computer | 4 | yes |
| `away` | `online.mjs` runs somewhere. Its address is in `online.json` on the branch `online` | 5 | yes |
| `relays` | neither. `net/meet.js`: Trystero, version pinned, from a CDN as three.js is. Only loaded then | 5 | no |

- Nothing outside is asked before somebody opens the page Online. `localStorage['risky-online'] = 'off'` never asks anybody outside. `http://127.0.0.1:<port>` there means an `online.mjs --local` on this computer, for tests. `NET=here` makes `serve.mjs` keep rooms to itself; `tools/look.mjs` sets it
- `net/way.js`: one Link with up to two paths. Straight gets 2.5 s for itself. Sure messages are numbered, so nothing is lost or doubled at a change. `net/wires.js`: all the ways of one room, the letterbox and the line to the server
- The shared world (`lobby.world()`, `room.shared`): one per `version()` (`version.mjs`, written into the page as `<meta name="rules">`). Always free play in a public place, nobody waits for "Start", nobody can end it for the others. In the address it is `?room=WORLD`
- The list of open worlds: `worlds(on)` in `net/transport.js` asks the server (`/net/list`, every 3 s while the list is open) and listens at one table at the relays (`worlds` in `net/meet.js`). Hosts say who, where and how many with `mail.about()`. Strangers write this, so `Lobby.cleaned` checks all of it. `lobby.enter(w)` goes there. A full world is passed over by Join server
- The next in line gets the key to the letterbox (`mail` message, `Room.handOn`), so code and world go on when the host leaves. Guests reach each other through the server too (`seat` in the list of people)
- `online.mjs` hands out no files and writes nothing about players. Pages on localhost, on home networks and on mkandrus.github.io may ask

## Rooms, links and the way through the server
Merged from the other half of the team (origin/main 48c3509) and ours. Their `net.js` and `online.js` stay out: ours play in real time. Trystero stays out too: no code from other sites while playing.
- **`serve.mjs`** is both servers in one. "This computer" (`here()`) means: the connection comes from here, the address asked for is localhost, and nothing says it was forwarded. Private places (`game/local/`) open for this computer and for people with the key, exactly as in theirs; everybody else gets an empty list. `share.json`, which holds the key, is never served. Their server lets `/local::$INDEX_ALLOCATION/..` through on Windows without a key: **origin/main needs that fix as well**
- **The link** is `?room=CODE&key=KEY` (`lobby.linkTo`, `state.link`, `act.copy()`); `?table=` still works. `main.js` takes the key out of the address at once, a cookie keeps it. `reach` says how far the link goes: `here`, `home` or `away`. `away` only means that sharing is switched on, not that it was tried from outside
- **Codes** have four letters. 10 wrong ones a minute from one address, 40 from everybody together; then whoever has been wrong once waits, and somebody with the right code still gets in
- **`relay.mjs`** passes the game on when two networks allow no direct connection. The first message must be code, id and the seat's own key (`rooms.seat`), and the server itself writes the sender's number on everything, so nobody takes or speaks for somebody else's place. Guests reach only the host. Limits on size, amount and connections. The lobby tries the direct way for 12 s first, then `Relay` in `net/relay.js`, a Link like the others. All traffic of the match passes through the host's server then
- `share.mjs` is theirs, unchanged. It sends people to port 5218, where the owner's game runs, not to 5188. Nobody here has started it

## Several people at one computer
- One seat, one body, one connection. `rules.s.n` lists people: `{ slot, person, letters, pick, spec, meter }`, person 0 is who opened the game. Order: the first person of every computer, then the second ones, and so on
- When the turn goes to somebody else at the same computer, the rules ask for `as`: the body becomes their character with their ball and the meter they left with, `LAG` ticks later. Throws before that do not count (`s.since`), and the host sends no loan before that
- `room.player(slot)` is who has the body now: name, character, ball. `state.here`, `act.person(i, o)`, `act.add()`, `act.drop(i)`, `state.canAdd` for the screen. Up to four at a computer, and nobody is added beyond eight altogether. Kept in the save as `netHere`
- Only in a match for letters. Playing freely, person 0 has the body. During a match nobody comes or goes: changes wait for the next one
- Fixed on the way: after a change of host, the new host did not know the numbers of the others' balls and dealt everybody an ordinary one. Guests now tell them again

## Weak spots
- Fixed on 23 December: whoever dropped out and came back stood still two seconds out of three (their packets were taken for old ones), and a page that froze for more than 4 seconds blamed the host, so both ended up hosting alone (`Room.excuse()`)
- Fixed on 24 December: R called the ball back while a move was in flight online, so a move could not be started later than half a second after the throw. A throw from before your turn no longer counts as your try. Whoever comes back in the middle of a match sees the X and whose turn it is
- **A friend's ball that passes within your reach is a guess.** If they catch it or use its trick just then, it can be up to 1.6 m off for a few frames. Everywhere else it is on its real path (99% of frames within 8 cm). A throw let go right beside you can be drawn up to 18 ticks late
- People are corrected too: usually 1 to 3 cm, one time in twenty 5 to 33 cm at 120 ms and more. That glides
- At 200 ms your own buttons take 7 ticks (0.12 s). That is felt
- Going back 12 ticks, with ball and parkour, on a machine that was never quiet: 4 people 1.3 ms at best, 2 to 3 typically (goal: 3). **8 people 2.9 to 4.3 at best, 6 to 10 typically**: a slow computer may drop a frame, so a table takes six unless the host picks eight (`SIZES` in `net/room.js`). More than half of it (54%) is `near()` in `physics.js`, 25 calls for each person each tick, 14 of them the ground probes of `stand()` in `mover.js`
- Chrome, Edge, Firefox and Safari have only been compared by the fingerprint at joining, and only Chrome has been tried
- The host sees everything first and could cheat. A bad host makes it bad for everybody
- After a host vanishes without a word, the others wait about 5 seconds
- Balls lost to the sea come back online. Risking a ball for real against friends is still to be designed
- Tapes, dares, luck and scouts are off while playing together
