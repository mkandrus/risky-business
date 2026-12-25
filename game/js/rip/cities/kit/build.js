// The builder's yard: bodies of houses with real holes in their walls, windows, doors, balconies, awnings, stairs, roofs to stand on.
// Pure, runs in node. A front looks to +z, x goes to the right as you look at it, its body lies behind (z < 0). Metres.
import { HUE, tone, arc, beam, flat, rect, disc, cloth, holdOn } from './draw.js';
const { PI, max, min, round, abs, sin, cos, hypot, atan2 } = Math;
/** one piece of the city's list: piece('fountain', [x, y, z], rot in degrees, (out, item) => { ... }, { surf, cell, ... }) */
export const piece = (id, at, rot, draw, o = {}) => ({ id, kind: 'c.piece', at, rot, draw, ...o });
export const PIECES = {
  'c.piece': { label: 'A piece of a city', defaults: { size: [1, 1, 1] }, options: {}, build: (it, out) => it.draw(out, it) }, // prettier-ignore
};
/**
 * A wall with holes in it, from x0, y0 to x1, y1. holes: [[x0, y0, x1, y1, rise], ..]: rise > 0 makes its top an arch that much high.
 * Only drawn (shell() makes it solid). o: c, z, depth: how thick the wall is seen in the holes, inner: colour of that, cs(y): colour by height
 */
export function wallWith(out, x0, y0, x1, y1, holes = [], o = {}) {
  const z = o.z || 0,
    c = o.c || HUE.cream,
    t = o.depth ?? 0.16,
    inner = o.inner || tone(c, -0.08),
    q = (p, k) => out.poly(p, { m: 'wall', c: k, s: null }),
    X = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[2]])])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b); // prettier-ignore
  let run = null;
  const flush = () => run && run.L.forEach(([a, b]) => q([[run.a, a, z], [run.b, a, z], [run.b, b, z], [run.a, b, z]], c)); // prettier-ignore
  for (let i = 0; i < X.length - 1; i++) {
    const m = (X[i] + X[i + 1]) / 2,
      L = [];
    let y = y0;
    for (const h of holes.filter((h) => h[0] < m && h[2] > m).sort((a, b) => a[1] - b[1])) {
      if (h[1] > y + 1e-4) L.push([y, h[1]]);
      y = max(y, h[3]);
    }
    if (y < y1 - 1e-4) L.push([y, y1]);
    if (run && JSON.stringify(run.L) === JSON.stringify(L)) run.b = X[i + 1];
    else flush(), (run = { a: X[i], b: X[i + 1], L });
  }
  flush();
  for (const [a, b, e, f, r = 0] of holes) {
    const s = f - r,
      m = (a + e) / 2,
      w = (e - a) / 2;
    if (t) {
      q([[a, b, z], [a, b, z - t], [a, s, z - t], [a, s, z]], inner); // prettier-ignore
      q([[e, b, z - t], [e, b, z], [e, s, z], [e, s, z - t]], tone(inner, -0.08)); // prettier-ignore
      if (b > y0 + 0.01) q([[a, b, z], [e, b, z], [e, b, z - t], [a, b, z - t]], tone(c, 0.15)); // prettier-ignore
    }
    if (!r) {
      if (t) q([[a, f, z - t], [e, f, z - t], [e, f, z], [a, f, z]], tone(inner, -0.14)); // prettier-ignore
      continue;
    }
    const A = arc(m, s, w, PI, 0, 12, r);
    for (let i = 0; i < 12; i++) {
      const [p, k] = [A[i], A[i + 1]];
      // the top of the arch: there two corners would be one, and the plane would not know where it looks
      q([[...p, z], [...k, z], ...(f - k[1] > 1e-4 ? [[k[0], f, z]] : []), ...(f - p[1] > 1e-4 ? [[p[0], f, z]] : [])], c); // prettier-ignore
      if (t)
        q(
          [
            [...p, z - t],
            [...k, z - t],
            [...k, z],
            [...p, z],
          ],
          tone(inner, -0.14),
        );
    }
  }
}
/**
 * The body of a house, solid. w wide, h high up to the roof you could stand on, d deep.
 *   c wall, side, back, top (the roof) colours      holes, depth, inner: see wallWith
 *   rooms   [[x0, x1, height, depth], ..]  shops open to the street. They are real holes. Draw their inside with inside()
 *   parapet its height over the roof (0: none), open: letters of sides without one: f b l r, cap: colour of its top
 *   l, r    how much further out its back corners are: fills the gap between two houses that stand at an angle
 *   skip    letters of walls nobody sees, not drawn: l r b      s: surface of the walls, roof: of the roof
 */
