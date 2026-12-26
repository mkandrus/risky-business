// Signature throws: one move for each player, paid for with a full meter.
//
//   p.sig    which move this player has (a number: sigIndex('swap')), 0 for none
//   p.meter  0..1. Clean shots, catches at full stretch and parkour under a flying ball fill it
//   p.sigOn  1 while the next throw is readied as a signature throw. The button does that, and takes it back
//   b.sigR   the move that waits in this ball: in the hand while readied, in flight until the button starts it
//   b.k0..   places a move remembers, b.kn how many
//   b.sig    the move that is on right now, 0 for none. b.sigT: seconds left. b.sigN: bounces left. b.sigX sigY sigZ: where to
//
// The meter is spent when the ball leaves the hand, used or not. Moves marked `auto` start at that moment, inside launchFrom, so whoever
// works out a throw gets them too. The others wait for the button.
//
// Events, all with an id: sigready (full), sigarm, sigoff (taken back), sigmark { n } (a target for pinball), sigthrow { auto },
// sig (it starts), sigturn { n } (something happens in the middle of it), sigend { why }, signo { why } (pressed, but not possible now: it
// goes on waiting).
//
// Everything a move remembers is in state.js, so going back and on again gives the same bits, and a preview that carries on from the
// ball as it is now (now: true) shows what the move is about to do. sim is null in there: use it for events only.
import { define, T } from '../tuning.js';
import { BALL, MOVE } from './state.js';
import { BTN, AIM, YAW } from './input.js';
import { fitAim, sendTo, speedOf, reachOf, catchDist, catchOf, catchBall } from './throw.js';
import { setStats, combine } from './stats.js';
import { lend } from './loan.js';
import { sin, cos, abs, sqrt, hypot2, hypot3, max, min, clamp } from './dmath.js';
import { TICK } from './sim.js';
define(
  'sig',
  'Signature moves',
  {
    clean: [0.13, 0, 1, 'Meter: a clean catch'],
    perfect: [0.2, 0, 1, 'Meter: a perfect catch'],
    snatched: [0.08, 0, 1, 'Meter: a snatched catch'],
    bounce: [0.04, 0, 0.5, 'Meter: more for each bounce, up to three'],
    stretch: [0.1, 0, 1, 'Meter: more at full stretch'],
    parkour: [0.07, 0, 1, 'Meter: a parkour move under a flying ball'],
    parkourMax: [0.21, 0, 1, 'Meter: most parkour gives in one throw'],
    steerT: [1.5, 0.2, 5, 'Steer: lasts', 's'],
    steerTurn: [2.6, 0.2, 12, 'Steer: turns', 'rad/s'],
    swapHop: [2.4, 0, 8, 'Swap: you arrive rising at', 'm/s'],
    freezeT: [1, 0.1, 4, 'Freeze: lasts', 's'],
    freezeV: [11, 2, 30, 'Freeze: flies on at least this fast', 'm/s'],
    giantBig: [3, 1, 4, 'Giant: size', 'x'],
    giantN: [2, 1, 6, 'Giant: bounces'],
    giantT: [4, 0.5, 10, 'Giant: never longer than', 's'],
    giantGrow: [0.15, 0.02, 1, 'Giant: time to grow and to shrink', 's'],
    zipV: [15, 4, 25, 'Zip: pulls you at', 'm/s'],
    zipT: [0.9, 0.1, 3, 'Zip: never longer than', 's'],
    zipKeep: [0.45, 0, 1, 'Zip: how much of that speed you keep'],
    pinN: [3, 1, 6, 'Pinball: bounces'],
    pinV: [9, 2, 25, 'Pinball: flies on at least this fast', 'm/s'],
    pinT: [8, 1, 20, 'Pinball: never longer than', 's'],
    volleyMore: [0.3, 0, 1.5, 'Volley: reaches further than hands by', 'm'],
    volleyPow: [0.55, 0, 1, 'Volley: at least this much power'],
    rollT: [2.5, 0.5, 8, 'Roller: rolls for', 's'],
    rollLo: [5, 1, 20, 'Roller: slowest', 'm/s'],
    rollHi: [11, 1, 25, 'Roller: fastest', 'm/s'],
    rollOff: [1.6, 0, 8, 'Roller: jumps off at', 'm/s'],
    rollUp: [7, 0, 30, 'Roller: slows down going up, and speeds up going down, by', 'm/s²'],
    rollDrag: [2, 0, 10, 'Roller: slows down everywhere by', 'm/s²'],
    bubbleT: [2, 0.2, 5, 'Bubble: lasts', 's'],
    bubbleV: [1.6, 0.2, 6, 'Bubble: rises at', 'm/s'],
    ghostFar: [4, 1, 40, 'Ghost: thickest thing it gets through', 'm'],
    ghostT: [4, 0.5, 10, 'Ghost: waits no longer than', 's'],
    backV: [1.6, 0.5, 4, 'Rewind: how much faster than it came', 'x'],
    backMax: [30, 10, 60, 'Rewind: never comes to your hand faster than', 'm/s'],
    wallT: [0.5, 0.1, 2, 'Wall: stands for', 's'],
    wallAhead: [0.1, 0.02, 0.4, 'Wall: how far in front of the ball', 's'],
    wallR: [0.9, 0.3, 3, 'Wall: half its width', 'm'],
    portalFar: [25, 3, 60, 'Portal: the way out is no further from you than', 'm'],
    portalBin: [0.35, 0, 1, 'Portal: not in a bin, nor this close over it', 'm'],
    ropeL: [2.5, 0.5, 6, 'Anchor: length of the rope', 'm'],
    ropeMin: [0.6, 0.2, 2, 'Anchor: shortest rope', 'm'],
    ropeT: [2.5, 0.3, 8, 'Anchor: holds for', 's'],
    cornerMin: [1, 0.2, 6, 'Corner: needs this much speed over the ground', 'm/s'],
    echoV: [3.5, 0.5, 10, 'Echo: comes into it at least this fast', 'm/s'],
  },
  { sim: true },
);
const CHEST = 1.18,
  still = (b) => (b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0);
