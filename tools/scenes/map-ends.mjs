// The two ends of the street, and the square from the usual throwing spot (nothing thin may stand in front of the camera there).
//   PER=1 QUICK=1 node tools/look.mjs tools/scenes/map-ends.mjs --out previews/map/ends --size 1920x1080
import tour, { VIEWS } from './map-tour.mjs';
VIEWS.splice(
  0,
  99,
  ['north', [-11.6, 1.7, -20.5], [-14, 1.5, -32], 66],
  ['south', [-11.4, 1.7, 25.6], [-14.4, 1.4, 36], 66],
  ['arch', [-11, 1.7, 33], [-12.4, 4.6, 46], 60],
  ['court', [2.4, 1.75, 4.6], [-1.6, 2.6, -7], 66],
  ['landing', [7.4, -3.4, 18.2], [1.4, -0.2, 6], 74],
);
export default tour;
