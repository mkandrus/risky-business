// 27 unique map-themed Stand balls (3 per town across all 9 towns).
// Each town offers a Rare (dares/challenge pillar), an Epic (throwing secrets pillar), and a Legendary (town boss pillar).
// Plain data and unlock/claim checks: no drawing, runs anywhere.
import { PLACES } from '../places.js';

const S = (bounce, weight, grip, curve, speed, size) => ({ bounce, weight, grip, curve, speed, size });

export const STAND_BALLS = [
  // ---- Valparaíso (Tier 0) ----
  {
    id: 'valpotin',
    name: 'Tin Roof',
    stand: 'valparaiso',
    pillar: 'dares',
    rarity: 'rare',
    level: 0.65,
    replaceCost: 6,
    stats: S(72, 62, 50, 56, 70, 54),
    ability: 'mirror',
    trail: 'sparks',
    cols: [['#f0b429', '#2b7bbb', '#fff3cf', '#6e283b']],
    names: ['Cerro Alegre'],
    innate: { calm: 0.08 },
  },
  {
    id: 'ascensor',
    name: 'Cable Car',
    stand: 'valparaiso',
    pillar: 'secret',
    rarity: 'epic',
    level: 0.8,
    replaceCost: 10,
    stats: S(66, 78, 76, 56, 78, 60),
    ability: 'comet',
    trail: 'sparks',
    cols: [['#d9462f', '#f4c63d', '#ffefd1', '#2d3561']],
    names: ['Artillería'],
  },
  {
    id: 'valpocat',
    name: 'Mural Cat',
    stand: 'valparaiso',
    pillar: 'boss',
    rarity: 'legendary',
    level: 0.95,
    replaceCost: 15,
    stats: S(86, 42, 78, 82, 62, 56),
    ability: 'hop',
    trail: 'ribbon',
    cols: [['#ff6e3a', '#24a89d', '#ffe066', '#2a1d4c']],
    names: ['Gato del Puerto'],
    glow: 1,
  },

  // ---- Bangkok (Tier 1) ----
  {
    id: 'tuktuk',
    name: 'Tuk Tuk',
    stand: 'bangkok',
    pillar: 'dares',
    rarity: 'rare',
    level: 0.65,
    replaceCost: 6,
    stats: S(60, 68, 52, 58, 78, 62),
    ability: 'comet',
    trail: 'sparks',
    cols: [['#1e6fd9', '#ffd02e', '#99f3ff', '#162052']],
    names: ['Soi Racer'],
  },
  {
    id: 'neonbowl',
    name: 'Neon Bowl',
    stand: 'bangkok',
    pillar: 'secret',
    rarity: 'epic',
    level: 0.8,
    replaceCost: 10,
    stats: S(64, 46, 74, 80, 58, 58),
    ability: 'boomerang',
    trail: 'embers',
    cols: [['#ff3e8a', '#35e8d4', '#fff2a6', '#21134a']],
    names: ['Pad Thai'],
    glow: 1,
  },
  {
    id: 'goldgong',
    name: 'Temple Gong',
    stand: 'bangkok',
    pillar: 'boss',
    rarity: 'legendary',
    level: 0.95,
    replaceCost: 15,
    stats: S(90, 82, 68, 68, 82, 68),
    ability: 'slam',
    trail: 'stars',
    cols: [['#f2b932', '#c93a2b', '#fff5bf', '#4a1b34']],
    names: ['Wat Bell'],
    glow: 1,
  },

  // ---- The Alley (Tier 1) ----
  {
    id: 'gachacup',
    name: 'Capsule Pop',
    stand: 'alley',
    pillar: 'dares',
    rarity: 'rare',
    level: 0.65,
    replaceCost: 6,
    stats: S(74, 34, 54, 62, 58, 48),
    ability: 'hop',
    trail: 'bubbles',
    cols: [['#f24838', '#fff5e0', '#8ee6d8', '#3c2563']],
    names: ['Two Hundred Yen'],
  },
  {
    id: 'sentotub',
    name: 'Bath Duck',
    stand: 'alley',
    pillar: 'secret',
    rarity: 'epic',
    level: 0.8,
    replaceCost: 10,
    stats: S(68, 22, 82, 72, 54, 64),
    ability: 'feather',
    trail: 'bubbles',
    cols: [['#ffd133', '#66c9e8', '#fff8d6', '#d95829']],
    names: ['Kero Bucket'],
  },
  {
    id: 'spintop',
    name: 'Iron Top',
    stand: 'alley',
    pillar: 'boss',
    rarity: 'legendary',
    level: 0.95,
    replaceCost: 15,
    stats: S(72, 76, 82, 88, 66, 52),
    ability: 'boomerang',
    trail: 'sparks',
    cols: [['#3a52b8', '#f25738', '#ffe380', '#1c1842']],
    names: ['Beigoma'],
    innate: { bite: 0.08 },
  },

  // ---- Mexico City (Tier 2) ----
  {
    id: 'talavera',
    name: 'Blue Tile',
    stand: 'mexico',
    pillar: 'dares',
    rarity: 'rare',
    level: 0.65,
    replaceCost: 6,
    stats: S(70, 66, 56, 52, 70, 52),
    ability: 'mirror',
    trail: 'sparks',
    cols: [['#1e4ea8', '#fff7e8', '#f7b92c', '#142054']],
    names: ['Azulejo'],
    innate: { calm: 0.06 },
  },
  {
    id: 'picado',
    name: 'Cut Paper',
    stand: 'mexico',
    pillar: 'secret',
    rarity: 'epic',
    level: 0.8,
    replaceCost: 10,
    stats: S(64, 14, 60, 84, 68, 56),
    ability: 'feather',
    trail: 'petals',
    cols: [['#e82e78', '#22b89a', '#ffd230', '#5a166b']],
    names: ['Papelito'],
  },
  {
    id: 'axolotl',
    name: 'Pink Axolotl',
    stand: 'mexico',
    pillar: 'boss',
    rarity: 'legendary',
    level: 0.95,
    replaceCost: 15,
    stats: S(76, 38, 86, 80, 66, 62),
    ability: 'magnet',
    trail: 'bubbles',
    cols: [['#ff9ec4', '#e83e7c', '#fff0f7', '#2b5e7a']],
    names: ['Xochimilco'],
    wobble: 1,
  },

  // ---- Perugia (Tier 2) ----
  {
    id: 'archkey',
    name: 'Keystone',
    stand: 'perugia',
    pillar: 'dares',
    rarity: 'rare',
    level: 0.65,
    replaceCost: 6,
    stats: S(58, 82, 74, 48, 68, 58),
    ability: 'slam',
    trail: 'sparks',
    cols: [['#d9c5a0', '#8c563a', '#fff5e4', '#47303d']],
    names: ['Pietra'],
    innate: { calm: 0.08 },
  },
  {
    id: 'townclock',
    name: 'Brass Dial',
    stand: 'perugia',
    pillar: 'secret',
    rarity: 'epic',
    level: 0.8,
    replaceCost: 10,
    stats: S(74, 70, 62, 58, 82, 54),
    ability: 'mirror',
    trail: 'stars',
    cols: [['#23407a', '#f2be38', '#fff5d6', '#161b42']],
    names: ['Corso Clock'],
  },
  {
    id: 'griffin',
    name: 'Red Griffin',
    stand: 'perugia',
    pillar: 'boss',
    rarity: 'legendary',
    level: 0.95,
    replaceCost: 15,
    stats: S(84, 68, 70, 68, 86, 60),
    ability: 'comet',
    trail: 'embers',
    cols: [['#c9262e', '#f7c948', '#fff4d9', '#4a122e']],
    names: ['Grifo'],
    glow: 1,
  },

  // ---- Zuma Beach / Malibu (Tier 3) ----
  {
    id: 'surfstripe',
    name: 'Longboard',
    stand: 'malibu',
    pillar: 'dares',
    rarity: 'rare',
    level: 0.65,
    replaceCost: 6,
    stats: S(68, 42, 48, 72, 60, 66),
    ability: 'boomerang',
    trail: 'ribbon',
    cols: [['#26b4c9', '#ff7043', '#fff4d4', '#1b4770']],
    names: ['Point Dume'],
  },
  {
    id: 'tidepool',
    name: 'Tide Pool',
    stand: 'malibu',
    pillar: 'secret',
    rarity: 'epic',
    level: 0.8,
    replaceCost: 10,
    stats: S(62, 52, 84, 72, 58, 56),
    ability: 'sticky',
    trail: 'bubbles',
    cols: [['#1e8c96', '#ff6347', '#a6f0d8', '#14334d']],
    names: ['Starfish'],
  },
  {
    id: 'zumaswell',
    name: 'Pacific Swell',
    stand: 'malibu',
    pillar: 'boss',
    rarity: 'legendary',
    level: 0.95,
    replaceCost: 15,
    stats: S(88, 56, 66, 84, 70, 72),
    ability: 'hop',
    trail: 'bubbles',
    cols: [['#1c72c8', '#52dec8', '#fff7e8', '#152563']],
    names: ['High Tide'],
    innate: { grab: 0.04 },
  },

  // ---- The Mall in Orem (Tier 3) ----
  {
    id: 'malltoken',
    name: 'Arcade Coin',
    stand: 'orem',
    pillar: 'dares',
    rarity: 'rare',
    level: 0.65,
    replaceCost: 6,
    stats: S(76, 60, 50, 54, 68, 42),
    ability: 'mirror',
    trail: 'sparks',
    cols: [['#f7c531', '#e8436d', '#fff7c2', '#522266']],
    names: ['Quarter Play'],
  },
  {
    id: 'neonpalms',
    name: 'Food Court',
    stand: 'orem',
    pillar: 'secret',
    rarity: 'epic',
    level: 0.8,
    replaceCost: 10,
    stats: S(72, 40, 60, 82, 62, 60),
    ability: 'hop',
    trail: 'stars',
    cols: [['#2fd1ba', '#ff5994', '#fff5dc', '#2d2363']],
    names: ['Atrium'],
    glow: 1,
  },
  {
    id: 'wasatch',
    name: 'Peak Glass',
    stand: 'orem',
    pillar: 'boss',
    rarity: 'legendary',
    level: 0.95,
    replaceCost: 15,
    stats: S(82, 64, 68, 70, 88, 66),
    ability: 'mirror',
    trail: 'snow',
    cols: [['#6ea6e8', '#ff8c66', '#f4f8ff', '#263470']],
    names: ['Timp'],
    innate: { poise: 0.06 },
  },

  // ---- The Snow House (Tier 4) ----
  {
    id: 'knitmitt',
    name: 'Knit Mitten',
    stand: 'snowhouse',
    pillar: 'dares',
    rarity: 'rare',
    level: 0.65,
    replaceCost: 6,
    stats: S(54, 34, 76, 64, 54, 68),
    ability: 'sticky',
    trail: 'snow',
    cols: [['#d93832', '#fff4df', '#449e6a', '#2e2b5c']],
    names: ['Woolly'],
    innate: { grab: 0.05 },
  },
  {
    id: 'frostrime',
    name: 'Black Ice',
    stand: 'snowhouse',
    pillar: 'secret',
    rarity: 'epic',
    level: 0.8,
    replaceCost: 10,
    stats: S(78, 48, 52, 62, 84, 50),
    ability: 'comet',
    trail: 'snow',
    cols: [['#7ad3f5', '#ffffff', '#c7f2ff', '#27468c']],
    names: ['Sled Run'],
  },
  {
    id: 'hearthfire',
    name: 'Fire Table',
    stand: 'snowhouse',
    pillar: 'boss',
    rarity: 'legendary',
    level: 0.95,
    replaceCost: 15,
    stats: S(80, 60, 86, 66, 76, 64),
    ability: 'magnet',
    trail: 'embers',
    cols: [['#ff6b26', '#ffd23f', '#fff3cc', '#4f1b38']],
    names: ['Porch Glow'],
    glow: 1,
  },

  // ---- Cappadocia / Anatolia (Tier 4) ----
  {
    id: 'nazar',
    name: 'Blue Eye',
    stand: 'anatolia',
    pillar: 'dares',
    rarity: 'rare',
    level: 0.65,
    replaceCost: 6,
    stats: S(72, 54, 52, 68, 56, 48),
    ability: 'magnet',
    trail: 'sparks',
    cols: [['#1244a8', '#fffbf0', '#4fc4f0', '#0d1a4d']],
    names: ['Nazar'],
  },
  {
    id: 'kilim',
    name: 'Red Kilim',
    stand: 'anatolia',
    pillar: 'secret',
    rarity: 'epic',
    level: 0.8,
    replaceCost: 10,
    stats: S(62, 58, 84, 68, 62, 62),
    ability: 'sticky',
    trail: 'ribbon',
    cols: [['#c42b33', '#f5c443', '#fff0d4', '#26386b']],
    names: ['Loom'],
    innate: { calm: 0.08 },
  },
  {
    id: 'dawnfloat',
    name: 'Dawn Balloon',
    stand: 'anatolia',
    pillar: 'boss',
    rarity: 'legendary',
    level: 0.95,
    replaceCost: 15,
    stats: S(84, 18, 68, 88, 68, 82),
    ability: 'feather',
    trail: 'embers',
    cols: [['#ff7733', '#ffd24c', '#fff4d6', '#3a226b']],
    names: ['Goreme'],
    glow: 1,
  },
];

