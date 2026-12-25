// "Every surface bounces": whatever is drawn and has no shape near it gets one, triangle by triangle. Tops never left their bowl, so in his maps a
// third to a half of all you see was only paint. People and cameras keep to his own shapes, so nobody gets stuck on what is added here (airy).
//   fill(place, outs, { bounds, low, high, skip }) -> how many triangles. skip: piece ids to leave alone
import { Physics } from '../../physics.js';
const GAP = 0.035,
  STEP = 0.4,
  { min, max, hypot, ceil, abs } = Math,
  /** what a thing without a name of its own is made of */
  MAT = { thin: 'thin', metal: 'metal', leaf: 'plant', plant: 'plant', cloth: 'cloth', glow: 'pane', pane: 'pane', water: 'pool', ground: 'ground', wall: 'misc', prop: 'misc' }; // prettier-ignore
export const SURF = {
  thin: { label: 'a rail', mat: 'metal', call: false },
  pane: { label: 'a window', mat: 'glass', call: false },
  pool: { label: 'the water', mat: 'wet', call: false },
};
export function fill(place, outs, { bounds: [bx, bz], low = -3, high = 15, skip = [] }) {
  const phys = new Physics({ ...place, surf: place.surf }, {});
  let all = 0;
  for (const o of outs) {
    if (skip.includes(o.item.id)) continue;
    for (const [k, g] of Object.entries(o.geo)) {
      const m = k.split('|')[1];
      if (m === 'mark' || m === 'pic') continue;
      const v = [],
        ix = [],
        P = g.p;
      for (let i = 0; i < g.i.length; i += 3) {
        const [a, b, c] = [g.i[i] * 3, g.i[i + 1] * 3, g.i[i + 2] * 3],
          x = [P[a], P[b], P[c]],
          y = [P[a + 1], P[b + 1], P[c + 1]],
          z = [P[a + 2], P[b + 2], P[c + 2]];
        if (min(...x) > bx || max(...x) < -bx || min(...z) > bz || max(...z) < -bz || min(...y) > high || max(...y) < low) continue; // prettier-ignore
        const ux = x[1] - x[0], uy = y[1] - y[0], uz = z[1] - z[0], wx = x[2] - x[0], wy = y[2] - y[0], wz = z[2] - z[0]; // prettier-ignore
        if (hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) < 2e-5) continue; // smaller than a fingernail
        const n = min(24, max(2, ceil(max(hypot(ux, uy, uz), hypot(wx, wy, wz)) / STEP)));
        let bare = false;
        for (let p = 0; p <= n && !bare; p++)
          for (let q = 0; q <= n - p && !bare; q++) {
            // a little inside, so that a neighbour's edge does not count as cover
            const e = 0.02 + (0.94 * p) / n,
              f = 0.02 + (0.94 * q) / n,
              X = x[0] + ux * e + wx * f,
              Y = y[0] + uy * e + wy * f,
              Z = z[0] + uz * e + wz * f;
            if (abs(X) > bx || abs(Z) > bz || Y > high || Y < low) continue;
            bare = phys.near(X, Y, Z, 0, null, true).d > GAP;
          }
        if (!bare) continue;
        const s = v.length / 3;
        v.push(x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]);
        ix.push(s, s + 1, s + 2);
      }
      if (!ix.length) continue;
      all += ix.length / 3;
      // in blocks, so that a search finds a few and not the whole piece
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; // prettier-ignore
      v.forEach((q, i) => ((lo[i % 3] = min(lo[i % 3], q)), (hi[i % 3] = max(hi[i % 3], q))));
      place.more.push({ t: 'mesh', s: MAT[m] || 'misc', of: o.item.id, airy: 1, c: lo.map((q, i) => (q + hi[i]) / 2), h: lo.map((q, i) => (hi[i] - q) / 2), v, i: ix }); // prettier-ignore
    }
  }
  return all;
}
