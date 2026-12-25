// Soft rock, carved and lived in. Pure, runs in node. The rock here is ash that rain has washed into folds: round ridges with thin gullies between
// them, a foot that runs out over the ground, layers of colour that swing a little, sometimes a hat of harder stone.
//
//   sheet(out, S, U, V, o)     any skin S(u, v) -> [x, y, z], cut along the lines U and V, with real holes in it. Everything below is made of it
//   tower(out, { prof, folds, ... })     a rock that stands alone, its middle at 0, 0
//   cliff(out, pts, { h, ... })          a rock face along a line of points, as you look at it from left to right
//   Both take holes: [{ a: degrees round the tower | at: metres along the cliff, or the point [x, z] of its line, y, w, h, rise, depth, paint, fill(o) }]
//     fill draws into the hole: 0, 0, 0 is the middle of its foot on the back plane, +z looks out. w, h: its size there
// The skin is smooth between two gullies and has an edge in them, so the light draws long soft shapes on it.
import { HUE, tone, flat, rect, disc, lit, beam, arc, dice } from '../kit/draw.js';
import { glass, doorIn } from '../kit/build.js';
import { lin } from '../../../map/shape.js';
import { C } from './look.js';
const { PI, sin, cos, abs, min, max, hypot, sqrt, atan2, round, asin, ceil } = Math,
  R = PI / 180,
  soft = (a, b, x) => {
    const t = max(0, min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
/** a smooth line through points [[x, y], ..] that never swings past them */
export function curve(P) {
  const n = P.length,
    d = P.slice(1).map((p, i) => (p[1] - P[i][1]) / (p[0] - P[i][0])),
    m = P.map((_, i) =>
      i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]),
    );
  return (x) => {
    if (x <= P[0][0]) return P[0][1];
    if (x >= P[n - 1][0]) return P[n - 1][1];
    let i = 0;
    while (x > P[i + 1][0]) i++;
    const h = P[i + 1][0] - P[i][0],
      t = (x - P[i][0]) / h,
      a = t * t * t,
      b = t * t;
    return (
      (2 * a - 3 * b + 1) * P[i][1] +
      (a - 2 * b + t) * h * m[i] +
      (3 * b - 2 * a) * P[i + 1][1] +
      (a - b) * h * m[i + 1]
    );
  };
}
const N = 6, // so many pieces has the round top of a hole
  topOf = (q, u) => (q.r ? q.v1 - q.r + q.r * sqrt(max(0, 1 - ((u - q.uc) / q.du) ** 2)) : q.v1),
  insideOf = (q) => {
    const L = [[q.uc - q.du, q.v0]];
    if (q.r)
      for (let i = 0; i <= N; i++) { const t = PI - (i / N) * PI; L.push([q.uc + cos(t) * q.du, q.v1 - q.r + sin(t) * q.r]); } // prettier-ignore
    else L.push([q.uc - q.du, q.v1], [q.uc + q.du, q.v1]);
    return L.concat([[q.uc + q.du, q.v0]]);
  };
/**
 * o: c(u, v) the colour there, one for each field · m · holes: [{ uc, du, v0, v1, r, depth, floor, inner, paint, fill }] in the measures of S
 * hard: { s, U, V, S }: what one bumps into, much coarser
 */
