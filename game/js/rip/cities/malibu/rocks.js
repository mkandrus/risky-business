// The end of the beach: a pale buff cliff with scrub on it that gets lower towards the sea, and far behind it the point, green and sheer at its end. A cliff you cannot climb, a ledge
// you can, an arch with a way over it and a way through it, and behind the arch a cove with pools.
import { tone, mix, dice, floorOn, holdOn } from '../kit/draw.js';
import { C } from './look.js';
import { sandAt } from './ground.js';
import { LEDGE } from './plan.js';
const { PI, sin, cos, hypot, atan2, max, min, floor, sqrt, abs } = Math;
/** a number between 0 and 1 that belongs to a corner: whoever shares the corner gets the same one */
const at = (a, b, c = 0) => {
  const v = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - floor(v);
};
const tri = (out, a, b, c, col, o) => out.poly([a, b, c], { m: 'wall', c: col, s: null, ...o });
/** four corners that need not lie in one plane, turning left as you look at them */
const quad = (out, a, b, c, d, col, o) => (tri(out, a, b, c, col, o), tri(out, a, c, d, col, o));
/** a line of points cut into pieces about `step` long. Every point keeps its extra numbers */
const cut = (pts, step) => {
  const L = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) L.push(a.map((v, q) => v + ((b[q] - v) * k) / n));
  }
  return [...L, pts.at(-1)];
};
const normal = (L, i, closed) => {
  const n = L.length,
    a = L[closed ? (i + n - 1) % n : max(0, i - 1)],
    b = L[closed ? (i + 1) % n : min(n - 1, i + 1)],
    l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
};
// ---------------------------------------------------------------- rock that one stands close to
const same = (a, b) => abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) < 0.012;
/** a flat piece, whatever is left of it: corners that lie on each other are dropped */
const bit = (out, p, c, o) => {
  const l = p.filter((v, i) => !same(v, p[(i + 1) % p.length]));
  for (let i = 1; i < l.length - 1; i++) tri(out, l[0], l[i], l[i + 1], c, o);
};
/** the beds of this coast, one list for every rock, so that they go on from one to the next: [from, to, how far back, colour] */
const BEDS = (() => {
  const L = [],
    r = dice(29),
    K = [[C.rock, 0], [C.rock2, 0.1], [C.rock4, -0.04], [tone(C.rock3, -0.16), 0.2], [C.rock, 0.02], [mix(C.rock2, '#d99a78', 0.35), 0.12], [tone(C.rock2, -0.08), 0.05]]; // prettier-ignore
  for (let y = -1.2, i = 0; y < 16; i++) {
    const [c, back] = K[i % 7],
      thin = i % 7 === 3,
      h = thin ? r.in(0.09, 0.15) : r.in(0.5, 1.25);
    L.push([y, y + h, back + r.in(0, 0.12), tone(c, r.in(-0.05, 0.05))]);
    y += h;
  }
  return L;
})();
const step = (a, b, v) => ((v = max(0, min(1, (v - a) / (b - a)))), v * v * (3 - 2 * v));
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/**
 * A wall of rock along L = [[x, z, top, foot], ..], left to right as you look at it. closed: it comes back to its beginning.
 * o: back(f, i) how far it leans back at a share of its height, tilt: the beds rise by so much for a metre along it, wet: so high it is dark from
 * the sea, hollow: how many hollows (0 to 1), rough: how uneven, lip: how far back the uppermost bed stands. Gives the ring of its upper and lower edge
 */
