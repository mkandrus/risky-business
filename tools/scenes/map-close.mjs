// Close looks at single pieces. node tools/look.mjs tools/scenes/map-close.mjs --out previews/map/close
import tour, { VIEWS } from './map-tour.mjs';
VIEWS.splice(0, 99,
  ['a-car', [-11.2, 1.15, -2.2], [-14.7, 0.5, -6.4], 40],
  ['b-car-side', [-9.9, 1.2, -6.9], [-14.7, 0.55, -6.7], 46],
  ['c-tree', [-8.6, 1.7, 9.5], [-16.7, 4, 5.4], 50],
  ['d-square', [6.2, 1.8, 5.2], [-6, 0.6, -5], 60]);
export default tour;
