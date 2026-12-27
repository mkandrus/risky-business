// Winding up, letting go, flying and catching.
//
// The rule that matters: the aiming preview, the kids, the shot finder and the real throw are the same code (launchFrom, then
// stepBall), so what you are shown is what happens. Never make a second, approximate version of any of it.
import { define, T } from '../tuning.js';
import { BALL, BALL_R, BF, MOVE } from './state.js';
import { BTN, AIM } from './input.js';
import { glide } from '../physics.js';
import { ABILITIES } from './abilities.js';
import { SIGS, endSig, sigLaunch, sigThrown } from './signature.js';
import { k as stat } from './stats.js';
import {
  sin,
  cos,
  tan,
  atan,
  atan2,
  hypot2,
  hypot3,
  pow,
  clamp,
  lerp,
  sqrt,
  PI,
  max,
  min,
  abs,
  angleDiff,
} from './dmath.js';
define(
  'throw',
  'Throwing',
  {
    fill: [1.05, 0.2, 3, 'Time to full power', 's'],
    slow: [3.6, 1, 12, 'Softest throw', 'm/s'],
    fast: [19, 6, 40, 'Hardest throw', 'm/s'],
    lobFast: [13.5, 6, 40, 'Hardest lob', 'm/s'],
    curve: [1.15, 0.5, 3, 'Power curve'],
    fine: [0.45, 0, 0.9, 'Extra control in the middle'],
    spin: [0, -60, 60, 'Topspin on every throw', 'rad/s'],
    arm: [0.1, 0, 0.3, 'Arm swing before the ball leaves', 's'], // 6 ticks: enough to hear of most throws in time online (notes/net.md)
    armBack: [0.117, 0, 0.3, 'The same, behind the back', 's'],
  },
  { sim: true },
);
define(
  'catch',
  'Catching',
  {
    good: [0.55, 0.1, 2, 'Clean catch within', 'm'],
    sure: [0.88, 0.1, 2, 'Certain catch within', 'm'],
    reach: [1.5, 0.3, 4, 'Fingertips reach', 'm'],
    buffer: [0.13, 0, 0.4, 'Early press allowed', 's'],
    late: [0.05, 0, 0.3, 'Late press allowed', 's'],
    perfect: [0.045, 0.01, 0.2, 'Perfect timing, either side', 's'],
    cooldown: [0.3, 0, 1, 'After a fumble', 's'],
    whiff: [0.18, 0, 1, 'After grabbing at nothing', 's'],
    loose: [1.2, 0.3, 4, 'Pick up a loose ball within', 'm'],
    big: [3, 0, 10, 'A bigger ball is easier to grab', 'x'],
  },
  { sim: true },
);
define(
  'fit',
  'What a ball may be',
  {
    rMin: [0.033, 0.02, 0.1, 'Smallest radius', 'm'],
    rMax: [0.064, 0.05, 0.2, 'Biggest radius', 'm'],
    eMin: [0.7, 0.1, 1, 'Least bouncy'],
    eMax: [0.96, 0.5, 1, 'Bounciest'],
    exMax: [0.9, 0, 1, 'Most grip'],
    curveMax: [4, 0, 10, 'Most curve', 'x'],
    gravMin: [0.6, 0.2, 1, 'Lightest', 'x'],
    gravMax: [1.5, 1, 3, 'Heaviest', 'x'],
    dragMax: [4, 1, 10, 'Most drag', 'x'],
    lopMax: [0.12, 0, 0.5, 'Most lopsided'],
  },
  { sim: true, note: 'Limits on what any ball can be like, whatever its card says' },
);
export const SUB = 1; // ball steps per tick. The path is exact, so one is enough
/** keep a ball's numbers inside what plays well. Changes o and gives it back. Doing it twice changes nothing */
export function fit(o) {
  const F = T.fit,
    n = (v, d) => (Number.isFinite(+v) ? +v : d);
  o.r = clamp(n(o.r, BF.r), F.rMin, F.rMax);
  o.e = clamp(n(o.e, BF.e), F.eMin, F.eMax);
  o.ex = clamp(n(o.ex, BF.ex), 0, F.exMax);
  o.lop = clamp(n(o.lop, 0), 0, F.lopMax);
  o.curve = clamp(n(o.curve, 1), 0, F.curveMax);
  o.grav = clamp(n(o.grav, 1), F.gravMin, F.gravMax);
  o.drag = clamp(n(o.drag, 1), 0, F.dragMax);
  o.calm = clamp(n(o.calm, 0), 0, 0.55);
  o.grab = clamp(n(o.grab, 0), 0, 0.2);
  o.bite = clamp(n(o.bite, 0), 0, 0.4);
  o.poise = clamp(n(o.poise, 0), 0, 0.22);
  o.kind = ABILITIES[o.kind | 0] ? o.kind | 0 : 0;
  o.lvl = clamp(n(o.lvl, 0));
  return o;
}
/** speed of a throw at this much power, 0..1, by whoever has this ball. Changes slowly in the middle of the meter, where you need the control */
export const speedOf = (power, lob = 0, b = BF) => {
  const p = clamp(power),
    q = 2 * p - 1,
    f = clamp(1 - (1 - T.throw.fine) * stat(b.sAim ?? 6, 'fine') + (b.poise || 0) * 0.5, 0, 0.9);
  return lerp(
    T.throw.slow,
    (lob ? T.throw.lobFast : T.throw.fast) * stat(b.sArm ?? 6, 'arm'),
    pow((1 - f) * p + f * (0.5 + 0.5 * q * q * q), T.throw.curve),
  );
};
/** somebody this small has arms that do not reach past their head: they throw from beside it, 0.96 m up for a child of 1.05 m */
export const smallOf = (tall) => tall < 1.35;
/** how high over the feet a ball leaves the hand of somebody this tall. Whoever plans a throw starts there */
export const handHigh = (tall = 1.74, back = 0) =>
  smallOf(tall) ? 1.2 * tall - 0.3 : (back ? 1.8 : 1.62) * (tall / 1.74);
