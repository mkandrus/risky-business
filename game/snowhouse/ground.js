// The ground round the snow house as numbers: the front garden with its path, the ramp beside the patio, the garden over the lower yard. Both
// tools/snowhouse/ (which builds the house) and game/wedding/ (the same place in summer) start here. In the measure the house was drawn in:
// times SIZE (index.js) it is metres in the game. No page, no three.js
import { sin, cos, hypot, sq, atan2 } from '../js/sim/dmath.js'; // the same to the last bit in every browser
const { min, max, abs } = Math,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const ease = (a, b, v) => ((v = clamp((v - a) / (b - a))), v * v * (3 - 2 * v));
const ramp = (L, v) => {
  for (let i = 1; i < L.length; i++) if (v <= L[i][0]) return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * clamp((v - L[i - 1][0]) / (L[i][0] - L[i - 1][0])); // prettier-ignore
  return L.at(-1)[1];
};
export const inside = (Q, x, z) => {
  let on = false;
  for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) {
    const [a, b] = Q[i],
      [c, d] = Q[j];
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) on = !on;
  }
  return on;
};
/** how far from the edge of a shape. Less than 0: inside */
export const far = (Q, x, z) => {
  let m = 1e9;
  Q.forEach(([a, b], i) => {
    const [c, d] = Q[(i + 1) % Q.length],
      t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / (sq(c - a) + sq(d - b)));
    m = min(m, hypot(x - a - (c - a) * t, z - b - (d - b) * t));
  });
  return inside(Q, x, z) ? -m : m;
};
// ---------- the front
/** the path: level pieces, each with the slab at its front edge that one steps up on. [x, z] */
export const PATH = [
  { y: 0.05, flat: 1, q: [[-6.25, -11.75], [-4.6, -11.35], [-2.95, -10.75], [-2.6, -12.15], [-4.5, -12.5], [-5.6, -12.75], [-6.5, -12.45]] },
  { y: 0.17, q: [[-3.02, -10.62], [-1.15, -10.12], [-1.05, -11.65], [-2.6, -12.24]], edge: [3, 0] },
  { y: 0.33, q: [[-1.3, -10.0], [-0.95, -9.35], [1.5, -9.35], [1.42, -10.6], [0.2, -11.15], [-1.18, -11.66]], edge: [5, 0] },
]; // prettier-ignore
/** what the shovel left on the stones: x, z, half sizes, turned by */
const LEFT = [[-2.05, -10.72, 0.42, 0.2, 0.3], [-1.75, -11.6, 0.3, 0.17, 0.5], [-0.35, -11.12, 0.44, 0.2, 0.45], [0.95, -10.52, 0.36, 0.22, -0.4], [-0.55, -9.98, 0.3, 0.16, 0.9]]; // prettier-ignore
/** how high the front garden is (with snow on it): up from the driveway to the foot of the stairs, a little higher than the path beside it.
 *  left: what lies on the path. Give [] in summer */
export function lie(x, z, left = LEFT) {
  let y = ramp([[-6.1, 0], [-4.6, 0.07], [-3.2, 0.17], [-1.6, 0.34], [-0.6, 0.42], [1.6, 0.42], [3.4, 0.36], [5.5, 0.24]], x); // prettier-ignore
  y += 0.16 * ease(-9.6, -8.2, z) * ease(-4.6, -2.6, x) * ease(1.2, -0.9, x);
  y += 0.02 * sin(x * 2.1 + z * 1.3) * ease(-6, -4.5, x) + 0.016 * sin(z * 2.9 - x * 0.7) * ease(-6, -4.5, x);
  y *= ease(-13.9, -12.6, z) * (1 - ease(5.7, 6, x));
  let d = 1e9,
    low = 1e9,
    near = 0,
    soft = 0;
  for (const p of PATH) {
    const q = far(p.q, x, z);
    if (q < d) (d = q), (near = p.y), (soft = p.flat);
    if (q < 0.18 && !p.flat) low = min(low, p.y); // at a step the ground stays under the lower stone
  }
  if (low > 1e8) low = near;
  else soft = 0;
  // trodden down in the middle of the path, a soft shoulder at its sides that wanders in and out
  d += 0.05 * sin(x * 2.3 + z * 1.7) + 0.035 * sin(x * 4.1 - z * 3.3);
  // its first part is level with the driveway: whoever draws the ground draws it there
  if (soft) {
    const a = 0.05 * ease(-6, -3.2, x);
    return max(0, a + (y - a) * ease(-0.35, 0.45, d));
  }
  if (d < 0.3) y = low - 0.06 + (max(y, low + 0.07) - low + 0.06) * ease(-0.32, 0.16, d);
  // and a few round islands that nobody trod on
  for (const [a, b, u, v, t] of left) {
    const c = cos(t), s = sin(t), p = ((x - a) * c + (z - b) * s) / u, q = ((z - b) * c - (x - a) * s) / v; // prettier-ignore
    const e = hypot(p, q) * (1 + 0.1 * sin(atan2(q, p) * 2 + a * 5) + 0.06 * sin(atan2(q, p) * 3 + b));
    if (e < 1.3 && d < 0.1) y = max(y, low - 0.06 + 0.13 * ease(1.3, 0.62, e));
  }
  return max(0, y);
}
// ---------- the back
/** the lower yard */
export const LOW = -1.6944;
/** the ramp (in winter a sledding hill): from the lower yard up to the lawn, straight beside the kerb of the patio */
export const HILL = [1.5, 12.2],
  hill = (x) => LOW * (1 - ease(HILL[0], HILL[1], x)),
  /** its north side */
  side = (x) => (x > 8 ? 14.36 : x > 5 ? 13.45 + ((x - 5) / 3) * 0.91 : 13.3);
/** the slab of the patio */
export const FLOOR = [[5.0, 4.3], [12.6, 4.3], [12.6, 14.42], [8.0, 14.26], [5.6, 10.55], [5.0, 9.75]]; // prettier-ignore
/** the garden between patio and lower yard: rocks hold it, stone steps go down through it */
export const GARDEN = [[1.6, 8.1], [5.05, 8.1], [5.05, 9.75], [5.65, 10.55], [8.0, 14.3], [6.8, 14.05], [5.5, 13.7], [4.1, 13.32], [2.95, 13.0], [2.3, 12.35], [1.9, 11.5], [1.72, 10.7], [2.3, 10.6], [2.3, 9.5], [1.62, 9.4]]; // prettier-ignore
/** the four posts of the pergola */
export const POSTS = [[6.78, 5.5], [12.58, 5.58], [12.4, 10.12], [6.42, 10.16]]; // prettier-ignore