export function shell(out, w, h, d, o = {}) {
  const c = o.c || HUE.cream,
    side = o.side || tone(c, -0.06),
    back = o.back || side,
    top = o.top || '#c9a893',
    P = o.parapet ?? 0.5,
    s = o.s || 'house',
    roofS = o.roof || 'roof',
    l = o.l || 0,
    r = o.r || 0,
    a = -w / 2,
    b = w / 2,
    skip = o.skip || '',
    no = o.open || '',
    H = h + P,
    rooms = [...(o.rooms || [])].sort((p, q) => p[0] - q[0]),
    q = (p, k, m = 'wall') => out.poly(p, { m, c: k, s: null });
  wallWith(out, a, 0, b, no.includes('f') ? h : H, [...(o.holes || []), ...rooms.map(([x0, x1, y]) => [x0, 0, x1, y])], { ...o, c }); // prettier-ignore
  const Hl = no.includes('l') ? h : H,
    Hr = no.includes('r') ? h : H,
    Hb = no.includes('b') ? h : H;
  if (!skip.includes('l')) q([[a - l, 0, -d], [a, 0, 0], [a, Hl, 0], [a - l, Hl, -d]], side); // prettier-ignore
  if (!skip.includes('r')) q([[b, 0, 0], [b + r, 0, -d], [b + r, Hr, -d], [b, Hr, 0]], side); // prettier-ignore
  if (!skip.includes('b')) q([[b + r, 0, -d], [a - l, 0, -d], [a - l, Hb, -d], [b + r, Hb, -d]], back); // prettier-ignore
  // the solid body: boxes round the open shops
  const box = (x0, y0, z0, x1, y1, z1, n = s) =>
    x1 - x0 > 0.01 && out.hardBox([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], { s: n });
  let low = 0;
  if (rooms.length) {
    low = max(...rooms.map((q) => q[2]));
    let x = a;
    for (const [x0, x1, y, e] of rooms) {
      box(x, 0, -d, x0, low, 0);
      box(x0, 0, -d, x1, low, -e);
      box(x0, y, -e, x1, low + 0.01, 0);
      x = x1;
    }
    box(x, 0, -d, b, low, 0);
  }
  box(a, low, -d, b, h, 0, roofS);
  if (l || r) out.skin([[a, 0, 0], [b, 0, 0], [b + r, 0, -d], [a - l, 0, -d], [a, h, 0], [b, h, 0], [b + r, h, -d], [a - l, h, -d]], [4, 5, 6, 4, 6, 7, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6], { s: roofS }); // prettier-ignore
  if (o.roof !== null) q([[a, h, 0], [b, h, 0], [b + r, h, -d], [a - l, h, -d]], top, 'ground'); // prettier-ignore
  if (!P) return;
  // the parapet: a low wall round the roof
  const t = 0.16,
    edge = (p, e) => {
      const L = hypot(e[0] - p[0], e[1] - p[1]),
        n = atan2(-(e[1] - p[1]), e[0] - p[0]);
      out.in(p[0], h, p[1], n, (z) => {
        z.poly([[L, 0, -t], [0, 0, -t], [0, P, -t], [L, P, -t]], { m: 'wall', c: side, s: null }); // prettier-ignore
        z.box([L / 2, P, -t / 2 + 0.02], [L + 0.06, 0.07, t + 0.1], { m: 'wall', c: o.cap || tone(c, 0.35), s: null });
        z.hardBox([L / 2, P / 2, -t / 2], [L, P + 0.07, t], { s, d: 1 });
        if (h < 6) holdOn(z, 0.05, L - 0.05, P + 0.03, 0.02);
      });
    };
  if (!no.includes('f')) edge([a, 0], [b, 0]);
  if (!no.includes('r')) edge([b, 0], [b + r, -d]);
  if (!no.includes('b')) edge([b + r, -d], [a - l, -d]);
  if (!no.includes('l')) edge([a - l, -d], [a, 0]);
}
/** mouldings across a front: list of [height of its foot, how high, how far out, colour] */
export const bands = (out, x0, x1, list, z = 0) => {
  for (const [y, h, d, c] of list) beam(out, [x0 - (d > 0.08 ? d * 0.6 : 0), y, z - 0.02], [x1 + (d > 0.08 ? d * 0.6 : 0), y + h, z + d], c, { skip: 'z' }); // prettier-ignore
};
/** a frame of stone or wood round an opening. rise: it goes round an arch. o: d how far out, sill: 1, key: 1 a keystone */
export function surround(out, [x0, y0, x1, y1, rise = 0], t, c, o = {}) {
  const d = o.d ?? 0.05,
    z = o.z || 0,
    s = y1 - rise,
    k = tone(c, -0.12);
  for (const [a, b] of [[x0 - t, x0], [x1, x1 + t]]) beam(out, [a, y0, z], [b, s, z + d], c, { skip: 'zyY' }); // prettier-ignore
  if (rise) {
    const m = (x0 + x1) / 2,
      w = (x1 - x0) / 2,
      A = arc(m, s, w, 0, PI, 12, rise),
      B = arc(m, s, w + t, 0, PI, 12, rise + t);
    for (let i = 0; i < 12; i++) {
      out.poly([[...A[i], z + d], [...B[i], z + d], [...B[i + 1], z + d], [...A[i + 1], z + d]], { m: 'wall', c, s: null }); // prettier-ignore
      out.poly([[...B[i], z], [...B[i + 1], z], [...B[i + 1], z + d], [...B[i], z + d]].reverse(), { m: 'wall', c: k, s: null, two: 1 }); // prettier-ignore
    }
  } else beam(out, [x0 - t, y1, z], [x1 + t, y1 + t, z + d + 0.012], c, { skip: 'z' });
  if (o.key) flat(out, [[(x0 + x1) / 2 - 0.09, y1 - 0.02], [(x0 + x1) / 2 + 0.09, y1 - 0.02], [(x0 + x1) / 2 + 0.13, y1 + t + 0.05], [(x0 + x1) / 2 - 0.13, y1 + t + 0.05]], z + d + 0.02, tone(c, 0.2)); // prettier-ignore
  if (o.sill) beam(out, [x0 - t - 0.04, y0 - 0.1, z], [x1 + t + 0.04, y0, z + d + 0.09], tone(c, 0.12), { skip: 'z' });
}
/**
 * Glass by day, or with somebody's lamp behind it. Stands in a hole at z (minus its depth). o: nx, ny panes, bar: how wide the wood is, c wood
 *   dark, sky   two calm tones: the room, and the sky in the glass      glow   a colour: lamplight instead of both      curtain   a colour
 */
