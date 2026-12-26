// Your own person: what they can be made of, and how that becomes somebody like the sixteen. No three.js and no page in here.
//
//   clean(o)         only what we know, whatever it was: a save, a friend, or the other half's wardrobe (fromTheirs)
//   person(me)       an entry like cast/p01.js, with the id 'me'. Everything that takes one of the cast takes this too
//   roll(dice)       somebody new
//   dye(slot, id, a, b)     every colour a piece needs, from one or two
//   seen(save), see(save, sig)     the signature moves this save has watched somebody throw. You may have any of them
// The lists of colours and the first choices come from the other half's wardrobe (origin/main game/js/wardrobe.js). The bodies, the hair
// and the clothes are ours (body/wardrobe.js).
import { find } from '../body/wardrobe.js';
export const POINTS = 36, // to spread, as everybody in the cast has
  LEAST = 2,
  MOST = 10;
const KEYS = ['arm', 'aim', 'hands', 'speed', 'jump', 'spin'],
  MOVES = ['swap', 'freeze', 'steer', 'giant', 'rewind', 'volley', 'ghost', 'roller', 'pinball', 'zip', 'bubble', 'wall', 'portal', 'anchor', 'corner', 'echo']; // prettier-ignore
export const SKINS = [['Porcelain', '#fdd2b4'], ['Peach', '#f6bb93'], ['Warm tan', '#e2a273'], ['Honey', '#cf8a5b'], ['Caramel', '#b97348'], ['Chestnut', '#965338'], ['Cocoa', '#74402c'], ['Espresso', '#553024']]; // prettier-ignore
export const HAIR_COLS = [['Ink', '#241c26'], ['Espresso', '#3a2620'], ['Chestnut', '#6e3d24'], ['Copper', '#c4522a'], ['Honey', '#c9934c'], ['Bleach', '#ecd59b'], ['Bubble pink', '#e8558f'], ['Mint', '#58bda3'], ['Cobalt', '#3b5fc4'], ['Silver', '#c3c6d2']]; // prettier-ignore
export const CLOTH = [['Cream', '#fff1d6'], ['Charcoal', '#2f2b38'], ['Tangerine', '#f2552c'], ['Mustard', '#f2b632'], ['Olive', '#6b8f45'], ['Emerald', '#1f8f68'], ['Teal', '#1f9e9c'], ['Sky', '#7fb0ea'], ['Cobalt', '#2f55d4'], ['Indigo', '#2b2f6b'], ['Violet', '#8a4fe0'], ['Sakura', '#f07ba6'], ['Crimson', '#c22a48'], ['Clay', '#a9553c'], ['Slate', '#737b8f'], ['Butter', '#f8dc7a']]; // prettier-ignore
/** shoes come in pairs of colours: body, and stripe and laces */
export const WAYS = [['#fff4e4', '#f2552c'], ['#2f2b38', '#fff4e4'], ['#2b3a78', '#f2b632'], ['#f59ab8', '#2fb39c'], ['#c22a48', '#fff1d6'], ['#2c6a4a', '#fff1d6'], ['#2f55d4', '#ffd56b'], ['#8f74cc', '#ff9a6b']]; // prettier-ignore
/** the six shapes of face, further apart than in the cast: there every face was made by hand, here the shape has to do it alone.
 * It is added to what the body maker's shape does (body/rig.js SHAPES) */