function wallOf(out, L, closed, o = {}) {
  const seed = o.seed || 1,
    rough = o.rough ?? 1,
    P = [];
  // where a crack runs down there are three points instead of one
  L.forEach((p, i) => {
    const [nx, nz] = normal(L, i, closed),
      e = ((at(i, seed, 1) - 0.5) * 0.4 + 0.16 * sin(i * 0.9 + seed) + 0.1 * sin(i * 2.3 + seed)) * rough,
      q = (d, b, deep) => P.push({ x: p[0] + nz * d, z: p[1] - nx * d, h: p[2], y0: p[3] ?? -0.4, nx, nz, b, deep });
    if (at(i, seed, 2) < (o.cracks ?? 0.3) && (closed || (i && i < L.length - 1))) q(-0.09, e, 0), q(0, e + 0.3 + 0.2 * at(i, seed, 4), 1), q(0.09, e, 0); // prettier-ignore
    else q(0, e, 0);
  });
  const n = P.length,
    m = closed ? n : n - 1;
  let run = 0;
  P.forEach((p, i) => ((p.t = run * (o.tilt || 0)), (run += i < n - 1 ? hypot(P[i + 1].x - p.x, P[i + 1].z - p.z) : 0)));
  if (closed) P.forEach((p) => (p.t = (p.x * 0.6 + p.z) * (o.tilt || 0))); // a ring has no beginning: the beds lean as one plane
  const pos = (i, y, off, j) => {
    const p = P[i],
      f = (y - p.y0) / max(0.01, p.h - p.y0),
      // the upper edge is one line whatever bed it is cut from, or two neighbours leave a slit between them
      q = p.b + off + (o.back ? o.back(f, i) : 0) + (at(i, y > p.h - 0.001 ? 99 : j, seed) - 0.5) * 0.13 * rough;
    return [p.x - p.nx * q, y, p.z - p.nz * q];
  };
  // a bed stands out for a few metres and then is lost again in the rock
  const offAt = (i, j) => BEDS[j][2] * (o.amp ?? 1) * step(0.2, 0.8, 0.5 + 0.5 * sin(i * 0.55 + j * 2.7 + seed) + 0.3 * (at(i, j, seed) - 0.5)); // prettier-ignore
  const last = [],
    foot = []; // the lowest corners of every stretch: where a ceiling begins
  for (let i = 0; i < m; i++) {
    const k = (i + 1) % n,
      [p, q] = [P[i], P[k]];
    let was = null;
    for (let j = 0; j < BEDS.length; j++) {
      // a bed stands out for a few metres and then is lost again in the rock
      const [a, b, , c] = BEDS[j],
        cl = (v, w) => max(w.y0, min(w.h, v + w.t)),
        [a0, a1, b0, b1] = [cl(a, p), cl(a, q), cl(b, p), cl(b, q)];
      if (b0 - a0 < 0.004 && b1 - a1 < 0.004) continue;
      // each corner decides for itself, or two neighbours leave a slit between them
      const [t0, t1] = [b0 >= p.h - 0.001, b1 >= q.h - 0.001],
        top = t0 && t1,
        F = t0 ? (o.lip ?? 0.05) : offAt(i, j),
        F2 = t1 ? (o.lip ?? 0.05) : offAt(k, j),
        A = pos(i, a0, F, j), B = pos(k, a1, F2, j), D = pos(k, b1, F2, j), E = pos(i, b0, F, j); // prettier-ignore
      foot[i] ||= [A, B];
      if (was) {
        // the step between two beds: pale where it looks up, dark where it hangs over
        const up = F + at(i, j, seed) * 0.13 > was[2] + at(i, was[3], seed) * 0.13;
        bit(out, up ? [was[0], was[1], B, A] : [A, B, was[1], was[0]], up ? tone(C.rock4, 0.12) : tone(C.rock3, -0.55), { two: 1 }); // prettier-ignore
      }
      was = [E, D, F, j];
      const dark = p.deep || q.deep ? [-0.5, -0.05, -0.24, 0.03, -0.08][floor(at(i >> 2, j, seed + 11) * 5)] : 0,
        col = tone(c, (at(i >> 1, 3, seed) - 0.5) * 0.2 + (at(i, j, seed + 2) - 0.5) * 0.05 + dark),
        wide = hypot(p.x - q.x, p.z - q.z);
      if (o.wet === undefined) bit(out, [A, B, D, E], col);
      else {
        // as high as the water splashes it is dark, and darkest at the bottom. The edge wanders from point to point
        const w = (v, u, lo, hi) => max(0, min(1, (o.wet + u + 0.3 * (at(v, 5, seed) - 0.5) - lo) / max(0.01, hi - lo)));
        let [l0, l1] = [A, B];
        for (const [u, t] of [[-0.4, -0.42], [0, -0.2], [9, 9]]) {
          const [h0, h1] = [lerp(A, E, w(i, u, a0, b0)), lerp(B, D, w(k, u, a1, b1))];
          bit(out, [l0, l1, h1, h0], t > 1 ? col : tone(C.rock3, t + dark * 0.5));
          (l0 = h0), (l1 = h1);
        }
      }
      if (!dark && wide > 0.4 && !(a0 < (o.wet ?? -9) + 0.2) && min(b0 - a0, b1 - a1) > 0.4 && at(i >> 2, j >> 1, seed + 7) < (o.hollow ?? 0.1) && at(i, j, 31) < 0.7) {
        // hollows the wind and the salt have made: round ones of all sizes close together, the light on their lower lip
        const on = (u, v, e) => lerp(lerp(A, B, u), lerp(E, D, u), v).map((w, z) => w + [p.nx, 0, p.nz][z] * e),
          m = at(i, j, 21) < 0.3 ? 2 : 1;
        for (let w = 0; w < m; w++) {
          const u0 = m > 1 ? 0.28 + 0.44 * w : 0.5 + 0.2 * (at(i, j, 22) - 0.5),
            v0 = 0.35 + 0.34 * at(i, j, 23 + w),
            ru = min(m > 1 ? 0.2 : 0.36, (0.05 + 0.3 * at(i, j, 25 + w) ** 2) / wide),
            rv = min(0.3, (0.05 + 0.13 * at(i, j, 27 + w)) / (b0 - a0)),
            blobAt = (k, du, dv, e) => Array.from({ length: 9 }, (_, z) => {
              const t = (z / 9) * 2 * PI, l = k * (0.82 + 0.3 * at(z, i, j + w)); // prettier-ignore
              return on(u0 + du * ru + cos(t) * ru * l, v0 + dv * rv + sin(t) * rv * l, e);
            }); // prettier-ignore
          for (const [k, du, dv, e, t] of [[1.15, 0, -0.1, 0.014, 0.14], [1, 0, 0, 0.022, 0.02], [0.66, 0.08, 0.2, 0.03, -0.2]]) bit(out, blobAt(k, du, dv, e), tone(t > 0 ? col : C.rock3, t), { m: 'mark' }); // prettier-ignore
        }
      }
      if (top) break;
    }
    if (was) last.push([was[0], was[1]]);
  }
  /** what feet and hands meet: the same corners as the eye sees, at these shares of the height */
  const solid = (levels) => {
    const v = [], ix = [], R = levels.length; // prettier-ignore
    P.forEach((p, i) => levels.forEach((f) => v.push(pos(i, p.y0 + (p.h - p.y0) * f, 0.05, 99))));
    for (let i = 0; i < m; i++) for (let j = 0; j < R - 1; j++) { const a = i * R + j, b = ((i + 1) % n) * R + j; ix.push(a, b, b + 1, a, b + 1, a + 1); } // prettier-ignore
    if (closed) {
      const c = v.length, h = P[0].h; // prettier-ignore
      v.push([P.reduce((s, p) => s + p.x, 0) / n, h, P.reduce((s, p) => s + p.z, 0) / n]);
      for (let i = 0; i < n; i++) ix.push(i * R + R - 1, ((i + 1) % n) * R + R - 1, c);
    }
    out.skin(v, ix, { s: 'stone' });
  };
  return { top: last, P, foot, solid };
}
/** a flat shape of any outline as triangles: ears are cut off one after the other */
function plateOf(out, pts, y, col, o) {
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
    turn = pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0) > 0 ? 1 : -1;
  let L = pts.filter((p, i) => hypot(p[0] - pts[(i + 1) % pts.length][0], p[1] - pts[(i + 1) % pts.length][1]) > 0.004);
  while (L.length > 2) {
    const n = L.length;
    let k = L.findIndex((b, i) => {
      const [a, c] = [L[(i + n - 1) % n], L[(i + 1) % n]];
      return cross(a, b, c) * turn > 1e-7 && !L.some((p) => p !== a && p !== b && p !== c && cross(a, b, p) * turn >= 0 && cross(b, c, p) * turn >= 0 && cross(c, a, p) * turn >= 0); // prettier-ignore
    });
    if (k < 0) k = 0;
    const t = [L[(k + n - 1) % n], L[k], L[(k + 1) % n]];
    if (abs(cross(...t)) > 1e-6) floorOn(out, t, col, y, o);
    L = L.filter((_, i) => i !== k);
  }
}
/** pieces that have come down: many small ones close to the foot, a few larger */
export function rubble(out, x, z, w, n, seed = 1, o = {}) {
  const r = dice(seed + 50);
  for (let i = 0; i < n; i++) {
    const k = r() ** 2.2,
      s = 0.07 + 0.3 * k,
      a = r() * 2 * PI,
      d = w * sqrt(r()),
      [u, v] = [x + cos(a) * d, z + sin(a) * d * (o.flat || 0.6)],
      y = o.y ?? sandAt(u, v),
      m = 5,
      t = r() * 6,
      c = tone(r.of([C.rock, C.rock2, C.rock4, C.rock3]), r.in(-0.08, 0.08) - (o.wet ? 0.3 : 0)),
      ring = (q, h) => Array.from({ length: m }, (_, e) => [u + sin((e / m) * 2 * PI + t) * s * q * (0.75 + 0.5 * at(e, i, seed)), y + h, v + cos((e / m) * 2 * PI + t) * s * q * (0.75 + 0.5 * at(e, i, seed))]), // prettier-ignore
      A = ring(1, -0.05),
      B = ring(0.72, s * r.in(0.6, 1.1));
    for (let e = 0; e < m; e++) bit(out, [A[e], A[(e + 1) % m], B[(e + 1) % m], B[e]], tone(c, (e % 3) * 0.06 - 0.06));
    bit(out, B, tone(c, 0.3));
  }
}
/** share of the height, metres back from the foot. Steep faces with narrow steps between them */
const FACE = [[-0.08, -0.2], [0.1, 0.05], [0.13, 0.1], [0.2, 0.32], [0.28, 0.5], [0.36, 0.66], [0.42, 0.9], [0.5, 1.02], [0.58, 1.2], [0.65, 1.5], [0.72, 1.66], [0.8, 1.9], [0.9, 2.3], [1, 3.1]]; // prettier-ignore
/** the bands of a cliff from its foot up: few and close to each other, so that one sees the gullies and not the layers */
const BAND = [C.rock2, C.rock2, C.rock, C.rock, C.rock, C.rock, C.rock4, C.rock4, C.rock, C.rock, C.rock, C.rock4, C.rock2];
/**
 * A cliff far away, only drawn, along a line of [x, z, height], from left to right as you look at it. o: step, foot(x, z), tilt: how the layers run,
 * cap: how far the grass on top reaches back, up: how much it rises there, far: 1 only drawn
 */
