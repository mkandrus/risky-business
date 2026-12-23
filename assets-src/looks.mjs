// Two looks of one place must be the same to a ball: compares the layout's solids and names.
//   node assets-src/looks.mjs [first.json] [second.json]      by default Perugia in stone against the kept blocks
// What each look adds by itself is left out: the far landscape (AWAY) and small trim (`more`).
import fs from 'node:fs';
const at = (p) => JSON.parse(fs.readFileSync(p)),
  dir = decodeURIComponent(new URL('../game/data/', import.meta.url).pathname),
  [a, b] = [process.argv[2] || dir + 'perugia.json', process.argv[3] || dir + 'perugia_blocks.json'].map(at),
  AWAY = (c) => (Math.abs(c.c[2]) > 26 || Math.abs(c.c[0]) > 26) && c.s !== 'loggia' && c.s !== 'corso' && c.s !== 'palazzo' && c.s !== 'ground' && c.s !== 'mobile',
  R = (v) => (Array.isArray(v) ? v.map((q) => Math.round(q * 1000) / 1000) : typeof v === 'number' ? Math.round(v * 1000) / 1000 : v),
  key = (c) => JSON.stringify(Object.keys(c).sort().map((k) => [k, R(c[k])])),
  A = a.col.filter((c) => !AWAY(c)).map(key),
  B = b.col.filter((c) => !AWAY(c)).map(key),
  SA = new Set(A),
  SB = new Set(B),
  only = (L, S) => L.filter((k) => !S.has(k)),
  names = (d) => Object.keys(d.surf).filter((k) => d.surf[k].call).sort().join();
console.log(`${A.length} and ${B.length} solids; only in the first: ${only(A, SB).length}, only in the second: ${only(B, SA).length}; trim ${a.more.length} and ${b.more.length}`);
for (const k of [...only(A, SB), ...only(B, SA)].slice(0, 8)) console.log('  ' + k.slice(0, 220));
const same = names(a) === names(b);
if (!same) console.log('the names you can call differ');
if (only(A, SB).length + only(B, SA).length || !same) process.exit(1);
console.log('SAME TO A BALL');
