// The bug net: a telescoping pole for a ball that lies behind, under or on top of something. Hold E and it slides out the way you look;
// turn until the hoop goes over the ball. Let go and it slides back. You do the aiming, the net only makes your arm longer.
// Mixed into Game.prototype by game.js, so `this` is the game. What it can get at is worked out in reach.js.
import { T } from './tuning.js';
import { THREE } from './render.js';
import { clamp, damp, lerp } from './util.js';
import { NET } from './reach.js';
import { traitOf } from './ball.js';
import * as Snd from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0),
  OUT = 1.7 /* metres a second it slides out */,
  BACK = 3.4,
  SHORT = 0.75 /* folded */,
  HOOP = 0.15,
  OVER = 0.24; /* how near the middle of the hoop has to come */
function build() {
  const g = new THREE.Group(),
    M = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
  g.pole = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.014, 1, 10).translate(0, 0.5, 0), M('#7fb069'));
  g.grip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.019, 0.019, 0.34, 12).translate(0, 0.1, 0),
    M('#ff5a1f', { roughness: 0.9 }),
  );
  g.hoop = new THREE.Mesh(
    new THREE.TorusGeometry(HOOP, 0.007, 8, 40).rotateX(Math.PI / 2),
    M('#f4f4f0', { roughness: 0.35 }),
  );
  /* the bag of the net: threads on nothing */
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = c.height = 64;
  x.strokeStyle = '#ffffff';
  x.lineWidth = 5;
  x.strokeRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(26, 11);
  g.bag = new THREE.Mesh(
    new THREE.CylinderGeometry(HOOP, 0.045, 0.3, 28, 6, true).translate(0, -0.15, 0),
    new THREE.MeshStandardMaterial({
      map: t,
      alphaMap: t,
      transparent: true,
      side: THREE.DoubleSide,
      roughness: 0.9,
      depthWrite: false,
    }),
  );
  g.add(g.pole, g.grip, g.hoop, g.bag);
  g.traverse((o) => (o.castShadow = o !== g.bag));
  return g;
}
export const NetTool = {
  /** is there a ball lying where the net could get it, from here? */
  netCan() {
    const k = this.you;
    if (this.bugnet?.got) return true;
    if (k.pk || this.ui.open || !this.reach?.done || this.match || this.run || this.sneak) return false;
    /* standing still this doesn't change, so look again only now and then */
    if (this.t - (this.netAt ?? -9) < 0.15) return !!this.netFor;
    this.netAt = this.t;
    return !!(this.netFor = this.netTarget());
  },
  /** the ball you are looking for, or one that waits here where no hand gets to. { s: where it is, w: if it is a waiting one } */
  netTarget() {
    const k = this.you,
      p = k.a.pos;
    if (this.searching(k)) return k.rest && this.reach.net(p, k.sim) ? { s: k.sim } : null;
    if ((k.st !== 'hand' && k.data) || k.join || this.charge >= 0) return null;
    if (this.save.balls.filter((b) => b.state === 'pocket').length >= T.odds.bag) return null;
    for (const w of this.waiting || []) {
      if (w.d.wait?.grate || w.near || Math.hypot(w.p.x - p.x, w.p.z - p.z) > NET) continue;
      const s = (w.s ||= { x: w.p.x, y: w.p.y, z: w.p.z, r: traitOf(w.d).r });
      if (!this.reach.hand(p, s) && this.reach.net(p, s)) return { s, w };
    }
    return null;
  },
  netStep(dt) {
    const k = this.you,
      a = k.a;
    let N = this.bugnet;
    const want = this.mode === 'play' && !!this.keys.KeyE && this.netCan();
    if (!N && !want) return;
    if (!N) {
      N = this.bugnet = { L: SHORT, got: false, g: (this.netMesh ||= build()), full: 0, of: this.netFor };
      this.world.g.add(N.g);
      Snd.sfx.reach();
    }
    const { s, w } = N.of;
    if (w ? !this.waiting.includes(w) : !this.searching(k) || s !== k.sim) return this.netAway();
    const out = want && !N.got;
    N.L = out ? Math.min(NET + 0.15, N.L + OUT * dt) : Math.max(SHORT, N.L - BACK * dt);
    if (out && (N.click = (N.click || 0) + dt) > 0.16) (N.click = 0), N.L < NET && Snd.sfx.tick();
    a.vel.set(0, 0, 0);
    if (!N.got) a.yaw = a.face = this.yaw;
    const sn = Math.sin(a.yaw),
      cs = Math.cos(a.yaw),
      d = Math.max(0.3, Math.hypot(s.x - a.pos.x, s.z - a.pos.z)),
      hand = V(a.pos.x + sn * 0.3 - cs * 0.16, a.pos.y + 1.08, a.pos.z + cs * 0.3 + sn * 0.16);
    /* the hoop comes down onto the ball as it gets there */
    N.y ??= s.y + 0.1;
    const u = clamp(N.L / d),
      tip = V(
        a.pos.x + sn * N.L,
        N.got ? damp(N.g.hoop.position.y, a.pos.y + 1.15, 5, dt) : lerp(hand.y + 0.35, N.y, u * u),
        a.pos.z + cs * N.L,
      );
    if (!N.got && out && Math.hypot(tip.x - s.x, tip.z - s.z) < OVER) {
      N.got = true;
      Snd.sfx.catch(1);
      this.fx.rumble(0.3, 0.3, 60);
      this.fx.pop(V(s.x, s.y + 0.4, s.z), 'Got it', 'mint');
    }
    if (N.got) {
      /* in the bag, on its way to you */
      Object.assign(s, { x: tip.x, y: tip.y - 0.2, z: tip.z });
      (w ? w.ball : k.ball).position.set(s.x, s.y, s.z);
    }
    const way = tip.clone().sub(hand),
      l = way.length();
    N.g.pole.position.copy(hand);
    N.g.pole.scale.set(1, Math.max(0.1, l - HOOP * 0.9), 1);
    N.g.pole.quaternion.setFromUnitVectors(UP, way.normalize());
    N.g.grip.position.copy(hand).addScaledVector(way, -0.12);
    N.g.grip.quaternion.copy(N.g.pole.quaternion);
    N.g.hoop.position.copy(tip);
    N.g.bag.position.copy(tip);
    /* over the ball the bag stands up in the air; with the ball in it, it hangs */
    N.g.bag.rotation.x = N.got ? 0 : Math.PI;
    a.job = {
      R: hand,
      L: hand.clone().addScaledVector(way, 0.34),
      low: clamp((a.pos.y + 0.5 - N.y) * 0.25, 0, 0.3),
      lean: 0.16,
      t: 0.1,
    };
    N.full = out && N.L >= NET ? N.full + dt : 0;
    N.say = N.got
      ? ''
      : N.full > 0.5
        ? 'Not over it. Let go, turn a little, and try again'
        : 'Turn until the hoop is over it';
    if (N.got && N.L <= SHORT) {
      this.netAway();
      if (w) return this.reunite(w.d, !w.just);
      this.pickUp(k, () => Snd.sfx.catch(2));
    } else if (!out && !N.got && N.L <= SHORT) this.netAway();
  },
  netAway() {
    const N = this.bugnet;
    if (!N) return;
    this.world.g.remove(N.g);
    this.bugnet = null;
    this.you.a.job = null;
  },
};
