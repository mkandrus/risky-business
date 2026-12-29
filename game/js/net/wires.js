// Everything between a room (room.js) and the others in it: who comes in at the door, the way to the host, the ways to other guests. Each of
// them is a Way (way.js): straight from computer to computer when the networks allow it, through the server when they do not, and from one to
// the other in the middle of a game without anybody noticing.
//
//   const w = new Wires()
//   w.open(room, mail)         we host: answer whoever writes to this letterbox (Mail in transport.js) or comes through the server
//   await w.reach(code, seat)  we are a guest: a Way to the host of this code, open. seat: a letterbox we have already. Throws an Error to show
//   w.spare(room, slot, signal, first)   a Way to another guest
//   w.end(room)                the room is over: say what is still to be said, then close everything
//   w.onmail(mail)             another code, or null: there is none now
import { ADVENTURE, RtcLink, Mail, canConnect, worsen, stunOf } from './transport.js';
import { Relay } from './relay.js';
import { Way } from './way.js';
import { MAXP } from '../sim/state.js';
const WAIT = 14000, // ms to find the host
  HEAD = 2500; // ms the straight way has for itself, before we also try through the server
const BLOCKED = 'Your networks block a direct connection.';
export class Wires {
  /** hello: what the server said about itself (hasRooms) */
  constructor(hello) {
    this.hello = hello || {};
    this.ways = new Map(); // host: number of a guest at the server (g12 -> 12) -> the way to them
    this.others = new Set(); // our ways to other guests
    this.line = null; // guest: the way to the host, and our place at the server
    this.mail = null; // host: the letterbox
    this.relay = null; // host: the line to the server
    this.over = false;
    this.onmail = () => {};
    this.beat = setInterval(() => this.tick(), 50);
  }
  /** a straight connection. Which addresses it may ask is up to the server */
  make = async (signal) => {
    if (!canConnect()) throw new Error(BLOCKED);
    return worsen(new RtcLink({ signal, servers: stunOf(this.hello) }));
  };
  tick() {
    for (const w of [this.line?.way, ...this.others, ...this.ways.values()]) w?.tick();
    for (const w of this.others) if (w.over) this.others.delete(w);
    for (const [n, w] of this.ways) if (w.over) this.ways.delete(n);
  }
  // ---------- host ----------
  open(room, mail) {
    this.mail?.stop.abort();
    this.mail = mail;
    this.onmail(mail);
    const to = (n) => {
      let w = this.ways.get(n);
      if (w && !w.over) return w;
      w = new Way({ make: this.make, signal: (q) => mail.send('g' + n, q.m) });
      w.seat = n;
      this.ways.set(n, w);
      w.onopen = () => (room.over ? w.close() : room.link(w));
      return w;
    };
    mail.on = (from, m) => {
      const n = /^g(\d{1,5})$/.test(from) ? +from.slice(1) : 0,
        is = this.ways.get(n);
      if (!n) return;
      if (!is || is.over) {
        // somebody new begins with a call, and only so many may be on their way at once
        if (m?.type !== 'offer' || [...this.ways.values()].filter((w) => !w.open).length >= MAXP) return;
      }
      to(n).hear({ a: 1, m }); // only the first try comes by letter
    };
    mail.onend = async () => {
      // the letterbox is gone: the server was started again. Whoever is here stays, new people need a new code
      if (this.over || room.over || this.mail !== mail) return;
      this.mail = null;
      this.onmail(null);
      await this.anew(room);
    };
    const far = () => {
      if (!this.hello.relay || this.over || room.over || this.mail !== mail) return;
      this.relay?.end();
      const R = (this.relay = new Relay(mail, mail.at || undefined));
      R.onlink = (l) => to(l.n).add(worsen(l), true);
      // the line to the server broke: people must be able to come this way again
      R.onend = () => this.relay === R && !this.over && setTimeout(far, 1000);
    };
    far();
  }
  /** host: a new letterbox. shared: the one world, unless somebody else has opened it by now */
  async anew(room) {
    try {
      const mail = room.shared ? await Mail.lobby(room.roam ? ADVENTURE : '') : await Mail.host();
      if (mail.id !== 'host' || this.over || room.over) return mail.close();
      this.open(room, mail);
    } catch (e) {
      console.warn('net:', e.message);
    }
  }
  /** we were a guest and are the host now. kept: { code, key } of the letterbox, as the one before us told us */
  inherit(room, kept) {
    if (kept && /^[A-Z]{4,5}$/.test(kept.code) && typeof kept.key === 'string' && kept.key.length <= 64)
      return this.open(room, new Mail(kept.code, 'host', kept.key, this.line?.at));
    return this.anew(room);
  }
  // ---------- guest ----------
  async reach(code, seat) {
    const mail = seat || (await Mail.join(code)),
      way = new Way({ first: true, make: this.make, signal: (q) => mail.send('host', q.m) }),
      line = { way, mail, at: mail.at, relay: null, over: false, miss: 0 };
    let lost = () => {},
      tried = false;
    const dial = () => {
      if (line.over || line.relay || !this.hello.relay) return;
      const R = (line.relay = new Relay(mail, mail.at || undefined));
      R.onlink = (l) => ((line.miss = 0), way.over ? l.close() : way.add(worsen(l), true));
      R.onend = () => {
        if (line.relay === R) line.relay = null;
        // the place is ours for as long as the room is there
        if (!line.over && ++line.miss < 8) setTimeout(dial, Math.min(20000, 500 * 2 ** line.miss));
        if (!way.open) lost();
      };
    };
    line.end = () => {
      line.over = true;
      mail.stop.abort();
      line.relay?.end();
    };
    mail.on = (_, m) => way.hear({ a: 1, m });
    const beat = setInterval(() => way.tick(), 50),
      soon = setTimeout(dial, canConnect() ? HEAD : 0);
    this.trying = line;
    try {
      await new Promise((ok, no) => {
        const t = setTimeout(() => no(new Error('No answer.')), WAIT);
        line.stop = () => (clearTimeout(t), no(Object.assign(new Error('Stopped.'), { stopped: true })));
        // no straight way: then only the other one is left. Neither: nothing
        lost = () => tried && !line.relay && (clearTimeout(t), no(new Error(BLOCKED)));
        way.onfail = () => ((tried = true), dial(), lost());
        way.onopen = () => (clearTimeout(t), ok());
        mail.onend = (why) => way.open || (clearTimeout(t), no(new Error(why)));
      });
    } catch (e) {
      clearTimeout(soon);
      line.end();
      way.close();
      throw e;
    } finally {
      clearInterval(beat);
      if (this.trying === line) this.trying = null;
    }
    // what is still on its way by letter belongs to the first try
    setTimeout(() => mail.stop.abort(), WAIT);
    if (this.over) return line.end(), way.close(), null;
    this.line?.end();
    this.line = line;
    return way;
  }
  /** somebody does not want to wait any longer */
  giveUp() {
    this.trying?.stop?.();
  }
  /** to another guest, for the day the host leaves. Both sides have to want it, so the first also says so once */
  spare(room, slot, signal, first) {
    const w = new Way({
      first,
      make: this.make,
      signal,
      far: () => this.line?.relay?.guest(room.seats[slot]?.seat || 0) || null,
    });
    this.others.add(w);
    if (first) signal({ a: 0, m: null });
    return w;
  }
  end(room) {
    if (this.over) return;
    this.over = true;
    this.giveUp();
    const { mail } = this;
    // somebody else goes on with this code: only stop listening. Nobody there: close it
    if (mail) room?.hosting && room.deputy >= 0 ? mail.stop.abort() : mail.close();
    // what was said last still has to get there
    setTimeout(() => {
      for (const w of this.others) w.close();
      setTimeout(() => {
        clearInterval(this.beat);
        this.relay?.end();
        this.line?.end();
      }, 400);
    }, 250);
  }
}
