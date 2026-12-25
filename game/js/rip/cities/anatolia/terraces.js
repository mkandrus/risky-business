// The ground of the place and the faces of its steps: terraces, stairs cut into the stone, the room inside the rock. In the measures of the whole
// place, not of a piece. Pure, runs in node.
import { dice, floorOn, pool, holdOn, shelf, goods, inside, counter, steam } from '../kit/draw.js';
import { wallWith } from '../kit/build.js';
import { C } from './look.js';
import { cliff, sheet, steps, awake, empty, door, HUE, tone, flat, rect, disc, lit, beam } from './rock.js';
import { kilim } from './wool.js';
import { parapet, rail } from './stone.js';
import { sign } from './signs.js';
import { pottery } from './potter.js';
import { glassLamp, brassLamp, sofa, tray } from './things.js';
import { Y, A, B, CC, CW, D, GARDEN, ROOM_IN as I, NICHE as N, POT, STAIR } from './plan.js';
const { PI, sin, cos, abs, min, max, hypot, sign: sgn } = Math;
/** solid ground from corner to corner, its upper side at y */
const block = (out, x0, z0, x1, z1, y, y0 = -4, s = 'floor') => out.hardBox([(x0 + x1) / 2, (y + y0) / 2, (z0 + z1) / 2], [x1 - x0, y - y0, z1 - z0], { s }); // prettier-ignore
const plate = (out, x0, z0, x1, z1, y, c = C.floor) => floorOn(out, rect(x0, z0, x1, z1), c, y);
/** stones somebody has laid by hand, none like the other: each is what is nearer to it than to its neighbours. keep(x, z): 0..1 how likely one lies there */
const flags = (out, x0, z0, x1, z1, y, keep, o = {}) => {
  const r = dice(o.seed || 1),
    s = o.s || 0.92,
    nx = Math.ceil((x1 - x0) / s) + 2,
    nz = Math.ceil((z1 - z0) / s) + 2,
    P = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) P.push([x0 + (i - 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.55) * s, z0 + (j - 0.5 + (r() - 0.5) * 0.55) * s, r(), r()]); // prettier-ignore
  P.forEach(([x, z, a, b], k) => {
    if (x < x0 || x > x1 || z < z0 || z > z1 || a > keep(x, z)) return;
    let Q = [[-s, -s], [s, -s], [s, s], [-s, s]]; // prettier-ignore
    for (let j = -2; j < 3; j++)
      for (let i = -2; i < 3; i++) {
        const q = P[k + j * nx + i];
        if (!q || (!i && !j)) continue;
        const dx = q[0] - x, dz = q[1] - z, l = hypot(dx, dz); // prettier-ignore
        if (l > s * 2.2) continue;
        // cut away what is nearer to the neighbour, and a joint
        const d = l / 2 - 0.028, side = (p) => (p[0] * dx + p[1] * dz) / l - d, R = []; // prettier-ignore
        Q.forEach((p, m) => {
          const n = Q[(m + 1) % Q.length], e = side(p), f = side(n); // prettier-ignore
          if (e <= 0) R.push(p);
          if (e < 0 !== f < 0) R.push([p[0] + ((n[0] - p[0]) * e) / (e - f), p[1] + ((n[1] - p[1]) * e) / (e - f)]);
        });
        Q = R;
      }
    // no stone hangs over an edge
    for (const [ex, ez, d] of o.ends?.(x, z) || []) {
      const e = (p) => (p[0] + x) * ex + (p[1] + z) * ez - d, R = []; // prettier-ignore
      Q.forEach((p, m) => { const n = Q[(m + 1) % Q.length], a = e(p), b = e(n); if (a <= 0) R.push(p); if (a < 0 !== b < 0) R.push([p[0] + ((n[0] - p[0]) * a) / (a - b), p[1] + ((n[1] - p[1]) * a) / (a - b)]); }); // prettier-ignore
      Q = R;
    }
    if (Q.length < 3) return;
    const w = o.worn ? o.worn(x, z) : 0, // many feet: lighter, and all of one colour
      c = tone(w > 0.35 ? C.slab[k % 3 ? 0 : 2] : C.slab[(b * 4) | 0], w > 0.35 ? 0.16 * w : 0),
      lay = (R, c) => R.length > 2 && floorOn(out, R.map((p) => [p[0] + x, p[1] + z]), c, y + 0.006, { m: 'mark' }), // prettier-ignore
      // what is on one side of a line through it: nx nz its direction, d how far out
      side = (R, ex, ez, d) => { const O = []; R.forEach((p, m) => { const n = R[(m + 1) % R.length], e = p[0] * ex + p[1] * ez - d, f = n[0] * ex + n[1] * ez - d; if (e <= 0) O.push(p); if (e < 0 !== f < 0) O.push([p[0] + ((n[0] - p[0]) * e) / (e - f), p[1] + ((n[1] - p[1]) * e) / (e - f)]); }); return O; }, // prettier-ignore
      t = (a * 97 + b * 31) % 1,
      [ux, uz] = [cos(b * 6), sin(b * 6)];
    if (!o.worn || t > 0.21 || w > 0.8) return lay(Q, c);
    if (t < 0.03) return; // one is missing
    if (t < 0.15) {
      // broken long ago: two halves, or three, and one of them has sunk a little
      const A = side(Q, ux, uz, -0.013), B = side(Q, -ux, -uz, -0.013); // prettier-ignore
      lay(A, c);
      if (t < 0.08) lay(side(B, -uz, ux, -0.012), tone(c, -0.12)), lay(side(B, uz, -ux, -0.012), c);
      else lay(B, tone(c, -0.1));
      return;
    }
    // mended with what there was: strips of brick, laid close
    for (let i = -3; i < 3; i++) {
      const S = side(side(Q, ux, uz, (i + 1) * 0.17 - 0.012), -ux, -uz, -i * 0.17 - 0.012);
      for (let j = -2; j < 2; j++) { const e = (i & 1) * 0.16; lay(side(side(S, -uz, ux, (j + 1) * 0.34 + e - 0.012), uz, -ux, -j * 0.34 - e - 0.012), [C.blocks[1], '#b5654a', C.stone, '#c47a5a'][(i * 3 + j + 12) % 4]); } // prettier-ignore
    }
  });
};
/** near a way through these points: 1 on it, 0 from w on */
const along = (pts, w) => (x, z) => {
  let d = 9;
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / l)); // prettier-ignore
    d = min(d, hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - z));
  }
  return min(1, max(0, (w - d) * 1.6));
};
const ringOn = (out, r0, r1, c, y, n = 40) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 0.94) / n) * 2 * PI; floorOn(out, [[cos(a) * r0, sin(a) * r0], [cos(b) * r0, sin(b) * r0], [cos(b) * r1, sin(b) * r1], [cos(a) * r1, sin(a) * r1]], typeof c === 'function' ? c(i) : c, y, { m: 'mark' }); } }; // prettier-ignore
export function ground(out) {
  // the bowl's terrace, and the landing over the garden
  block(out, ...A, Y.a);
  block(out, 5.4, -8.4, 7.1, -6.8, Y.a);
  plate(out, ...A, Y.a);
  plate(out, 5.4, -8.45, 7.1, -6.8, Y.a);
  const way = along([[8, 3.1], [5, 3.4], [2, 5.2], [-3, 5.3], [-7, 4.2]], 1.5), down = along([[4, 4], [5.4, -2], [6.25, -8.4]], 1.0), gate = along([[8.6, 3.1], [6.2, 3.0], [3.8, 2.1], [2.4, 1.2]], 1.25), room = along([[2.0, 2.6], [0.4, 4.2], [-0.35, 6.4]], 0.85); // prettier-ignore
  flags(out, -7.3, -8.4, 8.7, 6.4, Y.a, (x, z) => { const d = hypot(x, z); return d < 2.75 ? 0 : max(way(x, z), down(x, z), d < 4.6 ? 1 : 0.62); }, { worn: (x, z) => max(gate(x, z), 0.75 * room(x, z)),
    ends: (x, z) => { const E = [[1, 0, 8.95], [-1, 0, 7.45]]; if (z < -6.8) return [[1, 0, x > 5.4 && x < 7.1 ? 7.05 : -99], [-1, 0, -5.45], [0, -1, 8.4]]; if (x < 5.9 || x > 6.6) E.push([0, -1, 6.78]); return E; } }); // prettier-ignore
  // the way everybody takes, from the gate to the bowl: the joints are full of dust there
  for (const [x, z, r] of [[7.6, 3.05, 1.0], [6.2, 2.95, 0.95], [4.9, 2.6, 0.9], [3.8, 2.05, 0.85]]) floorOn(out, Array.from({ length: 12 }, (_, i) => { const t = -(i / 12) * 2 * PI; return [x + cos(t) * r * (1 + 0.1 * sin(3 * t + x)), z + sin(t) * r * 0.78 * (1 + 0.12 * sin(2 * t + z * 5))]; }), '#d2a88c', Y.a + 0.003, { m: 'mark' }); // prettier-ignore
  // rings round the bowl, cut into the floor and filled with coloured stone
  ringOn(out, 2.5, 2.68, (i) => (i % 2 ? C.sea : C.lime), Y.a + 0.012, 48);
  ringOn(out, 1.75, 2.42, (i) => C.slab[(i * 7) % 4], Y.a + 0.012, 20);
  // under the rock: the lamp room, the stand, the potter
  block(out, I.x0, 6.6, I.x1, I.z1, Y.a);
  block(out, I.x1, 6.6, 5.5, N.d + 6.6, Y.a);
  block(out, POT.x0, -7, POT.x1, B[1] + POT.d, Y.g);
  for (const x of [POT.x0 + 0.17, POT.x1 - 0.17])
    out.hardBox([x, Y.g + POT.h / 2, -6.88], [0.34, POT.h, 0.5], { s: 'rock' }); // the sides of its opening
  // breakfast: the stair is cut out of it, the potter's cave lies under it
  block(out, B[0], B[1], POT.x0, B[3], Y.b);
  block(out, POT.x1, B[1], -7.5, 3.4, Y.b);
  block(out, POT.x0, B[1] + POT.d, POT.x1, 3.4, Y.b);
  block(out, POT.x0, B[1], POT.x1, B[1] + POT.d, Y.b, Y.g + POT.h);
  block(out, POT.x0, 3.4, -10.6, 5, Y.b);
  // a floor with a corner cut out of it is laid in pieces
  plate(out, B[0] - 3, B[1], -7.5, 3.4, Y.b);
  plate(out, B[0] - 3, 3.4, -10.6, 5, Y.b);
  flags(
    out,
    -16,
    -6.6,
    -7.7,
    4.9,
    Y.b,
    along(
      [
        [-10.9, 4.4],
        [-12.2, 2],
        [-12.4, -3],
        [-14.6, -6.2],
      ],
      1.3,
    ),
    // the stair comes up through a corner of it
    { seed: 8, ends: (x, z) => (z > 3.4 ? (x > -10.6 ? [[1, 0, -99]] : [[1, 0, -10.65]]) : [[1, 0, -7.55], ...(x > -10.9 ? [[0, 1, 3.35]] : [])]) }, // prettier-ignore
  );
  // the upper terrace: over the lamp room its floor is a roof
  block(out, CW[0], CW[1], -11.7, CW[3], Y.c);
  block(out, -10.2, CW[1], -7.5, CW[3], Y.c);
  block(out, -11.7, 8.15, -10.2, CW[3], Y.c);
  block(out, -7.5, 6.6, I.x0, CC[3], Y.c);
  block(out, I.x1, N.d + 6.6, 5.5, CC[3], Y.c);
  block(out, I.x1, 6.6, N.x - N.w / 2, N.d + 6.6, Y.c);
  block(out, N.x + N.w / 2, 6.6, 5.5, N.d + 6.6, Y.c);
  block(out, N.x - N.w / 2, 6.6, N.x + N.w / 2, N.d + 6.6, Y.c, N.h);
  block(out, I.x0, I.z1, I.x1, CC[3], Y.c);
  block(out, I.x0, 6.6, I.x1, I.z1, Y.c, I.h);
  plate(out, -19, 5, -11.7, 8.15, Y.c);
  plate(out, -10.2, 5, -7.5, 8.15, Y.c);
  plate(out, -19, 8.15, -7.5, 14.5, Y.c);
  plate(out, -7.5, 6.6, 5.5, 14.5, Y.c);
  flags(
    out,
    -12,
    8.3,
    5.3,
    14,
    Y.c,
    along(
      [
        [-11, 9],
        [-9, 10.4],
        [0, 10.3],
        [5.4, 9.8],
      ],
      1.35,
    ),
    { seed: 11, ends: () => [[0, -1, -8.2], [1, 0, 5.45]] }, // prettier-ignore
  );
  // arrival
  block(out, ...D, Y.d);
  block(out, 5.5, 6.6, 9.4, 14.5, Y.d);
  plate(out, ...D, Y.d);
  plate(out, 5.63, 6.6, 9, 13, Y.d);
  plate(out, 5.63, 13, 9.4, 14.5, Y.d);
  block(out, 9.3, 13, 16.2, 16, Y.d); // the arches stand on it, and one can step under them
  flags(
    out,
    9.2,
    -6,
    17.4,
    12.6,
    Y.d,
    along(
      [
        [9, 3.1],
        [12, 4],
        [14.4, 7.6],
        [11, 9.8],
      ],
      1.7,
    ),
    { seed: 14, ends: () => [[-1, 0, -9.05]] },
  );
  // the garden: earth, a trodden way
  block(out, ...GARDEN, Y.g);
  out.hardBox([-18.0, 3.2, -10.75], [2.1, 11.5, 7.5], { s: 'rock' }); // beside the stair the rock begins: the edge of the place
  plate(out, ...GARDEN, Y.g, C.earth);
  for (const q of [[[9, -8.5], [2.2, -8.5], [2.2, -6.86], [9, -6.8]], [[2.2, -8.5], [-1.5, -9.6], [-1.5, -6.9], [2.2, -6.86]], [[-1.5, -9.6], [-8, -9.3], [-8, -6.95], [-1.5, -6.9]], [[-8, -9.3], [-13, -8.8], [-13, -7], [-8, -6.95]], [[-13, -8.8], [-14.6, -10.2], [-17, -9], [-13, -7]], [[-14.6, -10.2], [-14.8, -14.3], [-17, -14.3], [-17, -9]]]) floorOn(out, q, '#e8c3ac', Y.g + 0.005, { m: 'mark' }); // prettier-ignore
}
export function stairs(out) {
  for (const k in STAIR) {
    const s = STAIR[k];
    out.in(...s.at, (s.rot * PI) / 180, (o) => steps(o, s.w, s.n, { ...s, seed: s.n + s.w }));
  }
}
/** the faces of the steps of the theatre */
export function faces(out) {
  // ---- the house in the rock, looking at the bowl: a lamp room behind two arches and a window, a stand, pigeon holes under the edge
  const holes = [
    ...I.doors.map((x) => ({
      at: [x, 6.6],
      w: 1.55,
      h: 2.45,
      rise: 0.75,
      depth: 0.55,
      open: 1,
      paint: C.lime,
      t: 0.16,
    })),
    { at: [I.win, 6.6], y: 0.85, w: 1.0, h: 1.3, rise: 0.5, depth: 0.55, open: 1, paint: C.lime, t: 0.12 },
    { at: [-6.6, 6.6], y: 1.3, w: 0.6, h: 0.95, depth: 0.28, fill: awake({ c: C.teal, nx: 2 }) },
    ...[-6.7, -6.35, -6.0].map((x, i) => ({
      at: [x, 6.6],
      y: 3.62 + (i % 2) * 0.1,
      w: 0.19,
      h: 0.26,
      depth: 0.16,
      fill: empty,
    })),
    ...[-3.0, -2.35, -1.7].map((x) => ({ at: [x, 6.6], y: 3.6, w: 0.22, h: 0.3, depth: 0.16, fill: empty })),
  ];
  cliff(out, [[1.75, 6.6], [-7.5, 6.6], [-7.5, 5], [-10.2, 5]], { h: Y.c, amp: 0.34, folds: 2.15, holes, seed: 4 }); // prettier-ignore
  // beside the stair up to it, and further west behind the breakfast
  cliff(out, [[-11.7, 5], [-18.5, 5]], { y0: Y.b, h: Y.c, amp: 0.2, seed: 2, holes: [{ at: 1.6, y: 2.75, w: 0.4, h: 0.55, depth: 0.2, fill: awake({ nx: 1, ny: 1 }) }] }); // prettier-ignore
  cliff(out, [[-10.2, 5], [-10.2, 8.3]], { y0: Y.b, h: Y.c, amp: 0.08, round: 0.2, seed: 5, hard: 0 }); // prettier-ignore
  cliff(out, [[-11.7, 8.3], [-11.7, 5]], { y0: Y.b, h: Y.c, amp: 0.08, round: 0.2, seed: 6, hard: 0 }); // prettier-ignore
  // ---- under the breakfast
  cliff(out, [[-7.5, 3.4], [-7.5, -7], [-13, -7], [-15.3, -7]], { y0: Y.g, h: Y.b, amp: 0.3, folds: 2.0, seed: 7,
    holes: [
      { at: [(POT.x0 + POT.x1) / 2, -7], w: POT.x1 - POT.x0 - 0.7, h: POT.h - 0.15, rise: 1.1, depth: 0.35, open: 1, y: Y.g, fill: pottery },
      { at: [-7.5, -1.4], y: 0.62, w: 0.55, h: 0.75, depth: 0.3, paint: C.lime, t: 0.09, fill: awake({ c: C.blue }) },
      { at: [-7.5, 0.9], y: 0.62, w: 0.55, h: 0.75, depth: 0.3, paint: C.lime, t: 0.09, fill: awake({ c: C.blue }) },
    ] }); // prettier-ignore
  cliff(out, [[-10.7, 3.4], [-7.5, 3.4]], { h: Y.b, amp: 0.08, round: 0.25, seed: 9, hard: 0 }); // prettier-ignore
  // ---- under the bowl's terrace, and round the arrival
  cliff(out, [[9, -6.8], [7.1, -6.8], [7.1, -8.45], [5.4, -8.45]], { y0: Y.g, h: Y.a, amp: 0.12, round: 0.25, seed: 3, folds: 1.6 }); // prettier-ignore
  cliff(out, [[5.4, -6.85], [-8.7, -6.85]], { y0: Y.g, h: Y.a, amp: 0.22, round: 0.3, seed: 12 }); // prettier-ignore
  cliff(out, [[9, -6.7], [9, 1.2]], { h: Y.d, amp: 0.16, round: 0.3, seed: 8 }); // prettier-ignore
  cliff(out, [[9, -9.4], [9, -6.6]], { y0: Y.g, h: Y.d, amp: 0.1, round: 0.3, seed: 18 }); // prettier-ignore
  cliff(out, [[9, 5], [9, 6.6], [5.4, 6.6]], { h: Y.d, amp: 0.12, round: 0.3, seed: 10, folds: 1.4 }); // prettier-ignore
  cliff(out, [[19.4, 13], [19.4, -8.6], [9, -8.6]], { y0: -9, h: Y.d, amp: 0.7, folds: 3, round: 0.6, batter: 1.6, seed: 5, hard: 0 }); // prettier-ignore
  cliff(out, [[10.8, -7], [10.8, -16.1], [-18.8, -16.1], [-19, -7]], { y0: -12, h: Y.g, amp: 0.8, folds: 3, round: 0.6, batter: 2, seed: 2, hard: 0 }); // prettier-ignore
}
/** low walls where one could fall, with gaps where one may: laid stone, and iron on the upper terrace */
export function walls(out) {
  const p = (pts, y, h = 0.5, seed = 7) => parapet(out, pts, y, h, 0.36, { seed });
  p([[-7.3, -6.62], [-3.4, -6.62]], Y.a, 0.5, 3); // prettier-ignore
  p([[-2.2, -6.62], [2.2, -6.62]], Y.a, 0.42, 5); // prettier-ignore
  p([[3.3, -6.62], [5.1, -6.62]], Y.a, 0.5, 8); // prettier-ignore
  p([[7.4, -6.6], [8.85, -6.6]], Y.a, 0.5, 9); // prettier-ignore
  p([[-7.72, 3.15], [-7.72, 0.6]], Y.b, 0.5, 2); // prettier-ignore
  p([[-7.72, -1.0], [-7.72, -5.4]], Y.b, 0.5, 4); // prettier-ignore
  p([[-9.2, -6.78], [-13.5, -6.78]], Y.b, 0.5, 13); // prettier-ignore
  p([[17.65, 12.9], [17.65, -6.9], [9.3, -6.9]], Y.d, 0.55, 6); // prettier-ignore
  p([[9.25, -6.6], [9.25, -2.4]], Y.d, 0.5, 11); // prettier-ignore
  p([[9.25, -1.2], [9.25, 1.05]], Y.d, 0.5, 12); // prettier-ignore
  p([[8.7, -14.05], [-14.9, -14.05]], Y.g, 0.6, 14); // prettier-ignore
  rail(out, [[-7.4, 6.95], [-4.7, 6.95]], Y.c); // prettier-ignore
  rail(out, [[-3.5, 6.95], [-0.6, 6.95]], Y.c); // prettier-ignore
  p([[0.5, 6.85], [1.7, 6.85]], Y.c, 0.5, 15); // prettier-ignore
}
/** boards on the rock */
export function boards(out) {
  out.in(-2.35, 2.62, 5.12, PI, (q) => sign(q, 'lambali', 0, 0, 0, 1.0, { board: C.wood2, t: 0.03, edge: 0.03 }));
}
/** the lamp room: a vault cut out of the rock, everything in it in lamplight */
export function room(out) {
  const { x0, x1, z0, z1, h } = I,
    a = (x1 - x0) / 2,
    b = z1 - z0,
    X = (x0 + x1) / 2,
    G = (p, c) => out.poly(p, { m: 'glow', c, s: null }),
    // half a rounded rectangle, from the front on the right round the back to the front on the left
    S = (u, v) => {
      const t = u * PI,
        q = (w) => sgn(w) * abs(w) ** 0.42,
        k = v < 1.7 ? 1 : 0.3 + 0.7 * max(0, 1 - ((v - 1.7) / (h - 1.7)) ** 2) ** 0.5;
      return [X + q(cos(t)) * a * k, v, z0 + max(0, q(sin(t))) * b * (v < 1.7 ? 1 : 0.55 + 0.45 * k)];
    },
    wall = ['#e8926c', '#f4ad7c', '#ffc890', '#f0a074', '#d98264'];
  sheet(out, S, Array.from({ length: 25 }, (_, i) => i / 24), [0, 0.5, 0.62, 1.2, 1.7, 2.1, 2.5, 2.8, h - 0.02], {
    m: 'glow',
    c: (u, v) => { const s = u < 0.2 ? -0.1 : u > 0.8 ? 0.08 : 0; return tone(v < 0.5 ? wall[0] : v < 0.62 ? '#ffe0ae' : v < 1.7 ? wall[1] : v < 2.1 ? wall[2] : v < 2.5 ? wall[3] : wall[4], s); }, // prettier-ignore
    hard: { U: Array.from({ length: 13 }, (_, i) => i / 12), V: [0, 1.7], S },
  }); // prettier-ignore
  G(
    [
      [x0, h - 0.03, z1],
      [x0, h - 0.03, z0],
      [x1, h - 0.03, z0],
      [x1, h - 0.03, z1],
    ],
    '#c87058',
  );
  G(
    [
      [x0, 0.006, z1],
      [x1, 0.006, z1],
      [x1, 0.006, z0 - 0.1],
      [x0, 0.006, z0 - 0.1],
    ],
    '#d98d66',
  );
  // the front from inside, with the same holes
  out.in(X, 0, z0, 0, (q) => {
    const at = (x, w, y, k, r) => [x - X - w / 2, y, x - X + w / 2, k, r],
      L = [...I.doors.map((x) => at(x, 1.5, 0, 2.42, 0.72)), at(I.win, 0.95, 0.87, 2.12, 0.46)];
    const real = q.poly;
    q.poly = (p, o) => real.call(q, p, { ...o, m: 'glow', c: '#e59468' });
    wallWith(q, -a, 0, a, h, L, { depth: 0 });
    q.poly = real;
  });
  // solid: thin walls where the rock behind is not, the sides of the arches
  const jamb = (p, q, y0 = 0, y1 = h) =>
      q > p && out.hardBox([(p + q) / 2, (y0 + y1) / 2, 6.8], [q - p, y1 - y0, 0.7], { s: 'rock' }),
    [d0, d1] = I.doors;
  jamb(x0, d1 - 0.78);
  jamb(d1 + 0.78, I.win - 0.5);
  jamb(I.win - 0.5, I.win + 0.5, 0, 0.85);
  jamb(I.win - 0.5, I.win + 0.5, 2.15);
  jamb(I.win + 0.5, d0 - 0.78);
  jamb(d0 + 0.78, x1);
  for (const d of I.doors) jamb(d - 0.78, d + 0.78, 2.42);
  // ---- low sofas along the back and one side, wool on them
  sofa(out, X, 0, z1 - 0.62, PI, a * 2 - 2.6, 0, { d: 0.9 });
  sofa(out, x0 + 0.66, 0, z0 + 2.75, PI / 2, 2.1, 2, { d: 0.85 });
  sofa(out, x1 - 0.66, 0, z0 + 2.75, -PI / 2, 2.1, 3, { d: 0.85 });
  kilim(out, X, z0 + 2.3, 3.4, 2.5, 0, 0.012, 0, { m: 'glow' });
  // three niches with a lamp in each
  for (const s of [-1, 0, 1])
    out.in(X + s * 1.65, 1.3, z1 - 0.26, PI, (q) => {
      lit.flat(
        q,
        [
          ...rect(-0.36, 0, 0.36, 0.55).slice(0, 2),
          [0.36, 0.45],
          [0.25, 0.68],
          [0, 0.78],
          [-0.25, 0.68],
          [-0.36, 0.45],
        ],
        0,
        '#ffe6a8',
      );
      lit.flat(
        q,
        [...rect(-0.3, 0, 0.3, 0.5).slice(0, 2), [0.3, 0.42], [0.2, 0.6], [0, 0.69], [-0.2, 0.6], [-0.3, 0.42]],
        0.007,
        '#fff3cf',
      );
      const c = [C.sea, C.madder, C.indigo][s + 1];
      lit.flat(q, [[-0.07, 0.02], [0.07, 0.02], [0.13, 0.16], [0.1, 0.3], [0.045, 0.36], [0.05, 0.47], [-0.05, 0.47], [-0.045, 0.36], [-0.1, 0.3], [-0.13, 0.16]], 0.014, c); // prettier-ignore
      lit.flat(
        q,
        [
          [-0.125, 0.14],
          [0.125, 0.14],
          [0.12, 0.21],
          [-0.12, 0.21],
        ],
        0.021,
        HUE.cream,
      );
    });
  tray(out, X, 0, z0 + 2.35, { r: 0.52, h: 0.38, n: 4, pot: 1 });
  const RED = ['#ff9a4e', '#e8485a', '#ffd062'], SEA = ['#4fc0bc', '#3f78d0', '#ffe08a'], ALL = ['#e8485a', '#4fc0bc', '#ffb347', '#6f7fe0']; // prettier-ignore
  for (const [x, d, k, c, l] of [[-1.7, 2.4, 0.2, RED, 0.35], [1.6, 2.1, 0.19, SEA, 0.42], [-0.8, 1.2, 0.16, SEA, 0.25], [0.85, 3.5, 0.17, RED, 0.5], [-2.3, 3.7, 0.15, ALL, 0.55]]) glassLamp(out, X + x, h - 0.06, z0 + d, k, c, l); // prettier-ignore
  brassLamp(out, X + 2.4, h - 0.06, z0 + 3.4, 0.17, 0.45);
  for (const x of I.doors) pool(out, x, 0.02, 5.75, 1.1, 1.0, { a: 0.35 });
}
export { block, plate, flags };
