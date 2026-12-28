// Preview server: serves ./game with caching off, and lets people find each other's table (rooms.mjs) and play when their networks allow no
// direct connection (relay.mjs).
//   node serve.mjs          only this computer can reach it
//   node serve.mjs --lan    everybody on your home network can: they open the address it prints
//   node serve.mjs --living the same, opens the room page in your browser and keeps a Mac awake. "Living room.command" does this
//   node online.mjs         something else: the online server, for friends who each run the game on their own computer
//   node share.mjs          a link for friends far away. Ask before you use it: it opens this computer to the internet
import http from 'node:http';
import https from 'node:https';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { Readable } from 'node:stream';
import { spawn } from 'node:child_process';
import { addresses, homely } from './lan.mjs';
import { certificate, slowOnHttp } from './secure.mjs';
import { rooms } from './rooms.mjs';
import { relay } from './relay.mjs';
import { stamp, version } from './version.mjs';
import { characters } from './characters.mjs';
const root = path.resolve(process.env.ROOT || 'game'),
  port = +process.env.PORT || 5188,
  living = process.argv.includes('--living'),
  lan = living || process.argv.includes('--lan') || process.env.LAN === '1';
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
};
const homes = () => (lan ? addresses(os.networkInterfaces()).map((a) => `http://${a}:${port}`) : []);
// ---------- who is asking ----------
const near = (q) => /^(127\.|::1$|::ffff:127\.)/.test(q.socket.remoteAddress || '');
/** is it a browser on this very computer? Behind a tunnel or a proxy it isn't, though the connection comes from here: those change the host or say who they ask for */
const here = (q) =>
  near(q) &&
  /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(q.headers.host || '') &&
  !['x-forwarded-for', 'x-forwarded-host', 'x-real-ip', 'forwarded', 'cf-connecting-ip', 'via'].some(
    (h) => q.headers[h],
  );
/** the address somebody really has. Only a tunnel on this computer is believed when it says so, and only the last name on the list: that one it wrote itself */
const from = (q) =>
  (near(q) &&
    String(q.headers['x-forwarded-for'] || '')
      .split(',')
      .pop()
      .trim()) ||
  q.socket.remoteAddress ||
  '?';
// Somebody invited to a private place: share.mjs writes { url, key }. The link carries the key, a cookie keeps it for the rest
const share = () => {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, 'local/share.json'), 'utf8'));
  } catch {
    return null;
  }
};
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const invited = (q) => {
  const key = share()?.key,
    given =
      new URLSearchParams(q.url.split('?')[1] || '').get('key') ||
      /(?:^|;\s*)rb_key=([\w-]+)/.exec(q.headers.cookie || '')?.[1];
  return typeof key === 'string' && !!(key && given && /^[\w-]+$/.test(given) && same(key, given));
};
/** the file somebody asks for, by its real name: on Windows "local./x" and "LOCAL/x" are local/x too, and a link can lead anywhere */
const real = (f) => {
  try {
    return fs.realpathSync.native(f);
  } catch {
    return null;
  }
};
const inside = (f, dir) => f === dir || f.startsWith(dir + path.sep);
/** can anybody but this computer reach us? If not, a page here plays online through the online server (online.mjs) instead: nobody could come to
 *  a room of ours. NET=here says yes anyway, for trying things out with two tabs */
const reached = (q) => {
  if (lan || process.env.NET === 'here' || !here(q)) return true;
  const s = share();
  return typeof s?.key === 'string' && /^https?:\/\//.test(s.url);
};
const rules = () => version(root);
const table = rooms({ lan: homes, open: lan, near: reached, relay: true, letters: 4, rules, from }),
  bridge = relay(table);
