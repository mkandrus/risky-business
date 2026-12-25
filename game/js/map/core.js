// From a map document to shapes and colliders. No three.js, no browser: the game, the tests and later the editor all start here.
import { KIT } from './kit.js';
import { Out } from './shape.js';
import { limbsOf, lumpMesh } from './plants.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
/** the camera goes through these and they fade in front of it (loose.js), as does everything made of leaves or cloth (shape.js) */
const LOOSE = new Set([
  'tree',
  'bush',
  'pot',
  'palm',
  'wash',
  'sheets',
  'bunting',
  'cable',
  'sign',
  'lantern',
  'buoy',
  'slide',
  'boombox',
  'worksign',
  'stall',
]);
/** one item -> its drawn shapes by batch (geo), its colliders (col: worth aiming at, more: details), its pictures */
export function make(raw, i = 0) {
  const K = KIT[raw.kind];
  if (!K) throw new Error('no such piece: ' + raw.kind);
  const it = { at: [0, 0, 0], rot: 0, ...K.defaults, ...raw, id: raw.id || raw.kind + i },
    out = new Out(it);
  K.build(it, out);
  if (it.aim === 0) out.more.push(...out.col.splice(0));
  for (const c of [...out.col, ...out.more]) {
    c.of = it.id;
    if (LOOSE.has(raw.kind) || raw.loose) c.loose = it.id;
    if (raw.kind === 'trees') c.loose = null; // woods on the hills
  }
  return out;
}
const AO = 0.5;
/** how open every place is: a coarse grid of what is solid, looked at from each corner of each shape */
export class Shade {
  constructor(lo, hi) {
    this.lo = lo;
    this.n = lo.map((v, i) => Math.ceil((hi[i] - v) / AO));
    this.a = new Uint8Array(this.n[0] * this.n[1] * this.n[2]);
  }
  fill(outs) {
    this.a.fill(0);
    const { lo, n, a } = this,
      [nx, ny, nz] = n;
    for (const o of outs)
      for (const [k, g] of Object.entries(o.geo)) {
        if (!k.startsWith('near') || /leaf|mark|pic|cloth/.test(k)) continue;
        const P = g.p;
        for (let i = 0; i < g.i.length; i += 3) {
          const A = g.i[i] * 3,
            B = g.i[i + 1] * 3,
            C = g.i[i + 2] * 3,
            ux = P[B] - P[A],
            uy = P[B + 1] - P[A + 1],
            uz = P[B + 2] - P[A + 2],
            vx = P[C] - P[A],
            vy = P[C + 1] - P[A + 1],
            vz = P[C + 2] - P[A + 2],
            s = Math.min(40, Math.ceil(exact.hypot(ux, uy, uz) / 0.4)),
            t = Math.min(40, Math.ceil(exact.hypot(vx, vy, vz) / 0.4));
          if (s * t < 2 && (i / 3) % 3) continue;
          for (let q = 0; q <= s; q++)
            for (let r = 0; r <= t * (1 - q / s) + 1e-6; r++) {
              const e = q / s,
                f = r / t,
                x = ((P[A] + ux * e + vx * f - lo[0]) / AO) | 0,
                y = ((P[A + 1] + uy * e + vy * f - lo[1]) / AO) | 0,
                z = ((P[A + 2] + uz * e + vz * f - lo[2]) / AO) | 0;
              if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) a[(y * nz + z) * nx + x] = 1;
            }
        }
      }
  }
  at(x, y, z) {
    const { lo, n, a } = this;
    x = Math.floor((x - lo[0]) / AO);
    y = Math.floor((y - lo[1]) / AO);
    z = Math.floor((z - lo[2]) / AO);
    return x >= 0 && y >= 0 && z >= 0 && x < n[0] && y < n[1] && z < n[2] ? a[(y * n[2] + z) * n[0] + x] : 0;
  }
  /** 0 dark .. 1 open, at a point looking along a normal */
  open(x, y, z, nx, ny, nz) {
    let s = 0;
    for (const [a, b, c] of DIRS) {
      let X = a,
        Y = b,
        Z = c;
      if (X * nx + Y * ny + Z * nz < 0) (X = -X), (Y = -Y), (Z = -Z);
      X += nx * 0.55;
      Y += ny * 0.55;
      Z += nz * 0.55;
      if (this.at(x + X * 0.75, y + Y * 0.75, z + Z * 0.75)) s += 1;
      else if (this.at(x + X * 1.35, y + Y * 1.35, z + Z * 1.35)) s += 0.6;
      else if (this.at(x + X * 2.3, y + Y * 2.3, z + Z * 2.3)) s += 0.3;
    }
    return 1 - s / DIRS.length;
  }
}
const DIRS = Array.from({ length: 10 }, (_, i) => {
  const y = 1 - (i + 0.5) / 10,
    r = Math.sqrt(1 - y * y),
    a = i * 2.39996;
  return [exact.cos(a) * r, y, exact.sin(a) * r];
});
export const shadeFor = (doc) =>
  new Shade(
    ...(doc.shade || [
      [-20, -12, -24],
      [18, 13, 38],
    ]),
  );
/** everything the rules and the physics want to know, in the form they have always had it */
export function placeOf(doc, outs) {
  const place = { name: doc.id, surf: structuredClone(doc.surf), col: [], more: [], dyn: [], sun: doc.light.sun };
  // the big town brings its shapes along: assets-src/fit.mjs laid them under what is drawn. Only the land around it makes its own
  if (doc.solid) (place.col = structuredClone(doc.solid.col)), (place.more = structuredClone(doc.solid.more));
  for (const o of outs) {
    place.dyn.push(...o.pics);
    if (doc.solid && o.zone !== 'far') continue;
    // an open bin comes first: that is how "into the trash can" finds it
    for (const c of o.col) (c.t === 'cup' ? place.col.unshift.bind(place.col) : place.col.push.bind(place.col))(c);
    place.more.push(...o.more);
  }
  Object.defineProperty(place, 'mesh', {
    get() {
      const M = {};
      for (const o of outs)
        for (const [k, g] of Object.entries(o.geo)) {
          if (k.endsWith('|mark') || k.endsWith('|pic')) continue;
          const T = (M[k] ||= { tri: [] }).tri;
          for (let i = 0; i < g.i.length; i += 3)
            T.push([0, 1, 2].map((e) => [0, 1, 2].map((q) => g.p[g.i[i + e] * 3 + q])));
        }
      // paint/foliage.js draws the plants, dabs of paint around these lumps; for the tests the lumps stand in for them
      const T = (M['near|plant'] = { tri: [] }).tri;
      for (const o of outs)
        for (const q of o.plants) {
          const { lumps, limbs } = limbsOf(q);
          for (const l of lumps) {
            const { v, i } = lumpMesh(l, q.far);
            for (let k = 0; k < i.length; k += 3) T.push([v[i[k]], v[i[k + 1]], v[i[k + 2]]]);
          }
          for (const [a, b, r0, r1] of limbs)
            for (let k = 0; k < 6; k++) {
              const P = (e, r, j) => [
                  e[0] + exact.sin((j * Math.PI) / 3) * r,
                  e[1],
                  e[2] + exact.cos((j * Math.PI) / 3) * r,
                ],
                r = (r0 + r1) / 2;
              T.push([P(a, r, k), P(a, r, k + 1), P(b, r, k + 1)], [P(a, r, k), P(b, r, k + 1), P(b, r, k)]);
            }
        }
      return M;
    },
  });
  return place;
}
export function assemble(doc) {
  const outs = doc.items.map(make);
  return { outs, place: placeOf(doc, outs) };
}
