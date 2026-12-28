// The relay: for two homes whose networks allow no direct connection. The bytes of the game then go through this server, from a guest to
// the host of their table and back. Nothing is read or kept. WebSocket (RFC 6455), without any package.
//
// Who somebody is, is never taken from what they say: the first message must be the code, id and key that rooms.mjs gave them, and from
// then on the server itself writes their number on everything they send. Whoever sits at a table reaches those at the same table and nobody else.
//
// A message is bytes: [kind, number (2), ...]. Kind 0: fast, may be dropped. 1: sure, bytes. 2: sure, text. From the server: 3: that person
// is there now. 4: they are gone. The number is the guest's (g12 -> 12), also in what the host sends: it says who should get it. A guest who writes
// 0 or their own number means the host, any other number another guest, who then reads the number of whoever sent it. What comes from the host
// carries one's own number. So two guests who play need no detour through the host's computer. The server tells a guest nothing about other
// guests, except that one they have written to is gone: who sits where they hear from the host.
import { createHash } from 'node:crypto';
const MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
export function relay(table, o = {}) {
  const L = {
    all: 200, // connections
    each: 60, // from one address
    shy: 24, // and of those that have not said yet who they are
    new: 40, // the same, from everywhere
    air: 6e6, // bytes a second to everybody together: from here on fast messages are dropped, so that this home's line is not filled
    login: 5000, // ms to say who you are
    most: 65500 + 3, // bytes in one message
    full: 48e3, // bytes waiting for somebody slow: from here on fast messages are dropped
    burst: 2e6, // and here they are cut off
    rate: { host: 2400e3, guest: 250e3 }, // bytes a second
    count: { host: 6000, guest: 800 }, // messages a second
    beat: 20000,
    ...o,
  };
  const air = { t: 0, n: 0 }; // what went out in this second
  const open = new Set(),
    seats = new Map(); // 'CODE id' -> connection
  const frame = (op, a) => {
    const n = a.length,
      h = Buffer.alloc(n < 126 ? 2 : 4);
    h[0] = 0x80 | op;
    if (n < 126) h[1] = n;
    else (h[1] = 126), h.writeUInt16BE(n, 2);
    return Buffer.concat([h, a]);
  };
  const put = (c, op, a) => {
    if (!c || c.s.destroyed || !c.s.writable) return;
    const t = Math.floor(performance.now() / 1000);
    if (air.t !== t) (air.t = t), (air.n = 0);
    air.n += a.length;
    c.s.write(frame(op, a));
  };
  const end = (c, code = 1000) => {
    if (c.over) return;
    c.over = true;
    const b = Buffer.alloc(2);
    b.writeUInt16BE(code);
    put(c, 8, b);
    c.s.end();
    setTimeout(() => c.s.destroy(), 500).unref();
  };
  const seat = (code, id) => seats.get(code + ' ' + id);
  const news = (to, kind, n) => put(to, 2, Buffer.from([kind, n >> 8, n & 255]));
  const guestsOf = (code) => [...open].filter((c) => c.code === code && c.id !== 'host' && seat(code, c.id) === c);
  /** whoever has written with this guest hears that they are gone */
  const bye = (c) => {
    for (const n of c.met) news(seat(c.code, 'g' + n), 4, c.n);
    c.met.clear();
  };
  function login(c, a, op) {
    let q = null;
    try {
      if (op === 1 && a.length < 400) q = JSON.parse(a.toString('utf8'));
    } catch {}
    const r = q && typeof q === 'object' && table.seat(q);
    if (!r) return end(c, 1008);
    clearTimeout(c.late);
    Object.assign(c, { code: r.code, id: q.id, room: r, n: q.id === 'host' ? 0 : +q.id.slice(1) });
    // a host who comes back to a full table says everything to everybody at once
    if (!c.n) c.bytes = L.rate.host;
    const k = c.code + ' ' + c.id,
      was = seats.get(k);
    seats.set(k, c); // the same seat again, with its key: they lost their connection. The old one is dead
    if (was) bye(was), end(was, 1001);
    if (c.id === 'host') for (const g of guestsOf(c.code)) news(c, 3, g.n), news(g, 3, g.n);
    else if (seat(c.code, 'host')) news(seat(c.code, 'host'), 3, c.n), news(c, 3, c.n);
  }
  /** everything somebody sends costs them something, also what only keeps the line open. false: more than they have */
  function pays(c, n) {
    const now = performance.now(),
      who = c.id === 'host' ? 'host' : 'guest',
      dt = (now - c.t) / 1000;
    c.t = now;
    c.bytes = Math.min(L.rate[who] * 2, c.bytes + dt * L.rate[who]) - n;
    c.many = Math.min(L.count[who] * 2, c.many + dt * L.count[who]) - 1;
    return c.bytes >= 0 && c.many >= 0;
  }
  function message(c, a, op) {
    if (!c.id) return login(c, a, op);
    if (op !== 2 || a.length < 3 || a[0] > 2) return end(c, 1003);
    if (!table.all.has(c.code)) return end(c, 1001);
    const host = c.id === 'host';
    if (!pays(c, a.length)) {
      // fast ones may get lost. Somebody who goes on and on is not playing
      if (a[0] === 0 && c.bytes > -L.burst && c.many > -L.count[host ? 'host' : 'guest'] * 4) return;
      return end(c, 1008);
    }
    c.room.used = Date.now();
    const n = a.readUInt16BE(1),
      guest = host || (n > 0 && n !== c.n),
      to = seat(c.code, guest ? 'g' + n : 'host');
    if (!to || to.over) return void (!host && guest && a[0] && news(c, 4, n));
    if (!host) a.writeUInt16BE(c.n, 1); // whatever they wrote there
    if (!host && guest) c.met.add(n), to.met.add(c.n);
    const wait = to.s.writableLength;
    if (a[0] === 0 && (wait > L.full || (air.n > L.air && air.t === Math.floor(performance.now() / 1000)))) return;
    if (wait > L.burst) return end(to, 1013);
    put(to, 2, a);
  }
  function read(c, chunk) {
    c.buf = c.buf.length ? Buffer.concat([c.buf, chunk]) : chunk;
    for (;;) {
      const b = c.buf;
      if (c.over || b.length < 2) return;
      const op = b[0] & 15,
        fin = b[0] & 128,
        short = b[1] & 127;
      // a browser always masks, never uses the spare bits, and never sends anything this long
      if (b[0] & 0x70 || !(b[1] & 128) || short === 127) return end(c, 1002);
      const at = short === 126 ? 4 : 2;
      if (b.length < at) return;
      const n = short === 126 ? b.readUInt16BE(2) : short;
      if (n + c.partN > L.most) return end(c, 1009);
      if (b.length < at + 4 + n) return;
      const a = Buffer.from(b.subarray(at + 4, at + 4 + n));
      for (let i = 0; i < n; i++) a[i] ^= b[at + (i & 3)];
      c.buf = b.subarray(at + 4 + n);
      c.seen = performance.now();
      if (op >= 8) {
        if (!fin || n > 125) return end(c, 1002);
        if (!pays(c, n)) return end(c, 1008);
        if (op === 8) return end(c);
        if (op === 9) put(c, 10, a);
        continue;
      }
      if ((op === 0) !== c.part.length > 0 || op > 2) return end(c, 1002);
      if (op) c.op = op;
      if (!fin && !pays(c, 0)) return end(c, 1008);
      c.part.push(a);
      c.partN += n;
      if (!fin) {
        if (c.part.length > 64) return end(c, 1009);
        continue;
      }
      const all = c.part.length > 1 ? Buffer.concat(c.part) : a;
      c.part = [];
      c.partN = 0;
      message(c, all, c.op);
    }
  }
  /** answers an 'upgrade' request for /net/relay. who: the address it really comes from */
  function upgrade(q, s, who) {
    const no = (t) => s.end(`HTTP/1.1 ${t}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`),
      key = q.headers['sec-websocket-key'];
    s.on('error', () => s.destroy());
    if (!key || q.headers['sec-websocket-version'] !== '13' || !/websocket/i.test(q.headers.upgrade || ''))
      return no('400 Bad Request');
    // only our own pages
    let from = '';
    try {
      from = new URL(q.headers.origin).host;
    } catch {}
    if (q.headers.origin && from !== q.headers.host) return no('403 Forbidden');
    if ([...open].filter((c) => !c.id).length >= L.new) return no('503 Busy');
    if (open.size >= L.all || [...open].filter((c) => c.who === who).length >= L.each) return no('503 Busy');
    if ([...open].filter((c) => !c.id && c.who === who).length >= L.shy) return no('503 Busy');
    const accept = createHash('sha1')
      .update(key + MAGIC)
      .digest('base64');
    s.write(
      `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );
    s.setNoDelay(true);
    s.setTimeout(0);
    const now = performance.now(),
      c = {
        s,
        who,
        id: '',
        buf: Buffer.alloc(0),
        part: [],
        partN: 0,
        op: 0,
        met: new Set(),
        t: now,
        seen: now,
        bytes: 1e5,
        many: 200,
      };
    open.add(c);
    c.late = setTimeout(() => end(c, 1008), L.login);
    c.late.unref();
    s.on('data', (d) => c.over || read(c, d));
    s.on('close', () => {
      clearTimeout(c.late);
      c.over = true;
      open.delete(c);
      const k = c.code + ' ' + c.id;
      if (!c.id || seats.get(k) !== c) return;
      seats.delete(k);
      if (c.id === 'host') for (const g of guestsOf(c.code)) news(g, 4, g.n);
      else news(seat(c.code, 'host'), 4, c.n), bye(c);
    });
  }
  const beat = setInterval(() => {
    const now = performance.now();
    for (const c of open)
      if (now - c.seen > L.beat * 3) c.s.destroy();
      else if (c.code && !table.all.has(c.code)) end(c, 1001);
      else put(c, 9, Buffer.alloc(0));
  }, L.beat);
  beat.unref();
  return { upgrade, open, stop: () => (clearInterval(beat), [...open].forEach((c) => c.s.destroy())) };
}