export function glass(out, [x0, y0, x1, y1, rise = 0], z, o = {}) {
  const w = x1 - x0,
    h = y1 - y0,
    s = y1 - rise,
    c = o.c || HUE.cream,
    t = o.bar || 0.05,
    m = o.glow ? { m: 'glow', s: null } : { m: 'mark', s: null },
    shape = rise ? [[x0, y0], [x1, y0], ...arc((x0 + x1) / 2, s, w / 2, 0, PI, 10, rise)] : rect(x0, y0, x1, y1); // prettier-ignore
  out.poly(shape.map(([x, y]) => [x, y, z]), { ...m, c: o.glow || o.dark || '#4c5a86' }); // prettier-ignore
  if (o.glow) out.poly([[x0, y0, z + 0.004], [x1, y0, z + 0.004], [x1, y0 + h * 0.26, z + 0.004], [x0 + w * 0.4, y0 + h * 0.4, z + 0.004], [x0, y0 + h * 0.34, z + 0.004]], { ...m, c: tone(o.glow, -0.14) }); // prettier-ignore
  if (o.curtain)
    for (const q of [0, 1]) {
      const a = q ? x1 : x0,
        k = q ? -1 : 1,
        L = [[a, y0], [a + k * w * 0.16, y0], [a + k * w * 0.24, y0 + h * 0.4], [a + k * w * 0.42, s], [a, s]]; // prettier-ignore
      out.poly((q ? L.reverse() : L).map(([x, y]) => [x, y, z + 0.004]), { ...m, c: o.curtain }); // prettier-ignore
    }
  // the sky leans across the upper panes, always the same way, so that a street of windows is calm
  if (!o.glow && o.sky !== 0) out.poly([[x0 + w * 0.12, y0 + h * 0.42, z + 0.008], [x0 + w * 0.5, y0 + h * 0.42, z + 0.008], [x0 + w * 0.88, s - 0.02, z + 0.008], [x0 + w * 0.5, s - 0.02, z + 0.008]], { ...m, c: o.sky || '#9cc3d8' }); // prettier-ignore
  const nx = o.nx ?? 2,
    ny = o.ny ?? 3;
  for (let i = 0; i <= nx; i++) {
    const e = i === 0 ? t / 2 : i === nx ? -t / 2 : 0,
      x = x0 + (w * i) / nx + e,
      y = rise ? s + rise * Math.sqrt(max(0, 1 - ((x - (x0 + x1) / 2) / (w / 2)) ** 2)) : y1;
    beam(out, [x - t / 2, y0, z], [x + t / 2, y, z + 0.035], c, { skip: 'zYy', m: 'mark' });
  }
  for (let i = 0; i <= ny; i++) {
    const y = y0 + ((s - y0) * i) / ny + (i === 0 ? t / 2 : i === ny && !rise ? -t / 2 : 0);
    beam(out, [x0, y - t / 2, z], [x1, y + t / 2, z + 0.035], c, { skip: 'zXx', m: 'mark' });
  }
}
/** a whole window in one call: frame, glass, sill. hole: the same numbers the wall got. o: as surround and glass, stone: colour, t: its width */
export function windowIn(out, hole, o = {}) {
  if (o.t !== 0) surround(out, hole, o.t || 0.12, o.stone || HUE.cream, { sill: o.sill ?? 1, key: o.key, d: o.d });
  glass(out, hole, -(o.depth ?? 0.16) + 0.015, o);
  if (o.shutters) for (const q of [-1, 1]) {
    const w = (hole[2] - hole[0]) / 2, x = q < 0 ? hole[0] - w - (o.t || 0.12) : hole[2] + (o.t || 0.12);
    boardsOn(out, x, hole[1], x + w, hole[3], 0.03, o.shutters);
  } // prettier-ignore
}
/** a panel of boards or slats a hand's breadth before the wall: shutters, gates */
export function boardsOn(out, x0, y0, x1, y1, z, c, o = {}) {
  const n = o.n || max(3, round((y1 - y0) / 0.16)),
    up = o.up;
  beam(out, [x0, y0, 0], [x1, y1, z], c, { skip: 'z' });
  for (let i = 1; i < (up ? o.n || round((x1 - x0) / 0.18) : n); i++) {
    const k = up ? x0 + ((x1 - x0) * i) / (o.n || round((x1 - x0) / 0.18)) : y0 + ((y1 - y0) * i) / n;
    flat(out, up ? rect(k - 0.012, y0 + 0.05, k + 0.012, y1 - 0.05) : rect(x0 + 0.05, k - 0.016, x1 - 0.05, k + 0.016), z + 0.004, tone(c, -0.22)); // prettier-ignore
  }
}
/**
 * A door of one or two leaves standing in a hole. Closed; its place in the wall is solid already. o: n leaves, c, glazed: 0..1 share of glass
 * from the top (0: all wood), glow, dark, sky as glass(), panels: how many in each leaf, knob: colour
 */
