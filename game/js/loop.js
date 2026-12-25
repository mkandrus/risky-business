// The core loop: find a line, wind up, let go in the green, get under it, catch it. Then a harder one.
import { THREE } from './render.js';
import { Judge, launch, aimAt, simulate, meet, solve, sturdiness, sentence, risk, riskWord } from './shots.js';
import { wildness, DT } from './physics.js';
import { counts, nameAt, shout } from './parts.js';
import * as Snd from './audio.js';
import { esc, level } from './ui.js';
import { RELEASE } from './moves.js';
import { PACE, EASE, TURN } from './rhythm.js';
import { clamp, lerp, damp, smooth, pick, TAU, angleDiff } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const newCall = () => ({
  hits: [],
  back: false,
  spin: false,
  air: false,
  jump: false,
  into: null,
  sac: false,
  free: false,
});
const N = 30,
  vel = (p) => 3.2 + 13.8 * Math.pow(clamp(p), 1.25);
const e2l = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const Loop = {
  speed() {
    return vel(this.pw);
  },
  // ---- aiming ----
  /** the first thing along a line of sight. part: the exact bit of it, like 'mural.eye' */
  look(q) {
    const o = this.R.cam.position,
      sk = Math.max(0, q.dot(V().subVectors(this.me.a.pos, o)) - 0.2),
      p = o.clone().addScaledVector(q, sk),
      l = this.phys.ray(p.x, p.y, p.z, q.x, q.y, q.z, 60, this.phys.now, 0, 'you'),
      s = l < 60 ? this.phys.hit.s : null,
      own = this.phys.hit.p;
    p.addScaledVector(q, l);
    return { p, s, part: s && this.phys.part(s, own, p.x, p.y, p.z), l };
  },
  /** lines of sight in rings round the reticle, nearest first. a: how far out each ring is, in radians */
  *around(rings, n) {
    const c = this.R.cam,
      d = c.getWorldDirection(V()),
      r = V(1, 0, 0).applyQuaternion(c.quaternion),
      u = V(0, 1, 0).applyQuaternion(c.quaternion);
    for (const a of rings)
      for (let i = 0; i < n; i++)
        yield this.look(
          d
            .clone()
            .addScaledVector(r, Math.cos((i * TAU) / n) * a)
            .addScaledVector(u, Math.sin((i * TAU) / n) * a)
            .normalize(),
        );
  },
  aimPoint() {
    // what the reticle is on. A called target gently pulls the aim when you are nearly there.
    const h = this.look(this.R.cam.getWorldDirection(V())),
      k = this.me.call,
      want = k && (k.hits[0] || k.into),
      on = (q) => !!q.s && counts(want, { s: q.s, p: q.part });
    this.onTarget = !!want && on(h);
    if (!want || this.onTarget || this.editing || this.charge < 0) return h;
    /* an exact part gets less help: finding it is the point */
    for (const t of this.around(want.includes('.') ? [0.014, 0.026] : [0.018, 0.036], 6))
      if (on(t)) {
        this.onTarget = true;
        return t;
      }
    return h;
  },
  /** would a throw at this power, with this aim, do the job and come back to somewhere you can reach? */
  works(pw, h, q, call, who) {
    const k = this.me,
      c = call || k.call || newCall(),
      j = new Judge(c),
      v = vel(pw),
      b = launch(
        h,
        aimAt(h, q.p, v, call ? !!call.back : this.lob || this.back),
        v,
        k.spec(),
        this.phys.now + RELEASE[(call ? call.back : this.back) ? 1 : 0],
        this.spin * 55,
      ),
      p = who || k.a.pos,
      /* a bulb is small enough that coarse steps would lie about it: use the same steps as the real ball */
      dt = c.hits.some((s) => s.includes('.')) ? DT : 1 / 120,
      per = Math.round(1 / 120 / dt);
    let ok = false,
      wild = 0;
    const bin = c.into && this.place.col.find((x) => x.t === 'cup' && x.s === c.into);
    simulate(
      this.phys,
      b,
      bin ? 4 : 3.3,
      (e) => {
        j.feed(e);
        if (e.v > 1.5 && e.skin) wild = Math.max(wild, wildness(e.skin));
        if (c.sac && j.ready) {
          ok = true;
          return false;
        }
        if (j.fail && !bin) return false;
      },
      (s, i) => {
        if (i % (4 * per) || c.sac) return;
        const t = i * dt;
        if (bin) {
          if (
            j.ready &&
            Math.hypot(s.x - bin.c[0], s.z - bin.c[2]) < bin.r - 0.02 &&
            s.y < bin.c[1] + bin.h - 0.12 &&
            s.y > bin.c[1] - bin.h
          ) {
            ok = true;
            return false;
          }
          return;
        }
        if (t < 0.3 || !j.ready) return;
        if (!c.hits.length && !j.events.some((e) => e.s !== 'ground' && e.v > 0.8 && this.surf(e.s).call)) return;
        const y = s.y - p.y,
          D = Math.hypot(s.x - p.x, s.z - p.z);
        if (y > 0.45 && y < 1.9 && D < 0.8 + 4.2 * Math.max(0, t - 0.3)) {
          ok = true;
          return false;
        }
      },
      dt,
    );
    return ok ? (wild > 4 ? 2 : 1) : 0; /* 2: it works, but the ball lands on something rough, so the hop is a guess */
  },
  /** where the ball will leave from once you have finished turning to face your aim. Without this the green is wrong for the first quarter second */
  aimHand() {
    return this.handFrom({ a: { yaw: this.yaw, pos: this.me.a.pos } }, this.back);
  },
  /** is an exact part called? Those need finer and dearer sums, so fewer of them each frame */
  get fine() {
    return !!this.me.call?.hits.some((s) => s.includes('.'));
  },
  /** work out some more of the green on the meter: n notches, or all those close to power `by` */
  scan(n, by = -1) {
    const k = this.me;
    if (!k.data || k.st !== 'hand' || k.pend) {
      this.zone = null;
      return;
    }
    const h = this.aimHand(),
      q = this.aimPoint();
    this.aim = q;
    this.zone ||= new Uint8Array(N);
    const fine = this.fine;
    if (fine) n = by < 0 ? Math.max(1, Math.round(Math.min(n, 9) / 3)) : 11;
    this.zi = this.zi || 0;
    for (let i = 0; i < n; i++) {
      this.zi = fine && by >= 0 ? clamp(Math.floor(by * N) - 5 + i, 0, N - 1) : (this.zi + 7) % N;
      const at = (f) => this.works((this.zi + f) / N, h, q);
      /* small parts: only green if the whole notch works, not just its middle */
      this.zone[this.zi] = fine ? at(0.5) && at(0.15) && at(0.85) : at(0.5);
    }
    const any = this.zone.some((z) => z);
    if (any && !this.hadLine) {
      this.lineT = this.lineT || 0;
      if (this.t - this.lineT > 0.5) {
        Snd.sfx.line();
        this.lineT = this.t;
      }
    }
    this.hadLine = any;
  },
  runOf(p) {
    const z = this.zone;
    if (!z) return null;
    let i = clamp(Math.floor(p * N), 0, N - 1);
    if (!z[i]) {
      if (z[i + 1]) i++;
      else if (z[i - 1]) i--;
      else return null;
    }
    let a = i,
      b = i;
    while (z[a - 1]) a--;
    while (z[b + 1]) b++;
    return { a: a / N, b: (b + 1) / N, m: (a + b + 1) / 2 / N };
  },
  windUp() {
    const k = this.me;
    this.charge = 0;
    this.pu = 0;
    this.pw = 0;
    this.back = !!k.call?.back;
    this.spin = 0;
    if (this.fine) this.zone = null; /* fills in within a few frames. Better empty than out of date */
    this.scan(N);
    Snd.tension(0);
    this.fx.kick(0, 0, 0, -14, 0);
  },
  cancel() {
    if (this.charge >= 0) {
      this.charge = -1;
      Snd.tension(-1);
    }
  },
  letGo() {
    const k = this.me;
    Snd.tension(-1);
    if (this.charge < 0.07) {
      this.charge = -1;
      return;
    }
    this.scan(N, this.pw);
    const h = this.aimHand(),
      q = this.aim || this.aimPoint(),
      run = this.runOf(this.pw);
    k.rel = 'wild';
    if (run) {
      const w = run.b - run.a,
        off = Math.abs(this.pw - run.m);
      k.rel = off < Math.max(0.022, w * 0.2) ? 'pure' : 'good';
      const t = lerp(this.pw, run.m, k.rel === 'pure' ? 0.9 : 0.35);
      if (this.works(t, h, q)) this.pw = t;
    }
    for (const c of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) this.keys[c] = 0;
    const v = vel(this.pw),
      d = aimAt(h, q.p, v, this.lob || this.back);
    if (this.match?.phase === 'set' && !k.call)
      this.ui.say(this.voices()[0].name, 'Warm-up. Press C to call one for real.', 2.4);
    const b = launch(h, d, v, k.spec(), 0, this.spin * 55),
      back = this.back;
    this.charge = -1;
    this.zone = null;
    k.a.wind = 1;
    this.throwSoon(k, b, back);
  },
  /** the arm starts now; the ball leaves the hand a few frames later, when the arm gets there */
  throwSoon(k, b, back) {
    k.a.back = back ? 1 : 0;
    k.a.throwNow();
    k.pend = { t: RELEASE[back ? 1 : 0], b, back };
  },
  pending(k, dt) {
    const p = k.pend;
    if (!p || (p.t -= dt) > 0) return;
    k.pend = null;
    p.b.t = this.phys.now;
    k.sim = p.b;
    k.sim.wet = false;
    this.release(k, p.back);
    const v = Math.hypot(p.b.vx, p.b.vy, p.b.vz),
      n = V(p.b.vx, p.b.vy, p.b.vz).normalize(),
      f = this.fx;
    f.puff(k.a.pos, V(0, 1, 0), 3, 0.35, '#cfc6b4', 0.35);
    if (k.human) {
      f.kick(0.1 + v * 0.012, 0, (Math.random() - 0.5) * 0.5, 26 + v * 2.4, 0.5 + v * 0.03);
      f.punch = Math.max(f.punch, 0.25 + v * 0.03);
      f.rumble(0.2 + v * 0.03, 0.5, 90);
      if (k.rel === 'pure') {
        f.burst(p.b, 0.9, '#8fffc4', 0.22);
        f.pop(V(p.b.x, p.b.y + 0.25, p.b.z), 'Pure', 'mint');
        Snd.sfx.pure();
      }
    }
  },
  // ---- impacts ----
  juiceHit(k, e, r) {
    const f = this.fx,
      n = V(...e.n),
      v = e.v,
      big = clamp(v / 13),
      hum = k.human || this.match?.cur === k,
      near = clamp(1.5 - V(e.x, e.y, e.z).distanceTo(this.R.cam.position) / 22, 0.15, 1),
      tone =
        {
          stone: '#c9c0ae',
          plaster: '#e8dcc6',
          tin: '#d8e0e4',
          metal: '#cfd6da',
          wood: '#a87b52',
          bell: '#ffd98a',
          cloth: '#d9d2c4',
          plastic: '#eeeeee',
          glass: '#cfe6ee',
          snow: '#f4f8ff',
        }[e.tone] || '#c9c0ae';
    if (v < 1) return;
    f.puff(e, n, 1 + ((big * 3) | 0), 0.1 + big * 0.28, tone, 0.3 + big * 0.2);
    if (v > 3) {
      f.spray(e, n, 3 + ((big * 9) | 0), 1.2 + v * 0.16, [tone, k.data.col[0], k.data.col[1]], 0.01 + big * 0.012);
      f.ring(e, n, 0.16 + big * 0.42, r === 'hit' ? '#ffffff' : k.data.col[0], 0.26 + big * 0.14);
    }
    if (!hum) return;
    f.shake((0.1 + big * 0.26) * near);
    if (v > 5)
      f.burst(
        V(e.x, e.y, e.z).addScaledVector(n, 0.05),
        0.35 + big * 0.6,
        r === 'hit' ? '#fff3c4' : '#ffffff',
        0.14 + big * 0.05,
      );
    if (r === 'hit' && k.call) {
      const i = k.judge.i,
        all = k.call.hits.length;
      f.freeze(0.035 + big * 0.035);
      f.shake(0.16 * near);
      f.punch = Math.max(f.punch, 0.45);
      f.kick((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.8, 20 * big, 0);
      f.ring(e, n, 1.1, '#ffd23f', 0.5);
      const got = k.call.hits[i - 1],
        what = got.includes('.') ? shout(this.surf(got).label) : '';
      f.pop(
        V(e.x, e.y, e.z)
          .addScaledVector(n, 0.2)
          .add(V(0, what ? 0.6 : 0, 0)),
        (what ? what + '!' : all > 1 ? '' : 'Yes') + (all > 1 ? ` ${i} of ${all}` : ''),
        (i >= all ? 'gold' : '') + (what ? ' part' : ''),
        what ? 1.3 : undefined,
      );
      f.rumble(0.7, 0.6, 110);
      Snd.sfx.note(i - 1 + Math.min(7, this.streak));
      this.flash = { s: got, t: 0.35 };
    } else if (r === 'near' && k.call) {
      /* the right thing, the wrong bit of it */
      f.pop(V(e.x, e.y, e.z).addScaledVector(n, 0.2), shout(nameAt(this.phys, e)), 'near', 1.2);
      f.rumble(0.2, 0.3, 60);
    } else f.rumble(0.1 + big * 0.4, 0.2, 40);
  },
  juiceCatch(k, d, v) {
    const f = this.fx,
      p = k.ball.position,
      g = d < 0.55 ? 2 : d < 1.05 ? 1 : 0,
      at = V(p.x, p.y, p.z),
      sp = Math.hypot(v.x, v.y, v.z);
    f.freeze(g === 2 ? 0.085 : 0.055);
    f.shake(0.18 + sp * 0.012);
    f.punch = 0.5 + g * 0.18;
    f.kick(0.35, 0, (Math.random() - 0.5) * 0.9, -34 - sp * 2, -0.45);
    f.burst(at, 0.75 + g * 0.28, g === 2 ? '#ffd23f' : '#ffffff', 0.22);
    f.ring(at, this.R.cam.position.clone().sub(at).normalize(), 0.55 + g * 0.2, k.data.col[0], 0.34);
    f.spray(at, V(0, 0.6, 0), 8 + g * 5, 2.4, ['#ffffff', '#ffd23f', k.data.col[0]], 0.016, 1.2, 0.5);
    f.rumble(1, 0.8, 150);
  },
  // ---- streaks and dare runs ----
  score(k, r, called) {
    this.streak = called ? this.streak + 1 : this.streak;
    const m = 1 + 0.25 * Math.max(0, this.streak - 1),
      pts = Math.round(r * 10 * (called ? m : 0.4) * (k.rel === 'pure' ? 1.25 : 1) * (k.grade === 2 ? 1.25 : 1));
    Snd.heat(clamp(this.streak / 6));
    if (this.run) {
      this.run.score += pts;
      this.run.n++;
      if (pts > (this.run.top || 0)) {
        this.run.top = pts;
        this.run.clip = { rec: [...this.rec], k: this.recK, label: this.tapeLabel(k, r) };
      }
    }
    return pts;
  },
  miss() {
    const lost = this.streak;
    this.streak = 0;
    Snd.heat(0);
    this.fx.sat = 1;
    this.fx.kick(0.5, 0, 0.7, 8, 0);
    this.fx.shake(0.3);
    this.fx.rumble(0.5, 0.1, 200);
    if (this.run) {
      this.run.lives--;
      if (this.run.lives <= 0) {
        const r = this.run;
        setTimeout(() => {
          if (this.run === r) this.endRun();
        }, 1300);
      }
    }
    return lost;
  },
  startRun() {
    const k = this.me;
    if (!k.data || this.match || this.sneak || k.st !== 'hand') return;
    this.streak = 0;
    Snd.heat(0);
    this.run = { score: 0, lives: 3, n: 0 };
    this.ui.stamp('Dare run', 'Three misses and it is over', 'big', 1.7);
    Snd.sfx.tape();
    this.nextDare(0.7);
  },
  nextDare(wait = 0.5) {
    this.dare = { t: wait, gen: null };
    this.call = this.me.call = null;
  },
  /** how fair a dare is from here: can you see it, reach it, and how forgiving is it */
  rateDare(...o) {
    const g = this.rating(...o);
    let r;
    while (!(r = g.next()).done);
    return r.value;
  },
  *rating(q, p, n, want) {
    let hit = null;
    const b = { ...q.b };
    simulate(this.phys, b, 2.5, (e) => {
      hit = { x: e.x, y: e.y, z: e.z };
      return false;
    });
    if (!hit) return { q, s: -9 };
    const yaw = Math.atan2(hit.x - p.x, hit.z - p.z),
      h = {
        x: p.x + Math.sin(yaw) * 0.46 - Math.cos(yaw) * 0.18,
        y: p.y + 1.62,
        z: p.z + Math.cos(yaw) * 0.46 + Math.sin(yaw) * 0.18,
      };
    const ey = {
        x: p.x - Math.sin(yaw) * 1.6 - Math.cos(yaw) * 0.5,
        y: p.y + 1.65,
        z: p.z - Math.cos(yaw) * 1.6 + Math.sin(yaw) * 0.5,
      },
      e2 = V(hit.x - p.x, hit.y - p.y - 1.62, hit.z - p.z),
      el = e2.length();
    e2.normalize();
    if (
      this.phys.ray(p.x + e2.x * 0.5, p.y + 1.62 + e2.y * 0.5, p.z + e2.z * 0.5, e2.x, e2.y, e2.z, el, 0, 0, 'crew') <
      el - 0.75
    )
      return { q, s: -9 };
    const e3 = V(hit.x - ey.x, hit.y - ey.y, hit.z - ey.z),
      e3l = e3.length();
    e3.normalize();
    if (
      this.phys.ray(ey.x + e3.x * 1.7, ey.y + e3.y * 1.7, ey.z + e3.z * 1.7, e3.x, e3.y, e3.z, e3l, 0, 0, 'crew') <
      e3l - 1.7 - 0.3
    )
      return { q, s: -9 };
    let open = 0;
    for (let i = 0; i < 20; i++) {
      open += this.works((i + 0.5) / 20, h, { p: hit }, { ...newCall(), hits: q.call.hits }, p) ? 0.05 : 0;
      yield;
    }
    return {
      q,
      open,
      s:
        open < 0.09
          ? -5 + open
          : -(e2l(hit, p) < 3 ? 0.45 : 0) -
            (n < 2 && open < 0.35 ? 0.8 : 0) -
            Math.abs(open - lerp(0.55, 0.16, clamp(n / 10))) * 1.6 -
            Math.abs(q.r - want) * 0.1 +
            Math.random() * 0.16,
    };
  },
  dareStep(dt) {
    const D = this.dare,
      k = this.me;
    if (!D || (D.t -= dt) > 0 || k.st !== 'hand') return;
    const p = k.a.pos;
    if (!D.gen)
      D.gen = solve(this.phys, this.place, this.movers, p, { x: p.x, y: p.y + 1.6, z: p.z }, k.spec(), {
        tries: 1100,
        enough: 90,
        parts: (this.run?.n ?? 2) < 2 ? 0 : 0.35,
      });
    for (let i = 0; i < 4; i++) {
      const r = D.cand ? { value: [] } : D.gen.next();
      if (!D.cand && !r.done) continue;
      const n = this.run?.n ?? 2,
        want = 2.5 + n * 0.85,
        seen = (this.seen ||= []);
      let L =
        D.cand ||
        r.value
          .filter(
            (q) =>
              q.call.hits[0] !== 'ground' &&
              q.call.hits.some((s) => s !== 'ground') &&
              !seen.includes(q.call.hits.join()) &&
              q.call.hits.length <= 1 + Math.ceil(n / 2.5) &&
              !(n < 2 && q.call.hits.includes('ground')),
          )
          .sort((a, b) => Math.abs(a.r - want) - Math.abs(b.r - want))
          .slice(0, 16);
      if (!D.cand) {
        D.cand = L;
        D.res = [];
        return;
      }
      if (D.cand.length) {
        D.res.push(this.rateDare(D.cand.shift(), p, n, want));
        return;
      }
      L = D.res;
      D.cand = null;
      L = L.filter((q) => q.s > -4).sort((a, b) => b.s - a.s);
      if (!L.length) {
        this.seen = [];
        D.gen = null;
        D.cand = null;
        if ((D.tries = (D.tries || 0) + 1) > 3) {
          L = [{ q: { call: { ...newCall(), hits: ['mural'] } } }];
        } else return;
      }
      const c = { ...newCall(), hits: [...L[0].q.call.hits] };
      if (n >= 3 && Math.random() < 0.3) c.spin = true;
      else if (n >= 5 && Math.random() < 0.25) {
        if (c.hits[c.hits.length - 1] !== 'ground' && Math.random() < 0.5) c.air = true;
        else c.jump = true;
      } else if (n >= 4 && c.hits.length === 1 && Math.random() < 0.25) c.back = true;
      seen.push(c.hits.join());
      if (seen.length > 7) seen.shift();
      this.dare = null;
      this.call = k.call = c;
      this.spot = { x: p.x, y: k.a.gy ?? p.y, z: p.z };
      const w = pick(['Juno', 'Teo']);
      this.ui.say(
        w,
        pick([
          'Off you go.',
          'I dare you.',
          'Easy. Probably.',
          `${k.data.name} can take it.`,
          'My grandmother does this one.',
          'You will not.',
          'For the culture.',
        ]),
        2,
      );
      Snd.sfx.dare();
      this.ui.bump();
      return;
    }
  },
  endRun() {
    const r = this.run;
    if (!r) return;
    this.run = null;
    this.spot = null;
    this.dare = null;
    this.call = this.me.call = null;
    const S = this.save.stats,
      best = r.score > (S.run || 0);
    if (best) S.run = r.score;
    const coin = Math.floor(r.score / 120);
    if (coin) this.coins(coin);
    this.persist();
    this.ui.stamp(
      best && r.score ? `${r.score}. New best!` : `${r.score} points`,
      `${r.n} landed${coin ? `, +${coin} coin${coin > 1 ? 's' : ''}` : ''}. Best ${S.run || 0}. Press G to go again`,
      best ? 'big' : 'good',
      4.6,
    );
    Snd.sfx.land(best ? 14 : 4);
    if (best) this.crowd();
    if (r.clip && r.top >= 60)
      setTimeout(() => {
        if (
          this.mode === 'play' &&
          !this.run &&
          !this.match &&
          !this.cine &&
          this.me.st === 'hand' &&
          !this.me.pend &&
          this.charge < 0 &&
          !this.editing &&
          !this.ui.open
        ) {
          this.rec = r.clip.rec;
          this.recK = r.clip.k;
          this.replay(r.clip.label);
        }
      }, 2600);
  },
  // ---- moving ----
  control(dt) {
    const K = this.keys,
      k = this.me,
      a = k.a,
      ax = this.pad || { x: 0, z: 0 };
    if (k.pk) {
      a.wantReady = false;
      a.wind = damp(a.wind, 0, 24, dt);
      a.full = 0;
      a.reach = null;
      a.look = null;
      return;
    }
    let x = (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + ax.x,
      z = (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) + ax.z;
    if (this.editing || this.mode !== 'play') x = z = 0;
    const inp = Math.hypot(x, z) > 0.15,
      l = Math.max(1, Math.hypot(x, z)),
      aim = this.charge >= 0;
    this.runT = inp && !aim ? (this.runT || 0) + dt : 0;
    let sp = aim
      ? 1.6
      : lerp(5.4, 6.7, smooth(0.5, 1.6, this.runT)) * (k.st === 'dribble' ? PACE : a.spinT > 0 ? 0.6 : 1);
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw);
    let wx = ((s * z - c * x) / l) * sp,
      wz = ((c * z + s * x) / l) * sp;
    // footwork: if the player asked for it, drift under the ball with no keys held
    const g = this.ringAt;
    this.assist = false;
    if (this.auto('run') && !inp && k.st === 'fly' && g && k.tt > 0.1) {
      const dx = g.x - a.pos.x,
        dz = g.z - a.pos.z,
        d = Math.hypot(dx, dz),
        ux = dx / (d || 1),
        uz = dz / (d || 1),
        need = d - 0.24;
      if (need > 0.04) {
        const q = Math.min(4.6, need * 8);
        wx = ux * q;
        wz = uz * q;
        this.assist = true;
      }
    }
    const kk = a.pos.y > (a.gy ?? 0) + 0.05 ? 3 : k.st === 'dribble' ? EASE : inp || this.assist ? 13 : 16;
    this.wish = inp ? { x: wx, z: wz } : { x: 0, z: 0 }; /* where a ball bounced on the move has to go (bouncing.js) */
    a.vel.x = damp(a.vel.x, inp || this.assist ? wx : 0, kk, dt);
    a.vel.z = damp(a.vel.z, inp || this.assist ? wz : 0, kk, dt);
    const fly = k.st === 'fly' || k.st === 'loose',
      bd = fly ? Math.atan2(k.ball.position.x - a.pos.x, k.ball.position.z - a.pos.z) : 0,
      dist = fly ? Math.hypot(k.ball.position.x - a.pos.x, k.ball.position.z - a.pos.z) : 0,
      vd = Math.atan2(a.vel.x, a.vel.z),
      face =
        aim || this.editing || k.pend
          ? this.yaw
          : fly
            ? inp && a.speed > 1.5 && dist > 1.5
              ? vd
              : bd
            : inp
              ? vd
              : null;
    if (face !== null) a.yaw += angleDiff(a.yaw, face) * Math.min(1, dt * (k.st === 'dribble' ? TURN : 13));
    a.wantReady = k.st === 'fly';
    // a spin is one full turn of the way you run, all the same way round, before the catch
    if (k.st === 'fly' && inp && a.speed > 1.5) {
      if (this.runWay !== null) this.turned += angleDiff(this.runWay, vd);
      this.runWay = vd;
      if (!k.did.spin && Math.abs(this.turned) > 5.6) {
        k.did.spin = true;
        Snd.sfx.throw(0.5);
        this.fx.kick(0, 0, 0.8, 10, 0);
        this.fx.pop(V(a.pos.x, a.pos.y + 2, a.pos.z), 'Spun!', 'mint');
      }
    } else this.runWay = null;
    a.wind = damp(a.wind, aim ? 0.72 + 0.28 * this.pw : 0, aim ? 17 : 24, dt);
    a.full = aim ? this.pw : 0;
    if (!k.pend && a.swing > 0.4) a.back = aim && this.back ? 1 : 0;
    a.look = fly || k.join ? k.ball.position : aim && this.aim ? this.aim.p : null;
    if (aim) {
      this.charge += dt;
      this.pu += dt / 0.92;
      const u = this.pu % 2;
      this.pw = u < 1 ? u : 2 - u;
      const inG = !!this.runOf(this.pw);
      if (inG && !this.wasG) {
        Snd.sfx.green();
        this.fx.rumble(0.0, 0.5, 40);
      }
      this.wasG = inG;
      Snd.tension(this.pw, inG);
    }
    this.stepT -= dt * a.speed;
    if (this.stepT < 0 && a.speed > 1 && a.pos.y < (a.gy ?? 0) + 0.05) {
      this.stepT = 1.35;
      Snd.sfx.step(a.speed / 5);
      if (a.speed > 4) this.fx.puff(V(a.pos.x, a.gy ?? 0, a.pos.z), V(0, 1, 0), 1, 0.16, '#cfc6b4', 0.22);
    }
    if (fly && !k.gift) {
      const s = k.sim,
        d = V(s.x, s.y, s.z).distanceTo(this.reachOf(k));
      a.reach =
        d < 2.3 &&
        (k.tt > 0.25 || k.judge?.events.length > 0) &&
        (k.judge?.ready || k.st === 'loose') &&
        ((s.x - a.pos.x) * s.vx + (s.z - a.pos.z) * s.vz < 2 || this.catchDist(k) < 1.2)
          ? V(s.x, s.y, s.z)
          : null;
      a.reachV = V(s.vx, s.vy, s.vz);
      a.two = s.y - a.pos.y < 1.55;
      if (
        k.st === 'loose' &&
        Math.hypot(s.x - a.pos.x, s.z - a.pos.z) < (k.tossed ? 1.0 : 0.85) &&
        Math.abs(s.y - a.pos.y) < (k.tossed ? 1.9 : 1.4) &&
        Math.hypot(s.vx, s.vy, s.vz) < (k.tossed ? 14 : 4.5) &&
        !this.bugnet &&
        this.handCan(k)
      ) {
        this.pickUp(k, () => {
          Snd.sfx.catch();
          this.fx.burst(k.ball.position, 0.4, '#ffffff', 0.14);
        });
      }
    } else if (!k.gift) a.reach = null;
  },
  /** which way the body points while its ball is in the air. Slow: it faces the ball and shuffles or backpedals. Fast: it turns
   * and runs like anybody would, opened up towards the ball. This is only how it looks: a.yaw is what the rules use */
  footwork(k, dt) {
    const a = k.a,
      v = Math.hypot(a.vel.x, a.vel.z);
    if (!(k.st === 'fly' || k.join) || k.pend || k.pk || a.spinT > 0 || (k.human && this.charge >= 0)) {
      a.heading = null;
      k.fastT = 0;
      return;
    }
    const b = k.ball.position,
      dx = b.x - a.pos.x,
      dz = b.z - a.pos.z,
      vd = Math.atan2(a.vel.x, a.vel.z);
    if (Math.hypot(dx, dz) > 0.35) k.ballWay = Math.atan2(dx, dz);
    const bd = (k.ballWay ??= a.yaw);
    /* a tap on a key is a step or two, not a turn */
    k.fastT = v > 2.9 ? (k.fastT || 0) + dt : v < 2.2 ? 0 : k.fastT || 0;
    let to = bd;
    if (k.fastT > 0.07) {
      const off = angleDiff(vd, bd),
        n = Math.abs(off);
      /* straight behind there are two ways to turn: keep to one */
      if (n < 2.5 || !k.openTo) k.openTo = off < 0 ? -1 : 1;
      to = vd + k.openTo * Math.min(k.join || a.mover?.soon?.left < 0.25 ? 0.85 : 0.5, n * 0.6);
    } else k.openTo = 0;
    a.heading ??= a.face;
    const d = angleDiff(a.heading, to);
    a.heading += clamp(d, -12 * dt, 12 * dt);
  },
  act() {
    // the one big button
    const k = this.me,
      m = this.match;
    if (k.st === 'hand' && !k.pend) {
      if (k.pk || k.join) return;
      if (this.t < (k.calmT || 0)) return void (this.eager = true);
      if (m && m.cur !== k) return;
      if (m?.wait > 0 || this.dare) return;
      if (m?.phase === 'copy' && Math.hypot(k.a.pos.x - m.spot.x, k.a.pos.z - m.spot.z) > 1.3)
        return this.ui.say(this.voices()[0].name, 'From the X. Those are the rules.', 2.4);
      if (!m && this.taken && Math.hypot(k.a.pos.x - this.found.spot.x, k.a.pos.z - this.found.spot.z) > 1.3)
        return this.ui.say(this.found.k.name, 'From the X. Or press C and call your own.', 2.6);
      this.windUp();
    } else if ((k.st === 'fly' || k.st === 'loose') && !k.gift) {
      this.reachOut(k);
      if ((k.catchCd || 0) > 0) return;
      const r = this.tryCatch(k, false);
      if (r) this.buf = 0;
      else if (k.st === 'fly') {
        if (k.judge?.ready && this.catchDist(k) > 1.65) {
          k.catchCd = 0.22;
          this.buf = 0;
        } else this.buf = 0.07;
      }
    }
  },
  hop() {
    this.parkourPress();
  },
};
