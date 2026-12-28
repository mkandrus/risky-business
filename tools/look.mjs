// Look at the game without a window: loads it in a headless Chrome, drives it, saves pictures.
//
//   node tools/look.mjs <script.mjs> [--out previews/look] [--size 1280x720] [--url /]
//
// The script exports `default async ({ page, shot, log, wait }) => {}`:
//   await page.eval('game.you.a.pos.x')          run code in the page (awaits promises, returns JSON)
//   await page.eval((a) => game.yaw = a, 1.2)    or a function with JSON arguments
//   await page.play()                            past the title screen, with a ball, tutorial off, saving off
//   await shot('name')                           -> <out>/name.jpg
//   page.errors                                  console errors and uncaught exceptions so far
// It starts its own copy of the server for the folder it is run from, on a free port, so worktrees never collide.
//
// Memory is tight on this machine, so browsers QUEUE: at most SLOTS at once across every worktree. A run that
// needs to wait says so. Keep runs short (under a minute), and take several pictures in one run, not one per run.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { pathToFileURL } from 'node:url';

const SLOTS = +process.env.LOOK_SLOTS || 2,
  NEED = 2e9, // bytes that must be free before a second browser may start: one takes up to 1.6 GB
  LOCKS = path.join(os.tmpdir(), 'risky-look');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = process.argv.slice(2),
  opt = (k, d) => {
    const i = args.indexOf('--' + k);
    return i < 0 ? d : args.splice(i, 2)[1];
  };
const out = path.resolve(opt('out', 'previews/look')),
  [W, H] = opt('size', '1280x720').split('x').map(Number),
  url = opt('url', '/'),
  file = args[0];
if (!file) {
  console.error('usage: node tools/look.mjs <script.mjs> [--out dir] [--size WxH] [--url /path]');
  process.exit(2);
}
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};
/** wait for a turn. Returns the slot number */
async function turn() {
  fs.mkdirSync(LOCKS, { recursive: true });
  let told = 0;
  // first come, first served: only the oldest ticket still waiting may take a free slot
  const ticket = `wait-${process.env.LOOK_FIRST ? 0 : Date.now()}-${process.pid}`;
  fs.writeFileSync(path.join(LOCKS, ticket), '');
  const drop = () => fs.rmSync(path.join(LOCKS, ticket), { force: true });
  process.on('exit', drop);
  const first = () => {
    const all = fs.readdirSync(LOCKS).filter((f) => f.startsWith('wait-'));
    for (const f of all.sort()) {
      if (f === ticket) return true;
      if (alive(+f.split('-')[2])) return false;
      fs.rmSync(path.join(LOCKS, f), { force: true });
    }
    return true;
  };
  for (const t0 = Date.now(); ; ) {
    let busy = first() ? 0 : SLOTS;
    if (busy) {
      if (!told++) console.log('waiting for a browser slot...');
      if (Date.now() - t0 > 30 * 60e3) throw new Error('no browser slot for 30 minutes');
      await sleep(400 + Math.random() * 500);
      continue;
    }
    for (let i = 0; i < SLOTS; i++) {
      const f = path.join(LOCKS, `slot${i}`);
      try {
        if (!alive(+fs.readFileSync(f, 'utf8'))) fs.rmSync(f, { force: true });
        else {
          busy++;
          continue;
        }
      } catch {}
      if (busy && os.freemem() < NEED) break;
      try {
        fs.writeFileSync(f, String(process.pid), { flag: 'wx' });
        process.on('exit', () => fs.rmSync(f, { force: true }));
        drop();
        return i;
      } catch {}
    }
    if (!told++) console.log('waiting for a browser slot...');
    if (Date.now() - t0 > 30 * 60e3) throw new Error('no browser slot for 30 minutes');
    await sleep(400 + Math.random() * 500);
  }
}
const freePort = () =>
  new Promise((ok) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => ok(p));
    });
  });
const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => p && fs.existsSync(p));
if (!chrome) throw new Error('no Chrome or Edge found. Set CHROME to its path');

const slot = await turn(),
  port = await freePort(),
  dir = path.join(LOCKS, `profile${slot}`);
// The server also looks after the browser. When this script ends, even when somebody kills it, the line between the two
// breaks, and the server closes the browser with everything it started, and then itself. Nothing stays behind
const keeper = `let pid;
  process.on('message', (m) => (pid = m));
  process.on('disconnect', () => {
    try {
      if (pid && process.platform === 'win32') require('child_process').execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
      else if (pid) process.kill(pid);
    } catch {}
    process.exit();
  });
  import(${JSON.stringify(pathToFileURL(path.resolve('serve.mjs')).href)});`;
