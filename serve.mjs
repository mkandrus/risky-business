// Local preview server: serves ./game with caching off, plus a zero-dependency WebSocket room relay on /ws
// for local two-tab testing or sharing a match straight from your Mac via a quick tunnel.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(process.env.ROOT || 'game');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
};

// Minimal RFC 6455 WebSocket room relay (no npm dependencies)
const rooms = new Map();
const wsFrame = (str) => {
  const data = Buffer.from(str);
  const len = data.length;
  let head;
  if (len < 126) head = Buffer.from([0x81, len]);
  else if (len < 65536) {
    head = Buffer.alloc(4);
    head[0] = 0x81;
    head[1] = 126;
    head.writeUInt16BE(len, 2);
  } else {
    head = Buffer.alloc(10);
    head[0] = 0x81;
    head[1] = 127;
    head.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([head, data]);
};

// Is it a browser on this very computer? Behind a tunnel or a proxy it isn't: those change the host or say who they ask for
const fromHere = (q) =>
  /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(q.headers.host || '') &&
  !['x-forwarded-for', 'x-forwarded-host', 'x-real-ip', 'forwarded', 'cf-connecting-ip', 'via'].some(
    (h) => q.headers[h],
  );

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
  return !!(key && given && /^[\w-]+$/.test(given) && same(key, given));
};

const server = http.createServer((q, r) => {
  const here = fromHere(q),
    guest = !here && invited(q);
  // the lobby asks for the link it should hand out. Only this computer may know
  if (here && q.url === '/invite') {
    r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return r.end(JSON.stringify(share() || {}));
  }
  // the review sheets (assets-src/review.js) save themselves here; only this computer can reach it
  if (here && q.method === 'POST' && q.url.startsWith('/shot/')) {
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
  const cleanUrl = q.url.split('?')[0];
  const f =
    cleanUrl === '/autoplay.js'
      ? path.resolve('assets-src/autoplay.js')
      : /^.(review|review-boot|town-survey|town-shots|walk-page|moves-check|diary).js$/.test(cleanUrl)
        ? path.resolve('assets-src' + cleanUrl)
        : path.join(root, decodeURIComponent(cleanUrl).replace(/\/$/, '/index.html'));
  // private places (game/local): for this computer and for whoever has the invite key. Everybody else gets an empty list
  const own = /^local([\\/]|$)/i.test(path.relative(root, f));
  if (own && (!(here || guest) || !fs.existsSync(f) || /share\.json$/i.test(f))) {
    if (!/^\/local\/index\.js$/i.test(cleanUrl)) {
      r.writeHead(404);
      return r.end();
    }
    r.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
    return r.end('export default [];');
  }
  if (
    !(
      f.startsWith(root) ||
      /assets-src\/(autoplay|review|review-boot|town-survey|town-shots|walk-page|moves-check|diary)\.js$/.test(f)
    ) ||
    !fs.existsSync(f)
  ) {
    r.writeHead(404);
    return r.end();
  }
  const head = { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' };
  if (guest) head['set-cookie'] = `rb_key=${share().key}; Path=/; HttpOnly; Secure; SameSite=Lax`;
  // far away, half the wait is the size
  if (!here && /\.(js|json|css|html)$/.test(f) && /gzip/.test(q.headers['accept-encoding'] || '')) {
    r.writeHead(200, { ...head, 'content-encoding': 'gzip' });
    return fs
      .createReadStream(f)
      .pipe(zlib.createGzip({ level: 5 }))
      .pipe(r);
  }
  r.writeHead(200, head);
  fs.createReadStream(f).pipe(r);
});

server.on('upgrade', (req, socket) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname !== '/ws') return socket.destroy();
  const key = req.headers['sec-websocket-key'];
  if (!key) return socket.destroy();
  const accept = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');
  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' +
      accept +
      '\r\n\r\n',
  );
  const code = (u.searchParams.get('room') || 'TEST')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
  const id = (u.searchParams.get('id') || crypto.randomBytes(4).toString('hex')).slice(0, 24);
  if (!rooms.has(code)) rooms.set(code, new Map());
  const peers = rooms.get(code);
  const sendTo = (sock, obj) => {
    if (!sock.destroyed) sock.write(wsFrame(JSON.stringify(obj)));
  };
  const bcast = (obj, skipId = null) => {
    const raw = wsFrame(JSON.stringify(obj));
    for (const [pid, sock] of peers) if (pid !== skipId && !sock.destroyed) sock.write(raw);
  };
  peers.set(id, socket);
  sendTo(socket, { t: '__peers', list: [...peers.keys()].filter((k) => k !== id) });
  bcast({ t: '__join', id }, id);

  let buf = Buffer.alloc(0);
  socket.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const op = buf[0] & 0x0f,
        masked = (buf[1] & 0x80) !== 0;
      let len = buf[1] & 0x7f,
        off = 2;
      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        off = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        len = Number(buf.readBigUInt64BE(2));
        off = 10;
      }
      const total = off + (masked ? 4 : 0) + len;
      if (buf.length < total) return;
      let payload = buf.subarray(off + (masked ? 4 : 0), total);
      if (masked) {
        const mask = buf.subarray(off, off + 4);
        const dec = Buffer.alloc(len);
        for (let i = 0; i < len; i++) dec[i] = payload[i] ^ mask[i & 3];
        payload = dec;
      }
      buf = buf.subarray(total);
      if (op === 0x8) return socket.end();
      if (op === 0x9) {
        socket.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload]));
        continue;
      }
      if (op === 0x1) {
        let msg;
        try {
          msg = JSON.parse(payload.toString('utf8'));
        } catch {
          continue;
        }
        msg.from = id;
        if (msg.to && peers.has(msg.to)) sendTo(peers.get(msg.to), msg);
        else bcast(msg, id);
      }
    }
  });
  const cleanup = () => {
    if (peers.get(id) === socket) {
      peers.delete(id);
      bcast({ t: '__leave', id }, id);
      if (!peers.size) rooms.delete(code);
    }
  };
  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

server.listen(+process.env.PORT || 5188, process.env.HOST || '127.0.0.1');
