// How a body moves: running, jumping, stairs, walls, and everything you do because you ran at something.
//
// movePlayer(sim, p, i, dt): p is a player from state.js, i is their input this tick. Changes p only. Depends only on p, i,
// the world (sim.phys at time sim.t) and T.move / T.parkour, and uses only dmath, so every computer gets the same answer.
//
// The body is an upright capsule that floats one step above the ground. The capsule meets walls; a separate probe finds the ground.
// So kerbs and stairs never touch the capsule and cannot trip, launch or stop you. On stairs the height comes from an average over
// about a stride in the direction of travel, which turns steps into a ramp without lagging behind (lag would sink the feet).
//
// The rules of parkour, one line each, so a player can learn them:
//   VAULT    run at something low (T.parkour.vaultHigh) and thin: over it, keeping your speed
//   MANTLE   run at something low and deep, or meet a ledge within reach in the air, or sprint at one: up onto it
//   WALLRUN  in the air after a jump, moving along a wall and leaning into it
//   WALLJUMP jump while on a wall, or just after leaving it
//   SLIDE    press slide while running. Jump out of it and you keep the speed
//   HANG     in the air, pushing at an edge you cannot stand on: hold it. Along it, up if there is room, jump off, slide lets go
//   ROLL     land hard while moving. Standing still you just take it (LAND)
// None of the first three starts by itself while you are about to catch a ball, nor when steered by FACE (kids, calling a shot).
import { define, T } from '../tuning.js';
import { MOVE, BALL } from './state.js';
import { BTN, YAW } from './input.js';
import {
  sin,
  cos,
  hypot2,
  hypot3,
  damp,
  exp,
  angleDiff,
  atan2,
  sqrt,
  abs,
  min,
  max,
  clamp,
  lerp,
  smooth,
  TAU,
} from './dmath.js';
import { k as stat } from './stats.js';
import { HANG, OUT } from './holds.js';
define(
  'move',
  'Movement',
  {
    run: [6.2, 2, 14, 'Run speed', 'm/s'],
    sprint: [8.4, 2, 18, 'Sprint speed', 'm/s'],
    aim: [2.6, 0, 8, 'Speed while winding up', 'm/s'],
    crouch: [2.2, 0.5, 8, 'Speed when crouching', 'm/s'],
    kick: [1.3, 0, 5, 'Speed of the very first step', 'm/s'],
    accel: [34, 5, 100, 'Pick up speed', 'm/s2'],
    sprintAccel: [6.5, 1, 40, 'Build up to a sprint', 'm/s2'],
    brake: [36, 5, 120, 'Stop', 'm/s2'],
    ease: [13, 2, 60, 'Slow down to a lower speed', 'm/s2'],
    pivot: [54, 10, 160, 'Turn round', 'm/s2'],
    carve: [11, 1, 30, 'Bend a run without losing speed', 'rad/s'],
    uphill: [0.3, 0, 1, 'How much a climb slows you'],
    airAccel: [17, 0, 60, 'Steer in the air', 'm/s2'],
    airDrag: [1.4, 0, 8, 'Slow down in the air with nothing pressed', '/s'],
    jump: [5.9, 1, 14, 'Jump', 'm/s'],
    gravity: [17, 2, 60, 'Gravity going up', 'm/s2'],
    fall: [25, 2, 80, 'Gravity coming down', 'm/s2'],
    cut: [46, 2, 120, 'Gravity when jump is let go early', 'm/s2'],
    hang: [0.62, 0.1, 1, 'Gravity at the top of a jump, times'],
    terminal: [24, 5, 60, 'Fastest fall', 'm/s'],
    coyote: [0.11, 0, 0.4, 'Late jump allowed', 's'],
    buffer: [0.14, 0, 0.4, 'Early jump allowed', 's'],
    radius: [0.27, 0.1, 0.42, 'Body radius', 'm'],
    height: [1.74, 1, 2.4, 'Body height', 'm'],
    lowHeight: [0.98, 0.5, 2, 'Body height in a slide', 'm'],
    step: [0.42, 0, 1, 'Highest step', 'm'],
    airStep: [0.2, 0, 0.6, 'Highest step in the air', 'm'],
    steep: [0.62, 0, 1, 'Too steep to stand on below (1 is flat)'],
    settle: [0.035, 0.005, 0.2, 'Smoothing over steps', 's'],
    stride: [0.085, 0, 0.3, 'How far ahead stairs are averaged', 's'],
    turn: [15, 1, 40, 'Turn the body', '/s'],
    hard: [8.6, 2, 30, 'A hard landing falls faster than', 'm/s'],
    landT: [0.24, 0, 1, 'Time to recover from a hard landing', 's'],
    rollT: [0.46, 0.1, 1.5, 'Time a roll takes', 's'],
    slidePush: [1.9, 0, 8, 'Speed a slide adds', 'm/s'],
    slideMax: [10.2, 4, 20, 'Fastest slide start', 'm/s'],
    slideMin: [4.2, 1, 12, 'Slowest run that can slide', 'm/s'],
    slideEnd: [2.6, 0, 8, 'A slide ends below', 'm/s'],
    slideDrag: [4.6, 0, 30, 'Friction in a slide', 'm/s2'],
    slideHill: [13, 0, 40, 'Pull of a slope in a slide', 'm/s2'],
    slideTurn: [1.7, 0, 10, 'Steer in a slide', 'rad/s'],
    slideRest: [0.7, 0, 4, 'Time before a slide pushes again', 's'],
  },
  { sim: true },
);
define(
  'parkour',
  'Parkour',
  {
    on: [true, 'bool', 'Vault, mantle and wall run by yourself'],
    angle: [50, 10, 85, 'How squarely you must run at it', 'deg'],
    speed: [3.4, 0, 10, 'Slowest run that starts it', 'm/s'],
    vaultHigh: [1.22, 0.4, 2, 'Highest vault', 'm'],
    vaultDeep: [1.15, 0.2, 3, 'Deepest vault', 'm'],
    vaultPace: [5.4, 1, 12, 'Slowest vault', 'm/s'],
    ahead: [0.11, 0, 0.5, 'Take off this long before it', 's'],
    reach: [2.05, 0.6, 3, 'Highest ledge above your feet', 'm'],
    mantleT: [0.15, 0.02, 1, 'Mantle: shortest', 's'],
    mantleUp: [0.2, 0, 1, 'Mantle: longer per metre', 's/m'],
    wallSpeed: [6.9, 2, 14, 'Wall run speed', 'm/s'],
    wallMin: [3.6, 0, 10, 'Slowest wall run', 'm/s'],
    wallTime: [1.05, 0.1, 4, 'Longest wall run', 's'],
    wallLift: [1.7, 0, 6, 'Rise at the start of a wall run', 'm/s'],
    wallFall: [5.2, 0, 25, 'Gravity on a wall', 'm/s2'],
    wallLean: [0.14, 0, 0.9, 'How much you must lean into it'],
    wallOut: [4.4, 0, 12, 'Wall jump: away', 'm/s'],
    wallUp: [5.9, 0, 12, 'Wall jump: up', 'm/s'],
    wallFree: [0.3, 0, 1, 'Wall jump: time before you can steer back', 's'],
    wallLate: [0.16, 0, 0.5, 'Late wall jump allowed', 's'],
    hangAlong: [1.75, 0, 5, 'Hanging: along the edge', 'm/s'],
    hangSquare: [0.6, 0, 0.95, 'Hanging: how squarely you must push at the edge'],
    hangBack: [0.22, 0, 1, 'Hanging: pull back this long to let go', 's'],
    hangRest: [0.35, 0, 1, 'Time after letting go before hands hold again', 's'],
    calm: [2.5, 0, 8, 'Leave me alone when my ball is this close', 'm'],
  },
  { sim: true },
);
// what this player is good at (stats.js): 6 is an ordinary player and changes nothing
const runOf = (p) => T.move.run * stat(p.sSpeed, 'speed'),
  sprintOf = (p) => T.move.sprint * stat(p.sSpeed, 'speed');
const PR = 0.12, // radius of the ground probe: wide enough not to fall into cracks
  MASK = 'feet'; // people are not walls: they are kept apart softly. And nobody stands on a cable

// ---------- asking the world ----------
// phys.near answers into one shared object, so everything here copies out what it needs straight away.
/**
 * The nearest thing within half a metre. phys.near(…, close) never sees further than that and then says d = 0.5, which is no distance at
 * all: here it is 9. Anything that compares a distance or reads a normal must ask this one. Only probes that walk along use near itself
 */
function by(ph, x, y, z, t) {
  const h = ph.near(x, y, z, t, MASK, true);
  if (h.s === null) h.d = 9;
  return h;
}
/**
 * Is the nearest thing flat ground straight below? Then a small ball sinking to it stays inside the empty ball around (…, c, …), so it
 * cannot touch anything on the way: the same answer as going down step by step, for a third of the price
 */