const server = spawn(process.execPath, ['-e', keeper], {
  env: { NET: 'here', ...process.env, PORT: port }, // rooms stay at this server: nothing outside is asked
  stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
  detached: true, // or Windows ends it together with this script, before it can close the browser
  windowsHide: true,
});
fs.rmSync(path.join(dir, 'DevToolsActivePort'), { force: true });
const start = () =>
  spawn(
    chrome,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      `--user-data-dir=${dir}`,
      `--window-size=${W},${H}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--mute-audio',
      '--ignore-gpu-blocklist',
      '--enable-gpu',
      '--force-high-performance-gpu',
      '--hide-scrollbars',
      '--autoplay-policy=no-user-gesture-required',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
const open = () => {
  const b = start();
  if (server.connected) server.send(b.pid);
  return b;
};
let br = open(),
  failed = 0;
const quit = () => {
  // the server closes the browser and itself (see keeper). Only if it is gone already is that up to us
  if (server.connected) server.disconnect();
  else br.kill();
};
process.on('exit', quit);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
const kill = setTimeout(() => {
  console.error('look: gave up after 4 minutes');
  process.exit(1);
}, 4 * 60e3);

try {
  let ep;
  // a busy computer can take half a minute, and a browser that finds its folder still in use gives up at once: try again
  for (let i = 0; i < 450 && !ep; i++) {
    await sleep(100);
    if (br.exitCode !== null && i % 20 === 19) br = open();
    try {
      ep = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0];
    } catch {}
  }
  if (!ep) throw new Error('the browser did not start');
  const tabs = await (await fetch(`http://127.0.0.1:${ep}/json`)).json(),
    ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, no) => {
    ws.onopen = ok;
    ws.onerror = no;
  });
  let id = 0;
  const calls = new Map(),
    errors = [],
    logs = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) {
      const c = calls.get(d.id);
      calls.delete(d.id);
      if (d.error) c.no(new Error(d.error.message));
      else c.ok(d.result);
    } else if (d.method === 'Runtime.exceptionThrown') {
      const e = d.params.exceptionDetails;
      errors.push(e.exception?.description || e.text);
    } else if (d.method === 'Runtime.consoleAPICalled') {
      const t = d.params.args.map((a) => a.value ?? a.description ?? a.type).join(' ');
      if (d.params.type === 'error') errors.push(t);
      else logs.push(t);
    } else if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') {
      if (!/favicon/.test(d.params.entry.url || ''))
        errors.push(d.params.entry.text + ' ' + (d.params.entry.url || ''));
    }
  };
  const send = (method, params = {}) =>
    new Promise((ok, no) => {
      calls.set(++id, { ok, no });
      ws.send(JSON.stringify({ id, method, params }));
    });
  await Promise.all([send('Runtime.enable'), send('Page.enable'), send('Log.enable')]);
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  const page = {
    send, // the browser itself, for example its profiler
    errors,
    logs,
    send,
    async eval(code, ...a) {
      const expression = typeof code === 'function' ? `(${code})(${a.map((v) => JSON.stringify(v)).join(',')})` : code;
      // REPL mode allows a bare `await` in the code, but then a returned promise is not waited for
      const r = await send('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
        replMode: !/^\s*\(/.test(expression) && /\bawait\b/.test(expression),
      });
      if (r.exceptionDetails)
        throw new Error('in the page: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    },
    async goto(u) {
      await send('Page.navigate', { url: `http://127.0.0.1:${port}${u}` });
      for (let i = 0; i < 200; i++) {
        await sleep(100);
        if (await page.eval('document.readyState === "complete"').catch(() => false)) return;
      }
      throw new Error('the page did not load');
    },
    /** wait until an expression is truthy */
    async until(code, ms = 45000) {
      for (const t = Date.now(); Date.now() - t < ms; await sleep(150))
        if (await page.eval(code).catch(() => false)) return;
      throw new Error(`waited ${ms / 1000}s for: ${code}\n${errors.join('\n')}`);
    },
    async play() {
      await page.until('!!window.game && document.querySelector("#load")?.classList.contains("gone")');
      await page.eval(`(async()=>{ await import('/autoplay.js'); document.querySelector('#go')?.click();
        await demoBall({name:'Pickle',bond:32}); game.save.tut=1; game.tut=0; game.persist=()=>{}; game.ui.sheet(''); run(.5); })()`);
    },
    async key(code, down = true) {
      await page.eval(
        `dispatchEvent(new KeyboardEvent('${down ? 'keydown' : 'keyup'}',{code:'${code}',bubbles:true}))`,
      );
    },
  };
  fs.mkdirSync(out, { recursive: true });
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    const f = path.join(out, name + '.jpg');
    fs.writeFileSync(f, Buffer.from(r.data, 'base64'));
    console.log('saved ' + f);
  };
  if (url !== 'none') await page.goto(url);
  const m = await import(pathToFileURL(path.resolve(file)));
  await m.default({ page, shot, wait: sleep, log: console.log, size: [W, H] });
  if (errors.length) console.log(`PAGE ERRORS (${errors.length}):\n` + [...new Set(errors)].slice(0, 12).join('\n'));
  else console.log('no page errors');
} catch (e) {
  failed = 1;
  console.error('look failed: ' + (e.stack || e));
}
clearTimeout(kill);
quit();
await sleep(300);
process.exit(failed);
