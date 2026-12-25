// Ball physics. A swept sphere against signed-distance shapes, so nothing fast ever tunnels, plus the
// Garwin/Cross superball model: grip gives a tangential bounce (ex), so spin turns into direction and back.
import { hangPictures, partAt, size } from './parts.js';
export const G = 9.81;
// What a surface does to a ball. e: how much bounce survives, mu: grip, tone: which sound it makes, label: what people call it.
// A rough surface is a lot of small slopes, so it tilts the way the ball leaves. The slope belongs to the exact spot the ball lands on: hit the same
// stone the same way and you get the same hop.  grain: typical tilt in degrees from fine texture.  Bigger shapes: cobble = rounded stones of that size
// and that much slope at their edges, ribs = corrugation (kicks sideways) or slats (kicks up and down), joint = gaps between slabs or tiles.
export const MATS = {
  marble: { e: 1.02, mu: 0.82, grain: 0.12, tone: 'stone', label: 'marble' },
  glass: { e: 0.95, mu: 0.5, grain: 0.1, tone: 'glass', label: 'glass' },
  stone: { e: 1, mu: 0.95, grain: 0.9, tone: 'stone', label: 'smooth concrete' },
  pave: { e: 0.99, mu: 0.97, grain: 1.2, joint: { w: 0.6, gap: 0.01, tilt: 4 }, tone: 'stone', label: 'paving slabs' },
  asphalt: { e: 0.95, mu: 1.05, grain: 2.6, tone: 'stone', label: 'asphalt' },
  wet: { e: 0.94, mu: 0.62, grain: 2.1, tone: 'stone', label: 'wet asphalt' },
  cobble: { e: 0.92, mu: 0.95, grain: 1.6, cobble: { w: 0.115, tilt: 9 }, tone: 'stone', label: 'cobbles' },
  brick: { e: 0.96, mu: 1, grain: 2, joint: { w: 0.22, h: 0.075, gap: 0.01, tilt: 8 }, tone: 'stone', label: 'brick' },
  rough: { e: 0.95, mu: 1, grain: 3.2, tone: 'stone', label: 'rough stone' },
  plaster: { e: 0.97, mu: 0.9, grain: 1, tone: 'plaster', label: 'painted plaster' },
  tin: { e: 0.88, mu: 0.6, grain: 0.5, tone: 'tin', label: 'tin' },
  ribbed: { e: 0.87, mu: 0.62, grain: 0.4, ribs: { w: 0.076, tilt: 11, up: 0 }, tone: 'tin', label: 'corrugated tin' },
  slats: { e: 0.84, mu: 0.62, grain: 0.4, ribs: { w: 0.095, tilt: 9, up: 1 }, tone: 'tin', label: 'a slatted shutter' },
  metal: { e: 0.9, mu: 0.55, grain: 0.4, tone: 'metal', label: 'metal' },
  wood: { e: 0.9, mu: 0.8, grain: 0.9, tone: 'wood', label: 'wood' },
  planks: { e: 0.88, mu: 0.8, grain: 1, joint: { w: 0.14, gap: 0.008, tilt: 7 }, tone: 'wood', label: 'planks' },
  plastic: { e: 0.72, mu: 0.7, grain: 0.6, tone: 'plastic', label: 'plastic' },
  tiles: { e: 0.86, mu: 0.85, grain: 1, ribs: { w: 0.2, tilt: 16, up: 0 }, tone: 'stone', label: 'roof tiles' },
  cloth: { e: 0.42, mu: 0.9, grain: 3, tone: 'cloth', label: 'cloth' },
  body: { e: 0.4, mu: 0.8, grain: 2, tone: 'cloth', label: 'somebody' },
  snow: { e: 0.3, mu: 0.4, grain: 3, tone: 'cloth', label: 'snow' },
  /* packed snow and tyre tracks: a fair bounce and next to no grip, so a ball skids on and its spin does nothing */
  ice: { e: 0.9, mu: 0.03, grain: 0.7, tone: 'snow', label: 'packed snow' },
  /* deep and loose: a ball goes in and stays in */
  powder: { e: 0.04, mu: 0.9, grain: 2, stick: 0.8, tone: 'snow', label: 'deep snow' },
  bell: { e: 0.85, mu: 0.5, grain: 0, tone: 'bell', label: 'the bell' },
  gong: { e: 0.72, mu: 0.5, grain: 0, tone: 'gong', label: 'the gong' },
};
const RAD = Math.PI / 180,
  hash = (x, y, z) => {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
/** how wild a surface is overall, in degrees: for the aiming meter and for warning people */
export const wildness = (m) =>
  Math.hypot(m.grain || 0, (m.cobble?.tilt || 0) * 0.55, (m.ribs?.tilt || 0) * 0.6, (m.joint?.tilt || 0) * 0.12);
/** the little slope at one spot, along two directions on the surface (u, v), in radians. Coordinates in metres */
export function slope(m, u, v, out) {
  let a = 0,
    b = 0;
  const cell = 0.011,
    i = Math.floor(u / cell),
    j = Math.floor(v / cell),
    g = (m.grain || 0) * RAD * 1.55;
  a += (hash(i, j, 1) + hash(i, j, 2) - 1) * g;
  b += (hash(i, j, 3) + hash(i, j, 4) - 1) * g;
  if (m.cobble) {
    const { w, tilt } = m.cobble;
    let best = 9,
      bx = 0,
      by = 0;
    const r = Math.floor(v / w),
      c = Math.floor(u / w);
    for (let y = r - 1; y <= r + 1; y++)
      for (let x = c - 1; x <= c + 1; x++) {
        const cx = (x + 0.5 + (y & 1 ? 0.5 : 0) + (hash(x, y, 7) - 0.5) * 0.3) * w,
          cy = (y + 0.5 + (hash(x, y, 8) - 0.5) * 0.3) * w,
          dx = u - cx,
          dy = v - cy,
          d = dx * dx + dy * dy;
        if (d < best) {
          best = d;
          bx = dx;
          by = dy;
        }
      }
    const k = (tilt * RAD) / (w * 0.5),
      q = Math.min(1, (0.62 * w) / (Math.sqrt(best) + 1e-9));
    a += bx * k * q;
    b += by * k * q;
  }
  if (m.ribs) {
    const t = Math.sin(((m.ribs.up ? v : u) / m.ribs.w) * Math.PI * 2) * m.ribs.tilt * RAD;
    if (m.ribs.up) b += t;
    else a += t;
  }
  if (m.joint) {
    const { w, h = w, gap, tilt } = m.joint,
      f = (x, p) => {
        const q = x / p,
          d = (q - Math.round(q)) * p;
        return Math.abs(d) < gap ? Math.sign(d || 1) * -tilt * RAD : 0;
      };
    a += f(u + (h !== w && Math.floor(v / h) & 1 ? w / 2 : 0), w);
    b += f(v, h);
  }
  out[0] = a;
  out[1] = b;
  return out;
}
function matrixYXZ([y, x, z]) {
  // columns of Ry*Rx*Rz
  const a = Math.cos(x),
    b = Math.sin(x),
    c = Math.cos(y),
    d = Math.sin(y),
    e = Math.cos(z),
    f = Math.sin(z);
  return [c * e + d * f * b, a * f, d * -e + c * f * b, d * e * b - c * f, a * e, f * d + c * b * e, a * d, -b, a * c];
}
const NEAR = 0.5; /* how far around itself a flying ball looks, in metres. Longer than it can travel in one step */
export class Physics {
  constructor(place, cf = {}) {
    this.skins = cf.skins || {};
    this.patches = cf.patches || {};
    this.sl = [0, 0];
    this.surf = place.surf;
    this.cols = [];
    this.at = new Float64Array(4096);
    /* x, y, z and reach of every shape, side by side, to skip far ones fast */ this.movers = [];
    this.grid = new Map();
    this.fine = new Map();
    this.cell = 3;
    this.seaY = place.seaY ?? -11.9;
    for (const c of place.col) this.add(c);
    for (const c of place.more || []) this.add(c); /* small solid details: a ball hits them, but nobody aims at them */
    this.hit = { d: 0, nx: 0, ny: 0, nz: 0, s: null, m: null, p: null };
    this.surf = { ...place.surf };
    hangPictures(this, place);
    size(this, place);
  }
  /** one collider from the town file -> the simple shapes it is made of. p: which part of its surface it is, if any */
  static split(c) {
    const l = Physics.cut(c);
    for (const k of l) k.p = c.p || null;
    return l;
  }
  /** a mesh is a skin of triangles */
  static cut(c) {
    if (c.t !== 'mesh') return [Physics.make(c)];
    const out = [],
      v = c.v,
      p = (i) => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]];
    for (let i = 0; i < c.i.length; i += 3) out.push(Physics.tri(c.s, p(c.i[i]), p(c.i[i + 1]), p(c.i[i + 2])));
    return out.filter((k) => k);
  }
  static tri(s, a, b, c) {
    const lo = [0, 1, 2].map((i) => Math.min(a[i], b[i], c[i])),
      hi = [0, 1, 2].map((i) => Math.max(a[i], b[i], c[i])),
      m = [0, 1, 2].map((i) => (lo[i] + hi[i]) / 2),
      e = b.map((v, i) => v - a[i]),
      f = c.map((v, i) => v - a[i]);
    const ee = e[0] ** 2 + e[1] ** 2 + e[2] ** 2,
      ff = f[0] ** 2 + f[1] ** 2 + f[2] ** 2,
      ef = e[0] * f[0] + e[1] * f[1] + e[2] * f[2];
    if (ee * ff - ef * ef < 1e-14) return null; /* no area */
    return {
      t: 'tri',
      s,
      x: m[0],
      y: m[1],
      z: m[2],
      ax: a[0] - m[0],
      ay: a[1] - m[1],
      az: a[2] - m[2],
      e,
      f,
      ee,
      ff,
      ef,
      nn: 1 / (ee * ff - ef * ef),
      hx: hi[0] - m[0],
      hy: hi[1] - m[1],
      hz: hi[2] - m[2],
      R: Math.max(...[a, b, c].map((p) => Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]))),
    };
  }
  static make(c) {
    if (c.t === 'rod') {
      /* a round bar between any two points, flat ends */ const d = [0, 1, 2].map((i) => (c.b[i] - c.a[i]) / 2),
        l = Math.hypot(...d) || 1e-6,
        u = d.map((v) => v / l),
        ex = u.map((v, i) => Math.abs(d[i]) + c.r * Math.sqrt(Math.max(0, 1 - v * v)));
      return {
        t: 'rod',
        s: c.s,
        x: c.a[0] + d[0],
        y: c.a[1] + d[1],
        z: c.a[2] + d[2],
        ux: u[0],
        uy: u[1],
        uz: u[2],
        l,
        rad: c.r,
        hx: ex[0],
        hy: ex[1],
        hz: ex[2],
        R: Math.hypot(l, c.r),
      };
    }
    if (c.t === 'ball')
      return { t: 'ball', s: c.s, x: c.c[0], y: c.c[1], z: c.c[2], rad: c.r, hx: c.r, hy: c.r, hz: c.r, R: c.r };
    const k = { t: c.t, s: c.s, x: c.c[0], y: c.c[1], z: c.c[2] };
    if (c.t === 'box') {
      k.hx = c.h[0];
      k.hy = c.h[1];
      k.hz = c.h[2];
      k.r = c.r && (c.r[0] || c.r[1] || c.r[2]) ? matrixYXZ(c.r) : null;
      k.R = Math.hypot(...c.h);
    } else {
      k.rad = c.r;
      k.hy = c.h;
      k.R = Math.hypot(c.r, c.h);
      if (c.t === 'cup') k.wall = c.wall || 0.012;
    }
    return k;
  }
  add(c) {
    const l = Physics.split(c);
    for (const k of l) this.put(k);
    return l[0];
  }
  put(k) {
    /* thin: wires, bars and rails. The camera looks straight past them */ k.thin =
      k.t === 'rod' || k.t === 'cyl'
        ? k.rad < 0.06
        : k.t === 'box'
          ? [k.hx, k.hy, k.hz].sort((a, b) => a - b)[1] < 0.06
          : false;
    const i = this.cols.push(k) - 1;
    if (i * 4 + 4 > this.at.length) {
      const o = this.at;
      this.at = new Float64Array(o.length * 2);
      this.at.set(o);
    }
    this.at.set([k.x, k.y, k.z, k.R], i * 4);
    let ex, ey, ez;
    if (k.t === 'rod' || k.t === 'tri' || k.t === 'ball') {
      ex = k.hx;
      ey = k.hy;
      ez = k.hz;
    } else if (k.t === 'box') {
      const r = k.r;
      if (r) {
        ex = Math.abs(r[0]) * k.hx + Math.abs(r[3]) * k.hy + Math.abs(r[6]) * k.hz;
        ey = Math.abs(r[1]) * k.hx + Math.abs(r[4]) * k.hy + Math.abs(r[7]) * k.hz;
        ez = Math.abs(r[2]) * k.hx + Math.abs(r[5]) * k.hy + Math.abs(r[8]) * k.hz;
      } else {
        ex = k.hx;
        ey = k.hy;
        ez = k.hz;
      }
    } else {
      ex = ez = k.rad;
      ey = k.hy;
    }
    /* two lookups: a coarse one for near(), and a fine one for balls and rays, which only ever ask what is right beside them */
    for (const [grid, q, pad] of [
      [this.grid, this.cell, 1.3],
      [this.fine, 1, NEAR],
    ])
      for (let a = Math.floor((k.x - ex - pad) / q); a <= Math.floor((k.x + ex + pad) / q); a++)
        for (let c_ = Math.floor((k.y - ey - pad) / q); c_ <= Math.floor((k.y + ey + pad) / q); c_++)
          for (let b = Math.floor((k.z - ez - pad) / q); b <= Math.floor((k.z + ez + pad) / q); b++) {
            const key = (a * 4096 + b + 2048) * 1024 + c_ + 512;
            let l = grid.get(key);
            if (!l) grid.set(key, (l = []));
            l.push(i);
          }
    return k;
  }
  /** A mover carries colliders and has pose(t) -> {x,y,z,yaw,vx,vy,vz}; it must depend only on t so shots can be simulated ahead. */
  addMover(m) {
    m.parts = m.col.flatMap((c) => Physics.split(c));
    m.R = Math.max(...m.parts.map((k) => Math.hypot(k.x, k.y, k.z) + k.R)) + 0.6;
    this.movers.push(m);
    return m;
  }

  /** distance to one shape; leaves the outward normal in this.n */
  _d(k, px, py, pz) {
    let x = px - k.x,
      y = py - k.y,
      z = pz - k.z,
      nx,
      ny,
      nz,
      d;
    if (k.t === 'box') {
      const r = k.r;
      if (r) {
        const a = r[0] * x + r[1] * y + r[2] * z,
          b = r[3] * x + r[4] * y + r[5] * z,
          c = r[6] * x + r[7] * y + r[8] * z;
        x = a;
        y = b;
        z = c;
      }
      const ax = Math.abs(x) - k.hx,
        ay = Math.abs(y) - k.hy,
        az = Math.abs(z) - k.hz;
      if (ax <= 0 && ay <= 0 && az <= 0) {
        nx = ny = nz = 0;
        if (ax > ay && ax > az) {
          d = ax;
          nx = Math.sign(x) || 1;
        } else if (ay > az) {
          d = ay;
          ny = Math.sign(y) || 1;
        } else {
          d = az;
          nz = Math.sign(z) || 1;
        }
      } else {
        const qx = ax > 0 ? ax : 0,
          qy = ay > 0 ? ay : 0,
          qz = az > 0 ? az : 0;
        d = Math.sqrt(qx * qx + qy * qy + qz * qz);
        nx = (Math.sign(x) * qx) / d;
        ny = (Math.sign(y) * qy) / d;
        nz = (Math.sign(z) * qz) / d;
      }
      if (r) {
        const a = r[0] * nx + r[3] * ny + r[6] * nz,
          b = r[1] * nx + r[4] * ny + r[7] * nz,
          c = r[2] * nx + r[5] * ny + r[8] * nz;
        nx = a;
        ny = b;
        nz = c;
      }
    } else if (k.t === 'ball') {
      const l = Math.hypot(x, y, z) || 1e-6;
      nx = x / l;
      ny = y / l;
      nz = z / l;
      d = l - k.rad;
    } else if (k.t === 'rod') {
      const q = x * k.ux + y * k.uy + z * k.uz;
      let rx = x - q * k.ux,
        ry = y - q * k.uy,
        rz = z - q * k.uz,
        l = Math.sqrt(rx * rx + ry * ry + rz * rz);
      if (l > 1e-7) {
        rx /= l;
        ry /= l;
        rz /= l;
      } else {
        l = 0;
        rx = 0;
        ry = 1;
        rz = 0;
      }
      const ar = l - k.rad,
        al = Math.abs(q) - k.l,
        s = q < 0 ? -1 : 1;
      let a, b;
      if (ar <= 0 && al <= 0) {
        if (ar > al) {
          d = ar;
          a = 1;
          b = 0;
        } else {
          d = al;
          a = 0;
          b = s;
        }
      } else {
        const u = ar > 0 ? ar : 0,
          v = al > 0 ? al : 0;
        d = Math.sqrt(u * u + v * v);
        a = u / d;
        b = (s * v) / d;
      }
      nx = rx * a + k.ux * b;
      ny = ry * a + k.uy * b;
      nz = rz * a + k.uz * b;
    } else if (k.t === 'tri') {
      // nearest point on a triangle
      const e = k.e,
        f = k.f;
      x -= k.ax;
      y -= k.ay;
      z -= k.az;
      const pe = x * e[0] + y * e[1] + z * e[2],
        pf = x * f[0] + y * f[1] + z * f[2];
      let u = (k.ff * pe - k.ef * pf) * k.nn,
        v = (k.ee * pf - k.ef * pe) * k.nn;
      if (u < 0 || v < 0 || u + v > 1) {
        // outside: the nearest of the three edges
        const pp = x * x + y * y + z * z,
          a = Math.max(0, Math.min(1, pe / k.ee)),
          b = Math.max(0, Math.min(1, pf / k.ff)),
          gg = k.ee + k.ff - 2 * k.ef,
          c = Math.max(0, Math.min(1, (pf - pe + k.ee - k.ef) / gg)),
          D = (u, v) => pp - 2 * (u * pe + v * pf) + u * u * k.ee + 2 * u * v * k.ef + v * v * k.ff,
          da = D(a, 0),
          db = D(0, b),
          dc = D(1 - c, c);
        if (da <= db && da <= dc) {
          u = a;
          v = 0;
        } else if (db <= dc) {
          u = 0;
          v = b;
        } else {
          u = 1 - c;
          v = c;
        }
      }
      x -= u * e[0] + v * f[0];
      y -= u * e[1] + v * f[1];
      z -= u * e[2] + v * f[2];
      d = Math.sqrt(x * x + y * y + z * z);
      if (d > 1e-7) {
        nx = x / d;
        ny = y / d;
        nz = z / d;
      } else {
        nx = 0;
        ny = 1;
        nz = 0;
      }
    } else {
      const l = Math.hypot(x, z) || 1e-6,
        ux = x / l,
        uz = z / l;
      if (k.t === 'cup') {
        // open-topped bin: a wall and a floor
        const wr = Math.abs(l - k.rad) - k.wall,
          wy = Math.abs(y) - k.hy,
          s = l > k.rad ? 1 : -1;
        if (wr <= 0 && wy <= 0) {
          if (wr > wy) {
            d = wr;
            nx = ux * s;
            ny = 0;
            nz = uz * s;
          } else {
            d = wy;
            nx = 0;
            ny = Math.sign(y);
            nz = 0;
          }
        } else {
          const a = Math.max(wr, 0),
            b = Math.max(wy, 0);
          d = Math.hypot(a, b);
          nx = (ux * s * a) / d;
          ny = (Math.sign(y) * b) / d;
          nz = (uz * s * a) / d;
        }
        if (l < k.rad) {
          const f = y + k.hy - 0.02;
          if (Math.abs(f) < d) {
            d = Math.abs(f);
            nx = nz = 0;
            ny = f > 0 ? 1 : -1;
          }
        }
      } else {
        const ar = l - k.rad,
          ay = Math.abs(y) - k.hy,
          sy = Math.sign(y) || 1;
        if (ar <= 0 && ay <= 0) {
          if (ar > ay) {
            d = ar;
            nx = ux;
            ny = 0;
            nz = uz;
          } else {
            d = ay;
            nx = 0;
            ny = sy;
            nz = 0;
          }
        } else {
          const a = Math.max(ar, 0),
            b = Math.max(ay, 0);
          d = Math.hypot(a, b);
          nx = (ux * a) / d;
          ny = (sy * b) / d;
          nz = (uz * a) / d;
        }
      }
    }
    this.nx = nx;
    this.ny = ny;
    this.nz = nz;
    return d;
  }
  /** nearest surface to a point at time t, ignoring surfaces in `skip` */
  near(px, py, pz, t = 0, skip = null, close = false) {
    /* close: only what is within NEAR counts, which is much faster */
    const h = this.hit,
      g = close ? 1 : this.cell;
    h.d = close ? NEAR : 1e9;
    h.s = null;
    h.m = null;
    h.p = null;
    const l = (close ? this.fine : this.grid).get(
      (Math.floor(px / g) * 4096 + Math.floor(pz / g) + 2048) * 1024 + Math.floor(py / g) + 512,
    );
    if (l) {
      const A = this.at;
      for (let i = 0; i < l.length; i++) {
        const n = l[i],
          o = n * 4,
          dx = px - A[o],
          dy = py - A[o + 1],
          dz = pz - A[o + 2],
          m = A[o + 3] + h.d;
        if (dx * dx + dy * dy + dz * dz > m * m) continue;
        const k = this.cols[n];
        if (k.thin && skip === 'view') continue;
        const d = this._d(k, px, py, pz);
        if (d < h.d) {
          h.d = d;
          h.nx = this.nx;
          h.ny = this.ny;
          h.nz = this.nz;
          h.s = k.s;
          h.p = k.p;
        }
      }
    }
    for (const m of this.movers) {
      if (skip && (skip === m.id || ((skip === 'crew' || skip === 'view') && m.crew))) continue;
      const p = m.pose(t);
      if (!p) continue;
      const dx = px - p.x,
        dy = py - p.y,
        dz = pz - p.z;
      if (dx * dx + dy * dy + dz * dz > (m.R + Math.min(h.d, 1.5)) ** 2) continue;
      const c = Math.cos(p.yaw),
        s = Math.sin(p.yaw),
        lx = dx * c - dz * s,
        lz = dx * s + dz * c;
      for (const k of m.parts) {
        const w = k.R + h.d;
        if ((lx - k.x) ** 2 + (dy - k.y) ** 2 + (lz - k.z) ** 2 > w * w) continue;
        const d = this._d(k, lx, dy, lz);
        if (d < h.d) {
          h.d = d;
          h.nx = this.nx * c + this.nz * s;
          h.ny = this.ny;
          h.nz = -this.nx * s + this.nz * c;
          h.s = k.s;
          h.p = k.p;
          h.m = p;
        }
      }
    }
    return h;
  }
  /** March a ray; returns distance or max. */
  ray(ox, oy, oz, dx, dy, dz, max, t = 0, r = 0, skip = null) {
    let a = 0;
    for (let i = 0; i < 260 && a < max; i++) {
      const h = this.near(ox + dx * a, oy + dy * a, oz + dz * a, t, skip, true);
      const d = h.d - r;
      if (d < 0.004) return a;
      a += Math.max(d, 0.006);
    }
    return max;
  }
  ground(x, y, z, t = 0, skip = null) {
    return y - this.ray(x, y, z, 0, -1, 0, 30, t, 0, skip);
  }
  /**
   * Advance a ball by dt. b: {x,y,z,vx,vy,vz,wx,wy,wz,r,e,ex,t,skip}. Calls onHit(event) for each contact.
   */
  step(b, dt, onHit) {
    b.t += dt;
    const sp0 = Math.hypot(b.vx, b.vy, b.vz),
      k = 0.01 * sp0 * (0.033 / b.r),
      mg = 0.00055 * (b.curve || 1); // drag, Magnus curve
    /* a floor that is on its way somewhere pulls at the ball: see transit/onboard.js */
    const f = this.push?.(b);
    const ax = -k * b.vx + mg * (b.wy * b.vz - b.wz * b.vy) + (f ? f[0] : 0),
      ay = -G - k * b.vy + mg * (b.wz * b.vx - b.wx * b.vz),
      az = -k * b.vz + mg * (b.wx * b.vy - b.wy * b.vx) + (f ? f[1] : 0);
    b.vx += ax * dt;
    b.vy += ay * dt;
    b.vz += az * dt;
    let left = dt;
    for (let n = 0; n < 6 && left > 1e-6; n++) {
      const sp = Math.hypot(b.vx, b.vy, b.vz);
      if (sp < 1e-5) break;
      const L = sp * left,
        ux = b.vx / sp,
        uy = b.vy / sp,
        uz = b.vz / sp;
      let a = 0,
        hit = false,
        h;
      for (let i = 0; i < 24; i++) {
        h = this.near(b.x + ux * a, b.y + uy * a, b.z + uz * a, b.t, b.skip, true);
        const gap = h.d - b.r;
        if (gap < 5e-4) {
          const vn =
            (b.vx - (h.m ? h.m.vx : 0)) * h.nx +
            (b.vy - (h.m ? h.m.vy : 0)) * h.ny +
            (b.vz - (h.m ? h.m.vz : 0)) * h.nz;
          if (vn < 0 || gap < -0.002) {
            hit = true;
            break;
          }
          a += Math.max(0.004, gap);
          if (a >= L) {
            a = L;
            break;
          }
          continue;
        }
        if (a + gap >= L) {
          a = L;
          break;
        }
        a += gap;
      }
      b.x += ux * a;
      b.y += uy * a;
      b.z += uz * a;
      left -= a / sp;
      if (!hit) break;
      this.bounce(b, h, onHit);
      left = Math.max(0, left - 1e-5);
    }
    if (b.y < this.seaY) {
      b.wet = true;
    }
  }
  /** what the ball just touched: the surface's own material, unless this patch of it is laid with something else */
  skin(s, x, y, z, ny = 1, p = null) {
    const own = p && MATS[(this.surf[p] || {}).mat];
    if (own) return own;
    const P = this.patches[s];
    if (P && ny > 0.8) for (const p of P) if (x >= p[0] && x <= p[2] && z >= p[1] && z <= p[3]) return MATS[p[4]];
    return MATS[this.skins[s]] || MATS[(this.surf[s] || {}).mat] || MATS.stone;
  }
  /** the smallest named thing at a point on surface `s`, like 'mural.eye'. `p` is what the collider says */
  part(s, p, x, y, z) {
    return p || this.pics[s] ? partAt(this, s, p, x, y, z) : null;
  }
  bounce(b, h, onHit) {
    let nx = h.nx,
      ny = h.ny,
      nz = h.nz;
    const m = h.m,
      Nx = nx,
      Ny = ny,
      Nz = nz,
      mt = this.skin(h.s, b.x, b.y, b.z, ny, h.p);
    const pen = b.r - h.d;
    if (pen > 0) {
      b.x += nx * (pen + 1e-4);
      b.y += ny * (pen + 1e-4);
      b.z += nz * (pen + 1e-4);
    }
    const rx = b.vx - (m ? m.vx : 0),
      ry = b.vy - (m ? m.vy : 0),
      rz = b.vz - (m ? m.vz : 0),
      v0 = rx * nx + ry * ny + rz * nz;
    let vn = v0;
    if (vn >= 0) return;
    // tilt the surface by the slope of the exact spot. A slow, settling ball sits in the texture instead of being thrown by it
    let kick = 0;
    const live = Math.min(1, Math.max(0, (-vn - 0.5) / 1.2));
    if (live > 0 && !m) {
      const flat = Math.abs(ny) > 0.8,
        h_ = Math.hypot(nx, nz) || 1,
        ux = flat ? 1 : nz / h_,
        uz = flat ? 0 : -nx / h_,
        wx = flat ? 0 : (-ny * nx) / h_,
        wy = flat ? 0 : h_,
        wz = flat ? 1 : (-ny * nz) / h_,
        [p, q] = slope(mt, flat ? b.x : b.x * ux + b.z * uz, flat ? b.z : b.y, this.sl),
        ta = p * live,
        tb = q * live;
      nx += ux * ta + wx * tb;
      ny += wy * tb;
      nz += uz * ta + wz * tb;
      const l = 1 / Math.hypot(nx, ny, nz);
      nx *= l;
      ny *= l;
      nz *= l;
      const w = rx * nx + ry * ny + rz * nz;
      if (w >= -0.05) {
        nx = Nx;
        ny = Ny;
        nz = Nz;
      } else {
        kick = Math.hypot(ta, tb);
        vn = w;
      }
    }
    let e = b.e * mt.e * (1 - 0.006 * Math.min(-vn, 25));
    if (-vn < 0.55) e *= Math.max(0, (-vn - 0.12) / 0.43);
    // velocity of the contact patch: v_t + w x (-r n)
    const cx = -b.r * nx,
      cy = -b.r * ny,
      cz = -b.r * nz;
    let sx = rx - vn * nx + b.wy * cz - b.wz * cy,
      sy = ry - vn * ny + b.wz * cx - b.wx * cz,
      sz = rz - vn * nz + b.wx * cy - b.wy * cx;
    const s = Math.hypot(sx, sy, sz),
      ex = -vn < 0.55 ? 0 : b.ex;
    let j = ((1 + ex) * s * 2) / 7;
    const lim = mt.mu * (1 + e) * -vn;
    if (j > lim) j = lim;
    const q = s > 1e-6 ? -j / s : 0;
    const jx = sx * q,
      jy = sy * q,
      jz = sz * q;
    let kx = 0,
      ky = 0,
      kz = 0;
    if (b.lop && -vn > 1) {
      const w = b.lop * -vn * Math.sin(b.t * 91.7 + b.x * 7);
      kx = w * nz;
      kz = -w * nx + w * 0.6 * ny;
      ky = 0;
    } // lopsided balls kick
    b.vx += -(1 + e) * vn * nx + jx + kx;
    b.vy += -(1 + e) * vn * ny + jy + ky;
    b.vz += -(1 + e) * vn * nz + jz + kz;
    if (kick) {
      const o = (b.vx - (m ? m.vx : 0)) * Nx + (b.vy - (m ? m.vy : 0)) * Ny + (b.vz - (m ? m.vz : 0)) * Nz,
        lo = -v0 * 0.12;
      if (o < lo) {
        b.vx += Nx * (lo - o);
        b.vy += Ny * (lo - o);
        b.vz += Nz * (lo - o);
      }
    } /* never into the wall */
    const f = 1 / (0.4 * b.r * b.r);
    b.wx += (cy * jz - cz * jy) * f;
    b.wy += (cz * jx - cx * jz) * f;
    b.wz += (cx * jy - cy * jx) * f;
    if (-vn < 0.3) {
      const d = 0.992,
        ux = m ? m.vx : 0,
        uz = m ? m.vz : 0;
      b.vx = ux + (b.vx - ux) * d;
      b.vz = uz + (b.vz - uz) * d;
      b.wx *= d;
      b.wy *= d;
      b.wz *= d;
    } // rolling
    if (mt.stick) for (const q of ['vx', 'vy', 'vz', 'wx', 'wy', 'wz']) b[q] *= 1 - mt.stick; /* deep snow */
    if (onHit && -vn > 0.12)
      onHit({
        s: h.s,
        p: this.part(h.s, h.p, b.x - Nx * b.r, b.y - Ny * b.r, b.z - Nz * b.r),
        n: [Nx, Ny, Nz],
        v: -v0,
        x: b.x - Nx * b.r,
        y: b.y - Ny * b.r,
        z: b.z - Nz * b.r,
        t: b.t,
        tone: mt.tone,
        m,
        skin: mt,
        kick,
      });
  }
}
export const newBall = (o = {}) => ({
  x: 0,
  y: 1,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  wx: 0,
  wy: 0,
  wz: 0,
  r: 0.033,
  e: 0.88,
  ex: 0.6,
  t: 0,
  ...o,
});
export const DT = 1 / 240;