function level(h, c) {
  if (h.s === null || !(h.ny > 0.999999)) return false;
  G.is = 1;
  G.nx = G.nz = G.lx = G.lz = 0;
  G.ny = G.lean = 1;
  G.y = c - h.d;
  G.m = !!h.m;
  G.mx = h.m ? h.m.vx : 0;
  G.my = h.m ? h.m.vy : 0;
  G.mz = h.m ? h.m.vz : 0;
  return true;
}
/** what is under (x, z), starting a probe at height y. -> G.is: 0 nothing within `far`, 1 ground, 2 the probe started inside something */
const G = { is: 0, lean: 1, lx: 0, lz: 0, y: 0, nx: 0, ny: 1, nz: 0, mx: 0, my: 0, mz: 0, m: false };
function drop(ph, t, x, y, z, far, r = PR, peek = 0) {
  // One look from lower down, where near() reaches the floor. The whole way of the probe must lie inside the ball it found empty
  if (peek && peek < y) {
    const h = ph.near(x, peek, z, t, MASK, true);
    if (h.d > y - peek + r && level(h, peek)) return G;
  }
  const end = y - far;
  let c = y;
  for (let k = 0; k < 40; k++) {
    const h = ph.near(x, c, z, t, MASK, true),
      d = h.d - r;
    if (d >= -0.02 && level(h, c)) {
      if (G.y < end - r) break;
      return G;
    }
    if (d < 0.003) {
      // a wall beside the probe is not ground: keep going down past it
      if (abs(h.ny) < 0.2 && h.d > 0) {
        c -= 0.09;
        if (c < end) break;
        continue;
      }
      if ((k === 0 && d < -0.02) || h.ny < 0) {
        G.is = 2;
        G.ny = h.ny;
        return G;
      }
      G.is = 1;
      G.nx = h.nx;
      G.ny = h.ny;
      G.nz = h.nz;
      G.m = !!h.m;
      G.mx = h.m ? h.m.vx : 0;
      G.my = h.m ? h.m.vy : 0;
      G.mz = h.m ? h.m.vz : 0;
      // Straight below the middle: exact on a slope. On the edge of a step the middle hangs over nothing, or over the step below,
      // and the ball only leans on the corner: then its belly is the height, and the ground counts as level
      c -= min(0, d) / max(h.ny, 0.35);
      let e = h.d - min(0, d),
        real = false;
      for (let n = 0; n < 6 && e < r * 3.2; n++) {
        const q = ph.near(x, c - e, z, t, MASK, true);
        if (q.d < 0.003) {
          real = q.nx * G.nx + q.ny * G.ny + q.nz * G.nz > 0.97;
          break;
        }
        e += q.d;
      }
      G.y = c - (real || e < r * 1.5 ? e : r);
      G.lean = G.ny;
      G.lx = G.nx;
      G.lz = G.nz;
      if (!real) {
        G.nx = G.nz = 0;
        G.ny = 1;
      }
      return G;
    }
    c -= max(d, 0.02);
    if (c < end) break;
  }
  G.is = 0;
  G.y = end;
  G.nx = G.nz = 0;
  G.ny = 1;
  G.m = false;
  return G;
}
/** is there room for a body with its feet at y? r a little less than the real radius, so touching a wall is fine */
function room(ph, t, x, y, z, high, r = T.move.radius - 0.05, from = 0.3) {
  for (let h = from + r; ; h += 0.36) {
    const c = min(h, high - r);
    if (by(ph, x, y + c, z, t).d < r) return false;
    if (c >= high - r) return true;
  }
}
const ROOM = 2.4;
/** how high over (x, y, z) the lowest thing is that a head would touch: 2.4 if there is nothing up to there, 0 if (x, z) is in a wall */
function over(ph, t, x, y, z) {
  const r = 0.12;
  for (let c = 1.2, i = 0; c < ROOM && i < 40; i++) {
    const h = by(ph, x, y + c, z, t);
    if (h.d < 0.02 && c === 1.2) return 0;
    if (h.d < r + 0.005 && h.ny < -0.3) return min(ROOM, c + h.d);
    c += max(0.05, min(0.5, h.d) - r); // it sees no further than half a metre
  }
  return ROOM;
}
/** p.room and p.roomA: for whoever is taller than the body that walks, so that they can duck. It changes nothing about how they move */
export function headroom(sim, p) {
  if (!(p.tall > T.move.height)) return;
  const s = hypot2(p.vx, p.vz);
  p.room = p.roomA = over(sim.phys, sim.t, p.x, p.y, p.z) || ROOM;
  if (s < 0.3) return;
  const far = max(0.5, s * 0.25),
    n = Math.ceil(far / 0.3); // close enough together not to step over a beam
  for (let k = 1; k <= n; k++) {
    const d = (far * k) / n / s,
      a = over(sim.phys, sim.t, p.x + p.vx * d, p.y, p.z + p.vz * d);
    if (a < T.move.height - 0.05) return; // lower than that nobody gets in: it is a wall
    p.roomA = min(p.roomA, a);
  }
}
/** push the body out of everything, and take away the speed it had into it. Returns how deep it still is */
const hits = new Float64Array(8 * 4);
const B = { n: 0, head: 0, moved: 0 };
function collide(ph, t, p, lift) {
  const M = T.move,
    r = M.radius,
    lo = lift + r,
    hi = max(lo, lerp(M.height, M.lowHeight, p.low) - r),
    N = max(1, Math.ceil((hi - lo) / 0.42));
  let left = 0,
    budget = 0.19; // the furthest one tick may push you, so nothing ever flings anybody. Moving things may
  B.n = B.head = B.moved = 0;
  for (let it = 0; it < 6; it++) {
    let pen = 1e-5,
      nx = 0,
      nz = 0,
      nh = 1,
      mx = 0,
      mz = 0,
      ms = false;
    left = 0;
    for (let k = 0; k <= N; k++) {
      const h = by(ph, p.x, p.y + lo + ((hi - lo) * k) / N, p.z, t),
        d = r - h.d;
      if (d <= pen) {
        if (h.d > r + 0.45 && k < N - 1) k++; // nothing near the next one either
        continue;
      }
      const w = hypot2(h.nx, h.nz);
      if (h.ny > 0.75) continue; // something low under the body: the ground probe steps onto it
      if (h.ny < -0.75 || w < 0.3) {
        if (h.ny < 0) B.head = max(B.head, d);
        continue;
      }
      pen = left = d;
      nx = h.nx / w;
      nz = h.nz / w;
      nh = w;
      ms = !!h.m;
      mx = ms ? h.m.vx : 0;
      mz = ms ? h.m.vz : 0;
    }
    if (!left) break;
    const q = min(pen / nh, pen * 2, ms ? 1 : budget);
    if (!ms) budget -= q;
    p.x += nx * q;
    p.z += nz * q;
    if (ms) B.moved = 1;
    if (B.n < 8) {
      const o = B.n++ * 4;
      hits[o] = nx;
      hits[o + 1] = nz;
      hits[o + 2] = mx;
      hits[o + 3] = mz;
    }
  }
  // twice, so that in a corner the second wall cannot push you back into the first
  for (let q = 0; q < 2; q++)
    for (let k = 0; k < B.n; k++) {
      const o = k * 4,
        nx = hits[o],
        nz = hits[o + 1],
        v = (p.vx + p.mvx - hits[o + 2]) * nx + (p.vz + p.mvz - hits[o + 3]) * nz;
      if (v < 0) {
        p.vx -= v * nx;
        p.vz -= v * nz;
      }
    }
  return left;
}
/** people keep a little apart, softly, so nobody can be shut in by a friend */
function apart(sim, p) {
  for (const o of sim.players)
    if (o !== p && o.on && abs(o.y - p.y) < 1.2) {
      const dx = p.x - o.x,
        dz = p.z - o.z,
        l = hypot2(dx, dz);
      if (l < 0.6 && l > 1e-3) {
        p.x += (dx / l) * (0.6 - l) * 0.5;
        p.z += (dz / l) * (0.6 - l) * 0.5;
      }
    }
}
/** is this spot outside where the place lets people stand? */
const spot = { x: 0, y: 0, z: 0 };
function off(sim, x, y, z) {
  if (!sim.clamp) return false;
  spot.x = x;
  spot.y = y;
  spot.z = z;
  sim.clamp(spot);
  return abs(spot.x - x) + abs(spot.z - z) > 0.01;
}

