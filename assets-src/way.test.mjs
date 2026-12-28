// Two ways between the same two people (net/way.js): straight, and through the server. The straight one opens late, goes dumb, comes back and
// breaks, and nothing that was said may be missing, double or in the wrong order. Faster than real time, nothing leaves this computer.
//   node assets-src/way.test.mjs
import { Way } from '../game/js/net/way.js';
import { BadNet } from '../game/js/net/transport.js';
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
let now = 1000;
const clock = () => now,
  near = new BadNet({ ping: 40, jitter: 8, loss: 2, seed: 3 }, clock),
  far = new BadNet({ ping: 150, jitter: 20, seed: 4 }, clock);
/** a pretend straight connection. sky.open: does it come about at all? */
const sky = { open: false, ends: null, tries: 0 };
const pending = new Map();
const make = (first) => async (signal) => {
  const l = { open: false, onopen() {}, onclose() {}, onmessage() {}, onpacket() {}, send() {}, tell() {}, close() {} };
  const join = (e) => {
    Object.assign(l, { open: true, send: e.send, tell: e.tell, close: e.close });
    e.onmessage = (m) => l.onmessage(m);
    e.onpacket = (a) => l.onpacket(a);
    e.onclose = (w) => l.onclose(w);
    l.onopen();
  };
  l.call = async () => {
    sky.tries++;
    const id = sky.tries;
    if (!sky.open) return;
    sky.ends = near.pair();
    pending.set(id, sky.ends);
    signal({ offer: id });
  };
  l.hear = async (m) => {
    const e = pending.get(m.offer || m.answer);
    if (!e) return;
    if (m.offer) signal({ answer: m.offer });
    join(e[first ? 0 : 1]);
  };
  return l;
};
const got = { a: [], b: [] },
  post = [],
  A = new Way({ first: true, make: make(true), clock, signal: (m) => post.push([1, m]) }),
  B = new Way({ make: make(false), clock, signal: (m) => post.push([0, m]) });
A.onmessage = (m) => got.a.push(m);
B.onmessage = (m) => got.b.push(m);
let fast = 0;
B.onpacket = () => fast++;
let said = 0;
const run = async (sec, talk = true) => {
  for (const end = now + sec * 1000; now < end; now += 10) {
    near.pump();
    far.pump();
    for (const [to, m] of post.splice(0)) (to ? B : A).hear(m);
    if (now % 50 === 0) A.tick(), B.tick();
    if (talk && now % 40 === 0) {
      const n = said++;
      A.tell(n % 5 ? { t: 'n', n } : new Uint8Array([n >> 8, n & 255]));
      B.tell({ t: 'n', n });
      A.send(new Uint8Array([1]));
    }
    for (let i = 0; i < 6; i++) await null;
  }
};
const num = (m) => (m instanceof Uint8Array ? m[0] * 256 + m[1] : m.n),
  whole = (l) => l.length === said && l.every((m, i) => num(m) === i);
/** a pretend link only tells the other end that it was closed. A broken wire is noticed at both */
const cut = ([a, b]) => (a.close(), a.onclose('closed'), b.close(), b.onclose('closed'));
let wire = far.pair();
A.add(wire[0], true);
B.add(wire[1], true);
await run(4);
ok('through the server first', A.open && B.open && A.far && B.far);
sky.open = true;
await run(30);
ok('and straight once that opens', !A.far && !B.far, `${sky.tries} tries`);
sky.ends[0].stuck = true;
await run(4);
ok('it goes dumb: back through the server', A.far && B.far);
sky.ends[0].stuck = false;
await run(12);
ok('it comes back: straight again', !A.far && !B.far);
cut(sky.ends);
await run(2);
ok('it breaks: through the server', A.far && B.far && A.open && B.open);
await run(20);
ok('and a new one is found', !A.far && !B.far);
cut(wire);
await run(1);
const f0 = fast;
wire = far.pair();
A.add(wire[0], true);
B.add(wire[1], true);
await run(3);
ok('the server going away and coming back is not noticed', !A.far && fast - f0 > 60);
await run(3, false);
ok('everything arrived once, in order', whole(got.a) && whole(got.b), `${said} each way, ${A.moves + B.moves} changes`);
let end = '';
B.onclose = (w) => (end = w);
A.close();
await run(1, false);
ok('a goodbye is one', !!end && B.over, end);
console.log(bad ? 'WAY BROKEN' : 'WAY OK');
process.exit(bad ? 1 : 0);
