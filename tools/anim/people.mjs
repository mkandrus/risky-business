// Everybody, for the sheets
import { fill, sizeOf } from '../../game/js/body/wardrobe.js';
import { build } from '../../game/js/body/rig.js';
export const SIDE = Math.PI / 2;
// who has which move, how tall they are, how they move, and the best side to see it from, left-handed, and the best side to see the end from
export const PEOPLE = [
  ['p01', 'steer', 1.8, 2.05],
  ['p02', 'swap', 1.64, 0.2, , SIDE],
  ['p03', 'freeze', 1.65, SIDE],
  ['p04', 'giant', 1.7, SIDE, , 1.05],
  ['p05', 'zip', 1.78, SIDE],
  ['p06', 'pinball', 1.88, SIDE, , SIDE],
  ['p07', 'volley', 1.05, SIDE],
  ['p08', 'roller', 1.8, SIDE],
  ['p09', 'rewind', 1.98, SIDE],
  ['p10', 'bubble', 1.63, 0.7, , SIDE],
  ['p11', 'ghost', 1.67, SIDE, 'left'],
  ['p12', 'wall', 1.8, 0.15, , 0.8],
  ['p13', 'portal', 1.68, SIDE],
  ['p14', 'anchor', 0.85, 0.35, , 0.35],
  ['p15', 'corner', 1.87, SIDE],
  ['p16', 'echo', 1.7, SIDE, , 0.5],
];
/** what the animator has to know about somebody's body, the same as the game gives it */
export const suitFor = async (id) => {
  const look = fill((await import(`../../game/js/cast/${id}.js`)).default.look);
  return { size: sizeOf(look), head: look.head, rest: build(look)?.rest };
};
