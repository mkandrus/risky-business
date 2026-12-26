// The server keeps the characters people made: who may see them, what is stored, and that nothing is lost (characters.mjs, serve.mjs).
//   node assets-src/characters.test.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'characters-')),
  file = path.join(dir, 'characters.json'),
  port = 20000 + ((process.pid + 7000) % 20000);
const start = async () => {
  const s = spawn(process.execPath, ['serve.mjs'], { env: { ...process.env, PORT: port, LAN: '', CHARACTERS: file }, stdio: 'ignore' }); // prettier-ignore
  for (let i = 0; i < 100 && !(await ask('GET').catch(() => 0)); i++) await new Promise((r) => setTimeout(r, 50));
  return s;
};
const ask = (method, body, headers = {}) =>
  new Promise((ok, no) => {
    const q = http.request(
      {
        host: '127.0.0.1',
        port,
        path: '/characters',
        method,
        headers: { host: `127.0.0.1:${port}`, ...(body && { 'content-type': 'application/json' }), ...headers },
      },
      (r) => {
        // prettier-ignore
        let t = '';
        r.on('data', (d) => (t += d)).on('end', () => ok({ n: r.statusCode, t }));
      },
    );
    q.on('error', no);
    q.end(body);
  });
const put = (id, me, h) => ask('POST', JSON.stringify({ id, me }), h),
  names = async () => JSON.parse((await ask('GET')).t).map((q) => q.me.name),
  A = 'aaaaaaaaaaaa',
  B = 'bbbbbbbbbbbb';
let srv = await start();
try {
  assert.deepEqual(await names(), []);
  assert.equal((await put(A, { name: 'Johnnyrave', hair: 'mop', evil: 'x' })).n, 200);
  assert.equal((await put(B, { name: 'Johnnyrave', hair: 'fuzz' })).n, 200);
  assert.deepEqual(await names(), ['Johnnyrave', 'Johnnyrave'], 'two people may have the same name');
  assert.equal((await put(A, { name: 'Johnnyrave', hair: 'bob' })).n, 200);
  const l = JSON.parse((await ask('GET')).t);
  assert(
    l.length === 2 && l[0].id === A && l[0].me.hair === 'bob' && !('evil' in l[0].me),
    'changed, and only what we know',
  );
  /* what is no person */
  for (const [id, me] of [['x', { name: 'A' }], [A, {}], [A, null], ['../../etc/passwd', { name: 'A' }]]) assert.equal((await put(id, me)).n, 400); // prettier-ignore
  assert.equal((await ask('POST', '{')).n, 400);
  assert.equal((await put(A, { name: 'A' }, { 'content-type': 'text/plain' })).n, 415);
  /* who may not */
  assert.equal((await ask('GET', null, { host: 'evil.example' })).n, 404);
  assert.equal((await ask('GET', null, { 'x-forwarded-for': '1.2.3.4' })).n, 404);
  assert.equal((await put(B, { name: 'Changed' }, { 'x-forwarded-for': '1.2.3.4' })).n, 404);
  /* still there tomorrow */
  srv.kill();
  await new Promise((r) => srv.on('exit', r));
  srv = await start();
  assert.equal((await names()).length, 2);
  srv.kill();
  await new Promise((r) => srv.on('exit', r));
  /* a file that is broken is not written over */
  fs.writeFileSync(file, '[{"half');
  srv = await start();
  assert.equal((await put(A, { name: 'New' })).n, 500);
  assert.equal(fs.readFileSync(file, 'utf8'), '[{"half');
  console.log('CHARACTERS OK');
} finally {
  srv.kill();
  fs.rmSync(dir, { recursive: true });
}
