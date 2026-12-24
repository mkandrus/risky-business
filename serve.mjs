// Local preview server: serves ./game with caching off, plus a zero-dependency WebSocket room relay on /ws
// for local two-tab testing or sharing a match straight from your Mac via a quick tunnel.
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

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

const server = http.createServer((q, r) => {
  // the review sheets (assets-src/review.js) save themselves here; only this computer can reach it
  if (q.method === 'POST' && q.url.startsWith('/shot/')) {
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
      : /^.(review|review-boot|town-survey|town-shots|walk-page|moves-check).js$/.test(cleanUrl)
        ? path.resolve('assets-src' + cleanUrl)
        : path.join(root, decodeURIComponent(cleanUrl).replace(/\/$/, '/index.html'));
  if (
    !(
      f.startsWith(root) ||
      /assets-src\/(autoplay|review|review-boot|town-survey|town-shots|walk-page|moves-check)\.js$/.test(f)
    ) ||
    !fs.existsSync(f)
  ) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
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
  const code = (u.searchParams.get('room') || 'TEST').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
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
