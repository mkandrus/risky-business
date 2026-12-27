// The pull: from putting a coin in to giving a ball its name. beats.js says what happens when; this file does it.
//
//   const p = new Pull(game)      one per place that has a machine. Dresses the machine up, and draws its card
//   p.begin()                     a coin goes in. Everything after that is the player's
//   p.on                          true from the first coin until the ball has its name
//   p.step(dt)                    the story (game.js, while mode is 'crank' or 'meet')
//   p.frame(dt)                   the picture: camera, light, machine (game.js after(), every frame)
//   p.turn(dx, dy) p.press(code)  the mouse and the buttons, while it is on. Return true when they were used
//
// The story is written as generators: `yield` waits one frame, so it reads from top to bottom like the chart.
// Nothing here touches the simulation. Online you can be pulling a ball while everybody else keeps playing.
import { THREE } from '../render.js';
import { T } from '../tuning.js';
import { rig } from '../audio.js';
import * as Snd from '../audio.js';
import { BallMesh, warm } from '../ball.js';
import { inkFor } from '../balls/ink.js';
import { RARITIES, TRAITS, TRICKS, abilityOf, bondStep, entryOf, rarityIndex, statsOf } from '../balls/catalogue.js';
import { change, fixLuck, legendByOf, makeBall, maxRarityOf, metOf, oddsNow, pull } from '../balls/odds.js';
import { TIER, maxOpenedTier, tierOf } from '../fares.js';
import { sameAs, townOf } from '../places.js';
import { clamp, damp, lerp, TAU } from '../util.js';
import { NAMES } from '../lines.js';
import { junior } from '../junior.js';
import { storyOf, grow } from '../bond.js';
import { ADORE, feeling } from '../machine.js';
import { esc } from '../ui.js';
import { lesson } from '../saves.js';
import { keyed } from '../controls.js';
import { BEAT, EASE, ENTRANCE, ENTRANCE2 } from './beats.js';
import { Cabinet, TELL } from './cabinet.js';
import { Hands } from './hands.js';
import { Letters, STAR, wrap } from './letters.js';
import { PullSound } from './sound.js';
import { Stage } from './stage.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const MASH = 2.6; // seconds to show how much you like it
const A = V(),
  B = V(),
  C = V(),
  P0 = V(),
  Q = new THREE.Quaternion(),
  UP = V(0, 1, 0);
