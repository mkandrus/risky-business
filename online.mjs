// The online server: for friends who each run the game on their own computer. One computer somewhere runs this, and everybody's game finds it by
// itself. It only introduces people to each other (rooms.mjs) and carries the games of those whose networks allow no direct connection
// (relay.mjs). It hands out no files, keeps nothing and writes down nothing about anybody. When it is off, the game asks public relays instead.
//   node online.mjs             opens a tunnel (Cloudflare, no account needed) and tells the game where it is: branch `online` of the game's
//                               repository, file online.json. That is public. "Online play" does this
//   node online.mjs --quiet     the same, but tells nobody
//   node online.mjs --local     no tunnel at all: only this computer can reach it. For trying things out
//   PORT=5195                   another port than 5194
//   ALSO="https://a.example"    other pages that may ask, with spaces between them
//   CLOUDFLARED=/path/to/it     where cloudflared is. Otherwise it is looked for next to this file, then where programs are
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import fs from 'node:fs';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { homely } from './lan.mjs';
import { rooms } from './rooms.mjs';
import { relay } from './relay.mjs';
const HERE = import.meta.dirname,
  PORT = +process.env.PORT || 5194,
  GAME = 'https://mkandrus.github.io',
  PAGES = new Set([GAME, ...(process.env.ALSO || '').split(/\s+/).filter(Boolean)]),
  LOCAL = process.argv.includes('--local'),
  QUIET = process.argv.includes('--quiet'),
  log = (...a) => console.log(new Date().toLocaleString('sv'), ...a),
  wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
// ---------- which pages may ask ----------
/** the game on somebody's own computer, on their home network, or on its own website. Everybody else has no business here */
function ours(page) {
  if (PAGES.has(page)) return true;
  let u;
  try {
    u = new URL(page);
  } catch {
    return false;
  }
  if (u.origin !== page) return false;
  if (u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)) return true;
  // a number, not a name that begins like one
  return /^https?:$/.test(u.protocol) && net.isIPv4(u.hostname) && homely(u.hostname);
}
// ---------- who is asking: only for the limits, never written down ----------
/** one home has billions of the long addresses: the first half says which home */
const home6 = (a) => {
  const [l, r] = new URL(`http://[${a.split('%')[0]}]`).hostname.slice(1, -1).split('::'),
    L = l ? l.split(':') : [],
    R = r ? r.split(':') : [];
  return [...L, ...Array(r === undefined ? 0 : 8 - L.length - R.length).fill('0'), ...R].slice(0, 4).join(':') + '::';
};
/** only the tunnel and this computer can reach us, and Cloudflare writes this line over whatever somebody sent */
const from = (q) => {
  const said = String(q.headers['cf-connecting-ip'] || '').trim(),
    a = (net.isIP(said) ? said : q.socket.remoteAddress || '?').replace(/^::ffff:(?=\d+\.)/i, '');
  return net.isIP(a) === 6 ? home6(a) : a;
};
// ---------- the server ----------
const table = rooms({
    relay: true,
    stun: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'],
    from,
    letters: 5,
    own: 8,
  }),
  bridge = relay(table);