// ---------- what is in front ----------
// F describes something worth climbing: the edge your hand goes on, its height over your feet, and where you would end up.
const F = { bx: 0, by: 0, bz: 0, nx: 0, nz: 0, h: 0, d: 0, thin: false, cx: 0, cy: 0, cz: 0, air: false };
/** look along (dx, dz) for something no higher than `high` over the feet and no further than `far` from the body's middle */
function ahead(sim, p, dx, dz, far, high, lift) {
  const ph = sim.phys,
    t = sim.t,
    M = T.move,
    P = T.parkour,
    r = 0.12;
  // 1. the nearest face, at three heights
  let best = far,
    y0 = 0,
    nx = 0,
    nz = 0;
  for (let k = 0; k < 3; k++) {
    const y = p.y + lift + 0.14 + k * 0.42;
    for (let a = 0, n = 0; n < 14 && a < best; n++) {
      const h = ph.near(p.x + dx * a, y, p.z + dz * a, t, MASK, true),
        d = h.d - r;
      if (d < 0.01) {
        const w = hypot2(h.nx, h.nz);
        if (h.ny > 0.85 || h.m || w < 0.05) break; // rising ground, or something that moves
        if ((h.nx * dx + h.nz * dz) / w > -0.05) {
          // brushing past it
          a += 0.06;
          continue;
        }
        best = a;
        y0 = y;
        nx = h.nx / w;
        nz = h.nz / w;
        break;
      }
      a += max(d, 0.02);
    }
  }
  if (best >= far) return false;
  // 2. squarely enough? On the round of a post or the corner of a box the normal means little, so judge the direction to it
  const sq = -(dx * nx + dz * nz);
  if (sq < cos((P.angle * TAU) / 360)) return false;
  // 3. its top: climb up just behind the face until there is air, then feel down
  const ex = p.x + dx * (best + r + 0.035),
    ez = p.z + dz * (best + r + 0.035);
  let y = y0,
    free = false;
  for (; y < p.y + high + 0.25; y += 0.14)
    if (ph.near(ex, y, ez, t, MASK, true).d > 0.09) {
      free = true;
      break;
    }
  if (!free) return false;
  drop(ph, t, ex, y, ez, 0.5, 0.045);
  if (G.is !== 1 || G.lean < 0.45 || G.m) return false;
  const top = G.y,
    h = top - p.y;
  if (h > high || h < lift - 0.02) return false;
  // the next steps of a stair are not a ledge: it has to stand out from the ground right in front of it
  drop(ph, t, ex - dx * 0.24, top + 0.02 + PR, ez - dz * 0.24, 1.5 + PR);
  if (G.is === 1 && top - G.y < lift + 0.04) return false;
  F.bx = ex;
  F.by = top;
  F.bz = ez;
  F.nx = nx;
  F.nz = nz;
  F.h = h;
  F.d = best;
  F.air = false;
  F.thin = false;
  // 4. is it thin enough to go over? The first place past it where the ground is clearly lower, with room to pass
  if (h <= P.vaultHigh) {
    let over = 0;
    for (let q = 0.12; q <= P.vaultDeep / sq + 0.05; q += 0.13) {
      drop(ph, t, ex + dx * q, top + 0.3, ez + dz * q, 0.3 + min(0.28, h * 0.6), 0.05);
      if (G.is === 2) break;
      if (G.is === 0) {
        over = q;
        break;
      }
    }
    if (over) {
      const q = over + M.radius + 0.12,
        cx = ex + dx * q,
        cz = ez + dz * q;
      drop(ph, t, cx, top + 0.3, cz, 0.3 + h + 0.7);
      if (
        G.is !== 2 &&
        room(ph, t, ex, top, ez, 1.05, 0.16, 0.1) &&
        room(ph, t, ex + (dx * over) / 2, top, ez + (dz * over) / 2, 1.05, 0.16, 0.1) &&
        !off(sim, cx, p.y, cz)
      ) {
        // land on the ground if it is about as high as here, otherwise leave the vault in the air
        const y = G.is === 1 && G.y > p.y - 0.7 ? G.y : max(p.y - 0.25, top - 0.75);
        if (room(ph, t, cx, y, cz, M.height, M.radius - 0.01)) {
          F.thin = true;
          F.air = !(G.is === 1 && G.y > p.y - 0.7);
          F.cx = cx;
          F.cy = y;
          F.cz = cz;
          return true;
        }
      }
    }
  }
  // 5. otherwise: can you stand on it?
  return onTop(sim, ex, top, ez, dx, dz);
}
/** is there a place to stand behind the edge at (ex, top, ez), going (dx, dz)? Leaves it in F.cx, F.cy, F.cz */
function onTop(sim, ex, top, ez, dx, dz) {
  const ph = sim.phys,
    t = sim.t,
    M = T.move;
  const wide = (q) => (drop(ph, t, F.cx + dz * q, top + 0.35, F.cz - dx * q, 0.6), G.is === 1 && abs(G.y - F.cy) < 0.2);
  for (const q of [0.34, 0.22]) {
    const cx = ex + dx * q,
      cz = ez + dz * q;
    drop(ph, t, cx, top + 0.35, cz, 0.6);
    if (G.is !== 1 || G.ny < M.steep || abs(G.y - top) > 0.3 || G.m) continue;
    const cy = G.y;
    if (!room(ph, t, cx, cy, cz, M.height, M.radius - 0.01) || off(sim, cx, cy, cz)) continue;
    F.cx = cx;
    F.cy = cy;
    F.cz = cz;
    // the top of a railing is not a place to stand
    return wide(0.13) && wide(-0.13);
  }
  return false;
}
/** a catch is coming, or being tried: the body stays yours */
function catching(sim, p) {
  if (p.catchBuf > 0 || p.grab > 0) return true;
  const b = sim.balls[p.slot];
  if (b.mode !== BALL.FLY || !(b.n > 0 || b.tt > 0.35)) return false;
  const k = 0.18, // where it will be in a moment
    d = min(
      hypot3(b.x - p.x, b.y - p.y - 1.1, b.z - p.z),
      hypot3(b.x + b.vx * k - p.x, b.y + b.vy * k - p.y - 1.1, b.z + b.vz * k - p.z),
    );
  return d < T.parkour.calm;
}
/** hands that hold the body up cannot let go of a ball: a throw waits until they are free. sim.js asks this every tick */
export const handsBusy = (p) =>
  p.mode === MOVE.HANG ||
  (p.mode === MOVE.MANTLE && p.dur > 0.34) ||
  (p.mode === MOVE.ROLL && p.modeT < T.move.rollT * 0.65);
/** both hands hold the body up: they neither throw nor catch */
export const holding = (p) => p.mode === MOVE.HANG;
/** feet off the ground? Use this, not height over the ground: on stairs those differ */
export const airborne = (p) =>
  p.mode === MOVE.AIR ||
  p.mode === MOVE.WALLRUN ||
  p.mode === MOVE.VAULT ||
  p.mode === MOVE.HANG ||
  (p.mode === MOVE.MANTLE && p.by - p.ay > 0.6);

