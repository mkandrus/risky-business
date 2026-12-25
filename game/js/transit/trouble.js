// What people do when they are bothered, how it spreads to whoever is next to them, and all the ways to lose the ball.
// The same in every city. A city only says which ways are likely there (`luck`) and what holes its vehicle has (`holes`).
import { fits } from './rules.js';

/** what somebody does when bothered. A person has one temper for the whole ride: [words, how likely, tags that change that] */
export const TEMPERS = {
  still: { w: 2, busy: 2, phone: 1, proper: 1, animal: -9, child: -9, says: ['looks at the ball, then at you, then at nothing', 'does not react at all. That is worse', 'stares, politely, for the rest of the ride'] },
  annoyed: { w: 2, wary: 2, nosy: 1, stern: 1, busy: 1, child: -9, animal: -9, says: ['sighs so that the back row can hear it', 'moves everything they own two centimetres away from you', 'says "really" without a question mark'] },
  mad: { w: 1, stern: 2, wary: 1, kind: -9, child: -9, animal: -9, says: ['stands up for this', 'holds out a hand for the ball', 'has been waiting all day for somebody to be angry with'] },
  joins: { w: 1, kind: 2, child: 9, animal: 9, music: 2, suspect: 2, talker: 1, stern: -9, says: ['puts down what they were doing. Finally, a game', 'sends it back, harder', 'shows you how it was done in their day'] },
};
export const CHILD = ['is delighted, and says so to everybody', 'asks if you are allowed to do that', 'wants a go. And another go'];
export const bothered = (p) => (p.tags.includes('child') ? CHILD : p.tags.includes('animal') ? ['is up, and ready, and has been since breakfast', 'follows it with the whole head', 'has decided it is theirs'] : TEMPERS[p.temper].says)[Math.floor(p.way * 3)];
export function temper(tags, D) {
  const l = Object.entries(TEMPERS).map(([id, t]) => [id, Math.max(0, t.w + tags.reduce((n, k) => n + (typeof t[k] === 'number' && k !== 'w' ? t[k] : 0), 0))]);
  let x = D.rnd() * l.reduce((n, q) => n + q[1], 0);
  return (l.find((q) => (x -= q[1]) < 0) || l[0])[0];
}

const WAKES = ['wakes up in the middle of a word', 'wakes up and says “present”', 'wakes up, claps, and asks who won', 'wakes up sure that this is their stop', 'wakes up and apologises, to be safe', 'wakes up and carries on an argument from 1998'];
/** what the person beside a noise does. The first that fits happens. loud: it wakes sleepers and goes on. end: the chain stops here, like this */
export const NEXT = [
  { is: 'animal', loud: 1, t: (b) => `${b.name} has an opinion too` },
  { is: 'asleep', loud: 1, t: (b) => `${b.name} ${WAKES[Math.floor(b.way * WAKES.length)]}` },
  { is: 'child', end: 'taken', t: (b) => `${b.name} wants a go, and has it already` },
  { temper: 'mad', end: 'guard', t: (b, a, c) => `${b.name} calls ${c.G} over` },
  { temper: 'joins', end: 'joined', t: (b) => `${b.name} thinks this has started, and plays` },
  { is: 'stern', loud: 1, t: (b, a) => `${b.name} shushes ${a.name}, much louder than ${a.name}` },
  { is: 'nosy', loud: 1, t: (b) => `${b.name} asks everybody what happened` },
  { is: 'phone', loud: 1, t: (b) => `${b.name} passes it on to the phone, with improvements` },
  { is: 'kind', end: 'forgiven', t: (b) => `${b.name} says it was probably their own fault` },
  { temper: 'annoyed', t: (b) => `${b.name} moves away from it, onto somebody’s foot` },
  { temper: 'still', end: 'stares', t: (b) => `${b.name} just looks at you` },
];
export const apart = (a, b) => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]);

/** the dominoes: bother one person on a leg and see who it reaches. Always the nearest who hasn't fallen yet */
export function chain(ride, leg, first, loud = true) {
  const c = { G: ride.guard.name }, aboard = ride.people.filter((p) => p.on <= leg && leg <= p.off), done = [first], steps = [], who = [];
  let a = first, end = 'fades';
  while (steps.length < 6) {
    const near = aboard.filter((p) => !done.includes(p) && apart(p, a) < ride.C.carries).sort((x, y) => apart(x, a) - apart(y, a));
    const b = near.find((p) => loud || !p.tags.includes('asleep'));
    if (!b) break;
    const r = NEXT.find((n) => (n.is ? b.tags.includes(n.is) : b.temper === n.temper));
    steps.push(r.t(b, a, c));
    who.push(b);
    done.push(b);
    if (r.end) { end = r.end; break; }
    loud = !!r.loud;
    a = b;
  }
  if (end === 'fades' && steps.length > 2) (end = 'guard'), steps.push(ride.guard.remote ? `${c.G} breathes in` : `${c.G} looks up`);
  return { first, steps, who, end };
}

