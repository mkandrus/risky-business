// Playing together: opening a table, joining one, who is here, ready, start, leave.
//
// The logic is in Lobby and knows nothing about how it looks. In a room everybody is on the select screen (ui/table.js). draw(state, act)
// at the bottom is the door, and the room's settings behind the button Room. It is called whenever something changed. `state` is plain data, act.* are the buttons.
// Names and other words in `state` come from other people: escape them before they go into HTML.
import { esc } from '../ui.js';
import { CAST } from '../cast/index.js';
import { Table } from '../ui/table.js';
import { traitOf, specOf } from '../ball.js';
import { T } from '../tuning.js';
import { PLACES, TOWNS, homeOf, nameOf, seasonName, seasonOf, townOf, versionsOf, inSeason } from '../places.js';
import { behind } from '../gates.js';
import { isOpen } from '../fares.js';
import { filesOf } from '../local.js';
import { restartIn, arrived } from '../restart.js';
import { Room, SIZES } from './room.js';
import { MAXP } from '../sim/state.js';
import {
  ADVENTURE,
  RtcLink,
  Mail,
  hasRooms,
  through,
  worlds,
  use,
  canConnect,
  toInvite,
  fromInvite,
  worsen,
} from './transport.js';
import { Wires } from './wires.js';
import { Online, looks, COLORS } from './online.js';
import { Party } from './party.js';
import { F } from './friends.js';
import { MODES, HERE, TOP_NAME, text } from './clean.js';
import { all, known, carry, find } from './cast.js';
import { family, familyBall } from '../balls/family.js';
export const MODE_NAMES = { free: 'Free play', catch: 'Catch', horse: 'R-I-S-K-Y', top: TOP_NAME };
const homely = (h) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h);
const CODE = /^[A-Z]{4,5}$/, // four letters at home. Five where strangers could guess
  WORLD = 'WORLD', // stands in the address instead of a code. No real code has a vowel
  QUEST = 'QUEST'; // the same for the shared adventure
/** where a new room plays: here, or the last town if you are on board, in the baggage hall or in Rome */
const roomFor = (g) =>
  [inSeason(townOf(g.place.name), seasonOf(g.place.name)), homeOf(g.save)].find(
    (id) => PLACES[id] && !PLACES[id].through && id !== 'chapel',
  ) || TOWNS[0];
