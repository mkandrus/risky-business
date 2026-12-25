// The ground of the six arenas. What you see is what it rolls on: the simulation, the drawing, the effects and the computer players all ask here.
// Pure: no state, no garbage, the same bits on every computer. Only sim/dmath.js, and nothing slower than a square root while a battle runs.
//
//   const S = shapeOf('hill')         always the same object for the same id. Metres, the middle at 0,0, y up. Every arena is R wide
//   S.y(x, z)                         height of the ground, -0.9 past the edge
//   S.slope(x, z, out) -> out         out.gx out.gz: rise per metre along x and along z. Uphill is that way
//   S.wall(x, z)                      0 on the floor .. 1 on the top edge
//   S.open(x, z)                      how open the way out is in this direction: 1 nothing but a lip, 0 a high wall
//   S.edge(x, z)                      how near to going out here, 0..1. wall times open: low on a high wall, high in a gap
//   S.out(x, z)                       0 inside, else metres past the edge
//   S.boost                           null, or (x, z) -> m/s² that whoever runs round here gets, along the way it already goes round
//   S.push(x, z, vx, vz, out) -> out  the same as an acceleration: out.ax out.az. Zero where there is no boost
//   S.spots[seat]                     { x, z, dx, dz }: the rip lands at x + aimX * dx, z + aimZ * dz
//   S.gaps                            [{ x, z }] unit vectors to the gaps, or empty
//   S.lows                            [{ x, z }] where a tired one comes to rest. A ring valley: four points of it
//   S.foot S.top S.n                  radius where the wall begins, height of the top edge, its number in ARENAS
import { ARENAS, BOWL } from '../words.js';
import { sqrt, max, clamp, cos, sin, PI } from '../../sim/dmath.js';
export const R = BOWL.r;
/**
 * One row for each arena.
 *   foot, deep   the floor is a dish out to foot (a share of R), and this high there
 *   lip          the wall rises this much more from there to the edge, steeper and steeper
 *   open         how open the way out is over that wall, 1 as over the plain one. The simulation holds and cracks by it
 *   hill         { h, w }: a round hump in the middle, h high, gone at w
 *   saddle       { h, w }: a ridge across the middle (z = 0) that parts the floor in two. h high, gone at w either side
 *   gaps         { lip, from, to, side }: three gaps, the lip only this high in them. They begin `from` degrees off their middle and are fully open
 *                at `to`. One lies at x, the other two `side` degrees round from it: well off the line between the two players
 *   track        { r, w, h }: a low ridge at r that makes a groove between itself and the wall
 *                { by, wide, most, top }: boost of so many m/s² round r = by, wide either way, none at the speed top any more
 *                { turn, from, to }: at two places (-z and z) the ridge ends and the outer side of the groove comes in, turn high
 *   spot         [z, dx, dz] as shares of R: where the rip lands
 */
