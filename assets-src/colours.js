// Writes down the average colour of every photograph in game/data/textures.json, so the game need not fetch them (13 MB). Run again after
// assets-src/bundle.py. With the game open (node serve.mjs), in the browser console:
//   await (await import('/colours.js')).write()
// then move previews/review/colours.jpg (it is JSON, whatever its name) to game/data/colours.json
import { average } from '/js/paint.js';

export async function write() {
  const out = {};
  for (const t of await (await fetch('/data/textures.json')).json()) {
    if (!/_c\.jpg$/.test(t.name)) continue;
    const i = new Image();
    i.src = 'data:image/jpeg;base64,' + t.jpg;
    await i.decode();
    out[t.name] = average(i);
  }
  await fetch('/shot/colours', { method: 'POST', body: JSON.stringify(out) });
  return Object.keys(out).length;
}
