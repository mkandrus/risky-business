# Risky Business: guide for AI helpers

A 3D browser game: HORSE with bouncy balls from 25-cent machines. A family project. `README.md` says how it plays and where files are.

Read when needed, not up front:
- `HANDOFF.md`: where each piece stands, the roadmap, open questions
- `PERUGIA.md`: before working on Perugia
- `CLOTHES.md`: before touching cloth, garments or the character bodies
- `assets-src/PLAYTEST.md`: driving the game from the console

## The spirit
- You acquire a ball, get attached, then risk it. Judge a new feature by whether it adds attachment or risk
- Look: the Skate games meet Japanese streetwear. Cute and silly, never actually hard
- The player does it themselves. Anything that plays for them is a setting, off by default

## Gotchas
- `game/js` is formatted with Prettier: run `npx --yes prettier@3.4.2 --write <file>` on what you change, so merges stay small. Not yet `physics.js` and `world.js` (see `.prettierignore`): their lines are very long, so never add a `//` comment inside one, it switches off the rest of the line. Use `/* */`. `node --check` won't catch this, so load the game after every edit
- No build step. `node serve.mjs`, then open port 5188. Test on `127.0.0.1:5188`, not `localhost:5188`: the owner's saved game may live there
- Tests: `node assets-src/physics.test.mjs` and `node assets-src/shots.test.mjs`
- In-game checks, from the browser console: `const m = await import('/review-boot.js'); await m.go('valparaiso', [])` loads the game ready to play (saving is off); `m.scoutTest(3)` then `window.scoutLog` tests the scouts; `await feet()` saves pictures of feet and hems to `previews/review/`
- Look at pictures of your own visual work before calling it done
- Rebuilding places or characters needs Blender and `sources/`, which isn't in git. The game itself doesn't
- Generated, so never edit by hand: `game/data/*.json`, `game/data/lm_*.jpg`

## Working rules
- Ask before pushing, deploying or changing who can see something. Work on a branch
- `Inspo/` holds family photos. Never commit it
- No Google Street View for building maps: its terms don't allow it. Use OpenStreetMap and openly licensed photos
- If an independent reviewer rejects something, research how others solved it before trying again
- When you stop, update `HANDOFF.md`: what's done, what's checked, what's next
