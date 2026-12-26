// Can everything you see be called? solid.test.mjs says that a ball bounces off it; this one stands wherever a player can stand, looks round,
// and counts how much of what the reticle lands on refuses to be a target.
//   node assets-src/call.test.mjs [town] [-v]      -v lists what can't be called
import { Physics } from '../game/js/physics.js';
import { PLACES } from '../game/js/places.js';
import { call } from '../game/js/net/clean.js';
import { counts } from '../game/js/parts.js';
import { readPlace } from './mapfile.mjs';
/* per cent of the view that may refuse. A new place gets 3. The older ones: far houses, the neighbours' and what is called `misc` there */
const LIMIT = {
    valparaiso: 18,
    bangkok: 9,
    snowhouse: 10,
    chapel: 12,
    airport: 100 /* no shots are called in the baggage hall */,
  },
  LOOKS = 90,
  args = process.argv.slice(2),
  loud = args.includes('-v'),
  only = args.filter((a) => a[0] !== '-');
export function survey(place, cf) {
  const ph = new Physics(place, cf),
    out = {},
    [x0, x1, z0, z1] = cf.play,
    n = Math.max(1.5, Math.sqrt(((x1 - x0) * (z1 - z0)) / 160));
  let all = 0,
    stands = 0,
    wrong = 0;
  for (let x = x0 + 0.7; x < x1; x += n)
    for (let z = z0 + 0.7; z < z1; z += n)
      for (const top of [9, 1.2]) {
        const y = ph.ground(x, top, z, 0, 'feet');
        if (!(y > -3 && y < top - 0.3) || ph.near(x, y + 1.6, z).d < 0.35 || ph.near(x, y + 0.8, z).d < 0.3) continue;
        const p = { x, z };
        cf.walk?.(p);
        if (Math.hypot(p.x - x, p.z - z) > 0.01) continue;
        stands++;
        for (let i = 0; i < LOOKS; i++) {
          const a = i * 2.39996,
            e = -0.6 + ((i + 0.5) / LOOKS) * 1.3,
            dx = Math.sin(a) * Math.cos(e),
            dy = Math.sin(e),
            dz = Math.cos(a) * Math.cos(e),
            d = ph.ray(x, y + 1.6, z, dx, dy, dz, 40, 0, 0, 'you');
          if (d >= 40) continue; // the sky
          const { s, p: own } = ph.hit,
            q = (out[s] ||= { n: 0, call: !!ph.surf[s]?.call, label: ph.surf[s]?.label });
          q.n++;
          all++;
          // and a ball that touches it there does count for it
          if (q.call && !counts(s, { s, p: own })) wrong++;
        }
      }
  const no = Object.entries(out).filter(([, q]) => !q.call).sort((a, b) => b[1].n - a[1].n); // prettier-ignore
  return {
    part: (no.reduce((s, [, q]) => s + q.n, 0) / Math.max(1, all)) * 100,
    no,
    all,
    stands,
    wrong,
    surf: ph.surf,
  };
}
if (process.argv[1]?.endsWith('call.test.mjs')) {
  let ok = true;
  for (const t of only.length ? only : Object.keys(PLACES)) {
    const r = survey(await readPlace(t), PLACES[t]),
      can = Object.entries(r.surf).filter(([k, q]) => q.call && !k.includes('.')),
      // two things with one name: you call one, hit the other, and it doesn't count
      named = Object.groupBy(can, ([, q]) => q.label),
      twins = Object.entries(named).filter(([, l]) => l.length > 1).map(([n, l]) => `${n} (${l.map(([k]) => k)})`), // prettier-ignore
      // a name that the net throws away can't be called with friends
      mute = can.filter(([k]) => !call({ hits: [k] })).map(([k]) => k),
      fresh = !(t in LIMIT) && !['perugia'].includes(t),
      good = r.part <= (LIMIT[t] ?? 3) && r.stands > 9 && !r.wrong && !mute.length && !(fresh && twins.length);
    ok &&= good;
    console.log(`${t}: ${r.part.toFixed(1)}% of what you see can't be called, from ${r.stands} places; ${can.length} things to call${good ? '' : '  <-- NOT GOOD'}`); // prettier-ignore
    if (mute.length) console.log('  not over the net: ' + mute.join(', '));
    if (twins.length && (fresh || loud)) console.log('  the same name twice: ' + twins.join(', '));
    if (loud || !good) for (const [k, q] of r.no.slice(0, 12)) console.log(`  ${((q.n / r.all) * 100).toFixed(1)}%  ${k}: ${q.label}`); // prettier-ignore
  }
  if (!ok) {
    console.log('FAILED');
    process.exit(1);
  }
  console.log('ALL CALLABLE');
}
