// Relationship level-up perks: grounded Skate-style craft and feel upgrades earned at each bond step (1..4).
// Each perk spends the bond step's stat budget (BUDGET[lvl]) across bounce, grip, curve and speed, plus tactile physics
// or familiarity feel. Plain data and deterministic helpers: no drawing, runs anywhere.
const BOND = [0, 10, 30, 70, 140];
const stepOf = (b) => BOND.reduce((a, v, i) => ((b || 0) >= v ? i : a), 0);

/** total quality points distributed across bounce/grip/curve/speed at each bond step (matches 4 * flat bond deltas) */
export const BUDGET = [0, 20, 24, 32, 44];

export const PERKS = [
  // ---- craft (6): honest physics & handling ----
  {
    id: 'rubber_core',
    name: 'Live Core',
    lane: 'craft',
    line: 'Higher rebound off concrete, brick and plaster.',
    share: { bounce: 0.55, grip: 0.15, curve: 0.1, speed: 0.2 },
    fx: { calm: 0.12 },
  },
  {
    id: 'tack_skin',
    name: 'Tack Skin',
    lane: 'craft',
    line: 'Bites harder on spin and holds its spin longer in the air.',
    share: { bounce: 0.1, grip: 0.55, curve: 0.25, speed: 0.1 },
    fx: { bite: 0.18 },
  },
  {
    id: 'knuckle_cut',
    name: 'Knife Cut',
    lane: 'craft',
    line: 'Slices faster through the air with sharper late break.',
    share: { bounce: 0.15, grip: 0.1, curve: 0.3, speed: 0.45 },
    fx: { bite: 0.12 },
  },
  {
    id: 'true_seam',
    name: 'True Seam',
    lane: 'craft',
    line: 'Tames cobbles, tin and rough brick so bounces stay honest.',
    share: { bounce: 0.25, grip: 0.25, curve: 0.25, speed: 0.25 },
    fx: { calm: 0.25 },
  },
  {
    id: 'whip_hook',
    name: 'Whip Hook',
    lane: 'craft',
    line: 'Bends wider around corners and catches extra spin off walls.',
    share: { bounce: 0.1, grip: 0.2, curve: 0.55, speed: 0.15 },
    fx: { bite: 0.2 },
  },
  {
    id: 'pocket_weight',
    name: 'Pocket Weight',
    lane: 'craft',
    line: 'Settles deeper in the palm with a steadier wind-up.',
    share: { bounce: 0.3, grip: 0.3, curve: 0.1, speed: 0.3 },
    fx: { poise: 0.11, grab: 0.05 },
  },

  // ---- known (4): familiarity, sight, soft hands ----
  {
    id: 'soft_hands',
    name: 'Soft Hands',
    lane: 'known',
    line: 'Easier to snatch out of the air at full stretch.',
    share: { bounce: 0.2, grip: 0.35, curve: 0.25, speed: 0.2 },
    fx: { grab: 0.1, poise: 0.06 },
  },
  {
    id: 'chalk_read',
    name: 'Chalk Read',
    lane: 'known',
    line: 'You read one bounce further ahead when lining up a shot.',
    share: { bounce: 0.25, grip: 0.2, curve: 0.3, speed: 0.25 },
    fx: { sight: 1, poise: 0.07 },
  },
  {
    id: 'street_memory',
    name: 'Street Memory',
    lane: 'known',
    line: 'Shrugs off rough ground and grooved shutters like home turf.',
    share: { bounce: 0.3, grip: 0.3, curve: 0.2, speed: 0.2 },
    fx: { calm: 0.3, grab: 0.05 },
  },
  {
    id: 'steady_pulse',
    name: 'Steady Pulse',
    lane: 'known',
    line: 'Wider sweet spot on the power meter and cleaner catches.',
    share: { bounce: 0.25, grip: 0.25, curve: 0.2, speed: 0.3 },
    fx: { poise: 0.12, sight: 1 },
  },

  // ---- risk (4): grit, close calls, edge spin ----
  {
    id: 'close_call',
    name: 'Close Call',
    lane: 'risk',
    line: 'Luck leans your way when it rolls toward water or a drop.',
    share: { bounce: 0.3, grip: 0.15, curve: 0.2, speed: 0.35 },
    fx: { grit: 1, grab: 0.06 },
  },
  {
    id: 'high_line',
    name: 'High Line',
    lane: 'risk',
    line: 'Extra zip and bounce for long roof-to-roof lines.',
    share: { bounce: 0.45, grip: 0.1, curve: 0.1, speed: 0.35 },
    fx: { grit: 1 },
  },
  {
    id: 'edge_bite',
    name: 'Edge Bite',
    lane: 'risk',
    line: 'Holds fierce spin off rails, ledges and tight alleys.',
    share: { bounce: 0.2, grip: 0.35, curve: 0.3, speed: 0.15 },
    fx: { bite: 0.22, calm: 0.15 },
  },
  {
    id: 'dare_spark',
    name: 'Dare Spark',
    lane: 'risk',
    line: 'Once its dream wakes up, its trick hits noticeably harder.',
    share: { bounce: 0.25, grip: 0.2, curve: 0.25, speed: 0.3 },
    fx: { trickLvl: 0.14, grit: 1 },
  },

  // ---- wild (4): character shifts in weight, size, lopsidedness ----
  {
    id: 'heavy_heart',
    name: 'Heavy Heart',
    lane: 'wild',
    line: 'Gains heft and speed; drops fast and punches through wind.',
    share: { bounce: 0.35, grip: 0.1, curve: 0.05, speed: 0.5 },
    fx: { calm: 0.18, body: { weight: 10, size: 4 } },
  },
  {
    id: 'air_pocket',
    name: 'Air Pocket',
    lane: 'wild',
    line: 'Turns lighter and bendier, floating longer off high walls.',
    share: { bounce: 0.35, grip: 0.15, curve: 0.45, speed: 0.05 },
    fx: { grab: 0.07, body: { weight: -10, size: 6 } },
  },
  {
    id: 'crooked_hop',
    name: 'Crooked Hop',
    lane: 'wild',
    line: 'Picks up a learnable sideways kick and sharper trick pull.',
    share: { bounce: 0.2, grip: 0.3, curve: 0.4, speed: 0.1 },
    fx: { lop: 0.02, bite: 0.15, trickLvl: 0.1 },
  },
  {
    id: 'pinball_grain',
    name: 'Pinball Grain',
    lane: 'wild',
    line: 'Shrinks slightly for tight gaps and comes off walls hot.',
    share: { bounce: 0.5, grip: 0.15, curve: 0.1, speed: 0.25 },
    fx: { trickLvl: 0.12, body: { weight: 4, size: -8 } },
  },
];

