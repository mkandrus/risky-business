// Everything there is to sculpt, in one list.
import { smooth } from '../sdf.js';
import { ear, earIn, head, headLight, headMix } from './head.js';
import { along, flush, nails, skin, skinLight } from './skin.js';
import { tops } from './tops.js';
import { jackets } from './jackets.js';
import { bottoms } from './bottoms.js';
import { hairs } from './hair.js';
import { hats } from './hats.js';
import { extras } from './extras.js';
import { shoes } from './shoes.js';
import { noses } from './noses.js';
import { beards, jawZone, lipZone } from './beards.js';
import { glasses } from './glasses.js';
import { duoBottoms, duoExtras, duoTops } from './duo.js';
import { seaExtras, seaHair } from './sea.js';
import { townBottoms, townExtras, townHair, townHats, townShoes, townTops } from './town.js';
import {
  extendedBottoms,
  extendedExtras,
  extendedFace,
  extendedHair,
  extendedShoes,
  extendedTops,
} from './extended.js';
void head;
const of = (slot, file, list) => list.map((p) => ({ slot, file, ...p }));
// the body's edges dip a little under the hands and the head, so no seam shows
function tuck(m) {
  for (let i = 0; i < m.P.length; i += 3) {
    const [x, y] = [m.P[i], m.P[i + 1]],
      k = 0.0035 * Math.max(smooth(0.41, 0.426, along(x, y)), Math.abs(x) < 0.12 ? smooth(1.292, 1.306, y) : 0);
    for (let c = 0; c < 3; c++) m.P[i + c] -= m.N[i + c] * k;
  }
}
export const PIECES = [
  ...of('skin', 'skin.js', [
    {
      name: 'head',
      file: 'head.js',
      f: skin,
      box: [
        [-0.14, 1.2, -0.15],
        [0.14, 1.66, 0.14],
      ],
      cell: 0.0026,
      tris: 4000,
      nf: headLight,
      mixN: headMix,
      tint: flush,
      areas: [
        { id: 'ear', f: (x, y, z) => ear(x, y, z) - 0.0012 },
        { id: 'earin', f: earIn },
        // where a shaved beard shows
        { id: 'lipshade', f: lipZone },
        { id: 'jawshade', f: jawZone },
      ],
      aoR: 0.03,
      bind: { kind: 'skin' },
      weight: (x, y, z) => ((z > 0.02 && y < 1.5 && y > 1.34) || (y > 1.29 && y < 1.41) ? 3 : 1),
      hide: (x, y) => y < 1.284,
    },
    {
      name: 'body',
      f: skin,
      box: [
        [-0.56, -0.01, -0.15],
        [0.56, 1.37, 0.2],
      ],
      cell: 0.0058,
      tris: 3800,
      tint: flush,
      bind: { kind: 'skin' },
      hide: (x, y) => y > 1.326 || along(x, y) > 0.435,
      after: tuck,
    },
    {
      name: 'hand',
      f: skin,
      box: [
        [0.37, 0.75, -0.08],
        [0.61, 1.0, 0.11],
      ],
      cell: 0.0016,
      tris: 1700,
      tint: flush,
      areas: [{ id: 'nail', f: nails }],
      aoR: 0.015,
      bind: { kind: 'skin' },
      hide: (x, y) => along(x, y) < 0.415,
      meta: { twin: 1 },
    },
  ]),
  // the same three with few triangles, for the residents of a town
  ...of('skin', 'skin.js', [
    {
      name: 'head~',
      file: 'head.js',
      f: skin,
      box: [
        [-0.14, 1.2, -0.15],
        [0.14, 1.66, 0.14],
      ],
      cell: 0.0036,
      tris: 1400,
      nf: headLight,
      mixN: headMix,
      tint: flush,
      areas: [
        { id: 'ear', f: (x, y, z) => ear(x, y, z) - 0.0012 },
        { id: 'lipshade', f: lipZone },
        { id: 'jawshade', f: jawZone },
      ],
      aoR: 0.03,
      bind: { kind: 'skin' },
      weight: (x, y, z) => (z > 0.02 && y < 1.5 && y > 1.34 ? 3 : 1),
      hide: (x, y) => y < 1.284,
    },
    {
      name: 'body~',
      f: skinLight,
      box: [
        [-0.56, -0.01, -0.15],
        [0.56, 1.37, 0.2],
      ],
      cell: 0.0068,
      tris: 1700,
      tint: flush,
      bind: { kind: 'skin' },
      hide: (x, y) => y > 1.326 || along(x, y) > 0.435,
      after: tuck,
    },
    {
      name: 'hand~',
      f: skin,
      box: [
        [0.37, 0.75, -0.08],
        [0.61, 1.0, 0.11],
      ],
      cell: 0.0022,
      tris: 460,
      weight: (x, y) => (along(x, y) < 0.45 ? 4 : 1),
      tint: (x, y, z) => flush(x, y, z) * 0.45,
      aoR: 0.015,
      bind: { kind: 'skin' },
      hide: (x, y) => along(x, y) < 0.415,
      meta: { twin: 1 },
    },
  ]),
  ...of('skin', 'noses.js', noses),
  ...of('face', 'beards.js', beards),
  ...of('face', 'glasses.js', glasses),
  ...of('top', 'tops.js', tops),
  ...of('top', 'jackets.js', jackets),
  ...of('bottom', 'bottoms.js', bottoms),
  ...of('hair', 'hair.js', hairs),
  ...of('hat', 'hats.js', hats),
  ...of('extra', 'extras.js', extras),
  ...of('shoes', 'shoes.js', shoes),
  ...of('top', 'town.js', townTops),
  ...of('bottom', 'town.js', townBottoms),
  ...of('shoes', 'town.js', townShoes),
  ...of('hair', 'town.js', townHair),
  ...of('hat', 'town.js', townHats),
  ...of('extra', 'town.js', townExtras),
  ...of('top', 'duo.js', duoTops),
  ...of('bottom', 'duo.js', duoBottoms),
  ...of('extra', 'duo.js', duoExtras),
  ...of('hair', 'sea.js', seaHair),
  ...of('extra', 'sea.js', seaExtras),
  ...of('top', 'extended.js', extendedTops),
  ...of('bottom', 'extended.js', extendedBottoms),
  ...of('shoes', 'extended.js', extendedShoes),
  ...of('face', 'extended.js', extendedFace),
  ...of('extra', 'extended.js', extendedExtras),
  ...of('hair', 'extended.js', extendedHair),
];
/** may a hide corners of b? */
const UNDER = { top: ['skin', 'bottom'], bottom: ['skin', 'shoes'], shoes: ['skin'], extra: ['skin'] };
export const covers = (a, b) =>
  a !== b &&
  !!a.cover &&
  (UNDER[a.slot]?.includes(b.slot) || (b.name === 'socks' && (a.slot === 'bottom' || a.slot === 'shoes')));
