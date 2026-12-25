// Walls, floors, ceilings, frames, windows and stairs, made from plan.js. What you see and what is solid come from the same numbers. Pure.
//   shell(id) -> Out      everything of one room that is not furniture. It throws no shadow: the light has to come in
import { Out, dice, tone, mix } from '../../map/shape.js';
import {
  ROOMS,
  WINDOWS,
  NOOKS,
  DOORWAYS,
  STAIR,
  SHUT,
  WALL,
  F,
  RISE,
  TREAD,
  LAND,
  holes,
  over,
  roomAt,
  INTO,
} from './plan.js';
import { rbox, blinds, curtain } from './kit.js';
const { PI, atan2, hypot, max, min, round, ceil } = Math;
export const TURN = { z0: 0, z1: 180, x0: 90, x1: -90 }; // a thing with its back to this wall, in degrees
export const HONEY = '#c98a4b',
  WHITE = '#fff6e6';
const E = 1e-4,
  QUIET = { s: null, m: 'wall' };
/** where a point of a wall is: u along it, v up, d out of it into the room */
export const onWall = (r, side, u, v, d = 0) =>
  side === 'z0' ? [u, r.y + v, r.z[0] + d] : side === 'z1' ? [u, r.y + v, r.z[1] - d] : side === 'x0' ? [r.x[0] + d, r.y + v, u] : [r.x[1] - d, r.y + v, u]; // prettier-ignore