export const PERK_BY = Object.fromEntries(PERKS.map((p) => [p.id, p]));

const hash3 = (a, b, c) => {
  let h = 2166136261 >>> 0;
  for (const v of [a | 0, b | 0, c | 0]) {
    h ^= v & 0xff;
    h = Math.imul(h, 16777619) >>> 0;
    h ^= (v >>> 8) & 0xff;
    h = Math.imul(h, 16777619) >>> 0;
    h ^= (v >>> 16) & 0xff;
    h = Math.imul(h, 16777619) >>> 0;
    h ^= (v >>> 24) & 0xff;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
};

/** three deterministic perk choices for a ball at bond level `lvl` (1..4) */
export function choicesFor(ball, lvl) {
  const k = Math.max(1, Math.min(4, lvl | 0)),
    seed = ball?.seed | 0,
    lean = ball?.story?.lvlLean?.[k] ?? 1,
    picked = new Set(Array.isArray(ball?.perks) ? ball.perks.filter(Boolean) : []),
    heirloomId =
      k === 1 && ball?.bornPerk && PERK_BY[ball.bornPerk] && !picked.has(ball.bornPerk) ? ball.bornPerk : null,
    chosen = [],
    used = new Set(picked);
  if (heirloomId) used.add(heirloomId);
  const pickFrom = (lane, salt) => {
    const pool = PERKS.filter((p) => p.lane === lane && !used.has(p.id));
    const list = pool.length ? pool : PERKS.filter((p) => !used.has(p.id));
    if (!list.length) return null;
    const p = list[hash3(seed, k * 31 + salt, lean) % list.length];
    used.add(p.id);
    return { ...p, heirloom: false };
  };
  const h = hash3(seed, k, lean),
    midLane = lean === 0 ? 'known' : lean === 2 ? 'risk' : h & 1 ? 'known' : 'risk';
  const c1 = pickFrom('craft', 1);
  if (c1) chosen.push(c1);
  const c2 = pickFrom(midLane, 2);
  if (c2) chosen.push(c2);
  if (heirloomId) chosen.push({ ...PERK_BY[heirloomId], heirloom: true });
  else {
    const c3 = pickFrom('wild', 3);
    if (c3) chosen.push(c3);
  }
  return chosen;
}

/** summed, safely clamped tactile effects from all perks picked on `ball` */
export function perkEffects(ball) {
  const out = {
    calm: 0,
    grab: 0,
    bite: 0,
    poise: 0,
    sight: 0,
    grit: 0,
    lop: 0,
    trickLvl: 0,
    body: { weight: 0, size: 0 },
  };
  if (!ball || ball.house || !Array.isArray(ball.perks)) return out;
  for (const id of ball.perks) {
    const fx = PERK_BY[id]?.fx;
    if (!fx) continue;
    if (fx.calm) out.calm += fx.calm;
    if (fx.grab) out.grab += fx.grab;
    if (fx.bite) out.bite += fx.bite;
    if (fx.poise) out.poise += fx.poise;
    if (fx.sight) out.sight += fx.sight;
    if (fx.grit) out.grit += fx.grit;
    if (fx.lop) out.lop += fx.lop;
    if (fx.trickLvl) out.trickLvl += fx.trickLvl;
    if (fx.body?.weight) out.body.weight += fx.body.weight;
    if (fx.body?.size) out.body.size += fx.body.size;
  }
  out.calm = Math.min(0.55, Math.max(0, out.calm));
  out.grab = Math.min(0.2, Math.max(0, out.grab));
  out.bite = Math.min(0.4, Math.max(0, out.bite));
  out.poise = Math.min(0.22, Math.max(0, out.poise));
  out.sight = Math.min(2, Math.max(0, Math.round(out.sight)));
  out.grit = Math.min(2, Math.max(0, Math.round(out.grit)));
  out.lop = Math.min(0.04, Math.max(0, out.lop));
  out.trickLvl = Math.min(0.5, Math.max(0, out.trickLvl));
  return out;
}

/** next unpicked perk level (1..4) if bond has passed the perks picked so far, else 0 */
export function pendingLevel(ball) {
  if (!ball || ball.house) return 0;
  const step = stepOf(ball.bond),
    p = Array.isArray(ball.perks) ? ball.perks : [];
  for (let k = 1; k <= step; k++) if (!p[k - 1]) return k;
  return 0;
}

/** record `perkId` at bond level `lvl` (1..4) on `ball` */
export function applyPerk(ball, lvl, perkId) {
  if (!ball || ball.house || !PERK_BY[perkId]) return false;
  const k = Math.max(1, Math.min(4, lvl | 0));
  ball.perks ||= [];
  if (ball.perks.includes(perkId)) return false;
  ball.perks[k - 1] = perkId;
  return true;
}
