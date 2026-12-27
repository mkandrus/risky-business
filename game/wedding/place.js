// Puts the wedding together: the house from wedding.json (tools/wedding/build.mjs), the ground and the trees (base/), and the parts of the party
// (parts/). make() for the tests, bring() for the game. Loaded only when somebody goes there.
import { assemble } from '../js/map/core.js';
import { fill, SURF as MORE } from '../js/rip/bounce/whole.js';
import { settle } from '../js/rip/bounce/even.js';
import '../js/rip/cities/kit/doc.js';
import * as earth from './base/ground.js';
import * as green from './base/trees.js';
import { PARTS } from './parts/index.js';
import { SURF, clothMesh } from './kit/index.js';
import { ground } from './plan.js';
import { SKY } from './sky.js';
const ALL = [earth, green, ...Object.values(PARTS)],
  /** names that only say what a thing is made of: a thing that has a name of its own passes it on */
  PLAIN = new Set([
    'misc',
    'thin',
    'wood',
    'metal',
    'stone',
    'cloth',
    'plant',
    'pane',
    'pool',
    'house',
    'glass',
    'wall',
  ]);
export const docOf = () => ({
  id: 'wedding',
  surf: Object.assign({ ...MORE }, SURF, ...ALL.map((p) => p.surf || {})),
  light: SKY,
  shade: [
    [-24, -5, -22],
    [44, 14, 26],
  ],
  items: ALL.flatMap((p) => p.items || []),
});
/** house and party become one place. d: wedding.json as it was read, outs: the built pieces */
function join(d, doc, outs, own) {
  const surf = { ...doc.surf, ...d.surf },
    place = Object.assign(d, { name: 'wedding', surf, sun: SKY.sun }),
    fresh = [...own.col, ...own.more];
  // what is drawn and has no shape of its own yet gets one, measured against everything
  const all = { surf, col: [...d.col, ...own.col], more: [...d.more, ...own.more] },
    n = all.more.length;
  place.filled = fill(all, outs, { bounds: [60, 62], low: -3.4, high: 14 });
  for (const c of [...fresh, ...all.more.slice(n)]) {
    const it = outs.find((o) => o.item.id === c.of)?.item;
    if (it?.surf && it.surf !== 'misc' && PLAIN.has(c.s)) c.s = it.surf;
    // leaves overhead, hanging flags, strings, garlands, chains and chimes stop balls, not people
    if (!c.airy) {
      const low = c.c[1] - (Array.isArray(c.h) ? c.h[1] : c.h);
      if (
        c.s === 'flowers' ||
        c.s === 'pennant' ||
        c.s === 'flagline' ||
        c.s === 'garland' ||
        c.s === 'swingchain' ||
        c.s === 'chime' ||
        c.s === 'evileye' ||
        c.s === 'chandelier' ||
        (c.s === 'leaves' && low > ground(c.c[0], c.c[2]) + 1.15)
      )
        c.airy = 1;
    }
  }
  place.col = all.col;
  place.more = all.more;
  settle(place);
  return place;
}
async function house() {
  const at = new URL('./wedding.json', import.meta.url);
  if (globalThis.READ) return JSON.parse(globalThis.READ('wedding/wedding.json')); // Safari's engine in the tests
  if (globalThis.process?.versions?.node)
    return JSON.parse((await import(/* @vite-ignore */ 'node:fs')).readFileSync(at));
  return (await fetch(at)).json();
}
export async function make() {
  const doc = docOf(),
    { outs, place: own } = assemble(doc),
    d = await house(),
    drawn = d.mesh,
    place = join(d, doc, outs, own);
  // for the tests: everything that is drawn, cloth too
  Object.defineProperty(place, 'mesh', { configurable: true, get: () => ({ ...drawn, ...own.mesh, ...clothMesh(outs) }) }); // prettier-ignore
  Object.defineProperties(place, { outs: { value: [...outs, shell(drawn)] }, doc: { value: doc } });
  return place;
}
/** the house as one piece of the map kit, for tools/level.mjs */
function shell(mesh) {
  const geo = {},
    raw = (b, T) => {
      const s = atob(b),
        u = Uint8Array.from(s, (c) => c.charCodeAt(0));
      return new T(u.buffer);
    };
  for (const [k, m] of Object.entries(mesh)) {
    const q = raw(m.p, Uint16Array),
      c = raw(m.c, Uint8Array),
      w = c.length / m.n,
      g = (geo[`near|${k.replace('|', ' ')}`] = { p: [], n: [], c: [], i: Array.from(raw(m.i, m.wide ? Uint32Array : Uint16Array)) }); // prettier-ignore
    for (let i = 0; i < m.n; i++) for (let e = 0; e < 3; e++) g.p.push((q[i * 3 + e] / 65535) * m.ext[e] + m.min[e]), g.c.push(c[i * w + e] / 255); // prettier-ignore
  }
  return { item: { id: 'house', at: [0, 0, 0] }, geo, plants: [], pics: [], col: [], more: [] };
}
export async function bring(R, id, look, on = () => {}) {
  const { show } = await import('./show.js');
  return show(R, { doc: docOf(), join, SKY, PARTS }, on);
}