// ---------- changing what you are doing ----------
const to = (p, m) => {
  p.mode = m;
  p.modeT = 0;
};
const at = (p, o) => ({ x: p.x, y: p.y, z: p.z, nx: 0, ny: 1, nz: 0, ...o });
function takeOff(p) {
  // the speed of what you stood on comes along
  p.vx += p.mvx;
  p.vz += p.mvz;
  p.mvx = p.mvz = p.gv = p.air = p.skid = 0;
  to(p, MOVE.AIR);
}
function jump(sim, p, wx, wz) {
  const slid = p.mode === MOVE.SLIDE;
  p.vy = T.move.jump * stat(p.sJump, 'jump') + max(0, min(p.gv, 2)) * 0.35;
  takeOff(p);
  p.jumps = 1;
  p.jumpBuf = p.coyote = p.wallN = p.wallC = 0;
  sim.emit(p, 'jump', at(p, { slid }));
}
function wallJump(sim, p, wx, wz, mag) {
  const P = T.parkour,
    nx = p.wx,
    nz = p.wz,
    n = p.vx * nx + p.vz * nz;
  // keep the speed along the wall, leave it at a fixed speed, and lean towards where the stick points
  let ax = p.vx - n * nx,
    az = p.vz - n * nz;
  const along = (wx * ax + wz * az) / (hypot2(ax, az) || 1);
  if (mag > 0.3 && along < -0.3) ax = az = 0; // jumping back the way you came
  p.vx = ax + nx * P.wallOut + wx * mag * 0.8;
  p.vz = az + nz * P.wallOut + wz * mag * 0.8;
  p.vy = P.wallUp;
  p.jumpBuf = p.coyote = p.wallC = 0;
  p.wallN = 1;
  p.wallT = P.wallFree;
  p.jumps++;
  p.air = max(p.air, 0.01);
  to(p, MOVE.AIR);
  sim.emit(
    p,
    'walljump',
    at(p, { x: p.x - nx * T.move.radius, y: p.y + 0.55, z: p.z - nz * T.move.radius, nx, ny: 0, nz }),
  );
}
/** begin a vault or a mantle over whatever ahead() found */
function climb(sim, p, s, dx, dz) {
  const P = T.parkour,
    M = T.move,
    thin = F.thin,
    dist = hypot2(F.cx - p.x, F.cz - p.z);
  p.vx += p.mvx;
  p.vz += p.mvz;
  p.mvx = p.mvz = p.gv = p.skid = p.wallC = 0;
  p.ax = p.x;
  p.ay = p.y;
  p.az = p.z;
  p.bx = F.bx;
  p.by = F.by;
  p.bz = F.bz;
  p.cx = F.cx;
  p.cy = F.cy;
  p.cz = F.cz;
  p.wx = F.nx;
  p.wz = F.nz;
  p.carry = thin ? max(s, runOf(p) * 0.9) : min(s, runOf(p));
  if (thin) {
    // never so quick that the body is thrown upwards
    const ub = clamp(hypot2(F.bx - p.x, F.bz - p.z) / dist, 0.15, 0.85);
    p.dur = max(dist / max(s, P.vaultPace), (0.09 + 0.12 * max(0, F.h)) / ub);
  } else p.dur = P.mantleT + P.mantleUp * max(0, F.h);
  to(p, thin ? MOVE.VAULT : MOVE.MANTLE);
  sim.emit(p, thin ? 'vault' : 'mantle', {
    x: F.bx,
    y: F.by,
    z: F.bz,
    nx: F.nx,
    ny: 0,
    nz: F.nz,
    high: F.h,
    dur: p.dur,
    end: [F.cx, F.cy, F.cz],
  });
}
/** the way through a vault or a mantle is known beforehand: only the clock moves it */
function climbing(sim, p, i, wx, wz, mag, dt) {
  const thin = p.mode === MOVE.VAULT,
    u = min(1, p.modeT / p.dur),
    ox = p.x,
    oy = p.y,
    oz = p.z;
  if (thin) {
    // straight over at an even speed. The feet clear the top by tucking: the body itself rises less than the thing is high
    const len = hypot2(p.cx - p.ax, p.cz - p.az) || 1,
      ub = clamp(hypot2(p.bx - p.ax, p.bz - p.az) / len, 0.15, 0.85),
      peak = max(p.by - 0.28, p.ay + 0.1, p.cy + 0.02);
    p.x = lerp(p.ax, p.cx, u);
    p.z = lerp(p.az, p.cz, u);
    if (u < ub) {
      const q = 1 - u / ub;
      p.y = peak + (p.ay - peak) * q * q;
    } else {
      const q = (u - ub) / (1 - ub);
      p.y = peak + (p.cy - peak) * q * q;
    }
  } else {
    // up first, then in: the body never passes through the ledge
    const h = smooth(0, 0.8, u),
      f = smooth(0.3, 1, u);
    p.y = lerp(p.ay, p.cy, h);
    p.x = lerp(p.ax, p.cx, f);
    p.z = lerp(p.az, p.cz, f);
  }
  p.vx = (p.x - ox) / dt;
  p.vy = (p.y - oy) / dt;
  p.vz = (p.z - oz) / dt;
  p.gy = thin ? min(p.ay, p.cy) : p.cy;
  p.low = damp(p.low, thin ? 0.55 : 0.3, 14, dt);
  if (u < 1) return;
  // out of it with the speed you came in with
  const l = hypot2(p.cx - p.ax, p.cz - p.az) || 1,
    k = thin ? 1 : mag > 0.3 ? 0.85 : 0.15;
  p.vx = ((p.cx - p.ax) / l) * p.carry * k;
  p.vz = ((p.cz - p.az) / l) * p.carry * k;
  p.x = p.cx;
  p.y = p.cy;
  p.z = p.cz;
  p.jumps = p.wallN = 0;
  drop(sim.phys, sim.t, p.x, p.y + 0.4, p.z, 1, PR);
  if (G.is === 1 && p.y - G.y < 0.3) {
    p.vy = 0;
    p.gy = G.y;
    to(p, MOVE.GROUND);
  } else {
    p.vy = max(p.vy, -3);
    p.air = 0;
    p.coyote = T.move.coyote; // a jump at the end of a vault always works
    to(p, MOVE.AIR);
  }
}
// ---------- walls ----------
const W = { nx: 0, nz: 0, d: 9 };
/** a real wall beside the chest: upright, tall, and going on in the direction of travel */
function wallAt(ph, t, p, ux, uz) {
  const r = T.move.radius + 0.17;
  const h = by(ph, p.x, p.y + 0.95, p.z, t);
  if (h.d > r || abs(h.ny) > 0.2 || h.m) return false;
  W.nx = h.nx;
  W.nz = h.nz;
  W.d = h.d;
  const like = (q) => q.d < r + 0.1 && q.nx * W.nx + q.nz * W.nz > 0.9;
  return like(by(ph, p.x, p.y + 1.45, p.z, t)) && like(by(ph, p.x + ux * 0.35, p.y + 0.95, p.z + uz * 0.35, t));
}

// ---------- hanging ----------
const E = { x: 0, y: 0, z: 0, nx: 0, nz: 0, len: 0 };
const LEAP = 1.7, // how far up the hands jump to the next edge
  OVER = 5; // and how far down the other side of a wall may be
const HALF = 0.22; // half the way between the hands
/** the hands stay on the edge: the middle of the body keeps a little away from its ends */
const fitU = (u, len) => (len < HALF * 2 ? len / 2 : clamp(u, HALF, len - HALF));
/** where a body hangs from hold n, u metres along it. For whoever draws it: the point on the edge between the hands, and the wall */
export const edgeOf = (phys, p, o = {}) => (p.hold && phys.holds ? phys.holds.at(p.hold, p.holdU, o) : null);
/** in the air: is there an edge at the hands that you push towards? Never one that you only brush past */
function reachEdge(sim, p, wx, wz) {
  const ph = sim.phys,
    H = ph.holds,
    P = T.parkour;
  if (!H || p.vy > 2.5 || p.vy < -15) return false;
  // whoever jumps less high stretches further: an edge that an ordinary jump reaches is there for everybody (that jump is 1 m high)
  const k = min(1, stat(p.sJump, 'jump')),
    high = P.reach + 1 - k * k;
  let best = 9,
    n = 0,
    at = 0;
  for (const m of H.about(p.x, p.y + HANG, p.z)) {
    const u = H.along(m, p.x, p.z);
    if (u < -0.15) continue;
    H.at(m, 0, E);
    if (u > E.len + 0.15) continue;
    const v = fitU(u, E.len);
    H.at(m, v, E);
    const h = E.y - p.y,
      d = (p.x - E.x) * E.nx + (p.z - E.z) * E.nz,
      into = -(p.vx * E.nx + p.vz * E.nz),
      along = abs(p.vx * -E.nz + p.vz * E.nx);
    if (h < 1.3 || h > high + max(0, -p.vy) * 0.017 || d < 0.05 || d > 0.6 + max(0, into) * 0.05) continue;
    if (-(wx * E.nx + wz * E.nz) < P.hangSquare || into < -1) continue;
    if (along > 1.5 && into < along * 0.6) continue;
    const q = abs(h - HANG) + d + abs(u - v);
    if (q < best) {
      best = q;
      n = m;
      at = v;
    }
  }
  if (!n || catching(sim, p)) return false;
  H.at(n, at, E);
  if (!hangRoom(sim, E)) return false;
  hold(sim, p, n, at, hypot2(p.vx, p.vz));
  sim.emit(p, 'hang', { x: E.x, y: E.y, z: E.z, nx: E.nx, ny: 0, nz: E.nz, speed: p.carry, fall: p.fall });
  return true;
}
/** the list says there is room, but a bus may be standing there now */
const hangRoom = (sim, e) =>
  room(sim.phys, sim.t, e.x + e.nx * OUT, e.y - HANG, e.z + e.nz * OUT, HANG + 0.15, 0.19, 0.3);
