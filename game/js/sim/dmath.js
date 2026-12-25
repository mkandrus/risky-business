// Maths that gives the same answer on every computer.
//
// Rollback only works if two machines that see the same inputs reach the same state to the last bit. + - * / and sqrt are
// exact by the standard, but Math.sin, cos, atan2, exp, pow and hypot are allowed to differ between browsers. So nothing under
// sim/, and nothing in physics.js, may use those: it uses these instead.
export const PI = 3.141592653589793,
  TAU = 6.283185307179586,
  HALF = 1.5707963267948966;
export const abs = Math.abs,
  sqrt = Math.sqrt,
  floor = Math.floor,
  round = Math.round,
  min = Math.min,
  max = Math.max,
  sign = Math.sign;
export const hypot2 = (x, y) => Math.sqrt(x * x + y * y);
/** two or three numbers. Math.hypot is not exact, and neither is x ** 2 */
export const hypot = (x, y = 0, z = 0) => Math.sqrt(x * x + y * y + z * z);
export const sq = (x) => x * x;
export const hypot3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const P1 = 1.5707963267341256, // pi/2 in two pieces, so big angles stay accurate
  P2 = 6.077100506506192e-11;
const ks = (x) => {
  const z = x * x;
  return (
    x +
    x *
      z *
      (-1.66666666666666324348e-1 +
        z *
          (8.33333333332248946124e-3 +
            z *
              (-1.98412698298579493134e-4 +
                z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10)))))
  );
};
const kc = (x) => {
  const z = x * x;
  return (
    1 -
    0.5 * z +
    z *
      z *
      (4.16666666666666019037e-2 +
        z *
          (-1.38888888888741095749e-3 +
            z *
              (2.48015872894767294178e-5 +
                z * (-2.75573143513906633035e-7 + z * (2.0875723212981748279e-9 + z * -1.13596475577881948265e-11)))))
  );
};
export function sin(a) {
  const n = Math.round(a / HALF),
    r = a - n * P1 - n * P2,
    q = ((n % 4) + 4) % 4;
  return q === 0 ? ks(r) : q === 1 ? kc(r) : q === 2 ? -ks(r) : -kc(r);
}
export function cos(a) {
  const n = Math.round(a / HALF),
    r = a - n * P1 - n * P2,
    q = ((n % 4) + 4) % 4;
  return q === 0 ? kc(r) : q === 1 ? -ks(r) : q === 2 ? -kc(r) : ks(r);
}
export const tan = (a) => sin(a) / cos(a);
export function atan(x) {
  const s = x < 0 ? -1 : 1;
  let v = x * s,
    add = 0;
  // fold twice into |v| < tan(pi/16), where the series is short
  const inv = v > 1;
  if (inv) v = 1 / v;
  if (v > 0.4142135623730951) {
    v = (v - 1) / (v + 1);
    add = PI / 4;
  }
  const t = v / (1 + Math.sqrt(1 + v * v)),
    z = t * t;
  let r = 0;
  for (let k = 23; k >= 1; k -= 2) r = 1 / k - z * r;
  r = add + 2 * t * r;
  return s * (inv ? HALF - r : r);
}
export function atan2(y, x) {
  if (x > 0) return atan(y / x);
  if (x < 0) return y >= 0 ? atan(y / x) + PI : atan(y / x) - PI;
  return y > 0 ? HALF : y < 0 ? -HALF : 0;
}
export const asin = (x) => atan2(x, Math.sqrt(max(0, 1 - x * x)));
export const acos = (x) => HALF - asin(x);
const LN2 = 0.6931471805599453;
export function exp(x) {
  if (x < -700) return 0;
  const k = Math.round(x / LN2),
    r = x - k * LN2;
  let s = 1;
  for (let i = 14; i > 0; i--) s = 1 + (r * s) / i;
  let p = 1,
    b = k < 0 ? 0.5 : 2;
  for (let n = k < 0 ? -k : k; n; n = Math.floor(n / 2)) {
    if (n % 2) p *= b;
    b *= b;
  }
  return s * p;
}
export function log(x) {
  let k = 0;
  while (x > 1.4142135623730951) {
    x /= 2;
    k++;
  }
  while (x < 0.7071067811865476) {
    x *= 2;
    k--;
  }
  const t = (x - 1) / (x + 1),
    z = t * t;
  let r = 0;
  for (let i = 23; i >= 1; i -= 2) r = 1 / i + z * r;
  return 2 * t * r + k * LN2;
}
export const log2 = (x) => log(x) / LN2;
export const pow = (a, b) => (a <= 0 ? 0 : exp(b * log(a)));
/** move a towards b, the same amount per second whatever the step */
export const damp = (a, b, k, dt) => b + (a - b) * exp(-k * dt);
/** the shortest way from angle a to angle b */
export const angleDiff = (a, b) => {
  let d = (b - a) % TAU;
  if (d > PI) d -= TAU;
  if (d < -PI) d += TAU;
  return d;
};
/** a random number from 0 to 1 that depends only on its arguments. The only randomness allowed in the simulation */
export const hash = (a, b = 0, c = 0) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