const server = http.createServer((q, r) => {
  const page = q.headers.origin,
    no = (n) => (r.writeHead(n), r.end());
  if (!q.url.startsWith('/net/')) return no(404);
  if (!ours(page)) return no(403);
  r.setHeader('access-control-allow-origin', page);
  r.setHeader('vary', 'origin');
  if (q.method === 'OPTIONS') {
    r.writeHead(204, {
      'access-control-allow-methods': 'POST',
      'access-control-allow-headers': 'content-type',
      'access-control-max-age': '7200',
    });
    return r.end();
  }
  delete q.headers.origin; // looked at already. rooms.mjs only knows pages that come from the same server
  table.handle(q, r);
});
server.on('upgrade', (q, s) => {
  if (q.url.split('?')[0] !== '/net/relay' || !ours(q.headers.origin)) return s.destroy();
  delete q.headers.origin;
  bridge.upgrade(q, s, from(q));
});
server.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is taken. Is online play already running here?` : e.message);
  process.exit(1);
});
const NAME = process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared',
  FLARE =
    !LOCAL &&
    [
      process.env.CLOUDFLARED,
      path.join(HERE, NAME),
      ...(process.env.PATH || '').split(path.delimiter).map((d) => d && path.join(d, NAME)),
    ].find((f) => f && fs.statSync(f, { throwIfNoEntry: false })?.isFile());
if (!LOCAL && !FLARE) {
  console.error(
    'cloudflared is missing. Get it from https://github.com/cloudflare/cloudflared/releases (on a Mac also:',
  );
  console.error(
    `brew install cloudflared) and put it next to online.mjs, with the name ${NAME}. Then start this again.`,
  );
  process.exit(1);
}
await new Promise((ok) => server.listen(PORT, '127.0.0.1', ok));
log(`Online play runs on this computer, port ${PORT}`);
// ---------- the tunnel. Its address is another one each time ----------
let tunnel = null;
/** resolves with the address, or '' */
const dig = () =>
  new Promise((ok) => {
    const t = (tunnel = spawn(FLARE, ['tunnel', '--no-autoupdate', '--url', 'http://127.0.0.1:' + PORT], {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    }));
    let said = '';
    const hear = (b) => {
      said = (said + b).slice(-8000);
      const at = said.match(/https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/)?.[0];
      if (at) ok(at);
    };
    t.stdout.on('data', hear);
    t.stderr.on('data', hear);
    t.on('error', (e) => (log(e.message), (t.gone = true), ok('')));
    t.on('exit', () => ((t.gone = true), ok('')));
    setTimeout(() => ok(''), 40000);
  });
/** the way a player comes */
const works = (at) =>
  fetch(at + '/net/hello', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: GAME },
    body: '{}',
    signal: AbortSignal.timeout(8000),
  })
    .then(async (r) => r.ok && (await r.json()).rooms === true)
    .catch(() => false);
// ---------- telling the game ----------
// A small repository of its own in online-address/, with nothing in it but the branch `online`. The game's own files, branches and whatever somebody
// is working on here are never touched: every command names that folder, so git cannot take the one around it by mistake
const run = promisify(execFile),
  BOOK = path.join(HERE, 'online-address'),
  quietly = { windowsHide: true, timeout: 60000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'Never' } }, // prettier-ignore
  git = (...a) => run('git', [`--git-dir=${path.join(BOOK, '.git')}`, `--work-tree=${BOOK}`, ...a], { ...quietly, cwd: BOOK }); // prettier-ignore
async function tell(at) {
  if (QUIET) return true;
  try {
    if (!fs.existsSync(path.join(BOOK, '.git'))) {
      const { stdout } = await run('git', ['-C', HERE, 'remote', 'get-url', 'origin'], quietly);
      fs.mkdirSync(BOOK, { recursive: true });
      await git('init', '-q');
      await git('remote', 'add', 'origin', stdout.trim());
    }
    // somebody else may have run this since, or nobody ever has
    const there = (await git('ls-remote', '--heads', 'origin', 'refs/heads/online')).stdout.trim();
    await git('symbolic-ref', 'HEAD', 'refs/heads/online');
    if (there) {
      await git('fetch', '-q', '--depth', '1', 'origin', 'refs/heads/online');
      await git('reset', '-q', '--hard', 'FETCH_HEAD');
    }
    fs.writeFileSync(path.join(BOOK, 'online.json'), JSON.stringify({ at }) + '\n');
    await git('add', 'online.json');
    if ((await git('status', '--porcelain', '--', 'online.json')).stdout.trim())
      await git('-c', 'user.name=Risky Business', '-c', 'user.email=online@localhost', 'commit', '-q', '-m', 'Where online play is'); // prettier-ignore
    await git('push', '-q', 'origin', 'HEAD:refs/heads/online');
    return true;
  } catch (e) {
    log('The game could not be told yet:', String(e.stderr || e.message).trim().slice(0, 300)); // prettier-ignore
    return false;
  }
}
let over = false;
const stop = () => {
  if (over) return;
  over = true;
  tunnel?.kill();
  process.exit(0);
};
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(s, stop);
process.on('exit', () => tunnel?.kill());
if (LOCAL) log('Without a tunnel: only this computer can reach it');
else
  for (let miss = 0; !over; miss++) {
    if (miss) await wait(Math.min(120000, 5000 * 2 ** Math.min(miss, 5)));
    const at = await dig();
    // asked too early, Windows remembers for a while that the name does not exist
    if (at) await wait(8000);
    let up = false;
    for (let i = 0; at && i < 6 && !up; i++) (up = await works(at)) || (await wait(5000));
    if (up) {
      miss = 0;
      let told = await tell(at);
      log(
        !told ? 'Open, but the game does not know yet:' : QUIET ? 'Open. Nobody was told:' : 'Players reach it at',
        at,
      );
      for (let bad = 0, n = 1; bad < 4 && !tunnel.gone; n++) {
        await wait(30000);
        bad = (await works(at)) ? 0 : bad + 1;
        if (!told && !bad) (told = await tell(at)) && log('The game knows now');
        if (n % 120 === 0) log('Still open,', table.all.size, 'rooms,', bridge.open.size, 'connections through here');
      }
      log('The tunnel broke. Opening a new one');
    } else log('No tunnel. Trying again');
    tunnel?.kill();
  }
