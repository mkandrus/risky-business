// The core loop: find a line, wind up, let go in the green, get under it, catch it. Then a harder one.
import { sweet } from './throwfx/gauge.js';
import { THREE } from './render.js';
import { meet, solve, sentence } from './shots.js';
import { landing, lands, rating, shortlist, twist, whole } from './dares.js';
import { counts, nameAt, shout } from './parts.js';
import { speedOf, leaveHand, handHigh } from './sim/throw.js';
import { BTN, pack } from './sim/input.js';
import { T } from './tuning.js';
import * as Snd from './audio.js';
import { esc, level } from './ui.js';
import { clamp, damp, smooth, pick, TAU, angleDiff } from './util.js';
import { PACE, EASE } from './rhythm.js';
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
  vel = speedOf;
export const Loop = {
  speed() {
    return vel(this.pw, this.lob || this.back, this.me.b);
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
  /** a finger on the picture while a shot is being called: add what is there. x and y from 0 to 1, from the top left */
  pickAt(x, y) {
    const at = (a, b) => {
      const q = this.pointed(this.look(this.R.through(a, b)));
      return q?.id && this.surf(q.id).call ? q.id : null;
    };
    /* a finger is thick: right under it first, then close around it */
    let id = at(x, y);
    for (let i = 0; i < 8 && !id; i++)
      id = at(x + (Math.cos(i * 0.785) * 20) / innerWidth, y + (Math.sin(i * 0.785) * 20) / innerHeight);
    if (!id) return Snd.sfx.tick();
    this.hover = id;
    this.addTarget();
  },
  /** would a throw at this power, with this aim, do the job and come back to somewhere you can reach? */
  works(pw, h, q, call, who) {
    return lands(this.throwing(h, q, call, who), call || this.me.call || newCall(), pw) ? 1 : 0;
  },
  /** everything a throw from here starts with */
  throwing(h, q, call, who) {
    return {
      phys: this.phys,
      place: this.place,
      ball: this.me.spec(),
      who: who || this.me.a.pos.clone(), // a check can take a few pictures, and you may walk on
      hand: h,
      aim: q.p,
      lob: call ? !!call.back : this.lob || this.back,
      t: this.phys.now + 0.06,
      twice: this.twiceKills,
    };
  },
  /** does this notch of the meter work? Small parts are only green if all of the notch does, not just its middle */
  *tryNotch(i, fine, h, q) {
    for (const f of fine ? [0.5, 0.15, 0.85] : [0.5])
      if (!(yield* landing(this.throwing(h, q), this.me.call || newCall(), (i + f) / N))) return 0;
    return 1;
  },
  /** where the ball will leave from once you have finished turning to face your aim. Without this the green is wrong for the first quarter second */
  aimHand() {
    return leaveHand(this.me.p, this.yaw, this.back);
  },
  /** is an exact part called? Those need finer and dearer sums, so fewer of them each frame */
  get fine() {
    return !!this.me.call?.hits.some((s) => s.includes('.'));
  },
  /**
   * Work out some more of the green on the meter: at most n notches, and no longer than ms. One throw takes a fast laptop 0.3 ms and a slow
   * phone 5 to 20, so what doesn't fit goes on in the next picture, where it stopped.
   */
  scan(n, ms = 2) {
    const k = this.me;
    if (!k.data || k.st !== 'hand' || k.pend) {
      this.zone = this.notch = null;
      return;
    }
    const h = this.aimHand(),
      q = this.aimPoint(),
      fine = this.fine,
      end = performance.now() + ms;
    this.aim = q;
    this.zone ||= new Uint8Array(N);
    if (fine) n = Math.max(1, Math.round(Math.min(n, 9) / 3));
    /* another call or another ball: what was begun answers an old question */
    if (this.notch && (this.notch.call !== k.call || this.notch.ball !== k.data)) this.notch = null;
    while (n > 0) {
      if (!this.notch) {
        this.zi = ((this.zi || 0) + 7) % N;
        this.notch = { i: this.zi, call: k.call, ball: k.data, run: this.tryNotch(this.zi, fine, h, q) };
      }
      const r = this.notch.run.next();
      if (r.done) {
        this.zone[this.notch.i] = r.value;
        this.notch = null;
        n--;
      }
      if (performance.now() >= end) break;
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
    this.back = !!this.me.call?.back;
    if (this.fine) this.zone = this.notch = null; /* fills in within a few frames. Better empty than out of date */
    this.scan(N, 12);
    Snd.tension(0);
    this.fx.kick(0, 0, 0, -14, 0);
  },
  cancel() {
    this.hold = false;
    if (this.charge >= 0) this.pulse |= BTN.CANCEL;
  },
  /** the button came up. What was shown is what happens: the simulation has already fixed the throw */
  letGo(k, e) {
    const run = this.runOf(e.power),
      best = run && sweet(run.a, run.b);
    Snd.tension(-1);
    k.rel = !run ? 'wild' : e.power >= best.a && e.power <= best.b ? 'pure' : 'good';
    if (this.match?.phase === 'set' && !k.call) this.ui.say(this.voices()[0].name, 'Press C to call it.', 2.4);
    this.zone = null;
    k.a.wind = 1;
    k.a.back = e.back ? 1 : 0;
    k.a.throwNow();
  },
  /** the arm starts now; the ball leaves the hand a few frames later, when the arm gets there */
  throwSoon(k, b, back) {
    k.a.back = back ? 1 : 0;
    k.a.throwNow();
    k.pend = { t: back ? 0.088 : 0.062, b, back };
  },
  pending(k, dt) {
    const p = k._pend; // only the kids' throws. A player's arm is timed by the simulation
    if (!p || (p.t -= dt) > 0) return;
    k.pend = null;
    p.b.t = this.phys.now;
    k.sim = p.b;
    this.release(k, p.back);
    this.trickOut(k);
    this.thrown(k);
  },
  /** what a throw feels like */
  thrown(k) {
    if (this.tfx) return this.tfx.thrown(k);
    const b = k.b,
      v = Math.hypot(b.vx, b.vy, b.vz),
      f = this.fx;
    f.puff(k.a.pos, V(0, 1, 0), 3, 0.35, '#cfc6b4', 0.35);
    if (k.human) {
      f.kick(0.1 + v * 0.012, 0, (Math.random() - 0.5) * 0.5, 26 + v * 2.4, 0.5 + v * 0.03);
      f.punch = Math.max(f.punch, 0.25 + v * 0.03);
      f.rumble(0.2 + v * 0.03, 0.5, 90);
      if (k.rel === 'pure') {
        f.burst(b, 0.9, '#8fffc4', 0.22);
        f.pop(V(b.x, b.y + 0.25, b.z), 'Pure', 'mint');
        Snd.sfx.pure();
      }
    }
  },
  // ---- impacts ----
  juiceHit(k, e, r) {
    if (this.tfx) return this.tfx.hit(k, e, r);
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
  juiceCatch(k, d, v, at) {
    if (this.tfx) return this.tfx.caughtBy(k, d, v, at);
    const f = this.fx,
      g = k.grade,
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
    this.tfx.sag();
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
    if (!k.data || this.match || this.sneak || this._adv || k.st !== 'hand') return;
    this.streak = 0;
    Snd.heat(0);
    this.run = { score: 0, lives: 3, n: 0 };
    this.ui.stamp('Dare run', 'Three misses', 'good', 1.5);
    Snd.sfx.tape();
    this.nextDare(0.7);
  },
  nextDare(wait = 0.5) {
    this.dare = { t: wait, gen: null };
    this.call = this.me.call = null;
  },
  /** what the sums in dares.js need to know. skip: 'you', and a friend who stands in the way counts */
  odds(skip = 'crew') {
    return {
      phys: this.phys,
      place: this.place,
      ball: this.me.spec(),
      t: this.phys.now + 0.06,
      skip,
      strict: skip === 'you',
    };
  },
  /** how fair a dare is from here: can you see it, reach it, and how forgiving is it. In steps */
  rating(q, p, n, want, skip) {
    return rating(this.odds(skip), q, { x: p.x, y: p.y, z: p.z, tall: this.me.p.tall }, n, want);
  },
  rateDare(...a) {
    return whole(this.rating(...a));
  },
  dareStep(dt) {
    const D = this.dare,
      k = this.me;
    if (!D || (D.t -= dt) > 0 || k.st !== 'hand') return;
    // nothing fair from where you stand, three times over? Then it is a dare from the middle of the square: the mark shows where
    const at = D.home || k.a.pos,
      p = { x: at.x, y: at.y, z: at.z, tall: k.p.tall },
      n = this.run?.n ?? 2,
      seen = (this.seen ||= []);
    if (!D.gen)
      D.gen = solve(this.phys, this.place, this.movers, p, { x: p.x, y: p.y + handHigh(p.tall), z: p.z }, k.spec(), {
        tries: 1100,
        enough: 90,
        parts: n < 2 ? 0 : 0.35,
      });
    for (let i = 0; i < 4; i++) {
      if (!D.cand) {
        const r = D.gen.next();
        if (!r.done) continue;
        D.cand = shortlist(r.value, n, seen);
        D.res = [];
        return;
      }
      if (D.cand.length) {
        D.res.push(this.rateDare(D.cand.shift(), p, n, undefined, 'you'));
        return;
      }
      const best = D.res.filter((q) => q.s > -4).sort((a, b) => b.s - a.s)[0];
      D.cand = null;
      if (!best) {
        this.seen = [];
        D.gen = null;
        if ((D.tries = (D.tries || 0) + 1) > 2) {
          const [x, y, z] = this.cf.respawn;
          D.home = { x, y: this.phys.ground(x, y + 1.5, z, this.phys.now, 'crew'), z };
        }
        return;
      }
      const c = { ...newCall(), ...twist(this.odds('you'), best, p, n) };
      seen.push(c.hits.join());
      if (seen.length > 7) seen.shift();
      this.dare = null;
      this.call = k.call = c;
      this.spot = { x: p.x, y: D.home ? p.y : (k.a.gy ?? p.y), z: p.z, aim: best.hit }; // aim: where a throw was found that works
      Snd.sfx.dare();
      if (this.net) return; // nobody there who could say it
      const w = pick([this.juno, this.teo]).name;
      this.ui.chat(
        w,
        pick([
          'Off you go.',
          'I dare you.',
          'Easy. Probably.',
          `${k.data.name} can take it.`,
          'Grandma can do this.',
          'You will not.',
          'For the culture.',
        ]),
        2,
      );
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
    const paid = this.pay(Math.floor(r.score / 120));
    this.persist();
    this.ui.stamp(
      best && r.score ? `${r.score}. New best!` : `${r.score} points`,
      `${r.n} landed${paid && `, ${paid}`}. Best ${S.run || 0}. Press G to retry`,
      best ? 'yes' : 'good',
      3,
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
  /** turns keys, mouse and pad into this tick's input, and tells the body what to show */
  control(dt) {
    const K = this.keys,
      k = this.me,
      a = k.a,
      ax = this.pad || this.touchRun || { x: 0, z: 0 },
      play = this.mode === 'play' && !this.editing && !this.cine,
      aim = this.charge >= 0;
    let mx = play ? (K.KeyD ? 1 : 0) - (K.KeyA ? 1 : 0) + ax.x : 0,
      mz = play ? (K.KeyW ? 1 : 0) - (K.KeyS ? 1 : 0) + ax.z : 0;
    const l = Math.max(1, Math.hypot(mx, mz)),
      inp = Math.hypot(mx, mz) > 0.05;
    mx /= l;
    mz /= l;
    // footwork: if the player asked for it, drift under the ball with no keys held
    const g = this.ringAt;
    this.assist = false;
    if (this.auto('run') && !inp && k.st === 'fly' && g && k.tt > 0.1) {
      const dx = g.x - a.pos.x,
        dz = g.z - a.pos.z,
        d = Math.hypot(dx, dz),
        q = Math.min(4.6, (d - 0.24) * 8) / T.move.run,
        s = Math.sin(this.yaw),
        c = Math.cos(this.yaw);
      if (d > 0.28) {
        mx = ((dz * s - dx * c) / d) * q;
        mz = ((dx * s + dz * c) / d) * q;
        this.assist = true;
      }
    }
    if (!play) this.hold = false;
    const busy = !this.net && (this.bugnet || this.lifting || this.rising); // both hands are on the net, on a grate, or it is leaving
    if (busy) mx = mz = 0;
    // where you want to go, in the world. A ball bounced on the move has to know (bouncing.js), and then you ease into it at walking pace
    {
      const s = Math.sin(this.yaw),
        c = Math.cos(this.yaw),
        v = T.move.run,
        x = (s * mz - c * mx) * v,
        z = (c * mz + s * mx) * v;
      if (k.st === 'dribble' || (this.net && k.nb?.on)) {
        this.wish = { x: x * PACE, z: z * PACE };
        const w = (this.eased ||= { x: k.p.vx, z: k.p.vz });
        w.x = damp(w.x, this.wish.x, EASE, dt);
        w.z = damp(w.z, this.wish.z, EASE, dt);
        mx = (w.z * s - w.x * c) / v;
        mz = (w.x * s + w.z * c) / v;
      } else {
        this.wish = { x, z };
        this.eased = null;
      }
    }
    const b =
      (this.hold ? BTN.THROW : 0) |
      (this.back ? BTN.BACK : 0) |
      (this.lob ? BTN.LOB : 0) |
      (play && (K.ShiftLeft || K.ShiftRight || K.sprint) ? BTN.SPRINT : 0) |
      (play && (K.KeyZ || K.slide) ? BTN.SLIDE : 0) |
      (play && (K.jump || (this.hopT = Math.max(0, (this.hopT || 0) - dt)) > 0) ? BTN.JUMP : 0) |
      (aim && (K.ShiftLeft || K.sprint) ? BTN.LOCK : 0) |
      // F is behind the back while winding up, and the ball's own trick once it flies
      (play && K.KeyF && this.charge < 0 ? BTN.ABILITY : 0) |
      (play && K.KeyE && this.dogs?.hand ? BTN.USE : 0) |
      (play && K.KeyR && this.rules.sigs ? BTN.SIG : 0) | // the signature move. The simulation knows when it counts
      (this.net && k.nb?.on && !k.nb.hit ? BTN.BOUNCE : 0) |
      (this.editing || busy ? BTN.FACE : 0) |
      this.pulse;
    // this.aim is as old as the throw once the ball is gone, and some moves go where you point right now
    const at = (k.st === 'hand' && this.aim) || ((aim || k.b.sig || k.b.sigR) && this.aimPoint());
    this.input = pack({ b, mx, mz, yaw: this.yaw, pitch: this.pitch, aim: at?.p });
    // ---- what the body shows ----
    const fly = k.st === 'fly' || k.st === 'loose';
    a.wantReady = k.st === 'fly';
    a.wind = damp(a.wind, aim ? 0.72 + 0.28 * this.pw : 0, aim ? 17 : 24, dt);
    a.full = aim ? this.pw : 0;
    if (!k.pend && a.swing > 0.4) a.back = aim && this.back ? 1 : 0;
    a.look = fly ? k.ball.position : aim && this.aim ? this.aim.p : this.dogs?.petting || null;
    if (aim) {
      const inG = !!this.runOf(this.pw);
      if (inG && !this.wasG) {
        Snd.sfx.green();
        this.fx.rumble(0.0, 0.5, 40);
      }
      this.wasG = inG;
      Snd.tension(this.pw, inG);
    }
    this.stepT -= dt * a.speed;
    if (a.steps !== undefined) this.stepT = a.steps === this.stepN ? 1 : ((this.stepN = a.steps), -1); // heard when a foot lands
    if (this.stepT < 0 && a.speed > 1 && k.p.mode === 0) {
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
        (s.x - a.pos.x) * s.vx + (s.z - a.pos.z) * s.vz < 2
          ? V(s.x, s.y, s.z)
          : null;
      a.two = s.y - a.pos.y < 1.55;
    } else if (!k.gift) a.reach = null;
  },
  act() {
    // the one big button
    const k = this.me,
      m = this.match;
    if (this.net?.mate()) return void (this.pulse |= BTN.CATCH); // somebody else's ball
    if (k.st === 'hand' && !k.pend) {
      if (m && m.cur !== k) return;
      if (m?.wait > 0 || this.dare) return;
      if (m?.phase === 'copy' && Math.hypot(k.a.pos.x - m.spot.x, k.a.pos.z - m.spot.z) > 1.3)
        return this.ui.say(this.voices()[0].name, 'From the X.', 2.4);
      if (!m && this.taken) {
        // a kid's shot is thrown from their X. Further away than a few steps you clearly want to do something else
        const far = Math.hypot(k.a.pos.x - this.found.spot.x, k.a.pos.z - this.found.spot.z);
        if (far > 4) this.scoutDrop();
        else if (far > 1.3) return this.ui.say(this.found.k.name, 'From the X.', 2.6);
      }
      this.hold = true;
    } else if ((k.st === 'fly' || k.st === 'loose') && !k.gift) {
      this.pulse |= BTN.CATCH;
      k.a.sp.R.kick([0, 0.9, 1.2]);
    }
  },
  /** a whole jump from one call, for scripts. Keys use leap() */
  hop() {
    this.hopT = 0.3;
    this.pulse |= BTN.JUMP;
  },
};
