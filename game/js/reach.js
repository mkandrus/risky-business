// Where can you stand in this town, and what can you get hold of from there? Found out once per town by walking it in the mind, from every
// place people are known to stand. search.js uses it so that a lost ball always ends up somewhere a hand or the bug net can get to.
// No drawing in here.
const Q = 0.4 /* metres between two footsteps */,
  UP = 1.15 /* a jump or a vault */,
  DOWN = 4; /* a drop you would take */
export const HAND = 0.85,
  NET = 2.7; /* how far the net reaches, along the ground */
const key = (i, j) => (i + 2048) * 4096 + j + 2048;
export class Reach {
  constructor(phys, cf, seeds) {
    Object.assign(this, { phys, cf, cells: [], at: new Map(), done: false });
    this.open = [];
    for (const [x, z, y = 0] of seeds) this.step(x, z, y + 0.4);
  }
  ground(x, y, z) {
    return this.phys.ground(x, y, z, 0, 'crew');
  }
  /** can somebody be here, coming from height y? Adds it if so */
  step(x, z, y) {
    const i = Math.round(x / Q),
      j = Math.round(z / Q),
      k = key(i, j),
      had = this.at.get(k);
    x = i * Q;
    z = j * Q;
    const g = this.ground(x, y + UP, z);
    if (g > y + UP - 0.05 || g < y - DOWN || g < (this.cf.seaY ?? -99) + 0.3) return;
    if (had?.some((c) => Math.abs(c.y - g) < 0.5)) return;
    const w = { x, y: g, z };
    this.cf.walk?.(w);
    if (Math.hypot(w.x - x, w.z - z) > 0.25) return;
    for (const h of [0.75, 1.35]) if (this.phys.near(x, g + h, z, 0, 'crew').d < 0.16) return;
    const c = { x, y: g, z };
    if (had) had.push(c);
    else this.at.set(k, [c]);
    this.cells.push(c);
    this.open.push(c);
  }
  /** a bit more of the walk. Returns true when all of it is known */
  grow(n = 40) {
    while (n-- > 0 && this.open.length && this.cells.length < 60000) {
      const c = this.open.shift();
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        this.step(c.x + a * Q, c.z + b * Q, c.y);
        /* over a fence: up first, then down on the other side */
        for (const f of [2, 3])
          if (!this.at.has(key(Math.round(c.x / Q) + a * f, Math.round(c.z / Q) + b * f)) && this.over(c, a, b, f))
            this.step(c.x + a * f * Q, c.z + b * f * Q, c.y);
      }
    }
    return (this.done = !this.open.length);
  }
  over(c, a, b, f) {
    const h = c.y + UP + 0.35;
    return this.phys.ray(c.x, h, c.z, a, 0, b, f * Q + 0.1, 0, 0.12, 'crew') >= f * Q;
  }
  finish() {
    while (!this.done) this.grow(500);
    return this;
  }
  /** the nearest place to stand. Going up or down counts for less than going there */
  nearest(p) {
    let best = null,
      bd = 1e9;
    for (const c of this.cells) {
      const d = (c.x - p.x) ** 2 + (c.z - p.z) ** 2 + 0.15 * (c.y - p.y) ** 2;
      if (d < bd) (bd = d), (best = c);
    }
    return best;
  }
  /** somewhere to stand that a ball has a clear way to: not straight down through the awning it lies on */
  wayTo(b) {
    const L = this.cells
      .map((c) => [Math.hypot(c.x - b.x, c.z - b.z), c])
      .filter(([d, c]) => d > 0.7 && d < 9 && c.y < b.y + 1.5)
      .sort((p, q) => p[0] - q[0]);
    for (let i = 0; i < L.length; i += 1 + (i >> 4)) {
      const c = L[i][1];
      if (this.clear(b.x, b.y + 0.3, b.z, { x: c.x, y: c.y + 0.7, z: c.z }, 0.1)) return c;
    }
    return this.nearest(b);
  }
  /** roughly: is there somewhere to stand close by, at about this height? */
  close(p, r = NET) {
    const n = Math.ceil(r / Q),
      i = Math.round(p.x / Q),
      j = Math.round(p.z / Q);
    for (let a = -n; a <= n; a++)
      for (let b = -n; b <= n; b++) {
        if (a * a + b * b > (r / Q) ** 2) continue;
        for (const c of this.at.get(key(i + a, j + b)) || []) if (p.y - c.y > -1.6 && p.y - c.y < 2.5) return true;
      }
    return false;
  }
  clear(ax, ay, az, b, r) {
    const x = b.x - ax,
      y = b.y - ay,
      z = b.z - az,
      l = Math.hypot(x, y, z) || 1e-6;
    return this.phys.ray(ax, ay, az, x / l, y / l, z / l, l, 0, 0, 'crew') > l - r - 0.05;
  }
  /** could a hand get it, standing here? c: { x, y, z } of the feet. b: the ball, with r */
  hand(c, b) {
    const d = Math.hypot(b.x - c.x, b.z - c.z),
      dy = b.y - c.y;
    return d < HAND && Math.abs(dy) < 1.4 && [0.35, 0.9, 1.35].some((h) => this.clear(c.x, c.y + h, c.z, b, b.r));
  }
  /** could the net? Straight at it, from low or high, or over the top of something and down on the other side */
  net(c, b) {
    const d = Math.hypot(b.x - c.x, b.z - c.z),
      dy = b.y - c.y;
    if (d > NET || dy < -1.6 || dy > 2.6) return false;
    if ([0.35, 1, 1.7].some((h) => this.clear(c.x, c.y + h, c.z, b, b.r))) return true;
    const top = Math.min(b.y + 1.5, c.y + 2.4);
    if (
      top < b.y + 0.2 ||
      this.phys.ray(b.x, b.y + b.r + 0.02, b.z, 0, 1, 0, top - b.y, 0, 0, 'crew') < top - b.y - b.r - 0.05
    )
      return false;
    return this.clear(c.x, c.y + 1.95, c.z, { x: b.x, y: top, z: b.z }, 0.05);
  }
  /** 'hand', 'net', or null: nobody could ever get this ball */
  how(b) {
    const n = Math.ceil(NET / Q),
      i = Math.round(b.x / Q),
      j = Math.round(b.z / Q),
      L = [];
    for (let a = -n; a <= n; a++)
      for (let q = -n; q <= n; q++)
        for (const c of this.at.get(key(i + a, j + q)) || []) L.push([Math.hypot(c.x - b.x, c.z - b.z), c]);
    L.sort((p, q) => p[0] - q[0]);
    for (const [d, c] of L)
      if (d > HAND) break;
      else if (this.hand(c, b)) return 'hand';
    /* a hand can also get it from between two footsteps */
    for (let a = 0; a < 6.28; a += 0.52)
      for (const r of [0.3, 0.55, 0.8]) {
        const x = b.x + Math.cos(a) * r,
          z = b.z + Math.sin(a) * r,
          c = (this.at.get(key(Math.round(x / Q), Math.round(z / Q))) || []).find((q) => Math.abs(q.y - b.y) < 1.4);
        if (c && this.phys.near(x, c.y + 0.9, z, 0, 'crew').d > 0.18 && this.hand({ x, y: c.y, z }, b)) return 'hand';
      }
    for (const [, c] of L) if (this.net(c, b)) return 'net';
    return null;
  }
}
/** everywhere people are known to stand in a town */
export const seedsOf = (cf) => [
  ...(cf.start || []).map(([x, z]) => [x, z, 0]),
  ...(cf.homes || []).map(([x, z]) => [x, z, 0]),
  ...(cf.spots || []).map(([x, z, f = 0]) => [x, z, f]),
  ...(cf.posts || []).map(([x, z, f = 0]) => [x, z, f]),
];
/** a push that carries a ball from where it is to about there */
export function hop(b, to, g = 9.81) {
  const d = Math.hypot(to.x - b.x, to.z - b.z),
    T = Math.max(0.55, Math.min(1.5, 0.45 + d * 0.09));
  return { vx: (to.x - b.x) / T, vz: (to.z - b.z) / T, vy: Math.min(9, (to.y + 0.3 - b.y) / T + 0.5 * g * T) };
}
/** Keep a loose ball in the part of town people can get to. Called after a bounce: one that is heading for nowhere bounces back this way
 *  instead. No invisible walls: only real bounces are turned. rest: it has stopped, and nobody could get it, so it has to hop.
 *  k remembers how often. Returns true if the ball was turned, 'stay' if there is nothing more to try */
export function keepIn(R, b, k, rest = false) {
  /* a few tries, then it may come to rest first */
  if (!rest && ((k.turns || 0) >= 6 || R.close(b))) return false;
  const to = R.wayTo(b);
  if (!to) return rest ? 'stay' : false;
  if (rest) {
    k.hops = (k.hops || 0) + 1;
    k.turns = 3;
    /* it keeps getting stuck: put it down where you can stand */
    const by = R.nearest(b);
    if (k.hops > 5) Object.assign(b, { x: by.x, y: by.y + b.r + 0.02, z: by.z, vx: 0, vy: 0, vz: 0 });
    else Object.assign(b, hop(b, to));
    b.wx = b.wy = b.wz = 0;
    return k.hops > 7 ? 'stay' : true;
  }
  k.turns = (k.turns || 0) + 1;
  const x = to.x - b.x,
    z = to.z - b.z,
    d = Math.hypot(x, z) || 1,
    v = Math.max(2.2, Math.min(7, Math.hypot(b.vx, b.vz) * 0.8));
  b.vx = (x / d) * v;
  b.vz = (z / d) * v;
  b.vy = Math.max(b.vy, 2.6);
  return true;
}
