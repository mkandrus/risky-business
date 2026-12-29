// Adventure with friends: everybody plays their own save in their own world, and those who are in the same town see each other there. This draws
// them, says who is where, lets them help each other look for a ball, and starts a match between them (duel.js). What travels: ghost.js for how
// somebody moves, and small messages: where they are, whose ball is lost, who has picked it up. Nobody else's computer changes your save: a friend can
// only pick up the ball you are looking for, and your own computer decides whether that can be.
//
//   F.party = new Party(lobby, room)     while the room is there. end() afterwards
//   party.frame(game, dt)                after everything else in a picture           party.press(code)   true: the key was for this
//   party.hints() -> [html]              party.page()   the list of friends           party.lost(ball, how)   it is gone for good
//   party.found(kid) -> name or ''       who had your ball when you got it back
import { THREE } from '../render.js';
import { BallMesh } from '../ball.js';
import { newActor } from '../anim/pick.js';
import { standIn } from '../cast/index.js';
import { holding } from '../sim/mover.js';
import { HANG } from '../sim/holds.js';
import { PLACES, nameOf, sameAs, townOf } from '../places.js';
import { isOpen } from '../fares.js';
import { grow } from '../bond.js';
import { clamp, damp } from '../util.js';
import { esc } from '../ui.js';
import * as Snd from '../audio.js';
import { find } from './cast.js';
import { text } from './clean.js';
import { ALL } from './room.js';
import { Online, COLORS, drawable, bury, scrap } from './online.js';
import { putGhost, getGhost, placeId, Trail, ST } from './ghost.js';
import { Duels, WALK, MATCH } from './duel.js';
import { spotFor } from './land.js';
import { F } from './friends.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  STATES = { none: ST.NONE, hand: ST.HAND, fly: ST.FLY, loose: ST.LOOSE, dribble: ST.LOOSE, mouth: ST.MOUTH },
  PICK = 1.4, // metres: near enough to pick up their ball
  TALK = 1.9, // and to ask them something
  WINS = 7, // seconds a won match stays on
  GAMES = { horse: 'R-I-S-K-Y', top: 'Top Shot' },
  DOES = {
    look: 'looking for',
    match: 'in a match',
    busy: 'in a challenge',
    travel: 'on the way',
    menu: 'in the menu',
  };
