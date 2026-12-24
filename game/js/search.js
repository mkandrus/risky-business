// A ball you don't catch is not thrown back to you. It bounces off, rolls, comes to rest somewhere, and lies there until you find it.
// R asks your friends: first they say where they saw it, then they point, and in the end somebody fetches it.
// Not in matches, dare runs, online rooms or Rome, where waiting for you would spoil it: there it still comes back by itself.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { clamp, pick } from './util.js';
import { grow, storyOf } from './bond.js';
import * as Snd from './audio.js';
const POINT = 5 /* seconds a friend points */,
  LONG = 30; /* seconds of rolling about before it is called still */
export const Search = {
  searching(k = this.me) {
    return (
      k === this.you &&
      k.st === 'loose' &&
      !!k.data &&
      !this.match &&
      !this.run &&
      !this.sneak &&
      !this.tut &&
      !this.net?.room
    );
  },
  /** every step of a loose ball that nobody throws back. Returns true if it is lying still */
  lookStep(k, dt) {
    const s = k.sim,
      L = (k.look ||= { t: 0, asked: 0, point: 0, from: k.a.pos.clone() }),
      cf = this.cf,
      sp = Math.hypot(s.vx, s.vy, s.vz);
    L.t += dt;
    L.point = Math.max(0, L.point - dt);
    if (k.rest === s) return true;
    /* over the edge of town: somebody drops it back inside, but not into your hands */
    if (Math.abs(s.z) > cf.bounds[1] || Math.abs(s.x) > cf.bounds[0] || s.y < -30) {
      const f = cf.safe;
      Object.assign(s, { x: clamp(s.x, f[0], f[1]), z: clamp(s.z, f[2], f[3]), y: k.a.pos.y + 3, vy: 0, wet: false });
      s.vx = (Math.random() - 0.5) * 4;
      s.vz = (Math.random() - 0.5) * 4;
      s.wx = s.wy = s.wz = 0;
      k.lastS = null;
      this.ui.say(cf.help[0], 'Hey! That nearly left town. I threw it back over there somewhere.', 4);
      return false;
    }
    L.still = sp < 0.3 ? (L.still || 0) + dt : 0;
    if (L.still > 0.7 || (L.t > LONG && sp < 1.2)) {
      k.rest = s;
      s.vx = s.vy = s.vz = s.wx = s.wy = s.wz = 0;
      L.at = [s.x, s.y, s.z];
    }
    return false;
  },
  /** what it is lying next to, for somebody who saw it from far away */
  landmark(s) {
    let best = null,
      bd = 4.5;
    for (const c of this.place.col) {
      const q = this.phys.surf[c.s];
      if (!q?.call || !q.label || ['ground', 'road'].includes(c.s) || !c.c) continue;
      const h = Array.isArray(c.h) ? c.h : [c.r || 0.2, c.h || 0.2, c.r || 0.2],
        dx = Math.max(0, Math.abs(s.x - c.c[0]) - h[0]),
        dz = Math.max(0, Math.abs(s.z - c.c[2]) - h[2]),
        /* small things say more than whole houses */
        d = Math.hypot(dx, dz, (s.y - c.c[1]) * 0.3) + Math.min(1.5, h[0] * h[2]) * 0.8;
      if (d < bd) (bd = d), (best = q.label);
    }
    return best;
  },
  /** R: did anybody see it? */
  askWhere(k) {
    const L = k.look,
      s = k.sim,
      p = k.a.pos,
      who = pick(['Juno', 'Teo']);
    if (!L || !s) return;
    if (L.t - (L.last ?? -9) < 1.5) return;
    L.last = L.t;
    const d = Math.hypot(s.x - p.x, s.z - p.z),
      dy = s.y - p.y,
      near = this.landmark(s),
      far = d < 5 ? 'It is right near you' : d < 14 ? 'It went that way, not far' : 'It went a good way off';
    L.asked++;
    if (L.asked === 1)
      return this.ui.say(
        who,
        `${far}${dy < -1.5 ? ', and down' : dy > 2 ? ', and up' : ''}. ${near ? `I last saw it by ${near}.` : 'Nothing there to describe, sorry.'}`,
        5,
      );
    if (L.asked === 2) {
      L.point = POINT;
      return this.ui.say(who, 'There. No, THERE. Follow my finger.', 3.5);
    }
    k.rest = null;
    this.ui.say(
      who,
      pick([
        'Fine. I will get it. You owe me.',
        'Stay there. I have longer arms.',
        'Found it! It was not even hiding.',
      ]),
      3,
    );
    L.fetched = 1;
    this.toss(k, true);
  },
  /** it is in your hand again */
  foundIt(k) {
    const L = k.look;
    k.look = k.rest = null;
    if (!L || L.t < 6 || L.fetched || !k.data) return;
    const d = k.data,
      s = storyOf(d),
      alone = L.asked < 2,
      near = L.at && this.landmark({ x: L.at[0], y: L.at[1], z: L.at[2] });
    s.found = (s.found || 0) + 1;
    s.long = Math.max(s.long || 0, L.t);
    grow(d, { known: clamp(L.t / 12, 0.5, 4) });
    if (L.t > 10)
      this.ui.stamp('There you are', `${near ? `By ${near}, after` : 'After'} ${Math.round(L.t)} seconds`, 'good', 2.4);
    this.wishEvent(d, { type: 'found', secs: L.t });
    if (alone && L.t >= 25) this.quiet(d, 'found', `You looked for ${d.name} until you found it.`);
    this.persist();
  },
  /** enough. It stays where it lies, and waits in this town like any ball you left */
  stopLooking() {
    const k = this.you,
      d = k.data;
    if (!this.searching(k) || !d) return;
    const s = k.sim;
    this.leaveBall(d, [s.x, s.y - s.r, s.z]);
    k.look = k.rest = null;
    if (this.waitFor === this.save) this.waitSet(d);
    this.persist();
  },
};
