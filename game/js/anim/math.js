// Small vector, turn and spring helpers for the animator. No three.js and no new objects per frame: everything writes into the
// array you hand it, so the whole animator also runs (and is measured) in plain node.
export const RAD = Math.PI / 180,
  TAU = Math.PI * 2;
export const v3 = (x = 0, y = 0, z = 0) => {
  const o = new Float64Array(3);
  o[0] = x;
  o[1] = y;
  o[2] = z;
  return o;
};
export const q4 = () => {
  const o = new Float64Array(4);
  o[3] = 1;
  return o;
};
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => {
  x = clamp((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
/** 0 at a, up to 1 between b and c, back to 0 at d */
export const bump = (a, b, c, d, x) => ease(a, b, x) * (1 - ease(c, d, x));
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
export const wrap = (a) => {
  a %= TAU;
  return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a;
};
export const set = (o, x, y, z) => {
  o[0] = x;
  o[1] = y;
  o[2] = z;
  return o;
};
export const cpy = (o, a) => {
  o[0] = a[0];
  o[1] = a[1];
  o[2] = a[2];
  return o;
};
export const cpq = (o, a) => {
  o[0] = a[0];
  o[1] = a[1];
  o[2] = a[2];
  o[3] = a[3];
  return o;
};
export const add = (o, a, b, k = 1) => {
  o[0] = a[0] + b[0] * k;
  o[1] = a[1] + b[1] * k;
  o[2] = a[2] + b[2] * k;
  return o;
};
export const sub = (o, a, b) => {
  o[0] = a[0] - b[0];
  o[1] = a[1] - b[1];
  o[2] = a[2] - b[2];
  return o;
};
export const mix = (o, a, b, t) => {
  o[0] = a[0] + (b[0] - a[0]) * t;
  o[1] = a[1] + (b[1] - a[1]) * t;
  o[2] = a[2] + (b[2] - a[2]) * t;
  return o;
};
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
export const dist = (a, b) => {
  const x = a[0] - b[0],
    y = a[1] - b[1],
    z = a[2] - b[2];
  return Math.sqrt(x * x + y * y + z * z);
};
export const norm = (o, a = o) => {
  const l = len(a) || 1;
  o[0] = a[0] / l;
  o[1] = a[1] / l;
  o[2] = a[2] / l;
  return o;
};
export const cross = (o, a, b) => {
  const x = a[1] * b[2] - a[2] * b[1],
    y = a[2] * b[0] - a[0] * b[2];
  o[2] = a[0] * b[1] - a[1] * b[0];
  o[0] = x;
  o[1] = y;
  return o;
};
/** the part of a that is square to unit vector d, made unit length. If there is nearly nothing left, `alt` is used instead */
export const square = (o, a, d, alt) => {
  let k = dot(a, d);
  const x = a[0] - d[0] * k,
    y = a[1] - d[1] * k,
    z = a[2] - d[2] * k,
    l = Math.sqrt(x * x + y * y + z * z);
  if (l < 1e-4 && alt) return square(o, alt, d);
  k = 1 / (l || 1);
  o[0] = x * k;
  o[1] = y * k;
  o[2] = z * k;
  return o;
};
// ---- turns (x, y, z, w) ----
export const qmul = (o, a, b) => {
  const ax = a[0],
    ay = a[1],
    az = a[2],
    aw = a[3],
    bx = b[0],
    by = b[1],
    bz = b[2],
    bw = b[3];
  o[0] = ax * bw + aw * bx + ay * bz - az * by;
  o[1] = ay * bw + aw * by + az * bx - ax * bz;
  o[2] = az * bw + aw * bz + ax * by - ay * bx;
  o[3] = aw * bw - ax * bx - ay * by - az * bz;
  return o;
};
export const qinv = (o, a) => {
  o[0] = -a[0];
  o[1] = -a[1];
  o[2] = -a[2];
  o[3] = a[3];
  return o;
};
export const qrot = (o, q, v) => {
  const x = q[0],
    y = q[1],
    z = q[2],
    w = q[3],
    vx = v[0],
    vy = v[1],
    vz = v[2],
    tx = 2 * (y * vz - z * vy),
    ty = 2 * (z * vx - x * vz),
    tz = 2 * (x * vy - y * vx);
  o[0] = vx + w * tx + y * tz - z * ty;
  o[1] = vy + w * ty + z * tx - x * tz;
  o[2] = vz + w * tz + x * ty - y * tx;
  return o;
};
/** turn by `a` radians about the unit axis x, y, z */
export const qaxis = (o, x, y, z, a) => {
  const s = Math.sin(a / 2);
  o[0] = x * s;
  o[1] = y * s;
  o[2] = z * s;
  o[3] = Math.cos(a / 2);
  return o;
};
const Q1 = q4(),
  Q2 = q4();
/** lean and twist of a trunk: first turn left by y, then bend forward by x and sideways (to the left) by s. Radians */
export const qtrunk = (o, x, y, s) => {
  // bending forward and sideways together is one turn about a level axis, so neither depends on the order
  const a = Math.sqrt(x * x + s * s);
  if (a > 1e-9) qaxis(Q1, x / a, 0, -s / a, a);
  else qaxis(Q1, 1, 0, 0, 0);
  return qmul(o, Q1, qaxis(Q2, 0, 1, 0, y));
};
export const qnorm = (o) => {
  const l = Math.sqrt(o[0] * o[0] + o[1] * o[1] + o[2] * o[2] + o[3] * o[3]) || 1;
  o[0] /= l;
  o[1] /= l;
  o[2] /= l;
  o[3] /= l;
  return o;
};
export const qslerp = (o, a, b, t) => {
  let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3],
    s = 1;
  if (c < 0) {
    c = -c;
    s = -1;
  }
  let p = 1 - t,
    q = t;
  if (c < 0.9995) {
    const h = Math.acos(c),
      n = Math.sin(h);
    p = Math.sin((1 - t) * h) / n;
    q = Math.sin(t * h) / n;
  }
  q *= s;
  o[0] = a[0] * p + b[0] * q;
  o[1] = a[1] * p + b[1] * q;
  o[2] = a[2] * p + b[2] * q;
  o[3] = a[3] * p + b[3] * q;
  return qnorm(o);
};
export const qangle = (a, b) =>
  2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));
