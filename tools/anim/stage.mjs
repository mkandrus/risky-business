// A bare stage for the animator: the real simulation on a floor we make up, one player, inputs from a function. No browser.
import './trial.mjs';
import { Physics } from '../../game/js/physics.js';
import { Sim, TICK } from '../../game/js/sim/sim.js';
import { LocalSession } from '../../game/js/session.js';
import { pack, BTN } from '../../game/js/sim/input.js';
import { MOVE, BALL, BALL_R } from '../../game/js/sim/state.js';
import { Animator } from '../../game/js/anim/animator.js';
import { BONES } from '../../game/js/anim/skeleton.js';
import { Sheet, bodyOf } from './soft.mjs';
export { BTN, MOVE, BALL, TICK, Sheet, bodyOf };
export const fakeBones = () =>
  BONES.map((b) => ({
    name: b.name,
    q: [0, 0, 0, 1],
    p: [0, 0, 0],
    quaternion: {
      set(x, y, z, w) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.w = w;
      },
    },
    position: {
      set(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
      },
    },
  }));
/** a box in the world, corner to corner; r: turned by, radians */
export const block = (x0, y0, z0, x1, y1, z1, r) => ({
  t: 'box',
  s: 'g',
  c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
  h: [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2],
  r: r || [0, 0, 0],
});
const FLOOR = block(-200, -1, -200, 200, 0, 200);
/** the game's own physics, on a floor with these boxes on it */
export const world = (...boxes) => new Physics({ surf: { g: { mat: 'stone' } }, seaY: -50, col: [FLOOR, ...boxes] });
export class Stage {
  constructor(o = {}) {
    this.phys = o.phys || world(...(o.boxes || []));
    this.boxes = o.boxes || [];
    this.sim = new Sim(this.phys, {});
    this.sim.join(0, o.x || 0, o.y || 0, o.z || 0, o.yaw || 0);
    if (o.ball !== false) this.sim.give(0, { r: o.r || BALL_R, e: 0.885, ex: 0.6 });
    this.ses = new LocalSession(this.sim, 0);
    this.ses.cut(0);
    this.p = this.sim.players[0];
    if (o.size) this.p.tall = o.tall || 1.68 * o.size;
    if (o.left) this.p.left = 1;
    this.b = this.sim.balls[0];
    // what the animator tells the face
    const F = (this.look = { mood: 'neutral', amount: 1, gaze: [0, 0], blink: 0 });
    const face = {
      set: (n, k) => ((F.mood = n), (F.amount = k)),
      look: (x, y) => (F.gaze = [x, y]),
      blink: (k) => (F.blink = k),
      talk() {},
    };
    this.an = new Animator(fakeBones(), face, o.moves || o.who || 'you');
    this.an.suit({ size: o.size, left: o.left, head: o.head, rest: o.rest });
    this.who = o.who || 'you';
    this.t = 0;
    this.ctx = {
      alpha: 0,
      hold: true,
      ready: false,
      reach: false,
      look: null,
      idle: true,
      sad: 0,
      crouch: 0,
      spin: 0,
      ground: (x, y, z) => this.phys.ground(x, y + 0.6, z, this.phys.now, 'crew'),
      near: (x, y, z) => this.phys.near(x, y, z, this.phys.now, 'crew'),
      ...o.ctx,
    };
    this.ses.on((e) => this.event(e));
    this.yaw = o.yaw || 0;
    this.path = null; // instead of the simulation: (t) => fields of the player
    this.fake = { p: { ...this.p }, b: this.b };
    this.events = [];
  }
  event(e) {
    this.events.push(e);
    if (e.type === 'catch') this.an.caught(e.vx, e.vy, e.vz, e.x, e.y, e.z, e.q);
    if (e.type === 'whiff') this.an.whiffed(e.why === 'early');
    if (e.type === 'fumble') this.an.fumbled();
  }
  /** input: { b, mx, mz, yaw, aim } */
  step(dt, input = {}) {
    this.t += dt;
    const c = this.ctx;
    this.an.rig.ballR = this.b.r;
    if (this.path) {
      // a body moved by hand, for the moves the simulation does not make yet
      const f = this.fake.p;
      f.vx = f.vz = f.vy = 0;
      Object.assign(f, this.path(this.t, f));
      const v = { p: f, b: this.b, x: f.x, y: f.y, z: f.z, bx: this.b.x, by: this.b.y, bz: this.b.z };
      c.alpha = 1;
      this.an.update(dt, v, c);
      this.view = v;
      return;
    }
    if (input.yaw !== undefined) this.yaw = input.yaw;
    const s = Math.sin(this.yaw),
      k = Math.cos(this.yaw);
    this.ses.advance(dt, [
      pack({
        b: 0,
        mx: 0,
        mz: 0,
        yaw: this.yaw,
        aim: { x: this.p.x + s * 12, y: 1.5, z: this.p.z + k * 12 },
        ...input,
      }),
    ]);
    const v = (this.view = this.ses.view(0)),
      b = this.b;
    c.alpha = this.ses.alpha;
    c.hold = b.mode === BALL.HAND;
    c.ready = b.mode === BALL.FLY;
    c.reach = b.mode === BALL.LOOSE || (b.mode === BALL.FLY && (b.n > 0 || b.tt > 0.25));
    if (!this.freeLook)
      c.look =
        b.mode === BALL.FLY || b.mode === BALL.LOOSE
          ? { x: v.bx, y: v.by, z: v.bz }
          : this.p.wind
            ? { x: this.p.x + s * 12, y: 1.5, z: this.p.z + k * 12 }
            : null;
    this.an.update(dt, v, c);
  }
  run(secs, input, dt = TICK, each) {
    const n = Math.round(secs / dt);
    for (let i = 0; i < n; i++) {
      this.step(dt, typeof input === 'function' ? input(this.t, this) : input);
      each?.(this, i);
    }
  }
  draw(sheet, i, ang, o = {}) {
    const a = this.an, // everything is drawn in the body's own measure, so that a small one fills its picture too
      size = o.size || 2.15,
      at = [a.x + (o.dx || 0), a.y + (o.h ?? size / 2 - 0.12), a.z + (o.dz || 0)];
    if (o.fix) (at[0] = o.fix[0]), (at[2] = o.fix[2]), (at[1] = o.fix[1]);
    sheet.cell(i, at, ang + (o.world ? 0 : a.face), size, o.pitch ?? 0.1);
    if (o.set) o.set(sheet);
    else sheet.floor(o.floor ?? 0);
    this.body ||= bodyOf(this.who, o.tint !== false);
    sheet.person(this.body, a.rig, [a.x, a.y, a.z, a.face]);
    const ball = this.ctx.hold ? a.ball : [this.view.bx, this.view.by, this.view.bz];
    if (this.b.mode && !this.path) sheet.ball(ball, this.b.r, [255, 90, 40]);
    if (o.label !== undefined) sheet.text(o.label);
  }
}
const real = process.env.REAL ? await import('./real.mjs') : null;
/** the same, with the real body (run with REAL=1). Slower: half a second a picture */
export function filmReal(
  file,
  stage,
  {
    n = 10,
    every = 0.1,
    from = 0,
    angs = [Math.PI / 2, 0.4],
    input,
    w = 190,
    h = 270,
    size = 2.2,
    dt = TICK,
    label,
    ...o
  },
) {
  if (from) stage.run(from, input, dt);
  const { Film, meshes, ball, place } = real,
    F = new Film(n, angs.length, w, h),
    a = stage.an;
  for (let i = 0; i < n; i++) {
    const v = stage.view,
      M = [place(a.x, a.z, o.boxes), ...meshes(stage.who, a.rig, [a.x, a.y, a.z, a.face], stage.look)];
    if (stage.b.mode) M.push(ball(stage.ctx.hold ? [...a.ball] : [v.bx, v.by, v.bz], stage.b.r));
    angs.forEach((g, r) =>
      F.cell(
        i + r * n,
        M,
        [a.x, a.y + size / 2 - 0.16, a.z],
        g + (o.world ? 0 : a.face),
        size,
        o.pitch,
        r ? undefined : (label?.(stage) ?? stage.t.toFixed(2)),
      ),
    );
    if (i < n - 1) stage.run(every, input, dt);
  }
  F.save(file);
  return stage;
}
/** rows of the same moment from several sides. times: when, angs: [radians from the front] */
export function film(
  file,
  stage,
  { n = 10, every = 0.1, from = 0, angs = [Math.PI / 2, 0.4], input, w = 150, h = 210, dt = TICK, label, ...o },
) {
  const sheet = new Sheet(n, angs.length, w, h);
  if (from) stage.run(from, input, dt);
  for (let i = 0; i < n; i++) {
    angs.forEach((g, r) =>
      stage.draw(sheet, i + r * n, g, { ...o, label: r ? undefined : (label?.(stage) ?? stage.t.toFixed(2)) }),
    );
    if (i < n - 1) stage.run(every, input, dt);
  }
  sheet.save(file);
  return stage;
}
