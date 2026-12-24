// Catching each other's balls. Runs inside the simulation (sim.also = share), so it is exact and can be rolled back like the rest.
//
// Empty hands keep the ball: it moves to your place in sim.balls and remembers its owner in b.own. Full hands (or a ball of your own
// still in the air) can only knock it back: it is tossed to its owner. RECALL asks for your own lost ball back.
import { T, define } from '../tuning.js';
import { BALL, BF, BK } from './state.js';
import { BTN } from './input.js';
import { catchDist } from './throw.js';
import { hypot2, clamp } from './dmath.js';
define(
  'share',
  'Catching each other',
  {
    open: [1.15, 0.3, 3, 'Empty hands catch within', 'm'],
    full: [0.8, 0.2, 2, 'Full hands knock back within', 'm'],
    buffer: [0.2, 0, 0.6, 'Early press allowed', 's'],
    arc: [0.45, 0.2, 1.5, 'A ball sent back takes', 's'],
    far: [0.07, 0, 0.3, 'and longer for every metre', 's'],
  },
  { sim: true, note: 'Your own ball is caught by the ordinary catch. This is about the balls of others.' },
);
const flying = (b) => b.mode === BALL.FLY || b.mode === BALL.LOOSE;
/** throw ball b to the chest of p, in an arc that takes about as long as a friendly toss */
export function tossTo(b, p) {
  const d = hypot2(p.x - b.x, p.z - b.z),
    t = clamp(T.share.arc + d * T.share.far, 0.2, 2.5);
  b.vx = (p.x - b.x) / t;
  b.vz = (p.z - b.z) / t;
  b.vy = (p.y + 1.2 - b.y) / t + 0.5 * T.ball.gravity * b.grav * t;
  b.wx = b.wy = b.wz = 0;
  b.mode = BALL.LOOSE;
  b.tossed = 1;
  b.tt = b.wet = b.held = 0;
}
/** move a ball, with everything it remembers, from one person to another */
export function pass(sim, from, to) {
  const a = sim.balls[from],
    b = sim.balls[to],
    own = a.own || from + 1;
  for (const k of BK) b[k] = a[k];
  b.own = own === to + 1 ? 0 : own;
  Object.assign(a, BF);
}
export function share(sim, p, i) {
  const mine = sim.balls[p.slot],
    hit = (q) => (i.b & q) !== 0 && !(p.prev & q);
  if (hit(BTN.RECALL) && flying(mine) && mine.tt > 0.5 && !mine.wet) {
    mine.y += 0.3;
    tossTo(mine, p);
  }
  if (!p.share) return;
  if (hit(BTN.CATCH)) p.grab = T.share.buffer;
  if (!(p.grab > 0)) return;
  p.grab -= 1 / 60;
  // your own ball comes first
  if (flying(mine) && catchDist(p, mine) <= T.catch.reach) return;
  const keep = mine.mode === BALL.NONE;
  let best = keep ? T.share.open : T.share.full,
    from = -1;
  for (const b of sim.balls)
    if (b.slot !== p.slot && flying(b) && !b.wet && (b.n > 0 || b.tt > 0.15)) {
      const d = catchDist(p, b);
      if (d < best) {
        best = d;
        from = b.slot;
      }
    }
  if (from < 0) return;
  p.grab = 0;
  const b = sim.balls[from];
  sim.emit(p, 'steal', { from, keep, d: best, n: b.n, vx: b.vx, vy: b.vy, vz: b.vz, x: b.x, y: b.y, z: b.z });
  if (keep) {
    pass(sim, from, p.slot);
    mine.mode = BALL.HAND;
    mine.tossed = mine.held = 0;
  } else tossTo(b, sim.players[from]);
}