/** round an outer corner the body goes in a bow, or it would go through it. E is where the hands go next */
const bowOf = (p) => ((E.x - p.x + p.wx * OUT) * p.wx + (E.z - p.z + p.wz * OUT) * p.wz < -0.05 ? 0.16 : 0);
/** nothing in the way between here and the next edge, E? */
function wayRound(sim, p) {
  const w = bowOf(p);
  for (const k of [0.3, 0.5, 0.7]) {
    const q = w * 4 * k * (1 - k),
      x = lerp(p.x, E.x + E.nx * OUT, k) + (p.wx + E.nx) * q,
      z = lerp(p.z, E.z + E.nz * OUT, k) + (p.wz + E.nz) * q;
    if (!room(sim.phys, sim.t, x, lerp(p.y, E.y - HANG, k), z, HANG + 0.1, 0.17, 0.3)) return false;
  }
  return true;
}
/** put the hands on hold n. The body swings there from wherever it is */
function hold(sim, p, n, u, s, round = false) {
  sim.phys.holds.at(n, u, E);
  p.hold = n;
  p.holdU = u;
  p.holdT = 0;
  p.ax = p.x;
  p.ay = p.y;
  p.az = p.z;
  const bow = round ? bowOf(p) : 0;
  p.bx = (p.wx + E.nx) * bow;
  p.bz = (p.wz + E.nz) * bow;
  p.cy = 0;
  p.wx = E.nx;
  p.wz = E.nz;
  p.carry = s;
  p.fall = max(0, -p.vy);
  p.dur = 0.09 + 0.16 * min(1, hypot3(E.x + E.nx * OUT - p.x, E.y - HANG - p.y, E.z + E.nz * OUT - p.z));
  p.vx = p.vy = p.vz = p.mvx = p.mvz = p.gv = p.air = p.skid = p.jumps = p.wallN = p.wallC = p.slideBuf = 0;
  to(p, MOVE.HANG);
  under(sim, p);
}
function under(sim, p) {
  drop(sim.phys, sim.t, E.x + E.nx * OUT, E.y - HANG + PR, E.z + E.nz * OUT, 14);
  p.gy = G.y;
}
/** where the body is, k of the way (0..1) from where it took hold to hanging still */
function hangAt(p, k, o) {
  const q = 4 * k * (1 - k);
  o.x = lerp(p.ax, E.x + E.nx * OUT, k) + p.bx * q;
  o.y = lerp(p.ay, E.y - HANG, k);
  o.z = lerp(p.az, E.z + E.nz * OUT, k) + p.bz * q;
  return o;
}
function letGo(sim, p, how) {
  p.hold = 0;
  p.holdT = T.parkour.hangRest;
  p.jumps = 1;
  p.coyote = p.slideBuf = 0;
  to(p, MOVE.AIR);
  if (how) sim.emit(p, how, at(p, {}));
}
function hanging(sim, p, wx, wz, mag, dt) {
  const P = T.parkour,
    H = sim.phys.holds;
  if (!H || !p.hold || p.hold > H.n) return letGo(sim, p, '');
  H.at(p.hold, p.holdU, E);
  // carried off by something else (a trade of places, a push)? Then the hands are no longer there
  hangAt(p, smooth(0, p.dur, p.modeT - dt), spot);
  if (hypot3(spot.x - p.x, spot.y - p.y, spot.z - p.z) > 0.3) return letGo(sim, p, '');
  let into = -(wx * E.nx + wz * E.nz) * mag,
    side = (wx * -E.nz + wz * E.nx) * mag;
  const still = p.modeT > p.dur;
  // round a corner the same stick now points somewhere else. As long as it is not moved, you go on the way you were going
  if (p.cy && mag > 0.3 && wx * p.cx + wz * p.cz > 0.9) {
    side = p.cy * mag;
    into = 0;
  } else p.cy = 0;
  p.holdT = into < -0.6 ? p.holdT + dt : 0;
  p.vx = p.vy = p.vz = 0;
  if (p.jumpBuf > 0 && into < -0.35) {
    p.hold = 0;
    p.holdT = P.hangRest;
    return wallJump(sim, p, wx, wz, mag);
  }
  if (p.slideBuf > 0 || p.holdT > P.hangBack) return letGo(sim, p, 'letgo');
  // never by itself: you press jump, and the hands go wherever there is a way
  if (still && p.jumpBuf > 0 && pullUp(sim, p)) {
    p.jumpBuf = 0;
    return;
  }
  if (still && abs(side) > 0.35 && abs(side) > into) {
    const way = side > 0 ? 1 : -1,
      want = p.holdU + side * P.hangAlong * dt,
      u = fitU(want, E.len);
    if (abs(u - p.holdU) > 1e-9) {
      const o = p.holdU;
      H.at(p.hold, u, E);
      if (hangRoom(sim, E)) {
        p.holdU = u;
        p.vx = (-E.nz * (u - o)) / dt;
        p.vz = (E.nx * (u - o)) / dt;
        p.gait += abs(u - o) / 0.7;
        p.gait -= Math.floor(p.gait);
        under(sim, p);
      } else H.at(p.hold, o, E);
    } else {
      // the end of this edge: does another one go on from here?
      const n = H.next(p.hold, way > 0 ? 1 : 0);
      if (n) {
        const u2 = H.u;
        H.at(n, 0, E);
        const v = fitU(u2 + way * 0.1, E.len);
        H.at(n, v, E);
        if (hangRoom(sim, E) && wayRound(sim, p)) {
          hold(sim, p, n, v, 0, true);
          p.cx = wx;
          p.cy = way;
          p.cz = wz;
          sim.emit(p, 'hangon', { x: E.x, y: E.y, z: E.z, nx: E.nx, ny: 0, nz: E.nz, side: way });
        } else H.at(p.hold, p.holdU, E);
      }
    }
  }
  hangAt(p, smooth(0, p.dur, p.modeT), spot);
  p.x = spot.x;
  p.y = spot.y;
  p.z = spot.z;
  p.low = damp(p.low, 0, 14, dt);
}
/** room to stand on the edge E, and a free way up to it? */
const standAbove = (sim, p) =>
  onTop(sim, E.x - E.nx * 0.035, E.y, E.z - E.nz * 0.035, -E.nx, -E.nz) &&
  room(sim.phys, sim.t, p.x, E.y - 0.3, p.z, T.move.height, 0.17);
/** the same for whoever writes on the screen what you can do */
export function canUp(sim, p) {
  if (p.mode !== MOVE.HANG || !edgeOf(sim.phys, p, E)) return false;
  return standAbove(sim, p) || overTop(sim, p) || nextUp(sim, p) > 0;
}
/** too narrow to stand on: is there ground on the other side, not too far down? Leaves the place just past it, level with the top, in F */
function overTop(sim, p) {
  const ph = sim.phys,
    t = sim.t,
    top = E.y,
    ex = E.x - E.nx * 0.035,
    ez = E.z - E.nz * 0.035;
  for (let q = 0.05; q <= T.parkour.vaultDeep; q += 0.13) {
    const x = ex - E.nx * q,
      z = ez - E.nz * q;
    drop(ph, t, x, top + 0.3, z, 0.6, 0.05);
    if (G.is === 2) return false;
    if (G.is) continue;
    const w = q + T.move.radius + 0.12,
      cx = ex - E.nx * w,
      cz = ez - E.nz * w;
    if (off(sim, cx, top, cz) || !room(ph, t, p.x, top - 0.3, p.z, T.move.height, 0.17)) return false;
    if (!room(ph, t, (ex + cx) / 2, top + 0.03, (ez + cz) / 2, T.move.height, 0.17)) return false;
    if (!room(ph, t, cx, top + 0.03, cz, T.move.height, T.move.radius - 0.01)) return false;
    drop(ph, t, cx, top + 0.3, cz, OVER);
    if (G.is !== 1) return false;
    F.cx = cx;
    F.cy = top + 0.03;
    F.cz = cz;
    return true;
  }
  return false;
}
/** no way onto this edge: the next one above it that the hands can jump to, and a free way there. Its number, with E on it and p's place along it in upU */
let upU = 0;
function nextUp(sim, p) {
  const H = sim.phys.holds,
    { x, y, z, nx, nz } = E;
  let best = 9,
    n = 0;
  for (const h of [0.6, 1.4])
    for (const m of H.about(x, y + h, z)) {
      const u = H.along(m, x, z);
      H.at(m, 0, E);
      if (E.nx * nx + E.nz * nz < 0.9 || u < -0.5 || u > E.len + 0.5) continue;
      const v = fitU(u, E.len);
      H.at(m, v, E);
      const up = E.y - y,
        d = hypot2(E.x - x, E.z - z);
      if (up < 0.25 || up > LEAP || d > 0.7 || up + d >= best) continue;
      if (!hangRoom(sim, E) || !wayRound(sim, p)) continue;
      best = up + d;
      n = m;
      upU = v;
    }
  if (n) H.at(n, upU, E);
  else H.at(p.hold, p.holdU, E);
  return n;
}
/** from hanging to standing on the edge, over it, or on to the next edge above: whatever there is room for */
function pullUp(sim, p) {
  if (!standAbove(sim, p) && !overTop(sim, p)) {
    const n = nextUp(sim, p);
    if (!n) return false;
    hold(sim, p, n, upU, 0);
    p.dur = 0.16 + 0.12 * hypot3(p.x - E.x, p.y + HANG - E.y, p.z - E.z);
    sim.emit(p, 'hang', { x: E.x, y: E.y, z: E.z, nx: E.nx, ny: 0, nz: E.nz, speed: 2, fall: 0 });
    return true;
  }
  F.bx = E.x - E.nx * 0.035;
  F.by = E.y;
  F.bz = E.z - E.nz * 0.035;
  F.nx = E.nx;
  F.nz = E.nz;
  F.h = E.y - p.y;
  F.d = 0;
  F.thin = F.air = false;
  p.hold = p.holdT = 0;
  climb(sim, p, 0, -E.nx, -E.nz);
  return true;
}

