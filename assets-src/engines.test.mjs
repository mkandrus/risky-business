// Does Safari work out the same game as Chrome, to the last bit? An iPhone and a laptop in one room only play together if it does.
// Runs engines.mjs here (Chrome's engine) and in jsc, Safari's, which every Mac has. On other computers it only looks for forbidden maths.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc';
/* these files decide what is solid, what moves and what happens. The browser's own sine, power and hypot are off by a last digit here and there */
const files = [
  ...fs.readdirSync(`${root}/game/js/sim`).map((f) => `js/sim/${f}`),
  ...fs.readdirSync(`${root}/game/js/map`).map((f) => `js/map/${f}`),
  ...[
    'js/physics.js',
    'js/parts.js',
    'js/places.js',
    'js/net/rules.js',
    'js/net/top.js',
    'js/net/land.js',
    'snowhouse/index.js',
    'snowhouse/ground.js',
    'wedding/index.js',
    'wedding/plan.js',
    'wedding/place.js',
    ...['base', 'parts', 'parts/garden', 'kit'].flatMap((d) =>
      fs.readdirSync(`${root}/game/wedding/${d}`).map((f) => `wedding/${d}/${f}`),
    ),
  ],
].filter((f) => f.endsWith('.js') && !/(pictures|patterns|-draw)\.js$/.test(f)); // paintings only
const bad = [];
for (const f of files)
  fs.readFileSync(`${root}/game/${f}`, 'utf8')
    .split('\n')
    .forEach((l, i) => {
      const code = l.replace(/\/\/.*$|\/\*.*?\*\//g, '');
      if (/^\s*(\*|\/\*)/.test(l)) return;
      if (
        /\bMath\.(sin|cos|tan|a?sinh?|a?cosh?|atan2?|exp|log\d*|pow|hypot|cbrt)\b/.test(code) ||
        /\w\)? \*\* [\w(]/.test(code)
      )
        bad.push(`${f}:${i + 1} ${l.trim().slice(0, 90)}`);
      if (/\{[^}]*\b(sin|cos|hypot|atan2|pow|exp)\b[^}]*\} = Math\b/.test(code)) bad.push(`${f}:${i + 1} ${l.trim()}`);
    });
assert.deepEqual(bad, [], 'use sim/dmath.js for these');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'engines-')),
  /* every place there is. One that was left out threw every phone out of the room at its door */
  { PLACES } = await import('../game/js/places.js'),
  towns = process.argv[2] ? process.argv[2].split(',') : Object.keys(PLACES).filter((t) => t !== 'chapel'),
  q = JSON.stringify,
  main = `${root}/assets-src/engines.mjs`,
  run = (cmd, args) =>
    new Promise((ok, no) =>
      execFile(cmd, args, { maxBuffer: 1e7 }, (e, out, err) => (e && !out ? no(new Error(err || e)) : ok(out.trim()))),
    );
const node = (t) => {
    const f = `${dir}/n_${t}.mjs`;
    fs.writeFileSync(f, `import fs from 'node:fs';globalThis.TOWNS_=[${q(t)}];globalThis.ROOT=${q('file://' + encodeURI(root + '/game/'))};globalThis.READ=(p)=>fs.readFileSync(${q(root + '/game/')}+p,'utf8');globalThis.print=(...a)=>console.log(...a);await import(${q('file://' + encodeURI(main))});`); // prettier-ignore
    return run(process.execPath, [f]);
  },
  jsc = (t) => {
    const f = `${dir}/j_${t}.mjs`;
    /* what a browser has and jsc on its own doesn't, as far as these files need it */
    fs.writeFileSync(f, `globalThis.console||={log:print,warn:print,error:print};globalThis.structuredClone||=(o)=>JSON.parse(JSON.stringify(o));
globalThis.URL=class{constructor(p,b=''){if(/^(file|https?):|^\\//.test(p))this.href=p;else{const l=String(b).replace(/[^/]*$/,'').split('/');l.pop();for(const q of p.split('/'))q==='..'?l.pop():q!=='.'&&l.push(q);this.href=l.join('/')}}toString(){return this.href}};
globalThis.location={search:'',hostname:'x'};globalThis.URLSearchParams||=class{has(){return false}get(){return null}};
globalThis.TOWNS_=[${q(t)}];globalThis.ROOT='../game/';globalThis.READ=(p)=>readFile(${q(root + '/game/')}+p);
import(${q(main)}).catch((e)=>print('FAILED',e,e.stack));`); // prettier-ignore
    return run(JSC, ['-m', f]);
  };
if (!fs.existsSync(JSC)) console.log('ENGINES OK (no Safari here to compare with)');
else {
  await Promise.all(
    towns.map(async (t) => {
      const [a, b] = await Promise.all([node(t), jsc(t)]);
      assert(/game 1500/.test(a), a.slice(-400));
      assert.equal(b, a, t);
      console.log(`${t}: the same, ${a.split('\n').length} fingerprints`);
    }),
  );
  console.log('ENGINES OK');
}
fs.rmSync(dir, { recursive: true });
