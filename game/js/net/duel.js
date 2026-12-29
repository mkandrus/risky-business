// A match between friends who are in the same town of an adventure room. Somebody asks, the others say yes or no, and whoever said yes plays. The
// match is an ordinary Room of its own (room.js) with the ordinary shared simulation. Its connections are threads through the adventure room, so
// nobody has to be found or connected again, and the adventure goes on around it. No drawing in here: tests run it.
//
//   const d = new Duels({ room, me, free, place, load, clock, on })
//     me() -> who we are, as for Room     free() -> could we play now?   place() -> the town we are in     load(place) as in room.js
//     on(what, data)     asked { from, mode } · answer { from, yes, why } · off { why } · begin { room } · session { session } · end { why }
//   d.ask(slots, mode)   do they want to play?        d.answer(yes)     to whoever has asked us      d.stop()     never mind, or: out of the match
//   d.hear(from, m)      true: it was about this      d.fast(from, a)   d.bulk(from, a)
//   d.asking { who, yes, left }    d.asked { from, mode, left }    d.match: the Room, while there is one
import { Room } from './room.js';
import { MODES, text, isSlot } from './clean.js';
import { MAXP } from '../sim/state.js';
export const ASK = 20000, // ms a question waits
  COME = 6000; // and how long the others get to arrive once it begins
/** the first byte of a fast packet of an adventure room */
export const WALK = 1,
  MATCH = 2;