/** where the ball leaves the hand. One answer, whatever pose the drawing is in */
export const handOf = (p, yaw = p.yaw, back = p.back) => {
  const s = sin(yaw),
    c = cos(yaw),
    tall = p.tall ?? 1.74,
    k = ((p.arm ?? 1) * tall) / 1.74;
  if (smallOf(tall)) {
    // in metres, measured on the bodies: from here neither arm nor ball is in the head. Behind the back the body has turned round
    const a = p.arm ?? 1,
      f = back ? 0 : 0.12 * a,
      q = (back ? 0.19 : -0.19) * a;
    return { x: p.x + s * f + c * q, y: p.y + handHigh(tall), z: p.z + c * f - s * q };
  }
  return back
    ? { x: p.x - s * 0.15 * k, y: p.y + handHigh(tall, 1), z: p.z - c * 0.15 * k }
    : { x: p.x + (s * 0.46 - c * 0.18) * k, y: p.y + handHigh(tall), z: p.z + (c * 0.46 + s * 0.18) * k };
};
/** ticks between letting go of the button and the ball leaving the hand */
export const swingOf = (back) => max(1, Math.round((back ? T.throw.armBack : T.throw.arm) * 60));
/** where the hand will be when the ball leaves it, if the button is let go now. Aim and preview from here: at a run it is not where the hand is */
export const leaveHand = (p, yaw = p.yaw, back = p.back) => {
  const h = handOf(p, yaw, back),
    n = ((p.thr || swingOf(back)) + (p.thr ? 0 : 1)) / 60,
    air = p.mode === MOVE.AIR;
  h.x += (p.vx + p.mvx) * n;
  h.z += (p.vz + p.mvz) * n;
  h.y += air ? max(p.vy * n - 0.5 * T.move.gravity * n * n, p.gy - p.y) : p.gv * n;
  return h;
};
/** how far the arm can stretch towards the throw without putting the ball in a wall, or through one */
function armOf(phys, p, r, t, me) {
  p.arm = 1;
  const h = handOf(p, p.look),
    x = h.x - p.x,
    z = h.z - p.z,
    l = hypot2(x, z),
    d = phys.ray(p.x, h.y, p.z, x / l, 0, z / l, l + 0.02, t, r, me);
  p.arm = clamp((d - 0.02) / l, 0.02);
}
/** the middle of the ball cannot be inside the wall you point at. So go for where it is when the ball touches that very spot */
export function fitAim(phys, hand, aim, r, t) {
  const o = { x: aim.x, y: aim.y, z: aim.z };
  for (let i = 0; i < 16; i++) {
    const h = phys.near(o.x, o.y, o.z, t, 'crew', true);
    if (h.d >= r - 1e-6) break;
    // thin things have two sides: come out on the thrower's
    const k =
      h.d > 0 && h.d < 0.03 && (hand.x - o.x) * h.nx + (hand.y - o.y) * h.ny + (hand.z - o.z) * h.nz < 0
        ? -r - h.d
        : r - h.d;
    o.x += h.nx * k;
    o.y += h.ny * k;
    o.z += h.nz * k;
  }
  return o;
}
/** direction that carries a ball of speed v from a to b, if there were no air */
export function aimAt(a, b, v, lob, g) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    h = max(hypot2(dx, dz), 1e-5),
    th = vacuum(v, h, b.y - a.y, lob, g),
    c = cos(th);
  return [(c * dx) / h, sin(th), (c * dz) / h];
}
const vacuum = (v, h, dy, lob, g) => {
  const k = v * v,
    D = k * k - g * (g * h * h + 2 * dy * k);
  return D < 0 ? atan2(k, g * h) : atan((k + (lob ? 1 : -1) * sqrt(D)) / (g * h));
};
const F = { ...BF },
  STEP = 1 / 60 / SUB;
