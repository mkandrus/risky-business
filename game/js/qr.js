// A QR code, made here: nothing is downloaded and nobody outside hears the address. Bytes, error correction M (15% may be hidden or
// smudged), sizes 1 to 10: up to 213 characters, far more than a home address with a room code needs.
//
//   qr(text) -> [[true: dark, ...], ...]     qrSvg(text, label) -> an <svg> to put in the page
// per size: check bytes for each block, then the blocks as [how many, data bytes in each]
const SIZES = [
  [10, [[1, 16]]],
  [16, [[1, 28]]],
  [26, [[1, 44]]],
  [18, [[2, 32]]],
  [24, [[2, 43]]],
  [16, [[4, 27]]],
  [18, [[4, 31]]],
  [
    22,
    [
      [2, 38],
      [2, 39],
    ],
  ],
  [
    22,
    [
      [3, 36],
      [2, 37],
    ],
  ],
  [
    26,
    [
      [4, 43],
      [1, 44],
    ],
  ],
];
const ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
// ---------- check bytes (Reed-Solomon over 256) ----------
const EXP = new Uint8Array(512),
  LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = (x << 1) ^ (x & 128 ? 0x11d : 0);
}
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
export function checks(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) g = [...g, 0].map((v, j) => v ^ (j ? mul(g[j - 1], EXP[i]) : 0));
  const r = new Array(n).fill(0);
  for (const d of data) {
    const f = d ^ r.shift();
    r.push(0);
    for (let j = 0; j < n; j++) r[j] ^= mul(g[j + 1], f);
  }
  return r;
}
/** the bits of v, with what is left over after dividing by poly behind them */
const bch = (v, poly, n) => {
  let r = v << n;
  for (let i = 31; i >= n; i--) if (r >>> i) r ^= poly << (i - n);
  return (v << n) | r;
};
export const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => ((y >> 1) + Math.floor(x / 3)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];
const room = (v) => SIZES[v - 1][1].reduce((n, [c, d]) => n + c * d, 0);
/** the data and check bytes in the order they lie in the code */
function words(bytes, v) {
  const [ec, groups] = SIZES[v - 1],
    bits = [],
    put = (x, n) => {
      for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1);
    };
  put(4, 4); // bytes follow
  put(bytes.length, v < 10 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  const most = room(v) * 8;
  put(0, Math.min(4, most - bits.length));
  while (bits.length % 8) bits.push(0);
  for (let p = 0xec; bits.length < most; p ^= 0xec ^ 0x11) put(p, 8);
  const all = [];
  for (let i = 0; i < most; i += 8) all.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
  const blocks = [];
  let at = 0;
  for (const [count, size] of groups) for (let k = 0; k < count; k++) blocks.push(all.slice(at, (at += size)));
  const ecs = blocks.map((b) => checks(b, ec)),
    out = [];
  for (const list of [blocks, ecs])
    for (let i = 0; i < Math.max(...list.map((b) => b.length)); i++)
      for (const b of list) if (i < b.length) out.push(b[i]);
  return out;
}
/** how bad a pattern is to read: long runs, blocks, things that look like a corner, too much of one colour */
function penalty(m) {
  const n = m.length;
  let p = 0,
    dark = 0;
  const lines = [...m, ...m[0].map((_, x) => m.map((r) => r[x]))];
  for (const l of lines) {
    for (let i = 1, run = 1; i <= n; i++) {
      if (i < n && l[i] === l[i - 1]) run++;
      else {
        if (run >= 5) p += run - 2;
        run = 1;
      }
    }
    const s = l.map((v) => (v ? 1 : 0)).join('');
    for (const like of ['10111010000', '00001011101'])
      for (let i = s.indexOf(like); i >= 0; i = s.indexOf(like, i + 1)) p += 40;
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (m[y][x]) dark++;
      if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3;
    }
  return p + Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
}
export function qr(text) {
  const bytes = new TextEncoder().encode(text);
  let v = 1;
  while (v <= 10 && bytes.length + (v < 10 ? 2 : 3) > room(v)) v++;
  if (v > 10) throw new Error('too long for a QR code');
  const n = 17 + v * 4,
    m = Array.from({ length: n }, () => new Array(n).fill(false)),
    fixed = Array.from({ length: n }, () => new Array(n).fill(false)),
    set = (x, y, dark) => {
      m[y][x] = !!dark;
      fixed[y][x] = true;
    };
  for (let i = 0; i < n; i++) set(6, i, i % 2 === 0), set(i, 6, i % 2 === 0);
  for (const [cx, cy] of [
    [3, 3],
    [n - 4, 3],
    [3, n - 4],
  ])
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx,
          y = cy + dy,
          d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && y >= 0 && x < n && y < n) set(x, y, d !== 2 && d !== 4);
      }
  const a = ALIGN[v - 1];
  for (const cx of a)
    for (const cy of a) {
      if (fixed[cy][cx] && !(cx === 6 && cy > 8 && cy < n - 9) && !(cy === 6 && cx > 8 && cx < n - 9)) continue;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  // which pattern lies over it, written twice beside the corners
  const format = (mask) => {
    const f = bch(mask, 0x537, 10) ^ 0x5412, // M is 00 in front of the three bits of the pattern
      bit = (i) => (f >> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
    set(8, n - 8, 1);
  };
  format(0);
  if (v >= 7) {
    const info = bch(v, 0x1f25, 12);
    for (let i = 0; i < 18; i++) {
      const b = (info >> i) & 1,
        x = n - 11 + (i % 3),
        y = Math.floor(i / 3);
      set(x, y, b);
      set(y, x, b);
    }
  }
  // the bytes go up and down two columns at a time, from the right
  const data = words(bytes, v);
  let k = 0;
  for (let right = n - 1, up = true; right >= 1; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let i = 0; i < n; i++)
      for (let c = 0; c < 2; c++) {
        const x = right - c,
          y = up ? n - 1 - i : i;
        if (fixed[y][x]) continue;
        m[y][x] = !!((data[k >> 3] >> (7 - (k & 7))) & 1);
        k++;
      }
  }
  const flip = (mask) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && MASKS[mask](x, y)) m[y][x] = !m[y][x];
  };
  let best = 0,
    low = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    flip(mask);
    format(mask);
    const p = penalty(m);
    if (p < low) (low = p), (best = mask);
    flip(mask);
  }
  flip(best);
  format(best);
  return m;
}
/** dark on white with a white rim of four squares, whatever the colours round it: cameras need that */
export function qrSvg(text, label = 'QR code') {
  const m = qr(text),
    n = m.length + 8;
  let d = '';
  m.forEach((row, y) => row.forEach((v, x) => v && (d += `M${x + 4} ${y + 4}h1v1h-1z`)));
  const esc = label.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="${esc}"><rect width="${n}" height="${n}" fill="#fff"/><path fill="#1e1b45" d="${d}"/></svg>`;
}
