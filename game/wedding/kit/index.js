// The toolbox of the wedding: everything a part needs, in one import. Read the head of each file once.
//   import { piece, clothTable, drift, BEDS, ground } from '../kit/index.js';
// Pure: runs in node too. Nothing here may touch the page
import { signer } from '../../js/rip/cities/kit/draw.js';
import { SIGNS } from './signs.js';
export { piece } from '../../js/rip/cities/kit/build.js'; // piece(id, [x, y, z], degrees, (out) => ..., { surf })
export { beam, flat, floorOn, lantern, pool, rect, tone, mix, dice, arc } from '../../js/rip/cities/kit/draw.js';
export { sin, cos, hypot, atan2 } from '../../js/sim/dmath.js'; // these, never Math.sin: phones must build the same place to the last bit
export * from '../plan.js';
export * from './flat.js';
export * from './cloth.js';
export * from './flowers.js';
export * from './seats.js';
export * from './trees.js';
export * from './plants.js';
export * from './grandma-flowers.js';
export { BANNER, SIGNS } from './signs.js';
export { PATTERNS, PRINTS, DYES } from './patterns.js';
/** const sign = signs({ mine: {...} }): pictures of the kit and your own, on a front. The same list goes into `signs` of your part */
export const signs = (own = {}) => signer({ ...SIGNS, ...own });
/** what the things of the kit are called, and how a ball bounces off them. MATS in js/physics.js */
export const SURF = {
  clothtable: { label: 'a table with a cloth', mat: 'wood', call: true, risk: 1 },
  cloth: { label: 'the cloth', mat: 'cloth', call: true, risk: 1 },
  blanket: { label: 'a blanket', mat: 'cloth', call: true, risk: 0 },
  cushion: { label: 'a cushion', mat: 'cloth', call: true, risk: 2 },
  seat: { label: 'a chair', mat: 'wood', call: true, risk: 2 },
  bottle: { label: 'a bottle of flowers', mat: 'glass', call: true, risk: 4 },
  flowers: { label: 'the flowers', mat: 'cloth', call: true, risk: 1 },
  pennant: { label: 'a sari flag', mat: 'cloth', call: true, risk: 3 },
  flagline: { label: 'the string of the flags', mat: 'cloth', call: true, risk: 4 },
};
/** for the tests: the cloth as triangles */
export const clothMesh = (outs) => {
  const tri = [];
  for (const o of outs)
    for (const q of o.quilt || [])
      for (let i = 0; i < q.i.length; i += 3) tri.push([0, 1, 2].map((e) => q.p.slice(q.i[i + e] * 3, q.i[i + e] * 3 + 3))); // prettier-ignore
  return tri.length ? { 'near|cloth of the party': { tri } } : {};
};
export * from './soft.js';
