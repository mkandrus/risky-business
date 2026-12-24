// Rome. You can throw, but not where a guard can see it. Somebody promised a ball it could live here.
import { THREE } from './render.js';
import { Actor } from './people.js';
import * as Snd from './audio.js';
import { esc } from './ui.js';
import { clamp, damp, smooth, angleDiff, pick } from './util.js';
import { isRelic } from './story.js';
import { dreamOf } from './secrets.js';
const SEEN = [
  'He saw that. It does not count if they see it.',
  'Lovely. Also, he watched the whole thing. Again, but sneaky.',
  'Wait until he turns round. Then it counts.',
];
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const PATHS = [
  [
    [-3.1, 9],
    [3.1, 9],
    [3.1, 7.7],
    [-3.1, 7.7],
  ],
  [
    [4.2, 6.6],
    [4.2, -2.6],
    [0, -2.6],
    [0, 6.6],
  ],
  [
    [-3.1, -7.2],
    [3.1, -7.2],
    [3.1, -13.8],
    [-3.1, -13.8],
  ],
];
/** the guard in the courtyard is asleep on his feet. A loud noise wakes him for a while */
const NAP = { x: -4.55, z: 21.6, face: Math.PI / 2 };
/** how far a bounce carries: metres for every metre a second it lands with. Cloth makes no noise at all */
const CARRY = {
  cloth: 0,
  plastic: 0.5,
  wood: 0.7,
  plaster: 0.8,
  tin: 1.2,
  glass: 1.2,
  stone: 1.1,
  metal: 1.4,
  bell: 3,
  gong: 3,
};
const YARD = 1.8; /* exposure in the sun */
export class Chapel {
  constructor(g) {
    this.g = g;
    this.sus = 0;
    this.put = 0;
    this.cough = 0;
    this.coughs = 2;
    this.done = 0;
    this.spots = g.place.spots.map((s) => V(...s));
    this.marks = this.spots.map((p) => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.3, 0.36, 40),
        new THREE.MeshBasicMaterial({
          color: 0xffd23f,
          transparent: true,
          opacity: 0.8,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.copy(p).add(V(0, 0.012, 0));
      g.world.g.add(m);
      return m;
    });
    this.guards = [...PATHS, null].map((path, i) => {
      const a = new Actor(g.crew.guard, 'guard');
      g.R.scene.add(a.root);
      path ? a.pos.set(path[0][0], 0, path[0][1]) : a.pos.set(NAP.x, 0, NAP.z);
      if (!path) a.yaw = a.face = NAP.face;
      a.hold = 0;
      a.skillless = 1;
      a.far = 3;
      const o = { a, path, i: 1, wait: i * 0.7, cone: null, see: 0, nap: !path, awake: 0, zz: 0 };
      const c = new THREE.Mesh(
        new THREE.CircleGeometry(6.2, 28, Math.PI / 2 - 0.55, 1.1),
        new THREE.MeshBasicMaterial({
          color: 0xffe0a0,
          transparent: true,
          opacity: 0.13,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      c.rotation.x = -Math.PI / 2;
      const h = new THREE.Group();
      h.add(c);
      c.rotation.z = Math.PI;
      o.cone = h;
      g.world.g.add(h);
      o.id = 'guard' + i;
      g.phys.surf.guard = { label: 'a guard', mat: 'body', call: true, risk: 3 };
      g.phys.surf['guard.hat'] = { label: "a guard's hat", call: true, risk: 5.5, size: 0.3 };
      g.phys.addMover({
        id: o.id,
        crew: true,
        pose: () => ({ x: a.pos.x, y: a.pos.y, z: a.pos.z, yaw: 0, vx: a.vel.x, vy: 0, vz: a.vel.z }),
        col: [
          { t: 'cyl', s: 'guard', c: [0, 0.84, 0], r: 0.2, h: 0.84 },
          { t: 'cyl', s: 'guard', p: 'guard.hat', c: [0, 1.735, 0], r: 0.135, h: 0.055 },
        ],
      });
      return o;
    });
    /* nothing counts for a dare if a guard saw the ball, or saw you throw it */
    const love = g.love;
    g.love = (k, did, called) => {
      const seen = called && this.seen;
      if (seen) setTimeout(() => this.here() && g.ui.say('Juno', pick(SEEN), 4), 1500);
      return love.call(g, k, did, called && !seen);
    };
    const u = g.you.a;
    u.pos.set(1.2, 0, 15.6);
    u.yaw = u.face = Math.PI;
    g.yaw = Math.PI;
    for (const [k, x, z] of [
      [g.juno, 2.6, 14.9],
      [g.teo, 0, 11.8],
    ]) {
      k.a.pos.set(x, 0, z);
      k.a.yaw = k.a.face = Math.PI;
      k.home = { x, z };
      k.st = 'none';
      k.ball.visible = false;
      k.a.hold = 0;
    }
    const nm = g.you.data?.name || 'It',
      here = () => this.here();
    setTimeout(
      () =>
        here() &&
        g.ui.say(
          'Juno',
          g.you.data && dreamOf(g.you.data)?.cost === 'chapel'
            ? `Okay. ${nm} wants to stay here. Find a post, get behind it, and don't let anyone see.`
            : `Look up. Okay, now look for a gold ring behind a post. If ${nm} stays, ${nm} stays for good.`,
          8,
        ),
      900,
    );
    setTimeout(
      () => here() && g.ui.say('Teo', 'If you need a distraction, press Q. I have a cough prepared.', 6),
      9500,
    );
  }
  here() {
    return window.game === this.g && !this.done;
  }
  /** the ball touched something. Who heard it? */
  hear(e) {
    const g = this.g,
      c = CARRY[e.tone] ?? 1,
      far = Math.min(16, c * e.v);
    if (e.s === 'guard') {
      this.sus = Math.min(0.95, this.sus + 0.45); // he felt that
      g.ui.say('Guard', pick(['Mamma mia. Who threw that?', 'Signore!', 'Hey! That was my hat!']), 2.6);
      return;
    }
    if (!c && e.v > 2.5 && !this.soft) {
      this.soft = 1;
      g.ui.say('Juno', 'Hear that? No? Exactly. Cloth is silent. Marble tells everybody.', 5);
    }
    if (e.v <= 3 || far < 2) return;
    /* a ring on the floor as wide as the noise */
    g.fx.ring(V(e.x, 0.03, e.z), V(0, 1, 0), far, c >= 1.2 ? '#ff8a3d' : '#ffe0a0', 0.55);
    if (this.cough) return; /* nobody hears anything over Teo */
    if (c >= 3 && !this.told) {
      this.told = 1;
      setTimeout(
        () => this.here() && g.ui.say('Teo', 'Next time you ring something, let me cough over it. Q.', 5),
        2600,
      );
    }
    const n = this.guards
      .map((G) => [Math.hypot(G.a.pos.x - e.x, G.a.pos.z - e.z), G])
      .filter(([d, G]) => d < far && e.z > 18.3 === G.a.pos.z > 18.3 /* a wall in between */)
      .sort((a, b) => a[0] - b[0]);
    for (const [d, G] of c >= 3 ? n : n.slice(0, 1)) {
      if (G.nap && !G.awake) g.ui.say('Guard', 'Hm? What? I was not asleep.', 2.6);
      if (G.nap) G.awake = 5;
      G.wait = 1.8;
      G.hear = { x: e.x, z: e.z };
      this.sus = Math.min(0.9, this.sus + 0.12 * (1 - d / far));
    }
  }
  sees(G, p) {
    const a = G.a;
    if (G.nap && !G.awake) return 0;
    const d = V(p.x - a.pos.x, 0, p.z - a.pos.z),
      l = d.length();
    if (l > 6.2) return 0;
    if (Math.abs(angleDiff(a.face, Math.atan2(d.x, d.z))) > 0.55 && l > 1.1) return 0;
    d.normalize();
    const s = V(d.z, 0, -d.x);
    let n = 0;
    for (const [o, h] of [
      [0, 1.5],
      [0.16, 0.9],
      [-0.16, 0.9],
    ]) {
      const e = V(p.x + s.x * o - a.pos.x, p.y + h - 1.62, p.z + s.z * o - a.pos.z),
        L = e.length();
      e.normalize();
      if (this.g.phys.ray(a.pos.x, 1.62, a.pos.z, e.x, e.y, e.z, L, 0, 0, 'crew') >= L - 0.12) n++;
    }
    return (n / 3) * clamp(1.5 - l / 8, 0.3, 1.3);
  }
  frame(dt) {
    const g = this.g,
      me = g.you,
      p = me.a.pos;
    let at = -1;
    /* eyes adjust: dark room, bright courtyard */
    const X = g.R.u.uExpo;
    X.value = damp(X.value, p.z > 18.2 ? YARD : g.cf.expo, 2.2, dt);
    /* somebody with relics may come just to visit */
    if (!me.data && !this.done && !g.ui.open && !g.save.balls.some(isRelic)) return this.empty();
    this.spots.forEach((s, i) => {
      if (Math.hypot(s.x - p.x, s.z - p.z) < 0.85) at = i;
      this.marks[i].material.opacity = 0.45 + 0.3 * Math.sin(g.t * 3 + i);
    });
    if (me.data && isRelic(me.data)) at = -1; /* it lives here already */
    if (!(at >= 0 && g.keys.KeyE) || this.done) me.a.crouch = damp(me.a.crouch, 0, 7, dt);
    if (this.done < 0) return this.leave(); /* the sheet was closed without choosing */
    if (this.done) {
      this.done += dt;
      const S = this.spots[this.at];
      for (const G of this.guards) {
        G.a.vel.set(0, 0, 0);
        G.a.update(dt, 0);
        if (S) G.a.root.visible = Math.hypot(G.a.pos.x - S.x, G.a.pos.z - S.z) > 4;
      }
      if (this.done > 4.2 && !this.said) {
        this.said = 1;
        g.arrived(me);
      }
      return;
    }
    this.cough = Math.max(0, this.cough - dt);
    const placing = at >= 0 && g.keys.KeyE && me.st === 'hand' && !me.pend && !me.pk && p.y < 0.5 && g.charge < 0;
    if (placing) {
      this.put += dt / 2.4;
      me.a.crouch = damp(me.a.crouch, 0.42, 8, dt);
      me.a.vel.set(0, 0, 0);
    } else this.put = Math.max(0, this.put - dt * 1.5);
    let eye = 0;
    const B = me.sim,
      air = (me.st === 'fly' || me.st === 'loose') && B && Math.hypot(B.vx, B.vy, B.vz) > 1.5,
      play = air || g.charge >= 0;
    const ev = me.st === 'fly' && me.judge?.events,
      hits = ev ? ev.length : 0;
    if (me.judge !== this.judge) {
      this.judge = me.judge;
      this.seen = this.watched; /* he was looking when you let go */
      this.hits = 0;
    }
    for (let i = this.hits || 0; i < hits; i++) this.hear(ev[i]);
    this.hits = hits;
    this.watched = false;
    for (const G of this.guards) {
      const a = G.a,
        T = g.teo.a.pos;
      if (G.nap) this.nap(G, dt);
      else if (this.cough > 0) {
        a.vel.set(0, 0, 0);
        a.yaw = Math.atan2(T.x - a.pos.x, T.z - a.pos.z);
      } else if (G.wait > 0) {
        G.wait -= dt;
        a.vel.multiplyScalar(0.8);
        if (G.hear) a.yaw += angleDiff(a.yaw, Math.atan2(G.hear.x - a.pos.x, G.hear.z - a.pos.z)) * Math.min(1, dt * 4);
        else a.yaw += Math.sin(g.t * 1.4 + a.pos.x) * dt * 0.9;
        if (G.wait <= 0) G.hear = null;
      } else {
        const w = G.path[G.i],
          dx = w[0] - a.pos.x,
          dz = w[1] - a.pos.z,
          l = Math.hypot(dx, dz);
        if (l < 0.15) {
          G.i = (G.i + 1) % G.path.length;
          G.wait = 1.3 + Math.random() * 1.4;
        } else {
          a.vel.set((dx / l) * 1.05, 0, (dz / l) * 1.05);
          a.yaw += angleDiff(a.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 5);
        }
      }
      g.walk({ a, id: G.id, human: true, jv: 0 }, dt);
      a.look = this.sus > 0.2 && !(G.nap && !G.awake) ? V(p.x, 1.4, p.z) : null;
      const s = this.sees(G, p);
      if (placing) eye = Math.max(eye, s * 1.5);
      else if (this.put > 0.1) eye = Math.max(eye, s);
      if (g.charge >= 0) {
        eye = Math.max(eye, s * 0.7);
        if (s > 0.2) this.watched = true;
      }
      const sb = air && this.cough <= 0 ? this.seesBall(G, B) : 0;
      eye = Math.max(eye, sb);
      if (sb && me.st === 'fly') this.seen = true;
      a.update(dt, 0);
      G.cone.position.set(a.pos.x, 0.02, a.pos.z);
      G.cone.rotation.y = a.face;
      G.cone.visible = !G.nap || G.awake > 0;
      G.cone.children[0].material.color.set(
        sb > 0 || (s > 0 && (placing || play || this.put > 0.05)) ? 0xff5a1f : 0xffe0a0,
      );
    }
    this.sus = clamp(this.sus + (eye > 0 ? eye * 0.55 : -0.28) * dt);
    if (this.sus >= 1) return this.busted();
    g.R.u.uSlow.value = damp(g.R.u.uSlow.value, this.sus * 0.8, 6, dt);
    g.ui.bar(this.put);
    this.hud = () => {
      const m = me.st;
      g.ui.chase(
        this.sus > 0.05
          ? this.sus > 0.6
            ? placing
              ? 'They see you. Let go!'
              : 'They see the ball. Hide it!'
            : 'Somebody is looking'
          : '',
      );
      const pkH = me.pk
        ? me.pk.mode === 'hang'
          ? [
              ...(me.pk.clear
                ? ['<kbd>W</kbd>Pull up', '<kbd>A D</kbd>Shimmy']
                : ['<kbd>W</kbd>+<kbd>Shift</kbd>Lunge up', '<kbd>A D</kbd>Shimmy / +<kbd>Shift</kbd>Lunge']),
              '<kbd>S</kbd>+<kbd>Shift</kbd>Kick off',
              '<kbd>X</kbd>Drop',
            ]
          : me.pk.mode === 'wallrun'
            ? ['<kbd>Shift</kbd>Wall kick']
            : me.pk.mode === 'climb'
              ? ['<kbd>W A S D</kbd>Slow climb', '<kbd>Shift</kbd>Kick off', '<kbd>X</kbd>Drop']
              : []
        : null;
      const showGrip =
        g.mode === 'play' &&
        !this.done &&
        (me.pk?.mode === 'climb' || (me.pk?.mode === 'hang' && !me.pk.clear) || me.pk?.mode === 'lunge') &&
        (me.grip ?? 1) < 0.92;
      g.ui.grip(showGrip ? me.grip : -1);
      g.ui.hint(
        (
          pkH || [
            g.pkPrompt === 'vault'
              ? '<kbd>Shift</kbd>Vault'
              : g.pkPrompt === 'climb'
                ? '<kbd>Shift</kbd>Climb up'
                : g.pkPrompt === 'grab'
                  ? '<kbd>Shift</kbd>Grab ledge'
                  : g.pkPrompt === 'slowclimb'
                    ? '<kbd>Shift</kbd>Slow climb'
                    : g.pkPrompt === 'wallrun'
                      ? '<kbd>Shift</kbd>Wall run'
                      : '',
            m === 'fly'
              ? '<kbd>Space</kbd>Catch'
              : m !== 'hand'
                ? ''
                : g.charge >= 0
                  ? g.hadLine
                    ? 'Let go in the <b class="g">green</b>'
                    : 'No line. Move your aim'
                  : '<kbd>Space</kbd>Hold to throw, if nobody is looking',
            m !== 'hand' || g.charge >= 0 ? '' : me.call ? '' : '<kbd>C</kbd>Call a shot. Dares are in the scrotum',
            m !== 'hand' || g.charge >= 0
              ? ''
              : at >= 0 && p.y < 0.5
                ? `<kbd>E</kbd>Hold to leave ${esc(me.data.name)} here`
                : isRelic(me.data)
                  ? 'A relic. If you lose it, it goes home by itself'
                  : 'Find a gold ring to leave it in',
            g.relicNear
              ? `<kbd>E</kbd>${g.relicNear.d === me.data ? 'Put it back' : `Pick up ${esc(g.relicNear.d.name)}`}`
              : '',
            this.coughs ? `<kbd>Q</kbd>Teo coughs (${this.coughs})` : '',
          ]
        )
          .filter(Boolean)
          .map((x) => `<div>${x}</div>`)
          .join(''),
      );
      g.ui.ball(me.data, 'Shh.');
    };
    if (this.put >= 1) {
      this.done = 0.01;
      const s = this.spots[at],
        b = me.ball;
      me.st = 'none';
      me.a.hold = 0;
      b.position.set(s.x, me.ball.scale.x, s.z);
      b.visible = true;
      b.noGrow = true;
      this.at = s;
      const sx = s.x < 0 ? 1 : -1;
      me.a.pos.set(s.x + sx * 1.5, 0, s.z - 2.5);
      me.a.yaw = me.a.face = Math.atan2(s.x - me.a.pos.x, s.z - me.a.pos.z);
      me.a.look = b.position;
      me.a.sad = 0.35;
      const L = new THREE.PointLight(0xffd9a0, 0.9, 3, 2);
      L.position.set(s.x + sx * 0.35, 0.75, s.z + 0.45);
      g.world.g.add(L);
      g.ui.bar(0);
      g.ui.chase('');
      g.ui.hint('');
      g.ui.hud(false);
      Snd.bounce('stone', 1.2, 0.033, 1, 0);
      g.R.u.uSlow.value = 0;
      for (const m of this.marks) m.visible = false;
      for (const G of this.guards) G.cone.visible = false;
    }
  }
  /** asleep standing up, until something rings */
  nap(G, dt) {
    const a = G.a,
      g = this.g;
    a.vel.set(0, 0, 0);
    G.wait = Math.max(0, G.wait - dt);
    if (G.awake > 0) {
      a.sad = damp(a.sad, 0, 8, dt);
      G.awake = Math.max(0, G.awake - dt);
      if (this.cough > 0) G.hear = { x: g.teo.a.pos.x, z: g.teo.a.pos.z };
      if (G.hear) a.yaw += angleDiff(a.yaw, Math.atan2(G.hear.x - a.pos.x, G.hear.z - a.pos.z)) * Math.min(1, dt * 4);
      if (!G.awake) G.hear = null;
      return;
    }
    a.yaw += angleDiff(a.yaw, NAP.face) * Math.min(1, dt * 2);
    a.sad = damp(a.sad, 1, 2, dt);
    if ((G.zz -= dt) < 0) {
      G.zz = 1.7;
      if (g.you.a.pos.z > 18) g.fx.pop(V(a.pos.x + 0.2, 1.95, a.pos.z), 'z z z', '', 1.5);
    }
  }
  /** out of the door. Without a ball there is nothing to come back for */
  leave(to = this.g.you.data ? 'chapel' : this.g.save.at || 'valparaiso') {
    if (this.left) return;
    this.left = 1;
    this.g.travel(to);
  }
  /** the washing went, and the ball with it */
  empty() {
    const g = this.g,
      n = g.save.balls.find((b) => b.state === 'pocket');
    if (n) return g.you.equip(n);
    this.done = -1;
    g.openSheet(
      '<div><h2>Empty hands</h2><p>Nothing left to hide, so there is nothing left to be thrown out for. Teo holds the door.</p><div class="row"><button class="hot" data-a="home">Walk out quietly</button></div></div>',
      { home: () => this.leave() },
    );
  }
  /** can this guard see the ball itself? */
  seesBall(G, b) {
    if (G.nap && !G.awake) return 0;
    const a = G.a,
      dx = b.x - a.pos.x,
      dy = b.y - 1.62,
      dz = b.z - a.pos.z,
      l = Math.hypot(dx, dy, dz);
    if (l > 6.2 || l < 0.01 || Math.abs(angleDiff(a.face, Math.atan2(dx, dz))) > 0.55) return 0;
    return this.g.phys.ray(a.pos.x, 1.62, a.pos.z, dx / l, dy / l, dz / l, l, 0, 0, 'crew') >= l - 0.1 ? 1 : 0;
  }
  /** true if the key was ours. Everything else is ordinary throwing and catching */
  press(c) {
    const g = this.g;
    if (g.editing) return false;
    if (this.done || c === 'KeyT' || c === 'KeyG' || c === 'KeyE') return true;
    if (c === 'KeyQ' && this.coughs && !this.cough && !this.done) {
      this.coughs--;
      this.cough = 5.5;
      g.teo.a.sad = 1;
      setTimeout(() => (g.teo.a.sad = 0), 5000);
      Snd.sfx.bail();
      g.ui.say(
        'Teo',
        pick(['HRRKKH. Excuse me. HAAACK. So dusty in here.', 'AHEM. AHEM! Beautiful ceiling! AHEM!']),
        5,
      );
    }
    if (c === 'Act' && !this.warned) {
      this.warned = 1;
      g.ui.say('Juno', 'Do NOT throw it in here. ...Okay, but not where they can see. And aim for something soft.', 5);
    }
    return c === 'KeyQ';
  }
  /** the last look: starts on the ball, then rises until you, the room and the ball are all in the picture */
  camera(c) {
    const s = this.at,
      k = smooth(0, 5, this.done),
      sx = s.x < 0 ? 1 : -1,
      a = 1.02 - k * 0.22,
      up = -0.16 + k * 0.3;
    c.position.set(s.x - sx * (0.4 + k * 0.04), 0.085 + k * 0.03, s.z + 0.2 + k * 0.03);
    c.lookAt(c.position.x + sx * Math.sin(a), c.position.y + Math.tan(up), c.position.z - Math.cos(a));
  }
  busted() {
    const g = this.g;
    this.sus = 0;
    this.put = 0;
    Snd.sfx.bail();
    this.done = -1;
    g.ui.chase('');
    g.openSheet(
      `<div><h2>Thrown out of the chapel</h2><p>"Signore! No balls! NO BALLS!" The guard walks you all the way to the door. Teo is still coughing for effect.</p><p>${esc(g.you.data?.name || 'Everybody')} is safe in your sleeve, and not one bit less determined.</p><div class="row"><button class="hot" data-a="again">Sneak back in</button><button data-a="home">Give up for now</button></div></div>`,
      { again: () => this.leave(), home: () => this.leave(g.save.at || 'valparaiso') },
    );
  }
}