/** the move is over */
export function endSig(b, sim, p, why) {
  const id = SIGS[b.sig].id;
  if (b.big !== 1) {
    b.r = b.r0;
    b.big = 1;
  }
  b.sig = b.sigT = b.sigN = 0;
  if (sim && p) sim.emit(p, 'sigend', { id, x: b.x, y: b.y, z: b.z, why });
}
const spot = { x: 0, y: 0, z: 0, gy: 0 };
/**
 * Is there room for a whole body where the ball is? The ball should end up at your belly; otherwise you stand higher or lower, or up to
 * half a metre to the side, but never on the other side of a wall. Answers in `spot`.
 */
function roomAt(sim, b) {
  const ph = sim.phys,
    t = sim.t,
    r = T.move.radius,
    down = ph.ray(b.x, b.y, b.z, 0, -1, 0, 3, t, 0, 'crew');
  for (const up of [0.9, 1.2, 0.6, 1.5, 0.3, 0.05]) {
    const y = b.y - min(up, down);
    let x = b.x,
      z = b.z,
      free = false;
    for (let n = 0; n < 10 && !free; n++) {
      free = true;
      for (let h = 0.3 + r; h <= T.move.height - r + 0.01; h += 0.22) {
        const q = ph.near(x, y + h, z, t, 'crew', true);
        if (q.d >= r - 0.01) continue;
        const l = hypot2(q.nx, q.nz);
        free = false;
        if (l < 0.3) {
          n = 10; // a floor or a ceiling: moving sideways does not help
          break;
        }
        x += (q.nx / l) * (r - q.d + 0.002);
        z += (q.nz / l) * (r - q.d + 0.002);
      }
    }
    if (!free) continue;
    const l = hypot2(x - b.x, z - b.z);
    if (l > 0.55) continue;
    if (l > 1e-4 && ph.ray(b.x, b.y, b.z, (x - b.x) / l, 0, (z - b.z) / l, l, t, 0, 'crew') < l) continue;
    spot.x = x;
    spot.y = y;
    spot.z = z;
    if (sim.clamp) {
      sim.clamp(spot);
      if (hypot2(spot.x - x, spot.z - z) > 0.02) continue;
    }
    spot.gy = b.y - down;
    return true;
  }
  return false;
}
/** nothing under these feet any more */
function float(p) {
  p.mode = MOVE.AIR;
  p.modeT = p.air = p.coyote = p.jumpBuf = p.slideBuf = p.mvx = p.mvz = p.gv = p.low = p.skid = p.slope = 0;
  p.wallC = p.wallN = p.wallT = 0;
  p.jumps = 1;
  p.runWay = 9;
}
const PLACES = 12; // how many places k0.. has room for, with 4 numbers each
/** go this way along the surface it is on, at its rolling speed. If that is no direction at all, go up it */
function along(b, x, y, z) {
  const { sigX: nx, sigY: ny, sigZ: nz } = b;
  let q = x * nx + y * ny + z * nz,
    l = hypot3((x -= q * nx), (y -= q * ny), (z -= q * nz));
  if (l < 0.3) {
    x = -ny * nx;
    y = 1 - ny * ny;
    z = -ny * nz;
    l = hypot3(x, y, z);
    if (l < 0.01) {
      x = l = 1;
      y = z = 0;
    }
  }
  const k = b.sigV / l;
  b.vx = x * k;
  b.vy = y * k;
  b.vz = z * k;
  b.wx = (ny * b.vz - nz * b.vy) / b.r;
  b.wy = (nz * b.vx - nx * b.vz) / b.r;
  b.wz = (nx * b.vy - ny * b.vx) / b.r;
}
/** push b out of whatever it is in. Not out of things that move: they do that themselves */
function clear(b, phys, t) {
  for (let n = 0; n < 4; n++) {
    const h = phys.near(b.x, b.y, b.z, t, 'crew', true);
    if (h.m || h.d >= b.r) return;
    b.x += h.nx * (b.r - h.d);
    b.y += h.ny * (b.r - h.d);
    b.z += h.nz * (b.r - h.d);
  }
}
/** make b this many times its own size without putting it inside anything. In a tight place it grows only as far as there is room */
function swell(b, phys, big) {
  let r = b.r0 * big;
  if (r > b.r) {
    let d = 0;
    for (let n = 0; n < 6; n++) {
      const h = phys.near(b.x, b.y, b.z, b.t, b.skip, true);
      d = h.d;
      if (d >= r) break;
      const q = r - d + 1e-4;
      b.x += h.nx * q;
      b.y += h.ny * q;
      b.z += h.nz * q;
    }
    if (d < r) r = max(b.r, min(r, phys.near(b.x, b.y, b.z, b.t, b.skip, true).d));
  }
  b.r = r;
  b.big = r / b.r0;
}
/**
 * auto: starts when the ball leaves the hand. Then start() gets only b and the point it was aimed at: start(b, null, null, null, aim)
 * start(b, sim, p, i): why it cannot be done now, or what to add to the event
 * tick(b, sim, p, dt, phys): before each tick of flight. true: the ball stays where it is this tick
 * bounce(b, e, sim, p). push(b, p, i, sim): once a tick while it is on, for real only. again(b): the button once more
 * track(b, e), step(b): at each bounce and in each tick while the move is still waiting. track also once as it leaves, with no bounce
 */
