// A line is a way through a place that never stops: each move hands you to the next. Written down as a few points, so that a test can run
// it with the game's own movement, and whoever wants to can film it. Pure, runs in node.
//
//   LINES = { 'over the roofs': { from: [x, z, y], by: ['MANTLE', 'WALLRUN'], go: [[x, z, y, 'jump'], ..] } }
// from: where it begins. go: points to run to, one after the other, y: the height of the feet there, give or take .8 m (null: any). The word
// is what the thumb does on the way FROM that point on: jump · slide · up (pull up, or jump off a wall) · hop (a short jump). An array does several.
// Add a number to a word to wait for so many seconds first: 'jump.3'. by: moves that must happen, in this order
//
//   const r = new Runner(line)      then each tick  r.next(player, dt)  gives { b, mx, mz, yaw, pitch }.  r.i the next point, r.done
//   runLine(sim, line, { hand })    hand: how quickly the view follows, 7 is an easy hand, 0 at once      -> { ok, at, t, moves, stood: seconds without getting anywhere, slow: longest of them, path }
import { TICK } from '../../../sim/sim.js';
import { MOVE } from '../../../sim/state.js';
import { pack, BTN } from '../../../sim/input.js';
const { hypot, atan2, abs, min, sin, cos } = Math,
  NAME = Object.fromEntries(Object.entries(MOVE).map(([k, v]) => [v, k])),
  WORDS = { jump: [BTN.JUMP, 0.32], hop: [BTN.JUMP, 0.08], up: [BTN.JUMP, 0.2], slide: [BTN.SLIDE, 0.75] };
export class Runner {
  constructor(line) {
    this.line = line;
    this.i = 0;
    this.keys = []; // [button, wait, how long]
    this.a = line.from;
    this.out = { b: 0, mx: 0, mz: 1, yaw: 0, pitch: 0 };
    this.t = 0; // since the last point
  }
  get done() {
    return this.i >= this.line.go.length;
  }
  next(p, dt) {
    const o = this.out;
    this.t += dt;
    while (!this.done) {
      const [x, z, y, word] = this.line.go[this.i],
        ux = x - this.a[0],
        uz = z - this.a[1],
        l = hypot(ux, uz) || 1,
        // past it, or close to it
        past = ((p.x - this.a[0]) * ux + (p.z - this.a[1]) * uz) / l > l - 0.12 && hypot(p.x - x, p.z - z) < 1.7;
      if (!(past || hypot(p.x - x, p.z - z) < 0.3) || (y !== null && y !== undefined && abs(p.y - y) > 0.8)) break;
      this.a = [x, z];
      this.i++;
      this.t = 0;
      for (const w of [word || []].flat()) {
        const [, k, s] = /^([a-z]+)([\d.]*)$/.exec(w);
        this.keys.push([WORDS[k][0], +s || 0, WORDS[k][1]]);
      }
    }
    const q = this.line.go[min(this.i, this.line.go.length - 1)];
    if (!this.done) o.yaw = atan2(q[0] - p.x, q[1] - p.z);
    o.b = BTN.SPRINT;
    for (const k of this.keys) if ((k[1] -= dt) <= 0 && k[1] > -k[2]) o.b |= k[0];
    return o;
  }
}
export function runLine(sim, line, { stop = 3.2, trace, hand = 0 } = {}) {
  const p = sim.players[0],
    [x, z, y = 0] = line.from,
    r = new Runner(line),
    moves = [],
    path = [];
  Object.assign(p, { x, y, z, gy: y, vx: 0, vy: 0, vz: 0 });
  let t = 0,
    view,
    was = p.mode,
    stood = 0,
    slow = 0,
    now = 0;
  while (!r.done && r.t < stop) {
    const [ox, oy, oz] = [p.x, p.y, p.z];
    const o = r.next(p, TICK);
    if (hand) {
      // the eye turns as a hand turns it, the feet already go where they want to
      view ??= o.yaw;
      view += atan2(sin(o.yaw - view), cos(o.yaw - view)) * (1 - Math.exp(-TICK * hand));
      sim.step([pack({ b: o.b, mx: sin(view - o.yaw), mz: cos(view - o.yaw), yaw: view, pitch: 0 })]);
    } else sim.step([pack(o)]);
    t += TICK;
    if (p.mode !== was) moves.push(NAME[(was = p.mode)]);
    now = hypot(p.x - ox, p.y - oy, p.z - oz) < 1.2 * TICK && t > 0.4 ? now + TICK : 0;
    if (now) (stood += TICK), (slow = Math.max(slow, now));
    path.push([p.x, p.y, p.z]);
    trace?.(p, t, r, NAME[p.mode]);
  }
  let k = 0;
  for (const m of moves) if (m === line.by?.[k]) k++;
  const at = `${p.x.toFixed(2)}, ${p.z.toFixed(2)}, ${p.y.toFixed(2)}`,
    ok = !r.done ? `stopped before point ${r.i} (${line.go[r.i].slice(0, 3)}) at ${at}` : k < (line.by?.length || 0) ? `never did ${line.by[k]}, only ${moves.filter((m) => !/GROUND|AIR/.test(m))}` : slow > 0.75 ? `stood still for ${slow.toFixed(2)} s` : ''; // prettier-ignore
  return { ok, at, t, moves, stood, slow, path };
}
