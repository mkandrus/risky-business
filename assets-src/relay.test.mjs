// What somebody meets who does not play but floods, lies or listens: relay.mjs in the real server, on 127.0.0.1. That it carries what it should,
// and the way two guests find each other, is in server.test.mjs.
//   node assets-src/relay.test.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  until = async (f, ms = 4000) => {
    for (const end = Date.now() + ms; !f() && Date.now() < end; ) await sleep(10);
    return !!f();
  };
const port = await new Promise((r) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => r(p));
    });
  }),
  at = `http://127.0.0.1:${port}`,
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'risky-relay-'));
fs.writeFileSync(path.join(root, 'index.html'), 'game');
const srv = spawn(process.execPath, ['serve.mjs'], {
  env: { ...process.env, ROOT: root, PORT: port, LAN: '' },
  stdio: ['ignore', 'inherit', 'inherit'],
});
process.on('exit', () => srv.kill());
const ask = (what, b) =>
  fetch(`${at}/net/${what}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(b),
  }).then((r) => r.json());
/** a line to the relay, by hand: nothing of the game's own page holds it back */
const line = () => {
  const w = new WebSocket(at.replace('http', 'ws') + '/net/relay');
  w.binaryType = 'arraybuffer';
  Object.assign(w, { got: 0, bytes: 0, list: [] });
  w.onmessage = (e) => {
    w.got++;
    w.bytes += e.data.byteLength;
    if (w.list.length < 1000) w.list.push([...new Uint8Array(e.data.slice(0, 8))]);
  };
  w.done = new Promise((r) => (w.onclose = (e) => r(e.code)));
  w.up = new Promise((r) => (w.onopen = r));
  return w;
};
const out = async (w, ms) => (await Promise.race([w.done, sleep(ms).then(() => 'still there')])) !== 'still there',
  sit = async (seat) => {
    const w = line();
    await w.up;
    w.send(JSON.stringify({ code: seat.code, id: seat.id, key: seat.key }));
    w.n = +seat.id.slice(1) || 0;
    await sleep(150);
    return w;
  },
  packet = (n, kind = 0) => Object.assign(new Uint8Array(n), [kind]),
  to = (n, kind, ...more) => new Uint8Array([kind, n >> 8, n & 255, ...more]),
  whose = (a) => a[1] * 256 + a[2],
  said = (w, x) => w.list.filter((a) => a[0] < 3 && a[3] === x);
try {
  for (let i = 0; i < 100 && !(await ask('hello', {}).catch(() => 0)).rooms; i++) await sleep(50);
  const h = await ask('host', {}),
    guest = async () => sit(await ask('join', { code: h.code })),
    host = await sit(h),
    good = await guest();
  // ---------- floods ----------
  const loud = await guest();
  let was = host.bytes;
  for (let i = 0; i < 30000 && loud.readyState === 1; i++) loud.send(packet(100));
  ok('who floods with small ones is out', await out(loud, 4000));
  ok('and little of it arrives', host.bytes - was < 200e3, host.bytes - was + ' of 3000000');
  const big = await guest();
  was = host.bytes;
  for (let i = 0; i < 200 && big.readyState === 1; i++) big.send(packet(32000, 1));
  ok('who floods with big ones is out', await out(big, 4000));
  ok('and little of it arrives', host.bytes - was < 700e3, host.bytes - was + ' of 6400000');
  const large = await guest();
  was = host.bytes;
  large.send(packet(65503, 1));
  ok('the longest message there is gets through', await until(() => host.bytes - was >= 65503));
  large.send(packet(65504, 1));
  ok('a longer one does not', await out(large, 2000));
  // ---------- places ----------
  const thief = line();
  await thief.up;
  thief.send(JSON.stringify({ code: h.code, id: 'host', key: 'x'.repeat(24) }));
  ok('no place without its key', await out(thief, 2000));
  ok('who says nothing has to go', await out(line(), 7000));
  // ---------- from guest to guest ----------
  const g1 = await guest(),
    g2 = await guest(),
    h9 = await ask('host', {}),
    host9 = await sit(h9),
    g9 = await sit(await ask('join', { code: h9.code }));
  was = host.got;
  for (const kind of [0, 1, 2]) g1.send(to(g2.n, kind, 70 + kind));
  await sleep(150);
  ok('from guest to guest, with the number of the sender', [70, 71, 72].every((x, k) => said(g2, x).join() === to(g1.n, k, x).join())); // prettier-ignore
  ok('and the host has no part in it', host.got === was);
  // the numbers in both rooms are the same few: what somebody writes to one must stay in their own room
  const there = [host9, g9].map((w) => w.got);
  for (let n = 0; n < 40; n++) g1.send(to(n, 1, 90));
  await sleep(200);
  ok(
    'nothing gets into another room',
    [host9, g9].every((w, i) => w.got === there[i]),
  );
  ok('once to whom it was for', said(g2, 90).length === 1);
  ok(
    'and whoever is not there is said to be gone',
    g1.list.some((a) => a[0] === 4 && whose(a) === 39),
  );
  // whatever number they write, it is their own that arrives. And nobody can say that somebody came or went
  g1.send(to(g2.n, 1, 91, 0, good.n));
  await sleep(100);
  ok('nobody speaks for somebody else', said(g2, 91).length === 1 && whose(said(g2, 91)[0]) === g1.n);
  const calm = await guest(); // came later: g1 has written to everybody else
  g1.close();
  ok('who was written to hears that they are gone', await until(() => g2.list.some((a) => a[0] === 4 && whose(a) === g1.n))); // prettier-ignore
  ok('and who was not hears nothing', !calm.list.some((a) => a[0] === 4));
  const liar = await guest();
  liar.send(to(g2.n, 4, 0));
  ok('who plays the server is out', await out(liar, 2000));
  const noisy = await guest(),
    much = new Uint8Array(100);
  much.set(to(g2.n, 0));
  was = g2.bytes;
  for (let i = 0; i < 30000 && noisy.readyState === 1; i++) noisy.send(much);
  ok('who floods a guest is out', await out(noisy, 4000));
  ok('and that guest is still there', g2.readyState === 1 && g2.bytes - was < 200e3, g2.bytes - was);
  for (const w of [g2, g9, host9]) w.close();
  // ---------- only so many lines from one address that have not said who they are ----------
  const many = Array.from({ length: 40 }, line);
  await until(() => !many.some((w) => w.readyState === 0));
  const open = many.filter((w) => w.readyState === 1).length;
  ok('only so many lines from one address', open > 10 && open <= 24, open + ' of 40');
  many.forEach((w) => w.close());
  // ---------- and through all of it, the one who only plays ----------
  was = host.got;
  for (let i = 0; i < 60; i++) good.send(packet(60)), await sleep(16);
  await sleep(200);
  ok('the others play on', good.readyState === 1 && host.readyState === 1 && host.got - was >= 60, host.got - was);
} finally {
  srv.kill();
  await sleep(200);
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(bad ? 'RELAY BROKEN' : 'RELAY OK');
process.exit(bad ? 1 : 0);
