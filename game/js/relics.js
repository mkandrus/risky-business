// Where a relationship ends well: a ball whose dream came true rises, lives on a cushion in the courtyard of the Sistine Chapel, and leaves
// you a token for the ball machine. Relics can be played with there. They can't leave, and if you lose one it goes home by itself.
// Mixed into Game.prototype by game.js, so `this` is the game.
import { THREE } from './render.js';
import { BallMesh, traitOf } from './ball.js';
import { esc, level } from './ui.js';
import { isRelic, inBag } from './story.js';
import { storyOf } from './bond.js';
import { tokenOf } from './junior.js';
import { dreamOf } from './secrets.js';
import { story } from './goodbyes.js';
import * as Snd from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0),
  GOLD = '#ffd23f';
/* the shelf: against the wall of the courtyard, by the guards' table. Two steps of cushions, newest first */
const AT = { x: 4.62, z0: 23.05, step: 0.31, n: 9, low: 0.56, high: 0.86 };
const slot = (i) => {
  const up = i >= AT.n;
  return V(AT.x + (up ? 0.17 : -0.12), up ? AT.high : AT.low, AT.z0 + (i % AT.n) * AT.step);
};
/** a deed is done and you are close: it could go up now. A dream that costs you the ball needs no asking */
export const canAscend = (d) => d.state === 'pocket' && !!d.dreamed && !dreamOf(d)?.cost && level(d.bond) >= 3;