/** throw b at this angle through empty air, along x. How far above the target does it pass? Below: negative */
function over(b, v, th, h, dy) {
  F.r = b.r;
  F.curve = b.curve;
  F.grav = b.grav;
  F.drag = b.drag;
  F.bite = b.bite || 0;
  F.sSpin = b.sSpin;
  F.x = F.y = F.z = F.vz = F.wx = F.wy = 0;
  F.vx = cos(th) * v;
  F.vy = sin(th) * v;
  F.wz = -T.throw.spin;
  const low = min(dy, 0) - 60;
  for (let i = 0; i < 420; i++) {
    const x = F.x,
      y = F.y;
    glide(F, STEP);
    if (F.x >= h) return y + ((F.y - y) * (h - x)) / (F.x - x) - dy;
    if (F.y < low) break;
  }
  return F.y - dy - (h - F.x) - 1;
}
let short = false; // did the last call of angle() find no way there?
/** the angle that really gets it there, air and spin included. If nothing does, the angle that gets closest */
function angle(b, v, h, dy, lob) {
  short = false;
  const g = T.ball.gravity * b.grav,
    first = vacuum(v, h, dy, lob, g);
  if (h < 0.08) return first;
  // the highest it can pass over the target: flat throws are below that angle and lobs above it
  let top = atan2(v * v, g * h),
    m = over(b, v, top, h, dy);
  if (m < 0.35) {
    // close to as far as it goes. Find the best angle properly
    let a = max(top - 0.3, -1.5),
      c = min(top + 0.08, 1.56);
    for (let i = 0; i < 9; i++) {
      const p = a + (c - a) * 0.382,
        q = a + (c - a) * 0.618;
      if (over(b, v, p, h, dy) < over(b, v, q, h, dy)) a = p;
      else c = q;
    }
    top = (a + c) / 2;
    m = over(b, v, top, h, dy);
  }
  if (m <= 0) {
    short = true;
    return top;
  }
  let lo = lob ? 1.5698 : min(atan2(dy, h), top - 0.01), // here it passes below
    hi = top, // here above
    th = lob ? max(first, top) : min(first, top);
  if (over(b, v, lo, h, dy) > 0) return lo;
  let pt = 0,
    pe = 0;
  for (let i = 0; i < 30; i++) {
    if (i > 2 && i % 3 === 0) th = (lo + hi) / 2; // if the guesses are slow, halving never is
    if ((th - lo) * (th - hi) >= 0) th = (lo + hi) / 2;
    const e = over(b, v, th, h, dy);
    if (abs(e) < 4e-4 || abs(hi - lo) < 1e-7) break;
    if (e > 0) hi = th;
    else lo = th;
    const c = cos(th),
      s = i ? (e - pe) / (th - pt) : (h / (c * c)) * (1 - (g * h * tan(th)) / (v * v)); // how fast it rises with the angle
    pt = th;
    pe = e;
    th = abs(s) > 1e-3 ? th - e / s : lo;
  }
  return th;
}
/** is this much power enough to get there? */
export function reaches(b, hand, aim, power, lob) {
  angle(b, speedOf(power, lob, b), max(hypot2(aim.x - hand.x, aim.z - hand.z), 1e-5), aim.y - hand.y, lob);
  return !short;
}
/** send b from where it is, at speed v, so that its middle passes through `aim` */
export function sendTo(b, aim, v, lob = 0) {
  const dx = aim.x - b.x,
    dz = aim.z - b.z,
    h = max(hypot2(dx, dz), 1e-5),
    th = angle(b, v, h, aim.y - b.y, lob),
    c = (cos(th) * v) / h,
    s = T.throw.spin / h;
  b.vx = c * dx;
  b.vy = sin(th) * v;
  b.vz = c * dz;
  b.wx = s * dz;
  b.wy = 0;
  b.wz = -s * dx;
}
/**
 * Put ball b in flight from `hand` so that its middle passes through `aim`, at the speed this much power gives. If that is too
 * soft to get there it goes as far that way as it can, and lands visibly short. b already knows what kind of ball it is.
 */
