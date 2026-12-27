// Grass, paving, road, and the empty flower beds with their edging. All of it from the numbers in plan.js: change them there.
import { piece } from '../../js/rip/cities/kit/build.js';
import { dice, tone } from '../../js/map/shape.js';
import { sin, cos, hypot, atan2 } from '../../js/sim/dmath.js';
import { band, disc, lay, minus } from '../kit/flat.js';
import { BED, BEDS, BOXES, BOX_EARTH, FRONTS, LOW, PAD, S, SIZE, ground } from '../plan.js';
import * as G from '../../snowhouse/ground.js';
export const HUES = {
  grass: '#79ab45',
  front: '#93c44f', // the same grass, out of the sun nearly all day: painted lighter, or it is blue
  meadow: '#8faa55', // over the fences
  mulch: '#6d4c3a',
  soil: '#6e5140',
  slab: '#cfc8bb',
  joint: '#a89f93',
  walk: '#d6cfc2',
  path: '#d4c6b6', // the concrete of the patio
  road: '#8d8a8c',
  kerb: '#dcd6ca',
  flag: '#b9b2a6',
};
const H = HUES,
  box = (a, b, c, d) => S([[a, c], [b, c], [b, d], [a, d]]), // prettier-ignore
  M = { sin, cos },
  flat = () => 0;
/** the street: a round place at its end, the way there, and what goes along it */
const ROUND = S([-10.5, -28]),
  R = S(12.4),
  STREET = [disc(...ROUND, R, 48, M), box(-300, -14, -32.6, -23.6)],
  WALK = [disc(...ROUND, R + 0.18, 48, M), box(-300, -14, -32.75, -23.45)], // the kerb round it
  PATH = [disc(...ROUND, S(13.95), 48, M), box(-300, -14, -34.2, -22.0)],
  DRIVE = box(-12.3, -6.5, -14.4, -5.0),
  /** nothing to see there: the house stands on it, or it lies deeper */
  HOUSE = [
    box(-11.68, 5.5, -5.0, 4.3),
    box(5.5, 11.68, -4.55, 4.3),
    box(-4.7, 1.27, -7.3, -4.9),
    box(1.2, 5.55, -5.95, -4.9),
  ],
  DEEP = S([[-16.2, 0], [-11.7, 0], [-11.7, 4], [3.64, 4], [3.64, 4.3], [5, 4.3], [12.6, 4.3], [12.6, 16.84], [-16.2, 16.84]]), // prettier-ignore
  FRONT = box(-6.2, 6.02, -13.9, -5.96),
  /** the grass walk beside the house, from the wooden gate to under the arbour */
  NORTH = S([
    [6.02, -7.88],
    [15.48, -7.88],
    [17.72, -5.6],
    [11.6, -5.6],
    [11.6, -4.5],
    [6.02, -4.5],
  ]);
const beds = Object.values(BEDS);
/** all shapes of a list minus all rings */
const less = (list, ...rings) => rings.reduce((l, r) => minus(l, r), list);
const one = (id, draw) => piece('ground ' + id, [0, 0, 0], 0, draw, { cell: 'ground ' + id, surf: 'ground' });