export const STAND_BY = Object.fromEntries(STAND_BALLS.map((b) => [b.id, b]));
export const standBallsFor = (townId) => STAND_BALLS.filter((b) => b.stand === townId);
export const isStandBall = (id) => Object.hasOwn(STAND_BY, id);

const countDone = (x) => {
  if (!x) return 0;
  if (Array.isArray(x)) return x.filter(Boolean).length;
  if (typeof x === 'object') return Object.values(x).filter((v) => v === true || v?.done).length;
  return typeof x === 'number' ? x : 0;
};

const daresDone = (save, townId) => {
  const list = PLACES[townId]?.dares || [];
  let n = 0;
  for (const d of list) if (save?.dares?.[d[0]]) n++;
  return n;
};

export function standUnlocked(save, ball) {
  const b = typeof ball === 'string' ? STAND_BY[ball] : ball;
  if (!b) return false;
  if (save?.free) return true;
  const t = save?.adv?.towns?.[b.stand];
  if (b.pillar === 'dares') return countDone(t?.challenges) >= 1 || daresDone(save, b.stand) >= 3;
  if (b.pillar === 'secret') return countDone(t?.secrets) >= 2;
  if (b.pillar === 'boss') return !!t?.boss?.done;
  return false;
}

export function standHint(save, ball) {
  const b = typeof ball === 'string' ? STAND_BY[ball] : ball;
  if (!b) return '';
  if (standUnlocked(save, b)) return 'Ready at the Stand';
  const t = save?.adv?.towns?.[b.stand];
  if (b.pillar === 'dares') {
    const n = daresDone(save, b.stand);
    return `Finish 1 town challenge or 3 dares (${n}/3)`;
  }
  if (b.pillar === 'secret') {
    const n = countDone(t?.secrets);
    return `Find 2 throwing secrets here (${n}/2)`;
  }
  if (b.pillar === 'boss') return 'Beat the town boss';
  return '';
}

export const standOwned = (save, id) =>
  !!save?.balls?.some((b) => b.kind === id && (b.state === 'pocket' || b.state === 'left'));

export function standPrice(save, ball) {
  const b = typeof ball === 'string' ? STAND_BY[ball] : ball;
  if (!b) return 0;
  return save?.adv?.towns?.[b.stand]?.standClaimed?.[b.id] ? b.replaceCost : 0;
}