export function launchFrom(b, hand, aim, power, lob, t) {
  if (b.big !== 1) {
    b.r = b.r0;
    b.big = 1;
  }
  b.x = hand.x;
  b.y = hand.y;
  b.z = hand.z;
  sendTo(b, aim, speedOf(power, lob, b), lob);
  b.t = t;
  b.tt =
    b.n =
    b.last =
    b.lastT =
    b.wet =
    b.charge =
    b.a0 =
    b.a1 =
    b.a2 =
    b.a3 =
    b.held =
    b.jumped =
    b.spun =
    b.tossed =
    b.sig =
    b.sigT =
    b.sigN =
    b.sigX =
    b.sigY =
    b.sigZ =
    b.sigV =
    b.sigP =
      0;
  b.pow = power;
  b.mode = BALL.FLY;
  (ABILITIES[b.kind] || ABILITIES[0]).thrown?.(b);
  sigLaunch(b, aim);
  return b;
}
/** a throw the way a hand does it: launchFrom, at the spot on the wall rather than inside it. ball: what sim.give takes, or a ball */
export const throwAt = (phys, ball, hand, aim, power, lob, t) => {
  const b = fit({ ...BF, ...ball });
  return launchFrom(b, hand, fitAim(phys, hand, aim, b.r, t), power, lob, t);
};
/** one tick of flight. on: called for each bounce. sim is null in a preview, and p (the thrower) may be */
export function stepBall(phys, b, dt, on, sim = null, p = null) {
  const A = (!b.tossed && ABILITIES[b.kind]) || ABILITIES[0];
  SIGS[b.sigR].step?.(b);
  if (SIGS[b.sig].tick?.(b, sim, p, dt, phys) === true || A.tick?.(b, sim, p, dt) === true)
    b.t += dt; // held still
  else
    for (let k = 0; k < SUB; k++) {
      phys.step(b, dt / SUB, (e) => {
        b.n++;
        b.lastT = b.tt;
        if (A.bounce) A.bounce(b, e, sim, p);
        SIGS[b.sig].bounce?.(b, e, sim, p);
        SIGS[b.sigR].track?.(b, e);
        if (on) on(e);
      });
      if (b.wet) break;
    }
  b.tt += dt;
}
/** the middle of where hands can get to */
export const reachOf = (p) => ({ x: p.x + sin(p.yaw) * 0.28, y: p.y + 1.18, z: p.z + cos(p.yaw) * 0.28 });
const FLAT = 0.82; // hands reach a little further up and down than sideways
/** distance from the hands, counting that there is more to hold on a big ball and less on a small one */
const gap = (b, x, y, z) => max(0, hypot3(x, y, z) - (b.r - BALL_R) * T.catch.big - (b.grab || 0));
export const catchDist = (p, b) => {
  const c = reachOf(p);
  return gap(b, b.x - c.x, (b.y - c.y) * FLAT, b.z - c.z);
};
/**
 * How the ball is passing the hands: d: distance now, best: the nearest it was or will be between `from` and `to` seconds from now,
 * off: seconds until it is nearest of all. Below zero it is already going away
 */