// Ways to lose the ball. who: tags of somebody aboard while the goal lasts ('=' first: it must be the goal's own person). temper: theirs.
// back: how you get it again. fate: 'aboard' this ride, 'office' lost property, 'gone' for good: every city has at least one of those.
// In the texts: c.k is who does it, c.G the guard, c.off where k gets off, c.next a stop on the way.
export const LOSSES = [
  { id: 'pocket', who: '=!asleep !animal !child', temper: 'mad', fate: 'aboard', t: (c) => `${c.k} puts your ball in a pocket and does up the button.`, back: (c) => `Be good for one whole stop. ${c.k} is watching to see if you can.` },
  { id: 'souvenir', who: '=!asleep !animal', leaves: 1, fate: 'office', t: (c) => `${c.k} still has it in one hand when the doors open at ${c.off}, and off they go.`, back: () => `They hand it in. You collect it.` },
  { id: 'child', who: 'child', fate: 'aboard', t: (c) => `${c.k} gets there first. ${c.k} has never been so happy.`, back: () => `Win it back: three catches in a row, and they are the referee.` },
  { id: 'animal', who: 'animal', fate: 'aboard', t: (c) => `${c.k} has it now, and lies down on top of it.`, back: () => `Something edible. Or wait until they dream, and pull gently.` },
  { id: 'called', who: '!asleep !animal !child nosy|stern|wary', staffed: 1, fate: 'office', t: (c) => `${c.k} waves ${c.G} over and tells it from the beginning. ${c.G} puts out a glove.`, back: (c) => `Run for it before ${c.G} gets down the ${c.ride}, or collect it later.` },
  { id: 'backup', who: '!asleep !animal phone|nosy|proper', fate: 'office', t: (c) => `${c.k} makes one call. At ${c.next}, ${c.backup} gets on, looking for you.`, back: () => `You have until those doors open to look like somebody else.` },
  { id: 'sleeper', who: 'asleep !animal', fate: 'aboard', t: (c) => `It rolls in behind ${c.k}, who leans back. Nobody can see it now, and only you know.`, back: (c) => `Wait for a jolt, or wake ${c.k} and explain.` },
  { id: 'sport', who: '!asleep !animal', temper: 'joins', hole: 1, t: (c) => `${c.k} joins in, and is terrible at it. ${c.hole.t}`, back: (c) => c.hole.back },
  { id: 'hole', hole: 1, t: (c) => c.hole.t, back: (c) => c.hole.back },
  { id: 'voice', who: '!asleep !animal !child proper|kind|busy', remote: 1, fate: 'aboard', t: (c) => `${c.G}, out of the ceiling: “Would ${c.k} kindly hold that ball?” ${c.k} would.`, back: (c) => `${c.k} is honest, so ask nicely where ${c.G} can’t hear.` },
];

/** a way to lose it that can really happen during this goal, or null */
export function lossFor(ride, g, D, used) {
  const { C, guard, legs } = ride, aboard = ride.people.filter((p) => p.on <= g.from && p.off >= g.to), l = [];
  for (const L of LOSSES) {
    if (used.has(L.id) || (L.staffed && guard.remote) || (L.remote && !guard.remote)) continue;
    const own = L.who?.[0] === '=', needs = L.who?.replace('=', '');
    const who = L.who ? (own ? [g.a, g.b].filter(Boolean) : aboard).filter((p) => fits(p.tags, needs) && (!L.temper || p.temper === L.temper) && (!L.leaves || p.off < legs.length - 1)) : [null];
    const holes = L.hole ? C.holes.filter((h) => !used.has(h) && (!h.leg || legs.slice(g.from, g.to + 1).some((x) => x.tag === h.leg)) && (!h.at || legs.slice(g.from, g.to + 1).some((x) => h.at.includes(x.to)))) : [null];
    if (who.length && holes.length) l.push([(C.luck[L.id] ?? 1) * (own ? 1.5 : 1), L, D.pick(who), D.pick(holes)]);
  }
  let x = D.rnd() * l.reduce((n, q) => n + q[0], 0);
  const hit = l.find((q) => (x -= q[0]) < 0);
  if (!hit) return null;
  const [, L, k, hole] = hit;
  used.add(L.id), hole && used.add(hole);
  const c = { k: k?.name, G: guard.name, ride: C.ride, hole, off: k && legs[k.off].to, next: legs[g.from].to, backup: C.backup };
  return { id: L.id, k, fate: hole ? hole.fate : L.fate, t: L.t(c), back: L.back(c) };
}
