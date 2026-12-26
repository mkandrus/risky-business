// "Play.command": which of our servers run on this computer, where from and how new, and one key to play.
//   node play.mjs          the list, then: Return plays, a number opens that one, "stop 2" stops it
//   node play.mjs --list   only the list
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { pathToFileURL } from 'node:url';
const PORT = +process.env.PORT || 5218,
  HERE = import.meta.dirname;
const run = (cmd, ...args) => {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch (e) {
    return String(e.stdout || '').trim(); // lsof says 1 when only a part was found
  }
};
/** what `lsof -Fpn` says: { pid: [names] } */
export function parse(t) {
  const all = {};
  let p;
  for (const l of t.split('\n'))
    if (l[0] === 'p') all[(p = l.slice(1))] ||= [];
    else if (l[0] === 'n' && p) all[p].push(l.slice(1));
  return all;
}
/** every `node serve.mjs` that listens: { pid, port, home: to the whole Wi-Fi?, dir, since, branch, behind } */
export function servers() {
  const out = [];
  for (const [pid, names] of Object.entries(
    parse(run('lsof', '-nP', '-a', '-c', 'node', '-iTCP', '-sTCP:LISTEN', '-Fpn')),
  )) {
    if (!/(^|[\s/])serve\.mjs(\s|$)/.test(run('ps', '-o', 'command=', '-p', pid))) continue;
    const dir = Object.values(parse(run('lsof', '-a', '-p', pid, '-d', 'cwd', '-Fn')))[0]?.[0] || '?',
      git = (...a) => run('git', '-C', dir, ...a),
      ports = names.map((n) => +n.split(':').at(-1)).sort((a, b) => a - b);
    out.push({
      pid: +pid,
      port: ports[0],
      home: names.some((n) => n.startsWith('*:')),
      dir,
      since: run('ps', '-o', 'lstart=', '-p', pid).split(/\s+/)[3]?.slice(0, 5) || '',
      branch: git('branch', '--show-current') || 'no branch',
      behind: +git('rev-list', '--count', 'HEAD..main') || 0,
    });
  }
  return out.sort((a, b) => (b.port === PORT) - (a.port === PORT) || a.port - b.port);
}
export const line = (s, i) =>
  `  ${i + 1}  http://${s.port === PORT ? 'localhost' : '127.0.0.1'}:${s.port}   ${s.home ? 'phones can join' : 'only this computer'}, since ${s.since}\n` +
  `     ${path.basename(s.dir)} (${s.branch}), ${s.behind ? `${s.behind} changes behind main` : 'has everything in main'}\n`;
const show = (l) =>
  console.log(l.length ? `\nRunning now:\n\n${l.map(line).join('\n')}` : '\nNo Risky Business server is running.\n');
const open = (s) =>
  spawn('open', [`http://${s.port === PORT ? 'localhost' : '127.0.0.1'}:${s.port}/`], { stdio: 'ignore' });
async function main() {
  let l = servers();
  show(l);
  if (process.argv.includes('--list')) return;
  const ask = readline.createInterface({ input: process.stdin, output: process.stdout });
  ask.on('close', () => {});
  for (;;) {
    const on = l.some((s) => s.port === PORT);
    console.log(`Return      ${on ? 'open the game' : 'start the game, for this computer and phones on the Wi-Fi'}`);
    if (l.length) console.log('a number    open that one\nstop 1      stop that one');
    console.log('q           close this\n');
    const a = (await ask.question('> ')).trim().toLowerCase(),
      s = l[+a.replace(/\D/g, '') - 1];
    if (a === 'q') break;
    if (!a) {
      ask.close();
      // it opens the page by itself, also when it runs already
      const g = spawn(process.execPath, ['serve.mjs', '--living'], {
        cwd: HERE,
        env: { ...process.env, PORT: String(PORT) },
        stdio: 'inherit',
      });
      return void g.on('exit', (c) => (process.exitCode = c || 0));
    }
    if (/^\d+$/.test(a) && s) open(s);
    else if (/^stop \d+$/.test(a) && s) {
      // it may have ended meanwhile, and its number may belong to something else by now
      if (servers().some((q) => q.pid === s.pid)) process.kill(s.pid);
      await new Promise((r) => setTimeout(r, 500));
    } else console.log('\nNot one of these.');
    show((l = servers()));
  }
  ask.close();
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) await main();