export function sheet(out, S, U, V, o = {}) {
  const H = o.holes || [],
    cut = (l, e) =>
      [...new Set(l.map((v) => round(v * 1e5) / 1e5))]
        .sort((a, b) => a - b)
        .filter((v, i, a) => !i || v - a[i - 1] > e);
  const cells = (U, V, H, tri) => {
    const X = [];
    for (const q of H) for (let i = 0; i <= N; i++) X.push(q.uc - cos((i / N) * PI) * q.du);
    // a line of the grid that nearly meets a hole would make splinters
    const L = cut([...U.filter((u) => !X.some((x) => abs(x - u) < (o.near ?? 0.03))), ...X], 1e-4);
    // where a hole begins and ends, the strip beside it needs the same corners, or the sky shows through
    const rows = (u) => [...V, ...H.filter((q) => abs(abs(u - q.uc) - q.du) < 2e-4).flatMap((q) => [q.v0, topOf(q, u)])].sort((x, y) => x - y).filter((v, i, l) => !i || v - l[i - 1] > 1e-3); // prettier-ignore
    for (let i = 0; i < L.length - 1; i++) {
      const a = L[i],
        b = L[i + 1],
        m = (a + b) / 2;
      let la = V[0],
        lb = V[0];
      const fill = (ha, hb) => {
        const A = [la, ...rows(a).filter((v) => v > la + 1e-3 && v < ha - 1e-3), ha],
          B = [lb, ...rows(b).filter((v) => v > lb + 1e-3 && v < hb - 1e-3), hb];
        for (let p = 0, q = 0; p < A.length - 1 || q < B.length - 1; ) {
          const up = A[p + 1] ?? 1e9,
            uq = B[q + 1] ?? 1e9;
          if (abs(up - uq) < 1e-6)
            tri([[a, A[p]], [b, B[q]], [b, B[q + 1]], [a, A[p + 1]]], m), p++, q++; // prettier-ignore
          else if (up < uq)
            tri(
              [
                [a, A[p]],
                [b, B[q]],
                [a, A[p + 1]],
              ],
              m,
            ),
              p++;
          else
            tri(
              [
                [a, A[p]],
                [b, B[q]],
                [b, B[q + 1]],
              ],
              m,
            ),
              q++;
        }
      };
      for (const q of H.filter((q) => abs(q.uc - m) < q.du).sort((x, y) => x.v0 - y.v0)) {
        if (q.v0 > V[0] + 1e-3) fill(q.v0, q.v0);
        la = topOf(q, a);
        lb = topOf(q, b);
      }
      fill(V.at(-1), V.at(-1));
    }
  };
  const g = out.mesh(out.o({ m: 'wall', ...o, c: '#ffffff' })),
    normal = (u, v, m, w) => {
      const du = u < m ? 1e-3 : -1e-3,
        dv = v < w ? 1e-3 : -1e-3,
        p = S(u, v),
        q = S(u, v, 1), // the light does not see the swing of the layers: it would break into splinters
        a = S(u + du, v, 1),
        b = S(u, v + dv, 1),
        x = [0, 1, 2].map((k) => (a[k] - q[k]) / du),
        y = [0, 1, 2].map((k) => (b[k] - q[k]) / dv),
        n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]],
        l = hypot(...n) || 1;
      return [p, n.map((k) => (k / l) * (o.back ? -1 : 1))];
    };
  cells(U, V, H, (P, m) => {
    const w = P.reduce((a, p) => a + p[1], 0) / P.length,
      c = lin(o.c(m, w)),
      e = P.map(([u, v]) => {
        const [p, n] = normal(u, v, m, w);
        return out.vert(g, out.P(...p), out.N(...n), c);
      });
    for (let i = 1; i < e.length - 1; i++) o.back ? g.i.push(e[0], e[i + 1], e[i]) : g.i.push(e[0], e[i], e[i + 1]);
  });
  for (const q of H) hole(out, S, q);
  if (o.hard) {
    const v = [],
      ix = [],
      F = o.hard.S || S;
    cells(
      o.hard.U || U,
      o.hard.V || V,
      H.filter((q) => q.open).map((q) => ({ ...q, r: 0 })),
      (P) => {
        const e = v.length;
        for (const p of P) v.push(F(...p));
        for (let i = 1; i < P.length - 1; i++) ix.push(e, e + i, e + i + 1);
      },
    );
    out.skin(v, ix, { s: o.hard.s || 'rock' });
  }
}
/** the sides of a hole, the paint round it, and what is in it */
function hole(out, S, q) {
  const e = 1e-3,
    vm = (q.v0 + q.v1) / 2,
    A = S(q.uc - e, vm),
    B = S(q.uc + e, vm),
    l = hypot(B[0] - A[0], B[2] - A[2]),
    n = [-(B[2] - A[2]) / l, 0, (B[0] - A[0]) / l],
    c = S(q.uc, q.v1), // the wall leans, a door does not: the depth counts from the top of the hole
    L = insideOf(q),
    P = L.map((p) => S(...p)),
    // and what is in it never stands out, not even where the wall curves away
    d = max(q.depth ?? 0.3, ...P.map((p) => 0.13 - (p[0] - c[0]) * n[0] - (p[2] - c[2]) * n[2])),
    far = (p) => { const k = (p[0] - c[0]) * n[0] + (p[2] - c[2]) * n[2] + d; return [p[0] - n[0] * k, p[1], p[2] - n[2] * k]; }, // prettier-ignore
    I = P.map(far),
    k = q.inner || C.cut,
    wall = (o) => ({ m: 'thin', s: null, ...o });
  if (!q.bare)
    for (let i = 0; i < P.length - 1; i++) {
      const top =
        abs(P[i][1] - P[i + 1][1]) <
        abs(L[i][0] - L[i + 1][0]) * 1e-6 + hypot(P[i][0] - P[i + 1][0], P[i][2] - P[i + 1][2]) * 1.6;
      out.poly(
        [P[i], I[i], I[i + 1], P[i + 1]],
        wall({ c: top ? tone(k, -0.16) : i < P.length / 2 ? k : tone(k, -0.06) }),
      );
    }
  // the sill, or the threshold
  const up = q.open || q.h > 1.7 ? 0.016 : 0;
  if (!q.bare)
    out.poly(
      [P.at(-1), I.at(-1), I[0], P[0]].map(([x, y, z]) => [x, y + up, z]),
      wall({ c: tone(k, 0.2), m: 'ground' }),
    );
  if (q.paint) {
    // a band of white lime round it, by hand: a little wider here and there
    const t = q.t || 0.13,
      M = insideOf({ ...q, du: q.du * (1 + t / q.w), v1: q.v1 + t, r: q.r ? q.r + t * 0.6 : 0, v0: q.v0 }).map(([u, v], i) => [q.uc + (u - q.uc) * (1 + 0.05 * sin(i * 2.3 + q.uc * 9)), v + (i && i < L.length - 1 ? 0.012 * sin(i * 3.1) : 0)]), // prettier-ignore
      up = ([u, v]) => { const p = S(u, v); return [p[0] + n[0] * 0.022, p[1], p[2] + n[2] * 0.022]; }; // prettier-ignore
    for (let i = 0; i < L.length - 1; i++) out.poly([up(M[i]), up(M[i + 1]), up(L[i + 1]), up(L[i])].reverse(), { m: 'mark', c: q.paint, s: null, two: 1 }); // prettier-ignore
  }
  const f = far(S(q.uc, q.v0));
  if (q.fill) out.in(f[0], S(q.uc, q.v0)[1], f[2], atan2(n[0], n[2]), (o) => q.fill(o, q.w, q.v1 - q.v0, q.r || 0));
}
/** 0..1: how near u, v is to something cut: there the folds are gone, a chisel made it flat */
const cutAt = (H) => (u, v) => { let k = 0; for (const q of H) k = max(k, soft(2.1, 1.15, abs(u - q.uc) / q.du) * soft(0.7, 0.15, max(q.v0 - v, v - q.v1))); return k; }; // prettier-ignore
/** which layer of colour is at a height. list: [[up to this height, colour], ..] */
const layers = (list) => (v) => (list.find(([y]) => v < y) || list.at(-1))[1];
/** the layers of this valley, the same at the same height wherever you look: [up to this height, which of C.layers]. Mostly cream */
const LAYERS = [[-6, 2], [-3.1, 0], [-1.5, 2], [-1.15, 3], [1.35, 1], [1.62, 3], [3.5, 0], [5.3, 2], [5.52, 4], [8.1, 0], [8.42, 3], [10.4, 1], [12.1, 0], [12.4, 4], [40, 2]]; // prettier-ignore
export const strata = (y0, y1) =>
  LAYERS.filter(([y], i) => y > y0 + 0.15 && (!i || LAYERS[i - 1][0] < y1)).map(([y, c]) => [y, C.layers[c]]);
