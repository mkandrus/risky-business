// Getting under the ball, catching it, what the throw was worth, and how close the two of you become (or how it leaves).
// Mixed into Game.prototype by game.js, so `this` is the game.
import { parent, missBy, nearMiss } from './parts.js';
import { THREE } from './render.js';
import { sentence, risk, FLAIR } from './shots.js';
import { dangerWord } from './danger.js';
import * as Snd from './audio.js';
import { esc, level, LEVELS } from './ui.js';
import { newCall } from './loop.js';
import { clamp, lerp, pick } from './util.js';
import { DT } from './physics.js';
import { LINES, DREAMS, DARES, has } from './lines.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** seconds after a catch in which the button does nothing: whoever pressed it still meant to catch. Held longer, it winds up */
const CALM = 0.4;
export const Catching = {
  // ---------- catching ----------
  reachOf(k) {
    const a = k.a,
      f = a.yaw;
    return V(a.pos.x + Math.sin(f) * 0.28, a.pos.y + 1.18, a.pos.z + Math.cos(f) * 0.28);
  },
  catchDist(k) {
    const s = k.sim,
      c = this.reachOf(k);
    return Math.hypot(s.x - c.x, (s.y - c.y) * 0.82, s.z - c.z);
  },
  catchChance(d) {
    if (d <= 0.55) return 1;
    if (d > 1.65) return 0;
    return lerp(1, 0.12, Math.pow((d - 0.55) / 1.1, 1.15));
  },
  // ---------- hand meets ball ----------
  // The button decides at once whether it is a catch, but only the hand's arrival tells you: words, score and landing sound wait
  // for it. What the button gets at once is reachOut. These decide when and where the hand gets there: the ball flies on
  // along its own path, the body moves over by whatever the arm can't reach, and only then does the ball stop. See MOVEMENT.md
  join(k, then, { bobble = false, settle = null } = {}) {
    const a = k.a,
      s = k.sim;
    if (!a.mover || k.pk || a.pk || !s) {
      then(V(s?.vx || 0, s?.vy || 0, s?.vz || 0));
      settle?.();
      return;
    }
    const q = { ...s },
      dt = DT,
      path = [[q.x, q.y, q.z, q.vx, q.vy, q.vz]];
    let hit = 0,
      bounce = 0;
    while (path.length < 130) {
      this.phys.step(q, dt, () => hit++);
      /* never too short to choose from: the ball may be about to touch down */
      if (hit && (bobble || hit > 2) && path.length > 6) break;
      if (hit && !bounce) bounce = path.length;
      path.push([q.x, q.y, q.z, q.vx, q.vy, q.vz]);
    }
    const plan = a.mover.whereToMeet(path, dt, k.jv || 0, { y0: s.y, bounce, quick: bobble });
    /* no leaning through walls */
    const [dx, dz] = plan.dir,
      far = Math.hypot(dx, dz);
    plan.room = 9;
    if (far > 0.02)
      plan.room = Math.max(
        0,
        this.phys.ray(a.pos.x, a.pos.y + 1, a.pos.z, dx / far, 0, dz / far, 1.6, this.phys.now, 0.12, k.id) - 0.22,
      );
    k.join = { path, dt, t: 0, T: plan.t, then, settle, bobble, real: 0, keys: [] };
    a.meet = plan;
    a.look = k.ball.position;
  },
  /** before the body moves: how long is left? */
  joinStep(k, dt) {
    const m = k.join;
    if (!m) return;
    if (!k.a.meet || k.pk || k.a.pk || (m.bobble ? k.st !== 'fly' : k.st !== 'hand')) {
      if (k.st === 'hand' && k.a.meet) return (m.t = m.T), this.joined(k);
      k.join = k.a.meet = null;
      m.settle?.(); /* something else took the ball: the shot still counts for what it was */
      return;
    }
    m.real += this.rdt || 0;
    m.t = Math.min(m.T, m.t + dt);
    if (m.T - m.t < dt * 0.35) m.t = m.T;
    if (k.a.meet) k.a.meet.left = m.T - m.t;
  },
  /** where the ball is on its way to the hand */
  joinBall(k, out) {
    const { path, dt, t } = k.join,
      i = Math.min(path.length - 1, Math.floor(t / dt)),
      j = Math.min(path.length - 1, i + 1),
      u = t / dt - i,
      a = path[i],
      b = path[j];
    out.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u));
    return a;
  },
  /** contact */
  joined(k) {
    const m = k.join,
      q = this.joinBall(k, k.ball.position);
    k.join = null;
    m.then(V(q[3], q[4], q[5]));
    k.a.meet = null;
    if (m.settle) {
      k.lag = m.real;
      m.settle();
      k.lag = 0;
    }
    /* keys that came in the meantime, for things you do with a ball in your hand */
    for (const e of m.keys) this.press(e);
  },
  /** the ball is in the hand from here on: v is how fast it came */
  palmed(k, v) {
    const b = k.ball.position,
      a = k.a;
    a.catchNow(v);
    a.holdPoint();
    k.gap = V(b.x - a.hand.x, b.y - a.hand.y, b.z - a.hand.z);
    if (k.gap.length() > 0.9) k.gap = null;
    k.gapT = 0;
    k.calmT = this.t + CALM;
  },
  /** the button went down: the body and a small sound answer at once, whatever comes of it */
  reachOut(k) {
    if (this.t - (this.reachedAt || -1) < 0.08) return;
    this.reachedAt = this.t;
    Snd.sfx.reach();
    this.fx.rumble(0.08, 0.18, 30);
    k.a.mover?.snatch(k.ball.position);
  },
  /** pick up a ball that is lying or rolling about */
  pickUp(k, then) {
    k.st = 'hand';
    k.tossed = false;
    k.a.hold = 1;
    k.a.reach = null;
    this.join(k, (v) => (this.palmed(k, v), then?.()));
    k.sim = null;
  },
  bobble(k, d) {
    k.catchCd = 0.32;
    this.join(k, () => this.slip(k, d), { bobble: true });
  },
  slip(k, d) {
    const s = k.sim,
      a = k.a,
      p = V(s.x, s.y, s.z),
      sp = Math.hypot(s.vx, s.vy, s.vz);
    a.sp.R.kick([0, 1.1, 1.4]);
    const out = V(s.x - a.pos.x, 0, s.z - a.pos.z);
    if (out.lengthSq() > 1e-4) out.normalize();
    else out.set(Math.sin(a.yaw), 0, Math.cos(a.yaw));
    s.vx = s.vx * 0.22 + out.x * (1.2 + Math.random() * 0.9) + (Math.random() - 0.5) * 1.4;
    s.vz = s.vz * 0.22 + out.z * (1.2 + Math.random() * 0.9) + (Math.random() - 0.5) * 1.4;
    s.vy = clamp(Math.abs(s.vy) * 0.25 + 1.8 + Math.random() * 0.7, 1.6, 3.4);
    s.wx += (Math.random() - 0.5) * 20;
    s.wz += (Math.random() - 0.5) * 20;
    Snd.bounce('cloth', Math.max(3.5, sp * 0.55), s.r, 2.5, 0);
    if (k.human) {
      this.fx.puff(p, V(0, 1, 0), 3, 0.22, '#ffffff', 0.28);
      this.fx.pop(V(p.x, p.y + 0.22, p.z), d > 1.15 ? 'Off the tips!' : 'Slipped!');
      this.fx.rumble(0.35, 0.15, 70);
    }
  },
  tryCatch(k, fromBuf = false) {
    if (!k.sim || (k.st !== 'fly' && k.st !== 'loose')) return false;
    if (k.a.spinT > 0 || (k.catchCd || 0) > 0) return false;
    const d = this.catchDist(k),
      bounced = !!(k.judge && k.judge.events.length > 0);
    if (k.st === 'loose') {
      if (d > (k.human ? 1.22 : 0.95)) return false;
      this.caught(k, d);
      return 'caught';
    }
    if (!bounced && k.tt < (k.human ? 0.35 : 0.2)) return false;
    if (k.human && k.call && !k.call.into && k.judge && !k.judge.ready && (!bounced || fromBuf || k.tt < 0.55))
      return false;
    if (!k.human) {
      if (d > 0.95) return false;
      this.caught(k, d);
      return 'caught';
    }
    const p = this.catchChance(d);
    if (p <= 0) return false;
    if (p < 1 && Math.random() > p) {
      this.bobble(k, d);
      return 'bobble';
    }
    this.caught(k, d);
    return 'caught';
  },
  caught(k, d = 0) {
    const loose = k.st === 'loose',
      gy = k.a.gy ?? 0;
    k.did.jump = k.a.pos.y - gy > 0.1;
    k.did.off = k.did.jump ? k.on : null; /* caught in the air, after jumping from this */
    const juice = !loose && (k.human || this.match?.cur === k);
    if (juice) k.grade = d < 0.55 ? 2 : d < 1.05 ? 1 : 0;
    const grade = k.grade;
    k.st = 'hand';
    k.a.hold = 1;
    k.a.reach = null;
    k.catchD = d;
    const landed = (v) => {
      this.palmed(k, v);
      if (juice) this.juiceCatch(k, d, v);
      Snd.sfx.catch(grade);
    };
    if (loose) {
      this.join(k, landed);
      k.sim = null;
      return;
    }
    const c = k.judge.call,
      j = k.judge;
    const ok = j.ready && !j.fail && !c.into && ['back', 'spin', 'jump'].every((q) => !c[q] || k.did[q]);
    const why = !j.events.length
      ? 'nothing'
      : c.into
        ? 'caughtbin'
        : j.fail === 'air'
          ? 'air'
          : !j.ready
            ? 'early'
            : 'flair';
    /* decided here, by the button. Told when the hand has the ball */
    this.join(k, landed, { settle: () => this.result(k, ok, why) });
  },
  result(k, ok, why, bin) {
    if (k.done) return;
    k.done = true;
    /* the wait for the hand has already used up some of the pauses below, so a turn takes as long as ever */
    const lag = k.lag || 0,
      called = k.call,
      j = k.judge,
      m = this.match,
      hits = [];
    for (const e of j.events)
      if (e.v > 0.8 && this.surf(e.s).call && parent(hits[hits.length - 1] || '') !== e.s)
        hits.push(e.p && this.surf(e.p).call ? e.p : e.s);
    if (k.st === 'fly') {
      k.st = 'loose';
      k.stuck = 0;
    }
    const free = !called && k.st === 'hand' && hits.length > 0;
    const did = called || { ...newCall(), hits: hits.slice(0, 5), ...k.did, into: why === 'binned' ? bin : null };
    if (!called && why === 'binned') ok = true;
    const r = risk(did, this.phys.surf),
      good = called ? ok : free || why === 'binned';
    k.shown = did;
    if (k.human) {
      this.cancel();
      if (good) {
        const lifted = this.love(k, this.storyShot(k, did, { style: r, called: !!called, ok: true }), did, called),
          pts = this.score(k, r, !!called);
        if (r < 7) this.murmur(true);
        if (called || r >= 3) k.a.emote(r >= 7 || (called && this.streak >= 4) ? 'big' : 'pump', r >= 7 ? 1.7 : 1.05);
        Snd.sfx.land(r);
        const word = !called
          ? 'Freestyle'
          : k.danger >= 7
            ? 'Risky business!'
            : r >= 8
              ? 'Unreal!'
              : why === 'sac'
                ? 'Sent it!'
                : k.grade === 0 && k.st === 'hand'
                  ? 'Fingertips!'
                  : r >= 5
                    ? 'Landed it'
                    : 'Clean';
        this.ui.stamp(
          word,
          [
            this.run ? `+${pts}` : '',
            k.danger >= 3 && k.danger < 7 ? dangerWord(k.danger) : '',
            k.rel === 'pure' ? 'Pure throw' : '',
            k.grade === 2 && why !== 'sac' ? 'Snatched' : '',
            this.streak > 1 && called ? `${this.streak} in a row` : '',
            called ? '' : sentence(did, this.phys.surf),
          ]
            .filter(Boolean)
            .join(' · '),
          r >= 8 ? 'big' : 'good',
          this.run ? 1.15 : 1.7,
        );
        if (r >= 7) {
          this.crowd();
          this.fx.spray(
            V(k.a.pos.x, k.a.pos.y + 2.1, k.a.pos.z),
            V(0, 1, 0),
            46,
            4.6,
            ['#ff5a1f', '#ffd23f', '#8fe3cf', '#ff7fb2', '#ffffff'],
            0.026,
            1.1,
            1.5,
          );
        }
        if (r > 4 && !this.run) {
          const w = pick([this.juno, this.teo]);
          setTimeout(() => this.ui.say(w.name, pick(LINES[w.id].you)), 700);
        }
        if (called && r >= 9 && !this.noReplay && !this.run && m)
          this.matchTape = { t: lag, label: this.tapeLabel(k, r) };
        else if (called && r >= 9 && !this.noReplay && !this.run) {
          this.queueReplay = 1.1 - lag;
          this.queueTape = this.tapeLabel(k, r);
        }
        if (called && !m) {
          k.call = this.call = null;
          if (this.run) this.nextDare(0.75 - lag);
        }
      } else if (called) {
        const lost = this.miss();
        if (k.data) k.data.bond += this.storyShot(k, did, { style: r, called: true, ok: false });
        this.save.stats.bails++;
        if (k.data) k.data.dropped++;
        Snd.sfx.bail();
        k.a.emote('bail', 1.25);
        this.murmur(false);
        const L = (s) => this.surf(s).label,
          /* hit the right thing but not the part: say which bit it was, from the closest try */
          near = j.nears
            .filter((q) => q.i === j.i)
            .map((q) => [missBy(this.phys, this.place, q.id, q.e), q])
            .sort((a, b) => a[0] - b[0])[0]?.[1],
          never = (d) =>
            near ? nearMiss(this.phys, this.place, near.id, near.e) : `Never hit ${L(called.hits[j.i]) || d}`;
        this.ui.stamp(
          'Bail',
          (why === 'early'
            ? never('')
            : why === 'air' || j.fail === 'air'
              ? 'It touched the ground'
              : why === 'flair'
                ? 'Forgot: ' +
                  ['back', 'spin', 'jump']
                    .filter((q) => called[q] && !k.did[q])
                    .map((q) => FLAIR[q].t)
                    .join(', ')
                : why === 'binned'
                  ? 'Wrong target'
                  : why === 'caughtbin'
                    ? `It had to go in ${L(called.into)}`
                    : j.ready
                      ? 'So close. You had it'
                      : never('the target')) + (lost > 2 ? `. ${lost} in a row, gone` : ''),
          'bad',
          near ? 2.4 : 1.35,
        );
        if (!this.run && Math.random() < 0.5) {
          const w = pick([this.juno, this.teo]);
          setTimeout(() => this.ui.say(w.name, pick(LINES[w.id].youmiss)), 600);
        }
      }
      if (this.tut === 1 && k.st === 'hand' && hits.length) {
        this.tut = 2;
        setTimeout(
          () =>
            this.ui.say('Juno', 'Okay, you can throw. Now say it first, then do it. Otherwise it does not count.', 5),
          1200,
        );
      } else if (this.tut === 2 && called && ok) {
        this.tut = 0;
        this.save.tut = 1;
        this.persist();
        setTimeout(
          () =>
            this.ui.say(
              'Teo',
              'They get it. Press G and we will dare you until you break. Or walk up to us and press E to play for letters.',
              8,
            ),
          2200,
        );
      }
      if (called) this.scoutPlayed(k, called, ok);
    } else {
      this.scoutTried(k, ok);
      const L = LINES[k.id];
      if (ok) {
        if (m) {
          k.a.cheer = 1.4;
          this.ui.stamp(`${k.name} made it`, '', 'bad', 1.5);
          setTimeout(() => this.ui.say(k.name, pick(L.made)), 300);
        }
      } else if (m) {
        k.a.emote('bail', 1.5);
        this.ui.stamp(`${k.name} missed`, '', 'good', 1.5);
        setTimeout(() => this.ui.say(k.name, pick(L.miss)), 300);
      }
      k.goal = k.st === 'loose' ? 'fetch' : null;
    }
    if (m && m.cur === k && (called || !k.human)) {
      if (this.isOnline?.() && this.onlineOnResult?.(k, ok, why, called, did)) return;
      k.call = null;
      if (k.human) this.call = null;
      m.wait = (good && k.human && r >= 6 ? 3.4 : 2.0) - lag;
      m.next = () => this.turnOver(k, ok, did);
    }
  },
  /** a small shot still gets a small answer from whoever is standing about */
  murmur(good) {
    for (const k of [this.juno, this.teo])
      if ((k.st === 'hand' || k.st === 'loose') && !k.goal && Math.random() < (k === this.teo ? 0.75 : 0.45))
        setTimeout(
          () =>
            this.kids.includes(k) &&
            !k.a.em &&
            k.a.emote(good ? pick(['clap', 'pump']) : 'bail', 1 + Math.random() * 0.4),
          150 + Math.random() * 350,
        );
  },
  crowd() {
    for (const k of [this.juno, this.teo])
      if (k.st === 'hand' || k.st === 'loose')
        k.a.emote(pick(['big', 'clap', 'clap', 'pump']), 1.2 + Math.random() * 0.5);
  },
  // ---------- attachment ----------
  love(k, g, did, called) {
    const d = k.data;
    if (!d) return;
    const a = level(d.bond);
    d.bond += g;
    d.landed++;
    const r = risk(did, this.phys.surf);
    if (r > d.best) {
      d.best = r;
      d.bestT = sentence(did, this.phys.surf);
    }
    this.save.stats.landed++;
    for (const x of DARES)
      if (called || x.c.from)
        if (this.cf.dares.some((q) => q[0] === x.id) && !this.save.dares[x.id] && has(did, x, k.did)) {
          this.save.dares[x.id] = 1;
          this.coins(x.pay);
          Snd.sfx.coin();
          setTimeout(() => this.ui.say('Dare done', `${x.t}. +${x.pay} coin${x.pay > 1 ? 's' : ''}`), 1800);
        }
    const l = level(d.bond);
    if (l > a) setTimeout(() => this.levelUp(d, l), 2700);
    const D = d.dream && !d.dreamed ? d.dream : null;
    if (
      D &&
      ((D === 'bell' && did.hits.some((h) => parent(h) === 'bell')) ||
        (D === 'steps' && k.steps.size >= 15) ||
        (D === 'far' && k.far >= 20) ||
        (D === 'funi' && did.hits.some((h) => this.cf.moving.includes(parent(h)))) ||
        (D === 'three' && new Set(did.hits.map(parent)).size >= 4))
    ) {
      d.dreamed = true;
      d.bond += 25;
      setTimeout(() => {
        this.ui.stamp(
          'Dream come true',
          `${d.name} got ${DREAMS.find((q) => q.id === D).t.replace(/^to /, 'to ')}`,
          'big',
          4,
        );
        Snd.sfx.land(12);
      }, 3000);
    }
    this.persist();
  },
  levelUp(d, l) {
    if (l === 1 && !d.dream)
      d.dream = /michel|sistin|leonard|raphael|raffael|botticel/i.test(d.name)
        ? 'chapel'
        : pick(DREAMS.filter((x) => x.id !== 'chapel')).id;
    const D = DREAMS.find((q) => q.id === d.dream);
    this.persist();
    Snd.sfx.land(9);
    if (l === 1) {
      this.ui.stamp(d.name, 'told you a secret', 'good', 3);
      setTimeout(() => this.ui.say(d.name, `I have a dream. It is ${D.t}.`, 7), 900);
    } else this.ui.stamp(LEVELS[l][1], `You can see further into ${d.name}'s bounces now`, 'good', 3.2);
  },
  splash(k) {
    const s = k.sim,
      d = V(s.x, s.y, s.z).distanceTo(this.R.cam.position);
    Snd.sfx.splash(d, 0);
    s.vx *= 0.12;
    s.vz = Math.abs(s.vz) * 0.1 + 0.16;
    if (!k.human) {
      k.st = 'none';
      k.ball.visible = false;
      this.ui.say(k.name, k.id === 'teo' ? 'Kevin found the water. I have a backup Kevin.' : 'He can swim. Next one.');
      if (k.judge && this.match?.cur === k) {
        k.st = 'fly';
        this.result(k, false, 'dropped');
      }
      k.st = 'none';
      setTimeout(() => {
        k.equip(k.data);
        k.goal = null;
      }, 1800);
      return;
    }
    if (k.st === 'fly') this.result(k, false, 'dropped');
    k.st = 'sea';
    this.water(k);
  },
  gone(k, how) {
    if (k.st === 'fly' && k.judge && !k.done) this.result(k, false, 'dropped');
    const d = k.data;
    if (k.human && how !== 'sea') {
      const t = this.roll(k, how);
      if (t === 'driver') {
        const s = k.sim,
          f = this.cf.safe;
        const from = { x: clamp(s.x, f[0] - 6, f[1]), y: s.y + 1, z: clamp(s.z, f[2] - 6, f[3] > 10 ? 14 : 5) };
        this.hurl(k, from, 1.8);
        this.thank(k, 'It came back!', this.driverSays(how));
        return;
      }
      if (t === 'puddle') this.hide(d);
    } else if (k.human && this.luck?.type === 'puddle') this.hide(d);
    this.luck = null;
    k.st = 'none';
    k.ball.visible = false;
    this.seaT = 0;
    this.ui.chase('');
    if (!k.human) {
      setTimeout(() => k.equip(k.data), 1500);
      return;
    }
    if (this.run) {
      this.run.lives = 0;
      const r = this.run;
      this.run = null;
      this.dare = null;
      this.spot = null;
      this.call = k.call = null;
      this.save.stats.run = Math.max(this.save.stats.run || 0, r.score);
    }
    this.streak = 0;
    Snd.heat(0);
    const dream = d.dream === (how === 'sea' ? 'sea' : 'bus');
    d.state = how;
    d.lostAt = this.place.name;
    d.left = Date.now();
    if (dream) d.dreamed = true;
    k.data = null;
    this.persist();
    this.farewell(d, how, dream);
  },
  farewell(d, how, dream) {
    this.openSheet(
      `<div><h2>${dream ? `${esc(d.name)} did it` : `${esc(d.name)} ${how === 'sea' ? this.cf.lost[0] : this.cf.ride[how][0]}`}</h2><div class="row">${d.thumb ? `<img src="${d.thumb}" width="150" height="150" alt="${esc(d.name)}">` : ''}</div><p>${dream ? `All ${esc(d.name)} ever wanted was ${DREAMS.find((q) => q.id === d.dream).t}. You got it there.` : how === 'sea' ? this.cf.lost[1] : this.cf.ride[how][1]}</p><p>${d.landed ? `Together you landed ${d.landed} shot${d.landed > 1 ? 's' : ''}.${d.bestT ? ` The best was ${esc(d.bestT)}.` : ''}` : 'You had only just met.'}${d.scuffs.length ? ` It carried a scuff from ${esc(d.scuffs[d.scuffs.length - 1].s)}.` : ''}</p>${dream ? '' : '<p>You knew the risk. That was the point of it.</p>'}<div class="row"><button class="hot" data-a="close">Say goodbye</button></div></div>`,
      {
        close: () => {
          if (!this.save.balls.some((b) => b.state === 'pocket') && this.save.coins < 1) {
            this.coins(1);
            setTimeout(() => this.ui.say('Juno', 'Here. One coin. Go meet somebody new.', 5), 700);
          }
          const n = this.save.balls.find((b) => b.state === 'pocket');
          if (n) this.you.equip(n);
          if (this.match && !n) this.dropMatch();
        },
      },
    );
  },
  arrived(k) {
    const d = k.data,
      dream = d.dream === 'chapel';
    d.state = 'chapel';
    if (dream) d.dreamed = true;
    d.left = Date.now();
    d.yard = this.sneak?.at?.z > 17.5; // the ring in the courtyard, not one behind a post
    k.data = null;
    this.persist();
    Snd.sfx.land(12);
    this.openSheet(
      `<div><h2>${esc(d.name)} lives here now</h2><div class="row">${d.thumb ? `<img src="${d.thumb}" width="150" height="150" alt="${esc(d.name)}">` : ''}</div><p>${d.yard ? 'In the courtyard, with the oranges and the washing. The guard is asleep. He will never know.' : 'Behind a post, under all of that. Nobody will ever look down.'}</p><p>${d.landed ? `${d.landed} shot${d.landed === 1 ? '' : 's'} together${d.bestT ? `, and the best was ${esc(d.bestT)}` : ''}.` : 'You had only just met.'} It came all the way from a 25-cent machine${d.from ? ` in ${esc(d.from.split(',')[0])}` : ''}.</p><p>${dream ? 'That was the dream. You kept your promise.' : 'It never asked for this. It has the best ceiling in the world now.'}</p><div class="row"><button class="hot" data-a="go">Walk out quietly</button></div></div>`,
      {
        go: () => {
          if (!this.save.balls.some((b) => b.state === 'pocket') && this.save.coins < 1) this.save.coins = 1;
          this.persist();
          this.travel(this.save.at || 'valparaiso');
        },
      },
    );
  },
};