export function cliff(out, pts, o = {}) {
  const L = cut(pts, o.step || 1.7),
    foot = o.foot || (() => 0),
    F = o.face || FACE,
    k = o.k || 1,
    P = L.map(([x, z, h], i) => {
      const [nx, nz] = normal(L, i),
        bulge = ((i % 2 ? 0.95 : -0.45) + (at(i, 1) - 0.5) * 1.2) * k;
      return F.map(([f, back], j) => {
        const b = back * k + bulge + (at(i, j, 2) - 0.5) * 0.36 * k;
        return [x - nx * b, foot(x, z) + h * f + (f > 0.05 && f < 1 ? (o.tilt || 0) * i * h * 0.1 + (at(i, j, 3) - 0.5) * 0.05 * h : f === 1 ? (at(i, 9) - 0.5) * 0.09 * h : 0), z - nz * b]; // prettier-ignore
      });
    });
  for (let i = 0; i < L.length - 1; i++)
    for (let j = 0; j < F.length - 1; j++) {
      const g = o.green?.(L[i][0], L[i][1]) ?? 2,
        c = F[j][0] + (at(i, 8) - 0.5) * 0.24 > g ? tone(j < 8 ? C.leaf : C.moss, (at(i, 2, 6) - 0.5) * 0.14 + (at(i, j, 6) - 0.5) * 0.08 - (o.far ? 0.06 : 0)) : tone(BAND[j], (at(i, 3, 5) - 0.5) * 0.16 + (at(i, j, 5) - 0.5) * 0.06); // prettier-ignore
      quad(out, P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1], c);
    }
  if (o.cap)
    for (let i = 0; i < L.length - 1; i++) {
      const e = F.length - 1,
        lip = (q, i) => {
          const [nx, nz] = normal(L, i);
          return [q[0] + nx * 0.25, q[1] + 0.05, q[2] + nz * 0.25];
        },
        back = (i, d, u) => {
          const [nx, nz] = normal(L, i),
            q = P[i][e];
          return [q[0] - nx * d, q[1] + u + (at(i, 4, d) - 0.5) * (o.far ? 0.2 : 0.8), q[2] - nz * d];
        },
        [a, b] = [lip(P[i][e], i), lip(P[i + 1][e], i + 1)],
        m0 = back(i, o.cap * 0.4, (o.up || 0) * 0.55),
        m1 = back(i + 1, o.cap * 0.4, (o.up || 0) * 0.55),
        c = o.far ? C.moss : [C.hill, C.hill2, C.hill3][floor(at(i, 6) * 3)],
        low = (q) => [q[0], q[1] - 0.45, q[2]];
      quad(out, low(a), low(b), b, a, tone(C.moss, -0.12));
      quad(out, a, b, m1, m0, c);
      quad(out, m0, m1, back(i + 1, o.cap, o.up || 0), back(i, o.cap, o.up || 0), o.far ? C.leaf : [C.hill2, C.hill, C.hill2][floor(at(i, 7) * 3)]); // prettier-ignore
    }
}
/** a boulder with a level top to stand on. r: [x, z] radii, h its top over y. o: c, n corners, moss: 1, yaw. No two sides are alike */
export function boulder(out, x, y, z, [rx, rz], h, seed = 1, o = {}) {
  const n = o.n || 7,
    dx = (at(seed, 1) - 0.5) * 0.3,
    dz = (at(seed, 2) - 0.5) * 0.3,
    R = [[1.0, -0.35], [1.04, 0.26 * h], [0.95, 0.66 * h], [0.8, 0.9 * h], [0.62, h]], // prettier-ignore
    P = R.map(([r, v], j) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 2 * PI + (o.yaw || seed) + (at(i, seed) - 0.5) * 0.55,
          q = r * (0.8 + 0.34 * at(i, seed, 2) + 0.12 * at(i, seed, j + 3)),
          k = j / 4;
        return [x + (sin(a) * q + dx * k) * rx, y + v + (j && j < 4 ? (at(i, seed, 9) - 0.55) * 0.3 * h * (j === 3 ? 0.35 : 1) : 0), z + (cos(a) * q + dz * k) * rz]; // prettier-ignore
      }),
    ),
    c = o.c || C.rock,
    ring = P[1].map(([u, , w]) => [u, w, y + h, y - 0.35]);
  const { top, solid } = wallOf(out, ring, true, { seed, tilt: (at(seed, 6) - 0.5) * 0.5, back: (f) => min(rx, rz) * (0.5 * max(0, f - 0.3) ** 1.4 + 0.1 * max(0, 0.25 - f)), cracks: 0.22, hollow: h > 1.4 ? 0.08 : 0, rough: 0.55, amp: 0.3, wet: o.wet }); // prettier-ignore
  // its top: a few flat pieces that meet a little off the middle
  const mid = [x + dx * rx * 0.6, y + h + 0.01, z + dz * rz * 0.6];
  top.forEach(([a, b], i) => bit(out, [a, b, mid], o.moss && at(i, seed, 3) < 0.6 ? C.moss : tone(c, 0.3 + 0.1 * at(i >> 1, seed)), { m: 'ground' })); // prettier-ignore
  solid([0, 0.6, 1]);
}
/** a block of layers with a level top one can walk on. loop: [[x, z], ..] turning so that its outside is on the right hand's front, as cliff() */
export function block(out, loop, h, o = {}) {
  const L = cut([...loop, loop[0]], o.step || 1.0).slice(0, -1),
    n = L.length,
    y = o.y || 0,
    m = [0, 1].map((k) => L.reduce((a, p) => a + p[k], 0) / n);
  const { top, solid } = wallOf(out, L.map(([x, z]) => [x, z, y + h, y - 0.4]), true, { seed: o.seed || 4, tilt: o.tilt ?? 0.05, lip: 0.05, wet: o.wet, hollow: o.hollow ?? 0.12, back: (f) => 0.12 - 0.22 * max(0, 0.3 - f) }); // prettier-ignore
  // its top: one plate, and flat on it a second tone further in, which keeps away from the edge
  const c = o.top || tone(C.rock4, 0.2),
    rim = top.map(([a]) => [a[0], a[2]]);
  plateOf(out, rim, y + h, c);
  if (!o.top) {
    const N = 22,
      far = (t) => {
        const [u, v] = [cos(t), sin(t)];
        let d = 99;
        rim.forEach((p, i) => {
          const q = rim[(i + 1) % rim.length], e = [q[0] - p[0], q[1] - p[1]], w = u * e[1] - v * e[0]; // prettier-ignore
          if (abs(w) < 1e-9) return;
          const s = ((p[0] - m[0]) * e[1] - (p[1] - m[1]) * e[0]) / w, k = ((p[0] - m[0]) * v - (p[1] - m[1]) * u) / w; // prettier-ignore
          if (s > 0 && k >= 0 && k <= 1) d = min(d, s);
        });
        return d;
      },
      R = Array.from({ length: N }, (_, i) => { const t = (i / N) * 2 * PI, l = far(t) * (0.6 + 0.2 * at(i, 2, h)); return [m[0] + cos(t) * l, m[1] + sin(t) * l]; }); // prettier-ignore
    R.forEach((p, i) => floorOn(out, [m, p, R[(i + 1) % N]], tone(C.rock, 0.1 + 0.1 * at(i >> 2, 7)), y + h + 0.008, { m: 'mark' }));
  }
  solid([0, 0.5, 1]);
  // fingers fit on its edge, wherever there is air under it
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i],
      b = loop[(i + 1) % loop.length],
      l = hypot(b[0] - a[0], b[1] - a[1]);
    if (o.holds?.includes(i)) out.in(a[0], y, a[1], atan2(-(b[1] - a[1]), b[0] - a[0]), (q) => holdOn(q, 0.2, l - 0.2, h, -0.08)); // prettier-ignore
  }
}
/** a wall of rock with a gate the sea has made: from a to b, w thick, h high (a list along it), the gate from s0 to s1 metres, its top at y */
export function arch(out, a, b, w, H, [s0, s1, y]) {
  const l = hypot(b[0] - a[0], b[1] - a[1]);
  out.in(a[0], 0, a[1], atan2(-(b[1] - a[1]), b[0] - a[0]), (q) => {
    const S = [0];
    for (let s = 0; s < l - 0.01; ) {
      s = min(l, s + (s >= s0 - 0.01 && s < s1 - 0.01 ? (s1 - s0) / 6 : 1.1));
      if (S.at(-1) < s0 && s > s0) s = s0;
      S.push(s);
    }
    const m = (s0 + s1) / 2,
      r = (s1 - s0) / 2,
      low = (s) => (s < s0 - 1e-3 || s > s1 + 1e-3 ? -0.6 : max(-0.6, y * sqrt(max(0, 1 - abs((s - m) / r) ** 2.4)) - (abs(s - m) > r - 0.02 ? 0.6 : 0))), // prettier-ignore
      top = (s) => {
        const t = (s / l) * (H.length - 1),
          i = min(H.length - 2, floor(t));
        return H[i] + (H[i + 1] - H[i]) * (t - i);
      },
      row = (s, i, side) => {
        const u = low(s),
          t = top(s);
        return [0, 0.3, 0.64, 1].map((f, j) => {
          const d = w / 2 + (j === 3 ? -0.12 : 0.1 + (at(i, j, side + 3) - 0.5) * 0.34 + (j === 0 ? 0.1 : 0));
          return [s, u + (t - u) * f, side * d];
        });
      },
      A = S.map((s, i) => row(s, i, 1)),
      B = S.map((s, i) => row(s, i, -1)),
      v = [],
      ix = [],
      solid = (...p) => {
        const k = v.length;
        v.push(...p);
        ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
      };
    for (let i = 0; i < S.length - 1; i++) {
      solid(A[i][0], A[i + 1][0], A[i + 1][3], A[i][3]);
      solid(B[i + 1][0], B[i][0], B[i][3], B[i + 1][3]);
      solid(A[i][3], A[i + 1][3], B[i + 1][3], B[i][3]);
      if (S[i] >= s0 - 1e-3 && S[i + 1] <= s1 + 1e-3) solid(B[i][0], B[i + 1][0], A[i + 1][0], A[i][0]); // prettier-ignore
    }
    const e = S.length - 1;
    // what one sees: both sides as one ring, finer than what feet meet
    const T = [0];
    for (let s = 0; s < l - 0.01; ) T.push((s = min(l, s + (s >= s0 - 0.35 && s < s1 + 0.1 ? 0.3 : 0.62))));
    const ring = [...T.map((s) => [s, w / 2 + 0.1, top(s), low(s)]), [l + 0.12, 0, top(l), -0.6], ...[...T].reverse().map((s) => [s, -w / 2 - 0.1, top(s), low(s)]), [-0.12, 0, top(0), -0.6]], // prettier-ignore
      n = ring.length;
    const { top: rim, foot } = wallOf(q, ring, true, { seed: 9, tilt: 0.12, lip: 0.06, wet: 0.75, hollow: 0.12, cracks: 0.16, rough: 0.7, back: (f, i) => (f < 0.28 ? -0.5 * (0.28 - f) : 0.1 * f) }); // prettier-ignore
    // the way over it, and its ceiling
    rim.forEach(([a, b], i) => {
      const c = (p) => [p[0], top(max(0, min(l, p[0]))), 0];
      bit(q, [a, b, c(b), c(a)], tone(C.rock4, 0.1 + 0.16 * at(i >> 1, 8)), { m: 'ground' });
    });
    for (let i = 0; i < T.length - 1; i++) {
      const [a, b] = [T[i], T[i + 1]];
      if (low(a) < -0.5 && low(b) < -0.5) continue;
      bit(q, [[a, low(a) + 0.12, -0.35], [b, low(b) + 0.12, -0.35], [b, low(b) + 0.12, 0.4], [a, low(a) + 0.12, 0.4]], tone(C.rock3, -0.22 + 0.1 * at(i, 6)), { m: 'ground', two: 1 }); // prettier-ignore
    }
    // from the lowest corners of both sides up to the middle of the ceiling: no light comes through
    for (const f of foot) {
      if (!f || max(f[0][1], f[1][1]) < -0.4) continue;
      const on = (p) => [max(0, min(l, p[0])), low(max(0, min(l, p[0]))) + 0.12, p[2] > 0 ? 0.4 : -0.35];
      bit(q, [f[0], f[1], on(f[1]), on(f[0])], tone(C.rock3, f[0][2] > 0 ? 0.03 : 0.08), { m: 'ground', two: 1 });
    }
    solid(B[0][0], A[0][0], A[0][3], B[0][3]);
    solid(A[e][0], B[e][0], B[e][3], A[e][3]);
    q.skin(v, ix, { s: 'stone' });
  });
}
/** a pool the tide has left in the rock */
export function pool(out, x, y, z, a, b, seed = 1) {
  const ring = (k, h) =>
    Array.from({ length: 12 }, (_, i) => {
      const t = (i / 12) * 2 * PI,
        l = k * (1 + 0.12 * sin(2 * t + seed) + 0.08 * sin(3 * t - seed));
      return [x + cos(t) * a * l, z + sin(t) * b * l, h];
    });
  floorOn(out, ring(1.16, 0), tone(C.rock3, -0.1), y + 0.006);
  floorOn(out, ring(1, 0), '#2f9fb0', y + 0.012);
  floorOn(out, ring(0.72, 0), '#1f7f9c', y + 0.018);
  floorOn(out, ring(0.34, 0).map(([u, v]) => [u - a * 0.32, v + b * 0.22]), '#8fe0da', y + 0.024);
}
/** all of it. The far part of the headland runs out into the water */
export function headland(out) {
  // low at the road, so that the hills look over it, highest over the ledge, low again at the water
  const F = [[-20.9, 14.6, 3.0], [-21.3, 9, 4.6], [-21.7, 3, 8.8], [-22.2, -7, 8.8], [-21.9, -13, 7.0], [-22, -20, 4.6]], // prettier-ignore
    L = cut(F, 1.05).map(([x, z, h], i) => [x, z, h * (0.94 + 0.12 * at(i >> 1, 9)), -0.5]),
    { top, solid } = wallOf(out, L, false, { seed: 2, tilt: -0.035, rough: 2.1, cracks: 0.4, hollow: 0.13, wet: -0.2, back: (f, i) => f * f * 1.9 + (f > 0.55 ? 0.5 : 0) + 0.5 * sin(i * 0.5) }); // prettier-ignore
  // the grass above, and the land behind it
  top.forEach(([a, b], i) => {
    const g = (p, d, u) => [p[0] - d, p[1] + u, p[2]],
      k = (n) => (at(i, n) - 0.5) * 0.5;
    bit(out, [g(a, -0.2, -0.3), g(b, -0.2, -0.3), g(b, -0.2, 0.08), g(a, -0.2, 0.08)], tone(C.moss, -0.15));
    bit(out, [g(a, -0.2, 0.08), g(b, -0.2, 0.08), g(b, 4, 0.9), g(a, 4, 0.9)], tone([C.hill, C.hill2, C.moss][floor(at(i >> 1, 6) * 3)], k(1) * 0.2)); // prettier-ignore
    bit(out, [g(a, 4, 0.9), g(b, 4, 0.9), g(b, 13, 2.4), g(a, 13, 2.4)], tone([C.hill2, C.hill][i >> 2 & 1], k(2) * 0.2));
    // and down again on its far side
    const w = (p) => [p[0] - 27, 1.1, p[2]];
    for (const [e, f, h] of [[(p) => g(p, 13, 2.4), (p) => g(p, 19, 1.2), 0], [(p) => g(p, 19, 1.2), w, 0.06]]) bit(out, [e(a), e(b), f(b), f(a)], tone(C.hill2, h + k(3) * 0.1)); // prettier-ignore
  });
  // its end towards the road: from the grass down behind the low wall, or one looks under the hill at the sea
  const [ex, ey, ez] = top[0][0],
    down = [[-0.7, -0.6], [-0.2, 0.08], [1.4, 0.4], [4, 0.9], [8.5, 1.65], [13, 2.4], [19, 1.2], [27, -1.9]].map(([d, u]) => [ex - d, ey + u]); // prettier-ignore
  for (let i = 0; i < down.length - 1; i++) {
    const [[x1, y1], [x0, y0]] = [down[i], down[i + 1]],
      c = i < 2 ? tone(C.rock, -0.05) : tone(C.hill2, 0.05 * (at(i, 3) - 0.5));
    out.poly([[x0, 0.9, ez], [x1, 0.9, ez], [x1, y1, ez], [x0, y0, ez]], { m: 'wall', c, s: null });
  }
  solid([0, 0.3, 0.6, 1]);
  // hollows at its foot, and what has come down
  rubble(out, -20.6, 12.0, 1.1, 14, 1), rubble(out, -20.9, -10.6, 0.7, 10, 2), rubble(out, -15.2, 2.4, 1.0, 12, 3), rubble(out, -14.6, -5.6, 0.9, 13, 4); // prettier-ignore
  rubble(out, -12.6, -8.0, 0.8, 9, 5), rubble(out, -12.2, -15.4, 1.0, 16, 6, { wet: 1 }), rubble(out, -16.6, -11.4, 0.7, 8, 7, { wet: 1 }), rubble(out, -15.9, 9.6, 0.8, 9, 8); // prettier-ignore
}
export function point(out) {
  cliff(out, [[-22, -20, 4.8], [-31, -29, 4.6], [-42, -40, 6.4], [-49, -54, 12], [-51, -68, 19], [-48, -80, 24], [-45, -90, 25], [-53, -98, 23], [-74, -94, 13]], { cap: 9, up: 2.4, far: 1, step: 3, k: 1.5, green: (x, z) => (z < -78 ? 0.95 : z < -66 ? 0.6 : 0.22), foot: () => -0.6 }); // prettier-ignore
  // what the sea has cut off
  boulder(out, -41, -0.6, -93, [3.0, 2.6], 4.4, 3);
  boulder(out, -37.5, -0.6, -91, [1.8, 1.6], 2.2, 5);
  boulder(out, -44, -0.6, -98, [2.0, 1.8], 1.6, 8, { c: C.rock2 });
}
/** the ledge: a block before the cliff, a way up to it at its southern end, stones to climb at its foot */
export function ledge(out) {
  block(out, [[-21.6, -8.4], [-15.4, -8.4], [-14.7, -4.2], [-15.6, 0.4], [-16.0, 3.6], [-21.6, 3.6]].reverse(), LEDGE, { holds: [1, 2, 3], seed: 3 }); // prettier-ignore
  // long cracks run over it, and small stones lie where the wind has left them
  for (const L of [[[-20.4, -7.6], [-18.9, -5.9], [-18.6, -4.2], [-17.0, -2.6]], [[-18.6, -4.2], [-19.6, -2.0], [-19.4, 0.4]], [[-17.0, -2.6], [-16.4, -0.4], [-17.2, 1.6], [-16.8, 3.2]]]) // prettier-ignore
    for (let i = 0; i < L.length - 1; i++) {
      const [a, b] = [L[i], L[i + 1]],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        w = [i ? 0.045 : 0.01, i < L.length - 2 ? 0.045 : 0.01],
        u = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      floorOn(out, [[a[0] - u[0] * w[0], a[1] - u[1] * w[0]], [a[0] + u[0] * w[0], a[1] + u[1] * w[0]], [b[0] + u[0] * w[1], b[1] + u[1] * w[1]], [b[0] - u[0] * w[1], b[1] - u[1] * w[1]]], tone(C.rock3, -0.12), LEDGE + 0.022); // prettier-ignore
    }
  rubble(out, -19.6, -5.4, 1.2, 9, 21, { y: LEDGE }), rubble(out, -17.0, 0.6, 0.9, 7, 22, { y: LEDGE });
  // the trail: steps of rock and old timber
  const n = 13;
  for (let i = 0; i < n; i++) {
    const y = (LEDGE * (i + 1)) / (n + 1),
      z = 9.6 - i * 0.46;
    // on the cliff's side they go on into the rock: a slot there swallowed people
    out.span([-21.2, -0.4, z - 0.46], [-17.0, y, z], { m: 'wall', c: i % 2 ? C.rock : C.rock2, cap: tone(C.rock4, 0.2), s: 'stone', skip: 'yz' }); // prettier-ignore
    out.box([-18.1, y - 0.04, z - 0.03], [2.3, 0.14, 0.13], { m: 'wall', c: C.wood, cap: tone(C.wood, 0.25), s: null, roll: (at(i, 3) - 0.5) * 0.03 }); // prettier-ignore
  }
  // rock on both sides of it
  boulder(out, -16.1, sandAt(-16.1, 5.4), 5.0, [1.25, 1.5], 1.7, 11);
  boulder(out, -16.1, 0.1, 7.9, [1.05, 1.1], 0.95, 12, { c: C.rock2 });
  boulder(out, -20.4, 0.3, 8.6, [1.3, 2.4], 1.9, 13, { moss: 1 });
  boulder(out, -20.3, 0.3, 5.2, [1.2, 1.9], 3.2, 14);
  // the children's way up: three stones, each a jump higher
  boulder(out, -12.6, 0, -1.6, [1.15, 1.0], 0.85, 21);
  boulder(out, -13.7, 0, -3.6, [1.2, 1.15], 1.9, 22, { c: C.rock2 });
  boulder(out, -12.3, 0, -5.0, [0.7, 0.6], 0.5, 23, { c: C.rock4 });
}
/** the arch, and the cove behind it */
export function cove(out) {
  arch(out, [-14.6, -7.2], [-13.6, -16.4], 2.3, [LEDGE, 3.7, 4.2, 4.3, 3.7, 2.7], [2.4, 5.4, 2.75]);
  boulder(out, -13.2, -0.8, -18.1, [1.4, 1.5], 2.2, 31, { c: C.rock2, wet: 0.7 });
  boulder(out, -11.4, -0.5, -16.9, [0.8, 0.9], 1.0, 32, { wet: 0.6 });
  // flat rock with pools in it
  block(out, [[-20.9, -16.2], [-17.2, -16.6], [-16.1, -14.4], [-17.0, -12.7], [-20.9, -12.9]].reverse(), 0.62, { y: -0.2, step: 0.8, wet: 0.3, seed: 6, hollow: 0, top: tone(C.rock2, 0.22) }); // prettier-ignore
  pool(out, -18.9, 0.428, -14.9, 1.15, 0.85, 2);
  pool(out, -17.3, 0.428, -13.9, 0.45, 0.35, 4);
  pool(out, -20.0, 0.428, -13.6, 0.4, 0.36, 7);
}
/**
 * Scrub as it grows on these cliffs: not a cushion but many small stiff bunches of leaves with gaps between them, some of them dead and grey.
 * w, d half its size, h how high, n bunches. c: colours
 */
