// Ways through the cave hotels that never stop. How to read them: kit/line.js. tests/city-anatolia.test.mjs runs every one of them.
import { Y, ROPES } from './plan.js';
const [[r0, r1], [r2, r3]] = ROPES;
export const LINES = {
  // the one nobody forgets: over the tops of the rocks, along a rope to a balloon that hangs in the air, and down the other rope to the arrival
  'the rope to the balloon': {
    from: [-10.95, 3.4, Y.b],
    by: [],
    go: [
      [-10.95, 8.5, Y.c],
      [-11.7, 11.5, Y.c],
      [-12.5, 9.7, 5.6],
      [-13.1, 7.3, 7.3],
      [-14.7, 8.0, Y.r],
      [-16.3, 7.4, Y.r],
      [-16.4, 5.85, Y.r, 'jump'],
      [-16.2, 1.2, Y.r],
      [-14.8, 0.0, Y.r],
      [-14.15, -1.7, Y.r],
      [-14.2, -3.2, Y.r],
      [r0[0], r0[2], Y.r],
      [(r0[0] + r1[0]) / 2, (r0[2] + r1[2]) / 2, null],
      [r1[0], r1[2], r1[1]],
      [r2[0], r2[2], r2[1]],
      [(r2[0] + r3[0]) / 2, (r2[2] + r3[2]) / 2, null],
      [r3[0] - 0.5, r3[2] - 0.2, null],
      [10.9, -5.4, Y.d],
      [12.2, -1.6, Y.d],
    ],
  },
  // from roof to roof with all the pigeons in the air
  'over the pigeons': {
    from: [13.0, 1.0, Y.d],
    by: [],
    go: [
      [11.4, -2.6, Y.d],
      [9.7, -6.1, Y.d, 'jump'],
      [7.0, -10.4, 1.3],
      [5.95, -11.0, 1.3, 'hop'],
      [2.9, -11.3, 1.55],
      [2.25, -11.3, 1.55, 'hop'],
      [-0.9, -11.2, 1.8],
      [-1.5, -11.15, 1.8, 'hop'],
      [-4.6, -10.8, 2.05],
      [-5.2, -10.2, 2.05, 'jump'],
      [-8.3, -6.2, Y.b],
      [-11.9, -5.9, Y.b],
      [-12.5, -2.0, Y.b],
      [-11.2, 0.4, Y.b],
      [-8.1, -0.2, Y.b, 'jump'],
      [-4.4, -0.6, 0],
      [-3.4, 3.0, 0],
    ],
  },
  // the one that takes practice: up between the arches, over the gap, along the doors and down past the lamp room
  'over the arches': {
    from: [13.2, 5.4, Y.d],
    by: ['MANTLE'],
    go: [
      [13.9, 11.3, Y.d, 'jump'],
      [13.9, 13.7, 3.85],
      [10.1, 13.7, 3.85, 'jump'],
      [4.4, 13.2, Y.c],
      [0.8, 10.6, Y.c],
      [-3.0, 9.9, Y.c],
      [-4.1, 7.5, Y.c, 'jump'],
      [-4.1, 4.0, 0],
      [-3.4, 0.6, 0],
    ],
  },
};
