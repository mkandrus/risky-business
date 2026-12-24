// What a ball has been through with you: where it bounced, the shots that nearly cost you the ball, the close calls. Also what a shot
// does for the two of you, and balls that wait in a town because you left without them.
// Mixed into Game.prototype by game.js, so `this` is the game. The pages that show it are in passport.js.
import { THREE } from './render.js';
import { BallMesh, traitOf } from './ball.js';
import { sentence } from './shots.js';
import { Danger, Spot, Aim, dangerWord, dangerStep } from './danger.js';
import { level } from './ui.js';
import { PLACES } from './places.js';
import { DREAMS } from './lines.js';
import { pick } from './util.js';
import {
  storyOf,
  sides,
  grow,
  seeing,
  luckOf,
  relation,
  freshness,
  worth,
  EVERYDAY,
  BRAVE,
  FIRST,
  countries,
  HINTS,
  untold,
} from './bond.js';
import * as Snd from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const MOST = 5 /* risky shots remembered */,
  THERE = 0.7; /* how often a ball is still where you left it, each time you come back */

export const knows = (d) => level(d.bond) >= 1;
export const inBag = (save) => save.balls.filter((b) => b.state === 'pocket');
/** a dream that costs you the ball makes it a relic */
export const isRelic = (d) =>
  d.state === 'relic' ||
  (!!d.dreamed &&
    (['sea', 'chapel'].includes(d.dream)
      ? d.state === d.dream
      : d.dream === 'bus' && !['pocket', 'left', 'abandoned', 'sea', 'chapel'].includes(d.state)));

