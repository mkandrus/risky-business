// Firs, bare trees and winter bushes, painted. A place lists them in its file as `cards`: { kind: [[x, y, z, dx, dy, dz, length, colour 0..1], ...] }
// (card() in assets-src/winterkit.py): where a bough or a bunch of twigs grows from, which way, and how long. The older drawing put a picture of
// needles on every card. Here a card is one big simple shape, and all the shapes of a tree share the light of the whole tree, so a fir reads as a
// few dark skirts with a warm side, snow lying on some of them.
import * as THREE from 'three';
import { paint } from './paint.js';
import { plant } from './paint/foliage.js';
import { hex } from './paint/palette.js';
import { D } from './detail.js';
const dice = (s) => () => ((s = (s * 16807) % 2147483647), s / 2147483647),
  /** bare wood: colour, strokes a card, how far they spread, how thick at the foot */
  WOOD = {
    twig: ['#7a5a4c', 5, 0.62, 0.016],
    pale: ['#b08f78', 5, 0.42, 0.013],
    whip: ['#b5562f', 6, 0.34, 0.012],
    bush: ['#8a4a45', 5, 0.6, 0.014],
  },
  /** things that kept leaves become clumps: colour, second colour, how tall for their width */
  LEAFY = {
    hedge: ['#8a6c58', '#a08468'],
    hedgesnow: ['#8a6c58', '#a08468'],
    sage: ['#7f9a78', '#a9b78e'],
    seed: ['#b58a55', '#d3ab6c'],
    rose: ['#5f7f52', '#a34a4a'],
    dark: ['#2f5148', '#3f6b52'],
  },
  FIR = ['#2b7a78', '#348874', '#4a9c7a'],
  WHITE = '#f8f6fb';
/** one skirt piece of a fir, seen from above: broad, folded along the middle, four blunt fingers. x across, y out along the bough */
const HALF = [[0, 0], [0.2, 0.1], [0.36, 0.36], [0.27, 0.4], [0.34, 0.64], [0.2, 0.66], [0.2, 0.86], [0.09, 0.84], [0, 1.04]]; // prettier-ignore
const CAP = [[0, 0.3], [0.13, 0.38], [0.2, 0.56], [0.12, 0.7], [0.1, 0.82], [0, 0.95]]; // prettier-ignore
class Pile {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.i = [];
  }
  /** a folded leaf shape at o, along d, l long. mass: the way this side of the whole tree looks */
  leaf(half, o, X, Y, Z, l, wide, lift, mass, col) {
    for (const s of [-1, 1]) {
      const b = this.p.length / 3;
      for (const [x, y] of half) {
        const a = x * s * l * wide,
          e = y * l,
          h = (0.16 * y - 0.34 * y * y - Math.abs(x) * 0.42 + lift) * l;
        for (let k = 0; k < 3; k++) this.p.push(o[k] + X[k] * a + Y[k] * e + Z[k] * h);
        const n = [0, 1, 2].map((k) => mass[k] + X[k] * s * 0.12);
        this.n.push(...n);
        this.c.push(...col);
      }
      for (let i = 1; i < half.length - 1; i++) this.i.push(...(s > 0 ? [b, b + i, b + i + 1] : [b, b + i + 1, b + i]));
    }
  }
  /** points with normals, joined by triangles */
  put(P, N, col, I) {
    const b = this.p.length / 3;
    P.forEach((p, k) => (this.p.push(...p), this.n.push(...N[k]), this.c.push(...col)));
    this.i.push(...I.map((i) => i + b));
  }
  /** a pillow of snow */
  dome(x, y, z, rx, h, rz, r) {
    const P = [[x, y + h, z]],
      N = [[0, 1, 0]],
      I = [],
      n = D.plain ? 14 : 26,
      J = D.plain ? 4 : 7,
      q = r() * 6;
    for (let j = 1; j <= J; j++)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.2832,
          b = (j / J) * 2.05,
          w = 1 + (0.07 * Math.sin(a * 3 + q) + 0.035 * Math.sin(a * 5 + q * 2)) * (j / J);
        P.push([x + Math.cos(a) * Math.sin(b) * rx * w, y + Math.cos(b) * h, z + Math.sin(a) * Math.sin(b) * rz * w]);
        N.push(unit([Math.cos(a) * Math.sin(b) * h, Math.cos(b) * rx + 0.05, Math.sin(a) * Math.sin(b) * h]));
        const c = 1 + (j - 1) * n + i,
          d = 1 + (j - 1) * n + ((i + 1) % n);
        if (j === 1) I.push(0, d, c);
        else I.push(c - n, d - n, d, c - n, d, c);
      }
    this.put(P, N, hex(WHITE), I);
  }
  mesh(mat, name, cast = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.s) g.setAttribute('aSlim', new THREE.Float32BufferAttribute(this.s, 4));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  }
}
const unit = (v) => {
    const l = Math.hypot(...v) || 1;
    return v.map((q) => q / l);
  },
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  frame = (d) => {
    const Y = unit(d),
      up = Math.abs(Y[1]) > 0.96 ? [Math.sin(Y[0] * 9), 0, Math.cos(Y[0] * 9)] : [0, 1, 0],
      X = unit(cross(Y, up));
    return [X, Y, cross(X, Y)];
  };
