// node tools/anim/silhouettes.mjs [--out file] [id ...]     (WHOLE=1: the whole throw)   the twelve signature throws, held at full power, as black shapes. No browser
//
// Each cell: large, from the side they read best from; small, from where the player's own camera is. Heights are true to each other.
import { Stage, BTN } from './stage.mjs';
import { meshes, cast } from './real.mjs';
import { Sheet } from './soft.mjs';
import { SIGNATURES } from '../../game/js/anim/signatures.js';
import { WAYS } from '../../game/js/anim/poses.js';
import { PEOPLE, suitFor } from './people.mjs';
const args = process.argv.slice(2),
  k = args.indexOf('--out'),
  file = k < 0 ? 'previews/motion/signatures.png' : args.splice(k, 2)[1],
  // SPIN=1 with one id: that pose from eight sides, to choose the best one
  one = PEOPLE.find((p) => args.includes(p[0]) || args.includes(p[1])),
  list =
    process.env.SPIN && one
      ? [...Array(8)].map((_, i) => one.with(3, (i * Math.PI) / 4))
      : args.length
        ? PEOPLE.filter((p) => args.includes(p[0]) || args.includes(p[1]))
        : PEOPLE,
  WHOLE = !!process.env.WHOLE, // the whole throw, a row for each
  COLS = WHOLE ? 6 : Math.min(4, list.length),
  W = WHOLE ? 250 : 460,
  HI = WHOLE ? 240 : 430,
  sheet = new Sheet(COLS, WHOLE ? list.length : Math.ceil(list.length / COLS), W, HI, [240, 232, 214]),
  INK = [24, 20, 34],
  BALL = [242, 85, 44];
/** fill triangles with one colour, four samples a pixel, no light at all */
function shape(M, [X, Y, w, h], at, ang, k, col, flip) {
  const ss = 3,
    on = new Uint8Array(w * ss * h * ss),
    s = Math.sin(ang),
    c = Math.cos(ang),
    pitch = 0.09,
    sp = Math.sin(pitch),
    cp = Math.cos(pitch);
  for (const m of M) {
    const q = new Float32Array((m.P.length / 3) * 2);
    for (let i = 0; i < m.P.length / 3; i++) {
      const x = m.P[i * 3] - at[0],
        y = m.P[i * 3 + 1] - at[1],
        z = m.P[i * 3 + 2] - at[2],
        r = x * c - z * s;
      q[i * 2] = (w * 0.5 + (flip ? -r : r) * k) * ss;
      q[i * 2 + 1] = (h - 1 - (y * cp - (x * s + z * c) * sp) * k) * ss;
    }
    for (let t = 0; t < m.F.length; t += 3) {
      const [a, b, d] = [m.F[t] * 2, m.F[t + 1] * 2, m.F[t + 2] * 2],
        [x0, y0, x1, y1, x2, y2] = [q[a], q[a + 1], q[b], q[b + 1], q[d], q[d + 1]],
        A = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
      if (Math.abs(A) < 1e-9) continue;
      for (let y = Math.max(0, Math.floor(Math.min(y0, y1, y2))); y <= Math.min(h * ss - 1, Math.max(y0, y1, y2)); y++)
        for (
          let x = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
          x <= Math.min(w * ss - 1, Math.max(x0, x1, x2));
          x++
        ) {
          const u = ((x + 0.5 - x0) * (y2 - y0) - (x2 - x0) * (y + 0.5 - y0)) / A,
            v = ((x1 - x0) * (y + 0.5 - y0) - (x + 0.5 - x0) * (y1 - y0)) / A;
          if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) on[y * w * ss + x] = 1;
        }
    }
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let n = 0;
      for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) n += on[(y * ss + j) * w * ss + x * ss + i];
      if (!n) continue;
      const o = ((Y + y) * sheet.W + X + x) * 3,
        e = n / ss / ss;
      for (let j = 0; j < 3; j++) sheet.px[o + j] = sheet.px[o + j] * (1 - e) + col[j] * e;
    }
}
const ballAt = (p, r) => {
  const P = [...p],
    F = [];
  // a ball looks the same from everywhere: three circles do
  for (const [a, b] of [
    [0, 1],
    [1, 2],
    [0, 2],
  ]) {
    const o = P.length / 3;
    for (let i = 0; i < 28; i++) {
      const q = [...p];
      q[a] += Math.cos((i / 28) * 2 * Math.PI) * r;
      q[b] += Math.sin((i / 28) * 2 * Math.PI) * r;
      P.push(...q);
      F.push(0, o + i, o + ((i + 1) % 28));
    }
  }
  return { P, F };
};
// whoever is not built like the others is drawn in their own body
const OWNS = { p07: 1, p13: 1, p14: 1, p15: 1, p16: 1 },
  SUIT = {};
