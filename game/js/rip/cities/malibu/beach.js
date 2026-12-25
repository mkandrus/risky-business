// What people have put on the sand: the lifeguard tower, the court, the deck round the bowl, boards, boats.
import { HUE, tone, dice, beam, flat, rect, disc, floorOn, blob, cloth, cable, holdOn } from '../kit/draw.js';
import { boardsOn } from '../kit/build.js';
import { C } from './look.js';
import { sandAt } from './ground.js';
import { crate, planter } from '../kit/things.js';
import { sign } from './signs.js';
import { POST, POST2, SEAGLASS, float } from './hut.js';
const { PI, sin, cos, hypot, atan2, abs, round: near, max } = Math,
  W = (c, o) => ({ m: 'wall', c, s: null, ...o });
/**
 * A surfboard, l long. At u along it, v across, w up through it: put(u, v, w) says where that is. cols: [deck, stripe, rim]
 */
export function board(out, l, put, cols = [HUE.cream, HUE.red, C.teal], o = {}) {
  const n = 9,
    wide = o.w || l * 0.115,
    half = (t) => wide * (1 - abs(2 * t - 1) ** 2.6) ** 0.62 * (1 - 0.12 * t),
    lift = (t) => 0.1 * l * 0.1 * (2 * t - 1) ** 4 * (t > 0.5 ? 1.6 : 0.6),
    side = (s, w, k = 1) => Array.from({ length: n + 1 }, (_, i) => put((i / n - 0.5) * l, s * half(i / n) * k, w + lift(i / n))), // prettier-ignore
    th = o.t || 0.035;
  // the two tips are triangles: four corners with two in one place have no side to look at
  const f = (p, c, o) => {
    const l = p.filter((v, i) => hypot(...v.map((k, q) => k - p[(i + 1) % p.length][q])) > 1e-4);
    if (l.length > 2) out.poly(l, W(c, o));
  };
  for (const [w, c] of [[th, cols[0]], [-th, tone(cols[0], -0.12)]]) {
    const a = side(1, w), b = side(-1, w);
    for (let i = 0; i < n; i++) f(w > 0 ? [b[i], a[i], a[i + 1], b[i + 1]] : [a[i], b[i], b[i + 1], a[i + 1]], c);
  } // prettier-ignore
  for (const s of [1, -1]) {
    const a = side(s, th), b = side(s, -th);
    for (let i = 0; i < n; i++) f([a[i], a[i + 1], b[i + 1], b[i]], cols[2], { two: 1 });
  } // prettier-ignore
  const e = 0.006;
  for (const [a, b, c] of o.marks || [[-0.28, 0.28, cols[1]]])
    for (let i = 1; i < n - 1; i++) {
      const at = (k, i) => put((i / n - 0.5) * l, half(i / n) * k, th + e + lift(i / n));
      out.poly([at(a, i), at(b, i), at(b, i + 1), at(a, i + 1)], { m: 'mark', c, s: null, two: 1 });
    }
}
/** a board that stands in the sand or leans: x, z its tail, yaw which way its deck looks, lean backwards */
export const boardUp = (out, x, y, z, yaw, l, cols, o = {}) =>
  out.in(x, y, z, yaw, (q) => {
    const a = o.lean ?? 0.12,
      r = o.roll || 0;
    board(q, l, (u, v, w) => {
      const h = u + l / 2 - (o.sunk ?? 0.18),
        X = v * cos(r) - h * sin(r),
        Y = v * sin(r) + h * cos(r);
      return [X, Y * cos(a) + w * sin(a), -Y * sin(a) + w * cos(a)];
    }, cols, o); // prettier-ignore
    if (o.s !== null) q.hardBox([0, l / 2 - 0.1, (-l / 2) * sin(a)], [l * 0.2, l - 0.2, 0.1], { pitch: -a, roll: r, s: 'board', d: 1 });
  });
/**
 * The tower of the lifeguards. Low, on crossed timbers one could move with a tractor; a small room whose windows lean out, one slope of roof that
 * reaches far towards the sea, a porch before it and a ramp down to the water. Its front is +z. h: how high its deck is
 */
