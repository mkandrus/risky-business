// The rooms downstairs beside the living room: porch and entry, piano, stairs, dining, kitchen.
import { LAND, STAIR, RISE, TREAD } from './plan.js';
import { TURN } from './shell.js';
import { season, B, Q, hard, WOOD, sofa, table, chest, shelves, small, books, framed, wreath, garland, candle, potted, lantern, rug, spot, cushion, curtain, rbox, pic, tone, dice } from './kit.js'; // prettier-ignore
const { PI, sin, cos } = Math;
export const GOLD = '#c99a4a';
const RED = '#c8402f',
  BLACK = WOOD.black,
  { z0, z1, x0, x1 } = TURN;
const leg = (o, a, b, r, c, seg = 7) => o.rod(a, b, r, { ...Q, c, seg });
/** a bent stick through points */
export const bent = (o, P, r, c, seg = 6) => P.slice(1).forEach((p, i) => leg(o, P[i], p, r, c, seg));
/** a rail on the ceiling with lamps, along x. hang: where the lamps look */
export function track(o, w, n = 3) {
  B(o, [-w / 2, -0.05, -0.02], [w / 2, -0.01, 0.02], '#8d8a90');
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / n, s = i % 2 ? 1 : -1; // prettier-ignore
    leg(o, [x, -0.05, 0], [x, -0.12, 0], 0.012, '#8d8a90', 6);
    o.rod([x, -0.1, 0], [x + 0.03, -0.24, s * 0.08], 0.032, { ...Q, c: '#f3eee6', r2: 0.055, seg: 10 });
    o.ball([x + 0.031, -0.245, s * 0.083], 0.045, { m: 'glow', s: null, c: '#fff3c8', seg: 10, rings: 5 });
  }
}
/** a crown of wood along the tops of all walls */
export function crown(o, r, c = WOOD.white) {
  const [a, b] = r.x, [e, f] = r.z, y = r.h; // prettier-ignore
  for (const [h, d, k] of [
    [0.16, 0.05, -0.03],
    [0.09, 0.1, 0],
    [0.035, 0.13, 0.04],
  ]) {
    // prettier-ignore
    const q = { c: tone(c, k), skip: 'Y' };
    B(o, [a, y - h, e], [b, y, e + d], q.c, q);
    B(o, [a, y - h, f - d], [b, y, f], q.c, q);
    B(o, [a, y - h, e + d], [a + d, y, f - d], q.c, q);
    B(o, [b - d, y - h, e + d], [b, y, f - d], q.c, q);
  }
}
// ---------- porch and entry
/** the carved bench: honey-brown, slats, flowers in its back */
function bench(o, { w = 1.7 } = {}) {
  const c = '#b8703a', hi = tone(c, 0.1), d = 0.58; // prettier-ignore
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.04);
    leg(o, [x, 0, 0.05], [x, 1.0, 0.0], 0.035, c, 8);
    leg(o, [x, 0, d - 0.05], [x, 0.66, d - 0.05], 0.038, c, 8);
    o.ball([x, 0.2, d - 0.05], 0.052, { ...Q, c: hi, seg: 9, rings: 6 });
    bent(o, [[x, 0.78, 0.03], [x, 0.74, 0.3], [x, 0.67, 0.5], [x, 0.7, d + 0.04]], 0.036, hi, 8); // prettier-ignore
  }
  for (let i = 0; i < 6; i++) B(o, [-w / 2 + 0.02, 0.42, 0.06 + i * 0.086], [w / 2 - 0.02, 0.45, 0.13 + i * 0.086], i % 2 ? c : hi); // prettier-ignore
  B(o, [-w / 2, 0.35, d - 0.08], [w / 2, 0.42, d - 0.04], tone(c, -0.1));
  B(o, [-w / 2, 0.93, -0.01], [w / 2, 1.03, 0.035], hi);
  B(o, [-w / 2, 0.55, 0.01], [w / 2, 0.61, 0.045], c);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * (w / 4 - 0.01), W = w / 8 - 0.05; // prettier-ignore
    B(o, [x - W, 0.61, 0.01], [x + W, 0.93, 0.02], tone(c, -0.22));
    for (let k = 0; k < 6; k++) o.in(x, 0.77, 0.03, 0, (q) => q.box([cos((k / 6) * PI * 2) * 0.05, sin((k / 6) * PI * 2) * 0.05, 0], [0.075, 0.036, 0.014], { ...Q, c: hi, roll: (k / 6) * PI * 2 })); // prettier-ignore
    for (const s of [-1, 1]) B(o, [x + s * W - 0.02, 0.61, 0.0], [x + s * W + 0.02, 0.93, 0.04], c);
  }
  o.rod([-0.62, 0.55, 0.2], [0.18, 0.55, 0.2], 0.1, { m: 'soft', s: null, c: '#f6ecd6', seg: 14 });
  for (const [x, c2] of [[-0.42, '#3d5a80'], [-0.32, RED], [-0.12, RED], [-0.02, '#3d5a80']]) o.rod([x, 0.55, 0.2], [x + 0.05, 0.55, 0.2], 0.103, { m: 'soft', s: null, c: c2, seg: 14 }); // prettier-ignore
  cushion(o, 0.58, 0.45, 0.2, '#f6ecd6', { k: 0.36, yaw: -0.2 });
  hard(o, [-w / 2, 0, 0.0], [w / 2, 0.45, d]);
  hard(o, [-w / 2, 0.45, 0.0], [w / 2, 1.0, 0.06]);
}
/** an arched mirror */
function arched(o, w, h, c = BLACK) {
  const P = (k) => {
    const q = [[-w / 2 + k, k], [w / 2 - k, k]]; // prettier-ignore
    for (let i = 0; i <= 10; i++) q.push([cos((i / 10) * PI) * (w / 2 - k), h - w / 2 + sin((i / 10) * PI) * (w / 2 - k)]); // prettier-ignore
    return q;
  };
  o.prism(P(0), 0, 0.03, { ...Q, c });
  o.poly(P(0.035).map(([x, y]) => [x, y, 0.038]), { ...Q, c: '#cfe0e4' }); // prettier-ignore
}
/** the charm of blue glass in the strip of light over the door: rings one in the other. Hangs from 0 */
function charm(o) {
  leg(o, [0, 0, 0], [0, -0.05, 0], 0.003, '#f3ead6', 4);
  for (const [r, c, z] of [[0.11, '#2a52c4', 0], [0.064, '#fbfaf4', 0.01], [0.046, '#63bfe6', 0.013], [0.024, '#1f2b4c', 0.016]]) o.rod([0, -0.16, -0.006 - z], [0, -0.16, 0.006 + z], r, { m: 'prop', s: null, c, seg: 22 }); // prettier-ignore
}
export function porch(put, r) {
  const [X0] = r.x, [Z0, Z1] = r.z; // prettier-ignore
  put(bench, [-4.45, 0, Z1 - 0.03], z1);
  put((o) => shelves(o, { w: 0.92, d: 0.34, h: 1.86, n: 5, c: '#7a3f34', fill: (q, i, y, a, b, z) => {
    if (i === 0) return books(q, a, b - 0.2, y, z, 5, 0.25);
    const e = dice(i * 3 + 1);
    for (let k = 0; k < 3; k++) small(q, a + 0.14 + k * 0.28, y, z + 0.13, ['bowl', 'top', 'jar', 'ball'][(i + k) % 4], e, 1.25);
  } }), [-6.36, 0, Z1], z1); // prettier-ignore
  put((o) => (lantern(o, -0.24, 0, 0.18, { k: 1.25 }), candle(o, 0.06, 0, 0.18, { stick: 0.16 }), small(o, 0.28, 0, 0.18, 'top', dice(4), 1.7)), [-6.36, 1.9, Z1], z1); // prettier-ignore
  put((o) => {
    for (const [k, x, y, w, h, c] of [['hills', 0.95, 2.05, 0.5, 0.6, GOLD], ['boat', 0.95, 1.42, 0.46, 0.54, '#b9b4ae'], ['top1', 0.28, 1.98, 0.48, 0.58, GOLD], ['crab', 0.28, 1.36, 0.46, 0.54, GOLD], ['peaks', -0.42, 1.98, 0.5, 0.62, '#b9b4ae'], ['frog', -0.42, 1.35, 0.44, 0.5, GOLD], ['house', -1.12, 1.7, 0.56, 0.7, GOLD]]) framed(o, k, x, y, w, h, { c, t: 0.045, mat: 0.08 }); // prettier-ignore
  }, [-4.4, 0, Z1], z1); // prettier-ignore
  put((o) => (o.in(0, 1.5, 0, 0, (q) => arched(q, 0.24, 0.46)), framed(o, 'cat', 0, 1.28, 0.28, 0.3, { c: '#8a6a44', mat: 0.05, inner: '#4f6a5c' })), [X0, 0, 10.75], x0); // prettier-ignore
  put(charm, [X0 + 0.02, 2.64, 11.85], x0, { live: 'charm', calm: 1 });
  put((o) => track(o, 1.9), [-4.4, 3, 12.35]);
  // a little old table with a folded quilt
  put((o) => {
    table(o, { w: 0.62, d: 0.36, h: 0.52, c: '#8a6242', leg: 0.045 });
    rbox(o, [-0.1, 0.56, 0], [0.36, 0.09, 0.3], 0.03, { c: '#b8403a', s: null });
    for (let i = 0; i < 6; i++) B(o, [-0.25 + (i % 3) * 0.1, 0.6, -0.11 + ((i / 3) | 0) * 0.11], [-0.17 + (i % 3) * 0.1, 0.612, -0.03 + ((i / 3) | 0) * 0.11], ['#f3e2b8', '#4f7d5c', '#e2b45c'][(i * 2) % 3]); // prettier-ignore
  }, [-2.55, 0, Z0 + 0.22], z0); // prettier-ignore
}
export function entry(put, r) {
  const [X0, X1] = r.x, Z1 = r.z[1]; // prettier-ignore
  put((o) => framed(o, 'world', 0, 1.72, 1.52, 0.98, { c: GOLD, t: 0.065, mat: 0, d: 0.045 }), [X0, 0, 9.64], x0);
  put((o) => (framed(o, 'bridge', -0.19, 1.62, 0.34, 0.46, {}), framed(o, 'moon', 0.17, 1.66, 0.34, 0.5, {})), [X1, 0, 9.2], x1); // prettier-ignore
  put((o) => {
    // small pieces of cloth on a string, beside the door to the kitchen
    const e = dice(27);
    leg(o, [0, 0.72, 0.012], [0, 2.3, 0.012], 0.004, '#8d6a44', 4);
    for (let i = 0; i < 25; i++) B(o, [-0.03 + e.in(-0.008, 0.008), 0.76 + i * 0.06, 0.012], [0.03 + e.in(-0.008, 0.008), 0.81 + i * 0.06, 0.022], e.of(['#f3e2c4', '#5a8a62', '#c8506a', '#f3e2c4', '#4c68a0', '#d9a77a', '#8fa9a4'])); // prettier-ignore
  }, [X1, 0, 9.66], x1); // prettier-ignore
  put((o) => (track(o, 1.4, 2)), [-0.4, 3, 10.9]); // prettier-ignore
  put((o) => {
    chest(o, { w: 1.1, d: 0.36, h: 0.84, c: WOOD.honey, rows: [[1.6, 3, 'door'], [0.5, 3]] }); // prettier-ignore
    potted(o, -0.34, 0.875, 0.19, { r: 0.09, h: 0.14, c: '#5f8a9c', l: 0.34, n: 18 });
    lantern(o, 0.3, 0.875, 0.19, { k: 1.1 });
    small(o, 0.02, 0.875, 0.2, 'bowl', dice(3), 1.5);
    framed(o, 'red', 0, 1.68, 0.62, 0.8, { mat: 0.09 });
  }, [-1.16, 0, Z1], z1); // prettier-ignore
}
// ---------- stairs
/** a small lamp low in the wall behind slats, with a warm glow round it */
function louvre(o) {
  B(o, [-0.085, -0.06, 0], [0.085, 0.06, 0.012], WOOD.white);
  for (let i = 0; i < 4; i++) B(o, [-0.06, -0.044 + i * 0.024, 0.012], [0.06, -0.03 + i * 0.024, 0.017], '#fff0b8', { m: 'glow' }); // prettier-ignore
  for (const [r, c] of [[0.52, '#1c160a'], [0.36, '#241c0d'], [0.22, '#33280f']]) o.poly(Array.from({ length: 20 }, (_, i) => [cos((i / 20) * PI * 2) * r, sin((i / 20) * PI * 2) * r * 0.8, 0.022 + (0.52 - r) * 0.04]), { m: 'beam', s: null, c }); // prettier-ignore
}
/** the fan of light such a lamp throws over the wall beside it. rays: [angle, from, to, how broad at the end] */
function rays(o, to, list, c = '#6e5c34') {
  for (const [a, k0, k1, w] of list) {
    const P = (k, e) => [to * (cos(a) * k - sin(a) * e), sin(a) * k + cos(a) * e, 0.022],
      q = (e, f, z = 0) => { const p = [P(k0, -e * 0.3), P(k1, -e), P(k1, e), P(k0, e * 0.3)].map(([x, y, d]) => [x, y, d + z]); o.poly(to > 0 ? p : p.reverse(), { m: 'beam', s: null, c: f }); }; // prettier-ignore
    q(w, tone(c, -0.5));
    q(w * 0.5, c, 0.006);
  }
}
export function stairs(put, r) {
  const [X0, X1] = r.x, Z0 = r.z[0], h = LAND, [M0, M1] = STAIR.mid, warm = '#3a2d14'; // prettier-ignore
  // the lamp at the landing throws its rays over the wall under the pictures and on along the wall between the flights
  put(louvre, [X0, h + 0.34, Z0 + 0.62], x0);
  put((o) => rays(o, 1, [[0.03, 0.2, 1.35, 0.022], [-0.1, 0.16, 1.35, 0.03], [-0.25, 0.2, 1.1, 0.026], [-0.42, 0.22, 0.7, 0.024]]), [X0 + 0.02, h + 0.33, Z0], z0); // prettier-ignore
  put((o) => rays(o, 1, [[0.12, 0.02, 0.95, 0.026], [-0.05, 0.02, 1.2, 0.034], [-0.22, 0.05, 0.9, 0.03]]), [M0, h + 0.26, STAIR.back + 0.03], x1); // prettier-ignore
  put(louvre, [M0, 1.38, 7.35], x1);
  put(louvre, [M1, h + 0.92, 7.0], x0);
  put(louvre, [X1, h + 0.34, Z0 + 0.5], x1);
  put((o) => rays(o, -1, [[0.02, 0.18, 1.1, 0.022], [-0.13, 0.16, 1.2, 0.03], [-0.3, 0.2, 0.85, 0.024]]), [X1 - 0.02, h + 0.33, Z0], z0); // prettier-ignore
  // pools of warm light on the steps below the lamps
  const pool = (a, b, y, z, dir, c) => {
    const e = z + dir * TREAD, Y = y + 0.006; // prettier-ignore
    put((o) => {
      o.poly(dir < 0 ? [[a, Y, z], [b, Y, z], [b, Y, e], [a, Y, e]] : [[a, Y, e], [b, Y, e], [b, Y, z], [a, Y, z]], { m: 'beam', s: null, c }); // prettier-ignore
      const f = z - dir * 0.006;
      o.poly(dir < 0 ? [[a, y - RISE, f], [b, y - RISE, f], [b, y, f], [a, y, f]] : [[b, y - RISE, f], [a, y - RISE, f], [a, y, f], [b, y, f]], { m: 'beam', s: null, c: tone(c, -0.4) }); // prettier-ignore
    }, [0, 0, 0]); // prettier-ignore
  };
  for (const [i, c] of [[4, tone(warm, -0.4)], [5, warm], [6, tone(warm, -0.3)]]) pool(X0 + 0.12, M0 - 0.02, RISE * (i + 1), 8.86 - TREAD * i, -1, c); // prettier-ignore
  for (const [j, c] of [[1, tone(warm, -0.3)], [2, warm], [3, tone(warm, -0.4)]]) pool(M1 + 0.02, X1 - 0.12, h + RISE * (j + 1), STAIR.back + TREAD * j, 1, c); // prettier-ignore
  // daylight from the living room falls through the lattice and draws it on the wall opposite
  put((o) => {
    const c = '#5f5236', nx = 6, ny = 6; // prettier-ignore
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const long = (i * 2 + j * 3) % 5, w = long === 0 ? 1.85 : 0.82, t = long === 2 ? 1.8 : 0.8; // prettier-ignore
        if ((i * 2 + (j - 1) * 3) % 5 === 2 || (i > 0 && ((i - 1) * 2 + j * 3) % 5 === 0)) continue;
        const u = (a) => 0.42 + a * 0.29, v = (b, a) => 0.98 + b * 0.19 - a * 0.045; // prettier-ignore
        const a1 = Math.min(nx, i + w), b1 = Math.min(ny, j + t); // prettier-ignore
        o.poly([[-0.018, v(j, i), u(i)], [-0.018, v(j, a1), u(a1)], [-0.018, v(b1, a1), u(a1)], [-0.018, v(b1, i), u(i)]], { m: 'beam', s: null, c }); // prettier-ignore
      }
  }, [X1, h, Z0]); // prettier-ignore
  // pictures all the way up
  put((o) => {
    framed(o, 'mirror', -0.24, 1.5, 0.42, 0.5, { t: 0.085, mat: 0 });
    framed(o, 'gull', 0.24, 1.68, 0.34, 0.26, { c: WOOD.white, t: 0.03, mat: 0.03, part: [0, 0.2, 1, 0.8] });
    framed(o, 'wood', 0.25, 1.3, 0.34, 0.42, { t: 0.045 });
  }, [X0 + 0.68, h, Z0], z0); // prettier-ignore
  put((o) => framed(o, 'top2', 0, 0, 0.78, 0.98, { t: 0.09, mat: 0 }), [X0, 2.5, 8.1], x0);
  put((o) => framed(o, 'nest', 0, 0, 0.6, 0.78, { t: 0.075, mat: 0 }), [X0, 3.12, 7.15], x0);
  put((o) => framed(o, 'boat', 0, 0, 0.46, 0.58, { t: 0.06, mat: 0.03 }), [X0, 3.56, 6.3], x0);
  put((o) => framed(o, 'peaks', 0, 0, 0.44, 0.56, { t: 0.05 }), [X1, h + 2.55, 7.75], x1);
  put((o) => {
    // a thin lamp of glass beside the lattice
    B(o, [-0.05, -0.2, 0], [0.05, 0.12, 0.02], '#8d8a90');
    o.lathe([0, -0.1, 0.07], [[0.03, 0], [0.045, 0.04], [0.05, 0.3], [0.0, 0.4]], { m: 'glow', s: null, c: '#fff1cc', seg: 12 }); // prettier-ignore
  }, [X0 + 0.92, h + 2.5, Z0], z0); // prettier-ignore
  put((o) => {
    // a globe of milk glass high up
    o.lathe([0, -0.1, 0], [[0.05, 0], [0.075, 0.06], [0.075, 0.1]], { ...Q, m: 'metal', c: '#a8824a', seg: 14 });
    o.ball([0, -0.21, 0], 0.14, { m: 'glow', s: null, c: '#fff6e0', seg: 18, rings: 12 });
  }, [0.4, r.h, 7.0]); // prettier-ignore
  // the little gate before the steps to the cellar
  put((o) => {
    const w = X1 - STAIR.mid[1] - 0.04;
    for (const y of [0.12, 0.72]) B(o, [-w / 2, y, -0.02], [w / 2, y + 0.07, 0.02], WOOD.white);
    for (let i = 0; i < 9; i++) {
      const x = -w / 2 + 0.05 + ((w - 0.1) * i) / 8;
      B(o, [x - 0.025, 0.04, 0.02], [x + 0.025, 0.86, 0.035], tone(WOOD.white, 0.03));
      o.poly([[x - 0.025, 0.86, 0.035], [x + 0.025, 0.86, 0.035], [x, 0.9, 0.035]], { ...Q, c: WOOD.white, two: 1 }); // prettier-ignore
    }
    o.ball([w / 2 - 0.12, 0.75, 0.05], 0.03, { m: 'metal', s: null, c: '#e0b85a', seg: 9, rings: 5 });
    hard(o, [-w / 2, 0, -0.04], [w / 2, 0.9, 0.04]);
  }, [(STAIR.mid[1] + X1) / 2, 0, STAIR.gate]); // prettier-ignore
}
// ---------- piano
function piano(o) {
  const c = '#75423a', w = 1.5, d = 0.6; // prettier-ignore
  B(o, [-w / 2, 0.06, 0], [w / 2, 1.3, 0.34], c);
  B(o, [-w / 2 - 0.03, 1.3, 0], [w / 2 + 0.03, 1.34, 0.38], tone(c, 0.1));
  B(o, [-w / 2 + 0.06, 0.16, 0.34], [w / 2 - 0.06, 0.6, 0.35], tone(c, 0.08), { skip: 'z' });
  B(o, [-w / 2 + 0.06, 0.92, 0.34], [w / 2 - 0.06, 1.24, 0.35], tone(c, 0.08), { skip: 'z' });
  for (const s of [-1, 1]) {
    B(o, [s > 0 ? w / 2 - 0.07 : -w / 2, 0.06, 0.34], [s > 0 ? w / 2 : -w / 2 + 0.07, 0.8, d], tone(c, -0.06), {
      skip: 'z',
    });
    leg(o, [s * (w / 2 - 0.05), 0, d - 0.04], [s * (w / 2 - 0.05), 0.62, d - 0.04], 0.035, tone(c, -0.12), 9);
  }
  B(o, [-w / 2, 0.62, 0.3], [w / 2, 0.7, d], tone(c, -0.05));
  B(o, [-w / 2 + 0.08, 0.7, 0.42], [w / 2 - 0.08, 0.725, d - 0.02], '#fffaf0');
  B(o, [-w / 2 + 0.08, 0.7, 0.34], [w / 2 - 0.08, 0.76, 0.42], '#3a2a30');
  const n = 36, W = (w - 0.16) / n; // prettier-ignore
  for (let i = 1; i < n; i++) {
    const x = -w / 2 + 0.08 + W * i;
    B(o, [x - 0.0015, 0.7255, 0.42], [x + 0.0015, 0.7265, d - 0.02], '#b9b0a8', { skip: 'xXyzZ' });
    if (![0, 3].includes(i % 7)) B(o, [x - 0.011, 0.725, 0.42], [x + 0.011, 0.742, 0.51], '#38303c');
  }
  // sheet of music, and the runner with its lace
  o.in(0.0, 0.93, 0.37, 0, (q) => q.box([0, 0.13, 0.02], [0.34, 0.24, 0.008], { ...Q, c: '#fff6e2', pitch: -0.18 }));
  for (let i = 0; i < 4; i++) B(o, [-0.13, 0.98 + i * 0.045, 0.408 - i * 0.008], [0.13, 0.984 + i * 0.045, 0.41 - i * 0.008], '#8f8494'); // prettier-ignore
  B(o, [-w / 2 - 0.05, 1.342, 0.02], [w / 2 + 0.05, 1.35, 0.4], RED);
  pic(o, 'lace', [[-w / 2 - 0.05, 1.17, 0.402], [w / 2 + 0.05, 1.17, 0.402], [w / 2 + 0.05, 1.35, 0.4], [-w / 2 - 0.05, 1.35, 0.4]], { part: [0, 0.4, 1, 0.98] }); // prettier-ignore
  for (const [x, k, s] of [[-0.55, 'jar', 1], [-0.3, 'top', 6], [0.42, 'ball', 3], [0.6, 'jar', 8]]) small(o, x, 1.35, 0.2, k, dice(s), 1.5); // prettier-ignore
  framed(o, 'sea', 0.04, 1.86, 0.66, 0.52, { c: '#8a6a44', part: [0, 0.16, 1, 0.8] });
  hard(o, [-w / 2, 0, 0], [w / 2, 1.34, 0.36]);
  hard(o, [-w / 2, 0.6, 0.34], [w / 2, 0.74, d]);
}
function stool(o) {
  o.drum([0, 0.47, 0], 0.17, 0.05, { ...Q, c: '#5d3a34', seg: 18 });
  leg(o, [0, 0.2, 0], [0, 0.47, 0], 0.028, '#4b3634', 8);
  for (let i = 0; i < 4; i++) bent(o, [[0, 0.26, 0], [cos(i * PI / 2) * 0.1, 0.2, sin(i * PI / 2) * 0.1], [cos(i * PI / 2) * 0.16, 0, sin(i * PI / 2) * 0.16]], 0.018, '#4b3634'); // prettier-ignore
  o.hard({ t: 'cyl', c: o.P(0, 0.26, 0), r: 0.17, h: 0.26 }, o.o({ s: 'wood' }));
}
/** a rocking chair of bent wood, turning on the floor under it: its origin lies on the floor under its middle */
function rocker(o, { k = 1, c = '#4a3338', seat = '#c9965a' } = {}) {
  const R = 1.05 * k, W = 0.29 * k; // prettier-ignore
  for (const s of [-1, 1]) {
    const x = s * W, run = []; // prettier-ignore
    for (let i = 0; i <= 8; i++) {
      const a = -0.55 + (i / 8) * 1.02;
      run.push([x, 0.02 + R * (1 - cos(a)), R * sin(a)]);
    }
    bent(o, run, 0.019 * k, c, 7);
    leg(o, [x, 0.05 * k, 0.2 * k], [x, 0.42 * k, 0.24 * k], 0.017 * k, c);
    leg(o, [x, 0.05 * k, -0.2 * k], [x, 0.42 * k, -0.18 * k], 0.017 * k, c);
    bent(o, [[x, 0.42 * k, 0.24 * k], [x, 0.6 * k, 0.32 * k], [x, 0.7 * k, 0.24 * k], [x, 0.68 * k, 0.0], [x, 0.64 * k, -0.26 * k]], 0.018 * k, c, 7); // prettier-ignore
    bent(o, [[x * 0.92, 0.42 * k, -0.18 * k], [x * 0.92, 0.75 * k, -0.33 * k], [x * 0.92, 1.12 * k, -0.42 * k]], 0.02 * k, c, 7); // prettier-ignore
  }
  bent(o, [[-W * 0.92, 1.12 * k, -0.42 * k], [-W * 0.5, 1.19 * k, -0.435 * k], [W * 0.5, 1.19 * k, -0.435 * k], [W * 0.92, 1.12 * k, -0.42 * k]], 0.02 * k, c, 7); // prettier-ignore
  rbox(o, [0, 0.43 * k, 0.03 * k], [W * 2 - 0.02, 0.05 * k, 0.5 * k], 0.02 * k, { c: seat, s: null });
  rbox(o, [0, 0.8 * k, -0.335 * k], [W * 1.76, 0.68 * k, 0.03 * k], 0.012 * k, { c: tone(seat, 0.06), s: null, pitch: -0.24 }); // prettier-ignore
}
/** a stuffed animal that sits. ears: how long */
export function plush(o, x, y, z, k, c, { ears = 0.3, yaw = 0, belly = tone(c, 0.35) } = {}) {
  o.in(x, y, z, yaw, (q) => {
    const S = (p, r, col, e = {}) => q.ball(p.map((v) => v * k), r * k, { m: 'soft', s: null, c: col, seg: 12, rings: 8, ...e }); // prettier-ignore
    S([0, 0.13, 0], 0.13, c);
    S([0, 0.12, 0.045], 0.1, belly);
    S([0, 0.32, 0.02], 0.105, c);
    S([0, 0.29, 0.1], 0.045, belly);
    S([0, 0.305, 0.142], 0.014, '#3a2f3a', { seg: 7, rings: 5 });
    for (const s of [-1, 1]) {
      S([s * 0.042, 0.345, 0.112], 0.013, '#2f2838', { seg: 7, rings: 5 });
      if (ears > 0.5)
        q.rod([s * 0.04 * k, 0.38 * k, 0], [s * 0.07 * k, (0.4 + ears * 0.25) * k, -0.02 * k], 0.026 * k, { m: 'soft', s: null, c, seg: 8 }), S([s * 0.07, 0.4 + ears * 0.25, -0.02], 0.027, c, { seg: 8, rings: 5 }); // prettier-ignore
      else S([s * 0.075, 0.405, 0.01], 0.04, c, { seg: 9, rings: 6 });
      S([s * 0.08, 0.05, 0.12], 0.05, c, { seg: 10, rings: 6 });
      S([s * 0.12, 0.2, 0.05], 0.042, c, { seg: 10, rings: 6 });
    }
  });
}
/** two curtains drawn to the sides, on a dark rod. Its middle at the top of the window */
export function drapes(o, w, y0, c, { rod = BLACK, tie = 0.42, z = 0.12, amp = 0.025, thin = 0 } = {}) {
  leg(o, [-w / 2 - 0.12, 0.03, z], [w / 2 + 0.12, 0.03, z], 0.014, rod, 8);
  for (const s of [-1, 1]) {
    o.ball([s * (w / 2 + 0.13), 0.03, z], 0.028, { ...Q, c: rod, seg: 9, rings: 6 });
    const a = [s * (w / 2 + 0.06), s * (w / 2 - w * tie * 0.9)].sort((p, q) => p - q);
    curtain(o, a[0], a[1], y0, 0.01, z, c, { folds: 5, amp, thin });
  }
}
export function music(put, r) {
  const [X0, X1] = r.x, [Z0, Z1] = r.z; // prettier-ignore
  put(piano, [-4.78, 0, Z0], z0);
  put(stool, [-4.78, 0, Z0 + 0.98]);
  // the window side
  put((o) => {
    table(o, { w: 1.25, d: 0.42, h: 0.74, c: '#5d4440', leg: 0.05 });
    rbox(o, [0, 0.748, 0], [1.05, 0.014, 0.44], 0.006, { c: RED, s: null });
    potted(o, -0.36, 0.755, 0, { r: 0.08, h: 0.12, c: '#4f8a7c', l: 0.26 });
    small(o, 0.02, 0.755, 0.02, 'top', dice(5), 1.5);
    small(o, 0.34, 0.755, 0.0, 'jar', dice(1), 1.5);
  }, [X0 + 0.25, 0, 8], x0); // prettier-ignore
  put((o) => drapes(o, 1.5, -2.2, '#f4dfb4', { tie: 0.3 }), [X0, 2.48, 8], x0);
  put((o) => framed(o, 'moon', 0, 1.62, 0.52, 0.68, { t: 0.05 }), [X0, 0, 6.55], x0);
  put((o) => {
    // a lamp on a thin brass foot
    o.drum([0, 0, 0], 0.13, 0.025, { ...Q, c: '#a8824a', seg: 18 });
    bent(o, [[0, 0, 0], [0, 1.32, 0], [0.04, 1.44, 0], [0.16, 1.46, 0], [0.2, 1.38, 0]], 0.012, '#b8925a'); // prettier-ignore
    o.lathe([0.2, 1.2, 0], [[0.04, 0.17], [0.1, 0.12], [0.12, 0.03], [0.11, 0.02]].reverse(), { ...Q, m: 'glow', c: '#fff3cf', seg: 16 }); // prettier-ignore
  }, [-6.0, 0, Z0 + 0.35]); // prettier-ignore
  put((o) => {
    chest(o, { w: 0.86, d: 0.5, h: 1.74, c: '#5a3640', rows: [[1, 2, 'door'], [1.4, 2, 'door']], crown: 1 }); // prettier-ignore
    potted(o, 0.1, 1.88, 0.25, { r: 0.1, h: 0.14, c: '#e2b45c', l: 0.3, n: 18 });
  }, [X0, 0, 9.72], x0); // prettier-ignore
  // the sofa side
  put((o) => sofa(o, { w: 2.0, n: 2, c: '#7f828c', pillows: [[-0.66, '#c03a35', 0.3], [-0.38, '#d2574a', 0.05, 0.7], [0.68, 'eye', -0.35]] }), [X1, 0, 7.85], x1); // prettier-ignore
  put((o) => {
    wreath(o, 0, 0, 0.02, 0.34, { bow: 0, seed: 9 });
    for (let i = 0; i < 14; i++) o.ball([cos(i * 2.4) * (0.24 + (i % 3) * 0.05), sin(i * 2.4) * (0.24 + (i % 3) * 0.05), 0.075], 0.011, { m: 'glow', s: null, c: '#fff6d8', seg: 6, rings: 4 }); // prettier-ignore
  }, [X1, 1.72, 7.85], x1); // prettier-ignore
  put((o) => {
    shelves(o, { w: 0.86, d: 0.27, h: 1.66, n: 5, c: '#8a5038', fill: (q, i, y, a, b, z) => (i === 3 ? (small(q, a + 0.14, y, z + 0.1, 'top', dice(9), 1.3), books(q, a + 0.3, b, y, z, 7)) : books(q, a, b - (i % 2) * 0.15, y, z, i + 11, 0.24)) }); // prettier-ignore
    framed(o, 'peaks', -0.12, 1.98, 0.38, 0.48, {});
    small(o, 0.26, 1.7, 0.14, 'jar', dice(12), 1.7);
  }, [X1, 0, 6.18], x1); // prettier-ignore
  // the carpet, the chest, two rocking chairs
  put((o) => rug(o, 'diamonds', 3.0, 2.3, { y: 0.008 }), [-4.55, 0, 7.75], 90);
  put((o) => {
    chest(o, { w: 0.86, d: 0.46, h: 0.42, c: '#b06a42', rows: [], top: 0.02, foot: 0.03 });
    rbox(o, [0, 0.46, 0.23], [0.96, 0.012, 0.3], 0.005, { c: '#f3e2b8', s: null });
    B(o, [-0.48, 0.46, 0.09], [0.48, 0.473, 0.11], RED, { skip: 'y' });
    B(o, [-0.48, 0.46, 0.35], [0.48, 0.473, 0.37], RED, { skip: 'y' });
    for (const x of [-0.08, 0.02, 0.12]) candle(o, x, 0.466, 0.23, { stick: 0.12 + x, h: 0.08, r: 0.018, wood: BLACK });
  }, [-4.32, 0, 7.75], 90); // prettier-ignore
  put((o) => (rocker(o), cushion(o, 0, 0.46, -0.1, '#e9d6b2', { k: 0.38, lean: 0.3 })), [-5.95, 0, 9.05], 118, { live: 'rocker' }); // prettier-ignore
  put((o) => hard(o, [-0.3, 0, -0.25], [0.3, 0.44, 0.28], 'soft'), [-5.95, 0, 9.05], 118);
  put((o) => {
    rocker(o, { k: 0.72, c: '#7a4a3a', seat: '#a8683f' });
    plush(o, -0.09, 0.33, 0.03, 0.62, '#a5744c');
    plush(o, 0.1, 0.33, 0.0, 0.7, '#cfc6bd', { ears: 0.8 });
    plush(o, 0.0, 0.33, 0.13, 0.46, '#7f8fa8');
  }, [-2.62, 0, 9.55], -125, { live: 'bears' }); // prettier-ignore
  put((o) => hard(o, [-0.2, 0, -0.2], [0.2, 0.55, 0.2], 'soft'), [-2.62, 0, 9.55], -125);
  put((o) => crown(o, r), [0, 0, 0]);
  for (const x of [-5.7, -3.3]) put((o) => track(o, 2.2, 3), [x, 3, 7.6], 90);
}
// ---------- dining
/** a black chair with a cane back and a striped seat */
export function chair(o, { arms = 0, c = BLACK } = {}) {
  const w = 0.23, d = 0.22; // prettier-ignore
  for (const s of [-1, 1]) {
    leg(o, [s * w, 0, d], [s * w, 0.44, d], 0.02, c);
    leg(o, [s * w, 0, -d - 0.03], [s * w, 0.46, -d], 0.02, c);
    leg(o, [s * w, 0.46, -d], [s * (w - 0.015), 1.06, -d - 0.09], 0.02, c);
    leg(o, [s * w, 0.16, d], [s * w, 0.16, -d], 0.013, c, 6);
    if (arms) bent(o, [[s * w, 0.7, -d - 0.03], [s * (w + 0.03), 0.7, 0.05], [s * (w + 0.03), 0.66, d - 0.02], [s * w, 0.44, d]], 0.018, c); // prettier-ignore
  }
  leg(o, [-w, 0.16, 0], [w, 0.16, 0], 0.013, c, 6);
  B(o, [-w - 0.02, 0.41, -d - 0.02], [w + 0.02, 0.45, d + 0.02], c);
  rbox(o, [0, 0.475, 0], [w * 2, 0.06, d * 2], 0.025, { pic: 'stripe', c: '#fff', s: null });
  const back = (y) => -d - (y - 0.46) * 0.15;
  const arch = (u) => 1.06 + 0.07 * (1 - u * u);
  for (let i = 0; i < 6; i++) {
    const a = -1 + i / 3, b = -1 + (i + 1) / 3; // prettier-ignore
    leg(o, [a * (w - 0.015), arch(a), back(1.06)], [b * (w - 0.015), arch(b), back(1.06)], 0.021, c);
    o.poly([[a * (w - 0.02), 0.6, back(0.6)], [b * (w - 0.02), 0.6, back(0.6)], [b * (w - 0.02), arch(b), back(1.06)], [a * (w - 0.02), arch(a), back(1.06)]], { ...Q, m: 'thin', c: '#c0a47c', two: 1 }); // prettier-ignore
  }
  for (let i = 1; i < 7; i++) leg(o, [-w + 0.02 + ((w * 2 - 0.04) * i) / 7, 0.6, back(0.6) + 0.002], [-w + 0.02 + ((w * 2 - 0.04) * i) / 7, 1.1, back(1.08) + 0.002], 0.0035, '#6d5a4c', 4); // prettier-ignore
  for (let i = 1; i < 7; i++) leg(o, [-w + 0.02, 0.6 + i * 0.066, back(0.6 + i * 0.066) + 0.002], [w - 0.02, 0.6 + i * 0.066, back(0.6 + i * 0.066) + 0.002], 0.0035, '#6d5a4c', 4); // prettier-ignore
  leg(o, [-w, 0.6, back(0.6)], [w, 0.6, back(0.6)], 0.017, c);
  hard(o, [-w, 0, -d], [w, 0.5, d]);
  hard(o, [-w, 0.5, -d - 0.1], [w, 1.1, -d]);
}
/** black arms with six dark shades, green and red ribbons round it. Hangs from 0 */
function chandelier(o) {
  const c = BLACK, y = -0.92; // prettier-ignore
  o.drum([0, -0.03, 0], 0.06, 0.03, { ...Q, c, seg: 14 });
  leg(o, [0, 0, 0], [0, y + 0.3, 0], 0.008, c, 5);
  leg(o, [0, y + 0.3, 0], [0, y - 0.1, 0], 0.022, c, 8);
  o.ball([0, y - 0.12, 0], 0.04, { ...Q, c, seg: 10, rings: 6 });
  const P = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2, k = cos(a), s = sin(a), R = 0.44; // prettier-ignore
    bent(o, [[0, y, 0], [k * 0.2, y - 0.1, s * 0.2], [k * 0.36, y - 0.07, s * 0.36], [k * R, y + 0.04, s * R]], 0.011, c); // prettier-ignore
    o.drum([k * R, y + 0.04, s * R], 0.035, 0.014, { ...Q, c, seg: 10 });
    o.drum([k * R, y + 0.05, s * R], 0.012, 0.09, { ...Q, c: '#fff1d6', seg: 7 });
    o.lathe(
      [k * R, y + 0.11, s * R],
      [
        [0.095, 0],
        [0.058, 0.14],
      ],
      { ...Q, c: '#4d5870', seg: 14, two: 1 },
    );
    o.ball([k * R, y + 0.13, s * R], 0.04, { m: 'glow', s: null, c: '#fff0bd', seg: 8, rings: 5 });
    P.push([k * 0.4, y - 0.02, s * 0.4], [cos(a + PI / 6) * 0.36, y - 0.11, sin(a + PI / 6) * 0.36]);
    curtain(o, k * 0.36 - 0.016, k * 0.36 + 0.016, y - 0.36, y - 0.05, s * 0.36, season.summer ? ['#ee5a8b', '#ffc23d', '#2f9fa0'][i % 3] : i % 2 ? RED : '#e2574a', { folds: 1, amp: 0.02 }); // prettier-ignore
  }
  garland(o, [...P, P[0]], { lights: 0, k: 0.8, seed: 12 });
}
/** the long honey-coloured cabinet: glass above, doors below, a crown of wood. Along x, its back at 0 */
function dresser(o, { w = 4.2 } = {}) {
  const c = '#d79a56', n = 4, W = w / n, e = dice(21); // prettier-ignore
  chest(o, {
    w,
    d: 0.52,
    h: 0.92,
    c,
    rows: [
      [1.5, 8, 'door'],
      [0.5, 4],
    ],
    knob: '#f0e2c4',
    top: 0,
  });
  B(o, [-w / 2 + 0.01, 0.955, 0], [w / 2 - 0.01, 2.62, 0.03], tone(c, 0.18));
  B(o, [-w / 2, 2.5, 0], [w / 2, 2.66, 0.36], c);
  B(o, [-w / 2, 2.66, 0], [w / 2 + 0.05, 2.76, 0.42], tone(c, 0.1));
  B(o, [-w / 2, 2.76, 0], [w / 2 + 0.09, 2.82, 0.47], tone(c, 0.2));
  for (let i = 0; i < w / 0.12; i++) B(o, [-w / 2 + i * 0.12, 2.625, 0.36], [-w / 2 + i * 0.12 + 0.06, 2.655, 0.375], tone(c, 0.2)); // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + W * i, t = i % n ? 0.05 : 0.04; // prettier-ignore
    B(o, [i === n ? x - t * 2 : i ? x - t : x, 0.955, 0.03], [i === n ? x : i ? x + t : x + t * 2, 2.5, 0.348], c);
  }
  for (let i = 0; i < n; i++) {
    const a = -w / 2 + W * i + 0.07, b = a + W - 0.14, m = (a + b) / 2; // prettier-ignore
    for (const y of [1.3, 1.7, 2.1]) {
      B(o, [a, y, 0.03], [b, y + 0.022, 0.28], tone(c, 0.12));
      for (let k = 0; k < 4; k++) small(o, a + 0.12 + ((b - a - 0.24) * k) / 3, y + 0.022, 0.16, e.of(['bowl', 'jar', 'bowl', 'top', 'jar']), e, 1.35); // prettier-ignore
    }
    if (i === 1 || i === 2) continue; // open shelves in the middle
    for (const [p, q] of [
      [a, m],
      [m, b],
    ]) {
      // prettier-ignore
      for (const [f, g] of [[[p, 1.02], [p + 0.05, 2.48]], [[q - 0.05, 1.02], [q, 2.48]], [[p + 0.05, 1.02], [q - 0.05, 1.08]], [[p + 0.05, 2.42], [q - 0.05, 2.48]]]) B(o, [...f, 0.31], [...g, 0.34], tone(c, 0.06)); // prettier-ignore
      o.poly([[p + 0.05, 1.08, 0.325], [q - 0.05, 1.08, 0.325], [q - 0.05, 2.42, 0.325], [p + 0.05, 2.42, 0.325]], { m: 'pane', s: null, c: '#dff2f4' }); // prettier-ignore
    }
    for (const s of [-1, 1]) o.ball([m + s * 0.03, 1.6, 0.35], 0.014, { m: 'prop', s: null, c: '#f0e2c4', seg: 7, rings: 4 }); // prettier-ignore
  }
  for (const [x, k] of [[-0.7, 1.6], [0.1, 1.9], [0.75, 1.6]]) small(o, x, 0.955, 0.3, 'bowl', dice(x * 9 + 40), k); // prettier-ignore
  // its end is what you see from the living room
  const side = w / 2 + 0.001;
  for (const [a, b] of [[0.1, 0.88], [1.05, 1.5], [1.56, 2.0], [2.06, 2.45]]) o.poly([[side + 0.007, a, a < 1 ? 0.47 : 0.3], [side + 0.007, a, 0.05], [side + 0.007, b, 0.05], [side + 0.007, b, a < 1 ? 0.47 : 0.3]], { ...Q, c: tone(c, 0.1) }); // prettier-ignore
  B(o, [w / 2 - 0.02, 0.92, 0], [w / 2 + 0.03, 0.96, 0.55], tone(c, 0.14));
  hard(o, [-w / 2, 0, 0], [w / 2, 0.95, 0.53]);
  hard(o, [-w / 2, 0.95, 0], [w / 2, 2.8, 0.36]);
}
export const TABLE = { x: 3.78, z: 7.2 };
export function dining(put, r) {
  const [X0, X1] = r.x, { x, z } = TABLE; // prettier-ignore
  put(dresser, [X0, 0, 7.0], x0);
  put((o) => {
    // oak, on two carved feet
    const c = '#cf8f4e';
    rbox(o, [0, 0.735, 0], [1.06, 0.05, 2.3], 0.02, { c, s: null, m: 'wall' });
    B(o, [-0.46, 0.64, -1.05], [0.46, 0.71, 1.05], tone(c, -0.12));
    for (const s of [-1, 1]) {
      o.lathe([0, 0.08, s * 0.7], [[0.07, 0], [0.12, 0.12], [0.07, 0.26], [0.12, 0.42], [0.09, 0.56]], { ...Q, c: tone(c, -0.06), seg: 12 }); // prettier-ignore
      B(o, [-0.38, 0, s * 0.7 - 0.06], [0.38, 0.09, s * 0.7 + 0.06], tone(c, -0.16));
    }
    B(o, [-0.04, 0.16, -0.7], [0.04, 0.24, 0.7], tone(c, -0.16));
    pic(o, 'stripe', [[-0.2, 0.767, 0.95], [0.2, 0.767, 0.95], [0.2, 0.767, -0.95], [-0.2, 0.767, -0.95]]); // prettier-ignore
    candle(o, 0, 0.767, -0.3, { stick: 0.12, h: 0.14, r: 0.04, wood: RED });
    potted(o, 0, 0.767, 0.12, { r: 0.09, h: 0.1, c: '#fff6e6', l: 0.16, n: 12, flower: '#e2574a' });
    small(o, 0, 0.767, 0.55, 'bowl', dice(4), 2.2);
    hard(o, [-0.53, 0, -1.15], [0.53, 0.76, 1.15]);
  }, [x, 0, z]); // prettier-ignore
  for (const s of [-1, 1]) for (const k of [-0.55, 0.45]) put((o) => chair(o), [x + s * 0.68, 0, z + k], s * -90);
  put((o) => chair(o, { arms: 1 }), [x, 0, z - 1.4], 0);
  put((o) => chair(o, { arms: 1 }), [x, 0, z + 1.4], 180);
  put(chandelier, [x, 3, z], 0, { live: 'chandelier', calm: 1 });
  put((o) => wreath(o, 0, 0, 0.0, 0.15, { bow: RED, seed: 3 }), [X1 - 0.03, 1.98, 5.75], x1);
  put((o) => {
    table(o, { w: 0.6, d: 0.34, h: 0.5, c: BLACK, leg: 0.045 });
    small(o, 0.0, 0.5, 0, 'bowl', dice(8), 2.4);
  }, [X1 - 0.24, 0, 5.4], x1); // prettier-ignore
  for (const [a, b] of [[2.4, 5.6], [2.4, 8.9], [4.9, 5.6], [4.9, 8.9]]) put((o) => spot(o, 0, 0, 0), [a, 2.997, b]); // prettier-ignore
}
// ---------- kitchen
const MAPLE = '#ecd3a4',
  TOP = '#4d4a57';
