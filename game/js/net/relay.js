// A connection through the server (relay.mjs), for when two networks allow no direct one. The same Link as in transport.js. Slower: every
// byte makes a detour, and one that gets lost holds up those behind it. So it is only the second choice.
import { parse, MOST } from './transport.js';
const FAST = 0,
  SURE = 1,
  TEXT = 2,
  HERE = 3,
  GONE = 4;
/** the one connection of this computer to the relay. seat: { code, id, key } as the server gave them to us (Mail) */
export class Relay {
  constructor({ code, id, key }, at = location.origin) {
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
    if (a[0] === HERE) {
      if (l?.open) l.end('closed'); // they came back: a new connection, not the old one
      this.links.set(n, (l = new RelayLink(this, n)));
      return this.onlink(l);
    }
    if (!l) return;
    if (a[0] === GONE) return l.end('closed');
    l.hear(a[0], a.subarray(3));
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
  constructor(relay, n) {
    Object.assign(this, { relay, n, open: true, far: true, bad: 0, onpacket() {}, onmessage() {}, onclose() {} });
  }
  hear(kind, a) {
    if (kind === FAST) return a.length <= 2048 && this.onpacket(a.slice());
    try {
      this.onmessage(kind === TEXT ? parse(new TextDecoder().decode(a)) : a.slice());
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
    if (!this.open) return;
    this.open = false;
    if (this.relay.links.get(this.n) === this) this.relay.links.delete(this.n);
    this.onclose(why);
  }
  close() {
    this.end('left');
    if (!this.relay.host) this.relay.end(); // a guest has nothing else to say there
  }
}
