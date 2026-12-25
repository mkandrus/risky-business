// How big a vehicle is in the game, and what stands in it. One rule for all, so they keep their sizes against each other.
/** across, along, up: how many times life size. Longer cars play worse: see TRANSIT.md */
export const scale = [1.5, 1, 1.5];
export const size = (C) => C.real.map((v, i) => v * scale[i]);

/** the furniture as boxes: { s, c: middle, h: half sizes }, floor at 0, along z. Rough on purpose: grey boxes to try bounces on */
export function furniture(C) {
  const [W, L, H] = size(C), out = [], box = (s, x, y, z, hx, hy, hz) => out.push({ s, c: [x, y, z], h: [hx, hy, hz] }), side = [-1, 1];
  const pole = (x, z) => box('pole', x, H / 2, z, 0.025, H / 2, 0.025), seat = (x, z, hx, hz) => box('seat', x, 0.24, z, hx, 0.24, hz);
  if (C.fixed === 'rows') {
    /* seats in pairs with backs, an aisle, a front and a back door on the right */
    for (let z = -L / 2 + 2; z < L / 2 - 1.2; z += 1.15)
      for (const s of side) {
        if (s > 0 && (z < -L / 2 + 2.2 || Math.abs(z - L * 0.26) < 0.8)) continue;
        seat(s * (W / 2 - 0.5), z, 0.5, 0.24);
        box('back', s * (W / 2 - 0.5), 0.72, z + 0.26, 0.5, 0.28, 0.03);
      }
    seat(0, L / 2 - 0.3, W / 2, 0.3);
    for (const z of [-L * 0.3, 0, L * 0.26]) pole(0.5, z);
  } else if (C.fixed === 'benches') {
    /* four doors a side, benches for seven between them, glass at each end of a bench, poles down the middle */
    const bay = L / 4;
    for (let i = -1; i <= 1; i++)
      for (const s of side) {
        seat(s * (W / 2 - 0.27), i * bay, 0.27, bay / 2 - 0.75);
        for (const e of side) box('glass', s * (W / 2 - 0.27), 0.8, i * bay + e * (bay / 2 - 0.72), 0.27, 0.8, 0.02);
      }
    for (const i of [-1, 0, 1]) pole(0, i * bay), pole(0, i * bay + bay / 2);
  } else {
    /* a few seats at each end, one pole, a bicycle */
    for (const e of side) seat(0, e * (L / 2 - 0.25), W / 2 - 0.4, 0.25);
    pole(0, 0.25);
    box('bicycle', -W / 2 + 0.25, 0.5, L * 0.2, 0.12, 0.45, 0.6);
  }
  return out;
}
