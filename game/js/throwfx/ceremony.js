// What a throw is worth, shown. An ordinary toss gets a puff and a note. A called shot off three things from across the street gets
// the whole cartoon. Always in the world, never in the way: you keep the view, the controls and the clock.
import { THREE } from '../render.js';
import { stepBall } from '../sim/throw.js';
import { sfx } from '../audio.js';
import { risk } from '../shots.js';
import { T } from '../tuning.js';
import { nameAt, shout } from '../parts.js';
import { clamp, lerp, TAU } from '../util.js';
import { P } from './ink.js';
import { S } from './marks.js';
import { TINT } from './flight.js';
import { MOST } from '../net/clean.js';
import { ABILITIES } from '../sim/abilities.js';
const V = () => new THREE.Vector3(),
  A = V(),
  B = V(),
  C = V(),
  D = V(),
  N = V(),
  L = V(),
  E = V(),
  F = V(),
  G = V(),
  UP = new THREE.Vector3(0, 1, 0);
const HOT = [P.butter, P.vermilion, P.pink, P.mint, P.sky, P.white];
// ---- how things move. Shared functions: a mark keeps its own numbers in x0, x1 and vel
const out = (a) => 1 - (1 - a) ** 3;
/** a burst: there at once, then eaten from the middle */
const bloom = (m, a) => {
  m.grow = lerp(0.55, 1, out(Math.min(1, a * 2.6)));
  m.dry = a < 0.3 ? 0 : ((a - 0.3) / 0.7) ** 0.8;
};
/** the same with a hole that never closes: the hands and the ball are in there */
const crown = (m, a) => {
  bloom(m, a);
  m.dry = Math.max(0.52, m.dry);
};
const wave = (m, a) => {
  m.grow = lerp(0.2, 1, out(a));
  m.k0 = (m.x0 * (1 - a) ** 1.2 + 0.008) * m.grow;
  m.alpha = m.x1 * (1 - a * a);
};
/** a ring that runs in */
const shut = (m, a) => {
  m.grow = lerp(1, 0.12, a * a);
  m.k0 = 0.09 + 0.05 * a;
  m.alpha = Math.min(1, a * 5);
};
const glint = (m, a) => {
  m.grow = a < 0.2 ? a / 0.2 : 1 - ((a - 0.2) / 0.8) ** 1.6;
  m.turn = 0.25 * a;
};
/** a stroke laid down quickly and dried from its tail */
const dash = (m, a, dt) => {
  m.p.addScaledVector(m.vel, dt);
  m.grow = Math.min(1, a * 5);
  m.dry = a < 0.35 ? 0.4 : 0.4 + ((a - 0.35) / 0.65) * 1.6;
};
/** lettering: slaps on too big, settles, stays, flakes off */
const slap = (m, a) => {
  const t = m.t,
    k = t < 0.05 ? lerp(1.7, 0.92, t / 0.05) : t < 0.13 ? lerp(0.92, 1, (t - 0.05) / 0.08) : 1;
  if (!m.face) {
    m.u.setLength(m.x0 * k);
    m.v.setLength(m.x1 * k);
  } else m.size = m.x0 * k;
  m.dry = a > 0.72 ? 1 + ((a - 0.72) / 0.28) * 1.1 : 1;
};
const jit = (m, a) => {
  m.turn = Math.sin(m.t * 70) * 0.16 * (1 - a);
  m.size = m.x0 * (1 + 0.2 * Math.sin(Math.min(1, a * 4) * Math.PI));
  m.p.y += 0.004;
  m.alpha = a > 0.65 ? (1 - a) / 0.35 : 1;
};
const poof = (m, a, dt) => {
  m.p.addScaledVector(m.vel, dt * (1 - a));
  m.size = m.x0 * lerp(0.5, 1.15, out(a));
  m.dry = a < 0.25 ? 0 : ((a - 0.25) / 0.75) * 0.98;
};
const drip = (m, a) => {
  m.p.y = m.x1 + 0.1 - a * a * 0.22;
  m.size = m.x0 * Math.min(1, a * 6);
  m.alpha = a > 0.75 ? (1 - a) / 0.25 : 1;
};
export class Ceremony {
  constructor(fx) {
    this.fx = fx;
    this.b = {};
    this.t = Array.from({ length: MOST }, () => ({
      tier: 0,
      n: 0,
      hits: [],
      len: 0,
      first: V(),
      nrm: V(),
      has: false,
      st: '',
      way: new Float32Array(36),
      trick: -1,
      goo: '',
    }));
    this.hit1 = null;
  }
  /** 1 for you, less for other people, and the setting on top */
  force(k) {
    const g = this.fx.game;
    return (k === g.me ? 1 : g.match?.cur === k ? 0.75 : 0.45) * T.throwfx.intensity;
  }
  /** 0 a toss, 1 a nice one, 2 a proper shot, 3 risky business. Looks ahead with the real throw code */
  measure(k) {
    const g = this.fx.game,
      o = this.t[k.slot],
      b = Object.assign(this.b, k.b);
    o.hits.length = 0;
    o.len = 0;
    o.has = false;
    let ground = 0,
      n = 0;
    if (!this.on) {
      this.on = (e) => {
        if (e.v < 0.8) return;
        this.o.hits.push(e.s);
        if (!this.o.has) {
          this.o.has = true;
          this.o.first.set(e.x, e.y, e.z);
          this.o.nrm.set(e.n[0], e.n[1], e.n[2]);
        }
      };
    }
    this.o = o;
    for (let i = 0; i < 170 && !b.wet && ground < 2; i++) {
      const x = b.x,
        y = b.y,
        z = b.z;
      stepBall(g.sim.phys, b, 1 / 60, this.on, null, k.p);
      o.len += Math.hypot(b.x - x, b.y - y, b.z - z);
      // where it will be in the next second, for things that must not cover it
      if (i % 5 === 0 && i < 60) {
        o.way[(i / 5) * 3] = b.x;
        o.way[(i / 5) * 3 + 1] = b.y;
        o.way[(i / 5) * 3 + 2] = b.z;
      }
      for (; n < o.hits.length; n++) if (o.hits[n] === 'ground') ground++;
    }
    const c = k.call,
      r = c ? risk(c, g.phys.surf) : 0,
      walls = o.hits.filter((s) => s !== 'ground').length;
    let q = 0;
    if (c) q += r >= 9 ? 2.4 : r >= 5 ? 1.7 : r >= 3.4 ? 1.1 : 0.6;
    q += o.len > 22 ? 0.7 : o.len > 13 ? 0.35 : 0;
    q += Math.max(0, walls - 1) * 0.4;
    if (k.b.jumped || k.p.back) q += 0.4;
    if (k.rel === 'pure') q += 0.25;
    if (g.streak > 2) q += 0.3;
    o.tier = Math.min(3, Math.floor(q));
    o.n = 0;
    return o;
  }
  spray(at, dir, n, f, len, key, slot, spread = 0.8) {
    // painted speed lines in a loose tube round the flight, ahead of the hand
    const W = this.fx.world,
      eye = this.fx.R.cam.position;
    D.copy(dir).normalize();
    A.crossVectors(D, UP);
    if (A.lengthSq() < 0.01) A.set(1, 0, 0);
    A.normalize();
    B.crossVectors(A, D);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random() * 0.9,
        r = spread * (0.35 + Math.random() * 0.75),
        s = 0.5 + Math.random() * len * 0.7,
        l = len * (0.3 + Math.random() * 0.35);
      C.copy(at)
        .addScaledVector(D, s)
        .addScaledVector(A, Math.cos(a) * r)
        .addScaledVector(B, Math.sin(a) * r);
      L.copy(C).addScaledVector(D, l);
      const m = W.spawn(S.STROKE, 0.2 + Math.random() * 0.16, key, slot);
      m.col(P.white, P.lilac);
      m.span(C, L, Math.max(0.02 + Math.random() * 0.015 * f, C.distanceTo(eye) * this.fx.px * 3), eye);
      m.k0 = 0.35;
      m.k1 = 1;
      m.wait = i * 0.006;
      m.vel.copy(D).multiplyScalar(5 + 5 * Math.random());
      m.move = dash;
    }
  }
  star(at, size, a, b, life, key, slot, spikes = 9, deep = 0.55, turn = Math.random() * TAU) {
    const m = this.fx.world.spawn(S.STAR, life, key, slot);
    m.col(a, b);
    m.p.copy(at);
    m.face = 1;
    m.size = size;
    m.turn = turn;
    m.k0 = spikes;
    m.k1 = deep;
    m.bias = 0.5;
    m.move = bloom;
    return m;
  }
  puffs(at, n, size, a, b, key, slot, push) {
    for (let i = 0; i < n; i++) {
      const m = this.fx.world.spawn(S.PUFF, 0.34 + Math.random() * 0.2, key, slot),
        q = (i / n) * TAU + Math.random();
      m.col(a, b);
      m.p.copy(at);
      m.face = 1;
      m.x0 = size * (0.7 + Math.random() * 0.6);
      m.turn = Math.random() * TAU;
      m.vel.set(Math.cos(q), 0.25 + Math.random() * 0.3, Math.sin(q)).multiplyScalar(size * 4);
      if (push) m.vel.addScaledVector(push, size * 4);
      m.move = poof;
    }
  }
  /** the ball leaves the hand */
  release(k, key) {
    const fx = this.fx,
      b = k.b,
      f = this.force(k),
      o = this.measure(k),
      v = Math.hypot(b.vx, b.vy, b.vz),
      me = k === fx.game.me,
      p = clamp(v / 17);
    // a signature throw has its own sound and its name over the head. Nothing here may talk through that
    const sig = !!(b.sigR || b.sig);
    if (me && !sig) fx.sound.release(v, o.tier);
    if (f <= 0) return;
    N.set(b.vx, b.vy, b.vz).normalize();
    C.set(b.x, b.y, b.z).addScaledVector(N, 0.12);
    const at = (this.at ||= V());
    at.copy(C);
    // an ordinary throw needs nothing: the line, the arm and the ball say it. A big one gets a few strokes
    const n = sig || o.tier < 2 ? 0 : Math.round(o.tier * 1.5 * f);
    if (n && !fx.calm) this.spray(at, N, n, f, 0.6 + v * 0.08, key, k.slot);
    A.set(k.p.x, k.p.gy + 0.08, k.p.z);
    this.puffs(A, 2, 0.05 + 0.05 * p, P.white, P.lilac, key, k.slot);
    // the thrower's eyes across the wall: only for shots that deserve it, and not twice in a row
    if (
      T.throwfx.cutins &&
      fx.lively &&
      !sig &&
      o.tier >= 2 &&
      (me || fx.game.match?.cur === k) &&
      fx.t - fx.cut.last > (o.tier > 2 ? 4 : 11)
    )
      fx.cut.eyes(k, o.first, o.nrm, o.has, o.tier, key, o.way);
    if (!me) return o;
    const old = fx.game.fx;
    if (k.rel === 'pure') {
      this.star(at, 0.13, P.white, P.mint, 0.18, key, k.slot, 10, 0.6);
      if (!sig) sfx.pure();
    }
    old.kick(0.06 + v * 0.005, 0, (Math.random() - 0.5) * 0.25, (8 + v) * Math.min(1, f), 0.2 + v * 0.01);
    old.rumble(0.2 + v * 0.03, 0.5, 90);
    return o;
  }
  /** a bounce. r: what the judge said: 'hit' the thing called, 'near', 'extra' */
  hit(k, e, r, key) {
    const fx = this.fx,
      g = fx.game,
      o = this.t[k.slot],
      f = this.force(k),
      me = k === g.me,
      v = e.v,
      n = N.set(e.n[0], e.n[1], e.n[2]),
      at = (this.ha ||= V()).set(e.x, e.y, e.z),
      eye = fx.R.cam.position,
      far = at.distanceTo(eye),
      good = r === 'hit' && k.call ? (k.judge.ready ? 2 : 1) : 0;
    if (v < 1) return;
    if (v > 1.6 && k.st === 'fly') o.n++;
    const i = Math.max(1, o.n),
      big = clamp(v / 13),
      px = far * fx.px;
    if (k.st === 'fly' && v > 1.6) {
      D.copy(at).sub(eye).normalize();
      const pan = clamp(D.dot(L.set(1, 0, 0).applyQuaternion(fx.R.cam.quaternion)), -1, 1);
      fx.sound.bounce(i, v, good, far, pan, me);
    }
    if (f <= 0) return;
    const trick = fx.ev?.tick === o.trick,
      up = n.y > 0.7 ? B.set(at.x - eye.x, 0, at.z - eye.z).normalize() : B.copy(UP),
      // as big as a ball or two: it shows where, the sound says how hard
      r0 = clamp(Math.max(0.07 + 0.08 * big, px * 10), 0.07, 0.4) * (me ? 1 : lerp(0.35, 1, f));
    if (v > 2.2 && !trick) {
      const m = fx.world.spawn(S.STAR, 0.24, key, k.slot);
      m.col(P.white, good ? P.mint : P.lilac);
      m.p.copy(at).addScaledVector(n, 0.02);
      m.on_(n, r0 * 1.5, r0 * 1.5, up, Math.random() * 6);
      m.k0 = 8;
      m.k1 = 0.5;
      m.bias = 0.12;
      m.move = crown;
    }
    this.puffs(at, 1, 0.04 + big * 0.06, P.white, P.lilac, key, k.slot, n);
    if (v > 5)
      g.fx.spray(e, n, Math.round((1 + big * 4) * f), 1 + v * 0.1, [P.white, k.data.col[0]], 0.006 + big * 0.006);
    // what was called is done: its number, in mint
    if (good && k.st === 'fly' && v > 1.6 && !trick && !k.b.sig && !fx.sig.named(k)) {
      const m = fx.world.spawn(S.SIGN, 0.6, key, k.slot).col(P.mint, P.ink);
      m.cell = String(k.judge.i);
      m.x0 = px * 17;
      m.p.copy(at).addScaledVector(n, 0.05);
      m.p.y += r0 + px * 18;
      m.face = 1;
      m.bias = 0.55;
      m.move = slap;
      m.dry = 1;
    }
    if (!me && g.match?.cur !== k) return;
    const old = g.fx,
      near = clamp(1.4 - far / 20, 0.12, 1);
    old.shake((0.05 + big * 0.12 + good * 0.08) * near);
    old.rumble(good ? 0.7 : 0.1 + big * 0.4, good ? 0.6 : 0.2, good ? 110 : 40);
    if (good) {
      const got = k.call.hits[k.judge.i - 1];
      g.flash = { s: got, t: 0.35 };
      const s = fx.spot(at);
      if (me && s.z > 0 && s.x > -0.1 && s.x < 1.1 && s.y > -0.1 && s.y < 1.1)
        fx.flash(s.x, s.y, good === 2 ? (o.tier > 2 ? 2.4 : 0.17 + 0.11 * o.tier) : 0.15 + 0.05 * o.tier, 0.05);
      old.kick(0, 0, (Math.random() - 0.5) * 0.35, 9 * big, 0);
    }
  }
  /** hands closed on it. d: how far off the middle */
  catch(k, d, v, at, key) {
    const fx = this.fx,
      g = fx.game,
      f = this.force(k),
      o = this.t[k.slot],
      q = k.grade, // 2 perfect, 1 clean, 0 snatched: the simulation's own verdict
      sp = v.length(),
      me = k === g.me;
    const did = k.judge?.events.length || 0,
      tier = did ? o.tier : 0;
    if (me || g.match?.cur === k) fx.sound.caught(q, did, tier);
    if (f <= 0) return;
    // sized by the screen as much as by the world: you have to be able to see past it on a phone
    // a perfect one may sing, briefly. Any other is a small tick
    const best = q > 1,
      s = Math.min(
        (best ? 0.26 + 0.05 * tier : 0.13) * lerp(0.6, 1, f),
        at.distanceTo(fx.R.cam.position) * fx.px * (best ? 40 + 8 * tier : 20),
      ),
      c = A.copy(at);
    // three colours, all from the ball that was caught
    const c0 = P.white,
      c1 = k.data?.col[0] || P.pink,
      c2 = k.data?.col[1] || P.butter;
    const m0 = this.star(c, s * 1.6, c0, c1, best ? 0.34 : 0.22, key, k.slot, 9 + q, 0.55);
    m0.bias = -0.25;
    m0.move = crown;
    // what the bounces wrote has been said: make room
    if (me) fx.world.hush(k.slot);
    if (best) this.hoop(c, null, s * 1.9, c2, c2, 0.3, key, k.slot).bias = -0.2;
    if (did && tier && best && !fx.calm) {
      // strokes thrown outward from the hands, in the plane of the picture
      const e = fx.R.cam.matrixWorld.elements,
        n = Math.round((3 + q + tier * 2) * f);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + Math.random() * 0.35,
          x = Math.cos(a),
          y = Math.sin(a);
        D.set(e[0] * x + e[4] * y, e[1] * x + e[5] * y, e[2] * x + e[6] * y);
        const r0 = s * (1.15 + Math.random() * 0.3),
          m = fx.world.spawn(S.STROKE, 0.24 + Math.random() * 0.2, key, k.slot);
        m.col([c0, c1, c2][i % 3]);
        B.copy(c).addScaledVector(D, r0);
        C.copy(c).addScaledVector(D, r0 + s * (0.4 + tier * 0.35) * (0.6 + Math.random() * 0.9));
        m.span(B, C, s * (0.11 + Math.random() * 0.05), fx.R.cam.position);
        m.k0 = 0.5;
        m.k1 = 1;
        m.vel.copy(D).multiplyScalar(2.4 + Math.random() * 2.5);
        m.move = dash;
      }
    }
    g.fx.spray(at, UP, Math.round((best ? 8 + tier * 4 : 3) * f), 2, [c0, c1, c2], 0.01, 1.2, 0.5);
    if (!me) return;
    const old = g.fx;
    old.shake(0.08 + sp * 0.006);
    old.kick(0.16, 0, (Math.random() - 0.5) * 0.4, -(8 + sp * 0.6) * Math.min(1, f), -0.14);
    old.rumble(1, 0.8, 150);
    if (did) fx.caught(at, q, tier);
  }
  /** a sign turned to the camera, slapped on. way: the direction it points in, in the world, or null */
  badge(cell, at, size, a, b, life, key, slot, way = null) {
    const m = this.fx.world.spawn(S.SIGN, life, key, slot).col(a, b),
      e = this.fx.R.cam.matrixWorld.elements;
    m.cell = cell;
    m.p.copy(at);
    m.face = 1;
    m.x0 = size;
    if (way)
      m.turn = Math.atan2(way.x * e[4] + way.y * e[5] + way.z * e[6], way.x * e[0] + way.y * e[1] + way.z * e[2]);
    m.bias = 0.6;
    m.dry = 1;
    m.move = slap;
    return m;
  }
  /** a ring that opens (or closes) in a plane, or towards the camera when there is no normal */
  hoop(at, n, size, a, b, life, key, slot, move = wave) {
    const m = this.fx.world.spawn(S.DISC, life, key, slot).col(a, b);
    m.p.copy(at);
    if (n) m.on_(n, size, size);
    else {
      m.face = 1;
      m.size = size;
    }
    m.x0 = 0.2;
    m.x1 = 1;
    m.bias = 0.12;
    m.move = move;
    return m;
  }
  /** a special ball does its trick. Each has one shape of its own, big enough to know from across the street in a fifth of a second */
  ability(k, e, key) {
    const fx = this.fx,
      f = this.force(k),
      w = fx.world,
      s = k.slot,
      t = TINT[e.id] || HOT,
      far = E.set(e.x, e.y, e.z).distanceTo(fx.R.cam.position),
      r = clamp(far * fx.px * 34, 0.13, 0.9) * lerp(0.5, 1, f),
      n = F.set(e.nx, e.ny, e.nz),
      me = k === fx.game.me;
    if (me || fx.game.match?.cur === k) fx.sound.ability(e.what, e.n);
    // it takes the place of what an ordinary bounce would have drawn here
    this.t[s].trick = e.tick;
    if (f <= 0) return;
    w.hush(s);
    const above = G.copy(E).addScaledVector(n, r * 0.4);
    above.y += r * 1.15;
    switch (e.what) {
      case 'turn': // an arrow that bends back
        this.badge('loop', above, r, P.white, t[1], 0.6, key, s);
        this.hoop(E, null, r * 1.5, t[0], t[1], 0.3, key, s);
        break;
      case 'grab': {
        // a gob on the wall that stays as long as the ball does
        const m = w.spawn(S.SIGN, 3, key, s).col(t[0], t[1]);
        m.cell = 'goo';
        m.p.copy(E).addScaledVector(n, 0.02);
        m.on_(n, r * 1.25, r * 1.25);
        m.x0 = m.x1 = r * 1.25;
        m.bias = 0.12;
        m.dry = 1;
        m.move = slap;
        this.t[s].goo = key;
        break;
      }
      case 'release':
        w.drop(this.t[s].goo);
        this.star(E, r, t[0], t[1], 0.22, key, s, 8, 0.45);
        fx.game.fx.spray(E, UP, Math.round(6 * f), 2, t, 0.018);
        break;
      case 'float': // the canopy itself is drawn while it lasts, in live()
        this.hoop(E, UP, r * 1.4, t[0], t[1], 0.35, key, s);
        break;
      case 'drop':
        this.puffs(E, 2, r * 0.3, t[0], t[1], key, s);
        break;
      case 'boost': // one arrowhead more every time
        L.set(k.b.vx, k.b.vy, k.b.vz).normalize();
        for (let i = 0; i < e.n; i++) {
          const m = this.badge(
            'chev',
            G.copy(E).addScaledVector(L, r * (0.5 + i * 0.75)),
            r * 0.72,
            P.white,
            t[1],
            0.42,
            key,
            s,
            L,
          );
          m.wait = i * 0.035;
        }
        this.star(E, r * (0.9 + 0.2 * e.n), t[0], t[1], 0.24, key, s, 9, 0.3);
        break;
      case 'hang': // everything runs in to where it stopped
        this.hoop(E, null, r * 2, P.white, t[0], 0.09, key, s, shut);
        break;
      case 'slam':
        for (let i = -1; i <= 1; i++) {
          const m = w.spawn(S.STROKE, 0.3, key, s).col(i ? t[0] : P.white, t[1]);
          L.set(fx.R.cam.matrixWorld.elements[0], 0, fx.R.cam.matrixWorld.elements[2]).multiplyScalar(i * r * 0.4);
          B.copy(E).add(L);
          B.y += r * (1.6 - Math.abs(i) * 0.5);
          C.copy(B);
          C.y -= r * 2.4;
          m.span(B, C, r * (i ? 0.1 : 0.17), fx.R.cam.position);
          m.k0 = 0.4;
          m.k1 = 1;
          m.vel.set(0, -6, 0);
          m.move = dash;
        }
        this.badge('arrow', above, r * 0.8, P.white, t[1], 0.36, key, s, L.set(0, -1, 0));
        break;
      case 'impact':
        this.hoop(E, n, r * 3.4, t[0], t[1], 0.4, key, s);
        this.hoop(E, n, r * 2, P.white, t[0], 0.3, key, s);
        this.badge('crack', G.copy(E).addScaledVector(n, 0.02), r, P.white, t[1], 0.5, key, s).on_(
          n,
          r * 1.3,
          r * 1.3,
        ).face = 0;
        if (me) fx.game.fx.shake(0.16);
        break;
      case 'hop': // a floor, where there is none
        G.copy(E);
        G.y -= k.b.r * 1.3;
        for (let i = 0; i < 2; i++) {
          const m = w.spawn(S.DISC, 0.45, key, s).col(i ? t[0] : t[1]);
          m.p.copy(G);
          m.on_(UP, r * (i ? 1.1 : 1.35), r * (i ? 1.1 : 1.35));
          m.bias = 0.05 + i * 0.03;
          m.move = bloom;
        }
        this.badge('arrow', above, r * 0.75, P.white, t[1], 0.45, key, s, UP);
        break;
      case 'pull': {
        // a magnet over your hands, and lines running in to it
        B.set(k.p.x + Math.sin(k.p.yaw) * 0.28, k.p.y + 1.2, k.p.z + Math.cos(k.p.yaw) * 0.28);
        this.hoop(B, null, r * 2.1, t[0], t[1], 0.34, key, s, shut);
        this.hoop(B, null, r * 1.5, P.white, t[1], 0.34, key, s, shut).wait = 0.08;
        G.copy(B);
        G.y += 0.75;
        this.badge('magnet', G, r * 0.8, t[1], P.ink, 0.6, key, s).turn = Math.PI;
        break;
      }
      case 'mirror': // a glint, exactly where it touched
        for (let i = 0; i < 2; i++) {
          const m = w.spawn(S.STAR, 0.34, key, s).col(i ? P.white : t[1]);
          m.p.copy(E).addScaledVector(n, 0.05);
          m.face = 1;
          m.size = r * (i ? 1.7 : 2.05);
          m.sd = 0.5;
          m.k0 = 4;
          m.k1 = 0.13;
          m.bias = 0.3 + 0.04 * i;
          m.move = glint;
        }
        break;
      case 'crack':
        this.badge('crack', G.copy(E).addScaledVector(n, 0.02), r, P.white, t[1], 0.8, key, s).on_(
          n,
          r * 1.5,
          r * 1.5,
        ).face = 0;
        fx.game.fx.spray(E, n, Math.round(12 * f), 3, [P.white, t[1], P.lilac], 0.022);
    }
  }
  /** tricks that last: drawn again every frame, straight from the ball, so there is nothing to take back */
  live(k) {
    const b = k.b,
      id = ABILITIES[b.kind]?.id,
      fx = this.fx;
    if (this.force(k) <= 0 || (id !== 'sticky' && id !== 'feather')) return;
    const at = E.copy(k.ball.position),
      r = clamp(at.distanceTo(fx.R.cam.position) * fx.px * 30, 0.12, 0.8),
      t = TINT[id];
    if (id === 'sticky' && b.charge === 1) {
      // how much longer it holds on
      const a = clamp(b.a3 / lerp(T.abil.stickWait0, T.abil.stickWait1, b.lvl));
      const m = fx.world.put(S.LINE).col(a < 0.3 ? P.vermilion : P.white, P.ink);
      m.p.copy(at);
      m.face = 1;
      m.size = r * 2;
      m.grow = 0.3 + 0.55 * a;
      m.k0 = 2.5;
      m.bias = 0.35;
    } else if (id === 'feather' && b.a0) {
      const m = fx.world.put(S.SIGN).col(P.white, t[1]);
      m.cell = 'chute';
      m.p.copy(at);
      m.p.y += r * 0.95;
      m.face = 1;
      m.size = r * 1.15;
      m.turn = Math.sin(fx.t * 5) * 0.16;
      m.bias = 0.4;
    }
  }
  /** you closed your hands on nothing. It only says which way you were wrong */
  whiff(k, e, key) {
    const fx = this.fx,
      f = this.force(k),
      me = k === fx.game.me;
    if (me) fx.sound.whiff(e.why);
    if (f <= 0) return;
    const at = E.set(k.p.x + Math.sin(k.p.yaw) * 0.35, k.p.y + 1.3, k.p.z + Math.cos(k.p.yaw) * 0.35);
    this.puffs(at, 2, 0.12, P.white, P.lilac, key, k.slot);
    if (!me || !T.throwfx.words) return;
    const m = fx.world.spawn(S.SIGN, 0.6, key, k.slot).col(P.white, P.plum);
    m.cell = e.why === 'early' ? 'Early' : 'Late';
    m.mood = 3;
    m.p.copy(at);
    m.p.y += 0.75;
    m.face = 1;
    m.wide = 2;
    m.x0 = Math.max(0.05, at.distanceTo(fx.R.cam.position) * fx.px * 15);
    m.bias = 0.5;
    m.move = jit;
  }
  /** it got away. Short, soft, a little bit funny */
  miss(k, key) {
    const fx = this.fx,
      f = this.force(k),
      at = k.ball.position,
      far = at.distanceTo(fx.R.cam.position);
    if (k === fx.game.me) fx.sound.miss();
    if (f <= 0) return;
    this.puffs(at, 2, Math.max(0.05, far * fx.px * 7), P.lilac, P.plum, key, k.slot);
    const s = fx.world.spawn(S.SIGN, 0.9, key, k.slot);
    s.col(P.sky, P.white);
    s.cell = 'sweat';
    s.p.set(k.p.x, k.p.y + 1.86, k.p.z);
    s.p.addScaledVector(L.set(1, 0, 0).applyQuaternion(fx.R.cam.quaternion), 0.17);
    s.face = 1;
    s.turn = -0.35;
    s.x0 = 0.075;
    s.x1 = s.p.y;
    s.wait = 0.12;
    s.bias = 0.3;
    s.move = drip;
  }
  fumble(k, e, key) {
    const fx = this.fx,
      at = A.set(e.x, e.y, e.z),
      f = this.force(k);
    if (k === fx.game.me) fx.sound.fumble();
    if (f <= 0) return;
    this.star(at, 0.12, P.white, P.lilac, 0.2, key, k.slot, 7, 0.4);
    if (k === fx.game.me) fx.game.fx.rumble(0.35, 0.15, 70);
  }
}
