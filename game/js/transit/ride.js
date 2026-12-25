// One ride, made up from a city and a seed. In words: node assets-src/transit/ride.mjs valparaiso 7
import { RULES, ATTENTION, FAIR, fits } from './rules.js';
import { CITIES } from './cities.js';
import { bothered, temper, chain, lossFor } from './trouble.js';
import { size } from './plan.js';

/** same words, same numbers */
function dice(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rnd = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const mix = (l) => l.map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return { rnd, mix, int: (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick: (l) => l[Math.floor(rnd() * l.length)] };
}

/** o.from, o.to: the stations where it begins and ends. o.only: kinds of goal that may be given. o.custom: which custom of the city. o.animals: false leaves them at home */
export function makeRide(id, seed, o = {}) {
  const C = CITIES[id], D = dice(id + '/' + seed), at0 = C.stops.indexOf(o.from), at1 = C.stops.indexOf(o.to), LEGS = o.to ? Math.abs(at1 - at0) : C.legs || 4;
  /* the way there: some stops in a row, either direction, and something happening between each two */
  const line = D.rnd() < 0.5 ? C.stops : [...C.stops].reverse(), at = D.int(0, line.length - LEGS - 1);
  const stops = o.to ? (at0 < at1 ? C.stops.slice(at0, at1 + 1) : C.stops.slice(at1, at0 + 1).reverse()) : line.slice(at, at + LEGS + 1), ev = D.mix(C.events);
  const legs = Array.from({ length: LEGS }, (_, i) => ({ from: stops[i], to: stops[i + 1], secs: D.int(...C.secs), what: ev[i][0], tag: ev[i][1] }));
  /* the guard. The city decides roughly how awake they are, the day decides the rest */
  const [name, role, hat, habit, remote] = D.pick(C.guards), level = Math.max(1, Math.min(5, C.attention + D.pick([-2, -1, 0, 0, 0, 1, 1, 2])));
  const guard = { name, role, hat, habit, remote, level, why: C.why[level] };
  const custom = o.custom === undefined ? D.pick(C.customs) : C.customs[o.custom];
  const ride = { id, seed, o, C, legs, guard, custom, mood: D.pick(C.moods) };
  /* now and then a crowd hasn't got three goals in it. Then that bus was full, and we take the next one */
  do {
    ride.people = boardAll(C, D, o, LEGS);
    ride.slots = pickGoals(ride, D);
  } while (ride.slots.some((s) => !s.length));
  /* about two goals in three go wrong by losing the ball, each in its own way. The rest only cost you your dignity */
  const used = new Set();
  for (const g of ride.slots.flat()) g.loss = !g.rule.loses && D.rnd() < 0.68 ? lossFor(ride, g, D, used) : null;
  /* the longest row of dominoes standing at any moment */
  ride.chains = legs.flatMap((_, leg) => ride.people.filter((p) => p.on <= leg && leg <= p.off && !p.tags.includes('asleep')).map((p) => ({ leg, ...chain(ride, leg, p) })));
  return ride;
}

/** who rides: `on` and `off` are their first and last leg. Somebody gets on at every stop, in a place that is free, with something nobody else has */
function boardAll(C, D, o, LEGS) {
  const crowd = o.animals === false ? C.people.filter((p) => !p[1].includes('animal')) : C.people;
  const people = [], free = (l, taken) => l.filter((q) => !taken.includes(q[0])), queue = D.mix(crowd), left = (l, taken) => l.filter((x) => !taken.includes(x));
  const board = (leg) => {
    const [name, tags, does, has, line] = queue.pop(), [doing, more] = D.pick(does), carried = people.map((p) => p.has);
    const mine = D.pick(left(has, carried.filter((h) => h !== 'none'))) || 'none', thing = C.things[mine];
    const off = Math.min(LEGS - 1, leg + D.pick([1, 1, 2, 3, 3])), taken = people.filter((p) => p.off >= leg).map((p) => p.spot);
    const [spot, x, z] = D.pick(free(more.includes('standing') ? C.stands : C.seats, taken)) || D.pick(free([...C.seats, ...C.stands], taken)), S = size(C);
    const all = [...new Set(`${tags} ${more} ${thing?.[2] || ''}`.trim().split(/\s+/))];
    people.push({ name, doing, line, has: mine, thing, spot, at: [(x * S[0]) / 2, (z * S[1]) / 2], on: leg, off, tags: all, temper: temper(all, D), way: D.rnd() });
  };
  for (let i = 0; i < C.aboard; i++) board(0);
  for (let leg = 1; leg < LEGS; leg++) board(leg);
  return people;
}

/** every way to fill a rule's parts from `leg` on that lasts long enough */
function castings(ride, rule, leg, busy) {
  if (rule.guard && (ride.guard.level < rule.guard[0] || ride.guard.level > rule.guard[1])) return [];
  if ((rule.staffed && ride.guard.remote) || (ride.o.only && !ride.o.only.includes(rule.id))) return [];
  const LEGS = ride.legs.length;
  const who = (needs) => ride.people.filter((p) => p.on <= leg && p.off >= leg + FAIR - 1 && !busy.has(p) && fits(p.tags, needs.replace('@stirs', ride.custom.stirs)) && (!rule.temper || needs !== rule.a || rule.temper.split('|').includes(p.temper)));
  let l = rule.a ? who(rule.a).map((a) => ({ a })) : [{}];
  if (rule.b) l = l.flatMap((c) => who(rule.b).filter((b) => b !== c.a).map((b) => ({ ...c, b })));
  return l
    .map((c) => ({ rule, ...c, from: leg, to: Math.min(LEGS - 1, c.a?.off ?? 9, c.b?.off ?? 9) }))
    .flatMap((c) => {
      if (rule.leg !== 'doors') return [c];
      /* the doors that open at the end of its last leg, but never the first ones: there is always a warning */
      return ride.legs.map((l, to) => ({ ...c, to, stop: l.to })).slice(leg + FAIR - 1, LEGS - 1);
    })
    .filter((c) => !rule.leg || rule.leg === 'doors' || ride.legs.slice(c.from, c.to + 1).some((l) => l.tag === rule.leg));
}

/** three goals. When somebody walks out with one, the next in its slot takes over: the same goal with somebody else, or a new one */
function pickGoals(ride, D) {
  const LEGS = ride.legs.length, used = new Set(), slots = [], all = () => slots.flat();
  const cast = (rule, leg) => {
    const busy = new Set(all().filter((g) => g.to >= leg).flatMap((g) => [g.a, g.b])); /* one goal each: nobody has to be asleep and woken */
    return D.mix(castings(ride, rule, leg, busy))[0];
  };
  const fresh = (leg, lasting) => {
    /* often what this city is like comes first. Goals that need no passenger come last or not at all: the people are the point */
    const alone = D.rnd() < 0.25, city = D.rnd() < 0.25;
    const rank = (r) => (lasting && r.first ? -2 : r.id === 'custom' && city ? -1 : r.a || alone ? 0 : 1);
    const order = D.mix(RULES).sort((x, y) => rank(x) - rank(y));
    for (const rule of order) {
      const g = !used.has(rule.id) && (rule.a || !all().some((x) => !x.rule.a)) && cast(rule, leg);
      if (g && (!lasting || g.to === LEGS - 1)) return used.add(rule.id), g;
    }
  };
  /* the first one is always there until the last stop, so there is never a ride with nothing left to do */
  for (let i = 0; i < 3; i++) slots.push([fresh(0, i === 0)].filter(Boolean));
  for (const s of slots) {
    const g = s[0], leg = g ? g.to + 1 : LEGS;
    if (leg + FAIR > LEGS) continue;
    const heir = g.a && cast(g.rule, leg), next = heir || fresh(leg);
    if (next) s.push(next);
  }
  return slots;
}

/** what the player reads */
export function words(ride, g) {
  const { C, guard, legs } = ride, LEGS = legs.length, last = Math.max(...[g.a, g.b].filter(Boolean).map((p) => p.off), 0);
  const low = (n) => n?.replace(/^The /, 'the '), up = (s) => s.replace(/(^|[.?!] )the /g, '$1The ');
  const c = { a: low(g.a?.name), b: low(g.b?.name), G: guard.name, hat: guard.hat, ride: C.ride, custom: ride.custom, stop: g.stop, outside: C.outside, open: C.open,
    off: last < LEGS - 1 && g.a && legs[g.a.off].to, of: (r, tag) => (g[r].thing?.[2].split(' ').includes(tag) ? g[r].thing[1] : undefined) };
  const T = { ...g.rule, ...g.rule.twist?.find(([needs]) => fits(g.a.tags, needs))?.[1] };
  const near = [g.a, g.b].some((p) => p?.spot === C.seats[0][0]), moment = legs.slice(g.from, g.to + 1).find((l) => g.rule.helps.includes(l.tag));
  return { title: up(T.title(c)), how: up(T.how(c)), wrong: up(g.loss ? g.loss.t : T.wrong(c)).replace('The Voice turns round', 'The Voice breathes in'), back: g.loss && up(g.loss.back), fate: g.loss ? g.loss.fate : g.rule.loses, says: g.loss ? '' : g.a && `${g.a.name}: ${g.a.line[0] === '(' ? g.a.line : `“${g.a.line}”`}`,
    moment: moment && `after ${moment.from} (${moment.what})`, near, cheek: Math.min(5, g.rule.cheek + (guard.level > 3) + near) };
}

export function print(ride) {
  const { C, legs, guard, people } = ride, LEGS = legs.length, A = ATTENTION[guard.level], out = [], say = (s = '') => out.push(s);
  say(`${C.title.toUpperCase()}, ride ${ride.seed}. ${C.vehicle}: ${ride.mood}.`);
  say(`Today: ${ride.custom.n}`);
  const [w, l, h] = size(C);
  say(`Inside: ${w.toFixed(1)} x ${l.toFixed(1)} m, ${h.toFixed(1)} high. ${C.fear}`);
  say(`\nSTOPS. ${C.rhythm}`);
  for (const l of legs) say(`  ${l.from} > ${l.to}, ${l.secs} s: ${l.what}`);
  say(`\nABOARD`);
  for (const p of people) say(`  ${p.name}, ${p.doing}. ${p.thing ? `Has ${p.thing[0]}. ` : ''}${p.spot[0].toUpperCase() + p.spot.slice(1)}. ${p.on ? `Gets on at ${legs[p.on].from}` : 'Aboard'}, ${p.off < LEGS - 1 ? `off at ${legs[p.off].to}` : 'stays on'}.${p.tags.includes('asleep') ? '' : ` Bothered: ${bothered(p)}.`} [${p.tags.join(', ')} / ${p.temper}]`);
  say(`\nGUARD  ${guard.name}, ${guard.role}. Attention ${guard.level}/5, ${A.word}: ${guard.why}.`);
  say(`  Looks up every ${A.looks} s, hears ${A.hears}x, ${A.strikes} strikes. Habit: ${guard.habit}. Caught: the ball goes to ${C.lost}.`);
  const best = [...ride.chains].sort((a, b) => b.steps.length - a.steps.length)[0];
  if (best?.steps.length) say(`\nDOMINOES  After ${legs[best.leg].from}, startle ${best.first.name.replace(/^The /, 'the ')}: ${best.steps.map((x, i) => (i ? x.replace(/^The /, 'the ') : x)).join(' > ')}.`.replace(/(shushes|louder than) The /g, '$1 the '));
  say(`\nTO DO`);
  ride.slots.forEach((s, i) => s.forEach((g, k) => {
    const w = words(ride, g);
    if (k) say(`     Then ${g.rule === s[0].rule ? 'the same goal finds somebody new' : 'it is crossed out and a new one is scribbled in'}:`);
    say(`  ${k ? ' >' : i + 1 + '.'} ${w.title}  (cheek ${w.cheek}${w.near ? ', right under the guard’s nose' : ''})`);
    say(`     How: ${w.how}${w.moment ? ` Best moment: ${w.moment}.` : ''}`);
    say(`     ${g.loss ? 'You lose it' : 'Goes wrong'}: ${w.wrong}${w.says ? ' ' + w.says : ''}`);
    if (w.back) say(`     Getting it back (${w.fate}): ${w.back}`);
    if (g.to < LEGS - 1 && g.a) say(`     Until ${legs[g.to].to}, where ${[g.a, g.b].filter((p) => p?.off === g.to).map((p) => p.name).join(' and ')} gets off. They start packing up one stop before, and from then on it pays double.`);
  }));
  return out.join('\n');
}
