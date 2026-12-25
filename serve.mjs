// Preview server: serves ./game with caching off, and lets people find each other's table (rooms.mjs) and play when their networks allow no
// direct connection (relay.mjs).
//   node serve.mjs          only this computer can reach it
//   node serve.mjs --lan    everybody on your home network can: they open the address it prints
//   node share.mjs          a link for friends far away. Ask before you use it: it opens this computer to the internet
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { rooms } from './rooms.mjs';
import { relay } from './relay.mjs';
const root = path.resolve(process.env.ROOT || 'game'),
  port = +process.env.PORT || 5188,
  lan = process.argv.includes('--lan') || process.env.LAN === '1';
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
};
const homes = () =>
  lan
    ? Object.values(os.networkInterfaces())
        .flat()
        .filter(
          (a) => a.family === 'IPv4' && !a.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address),
        )
        .map((a) => `http://${a.address}:${port}`)
    : [];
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
const table = rooms({ lan: homes, from }),
  bridge = relay(table);
const DEV = /^\/(autoplay|review|review-boot|town-survey|town-shots|walk-page|moves-check|diary)\.js$/;
const server = http.createServer((q, r) => {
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
  if (q.method !== 'GET' && q.method !== 'HEAD') return no(405);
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
  if (!f || (!dev && !own && !inside(f, top))) return no(404);
  fs.stat(f, (e, s) => {
    if (e || !s.isFile()) return no(404);
    const head = {
      'content-type': types[path.extname(f).toLowerCase()] || 'application/octet-stream',
      'cache-control': 'no-store',
      'referrer-policy': 'same-origin', // the key in the link is nobody else's business
    };
    if (guest) head['set-cookie'] = `rb_key=${share()?.key}; Path=/; HttpOnly; Secure; SameSite=Lax`;
    // far away, half the wait is the size
    const small = !home && /\.(js|json|css|html)$/.test(f) && /gzip/.test(q.headers['accept-encoding'] || '');
    if (small) head['content-encoding'] = 'gzip';
    r.writeHead(200, head);
    if (q.method === 'HEAD') return r.end();
    const file = fs.createReadStream(f).on('error', () => r.destroy());
    if (small) file.pipe(zlib.createGzip({ level: 5 })).pipe(r);
    else file.pipe(r);
  });
});
server.on('upgrade', (q, s) => {
  if (q.url.split('?')[0] === '/net/relay') bridge.upgrade(q, s, from(q));
  else s.destroy();
});
server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  if (lan)
    console.log(
      'Risky Business is open to your home network. On another computer, go to:\n  ' +
        (homes().join('\n  ') || 'no network found'),
    );
});
