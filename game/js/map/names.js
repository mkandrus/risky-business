// Which shapes have no name? Everything a ball can touch needs an entry in phys.surf: a label, a material, and whether it can be called.
// Used by the tests, in node (map.test.mjs) and in the browser (tools/scenes/surfaces.mjs).
import { MATS } from '../physics.js';
/** place: its lists of shapes. phys: made from it, with everything that moves added. Gives back one line for each thing that is missing */
export function nameless(place, phys) {
  const no = new Map(),
    say = (t) => no.set(t, (no.get(t) || 0) + 1),
    look = (c, where) => {
      const e = phys.surf[c.s];
      if (!e) return say(`${c.s} (${where}): no entry`);
      if (!e.label) say(`${c.s}: no label`);
      if (typeof e.call !== 'boolean') say(`${c.s}: callable or not?`);
      if (!MATS[phys.skins[c.s]] && !MATS[e.mat]) say(`${c.s}: no material`);
      if (c.p && !phys.surf[c.p]?.label) say(`${c.p}, a part of ${c.s} (${where}): no entry`);
    };
  for (const c of [...place.col, ...(place.more || [])]) look(c, 'stands still');
  for (const m of phys.movers) for (const c of m.col) look(c, 'moves: ' + m.id);
  return [...no].map(([t, n]) => (n > 1 ? `${t} (${n} times)` : t));
}