export const SIGS = [
  { id: 'none', name: '', say: '' },
  {
    // Your stick turns the ball, right and up as you see it. That never makes it faster or slower. Meanwhile your feet stand still.
    id: 'steer',
    name: 'Steer',
    say: 'Steer the ball with your stick',
    start(b, sim, p, i) {
      b.sigT = T.sig.steerT;
      this.push(b, p, i);
    },
    push(b, p, i) {
      const l = max(1, hypot2(i.mx, i.mz) / 127),
        x = i.mx / 127 / l,
        yaw = i.yaw / YAW;
      b.sigX = -cos(yaw) * x;
      b.sigY = i.mz / 127 / l;
      b.sigZ = sin(yaw) * x;
    },
    tick(b, sim, p, dt) {
      if (b.sigT <= 1e-9) return void endSig(b, sim, p, 'time');
      b.sigT -= dt;
      const v = hypot3(b.vx, b.vy, b.vz);
      if (v < 0.5) return;
      // only the part across its path counts
      const f = (b.sigX * b.vx + b.sigY * b.vy + b.sigZ * b.vz) / (v * v),
        c = T.sig.steerTurn * dt * v,
        x = b.vx + (b.sigX - b.vx * f) * c,
        y = b.vy + (b.sigY - b.vy * f) * c,
        z = b.vz + (b.sigZ - b.vz * f) * c,
        s = v / hypot3(x, y, z);
      b.vx = x * s;
      b.vy = y * s;
      b.vz = z * s;
    },
  },
  {
    // You are where the ball was, and the ball flies on from where you were, the same way and just as fast. So a ball that got past you
    // comes at you again.
    id: 'swap',
    name: 'Swap',
    say: 'Change places with the ball',
    start(b, sim, p) {
      if (!roomAt(sim, b)) return 'room';
      const was = { px: p.x, py: p.y, pz: p.z },
        [x, y, z] = [p.x, p.y + CHEST, p.z];
      p.x = spot.x;
      p.y = spot.y;
      p.z = spot.z;
      p.gy = spot.gy;
      p.vx += p.mvx;
      p.vz += p.mvz;
      p.vy = T.sig.swapHop;
      float(p);
      p.catchBuf = 0;
      b.x = x;
      b.y = y;
      b.z = z;
      return was;
    },
    tick(b, sim, p) {
      endSig(b, sim, p, 'done');
    },
  },
  {
    // It hangs in the air, then flies to where you point, as fast as it was. Press again to let it go sooner.
    id: 'freeze',
    name: 'Freeze',
    say: 'It stops, then flies where you aim',
    start(b, sim, p, i) {
      b.sigT = T.sig.freezeT;
      b.sigV = max(hypot3(b.vx, b.vy, b.vz), T.sig.freezeV);
      still(b);
      this.push(b, p, i);
    },
    push(b, p, i) {
      b.sigX = i.ax / AIM;
      b.sigY = i.ay / AIM;
      b.sigZ = i.az / AIM;
    },
    again(b) {
      b.sigT = 0;
      b.sigN = -1; // let go by hand
    },
    tick(b, sim, p, dt, phys) {
      const h = phys.near(b.x, b.y, b.z, b.t + dt, b.skip, true);
      if (h.m && h.d < b.r + 0.01) return void endSig(b, sim, p, 'hit'); // a bus does not wait
      if (b.sigT > 1e-9) {
        b.sigT -= dt;
        return true;
      }
      sendTo(b, fitAim(phys, b, { x: b.sigX, y: b.sigY, z: b.sigZ }, b.r, b.t), b.sigV);
      endSig(b, sim, p, b.sigN < 0 ? 'press' : 'time');
    },
  },
  {
    // Easier to hit things with, and easier to catch. It flies just as before.
    id: 'giant',
    name: 'Giant',
    say: 'Three times the size for two bounces',
    auto: true,
    start(b) {
      b.r0 = b.r;
      b.sigN = T.sig.giantN;
      b.sigT = T.sig.giantT;
      b.sigV = -1;
      return { r: b.r0 * T.sig.giantBig };
    },
    bounce(b, e) {
      if (b.sigN <= 0 || e.v < 0.8 || b.tt - b.sigV < 0.05) return; // one bounce can touch twice
      b.sigV = b.tt;
      b.sigN--;
    },
    tick(b, sim, p, dt, phys) {
      const G = T.sig.giantBig,
        step = ((G - 1) * dt) / T.sig.giantGrow;
      b.sigT -= dt;
      if (b.sigN > 0 && b.sigT > 0) {
        if (b.big < G - 1e-6) swell(b, phys, min(G, b.big + step));
      } else if (b.big - step > 1) swell(b, phys, b.big - step);
      else endSig(b, sim, p, b.sigN > 0 ? 'time' : 'bounces');
    },
  },
  {
    // It pulls you to where it is going to be. You arrive with some speed left. The ball does not notice.
    // sigX sigY sigZ: where you were a tick ago. sigN: for how many ticks something has been in the way
    id: 'zip',
    name: 'Zip',
    say: 'The ball pulls you to it',
    start(b, sim, p, i) {
      if (p.mode === MOVE.VAULT || p.mode === MOVE.MANTLE || p.mode === MOVE.ROLL) return 'busy';
      if (hypot3(b.x - p.x, b.y - p.y - clamp(b.y - p.y, 0.15, 1.5), b.z - p.z) < 0.8) return 'near';
      b.sigT = T.sig.zipT;
      b.sigX = b.sigY = b.sigZ = 1e6;
      float(p);
      this.push(b, p, i, sim);
    },
    push(b, p, i, sim) {
      const V = T.sig.zipV,
        moved = hypot3(p.x - b.sigX, p.y - b.sigY, p.z - b.sigZ),
        to = (q) => clamp(b.y + b.vy * q - p.y, 0.15, 1.5), // the part of the body nearest to it
        far = hypot3(b.x - p.x, b.y - p.y - to(0), b.z - p.z),
        q = min(0.35, far / V),
        x = b.x + b.vx * q - p.x,
        y = b.y + b.vy * q - p.y - to(q),
        z = b.z + b.vz * q - p.z,
        l = hypot3(x, y, z) || 1;
      b.sigT -= TICK;
      b.sigN = moved < V * TICK * 0.3 ? b.sigN + 1 : 0;
      const why = far < 0.8 ? 'done' : b.sigN > 3 || p.mode !== MOVE.AIR ? 'hit' : b.sigT <= 0 ? 'time' : '';
      if (why) {
        const k = why === 'hit' ? 0.1 : T.sig.zipKeep;
        p.vx *= k;
        p.vz *= k;
        p.vy = clamp(p.vy * k, -2, 3);
        return void endSig(b, sim, p, why);
      }
      b.sigX = p.x;
      b.sigY = p.y;
      b.sigZ = p.z;
      p.jumpBuf = p.coyote = 0;
      p.vx = (x / l) * V;
      // off the ground first, or it is over at once
      p.vy = max((y / l) * V, far > 1.6 && p.y - p.gy < 0.25 ? 1.2 : -V);
      p.vz = (z / l) * V;
    },
  },
  {
    // Each bounce sends it to the next place you marked while it was in your hand, round and round. Nothing marked: to where you aimed.
    // A place it cannot get to from there costs nothing: it bounces as usual and tries again. k0..: x y z of each mark
    id: 'pinball',
    name: 'Pinball',
    say: 'Mark up to three spots. The next three bounces go there',
    auto: true,
    start(b, sim, p, i, aim) {
      if (!b.kn) {
        b.k0 = aim.x;
        b.k1 = aim.y;
        b.k2 = aim.z;
        b.kn = 1;
      }
      b.sigN = T.sig.pinN;
      b.sigT = T.sig.pinT;
      b.sigV = -1;
    },
    bounce(b, e, sim, p) {
      if (b.sigN <= 0 || e.v < 0.8 || b.tt - b.sigV < 0.05) return;
      b.sigV = b.tt;
      const [nx, ny, nz] = e.n,
        { vx, vy, vz, wx, wy, wz } = b,
        v = max(hypot3(vx, vy, vz), T.sig.pinV),
        n = T.sig.pinN - b.sigN;
      for (let k = 0; k < b.kn; k++) {
        const o = ((n + k) % b.kn) * 3,
          to = { x: b['k' + o], y: b['k' + (o + 1)], z: b['k' + (o + 2)] },
          far = hypot3(to.x - b.x, to.y - b.y, to.z - b.z);
        if (far < 0.6) continue;
        // a little more than what it needs to get there at all
        const w = max(v, 1.12 * sqrt(max(0, T.ball.gravity * b.grav * (to.y - b.y + far))));
        for (let lob = 0; lob < 2; lob++) {
          sendTo(b, to, w, lob);
          if (b.vx * nx + b.vy * ny + b.vz * nz < w * 0.12) continue; // it would go into the wall it has just hit
          b.sigN--;
          if (sim && p) sim.emit(p, 'sigturn', { id: this.id, n: n + 1, ...to });
          if (!b.sigN) endSig(b, sim, p, 'bounces');
          return;
        }
      }
      Object.assign(b, { vx, vy, vz, wx, wy, wz });
    },
    tick(b, sim, p, dt) {
      if ((b.sigT -= dt) <= 0) endSig(b, sim, p, 'time');
    },
  },
  {
    // A second throw without a catch. The ball has to be close, a little further than hands reach. It goes to where you aim, about as hard as
    // you threw it
    id: 'volley',
    name: 'Volley',
    say: 'Kick or head it straight on, to where you aim',
    start(b, sim, p, i) {
      if ((!b.n && b.tt < 0.35) || catchDist(p, b) > catchOf(p.sHands).reach + T.sig.volleyMore) return 'far';
      const v = speedOf(max(b.pow, T.sig.volleyPow), 0, b);
      sendTo(b, fitAim(sim.phys, b, { x: i.ax / AIM, y: i.ay / AIM, z: i.az / AIM }, b.r, sim.t), v);
      b.sigT = 3;
      p.catchBuf = 0;
      return { nx: b.vx / v, ny: b.vy / v, nz: b.vz / v, v };
    },
    bounce(b, e, sim, p) {
      endSig(b, sim, p, 'bounces');
    },
    tick(b, sim, p, dt) {
      if ((b.sigT -= dt) <= 0) endSig(b, sim, p, 'time');
    },
  },
  {
    // Rolls along whatever it touches first: over the ground, up the wall, round the corner. Uphill it slows down, and when it has no speed left
    // it drops off, back down to you. Things that move throw it off.
    // sigX sigY sigZ: the surface under it, pointing out. sigN: 1 while it rolls. sigV: how fast
    id: 'roller',
    name: 'Roller',
    say: 'Sticks to what it hits and rolls along it, up walls too',
    auto: true,
    start(b) {
      b.sigT = T.sig.rollT;
    },
    bounce(b, e, sim, p) {
      if (b.sigN || e.m || e.v < 1) return;
      const v = hypot3(b.vx, b.vy, b.vz);
      b.sigN = 1;
      b.sigV = clamp(v, T.sig.rollLo, T.sig.rollHi);
      [b.sigX, b.sigY, b.sigZ] = e.n;
      along(b, b.vx, max(b.vy, -b.vy * (1 - abs(b.sigY))), b.vz); // on a wall it always goes up
      if (sim && p) sim.emit(p, 'sigturn', { id: this.id, n: 1, x: e.x, y: e.y, z: e.z });
    },
    tick(b, sim, p, dt, phys) {
      if (b.sigN !== 1) return;
      const steps = Math.ceil((b.sigV * dt) / (b.r * 0.5)),
        h = dt / steps;
      b.sigT -= dt;
      let why = b.sigT <= 0 ? 'time' : b.y < phys.seaY + b.r ? 'wet' : '';
      for (let n = 0; n < steps && !why; n++) {
        const was = [b.x, b.y, b.z];
        b.sigV = min(T.sig.rollHi, b.sigV - (T.sig.rollDrag + (T.sig.rollUp * b.vy) / b.sigV) * h);
        if (b.sigV < 1) {
          why = 'slow';
          break;
        }
        const x = b.x + b.vx * h,
          y = b.y + b.vy * h,
          z = b.z + b.vz * h,
          q = phys.near(x, y, z, b.t + h * (n + 1), b.skip, true);
        if (q.m && q.d < b.r + 0.01) why = 'hit';
        else if (q.d > b.r + 0.1) why = 'done';
        else {
          const { nx, ny, nz } = q,
            into = b.vx * nx + b.vy * ny + b.vz * nz,
            { sigX, sigY, sigZ } = b;
          b.x = x + nx * (b.r - q.d);
          b.y = y + ny * (b.r - q.d);
          b.z = z + nz * (b.r - q.d);
          b.sigX = nx;
          b.sigY = ny;
          b.sigZ = nz;
          // what ran into the new surface goes on up it, away from the old one
          const k = into < 0 ? -into : 0;
          along(b, b.vx + sigX * k, b.vy + sigY * k, b.vz + sigZ * k);
          clear(b, phys, b.t + h * (n + 1)); // in a corner there is more than one
          // no way on that is not inside something, or on the other side of it
          const l = hypot3(b.x - was[0], b.y - was[1], b.z - was[2]),
            tight = phys.near(b.x, b.y, b.z, b.t + h * (n + 1), b.skip, true).d < b.r - 0.002;
          if (
            tight ||
            (l > 1e-6 &&
              phys.ray(...was, (b.x - was[0]) / l, (b.y - was[1]) / l, (b.z - was[2]) / l, l, b.t, 0, b.skip) <
                l - 1e-6)
          ) {
            [b.x, b.y, b.z] = was;
            why = 'done';
          }
        }
      }
      if (!why) return true;
      b.vx += b.sigX * T.sig.rollOff;
      b.vy += b.sigY * T.sig.rollOff;
      b.vz += b.sigZ * T.sig.rollOff;
      endSig(b, sim, p, why);
    },
  },
  {
    // It stops flying and floats straight up. Pop it, and it drops straight down. sigN: -1 when it was popped by hand
    id: 'bubble',
    name: 'Bubble',
    say: 'It floats up in a bubble. Press again to pop it',
    start(b) {
      b.sigT = T.sig.bubbleT;
      still(b);
    },
    again(b) {
      b.sigN = -1;
    },
    tick(b, sim, p, dt, phys) {
      const y = b.y + T.sig.bubbleV * dt,
        h = phys.near(b.x, y, b.z, b.t + dt, b.skip, true);
      if (h.m && h.d < b.r + 0.01) return void endSig(b, sim, p, 'hit');
      if (b.sigN < 0 || b.sigT <= 1e-9) return void endSig(b, sim, p, b.sigN < 0 ? 'press' : 'time');
      b.sigT -= dt;
      if (h.d >= b.r || h.ny > 0) b.y = y; // under a ceiling it waits
      return true;
    },
  },
  {
    // It bounces off a wall that stands there for a moment, for this ball only. The wall is turned so that the ball leaves towards where you
    // aim; how far it gets is up to the bounce. k0 k1 k2: its middle. k3 k4 k5: which way it faces
    id: 'wall',
    name: 'Wall',
    say: 'A wall in front of the ball, turned to where you aim',
    start(b, sim, p, i) {
      const v = hypot3(b.vx, b.vy, b.vz);
      if (v < 1) return 'slow';
      const [ux, uy, uz] = [b.vx / v, b.vy / v, b.vz / v],
        free = sim.phys.ray(b.x, b.y, b.z, ux, uy, uz, 3, sim.t, b.r, b.skip),
        l = max(0, min(clamp(v * T.sig.wallAhead, 0.25, 1.5), free - 0.03)),
        [x, y, z] = [b.x + ux * l, b.y + uy * l, b.z + uz * l],
        [ax, ay, az] = [i.ax / AIM - x, i.ay / AIM - y, i.az / AIM - z],
        a = hypot3(ax, ay, az) || 1;
      let nx = ax / a - ux,
        ny = ay / a - uy,
        nz = az / a - uz,
        n = hypot3(nx, ny, nz);
      if (n < 0.35) {
        // it flies there already: a ramp, that lifts it
        nx = -ux * 0.6;
        ny = 1 - uy * 0.6;
        nz = -uz * 0.6;
        n = hypot3(nx, ny, nz);
      }
      b.k3 = nx / n;
      b.k4 = ny / n;
      b.k5 = nz / n;
      b.k0 = x - b.k3 * b.r;
      b.k1 = y - b.k4 * b.r;
      b.k2 = z - b.k5 * b.r;
      b.kn = 1;
      b.sigT = T.sig.wallT;
      return { x: b.k0, y: b.k1, z: b.k2, nx: b.k3, ny: b.k4, nz: b.k5 };
    },
    tick(b, sim, p, dt, phys) {
      if ((b.sigT -= dt) <= 0) return void endSig(b, sim, p, 'time');
      const [x, y, z] = [b.x - b.k0, b.y - b.k1, b.z - b.k2],
        [nx, ny, nz] = [b.k3, b.k4, b.k5],
        gap = x * nx + y * ny + z * nz - b.r,
        into = -(b.vx * nx + b.vy * ny + b.vz * nz);
      if (into <= 0 || gap > into * dt || gap < -0.3) return;
      const q = max(0, gap) / into;
      if (hypot3(x + b.vx * q, y + b.vy * q, z + b.vz * q) > T.sig.wallR) return; // past the edge
      if (
        phys.ray(
          b.x,
          b.y,
          b.z,
          b.vx / hypot3(b.vx, b.vy, b.vz),
          b.vy / hypot3(b.vx, b.vy, b.vz),
          b.vz / hypot3(b.vx, b.vy, b.vz),
          q * hypot3(b.vx, b.vy, b.vz),
          b.t,
          b.r,
          b.skip,
        ) <
        q * hypot3(b.vx, b.vy, b.vz) - 0.01
      )
        return; // something real comes first
      b.x += b.vx * q;
      b.y += b.vy * q;
      b.z += b.vz * q;
      phys.bounce(b, { nx, ny, nz, d: b.r, s: '', p: null, m: null }, 0, null);
      endSig(b, sim, p, 'bounces');
    },
  },
  {
    // Into one hole and out of another: at the spot you point at, straight away from that surface, as fast as it was. It starts AT the
    // surface, so that is no bounce and does not count as hitting it. Never into or right over a bin, or landing in one would be a present.
    id: 'portal',
    name: 'Portal',
    say: 'In here, and out where you aim',
    start(b, sim, p, i) {
      const ph = sim.phys,
        t = sim.t,
        eye = { x: p.x, y: p.y + 1.6, z: p.z },
        o = fitAim(ph, eye, { x: i.ax / AIM, y: i.ay / AIM, z: i.az / AIM }, b.r, t),
        w = ph.near(o.x, o.y, o.z, t, null, true);
      if (w.d > b.r + 0.06 || w.m) return 'sky'; // nothing there to come out of, or something that moves
      const k = b.r + 0.02 - w.d,
        x = o.x + w.nx * k,
        y = o.y + w.ny * k,
        z = o.z + w.nz * k;
      if (y < ph.seaY + b.r || ph.near(x, y, z, t, null, true).d < b.r) return 'room';
      const { nx, ny, nz } = ph.hit; // in a corner: away from what is nearest now
      // you or the ball must be able to see it: so it is on this side of every wall, and in the same town
      const sees = (q) => {
        const l = hypot3(x - q.x, y - q.y, z - q.z);
        return (
          l < 1e-6 || ph.ray(q.x, q.y, q.z, (x - q.x) / l, (y - q.y) / l, (z - q.z) / l, l, t, 0, 'crew') >= l - 1e-6
        );
      };
      if (hypot3(x - p.x, y - eye.y, z - p.z) > T.sig.portalFar) return 'far';
      if (!sees(eye) && !sees(b)) return 'room';
      for (const c of ph.cols)
        if (
          c.t === 'cup' &&
          hypot2(x - c.x, z - c.z) < c.rad + b.r &&
          y > c.y - c.hy - 0.1 &&
          y < c.y + c.hy + T.sig.portalBin
        )
          return 'bin';
      const v = hypot3(b.vx, b.vy, b.vz),
        out = { tx: x, ty: y, tz: z, nx, ny, nz, v };
      b.x = x;
      b.y = y;
      b.z = z;
      still(b);
      b.vx = nx * v;
      b.vy = ny * v;
      b.vz = nz * v;
      return out;
    },
    tick(b, sim, p) {
      endSig(b, sim, p, 'done');
    },
  },
  {
    // On a rope from a point straight above it. It goes round and round that point as fast as it was. What it hits it bounces off, and
    // swings on from there. k0 k1 k2: the point. sigV: how fast. sigN: -1 when it was let go by hand
    id: 'anchor',
    name: 'Anchor',
    say: 'It swings on a rope. Press again to let go',
    start(b, sim, p) {
      const l = min(T.sig.ropeL, sim.phys.ray(b.x, b.y, b.z, 0, 1, 0, T.sig.ropeL + 0.1, sim.t, 0, b.skip) - 0.1);
      if (l < T.sig.ropeMin) return 'room';
      const v = hypot3(b.vx, b.vy, b.vz);
      if (v < 1) return 'slow';
      if (hypot2(b.vx, b.vz) < v * 0.03) {
        // straight up or down: off to where you look
        b.vx = sin(p.look) * v;
        b.vz = cos(p.look) * v;
      }
      b.wx = b.wy = b.wz = 0;
      b.k0 = b.x;
      b.k1 = b.y + l;
      b.k2 = b.z;
      b.kn = 1;
      b.sigV = v;
      b.sigT = T.sig.ropeT;
      return { tx: b.k0, ty: b.k1, tz: b.k2, l };
    },
    again(b) {
      b.sigN = -1;
    },
    bounce(b) {
      b.sigV = hypot3(b.vx, b.vy, b.vz);
    },
    tick(b, sim, p, dt, phys) {
      if (b.sigN < 0) return void endSig(b, sim, p, 'press');
      if ((b.sigT -= dt) <= 0) return void endSig(b, sim, p, 'time');
      const x = b.x - b.k0,
        y = b.y - b.k1,
        z = b.z - b.k2,
        l = hypot3(x, y, z),
        [ux, uy, uz] = [x / l, y / l, z / l],
        q = b.vx * ux + b.vy * uy + b.vz * uz,
        [sx, sy, sz] = [b.vx - ux * q, b.vy - uy * q, b.vz - uz * q], // the rope takes what pulls on it
        s = hypot3(sx, sy, sz);
      if (l < 0.2 || b.sigV < 1 || s < 0.05) return void endSig(b, sim, p, 'hit');
      const v = b.sigV,
        [tx, ty, tz] = [sx / s, sy / s, sz / s],
        c = cos((v * dt) / l),
        n = sin((v * dt) / l),
        [mx, my, mz] = [b.k0 + l * (ux * c + tx * n), b.k1 + l * (uy * c + ty * n), b.k2 + l * (uz * c + tz * n)],
        [dx, dy, dz] = [mx - b.x, my - b.y, mz - b.z],
        d = hypot3(dx, dy, dz) || 1e-9;
      b.vx = tx * v;
      b.vy = ty * v;
      b.vz = tz * v;
      // something, or the sea, in the way: an ordinary tick, with an ordinary bounce
      if (my < phys.seaY + b.r) return;
      if (phys.ray(b.x, b.y, b.z, dx / d, dy / d, dz / d, d, b.t + dt, b.r, b.skip) < d) return;
      if (phys.near(mx, my, mz, b.t + dt, b.skip, true).d < b.r + 0.004) return;
      b.x = mx;
      b.y = my;
      b.z = mz;
      b.vx = v * (tx * c - ux * n);
      b.vy = v * (ty * c - uy * n);
      b.vz = v * (tz * c - uz * n);
      return true;
    },
  },
  {
    // It flies its own path backwards, faster than it came, and into your hand wherever you are by then.
    // While it waits it notes where it was: at every bounce and three times a second. k0..: x y z and when. sigV: the moment it is back at
    id: 'rewind',
    name: 'Rewind',
    say: 'It flies its whole path back into your hand',
    track(b) {
      if (b.kn && b.t - b['k' + (b.kn * 4 - 1)] < 0.04) return;
      if (b.kn === PLACES) {
        // full: forget the oldest, but not where it was thrown from
        for (let n = 4; n < PLACES * 4 - 4; n++) b['k' + n] = b['k' + (n + 4)];
        b.kn--;
      }
      const o = b.kn++ * 4;
      b['k' + o] = b.x;
      b['k' + (o + 1)] = b.y;
      b['k' + (o + 2)] = b.z;
      b['k' + (o + 3)] = b.t;
    },
    step(b) {
      if (b.kn && b.t - b['k' + (b.kn * 4 - 1)] > 0.33) this.track(b);
    },
    start(b, sim, p, i) {
      if (b.kn > 1 && b.t - b['k' + (b.kn * 4 - 1)] < 0.04) b.kn--;
      this.track(b);
      b.sigV = b['k' + (b.kn * 4 - 1)];
      b.sigT = 1;
      this.push(b, p);
    },
    push(b, p, i, sim) {
      const h = reachOf(p);
      b.k0 = h.x;
      b.k1 = h.y;
      b.k2 = h.z;
      if (sim && (b.sigT <= 0 || (b.kn < 3 && catchDist(p, b) < 0.35))) catchBall(sim, p, b, 0);
    },
    tick(b, sim, p, dt, phys) {
      const was = [b.x, b.y, b.z];
      b.sigV -= dt * T.sig.backV;
      while (b.kn > 2 && b.sigV <= b['k' + (b.kn * 4 - 5)]) b.kn--;
      const o = b.kn * 4 - 8,
        t0 = b['k' + (o + 3)],
        t1 = b['k' + (o + 7)],
        s = b.kn > 1 ? clamp((b.sigV - t0) / max(1e-6, t1 - t0)) : 0,
        go = (n) => (b.kn > 1 ? b['k' + (o + n)] + (b['k' + (o + 4 + n)] - b['k' + (o + n)]) * s : b['k' + n]);
      b.x = go(0);
      b.y = go(1) + (b.kn > 1 ? T.ball.gravity * b.grav * 0.5 * (t1 - t0) * (t1 - t0) * s * (1 - s) : 0);
      b.z = go(2);
      if (b.kn < 3) {
        // you may have run a long way since. It comes after you, but it does not jump there
        const far = hypot3(b.x - was[0], b.y - was[1], b.z - was[2]),
          k = min(1, (T.sig.backMax * dt) / max(far, 1e-9));
        b.x = was[0] + (b.x - was[0]) * k;
        b.y = was[1] + (b.y - was[1]) * k;
        b.z = was[2] + (b.z - was[2]) * k;
        if (b.sigV <= b.k3) b.sigT -= dt; // it should be there by now. After a second it is, whatever was in the way
      }
      clear(b, phys, b.t);
      b.vx = (b.x - was[0]) / dt;
      b.vy = (b.y - was[1]) / dt;
      b.vz = (b.z - was[2]) / dt;
      return true;
    },
  },
  {
    // Straight through the first thing in its way, and out on the other side. Only if there is ground there, and open sky, or a roof if there
    // is one here: it must not end up inside a house, or outside the chapel. What it cannot get through it bounces off, and tries the next. sigN: 1 waiting, 2 inside. sigT: how long still
    id: 'ghost',
    name: 'Ghost',
    say: 'Goes through the first thing it hits',
    auto: true,
    start(b) {
      b.sigN = 1;
      b.sigT = T.sig.ghostT;
    },
    tick(b, sim, p, dt, phys) {
      if (b.sigN === 2) {
        const h = min(dt, b.sigT);
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.z += b.vz * h;
        b.sigT -= dt;
        if (b.sigT <= 0) endSig(b, sim, p, 'done');
        return true;
      }
      if ((b.sigT -= dt) <= 0) return void endSig(b, sim, p, 'time');
      const v = hypot3(b.vx, b.vy, b.vz),
        l = v * dt + 0.03;
      if (v < 2) return;
      const [ux, uy, uz] = [b.vx / v, b.vy / v, b.vz / v],
        a = phys.ray(b.x, b.y, b.z, ux, uy, uz, l, b.t, b.r, b.skip);
      if (a >= l) return;
      const w = phys.near(b.x + ux * (a + 0.01), b.y + uy * (a + 0.01), b.z + uz * (a + 0.01), b.t, b.skip, true);
      if (w.nx * ux + w.ny * uy + w.nz * uz > -0.25) return; // only grazing it
      const sky = (x, y, z, t) => phys.ray(x, y, z, 0, 1, 0, 40, t, 0, 'crew') >= 40,
        open = sky(b.x, b.y, b.z, b.t);
      for (let s = a + 0.15; s < T.sig.ghostFar; s += 0.15) {
        const x = b.x + ux * s,
          y = b.y + uy * s,
          z = b.z + uz * s,
          t = b.t + s / v;
        if (y < phys.seaY + b.r) return;
        if (phys.near(x, y, z, t, b.skip, true).d < b.r + 0.03) continue;
        if (sky(x, y, z, t) !== open || phys.ray(x, y, z, 0, -1, 0, 30, t, 0, 'crew') >= 30) continue;
        b.sigN = 2;
        b.sigT = s / v;
        if (sim && p) sim.emit(p, 'sigturn', { id: this.id, n: 1, x: b.x + ux * a, y: b.y + uy * a, z: b.z + uz * a });
        return this.tick(b, sim, p, dt, phys);
      }
    },
  },
  {
    // A right angle in the air, to whichever side of its path you point. Only the way over the ground turns: it is exactly as fast as it was,
    // and goes on rising or falling
    id: 'corner',
    name: 'Corner',
    say: 'A sharp right-angle turn, to the side you point at',
    start(b, sim, p, i) {
      const { vx, vz, wx, wz } = b;
      if (hypot2(vx, vz) < T.sig.cornerMin) return 'slow';
      // 1: the way (vz, -vx), -1: the other
      const s = (i.ax / AIM - b.x) * vz - (i.az / AIM - b.z) * vx < 0 ? -1 : 1;
      b.vx = s * vz;
      b.vz = -s * vx;
      b.wx = s * wz;
      b.wz = -s * wx;
      return { ox: vx, oz: vz, nx: b.vx, nz: b.vz };
    },
    tick(b, sim, p) {
      endSig(b, sim, p, 'done');
    },
  },
  {
    // It bounces off nothing: the surface it hit last is there again for an instant, turned to meet it. Not yet bounced: a floor.
    // k0 k1 k2: which way that surface faced
    id: 'echo',
    name: 'Echo',
    say: 'It bounces once more off thin air, as it last did',
    track(b, e) {
      if (!e) return;
      [b.k0, b.k1, b.k2] = e.n;
      b.kn = 1;
    },
    start(b, sim) {
      let [nx, ny, nz] = b.kn ? [b.k0, b.k1, b.k2] : [0, 1, 0],
        v = b.vx * nx + b.vy * ny + b.vz * nz;
      // on its way from that side: then it is met from the other
      if (v > 1) [nx, ny, nz, v] = [-nx, -ny, -nz, -v];
      // hanging at the top, or only just leaving: it still gets a knock worth having
      const more = max(0, v + T.sig.echoV);
      b.vx -= nx * more;
      b.vy -= ny * more;
      b.vz -= nz * more;
      sim.phys.bounce(b, { nx, ny, nz, d: b.r, s: '', p: null, m: null }, 0, null);
      return { nx, ny, nz };
    },
    tick(b, sim, p) {
      endSig(b, sim, p, 'done');
    },
  },
];
export const sigIndex = (id) =>
  Math.max(
    0,
    SIGS.findIndex((s) => s.id === id),
  );
