// Safari and Chrome work out a sine or a hypot a last digit apart, and his maps are full of them. Online that made two different towns: the host
// lets nobody in whose walls are not the same to the last bit (net/digest.js), so every phone was thrown out at the door. His files stay as they
// came. What is solid is put on a grid of 1/131072 m instead, less than a hundredth of a millimetre, and the last digits are gone.
// assets-src/engines.test.mjs compares every place in both.
const GRID = 131072;
export const even = (v) => Math.round(v * GRID) / GRID + 0; // + 0: no -0
const walk = (o, seen) => {
  if (seen.has(o)) return;
  seen.add(o);
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === 'number') o[k] = Number.isFinite(v) ? even(v) : v;
    else if (v && typeof v === 'object') walk(v, seen);
  }
};
/** everything a ball, a foot or a hand can touch in this place */
export function settle(place) {
  const seen = new Set();
  for (const l of [place.col, place.more, place.holds]) if (l) walk(l, seen);
  return place;
}
