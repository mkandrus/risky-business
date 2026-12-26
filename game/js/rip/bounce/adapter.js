// A map of Lil Rippers (LUNCHBOY/lil-rippers) as a town for bouncy balls. His files (cities/, alley/, arena/) stay as they came, so that his next
// version can be laid over them. Everything a ball needs is an overlay, one file for each town next to this one:
//
//   export default town({
//     id, file        his map: '../cities/mexico/map.js'
//     edge            the ring of corners people stay inside: EDGE of his plan.js
//     rooms, doors, dares, ...     as in places.js, see LOCAL in local.js
//     overlay: async () => ({         loaded only when somebody goes there
//       surf:   { bus: { label: 'the bus', mat: 'tin', call: true, risk: 3 } }      new names, or changes to his
//       names:  { bus: { '*': 'bus', metal: 'bus.rail' } }        piece id -> what its surfaces are called here. '*': all others
//       drop:   ['public bowl']     pieces of his to leave out
//       items:  [piece(...)]        pieces of ours. The same id as one of his: ours instead of his
//       life:   (L) => {}           instead of his life.js, see cities/kit/life.js. his: what his file gave
//     }) })
import { inside } from '../roam/near.js';
import { fill, SURF } from './whole.js';
import { settle, even } from './even.js';
import { name } from './named.js';
const cache = new Map();
/** the document of the map kit, and the rules of the overlay. Pure: node and the page both start here */
async function plan(cf) {
  if (cache.has(cf.id)) return cache.get(cf.id);
  const his = await import(cf.file),
    { docOf } = await import('../cities/kit/doc.js'),
    { bowlPiece } = await import('./bowl.js'),
    C = his.CITY,
    over = (await cf.overlay?.()) || {},
    doc = C ? docOf(C) : { ...his.DOC, items: [...his.DOC.items] },
    at = C?.bowl || his.BOWL_AT || cf.bowl,
    ours = [...(at ? [bowlPiece(at, C?.arena || cf.arena)] : []), ...(over.items || [])],
    gone = new Set([...(over.drop || []), ...ours.map((q) => q.id), 'public bowl', 'bowl']);
  doc.id = cf.id;
  doc.surf = {
    ...SURF,
    ...doc.surf,
    bowl: { label: 'the top bowl', mat: 'wood', call: true, risk: 1.5 },
    ...over.surf,
  };
  doc.items = [...doc.items.filter((q) => !gone.has(q.id)), ...ours.filter((q) => !(over.drop || []).includes(q.id))];
  const q = { doc, C, over, his };
  cache.set(cf.id, q);
  return q;
}
/** the names a ball's surfaces have here, and where hands can hold on */
function finish(place, outs, { names = {}, skip }, cf) {
  place.filled = fill(place, outs, { bounds: cf.bounds, low: cf.deepY - 1, skip });
  for (const c of [...place.col, ...place.more]) {
    const n = names[c.of],
      s = typeof n === 'string' ? n : n && (n[c.s] ?? n['*']);
    if (s) c.s = s;
  }
  place.holds = outs.flatMap((o) => o.holds || []);
  place.seaY ??= cf.seaY; // where a ball gets wet
  return settle(name(place));
}
export function town(own) {
  const cf = { deepY: -2, ...own };
  const [x0, x1, z0, z1] = cf.edge.reduce(
    ([a, b, c, d], [x, z]) => [Math.min(a, x), Math.max(b, x), Math.min(c, z), Math.max(d, z)],
    [1e9, -1e9, 1e9, -1e9],
  );
  cf.bounds ||= [Math.max(-x0, x1) + 6, Math.max(-z0, z1) + 6];
  return {
    trip: cf.title,
    blurb: '',
    expo: 1.75,
    seaY: -40,
    play: [x0, x1, z0, z1, -0.6],
    sunBox: [x0, x1, z0, z1],
    doors: [],
    /** from how high solid.test.mjs looks for invisible walls: never from under the floor */
    eyes: [1.5, 5, 8.9],
    ride: {},
    help: ['Somebody', 'Here! It nearly got away.'],
    tunes: [cf.respawn[0], cf.respawn[1] + 0.5, cf.respawn[2]] /* where the boombox plays */,
    /** where the camera of the title stands, and what it looks at */
    title_: [
      [cf.respawn[0], cf.respawn[1] + 1.4, cf.respawn[2]],
      [cf.respawn[0] + Math.sin(cf.look) * 9, cf.respawn[1] + 1.8, cf.respawn[2] + Math.cos(cf.look) * 9],
    ],
    lost: ['is gone', 'It went over the roofs, and nobody saw where it came down.'],
    walk: (p) => {
      const { x, z } = p;
      inside(cf.edge, p);
      if (p.x !== x) p.x = even(p.x);
      if (p.z !== z) p.z = even(p.z);
    },
    ...cf,
    over: cf.gone || ['went over the houses', 'It cleared the last roof. You waited, and did not hear it come down.'],
    /** for the tests: what a ball touches */
    async make() {
      const q = await plan(cf),
        { assemble } = await import('../../map/core.js'),
        { outs, place } = assemble(q.doc);
      finish(place, outs, q.over, cf);
      Object.defineProperties(place, { outs: { value: outs }, doc: { value: q.doc } });
      return place;
    },
    /** for the game: what loadMap gives for Valparaíso */
    async bring(R, id, look, on = () => {}) {
      const q = await plan(cf),
        { show } = await import('./show.js');
      on(0.3);
      return show(R, cf, q, finish, on);
    },
  };
}