/** everything at street level: lawns, the neighbours' grass, and the grey things in it */
const level = one('level', (out) => {
  const far = less([box(-300, 300, -300, 300)], box(-30, 33, -44, 18)), // no detail there
    land = less([box(-30, 33, -44, 18)], DEEP, FRONT, ...HOUSE, ...PATH, DRIVE, NORTH),
    lawn = box(11.6, 31.3, -5.6, 16.6),
    green = { s: null, convex: 1 };
  lay(out, far, flat, { ...green, c: H.meadow });
  lay(out, less(land, lawn, ...beds), flat, { ...green, c: H.meadow });
  // a hand deeper the same once more: no light comes through between two shapes
  lay(out, less([box(-30, 33, -44, 18)], DEEP), () => -0.07, { ...green, c: H.soil });
  const mine = less([lawn], NORTH, ...beds, box(11.6, 12.6, 4.3, 16.6), box(11.6, 11.68, -5, 4.3));
  lay(out, mine, flat, { ...green, c: H.grass });
  // paving
  const walk = less([PATH[0], ...less([PATH[1]], PATH[0])], ...WALK, DRIVE);
  lay(out, walk, flat, { ...green, c: H.walk });
  lay(out, less([WALK[0], ...less([WALK[1]], WALK[0])], ...STREET), flat, { ...green, c: H.kerb });
  lay(out, [STREET[0], ...less([STREET[1]], STREET[0])], flat, { ...green, c: H.road });
  lay(out, [DRIVE], flat, { ...green, c: H.slab });
  lay(out, less([NORTH], ...HOUSE, ...beds), flat, { ...green, c: H.grass });
  const line = (a, b, w = 0.02) => lay(out, [band(S([a, b]), w)], flat, { m: 'mark', s: null, c: H.joint });
  for (const x of [-9.4]) line([x, -14.4], [x, -5.05]);
  for (const z of [-11.4, -8.2]) line([-12.3, z], [-6.5, z]);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 6.283185;
    line([-10.5 + cos(a) * 12.55, -28 + sin(a) * 12.55], [-10.5 + cos(a) * 13.95, -28 + sin(a) * 13.95]);
  }
});
/** the lower yard, the way down beside the house, and the grassy ramp */
const low = one('low', (out) => {
  const green = { s: null, convex: 1, c: H.grass },
    yard = box(-16.2, 3.64, 4, 16.84),
    pave = box(-2.62, 3.64, 4.0, 8.22), // drawn with the house
    slab = box(-11.7, -4.5, 4.0, 7.2),
    ramp = [];
  for (let i = 0; i < 24; i++) {
    const a = 1.0 + (11.64 * i) / 24,
      b = 1.0 + (11.64 * (i + 1)) / 24;
    ramp.push(box(a, b, G.side((a + b) / 2) - 0.45, 16.84));
  }
  // a path of slabs from the foot of the steps, curving cleanly past the stepped stone sandbox up to the ping-pong steps
  const way = band(
    S([
      [0.35, 10.05],
      [-1.1, 9.85],
      [-2.05, 8.9],
      [-2.5, 7.45],
      [-2.95, 5.45],
    ]),
    S(1.12),
  );
  lay(out, less([box(-4.5, 3.64, 4, 13.0), box(-16.2, 1.0, 13.0, 16.84), box(-16.2, -4.5, 9.9, 13.0)], pave, way, ...ramp, ...beds), () => LOW, green); // prettier-ignore
  lay(out, less([way], pave), () => LOW, { s: null, c: H.walk });
  lay(out, [slab], () => PAD, { s: null, c: H.slab });
  lay(out, less([box(-16.2, -4.5, 7.2, 9.9)], ...beds), ground, green);
  lay(out, less([box(-16.2, -11.7, 0, 7.2)], ...beds), ground, { ...green, cell: S(4.2) });
  lay(out, less(ramp, S(G.FLOOR), S(G.GARDEN), ...beds), (x) => S(G.hill(x / SIZE)), green);
  // solid floor under the entire patio slab (including its diagonal edge where the pots sit), so nobody can ever fall through a pot or seam
  {
    const f = S(G.FLOOR),
      v = [],
      ix = [];
    for (const [x, z] of f) v.push(x, 0, z);
    for (let i = 1; i < f.length - 1; i++) ix.push(0, i, i + 1);
    const lo = [Math.min(...f.map((p) => p[0])), -0.05, Math.min(...f.map((p) => p[1]))],
      hi = [Math.max(...f.map((p) => p[0])), 0.05, Math.max(...f.map((p) => p[1]))];
    out.hard({ t: 'mesh', c: lo.map((q, k) => (q + hi[k]) / 2), h: lo.map((q, k) => (hi[k] - q) / 2), v, i: ix }, { s: 'ground' }); // prettier-ignore
  }
  // the garden over it: mulch, and natural flagstone stepping slabs from the patio to the top of the flagstone steps (flush, no raised concrete lip)
  lay(out, [S(G.GARDEN)], () => S(-0.05), { c: H.soil, s: 'bed' });
  const [a, b, c, d] = [3.32, 12.93, 14.44, -0.025];
  for (const [x0, x1, z0, z1, col] of [
    [3.34, 4.18, 13.02, 13.68, '#9fa3a6'],
    [3.42, 4.35, 13.76, 14.36, '#93989c'],
    [4.26, 5.22, 13.0, 13.72, '#a7aaa9'],
    [4.44, 5.42, 13.8, 14.38, '#999da0'],
    [5.3, 6.26, 13.02, 13.75, '#92979b'],
    [5.5, 6.52, 13.82, 14.38, '#a6a9a8'],
    [6.34, 7.25, 13.14, 14.28, '#9fa2a4'],
  ])
    lay(out, [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]], () => d, { s: null, c: col }); // prettier-ignore
  out.hardBox([(a + 6.62) / 2, d - 0.1, (b + c) / 2], [6.62 - a, 0.2, c - b], { s: 'steps' });
  out.hardBox([7.0, d - 0.1, (b + c) / 2 + 0.4], [0.9, 0.2, c - b - 0.8], { s: 'steps' });
  lay(out, less([yard], ...[S(G.FLOOR)]), () => LOW - 0.07, { s: null, convex: 1, c: H.soil }); // under it all, for the cracks
  out.poly([[S(-4.5), LOW - 0.1, S(9.9)], [S(-4.5), LOW - 0.1, S(4)], [S(-4.5), PAD, S(4)], [S(-4.5), PAD, S(7.2)], [S(-4.5), LOW, S(9.9)]], { m: 'wall', c: H.soil, s: null, two: 1 }); // prettier-ignore
  // earth behind the fences, where the lower yard is cut into the land
  for (const [a, b] of [[[-16.2, 0], [-16.2, 16.84]], [[-16.2, 16.84], [12.6, 16.84]]]) // prettier-ignore
    for (let i = 0; i < 12; i++) {
      const p = [0, 1].map((k) => S(a[k] + ((b[k] - a[k]) * i) / 12)),
        q = [0, 1].map((k) => S(a[k] + ((b[k] - a[k]) * (i + 1)) / 12)),
        e = 0.002;
      out.poly([[q[0], ground(q[0] + e, q[1] - e) - 0.1, q[1]], [p[0], ground(p[0] + e, p[1] - e) - 0.1, p[1]], [p[0], 0, p[1]], [q[0], 0, q[1]]], { m: 'wall', c: H.soil, s: null, two: 1 }); // prettier-ignore
    }
});
/** the front garden rises to the porch: grass that follows it */
const front = one('front', (out) => {
  const all = less([FRONT], NORTH, ...HOUSE, S(G.PATH[1].q), S(G.PATH[2].q), ...beds, box(-1, 1.6, -9.6, -7.2));
  lay(out, all, ground, { convex: 1, cell: S(0.3), c: H.front, s: 'ground' });
  const q = S(G.PATH[0].q);
  lay(out, [q], (x, z) => ground(x, z) + 0.02, { cell: S(0.6), c: H.flag, s: 'ground' });
});
/** the beds: dark mulch, and small grey-brown stones along the free side */
const plots = one('beds', (out) => {
  for (const [k, ring] of Object.entries(BEDS)) {
    const even = !/porch|door|birch|ramp/.test(k),
      r = dice(k.length * 13 + ring.length);
    lay(out, [ring], (x, z) => ground(x, z) + BED, { c: H.mulch, s: 'bed', cell: even ? 0 : S(0.3) });
    if (k === 'roses' || k === 'corner') continue; // beside the path to the lower yard: a few natural stones, parts/garden/roses.js
    const L = FRONTS[k];
    for (let i = 1; i < L.length; i++) {
      const [a, b] = [L[i - 1], L[i]],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        yaw = -atan2(b[1] - a[1], b[0] - a[0]),
        n = Math.max(1, Math.round(l / 0.3));
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n,
          x = a[0] + (b[0] - a[0]) * t,
          z = a[1] + (b[1] - a[1]) * t;
        out.box([x, ground(x, z) + 0.02, z], [l / n - 0.02, 0.15 + r() * 0.03, 0.17], { yaw: yaw + (r() - 0.5) * 0.12, c: tone(['#a89a8a', '#97897b', '#b5a898', '#8d8580'][Math.floor(r() * 4)], r() * 0.1), s: 'edging', d: 1, skip: 'y' }); // prettier-ignore
      }
    }
  }
  // fresh earth in the two boxes, and dark soil/mulch in the strip between them up to the lattice (instead of grass)
  for (const [a, b, c, d] of BOXES) lay(out, [[[a, c], [b, c], [b, d], [a, d]]], () => BOX_EARTH + 0.01, { c: H.mulch, s: 'planter' }); // prettier-ignore
  lay(out, [[[15.82, -1.46], [20.45, -1.46], [20.45, -0.18], [15.82, -0.18]]], () => BED, { c: H.mulch, s: 'bed' }); // prettier-ignore
});
export const surf = {
  bed: { label: 'a flower bed', mat: 'mulch', call: true, risk: 0 },
  edging: { label: 'the edging stones', mat: 'rough', call: true, risk: 2 },
};
export const items = [level, low, front, plots];