export const Relics = {
  // ---------- going up ----------
  ascend(d) {
    const k = this.you;
    if (!canAscend(d) || this.rising) return;
    if (k.data !== d) k.equip(d);
    this.rising = { t: 0, d, p: null, ring: 0 };
    Snd.sfx.pure();
  },
  riseStep(dt) {
    const R = this.rising,
      k = this.you;
    if (!R || this.ui.open) return;
    if (!R.p) {
      R.p = k.ball.position.clone();
      k.st = 'none';
      k.sim = null;
      k.a.hold = 0;
      k.a.mood = 'wow';
      this.ui.hint('');
    }
    R.t += dt;
    const u = Math.min(1, R.t / 5),
      y = R.p.y + 0.35 * Math.min(1, R.t) + 7 * u * u * u,
      a = R.t * 2.2,
      w = 0.16 * Math.sin(u * Math.PI);
    k.ball.visible = true;
    k.ball.position.set(R.p.x + Math.sin(a) * w, y, R.p.z + Math.cos(a) * w);
    k.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(UP, dt * 2.5));
    k.a.look = k.ball.position;
    if ((R.ring -= dt) < 0) {
      R.ring = 0.38;
      this.fx.ring(k.ball.position, UP, 0.45 + u, GOLD, 0.9);
      this.fx.spray(k.ball.position, UP, 8, 1.1, [GOLD, '#ffffff', R.d.col[0]], 0.014, 1, 1.1);
      if (R.t > 1 && !R.rung) (R.rung = 1), Snd.bounce('bell', 5, 0.033, 6, 0);
    }
    if (u < 1) return;
    this.rising = null;
    k.a.mood = null;
    k.ball.visible = false;
    k.data = null;
    const d = R.d;
    this.markPlace('up', d);
    d.state = 'relic';
    d.left = Date.now();
    d.lostAt = this.place.name;
    if (this.save.fav === d.id) this.save.fav = null;
    this.giveToken(d);
    this.persist();
    Snd.sfx.land(14);
    const s = storyOf(d);
    this.nextBall();
    this.openSheet(
      `<div><h2>${esc(d.name)} ascended</h2><div class="row">${d.thumb ? `<img src="${d.thumb}" width="150" height="150" alt="${esc(d.name)}">` : ''}</div><p>It wanted ${esc(dreamOf(d)?.t || 'one thing')}, and you two did that. You could have held on to it after, safe in your pocket. You opened your hand.</p><p>${esc(story({ ...d, dreamed: false }, { how: 'relic', place: d.lostAt, heard: this.heard() }))}</p><p>It is on a cushion in the courtyard of the Sistine Chapel now, and you can visit. What's in your hand now is a golden token, still warm. It fits the ball machine.</p><div class="row"><button class="hot" data-a="on" autofocus>Look up a little longer</button></div></div>`,
      { on: null },
    );
  },
  /** hands are empty: the next ball, or a coin for one */
  nextBall() {
    const n = inBag(this.save)[0];
    if (n) {
      this.you.equip(n);
      this.you.a.hold = 1;
    } else if (this.save.coins < 1 && !this.save.tokens?.length) this.coins(1);
    this.persist();
  },
  giveToken(d) {
    (this.save.tokens ||= []).push(tokenOf(d));
  },
  /** coin or token? */
  tokenSheet() {
    const T = this.save.tokens;
    const e = this.openSheet(
      `<div><h2>A golden token</h2><p>Put it in, and the machine gives you a child of the ball that left it. Not a copy: its own colors, its own bounce, and it has never met you.</p><div class="row">${T.map((t, i) => `<button class="${i ? '' : 'hot'}" data-tk="${i}">${esc(t.name)}'s token</button>`).join('')}<button data-coin ${this.save.coins < 1 ? 'disabled' : ''}>Use a coin</button></div><button class="txt" data-a="close">Not now</button></div>`,
    );
    e.querySelectorAll('[data-tk]').forEach(
      (b) =>
        (b.onclick = () => {
          this.closeSheet();
          this.buy(T[+b.dataset.tk]);
        }),
    );
    e.querySelector('[data-coin]').onclick = () => {
      this.closeSheet();
      this.buy('coin');
    };
  },
  // ---------- the shelf in Rome ----------
  relicSet() {
    this.relics = [];
    if (!this.sneak) return;
    const all = this.save.balls
      .filter(isRelic)
      .sort((a, b) => (b.left || 0) - (a.left || 0))
      .slice(0, AT.n * 2);
    if (!all.length) return;
    const G = this.world.g,
      long = (AT.n * AT.step) / 2,
      z = AT.z0 + long - AT.step / 2,
      stone = new THREE.MeshStandardMaterial({ color: '#a99a80', roughness: 0.7 }),
      gilt = new THREE.MeshStandardMaterial({ color: '#d9a93a', roughness: 0.3, metalness: 0.9 }),
      velvet = new THREE.MeshStandardMaterial({ color: '#8c1c2b', roughness: 0.95 });
    this.phys.surf.relics ||= { label: 'the relics', mat: 'marble', call: false, risk: 1 };
    const box = (m, c, h, solid = true) => {
      const q = new THREE.Mesh(new THREE.BoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2), m);
      q.position.set(...c);
      q.castShadow = q.receiveShadow = true;
      G.add(q);
      if (solid) this.phys.add({ t: 'box', s: 'relics', c, h });
    };
    box(stone, [AT.x, 0.26, z], [0.3, 0.26, long + 0.06]);
    box(stone, [AT.x + 0.17, 0.67, z], [0.13, 0.15, long + 0.06]);
    box(gilt, [AT.x - 0.305, 0.49, z], [0.006, 0.014, long + 0.05]);
    box(gilt, [AT.x + 0.035, 0.79, z], [0.006, 0.014, long + 0.05]);
    const rows = all.length > AT.n ? 2 : 1;
    for (let i = 0; i < AT.n * rows; i++) {
      const p = slot(i);
      box(velvet, [p.x, p.y - 0.02, p.z], [0.085, 0.02, 0.085]);
    }
    const L = new THREE.PointLight(0xffd9a0, 1.1, 3.2, 2);
    L.position.set(AT.x - 0.5, 1.35, z);
    G.add(L);
    this.relics = all.map((d, i) => {
      const r = traitOf(d).r,
        p = slot(i).add(V(0, r, 0)),
        ball = new BallMesh(this.R, d),
        halo = new THREE.Mesh(
          new THREE.TorusGeometry(r * 1.15, 0.0035, 8, 40),
          new THREE.MeshBasicMaterial({ color: GOLD }),
        ),
        id = 'relic.' + d.id;
      ball.position.copy(p);
      halo.position.copy(p).add(V(0, r * 1.9, 0));
      halo.rotation.x = Math.PI / 2 - 0.22;
      G.add(ball, halo);
      this.phys.surf[id] = { label: d.name, mat: 'body', call: false, risk: 0 };
      const q = { d, p, ball, halo };
      /* off the shelf it is somewhere else, so nothing may bounce off the empty cushion */
      this.phys.addMover({
        id,
        crew: true,
        pose: () => ({ x: p.x, y: this.you.data === d ? -50 : p.y, z: p.z, yaw: 0, vx: 0, vy: 0, vz: 0 }),
        col: [{ t: 'ball', s: id, c: [0, 0, 0], r }],
      });
      return q;
    });
  },
  relicStep(dt) {
    if (!this.sneak) return;
    if (!this.relics) this.relicSet();
    const p = this.you.a.pos;
    let best = null,
      bd = 1.25;
    for (const q of this.relics) {
      q.ball.visible = this.you.data !== q.d;
      q.halo.rotation.z += dt * 0.6;
      if (q.ball.visible) q.ball.frame(dt, this.R.cam, this.R.H);
      const D = Math.hypot(p.x - q.p.x, (p.z - q.p.z) * 1.6);
      if (D < bd) (bd = D), (best = q);
    }
    /* a child that came to see its parent */
    const me = this.you.data,
      up = me?.parent && this.relics.find((q) => q.d.id === me.parent.id);
    if (up && Math.hypot(p.x - up.p.x, p.z - up.p.z) < 1.6) {
      if ((this.meetT1 = (this.meetT1 || 0) + dt) > 2 && !up.met) {
        up.met = 1;
        this.ui.say(up.d.name, `So it's you. You bounce the way I did.`, 5);
        this.quiet(me, 'parent', `You brought ${me.name} to meet ${up.d.name}.`);
        this.wishEvent(me, { type: 'near', what: 'parent', id: up.d.id, place: this.place.name });
      }
    } else this.meetT1 = 0;
    this.relicNear = this.you.st === 'hand' || !this.you.data ? best : null;
  },
  /** E by the shelf: take one, or put it back. True if the key was for this */
  relicUse() {
    const q = this.relicNear,
      k = this.you;
    if (!this.sneak || this.sneak.done || !q || k.join || k.pend || this.charge >= 0 || this.editing) return false;
    if (k.data === q.d) {
      k.data = null;
      k.st = 'none';
      k.ball.visible = false;
      k.a.hold = 0;
      this.nextBall();
      Snd.sfx.tick();
      return true;
    }
    k.equip(q.d);
    k.a.hold = 1;
    Snd.sfx.catch();
    this.fx.burst(q.p, 0.5, GOLD, 0.3);
    this.ui.stamp(q.d.name, 'It still fits your hand', 'good', 2.2);
    return true;
  },
  /** a relic can't be lost. True if this was one */
  relicHome(k) {
    const d = k.data;
    if (!k.human || !d || !isRelic(d)) return false;
    k.data = null;
    k.st = 'none';
    k.sim = null;
    k.ball.visible = false;
    this.ui.chase('');
    const q = this.relics?.find((r) => r.d === d);
    if (q) {
      this.fx.ring(q.p, UP, 0.7, GOLD, 1);
      this.fx.spray(q.p, UP, 30, 1.6, [GOLD, '#ffffff'], 0.016, 1, 1.4);
    }
    Snd.sfx.pure();
    this.ui.stamp('A holy return', `${d.name} is back on its cushion. The guard was asleep`, 'good', 3);
    this.nextBall();
    return true;
  },
};
