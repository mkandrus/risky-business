// On board: a ride between two stations, played. People get on and off, a guard looks up now and then, the floor pulls at the ball, and there is a
// short list of petty things to do. Who and what: makeRide in ride.js. The vehicle: lines.js. Made by Game when the place is a line, as `transit`.
import { THREE, decodeGeo, streetMat } from '../render.js';
import { PLACES } from '../places.js';
import * as Snd from '../audio.js';
import { esc } from '../ui.js';
import { hints } from '../ui/hints.js';
import { clamp, smooth, damp } from '../util.js';
import { CITIES } from './cities.js';
import { ATTENTION } from './rules.js';
import { size, furniture } from './plan.js';
import { makeRide, words } from './ride.js';
import { chain } from './trouble.js';
import { LINES, LINE_PLACES, lineId, cityOf, doorsOf, reachOf, openWindow, custom, DOOR_H, DEEP, GAP } from './lines.js';
import { wearOf, moodOf, doesOf, GUARD } from './folk.js';
import { pack } from './box.js';
Object.assign(PLACES, LINE_PLACES);
const SPEED = 1.1, /* m/s2, setting off */
  STOP = 1.25, /* and braking */
  RAMP = 4, /* seconds of setting off */
  WAIT = 9, /* seconds the doors stay open where you can get out, 5 elsewhere */
  LOOK = 2.1, /* seconds a look up lasts */
  WARN = 0.8, /* and how long before you can tell */
  NEAR = 1.6; /* metres from somebody that is beside them */
/* how far a bounce carries, by what it is on */
const LOUD = { cloth: 0, plastic: 0.5, wood: 0.7, plaster: 0.7, tin: 1.2, glass: 1.2, metal: 1.4, bell: 2.5 };
let next = null; /* the trip that is being taken: { city, to, seed } */

/** goals the game itself can recognise, out of those in rules.js, and how many it takes */
export const PLAYED = { fullstop: 5, drummer: 8, holdon: 6, lull: 8, hat: 1, wake: 1, blame: 1, between: 4, oops: 3, applause: 1, doors: 1, service: 1, custom: 0 };

