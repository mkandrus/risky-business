// The dogs of a place, for the eye and the ear. What they do is decided in sim/dogs.js; this draws it.
//
//   game.dogs = new Dogs(game)   once for a place. Without `dogs` in the place there are none
//   dogs.update(dt)              every picture
//   dogs.hand                    the dog you could pet now: { name, i }, or null. Holding E does it (BTN.USE)
import { THREE } from '../render.js';
import { DOG } from '../sim/state.js';
import { damp } from '../util.js';
import { wakeDogs, restDogs, nearest } from '../sim/dogs.js';
import { DogBody, dogsReady } from './body.js';
import { bark, huff, whine } from './sound.js';
const at = new THREE.Vector3(),
  head = new THREE.Vector3();
// off until their bodies look like the two dogs they are. Switched off there is nothing: no dog to see, and none to bump into
const READY = true;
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
      if (s === near && !g.near) this.hand = { name: d.q.name, i: d.i };
      if (g.mode === 'play') this.show(d, s, dt);
    }
  }
  show(d, s, dt) {
    const g = this.g,
      b = d.body,
      v = g.session.dog(d.i),
      first = !b.root.visible;
    b.root.visible = !!s.on;
    if (!s.on || dt <= 0) return;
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
      if (s.act === A.GUARD) pose = 'sit';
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
    if (s.act === DOG.GUARD) this.voice(d, bark, 0.6);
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