/** a connection to one friend, for one match. Looks like every other Link (transport.js) */
class Thread {
  constructor(room, to, id) {
    Object.assign(this, { room, to, id, open: true, onpacket() {}, onmessage() {}, onclose() {} });
  }
  head(first, a) {
    const q = new Uint8Array(a.length + first.length + 2);
    q.set(first);
    q[first.length] = this.id >> 8;
    q[first.length + 1] = this.id & 255;
    q.set(a, first.length + 2);
    return q;
  }
  send(a) {
    if (this.open) this.room.fast(this.to, this.head([MATCH], a));
  }
  tell(m) {
    if (!this.open) return;
    if (m instanceof Uint8Array) this.room.bulk(this.to, this.head([], m));
    else this.room.via(this.to, { k: 'say', id: this.id, m });
  }
  close(why = 'left') {
    if (!this.open) return;
    this.open = false;
    this.room.via(this.to, { k: 'shut', id: this.id });
    this.onclose(why);
  }
  /** the other side is gone */
  cut(why = 'closed') {
    if (!this.open) return;
    this.open = false;
    this.onclose(why);
  }
}
export class Duels {
  constructor(o) {
    Object.assign(this, { o, room: o.room, asking: null, asked: null, match: null, threads: new Map() });
    this.clock = o.clock || (() => performance.now());
  }
  get busy() {
    return !!(this.match || this.asking || this.asked);
  }
  ask(slots, mode = 'horse') {
    const who = [...new Set(slots)].filter((s) => isSlot(s) && s !== this.room.slot && this.room.seats[s]?.here);
    if (this.busy || !who.length || !MODES.includes(mode) || !this.o.free()) return false;
    const id = 1 + Math.floor(Math.random() * 65534);
    this.asking = { id, mode, who, yes: [], no: [], until: this.clock() + ASK, place: this.o.place() };
    for (const s of who) this.room.via(s, { k: 'dare', id, mode, place: this.asking.place });
    return true;
  }
  answer(yes) {
    const q = this.asked;
    if (!q || q.said) return;
    if (yes && !this.o.free()) yes = false;
    this.room.via(q.from, { k: yes ? 'yes' : 'no', id: q.id });
    if (!yes) return void (this.asked = null);
    q.said = true;
    q.until = this.clock() + ASK + COME;
  }
  stop() {
    if (this.match) return this.end('');
    if (this.asking) for (const s of this.asking.who) this.room.via(s, { k: 'off', id: this.asking.id });
    this.asking = null;
    if (this.asked) this.answer(false), (this.asked = null);
  }
  hear(from, m) {
    const { asking: A, asked: Q } = this,
      id = Number.isInteger(m.id) ? m.id : 0;
    if (m.k === 'dare') {
      if (!id || !MODES.includes(m.mode)) return true;
      const why = m.place !== this.o.place() ? 'far' : this.busy || !this.o.free() ? 'busy' : '';
      if (why) return this.room.via(from, { k: 'no', id, why }), true;
      this.asked = { id, from, mode: m.mode, until: this.clock() + ASK };
      this.o.on('asked', { from, mode: m.mode });
    } else if (m.k === 'yes' || m.k === 'no') {
      if (!A || A.id !== id || !A.who.includes(from) || A.yes.includes(from) || A.no.includes(from)) return true;
      A[m.k].push(from);
      this.o.on('answer', { from, yes: m.k === 'yes', why: text(m.why, 8) || '' });
      this.settle();
    } else if (m.k === 'off') {
      if (Q?.id === id && Q.from === from) (this.asked = null), this.o.on('off', { from });
    } else if (m.k === 'go') {
      // whoever asked has opened the match. We said yes a moment ago
      if (Q?.id !== id || Q.from !== from || !Q.said || this.match) return true;
      this.asked = null;
      if (!this.o.free()) return this.room.via(from, { k: 'shut', id }), true;
      this.open({ host: false }).link(this.thread(from, id));
    } else if (m.k === 'say') this.thread_(from, id)?.onmessage(m.m && typeof m.m === 'object' ? m.m : {});
    else if (m.k === 'shut') this.thread_(from, id)?.cut();
    else return false;
    return true;
  }
  fast(from, a) {
    if (a.length > 3) this.thread_(from, (a[1] << 8) | a[2])?.onpacket(a.subarray(3));
  }
  bulk(from, a) {
    if (a.length > 2) this.thread_(from, (a[0] << 8) | a[1])?.onmessage(a.slice(2));
  }
  thread(to, id) {
    const t = new Thread(this.room, to, id);
    this.threads.set(to, t);
    return t;
  }
  thread_(from, id) {
    const t = this.threads.get(from);
    return t?.id === id ? t : null;
  }
  /** has everybody answered? */
  settle() {
    const A = this.asking;
    if (!A) return;
    const late = this.clock() > A.until,
      open = A.who.filter((s) => !A.yes.includes(s) && !A.no.includes(s) && this.room.seats[s]?.here);
    if (open.length && !late) return;
    const come = A.yes.filter((s) => this.room.seats[s]?.here);
    this.asking = null;
    if (late) for (const s of open) this.room.via(s, { k: 'off', id: A.id });
    if (!come.length || !this.o.free() || this.o.place() !== A.place) {
      for (const s of come) this.room.via(s, { k: 'off', id: A.id });
      return void this.o.on('off', { why: late ? 'late' : 'no' });
    }
    const R = this.open({ host: true, mode: A.mode, place: A.place, size: MAXP });
    for (const s of come) {
      R.link(this.thread(s, A.id));
      this.room.via(s, { k: 'go', id: A.id });
    }
    this.coming = { n: come.length + 1, until: this.clock() + COME };
  }
  open(o) {
    const R = (this.match = new Room({
      ...o,
      me: this.o.me(),
      load: this.o.load,
      clock: this.clock,
      rand: this.o.rand,
    }));
    this.since = this.clock();
    this.had = false;
    R.on((what, d) => {
      if (this.match !== R) return;
      if (what === 'session') this.o.on('session', { session: d, room: R });
      else if (what === 'end') this.end(d.why);
    });
    this.o.on('begin', { room: R });
    return R;
  }
  end(why) {
    const R = this.match;
    if (!R) return;
    this.match = this.coming = null;
    R.finish('');
    for (const t of this.threads.values()) t.close();
    this.threads.clear();
    this.o.on('end', { why });
  }
  /** a few times a second */
  tick() {
    const now = this.clock(),
      R = this.match;
    if (this.asked && now > this.asked.until) (this.asked = null), this.o.on('off', { why: 'late' });
    if (this.asking) this.settle();
    // somebody who left the adventure room has left the match, too
    for (const [s, t] of this.threads) if (!this.room.seats[s]) t.cut('left');
    if (!R) return;
    R.tick();
    if (this.match !== R) return;
    if (this.coming && (R.people.length >= this.coming.n || now > this.coming.until)) {
      this.coming = null;
      if (R.people.length > 1) R.start();
      else return this.end('Nobody came.');
    }
    // alone again: nobody to play with, whoever was the host
    const n = R.people.filter((p) => p.here).length;
    if (n > 1) this.had = true;
    else if (this.had || now - this.since > COME * 4)
      this.end(this.had ? 'The others left the match.' : 'Nobody came.');
  }
}
