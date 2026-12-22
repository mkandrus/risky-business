# Playtest notes for agents
The game is a trick-shot game: hold Space (or click) to wind up, let go while the needle is in the green, the ball bounces off things, tap Space to catch. C calls a shot, G starts a dare run (3 misses), E talks / uses the ball machine, J opens the bag, Q spins, Shift jumps, F throws behind the back, X high/flat arc, WASD runs, arrows or mouse aim. Matches: walk to Juno or Teo and press E.

The browser pane is usually hidden, so real animation frames DO NOT run. Drive the clock yourself:
```js
await import('/autoplay.js');            // helpers below
await loaded();                          // the loading screen must go by itself. If this throws, that is a bug
document.querySelector('#go').click();   // leave the title screen
await demoBall({name:'Pickle',bond:32}); // gives you a ball (skip this to test the real first-time flow)
game.save.tut=1;                         // skip the tutorial (leave at 0 to test it)
run(1.5, i => { game.keys={KeyW:1} });   // advance 1.5 s of game time at 60 fps, optional callback per frame; return false to stop. Ends with a render, so take a screenshot after it
```
Helpers: `human({wobble:.05})` one throw+catch with real buttons from the current aim; `toss1({hits:['mural']})` then `fly(8)` solver-aimed called shot; `dareRun({max:8})`; `playMatch(9,[2])` after `game.startMatch([game.juno,game.teo]); run(3)`; `film({n:18,cols:6,w:213,h:200,dt:.05,cam:'front'|'side'|'back'|'face',kid:game.you|game.juno|game.teo,each:(i,j)=>{}})` draws a contact sheet over the page (screenshot it), `unfilm()` removes it; `jerk(60, workout())` counts joints that snap.
State: `window.game` (you, juno, teo, mode, match, run, call, save, cf, world, phys). `game.press({code:'KeyC'})`, `game.unpress({code:'Act'})`; 'Act' is Space/click. `await game.travel('valparaiso'|'bangkok'|'chapel')`; then `await loaded()`. For real key events dispatch KeyboardEvent on window.
Always call `run()` and screenshot in the same batch. In a long evaluation keep under ~40 s of wall time.