/** where the camera stands, in the machine's own space (metres, front is +z): from, to, field of view, lens bend, roll */
const SHOT = {
  coin: [[0.2, 1.0, 1.32], [0.0, 1.03, 0.05], 41, 0.12, 0],
  crank: [[0.2, 0.95, 1.12], [0, 0.93, 0.08], 42, 0.18, 0],
  turned: [[0.07, 0.84, 0.86], [0, 0.875, 0.1], 43, 0.28, -0.05],
  hold: [[0.0, 0.79, 0.9], [0, 0.86, 0.1], 42, 0.26, 0],
  // every step of the light comes closer, until you are nose to nose with it
  step0: [[0.0, 0.68, 1.22], [0, 0.95, 0], 50, 0.36, 0],
  step1: [[0.05, 0.7, 1.08], [0, 0.93, 0], 50, 0.4, 0.03],
  step2: [[-0.06, 0.72, 0.94], [0, 0.9, 0], 50, 0.46, -0.05],
  step3: [[0.05, 0.75, 0.82], [0, 0.875, 0], 51, 0.54, 0.06],
  eyes0: [[0.0, 0.835, 0.66], [0, 0.835, 0.1], 34, 0.16, 0],
  eyes1: [[0.03, 0.842, 0.5], [0.005, 0.845, 0.1], 28, 0.12, 0.07],
  eyes2: [[-0.03, 0.85, 0.44], [-0.038, 0.849, 0.1], 17, 0.06, 0],
  step4: [[0.0, 0.5, 1.32], [0, 0.97, 0], 62, 0.6, 0], // and then it goes off, and throws you back
  drop: [[0.3, 0.42, 1.72], [0.0, 0.42, 0.45], 50, 0.3, 0.03],
  low: [[0.12, 0.17, 1.6], [0.0, 0.16, 0.7], 44, 0.28, 0],
  close: [[0.05, 0.2, 1.47], [0.0, 0.055, 0.96], 40, 0.16, 0],
  reveal: [[0.0, 0.36, 1.66], [0, 0.315, 0.6], 46, 0.3, 0],
  epic: [[-0.1, 0.36, 2.05], [0, 0.5, 0.6], 54, 0.5, 0],
  break: [[0.0, 0.2, 1.74], [0, 0.235, 0.98], 50, 0.62, 0.05],
  giant: [[0.0, 0.36, 3.1], [0, 1.02, 0], 56, 0.5, 0],
  many: [[0.0, 0.36, 2.3], [0, 0.62, 0.4], 56, 0.42, 0],
  calm: [[0.0, 0.52, 1.72], [0.13, 0.5, 0.6], 40, 0.08, 0],
};
const HERO = [0, 0.4, 0.98]; // where a new ball shows itself
const NIGHT = ['none', '#28215f', '#322a72', '#74367c', '#120f30', 9]; // the street with the lights off, and one lamp on the machine
/** the painted world for each rarity: theme, base, rays, sun, dark, number of rays */
const WORLDS = {
  common: ['none', '#ffd08a', '#ffe2b0', '#ff9f5e', '#e0893f', 14, 1],
  uncommon: ['none', '#8fe3cf', '#c9f5df', '#fff1d6', '#1f9c8a', 10, 2],
  rare: ['none', '#3f5be0', '#5b8cff', '#d9ecff', '#221f7a', 18, 3],
  epic: ['none', '#e8447a', '#ff86b4', '#ffd56b', '#6a1f7c', 13, 4],
  koi: ['sea', '#1fa3b4', '#45c4c4', '#ff7a59', '#15508c', 18],
  planet: ['space', '#3b2f8f', '#4f43b4', '#ff9d5c', '#1e1b45', 16],
  strata: ['space', '#1f6f86', '#2f9aa3', '#ff9a5c', '#1a1c4a', 16],
  dragon: ['dragon', '#e8431f', '#ff7a3c', '#ffd56b', '#7a1238', 24],
  whale: ['storm', '#3a5fcd', '#6793e6', '#ffd56b', '#1a1f5a', 14],
  summer: ['summer', '#3a2a86', '#54379c', '#ffd56b', '#1a1440', 16],
};
const STATS = [
  ['bounce', 'Bounce'],
  ['grip', 'Grip'],
  ['curve', 'Curve'],
  ['speed', 'Speed'],
  ['weight', 'Weight', 1],
  ['size', 'Size', 1],
];
export class Pull {
  constructor(game) {
    this.g = game;
    this.R = game.R;
    this.disp = game.world.disp;
    this.disp.updateMatrixWorld(true);
    this.cab = new Cabinet(this.disp);
    this.stage = new Stage(this.R);
    this.letters = new Letters();
    this.snd = new PullSound(rig);
    this.on = false;
    this.phase = '';
    this.cam = {
      p: V(),
      l: V(),
      fov: 45,
      fish: 0.2,
      roll: 0,
      kick: 0,
      shake: 0,
      k: 6,
      dp: V(),
      dl: V(),
      df: 45,
      ds: 0.2,
      dr: 0,
    };
    this.hand = V();
    this.hands = new Hands();
    this.hands.wear(game.me?.a.hands); // whoever dresses the player says what the sleeves look like
    this.stage.g.add(this.hands.g);
    this.card();
    this.photos();
  }
  // ---------- small helpers ----------
  /** a point in front of the machine, in the world. y is height above the ground there */
  w(x, y, z, o = V()) {
    return this.disp.localToWorld(o.set(x, y, z));
  }
  floorAt(x, z) {
    this.w(x, 0, z, C);
    const y = this.g.phys.ground(C.x, C.y + 0.5, C.z, this.g.phys.now, 'crew');
    return Number.isFinite(y) && Math.abs(y - C.y) < 0.5 ? y : C.y;
  }
  shot(name, k = 6, cut = false) {
    const [p, l, f, s, r] = SHOT[name],
      c = this.cam,
      n = p[1] > 0.6 || name === 'step4'; // looking at the machine, not at the ground
    this.w(...p, c.dp);
    this.w(...l, c.dl);
    if (!n) c.dp.y += this.lift; // the ground may slope away from the machine
    c.df = f;
    c.ds = s;
    c.dr = r;
    c.k = k;
    // never behind a wall
    const d = A.copy(c.dp).sub(c.dl),
      L = d.length();
    d.divideScalar(L);
    const hit = this.g.phys.ray(c.dl.x, c.dl.y, c.dl.z, d.x, d.y, d.z, L + 0.1, this.g.phys.now, 0.05, 'view');
    if (hit < L + 0.1 && hit > 0.5) c.dp.copy(c.dl).addScaledVector(d, hit - 0.12);
    if (cut) {
      c.p.copy(c.dp);
      c.l.copy(c.dl);
      c.fov = f;
      c.fish = s;
      c.roll = r;
    }
  }
  kick(k, shake = 0) {
    this.cam.kick = Math.max(this.cam.kick, k * 7);
    this.cam.shake = Math.min(1.4, this.cam.shake + shake);
  }
  flash(k, color = '#fff6e0') {
    // kind to the eyes: never bright enough to hurt, and never more than two in a second
    const now = this.time || 0;
    if (now - (this.flAt ?? -9) < 0.5) return;
    this.flAt = now;
    k = Math.min(0.75, k);
    this.fl = Math.max(this.fl || 0, k * T.pull.flash);
    this.R.u.uFadeC.value.setStyle(color, THREE.LinearSRGBColorSpace);
  }
  /** lights down: 0 none .. 1 black */
  dim(k) {
    this.dimTo = k;
  }
  *wait(s) {
    yield* this.over(s, () => {});
  }
  /** fn(0..1) for s seconds. A press jumps to the next mark (0..1), or to the end */
  *over(s, fn, marks = []) {
    for (let t = 0; t < s; ) {
      if (this.fast) {
        this.fast = false;
        const m = marks.find((q) => q * s > t + 0.05);
        if (m === undefined) break;
        t = m * s;
      }
      fn(t / s);
      yield;
      t += this.dt;
    }
    fn(1);
  }
  /** a part of the show that a press can hurry that a press can jump over */
  *part(gen) {
    this.fast = this.cut = false;
    this.phase = 'show';
    this.phaseT = 0;
    yield* gen;
    this.fast = false;
    return this.cut;
  }
  // ---------- hands on ----------
  /** the mouse. Drawing circles turns the crank, either way round, any size */
  turn(dx, dy) {
    if (!this.on) return false;
    if (this.phase !== 'crank' && this.phase !== 'coins') return true;
    const l = Math.hypot(dx, dy);
    if (l < 1.2) return true;
    const h = (this.hv ||= { x: 0, y: 0 });
    // smooth the direction a little: a hand is never round
    const k = Math.min(1, l / 14);
    h.x += (dx / l - h.x) * k;
    h.y += (dy / l - h.y) * k;
    const a = Math.atan2(h.y, h.x);
    if (this.ha !== undefined) {
      let d = a - this.ha;
      if (d > Math.PI) d -= TAU;
      if (d < -Math.PI) d += TAU;
      if (Math.abs(d) < 1.2) {
        // whichever way you are going counts. Wobbling back and forth does not
        this.spin = damp(this.spin || 0, d, 6, 0.05);
        const q = d * Math.sign(this.spin || d);
        if (q > 0) this.push = Math.min(1.2, (this.push || 0) + (q / TAU) * T.pull.mouse);
      }
    }
    this.ha = a;
    return true;
  }
  press(code) {
    if (!this.on) return false;
    const go = code === 'KeyE' || code === 'Act' || code === 'Enter';
    if (this.phase === 'coins' && go) this.more = true;
    else if (this.phase === 'calm') this.mash(code);
    else if (this.phase === 'show' && this.phaseT > (this.known ? 0.12 : T.pull.skip)) this.fast = this.cut = true;
    return true;
  }
  /** how much do you like it? Every tap says more. MASH seconds to begin with, and a little longer while you go on */
  mash(code) {
    const L = this.love;
    if (!L || L.over || !/^(Act|Space|KeyE|KeyQ|Enter)$/.test(code)) return;
    L.n++;
    L.last = L.t;
    L.pop = 1;
    L.end = Math.min(5.5, Math.max(L.end, L.t + 0.7));
    const like = Math.min(1, L.n / ADORE),
      b = this.show;
    Snd.sfx.tick();
    this.g.fx.rumble(0.1 + like * 0.3, 0.2, 40);
    this.stage.bits.burst(
      2 + Math.round(like * 6),
      {
        p: b.position,
        size: 0.012,
        color: [b.d?.col?.[0] || '#ff7fb2', '#ff7fb2', '#fff6e0'],
        shape: 'star',
        g: 0.3,
        drag: 1.2,
        life: 0.9,
        face: true,
      },
      0.5 + like * 0.6,
      1,
    );
    if (L.n === ADORE) Snd.sfx.pure();
  }
  get held() {
    const k = this.g.keys;
    return !!(k.KeyE || k.mouse || k.Enter);
  }
  // ---------- the odds card ----------
  tier() {
    const g = this.g;
    if (!g.rules.fares) return null;
    const id = g.place?.name || g.placeId;
    if (g.place?.through || !Object.hasOwn(TIER, sameAs(townOf(id)))) return Math.max(1, maxOpenedTier(g.save));
    return tierOf(id);
  }
  card() {
    const s = this.g.save,
      l = (s.luck = fixLuck(s.luck)),
      q = T.odds,
      tier = this.tier(),
      cap = maxRarityOf(tier),
      a = Math.max(1, q.rareBy - l.dry),
      b = Math.max(1, legendByOf(tier) - l.wait),
      line1 = `${cap === 2 ? 'Rare' : 'Rare or better'}: ${a === 1 ? 'next ball' : `within ${a}`}`,
      line2 =
        cap < 4
          ? cap === 2
            ? 'Travel further for Epic & up'
            : 'Travel further for Legendary'
          : `Legendary: ${b === 1 ? 'next ball' : `within ${b}`}`;
    this.cab.card(oddsNow(l, tier), l, `${line1}\n${line2}`, cap);
  }
  /** the rare ones that are out there somewhere */
  photos() {
    this.cab.photos(
      this.g.save.balls
        .filter(
          (b) =>
            !['pocket', 'chapel', 'left', 'relic', 'abandoned'].includes(b.state) &&
            b.thumb &&
            rarityIndex(entryOf(b).rarity) > 1,
        )
        .sort((a, b) => (b.left || 0) - (a.left || 0))
        .slice(0, 3),
    );
  }
  /** a few bars of its music box, for a goodbye */
  sigh() {
    if (this.on) return;
    this.snd.start();
    this.snd.box(true, 2);
    setTimeout(() => !this.on && this.snd.stop(), 9000);
  }
  // ---------- on and off ----------
  room() {
    return T.odds.bag - this.g.save.balls.filter((b) => b.state === 'pocket').length;
  }
  /** token: a golden one instead of a coin. What comes out is that ball's child (junior.js) */
  begin(token = null) {
    if (this.on) return;
    const g = this.g;
    this.on = true;
    this.token = token;
    this.cab.settle(false);
    if (!this.cab.staged) this.compile(new THREE.Mesh(this.cab.body.geometry, this.cab.skins[1]));
    this.fast = false;
    this.phase = 'show';
    this.phaseT = 0;
    this.more = false;
    this.n = 0;
    this.fl = 0;
    this.dimK = this.dimTo = 0;
    this.repeat = g.save.balls.length >= 3;
    this.speed = T.pull.speed * (this.repeat ? T.pull.again : 1);
    g.mode = 'crank';
    g.keys = {};
    g.me.a.vel.set(0, 0, 0);
    g.ui.hint('');
    g.ui.chase('');
    g.ui.task('');
    document.body.classList.add('pulling');
    this.splashTo = null;
    this.show ||= new BallMesh(this.R);
    this.R.scene.add(this.show);
    this.show.visible = false;
    g.show = this.show;
    this.stage.world.at.copy(this.w(0, 0.8, 0.1));
    this.lift = this.floorAt(HERO[0], HERO[2]) - this.disp.position.y;
    this.stage.floor = this.floorAt(HERO[0], HERO[2]);
    this.stage.rays.pos.copy(this.w(0, 0.98, -0.02));
    this.cam.p.copy(this.R.cam.position);
    this.R.cam.getWorldDirection(A);
    this.cam.l.copy(this.cam.p).addScaledVector(A, 1.4);
    this.cam.fov = this.R.lens.fov;
    this.cam.fish = this.R.lens.fish;
    this.cam.roll = 0;
    this.shot('coin', 7);
    this.gather();
    this.cast('');
    this.cab.tuck = false;
    this.cab.mood('awake');
    this.snd.start();
    this.story = this.tale();
    this.story.next();
  }
  /** whose body is in the picture: 'all' everybody, '' nobody. During a pull there are only your hands */
  cast(who) {
    this.who = who;
    const g = this.g;
    for (const k of g.kids) {
      k.a.root.visible = who === 'all';
      if (k.data) k.ball.visible = who === 'all' && k.st !== 'none';
    }
  }
  stand(k, x, z) {
    const p = this.w(x, 0, z);
    k.a.pos.set(p.x, this.floorAt(x, z), p.z);
    k.a.vel.set(0, 0, 0);
    k.a.yaw = k.a.face =
      Math.atan2(this.disp.position.x - p.x, this.disp.position.z - p.z) +
      (Math.abs(x) > 0.8 ? Math.sign(x) * -0.5 : 0);
    this.g.place1(k);
  }
  /** you stand at its side with a hand on the crank, and the other two come to look */
  gather() {
    const g = this.g;
    this.homes = [];
    this.stand(g.me, -0.6, 0.34);
    for (const [k, x, z] of [
      [g.juno, 1.12, 0.05],
      [g.teo, 1.62, -0.05],
    ]) {
      this.homes.push([k, k.home]);
      const p = this.w(x, 0, z);
      if (k.st === 'hand' && !k.goal && !this.sees(k.a.pos)) this.stand(k, x, z);
      k.home = { x: p.x, z: p.z };
    }
  }
  sees(p) {
    B.set(p.x, p.y + 1, p.z).project(this.R.cam);
    return B.z < 1 && Math.abs(B.x) < 1.15 && Math.abs(B.y) < 1.4;
  }
  /** Once the paint covers everything the street is not drawn at all. Its glass and lamp light would shine through the paint: see-through
   *  things are drawn last, whatever is painted over them */
  street(on) {
    if (this.cab.staged === on) {
      this.cab.stage(!on);
      // the glow round bright things would bleed into the flat shapes next to them
      if (on) this.clean?.stop();
      else this.clean = this.R.setGrade({ bloom: 0, in: 0.2, hold: 1e4, out: 0.4 });
    }
    // no street, no street light: the balls are seen in their own colours
    for (const b of [this.show, this.twin])
      if (b && b.lit !== !on) {
        b.lit = !on;
        b.uniforms.uKey.value.setRGB(1, 1, 1);
      }
    if (on) {
      for (const o of this.off || []) o.visible = true;
      this.off = null;
      return;
    }
    if (!this.off) {
      this.off = [];
      const stay = [this.stage.g, this.disp, this.show],
        up = new Set();
      for (const o of stay) for (let q = o; q; q = q.parent) up.add(q);
      // lamps stay on: with one lamp fewer, every material is built again, in the middle of the show
      this.R.scene.traverse((o) => {
        if (o.isLight) for (let q = o; q; q = q.parent) up.add(q);
      });
      const walk = (o) => {
        for (const c of o.children) {
          if (c.isLight || c.isCamera || stay.includes(c) || c === this.twin || !c.visible) continue;
          if (up.has(c)) walk(c);
          else this.off.push(c);
        }
      };
      walk(this.R.scene);
    }
    for (const o of this.off) o.visible = false;
  }
  /** the machine is where it was, with all its rivets */
  back() {
    this.disp.visible = true;
    this.cab.up = this.cab.side = 0;
    this.cab.rivet.visible = true;
    this.cab.wink = 0;
  }
  end() {
    const g = this.g;
    this.on = false;
    this.phase = '';
    this.story = null;
    this.street(true);
    this.stage.clear();
    this.letters.clear();
    this.snd.stop();
    this.cab.leak('#fff1d6', 0);
    this.cab.mood('happy');
    this.cab.lamps = 0;
    this.cab.mouth = 0;
    this.cab.eye = null;
    this.back();
    this.cab.tuck = false;
    this.cab.crank = 0;
    this.cab.settle(true);
    this.hands.clear();
    this.stage.rays.hole = 0.2;
    this.nap = 5;
    this.show.visible = false;
    if (this.twin) this.twin.visible = false;
    for (const [k, h] of this.homes || []) k.home = h;
    this.stand(g.me, -0.75, 0.75);
    this.cast('all');
    g.me.a.look = null;
    this.R.u.uFade.value = 0;
    this.R.u.uFadeC.value.setRGB(0, 0, 0);
    document.body.classList.remove('pulling');
    // hand the camera back where it is
    g.cp.copy(this.R.cam.position);
    g.yaw = Math.atan2(this.disp.position.x - g.me.a.pos.x, this.disp.position.z - g.me.a.pos.z) - 0.5;
    g.pitch = 0;
    g.mode = 'play';
    this.card();
  }
  // ---------- the story ----------
  step(dt) {
    if (!this.story) return;
    this.dt = dt * (this.phase === 'show' ? this.speed : 1);
    this.phaseT += dt;
    if (this.story.next().done) this.story = null;
  }
  *tale() {
    const g = this.g,
      S = g.save;
    let bag;
    if (S.pending?.length) {
      // the game was closed in the middle of one. That ball is still yours
      bag = S.pending;
      yield* this.part(this.wait(0.7));
    } else {
      yield* this.coins();
      bag = yield* this.crank();
      yield* this.part(this.ladder(bag));
    }
    this.bag = bag;
    if (bag.length > 1) yield* this.many(bag);
    else yield* this.one(bag[0], 0);
    this.end();
    const last = bag[bag.length - 1];
    g.ui.stamp(last.name, bag.length > 1 ? `+${bag.length - 1}` : 'New', 'good', 2);
    if (!S.tut) g.tut = lesson(S);
  }
  // ---- coins in. Each one is a ball
  *coins() {
    const g = this.g,
      most = Math.max(1, Math.round(T.odds.many)),
      price = Math.round(T.odds.price);
    for (;;) {
      const i = this.n++;
      if (!this.token) g.coins(-price);
      yield* this.part(this.coinIn(i));
      if (this.token) return;
      this.more = false;
      const can = this.n < most && g.save.coins >= price && this.room() > this.n;
      if (!can) return;
      this.phase = 'coins';
      this.push = 0;
      this.letters.ask(g.ui.ink(keyed('<kbd>E</kbd> Another coin')), 'or turn the crank');
      for (let t = 0; t < T.pull.coins * (this.n > 1 ? 0.8 : 1.6) && !this.more && !(this.push > 0.05); t += this.dt)
        yield;
      this.letters.ask('');
      if (!this.more) return;
    }
  }
  *coinIn(i) {
    const c = this.stage.coin,
      to = this.w(0.118, 0.866, 0.186, V()),
      from = this.w(0.27, 0.66, 0.78, V());
    c.visible = true;
    let hold = true;
    c.scale.setScalar(0.021);
    const face = Math.atan2(this.R.cam.position.x - to.x, this.R.cam.position.z - to.z);
    let said = 0;
    yield* this.over(i ? 0.42 : 0.75, (k) => {
      const e = EASE.io(k);
      c.position.copy(from).lerp(to, e);
      c.position.y += Math.sin(k * Math.PI) * 0.05;
      if (hold) this.hands.hold(0, 'pinch', c.position);
      // shows its face, then turns its edge to the slot
      c.rotation.set(0, face, 0);
      c.rotateY(Math.PI / 2 - (1 - EASE.io(clamp(k * 1.5 - 0.3))) * 1.35);
      c.rotateZ((1 - k) * 0.7);
      if (k > 0.86 && !said) said = this.snd.coin(i) || 1;
    });
    if (!said) this.snd.coin(i);
    yield* this.over(0.09, (k) => c.position.copy(to).lerp(this.w(0.118, 0.866, 0.14, A), k));
    c.visible = false;
    this.cab.lamps = i + 1;
    this.cab.jolt(0.55 + i * 0.12, 1);
    this.cab.mood('wow');
    this.kick(0.35, 0.12);
    yield* this.wait(0.22);
    this.cab.mood('awake');
  }
  // ---- the crank is yours
  *crank() {
    const g = this.g,
      S = g.save,
      cab = this.cab;
    this.phase = 'crank';
    this.phaseT = 0;
    this.shot('crank', 5);
    this.cab.tuck = true;
    this.nightfall(0);
    this.base();
    // decided now, by the odds on the card, before a single light goes on
    const seen = metOf(S),
      luck = (S.luck = fixLuck(S.luck)),
      got = [];
    const T0 = this.token;
    if (T0) {
      const d = junior(T0, {
        seed: (Math.random() * 1e9) | 0,
        place: g.cf.from,
        nth: S.balls.filter((b) => b.parent?.id === T0.id).length,
        traits: TRAITS.map((t) => t.id),
      });
      d.id = 'b' + Date.now().toString(36);
      S.tokens = S.tokens.filter((t) => t !== T0);
      got.push(d);
    }
    const tier = this.tier();
    for (let i = 0; !T0 && i < this.n; i++) {
      const force = this.force?.shift(),
        r = pull(Math.random, luck, seen, tier);
      const e = force ? { entry: entryOf(makeBall(force)), col: undefined } : r;
      const d = makeBall(e.entry, { col: e.col, from: g.cf.from });
      d.fresh = !seen.has(d.kind);
      seen.add(d.kind);
      got.push(d);
    }
    got.sort((a, b) => rarityIndex(entryOf(a).rarity) - rarityIndex(entryOf(b).rarity)); // the best one last
    S.pending = got;
    S.met = [...seen];
    g.persist();
    this.prepare(got);
    const best = rarityIndex(entryOf(got[got.length - 1]).rarity);
    // seen one this rare before? Then nothing holds you up
    this.known = S.balls.some((b) => rarityIndex(entryOf(b).rarity) >= best);
    this.quick = this.repeat && !best && got.length === 1;
    const easy = this.repeat ? T.pull.quick : 1;
    const need = T.pull.turn;
    let a = 0,
      last = 0,
      idle = 0;
    this.push = 0;
    this.ha = undefined;
    cab.mood('strain');
    for (;;) {
      const dt = this.dt;
      if (this.held && this.phaseT > 0.12) this.push += T.pull.hold * easy * dt;
      // it gets heavy just before every quarter, then gives
      const k = a / need,
        q = (k * 4) % 1,
        load = 1 - T.pull.heavy * Math.max(0, (q - 0.45) / 0.55);
      const go = Math.min(this.push, 1.5 * easy * dt);
      this.push = Math.max(0, this.push - Math.max(go, dt * 0.15));
      if (this.push < 0.004) this.push = 0;
      a += go * load * (this.repeat ? 1.15 : 1);
      idle = go > 0 ? 0 : idle + dt;
      const n = Math.floor((a / need) * 12);
      if (n > last) {
        const heavy = n % 3 === 0;
        last = n;
        this.snd.click(Math.min(0.99, a / need), heavy);
        cab.jolt((heavy ? 0.5 : 0.16) + (a / need) * 0.3, n % 2 ? 1 : -1);
        this.kick(heavy ? 0.4 : 0.1, heavy ? 0.16 : 0.03);
        if (heavy) this.chips(4 + n);
      }
      // the knob hangs back while it is heavy, and shivers
      cab.crank =
        (a / need) * TAU * Math.max(1, Math.round(need)) -
        (1 - load) * 0.16 +
        (load < 0.7 && go > 0 ? Math.sin(this.phaseT * 70) * 0.02 : 0);
      const e = Math.min(1, a / need);
      cab.leak('#fff1d6', e * 0.55 + 0.1 * Math.abs(Math.sin(this.phaseT * 9)) * e);
      this.nightfall(e);
      this.stage.rays.size = 1.3 + e * 1.1;
      this.stage.rays.set('#ffe3a6', '#ffb84d', e > 0.3 ? (e - 0.3) * 0.8 : 0);
      this.w(...cab.knob(A).toArray(), this.hand);
      this.hands.hold(0, 'grip', this.hand);
      this.mixShot('crank', 'turned', e);
      if (idle > 0.9 && a / need < 0.98)
        this.letters.ask(g.ui.ink('Draw circles'), g.ui.ink(keyed('or hold <kbd>E</kbd>')));
      else if (go > 0) this.letters.ask('');
      if (a >= need) break;
      yield;
    }
    this.letters.ask('');
    cab.crank = 0;
    return got;
  }
  /** turning the crank puts the street out. e 0..1 */
  nightfall(e) {
    const n = this.stage.night;
    if (!n.mesh.visible) {
      n.show(...NIGHT);
      this.w(0, 0.98, 0.05, n.at);
      const r = this.stage.rug;
      r.position.copy(this.w(0, 0, 0.42, A));
      r.position.y = Math.max(this.stage.floor, this.disp.position.y) + 0.004;
      r.scale.setScalar(1.75);
      this.rugC('#5b3a92', '#2f2769');
    }
    n.k = 0.25 + 4 * EASE.in(clamp(e * 1.25));
    n.u.uSunR.value = 0.62 * EASE.io(clamp(e * 1.6 - 0.4));
    r1(this.stage.rug, clamp(e * 2 - 0.6));
  }
  rugC(a, b) {
    const u = this.stage.rug.material.uniforms;
    u.uC.value.setRGB(...rgb(a));
    u.uC2.value.setRGB(...rgb(b));
    this.stage.blobM.uniforms.uC.value.setRGB(...rgb(b)).multiplyScalar(0.62);
  }
  /** what stands in front of the paint */
  base() {
    this.stage.keep([this.disp, this.show]);
    this.stage.ball = this.show;
  }
  mixShot(a, b, k) {
    const p = SHOT[a],
      q = SHOT[b],
      c = this.cam;
    this.w(...p[0], c.dp).lerp(this.w(...q[0], A), k);
    this.w(...p[1], c.dl).lerp(this.w(...q[1], A), k);
    c.df = lerp(p[2], q[2], k);
    c.ds = lerp(p[3], q[3], k);
    c.dr = lerp(p[4], q[4], k);
    c.k = 9;
  }
  /** get every shader we are about to need ready while the player is busy turning */
  prepare(got) {
    const R = this.R;
    warm(R, got, R.cam).catch(() => {});
    const names = new Set();
    for (const d of got) {
      const e = entryOf(d);
      names.add((WORLDS[e.id] || WORLDS[e.rarity] || WORLDS.uncommon)[0]);
    }
    const g = new THREE.Group();
    for (const n of names) g.add(new THREE.Mesh(this.stage.world.mesh.geometry, this.stage.world.paintOf(n)));
    for (const o of [this.stage.rays.mesh, this.stage.trail.mesh, this.stage.beams.list[0].m, this.stage.rug])
      g.add(new THREE.Mesh(o.geometry, o.material));
    const b = new THREE.InstancedMesh(this.stage.bits.mesh.geometry, this.stage.bits.mesh.material, 1);
    g.add(b);
    this.stage.caps[0].traverse((o) => o.isMesh && g.add(new THREE.Mesh(o.geometry, o.material)));
    this.compile(g);
  }
  compile(g) {
    const R = this.R,
      sc = new THREE.Scene(),
      was = R.r.getRenderTarget();
    sc.add(g);
    R.r.setRenderTarget(R.rt || null);
    R.r.compileAsync(sc, R.cam).catch(() => {});
    R.r.setRenderTarget(was);
  }
  /** flakes of paint shaken loose */
  chips(n, c = ['#f2452c', '#ffc94d', '#fff1d6']) {
    for (let i = 0; i < n; i++) {
      const s = i % 2 ? 1 : -1;
      this.w(s * 0.17, 0.62 + Math.random() * 0.33, 0.1 + Math.random() * 0.08, A);
      B.copy(this.w(s * 0.9, 1.1, 0.7, C))
        .sub(A)
        .multiplyScalar(0.8 + Math.random() * 0.5);
      this.stage.bits.put({
        p: A,
        v: B,
        spread: 0.5,
        size: 0.008,
        color: c,
        shape: 'chunk',
        g: 5,
        life: 0.9,
        floor: this.stage.floor,
      });
    }
  }
  // ---- it holds its breath, then the light climbs
  *ladder(got) {
    const top = Math.max(...got.map((d) => rarityIndex(entryOf(d).rarity))),
      one = got.length === 1,
      cab = this.cab;
    cab.mood('hold');
    cab.leak('#fff1d6', 0);
    this.stage.rays.set('#fff1d6', '#e0893f', 0);
    this.shot('hold', 5);
    this.nightfall(1);
    this.base();
    this.snd.breath();
    yield* this.over(BEAT * (this.quick ? 0.6 : this.repeat ? 1 : 1.5), (k) => (cab.sq = -0.12 * EASE.io(k)));
    this.hitStep(0, one);
    // three at once climb outside, each in its own column
    if (!one) return void (yield* this.wait(BEAT * 0.6));
    const q = T.pull,
      gaps = [0, q.step2, q.step3, q.step4];
    for (let s = 1; s <= top; s++) {
      if (s === 4 || (s === 3 && Math.random() * 100 < q.darkEpic)) {
        yield* this.wait(BEAT);
        yield* this.dark(BEAT * (s === 4 ? q.dark : q.dark * 0.7));
      } else yield* this.gap(BEAT * gaps[s], s);
      this.hitStep(s, true);
    }
    yield* this.wait(BEAT * (top === 4 ? 2.2 : this.quick ? 0.7 : 1.1));
  }
  /** straining for the next one */
  *gap(len, s) {
    const cab = this.cab;
    this.snd.roll(len / this.speed, s);
    yield* this.wait(len * 0.3);
    cab.mood('strain');
    cab.mouth = 0;
    const p0 = this.cam.dp.clone();
    let n = 0;
    yield* this.over(len * 0.7, (k) => {
      const f = Math.floor(k * (6 + s * 2));
      if (f > n) {
        n = f;
        cab.jolt(0.12 + 0.28 * k, n % 2 ? 1 : -1);
        this.cam.shake = Math.max(this.cam.shake, 0.1 + 0.25 * k);
      }
      if (k > 0.6) cab.mood('hold');
      this.cam.dp.copy(p0).lerp(this.cam.dl, 0.1 * k); // creeping closer
      cab.leak(RARITIES[s - 1].color, 0.75 - 0.35 * k + 0.2 * Math.sin(k * 60) * k);
      this.stage.rays.u.uK.value = lerp(this.stage.rays.u.uK.value, 0.3 + 0.12 * Math.sin(k * 50), 0.3);
    });
  }
  *dark(len) {
    const cab = this.cab;
    this.splashTo = 0;
    this.snd.dark(len / this.speed);
    cab.leak('#fff1d6', 0);
    this.stage.rays.u.uK.value = 0;
    this.stage.world.k = 0;
    cab.mood('hold');
    this.dimK = 0.7;
    this.dim(0.26);
    this.stage.night.u.uSunR.value = 0;
    // three pictures, each one closer. It pops a rivet
    this.shot('eyes0', 1.2, true);
    let done = 0;
    yield* this.over(len * 0.36, (k) => {
      cab.sq = -0.08 * EASE.io(k);
      if (k < 0.45 || done) return;
      done = 1;
      cab.rivet.visible = false;
      this.snd.ping();
      cab.jolt(0.35, 1);
      this.cam.shake = 0.5;
      this.stage.bits.put({
        p: this.w(-0.138, 0.862, 0.175, A),
        v: this.w(-0.55, 1.35, 0.75, B).sub(A),
        spread: 0,
        size: 0.0105,
        color: '#ffc94d',
        shape: 'coin',
        g: 5,
        drag: 0.2,
        life: 1.2,
        spin: 20,
      });
    });
    // one eye gives up
    this.shot('eyes1', 1.2, true);
    cab.wink = 1;
    yield* this.over(len * 0.32, (k) => {
      cab.sq = -0.1 - 0.03 * k;
      cab.lean = 0.12 * Math.sin(k * 75) * (0.4 + k);
    });
    // and then not a sound
    this.shot('eyes2', 0.6, true);
    this.cam.shake = 0;
    yield* this.over(len * 0.32, () => (cab.sq = -0.14));
    cab.wink = 0;
    this.dimK = 0;
    this.stage.night.u.uSunR.value = 0.62;
  }
  hitStep(s, big) {
    const r = RARITIES[s],
      cab = this.cab;
    if (this.cut && s < 4) this.snd.hush(0.02);
    if (s === 4) this.snd.boom();
    else this.snd.hit(s);
    this.dimK = this.dimTo = 0;
    cab.mood(TELL[s]);
    cab.mouth = [0, 0.25, 0.6, 0.45, 1][s];
    cab.leak(r.color, 0.8 + s * 0.1);
    cab.jolt(0.9 + s * 0.35, s % 2 ? 1 : -1);
    if (big && T.pull.repaint) this.splash(s);
    this.stage.rays.size = 2.2 + s * 0.6;
    this.stage.rays.set(...ray(s), Math.min(1, 0.55 + s * 0.13));
    this.shot('step' + s, s === 4 ? 16 : 13);
    this.kick(0.7 + s * 0.35, 0.3 + s * 0.16);
    if (s) this.flash(0.12 + s * 0.1, s === 4 ? '#fff3c9' : r.color);
    this.chips(6 + s * 4, s ? [r.color, '#fff1d6', r.deep] : undefined);
    if (s > 1)
      this.stage.bits.burst(
        8 * s,
        {
          p: this.w(0, 1.0, 0.1, A),
          size: 0.016,
          color: [r.color, '#fff6e0'],
          shape: 'streak',
          g: 0,
          drag: 3.2,
          life: 0.5,
        },
        3.4,
        0.2,
      );
    if (big && s === 4) this.g.crowd();
  }
  /** the wall behind it takes the colour, a bigger splash every time */
  splash(s) {
    const w = this.stage.world;
    w.back = 0.75;
    w.show(...WORLDS[RARITIES[s].id === 'legendary' ? 'dragon' : RARITIES[s].id]);
    if (s === 4) w.mesh.material = w.paintOf('none');
    this.w(0, 0.98, 0.05, w.at);
    w.turn = 0.5 + s * 0.25;
    w.u.uLines.value = s > 2 ? 0.8 : 0;
    w.u.uRays.value = 9;
    w.u.uTier.value = 0;
    this.splashTo = [0.6, 0.85, 1.25, 2.4, 4][s];
    w.k = this.splashTo * 0.55;
    this.base();
  }
  // ---- out it comes
  *drop(d, i, n) {
    const c = this.stage.caps[i],
      r = RARITIES[rarityIndex(entryOf(d).rarity)],
      cab = this.cab,
      x1 = n > 1 ? (i - (n - 1) / 2) * 0.5 : HERO[0],
      z1 = HERO[2],
      p0 = this.w(0, 0.6, 0.19, V()),
      p1 = this.w(x1, 0, z1, V());
    p1.y = this.floorAt(x1, z1) + c.r;
    this.stage.floor = p1.y - c.r;
    this.splashTo = 0;
    c.dress(r.color === '#fff1d6' ? '#ff8a5c' : r.color, r.color === '#fff1d6' ? '#b8283f' : r.deep);
    c.home = p1;
    cab.mouth = 1;
    cab.jolt(0.7);
    cab.mood('strain');
    this.snd.drop();
    this.shot('drop', 7);
    const T0 = this.quick ? 0.75 : 1.05,
      hops = [
        [0, 0.34, 0.6 - c.r],
        [0.34, 0.62, 0.17],
        [0.62, 0.82, 0.07],
        [0.82, 0.94, 0.02],
      ];
    let hit = 0;
    const axis = B.copy(p1).sub(p0).setY(0).normalize().cross(UP).negate().clone();
    yield* this.over(T0, (k) => {
      const e = EASE.out(k) * 0.35 + k * 0.65;
      c.position.copy(p0).lerp(p1, e);
      let y = 0;
      for (let j = 0; j < hops.length; j++) {
        const [a, b, h] = hops[j];
        if (k < a || k > b) continue;
        const q = (k - a) / (b - a);
        y = j ? 4 * h * q * (1 - q) : (p0.y - p1.y) * (1 - q * q);
        if (hit < j) {
          hit = j;
          this.snd.tap(1 - j * 0.25);
          c.sq = 0.7 / j;
          this.kick(0.25 / j, 0.12 / j);
          this.puff(c.position, 5 - j);
        }
      }
      c.position.y = p1.y + y;
      c.sq *= 0.86;
      c.quaternion.setFromAxisAngle(axis, (1 - e) * -TAU * 1.5);
      if (k > 0.3) cab.mouth = Math.max(0, 1 - (k - 0.3) * 4);
      if (k > 0.45) this.shot(n > 1 ? 'many' : 'low', 6);
    });
    c.sq = 0;
    c.quaternion.identity();
    cab.mood(TELL[rarityIndex(r.id)]);
    cab.eye = p1;
  }
  puff(p, n) {
    for (let i = 0; i < n; i++) {
      A.copy(p);
      A.y = this.stage.floor + 0.01;
      B.set(Math.random() - 0.5, 0.25, Math.random() - 0.5).multiplyScalar(0.7);
      this.stage.bits.put({
        p: A,
        v: B,
        size: 0.013,
        color: ['#fff1d6', '#ffe2b8'],
        shape: 'ring',
        g: -0.2,
        drag: 5,
        life: 0.4,
        face: true,
      });
    }
  }
  /** hold it until it pops. Yours to do, however long you take */
  *squeeze(d, i = 0) {
    const c = this.stage.caps[i],
      g = this.g,
      s = rarityIndex(entryOf(d).rarity);
    this.phase = 'squeeze';
    this.phaseT = 0;
    let k = 0,
      hop = 0,
      sq = 0;
    this.stage.rays.hole = 0.075;
    this.stage.rays.pos.copy(c.home);
    this.stage.rays.pos.y += 0.02;
    this.show.dress(d);
    this.show.aura.on = false;
    this.show.scale.setScalar(c.r * 0.62);
    this.show.visible = true;
    while (k < 1) {
      const dt = this.dt,
        r = RARITIES[s];
      if (this.held && this.phaseT > (this.quick ? 0.03 : 0.15)) {
        k += dt / (T.pull.squeeze * (this.quick ? 0.55 : 1));
        this.letters.ask('');
        if ((sq -= dt) < 0) {
          sq = 0.055;
          this.snd.squeak(k);
        }
      } else {
        k = Math.max(0, k - dt * 1.4);
        hop += dt;
        this.letters.ask(g.ui.ink(keyed('Hold <kbd>E</kbd> to open')));
      }
      // it hops when it is bored
      const h = Math.max(0, Math.sin(Math.min(1, (hop % 1.5) / 0.32) * Math.PI)) * (k > 0 ? 0 : 1);
      c.position.copy(c.home);
      c.position.y += h * 0.05;
      const sh = k * k * 0.006;
      c.position.x += (Math.random() - 0.5) * sh;
      c.position.z += (Math.random() - 0.5) * sh;
      c.rotation.z = Math.sin(hop * 13) * 0.1 * h + Math.sin(this.phaseT * 60) * 0.05 * k;
      c.sq = k * 0.85 + Math.sin(this.phaseT * 44) * 0.12 * k - h * 0.35;
      c.u.uK.value = k * k * 0.75;
      // only a shape until it opens
      this.show.position.copy(c.position);
      this.show.flash(r.deep, 1);
      this.stage.rays.size = 0.5 + 1.3 * k + s * 0.08;
      this.stage.rays.set(...ray(s), 0.34 + s * 0.05 + 0.3 * k);
      // both hands on it, pressing
      if (this.phaseT > (this.quick ? 0 : 0.35)) {
        const g2 = c.r * (1.04 - 0.1 * k) + (this.held ? 0 : 0.012 + 0.004 * Math.sin(this.phaseT * 5));
        A.set(1, 0, 0).applyQuaternion(this.R.cam.quaternion);
        this.hands.hold(0, 'press', B.copy(c.position).addScaledVector(A, g2), 0.86);
        this.hands.hold(1, 'press', B.copy(c.position).addScaledVector(A, -g2), 0.86);
      }
      this.cam.shake = Math.max(this.cam.shake, k * 0.3);
      this.shot('close', 4);
      if (this.multi) this.lookAtCap(c);
      this.cam.df = 42 - k * 7;
      yield;
    }
    this.letters.ask('');
    this.snd.pop(s);
    c.pop(i % 2 ? -1 : 1);
    c.u.uK.value = 0;
    c.sq = 0;
    this.kick(1, 0.5);
    this.flash(0.25 + s * 0.1, s ? RARITIES[s].color : '#ffe3a6');
    this.stage.bits.burst(
      12 + s * 5,
      {
        p: c.position,
        size: 0.013,
        color: [RARITIES[s].color, '#fff6e0', d.col[0]],
        shape: s > 2 ? 'star' : 'paper',
        floor: this.stage.floor,
        g: 3.5,
        life: 1.4,
      },
      2.1,
      0.6,
    );
  }
  lookAtCap(c) {
    this.w(0, 0, 0, A);
    B.copy(c.home).sub(A);
    this.cam.dl.copy(c.home);
    this.cam.dl.y += 0.02;
    this.w(0.05, 0, 0.62, C).sub(A);
    this.cam.dp.copy(c.home).addScaledVector(C, 1);
    this.cam.dp.y = c.home.y + 0.1;
  }
  *one(d, i) {
    const s = rarityIndex(entryOf(d).rarity);
    if (!this.multi) yield* this.part(this.drop(d, i, 1));
    yield* this.squeeze(d, i);
    if (this.multi) this.stage.caps.forEach((c, j) => j > i && (c.visible = false)); // the others wait off stage
    const cut = yield* this.part(this.entrance(d, s));
    if (cut) this.snd.hush(0.1);
    yield* this.calm(d, s, i);
  }
  // ---- three at once: columns of light, and change rattling out
  *many(bag) {
    this.multi = true;
    yield* this.part(this.columns(bag));
    for (let i = 0; i < bag.length; i++) {
      this.left = bag.length - 1 - i;
      for (let j = i; j < bag.length; j++) this.stage.caps[j].visible = true;
      yield* this.one(bag[i], i);
      this.stage.caps[i].visible = false;
    }
    this.multi = false;
  }
  *columns(bag) {
    const n = bag.length,
      st = this.stage,
      steps = bag.map((d) => rarityIndex(entryOf(d).rarity)),
      top = Math.max(...steps),
      p0 = this.w(0, 1.42, 0, V());
    this.shot('many', 6);
    this.cab.mood('wow');
    this.cab.leak('#fff1d6', 1);
    this.nightfall(1);
    this.base();
    // up out of the lid, over, and down
    bag.forEach((d, i) => {
      const c = st.caps[i],
        x = (i - (n - 1) / 2) * 0.47;
      c.dress('#fff1d6', '#e0893f');
      c.home = this.w(x, 0, HERO[2], V());
      c.home.y = this.floorAt(x, HERO[2]) + c.r;
      c.visible = false;
      st.beams.list[i].pos.copy(c.home).setY(c.home.y - c.r);
      st.beams.list[i].w = 0.17;
      st.beams.list[i].h = 2.4;
      setBeam(st.beams.list[i], 0);
    });
    for (let i = 0; i < n; i++) {
      const c = st.caps[i];
      this.cab.jolt(0.8, i - (n - 1) / 2);
      this.snd.drop();
      this.kick(0.4, 0.2);
      c.visible = true;
      yield* this.over(0.4, (k) => {
        c.position.copy(p0).lerp(c.home, k);
        c.position.y = lerp(p0.y, c.home.y, k * k) + Math.sin(k * Math.PI) * 0.35;
        c.rotation.set(k * 9, 0, k * 7);
      });
      c.position.copy(c.home);
      c.rotation.set(0, 0, 0);
      this.snd.tap(1);
      this.puff(c.home, 6);
    }
    // the columns go up together, cream, and the change starts
    const back = change(Math.random) * Math.round(T.odds.price),
      cents = back * 25;
    let shown = 0;
    const rise = (k) => {
      for (let i = 0; i < n; i++) st.beams.list[i].k = EASE.back(clamp(k * 1.3 - i * 0.1));
    };
    this.snd.hit(0);
    this.kick(0.9, 0.4);
    yield* this.over(BEAT * 1.2, rise);
    const total =
      BEAT * (1 + (top > 0 ? T.pull.step2 : 0) + (top > 1 ? T.pull.step3 : 0) + (top > 2 ? T.pull.step4 : 0));
    let tt = 0;
    const tick = () => {
      tt += this.dt;
      const v = Math.min(cents, Math.floor((tt / total) * cents));
      if (v > shown) {
        shown = v;
        if (v % 5 === 0) {
          this.snd.count(v / 5);
          this.spit();
        }
      }
      this.letters.cents(shown, 1 + 0.1 * Math.max(0, Math.sin(shown * 1.3)), `${back} back`);
      for (let i = 0; i < n; i++) st.caps[i].position.y = st.caps[i].home.y + 0.03 + 0.02 * Math.sin(tt * 5 + i);
    };
    const gaps = [1, T.pull.step2, T.pull.step3, T.pull.step4, T.pull.dark];
    for (let s = 1; s <= Math.max(1, top); s++) {
      this.snd.roll((BEAT * gaps[s]) / this.speed, s);
      yield* this.over(BEAT * gaps[s], (k) => {
        tick();
        for (let i = 0; i < n; i++) if (steps[i] >= s) st.beams.list[i].w = 0.17 + 0.02 * Math.sin(k * 40) * k;
      });
      if (s > top) break;
      if (s === 4) this.snd.boom();
      else this.snd.hit(s);
      const r = RARITIES[s];
      for (let i = 0; i < n; i++)
        if (steps[i] >= s) {
          setBeam(st.beams.list[i], s);
          st.beams.list[i].w = 0.2 + s * 0.05;
          st.caps[i].dress(r.color, r.deep);
          st.bits.burst(
            10 + s * 3,
            {
              p: st.caps[i].position,
              size: 0.014,
              color: [r.color, '#fff6e0'],
              shape: 'streak',
              g: 0,
              drag: 3,
              life: 0.5,
            },
            2.6,
            0.5,
          );
        }
      this.cab.leak(r.color, 1);
      this.cab.jolt(0.8 + s * 0.2, s % 2 ? 1 : -1);
      this.kick(0.7 + s * 0.3, 0.3 + s * 0.1);
      this.flash(0.1 + s * 0.08, r.color);
    }
    yield* this.wait(BEAT * 1.5);
    this.letters.cents(cents, 1, `${back} back`);
    this.g.coins(back);
    yield* this.over(0.3, (k) => {
      for (let i = 0; i < n; i++) {
        st.beams.list[i].k = 1 - EASE.in(k);
        st.caps[i].position.copy(st.caps[i].home);
      }
    });
    this.letters.cents(0);
  }
  spit() {
    this.w(0, 0.62, 0.2, A);
    this.w(0, 0.9, 1.0, B)
      .sub(this.w(0, 0.62, 0.2, C))
      .multiplyScalar(1.5);
    this.stage.bits.put({
      p: A,
      v: B,
      spread: 1.1,
      size: 0.02,
      color: '#ffc62e',
      shape: 'coin',
      g: 6,
      drag: 0.6,
      life: 1.3,
      floor: this.stage.floor,
      spin: 14,
    });
  }
  // ---------- entrances ----------
  *entrance(d, s) {
    const e = entryOf(d),
      b = this.show,
      beats = (this.repeat ? ENTRANCE2 : ENTRANCE)[s],
      rate = ENTRANCE[s] / beats,
      was = this.speed;
    // fanfares play at their own speed, so the picture does too
    this.speed = T.pull.speed * rate;
    this.big = this.R0 * T.pull.size * (0.85 + 0.15 * (this.sizeOf(d) / 0.066));
    b.visible = true;
    b.aura.on = false;
    b.scale.setScalar(this.big * 0.4);
    b.quaternion.identity();
    this.face(b);
    this.splashTo = null;
    this.dim(0);
    this.hero = this.w(...HERO, V());
    this.hero.y += this.lift; // upper two thirds: the letters have the rest
    if (wrap(e.name).length > 1) this.hero.y += 0.02;
    this.stage.rays.u.uK.value = 0;
    this.stage.rays.hole = 0.2;
    this.hands.clear();
    this.stage.rays.pos.copy(this.hero);
    this.base();
    this.letters.onLetter = (i) => {
      this.snd.letter(i, s);
      this.kick(0.12 + s * 0.05, 0.08 + s * 0.03);
    };
    this.snd.fanfare(s, BEAT / this.speed);
    yield* [this.common, this.uncommon, this.rare, this.epic, this.legendary][s].call(this, d, e, b);
    this.letters.finish();
    b.position.copy(this.hero);
    b.scale.setScalar(this.big);
    this.stage.trail.live = false;
    this.speed = was;
  }
  get R0() {
    return 0.034;
  }
  sizeOf(d) {
    return lerp(T.balls.rLo, T.balls.rHi, statsOf(d).size / 100);
  }
  /** turn its good side to the camera */
  face(b, extra = 0) {
    A.copy(this.R.cam.position).sub(b.position).setY(0).normalize();
    b.quaternion.setFromAxisAngle(UP, Math.atan2(A.x, A.z) + extra - 0.2);
  }
  world(d, theme) {
    if (!T.pull.repaint && theme !== 'uncommon' && theme !== 'common') return;
    const w = WORLDS[theme] || WORLDS.dragon, // a legendary without a world of its own
      s = this.stage;
    s.world.show(...w);
    s.world.back = 0.75;
    s.world.at.copy(this.hero);
    s.rug.position.copy(this.w(0, 0, 0.42, A));
    s.rug.position.y = Math.max(this.stage.floor, this.disp.position.y) + 0.004;
    s.rug.scale.setScalar(1.75);
    this.rugC(w[2], w[4]);
  }
  cover(k) {
    this.stage.world.k = k;
    r1(this.stage.rug, clamp(k - 0.35));
  }
  // a boink off the machine's own nose, and a kazoo
  *common(d, e, b) {
    const from = b.position.clone(),
      nose = this.w(0.0, 0.76, 0.33, V()),
      r = RARITIES[0];
    this.shot('reveal', 7);
    this.world(d, 'common');
    this.stage.world.back = 1.5; // the paint is on the wall behind the machine, which looks on
    this.letters.slam(e.name, r, { gap: 0.045 });
    yield* this.over(BEAT * 0.8, (k) => {
      b.position.copy(from).lerp(nose, k);
      b.position.y += Math.sin(k * Math.PI) * 0.28;
      b.rotation.x -= this.dt * 14;
      b.scale.setScalar(this.big * lerp(0.4, 0.8, k));
    });
    b.squash([0, 0, 1], 0.4);
    this.cab.mood('strain');
    this.cab.jolt(1, 1);
    this.snd.tap(1);
    this.kick(0.4, 0.3);
    this.paper(26, d);
    this.splashTo = 0.6;
    this.stage.world.k = 0.2;
    yield* this.over(BEAT * 0.9, (k) => {
      this.duck(k);
      b.position.copy(nose).lerp(this.hero, EASE.out(k));
      b.position.y += Math.sin(k * Math.PI) * 0.2;
      b.rotation.x += this.dt * 12;
      b.scale.setScalar(this.big * lerp(0.8, 1, k));
    });
    this.face(b);
    b.squash([0, 1, 0], 0.3);
    this.letters.word(r, 0);
    this.cab.mood('happy');
    yield* this.over(BEAT * 1.6, (k) => {
      b.position.copy(this.hero);
      b.position.y += Math.abs(Math.sin(k * TAU)) * 0.05 * (1 - k);
      this.face(b, Math.sin(k * 6) * 0.25);
    });
  }
  paper(n, d) {
    this.stage.bits.burst(
      n,
      {
        p: this.w(0, 0.8, 0.3, A),
        size: 0.017,
        color: [d.col[0], d.col[1], '#ffd56b', '#fff6e0', '#8fe3cf'],
        shape: 'paper',
        g: 1.6,
        drag: 2.4,
        life: 2.2,
        floor: this.stage.floor,
      },
      2.4,
      0.7,
    );
  }
  // spins up out of the cup on a ribbon, and the light behind it goes green
  *uncommon(d, e, b) {
    const from = b.position.clone(),
      r = RARITIES[1],
      t = this.stage.trail;
    this.shot('reveal', 6);
    this.world(d, 'uncommon');
    this.stage.world.back = 1.5;
    t.width = 0.026;
    t.start(b.position, r.color, '#fff6e0', r.deep);
    let n = 0;
    yield* this.over(BEAT * 2, (k) => {
      this.duck(clamp(k * 1.6 - 0.6));
      const q = EASE.io(k),
        a = k * TAU * 2.25,
        rad = Math.sin(k * Math.PI) * 0.24;
      this.disp.getWorldQuaternion(Q);
      A.set(Math.sin(a) * rad, 0, (Math.cos(a) - 1) * rad * 0.7 * Math.sin(k * Math.PI)).applyQuaternion(Q);
      b.position.copy(from).lerp(this.hero, q).add(A);
      b.rotation.y += this.dt * 16;
      b.scale.setScalar(this.big * lerp(0.45, 1, q));
      t.add(b.position, 0.018);
      this.cover(EASE.back(clamp(k * 1.4)) * 0.74);
      const f = Math.floor(k * 8);
      if (f > n) {
        n = f;
        this.stage.bits.put({
          p: b.position,
          size: 0.02,
          color: ['#fff6e0', r.color],
          shape: 'star',
          g: 0.4,
          life: 0.9,
          spread: 0.6,
          face: true,
        });
      }
    });
    t.live = false;
    this.face(b);
    b.squash([0, 1, 0], 0.32);
    this.kick(0.7, 0.35);
    this.flash(0.12, r.color);
    this.cab.mood('happy');
    this.cab.jolt(0.6);
    this.letters.slam(e.name, r, { gap: 0.05 });
    this.paper(20, d);
    yield* this.wait(BEAT * 1);
    this.letters.word(r, 1);
    yield* this.over(BEAT * 2, (k) => {
      this.bob(b, k * 2);
      this.cover(0.74 + 0.03 * Math.sin(k * 9));
    });
  }
  /** the machine leans out of the picture. The light is not for it */
  duck(k) {
    this.cab.side = 1.5 * EASE.in(k);
    if (k >= 1) this.disp.visible = false;
  }
  bob(b, t) {
    b.position.copy(this.hero);
    b.position.y += Math.sin(t * 2.4) * 0.012;
    this.face(b, Math.sin(t * 1.7) * 0.3);
  }
  // gone, straight up. Silence. Then it comes back
  *rare(d, e, b) {
    const r = RARITIES[2],
      from = b.position.clone(),
      sky = this.w(0.9, 3.4, -1.4, V()),
      st = this.stage;
    this.world(d, 'rare');
    this.shot('reveal', 5);
    this.cam.dl.y += 0.2;
    b.scale.setScalar(this.big * 0.5);
    st.trail.width = 0.03;
    st.trail.start(b.position, r.color, '#fff6e0', r.deep);
    yield* this.over(BEAT * 0.55, (k) => {
      b.position.copy(from);
      b.position.y += k * k * 2.6 + k * 0.4;
      st.trail.add(b.position, 0.045);
      this.cover(EASE.out(k) * 0.62);
      this.cab.eye = b.position;
    });
    b.visible = false;
    this.disp.visible = false;
    st.trail.live = false;
    // the sky pulls in towards where it will land
    yield* this.over(BEAT * 1.15, (k) => {
      this.cover(0.62 + 2.2 * EASE.io(k));
      st.world.u.uLines.value = k * 0.9;
      this.cam.df = 50 + k * 9;
      this.cam.shake = Math.max(this.cam.shake, k * k * 0.5);
      if (Math.random() < 0.6) {
        A.copy(sky).lerp(this.hero, Math.random() * 0.5);
        st.bits.put({
          p: A,
          v: B.copy(this.hero).sub(sky).multiplyScalar(1.7),
          size: 0.02,
          color: ['#fff6e0', r.color],
          shape: 'streak',
          g: 0,
          drag: 0,
          life: 0.4,
          spread: 1.2,
        });
      }
    });
    b.visible = true;
    st.trail.width = 0.085;
    st.trail.start(sky, r.color, '#fff6e0', '#fff1d6');
    yield* this.over(BEAT * 0.3, (k) => {
      b.position.copy(sky).lerp(this.hero, k);
      b.rotation.x += this.dt * 30;
      b.scale.setScalar(this.big);
      st.trail.add(b.position, 0.055);
    });
    // it lands on beat two
    b.position.copy(this.hero);
    this.face(b);
    b.squash([0.3, 0.9, 0.2], 0.45);
    st.trail.live = false;
    st.world.u.uLines.value = 1;
    st.world.u.uSunR.value = 0.46;
    this.flash(0.55, '#eaf2ff');
    this.kick(2, 1);
    this.cab.mood('wow');
    this.cab.jolt(1.5, 1);
    this.g.crowd();
    st.bits.burst(
      34,
      {
        p: this.hero,
        size: 0.022,
        color: ['#fff6e0', r.color, '#ffd56b'],
        shape: 'streak',
        g: 0,
        drag: 2.6,
        life: 0.7,
      },
      4.2,
      0.1,
    );
    st.bits.burst(
      16,
      {
        p: this.hero,
        size: 0.022,
        color: ['#fff6e0', '#ffd56b', d.col[0]],
        shape: 'star',
        g: 2.4,
        drag: 2,
        life: 1.7,
        floor: st.floor,
      },
      2.4,
      0.7,
    );
    this.shot('reveal', 9);
    this.letters.slam(e.name, r, { gap: 0.055, from: 2.6 });
    yield* this.over(BEAT * 1.5, (k) => {
      st.world.u.uLines.value = 1 - k;
      st.world.u.uSunR.value = 0.46 + 0.16 * EASE.back(k);
      this.bob(b, k);
    });
    this.letters.word(r, 2);
    b.aura.on = true;
    yield* this.over(BEAT * 3.5, (k) => {
      this.bob(b, 0.7 + k * 1.7);
      if (k > 0.35 && k - this.dt / (BEAT * 3.5) <= 0.35) this.cab.mood('happy');
    });
  }
  // bounces off every side of the screen, a colour for each wall
  *epic(d, e, b) {
    const r = RARITIES[3],
      st = this.stage,
      c = this.R.cam;
    this.world(d, 'epic');
    this.disp.visible = false;
    this.shot('epic', 6);
    st.world.turn = 0.9;
    b.scale.setScalar(this.big * 0.8);
    st.trail.width = 0.05;
    const tints = ['#ffd56b', '#ffa0b4', '#c9a0f0', '#ff9a6a', '#fff1d6'],
      // points on the edge of what you see, at the ball's own distance
      wall = [
        [0.86, 0.5],
        [-0.84, 0.1],
        [0.3, -0.8],
        [-0.55, 0.84],
      ];
    let p = b.position.clone();
    const to = V(),
      tint = st.world.u.uB.value.clone();
    st.trail.start(p, r.color, '#fff6e0', r.deep);
    const beatAt = [0.75, 0.75, 0.75, 0.75];
    for (let i = 0; i < 5; i++) {
      const last = i === 4;
      if (last) to.copy(this.hero);
      else this.onScreen(wall[i][0], wall[i][1], to);
      const len = last ? BEAT * 0.5 : BEAT * beatAt[i],
        p0 = p.clone();
      yield* this.over(len, (k) => {
        if (!last) this.onScreen(wall[i][0], wall[i][1], to);
        b.position.copy(p0).lerp(to, last ? EASE.io(k) : k);
        if (last) b.position.y += Math.sin(k * Math.PI) * 0.12;
        b.rotation.x += this.dt * 18;
        b.rotation.z += this.dt * 11;
        st.trail.add(b.position, 0.028);
        this.cover(lerp(i ? 0.95 + i * 0.45 : 0, 1.4 + i * 0.45, EASE.out(Math.min(1, k * 1.6)))); // every wall it hits makes the burst bigger
        st.world.u.uB.value.lerp(tint, 1 - Math.exp(-14 * this.dt));
        this.cab.eye = b.position;
      });
      if (last) break;
      p = to.clone();
      A.copy(c.position).sub(p).normalize();
      b.squash(
        [p.x - this.hero.x, p.y - this.hero.y, p.z - this.hero.z].map((q) => q / (p.distanceTo(this.hero) || 1)),
        0.42,
      );
      tint.setRGB(...rgb(tints[i])); // a change of colour, not a flash
      setTrail(st.trail, tints[(i + 1) % 5]);
      this.kick(0.8, 0.5);
      this.cam.roll += (i % 2 ? 1 : -1) * 0.07;
      this.cab.jolt(0.8, i % 2 ? 1 : -1);
      st.bits.burst(
        12,
        { p, size: 0.022, color: [tints[i], '#fff6e0'], shape: 'star', g: 1.6, drag: 2, life: 1 },
        2,
        0.2,
      );
    }
    b.position.copy(this.hero);
    this.face(b);
    b.squash([0, 1, 0], 0.4);
    st.trail.live = false;
    setRGB(st.world.u.uB, WORLDS.epic[2]);
    st.world.u.uSunR.value = 0.5;
    this.flash(0.4, '#ffe3f0');
    this.kick(1.5, 0.8);
    this.cab.mood('star');
    this.g.crowd();
    this.shot('reveal', 8);
    this.letters.slam(e.name, r, { gap: 0.07, from: 2.8 });
    yield* this.over(BEAT * 3.4, (k) => {
      this.bob(b, k * 1.8);
      st.world.u.uSunR.value =
        0.5 + 0.12 * EASE.back(clamp(k * 3)) + 0.02 * Math.abs(Math.sin((k * 3.4 * Math.PI) / 1));
      st.world.u.uLines.value = Math.max(0, 1 - k * 2.2);
    });
    // and the last chord
    this.letters.word(r, 3);
    b.aura.on = true;
    b.squash([0, 1, 0], 0.3);
    this.flash(0.25, '#fff1d6');
    this.kick(1.2, 0.6);
    st.bits.burst(
      46,
      {
        p: this.hero,
        size: 0.022,
        color: ['#ffd56b', '#fff6e0', '#8fe3cf', r.color],
        shape: 'star',
        g: 1.2,
        drag: 2.2,
        life: 2.2,
        floor: st.floor,
      },
      3.4,
      0.5,
    );
    st.world.turn = 0.35;
    this.cab.mood('happy');
    yield* this.over(BEAT * 3, (k) => {
      this.bob(b, 1.8 + k * 1.6);
      st.world.u.uSunR.value = 0.62 + 0.09 * (1 - k);
    });
  }
  onScreen(x, y, o) {
    const c = this.R.cam,
      D = 0.98;
    c.getWorldDirection(A);
    const h = Math.tan((this.cam.fov * Math.PI) / 360) * D;
    B.set(1, 0, 0).applyQuaternion(c.quaternion);
    C.set(0, 1, 0).applyQuaternion(c.quaternion);
    return o
      .copy(c.position)
      .addScaledVector(A, D)
      .addScaledVector(B, x * h * this.R.asp)
      .addScaledVector(C, y * h);
  }
  // the world is not enough. Its whole inside comes out
  *legendary(d, e, b) {
    const r = RARITIES[4],
      st = this.stage,
      from = b.position.clone(),
      tw = (this.twin ||= new BallMesh(this.R)),
      w = WORLDS[e.id] || WORLDS.dragon;
    tw.dress({ ...d, scuffs: [] });
    tw.aura.on = false;
    tw.castShadow = false;
    tw.material.depthTest = false;
    tw.renderOrder = 55;
    tw.visible = false;
    this.R.scene.add(tw);
    this.world(d, e.id);
    this.cab.mood('star');
    this.shot('break', 18);
    this.disp.visible = false;
    this.flash(1, '#fff6df');
    this.kick(2.4, 1.3);
    this.g.crowd();
    b.scale.setScalar(this.big * 0.5);
    st.trail.width = 0.045;
    st.bits.burst(
      44,
      { p: from, size: 0.03, color: ['#ffd56b', '#fff6e0', r.deep], shape: 'streak', g: 0, drag: 2.2, life: 0.8 },
      4.6,
      0.35,
    );
    st.bits.burst(
      18,
      { p: from, size: 0.034, color: ['#ffd56b', '#fff6e0', d.col[0]], shape: 'star', g: 1, drag: 1.6, life: 1.6 },
      2.6,
      0.7,
    );
    const rise = V(),
      hi = V(),
      face = this.w(0, 0.24, 1.0, V()),
      low = this.w(0, 0.2, -3.2, V()),
      high = this.w(0, 1.75, -3.2, V());
    face.y += this.lift;
    let wide = 0,
      left = 0,
      shown = 0,
      cheered = 0,
      ended = 0,
      f0 = 0;
    // sixteen beats in one go, so the camera never stops moving
    yield* this.over(
      BEAT * 15,
      (k) => {
        const t = k * 15; // in beats
        // the paint is over everything before you can blink: this is not like the others
        this.cover(3.8 * EASE.out(clamp(t / 0.4)));
        // it breaks out right in front of you. Only then does the picture open up, and there is a world in it
        if (t > 1.6 && !wide) {
          wide = 1;
          this.shot('giant', 3.6);
          this.disp.visible = true;
          st.trail.start(b.position, r.color, '#fff6e0', r.deep);
        }
        st.world.u.uLines.value = Math.max(0, 1 - t / 2.4);
        // the ball climbs in a wide spiral, and arrives on four
        const u = EASE.io(clamp((t - 1.6) / 2.4)),
          a = u * TAU * 1.5,
          q = Math.sin(u * Math.PI) * 0.42;
        this.disp.getWorldQuaternion(Q);
        rise.set(Math.sin(a) * q, 0, (Math.cos(a) - 1) * q * 0.4).applyQuaternion(Q);
        // high in the wide picture, then down to where you can nearly touch it
        const down = EASE.io(clamp((t - 8.3) / 2)); // after the camera, or it would sink behind its own name
        hi.copy(this.hero);
        hi.y += 0.5 * (1 - down);
        b.position
          .copy(from)
          .lerp(face, EASE.out(clamp(t / 0.35)))
          .lerp(hi, u)
          .add(rise);
        if (t < 4) {
          if (wide) {
            st.trail.add(b.position, 0.024);
            b.rotation.y += this.dt * 9;
          } else this.face(b, 1.2 * (1 - EASE.out(clamp(t / 0.9))));
          // jumps at you, wobbles, then is only one part of a very big picture
          const jump = lerp(0.4, 1.6, EASE.back(clamp(t / 0.6))) + 0.12 * Math.sin(t * 9) * Math.exp(-t * 2);
          b.scale.setScalar(this.big * lerp(jump, 2.5, u));
        } else {
          st.trail.live = false;
          this.bob(b, (t - 4) * 0.42);
          b.position.y += hi.y - this.hero.y;
          const beat = 1 - (t % 1);
          b.scale.setScalar(this.big * (lerp(2.5, 1.06, down) + 0.05 * beat * beat));
        }
        // the machine cannot take it, and leaves
        if (t > 2.3 && !left) {
          left = 1;
          this.cab.jolt(-1.4);
          this.snd.drop();
        }
        this.cab.up = 4.2 * EASE.in(clamp((t - 2.7) / 1.1));
        if (wide) this.disp.visible = t < 3.85;
        // behind it all, as big as a house, itself: a dark shape in the paint, so the bright one in front stands out
        const g = EASE.back(clamp((t - 1.8) / 2.4));
        tw.visible = t > 1.8 && st.world.mesh.visible;
        // it has made its point by eight: up and away, and the light turns to the one that is yours
        const go = EASE.io(clamp((t - 7.4) / 1.8));
        tw.position.copy(low).lerp(high, g);
        tw.position.y += go * go * 6;
        if (go >= 1) tw.visible = false;
        tw.scale.setScalar(Math.max(0.01, 2.7 * g));
        tw.flash(w[4], 0.92);
        this.face(tw, Math.sin(t * 0.25) * 0.35);
        if (wide) st.world.at.lerp(P0.copy(low).lerp(high, g), 1 - Math.exp(-6 * this.dt)).lerp(b.position, go);
        else st.world.at.copy(b.position);
        st.world.u.uSunR.value =
          go > 0.4
            ? 0.6 * EASE.back(clamp((t - 8.4) / 0.9))
            : 0.72 * EASE.back(clamp(t / 0.7)) * (1 - EASE.io(clamp((t - 1.6) / 0.8)));
        // letters from four, the last chord at twelve
        if (t >= 4 && !shown) {
          shown = 1;
          this.face(b);
          this.letters.slam(e.name, r, { gap: (BEAT * 3.6) / Math.max(8, e.name.length), from: 3 });
          this.kick(1.6, 0.9);
          this.flash(0.35, '#fff6df');
          b.aura.on = true;
          st.bits.burst(
            40,
            {
              p: this.hero,
              size: 0.024,
              color: ['#ffd56b', '#fff6e0', d.col[0], d.col[1]],
              shape: 'star',
              g: 0.9,
              drag: 1.8,
              life: 2.6,
            },
            3.2,
            0.3,
          );
        }
        if (t >= 8 && !cheered) {
          cheered = 1;
          this.g.crowd();
          this.letters.word(r, 4);
          this.kick(1.2, 0.6);
          this.cab.jolt(1.2, 1);
          this.cam.k = 1.6;
          this.shot('reveal', 1.5);
        }
        if (t >= 12 && !ended) {
          ended = 1;
          this.kick(2, 1);
          this.flash(0.45, '#fff6df');
          this.g.crowd();
          this.cab.jolt(1.6, -1);
          for (const x of [-0.8, 0.8])
            st.bits.burst(
              44,
              {
                p: this.w(x, 0.1, 0.5, V()),
                size: 0.024,
                color: ['#ffd56b', '#fff6e0', '#ff7a59', '#8fe3cf', d.col[0]],
                shape: 'petal',
                g: 1.5,
                drag: 1.3,
                life: 3.2,
                floor: st.floor,
              },
              3.6,
              1.1,
            );
        }
        // a steady rain of small things while the tune plays
        const n = Math.floor(t * 6);
        if (n > f0 && t > 2 && t < 14) {
          f0 = n;
          this.w((Math.random() - 0.5) * 3, 2.1, 0.2 + Math.random() * 0.8, A);
          st.bits.put({
            p: A,
            size: 0.02,
            color: ['#ffd56b', '#fff6e0', w[2]],
            shape: 'petal',
            g: 0.5,
            drag: 1.4,
            life: 3,
            spread: 0.4,
            floor: st.floor,
          });
        }
      },
      [1.6 / 15, 4 / 15, 8 / 15, 12 / 15],
    );
  }
  // ---------- the quiet part ----------
  *calm(d, s) {
    const g = this.g,
      b = this.show,
      st = this.stage;
    this.phase = 'calm';
    this.phaseT = 0;
    g.newB = d;
    g.mode = 'meet';
    this.letters.leave();
    this.snd.box(true, s);
    this.shot('calm', 3);
    this.dim(0);
    this.cab.mood('happy');
    this.cab.leak(RARITIES[s].color, 0.25);
    this.cab.eye = b.position;
    st.rays.u.uK.value = 0;
    st.world.turn = 0.08;
    st.world.u.uLines.value = 0;
    b.aura.on = true;
    b.visible = true;
    this.cast('');
    this.done = false;
    this.vx = 0.5;
    this.vy = 0;
    this.touched = false;
    const k0 = st.world.k,
      sun = st.world.u.uSunR.value,
      from = b.position.clone(),
      size = b.scale.x;
    let opened = 0,
      t = 0;
    const L = (this.love = { n: 0, t: 0, end: MASH, last: 0, pop: 0, over: false });
    while (!this.done) {
      const dt = this.dt;
      t += dt;
      const k = EASE.io(clamp(t / 0.9));
      // it comes to you
      this.calmAt(A);
      A.y += Math.sin(t * 1.5) * 0.006;
      b.position.copy(from).lerp(A, k);
      L.t = t;
      L.pop = Math.max(0, L.pop - dt * 6);
      b.scale.setScalar(lerp(size, this.big * CALM, k) * (1 + 0.13 * L.pop + 0.1 * Math.min(1, L.n / ADORE)));
      this.splashTo = null;
      this.cover(lerp(k0, s && s < 4 ? 4.2 : 3.6, EASE.io(clamp(t / 1.4))));
      if (t > 0.9) this.disp.visible = false;
      st.world.at.copy(b.position);
      st.world.u.uSunR.value = lerp(sun, 0.62, k);
      if (this.twin?.visible) {
        this.twin.scale.setScalar(2 * (1 - k) + 0.01);
        if (k === 1) this.twin.visible = false;
      }
      // it turns by itself until you touch it
      if (!this.touched) {
        this.face(b, 0.25 + Math.sin(t * 0.9) * 0.5);
        this.vx = 0;
      } else {
        this.vx *= Math.exp(-2.2 * dt);
        this.vy *= Math.exp(-2.2 * dt);
      }
      Q.setFromAxisAngle(UP, this.vx * dt);
      b.quaternion.premultiply(Q);
      B.set(1, 0, 0).applyQuaternion(this.R.cam.quaternion);
      Q.setFromAxisAngle(B, this.vy * dt);
      b.quaternion.premultiply(Q);
      if (!opened && t > 0.45)
        this.letters.ask(
          g.ui.ink(keyed('<kbd>Space</kbd> Mash if you like it')),
          L.n ? feeling(Math.min(1, L.n / ADORE)) : '',
        );
      /* never in the middle of a burst of taps, or they would end up in its name */
      if (!opened && t > L.end && t - L.last > 0.5) {
        opened = 1;
        L.over = true;
        this.letters.ask('');
        this.tag(d, s);
      }
      if (Math.random() < dt * (0.4 + s * 0.5)) {
        A.copy(b.position);
        A.y += this.big * CALM;
        st.bits.put({
          p: A,
          v: B.set(0, 0.09, 0),
          size: 0.008,
          color: [RARITIES[s].color, '#fff6e0'],
          shape: s > 1 ? 'star' : 'ring',
          g: 0,
          drag: 0.6,
          life: 1.8,
          spread: 0.14,
          face: true,
        });
      }
      yield;
    }
    this.snd.box(false);
    // it hops into your bag
    const at = b.position.clone();
    yield* this.part(
      this.over(0.5, (k) => {
        b.position.copy(at);
        b.position.y += Math.sin(k * Math.PI * 0.9) * 0.12 - k * k * 0.5;
        b.scale.setScalar(this.big * CALM * (1 - k * 0.5));
        this.cover(3 * (1 - EASE.in(k)));
        if (!this.left) st.night.k = 0;
      }),
    );
    b.visible = false;
    if (this.left) {
      g.mode = 'crank';
      this.back();
      this.cover(0);
      this.nightfall(1);
      this.rugC('#5b3a92', '#2f2769');
      this.base();
      this.stage.caps[bagIndex(this)].visible = false;
    }
  }
  /** beside the card, close enough to touch */
  calmAt(o) {
    const c = this.R.cam,
      D = 0.62,
      h = Math.tan((this.cam.fov * Math.PI) / 360) * D;
    c.getWorldDirection(o);
    B.set(1, 0, 0).applyQuaternion(c.quaternion);
    C.set(0, 1, 0).applyQuaternion(c.quaternion);
    // on a phone held upright the card is under it, not beside it
    const tall = this.R.asp < 0.751,
      x = tall ? 0 : innerWidth < 900 ? -0.5 : -0.4;
    return o
      .multiplyScalar(D)
      .add(c.position)
      .addScaledVector(B, x * h * this.R.asp)
      .addScaledVector(C, (tall ? 0.46 : 0.02) * h);
  }
  tag(d, s) {
    const g = this.g,
      e = entryOf(d),
      r = RARITIES[s],
      st = statsOf(d),
      a = abilityOf(d),
      // a few names to tap, for whoever has no keyboard. They only fill the box: the player always names a ball
      used = g.save.balls.map((q) => q.name),
      own = d.called, // a child has a name already, if you like it
      free = [...new Set([...NAMES, ...(e.names || [])])]
        .filter((n) => !used.includes(n))
        .sort(() => Math.random() - 0.5),
      // first what this very ball was once called, then Michelangelo for somebody's first ball
      rank = (n) => (e.names?.includes(n) ? 2 : !used.length && n === 'Michelangelo' ? 1 : 0),
      some = free.sort((p, q) => rank(q) - rank(p));
    const trick = a.id !== 'none' ? TRICKS[a.id] : null,
      learns = TRICKS[a.later],
      dark = s === 0 || s === 1 || s === 4,
      bar = ['#e0893f', '#1f9c8a', '#3f5be0', '#d6336f', '#e8431f'][s];
    const el = g.openSheet(
      `<div style="--c:${s ? r.color : '#ecd9b8'};--t:${dark ? '#1e1b45' : '#fff'};--b:${bar};--g:${s === 0 ? '#ffd56b' : r.color}"><span class="rar">${s ? STAR.repeat(s) : ''}${r.name}</span><h2>${esc(e.name)}</h2>${d.parent ? `<p>The child of ${esc(d.parent.name)}</p>` : ''}<div class="stats">${STATS.map(([k, n, soft], i) => `<span>${n}</span><i class="${soft ? 'soft' : ''}" role="img" aria-label="${n} ${Math.round(st[k])} out of 100"><b style="width:${Math.max(4, st[k])}%;animation-delay:${0.25 + i * 0.07}s"></b></i>`).join('')}</div>${trick ? `<div class="trick"><b>${trick[0]}</b><span>${trick[1]}</span></div>` : learns ? `<div class="trick later"><b>${learns[0]}</b><span>When its dream comes true</span></div>` : ''}<form><label for="nm">Name</label><input id="nm" maxlength="22" autocomplete="off" ${matchMedia('(pointer: coarse)').matches ? '' : 'autofocus '}placeholder="Name it"><div class="chips">${[
        ...(own ? [own] : []),
        ...(some.length < 4 ? NAMES : some),
      ]
        .slice(0, 4)
        .map((n) => `<button type="button" data-n="${esc(n)}">${esc(n)}</button>`)
        .join('')}</div><button class="hot" aria-disabled="true">Keep</button></form></div>`,
      {},
      'gift',
    );
    const inp = el.querySelector('input'),
      ready = () => {
        el.querySelector('.hot').setAttribute('aria-disabled', !inp.value.trim());
        inp.classList.remove('shake');
      };
    inp.oninput = ready;
    if (own) (inp.value = own), ready();
    for (const b of el.querySelectorAll('[data-n]'))
      b.onclick = (ev) => {
        inp.value = b.dataset.n;
        ready();
        if (ev.pointerType === 'mouse') inp.focus(); // not on a phone: its keyboard would cover the card
      };
    // hold it, turn it
    let px = null,
      py = 0;
    el.onpointerdown = (ev) => {
      if (ev.target !== el) return;
      px = ev.clientX;
      py = ev.clientY;
      this.touched = true;
      el.setPointerCapture(ev.pointerId);
      ev.preventDefault();
    };
    el.onpointermove = (ev) => {
      if (px === null) return;
      this.vx = lerp(this.vx, (ev.clientX - px) * 0.9, 0.5);
      this.vy = lerp(this.vy, (ev.clientY - py) * 0.9, 0.5);
      px = ev.clientX;
      py = ev.clientY;
    };
    el.onpointerup = el.onpointercancel = () => (px = null);
    el.querySelector('form').onsubmit = (ev) => {
      ev.preventDefault();
      const n = inp.value.trim();
      if (!n) {
        inp.classList.remove('shake');
        void inp.offsetWidth; // so that it shakes again
        inp.classList.add('shake');
        return inp.focus();
      }
      el.onpointerdown = el.onpointermove = el.onpointerup = el.onpointercancel = null;
      this.keep(d, n);
    };
  }
  /** it has a name now, so it is yours */
  keep(d, n) {
    const g = this.g,
      S = g.save;
    if (!n || S.balls.includes(d)) return;
    d.name = n;
    delete d.fresh;
    delete d.called;
    d.born = g.placeId;
    const like = Math.min(1, (this.love?.n || 0) / ADORE);
    storyOf(d).like = like;
    grow(d, { known: 4 * like });
    d.thumb = g.thumb(d);
    S.balls.push(d);
    S.pending = (S.pending || []).filter((q) => q !== d);
    if (!S.pending.length) delete S.pending;
    g.you.equip(d);
    g.persist();
    g.closeSheet();
    if (like > 0.05) g.you.a.emote(like > 0.6 ? 'big' : like > 0.25 ? 'pump' : 'clap', 0.9 + like * 2.2);
    if (like > 0.8) setTimeout(() => g.ui.stamp(n, 'Love at first sight', 'good', 2), 900);
    this.done = true;
  }
  // ---------- the picture ----------
  frame(dt) {
    inkFor(this.R);
    const cam = this.R.cam,
      c = this.cam;
    if (!this.on) {
      if (this.nap > 0 && (this.nap -= dt) <= 0) this.cab.mood('sleepy');
      else if (!(this.nap > 0)) {
        // it wakes up when somebody comes near
        const n = this.g.mode === 'play' && this.g.nearDisp();
        if (n !== this.nearWas) this.cab.mood((this.nearWas = n) ? 'awake' : 'sleepy');
      }
      this.cab.frame(dt, cam);
      return;
    }
    const e = 1 - Math.exp(-c.k * dt);
    c.p.lerp(c.dp, e);
    c.l.lerp(c.dl, e);
    c.fov += (c.df - c.fov) * e;
    c.fish += (c.ds - c.fish) * e;
    c.roll += (c.dr - c.roll) * (1 - Math.exp(-7 * dt));
    c.kick *= Math.exp(-9 * dt);
    c.shake = Math.max(0, c.shake - dt * 2.6);
    this.time = (this.time || 0) + dt;
    const s = c.shake * c.shake * 0.05 * T.pull.shake,
      t = this.time;
    cam.position.copy(c.p);
    cam.position.x += Math.sin(t * 61) * s + Math.sin(t * 0.8) * 0.004;
    cam.position.y += Math.sin(t * 73 + 1) * s + Math.sin(t * 1.1) * 0.004;
    cam.lookAt(c.l);
    cam.rotateZ(c.roll + Math.sin(t * 53) * s * 0.6);
    this.R.setLens(clamp(c.fov - c.kick, 20, 95), Math.max(0.02, c.fish + c.kick * 0.02));
    cam.updateMatrixWorld();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    // flashes and the dark share one veil
    this.fl = Math.max(0, (this.fl || 0) - dt * 6);
    this.dimK = damp(this.dimK, this.dimTo, 9, dt);
    // a splash runs out fast, wobbles, and dries back to nothing when told to
    if (this.splashTo !== null) {
      this.stage.world.k = damp(this.stage.world.k, this.splashTo, this.splashTo ? 13 : 6, dt);
      if (!this.splashTo && this.stage.world.k < 0.03) {
        this.splashTo = null;
        this.stage.world.k = 0;
      }
    }
    const u = this.R.u;
    if (this.fl > 0.01) u.uFade.value = this.fl;
    else {
      u.uFadeC.value.setRGB(0.07, 0.05, 0.17);
      u.uFade.value = this.dimK;
    }
    if (this.who !== undefined) this.cast(this.who);
    // how big a splash has to be before it reaches the corners: the night has a smooth edge, the worlds have dents
    this.street(
      this.stage.night.k < Math.min(3.9, (Math.hypot(cam.aspect, 1) + 0.3) / 0.83) && this.stage.world.k < 3.5,
    );
    this.cab.frame(dt, cam);
    this.stage.frame(dt, cam);
    this.hands.frame(dt, cam);
    this.letters.frame(dt * (this.phase === 'show' ? this.speed : 1));
  }
}
const ray = (s) => (s ? [RARITIES[s].color, RARITIES[s].deep] : ['#ffe3a6', '#ffb84d']); // plain cream would look like dust
const CALM = 0.61; // a ball in your hands is smaller than a ball in the lights
const bagIndex = (p) => p.bag.length - 1 - p.left;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const r1 = (rug, k) => (rug.material.uniforms.uK.value = k);
const setRGB = (u, h) => u.value.setRGB(...rgb(h));
const setBeam = (b, s) => {
  setRGB(b.u.uC, RARITIES[s].color);
  setRGB(b.u.uC2, RARITIES[s].deep);
};
const setTrail = (t, c) => setRGB(t.u.uC, c);