/** narrow upright boards */
const beads = (o, x0, x1, y0, y1, z, c) => {
  B(o, [x0, y0, z - 0.02], [x1, y1, z], c, { skip: 'z' });
  const n = Math.round((x1 - x0) / 0.09);
  for (let i = 1; i < n; i++) B(o, [x0 + ((x1 - x0) * i) / n - 0.004, y0, z], [x0 + ((x1 - x0) * i) / n + 0.004, y1, z + 0.006], tone(c, -0.14), { skip: 'z' }); // prettier-ignore
};
function counter(o, w) {
  chest(o, { w, d: 0.6, h: 0.86, c: MAPLE, rows: [[1.7, Math.round(w / 0.48), 'door'], [0.45, Math.round(w / 0.9)]], knob: '#6d6672', top: null }); // prettier-ignore
  B(o, [-w / 2, 0.86, 0], [w / 2, 0.92, 0.64], TOP);
}
function upper(o, w, h, glass) {
  const n = Math.max(1, Math.round(w / 0.45)), W = w / n; // prettier-ignore
  B(o, [-w / 2, 0, 0], [w / 2, h, 0.32], MAPLE);
  B(o, [-w / 2 - 0.03, h, 0], [w / 2 + 0.03, h + 0.09, 0.37], tone(MAPLE, 0.08));
  for (let i = 0; i < n; i++) {
    const a = -w / 2 + W * i + 0.015, b = a + W - 0.03; // prettier-ignore
    B(o, [a, 0.015, 0.32], [b, h - 0.015, 0.338], tone(MAPLE, 0.06), { skip: 'z' });
    B(o, [a + 0.05, 0.065, 0.338], [b - 0.05, h - 0.065, 0.345], glass ? '#8fa9b4' : tone(MAPLE, -0.07), { skip: 'z' });
    if (glass) o.poly([[a + 0.05, h * 0.35, 0.352], [b - 0.05, h * 0.6, 0.352], [b - 0.05, h * 0.8, 0.352], [a + 0.05, h * 0.55, 0.352]], { ...Q, m: 'thin', c: '#b5cad0' }); // prettier-ignore
    o.ball([i % 2 ? a + 0.03 : b - 0.03, 0.08, 0.35], 0.012, { m: 'prop', s: null, c: '#6d6672', seg: 7, rings: 4 }); // prettier-ignore
  }
  hard(o, [-w / 2, 0, 0], [w / 2, h, 0.34]);
}
export const ISLAND = { x: 3.5, z: 12.45 };
/** the island. Long along its own z, the stools stand at its -x side */
function island(o) {
  const w = 0.92, d = 1.6; // prettier-ignore
  B(o, [-w / 2, 0.08, -d / 2], [w / 2, 0.88, d / 2], MAPLE);
  B(o, [-w / 2 + 0.05, 0, -d / 2 + 0.05], [w / 2 - 0.05, 0.08, d / 2 - 0.05], tone(MAPLE, -0.4));
  for (const [a, l] of [[0, w], [PI, w], [PI / 2, d], [-PI / 2, d]]) o.in(0, 0, 0, a, (q) => beads(q, -l / 2, l / 2, 0.1, 0.86, (l === w ? d : w) / 2 + 0.012, tone(MAPLE, 0.05))); // prettier-ignore
  rbox(o, [-0.09, 0.91, 0], [w + 0.34, 0.055, d + 0.14], 0.02, { c: TOP, s: null, m: 'wall' });
  hard(o, [-w / 2 - 0.02, 0, -d / 2], [w / 2 + 0.02, 0.94, d / 2]);
  hard(o, [-w / 2 - 0.25, 0.88, -d / 2 - 0.05], [w / 2 + 0.07, 0.94, d / 2 + 0.05]);
}
function barStool(o) {
  o.drum([0, 0.63, 0], 0.17, 0.05, { m: 'soft', s: null, c: BLACK, seg: 18 });
  for (let i = 0; i < 4; i++) leg(o, [cos(i * 1.571 + 0.785) * 0.13, 0.63, sin(i * 1.571 + 0.785) * 0.13], [cos(i * 1.571 + 0.785) * 0.2, 0, sin(i * 1.571 + 0.785) * 0.2], 0.012, '#8f8d98'); // prettier-ignore
  o.lathe(
    [0, 0.24, 0],
    [
      [0.176, 0],
      [0.186, 0.01],
      [0.176, 0.02],
    ],
    { ...Q, c: '#8f8d98', seg: 18 },
  );
  o.hard({ t: 'cyl', c: o.P(0, 0.34, 0), r: 0.18, h: 0.34 }, o.o({ s: 'metal' }));
}
/** a lamp of black wire. Hangs from 0 */
function wireLamp(o) {
  const w = 0.15, a = -0.72, b = -1.02, c = BLACK; // prettier-ignore
  leg(o, [0, 0, 0], [0, a + 0.12, 0], 0.006, c, 5);
  for (const [s, q] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    // prettier-ignore
    leg(o, [0, a + 0.12, 0], [s * w, a, q * w], 0.007, c, 5);
    leg(o, [s * w, a, q * w], [s * w * 0.8, b, q * w * 0.8], 0.007, c, 5);
    leg(o, [s * w, a, q * w], [q * -w, a, s * w], 0.007, c, 5);
    leg(o, [s * w * 0.8, b, q * w * 0.8], [q * -w * 0.8, b, s * w * 0.8], 0.007, c, 5);
  }
  o.ball([0, a - 0.12, 0], 0.045, { m: 'glow', s: null, c: '#fff0bd', seg: 10, rings: 7 });
}
/** a bowl full of sweets */
export function sweets(o, k = 1) {
  o.lathe([0, 0, 0], [[0.07, 0], [0.13, 0.05], [0.17, 0.11], [0.16, 0.11], [0.11, 0.05], [0, 0.03]].map((p) => p.map((v) => v * k)), { m: 'prop', s: null, c: '#5f8ab0', seg: 20 }); // prettier-ignore
  const e = dice(31);
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4, R = 0.125 * k * Math.sqrt(e()); // prettier-ignore
    o.ball([cos(a) * R, (0.105 + 0.04 * (1 - R / (0.13 * k)) + e.in(0, 0.012)) * k, sin(a) * R], 0.026 * k, { m: 'prop', s: null, c: e.of(['#e2543a', '#f2c14e', '#6fb0a0', '#e88aa8', '#8fb35a', '#fff1d6']), seg: 8, rings: 5 }); // prettier-ignore
  }
}
export function kitchen(put, r) {
  const [X0, X1] = r.x, Z1 = r.z[1], { x, z } = ISLAND; // prettier-ignore
  // the tall end with the fridge; its boards look into the dining room
  put((o) => {
    B(o, [-0.45, 0, 0], [0.45, 2.55, 0.74], MAPLE);
    B(o, [-0.5, 2.55, 0], [0.5, 2.66, 0.8], tone(MAPLE, 0.1));
    for (const [a, b] of [[0.02, 0.86], [0.88, 1.84]]) B(o, [-0.39, a, 0.74], [0.39, b, 0.79], '#c3c6cd', { skip: 'z' }); // prettier-ignore
    for (const [a, b] of [[0.5, 0.82], [0.95, 1.5]]) leg(o, [-0.32, a, 0.82], [-0.32, b, 0.82], 0.012, '#8f8d98', 6); // prettier-ignore
    B(o, [-0.39, 1.9, 0.74], [0.39, 2.5, 0.76], tone(MAPLE, 0.06), { skip: 'z' });
    o.in(0.45, 0, 0.37, PI / 2, (q) => beads(q, -0.37, 0.37, 0.05, 2.5, 0.012, tone(MAPLE, 0.04)));
    hard(o, [-0.45, 0, 0], [0.45, 2.6, 0.8]);
  }, [X1, 0, 10.2], x1); // prettier-ignore
  put((o) => {
    counter(o, 2.62);
    // sink with its tap, under the window
    B(o, [-0.38, 0.91, 0.12], [0.38, 0.927, 0.52], '#d5d8dc', { skip: 'y' });
    B(o, [-0.34, 0.92, 0.16], [0.34, 0.934, 0.48], '#a9aeb8', { skip: 'y' });
    bent(o, [[0, 0.92, 0.09], [0, 1.18, 0.09], [0, 1.25, 0.16], [0, 1.22, 0.25], [0, 1.15, 0.27]], 0.014, '#b5b8c0', 8); // prettier-ignore
    small(o, 0.72, 0.92, 0.25, 'jar', dice(2), 2);
    small(o, 0.92, 0.92, 0.22, 'jar', dice(5), 1.6);
    potted(o, -0.62, 0.92, 0.2, { r: 0.07, h: 0.1, c: '#e2b45c', l: 0.18 });
    B(o, [-1.3, 0.92, 0], [1.3, 1.02, 0.015], '#c9d4cc');
  }, [X1, 0, 11.97], x1); // prettier-ignore
  // cupboards across the corner, with glass above
  put((o) => {
    const w = 0.86; // prettier-ignore
    B(o, [-w / 2, 0, -0.4], [w / 2, 0.86, 0], MAPLE);
    B(o, [-w / 2 + 0.03, 0.1, 0], [w / 2 - 0.03, 0.83, 0.018], tone(MAPLE, 0.06), { skip: 'z' });
    B(o, [-w / 2 + 0.1, 0.17, 0.018], [w / 2 - 0.1, 0.76, 0.026], tone(MAPLE, -0.07), { skip: 'z' });
    B(o, [-w / 2 - 0.06, 0.86, -0.62], [w / 2 + 0.06, 0.92, 0.03], TOP);
    hard(o, [-w / 2, 0, -0.6], [w / 2, 0.92, 0.02]);
  }, [X1 - 0.92, 0, Z1 - 0.92], -135); // prettier-ignore
  put((o) => upper(o, 0.78, 0.95, 1), [X1 - 0.36, 1.5, Z1 - 0.36], -135);
  // the stove with its hood, cupboards on both sides of it
  put((o) => {
    counter(o, 0.86);
    B(o, [-0.38, 0.108, 0.6], [0.38, 0.84, 0.64], '#b9bcc6', { skip: 'z' });
    B(o, [-0.3, 0.24, 0.64], [0.3, 0.6, 0.647], '#3a4152', { skip: 'z' });
    leg(o, [-0.3, 0.68, 0.68], [0.3, 0.68, 0.68], 0.012, '#8f8d98', 6);
    B(o, [-0.38, 0.91, 0.06], [0.38, 0.93, 0.58], '#3b3a46', { skip: 'y' });
    for (const [a, b] of [[-0.19, 0.19], [0.19, 0.19], [-0.19, 0.44], [0.19, 0.44]]) o.drum([a, 0.93, b], 0.085, 0.012, { ...Q, m: 'prop', c: '#55535f', seg: 16 }); // prettier-ignore
    for (let i = 0; i < 4; i++) o.rod([-0.24 + i * 0.16, 0.79, 0.64], [-0.24 + i * 0.16, 0.79, 0.67], 0.022, { ...Q, c: '#55535f', seg: 10 }); // prettier-ignore
    o.lathe([0.19, 0.942, 0.19], [[0.0, 0], [0.09, 0], [0.095, 0.1], [0.085, 0.13], [0.02, 0.15], [0, 0.18]], { ...Q, m: 'prop', c: '#d9574a', seg: 18 }); // prettier-ignore
    B(o, [-0.43, 0.92, 0], [0.43, 1.5, 0.015], '#c9d4cc');
    B(o, [-0.38, 1.46, 0], [0.38, 1.84, 0.4], '#b9bcc6');
    B(o, [-0.33, 1.5, 0.4], [0.18, 1.8, 0.407], '#3a4152', { skip: 'z' });
    o.in(0, 1.86, 0, 0, (q) => upper(q, 0.86, 0.594));
    hard(o, [-0.43, 1.46, 0], [0.43, 1.9, 0.4]);
  }, [4.44, 0, Z1], z1); // prettier-ignore
  put((o) => {
    // two ovens in a tall cupboard, beside the door
    B(o, [-0.55, 0, 0], [0.55, 2.55, 0.62], MAPLE);
    B(o, [-0.59, 2.55, 0], [0.59, 2.66, 0.68], tone(MAPLE, 0.1));
    for (const [a, b, y0, y1] of [[-0.49, 0.49, 0.1, 0.62], [-0.49, -0.01, 1.96, 2.5], [0.01, 0.49, 1.96, 2.5]]) { // prettier-ignore
      B(o, [a, y0, 0.62], [b, y1, 0.638], tone(MAPLE, 0.06), { skip: 'z' });
      B(o, [a + 0.05, y0 + 0.05, 0.638], [b - 0.05, y1 - 0.05, 0.645], tone(MAPLE, -0.07), { skip: 'z' });
    }
    for (const [y0, y1] of [[0.68, 1.28], [1.32, 1.9]]) { // prettier-ignore
      B(o, [-0.45, y0, 0.62], [0.45, y1, 0.65], '#b9bcc6', { skip: 'z' });
      B(o, [-0.38, y0 + 0.07, 0.65], [0.38, y1 - 0.14, 0.657], '#3a4152', { skip: 'z' });
      leg(o, [-0.37, y1 - 0.08, 0.69], [0.37, y1 - 0.08, 0.69], 0.012, '#8f8d98', 6);
    }
    hard(o, [-0.55, 0, 0], [0.55, 2.6, 0.64]);
  }, [3.44, 0, Z1], z1); // prettier-ignore
  // the island lies across the room, its stools on the side of the dining room
  put(island, [x, 0, z], -90);
  put((o) => (candle(o, 0.05, 0, 0.42, { h: 0.12, r: 0.035 }), potted(o, 0.1, 0, 0.6, { r: 0.08, h: 0.12, c: '#7fa08c', l: 0.24 })), [x, 0.94, z], 90); // prettier-ignore
  put((o) => sweets(o, 1.1), [3.3, 0.94, 12.35], 0, { live: 'sweets' });
  for (const k of [-0.55, 0, 0.55]) put(barStool, [x + k, 0, z - 0.82]);
  for (const k of [-0.45, 0.45]) put(wireLamp, [x + k, 3, z]);
  put((o) => {
    framed(o, 'board', 0, 1.62, 1.35, 1.1, { c: WOOD.white, t: 0.06, mat: 0 });
  }, [X0, 0, 12.5], x0); // prettier-ignore
  put((o) => {
    // dried flowers hanging head down
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.07;
      leg(o, [0, 0, 0.02], [sin(a) * 0.34, -0.34, 0.04], 0.004, '#8a9a6a', 4);
      o.ball([sin(a) * 0.36, -0.36 - (i % 2) * 0.03, 0.045], 0.026, { m: 'soft', s: null, c: ['#c9707a', '#e2b45c', '#b9a6d3'][i % 3], seg: 7, rings: 5 }); // prettier-ignore
    }
  }, [X0, 1.9, 9.76], x0); // prettier-ignore
  for (const b of [10.4, 11.6, 13.4]) put((o) => spot(o, 0, 0, 0), [2.3, 2.997, b]);
}
