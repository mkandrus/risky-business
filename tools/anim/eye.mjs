// What the player sees of a throw: the game's own camera (camrig.js) behind the person, and where ball and hand are in its picture,
// against the outline of the head. For clear.test.mjs and for looking at poses.
import { Rig } from '../../game/js/camrig.js';
import { INDEX } from '../../game/js/anim/skeleton.js';
import { qrot } from '../../game/js/anim/math.js';
import { T } from '../../game/js/tuning.js';
const { hypot, sin, cos, max, min, abs, round, PI } = Math;
const H = INDEX.head,
  BAND = 0.012; // the outline is kept in bands this high, metres
export class Eye {
  /** P: from person() in clear.mjs. shoulder: the one the player chose to look over, 1 right, -1 left */
  constructor(P, s, shoulder = 1) {
    Object.assign(this, { P, s, shoulder });
    this.rig = new Rig(...['view', 'sight'].map((m) => (x, y, z) => s.phys.near(x, y, z, s.phys.now, m, true)));
    this.was = null;
    // the surface of the head, hair and all, from the middle of it: one point for each field of the table
    this.skin = [];
    for (let i = 0; i < P.head.n; i++)
      for (let j = 0; j < P.head.m; j += 2) {
        const a = ((i + 0.5) / P.head.n) * PI,
          b = ((j + 0.5) / P.head.m - 0.5) * 2 * PI,
          d = P.head.v[i * P.head.m + j];
        this.skin.push([sin(a) * sin(b) * d + P.mid[0], cos(a) * d + P.mid[1], sin(a) * cos(b) * d + P.mid[2]]);
      }
  }
  /** a place on the body, or of the ball the animator holds, in the world, metres */
  out(v) {
    const { s } = this,
      size = this.P.size,
      w = s.an.toWorld([0, 0, 0], v);
    return [w[0] * size * s.an.fit.m, w[1] * size, w[2] * size];
  }
  /** once a tick. Gives back, in cm at the distance of the head: side, cover, step (see below), or null when nobody is throwing */
  tick(dt = 1 / 60) {
    const { s, P } = this,
      p = s.view.p,
      an = s.an,
      r = an.rig,
      arm = an.fit.m; // 1 right-handed, -1 left
    const c = this.rig.update(dt, {
      x: s.view.x,
      y: s.view.y,
      z: s.view.z,
      vx: p.vx,
      vy: p.vy,
      vz: p.vz,
      yaw: s.yaw,
      pitch: 0,
      aim: !!p.wind,
      power: p.power || 0,
      speed: hypot(p.vx, p.vz),
      run: T.move.run,
      sprint: T.move.sprint,
      air: false,
      hand: this.shoulder,
      arm,
      low: p.low || 0,
      tall: P.tall,
    });
    const q = an.act,
      on = q?.kind === 'throw' || q?.kind === 'wind',
      sy = sin(c.yaw),
      cy = cos(c.yaw),
      // in the picture, as metres one metre away: to the right, up, and how far off
      see = (v) => {
        const x = v[0] - c.x,
          z = v[2] - c.z,
          f = x * sy + z * cy;
        return [(z * sy - x * cy) / f, (v[1] - c.y) / f, f];
      },
      bone = (v) => this.out([0, 1, 2].map((i) => qrot([0, 0, 0], r.wq[H], v)[i] + r.wp[H][i])),
      mid = see(bone(P.mid)),
      hand = r.arms[1],
      W = (i) => this.out([...r.wp[i]]),
      grip = W(hand.c),
      head = bone(P.mid);
    // how far the hand has moved since the last tick, as seen from the head
    const at = grip.map((v, i) => v - head[i]),
      step = this.was && on ? hypot(...at.map((v, i) => v - this.was[i])) * 100 : 0;
    this.was = at;
    if (!on || (q.back && q.kind === 'wind')) return null; // turned round to the camera, and meant to be
    const lo = new Map();
    let chin = 9;
    // where the three directions of the head go in the picture: then each point is a few sums
    const o = bone([0, 0, 0]),
      [X, Y, Z] = [0, 1, 2].map((i) => bone([0, 1, 2].map((k) => +(k === i))).map((v, k) => v - o[k])),
      row = (x, y, z) =>
        [X, Y, Z]
          .map((v) => v[0] * x + v[1] * y + v[2] * z)
          .concat((o[0] - c.x) * x + (o[1] - c.y) * y + (o[2] - c.z) * z),
      A = row(-cy, 0, sy),
      B = row(0, 1, 0),
      F = row(sy, 0, cy);
    for (const [a, b, d] of this.skin) {
      const f = mid[2] / (F[0] * a + F[1] * b + F[2] * d + F[3]),
        k = round(((B[0] * a + B[1] * b + B[2] * d + B[3]) * f) / BAND),
        x = ((A[0] * a + A[1] * b + A[2] * d + A[3]) * f - mid[0] * mid[2]) * arm;
      if (k < chin) chin = k;
      const was = lo.get(k);
      if (was === undefined || x > was) lo.set(k, x); // the edge of the head on the side of the throwing hand
    }
    const things = [],
      fing = hand.fingers;
    const [f, e] = [W(fing[2]), W(fing[3])];
    for (const u of [0.3, 0.65, 1]) things.push(['hand', grip.map((v, i) => v + (f[i] - v) * u), 0.012]);
    things.push(['hand', f.map((v, i) => v + (e[i] - v) * 2), 0.01]);
    const before = q.kind === 'wind' || q.t < 1e-6;
    if (s.ctx.hold || before) things.push(['ball', this.out(an.toBody([0, 0, 0], ...an.ball)), s.b.r]);
    let side = 99,
      cover = 0,
      what = '';
    for (const [n, v, rad] of things) {
      const e = see(v),
        x = (e[0] - mid[0]) * mid[2] * arm,
        R = (rad * mid[2]) / e[2],
        y = e[1] * mid[2];
      if (y + R < chin * BAND) continue; // lower than the chin: an arm swinging past the belly
      side = min(side, x * 100);
      // how far it lies over (or behind) the outline, at each height it covers
      for (let k = round((y - R) / BAND); k <= round((y + R) / BAND); k++) {
        const edge = lo.get(k),
          h = k * BAND - y;
        if (edge === undefined || abs(h) > R) continue;
        const c = (edge - (x - Math.sqrt(R * R - h * h))) * 100;
        if (c > cover) (cover = c), (what = n);
      }
    }
    return { side, cover, what, step, t: q.kind === 'wind' ? -9 : q.t, kind: q.kind, edge: max(...lo.values()) * 100 };
  }
}
