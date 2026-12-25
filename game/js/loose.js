// Leaves, cloth, signs and anything else loose: the camera goes through them as if they were air, and while one of them covers the
// picture it fades, in one piece, like a post (veil.js draws that). Plain maths, no three.js: assets-src/inview.mjs measures it in node.
//
//   loose(phys)                          once for a place: finds the loose things
//   finder(phys, things)                 -> (x, y, z, reach) => the thing a drawn corner belongs to
//   covers(things, view, body, dt)       for every picture: how far each has to fade
import { smooth, clamp } from './util.js';
/** the older towns only have the names of their surfaces. In the new map every piece says for itself whether it is loose (map/core.js) */
const NAMES =
  /^(palm|plant|tree|olive|sheet|awning|tenda|canopy|umbrella|parasol|linen|laundry|washing|hung|dustsheet|tapestry|lantern|sign|hsign|wire|rope|bunting|flag|railing|fence|boombox)$/;
const DOT = 0.4; // a thing is kept as dots, one for every 40 cm of its skin
const key = (x, y, z) => ((x & 1023) << 20) | ((z & 1023) << 10) | (y & 1023); // a small number: it is asked a million times
/** corners of a collider and points between them, no further apart than a dot */
function skin(k) {
  const out = [],
    n = (l) => Math.max(1, Math.ceil(l / (DOT * 0.6)));
  if (k.t === 'tri') {
    const m = n(Math.max(Math.hypot(...k.e), Math.hypot(...k.f), Math.hypot(...k.e.map((v, i) => v - k.f[i]))));
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= m - i; j++)
        out.push([0, 1, 2].map((q) => [k.x + k.ax, k.y + k.ay, k.z + k.az][q] + (k.e[q] * i + k.f[q] * j) / m));
    return out;
  }
  const h =
      k.t === 'box' ? [k.hx, k.hy, k.hz] : k.t === 'rod' ? [k.rad, k.l, k.rad] : [k.rad, k.t === 'ball' ? k.rad : k.hy, k.rad], // prettier-ignore
    c = h.map((v) => n(v * 2)),
    U = k.t === 'rod' ? [k.ux, k.uy, k.uz] : null;
  for (let a = 0; a <= c[0]; a++)
    for (let b = 0; b <= c[1]; b++)
      for (let d = 0; d <= c[2]; d++) {
        const p = [(a / c[0]) * 2 - 1, (b / c[1]) * 2 - 1, (d / c[2]) * 2 - 1];
        if (!p.some((v) => Math.abs(v) === 1)) continue; // only the skin
        if (k.t === 'ball') {
          const l = Math.hypot(...p);
          for (let i = 0; i < 3; i++) p[i] /= l;
        } else if (k.t !== 'box') {
          const l = Math.max(1, Math.hypot(p[0], p[2]));
          p[0] /= l;
          p[2] /= l;
        }
        let [x, y, z] = p.map((v, i) => v * h[i]);
        if (U) {
          // thin next to its length, so only the length matters
          [x, y, z] = U.map((u) => u * y);
        } else if (k.r) {
          const r = k.r;
          [x, y, z] = [r[0] * x + r[3] * y + r[6] * z, r[1] * x + r[4] * y + r[7] * z, r[2] * x + r[5] * y + r[8] * z];
        }
        out.push([k.x + x, k.y + y, k.z + z]);
      }
  return out;
}
/** half the size of the box round a collider */
function half(k) {
  if (k.t === 'box' && k.r)
    return [0, 1, 2].map((i) => Math.abs(k.r[i]) * k.hx + Math.abs(k.r[3 + i]) * k.hy + Math.abs(k.r[6 + i]) * k.hz);
  return k.t === 'cyl' || k.t === 'cup' ? [k.rad, k.hy, k.rad] : [k.hx, k.hy, k.hz];
}
/** the loose things of a place, each made of the colliders that touch each other. The camera no longer minds them */
export function loose(phys) {
  const l = [],
    whole = new Map();
  for (const k of phys.cols) {
    if (!k.loose && NAMES.test(k.s)) k.loose = k.s;
    if (!k.loose) continue;
    k.thin = k.fades = true;
    // the triangles of one lump belong together anyway
    const id = k.whole || k,
      h = half(k),
      c = [k.x, k.y, k.z];
    let q = whole.get(id);
    if (!q) {
      whole.set(id, (q = { name: k.loose, cols: [], lo: [...c], hi: [...c], up: l.length }));
      // a net of wires over a whole street does not go in one piece, but in squares
      q.cell = k.s === 'wire' ? `${k.loose} ${Math.floor(k.x / 5)} ${Math.floor(k.z / 5)}` : k.loose;
      l.push(q);
    }
    q.cols.push(k);
    for (let i = 0; i < 3; i++) {
      q.lo[i] = Math.min(q.lo[i], c[i] - h[i]);
      q.hi[i] = Math.max(q.hi[i], c[i] + h[i]);
    }
  }
  const top = (i) => {
    while (l[i].up !== i) i = l[i].up = l[l[i].up].up;
    return i;
  };
  // what touches: looked up in squares of a metre
  const cells = new Map(),
    near = 0.06,
    touch = (a, b) => a.lo.every((v, q) => v < b.hi[q] + near && b.lo[q] < a.hi[q] + near);
  l.forEach((a, i) => {
    for (let x = Math.floor(a.lo[0]); x <= Math.floor(a.hi[0] + near); x++)
      for (let z = Math.floor(a.lo[2]); z <= Math.floor(a.hi[2] + near); z++) {
        const c = `${a.cell},${x},${z}`,
          o = cells.get(c) || cells.set(c, []).get(c);
        for (const j of o) if (top(i) !== top(j) && touch(a, l[j])) l[top(i)].up = top(j);
        o.push(i);
      }
  });
  const things = new Map();
  l.forEach((q, i) => {
    const t = top(i);
    if (!things.has(t)) things.set(t, { name: q.name, cols: [], w: 0, far: 9, loose: true });
    for (const k of q.cols) things.get(t).cols.push(k);
  });
  for (const t of things.values()) {
    const dots = new Map(); // x, y, z and how thick it is there: thin things cover less
    for (const k of t.cols) {
      const r = Math.min(DOT * 0.62, Math.max(0.03, k.t === 'tri' ? 1 : [...half(k)].sort((a, b) => a - b)[1] * 1.1));
      for (const p of skin(k)) {
        const c = key(Math.floor(p[0] / DOT), Math.floor(p[1] / DOT), Math.floor(p[2] / DOT));
        const d = dots.get(c) || dots.set(c, [0, 0, 0, 0, 0]).get(c);
        for (let i = 0; i < 3; i++) d[i] += p[i];
        d[3]++;
        d[4] = Math.max(d[4], k.t === 'rod' ? k.rad + 0.02 : r);
      }
    }
    t.dots = new Float32Array([...dots.values()].flatMap(([x, y, z, n, r]) => [x / n, y / n, z / n, r]));
    const c = [0, 1, 2].map((i) => {
      let lo = 1e9,
        hi = -1e9;
      for (let j = i; j < t.dots.length; j += 4) (lo = Math.min(lo, t.dots[j])), (hi = Math.max(hi, t.dots[j]));
      return (lo + hi) / 2;
    });
    [t.x, t.y, t.z] = c;
    t.R = 0;
    for (let j = 0; j < t.dots.length; j += 4)
      t.R = Math.max(t.R, Math.hypot(t.dots[j] - c[0], t.dots[j + 1] - c[1], t.dots[j + 2] - c[2]));
  }
  return [...things.values()];
}
/** gives a function: the thing nearest to a point, if it is within `reach` (at most half a metre), else null. A triangle belongs to the
 * thing nearest to its middle, if all its corners are near one (`whose`) */
