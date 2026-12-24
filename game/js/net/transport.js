// How bytes get from one computer to another. Everything above this file sees only a Link:
//   link.send(bytes)      fast: may arrive late, twice, in the wrong order or never
//   link.tell(message)    sure: an object (sent as JSON) or bytes, in order
//   link.onpacket(bytes)  link.onmessage(message)  link.onclose(why)  link.close()  link.open
//
// RTC links are WebRTC data channels: encrypted, straight from computer to computer. Mock links (BadNet) live in one page or one test and
// can be as bad as you like.
import { T, define } from '../tuning.js';
import { Bad } from './wire.js';
define(
  'badnet',
  'Pretend bad connection',
  {
    ping: [0, 0, 600, 'Extra ping', 'ms'],
    jitter: [0, 0, 200, 'Jitter', 'ms'],
    loss: [0, 0, 50, 'Lost packets', '%'],
    twice: [0, 0, 20, 'Packets that arrive twice', '%'],
  },
  { note: 'For testing. Added to what this computer sends in an online game.' },
);
export const MOST = 32768; // bytes in one sure message
/** a JSON message as it came: checked for size and that it is an object */
export function parse(s) {
  if (typeof s !== 'string' || s.length > MOST) throw new Bad('message too long');
  const m = JSON.parse(s);
  if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string' || m.t.length > 12)
    throw new Bad('not a message');
  return m;
}
/**
 * A pretend network. o: { ping: ms there and back, jitter: ms, loss: %, twice: %, seed }
 * now(): its clock, so tests can run faster than real time. Call pump() often: that is when things arrive
 */
export class BadNet {
  constructor(o = {}, now = () => performance.now()) {
    this.o = { ping: 0, jitter: 0, loss: 0, twice: 0, ...o };
    this.now = now;
    this.seed = (o.seed || 1) >>> 0 || 1;
    this.air = [];
    this.n = 0;
    this.count = { sent: 0, lost: 0, bytes: 0 };
  }
  rnd() {
    let s = this.seed;
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (this.seed = s >>> 0) / 4294967296;
  }
  /** how long one trip takes: jitter has a long tail, like the real thing */
  trip(o) {
    const u = this.rnd();
    return o.ping / 2 + (o.jitter ? o.jitter * (u < 0.9 ? u * 0.8 : 0.72 + (u - 0.9) * 18) : 0);
  }
  put(at, f) {
    this.air.push({ at, n: this.n++, f });
  }
  /** two ends that are connected to each other. o: settings of its own for this pair */
  pair(o) {
    const q = o ? { ...this.o, ...o } : this.o,
      mk = () => ({ open: true, onpacket() {}, onmessage() {}, onclose() {}, sure: 0, stuck: false }),
      ends = [mk(), mk()];
    ends.forEach((me, i) => {
      const you = ends[1 - i];
      me.send = (a) => {
        if (!me.open) return;
        this.count.sent++;
        this.count.bytes += a.length;
        if (me.stuck || you.stuck) return;
        const copy = a.slice();
        for (let k = this.rnd() * 100 < q.twice ? 2 : 1; k--; ) {
          if (this.rnd() * 100 < q.loss) {
            this.count.lost++;
            continue;
          }
          this.put(this.now() + this.trip(q), () => you.open && you.onpacket(copy));
        }
      };
      // sure messages come in order, and a lost one costs a round trip or two
      me.tell = (m) => {
        if (!me.open || me.stuck || you.stuck) return;
        const c = m instanceof Uint8Array ? m.slice() : JSON.stringify(m);
        let d = this.trip(q);
        while (this.rnd() * 100 < q.loss) d += Math.max(60, q.ping * 1.5);
        me.sure = Math.max(me.sure + 0.01, this.now() + d);
        this.put(me.sure, () => you.open && you.onmessage(typeof c === 'string' ? parse(c) : c));
      };
      me.close = (why = 'closed') => {
        if (!me.open) return;
        me.open = false;
        this.put(this.now() + q.ping / 2, () => {
          if (!you.open) return;
          you.open = false;
          you.onclose(why);
        });
      };
      me.queued = () => 0;
    });
    return ends;
  }
  pump() {
    const t = this.now();
    if (!this.air.length) return;
    const due = this.air.filter((q) => q.at <= t).sort((a, b) => a.at - b.at || a.n - b.n);
    if (!due.length) return;
    this.air = this.air.filter((q) => q.at > t);
    for (const q of due) q.f();
  }
}
/** make a real link as bad as the 'badnet' sliders say. For the gym */
export function worsen(link) {
  const send = link.send.bind(link);
  link.send = (a) => {
    const B = T.badnet;
    if (!B.ping && !B.jitter && !B.loss && !B.twice) return send(a);
    for (let k = Math.random() * 100 < B.twice ? 2 : 1; k--; ) {
      if (Math.random() * 100 < B.loss) continue;
      const d = B.ping / 2 + Math.random() * B.jitter,
        c = a.slice();
      setTimeout(() => send(c), d);
    }
  };
  return link;
}
// ---------- WebRTC ----------
// STUN tells a computer what it looks like from outside. On a home network it is not needed, so there is none until somebody sets one:
// localStorage['risky-stun'] = 'stun:stun.example.org:3478'  (several: separated by spaces)
export function iceServers() {
  try {
    const l = (localStorage.getItem('risky-stun') || '').split(/\s+/).filter((u) => /^stuns?:[\w.-]+(:\d+)?$/.test(u));
    return l.length ? [{ urls: l.slice(0, 3) }] : [];
  } catch {
    return [];
  }
}
export const canConnect = () => typeof RTCPeerConnection === 'function';
/** only what a data channel needs may come in from outside: no audio, no video, nothing long */
export function cleanSignal(m) {
  if (!m || typeof m !== 'object') throw new Bad('signal');
  if (m.sdp !== undefined) {
    if (!['offer', 'answer'].includes(m.type) || typeof m.sdp !== 'string' || m.sdp.length > 8000)
      throw new Bad('signal');
    const media = m.sdp.match(/^m=.*$/gm) || [];
    if (!m.sdp.startsWith('v=0') || media.length !== 1 || !media[0].startsWith('m=application'))
      throw new Bad('signal');
    return { type: m.type, sdp: m.sdp };
  }
  if (m.ice !== undefined) {
    const c = m.ice;
    if (c === null) return { ice: null };
    if (typeof c?.candidate !== 'string' || c.candidate.length > 400) throw new Bad('signal');
    return {
      ice: { candidate: c.candidate, sdpMid: String(c.sdpMid ?? '0').slice(0, 8), sdpMLineIndex: c.sdpMLineIndex | 0 },
    };
  }
  throw new Bad('signal');
}
/**
 * One WebRTC connection. signal(m): get this message to the other side somehow. Feed what comes back to hear(m).
 * whole: wait for all addresses and give one signal instead of many (for copy and paste)
 */