/**
 * Who sits in this place: { stats: { arm, aim, hands, speed, jump, spin }, sig: 'swap', height: 1.74 }. Right after sim.join. Empties the
 * meter. Height, in metres, only says where the hand is that throws: reach and the body that walks and climbs are the same for everybody
 */
export function setPlayer(sim, slot, o = {}) {
  lend(sim, slot, null); // somebody else now: nothing of the last one stays
  const p = setStats(sim.players[slot], o.stats);
  p.tall = clamp(+o.height || 1.74, 0.8, 2.3);
  p.sig = sigIndex(o.sig);
  p.meter = p.sigOn = 0;
  combine(p, sim.balls[slot]);
  return p;
}
/** start the move that waits in this ball */
function begin(b, sim, p, i) {
  const o = SIGS[b.sigR].start(b, sim, p, i);
  if (typeof o === 'string') return o;
  b.sig = b.sigR;
  b.sigR = 0;
  return o;
}
/** launchFrom calls this last */
export function sigLaunch(b, aim) {
  const M = SIGS[b.sigR];
  if (M.track) {
    b.kn = 0;
    M.track(b);
  }
  if (!M.auto) return;
  M.start(b, null, null, null, aim);
  b.sig = b.sigR;
  b.sigR = 0;
}
/** the ball has just left the hand of p for real: pay, and tell */
export function sigThrown(sim, p, b) {
  if (!p.sigOn) return;
  const M = SIGS[p.sig],
    at = { id: M.id, x: b.x, y: b.y, z: b.z };
  p.sigOn = p.meter = 0;
  sim.emit(p, 'sigthrow', { ...at, auto: !!M.auto });
  if (b.sig) sim.emit(p, 'sig', M.id === 'giant' ? { ...at, r: b.r0 * T.sig.giantBig } : at);
}
const STEER = sigIndex('steer'),
  RUNS = { vault: 1, mantle: 1, wallrun: 1, walljump: 1, slide: 1 };
