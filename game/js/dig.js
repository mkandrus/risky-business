// Deep snow hides a ball, it never keeps it. It goes in with a puff and leaves a hole; walk over, hold E and dig. Every scoop that misses says how
// close it was and shows a bit more colour, so it takes a few seconds. Nothing about it is saved: after a reload the ball is simply in your pocket.
// Which surfaces do this: `digs` in a place, a list of surface names. Also here: what somebody last stood on, for shots from a certain spot (`perch`)
import { THREE } from './render.js';
import { MATS } from './physics.js';
import { traitOf } from './ball.js';
import * as Snd from './audio.js';
import { clamp, damp, pick } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NEAR = 1.75, // from here you can reach in
  SCOOP = 0.85, // seconds for one
  HIT = 0.27, // this close is found
  SURE = 5, // the last scoop always finds it
  WHITE = ['#ffffff', '#e6eefb', '#d3e0f4'];
const SAY = {
  in: ['Pfff. Gone.', 'It went in like a biscuit in tea.', 'Snow one, ball nil.', 'I saw it. It went in THERE. Ish.'],
  slow: [
    'Colder. Colder. No, I mean me, I am cold.',
    'Dig like a dog! Like THIS!',
    'Left a bit. My left.',
    'It is the bit with the colour, genius.',
  ],
  help: ['Here, found it with my foot.', 'My toe found it. You are welcome.', 'Dug it out. I now live in this mitten.'],
};
const dot = (w, r, c, op) => {
  const m = new THREE.Mesh(
    new THREE.CircleGeometry(r, 20),
    new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: op,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
    }),
  );
  m.renderOrder = 2;
  w.g.add(m);
  return m;
};
export const Dig = {
  /** has this ball just gone into deep snow? */
  sinks(k) {
    const s = k.sim;
    return (
      s && (k.st === 'fly' || k.st === 'loose') && this.cf.digs?.includes(k.lastS) && Math.hypot(s.vx, s.vy, s.vz) < 2
    );
  },
  /** lay something flat on the snow at x, z */
  onSnow(m, x, z, y0) {
    const e = 0.12,
      h = (a, b) => {
        const g = this.phys.ground(a, y0 + 0.8, b, this.phys.now, 'crew');
        return Math.abs(g - y0) < 0.7 ? g : y0;
      },
      y = h(x, z),
      n = V(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize();
    m.position.set(x, y, z).addScaledVector(n, 0.02);
    m.quaternion.setFromUnitVectors(V(0, 0, 1), n);
    return y;
  },
  bury(k) {
    const s = k.sim,
      m = this.match;
    if (k.st === 'fly' && k.judge && !k.done) this.result(k, false, 'dropped');
    this.fx.puff(s, V(0, 1, 0), 8, 0.55, '#f6f9ff', 0.75);
    this.fx.spray(s, V(0, 1, 0), 26, 2.6, WHITE, 0.03, 0.8, 0.9);
    Snd.sfx.step(1.6);
    k.goal = null;
    if (!k.human) {
      /* the kids dig their own out, off stage */
      k.st = 'none';
      k.ball.visible = false;
      setTimeout(() => k.st === 'none' && k.equip(k.data), 1500);
      return;
    }
    /* it rolled on a little under the snow, but never out of reach of where somebody can stand */
    const a = Math.random() * 6.283,
      q = V(s.x + Math.cos(a) * 0.42, s.y, s.z + Math.sin(a) * 0.42),
      w = q.clone();
    this.cf.walk(w);
    const over = Math.hypot(w.x - q.x, w.z - q.z) - 0.7;
    if (over > 0) q.lerp(V(w.x, q.y, w.z), clamp(over / (over + 0.7)));
    k.st = 'buried';
    k.stuck = 0;
    this.ui.chase('');
    const B = (this.dug = { k, p: q, n: 0, t: 0, h: 0, marks: [], up: 0.95, y: s.y, kept: m });
    B.marks.push(dot(this.world, traitOf(k.data).r * 1.9, '#5d77a6', 0.75));
    this.onSnow(B.marks[0], s.x, s.z, s.y);
    B.y = this.onSnow({ position: V(), quaternion: new THREE.Quaternion() }, q.x, q.z, s.y);
    this.peek(k, B);
    if (!m) setTimeout(() => this.dug === B && this.ui.say(pick(['Teo', 'Juno']), pick(SAY.in), 2.6), 500);
  },
  /** how much of it shows */
  peek(k, B) {
    const r = traitOf(k.data).r;
    k.ball.visible = B.n > 0;
    k.ball.position.set(B.p.x, B.y - r * B.up, B.p.z);
  },
  unbury(k, how) {
    const B = this.dug;
    this.dug = null;
    for (const m of B?.marks || []) {
      this.world.g.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }
    k.a.job = null;
    k.st = 'hand';
    k.a.hold = 1;
    k.sim = null;
    k.lastS = null;
    k.ball.visible = true;
    if (how !== 'dug') return;
    const p = B.p.clone().setY(B.y + 0.1),
      d = k.data;
    this.fx.spray(p, V(0, 1, 0), 34, 3.6, [...WHITE, d.col[0]], 0.03, 0.8, 1);
    this.fx.puff(p, V(0, 1, 0), 7, 0.6, '#f6f9ff', 0.7);
    this.fx.burst(p, 1.1, '#fff3c4', 0.28);
    Snd.sfx.catch(2);
    Snd.sfx.land(6);
    d.bond += 2;
    k.a.emote(B.n < 3 ? 'big' : 'pump', 1.4);
    this.ui.stamp(
      'Found it!',
      B.n < 2 ? `First scoop. You and ${d.name} have a connection.` : `${d.name} was cold, but never worried.`,
      'mint',
      2.6,
    );
    this.persist();
  },
  digStep(dt) {
    const B = this.dug;
    if (!B) return;
    const k = B.k,
      a = k.a,
      p = a.pos,
      m = this.match;
    if (k.st !== 'buried') return this.unbury(k); /* something else gave it back */
    B.t += dt;
    /* in a match nobody waits: when it is your go again, somebody has it ready for you */
    if ((m && m.cur === k && B.t > 1.2 && this.mode === 'play') || (!m && B.kept)) {
      if (m) this.ui.say(pick(['Juno', 'Teo']), pick(SAY.help), 2.6);
      return this.unbury(k);
    }
    const d = Math.hypot(p.x - B.p.x, p.z - B.p.z);
    B.near = d < NEAR && Math.abs(p.y - B.y) < 1.6 && !k.pk;
    if (!B.near || !this.keys.KeyE || this.mode !== 'play') {
      B.h = Math.max(0, B.h - dt * 2);
      B.dig = 0;
      if (B.t > 7 && !B.told && !m) {
        B.told = 1;
        this.ui.say(pick(['Teo', 'Juno']), pick(SAY.slow), 2.8);
      }
      return;
    }
    if (!B.dig) {
      /* where this scoop goes: ahead of you, drawn towards the ball the more often you tried */
      const f = Math.atan2(B.p.x - p.x, B.p.z - p.z),
        off = B.n ? [0.9, 0.7, 0.5, 0.3, 0][Math.min(4, B.n)] : 1,
        l = clamp(d, 0.3, 0.85);
      B.dig = 1;
      const x = p.x + Math.sin(a.yaw) * l,
        z = p.z + Math.cos(a.yaw) * l;
      B.at = V(B.p.x + (x - B.p.x) * off, 0, B.p.z + (z - B.p.z) * off);
      B.face = f;
    }
    a.vel.set(0, 0, 0);
    a.yaw = a.face = B.face;
    B.h += dt / SCOOP;
    const y = B.y + 0.1,
      sf = Math.sin(B.face),
      cf = Math.cos(B.face),
      far = clamp(Math.hypot(B.at.x - p.x, B.at.z - p.z), 0.42, 0.66),
      /* like a dog: in at the front, through the snow towards you, out and back over the top. The other hand half a turn behind */
      hand = (side, turn) => {
        const u = (B.w || 0) * 13 + turn,
          f = far + Math.cos(u) * 0.15;
        return V(p.x + sf * f + cf * side, B.y + 0.05 + Math.sin(u) * 0.12, p.z + cf * f - sf * side);
      };
    B.w = (B.w || 0) + dt;
    a.job = {
      R: hand(-0.12, 0),
      L: hand(0.12, Math.PI),
      low: 0.5,
      lean: 0.45,
      palm: [
        [0, -0.75, 0.65],
        [0, -0.55, -0.8],
      ],
    };
    if ((B.fly = (B.fly || 0) - dt) < 0) {
      B.fly = 0.11;
      const back = V(p.x - B.at.x, 1.1, p.z - B.at.z).normalize();
      this.fx.spray({ x: B.at.x, y, z: B.at.z }, back, 7, 2.6, WHITE, 0.028, 0.7, 0.7);
      this.fx.puff({ x: B.at.x, y, z: B.at.z }, back, 1, 0.3, '#f6f9ff', 0.5);
      Snd.sfx.step(0.6);
    }
    if (B.h < 1) return;
    B.h = 0;
    B.dig = 0;
    B.n++;
    const miss = Math.hypot(B.at.x - B.p.x, B.at.z - B.p.z);
    if (miss < HIT || B.n >= SURE) return this.unbury(k, 'dug');
    /* not there: a dent stays, and a bit more of it shows */
    const m2 = dot(this.world, 0.2, '#86a0cc', 0.55);
    this.onSnow(m2, B.at.x, B.at.z, B.y);
    B.marks.push(m2);
    B.up = [0.95, 0.55, 0.25, 0.05, -0.1][B.n];
    this.peek(k, B);
    this.fx.pop(
      V(B.at.x, y + 0.5, B.at.z),
      miss > 0.75 ? 'Cold' : miss > 0.5 ? 'Warmer' : 'Hot!',
      miss > 0.5 ? 'near' : 'gold',
      0.8,
    );
  },
  /** a friend digs it out, for anybody who asks */
  askDig(k) {
    if (this.dug?.k !== k) return;
    this.unbury(k);
    this.ui.say(pick(['Juno', 'Teo']), pick(SAY.help), 2.6);
  },
  // ---------- where somebody stands ----------
  /** what is under somebody's feet, kept while they are in the air. Snow flies when they land in it */
  stood(k, impact = 0) {
    const p = k.a.pos,
      n = this.phys.near(p.x, p.y + 0.04, p.z, this.phys.now, 'crew');
    if (n.d > 0.2) return;
    k.on = n.s;
    if (impact > 2.5) {
      const mt = this.phys.skin(n.s, p.x, p.y, p.z);
      if (mt.tone !== 'snow') return;
      const deep = mt === MATS.powder ? 1 : 0.4,
        b = clamp(impact / 6, 0.4, 1.3) * deep;
      this.fx.puff(p, V(0, 1, 0), 3 + ((b * 9) | 0), 0.4 + b * 0.6, '#f6f9ff', 0.4 + b * 0.4);
      this.fx.spray(p, V(0, 1, 0), 8 + ((b * 34) | 0), 1.6 + b * 2.6, WHITE, 0.022 + b * 0.014, 0.95, 0.9);
      if (deep === 1) {
        this.fx.ring(V(p.x, p.y + 0.02, p.z), V(0, 1, 0), 0.9 + b * 0.6, '#ffffff', 0.5);
        Snd.sfx.step(1.8);
      }
    }
  },
};
