# Eyes that belong to one person

The eyes and brows are flat shapes in `game/js/body/face.js`: `EYES`, `BROWS`, and a few numbers per person in `look.face`.

## What makes an eye somebody's
From people who draw characters and caricatures for a living (sources below), in our words:
- **It is not an almond.** Four points say nearly everything: inner corner, highest point of the upper lid, outer corner, lowest point of the lower lid. The highest point is rarely in the middle, and the two lids are never mirror images. So our lid now has a place where it peaks (`peak`) and a depth (`bow`)
- **The line between the corners** is up, level or down (`turn`). It is the quickest likeness there is: up reads lively and sharp, down reads soft and kind. A little is enough
- **A smile is made by the lower lid.** The cheek pushes it up into an arch (`up`, `arch`). If only the upper lid comes down, the same eye turns sleepy or sly
- **How much of the dark the lid covers** is a trait and a mood at once. The lid just touching it is calm. A straight edge through the middle is bored
- **The brow is the other half.** Distance to the eye, thickness, and where it bends (`peak` in `BROWS`). Low and slanting in is a scowl even over a laughing mouth
- **Eyes only mean something against the rest of the face**: a small eye in a broad face says more than the same eye alone. Hence `eyeSize` and `gap`
- **Round is young and open, long is calm.** A heavy line at the outer corner makes the eye look wider set
- **Leave out, then look small.** At 60 pixels only the dark shape, its tilt, the brow and the gap are left. A trait that needs a thin line to be seen is not worth drawing

## What we keep away from
- Lines under the eye and fans of lines beside it. They come with a real smile, but drawn they say old or tired, and small they read as a second eye. The arch of the lower lid says the same thing kindly
- A pale flat iris without anything dark in it looks empty. Light eyes are either a deep blue or green that still counts as dark, or get `pupil`: a dark middle hanging from the lid with the colour left below it. Only for people whose light eyes are the first thing you notice
- White above the dark, except in `wow`

## The numbers
`EYES`, from `upswept` on: `peak`, `bow`, `turn`, `up` (lower lid raised a little), `arch` (lower lid a bow of its own in a smile), `fan` (two short lashes). With `bow` the lid already falls at the corners, so these want a higher `lid` in `look.face`, about 1.15 to 1.3. Kinds without `bow` are drawn exactly as before.
In `look.face`: `pupil` (0.5 to 0.6 of the iris), `mild` (0 to 1: how much of a scowl or a smirk is left out).
Check every mood, from below, blinking, and at 60 pixels: `node tools/body/view.js out.png face p17`, `heads`, `cast`.

## Read
- Tom Richmond, How to Draw Caricatures: Eyes. https://www.tomrichmond.com/2008/06/30/how-to-draw-caricatures-eyes/ (the four points, lid peaks, the angle, eyes against the face)
- Clip Studio Tips 6622, 6582 and 6552. https://tips.clip-studio.com/en-us/articles/6622 (up and down turned, hooded, round; brows; lower lid and cheer)
- Envato Tuts+, How to Draw Cartoon Eyes. https://design.tutsplus.com/tutorials/how-to-draw-cartoon-eyes--cms-31861 (what may be left out)
- On real smiles, only skimmed in a search: https://www.frontiersin.org/articles/10.3389/fpsyg.2020.612654/full (the muscle round the eye lifts the cheek)
- Small sizes, ageing lines and empty irises: nothing good found, that is from our own sheets
