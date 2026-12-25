// Cats and gulls. A cat follows your ball with its eyes. A gull sits on its post until you, or a ball, come too close, flies a round, and
// comes back when the coast is clear. Where they are: doc.cats, doc.gulls and doc.flock in the map document.
// A cat is solid and never leaves its place, so it is the same for everybody online; only its head, its back and its tail move, for the eye.
// A gull is always gone before anything can touch it, so nothing in the game depends on it.
// After animals.js of the other half of the team, drawn anew: big plain shapes.
import { tone, lin } from './shape.js';
import { clamp, smooth, damp, angleDiff, TAU } from '../util.js';
import { sfx } from '../audio.js';
import * as exact from '../sim/dmath.js'; // the same to the last bit in every browser
const { PI, max, min, abs, floor } = Math,
  { sin, cos, atan2, hypot } = exact,
  INK = '#2b2547',
  AHEAD = [0, PI / 2, 0]; // a lathe that lies along +z
const P = (c, o) => ({ m: 'prop', c, s: null, ...o });
const none = { size: [0.4, 0.5, 0.4], surf: 'livecat' };
// ---------- round things ----------
/** a smooth skin over f(u, v) -> [x, y, z], u and v from 0 to 1. Its light is worked out from the shape itself, so nothing has corners */
const skin = (out, f, nu, nv, c, o = {}) => {
  const g = out.mesh({ m: 'prop', s: null }),
    e = 1e-3,
    cc = lin(c),
    v = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        w = min(0.998, max(0.002, j / nv)),
        p = f(u, j / nv),
        a = f(u + e, w).map((q, k) => q - f(u - e, w)[k]),
        b = f(u, w + e).map((q, k) => q - f(u, w - e)[k]),
        n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        l = (hypot(...n) || 1) * (o.flip ? -1 : 1);
      v.push(out.vert(g, out.P(...p), out.N(...n.map((q) => q / l)), cc));
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + 1,
        d = a + nu + 1,
        q = o.flip ? [a, d + 1, b, a, d, d + 1] : [a, b, d + 1, a, d + 1, d];
      g.i.push(...q.map((k) => v[k]));
    }
};
/** a rounded lump: an egg with half sizes r and a squareness k. dir(t, e): the point at the angle t round it and e down from its top */
const lump = ([x, y, z], [rx, ry, rz], k = 1) => {
  const p = (v) => Math.sign(v) * exact.pow(abs(v), k);
  return (t, e, up = 0) => {
    const m = [p(sin(e)) * p(sin(t)), p(cos(e)), p(sin(e)) * p(cos(t))];
    return [x + m[0] * (rx + up), y + m[1] * (ry + up), z + m[2] * (rz + up)];
  };
};
const whole = (out, S, c, nu = 28, nv = 18) => skin(out, (u, v) => S(u * TAU, PI * (1 - v)), nu, nv, c);
/** a painted shape on a lump: a disc round (t, e), half sizes a and b in angles, turned by r. cut: how much is missing at the top */
const spot = (out, S, t, e, a, b, c, up = 0.002, r = 0, cut = 0) =>
  skin(
    out,
    (u, v) => {
      const n = u * TAU,
        x = sin(n) * a * v,
        y = max(-1, min(1 - cut * 2, cos(n) * v)) * b;
      return S(t + x * cos(r) - y * sin(r), e - y * cos(r) - x * sin(r), up);
    },
    22,
    4,
    c,
  );
