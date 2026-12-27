// Ball physics. The ball is swept along its path and stopped at the first thing it touches, worked out shape by shape, so nothing
// fast ever tunnels and no seam between two pieces of floor can trip it. Bounces follow the Garwin/Cross superball model: grip gives a
// tangential bounce (ex), so spin turns into direction and back.
//
// There is no chance anywhere in here. A bounce depends only on how the ball arrives, and smoothly: arrive nearly the same way, leave
// nearly the same way. What makes surfaces differ is written in MATS and is the same on every square centimetre of them.
import { Holds } from './sim/holds.js';
import { hangPictures, partAt, size, offer } from './parts.js';
import { define, T } from './tuning.js';
import { k as stat } from './sim/stats.js';
import { sin, cos, sq } from './sim/dmath.js';
import { BALL_R } from './sim/state.js';
const hypot = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z); // not Math.hypot: that one differs between browsers
define(
  'ball',
  'The ball',
  {
    size: [1, 0.6, 1.6, 'Size of every ball', 'x'],
    gravity: [9.81, 3, 20, 'Gravity on balls', 'm/s2'],
    drag: [0.0055, 0, 0.03, 'Air drag', '/m'],
    curve: [0.017, 0, 0.08, 'How much spin bends the flight'],
    spinFade: [0.25, 0, 3, 'Spin lost in the air', '/s'],
    spinMax: [16, 2, 40, 'Fastest spin, at the skin', 'm/s'],
    hard: [0.006, 0, 0.03, 'Bounce lost to hard hits', 'per m/s'],
    calmLo: [0.15, 0.02, 1, 'Stops bouncing below', 'm/s'],
    calmHi: [0.6, 0.1, 2, 'Bounces fully above', 'm/s'],
    roll: [0.55, 0, 4, 'Rolling friction', 'm/s2'],
    lop: [2.4, 0, 8, 'Lopsided balls: sideways kick'],
    bin: [0.5, 0, 1, 'Bounce left at the bottom of a bin', 'x'],
  },
  { sim: true, note: 'How a ball flies, bounces and comes to rest' },
);
export const G = 9.81;
// What a surface does to a ball. e: how much bounce survives, mu: how much it grips, tone: which sound it makes, label: what people call it.
// Quirks, always the same way: scrub: share of the sideways speed it rubs off (rough things send the ball back straighter and shorter).
// comb: ridges. They take away speed ACROSS them and leave speed ALONG them: 'down' ridges run up and down (corrugated tin, roof tiles),
// 'level' ridges run sideways (shutters). roll: how quickly a rolling ball stops, 1 is stone.
export const MATS = {
  marble: { e: 1.02, mu: 0.82, tone: 'stone', label: 'marble', roll: 0.7 },
  glass: { e: 0.95, mu: 0.24, tone: 'glass', label: 'glass', roll: 0.7 },
  stone: { e: 1, mu: 0.95, tone: 'stone', label: 'smooth concrete' },
  pave: { e: 0.99, mu: 0.97, tone: 'stone', label: 'paving slabs' },
  asphalt: { e: 0.95, mu: 1.05, scrub: 0.06, tone: 'stone', label: 'asphalt', roll: 1.3 },
  wet: { e: 0.94, mu: 0.16, tone: 'stone', label: 'wet asphalt' },
  cobble: { e: 0.88, mu: 1, scrub: 0.22, tone: 'stone', label: 'cobbles', roll: 2.6 },
  brick: { e: 0.96, mu: 1, scrub: 0.08, tone: 'stone', label: 'brick', roll: 1.4 },
  rough: { e: 0.93, mu: 1, scrub: 0.16, tone: 'stone', label: 'rough stone', roll: 1.8 },
  plaster: { e: 0.97, mu: 0.9, tone: 'plaster', label: 'painted plaster' },
  tin: { e: 0.88, mu: 0.45, tone: 'tin', label: 'tin' },
  ribbed: { e: 0.87, mu: 0.62, comb: 'down', combed: 0.6, tone: 'tin', label: 'corrugated tin' },
  slats: { e: 0.84, mu: 0.62, comb: 'level', combed: 0.6, tone: 'tin', label: 'a slatted shutter' },
  metal: { e: 0.9, mu: 0.4, tone: 'metal', label: 'metal' },
  wood: { e: 0.9, mu: 0.8, tone: 'wood', label: 'wood' },
  planks: { e: 0.88, mu: 0.8, scrub: 0.05, tone: 'wood', label: 'planks', roll: 1.4 },
  plastic: { e: 0.72, mu: 0.7, tone: 'plastic', label: 'plastic' },
  tiles: { e: 0.86, mu: 0.85, comb: 'down', combed: 0.45, tone: 'stone', label: 'roof tiles', roll: 1.2 },
  cloth: { e: 0.42, mu: 0.9, scrub: 0.3, tone: 'cloth', label: 'cloth', roll: 5 },
  /* a mown lawn: a ball comes back up to a good third of its height, loses some way and does not roll far. A calm floor that is still one */
  grass: { e: 0.7, mu: 0.9, scrub: 0.14, tone: 'cloth', label: 'grass', roll: 3 },
  /* a dug flower bed: one tired hop */
  mulch: { e: 0.4, mu: 0.9, scrub: 0.35, tone: 'cloth', label: 'a flower bed', roll: 6 },
  body: { e: 0.4, mu: 0.8, scrub: 0.2, tone: 'cloth', label: 'somebody' },
  snow: { e: 0.3, mu: 0.2, scrub: 0.5, tone: 'cloth', label: 'snow', roll: 8 },
  /* packed snow: a fair bounce and next to no grip, so a ball skids on and its spin does nothing */
  ice: { e: 0.9, mu: 0.03, tone: 'snow', label: 'packed snow' },
  /* deep and loose: a ball goes in and stays in */
  powder: { e: 0.04, mu: 0.9, stick: 0.8, tone: 'snow', label: 'deep snow', roll: 8 },
  bell: { e: 0.85, mu: 0.5, tone: 'bell', label: 'the bell' },
  gong: { e: 0.72, mu: 0.5, tone: 'gong', label: 'the gong' },
};
/** surfaces that people pass through (mask 'feet') and balls do not: nobody stands on a cable */
const AIRY = new Set(['wire']);
/** how much of a guess a surface is, in degrees. Nothing is a guess any more; kept because the meter asks */
export const wildness = () => 0;
function matrixYXZ([y, x, z]) {
  // columns of Ry*Rx*Rz
  const a = cos(x),
    b = sin(x),
    c = cos(y),
    d = sin(y),
    e = cos(z),
    f = sin(z);
  return [c * e + d * f * b, a * f, d * -e + c * f * b, d * e * b - c * f, a * e, f * d + c * b * e, a * d, -b, a * c];
}
const NEAR = 0.5, // how far around itself a flying ball looks, in metres
  STRIDE = 0.4, // so it never moves further than this before looking again
  SKIN = 1e-4, // this close is touching
  LIP = 0.004; // an edge standing up less than this from the floor around it is not an edge
