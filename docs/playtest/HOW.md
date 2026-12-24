# How the playtest works

You play Risky Business, a 3D browser game about bouncy balls from 25-cent machines, in words. The real game runs; `assets-src/diary.js` presses its buttons and tells you what it says.

1. Make your own browser tab: `mcp__Claude_Browser__tabs_create`, then `navigate` that tab to `http://127.0.0.1:5194/`. Pass your `tabId` in **every** browser call. Never touch another tab, never use the server on another port.
2. In your tab, with `javascript_tool`: `const { play } = await import('/diary.js'); JSON.stringify(await play.start())`. Afterwards `play` is a global. `play.help()` lists what you can do. Return `JSON.stringify(...)`, and keep one call under about 25 seconds of real time (6 to 8 throws, or 60 seconds of bouncing).
3. `computer` with `action: "screenshot"`, `scale: 0.5` shows your screen. Take two or three in all, for a passport, a new ball, or a moment that matters to you.
4. Play as your person would. Choose where to stand, what to risk, how hard to mash, which ball to keep. Decide after reading what the game told you, not from a script. Play 30 to 60 game minutes (`minutesPlayed`), more than one ball if your person would, at least two towns.
5. Some things take long. After you have honestly played for a while you may jump ahead ONCE to see late stages: set your ball's `bond` and `story.risk` in `game.save.balls` and say so in your report. A deed dream can be marked done with `dreamed = true`.
6. Don't read the source or the plans before you have played: a player can't. Afterwards you may read `RELATIONSHIPS.md`.
7. Bugs: note them, don't fix them. Edit nothing but your own report. Commit nothing.

What is thin because of the tool, not the game: you don't feel the timing in your own hands, walls and kerbs trip the walker, and catches are partly luck (`skill`).

## Your report: docs/playtest/<your name>.md, at most 500 words
- **Who I am**, in one line
- **What happened**: the story of your balls, with the moments that made you feel something, or should have and didn't. Quote what the game said
- **When did I start to care?** Which minute, which event, or never
- **What felt rewarding / what fell flat**, each with the moment it happened
- **Three ideas** for how relationships could grow, from what your person wants
- **Bugs**
Say plainly what you did and what you only imagine. Numbers from your own session.