export function passing(p, b, from = 0, to = 0) {
  const c = reachOf(p),
    x = b.x - c.x,
    y = (b.y - c.y) * FLAT,
    z = b.z - c.z,
    u = b.vx - p.vx,
    v = (b.vy - p.vy) * FLAT,
    w = b.vz - p.vz,
    s = u * u + v * v + w * w,
    off = s > 0.01 ? -(x * u + y * v + z * w) / s : 0,
    q = clamp(off, from, to);
  return { d: gap(b, x, y, z), off, best: gap(b, x + u * q, y + v * q, z + w * q) };
}
/** the catching numbers for hands this good */
export const catchOf = (hands) => {
  const C = T.catch,
    r = stat(hands, 'reach'),
    t = stat(hands, 'timing');
  return {
    good: C.good * r,
    sure: C.sure * r,
    reach: C.reach * r,
    loose: C.loose * r,
    buffer: C.buffer * t,
    late: C.late * t,
    perfect: C.perfect * t,
    cooldown: C.cooldown,
    whiff: C.whiff,
  };
};
/** quality 0..1 and its name: perfect (pressed just as it passed, and close), clean, or snatched (got it, at a stretch) */
export function gradeOf(d, off, early, hands = 6) {
  const C = catchOf(hands),
    near = 1 - clamp(d / C.sure),
    time = 1 - clamp((abs(off) + early) / (0.25 * stat(hands, 'timing'))),
    best = d <= C.good && early <= 0 && abs(off) <= C.perfect;
  return {
    q: best ? 1 : min(0.95, 0.5 * near + 0.5 * time),
    grade: best ? 'perfect' : d <= C.good ? 'clean' : 'snatched',
  };
}
export function catchBall(sim, p, b, d, off = 0, early = 0) {
  const loose = b.mode === BALL.LOOSE;
  sim.emit(p, 'catch', {
    d,
    loose,
    ...gradeOf(d, off, early, p.sHands),
    off, // seconds until the ball would have been nearest: above 0 a little early, below 0 a little late
    early, // seconds the hands were already waiting
    vx: b.vx,
    vy: b.vy,
    vz: b.vz,
    x: b.x,
    y: b.y,
    z: b.z,
    air: p.y - p.gy > 0.1,
  });
  if (b.sig) endSig(b, sim, p, 'catch');
  b.mode = BALL.HAND;
  b.held = 0;
  p.catchBuf = p.catchCd = 0;
}
/**
 * Hands that have been told to close. Honest: they get what was in reach from a moment before the press until `buffer` after it,
 * and never anything else. The later you dare to press, the better the catch.
 */
