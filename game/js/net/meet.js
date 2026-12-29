// How two computers find each other when there is no server of ours that both can reach.
// Trystero introduces them: a few free public relays pass on a short encrypted note, then they talk directly. This stands in for the post
// office of rooms.mjs and is used the same way (Mail in transport.js). No part of a game goes through here, and nothing
// carries it either: two networks that allow no direct connection cannot play together this way.
//
//   hello()                      what our server would have said
//   host()  join(code)  lobby()  a Post, once it is clear who sits where. lobby: the one shared world, whoever comes first opens it
//   worlds(on)                   every open world of any version, as rooms.mjs lists them. on(list) at every change. Gives { stop() }
//   new Post(code, 'host', key)  goes on with a room whose host has left. key 'world': it is the shared world
const LIB = 'https://cdn.jsdelivr.net/npm/trystero@0.21.8/+esm',
  APP = 'risky-business',
  STUN = ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'],
  // tried one by one on 26 December 2026: all of these passed on every note within half a second. Many of the library's own do not
  RELAYS = 'nos.lol relay.primal.net nostr.mom offchain.pub relay.snort.social nostr.bitcoiner.social relay.mostro.network nostr.sathoarder.com'.split(' ').map((u) => 'wss://' + u), // prettier-ignore
  LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', // as in rooms.mjs
  FIND = 16000, // ms until there is no room with that code
  FIRST = 7000, // ms without anybody in the shared world until we open it
  world = (kind) => 'world ' + (document.querySelector('meta[name=rules]')?.content || '') + kind; // everybody with the same version of the game
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)),
  err = (status, text) => Object.assign(new Error(text), { status });
let lib = null;
const load = () => (lib ||= import(LIB).catch((e) => ((lib = null), Promise.reject(err(503, e.message)))));
/** where all the worlds are written up, whatever their version */
const BOARD = 'worlds',
  mineIs = () => document.querySelector('meta[name=rules]')?.content || '';
