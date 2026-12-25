// The ball. What it is lives in balls/catalogue.js, how it looks in balls/look.js, where new ones come from in balls/odds.js.
// This file keeps the names the rest of the game has always used.
import { rng } from './util.js';
import { KINDS, TRAITS, entryOf, isOld, specOf, statsOf } from './balls/catalogue.js';
export { BallMesh, thumbOf, warm } from './balls/look.js';
export { KINDS, specOf, entryOf };
export { statsOf, abilityOf, fxOf, worth, RARITIES, TRICKS } from './balls/catalogue.js';
const PAL = [
  ['#ff3d6e', '#ffd23f', '#e8fbff'],
  ['#1fa2ff', '#f7f7ff', '#c9f0ff'],
  ['#ff7a1a', '#2b1a5e', '#ffe9c9'],
  ['#29c98a', '#f4ff61', '#e4fff2'],
  ['#8a4dff', '#ff8ad8', '#efe0ff'],
  ['#e02f2f', '#ffffff', '#ffe0dc'],
  ['#00b8a9', '#f8485e', '#e5fff9'],
  ['#ffb400', '#0f4c81', '#fff3cf'],
  ['#ff5da2', '#3ddbd9', '#ffe6f3'],
  ['#22306e', '#ffcf5c', '#cfd9ff'],
];
/** a ball from the first machine: one of nine kinds. New ones come from balls/odds.js */
export function rollBall(seed, place) {
  const r = rng(seed),
    k = KINDS[Math.floor(r() * 9)],
    p = PAL[Math.floor(r() * PAL.length)],
    t = TRAITS[Math.floor(r() * TRAITS.length)];
  return {
    seed,
    kind: k.id,
    col: p,
    trait: t.id,
    from: place,
    name: '',
    bond: 0,
    scuffs: [],
    log: [],
    best: 0,
    landed: 0,
    dropped: 0,
    dream: null,
    state: 'pocket',
    got: Date.now(),
  };
}
/** what sort of ball it is, the way you would say it: { id, name } */
export const kindOf = (b) => {
  if (isOld(b)) return KINDS.find((k) => k.id === b.kind) || KINDS[0];
  const e = entryOf(b),
    n = e.name.replace(/^The /, '');
  return { id: e.id, name: n.charAt(0).toLowerCase() + n.slice(1) };
};
/** how it plays: { id, label, r, e, ex, lop, curve } */
export const traitOf = (b) => {
  const s = specOf(b);
  return { id: b.trait, label: likes(b), r: s.r, e: s.e, ex: s.ex, lop: s.lop, curve: s.curve };
};
/** what stands out about it, in two words */
const likes = (b) => {
  const e = entryOf(b);
  if (e.old) return e.trait.label;
  const s = statsOf(b),
    k = ['bounce', 'grip', 'curve', 'speed'].sort((x, y) => s[y] - s[x])[0];
  return { bounce: 'bounces high', grip: 'grips hard', curve: 'curves a lot', speed: 'flies fast' }[k];
};
