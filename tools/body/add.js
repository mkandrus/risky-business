// Sculpt some pieces and add them to the packed wardrobe, leaving every other piece in it byte for byte. For a new piece when the others were
// packed from older sources: bake.js would sculpt and pack all of them again.
//   node tools/body/add.js pullover knit
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { add } from './pack.js';
import { CACHE } from './bake.js';
const here = path.dirname(fileURLToPath(import.meta.url)),
  names = process.argv.slice(2),
  { PIECES } = await import('./parts/index.js');
execFileSync('node', [path.join(here, 'bake.js'), ...names, '--nopack'], { stdio: 'inherit' });
await add(PIECES, names, CACHE, path.resolve(here, '../../game/data/body'));