const DEV = /^\/(autoplay|review|review-boot|town-survey|town-shots|walk-page|moves-check|diary|colours)\.js$/;
const people = characters(process.env.CHARACTERS || path.join(import.meta.dirname, 'characters.json'));
const LOG = path.join(import.meta.dirname, 'speed.log');
let safe = null; // the same again over https, one port up, once it runs. Only for the home network
const answer = (q, r) => {
  const no = (n) => (r.writeHead(n), r.end());
  if (q.url.startsWith('/net/')) return void table.handle(q, r);
  const home = here(q),
    guest = !home && invited(q);
  // the review sheets (assets-src/review.js) save themselves here; only this computer can reach it
  if (q.method === 'POST' && q.url.startsWith('/shot/') && home) {
    const n = q.url.slice(6).replace(/[^\w-]/g, ''),
      b = [];
    q.on('data', (d) => b.push(d));
    q.on('end', () => {
      fs.mkdirSync('previews/review', { recursive: true });
      fs.writeFileSync(`previews/review/${n}.jpg`, Buffer.concat(b));
      r.end('ok');
    });
    return;
  }
  // the speed panel (game/js/speed.js) of a phone at home: its numbers are kept in speed.log, next to this file. Never from a tunnel, and never much
  if (
    q.method === 'POST' &&
    q.url === '/speed' &&
    lan &&
    !q.headers['x-forwarded-for'] &&
    !q.headers['cf-connecting-ip']
  ) {
    if (!/^application\/json/.test(q.headers['content-type'] || '')) return no(415);
    let b = '';
    q.setEncoding('utf8');
    q.on('data', (d) => {
      b += d;
      if (b.length > 4000) q.destroy();
    });
    q.on('end', () => {
      try {
        const { on, size, text } = JSON.parse(b),
          clean = (s) => String(s).replace(/[^\x20-\x7e\n]/g, '');
        if ((fs.statSync(LOG, { throwIfNoEntry: false })?.size || 0) < 2e6)
          fs.appendFileSync(
            LOG,
            `--- ${new Date().toISOString()} ${from(q)} ${clean(size)} ${clean(on)}\n${clean(text)}\n`,
          );
        no(204);
      } catch {
        no(400);
      }
    });
    return;
  }
  // the home network under its own address, not through a tunnel
  const family = () =>
    lan &&
    !q.headers['x-forwarded-for'] &&
    !q.headers['cf-connecting-ip'] &&
    homely((q.headers.host || '').replace(/:\d+$/, ''));
  // who people made: for this computer, for the home network and for whoever has the invite key
  if (q.url === '/characters') return home || guest || family() ? people(q, r) : no(404);
  if (q.method !== 'GET' && q.method !== 'HEAD') return no(405);
  // an iPhone goes to the https door, with everything that was behind the address
  const at = /^([\d.]+):\d+$/.exec(q.headers.host || '')?.[1];
  if (
    safe &&
    !q.socket.encrypted &&
    at &&
    homely(at) &&
    /^\/(index\.html)?(\?|$)/.test(q.url) &&
    slowOnHttp(q.headers['user-agent'])
  ) {
    r.writeHead(302, { location: `https://${at}:${port + 1}${q.url}`, 'cache-control': 'no-store' });
    return r.end();
  }
  let u;
  try {
    u = decodeURIComponent(q.url.split('?')[0]);
  } catch {
    return no(400);
  }
  if (u.includes('\0')) return no(400);
  // the lobby asks for the link it should hand out. Only this computer may know
  if (u === '/invite') {
    if (!home) return no(404);
    const { url, key } = share() || {};
    r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return r.end(JSON.stringify(url && key ? { url, key } : {}));
  }
  const dev = DEV.test(u) && home,
    top = real(root) || root,
    f = real(dev ? path.resolve('assets-src' + u) : path.join(root, u.replace(/\/$/, '/index.html')));
  // private places (game/local): for this computer and for whoever has the invite key. Everybody else gets an empty list
  const hidden = real(path.join(root, 'local')) || path.join(top, 'local'),
    own = /^\/+local([\\/]|$)/i.test(u) || (f && inside(f, hidden));
  if (own && (!(home || guest) || !f || /share\.json$/i.test(f))) {
    if (!/^\/local\/index\.js$/i.test(u)) return no(404);
    r.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
    return r.end('export default [];');
  }
  // private artwork (game/art), if this computer has any: for the same people as /characters. Everybody else, and a computer without it,
  // gets an empty module
  const drawn = real(path.join(root, 'art')) || path.join(top, 'art'),
    art = /^\/+art([\\/]|$)/i.test(u) || (f && inside(f, drawn));
  if (art && (!(home || guest || family()) || !f)) {
    if (!/^\/art\/[\w-]+\.js$/i.test(u)) return no(404);
    r.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
    return r.end('export default null;');
  }
  if (!f || (!dev && !own && !inside(f, top))) return no(404);
  fs.stat(f, (e, s) => {
    if (e || !s.isFile()) return no(404);
    const head = {
      'content-type': types[path.extname(f).toLowerCase()] || 'application/octet-stream',
      'cache-control': 'no-store',
      'referrer-policy': 'same-origin', // the key in the link is nobody else's business
    };
    // the first page says which version of the game it is
    const first = f === path.join(top, 'index.html'),
      which = first ? rules() : '';
    if (guest) head['set-cookie'] = `rb_key=${share()?.key}; Path=/; HttpOnly; Secure; SameSite=Lax`;
    // somebody else's phone may keep what it has fetched, but asks every time whether it is still the newest. Never private things
    if (!home && !own && !art) {
      head['cache-control'] = 'no-cache';
      head.etag = `W/"${s.size.toString(36)}-${Math.floor(s.mtimeMs).toString(36)}${which && '-' + which}"`;
      if (q.headers['if-none-match'] === head.etag) {
        r.writeHead(304, head);
        return r.end();
      }
    }
    // far away, half the wait is the size
    const small = !home && /\.(js|json|css|html)$/.test(f) && /gzip/.test(q.headers['accept-encoding'] || '');
    if (small) head['content-encoding'] = 'gzip';
    let page = null;
    if (first)
      try {
        page = stamp(fs.readFileSync(f, 'utf8'), which);
      } catch {
        return no(404);
      }
    r.writeHead(200, head);
    if (q.method === 'HEAD') return r.end();
    const file = (page === null ? fs.createReadStream(f) : Readable.from([Buffer.from(page)])).on('error', () =>
      r.destroy(),
    );
    if (small) file.pipe(zlib.createGzip({ level: 5 })).pipe(r);
    else file.pipe(r);
  });
};
const upgrade = (q, s) => {
  if (q.url.split('?')[0] === '/net/relay') bridge.upgrade(q, s, from(q));
  else s.destroy();
};
const server = http.createServer(answer).on('upgrade', upgrade);
/** see secure.mjs: without this an iPhone is far too slow */
function secure() {
  const ips = addresses(os.networkInterfaces()),
    c = ips.length && certificate(path.join(import.meta.dirname, 'home-cert'), ips);
  if (!c) return console.log('No https today (openssl is missing), so iPhones will be slow.\n');
  const s = https.createServer(c, answer).on('upgrade', upgrade);
  s.on('error', () => console.log(`Port ${port + 1} is taken, so there is no https and iPhones will be slow.\n`));
  s.listen(port + 1, '0.0.0.0', () => (safe = s));
}
const addr = `http://localhost:${port}`;
/** show the room page in the browser of this computer */
function show() {
  const [cmd, args] =
    process.platform === 'darwin'
      ? ['open', [`${addr}/?living`]]
      : process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '', `${addr}/?living`]]
        : ['xdg-open', [`${addr}/?living`]];
  if (!process.env.NO_OPEN) spawn(cmd, args, { stdio: 'ignore' }).on('error', () => {});
}
/** is one of these already running on this port? Its answer to hello, or null. A Mac would let a second one start beside it */
const running = () =>
  fetch(`http://127.0.0.1:${port}/net/hello`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{}',
    signal: AbortSignal.timeout(1500),
  }).then(
    (r) => r.json(),
    () => null,
  );
