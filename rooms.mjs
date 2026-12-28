// Room codes: a tiny post office that lets two browsers find each other. It passes notes between a host and their guests until they are
// connected directly, and then has nothing more to do: no part of a game ever goes through here. Everything is in memory, small, and
// forgotten soon. All requests are POST /net/<what> with JSON.
//
//   host {}                         -> { code, id: 'host', key }
//   join { code }                   -> { code, id: 'g1', key }
//   send { code, id, key, to, m }   -> {}            guests can only write to the host
//   poll { code, id, key }          -> { mail: [{ from, m }] }    waits up to 20 s for something to arrive
//   close { code, id, key }         -> {}            hello {} -> { rooms: true, lan: [addresses], open: to the home network? }
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels: no accidental words, and nothing that looks like a number
export function rooms(o = {}) {
  const L = {
    rooms: 50,
    guests: 32,
    mail: 160, // notes waiting for one person
    note: 12000, // bytes in one request
    idle: 15 * 60e3,
    old: 6 * 3600e3,
    wait: 20000,
    each: 450, // requests from one address in 10 seconds
    guess: 10, // wrong codes from one address in a minute
    guesses: 40, // and from everybody together. A code has only four letters, so this is what keeps strangers out
    from: (q) => q.socket.remoteAddress || '?', // who asks
    ...o,
  };
  const all = new Map(),
    seen = new Map(),
    wrong = { t: 0, n: 0 },
    now = () => Date.now();
  const key = () => randomBytes(18).toString('base64url'),
    is = (a, b) => typeof a === 'string' && a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
  const err = (status, error) => Object.assign(new Error(error), { status });
  const drop = (r) => {
    all.delete(r.code);
    for (const b of r.boxes.values()) b.wake?.();
  };
  const sweep = setInterval(() => {
    const t = now();
    for (const r of all.values()) if (t - r.used > L.idle || t - r.born > L.old) drop(r);
    for (const [k, v] of seen) if (t - v.t > 60e3) seen.delete(k);
  }, 30e3);
  sweep.unref?.();
  const box = () => ({ key: key(), mail: [], wake: null });
  const count = (who) => {
    const t = now();
    let q = seen.get(who);
    if (!q) {
      if (seen.size > 5000) throw err(503, 'Too busy.');
      seen.set(who, (q = { t, n: 0, bad: 0, badT: t }));
    }
    if (t - q.t > 10e3) (q.t = t), (q.n = 0);
    if (t - q.badT > 60e3) (q.badT = t), (q.bad = 0);
    if (++q.n > L.each) throw err(429, 'Too many requests. Wait a moment.');
    return q;
  };
  const room = (b) => {
    const r = typeof b.code === 'string' && b.code.length < 12 && all.get(b.code.toUpperCase());
    if (!r) throw err(404, 'There is no table with that code. It may have closed.');
    return r;
  };
  const mine = (b) => {
    const r = room(b),
      x = typeof b.id === 'string' && r.boxes.get(b.id);
    if (!x || !is(b.key, x.key)) throw err(403, 'That is not your seat.');
    r.used = now();
    return [r, x];
  };
  const does = {
    hello: () => ({ rooms: true, lan: L.lan?.() || [], open: !!L.open }),
    host() {
      if (all.size >= L.rooms) throw err(503, 'Too many tables are open here.');
      let code;
      do code = Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
      while (all.has(code));
      const b = box();
      all.set(code, { code, born: now(), used: now(), n: 0, boxes: new Map([['host', b]]) });
      return { code, id: 'host', key: b.key };
    },
    join(b, who) {
      let r;
      if (now() - wrong.t > 60e3) (wrong.t = now()), (wrong.n = 0);
      // when many are guessing, whoever is wrong once has to wait. Somebody who types the right code at once still gets in
      if (who.bad >= L.guess || (who.bad && wrong.n >= L.guesses))
        throw err(429, 'Too many wrong codes. Wait a minute.');
      try {
        r = room(b);
      } catch (e) {
        who.bad++;
        wrong.n++;
        throw e;
      }
      if (r.boxes.size > L.guests * 4) throw err(429, 'Too many people have tried this table.');
      const id = 'g' + ++r.n,
        x = box();
      r.boxes.set(id, x);
      r.used = now();
      return { code: r.code, id, key: x.key };
    },
    send(b) {
      const [r] = mine(b),
        to = b.id === 'host' ? r.boxes.get(b.to) : b.to === 'host' && r.boxes.get('host');
      if (!to || !b.m || typeof b.m !== 'object') throw err(400, 'Nobody to send that to.');
      if (to.mail.length >= L.mail) throw err(429, 'Their letterbox is full.');
      to.mail.push({ from: b.id, m: b.m });
      to.wake?.();
      return {};
    },
    async poll(b, who, gone) {
      const [r, x] = mine(b);
      x.wake?.(); // only one poll at a time
      if (!x.mail.length)
        await new Promise((ok) => {
          const t = setTimeout(ok, L.wait);
          x.wake = () => (clearTimeout(t), ok());
          gone(x.wake);
        });
      x.wake = null;
      if (!all.has(r.code)) throw err(404, 'The table has closed.');
      return { mail: x.mail.splice(0) };
    },
    close(b) {
      const [r] = mine(b);
      if (b.id === 'host') drop(r);
      else r.boxes.delete(b.id);
      return {};
    },
  };
  /** answers a request under /net/ */
  async function handle(q, r) {
    const answer = (status, o) => {
      if (r.headersSent || r.destroyed) return;
      r.writeHead(status, {
        'content-type': 'application/json',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      });
      r.end(JSON.stringify(o));
    };
    try {
      const what = q.url.slice(5).split('?')[0];
      if (q.method !== 'POST' || !Object.hasOwn(does, what)) throw err(404, 'No such thing.');
      // only our own pages may ask: other sites cannot send JSON here without the browser naming them
      if (!/^application\/json\b/.test(q.headers['content-type'] || '')) throw err(415, 'JSON only.');
      const from = q.headers.origin;
      if (from) {
        let h = '';
        try {
          h = new URL(from).host;
        } catch {}
        if (h !== q.headers.host) throw err(403, 'Not from this page.');
      }
      const who = count(L.from(q));
      let n = 0;
      const l = [];
      for await (const c of q) {
        if ((n += c.length) > L.note) throw err(413, 'Too long.');
        l.push(c);
      }
      let b;
      try {
        b = JSON.parse(Buffer.concat(l).toString('utf8') || '{}');
      } catch {
        throw err(400, 'That is not JSON.');
      }
      if (!b || typeof b !== 'object' || Array.isArray(b)) throw err(400, 'That is not JSON.');
      answer(200, await does[what](b, who, (f) => r.on('close', f)));
    } catch (e) {
      answer(e.status || 500, { error: e.status ? e.message : 'Something went wrong.' });
      if (!e.status) console.error(e);
    }
  }
  /** the relay asks: is this really them? Then their table, else null */
  const seat = (b) => {
    try {
      return mine(b)[0];
    } catch {
      return null;
    }
  };
  return { handle, all, seat, stop: () => (clearInterval(sweep), [...all.values()].forEach(drop)) };
}
