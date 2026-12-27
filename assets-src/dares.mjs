// How findable is every dare? A fixed number of solver tries from every ordinary standing place, with fixed dice, so two versions of a town can be compared.
//   node assets-src/dares.mjs valparaiso [tries, 1500]        FIRST=1 measures the first, photographed Valparaíso instead of the painted one
// hits: throws that work, per thousand tries, over all places.   from: how many of the places have at least one.
import { readPlace } from './mapfile.mjs';
const { Physics } = await import('../game/js/physics.js'), { solve } = await import('../game/js/shots.js'), { PLACES } = await import('../game/js/places.js');
const [name = 'valparaiso', N = 1500] = process.argv.slice(2), place = await readPlace(name, !!process.env.FIRST), cf = PLACES[name];
let seed = 1; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const ph = new Physics(place, cf), poses = place.life?.(ph, place) || {}; ph.now = 0;
const S = [...cf.spots, ...cf.homes, [3.8, -5.2], [3.4, -6.2]].map(([x, z]) => ({ x, y: ph.ground(x, 1.5, z), z }));
// where a dare is asked for as well, on other levels too. Only tried when none of the places above works
const POSTS = (cf.posts || []).map(([x, z, f = 0]) => ({ x, y: ph.ground(x, f + 1.5, z), z }));
let total = 0;
for (const [id, title, call] of cf.dares) { if (process.env.ONLY && !process.env.ONLY.split(',').includes(id)) continue;
  if (call.hits.some((h) => !ph.surf[h])) { console.log(id.padEnd(5), 'needs the game'); continue; }
  let n = 0, from = 0, at = S;
  for (const list of [S, POSTS]) { if (n) break; at = list; for (const p of list) for (const now of poses[call.hits[0]] ? [3.2, 4, 4.6, 5.2] : [0]) {
    seed = 99 + list.indexOf(p) * 7; ph.now = now;
    const g = solve(ph, place, poses, p, { x: p.x + 0.2, y: p.y + 1.4, z: p.z }, { r: 0.045, e: 0.885, ex: 0.6 }, { call: { ...call }, tries: +N / (poses[call.hits[0]] ? 4 : 1), enough: 1e9 }); let r; do r = g.next(); while (!r.done);
    n += r.value.length; if (r.value.length) from++;
  } }
  console.log(id.padEnd(5), title.padEnd(56), ((n / (at.length || 1) / N) * 1000).toFixed(1).padStart(7), 'per 1000  ', String(n).padStart(6), 'hits   from', from, 'of', at.length, at === POSTS ? 'posts' : ''); total += n;
}
