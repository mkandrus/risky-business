// What a ball has been through with you: where it bounced, the shots that nearly cost you the ball, the close calls. Also what a shot
// does for the two of you, and balls that wait in a town because you left without them.
// Mixed into Game.prototype by game.js, so `this` is the game. The pages that show it are in passport.js.
import { T } from './tuning.js';
import { THREE } from './render.js';
import { BallMesh, traitOf } from './ball.js';
import { sentence } from './shots.js';
import { Danger, Spot, Aim, dangerWord, dangerStep } from './danger.js';
import { level } from './ui.js';
import { PLACES, sameAs, townOf } from './places.js';
import { dreamUp, dreamOf, met, notYetDone, isRelic } from './secrets.js';
import { story } from './goodbyes.js';
import { solve } from './shots.js';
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
  untold,
} from './bond.js';
import { pendingLevel } from './balls/perks.js';
import * as Snd from './audio.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const MOST = 5; /* risky shots remembered */

export const knows = (d) => level(d.bond) >= 1;
export const inBag = (save) => save.balls.filter((b) => b.state === 'pocket');
export { isRelic };
/** the third day you play with a ball */
const thirdDay = (d) => {
  const q = (d.scuffs || []).map((q) => q.s).find((s) => s && s !== 'something');
  return q ? `The third day. ${d.name} still has the mark from ${q}.` : `The third day you took ${d.name} along.`;
};

