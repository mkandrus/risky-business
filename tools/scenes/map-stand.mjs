// What a player sees, standing at the four places people really throw from, and four closer looks.
//   node tools/look.mjs tools/scenes/map-stand.mjs --out previews/map/stand --size 1920x1080      (QUICK=1 PER=4)
import tour, { VIEWS } from './map-tour.mjs';
VIEWS.splice(0, 99,
  ['a-spawn', [2.2, 1.7, 3.4], [-1.2, 2.2, -7], 62],
  ['b-by-the-lamp', [-7.6, 1.7, 1.6], [3.4, 1.9, -7], 66],
  ['c-by-the-machine', [6.4, 1.7, -3.4], [-9, 1.9, 1.4], 66],
  ['d-from-the-deck', [0.8, 1.7, 8.2], [1.6, 2.2, -7], 60],
  ['e-bell', [2.6, 1.7, -1.4], [4.0, 6, -14], 62],
  ['f-car', [-11.2, 1.15, -2.2], [-14.7, 0.5, -6.4], 40],
  ['g-hill', [3.5, 6.6, -11], [16, 9, -45], 70],
  ['h-horn', [3.2, 1.7, 4.4], [9, 1.2, 1.8], 56]);
export { VIEWS };
export default tour;