// ---------- one tick ----------
export function movePlayer(sim, p, i, dt) {
  const M = T.move,
    P = T.parkour,
    ph = sim.phys,
    t = sim.t,
    down = (b) => (i.b & b) !== 0,
    hit = (b) => down(b) && !(p.prev & b),
    face = down(BTN.FACE);
  p.look = i.yaw / YAW;
  p.pitch = i.pitch / YAW;
  // where you want to go, in the world
  const sn = sin(p.look),
    cn = cos(p.look),
    mx = i.mx / 127,
    mz = i.mz / 127,
    l = hypot2(mx, mz),
    mag = l < 0.04 ? 0 : min(1, l),
    wx = mag ? (sn * mz - cn * mx) / l : 0,
    wz = mag ? (cn * mz + sn * mx) / l : 0,
    sprint = down(BTN.SPRINT) && !p.wind && !p.thr;
  // remembered presses
  const held = p.mode === MOVE.VAULT || p.mode === MOVE.MANTLE || p.mode === MOVE.ROLL;
  if (p.mode !== MOVE.HANG) {
    p.hold = 0;
    p.holdT = max(0, p.holdT - dt);
  }
  p.jumpBuf = hit(BTN.JUMP) ? M.buffer + 1e-9 : held ? p.jumpBuf : max(0, p.jumpBuf - dt);
  p.slideBuf = hit(BTN.SLIDE)
    ? M.buffer + 1e-9
    : held || p.mode === MOVE.AIR
      ? down(BTN.SLIDE)
        ? p.slideBuf
        : 0
      : max(0, p.slideBuf - dt);
  p.slideT = max(0, p.slideT - dt);
  p.wallC = max(0, p.wallC - dt);
  p.wallT = max(0, p.wallT - dt);
  p.modeT += dt;
  if (p.mode === MOVE.VAULT || p.mode === MOVE.MANTLE) {
    climbing(sim, p, i, wx, wz, mag, dt);
    if (p.mode === MOVE.GROUND || p.mode === MOVE.AIR) {
      if (p.jumpBuf > 0) jump(sim, p, wx, wz);
      else if (p.mode === MOVE.GROUND && p.slideBuf > 0) startSlide(sim, p);
    }
    return turn(sim, p, dt, face);
  }
  if (p.mode === MOVE.HANG) {
    hanging(sim, p, wx, wz, mag, dt);
    return turn(sim, p, dt, face);
  }
  const leave = p.jumpBuf > 0 && !(p.mode === MOVE.ROLL && p.modeT < M.rollT * 0.6);
  // ---- jumping
  if (leave) {
    const g = p.mode !== MOVE.AIR && p.mode !== MOVE.WALLRUN;
    if ((g || p.coyote > 0) && (p.low < 0.3 || room(ph, t, p.x, p.y, p.z, M.height))) jump(sim, p, wx, wz);
    else if (p.mode === MOVE.WALLRUN || p.wallC > 0) wallJump(sim, p, wx, wz, mag);
    else if (p.mode === MOVE.AIR && p.air > 0.12 && P.on && !face) {
      // beside a wall, not running on it: still a wall jump, unless the ground is so close that you meant a normal one
      const h = by(ph, p.x, p.y + 0.8, p.z, t);
      if (
        h.d < M.radius + 0.24 &&
        abs(h.ny) < 0.2 &&
        !h.m &&
        !(p.vy < 0 && p.y - p.gy < 0.5) &&
        !(p.wallN && h.nx * p.wx + h.nz * p.wz > 0.7)
      ) {
        p.wx = h.nx;
        p.wz = h.nz;
        wallJump(sim, p, wx, wz, mag);
      }
    }
  }
  // ---- how fast, in which direction
  let s = hypot2(p.vx, p.vz);
  const ground = p.mode !== MOVE.AIR && p.mode !== MOVE.WALLRUN;
  if (ground) {
    p.coyote = M.coyote;
    p.jumps = p.wallN = p.air = 0;
    if (p.slideBuf > 0 && p.mode !== MOVE.SLIDE && p.mode !== MOVE.ROLL && s > M.slideMin && !p.wind && !face)
      startSlide(sim, p);
    if (p.mode === MOVE.SLIDE) sliding(p, wx, wz, mag, down(BTN.SLIDE), dt);
    else if (p.mode === MOVE.ROLL) {
      const k = max(s, runOf(p) * 0.8) / (s || 1);
      if (s > 0.1) {
        p.vx *= k;
        p.vz *= k;
        if (mag) bend(p, wx, wz, 3 * dt);
      }
      if (p.modeT >= M.rollT) to(p, MOVE.GROUND);
    } else {
      if (p.mode === MOVE.LAND && p.modeT >= M.landT) to(p, MOVE.GROUND);
      const crouch = down(BTN.SLIDE) || p.low > 0.5,
        top =
          (p.wind || p.thr ? M.aim : crouch ? M.crouch : sprint ? sprintOf(p) : runOf(p)) *
          (p.mode === MOVE.LAND ? 0.45 : 1) *
          (1 - M.uphill * clamp(p.slope, -0.25, 0.8));
      running(sim, p, wx, wz, mag, top, dt);
    }
  } else if (p.mode === MOVE.AIR) {
    p.coyote = max(0, p.coyote - dt);
    if (mag) {
      const on = (p.vx * wx + p.vz * wz) / (s || 1),
        top = max((sprint ? sprintOf(p) : runOf(p)) * mag, on > 0.5 ? s : 0),
        ex = wx * top - p.vx,
        ez = wz * top - p.vz,
        e = hypot2(ex, ez),
        // just after a wall jump the push away from it wins over a stick that still points at it
        a =
          M.airAccel *
          stat(p.sJump, 'air') *
          (p.wallN && p.wallT > 0 && wx * p.wx + wz * p.wz < 0 ? max(0, 1 - p.wallT / P.wallFree) : 1),
        k = e > 0 ? min(1, (a * dt) / e) : 0;
      p.vx += ex * k;
      p.vz += ez * k;
    } else {
      const k = exp(-M.airDrag * dt);
      p.vx *= k;
      p.vz *= k;
    }
    const cut = p.vy > 0 && p.jumps === 1 && !down(BTN.JUMP) && !face,
      g = p.vy > 0 ? (cut ? M.cut : M.gravity) : M.fall;
    p.vy = max(-M.terminal, p.vy - g * (abs(p.vy) < 1.1 && !cut ? M.hang : 1) * dt);
    p.air += dt;
  }
  // ---- is there something to climb or run along?
  s = hypot2(p.vx, p.vz);
  if (P.on && !face && mag > 0.4 && !p.thr) {
    if (p.mode === MOVE.GROUND || p.mode === MOVE.SLIDE || p.mode === MOVE.LAND) {
      // on foot only at a sprint. Otherwise a wall is a wall, until you jump at it (below)
      if (down(BTN.SPRINT) && s > P.speed && p.mode !== MOVE.SLIDE) {
        const dx = p.vx / s,
          dz = p.vz / s;
        if (
          dx * wx + dz * wz > 0.6 &&
          ahead(sim, p, dx, dz, M.radius + 0.1 + s * P.ahead, sprint ? P.reach : P.vaultHigh, M.step + 0.03)
        )
          if ((F.thin || !p.wind) && !catching(sim, p)) {
            climb(sim, p, s, dx, dz);
            return turn(sim, p, dt, face);
          }
      }
    } else if (p.mode === MOVE.AIR && p.air > 0.05) {
      // in the air: whatever the hands can reach, in the direction you push
      if (
        (p.jumps > 0 || sprint) &&
        ahead(sim, p, wx, wz, M.radius + 0.12 + max(0, p.vx * wx + p.vz * wz) * 0.05, P.reach, M.airStep) &&
        !p.wind
      ) {
        // unless the jump clears it anyway
        const g = p.vy > 0 ? M.gravity : M.fall,
          q = F.d / max(s, 1),
          y = p.y + p.vy * q - (g * q * q) / 2;
        if (y < F.by + 0.04 && !catching(sim, p)) {
          climb(sim, p, F.thin ? max(s, P.vaultPace) : s, wx, wz);
          return turn(sim, p, dt, face);
        }
      }
      if (!p.wind && !p.holdT && !down(BTN.SLIDE) && reachEdge(sim, p, wx, wz)) return turn(sim, p, dt, face);
      if (
        s > P.wallMin &&
        !p.wallT &&
        p.jumps > 0 &&
        p.vy > -6 &&
        p.y - p.gy > 0.35 &&
        wallAt(ph, t, p, p.vx / s, p.vz / s)
      ) {
        const lean = -(wx * W.nx + wz * W.nz),
          same = p.wallN && W.nx * p.wx + W.nz * p.wz > 0.7,
          tx = -W.nz,
          tz = W.nx,
          v = p.vx * tx + p.vz * tz;
        if (
          !same &&
          lean > P.wallLean &&
          lean < 0.88 &&
          abs(v) > P.wallMin * 0.8 &&
          (wx * tx + wz * tz) * v > 0 &&
          !catching(sim, p)
        ) {
          const sp = max(abs(v), P.wallSpeed) * (v < 0 ? -1 : 1);
          p.wx = W.nx;
          p.wz = W.nz;
          p.vx = tx * sp;
          p.vz = tz * sp;
          p.vy = clamp(p.vy * 0.5, 0, 1) + P.wallLift;
          p.wallN = 1;
          to(p, MOVE.WALLRUN);
          sim.emit(
            p,
            'wallrun',
            at(p, {
              x: p.x - W.nx * W.d,
              y: p.y + 0.9,
              z: p.z - W.nz * W.d,
              nx: W.nx,
              ny: 0,
              nz: W.nz,
              side: v > 0 ? 1 : -1,
            }),
          );
        }
      }
    }
  }
  if (p.mode === MOVE.WALLRUN) {
    s = hypot2(p.vx, p.vz);
    const ux = p.vx / (s || 1),
      uz = p.vz / (s || 1),
      on = s > 2 && wallAt(ph, t, p, ux, uz) && W.nx * p.wx + W.nz * p.wz > 0.8;
    if (!on || p.modeT > P.wallTime || mag < 0.3 || wx * p.wx + wz * p.wz > 0.5 || wx * ux + wz * uz < -0.2) {
      p.wallC = P.wallLate;
      p.wallT = 0.25;
      p.jumps = 2;
      to(p, MOVE.AIR);
    } else {
      // follow the wall round gentle bends, held a hair away from it
      p.wx = W.nx;
      p.wz = W.nz;
      const n = p.vx * W.nx + p.vz * W.nz,
        hold = (M.radius + 0.02 - W.d) * 12;
      p.vx += (hold - n) * W.nx;
      p.vz += (hold - n) * W.nz;
      p.vy -= P.wallFall * dt;
      p.air += dt;
    }
  }
  // ---- move, a little at a time so nothing thin is skipped
  const vx = p.vx + p.mvx,
    vz = p.vz + p.mvz,
    n = max(1, Math.ceil((hypot2(vx, vz) * dt) / (M.radius * 0.55))),
    ox = p.x,
    oz = p.z,
    grounded = p.mode !== MOVE.AIR && p.mode !== MOVE.WALLRUN,
    lift = grounded ? M.step : M.airStep;
  let deep = 0,
    head = 0;
  for (let k = 0; k < n; k++) {
    p.x += ((p.vx + p.mvx) * dt) / n;
    p.z += ((p.vz + p.mvz) * dt) / n;
    deep = collide(ph, t, p, lift);
    head = max(head, B.head);
  }
  apart(sim, p);
  if (sim.clamp) {
    const x = p.x,
      z = p.z;
    sim.clamp(p);
    if (abs(p.x - x) + abs(p.z - z) > 0.14 && !off(sim, ox, p.y, oz)) {
      // these limits were drawn for people on the street and can jump. Stay where you were instead
      p.x = ox;
      p.z = oz;
      p.vx = p.vz = 0;
    }
    // the edge of the place is a wall too
    if (abs(p.x - x) > 1e-9) p.vx = 0;
    if (abs(p.z - z) > 1e-9) p.vz = 0;
  }
  if (deep > 0.03) {
    // no room: a gap narrower than the body, or squeezed by something moving
    if (!B.moved && !p.stuck) {
      p.x = ox;
      p.z = oz;
      p.vx = p.vz = 0;
      deep = collide(ph, t, p, lift);
    }
    if (deep > 0.03) p.stuck += dt;
    else p.stuck = 0;
    if (p.stuck > 0.2) unstick(sim, p);
  } else p.stuck = 0;
  // ---- up and down
  if (grounded) stand(sim, p, dt);
  else {
    if (head > 0 && p.vy > 0) {
      p.vy = 0;
      p.y -= min(head, 0.1);
    }
    // look from where the feet were, not from where they are now: a fast fall is longer in one tick than any floor is deep
    const from = max(p.y, p.y + p.vy * dt);
    p.y += p.vy * dt;
    drop(ph, t, p.x, from + M.airStep + PR, p.z, (p.vy > 0 && p.modeT > 0.05 ? 4 : 12) + from - p.y);
    if (G.is === 2) {
      // in something from above: no further in
      if (G.ny > 0 && p.vy < 0) {
        p.y = from;
        p.vy = 0;
      }
      p.y += 5 * dt;
    } else {
      p.gy = G.y;
      p.gnx = G.nx;
      p.gny = G.is ? G.ny : 1;
      p.gnz = G.nz;
      if (G.is === 1 && p.vy <= 0 && p.y <= G.y + 0.01) {
        const steep = G.ny < M.steep;
        if (steep && (p.modeT < 0.3 || hypot3(p.vx, p.vy, p.vz) > 0.8)) {
          // too steep to stand on: slide down along it
          const v = p.vx * G.nx + p.vy * G.ny + p.vz * G.nz;
          p.y = G.y;
          p.coyote = 0;
          if (v < 0) {
            p.vx -= v * G.nx;
            p.vy -= v * G.ny;
            p.vz -= v * G.nz;
          }
        } else if (steep || G.lean > 0.45) land(sim, p, wx, wz, mag);
        else {
          // balanced on a corner: off it goes
          p.vx += G.lx * 14 * dt;
          p.vz += G.lz * 14 * dt;
          p.y = max(p.y, G.y - 0.1);
          p.vy = max(p.vy, -3);
        }
      }
    }
  }
  // ---- how tall
  const lowWant =
      p.mode === MOVE.SLIDE ? 1 : p.mode === MOVE.ROLL ? 1 : grounded && down(BTN.SLIDE) && !p.wind ? 0.8 : 0,
    was = p.low;
  p.low = damp(p.low, lowWant, lowWant > p.low ? 24 : 11, dt);
  if (p.low < 0.002) p.low = 0;
  if (
    p.low < was &&
    was > 0.3 &&
    !room(ph, t, p.x, p.y, p.z, lerp(M.height, M.lowHeight, p.low) + 0.05, M.radius - 0.06, M.step)
  )
    p.low = was; // no room to stand up yet
  footfall(sim, p, dt);
  turn(sim, p, dt, face);
}
/** turn the velocity towards (wx, wz) by at most `a`, keeping its size */
function bend(p, wx, wz, a) {
  const d = angleDiff(atan2(p.vx, p.vz), atan2(wx, wz)),
    k = clamp(d, -a, a),
    c = cos(k),
    s = sin(k),
    x = p.vx;
  p.vx = x * c + p.vz * s;
  p.vz = p.vz * c - x * s;
}
function running(sim, p, wx, wz, mag, top, dt) {
  const M = T.move;
  let s = hypot2(p.vx, p.vz);
  if (!mag) {
    const k = s > 0 ? max(0, s - M.brake * dt) / s : 0;
    p.vx *= k;
    p.vz *= k;
    p.skid = 0;
    return;
  }
  const want = top * mag,
    on = s > 0.01 ? (p.vx * wx + p.vz * wz) / s : 1;
  if (on < -0.3 && s > 1) {
    // turning round: plant a foot, lose it all, push off again
    if (!p.skid && s > runOf(p) * 0.55) sim.emit(p, 'turn', at(p, { v: s }));
    p.skid += dt;
    const ex = wx * want - p.vx,
      ez = wz * want - p.vz,
      k = min(1, (M.pivot * dt) / hypot2(ex, ez));
    p.vx += ex * k;
    p.vz += ez * k;
    return;
  }
  p.skid = 0;
  if (s < M.kick) {
    // the first step is there at once
    s = min(M.kick, want);
    p.vx = wx * s;
    p.vz = wz * s;
  } else bend(p, wx, wz, M.carve * dt);
  const ex = wx * want - p.vx,
    ez = wz * want - p.vz,
    e = hypot2(ex, ez);
  if (e < 1e-9) return;
  const up = want > s,
    run = runOf(p),
    a = up
      ? s < run * 0.97
        ? M.accel * (1 - 0.45 * (s / run))
        : M.sprintAccel
      : s > run && want >= run * 0.9
        ? M.ease
        : max(M.ease, M.brake * (1 - want / s)),
    k = min(1, (a * dt) / e);
  p.vx += ex * k;
  p.vz += ez * k;
}
function startSlide(sim, p) {
  const M = T.move,
    s = hypot2(p.vx, p.vz);
  p.slideBuf = 0;
  if (s < M.slideMin) return;
  const v = p.slideT > 0 ? s : max(s, min(s + M.slidePush, M.slideMax));
  p.vx *= v / s;
  p.vz *= v / s;
  p.slideT = M.slideRest + 0.6;
  to(p, MOVE.SLIDE);
  sim.emit(p, 'slide', at(p, { nx: p.gnx, ny: p.gny, nz: p.gnz, v }));
}
function sliding(p, wx, wz, mag, keep, dt) {
  const M = T.move,
    s = hypot2(p.vx, p.vz);
  if (mag && s > 0.1) bend(p, wx, wz, M.slideTurn * dt);
  const v = max(0, s - (M.slideDrag + M.slideHill * p.slope) * dt),
    k = s > 0 ? min(v, M.slideMax * 1.25) / s : 0;
  p.vx *= k;
  p.vz *= k;
  if (v < M.slideEnd || (!keep && p.modeT > 0.28)) to(p, MOVE.GROUND);
}
/** height on the ground: a line through the ground a little behind, under and in front of you */
function stand(sim, p, dt) {
  const M = T.move,
    ph = sim.phys,
    t = sim.t,
    top = p.y + M.step + PR + 0.05,
    low = p.y + 0.49, // just inside the reach of near()
    s = hypot2(p.vx, p.vz);
  drop(ph, t, p.x, top, p.z, M.step * 2 + 0.6 + PR, PR, low);
  if (G.is === 2) {
    // inside something (put there by the rules, or by a moving thing): up and out
    p.y += 5 * dt;
    return;
  }
  const g = G.y,
    fall = p.y - g,
    flat = G.ny === 1 && G.lean === 1 ? low : 0; // beside flat ground there is usually more of it
  if (!G.is || fall > M.step + 0.06) {
    // over an edge
    takeOff(p);
    p.vy = 0;
    p.gy = G.y;
    return;
  }
  p.gy = g;
  p.gnx = G.nx;
  p.gny = G.ny;
  p.gnz = G.nz;
  p.mvx = G.mx;
  p.mvz = G.mz;
  const my = G.my;
  if (p.gny < M.steep) {
    // too steep to stand on: from here it is falling, along the slope
    const v = min(p.gv, 0);
    takeOff(p);
    p.vy = v;
    p.coyote = 0;
    return;
  }
  let want = g,
    slope = 0;
  const w = clamp(s * M.stride, 0, 0.5);
  if (w > 0.05) {
    const ux = p.vx / s,
      uz = p.vz / s;
    let sum = g * 3,
      n = 3,
      up = 0,
      un = 0;
    // in pairs, so a wall or a drop on one side cannot tilt the line
    for (const [q, k] of PAIRS) {
      const o = w * q,
        ok = M.step + 0.04;
      drop(ph, t, p.x + ux * o, top, p.z + uz * o, M.step * 2 + 0.6, PR, flat);
      if (G.is !== 1 || abs(G.y - g) > ok) continue;
      const f = G.y;
      drop(ph, t, p.x - ux * o, top, p.z - uz * o, M.step * 2 + 0.6, PR, flat);
      if (G.is !== 1 || abs(G.y - g) > ok) continue;
      sum += (f + G.y) * k;
      n += 2 * k;
      up += ((f - G.y) / (2 * o)) * k;
      un += k;
    }
    want = sum / n;
    if (un) slope = up / un;
  }
  p.slope = damp(p.slope, slope, 18, dt);
  // a critically damped spring that already knows how fast the ground is rising, so it has nothing to catch up with
  const y = 1.3862943611198906 / M.settle,
    v = p.slope * s + my,
    j0 = p.y - want + v * dt,
    w1 = p.gv - v,
    j1 = w1 + y * j0,
    e = exp(-y * dt);
  p.y = want + e * (j0 + j1 * dt);
  p.gv = v + e * (w1 - y * j1 * dt);
  // never further from the ground than one step
  p.y = clamp(p.y, g - 0.24, g + M.step);
  p.vy = 0;
}
const PAIRS = [
  [0.5, 2],
  [1, 1.4],
];
function land(sim, p, wx, wz, mag) {
  const M = T.move,
    s = hypot2(p.vx, p.vz),
    v = -p.vy,
    hard = v > M.hard,
    roll = hard && s > 2.5 && mag > 0.3 && !p.wind && !p.thr && (p.vx * wx + p.vz * wz) / s > 0.2 && !catching(sim, p);
  p.fall = v;
  p.y = max(p.y, G.y);
  p.vy = p.gv = p.jumps = p.wallN = p.wallC = p.air = 0;
  // on something that moves: from now on speed is measured against it
  p.mvx = G.mx;
  p.mvz = G.mz;
  p.vx -= G.mx;
  p.vz -= G.mz;
  to(p, roll ? MOVE.ROLL : hard ? MOVE.LAND : MOVE.GROUND);
  p.coyote = M.coyote;
  sim.emit(p, 'land', at(p, { v, nx: p.gnx, ny: p.gny, nz: p.gnz, how: roll ? 'roll' : hard ? 'hard' : 'soft' }));
  if (roll) sim.emit(p, 'roll', at(p, { v, nx: p.gnx, ny: p.gny, nz: p.gnz }));
}
/** shut in by something solid: the nearest place with room, searched in a fixed order */
function unstick(sim, p) {
  const M = T.move;
  for (let r = 0.3; r < 4; r += 0.3)
    for (let k = 0; k < 12; k++) {
      const x = p.x + sin((k * TAU) / 12) * r,
        z = p.z + cos((k * TAU) / 12) * r;
      if (off(sim, x, p.y, z)) continue;
      drop(sim.phys, sim.t, x, p.y + 1, z, 2.5);
      if (G.is !== 1 || G.ny < M.steep) continue;
      const y = G.y;
      if (!room(sim.phys, sim.t, x, y, z, M.height, M.radius, M.step)) continue;
      p.x = x;
      p.y = p.gy = y;
      p.z = z;
      p.vx = p.vz = p.vy = p.mvx = p.mvz = p.gv = p.stuck = 0;
      to(p, MOVE.GROUND);
      return;
    }
  p.stuck = 0;
}
/** feet land in time with the distance covered */
function footfall(sim, p, dt) {
  const s = hypot2(p.vx, p.vz),
    wall = p.mode === MOVE.WALLRUN;
  if (!wall && p.mode !== MOVE.GROUND && p.mode !== MOVE.LAND) return;
  if (s < 0.4) {
    p.gait = 0;
    return;
  }
  const was = p.gait,
    now = was + (s * dt) / (2 * (0.5 + 0.23 * s)),
    foot = was < 0.5 && now >= 0.5 ? 1 : now >= 1 ? 0 : -1;
  p.gait = now >= 1 ? now - 1 : now;
  if (foot < 0) return;
  const k = foot ? 0.09 : -0.09, // right foot, left foot
    ux = p.vx / s,
    uz = p.vz / s;
  sim.emit(
    p,
    'step',
    wall
      ? {
          x: p.x - p.wx * T.move.radius,
          y: p.y + 0.2,
          z: p.z - p.wz * T.move.radius,
          nx: p.wx,
          ny: 0,
          nz: p.wz,
          foot,
          v: s,
        }
      : { x: p.x - uz * k, y: p.gy, z: p.z + ux * k, nx: p.gnx, ny: p.gny, nz: p.gnz, foot, v: s },
  );
}
/** which way the body faces: where you aim, else the ball if it is close, else the way you go */
function turn(sim, p, dt, face) {
  const b = sim.balls[p.slot],
    v = hypot2(p.vx, p.vz),
    fly = b.mode === BALL.FLY || b.mode === BALL.LOOSE,
    dx = b.x - p.x,
    dz = b.z - p.z,
    busy = p.mode === MOVE.VAULT || p.mode === MOVE.MANTLE;
  let f = null;
  if (p.wind || p.thr || face) f = p.look;
  else if (p.mode === MOVE.HANG) f = atan2(-p.wx, -p.wz);
  else if (busy) f = atan2(p.cx - p.ax, p.cz - p.az);
  else if (fly && (v < 1.5 || dx * dx + dz * dz < 2.25)) f = atan2(dx, dz);
  else if (v > 0.6) f = atan2(p.vx, p.vz);
  if (f !== null) p.yaw += angleDiff(p.yaw, f) * (1 - exp(-T.move.turn * dt));
}
