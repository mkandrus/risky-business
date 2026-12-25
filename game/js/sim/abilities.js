// What special balls do. Every one follows the same three rules: it happens the same way every time, you can see it happen from
// across the street, and it gives something and takes something. None of them catches, aims or runs for you.
//
// ABILITIES[kind] = { id, name, say, ...hooks }. A ball's `kind` is its place in this list and `lvl` (0..1) how strong it is.
// Hooks run inside the simulation, for real balls and for the aiming preview alike. They may change only the ball b (b.charge and
// b.a0..a3 are theirs to remember things in; all are 0 when the ball leaves the hand). They may use only dmath and the registry.
//   thrown(b)                the ball leaves the hand. It is where the hand is
//   tick(b, sim, p, dt)      every tick in the air, before it moves. Return true to hold the ball still for this tick
//   bounce(b, e, sim, p)     just after a bounce. e: { s, n: [x,y,z], v, i: [velocity it came in with], x, y, z, m, skin }
//   use(b, sim, p)           the ability button went down while the ball flies. Return true if it did something
// b.held is 1 while the button is down. sim is null in a preview. p, the thrower, may be null too: then nothing pulls on the ball.
//
// Each tells the world what it did: event `ability` { slot, tick, id, kind, lvl, what, n, x, y, z, nx, ny, nz }.
import { define, T } from '../tuning.js';
import { sin, cos, atan2, hypot2, hypot3, sqrt, max, min, abs, lerp, angleDiff, smooth, TAU } from './dmath.js';
define(
  'abil',
  'Ball abilities',
  {
    boomTurn0: [2.2, 0, 12, 'Boomerang: turns home, level 0', 'rad/s'],
    boomTurn1: [4.6, 0, 12, 'Boomerang: turns home, level 1', 'rad/s'],
    boomBounces: [3, 1, 6, 'Boomerang: bounces it lasts'],
    stickWait0: [0.55, 0.1, 3, 'Sticky: waits, level 0', 's'],
    stickWait1: [1.1, 0.1, 3, 'Sticky: waits, level 1', 's'],
    stickKeep0: [0.72, 0, 1, 'Sticky: speed kept, level 0'],
    stickKeep1: [0.95, 0, 1, 'Sticky: speed kept, level 1'],
    floatFall0: [2.1, 0.2, 6, 'Feather: falls at, level 0', 'm/s'],
    floatFall1: [1.1, 0.2, 6, 'Feather: falls at, level 1', 'm/s'],
    floatTime0: [0.7, 0.1, 4, 'Feather: lasts, level 0', 's'],
    floatTime1: [1.5, 0.1, 4, 'Feather: lasts, level 1', 's'],
    cometGain0: [1.06, 1, 2, 'Comet: speed per bounce, level 0', 'x'],
    cometGain1: [1.2, 1, 2, 'Comet: speed per bounce, level 1', 'x'],
    cometMax: [22, 8, 40, 'Comet: never faster than', 'm/s'],
    slamHang: [0.067, 0, 0.4, 'Slam: hangs first', 's'],
    slamSpeed0: [13, 4, 40, 'Slam: speed, level 0', 'm/s'],
    slamSpeed1: [19, 4, 40, 'Slam: speed, level 1', 'm/s'],
    slamKeep: [0.55, 0, 1, 'Slam: bounce left after it'],
    hopUp0: [2.2, 0, 10, 'Hop: at least, level 0', 'm/s'],
    hopUp1: [3, 0, 10, 'Hop: at least, level 1', 'm/s'],
    hopKeep0: [1, 0, 2, 'Hop: fall turned into rise, level 0', 'x'],
    hopKeep1: [1.2, 0, 2, 'Hop: fall turned into rise, level 1', 'x'],
    magReach0: [1.7, 0.5, 6, 'Magnet: pulls from, level 0', 'm'],
    magReach1: [2.8, 0.5, 6, 'Magnet: pulls from, level 1', 'm'],
    magPull0: [16, 0, 80, 'Magnet: pull, level 0', 'm/s2'],
    magPull1: [30, 0, 80, 'Magnet: pull, level 1', 'm/s2'],
    magStill: [2.6, 0, 12, 'Magnet: fades if you move faster than', 'm/s'],
    mirrorAfter0: [0.5, 0, 1, 'Mirror: speed left once it cracks, level 0', 'x'],
    mirrorAfter1: [0.8, 0, 1, 'Mirror: speed left once it cracks, level 1', 'x'],
  },
  { sim: true, note: 'Every ability has a number for a weak ball (level 0) and for a strong one (level 1)' },
);
const at = (name, b) => lerp(T.abil[name + '0'], T.abil[name + '1'], b.lvl);
/** tell whoever draws and listens. what: which moment of it, n: how many times so far */
const say = (sim, p, b, what, n = 1, e = null) =>
  sim &&
  p &&
  sim.emit(p, 'ability', {
    id: ABILITIES[b.kind].id,
    kind: b.kind,
    lvl: b.lvl,
    what,
    n,
    x: e ? e.x : b.x,
    y: e ? e.y : b.y,
    z: e ? e.z : b.z,
    nx: e ? e.n[0] : 0,
    ny: e ? e.n[1] : 1,
    nz: e ? e.n[2] : 0,
  });
