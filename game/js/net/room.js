// Who is at the table: names, looks and balls, being ready, choosing a place, starting, and what happens when somebody's connection (or the
// host) disappears. No drawing in here, and no browser: lobby.js shows it, tests run it.
//
//   const room = new Room({ host: true, me: { name, look, ball, spec }, load, clock, rand, spare })
//   room.on((what, data) => {})      what: change, load, session, notice, end, host
//   room.link(link)                  a new connection. Host: a guest arrives. Guest: the way to the host
//   room.set({ ready, name, ball, spec, look })   room.start(place, mode)   room.kick(slot)   room.leave()
//   room.ask(gate)  room.answer(yes)   go through a door together, see `doors` below. room.door: what is being asked now. room.season: see goes()
//   room.made                        the people somebody made and played in this room (ids, see cast.js). The host remembers them, so whoever
//                                    comes back with an empty browser can be theirs again. o.made: from the last time
//   o.roam                           an adventure room: there is no game in it that everybody shares. Everybody plays their own adventure, in any town,
//                                    and the room only passes things on (net/party.js):
//     room.via(to, m)                a small object to one of them, or to everybody (ALL). It gets there. room.onvia(from, m)
//     room.fast(to, bytes)           may get lost: where somebody walks. room.onfast(from, bytes). room.hears(from, to): is it worth passing on?
//     room.bulk(to, bytes)           bytes that get there: a match between two of them. room.onbulk(from, bytes)
//   room.tick()                      a few times a second, also when the page is hidden
//   room.shared                      the one world everybody can walk into. o.mail() -> { code, key } of our letterbox, or null: the next in line
//                                    gets it, so that the code goes on working when the host leaves. room.kept: what we were given
//
// load(place) -> Promise of { sim, rules, digest, spawn(slot), safe, callable }: get the place ready. The session is made here.
// spare(slot, signal) -> a Link to another guest, kept for the day the host leaves. Leave it out and the game ends with the host.
import { MAXP } from '../sim/state.js';
/** how many people fit at a table. Six unless the host picks eight: with eight, going back costs slow computers too much */
export const SIZES = [6, MAXP];
/** everybody else in the room, for via() and fast() */
export const ALL = 255;
import { T, changes } from '../tuning.js';
import { PROTO } from './wire.js';
import { OnlineSession } from './rollback.js';
import * as clean from './clean.js';
import { known, made } from './cast.js';
const AWAY = 45000, // a seat is kept this long for somebody who dropped out
  ASKED = 30000, // a question at a door waits this long for everybody
  PASS = 0x52, // the first byte of what is only passed on
  KEEP = 12, // people made here that are remembered
  SILENT = 4000; // no word from the host for this long: they are gone
