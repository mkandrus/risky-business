// Where each picture lies on the one sheet, and how to hang it. Pure: runs in node.
export const SIZE = 2048;
export const PICS = {
  town: [0, 0, 1024, 872],
  rings: [0, 872, 512, 436], // the dark rug under it, with circles
  diamonds: [512, 872, 512, 436], // piano room
  flowers: [0, 1308, 512, 370], // den
  world: [1024, 0, 1024, 560], // the old map
  board: [1024, 560, 512, 400],
  loops: [1536, 560, 512, 400], // loft
  // small ones, 128 by 160
  ...Object.fromEntries(
    [
      'hills',
      'sea',
      'peaks',
      'wood',
      'moon',
      'boat',
      'cat',
      'gull',
      'crab',
      'frog',
      'top1',
      'top2',
      'top3',
      'house',
      'bridge',
      'nest',
    ].map((k, i) => [k, [1024 + (i % 8) * 128, 960 + ((i / 8) | 0) * 160, 128, 160]]),
  ),
  // patterns, 128 square
  ...Object.fromEntries(
    ['tartan', 'tartan2', 'check', 'stripe', 'lavender', 'eye', 'runner', 'lace'].map((k, i) => [
      k,
      [1024 + i * 128, 1280, 128, 128],
    ]),
  ),
  red: [512, 1308, 320, 400], // the red picture at the end of the hall
  sign: [832, 1308, 192, 48],
  mirror: [832, 1356, 192, 200],
};
const PAD = 1.5;
/** where a point (0..1 from the left, 0..1 from the top) of a picture lies on the sheet */
export const place = (name) => {
  const [x, y, w, h] = PICS[name];
  return (u, v) => [(x + PAD + (w - PAD * 2) * u) / SIZE, 1 - (y + PAD + (h - PAD * 2) * v) / SIZE];
};
/** a picture in the corners P: lower left, lower right, upper right, upper left, in the piece's own space. part: x0, y0, x1, y1 of it, 0..1 */
export function pic(out, name, P, { part = [0, 0, 1, 1] } = {}) {
  const at = place(name),
    g = out.mesh({ m: 'pic' }),
    W = P.map((p) => out.P(...p)),
    a = W[1].map((v, i) => v - W[0][i]),
    b = W[3].map((v, i) => v - W[0][i]),
    n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    l = Math.hypot(...n) || 1,
    N = n.map((v) => v / l);
  g.uv ||= [];
  const id = W.map((p, i) => {
    g.uv.push(...at(i === 1 || i === 2 ? part[2] : part[0], i < 2 ? part[3] : part[1]));
    return out.vert(g, p, N, [1, 1, 1]);
  });
  g.i.push(id[0], id[1], id[2], id[0], id[2], id[3]);
}