export function clump(out, x, y, z, w, d, h, n, seed = 1, o = {}) {
  const r = dice(seed * 13 + 7),
    K = o.c || [C.leaf, C.moss, C.leaf2, C.leaf],
    lie = o.lie || ((u, v) => y);
  for (let i = 0; i < n; i++) {
    const a = r() * 2 * PI,
      t = sqrt(r()),
      u = x + cos(a) * w * t,
      v = z + sin(a) * d * t,
      s = h * r.in(0.55, 1.05) * (1 - 0.35 * t),
      c = r() < 0.12 ? '#a89a80' : r.of(K),
      y0 = lie(u, v) - 0.06,
      m = 5;
    for (let k = 0; k < m; k++) {
      const b = (k / m) * 2 * PI + r() * 0.7,
        e = r.in(0.25, 0.95),
        l = s * r.in(0.7, 1.1),
        g = s * 0.26,
        dx = cos(b), dz = sin(b), // prettier-ignore
        p0 = [u, y0, v],
        p1 = [u + dx * l * e * 0.55 - dz * g, y0 + l * (0.62 - 0.2 * e), v + dz * l * e * 0.55 + dx * g],
        p2 = [u + dx * l * e, y0 + l * (1.05 - 0.45 * e), v + dz * l * e],
        p3 = [u + dx * l * e * 0.55 + dz * g, y0 + l * (0.62 - 0.2 * e), v + dz * l * e * 0.55 - dx * g];
      out.poly([p0, p1, p2, p3], { m: 'leaf', c: tone(c, r.in(-0.16, 0.14) + (k % 3 ? 0 : 0.08)), s: null, two: 1, lit: 1 }); // prettier-ignore
    }
    if (o.bloom && r() < 0.4) for (let k = 0; k < 2; k++) out.ball([u + r.in(-0.3, 0.3) * s, y0 + s * r.in(0.8, 1.0), v + r.in(-0.3, 0.3) * s], 0.07, { m: 'thin', c: '#f0c93e', s: null, seg: 4, rings: 3 }); // prettier-ignore
  }
}
/** on the rim, in cracks of the face, at the foot: thick in some places, nothing in others */
export function scrub(out) {
  const rim = (z) => (z > 9 ? 4.6 - (z - 9) * 0.29 : z > 3 ? 8.8 - (z - 3) * 0.7 : z > -7 ? 8.8 : z > -13 ? 8.8 + (z + 7) * 0.3 : 7 + (z + 13) * 0.34), // prettier-ignore
    over = (u, v) => rim(v) + 0.1 + max(0, -24.4 - u) * 0.18;
  for (const [x, z, w, d, h, n, b] of [[-25.2, 11.8, 1.2, 2.0, 1.0, 13, 1], [-24.6, 7.2, 0.9, 1.3, 0.8, 8], [-25.4, 2.2, 1.5, 1.9, 1.3, 17], [-24.8, -1.7, 0.7, 0.8, 0.7, 6, 1], [-25.6, -5.4, 1.5, 2.0, 1.25, 17], [-25.2, -11.3, 1.4, 1.7, 1.1, 14, 1], [-25.0, -16.6, 1.1, 1.9, 0.9, 12], [-28.6, 6, 2.0, 4.0, 1.5, 15], [-28.8, -4, 2.0, 4.0, 1.6, 15], [-28.4, -13, 2.0, 3.4, 1.4, 12]]) // prettier-ignore
    clump(out, x, 0, z, w, d, h, n, z + 40, { lie: over, bloom: b });
  for (const [x, y, z, w, h, n, b] of [[-20.2, 0.1, 13.4, 0.8, 0.75, 9, 1], [-20.7, 0.1, 9.9, 0.4, 0.5, 4], [-22.5, 4.7, 5.4, 0.5, 0.6, 5], [-22.9, 5.5, -2.4, 0.45, 0.6, 4, 1], [-22.6, 4.4, -9.8, 0.4, 0.5, 4], [-20.6, LEDGE, 2.4, 0.55, 0.55, 6, 1], [-20.9, LEDGE, -3.2, 0.4, 0.5, 4], [-20.5, LEDGE, -6.8, 0.5, 0.5, 5, 1]]) // prettier-ignore
    clump(out, x, y, z, w, w * 0.8, h, n, z + 90, { bloom: b });
}
