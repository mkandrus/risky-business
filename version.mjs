// Which version of the game is this? Twelve letters worked out from its text. People with the same ones can play together, everybody else gets a
// shared world of their own (`lobby` in rooms.mjs), so that nobody meets somebody they would be thrown out by.
//   import { version, stamp } from './version.mjs'
//   node version.mjs game           says it. With --files also what it is made of
//   node version.mjs game --write   writes it into game/index.html, for a host that only hands out files. serve.mjs does that by itself
//
// What counts is what decides whether two computers work out the same game: the room and its messages, the simulation, the characters, and
// everything solid in every place. That is js/net/lobby.js and all it uses, and the files below that build the places, with their data. It takes in
// some that only draw: rather two worlds too many than two people in one who cannot play together. Pictures, music and css do not count,
// private things (game/local, game/art) never do, and index.html doesn't either: the version stands in it.
// It is the same on Windows and on a Mac: line endings don't matter.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const START = [
  'js/net/lobby.js',
  // who puts something into the street that a ball can hit. The lobby does not need them, main.js and game.js fetch them
  'js/map/build.js',
  'js/world.js',
  'js/locals.js',
  'js/animals.js',
  'js/dogs.js',
  'js/chapel.js',
  // places in a folder of their own (js/local.js)
  'js/rip/index.js',
  'snowhouse/index.js',
  'wedding/index.js',
];
const DATA = ['data', 'data/maps', 'snowhouse', 'wedding'], // the .json in these, but not:
  LOOKS = /^data\/(garments|textures|props|colours|moves|crew_\w+)\.json$/, // only how things look and move
  PRIVATE = /^(local|art)(\/|$)/i;
const sums = new Map(); // file -> { key, sum, uses }. Only what has changed is read again
const sha = (b) => createHash('sha1').update(b);
/** the sum of a file's text, and the files of ours it names. null: it is not there */
function look(f) {
  const s = fs.statSync(f, { throwIfNoEntry: false });
  if (!s?.isFile()) return null;
  const key = s.size + ' ' + s.mtimeMs,
    was = sums.get(f);
  if (was?.key === key) return was;
  let b = fs.readFileSync(f);
  if (b.includes(13)) b = Buffer.from(b.toString('utf8').replace(/\r\n?/g, '\n'));
  // also what is fetched later, or only named and then fetched (js/rip/bounce): every './x.js' there is
  const uses = /\.js$/.test(f)
    ? [...b.toString('utf8').matchAll(/['"`](\.\.?\/[^'"`\n$ ]+\.js)['"`]/g)].map((m) => m[1])
    : [];
  const q = { key, uses, sum: sha(b).digest('hex') };
  sums.set(f, q);
  return q;
}
/** the files that count: [name, sum], sorted. root: the folder with index.html */
export function files(root) {
  const seen = new Map();
  const go = (n) => {
    if (seen.has(n) || n.startsWith('../') || PRIVATE.test(n)) return;
    const q = look(path.join(root, n));
    seen.set(n, q?.sum || 'missing');
    for (const u of q?.uses || []) go(path.posix.join(path.posix.dirname(n), u));
  };
  START.forEach(go);
  for (const d of DATA) {
    let l = [];
    try {
      l = fs.readdirSync(path.join(root, d));
    } catch {}
    for (const n of l) if (/\.json$/.test(n) && !LOOKS.test(`${d}/${n}`)) go(`${d}/${n}`);
  }
  return [...seen].sort(([a], [b]) => (a < b ? -1 : 1));
}
const last = new Map(); // root -> { t, v }
/** the version of the game in this folder. Looks at the files at most once a second */
export function version(root) {
  root = path.resolve(root);
  const was = last.get(root);
  if (was && performance.now() - was.t < 1000) return was.v;
  let v = was?.v || '';
  try {
    const l = files(root).map(([n, sum]) => n + ' ' + sum);
    v = sha(l.join('\n')).digest('base64url').slice(0, 12);
  } catch (e) {
    // somebody is writing one of them just now: whoever asks next gets it right
    console.error(e.message);
  }
  last.set(root, { t: performance.now(), v });
  return v;
}
/** the first page with its version in it, once */
export const stamp = (html, v) =>
  html
    .replace(/<meta name="rules" content="[^"]*">/g, '')
    .replace(/<head(\s[^>]*)?>/i, (h) => `${h}<meta name="rules" content="${v}">`);
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const root = process.argv[2] || 'game',
    page = path.join(root, 'index.html'),
    v = version(root);
  if (!v) process.exit(1);
  if (process.argv.includes('--write')) fs.writeFileSync(page, stamp(fs.readFileSync(page, 'utf8'), v));
  if (process.argv.includes('--files')) for (const [n, sum] of files(root)) console.log(sum.slice(0, 8), n);
  console.log(v);
}