export class Lobby {
  /** game: () => the Game that is running now */
  constructor(game) {
    this.game = game;
    this.room = null;
    this.net = null;
    this.wires = null;
    this.table = new Table(this);
    this.desk = false; // looking at the settings of the room, not at the people
    this.s = {
      screen: 'home',
      busy: '',
      error: '',
      notes: [],
      code: '',
      letters: 4,
      way: '',
      worlds: null,
      links: [],
      link: null,
      invite: '',
      server: null,
    };
    this.name = text(this.save.netName, 16);
    this.look = looks.includes(this.save.netLook) ? this.save.netLook : ''; // '': whatever the seat gives, so that people differ
    /* on the way to another town the page only loads again: our seat waits (restart.js) */
    addEventListener('pagehide', () => {
      if (this.moving) return;
      this.closing = true;
      this.room?.leave();
      this.closing = false;
    });
    this.act = {
      close: () => this.close(),
      name: (v) => this.setMe({ name: v }),
      look: (v) => this.setMe({ look: v }),
      ball: (id) => this.setBall(id),
      pickBall: (i) => this.pickBall(i),
      pick: (id) => this.setMe({ pick: id }), // everybody sees it at once: call it for every character somebody looks at
      kind: (k) => ((this.save.netKind = k), this.game().persist(), this.list(false), this.redraw()), // what a new room is for: adventure or free
      host: () => this.host(),
      join: (code) => this.join(code),
      world: () => this.world(),
      list: (on) => this.list(on), // look for open worlds, or stop looking: s.worlds
      enter: (w) => this.enter(w), // one of them
      invite: () => this.invite(),
      copy: () => this.copy(), // promise: true if the link is on the clipboard now, 'code' if it is only the code
      // several people at this computer, who take turns in a match for letters. Number 0 is me and always there
      person: (i, o) => this.setPerson(i, o),
      add: () => this.addPerson(),
      drop: (i) => i > 0 && this.setHere(this.here.filter((_, k) => k !== i - 1)),
      reply: (t) => this.reply(t),
      paste: (t) => this.paste(t),
      cancel: () => this.cancel(),
      lock: (on) => (this.room.set({ ready: on }), this.redraw()), // picked, or not yet
      dress: () => this.table.change(), // be somebody else while everybody plays
      desk: (on) => ((this.desk = on), this.redraw()),
      ready: () => (this.room.set({ ready: !this.room.me.ready }), this.redraw()),
      place: (id) => this.room.choose({ place: id }),
      travel: (id) => (this.close(), this.room.ask('map:' + id)), // everybody has to agree: gates.js
      mode: (id) => (this.room.phase === 'play' ? this.room.deal(id) : this.room.choose({ mode: id })),
      size: (n) => this.room.choose({ size: +n }),
      start: () => this.room.start(),
      deal: () => (this.room.deal(), this.close()),
      stop: () => this.room.shared || this.room.stop(), // the shared world goes on without whoever happens to be host
      kick: (slot) => this.room.kick(slot),
      leave: () => this.leave(),
    };
  }
  get save() {
    return this.game().save;
  }
  // ---------- opening and closing the screen ----------
  async open() {
    if (this.party) return this.party.page();
    this.shown = true;
    if (this.s.server === null) {
      this.s.server = canConnect(); // most likely. Whoever is quicker than the answer waits for it
      this.asking = this.ask();
    }
    this.redraw();
    return this.asking;
  }
  /** what the server says: does it know rooms, and at which addresses can the home network reach it? */
  async ask() {
    const j = await hasRooms();
    this.hello = j || null;
    this.s.server = !!j;
    this.s.way = j ? through() : '';
    this.s.letters = j?.letters === 5 ? 5 : 4;
    this.s.lan = j ? j.lan || [] : [];
    this.s.open = !!j?.open;
    this.redraw();
  }
  /** this computer hosts for the living room: straight to the page with the code to point a phone at */
  async livingRoom() {
    this.living = true;
    await this.open();
    if (!this.room) await this.host();
    this.desk = true;
    this.redraw();
    /* the way in from far away can be opened and closed at any time (share.mjs) */
    const look = () => this.lookFar();
    look();
    this.farBeat ||= setInterval(look, 4000);
  }
  /** the link for friends who are not in this house, as long as share.mjs runs. They sit in the same room as the phones on the sofa */
  async lookFar() {
    const code = this.room?.hosting ? this.s.code : '',
      q = code && (await this.sharing()),
      far = q ? `${q.url}/?room=${code}&key=${q.key}` : '';
    if (far === this.s.farLink || code !== (this.room?.hosting ? this.s.code : '')) return;
    this.s.farLink = far;
    this.redraw();
  }
  /** { url, key } while the owner shares this computer, or null */
  async sharing() {
    const q = await fetch('/invite').then(
      (r) => (r.ok ? r.json() : null),
      () => null,
    );
    return /^https:\/\/[\w.-]+$/.test(q?.url || '') && /^[\w-]+$/.test(q.key || '') ? q : null;
  }
  close() {
    this.list(false);
    this.shown = this.picking = false;
    this.table.close();
    const g = this.game();
    if (!g.net) g.youAre(); // whoever you picked in here
    if (g.mode === 'title') return g.menu?.();
    g.closeSheet();
  }
  toggle() {
    if (this.shown) this.close();
    else this.open();
  }
  /** what a new room is for */
  get roams() {
    return this.save.netKind !== 'free';
  }
  redraw() {
    if (this.party) return this.party.refresh();
    if (this.shown && !this.picking) this.draw(this.state(), this.act);
  }
  note(t) {
    this.s.notes = [...this.s.notes, t].slice(-3);
    if (this.party ? this.game().mode === 'play' : !this.shown && this.net?.session) this.game().ui.say('Room', t, 2.6);
    this.redraw();
  }
  fail(t) {
    this.s.error = t;
    this.s.busy = '';
    this.redraw();
  }
  /** everything the screen needs to know */
  state() {
    const R = this.room,
      s = this.s;
    return {
      ...s,
      kind: this.roams ? 'adventure' : 'free',
      can: canConnect(),
      name: this.name,
      look: this.look,
      looks,
      balls: this.save.balls.filter((b) => b.state === 'pocket').map((b) => ({ id: b.id, name: b.name })),
      ball: this.mine?.name || 'a loaner',
      me: R?.slot ?? -1,
      hosting: !!R?.hosting,
      ready: !!R?.me.ready,
      phase: R?.phase || '',
      place: R?.place,
      placeName: nameOf(R?.place) || (R?.place ? 'A private place' : undefined),
      places: Object.keys(PLACES)
        .filter((id) => id !== 'chapel' && !PLACES[id].wip && !PLACES[id].through && !PLACES[id].inside)
        .filter((id) => !PLACES[id].version)
        // versions: the same place in other seasons, each with a button of its own
        .map((id) => ({
          id,
          name: PLACES[id].title,
          versions: versionsOf(id).map((v) => ({ id: v, name: seasonName(v) })),
        })),
      mode: R?.mode,
      modes: MODES.map((id) => ({ id, name: MODE_NAMES[id] })),
      size: this.room?.size || SIZES[0],
      sizes: SIZES.map((n) => ({ id: n, name: n === SIZES[0] ? `Up to ${n}` : `Up to ${n} (fast computers)` })),
      shared: !!R?.shared,
      seats: (R?.people || []).map((p) => ({
        slot: p.slot,
        far: p.slot === R.slot ? !!R.up?.far : !!(R.links.get(p.slot)?.l.far ?? p.far),
        color: COLORS[p.slot],
        // who plays there now, if several do
        name: R.player(p.slot).name,
        pick: R.player(p.slot).pick || all()[0]?.id || '',
        ball: R.player(p.slot).ball?.name,
        people: [p, ...(p.people || [])].map((q) => ({
          name: q.name,
          pick: q.pick || all()[0]?.id || '',
          ball: q.ball?.name,
        })),
        ready: p.ready,
        here: p.here !== false,
        host: p.slot === R.boss,
        me: p.slot === R.slot,
        ping: p.ping,
        grade: p.grade || 'good', // good, fair, bad, gone
      })),
      here: [
        { name: this.name, pick: this.kept(this.save.who), ball: (this.net?.ball || this.mine)?.id },
        ...this.here,
      ].map((p, i) => ({
        i,
        name: p.name || (i ? `Player ${i + 1}` : ''),
        pick: p.pick || all()[0]?.id || '',
        ball: p.ball || '',
        ballName: this.pocket(p.ball)?.name || 'a loaner',
      })),
      canAdd: this.here.length < HERE - 1 && !R?.locked && (R ? R.people.reduce((n, p) => n + 1 + (p.people?.length || 0), 0) : 1 + this.here.length) < MAXP, // prettier-ignore
      session: this.net?.session ? this.net.session.quality(R.boss) : null,
    };
  }
  // ---------- about me ----------
  /** the id of a character as we keep it: 'me' is the person made on this computer */
  kept(id) {
    return id === 'me' ? (carry(this.save.me) ? 'me' : '') : known(id);
  }
  /** and as the others get it: with everything they need to know about that person */
  sent(id) {
    return id === 'me' ? carry(this.save.me) : known(id);
  }
  /** what I play with: a ball borrowed from the family, or the one in my hand */
  get mine() {
    if (this.party) return this.game().you.data; // on an adventure it is your own ball that counts
    return familyBall(this.save.netBall) || this.game().you.data;
  }
  me() {
    const g = this.game(),
      b = this.mine,
      own = b?.house ? { ...specOf(b), r: specOf(b).r * T.ball.size } : b && g.you.spec ? g.you.spec() : {},
      { r, e, ex, lop, curve, grav, drag, kind, lvl } = own;
    return {
      name: this.called(),
      look: { crew: this.look },
      pick: this.sent(this.save.who),
      ball: b ? { kind: b.kind, col: b.col, trait: b.trait, seed: b.seed, name: b.name } : null,
      spec: { r, e, ex, lop, curve, grav, drag, kind, lvl },
      people: this.people(),
    };
  }
  setMe(o) {
    if (o.name !== undefined) this.name = this.save.netName = text(o.name, 16);
    if (looks.includes(o.look)) this.look = this.save.netLook = o.look;
    if (this.kept(o.pick)) this.save.who = o.pick;
    this.game().persist();
    this.room?.set({ name: this.called(), look: { crew: this.look }, pick: this.sent(this.save.who) });
    if (o.look || o.pick) this.redraw();
  }
  /** what the others call me: my name, or else the name of who I play, so that a sofa full of phones can be told apart */
  called() {
    return this.name || find(this.save.who === 'me' ? this.sent('me') : this.save.who)?.name || 'Somebody';
  }
  // ---------- the others at this computer ----------
  /** [{ name, pick, ball }], kept in the saved game. ball: the id of a ball in the pocket */
  get here() {
    const l = this.save.netHere;
    return Array.isArray(l) ? l.slice(0, HERE - 1) : [];
  }
  pocket(id) {
    return this.save.balls.find((b) => b.id === id && b.state === 'pocket') || familyBall(id);
  }
  setHere(l) {
    this.save.netHere = l;
    this.game().persist();
    this.room?.set({ people: this.people() });
    this.redraw();
  }
  addPerson() {
    if (!this.state().canAdd) return;
    const used = [this.save.who, ...this.here.map((p) => p.pick)],
      mine = [this.mine?.id, ...this.here.map((p) => p.ball)],
      balls = [...this.save.balls.filter((b) => b.state === 'pocket'), ...family()];
    this.setHere([
      ...this.here,
      {
        name: '',
        pick: all().find((c) => !used.includes(c.id))?.id || '',
        ball: (balls.find((b) => !mine.includes(b.id)) || balls[0])?.id || '',
      },
    ]);
  }
  setPerson(i, o) {
    if (i === 0) {
      this.setMe({ name: o.name, pick: o.pick });
      if (o.ball) this.setBall(o.ball);
      return;
    }
    const p = this.here[i - 1];
    if (!p) return;
    const q = { ...p };
    if (o.name !== undefined) q.name = text(o.name, 16);
    if (this.kept(o.pick)) q.pick = o.pick;
    if (this.pocket(o.ball)) q.ball = o.ball;
    this.setHere(this.here.map((h, k) => (k === i - 1 ? q : h)));
  }
  /** the same, as the others need it */
  people() {
    return this.here.map((p, i) => {
      const b = this.pocket(p.ball),
        s = b && specOf(b);
      return {
        name: p.name || `Player ${i + 2}`,
        pick: this.sent(p.pick),
        ball: b ? { kind: b.kind, col: b.col, trait: b.trait, seed: b.seed, name: b.name } : null,
        spec: b ? { ...s, r: s.r * T.ball.size } : undefined,
      };
    });
  }
  setBall(id) {
    const g = this.game(),
      b = this.pocket(id);
    if (!b || this.net?.session) return;
    this.save.netBall = b.house ? b.id : null;
    if (!b.house) g.you.equip(b);
    g.persist();
    const m = this.me();
    this.room?.set({ ball: m.ball, spec: m.spec });
    this.redraw();
  }
  /** the page with every ball. The room waits behind it: it isn't drawn again until somebody has picked */
  pickBall(i) {
    const g = this.game(),
      here = this.state().here,
      p = here[i];
    if (!p || (i === 0 && this.net?.session)) return;
    this.picking = true;
    g.pickBall({
      name: p.name || this.called(),
      now: this.pocket(p.ball),
      has: (b) => here.flatMap((q) => (q !== p && q.ball === b.id ? [q.name] : [])),
      back: (b) => {
        this.picking = false;
        if (b) this.setPerson(i, { ball: b.id });
        this.table.close();
        this.redraw();
      },
    });
  }
  // ---------- hosting ----------
  newRoom(o) {
    this.s.notes = [];
    this.s.error = '';
    const R = (this.room = new Room({
      ...o,
      me: this.me(),
      made: o.host ? this.save.madeHere : [],
      place: roomFor(this.game()),
      season: this.save.season || '',
      seasonOf,
      load: (id) => this.load(id),
      behind,
      spare: (slot, signal, first) => this.wires.spare(this.room, slot, signal, first),
      mail: () => {
        const m = this.wires?.mail;
        return m ? { code: m.code, key: m.key } : null;
      },
    }));
    R.on((what, d) => this.heard(what, d));
    this.beat = setInterval(() => R.tick(), 200);
    return R;
  }
  async host() {
    await this.goIn('Opening', async (w) => {
      const mail = this.s.server ? await Mail.host().catch((e) => ((this.s.error = e.message), null)) : null;
      return () => this.opened(w, mail);
    });
  }
  /** the one world everybody can walk into. Whoever comes first opens it, and is in it at once */
  async world(roam = this.roams) {
    await this.goIn('Joining', async (w) => {
      if (!this.s.server) throw new Error('Nobody can be found from here right now.');
      for (let again = 0; ; again++) {
        const seat = await Mail.lobby(roam ? ADVENTURE : '');
        if (seat.id === 'host') return () => this.opened(w, seat, true, roam);
        try {
          return await this.guest(w, seat.code, seat, true);
        } catch (e) {
          // its host is gone without a word. The server has noticed by now
          if (again || this.wires !== w || !/^No answer|has closed/.test(e.message)) throw e;
        }
      }
    });
  }
  // ---------- the open worlds ----------
  /** s.worlds: null until the first answer, then a list. Only while somebody looks at it */
  list(on) {
    if (!on === !this.looking) return;
    this.looking?.stop();
    this.looking = null;
    this.s.worlds = null;
    if (!on) return;
    const my = (this.looking = { stop() {} });
    Promise.resolve(this.asking).then(() => {
      if (this.looking !== my) return;
      this.looking = worlds(
        (l) => {
          this.s.worlds = this.cleaned(l);
          this.redraw();
        },
        this.roams ? ADVENTURE : '',
      );
    });
  }
  /** strangers said all of this */
  cleaned(l) {
    // our own world is not always told to ourselves
    const mine = this.room?.shared && this.at,
      all = !mine || l.some((w) => w.code === mine) ? l : [{ code: mine, name: this.room.seats[this.room.boss]?.name, place: this.room.place, most: this.room.size, same: true }, ...l]; // prettier-ignore
    const seen = new Set(),
      n = (v) => (Number.isInteger(v) && v > 0 ? Math.min(v, 99) : 0);
    return all
      .filter((w) => w.same || (w.place === 'adventure') === this.roams)
      .filter((w) => CODE.test(w.code) && !seen.has(w.code) && seen.add(w.code))
      .slice(0, 40)
      .map((w) => {
        const most = n(w.most),
          here = this.room?.shared && w.code === this.at,
          people = here ? this.room.people.length : n(w.n) || 1;
        return {
          code: w.code,
          way: w.way,
          name: text(w.name, 16) || 'Somebody',
          place: Object.hasOwn(PLACES, String(w.place)) ? nameOf(w.place) : '',
          n: people,
          most,
          same: w.same === true,
          here: !!here,
          full: !here && !!most && people >= most,
        };
      })
      .sort((a, b) => b.here - a.here || b.same - a.same || b.n - a.n);
  }
  /** into this world, out of the one we are in */
  async enter(w) {
    if (!w || w.here || !w.same) return;
    if (this.room) {
      this.room.leave();
      this.shown = true;
    }
    this.list(false);
    await this.goIn('Joining', async (wires) => {
      if (w.way !== through()) {
        const hello = await use(w.way);
        if (!hello) throw new Error('That world can’t be reached right now.');
        this.strayed = true;
        wires.hello = hello;
      }
      return this.guest(wires, w.code, undefined, true);
    });
  }
  /** host of the shared world: the list should know who, where and how many */
  tellWorld() {
    const R = this.room,
      mail = this.wires?.mail;
    if (!R?.shared || !R.hosting || !mail) return;
    const o = {
        name: this.called(),
        place: R.roam ? 'adventure' : filesOf(R.place) === 'local/' ? '' : R.place,
        n: R.people.length,
        most: R.size,
      },
      now = mail.code + JSON.stringify(o);
    if (now === this.told) return;
    this.told = now;
    mail.about(o);
  }
  /** a world at the relays, or a try that came to nothing: from now on the usual server again */
  back() {
    if (!this.strayed) return;
    this.strayed = false;
    this.asking = this.ask();
  }
  /**
   * one way into a room at a time. f does the waiting and gives back what is to be done then, unless somebody has given up by that time.
   * Errors land on the page
   */
  async goIn(busy, f) {
    if (this.room) return;
    this.cancel(); // somebody has thought of another room meanwhile
    const my = (this.going = {});
    this.s.error = '';
    this.s.busy = busy;
    this.redraw();
    let w = null;
    try {
      await this.asking;
      if (busy !== 'Joining') await this.ask(); // the computer may have changed networks since
      if (this.going !== my) return;
      w = this.wires = new Wires(this.hello);
      const go = await f(w);
      if (this.going !== my) return w.end();
      this.going = null;
      go();
      this.s.busy = '';
      this.redraw();
    } catch (e) {
      w?.end();
      if (this.going !== my) return;
      this.going = this.wires = null;
      this.back();
      this.fail(/full/.test(e.message) ? e.message.replace('table', 'room') : e.message);
    }
  }
  /** nobody has to wait for an answer that does not come */
  cancel() {
    if (this.room || !this.going) return;
    this.going = null;
    this.wires?.end();
    this.wires = null;
    this.back();
    this.s.busy = '';
    this.redraw();
  }
  /** we host. mail: the letterbox, or null: then there are only invites as text */
  opened(w, mail, shared = false, roam = this.roams) {
    const R = this.newRoom({ host: true, roam });
    R.shared = shared;
    this.desk = !mail; // without a code the invites are the first thing to do
    this.s.screen = 'table';
    w.onmail = (m) => this.code(m);
    if (mail) w.open(R, mail);
    if (roam && mail) {
      // everybody is in the middle of their own adventure: there is nothing to wait for
      R.choose({ size: SIZES.at(-1) });
      return void R.start();
    }
    if (!shared) return;
    // strangers have no private places, and nobody waits for anybody here
    const at = R.place;
    R.choose({ mode: 'free', size: SIZES.at(-1), place: filesOf(at) === 'local/' || PLACES[at]?.wip ? TOWNS[0] : at });
    R.start();
  }
  /** host: this is where people find us now, or null */
  code(mail) {
    if (mail && this.room?.shared) this.at = mail.code;
    this.tellWorld();
    Object.assign(this.s, { code: '', links: [], link: null });
    if (mail && !this.room?.shared) {
      this.s.code = mail.code;
      this.linkTo(mail.code).then((l) => {
        if (this.wires?.mail !== mail) return;
        this.s.link = l;
        this.s.links = !l.url ? [] : l.reach === 'away' || !this.s.lan?.length ? [l.url] : this.s.lan.map((a) => `${a}/?room=${mail.code}`); // prettier-ignore
        this.redraw();
      });
    }
    this.redraw();
  }
  /**
   * the link to give to friends. reach: 'here' only this computer, 'home' the same network, 'away' the owner has turned sharing on
   * (share.mjs). Its key opens the private places too. Whether it really works from outside, nobody here can know. 'code': friends open their
   * own copy of the game and type the code
   */
  async linkTo(code) {
    const h = location.hostname,
      own = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(h),
      page = this.hello?.at;
    // the room is not at the server of this page, so this page is of no use to others unless it lies on a public one
    if (this.s.way !== 'own') {
      if (!own && !homely(h))
        return { url: `${new URL('.', location.origin + location.pathname)}?room=${code}`, reach: 'away' };
      return page && /^https:/.test(page)
        ? { url: `${page.replace(/\/$/, '')}/?room=${code}`, reach: 'away' }
        : { url: '', reach: 'code' };
    }
    const q = own && !this.living ? await this.sharing() : null;
    if (q) return { url: `${q.url}/?room=${code}&key=${q.key}`, reach: 'away' };
    if (own && this.s.lan?.length) return { url: `${this.s.lan[0]}/?room=${code}`, reach: 'home' };
    const near = homely(h);
    return { url: `${location.origin}/?room=${code}`, reach: own ? 'here' : near ? 'home' : 'away' };
  }
  async copy() {
    try {
      await navigator.clipboard.writeText(this.s.link.url || this.s.code);
      return this.s.link.url ? true : 'code';
    } catch {
      return false; // the browser forbids it: show the link, so it can be selected
    }
  }
  /** host: a line of text for one friend, without any server */
  async invite() {
    this.s.busy = 'Making an invite';
    this.redraw();
    this.waiting?.close();
    const l = (this.waiting = worsen(
      new RtcLink({
        whole: true,
        signal: (m) => {
          this.s.invite = toInvite(m);
          this.s.busy = '';
          this.redraw();
        },
      }),
    ));
    l.onopen = () => {
      if (this.waiting === l) this.waiting = null;
      this.s.invite = '';
      this.room?.link(l);
      this.redraw();
    };
    await l.call().catch((e) => this.fail(e.message));
  }
  /** host: what the friend sent back */
  async reply(t) {
    try {
      if (!this.waiting) throw new Error('Make a new invite.');
      await this.waiting.hear(fromInvite(t));
      this.s.busy = 'Connecting';
      this.s.error = '';
      setTimeout(() => ((this.s.busy = ''), this.redraw()), 6000);
    } catch (e) {
      this.s.error = e.message;
    }
    this.redraw();
  }
  // ---------- joining ----------
  async join(raw) {
    const code = String(raw)
      .toUpperCase()
      .replace(/[^A-Z]/g, '');
    if (code === WORLD || code === QUEST) return this.world(code === QUEST);
    if (!CODE.test(code)) return this.fail('A code is four or five letters.');
    await this.goIn('Joining', (w) => this.guest(w, code));
  }
  /** find the host of this code. seat: our place at the server, if we have one already */
  async guest(w, code, seat, shared = false) {
    const l = await w.reach(code, seat);
    let kept = null;
    try {
      kept = JSON.parse(sessionStorage.getItem('risky-table') || 'null');
    } catch {}
    return () => {
      this.at = code;
      this.sit(l, { again: () => w.reach(code), token: kept?.code === code ? kept.token : null });
      this.room.shared = shared;
      w.onmail = (m) => this.code(m); // the day we are the host
      this.s.code = shared ? '' : code;
      this.address(shared ? (this.roams ? QUEST : WORLD) : code); // a phone that throws the page away while locked opens it again, and is back in the room
    };
  }
  /** the room I am a guest in stands in the address, and leaves it with me */
  address(code) {
    const u = new URL(location.href);
    if (!code && !u.searchParams.has('room')) return;
    if (code) u.searchParams.set('room', code);
    else u.searchParams.delete('room');
    u.searchParams.delete('table');
    history.replaceState(history.state, '', u);
  }
  sit(l, o) {
    this.newRoom({ host: false, ...o });
    this.desk = false;
    this.room.link(l);
    this.s.screen = 'table';
    this.s.busy = '';
    this.redraw();
  }
  /** guest: an invite somebody sent us as text */
  async paste(t) {
    this.s.error = '';
    try {
      const m = fromInvite(t);
      this.waiting?.close();
      const l = (this.waiting = worsen(
        new RtcLink({
          whole: true,
          signal: (a) => {
            this.s.invite = toInvite(a);
            this.redraw();
          },
        }),
      ));
      l.onopen = () => {
        this.waiting = null;
        this.s.invite = '';
        this.wires ||= new Wires(this.hello);
        this.sit(l, {});
      };
      await l.hear(m);
    } catch (e) {
      this.fail(e.message);
    }
  }
  // ---------- playing ----------
  /** get the place ready. Goes there first if we are somewhere else */
  load(id) {
    this.net?.detach(); // first: a room may move on while everybody plays (gates.js), and take() is about who you are when you don't
    this.net = null;
    this.table.take();
    /* the room may move on while we are still on the way to the last place. One trip after the other: a second one at the same time goes nowhere */
    const last = this.trip;
    return (this.trip = (async () => {
      await last?.catch(() => {});
      return this.goTo(id);
    })());
  }
  async goTo(id) {
    this.net?.detach();
    this.net = null;
    let g = this.game();
    if (g.place.name !== id) {
      if (!PLACES[id]) throw new Error('A private place. Ask the host for the whole invite link.');
      /* whoever hosts can't leave for a moment: the room would be gone */
      if (
        !this.room?.hosting &&
        this.at &&
        [this.at, WORLD].includes(new URL(location.href).searchParams.get('room')) &&
        (this.moving = restartIn(id))
      )
        return new Promise(() => {});
      await g.travel(id, { direct: true }); // not by way of the airport: the others are waiting
      g = this.game();
      if (g.place.name !== id) throw new Error('could not get there');
    } else if (g.sneak) throw new Error('Leave the chapel first.');
    arrived();
    if (g.match) g.dropMatch();
    if (g.run) g.run = g.dare = null;
    this.net = new Online(g, this.room);
    if (this.mine?.house) this.net.ball = this.mine;
    this.net.onmenu = () => this.open();
    this.net.onwin = () => this.redraw();
    return this.net.world;
  }
  begin(session) {
    this.picking = false;
    const g = this.game();
    g.ui.sheet('');
    g.mode = 'play';
    g.you.a.look = null;
    g.ui.hud(true);
    this.net.attach(session);
    this.s.busy = '';
    this.close();
    /* somebody new came straight into a running game: who are they? */
    if (!this.save.who && (!this.room.hosting || this.room.shared) && this.room.mode === 'free') this.table.change();
  }
  /** we are in an adventure room: into our own street, and everybody else can be met there */
  roam() {
    if (this.party) return;
    this.table.close();
    this.shown = this.desk = false;
    this.s.busy = '';
    this.party = F.party = new Party(this, this.room);
    // whoever opened a room wants to tell the others its code
    this.party.showCode = this.room.hosting && !this.room.shared;
    const g = this.game();
    if (g.mode === 'title') {
      g.ui.sheet('');
      F.play();
    } else if (g.ui.open) g.closeSheet();
  }
  heard(what, d) {
    if (what === 'roam') this.roam();
    else if (what === 'made') {
      // whoever hosts keeps them, also for tomorrow
      if (this.room?.hosting) {
        this.save.madeHere = this.room.made;
        this.game().persist();
      }
    } else if (what === 'load') {
      this.s.busy = `Going to ${nameOf(d.place) || d.place}`;
      this.redraw();
    } else if (what === 'session') this.begin(d);
    else if (what === 'welcome') {
      try {
        sessionStorage.setItem('risky-table', JSON.stringify({ code: this.at, token: this.room.token }));
      } catch {}
      this.redraw();
    } else if (what === 'change') {
      if (this.net && this.room.phase === 'lobby') {
        this.net.detach();
        this.net = null;
        this.shown = true;
        this.desk = false;
      }
      this.tellWorld();
      this.redraw();
    } else if (what === 'notice' && this.room) {
      const n = d.name || this.room.seats[d.slot]?.name || 'Somebody';
      const t = {
        joined: `${n} joined`,
        back: `${n} is back`,
        away: `${n} lost connection`,
        left: `${n} left`,
        removed: `${n} was removed`,
        waiting: 'It begins when somebody else is here',
        different: `${n} has another version`,
        'shut-no': `${n} wants to stay here`,
        'shut-late': 'Not everybody answered. You all stay here',
        'shut-gone': `${n} is gone. You all stay here`,
        hostgone: `${n} left. Finding a new host`,
        newhost: `${d.slot === this.room.slot ? 'You are' : (this.room.seats[d.slot]?.name || 'Somebody') + ' is'} host now`,
      }[d.what];
      if (t) this.note(t);
    } else if (what === 'host') {
      // the code goes on working: the host before us left us the key
      if (this.s.server) this.wires?.inherit(this.room, this.room.kept);
    } else if (what === 'end') this.ended(d.why);
  }
  leave() {
    this.room?.leave();
  }
  ended(why) {
    clearInterval(this.beat);
    this.wires?.end(this.room);
    this.wires = null;
    this.at = '';
    this.back();
    this.table.end();
    const party = this.party;
    party?.end();
    this.party = null;
    this.net?.detach();
    this.net = this.room = null;
    this.waiting?.close();
    this.waiting = null;
    this.address('');
    Object.assign(this.s, { screen: 'home', busy: '', code: '', links: [], link: null, invite: '', error: why || '' });
    if (party) {
      // the adventure goes on alone
      if (!this.closing && this.game().mode === 'play')
        this.game().ui.say('Room', why || 'You are on your own again.', 5);
      return;
    }
    if (why) this.shown = true;
    if (this.shown) this.redraw();
    /* friends took you to a town you haven't opened yet: the visit is over */
    const g = this.game();
    if (this.closing) return;
    if (g.mode === 'play' && g.rules.fares && !isOpen(g.save, g.place.name) && !PLACES[g.place.name].through) {
      const to = homeOf(g.save);
      restartIn(to) || g.travel(to, { direct: true });
    }
  }
  // ---------- a plain screen ----------
  draw(s, act) {
    if (s.can && s.screen === 'table' && s.phase === 'lobby' && !this.desk) return this.table.draw(s);
    this.table.close();
    const g = this.game(),
      old = document.querySelector('#sheet .net'),
      typed = old && Object.fromEntries([...old.querySelectorAll('input,textarea')].map((i) => [i.name, i.value])),
      focus = old && document.activeElement?.name;
    if (!g.ui.open && g.mode === 'play') {
      document.exitPointerLock?.();
      g.keys = {};
      g.cancel();
    }
    const dot = { good: '●●●', fair: '●●○', bad: '●○○', gone: '○○○' };
    const chips = (name, l, on, off) =>
      `<div class="chips" role="group" aria-label="${name}">${l.map((q) => `<button data-${name}="${esc(q.id)}" aria-pressed="${q.id === on}" ${off ? 'disabled' : ''}>${esc(q.name)}</button>`).join('')}</div>`;
    const you = `<label>Name<input name="who" maxlength="16" value="${esc(s.name)}" placeholder="Name" autocomplete="off"></label>`,
      played = (id) => CAST.find((p) => p.id === id)?.name || '';
    let h = '';
    if (!s.can) h = '<h2>Online</h2><p>This browser cannot play online.</p>';
    else if (s.screen === 'home')
      h = `<h2>Online</h2><p>2 to ${MAXP} players</p>${you}
        <div class="row"><button class="hot" data-a="host">Host</button></div>
        ${s.server ? `<label>Room code<input name="code" maxlength="8" placeholder="Five letters" autocomplete="off" autocapitalize="characters"></label><div class="row"><button data-a="join">Join</button></div>` : ''}
        <details ${s.server ? '' : 'open'}><summary>Invite as text</summary>${
          s.invite
            ? `<p>Send this back to them.</p><textarea name="out" readonly rows="4">${esc(s.invite)}</textarea><div class="row"><button data-a="copy">Copy</button></div>`
            : '<textarea name="in" rows="3" placeholder="Paste it here"></textarea><div class="row"><button data-a="paste">Join</button></div>'
        }</details>`;
    else {
      const wait = s.seats.filter((p) => !p.ready && !p.host && p.here).length;
      h = `<h2>Room</h2>
        ${s.code ? `<div class="code"><b>${esc(s.code)}</b><p>${s.links.length ? `Or open ${s.links.map((l) => `<span>${esc(l)}</span>`).join(' or ')}` : 'Room code'}</p></div>` : ''}
        <ol class="seats">${s.seats
          .map(
            (p) =>
              `<li class="${p.here ? '' : 'away'}"><b>${esc(p.name)}${p.me ? ' (you)' : ''}</b><span>${p.host ? 'Host' : p.here ? (s.phase === 'play' ? '' : p.ready ? 'Ready' : 'Not ready') : 'Away'}</span><small>${played(p.pick)}, with ${esc(p.ball || 'a ball')}</small><i class="${p.grade}" title="${p.grade}">${p.host ? '' : `${dot[p.grade]} ${p.ping} ms`}</i>${s.hosting && !p.me ? `<button data-kick="${p.slot}" aria-label="Send ${esc(p.name)} home">Remove</button>` : ''}</li>`,
          )
          .join('')}</ol>
        ${s.phase === 'play' ? '' : you}
        ${s.phase !== 'play' && s.balls.length > 1 ? `<p class="lab">Ball: ${esc(s.ball)}</p>${chips('ball', s.balls.slice(0, 12), s.balls.find((b) => b.name === s.ball)?.id)}` : ''}
        <p class="lab">Game${s.hosting ? '' : ' (host picks)'}</p>${chips('mode', s.modes, s.mode, !s.hosting)}
        ${s.hosting ? `<p class="lab">Size</p>${chips('size', s.sizes, s.size)}` : ''}
        ${
          s.phase === 'play'
            ? ''
            : `<p class="lab">Place</p>${chips(
                'place',
                s.places.flatMap((p) =>
                  p.versions.length ? p.versions.map((v) => ({ id: v.id, name: `${p.name}: ${v.name}` })) : p,
                ),
                s.place,
                !s.hosting,
              )}`
        }
        <div class="row go">${
          s.phase === 'play'
            ? `<button class="hot" data-a="close">Back</button>${s.hosting ? '<button data-a="deal">Start over</button><button data-a="stop">Back to room</button>' : ''}`
            : s.hosting
              ? `<button class="hot" data-a="start">Start${wait ? `, ${wait} not ready` : ''}</button>`
              : `<button class="${s.ready ? '' : 'hot'}" data-a="ready">${s.ready ? 'Not ready' : 'Ready up'}</button>`
        }${s.phase === 'play' ? '' : '<button data-a="people" data-back>Players</button>'}<button data-a="leave">Leave</button></div>
        ${
          s.hosting
            ? `<details ${s.code && !s.invite ? '' : 'open'}><summary>Invite by message</summary><p>One invite per person</p>${
                s.invite
                  ? `<textarea name="out" readonly rows="4">${esc(s.invite)}</textarea><div class="row"><button data-a="copy">Copy</button></div><textarea name="back" rows="3" placeholder="Paste what they send back"></textarea><div class="row"><button data-a="reply">Let them in</button></div>`
                  : '<div class="row"><button data-a="invite">New invite</button></div>'
              }</details>`
            : ''
        }`;
    }
    // only the pings changed? Then leave what people are typing and pointing at alone
    const calm = h.replace(/<i class="\w+" title="\w+">[^<]*<\/i>/g, '') + s.busy + s.error + s.notes;
    if (old && calm === this.calm) {
      old.querySelectorAll('.seats li > i').forEach((i, n) => {
        const p = s.seats[n];
        if (p && !p.host) (i.className = p.grade), (i.textContent = `${dot[p.grade]} ${p.ping} ms`);
      });
      return;
    }
    this.calm = calm;
    const top = old ? g.ui.el.scrollTop : 0,
      wide = old && [...old.querySelectorAll('details')].map((d) => d.open);
    const e = g.ui.sheet(
      `<div class="net">${h}<p class="busy" role="status">${esc(s.busy ? s.busy + '...' : '')}</p><p class="err" role="alert">${esc(s.error)}</p><ul class="notes">${s.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>${s.phase === 'play' ? '' : `<button class="txt" data-a="close">${s.screen === 'home' ? 'Back' : 'Hide'}</button>`}</div>`,
    );
    e.className = '';
    for (const i of e.querySelectorAll('input,textarea'))
      if (typed && i.name in typed && !i.readOnly) i.value = typed[i.name];
    if (wide) e.querySelectorAll('details').forEach((d, i) => (d.open ||= !!wide[i]));
    if (focus) e.querySelector(`[name="${focus}"]`)?.focus();
    e.scrollTop = top;
    const v = (n) => e.querySelector(`[name="${n}"]`)?.value || '';
    const on = (q, f) => e.querySelectorAll(q).forEach((b) => (b.onclick = () => f(b)));
    const who = e.querySelector('[name="who"]');
    if (who) who.onchange = () => act.name(who.value);
    for (const k of ['mode', 'size', 'place', 'ball']) on(`[data-${k}]`, (b) => act[k](b.dataset[k]));
    on('[data-kick]', (b) => act.kick(+b.dataset.kick));
    on('[data-a]', (b) => {
      const a = b.dataset.a;
      if (who && who.value !== s.name) act.name(who.value);
      if (a === 'people') act.desk(false);
      else if (a === 'join') act.join(v('code'));
      else if (a === 'paste') act.paste(v('in'));
      else if (a === 'reply') act.reply(v('back'));
      else if (a === 'copy') {
        const t = e.querySelector('[name="out"]');
        t.select();
        navigator.clipboard?.writeText(t.value).catch(() => document.execCommand('copy'));
        b.textContent = 'Copied';
      } else act[a]();
    });
  }
}
let one = null;
/** the lobby of this page */
export function lobby() {
  if (!one) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = new URL('./lobby.css', import.meta.url).href;
    document.head.append(l);
    one = new Lobby(() => window.game);
  }
  return one;
}