/** where somebody holds a ball that is not theirs: in front of them, on the other side than their own */
const spare = (a, out = V()) => {
  const s = Math.sin(a.yaw),
    c = Math.cos(a.yaw);
  return out.set(a.pos.x + s * 0.24 + c * 0.27, a.pos.y + 1.02, a.pos.z + c * 0.24 - s * 0.27);
};
/** a friend who is in the same town */
class Mate {
  constructor(party, slot) {
    const { game: g } = party;
    Object.assign(this, { party, slot, trail: party.trails.get(slot), off: V(), at: V(), was: 0 });
    const seat = party.room.seats[slot];
    this.name = seat.name;
    this.embody(seat);
    this.ball = new BallMesh(g.R, (this.data = drawable(seat.ball || { col: ['#ff5a1f', '#ffd23f', '#fff1d6'] })));
    this.ball.visible = false;
    g.R.scene.add(this.ball);
    this.wear = JSON.stringify(seat.ball);
    // solid, like everybody else in the street: your ball bounces off them
    const id = 'mate' + slot;
    g.phys.surf[id] = { label: this.name, mat: 'body', call: false, risk: 2 };
    this.pose = { x: 0, y: -60, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0 };
    this.mover = g.phys.addMover({
      id,
      crew: true,
      pose: () => this.pose,
      col: [{ t: 'cyl', s: id, c: [0, 0.82, 0], r: 0.2, h: 0.8 }],
    });
    this.tag = document.createElement('b');
    this.tag.style.setProperty('--c', COLORS[slot]);
    party.tags.append(this.tag);
  }
  embody(seat) {
    const g = this.party.game,
      who = find(seat.pick);
    this.pick = seat.pick;
    if (this.a) bury(this.a);
    this.a = newActor(g.crew[standIn(who)], standIn(who), g.phys, who);
    this.a.root.visible = false;
    g.lit?.(this.a.root);
    g.R.scene.add(this.a.root);
    this.fresh = true;
  }
  /** they have changed their clothes, or taken another ball */
  update(seat) {
    this.name = seat.name;
    this.party.game.phys.surf['mate' + this.slot].label = seat.name;
    if (seat.pick !== this.pick) this.embody(seat);
    const w = JSON.stringify(seat.ball);
    if (w === this.wear) return;
    this.wear = w;
    this.ball.dress((this.data = drawable(seat.ball)));
  }
  draw(dt, now) {
    const { a, ball, party } = this,
      g = party.game,
      s = this.trail.at(now);
    if (!s) return;
    const { p, b } = s;
    if (this.trail.jumped) (this.fresh = true), (this.trail.jumped = false);
    this.st = s.st;
    this.by = s.by;
    p.on = 1;
    // hanging from an edge: as in show1() of game.js
    const hang = holding(p),
      goal = hang ? HANG - 0.9 * p.tall : 0;
    this.lift = damp(this.lift || 0, goal, 16, dt);
    a.stowed = hang;
    a.pos.set(p.x, p.y + this.lift, p.z);
    a.vel.set(p.vx, 0, p.vz);
    a.yaw = p.yaw;
    a.gy = p.gy;
    a.hold = s.st === ST.HAND ? 1 : 0;
    a.view = { p, b, bx: b.x, by: b.y, bz: b.z };
    a.alpha = 1;
    if (this.fresh) a.an ? a.an.reset() : (a.init = 0);
    this.fresh = false;
    const fly = s.st === ST.FLY || s.st === ST.LOOSE;
    a.wantReady = s.st === ST.FLY;
    a.wind = damp(a.wind, p.wind ? 0.72 + 0.28 * p.power : 0, p.wind ? 17 : 24, dt);
    a.full = p.wind ? p.power : 0;
    a.back = p.wind || p.thr ? p.back : a.swing > 0.4 ? 0 : a.back;
    a.look = fly ? ball.position : p.wind ? this.at.set(p.aimx, p.aimy, p.aimz) : null;
    a.reach = fly && b.tt > 0.25 && Math.hypot(b.x - p.x, b.y - p.y - 1.2, b.z - p.z) < 2.3 ? V(b.x, b.y, b.z) : null;
    a.two = b.y - p.y < 1.55;
    if (this.did === ST.HAND && s.st === ST.FLY) a.throwNow?.();
    this.did = s.st;
    this.far = g.R.cam.position.distanceTo(a.pos);
    a.far = this.far < 2.2 ? 1 : 2;
    a.root.visible = true;
    a.update(dt, p.gy);
    Object.assign(this.pose, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: p.vx, vy: p.vy, vz: p.vz });
    // ---- their ball ----
    const on = s.st !== ST.NONE && !(s.st === ST.HAND && hang);
    ball.visible = on;
    if (!on) return void (this.was = 0);
    ball.scale.setScalar(b.r);
    if (s.st === ST.HAND) ball.position.copy(a.hand);
    else if (s.st === ST.CARRY) {
      const by = s.by === party.room.slot ? g.me.a : party.mates.get(s.by)?.a;
      if (by) spare(by, ball.position);
      else ball.position.set(b.x, b.y, b.z);
    } else {
      if (this.was === ST.HAND) {
        // from where the hand was drawn to where the ball is
        this.off.set(ball.position.x - b.x, ball.position.y - b.y, ball.position.z - b.z);
        this.offT = this.off.length() < 1.5 ? 0.1 : 0;
      }
      ball.position.set(b.x, b.y, b.z);
      if (this.offT > 0) ball.position.addScaledVector(this.off, (this.offT / 0.1) ** 2), (this.offT -= dt);
      if (s.st !== ST.REST) ball.spin(b, dt);
    }
    this.was = s.st;
    ball.frame(dt, g.R.cam, g.R.H);
  }
  dispose() {
    const { phys } = this.party.game;
    phys.movers = phys.movers.filter((m) => m !== this.mover);
    this.tag.remove();
    bury(this.a);
    scrap(this.ball);
  }
}
export class Party {
  constructor(lobby, room) {
    Object.assign(this, { lobby, room, game: null, mates: new Map(), trails: new Map(), wheres: new Map() });
    Object.assign(this, { wait: 0, slow: 0, mine: '', net: null, winT: 0, carry: null });
    this.tags = document.createElement('div');
    this.tags.className = 'tags';
    this.duel = new Duels({
      room,
      me: () => lobby.me(),
      free: () => this.free(),
      place: () => this.game?.place.name || '',
      load: () => this.enter(),
      on: (what, d) => this.dueled(what, d),
    });
    room.onvia = (from, m) => this.hear(from, m);
    room.onfast = (from, a) => {
      if (a[0] === MATCH) return this.duel.fast(from, a);
      if (a[0] !== WALK) return;
      try {
        const g = getGhost(a.subarray(1));
        if (!this.trails.has(from)) this.trails.set(from, new Trail());
        this.trails.get(from).add(g, performance.now());
      } catch {}
    };
    room.onbulk = (from, a) => this.duel.bulk(from, a);
    room.hears = (a, b) => this.where(a)?.at && this.where(a).at === this.where(b)?.at;
    this.off = room.on((what) => what === 'change' && this.changed());
    this.beat = setInterval(() => this.duel.tick(), 100);
    this.changed();
    room.via(ALL, { k: 'hi' }); // what they said before we listened
  }
  get g() {
    return this.game;
  }
  name(slot) {
    return this.room.seats[slot]?.name || 'Somebody';
  }
  where(slot) {
    return slot === this.room.slot ? this.my : this.wheres.get(slot);
  }
  say(who, t, s = 4) {
    this.game?.ui.say(who, t, s);
  }
  // ---------- who is there ----------
  changed() {
    const { room } = this;
    for (const s of room.people)
      if (s.slot !== room.slot && !this.wheres.has(s.slot)) {
        this.wheres.set(s.slot, null);
        if (this.my) room.via(s.slot, { k: 'where', ...this.my }); // they don't know yet where we are
      }
    for (const slot of [...this.wheres.keys()])
      if (!room.seats[slot]) {
        this.wheres.delete(slot);
        this.trails.delete(slot);
        this.drop(slot);
      }
    for (const [slot, m] of this.mates) m.update(room.seats[slot]);
    this.refresh();
  }
  drop(slot) {
    this.mates.get(slot)?.dispose();
    this.mates.delete(slot);
  }
  clear() {
    for (const slot of [...this.mates.keys()]) this.drop(slot);
  }
  /** what everybody may know about us */
  tellWhere() {
    const g = this.game,
      P = PLACES[g.place.name],
      out = g.mode !== 'title' && !g.save.free,
      busy = g.match || g.run || g.advModeActive?.(),
      look = g.searching(g.you),
      my = {
        at: out ? g.place.name : '',
        do: !out ? 'menu' : this.duel.match ? 'match' : busy ? 'busy' : look ? 'look' : P?.through ? 'travel' : 'walk',
        ball: (look && g.you.data?.name) || '',
      },
      now = JSON.stringify(my);
    if (now !== this.mine) {
      this.mine = now;
      this.my = my;
      this.room.via(ALL, { k: 'where', ...my });
      this.refresh();
    }
    // another ball in the hand, another character: the others see that, too
    const me = this.lobby.me(),
      as = JSON.stringify([me.name, me.pick, me.ball]);
    if (as !== this.as) (this.as = as), this.room.set(me);
  }
  /** where we stand and what our ball does */
  tellStep(dt) {
    const g = this.game,
      k = g.me,
      n = this.room.people.length;
    this.wait -= dt;
    if (n < 2 || !this.my?.at) return;
    const { p } = k,
      still = k.st === 'hand' && !p.wind && !p.thr && Math.hypot(p.vx, p.vy, p.vz) < 0.05 && Math.abs(p.yaw - (this.yaw ?? 9)) < 0.02, // prettier-ignore
      every = n > 10 ? 0.16 : n > 6 ? 0.1 : 0.05;
    // standing about says little, but it says it at once when it ends
    if (this.wait > 0 && (still || this.wait > 0.35 - every)) return;
    this.wait = 0.35;
    this.yaw = p.yaw;
    const at = k.ball.position,
      lies = k === g.you && !!k.rest && g.searching(k),
      st = this.held ? ST.CARRY : lies ? ST.REST : (STATES[k.st] ?? ST.NONE),
      b = st === ST.HAND || st === ST.NONE ? k.b : { ...k.b, x: at.x, y: at.y, z: at.z };
    const a = putGhost({ place: g.place.name, t: performance.now(), st, by: this.held?.slot ?? 255, p, b }),
      q = new Uint8Array(a.length + 1);
    q[0] = WALK;
    q.set(a, 1);
    this.room.fast(ALL, q);
  }
  // ---------- every picture ----------
  frame(g, dt) {
    if (this.room.over) return;
    if (g !== this.game) {
      // another town, or another save
      this.clear();
      this.game = g;
      this.held = null;
      g.R.r.domElement.after(this.tags);
      this.slow = 0;
    }
    if ((this.slow -= dt) <= 0) (this.slow = 0.4), this.tellWhere();
    this.tellStep(dt);
    this.holdStep(dt);
    if (this.winT > 0 && (this.winT -= dt) <= 0) this.duel.stop();
    if (this.showCode && g.mode === 'play' && !g.ui.open) (this.showCode = false), this.page();
    const now = performance.now(),
      here = g.mode !== 'title' && !g.net && !g.save.free && !this.duel.match,
      id = placeId(g.place.name);
    for (const s of this.room.people) {
      const t = this.trails.get(s.slot),
        on = here && s.here && s.slot !== this.room.slot && this.where(s.slot)?.at === g.place.name && t?.place === id;
      if (!on) this.drop(s.slot);
      else {
        if (!this.mates.has(s.slot)) this.mates.set(s.slot, new Mate(this, s.slot));
        this.mates.get(s.slot).draw(dt, now);
      }
    }
    if (here && this.mates.size) this.aside(g);
    this.names(g);
  }
  /** everybody arrives in a town at the same spot. Whoever finds somebody standing in it takes a step to the side, once */
  aside(g) {
    if (this.stood === g) return;
    this.stood = g;
    const k = g.you,
      { x, y, z } = k.a.pos;
    if (k.st !== 'hand' && k.st !== 'none') return;
    if (![...this.mates.values()].some((m) => m.a.pos.distanceTo(k.a.pos) < 0.7)) return;
    const at = spotFor(g.sim, x, y, z, k.a.yaw, this.room.slot || 1);
    k.a.pos.set(at.x, at.y, at.z);
    g.place1(k);
  }
  /** a name over every head: words on the page, not in the picture (as in online.js) */
  names(g) {
    const cam = g.R.cam,
      quiet = g.ui.open || g.mode !== 'play' || !!g.cine,
      at = V();
    for (const m of this.mates.values()) {
      const w = this.where(m.slot),
        words = w?.do === 'look' && w.ball ? `${m.name} (looking for ${w.ball})` : m.name;
      if (m.tag.textContent !== words) m.tag.textContent = words; // never as HTML: other people chose it
      at.set(m.a.pos.x, m.a.pos.y + 2.02, m.a.pos.z).project(cam);
      const seen = !quiet && at.z < 1 && Math.abs(at.x) < 1.1 && Math.abs(at.y) < 1.1 && m.far < 60;
      m.tag.style.display = seen ? '' : 'none';
      if (seen)
        m.tag.style.transform = `translate(${((at.x * 0.5 + 0.5) * innerWidth).toFixed(1)}px,${((0.5 - at.y * 0.5) * innerHeight).toFixed(1)}px) translate(-50%,-100%) scale(${clamp(9 / m.far, 0.72, 1.15).toFixed(2)})`;
    }
  }
  // ---------- balls ----------
  /** ours: a friend has it in their hands and is bringing it */
  holdStep() {
    const H = this.held,
      g = this.game,
      k = g.you;
    if (!H) return;
    const m = this.mates.get(H.slot);
    if (!k.rest || !g.searching(k)) return void (this.held = null);
    if (!m) return this.letGo(); // gone, or in another town: it lies where they were last
    const at = spare(m.a);
    Object.assign(k.rest, { x: at.x, y: at.y, z: at.z });
    H.at = [m.a.pos.x, m.a.pos.y, m.a.pos.z];
    // they are standing in front of us
    if (m.a.pos.distanceTo(k.a.pos) < TALK - 0.3) g.pickUp(k, () => Snd.sfx.catch?.());
  }
  letGo() {
    const H = this.held,
      g = this.game,
      k = g.you;
    this.held = null;
    if (!k.rest || !H.at) return;
    const [x, y, z] = H.at;
    Object.assign(k.rest, { x, y: g.phys.ground(x, y + 0.5, z, 0, 'crew') + k.rest.r, z });
    if (k.look) k.look.at = [x, k.rest.y, z];
  }
  /** who brought it, once it is in your hand again */
  found(d) {
    const s = this.helper;
    this.helper = null;
    if (s === null || s === undefined || !this.room.seats[s]) return '';
    grow(d, { known: 2 });
    this.room.via(s, { k: 'thanks', ball: d.name });
    return this.name(s);
  }
  lost(d, how) {
    this.helper = this.held = null;
    const [t] = this.game.fate(how) || [];
    this.room.via(ALL, { k: 'lost', ball: d.name, how: t || 'is gone' });
  }
  /** the ball of a friend that lies at our feet, if they are looking for it */
  near() {
    const g = this.game,
      k = g.you,
      p = k.a.pos;
    if (g.net || g.mode !== 'play' || !['hand', 'none'].includes(k.st)) return null;
    for (const m of this.mates.values()) {
      if (m.st === ST.CARRY && m.by === this.room.slot) return { m, has: true };
      const b = m.ball.position;
      if (m.st === ST.REST && Math.hypot(b.x - p.x, b.z - p.z) < PICK && Math.abs(b.y - p.y) < 1.6) return { m };
    }
    return null;
  }
  // ---------- what the others say ----------
  hear(from, m) {
    if (this.duel.hear(from, m)) return;
    if (m.k === 'hi') return void (this.my && this.room.via(from, { k: 'where', ...this.my }));
    const g = this.game,
      n = this.name(from);
    if (m.k === 'where') {
      const at = Object.hasOwn(PLACES, String(m.at)) ? m.at : '',
        was = this.wheres.get(from);
      this.wheres.set(from, {
        at,
        do: Object.hasOwn(DOES, String(m.do)) ? m.do : 'walk',
        ball: text(m.ball, 24) || '',
      });
      if (g && at && was?.at !== at && at === g.place.name && g.mode === 'play') this.say(n, 'is here.', 2.6);
      this.refresh();
      return;
    }
    if (!g || g.mode === 'title') return;
    if (m.k === 'lost') {
      this.say('Room', `${n} lost ${text(m.ball, 24) || 'a ball'}. It ${text(m.how, 60) || 'is gone'}.`, 6);
    } else if (m.k === 'got') {
      const k = g.you,
        f = this.mates.get(from);
      if (this.held || !f || !k.rest || !g.searching(k)) return;
      if (Math.hypot(f.a.pos.x - k.rest.x, f.a.pos.y - k.rest.y, f.a.pos.z - k.rest.z) > PICK + 2.5) return;
      this.held = { slot: from };
      this.helper = from;
      this.wait = 0;
      this.say(n, `I have ${k.data.name}!`, 3);
      Snd.sfx.catch?.();
    } else if (m.k === 'back') {
      if (this.held?.slot !== from) return;
      this.held = null;
      this.say(n, 'Catch!', 2);
      g.fetchIt(g.you);
    } else if (m.k === 'thanks') {
      g.ui.stamp('Thank you', `${n} has ${text(m.ball, 24) || 'it'} back`, 'yes', 2.6);
      g.you.a.emote?.('pump', 1.2);
    }
  }
  // ---------- keys ----------
  /** could we play a match now? */
  free() {
    const g = this.game,
      k = g?.you;
    if (!g || g.mode !== 'play' || g.net || g.match || g.run || g.sneak || g.cine || g.ui.open || g.save.free)
      return false;
    if (g.advModeActive?.() || g.editing || g.charge >= 0 || g.transit?.state === 'go' || g.pull?.on) return false;
    return !!k.data && k.st === 'hand' && !k.pend && !PLACES[g.place.name].through && g.place.name !== 'chapel';
  }
  /** the friend you stand next to, if there is nothing else to do there */
  beside() {
    const g = this.game;
    if (!this.free() || this.duel.busy || g.nearDisp?.() || g.nearStand?.() || g.gateNear?.()) return null;
    let best = null;
    for (const m of this.mates.values()) {
      const d = m.a.pos.distanceTo(g.you.a.pos);
      if (d < TALK && d < (best?.d ?? 9) && ['walk', 'look'].includes(this.where(m.slot)?.do)) best = { m, d };
    }
    return best?.m || null;
  }
  press(c) {
    const g = this.game,
      Q = this.duel.asked;
    if (!g || g.net) return false;
    if (Q && !Q.said && (c === 'KeyE' || c === 'KeyX')) {
      this.duel.answer(c === 'KeyE');
      Snd.sfx.tick();
      return true;
    }
    if (c === 'KeyX' && this.duel.asking) return this.duel.stop(), true;
    if (c !== 'KeyE') return false;
    const n = this.near();
    if (n) {
      this.room.via(n.m.slot, { k: n.has ? 'back' : 'got' });
      if (n.has) g.you.a.throwNow?.();
      else Snd.sfx.catch?.();
      return true;
    }
    const m = this.beside();
    if (m) return this.challenge([m.slot]), true;
    return false;
  }
  hints() {
    const g = this.game,
      Q = this.duel.asked,
      A = this.duel.asking;
    if (!g || g.net || g.mode !== 'play' || g.editing) return [];
    if (Q) return Q.said ? [`Waiting for ${esc(this.name(Q.from))}`] : [`<kbd>E</kbd>Play ${GAMES[Q.mode] || 'a match'} with ${esc(this.name(Q.from))}`, '<kbd>X</kbd>Not now']; // prettier-ignore
    if (A) return ['<kbd>X</kbd>Stop asking'];
    const n = this.near();
    if (n) return [n.has ? `<kbd>E</kbd>Throw it to ${esc(n.m.name)}` : `<kbd>E</kbd>Pick up ${esc(this.where(n.m.slot)?.ball || 'the ball')} for ${esc(n.m.name)}`]; // prettier-ignore
    const m = this.beside();
    return m ? [`<kbd>E</kbd>Challenge ${esc(m.name)}`] : [];
  }
  // ---------- a match ----------
  challenge(slots) {
    const g = this.game,
      who = slots.length === 1 ? this.name(slots[0]) : 'everybody here',
      act = {};
    for (const mode in GAMES)
      act[mode] = () => {
        if (this.duel.ask(slots, mode)) this.say('Room', `You asked ${who} to play ${GAMES[mode]}.`, 3);
        else this.say('Room', 'You need a ball in your hand, and a free moment.', 3);
      };
    g.openSheet(
      `<div><h2>Challenge ${esc(who)}</h2><p>Nobody can lose a ball for good in a match.</p><div class="row"><button class="hot" data-a="horse" autofocus>R-I-S-K-Y</button><button data-a="top">Top Shot</button></div><button class="txt" data-a="close">Back</button></div>`,
      act,
    );
  }
  dueled(what, d) {
    const g = this.game;
    if (what === 'asked') {
      Snd.sfx.dare?.();
      this.say(this.name(d.from), `${GAMES[d.mode] || 'A match'}? You and me, right here.`, 6);
    } else if (what === 'answer') {
      if (!d.yes) this.say(this.name(d.from), d.why === 'busy' ? 'I am in the middle of something.' : d.why === 'far' ? 'I am not in town.' : 'Not now.', 3); // prettier-ignore
    } else if (what === 'off') {
      if (d.why === 'late') this.say('Room', 'Nobody answered in time.', 3);
    } else if (what === 'begin') {
      this.winT = 0;
      this.clear(); // in a match everybody has another body, from the shared simulation
      this.pips(false);
      g.ui.stamp('Match', 'Get ready', 'good', 2);
    } else if (what === 'session') {
      g.ui.sheet('');
      g.you.a.look = null;
      this.net.attach(d.session);
    } else if (what === 'end') {
      this.winT = 0;
      this.net?.detach();
      this.net = null;
      this.pips(true);
      if (g.ui.open) g.closeSheet();
      if (d.why) this.say('Room', d.why, 4);
      g.persist();
    }
  }
  /** how far you are in this town: not while the score is up there */
  pips(on) {
    const e = this.game.advMarkers?.pipsEl;
    if (e) e.style.display = on ? '' : 'none';
  }
  /** the town is there already: only the shared simulation has to be made */
  async enter() {
    const g = this.game;
    this.net?.detach();
    this.net = new Online(g, this.duel.match);
    this.net.onwin = () => (this.winT = WINS);
    this.net.onmenu = () => this.matchPage();
    return this.net.world;
  }
  matchPage() {
    const g = this.game,
      R = this.duel.match;
    if (!R) return;
    g.openSheet(
      `<div><h2>Match</h2><p>${R.people.map((s) => esc(s.name)).join(' against ')}</p><div class="row"><button class="hot" data-a="close" autofocus>Back to the match</button>${R.hosting ? '<button data-a="again">Start over</button>' : ''}<button data-a="out">Leave the match</button></div></div>`,
      { again: () => ((this.winT = 0), R.deal()), out: () => this.duel.stop() },
    );
  }
  // ---------- the list ----------
  /** in words: where is somebody, and what are they doing? */
  about(slot) {
    const s = this.room.seats[slot],
      w = this.where(slot);
    if (!s.here) return 'Lost connection';
    if (!w) return 'Just came in';
    if (!w.at) return 'In the menu';
    const d = w.do === 'look' ? `looking for ${w.ball || 'a ball'}` : DOES[w.do];
    return `${nameOf(w.at) || 'Somewhere'}${d ? `, ${d}` : ''}`;
  }
  page() {
    const g = this.game,
      { room, lobby } = this,
      s = lobby.s;
    if (!g) return;
    const others = room.people.filter((p) => p.slot !== room.slot),
      free = ['walk', 'look'],
      here = others.filter((p) => this.where(p.slot)?.at === g.place.name && free.includes(this.where(p.slot).do)),
      row = (p) => {
        const w = this.where(p.slot),
          P = w?.at && PLACES[w.at],
          near = w?.at === g.place.name,
          town = P && !P.through && !P.inside && w.at !== 'chapel' ? w.at : '',
          shut = town && g.rules.fares && !isOpen(g.save, townOf(town));
        return `<li><b style="--c:${COLORS[p.slot]}">${esc(p.name)}</b><span>${esc(this.about(p.slot))}</span><div class="row">${
          near
            ? free.includes(w.do)
              ? `<button data-ask="${p.slot}">Challenge</button>`
              : ''
            : shut
              ? `<small>You haven't opened ${esc(nameOf(town))} yet</small>`
              : town
                ? `<button data-to="${p.slot}">Go to them</button>`
                : ''
        }</div></li>`;
      };
    const e = g.openSheet(
      `<div class="friends"><h2>Friends</h2>${s.code ? `<p>Room code <b class="big">${esc(s.code)}</b></p><div class="row"><button data-copy>Copy ${s.link?.url ? 'link' : 'code'}</button></div>` : room.shared ? '<p>The open adventure. Everybody who presses Join server lands here.</p>' : ''}${others.length ? `<ul>${others.map(row).join('')}</ul>` : '<p>Nobody else is here yet. Play on: they come into your world when they join.</p>'}<div class="row"><button class="hot" data-a="close" autofocus>Back to the street</button>${here.length > 1 ? '<button data-all>Challenge everybody here</button>' : ''}<button data-leave>Leave the room</button></div></div>`,
    );
    this.shown = e;
    const on = (q, f) => e.querySelectorAll(q).forEach((b) => (b.onclick = () => f(b)));
    on('[data-ask]', (b) => this.challenge([+b.dataset.ask]));
    on('[data-all]', () => this.challenge(here.map((p) => p.slot)));
    on('[data-to]', (b) => this.goTo(+b.dataset.to));
    on('[data-leave]', () => (g.closeSheet(), room.leave()));
    on('[data-copy]', async (b) => (b.textContent = (await lobby.copy()) ? 'Copied' : s.link?.url || s.code));
  }
  /** the list is open and something in it is new */
  refresh() {
    const g = this.game;
    if (g?.ui.open && document.querySelector('#sheet .friends')) {
      const now = this.room.people.map((p) => p.slot + this.about(p.slot)).join('|') + this.lobby.s.code;
      if (now !== this.listed) (this.listed = now), this.page();
    }
  }
  goTo(slot) {
    const g = this.game,
      to = this.where(slot)?.at;
    if (!to || !PLACES[to] || to === g.place.name) return;
    // the same town in its other season is not a journey
    if (sameAs(to) === g.placeId) return void g.travel(to, { direct: true });
    g.setOff(to);
  }
  end() {
    this.duel.stop();
    clearInterval(this.beat);
    this.off();
    if (this.held && this.game) this.letGo();
    this.clear();
    this.tags.remove();
    if (F.party === this) F.party = null;
  }
}
