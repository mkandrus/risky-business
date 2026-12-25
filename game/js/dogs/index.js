// The dogs of a place, for the eye and the ear. What they do is decided in sim/dogs.js; this draws it.
//
//   game.dogs = new Dogs(game)   once for a place. Without `dogs` in the place there are none
//   dogs.update(dt)              every picture
//   dogs.hand                    the dog you could pet now: { name, i }, or null. Holding E does it (BTN.USE). ball: it has yours, and E asks for it
import { THREE } from '../render.js';
import { BALL, DOG } from '../sim/state.js';
import { damp } from '../util.js';
import { wakeDogs, restDogs, nearest } from '../sim/dogs.js';
import { DogBody, dogsReady } from './body.js';
import { LOOKS } from './looks.js';
import { bark, huff, whine } from './sound.js';
import { sfx } from '../audio.js';
const at = new THREE.Vector3(),
  head = new THREE.Vector3(),
  turn = new THREE.Quaternion();
// off until their bodies look like the two dogs they are. Switched off there is nothing: no dog to see, and none to bump into
export const READY = true;
export class Dogs {
  constructor(game) {
    this.g = game;
    this.list = [];
    this.hand = null;
    this.t = 0;
    const d = game.cf.dogs;
    if (!d?.list || !READY) return;
    // a match on one computer. Online the session has to wake them, for everybody in the same tick (net/)
    if (!game.net) wakeDogs(game.sim, d);
    dogsReady.then((ok) => {
      if (!ok || game.dogs !== this) return;
      this.list = d.list.map((q, i) => {
        const body = new DogBody(q.id);
        body.floor = (x, y, z) => game.phys.ground(x, y + 0.4, z, game.phys.now, 'crew');
        body.root.visible = false;
        game.R.scene.add(body.root);
        return { q, i, body, act: -1, bold: q.kind === 'bold', pop: 0 };
      });
    });
  }
  update(dt) {
    const g = this.g,
      sim = g.sim;
    this.hand = null;
    if (!sim.yard) {
      for (const d of this.list) d.body.root.visible = false;
      return;
    }
    this.t += dt;
    // down to its height, and up again
    const a = g.me.a,
      p = this.petting;
    if (p || this.low) {
      a.crouch = damp(a.crouch, p ? 0.45 : 0, 8, dt);
      this.low = !!p || a.crouch > 0.01;
      if (!this.low) a.crouch = 0;
    }
    if (!g.net) restDogs(sim, !!g.match);
    const near = g.mode === 'play' && !g.match && !g.editing && g.charge < 0 ? nearest(sim, g.me.p) : null;
    for (const d of this.list) {
      const s = sim.dogs[d.i];
      if (s === near && !this.hand && (!g.near || g.net)) this.hand = { name: d.q.name, i: d.i };
      // it has your ball: E asks for it, from wherever you are in the garden
      if (s.ball && g.mode === 'play' && !g.editing && !g.match && s.ball - 1 === this.ballOf(g.me)) {
        const p = g.me.a.pos;
        if (Math.hypot(p.x - s.x, p.z - s.z) < 14) this.hand = { name: d.q.name, i: d.i, ball: true };
      }
      if (g.mode === 'play') this.show(d, s, dt);
    }
    if (g.mode === 'play' && dt > 0) for (const k of g.kids) k && this.bite(k, dt);
    if (g.mode === 'play' && dt > 0 && this.list.length) this.fetch();
  }
  /** a dare: you throw your ball, the bold one goes and gets it from well away, and you have it in your hand again */
  fetch() {
    const g = this.g,
      slot = this.ballOf(g.me),
      mode = slot >= 0 ? (g.net ? g.session.view(slot) : g.sim.balls[slot]).mode : BALL.NONE;
    if (mode === BALL.NONE || g.match) this.thrown = this.fetched = false;
    else if (mode === BALL.FLY) (this.thrown = true), (this.fetched = false);
    else if (mode === BALL.MOUTH && this.thrown) {
      const d = this.list.find((q) => g.sim.dogs[q.i].ball === slot + 1),
        p = g.me.a.pos;
      if (d?.bold && Math.hypot(p.x - g.sim.dogs[d.i].x, p.z - g.sim.dogs[d.i].z) > 4) this.fetched = true;
      this.thrown = false;
    } else if (mode === BALL.HAND) {
      if (this.fetched) this.dare('fetch1');
      this.thrown = this.fetched = false;
    }
  }
  dare(id) {
    const g = this.g,
      x = g.cf.dares.find((q) => q[2].dog === id);
    if (!x || g.save.dares[x[0]]) return;
    g.save.dares[x[0]] = 1;
    g.coins(x[3]);
    sfx.coin();
    setTimeout(() => g.ui.say('Dare done', `${x[1]}. +${x[3]} coin${x[3] > 1 ? 's' : ''}`), 1500);
  }
  /** which ball of the simulation is drawn as the one of this person */
  ballOf(k) {
    return this.g.net ? (k.drawn ?? -1) : k.slot;
  }
  /** a ball in a mouth is drawn between the teeth of the dog you see, and gets there and away again without a jump */
  bite(k, dt) {
    const g = this.g,
      m = k.ball,
      slot = this.ballOf(k),
      has = slot >= 0 && (g.net ? g.session.view(slot) : g.sim.balls[slot]).mode === BALL.MOUTH,
      l = (k.bitten ||= { d: null, in: 0, out: 0, at: new THREE.Vector3(), from: new THREE.Vector3(), q: new THREE.Quaternion() }), // prettier-ignore
      d = has && (this.list.find((q) => g.sim.dogs[q.i].ball === slot + 1) || l.d);
    if (d && d.body.root.visible) {
      const b = d.body,
        c = LOOKS[d.q.id],
        // the nose looks out above it and its back half is between the jaws, whatever its size
        r = m.scale.x / (b.size * (c.head || 1));
      b.headTurn(turn);
      if (l.d !== d) {
        l.d = d;
        l.in = 0;
        l.from.copy(l.at.lengthSq() && l.at.distanceTo(m.position) < 1 ? l.at : m.position);
        l.q.copy(turn).invert().multiply(m.quaternion);
      }
      l.in = Math.min(1, l.in + dt / 0.2);
      b.headPoint(c.bite[0], c.bite[1] - r * 0.7, c.bite[2] - 0.028 + r * 0.7, at);
      m.position.lerpVectors(l.from, at, l.in * l.in * (3 - 2 * l.in));
      m.quaternion.copy(turn).multiply(l.q);
      l.out = 1;
    } else {
      if (l.d) {
        // out of the mouth: from where it was seen to where it is now, in a little arc
        l.from.copy(l.at).sub(m.position);
        if (l.from.length() > 4) l.out = 0;
        l.d = null;
      }
      if (l.out > 0) {
        l.out = Math.max(0, l.out - dt / 0.22);
        const e = l.out * l.out * (3 - 2 * l.out);
        m.position.addScaledVector(l.from, e);
        m.position.y += Math.sin(Math.PI * e) * Math.min(0.25, l.from.length() * 0.15);
      }
    }
    l.at.copy(m.position);
  }
  show(d, s, dt) {
    const g = this.g,
      b = d.body,
      v = g.session.dog(d.i),
      first = !b.root.visible || d.sim !== g.sim; // another game: they are somewhere else
    b.root.visible = !!s.on;
    if (!s.on || dt <= 0) return;
    d.sim = g.sim;
    if (first) b.place(v.x, v.y, v.z, v.yaw);
    b.pos.set(v.x, v.y, v.z);
    b.yaw = v.yaw;
    b.v = s.v < 0.05 ? 0 : s.v;
    const still = s.v < 0.25,
      A = DOG,
      who = g.kids.find((k) => k.slot === s.who - 1),
      x = {};
    let pose = 'stand';
    b.look = null;
    if (still) {
      if (s.act === A.SIT) pose = 'sit';
      if (s.act === A.LIE || s.act === A.REST) pose = s.wind < 0.5 ? 'pant' : 'lie';
      if (s.act === A.SNIFF) pose = 'sniff';
      if (s.act === A.BOW) pose = 'bow';
      if (s.act === A.ALERT) pose = 'point';
      if (s.act === A.SULK) pose = 'guilty';
      if (s.act === A.HIDE) pose = 'timid';
      if (s.act === A.ASIDE) pose = 'sit';
      if (s.act === A.WATCH) pose = d.bold ? 'stand' : 'sit';
      if (s.act === A.GUARD) pose = s.actT < 0.5 ? 'sniff' : 'sit';
      if (s.act === A.PET) pose = d.bold && s.actT > 1.2 ? 'belly' : 'lean';
    }
    if (who && (s.act === A.CHASE || s.act === A.GUARD || s.act === A.WATCH)) {
      b.look = who.ball.position;
      x.ear = 0.7;
      x.wag = 0.8;
      x.wf = 2.6;
    }
    // it found the ball, and looks at you: are you coming?
    if (s.act === A.GUARD && Math.sin(s.actT * 1.7) > 0.2) b.look = at.copy(g.me.a.pos).setY(g.me.a.pos.y + 1.3);
    if (s.act === A.SIT && still && Math.hypot(g.me.a.pos.x - s.x, g.me.a.pos.z - s.z) < 4)
      b.look = at.copy(g.me.a.pos).setY(g.me.a.pos.y + 1.3);
    // it has a ball: head up, tail going, and an eye on whose it is
    b.mouth = 0;
    if (s.ball) {
      const k = g.kids.find((q) => q && this.ballOf(q) === s.ball - 1);
      pose = 'stand';
      x.np = -0.3;
      x.tail = 0.4;
      x.ear = d.bold ? 0.5 : 0.1;
      x.wag = 0.9;
      x.wf = d.bold ? 3 : 2.4;
      b.mouth = 1;
      b.look = k && still ? at.copy(k.a.pos).setY(k.a.pos.y + 1.2) : null;
    }
    b.pose = pose;
    b.extra = x;
    if (s.act !== d.act) this.say(d, s);
    d.act = s.act;
    if (s.act === A.PET && (d.pop -= dt) < 0) {
      d.pop = 1.7;
      g.fx.pop(b.headPoint(0, 0.2, 0), '♥', 'gold', 1);
      if (Math.random() < 0.4) this.voice(d, d.bold ? huff : whine, 0.3);
    }
    b.update(dt);
  }
  /** a word when something begins */
  say(d, s) {
    if (d.act < 0) return;
    if (s.act === DOG.PET) d.pop = 0.5;
    if (s.act === DOG.CHASE && d.act !== DOG.GUARD) this.voice(d, bark, 0.5);
    if (s.act === DOG.GUARD && d.act !== DOG.CHASE) this.voice(d, bark, 0.6);
    if (s.act === DOG.CARRY || (s.act === DOG.BRING && d.act !== DOG.CARRY)) this.voice(d, huff, 0.4); // its mouth is full
    if (s.act === DOG.ALERT) this.voice(d, huff, 0.5);
    if (s.act === DOG.SULK) this.voice(d, whine, 0.5);
    if (s.act === DOG.LIE && d.bold) this.voice(d, huff, 0.25);
  }
  voice(d, f, vol) {
    const c = this.g.R.cam,
      p = d.body.pos,
      far = c.position.distanceTo(p),
      to = at.copy(p).sub(c.position).normalize();
    if (far > 30) return;
    f((vol * 4) / (4 + far), to.x * c.matrixWorld.elements[0] + to.z * c.matrixWorld.elements[2], d.q.voice || 1);
    if (f === bark) d.body.bark = 1;
  }
  /** the head of the dog you are petting, or null */
  get petting() {
    const g = this.g,
      d = this.list.find((q) => g.sim.dogs[q.i].act === DOG.PET && g.sim.dogs[q.i].who === g.me.slot + 1);
    return d ? d.body.headPoint(0, 0.05, 0, head) : null;
  }
}
