// What you do in the baggage hall. Every trip between towns goes through it: you come in by the carousel, look round as long as you like, and walk out
// through gate 25. On a trip a strange thing may stand at the belt: somebody with a ball of yours in their hand (stranger.js, and baggage.js for how often).
// The room is hall.js. save.flight says where you are going and what you will find, so that closing the page in here loses nothing.
//   { to, claimed: id, passing: [ids], moved: [names] }
import { THREE } from '../render.js';
import { BallMesh } from '../balls/look.js';
import { rollBall, traitOf } from '../ball.js';
import { esc } from '../ui.js';
import { relation } from '../bond.js';
import { PLACES, inSeason, sameAs, seasonOf, townOf } from '../places.js';
import { isOpen } from '../fares.js';
import { knows, inBag } from '../story.js';
import { whereabouts } from '../passport.js';
import { hints } from '../ui/hints.js';
import { setOut, comeBack, flights, announcement, stakes, scuffs, memories } from './baggage.js';
import { strangerFor } from './strangers.js';
import { HALL, onBelt } from './hall.js';
import { GATE, OFFICE, shelfAt } from './hallclay.js';
import * as Snd from '../audio.js';
const X = HALL.x,
  SHELF = 12 /* most balls of yours that fit behind the glass */,
  SLOTS = [5, 2.5, 0.5] /* where there is room between the suitcases */;