function grab(sim, p, b, dt) {
  const C = catchOf(p.sHands),
    early = max(0, C.buffer - p.catchBuf),
    w = passing(p, b, early > 0 ? 0 : -C.late, 0),
    d = w.best;
  p.catchBuf -= dt;
  if (b.mode === BALL.LOOSE) {
    if (d <= C.loose) catchBall(sim, p, b, d, w.off, early);
    else if (p.catchBuf <= 0) p.catchBuf = 0;
    return;
  }
  if (d <= C.sure) return catchBall(sim, p, b, d, w.off, early);
  if (p.catchBuf > 1e-9) return;
  p.catchBuf = 0;
  if (d <= C.reach) {
    // off the fingertips: it pops up, away from you, and you can still save it
    const q = max(hypot2(b.x - p.x, b.z - p.z), 1e-3);
    b.vx = b.vx * 0.2 + ((b.x - p.x) / q) * 1.5;
    b.vz = b.vz * 0.2 + ((b.z - p.z) / q) * 1.5;
    b.vy = 2.6;
    p.catchCd = C.cooldown;
    sim.emit(p, 'fumble', { d, x: b.x, y: b.y, z: b.z });
  } else {
    p.catchCd = C.whiff;
    // why: early, it was still coming when you pressed. late, it had gone. off: how many seconds. miss: how far away it passes at its nearest
    if (d < 5)
      sim.emit(p, 'whiff', {
        d,
        why: w.off + early > 0 ? 'early' : 'late',
        off: w.off + early,
        miss: passing(p, b, -1, 1).best,
        x: b.x,
        y: b.y,
        z: b.z,
      });
  }
}
/** hands: wind up, throw, catch */
export function stepHands(sim, p, b, i, dt) {
  const down = (q) => (i.b & q) !== 0,
    hit = (q) => down(q) && !(p.prev & q);
  if (!p.thr && b.mode === BALL.HAND) {
    p.aimx = i.ax / AIM;
    p.aimy = i.ay / AIM;
    p.aimz = i.az / AIM;
  }
  if (p.catchCd > 0) p.catchCd -= dt;
  if (b.mode === BALL.HAND) p.catchBuf = 0; // a press meant for a ball that is gone must not catch the next one as it leaves
  if ((p.wind || p.thr) && b.mode === BALL.HAND) armOf(sim.phys, p, b.r, sim.t, b.skip);
  if (p.thr > 0) {
    if (--p.thr <= 0) {
      p.thr = 0;
      if (b.mode !== BALL.HAND) return;
      const hand = handOf(p, p.look),
        to = fitAim(sim.phys, hand, { x: p.aimx, y: p.aimy, z: p.aimz }, b.r, sim.t);
      p.aimx = to.x;
      p.aimy = to.y;
      p.aimz = to.z;
      launchFrom(b, hand, to, p.power, p.lob || p.back, sim.t);
      b.jumped = p.y - p.gy > 0.1 ? 1 : 0;
      p.turned = 0;
      p.runWay = 9;
      sim.emit(p, 'throw', { power: p.power, back: p.back });
      sigThrown(sim, p, b);
    }
    return;
  }
  if (p.wind) {
    if (b.mode !== BALL.HAND || hit(BTN.CANCEL)) {
      p.wind = 0;
      sim.emit(p, 'cancel');
      return;
    }
    p.lob = down(BTN.LOB) ? 1 : 0;
    p.back = down(BTN.BACK) ? 1 : 0;
    p.lock = down(BTN.LOCK) ? 1 : 0;
    if (down(BTN.THROW)) {
      // up to full and down again for as long as you hold: waiting at the top is not a way to throw your hardest.
      // While the power is held where it is, this clock stands still, so it goes on in the direction it had
      if (!p.lock) {
        p.windT += dt;
        const u = p.windT / (T.throw.fill * stat(p.sAim, 'fill')),
          v = u - 2 * Math.floor(u / 2);
        p.power = v < 1 ? v : 2 - v;
      }
    } else {
      p.wind = 0;
      if (p.windT < 0.07) return sim.emit(p, 'cancel');
      p.thr = swingOf(p.back);
      sim.emit(p, 'release', { power: p.power, back: p.back });
    }
    return;
  }
  if (b.mode === BALL.HAND) {
    if (hit(BTN.THROW)) {
      p.wind = 1;
      p.windT = p.power = 0;
      sim.emit(p, 'wind');
    }
    return;
  }
  if (b.mode !== BALL.FLY && b.mode !== BALL.LOOSE) return;
  // a spin is one full circle of running while the ball is up
  if (b.mode === BALL.FLY && p.vx * p.vx + p.vz * p.vz > 2.25) {
    const w = atan2(p.vx, p.vz);
    if (p.runWay < 8) p.turned += angleDiff(p.runWay, w);
    p.runWay = w;
    if (!b.spun && abs(p.turned) > 5.6) {
      b.spun = 1;
      sim.emit(p, 'spun');
    }
  } else p.runWay = 9;
  b.held = b.mode === BALL.FLY && down(BTN.ABILITY) ? 1 : 0;
  if (b.mode === BALL.FLY && hit(BTN.ABILITY)) ABILITIES[b.kind].use?.(b, sim, p);
  if (p.mode === MOVE.HANG) return; // both hands are on the edge
  if (b.mode === BALL.LOOSE && catchDist(p, b) < (b.tossed ? 1.1 : 0.9)) {
    // a tired ball at your feet, or one thrown back to you, needs no button
    if (hypot3(b.vx, b.vy, b.vz) < (b.tossed ? 14 : 4.5)) return catchBall(sim, p, b, 0);
  }
  if (hit(BTN.CATCH) && p.catchCd <= 0 && (b.mode === BALL.LOOSE || b.n > 0 || b.tt > 0.35))
    p.catchBuf = catchOf(p.sHands).buffer;
  if (p.catchBuf > 0) grab(sim, p, b, dt);
}
