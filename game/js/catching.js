// Getting under the ball, catching it, what the throw was worth, and how close the two of you become (or how it leaves).
// Mixed into Game.prototype by game.js, so `this` is the game.
import { parent, missBy, nearMiss, shout } from './parts.js';
import { THREE } from './render.js';
import { sentence, risk, FLAIR } from './shots.js';
import { dangerWord } from './danger.js';
import { wantsToGo, dreamOf } from './secrets.js';
import * as Snd from './audio.js';
import { esc } from './ui.js';
import { newCall } from './loop.js';
import { clamp, lerp, pick } from './util.js';
import { DARES, has } from './lines.js';
import { says } from './cast/index.js';
import { brief } from './ui/el.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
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
  /** off the fingertips. The simulation has already popped the ball up */
  bobble(k, e) {
    const p = V(e.x, e.y, e.z);
    k.a.sp.R.kick([0, 1.1, 1.4]);
    k.a.fumble?.();
    Snd.bounce('cloth', 4.5, k.b.r, 2.5, 0);
    if (this.tfx) return this.tfx.fumbled(k, e);
    this.fx.puff(p, V(0, 1, 0), 3, 0.22, '#ffffff', 0.28);
    this.fx.pop(V(p.x, p.y + 0.22, p.z), 'Off the tips!');
    this.fx.rumble(0.35, 0.15, 70);
  },
  /** the kids' own catching: they think rather than press buttons */
  tryCatch(k) {
    if (!k.sim || (k.st !== 'fly' && k.st !== 'loose') || this.catchDist(k) > 0.95) return false;
    if (k.st === 'fly' && !k.judge?.events.length && k.tt < 0.2) return false;
    this.snatch(k);
    return 'caught';
  },
  /** hands closed on it. e: the catch event, { d, grade, loose, vx, vy, vz, x, y, z, air } */
  caught(k, e) {
    const v = V(e.vx, e.vy, e.vz);
    k.a.catchNow(v, e.q);
    k.a.hold = 1;
    k.a.reach = null;
    k.tossed = false;
    k.b.tossed = 0;
    k.catchD = e.d;
    if (e.loose) {
      Snd.sfx.catch();
      if (k.human) this.fx.burst(V(e.x, e.y, e.z), 0.4, '#ffffff', 0.14);
      return;
    }
    if (!k.judge || k.done) return;
    k.did.jump = !!e.air;
    k.grade = e.grade === 'perfect' ? 2 : e.grade === 'snatched' ? 0 : 1;
    if (k.human || this.match?.cur === k) this.juiceCatch(k, e.d, v, V(e.x, e.y, e.z));
    Snd.sfx.catch(k.grade);
    const c = k.judge.call,
      j = k.judge;
    const ok = j.ready && !j.fail && !c.into && ['back', 'spin', 'jump'].every((q) => !c[q] || k.did[q]);
    this.result(
      k,
      ok,
      !j.events.length ? 'nothing' : c.into ? 'caughtbin' : j.fail === 'air' ? 'air' : !j.ready ? 'early' : 'flair',
    );
  },
  /** a called shot in five words at most: 'Mural + Stairs' */
  shotName(c) {
    const n = [...c.hits, c.into].filter(Boolean).map((id) => shout(this.surf(id).label));
    let t = n.join(' + ');
    while (n.length > 1 && t.split(' ').filter((w) => w !== '+').length > 5) {
      n.pop();
      t = n.join(' + ');
    }
    return t;
  },
  result(k, ok, why, bin) {
    if (k.done) return;
    k.done = true;
    const called = k.call,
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
    if (good && m?.phase === 'set' && m.cur === k && !did.free) (m.use = k.from.use), (m.how = this.copyOf(k.from, k)); // what whoever copies it gets
    if (k.human) {
      this.cancel();
      if (good) {
        this.storyShot(k, did, { style: r, called: !!called, ok: true });
        const lifted = this.love(k, did, called),
          pts = this.score(k, r, !!called),
          near = k.danger >= 3 ? dangerWord(k.danger) : '';
        if (called || r >= 3) k.a.emote(r >= 7 || (called && this.streak >= 4) ? 'big' : 'pump', r >= 7 ? 1.7 : 1.05);
        Snd.sfx.land(r);
        // one word. The line under it is only ever the shot you called
        this.ui.stamp(
          k.danger >= 7
            ? 'Risky business!'
            : k.st !== 'hand' || k.grade === 1
              ? 'Clean'
              : k.grade === 2
                ? 'Perfect'
                : 'Caught',
          [k.danger < 7 && near, called ? this.shotName(called) : ''].filter(Boolean).join(' · '),
          'yes',
          this.run ? 1 : 1.3,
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
          setTimeout(() => this.ui.chat(w.name, says(w.who, 'you')), 700);
        }
        if (called && r >= 9 && !this.noReplay && !this.run && m)
          this.matchTape = { t: 0, label: this.tapeLabel(k, r) };
        else if (called && r >= 9 && !this.noReplay && !this.run) {
          this.queueReplay = 1.1;
          this.queueTape = this.tapeLabel(k, r);
        }
        if (called && !m) {
          k.call = this.call = null;
          if (this.run) this.nextDare(0.75);
        }
      } else if (called) {
        const lost = this.miss();
        this.storyShot(k, did, { style: r, called: true, ok: false });
        this.save.stats.bails++;
        if (k.data) k.data.dropped++;
        Snd.sfx.bail();
        k.a.emote('bail', 1.25);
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
                  : why === 'tire'
                    ? 'Under a wheel'
                    : why === 'hole'
                      ? 'Down a hole'
                      : why === 'wet'
                        ? `Into ${this.cf.sea}`
                        : why === 'caughtbin'
                          ? `It had to go in ${L(called.into)}`
                          : j.ready
                            ? 'So close'
                            : never('the target')) + (lost > 2 ? `. ${lost} in a row lost` : ''),
          'bad',
          near ? 2 : 1.3,
        );
        if (!this.run && Math.random() < 0.5) {
          const w = pick([this.juno, this.teo]);
          setTimeout(() => this.ui.chat(w.name, says(w.who, 'youmiss')), 600);
        }
      }
      if (this.tut === 1 && k.st === 'hand' && hits.length) {
        this.tut = 2;
        setTimeout(() => this.ui.say(this.juno.name, 'Now call it first.', 5), 1200);
      } else if (this.tut === 2 && called && ok) {
        this.tut = 0;
        this.save.tut = 1;
        this.persist();
        setTimeout(() => this.ui.say(this.teo.name, 'Press G for a dare.', 8), 2200);
      }
      if (called) this.scoutPlayed(k, called, ok);
    } else {
      this.scoutTried(k, ok);
      if (ok) {
        if (m) {
          k.a.cheer = 1.4;
          this.ui.stamp(`${k.name} made it`, '', 'good', 1.2);
          setTimeout(() => this.ui.chat(k.name, says(k.who, 'made')), 300);
        }
      } else if (m) {
        k.a.emote('bail', 1.5);
        this.ui.stamp(`${k.name} missed`, '', 'good', 1.2);
        setTimeout(() => this.ui.chat(k.name, says(k.who, 'miss')), 300);
      }
      k.goal = k.st === 'loose' ? 'fetch' : null;
    }
    if (m && m.cur === k && (called || !k.human)) {
      k.call = null;
      if (k.human) this.call = null;
      m.wait = good && k.human && r >= 6 ? 3.4 : 2.0;
      m.next = () => this.turnOver(k, ok, did);
    }
  },
  crowd() {
    for (const k of [this.juno, this.teo])
      if (k.st === 'hand' || k.st === 'loose')
        k.a.emote(pick(['big', 'clap', 'clap', 'pump']), 1.2 + Math.random() * 0.5);
  },
  // ---------- attachment ----------
  love(k, did, called) {
    const d = k.data;
    if (!d) return;
    d.landed++;
    const r = risk(did, this.phys.surf);
    if (r > d.best) {
      d.best = r;
      d.bestT = sentence(did, this.phys.surf);
    }
    this.save.stats.landed++;
    if (called)
      for (const x of DARES)
        if (this.cf.dares.some((q) => q[0] === x.id) && !this.save.dares[x.id] && has(did, x)) {
          this.save.dares[x.id] = 1;
          this.coins(x.pay);
          Snd.sfx.coin();
          setTimeout(() => this.ui.say('Dare done', `${x.t}. +${x.pay} coin${x.pay > 1 ? 's' : ''}`), 1800);
        }
    this.wishShot(k, did);
    this.persist();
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
      this.ui.say(k.name, says(k.who, 'lost'));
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
    if (k.st === 'fly') this.result(k, false, 'wet');
    k.st = 'sea';
    this.water(k);
  },
  gone(k, how) {
    if (k.st === 'fly' && k.judge && !k.done) this.result(k, false, 'dropped');
    if (this.relicHome(k) || this.familyHome(k)) return;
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
    const dream = wantsToGo(d, how),
      bye = this.goodbye(k, d, how, dream);
    d.state = how;
    d.lostAt = this.place.name;
    d.left = Date.now();
    if (dream) {
      d.dreamed = true;
      this.giveToken(d);
    }
    k.data = null;
    this.persist();
    this.farewell(d, how, dream, bye);
  },
  fate(how) {
    return how === 'sea' ? this.cf.lost : how === 'over' ? this.cf.over : this.cf.ride[how];
  },
  farewell(d, how, dream, bye) {
    const [title, story] = this.fate(how) || ['is gone', ''],
      p = (t) => (t ? `<p>${t}</p>` : '');
    this.openSheet(
      `<div class="bye"><h2>${dream ? `${esc(d.name)} did it` : `${esc(d.name)} ${title}`}</h2><div class="row">${d.story?.pic ? `<img class="byepic" src="${d.story.pic}" width="150" height="150" alt="You and ${esc(d.name)}">` : ''}${d.thumb ? `<img src="${d.thumb}" width="150" height="150" alt="${esc(d.name)}">` : ''}</div>${dream ? p(`All ${esc(d.name)} ever wanted was ${esc(dreamOf(d).t)}. You got it there. It will turn up in Rome, among the relics, and it left you a golden token for the ball machine.`) : p(story) + p(esc(bye.how))}${p(esc(bye.story))}${p(esc(bye.last))}${this.missed(d)}<div class="row"><button class="hot" data-a="close">Say goodbye</button></div></div>`,
      {
        close: () => {
          if (!this.save.balls.some((b) => b.state === 'pocket') && this.save.coins < 1) {
            this.coins(1);
            setTimeout(() => this.ui.say(this.juno.name, 'Here, one coin.', 5), 700);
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
      dream = dreamOf(d)?.cost === 'chapel';
    d.state = 'chapel';
    if (dream) {
      d.dreamed = true;
      this.giveToken(d);
    }
    d.left = Date.now();
    d.yard = this.sneak?.at?.z > 17.5; // the ring in the courtyard, not one behind a post
    k.data = null;
    this.persist();
    Snd.sfx.land(12);
    this.openSheet(
      `<div><h2>${esc(d.name)} lives here now</h2><div class="row">${d.thumb ? `<img src="${d.thumb}" width="150" height="150" alt="${esc(d.name)}">` : ''}</div><p>${d.yard ? 'In the courtyard, with the oranges and the washing. The guard is asleep. He will never know.' : 'Behind a post, under all of that. Nobody will ever look down.'}</p><p>${d.landed ? `${d.landed} landed${d.bestT ? `<br>Best: ${esc(brief(d.bestT))}` : ''}` : ''}</p><p>${dream ? 'That was the dream. You kept your promise. It left you a golden token for the ball machine.' : 'It never asked for this. It has the best ceiling in the world now.'}</p><div class="row"><button class="hot" data-a="go">Walk out quietly</button></div></div>`,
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
