// A whole online game in one process, for tests: any number of computers, a pretend network, pretend people, and a clock of its own.
import fs from 'node:fs';
import { Physics } from '../game/js/physics.js';
import { PLACES } from '../game/js/places.js';
import { Sim } from '../game/js/sim/sim.js';
import { MAXP } from '../game/js/sim/state.js';
import { wakeDogs } from '../game/js/sim/dogs.js';
import { BTN, pack } from '../game/js/sim/input.js';
import { catchDist, catchOf } from '../game/js/sim/throw.js';
import { OnlineSession } from '../game/js/net/rollback.js';
import { Rules } from '../game/js/net/rules.js';
import { BadNet } from '../game/js/net/transport.js';
import { Room } from '../game/js/net/room.js';
import { T, GROUPS } from '../game/js/tuning.js';
import { SIGS, sigIndex } from '../game/js/sim/signature.js';
import { use as useCast } from '../game/js/net/cast.js';
// On real computers everybody has their own table of numbers. Here all sessions share one process, so give each its own: whenever a
// session does something, its numbers are put in place first, and the normal ones after.
{
  const P = OnlineSession.prototype,
    tables = new WeakMap(),
    fields = [];
  let now = null;
  const read = () => fields.map(([g, k]) => T[g][k]),
    put = (l) => fields.forEach(([g, k], i) => (T[g][k] = l[i]));
  for (const m of [
    'advance',
    'packet',
    'message',
    'issue',
    'ask',
    'addPeer',
    'dropPeer',
    'promote',
    'settle',
    'follow',
    'merge',
    'close',
    'onTuned',
  ]) {
    const f = P[m];
    if (!f) throw new Error('no ' + m);
    P[m] = function (...a) {
      if (now === this) return f.apply(this, a);
      if (m === 'onTuned') return; // a slider on somebody else's computer
      if (!fields.length)
        for (const [g, G] of Object.entries(GROUPS))
          if (G.sim) for (const k of Object.keys(G.fields)) fields.push([g, k]);
      const was = now,
        old = read();
      now = this;
      put(tables.get(this) || old);
      try {
        return f.apply(this, a);
      } finally {
        tables.set(this, read());
        now = was;
        put(old);
      }
    };
  }
}
// the small old town, which is quick. TOWN=big: the one people play in, with the 802 and the cable car, which wait for them
// TOWN=snow: the garden of the snow house, with the two dogs
const big = process.env.TOWN === 'big',
  snow = process.env.TOWN === 'snow';
export const place = snow
  ? await (await import('./mapfile.mjs')).readPlace('snowhouse')
  : big
    ? await (await import('./mapfile.mjs')).readPlace('valparaiso')
    : JSON.parse(fs.readFileSync(new URL('../game/data/valparaiso.json', import.meta.url)));