const FORM = {
  soft: { cheeks: 0.25, jaw: 0.1 },
  oval: { long: 0.1, wide: -0.06, jaw: -0.3, chin: -0.25 },
  long: { long: 0.24, wide: -0.11, jaw: 0.35, chin: 0.2 },
  round: { long: -0.15, wide: 0.1, cheeks: 0.8, chub: 0.3, chin: 0.35 },
  square: { wide: 0.04, jaw: 1.25, chin: 0.8 },
  heart: { long: 0.03, wide: 0.1, jaw: -1, chin: -0.7, chinSize: -0.2 },
};
/** what there is of everything. The romper waits: it comes with its own legs */
export const HAVE = {
  shape: ['soft', 'oval', 'long', 'round', 'square', 'heart'],
  hair: ['chop', 'waves', 'gust', 'mop', 'comb', 'tot', 'bob', 'lob', 'shag', 'curtain', 'sleek', 'drape', 'loose', 'flow', 'fuzz', 'none'],
  top: ['tee', 'short', 'hoodie', 'chore', 'shell', 'wind', 'block', 'bomber', 'dye', 'bowl', 'stadium', 'jersey', 'racer', 'jumper', 'rugby', 'polo', 'airy', 'oxford', 'sweat', 'close'],
  bottom: ['stack', 'cargo', 'jeans', 'pleated', 'sail', 'taper', 'track', 'flare', 'plain', 'crop', 'barrel', 'slim', 'turnup', 'chute', 'belted', 'narrow', 'quilt', 'charms', 'worker', 'canvas', 'panel'],
  shoes: ['fat', 'runner', 'boot', 'moc', 'bootie'],
  eyes: ['tall', 'almond', 'bean', 'small', 'natural', 'gentle', 'deep', 'crescent', 'round', 'hooded'],
  brows: ['soft', 'thick', 'straight', 'arch', 'thin'],
  nose: ['button', 'soft', 'long', 'straight', 'broad'],
  mouth: ['plain', 'wide', 'small', 'full'],
  rest: ['easy', 'smile', 'level', 'smirk'],
}; // prettier-ignore
/** the second colour of a piece: which of its areas it is. The others go along with the first */
const SECOND = {
  tee: 'under', hoodie: 'tee', chore: 'tee', shell: 'tee', wind: 'band', block: 'low', bomber: 'tee', dye: 'heart', bowl: 'panel', stadium: 'yoke', jersey: 'cuff', racer: 'tee', jumper: 'stripe', rugby: 'stripe', oxford: 'stripe', sweat: 'band', close: 'band',
  track: 'stripe', turnup: 'cuff', chute: 'cuff', quilt: 'left', charms: 'fade', canvas: 'fade', panel: 'side',
}; // prettier-ignore
const num = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)),
  hex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''), // prettier-ignore
  lum = (h) => num(h).reduce((s, v, i) => s + (v / 255) * [0.3, 0.59, 0.11][i], 0),
  far = (a, b) => Math.hypot(...num(a).map((v, i) => v - num(b)[i])),
  isHex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
