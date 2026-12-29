// The signature moves. Bigger than anything a ball can do by itself, and one thing at a time: the name over the thrower's head
// with a sound of its own as it leaves the hand, then one huge clean shape that belongs to this move only, with the ball in plain sight
// in the middle of it. No cut-in, no flash and no other throw sound goes with it.
//
// In order: ready() the meter is full, armed() the button is pressed with the ball in hand, off() taken back, threw() it leaves the hand
// (name over the head, its own sound), then start() the move itself, which can be in the same tick or later.
//
// Two halves. armed(), threw(), start(), hit() and end() answer the simulation's events: they are keyed, so an event that arrives twice draws once and
// one that never happened fades out. live() draws whatever lasts, straight from the state of the ball, with nothing to take back.
import { THREE } from '../render.js';
import { clamp, damp, lerp, smooth } from '../util.js';
import { ink, lift, P } from './ink.js';
import { S, BRUSH } from './marks.js';
import { Strip } from './path.js';
import { MOST } from '../net/clean.js';
import { Names } from './names.js';
import { sigsound } from '../sigsound.js';
import { SIGS } from '../sim/signature.js';
import { T } from '../tuning.js';
const V = () => new THREE.Vector3(),
  A = V(),
  B = V(),
  C = V(),
  D = V(),
  E = V(),
  N = V(),
  UP = new THREE.Vector3(0, 1, 0);
/** what a ball in the air shrinks towards when it is very far, in pixels across of a 720 picture and of an upright phone, and its edge of
 *  ink as a part of that. It never gets there: a ball that stops shrinking looks as if it grows, and you cannot tell how far it is */
const SMALL = { px: 4.5, phone: 6 },
  RIM = 0.16;
/** [main, deep, the sign that stands for it or null] */
const LOOK = {
  swap: [P.butter, P.vermilion, 'swap'],
  freeze: [P.white, P.sky, null],
  steer: [P.mint, P.jade, null],
  giant: [P.coral, P.vermilion, null],
  rewind: [P.lilac, P.cobalt, 'back'],
  volley: [P.butter, P.pink, null],
  ghost: [P.white, P.lilac, null],
  roller: [P.mint, P.olive, 'loop'],
  pinball: [P.pink, P.cobalt, null],
  zip: [P.sky, P.cobalt, null],
  bubble: [P.sky, P.lilac, null],
  wall: [P.butter, P.vermilion, null],
  portal: ['#8a4fe0', '#ffb02e', null],
  anchor: ['#35b6e6', P.cobalt, null],
  corner: [P.mint, P.jade, null],
  echo: [P.coral, P.butter, null],
};
/** a thick twisted rope. vD: side, metres along, how far it is stretched (1 = not), 0 at both ends */
const ropeF = /* glsl */ `precision highp float; in vec4 vD; out vec4 o; ${BRUSH}
uniform vec3 uA,uB,uInk; uniform float uAlpha;
void main(){ float s=vD.x,d=1.-abs(s); float f=fract(vD.y/vD.z*5.+s*.42); vec3 c=mix(uB,uA,edge(.36-abs(f-.5))); c=mix(uInk,c,edge(d-.3)); o=vec4(c,uAlpha*edge(d)); if(o.a<.01) discard; }`,
  KNOTS = 16;
