// Sculpt every piece and pack them for the game.
//   node tools/body/bake.js                 only pieces whose source changed
//   node tools/body/bake.js tee cap         just these, then pack
//   node tools/body/bake.js --all           everything
//   --quick                                 coarse, for looking while working (never packs)
// Finished pieces wait in previews/body-cache, so a change to one hat does not cost a full bake.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sculpt } from './mesh.js';
import { pack } from './pack.js';
const here = path.dirname(fileURLToPath(import.meta.url)),
  root = path.resolve(here, '../..');
export const CACHE = path.join(root, 'previews/body-cache');
const num = (p) => p.name + '.json';

if (!isMainThread) {
  const { PIECES, covers } = await import('./parts/index.js');
  parentPort.on('message', ({ name, quick }) => {
    const p = PIECES.find((q) => q.name === name),
      parts = [
        'main',
        ...new Set([...(p.areas || []), ...(p.strips || []), ...(p.discs ? [p.discs] : [])].map((a) => a.id)),
      ].filter((v, i, a) => a.indexOf(v) === i),
      m = sculpt(p.f, {
        ...p,
        weight: p.dear
          ? (x, y, z) => (p.dear.some((g) => Math.abs(g(x, y, z)) < 0.002) ? 14 : (p.weight?.(x, y, z) ?? 1))
          : p.weight,
        cell: p.cell * (quick ? 1.5 : 1),
        areas: p.areas?.map((a) => ({ ...a, id: parts.indexOf(a.id) })),
        discs: p.discs && { ...p.discs, id: parts.indexOf(p.discs.id) },
        strips: p.strips?.map((a) => ({ ...a, id: parts.indexOf(a.id) })),
      });
    if (p.after) p.after(m);
    const r3 = (a, k = 1e5) => a.map((v) => Math.round(v * k) / k);
    fs.writeFileSync(
      path.join(CACHE, num(p)),
      JSON.stringify({
        name,
        slot: p.slot,
        parts,
        bind: p.bind,
        print: p.print,
        meta: p.meta,
        P: r3(m.P),
        N: r3(m.N, 1e3),
        AO: r3(m.AO, 1e2),
        T: r3(m.T, 1e2),
        A: m.A,
        F: m.F,
      }),
    );
    parentPort.postMessage(name);
  });
  void covers;
  void workerData;
} else if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    quick = args.includes('--quick'),
    names = args.filter((a) => a[0] !== '-');
  const { PIECES } = await import('./parts/index.js');
  fs.mkdirSync(CACHE, { recursive: true });
  const todo = PIECES.filter((p) => {
    if (names.length) return names.some((n) => p.name === n || (n.endsWith('*') && p.name.startsWith(n.slice(0, -1))));
    if (args.includes('--all')) return true;
    const f = path.join(CACHE, num(p));
    return !fs.existsSync(f) || fs.statSync(f).mtimeMs < fs.statSync(path.join(here, 'parts', p.file)).mtimeMs;
  }).map((p) => p.name);
  const n = Math.min(todo.length, Math.max(1, Math.min(6, os.cpus().length - 6)));
  await Promise.all(
    Array.from(
      { length: n },
      () =>
        new Promise((done, bad) => {
          const w = new Worker(fileURLToPath(import.meta.url), { resourceLimits: { maxOldGenerationSizeMb: 1500 } }),
            next = () => (todo.length ? w.postMessage({ name: todo.shift(), quick }) : (w.terminate(), done()));
          w.on('message', next);
          w.on('error', bad);
          next();
        }),
    ),
  );
  if (!quick && !args.includes('--nopack')) await pack(PIECES, CACHE, path.join(root, 'game/data/body'));
}
export const cached = (name) => JSON.parse(fs.readFileSync(path.join(CACHE, name + '.json')));
