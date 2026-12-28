// The server: who may see what, room codes, and the relay for homes that cannot connect directly. Everything on 127.0.0.1, with a made-up game.
//   node assets-src/server.test.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { Relay } from '../game/js/net/relay.js';
import { rooms } from '../rooms.mjs';
import { version } from '../version.mjs';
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
  'index.html': '<head><title>game</title></head><p>game</p>',
  'js/net/lobby.js': "import '../sim.js';\nimport '../../art/hoodie.js';\n",
  'js/sim.js': 'export const g = 9.8;\n',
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
  env: { ...process.env, ROOT: root, PORT: port, LAN: '', NET: '' },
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
  ok('and what else it can do', r.relay === true && r.letters === 4 && Array.isArray(r.stun) && r.at === '');
  // ---------- can anybody else come? ----------
  const link = path.join(root, 'local/share.json'),
    shared = fs.readFileSync(link);
  ok('while there is a link for friends, others can reach us', r.near === true);
  fs.writeFileSync(link, '{}');
  const alone = await ask('hello', {});
  fs.rmSync(link);
  ok('without one only this computer can', alone.near === false && (await ask('hello', {})).near === false);
  ok('but whoever asks from outside has reached us', (await ask('hello', {}, '203.0.113.7')).near === true);
  fs.writeFileSync(link, shared);
  // ---------- which version of the game ----------
  const metas = (t) => [...t.matchAll(/<meta name="rules" content="([\w-]+)">/g)].map((m) => m[1]),
    page = await get('/'),
    v = metas(page.text);
  ok('the page says which version it is, once', v.length === 1 && v[0].length === 12 && page.text.endsWith('<p>game</p>'), v.join()); // prettier-ignore
  ok('the same as the server says', r.rules === v[0] && metas((await get('/index.html', FAR)).text)[0] === v[0]);
  const far = await get('/', FAR),
    keep = { ...FAR, 'if-none-match': far.head.etag };
  ok('a phone that has it need not fetch it again', (await get('/', keep)).status === 304);
  fs.writeFileSync(path.join(root, 'js/a.js'), 'export default 2;');
  fs.writeFileSync(path.join(root, 'art/hoodie.js'), 'export default "another secret drawing";');
  fs.writeFileSync(path.join(root, 'local/index.js'), 'export default ["secret", "more"];');
  await sleep(1100); // it looks once a second
  ok('private things and what has no part in it change nothing', metas((await get('/')).text)[0] === v[0]);
  fs.writeFileSync(path.join(root, 'js/sim.js'), 'export const g = 9.81;\n');
  await sleep(1100);
  const w = await get('/', keep);
  ok('another simulation is another version', w.status === 200 && metas(w.text)[0] !== v[0], metas(w.text).join());
  const two = ['a', 'b'].map((d) => path.join(root, 'local/two', d));
  two.forEach((d, i) => {
    fs.mkdirSync(path.join(d, 'js/net'), { recursive: true });
    fs.mkdirSync(path.join(d, 'data'));
    const text = (t) => t.replaceAll('\n', i ? '\r\n' : '\n');
    fs.writeFileSync(path.join(d, 'js/net/lobby.js'), text("import './room.js';\n// room\n"));
    fs.writeFileSync(path.join(d, 'js/net/room.js'), text('export {};\n'));
    fs.writeFileSync(path.join(d, 'data/town.json'), text('{\n}\n'));
  });
  ok('Windows and a Mac agree', version(two[0]) === version(two[1]), version(two[0]));
  // ---------- the shared world ----------
  const [p, q] = await Promise.all([ask('lobby', { v: 'one' }), ask('lobby', { v: 'one' })]);
  ok('of two who come together one is the host', p.code === q.code && [p.id, q.id].sort().join() === 'g1,host' && p.key !== q.key, [p.id, q.id].join()); // prettier-ignore
  const o = await ask('lobby', { v: 'two' });
  ok('another version has another world', o.id === 'host' && o.code !== p.code);
  const host = p.id === 'host' ? p : q,
    tell = (w, about) => ask('about', { code: w.code, id: 'host', key: w.key, about });
  await tell(host, { name: 'Ada', place: 'bangkok', n: 3, most: 16, junk: 1 });
  let L = (await ask('list', { v: 'two' })).worlds;
  ok('the list shows both, the fullest first', L.length === 2 && L[0].name === 'Ada' && L[0].n === 3 && !L[0].same && L[1].same && !('junk' in L[0]), JSON.stringify(L)); // prettier-ignore
  ok('and nobody else can write in it', (await ask('about', { code: host.code, id: 'g1', key: 'x', about: {} })).status === 403); // prettier-ignore
  const secretRoom = await ask('host', {});
  L = (await ask('list', {})).worlds;
  ok('rooms with a code of their own are not in it', !L.some((w) => w.code === secretRoom.code) && (await tell(secretRoom, { n: 1 })).status === 403); // prettier-ignore
  await tell(host, { name: 'Ada', place: '<b>', n: 16, most: 16 });
  const next = await ask('lobby', { v: 'one' });
  ok('a full world is passed over', next.id === 'host' && next.code !== host.code && (await ask('list', {})).worlds[0].place === ''); // prettier-ignore
  await ask('close', { code: next.code, id: 'host', key: next.key });
  await tell(host, { name: 'Ada', place: 'bangkok', n: 3, most: 16 });
  ok('and a room with a code is neither', ![o.code, p.code].includes((await ask('host', {})).code));
  await ask('close', p.id === 'host' ? p : q);
  const again = await ask('lobby', { v: 'one' });
  ok('when its host leaves, the next one opens it', again.id === 'host' && again.code !== p.code);
  // the same with short times: a world nobody looks after, and one that gets old
  const T = rooms({ away: 300, old: 50, tidy: 40, wait: 100, guests: 1, each: 1e6 }),
    small = http.createServer((q, r) => T.handle(q, r));
  await new Promise((ok) => small.listen(0, '127.0.0.1', ok));
  const say = (what, b) => fetch(`http://127.0.0.1:${small.address().port}/net/${what}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.json()); // prettier-ignore
  const W = await say('lobby', { v: 'x' });
  for (const end = Date.now() + 700; Date.now() < end; ) await say('poll', W);
  const G = await say('lobby', { v: 'x' });
  ok('a world stays as long as its host is there, however old', G.code === W.code && G.id === 'g1');
  for (let i = 0; i < 8; i++) await say('lobby', { v: 'x' });
  ok('and never fills up with those who have left', (await say('lobby', { v: 'x' })).id === 'g10' && T.all.get(W.code).boxes.size <= 6); // prettier-ignore
  // a host whose computer is switched off in the middle of a poll
  {
    const A = rooms({ alone: 200, wait: 3000, each: 1e6 }),
      s = http.createServer((q, r) => A.handle(q, r));
    await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
    const post = (what, b, signal) => fetch(`http://127.0.0.1:${s.address().port}/net/${what}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b), signal }).then((r) => r.json()), // prettier-ignore
      one = await post('lobby', { v: 'x' }),
      off = new AbortController(),
      poll = post('poll', one, off.signal).catch(() => 0);
    await sleep(500);
    ok('a host who listens is there', (await post('list', {})).worlds.length === 1);
    off.abort();
    await poll;
    await sleep(400);
    ok('one who is gone is not', (await post('list', {})).worlds.length === 0 && (await post('lobby', { v: 'x' })).id === 'host'); // prettier-ignore
    A.stop();
    s.close();
  }
  let N = G;
  for (const end = Date.now() + 1500; N.code === W.code && Date.now() < end; await sleep(20))
    N = await say('lobby', { v: 'x' });
  ok('an abandoned one is given up, however many knock', N.id === 'host' && N.code !== W.code);
  small.close();
  T.stop();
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
  // from guest to guest, once both want it
  const ab = A.guest(b.n),
    ba = B.guest(a.n);
  for (const q of [ab, ba]) (q.got = []), (q.onpacket = (x) => q.got.push([...x])), q.knock();
  ok('two guests reach each other without the host', await until(() => ab.open && ba.open));
  ab.send(new Uint8Array([66]));
  await until(() => ba.got.length);
  ok('and the host has no part in it', ba.got.join() === '66' && a.got.length === 3 && !b.got.length);
  // the number of somebody who is not there, and nothing arrives anywhere
  A.put(1, 77, new Uint8Array([67]));
  await sleep(100);
  ok('nobody can speak for somebody else', a.got.length === 3 && !b.got.length && ba.got.length === 1);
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
  await until(() => a.got.length === 4);
  ok("nobody gets a place with somebody else's id", codes.every((c) => c === 1008) && a.open && a.got[3]?.join() === '5', codes.join()); // prettier-ignore
  // with the key: they lost the connection and are back
  const A2 = come(g1);
  await until(() => A2.link && links.length === 3);
  ok(
    'who comes back with their key takes their own place',
    !a.open && links[2].n === a.n && (await until(() => A.lost)),
  );
  b.onclose = (w) => (b.lost = w);
  B.end();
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