export function doorIn(out, hole, o = {}) {
  const [x0, y0, x1, y1, rise = 0] = hole,
    z = -(o.depth ?? 0.16) + 0.015,
    n = o.n || 2,
    c = o.c || '#7a4a3c',
    w = (x1 - x0) / n,
    top = y1 - rise,
    g = o.glazed ?? 0.5,
    s = y0 + (top - y0) * (1 - g);
  if (g) glass(out, [x0, s, x1, y1, rise], z, { nx: o.nx || n, ny: o.ny || 2, bar: 0.08, ...o, c });
  else if (rise) glass(out, [x0, top, x1, y1, rise], z, { nx: 4, ny: 1, bar: 0.05, ...o, c });
  beam(out, [x0, y0, z - 0.02], [x1, s, z + 0.03], c, { skip: 'z' });
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i,
      k = o.panels || (g ? 1 : 3);
    for (let j = 0; j < k; j++) {
      const e = y0 + 0.12 + ((s - y0 - 0.12) * j) / k,
        f = y0 + ((s - y0) * (j + 1)) / k - 0.06;
      flat(out, rect(a + 0.1, e, a + w - 0.1, f), z + 0.034, tone(c, -0.2));
      flat(out, rect(a + 0.125, e + 0.03, a + w - 0.1, f), z + 0.036, tone(c, 0.12));
    }
    if (i) flat(out, rect(a - 0.012, y0, a + 0.012, s), z + 0.038, tone(c, -0.35));
    out.ball([i % 2 ? a + 0.07 : n > 1 ? a + w - 0.07 : a + w - 0.1, y0 + 1.02, z + 0.06], 0.032, { m: 'metal', c: o.knob || '#e2b04a', s: null, seg: 8, rings: 5 }); // prettier-ignore
  }
  out.span([x0 - 0.05, y0, z], [x1 + 0.05, y0 + 0.04, 0.12], { m: 'ground', c: o.step || '#d8c2ae', s: null, skip: 'y' });
}
/** a railing of upright bars, broad enough to stay calm from far away. o: h, c, rings: 1 a row of circles, solid: 0 only drawn */
export function railing(out, x0, x1, y, z, o = {}) {
  const c = o.c || HUE.iron,
    h = o.h || 0.92,
    n = max(1, round((x1 - x0) / (o.pitch || 0.16))),
    k = o.rings ? 0.2 : 0;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    out.poly([[x - 0.015, y + 0.06, z], [x + 0.015, y + 0.06, z], [x + 0.015, y + h - k, z], [x - 0.015, y + h - k, z]], { m: 'thin', c, s: null, two: 1 }); // prettier-ignore
  }
  if (k)
    for (let i = 0, m = max(1, round((x1 - x0) / 0.2)); i < m; i++) {
      const x = x0 + ((i + 0.5) * (x1 - x0)) / m,
        A = disc(x, y + h - k / 2, 0.088, 10),
        B = disc(x, y + h - k / 2, 0.06, 10);
      for (let j = 0; j < 10; j++) out.poly([[...B[j], z], [...A[j], z], [...A[(j + 1) % 10], z], [...B[(j + 1) % 10], z]], { m: 'thin', c, s: null, two: 1 }); // prettier-ignore
    }
  for (const [v, t] of [[0.04, 0.03], ...(k ? [[h - k, 0.022]] : []), [h, 0.045]]) out.box([(x0 + x1) / 2, y + v, z], [x1 - x0 + 0.03, t, t], { m: 'thin', c, s: null }); // prettier-ignore
  if (o.solid !== 0) out.hardBox([(x0 + x1) / 2, y + h / 2, z], [x1 - x0, h, 0.06], { s: o.s || 'metal', d: 1 });
}
/** a balcony: a stone slab on brackets, y: its upper side. Less than .6 m deep it is one solid block: nobody gets stuck in it.
 * ends: letters l r of the sides that have a rail. gap: [x0, x1] left open in the rail, so that one can climb in */