const PAD = 1; // the wall of 'wall': its coloured rim is 0.9 m from the middle, where the simulation's wall ends (T.sig.wallR)
const HUGE = 0.8; // how big 'giant' is drawn, m. The simulation's is 0.2: this is only for the eye
const ease = (a) => 1 - (1 - a) ** 3;
/** a pillar of paint that shoots up and thins away */
const pillar = (m, a) => {
  m.grow = Math.min(1, a * 6);
  m.dry = a < 0.35 ? 0 : ((a - 0.35) / 0.65) * 1.9;
};
const wave = (m, a) => {
  m.grow = lerp(0.15, 1, ease(a));
  m.k0 = (0.2 * (1 - a) ** 1.2 + 0.01) * m.grow;
  m.alpha = 1 - a * a;
};
const shut = (m, a) => {
  m.grow = 1 - ease(a) * 0.8;
  m.k0 = 0.16 * m.grow;
};
/** dust: rolls outwards along the ground, swells, and is eaten from one side */
const dust = (m, a, dt) => {
  m.p.addScaledVector(m.vel, dt * (1 - a) ** 1.5);
  m.size = m.x0 * lerp(0.45, 1.3, ease(a));
  m.dry = a < 0.35 ? 0 : ((a - 0.35) / 0.65) * 0.98;
};
/** the wall gives, swings back past flat, and is gone */
const boing = (m, a) => {
  m.grow = 1 + 0.3 * Math.sin(a * 13) * (1 - a);
  m.alpha = a > 0.6 ? (1 - a) / 0.4 : 1;
};
const title = (id, person) => person?.sigName || id[0].toUpperCase() + id.slice(1);
export class Signature {
  constructor(fx) {
    this.fx = fx;
    this.names = new Names(fx);
    this.now = Array.from({ length: MOST }, () => ({
      id: '',
      key: '',
      t: 0,
      top: 0,
      big: 0,
      air: false,
      vel: V(),
      holes: [],
      line: null,
      L0: 1,
      v: 0,
      gone: 9,
      last: V(),
      plane: false,
      pp: V(),
      pn: V(),
      dir: V(),
      at: V(),
      nrm: V(),
    }));
  }
  /** how loud: all of it for you, less for other people, times the setting */
  force(k) {
    return this.fx.show.force(k);
  }
  /** so many pixels of a 720 picture, at that place in the world */
  size(at, px) {
    return clamp(at.distanceTo(this.fx.R.cam.position) * this.fx.px * px, 0.08, 5);
  }
  hoop(at, n, size, a, key, slot, life = 0.5, wait = 0) {
    const m = this.fx.world.spawn(S.DISC, life, key, slot).col(a);
    m.p.copy(at);
    if (n) m.on_(n, size, size);
    else {
      m.face = 1;
      m.size = size;
    }
    m.wait = wait;
    m.bias = 0.15;
    m.move = wave;
    return m;
  }
  bar(a, b, w, col, deep, key, slot, life = 0.6, wait = 0) {
    const m = this.fx.world.spawn(S.STROKE, life, key, slot).col(col, deep);
    m.span(a, b, w, this.fx.R.cam.position);
    m.k0 = 1;
    m.k1 = 0.7;
    m.wait = wait;
    m.bias = 0.1;
    m.move = pillar;
    return m;
  }
  /** the person behind a kid: an entry of cast/index.js, or nobody in particular */
  who(k, person = k.who) {
    return person && typeof person === 'object' ? person : {};
  }
  /** the move this player has: from the simulation, or, in front of the select screen, from their file */
  move(k) {
    const id = SIGS[k.p?.sig]?.id;
    return id && id !== 'none' ? id : this.who(k).sig;
  }
  colour(k, id) {
    const w = this.who(k);
    return w.colour ? lift(w.colour) : LOOK[id]?.[0] || P.butter;
  }
  /** the colour for the ring round a ball that still has its move in it, or null */
  tint(k) {
    return k.b.sigR && k.st === 'fly' ? this.colour(k, this.move(k)) : null;
  }
  /** one sound of a signature throw, from where it happens */
  sound(k, id, part, key, near = false) {
    const fx = this.fx,
      at = D.set(k.a.pos.x, k.a.pos.y + 1.4, k.a.pos.z),
      mine = near || k === fx.me,
      dist = mine ? 0 : at.distanceTo(fx.R.cam.position);
    let pan = 0;
    if (!mine) {
      const e = fx.R.cam.matrixWorld.elements;
      at.sub(fx.R.cam.position).normalize();
      pan = clamp((at.x * e[0] + at.y * e[1] + at.z * e[2]) * 0.8, -1, 1);
    }
    const n = this.now[k.slot];
    // a new one from the same person ends the old one
    n.play?.stop();
    n.play = sigsound(id, part, { dist, pan });
    n.from = key;
  }
  /** online: that did not happen */
  drop(key) {
    this.names.drop(key);
    for (const n of this.now) {
      if (n.from === key) n.play?.stop(), (n.play = null);
      if (n.key === key) (n.holes.length = 0), (n.gone = 9), (n.id = '');
    }
  }
  /**
   * The name and the sound of somebody's signature throw with no throw behind it: for the screen where you pick a player.
   * person: an entry of cast/index.js. quiet: only the short sound. Returns { end() }
   */
  call(k, person, { quiet = false } = {}) {
    const id = person?.sig;
    if (!LOOK[id]) return { end() {} };
    this.sound(k, id, quiet ? 'ready' : 'throw', '', true);
    const n = quiet ? null : this.names.say(k, title(id, person), id, person.colour || LOOK[id][0]),
      s = this.now[k.slot],
      play = s.play;
    return {
      end() {
        if (n?.k === k) n.end();
        play?.stop();
      },
    };
  }
  /** readied: the ball is still in the hand */
  armed(k, e, key) {
    this.sound(k, e.id, 'ready', key);
    if (this.force(k) <= 0) return;
    const at = A.copy(k.ball.position),
      r = this.size(at, 60) * lerp(0.6, 1, this.force(k));
    this.hoop(at, null, r * 1.7, this.colour(k, e.id), key, k.slot, 0.35);
  }
  /** taken back */
  off(k, e, key) {
    const n = this.now[k.slot];
    n.play?.stop();
    if (this.force(k) > 0) {
      const at = A.copy(k.ball.position),
        m = this.hoop(at, null, this.size(at, 60), P.white, key, k.slot, 0.2);
      m.move = shut;
    }
  }
  /** it leaves the hand */
  threw(k, e, key) {
    this.now[k.slot].plane = false;
    this.now[k.slot].air = true;
    this.sound(k, e.id, 'throw', key);
    if (this.force(k) > 0) this.names.say(k, title(e.id, this.who(k)), e.id, this.colour(k, e.id), key);
  }
  /** no room to do it here: a small no, and the move goes on waiting */
  no(k, key) {
    if (k !== this.fx.me) return;
    const at = A.copy(k.ball.position);
    at.y += this.size(at, 60);
    this.fx.show.badge('cross', at, this.size(at, 34), P.white, P.vermilion, 0.4, key, k.slot);
  }
  /** the meter is full */
  ready(k, key) {
    const fx = this.fx;
    if (k === fx.me) fx.sound.sigReady();
    if (this.force(k) <= 0) return;
    A.set(k.p.x, k.p.gy + 0.04, k.p.z);
    this.hoop(A, UP, 1.7, P.butter, key, k.slot, 0.6);
  }
  start(k, e, key) {
    const fx = this.fx,
      s = this.now[k.slot],
      slot = k.slot,
      f = this.force(k),
      me = k === fx.me,
      [a, b, sign] = LOOK[e.id] || LOOK.swap;
    s.id = e.id;
    s.key = key;
    s.t = s.top = 0;
    s.from3 = s.plane = false;
    s.at.set(e.x, e.y, e.z);
    s.nrm.set(e.nx || 0, e.ny || 0, e.nz || 0);
    // its sound was heard when it left the hand. When you choose the moment, the short one says: now
    if (!e.auto && e.id !== 'portal' && !this.fresh(k, e.tick)) this.sound(k, e.id, 'ready', key);
    if (f <= 0) return;
    const at = A.set(e.x, e.y, e.z),
      r = this.size(at, 95) * lerp(0.55, 1, f);
    fx.world.hush(slot);
    // it starts as it leaves the hand: then the name is what you see, and the ball. Two people changing places have marks of their own
    const quiet = this.fresh(k, e.tick) || /swap|portal|anchor/.test(e.id);
    if (!quiet) this.hoop(at, null, r * 2.6, a, key, slot, 0.5);
    if (sign && !quiet && !this.named(k)) {
      B.copy(at);
      B.y += r * 1.25;
      fx.show.badge(sign, B, r * 0.95, P.white, b, 0.6, key, slot);
    }
    switch (e.id) {
      case 'swap':
        // a pillar in each colour where each of you was, and where each of you is now
        C.set(e.px ?? k.p.x, e.py ?? k.p.y, e.pz ?? k.p.z);
        for (const [p, c, d, w] of [
          [C, a, b, 0],
          [at, b, a, 0.05],
        ]) {
          const near = clamp((p.distanceTo(fx.R.cam.position) - 2) / 5);
          // behind whoever stands there, never across them
          N.copy(p).sub(fx.R.cam.position).setY(0).normalize().multiplyScalar(0.6);
          B.copy(p).add(N);
          B.y -= 0.9;
          D.copy(p).add(N);
          D.y += 1.5;
          // where the camera stands close it is only the ring on the floor
          if (near > 0.15) this.bar(B, D, 0.2 * near, c, d, key, slot, 0.5, w);
          B.copy(p);
          B.y = fx.game.phys.ground(p.x, p.y, p.z) ?? k.p.gy;
          B.y += 0.05;
          this.hoop(B, UP, 1.7, c, key, slot, 0.6, w);
        }
        break;
      case 'portal':
        // it goes in the way it flew until now, and comes out at t, straight away from the surface
        s.holes = [this.hole(k, at, N.copy(s.vel))];
        if (e.tx !== undefined) s.holes.push(this.hole(k, C.set(e.tx, e.ty, e.tz), N.set(e.nx, e.ny, e.nz)));
        fx.flight.trails[slot].n = 0;
        break;
      case 'anchor':
        // t: the point it hangs from
        s.at.set(e.tx ?? e.x, e.ty ?? e.y, e.tz ?? e.z);
        s.L0 = 0;
        s.gone = -1;
        break;
      case 'freeze':
        // six thick spokes: a snowflake with an empty middle. live() keeps it there
        this.spokes(at, r, 6, 0.75, 1.7, a, b, key, slot, 0.45);
        break;
      case 'giant':
        // the push: dust from under the feet
        B.set(k.p.x, k.p.gy + 0.05, k.p.z);
        this.hoop(B, UP, 2.6, P.white, key, slot, 0.5);
        fx.show.puffs(B, 7, 0.42, P.cream, P.lilac, key, slot);
        if (me) fx.game.fx.shake(0.35);
        break;
      case 'volley':
        N.set(e.nx ?? k.b.vx, e.ny ?? k.b.vy, e.nz ?? k.b.vz).normalize();
        fx.show.star(at, r * 1.5, a, b, 0.3, key, slot, 8, 0.5).dry = 0.4;
        for (let i = -1; i <= 1; i++) {
          B.copy(at).addScaledVector(N, r * 0.8);
          B.y += i * r * 0.55;
          D.copy(B).addScaledVector(N, r * (i ? 1.8 : 2.8));
          this.bar(B, D, r * 0.13, i ? a : P.white, b, key, slot, 0.35);
        }
        break;
      case 'bubble':
        this.hoop(at, null, r * 1.5, P.white, key, slot, 0.35, 0.05);
        break;
      case 'zip':
        this.spokes(at, r, 5, 0.9, 1.9, a, b, key, slot, 0.35);
        break;
      case 'corner': {
        // a right angle drawn thick in the air: in the way it came, out the way it goes
        N.set(e.ox ?? 0, 0, e.oz ?? 0).normalize();
        D.set(e.nx ?? 0, 0, e.nz ?? 0).normalize();
        B.copy(at).addScaledVector(N, -r * 3.2);
        this.bar(B, at, r * 0.13, a, b, key, slot, 0.55);
        C.copy(at).addScaledVector(D, r * 3.2);
        this.bar(at, C, r * 0.13, P.white, b, key, slot, 0.5, 0.06);
        this.hoop(at, N, r * 1.3, b, key, slot, 0.3);
        break;
      }
      case 'echo':
        // the surface that is not there, three times, each fainter and wider
        for (let i = 0; i < 3; i++) {
          B.copy(at).addScaledVector(s.nrm, -0.05 - i * 0.02);
          this.hoop(B, s.nrm, r * (1.6 + i * 0.9), i === 1 ? P.white : a, key, slot, 0.45, i * 0.11);
        }
    }
  }
  /** did the throw itself happen in this very tick? */
  fresh(k, tick) {
    return this.fx.seen.has(`${k.slot}:sigthrow:${tick}`);
  }
  /** n thick strokes pointing out of an empty circle, in the plane of the picture */
  spokes(at, r, n, r0, r1, a, b, key, slot, life) {
    const e = this.fx.R.cam.matrixWorld.elements;
    for (let i = 0; i < n; i++) {
      const q = (i / n) * Math.PI * 2 + Math.PI / 2,
        x = Math.cos(q),
        y = Math.sin(q);
      D.set(e[0] * x + e[4] * y, e[1] * x + e[5] * y, e[2] * x + e[6] * y);
      B.copy(at).addScaledVector(D, r * r0);
      C.copy(at).addScaledVector(D, r * r1);
      this.bar(B, C, r * 0.15, a, b, key, slot, life);
    }
  }
  /** what the move does to a bounce */
  hit(k, e, key) {
    const s = this.now[k.slot],
      at = A.set(e.x, e.y, e.z),
      n = N.set(e.n[0], e.n[1], e.n[2]);
    s.plane = true;
    s.pp.copy(at);
    s.pn.copy(n);
    if (this.id(k) === 'giant' && this.force(k) > 0 && e.v >= 1) this.land(k, at, n, key);
  }
  /** a target for the pinball, marked before the throw */
  mark(k, e, key) {
    this.sound(k, 'pinball', 'ready', key);
    if (this.force(k) > 0)
      this.hoop(A.set(e.x, e.y, e.z), null, this.size(A, 60), this.colour(k, 'pinball'), key, k.slot, 0.35);
  }
  /** one of the two holes of 'portal'. It lies on its surface, but never so flat to you that you cannot see into it */
  hole(k, at, n) {
    const h = { p: V().copy(at), n: V().copy(n), t: 0, shut: -1, out: false, z: 0 },
      to = E.copy(this.fx.R.cam.position).sub(at).normalize();
    if (h.n.lengthSq() < 1e-4) h.n.copy(to);
    h.n.normalize();
    h.way = V().copy(h.n); // the way the ball goes
    if (h.n.dot(to) < 0) h.n.negate();
    const c = h.n.dot(to);
    if (c < 0.6) h.n.addScaledVector(to, 1.15 * (0.6 - c) + 0.25).normalize();
    h.z = Math.max(0.7, this.size(at, 76));
    return h;
  }
  holes(k, s, dt) {
    const l = s.holes,
      W = this.fx.world,
      [a, b] = LOOK.portal,
      ball = k.ball.position;
    // the ball is out: the first snaps shut, the second bursts
    if (l.length > 1 && !l[1].out && (s.passed || ball.distanceToSquared(l[1].p) < ball.distanceToSquared(l[0].p))) {
      const h = l[1];
      h.out = true;
      h.t = Math.max(h.t, 0.1);
      h.pop = 0;
      this.sound(k, 'portal', 'end', s.key);
      // spat out: thick strokes along the way it goes, and drops of paint
      D.set(h.way.y, h.way.z, h.way.x).cross(h.way).normalize();
      E.crossVectors(h.way, D);
      for (let i = 0; i < 9; i++) {
        const q = (i / 9) * Math.PI * 2;
        N.copy(D).multiplyScalar(Math.cos(q)).addScaledVector(E, Math.sin(q));
        B.copy(h.p).addScaledVector(N, h.z * 0.95);
        C.copy(h.p)
          .addScaledVector(N, h.z * (1.75 + (i % 2) * 0.35))
          .addScaledVector(h.way, h.z * 0.9);
        this.bar(B, C, h.z * 0.12, i % 2 ? a : b, i % 2 ? P.plum : P.vermilion, s.key, k.slot, 0.42).bias = 0.4;
      }
      this.fx.game.fx.spray(h.p, h.way, 20, 6, [a, b], 0.05);
    }
    s.passed = false;
    for (let i = l.length; i--; ) {
      const h = l[i];
      h.t += dt;
      if (h.shut < 0 && (h.t > 2.5 || (h.out && (h.pop += dt) > 0.42) || (!i && l[1]?.out && h.t > 0.24))) h.shut = 0;
      if (h.shut >= 0) h.shut += dt;
      const open =
          h.t < 0.1 ? lerp(0.1, 1.18, h.t / 0.1) : 1 + 0.18 * Math.exp(-(h.t - 0.1) * 14) * Math.cos((h.t - 0.1) * 26),
        // swells for an instant and is gone
        shut = h.shut < 0 ? 1 : h.shut < 0.05 ? 1 + h.shut * 3 : 1.15 * (1 - (h.shut - 0.05) / 0.13),
        burst = h.out ? 1 + 0.4 * Math.exp(-h.pop * 9) : 1;
      if (shut <= 0) {
        l.splice(i, 1);
        continue;
      }
      const z = h.z * open * shut * burst,
        turn = this.fx.t * (i ? -7 : 7);
      for (let j = 0; j < 5; j++) {
        const m = W.put(j < 4 ? S.DISC : S.SIGN);
        if (j === 4) m.col('#e8590c', '#ffb02e').cell = 'spiral';
        else m.col([P.ink, a, '#b98af5', b][j], [P.ink, '#6a35bd', a, '#ff9a1f'][j]);
        m.p.copy(h.p).addScaledVector(h.n, 0.05 + 0.004 * j);
        const q = z * [1.2, 1.08, 0.9, 0.66, 0.6][j];
        m.on_(h.n, q, q, UP, j === 4 ? turn : j * 0.8 + turn * 0.12);
        m.sd = 0.2 + i * 0.31 + j * 0.07;
        // the rim is brushed on: a ragged light stroke lies in it
        if (j === 2) {
          m.k0 = 0.1;
          m.k1 = 1;
        }
        m.bias = 0.3 + j * 0.02;
      }
    }
  }
  /** the rope of 'anchor', from the anchor in the air to the ball, and what it does when the ball lets go */
  rope(k, s, dt, on) {
    if (on) s.gone = 0;
    else if (s.gone >= 0) s.gone += dt;
    const free = !on,
      t = s.gone;
    if (s.line && (t < 0 || t > 0.62)) s.line.mesh.visible = false;
    if (t < 0 || t > 0.62) return;
    if (!s.line) {
      s.line = new Strip(ropeF, 7, { uA: { value: ink('#ffe2ae') }, uB: { value: ink('#d9883c') }, uInk: { value: ink(P.ink) } }, {}, KNOTS); // prettier-ignore
      s.line.mesh.material.uniforms.uBias.value = 0.05;
      this.fx.group.add(s.line.mesh);
    }
    const W = this.fx.world,
      eye = this.fx.R.cam.position,
      z = Math.max(0.36, this.size(s.at, 60)),
      sway = free ? Math.sin(t * 38) * 0.5 * (1 - t / 0.62) : 0;
    if (on) s.last.copy(k.ball.position);
    // let go: it flies back past the anchor like elastic, hangs there and is gone
    const q = free ? 1 - 1.35 * ease(Math.min(1, t / 0.26)) + 0.35 * ease(clamp((t - 0.26) / 0.24)) : 1;
    A.copy(s.at);
    C.copy(s.last).sub(A);
    const far = C.length();
    if (on) {
      s.L0 = s.L0 ? Math.min(s.L0, Math.max(0.5, far)) : Math.max(0.5, far);
      s.v = Math.hypot(k.b.vx, k.b.vy, k.b.vz);
    }
    const pull = on ? 1 + s.v / 22 : Math.max(0.5, Math.abs(q)),
      w = Math.max(0.05, this.size(s.at, 10)) / Math.sqrt(pull);
    if (far > 0.05) {
      s.line.start();
      D.copy(C).normalize();
      N.crossVectors(D, E.copy(A).sub(eye)).normalize();
      for (let i = 0; i < KNOTS; i++) {
        const u = i / (KNOTS - 1),
          // tight while it carries the ball, a wave runs through it once it does not
          wave = free
            ? Math.sin(u * 9 - t * 40) * 0.32 * u * (1 - t / 0.62)
            : Math.sin(u * Math.PI) * 0.05 * Math.sin(this.fx.t * 30) * Math.min(1, s.v / 12);
        B.copy(A)
          .addScaledVector(C, u * q)
          .addScaledVector(N, wave * Math.min(far, 1.6));
        const h = w * (free ? clamp((0.62 - t) / 0.12) : 1);
        s.line.add(
          B.x - N.x * h,
          B.y - N.y * h,
          B.z - N.z * h,
          B.x + N.x * h,
          B.y + N.y * h,
          B.z + N.z * h,
          u * far,
          pull,
          1,
        );
      }
      s.line.end();
    }
    const m = W.put(S.SIGN).col(LOOK.anchor[0], P.ink),
      grow = on ? Math.min(1.12, 0.2 + s.t * 9) - 0.12 * clamp((s.t - 0.1) * 12) : clamp((0.62 - t) / 0.14);
    m.cell = 'anchor';
    m.face = 1;
    m.size = z * grow;
    // the rope is tied to its ring, and it has dug itself into the air on the other side
    const c = this.fx.R.cam.matrixWorld.elements;
    m.turn = Math.atan2(-(C.x * c[0] + C.y * c[1] + C.z * c[2]), C.x * c[4] + C.y * c[5] + C.z * c[6]) + sway;
    const down = z * grow * 0.62;
    m.p.set(
      s.at.x + (-c[4] * Math.cos(m.turn) + c[0] * Math.sin(m.turn)) * down,
      s.at.y + (-c[5] * Math.cos(m.turn) + c[1] * Math.sin(m.turn)) * down,
      s.at.z + (-c[6] * Math.cos(m.turn) + c[2] * Math.sin(m.turn)) * down,
    );
    m.bias = 0.2;
  }
  /** the move does its thing on the way: off to the next target, into the wall, onto it */
  turn(k, e, key) {
    const s = this.now[k.slot],
      f = this.force(k);
    if (f <= 0) return;
    const [a, b] = LOOK[e.id] || LOOK.swap,
      at = A.set(e.x, e.y, e.z),
      r = this.size(at, 95) * lerp(0.55, 1, f),
      n = N.set(e.nx || 0, e.ny || 0, e.nz || 0),
      flat = n.lengthSq() > 0.5 ? n : null;
    this.fx.world.hush(k.slot);
    if (e.id === 'portal') return void (s.passed = true);
    this.hoop(at, flat, r * 2.4, a, key, k.slot, 0.5);
    if (e.id === 'pinball') {
      if (s.from3) this.bar(s.dir, B.copy(at), r * 0.09, a, b, key, k.slot, 0.35);
      s.from3 = true;
      s.dir.copy(at);
    } else this.hoop(at, flat, r * 1.5, b, key, k.slot, 0.55, 0.08);
  }
  end(k, e, key) {
    const s = this.now[k.slot],
      id = e.id || s.id,
      f = this.force(k);
    s.id = '';
    // the simulation has no bounce to report for a wall that is not there: this is where you hear it
    if (id === 'wall' && e.why === 'bounces') this.sound(k, id, 'ready', key);
    if (id === 'portal') s.passed = true;
    if (id === 'anchor') this.sound(k, id, 'end', key);
    if (f <= 0 || e.x === undefined) return;
    const [a, b] = LOOK[id] || LOOK.swap,
      at = A.set(e.x, e.y, e.z),
      r = this.size(at, 95) * lerp(0.55, 1, f);
    if (id === 'freeze') {
      // it breaks
      this.hoop(at, null, r * 2, a, key, k.slot, 0.3);
      this.fx.game.fx.spray(at, UP, 14, 3, [a, b], 0.03);
    } else if (id === 'giant') {
      if (e.why === 'bounces') this.land(k, at, s.plane ? N.copy(s.pn) : UP, key);
    } else if (id === 'bubble') {
      // pop: short strokes outwards, and nothing left in the middle
      this.spokes(at, r, 7, 0.95, 1.35, a, P.white, key, k.slot, 0.25);
      if (k === this.fx.me) this.fx.sound.ability('drop');
    } else if (id === 'wall') {
      if (e.why !== 'bounces' || s.nrm.lengthSq() < 0.5) return void this.hoop(at, null, r * 1.6, a, key, k.slot, 0.3);
      for (let i = 0; i < 4; i++) {
        const m = this.fx.world.spawn(S.DISC, 0.4, key, k.slot).col([P.ink, a, b, P.white][i]),
          z = PAD * [1.08, 1, 0.66, 0.3][i];
        m.p.copy(s.at).addScaledVector(s.nrm, 0.004 * i);
        m.on_(s.nrm, z, z);
        m.bias = 0.02 * i;
        m.move = boing;
      }
    }
  }
  /** which move is running on this ball: from the simulation, never from what was drawn */
  id(k) {
    const q = k.b?.sig;
    return typeof q === 'string' ? q : q ? SIGS[q]?.id || '' : '';
  }
  /** the pinball's targets, numbered, from the moment they are marked until the ball has been there */
  marks(k, id) {
    const n = k.b.kn || 0,
      on = id === 'pinball';
    if (!n || !(on || (k.p.sigOn && this.move(k) === 'pinball'))) return;
    const c = this.colour(k, 'pinball');
    // with three of them a mark goes when the ball has been sent on from it. With fewer it comes round again
    for (let i = on && n > 2 ? Math.max(0, T.sig.pinN - k.b.sigN - 1) : 0; i < n; i++) {
      const at = B.set(k.b['k' + i * 3], k.b['k' + (i * 3 + 1)], k.b['k' + (i * 3 + 2)]),
        r = this.size(at, 24);
      const m = this.fx.world.put(S.SIGN).col(c, P.ink);
      m.cell = String(i + 1);
      m.p.copy(at);
      m.face = 1;
      m.size = r * 0.8;
      m.bias = 0.3;
    }
  }
  /** is their name still up? Then no sign next to it */
  named(k) {
    return this.names.all.some((n) => n.k === k);
  }
  /** a signature throw is in the air, from the hand until somebody has the ball: it keeps its trail and stays easy to see */
  loud(k) {
    return (k.st === 'fly' || k.st === 'loose') && !!(this.now[k.slot].air || k.b.sigR || this.id(k));
  }
  /** until the move is over and the name is gone, nothing that helps you stand or catch. Only the last half second belongs to the catch */
  busy(k) {
    const soon = this.fx.flight.plan.in;
    return this.named(k) || (!!(k.b.sigR || this.id(k)) && !(k.st === 'fly' && soon >= 0 && soon < 0.5));
  }
  /**
   * How big the ball is drawn. As big as it is, far away a little more so that it is not lost (least), in a signature throw a bit more, and 'giant'
   * is huge. Only the picture: the simulation's ball keeps its size. A ball drawn bigger is kept out of the ground and the walls
   */
  grow(k, dt, play) {
    const s = this.now[k.slot],
      b = k.b,
      p = k.ball.position,
      r = b?.r;
    if (k.st !== 'fly' && k.st !== 'loose') s.air = false;
    this.rim(k, 0);
    if (!(r > 0) || k.gift || !(k.st === 'fly' || k.st === 'loose' || k.st === 'hand')) return void (s.big = 0);
    const least = play && k.st !== 'hand' ? this.least(k, r) : r;
    let want = r;
    if (play && this.loud(k) && this.force(k) > 0) {
      const px = p.distanceTo(this.fx.R.cam.position) * this.fx.px;
      if (this.id(k) === 'giant') {
        want = clamp(HUGE, px * 60, px * 110);
        // it grows as it leaves, and never swallows whoever throws or catches it
        want = Math.max(r, Math.min(want, 0.55 * Math.hypot(p.x - k.p.x, p.y - k.p.y - 1.2, p.z - k.p.z)));
      } else want = least * 1.2;
    }
    s.big = k.st === 'hand' || !s.big ? r : damp(s.big, want, 16, dt);
    if (s.big < r * 1.02) s.big = Math.max(r, want === r ? r : s.big);
    if (k.st !== 'hand') s.big = Math.max(s.big, least);
    if (Math.abs(k.ball.scale.x - s.big) > 1e-4) k.ball.scale.setScalar(s.big);
    if (s.big < r * 1.01) return;
    // nobody loses a giant: that one needs no edge
    if (s.big < least * 2.5) this.rim(k, clamp((least / r - 1) * 4));
    if (!this.loud(k)) return this.clear(p, s.big);
    const o = this.fx.show.t[k.slot],
      hit = s.plane;
    // the wall it is going to hit first, then the last one it did
    if (hit || o?.has) {
      const n = hit ? s.pn : o.nrm,
        at = hit ? s.pp : o.first,
        d = (p.x - at.x) * n.x + (p.y - at.y) * n.y + (p.z - at.z) * n.z;
      if (d > -0.4 && d < s.big) p.addScaledVector(n, s.big - d);
    }
    const g = this.fx.game.phys.ground(p.x, p.y, p.z);
    if (g > -50) p.y = Math.max(p.y, g + s.big);
  }
  /** how big it is drawn: its own size, and far away a little more, but always smaller the further it goes. In somebody's reach its own */
  least(k, r) {
    const fx = this.fx,
      p = k.ball.position,
      phone = fx.H > fx.W && fx.W < 500,
      // metres to half of so many pixels, there where it is
      m = p.distanceTo(fx.R.cam.position) * fx.px * (phone ? SMALL.phone / fx.s : SMALL.px) * 0.5,
      far = Math.cbrt(r ** 3 + m ** 3),
      body = Math.hypot(p.x - k.p.x, Math.max(0, Math.abs(p.y - k.p.y - 1) - 0.6), p.z - k.p.z) - 0.4;
    return lerp(r, far, smooth(0.5, 1.4, Math.min(body, p.distanceTo(k.a.hand))));
  }
  /** move it out of whatever it touches, twice for a corner. Nothing of this reaches the simulation */
  clear(p, r) {
    const phys = this.fx.game.phys;
    for (let i = 0; i < 2; i++) {
      const h = phys.near(p.x, p.y, p.z, phys.now, 'view');
      if (!(h.d < r) || h.d < -0.2) return;
      const d = r - h.d;
      p.set(p.x + h.nx * d, p.y + h.ny * d, p.z + h.nz * d);
    }
  }
  /** a thin edge of ink round a ball far away, so it is seen on a pale wall too. on: 0 none .. 1 all of it */
  rim(k, on) {
    const l = (this.rims ||= []);
    let m = l[k.slot];
    if (!m) {
      if (!on) return;
      m = l[k.slot] = new THREE.Mesh(
        new THREE.RingGeometry(1 - RIM, 1, 28),
        new THREE.MeshBasicMaterial({ color: P.ink, toneMapped: false, fog: false }),
      );
      m.frustumCulled = false;
      this.fx.group.add(m);
    }
    m.visible = on > 0;
    if (!on) return;
    m.on = on;
  }
  /** once the ball is where it will be drawn */
  rimAt(k) {
    const m = this.rims?.[k.slot];
    if (!m?.visible) return;
    m.position.copy(k.ball.position);
    m.quaternion.copy(this.fx.R.cam.quaternion);
    m.scale.setScalar(k.ball.scale.x * (1 + (RIM / (1 - RIM)) * m.on));
  }
  /** something very big comes down here: a shock through the ground, cracks, dust that rolls away, and you feel it */
  land(k, at, n, key) {
    const fx = this.fx,
      s = this.now[k.slot];
    // the last bounce arrives twice, as a hit and as the end of the move
    if (fx.t - (s.land ?? -9) < 0.1) return;
    s.land = fx.t;
    const [a, b] = LOOK.giant,
      R = Math.max(s.big || 0, this.size(at, 60));
    this.hoop(at, n, R * 5, P.white, key, k.slot, 0.6);
    const m = fx.show.badge('crack', at, R * 1.7, P.plum, P.plum, 0.7, key, k.slot);
    m.p.addScaledVector(n, 0.02);
    m.face = 0;
    m.on_(n, R * 1.7, R * 1.7);
    m.x0 = m.x1 = R * 1.7;
    // two rows of dust, away from the middle along the surface
    D.set(n.y, n.z, n.x).cross(n).normalize();
    E.crossVectors(n, D);
    for (let i = 0; i < 16; i++) {
      const q = (i / 16) * Math.PI * 2 + (i % 2) * 0.2,
        w = fx.world.spawn(S.PUFF, 0.75 + (i % 3) * 0.14, key, k.slot).col(P.cream, i % 2 ? P.coral : P.lilac);
      w.vel.copy(D).multiplyScalar(Math.cos(q)).addScaledVector(E, Math.sin(q));
      w.p
        .copy(at)
        .addScaledVector(w.vel, R * 0.9)
        .addScaledVector(n, R * 0.25);
      w.vel.multiplyScalar(R * (i % 2 ? 4.6 : 2.6)).addScaledVector(n, R * 0.7);
      w.face = 1;
      w.x0 = R * (i % 2 ? 0.42 : 0.6);
      w.turn = i * 1.7;
      w.bias = 0.3;
      w.move = dust;
    }
    fx.game.fx.spray(at, n, 22, 5, [a, b], 0.06);
    const far = at.distanceTo(k === fx.me ? k.ball.position : fx.R.cam.position);
    const f = k === fx.me ? 1 : clamp(1 - far / 25) * 0.5;
    fx.game.fx.shake(0.75 * f);
    fx.game.fx.kick(-0.5 * f, 0, 0.12 * f, 0, 0);
    if (k === fx.me) fx.game.fx.rumble(1, 0.6, 260);
  }
  /** a small white spot behind the ball, so that you can always see where it is, whatever is painted around it */
  back(k) {
    const at = A.copy(k.ball.position),
      eye = this.fx.R.cam.position,
      px = at.distanceTo(eye) * this.fx.px,
      r = k.ball.scale.x + px * 4;
    D.copy(at).sub(eye).normalize();
    at.addScaledVector(D, k.ball.scale.x * 1.2);
    for (let i = 0; i < 2; i++) {
      const m = this.fx.world.put(S.DISC).col(i ? P.white : P.ink);
      m.p.copy(at);
      m.face = 1;
      m.size = (r + (i ? 0 : px * 2.5)) / 0.9;
      m.bias = 0.02 * i;
    }
  }
  live(k, dt) {
    const fx = this.fx,
      s = this.now[k.slot],
      id = this.id(k),
      f = this.force(k),
      W = fx.world,
      t = fx.flight.trails[k.slot];
    t.fat = id === 'steer' || id === 'volley' || id === 'zip' ? 1.3 : 1;
    s.t = id ? s.t + dt : 0;
    if (s.holes.length) this.holes(k, s, dt);
    else if (k.st === 'fly') s.vel.set(k.b.vx, k.b.vy, k.b.vz);
    if (s.gone < 1) this.rope(k, s, dt, id === 'anchor' && k.st === 'fly');
    if (f <= 0) return;
    if (k.st === 'fly' && (id || k.b.sigR)) this.back(k);
    this.marks(k, id);
    if (!id && k.st === 'fly') return;
    if (!id && k.p.sigOn) {
      // loaded: a band of the player's colour round the ball in the hand. In the air the trail has the colour
      const c = this.colour(k, this.move(k)),
        q = A.copy(k.ball.position),
        z = this.size(q, 34) * lerp(0.7, 1, f);
      for (let i = 0; i < 2; i++) {
        const m = W.put(S.DISC).col(i ? c : P.ink);
        m.p.copy(q);
        m.face = 1;
        m.size = z * (1 + 0.07 * Math.sin(fx.t * 7)) + (i ? 0 : z * 0.09);
        m.k0 = i ? 0.17 : 0.31;
        m.bias = 0.2 + i * 0.03;
      }
      return;
    }
    if (!id) {
      // a full meter: a quiet ring under your feet, turning slowly. Nothing that nags
      if ((k.p.meter ?? 0) >= 1 && k.p.y - k.p.gy < 0.4) {
        for (let i = 0; i < 2; i++) {
          const m = W.put(S.DISC).col(i ? P.butter : P.ink);
          m.p.set(k.p.x, k.p.gy + 0.03, k.p.z);
          m.on_(UP, i ? 0.62 : 0.68, i ? 0.62 : 0.68, D.set(Math.sin(fx.t), 0, Math.cos(fx.t)));
          m.k0 = i ? 0.13 : 0.24;
          m.k1 = 3;
          m.bias = 0.04 + i * 0.02;
          m.alpha = 0.9;
        }
      }
      return;
    }
    const [a, b] = LOOK[id] || LOOK.swap,
      at = A.copy(k.ball.position),
      r = this.size(at, 70) * lerp(0.6, 1, f),
      left = clamp((k.b.sigT ?? 1) / (s.top = Math.max(s.top, k.b.sigT ?? 1, 0.01)));
    // how long it still lasts: its shape gets smaller. No ring, there is one thing to look at and that is the ball
    if (id === 'freeze') {
      const e = fx.R.cam.matrixWorld.elements;
      for (let i = 0; i < 6; i++) {
        const q = (i / 6) * Math.PI * 2 + Math.PI / 2,
          x = Math.cos(q),
          y = Math.sin(q),
          m = W.put(S.STROKE).col(a, b);
        D.set(e[0] * x + e[4] * y, e[1] * x + e[5] * y, e[2] * x + e[6] * y);
        B.copy(at).addScaledVector(D, r * 0.45);
        C.copy(at).addScaledVector(D, r * (0.6 + 0.75 * left));
        m.span(B, C, r * 0.13, fx.R.cam.position);
        m.k0 = 0.7;
        m.k1 = 1;
        m.bias = 0.25;
      }
    } else if (id === 'steer') {
      // which way it is being pushed, or going: beside the ball and never on it
      const m = W.put(S.SIGN).col(P.white, b),
        e = fx.R.cam.matrixWorld.elements;
      N.set(k.b.sigX || 0, k.b.sigY || 0, k.b.sigZ || 0);
      if (N.lengthSq() < 0.02) N.set(k.b.vx, k.b.vy, k.b.vz);
      N.normalize();
      m.cell = 'chev';
      m.p.copy(at).addScaledVector(N, r * 1.5);
      m.face = 1;
      m.size = r * (0.35 + 0.35 * left);
      m.turn = Math.atan2(N.x * e[4] + N.y * e[5] + N.z * e[6], N.x * e[0] + N.y * e[1] + N.z * e[2]);
      m.bias = 0.4;
    } else if (id === 'rewind' && !this.named(k)) {
      const m = W.put(S.SIGN).col(P.white, b);
      m.cell = 'back';
      m.p.copy(at);
      m.p.y += r * 1.1;
      m.face = 1;
      m.size = r * 0.7;
      m.bias = 0.4;
    } else if (id === 'ghost') {
      const m = W.put(S.DISC).col(a);
      m.p.copy(at);
      m.face = 1;
      m.size = r * (0.8 + 0.12 * Math.sin(fx.t * 9));
      m.k0 = 0.1;
      m.bias = 0.25;
    } else if (id === 'bubble') {
      // a skin that breathes, and one fat highlight
      for (let i = 0; i < 2; i++) {
        const m = W.put(S.DISC).col(i ? a : P.ink);
        m.p.copy(at);
        m.face = 1;
        m.size = r * (0.95 + 0.05 * Math.sin(fx.t * 5)) + (i ? 0 : r * 0.05);
        m.k0 = i ? 0.1 : 0.19;
        m.bias = 0.25 + i * 0.03;
      }
      const e = fx.R.cam.matrixWorld.elements,
        m = W.put(S.STROKE).col(P.white, P.white);
      B.copy(at).add(
        D.set(-0.62 * e[0] + 0.3 * e[4], -0.62 * e[1] + 0.3 * e[5], -0.62 * e[2] + 0.3 * e[6]).multiplyScalar(r),
      );
      C.copy(at).add(
        D.set(-0.3 * e[0] + 0.62 * e[4], -0.3 * e[1] + 0.62 * e[5], -0.3 * e[2] + 0.62 * e[6]).multiplyScalar(r),
      );
      m.span(B, C, r * 0.1, fx.R.cam.position);
      m.k0 = m.k1 = 0.9;
      m.bias = 0.32;
    } else if (id === 'roller') {
      // flat on what it rolls along, so you see that it holds on
      N.set(k.b.sigX || 0, k.b.sigY || 0, k.b.sigZ || 0);
      if (N.lengthSq() > 0.5)
        for (let i = 0; i < 2; i++) {
          const m = W.put(S.DISC).col(i ? a : P.ink);
          m.p.copy(at).addScaledVector(N, -(k.b.r || 0.045) + 0.02);
          m.on_(N, r * (i ? 0.62 : 0.68), r * (i ? 0.62 : 0.68));
          m.k0 = i ? 0.16 : 0.27;
          m.bias = 0.05 + i * 0.03;
        }
    } else if (id === 'wall' && k.b.k3 !== undefined) {
      // the wall itself: a round springy pad. It takes the hit in end()
      N.set(k.b.k3, k.b.k4, k.b.k5);
      if (N.lengthSq() < 0.5) return;
      const z = PAD * Math.min(1, s.t * 9);
      for (let i = 0; i < 4; i++) {
        const m = W.put(S.DISC).col([P.ink, a, b, P.white][i]);
        m.p.set(k.b.k0, k.b.k1, k.b.k2).addScaledVector(N, 0.004 * i);
        m.on_(N, z * [1.08, 1, 0.66, 0.3][i], z * [1.08, 1, 0.66, 0.3][i]);
        m.bias = 0.02 * i;
        m.alpha = i ? 0.92 : 1;
      }
    } else if (id === 'zip') {
      // the line between you, tight as a wire
      B.set(k.p.x, k.p.y + 1.35, k.p.z);
      const m = W.put(S.STROKE).col(a, b);
      m.span(B, at, Math.max(0.05, r * 0.09), fx.R.cam.position);
      m.k0 = m.k1 = 1;
      m.bias = 0.05;
    }
  }
}