/** a painted stripe on a lump, thick in the middle, from one (t, e) to another */
const stripe = (out, S, a, b, w, c, up = 0.002) => {
  const dt = b[0] - a[0],
    de = b[1] - a[1],
    l = hypot(dt, de);
  skin(
    out,
    (u, v) => {
      const k = (v - 0.5) * 2 * w * exact.pow(sin(PI * min(1, 0.12 + u * 0.88)), 0.7);
      return S(a[0] + dt * u + (de / l) * k, a[1] + de * u - (dt / l) * k, up);
    },
    10,
    2,
    c,
  );
};
/** a soft bar through points, round at its end */
const soft = (out, pts, r, c, tip, nu = 12) => {
  const n = pts.length - 1,
    at = (v) => {
      const q = min(n - 1e-6, max(0, v * n)),
        i = floor(q),
        t = q - i,
        P4 = [-1, 0, 1, 2].map((k) => pts[min(n, max(0, i + k))]);
      return [0, 1, 2].map((k) => {
        const [a, b, d, e] = P4.map((p) => p[k]);
        return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a)));
      });
    },
    f = (u, v) => {
      const p = at(v),
        q = at(v + 0.02).map((k, i) => k - at(v - 0.02)[i]),
        l = hypot(...q) || 1,
        d = q.map((k) => k / l),
        s = hypot(d[1], d[2]) > 0.2 ? [0, -d[2], d[1]] : [d[2], 0, -d[0]],
        m = hypot(...s) || 1,
        a = s.map((k) => k / m),
        b = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]],
        w = r * Math.sqrt(max(0, 1 - exact.sq(max(0, (v - 0.93) / 0.07)))),
        n = u * TAU;
      return p.map((k, i) => k + (a[i] * cos(n) + b[i] * sin(n)) * w);
    },
    cut = tip ? 0.72 : 1;
  skin(out, (u, v) => f(u, v * cut), nu, 20, c, { flip: true });
  if (tip) skin(out, (u, v) => f(u, cut + v * (1 - cut)), nu, 10, tip, { flip: true });
};
/** the body of a cat that sits: wide hips behind, a round back, a narrow chest in front */
const sitting = (t, e, up = 0) => {
  const y = (1 - cos(e)) / 2, // 0 at the top, 1 at the floor
    k = 1 - y,
    r = exact.pow(sin(e), 0.62),
    X = 0.082 + 0.066 * smooth(0, 0.75, y),
    Z = 0.075 + 0.082 * smooth(0, 0.8, y);
  return [
    sin(t) * r * (X + up),
    max(0, 0.36 * k + (e < 1 ? up : 0)),
    0.055 - 0.085 * exact.pow(y, 0.8) + cos(t) * r * (Z + up),
  ];
};
const lying = lump([0, 0.088, -0.02], [0.142, 0.092, 0.215], 0.82);
/** a stripe over the back of a cat that lies: from one side, over the top, to the other. z: how far along the back */
const band = (out, z, c) =>
  skin(
    out,
    (u, v) => {
      const a = (u - 0.5) * 2.1,
        k = z + (v - 0.5) * 0.17 * cos(a * 1.35),
        t = exact.pow(Math.sqrt(max(0, 1 - exact.pow(abs(k), 2.4))), 0.85);
      return [
        sin(a) * 0.1445 * t,
        0.088 + Math.sign(cos(a)) * exact.pow(abs(cos(a)), 0.82) * 0.0945 * t,
        -0.02 + k * 0.215,
      ];
    },
    18,
    2,
    c,
    { flip: true },
  );
