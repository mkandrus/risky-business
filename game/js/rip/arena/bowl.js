// The six arenas to look at: homemade wooden things, built from staves and painted by hand. Inside they are calm, darker and duller than anything
// that spins in them. Everything is made from shape.js, so what you see is what it rolls on.
// How to read the ground: the darker the lower, one step of tone for each step up, and one pale line at every edge. Nothing else is on it.
//
//   const b = new Bowl({ arena: 'hill', colours: [seat 0, seat 1] });  parent.add(b.root)
//   b.lift                 how far its middle stands off the floor. Everything of the simulation is drawn inside b.inside, which has that height
//   b.shape                its shapeOf
//   ringOn(r0, r1, n, up, arena)   a flat ring that lies on the surface, for marks on the bowl
//   sheetOn(arena, up)     the whole surface as one sheet, for marks drawn by a shader
//   crate(h, colour)       a step for somebody small, made from the same wood
//   thumb(R, arena, px)    a cut-out picture of it, transparent, made once
import { THREE } from '../../render.js';
import { paint } from '../../paint.js';
import { dice } from '../../ui/shapes.js';
import { shoot } from '../model/booth.js';
import { shapeOf, SHAPES, R } from './shape.js';
import { LOOK } from './names.js';
export const LIFT = 0.04;
/** the middle of the painted circle: the ring of the rip closes onto it */
export const MARK = 0.361;
const TAU = Math.PI * 2,
  N = 144, // sides of the round parts
  STAVES = 24,
  RIM = 0.075, // how wide its edge is
  IN = R * 0.9999, // the very edge, still inside
  WOOD = '#e2a874',
  WOOD2 = '#c98a5c',
  CREAM = '#fbe6c4',
  { cos, sin, abs, min, hypot, atan2 } = Math;
