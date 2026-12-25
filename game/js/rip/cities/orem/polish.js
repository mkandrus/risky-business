// What lies on the dark polished floor of the food court: the wall of windows with the mountain, the sky in the roof, the lights of the counters.
import { rect } from '../kit/draw.js';
import { FOODS as F } from './plan.js';
export function polish(L) {
  const counters = (list) => [['#f0dcc0', 0.35, rect(F.x0, 3.3, F.x1, 6)], ...list.flatMap(([c, k, a, b]) => [[c, 0.9, rect(a + 0.3, 0.95, b - 0.3, 2.5)], [k, 0.7, rect(a + 0.1, 0, b - 0.1, 0.9)], [k, 0.8, rect(a, 2.55, b, 3.3)]])]; // prettier-ignore
  L.shine({
    y: 0.02,
    a: 0.5,
    floor: [F.x0 + 0.05, F.z0 + 0.05, F.x1 - 0.05, F.z1 - 0.05],
    box: { min: [F.x0, 0, F.z0], max: [F.x1, 6.8, F.z1] },
    north: counters([['#ffd8a0', '#d8483f', 12.4, 16.6], ['#e8f0d0', '#2f8f88', 16.6, 20.8]]), // prettier-ignore
    south: counters([['#ffe9e0', '#ff9fb4', 12.4, 16.4], ['#ffd090', '#c2402f', 16.4, 20.8]]), // prettier-ignore
    east: [
      ['#ffeccd', 1, rect(F.z0, 0.5, F.z1, 6.8)],
      ['#cdbfe6', 1, [[-7.6, 1.6], [7.6, 1.6], [7.6, 3.2], [3, 3.9], [0.4, 4.3], [-3, 3.8], [-7.6, 3.0]]],
      ['#ffe0c4', 1, [[-5, 1.8], [-1, 1.8], [0.4, 4.3], [-3, 3.8]]],
      ['#fbf4f6', 1, rect(F.z0, 0.5, F.z1, 1.7)],
      ...[-6, -4.5, -3, -1.5, 0, 1.5, 3, 4.5, 6].map((z) => ['#8a86a8', 0.8, rect(z - 0.04, 0.5, z + 0.04, 6.8)]),
    ],
    west: [['#f0dcc0', 0.5, rect(F.z0, 0, -3.6, F.h)], ['#f0dcc0', 0.5, rect(3.6, 0, F.z1, F.h)], ['#ffe2a0', 0.7, rect(-3.6, 0, 3.6, 4)]],
    top: [[12, 21]].flatMap(([a, b]) => [['#c8c0dc', 0.4, rect(a, F.z0, b, F.z1)], ...[[13.4, 15.6], [16.2, 18.2], [18.8, 20.6]].flatMap(([p, q]) => [[-6.6, -2.4], [-1.9, 1.9], [2.4, 6.6]].map(([u, v]) => ['#e2eef8', 1, rect(p, u, q, v)]))]), // prettier-ignore
  }); // prettier-ignore
}
