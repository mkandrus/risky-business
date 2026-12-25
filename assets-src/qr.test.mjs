// The QR code we make ourselves (game/js/qr.js): read back here the way a camera's software would, without the camera.
//   node assets-src/qr.test.mjs
import { qr, checks, MASKS, qrSvg } from '../game/js/qr.js';
let bad = 0;
const ok = (n, v, x = '') => {
  if (!v) bad++;
  console.log((v ? 'ok   ' : 'FAIL ') + n, x);
};
// the worked example of the standard: "01234567" as 1-M, its 16 data bytes and 10 check bytes
ok(
  'check bytes are the ones of the standard',
  checks([16, 32, 12, 86, 97, 128, 236, 17, 236, 17, 236, 17, 236, 17, 236, 17], 10).join() ===
    '165,36,212,193,237,54,199,135,44,85',
);
// the fifteen bits beside the corners, for M and each of the eight patterns, as the standard lists them
const FORMAT = [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0];
const BLOCKS = { 1: [1, 10], 2: [1, 16], 3: [1, 26], 4: [2, 18], 5: [2, 24], 6: [4, 16], 7: [4, 18], 8: [4, 22], 9: [5, 22], 10: [5, 26] }; // prettier-ignore
const ALIGN = { 2: [18], 3: [22], 4: [26], 5: [30], 6: [34], 7: [22, 38], 8: [24, 42], 9: [26, 46], 10: [28, 50] };
function read(m) {
  const n = m.length,
    v = (n - 17) / 4;
  const at = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]]; // prettier-ignore
  const f = at.reduce((a, [x, y], i) => a | (m[y][x] << i), 0),
    other = [...Array(15).keys()].reduce((a, i) => a | (m[i < 8 ? 8 : n - 15 + i][i < 8 ? n - 1 - i : 8] << i), 0);
  const mask = FORMAT.indexOf(f);
  if (mask < 0 || f !== other) throw new Error('format bits ' + f.toString(16));
  const taken = (x, y) => {
    if (x === 6 || y === 6) return true;
    if ((x < 9 && y < 9) || (x >= n - 8 && y < 9) || (x < 9 && y >= n - 8)) return true;
    if (v >= 7 && ((x >= n - 11 && y < 6) || (y >= n - 11 && x < 6))) return true;
    const a = [6, ...(ALIGN[v] || [])],
      last = a.at(-1);
    return a.some((cx) =>
      a.some((cy) => {
        if (v < 2 || (cx === 6 && cy === 6) || (cx === 6 && cy === last) || (cx === last && cy === 6)) return false;
        return Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 2;
      }),
    );
  };
  const bits = [];
  for (let right = n - 1, up = true; right >= 1; right -= 2, up = !up) {
    if (right === 6) right = 5;
    for (let i = 0; i < n; i++)
      for (const x of [right, right - 1]) {
        const y = up ? n - 1 - i : i;
        if (!taken(x, y)) bits.push(m[y][x] !== MASKS[mask](x, y) ? 1 : 0);
      }
  }
  const all = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) all.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
  const [count, ec] = BLOCKS[v],
    data = all.length - count * ec,
    short = Math.floor(data / count),
    longs = data % count,
    blocks = [...Array(count)].map(() => []);
  let k = 0;
  for (let i = 0; i <= short; i++)
    for (let b = 0; b < count; b++) if (i < short || b >= count - longs) blocks[b].push(all[k++]);
  const right = blocks.every((b, j) => {
    const e = [...Array(ec)].map((_, i) => all[data + i * count + j]);
    return checks(b, ec).join() === e.join();
  });
  if (!right) throw new Error('check bytes do not fit');
  const d = blocks.flat().flatMap((byte) => [...byte.toString(2).padStart(8, '0')].map(Number)),
    num = (from, len) => d.slice(from, from + len).reduce((a, b) => a * 2 + b, 0),
    head = v < 10 ? 8 : 16;
  if (num(0, 4) !== 4) throw new Error('not bytes');
  const len = num(4, head);
  return new TextDecoder().decode(Uint8Array.from({ length: len }, (_, i) => num(4 + head + i * 8, 8)));
}
const texts = [
  'http://192.168.1.23:5218/?room=BKRT',
  'http://10.0.0.7:5188/?room=ZXQW',
  'A',
  'Valparaíso ✓',
  ...[14, 26, 42, 62, 84, 106, 122, 152, 180, 213].map((n) => 'x'.repeat(n - 1) + 'y'),
];
for (const t of texts) {
  let got = '';
  try {
    got = read(qr(t));
  } catch (e) {
    got = e.message;
  }
  ok(`reads back: ${t.slice(0, 40)} (${new TextEncoder().encode(t).length} bytes, ${qr(t).length} wide)`, got === t, got === t ? '' : got); // prettier-ignore
}
ok('a home address makes a small code', qr(texts[0]).length === 29);
ok('too long says so', (() => { try { qr('x'.repeat(214)); return false; } catch { return true; } })()); // prettier-ignore
ok('the picture has its white rim and escapes its label', qrSvg('A', '<b>').includes('viewBox="0 0 29 29"') && !qrSvg('A', '<b>').includes('<b>')); // prettier-ignore
console.log(bad ? `${bad} failed` : 'all fine');
process.exit(bad ? 1 : 0);
