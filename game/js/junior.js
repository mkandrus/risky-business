// A ball's child: the same kind, colours that have drifted, one mark it was born with, and a character of its own. No drawing in here.
import { OWN } from './balls/catalogue.js';
const hsl = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255),
      M = Math.max(r, g, b),
      m = Math.min(r, g, b),
      d = M - m,
      l = (M + m) / 2;
    const h = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
  },
  hex = ([h, s, l]) => {
    const f = (n) => {
      const k = (n + h / 30) % 12;
      return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
        .toString(16)
        .padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  };
const RANK = ['Junior', 'III', 'IV', 'V', 'VI', 'VII'];
/** what the machine needs to know about a parent. This is all a token is */
export const tokenOf = (d) => ({
  id: d.id,
  name: d.name,
  kind: d.kind,
  col: [...d.col],
  trait: d.trait,
  scuff: d.scuffs?.length ? { ...d.scuffs[d.scuffs.length - 1] } : null,
  heirloom: d.perks?.[0] || null,
});
/** p: a token. nth: how many children it had before. traits: every way a ball can bounce. rnd: 0 to 1 */
export function junior(p, { seed, place, nth = 0, traits, rnd = Math.random }) {
  const turn = (rnd() < 0.5 ? -1 : 1) * (22 + rnd() * 34),
    col = p.col.map((c, i) => {
      const q = hsl(c);
      q[0] = (q[0] + (i ? turn * 0.35 : turn) + 360) % 360;
      q[2] = Math.max(0.08, Math.min(0.94, q[2] + (rnd() - 0.5) * 0.08));
      return hex(q);
    });
  return {
    seed,
    kind: p.kind,
    col,
    /* a ball from the catalogue is what its kind is; the older ones each bounce their own way */
    trait: p.trait === OWN || rnd() < 0.5 ? p.trait : traits[Math.floor(rnd() * traits.length)],
    from: place,
    name: '',
    called: `${p.name} ${RANK[Math.min(nth, RANK.length - 1)]}`.slice(0, 22),
    parent: { id: p.id, name: p.name },
    bornPerk: p.heirloom || null,
    bond: 0,
    /* the parent's last mark, a little fainter */
    scuffs: p.scuff ? [{ ...p.scuff, r: +(p.scuff.r * 0.8).toFixed(3), s: `${p.name}, before it was born` }] : [],
    log: [],
    best: 0,
    landed: 0,
    dropped: 0,
    dream: null,
    state: 'pocket',
    got: Date.now(),
  };
}
