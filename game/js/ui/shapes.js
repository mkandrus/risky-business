// The painted shapes behind everything on screen: brush slabs, painted paper, the capsule. Made here as small SVG pictures,
// once, when the page opens. Same numbers every time, so nothing ever flickers or needs a download.
//
// One idea runs through all of it: TWO HALVES AND A SEAM. Together means caught, yours, on, ready. Apart means lost, off, not yet.
//
//   install()                       puts every slab in a CSS variable: --slab-hot, --slab-ink ...  and the paper: --paper-hot (left), --paper-hot-r (right), and so on
//   capsule('hot', { open, cls })   a capsule as an SVG string. Class "open" pulls the halves apart, and CSS moves them
//   ROLE                            colour roles: [lit side, shadow side, ink that reads on it]
export const ROLE = {
  hot: ['#f2552c', '#d13048', '#1e1b45'], // the next thing to do, and you
  pink: ['#ee5a8b', '#c4357f', '#1e1b45'], // a letter, a bail, something lost
  butter: ['#ffd56b', '#f7a63f', '#1e1b45'], // money, winning, and whatever has the focus
  cream: ['#fff1d6', '#ead3df', '#1e1b45'], // paper
  sand: ['#f6dcb4', '#e9b996', '#1e1b45'], // a quiet button on paper
  peach: ['#f7bd84', '#dd8450', '#1e1b45'], // a common capsule
  mint: ['#8fe3cf', '#59bdbb', '#1e1b45'], // done, ready
  cobalt: ['#3f4bd1', '#2f2c9c', '#fff1d6'], // other people, and information
  lilac: ['#b9a5e8', '#957dd6', '#1e1b45'], // asleep, not available
  ink: ['#1e1b45', '#141133', '#fff1d6'], // the quiet slab over the world
  plum: ['#4a2747', '#351a3d', '#fff1d6'],
};
/** the same numbers for the same seed, on every computer */
export const dice = (s) => () => ((s = (s * 48271) % 2147483647) & 0xfffff) / 0x100000;
const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
  n1 = (v) => Math.round(v * 10) / 10,
  path = (p) => 'M' + p.map(([x, y]) => n1(x) + ' ' + n1(y)).join('L') + 'Z';

/**
 * The end of a brush stroke: three or four broad fingers with round tips. Points from the top edge to the bottom edge.
 * x: where the paint ends, far: how far the longest finger goes
 */