/** the turn that stands a limb's own frame up: x is the hinge h, minus y runs along the bone d. d and h must be unit and square */
export const qframe = (o, d, h) => {
  const xx = h[0],
    xy = h[1],
    xz = h[2],
    yx = -d[0],
    yy = -d[1],
    yz = -d[2],
    zx = xy * yz - xz * yy,
    zy = xz * yx - xx * yz,
    zz = xx * yy - xy * yx,
    t = xx + yy + zz;
  if (t > 0) {
    const s = 0.5 / Math.sqrt(t + 1);
    o[3] = 0.25 / s;
    o[0] = (yz - zy) * s;
    o[1] = (zx - xz) * s;
    o[2] = (xy - yx) * s;
  } else if (xx > yy && xx > zz) {
    const s = 2 * Math.sqrt(1 + xx - yy - zz);
    o[3] = (yz - zy) / s;
    o[0] = 0.25 * s;
    o[1] = (yx + xy) / s;
    o[2] = (zx + xz) / s;
  } else if (yy > zz) {
    const s = 2 * Math.sqrt(1 + yy - xx - zz);
    o[3] = (zx - xz) / s;
    o[0] = (yx + xy) / s;
    o[1] = 0.25 * s;
    o[2] = (zy + yz) / s;
  } else {
    const s = 2 * Math.sqrt(1 + zz - xx - yy);
    o[3] = (xy - yx) / s;
    o[0] = (zx + xz) / s;
    o[1] = (zy + yz) / s;
    o[2] = 0.25 * s;
  }
  return qnorm(o);
};
// ---- springs, solved exactly, so they are stable and look the same at any frame rate ----
/** n numbers on springs. hz: how fast. z: 1 settles without overshoot, less overshoots */
export class Springs {
  constructor(n, hz = 4, z = 1) {
    this.x = new Float64Array(n);
    this.v = new Float64Array(n);
    this.n = n;
    this.hz = hz;
    this.z = z;
  }
  /** move number i towards goal */
  to(i, goal, dt, hz = this.hz, z = this.z) {
    const w = TAU * hz,
      a = z * w,
      y = this.x[i] - goal,
      v = this.v[i],
      e = Math.exp(-a * dt);
    if (z > 0.999) {
      const j = v + w * y;
      this.x[i] = goal + (y + j * dt) * e;
      this.v[i] = (v - w * j * dt) * e;
    } else {
      const d = w * Math.sqrt(1 - z * z),
        c = Math.cos(d * dt),
        s = Math.sin(d * dt);
      this.x[i] = goal + e * (y * c + ((v + a * y) / d) * s);
      this.v[i] = e * (v * c - ((w * w * y + a * v) / d) * s);
    }
    return this.x[i];
  }
  kick(i, dv) {
    this.v[i] += dv;
  }
  snap(i, x) {
    this.x[i] = x;
    this.v[i] = 0;
  }
}
/** smooth noise -1..1, never repeating soon. Same t, same answer */
export const drift = (t, k = 0) =>
  (Math.sin(t * 1.0 + k * 1.7) + Math.sin(t * 1.618 + k * 2.9 + 1.3) * 0.7 + Math.sin(t * 0.371 + k * 0.7 + 4.1)) / 2.7;
