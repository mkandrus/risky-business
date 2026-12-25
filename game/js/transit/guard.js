// The guard. What you see is what is true: they see what is in front of their eyes, and nothing behind their back. The card and the label over their
// head only report that, and never know more than you could see for yourself.
// A guard on their rounds walks the car, and looks at the wall at each end. One who stands (a driver, somebody in a small cabin) has their back to you.
// Every so often, or when they hear something, they stop and turn round. The Voice has no eyes: it listens for a moment, and then it doesn't.
import { angleDiff } from '../util.js';
import * as Snd from '../audio.js';
const WARN = 0.8 /* seconds it takes them to turn round, on their own account */,
  STARE = 2.3 /* and how long they then look */,
  WIDE = 1.05 /* how far to each side they see, in radians: 60 degrees */,
  GRACE = 0.45 /* seconds you have to catch it once they can see you */;
/** what there is to say about it: [on the card, over their head] */
export const SAY = {
  on: ['Guard is looking!', 'is looking!'],
  soon: ['Guard is turning round', 'hm?'],
  back: ['Guard isn’t looking', 'guard'],
  far: ['Guard is too far away', 'guard'],
  hid: ['Guard can’t see you there', 'guard'],
};
export const VOICE = { on: ['The Voice is listening!', 'is listening!'], soon: ['The Voice breathes in', '(breathes in)'], back: ['The Voice isn’t listening', 'guard'] };

export class Guard {
  constructor(on) {
    Object.assign(this, { on, g: on.g, l: on.guard, eye: 'back', out: 0, again: 0 });
    const L = on.S[1];
    this.range = on.ride.guard.level > 3 ? 7.5 : 6;
    const l = this.l;
    if (!l) return;
    this.walks = l.d.does.some((q) => q[2]?.to);
    /* what goes on behind them is behind them: no head that follows you by itself */
    const notice = l.notice.bind(l),
      hit = l.hit.bind(l);
    l.notice = (o, w) => (!o || this.turned) && notice(o, w);
    l.hit = (e, k) => {
      hit(e, k);
      this.turn(true);
    };
    this.rest = l.home;
  }
  // ---------- turning round ----------
  /** they stop and look. now: something made them. to: where the fuss is, if it is too far off to see from here: then they come over */
  turn(now, to) {
    const l = this.l;
    this.away = 0;
    if (this.turned) return void (this.turned.t = Math.min(this.turned.t, 0.2));
    if (now && to && this.walks && Math.hypot(to.x - l.pos.x, to.z - l.pos.z) > this.range * 0.7) {
      /* walking towards it is looking at it */
      l.trip = [0.12, to.z + Math.sign(l.pos.z - to.z) * 1.7];
      return this.on.crowd?.speak(l, 'What is going on there?', 2);
    }
    this.turned = { t: now ? -0.35 : -WARN };
    if (l) {
      this.trip = l.trip;
      l.trip = null;
      l.base('idle_guard');
      l.stage.t = 99;
      l.notice(this.g.you.a, 0.05);
    }
    Snd.sfx.tick();
  }
  /** and back to what they were doing */
  done() {
    const l = this.l;
    if (!this.turned) return;
    this.turned = null;
    this.away = 0;
    if (!l) return;
    l.notice(null, 0.05);
    l.trip = this.trip || null;
    if (!l.trip) {
      l.turnTo = l.d.does[Math.max(0, l.stage.i)]?.[2]?.face ?? this.wall();
      l.stage.t = 2.5;
    }
  }
  /** the way they face when they stand: the nearest end of the car, or for a driver the road */
  wall() {
    return this.walks ? (this.l.pos.z > 0 ? 0 : Math.PI) : this.rest;
  }
  // ---------- seeing ----------
  /** can they see this spot, and if not, why? */
  sees(p) {
    const O = this.on,
      l = this.l,
      d = [p.x - l.pos.x, p.y - 1.6, p.z - l.pos.z],
      flat = Math.hypot(d[0], d[2]);
    if (flat > 0.5 && Math.abs(angleDiff(l.yaw + l.gaze[0], Math.atan2(d[0], d[2]))) > WIDE) return 'back';
    if (flat > this.range) return 'far';
    const n = Math.hypot(...d) || 1;
    if (O.dark > 0.5 || !O.inside(p, 0.3)) return 'hid';
    return this.g.phys.ray(l.pos.x, 1.6, l.pos.z, d[0] / n, d[1] / n, d[2] / n, n, O.now(), 0, 'crew') > n - 0.45 ? 'on' : 'hid';
  }
  frame(dt) {
    const O = this.on,
      l = this.l,
      q = this.g.you.a.pos,
      T = this.turned;
    if (T) {
      T.t += dt;
      if (l) l.turnTo = Math.atan2(q.x - l.pos.x, q.z - l.pos.z);
      if (T.t > STARE) this.done();
    }
    /* you are in the way. Nobody stands in front of you for the rest of the ride: they go back where they came from */
    this.stuck = l?.trip && l.bn === 'idle_guard' && !T ? (this.stuck || 0) + dt : 0;
    if (this.stuck > 1.6) {
      const D = l.d.does,
        ends = D.map((o, i) => [o[2]?.to, i]).filter((o) => o[0] && Math.sign(o[0][1] - l.pos.z) !== Math.sign(l.trip[1] - l.pos.z));
      this.stuck = 0;
      if (ends[0]) {
        l.trip = [...ends[0][0]];
        l.stage.i = ends[0][1];
        O.crowd.speak(l, 'Mind the aisle, please.', 2);
      }
    }
    let e = l ? this.sees({ x: q.x, y: q.y + 1.35, z: q.z }) : T?.t > 0 ? 'on' : 'back';
    if (e !== 'on' && this.turned && this.turned.t <= 0.2) e = 'soon';
    /* a pole between you is not worth a word */
    this.away = e === 'on' ? 0 : (this.away || 0) + dt;
    if (this.eye === 'on' && e !== 'on' && e !== 'back' && this.away < 0.3) e = 'on';
    this.eye = e;
    /* looking, and the ball isn't in your hand. That is all there is to it */
    const k = O.loose(),
      busy = k && !k.rest && !O.held && O.inside(q, 0.3) && !(k.st === 'loose' && Math.hypot(k.sim.vx, k.sim.vy, k.sim.vz) < 1);
    this.out = e === 'on' && busy ? this.out + dt : 0;
    this.again -= dt;
    if (this.out > GRACE && this.again <= 0) {
      this.again = 4;
      this.out = 0;
      O.strike();
      if (O.guard) this.turn(true);
    }
  }
}
