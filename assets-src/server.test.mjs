// The server: who may see what, room codes, and the relay for homes that cannot connect directly. Everything on 127.0.0.1, with a made-up game.
//   node assets-src/server.test.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Relay } from '../game/js/net/relay.js';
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
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'risky-server-')),
  KEY = 'a-key_for-the-test-0123456789',
  port = 20000 + (process.pid % 20000),
  at = `http://127.0.0.1:${port}`;
for (const [f, t] of Object.entries({
  'index.html': '<p>game</p>',
  'js/a.js': 'export default 1;'.repeat(50),
  'local/index.js': 'export default ["secret"];',
  'local/home.jpg': 'secret picture',
  'art/hoodie.js': 'export default "secret drawing";',
  'local/share.json': JSON.stringify({ url: 'https://friends.example', key: KEY }),
})) {
  fs.mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
  fs.writeFileSync(path.join(root, f), t);
}
const srv = spawn(process.execPath, [process.argv[2] || 'serve.mjs'], {
  env: { ...process.env, ROOT: root, PORT: port, LAN: '' },
  stdio: ['ignore', 'inherit', 'inherit'],
});
/** exactly this path and these headers: fetch() would tidy them up */
const get = (p, headers = {}, method = 'GET', body = '') =>
  new Promise((done) => {
    const q = http.request({ host: '127.0.0.1', port, path: p, method, headers }, (r) => {
      const l = [];
      r.on('data', (c) => l.push(c));
      r.on('end', () => done({ status: r.statusCode, head: r.headers, text: Buffer.concat(l).toString() }));
    });
    q.on('error', () => done({ status: 0, head: {}, text: '' }));
    q.end(body);
  });