export class RtcLink {
  constructor({ signal, whole = false, servers = iceServers() }) {
    Object.assign(this, {
      signal,
      whole,
      open: false,
      onpacket() {},
      onmessage() {},
      onclose() {},
      onopen() {},
      wait: [],
    });
    const pc = (this.pc = new RTCPeerConnection({ iceServers: servers }));
    // both sides make both channels with the same numbers, so neither has to be announced
    this.fast = pc.createDataChannel('fast', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 });
    this.sure = pc.createDataChannel('sure', { negotiated: true, id: 2 });
    for (const c of [this.fast, this.sure]) {
      c.binaryType = 'arraybuffer';
      c.onopen = () => {
        if (this.open || this.fast.readyState !== 'open' || this.sure.readyState !== 'open') return;
        this.open = true;
        this.onopen();
      };
      c.onclose = () => this.end('closed');
    }
    this.fast.onmessage = (e) => {
      if (e.data instanceof ArrayBuffer && e.data.byteLength <= 2048) this.onpacket(new Uint8Array(e.data));
    };
    this.sure.onmessage = (e) => {
      try {
        if (typeof e.data === 'string') this.onmessage(parse(e.data));
        else if (e.data.byteLength <= MOST) this.onmessage(new Uint8Array(e.data));
      } catch (x) {
        this.bad = (this.bad || 0) + 1;
        if (this.bad > 20) this.close('nonsense');
        console.warn('net: a message was dropped:', x.message);
      }
    };
    pc.onicecandidate = (e) => {
      if (whole) {
        if (!e.candidate) this.gathered?.();
      } else if (e.candidate) signal({ ice: e.candidate.toJSON() });
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') this.end('could not connect');
    };
  }
  async describe() {
    const pc = this.pc;
    if (this.whole && pc.iceGatheringState !== 'complete')
      await new Promise((ok) => {
        this.gathered = ok;
        setTimeout(ok, 4000); // some address is slow: go with what we have
      });
    this.signal({ type: pc.localDescription.type, sdp: pc.localDescription.sdp });
  }
  /** start: we make the offer */
  async call() {
    await this.pc.setLocalDescription(await this.pc.createOffer());
    await this.describe();
  }
  async hear(raw) {
    const m = cleanSignal(raw),
      pc = this.pc;
    if (m.sdp) {
      await pc.setRemoteDescription(m);
      for (const c of this.wait.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      if (m.type === 'offer') {
        await pc.setLocalDescription(await pc.createAnswer());
        await this.describe();
      }
    } else if (m.ice) {
      if (pc.remoteDescription) await pc.addIceCandidate(m.ice).catch(() => {});
      else if (this.wait.length < 40) this.wait.push(m.ice);
    }
  }
  send(a) {
    // a full pipe means the connection is choking: old inputs are worthless, so drop rather than queue
    if (this.fast.readyState === 'open' && this.fast.bufferedAmount < 20000) this.fast.send(a);
  }
  tell(m) {
    if (this.sure.readyState === 'open') this.sure.send(m instanceof Uint8Array ? m : JSON.stringify(m));
  }
  end(why) {
    if (this.done) return;
    this.done = true;
    this.open = false;
    try {
      this.pc.close();
    } catch {}
    this.onclose(why);
  }
  close() {
    this.end('left');
  }
}
// ---------- invites without a server: copy, paste, paste back ----------
const b64 = (s) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const un64 = (s) =>
  new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));