export const Story = {
  // ---------- risk ----------
  /** the ball has just left your hand */
  riskThrow(k) {
    k.risk = null;
    k.bounced = 0;
    if (!this.rules.lose || !k.human || !k.data || !k.sim) return;
    const S = (this.spotRisk ||= new Spot(this.phys, this.cf));
    k.risk = new Danger(this.phys, this.cf, k.sim, S.finish(k.a.pos, k.spec()), this.aimRisk?.wide);
    this.aimRisk = null;
  },
  /** what the risk would be, while you wind up. make(power): the ball as it would leave your hand */
  riskAim(make, power) {
    const A = (this.aimRisk ||= new Aim(this.phys, this.cf));
    A.think(make, power);
    if (A.list.length < 6) return null;
    const d = A.value(this.spotRisk?.value);
    return [dangerWord(d), dangerStep(d)];
  },
  storyStep(dt) {
    for (const k of this.kids) if (k.risk && k.st === 'fly') k.risk.think(2);
    if (this.charge < 0 && this.aimRisk && !this.me.pend) this.aimRisk = null;
    if (this.mode !== 'play') return;
    const me = this.me,
      R = this.rules;
    if (me.human && me.data) {
      if (R.story) {
        storyOf(me.data).secs += dt;
        grow(me.data, { known: (EVERYDAY.minute * dt) / 60 });
        this.tellStep(dt, me);
      }
      if (R.lose && me.st === 'hand' && !me.pk)
        (this.spotRisk ||= new Spot(this.phys, this.cf)).think(me.a.pos, me.spec());
    }
    this.familyBack();
    this.waitStep(dt);
    if (R.search) {
      this.watchStep(dt);
      this.reachStep();
    }
    this.drainStep(dt);
    this.markStep(dt);
    if (R.story) this.homeStep();
    this.riseStep(dt);
    this.relicStep(dt);
  },
  // ---------- remembering ----------
  storyHit(k, e) {
    this.crushCheck(k, e);
    /* touching the street over a hole, however briefly. e.v: how hard */
    if (!e.m && k.sim && !k.fell) this.drainCheck(k, { ...k.sim, vy: -e.v });
    if (k.st === 'loose' && !e.m) k.landed = true;
    if (!this.rules.story || !k.human || !k.data || e.v < 0.8) return;
    const s = storyOf(k.data),
      id = this.placeId,
      been = countries(k.data).length,
      today = new Date().toDateString();
    s.bounces++;
    (s.places[id] ||= { first: Date.now(), bounces: 0, landed: 0 }).bounces++;
    /* what it has touched, for its dreams */
    const q = this.surf(e.s);
    if (q.call && !q.shy && k.st !== 'dribble') {
      const l = ((s.seen ||= {})[id] ||= {});
      if (l[e.s] || Object.keys(l).length < 40) l[e.s] = (l[e.s] || 0) + 1;
    }
    if (been && !(s.met ||= {})[id]) {
      s.met[id] = 1;
      this.wishEvent(k.data, { type: 'bounce', place: id });
    }
    /* down by the water, close enough to smell it */
    if (k.data.wish?.deed === 'ocean' && this.byWater(k.a.pos)) this.wishEvent(k.data, { type: 'near', what: 'ocean' });
    /* one throw is only worth so much, however long the ball rattles about. Bouncing along is counted in bouncing.js */
    k.bounced = (k.bounced || 0) + EVERYDAY.bounce;
    if (k.st !== 'dribble' && k.bounced <= EVERYDAY.throwMost) grow(k.data, { known: EVERYDAY.bounce });
    if (been && countries(k.data).length > been) grow(k.data, { known: EVERYDAY.country });
    if (s.day !== today) {
      if (s.day) grow(k.data, { known: EVERYDAY.day });
      s.day = today;
      s.days = (s.days || 0) + 1;
      if (s.days === 3) this.quiet(k.data, 'days', thirdDay(k.data));
      s.taps = 0;
    }
  },
  /** standing on something with the sea right below it */
  byWater(p) {
    return !!this.cf.sea && this.cf.seaY > -20 && Math.abs(p.y - this.cf.seaY) < 2.5;
  },
  /** a throw is over: what it did for the two of you, and what is worth remembering */
  storyShot(k, did, { style, called, ok }) {
    const danger = k.risk?.finish() ?? 0,
      d = k.data;
    k.risk = null;
    k.danger = danger;
    if (k.how) k.how.danger = danger;
    if (!d || !this.rules.story) return;
    if (ok) storyOf(d).far = Math.max(storyOf(d).far || 0, k.far || 0);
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
      if (s.places[this.placeId]) s.places[this.placeId].landed++;
      if (danger >= 1.5) {
        const same = s.shots.find((q) => q.t === t && q.place === this.placeId);
        if (!same)
          s.shots.push({
            t,
            h: did.into ? null : did.hits.slice(0, 4),
            danger,
            style,
            place: this.placeId,
            at: Date.now(),
          });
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
    if (d.house || !this.rules.story) return;
    const s = storyOf(d);
    if (risk) {
      sides(d);
      d.bond += risk;
      s.risk += risk;
      s.top = Math.max(s.top || 0, BRAVE);
    }
    s.close = [...s.close, { t, place: this.placeId, at: Date.now() }].slice(-8);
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
    if (this.ui.open || this.charge >= 0 || this.editing) return (this.tellT = Math.max(this.tellT, 1));
    if (this.tellT > 0) return;
    const said = s.said || 0;
    if (l > s.lvl) {
      const more =
        seeing(d) > (s.see ?? 0)
          ? `You can tell sooner where ${d.name} is going to land`
          : luckOf(d) > (s.luck ?? 0)
            ? `${d.name} is a bit more likely to find its way back to you now`
            : [
                '',
                `You know the sound ${d.name} makes`,
                `You could find ${d.name} in a full scrotum without looking`,
                `You know every mark on ${d.name}`,
                `You reach for ${d.name} before you think about it`,
              ][l];
      s.lvl = l;
      s.lvlLean ||= {};
      if (s.lvlLean[l] === undefined) {
        relation(d);
        s.lvlLean[l] = s.lean ?? 1;
      }
      this.better(d);
      this.advRefreshWorld?.();
      this.ui.stamp(relation(d), more, 'good', 3.2);
      Snd.sfx.land(9);
      if (pendingLevel(d) > 0 && !this.advModeActive?.()) {
        const pickBall = d;
        setTimeout(() => {
          if (
            this.mode === 'play' &&
            !this.ui.open &&
            !this.match &&
            !this.run &&
            !this.advModeActive?.() &&
            this.you.data === pickBall &&
            this.you.st === 'hand' &&
            pendingLevel(pickBall) > 0
          )
            this.openLevelUp?.(pickBall);
        }, 1250);
      }
    } else if (l >= 3 && s.like !== undefined && !s.owned && (s.like < 0.25 || s.like > 0.8)) {
      s.owned = 1;
      this.ui.say(
        d.name,
        s.like > 0.8
          ? "When I came out of the machine you wouldn't stop pressing. I didn't have a name yet."
          : 'You shrugged when I came out of the machine. And then you took me along.',
        6.5,
      );
    } else if (l >= 1 && !d.dream && said < 2 && l > said) {
      if (!s.secret?.t) {
        this.dreamStep(d);
        return;
      }
      s.said = said + 1;
      s.hint = s.secret.hints[said];
      this.ui.say(`About ${d.name}`, s.hint, 6);
    } else if (!d.dream && s.secret && said >= 2 && !untold(d).length) {
      d.wish = notYetDone(s.secret, d, this.placeId);
      d.dream = d.wish.cost || 'wish';
      this.markPlace('told', d);
      this.ui.stamp(d.name, 'is telling you something', 'good', 3);
      setTimeout(() => {
        this.ui.say(d.name, `I've been wanting to tell you something. I want ${d.wish.t}.`, 7);
        this.ui.say(d.name, d.wish.why, 5);
      }, 900);
      Snd.sfx.land(9);
    } else {
      s.see = seeing(d);
      s.luck = luckOf(d);
      return;
    }
    this.tellT = 9;
    this.persist();
  },
  // ---------- dreams ----------
  /** what this town and this save have to offer a dream */
  dreamWorld(d) {
    const cf = this.cf,
      here = [...new Set(this.place.col.map((c) => c.s))],
      up = d.parent && this.save.balls.find((b) => b.id === d.parent.id && isRelic(b));
    return {
      place: this.placeId,
      surf: this.phys.surf,
      here,
      moving: (cf.moving || []).filter((m) => this.phys.surf[m]?.call),
      cups: [...new Set(this.place.col.filter((c) => c.t === 'cup').map((c) => c.s))],
      roofs: (cf.posts || []).some((p) => p[2] >= 4),
      stairs: here.includes('steps') || here.includes('stairs'),
      water: cf.seaY > -20 && !!cf.sea,
      rides: Object.keys(cf.ride || {}),
      marks: this.save.marks || [],
      parent: up || null,
      wins: this.save.stats.wins,
    };
  },
  /** think of a dream. One that might be impossible is tried out first, a little every frame, before anybody hears of it */
  dreamStep(d) {
    const s = storyOf(d),
      taken = this.save.balls
        .filter((b) => b !== d && b.state === 'pocket')
        .map((b) => (b.wish || b.story?.secret)?.key),
      T = this.trying;
    if (T?.d !== d || T.place !== this.placeId) {
      const w = dreamUp(d, this.dreamWorld(d), { taken });
      if (!w.prove) return void (s.secret = w);
      const c = {
        hits: [],
        back: false,
        spin: false,
        air: false,
        jump: false,
        into: null,
        sac: false,
        free: false,
        ...w.prove,
      };
      const spots = [...this.cf.spots, ...this.cf.homes]
        .slice(0, 5)
        .map(([x, z, f = 0]) => ({ x, y: this.phys.ground(x, f + 1.5, z), z }));
      this.trying = { d, w, c, spots, place: this.placeId };
      return;
    }
    if (!T.gen) {
      const p = T.spots.shift();
      if (!p) {
        s.secret = dreamUp(d, this.dreamWorld(d), { taken, proven: false });
        this.trying = null;
        return;
      }
      T.gen = solve(this.phys, this.place, this.movers, p, { x: p.x + 0.2, y: p.y + 1.4, z: p.z }, this.you.spec(), {
        call: T.c,
        tries: 420,
        enough: 2,
      });
    }
    const r = T.gen.next();
    if (!r.done) return;
    T.gen = null;
    if (r.value.length) (s.secret = T.w), (this.trying = null);
  },
  /** something happened that a dream might have been waiting for */
  wishEvent(d, e) {
    if (!this.rules.story || !d || !d.dream || d.dreamed || d.house) return;
    if (met(dreamOf(d), { place: this.placeId, ...e })) this.dreamTrue(d);
  },
  wishShot(k, did) {
    const d = k.data;
    if (!d?.dream || d.dreamed) return;
    const E = k.judge?.events || [],
      hits = [...did.hits, ...E.map((e) => e.p || e.s)];
    const s = storyOf(d),
      w = dreamOf(d);
    this.wishEvent(d, {
      type: 'shot',
      hits: w.deed === 'again' || w.deed === 'count' ? did.hits : hits,
      back: k.did.back,
      air: E.length > 0 && !E.some((e) => ['ground', 'road', 'steps', 'stairs', 'quay'].includes(e.s)),
      far: k.far,
      steps: k.steps?.size || 0,
      from: k.from?.y ?? 0,
      into: did.into,
      moving: did.hits.some((h) => (this.cf.moving || []).includes(h.split('.')[0])),
    });
    if (
      !d.dreamed &&
      (!w.place || w.place === this.placeId) &&
      ['touch', 'far', 'pair', 'steps', 'again', 'count', 'high'].includes(w.deed)
    )
      s.tries = (s.tries || 0) + 1;
  },
  dreamTrue(d) {
    d.dreamed = true;
    grow(d, { risk: 12, known: 13 });
    this.markPlace('true', d);
    const w = dreamOf(d);
    setTimeout(() => {
      this.ui.stamp('Dream come true', `${d.name} wanted ${w.t}. You two did it`, 'big', 4);
      Snd.sfx.land(12);
      setTimeout(() => this.learnt(d), 4200); /* now it can do its trick, if it has one */
    }, 2200);
    this.persist();
  },
  /** back at the machine it came from */
  homeStep() {
    const d = this.you.data;
    if (!d?.born || d.born !== this.placeId || d.house || this.you.st !== 'hand' || !this.nearDisp()) return;
    const s = storyOf(d);
    this.wishEvent(d, { type: 'near', what: 'machine', place: this.placeId });
    if (countries(d).length < 2 || s.home) return;
    s.home = 1;
    this.quiet(d, 'home', `You took ${d.name} back to its machine.`);
    this.ui.say(d.name, 'It looks smaller.', 4);
  },
  /** quiet things you two did, that take care and could have gone wrong. Two of them open a secret as surely as danger does */
  quiet(d, kind, t) {
    if (!this.rules.story || !d || d.house) return;
    const s = storyOf(d),
      key = ['found', 'walk'].includes(kind) ? `${kind}@${this.placeId}` : kind;
    if ((s.quiet ||= {})[key]) return;
    s.quiet[key] = { t, place: this.placeId, at: Date.now() };
    grow(d, { known: 4 });
    setTimeout(() => this.ui.stamp('You two', t, 'good', 2.8), 700);
    this.persist();
  },
  // ---------- goodbyes ----------
  /** how this throw began, in case it is the last one */
  howThrown(k) {
    if (!k.human) return;
    k.look = k.rest = k.saw = null;
    k.how = {
      kind: this.run ? 'dare' : this.match ? 'match' : 'throw',
      shot: k.call ? sentence(k.call, this.phys.surf) : '',
      danger: 0,
      at: k.a.pos.clone(),
    };
    this.markThrow();
  },
  /** ids of the goodbye lines said lately, so they aren't said again soon: goodbyes.js */
  heard() {
    return (this.save.heard ||= []);
  },
  /** what the ball says, now that it is gone. gift: it went where it wanted to go */
  lastStory(d, how, gift) {
    const w = !d.dreamed && dreamOf(d);
    return story(d, {
      how,
      /* a ball you gave up on is wherever you left it */
      place: how === 'abandoned' ? d.lostAt : this.placeId,
      dream: w && !gift ? w.t : null,
      gift,
      heard: this.heard(),
      fav: this.save.fav === d.id,
    });
  },
  goodbye(k, d, how, gift) {
    const h = k.how || {},
      b = { story: gift ? this.lastStory({ ...d, dreamed: false }, how, true) : this.lastStory(d, how) };
    d.bye = b.story;
    /* chalk goes where you stood, not where the water is */
    if (knows(d) || gift) this.markPlace(gift ? 'true' : 'lost', d, h.at);
    if (this.save.fav === d.id) this.save.fav = null;
    return b;
  },
  /** a picture of you two, as soon as you know each other. Called right after a frame is drawn */
  photoStep() {
    const k = this.me,
      d = k.data;
    if (this.mode !== 'play' || this.ui.open || this.match || this.run || this.sneak || this.cine || !this.rules.story)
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
    s.picAt = this.placeId;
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
  /** balls that don't know you yet stay behind when you go somewhere else. Not one from the machine at a station: it is on its way already */
  strangers(to) {
    return !this.rules.shy || PLACES[this.place.name]?.through || to === 'chapel' || townOf(to) === this.save.at
      ? []
      : inBag(this.save).filter((b) => !knows(b));
  },
  /** nobody leaves a ball in the road: it waits at the nearest curb instead */
  offRoad(p) {
    const on = (x, y, z) => this.lanes().some((q) => Math.hypot(q.x - x, q.z - z) < 1.9 && Math.abs(q.y - y) < 1.2);
    if (!on(...p) || !this.reach) return p;
    const c = this.reach
      .finish()
      .cells.filter((c) => Math.abs(c.y - p[1]) < 0.6 && Math.hypot(c.x - p[0], c.z - p[2]) < 9)
      .sort((a, b) => Math.hypot(a.x - p[0], a.z - p[2]) - Math.hypot(b.x - p[0], b.z - p[2]))
      .find((c) => !on(c.x, c.y, c.z));
    return c ? [c.x, c.y, c.z] : p;
  },
  /** at: where it lies, if that isn't under your feet */
  leaveBall(d, at) {
    const p = this.you.a.pos,
      here = this.placeId === this.save.at,
      s = this.cf.start[0];
    d.state = 'left';
    d.left = Date.now();
    if (at) at = this.offRoad(at);
    d.wait = {
      at: this.save.at,
      p: at || (here ? this.offRoad([p.x, this.phys.ground(p.x, p.y + 0.5, p.z, 0, 'crew'), p.z]) : null),
      ...(here && this.place.name !== this.placeId && { in: this.place.name }), // the season it was put down in
      fresh: true, // nobody has had the time to pick it up before your next trip: transit/baggage.js
    };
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
  /** the browser has no room left, and this one had waited longest */
  forgotten(d) {
    this.waitClear(d);
    this.ui.say(this.teo.name, `I can not remember where we left ${d.name}. There were too many. I am sorry.`, 7);
  },
  /** gone from the world for good. The passport remembers it if you ever knew each other */
  abandon(d) {
    if (knows(d)) {
      d.state = 'abandoned';
      d.lostAt = d.wait?.at;
      d.bye = this.lastStory(d, 'abandoned');
      delete d.wait;
    } else {
      /* no name left, but it still lies in the pile at the airport */
      this.save.balls = this.save.balls.filter((b) => b !== d);
      this.save.strangers = (this.save.strangers || 0) + 1;
    }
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
  /** where it lies. In another season something may stand on that spot: then as near to it as anybody can walk, or null */
  waitAt({ p, at, in: was = at }) {
    if (was === this.place.name || sameAs(was) !== this.placeId) return p;
    for (let i = 0; i < 60; i++) {
      const a = i * 2.4,
        r = 0.55 * Math.sqrt(i),
        x = p[0] + Math.cos(a) * r,
        z = p[2] + Math.sin(a) * r,
        y = this.phys.ground(x, p[1] + 0.9, z, 0, 'crew'),
        q = { x, y, z };
      if (!(Math.abs(y - p[1]) < 0.8)) continue;
      this.cf.walk(q);
      if (Math.hypot(q.x - x, q.z - z) < 0.05 && [0.35, 0.9, 1.5].every((h) => this.phys.near(x, y + h, z, 0, 'feet').d > 0.26)) return [x, y, z]; // prettier-ignore
    }
    return null;
  },
  /** once per visit: put them out where you left them. Not the ones somebody moved this time (away, decided on
   *  the way here: transit/baggage.js), nor the ones a station keeps in its lost property (office) */
  waitSet(just) {
    if (!just) this.waitClear();
    this.waitFor = this.save;
    /* just: only this one, put down a moment ago. It stays put until you have walked away and come back */
    const here = just
      ? [just]
      : this.save.balls.filter(
          (b) => b.state === 'left' && sameAs(b.wait?.at) === this.placeId && !b.wait.away && !b.wait.office,
        );
    here.forEach((d, i) => {
      const r = traitOf(d).r,
        s = this.cf.start[0],
        start = [s[0], this.phys.ground(s[0], 1.5, s[1], 0, 'crew'), s[1]],
        q = (d.wait.p && this.waitAt(d.wait)) || start,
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
    if (this.sneak || !this.rules.story) return;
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
      if (w.near || w.d.wait?.grate) continue;
      /* behind something: that is for the net */
      if (this.reach?.done && !this.reach.hand(me, { x: w.p.x, y: w.p.y, z: w.p.z, r: traitOf(w.d).r })) continue;
      if (D > 0.9 || Math.abs(me.y - w.p.y) > 1.2) continue;
      if (inBag(this.save).length >= T.odds.bag) {
        if (!w.told) this.ui.say(this.teo.name, `${w.d.name} would love to come. Your scrotum is full.`, 4);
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
      this.closeCall(d, 'You left it behind, came back, and it was still there');
      storyOf(d).waited = this.placeId;
      this.markPlace('left', d);
      this.quiet(d, 'waited', `You came back for ${d.name}.`);
    }
    if (!this.you.data) {
      this.you.equip(d);
      this.you.a.hold = 1;
    }
    this.persist();
    Snd.sfx.land(8);
    this.you.a.emote('pump', 1.2);
    this.ui.stamp(d.name, trip ? 'You came back for it' : 'Back in your hand', trip ? 'big' : 'good', trip ? 3 : 1.6);
  },
  /** the nearest one you could walk to, for the label on screen */
  waitNear() {
    const p = this.me.a.pos;
    if (this.sneak || this.match || this.run) return null;
    return (this.waiting || []).find((w) => Math.hypot(p.x - w.p.x, p.y - w.p.y, p.z - w.p.z) < 4.5) || null;
  },
};
/** the same name in every season */
export const placeName = (id) => PLACES[sameAs(id)]?.title || 'somewhere';