export const SHAPES = {
  round: { foot: 0.84, deep: BOWL.deep, lip: BOWL.lip, open: 1, spot: [0.48, 0.33, 0.27] },
  deep: { foot: 0.7, deep: 0.14, lip: 0.23, open: 0.3, spot: [0.34, 0.22, 0.15] },
  hill: { foot: 0.84, deep: 0.15, lip: 0.2, open: 0.8, hill: { h: 0.18, w: 0.8 }, spot: [0.52, 0.33, 0.2] },
  gaps: {
    foot: 0.86,
    deep: 0.14,
    lip: 0.2,
    open: 0.45,
    gaps: { lip: 0.06, from: 33, to: 24, side: 132 },
    spot: [0.46, 0.3, 0.25],
  },
  track: {
    foot: 0.82,
    deep: 0.13,
    lip: 0.17,
    open: 0.7,
    track: { r: 0.7, w: 0.14, h: 0.04, by: 0.86, wide: 0.14, most: 14, top: 7.5, turn: 0.08, from: 0.66, to: 0.92 },
    spot: [0.45, 0.33, 0.25],
  },
  twin: { foot: 0.84, deep: 0.17, lip: 0.19, open: 0.6, saddle: { h: 0.17, w: 0.6 }, spot: [0.42, 0.3, 0.2] },
};
const still = (x, z, vx, vz, out) => ((out.ax = out.az = 0), out);
/** one shape from its numbers. For tests and for trying things out; everybody else: shapeOf */
export function build(id, C) {
  const F = C.foot * R,
    A = C.deep / (F * F),
    S0 = 2 * A * F, // slope at the foot of the wall
    W = R - F,
    K0 = (C.lip - S0 * W) / (W * W),
    KG = C.gaps ? (C.gaps.lip - S0 * W) / (W * W) : K0,
    H = C.hill,
    D = C.saddle,
    G = C.gaps,
    Q = C.track,
    FF = F * F;
  // the ways to the gaps, and how much of a gap there is in this direction, 0..1. They never touch each other
  const ways = G ? [0, G.side, -G.side].map((a) => ({ x: cos((a * PI) / 180), z: sin((a * PI) / 180) })) : [], // prettier-ignore
    G0 = G ? cos((G.from * PI) / 180) : 0,
    GW = G ? cos((G.to * PI) / 180) - G0 : 1;
  const gap = (x, z, d) => {
    for (let i = 0; i < ways.length; i++) {
      const t = ((x * ways[i].x + z * ways[i].z) / d - G0) / GW;
      if (t >= 1) return 1;
      if (t > 0) return t * t * (3 - 2 * t);
    }
    return 0;
  };
  // the same for the two places where the track turns in, at -z and z
  const turn = (x, z, dd) => {
    const t = clamp(((z * z - x * x) / dd - Q.from) / (Q.to - Q.from));
    return t * t * (3 - 2 * t);
  };
  const IN = F - 0.12; // the turn rises from here to the edge
  function y(x, z) {
    const dd = x * x + z * z,
      d = sqrt(dd);
    if (d > R) return -0.9;
    let h;
    if (d <= F) h = A * d * d;
    else {
      const k = G ? K0 + (KG - K0) * gap(x, z, d) : K0;
      h = C.deep + (d - F) * (S0 + k * (d - F));
    }
    if (H && d < H.w) {
      const t = 1 - dd / (H.w * H.w);
      h += H.h * t * t * t;
    }
    if (D && d < F && z < D.w && z > -D.w) {
      const t = 1 - (z * z) / (D.w * D.w),
        k = 1 - dd / FF;
      h += D.h * t * t * t * k * k;
    }
    if (Q && d > 0.3) {
      const e = turn(x, z, dd),
        u = (d - Q.r) / Q.w;
      if (u < 1 && u > -1) {
        const t = 1 - u * u;
        h += Q.h * (1 - e) * t * t * t;
      }
      if (e > 0 && d > IN) {
        const t = (d - IN) / (R - IN);
        h += Q.turn * e * t * t * (3 - 2 * t);
      }
    }
    return h;
  }
  function slope(x, z, out) {
    const dd = x * x + z * z,
      d0 = sqrt(dd),
      ux = d0 > 1e-6 ? x / d0 : 1,
      uz = d0 > 1e-6 ? z / d0 : 0,
      d = d0 > R ? R : d0;
    let s; // along the radius
    let a = 0; // and across it, per metre
    if (d <= F) s = 2 * A * d;
    else {
      let k = K0;
      if (G) {
        k += (KG - K0) * gap(x, z, d0);
        for (let i = 0; i < ways.length; i++) {
          const w = ways[i],
            t = (ux * w.x + uz * w.z - G0) / GW,
            u = d - F;
          if (t > 0 && t < 1) a += (((6 * t * (1 - t) * (ux * w.z - uz * w.x)) / GW) * (KG - K0) * u * u) / d;
        }
      }
      s = S0 + 2 * k * (d - F);
    }
    if (H && d < H.w) {
      const w = 1 / (H.w * H.w),
        t = 1 - d * d * w;
      s -= 6 * H.h * t * t * d * w;
    }
    if (Q && d > 0.3) {
      const c = (z * z - x * x) / dd,
        q = clamp((c - Q.from) / (Q.to - Q.from)),
        e = q * q * (3 - 2 * q),
        de = q > 0 && q < 1 ? ((6 * q * (1 - q)) / (Q.to - Q.from)) * 4 * ux * uz : 0,
        u = (d - Q.r) / Q.w;
      if (u < 1 && u > -1) {
        const t = 1 - u * u;
        s -= (6 * Q.h * (1 - e) * t * t * u) / Q.w;
        a -= (Q.h * t * t * t * de) / d;
      }
      if (d > IN && (e > 0 || de)) {
        const t = (d - IN) / (R - IN);
        s += (Q.turn * e * 6 * t * (1 - t)) / (R - IN);
        a += (Q.turn * t * t * (3 - 2 * t) * de) / d;
      }
    }
    out.gx = ux * s - uz * a;
    out.gz = uz * s + ux * a;
    if (D && d < F && z < D.w && z > -D.w) {
      const w = 1 / (D.w * D.w),
        t = 1 - z * z * w,
        k = 1 - dd / FF,
        side = (-4 * D.h * t * t * t * k) / FF; // from the ridge getting lower towards the wall
      out.gx += side * x;
      out.gz += side * z - 6 * D.h * t * t * k * k * z * w;
    }
    return out;
  }
  const wall = (x, z) => {
      const d = sqrt(x * x + z * z);
      return d <= F ? 0 : d >= R ? 1 : (d - F) / W;
    },
    shut = C.open,
    open = G
      ? (x, z) => {
          const d = sqrt(x * x + z * z);
          return d > 1e-6 ? shut + (1 - shut) * gap(x, z, d) : shut;
        }
      : () => shut,
    edge = (x, z) => wall(x, z) * open(x, z),
    out = (x, z) => {
      const d = sqrt(x * x + z * z);
      return d > R ? d - R : 0;
    };
  let boost = null,
    push = still;
  if (Q) {
    boost = (x, z) => {
      const dd = x * x + z * z,
        u = (sqrt(dd) - Q.by) / Q.wide;
      if (u >= 1 || u <= -1) return 0;
      const t = 1 - u * u;
      return Q.most * t * t * (1 - turn(x, z, dd));
    };
    push = (x, z, vx, vz, o) => {
      const b = boost(x, z);
      if (!b) return still(x, z, vx, vz, o);
      const d = sqrt(x * x + z * z),
        v = (vz * x - vx * z) / d, // how fast it goes round
        q = v < 0 ? -v : v,
        k = (b * clamp(v / 0.8, -1, 1) * max(0, 1 - q / Q.top)) / d;
      o.ax = -z * k;
      o.az = x * k;
      return o;
    };
  }
  const [sz, dx, dz] = C.spot,
    S = {
      id,
      n: ARENAS.indexOf(id),
      R,
      foot: F,
      top: C.deep + C.lip,
      y,
      slope,
      wall,
      open,
      edge,
      out,
      boost,
      push,
      spots: [-1, 1].map((s) => Object.freeze({ x: 0, z: s * sz * R, dx: dx * R, dz: dz * R })),
      gaps: ways,
      lows: [],
    };
  // where it comes to rest: the lowest point along z, worked out once
  if (H || D) {
    let at = 0;
    for (let i = 1; i < 500; i++) if (y(0, (i / 500) * F) < y(0, at)) at = (i / 500) * F;
    S.lows = H ? [{ x: 0, z: at }, { x: at, z: 0 }, { x: 0, z: -at }, { x: -at, z: 0 }] : [{ x: 0, z: -at }, { x: 0, z: at }]; // prettier-ignore
  } else S.lows = [{ x: 0, z: 0 }];
  return Object.freeze(S);
}
const made = {};
for (const id of ARENAS) made[id] = build(id, SHAPES[id]);
/** the shape with this id. Anything it does not know is the plain bowl */
export const shapeOf = (id) => made[id] || made.round;
/** the ground as n * n heights over -R..R, row by row along z, for a texture. Past the edge it goes on as high as the edge is there */
export function heights(id, n = 65, out = new Float32Array(n * n)) {
  const S = shapeOf(id);
  for (let j = 0, k = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = ((2 * i) / (n - 1) - 1) * R,
        z = ((2 * j) / (n - 1) - 1) * R,
        d = sqrt(x * x + z * z),
        q = d > R * 0.9999 ? (R * 0.9999) / d : 1;
      out[k++] = S.y(x * q, z * q);
    }
  return out;
}