/** the boughs that grow from one trunk: { x, z, list }. A bough starts a sixth of its length out from the middle */
const trees = (list) => {
  const T = [];
  for (const q of list) {
    const x = q[0] - q[3] * q[6] * 0.16,
      z = q[2] - q[5] * q[6] * 0.16;
    let t = T.find((t) => Math.hypot(t.x - x, t.z - z) < 0.32);
    if (!t) T.push((t = { x, z, list: [] }));
    t.list.push(q);
    t.x += (x - t.x) / t.list.length;
    t.z += (z - t.z) / t.list.length;
  }
  return T;
};
/** a fir as three to five big bells with a scalloped rim, and heavy round snow on their shoulders. As tall and as wide as its boughs were */
function firTree({ x, z, list }, fir, snow, r) {
  const y0 = list.reduce((m, q) => Math.min(m, q[1]), 1e9),
    top = list.reduce((m, q) => Math.max(m, q[1] + Math.max(0, q[4]) * q[6] * 0.9), -1e9),
    K = Math.max(3, Math.min(5, Math.round((top - y0) / 1.35))),
    gap = (top - y0) / (K - 0.15),
    out = (y) =>
      list.reduce((R, q) => (Math.abs(q[1] - y) < gap * 0.4 ? Math.max(R, Math.hypot(q[3], q[5]) * q[6]) : R), 0);
  for (let k = 0; k < K; k++) {
    const y = y0 + gap * k * 0.97,
      last = k === K - 1,
      R = Math.max(0.16, out(y + gap * 0.15)) * 1.02,
      n = last ? 5 : 6 + ((R * 1.4) | 0),
      m = n * 6,
      a0 = r() * 6.28,
      crown = last ? top + gap * 0.05 : y + gap * 1.32,
      here = list.filter((q) => Math.abs(q[1] - y) < gap * 0.6),
      share = here.filter((q) => q.snow).length / Math.max(1, here.length),
      lob = Array.from({ length: n }, () => 0.9 + r() * 0.16),
      cap = Array.from({ length: n }, () => (r() < share * 2.4 ? 0.5 + r() * 0.26 : 0.24 + r() * 0.12)),
      // round fingers: full in the middle, a sharp notch between two of them
      rim = (i) => {
        const u = (i / m) * n,
          f = u - Math.floor(u);
        return (0.74 + 0.26 * Math.sin(Math.PI * f) ** 0.6) * lob[Math.floor(u) % n];
      },
      // a bell: falls quickly at the trunk, lies out over the middle, and hangs at the rim
      H = (s) => crown - (crown - y) * (last ? s : 0.92 * s ** 0.72) - R * 0.2 * Math.max(0, s - 0.55),
      P = [],
      N = [],
      I = [],
      rings = [0.06, 0.22, 0.42, 0.7, 1];
    rings.forEach((s) => {
      for (let i = 0; i < m; i++) {
        const a = a0 + (i / m) * 6.2832,
          q = s * (s > 0.5 ? rim(i) : 1);
        P.push([x + Math.cos(a) * R * q, H(q), z + Math.sin(a) * R * q]);
        N.push(unit([Math.cos(a), 0.42, Math.sin(a)]));
      }
    });
    const sew = (I, w) => {
      for (let j = 0; j < w - 1; j++)
        for (let i = 0; i < m; i++) {
          const e = (i + 1) % m,
            b = j * m;
          I.push(b + i, b + e, b + m + e, b + i, b + m + e, b + m + i);
        }
    };
    sew(I, rings.length);
    fir.put(P, N, hex(FIR[(k * 2 + 1) % 3]), I);
    if (share < 0.05) continue;
    // the snow: one thick rounded cape a tier, long over some fingers and short over others
    const A = [],
      M = [],
      Q = [],
      thick = 0.05 + R * 0.075;
    for (const [s, up, lean] of [[0, 1.1, 0.1], [0.55, 1.1, 0.35], [0.86, 0.9, 0.6], [1, 0.5, 1.6], [0.98, 0.14, 3]]) // prettier-ignore
      for (let i = 0; i < m; i++) {
        const u = (i / m) * n - 0.5,
          f = u - Math.floor(u),
          j = (Math.floor(u) + n) % n,
          w = f * f * (3 - 2 * f),
          q = s * (cap[j] * (1 - w) + cap[(j + 1) % n] * w) * (1 + 0.1 * Math.sin((f + 0.5) * 6.2832 - 1.57)),
          a = a0 + (i / m) * 6.2832;
        A.push([x + Math.cos(a) * R * Math.max(0.02, q), H(q) + thick * up, z + Math.sin(a) * R * Math.max(0.02, q)]);
        M.push(unit([Math.cos(a) * lean, 1, Math.sin(a) * lean]));
      }
    sew(Q, 5);
    snow.put(A, M, hex(WHITE), Q);
  }
}
/** cards near each other, as heaps: [middle, half size] */
const heaps = (list, size) => {
  const cells = new Map();
  for (const q of list) {
    const tip = [0, 1, 2].map((k) => q[k] + unit(q.slice(3, 6))[k] * q[6]),
      k = Math.round(q[0] / size) + ',' + Math.round(q[1] / size) + ',' + Math.round(q[2] / size),
      b = cells.get(k) || cells.set(k, new THREE.Box3()).get(k);
    b.expandByPoint(new THREE.Vector3(q[0], q[1], q[2])).expandByPoint(new THREE.Vector3(...tip));
  }
  return [...cells.values()];
};
/** cards: see above. tint is for the older drawing and no longer does anything */
export function growTwigs(cards, scene) {
  const all = new THREE.Group(),
    fir = new Pile(),
    snow = new Pile(),
    wood = new Pile(),
    beds = [],
    boughs = [];
  wood.s = [];
  for (const [kind, list] of Object.entries(cards || {})) {
    if (!list.length) continue;
    const r = dice(kind.length * 977 + 5);
    if (kind.startsWith('fir')) {
      for (const q of list) boughs.push(Object.assign(q.slice(), { snow: kind === 'firsnow' }));
      continue;
    }
    if (LEAFY[kind]) {
      const [color, color2] = LEAFY[kind];
      heaps(list, 0.9).forEach((b, i) => {
        const s = b.getSize(new THREE.Vector3()),
          c = b.getCenter(new THREE.Vector3()),
          size = [Math.max(0.4, s.x), Math.max(0.3, s.y), Math.max(0.4, s.z)];
        beds.push({ kind: 'bush', at: [c.x, b.min.y, c.z], size, color, color2, share: 0.25, seed: i + 3 });
        if (/snow/.test(kind) || (kind !== 'dark' && r() < (kind === 'hedge' ? 0.75 : 0.35)))
          snow.dome(c.x, b.min.y + size[1] * 0.84, c.z, size[0] * 0.56, size[1] * 0.3, size[2] * 0.56, r);
      });
      continue;
    }
    /* a phone: half the strokes, each a little broader */
    const [col, all_, wide, thick_] = WOOD[kind] || WOOD.twig,
      n = D.plain ? 2 : all_,
      thick = D.plain ? thick_ * 1.3 : thick_,
      base = hex(col);
    for (const q of list) {
      const [X, Y, Z] = frame(q.slice(3, 6)),
        c = base.map((v) => v * (0.8 + 0.4 * (q[7] ?? 0.5))),
        turn = r() * 3.14,
        A = X.map((v, k) => v * Math.cos(turn) + Z[k] * Math.sin(turn)),
        at = (u, v) => [0, 1, 2].map((k) => q[k] + (A[k] * u + Y[k] * v) * q[6]),
        stroke = (a, b, w) => {
          // a flat tapered ribbon, never thinner on the screen than a pixel and a half (paint/slim.js)
          const d = unit(b.map((v, k) => v - a[k])),
            side = unit(cross(d, unit([r() - 0.5, r() - 0.5, r() - 0.5]))),
            face = cross(side, d),
            k0 = wood.p.length / 3;
          for (const [e, s, w_] of [
            [a, -1, w],
            [a, 1, w],
            [b, 1, w * 0.45],
            [b, -1, w * 0.45],
          ]) {
            // prettier-ignore
            wood.p.push(...e.map((v, k) => v + side[k] * s * w_));
            wood.n.push(...unit([face[0], Math.abs(face[1]) + 0.3, face[2]]));
            wood.c.push(...c);
            wood.s.push(...side.map((v) => v * s), -w_);
          }
          wood.i.push(k0, k0 + 1, k0 + 2, k0, k0 + 2, k0 + 3);
        };
      const bend = (r() - 0.5) * 0.16,
        w = thick * (0.7 + q[6] * 0.5);
      stroke(at(0, 0), at(bend * 0.4, 0.5), w);
      stroke(at(bend * 0.4, 0.5), at(bend, 0.98), w * 0.6);
      for (let i = 0; i < n; i++) {
        const v = 0.16 + (0.62 * i) / n,
          s = i % 2 ? 1 : -1,
          l = (0.52 - 0.3 * v) * (0.8 + r() * 0.4);
        stroke(at(bend * v * 0.8, v), at(bend * v * 0.8 + s * l * wide, v + l * 0.9), w * 0.55);
      }
    }
  }
  const rf = dice(97);
  for (const t of trees(boughs)) {
    const low = t.list.reduce((m, q) => Math.min(m, q[1]), 1e9);
    // short needles high on a wall, and none below: a wreath. The ring itself is in the place
    if (low > 1.5 && t.list.every((q) => q[6] < 0.4)) continue;
    if (t.list.length > 13) firTree(t, fir, snow, rf);
    else
      for (const q of t.list) {
        // a bough or two on their own
        const [X, Y, Z] = frame(q.slice(3, 6)),
          o = q.slice(0, 3),
          mass = unit([Y[0], 0.42 + Math.max(0, Y[1]) * 0.6, Y[2]]);
        fir.leaf(HALF, o, X, Y, Z, q[6] * 1.08, Y[1] > 0.96 ? 0.5 : 1.15, 0, mass, hex(FIR[Math.min(2, ((q[7] ?? 0.5) * 3) | 0)])); // prettier-ignore
        if (q.snow) snow.leaf(CAP, o, X, Y, Z, q[6] * 1.06, 1.5, 0.035, unit([Y[0] * 0.35, 1, Y[2] * 0.35]), hex(WHITE)); // prettier-ignore
      }
  }
  if (fir.p.length)
    all.add(fir.mesh(paint({ kind: 'leaf', vertexColors: true, side: THREE.DoubleSide, rim: 0.3 }), 'fir'));
  if (snow.p.length) all.add(snow.mesh(paint({ kind: 'snow', vertexColors: true, side: THREE.DoubleSide }), 'fir snow', false)); // prettier-ignore
  if (wood.p.length) all.add(wood.mesh(paint({ kind: 'prop', gloss: 0, vertexColors: true, thin: true, side: THREE.DoubleSide }), 'twigs', false)); // prettier-ignore
  if (beds.length) all.add(plant(beds, { chunk: 40 }));
  // the dark core of a hedge shows between its leaves: the colour of the leaves in the shade
  const cores = beds.filter((b) => b.color === LEAFY.hedge[0]),
    body = scene.children.find((o) => o.name === 'matte')?.geometry.attributes;
  if (cores.length && body)
    for (let i = 0; i < body.position.count; i++) {
      const [x, y, z] = [body.position.getX(i), body.position.getY(i), body.position.getZ(i)];
      if (body.color.getX(i) > 0.12 || !cores.some((b) => Math.abs(x - b.at[0]) < b.size[0] && Math.abs(z - b.at[2]) < b.size[2] && y > b.at[1] - 0.4 && y < b.at[1] + b.size[1] * 1.2)) continue; // prettier-ignore
      body.color.setXYZ(i, 0.13, 0.08, 0.06);
    }
  scene.add(all);
  return all;
}
