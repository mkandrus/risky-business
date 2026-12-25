// CITY -> the document of the map kit. Pure, runs in node: place.js and check.js both start here.
import { KIT } from '../../../map/kit.js';
import { PIECES, piece } from './build.js';
Object.assign(KIT, PIECES);
/** what everything is called, and what it sounds and feels like underfoot. A city adds its own in CITY.surf */
export const SURF = {
  ground: { label: 'the ground', mat: 'pave', call: false },
  misc: { label: 'something', mat: 'wood', call: false },
  house: { label: 'a house', mat: 'plaster', call: false },
  roof: { label: 'the roof', mat: 'stone', call: false },
  tiles: { label: 'the roof', mat: 'tiles', call: false },
  deck: { label: 'the boards', mat: 'planks', call: false },
  door: { label: 'a door', mat: 'wood', call: false },
  wood: { label: 'wood', mat: 'wood', call: false },
  stone: { label: 'stone', mat: 'stone', call: false },
  metal: { label: 'metal', mat: 'metal', call: false },
  cloth: { label: 'cloth', mat: 'cloth', call: false },
  plant: { label: 'leaves', mat: 'cloth', call: false },
  // the engine lets people through this one: leaves overhead must not stop whoever jumps. piece(.., { surf: 'wire' }) for a tree
  wire: { label: 'leaves', mat: 'cloth', call: false },
  palm: { label: 'the tree', mat: 'wood', call: false },
};
/** the body of the public bowl. Life draws it */
export const BODY = { r: 1.22, h: 0.4 };
export const docOf = (C) => ({
  id: C.id,
  surf: { ...SURF, ...C.surf },
  light: C.sky,
  shade: C.shade || [C.box.min.map((v) => v - 1), C.box.max],
  items: [
    ...C.items,
    piece('public bowl', [C.bowl.x, C.bowl.y || 0, C.bowl.z], 0, (out) =>
      out.hard({ t: 'cyl', c: out.P(0, BODY.h / 2, 0), r: BODY.r, h: BODY.h / 2 }, { s: 'wood' }),
    ),
  ],
});
