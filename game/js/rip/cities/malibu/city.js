// Zuma Beach in Malibu. (R, app) => place, see WORLD.md and docs/notes/cities.md.
import { city } from '../kit/place.js';
import { CITY } from './map.js';
import { SIGNS } from './signs.js';
import { life } from './life.js';
import { beach } from './sea.js';
/** the graphics driver needs a second or more for the program that paints the sea. It works on it beside us while everything else is being built, and
 *  you arrive when both are done: the first picture must not stand still */
const ahead = (R, mesh) => {
  R.r.setRenderTarget(R.rt);
  const p = R.r.compileAsync(mesh, R.cam, R.scene).catch(() => {});
  R.r.setRenderTarget(null);
  return Promise.race([p, new Promise((r) => setTimeout(r, 6000))]);
};
export default async (R, app) => {
  const sea = beach(),
    paints = ahead(R, sea.mesh),
    place = await city(CITY, { signs: SIGNS, life: (L) => life(L, sea) })(R, app);
  await paints;
  // what stands far off is painted with its shade, it need not be drawn a second time for the shadows
  for (const m of place.group.children) if (m.name.endsWith('|far')) m.castShadow = false;
  return place;
};
