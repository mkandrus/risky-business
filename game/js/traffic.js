// Balls and wheels. Bouncing off a vehicle is ordinary physics (physics.js): off the side a ball comes back spinning and a little dragged
// along, off the front it is launched, off a corner it goes anywhere. This is about the other thing: getting under a tire that turns.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from './render.js';
import { pinched, speed } from './tires.js';
import * as Snd from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const Traffic = {
  crushCheck(k, e) {
    if (
      !k.human ||
      !k.data ||
      !k.sim ||
      k.join ||
      k.gift ||
      this.sneak ||
      this.learning ||
      !this.rules.lose ||
      !this.cf.ride?.crushed
    )
      return;
    if (pinched(e, k.sim)) k.crushed = 1;
  },
  /** where anything with wheels drives in this town: points along its way */
  lanes() {
    if (this.lane) return this.lane;
    this.lane = [];
    for (const m of this.phys.movers.filter((q) => q.parts.some((p) => /wheel/.test(p.p || ''))))
      for (let t = 0; t < 40; t += 0.12) {
        const p = m.pose(this.phys.now + t);
        if (p) this.lane.push({ x: p.x, y: p.y, z: p.z });
      }
    return this.lane;
  },
  /** a ball that lies still is left alone by the physics, until something big comes by */
  wakeStep(k) {
    const s = k.sim,
      n = this.phys.near(s.x, s.y, s.z, this.phys.now, 'crew');
    if (!n.m || speed(n.m) < 0.2 || n.d > 0.3) return;
    k.rest = null;
    k.lay(false);
    if (k.look) k.look.still = 0;
    Object.assign(s, { t: this.phys.now, wet: false });
  },
  crush(k) {
    const d = k.data,
      s = k.sim,
      p = V(s.x, s.y - s.r, s.z);
    k.crushed = 0;
    k.dr = k.a.job = null;
    this.netAway();
    if (k.st === 'fly' && k.judge && !k.done) this.result(k, false, 'tire');
    /* what is left of it, for as long as you are in town */
    const flat = new THREE.Mesh(
      new THREE.CircleGeometry(s.r * 1.9, 20),
      new THREE.MeshStandardMaterial({ color: d.col[0], roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -7 }),
    );
    flat.rotation.set(-Math.PI / 2, 0, Math.random() * 6);
    flat.scale.set(1, 1.35, 1);
    flat.position.copy(p).y += 0.006;
    this.world.g.add(flat);
    this.fx.spray(p, V(0, 1, 0), 34, 2.6, [d.col[0], d.col[1], d.col[2] || '#ffffff'], 0.012, 1, 1.2);
    this.fx.puff(p, V(0, 1, 0), 4, 0.3, '#d8d2c6', 0.5);
    this.fx.shake(0.25);
    this.fx.rumble(0.7, 0.2, 90);
    Snd.sfx.plip(1.2);
    Snd.sfx.bail();
    if (k.how) {
      k.how.at = p.clone(); /* the chalk goes round what is left */
      k.how.lay = !!k.look?.at;
    }
    this.gone(k, 'crushed');
  },
};