export class Onboard {
  constructor(g) {
    const city = cityOf(g.place.name),
      N = LINES[city];
    if (next?.city !== city) next = { city, to: null, seed: 1 + Math.floor(Math.random() * 1e6) };
    Object.assign(this, { g, city, N, C: CITIES[city], trip: next, t: 0, km: 0, v: 0, strikes: 0, log: [], look: null, lookT: 6, went: 0, dark: 0, done: 0 });
    this.S = size(this.C);
    this.ride = makeRide(city, this.trip.seed, { from: N.from, to: N.to, only: Object.keys(PLAYED), custom: custom(city).i, animals: false });
    this.A = ATTENTION[this.ride.guard.level];
    this.goals = this.ride.slots.map((s) => s.map((q) => ({ q, w: words(this.ride, q), n: 0, of: PLAYED[q.rule.id] || custom(city).n })));
    this.leg = 0;
    this.state = 'stop'; /* 'stop' or 'go' */
    this.at = 0; /* which station: legs[at].from, or the last one */
    this.t0 = -9;
    this.openAt = -9;
    this.shutAt = 1e9;
    g.phys.push = (b) => this.pull(b);
    PLACES[g.place.name].from = `${N.from}, ${this.C.title}`;
  }
  /** everybody on this trip, as locals.js wants them. Seats are where the furniture is */
  people() {
    const [W, L] = this.S,
      C = this.C,
      X = W / 2,
      things = furniture(C),
      /* every seat there is, and every patch of floor with nothing on it: [x, z, facing] */
      seats = [],
      floor = [];
    const across = (z, yaw) => {
      for (let x = -X + 0.62; x <= X - 0.6; x += 0.58) seats.push([x, z, yaw]);
    };
    if (C.fixed === 'rows') {
      across(L / 2 - 0.42, Math.PI);
      for (const s of [-1, 1])
        /* on the right the first row is a door, and so is one further back */
        for (let n = s > 0 ? 1 : 0, z; (z = -L / 2 + 2.06 + n * 1.15) < L / 2 - 1.3; n++) if (s < 0 || Math.abs(z - L * 0.26) >= 0.85) seats.push([s * (X - 0.5), z, Math.PI]);
    } else if (C.fixed === 'benches') {
      const h = L / 8 - 1.1,
        n = Math.floor((2 * h) / 0.58);
      for (const s of [-1, 1]) for (const m of [-1, 0, 1]) for (let k = 0; k <= n; k++) seats.push([s * (X - 0.24), (m * L) / 4 - h + (k * 2 * h) / n, s > 0 ? -Math.PI / 2 : Math.PI / 2]);
    } else for (const s of [-1, 1]) across(s * (L / 2 - 0.24), s > 0 ? Math.PI : 0);
    for (let x = -X + 0.45; x <= X - 0.44; x += 0.2)
      for (let z = -L / 2 + 0.6; z <= L / 2 - 0.59; z += 0.2) if (things.every((b) => Math.hypot(Math.max(0, Math.abs(b.c[0] - x) - b.h[0]), Math.max(0, Math.abs(b.c[2] - z) - b.h[2])) > 0.3)) floor.push([x, z]);
    /* the nearest free one to where the ride wanted them: nobody on anybody's lap */
    const spot = (p, i, s, sits) => {
        const [px, pz] = p.at,
          by = this.ride.people.slice(0, i).filter((q) => q.on <= p.off && p.on <= q.off),
          near = (l) => l.map((c) => [Math.hypot(c[0] - px, c[1] - pz), c]).sort((a, b) => a[0] - b[0]);
        const l = near(sits ? seats : floor);
        let best;
        for (const room of sits ? [0.55] : [0.85, 0.6, 0.45]) if ((best = l.find(([, c]) => by.every((q) => Math.hypot(q.at[0] - c[0], q.at[1] - c[1]) >= room)))) break;
        const [x, z, yaw] = (best || l[0])[1];
        return [x, z, yaw ?? (s > 0 ? -Math.PI / 2 : Math.PI / 2)];
      },
      out = this.ride.people.map((p, i) => {
        const sits = !p.tags.includes('standing'),
          s = Math.sign(p.at[0]) || 1;
        const [x, z, yaw] = spot(p, i, s, sits);
        p.at = [x, z];
        const child = p.tags.includes('child');
        return {
          id: 'r' + i,
          who: p,
          name: p.name,
          at: [x, 0, z],
          yaw,
          sits: sits && !child ? 1 : 0,
          greets: 0,
          risk: 3.5,
          hat: p.tags.includes('hat') ? `${p.name.replace(/^The /, 'the ')}’s ${p.thing[1]}` : undefined,
          does: doesOf(p, sits && !child),
          mood: moodOf(p),
          wear: wearOf(p, this.city),
          says: { hit: [p.line], keep: ['No. Mine, until you have calmed down.'], back: ['Here. Now sit.'], near: ['Hm.'] },
        };
      }),
      G = this.ride.guard;
    if (!G.remote) {
      const z = L / 2 - (C.fixed === 'cabin' ? 0.9 : 1.6),
        a = -L / 2 + 1;
      out.push({
        id: 'guard',
        guard: 1,
        name: G.name,
        at: [0.12, 0, C.fixed === 'cabin' ? z : a],
        yaw: C.fixed === 'cabin' ? Math.PI : 0,
        greets: 0,
        risk: 3.5,
        hat: `${G.name}’s ${G.hat}`,
        does: C.fixed === 'cabin' ? [['idle_guard', 20]] : [[/driver/.test(G.role) ? 'idle_guard' : '', 0, /driver/.test(G.role) ? {} : { to: [0.12, z], face: Math.PI }], ['idle_guard', 7], ...(/driver/.test(G.role) ? [] : [['', 0, { to: [0.12, a], face: 0 }], ['idle_guard', 7]])].map((q) => (q[0] === 'idle_guard' && !q[1] ? ['idle_guard', 20] : q)),
        wear: GUARD,
        says: { hit: ['That is my hat.', 'You. Yes, you.', 'I am writing this down.'], near: ['I felt that go by.'] },
      });
    }
    return out;
  }
  /** once everybody is there */
  begin() {
    const g = this.g,
      result = g.result;
    g.result = (k, ok, ...a) => {
      const was = k.done;
      result.call(g, k, ok, ...a);
      if (!was) this.threw(k, ok);
    };
    g.juno.leave();
    g.teo.leave();
    this.stage();
    this.panel();
  }
  now() {
    return this.g.phys.now;
  }
  station(i = this.at) {
    const L = this.ride.legs;
    return i < L.length ? L[i].from : L[L.length - 1].to;
  }
  get last() {
    return this.at >= this.ride.legs.length;
  }
  // ---------- moving ----------
  /** how hard the floor pulls at a ball at time t: [across, along]. The car sets off towards -z, so everything loose goes to +z */
  forces(t) {
    if (this.state !== 'go') return [0, 0];
    const L = this.ride.legs[this.leg],
      u = t - this.t0,
      T = L.secs;
    let x = 0,
      z = 0;
    if (u < RAMP) z = SPEED * smooth(0, 0.5, u);
    else if (u > T - RAMP * (SPEED / STOP)) z = -STOP;
    const m = u - T * 0.45;
    if (m > 0 && m < 7) {
      const w = smooth(0, 1, m) * smooth(7, 6, m);
      if (L.tag === 'slope') this.city === 'bangkok' ? (x = 1.1 * w) : (z += 1.2 * w);
      if (L.tag === 'jolt' && m < 0.6) z -= 4;
    }
    return [x, z];
  }
  inside(p, m = 0) {
    return Math.abs(p.x) < this.S[0] / 2 + m && Math.abs(p.z) < this.S[1] / 2 + m;
  }
  pull(b) {
    return this.inside(b, 0.05) && b.y > -0.1 ? this.forces(b.t ?? this.now()) : null;
  }
  open(t) {
    return smooth(this.openAt, this.openAt + 0.7, t) - smooth(this.shutAt, this.shutAt + 0.7, t);
  }
  // ---------- things to look at ----------
  stage() {
    const g = this.g,
      [W, , H] = this.S,
      X = W / 2,
      D = doorsOf(this.C),
      P = this.N.paint,
      draw = (list) => new THREE.Mesh(decodeGeo(pack(list)), streetMat('matte', null));
    this.halves = [];
    for (const s of [-1, 1]) {
      const h = D.w / 2,
        list = D.z.map((z) => ({ s: 'door', c: [X + 0.045, DOOR_H / 2, z + s * h], h: [0.035, DOOR_H / 2, h], col: P.low }));
      const o = draw([
        ...D.z.map((z) => ({ c: [X + 0.045, 0.5, z + s * h], h: [0.035, 0.5, h - 0.01], col: P.low })),
        ...D.z.flatMap((z) => [-1, 1].map((k) => ({ c: [X + 0.045, 1.6, z + s * h + k * (h - 0.05)], h: [0.035, 0.75, 0.05], col: P.low }))),
        ...D.z.map((z) => ({ c: [X + 0.045, 2.25, z + s * h], h: [0.035, 0.1, h - 0.01], col: P.low })),
      ]);
      g.R.scene.add(o);
      const at = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0 };
      g.phys.addMover({
        id: 'door' + s,
        pose: (t) => {
          at.z = s * D.w * 0.96 * this.open(t);
          return at;
        },
        col: list.map((b) => ({ t: 'box', s: 'door', c: b.c, h: b.h, r: [0, 0, 0] })),
      });
      this.halves.push([o, s]);
    }
    /* what goes by outside. Every 60 m it begins again */
    const out = [];
    let r = 7;
    const rnd = () => ((r = (r * 48271) % 2147483647) / 2147483647);
    for (const s of [-1, 1])
      for (let i = 0; i < 12; i++) {
        const h = 2 + rnd() * 6,
          d = 9 + rnd() * 9,
          y = this.city === 'bangkok' ? -6 : -1.5;
        for (const k of [0, 60]) out.push({ c: [s * d, y + h / 2, i * 5 + k - 60], h: [1.5 + rnd() * 1.5, h / 2 + 1.5, 1.6 + rnd()], col: P.out[Math.floor(rnd() * 4)] });
      }
    for (let i = 0; i < 24; i++) out.push({ c: [-X - 2.6, 1.4, i * 5 - 60], h: [0.06, 2.9, 0.06], col: '#5a5f66' });
    out.push({ c: [0, -4, 0], h: [40, 0.1, 90], col: this.city === 'bangkok' ? '#5d6468' : '#7d7a62' });
    this.outside = draw(out);
    g.R.scene.add(this.outside);
    this.paint = g.place.group.children.filter((m) => m.name === 'paint');
    /* the name of the station, on the wall and over the doors */
    this.sign = this.board(3.6, 0.7);
    this.sign.position.set(X + 0.09 + GAP + DEEP - 0.02, 2.7, 1.2);
    this.sign.rotation.y = -Math.PI / 2;
    this.map = this.board(Math.min(3.4, this.S[1] * 0.5), 0.34);
    this.map.position.set(X - 0.02, DOOR_H + 0.3, D.z.length > 2 ? 0 : D.z[0]);
    this.map.rotation.y = -Math.PI / 2;
    this.dress();
    this.signs();
  }
  board(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.round(w * 220);
    c.height = Math.round(h * 220);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
    m.cv = c;
    m.tx = t;
    this.g.R.scene.add(m);
    return m;
  }
  signs() {
    const q = this.sign,
      c = q.cv,
      x = c.getContext('2d'),
      n = this.station(),
      b = this.N.built[n];
    x.fillStyle = b ? b[0] : '#5a6066';
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#fffdf6';
    x.font = `700 ${c.height * 0.5}px Bahnschrift, "DIN Alternate", "Avenir Next", Roboto, system-ui, sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(n, c.width / 2, c.height / 2, c.width * 0.92);
    q.tx.needsUpdate = true;
    this.mapped = null;
  }
  /** the line, a dot for every stop, and a light where you are. Only for looking at */
  drawMap(k) {
    const key = Math.round(k * 24);
    if (this.mapped === key) return;
    this.mapped = key;
    const { cv: c, tx } = this.map,
      x = c.getContext('2d'),
      L = [...this.ride.legs.map((l) => l.from), this.ride.legs.at(-1).to],
      n = L.length - 1,
      at = (i) => c.width * (0.9 - (0.8 * i) / n), /* the car runs the other way seen from inside */
      y = c.height * 0.72;
    x.fillStyle = '#fffdf6';
    x.fillRect(0, 0, c.width, c.height);
    x.strokeStyle = this.N.paint.low;
    x.lineWidth = c.height * 0.1;
    x.beginPath();
    x.moveTo(at(0), y);
    x.lineTo(at(n), y);
    x.stroke();
    x.textAlign = 'center';
    L.forEach((s, i) => {
      x.fillStyle = this.N.built[s] ? '#16151b' : '#fffdf6';
      x.beginPath();
      x.arc(at(i), y, c.height * (this.N.built[s] ? 0.12 : 0.07), 0, 7);
      x.fill();
      x.stroke();
      x.fillStyle = '#16151b';
      x.font = `600 ${c.height * 0.2}px Bahnschrift, "DIN Alternate", "Avenir Next", Roboto, system-ui, sans-serif`;
      x.fillText(s, at(i), c.height * 0.32, (c.width * 0.8) / n - 4);
    });
    x.fillStyle = '#ff5a1f';
    x.beginPath();
    x.arc(at(clamp(k, 0, n)), y, c.height * 0.09, 0, 7);
    x.fill();
    tx.needsUpdate = true;
  }
  // ---------- people ----------
  dress() {
    const L = this.g.locals;
    this.folk = this.ride.people.map((p) => {
      const l = L.list.find((q) => q.d.who === p);
      l.p = p;
      this.wire(l);
      return l;
    });
    this.guard = L.list.find((q) => q.d.guard) || null;
    this.who();
  }
  /** a passenger answers to the ride, not to the street */
  wire(l) {
    const p = l.p,
      think = l.think.bind(l),
      hit = l.hit.bind(l),
      face = l.drawFace.bind(l);
    l.drawFace = (dt) => {
      face(dt);
      if (p.tags.includes('asleep')) l.face.shut();
    };
    l.think = (dt) => {
      l.t += dt;
      if (l.away) return;
      if (p.tags.includes('asleep')) {
        return;
      }
      think(dt);
    };
    l.hit = (e, k) => {
      if (l.away) return;
      const again = this.t - (l.hitAt ?? -9) < 0.35;
      hit(e, k);
      if (!again) (l.hitAt = this.t), this.bother(l, true, k);
    };
    /* the third time in a minute it goes in their pocket, and here they mean it */
    l.keep = (k) => this.pocket(l, k);
  }
  wake(l) {
    if (!l.p.tags.includes('asleep')) return false;
    l.p.tags = l.p.tags.filter((q) => q !== 'asleep');
    /* and that is the end of not waking them */
    for (const o of this.goals.flat()) if (!o.done && o.q.rule.id === 'lull' && o.q.a === l.p) o.lost = 1;
    l.face.set('shock');
    l.moodT = 1.2;
    l.act(l.d.sits ? 'l_head' : 'l_arms', { t: 1, in: 0.1 });
    return true;
  }
  /** who is aboard now. They change over while the doors are shut */
  who() {
    for (const l of this.folk) l.away = !(l.p.on <= this.leg && this.leg <= l.p.off);
  }
  aboard() {
    return this.folk.filter((l) => !l.away);
  }
  beside(x, z, r = NEAR) {
    return this.aboard()
      .map((l) => [Math.hypot(l.pos.x - x, l.pos.z - z), l])
      .filter((q) => q[0] < r)
      .sort((a, b) => a[0] - b[0])
      .map((q) => q[1]);
  }
  tell(t) {
    this.log.push({ t: t.replace(/^the /, 'The '), at: this.t });
    if (this.log.length > 3) this.log.shift();
    this.drawPanel();
  }
  /** the dominoes: one person has had enough, and then the one next to them, and so on */
  bother(l, loud, k) {
    if (this.falling) return;
    const c = chain(this.ride, this.leg, l.p, loud);
    this.falling = 1;
    let T = 0.7;
    this.wake(l);
    c.who.forEach((p, i) => {
      const q = this.folk.find((f) => f.p === p);
      this.g.locals.later(T, () => {
        this.tell(c.steps[i]);
        this.wake(q);
        if (!q.over) q.act(q.d.sits ? 'l_no' : { mad: 'l_arms', joins: 'w_clap' }[p.temper] || 'l_no', { t: 1.4, in: 0.2 });
        q.mood({ mad: 'stern', annoyed: 'stern', joins: 'joy', still: 'calm' }[p.temper] || 'calm', 2.5);
        q.notice(this.g.you.a, 0.1);
      });
      T += 0.95;
    });
    this.g.locals.later(T, () => {
      this.falling = 0;
      const f = this.folk.find((q) => q.p === c.who.at(-1));
      if (c.end === 'guard') this.glance(true, c.steps.length > c.who.length ? '' : null);
      if (c.end === 'taken' && f) this.snatch(f);
      if (c.end === 'joined' && f) this.join(f);
      if (c.end === 'forgiven' && this.strikes > 0) {
        this.strikes--;
        this.tell(`${this.ride.guard.name} lets one go`);
      }
    });
  }
  // ---------- hands that take your ball ----------
  loose() {
    const k = this.g.you;
    return k.data && k.sim && (k.st === 'loose' || k.st === 'fly' || k.st === 'dribble') && !k.gift && !k.join ? k : null;
  }
  /** it is in somebody's hand now. until: when they give it back (seconds), or null for the next time the doors open */
  hold(l, k, until) {
    if (k.st === 'fly') this.g.result(k, false, 'dropped');
    k.dr = k.a.job = null;
    k.look = k.rest = null;
    k.lay(); /* out of the simulation, or your own hands would close on it */
    this.held = { l, k, d: k.data, until: until === null ? null : this.t + until, leg: this.leg };
    l.holds = null;
  }
  snatch(l) {
    const k = this.loose();
    if (!k || this.held || Math.hypot(k.sim.x - l.pos.x, k.sim.z - l.pos.z) > 4.5) return;
    this.hold(l, k, 9);
    this.tell(`${l.p.name} has your ball. ${l.p.name} has never been so happy`);
    l.mood('joy', 8);
  }
  join(l) {
    const k = this.loose();
    if (!k || this.held || Math.hypot(k.sim.x - l.pos.x, k.sim.z - l.pos.z) > 3.5) return l.clap(true);
    this.hold(l, k, 1.1);
    this.tell(`${l.p.name} joins in`);
  }
  pocket(l, k) {
    l.hits = 0;
    if (this.held || !k.data || !k.sim) return;
    this.hold(l, k, null);
    l.say('keep', 0.3);
    this.tell(`${l.p.name} puts ${k.data.name} in a pocket and does up the button. Be good until the doors open`);
  }
  heldStep() {
    const h = this.held;
    if (!h) return;
    const { l, k } = h,
      s = k.sim,
      g = this.g;
    if (k.data !== h.d || !s) return void (this.held = null);
    const p = l.palm(new THREE.Vector3());
    Object.assign(s, { x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0 });
    k.lay();
    k.stuck = 0;
    k.rest = null;
    k.ball.position.copy(p);
    if (l.away) {
      /* off with it, by mistake. They hand it in */
      this.held = null;
      return this.office(`${l.p.name} still had it in one hand when the doors opened, and off they went. They will hand it in.`);
    }
    const back = h.until === null ? this.state === 'stop' && this.leg > h.leg : this.t > h.until;
    if (!back) return;
    this.held = null;
    l.fling();
    k.lay(false);
    g.hurl(k, { x: p.x, y: p.y + 0.35, z: p.z }, 0.9);
    l.say('back');
  }
  // ---------- the guard ----------
  seat() {
    return this.guard ? this.guard.pos : { x: 0, y: this.S[2] - 1.6, z: 0 };
  }
  glance(now, say = '') {
    if (this.look) return;
    this.look = { t: now ? -0.35 : -WARN, seen: 0 };
    const n = this.ride.guard.name;
    if (say !== null) this.tell(this.ride.guard.remote ? `${n} breathes in` : `${n} looks up`);
    this.guard?.notice(this.g.you.a, now ? 0.1 : 0.3);
    this.drawPanel();
  }
  sees() {
    if (this.dark > 0.5) return false;
    const g = this.g,
      p = this.seat(),
      q = g.you.a.pos,
      k = this.loose(),
      s = k ? k.sim : q,
      l = Math.hypot(s.x - p.x, s.z - p.z);
    if (!this.inside(q, 0.3) || !k || k.rest || this.held) return false;
    /* bouncing it quietly beside you is nothing, unless they are close or know about you */
    if (k.st === 'dribble' && l > 2.8 && this.ride.guard.level < 4) return false;
    if (k.st === 'loose' && Math.hypot(k.sim.vx, k.sim.vy, k.sim.vz) < 1) return false;
    if (l > 11) return false;
    const y = p.y + 1.6,
      d = [s.x - p.x, s.y - y, s.z - p.z],
      n = Math.hypot(...d) || 1;
    return g.phys.ray(p.x, y, p.z, d[0] / n, d[1] / n, d[2] / n, n, this.now(), 0, 'crew') > n - 0.3;
  }
  guardStep(dt) {
    const L = this.look;
    if (!L) {
      if (this.state === 'go' && (this.lookT -= dt) <= 0) this.glance();
      return;
    }
    L.t += dt;
    if (L.t > 0 && !L.seen && this.sees()) {
      L.seen = 1;
      this.strike();
    }
    if (L.t > LOOK) {
      this.look = null;
      this.lookT = this.A.looks * (0.75 + Math.random() * 0.5);
      if (this.guard) this.guard.notice(null, 0.1);
      this.drawPanel();
    }
  }
  strike() {
    const G = this.ride.guard;
    this.strikes++;
    Snd.sfx.miss?.();
    this.g.fx.shake(0.15);
    const left = this.A.strikes - this.strikes;
    if (left <= 0) return this.caught();
    this.g.ui.say(G.name, left === 1 ? 'I saw that. I will see the next one too.' : G.remote ? 'We can see you.' : 'Not on here.', 3);
    this.guard?.act('l_no', { t: 1.6, in: 0.2 });
    this.drawPanel();
  }
  caught() {
    this.strikes = 0;
    if (!this.g.you.data) return;
    const by = this.ride.guard.remote ? this.aboard().find((l) => !l.p.tags.includes('child')) : null;
    this.office(
      by
        ? `${this.ride.guard.name}: “Would ${by.p.name.replace(/^The /, 'the ')} kindly hold that ball, and hand it in?” ${by.p.name} would.`
        : `${this.ride.guard.name} holds out a glove. It goes to ${this.C.lost}.`,
    );
  }
  /** to lost property. It waits there for you, in this city */
  office(why) {
    const g = this.g,
      k = g.you,
      d = k.data;
    if (!d) return;
    if (k.st === 'fly' && k.judge && !k.done) g.result(k, false, 'dropped');
    this.held = null;
    k.look = k.rest = k.dr = k.a.job = null;
    k.st = 'none';
    g.leaveBall(d);
    d.wait = { at: this.city, p: null, office: 1 };
    g.persist();
    this.tell(`${d.name} is in lost property`);
    g.openSheet(
      `<div><h2>${esc(d.name)} is in lost property</h2><div class="row">${d.thumb ? `<img src="${d.thumb}" width="150" height="150" alt="${esc(d.name)}">` : ''}</div><p>${esc(why)}</p><p>You can fetch it at the counter of any station on this line.</p><div class="row"><button class="hot" data-a="close" autofocus>Look innocent</button></div></div>`,
    );
  }
  /** what is on the shelf in this city */
  shelf() {
    return this.g.save.balls.filter((b) => b.state === 'left' && b.wait?.office && b.wait.at === this.city);
  }
  atCounter() {
    const p = this.g.you.a.pos,
      R = reachOf(this.C),
      x = this.S[0] / 2 + 0.09 + GAP + DEEP - 0.75;
    return this.state === 'stop' && p.x > x - 1.1 && p.z < -R + 3.1;
  }
  atExit() {
    const p = this.g.you.a.pos,
      R = reachOf(this.C);
    return this.last && this.state === 'stop' && p.x > this.S[0] / 2 + DEEP - 2.4 && p.z > R - 1.7;
  }
  counter() {
    const g = this.g,
      L = this.shelf(),
      e = g.openSheet(
        `<div><h2>Lost property</h2><p>${L.length ? 'A shelf, a lamp, and somebody who has seen everything.' : 'Umbrellas. Forty of them, and one shoe. No balls today.'}</p>${L.length ? `<ul class="balls">${L.map((b) => `<li>${b.thumb ? `<img src="${b.thumb}" alt="">` : ''}<div><b>${esc(b.name)}</b><p>Handed in. It has been very quiet.</p><div class="row"><button data-f="${b.id}">That one is mine</button></div></div></li>`).join('')}</ul>` : ''}<div class="row"><button class="hot" data-a="close" autofocus>Thank you</button></div></div>`,
      );
    e.querySelectorAll('[data-f]').forEach(
      (b) =>
        (b.onclick = () => {
          const d = g.save.balls.find((q) => q.id === b.dataset.f);
          if (g.save.balls.filter((q) => q.state === 'pocket').length >= 8) return void (b.textContent = 'Your scrotum is full');
          d.state = 'pocket';
          delete d.wait;
          if (!g.you.data) g.you.equip(d), (g.you.a.hold = 1);
          g.persist();
          Snd.sfx.land(8);
          g.closeSheet();
          g.ui.stamp(d.name, 'It knew you would come', 'good', 2.4);
        }),
    );
  }
  // ---------- goals ----------
  /** the ones that can be done now */
  live() {
    return this.goals.map((s) => s.find((o) => o.q.from <= this.leg && this.leg <= o.q.to)).filter((o) => o && !o.done && !o.lost);
  }
  score(o, n = 1) {
    o.n += n;
    if (o.n < o.of) return this.drawPanel();
    o.done = 1;
    this.done++;
    const late = o.q.a && this.leg === o.q.to && o.q.to < this.ride.legs.length - 1,
      pay = Math.max(1, Math.round(o.w.cheek / 2)) * (late ? 2 : 1);
    this.g.coins(pay);
    this.g.ui.stamp('Got away with it', `${o.w.title} +${pay} coin${pay > 1 ? 's' : ''}`, 'big', 3);
    Snd.sfx.land(9);
    this.drawPanel();
    if (this.goals.every((s) => s.some((q) => q.done))) this.tell('That is the whole list. Nobody will ever believe you');
  }
  /** every time your ball touches something */
  touched(k, e) {
    if (k !== this.g.you || !k.data) return;
    const tone = LOUD[e.tone] ?? 0.8,
      loud = tone * e.v * (this.noisy ? 0.4 : 1),
      by = this.inside(e, 0.2) ? this.beside(e.x, e.z) : [],
      is = (r, l) => r && l?.p === r;
    const f = (this.fly ||= { hits: new Set(), out: 0 });
    f.hits.add(e.s);
    if (e.s === 'platform' && this.state === 'stop') f.out = 1;
    /* the floor, a seat, the wall behind you: anything but a person. Not faster than anybody can count */
    const tapped = k.st === 'dribble' && !e.s.startsWith('lo_') && e.s !== k.id && !(this.t - (this.tapAt ?? -9) < 0.3);
    if (tapped) this.tapAt = this.t;
    for (const o of this.live()) {
      const { rule, a, b } = o.q,
        id = rule.id;
      if (['fullstop', 'drummer', 'holdon', 'lull'].includes(id) && tapped && by.some((l) => is(a, l))) {
        if (id === 'lull' && !a.tags.includes('asleep')) continue;
        this.score(o);
        if (id === 'holdon' && o.n % 2 === 0 && !o.done) this.tell(`${a.name}: “Hold on.”`);
      }
      if (id === 'hat' && e.p === `lo_${this.of(a)?.d.id}.hat`) this.score(o);
      if (id === 'wake' && a.tags.includes('asleep') && by.some((l) => is(a, l)) && e.v > 4 && loud > 4 && e.s !== `lo_${this.of(a)?.d.id}`) {
        this.wake(this.of(a));
        this.tell(`${a.name} wakes up and looks at ${b.name}`);
        this.score(o);
      }
      if (id === 'blame' && this.guard && (e.s === this.guard.id || e.p === this.guard.id + '.hat')) o.lit = this.t + 7;
      if (id === 'between' && e.v > 1.5) {
        const w = by.some((l) => is(a, l)) ? 0 : by.some((l) => is(b, l)) ? 1 : -1;
        if (w >= 0 && w !== o.side) (o.side = w), this.score(o);
      }
      if (id === 'custom' && e.s === custom(this.city).s && !(this.t - (o.hitAt ?? -9) < 0.25)) (o.hitAt = this.t), this.score(o);
    }
    /* a bang next to somebody is a fuss, and so is one the guard can hear */
    if (k.st === 'dribble') return;
    if (loud > 7 && by.length && !by.some((l) => e.s === l.id) && !(this.t - (this.fuss ?? -9) < 6)) {
      this.fuss = this.t;
      this.bother(by[0], true, k);
    }
    const p = this.seat();
    if (this.state === 'go' && loud * this.A.hears > 6 + Math.hypot(e.x - p.x, e.z - p.z) * 1.1 && !this.look && !(this.t - (this.heard ?? -9) < 5)) {
      this.heard = this.t;
      this.glance(true);
    }
  }
  of(p) {
    return this.folk.find((l) => l.p === p);
  }
  /** a throw came back to the hand, or didn't */
  threw(k, ok) {
    const f = this.fly;
    this.fly = null;
    if (k !== this.g.you || !f) return;
    const q = k.a.pos;
    for (const o of this.live()) {
      const { rule, a } = o.q;
      if (rule.id === 'applause' && ok && f.hits.size >= 4 && Math.hypot(a.at[0] - q.x, a.at[1] - q.z) < 6) {
        this.of(a).clap(false);
        this.score(o);
      }
      if (rule.id === 'doors' && ok && f.out && this.inside(q, 0.2) && this.station() === o.q.stop) this.score(o);
    }
  }
  goalStep() {
    const g = this.g,
      k = g.you,
      p = k.a.pos;
    for (const o of this.live()) {
      const { rule, a } = o.q;
      if (rule.id === 'blame' && o.lit > this.t && k.st === 'hand' && Math.hypot(a.at[0] - p.x, a.at[1] - p.z) < 1.5) {
        this.tell(`${this.ride.guard.name} has a word with ${a.name.replace(/^The /, 'the ')}`);
        this.guard.notice(this.of(a), 0);
        this.strikes = 0;
        this.look = null;
        this.score(o);
      }
      /* it rolls to their feet and they hand it back */
      const s = k.st === 'loose' && !this.held && k.sim;
      if (!s || Math.hypot(s.vx, s.vy, s.vz) > 2.2 || s.y > 0.5 || this.t - (o.gave ?? -9) < 3) continue;
      const near = (q, r) => Math.hypot(q.x - s.x, q.z - s.z) < r;
      if (rule.id === 'oops' && near(this.of(a).pos, 1.15) && !near(p, 0.9)) {
        o.gave = this.t;
        this.hold(this.of(a), k, 0.6);
        this.score(o);
      } else if (rule.id === 'service' && this.guard && near(this.guard.pos, 1.2) && !near(p, 1.5)) {
        o.gave = this.t;
        this.hold(this.guard, k, 1.2);
        g.ui.say(this.ride.guard.name, 'Yours, I think. Have a nice day.', 3);
        this.score(o);
      }
    }
  }
  // ---------- what is on screen ----------
  panel() {
    document.querySelector('#ride')?.remove();
    const e = (this.el = document.createElement('div'));
    e.id = 'ride';
    document.querySelector('#hud').prepend(e);
    this.drawPanel();
  }
  drawPanel() {
    if (!this.el) return;
    const G = this.ride.guard,
      A = this.A,
      L = this.ride.legs,
      open = this.live(),
      row = (s) => {
        const o = s.find((q) => q.done) || s.find((q) => q.q.from <= this.leg && this.leg <= q.q.to) || s.at(-1),
          off = !o.done && !open.includes(o),
          bye = !o.done && !off && o.q.a && this.leg === o.q.to && o.q.to < L.length - 1;
        return `<li class="${o.done ? 'done' : off ? 'off' : ''}">${esc(o.w.title)}${o.lost ? ' <i>awake now</i>' : !o.done && o.n && o.of > 1 ? ` <i>${o.n} of ${o.of}</i>` : ''}${bye ? ` <i>gets off at ${esc(L[this.leg].to)}, pays double</i>` : ''}${this.how && !o.done && !off ? `<small>${esc(o.w.how)}</small>` : ''}</li>`;
      };
    this.el.innerHTML = `<div class="todo"><b>To do, on board</b><ul>${this.goals.map(row).join('')}</ul></div><div class="eye${this.look ? (this.look.t > 0 ? ' on' : ' soon') : ''}"><b>${esc(G.name)}</b><span>${this.look ? (G.remote ? 'is listening' : 'is looking') : esc(A.word)}</span><em>${'●'.repeat(this.strikes)}${'○'.repeat(Math.max(0, A.strikes - this.strikes))}</em></div><p class="log" role="status">${this.log.map((q) => esc(q.t) + '.').join('<br>')}</p>`;
  }
  hints() {
    const h = [];
    if (this.atCounter()) h.push('<kbd>E</kbd>Lost property');
    if (this.atExit()) h.push(`<kbd>E</kbd>${this.N.then.replace(/^the /, 'The ')}`);
    if (this.trip.to && (hints.list || this.last)) h.push('<kbd>G</kbd>Skip to the airport');
    return h;
  }
  press(c) {
    const g = this.g;
    if (c === 'KeyG') {
      if (this.trip.to) this.leave();
      return true;
    }
    if (c !== 'KeyE') return false;
    if (this.atExit()) return this.leave(), true;
    if (this.atCounter() && !g.you.join) return this.counter(), true;
    return false;
  }
  leave() {
    if (this.held) return void this.tell(`${this.held.l.p.name} still has your ball`);
    const to = this.trip.to || Object.keys(LINES).find((c) => c !== this.city);
    this.g.setOff(to, () => {
      next = null;
      document.querySelector('#ride')?.remove();
      return this.g.travel(to);
    });
  }
  // ---------- every frame ----------
  frame(dt) {
    const g = this.g,
      now = this.now(),
      k = g.you,
      p = k.a.pos,
      D = doorsOf(this.C),
      X = this.S[0] / 2;
    this.t += dt;
    /* H is the game's own key for help, and here it also says how each goal is done */
    if (this.how !== hints.list) (this.how = hints.list), this.drawPanel();
    if (this.state === 'stop') {
      const inDoor = p.x > X - 0.55 && p.x < X + 0.6 && D.z.some((z) => Math.abs(p.z - z) < D.w + 0.1),
        ball = k.sim && k.st !== 'hand' && !this.inside(k.sim) && k.sim.y > -0.3 && k.data,
        out = !this.inside(p, 0.1) || inDoor;
      /* they wait for you, and for nobody else. A ball still outside is your own problem, but not in the first second */
      if (!this.last && !out && this.shutAt > 1e8) {
        this.ready = (this.ready || 0) + dt;
        const wait = this.at === 0 ? 1.6 : (this.N.built[this.station()] ? WAIT : 5) - Math.min(4, now - this.t0);
        if (this.ready > Math.max(1.2, wait) && !(ball && this.ready < 7)) {
          this.shutAt = now + 1.5;
          Snd.sfx.tick();
          this.tell('The doors are closing');
        }
      } else if (out && this.shutAt > now) (this.shutAt = 1e9), (this.ready = 0);
      if (now > this.shutAt + 0.8) this.setOff(now);
    } else if (this.state === 'go') {
      const L = this.ride.legs[this.leg],
        u = now - this.t0,
        [fx, fz] = this.forces(now);
      this.v = u < RAMP ? SPEED * u : u > L.secs - RAMP * (SPEED / STOP) ? Math.max(0, (L.secs - u) * STOP) : SPEED * RAMP;
      this.km += this.v * dt * 3;
      const m = u / L.secs;
      this.noisy = L.tag === 'loud' && m > 0.4 && m < 0.8;
      this.dark = damp(this.dark, L.tag === 'dark' && m > 0.42 && m < 0.66 ? 1 : 0, 6, dt);
      if (m > 0.4 && !this.told) (this.told = 1), this.tell(L.what[0].toUpperCase() + L.what.slice(1));
      /* what lies still doesn't, when the floor moves */
      if (k.rest && k.rest === k.sim && this.inside(k.sim) && Math.hypot(fx, fz) > 0.6) {
        k.rest = null;
        k.lay(false);
        k.look && (k.look.still = 0);
        k.sim.vx = fx * 0.15;
        k.sim.vz = fz * 0.15;
      }
      if (u >= L.secs) this.arrive(now);
    }
    /* once, a moment after the doors shut: new faces */
    if (this.swap && now > this.swap) (this.swap = 0), this.who(), this.drawPanel();
    const o = this.open(now);
    for (const [m, s] of this.halves) m.position.z = s * D.w * 0.96 * o;
    const near = this.state === 'stop' ? 1 : 0,
      u = now - this.t0,
      T = this.state === 'go' ? this.ride.legs[this.leg].secs : 0;
    const show =
      near || u < 1.4 || u > T - 1.6;
    for (const m of this.paint) m.visible = show;
    this.sign.visible = show;
    this.outside.position.z = this.km % 60;
    this.outside.updateMatrixWorld?.();
    this.drawMap(this.state === 'go' ? this.leg + clamp(u / T) : this.at);
    g.R.u.uExpo.value = g.cf.expo * (1 - 0.72 * this.dark);
    this.heldStep();
    this.fell();
    this.goalStep();
    this.guardStep(dt);
    if (this.log[0] && this.t - this.log[0].at > 9) this.log.shift(), this.drawPanel();
    const key = `${this.look ? (this.look.t > 0 ? 2 : 1) : 0}`;
    if (key !== this.eye) (this.eye = key), this.drawPanel();
  }
  setOff(now) {
    const k = this.g.you;
    this.state = 'go';
    this.leg = this.at;
    this.t0 = now;
    this.told = 0;
    this.ready = 0;
    this.swap = now + 0.1;
    this.lookT = this.A.looks * (0.6 + Math.random() * 0.6);
    this.fuss = this.t;
    if (k.data && k.sim && k.st !== 'hand' && !this.inside(k.sim, 0.15) && !this.held)
      this.office(`The doors closed, and it was on the wrong side of them. It watched you go. Somebody picked it up before the ${this.C.ride} was out of sight.`);
    this.drawPanel();
  }
  arrive(now) {
    this.state = 'stop';
    this.at++;
    this.t0 = this.openAt = now;
    this.shutAt = 1e9;
    this.ready = 0;
    this.v = this.dark = 0;
    this.noisy = false;
    this.look = null;
    this.signs();
    const n = this.station(),
      b = this.N.built[n];
    PLACES[this.g.place.name].from = `${n}, ${this.C.title}`;
    Snd.sfx.tick();
    this.tell(n + (b ? `. ${b[1].replace(/\.$/, '')}` : ''));
    if (this.last) {
      this.g.ui.stamp(n, `Change here for ${this.N.then}`, 'big', 4);
      if (this.g.you.data) this.g.wishEvent(this.g.you.data, { type: 'rode', place: this.city });
    }
    this.drawPanel();
  }
  /** out of the window, or down between the train and the platform: for good */
  fell() {
    const g = this.g,
      k = g.you,
      s = k.sim;
    if (!s || !k.data || this.held || !['fly', 'loose', 'dribble'].includes(k.st)) return;
    const X = this.S[0] / 2,
      hole = openWindow(this.C);
    if (hole && s.x < -X - 0.3) return this.lose(k, 'window');
    if (s.y < -0.35) return this.lose(k, 'gap');
  }
  lose(k, how) {
    k.dr = k.a.job = null;
    k.look = k.rest = null;
    this.g.gone(k, how);
  }
}

/** for tests: the next trip will be exactly this one */
export const plan = (t) => (next = t);
// ---------- hooks for the rest of the game ----------
export const Transit = {
  /** leave town: by the line, if there is one, or straight to the airport */
  depart(to) {
    const city = this.save.at;
    if (!LINES[city] || to === 'chapel' || PLACES[to]?.through || this.transit || this.net?.room || this.match || to === city) return this.travel(to);
    const N = LINES[city];
    this.openSheet(
      `<div><h2>To ${esc(PLACES[to].title)}</h2><p>${esc(N.from)} to ${esc(N.to)}, and then ${esc(N.then)}.</p><div class="row"><button class="hot" data-a="ride" autofocus>${esc(N.board)}</button><button data-a="skip">Skip to the airport</button></div><button class="txt" data-a="close">Stay a bit</button></div>`,
      {
        ride: () => {
          next = { city, to, seed: 1 + Math.floor(Math.random() * 1e6) };
          this.travel(lineId(city));
        },
        skip: () => this.travel(to),
      },
    );
  },
};
