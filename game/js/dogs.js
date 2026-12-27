// Dogs that live in a place: what they want, who they like, and what they do with a ball. Their bodies are in dogrig.js.
// A place turns them on with `dogs: { file, yard, seed, barks, perches, list }`, see `Dogs` below. They never keep or lose a ball, and nothing hurts them.
//   bold   chases at full speed and runs out of breath, steals the ball, barks at birds and at dogs down the street
//   shy    slips behind somebody at a loud noise, comes back for a cuddle, and plays only when it is clearly a game
import { THREE } from './render.js';
import { DogRig } from './dogrig.js';
import { MATS } from './physics.js';
import { traitOf } from './ball.js';
import * as Snd from './audio.js';
import { clamp, damp, lerp, pick, angleDiff } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  UP = V(0, 1, 0),
  rnd = (a, b) => a + Math.random() * (b - a),
  flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  WHITE = ['#ffffff', '#e6eefb', '#d3e0f4'];
// ---------- where they can go: a grid laid over the yard once, from the ground outwards, so everything on it can be reached ----------
const CELL = 0.36;
class Yard {
  constructor(g, d) {
    const [x0, z0] = d.yard.reduce((a, r) => [Math.min(a[0], r[0]), Math.min(a[1], r[2])], [1e9, 1e9]),
      ok = (x, z) => d.yard.some((r) => x >= r[0] && x <= r[1] && z >= r[2] && z <= r[3]),
      seen = new Map();
    Object.assign(this, { x0, z0, seen });
    const ph = g.phys,
      p = V(),
      test = (x, z, y) => {
        if (!ok(x, z)) return null;
        const h = ph.ground(x, y + 0.5, z, 0, 'crew');
        if (Math.abs(h - y) > 0.31) return null;
        p.set(x, h, z);
        g.cf.walk(p);
        if (Math.hypot(p.x - x, p.z - z) > 0.02) return null;
        return ph.near(x, h + 0.3, z, 0, 'crew').d < 0.2 ? null : h;
      };
    const [sx, sy, sz] = d.seed,
      s = this.key(sx, sz),
      Q = [s],
      h0 = ph.ground(sx, sy + 0.6, sz, 0, 'crew');
    seen.set(s, { k: s, ...this.at(s), y: h0, n: [] });
    while (Q.length) {
      const a = seen.get(Q.pop());
      for (let i = 0; i < 8; i++) {
        const dx = [1, 0, -1, 0, 1, -1, -1, 1][i],
          dz = [0, 1, 0, -1, 1, 1, -1, -1][i],
          k = a.k + dx + dz * 4096;
        let b = seen.get(k);
        if (b === undefined) {
          const q = this.at(k),
            y = test(q.x, q.z, a.y);
          if (y === null) continue;
          b = { k, ...q, y, n: [] };
          seen.set(k, b);
          Q.push(k);
        }
        if (Math.abs(b.y - a.y) > 0.31 || a.n.includes(b)) continue;
        a.n.push(b);
        b.n.push(a);
      }
    }
    this.all = [...seen.values()].filter((n) => n.n.length > 2);
  }
  key(x, z) {
    return Math.round((x - this.x0) / CELL) + 4 + (Math.round((z - this.z0) / CELL) + 4) * 4096;
  }
  at(k) {
    return { x: this.x0 + ((k % 4096) - 4) * CELL, z: this.z0 + (Math.floor(k / 4096) - 4) * CELL };
  }
  node(x, z) {
    return this.seen.get(this.key(x, z));
  }
  /** the closest place a dog can stand */
  close(x, z, max = 1e9) {
    let b = this.node(x, z),
      m = max * max;
    if (b) return b;
    for (const n of this.all) {
      const l = (n.x - x) ** 2 + (n.z - z) ** 2;
      if (l < m) (m = l), (b = n);
    }
    return b;
  }
  path(a, b) {
    const open = [a],
      from = new Map([[a, null]]),
      g = new Map([[a, 0]]),
      f = new Map([[a, flat(a, b)]]);
    const less = (i, j) => f.get(open[i]) < f.get(open[j]),
      swap = (i, j) => ([open[i], open[j]] = [open[j], open[i]]);
    while (open.length) {
      const c = open[0],
        e = open.pop();
      if (open.length) {
        open[0] = e;
        for (let i = 0; ; ) {
          let m = i;
          for (const j of [2 * i + 1, 2 * i + 2]) if (j < open.length && less(j, m)) m = j;
          if (m === i) break;
          swap(i, m);
          i = m;
        }
      }
      if (c === b) break;
      for (const n of c.n) {
        const w = g.get(c) + flat(c, n) + Math.abs(n.y - c.y) + (n.n.length < 7 ? 0.35 : 0);
        if (w >= (g.get(n) ?? 1e9)) continue;
        const had = f.has(n) && open.includes(n);
        g.set(n, w);
        f.set(n, w + flat(n, b));
        from.set(n, c);
        let i = had ? open.indexOf(n) : open.push(n) - 1;
        while (i && less(i, (i - 1) >> 1)) swap(i, (i - 1) >> 1), (i = (i - 1) >> 1);
      }
    }
    const P = [];
    for (let c = from.has(b) ? b : null; c; c = from.get(c)) P.unshift(c);
    return P;
  }
  clear(a, b) {
    const l = flat(a, b),
      n = Math.ceil(l / 0.2);
    for (let i = 1; i < n; i++) if (!this.node(lerp(a.x, b.x, i / n), lerp(a.z, b.z, i / n))) return false;
    return true;
  }
}
// ---------- one dog ----------
class Dog {
  constructor(D, d, mesh) {
    const g = D.g;
    Object.assign(this, {
      D,
      g,
      d,
      bold: d.kind === 'bold',
      wind: 1,
      trust: 0.35,
      do: null,
      t: 0,
      path: null,
      goal: null,
      want: 0,
      stuck: 0,
      quiet: 0,
      steps: 0,
      wet: 0,
      wary: 0,
      calm: 3,
      jt: 0,
      bt: 0,
      sees: 0,
    });
    const r = (this.rig = new DogRig(g.R, mesh, d.look)),
      n = D.yard.close(...d.at);
    r.floor = (x, y, z) => g.phys.ground(x, y + 0.45, z, g.phys.now, 'crew');
    r.place(n.x, n.y, n.z, rnd(0, 6));
    r.onstep = (p, l, yaw) => this.step1(p, l, yaw);
    this.top = d.look.legs || (this.bold ? 5.2 : 5.6);
    g.phys.surf[d.id] ||= { label: d.name, mat: 'cloth', call: false, risk: 0 };
    this.at = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0 };
    const H = r.J.waist.y * r.size;
    g.phys.addMover({
      id: d.id,
      crew: true,
      pose: () => Object.assign(this.at, { x: r.pos.x, y: r.pos.y, z: r.pos.z, yaw: r.yaw }),
      col: [
        { t: 'cyl', s: d.id, c: [0, H, 0.1], r: 0.12, h: H * 0.5 },
        { t: 'cyl', s: d.id, c: [0, H, -0.13], r: 0.12, h: H * 0.5 },
      ],
    });
    this.set('idle', 2);
  }
  get pos() {
    return this.rig.pos;
  }
  set(n, t = 4, o = {}) {
    this.do = { n, t, a: 0, ...o };
    this.rig.extra = {};
    this.rig.airOf = null;
    this.path = null;
    this.want = 0;
    this.stuck = 0;
  }
  /** sounds come from where the dog is */
  voice(k, v = 0.5) {
    const c = this.g.R.cam,
      d = V().copy(this.pos).sub(c.position),
      l = d.length();
    if (l < 24)
      Snd.dog(k, v / (1 + l * 0.22), d.normalize().dot(V(1, 0, 0).applyQuaternion(c.quaternion)), this.d.voice || 1);
  }
  woof(v = 0.5) {
    if (this.bt > 0) return;
    this.bt = rnd(0.3, 0.75);
    this.rig.bark = 1;
    this.voice('bark', v);
    this.breath(0.16);
    this.D.heard(this);
  }
  breath(s = 0.09) {
    const r = this.rig;
    if (r.near > 9) return;
    this.g.fx.puff(
      r.headPoint(0, -0.02, 0.18),
      V(Math.sin(r.yaw) * 0.4, 0.3, Math.cos(r.yaw) * 0.4),
      1,
      s,
      '#ffffff',
      0.16,
    );
  }
  step1(p, l, yaw) {
    this.steps++;
    if (!this.snow) return;
    this.D.print(p, yaw, this.rig.size * (l.front ? 1 : 0.9) * (this.d.look.paw || 1));
    if (this.rig.v > 2.4 && this.rig.near < 14)
      this.g.fx.spray(
        p,
        V(-Math.sin(yaw) * 0.5, 1, -Math.cos(yaw) * 0.5),
        this.deep ? 7 : 3,
        this.deep ? 1.8 : 1.1,
        WHITE,
        0.018,
        0.7,
        0.5,
      );
    if (this.rig.near < 6 && this.steps % 2) this.voice('huff', 0.03);
  }
  /** go somewhere. True when there */
  go(to, v, stop = 0.35) {
    const r = this.rig,
      p = this.pos;
    if (!this.goal || flat(this.goal, to) > 0.6 || !this.path) {
      if (this.D.busy) return false;
      this.D.busy = 1;
      const a = this.D.yard.close(p.x, p.z),
        b = this.D.yard.close(to.x, to.z);
      this.goal = { x: to.x, z: to.z };
      this.end = b;
      this.path = this.D.yard.path(a, b);
    }
    const P = this.path,
      end = Math.min(flat(p, to), flat(p, this.end) + 0.05);
    if (end < stop) {
      this.want = 0;
      return true;
    }
    /* cut corners: head for the furthest point it can see */
    while (P.length > 1 && (flat(p, P[0]) < 0.3 || (flat(P[1], p) < 2.6 && this.D.yard.clear(p, P[1])))) P.shift();
    const q = P.length > 1 || !P.length ? P[0] || this.end : this.end;
    this.want = Math.min(v, Math.sqrt(2 * 5 * Math.max(0.02, end - stop * 0.6)) + 0.15);
    this.head = Math.atan2(q.x - p.x, q.z - p.z);
    return false;
  }
  turnTo(o, dt, k = 3.2) {
    const a = angleDiff(this.rig.yaw, Math.atan2(o.x - this.pos.x, o.z - this.pos.z));
    this.rig.yaw += clamp(a, -k * dt, k * dt);
    return Math.abs(a) < 0.25;
  }
  move(dt) {
    const r = this.rig,
      p = this.pos,
      Yd = this.D.yard,
      still = r.pose !== 'stand' && r.pose !== 'sniff' && r.pose !== 'guilty' && r.pose !== 'timid';
    let v = still ? 0 : this.want;
    /* get up first, then go */
    if (v > 0 && (r.body.hy < -0.2 * r.H || r.body.roll > 0.3)) v = 0;
    if (v > 0.02) {
      let hd = this.head;
      /* round people and each other */
      for (const o of this.D.bodies(this)) {
        const dx = p.x - o.x,
          dz = p.z - o.z,
          l = Math.hypot(dx, dz);
        if (l > 1.1 || l < 0.01 || o === this.to) continue;
        const side = Math.sin(Math.atan2(-dx, -dz) - hd) > 0 ? -1 : 1,
          w = Math.cos(Math.atan2(-dx, -dz) - hd);
        if (w > 0) hd += side * w * (1.1 - l) * 1.5;
      }
      const a = angleDiff(r.yaw, hd),
        rate = clamp(a * 7, -1, 1) * lerp(4.6, 3.1, clamp(r.v / 5));
      r.spin = damp(r.spin, clamp(a * 6, -Math.abs(rate), Math.abs(rate)), 14, dt);
      v *= clamp(1.25 - Math.abs(a) * 0.75, Math.abs(a) > 1.8 ? 0.1 : 0.22, 1);
      if (this.deep) v *= 0.72;
    } else r.spin = damp(r.spin, 0, 12, dt);
    r.v = r.v < v ? Math.min(v, r.v + dt * (this.want > 3 ? 9 : 4)) : Math.max(v, r.v - dt * 11);
    r.yaw += r.spin * dt;
    if (r.v > 0.01) {
      const nx = p.x + Math.sin(r.yaw) * r.v * dt,
        nz = p.z + Math.cos(r.yaw) * r.v * dt;
      if (Yd.node(nx, nz)) (p.x = nx), (p.z = nz);
      else if (Yd.node(nx, p.z)) p.x = nx;
      else if (Yd.node(p.x, nz)) p.z = nz;
      else if (!Yd.node(p.x, p.z)) {
        const n = Yd.close(p.x, p.z);
        p.x = damp(p.x, n.x, 5, dt);
        p.z = damp(p.z, n.z, 5, dt);
      }
      /* not getting anywhere: try another way, then another idea */
      this.mt = (this.mt || 0) + dt;
      if (this.mt > 0.9) {
        if (this.was && flat(p, this.was) < 0.1) {
          this.path = null;
          this.goal = null;
          this.D.log.stuck++;
          if (++this.stuck > 2) this.set('idle', 1);
        } else this.stuck = 0;
        this.was = p.clone();
        this.mt = 0;
      }
    } else (this.mt = 0), (this.was = null);
    const n = Yd.node(p.x, p.z);
    this.gt = (this.gt || 0) - dt;
    if (this.gt < 0 || r.v > 1) {
      const y = this.g.phys.ground(p.x, p.y + 0.45, p.z, this.g.phys.now, 'crew');
      this.gy = Math.abs(y - (n?.y ?? p.y)) < 0.5 ? y : (n?.y ?? p.y);
      if (this.gt < 0) {
        this.gt = 0.22;
        const h = this.g.phys.near(p.x, p.y + 0.05, p.z, this.g.phys.now, 'crew'),
          m = h.s && this.g.phys.skin(h.s, p.x, p.y, p.z);
        this.snow = m && (m.tone === 'snow' || m === MATS.snow);
        this.deep = m === MATS.powder;
      }
    }
    p.y = damp(p.y, this.gy ?? p.y, 14, dt);
    r.deep = damp(r.deep, this.deep ? 1 : 0, 6, dt);
  }
  /** something worth barking at */
  alarm(at, far) {
    if (!this.bold || this.ball || ['alarm', 'pet'].includes(this.do.n) || this.D.hush()) return;
    if (this.wind < 0.2) return;
    this.set('alarm', 11, { at, far });
  }
  scare(from, k = 1) {
    if (this.bold || this.ball || this.wary > 0 || (this.do.n === 'pet' && k < 1.5)) return;
    this.wary = 7;
    this.trust = Math.max(0.15, this.trust - 0.08 * k);
    this.voice('whine', 0.3);
    /* behind whoever is closest, seen from the noise, unless they made it */
    const L = [...this.D.people(), ...this.D.hides]
        .filter((q) => flat(q, from) > 1.2)
        .sort((a, b) => flat(a, this.pos) - flat(b, this.pos)),
      q = L[0] || this.g.me.a.pos,
      l = flat(q, from) || 1;
    this.set('hide', 5.5, {
      from: V(from.x, from.y ?? 1, from.z),
      by: q,
      to: V(q.x + ((q.x - from.x) / l) * 0.75, 0, q.z + ((q.z - from.z) / l) * 0.75),
    });
  }
  // ---------- deciding ----------
  idle() {
    const b = this.bold,
      D = this.D,
      o = D.other(this),
      me = this.g.me.a,
      dm = flat(me.pos, this.pos),
      L = [];
    const add = (w, f) => w > 0 && L.push([w, f]);
    if (b && this.wind < 0.3) return this.set('rest', 9);
    const spot = () => pick(D.yard.all);
    add(3, () => this.set('stroll', 12, { to: spot(), v: b ? rnd(0.8, 2.2) : rnd(0.6, 1.2) }));
    add(1.6, () => this.set('nose', rnd(3, 6), { to: spot() }));
    add(1.1, () => this.set('pose', rnd(4, 8), { p: 'sit' }));
    add(0.8, () => this.set('pose', rnd(5, 9), { p: 'lie' }));
    add(0.6, () => this.set('shake', 1.1));
    add(0.45, () => this.set('pose', 2.2, { p: 'stretch' }));
    add(0.5, () => this.set('pose', 2.6, { p: 'scratch' }));
    if (b) {
      add(1, () => this.set('dig', rnd(3, 5)));
      add(1.1, () => this.set('zoom', rnd(4, 6)));
      add(o ? 1.1 : 0, () => this.set('herd', 7, { who: o.pos }));
      add(dm < 8 ? 0.9 : 0, () => this.set('herd', 6, { who: pick(D.people()) }));
      add(dm < 4 ? 1.8 : 0, () => this.set('belly', rnd(6, 9)));
    } else {
      add(dm < 12 && this.trust > 0.3 ? 2.5 + this.trust * 3 : 0, () =>
        this.set('follow', rnd(9, 16), { who: me.pos }),
      );
      add(0.9, () => this.set('hops', rnd(3, 5)));
      add(dm < 9 && this.trust > 0.5 && !D.hush() ? 1.5 : 0, () => this.set('rope', 16));
      add(1, () => this.set('follow', rnd(6, 10), { who: pick(D.people()) }));
    }
    let k = Math.random() * L.reduce((a, q) => a + q[0], 0);
    for (const [w, f] of L) if ((k -= w) <= 0) return f();
  }
  think(dt) {
    const S = this.do,
      r = this.rig,
      g = this.g,
      D = this.D,
      me = g.me,
      mp = me.a.pos,
      p = this.pos,
      dm = flat(mp, p),
      ms = Math.hypot(me.a.vel.x, me.a.vel.z),
      by = Math.abs(mp.y - p.y) < 1.2;
    S.a += dt;
    this.t += dt;
    this.bt -= dt;
    this.wary -= dt;
    this.quiet -= dt;
    r.pose = 'stand';
    r.airOf = null;
    r.extra = { tail: this.bold ? 0.3 : 0.1 };
    r.look = null;
    /* breath: running costs, resting gives it back */
    const hard = clamp((r.v - 2.4) / 2.4);
    this.wind = clamp(this.wind + dt * (hard > 0 ? -(this.bold ? 0.115 : 0.05) * hard : r.v < 0.5 ? 0.055 : 0.02));
    r.pant = clamp((0.62 - this.wind) * 2.4);
    if (r.pant > 0.05) (r.extra.jaw = 0.35 + r.pant * 0.6), (r.extra.tongue = 0.3 + r.pant);
    if ((this.pt = (this.pt || 0) - dt * (1 + r.pant * 6)) < 0)
      (this.pt = 2.4), this.breath(0.07 + r.pant * 0.05), r.pant > 0.3 && this.voice('pant', 0.35);
    if (r.v > 1 && (this.jt -= dt * r.v) < 0) (this.jt = rnd(1.4, 3)), this.voice('jingle', 0.22);
    /* trust: calm people win it */
    if (!this.bold && by)
      this.trust = clamp(this.trust + dt * (dm < 5 && ms < 2 ? 0.022 : ms > 4 && dm < 3 ? -0.05 : 0));
    if (!this.bold && ms > 3.6 && dm < 2.6 && by) {
      const to = (me.a.vel.x * (p.x - mp.x) + me.a.vel.z * (p.z - mp.z)) / (ms * dm + 0.01);
      if (to > 0.85) this.scare(mp);
    }
    if (this.bold && dm < 5 && by && !this.ball)
      (r.extra.jaw = Math.max(r.extra.jaw || 0, 0.45)), (r.extra.tongue = Math.max(r.extra.tongue || 0, 0.7));
    /* what flies is what you look at */
    const s = me.sim && (me.st === 'fly' || me.st === 'loose') ? me.sim : null;
    if (s && flat(s, p) < 16) r.look = V(s.x, s.y, s.z);
    else if (dm < 7 && by) r.look = V(mp.x, mp.y + (me.a.crouch > 0.2 ? 0.9 : 1.45), mp.z);
    if (D.act(this, dt)) return;
    if (S.a > S.t) return this.idle();
    this[S.n]?.(dt, S, { dm, ms, mp, by, s });
  }
  // ---------- things they do. Each runs every frame until its time is up ----------
  stroll(dt, S) {
    if (this.go(S.to, S.v, 0.4)) this.set('nose', rnd(1.5, 3));
  }
  nose(dt, S) {
    if (S.to && !S.there) return void (S.there = this.go(S.to, 1.1, 0.4));
    this.rig.pose = 'sniff';
    this.rig.extra.hp = Math.sin(this.t * 9) * 0.05;
    this.rig.extra.np = Math.sin(this.t * 1.3) * 0.12;
    this.rig.look = null;
    if ((S.b = (S.b || 0) - dt) < 0 && (S.b = 1.1)) this.voice('sniff', 0.3);
  }
  pose(dt, S) {
    this.rig.pose = S.p;
    if (S.p === 'lie' && !this.rig.look) this.rig.extra.lid = S.a > 3 ? 0.8 : 0;
    if (S.p === 'scratch')
      this.rig.airOf = { HL: [0.5, 0.8 + Math.sin(this.t * 44) * 0.1, 0.8 + Math.sin(this.t * 44) * 0.12] };
  }
  shake(dt, S) {
    if (!S.on) {
      S.on = 1;
      this.rig.shake = 0.95;
      this.voice('jingle', 0.6);
    }
    if (this.rig.shake > 0.2 && this.rig.near < 12)
      this.g.fx.spray(V(this.pos.x, this.pos.y + 0.3, this.pos.z), UP, 2, 2, WHITE, 0.016, 1.3, 0.5);
  }
  dig(dt, S) {
    const r = this.rig;
    r.pose = 'dig';
    r.look = null;
    const w = this.t * 21;
    r.airOf = {
      FL: [0, 0.08 + 0.3 * Math.max(0, Math.sin(w)), 0.3 + 0.45 * Math.cos(w)],
      FR: [0, 0.08 + 0.3 * Math.max(0, -Math.sin(w)), 0.3 - 0.45 * Math.cos(w)],
    };
    if ((S.b = (S.b || 0) - dt) < 0) {
      S.b = 0.13;
      const f = V(Math.sin(r.yaw), 0, Math.cos(r.yaw)),
        q = V()
          .copy(this.pos)
          .addScaledVector(f, 0.3 * r.size);
      if (this.snow && r.near < 16)
        this.g.fx.spray(q, f.multiplyScalar(-1).setY(0.9).normalize(), 7, 2.7, WHITE, 0.024, 0.6, 0.7);
      this.voice('huff', 0.12);
    }
  }
  zoom(dt, S) {
    /* round and round, tail tucked, for no reason at all */
    if (!S.to || flat(this.pos, S.to) < 1)
      S.to = pick(this.D.yard.all.filter((n) => flat(n, this.pos) < 9 && flat(n, this.pos) > 3).concat(S.to || []));
    if (!S.to || this.wind < 0.25) return this.set('rest', 8);
    this.go(S.to, this.top, 0.6);
    this.rig.extra.ear = -0.6;
    this.rig.extra.jaw = 0.6;
    this.rig.extra.tongue = 0.8;
  }
  rest(dt, S) {
    this.rig.pose = 'pant';
    S.t = this.wind < 0.6 ? S.a + 1 : S.t;
  }
  herd(dt, S) {
    const q = S.who,
      a = Math.sin(S.a * 1.1) * 0.9 + Math.atan2(q.x, q.z);
    this.go({ x: q.x + Math.sin(a) * 1.5, z: q.z + Math.cos(a) * 1.5 }, 2.4, 0.5);
    this.rig.look = V(q.x, q.y + 0.5, q.z);
    if (Math.random() < dt * 0.6) this.woof(0.35);
  }
  belly(dt, S, o) {
    if (!S.there) {
      if (o.dm > 9) return this.idle();
      if (o.dm > 1.5) return void this.go(o.mp, 2, 1.4);
      S.there = 1;
    }
    this.rig.pose = 'belly';
  }
  follow(dt, S, o) {
    const q = S.who,
      d = flat(q, this.pos);
    if (d > 1.15) return void this.go(q, d > 4 ? 2.6 : 1.3, 0.95);
    this.want = 0;
    this.turnTo(q, dt);
    if (q === o.mp && o.ms < 0.3 && this.trust > 0.45) {
      /* somebody who stands still gets a dog on their feet */
      if (d > 0.62) this.go(q, 0.7, 0.55);
      else this.rig.pose = S.a > S.t * 0.6 ? 'lie' : 'lean';
    } else this.rig.pose = S.a > 3 ? 'sit' : 'stand';
    this.rig.extra.hr = Math.sin(this.t * 0.7) > 0.75 ? 0.32 : 0;
  }
  hops(dt, S) {
    if (!S.to || flat(this.pos, S.to) < 0.7)
      S.to = pick(this.D.yard.all.filter((n) => flat(n, this.pos) < 4 && flat(n, this.pos) > 1.5).concat(S.to || []));
    if (!S.to) return this.idle();
    this.go(S.to, 2.5, 0.4);
    this.rig.deep = 1;
    this.rig.extra.ear = 0.8;
  }
  hide(dt, S, o) {
    const r = this.rig;
    r.extra.ear = -1;
    r.extra.tail = -1;
    if (!S.there) return void (S.there = this.go(S.to, 3.6, 0.4));
    /* half hidden, one paw up, looking round whoever it is. Then it is fine again */
    this.turnTo(S.from, dt, 4);
    r.pose = S.a < S.t - 1.6 ? 'timid' : 'stand';
    r.look = S.from;
    r.extra.curl = Math.sin(this.t * 1.1) * 0.25;
    if (S.a > S.t - 0.1)
      S.by === o.mp || o.dm < 5 ? this.set('follow', 9, { who: o.mp }) : this.set('follow', 6, { who: S.by });
  }
  bow(dt, S, o) {
    this.turnTo(o.mp, dt);
    this.rig.pose = 'bow';
    if (this.bold && Math.random() < dt * 1.2) this.woof(0.35);
  }
  guilt(dt, S, o) {
    this.rig.pose = 'guilty';
    this.rig.look =
      Math.sin(this.t * 1.7) > 0.3
        ? this.rig.look
        : V(this.pos.x + Math.cos(this.rig.yaw) * 2, 0.1, this.pos.z - Math.sin(this.rig.yaw) * 2);
  }
  ouch(dt, S, o) {
    /* a ball bounced off: no harm done, but that look */
    this.turnTo(o.mp, dt, 5);
    this.rig.look = V(o.mp.x, o.mp.y + 1.4, o.mp.z);
    this.rig.extra.hr = 0.35;
    this.rig.extra.ear = -0.5;
    this.rig.extra.wag = -0.2;
  }
  snowball(dt, S) {
    const b = this.D.snow1;
    if (b.visible) return void this.go(b.position, this.top, 0.3);
    this.rig.pose = 'sniff';
    this.rig.extra.hr = Math.sin(this.t * 3) * 0.3;
  }
}
export class Dogs {
  static async load(d) {
    if (d && !d.mesh)
      d.mesh = await fetch(d.file)
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
  }
  constructor(g, d) {
    Object.assign(this, {
      g,
      d,
      list: [],
      log: { stuck: 0, fetched: 0, dug: 0 },
      birdT: rnd(25, 50),
      farT: rnd(40, 80),
      ms: 0,
    });
    if (!d?.mesh) return;
    this.yard = new Yard(g, d);
    this.hides = (d.hides || []).map((q) => V(...q));
    this.list = d.list.map((q) => new Dog(this, q, d.mesh[q.mesh]));
    this.dress();
  }
  /** the things that go with them: paw prints, a snowball, a tug rope, a bird */
  dress() {
    const S = this.g.R.scene,
      c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#6d86ab';
    for (const [a, b, r, q] of [
      [32, 42, 14, 11],
      [13, 25, 6, 9],
      [25, 14, 6, 9],
      [39, 14, 6, 9],
      [51, 25, 6, 9],
    ]) {
      x.beginPath();
      x.ellipse(a, b, r, q, 0, 0, 7);
      x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const pg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.prints = new THREE.InstancedMesh(
      pg,
      new THREE.MeshStandardMaterial({
        map: t,
        transparent: true,
        opacity: 0.62,
        roughness: 1,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      }),
      420,
    );
    this.prints.count = 0;
    this.prints.frustumCulled = false;
    this.prints.receiveShadow = true;
    this.prints.renderOrder = 2;
    this.pn = 0;
    this.snow1 = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.04, 2),
      new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 0.9 }),
    );
    this.rope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 1, 8).translate(0, 0.5, 0),
      new THREE.MeshStandardMaterial({ color: '#d9483b', roughness: 0.9 }),
    );
    for (const y of [0.04, 0.96]) {
      const k = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.028, 2).translate(0, y, 0),
        new THREE.MeshStandardMaterial({ color: '#f1e6cf', roughness: 1 }),
      );
      this.rope.add(k);
    }
    const f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.05, 0.24, 0, -0.01, 0, 0, -0.06], 3));
    f.computeVertexNormals();
    const ink = new THREE.MeshStandardMaterial({ color: '#22252c', roughness: 0.7, side: THREE.DoubleSide });
    this.bird = new THREE.Group();
    const bd = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2).scale(0.045, 0.045, 0.12), ink);
    this.bird.add(bd, new THREE.Mesh(f, ink), new THREE.Mesh(f.clone().scale(-1, 1, 1), ink));
    for (const m of [this.snow1, this.rope, this.bird]) (m.visible = false), m.traverse((o) => (o.castShadow = true));
    S.add(this.prints, this.snow1, this.rope, this.bird);
  }
  print(p, yaw, s) {
    const m = this.prints,
      i = this.pn++ % 420;
    m.setMatrixAt(
      i,
      new THREE.Matrix4().compose(
        V(p.x, p.y + 0.006, p.z),
        new THREE.Quaternion().setFromAxisAngle(UP, yaw + Math.PI),
        V(0.062 * s, 1, 0.068 * s),
      ),
    );
    m.count = Math.min(420, this.pn);
    m.instanceMatrix.needsUpdate = true;
  }
  other(d) {
    return this.list.find((q) => q !== d);
  }
  people() {
    const L = this.g.kids.map((k) => k.a.pos);
    for (const p of this.g.locals.list)
      if (!p.away && (this.yard.node(p.pos.x, p.pos.z) || this.yard.close(p.pos.x, p.pos.z, 1.2))) L.push(p.pos);
    return L.filter((q) => this.yard.close(q.x, q.z, 1.5));
  }
  bodies(d) {
    const L = this.g.kids.map((k) => k.a.pos).concat(this.g.locals.list.filter((p) => !p.away).map((p) => p.pos));
    const o = this.other(d);
    if (o) L.push(o.pos);
    return L;
  }
  /** a shot is being aimed or is in the air: no chasing, no barking */
  hush() {
    const g = this.g,
      k = g.match ? g.match.cur : g.me;
    return g.charge >= 0 || g.editing || (k?.st === 'fly' && !!(k.judge?.call?.hits?.length || g.match));
  }
  heard(d) {
    for (const q of this.list) if (q !== d && !q.bold && d.do.n === 'alarm') q.scare(d.pos);
  }
  /** a loud bounce, called from the game for every contact */
  hit(k, e) {
    const at = V(e.x, e.y, e.z);
    for (const d of this.list) {
      if (e.s === d.d.id) {
        if (d.do.n !== 'ouch' && !d.ball) {
          d.set('ouch', 2.4);
          d.voice('whine', 0.35);
          if (k === this.g.me && !(this.sorry > this.g.t)) {
            this.sorry = this.g.t + 20;
            this.g.ui.say(
              pick(['Juno', 'Teo']),
              pick([
                `${d.d.name} forgives you. Do you?`,
                `Say sorry to ${d.d.name}. Properly.`,
                `That face. Look at that face.`,
              ]),
              3,
            );
          }
        }
      } else if (e.v > 9 && flat(at, d.pos) < 6 && Math.abs(e.y - d.pos.y) < 4) d.scare(at);
    }
    if (this.bird?.visible && this.bird.sit && this.bird.position.distanceTo(at) < 3) this.flush();
  }
  // ---------- a bird now and then, and a dog down the street ----------
  flush() {
    const b = this.bird;
    b.sit = 0;
    b.v = V(rnd(-1, 1) * 4, 3.2, rnd(-1, 1) * 4);
    for (const d of this.list) d.alarm(V(b.position.x + b.v.x, 0, b.position.z + b.v.z));
  }
  sky(dt) {
    const b = this.bird,
      d = this.d;
    if (!b.visible) {
      if ((this.birdT -= dt) > 0 || !d.perches?.length || this.hush()) return this.street(dt);
      b.visible = true;
      b.to = V(...pick(d.perches));
      b.position.copy(b.to).add(V(rnd(-1, 1) * 14, 7, rnd(-1, 1) * 14));
      b.sit = 0;
      b.v = null;
      for (const q of this.list) if (Math.random() < 0.6) q.alarm(b.to.clone());
      return;
    }
    if (b.sit > 0) {
      b.sit -= dt;
      b.children[1].rotation.z = 1.2;
      b.children[2].rotation.z = -1.2;
      b.rotation.y += Math.sin(this.g.t * 2.3) > 0.9 ? dt * 5 : 0;
      if (b.sit <= 0 || this.list.some((q) => q.bold && flat(q.pos, b.position) < 1.6)) this.flush();
      return;
    }
    const v = b.v || V().copy(b.to).sub(b.position).clampLength(0, 5.5);
    if (b.v) b.v.y += dt * 0.4;
    b.position.addScaledVector(v, dt);
    b.rotation.y = Math.atan2(v.x, v.z);
    const f = Math.sin(this.g.t * 22) * 0.8;
    b.children[1].rotation.z = f;
    b.children[2].rotation.z = -f;
    if (!b.v && b.position.distanceTo(b.to) < 0.08) b.sit = rnd(9, 18);
    if (b.position.y > 16) (b.visible = false), (this.birdT = rnd(45, 100));
  }
  street(dt) {
    if ((this.farT -= dt) > 0) return;
    this.farT = rnd(70, 140);
    for (let i = 0; i < 3; i++) setTimeout(() => Snd.dog('far', 0.1, -0.6, 0.7), i * 420);
    for (const q of this.list) q.alarm(V(...pick(this.d.barks)), 1);
  }
  // ---------- everything to do with the ball and the player. True: the dog is busy with it ----------
  act(d, dt) {
    const g = this.g,
      me = g.me,
      mp = me.a.pos,
      p = d.pos,
      r = d.rig,
      S = d.do,
      s = me.sim,
      dm = flat(mp, p),
      ms = Math.hypot(me.a.vel.x, me.a.vel.z),
      o = this.other(d);
    if (d.ball) return this.carry(d, dt, dm, ms), true;
    /* you are aiming: out of the way */
    if (g.charge >= 0) {
      const yaw = me.a.yaw,
        dir = V(Math.sin(yaw), 0, Math.cos(yaw)),
        x = p.x - mp.x,
        z = p.z - mp.z,
        along = x * dir.x + z * dir.z,
        side = x * dir.z - z * dir.x;
      if (along > -0.3 && along < 7 && Math.abs(side) < 1.1) {
        const w = side < 0 ? -1.7 : 1.7;
        d.go({ x: mp.x + dir.x * along + dir.z * w, z: mp.z + dir.z * along - dir.x * w }, 3, 0.3);
      } else (d.want = 0), (r.pose = 'sit'), d.turnTo(mp, dt);
      return true;
    }
    if (S.n === 'alarm') {
      r.look = V(S.at.x, 1.6, S.at.z);
      r.extra.ear = 1;
      r.extra.tail = 1.2;
      if (S.a < 0.85) {
        d.want = 0;
        r.pose = S.a > 0.25 ? 'point' : 'stand';
        d.turnTo(S.at, dt, 6);
      } else if (!S.there) S.there = d.go(S.at, d.top, 0.6) || d.wind < 0.12;
      else {
        S.w = (S.w || 0) + dt;
        d.want = 0;
        d.turnTo(S.at, dt, 6);
        d.woof(0.6);
        if (S.w > 3) d.set('stroll', 9, { to: mp.clone(), v: 1.7 }); /* job done */
      }
      if (S.a > 0.85 && S.a < 5) d.woof(0.6);
      if (S.a > S.t) d.idle();
      return true;
    }
    if (d.wary > 0 && S.n === 'hide') return false;
    /* petting */
    if (S.n === 'pet') {
      d.want = 0;
      const hold = g.keys.KeyE && dm < 1.5 && g.mode === 'play' && !me.pk;
      if (!hold) {
        S.off = (S.off || 0) + dt;
        if (S.off > 0.6) d.bold ? d.set('shake', 1.1) : d.set('follow', 12, { who: mp });
        return true;
      }
      S.off = 0;
      S.t = 60;
      d.trust = clamp(d.trust + dt * 0.12);
      me.a.vel.set(0, 0, 0);
      /* close enough to touch */
      if (dm > 0.62) mp.lerp(V(p.x, mp.y, p.z), Math.min(1, dt * 3) * (1 - 0.6 / dm));
      me.a.yaw = me.a.face = Math.atan2(p.x - mp.x, p.z - mp.z);
      r.pose = d.bold && S.a > 1.2 ? 'belly' : 'lean';
      if (r.pose === 'lean') d.turnTo(mp, dt);
      r.extra.wag = 0.5;
      r.extra.tail = 0.6;
      const h = r.pose === 'belly' ? V(p.x, p.y + 0.24, p.z) : r.headPoint(0, 0.07, -0.02);
      h.x += Math.sin(d.t * 7) * 0.05;
      h.z += Math.cos(d.t * 7) * 0.03;
      /* with the hand that has no ball in it */
      me.a.job = { [me.a.hold ? 'L' : 'R']: h, low: 0.5, lean: 0.3, t: 0.1 };
      if (d.bold && r.pose === 'belly' && S.a > 2) {
        /* the leg that kicks by itself */
        const w = Math.sin(d.t * 38) * 0.1;
        r.airOf = {
          HL: [0.4, 0.42 + w, 0.15 + w],
          HR: [0.35, 0.42, 0.15],
          FL: [0.05, 0.5, 0.15],
          FR: [0.05, 0.42, 0.25],
        };
      }
      if ((S.b = (S.b ?? 0.8) - dt) < 0) {
        S.b = 1.7;
        g.fx.pop(r.headPoint(0, 0.2, 0), '♥', 'gold', 1);
        if (Math.random() < 0.4) d.voice(d.bold ? 'huff' : 'whine', 0.2);
      }
      return true;
    }
    if (S.n === 'rope') return this.tug(d, dt, S, dm, ms), true;
    if (g.match) {
      /* in a match they watch from the side */
      if (s && (me.st === 'fly' || me.st === 'loose')) return (d.want = 0), (r.pose = 'sit'), true;
      return false;
    }
    /* a ball down in the snow: the bold one digs in the wrong place, the shy one knows */
    const B = g.dug;
    if (B && B.k === me && flat(B.p, p) < 22 && !(d.bold && d.wind < 0.2)) {
      if (S.n !== 'seek') {
        const a = rnd(0, 6.28),
          right = !d.bold || !o || Math.random() < 0.3;
        d.set('seek', 40, {
          right,
          at: right ? V(B.p.x, B.y, B.p.z) : V(B.p.x + Math.cos(a) * 1.5, B.y, B.p.z + Math.sin(a) * 1.5),
        });
      }
      const Q = d.do;
      Q.a += dt;
      const n = this.yard.close(Q.at.x, Q.at.z),
        from =
          flat(n, Q.at) > 0.25 ? n : V(Q.at.x + Math.sin(Q.at.x * 9) * 0.38, 0, Q.at.z + Math.cos(Q.at.x * 9) * 0.38);
      if (!Q.there) return (Q.there = d.go(from, d.bold ? d.top : 2.2, 0.25)), true;
      d.want = 0;
      d.turnTo(Q.at, dt, 4);
      Q.w = (Q.w || 0) + dt;
      r.look = V(Q.at.x, Q.at.y, Q.at.z);
      if (Q.right && Q.w < 2.6) {
        r.pose = 'point';
        if (Q.w > 0.6) d.woof(0.3);
        return true;
      }
      d.dig(dt, Q);
      if (Q.right && Q.w > 5.6 && flat(p, B.p) < 1.6 && B.n < 9 && !(g.keys.KeyE && B.near)) {
        const y = B.y;
        g.unbury(me);
        g.fx.spray(V(B.p.x, y + 0.1, B.p.z), UP, 34, 3.4, WHITE, 0.03, 0.8, 1);
        g.fx.puff(V(B.p.x, y + 0.1, B.p.z), UP, 7, 0.6, '#f6f9ff', 0.7);
        me.data.bond += 1;
        this.log.dug++;
        this.take(d, 1);
        g.ui.stamp('Found it!', `${d.d.name} never doubted. ${me.data.name} is only a bit slobbery.`, 'mint', 2.6);
      }
      return true;
    }
    if (S.n === 'seek') d.set('pose', 1.5, { p: 'sit' });
    /* a loose ball */
    if (me.st === 'loose' && s && !me.join && g.mode === 'play' && !(d.bold ? d.wind < 0.18 : d.wary > 0)) {
      const l = flat(s, p),
        play = d.bold || (S.n === 'chase' ? 1 : l < 4 && d.trust > 0.4 && Math.hypot(s.vx, s.vz) < 5);
      const node = l < 12 && play && this.yard.close(s.x, s.z, 1.5);
      if (node && Math.abs(node.y - s.y) < 1.2 && !(me.dogT > 7) && (!o || !o.do.first || S.first)) {
        if (S.n !== 'chase') d.set('chase', 9, { first: 1 }), d.bold && d.woof(0.4);
        d.do.a = 0;
        /* nobody throws it back while a dog is on its way */
        me.stuck = Math.min(me.stuck, 0.3);
        me.dogT = (me.dogT || 0) + dt;
        const q = V(s.x + s.vx * 0.15, s.y, s.z + s.vz * 0.15);
        r.look = q;
        const there = d.go(q, d.top, 0.2),
          slow = Math.hypot(s.vx, s.vy, s.vz);
        /* right there, or as close as paws can get: then it stretches */
        if (
          (flat(r.headPoint(0, -0.03, 0.12), s) < 0.3 && s.y - p.y < 0.6 && slow < 6) ||
          (there && slow < 1 && flat(p, s) < 1.6)
        )
          this.take(d);
        return true;
      }
    }
    if (S.n === 'chase')
      d.bold ? (d.wind < 0.3 ? d.set('rest', 8) : d.set('bow', 1.8)) : d.set('follow', 8, { who: mp });
    /* watching a throw */
    if (me.st === 'fly' && s && dm < 14 && !['belly', 'rest'].includes(S.n)) {
      d.want = 0;
      r.pose = d.bold ? 'stand' : 'sit';
      r.extra.ear = 0.8;
      r.extra.wag = d.bold ? 0.6 : 0;
      d.turnTo(s, dt, 2.6);
      return true;
    }
    /* hello */
    if (dm < 9 && !d.met && d.t > 1 && Math.abs(mp.y - p.y) < 1.4 && (d.bold || ms < 2)) {
      if (d.go(mp, d.bold ? 4.4 : 1.3, 0.95)) (d.met = 1), d.set('bow', 1.6);
      r.extra.wag = 1;
      r.extra.wf = 3;
      return true;
    }
    if (dm > 22) d.met = 0;
    return false;
  }
  take(d, found) {
    const k = this.g.me;
    k.st = 'mouth';
    k.sim = null;
    k.goal = null;
    k.a.hold = 0;
    k.dogT = 0;
    k.ball.visible = true;
    d.ball = k;
    d.set('carry', 99, {
      found,
      tease: d.bold && !found && Math.random() < 0.65 ? rnd(4, 7) : 0,
      far: k.from ? flat(k.from, d.pos) : 0,
    });
    this.g.ui.chase('');
    d.voice('huff', 0.4);
    this.log.fetched++;
  }
  /** the ball goes back to its owner, always */
  give(d, how) {
    const g = this.g,
      k = d.ball,
      S = d.do;
    d.ball = null;
    if (!k) return;
    if (k.st === 'mouth') {
      k.st = 'hand';
      k.a.hold = 1;
      k.sim = null;
      k.lastS = null;
      k.ball.visible = true;
      k.data.bond += 1;
      g.persist();
      Snd.sfx.catch?.(1);
      if (how) g.ui.say(d.d.name, pick(d.d.gives || ['Woof.']), 2.4);
      if (S.far > 4 && how) this.dare('fetch' + (d.bold ? 1 : 2));
    }
    d.wind < 0.3 ? d.set('rest', 8) : d.set(how ? 'bow' : 'pose', 1.8, { p: 'sit' });
  }
  dare(id) {
    const g = this.g,
      x = this.g.cf.dares.find((q) => q[2].dog === id);
    if (!x || g.save.dares[x[0]]) return;
    g.save.dares[x[0]] = 1;
    g.coins(x[3]);
    Snd.sfx.coin();
    setTimeout(() => g.ui.say('Dare done', `${x[1]}. +${x[3]} coin${x[3] > 1 ? 's' : ''}`), 1500);
  }
  carry(d, dt, dm, ms) {
    const g = this.g,
      k = d.ball,
      S = d.do,
      r = d.rig,
      mp = g.me.a.pos;
    if (k.st !== 'mouth') return (d.ball = null), d.set('bow', 1.5);
    S.a += 0;
    r.mouth = 0.42;
    r.extra.tail = 1;
    r.extra.wag = 0.7;
    r.extra.wf = 2.6;
    r.extra.np = -0.25;
    r.extra.ear = 0.3;
    r.look = V(mp.x, mp.y + 1.3, mp.z);
    S.still = ms < 0.25 ? (S.still || 0) + dt : 0;
    if (g.match || g.mode !== 'play' || k !== g.me) return this.give(d);
    if (S.a < S.tease && S.still < 2.2) {
      /* keep-away: off with a look back, never far, and it gets boring soon */
      if (!S.to || flat(d.pos, S.to) < 0.8 || (dm < 1.7 && S.a - (S.j || 0) > 0.8)) {
        S.j = S.a;
        S.to = pick(this.yard.all.filter((n) => flat(n, mp) > 3 && flat(n, mp) < 8 && flat(n, d.pos) < 7));
      }
      if (S.to && dm < 4.5) return void d.go(S.to, 3.2, 0.5);
      d.want = 0;
      r.pose = 'bow';
      d.turnTo(mp, dt);
      return;
    }
    /* time to bring it, or to let it be taken. Nobody has to run after a dog for long */
    if (!d.go(mp, 1.9, 0.85)) return;
    r.pose = 'sit';
    d.turnTo(mp, dt);
    S.w = (S.w || 0) + dt;
    if (S.w > 1.5 && S.still > 0.8) this.give(d, 1);
    if (S.a > 24) this.give(d, 1);
  }
  tug(d, dt, S, dm, ms) {
    const g = this.g,
      r = d.rig,
      mp = g.me.a.pos,
      R = this.rope,
      m = r.headPoint(0, -0.028, 0.115);
    r.mouth = 0.3;
    if (S.a > S.t || dm > 12 || g.match) return (R.visible = false), d.idle();
    R.visible = true;
    const lay = (to) => {
      R.position.copy(m);
      const v = V().copy(to).sub(m),
        l = v.length();
      R.scale.set(1, l, 1);
      R.quaternion.setFromUnitVectors(UP, v.normalize());
    };
    const side = V(Math.cos(r.yaw), -0.35, -Math.sin(r.yaw)).multiplyScalar(0.34);
    if (S.won) {
      /* a lap of honour */
      lay(m.clone().add(side));
      r.extra.tail = 1;
      r.extra.wag = 0.8;
      if (!S.to) S.to = pick(this.yard.all.filter((n) => flat(n, mp) < 6 && flat(n, mp) > 3));
      if (d.go(S.to || mp, 2.3, 0.5)) (R.visible = false), d.set('follow', 10, { who: mp });
      return;
    }
    if (!S.there) {
      lay(m.clone().add(side));
      if (d.go(mp, 1.8, 1.25)) S.there = 1;
      return;
    }
    if (dm > 2.4) return void (S.there = 0);
    d.want = 0;
    d.turnTo(mp, dt);
    const hold = g.keys.KeyE && !g.me.pk;
    if (!hold) {
      S.p = Math.max(0, (S.p || 0) - dt);
      S.held = 0;
      r.pose = 'bow';
      r.extra.jaw = -0.3;
      r.extra.tongue = -1;
      lay(m.clone().add(side));
      return;
    }
    S.held = 1;
    S.p = (S.p || 0) + dt;
    S.t = S.a + 8;
    r.pose = 'tug';
    r.extra.hr = Math.sin(d.t * 11) * 0.22;
    r.extra.cz = Math.sin(d.t * 5) * 0.08;
    const a = g.me.a;
    a.vel.set(0, 0, 0);
    a.yaw = a.face = Math.atan2(d.pos.x - mp.x, d.pos.z - mp.z);
    const at = V(
      mp.x + Math.sin(a.yaw) * (0.42 + Math.sin(d.t * 5) * 0.05),
      mp.y + 0.62,
      mp.z + Math.cos(a.yaw) * (0.42 + Math.sin(d.t * 5) * 0.05),
    );
    a.job = { R: at, L: V(at.x, at.y, at.z).lerp(m, 0.2), low: 0.25, lean: 0.12, t: 0.1 };
    lay(at);
    if ((S.b = (S.b || 0) - dt) < 0) (S.b = 0.55), d.voice('growl', 0.35);
    if (S.p > 3.6) {
      S.won = 1;
      a.emote?.('pump', 1.2);
      d.trust = 1;
      g.ui.say(d.d.name, pick(d.d.wins || ['Grr! Mine!']), 2.4);
      this.dare('tug');
    }
  }
  // ---------- E ----------
  /** which dog, and what E would do with it */
  offer() {
    const g = this.g,
      me = g.me,
      p = me.a.pos;
    if (!this.list.length || g.mode !== 'play' || g.charge >= 0 || me.pk || g.editing || me.st === 'buried')
      return null;
    const c = this.list.find((d) => d.ball === me);
    if (c) {
      const l = flat(c.pos, p);
      return l < 1.7
        ? { d: c, n: 'take', t: `<kbd>E</kbd>Ask ${c.d.name} for the ball` }
        : l < 9
          ? { d: c, n: 'trade', t: `<kbd>E</kbd>Throw a snowball: a fair trade` }
          : null;
    }
    if (g.match) return null;
    let b = null,
      m = 1.45;
    for (const d of this.list) {
      const l = flat(d.pos, p);
      if (l < m && Math.abs(d.pos.y - p.y) < 0.8 && !['hide', 'alarm', 'seek', 'chase'].includes(d.do.n))
        (m = l), (b = d);
    }
    if (!b) return null;
    if (b.do.n === 'rope') return b.do.there && !b.do.won ? { d: b, n: 'tug', t: '<kbd>E</kbd>Hold on: tug!' } : null;
    if (g.near && flat(g.near.a.pos, p) < m) return null;
    return {
      d: b,
      n: 'pet',
      t: b.do.n === 'belly' ? `<kbd>E</kbd>Hold: rub ${b.d.name}'s belly` : `<kbd>E</kbd>Hold: pet ${b.d.name}`,
    };
  }
  use() {
    const o = this.offer();
    if (!o) return false;
    if (o.n === 'take') this.give(o.d, 1);
    if (o.n === 'trade') this.lob(o.d);
    if (o.n === 'pet' && o.d.do.n !== 'pet') o.d.set('pet', 60);
    return true;
  }
  lob(d) {
    const b = this.snow1,
      p = this.g.me.a.pos,
      y = this.g.me.a.yaw + rnd(-0.5, 0.5);
    b.position.set(p.x, p.y + 1.3, p.z);
    b.v = V(Math.sin(y) * 5, 3, Math.cos(y) * 5);
    b.visible = true;
    Snd.sfx.throw(0.3);
    this.give(d, 1);
    d.set('snowball', 5);
  }
  step(dt) {
    if (!this.list.length || dt <= 0) return;
    const t0 = performance.now(),
      g = this.g,
      b = this.snow1;
    this.busy = 0;
    if (g.me.st !== 'loose') g.me.dogT = 0;
    if (g.mode === 'play' && !g.cine) this.sky(dt);
    if (b.visible) {
      b.v.y -= 9.8 * dt;
      b.position.addScaledVector(b.v, dt);
      const y = g.phys.ground(b.position.x, b.position.y + 0.3, b.position.z, g.phys.now, 'crew');
      if (b.position.y < y + 0.03)
        (b.visible = false),
          g.fx.puff(b.position, UP, 5, 0.3, '#f6f9ff', 0.6),
          g.fx.spray(b.position, UP, 14, 1.8, WHITE, 0.02, 0.9, 0.6);
    }
    for (const d of this.list) {
      d.rig.mouth = 0;
      d.think(dt);
      d.move(dt);
      if (d.ball) d.ball.st === 'mouth' ? 0 : (d.ball = null);
      d.rig.update(dt, g.R.cam);
      if (d.ball) {
        const s = traitOf(d.ball.data).r;
        d.ball.ball.position.copy(d.rig.headPoint(0, -0.034 - s * 0.1, 0.105 + s * 0.4));
      }
    }
    if (this.rope.visible && !this.list.some((d) => d.do.n === 'rope')) this.rope.visible = false;
    this.ms = lerp(this.ms, performance.now() - t0, 0.05);
  }
}