export const second = (slot, id) => !!SECOND[id] && slot !== 'shoes';
/** the first colours of a piece, as it hangs in the shop */
export const own = (slot, id) => {
  const c = find(slot, id).colors || {};
  return [c.main, c[SECOND[id]] || null];
};
export function dye(slot, id, a, b) {
  const c = find(slot, id).colors || {},
    out = {};
  if (slot === 'shoes') {
    // the way they are painted: body, then everything that stands out
    for (const [k, v] of Object.entries(c))
      out[k] = k === 'main' || k === 'toe' || k === 'saddle' || k === 'apron' ? shade(a, k === 'main' ? 0 : k === 'toe' ? -0.06 : 0.1)
        : k === 'sole' ? (lum(a) > 0.75 ? '#fffaf0' : '#fff1d6') : k === 'sock' ? '#fff4e4' : k === 'line' ? v : b; // prettier-ignore
    return out;
  }
  const S = SECOND[id];
  for (const [k, v] of Object.entries(c)) {
    if (!v) continue;
    const second = S && b && k !== 'main' && far(v, c[S]) <= Math.min(far(v, c.main), 60);
    if (k === 'main') out[k] = a;
    else if (k === S || second) out[k] = shade(b, lum(v) - lum(c[S]));
    // pockets, ribs and hems are the same cloth, a little lighter or darker
    else if (far(v, c.main) < 130 || id === 'dye') out[k] = shade(a, lum(v) - lum(c.main));
    else out[k] = v;
  }
  return out;
}
/** the same colour, lighter or darker by so much */
function shade(h, d) {
  d = Math.max(-0.35, Math.min(0.35, d));
  const to = d > 0 ? [255, 246, 232] : [30, 27, 69];
  return hex(num(h).map((v, i) => v + (to[i] - v) * Math.min(0.6, Math.abs(d) * 1.3)));
}
/** a print has to stand out from the cloth it is on */
function inks(id, a) {
  const l = find('top', id).inks;
  return l?.map((v) => (far(v, a) < 70 ? (lum(a) > 0.55 ? '#1e1b45' : '#fff6ea') : v));
}
const FIRST = {
  name: '', hand: 'right', shape: 'soft', skin: SKINS[1][1], hair: 'chop', hairCol: HAIR_COLS[0][1], eyes: 'tall', brows: 'soft', nose: 'button', mouth: 'plain', rest: 'smirk',
  top: 'hoodie', topA: '#f2552c', topB: '#fff1d6', bottom: 'cargo', botA: '#2f2b38', botB: '#fff1d6', shoes: 'fat', shoeA: '#fff4e4', shoeB: '#f2552c',
  sig: 'swap', stats: { arm: 6, aim: 6, hands: 6, speed: 6, jump: 6, spin: 6 },
}; // prettier-ignore
/** numbers that add up to no more than there are points */
function fair(s) {
  const o = {};
  for (const k of KEYS) o[k] = Math.max(LEAST, Math.min(MOST, Math.round(+s?.[k]) || 6));
  for (let over = KEYS.reduce((n, k) => n + o[k], 0) - POINTS; over > 0; over--)
    o[KEYS.reduce((a, k) => (o[k] > o[a] ? k : a))]--;
  return o;
}
export const spare = (me) => POINTS - KEYS.reduce((n, k) => n + me.stats[k], 0);
export function clean(o) {
  if (!o || typeof o !== 'object') return null;
  const out = {};
  for (const [k, v] of Object.entries(FIRST)) {
    const q = o[k];
    out[k] = HAVE[k] ? (HAVE[k].includes(q) ? q : v) : isHex(v) ? (isHex(q) ? q : v) : v;
  }
  out.name = String(o.name ?? '').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 12).trim(); // prettier-ignore
  out.hand = o.hand === 'left' ? 'left' : 'right';
  out.sig = MOVES.includes(o.sig) ? o.sig : 'swap';
  out.stats = fair(o.stats);
  return out;
}
/** the colour their name is written in: the liveliest thing they wear */
function colour(me) {
  const life = (h) => {
    const n = num(h);
    return (Math.max(...n) - Math.min(...n)) * (lum(h) > 0.8 || lum(h) < 0.12 ? 0.4 : 1);
  };
  const best = [me.topA, me.topB, me.botA, me.shoeB].reduce((a, b) => (life(b) > life(a) + 20 ? b : a));
  return life(best) > 60 ? best : '#f2552c';
}
export function person(me) {
  me = clean(me);
  return {
    id: 'me',
    name: me.name || 'You',
    hand: me.hand,
    look: {
      face: { shape: me.shape, ...FORM[me.shape], eyes: me.eyes, brows: me.brows, nose: me.nose, mouth: me.mouth, rest: me.rest, brow: shade(me.hairCol, lum(me.hairCol) > 0.45 ? -0.3 : 0) },
      hair: { style: me.hair, color: me.hairCol },
      body: { skin: me.skin, height: 1.74 },
      wear: {
        hat: null,
        top: { id: me.top, colors: dye('top', me.top, me.topA, me.topB), inks: inks(me.top, me.topA) },
        bottom: { id: me.bottom, colors: dye('bottom', me.bottom, me.botA, me.botB) },
        shoes: { id: me.shoes, colors: dye('shoes', me.shoes, me.shoeA, me.shoeB) },
        extra: [],
      },
    },
    moves: 'springy',
    stats: me.stats,
    sig: me.sig,
    colour: colour(me),
  }; // prettier-ignore
}
export function roll(rnd = Math.random, keep = {}) {
  const one = (l) => l[Math.floor(rnd() * l.length)],
    o = { ...FIRST };
  for (const k in HAVE) o[k] = one(HAVE[k]);
  if (o.hair === 'none' && rnd() < 0.7) o.hair = 'waves';
  o.skin = one(SKINS)[1];
  o.hairCol = one(rnd() < 0.7 ? HAIR_COLS.slice(0, 6) : HAIR_COLS)[1];
  // three colours that can be told apart
  const apart = (from, d) => one(CLOTH.filter(([, c]) => from.every((q) => far(c, q) > d)))[1];
  o.topA = one(CLOTH)[1];
  o.topB = apart([o.topA], 170);
  o.botA = apart([o.topA], 150);
  o.botB = apart([o.botA], 170);
  [o.shoeA, o.shoeB] = one(WAYS);
  return clean({ ...o, ...keep });
}
/** somebody made with the other half's wardrobe (save.look), as near as our pieces come */
const THEIR = {
  hair: { shaggy: 'chop', bob: 'bob', bowl: 'waves', curls: 'tot', bun: 'comb', long: 'sleek', braid: 'curtain', buzz: 'fuzz' },
  brows: { classic: 'soft', thick: 'thick', winged: 'arch', chill: 'straight' },
  top: { you: 'tee', juno: 'short', teo: 'jersey' },
  bottom: { cord: 'stack', denim: 'jeans', chino: 'pleated' },
}; // prettier-ignore
export function fromTheirs(l) {
  if (!l || typeof l !== 'object') return null;
  return clean({
    ...FIRST,
    name: l.name,
    skin: l.skin,
    hair: THEIR.hair[l.hair],
    hairCol: l.hairCol,
    brows: THEIR.brows[l.brows],
    top: THEIR.top[l.fit],
    topA: l.teeCol,
    topB: l.fit === 'you' ? l.sleeveCol : l.teeAcc,
    bottom: THEIR.bottom[l.pantsMat],
    botA: l.pantsCol,
    shoes: 'fat',
    shoeA: l.shoeCol,
    shoeB: l.shoeAcc,
  });
}
/** the moves this save has seen thrown, in the order of the cast */
export const seen = (save) => MOVES.filter((k) => save.seen?.includes(k));
export function see(save, sig) {
  if (!MOVES.includes(sig) || save.seen?.includes(sig)) return false;
  (save.seen ||= []).push(sig);
  return true;
}
