// Somebody has picked up a ball you left behind, and you can play them for it: HORSE by the carousel, three letters, B-A-G.
// They play with your old ball. You play with one that knows you, and that one is at stake. TRANSIT.md, "Balls at the airport".
// Mixed into Game.prototype by game.js, so `this` is the game. The room is hall.js, the people are strangers.js.
//
// The save is only changed when it is over. Until then both balls are exactly where they were, and save.stranger says who plays for what and how it
// stands. So closing the page loses nothing and doubles nothing: next time you press Continue you are back in the hall with the same letters, the
// same time on the board and the same turn. Only a throw that was in the air is thrown again.
import { setPlayer } from '../sim/signature.js';
import { rollBall } from '../ball.js';
import { knows, inBag, placeName } from '../story.js';
import { esc } from '../ui.js';
import { TOWNS } from '../places.js';
import { STRANGERS, strangerFor, asPerson } from './strangers.js';
import * as Snd from '../audio.js';
import { T } from '../tuning.js';
export const WORD = 'BAG',
  LIMIT = 300 /* seconds on the board, from the first throw that counts */,
  WAITS = 60 /* how long they wait for you to throw before your turn is over. Time stands still while you call a shot */,
  BAGFUL = T.odds.bag;
const NERVE = 0.09 /* how much of their aim a stylish shot costs them. Juno 0.052, Teo 0.062: see ai() in match.js */,
  named = (n) => STRANGERS.find((q) => q.name === n),
  mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`,
  pic = (d) => (d.thumb ? `<img src="${d.thumb}" width="96" height="96" alt="${esc(d.name)}">` : '');
let over = null; /* whoever waits for strangerMatch to be done */

/** What the end of it does to the save. how: won, lost, even, left (walked away before it counted). Nothing else in here moves a ball */
function settle(g, R, how) {
  const S = g.save,
    who = named(R.who),
    of = (id) => S.balls.find((b) => b.id === id),
    claimed = of(R.claimed),
    stake = of(R.stake),
    away = (d, t) => {
      d.state = 'claimed';
      d.by = who.name;
      d.lostAt = 'airport';
      d.left = Date.now();
      delete d.wait;
      if (S.fav === d.id) S.fav = null;
      d.bye = `${t} ${g.lastStory(d, 'claimed')}`;
    };
  delete S.stranger;
  if (S.flight?.claimed === R.claimed) delete S.flight.claimed;
  if (how === 'won') {
    S.stats.wins++;
    if (claimed) {
      delete claimed.lostAt;
      delete claimed.bye;
      delete claimed.by;
      if (inBag(S).length < BAGFUL) {
        claimed.state = 'pocket';
        delete claimed.wait;
      } else {
        /* no room: it is sent ahead, and waits in the town you are going to */
        claimed.state = 'left';
        claimed.left = Date.now();
        if (claimed.wait?.at !== R.to) claimed.wait = { at: R.to, p: null };
      }
      g.closeCall(claimed, `${who.name} had already picked it up. You played for it, and won`, 4);
    }
    if (stake) {
      stake.bond += 8;
      g.closeCall(stake, `You staked it against ${who.name}, for ${claimed?.name || 'another ball'}`, 2);
    }
  } else {
    if (claimed)
      away(
        claimed,
        how === 'lost'
          ? `You played ${who.name} for it at the airport, and lost.`
          : `It left with ${who.name}, from the airport.`,
      );
    if (how === 'lost' && stake) away(stake, `You staked it against ${who.name} at the airport, and lost.`);
  }
  if (!inBag(S).length && S.coins < 1) S.coins = 1;
  return { who, claimed, stake };
}

export const Stranger = {
  /** you don't play for it: it leaves with whoever has it. Returns the ball, with its goodbye written */
  strangerLet(claimed) {
    const q = settle(this, { who: strangerFor(claimed).name, claimed: claimed.id }, 'left');
    this.persist();
    this.flush();
    return q.claimed;
  },
  // ---------- getting there ----------
  /** Play whoever has `claimed` for it. claimed: a ball you left. stake: one from your bag that knows you. to: the town you go on to.
   *  Says 'refused' (the stake hardly knows you) or 'busy' at once and does nothing. Otherwise, when you are in that town: 'won', 'lost', 'even' or 'left' */
  async strangerMatch(claimed, stake, to = claimed?.wait?.at || this.save.at, more = {}) {
    if (!claimed || !stake || claimed === stake || this.match || this.run || !this.rules.journeys || this.save.stranger)
      return 'busy';
    const who = strangerFor(claimed);
    if (stake.state !== 'pocket' || stake.house || !knows(stake)) {
      this.ui.say(who.name, `${stake.name}? You two just met.`, 4);
      return 'refused';
    }
    this.save.stranger = { who: who.name, claimed: claimed.id, stake: stake.id, to, ...more };
    return this.strangerGo();
  },
  async strangerGo() {
    const done = new Promise((ok) => (over = ok));
    this.persist();
    if (this.place.name !== 'airport') await this.travel('airport');
    const g = globalThis.game;
    if (g.place.name !== 'airport') {
      /* no way there: then it never happened */
      if (!g.save.stranger?.thrown) delete g.save.stranger;
      return 'busy';
    }
    g.strangerMeet();
    return done;
  },
  /** after a reload, or back from the title menu: is there still somebody waiting in the hall? */
  strangerResume() {
    const R = this.save.stranger,
      of = (id) => this.save.balls.find((b) => b.id === id);
    if (!this.rules.journeys) return false;
    /* no match, but on the way: the hall is as you left it */
    if (!R && TOWNS.includes(this.save.flight?.to)) {
      if (this.place.name !== 'airport') this.travel('airport');
      return true;
    }
    if (!R) return false;
    const c = of(R.claimed),
      waiting = !!c && c.state !== 'pocket' && !!named(R.who);
    if (waiting && of(R.stake)?.state === 'pocket' && TOWNS.includes(R.to)) {
      this.strangerGo();
      return true;
    }
    /* the ball you staked is not yours any more (you lost it somewhere else meanwhile). Then there is nothing to play for */
    if (waiting) settle(this, R, 'left');
    else delete this.save.stranger;
    this.persist();
    return false;
  },
  /** somebody else in the place of one of the kids: their own body, name, numbers and lines. The other kid isn't here */
  strangerBody(who) {
    const k = this.juno,
      p = asPerson(who);
    if (k.p && k.stranger === who.name) return k; /* already standing there */
    k.stranger = who.name;
    k.be(p);
    setPlayer(this.sim, k.slot, { stats: p.stats, sig: p.sig, height: p.look.body.height });
    Object.assign(k, { nerve: NERVE, skill: 0.02 });
    k.a.pos.set(1.2, 0, -2.9);
    k.a.yaw = k.a.face = -0.2;
    k.home = { x: 1.2, z: -2.7 };
    this.teo.leave();
    return k;
  },
  /** in the hall: who they are, what is at stake, and the rules, before anything counts */
  strangerMeet() {
    const S = this.save,
      R = S.stranger,
      who = named(R.who),
      claimed = S.balls.find((b) => b.id === R.claimed),
      stake = S.balls.find((b) => b.id === R.stake),
      k = this.strangerBody(who);
    k.equip(claimed);
    this.you.equip(stake);
    k.a.hold = this.you.a.hold = 1;
    for (const d of [claimed, stake]) d.thumb ||= this.thumb(d);
    this.versus = { who, k, claimed, stake };
    if (R.thrown) return this.strangerPlay();
    const N = esc(who.name),
      c = esc(claimed.name),
      s = esc(stake.name);
    this.openSheet(
      `<div><h2>${N} has ${c}</h2><p>${esc(who.hello)}${this.terminal?.lost ? '' : ` ${esc(who.seen[knows(claimed) ? 0 : 1])}`}</p><p>You hold up ${s}. ${esc(who.stake)}</p><p><b>Win, and you leave with both. Lose, and both leave with ${N}, for good.</b></p><p>Three letters: B-A-G. ${LIMIT / 60} minutes, then fewer letters wins. Even: you each keep the ball in your hand.</p><p>Until your first called throw you can still walk away with ${s}. After that, leaving is losing.</p><div class="row"><button class="hot" data-a="play" autofocus>Play ${N} for ${c}</button><button data-a="walk">${this.terminal?.lost ? 'Not yet' : 'Walk away'}</button></div></div>`,
      { play: () => this.strangerPlay(), walk: () => (this.terminal?.lost ? this.strangerNotYet() : this.strangerQuit()) },
    );
  },
  /** back to the hall as it was: they still have it, and you still have yours */
  strangerNotYet() {
    delete this.save.stranger;
    this.versus = null;
    over?.('busy');
    over = null;
    this.persist();
  },
  strangerPlay() {
    const R = structuredClone(this.save.stranger),
      { who, k, claimed, stake } = this.versus;
    this.startMatch([k], undefined, { word: WORD, title: `For ${claimed.name}` });
    const m = this.match;
    m.stranger = { who, stake, left: R.left ?? LIMIT, thrown: !!R.thrown, idle: 0, key: '' };
    if (R.thrown) {
      m.players.forEach((p, i) => (p.letters = R.letters[i]));
      m.next = () => {
        if (R.phase !== 'copy') return this.beginSet(R.set);
        Object.assign(m, { set: R.set, phase: 'copy', call: R.call, spot: R.spot, proof: R.proof, queue: [] });
        this.world.x.position.set(m.spot.x, m.spot.y + 0.015, m.spot.z);
        this.world.x.visible = true;
        this.turn(m.players[R.turn]);
      };
      this.ui.stamp('Where were we', `${stake.name} against ${claimed.name}, for keeps`, 'big', 3);
    }
    this.strangerClock();
  },
  // ---------- while it goes on ----------
  strangerClock() {
    const m = this.match,
      t = m.stranger.last ? 'Now' : mmss(m.stranger.left);
    if (t === m.clock) return;
    m.clock = t;
    this.world.board.clock = m.stranger.last ? 'LAST CALL' : t;
    this.drawScore();
  },
  /** every frame of the match */
  strangerStep(dt) {
    const m = this.match,
      s = m.stranger,
      me = this.you,
      k = m.players[1].kid;
    /* the ball you put up is the ball you play with */
    if (me.st === 'hand' && me.data !== s.stake) {
      me.equip(s.stake);
      me.a.hold = 1;
      this.ui.say(s.who.name, `No, no. ${s.stake.name}. That was the deal.`, 3);
    }
    if (!s.thrown && me.st === 'fly' && me.call) {
      s.thrown = true;
      this.ui.say(s.who.name, 'That one counts, then. So do all the others.', 3);
    }
    if (s.thrown && !this.editing) {
      s.left -= dt;
      if (m.cur === me && !(m.wait > 0) && me.st !== 'fly' && !me.pend && !me.join) this.strangerWaits(dt);
      if (this.match !== m) return;
    }
    if (s.left <= 0 && !s.last) {
      s.last = true;
      Snd.sfx.tape();
      this.ui.stamp(
        'Last call',
        m.phase === 'copy' ? 'This round is played out. Then we count letters' : 'We count letters',
        'bad',
        3,
      );
    }
    this.strangerClock();
    /* time is up and nobody has thrown yet: no new round */
    const c = m.cur,
      busy = c.st === 'fly' || c.pend || c.join || k.goal === 'wind' || this.charge >= 0 || this.editing;
    if (s.last && m.phase === 'set' && !(m.wait > 0) && !busy) return this.strangerCount();
    this.strangerNote(m, s);
  },
  /** it is your turn and you don't throw. Otherwise whoever is ahead could simply sit down */
  strangerWaits(dt) {
    const m = this.match,
      s = m.stranger;
    s.idle += dt;
    if (s.idle > WAITS * 0.6 && !s.warned) {
      s.warned = 1;
      this.ui.say(s.who.name, 'They will call my flight, you know. Throw, or your turn is over.', 4);
    }
    if (s.idle < WAITS) return;
    s.idle = s.warned = 0;
    this.cancel();
    this.ui.stamp('Too long', m.phase === 'copy' ? 'That counts as a miss' : `${s.who.name} takes over`, 'bad', 2);
    this.turnOver(m.cur, false);
  },
  /** keep in the save how it stands, for whoever closes the page now */
  strangerNote(m, s) {
    const turn = m.players.indexOf(m.pl),
      letters = m.players.map((p) => p.letters),
      at = [m.phase, m.set, turn, letters].join(),
      key = `${at}|${s.thrown}|${Math.floor(s.left / 15)}`;
    if (at !== s.at) ((s.at = at), (s.idle = s.warned = 0));
    if (!s.thrown || key === s.key) return;
    s.key = key;
    const copy = m.phase === 'copy' && m.spot;
    Object.assign(this.save.stranger, {
      thrown: true,
      left: Math.round(s.left),
      letters,
      phase: m.phase,
      set: m.set,
      turn,
      call: copy ? m.call : null,
      spot: copy ? m.spot : null,
      proof: copy ? m.proof : null,
    });
    this.persist();
  },
  // ---------- the end ----------
  /** time is up: count the letters */
  strangerCount() {
    const [a, b] = this.match.players.map((p) => p.letters);
    this.strangerEnd(a < b ? 'won' : a > b ? 'lost' : 'even', 1);
  },
  /** "Leave the match" in the scrotum, or "Walk away" before it */
  strangerQuit() {
    const { who, claimed, stake } = this.versus,
      c = esc(claimed.name),
      s = esc(stake.name),
      N = esc(who.name),
      late = !!(this.match?.stranger?.thrown || this.save.stranger?.thrown);
    this.openSheet(
      late
        ? `<div><h2>Leaving is losing</h2><p>You have thrown, so it counts. If you go now, ${c} and ${s} both leave with ${N}, for good.</p><div class="row"><button class="hot" data-a="stay" autofocus>Play on</button><button data-a="go">Leave them both</button></div></div>`
        : `<div><h2>Walk away?</h2><p>Nothing has counted yet. ${s} stays with you. ${c} goes with ${N}, for good.</p><div class="row"><button class="hot" data-a="stay" autofocus>${this.match ? 'Stay' : `Play ${N} after all`}</button><button data-a="go">Walk away</button></div></div>`,
      { stay: () => this.match || this.strangerPlay(), go: () => this.strangerEnd(late ? 'lost' : 'left') },
    );
  },
  /** how: won, lost, even, left. clock: the time ran out, nobody had three letters */
  strangerEnd(how, clock) {
    const R = this.save.stranger;
    if (!R) return;
    const full = how === 'won' && inBag(this.save).length >= BAGFUL,
      me = this.you,
      { who, claimed, stake } = settle(this, R, how),
      c = esc(claimed.name),
      s = esc(stake.name),
      town = esc(placeName(R.to)),
      bye = (d) => (d.bye ? `<p>${esc(d.bye)}</p>` : ''),
      face = (d) =>
        d.story?.pic
          ? `<img class="byepic" src="${d.story.pic}" width="130" height="130" alt="You and ${esc(d.name)}">`
          : pic(d);
    this.cancel();
    if (this.match) this.dropMatch();
    /* on a trip you are still in the hall afterwards, and walk to the gate yourself. A rehearsal ends here */
    const stay = !R.pretend && this.save.flight && this.terminal;
    this.world.board.clock = stay ? '' : 'GATE CLOSED';
    if (how === 'lost') {
      Object.assign(me, { data: null, st: 'none', sim: null });
      me.ball.visible = false;
      me.a.hold = 0;
    } else {
      me.equip(stake);
      me.a.hold = 1;
    }
    this.persist();
    this.flush();
    if (how === 'won') {
      this.wishEvent(stake, { type: 'win' });
      Snd.sfx.land(14);
    } else if (how !== 'even') Snd.sfx.bail();
    const [title, pics, text] = {
      won: [
        `${c} is yours again`,
        pic(claimed) + pic(stake),
        `<p>${esc(who.won)}</p><p>${full ? `Your scrotum is full, so ${c} flies ahead. It waits for you in ${town}.` : `${c} is back in the scrotum, next to ${s}.`}</p>`,
      ],
      lost: [
        `${c} and ${s} are gone`,
        face(claimed) + face(stake),
        /* two balls with the same history would say the same thing twice */
        `<p>${esc(who.lost)}</p>${bye(stake)}${claimed.bye?.split('lost. ')[1] === stake.bye?.split('lost. ')[1] ? '' : bye(claimed)}`,
      ],
      even: ['Even', pic(claimed) + pic(stake), `<p>${esc(who.even)}</p><p>${s} stays with you.</p>${bye(claimed)}`],
      left: [`Goodbye, ${c}`, face(claimed), `<p>${esc(who.walk)}</p>${bye(claimed)}`],
    }[how];
    this.openSheet(
      `<div><h2>${title}</h2><div class="row">${pics}</div>${clock ? '<p>Last call. You both count the letters, twice.</p>' : ''}${text}<div class="row"><button class="hot" data-a="go" autofocus>${stay ? 'Right' : `On to ${town}`}</button></div></div>`,
      {
        go: async () => {
          if (R.pretend) this.strangerUndo(R.pretend);
          if (stay) this.terminal.parted(who, how);
          else await this.travel(R.to);
          over?.(how);
          over = null;
        },
      },
    );
  },
  // ---------- trying it out ----------
  /** In the console: game.tryStranger(). Only a rehearsal: afterwards your balls, wins and coins are as they were. n: which stranger, 0 to 4 */
  tryStranger(n) {
    const S = this.save,
      made = [];
    if (S.stranger || this.match || this.run || !this.rules.journeys) return 'busy';
    const make = (o) => {
        const d = { ...rollBall(Math.floor(Math.random() * 1e6), 'Valparaíso, Chile'), ...o };
        d.id = `try${Math.random().toString(36).slice(2, 8)}`;
        while (STRANGERS[n] && o.state === 'left' && strangerFor(d) !== STRANGERS[n]) d.id += 'x';
        S.balls.push(d);
        made.push(d.id);
        return d;
      },
      to = TOWNS.includes(S.at) ? S.at : 'valparaiso',
      own = [this.you.data, ...inBag(S)].find((b) => b?.state === 'pocket' && !b.house && knows(b)),
      was = {
        made,
        before: own && structuredClone(own),
        keep: structuredClone({ stats: S.stats, coins: S.coins, fav: S.fav ?? null, cur: this.you.data?.id ?? null }),
      },
      claimed = make({ name: 'Umbrella', bond: 24, state: 'left', left: Date.now(), wait: { at: to, p: null } }),
      stake = own || make({ name: 'Plum', bond: 30, state: 'pocket' });
    return this.strangerMatch(claimed, stake, to, { pretend: was });
  },
  strangerUndo({ made, before, keep }) {
    const S = this.save;
    S.balls = S.balls.filter((b) => !made.includes(b.id)).map((b) => (b.id === before?.id ? before : b));
    Object.assign(S, keep);
    this.you.data = S.balls.find((b) => b.id === keep.cur && b.state === 'pocket') || null;
    this.persist();
    this.flush();
  },
};
