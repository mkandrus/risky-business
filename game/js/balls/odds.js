// What the machine gives you, and how likely. The card on the front of the machine reads the same function the pull does, so it
// cannot lie. Coins are pretend and you earn them by playing. There is nothing to buy, anywhere.
//
//   oddsNow(luck)            { common, uncommon, rare, epic, legendary }: the real chances of the very next ball
//   pull(rnd, luck, seen)    -> { entry, rarity, col, sure }. Changes luck. rnd() gives 0..1. seen: Set of ids you have met
//   freshness(luck)          how much likelier a kind you have not met is, within its rarity: 25 times at first, 8 times later
//   makeBall(entry, o)       a new ball to put in the save
//
// Bad luck ends. A rare or better comes at least every `rareBy` balls, a legendary at least every `legendBy`, and well before that
// its chance starts to climb. Nothing resets, runs out or expires.
import { define, T } from '../tuning.js';
import { BALLS, RARITIES, OWN, BY } from './catalogue.js';
define(
  'odds',
  'Ball machine: odds',
  {
    common: [49, 0, 100, 'Common', '%'],
    uncommon: [28, 0, 100, 'Uncommon', '%'],
    rare: [14.5, 0, 100, 'Rare', '%'],
    epic: [6, 0, 100, 'Epic', '%'],
    legendary: [2.5, 0, 100, 'Legendary', '%'],
    rareBy: [7, 1, 50, 'A rare or better at least every', 'balls'],
    warmAt: [16, 0, 100, 'Legendary chance starts to climb after', 'balls'],
    warmBy: [3, 0, 50, 'and climbs this much per ball', '%'],
    legendBy: [30, 1, 200, 'A legendary at least every', 'balls'],
    first: [25, 1, 100, 'At the start: how much likelier a kind you have not met is', 'x'],
    firstFor: [80, 1, 400, 'That fades out over', 'balls'],
    fresh: [8, 1, 20, 'After that: how much likelier a kind you have not met is', 'x'],
    price: [1, 0, 10, 'Coins for one ball', 'coins'],
    many: [3, 2, 5, 'Balls in a big pull'],
    change1: [60, 0, 100, 'Big pull: chance of 1 coin back', '%'],
    change2: [30, 0, 100, 'Big pull: chance of 2 coins back', '%'],
    bag: [12, 3, 60, 'Balls you can carry'],
  },
  { note: 'The card on the machine shows these numbers, live.' },
);
export const TIER_ODDS = {
  0: { w: [60, 30, 10, 0, 0] },
  1: { w: [50, 30, 15, 5, 0] },
  2: { w: [44, 28, 16, 8.5, 3.5] },
  3: { w: [36, 27, 19, 12, 6], warmAt: 13, legendBy: 25 },
  4: { w: [28, 25, 21, 16, 10], warmAt: 10, legendBy: 20 },
};
const clampTier = (tier) => Math.max(0, Math.min(4, Math.floor(tier)));
export const maxRarityOf = (tier) => {
  if (tier == null) return 4;
  const t = clampTier(tier);
  return t === 0 ? 2 : t === 1 ? 3 : 4;
};
export const legendByOf = (tier) =>
  tier == null ? T.odds.legendBy : (TIER_ODDS[clampTier(tier)]?.legendBy ?? T.odds.legendBy);
export const newLuck = () => ({ dry: 0, wait: 0, n: 0 }); // balls since a rare or better, since a legendary, and in all
export const fixLuck = (l) => {
  const o = newLuck();
  for (const k in o) if (Number.isFinite(l?.[k]) && l[k] >= 0) o[k] = Math.floor(l[k]);
  return o;
};
export function oddsNow(luck = newLuck(), tier = null) {
  const q = T.odds,
    row = tier == null ? null : TIER_ODDS[clampTier(tier)],
    cap = maxRarityOf(tier),
    w = row ? row.w.map((v, i) => (i <= cap ? Math.max(0, v) : 0)) : RARITIES.map((r) => Math.max(0, q[r.id])),
    sum = w.reduce((a, b) => a + b, 0) || 1,
    p = w.map((v) => v / sum);
  if (cap >= 4) {
    // the longer you wait for a legendary, the likelier it gets. What it gains comes off everything else, evenly
    const warmAt = row?.warmAt ?? q.warmAt,
      legendBy = row?.legendBy ?? q.legendBy;
    let L = p[4] + (Math.max(0, luck.wait - warmAt + 1) * q.warmBy) / 100;
    if (luck.wait >= legendBy - 1) L = 1;
    L = Math.min(1, L);
    const k = p[4] < 1 ? (1 - L) / (1 - p[4]) : 0;
    for (let i = 0; i < 4; i++) p[i] *= k;
    p[4] = L;
  }
  if (luck.dry >= q.rareBy - 1) {
    // this one is rare or better, whatever happens
    let up = 0;
    for (let i = 2; i <= cap; i++) up += p[i];
    up ||= 1;
    p[0] = p[1] = 0;
    for (let i = 2; i <= cap; i++) p[i] /= up;
  }
  return Object.fromEntries(RARITIES.map((r, i) => [r.id, p[i]]));
}
/** how much likelier a kind you have not met is, among the balls of the rarity you got. The odds of the rarities never change */
export const freshness = (luck) => {
  const q = T.odds;
  return q.fresh + (q.first - q.fresh) * Math.max(0, 1 - (luck?.n || 0) / Math.max(1, q.firstFor));
};
export function pull(rnd, luck, seen = new Set(), tier = null) {
  const p = oddsNow(luck, tier),
    q = T.odds,
    cap = maxRarityOf(tier),
    legendBy = legendByOf(tier),
    fresh = freshness(luck);
  let x = rnd(),
    n = cap;
  for (let i = 0; i <= cap; i++) {
    x -= p[RARITIES[i].id];
    if (x < 0) {
      n = i;
      break;
    }
  }
  while (n > 0 && !p[RARITIES[n].id]) n--;
  const sure = (cap >= 4 && luck.wait >= legendBy - 1) || luck.dry >= q.rareBy - 1,
    of = BALLS.filter((b) => b.rarity === RARITIES[n].id),
    w = of.map((b) => (seen.has(b.id) ? 1 : fresh));
  let y = rnd() * w.reduce((a, b) => a + b, 0),
    j = 0;
  while (j < of.length - 1 && (y -= w[j]) >= 0) j++;
  const entry = of[j],
    c = entry.look.cols;
  luck.n++;
  luck.dry = n >= 2 ? 0 : luck.dry + 1;
  if (cap >= 4) luck.wait = n === 4 ? 0 : luck.wait + 1;
  return { entry, rarity: entry.rarity, step: n, col: c[Math.floor(rnd() * c.length) % c.length], sure };
}
/** coins the machine gives back after a big pull: always at least one */
export function change(rnd) {
  const x = rnd() * 100,
    q = T.odds;
  return x < q.change1 ? 1 : x < q.change1 + q.change2 ? 2 : 3;
}
let made = 0;
export function makeBall(entry, o = {}) {
  const e = typeof entry === 'string' ? BY[entry] : BY[entry?.id] || entry;
  return {
    id: 'b' + Date.now().toString(36) + (made++ % 36).toString(36),
    seed: o.seed ?? (Math.random() * 1e9) | 0,
    kind: e.id,
    trait: OWN,
    col: o.col || (e.look?.cols || e.cols)[0],
    from: o.from || '',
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
/** everything you have ever met, from the save */
export const metOf = (save) =>
  new Set([...(save.met || []), ...(save.balls || []).filter((b) => b.trait === OWN && BY[b.kind]).map((b) => b.kind)]);