export function finder(phys, things) {
  // Small cells, or every corner of the town is held against the two thousand leaves of an ivy. One set for each reach asked for
  const S = 0.25,
    grids = new Map(),
    grid = (reach) => {
      const cells = new Map();
      for (const t of things)
        for (const k of t.cols) {
          const h = half(k),
            [lo, hi] = [-1, 1].map((s) => [k.x, k.y, k.z].map((v, i) => Math.floor((v + s * (h[i] + reach)) / S)));
          for (let x = lo[0]; x <= hi[0]; x++)
            for (let y = lo[1]; y <= hi[1]; y++)
              for (let z = lo[2]; z <= hi[2]; z++) {
                const c = key(x, y, z),
                  l = cells.get(c);
                if (l) l.push(k, t);
                else cells.set(c, [k, t]);
              }
        }
      grids.set(reach, cells);
      return cells;
    };
  let near = 0;
  // leaves only need the nearest dot: a crown has hundreds of triangles in every metre, and a town a million corners to ask about
  const dots = new Map(),
    Q = 0.7;
  for (const t of things)
    for (let i = 0; i < t.dots.length; i += 4) {
      const [a, b, c] = [0, 1, 2].map((j) => t.dots[i + j]);
      for (let x = Math.floor(a - Q); x <= Math.floor(a + Q); x++)
        for (let y = Math.floor(b - Q); y <= Math.floor(b + Q); y++)
          for (let z = Math.floor(c - Q); z <= Math.floor(c + Q); z++) {
            const k = key(x, y, z);
            (dots.get(k) || dots.set(k, []).get(k)).push(a, b, c, t);
          }
    }
  const leaf = (x, y, z) => {
    const l = dots.get(key(Math.floor(x), Math.floor(y), Math.floor(z)));
    let best = Q * Q,
      who = null;
    if (l)
      for (let i = 0; i < l.length; i += 4) {
        const d = (x - l[i]) ** 2 + (y - l[i + 1]) ** 2 + (z - l[i + 2]) ** 2;
        if (d < best) (best = d), (who = l[i + 3]);
      }
    return who;
  };
  const find = (x, y, z, reach) => {
    if (reach > 0.3) return leaf(x, y, z);
    const l = (grids.get(reach) || grid(reach)).get(key(Math.floor(x / S), Math.floor(y / S), Math.floor(z / S)));
    let best = reach,
      who = null;
    if (l)
      for (let i = 0; i < l.length; i += 2) {
        const k = l[i],
          m = k.R + best;
        if ((x - k.x) ** 2 + (y - k.y) ** 2 + (z - k.z) ** 2 > m * m) continue; // too far to be nearer
        const d = phys._d(k, x, y, z);
        if (d < best) (best = d), (who = l[i + 1]);
      }
    near = best;
    return who;
  };
  find.own = (x, y, z, reach) => {
    const who = find(x, y, z, reach);
    return who && (reach > 0.3 || phys.near(x, y, z, 0, 'sight', true).d > near - 0.003) ? who : null;
  };
  return find;
}
/** the thing a triangle (nine numbers) belongs to, or null: also if it is part of the wall or the floor that the thing touches */
export function whose(find, t, reach) {
  for (let i = 0; i < 9; i += 3) if (!find(t[i], t[i + 1], t[i + 2], reach)) return null;
  return find.own((t[0] + t[3] + t[6]) / 3, (t[1] + t[4] + t[7]) / 3, (t[2] + t[5] + t[8]) / 3, reach);
}
const STAY = 0.5; // seconds
const [NX, NY] = [16, 10],
  marks = new Uint8Array(NX * NY),
  sum = new Uint8Array(NX * NY);
