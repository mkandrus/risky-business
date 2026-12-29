// Is a dare fair from here? The meter, the dare run and the map test (assets-src/map.test.mjs) all ask this file, so a dare that
// is handed out always has a throw that works. No drawing in here: it runs in node too.
import { Judge, simulate } from './shots.js';
import { DT } from './physics.js';
import { handOf, throwAt } from './sim/throw.js';
/**
 * would a throw at this power, with this aim, do the job and come back to somewhere you can reach?
 * o: { phys, place, ball, who: where the catcher stands, hand, aim, lob, t: when it leaves the hand }
 */
export function lands(o, call, power) {
  const w = landing(o, call, power);
  let r = w.next();
  while (!r.done) r = w.next();
  return r.value;
}
/** the same a piece at a time, so a slow phone can spread one throw over several pictures: runs until done, and stops for breath every PIECE steps */
const PIECE = 24;
export function* landing(o, call, power) {
  const { phys, place, who: p } = o,
    j = new Judge(call, o.twice),
    b = throwAt(phys, o.ball, o.hand, o.aim, power, o.lob, o.t);
  let ok = false,
    from = 0;
  const bin = call.into && place.col.find((x) => x.t === 'cup' && x.s === call.into),
    hit = (e) => {
      j.feed(e);
      if (call.sac && j.ready) {
        ok = true;
        return false;
      }
      if (j.fail && !bin) return false;
    },
    step = (s, n) => {
      const i = from + n;
      if (i % 2 || call.sac) return;
      const t = i * DT;
      if (bin) {
        if (
          j.ready &&
          Math.hypot(s.x - bin.c[0], s.z - bin.c[2]) < bin.r - 0.02 &&
          s.y < bin.c[1] + bin.h - 0.12 &&
          s.y > bin.c[1] - bin.h
        ) {
          ok = true;
          return false;
        }
        return;
      }
      if (t < 0.3 || !j.ready) return;
      if (!call.hits.length && !j.events.some((e) => e.s !== 'ground' && e.v > 0.8 && phys.surf[e.s]?.call)) return;
      const y = s.y - p.y,
        D = Math.hypot(s.x - p.x, s.z - p.z);
      if (y > 0.45 && y < 1.9 && D < 0.8 + 4.2 * Math.max(0, t - 0.3)) {
        ok = true;
        return false;
      }
    };
  /* anything that says stop, stops all of it, not just this piece */
  let over = false;
  const stops = (f) => (a, b) => {
    const r = f(a, b);
    if (r === false) over = true;
    return r;
  };
  const onHit = stops(hit),
    onStep = stops(step),
    all = Math.round((bin ? 4 : 3.3) / DT);
  for (; from < all && !over && !b.wet; from += PIECE) {
    if (from) yield;
    simulate(phys, b, Math.min(PIECE, all - from) * DT, onHit, onStep);
  }
  return ok;
}
const STEPS = 20;
/** less of the meter than this, and it is not a dare but a trap */
export const FAIR = 0.09;
/** can you see the place this throw goes for, past your own shoulder? Gives the place, or null. skip: who may be in the way */
export function inView(phys, p, b, skip = 'crew', t = 0) {
  let hit = null;
  simulate(phys, { ...b }, 2.5, (e) => {
    hit = { x: e.x, y: e.y, z: e.z };
    return false;
  });
  if (!hit) return null;
  const yaw = Math.atan2(hit.x - p.x, hit.z - p.z),
    s = Math.sin(yaw),
    c = Math.cos(yaw),
    clear = (x, y, z, from, short) => {
      const dx = hit.x - x,
        dy = hit.y - y,
        dz = hit.z - z,
        l = Math.hypot(dx, dy, dz),
        k = from / l;
      return (
        phys.ray(x + dx * k, y + dy * k, z + dz * k, dx / l, dy / l, dz / l, l, t, 0, skip) >=
        l - (from > 1 ? from : 0) - short
      );
    };
  if (!clear(p.x, p.y + 1.62, p.z, 0.5, 0.75)) return null;
  return clear(p.x - s * 1.6 - c * 0.5, p.y + 1.65, p.z - c * 1.6 + s * 0.5, 1.7, 0.3) ? hit : null;
}
/** how much of the power meter does the job, 0 to 1, standing at p ({ x, y, z, tall }) and aiming at that place. In steps: it is a lot of sums.
 * o.strict: count an exact part the way the meter does, where a whole notch has to work and not just its middle */
export function* openness(o, call, p, hit) {
  const yaw = Math.atan2(hit.x - p.x, hit.z - p.z),
    q = { ...o, who: p, aim: hit, lob: !!call.back, hand: handOf(p, yaw, call.back ? 1 : 0) };
  const fine = o.strict && call.hits.some((s) => s.includes('.')),
    at = (i, d) => lands(q, call, (i + 0.5) / STEPS + d);
  let n = 0;
  for (let i = 0; i < STEPS; i++) {
    if (at(i, 0) && (!fine || (at(i, -0.35 / 30) && at(i, 0.35 / 30)))) n++;
    yield;
  }
  return n / STEPS;
}
/** all the steps at once */
export function whole(gen) {
  let r;
  while (!(r = gen.next()).done);
  return r.value;
}
// ---- a dare run. n: how many you have made ----
export const wanted = (n) => 2.5 + n * 0.85;
/** of the throws the finder made up, those worth a closer look */
export const shortlist = (found, n, seen) =>
  found
    .filter(
      ({ call: { hits } }) =>
        hits[0] !== 'ground' &&
        hits.some((s) => s !== 'ground') &&
        !seen.includes(hits.join()) &&
        hits.length <= 1 + Math.ceil(n / 2.5) &&
        !(n < 2 && hits.includes('ground')),
    )
    .sort((a, b) => Math.abs(a.r - wanted(n)) - Math.abs(b.r - wanted(n)))
    .slice(0, 16);
/** how well one of those suits this moment: { q, hit, open, s }. s under -4: not fair, never ask for it */
export function* rating(o, q, p, n, want = wanted(n), rnd = Math.random) {
  const hit = inView(o.phys, p, q.b, o.skip, o.t);
  if (!hit) return { q, s: -9 };
  const open = yield* openness(o, q.call, p, hit);
  if (open < FAIR) return { q, hit, open, s: -5 + open };
  const aim = 0.55 + (0.16 - 0.55) * Math.min(1, Math.max(0, n / 10));
  return {
    q,
    hit,
    open,
    s:
      -(Math.hypot(hit.x - p.x, hit.z - p.z) < 3 ? 0.45 : 0) -
      (n < 2 && open < 0.35 ? 0.8 : 0) -
      Math.abs(open - aim) * 1.6 -
      Math.abs(q.r - want) * 0.1 +
      rnd() * 0.16,
  };
}
/** later in a run a dare gets a twist, but only one that can still be done from here */
export function twist(o, r, p, n, rnd = Math.random) {
  const c = { ...r.q.call, hits: [...r.q.call.hits] };
  let k = null;
  if (n >= 3 && rnd() < 0.3) k = 'spin';
  else if (n >= 5 && rnd() < 0.25) k = c.hits.at(-1) !== 'ground' && rnd() < 0.5 ? 'air' : 'jump';
  else if (n >= 4 && c.hits.length === 1 && rnd() < 0.25) k = 'back';
  if (!k) return c;
  const t = { ...c, [k]: true };
  return whole(openness(o, t, p, r.hit)) < FAIR ? c : t;
}
