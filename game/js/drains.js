// Gutters and grates as you see and use them. The rules, and where they are, stand in holes.js.
// save.tools.hook: you have found a drain hook. A ball under a grate waits there: state 'left', wait.grate says which one.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { T } from './tuning.js';
import { THREE } from './render.js';
import { clamp, damp } from './util.js';
import { HOOK, holesOf, swallowed, camber } from './holes.js';
import { storyOf } from './bond.js';
import * as Snd from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const LIFT = 2.2; /* seconds to get a grate up */
const IRON = () => new THREE.MeshStandardMaterial({ color: '#4a4744', roughness: 0.62, metalness: 0.75 });
/** looks like a shaft going down: a flat picture of the dark, lit from one side */
function dark(w, l) {
  const c = document.createElement('canvas'),
    x = c.getContext('2d');
  c.width = 128;
  c.height = Math.round((128 * l) / w);
  const H = c.height;
  x.fillStyle = '#060707';
  x.fillRect(0, 0, 128, H);
  /* the walls you can still see near the top */
  for (const [a, b, d, e, t] of [
    [0, 0, 0, 26, '#4a4540'],
    [0, H, 0, H - 14, '#26231f'],
    [0, 0, 20, 0, '#35312c'],
    [128, 0, 112, 0, '#1c1a18'],
  ]) {
    const g = x.createLinearGradient(a, b, d, e);
    g.addColorStop(0, t);
    g.addColorStop(1, 'rgba(6,7,7,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, H);
  }
  /* water, a long way down */
  x.fillStyle = 'rgba(150,185,190,0.16)';
  for (let i = 0; i < 9; i++)
    x.fillRect(34 + Math.random() * 50, H * (0.3 + Math.random() * 0.4), 6 + Math.random() * 16, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function draw(h) {
  const g = new THREE.Group(),
    iron = IRON(),
    box = (x, y, z, a, b, c, to = g) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(a * 2, b * 2, c * 2), iron);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      to.add(m);
      return m;
    },
    hole = new THREE.Mesh(
      new THREE.PlaneGeometry(h.w * 2, h.l * 2),
      new THREE.MeshStandardMaterial({
        map: dark(h.w, h.l),
        roughness: 0.5,
        polygonOffset: true,
        polygonOffsetFactor: -5,
      }),
    );
  hole.rotation.x = -Math.PI / 2;
  hole.position.y = 0.004;
  g.add(hole);
  const e = 0.022;
  for (const q of [-1, 1]) {
    box(q * (h.w + e), 0.004, 0, e, 0.006, h.l + e * 2);
    box(0, 0.004, q * (h.l + e), h.w + e * 2, 0.006, e);
  }
  g.lid = new THREE.Group();
  /* the lid turns up round one of its sides */
  g.lid.position.set(0, 0.018, -h.l);
  g.add(g.lid);
  if (h.kind === 'grate') {
    const n = 12;
    for (let i = 0; i <= n; i++) box(-h.w + (i * h.w * 2) / n, 0, h.l, 0.0075, 0.006, h.l, g.lid);
    for (const q of [0.5, 1, 1.5]) box(0, 0, h.l * q, h.w, 0.006, 0.009, g.lid);
  } else for (const q of [0.68, 1.32]) box(0, -0.008, h.l * q, h.w, 0.006, 0.012, g.lid);
  g.position.set(h.x, h.y, h.z);
  g.rotation.y = h.yaw;
  return g;
}
function hook() {
  const g = new THREE.Group(),
    m = new THREE.MeshStandardMaterial({ color: '#c8472b', roughness: 0.55, metalness: 0.4 }),
    add = (geo, x, y, z) => {
      const q = new THREE.Mesh(geo, m);
      q.position.set(x, y, z);
      q.castShadow = true;
      g.add(q);
    };
  add(new THREE.CylinderGeometry(0.011, 0.011, 0.72, 10), 0, 0.42, 0);
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 10).rotateZ(Math.PI / 2), 0, 0.78, 0);
  add(new THREE.TorusGeometry(0.045, 0.011, 8, 18, Math.PI * 1.2), 0.045, 0.06, 0);
  return g;
}
export const Drains = {
  drainSet() {
    this.holes = holesOf(this.place.name, this.phys);
    this.cf.holes = this.holes; /* so that danger.js knows about them */
    for (const h of this.holes) this.world.g.add((h.g = draw(h)));
    this.hookSet();
  },
  hookSet() {
    if (this.hookAt) this.world.g.remove(this.hookAt.g);
    this.hookAt = null;
    this.hookFor = this.save;
    const at = HOOK[this.place.name];
    if (!at || this.save.tools?.hook) return;
    /* leaning on whatever wall is nearest, so that it has to be noticed */
    const n = this.phys.near(at[0], at[1] + 0.8, at[2], 0, 'crew'),
      l = Math.hypot(n.nx, n.nz) || 1,
      off = n.d < 1.6 && Math.abs(n.ny) < 0.5 ? Math.max(0, n.d - 0.12) : 0,
      x = at[0] - (n.nx / l) * off,
      z = at[2] - (n.nz / l) * off,
      y = this.phys.ground(x, at[1] + 0.8, z, 0, 'crew'),
      g = hook();
    g.position.set(x, y, z);
    g.rotation.y = Math.atan2(n.nx, n.nz);
    if (off) g.rotateX(-0.12);
    this.world.g.add(g);
    this.hookAt = { g, p: V(x, y, z) };
  },
  /** a ball of yours on the ground at x, y, z: is that a hole? From every bounce and every frame it rolls */
  drainCheck(k, b = k.sim) {
    if (
      !this.holes?.length ||
      !b ||
      !k.human ||
      !k.data ||
      k.join ||
      k.gift ||
      this.sneak ||
      !this.rules.lose ||
      !['fly', 'loose', 'dribble'].includes(k.st)
    )
      return false;
    const h = swallowed(this.holes, b);
    if (!h || (h.kind === 'grate' && (this.match || this.run || this.learning))) return false;
    if (h.kind === 'gutter' && this.learning) return false;
    k.fell = h;
    return true;
  },
  /** after the physics of a frame: it went in */
  drainFall(k) {
    const h = k.fell;
    k.fell = null;
    if (!h || !k.data || !k.sim) return false;
    k.a.job = k.dr = null;
    this.netAway();
    if (k.st === 'fly' && k.judge && !k.done) this.result(k, false, 'hole');
    const p = V(h.x, h.y, h.z);
    this.fx.puff(p, V(0, 1, 0), 3, 0.25, '#8a8378', 0.4);
    Snd.bounce(h.kind === 'grate' ? 'metal' : 'stone', 4, 0.033, 3, 0);
    if (h.kind === 'gutter') {
      setTimeout(() => Snd.sfx.plip(0.9), 650);
      setTimeout(() => Snd.sfx.plip(0.4), 1250);
      this.gone(k, 'gutter');
      return true;
    }
    const d = k.data,
      n = this.save.balls.filter(
        (b) => b.state === 'left' && b.wait?.grate === h.id && b.wait.at === this.place.name,
      ).length;
    k.look = k.rest = null;
    storyOf(d).grate = (storyOf(d).grate || 0) + 1;
    this.leaveBall(d, [h.x + ((n % 3) - 1) * 0.12, h.y - 0.036, h.z + (Math.floor(n / 3) - 0.5) * 0.14]);
    d.wait.grate = h.id;
    d.wait.at = this.place.name;
    k.sim = null;
    if (!k.data) k.ball.visible = false;
    if (this.waitFor === this.save) this.waitSet(d);
    this.persist();
    this.ui.stamp(
      'Under the grate',
      `You can see ${d.name} down there. Nothing you have fits between the bars`,
      'bad',
      4,
    );
    if (!this.save.tools?.hook)
      setTimeout(
        () =>
          window.game === this &&
          this.ui.say(
            this.teo.name,
            'They open those with a drain hook. A red one. There has to be one lying about somewhere.',
            6,
          ),
        4200,
      );
    return true;
  },
  drainStep(dt) {
    if (this.sneak || !this.rules.lose) return;
    if (!this.holes) this.drainSet();
    if (this.hookFor !== this.save) this.hookSet();
    const k = this.you,
      p = k.a.pos;
    if (k.st === 'loose' && k.sim && !k.rest) camber(this.holes, k.sim, dt);
    /* the hook, if you walk up to it */
    this.hookNear =
      !!this.hookAt &&
      !this.match &&
      !this.run &&
      Math.hypot(p.x - this.hookAt.p.x, p.z - this.hookAt.p.z) < 1.3 &&
      Math.abs(p.y - this.hookAt.p.y) < 1.2;
    /* a grate with a ball under it */
    this.grateNear = null;
    for (const h of this.holes) {
      if (h.kind !== 'grate') continue;
      const up = this.lifting?.h === h ? clamp(this.lifting.t / LIFT) : 0;
      h.up = damp(h.up || 0, up, 9, dt);
      h.g.lid.rotation.x = -h.up * 1.25;
      if (this.match || this.run || k.pk || Math.hypot(p.x - h.x, p.z - h.z) > 1.5 || Math.abs(p.y - h.y) > 0.8)
        continue;
      const d = this.save.balls.find(
        (b) => b.state === 'left' && b.wait?.grate === h.id && b.wait.at === this.place.name,
      );
      if (d) this.grateNear = { h, d };
    }
    const G = this.grateNear,
      can =
        G &&
        this.save.tools?.hook &&
        this.mode === 'play' &&
        !this.ui.open &&
        (k.st === 'hand' || !k.data) &&
        !k.join &&
        this.charge < 0;
    if (can && this.keys.KeyE && inBagFull(this.save))
      return void (G.told ||= (this.ui.say(this.teo.name, `Your scrotum is full. ${G.d.name} has to wait.`, 3), 1));
    if (can && this.keys.KeyE) {
      const L = (this.lifting ||= { h: G.h, t: 0 });
      L.t += dt;
      const a = k.a;
      a.vel.set(0, 0, 0);
      a.yaw = Math.atan2(G.h.x - p.x, G.h.z - p.z);
      const u = clamp(L.t / LIFT),
        at = V(G.h.x, G.h.y + 0.12 + 0.6 * u, G.h.z).lerp(V(p.x, G.h.y + 0.5, p.z), 0.35);
      a.job = { [k.data ? 'L' : 'R']: at, low: 0.62 - 0.35 * u, lean: 0.35, t: 0.1 };
      if (Math.floor(L.t * 5) !== Math.floor((L.t - dt) * 5)) Snd.sfx.crank();
      if (L.t < LIFT) return;
      this.lifting = null;
      this.keys.KeyE = 0;
      a.job = null;
      const d = G.d;
      delete d.wait.grate;
      this.closeCall(d, 'You hooked it out from under a grate', this.rescue(d, 10));
      this.reunite(d);
      this.quiet(d, 'grate', `You came back with a hook for ${d.name}.`);
      this.ui.stamp(d.name, 'Up from under the street', 'big', 3);
    } else this.lifting = null;
  },
  /** E: pick up the hook, or work on a grate (that is a hold, see drainStep). True if the key was for this */
  drainUse() {
    if (this.hookNear) {
      (this.save.tools ||= {}).hook = 1;
      this.hookSet();
      this.hookNear = false;
      this.persist();
      Snd.sfx.land(8);
      this.ui.stamp('A drain hook', 'For grates. It goes with you from now on', 'good', 3);
      return true;
    }
    return !!(this.grateNear && this.save.tools?.hook);
  },
  drainHint() {
    if (this.hookNear) return '<kbd>E</kbd>Take the drain hook';
    const G = this.grateNear;
    if (!G) return '';
    return this.save.tools?.hook
      ? '<kbd>E</kbd>Hold: hook the grate up'
      : 'The bars are too narrow. This needs a drain hook';
  },
};
const inBagFull = (S) => S.balls.filter((b) => b.state === 'pocket').length >= T.odds.bag;