/**
 * o: prof [[height, radius], ..] from the foot up, the last radius nearly 0 for a point · folds: where its gullies are, in degrees, or how many
 *    fold: how deep · twist: degrees they turn on the way up · lean: [x, z] how far its top stands out · seed · seg: fields between two gullies
 *    wash: [[degrees, how deep 0..1, height, how high], ..] sides the rain has hollowed out · tilt: [metres, degrees] a top broken off aslant · lump: how uneven
 *    bands: layers [[y, colour]] · flat: heights at which its layers lie level (floors) · rows: metres · from, to: only a part of it, in degrees · hard: 0 only drawn
 */
export function tower(out, o) {
  const Y0 = o.prof[0][0],
    Y1 = o.prof.at(-1)[0],
    r = curve(o.prof),
    seed = o.seed || 1,
    F = (Array.isArray(o.folds) ? o.folds : Array.from({ length: o.folds || 7 }, (_, i) => (i * 360) / (o.folds || 7) + 13 * sin(i * 2.7 + seed))).map((v) => v * R).sort((a, b) => a - b), // prettier-ignore
    a0 = o.from === undefined ? F[0] : o.from * R,
    a1 = o.to === undefined ? F[0] + 2 * PI : o.to * R,
    deep = o.fold ?? 0.13,
    seg = o.seg || 3,
    lean = o.lean || [0, 0],
    turn = (o.twist || 0) * R,
    level = o.flat || [],
    all = [...F, ...F.map((v) => v + 2 * PI), ...F.map((v) => v - 2 * PI)].sort((a, b) => a - b);
  const holes = (o.holes || []).map((q) => {
    const k = r(q.y + q.h / 2),
      t = (q.y + q.h / 2 - Y0) / (Y1 - Y0);
    let uc = q.a * R - turn * t;
    while (uc < a0) uc += 2 * PI;
    while (uc > a1) uc -= 2 * PI;
    return { ...q, uc, du: asin(min(0.95, q.w / 2 / k)), v0: q.y, v1: q.y + q.h, r: q.rise ?? q.w * 0.45 };
  });
  const cutNear = cutAt(holes),
    near = (u, v) => max(cutNear(u, v), cutNear(u - 2 * PI, v), cutNear(u + 2 * PI, v)); // both sides of the seam know of a hole beside it
  const bump = (u) => {
      let i = 0;
      while (i < all.length - 2 && all[i + 1] <= u) i++;
      const t = (u - all[i]) / (all[i + 1] - all[i]),
        w = (all[i + 1] - all[i]) / 0.9;
      return min(1.25, w) * (1 - (2 * t - 1) ** 2) - 0.55;
    },
    wave = (u, v) => {
      let k = min(1, (v - Y0) / 0.6, (Y1 - v) / 0.8);
      for (const y of level) k = min(k, abs(v - y) / 0.7);
      return max(0, k) * (0.2 * sin(u + seed * 1.3) + 0.09 * sin(u * 3 + seed * 2.1));
    },
    // its spine is never straight, and it is never quite round
    // hollows, lumps
    wash = (o.wash || []).map(([a, d, y, h]) => [a * R, d, y, h]),
    lump = o.lump ?? 0.06,
    worn = (u, v) => {
      let k = lump * (sin(v * 1.35 + u * 2 + seed) + 0.6 * sin(v * 2.3 - u * 3 + seed * 1.7)) * min(1, (v - Y0) / 1.5);
      for (const [a, d, y, h] of wash)
        k -= d * soft(1.25, 0.25, abs(atan2(sin(u - a), cos(u - a)))) * soft(1, 0.2, abs(v - y) / h);
      return k;
    },
    [slant, away] = o.tilt || [0, 0],
    bow = o.bow ?? 0.05 * (Y1 - Y0) * 0.5,
    spine = (t) => { const s = t * t, w = bow * sin(PI * t) * t; return [lean[0] * s + w * sin(seed * 2.3), lean[1] * s + w * cos(seed * 2.3)]; }, // prettier-ignore
    S = (u, v, still) => {
      const t = (v - Y0) / (Y1 - Y0),
        c = holes.length ? near(u, v) : 0,
        k =
          r(v) *
          (1 +
            deep * (bump(u) * (1 - c) + 0.3 * c) * (1.15 - 0.75 * t) +
            (o.oval ?? 0.07) * sin(2 * u + seed * 1.9 + t * 2.2) +
            worn(u, v) * (1 - c)),
        a = u + turn * t,
        [x, z] = spine(t);
      return [sin(a) * k + x, v + slant * cos(a - away * R) * t ** 4 * min(1, k) + (still ? 0 : wave(u, v)), cos(a) * k + z]; // prettier-ignore
    },
    bands = o.bands || strata(Y0, Y1, seed),
    base = layers(bands),
    // the thin layers show here and there, not as hoops all the way round
    thin = new Set(o.bands ? [] : [C.layers[3], C.layers[4]]),
    col = (u, v) => { const c = base(v); return thin.has(c) && sin(u * 1.9 + seed * 2.7 + v * 1.3) < 0.12 ? base(v - 0.4) : c; }, // prettier-ignore
    U = [a0, a1];
  for (let i = 0; i < all.length - 1; i++) for (let j = 0; j < seg; j++) { const u = all[i] + ((all[i + 1] - all[i]) * j) / seg; if (u > a0 + 1e-3 && u < a1 - 1e-3) U.push(u); } // prettier-ignore
  const V = [Y0, Y1, ...bands.map((b) => b[0]).filter((y) => y > Y0 && y < Y1), ...o.prof.map((p) => p[0]), ...(o.cuts || [])].sort((a, b) => a - b); // prettier-ignore
  const step = o.rows || 1.45,
    W = [];
  V.forEach((v, i) => {
    if (i && v - W.at(-1) < 0.06) return;
    if (i) { const a = W.at(-1), n = ceil((v - a) / step); for (let k = 1; k < n; k++) W.push(a + ((v - a) * k) / n); } // prettier-ignore
    W.push(v);
  });
  if (W.at(-1) < Y1) W[W.length - 1] = Y1;
  const n = o.hardSeg || 12,
    hv = curve([...o.prof].map(([y, k]) => [y, k]));
  sheet(out, S, U, W, {
    c: col,
    holes,
    m: o.m || 'thin', // throws no shadow: the sun stands behind the valley, so the shadows of the rocks fall away from us
    hard: o.hard === 0 ? null : {
      s: o.s || 'rock',
      U: Array.from({ length: n + 1 }, (_, i) => a0 + (2 * PI * i) / n), // all the way round, also where nothing is drawn
      V: o.hardV || [Y0, ...o.prof.slice(1, -1).map((p) => p[0]), Y1],
      S: (u, v) => { const t = (v - Y0) / (Y1 - Y0), a = u + turn * t; const [x, z] = spine(t); return [sin(a) * hv(v) + x, v, cos(a) * hv(v) + z]; }, // prettier-ignore
    },
  }); // prettier-ignore
  if (o.weather ?? o.hard !== 0) weather(out, { S, holes }, r((Y0 + Y1) / 2), { u0: a0, u1: a1, v0: max(Y0 + 0.4, o.see ?? 0), v1: Y1 - (Y1 - Y0) * 0.16, seed, n: round((o.weather ?? 1) * r((Y0 + Y1) / 2) * (Y1 - Y0) * 0.55) }); // prettier-ignore
  return { S, r, holes, top: spine(1), put: (a, v) => { const t = (v - Y0) / (Y1 - Y0), q = a * R; return [q - turn * t, v]; } }; // prettier-ignore
}
/**
 * What years leave on a face: dark tongues where rain runs down, cracks, patches where a skin has come off, layers that stand out like a shelf with
 * shade under them, holes of old beams, nests of swallows. T: { S, holes }, k: metres in one unit of u. o: u0 u1 v0 v1, seed, n: how many things
 */
