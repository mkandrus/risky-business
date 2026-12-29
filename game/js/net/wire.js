// What goes over the fast, unreliable channel, byte by byte. Everything read here comes from another computer: every read checks its
// bounds and throws, every number is checked before it is used, and a bad packet is dropped whole by whoever called us.
import { BYTES as FULL } from '../sim/input.js';
export const PROTO = 12; // change this when anything here, in the commands or in the state layout changes meaning
export const MAXPACK = 1150; // bytes. Fits one internet packet, so nothing is ever split
export const RUN = 64; // most ticks one section can carry
export const KIND = { GUEST: 0x47, HOST: 0x48 };
export class Bad extends Error {}
const bad = (m) => {
  throw new Bad(m);
};
export class Writer {
  constructor(n = MAXPACK) {
    this.a = new Uint8Array(n);
    this.v = new DataView(this.a.buffer);
    this.n = 0;
  }
  u8(x) {
    this.a[this.n++] = x;
  }
  u16(x) {
    this.v.setUint16(this.n, x);
    this.n += 2;
  }
  u32(x) {
    this.v.setUint32(this.n, x >>> 0);
    this.n += 4;
  }
  /** a small whole number, 1 to 5 bytes */
  num(x) {
    x >>>= 0;
    while (x > 127) {
      this.a[this.n++] = (x & 127) | 128;
      x >>>= 7;
    }
    this.a[this.n++] = x;
  }
  /** the same, for numbers that can be negative */
  dif(x) {
    this.num((x << 1) ^ (x >> 31));
  }
  done() {
    return this.a.slice(0, this.n);
  }
}
export class Reader {
  constructor(a) {
    this.a = a;
    this.v = new DataView(a.buffer, a.byteOffset, a.byteLength);
    this.n = 0;
  }
  need(k) {
    if (this.n + k > this.a.length) bad('too short');
  }
  u8() {
    this.need(1);
    return this.a[this.n++];
  }
  u16() {
    this.need(2);
    return this.v.getUint16((this.n += 2) - 2);
  }
  u32() {
    this.need(4);
    return this.v.getUint32((this.n += 4) - 4);
  }
  num() {
    let x = 0;
    for (let s = 0; s < 35; s += 7) {
      const b = this.u8();
      x |= (b & 127) << s;
      if (b < 128) return x >>> 0;
    }
    return bad('number too long');
  }
  dif() {
    const x = this.num();
    return (x >>> 1) ^ -(x & 1);
  }
  end() {
    if (this.n !== this.a.length) bad('too long');
  }
}
const FIELDS = ['b', 'mx', 'mz', 'yaw', 'pitch', 'ax', 'ay', 'az'];
// | 0 also turns -0 into 0: they would count as different states
export const copyIn = (a, b) => {
  a.b = b.b | 0;
  a.mx = b.mx | 0;
  a.mz = b.mz | 0;
  a.yaw = b.yaw | 0;
  a.pitch = b.pitch | 0;
  a.ax = b.ax | 0;
  a.ay = b.ay | 0;
  a.az = b.az | 0;
  return a;
};
/** an input as it may arrive in a message: whole numbers in range, or null */
export function cleanInput(l) {
  if (!Array.isArray(l) || l.length !== 8 || !l.every(Number.isInteger)) return null;
  const [b, mx, mz, yaw, ...r] = l;
  if (b < 0 || b > 65535 || Math.abs(mx) > 127 || Math.abs(mz) > 127 || yaw < 0 || yaw > 65535) return null;
  if (r.some((v) => v < -32768 || v > 32767)) return null;
  return { b, mx, mz, yaw, pitch: r[0], ax: r[1], ay: r[2], az: r[3] };
}
export const listIn = (i) => FIELDS.map((f) => i[f]);
const turn = (a, b) => ((((b - a) & 65535) + 32768) & 65535) - 32768; // the short way round
/** what changed since the tick before: one byte that says which, then the changes. Never more than 1 + FULL + 7 bytes */
function change(w, a, b) {
  const at = w.n;
  let m = 0;
  w.u8(0);
  if (a.b !== b.b) (m |= 1), w.num(a.b ^ b.b);
  if (a.mx !== b.mx || a.mz !== b.mz) (m |= 2), w.u8(b.mx + 128), w.u8(b.mz + 128);
  if (a.yaw !== b.yaw) (m |= 4), w.dif(turn(a.yaw, b.yaw));
  if (a.pitch !== b.pitch) (m |= 8), w.dif(b.pitch - a.pitch);
  if (a.ax !== b.ax) (m |= 16), w.dif(b.ax - a.ax);
  if (a.ay !== b.ay) (m |= 32), w.dif(b.ay - a.ay);
  if (a.az !== b.az) (m |= 64), w.dif(b.az - a.az);
  w.a[at] = m;
  return m;
}
const in16 = (x) => (x < -32768 || x > 32767 ? bad('out of range') : x);
function changed(r, m, i) {
  if (m & 1) {
    const x = r.num();
    if (x > 65535) bad('buttons');
    i.b ^= x;
  }
  if (m & 2) {
    i.mx = r.u8() - 128;
    i.mz = r.u8() - 128;
    if (i.mx < -127 || i.mz < -127) bad('stick');
  }
  if (m & 4) i.yaw = (i.yaw + r.dif()) & 65535;
  if (m & 8) i.pitch = in16(i.pitch + r.dif());
  if (m & 16) i.ax = in16(i.ax + r.dif());
  if (m & 32) i.ay = in16(i.ay + r.dif());
  if (m & 64) i.az = in16(i.az + r.dif());
}
const WORST = FULL + 8;
/**
 * A run of ticks from one person. at(t) gives the input of tick t. `base` is the input the reader already has for tick from - 1.
 * yours(t): the reader sent this tick themselves and it was accepted, so a single bit will do. Returns the last tick written.
 */
export function putTicks(w, at, base, from, to, room, yours) {
  const start = w.n;
  w.u8(0);
  let a = base,
    t = from,
    run = 0; // place of the byte that counts a run of equal ticks
  for (; t <= to && t - from < RUN; t++) {
    if (w.n - start + WORST > room) break;
    const i = at(t),
      mine = !!yours?.(t);
    const code = mine ? 0xc0 : 0x80;
    if (mine || FIELDS.every((f) => a[f] === i[f])) {
      if (run && (w.a[run] & 0xc0) === code && (w.a[run] & 63) < 63) w.a[run]++;
      else {
        run = w.n;
        w.u8(code);
      }
    } else {
      change(w, a, i);
      run = 0;
    }
    a = i;
  }
  w.a[start] = t - from;
  return t - 1;
}
/** reads what putTicks wrote. got(t, input, yours) for each tick; it must return the input that now stands for tick t */
export function getTicks(r, base, from, got) {
  const n = r.u8(),
    i = copyIn({}, base);
  if (n > RUN) bad('too many ticks');
  for (let t = from; t < from + n; ) {
    const c = r.u8();
    if (c & 0x80) {
      const k = (c & 63) + 1;
      if (t + k > from + n) bad('run too long');
      for (let j = 0; j < k; j++, t++) copyIn(i, got(t, i, (c & 0xc0) === 0xc0) || i);
    } else {
      if (!c) bad('empty change');
      changed(r, c, i);
      copyIn(i, got(t, i, false) || i);
      t++;
    }
  }
  return from + n - 1;
}