export function tower(out, [w, h, d]) {
  const a = w / 2,
    b = d / 2,
    P = C.blue,
    P2 = C.blue2,
    T = '#3a6a80',
    H = 0.95, // the boards under the windows
    x0 = -1.1,
    x1 = 1.1,
    z0 = -1.55,
    z1 = 0.45;
  // two runners, four legs, thick timbers crossed between them
  for (const x of [-a + 0.35, a - 0.35]) {
    beam(out, [x - 0.12, -0.12, -b - 0.1], [x + 0.12, 0.14, b + 0.1], tone(T, -0.1));
    for (const z of [-b + 0.45, b - 0.45]) beam(out, [x - 0.11, 0, z - 0.11], [x + 0.11, h - 0.2, z + 0.11], P2), out.hardBox([x, h / 2, z], [0.24, h, 0.24], { s: 'wood' }); // prettier-ignore
    for (const s of [1, -1]) {
      const l = hypot(d - 0.9, h - 0.5);
      out.box([x + s * 0.13, h / 2 - 0.04, 0], [0.07, 0.17, l], W(s > 0 ? P2 : T, { pitch: s * atan2(h - 0.5, d - 0.9) }));
    }
  }
  for (const s of [1, -1]) out.box([0, h / 2 - 0.04, s * (b - 0.45)], [hypot(w - 0.7, h - 0.5), 0.16, 0.07], W(P2, { roll: s * atan2(h - 0.5, w - 0.7) })); // prettier-ignore
  // the deck
  out.span([-a, h - 0.1, -b], [a, h, b], { m: 'wall', c: P2, cap: '#d9d3c4', s: 'deck' });
  beam(out, [-a + 0.05, h - 0.26, -b + 0.05], [a - 0.05, h - 0.1, b - 0.05], T);
  for (let i = 1; i < 14; i++) floorOn(out, rect(-a, -b + (d * i) / 14 - 0.01, a, -b + (d * i) / 14 + 0.01), '#b9b5ab', h + 0.004); // prettier-ignore
  out.in(0, h, 0, 0, (o) => {
    const lean = 0.34, // how far the upper edge of the front window stands out
      top = (z) => 2.12 + ((z - z0) / (z1 + lean - z0)) * 0.24,
      G = '#466372',
      S = '#a9cdd2',
      quad = (p, c, m = 'wall') => o.poly(p, { m, c, s: null });
    // boards below, all round. The door is behind, on the land side
    for (const [x, z, l, yaw] of [[0, z1, x1 - x0, 0], [x1, (z0 + z1) / 2, z1 - z0, PI / 2], [0, z0, x1 - x0, PI], [x0, (z0 + z1) / 2, z1 - z0, -PI / 2]]) // prettier-ignore
      o.in(x, 0, z, yaw, (q) => {
        q.poly([[-l / 2, 0, 0], [l / 2, 0, 0], [l / 2, H, 0], [-l / 2, H, 0]], W(P));
        for (let i = 1; i < 5; i++) flat(q, rect(-l / 2, (H * i) / 5 - 0.009, l / 2, (H * i) / 5 + 0.009), 0.006, tone(P, -0.16)); // prettier-ignore
        beam(q, [-l / 2 - 0.03, H - 0.05, -0.02], [l / 2 + 0.03, H + 0.02, 0.05], tone(P, 0.3));
      });
    // the sides over it: a post at the back, glass, and the slanted post of the front
    for (const s of [1, -1]) {
      const X = s > 0 ? x1 : x0,
        f = (p, c, m, e = 0) => quad((s > 0 ? p : [...p].reverse()).map(([z, y]) => [X + s * e, y, z]), c, m);
      f([[z1, H], [z0, H], [z0, top(z0)], [z1 + lean, top(z1 + lean)]], P);
      f([[z1 - 0.1, H + 0.09], [z0 + 0.72, H + 0.09], [z0 + 0.72, top(z0 + 0.72) - 0.14], [z1 + lean - 0.14, top(z1 + lean) - 0.14]], G, 'mark', 0.012); // prettier-ignore
      f([[z0 + 1.5, H + 0.2], [z0 + 1.2, H + 0.2], [z0 + 1.55, top(z0) - 0.1], [z0 + 1.85, top(z0) - 0.1]], S, 'mark', 0.018);
      f([[z0 + 0.56, H + 0.12], [z0 + 0.16, H + 0.12], [z0 + 0.16, H + 0.95], [z0 + 0.56, H + 0.95]], G, 'mark', 0.012);
    }
    quad([[x0, H, z1], [x1, H, z1], [x1, top(z1 + lean), z1 + lean], [x0, top(z1 + lean), z1 + lean]], P);
    const F = (u, t, e) => [u, H + (top(z1 + lean) - H) * t - e * 0.2, z1 + lean * t + e];
    for (const [u, v] of [[x0 + 0.1, -0.04], [0.04, x1 - 0.1]]) quad([F(u, 0.08, 0.012), F(v, 0.08, 0.012), F(v, 0.9, 0.012), F(u, 0.9, 0.012)], G, 'mark'), quad([F(u + 0.14, 0.16, 0.018), F(u + 0.4, 0.16, 0.018), F(u + 0.62, 0.82, 0.018), F(u + 0.36, 0.82, 0.018)], S, 'mark'); // prettier-ignore
    // behind the front window: the lamp, a plant that gets too much sun, field glasses, a mug, somebody's drawings
    let near = 0.02; // each a little before the last
    const at = (u, y, r, c, n = 10) => (near += 0.007) && o.poly(disc(0, 0, r, n).map(([p, q]) => { const t = 0.08 + y + q / 1.25; return F(u + p, t, near); }), { m: 'glow', c, s: null }); // prettier-ignore
    quad([F(x0 + 0.12, 0.1, 0.021), F(-0.06, 0.1, 0.021), F(-0.06, 0.17, 0.021), F(x0 + 0.12, 0.17, 0.021)], '#d9a566', 'glow'), quad([F(0.06, 0.1, 0.021), F(x1 - 0.12, 0.1, 0.021), F(x1 - 0.12, 0.17, 0.021), F(0.06, 0.17, 0.021)], '#d9a566', 'glow'); // prettier-ignore
    at(-0.82, 0.2, 0.08, '#5fa05a'), at(-0.7, 0.26, 0.09, '#7fbf62'), at(-0.76, 0.13, 0.06, HUE.red), at(-0.4, 0.13, 0.055, '#23263f'), at(-0.28, 0.13, 0.055, '#23263f'), at(0.3, 0.14, 0.06, HUE.butter), at(0.72, 0.62, 0.13, '#ffe6a0'), at(0.72, 0.62, 0.075, '#fffbe8'); // prettier-ignore
    quad([[x1, H, z0], [x0, H, z0], [x0, top(z0), z0], [x1, top(z0), z0]], P);
    o.in(0, 0, z0, PI, (q) => boardsOn(q, -0.42, 0.02, 0.42, 1.95, 0.04, T, { up: 1, n: 5 }));
    o.hardBox([0, 1.1, (z0 + z1) / 2 + 0.1], [x1 - x0, 2.2, z1 - z0 + 0.2], { s: 'tower' });
    // the roof: one slope, higher towards the sea
    const R = [-1.62, 1.62, -1.95, 1.75],
      y = (z) => top(z) + 0.03,
      A = y(R[2]),
      B = y(R[3]),
      t = 0.13;
    o.poly([[R[0], B + t, R[3]], [R[1], B + t, R[3]], [R[1], A + t, R[2]], [R[0], A + t, R[2]]], W('#dfe6e0'));
    o.poly([[R[0], A, R[2]], [R[1], A, R[2]], [R[1], B, R[3]], [R[0], B, R[3]]], W(P2));
    o.poly([[R[0], B, R[3]], [R[1], B, R[3]], [R[1], B + t, R[3]], [R[0], B + t, R[3]]], W(C.white));
    o.poly([[R[1], A, R[2]], [R[0], A, R[2]], [R[0], A + t, R[2]], [R[1], A + t, R[2]]], W(P));
    o.poly([[R[1], B, R[3]], [R[1], A, R[2]], [R[1], A + t, R[2]], [R[1], B + t, R[3]]], W(P2));
    o.poly([[R[0], A, R[2]], [R[0], B, R[3]], [R[0], B + t, R[3]], [R[0], A + t, R[2]]], W(P2));
    o.hardBox([0, (A + B + t) / 2, (R[2] + R[3]) / 2], [R[1] - R[0], t, R[3] - R[2]], { pitch: -atan2(B - A, R[3] - R[2]), s: 'wood' }); // prettier-ignore
    for (const [x, z, yaw, l, e] of [[0, R[3], 0, 3.0, B + t], [0, R[2], PI, 3.0, A + t]]) o.in(x, 0, z, yaw, (q) => holdOn(q, -l / 2, l / 2, e, 0)); // prettier-ignore
    // the red can on its hook under the roof, the loudspeaker on it
    o.lathe([x1 + 0.25, B - 0.78, R[3] - 0.22], [[0, 0], [0.09, 0.03], [0.11, 0.12], [0.11, 0.48], [0.08, 0.58], [0, 0.61]], W(C.red, { seg: 10 })); // prettier-ignore
    o.lathe([x1 + 0.25, B - 0.55, R[3] - 0.22], [[0.114, 0], [0.114, 0.1]], W(C.white, { seg: 10 }));
    o.rod([x1 + 0.25, B - 0.18, R[3] - 0.22], [x1 + 0.25, B + 0.02, R[3] - 0.22], 0.012, { m: 'thin', c: '#7f6f8a', s: null, seg: 4 }); // prettier-ignore
    o.box([-0.9, A + 0.36, -1.3], [0.3, 0.26, 0.3], W(C.white));
  });
  under(out, a, b, h);
  // the pole of the flags on the land side: which flag says how the sea is
  const m = [a - 0.06, -b + 0.1];
  out.rod([m[0], h - 0.4, m[1]], [m[0], h + 4.2, m[1]], 0.035, { m: 'wall', c: C.white, s: 'metal', d: 1 });
  cloth(out, [[m[0], h + 4.1, m[1]], [m[0], h + 3.4, m[1]], [m[0] + 0.55, h + 3.35, m[1] - 0.95], [m[0] + 0.55, h + 4.05, m[1] - 0.95]], '#ffce3a', { amp: 0.14, n: [3, 6] }); // prettier-ignore
  // rails of three boards, open where the ramp begins
  const rail = (q, l0, l1) => {
    for (const y of [0.3, 0.6, 0.92]) beam(q, [l0, h + y - 0.06, -0.03], [l1, h + y + 0.05, 0.02], y > 0.9 ? tone(P, 0.35) : P);
    for (let i = 0, n = max(1, near((l1 - l0) / 1.2)); i <= n; i++) beam(q, [l0 + ((l1 - l0) * i) / n - 0.045, h - 0.2, -0.08], [l0 + ((l1 - l0) * i) / n + 0.045, h + 0.95, -0.03], P2); // prettier-ignore
    q.hardBox([(l0 + l1) / 2, h + 0.48, -0.03], [l1 - l0, 0.96, 0.08], { s: 'wood', d: 1 });
  };
  const gap = [-a + 0.05, -a + 1.45];
  out.in(0, 0, b, 0, (q) => rail(q, gap[1], a));
  out.in(0, 0, -b, PI, (q) => rail(q, -a, a));
  out.in(a, 0, 0, PI / 2, (q) => rail(q, -b, b));
  out.in(-a, 0, 0, -PI / 2, (q) => rail(q, -b, b));
  // its number, large and black, on a board outside the rail: one side looks to the bowl and the car park, one along the beach
  for (const [x, z, yaw] of [[-a, 0.95, -PI / 2], [0, -b, PI]])
    out.in(x, 0, z, yaw, (q) => {
      beam(q, [-0.55, h + 0.02, 0.02], [0.55, h + 0.94, 0.07], '#f3ead8');
      sign(q, 'eleven', 0, h + 0.48, 0.076, 0.86);
    });
  // the ramp
  const L = 4.7,
    s = atan2(h, L),
    y = (z) => h - (h * z) / L,
    [g0, g1] = gap;
  out.in(0, 0, b, 0, (q) => {
    q.poly([[g0, 0.02, L], [g1, 0.02, L], [g1, h, 0], [g0, h, 0]], { m: 'wall', c: '#d9d3c4', s: 'deck' });
    q.poly([[g0, h - 0.08, 0], [g1, h - 0.08, 0], [g1, -0.08, L], [g0, -0.08, L]], { m: 'wall', c: T, s: 'deck' });
    for (let i = 1; i < 13; i++) q.box([(g0 + g1) / 2, y((L * i) / 13) + 0.012, (L * i) / 13], [g1 - g0 - 0.06, 0.03, 0.05], W('#b9b5ab', { pitch: s })); // prettier-ignore
    for (const x of [g0, g1]) {
      for (const [e, k] of [[-0.12, 0.2], [0.34, 0.11], [0.64, 0.11], [0.94, 0.11]]) q.box([x, h / 2 + e, L / 2], [0.05, k, hypot(L, h)], W(e > 0.9 ? tone(P, 0.35) : P, { pitch: s })); // prettier-ignore
      for (const z of [0.9, 2.0, 3.1, 4.2]) beam(q, [x - 0.04, y(z) - 0.2, z - 0.05], [x + 0.04, y(z) + 0.95, z + 0.05], P2);
      q.hardBox([x, h / 2 + 0.45, L / 2], [0.07, 0.94, hypot(L, h) - 0.2], { pitch: s, s: 'wood', d: 1 });
    }
  });
}
/** the hammock hangs from leg to leg under the tower. Its line is the x axis: life.js pushes it */
export function hammock(out) {
  const N = 9, A = -1.43, B = 1.43, // prettier-ignore
    P = (t, s) => { const w = 0.34 * sin(PI * t) ** 0.6; return [A + (B - A) * t, -0.72 * 4 * t * (1 - t) * 0.92 + abs(s) * 0.16 * sin(PI * t), s * w]; }; // prettier-ignore
  for (let i = 1; i < N - 1; i++) for (const [s, e] of [[-1, 0], [0, 1]]) out.poly([P(i / N, e), P((i + 1) / N, e), P((i + 1) / N, s), P(i / N, s)], W([HUE.red, HUE.butter, '#fbeed6', C.teal][i % 4], { two: 1 })); // prettier-ignore
  for (const [e, i] of [[A, 1], [B, N - 1]]) for (const s of [-1, 0, 1]) out.rod([e, 0, 0], P(i / N, s), 0.008, { m: 'thin', c: '#e9d3a8', s: null, seg: 3, open: 1 }); // prettier-ignore
  out.box([-0.5, -0.67, 0], [0.34, 0.14, 0.3], W(C.white, { roll: -0.35 }));
}
/** the best shade on the beach is under the tower: a hammock, the boards for bad days, what is needed and what was only put there for now */
function under(out, a, b, h) {
  // two long red boards on pegs, cans on hooks, fins, a coil of rope
  out.hardBox([0.1, 0.77, b - 0.3], [2.6, 1.05, 0.1], { s: 'board' });
  for (const [y, k] of [[0.5, [C.red, C.white, C.white]], [1.04, [C.white, C.red, C.red]]]) out.in(0.1, y, b - 0.3, 0, (q) => board(q, 2.7, (u, v, w) => [u, v * 0.9, w], k)); // prettier-ignore
  for (const x of [-0.7, 0.8]) out.rod([x, 0.1, b - 0.42], [x, h - 0.2, b - 0.42], 0.03, W('#5c3a44', { seg: 5 }));
  for (let i = 0; i < 3; i++) out.lathe([a - 0.62, h - 0.82, -0.7 + i * 0.38], [[0, 0], [0.08, 0.03], [0.1, 0.12], [0.1, 0.44], [0.07, 0.53], [0, 0.56]], W(i === 1 ? '#ffc93f' : C.red, { seg: 9 })); // prettier-ignore
  for (let i = 0; i < 4; i++) out.lathe([-a + 0.75, 0.04 + i * 0.05, 0.3], [[0.17, 0], [0.22, 0.025], [0.17, 0.05]], W(tone('#e9c98a', (i % 2) * -0.12), { seg: 12 })); // prettier-ignore
  out.box([-a + 0.8, 0.2, -0.55], [0.5, 0.4, 0.4], { m: 'wall', c: C.white, cap: '#fffaf0', s: 'wood' }), beam(out, [-a + 0.545, 0.17, -0.6], [-a + 0.555, 0.23, -0.5], C.red); // prettier-ignore
  out.in(-a + 0.545, 0.2, -0.55, -PI / 2, (q) => (flat(q, rect(-0.1, -0.03, 0.1, 0.03), 0.004, C.red), flat(q, rect(-0.03, -0.1, 0.03, 0.1), 0.006, C.red))); // prettier-ignore
}
/** the tall old pole beside the tower, its wire, and the barrel for what people leave behind */
export function pole(out, [x, z], [u, v, y]) {
  out.rod([x, -0.3, z], [x, 6.6, z], 0.11, { m: 'wall', c: '#a9785a', s: 'post', r2: 0.09, seg: 8 });
  cable(out, [x, 6.4, z], [u, y, v], 0.25, { c: '#6f6078', n: 8 });
  out.lathe([x + 0.42, 0, z - 0.3], [[0.27, 0], [0.29, 0.02], [0.29, 0.3], [0.31, 0.33], [0.29, 0.36], [0.29, 0.62], [0.31, 0.65], [0.29, 0.68], [0.29, 0.92], [0.25, 0.92], [0.25, 0.8], [0, 0.8]], { m: 'wall', c: C.blue3, s: 'metal', seg: 14 }); // prettier-ignore
}
/** posts, a net, lines of blue tape pinned into the sand. The net hangs high enough to slide under */
export function court(out, [w, , d]) {
  const a = w / 2,
    b = d / 2,
    y = (x, z) => sandAt(8.2 + x, -7.2 + z) + 0.012;
  const line = (x0, z0, x1, z1) => {
    const n = 6;
    for (let i = 0; i < n; i++) {
      const p = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t],
        [e, f] = [p(i / n), p((i + 1) / n)],
        o = x0 === x1 ? [0.03, 0] : [0, 0.03];
      out.poly([[e[0] - o[0], y(...e), e[1] + o[1]], [e[0] + o[0], y(...e), e[1] - o[1]], [f[0] + o[0], y(...f), f[1] - o[1]], [f[0] - o[0], y(...f), f[1] + o[1]]], { m: 'mark', c: C.blue3, s: null, two: 1 }); // prettier-ignore
    }
  };
  line(-a, -b, a, -b), line(-a, b, a, b), line(-a, -b, -a, b), line(a, -b, a, b);
  for (const s of [-1, 1]) {
    out.rod([0, -0.3, s * (b + 0.45)], [0, 2.4, s * (b + 0.45)], 0.055, { m: 'wall', c: C.coral, s: 'post' });
    out.lathe([0, 0.25, s * (b + 0.45)], [[0.13, 0], [0.13, 1.35]], { m: 'wall', c: C.butter, s: 'post', seg: 10 }); // prettier-ignore
    out.rod([0, 2.3, s * (b + 0.45)], [0, 0, s * (b + 1.7)], 0.012, { m: 'thin', c: '#7f6f8a', s: null, seg: 4 });
  }
  // the net: two bands and cords wide enough to stay calm from far away
  const z0 = -b - 0.4,
    z1 = b + 0.4,
    lo = 1.18,
    hi = 2.22,
    t = (z, y, z2, y2, r, c) => out.box([0, (y + y2) / 2, (z + z2) / 2], [r, abs(y2 - y) || r, abs(z2 - z) || r], { m: 'thin', c, s: null }); // prettier-ignore
  t(z0, hi, z1, hi, 0.075, C.white);
  t(z0, lo, z1, lo, 0.05, C.white);
  for (let i = 0; i <= 22; i++) t(z0 + ((z1 - z0) * i) / 22, lo, z0 + ((z1 - z0) * i) / 22, hi, 0.018, '#5f6f8f');
  for (let i = 1; i < 5; i++) t(z0, lo + ((hi - lo) * i) / 5, z1, lo + ((hi - lo) * i) / 5, 0.018, '#5f6f8f');
  out.hardBox([0, (lo + hi) / 2, 0], [0.06, hi - lo, z1 - z0], { s: 'net' });
}
/** old boards sunk level with the sand round the bowl, and a path of them to the steps */
export function deck(out) {
  const r = dice(12),
    K = [C.deck, C.deck, tone(C.deck, 0.05), tone(C.deck, -0.05)],
    plank = (p, y = 0.02) => floorOn(out, p, r.of(K), y);
  // round the bowl wide quiet boards, all of nearly one colour: the tops and the people are what one should see
  const n = 17,
    H = 4.75;
  floorOn(out, rect(-4.7, -H + 0.05, 4.7, H - 0.05), C.deck2, 0.012);
  for (let i = 0; i < n; i++) {
    const z0 = -H + (2 * H * i) / n + 0.012,
      z1 = -H + (2 * H * (i + 1)) / n - 0.012,
      e = i === 0 || i === n - 1 ? 0.7 : 0,
      m = [-1.4, 1.6][i % 2];
    plank(rect(-4.75 + e, z0, m - 0.01, z1)), plank(rect(m + 0.01, z0, 4.75 - e, z1));
  }
  // the path to the steps, in a slow bow
  const A = [4.9, 3.6], B = [9.6, 5.6], D = [12.9, 11.4], // prettier-ignore
    at = (t) => [0, 1].map((k) => (1 - t) ** 2 * A[k] + 2 * t * (1 - t) * B[k] + t * t * D[k]);
  for (let i = 0, m = 21; i < m; i++) {
    const [p, q] = [at(i / m), at((i + 0.82) / m)],
      l = hypot(q[0] - p[0], q[1] - p[1]),
      u = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l],
      w = 0.95 + r.in(-0.06, 0.06);
    plank([[p[0] - u[0] * w, p[1] - u[1] * w], [q[0] - u[0] * w, q[1] - u[1] * w], [q[0] + u[0] * w, q[1] + u[1] * w], [p[0] + u[0] * w, p[1] + u[1] * w]], 0.016); // prettier-ignore
  }
  // sand has blown over its corners
  for (const [x, z, a, b, s] of [[-4.6, 3.9, 1.0, 1.3, 1], [4.7, -3.7, 0.9, 1.5, 2], [-4.4, -4.6, 1.2, 0.7, 3], [3.6, 4.8, 1.3, 0.5, 4], [9.0, 7.3, 0.7, 0.4, 5], [11.6, 10.4, 0.4, 0.6, 6]]) blob(out, x, z, a, b, C.sand, 0.028, s); // prettier-ignore
}
/** a fish of cloth that the wind fills: it hangs by its mouth from p and swims away towards yaw */
function windfish(out, p, yaw, l, c, c2, ph) {
  const u = [cos(yaw), -sin(yaw)],
    R = [0.1, 0.17, 0.18, 0.15, 0.1, 0.05].map((r) => r * l),
    at = (i, t) => [p[0] + u[0] * l * (i / 5) + -u[1] * cos(t) * R[i] * 0.8, p[1] + sin(t) * R[i] - 0.05 * l * (i / 5) ** 2, p[2] + u[1] * l * (i / 5) + u[0] * cos(t) * R[i] * 0.8]; // prettier-ignore
  const n = 7;
  for (let i = 0; i < 5; i++) for (let j = 0; j < n; j++) {
    const [a, b] = [(j / n) * 2 * PI, ((j + 1) / n) * 2 * PI], k = i === 0 ? c2 : (i + j) % 2 ? c : tone(c, 0.22); // prettier-ignore
    cloth(out, [at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)], k, { amp: 0.012 + 0.018 * i, ph, n: [1, 1] });
  } // prettier-ignore
  const e = [p[0] + u[0] * l, p[1] - 0.05 * l, p[2] + u[1] * l],
    T = (d, y) => [e[0] + u[0] * d * l, e[1] + y * l, e[2] + u[1] * d * l];
  cloth(out, [T(0, 0.05), T(0.36, 0.26), T(0.24, 0), T(0, -0.05)], c2, { amp: 0.1, ph, n: [3, 1] }), cloth(out, [T(0, 0.05), T(0.24, 0), T(0.36, -0.26), T(0, -0.05)], c2, { amp: 0.1, ph, n: [3, 1] }); // prettier-ignore
  for (const s of [-1, 1]) for (const [r, k, q] of [[0.062, C.white, 0.006], [0.032, C.navy, 0.014]]) {
    const o = [p[0] + u[0] * l * 0.13, p[1] + 0.05 * l, p[2] + u[1] * l * 0.13], w = s * (0.125 * l + q); // prettier-ignore
    out.poly(disc(0, 0, r * l, 9).map(([a, b]) => [o[0] + u[0] * a - u[1] * w, o[1] + b, o[2] + u[1] * a + u[0] * w]), { m: 'mark', c: k, s: null, two: 1 }); // prettier-ignore
  } // prettier-ignore
  out.rod([p[0] - u[0] * 0.3, p[1] + 0.12, p[2] - u[1] * 0.3], p, 0.006, { m: 'thin', c: '#d9bd94', s: null, seg: 3, open: 1 });
}
/** over the bowl: two masts of driftwood, a rope between them with old glass floats, high over everybody, a fish in the wind */
export function masts(out) {
  const E = [5.75, 5.75, -0.9],
    F = [-5.65, 5.6, 0.9],
    r = dice(9);
  for (const [M, l] of [[E, 0.14], [F, -0.12]]) { // prettier-ignore
    const p = (t) => [M[0] + l * sin(t * 3), M[1] * t * 1.06, M[2] + l * cos(t * 2.6) - l];
    for (let i = 0; i < 5; i++) out.rod(i ? p(i / 5) : [M[0], -0.3, M[2]], p((i + 1) / 5), 0.12 - i * 0.012, { ...W(i % 2 ? POST2 : POST, { r2: 0.108 - i * 0.012, seg: 7, open: 1 }), s: 'post' }); // prettier-ignore
    for (let i = 0; i < 5; i++) out.lathe([p(0.32)[0], M[1] * 0.3 + i * 0.045, p(0.32)[2]], [[0.115, 0], [0.13, 0.022], [0.115, 0.044]], W(i % 2 ? '#e9d3a8' : '#cdb084', { seg: 8 })); // prettier-ignore
    for (let i = 0; i < 6; i++) { const a = i * 1.05, k = r.in(0.12, 0.2); out.lathe([M[0] + cos(a) * 0.3, 0, M[2] + sin(a) * 0.3], [[k, -0.03], [k * 1.05, k * 0.4], [k * 0.7, k * 0.8], [0, k * 0.84]], W(tone('#a58d92', r.in(-0.25, 0.2)), { seg: 6, turn: a })); } // prettier-ignore
  }
  // six floats of old green glass in their nets, no two alike
  const at = cable(out, E, F, 0.62, { c: '#6f4a4a', n: 10, r: 0.014 });
  [[0.13, 0.13, 0.12], [0.24, 0.1, 0.34], [0.41, 0.16, 0.14], [0.53, 0.1, 0.1], [0.69, 0.13, 0.36], [0.85, 0.11, 0.15]].forEach(([t, R, d], i) => { // prettier-ignore
    const p = at(t);
    float(out, p[0], p[1] - d - R, p[2], R, SEAGLASS[i % 4], p[1]);
  });
  windfish(out, [E[0] - 0.05, 5.35, E[2] - 0.35], 1.25, 1.5, HUE.red, HUE.butter, 0.4);
  // on the one before the cliff the board with who has won how often. Somebody has drawn themselves a crown
  out.in(F[0] + 0.02, 0, F[2], PI / 2, (q) => { q.box([0, 1.55, 0.16], [0.86, 1.06, 0.05], { m: 'wall', c: POST, s: 'wood', d: 1 }), sign(q, 'tally', 0, 1.55, 0.192, 0.76); }); // prettier-ignore
}
/** what those who watch have brought: a crate of drinks, cushions on the logs, a towel, small tops on a tray */
export function round(out) {
  for (const [x, z, c, a] of [[-5.78, 1.2, HUE.pink, 0.1], [-5.83, -0.9, HUE.butter, -0.15], [5.84, -2.6, C.teal, 0.12], [5.86, -3.2, HUE.red, -0.1]]) out.box([x, 0.51, z], [0.4, 0.09, 0.42], W(c, { yaw: a })); // prettier-ignore
  crate(out, -5.1, 3.4, 0.5, 0.36, 0.4, { c: '#a5705a', yaw: 0.4 });
  for (let i = 0; i < 6; i++) out.lathe([-5.25 + (i % 3) * 0.14, 0.34, 3.32 + ((i / 3) | 0) * 0.15], [[0.035, 0], [0.035, 0.12], [0.014, 0.18], [0.014, 0.21], [0, 0.21]], W([HUE.red, '#ffc93f', '#4fa36a'][i % 3], { seg: 7 })); // prettier-ignore
  crate(out, 5.1, 1.0, 0.44, 0.4, 0.44, { c: '#8f5a44', yaw: -0.25 }), out.box([5.1, 0.42, 1.0], [0.5, 0.03, 0.38], W('#fbeed6', { yaw: -0.25 }));
  for (const [u, v, c, c2] of [[-0.13, -0.06, HUE.red, HUE.butter], [0.04, 0.08, C.teal, HUE.pink], [0.16, -0.07, HUE.butter, C.navy]]) out.lathe([5.1 + u, 0.435, 1.0 + v], [[0, 0], [0.018, 0.02], [0.065, 0.06, c], [0.065, 0.075], [0.035, 0.09, c2], [0.012, 0.095], [0.01, 0.13], [0, 0.13]], W(c, { seg: 10 })); // prettier-ignore
  planter(out, 4.35, 5.05, 1.3, 'fern');
}