export function weather(out, T, k, o) {
  const r = dice(o.seed * 7 + 3),
    { u0, u1, v0, v1 } = o,
    e = 1e-3,
    at = (u, v, d = 0.02) => {
      const p = T.S(u, v),
        q = T.S(u, v, 1),
        a = T.S(u + e, v, 1),
        b = T.S(u, v + e, 1),
        x = [a[0] - q[0], a[1] - q[1], a[2] - q[2]],
        y = [b[0] - q[0], b[1] - q[1], b[2] - q[2]],
        n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]],
        l = hypot(...n) || 1;
      return p.map((c, i) => c + (n[i] / l) * d);
    },
    free = (u, v, w, h) => T.holes.every((q) => abs(u - q.uc) * k > q.w / 2 + w + 0.18 || v - h > q.v1 + 0.2 || v + h < q.v0 - 0.2), // prettier-ignore
    strip = (P, c, m = 'mark') => { for (let i = 1; i < P.length; i++) out.poly([P[i][0], P[i][1], P[i - 1][1], P[i - 1][0]], { m, c, s: null }); }; // prettier-ignore
  for (let i = 0; i < o.n; i++) {
    const u = u0 + (u1 - u0) * (0.04 + 0.92 * ((i * 0.618 + r() * 0.2) % 1)),
      v = v0 + (v1 - v0) * (0.12 + 0.8 * r()),
      kind = i % 6;
    if (kind === 0 || kind === 3) {
      // rain: it begins at an edge and gets thinner
      const h = 0.7 + r() * 1.3, w = 0.1 + r() * 0.16, P = []; // prettier-ignore
      if (v - h < v0 + 0.1 || !free(u, v - h / 2, w, h / 2)) continue;
      for (let j = 0; j < 5; j++) { const t = j / 4, b = (w * (1 - t) ** 0.7 + 0.012) / k, m = u + (0.05 * sin(i + t * 5)) / k; P.push([at(m - b, v - h * t), at(m + b, v - h * t)]); } // prettier-ignore
      strip(P, tone(C.stain, 0.12 + 0.2 * r()));
    } else if (kind === 1) {
      const h = 0.5 + r() * 1.0, P = []; // prettier-ignore
      if (v - h < v0 + 0.1 || !free(u, v - h / 2, 0.25, h / 2)) continue;
      for (let j = 0; j < 7; j++) { const t = j / 6, b = (0.02 * sin(PI * (0.1 + t * 0.88)) + 0.004) / k, m = u + (0.035 * sin(j * 2.6 + i) + (i % 2 ? 0.2 : -0.16) * t * t) / k; P.push([at(m - b, v - h * t), at(m + b, v - h * t)]); } // prettier-ignore
      strip(P, tone(C.stain, -0.42));
    } else if (kind === 2) {
      const a = 0.28 + r() * 0.45, b = 0.2 + r() * 0.3; // prettier-ignore
      if (v - b < v0 + 0.1 || v + b > v1 - 0.1 || !free(u, v, a, b)) continue;
      const col = r() < 0.5 ? C.layers[2] : C.layers[4];
      for (const h of [0, PI]) out.poly([at(u, v), ...Array.from({ length: 6 }, (_, j) => { const t = h + (j / 5) * PI, q = 1 + 0.16 * sin(t * 3 + i) + 0.1 * sin(t * 5); return at(u + (cos(t) * a * q) / k, v + sin(t) * b * q); })], { m: 'mark', c: col, s: null }); // prettier-ignore
    } else if (kind === 4) {
      // a harder layer: rain has left it standing
      const w = 0.7 + r() * 1.1, d = 0.1 + r() * 0.1, n = 5, P = []; // prettier-ignore
      if (v > v1 - 0.4 || !free(u, v, w, 0.2)) continue;
      for (let j = 0; j <= n; j++) { const t = j / n, m = u + ((t - 0.5) * 2 * w) / k, y = v + 0.05 * sin(t * 4 + i), q = d * sin(PI * t) ** 0.6 * (0.85 + 0.3 * sin(j * 2.4)) + 0.012; P.push([at(m, y + 0.07, 0), at(m, y + 0.03, q), at(m, y - 0.045, q * 0.85), at(m, y - 0.2 - 0.12 * sin(PI * t), 0.012)]); } // prettier-ignore
      for (let j = 0; j < n; j++) { const [A, B] = [P[j], P[j + 1]]; out.poly([A[1], B[1], B[0], A[0]], { m: 'thin', c: C.layers[5], s: null }); out.poly([A[2], B[2], B[1], A[1]], { m: 'thin', c: C.layers[1], s: null }); out.poly([A[3], B[3], B[2], A[2]], { m: 'thin', c: tone(C.stain, -0.15), s: null }); } // prettier-ignore
    } else if (r() < 0.5) {
      // holes of beams that are long gone, in a row
      if (!free(u, v, 0.6, 0.1)) continue;
      for (let j = -1; j < 2; j++) { const m = u + (j * 0.36) / k, a = 0.055 / k; out.poly([at(m - a, v - 0.05), at(m + a, v - 0.05), at(m + a * 0.9, v + 0.06), at(m - a * 0.9, v + 0.06)], { m: 'mark', c: C.dark, s: null }); } // prettier-ignore
    } else {
      // swallows live here: cups of mud, a small dark door in each
      if (v < v0 + 1.4 || !free(u, v, 0.35, 0.15)) continue;
      for (let j = 0; j < 4; j++) { const p = at(u + ((j - 1.5) * 0.17) / k, v + (j % 2) * 0.09, 0.02), q = at(u + ((j - 1.5) * 0.17) / k, v + (j % 2) * 0.09 + 0.035, 0.112); out.ball(p, 0.095, { m: 'thin', c: j % 2 ? '#8a5a48' : '#9a6a52', s: null, seg: 7, rings: 5 }); out.ball(q, 0.03, { m: 'thin', c: C.dark, s: null, seg: 5, rings: 3 }); } // prettier-ignore
    }
  }
}
/** the hat of harder stone some of them wear: r how wide, h how high, y its foot */
export const hat = (out, x, y, z, r, h, o = {}) =>
  out.in(x, y, z, o.yaw || 0, (q) =>
    tower(q, {
      prof: [[0, r * 0.66], [h * 0.2, r * 1.02], [h * 0.52, r * 1.1], [h * 0.8, r * 0.8], [h * 0.96, r * 0.42], [h, 0.02]],
      folds: 5, fold: 0.16, oval: 0.12, seg: 3, rows: 9, lean: o.lean || [r * 0.12, 0], seed: o.seed || 2, hard: o.hard, m: o.m,
      bands: [[h * 0.42, tone(C.hat, -0.1)], [h, C.hat]],
    }),
  ); // prettier-ignore
