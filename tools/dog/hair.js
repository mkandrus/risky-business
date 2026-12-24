// Locks of hair: flat pointed ribbons that lie on the clay, wave, and lift off at the tip. Big and few, each one a shape you can see.
import { gradient } from '../body/mesh.js';
import { blade, smin } from '../body/sdf.js';
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => {
    const l = Math.hypot(...a) || 1;
    return a.map((v) => v / l);
  };
/** numbers that look random and are the same every time */
export function dice(seed) {
  let s = seed >>> 0;
  return (a = 0, b = 1) => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return a + (b - a) * (((t ^ (t >>> 14)) >>> 0) / 4294967296);
  };
}
/** straight onto the clay, or to a height above it */
export function onto(f, p, h = 0) {
  for (let i = 0; i < 24; i++) {
    const d = f(...p) - h;
    if (Math.abs(d) < 1e-4) break;
    p = add(p, unit(gradient(f, ...p, 2e-3)), -d * 0.8);
  }
  return p;
}
/**
 * One lock of wool, as clay: broad where it grows, wavy, rolled at its end. f: what it lies on, at: where it grows, way: which way it lies, len,
 * wide: half its width, thick; over: how far it lies above the clay, lift: how far its end stands off on top of that; wave: [how far it swings,
 * how often, where it starts]; hook: how much the end rolls, in radians; fall: how much it hangs; free: from which share of its length it follows
 * the clay no longer; loose: from there it goes where it likes, not only along the clay; end: how wide it still is at its end, as a share; from: what it lies round
 */
export function lock(
  f,
  {
    at,
    way,
    len,
    wide,
    thick = wide * 0.55,
    lift = 0.008,
    over = 0,
    wave = [0.5, 1, 0],
    hook = 0,
    fall = 0,
    free = 1,
    loose = false,
    end = 0.35,
    from,
  },
) {
  const S = 10,
    P = [];
  let p = onto(f, at, -thick * 0.5),
    d = unit(way),
    turned = wave[0] * Math.sin(wave[2] * 6.283);
  for (let i = 0; i <= S; i++) {
    const t = i / S,
      k = Math.min(1, t / 0.3);
    let g = unit(gradient(f, ...p, 9e-3));
    if (t <= free) p = onto(f, p, -thick * 0.5 * (1 - k) + over * k + lift * t ** 1.8);
    if (!loose || t <= free) d = unit(add(d, g, -dot(d, g)));
    const s = unit(cross(g, d)),
      w = wide * (0.75 + 0.25 * Math.sin(Math.min(1, t / 0.4) * 1.57)) * (1 - (1 - end) * t ** 2.2);
    P.push([...p, w, Math.min(w, thick * (1 - 0.35 * t))]);
    if (i === S) break;
    const u = (i + 1) / S,
      turn = wave[0] * Math.sin((u * wave[1] + wave[2]) * 6.283) + hook * u ** 2.4,
      a = turn - turned;
    turned = turn;
    d = unit(
      add(
        d.map((v, k) => v * Math.cos(a) + s[k] * Math.sin(a)),
        [0, -1, 0],
        fall / S,
      ),
    );
    p = add(p, d, len / S);
  }
  return blade(P, { from, n: 3, ridge: 0 });
}
/**
 * One little curl of short clipped hair: half a round cord that lies on the clay in a hook, thin at its end. It is a piece of its own and moves in
 * one with the skin at its root, so it never stretches. Its sides are darker (AO): that draws the curl. form: the clay the light sees
 */