export const cf = snow ? PLACES.snowhouse : PLACES.valparaiso;
// the garden takes a lot of memory: one for all, but everybody has their own moving things in it
const garden = snow && new Physics(place, cf);
/** the middle of where people play, and where each of them starts */
const HOME = snow ? [27, 9] : [0, 0];
export const spot = (slot) => {
  const row = Math.floor(slot / 8),
    x = HOME[0] + (slot % 8) * 1.2 - 4,
    z = HOME[1] + 1 + (slot % 2) + row * 1.6;
  return { x, y: snow ? garden.ground(x, 2, z, 0, 'crew') : 0, z, yaw: 3 };
};
export const IDS = Array.from({ length: MAXP }, (_, i) => 'p' + i);
// characters made up for the tests, at least one for each signature move
export const FOLK = Array.from({ length: Math.max(3, SIGS.length - 1) }, (_, i) => ({
  id: 'f' + i,
  stats: { arm: 5 + (i % 3), aim: 7 - (i % 3), hands: 6, speed: 4 + (i % 4), jump: 8 - (i % 4), spin: 6 },
  sig: SIGS[1 + (i % (SIGS.length - 1))].id,
  look: { body: { height: [1.6, 1.74, 1.05, 1.86][i % 4] } }, // a small child throws from over their head
}));
useCast(FOLK);
// one good catch fills the meter, or a few seconds of play would never see a signature move
for (const k of ['clean', 'perfect', 'snatched', 'parkour', 'parkourMax']) T.sig[k] = 1;
export const SPEC = { r: 0.045, e: 0.88, ex: 0.6 };
/** everybody has another special ball, so that all eight are played with */
export const specFor = (n) => ({ ...SPEC, kind: 1 + (n % 8), lvl: (n % 3) / 2 });
export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const newSim = () => {
  const phys = snow ? Object.assign(Object.create(garden), { movers: [], clocks: [] }) : new Physics(place, cf);
  for (const i of IDS) phys.surf[i] = { label: i, mat: 'body', call: false, risk: 2 };
  if (big) phys.life = place.life(phys, { ...place, col: [...place.col] });
  const sim = new Sim(phys, {
    ids: IDS,
    clamp: cf.walk,
    respawn: cf.respawn,
    floorY: Math.max(-14, cf.seaY - 2),
    t0: big ? 28 : 5,
  }); // the 802 comes at 34
  wakeDogs(sim, cf.dogs);
  return sim;
};
const VOLLEY = sigIndex('volley');
/** plays roughly the way a person does: runs about with the mouse moving, stops, winds up, throws at the wall, runs under it, catches */
export class Bot {
  constructor(seed) {
    this.r = rng(seed);
    this.yaw = this.r() * 6;
    this.want = this.yaw;
    this.t = 0;
    this.next = 0.5 + this.r();
    this.hold = 0;
    this.go = [0, 0];
    this.up = this.down = 0;
    this.fast = true;
    this.aim = snow ? this.wall() : [0, 2, -7];
    this.lazy = snow; // leaves a ball that lies about to the dogs
  }
  /** somewhere on the wall of the house, or here on the ground some way off */
  wall() {
    const r = this.r;
    if (snow) return [HOME[0] + r() * 14 - 7, 0.2, HOME[1] + r() * 10 - 5];
    return [r() * 8 - 4, 1 + r() * 3, -7];
  }
  input(s, dt) {
    const p = s.sim.players[s.slot],
      b = s.sim.balls[s.slot],
      r = this.r;
    this.t += dt;
    let k = 0,
      mz = 0;
    const face = (x, z) => (this.want = Math.atan2(x - p.x, z - p.z));
    // letters: say what you are going to hit, and copy others from where they stood
    const g = s.rules?.s;
    if (g?.mode === 'horse' && g.turn === s.slot && b.mode === 1 && !this.hold) {
      if (g.phase === 'set' && !g.call && this.seen && this.t > (this.asked || 0) + 1) {
        this.asked = this.t;
        s.ask({ type: 'call', call: { hits: [this.seen] } });
      }
      if (g.phase === 'copy' && Math.hypot(g.spot[0] - p.x, g.spot[2] - p.z) > 1) {
        this.go = [g.spot[0], g.spot[2]];
        this.next = this.t + 0.2;
      }
    }
    // Top Shot: say what you are going to hit, or just throw; then ask to be taken back if you wander off
    if (g?.mode === 'top' && b.mode === 1 && !this.hold) {
      if (g.phase === 'set' && this.seen && this.r() < 0.3 && this.t > (this.asked || 0) + 1) {
        this.asked = this.t;
        s.ask({ type: 'call', call: { hits: [this.seen] } });
      }
      // stands where they were put, and throws at what was called
      if (g.phase === 'copy' && !g.top.done[s.slot]) {
        this.go = [p.x, p.z];
        this.next = Math.min(this.next, this.t + 0.5);
        if (this.t > (this.asked || 0) + 3) {
          this.asked = this.t;
          s.ask({ type: 'spot' });
        }
      }
    }
    const far = (x, z) => Math.hypot(x - p.x, z - p.z);
    if (b.mode === 1 && p.sigOn && r() < 0.05) k |= BTN.ABILITY; // pinball: mark this place
    if (b.sigR || b.sig ? b.sigR !== VOLLEY && r() < 0.06 : b.mode === 1 && p.meter >= 1 && !p.sigOn && r() < 0.2)
      k |= BTN.SIG;
    if (this.lazy && b.mode === 5) {
      // a dog has it: walk about, and now and then ask for it or call it back
      if (far(...this.go) < 0.8 || r() < 0.01) this.go = [HOME[0] + r() * 15 - 7.5, HOME[1] + r() * 13 - 6];
      face(...this.go);
      mz = 1;
      if (r() < 0.003) this.ask = 0.5 + r();
      if ((this.ask = (this.ask || 0) - dt) > 0) k |= BTN.USE;
      if (r() < 0.002) k |= BTN.RECALL;
    } else if (this.lazy && (b.mode === 2 || (b.mode === 3 && !b.tossed)) && s.sim.dogs[0].on) {
      mz = 0;
    } else if (b.mode >= 2) {
      if (r() < 0.08) this.press = !this.press; // tap the ability, or hold it for a while
      if (this.press) k |= BTN.ABILITY;
      this.hold = 0;
      if (far(b.x, b.z) > 0.7) {
        face(b.x, b.z);
        mz = 1;
      }
      // a volley is for a ball in reach, and instead of a catch
      const kick = b.sigR === VOLLEY && !b.tossed,
        near = catchDist(p, b);
      if (kick) {
        // on purpose: press when it will be close enough by the time the press counts, a few ticks from now
        const h = ((s.delay || 0) + 1) / 60,
          there = { ...b, x: b.x + b.vx * h, y: b.y + b.vy * h - 5 * h * h, z: b.z + b.vz * h };
        if ((b.n || b.tt > 0.4) && catchDist(p, there) < catchOf(p.sHands).reach + T.sig.volleyMore - 0.1)
          this.kick = !this.kick; // pressed, let go, pressed again
        else this.kick = false;
        if (this.kick) k |= BTN.SIG;
      } else if (near < 0.9 && r() < 0.5) k |= BTN.CATCH;
      if (r() < 0.05) this.aim = this.wall(); // some moves go where you point now, not where you threw
    } else if (this.hold > 0) {
      this.hold -= dt;
      face(this.aim[0], this.aim[2]);
      if (this.hold > 0) k |= BTN.THROW;
      else this.next = this.t + 0.8 + r() * 2;
    } else if (this.t > this.next && b.mode === 1) {
      this.hold = snow ? 0.15 + r() * 0.35 : 0.35 + r() * 0.6;
      this.aim = this.wall();
      k |= BTN.THROW;
    } else {
      if (far(...this.go) < 0.8 || r() < 0.004) this.go = [HOME[0] + r() * 15 - 7.5, HOME[1] + r() * 13 - 6];
      face(...this.go);
      mz = 1;
      // parkour: sprint about, jump and hold it, slide, and run along any wall that is near
      if (r() < 0.02) this.fast = r() < 0.8;
      if (this.fast) k |= BTN.SPRINT;
      if (r() < 0.02) this.up = 0.1 + r() * 0.4;
      if (r() < 0.012) this.down = 0.3 + r() * 0.5;
      const w = s.sim.phys.near(p.x, p.y + 1, p.z, s.sim.t, 'crew');
      if (w.d < 0.75 && Math.abs(w.ny) < 0.3) {
        const way = Math.sign(p.vx * w.nz - p.vz * w.nx) || 1, // on along it, leaning in a little
          x = w.nz * way - w.nx * 0.35,
          z = -w.nx * way - w.nz * 0.35;
        if (Math.hypot(p.vx, p.vz) > 3) {
          face(p.x + x, p.z + z);
          if (r() < 0.12) this.up = 0.3;
        }
      }
      if ((this.up -= dt) > 0) k |= BTN.JUMP;
      if ((this.down -= dt) > 0) k |= BTN.SLIDE;
      if (r() < 0.02) k |= BTN.CATCH;
    }
    let d = (this.want - this.yaw) % 6.283185307179586;
    if (d > Math.PI) d -= 6.283185307179586;
    if (d < -Math.PI) d += 6.283185307179586;
    this.yaw += Math.max(-5 * dt, Math.min(5 * dt, d));
    return pack({
      b: k,
      mz,
      mx: 0,
      yaw: this.yaw,
      pitch: 0.05 + 0.02 * Math.sin(this.t),
      aim: { x: this.aim[0] + 0.1 * Math.sin(this.t * 3), y: this.aim[1], z: this.aim[2] },
    });
  }
}
export class Table {
  /** o: { peers, ping, jitter, loss, twice, seed, fps } */
  constructor(o) {
    this.o = o;
    this.t = 1000;
    this.net = new BadNet(o, () => this.t);
    this.r = rng((o.seed || 1) * 77);
    this.seats = [];
    this.truth = new Map(); // tick -> hash, from whoever said so first
    this.wrong = 0;
    this.compared = 0;
    this.sit(0);
    for (let i = 1; i < o.peers; i++) this.sit(i);
  }
  seat(slot, host) {
    const drift = 1 + (this.r() - 0.5) * 4e-4, // no two clocks agree
      off = this.r() * 1e5,
      q = {
        slot,
        bot: new Bot(slot * 13 + (this.o.seed || 1)),
        links: new Map(),
        next: this.t + this.r() * 16,
        events: [],
        log: [],
      };
    q.clock = () => this.t * drift + off;
    q.rules = new Rules({ surf: place.surf, place, cf });
    q.s = new OnlineSession(newSim(), {
      slot,
      host,
      clock: q.clock,
      rules: q.rules,
      safe: cf.safe,
      send: (to, a) => q.links.get(to)?.send(a),
      tell: (to, m) => q.links.get(to)?.tell(m),
    });
    q.s.measure = true;
    q.s.onCheck = (c) => {
      const h = this.truth.get(c.tick);
      if (h === undefined) this.truth.set(c.tick, c.hash);
      else {
        this.compared++;
        if (h !== c.hash) this.wrong++;
      }
    };
    q.s.on((e, sure) => q.events.push([e, sure, q.s.cur]));
    this.seats[slot] = q;
    return q;
  }
  join(slot) {
    return {
      ...spot(slot),
      spec: specFor(slot + (this.o.seed || 0)),
      pick: this.o.picks?.[slot] || this.o.pick || FOLK[(slot + (this.o.seed || 0)) % FOLK.length].id,
    };
  }
  link(a, b) {
    const [x, y] = this.net.pair(this.o.each?.[b.slot]);
    for (const [q, l, o] of [
      [a, x, b],
      [b, y, a],
    ]) {
      l.onpacket = (d) => q.s.packet(o.slot, d);
      l.onmessage = (m) => q.s.message(o.slot, m);
      q.links.set(o.slot, l);
    }
  }
  sit(slot) {
    const q = this.seat(slot, slot === 0);
    if (!slot) return q.s.addPeer(0, this.join(0));
    this.link(this.seats[0], q);
    q.s.connect(0);
    this.seats[0].s.addPeer(slot, this.join(slot));
  }
  /** play for some seconds. each(seat): called after each frame of somebody */
  run(sec, each) {
    const end = this.t + sec * 1000,
      f = 1000 / (this.o.fps || 60);
    while (this.t < end) {
      let q = null;
      for (const s of this.seats) if (s && !s.off && (!q || s.next < q.next)) q = s;
      this.t = Math.max(this.t, q.next);
      this.net.pump();
      // frames are never quite even, and now and then one takes far too long
      const late = this.r() < 0.004 ? 60 + this.r() * 80 : 0;
      q.next += f + (this.r() - 0.5) * 3 + late;
      const i = [];
      i[q.slot] = q.still ? pack({}) : q.bot.input(q.s, f / 1000);
      q.s.advance(f / 1000, i);
      each?.(q);
    }
  }
}
/** the same with everything above the session as well: rooms, seats, leaving, coming back, a new host */
export class Party {
  constructor(o) {
    this.o = o;
    this.t = 1000;
    this.net = new BadNet(o, () => this.t);
    this.r = rng((o.seed || 1) * 77);
    this.guests = [];
    this.n = 0;
    this.truth = new Map();
    this.wrong = this.compared = 0;
    this.spares = new Map();
    this.host = this.person(true);
    for (let i = 1; i < o.peers; i++) this.person(false);
  }
  person(host, token) {
    const n = this.n++,
      off = this.r() * 1e5,
      q = { n, bot: new Bot(n * 13 + (this.o.seed || 1)), next: this.t + this.r() * 16, events: [], said: [] };
    q.clock = () => this.t + off;
    q.room = new Room({
      host,
      token,
      mode: this.o.mode || 'free',
      size: this.o.size,
      roam: this.o.roam,
      clock: q.clock,
      rand: () => 'token' + this.r(),
      me: {
        name: 'Person ' + n,
        pick: FOLK[n % FOLK.length].id,
        spec: this.o.mode === 'catch' ? SPEC : specFor(n + (this.o.seed || 0)),
        ball: { name: 'Ball ' + n, kind: 'swirl', trait: 'true', col: ['#ff0000', '#00ff00', '#0000ff'] },
        people: this.o.people?.(n),
      },
      behind: this.o.behind,
      seasonOf: this.o.seasonOf,
      season: this.o.season,
      place: this.o.place,
      load: async () => {
        await this.o.slow?.(n); // a slow computer
        return {
          sim: newSim(),
          rules: new Rules({
            surf: place.surf,
            place,
            cf,
            phys: { movers: this.o.drives ? [{ col: [{ s: 'ground' }] }] : [] },
          }),
          digest: this.o.digest?.(n) || 'same',
          safe: cf.safe,
          spawn: spot,
        };
      },
      spare: this.o.spare === false ? undefined : (slot, signal) => this.spare(q, slot, signal),
      again: async () => {
        if (this.o.again === false || !this.host.room.hosting || this.host.off || q.cut) return null;
        return this.wire(q);
      },
    });
    q.room.on((what, d) => {
      q.said.push([what, d]);
      if (what === 'session') {
        q.s = d;
        d.on((e, sure) => {
          q.events.push([e, sure]);
          if (sure && e.type === 'hit' && e.slot === d.slot && place.surf[e.e.s]?.call) q.bot.seen = e.e.s;
        });
        d.onCheck = (c) => {
          const h = this.truth.get(c.tick);
          if (h === undefined) this.truth.set(c.tick, c.hash);
          else {
            this.compared++;
            if (h !== c.hash) this.wrong++;
          }
        };
      }
    });
    this.guests.push(q);
    if (!host) q.room.link(this.wire(q));
    return q;
  }
  wire(q) {
    const [a, b] = this.net.pair();
    q.ends = [a, b];
    this.host.room.link(a);
    return b;
  }
  /** a stand-in for a WebRTC link that is arranged by passing messages through the host */
  spare(q, slot, signal) {
    const l = { open: false, onpacket() {}, onmessage() {}, onclose() {}, send() {}, tell() {}, close() {} };
    const join = (e) => {
      Object.assign(l, { send: e.send, tell: e.tell, close: e.close, open: true });
      e.onpacket = (a) => l.onpacket(a);
      e.onmessage = (m) => l.onmessage(m);
      e.onclose = (w) => ((l.open = false), l.onclose(w));
      (q.wires ||= []).push(e);
    };
    l.hear = (m) => {
      if (typeof m?.id !== 'string') return;
      const e = this.spares.get(m.id);
      if (!e) return;
      join(e);
      signal({ answer: 1 });
    };
    if (slot === q.room.deputy) {
      const [a, b] = this.net.pair(),
        id = 'w' + this.n++ + this.r();
      this.spares.set(id, b);
      join(a);
      signal({ id });
    }
    return l;
  }
  /** pull the plug: no goodbye */
  kill(q) {
    q.off = true;
    for (const e of [...(q.ends || []), ...(q.wires || [])]) e.stuck = true;
    if (q === this.host) for (const g of this.guests) for (const e of g.ends || []) e.stuck = true;
  }
  async run(sec, each) {
    const end = this.t + sec * 1000;
    while (this.t < end) {
      let q = null;
      for (const s of this.guests) if (!s.off && (!q || s.next < q.next)) q = s;
      this.t = Math.max(this.t, q.next);
      this.net.pump();
      q.next += 16.7 + (this.r() - 0.5) * 3;
      const s = q.room.session;
      if (s) {
        const i = [];
        i[s.slot] = q.still || !s.ready ? pack({}) : q.bot.input(s, 1 / 60);
        s.advance(1 / 60, i);
        each?.(q);
      }
      if (!((q.k = (q.k || 0) + 1) % 6)) q.room.tick();
      await null;
    }
  }
}