export const ANIMALS = {
  catbody: {
    label: 'Cat',
    defaults: { ...none, color: '#ff9a45', color2: '#fff1d6', dark: '#c8452f' },
    options: {
      color: ['#ff9a45', 'color', 'Fur'],
      color2: ['#fff1d6', 'color', 'Chest'],
      dark: ['#c8452f', 'color', 'Stripes'],
    },
    build(it, out) {
      const { color: c, color2: w, dark: d } = it;
      if (it.loaf) {
        whole(out, lying, c, 32, 18);
        spot(out, lying, 0, 1.72, 0.62, 0.5, w);
        if (d) for (const t of [-0.55, -0.15, 0.25, 0.65]) band(out, t, d);
        return;
      }
      whole(out, sitting, c, 32, 22);
      spot(out, sitting, 0, 1.45, 0.62, 0.95, w, 0.003);
      for (const q of [-1, 1]) {
        // a hind leg folded at the side, a front leg straight down, and two paws
        const hip = lump([q * 0.098, 0.078, -0.005], [0.058, 0.082, 0.1], 0.9);
        whole(out, hip, c, 18, 12);
        soft(
          out,
          [
            [q * 0.052, 0.2, 0.075],
            [q * 0.052, 0.12, 0.112],
            [q * 0.05, 0.01, 0.118],
          ],
          0.034,
          it.socks || c,
        );
        whole(out, lump([q * 0.05, 0.026, 0.14], [0.038, 0.027, 0.046]), w, 14, 8);
        whole(out, lump([q * 0.108, 0.022, 0.075], [0.036, 0.024, 0.05]), w, 14, 8);
        if (d)
          for (const e of [0.95, 1.3, 1.65]) stripe(out, sitting, [q * 1.35, e + 0.05], [q * 2.85, e - 0.08], 0.075, d);
      }
      if (it.collar)
        skin(
          out,
          (u, v) => {
            const n = u * TAU,
              m = (v - 0.5) * PI,
              r = 0.083 + 0.013 * cos(m);
            return [sin(n) * r, 0.318 + 0.015 * sin(m), 0.048 + cos(n) * r];
          },
          24,
          6,
          it.collar,
        ),
          whole(out, lump([0, 0.297, 0.148], [0.02, 0.02, 0.01]), '#ffc93f', 12, 8);
    },
  },
  cathead: {
    label: "Cat's head",
    defaults: { ...none, color: '#ff9a45', color2: '#fff1d6', dark: '#c8452f', eye: '#ffd23f' },
    options: {},
    build(it, out) {
      const { color: c, color2: w, dark: d } = it,
        H = lump([0, 0.1, 0.015], [0.152, 0.112, 0.112], 0.86);
      whole(out, H, c, 34, 22);
      for (const q of [-1, 1]) {
        // ears: short, wide at the foot, as far apart as the head allows
        const ear = (u, v, k = 1, z = 0) => {
          const n = u * TAU,
            r = exact.pow(1 - exact.pow(v, 1.5), 0.75) * k;
          return [
            q * (0.094 + 0.03 * v) + sin(n) * 0.052 * r,
            0.158 + v * 0.088 * k + (1 - k) * 0.03,
            0.012 + z + cos(n) * 0.024 * r,
          ];
        };
        skin(out, (u, v) => ear(u, v), 18, 8, it.ear || c);
        skin(out, (u, v) => ear(u, v, 0.66, 0.012), 14, 6, '#e8808f');
        spot(out, H, q * 0.5, 1.42, 0.29, 0.32, INK, 0.002);
        spot(out, H, q * 0.5, 1.42, 0.245, 0.27, it.eye, 0.0035, 0, 0.12);
        spot(out, H, q * 0.44, 1.42, 0.085, 0.21, INK, 0.005, 0, 0.1);
        if (d) {
          for (const e of [1.5, 1.85]) stripe(out, H, [q * 2.0, e], [q * 1.15, e + 0.1], 0.07, d);
          stripe(out, H, [q * 0.36, 0.3], [q * 0.27, 0.86], 0.075, d);
        }
      }
      if (d) stripe(out, H, [0, 0.24], [0, 0.95], 0.085, d);
      if (it.blaze) spot(out, H, 0, 1.1, 0.17, 0.75, w, 0.0015);
      const M = lump([0, 0.062, 0.098], [0.062, 0.038, 0.044], 0.92);
      whole(out, M, w, 22, 14);
      whole(out, lump([0, 0.09, 0.137], [0.019, 0.012, 0.011]), '#d8506a', 12, 8);
      stripe(out, M, [0, 1.35], [0, 1.85], 0.045, INK, 0.0015);
      for (const q of [-1, 1]) stripe(out, M, [0, 1.8], [q * 0.55, 2.0], 0.06, INK, 0.0015);
      if (it.helmet) {
        const B = lump([0, 0.176, 0.012], [0.098, 0.082, 0.1], 0.95);
        skin(out, (u, v) => B(u * TAU, (PI / 2) * (1 - v * 0.999) + 0.05), 26, 10, it.helmet);
        skin(
          out,
          (u, v) => {
            const n = u * TAU,
              m = v * TAU,
              r = 0.105 + 0.014 * cos(m) + 0.018 * max(0, cos(n));
            return [sin(n) * r, 0.18 + 0.008 * sin(m), 0.012 + cos(n) * r];
          },
          26,
          8,
          tone(it.helmet, 0.25),
        );
        soft(
          out,
          [
            [0, 0.19, 0.115],
            [0, 0.245, 0.07],
            [0, 0.264, 0.01],
            [0, 0.24, -0.06],
            [0, 0.19, -0.09],
          ],
          0.014,
          tone(it.helmet, 0.25),
        );
      }
    },
  },
  cattail: {
    label: "Cat's tail",
    defaults: { ...none, color: '#ff9a45', color2: '#fff1d6' },
    options: {},
    build(it, out) {
      const L = it.loaf
        ? [
            [0, 0.04, 0.06],
            [0.05, 0.036, -0.04],
            [0.15, 0.034, -0.03],
            [0.185, 0.034, 0.08],
            [0.18, 0.036, 0.2],
          ]
        : [
            [0, 0.05, 0.05],
            [0.04, 0.035, -0.06],
            [0.13, 0.04, -0.1],
            [0.205, 0.09, -0.08],
            [0.225, 0.18, -0.06],
            [0.195, 0.255, -0.05],
            [0.225, 0.32, -0.05],
          ];
      soft(out, L, 0.027, it.color, it.tip || it.color2);
    },
  },
  gullbody: {
    label: 'Gull',
    defaults: { ...none, color: '#fff6e4' },
    options: {},
    build(it, out) {
      const w = it.color;
      out.lathe(
        [0, 0.17, 0],
        [
          [0, -0.24, INK],
          [0.035, -0.2, '#a9b4c8'],
          [0.085, -0.03, '#a9b4c8'],
          [0.095, 0.05, w],
          [0.07, 0.13, w],
          [0, 0.17],
        ],
        P(w, { tilt: AHEAD, seg: 14 }),
      );
      out.rod([0, 0.2, 0.09], [0, 0.29, 0.13], 0.052, P(w, { seg: 10, r2: 0.045 }));
      out.ball([0, 0.31, 0.135], 0.058, P(w, { seg: 12, rings: 8 }));
      out.lathe(
        [0, 0.3, 0.18],
        [
          [0.022, 0],
          [0.018, 0.05],
          [0, 0.095],
        ],
        P('#ff9a2e', { tilt: AHEAD, seg: 8 }),
      );
      for (const q of [-1, 1]) {
        out.ball([q * 0.05, 0.325, 0.16], 0.011, P(INK, { seg: 6, rings: 4 }));
        out.rod([q * 0.035, 0.1, 0.01], [q * 0.035, 0, 0.015], 0.011, P('#ff9a2e', { seg: 5 }));
      }
    },
  },
  gullwing: {
    label: "Gull's wing",
    defaults: { ...none, color: '#a9b4c8', q: 1 },
    options: {},
    build(it, out) {
      const k = it.q,
        L = (pts, c) => {
          const p = pts.map(([x, y, z]) => [x * k, y, z]);
          out.poly(k > 0 ? p : p.reverse(), P(c, { two: 1, back: '#fff6e4' }));
        };
      L(
        [
          [0, 0, 0.09],
          [0.26, 0.045, 0.11],
          [0.26, 0.045, -0.05],
          [0, 0, -0.1],
        ],
        it.color,
      );
      L(
        [
          [0.26, 0.045, 0.11],
          [0.46, 0.03, 0.04],
          [0.44, 0.03, -0.05],
          [0.26, 0.045, -0.05],
        ],
        it.color,
      );
      L(
        [
          [0.46, 0.03, 0.04],
          [0.62, 0, -0.07],
          [0.44, 0.03, -0.05],
        ],
        INK,
      );
    },
  },
  /** one of the flock far out: two wings and a line between them */
  gullfar: {
    label: 'Gull far away',
    defaults: { ...none, color: '#fff6e4' },
    options: {},
    build(it, out) {
      for (const q of [-1, 1]) {
        const w = (P0, c) => {
          const p = P0.map(([x, y, z]) => [x * q, y, z]);
          out.poly(q > 0 ? p : p.reverse(), P(c, { two: 1, back: c }));
        };
        w(
          [
            [0, 0, 0.16],
            [0.4, 0.12, 0.1],
            [0.4, 0.12, -0.04],
            [0, 0, -0.2],
          ],
          it.color,
        );
        w(
          [
            [0.4, 0.12, 0.1],
            [0.85, 0, -0.12],
            [0.4, 0.12, -0.04],
          ],
          INK,
        );
      }
    },
  },
};
/** what a ball hits: one drum for each cat. Also puts the cats and gulls down on whatever is under them */
export function solidCats(phys, doc) {
  phys.surf.livecat = { label: 'a cat', mat: 'cloth', call: false, risk: 4 };
  const down = ([x, y, z]) => [x, phys.ground(x, y + 0.3, z, 0, 'crew'), z];
  doc.live = { cats: (doc.cats || []).map((d) => down(d.at)), gulls: (doc.gulls || []).map(down) };
  for (const [i, d] of (doc.cats || []).entries()) {
    const [x, y, z] = doc.live.cats[i],
      h = d.loaf ? 0.17 : 0.27;
    phys.add({ t: 'cyl', s: 'livecat', c: [x, y + h, z], r: d.loaf ? 0.2 : 0.165, h });
  }
}
/** draw them, and let them live: world.live(game, dt) is called in every picture */
export function dressAnimals(world, doc, model, { rope, lane } = {}) {
  const cats = (doc.cats || []).map((d, i) => {
      const o = { ...d, at: undefined, color: d.col[0], color2: d.col[1], dark: d.col[2] || null },
        root = model({ kind: 'catbody', ...o, at: [0, 0, 0] }),
        head = model({ kind: 'cathead', ...o, at: [0, 0, 0] }),
        tail = model({ kind: 'cattail', ...o, at: [0, 0, 0] });
      head.position.set(0, d.loaf ? 0.115 : 0.29, d.loaf ? 0.165 : 0.055);
      tail.position.set(0, 0, d.loaf ? -0.18 : -0.13);
      root.add(head, tail);
      root.position.set(...doc.live.cats[i]);
      root.rotation.y = d.yaw || 0;
      root.name = 'cat ' + i;
      world.g.add(root);
      return { d, root, head, tail, at: doc.live.cats[i], t: i * 2.3, turn: 0, nod: 0, low: 0 };
    }),
    gulls = (doc.gulls || []).map((_, i) => {
      const root = model({ kind: 'gullbody' }),
        wings = [1, -1].map((q) => {
          const w = model({ kind: 'gullwing', q });
          w.position.set(q * 0.06, 0.21, 0.02);
          root.add(w);
          return w;
        });
      root.position.set(...doc.live.gulls[i]);
      root.scale.setScalar(1.2);
      root.name = 'gull ' + i;
      world.g.add(root);
      return { root, wings, at: doc.live.gulls[i], t: i * 2.7, away: 0, i, yaw: 2.2 + i * 1.9, from: 0 };
    }),
    F = doc.flock,
    far = Array.from({ length: F?.n || 0 }, () => {
      const m = model({ kind: 'gullfar' });
      for (const q of m.children) q.castShadow = q.receiveShadow = false;
      m.scale.setScalar(1.5);
      world.g.add(m);
      return m;
    });
  let clock = 0,
    ring = 0,
    honk = 0;
  /** the ball a cat would rather have: the nearest one in the air. Or you, when you come close */
  const sees = (g, [x, y, z]) => {
    let best = 12,
      o = null;
    for (const k of g.kids) {
      const s = k.sim;
      if (!s || (k.st !== 'fly' && k.st !== 'loose')) continue;
      const l = hypot(s.x - x, s.y - y, s.z - z);
      if (l < best) (best = l), (o = [s.x, s.y, s.z]);
    }
    const p = g.me.a.pos;
    if (!o && hypot(p.x - x, p.z - z) < 5 && abs(p.y - y) < 4) o = [p.x, p.y + 1.4, p.z];
    return { o, near: best };
  };
  const cat = (c, g, dt) => {
    const { o, near } = sees(g, c.at);
    c.t += dt;
    let y = sin(c.t * 0.31) * 0.5,
      x = 0;
    if (o) {
      y = clamp(angleDiff(c.d.yaw || 0, atan2(o[0] - c.at[0], o[2] - c.at[2])), -1.4, 1.4);
      x = clamp(-atan2(o[1] - c.at[1] - 0.4, hypot(o[0] - c.at[0], o[2] - c.at[2])) * 0.8, -0.8, 0.4);
    }
    c.turn = damp(c.turn, y, o ? 11 : 3, dt);
    c.nod = damp(c.nod, x, o ? 11 : 3, dt);
    c.head.rotation.set(c.nod, c.turn, 0, 'YXZ');
    c.low = damp(c.low, near < 1.2 ? 1 : 0, 14, dt); // it makes itself small when a ball comes close
    c.root.scale.y = 1 - 0.2 * c.low;
    c.tail.rotation.y = sin(c.t * (o ? 5 : 1.1)) * (o ? 0.4 : 0.22);
  };
  const gull = (b, g, dt) => {
    const { root: r, at: a } = b;
    b.t += dt;
    const close = (x, y, z, d) => hypot(x - a[0], y - a[1] - 0.2, z - a[2]) < d;
    const scared = g.kids.some((k) => {
      const p = k.a.pos,
        s = k.sim;
      if (close(p.x, p.y, p.z, 2.8)) return true;
      if (!s || (k.st !== 'fly' && k.st !== 'loose')) return false;
      // where the ball will be in the next 0.4 s
      for (let t = 0; t < 0.45; t += 0.1) if (close(s.x + s.vx * t, s.y + s.vy * t, s.z + s.vz * t, 1.3)) return true;
      return false;
    });
    if (!b.away) {
      b.wings.forEach((w, k) => {
        w.rotation.set(0, (k ? -1 : 1) * 1.42, (k ? 1 : -1) * 0.5);
        w.scale.set(0.55, 1, 0.8);
      });
      r.rotation.set(0, b.yaw + (sin(b.t * 0.4) > 0.55 ? 0.5 * sin(b.t * 0.9) : 0), 0);
      if (!scared) return;
      b.away = 0.001;
      b.from = b.t * 1.7;
    }
    b.away += dt;
    const T = 15 + b.i * 1.5;
    if (b.away >= T) {
      if (scared)
        b.away = T * 0.55; // somebody is still there: another round
      else {
        b.away = 0;
        r.position.set(...a);
        return;
      }
    }
    const w = b.away / T,
      k = smooth(0, 0.14, w) * (1 - smooth(0.84, 1, w)),
      n = b.from + w * TAU * 2,
      R = 7 + b.i,
      x = a[0] + (cos(n) * R + 6) * k,
      y = a[1] + (6 + b.i * 0.6 + sin(n * 1.3) * 0.9) * smooth(0, 0.07, w) * (1 - smooth(0.88, 1, w)),
      z = a[2] + (sin(n) * R + 11) * k,
      dx = x - r.position.x,
      dz = z - r.position.z;
    if (hypot(dx, dz) > 1e-4) r.rotation.y += angleDiff(r.rotation.y, atan2(dx, dz)) * min(1, dt * 6);
    r.rotation.z = 0.3 * k;
    r.position.set(x, y, z);
    const busy = w < 0.2 || w > 0.85,
      flap = sin(b.t * (busy ? 19 : 11)) * (busy || sin(b.t * 0.9) > 0 ? 0.6 : 0.07);
    b.wings.forEach((q, j) => {
      q.rotation.set(0, 0, (j ? -1 : 1) * (flap + 0.12));
      q.scale.set(1.1, 1, 1);
    });
  };
  const where = (i, t) => {
    const a = t * (0.16 + (i % 4) * 0.02) * (i % 3 ? 1 : -1) + i * 2.4,
      r = F.r + (i % 5) * 4;
    return [
      F.at[0] + cos(a) * r + sin(a * 2.1 + i) * 3,
      F.at[1] + (i % 4) * 2 + sin(a * 1.7 + i) * 1.8,
      F.at[2] + sin(a) * r * 0.8,
    ];
  };
  world.live = (g, dt) => {
    if (!(dt > 0)) return;
    clock += dt;
    for (const c of cats) cat(c, g, dt);
    for (const b of gulls) gull(b, g, dt);
    far.forEach((m, i) => {
      const [x, y, z] = where(i, clock);
      m.position.set(x, y, z);
      m.lookAt(...where(i, clock + 0.3));
      m.scale.y = 1.5 + sin(clock * 7 + i) * clamp(sin(clock * 0.6 + i * 2) * 2) * 2.2;
    });
    // the funicular rings while it has to wait
    ring = max(0, ring - dt);
    if (rope && rope.go < 0.5 && !ring) {
      const p = g.me.a.pos,
        c = world.car.position;
      sfx.ding(hypot(c.x - p.x, c.y - p.y, c.z - p.z));
      ring = 2.8;
    }
    // and the driver of the 802 honks, until the lane is free
    honk = max(0, honk - dt);
    if (lane?.held && !honk) {
      const p = g.me.a.pos,
        b = world.bus.position;
      sfx.honk(hypot(b.x - p.x, b.z - p.z));
      honk = 2.2 + Math.random() * 1.6;
    }
  };
}