const one = (o) => ({
  name: clean.name(o?.name),
  look: clean.data(o?.look, 3000) || {},
  ball: clean.ball(o?.ball) || { name: 'Spare', kind: 'swirl', trait: 'true', col: ['#ff5da2', '#3ddbd9', '#ffe6f3'] },
  spec: clean.spec(o?.spec),
  pick: known(o?.pick), // the character they play. Two people may have the same one
});
/** whoever sits at a computer. people: the others there, who take turns with them in a match for letters */
const person = (o) => ({
  ...one(o),
  people: (Array.isArray(o?.people) ? o.people : [])
    .slice(0, clean.HERE - 1)
    .map(one)
    .map(({ look, ...q }) => q), // eslint-disable-line no-unused-vars
});
const keyOf = (name) => {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return (h >>> 1) + 1 || 1;
};
const place = (s) => (typeof s === 'string' && /^[a-z][\w-]{0,40}$/.test(s) ? s : 'valparaiso');
export class Room {
  constructor(o) {
    Object.assign(this, { o, hosting: !!o.host, ears: new Set(), links: new Map(), spares: new Map(), session: null });
    this.clock = o.clock || (() => performance.now());
    this.me = { ...person(o.me), ready: false };
    this.slot = o.host ? 0 : -1;
    this.boss = 0;
    this.phase = 'lobby';
    this.season = clean.text(o.season, 20) || '';
    this.goes(place(o.place));
    this.mode = clean.MODES.includes(o.mode) ? o.mode : 'free';
    this.roam = !!o.host && !!o.roam;
    this.game = 0;
    this.size = SIZES.includes(o.size) ? o.size : SIZES[0];
    this.seats = Array(MAXP).fill(null);
    if (o.host) this.seats[0] = { slot: 0, ...this.me, here: true, ping: 0, grade: 'good', token: null };
    this.lastPing = 0;
    this.made = this.cleanMade(o.made);
    if (o.host) this.remember(this.me.pick);
    this.token = o.token || null;
  }
  on(f) {
    this.ears.add(f);
    return () => this.ears.delete(f);
  }
  say(what, data) {
    for (const f of this.ears) f(what, data);
  }
  secret() {
    if (this.o.rand) return this.o.rand();
    return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  get people() {
    return this.seats.filter(Boolean);
  }
  get deputy() {
    return this.seats.find((s) => s && s.slot !== this.boss && s.here)?.slot ?? -1;
  }
  /** who plays at this seat right now: their name, character and ball. person: 0, or which of the others there */
  player(slot, person = this.session?.rules?.s.as[slot] || 0) {
    const s = this.seats[slot],
      q = person && s?.people?.[person - 1];
    return s && { ...s, ...(q || {}), person: q ? person : 0 };
  }
  // ---------- connections ----------
  link(l) {
    if (!this.hosting) {
      this.up = l;
      this.upAt = this.clock();
      l.onmessage = (m) => this.fromHost(m, l);
      l.onpacket = (a) => (this.roam ? this.passed(a) : this.session?.packet(this.boss, a));
      l.onclose = () => this.up === l && this.hostGone('closed');
      l.tell({ t: 'hello', v: PROTO, token: this.token, game: this.session ? this.game : 0, me: this.mine() });
      return;
    }
    const g = { l, slot: -1, at: this.clock(), n: 0 };
    l.onmessage = (m) => this.fromGuest(g, m);
    l.onpacket = (a) => {
      if (g.slot < 0 || this.links.get(g.slot) !== g) return;
      if (this.roam) this.pass(g.slot, a, 'send');
      else this.session?.packet(g.slot, a);
    };
    l.onclose = () => this.away(g);
    (this.new ||= new Set()).add(g);
  }
  // ---------- an adventure room only passes things on ----------
  via(to, m) {
    if (!this.roam || this.over) return;
    if (this.hosting) this.passVia(this.slot, to, m);
    else this.up?.tell({ t: 'via', to, m });
  }
  passVia(from, to, m) {
    for (const [slot, g] of this.links)
      if (slot !== from && (to === ALL || to === slot)) g.l.tell({ t: 'via', from, m });
    if (from !== this.slot && (to === ALL || to === this.slot)) this.onvia?.(from, m);
  }
  fast(to, a) {
    this.packed(to, a, 'send');
  }
  bulk(to, a) {
    this.packed(to, a, 'tell');
  }
  packed(to, a, how) {
    if (!this.roam || this.over) return;
    const q = new Uint8Array(a.length + 2);
    q[0] = PASS;
    q[1] = to;
    q.set(a, 2);
    if (this.hosting) this.pass(this.slot, q, how);
    else this.up?.[how](q);
  }
  /** host: to whom it is meant for, with who it is from instead */
  pass(from, a, how) {
    if (a.length < 3 || a[0] !== PASS) return;
    const to = a[1];
    a[1] = from;
    for (const [slot, g] of this.links)
      if (slot !== from && (to === slot || (to === ALL && this.hears?.(from, slot) !== false))) g.l[how](a);
    if (from !== this.slot && (to === ALL || to === this.slot)) this.passed(a, how);
  }
  passed(a, how = 'send') {
    if (a.length < 3 || a[0] !== PASS || !clean.isSlot(a[1])) return;
    (how === 'tell' ? this.onbulk : this.onfast)?.(a[1], a.subarray(2));
  }
  mine() {
    const { name, look, ball, spec, pick, ready, people } = this.me;
    return { name, look, ball, spec, pick, ready, people };
  }
  cleanMade(l) {
    return (Array.isArray(l) ? l : [])
      .slice(0, KEEP)
      .map((id) => made(id)?.id)
      .filter(Boolean);
  }
  /** host: somebody plays a person of their own. With the same name it is the same person, changed */
  remember(id) {
    const p = made(id);
    if (!p || this.made.includes(p.id)) return;
    this.made = [p.id, ...this.made.filter((q) => made(q)?.name !== p.name)].slice(0, KEEP);
    for (const g of this.links.values()) g.l.tell({ t: 'made', made: this.made });
    this.say('made');
  }
  /** host: somebody changed something about themselves. In a match for letters a new character waits for the next game */
  change(s, me) {
    const was = s.pick,
      sat = s.people;
    Object.assign(s, me, { want: '', wantPeople: null });
    this.remember(s.pick);
    // the rules count them: nobody comes or goes in the middle of a match
    if (sat && this.locked) Object.assign(s, { people: sat, wantPeople: me.people });
    if (s.pick === was || !this.session || !s.inside) return;
    if (this.mode === 'horse') Object.assign(s, { pick: was, want: s.pick });
    else this.session.issue({ type: 'pick', slot: s.slot, pick: s.pick });
  }
  /** a match for letters is on, also for the moments when we have lost the way to it */
  get locked() {
    return this.phase === 'play' && this.mode === 'horse' && this.session?.rules?.s.turn >= 0;
  }
  /** change something about yourself */
  set(o) {
    const ready = o.ready ?? this.me.ready,
      had = JSON.stringify(this.me.spec);
    Object.assign(this.me, person({ ...this.me, ...o }), { ready });
    if (this.hosting) {
      this.change(this.seats[this.slot], this.me);
      if (o.spec && had !== JSON.stringify(this.me.spec)) this.session?.ask({ type: 'give', spec: this.me.spec });
      this.tellAll();
    } else {
      this.up?.tell({ t: 'me', me: this.mine() });
      if (o.spec && had !== JSON.stringify(this.me.spec)) this.session?.ask({ type: 'give', spec: this.me.spec });
    }
  }
  // ---------- host ----------
  fromGuest(g, m) {
    const now = this.clock();
    // more than a person could mean to send
    if (now - g.at > 1000) (g.at = now), (g.n = 0);
    if (++g.n > (this.roam ? 400 : 80)) return g.l.close('too much');
    if (m instanceof Uint8Array)
      return void (this.roam && this.links.get(g.slot) === g && this.pass(g.slot, m, 'tell'));
    if (g.slot < 0) {
      if (m.t === 'hello') this.welcome(g, m);
      return;
    }
    const s = this.seats[g.slot];
    if (!s || this.links.get(g.slot) !== g) return;
    s.heard = now;
    if (this.session?.message(g.slot, m)) return;
    if (m.t === 'via') {
      if (this.roam && m.m && typeof m.m === 'object') this.passVia(g.slot, m.to, m.m);
    } else if (m.t === 'me') {
      this.change(s, { ...person(m.me), ready: m.me?.ready === true });
      this.tellAll();
    } else if (m.t === 'knock' && m.game === this.game) this.askFor(g.slot, clean.text(m.gate, 20));
    else if (m.t === 'open' && m.game === this.game) this.answerOf(g.slot, m.n, m.yes === true);
    else if (m.t === 'loaded' && m.game === this.game) {
      s.digest = clean.text(m.digest, 40);
      s.loaded = true;
      this.seatIn(s);
    } else if (m.t === 'q') {
      const r = now - m.a;
      if (r >= 0 && r < 5000) s.ping = Math.round(s.ping ? s.ping * 0.7 + r * 0.3 : r);
    } else if (m.t === 'sig' && clean.isSlot(m.to) && m.to !== g.slot && JSON.stringify(m.m ?? 0).length < 9000)
      this.links.get(m.to)?.l.tell({ t: 'sig', from: g.slot, m: m.m, n: m.n | 0 });
    else if (m.t === 'bye') {
      this.remove(g.slot, 'left');
    }
  }
  welcome(g, m) {
    const no = (why) => (g.l.tell({ t: 'no', why }), setTimeout(() => g.l.close('no'), 300));
    if (m.v !== PROTO) return no('You two have different versions of the game. Reload both pages.');
    let s = typeof m.token === 'string' && m.token.length > 8 ? this.seats.find((q) => q?.token === m.token) : null;
    const back = !!s;
    if (!s) {
      const slot = this.seats.findIndex((q, i) => !q && !(this.cool?.[i] > this.clock()));
      if (slot < 0 || this.people.length >= this.size) return no('This table is full.');
      s = this.seats[slot] = { slot, token: this.secret(), ping: 0, grade: 'good' };
    }
    const old = this.links.get(s.slot);
    this.change(s, { ...person(m.me), ready: m.me?.ready === true, here: true, heard: this.clock(), loaded: false });
    g.slot = s.slot;
    this.new?.delete(g);
    this.links.set(s.slot, g);
    s.seat = g.l.seat | 0; // their number at the server: how other guests reach them through it
    if (old && old !== g) old.l.close('moved');
    g.l.tell({ t: 'welcome', slot: s.slot, token: s.token, boss: this.slot });
    if (this.made.length) g.l.tell({ t: 'made', made: this.made });
    this.tellAll();
    this.say('notice', { what: back ? 'back' : 'joined', slot: s.slot });
    if (this.phase !== 'play') return;
    if (back && m.game === this.game && this.session?.alive(s.slot, this.session.cur)) {
      s.loaded = s.inside = true;
      this.session.addPeer(s.slot, null);
    } else g.l.tell(this.beginMsg());
    if (back) this.session?.issue({ type: 'away', slot: s.slot, away: false });
  }
  beginMsg() {
    return {
      t: 'begin',
      game: this.game,
      place: this.place,
      season: this.season,
      gate: this.gate || '',
      mode: this.mode,
      roam: this.roam,
    };
  }
  /** host: this is where the room is now. season: which version of a town with two they were in last. It stays with the room, also in a place without
   *  one, so that the way back from the mall leads to the garden they came from (places.js, gates.js). Every guest knows it: one may be host tomorrow */
  goes(id) {
    this.place = id;
    this.season = this.o.seasonOf?.(id) || this.season;
  }
  /** what everybody may know about everybody */
  roster() {
    return this.seats.map((s) => {
      if (!s) return null;
      const { slot, name, look, ball, pick, ready, here, ping, grade, seat = 0 } = s,
        far = !!this.links.get(s.slot)?.l.far,
        people = (s.people || []).map((q) => ({ name: q.name, ball: q.ball, pick: q.pick }));
      return { slot, name, look, ball, pick, ready, here, ping, grade, people, seat, far };
    });
  }
  tellAll() {
    this.dirty = false;
    const m = {
      t: 'room',
      seats: this.roster(),
      place: this.place,
      season: this.season,
      gate: this.gate || '',
      door: this.asked(),
      mode: this.mode,
      size: this.size,
      phase: this.phase,
      roam: this.roam,
      boss: this.slot,
    };
    for (const g of this.links.values()) g.l.tell(m);
    this.handOn();
    this.say('change');
  }
  /** host: the next in line gets the key to our letterbox. Only they, and only when it is another one or somebody else */
  handOn() {
    const d = this.deputy,
      g = this.links.get(d),
      mail = this.o.mail?.() || null,
      now = g && mail ? `${d} ${mail.code} ${mail.key}` : '';
    if (this.handed?.now === now && this.handed.g === g) return;
    this.handed = { now, g };
    if (now) g.l.tell({ t: 'mail', code: mail.code, key: mail.key });
  }
  away(g) {
    this.new?.delete(g);
    if (this.over) return;
    const s = this.seats[g.slot];
    if (!s || this.links.get(g.slot) !== g) return;
    this.links.delete(g.slot);
    if (!s.here) return;
    s.here = false;
    s.goneAt = this.clock();
    if (this.phase === 'lobby') return this.remove(g.slot, 'left');
    this.session?.peers.delete(g.slot);
    this.session?.issue({ type: 'away', slot: g.slot, away: true });
    this.say('notice', { what: 'away', slot: g.slot, name: s.name });
    this.tellAll();
    this.askAgain();
  }
  remove(slot, what = 'left') {
    const s = this.seats[slot],
      g = this.links.get(slot);
    if (!s || slot === this.slot) return;
    this.links.delete(slot);
    this.seats[slot] = null;
    (this.cool ||= {})[slot] = this.phase === 'play' ? this.clock() + 3000 : 0; // let the old ticks run out before the seat is used again
    this.session?.dropPeer(slot);
    g?.l.close(what);
    this.say('notice', { what, slot, name: s.name });
    this.tellAll();
    this.askAgain();
  }
  kick(slot) {
    if (!this.hosting) return;
    this.links.get(slot)?.l.tell({ t: 'no', why: 'The host closed your seat.' });
    this.remove(slot, 'removed');
  }
  choose(o) {
    if (!this.hosting) return;
    if (SIZES.includes(o.size)) this.size = o.size; // who sits already may stay. Also while playing
    if (this.phase !== 'lobby') return this.tellAll();
    if (o.place) this.goes(place(o.place)), (this.gate = '');
    if (clean.MODES.includes(o.mode)) this.mode = o.mode;
    this.tellAll();
  }
  /** host: everybody goes to this place. Nobody waits for the slowest computer: people walk in when theirs is ready */
  async start() {
    if (!this.hosting || this.phase === 'play') return;
    this.phase = 'play';
    this.game = (this.game + 1) | 0;
    for (const s of this.people) s.loaded = s.inside = false;
    this.tellAll();
    for (const g of this.links.values()) g.l.tell(this.beginMsg());
    if (this.roam) return this.say('roam');
    const n = this.game,
      w = await this.loadPlace();
    if (!w || n !== this.game) return;
    this.world = w;
    this.makeSession(w, true);
    const me = this.seats[this.slot];
    me.inside = true;
    this.session.addPeer(this.slot, { ...w.spawn(this.slot), spec: me.spec, pick: me.pick, key: keyOf(me.name) });
    this.openAt = this.clock();
    this.say('session', this.session);
    for (const s of this.people) if (s.loaded) this.seatIn(s);
  }
  async loadPlace() {
    this.say('load', { place: this.place, mode: this.mode });
    try {
      return await this.o.load(this.place);
    } catch (e) {
      this.finish('The place did not load: ' + e.message);
      return null;
    }
  }
  seatIn(s) {
    if (!this.session || s.inside || !s.here) return;
    if (s.digest !== this.world.digest) {
      this.links.get(s.slot)?.l.tell({
        t: 'no',
        why: 'This device has another version of the place, or works numbers out differently. Reload the page on both.',
      });
      return this.remove(s.slot, 'different');
    }
    s.inside = true;
    this.askAgain();
    this.session.addPeer(s.slot, { ...this.world.spawn(s.slot), spec: s.spec, pick: s.pick, key: keyOf(s.name) });
    this.say('notice', { what: 'inside', slot: s.slot });
  }
  // ---------- doors: everybody or nobody ----------
  // Somebody stands at a door (gates.js) and asks. The host keeps the list of who said yes. One no, or half a minute, and it is off.
  // When everybody who is inside has said yes, the whole room begins again in the other place, by the door that was asked for.
  /** the people who have to agree: whoever is here and playing. Somebody who is still loading is asked when they arrive */
  get voters() {
    return this.people.filter((s) => s.here && s.inside).map((s) => s.slot);
  }
  ask(gate) {
    if (this.hosting) this.askFor(this.slot, gate);
    else this.up?.tell({ t: 'knock', game: this.game, gate });
  }
  answer(yes) {
    if (!this.door) return;
    if (this.hosting) this.answerOf(this.slot, this.door.n, yes);
    else this.up?.tell({ t: 'open', game: this.game, n: this.door.n, yes });
  }
  askFor(slot, gate) {
    if (this.door || this.phase !== 'play' || !this.session || this.mode !== 'free' || !this.voters.includes(slot))
      return;
    if (!this.o.behind?.(this.place, gate, this.season)) return;
    this.door = {
      n: (this.doors = ((this.doors || 0) + 1) & 65535),
      from: gate,
      by: slot,
      yes: [slot],
      until: this.clock() + ASKED,
    };
    this.askAgain();
  }
  answerOf(slot, n, yes) {
    const d = this.door;
    if (!d || n !== d.n || !this.voters.includes(slot)) return;
    if (!yes) return this.shut('no', slot);
    if (!d.yes.includes(slot)) d.yes.push(slot);
    this.askAgain();
  }
  /** somebody answered, came or went: is that everybody now? */
  askAgain() {
    const d = this.hosting && this.door;
    if (!d) return;
    const l = this.voters;
    if (!l.includes(d.by)) return this.shut('gone');
    d.yes = d.yes.filter((s) => l.includes(s));
    if (d.yes.length < l.length) return this.tellAll();
    const g = this.o.behind(this.place, d.from, this.season);
    this.door = null;
    if (!g) return this.tellAll();
    this.goes(place(g.to));
    this.gate = g.gate;
    this.closeSession();
    this.phase = 'lobby'; // for start(), which begins again with everybody
    return this.start();
  }
  /** it is off. why: no, late, gone */
  shut(why, slot = this.door?.by) {
    this.door = null;
    for (const g of this.links.values()) g.l.tell({ t: 'shut', why, slot });
    this.say('notice', { what: 'shut-' + why, slot });
    this.tellAll();
  }
  /** the question as everybody may see it */
  asked() {
    const d = this.door;
    if (d) d.of = this.voters.length;
    return d && { n: d.n, from: d.from, by: d.by, yes: d.yes, of: this.voters.length };
  }
  /** a guest: the question as the host tells it, checked */
  heardDoor(d) {
    if (!d || typeof d !== 'object' || !clean.isSlot(d.by) || !Array.isArray(d.yes)) return null;
    return {
      n: d.n | 0,
      from: clean.text(d.from, 20) || '',
      by: d.by,
      yes: d.yes.filter(clean.isSlot).slice(0, MAXP),
      of: Math.max(1, Math.min(MAXP, d.of | 0)),
    };
  }
  /** how many could take turns in a match for letters now, everybody at a shared computer counted */
  get players() {
    return this.people.reduce((n, s) => n + (s.inside ? 1 + (s.wantPeople || s.people || []).length : 0), 0);
  }
  /** host: play this game, now, with everybody who is here. Also for another round */
  deal(mode = this.mode) {
    if (!this.hosting || !this.session) return;
    this.mode = clean.MODES.includes(mode) ? mode : this.mode;
    const l = this.people.filter((s) => s.inside);
    // alone, a match for letters would be won before it began. It begins as soon as there is somebody to play with: see tick()
    if (this.mode === 'horse' && this.players < 2) {
      if (this.waits !== this.game) this.say('notice', { what: 'waiting', slot: this.slot });
      this.waits = this.game;
      this.wereIn = this.players;
      this.dealt = -1;
      return this.tellAll();
    }
    this.waits = -1;
    const k = l.findIndex((s) => s.slot === this.lead);
    const who = [...l.slice(k + 1), ...l.slice(0, k + 1)]; // somebody else begins each time
    this.lead = who[0]?.slot;
    for (const s of who) {
      if (s.want) Object.assign(s, { pick: s.want, want: '' });
      if (s.wantPeople) Object.assign(s, { people: s.wantPeople, wantPeople: null });
    }
    // first everybody who sits in front, then the second one of each computer, and so on
    const rows = this.mode === 'horse' ? clean.HERE : 1,
      turns = Array.from({ length: rows }, (_, i) => who.map((s) => ({ s, i, q: i ? s.people?.[i - 1] : s })))
        .flat()
        .filter((t) => t.q)
        .slice(0, clean.MOST);
    this.session.issue({
      type: 'start',
      mode: this.mode,
      who: turns.map((t) => t.s.slot),
      persons: turns.map((t) => t.i),
      specs: turns.map((t) => t.q.spec),
      picks: turns.map((t) => t.q.pick),
    });
    this.dealt = this.game;
    this.tellAll();
  }
  /** host: back to the lobby, everybody */
  stop() {
    if (!this.hosting) return;
    this.phase = 'lobby';
    for (const s of this.people) s.ready = s.inside = s.loaded = false;
    this.door = null;
    this.me.ready = false;
    for (const g of this.links.values()) g.l.tell({ t: 'stop' });
    this.closeSession();
    for (const s of this.people) if (!s.here) this.seats[s.slot] = null;
    this.tellAll();
  }
  // ---------- both ----------
  makeSession(w, host) {
    this.closeSession();
    this.session = new OnlineSession(w.sim, {
      slot: this.slot,
      host,
      boss: this.boss,
      clock: this.clock,
      rules: w.rules,
      safe: w.safe,
      send: (to, a) => this.way(to)?.send(a),
      tell: (to, m) => this.way(to)?.tell(m),
    });
    if (w.callable) this.session.callable = w.callable;
    return this.session;
  }
  way(slot) {
    return this.hosting ? this.links.get(slot)?.l : slot === this.boss ? this.up : null;
  }
  closeSession() {
    this.session?.close();
    this.session = null;
  }
  leave() {
    if (this.over) return;
    for (const g of this.links.values()) g.l.tell({ t: 'bye' });
    this.up?.tell({ t: 'bye' });
    this.finish('');
  }
  finish(why) {
    if (this.over) return;
    this.over = true;
    const all = [this.up, ...[...this.links.values()].map((g) => g.l), ...this.spares.values()];
    setTimeout(() => all.forEach((l) => l?.close()), 250);
    this.closeSession();
    this.say('end', { why });
  }
  // ---------- guest ----------
  fromHost(m, l) {
    if (l !== this.up || this.over) return;
    this.upAt = this.clock();
    if (this.session?.message(this.boss, m)) return;
    if (m instanceof Uint8Array) return void (this.roam && this.passed(m, 'tell'));
    if (m.t === 'via') return void (this.roam && clean.isSlot(m.from) && m.m && typeof m.m === 'object' && this.onvia?.(m.from, m.m)); // prettier-ignore
    if (m.t === 'welcome' && clean.isSlot(m.slot)) {
      this.slot = m.slot;
      this.boss = clean.isSlot(m.boss) ? m.boss : 0;
      this.token = clean.text(m.token, 64);
      this.lost = 0;
      if (this.session) this.session.connect(this.boss); // we dropped out and came back
      // a new host knows of us only what everybody knows: not the numbers of our balls
      if (m.moved === true) l.tell({ t: 'me', me: this.mine() });
      this.dropSpare(); // whatever cut us off has probably cut that wire as well: make a new one
      this.say('welcome', { slot: this.slot });
    } else if (m.t === 'room') this.gotRoom(m);
    else if (m.t === 'made') {
      this.made = this.cleanMade(m.made);
      this.say('made');
    } else if (m.t === 'mail') this.kept = { code: clean.text(m.code, 5), key: clean.text(m.key, 64) || '' };
    else if (m.t === 'begin') this.begin(m);
    else if (m.t === 'stop') {
      this.phase = 'lobby';
      this.me.ready = false;
      this.closeSession();
      this.say('change');
    } else if (m.t === 'shut') {
      this.door = null;
      if (['no', 'late', 'gone'].includes(m.why))
        this.say('notice', { what: 'shut-' + m.why, slot: clean.isSlot(m.slot) ? m.slot : this.boss });
    } else if (m.t === 'p') this.up.tell({ t: 'q', a: +m.a || 0 });
    else if (m.t === 'sig' && clean.isSlot(m.from)) this.signal(m.from, m.m, m.n | 0);
    else if (m.t === 'no') this.finish(clean.text(m.why, 160) || 'The host said no.');
    else if (m.t === 'bye') this.hostGone('bye');
  }
  gotRoom(m) {
    if (!Array.isArray(m.seats) || m.seats.length !== MAXP) return;
    this.seats = m.seats.map((s, i) =>
      s && typeof s === 'object'
        ? {
            slot: i,
            ...person(s),
            ready: s.ready === true,
            here: s.here !== false,
            ping: Math.max(0, Math.min(9999, s.ping | 0)),
            grade: ['good', 'fair', 'bad', 'gone'].includes(s.grade) ? s.grade : 'good',
            seat: Number.isInteger(s.seat) && s.seat > 0 && s.seat < 65536 ? s.seat : 0,
            far: s.far === true,
          }
        : null,
    );
    this.place = place(m.place);
    this.season = clean.text(m.season, 20) || '';
    this.gate = clean.text(m.gate, 20) || '';
    this.door = this.heardDoor(m.door);
    this.mode = clean.MODES.includes(m.mode) ? m.mode : 'free';
    this.size = SIZES.includes(m.size) ? m.size : MAXP;
    this.roam = m.roam === true;
    this.phase = m.phase === 'play' ? 'play' : 'lobby';
    this.say('change');
    this.keepSpare();
  }
  async begin(m) {
    if (!Number.isInteger(m.game)) return;
    this.game = m.game;
    this.place = place(m.place);
    this.season = clean.text(m.season, 20) || '';
    this.gate = clean.text(m.gate, 20) || '';
    this.door = null;
    this.phase = 'play';
    this.closeSession();
    this.roam = m.roam === true;
    if (this.roam) return this.say('roam');
    const w = await this.loadPlace();
    if (!w || this.over || this.game !== m.game) return;
    this.world = w;
    const s = this.makeSession(w, false);
    s.connect(this.boss);
    s.onReady = () => this.say('session', s);
    this.up?.tell({ t: 'loaded', game: this.game, digest: w.digest });
  }
  // ---------- the day the host leaves ----------
  /** guests who are not next in line keep a connection to the one who is */
  keepSpare() {
    if (!this.o.spare || this.hosting || this.slot < 0) return;
    const d = this.deputy;
    if (d === this.slot || d < 0) return;
    if (this.spareTo === d) return;
    this.dropSpare();
    this.spareTo = d;
    this.makeSpare(d, true, (this.spareN = ((this.spareN || 0) + 1) & 65535));
  }
  dropSpare() {
    const l = this.spares.get(this.spareTo);
    this.spares.delete(this.spareTo);
    this.spareTo = undefined;
    l?.close();
  }
  /** n: which attempt this is, so that words about an old wire never reach a new one */
  makeSpare(slot, first, n) {
    const l = this.o.spare(slot, (m) => this.up?.tell({ t: 'sig', to: slot, m, n }), first);
    l.n = n;
    this.spares.set(slot, l);
    l.onmessage = (m) => this.fromSpare(slot, l, m);
    l.onclose = () => {
      if (this.spares.get(slot) === l) this.spares.delete(slot);
      else return;
      if (this.spareTo === slot) this.spareTo = undefined;
    };
    return l;
  }
  signal(from, m, n) {
    if (!this.o.spare) return;
    let l = this.spares.get(from);
    if (l?.n !== n) {
      if (this.deputy !== this.slot) return; // an answer to a question we no longer ask
      this.spares.delete(from);
      l?.close();
      l = this.makeSpare(from, false, n);
    }
    Promise.resolve(l?.hear?.(m)).catch((e) => console.warn('net:', e.message));
  }
  hostGone(why) {
    if (this.over || this.hosting || this.gone) return;
    this.gone = { why, at: this.clock() };
    this.session && (this.session.paused = true);
    this.say('notice', { what: 'hostgone', name: this.seats[this.boss]?.name });
    if (this.slot >= 0 && this.slot === this.deputy) {
      this.gone.know = new Map();
      this.gone.asked = [...this.spares.keys()];
      for (const l of this.spares.values()) l.tell({ t: 'up', boss: this.boss, game: this.game, bye: why === 'bye' });
    }
  }
  fromSpare(slot, l, m) {
    if (m instanceof Uint8Array || this.over) return;
    if (m.t === 'up' && slot === this.deputy) {
      // the next in line says the host is gone. Is that so for us as well? A goodbye is one for everybody, ours may still be on its way
      if (!this.gone && m.bye !== true && this.clock() - this.upAt < 1500 && this.up?.open)
        return l.tell({ t: 'still' });
      if (!this.gone) this.hostGone('told');
      l.tell({ t: 'know', k: this.session?.ready ? this.session.knowledge() : null });
      this.spares.delete(slot);
      this.spareTo = undefined;
      this.up?.close();
      this.up = l;
      this.upAt = this.clock() + 3000;
      this.boss = slot;
      this.gone = null;
      this.session?.follow(slot);
      l.onmessage = (q) => this.fromHost(q, l);
      l.onpacket = (a) => (this.roam ? this.passed(a) : this.session?.packet(this.boss, a));
      l.onclose = () => this.up === l && this.hostGone('closed');
    } else if (m.t === 'still' && this.gone?.know) this.gone.still = true;
    else if (m.t === 'know' && this.gone?.know) this.gone.know.set(slot, m.k);
  }
  /** we are next: take over with whoever answered */
  takeOver() {
    const G = this.gone,
      was = this.boss,
      name = this.seats[was]?.name;
    this.gone = null;
    this.hosting = true;
    this.boss = this.slot;
    this.up?.close();
    this.up = null;
    this.seats[was] = null;
    (this.cool ||= {})[was] = this.clock() + 3000;
    for (const s of this.people)
      if (s.slot !== this.slot && !G.know.has(s.slot))
        (this.seats[s.slot] = null), (this.cool[s.slot] = this.clock() + 3000);
    for (const s of G.know.keys()) {
      const l = this.spares.get(s),
        g = { l, slot: s, at: this.clock(), n: 0 };
      this.links.set(s, g);
      l.onmessage = (m) => this.fromGuest(g, m);
      l.onpacket = (a) => (this.roam ? this.pass(s, a, 'send') : this.session?.packet(s, a));
      l.onclose = () => this.away(g);
      Object.assign(this.seats[s], {
        token: this.secret(),
        here: true,
        heard: this.clock(),
        inside: true,
        loaded: true,
      });
    }
    this.door = null;
    this.spares.clear();
    Object.assign(this.seats[this.slot], { token: null, here: true, inside: true, ping: 0 });
    this.change(this.seats[this.slot], this.mine());
    if (this.session?.ready) {
      for (const k of G.know.values()) this.session.merge(k);
      this.session.promote([...G.know.keys()]);
      this.session.paused = false;
    } else if (this.phase === 'play' && !this.roam) return this.finish('The host left before the game had started.');
    this.dealt = this.mode === 'horse' && this.session?.rules?.s.mode !== 'horse' ? -1 : this.game; // they may still have been waiting
    for (const [s, g] of this.links)
      g.l.tell({ t: 'welcome', slot: s, token: this.seats[s].token, boss: this.slot, moved: true });
    this.session?.settle();
    this.tellAll();
    this.say('notice', { what: 'newhost', slot: this.slot, name });
    this.say('host');
  }
  /** our own page stood still for so many ms. What the others said meanwhile has not been read yet: that is not their silence */
  excuse(now, ms) {
    const later = (o, k) => o && o[k] !== undefined && (o[k] = Math.max(o[k], Math.min(now, o[k] + ms)));
    later(this, 'upAt');
    later(this.gone, 'at');
    for (const s of this.people) later(s, 'heard'), later(s, 'goneAt');
    for (const p of this.session?.peers.values() || []) later(p, 'heard');
  }
  // ---------- now and then ----------
  tick() {
    const now = this.clock(),
      froze = now - (this.ticked ?? now);
    this.ticked = now;
    if (this.over) return;
    if (froze > 1000) this.excuse(now, froze);
    if (this.hosting) {
      if (this.door && now > this.door.until) this.shut('late');
      for (const g of this.new || []) if (now - g.at > 15000 && g.slot < 0) this.new.delete(g), g.l.close('silent');
      if (now - this.lastPing > 1500) {
        this.lastPing = now;
        for (const [slot, g] of this.links) {
          const s = this.seats[slot];
          if (s) {
            const q = this.session?.quality(slot);
            if (s.inside && q && q.ping) (s.ping = q.ping), (s.grade = q.grade);
            else s.grade = now - s.heard > 5000 ? 'gone' : s.ping > 180 ? 'bad' : s.ping > 100 ? 'fair' : 'good';
          }
          g.l.tell({ t: 'p', a: Math.round(now) });
          if (s && now - s.heard > 12000) g.l.close('silent'), this.away(g);
        }
        for (const s of this.people) if (!s.here && now - s.goneAt > AWAY) this.remove(s.slot);
        if (this.links.size) this.tellAll();
      }
      // the first game begins when everybody who was here has arrived, or most have waited long enough
      if (this.phase === 'play' && this.session && this.dealt !== this.game) {
        const l = this.people.filter((s) => s.here);
        // still waiting for a second person: look again when there is somebody new
        if (
          (l.every((s) => s.inside) || now - this.openAt > 25000) &&
          (this.waits !== this.game || this.players !== this.wereIn)
        )
          this.deal();
      }
      return;
    }
    // a guest: is the host still there?
    if (!this.gone && this.up && this.slot >= 0 && now - this.upAt > SILENT) {
      const p = this.session?.peers.get(this.boss);
      if (!p || now - p.heard > SILENT) this.hostGone('silent');
    }
    const G = this.gone;
    if (!G) return;
    if (G.know) {
      const all = G.asked.every((s) => G.know.has(s) || !this.spares.has(s));
      if (G.still) {
        // the others can still reach the host. It is us who fell out
        for (const s of G.know.keys()) this.spares.get(s)?.close();
        G.know = null;
      } else if (all || now - G.at > 1500) {
        // if nobody answered, it is more likely our own connection. Then try to get back first
        if (G.know.size || G.why === 'bye' || !this.o.again || now - G.at > 15000) return this.takeOver();
        G.alone = true;
      }
    }
    // a phone that just woke has no network yet: keep trying for a while
    if (
      !G.tried &&
      this.o.again &&
      now >= (G.next || 0) &&
      G.why !== 'bye' &&
      (!this.o.spare || now - G.at > 2500 || G.still || G.alone)
    ) {
      // prettier-ignore
      G.tried = true;
      this.o.again().then(
        (l) => {
          if (this.over || this.hosting) return l?.close();
          if (!l) return G.alone || this.finish('The connection to the host was lost.');
          if (this.gone !== G) return l.close();
          this.gone = null;
          this.session && (this.session.paused = false);
          this.link(l);
        },
        () => {
          if (this.clock() - G.at < 25000) (G.tried = false), (G.next = this.clock() + 2000);
          else if (!G.alone) this.finish('The connection to the host was lost.');
        },
      );
    }
    if (now - G.at > (G.tried || G.next ? 30000 : 7000))
      this.finish(G.why === 'bye' ? 'The host ended the game.' : 'The connection to the host was lost.');
  }
  /** numbers the host has changed from normal, for the lobby to show */
  get rules() {
    void T;
    return changes(true);
  }
}
