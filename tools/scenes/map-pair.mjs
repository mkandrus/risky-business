// The pictures to judge the town by: from the court, from the top of the painted stairs, and the ship's bell up close.
//   PER=1 QUICK=1 node tools/look.mjs tools/scenes/map-pair.mjs --out previews/map/final --size 1920x1080
import tour, { VIEWS } from './map-tour.mjs';
VIEWS.splice(
  0,
  99,
  ['court', [2.4, 1.75, 4.6], [-1.6, 2.6, -7], 66],
  ['steps-top', [3.8, 5.2, -14.2], [2.4, 1.2, 10], 66],
  ['steps-below-top', [3.8, 5, -12.6], [1.2, 0.6, 10], 70],
  ['bell', [3.4, 1.7, 10.6], [3.7, 1.75, 13], 60],
);
export default tour;
