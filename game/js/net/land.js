// Being taken to a spot: where each of several people comes down round it, and coming down there at rest. Part of the simulation,
// so only its own numbers and its exact maths (sim/dmath.js). The same on every computer.
import { sin, cos, PI, hypot2 } from '../sim/dmath.js';
import { BALL, MOVE } from '../sim/state.js';
import { endSig } from '../sim/signature.js';
import { ownOf } from '../sim/loan.js';
const RING = [
  ...[90, -90, 180, 135, -135].map((a) => [a, 0.85]),
  ...[90, -90, 135, -135, 180].map((a) => [a, 1.7]),
  ...[45, -45].map((a) => [a, 0.85]),
  ...[60, -60, 30, -30].map((a) => [a, 1.7]),
  [0, 1.4],
  [0, 2.2],
];
// whatever room is left, for a narrow ledge, a small room, or up to 16 players round a spot
for (let a = 0; a < 360; a += 30) RING.push([a, 2.3], [a + 15, 0.55], [a + 15, 1.25], [a + 15, 1.95], [a + 10, 2.42]);
const APART = 0.55;
/** place number i round the spot, facing yaw. 0 is the spot itself, where the shot was thrown from */
export function spotFor(sim, x, y, z, yaw, i) {
  const ph = sim.phys,
    t = sim.t,
    taken = [[x, z]],
    at = { x, y, z };
  if (!i) return at;
  const floor = (X, Z) => ph.ground(X, y + 1.2, Z, t, 'crew');
  for (const [deg, r] of RING) {
    const a = yaw + (deg * PI) / 180,
      dx = sin(a),
      dz = cos(a),
      X = x + dx * r,
      Z = z + dz * r;
    if (taken.some(([u, v]) => hypot2(X - u, Z - v) < APART)) continue;
    const Y = floor(X, Z);
    if (!(Y - y < 0.35 && y - Y < 0.35)) continue;
    const q = { x: X, y: Y, z: Z };
    if (sim.clamp) sim.clamp(q);
    if (q.x !== X || q.z !== Z) continue;
    // not on the lip of a drop, not in anything, and not on the far side of a wall
    if (![0.18, -0.18].every((d) => floor(X + d, Z) > Y - 0.45 && floor(X, Z + d) > Y - 0.45)) continue;
    if (![0.5, 1, 1.6].every((h) => ph.near(X, Y + h, Z, t, 'crew').d > 0.24)) continue;
    if (ph.ray(x, y + 1, z, dx, 0, dz, r, t, 0, 'crew') < r) continue;
    taken.push([X, Z]);
    if (taken.length > i) return q;
  }
  // nowhere left: on the spot, a little apart, and people push each other clear
  return { x: x + i * 0.02, y, z: z + i * 0.01 };
}
const REST = 'vx vy vz mvx mvz gv slope modeT coyote jumpBuf jumps wx wz wallT ax ay az bx by bz cx cy cz dur carry air fall wind windT power lock thr low skid gait slideT slideBuf wallC wallN stuck hold holdU holdT catchBuf catchCd turned grab'.split(' '); // prettier-ignore
/** c: { slot, x, y, z, yaw, i, soft }. True if they were moved */
export function goto(sim, c) {
  const p = sim.players[c.slot],
    b = sim.balls[c.slot];
  if (!p.on || (c.soft && (p.wind || p.thr || b.mode === BALL.FLY))) return false;
  const at = spotFor(sim, c.x, c.y, c.z, c.yaw, c.i);
  for (const k of REST) p[k] = 0;
  Object.assign(p, { x: at.x, y: at.y, z: at.z, gy: at.y, gnx: 0, gny: 1, gnz: 0, yaw: c.yaw, look: c.yaw, mode: MOVE.GROUND }); // prettier-ignore
  // whatever the ball was up to, it is in the hand again
  if (b.mode !== BALL.HAND || b.own) {
    if (b.sig) endSig(b, sim, p, 'goto');
    const own = ownOf(p, b),
      spec = { kind: own.kind, lvl: own.lvl, r: own.r, e: own.e, ex: own.ex, lop: own.lop, curve: own.curve, grav: own.grav, drag: own.drag }; // prettier-ignore
    sim.give(c.slot, spec);
  }
  return true;
}