/** a connection description as one line of text to send in any chat */
export const toInvite = (m) =>
  'RISKY1.' + b64(JSON.stringify([m.type === 'offer' ? 0 : 1, m.sdp.replace(/\r\n/g, '\n').trimEnd()]));
export function fromInvite(s) {
  const q = /RISKY1\.([\w-]{40,12000})/.exec(String(s).replace(/\s+/g, ''));
  if (!q) throw new Error('That is not an invite. Copy all of it, from RISKY1 to the end.');
  let l;
  try {
    l = JSON.parse(un64(q[1]));
  } catch {
    throw new Error('Part of that invite is missing. Copy all of it.');
  }
  if (!Array.isArray(l) || typeof l[1] !== 'string') throw new Error('That is not an invite.');
  return cleanSignal({ type: l[0] ? 'answer' : 'offer', sdp: l[1].replace(/\n/g, '\r\n') + '\r\n' });
}
// ---------- room codes, through serve.mjs ----------
const post = async (path, body, stop) => {
  const r = await fetch('/net/' + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: stop,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'The server did not answer.'), { status: r.status });
  return j;
};
/** is there a server here that knows about rooms? */
export const hasRooms = () =>
  post('hello', {}).then(
    (j) => j.rooms === true && j,
    () => false,
  );
/** a mailbox at the server: only used until two computers are connected */
export class Mail {
  constructor(code, id, key) {
    Object.assign(this, { code, id, key, stop: new AbortController(), on() {}, onend() {} });
    this.loop();
  }
  static async host() {
    const j = await post('host', {});
    return new Mail(j.code, 'host', j.key);
  }
  static async join(code) {
    const j = await post('join', { code });
    return new Mail(j.code, j.id, j.key);
  }
  send(to, m) {
    return post('send', { code: this.code, id: this.id, key: this.key, to, m }).catch((e) =>
      console.warn('net:', e.message),
    );
  }
  async loop() {
    for (let miss = 0; !this.stop.signal.aborted; ) {
      try {
        const j = await post('poll', { code: this.code, id: this.id, key: this.key }, this.stop.signal);
        miss = 0;
        for (const q of j.mail || []) this.on(String(q.from), q.m);
      } catch (e) {
        if (this.stop.signal.aborted) return;
        if (e.status === 404 || e.status === 403 || ++miss > 8) return this.onend(e.message);
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  }
  close() {
    if (this.id === 'host') post('close', { code: this.code, id: this.id, key: this.key }).catch(() => {});
    this.stop.abort();
  }
}
