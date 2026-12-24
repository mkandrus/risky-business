// Bodies of other sizes, and people who throw with the left hand.
//
// The animator knows one body: 1.68 m, right-handed. Anybody else is that same body in a world that is bigger, smaller or in a
// mirror: what goes in is measured in their own body lengths (and seen in the mirror), what comes out is put back. So a planted foot
// still stands still and a hand is still exactly on the ball, and a small child at a running pace takes many short quick steps by
// itself. This file only converts numbers; nothing here decides how anybody moves.
import { BONES, INDEX } from './skeleton.js';
const LENGTHS = [
    'x',
    'y',
    'z',
    'vx',
    'vy',
    'vz',
    'gy',
    'fall',
    'mvx',
    'mvz',
    'gv',
    'ax',
    'ay',
    'az',
    'bx',
    'by',
    'bz',
    'cx',
    'cy',
    'cz',
  ],
  ACROSS = ['x', 'vx', 'mvx', 'ax', 'bx', 'cx', 'wx', 'yaw', 'look']; // these change sign in a mirror
const BAG = INDEX.bag, // hangs where it hangs, whichever hand throws
  BAGL = INDEX.bagL;
/** for each bone, the one on the other side */
const OTHER = BONES.map((b, i) => INDEX[b.name.replace(/[LR]$/, (s) => (s === 'L' ? 'R' : 'L'))] ?? i);
export class Fit {
  constructor() {
    this.size = 1; // how much bigger than the body the motions were made for
    this.left = false;
    this.p = {};
    this.b = {};
    this.v = { p: this.p, b: this.b, x: 0, y: 0, z: 0, bx: 0, by: 0, bz: 0 };
    this.at = { x: 0, y: 0, z: 0 };
    this.hit = { d: 0, nx: 0, ny: 0, nz: 0 };
    this.ctx = {};
    this.from = null; // the caller's ctx
    this.ground = (x, y, z) => {
      const S = this.size;
      return this.from.ground(x * S * this.m, y * S, z * S) / S;
    };
    this.near = (x, y, z) => {
      const S = this.size,
        q = this.from.near(x * S * this.m, y * S, z * S),
        o = this.hit;
      o.d = q.d / S;
      o.nx = q.nx * this.m;
      o.ny = q.ny;
      o.nz = q.nz;
      return o;
    };
  }
  /** -1 in the mirror */
  get m() {
    return this.left ? -1 : 1;
  }
  /** nothing to do */
  get plain() {
    return this.size === 1 && !this.left;
  }
  view(v) {
    const k = 1 / this.size,
      m = this.m,
      { p, b, v: o } = this;
    Object.assign(p, v.p);
    for (const n of LENGTHS) if (p[n] !== undefined) p[n] *= k;
    if (m < 0) for (const n of ACROSS) if (p[n] !== undefined) p[n] = -p[n];
    const q = v.b;
    b.mode = q.mode;
    b.vx = q.vx * k * m;
    b.vy = q.vy * k;
    b.vz = q.vz * k;
    b.grav = q.grav * k;
    b.r = q.r * k;
    o.x = v.x * k * m;
    o.y = v.y * k;
    o.z = v.z * k;
    o.bx = v.bx * k * m;
    o.by = v.by * k;
    o.bz = v.bz * k;
    return o;
  }
  context(c) {
    const o = Object.assign(this.ctx, c),
      k = 1 / this.size;
    this.from = c;
    if (c.ground) o.ground = this.ground;
    if (c.near) o.near = this.near;
    if (c.look) {
      this.at.x = c.look.x * k * this.m;
      this.at.y = c.look.y * k;
      this.at.z = c.look.z * k;
      o.look = this.at;
    }
    if (c.spin) o.spin = c.spin * this.m;
    return o;
  }
}
/** the pose in the mirror, onto the bones */
export function writeMirrored(rig, bones) {
  for (let i = 0; i < bones.length; i++) {
    const j = OTHER[i],
      q = rig.lq[j],
      p = rig.lp[j];
    bones[i].quaternion.set(q[0], -q[1], -q[2], q[3]);
    bones[i].position.set(i === BAG || i === BAGL ? p[0] : -p[0], p[1], p[2]);
  }
}