export function balcony(out, x0, x1, y, o = {}) {
  const d = o.d || 0.5,
    c = o.stone || HUE.cream,
    deep = d >= 0.6;
  out.span([x0, y - 0.13, 0], [x1, y, d], { m: 'wall', c, s: deep ? 'stone' : null, skip: 'z' });
  beam(out, [x0 + 0.05, y - 0.2, 0], [x1 - 0.05, y - 0.13, d - 0.08], tone(c, -0.12), { skip: 'zY' });
  const n = max(2, round((x1 - x0) / 1.4));
  for (let i = 0; i < n; i++) {
    const x = x0 + 0.18 + ((x1 - x0 - 0.36) * i) / (n - 1);
    out.poly([[x + 0.07, y - 0.2, d - 0.12], [x + 0.07, y - 0.5, 0], [x + 0.07, y - 0.2, 0]], { m: 'wall', c: tone(c, -0.1), s: null }); // prettier-ignore
    out.poly([[x - 0.07, y - 0.2, d - 0.12], [x - 0.07, y - 0.2, 0], [x - 0.07, y - 0.5, 0]], { m: 'wall', c: tone(c, -0.1), s: null }); // prettier-ignore
    out.poly([[x - 0.07, y - 0.5, 0], [x + 0.07, y - 0.5, 0], [x + 0.07, y - 0.2, d - 0.12], [x - 0.07, y - 0.2, d - 0.12]], { m: 'wall', c: tone(c, 0.05), s: null }); // prettier-ignore
  }
  const r = { c: o.c, rings: o.rings, h: o.h, solid: deep ? 1 : 0 };
  if (o.gap) railing(out, x0 + 0.03, o.gap[0], y, d - 0.04, r), railing(out, o.gap[1], x1 - 0.03, y, d - 0.04, r);
  else railing(out, x0 + 0.03, x1 - 0.03, y, d - 0.04, r);
  for (const e of o.ends ?? 'lr') out.in(e === 'l' ? x0 + 0.03 : x1 - 0.03, 0, 0, e === 'l' ? -PI / 2 : PI / 2, (q) => (e === 'r' ? railing(q, -d + 0.05, 0, y, 0, r) : railing(q, 0, d - 0.05, y, 0, r))); // prettier-ignore
  if (!deep) out.hardBox([(x0 + x1) / 2, y + 0.4, d / 2], [x1 - x0, 1.06, d], { s: 'metal' });
  holdOn(out, x0 + 0.1, x1 - 0.1, deep ? y : y + 0.93, d + 0.01);
}
/** an awning of striped cloth over a front, its lower edge moves. y: where it is fixed, drop: how much lower its edge is, reach: how far out.
 * One can walk on it. bar: 1 gives it a bar along its edge by which one pulls oneself up from the ground (edge under 2.9 m) */