/**
 * A rock face from left to right along pts [[x, z], ..], its foot at o.y0 (0). o: h its upper edge (or top(u): a height that changes along it) · amp: how
 *    far its ridges stand out · folds: metres between two gullies, about · batter: how far it leans back · round: how soft its upper edge is ·
 *    bands holes flat seed s · hard: 0 · bend: 0 its corners stay corners
 */
export function cliff(out, pts, o) {
  const y0 = o.y0 || 0,
    seed = o.seed || 1,
    amp = o.amp ?? 0.28,
    k = o.round ?? 0.4,
    bat = o.batter ?? 0.12;
  // corners are washed round
  let Q = pts;
  if (o.bend !== 0 && pts.length > 2)
    for (let i = 0; i < 2; i++) {
      const L = [Q[0]];
      for (let j = 0; j < Q.length - 1; j++) {
        const [a, b] = [Q[j], Q[j + 1]],
          t = min(0.25, 1.1 / hypot(b[0] - a[0], b[1] - a[1])),
          at = (s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
        if (j) L.push(at(t));
        if (j < Q.length - 2) L.push(at(1 - t));
      }
      Q = [...L, Q.at(-1)];
    }
  const len = [0];
  for (let i = 1; i < Q.length; i++) len.push(len[i - 1] + hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const L = len.at(-1),
    way = Q.slice(1).map((p, i) => { const l = len[i + 1] - len[i]; return [(p[0] - Q[i][0]) / l, (p[1] - Q[i][1]) / l]; }), // prettier-ignore
    at = (u) => {
      let i = 0;
      while (i < Q.length - 2 && u > len[i + 1]) i++;
      const s = u - len[i],
        [dx, dz] = way[i],
        // the front turns softly from one piece to the next
        half = (len[i + 1] - len[i]) / 2,
        j = s < half ? max(0, i - 1) : min(way.length - 1, i + 1),
        w = (0.5 * abs(s - half)) / half,
        nx = -dz * (1 - w) - way[j][1] * w,
        nz = dx * (1 - w) + way[j][0] * w,
        l = hypot(nx, nz) || 1;
      return [Q[i][0] + dx * s, Q[i][1] + dz * s, nx / l, nz / l];
    },
    m = max(1, round(L / (o.folds || 1.9))),
    G = [0];
  for (let i = 1; i < m; i++) G.push(((i + 0.3 * sin(i * 2.6 + seed * 1.7)) * L) / m);
  G.push(L);
  const foot = ([x, z]) => {
      let b = 0;
      for (let u = 0, d = 1e9; u <= L; u += 0.05) { const p = at(u), e = hypot(p[0] - x, p[1] - z); if (e < d) (d = e), (b = u); } // prettier-ignore
      return b;
    },
    holes = (o.holes || []).map((q) => ({
      ...q,
      uc: Array.isArray(q.at) ? foot(q.at) : q.at,
      du: q.w / 2,
      v0: q.y ?? y0,
      v1: (q.y ?? y0) + q.h,
      r: q.rise ?? q.w * 0.45,
    }));
  const near = cutAt(holes);
  const bump = (u) => {
      let i = 0;
      while (i < G.length - 2 && G[i + 1] <= u) i++;
      const t = (u - G[i]) / (G[i + 1] - G[i]);
      return 1 - (2 * t - 1) ** 2;
    },
    top = o.top || (() => o.h),
    H = o.h,
    wave = (u, v) => {
      const [x, z] = at(u);
      let q = min(1, (v - y0) / 0.6, (H - v) / 0.7);
      for (const y of o.flat || []) q = min(q, abs(v - y) / 0.7);
      return max(0, q) * (0.17 * sin(x * 0.42 + z * 0.3) + 0.06 * sin(x * 1.3 - z));
    },
    place = (u, v, b) => {
      const [x, z, nx, nz] = at(u),
        t = (v - y0) / (H - y0),
        up = max(0, (v - (H - k)) / k),
        d = b - bat * t - k * 0.8 * (1 - sqrt(max(0, 1 - up * up * 0.999)));
      return [x + nx * d, v, z + nz * d];
    },
    S = (u, v, still) => {
      const c = holes.length ? near(u, v) : 0,
        p = place(u, v, amp * (bump(u) * (1 - c) + 0.55 * c));
      p[1] = y0 + (v + (still ? 0 : wave(u, v)) - y0) * ((top(u) - y0) / (H - y0));
      return p;
    },
    bands = (o.bands || strata(y0, H, seed)).filter((b, i, a) => i === a.length - 1 || b[0] < H - k * 0.6 || i === 0),
    base = layers(bands),
    thin = new Set([C.layers[3], C.layers[4]]),
    col = (u, v) => { const c = base(v); return thin.has(c) && sin(u * 0.75 + seed * 2.7) < -0.1 ? base(v - 0.4) : c; }, // prettier-ignore
    U = [];
  for (let i = 0; i < G.length - 1; i++) { const n = o.seg || 4; for (let j = 0; j < n; j++) U.push(G[i] + ((G[i + 1] - G[i]) * j) / n); } // prettier-ignore
  U.push(L);
  const V = [y0];
  for (const v of [
    ...bands.map((b) => b[0]).filter((y) => y > y0 + 0.05 && y < H - k - 0.05),
    H - k,
    H - k * 0.55,
    H - k * 0.2,
    H,
  ]) {
    const a = V.at(-1),
      n = ceil((v - a) / (o.rows || 1.3));
    for (let i = 1; i <= n; i++) V.push(a + ((v - a) * i) / n);
  }
  sheet(out, S, U, V, {
    c: col,
    holes,
    m: o.m || 'thin',
    near: 0.05,
    hard: o.hard === 0 ? null : {
      s: o.s || 'rock',
      U: [0, ...len.slice(1)],
      V: [y0, H],
      S: (u, v) => { const [x, z, nx, nz] = at(u); return [x + nx * amp * 0.5, v === H ? top(u) : v, z + nz * amp * 0.5]; }, // prettier-ignore
    },
  }); // prettier-ignore
  if (o.hard !== 0 && o.weather !== 0 && H - y0 > 1.2) weather(out, { S, holes }, 1, { u0: 0, u1: L, v0: y0, v1: H - k * 0.5, seed, n: round((o.weather ?? 1) * L * (H - y0) * 0.5) }); // prettier-ignore
  return { at, S, L, holes };
}
// ---------- what is in the holes ----------
const lamp = '#ffcf7a';
/** somebody is awake: warm light, a bar of wood, sometimes a curtain or a jug on the sill */
export const awake =
  (o = {}) =>
  (q, w, h, r) => {
    glass(q, [-w / 2 - 0.06, -0.04, w / 2 + 0.06, h + 0.06, r], 0.004, { nx: o.nx ?? 2, ny: o.ny ?? 2, bar: o.bar || 0.045, c: o.c || C.wood, glow: o.glow || lamp, curtain: o.curtain }); // prettier-ignore
  };
/** still asleep: a calm dark with a little of the sky in it */
export const asleep =
  (o = {}) =>
  (q, w, h, r) => {
    glass(q, [-w / 2 - 0.06, -0.04, w / 2 + 0.06, h + 0.06, r], 0.004, { nx: o.nx ?? 2, ny: o.ny ?? 2, bar: 0.045, c: o.c || C.wood, dark: '#6b4468', sky: '#e8a6a0', curtain: o.curtain }); // prettier-ignore
  };
/** only a dark hole: a store, an old room */
export const empty = (q, w, h) => flat(q, rect(-w / 2 - 0.1, -0.1, w / 2 + 0.1, h + 0.1), 0.004, C.dark, { m: 'wall' });
/** a wooden door of planks with a lamp over the step. c colour, open: a crack of light */
export const door =
  (c, o = {}) =>
  (q, w, h, r) => {
    doorIn(q, [-w / 2 - 0.05, 0, w / 2 + 0.05, h + 0.05, r], {
      depth: 0.01,
      n: o.n || 1,
      c,
      glazed: o.glazed ?? 0,
      panels: o.panels || 3,
      glow: lamp,
      step: C.step,
    });
    if (r)
      flat(
        q,
        [
          [-w / 2, h - r - 0.03],
          [w / 2, h - r - 0.03],
          [w / 2, h - r + 0.05],
          [-w / 2, h - r + 0.05],
        ],
        0.06,
        tone(c, -0.2),
      );
  };
/** steps cut into the rock, going up away from you (-z). Rounded by many feet: each a little different. n steps, w wide */
export function steps(out, w, n, o = {}) {
  const rise = o.rise || 0.2,
    go = o.go || 0.3;
  for (let i = 0; i < n; i++) {
    const y = rise * (i + 1),
      z = -go * i,
      e = 0.018 * sin(i * 2.4 + (o.seed || 1)),
      deep = i === n - 1 ? go - (o.cut || 0) : go, // the last one ends where the floor begins
      c = i % 2 ? C.step : C.step2;
    out.poly([[-w / 2, y - rise, z + e], [w / 2, y - rise, z - e], [w / 2, y, z - e - 0.02], [-w / 2, y, z + e - 0.02]], { m: 'wall', c: tone(c, -0.12), s: null }); // prettier-ignore
    out.poly([[-w / 2, y + 0.018, z + e - 0.02], [w / 2, y + 0.018, z - e - 0.02], [w / 2, y + 0.018, z - deep], [-w / 2, y + 0.018, z - deep]], { m: 'ground', c: tone(c, 0.12), s: null }); // prettier-ignore
    if (o.sides) for (const s of [-1, 1]) out.poly([[(s * w) / 2, o.sides === 2 ? 0 : max(0, y - rise * 2), z], [(s * w) / 2, o.sides === 2 ? 0 : max(0, y - rise * 2), z - go], [(s * w) / 2, y, z - go], [(s * w) / 2, y, z]].slice()[s > 0 ? 'slice' : 'reverse'](), { m: 'wall', c: C.layers[1], s: null }); // prettier-ignore
    out.hardBox([0, y / 2, z - go / 2], [w, y, go], { s: 'rock' });
  }
}
/** a low wall as soft as everything here, along pts [[x, z], ..], y its foot, h high, w thick. Solid */
export function lip(out, pts, y, h = 0.5, w = 0.42, o = {}) {
  const c = o.c || C.layers[2],
    P = [[-0.5, 0], [-0.47, 0.55], [-0.36, 0.86], [-0.14, 1], [0.14, 1], [0.36, 0.86], [0.47, 0.55], [0.5, 0]]; // prettier-ignore
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      L = hypot(b[0] - a[0], b[1] - a[1]),
      yaw = atan2(-(b[1] - a[1]), b[0] - a[0]);
    out.in((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, yaw, (q) => {
      const n = max(1, round(L / 0.9)),
        hi = (j) =>
          h *
          (1 +
            0.07 * sin(j * 1.9 + i + (o.seed || 0)) -
            (j === 0 && i === 0 && !o.square ? 0.12 : 0) -
            (j === n && i === pts.length - 2 && !o.square ? 0.12 : 0));
      sheet(q, (u, v) => {
          const j = min(n - 1, max(0, Math.floor(u))), t = u - j, k = min(P.length - 2, max(0, Math.floor(v))), s = v - k,
            e = t * t * (3 - 2 * t), H = hi(j) + (hi(j + 1) - hi(j)) * e;
          return [-L / 2 + (L * u) / n, (P[k][1] + (P[k + 1][1] - P[k][1]) * s) * H, -(P[k][0] + (P[k + 1][0] - P[k][0]) * s) * w];
        }, Array.from({ length: n + 1 }, (_, j) => j), P.map((_, k) => k), { c: (u, v) => (v > 2 && v < 5 ? tone(c, 0.25) : c), back: 0 }); // prettier-ignore
      for (const s of [-1, 1]) q.poly((s > 0 ? [...P].reverse() : P).map(([z, v]) => [(s * L) / 2, v * hi(s > 0 ? n : 0), -z * w * -1]).map(([x, v, z]) => [x, v, s > 0 ? -z : -z]), { m: 'wall', c: tone(c, -0.05), s: null, two: 1 }); // prettier-ignore
      q.hardBox([0, h / 2, 0], [L, h, w], { s: 'rock' });
    });
  }
}
export { HUE, tone, flat, rect, disc, lit, beam, arc, soft };
