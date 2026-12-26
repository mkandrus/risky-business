# Risky Business: guide for AI helpers

A 3D browser game: HORSE with bouncy balls from 25-cent machines. A family project. `README.md` says how it plays and where files are.

Read when needed, not up front:
- `HANDOFF.md`: where each piece stands, the roadmap, open questions
- `docs/levels/README.md`: before making or changing any place. The notes on each town are next to it
- `TRANSIT.md`: before working on travel, buses or trains
- `game/js/modes.js`: before adding a rule that isn't the same in every way to play
- `TINY.md`: the next place, a sketch
- `PERUGIA.md`: before working on Perugia
- `RELATIONSHIPS.md`: before touching attachment, risk, dreams or the scrotum (the bag)
- `docs/WRITING.md`: before writing or changing anything the game says about a ball and you
- `CLOTHES.md`: before touching cloth, garments or the character bodies
- `MOVEMENT.md`: before touching how people move
- `assets-src/PLAYTEST.md`: driving the game from the console

## The spirit
- You acquire a ball, get attached, then risk it. Judge a new feature by whether it adds attachment or risk
- Look: the Skate games meet Japanese streetwear. Cute and silly, never actually hard
- The player does it themselves. Anything that plays for them is a setting, off by default

## Gotchas
- Before you commit code in `game/js`, format it: `npx --yes prettier@3.4.2 --write game/js/*.js`. It keeps lines short so branches merge cleanly. Load the game after every edit too: `node --check` misses a lot
- No build step. `node serve.mjs`, then open port 5188. Test on `127.0.0.1:5188`, not `localhost:5188`: the owner's saved game may live there
- Tests: `physics.test.mjs`, `shots.test.mjs` and `solid.test.mjs` in `assets-src/`, run with `node`. The last one fails if anything you can see lets a ball through: every surface must be bounceable. `node assets-src/call.test.mjs` is its other half: everything you can see must also be something you can call. Run both for every new or changed place
- In-game checks, from the browser console: `const m = await import('/review-boot.js'); await m.go('valparaiso', [])` loads the game ready to play (saving is off); `m.scoutTest(3)` then `window.scoutLog` tests the scouts; `await feet()` saves pictures of feet and hems to `previews/review/`
- Look at pictures of your own visual work before calling it done
- Rebuilding places or characters needs Blender and `sources/`, which isn't in git. The game itself doesn't
- Generated, so never edit by hand: `game/data/*.json`, `game/data/lm_*.jpg`

## Working rules
- **One folder per helper.** The main folder (`Risky Business`) always stays on `main` and is for playing: never edit, commit or switch branches there. Gemini works in `Risky Business - Gemini`, Claude in `.claude/worktrees/`. Two helpers never share a folder
- Start every job from the newest finished work: `git merge main` first. Small commits. When done: tests, `HANDOFF.md`, commit, stop. Claude merges the branches, or whoever the owner asks
- Ports: 5218 is the owner's game, from the main folder. Gemini uses 5190 (`PORT=5190 node serve.mjs`)
- The snow house (`game/snowhouse/`) is public, the owner decided that on 24 December. Its photos, address and build script stay in `private/`
- **Private things** (`game/local/`, `private/`) are never committed, and never put on a website or a public server. `serve.mjs` gives them only to this computer and to people with the key from `share.mjs`: keep that check
- `.github/workflows/pages.yml` runs only by hand. Don't make it run by itself, and don't switch GitHub Pages on: that is the owner's decision
- Ask before pushing, deploying or changing who can see something. Work on a branch
- `Inspo/` holds family photos. Never commit it
- No Google Street View for building maps: its terms don't allow it. Use OpenStreetMap and openly licensed photos
- If an independent reviewer rejects something, research how others solved it before trying again
- When you stop, update `HANDOFF.md`: what's done, what's checked, what's next