/** null: this browser does not get to the relays */
export const hello = () => load().then(() => ({ rooms: true, lan: [], relay: false, stun: STUN, letters: 5, at: '' }), () => null); // prettier-ignore
const leaving = new Map(); // name -> promise: the library knows a name only once at a time
/** everybody who has asked for the same name. on.join(peer) · on.leave(peer) · on.hear(data, peer) */
async function table(name, on) {
  const { joinRoom, selfId } = await load();
  await leaving.get(name);
  const r = joinRoom(
      { appId: APP, password: name, relayUrls: RELAYS, rtcConfig: { iceServers: [{ urls: STUN }] } },
      name,
    ),
    [say, hear] = r.makeAction('note');
  hear((d, peer) => d && typeof d === 'object' && on.hear(d, peer));
  r.onPeerJoin((p) => on.join?.(p));
  r.onPeerLeave((p) => on.leave?.(p));
  return {
    me: selfId,
    say: (d, peer) => Promise.resolve(say(d, peer)).catch((e) => console.warn('net:', e.message)),
    leave() {
      if (this.left) return;
      this.left = true;
      const gone = Promise.race([Promise.resolve(r.leave()).catch(() => {}), wait(1500)]).then(() =>
        leaving.delete(name),
      );
      leaving.set(name, gone);
    },
  };
}
const seatNo = (id) => +(/^g(\d{1,5})$/.exec(id)?.[1] || 0);
/** a letterbox: the same as Mail in transport.js */
export class Post {
  constructor(code, id, key = '') {
    Object.assign(this, { code, id, key, stop: new AbortController(), on() {}, onend() {} });
    this.tables = [];
    this.stop.signal.addEventListener('abort', () => this.tables.forEach((t) => t.leave()));
    if (id === 'host') this.ready = this.open().catch((e) => this.stop.signal.aborted || this.onend(e.message));
  }
  async sit(name, on) {
    const t = await table(name, on);
    this.stop.signal.aborted ? t.leave() : this.tables.push(t);
    return t;
  }
  /** host: everybody who comes gets a number */
  async open() {
    const seats = (this.seats = new Map()); // number -> peer
    let n = 0;
    this.t = await this.sit(this.code, {
      join: (p) => this.t?.say({ t: 'host' }, p),
      hear: (d, p) => {
        if (d.t === 'seat' && n < 60000) {
          seats.set(++n, p);
          this.t.say({ t: 'seat', n }, p);
        } else if (d.t === 'mail' && d.m && seats.get(d.n) === p) this.on('g' + d.n, d.m);
      },
      leave: (p) => seats.forEach((q, i) => q === p && seats.delete(i)),
    });
    if (!this.key.startsWith('world')) return;
    this.kind = this.key.slice(5);
    let w;
    w = await this.sit(world(this.kind), { join: (p) => w?.say({ t: 'world', code: this.code }, p), hear() {} });
    w.say({ t: 'world', code: this.code }); // those who are waiting there already
    if (this.stop.signal.aborted) return;
    this.board = sitAtBoard({ join: (p) => this.tellBoard(p), hear() {}, leave() {} });
    this.stop.signal.addEventListener('abort', () => this.board.stop());
    this.tellBoard();
  }
  tellBoard(p) {
    this.board?.say({ t: 'open', code: this.code, v: mineIs() + this.kind, ...this.said }, p);
  }
  /** host of the shared world: what the list should say about it */
  about(o) {
    this.said = o;
    this.tellBoard();
  }
  /** guest: finds the host of this code */
  async find() {
    let host = '',
      found;
    const seat = new Promise((ok) => (found = ok));
    this.t = await this.sit(this.code, {
      hear: (d, p) => {
        if (d.t === 'host' && !host) this.t.say({ t: 'seat' }, (host = p));
        else if (p !== host) return;
        else if (d.t === 'seat' && !this.id && Number.isInteger(d.n)) (this.id = 'g' + d.n), found(true);
        else if (d.t === 'mail' && d.m) this.on('host', d.m);
      },
      leave: (p) => p === host && !this.stop.signal.aborted && this.onend('The host has left.'),
    });
    this.to = () => host;
    if (await Promise.race([seat, wait(FIND)])) return this;
    this.stop.abort();
    throw err(404, 'There is no room with that code.');
  }
  async send(to, m) {
    const guest = this.id !== 'host',
      peer = guest ? this.to() : this.seats?.get(seatNo(to));
    if (peer) this.t.say(guest ? { t: 'mail', n: seatNo(this.id), m } : { t: 'mail', m }, peer);
  }
  close() {
    this.stop.abort();
  }
}
export function worlds(on, kind = '') {
  const open = new Map(); // peer -> what they said
  return sitAtBoard({
    join() {},
    hear: (d, p) => {
      if (d.t !== 'open' || !/^[A-Z]{5}$/.test(d.code) || (open.size >= 40 && !open.has(p))) return;
      open.set(p, { code: d.code, same: d.v === mineIs() + kind, name: d.name, place: d.place, n: d.n, most: d.most });
      on([...open.values()]);
    },
    leave: (p) => open.delete(p) && on([...open.values()]),
  });
}
/** the library knows a table only once, but a host may also want to look at the list: everybody on this page sits there together */
let board = null; // { sat: Set of { join, hear, leave }, said: peer -> their last word, t: Promise of the table }
function sitAtBoard(me) {
  if (!board) {
    const b = (board = { sat: new Set(), said: new Map() });
    b.t = table(BOARD, {
      join: (p) => b.sat.forEach((s) => s.join(p)),
      hear: (d, p) => (b.said.set(p, d), b.sat.forEach((s) => s.hear(d, p))),
      leave: (p) => (b.said.delete(p), b.sat.forEach((s) => s.leave(p))),
    }).catch((e) => (console.warn('net:', e.message), null));
  }
  const b = board;
  b.sat.add(me);
  for (const [p, d] of b.said) me.hear(d, p);
  return {
    say: (d, p) => b.t.then((t) => t?.say(d, p)),
    stop() {
      if (!b.sat.delete(me) || b.sat.size) return;
      if (board === b) board = null;
      b.t.then((t) => t?.leave());
    },
  };
}
const newCode = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(5)), (n) => LETTERS[n % LETTERS.length]).join('');
async function opened(key) {
  const p = new Post(newCode(), 'host', key);
  await load();
  return p;
}
export const host = () => opened('');
export const join = (code) => new Post(String(code).toUpperCase(), '').find();
export async function lobby(kind = '') {
  const dead = new Set();
  let code = '',
    until = performance.now() + FIRST;
  let t;
  t = await table(world(kind), {
    join: (p) => t?.say({ t: 'new' }, p),
    hear: (d, p) => {
      if (d.t === 'world' && /^[A-Z]{5}$/.test(d.code) && !dead.has(d.code)) code = d.code;
      // two who came together: one of them opens it, the other one waits for that
      else if (d.t === 'new' && p < t.me) until = Math.max(until, performance.now() + FIRST);
    },
  });
  try {
    for (;;) {
      if (code) {
        const c = code;
        code = '';
        const seat = await join(c).catch(() => null);
        if (seat) return seat;
        dead.add(c); // its host is gone
      } else if (performance.now() > until) break;
      else await wait(100);
    }
  } finally {
    t.leave();
  }
  return opened('world' + kind);
}