export function curl(f, { at, way, len, wide, high = wide * 0.75, hook, form = f }) {
  const T = [0, 0.2, 0.42, 0.64, 0.84, 1],
    RING = [
      [1, -0.25, 0.62],
      [0.55, 0.85, 1],
      [-0.55, 0.85, 1],
      [-1, -0.25, 0.62],
    ],
    n = RING.length,
    S = T.length - 1,
    o = { P: [], N: [], F: [], AO: [] };
  let p = at,
    d = unit(way);
  T.forEach((t, i) => {
    p = onto(f, p);
    const g = unit(gradient(f, ...p, 6e-3)),
      m = unit(gradient(form, ...p, 6e-3));
    d = unit(add(d, g, -dot(d, g)));
    const s = unit(cross(g, d)),
      w = i === S ? 0 : Math.sin(Math.min(1, 0.35 + t * 2) * 1.57) * Math.sqrt(1 - t ** 2.6);
    for (const [x, y, light] of i < S ? RING : [[0, 0.2, 0.8]]) {
      o.P.push(...p.map((v, k) => v + s[k] * x * w * wide + g[k] * y * high * (0.4 + 0.6 * w)));
      o.N.push(...unit(m.map((v, k) => v + s[k] * x * 0.3)));
      o.AO.push(light * (0.78 + 0.22 * Math.min(1, t / 0.4)));
    }
    if (i === S) return;
    const a = hook * (T[i + 1] - t) * (0.5 + t);
    d = unit(d.map((v, k) => v * Math.cos(a) + s[k] * Math.sin(a)));
    p = add(p, d, len * (T[i + 1] - t));
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j,
        b = a + 1;
      if (i < S - 1) o.F.push(a, b, a + n, b, b + n, a + n);
      else o.F.push(a, b, S * n);
    }
  });
  return o;
}
/**
 * Many locks as one thing. all: their clay together. of(kind): where one kind shows, up to the groove between two locks.
 * soaked(kind): how much further than its neighbours the lock here is stained, so a stain steps from lock to lock
 */
export function wool(list, k) {
  const at = [NaN, 0, 0],
    near = {},
    soak = {};
  const look = (x, y, z) => {
    if (at[0] === x && at[1] === y && at[2] === z) return;
    (at[0] = x), (at[1] = y), (at[2] = z);
    for (const n in near) (near[n] = 9), (soak[n] = 0);
    for (const l of list) {
      const d = l.f(x, y, z);
      if (d < near[l.kind]) (near[l.kind] = d), (soak[l.kind] = l.soak || 0);
    }
  };
  for (const l of list) near[l.kind] = 9;
  return {
    all: (x, y, z) => {
      let d = 9;
      for (const l of list) d = smin(d, l.f(x, y, z), k);
      return d;
    },
    of:
      (kind, reach = 0.004) =>
      (x, y, z) => {
        look(x, y, z);
        let other = reach;
        for (const n in near) if (n !== kind && near[n] < other) other = near[n];
        return near[kind] - other;
      },
    soaked: (kind) => (x, y, z) => (look(x, y, z), soak[kind]),
  };
}
/**
 * Places all over the clay, none too close to another. box: where to look, apart(x, y, z): how far apart they are there, 0 for nowhere
 */
export function spread(f, box, apart, r, tries = 9000) {
  const out = [];
  for (let i = 0; i < tries; i++) {
    const q = onto(
        f,
        box[0].map((v, k) => r(v, box[1][k])),
      ),
      a = apart(...q);
    if (!a || Math.abs(f(...q)) > 1e-3) continue;
    if (out.every((o) => Math.hypot(o[0] - q[0], o[1] - q[1], o[2] - q[2]) > a)) out.push(q);
  }
  return out;
}
/** the way out from a pole over a ball, turned a little: n: where on the ball, axis: the pole */
export function comb(n, axis, turn = 0) {
  const q = unit(
      add(
        n.map((v) => v * dot(n, axis)),
        axis,
        -1,
      ),
    ),
    s = cross(n, q);
  return q.map((v, i) => v * Math.cos(turn) + s[i] * Math.sin(turn));
}
/** a place on a ball: down from the pole and round it */
export function round(axis, down, about) {
  const u = unit(cross(axis, [1, 0, 0])),
    v = cross(axis, u);
  return axis.map((a, i) => a * Math.cos(down) + Math.sin(down) * (u[i] * Math.cos(about) + v[i] * Math.sin(about)));
}
/** in from outside until it meets the clay */
export function hit(f, c, n, far = 0.3) {
  let s = far;
  for (let i = 0; i < 200; i++) {
    const d = f(...add(c, n, s));
    if (d < 1e-4) return add(c, n, s);
    s -= d * 0.7;
    if (s < 0) return null;
  }
  return add(c, n, s);
}
