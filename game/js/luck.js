// Sometimes the world gives a ball back. The better you know each other, the more often it does.
import { THREE } from './render.js';
import { LOCAL } from './local.js';
import { BallMesh, traitOf } from './ball.js';
import * as Snd from './audio.js';
import { esc } from './ui.js';
import { luckOf } from './bond.js';
import { wantsToGo } from './secrets.js';
import { clamp, lerp, damp, smooth, pick, TAU } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ODDS = [0, 0.08, 0.22, 0.42, 0.64],
  WINDOW = [5, 6, 7.5, 9, 10.5];
export const PUDDLES = {
  valparaiso: [
    { p: [3.25, 3.4, -15.7], plip: 'at the top of the painted stairs' },
    { p: [-8.75, 0, -5.55], plip: 'in the corner behind the crates' },
  ],
  bangkok: [
    { p: [12.7, 0, 3.7], plip: 'down by the temple gate' },
    { p: [-14.3, 0, -3.1], plip: 'behind the pad thai cart' },
  ],
};
const SAID = {
  valparaiso: {
    fisher: ['Fisherman', '¿Es tuya? ¡Agárrala!'],
    boats: [
      [3.4, -10.6, 40],
      [-6, -10.6, 41],
    ],
    odd: [
      'It hit a turtle. An actual turtle.',
      'It bounced off a sea lion. The sea lion is furious.',
      'There was a buoy. There has never been a buoy there.',
    ],
    driver: ['Bus driver', '¡Oiga! ¡Se le quedó esto!'],
    // other ways it can come back: who throws it, what they say, and how it happened
    back: {
      larder: ['Rosa', '¡Esto no es una empanada!', 'Out through the hatch, slightly warm, smelling of lunch.'],
      chute: ['A window upstairs', '¡Esto no destiñe, espero!', 'Clean, warm, and wrapped in one odd sock.'],
    },
  },
  bangkok: {
    fisher: ['Boatman', 'ลูกบอลใครเนี่ย? Catch!'],
    boats: [
      [-2.4, -0.2, 11.8],
      [4.8, -0.2, 11.8],
    ],
    odd: [
      'It hit a monitor lizard. The lizard did not even blink.',
      'It bounced off a floating coconut. What are the odds?',
      'A turtle surfaced at exactly the right moment and has no idea.',
    ],
    driver: ['Driver', 'น้อง! You forgot your friend!'],
    back: {
      soup: [
        'Noodle auntie',
        'ลูกชิ้นลูกนี้ไม่ใช่ของป้า!',
        'That is not one of her fish balls. Too bouncy. Out it came, smelling of star anise.',
      ],
      pond: ['Monk with a broom', 'She did not want it after all.', 'The turtle rolled over. A broom did the rest.'],
    },
  },
  chapel: {
    back: {
      laundry: ['Signora with a basket', 'Questa non è una calza!', 'It is not a sock. She threw it back anyway.'],
    },
  },
  perugia: {
    back: {
      steps: [
        'Signora on the steps',
        'Ragazzi! Is this yours?',
        'All the way back up from the olive trees, in one throw. She is eighty.',
      ],
      cellar: ['The wine man', 'Allora! Whose is this?', 'It came up out of the cellar hatch smelling of Sagrantino.'],
      valley: ['A farmer', 'Oh! Lassù! Catch!', 'It came back up out of the valley with a bit of olive leaf on it.'],
      mobile: ['A commuter', 'Scusi! You dropped somebody.', 'It rode the escalator back up. On the left, even.'],
      fumo: [
        'Suor Letizia',
        'It is not a bean. I counted them.',
        'Up out of the chimney, warm, and smelling of rosemary.',
      ],
      drain: ['A voice below', 'Oh! Ce n’è un’altra!', 'Something down there threw it back. Better not to ask.'],
      cat: ['The cat', '...', 'One paw. One push. It was boring, apparently.'],
    },
  },
};
for (const [id, p] of Object.entries(LOCAL)) if (p.said) SAID[id] = p.said;
function bird(kind) {
  // a pelican for the harbour, an egret for the canal
  const g = new THREE.Group(),
    peli = kind === 'valparaiso',
    W = new THREE.MeshStandardMaterial({ color: peli ? '#8d8a86' : '#f4f4f0', roughness: 0.8, side: THREE.DoubleSide }),
    H = new THREE.MeshStandardMaterial({ color: peli ? '#f2ead6' : '#ffffff', roughness: 0.8 }),
    O = new THREE.MeshStandardMaterial({ color: peli ? '#d98a3a' : '#e0b030', roughness: 0.5 }),
    D = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 0.7, side: THREE.DoubleSide });
  const S = (m, x, y, z, a, b, c, r = 1) => {
    const q = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), m);
    q.scale.set(a, b, c);
    q.position.set(x, y, z);
    q.castShadow = true;
    g.add(q);
    return q;
  };
  S(W, 0, 0, 0, 0.15, 0.14, 0.34);
  S(H, 0, 0.1, 0.34, 0.055, 0.055, 0.16).rotation.x = -0.7;
  S(H, 0, 0.2, 0.46, 0.07, 0.07, 0.09);
  const bill = new THREE.Mesh(new THREE.ConeGeometry(peli ? 0.055 : 0.022, peli ? 0.42 : 0.24, 10), O);
  bill.rotation.x = Math.PI / 2 + 0.25;
  bill.position.set(0, 0.15, peli ? 0.7 : 0.62);
  g.add(bill);
  if (peli) S(O, 0, 0.08, 0.62, 0.045, 0.07, 0.16);
  for (const s of [-1, 1]) S(D, s * 0.055, 0.22, 0.5, 0.012, 0.012, 0.012);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.2), W);
  tail.position.set(0, 0.02, -0.4);
  g.add(tail);
  g.wings = [-1, 1].map((s) => {
    const a = new THREE.Group();
    a.position.set(s * 0.1, 0.06, 0.02);
    const inn = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.022, 0.3), W);
    inn.position.x = s * 0.26;
    inn.castShadow = true;
    a.add(inn);
    const b = new THREE.Group();
    b.position.x = s * 0.52;
    const out = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.018, 0.2), peli ? D : W);
    out.position.set(s * 0.25, 0, -0.03);
    out.castShadow = true;
    b.add(out);
    a.add(b);
    a.b = b;
    a.s = s;
    g.add(a);
    return a;
  });
  g.scale.setScalar(peli ? 1.35 : 1.05);
  return g;
}
export const Luck = {
  seaWindow(d) {
    return WINDOW[luckOf(d)];
  },
  /** decided the moment a ball is lost; nobody is told */
  roll(k, how) {
    const d = k.data,
      L = luckOf(d);
    if (!SAID[this.place.name]) return null;
    if (how === 'gutter' || how === 'crushed' || wantsToGo(d, how)) return null; // its dream: let it go
    if (/lil['’]?\s*wayne|weezy/i.test(d.name) && !d.found) return 'puddle';
    if (Math.random() > ODDS[L]) return null;
    const r = Math.random();
    if (L >= 2 && !d.found && r < 0.12) return 'puddle';
    if (how !== 'sea') return 'driver';
    return r < 0.42 ? 'odd' : r < 0.72 ? 'fisher' : 'bird';
  },
  thank(k, word, line) {
    const d = k.data;
    this.closeCall(d, 'Gone, until the world gave it back', this.rescue(d, 8));
    d.miracles = (d.miracles || 0) + 1;
    this.persist();
    this.ui.stamp(word, line, 'big', 3.4);
    Snd.sfx.land(9);
    this.fx.punch = 0.8;
  },
  /** throw it back to the player from anywhere, without it landing in the water again */
  hurl(k, from, T) {
    const s = k.sim,
      g = k.a.pos;
    k.st = 'loose';
    Object.assign(s, { x: from.x, y: from.y, z: from.z, wet: false, wx: 9, wy: 2, wz: 0 });
    s.vx = (g.x - s.x) / T;
    s.vz = (g.z - s.z) / T;
    s.vy = (g.y + 1.2 - s.y) / T + 0.5 * 9.81 * T;
    k.tossed = true;
    k.stuck = 0.1;
    k.lastS = null;
    k.gift = { t: 0, T, a: V(from.x, from.y, from.z) };
    this.seaT = 0;
    this.luck = null;
    this.ui.chase('');
    Snd.sfx.throw(0.7);
  },
  /** a gift always arrives */
  giftStep(k, dt) {
    const q = k.gift,
      s = k.sim,
      g = this.reachOf(k);
    q.t += dt;
    const u = Math.min(1, q.t / q.T),
      h = q.drop ? 0 : 1.2 * q.T * q.T;
    s.x = lerp(q.a.x, g.x, u);
    s.z = lerp(q.a.z, g.z, u);
    s.y = lerp(q.a.y, g.y, q.drop ? u * u : u) + 4 * h * u * (1 - u);
    s.wx = 14;
    k.ball.position.set(s.x, s.y, s.z);
    k.ball.spin(s, dt);
    const v = [(g.x - q.a.x) / q.T, -5, (g.z - q.a.z) / q.T],
      left = (1 - u) * q.T;
    if (left < 0.3)
      k.a.meet = Object.assign(k.a.meet || { t: left, v, hand: 'R', two: true, vy: 0, room: 0.5, flat: 0 }, {
        to: [g.x, g.y, g.z],
        left,
      });
    if (u >= 1) {
      k.gift = null;
      this.palmed(k, V(...v));
      k.a.meet = null;
      this.fx.burst(g, 0.8, '#ffd23f', 0.24);
      this.fx.freeze(0.06);
      k.st = 'hand';
      k.tossed = false;
      k.a.hold = 1;
      k.a.reach = null;
      k.sim = null;
      Snd.sfx.catch(2);
      k.a.emote('pump', 1.1);
    }
  },
  water(k) {
    // called when the player's ball goes in
    const d = k.data,
      W = SAID[this.place.name],
      type = this.roll(k, 'sea');
    this.seaT = this.seaWindow(d);
    this.seaL = luckOf(d);
    this.luck = type ? { type, t: 0 } : null;
    const p = k.ball.position;
    this.fx.spray(p, V(0, 1, 0), 26, 3.4, ['#d8eef2', '#ffffff', '#a8d4dc'], 0.022, 0.7, 0.8);
    this.fx.ring({ x: p.x, y: this.phys.seaY + 0.03, z: p.z }, V(0, 1, 0), 1.4, '#ffffff', 0.8);
    this.fx.puff(p, V(0, 1, 0), 5, 0.7, '#e8f4f6', 0.6);
    if (type === 'odd') {
      this.fx.freeze(0.12);
      this.fx.shake(0.4);
      const q = { x: k.sim.x, y: this.phys.seaY + 0.5, z: k.sim.z };
      this.fx.burst(q, 1.4, '#ffd23f', 0.3);
      this.hurl(k, q, 1.75);
      this.thank(k, 'No way', pick(W.odd));
      return true;
    }
    return false;
  },
  luckStep(dt) {
    const k = this.me,
      L = this.luck,
      W = SAID[this.place.name];
    if (L && k.st === 'sea') {
      L.t += dt;
      const near = this.seaT < 1.3;
      if (L.type === 'fisher' && near) {
        const s = k.sim,
          b = W.boats.reduce((a, c) =>
            Math.hypot(c[0] - s.x, c[2] - s.z) < Math.hypot(a[0] - s.x, a[2] - s.z) ? c : a,
          );
        this.fx.ring({ x: s.x, y: this.phys.seaY + 0.03, z: s.z }, V(0, 1, 0), 1.1, '#ffffff', 0.6);
        this.hurl(k, { x: b[0], y: b[1] + 1.2, z: b[2] }, 1.9);
        this.ui.say(...W.fisher, 4);
        this.thank(k, 'Netted!', 'Somebody was fishing right there. Of course they were.');
      }
      if (L.type === 'bird' && this.seaT < 2.6 && !this.bird) {
        const b = (this.bird = bird(this.place.name));
        this.world.g.add(b);
        b.t = 0;
        const s = k.sim;
        b.a = V(s.x + 16, this.phys.seaY + 13, s.z + 9);
        b.k = k;
        this.seaT = 99;
        Snd.sfx.gull();
        this.ui.chase('');
      }
    }
    const b = this.bird;
    if (b && b.got && !b.drop && !b.off && (b.k.st !== 'sea' || !b.k.sim)) b.off = 1;
    if (b) {
      b.t += dt;
      const g = k.a.pos,
        P = b.position,
        old = P.clone(),
        fl = (f) => {
          for (const w of b.wings) {
            w.rotation.z = w.s * Math.sin(b.t * f) * 0.75;
            w.b.rotation.z = w.s * Math.sin(b.t * f - 0.9) * 0.55;
          }
        };
      const s = b.k.sim || {};
      if (!b.got) {
        const u = smooth(0, 1.7, b.t);
        if (k.st !== 'sea') b.got = b.off = 1;
        else {
          const m = V(s.x, this.phys.seaY + 0.22, s.z);
          P.lerpVectors(b.a, m, u);
          P.y = lerp(b.a.y, m.y, u * u);
          fl(5);
          if (b.t >= 1.7) {
            b.got = 1;
            b.t2 = 0;
            b.b = P.clone();
            this.fx.ring(m, V(0, 1, 0), 1.2, '#ffffff', 0.6);
            this.fx.spray(m, V(0, 1, 0), 14, 2.6, ['#ffffff', '#d8eef2'], 0.02);
            Snd.sfx.gull();
            this.ui.say(
              'Teo',
              pick(['Is that bird... is that bird STEALING ' + b.k.data.name + '?', 'BIRD. BIRD!']),
              3,
            );
          }
        }
      } else if (!b.drop && !b.off) {
        b.t2 += dt;
        const u = Math.min(1, b.t2 / 2.6),
          e = smooth(0, 1, u),
          to = V(g.x + 0.1, g.y + 5.2, g.z + 0.2);
        P.lerpVectors(b.b, to, e);
        P.y += Math.sin(u * Math.PI) * 3.2;
        fl(13);
        s.x = P.x;
        s.y = P.y - 0.22;
        s.z = P.z;
        b.k.ball.position.set(s.x, s.y, s.z);
        if (u >= 1) {
          b.drop = 1;
          b.t2 = 0;
          b.b = P.clone();
          b.k.st = 'loose';
          Object.assign(s, { vx: 0, vy: 0, vz: 0, wet: false });
          b.k.tossed = true;
          b.k.stuck = 0;
          b.k.gift = { t: 0, T: 0.95, a: P.clone(), drop: 1 };
          this.seaT = 0;
          this.luck = null;
          this.thank(b.k, 'Special delivery', 'It flew all the way over here and just... let go.');
        }
      } else {
        b.t2 = (b.t2 || 0) + dt;
        b.b ||= P.clone();
        P.set(b.b.x - b.t2 * 5, b.b.y + b.t2 * 2.4, b.b.z - b.t2 * 4);
        fl(11);
        if (b.t2 > 5) {
          this.world.g.remove(b);
          this.bird = null;
        }
      }
      const v = P.clone().sub(old);
      if (v.lengthSq() > 1e-6) {
        b.rotation.y = Math.atan2(v.x, v.z);
        b.rotation.x = clamp((-v.y / dt) * 0.06, -0.6, 0.7);
      }
    }
    this.puddleStep(dt);
  },
  /** whoever found it says something. Gives back how it happened */
  driverSays(how) {
    const q = SAID[this.place.name],
      b = q.back?.[how] || q.driver || ['Somebody', 'Yours?'];
    this.ui.say(b[0], b[1], 4);
    return b[2] || 'Brakes. A hand out of the window. A perfect throw.';
  },
  // ---- the puddle ----
  hide(d) {
    const n = PUDDLES[this.place.name];
    if (!n) return;
    d.puddle = {
      at: this.place.name,
      i: Math.floor(Math.random() * n.length),
      after: this.save.stats.landed + 2,
      t: 100,
    };
  },
  puddleStep(dt) {
    if (this.sneak || this.cine) return this.cineStep(dt);
    if (!this.pud) {
      const d = this.save.balls.find((b) => b.puddle && b.puddle.at === this.place.name);
      if (!d) return;
      d.puddle.t -= dt;
      if (
        (this.save.stats.landed >= d.puddle.after || d.puddle.t <= 0) &&
        !this.match &&
        !this.run &&
        this.me.st === 'hand' &&
        this.mode === 'play' &&
        !this.ui.open
      )
        this.fill(d);
      return;
    }
    const q = this.pud,
      p = this.me.a.pos,
      D = Math.hypot(p.x - q.p.x, p.z - q.p.z);
    q.ball.frame(dt, this.R.cam, this.R.H);
    q.w += dt;
    if (q.w > 2.2) {
      q.w = 0;
      this.fx.burst(V(q.p.x, q.p.y + 0.12, q.p.z), 0.28, '#ffffff', 0.3);
      if (D < 9) Snd.sfx.plip(clamp(1.2 - D / 9));
    }
    q.nag -= dt;
    if (q.nag < 0 && !this.match && !this.run) {
      q.nag = 26;
      this.ui.say(
        pick(['Juno', 'Teo']),
        pick([
          `Did you hear that? Something went plip ${q.plip}.`,
          `There it is again. Plip. ${q.plip.charAt(0).toUpperCase() + q.plip.slice(1)}.`,
        ]),
        5,
      );
      Snd.sfx.plip(0.6);
    }
    if (
      D < 1.7 &&
      Math.abs(p.y - q.p.y) < 1.2 &&
      !this.match &&
      !this.run &&
      this.me.st === 'hand' &&
      this.charge < 0
    ) {
      this.cine = { t: 0, q };
      this.me.a.vel.set(0, 0, 0);
      this.me.a.mood = 'shock';
      this.me.a.look = q.ball.position;
      this.ui.hud(false);
      this.ui.chase('');
      Snd.sfx.plip(1);
    }
  },
  fill(d) {
    const P = PUDDLES[d.puddle.at][d.puddle.i % PUDDLES[d.puddle.at].length],
      m = new THREE.Mesh(
        new THREE.CircleGeometry(0.62, 40),
        new THREE.MeshStandardMaterial({
          color: '#23201d',
          roughness: 0.09,
          metalness: 0,
          envMapIntensity: 1.6,
          transparent: true,
          opacity: 0.82,
          polygonOffset: true,
          polygonOffsetFactor: -4,
        }),
      ),
      a = m.geometry.attributes.position;
    for (let i = 1; i < a.count; i++) {
      const t = Math.atan2(a.getY(i), a.getX(i)),
        k = 1 + 0.16 * Math.sin(t * 3 + 1) + 0.1 * Math.sin(t * 5);
      a.setXY(i, a.getX(i) * k, a.getY(i) * k * 0.8);
    }
    m.rotation.x = -Math.PI / 2;
    m.position.set(P.p[0], P.p[1] + 0.008, P.p[2]);
    m.receiveShadow = true;
    const b = new BallMesh(this.R, d);
    b.position.set(P.p[0], P.p[1] + traitOf(d).r * 0.85, P.p[2]);
    b.rotation.set(1, 0.6, 0.2);
    this.world.g.add(m, b);
    this.pud = { p: V(...P.p), plip: P.plip, ball: b, m, d, w: 0, nag: 1.2 };
  },
  cineStep(dt) {
    const C = this.cine;
    if (!C) return;
    C.t += dt;
    const q = C.q,
      d = q.d;
    this.me.a.vel.set(0, 0, 0);
    const A = this.me.a,
      Y = Math.atan2(q.p.x - A.pos.x, q.p.z - A.pos.z);
    this.yaw = A.yaw = Y;
    A.look = q.ball.position;
    if (C.t > 3.9 && !C.said) {
      C.said = 1;
      this.openSheet(
        `<div><h2>${esc(d.name)}?!</h2><div class="row">${d.thumb ? `<img src="${d.thumb}" width="150" height="150" alt="${esc(d.name)}">` : ''}</div><p>Sitting in a puddle, like nothing happened. You looked everywhere else. You said goodbye.</p><p>It must have bounced sideways instead of going over. It was right here the whole time.</p><div class="row"><button class="hot" data-a="go">Never do that again</button></div></div>`,
        {
          go: () => {
            delete d.puddle;
            d.found = 1;
            d.state = 'pocket';
            this.closeCall(d, 'Lost, and found in a puddle', 30);
            this.world.g.remove(q.m, q.ball);
            this.pud = null;
            this.cine = null;
            this.me.a.mood = null;
            this.me.equip(d);
            this.me.a.hold = 1;
            this.me.a.emote('big', 1.8);
            this.crowd();
            this.persist();
            this.ui.hud(true);
            this.ui.stamp(d.name, 'Found, in a puddle, against all odds', 'big', 4);
            Snd.sfx.land(14);
          },
        },
        'right',
      );
    }
  },
  cineCam(c) {
    const C = this.cine,
      q = C.q.p,
      k = smooth(1.5, 3.4, C.t),
      p = this.me.a.pos,
      d = V(p.x - q.x, 0, p.z - q.z).normalize(),
      s = V(-d.z, 0, d.x),
      r = lerp(1.0, 0.42, k),
      e = lerp(0.34, 0.25, k);
    c.position.set(q.x - d.x * r + s.x * e, q.y + lerp(0.24, 0.21, k), q.z - d.z * r + s.z * e);
    c.lookAt(q.x + d.x * 0.25, q.y + lerp(0.62, 0.1, k), q.z + d.z * 0.25);
    this.R.setLens(lerp(64, 50, k), 0.12);
  },
};
