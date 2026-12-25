// How a ball is described: rarity, what it is like, what it can do. Works for old balls (kind and trait) and for the catalogue.
//
//   catalogue(fn)       tell the interface how to look a ball up. fn(ballData) -> a CONTRACTS.md entry
//                       { name, rarity, line, stats: { bounce, weight, grip, curve, speed, size }, ability, level }, or null
//   infoOf(ballData)    the same shape, always filled in
//   badge(rarity)  bars(stats)  pod(ballData, open)     pieces, as strings
import * as BALL from '../ball.js';
const { traitOf, kindOf } = BALL;
import { ABILITIES } from '../sim/abilities.js';
import { capsule, ROLE } from './shapes.js';
import { esc } from './el.js';
export const RARITY = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const PAINT = { common: 'peach', uncommon: 'mint', rare: 'cobalt', epic: 'pink', legendary: 'butter' };
export const STATS = [
  ['bounce', 'Bounce'],
  ['weight', 'Weight'],
  ['grip', 'Grip'],
  ['curve', 'Curve'],
  ['speed', 'Speed'],
  ['size', 'Size'],
];
/** what a ball can do, in eight words at most. An ability that is not here yet uses its maker's own sentence */
const SHORT = {
  Boomerang: 'Curves back after the first bounce',
  Sticky: 'Sticks to a wall. Press to drop',
  Feather: 'Hold to fall slowly',
  Comet: 'Faster after each bounce, three times',
  Slam: 'Press to slam straight down',
  Hop: 'Press to bounce in mid-air, once',
  Magnet: 'Stand still and it comes to you',
  Mirror: 'Two perfect bounces, then it cracks',
};
/** id -> [name, sentence] */
export const ABILITY = Object.fromEntries(
  ABILITIES.filter((a) => a.name).map((a) => [a.id, [a.name, SHORT[a.name] || a.say]]),
);
// once the machine's catalogue is in ball.js, it is used by itself. Until then every ball is an ordinary one
let look =
  BALL.entryOf &&
  ((b) => {
    const e = BALL.entryOf(b),
      a = BALL.abilityOf(b);
    return { ...e, stats: BALL.statsOf(b), ability: a?.id || 'none', later: a?.later, level: 1 };
  });
export const catalogue = (fn) => (look = fn);
const c100 = (v) => Math.round(Math.max(4, Math.min(100, v)));
export function infoOf(d) {
  const q = look?.(d);
  if (q) return { rarity: 'common', stats: {}, ability: 'none', level: 1, ...q };
  const t = traitOf(d) || { e: 0.885, ex: 0.6, r: 0.032 };
  return {
    name: kindOf(d)?.name || 'ball',
    rarity: 'common',
    line: '',
    ability: 'none',
    level: 1,
    stats: {
      bounce: c100(50 + (t.e - 0.885) * 760),
      weight: c100(50 + (t.r - 0.032) * 4400),
      grip: c100(50 + (t.ex - 0.6) * 250),
      curve: c100(t.curve ? 88 : t.lop ? 70 : 50),
      speed: c100(50 + (0.032 - t.r) * 4600 + (t.e - 0.885) * 200),
      size: c100(50 + (t.r - 0.032) * 5000),
    },
  };
}
/** colour, dots and a word, so nobody has to tell the colours apart */
export const badge = (r = 'common') =>
  `<span class="rarity slab ${r}"><span class="pips" aria-hidden="true">${RARITY.map((_, i) => `<i class="${i <= RARITY.indexOf(r) ? '' : 'no'}"></i>`).join('')}</span>${r[0].toUpperCase() + r.slice(1)}</span>`;
/** 50 is an ordinary ball: the bar grows from the seam in the middle */
export const bars = (stats = {}, list = STATS) =>
  `<dl class="stats">${list
    .map(([k, t]) => {
      const v = Math.round(stats[k] ?? 50);
      return `<dt>${t}</dt><dd class="sb"><i class="${v < 50 ? 'less' : ''}" style="--v:${Math.abs(v - 50)}"></i></dd><dd class="num ${v > 52 ? 'up' : v < 48 ? 'dn' : ''}">${v}</dd>`;
    })
    .join('')}</dl>`;
/** a ball sitting in its half of the capsule. When it is gone only the open halves are left */
export function pod(d, r = 'common') {
  const [c, c2] = ROLE[PAINT[r]] || ROLE.hot,
    away = d.state && d.state !== 'pocket';
  // a rarer ball has more studs on its capsule, so nobody has to tell the colours apart
  const n = RARITY.indexOf(r) + 1,
    studs = Array.from({ length: n }, (_, i) => {
      const q = (i - (n - 1) / 2) * 13;
      return `<circle cx="${48 + q}" cy="${71 - Math.abs(q) * 0.16 - q * 0.08}" r="4.4" fill="#fff8e8"/>`;
    }).join('');
  if (away) return `<span class="pod away">${capsule([c, c2], { open: true })}</span>`;
  return `<span class="pod">${d.thumb ? `<img src="${d.thumb}" alt="">` : ''}<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M7 54 93 47A44 44 0 0 1 7 54Z" fill="${c}"/><path d="M93 47A44 44 0 0 1 24 87C56 90 78 74 80 48Z" fill="${c2}"/><path d="M3 50 97 42V49L3 57Z" fill="${c2}"/><path d="M3 50 97 42V44.500L3 52.500Z" fill="#fff1d6"/>${studs}</svg></span>`;
}
/** how close you are, as capsules that shut one by one */
export const bond = (l, name) =>
  `<div class="bond" role="img" aria-label="${esc(name)}">${[0, 1, 2, 3, 4].map((i) => capsule(i <= l ? 'hot' : 'lilac', { open: i > l })).join('')}<span aria-hidden="true">${esc(name)}</span></div>`;
