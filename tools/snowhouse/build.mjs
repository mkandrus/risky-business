// The snow house again, from the file its makers left (commit 9ad840c) and what the photographs corrected. Never edit snowhouse.json by hand:
//   node tools/snowhouse/build.mjs && node assets-src/holds.mjs snowhouse
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { Place } from './kit.mjs';
import { buildFront } from './front.mjs';
import { buildPatio } from './patio.mjs';
import { buildSide } from './side.mjs';
import { WALL } from './parts.mjs';
const old = JSON.parse(execFileSync('git', ['show', '9ad840c:game/snowhouse/snowhouse.json'], { maxBuffer: 1e9, cwd: new URL('.', import.meta.url) })),
  P = new Place(old);
P.dye('own:stucco', '#a9a090', WALL); // a greyish khaki, as in the photographs: the old one went chocolate in the shade
buildFront(P);
buildPatio(P);
buildSide(P);
const out = JSON.stringify(P.file());
fs.writeFileSync(new URL('../../game/snowhouse/snowhouse.json', import.meta.url), out);
console.log(`snowhouse.json: ${(out.length / 1e6).toFixed(1)} MB, ${old.col.length} + ${old.more.length} solids`);