export function awning(out, x0, x1, y, drop, reach, cols, o = {}) {
  const n = max(1, round((x1 - x0) / (o.w || 0.36))),
    p = (x1 - x0) / n,
    v = o.v ?? 0.2;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * p,
      b = a + p,
      c = cols[i % cols.length];
    out.poly([[a, y - drop, reach], [b, y - drop, reach], [b, y, 0.06], [a, y, 0.06]], { m: 'wall', c, s: null, two: 1, back: tone(c, -0.18) }); // prettier-ignore
    if (v) cloth(out, [[a, y - drop, reach], [b, y - drop, reach], [b, y - drop - v, reach], [a, y - drop - v, reach]], tone(c, -0.05), { amp: 0.035, ph: i * 0.5 + x0, n: [1, 2] }); // prettier-ignore
  }
  out.skin([[x0, y - drop, reach], [x1, y - drop, reach], [x1, y, 0.06], [x0, y, 0.06]], [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2], { m: 'cloth', s: 'cloth', d: 1 }); // prettier-ignore
  if (o.bar) {
    out.box([(x0 + x1) / 2, y - drop - 0.03, reach + 0.005], [x1 - x0, 0.07, 0.05], { m: 'thin', c: o.iron || HUE.iron, s: null }); // prettier-ignore
    out.hardBox([(x0 + x1) / 2, y - drop - 0.07, reach - 0.06], [x1 - x0, 0.15, 0.14], { s: 'metal' });
    holdOn(out, x0 + 0.05, x1 - 0.05, y - drop, reach + 0.01);
  }
  for (const x of [x0 + 0.05, x1 - 0.05]) out.rod([x, y - drop, reach - 0.02], [x, y - drop + 0.02, 0.05], 0.014, { m: 'thin', c: HUE.iron, s: null }); // prettier-ignore
}
/** stairs that go up away from you (-z) from the ground at z 0. n steps, w wide, rise and go of one step. rail: letters l r */
export function stairs(out, w, n, o = {}) {
  const r = o.rise || 0.19,
    g = o.go || 0.28,
    c = o.c || '#d8c2ae';
  for (let i = 0; i < n; i++) {
    const y = r * (i + 1),
      z = -g * i;
    out.span([-w / 2, o.thin ? y - 0.06 : 0, z - g - (o.thin ? 0.03 : 0)], [w / 2, y, z], { m: 'wall', c: tone(c, i % 2 ? 0.05 : -0.02), cap: tone(c, 0.18), s: o.s || 'stone', skip: o.thin ? '' : 'yz' }); // prettier-ignore
  }
  const L = hypot(g * n, r * n),
    a = atan2(r * n, g * n);
  for (const q of o.rail || '') {
    const x = (q === 'l' ? -1 : 1) * (w / 2 - 0.03);
    out.rod([x, r + 0.9, -g / 2], [x, r * n + 0.9, -g * (n - 0.5)], 0.022, {
      m: 'thin',
      c: o.iron || HUE.iron,
      s: null,
    });
    for (let i = 0; i < n; i += 2) out.rod([x, r * (i + 1), -g * (i + 0.5)], [x, r * (i + 1) + 0.9, -g * (i + 0.5)], 0.014, { m: 'thin', c: o.iron || HUE.iron, s: null, seg: 4 }); // prettier-ignore
    out.hardBox([x, (r * n) / 2 + 0.55, (-g * n) / 2], [0.05, 0.9, L], { pitch: a, s: 'metal', d: 1 });
  }
}
export { abs, min, sin, cos };
