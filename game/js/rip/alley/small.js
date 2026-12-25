// Small things that stand about: planters in old tins, bicycles, lemonade crates. Called by the fronts and by things.js. Pure.
import { C } from './look.js';
import { tone } from './wood.js';
const { PI, sin, cos } = Math;
const TINS = ['#6f8fc0', C.red, C.butter, '#5aa79a', '#c98a63'];
/** a plant in something that once held something else. k: size, y: what it stands on. kinds: tin, geranium, fern, bamboo */
export function planter(out, x, z, k = 1, kind = 'tin', y = 0) {
  const n = Math.abs(Math.round(out.P(x, 0, z)[0] * 7 + out.P(x, 0, z)[2] * 13)),
    r = 0.15 * k,
    h = 0.27 * k,
    c = kind === 'geranium' ? '#c9603f' : TINS[n % 5],
    s = k > 0.75 && !y ? 'stone' : null;
  if (kind === 'geranium')
    out.lathe([x, y, z], [[r * 0.7, 0], [r, h * 0.8], [r * 1.12, h * 0.8], [r * 1.12, h], [r * 0.9, h], [0, h * 0.94, '#5a3040']], { m: 'wall', c, s, seg: 12, as: 'cyl' }); // prettier-ignore
  else {
    out.lathe([x, y, z], [[r, 0], [r, h * 0.36], [r, h * 0.36, tone(c, 0.4)], [r, h * 0.7], [r, h * 0.7, c], [r, h], [r * 0.9, h, '#5a3040'], [0, h * 0.95]], { m: 'wall', c, s, seg: 12, as: 'cyl' }); // prettier-ignore
  }
  const q = { s: null, d: 1, seed: n + 1, dabs: 6 };
  if (kind === 'bamboo') {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.5,
        H = (1.0 + ((i * 3) % 4) * 0.16) * k,
        u = [cos(a) * 0.07 * k, sin(a) * 0.07 * k],
        e = [x + u[0] * 2.6, y + h + H, z + u[1] * 2.6];
      out.rod([x + u[0], y + h * 0.9, z + u[1]], e, 0.011 * k, { m: 'thin', c: '#8a9a4a', s: null, seg: 4 });
      for (let j = 0; j < 7; j++) {
        const t = 0.45 + j * 0.09,
          b = a + j * 2.2,
          P = [x + u[0] * (1 + 1.6 * t), y + h + H * t, z + u[1] * (1 + 1.6 * t)],
          L = 0.21 * k;
        out.poly([P, [P[0] + cos(b) * L * 0.5 - sin(b) * 0.022, P[1] + 0.02, P[2] + sin(b) * L * 0.5 + cos(b) * 0.022], [P[0] + cos(b) * L, P[1] - 0.06 * k, P[2] + sin(b) * L], [P[0] + cos(b) * L * 0.5 + sin(b) * 0.022, P[1] + 0.02, P[2] + sin(b) * L * 0.5 - cos(b) * 0.022]], { m: 'leaf', c: j % 2 ? '#7f9a48' : '#97ab52', s: null, two: 1 }); // prettier-ignore
      }
    }
    return;
  }
  if (kind === 'fern') {
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + n,
        l = (0.24 + (i % 3) * 0.06) * k,
        t = (0.2 + (i % 4) * 0.07) * k,
        w = 0.035 * k,
        u = [cos(a), sin(a)],
        p = (d, up, s) => [x + u[0] * d - u[1] * s, y + h + up, z + u[1] * d + u[0] * s],
        o = { m: 'leaf', c: i % 2 ? '#6f8f45' : '#86a44e', s: null, two: 1 };
      out.poly([p(0, 0, -w * 0.4), p(l * 0.55, t, -w), p(l * 0.55, t, w), p(0, 0, w * 0.4)], o);
      out.poly([p(l * 0.55, t, -w), p(l, t * 0.86, 0), p(l * 0.55, t, w)], { ...o, c: tone(o.c, 0.12) });
    }
    return;
  }
  const bloom = kind === 'geranium' ? [C.red, C.pink, '#ff8f5e'][n % 3] : [C.butter, C.cream, C.pink, '#b9a5e8'][n % 4];
  out.leaves([x, y + h + 0.13 * k, z], 0.2 * k, { c: '#6f8f45', bloom, tufts: 7, ...q });
  out.leaves([x + 0.05 * k, y + h + 0.27 * k, z + 0.03 * k], 0.13 * k, {
    c: '#86a44e',
    bloom,
    tufts: 5,
    seg: 7,
    rings: 4,
    ...q,
  });
}
/** a shopping bicycle with a basket. It stands along x, its front wheel to the right, leaning a little back to the wall */
export function bicycle(out, x, z, o = {}) {
  const c = o.c || C.red,
    N = C.navy,
    M = '#8a8fb5';
  out.in(x, 0, z, o.yaw || 0, (b) => {
    const L = o.lean ?? 0.02,
      p = (u, v, w = 0) => [u, v, w - v * L],
      rod = (a, d, r, k, e = 0, f = 0) => b.rod(p(...a, e), p(...d, f), r, { m: 'wall', c: k, s: null, seg: 6 });
    for (const u of [-0.53, 0.53]) {
      const R = 0.31,
        n = 20;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI,
          d = ((i + 1) / n) * 2 * PI;
        b.rod(p(u + cos(a) * R, 0.33 + sin(a) * R), p(u + cos(d) * R, 0.33 + sin(d) * R), 0.021, { m: 'wall', c: N, s: null, seg: 5, open: 1 }); // prettier-ignore
      }
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 4 + 0.3;
        b.rod(p(u - cos(a) * R, 0.33 - sin(a) * R), p(u + cos(a) * R, 0.33 + sin(a) * R), 0.004, { m: 'thin', c: '#d9d2e2', s: null, seg: 3 }); // prettier-ignore
      }
      rod([u, 0.33], [u, 0.33], 0.04, M, -0.05, 0.05);
      // mudguard
      for (let i = 0; i < 6; i++) {
        const a = 0.5 + i * 0.36,
          d = a + 0.36,
          q = (t, e) => p(u + cos(t) * 0.355, 0.33 + sin(t) * 0.355, e);
        b.poly([q(a, 0.035), q(a, -0.035), q(d, -0.035), q(d, 0.035)], { m: 'wall', c, s: null, two: 1 });
      }
    }
    rod([-0.53, 0.33], [-0.08, 0.3], 0.016, c); // chain stay
    rod([-0.53, 0.33], [-0.22, 0.72], 0.013, c);
    rod([-0.08, 0.3], [-0.25, 0.86], 0.02, c); // seat post
    rod([-0.08, 0.3], [0.36, 0.62], 0.025, c);
    rod([-0.18, 0.52], [0.35, 0.72], 0.02, c);
    rod([0.53, 0.33], [0.33, 0.95], 0.02, c); // fork
    rod([0.33, 0.95], [0.3, 1.0], 0.014, M, -0.24, 0.24);
    for (const e of [-0.24, 0.24]) rod([0.3, 1.0], [0.18, 0.99], 0.021, N, e, e * 1.05);
    b.box(p(-0.27, 0.89), [0.25, 0.06, 0.16], { m: 'wall', c: '#7a4a3c', s: null });
    rod([-0.08, 0.3], [-0.03, 0.16], 0.012, M, 0.07, 0.07);
    b.box(p(-0.03, 0.15, 0.1), [0.1, 0.025, 0.07], { m: 'wall', c: N, s: null });
    // the basket, wider at its top
    const y0 = 0.72,
      y1 = 0.96,
      B = (u, v, e) => p(u, v, e),
      a = [[0.5, y0, -0.12], [0.74, y0, -0.12], [0.74, y0, 0.12], [0.5, y0, 0.12]], // prettier-ignore
      t = [[0.46, y1, -0.17], [0.82, y1, -0.17], [0.82, y1, 0.17], [0.46, y1, 0.17]]; // prettier-ignore
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      b.poly([B(...a[j]), B(...a[i]), B(...t[i]), B(...t[j])], { m: 'wall', c: i % 2 ? '#d99a56' : '#c4803f', s: null, two: 1, back: '#8a5038' }); // prettier-ignore
    }
    b.poly(a.map((q) => B(...q)).reverse(), { m: 'wall', c: '#8a5038', s: null, two: 1 });
    rod([-0.53, 0.33], [-0.62, 0.02], 0.012, M, 0.05, 0.16);
    b.box(p(-0.6, 0.69), [0.34, 0.025, 0.13], { m: 'wall', c: M, s: null });
    b.hardBox([0.02, 0.45, -0.02], [1.6, 0.9, 0.24], { s: 'metal' });
  });
}
/** a crate of lemonade: green bottles in a red box */
export function bottles(out, x, z, yaw = 0) {
  out.in(x, 0, z, yaw, (o) => {
    for (const y of [0, 0.3]) o.span([-0.24, y, -0.17], [0.24, y + 0.27, 0.17], { m: 'wall', c: y ? '#e0503a' : '#3f7fc0', s: 'wood' }); // prettier-ignore
    for (let i = 0; i < 6; i++) o.lathe([-0.16 + (i % 3) * 0.16, 0.5, i > 2 ? 0.08 : -0.08], [[0.045, 0], [0.045, 0.13], [0.02, 0.2], [0.024, 0.25], [0, 0.25, C.cream]], { m: 'wall', c: i % 2 ? '#8fd6c4' : '#a9e0e6', s: null, seg: 8 }); // prettier-ignore
  });
}
