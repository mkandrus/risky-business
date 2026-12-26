// The garden: everything in BEDS and BOXES behind the house (fence, wall, south, house, roses, corner), the arbour, pots. Mulch and edging are there
// already (base/ground.js), and the shrubs that stood there in winter (base/trees.js: take one out there when yours comes).
// One drift as an example: rudbeckia in the long bed. Low kinds in front, tall ones behind, every kind in groups
import { drift, piece } from '../kit/index.js';
const susans = piece('garden susans', [0, 0, 0], 0, (out) => {
  const [a, b, c, d] = [[33.2, 0.55], [35.6, 1.9], [35.2, 3.0], [33.0, 1.6]]; // prettier-ignore
  drift(out, 'rudbeckia', [a, b, c, d], 9, { seed: 3 });
});
export const surf = {};
export const items = [susans];