/** flat colour per corner, everything in one mesh */
class Sheet {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.i = [];
    this.k = new THREE.Color();
    this.ink = {};
  }
  v(x, y, z, nx, ny, nz, c) {
    this.p.push(x, y, z);
    const l = hypot(nx, ny, nz) || 1,
      k = (this.ink[c] ||= this.k.set(c).toArray());
    this.n.push(nx / l, ny / l, nz / l);
    this.c.push(k[0], k[1], k[2]);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) {
    this.i.push(a, b, c);
  }
  quad(a, b, c, d) {
    this.i.push(a, b, c, a, c, d);
  }
  /** a flat shape, points in order against the clock seen from outside */
  poly(P, n, c) {
    const at = P.map((q) => this.v(...q, ...n, c));
    for (let i = 1; i < at.length - 1; i++) this.tri(at[0], at[i], at[i + 1]);
  }
  /** something turned on a lathe, standing at x z. P: [radius, height] from the bottom up */
  turned(x, z, P, c, n = 14) {
    for (let k = 1; k < P.length; k++) {
      const [ra, ya] = P[k - 1],
        [rb, yb] = P[k],
        ny = ra - rb,
        nr = yb - ya;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU,
          b = ((i + 1) / n) * TAU,
          e = (t, r, y) => this.v(x + cos(t) * r, y, z + sin(t) * r, cos(t) * nr, ny, sin(t) * nr, c);
        this.quad(e(a, ra, ya), e(a, rb, yb), e(b, rb, yb), e(b, ra, ya));
      }
    }
  }
  mesh(m) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    return o;
  }
}
/** cuts a flat piece where f is 0. P: points [x, z]. Gives [where f > 0, the rest], either may be null */
function cut(P, f) {
  const v = P.map((q) => f(q[0], q[1]));
  if (v.every((k) => k > 0)) return [P, null];
  if (v.every((k) => k <= 0)) return [null, P];
  const a = [],
    b = [];
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length,
      on = v[i] > 0;
    (on ? a : b).push(P[i]);
    if (on !== v[j] > 0) {
      const t = v[i] / (v[i] - v[j]),
        q = [P[i][0] + (P[j][0] - P[i][0]) * t, P[i][1] + (P[j][1] - P[i][1]) * t];
      a.push(q);
      b.push(q);
    }
  }
  return [a, b];
}
/** what is painted where: [colour, f, f ...], painted wherever every f is above 0, later ones over earlier ones */
function layers(S, L) {
  const F = S.foot,
    Q = SHAPES[S.id].track,
    G = SHAPES[S.id].gaps,
    far = (x, z) => hypot(x, z),
    // a line of this width where g is 0
    line = (c, g, w, ...only) => [c, (x, z) => w / 2 - g(x, z), (x, z) => w / 2 + g(x, z), ...only],
    circle = (c, r, w, ...only) => line(c, (x, z) => far(x, z) - r, w, ...only),
    out = [];
  L.levels.forEach((h, i) => out.push([L.tones[i + 1], (x, z) => S.y(x, z) - h]));
  for (const [i, k] of [0, 0.45, 0.78].entries()) out.push([L.wall[i], (x, z) => far(x, z) - F - k * (R - F)]);
  // the circle of the rip: a step of tone, no more
  out.push(circle(L.thin, MARK, 0.016));
  if (Q) {
    // the lane is painted where it pushes. It ends where the track turns in, and there it points to the middle
    const lane = (x, z) => S.boost(x, z) - 1.1;
    out.push([L.lane, lane, (x, z) => far(x, z) - Q.r]);
    const c = (x, z) => (z * z - x * x) / (x * x + z * z || 1);
    out.push(circle(L.line, Q.r, 0.016, (x, z) => (Q.from + Q.to) / 2 - c(x, z)));
    for (const k of [0, 1]) {
      const at = 0.9 - k * 0.1;
      out.push(line(L.line, (x, z) => (abs(z) + abs(x) * 0.55 - at) * 0.88, 0.02, (x) => 0.12 - abs(x))); // prettier-ignore
    }
  }
  if (L.pond) {
    const dip = (h) => (x, z) => (h - S.y(x, z)) / 0.3,
      near = (x, z) => 0.8 - far(x, z);
    // each step down is a tone darker, so that they go down and are not flat
    L.pond.forEach((c, i) => out.push([c, dip(L.depth[i]), near]));
    out.push(line(L.line, dip(L.depth[0]), 0.02, near));
  }
  if (SHAPES[S.id].hill) out.push(circle(L.line, MARK, 0.018));
  if (G) {
    // how far inside a door, sideways, in metres
    const half = (((G.from + G.to) / 2) * Math.PI) / 180,
      door = (x, z) => {
        let near = 9;
        for (const w of S.gaps) near = min(near, abs(atan2(w.x * z - w.z * x, w.x * x + w.z * z)));
        return (half - near) * far(x, z);
      },
      past = (x, z) => far(x, z) - F;
    out.push([L.door, door, past]);
    out.push(circle(L.line, F, 0.02, (x, z) => 0.01 - door(x, z)));
    out.push(line(L.line, door, 0.02, (x, z) => past(x, z) + 0.01));
  } else out.push(circle(L.line, F, 0.02));
  return out;
}
function inside(s, S, L) {
  const M = Math.round(R / 0.03),
    todo = layers(S, L),
    g = {},
    F = S.foot,
    rs = Array.from({ length: M + 1 }, (_, i) => (i === M ? IN : (i / M) * R));
  // the ring nearest to the foot of the wall lies exactly on it: the ground bends there
  rs[rs.reduce((a, r, i) => (abs(r - F) < abs(rs[a] - F) ? i : a), 0)] = F;
  const v = (q, c) => {
    const [x, z] = q,
      d = hypot(x, z),
      k = d > IN ? IN / d : 1;
    S.slope(x * k, z * k, g);
    // a hump has a light and a dark side: the floor is lit as if it were steeper than it is
    const m = 1 + ((L.relief || 1) - 1) * min(1, (1 - min(1, d / F)) * 5);
    return s.v(x * k, S.y(x * k, z * k), z * k, -g.gx * m, 1, -g.gz * m, c);
  };
  const put = (P, c, from) => {
    for (let i = from; i < todo.length; i++) {
      const [col, ...f] = todo[i],
        rest = [];
      let on = P;
      for (const q of f) {
        const [a, b] = cut(on, q);
        if (b) rest.push(b);
        if (!(on = a)) break;
      }
      if (!on) continue; // cut for nothing: go on with the whole piece
      put(on, col, i + 1);
      for (const b of rest) put(b, c, i + 1);
      return;
    }
    const at = P.map((q) => v(q, c));
    for (let i = 1; i < at.length - 1; i++) s.tri(at[0], at[i + 1], at[i]);
  };
  for (let m = 0; m < M; m++)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU,
        b = ((i + 1) / N) * TAU,
        [p, q] = [rs[m], rs[m + 1]],
        P = [[cos(a) * p, sin(a) * p], [cos(a) * q, sin(a) * q], [cos(b) * q, sin(b) * q]]; // prettier-ignore
      if (m) P.push([cos(b) * p, sin(b) * p]);
      put(P, L.tones[0], 0);
    }
}
function outside(s, S, L, colours) {
  const r = dice(77),
    ro = R + RIM,
    foot = R * L.foot, // it stands on a smaller ring than it opens to
    y0 = -LIFT + 0.002,
    top = (t) => S.y(cos(t) * IN, sin(t) * IN),
    open = (t) => (S.gaps.length ? S.open(cos(t), sin(t)) : 0),
    // where a Big Ripper stands, the edge has their colour
    seat = (t) => {
      const d = (a) => abs(((t - a + Math.PI * 3) % TAU) - Math.PI);
      return d(-Math.PI / 2) < L.seat ? 0 : d(Math.PI / 2) < L.seat ? 1 : -1;
    },
    each = N / L.cuts;
  for (let i = 0; i < N; i++) {
    const t0 = (i / N) * TAU,
      t1 = ((i + 1) / N) * TAU,
      m = (t0 + t1) / 2,
      who = seat(m),
      n = Math.floor((i + each / 2) / each),
      paintOf = (k) =>
        who >= 0 ? colours[who] : open(m) > 0.5 ? L.door : L.rim[(n + (L.mark === 4 && k > 1 ? 1 : 0)) % L.rim.length],
      e = (t, rr, y, nx, ny, c) => s.v(cos(t) * rr, top(t) + y, sin(t) * rr, cos(t) * nx, ny, sin(t) * nx, c);
    // up, over and down: three flat planes
    const ring = [
      [IN, 0, -0.9, 0.5],
      [R + 0.016, 0.018, -0.5, 1],
      [ro - 0.016, 0.018, 0.3, 1],
      [ro, -0.002, 1, 0.5],
      [ro, -0.05, 1, 0],
    ];
    for (let k = 0; k < 4; k++) {
      const [ra, ya, na, ma] = ring[k],
        [rb, yb, nb, mb] = ring[k + 1],
        c = paintOf(k);
      s.quad(e(t0, ra, ya, na, ma, c), e(t1, ra, ya, na, ma, c), e(t1, rb, yb, nb, mb, c), e(t0, rb, yb, nb, mb, c));
    }
  }
  // two posts at every door
  for (const g of S.gaps) {
    const a = atan2(g.z, g.x);
    for (const k of [-1, 1]) {
      const t = a + (k * SHAPES[S.id].gaps.from * Math.PI) / 180,
        x = cos(t) * (R + RIM / 2),
        z = sin(t) * (R + RIM / 2),
        y = top(t);
      s.turned(x, z, [[0.034, y - 0.02], [0.034, y + 0.06], [0, y + 0.06]], '#e4502f'); // prettier-ignore
      s.turned(x, z, [[0.02, y + 0.06], [0.043, y + 0.078], [0.043, y + 0.1], [0.02, y + 0.12], [0, y + 0.122]], CREAM); // prettier-ignore
    }
  }
  // the staves: flat boards that lean out, painted by turns, each with a simple shape on it
  const C = L.boards,
    P = (t, k, o = 0, h = t) => {
      const q = foot + (ro - 0.02 - foot) * k + o;
      return [cos(t) * q, y0 + (top(h) - 0.045 - y0) * k, sin(t) * q];
    };
  for (let i = 0; i < STAVES; i++) {
    const w = TAU / STAVES,
      a = i * w + 0.006,
      b = (i + 1) * w - 0.006,
      m = (a + b) / 2,
      n = [cos(m), -(ro - foot) / 0.4, sin(m)],
      c = C[i % C.length],
      // on the flat board between two corners: u across, k up
      on = (u, k, o = 0.003) => {
        // the board is flat, but where the edge dips it is sawn to follow it
        const h = a + (b - a) * u,
          A = P(a, k, o, h),
          B = P(b, k, o, h);
        return A.map((q, j) => q + (B[j] - q) * u);
      },
      box = (u0, u1, k0, k1, col, o) => {
        const m = S.gaps.length ? 5 : 1,
          d = (u1 - u0) / m;
        for (let j = 0, u = u0; j < m; j++, u += d)
          s.poly([on(u, k0, o), on(u, k1, o), on(u + d, k1, o), on(u + d, k0, o)], n, col);
      };

    box(0, 1, 0, 1, c, 0);
    // the gap to the next one
    s.poly([P(b, 0, -0.004), P(b, 1, -0.004), P(b + 0.012, 1, -0.004), P(b + 0.012, 0, -0.004)], n, '#6b4038');
    if (L.mark === 3) {
      // two hoops hold it together
      for (const k of [0.16, 0.7]) box(-0.04, 1.04, k, k + 0.12, L.rim[0], 0.008);
    } else if (L.mark === 4) {
      for (let k = 0; k < 4; k++) for (const u of [0, 1]) if ((k + u) % 2) box(u / 2, u / 2 + 0.5, k / 4, k / 4 + 0.25, C[(i + 1) % 2]); // prettier-ignore
    } else if (c === CREAM) {
      const other = C.filter((q) => q !== CREAM),
        q = other[(i >> 1) % other.length],
        kind = L.mark === 0 ? (i >> 1) % 3 : L.mark,
        shape =
          kind === 0
            ? [[0.5, 0.2], [0.24, 0.5], [0.5, 0.8], [0.76, 0.5]] // prettier-ignore
            : kind === 1
              ? [[0.22, 0.26], [0.5, 0.78], [0.78, 0.26]] // prettier-ignore
              : [[0.34, 0.24], [0.22, 0.42], [0.34, 0.6], [0.5, 0.82], [0.66, 0.6], [0.78, 0.42], [0.66, 0.24]]; // prettier-ignore
      if (kind === 5)
        for (const k of [0.32, 0.68])
          s.poly(Array.from({ length: 12 }, (_, j) => on(0.5 - 0.2 * cos((j / 12) * TAU), k + 0.13 * sin((j / 12) * TAU))), n, q); // prettier-ignore
      else s.poly(shape.map(([u, k]) => on(u, k)), n, q); // prettier-ignore
    } else {
      box(0, 1, 0.1, 0.2, CREAM);
      // the paint did not reach the bottom
      box(0, 1, 0, 0.045 + r() * 0.02, i % 3 ? WOOD2 : WOOD);
    }
  }
}
const skin = () => paint({ vertexColors: true, kind: 'prop', brush: 0.4, gloss: 0, rim: 0, side: THREE.DoubleSide });
export class Bowl {
  constructor({ arena = 'round', colours = ['#f2552c', '#3f4bd1'] } = {}) {
    const S = (this.shape = shapeOf(arena)),
      L = LOOK[S.id],
      s = new Sheet();
    this.arena = S.id;
    this.root = new THREE.Group();
    this.inside = new THREE.Group();
    this.inside.position.y = LIFT;
    this.lift = LIFT;
    this.root.add(this.inside);
    inside(s, S, L);
    outside(s, S, L, colours);
    this.mesh = s.mesh(skin());
    this.inside.add(this.mesh);
  }
  dispose() {
    this.root.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
/** a ring that lies on the surface. Middle at 0,0 */
export function ringOn(r0, r1, n = 72, up = 0.004, arena = 'round') {
  const p = [],
    ix = [],
    S = shapeOf(arena);
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * TAU;
    for (const q of [r0, r1]) {
      const r = min(q, IN);
      p.push(cos(t) * q, S.y(cos(t) * r, sin(t) * r) + up, sin(t) * q);
    }
    if (i) ix.push(2 * i - 2, 2 * i, 2 * i + 1, 2 * i - 2, 2 * i + 1, 2 * i - 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  return g;
}
/** the whole surface as one sheet, a hair above it: for marks that a shader draws. n rings of m corners */
export function sheetOn(arena = 'round', up = 0.004, n = 40, m = 96) {
  const S = shapeOf(arena),
    p = [0, S.y(0, 0) + up, 0],
    ix = [];
  for (let k = 1; k <= n; k++)
    for (let i = 0; i < m; i++) {
      const t = (i / m) * TAU,
        r = (k / n) * (R - 0.004),
        x = cos(t) * r,
        z = sin(t) * r,
        a = 1 + (k - 1) * m + i,
        b = 1 + (k - 1) * m + ((i + 1) % m);
      p.push(x, S.y(x, z) + up, z);
      if (k === 1) ix.push(0, b, a);
      else ix.push(a, a - m, b - m, a, b - m, b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  return g;
}
const pics = {};
/** a cut-out picture of an arena, seen as in a battle but from a little higher. The same canvas every time: draw it, do not change it */
export function thumb(R3, arena, px = 200) {
  const id = shapeOf(arena).id;
  return (pics[id + px] ||= (() => {
    const b = new Bowl({ arena: id }),
      c = shoot(R3, b.root, { px, turn: -Math.PI / 2, pitch: 0.62, middle: [0, 0.16, 0], radius: R + RIM });
    b.dispose();
    return c;
  })());
}
/** the same boards and paint, for somebody who cannot see over the edge */
export function crate(h, colour) {
  const s = new Sheet(),
    w = 0.29,
    d = 0.24,
    box = (x0, x1, y0, y1, z0, z1, c) => {
      s.poly([[x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]], [0, 1, 0], c); // prettier-ignore
      s.poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], c); // prettier-ignore
      s.poly([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], c); // prettier-ignore
      s.poly([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], c); // prettier-ignore
      s.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], c); // prettier-ignore
    };
  const n = h > 0.3 ? 3 : 2,
    b = (h - 0.03) / n;
  for (let i = 0; i < n; i++) box(-w, w, i * b, (i + 1) * b - 0.012, -d, d, i % 2 ? CREAM : colour);
  for (const x of [-w, w]) for (const z of [-d, d]) box(x - 0.03, x + 0.03, 0, h - 0.03, z - 0.03, z + 0.03, WOOD2);
  box(-w - 0.045, w + 0.045, h - 0.03, h, -d - 0.045, d + 0.045, WOOD);
  return s.mesh(skin());
}
