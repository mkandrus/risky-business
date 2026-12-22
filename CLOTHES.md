# How the clothes work, and why

Written 22 December 2026, so the understanding survives a fresh start. Read it before touching any clothes.

Pictures: `shots/clothes-now.jpg` (old approach), `shots/clothes-panels.jpg` (new, in the game), `shots/clothes-clay.jpg` (new, arms up and knees bent), `shots/clothes-feet.jpg` (feet, with faults still showing).

## The short version
Twelve review rounds went into fixing symptoms on a shape that was wrong from the start. Research showed the shape was the problem. Cutting the clothes as **flat panels**, draping them properly, and wrapping that folded cloth round a simple live one changed more in an afternoon than eight rounds of fixes.

## What I read
| Source | How much I read |
|---|---|
| [Costumes of Soul](https://history.siggraph.org/wp-content/uploads/2022/06/2021-Talks-Kutt_Costumes-of-Soul.pdf), Pixar 2021 | All of it. The most useful |
| [Art-Directed Costumes at Pixar](https://history.siggraph.org/wp-content/uploads/2025/09/2018-SA_Courses_Kutt_Art-Directed-Costumes-at-Pixar-Design-Tailoring-and-Simulation-in-Production.pdf), 2018 course | The text of nearly every slide, nine slides as pictures |
| [Wrapped Clothing on Raya](https://media.disneyanimation.com/technology/publications/2021/wrapped-clothing-on-disneys-raya-and-the-last-dragon.pdf), Disney 2021 | All of it |
| Unreal's cloth docs | A subagent's summary only |
| Pattern drafting, Splatoon, Guilty Gear, streetwear fit | Search summaries only. Little on folds or fit |

macOS can read PDFs without installing anything: a small `osascript -l JavaScript` script using PDFKit pulls out the text or page pictures.

## What I learned, what it explained, what it led to

**1. Stiff cloth goes to tubes.** Pixar's default setup gave large stiff folds that smoothed into tubes at rest.
- *Explains:* reviewers kept saying "inflated", "padded hose", "moulded rubber". I kept adding stiffness, pins and smoothing to stop glitches, which made it worse.
- *Led to:* softer cloth, few pins, low resistance to squashing.

**2. Cut from flat panels.** Real clothes are flat pieces sewn together. Shapes modelled in 3D bring in curves cloth can't have, and one modelled close to the body gives no folds at all.
- *Explains:* my shirts were an inflated 3D shell whose resting lengths came from that shell, so it always wanted to be a balloon.
- *Led to:* front and back panels drafted in 2D, with thread lengths measured on the flat pattern.

**3. Bad fit makes folds.** Pixar made garments ill-fitting on purpose: tight armholes, extra-long sleeves and legs that bunch up.
- *Explains:* I adjusted until nothing wrinkled, then painted folds on in the shader.
- *Led to:* much more width than the body needs, gathered waists, legs that break on the shoe. The painted folds are gone.

**4. Two cloths, not one.** Simulate something simple; warp a detailed mesh to it.
- *Explains:* one mesh with 3 cm squares had to do both jobs, and can't hold a 2 cm fold.
- *Led to:* about 900 live points inside, about 15,000 folded points outside, wrapped on the graphics chip. Same cost as before.

**5. Big flat shapes first, folds second. No gap at armpit or crotch.**
- *Explains:* Teo's triangle. His shirt reached mid-thigh, flared to the hem and webbed at the armpit. It was a dress.
- *Led to:* boxy and short: wide chest, hem at the hip, seam dropped down the arm, slight taper, steeper sleeve.

**6. Hold clothes where people hold them.** Strong springs at the collar and waistband, freedom elsewhere.
- *Explains:* shoulders that rode up, cuffs that looked like rings.
- *Led to:* firm collar and waistband, light touch on the shoulders, the rest hangs.

**7. The start pose matters, and folds can be remembered.** Pixar draped for particular poses and kept "memory wrinkles". Unreal stores drapes for key poses.
- *Led to:* each garment is draped in two poses (arms down and up; legs straight and bent) and the game blends the folds by how high the arm is or how bent the knee is.

**8. The dummy matters.** Not from a paper: the dummy had no heel, so trousers had nothing to fall behind.
- *Led to:* a real shoe shape in the collision body.

## How it is built
1. `assets-src/tailor.mjs` cuts, sews and drapes. Sizes are in the `WEAR` table at the top, in metres. It drapes at 3 cm, then 1.5 cm, then 0.75 cm, and saves the coarse cloth plus each fine point's offset from it, per pose
2. `./tailor.sh` does all eight garments at once in about 15 seconds. `./tailor.sh --fit` also renders clay pictures. **Always look at the clay first**: it separates a bad pattern from a bad simulation
3. `game/js/refine.js`: the smooth surface and the collision body, shared by tailor and game
4. `game/js/cloth.js`: the live cloth. `WRAP` is the shader that carries the folded cloth. `skin` bends joints in an arc, `slack` deepens folds in loose cloth and flattens them in tight cloth, `press` holds folds down under the strap
5. `game/js/people.js`: prints, stitching, hem bands. Prints use flat pattern coordinates, so they can't smear

`assets-src/garments.py` is the old way. It still makes the bags and strips the old baked clothes; the tailor then replaces its shirts and trousers.

## Traps I fell into
- **Sagging.** This kind of cloth stretches under its own weight. Hems hung 8 cm low until each point was limited to 1 cm below where its bone puts it
- **Legs sharing cloth.** Wide legs overlap in the middle, so "left of centre" is not "left leg". Each point stores which leg it belongs to
- **A sitting drape pulls trousers off a running leg.** The bent pose is used for folds only, never to move the live trousers
- **Folds through themselves.** Tight folds at the armpit cut through once the arm moves. The tailor eases them open (`ease`)
- **Pushing things back in depth** to hide poke-through causes stranger faults. Fix the fit instead
- **Measure before guessing.** One measurement found trousers sitting 4 cm ahead of the ankle, after several wrong guesses

## Still wrong
- **Fixed: sock and shoe poking through.** The folds were not to blame: with folds off, it still happened. The shoe's high collar turns with the foot, but the collision body only had a shin there. Fix: a collar shape that follows the foot (`COLLAR` in `cloth.js`), 8 mm more padding, and letting the hem move 11 cm from the leg instead of 5.5. The hem now bunches over the shoe and shows some sneaker at the back
- **Beak and small hole at the raised knee** in the run (`shots/clothes-feet.jpg`, top right). Untested idea: a rounder knee in the collision body and smoother folds there
- Hems can look ragged on a lifted foot
- Teo's collar looked torn at the back with his arms up; changed since, not rechecked
- The guard in Rome wears new clothes nobody has looked at
- `garments.json` grew from 0.9 to 7.2 MB. Needs shrinking before the page is updated

## Ideas not tried
- A third drape with one arm forward, for throws; and a real running drape for trousers, with the shin swept back
- Uneven hems and cuffs, and puckered seams (both from Pixar)
- Friction between shirt and trousers, so a twist pulls diagonal folds
- Exaggerating folds on the silhouette only

## How I would approach what is left
Opinions, not findings. None of this is tested.

- **The hem curling up over the toe** (Juno's walk) looks like the standing drape, which pools on a flat shoe, being shown on a foot that is pointing. The folds are chosen by knee bend only. Fade out the pooling folds by foot pitch or foot height as well
- **Judge in motion, not in stills.** Almost every fault left happens between poses. Film the run at quarter speed around the feet and step through it
- **Check the pattern before the simulation.** If the clay picture looks wrong, change the `WEAR` table. If the clay is right and the game is wrong, change `cloth.js`. Mixing the two is how eight rounds were lost
- **Resist adding pins.** Every pin fixes one picture and stiffens every other one. If something slips, ask what would hold it in real life
- **Next big gain is probably design, not physics:** uneven hems, a cuffed or tucked trouser, a different cut per kid. The three still wear versions of the same outfit

## Open questions
- Should trouser length change per kid, so only one of them has cloth pooling on the shoe?
- How stylised should folds get? Pixar found sharp graphic folds looked good still and wrong in motion