await cast(Object.keys(OWNS));
for (const id in OWNS) SUIT[id] = await suitFor(id);
const readied = ([who, id, tall, , left]) => {
  const s = new Stage({
    size: tall / 1.68,
    ...SUIT[who],
    tall,
    left: left ? 1 : 0,
    moves: WAYS[who],
    who: OWNS[who] ? who : 'you',
  });
  s.an.t = 3; // the same breath every time
  s.an.ready(id);
  s.run(1, {});
  s.run(1.3, { b: BTN.THROW });
  return s;
};
/** one moment of one person in a box. k: pixels in one of its own metres */
const draw = (s, box, ang, k, left) => {
  const a = s.an,
    S = a.fit.size,
    mid = [a.x, a.y, a.z],
    at = s.ctx.hold ? a.ball : [(s.view.bx / S) * (left ? -1 : 1), s.view.by / S, s.view.bz / S];
  shape(meshes(s.who, a.rig, [a.x, a.y, a.z, a.face], s.look), box, mid, ang + a.face, k, INK, left);
  if (Math.hypot(at[0] - a.x, at[1] - 1, at[2] - a.z) < 1.9)
    shape([ballAt(at, s.b.r / S)], box, mid, ang + a.face, k, BALL, left);
};
const ground = (X, Y, w, h) => {
  for (let x = 12; x < w - 12; x++)
    for (let j = 0; j < 3; j++)
      for (let y = 0; y < 2; y++) sheet.px[((Y + h + y) * sheet.W + X + x) * 3 + j] = 190 - j * 12;
};
if (WHOLE)
  // held, the last tick with the ball in hand, and four moments after
  list.forEach((who, r) => {
    const s = readied(who),
      [, id, tall, ang, left, ang2 = ang] = who,
      k = (105 * tall) / 1.68;
    const cell = (c) => {
      ground(c * W, r * HI, W, HI - 14);
      draw(s, [c * W, r * HI, W, HI - 14], c ? ang2 : ang, k, left);
    };
    cell(0);
    while (s.ctx.hold && s.t < 4) {
      s.step(1 / 60, {});
      if (s.p.thr === 1) cell(1);
    }
    let t = 0;
    [0.05, 0.2, 0.5, 0.9].forEach((at, c) => {
      while (t < at - 1e-6) s.step(1 / 60, {}), (t += 1 / 60);
      cell(c + 2);
    });
    sheet.cx = 0;
    sheet.cy = r * HI;
    sheet.text(`${who[0]} ${id}`, 8, 6, [60, 50, 70], 3);
  });
else
  list.forEach((who, n) => {
    const [name, id, tall, ang, left] = who,
      s = readied(who),
      a = s.an,
      X = (n % COLS) * W,
      Y = Math.floor(n / COLS) * HI,
      k = (148 * tall) / 1.68;
    ground(X, Y, W, HI - 34);
    draw(s, [X, Y + 34, 330, HI - 66], ang, k, left);
    draw(s, [X + 316, Y + 34, 140, HI - 66], Math.PI + 0.28, k * 0.5, left);
    sheet.cx = X;
    sheet.cy = Y;
    sheet.text(`${name} ${id}${left ? ' left' : ''}`, 14, 12, [60, 50, 70], 4);
    console.log(name, id, 'arms short by', a.rig.arms.map((g) => (g.err * 100).toFixed(1)).join(' '));
  });
sheet.save(file);