/** while you steer the ball, the stick is not for your legs */
export const legs = (b, i) => (b.sig === STEER ? { ...i, mx: 0, mz: 0 } : i);
function fill(sim, p, much) {
  if (!p.sig || p.meter >= 1 || much <= 0) return;
  p.meter += much;
  if (p.meter > 1 - 1e-9) {
    p.meter = 1;
    sim.emit(p, 'sigready', { id: SIGS[p.sig].id });
  }
}
/** after the hands, once a tick: fill the meter with what just happened, and see to the button */
export function stepSig(sim, p, b, i) {
  const S = T.sig;
  for (let n = 0, l = sim.events.length; n < l; n++) {
    const e = sim.events[n];
    if (e.slot !== p.slot) continue;
    if (e.type === 'catch' && !e.loose && b.n > 0 && !b.tossed)
      fill(sim, p, S[e.grade] + S.bounce * min(3, b.n) + (e.grade === 'snatched' ? S.stretch : 0));
    else if (RUNS[e.type] && b.mode === BALL.FLY && !b.tossed) {
      const q = max(0, min(S.parkour, S.parkourMax - b.sigP));
      b.sigP += q;
      fill(sim, p, q);
    }
  }
  const hit = (i.b & BTN.SIG) !== 0 && !(p.prev & BTN.SIG);
  if (b.mode === BALL.HAND) {
    if (b.sig) endSig(b, sim, p, 'catch'); // it was somebody else's a moment ago (share.js)
    if (hit && !p.thr && p.sig && (p.sigOn || p.meter >= 1)) {
      p.sigOn = p.sigOn ? 0 : 1;
      b.kn = b.sigN = 0;
      sim.emit(p, p.sigOn ? 'sigarm' : 'sigoff', { id: SIGS[p.sig].id });
    }
    if (p.sigOn && SIGS[p.sig].id === 'pinball' && (i.b & BTN.ABILITY) !== 0 && !(p.prev & BTN.ABILITY)) {
      // the fourth mark takes the place of the first
      const n = b.sigN++ % 3,
        o = n * 3,
        to = fitAim(sim.phys, reachOf(p), { x: i.ax / AIM, y: i.ay / AIM, z: i.az / AIM }, b.r, sim.t);
      b['k' + o] = to.x;
      b['k' + (o + 1)] = to.y;
      b['k' + (o + 2)] = to.z;
      b.kn = max(b.kn, n + 1);
      sim.emit(p, 'sigmark', { id: 'pinball', n: n + 1, x: b['k' + o], y: b['k' + (o + 1)], z: b['k' + (o + 2)] });
    }
    combine(p, b);
    return;
  }
  if (b.mode !== BALL.FLY || b.wet) {
    if (b.sig) endSig(b, sim, p, b.wet ? 'wet' : 'lost');
    b.sigR = 0; // too late for it
    return;
  }
  if (b.sig) {
    const M = SIGS[b.sig];
    M.push?.(b, p, i, sim);
    if (hit) M.again?.(b);
  } else if (hit && b.sigR && !b.tossed) {
    const at = { id: SIGS[b.sigR].id, x: b.x, y: b.y, z: b.z },
      o = begin(b, sim, p, i);
    sim.emit(p, typeof o === 'string' ? 'signo' : 'sig', typeof o === 'string' ? { ...at, why: o } : { ...at, ...o });
  }
}
