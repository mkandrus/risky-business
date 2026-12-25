// https at home (secure.mjs): the certificate this computer makes for itself, and who is sent there.
//   node assets-src/secure.test.mjs
import fs from 'node:fs';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import { certificate, fits, slowOnHttp } from '../secure.mjs';
let bad = 0;
const ok = (n, v) => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n);
};
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'risky-cert-')),
  ips = ['127.0.0.1', '192.168.1.20'];
const c = certificate(dir, ips);
ok('makes one', !!c && fits(c.cert, ips));
ok(
  'only its owner may read the key',
  process.platform === 'win32' || (fs.statSync(path.join(dir, 'key.pem')).mode & 0o77) === 0,
);
ok('keeps it', certificate(dir, ips).cert.equals(c.cert));
ok(
  'makes a new one for a new address',
  !fits(c.cert, ['10.0.0.9']) && fits(certificate(dir, ['10.0.0.9']).cert, ['10.0.0.9']),
);
const s = https.createServer(c, (q, r) => r.end('hi ' + q.socket.encrypted));
await new Promise((r) => s.listen(0, '127.0.0.1', r));
const said = await new Promise((done, no) =>
  https
    .get({ host: '127.0.0.1', port: s.address().port, ca: c.cert }, (r) => r.on('data', (d) => done(String(d))))
    .on('error', no),
);
ok('a browser that trusts it gets in', said === 'hi true');
s.close();
fs.rmSync(dir, { recursive: true });
const K = 'AppleWebKit/605.1.15 (KHTML, like Gecko)';
ok(
  'Safari on an iPhone',
  slowOnHttp(`Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${K} Version/27.2 Mobile/15E148 Safari/604.1`),
);
ok(
  'Chrome on an iPhone',
  slowOnHttp(`Mozilla/5.0 (iPhone; CPU iPhone OS 27_0_1 like Mac OS X) ${K} CriOS/159.0 Mobile/15E148 Safari/604.1`),
);
ok(
  'Safari on a Mac or iPad',
  slowOnHttp(`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${K} Version/27.0 Safari/605.1.15`),
);
ok(
  'not Chrome on a Mac',
  !slowOnHttp(
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
  ),
);
ok(
  'not Android',
  !slowOnHttp(
    'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36',
  ) && !slowOnHttp(),
);
console.log(bad ? `${bad} failed` : 'all fine');
process.exit(bad ? 1 : 0);