const FAR = { host: 'friends.example', 'x-forwarded-for': '203.0.113.7' };
const ask = async (w, b, who = '') => {
  const r = await get(
    '/net/' + w,
    { 'content-type': 'application/json', ...(who && { 'x-forwarded-for': who }) },
    'POST',
    JSON.stringify(b),
  );
  return { status: r.status, ...JSON.parse(r.text || '{}') };
};
try {
  for (let i = 0; i < 100 && !(await get('/')).status; i++) await sleep(50);
  // ---------- private places ----------
  const secret = (r) => /secret|a-key/.test(r.text);
  ok(
    'this computer sees its private places',
    secret(await get('/local/index.js')) && secret(await get('/local/home.jpg')),
  );
  let r = await get('/local/index.js', FAR);
  ok('somebody far away gets an empty list', r.status === 200 && r.text === 'export default [];');
  const ways = ['/local/home.jpg', '/LOCAL/home.jpg', '/local./home.jpg', '/local%20/home.jpg', '/local%2fhome.jpg', '/local%5chome.jpg', '/%6cocal/home.jpg', '//local/home.jpg', '/js/../local/home.jpg', '/js/..%5clocal/home.jpg', '/./local/home.jpg', '/local/home.jpg.', '/local/home.jpg::$DATA', '/local::$INDEX_ALLOCATION/home.jpg', '/local/share.json', '/local/Share.JSON', '/local/share.json.', '/local/']; // prettier-ignore
  const seen = [];
  for (const headers of [FAR, { host: 'friends.example' }, { host: '127.0.0.1', 'x-forwarded-for': '203.0.113.7' }, { host: '127.0.0.1', forwarded: 'for=1' }, { host: 'localhost', via: '1.1 x' }]) // prettier-ignore
    for (const w of ways) if (secret(await get(w, headers))) seen.push(w);
  ok('and no other way of writing it helps', !seen.length, seen.join(' ') || ways.length + ' ways');
  r = await get('/local/home.jpg?key=' + KEY, FAR);
  const cookie = String(r.head['set-cookie'] || '');
  ok('with the key of the invite they see them', secret(r) && /HttpOnly/.test(cookie) && /Secure/.test(cookie));
  ok('and the cookie keeps it', secret(await get('/local/index.js', { ...FAR, cookie: cookie.split(';')[0] })));
  const no = [];
  for (const k of [KEY.slice(1), KEY + 'x', '', KEY.toUpperCase(), '%00']) if (secret(await get('/local/home.jpg?key=' + k, FAR))) no.push(k); // prettier-ignore
  ok(
    'a wrong key does not',
    !no.length && !secret(await get('/local/index.js', { ...FAR, cookie: 'rb_key=nonsense' })),
  );
  const files = [];
  for (const [h, k] of [[{}, ''], [FAR, '?key=' + KEY]]) for (const w of ways.filter((q) => /share/i.test(q))) if (secret(await get(w + k, h))) files.push(w); // prettier-ignore
  ok('nobody ever gets the file with the key', !files.length, files.join(' '));
  r = await get('/invite');
  ok('only this computer may ask for the link', JSON.parse(r.text).key === KEY && !secret(await get('/invite', FAR)) && !secret(await get('/invite?key=' + KEY, FAR))); // prettier-ignore
  const out = [];
  for (const w of ['/../serve.mjs', '/..%2fserve.mjs', '/..%5cserve.mjs', '/js/../../serve.mjs', '/C:/Windows/win.ini', '/%00', '/%zz']) if ((await get(w)).status === 200) out.push(w); // prettier-ignore
  ok('nothing outside the game', !out.length, out.join(' '));
  ok('the test pages are for this computer', (await get('/review.js')).status === 200 && (await get('/review.js', FAR)).status === 404 && (await get('/shot/x', FAR, 'POST', 'x')).status === 405); // prettier-ignore
  r = await get('/js/a.js', { ...FAR, 'accept-encoding': 'gzip' });
  ok('far away it comes packed', r.head['content-encoding'] === 'gzip' && !(await get('/js/a.js', { 'accept-encoding': 'gzip' })).head['content-encoding']); // prettier-ignore
  // ---------- what a phone may keep ----------
  r = await get('/js/a.js', FAR);
  const tag = r.head.etag;
  ok('a phone may keep a file, but asks each time', !!tag && r.head['cache-control'] === 'no-cache');
  r = await get('/js/a.js', { ...FAR, 'if-none-match': tag });
  ok('and is told when what it has is still right', r.status === 304 && !r.text);
  r = await get('/local/home.jpg?key=' + KEY, FAR);
  ok('private things are never kept', r.head['cache-control'] === 'no-store' && !r.head.etag);
  r = await ask('hello', {});
  ok('it says when it is not on the home network', r.open === false && !r.lan.length);
  // private artwork: the same people as for the characters. Everybody else gets an empty module
  const art = (p, h) => get(p, h),
    empty = (q) =>
      q.status === 200 && q.text === 'export default null;' && q.head['content-type'] === 'text/javascript';
  ok('this computer gets the artwork', secret(await art('/art/hoodie.js')));
  ok('the invite key gets it too', secret(await art('/art/hoodie.js?key=' + KEY, FAR)));
  const shown = [];
  for (const p of [
    '/art/hoodie.js',
    '/ART/hoodie.js',
    '//art/hoodie.js',
    '/js/../art/hoodie.js',
    '/%61rt/hoodie.js',
    '/art./hoodie.js',
  ]) {
    const q = await art(p, FAR);
    if (secret(q)) shown.push(p);
  }
  ok('nobody else does, by any way of writing it', !shown.length, shown.join(' '));
  ok('they get an empty module', empty(await art('/art/hoodie.js', FAR)));
  ok('and so does whoever asks for one that is not there', empty(await art('/art/none.js')));

  // ---------- the relay ----------
  const h = await ask('host', {}),
    g1 = await ask('join', { code: h.code }),
    g2 = await ask('join', { code: h.code });
  ok('a code is four letters', /^[A-Z]{4}$/.test(h.code), h.code);
  const links = [],
    H = new Relay(h, at);
  H.onlink = (l) => links.push(l);
  const come = (g) => {
    const R = new Relay(g, at);
    R.onlink = (l) => {
      R.link = l;
      l.got = [];
      l.onpacket = (a) => l.got.push([...a]);
      l.onmessage = (m) => l.got.push(m);
      l.onclose = (w) => (R.lost = w);
    };
    return R;
  };
  const A = come(g1),
    B = come(g2);
  await until(() => A.link && B.link && links.length === 2);
  const [a, b] = [g1, g2].map((g) => links.find((l) => 'g' + l.n === g.id));
  for (const l of [a, b]) (l.got = []), (l.onpacket = (q) => l.got.push([...q])), (l.onmessage = (m) => l.got.push(m));
  A.link.send(new Uint8Array([1, 2, 3]));
  A.link.tell({ t: 'hi', x: 'Ä' });
  A.link.tell(new Uint8Array(30000).fill(7));
  b.send(new Uint8Array([9]));
  await until(() => a.got.length === 3 && B.link.got.length === 1);
  ok('bytes and messages go through, to the right one', a.got[0]?.join() === '1,2,3' && a.got[1]?.x === 'Ä' && a.got[2]?.length === 30000 && B.link.got[0]?.join() === '9' && !b.got.length && !A.link.got.length); // prettier-ignore
  // guest 1 writes the number of guest 2 on what they send
  A.put(0, b.n, new Uint8Array([66]));
  await until(() => a.got.length === 4);
  ok('nobody can speak for somebody else', a.got[3]?.join() === '66' && !b.got.length);
  // somebody who knows the code and an id, but not the key
  const raw = (first) =>
    new Promise((done) => {
      const w = new WebSocket(at.replace('http', 'ws') + '/net/relay');
      w.onopen = () => w.send(first);
      w.onclose = (e) => done(e.code);
      setTimeout(() => done('open'), 2500);
    });
  const codes = [];
  for (const q of [{ ...g1, key: g2.key }, { ...h, key: g1.key }, { code: h.code, id: g1.id }, { ...g1, id: 'host' }, { ...g1, key: '' }, null]) codes.push(await raw(JSON.stringify(q))); // prettier-ignore
  A.link.send(new Uint8Array([5]));
  await until(() => a.got.length === 5);
  ok("nobody gets a place with somebody else's id", codes.every((c) => c === 1008) && a.open && a.got[4]?.join() === '5', codes.join()); // prettier-ignore
  // with the key: they lost the connection and are back
  const A2 = come(g1);
  await until(() => A2.link && links.length === 3);
  ok(
    'who comes back with their key takes their own place',
    !a.open && links[2].n === a.n && (await until(() => A.lost)),
  );
  b.onclose = (w) => (b.lost = w);
  B.link.close();
  ok('leaving is noticed', await until(() => b.lost));
  const strange = await new Promise((done) => {
    const q = http.request({ host: '127.0.0.1', port, path: '/net/relay', headers: { connection: 'Upgrade', upgrade: 'websocket', 'sec-websocket-version': 13, 'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==', origin: 'https://elsewhere.example' } }); // prettier-ignore
    q.on('response', (x) => done(x.statusCode)).on('upgrade', () => done(101)).on('error', () => done(0)).end(); // prettier-ignore
  });
  ok('other sites cannot use it', strange === 403, strange);
  // far too much at once
  const l = links[2];
  let n = 0;
  l.onpacket = () => n++;
  for (let i = 0; i < 6000; i++) A2.ws.send(new Uint8Array(203)); // past the brake in our own page
  await sleep(700);
  A2.link.tell({ t: 'still' });
  l.onmessage = (m) => (l.said = m.t);
  await until(() => l.said || !l.open);
  ok('a flood is thinned out', n > 50 && n < 2500, `${n} of 6000 arrived, ${l.open ? 'still there' : 'cut off'}`);
  H.end();
  ok('when the host goes everybody knows', await until(() => A2.lost));
  // ---------- guessing ----------
  const X = await ask('host', {}),
    tries = async (who, k) => {
      const o = [];
      for (let i = 0; i < k; i++) o.push((await ask('join', { code: 'AAA' + 'ABCDEFGHIJKL'[i] }, who)).status);
      return o;
    };
  const one = await tries('198.51.100.1', 12),
    other = (await ask('join', { code: X.code }, '198.51.100.2')).status;
  ok('guessing is stopped, for the one who guesses', one.filter((s) => s === 404).length === 10 && one[11] === 429 && other === 200, one.join()); // prettier-ignore
  let got = 0;
  for (let i = 0; i < 40; i++) got += (await tries('198.51.100.' + (10 + i), 3)).filter((s) => s === 404).length;
  ok('also when many guess together', got < 85, `${got} of 120 guesses were looked at`);
  ok(
    'and a friend with the right code still gets in',
    (await ask('join', { code: X.code }, '198.51.100.99')).status === 200,
  );
} finally {
  srv.kill();
  await sleep(200);
  fs.rmSync(root, { recursive: true, force: true });
}
console.log(bad ? 'SERVER BROKEN' : 'SERVER OK');
process.exit(bad ? 1 : 0);
