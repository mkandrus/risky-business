// Where hands can hold on in a place. The list is worked out beforehand (node assets-src/holds.mjs) and lies next to the place's own file:
// nobody searches the walls while playing. The simulation only asks which edge is within reach.
//
// Each hold is [ax, ay, az, bx, by, bz, nx, nz, kind]: from a to b along the edge, (nx, nz) level and pointing away from the wall.
// Seen from the wall outwards, u grows from a to b. kind: EDGE is all there is so far.
import { sqrt, abs, min, max, clamp } from './dmath.js';
export const HOLD = { EDGE: 0 };
export const HANG = 1.56; // the feet of a hanging body are this far under the edge, whoever hangs there
export const OUT = 0.34; // and its middle this far out from the wall
const CELL = 2,
  PAD = 1.1; // the furthest anything asks
const key = (a, b, c) => ((a + 512) * 1024 + b + 512) * 1024 + c + 512;
export class Holds {
  constructor(list) {
    this.n = list.length;
    this.a = new Float64Array(this.n * 10); // the nine numbers and the length
    this.grid = new Map();
    list.forEach((h, i) => {
      const len = sqrt((h[3] - h[0]) ** 2 + (h[4] - h[1]) ** 2 + (h[5] - h[2]) ** 2);
      this.a.set([...h, len], i * 10);
      const lo = [0, 1, 2].map((k) => Math.floor((min(h[k], h[k + 3]) - PAD) / CELL)),
        hi = [0, 1, 2].map((k) => Math.floor((max(h[k], h[k + 3]) + PAD) / CELL));
      for (let x = lo[0]; x <= hi[0]; x++)
        for (let y = lo[1]; y <= hi[1]; y++)
          for (let z = lo[2]; z <= hi[2]; z++) {
            const k = key(x, y, z),
              l = this.grid.get(k);
            l ? l.push(i + 1) : this.grid.set(k, [i + 1]);
          }
    });
  }
  /** numbers of the holds around a point. 0 is no hold, so they start at 1 */
  about(x, y, z) {
    return this.grid.get(key(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))) || NONE;
  }
  /** hold n, u metres along it, into o: x, y, z, nx, nz and len */
  at(n, u, o) {
    const a = this.a,
      i = (n - 1) * 10,
      len = a[i + 9],
      k = len ? u / len : 0;
    o.x = a[i] + (a[i + 3] - a[i]) * k;
    o.y = a[i + 1] + (a[i + 4] - a[i + 1]) * k;
    o.z = a[i + 2] + (a[i + 5] - a[i + 2]) * k;
    o.nx = a[i + 6];
    o.nz = a[i + 7];
    o.len = len;
    return o;
  }
  /** how far along hold n the point (x, z) is, seen from above. May lie before 0 or past the end */
  along(n, x, z) {
    const a = this.a,
      i = (n - 1) * 10,
      dx = a[i + 3] - a[i],
      dz = a[i + 5] - a[i + 2],
      l = dx * dx + dz * dz;
    return l ? (((x - a[i]) * dx + (z - a[i + 2]) * dz) / l) * a[i + 9] : 0;
  }
  /**
   * the hold that goes on where hold n stops: end 0 is a, end 1 is b. Straight on, round an outer corner or into an inner one.
   * Answers its number and leaves where on it in this.u
   */
  next(n, end) {
    const p = this.at(n, end ? this.a[(n - 1) * 10 + 9] : 0, P1);
    let best = 0.55,
      found = 0;
    for (const m of this.about(p.x, p.y, p.z)) {
      if (m === n) continue;
      const len = this.a[(m - 1) * 10 + 9],
        u = clamp(this.along(m, p.x, p.z), 0, len),
        q = this.at(m, u, P2);
      if (abs(q.y - p.y) > 0.16 || q.nx * p.nx + q.nz * p.nz < -0.3) continue;
      const d = sqrt((q.x - p.x) ** 2 + (q.z - p.z) ** 2) + abs(q.y - p.y);
      if (d < best - 1e-6) {
        // only one that leads on: from there you can go further the same way, not back to where you came from
        const way = end ? 1 : -1,
          room = way > 0 ? len - u : u;
        if (room < 0.12) continue;
        best = d;
        found = m;
        this.u = u;
      }
    }
    return found;
  }
}
const NONE = [],
  P1 = { x: 0, y: 0, z: 0, nx: 0, nz: 0, len: 0 },
  P2 = { x: 0, y: 0, z: 0, nx: 0, nz: 0, len: 0 };