const day = (t) => (t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''),
  list = (l) => (l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`),
  town = (id) => PLACES[id]?.title || 'somewhere',
  pic = (d) => (d.story?.pic || d.thumb ? `<img src="${esc(d.story?.pic || d.thumb)}" width="110" height="110" alt="${esc(d.name)}">` : '');

/** Every trip asks this first. Where does it really go, and what happens there? { stop, landed(g) }
 *  Between towns, straight or after a ride, the way goes through the hall. Not to Rome or back, not in somebody's online room, not for a tape, and not
 *  back to the town you are in */
export function throughHall(g, to, { tape, direct } = {}) {
  const S = g.save,
    here = g.place.name;
  /* the ride is over, however you left it */
  document.querySelectorAll('#ride, #heads').forEach((e) => e.remove());
  /* to friends online: no journey, and nobody walks off with a ball of yours meanwhile. A match for one waits in the save */
  if (direct) {
    if (!S.stranger) delete S.flight;
    comeBack(S);
    return { stop: to };
  }
  if (to === 'airport') return { stop: to, landed: (n) => n.terminal.begin() };
  if (here === 'airport') {
    const f = S.flight;
    delete S.flight;
    if (f?.claimed) {
      const b = S.balls.find((q) => q.id === f.claimed);
      if (b?.state === 'left') g.strangerLet(b); /* it goes with whoever has it */
    }
    if (f?.to !== sameAs(to)) comeBack(S);
    return { stop: to, landed: f?.to === sameAs(to) && f.moved?.length ? (n) => missing(n, f.moved) : null };
  }
  if (to === 'chapel' || here === 'chapel' || !PLACES[to] || PLACES[to].through || to === here) return { stop: to };
  if (townOf(to) === S.at) return { stop: to }; /* the last town, also while you are on board */
  if (tape || !g.rules.journeys) {
    comeBack(S);
    return { stop: to };
  }
  /* somebody still waits by the carousel, from before you played with friends. That comes first */
  if (S.stranger) return { stop: 'airport', landed: (n) => (n.terminal.begin(), n.strangerResume() || setTimeout(() => n.travel(to), 50)) };
  /* the hall only knows the town. Which season you chose is kept in the save */
  if (seasonOf(to) && isOpen(S, to)) S.season = seasonOf(to);
  to = sameAs(to);
  const seen = setOut(S, to);
  S.flight = { to, claimed: seen.claimed[0]?.id, passing: seen.passing.map((b) => b.id), moved: seen.moved.map((b) => b.name) };
  g.persist();
  g.flush();
  return { stop: 'airport', landed: (n) => n.terminal.begin() };
}
/** you are there, and something isn't */
const missing = (g, l) =>
  setTimeout(() => {
    const one = l.length === 1;
    g.ui.say(
      g.juno.name,
      `${list(l)} ${one ? "isn't" : "aren't"} where you left ${one ? 'it' : 'them'}. Somebody moved ${one ? 'it' : 'them'}. Next time, maybe.`,
      6,
    );
  }, 800); /* before the hello of the town, which waits its turn */

export class Terminal {
  constructor(g) {
    this.g = g;
    this.t = 0;
    this.balls = [];
    this.on = false;
  }
  of(id) {
    return this.g.save.balls.find((b) => b.id === id);
  }
  /** the ball in somebody else's hand, as long as nothing is settled */
  get lost() {
    const b = this.on && this.of(this.g.save.flight?.claimed);
    return b?.state === 'left' ? b : null;
  }
  /** you come in */
  begin() {
    const g = this.g,
      S = g.save,
      f = S.flight;
    this.to = f?.to || S.stranger?.to || S.at;
    this.on = !!f;
    const b = this.lost,
      now = new Date(),
      passing = (f?.passing || []).map((id) => this.of(id)).filter(Boolean);
    /* the loudspeaker and the board know your balls. Not the one somebody holds: that would spoil it */
    g.world.board.rows = flights({ ...S, balls: S.balls.filter((q) => q !== b) }, this.to, Math.random, {
      h: now.getHours(),
      m: now.getMinutes(),
    });
    this.sign();
    /* what goes round with the suitcases */
    passing.forEach((d, i) => this.lay(d, SLOTS[i], 'pass'));
    if (Math.random() < 0.55) this.lay({ ...rollBall(Math.floor(Math.random() * 1e6), 'Somewhere'), name: 'Not yours' }, SLOTS[2], 'other');
    /* what you gave up lies behind the glass, the newest in front */
    S.balls
      .filter((q) => q.state === 'abandoned')
      .sort((p, q) => (q.left || 0) - (p.left || 0))
      .slice(0, SHELF)
      .forEach((d, i) => {
        const m = this.mesh(d),
          [x, y, z] = shelfAt(X, i);
        m.position.set(x, y + traitOf(d).r - 0.1, z);
        m.rotation.set(0.4 + i, i * 2.1, 0.3);
      });
    if (S.stranger) return; /* a match is waiting: stranger.js takes it from here */
    if (!b) (g.juno.leave(), g.teo.leave());
    else {
      const who = strangerFor(b),
        k = g.strangerBody(who);
      this.who = who;
      k.equip(b);
      k.a.hold = 1;
      this.tell = 5.5;
    }
    this.next = 1.6;
    this.lines = [announcement(S, { passing })];
  }
  mesh(d) {
    const m = new BallMesh(this.g.R, d);
    this.g.world.g.add(m);
    this.balls.push(m);
    return m;
  }
  lay(d, slot, kind) {
    const m = this.mesh(d),
      r = traitOf(d).r;
    m.kind = kind;
    m.rotation.set(0.5, 0, 0.3);
    m.pose = (t) => onBelt(t, slot, r);
    this.g.world.riders.push(m);
  }
  /** where the plane goes, over the door */
  sign() {
    const c = document.createElement('canvas'),
      x = c.getContext('2d');
    c.width = 840;
    c.height = 176;
    x.fillStyle = '#fff1d6';
    x.fillRect(0, 0, 840, 176);
    x.fillStyle = '#2b2547';
    x.font = '96px "Dela Gothic One", sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(town(this.to).toUpperCase(), 420, 94, 780);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.44), new THREE.MeshBasicMaterial({ map: t }));
    m.position.set(-X + 0.028, 2.89, GATE.z);
    m.rotation.y = Math.PI / 2;
    this.g.world.g.add(m);
  }

  // ---------- walking about ----------
  /** what you stand next to */
  at() {
    const g = this.g,
      p = g.you.a.pos;
    if (!this.on || g.match || g.save.stranger) return null;
    if (p.x < -X + 1.7 && Math.abs(p.z - GATE.z) < 1.25) return 'gate';
    if (this.lost && Math.hypot(p.x - g.juno.a.pos.x, p.z - g.juno.a.pos.z) < 2) return 'who';
    if (p.x > X - 1.7 && Math.abs(p.z - OFFICE.z) < OFFICE.half + 0.2) return 'office';
    if (p.x < -3 && p.x > -X && Math.abs(p.z - 2.3) < 1.7) return 'desk';
    this.ball = this.balls.find((m) => m.kind && Math.hypot(p.x - m.position.x, p.z - m.position.z) < 1.7);
    return this.ball ? 'belt' : null;
  }
  hints() {
    const at = this.at(),
      h = {
        gate: `Board for ${town(this.to)}`,
        who: `Talk to ${this.who?.name}`,
        office: 'Look through the glass',
        desk: 'Something to declare',
        belt: this.ball?.kind === 'pass' ? `Look at ${esc(this.ball.data.name)}` : 'Whose is that?',
      }[at];
    if (!this.on || this.g.match) return [];
    return [...(h ? [`<kbd>E</kbd>${h}`] : []), ...(at !== 'gate' && (hints.list || this.t > 6) ? ['<kbd>G</kbd>Straight to the gate'] : [])];
  }
  press(c) {
    const g = this.g;
    if (!this.on || g.match || g.save.stranger) return false;
    if (c === 'KeyG') return this.board(), true;
    if (c !== 'KeyE' || g.you.st === 'loose') return false;
    const at = this.at();
    if (!at) return false;
    ({ gate: () => this.board(), who: () => this.talk(), office: () => this.office(), desk: () => this.desk(), belt: () => this.look() })[at]();
    return true;
  }
  frame(dt) {
    const g = this.g;
    this.t += dt;
    for (const m of this.balls) m.frame(dt, g.R.cam, g.R.H);
    if (!this.on || g.match || g.ui.open) return;
    /* the loudspeaker: once when you come in, then now and then */
    if (this.next > 0 && (this.next -= dt) <= 0) {
      Snd.sfx.ding(3);
      g.ui.say('Bing bong', this.lines.pop() || announcement(g.save, null), 6);
      this.next = 34 + Math.random() * 20;
    }
    const b = this.lost,
      k = g.juno;
    if (b) {
      k.a.look = g.you.a.head?.pos || g.R.cam.position;
      if (this.tell > 0 && (this.tell -= dt) <= 0) g.ui.stamp(`Is that ${b.name}?`, `${this.who.name}, by the carousel`, 'big', 3.5);
    }
    /* whoever is done here walks to the gate, and is gone */
    if (this.bye) {
      this.bye -= dt;
      const p = k.a.pos;
      if (this.bye <= 0 || Math.hypot(p.x + X - 0.8, p.z - GATE.z) < 0.9) (k.leave(), (this.bye = 0));
    }
  }
  /** they go. how: how the match ended, or 'left' */
  parted(who, how) {
    const k = this.g.juno;
    this.g.teo.leave();
    if (how === 'won') {
      Object.assign(k, { data: null, st: 'none', sim: null });
      k.ball.visible = false;
      k.a.hold = 0;
    }
    /* you still have others: the next one comes to hand */
    if (how === 'lost' && !this.g.you.data && inBag(this.g.save).length) this.g.nextBall();
    k.a.look = null;
    k.home = { x: -X + 0.8, z: GATE.z };
    this.bye = 9;
    this.g.ui.hud(true);
  }

  // ---------- papers ----------
  /** through the gate. If somebody still has a ball of yours, that is said once more */
  board() {
    const g = this.g,
      b = this.lost;
    if (g.you.st === 'fly' || (g.you.st === 'loose' && !this.asked)) {
      this.asked = g.you.st === 'loose';
      return void g.ui.say('Bing bong', `${g.you.data?.name || 'Your ball'} has not boarded yet. We can wait. Or ask again, and somebody will fetch it.`, 4);
    }
    this.asked = false;
    if (g.you.st === 'loose') {
      g.you.equip(g.you.data); /* wherever it lay, nobody misses a plane over it */
      g.you.a.hold = 1;
    }
    if (!b) return void g.travel(inSeason(this.to, g.save.season));
    const N = esc(this.who.name),
      n = esc(b.name);
    g.openSheet(
      `<div><h2>${N} still has ${n}</h2><p>If you board now, ${n} goes home with ${N}, for good.</p><div class="row"><button class="hot" data-a="close" autofocus>Turn round</button><button data-a="go">Board</button></div></div>`,
      { go: () => g.travel(inSeason(this.to, g.save.season)) },
    );
  }
  talk() {
    const g = this.g,
      b = this.lost,
      w = this.who,
      can = stakes(g.save).length;
    b.thumb ||= g.thumb(b);
    g.openSheet(
      `<div><h2>${esc(w.name)} has ${esc(b.name)}</h2><div class="row">${pic(b)}</div><p>You left it in ${esc(town(b.wait?.at))}. ${esc(w.seen[knows(b) ? 0 : 1])}</p>${
        can
          ? `<p>${esc(w.name)} would play you for it, for keeps. You have to put up a ball that knows you.</p>`
          : '<p>They would play you for it, but only against a ball that knows you, and none of yours does yet.</p>'
      }<div class="row">${can ? '<button class="hot" data-a="play" autofocus>Play for it</button>' : ''}<button data-a="let">Let it go</button><button class="txt" data-a="close">Not yet</button></div></div>`,
      { play: () => this.choose(), let: () => this.letGo() },
    );
  }
  choose() {
    const g = this.g,
      b = this.lost,
      bag = inBag(g.save);
    for (const d of bag) d.thumb ||= g.thumb(d);
    const e = g.openSheet(
      `<div><h2>What do you put up?</h2><p>HORSE, right here, for keeps. Win and ${esc(b.name)} is yours again. Lose and both are gone.</p><ul class="balls">${bag
        .map(
          (d) =>
            `<li>${d.thumb ? `<img src="${esc(d.thumb)}" alt="">` : ''}<div><b>${esc(d.name)}</b><p>${knows(d) ? relation(d) : '“That one? You two just met.”'}</p>${knows(d) ? `<div class="row"><button data-stake="${esc(d.id)}">Put up ${esc(d.name)}</button></div>` : ''}</div></li>`,
        )
        .join('')}</ul><div class="row"><button class="txt" data-a="back">Back</button></div></div>`,
      { back: () => this.talk() },
    );
    e.querySelectorAll('[data-stake]').forEach(
      (q) =>
        (q.onclick = () => {
          g.closeSheet();
          g.strangerMatch(b, this.of(q.dataset.stake), this.to);
        }),
    );
  }
  letGo() {
    const g = this.g,
      w = this.who,
      b = g.strangerLet(this.lost);
    g.openSheet(
      `<div><h2>Goodbye, ${esc(b.name)}</h2><div class="row">${pic(b)}</div><p>${esc(w.walk)}</p><p>${esc(b.bye)}</p><div class="row"><button class="hot" data-a="go" autofocus>Wave</button></div></div>`,
      { go: () => this.parted(w, 'left') },
    );
  }
  /** a ball between two suitcases */
  look() {
    const { data: d, kind } = this.ball;
    this.g.openSheet(
      kind === 'pass'
        ? `<div><h2>${esc(d.name)}</h2><div class="row">${pic(d)}</div><p>${esc(whereabouts(d))}.</p>${d.bye ? `<p>${esc(d.bye)}</p>` : ''}<p>And now it goes round, once, between two suitcases. It is only changing planes.</p><div class="row"><button class="hot" data-a="close" autofocus>Have a good flight</button></div></div>`
        : '<div><h2>Not yours</h2><p>Somebody has bounced this one a lot. It has a name, and you will never know it.</p><div class="row"><button class="hot" data-a="close" autofocus>Leave it</button></div></div>',
    );
  }
  /** the ones you gave up. You can look. That is all you can do here */
  office() {
    const g = this.g,
      L = g.save.balls.filter((b) => b.state === 'abandoned').sort((a, b) => (b.left || 0) - (a.left || 0)),
      grey = g.save.strangers || 0;
    g.openSheet(
      `<div><h2>Unclaimed baggage</h2><p>${L.length ? 'Yours are at the front, by the glass. They can be looked at. They can’t be given back.' : grey ? 'Grey balls, a bear, one suitcase that hums. None of it is yours.' : 'A bear, a globe, five suitcases. Nobody has given up on a ball here yet.'}</p>${L.length ? `<ul class="balls">${L.map((b) => `<li>${b.thumb ? `<img src="${esc(b.thumb)}" alt="">` : ''}<div><b>${esc(b.name)}</b><p>${esc(whereabouts(b))}${b.left ? `, ${day(b.left)}` : ''}. ${esc(b.bye || 'Nobody wrote down the last day.')}</p></div></li>`).join('')}</ul>` : ''}<div class="row"><button class="hot" data-a="close" autofocus>Walk on</button></div></div>`,
    );
  }
  /** customs, or lost and found, or both: whatever it is, they want to see your ball */
  desk() {
    const g = this.g,
      b = g.you.data || inBag(g.save)[0];
    if (!b)
      return void g.openSheet(
        '<div><h2>Nothing to declare</h2><p>Your scrotum is empty. The scales agree. You keep checking it anyway.</p><div class="row"><button class="hot" data-a="close" autofocus>Thank you</button></div></div>',
      );
    b.thumb ||= g.thumb(b);
    const m = memories(b);
    g.openSheet(
      `<div><h2>One ball, used</h2><div class="row">${pic(b)}</div><p><b>${esc(b.name)}.</b> ${relation(b)}. ${esc(scuffs(b))}</p>${
        m.length
          ? m.map((q) => `<p>${esc(q.t)} ${esc(q.place)}${q.at ? `, ${day(q.at)}` : ''}.</p>`).join('')
          : `<p>${knows(b) ? 'No stories yet, only bounces.' : 'You two just met. It is looking out of the window.'}</p>`
      }<p>Value for customs purposes: they won’t say a number. They stamp it, very gently.</p><div class="row"><button class="hot" data-a="close" autofocus>Thank you</button></div></div>`,
    );
  }
}
