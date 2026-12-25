// 2000 rides per city: is every goal possible, is any given twice, and how much variety is there? node check.mjs
import { makeRide, words, print } from '../../game/js/transit/ride.js';
import { FAIR } from '../../game/js/transit/rules.js';
import { CITIES } from '../../game/js/transit/cities.js';
const N = 2000;
let bad = 0;
const top = (m) => [...m].sort((a, b) => b[1] - a[1]), count = (m, k) => m.set(k, (m.get(k) || 0) + 1), pc = (n, d) => ((100 * n) / d).toFixed(1) + '%';
/* reads the tags its own way, not with the generator's own test, and rides along leg by leg */
const has = (p, needs) => {
  for (const n of needs.split(' ')) {
    if (n.startsWith('!') && p.tags.indexOf(n.slice(1)) >= 0) return false;
    if (!n.startsWith('!') && !p.tags.some((t) => ('|' + n + '|').includes('|' + t + '|'))) return false;
  }
  return true;
};
function faults(r) {
  const LEGS = r.legs.length, f = [], goals = r.slots.flat(), titles = goals.map((g) => words(r, g).title);
  if (r.slots.length !== 3 || r.slots.some((s) => !s.length)) f.push('fewer than 3 goals');
  if (new Set(titles).size < titles.length) f.push('same goal twice');
  if (new Set(r.slots.map((s) => s[0]?.rule.id)).size < 3) f.push('same kind of goal twice at the start');
  if (!goals.some((g) => g.from === 0 && g.to === LEGS - 1)) f.push('nothing lasts');
  for (const g of goals) {
    if (g.to - g.from + 1 < FAIR) f.push(g.rule.id + ': too short');
    if (g.a && g.a === g.b) f.push(g.rule.id + ': one person, two parts');
    for (const k of ['a', 'b']) if (g.rule[k] && !g[k]) f.push(g.rule.id + ': part not filled');
    for (let leg = g.from; leg <= g.to; leg++) {
      const aboard = r.people.filter((p) => p.on <= leg && leg <= p.off);
      for (const k of ['a', 'b']) if (g[k] && !(aboard.includes(g[k]) && has(g[k], g.rule[k].replace('@stirs', r.custom.stirs)))) f.push(`${g.rule.id}: ${g[k].name} can't on leg ${leg}`);
      for (const o of goals) if (o !== g && o.from <= leg && leg <= o.to && [o.a, o.b].some((p) => p && (p === g.a || p === g.b))) f.push('one person in two goals at once');
    }
    if (g.a?.tags.includes('asleep') && /says something|stand up|clap|hands it back|hold on"|every sentence/.test(words(r, g).title)) f.push(g.rule.id + ': asked of a sleeper');
    if (g.a?.tags.includes('animal') && !['lull', 'wake', 'smuggler', 'between'].includes(g.rule.id)) f.push(g.rule.id + ': asked of an animal');
    if (g.rule.guard && (r.guard.level < g.rule.guard[0] || r.guard.level > g.rule.guard[1])) f.push(g.rule.id + ': wrong guard');
    if (g.rule.leg === 'doors' ? r.legs[g.to].to !== g.stop : g.rule.leg && !r.legs.some((l, i) => l.tag === g.rule.leg && i >= g.from && i <= g.to)) f.push(g.rule.id + ': the ride never does that');
  }
  for (let leg = 0; leg < LEGS; leg++) {
    const spots = r.people.filter((p) => p.on <= leg && leg <= p.off).map((p) => p.spot);
    if (new Set(spots).size < spots.length) f.push('two people in one place');
  }
  for (const g of goals.filter((q) => q.loss)) {
    const k = g.loss.k;
    if (k && (k.on > g.from || k.off < g.to)) f.push('lost to somebody who is not there');
    if (r.guard.remote && ['called'].includes(g.loss.id)) f.push('a voice with hands');
    if (!g.loss.back || !['aboard', 'office', 'gone'].includes(g.loss.fate)) f.push('no word on getting it back');
  }
  if (r.guard.remote && goals.some((g) => g.rule.staffed)) f.push('a goal that needs a guard who is there');
  for (const c of r.chains) if (new Set(c.steps).size < c.steps.length) f.push('somebody falls twice');
  if (/undefined|null|NaN|@/.test(print(r))) f.push('a hole in the text');
  return f;
}
for (const id of Object.keys(CITIES)) {
  const sets = new Map(), kinds = new Map(), titles = new Map(), rules = new Map(), wrong = new Map(), levels = new Map();
  const fates = new Map(), ways = new Map(), ends = new Map(), mood = new Map();
  let shut = 0, asked = 0, links = 0, crowd = 0, twists = 0, walk = 0, heir = 0, fresh = 0, orphan = 0, three = 0;
  for (let s = 1; s <= N; s++) {
    const r = makeRide(id, s);
    if (print(r) !== print(makeRide(id, s))) count(wrong, 'not the same twice');
    for (const f of new Set(faults(r))) count(wrong, f);
    for (const g of r.slots.flat()) asked++, count(fates, g.loss?.fate || g.rule.loses || 'dignity only'), count(ways, g.loss ? g.loss.id : g.rule.loses ? 'its own way' : 'dignity only');
    const best = Math.max(0, ...r.chains.map((c) => c.steps.length));
    if (best >= 3) shut++;
    for (const c of r.chains) links++, count(ends, c.steps.length ? c.end : 'nobody near');
    for (const p of r.people) crowd++, count(mood, p.tags.includes('asleep') ? 'asleep' : p.temper);
    const LEGS = r.legs.length;
    const first = r.slots.map((x) => x[0]).filter(Boolean), t = first.map((g) => words(r, g).title);
    count(sets, [...t].sort().join(' / '));
    count(kinds, first.map((g) => g.rule.id).sort().join('+'));
    t.forEach((x) => count(titles, x));
    first.forEach((g) => count(rules, g.rule.id));
    twists += first.filter((g) => g.rule.twist?.some(([n]) => has(g.a, n))).length;
    count(levels, r.guard.level);
    for (const [g, n] of r.slots) if (g.to < LEGS - 1) walk++, n ? (n.rule === g.rule ? heir++ : fresh++) : g.to + 1 + FAIR <= LEGS && orphan++;
    if (r.legs.every((_, leg) => r.slots.filter((x) => x.some((g) => g.from <= leg && leg <= g.to)).length === 3)) three++;
  }
  const [t] = top(titles), R = top(rules), [k] = top(kinds);
  wrong.forEach((n) => (bad += n));
  console.log(`${id}: ${N} rides. Faults: ${wrong.size ? top(wrong).map((x) => x.join(' x')).join(', ') : 'none'}`);
  console.log(`  goal sets: ${sets.size} different (most repeated came ${top(sets)[0][1]}x). Sets of kinds: ${kinds.size}, top ${k[0]} ${pc(k[1], N)}`);
  console.log(`  goals: ${titles.size} different. Most repeated: "${t[0]}" in ${pc(t[1], N)} of rides. With a twist: ${pc(twists, N * 3)}`);
  console.log(`  kinds, share of rides: ${R.map((x) => x[0] + ' ' + pc(x[1], N)).join(', ')}`);
  console.log(`  goals that walk out: ${pc(walk, N * 3)}. Of those: passed on ${pc(heir, walk)}, new one ${pc(fresh, walk)}, too late to replace ${pc(walk - heir - fresh - orphan, walk)}, no replacement found ${pc(orphan, walk)}`);
  const share = (m, n) => top(m).map((x) => x[0] + ' ' + pc(x[1], n)).join(', ');
  const gone = (fates.get('gone') || 0) / asked;
  if (gone < 0.02 || gone > 0.15) count(wrong, 'a ball is lost for good too rarely or too often'), bad++;
  console.log(`  what going wrong costs: ${share(fates, asked)}\n    ways: ${share(ways, asked)}`);
  console.log(`  people: ${share(mood, crowd)}\n  dominoes: 3 or more in a row possible in ${pc(shut, N)} of rides. How they end: ${share(ends, links)}`);
  console.log(`  three goals open on every leg: ${pc(three, N)} of rides. Guard attention 1-5: ${[1, 2, 3, 4, 5].map((l) => pc(levels.get(l) || 0, N)).join(' ')}`);
}
console.log(bad ? `${bad} FAULTS` : 'All good.');
process.exitCode = bad ? 1 : 0;