function dry(r, x, y0, y1, far) {
  const n = 3 + (r() > 0.55 ? 1 : 0),
    cut = Array.from({ length: n }, () => 0.75 + r() * 0.5),
    sum = cut.reduce((a, b) => a + b, 0),
    long = Math.floor(r() * n),
    p = [];
  let y = y0;
  cut.forEach((q, i) => {
    const h = (q / sum) * (y1 - y0),
      e = x + far * (i === long ? 0.92 + r() * 0.08 : (i + long) % 2 ? 0.02 + r() * 0.24 : 0.42 + r() * 0.2),
      R = h * 0.42,
      top = i ? 1.1 : 0,
      low = i < n - 1 ? 1.1 : 0;
    for (let k = 0; k <= 6; k++) {
      const t = (k / 6 - 0.5) * Math.PI;
      p.push([e - R + R * Math.cos(t) - (k / 6) * h * 0.16, y + top + (h - top - low) * (0.5 + 0.5 * Math.sin(t))]);
    }
    y += h;
    if (i < n - 1) p.push([x - far * (0.12 + r() * 0.4), y]);
  });
  return p;
}
/** one confident stroke, 300 x 60, lit on top and in shadow below a clear edge. `seed` picks which stroke */
export function slab(c, c2, seed = 1) {
  const r = dice(seed * 7919 + 13),
    j = (v) => (r() - 0.5) * v,
    top = [30, 90, 150, 200, 238].map((x) => [x, 2.6 + j(2.6)]),
    end = dry(r, 256, 2.5, 57, 42),
    bot = [238, 196, 150, 90, 30].map((x) => [x, 57.4 + j(2.6)]),
    body = path([[9, 3.4], ...top, ...end, ...bot, [2.5, 56.5], [0.8, 48 + j(6)], [4.5, 30 + j(6)]]),
    edge = [
      [-4, 46 + j(3)],
      [40, 45 + j(3)],
      [110, 43.5 + j(2.5)],
      [180, 42.5 + j(2.5)],
      [240, 40 + j(3)],
      [304, 38],
    ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="60" viewBox="0 0 300 60"><clipPath id="m"><path d="${body}"/></clipPath><g clip-path="url(#m)"><path d="M0 0H300V60H0Z" fill="${c}"/><path d="${path([...edge, [304, 64], [-4, 64]])}" fill="${c2}"/></g></svg>`;
}
/**
 * Painted paper, 1000 x 800. Its edge is ONE long pull of the brush along the seam, lit side and shadow side, which runs dry into a
 * few long tails. `seed` changes where and how it ran dry; `w` is how loud it is.
 * side 'l': paper on the left. 'r': on the right
 */
export function paper(c, c2, under, under2, side = 'l', seed = 3, w = 58) {
  const r = dice(seed * 104729 + 7),
    x0 = 862 + r() * 22,
    x1 = 792 + r() * 26,
    bow = (r() - 0.5) * 26,
    up = seed % 2, // which end ran dry
    X = (y) => x0 + (x1 - x0) * (y / 800) + bow * Math.sin((y / 800) * Math.PI),
    at = (y) => (up ? 800 - y : y),
    // from one share of the brush's width to another, down to where that part ran dry
    tail = (a, z, end) => {
      const W = (t) => w * (1 - 0.3 * t),
        L = [],
        R = [];
      for (const t of [-0.02, 0.25, 0.5, 0.75, 1]) {
        const y = end * t,
          thin = t < 0.75 ? 1 : t < 1 ? 0.82 : 0.2;
        L.push([X(at(y)) + W(t) * a, at(y)]);
        R.push([X(at(y - (t === 1 ? 46 : 0))) + W(t) * (a + (z - a) * thin), at(y - (t === 1 ? 46 : 0))]);
      }
      return path([...L, ...R.reverse()]);
    },
    m = 0.4 + r() * 0.14,
    n = m + 0.22 + r() * 0.08,
    load = (y, h, x) =>
      path([
        [-10, y],
        [x * 0.4, y - 14],
        [x, y - 26],
        [x + 40, y + h * 0.4],
        [x - 60, y + h],
        [x * 0.3, y + h + 16],
        [-10, y + h + 20],
      ]),
    body = path([[-10, -10], ...[-10, 200, 400, 600, 810].map((y) => [X(y) + 2, y]), [-10, 810]]),
    g = `<path d="${tail(n - 0.02, 1, 430 + r() * 190)}" fill="${under2}"/><path d="${tail(m - 0.03, n + 0.03, 640 + r() * 90)}" fill="${under2}"/><path d="${tail(-0.1, m, 850)}" fill="${under}"/><path d="${tail(1.22, 1.36, 210 + r() * 170)}" fill="${under}"/><path d="${body}" fill="${c}"/><path d="${load(520, 300, 610)}" fill="${c2}" opacity=".42"/><path d="${load(96, 120, 540)}" fill="#fff" opacity=".28"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="800" viewBox="0 0 1000 800" preserveAspectRatio="none">${side === 'r' ? `<g transform="translate(1000 0) scale(-1 1)">${g}</g>` : g}</svg>`;
}
/** a paint star, for a win or a price: as on the header card of a toy packet */
export function burst(c, c2, n = 15, seed = 5) {
  const r = dice(seed * 31337),
    p = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / n) * Math.PI + (r() - 0.5) * 0.05,
      R = i % 2 ? 74 + r() * 5 : 94 + r() * 6;
    p.push([100 + Math.cos(a) * R, 100 + Math.sin(a) * R]);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><clipPath id="k"><path d="${path(p)}"/></clipPath><g clip-path="url(#k)"><path d="M0 0H200V200H0Z" fill="${c}"/><path d="M0 142L200 114V200H0Z" fill="${c2}"/></g></svg>`;
}
/** The capsule. Two halves, each lit on one side, and a seam that leans the way everything here leans. */
export function capsule(role = 'hot', o = {}) {
  const [c, c2] = Array.isArray(role) ? role : ROLE[role] || ROLE.hot,
    [w, w2] = o.base || ['#e9ddfa', '#a893dc'];
  return `<svg class="cap ${o.open ? 'open' : ''} ${o.cls || ''}" viewBox="-60 -60 120 120" aria-hidden="true"><g transform="rotate(-9)"><g class="cb"><path d="M-46 5H46A46 46 0 0 1 -46 5Z" fill="${w}"/><path d="M46 5A46 46 0 0 1 -30 35C4 40 26 28 33 5Z" fill="${w2}"/></g>${o.inside || ''}<g class="ct"><path d="M-46 -2H46A46 46 0 0 0 -46 -2Z" fill="${c}"/><path d="M46 -2A46 46 0 0 0 21 -41C31 -28 34 -14 32 -2Z" fill="${c2}"/><path d="M-32 -15C-29 -27 -20 -34 -9 -37L-6 -30C-15 -27 -22 -22 -24 -13Z" fill="#fff" opacity=".86"/><path d="M-50 -7H50V1.5H-50Z" fill="${c2}"/></g></g></svg>`;
}
/** a coin, struck with a ball */
export const coin = (cls = '') =>
  `<svg class="coin ${cls}" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2 34 4 43 12 46 24 43 36 34 44 24 46 13 43 5 36 2 24 5 12 13 4Z" fill="#ffd56b"/><path d="M46 24 43 36 34 44 24 46 13 43 7 38C24 40 36 32 39 8L43 12Z" fill="#f29334"/><circle cx="23" cy="23" r="11" fill="#1e1b45"/><path d="M12 24.5 34 20.5" stroke="#ffd56b" stroke-width="3"/></svg>`;
let done = false;
export function install(root = document.documentElement) {
  if (done) return;
  done = true;
  const S = root.style;
  let i = 1;
  for (const [k, [c, c2, on]] of Object.entries(ROLE)) {
    S.setProperty(`--${k}`, c);
    S.setProperty(`--${k}2`, c2);
    S.setProperty(`--on-${k}`, on);
    S.setProperty(`--slab-${k}`, uri(slab(c, c2, i)));
    S.setProperty(`--slab-${k}-b`, uri(slab(c, c2, i + 20)));
    i++;
  }
  // a sheet of paper for each part of the game. Lists get a thinner stroke
  const P = ROLE.cream;
  [
    ['hot', 1, 58],
    ['cobalt', 2, 50],
    ['pink', 3, 58],
    ['butter', 4, 34],
    ['mint', 5, 40],
    ['lilac', 6, 28],
    ['plum', 7, 40],
  ].forEach(([k, seed, w]) => {
    const [a, b] = ROLE[k];
    S.setProperty(`--paper-${k}`, uri(paper(P[0], '#f8d9c0', a, b, 'l', seed, w)));
    S.setProperty(`--paper-${k}-r`, uri(paper(P[0], '#f8d9c0', a, b, 'r', seed + 1, w)));
  });
  const pic = (h) => uri(h.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')),
    // the page's own CSS can't reach inside a picture, so the open one is drawn open
    apart = (h) =>
      h
        .replace('class="ct"', 'transform="translate(-9 -13) rotate(-17)"')
        .replace('class="cb"', 'transform="translate(7 12) rotate(9)"');
  S.setProperty('--cap-shut', pic(capsule('hot')));
  S.setProperty('--cap-open', pic(apart(capsule('lilac'))));
  S.setProperty('--burst-butter', uri(burst('#ffd56b', '#f7a63f')));
  S.setProperty('--burst-hot', uri(burst('#f2552c', '#d13048', 13, 9)));
}
