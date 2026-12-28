// The online server (online.mjs) without its tunnel: which pages may ask, that it hands out nothing, the shared world, and the relay. Only on
// this computer: nothing is opened to the internet, and nobody is told.
//   node assets-src/online.test.mjs
import { spawn } from 'node:child_process';
import http from 'node:http';
import net from 'node:net';
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = await new Promise((r) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => {
    const p = s.address().port;
    s.close(() => r(p));
  });
});
const srv = spawn(process.execPath, ['online.mjs', '--local'], {
  env: { ...process.env, PORT: port, ALSO: 'https://also.example' },
  stdio: ['ignore', 'inherit', 'inherit'],
});
process.on('exit', () => srv.kill());
const HOME = 'http://127.0.0.1:5218';
/** exactly these headers: a browser would not let us lie about the page */
const get = (p, headers = {}, method = 'GET', body = '') =>
  new Promise((done) => {
    const q = http.request({ host: '127.0.0.1', port, path: p, method, headers }, (r) => {
      const l = [];
      r.on('data', (c) => l.push(c));
      r.on('end', () => done({ status: r.statusCode, head: r.headers, text: Buffer.concat(l).toString() }));
    });
    q.on('upgrade', (r, s) => (s.destroy(), done({ status: 101, head: {}, text: '' })));
    q.on('error', () => done({ status: 0, head: {}, text: '' }));
    q.end(body);
  });
const ask = async (what, b, who = '203.0.113.7', origin = HOME) => {
  const r = await get('/net/' + what, { origin, 'content-type': 'application/json', 'cf-connecting-ip': who }, 'POST', JSON.stringify(b)); // prettier-ignore
  return { status: r.status, allow: r.head['access-control-allow-origin'], ...JSON.parse(r.text || '{}') };
};
try {
  for (let i = 0; i < 100 && !(await ask('hello', {})).rooms; i++) await sleep(50);
  const h = await ask('hello', {});
  ok(
    'it says what it can do',
    h.relay && h.near && h.letters === 5 && h.stun.length === 2 && !h.lan.length && !h.rules,
  );
  // ---------- which pages may ask ----------
  const yes = ['http://localhost', 'http://localhost:5188', 'http://127.0.0.1:5218', 'http://[::1]:5190', 'http://192.168.1.20:5218', 'https://192.168.1.20:5219', 'http://10.0.0.7:5218', 'http://172.16.4.4:5218', 'http://172.31.4.4:5218', 'https://mkandrus.github.io', 'https://also.example']; // prettier-ignore
  const no = ['', 'null', 'https://elsewhere.example', 'http://mkandrus.github.io', 'https://mkandrus.github.io.elsewhere.example', 'https://other.github.io', 'http://localhost.elsewhere.example:5188', 'http://192.168.1.elsewhere.example', 'http://10.0.0.7.elsewhere.example', 'http://172.15.0.1', 'http://172.32.0.1', 'http://8.8.8.8', 'http://a@localhost:5188', 'http://localhost:5188/', 'file://']; // prettier-ignore
  const shut = [],
    through = [];
  for (const o of yes) {
    const r = await ask('hello', {}, undefined, o);
    if (r.status !== 200 || r.allow !== o) shut.push(o);
  }
  ok('the game may ask, wherever it runs', !shut.length, shut.join(' ') || yes.length + ' pages');
  for (const o of no) {
    const r = await ask('hello', {}, undefined, o);
    if (r.status !== 403 || r.allow) through.push(o);
  }
  ok('and nobody else', !through.length, through.join(' ') || no.length + ' pages');
  ok('not even without saying who', (await get('/net/hello', { 'content-type': 'application/json' }, 'POST', '{}')).status === 403); // prettier-ignore
  const pre = { 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' };
  let r = await get('/net/lobby', { ...pre, origin: HOME }, 'OPTIONS');
  ok('the browser asks first and is told yes', r.status === 204 && r.head['access-control-allow-origin'] === HOME && /content-type/.test(r.head['access-control-allow-headers']) && /POST/.test(r.head['access-control-allow-methods'])); // prettier-ignore
  r = await get('/net/lobby', { ...pre, origin: 'https://elsewhere.example' }, 'OPTIONS');
  ok('or no', r.status === 403 && !r.head['access-control-allow-origin']);
  // ---------- no files ----------
  const out = [];
  for (const p of ['/', '/index.html', '/online.mjs', '/game/index.html', '/net/../online.mjs', '/net/', '/net/..%2fonline.mjs', '/invite', '/characters', '/local/index.js', '/.git/config']) // prettier-ignore
    for (const m of ['GET', 'POST'])
      if ((await get(p, { origin: HOME, 'content-type': 'application/json' }, m)).status !== 404) out.push(m + ' ' + p);
  ok('it hands out no files', !out.length, out.join(' '));
  // ---------- the shared world ----------
  const [a, b] = await Promise.all([ask('lobby', { v: 'one' }, '203.0.113.1'), ask('lobby', { v: 'one' }, '203.0.113.2')]); // prettier-ignore
  ok('two from different homes land in the same world', a.code === b.code && [a.id, b.id].sort().join() === 'g1,host' && /^[A-Z]{5}$/.test(a.code), a.code); // prettier-ignore
  ok('and somebody with another version does not', (await ask('lobby', { v: 'two' }, '203.0.113.3')).code !== a.code);
  const open = [];
  for (let i = 0; i < 10; i++) open.push((await ask('host', {}, '2001:db8:1:2::' + (i + 1))).status);
  ok('only so many rooms for one home', open.join() === '200,200,200,200,200,200,200,200,429,429', open.join());
  // ---------- the relay ----------
  const up = (p, origin) => get(p, { connection: 'Upgrade', upgrade: 'websocket', 'sec-websocket-version': 13, 'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==', ...(origin && { origin }) }); // prettier-ignore
  ok('the game gets to the relay', (await up('/net/relay', HOME)).status === 101 && (await up('/net/relay', 'https://mkandrus.github.io')).status === 101); // prettier-ignore
  ok('and nobody else does', !(await up('/net/relay', 'https://elsewhere.example')).status && !(await up('/net/relay')).status && !(await up('/net/other', HOME)).status); // prettier-ignore
} finally {
  srv.kill();
  await sleep(100);
}
console.log(bad ? 'ONLINE BROKEN' : 'ONLINE OK');
process.exit(bad ? 1 : 0);
