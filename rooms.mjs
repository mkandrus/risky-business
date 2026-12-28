// Room codes: a tiny post office that lets two browsers find each other. It passes notes between a host and their guests until they are
// connected directly, and then has nothing more to do: no part of a game ever goes through here. Everything is in memory, small, and
// forgotten soon. All requests are POST /net/<what> with JSON.
//
//   host {}                         -> { code, id: 'host', key }
//   join { code }                   -> { code, id: 'g1', key }
//   send { code, id, key, to, m }   -> {}            guests can only write to the host
//   poll { code, id, key }          -> { mail: [{ from, m }] }    waits up to 20 s for something to arrive
//   list { v }                      -> { worlds: [{ code, same, name, place, n, most }] }    same: they have version v as well
//   about { code, id, key, about }  -> {}            what the list says about the open world of this host
//   close { code, id, key }         -> {}
//   lobby { v }                     -> as host or join    the shared world of everybody with this version of the game (version.mjs). Whoever comes
//                                      first opens it, and is its host
//   hello {}                        -> { rooms: true, lan: [addresses], open: to the home network?, near: can other people reach us at all?,
//                                        relay: is there one?, stun: [who tells a browser what it looks like from outside], letters: in a code,
//                                        at: the address for links, or '', rules: the version of the game we hand out, or '' }
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels: no accidental words, and nothing that looks like a number
const LAST = 65000; // guests in the life of one room: the relay writes their number in two bytes
export function rooms(o = {}) {
  const L = {
    rooms: 50,
    own: 50, // open at once from one address
    letters: 4, // in a code. More when strangers can reach us
    guests: 500, // seats handed out in one room are four times this. Whoever comes back takes a new one
    mail: 400, // notes waiting for one person
    note: 12000, // bytes in one request
    idle: 15 * 60e3,
    old: 6 * 3600e3, // the shared world may get older, as long as its host is there
    away: 12e3, // ms without a poll from the host of the shared world: from here on it is given up. The next in line needs about 5 s
    alone: 10e3, // the same when nobody else is there who could go on with it. While a poll is open the host is there
    tidy: 30e3,
    wait: 20000,
    each: 900, // requests from one address in 10 seconds
    guess: 10, // wrong codes from one address in a minute
    guesses: 40, // and from everybody together. A code is short, so this is what keeps strangers out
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
    for (const r of all.values()) if (t - r.used > L.idle || (t - r.born > L.old && !hosted(r))) drop(r);
    for (const [k, v] of seen) if (t - v.t > 60e3) seen.delete(k);
  }, L.tidy);
  sweep.unref?.();
  /** the shared world, and its host is still there. What guests do does not count: they must never keep an abandoned one alive */
  const hosted = (r) =>
    !!r.lastHost && (r.polls > 0 || now() - r.lastHost < (r.about?.n > 1 ? L.away : Math.min(L.alone, L.away)));
  const value = (v, q) => (typeof v === 'function' ? v(q) : v);
  const box = () => ({ key: key(), mail: [], wake: null });
  const count = (who) => {
    const t = now();
    let q = seen.get(who);
    if (!q) {
      if (seen.size > 5000) throw err(503, 'Too busy.');
      seen.set(who, (q = { name: who, t, n: 0, bad: 0, badT: t }));
    }
    if (t - q.t > 10e3) (q.t = t), (q.n = 0);
    if (t - q.badT > 60e3) (q.badT = t), (q.bad = 0);
    if (++q.n > L.each) throw err(429, 'Too many requests. Wait a moment.');
    return q;
  };
  const room = (b) => {
    const r = typeof b.code === 'string' && b.code.length < 12 && all.get(b.code.toUpperCase());
    if (!r) throw err(404, 'There is no room with that code. It may have closed.');
    return r;
  };
  const mine = (b) => {
    const r = room(b),
      x = typeof b.id === 'string' && r.boxes.get(b.id);
    if (!x || !is(b.key, x.key)) throw err(403, 'That is not your seat.');
    r.used = now();
    return [r, x];
  };
  // one shared world for each version of the game: they cannot play with each other. Nothing here waits, so of two who come at the same time
  // one opens it and the other one is their guest
  const versionOf = (b) => (typeof b.v === 'string' ? b.v.slice(0, 24) : ''),
    /** open worlds whose host is still there, the fullest first */
    worlds = () => {
      const l = [...all.values()].filter((r) => r.lastHost);
      for (const r of l) if (!hosted(r)) drop(r);
      return l.filter(hosted).sort((a, b) => (b.about?.n || 1) - (a.about?.n || 1) || a.born - b.born);
    },
    int = (n, most) => (Number.isInteger(n) && n > 0 ? Math.min(n, most) : 0);
  const does = {
    lobby(b, who) {
      const v = versionOf(b),
        free = worlds().find((r) => r.v === v && r.n < LAST && !(r.about && r.about.n >= r.about.most));
      if (free) return does.join({ code: free.code }, who);
      const seat = does.host({}, who);
      Object.assign(all.get(seat.code), { lastHost: now(), v });
      return seat;
    },
    /** every open world, for somebody who wants to choose. Rooms with a code of their own are nobody's business */
    list: (b) => ({
      worlds: worlds()
        .slice(0, 40)
        .map((r) => ({
          code: r.code,
          same: r.v === versionOf(b),
          ...(r.about || { name: '', place: '', n: 1, most: 0 }),
        })),
    }),
    /** the host of an open world says what the list should show */
    about(b) {
      const [r] = mine(b),
        o = b.about || {};
      if (b.id !== 'host' || !r.lastHost) throw err(403, 'Only the host of an open world.');
      r.about = {
        name: typeof o.name === 'string' ? o.name.slice(0, 16) : '',
        place: typeof o.place === 'string' && /^[\w-]{1,40}$/.test(o.place) ? o.place : '',
        n: int(o.n, 99) || 1,
        most: int(o.most, 99),
      };
      return {};
    },
    hello: (b, who, gone, q) => ({
      rooms: true,
      lan: L.lan?.(q) || [],
      open: !!value(L.open, q),
      near: value(L.near, q) !== false,
      relay: L.relay === true,
      stun: L.stun || [],
      letters: L.letters,
      at: L.at || '',
      rules: L.rules?.() || '',
    }),
    host(b, who) {
      if ([...all.values()].filter((r) => r.by === who.name).length >= L.own)
        throw err(429, 'Too many rooms are open.');
      if (all.size >= L.rooms) throw err(503, 'Too many rooms are open here.');
      let code;
      do code = Array.from({ length: L.letters }, () => LETTERS[randomInt(LETTERS.length)]).join('');
      while (all.has(code));
      const x = box();
      all.set(code, { code, by: who.name, born: now(), used: now(), n: 0, boxes: new Map([['host', x]]) });
      return { code, id: 'host', key: x.key };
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
      // the shared world can stay open for days: there the seat that was given away first is given up
      if (r.lastHost && r.boxes.size > L.guests * 4) r.boxes.delete([...r.boxes.keys()].find((k) => k !== 'host'));
      if (r.boxes.size > L.guests * 4 || r.n >= LAST) throw err(429, 'Too many people have tried this room.');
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
      const host = r.lastHost && b.id === 'host';
      if (host) {
        r.lastHost = now();
        r.polls = (r.polls || 0) + 1;
      }
      x.wake?.(); // only one poll at a time
      if (!x.mail.length)
        await new Promise((ok) => {
          const t = setTimeout(ok, L.wait);
          x.wake = () => (clearTimeout(t), ok());
          gone(x.wake);
        });
      x.wake = null;
      if (host) {
        r.lastHost = now();
        r.polls--;
      }
      if (!all.has(r.code)) throw err(404, 'The room has closed.');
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
      answer(200, await does[what](b, who, (f) => r.on('close', f), q));
    } catch (e) {
      answer(e.status || 500, { error: e.status ? e.message : 'Something went wrong.' });
      if (!e.status) console.error(e);
    }
  }
  /** the relay asks: is this really them? Then their room, else null */
  const seat = (b) => {
    try {
      return mine(b)[0];
    } catch {
      return null;
    }
  };
  return { handle, all, seat, stop: () => (clearInterval(sweep), [...all.values()].forEach(drop)) };
}
