// A connection through the server (relay.mjs), for when two networks allow no direct one. The same Link as in transport.js. Slower: every
// byte makes a detour, and one that gets lost holds up those behind it. So it is only the second choice.
import { parse, MOST, home } from './transport.js';
const FAST = 0,
  SURE = 1,
  TEXT = 2,
  HERE = 3,
  GONE = 4;
let ids = Math.floor(Math.random() * 1e9);
/** the one connection of this computer to the relay. seat: { code, id, key } as the server gave them to us (Mail).
 *  guest(n) gives a link to another guest at the same table. It opens once they want one to us as well: knock() now and then until it is open */
export class Relay {
  constructor({ code, id, key }, at = home()) {
    this.links = new Map(); // number of a guest -> link. A guest has one: the host
    this.host = id === 'host';
    this.n = this.host ? 0 : +id.slice(1);
    this.onlink = () => {}; // host: somebody came this way
    this.onend = () => {};
    const ws = (this.ws = new WebSocket(at.replace(/^http/, 'ws') + '/net/relay'));
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => ws.send(JSON.stringify({ code, id, key }));
    ws.onmessage = (e) => e.data instanceof ArrayBuffer && this.hear(new Uint8Array(e.data));
    ws.onclose = () => this.end();
  }
  hear(a) {
    if (a.length < 3 || a.length > MOST + 3) return;
    const n = a[1] * 256 + a[2];
    let l = this.links.get(n);
    // our own number is the host, every other one another guest: the server writes it, not they
    if (a[0] === HERE && (this.host || n === this.n)) {
      if (l?.open) l.end('closed'); // they came back: a new connection, not the old one
      this.links.set(n, (l = new RelayLink(this, n)));
      return this.onlink(l);
    }
    if (!l) return;
    if (a[0] === GONE) return l.end('closed');
    l.hear(a[0], a.subarray(3));
  }
  guest(n) {
    if (this.host || this.done || this.ws.readyState !== 1 || !(n > 0) || n === this.n) return null;
    this.links.get(n)?.end('closed');
    const l = new RelayLink(this, n, ++ids);
    this.links.set(n, l);
    return l;
  }
  put(kind, n, a) {
    const ws = this.ws;
    if (ws.readyState !== 1 || (kind === FAST && ws.bufferedAmount > 20000)) return;
    const o = new Uint8Array(a.length + 3);
    o[0] = kind;
    o[1] = n >> 8;
    o[2] = n & 255;
    o.set(a, 3);
    ws.send(o);
  }
  end() {
    if (this.done) return;
    this.done = true;
    for (const l of [...this.links.values()]) l.end('closed');
    this.ws.close();
    this.onend();
  }
}
class RelayLink {
  constructor(relay, n, id = 0) {
    Object.assign(this, { relay, n, id, open: !id, peer: 0, bad: 0 });
    Object.assign(this, { onopen() {}, onpacket() {}, onmessage() {}, onclose() {} });
  }
  knock(t = 'knock') {
    this.relay.put(TEXT, this.n, new TextEncoder().encode(JSON.stringify({ t, k: this.id })));
  }
  /** true: it was only about the door between two guests */
  door(m) {
    if (!this.id || (m.t !== 'knock' && m.t !== 'yes')) return false;
    // another link than the one we have been talking to: they have begun anew, and so must we
    if (this.open && m.k !== this.peer) return this.end('closed'), true;
    if (m.t === 'knock') this.knock('yes');
    if (this.open) return true;
    this.peer = m.k;
    this.open = true;
    this.onopen();
    return true;
  }
  hear(kind, a) {
    if (kind === FAST) return this.open && a.length <= 2048 && this.onpacket(a.slice());
    try {
      const m = kind === TEXT ? parse(new TextDecoder().decode(a)) : a.slice();
      if (this.done || this.door(m) || !this.open) return;
      this.onmessage(m);
    } catch (x) {
      if (++this.bad > 20) this.close();
      console.warn('net: a message was dropped:', x.message);
    }
  }
  send(a) {
    if (this.open) this.relay.put(FAST, this.n, a);
  }
  tell(m) {
    if (!this.open) return;
    if (m instanceof Uint8Array) this.relay.put(SURE, this.n, m);
    else this.relay.put(TEXT, this.n, new TextEncoder().encode(JSON.stringify(m)));
  }
  end(why) {
    if (this.done) return;
    this.done = true;
    this.open = false;
    if (this.relay.links.get(this.n) === this) this.relay.links.delete(this.n);
    this.onclose(why);
  }
  close() {
    this.end('left');
  }
}