/** a post as dots */
function bar({ a, b, r }) {
  const n = Math.ceil(Math.hypot(...a.map((v, i) => b[i] - v)) / 0.2) + 1;
  return new Float32Array(
    Array.from({ length: n }, (_, j) => [
      ...a.map((v, i) => v + ((b[i] - v) * j) / (n - 1)),
      Math.max(0.02, r - 0.05),
    ]).flat(),
  );
}
/**
 * How far gone each loose thing is: on its way out or back for a moment, never half-way for long. It goes when it covers a few per cent of the middle half of the picture or an eighth of
 * all of it, and when it is between the camera and the player. Only what is closer than the player counts
 * Bars that are little by themselves may cover a lot together: then all of them go. posts: from lookPast(), which get `more`, for veils()
 * view: { x, y, z, yaw, pitch, fov }, body: [x, y, z]
 */
export function covers(things, view, body, dt, posts = []) {
  const out = [],
    cp = Math.cos(view.pitch),
    fx = Math.sin(view.yaw) * cp,
    fy = Math.sin(view.pitch),
    fz = Math.cos(view.yaw) * cp,
    rx = -Math.cos(view.yaw),
    rz = Math.sin(view.yaw),
    ux = -rz * fy,
    uy = rz * fx - rx * fz,
    uz = rx * fy,
    bx = body[0] - view.x,
    by = body[1] - view.y,
    bz = body[2] - view.z,
    b2 = bx * bx + by * by + bz * bz || 1,
    deep = Math.max(0.6, bx * fx + by * fy + bz * fz),
    H = Math.tan((view.fov * Math.PI) / 360),
    W = H * (16 / 9);
  sum.fill(0);
  for (const t of posts) t.dots ||= bar(t);
  for (const l of [things, posts])
    for (const t of l) {
      let to = 0;
      t.own = 0;
      if (l === things) t.far = 9;
      const dx = t.x - view.x,
        dy = t.y - view.y,
        dz = t.z - view.z;
      if (dx * dx + dy * dy + dz * dz < (t.R + deep + 1.5) ** 2) {
        marks.fill(0);
        let line = 0;
        for (let i = 0; i < t.dots.length; i += 4) {
          const x = t.dots[i] - view.x,
            y = t.dots[i + 1] - view.y,
            z = t.dots[i + 2] - view.z,
            r = t.dots[i + 3],
            s = x * fx + y * fy + z * fz;
          if (s < -r || s > deep) continue;
          const d2 = x * x + y * y + z * z,
            d = Math.sqrt(d2);
          if (l === things && d < t.far) t.far = d;
          if (d < r + 0.1) line = 1; // the camera is in it
          // between the camera and the body
          const u = clamp((x * bx + y * by + z * bz) / b2);
          if (u < 0.92) line = Math.max(line, smooth(0.4, 0.2, Math.hypot(x - bx * u, y - by * u, z - bz * u) - r));
          // the part of the picture behind this dot
          const q = Math.max(s, 0.15),
            a = (x * rx + z * rz) / q / W,
            b = (x * ux + y * uy + z * uz) / q / H,
            e = r / Math.max(q, r) / W,
            g = r / Math.max(q, r) / H;
          // right in front of the lens even an aerial is a bar across the whole picture
          if (s > 0 && Math.abs(a) < 1 + e && Math.abs(b) < 1 + g) line = Math.max(line, smooth(0.55, 0.4, d - r));
          const x0 = Math.max(0, Math.round(((a - e + 1) / 2) * NX)),
            x1 = Math.min(NX, Math.round(((a + e + 1) / 2) * NX)),
            y0 = Math.max(0, Math.round(((b - g + 1) / 2) * NY)),
            y1 = Math.min(NY, Math.round(((b + g + 1) / 2) * NY));
          for (let j = y0; j < y1; j++) for (let k = x0; k < x1; k++) marks[j * NX + k] = 1;
        }
        let all = 0,
          mid = 0;
        for (let j = 0; j < NY; j++)
          for (let k = 0; k < NX; k++)
            if (marks[j * NX + k]) {
              all++;
              if (k >= NX / 4 && k < NX * 0.75 && j >= NY / 4 && j < NY * 0.75) mid++, (sum[j * NX + k] = 1);
            }
        const n = NX * NY;
        t.own = (mid * 4) / n;
        to = Math.max(line, smooth(0.03, 0.09, (mid * 4) / n), smooth(0.08, 0.16, all / n));
      }
      t.to = to;
    }
  const all = (sum.reduce((a, b) => a + b, 0) * 4) / (NX * NY),
    row = smooth(0.08, 0.14, all);
  for (const t of posts) t.more = t.own ? row : 0;
  for (const t of things) {
    // all there or not at all: something half gone hangs in front of the lens and is more in the way than before. It comes back later
    // than it goes, and stays away a moment, so a railing you walk along does not blink
    const over = (t.own ? Math.max(t.to, row) : t.to) > (t.out ? 0.12 : 0.35);
    t.stay = over ? STAY : Math.max(0, (t.stay || 0) - dt);
    t.out = t.stay > 0;
    const to = t.out ? 1 : 0;
    if (!to && t.w < 0.01) {
      t.w = 0;
      continue;
    }
    t.w += (to - t.w) * (1 - Math.exp(-dt * 11));
    out.push(t);
  }
  return out.sort((a, b) => b.w - a.w).slice(0, 10);
}
