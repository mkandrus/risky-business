// The lower yard: BEDS.poplars, .west and .shrub, the mushroom tent, a quiet place. The swings, the slide and the ping-pong table are there already.
// The floor is at LOW (-2.29); ground(x, z) knows the slopes. One example: a low drift of flowers under the poplars
import { drift, piece } from '../kit/index.js';
const violets = piece('lower violets', [0, 0, 0], 0, (out) => drift(out, 'cushion', { path: [[-17.6, 20.6], [-14.2, 20.9], [-12.4, 21.3]], w: 0.8 }, 7, { seed: 2 })); // prettier-ignore
export const surf = {};
export const items = [violets];