const still = (b) => (b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0);
export const ABILITIES = [
  { id: 'none', name: '', say: '' },
  {
    // Gives: a way back round corners. Takes: it comes back to where you THREW it, so you have to be there again.
    // a0 a2: that place. a3: which way round it turns, fixed at the bounce so that it never dithers. charge: bounces since
    id: 'boomerang',
    name: 'Boomerang',
    say: 'After its first bounce it curves back to where it was thrown from',
    thrown(b) {
      b.a0 = b.x;
      b.a2 = b.z;
    },
    bounce(b, e, sim, p) {
      if (e.v < 1 || b.charge > T.abil.boomBounces) return;
      b.charge++;
      b.a3 = 0;
      if (b.charge === 1) say(sim, p, b, 'turn', 1, e);
    },
    tick(b, sim, p, dt) {
      if (!b.charge || b.charge > T.abil.boomBounces) return;
      const hx = b.a0 - b.x,
        hz = b.a2 - b.z,
        v = hypot2(b.vx, b.vz);
      if (v < 0.4 || hypot2(hx, hz) < 0.6) return;
      const now = atan2(b.vx, b.vz);
      let d = angleDiff(now, atan2(hx, hz));
      if (!b.a3) b.a3 = d >= 0 || d < -2.6 ? 1 : -1;
      if (d * b.a3 < 0 && abs(d) > 1.6) d += TAU * b.a3;
      const k = at('boomTurn', b) * dt,
        w = now + max(-k, min(k, d));
      b.vx = sin(w) * v;
      b.vz = cos(w) * v;
    },
  },
  {
    // Gives: time to run. Takes: some of its speed. The skill: press to let it go early, exactly when you are under it.
    // a0 a1 a2: how it will leave. a3: how much longer it waits. charge: 0 ready, 1 stuck, 2 done
    id: 'sticky',
    name: 'Sticky',
    say: 'Grabs the first wall and waits. Press to make it let go',
    bounce(b, e, sim, p) {
      if (b.charge || e.m || e.v < 1 || abs(e.n[1]) > 0.6) return;
      const k = at('stickKeep', b);
      b.a0 = b.vx * k;
      b.a1 = b.vy * k;
      b.a2 = b.vz * k;
      b.a3 = at('stickWait', b);
      b.charge = 1;
      still(b);
      say(sim, p, b, 'grab', 1, e);
    },
    tick(b, sim, p, dt) {
      if (b.charge !== 1) return;
      b.a3 -= dt;
      if (b.a3 <= 0) return void this.go(b, sim, p);
      still(b);
      return true;
    },
    use(b, sim, p) {
      if (b.charge === 1) return this.go(b, sim, p);
    },
    go(b, sim, p) {
      b.charge = 2;
      b.vx = b.a0;
      b.vy = b.a1;
      b.vz = b.a2;
      say(sim, p, b, 'release');
      return true;
    },
  },
  {
    // Gives: a slow fall while you hold the button. Takes: it only has so much of it, and it drifts on while it floats.
    // charge: seconds used up. a0: 1 while floating
    id: 'feather',
    name: 'Feather',
    say: 'Hold the button and it falls slowly',
    tick(b, sim, p, dt) {
      const go = b.held && b.vy < 0 && b.charge < at('floatTime', b);
      if (go && !b.a0) say(sim, p, b, 'float');
      if (!go && b.a0) say(sim, p, b, 'drop');
      b.a0 = go ? 1 : 0;
      if (!go) return;
      b.charge += dt;
      const v = -at('floatFall', b),
        up = T.ball.gravity * b.grav * dt; // hold it up, and slow it if it falls faster than that
      if (b.vy < v) b.vy = min(v, b.vy + 30 * dt) + up;
      else b.vy += up * 0.75;
    },
  },
  {
    // Gives: speed, so it reaches walls nothing else reaches. Takes: it comes at you faster every time. charge: boosts used
    id: 'comet',
    name: 'Comet',
    say: 'Faster after each bounce, up to three times',
    bounce(b, e, sim, p) {
      if (b.charge >= 3 || e.v < 1.2 || e.skin.e < 0.6) return;
      const was = hypot3(e.i[0], e.i[1], e.i[2]),
        v = hypot3(b.vx, b.vy, b.vz),
        want = min(max(was, T.abil.cometMax), was * at('cometGain', b));
      if (v < 0.1 || want <= v) return;
      const k = want / v;
      b.vx *= k;
      b.vy *= k;
      b.vz *= k;
      b.charge++;
      say(sim, p, b, 'boost', b.charge, e);
    },
  },
  {
    // Gives: a straight drop onto whatever is below, now. Takes: all its other speed, half its bounce, and there is only one.
    // charge: 0 ready, 1 hanging, 2 falling, 3 done. a0: how much longer it hangs
    id: 'slam',
    name: 'Slam',
    say: 'Press: it stops, then goes straight down, hard',
    use(b, sim, p) {
      if (b.charge) return;
      b.charge = 1;
      b.a0 = T.abil.slamHang;
      still(b);
      say(sim, p, b, 'hang');
      return true;
    },
    tick(b, sim, p, dt) {
      if (b.charge !== 1) return;
      b.a0 -= dt;
      if (b.a0 > 1e-9) return true;
      b.charge = 2;
      b.vy = -at('slamSpeed', b);
      say(sim, p, b, 'slam');
    },
    bounce(b, e, sim, p) {
      if (b.charge !== 2) return;
      b.charge = 3;
      const k = T.abil.slamKeep;
      b.vx *= k;
      b.vy *= k;
      b.vz *= k;
      say(sim, p, b, 'impact', 1, e);
    },
  },
  {
    // Gives: a floor wherever you want one, once. The later you press, the faster it is falling and the higher it goes.
    // Takes: too early and you have wasted it, a moment too late and it is on the ground. charge: 1 when used
    id: 'hop',
    name: 'Hop',
    say: 'Press: it bounces off thin air, once',
    use(b, sim, p) {
      if (b.charge) return;
      b.charge = 1;
      b.vy = b.vy < 0 ? max(-b.vy * at('hopKeep', b), at('hopUp', b)) : max(b.vy, at('hopUp', b));
      say(sim, p, b, 'hop');
      return true;
    },
  },
  {
    // Gives: it bends towards your hands when it is close. Takes: only once it has bounced, and only if you plant your feet.
    // It turns the ball without slowing it, and you still have to catch it. a0: 1 once it has pulled
    id: 'magnet',
    name: 'Magnet',
    say: 'Stand still under it and it bends towards your hands',
    tick(b, sim, p, dt) {
      if (!p || !b.n) return;
      const x = p.x - b.x,
        y = p.y + 1.18 - b.y, // your chest, whichever way you face
        z = p.z - b.z,
        d = hypot3(x, y, z),
        R = at('magReach', b),
        v = hypot3(b.vx, b.vy, b.vz);
      if (d > R || d < 0.3 || v < 0.5) return;
      const w = T.abil.magStill,
        k = at('magPull', b) * sqrt(1 - d / R) * (1 - smooth(w, w * 2, hypot2(p.vx, p.vz))) * dt,
        f = (x * b.vx + y * b.vy + z * b.vz) / (v * v), // take out the part along the way it flies: turn it, do not push it
        qx = x - b.vx * f,
        qy = y - b.vy * f,
        qz = z - b.vz * f,
        q = max(hypot3(qx, qy, qz), 0.15);
      if (k <= 0) return;
      const nx = b.vx + (qx / q) * k,
        ny = b.vy + (qy / q) * k,
        nz = b.vz + (qz / q) * k,
        s = v / hypot3(nx, ny, nz);
      b.vx = nx * s;
      b.vy = ny * s;
      b.vz = nz * s;
      if (!b.a0) {
        b.a0 = 1;
        say(sim, p, b, 'pull');
      }
    },
  },
  {
    // Gives: two perfect bounces, like light off a mirror: same speed, same angle, whatever it hits. Takes: the third one cracks it.
    // charge: bounces so far
    id: 'mirror',
    name: 'Mirror',
    say: 'The first two bounces lose nothing. The third cracks it',
    bounce(b, e, sim, p) {
      if (b.charge > 2 || e.v < 0.8) return;
      b.charge++;
      if (b.charge > 2) {
        const k = at('mirrorAfter', b);
        b.vx *= k;
        b.vy *= k;
        b.vz *= k;
        say(sim, p, b, 'crack', 3, e);
        return;
      }
      const [x, y, z] = e.n,
        mx = e.m?.vx || 0,
        my = e.m?.vy || 0,
        mz = e.m?.vz || 0,
        k = 2 * ((e.i[0] - mx) * x + (e.i[1] - my) * y + (e.i[2] - mz) * z);
      b.vx = e.i[0] - k * x;
      b.vy = e.i[1] - k * y;
      b.vz = e.i[2] - k * z;
      b.wx = b.wy = b.wz = 0;
      say(sim, p, b, 'mirror', b.charge, e);
    },
  },
];
export const abilityIndex = (id) =>
  Math.max(
    0,
    ABILITIES.findIndex((a) => a.id === id),
  );