const flips = (side) => side === 'z1' || side === 'x0';
/** a flat piece on a wall, seen from the room. q: [[u, v], ..] turning left if u went to the right */
function sheet(out, r, side, q, c, o = {}) {
  const p = q.map(([u, v, d]) => onWall(r, side, u, v, d ?? o.d ?? 0));
  out.poly(flips(side) ? [p[0], ...p.slice(1).reverse()] : p, { ...QUIET, c, ...o });
}
/** a wall without its holes, as upright pieces: [u0, u1, bottom, top at u0, top at u1] */
export function pieces(id, side) {
  const r = ROOMS[id],
    [a, b] = side[0] === 'z' ? r.x : r.z,
    H = holes(id, side),
    cut = new Set([a, b]),
    top = (u) => (side[0] === 'z' ? over(r, u, r.z[0]) : over(r, r.x[0], u)),
    gable = r.ridge && r.ridge[0] === (side[0] === 'z' ? 'z' : 'x');
  if (gable) cut.add((a + b) / 2);
  for (const [u0, u1] of H) cut.add(max(a, u0)), cut.add(min(b, u1));
  const U = [...cut].sort((p, q) => p - q),
    out = [];
  for (let i = 0; i < U.length - 1; i++) {
    const [u0, u1] = [U[i], U[i + 1]];
    if (u1 - u0 < 1e-3) continue;
    let v = 0;
    const mid = (u0 + u1) / 2;
    for (const h of H.filter((h) => h[0] < mid && h[1] > mid).sort((p, q) => p[2] - q[2])) {
      if (h[2] > v + 1e-3) out.push([u0, u1, v, h[2], h[2]]);
      v = max(v, h[3]);
    }
    if (top(mid) > v + 1e-3) out.push([u0, u1, v, gable ? top(u0) : r.h, gable ? top(u1) : r.h]);
  }
  return out;
}
/** the wood round a hole, standing on the wall. t: how broad, up: a broader piece on top */
function frame(out, r, side, [u0, u1, v0, v1], c, { t = 0.11, d = 0.025, sill = 0, crown = 0, foot = 1 } = {}) {
  const w = u1 - u0;
  out.in(...onWall(r, side, (u0 + u1) / 2, 0, 0), (TURN[side] * PI) / 180, (o) => {
    const B = (a, b, k = 0) => o.span(a, b, { ...QUIET, c: k ? tone(c, k) : c, skip: 'z' });
    for (const s of [-1, 1])
      B([s > 0 ? w / 2 : -w / 2 - t, foot ? v0 : v0 - t, 0], [s > 0 ? w / 2 + t : -w / 2, v1, d]);
    if (crown) {
      B([-w / 2 - t - 0.03, v1, 0], [w / 2 + t + 0.03, v1 + 0.15, d + 0.02]);
      B([-w / 2 - t - 0.08, v1 + 0.15, 0], [w / 2 + t + 0.08, v1 + 0.2, d + 0.06], 0.12);
    } else B([-w / 2 - t, v1, 0], [w / 2 + t, v1 + t, d]);
    if (!foot) B([-w / 2 - t, v0 - t, 0], [w / 2 + t, v0, d]);
    if (sill) B([-w / 2 - t - 0.03, v0 - 0.02, 0], [w / 2 + t + 0.03, v0 + 0.02, sill], 0.1);
  });
}
/** the inside of a hole: its floor, its sides, its top */
function lining(out, r, side, [u0, u1, v0, v1], deep, c, floor) {
  const q = (a, b, k) => {
    // from the edge at the room to the edge further out
    const A = [...a, 0], B = [...b, 0], C = [...b, -deep], D = [...a, -deep]; // prettier-ignore
    sheet(out, r, side, [A, B, C, D], tone(c, k), k === 9 ? {} : { two: 1 });
  };
  q([u0, v1], [u0, v0], -0.05);
  q([u1, v0], [u1, v1], -0.05);
  q([u1, v1], [u0, v1], -0.1);
  if (floor) q([u0, v0], [u1, v0], 0.05);
}
const GLASS = { m: 'pane', s: null, c: '#dff2f4' };
/** big plain letters of straight strokes, on a field 1 wide and 1 high */
const LETTERS = {
  D: [[0, 0, 0, 1, 0.6, 1, 1, 0.78, 1, 0.22, 0.6, 0, 0, 0]],
  I: [[0.5, 0, 0.5, 1]],
  R: [[0, 0, 0, 1, 0.7, 1, 1, 0.86, 1, 0.62, 0.7, 0.48, 0, 0.48], [0.55, 0.48, 1, 0]],
  E: [[1, 1, 0, 1, 0, 0, 1, 0], [0, 0.52, 0.8, 0.52]],
  C: [[1, 0.8, 0.72, 1, 0.28, 1, 0, 0.8, 0, 0.2, 0.28, 0, 0.72, 0, 1, 0.2]],
  T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]],
  O: [[0.28, 0, 0, 0.2, 0, 0.8, 0.28, 1, 0.72, 1, 1, 0.8, 1, 0.2, 0.72, 0, 0.28, 0]],
  S: [[1, 0.82, 0.72, 1, 0.28, 1, 0, 0.82, 0, 0.66, 0.24, 0.52, 0.76, 0.48, 1, 0.34, 1, 0.18, 0.72, 0, 0.28, 0, 0, 0.18]],
  M: [[0, 0, 0, 1, 0.5, 0.4, 1, 1, 1, 0]],
}; // prettier-ignore
/** a word between x0 and x1, standing on y, in letters `high` high with strokes `t` thick */
function word(o, text, x0, x1, y, high, t, z, c) {
  const step = (x1 - x0) / text.length, w = step * 0.7 - t; // prettier-ignore
  [...text].forEach((k, i) => {
    const X = x0 + step * i + (step - w) / 2, at = (l, j) => [X + l[j] * w, y + t / 2 + l[j + 1] * (high - t)]; // prettier-ignore
    for (const l of LETTERS[k])
      for (let j = 0; j < l.length - 2; j += 2) {
        const [a, b] = at(l, j), [p, q] = at(l, j + 2), L = Math.hypot(p - a, q - b), u = ((p - a) / L) * t * 0.5, v = ((q - b) / L) * t * 0.5; // prettier-ignore
        o.poly([[a - u + v, b - v - u, z], [p + u + v, q + v - u, z], [p + u - v, q + v + u, z], [a - u - v, b - v + u, z]], { m: 'glow', s: null, c, two: 1 }); // prettier-ignore
      }
  });
}
/** the leaf of a door, on a wall or in a hole. Faces +z, its middle at 0. hand: on which side its handle is */
export function leaf(o, w, h, look, hand = 1) {
  const B = (a, b, c, q) => o.span(a, b, { ...QUIET, c, skip: 'z', ...q });
  if (look === 'director') {
    const c = '#b8683f';
    B([-w / 2, 0.01, 0], [w / 2, h, 0.03], '#cfc9c2', { m: 'wall' });
    for (const s of [-1, 1])
      B([s > 0 ? w / 2 - 0.15 : -w / 2, 0.01, 0.03], [s > 0 ? w / 2 : -w / 2 + 0.15, h, 0.055], c);
    B([-w / 2 + 0.15, 0.01, 0.03], [w / 2 - 0.15, 0.24, 0.055], c);
    B([-w / 2 + 0.15, h - 0.15, 0.03], [w / 2 - 0.15, h, 0.055], c);
    // milk glass: a lighter field with one slanted gleam
    o.poly([[-w / 2 + 0.15, 0.24, 0.036], [w / 2 - 0.15, 0.24, 0.036], [w / 2 - 0.15, h - 0.15, 0.036], [-w / 2 + 0.15, h - 0.15, 0.036]], { m: 'glow', s: null, c: '#cdbfae' }); // prettier-ignore
    o.poly([[-w / 2 + 0.15, 0.7, 0.042], [w / 2 - 0.15, 1.15, 0.042], [w / 2 - 0.15, 1.5, 0.042], [-w / 2 + 0.15, 1.05, 0.042]], { m: 'glow', s: null, c: '#dfd3c2' }); // prettier-ignore
    word(o, 'DIRECTORS', -w / 2 + 0.17, w / 2 - 0.17, 1.6, 0.13, 0.017, 0.048, '#3b2f3a');
    word(o, 'ROOM', -w / 2 + 0.17, w / 2 - 0.17, 1.36, 0.19, 0.03, 0.048, '#3b2f3a');
  } else if (look === 'panel') {
    B([-w / 2, 0.01, 0], [w / 2, h, 0.035], WHITE);
    for (const s of [-1, 1])
      for (const [a, b] of [[0.12, 0.42], [0.48, 0.92]]) B([s > 0 ? 0.05 : -w / 2 + 0.1, h * a, 0.035], [s > 0 ? w / 2 - 0.1 : -0.05, h * b, 0.045], tone(WHITE, -0.07)); // prettier-ignore
  } else {
    const HONEY = '#dfa861';
    B([-w / 2, 0.01, 0], [w / 2, h, 0.05], HONEY);
    for (const [a, b] of [
      [0.07, 0.42],
      [0.49, 0.94],
    ]) {
      B([-w / 2 + 0.17, h * a, 0.05], [w / 2 - 0.17, h * b, 0.062], tone(HONEY, -0.16));
      B([-w / 2 + 0.23, h * a + 0.06, 0.062], [w / 2 - 0.23, h * b - 0.06, 0.08], tone(HONEY, 0.1));
    }
  }
  const x = hand * (w / 2 - 0.085);
  o.drum([x, h * 0.45 - 0.03, 0.05], 0.022, 0.06, { m: 'metal', s: null, c: '#c9a24a', seg: 8 });
  o.ball([x, h * 0.45, 0.09], 0.036, { m: 'metal', s: null, c: '#e0b85a', seg: 10, rings: 6 });
}
function windowIn(out, r, side, h) {
  const w = h[4],
    [u0, u1, v0, v1] = h,
    honey = w.look === 'honey',
    c = honey ? HONEY : WHITE,
    W = u1 - u0,
    H = v1 - v0;
  lining(out, r, side, h, 0.18, honey ? tone(HONEY, 0.1) : WHITE, 1);
  if (w.look === 'plain') frame(out, r, side, h, WHITE, { t: 0.035, d: 0.02, foot: 0 });
  else if (w.look !== 'strip')
    frame(out, r, side, h, c, { t: 0.1, foot: v0 < 0.1, sill: v0 > 0.1 && 0.09, crown: honey });
  const [x, y, z] = onWall(r, side, (u0 + u1) / 2, v0, -0.13);
  out.in(x, y, z, (TURN[side] * PI) / 180, (o) => {
    o.poly([[-W / 2, 0, 0], [W / 2, 0, 0], [W / 2, H, 0], [-W / 2, H, 0]], GLASS); // prettier-ignore
    const bar = (a, b, k = '') => o.span([...a, 0], [...b, 0.035], { ...QUIET, c: WHITE, skip: 'z' + k }), // k: the side that touches the edge of the hole
      t = w.look === 'plain' ? 0.04 : 0.05;
    bar([-W / 2, 0], [-W / 2 + t, H], 'xyY');
    bar([W / 2 - t, 0], [W / 2, H], 'XyY');
    bar([-W / 2, 0], [W / 2, t], 'xXy');
    bar([-W / 2, H - t], [W / 2, H], 'xXY');
    if (w.look === 'french') {
      bar([-0.06, 0], [0.06, H], 'yY');
      for (const s of [-1, 1]) {
        bar([s > 0 ? 0.06 : -W / 2 + t, 0], [s > 0 ? W / 2 - t : -0.06, 0.32]);
        for (let i = 1; i < 4; i++) bar([s > 0 ? 0.06 : -W / 2, 0.32 + ((H - 0.32) * i) / 4 - 0.013], [s > 0 ? W / 2 : -0.06, 0.32 + ((H - 0.32) * i) / 4 + 0.013]); // prettier-ignore
        bar([s * (W / 4) - 0.013, 0.32], [s * (W / 4) + 0.013, H]);
      }
    } else if (w.look === 'white' && H > 0.9) bar([-W / 2, H / 2 - 0.02], [W / 2, H / 2 + 0.02]);
    if (w.blind) blinds(o, -W / 2 + 0.03, W / 2 - 0.03, H * (1 - w.blind), H - 0.03, 0.07);
  });
}
function doorIn(out, r, side, h, mine) {
  const d = h[4];
  if (d.look === 'open') return;
  const c = d.look === 'honey' ? HONEY : d.look === 'white' ? WHITE : r.walls[side] || r.walls.all;
  lining(out, r, side, h, WALL / 2, c, d.look === 'lattice');
  if (d.look === 'white' || d.look === 'honey') frame(out, r, side, h, c, { t: d.look === 'honey' ? 0.14 : 0.11 });
  if (d.look === 'lattice' && mine) {
    // the carved wood in the middle of the wall: seen from both rooms, and what keeps you from falling out
    const [x, y, z] = onWall(r, side, (h[0] + h[1]) / 2, h[2], -WALL / 2);
    out.in(x, y, z, (TURN[side] * PI) / 180, (o) => {
      carved(o, h[1] - h[0], h[3] - h[2], 0.03, '#9a5f36', { cols: 2, set: 1 });
      o.hardBox([0, (h[3] - h[2]) / 2, 0], [h[1] - h[0], h[3] - h[2], 0.05], { s: 'wood', d: 1 });
    });
  }
}
/** a panel of carved wood: right-angled bars that turn round each other. Its foot at 0, both sides */
export function carved(o, w, h, t, c, { cols = 3, bar = 0.026, set = 0 } = {}) {
  const B = (x0, y0, x1, y1, skip = '') =>
      o.span([x0, y0, -t / 2], [x1, y1, t / 2], { ...QUIET, c, skip: set ? skip : '' }), // set: it sits in a hole, nobody sees its edge
    e = bar * 1.6;
  B(-w / 2, 0, w / 2, e, 'xXy');
  B(-w / 2, h - e, w / 2, h, 'xXY');
  B(-w / 2, e, -w / 2 + e, h - e, 'x');
  B(w / 2 - e, e, w / 2, h - e, 'X');
  const W = (w - e * 2) / cols;
  for (let k = 0; k < cols; k++) {
    const x0 = -w / 2 + e + W * k,
      n = max(1, round((h - e * 2) / (W * 0.62))),
      H = (h - e * 2) / n;
    if (k) B(x0 - bar / 2, e, x0 + bar / 2, h - e);
    for (let j = 0; j < n; j++) {
      const y0 = e + H * j,
        m = (k + j) % 2,
        X = (u) => x0 + W * (m ? 1 - u : u),
        L = (a, b, p, q) => {
          const [x, X1] = [X(a), X(p)].sort((s, v) => s - v);
          B(x - bar / 2, y0 + H * b - bar / 2, X1 + bar / 2, y0 + H * q + bar / 2);
        };
      if (j) B(x0, y0 - bar / 2, x0 + W, y0 + bar / 2);
      L(0.2, 0.2, 0.2, 0.8);
      L(0.2, 0.8, 0.62, 0.8);
      L(0.62, 0.42, 0.62, 0.8);
      L(0.4, 0.42, 0.62, 0.42);
      L(0.4, 0.2, 0.4, 0.42);
      L(0.4, 0.2, 1, 0.2);
      L(0.81, 0.2, 0.81, 1);
      L(0, 0.5, 0.2, 0.5);
    }
  }
}
const rank = (how) => (how === 'carpet' ? 0 : how === 'planks' ? 1 : 2);
function floorOf(out, r, id) {
  const [c, how] = r.floor,
    // it goes on to the middle of the wall. Where two rooms touch without a wall between them it ends at the edge: two floors never lie in one plane
    on = (side) => {
      let l = WALL / 2, under = 0; // prettier-ignore
      for (const { a, b, side: q } of DOORWAYS) {
        const k = q[0] === 'x' ? 'x' : 'z', far = q[1] === '1', mine = a === id ? q : b === id ? k + (far ? 0 : 1) : ''; // prettier-ignore
        if (mine !== side) continue;
        l = min(l, Math.abs(ROOMS[b][k][far ? 0 : 1] - ROOMS[a][k][far ? 1 : 0]) / 2);
        const other = ROOMS[a === id ? b : a].floor[1];
        if (other !== 'none' && rank(other) > rank(how)) under = 0.14; // the lower one goes on under the higher: no crack between them, however flat one looks
      }
      return l + under;
    },
    [x0, x1] = [r.x[0] - on('x0'), r.x[1] + on('x1')],
    [z0, z1] = [r.z[0] - on('z0'), r.z[1] + on('z1')],
    y = r.y,
    up = rank(how) * 0.005, // where two floors meet, the harder one lies higher
    q = (a, b, e, f, k, h = 0) => out.poly([[a, y + h + up, f], [e, y + h + up, f], [e, y + h + up, b], [a, y + h + up, b]], { ...QUIET, m: 'ground', c: k }), // prettier-ignore
    d = dice(id.length * 7 + 3);
  if (how === 'none') return;
  if (how === 'carpet') q(x0, z0, x1, z1, c);
  else if (how === 'planks') {
    const n = round((x1 - x0) / 0.17);
    for (let i = 0; i < n; i++) {
      const a = x0 + ((x1 - x0) * i) / n,
        b = x0 + ((x1 - x0) * (i + 1)) / n;
      let z = z0,
        e = z0 + d.in(0.5, 2.4);
      while (z < z1 - E) {
        const f = min(z1, e);
        q(a, z, b, f, tone(c, d.of([-0.09, -0.04, 0, 0.03, 0.07])));
        z = f;
        e = f + d.in(1.5, 2.8);
      }
    }
  } else {
    const slate = how === 'slate',
      s = slate ? 0.52 : 0.45,
      g = slate ? 0.007 : 0.012,
      T = slate ? [c, '#8b8f90', '#767b86', '#918a82', '#828880', '#7a8089'] : [c, tone(c, 0.06), tone(c, -0.05)],
      rows = (a, b, e, f, n, k) => {
        for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) q(a + ((e - a) * i) / n + g, b + ((f - b) * j) / k + g, a + ((e - a) * (i + 1)) / n - g, b + ((f - b) * (j + 1)) / k - g, d.of(T), 0.006); // prettier-ignore
      };
    q(x0, z0, x1, z1, slate ? '#b9b8b4' : tone(c, -0.16));
    if (id === 'porch') {
      // laid diagonally, with a straight row all round
      const w = 0.3, a = x0 + w, b = x1 - w, e = z0 + w, f = z1 - w, h = s * 0.7071, m = (e + f) / 2; // prettier-ignore
      rows(x0, z0, x1, e, 11, 1);
      rows(x0, f, x1, z1, 11, 1);
      rows(x0, e, a, f, 1, 5);
      rows(b, e, x1, f, 1, 5);
      const cut = (P, k, lim, sign) => P.flatMap((p, i) => {
        const n = P[(i + 1) % P.length], s0 = sign * (p[k] - lim), s1 = sign * (n[k] - lim), t = s0 / (s0 - s1); // prettier-ignore
        return [...(s0 <= 0 ? [p] : []), ...(s0 < 0 !== s1 < 0 && s0 * s1 ? [[p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]] : [])];
      }); // prettier-ignore
      for (let i = -1; a + i * h < b + h; i++)
        for (let j = -4; j <= 4; j++) {
          if ((i + j) & 1) continue;
          const u = a + i * h, v = m + j * h, r1 = h - g * 1.4; // prettier-ignore
          let P = [[u, v + r1], [u + r1, v], [u, v - r1], [u - r1, v]]; // prettier-ignore
          for (const [k, lim, sg] of [[0, a + g, -1], [0, b - g, 1], [1, e + g, -1], [1, f - g, 1]]) P = cut(P, k, lim, sg); // prettier-ignore
          if (P.length > 2) out.poly(P.map(([px, pz]) => [px, y + 0.006 + up, pz]), { ...QUIET, m: 'ground', c: d.of(T) }); // prettier-ignore
        }
    } else rows(x0, z0, x1, z1, round((x1 - x0) / s), round((z1 - z0) / s));
  }
  out.hardBox([(x0 + x1) / 2, y - 0.15, (z0 + z1) / 2], [x1 - x0, 0.3, z1 - z0], { s: how });
}
/** long boards along the ridge, on the underside of both halves of the roof */
function boards(out, r, c) {
  const [axis, top] = r.ridge,
    [a, b] = axis === 'z' ? r.x : r.z,
    [e, f] = axis === 'z' ? r.z : r.x,
    m = (a + b) / 2,
    L = hypot((b - a) / 2, top - r.h),
    n = c ? round(L / 0.2) : 1,
    d = dice(5),
    P = (u, w, y) => (axis === 'z' ? [u, r.y + y, w] : [w, r.y + y, u]);
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const U = (k) => (s < 0 ? a + (m - a) * k : b - (b - m) * k),
        V = (k) => r.h + (top - r.h) * k,
        [k0, k1] = [i / n, (i + 1) / n];
      let w = e,
        g = c ? e + d.in(0.8, 3.6) : f;
      while (w < f - E) {
        const h = min(f, g),
          q = [P(U(k0), w, V(k0)), P(U(k0), h, V(k0)), P(U(k1), h, V(k1)), P(U(k1), w, V(k1))],
          col = c ? tone(c, d.of([-0.13, -0.08, -0.04, 0, 0.05, 0.1])) : r.ceil;
        out.poly(s < 0 !== (axis === 'z') ? q : q.reverse(), { ...QUIET, c: col });
        w = h;
        g = h + d.in(2, 4.2);
      }
      // the groove between two boards
      if (c && i) {
        const y = 0.012 / L,
          q = [P(U(k0 - y), e, V(k0 - y) - 0.008), P(U(k0 - y), f, V(k0 - y) - 0.008), P(U(k0), f, V(k0) - 0.008), P(U(k0), e, V(k0) - 0.008)]; // prettier-ignore
        out.poly(s > 0 ? q : q.reverse(), { ...QUIET, c: tone(c, -0.3) });
      }
    }
  const ang = atan2(top - r.h, (b - a) / 2);
  for (const s of [-1, 1]) {
    const u = s < 0 ? (a + m) / 2 : (b + m) / 2,
      n = 0.5,
      c0 = P(u + s * Math.sin(ang) * n, (e + f) / 2, (r.h + top) / 2 + Math.cos(ang) * n);
    if (axis === 'z') out.hardBox(c0, [L + 0.6, 1, f - e + 0.2], { roll: -s * ang, s: 'ceiling' });
    else out.hardBox(c0, [f - e + 0.2, 1, L + 0.6], { pitch: s * ang, s: 'ceiling' });
  }
}
function ceilingOf(out, r) {
  if (r.ridge) return boards(out, r, r.ridge[0] === 'z' && r.ceil);
  const [x0, x1] = r.x,
    [z0, z1] = r.z,
    y = r.y + r.h;
  out.poly([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], { ...QUIET, c: r.ceil }); // prettier-ignore
  // solid up to the floor above. Where no room is above it is far thicker: a thin one lets a jumping head through
  const lid = [x0 - 0.05, z0 - 0.05, x1 + 0.05, z1 + 0.05],
    up = r.y ? [] : Object.values(ROOMS).filter((q) => q.y > 1).map((q) => [q.x[0] - 0.1, q.z[0] - (q === ROOMS.den ? 1.2 : 0.1), q.x[1] + 0.1, q.z[1] + (q === ROOMS.den ? 1.2 : 0.1)]), // prettier-ignore
    slab = ([a, b, c, d], t) => out.hardBox([(a + c) / 2, y + t / 2, (b + d) / 2], [c - a, t, d - b], { s: 'ceiling' });
  if (!r.y) slab(lid, F - y - 0.01);
  for (const q of up.reduce((l, u) => l.flatMap((p) => cutOut(p, u)), [lid])) slab(q, 1.5);
}
/** what is left of the field p when u is taken out of it: [x0, z0, x1, z1] */
function cutOut(p, u) {
  const [a, b, c, d] = p, [e, f, g, h] = [max(a, u[0]), max(b, u[1]), min(c, u[2]), min(d, u[3])]; // prettier-ignore
  if (e >= g || f >= h) return [p];
  return [[a, b, c, f], [a, h, c, d], [a, f, e, h], [g, f, c, h]].filter((q) => q[2] - q[0] > 0.05 && q[3] - q[1] > 0.05); // prettier-ignore
}
function wallsOf(out, r, id) {
  for (const side of ['x0', 'x1', 'z0', 'z1']) {
    const c = r.walls[side] || r.walls.all,
      n = INTO[side];
    for (const [u0, u1, v0, a, b] of pieces(id, side)) {
      sheet(out, r, side, [[u0, v0], [u1, v0], [u1, b], [u0, a]], c); // prettier-ignore
      // solid: thin towards another room, thick towards the outside
      // under a slope it goes on above the roof: nobody pulls themselves up on its upper edge
      const top = max(a, b) + ((r.ridge || r.y) && a > r.h - 0.01 && b > r.h - 0.01 ? 1.5 : 0),
        m = onWall(r, side, (u0 + u1) / 2, (v0 + top) / 2),
        none = (u) => {
          const p = onWall(r, side, u, (v0 + top) / 2);
          return !roomAt(p[0] - n[0] * 0.4, p[1], p[2] - n[1] * 0.4, 0.12);
        },
        open = [0.03, 0.5, 0.97].every((k) => none(u0 + (u1 - u0) * k)),
        t = open ? 0.4 : WALL / 2,
        at = [m[0] - (n[0] * t) / 2, m[1], m[2] - (n[1] * t) / 2],
        w = u1 - u0;
      out.hardBox(at, n[0] ? [t, top - v0, w] : [w, top - v0, t], { s: 'wall' });
      // a room behind one part of it and nothing behind the rest: that rest is thick as well, or somebody slips through
      for (let u = u0, from = null; !open && w > 0.3; u += 0.1) {
        const on = u < u1 && none(u);
        if (on) from ??= u;
        else if (from !== null) {
          const q = onWall(r, side, (from + u - 0.1) / 2, (v0 + top) / 2),
            l = u - 0.1 - from;
          if (l > 0.2) out.hardBox([q[0] - n[0] * 0.24, q[1], q[2] - n[1] * 0.24], n[0] ? [0.32, top - v0, l] : [l, top - v0, 0.32], { s: 'wall' }); // prettier-ignore
          from = null;
        }
        if (u >= u1) break;
      }
      // the white board along the floor
      if (v0 === 0 && top > 0.5) {
        const p = [onWall(r, side, u0, 0, 0), onWall(r, side, u1, 0.15, 0.009)];
        out.span(p[0].map((v, i) => min(v, p[1][i])), p[0].map((v, i) => max(v, p[1][i])), { ...QUIET, c: WHITE, skip: 'y' }); // prettier-ignore
      }
    }
    for (const h of holes(id, side)) {
      if (h[4].room) windowIn(out, r, side, h);
      else if (h[4].look) doorIn(out, r, side, h, h[4].a === id);
      if (h[4].room) {
        // glass is solid too
        const m = onWall(r, side, (h[0] + h[1]) / 2, (h[2] + h[3]) / 2, -0.2),
          w = h[1] - h[0];
        out.hardBox(m, n[0] ? [0.14, h[3] - h[2], w] : [w, h[3] - h[2], 0.14], { s: 'glass', d: 1 });
      }
    }
  }
  // a post in every corner: two walls that only touch there let somebody who slides slip out between them
  for (const i of [0, 1])
    for (const j of [0, 1]) {
      const a = i ? 1 : -1,
        b = j ? 1 : -1,
        high = r.h + (r.y ? 1.5 : 0), // prettier-ignore
        t = roomAt(r.x[i] + a * 0.2, r.y + 1, r.z[j] + b * 0.2, 0.24) ? WALL / 2 : 0.4;
      out.hardBox([r.x[i] + (a * t) / 2, r.y + high / 2, r.z[j] + (b * t) / 2], [t, high, t], { s: 'wall' });
    }
  for (const d of SHUT)
    if (d.room === id) {
      frame(out, r, d.side, [d.at - d.w / 2, d.at + d.w / 2, 0, d.h], d.look === 'honey' ? HONEY : WHITE, { t: 0.11 });
      if (d.look !== 'honey') out.in(...onWall(r, d.side, d.at, 0, 0), (TURN[d.side] * PI) / 180, (o) => leaf(o, d.w, d.h, d.look)); // prettier-ignore
    }
}
/** the beds in the walls of the den: a box with a slanting top, open to the room */
function nooksOf(out, r) {
  for (const n of NOOKS) {
    const [x0, x1] = n.x,
      w = x1 - x0,
      col = tone(r.walls[n.side], 0.18),
      low = n.y + 0.6;
    out.in(...onWall(r, n.side, (x0 + x1) / 2, 0, 0), (TURN[n.side] * PI) / 180, (o) => {
      const h = w / 2,
        d = -n.deep,
        q = (p, c) => o.poly(p, { ...QUIET, c });
      q([[-h, n.y, d], [h, n.y, d], [h, low, d], [-h, low, d]], col); // prettier-ignore
      q([[-h, n.y, 0], [-h, n.y, d], [-h, low, d], [-h, n.top, 0]], tone(col, -0.06)); // prettier-ignore
      q([[h, n.y, d], [h, n.y, 0], [h, n.top, 0], [h, low, d]], tone(col, -0.06)); // prettier-ignore
      q([[-h, low, d], [h, low, d], [h, n.top, 0], [-h, n.top, 0]], r.ceil); // prettier-ignore
      q([[-h, n.y, 0], [h, n.y, 0], [h, n.y, d], [-h, n.y, d]], WHITE); // prettier-ignore
      o.hardBox([0, n.y / 2, d / 2 - 0.02], [w + 0.2, n.y, n.deep], { s: 'wood' });
      o.hardBox([0, n.y + 1.2, d - 0.15], [w + 0.6, 3, 0.3], { s: 'wall' });
      for (const s of [-1, 1]) o.hardBox([s * (h + 0.15), n.y + 1.2, d / 2], [0.3, 3, n.deep], { s: 'wall' });
      // nobody fits in there standing up: for a body the opening is closed. People sit on its edge
      o.hardBox([0, (n.y + n.top) / 2, -0.12], [w + 0.02, n.top - n.y, 0.2], { s: 'wood' });
      const L = hypot(n.deep, n.top - low);
      o.hardBox([0, (low + n.top) / 2 + 0.52, d / 2 - 0.16], [w + 0.2, 1, L + 0.3], { pitch: -atan2(n.top - low, n.deep), s: 'ceiling' }); // prettier-ignore
    });
    frame(out, r, n.side, [x0, x1, n.y, n.top], WHITE, { t: 0.11, d: 0.03, foot: 0 });
  }
}
/** both flights, the landing, the cellar behind its gate */
function stairs(out, r) {
  const [x0, x1] = r.x,
    [z0, z1] = r.z,
    [m0, m1] = STAIR.mid,
    { back, top } = STAIR,
    c = r.floor[0],
    wall = r.walls.all,
    deep = -LAND,
    step = (a, b, y, z, dir, h = RISE) => {
      // one step: its top with a round-looking front edge, its front
      const e = z + dir * TREAD;
      out.poly(dir < 0 ? [[a, y, z], [b, y, z], [b, y, e], [a, y, e]] : [[a, y, e], [b, y, e], [b, y, z], [a, y, z]], { ...QUIET, m: 'ground', c: tone(c, 0.05) }); // prettier-ignore
      out.poly(dir < 0 ? [[a, y - h, z], [b, y - h, z], [b, y, z], [a, y, z]] : [[b, y - h, z], [a, y - h, z], [a, y, z], [b, y, z]], { ...QUIET, m: 'ground', c: tone(c, -0.12) }); // prettier-ignore
      out.hardBox([(a + b) / 2, y - 0.2, (z + e) / 2], [b - a, 0.4, TREAD], { s: 'carpet' });
    },
    flat = (a, b, e, f, y, k = 0.05) => out.poly([[a, y, f], [b, y, f], [b, y, e], [a, y, e]], { ...QUIET, m: 'ground', c: tone(c, k) }), // prettier-ignore
    solid = (a, b, s = 'wall') => out.hardBox(a.map((v, i) => (v + b[i]) / 2), a.map((v, i) => b[i] - v), { s }); // prettier-ignore
  for (let i = 0; i < 9; i++) step(x0, m0, RISE * (i + 1), z1 - TREAD * i, -1);
  out.poly([[x0, LAND - RISE, back], [m0, LAND - RISE, back], [m0, LAND, back], [x0, LAND, back]], { ...QUIET, m: 'ground', c: tone(c, -0.12) }); // prettier-ignore
  flat(x0, x1, z0, back, LAND);
  solid([x0, LAND - 0.25, z0 - 0.08], [x1, LAND, back], 'carpet');
  for (let j = 0; j < 7; j++) step(m1, x1, LAND + RISE * (j + 1), back + TREAD * j, 1);
  out.poly([[x1, F - RISE, top], [m1, F - RISE, top], [m1, F, top], [x1, F, top]], { ...QUIET, m: 'ground', c: tone(c, -0.12) }); // prettier-ignore
  // down: ten steps to a door that waits
  for (let k = 0; k < 9; k++) {
    const z = z1 - TREAD * k,
      y = -RISE * (k + 1);
    out.poly([[m1, y, z], [x1, y, z], [x1, y, z - TREAD], [m1, y, z - TREAD]], { ...QUIET, m: 'ground', c: tone(c, 0.05) }); // prettier-ignore
    out.poly([[x1, y, z], [m1, y, z], [m1, y + RISE + (k ? 0 : 0.015), z], [x1, y + RISE + (k ? 0 : 0.015), z]], { ...QUIET, m: 'ground', c: tone(c, -0.12) }); // prettier-ignore
    solid([m1, y - 0.3, z - TREAD], [x1, y, z], 'carpet');
  }
  out.poly([[x1, deep, back], [m1, deep, back], [m1, deep + RISE, back], [x1, deep + RISE, back]], { ...QUIET, m: 'ground', c: tone(c, -0.12) }); // prettier-ignore
  flat(m1, x1, z0, back, deep);
  solid([m1, deep - 0.3, z0 - 0.1], [x1, deep, back], 'carpet');
  // walls all the way up, and down on the cellar's side
  const W = (p, k = wall) => out.poly(p, { ...QUIET, c: k }),
    h = r.h,
    lat = holes('stairs', 'z0')[0];
  for (const [u0, u1, v, a] of pieces('stairs', 'z0')) {
    const v0 = max(v, LAND - 0.1); // under the landing it is the wall of the cellar
    if (a > v0)
      W([
        [u0, v0, z0],
        [u1, v0, z0],
        [u1, a, z0],
        [u0, a, z0],
      ]);
  }
  doorIn(out, r, 'z0', lat, false);
  for (const [u0, u1, v0, a] of pieces('stairs', 'z0')) solid([u0, v0, z0 - 0.08], [u1, a, z0]);
  W([[x0, 0, z1], [x0, 0, z0], [x0, h, z0], [x0, h, z1]]); // prettier-ignore
  W([[x1, deep, z0], [x1, deep, z1], [x1, h, z1], [x1, h, z0]]); // prettier-ignore
  solid([x0 - 0.08, 0, z0 - 0.08], [x0, h, z1]);
  solid([x1, deep, z0 - 0.08], [x1 + 0.08, h, z1]);
  W([[m1, deep, z0], [x1, deep, z0], [x1, LAND - 0.25, z0], [m1, LAND - 0.25, z0]], '#f0cf8e'); // prettier-ignore
  solid([m1, deep, z0 - 0.3], [x1, 0, z0]);
  solid([m0, deep, z0 - 0.1], [m1, LAND - 0.25, back]);
  W([[m1, deep, back], [m1, deep, z0], [m1, LAND - 0.25, z0], [m1, LAND - 0.25, back]], '#f0cf8e'); // prettier-ignore
  out.poly([[m1, LAND - 0.25, z0], [x1, LAND - 0.25, z0], [x1, LAND - 0.25, back], [m1, LAND - 0.25, back]], { ...QUIET, c: r.ceil }); // prettier-ignore
  // the slanting underside of the upper flight
  const u1 = F - 0.36;
  out.poly([[m1, LAND - 0.25, back], [x1, LAND - 0.25, back], [x1, u1, top], [m1, u1, top]], { ...QUIET, c: r.ceil }); // prettier-ignore
  out.in((m1 + x1) / 2 + 0.05, deep, z0, 0, (o) => {
    leaf(o, 0.95, 2.05, 'honey');
    o.poly([[-0.475, 0.0, 0.058], [0.475, 0.0, 0.058], [0.475, 0.018, 0.058], [-0.475, 0.018, 0.058]], { m: 'glow', s: null, c: '#ffe08a' }); // prettier-ignore
  });
  // the wall between the flights: up to the rail of the upper one, then to the ceiling of the hall below
  const rail = (z) => LAND + ((z - back) / (top - back)) * (F - LAND) + STAIR.rail,
    at3 = back + ((3 - STAIR.rail - LAND) / (F - LAND)) * (top - back), // here it passes the ceiling of the entry
    low = [[z1, 0], [back, 0], [back, rail(back)], [at3, 3], [z1, 3]],
    high = [[top, 3], [at3, 3], [top, rail(top)]],
    S = (x, l) => W((x === m0 ? [...l].reverse() : l).map(([z, y]) => [x, y, z])); // prettier-ignore
  S(m0, low);
  S(m0, high);
  S(m1, low.map(([z, y]) => [z, y || deep])); // prettier-ignore
  S(m1, high);
  out.poly([[m0, LAND, back], [m1, LAND, back], [m1, rail(back), back], [m0, rail(back), back]].reverse(), { ...QUIET, c: wall }); // prettier-ignore
  out.poly([[m0, 0, z1], [m1, 0, z1], [m1, 3, z1], [m0, 3, z1]], { ...QUIET, c: WHITE }); // prettier-ignore
  solid([m0, deep, back], [m1, LAND + 0.5, z1]);
  for (let i = 0; i < 7; i++) {
    const a = back + TREAD * i;
    solid([m0, LAND + 0.4, a], [m1, rail(a + TREAD / 2), a + TREAD]);
  }
  solid([m0, 2.2, top - 0.02], [m1, 3, z1]);
  // honey wood on top of it, and rails along the outer walls
  const cap = (x, za, ya, zb, yb, w = 0.16) => {
    const l = hypot(zb - za, yb - ya);
    out.box([x, (ya + yb) / 2 + 0.02, (za + zb) / 2], [w, 0.045, l + 0.04], { ...QUIET, c: HONEY, pitch: -atan2(yb - ya, zb - za) }); // prettier-ignore
  };
  cap((m0 + m1) / 2, back, rail(back), top, rail(top));
  const grip = (x, za, ya, zb, yb) => {
    out.rod([x, ya, za], [x, yb, zb], 0.028, { ...QUIET, c: HONEY, seg: 8 });
    for (const k of [0.12, 0.88]) out.rod([x, ya + (yb - ya) * k - 0.05, za + (zb - za) * k], [x < 0 ? x0 : x1, ya + (yb - ya) * k - 0.09, za + (zb - za) * k], 0.009, { m: 'metal', s: null, c: '#8d7a5a', seg: 5 }); // prettier-ignore
  };
  grip(x0 + 0.075, z1 - 0.1, 0.95, back + 0.05, LAND + 0.9);
  grip(x1 - 0.075, back + 0.05, LAND + 0.95, top - 0.1, F + 0.85);
  grip(x1 - 0.075, z1 - 0.1, 0.85, back + 0.3, deep + 0.95);
  // ledge of the hall, looking down the lower flight
  out.span([x0, 2.992, top - 0.05], [m1, F + STAIR.rail, top + 0.05], { ...QUIET, c: wall });
  out.span([x0, F + STAIR.rail, top - 0.09], [m1 + 0.02, F + STAIR.rail + 0.045, top + 0.09], { ...QUIET, c: HONEY });
  solid([x0, 3, top - 0.05], [m1, F + STAIR.rail + 0.04, top + 0.05]);
  // edge of the upper floor over the lower steps, and the piece of ceiling behind it
  out.poly([[m1, 3, top], [x0, 3, top], [x0, F, top], [m1, F, top]], { ...QUIET, c: r.ceil }); // prettier-ignore
  out.poly([[x0, 3, top], [x1, 3, top], [x1, 3, z1], [x0, 3, z1]], { ...QUIET, c: r.ceil }); // prettier-ignore
  solid([x0, 3, top], [x1, 3.05, z1], 'ceiling');
  out.poly([[x0, h, z0], [x1, h, z0], [x1, h, top], [x0, h, top]], { ...QUIET, c: r.ceil }); // prettier-ignore
  solid([x0, h, z0], [x1, h + 0.1, top], 'ceiling');
  // white boards along the steps
  const skirt = (x, za, ya, zb, yb) => {
    const s = x < 0 ? 1 : -1,
      q = [[x + s * 0.012, ya, za], [x + s * 0.012, yb, zb], [x + s * 0.012, yb + 0.3, zb], [x + s * 0.012, ya + 0.3, za]]; // prettier-ignore
    out.poly(q, { ...QUIET, c: WHITE, two: 1 });
  };
  skirt(x0, z1, 0, back, LAND);
  skirt(x1, back, LAND, top, F);
  for (const [a, b] of [[[x0, LAND, back], [x0 + 0.014, LAND + 0.15, z0]], [[x0, LAND, z0], [x1, LAND + 0.15, z0 + 0.014]], [[x1 - 0.014, LAND, z0], [x1, LAND + 0.15, back]]]) out.span(a.map((v, i) => min(v, b[i])), a.map((v, i) => max(v, b[i])), { ...QUIET, c: WHITE }); // prettier-ignore
}
/** what is left of a flat shape inside a rectangle. q: [[u, v], ..] */
function clip(q, u0, u1, v0, v1) {
  for (const [k, at, s] of [[0, u0, 1], [0, u1, -1], [1, v0, 1], [1, v1, -1]]) {
    const out = [];
    q.forEach((p, i) => {
      const n = q[(i + 1) % q.length],
        a = (p[k] - at) * s,
        e = (n[k] - at) * s;
      if (a >= 0) out.push(p);
      if (a * e < 0) out.push(p.map((v, j) => v + ((n[j] - v) * a) / (a - e)));
    });
    q = out;
  }
  return q;
} // prettier-ignore
const SUNLIGHT = '#9a7c4c';
/** the sun that falls through the windows: every pane once more, as light on the floor and on the walls it reaches */
function sunIn(out, r, id) {
  const lit = { m: 'beam', s: null, c: SUNLIGHT };
  for (const w of WINDOWS) {
    if (w.room !== id || !w.sun) continue;
    const D = w.sun,
      [v0, v1] = [w.y[0], w.y[0] + (w.y[1] - w.y[0]) * (1 - (w.blind || 0))],
      [nu, nv, g] = w.look === 'french' ? [2, 4, 0.07] : w.look === 'white' ? [1, 2, 0.03] : [1, 1, 0.05];
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const u = (k) => w.at - w.w / 2 + (w.w * (i + k)) / nu + (k ? -g : g),
          v = (k) => v0 + ((v1 - v0) * (j + k)) / nv + (k ? -g : g) * 0.7,
          pane = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, e]) => onWall(r, w.side, u(a), v(e))), // prettier-ignore
          cast = (k, at, f) => pane.map((p) => ((t) => f(p.map((q, e) => q + D[e] * t)))((at - p[k]) / D[k])),
          floor = clip(cast(1, r.y, (p) => [p[0], p[2]]), r.x[0], r.x[1], r.z[0], r.z[1]); // prettier-ignore
        const up = (q) => (q.reduce((a, p, e) => a + p[0] * q[(e + 1) % q.length][1] - p[1] * q[(e + 1) % q.length][0], 0) > 0 ? [...q].reverse() : q); // prettier-ignore
        if (floor.length > 2)
          out.poly(
            up(floor).map(([x, z]) => [x, r.y + 0.026, z]),
            lit,
          );
        for (const side of ['x0', 'x1', 'z0', 'z1']) {
          const k = side[0] === 'x' ? 0 : 2,
            at = r[side[0]][+side[1]];
          if (side === w.side || D[k] * (side[1] === '1' ? 1 : -1) <= 0) continue;
          const [a, e] = k ? r.x : r.z,
            q = clip(
              cast(k, at, (p) => [k ? p[0] : p[2], p[1] - r.y]),
              a,
              e,
              0.16,
              r.h,
            );
          if (q.length < 3) continue;
          const us = q.map((p) => p[0]), vs = q.map((p) => p[1]); // prettier-ignore
          if (holes(id, side).some((h) => h[0] < max(...us) && h[1] > min(...us) && h[2] < max(...vs) && h[3] > min(...vs))) continue; // prettier-ignore
          sheet(out, r, side, up(q).reverse().map(([a, e]) => [a, e, 0.018]), lit.c, lit); // prettier-ignore
        }
      }
  }
}
export function shell(id) {
  const r = ROOMS[id],
    out = new Out({ id: 'shell ' + id, at: [0, 0, 0], surf: 'wall' });
  if (r.own) stairs(out, r);
  else {
    floorOf(out, r, id);
    ceilingOf(out, r);
    wallsOf(out, r, id);
    if (id === 'den') nooksOf(out, r);
    sunIn(out, r, id);
  }
  return out;
}
export { mix, rbox, curtain };
