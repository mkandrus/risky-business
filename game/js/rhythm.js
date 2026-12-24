// How hard and where to push a ball down so that it comes back up to a hand that is walking along. No drawing, no game: bouncing.js uses it.
import { Physics, G, DT } from './physics.js';
import { clamp } from './util.js';
export const PACE = 0.46 /* of running speed, while bouncing */,
  EASE = 1.8 /* how quickly you change pace then: setting off keeps the ball, turning on your heel loses it */,
  TURN = 3 /* how quickly you turn then */,
  HAND = 0.92 /* metres above the feet */,
  OVER = 0.11 /* how far above the hand a good bounce comes */,
  REACH = 0.8 /* how far to the side the hand can still get it */,
  ARM = 0.95 /* the same, from the middle of the body */,
  UP = 0.28 /* how far below the hand it may be when you tap */,
  EARLY = 0.22; /* seconds a tap that came too soon is kept */

/* a perfectly smooth floor to practise on. What the real ground does is up to the ground */
const FLAT = new Physics({
  name: 'flat',
  col: [{ t: 'box', s: 'floor', c: [0, -1, 0], h: [90, 1, 90] }],
  surf: { floor: { label: 'floor', mat: 'marble' } },
  dyn: [],
});

/** ball: { x, y, z, r, e ... }. hand(T): where the hand will be in T seconds. floor: height under your feet.
 *  back: how much speed the ground gave back last time */
export function push(ball, hand, floor, back) {
  const r = ball.r,
    h = Math.max(0.05, ball.y - floor - r),
    up = Math.sqrt(2 * G * (HAND + OVER - r)),
    down = clamp(Math.sqrt(Math.max(0, (up / back) ** 2 - 2 * G * h)), 0.4, 5.5);
  let T = (Math.sqrt(down * down + 2 * G * h) - down) / G + up / G,
    vx = 0,
    vz = 0,
    b;
  const to = hand(T);
  /* spin and drag bend it a little: try, look where it came up, and correct */
  for (let n = 0; n < 4; n++) {
    vx = clamp(vx + (to.x - (b ? b.x + ball.x : ball.x)) / T, -5, 5);
    vz = clamp(vz + (to.z - (b ? b.z + ball.z : ball.z)) / T, -5, 5);
    b = { ...ball, x: 0, y: h + r, z: 0, vx, vy: -down, vz, wx: vz / r, wy: 0, wz: -vx / r, lop: 0, t: 0 };
    for (let t = 0; t < T; t += DT) FLAT.step(b, DT, () => {});
  }
  /* rolling as fast as it moves, so smooth ground doesn't slow it down */
  return { vx, vy: -down, vz, wx: vz / r, wy: 0, wz: -vx / r, T };
}