const P = { x: 0, y: 0, z: 0 };
/** how a ball speeds up, slows down and bends in the air: gravity, drag, and lift from spin. Leaves it in P */
function pull(b) {
  const B = T.ball,
    own = b.r / (b.big ?? 1), // a giant flies like the ball it was
    big = own / BALL_R, // a bigger ball meets more air
    k = B.drag * (b.drag ?? 1) * big * big * hypot(b.vx, b.vy, b.vz),
    c = B.curve * (b.curve ?? 1) * stat(b.sSpin ?? 6, 'spin') * big * 0.065;
  P.x = -k * b.vx + c * (b.wy * b.vz - b.wz * b.vy);
  P.y = -B.gravity * (b.grav ?? 1) - k * b.vy + c * (b.wz * b.vx - b.wx * b.vz);
  P.z = -k * b.vz + c * (b.wx * b.vy - b.wy * b.vx);
}
/** one step through empty air: exactly what Physics.step does when nothing is in the way. For working out where to aim */
export function glide(b, dt) {
  pull(b);
  const x = P.x * dt,
    y = P.y * dt,
    z = P.z * dt,
    f = 1 - T.ball.spinFade * (1 - (b.bite || 0)) * dt;
  b.x += (b.vx + x / 2) * dt;
  b.y += (b.vy + y / 2) * dt;
  b.z += (b.vz + z / 2) * dt;
  b.vx += x;
  b.vy += y;
  b.vz += z;
  b.wx *= f;
  b.wy *= f;
  b.wz *= f;
}
export class Physics {
  constructor(place, cf = {}) {
    this.skins = cf.skins || {};
    this.patches = cf.patches || {};
    this.surf = place.surf;
    this.cols = [];
    this.at = new Float64Array(4096);
    /* x, y, z and reach of every shape, side by side, to skip far ones fast */ this.movers = [];
    this.clocks = []; // of things that wait for people: sim/waits.js. The simulation runs them and keeps their state
    this.grid = new Map();
    this.fine = new Map();
    this.cell = 3;
    this.seaY = place.seaY ?? -11.9;
    for (const c of place.col) this.add(c);
    for (const c of place.more || []) this.add(c); /* small solid details: a ball hits them, but nobody aims at them */
    this.hit = { d: 0, nx: 0, ny: 0, nz: 0, s: null, m: null, p: null };
    this.con = { d: 0, nx: 0, ny: 0, nz: 0, s: null, m: null, p: null, soft: false }; // what a swept ball touched
    this.sup = new Float64Array(9); // directions a resting ball is held up from, during one step
    this.flat = false; // the last _d was measured to the middle of a flat face, not to an edge or a curve
    this.surf = { ...place.surf };
    offer(this.surf);
    this.holds = place.holds ? new Holds(place.holds) : null; // where hands can hold on
    hangPictures(this, place);
    size(this, place);
  }
  /** one collider from the town file -> the simple shapes it is made of. p: which part of its surface it is, if any */
  static split(c) {
    const l = Physics.cut(c);
    for (const k of l) {
      k.p = c.p || null;
      if (c.loose) (k.loose = c.loose), (k.whole = c); // leaves, cloth: see loose.js
    }
    return l;
  }
  /** a mesh is a skin of triangles */
  static cut(c) {
    if (c.t === 'cup') {
      // a bin is a ring and a floor. Two shapes, so a ball in the corner can lean on both
      const [x, y, z] = c.c,
        f = { t: 'cyl', s: c.s, c: [x, y - c.h + 0.01, z], r: c.r, h: 0.01 };
      return [Physics.make(c), { ...Physics.make(f), soft: true }];
    }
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
    const ee = e[0] * e[0] + e[1] * e[1] + e[2] * e[2],
      ff = f[0] * f[0] + f[1] * f[1] + f[2] * f[2],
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
      R: Math.max(...[a, b, c].map((p) => hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]))),
    };
  }
  static make(c) {
    if (c.t === 'rod') {
      /* a round bar between any two points, flat ends */ const d = [0, 1, 2].map((i) => (c.b[i] - c.a[i]) / 2),
        l = hypot(...d) || 1e-6,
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
        R: hypot(l, c.r),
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
      k.R = hypot(...c.h);
    } else {
      k.rad = c.r;
      k.hy = c.h;
      k.R = hypot(c.r, c.h);
      if (c.t === 'cup') k.wall = c.wall || 0.012;
    }
    return k;
  }
  add(c) {
    const l = Physics.split(c);
    /* airy: drawn detail that only balls touch. People and cameras keep to the plain shapes (rip/bounce/whole.js) */
    for (const k of l) (k.airy = !!c.airy), this.put(k);
    return l[0];
  }
  put(k) {
    /* thin: wires, bars and rails. The camera looks straight past them */ k.thin =
      k.t === 'rod' || k.t === 'cyl'
        ? k.rad < 0.06
        : k.t === 'box'
          ? [k.hx, k.hy, k.hz].sort((a, b) => a - b)[1] < 0.06
          : false;
    k.airy ||= AIRY.has(k.s);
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
    m.R = Math.max(...m.parts.map((k) => hypot(k.x, k.y, k.z) + k.R)) + 0.6;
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
      flat = false,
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
      flat = (ax > 0 ? 1 : 0) + (ay > 0 ? 1 : 0) + (az > 0 ? 1 : 0) < 2;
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
      const l = hypot(x, y, z) || 1e-6;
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
      flat = !(u < 0 || v < 0 || u + v > 1);
      if (!flat) {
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
      const l = hypot(x, z) || 1e-6,
        ux = x / l,
        uz = z / l;
      if (k.t === 'cup') {
        // open-topped bin: only the wall. Its floor is a shape of its own, see cut()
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
          d = hypot(a, b);
          nx = (ux * s * a) / d;
          ny = (Math.sign(y) * b) / d;
          nz = (uz * s * a) / d;
        }
      } else {
        const ar = l - k.rad,
          ay = Math.abs(y) - k.hy,
          sy = Math.sign(y) || 1;
        flat = ar <= 0 && ay > ar;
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
          d = hypot(a, b);
          nx = (ux * a) / d;
          ny = (sy * b) / d;
          nz = (uz * a) / d;
        }
      }
    }
    this.nx = nx;
    this.ny = ny;
    this.nz = nz;
    this.flat = flat;
    return d;
  }
  /** nearest surface to a point at time t, ignoring surfaces in `skip` */
  near(px, py, pz, t = 0, skip = null, close = false) {
    /* close: only what is within NEAR counts, which is much faster */
    const h = this.hit,
      g = close ? 1 : this.cell;
    h.d = close ? NEAR : 1e9;
    /* nothing found must not look like whatever was found last time */ h.nx = h.nz = 0;
    h.ny = 1;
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
        if (k.fades && skip === 'sight') continue;
        if (k.airy && (skip === 'feet' || skip === 'view')) continue;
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
      if (
        skip &&
        (skip === m.id || ((skip === 'crew' || skip === 'view' || skip === 'sight' || skip === 'feet') && m.crew))
      )
        continue;
      const p = m.pose(t);
      if (!p) continue;
      const dx = px - p.x,
        dy = py - p.y,
        dz = pz - p.z;
      if (dx * dx + dy * dy + dz * dz > sq(m.R + Math.min(h.d, 1.5))) continue;
      const c = cos(p.yaw),
        s = sin(p.yaw),
        lx = dx * c - dz * s,
        lz = dx * s + dz * c;
      for (const k of m.parts) {
        const w = k.R + h.d;
        if (sq(lx - k.x) + sq(dy - k.y) + sq(lz - k.z) > w * w) continue;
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
  /** is the edge being touched only a seam in a surface that carries on? (x, y, z): the ball. The edge is from the last _d of shape n */
  seam(l, n, x, y, z, d) {
    const ex = this.nx,
      ey = this.ny,
      ez = this.nz,
      A = this.at;
    let yes = false;
    for (let i = 0; i < l.length && !yes; i++) {
      const m = l[i],
        o = m * 4;
      if (m === n) continue;
      const dx = x - A[o],
        dy = y - A[o + 1],
        dz = z - A[o + 2],
        w = A[o + 3] + d + 0.02;
      if (dx * dx + dy * dy + dz * dz > w * w) continue;
      const q = this._d(this.cols[m], x, y, z);
      if (!this.flat || q > d + 0.02) continue;
      const same = this.nx * ex + this.ny * ey + this.nz * ez;
      yes = same > 0.3 && Math.abs(q - d * same) <= LIP;
    }
    this.nx = ex;
    this.ny = ey;
    this.nz = ez;
    return yes;
  }
  /**
   * How far along (dx, dy, dz) a ball of radius r gets before it touches shape k, as a share from 0 to `max`, or 2 if it does not.
   * All shapes but bins bulge outwards, so the plane at the nearest point can be used to jump almost straight to the answer.
   * l and n: the list the shape came from and its number, to look for seams
   */
  cast(k, x, y, z, dx, dy, dz, r, max, l, n) {
    const bin = k.t === 'cup',
      len = bin || l ? hypot(dx, dy, dz) + 1e-12 : 1;
    let s = 0;
    for (let i = 0; i < 100; i++) {
      const px = x + dx * s,
        py = y + dy * s,
        pz = z + dz * s,
        d = this._d(k, px, py, pz),
        gap = d - r,
        c = -(dx * this.nx + dy * this.ny + dz * this.nz);
      if (bin) {
        if (gap < SKIN && c > 1e-7) {
          this.gd = d;
          return s;
        }
        s += Math.max(gap, 0.004) / len;
      } else {
        if (c <= 1e-7) return 2; // passing by, or already leaving
        if (gap < SKIN) {
          if (!l || this.flat || !this.seam(l, n, px, py, pz, d)) {
            this.gd = d;
            return s;
          }
          s += 0.004 / len; // slide over it: the face beside it will answer
        } else s += gap / c;
      }
      if (s >= max) return 2;
    }
    return 2;
  }
  /** the first thing on the way. Returns the share of the way it gets, or 2. What it touched is in this.con */
  sweep(b, dx, dy, dz, dt, t) {
    const C = this.con,
      { x, y, z, r } = b,
      far = hypot(dx, dy, dz) / 2 + r + 1e-3,
      mx = x + dx / 2,
      my = y + dy / 2,
      mz = z + dz / 2,
      l = this.fine.get((Math.floor(x) * 4096 + Math.floor(z) + 2048) * 1024 + Math.floor(y) + 512),
      A = this.at;
    let best = 1;
    C.s = null;
    if (l)
      for (let i = 0; i < l.length; i++) {
        const n = l[i],
          o = n * 4,
          ax = mx - A[o],
          ay = my - A[o + 1],
          az = mz - A[o + 2],
          w = A[o + 3] + far;
        if (ax * ax + ay * ay + az * az > w * w) continue;
        const k = this.cols[n],
          s = this.cast(k, x, y, z, dx, dy, dz, r, best, l, n);
        if (s > best || (s === best && C.s !== null)) continue;
        best = s;
        C.d = this.gd;
        C.nx = this.nx;
        C.ny = this.ny;
        C.nz = this.nz;
        C.s = k.s;
        C.p = k.p;
        C.soft = !!k.soft;
        C.m = null;
      }
    for (const m of this.movers) {
      if (b.skip && b.skip === m.id) continue;
      const p = m.pose(t);
      if (!p) continue;
      const X = x - p.x,
        Y = y - p.y,
        Z = z - p.z,
        ex = dx - (p.vx || 0) * dt,
        ey = dy - (p.vy || 0) * dt,
        ez = dz - (p.vz || 0) * dt,
        w = m.R + r + hypot(ex, ey, ez);
      if (X * X + Y * Y + Z * Z > w * w) continue;
      const c = cos(p.yaw),
        s = sin(p.yaw),
        lx = X * c - Z * s,
        lz = X * s + Z * c,
        ux = ex * c - ez * s,
        uz = ex * s + ez * c;
      for (const k of m.parts) {
        const q = this.cast(k, lx, Y, lz, ux, ey, uz, r, best, null, 0);
        if (q > best || (q === best && C.s !== null)) continue;
        best = q;
        C.d = this.gd;
        C.nx = this.nx * c + this.nz * s;
        C.ny = this.ny;
        C.nz = -this.nx * s + this.nz * c;
        C.s = k.s;
        C.p = k.p;
        C.soft = !!k.soft;
        C.m = p;
      }
    }
    return C.s === null ? 2 : best;
  }
  /**
   * Advance a ball by dt. b: {x,y,z,vx,vy,vz,wx,wy,wz,r,e,ex,t,skip, and maybe grav drag curve lop n}. Calls onHit(event) for each bounce.
   * The path between bounces is the true curve and every bounce happens at its own moment, so the answer does not depend on where in
   * a step the ball happened to land. That is what makes the same throw give the same shot.
   */
  step(b, dt, onHit) {
    const end = b.t + dt,
      S = this.sup,
      { x, y, z } = b,
      lay = b.vx === 0 && b.vy === 0 && b.vz === 0;
    let left = dt,
      held = 0,
      rub = 0,
      flat = 0;
    for (let n = 0; n < 14 && left > 1e-7; n++) {
      pull(b);
      /* a floor that is on its way somewhere pulls at the ball: see transit/onboard.js */
      const f0 = this.push?.(b);
      if (f0) {
        P.x += f0[0];
        P.z += f0[1];
      }
      let ax = P.x,
        ay = P.y,
        az = P.z;
      for (let q = held > 1 ? 4 : 1; q-- && held; )
        for (let i = 0; i < held; i++) {
          const o = i * 3,
            w = ax * S[o] + ay * S[o + 1] + az * S[o + 2];
          if (w < 0) {
            ax -= w * S[o];
            ay -= w * S[o + 1];
            az -= w * S[o + 2];
          }
        }
      let h = left;
      const far = (hypot(b.vx, b.vy, b.vz) + hypot(ax, ay, az) * h) * h;
      if (far > STRIDE) h *= STRIDE / far;
      const dx = (b.vx + (ax * h) / 2) * h,
        dy = (b.vy + (ay * h) / 2) * h,
        dz = (b.vz + (az * h) / 2) * h,
        f = this.sweep(b, dx, dy, dz, h, end - left),
        g = f > 1 ? 1 : f;
      b.x += dx * g;
      b.y += dy * g;
      b.z += dz * g;
      b.vx += ax * h * g;
      b.vy += ay * h * g;
      b.vz += az * h * g;
      left -= h * g;
      if (f > 1) continue;
      b.t = end - left;
      const C = this.con,
        load = -(P.x * C.nx + P.y * C.ny + P.z * C.nz) * left;
      if (this.bounce(b, C, load > 0 ? load : 0, onHit)) {
        // it stays on this surface: for the rest of the step the surface carries it
        if (held < 3) {
          S[held * 3] = C.nx;
          S[held * 3 + 1] = C.ny;
          S[held++ * 3 + 2] = C.nz;
        }
        if (C.ny > 0.35) {
          rub = Math.max(rub, this.skin(C.s, b.x, b.y, b.z, C.ny, C.p).roll ?? 1);
          flat = Math.max(flat, C.m ? 0 : C.ny);
        }
      } else
        for (let i = 0; i < held; i++) if (b.vx * S[i * 3] + b.vy * S[i * 3 + 1] + b.vz * S[i * 3 + 2] > 0.02) held = 0; // knocked off it
    }
    b.t = end;
    if (rub) {
      // rolling. It slows down steadily and then stops for good, instead of creeping for ever
      const v = hypot(b.vx, b.vy, b.vz),
        k = v > 0 ? Math.max(0, 1 - (T.ball.roll * rub * dt) / v) : 0,
        q = flat > 0.994 && v < 0.06 ? 0 : k;
      b.vx *= q;
      b.vy *= q;
      b.vz *= q;
      b.wx *= q;
      b.wy *= q;
      b.wz *= q;
      if (q === 0 && lay && flat) {
        // it lay still and friction is stronger than the slope: it does not creep either
        b.x = x;
        b.y = y;
        b.z = z;
      }
    } else {
      const q = 1 - T.ball.spinFade * (1 - (b.bite || 0)) * dt;
      b.wx *= q;
      b.wy *= q;
      b.wz *= q;
    }
    if (b.y < this.seaY) b.wet = true;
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
  /** the ball has just touched h. load: how hard it leans on it besides. Returns true if it stays there rather than leaving */
  bounce(b, h, load, onHit) {
    const B = T.ball,
      { nx, ny, nz, m } = h,
      mt = this.skin(h.s, b.x, b.y, b.z, ny, h.p),
      mvx = m?.vx || 0,
      mvy = m?.vy || 0,
      mvz = m?.vz || 0,
      pen = b.r - h.d;
    if (pen > 0) {
      b.x += nx * pen;
      b.y += ny * pen;
      b.z += nz * pen;
    }
    const ix = b.vx,
      iy = b.vy,
      iz = b.vz,
      rx = ix - mvx,
      ry = iy - mvy,
      rz = iz - mvz,
      vn = rx * nx + ry * ny + rz * nz;
    if (vn > 1e-9 || (vn >= 0 && load <= 0)) return false; // already leaving. Exactly 0 is lying on it
    // a slow, settling ball calms down smoothly instead of ticking for ever
    let w = (-vn - B.calmLo) / Math.max(0.01, B.calmHi - B.calmLo);
    w = w < 0 ? 0 : w > 1 ? 1 : w * w * (3 - 2 * w);
    let e = Math.min(0.985, b.e * mt.e * (1 - B.hard * Math.min(-vn, 30))) * w * (h.soft ? B.bin : 1);
    const stays = e * -vn < 0.05;
    if (stays) e = 0;
    // speed of the skin of the ball where it touches: v_t + w x (-r n)
    const cx = -b.r * nx,
      cy = -b.r * ny,
      cz = -b.r * nz,
      sx = rx - vn * nx + b.wy * cz - b.wz * cy,
      sy = ry - vn * ny + b.wz * cx - b.wx * cz,
      sz = rz - vn * nz + b.wx * cy - b.wy * cx,
      s = hypot(sx, sy, sz),
      lim = mt.mu * ((1 + e) * -vn + load);
    let j = ((1 + b.ex * w) * s * 2) / 7;
    if (j > lim) j = lim;
    const q = s > 1e-6 ? -j / s : 0,
      jx = sx * q,
      jy = sy * q,
      jz = sz * q;
    let tx = rx - vn * nx + jx,
      ty = ry - vn * ny + jy,
      tz = rz - vn * nz + jz; // how it leaves, along the surface
    const calm = b.calm || 0,
      bite = b.bite || 0;
    if (!stays) {
      if (mt.scrub) {
        const k = 1 - mt.scrub * (1 - calm) * w;
        tx *= k;
        ty *= k;
        tz *= k;
      }
      const lean = hypot(nx, nz);
      if (mt.comb && lean > 0.02) {
        // ridges. (ux, uz): level, along the surface. On something nearly flat there is no up and down, so the effect fades out
        const ux = nz / lean,
          uz = -nx / lean,
          a = tx * ux + tz * uz,
          k = mt.combed * (1 - calm) * w * Math.min(1, lean / 0.2);
        if (mt.comb === 'down') {
          tx -= a * k * ux;
          tz -= a * k * uz;
        } else {
          tx = a * ux + (tx - a * ux) * (1 - k);
          ty *= 1 - k;
          tz = a * uz + (tz - a * uz) * (1 - k);
        }
      }
      if (b.lop) {
        // the heavy side kicks: right, then left, then right. Always the same way round, so it can be learned
        const k = b.lop * B.lop * w * ((b.n || 0) % 2 ? -1 : 1),
          l = 1 / Math.sqrt(1 + k * k),
          kx = ny * tz - nz * ty,
          ky = nz * tx - nx * tz,
          kz = nx * ty - ny * tx;
        tx = (tx + kx * k) * l;
        ty = (ty + ky * k) * l;
        tz = (tz + kz * k) * l;
      }
    }
    b.vx = mvx + tx - e * vn * nx;
    b.vy = mvy + ty - e * vn * ny;
    b.vz = mvz + tz - e * vn * nz;
    const f = 1 / (0.4 * b.r * b.r);
    b.wx += (cy * jz - cz * jy) * f;
    b.wy += (cz * jx - cx * jz) * f;
    b.wz += (cx * jy - cy * jx) * f;
    const smax = B.spinMax * (1 + bite * 0.5),
      o = hypot(b.wx, b.wy, b.wz) * b.r;
    if (o > smax) {
      const k = smax / o;
      b.wx *= k;
      b.wy *= k;
      b.wz *= k;
    }
    // deep snow swallows most of every movement
    if (mt.stick) {
      const k = 1 - mt.stick * (1 - calm * 0.5);
      for (const q of ['vx', 'vy', 'vz', 'wx', 'wy', 'wz']) b[q] *= k;
    }
    if (onHit && !stays) {
      const x = b.x - nx * b.r,
        y = b.y - ny * b.r,
        z = b.z - nz * b.r;
      onHit({
        s: h.s,
        p: this.part(h.s, h.p, x, y, z),
        n: [nx, ny, nz],
        v: -vn, // how hard it hit
        i: [ix, iy, iz], // how it came in
        x,
        y,
        z,
        t: b.t,
        tone: mt.tone,
        m,
        skin: mt,
      });
    }
    return stays;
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
  r: BALL_R,
  e: 0.88,
  ex: 0.6,
  t: 0,
  ...o,
});
/** one tick of the game. The ball's path is exact however long the step is, so this is all it needs */
export const DT = 1 / 60;