function listen() {
  server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
    setTimeout(rules, 200).unref(); // the first time takes most of a second, so better before somebody asks
    if (!lan) return;
    secure();
    const l = homes();
    console.log(
      l.length
        ? `\nRisky Business is open to your home network.\n\n  On this computer:  ${addr}\n  On phones:         ${l.join('\n                     ')}\n`
        : '\nNo home network found. Join a Wi-Fi network, then start this again.\n',
    );
    console.log('If the Mac asks whether "node" may accept incoming connections, say Allow.');
    console.log('Phones must be on the same Wi-Fi, not a guest network.');
    console.log('An iPhone warns once that the page is not private: choose Show Details, then visit this website.');
    console.log('It only means that this computer made its own certificate.');
    console.log('Leave this window open while you play. Close it to stop.\n');
    if (!living) return;
    // or the computer goes to sleep in the middle of a game. Ends with us
    if (process.platform === 'darwin')
      spawn('caffeinate', ['-dims', '-w', String(process.pid)], { stdio: 'ignore' }).on('error', () => {});
    show();
  });
}
server.on('error', (e) => {
  console.log(e.code === 'EADDRINUSE' ? `Something else is already using port ${port}. Close it and try again.` : e);
  process.exit(1);
});
if (!living) listen();
else
  running().then((is) => {
    if (!is) return listen();
    if (is.open) {
      console.log('It is already running for the living room. Opening the page.');
      return show();
    }
    console.log(`\nThe game is already running on port ${port}, but only for this computer, so phones can't reach it.`);
    console.log('Close the other Terminal window (or stop that server), then start this again.\n');
    process.exitCode = 1;
  });
