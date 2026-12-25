// What this throw would do, worked out by doing it: the same code as the real one, on a copy of the ball.
import { fit, fitAim, launchFrom, reaches, stepBall } from './throw.js';
import { ABILITIES } from './abilities.js';
import { BALL } from './state.js';
import { hypot3, max, min } from './dmath.js';
/**
 * o: { ball, hand, aim, power, lob, t, bounces = 3, time = 3, stop, p, press }
 *   ball: the ball as it is in the hand (sim.balls[slot]).  aim: the point under the reticle.  stop(b, i): return true to end early
 *   p: the thrower (sim.players[slot]). Only magnets need it; it is taken to stand still
 *   now: true: the ball flies already. Carry on from exactly here, with the ability or signature move that is on and the push it has.
 *      Only ball, p, bounces, time, stop and press count then; aim and miss mean nothing
 *   press: (i, b) => is the ability button down in tick i?  To show "if you pressed it now". Leave it out for no press
 * -> { points: [[x, y, z, seconds, bounces so far]...] one per tick, hits: [{ x, y, z, n: [x, y, z], s, p, v, skin, t }], b: the ball at the end,
 *      aim: where the middle of the ball is going for, miss: how close it gets to that before its first bounce, in metres,
 *      short: true when there is not enough power to get there }
 */
export function preview(phys, o) {
  const b = o.now ? { ...o.ball } : fit({ ...o.ball }),
    aim = o.now ? null : fitAim(phys, o.hand, o.aim, b.r, o.t),
    p = o.p ? { ...o.p } : null; // nothing in here may touch the real one
  if (!o.now) launchFrom(b, o.hand, aim, o.power, o.lob, o.t);
  const out = {
      points: [[b.x, b.y, b.z, b.tt, 0]],
      hits: [],
      b,
      aim,
      miss: 1e9,
      short: !o.now && !reaches(b, o.hand, aim, o.power, o.lob),
    },
    max_ = o.bounces ?? 3,
    A = ABILITIES[b.kind];
  let last = null,
    done = false,
    was = o.now ? b.held : 0;
  for (let i = 0, n = Math.round((o.time ?? 3) * 60); i < n && !done; i++) {
    if (o.press) {
      b.held = o.press(i, b) ? 1 : 0;
      if (b.held && !was) A.use?.(b, null, p);
      was = b.held;
    }
    const x = b.x,
      y = b.y,
      z = b.z,
      free = aim && !b.n;
    stepBall(
      phys,
      b,
      1 / 60,
      (e) => {
        // one bounce can touch twice
        if (e.v < 0.5 || (last && last.s === e.s && e.t - last.at < 0.05)) return;
        last = { s: e.s, at: e.t };
        out.hits.push({ x: e.x, y: e.y, z: e.z, n: e.n, s: e.s, p: e.p, v: e.v, skin: e.skin, t: b.tt });
        if (out.hits.length > max_) done = true;
      },
      null,
      p,
    );
    if (free) {
      // nearest point of this tick's path to the aim. A tick that ends in a bounce is measured up to where it touched
      const h = b.n && out.hits[0],
        ex = (h ? h.x + h.n[0] * b.r : b.x) - x,
        ey = (h ? h.y + h.n[1] * b.r : b.y) - y,
        ez = (h ? h.z + h.n[2] * b.r : b.z) - z,
        l = ex * ex + ey * ey + ez * ez || 1,
        q = max(0, min(1, ((aim.x - x) * ex + (aim.y - y) * ey + (aim.z - z) * ez) / l));
      out.miss = min(out.miss, hypot3(x + ex * q - aim.x, y + ey * q - aim.y, z + ez * q - aim.z));
    }
    out.points.push([b.x, b.y, b.z, b.tt, out.hits.length]);
    if (b.wet || b.mode !== BALL.FLY || o.stop?.(b, i)) break;
  }
  return out;
}
