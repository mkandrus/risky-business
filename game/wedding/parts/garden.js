// Lorelie's garden: everything in BEDS and BOXES behind the house (fence, wall, south, house, roses, corner, shrub), the arbour, pots. One file for
// each bed in parts/garden/, its plants in kit/plants.js. Mulch and edging are there already (base/ground.js)
//   Her two places to stand, about 1 x 1 m each, kept free: at the planters x 21.2, z -0.8, looking at them (-x); at the roses x 7.45, z 15.3
import * as tools from './garden/tools.js';
import * as roses from './garden/roses.js';
const ALL = [tools, roses];
export const surf = Object.assign({}, ...ALL.map((p) => p.surf || {}));
export const signs = Object.assign({}, tools.LABELS);
export const items = ALL.flatMap((p) => p.items || []);