export const Story = {
  // ---------- risk ----------
  /** the ball has just left your hand */
  riskThrow(k) {
    k.risk = null;
    k.bounced = 0;
    if (!k.human || !k.data || !k.sim) return;
    const S = (this.spotRisk ||= new Spot(this.phys, this.cf));
    k.risk = new Danger(this.phys, this.cf, k.sim, S.finish(k.a.pos, k.spec()), this.aimRisk?.wide);
    this.aimRisk = null;
  },
  /** what the risk would be, while you wind up. make(speed): the ball as it would leave your hand */
  riskAim(make, speed) {
    const A = (this.aimRisk ||= new Aim(this.phys, this.cf));
    A.think(make, speed);
    if (A.list.length < 6) return null;
    const d = A.value(this.spotRisk?.value);
    return [dangerWord(d), dangerStep(d)];
  },
  storyStep(dt) {
    for (const k of this.kids) if (k.risk && k.st === 'fly') k.risk.think(2);
    if (this.charge < 0 && this.aimRisk && !this.me.pend) this.aimRisk = null;
    if (this.mode !== 'play') return;
    const me = this.me;
    if (me.human && me.data) {
      storyOf(me.data).secs += dt;
      grow(me.data, { known: (EVERYDAY.minute * dt) / 60 });
      this.tellStep(dt, me);
      if (me.st === 'hand' && !me.pk) (this.spotRisk ||= new Spot(this.phys, this.cf)).think(me.a.pos, me.spec());
    }
    this.waitStep(dt);
    this.riseStep(dt);
    this.relicStep(dt);
  },
  // ---------- remembering ----------
  storyHit(k, e) {
    if (!k.human || !k.data || e.v < 0.8) return;
    const s = storyOf(k.data),
      id = this.place.name,
      been = countries(k.data).length,
      today = new Date().toDateString();
    s.bounces++;
    (s.places[id] ||= { first: Date.now(), bounces: 0, landed: 0 }).bounces++;
    /* one throw is only worth so much, however long the ball rattles about. Bouncing along is counted in bouncing.js */
    k.bounced = (k.bounced || 0) + EVERYDAY.bounce;
    if (k.st !== 'dribble' && k.bounced <= EVERYDAY.throwMost) grow(k.data, { known: EVERYDAY.bounce });
    if (been && countries(k.data).length > been) grow(k.data, { known: EVERYDAY.country });
    if (s.day !== today) {
      if (s.day) grow(k.data, { known: EVERYDAY.day });
      s.day = today;
      s.days = (s.days || 0) + 1;
      s.taps = 0;
    }
  },
  /** a throw is over: what it did for the two of you, and what is worth remembering */
  storyShot(k, did, { style, called, ok }) {
    const danger = k.risk?.finish() ?? 0,
      d = k.data;
    k.risk = null;
    k.danger = danger;
    if (!d) return;
    const s = storyOf(d),
      t = sentence(did, this.phys.surf);
    grow(d, worth({ style, danger, called, ok, fresh: freshness(s, t) }));
    if (ok && danger >= BRAVE && !s.dared) {
      s.dared = 1;
      grow(d, { risk: FIRST });
      /* "one really risky thing" is the promise, whatever kind of ball it is */
      if (!knows(d)) d.bond = s.risk = Math.max(d.bond, 10);
    }
    s.top = Math.max(s.top || 0, danger);
    if (ok) {
      if (s.places[this.place.name]) s.places[this.place.name].landed++;
      if (danger >= 1.5) {
        const same = s.shots.find((q) => q.t === t && q.place === this.place.name);
        if (!same) s.shots.push({ t, danger, style, place: this.place.name, at: Date.now() });
        else if (danger > same.danger) Object.assign(same, { danger, at: Date.now() });
        s.shots = s.shots.sort((a, b) => b.danger - a.danger).slice(0, MOST);
      }
    } else if (danger >= 3) s.brave++;
  },
  /** the first rescue is worth everything. After that it is a habit, and falling in must never pay better than landing it */
  rescue(d, n) {
    const s = storyOf(d);
    s.saved = (s.saved || 0) + 1;
    return n / s.saved ** 1.5;
  },
  /** nearly lost. risk: what it does for the two of you */
  closeCall(d, t, risk = 0) {
    const s = storyOf(d);
    if (risk) {
      sides(d);
      d.bond += risk;
      s.risk += risk;
      s.top = Math.max(s.top || 0, BRAVE);
    }
    s.close = [...s.close, { t, place: this.place.name, at: Date.now() }].slice(-8);
  },
  /** one thing at a time, when nothing else is going on: you got closer, it let something slip, it told you its dream */
  tellStep(dt, k) {
    const d = k.data,
      s = storyOf(d),
      l = level(d.bond);
    s.lvl ??= l;
    this.tellT = Math.max(0, (this.tellT ?? 2.5) - dt);
    if (
      d.house ||
      k !== this.you ||
      !['hand', 'dribble'].includes(k.st) ||
      k.join ||
      this.match ||
      this.run ||
      this.sneak ||
      this.cine
    )
      return;
    if (this.ui.open || this.charge >= 0 || this.editing || this.net?.room)
      return (this.tellT = Math.max(this.tellT, 1));
    if (this.tellT > 0) return;
    const said = s.said || 0;
    if (l > s.lvl) {
      const more =
        seeing(d) > (s.see ?? 0)
          ? `You can see further into ${d.name}'s bounces now`
          : luckOf(d) > (s.luck ?? 0)
            ? `The world is likelier to give ${d.name} back now`
            : [
                '',
                `${d.name} is starting to trust you`,
                `${d.name} would go anywhere with you`,
                `${d.name} would pick you out of a crowd`,
                `Nothing left to prove to ${d.name}`,
              ][l];
      s.lvl = l;
      this.ui.stamp(relation(d), more, 'good', 3.2);
      Snd.sfx.land(9);
    } else if (l >= 3 && s.like !== undefined && !s.owned && (s.like < 0.25 || s.like > 0.8)) {
      s.owned = 1;
      this.ui.say(
        d.name,
        s.like > 0.8
          ? 'You loved me before I even had a name. I noticed.'
          : 'You shrugged when you met me. Look at us now.',
        6.5,
      );
    } else if (l >= 1 && !d.dream && said < 2 && l > said) {
      s.secret ||= /michel|sistin|leonard|raphael|raffael|botticel/i.test(d.name)
        ? 'chapel'
        : pick(DREAMS.filter((x) => x.id !== 'chapel')).id;
      s.said = said + 1;
      this.ui.say(`About ${d.name}`, HINTS[s.secret][said], 6);
    } else if (!d.dream && s.secret && said >= 2 && !untold(d).length) {
      d.dream = s.secret;
      this.ui.stamp(d.name, 'told you a secret', 'good', 3);
      setTimeout(() => this.ui.say(d.name, `I have a dream. It is ${DREAMS.find((q) => q.id === d.dream).t}.`, 7), 900);
      Snd.sfx.land(9);
    } else {
      s.see = seeing(d);
      s.luck = luckOf(d);
      return;
    }
    this.tellT = 9;
    this.persist();
  },
  /** a picture of you two, as soon as you know each other. Called right after a frame is drawn */
  photoStep() {
    const k = this.me,
      d = k.data;
    if (this.mode !== 'play' || this.ui.open || this.match || this.run || this.sneak || this.cine || this.net?.room)
      return;
    if (
      k !== this.you ||
      !d ||
      d.house ||
      !knows(d) ||
      k.st !== 'hand' ||
      k.join ||
      k.pk ||
      k.pend ||
      this.charge >= 0 ||
      this.editing
    )
      return;
    const s = storyOf(d);
    if (s.pic || (this.photoT = (this.photoT || 0) + (this.rdt || 0)) < 1.5) return;
    this.photoT = 0;
    s.pic = this.portrait(k);
    s.picAt = this.place.name;
    this.persist();
  },
  /** you from the front, close enough to see the ball. The player never sees the camera move */
  portrait(k) {
    const R = this.R,
      c = R.cam,
      p = k.a.pos,
      b = k.ball.position,
      was = [c.position.clone(), c.quaternion.clone(), R.lens.fov, R.lens.fish],
      room = (y) => this.phys.ray(p.x, p.y + 1.2, p.z, Math.sin(y), 0, Math.cos(y), 1.8, this.phys.now, 0.1, k.id);
    /* from the side the ball is on, unless a wall is there */
    const face = k.a.face,
      side = Math.sign(Math.cos(face) * (b.x - p.x) - Math.sin(face) * (b.z - p.z)) || 1,
      y = [0.45, 0.1, -0.4, 0.9, -0.9].map((a) => face + a * side).sort((a, b) => (room(b) > 1.6) - (room(a) > 1.6))[0],
      far = Math.max(0.8, room(y) - 0.15);
    c.position.set(p.x + Math.sin(y) * far, p.y + 1.35, p.z + Math.cos(y) * far);
    c.lookAt((p.x + b.x) / 2, p.y + 1.18, (p.z + b.z) / 2);
    R.setLens(far < 1.35 ? 84 : 62, 0.35); /* close to a wall: wider, so nobody loses their head */
    R.render(0, this.focusBall);
    const s = R.r.domElement,
      m = document.createElement('canvas'),
      n = Math.min(s.width, s.height);
    m.width = m.height = 240;
    m.getContext('2d').drawImage(s, (s.width - n) / 2, (s.height - n) / 2, n, n, 0, 0, 240, 240);
    c.position.copy(was[0]);
    c.quaternion.copy(was[1]);
    R.setLens(was[2], was[3]);
    R.render(0, this.focusBall);
    return m.toDataURL('image/jpeg', 0.75);
  },
  // ---------- balls that wait in a town ----------
  /** balls that don't know you yet stay behind when you go somewhere else */
  strangers(to) {
    return to === 'chapel' || to === this.save.at ? [] : inBag(this.save).filter((b) => !knows(b));
  },
  leaveBall(d) {
    const p = this.you.a.pos,
      here = this.place.name === this.save.at,
      s = this.cf.start[0];
    d.state = 'left';
    d.left = Date.now();
    d.wait = { at: this.save.at, p: here ? [p.x, this.phys.ground(p.x, p.y + 0.5, p.z, 0, 'crew'), p.z] : null };
    if (this.you.data !== d) return;
    this.you.data = null;
    const n = inBag(this.save)[0];
    if (n) this.you.equip(n);
    else {
      this.you.st = 'none';
      this.you.ball.visible = false;
      this.you.a.hold = 0;
      if (this.save.coins < 1) this.save.coins = 1;
    }
  },
  /** gone from the world for good. The passport remembers it if you ever knew each other */
  abandon(d) {
    if (knows(d)) {
      d.state = 'abandoned';
      d.lostAt = d.wait?.at;
      delete d.wait;
    } else this.save.balls = this.save.balls.filter((b) => b !== d);
    if (this.save.fav === d.id) this.save.fav = null;
    this.waitClear(d);
    this.persist();
  },
  waitClear(d) {
    for (const w of this.waiting || [])
      if (!d || w.d === d) {
        this.world.g.remove(w.ball);
        w.ball.material.dispose();
        this.phys.movers = this.phys.movers.filter((m) => m !== w.mover);
        w.off = true;
      }
    this.waiting = (this.waiting || []).filter((w) => !w.off);
  },
  /** once per visit: put them out where you left them. Sometimes one has rolled off, and may be back next time */
  waitSet(just) {
    if (!just) this.waitClear();
    this.waitFor = this.save;
    /* just: only this one, put down a moment ago. It stays put until you have walked away and come back */
    const here = just ? [just] : this.save.balls.filter((b) => b.state === 'left' && b.wait?.at === this.place.name);
    here.forEach((d, i) => {
      if (!just && Math.random() > THERE) {
        setTimeout(
          () =>
            window.game === this &&
            this.ui.say('Juno', `${d.name} isn't where you left it. Somebody moved it. Maybe next time.`, 5),
          6500,
        );
        return;
      }
      const r = traitOf(d).r,
        s = this.cf.start[0],
        q = d.wait.p || [s[0], this.phys.ground(s[0], 1.5, s[1], 0, 'crew'), s[1]],
        a = i * 2.4,
        p = V(q[0] + Math.cos(a) * 0.13 * i, q[1] + r, q[2] + Math.sin(a) * 0.13 * i),
        ball = new BallMesh(this.R, d);
      ball.position.copy(p);
      this.world.g.add(ball);
      /* you can see it, so a ball bounces off it */
      const id = 'wait.' + d.id;
      this.phys.surf[id] = { label: d.name, mat: 'body', call: false, risk: 0 };
      const mover = this.phys.addMover({
        id,
        crew: true,
        pose: () => ({ x: p.x, y: p.y, z: p.z, yaw: 0, vx: 0, vy: 0, vz: 0 }),
        col: [{ t: 'ball', s: id, c: [0, 0, 0], r }],
      });
      (this.waiting ||= []).push({ d, p, ball, mover, near: !!just, just: !!just });
    });
  },
  waitStep(dt) {
    if (this.sneak || this.net?.room) return;
    if (this.waitFor !== this.save) this.waitSet();
    const me = this.me.a.pos;
    for (const w of [...this.waiting]) {
      w.ball.frame(dt, this.R.cam, this.R.H);
      if (this.match || this.run || this.ui.open || this.cine || this.me !== this.you) continue;
      if (!(this.you.st === 'hand' || (this.you.st === 'none' && !this.you.data)) || this.you.join || this.charge >= 0)
        continue;
      const D = Math.hypot(me.x - w.p.x, me.z - w.p.z);
      if (w.near && D > 2.2) w.near = false;
      if (D > 3) w.told = false;
      if (w.near) continue;
      if (D > 0.9 || Math.abs(me.y - w.p.y) > 1.2) continue;
      if (inBag(this.save).length >= 8) {
        if (!w.told) this.ui.say('Teo', `${w.d.name} would love to come. Your scrotum is full.`, 4);
        w.told = true;
        continue;
      }
      this.reunite(w.d, !w.just);
    }
  },
  reunite(d, trip) {
    this.waitClear(d);
    d.state = 'pocket';
    delete d.wait;
    /* only if you really went away */
    if (trip) {
      d.bond += 3;
      this.closeCall(d, 'Left behind, and still there when you came back');
    }
    if (!this.you.data) {
      this.you.equip(d);
      this.you.a.hold = 1;
    }
    this.persist();
    Snd.sfx.land(8);
    this.you.a.emote('pump', 1.2);
    this.ui.stamp(d.name, trip ? 'It waited for you' : 'Back in your hand', trip ? 'big' : 'good', trip ? 3 : 1.6);
  },
  /** the nearest one you could walk to, for the label on screen */
  waitNear() {
    const p = this.me.a.pos;
    if (this.sneak || this.match || this.run) return null;
    return (this.waiting || []).find((w) => Math.hypot(p.x - w.p.x, p.y - w.p.y, p.z - w.p.z) < 14) || null;
  },
};
export const placeName = (id) => PLACES[id]?.title || 'somewhere';
