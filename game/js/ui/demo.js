// A signature move, shown instead of explained: a small painted loop of our own town, one drawing per move.
//
//   const d = demo(canvas, 'swap', '#f2552c', look)     starts at once and stops by itself when the canvas leaves the page
//   d.show('zip', '#ffd56b', look)                      another move, by somebody else
// look: { film } from film() in figure.js: small pictures of their own body throwing. While there are none yet it draws them itself, from
//   { skin, hair, tip, long 0..1, legs, hat: { peak, main, edge }, phones }, colours as '#rrggbb' (sketch() in figure.js)
// With reduced motion it shows the telling moment as a still.
import { drawn } from '../map/pictures.js';
import { dice } from './shapes.js';
const C = { sky: '#8fd0ee', wall: '#f3b98c', wall2: '#c97f7c', floor: '#ffdca6', floor2: '#e79a78', ink: '#1e1b45', cream: '#fff8e8', gold: '#ffd56b', can: '#59bdbb', can2: '#2f7f8a', mark: '#e8447a' }; // prettier-ignore
const lerp = (a, b, t) => a + (b - a) * t,
  cl = (t) => Math.max(0, Math.min(1, t)),
  // how far along t is between a and b
  at = (t, a, b) => cl((t - a) / (b - a)),
  soft = (t) => t * t * (3 - 2 * t),
  arc = (p, q, h, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u) + 4 * h * u * (1 - u)];
/** along a list of points, a share of the whole way */
const along = (P, u) => {
  const L = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1]));
  let d = cl(u) * L.reduce((a, b) => a + b, 0);
  for (let i = 0; i < L.length; i++) {
    if (d <= L[i] || i === L.length - 1) return arc(P[i], P[i + 1], 0, cl(d / L[i]));
    d -= L[i];
  }
};
const ME = [1.5, 0],
  HAND = [2.2, 2.1],
  CAN = [8.6, 0.95],
  BALL = 0.42,
  METRE = 1.88; // of a real person, in these units
/*
 * The stage is 10 wide and 5.6 high, the floor is 0. Each move: s seconds long, still = the telling moment, props drawn behind,
 * f(t) = { b: ball x y, r: its size, me: feet x y, pose: 'throw' | 'up' | 'kick', ring: [x, y, size 0..1], ghost, line }
 */
const MOVES = {
  swap: {
    s: 2.6,
    still: 0.52,
    f(t) {
      const u = at(t, 0.12, 0.62),
        p = arc(HAND, [8.4, 1.6], 1.5, u);
      if (t < 0.46) return { b: p, pose: t < 0.14 ? 'wind' : 'throw' };
      const q = arc(HAND, [8.4, 1.6], 1.5, at(0.46, 0.12, 0.62)),
        d = at(t, 0.52, 0.7);
      return {
        b: [HAND[0], Math.max(BALL, lerp(HAND[1], BALL, d * d))],
        me: [q[0], (q[1] - 1) * (1 - d * d)],
        pose: 'up',
        ring: t < 0.62 ? [q[0], q[1], at(t, 0.46, 0.62)] : null,
        ring2: t < 0.62 ? [HAND[0], HAND[1], at(t, 0.46, 0.62)] : null,
        cut: 0.46,
      };
    },
  },
  freeze: {
    s: 2.8,
    still: 0.5,
    props: ['can'],
    f(t) {
      const stop = [5.6, 3.9];
      if (t < 0.32) return { b: arc(HAND, stop, 0.3, at(t, 0.1, 0.32)), pose: t < 0.12 ? 'wind' : 'throw' };
      if (t < 0.62)
        return { b: stop, pose: 'throw', ring: [...stop, 0.45 + 0.08 * Math.sin(t * 60)], line: [stop, CAN] };
      return { b: arc(stop, CAN, 0, at(t, 0.62, 0.76)), pose: 'up' };
    },
  },
  steer: {
    s: 2.8,
    still: 0.6,
    props: ['posts'],
    f(t) {
      const u = at(t, 0.1, 0.8),
        x = lerp(HAND[0], 9.2, u);
      return { b: [x, 2.1 + Math.sin(u * Math.PI * 3) * 1.45 * cl(u * 5)], pose: t < 0.12 ? 'wind' : 'steer' };
    },
  },
  giant: {
    s: 2.6,
    still: 0.47,
    f(t) {
      const r = BALL * lerp(1, 3.3, soft(at(t, 0.2, 0.3)) - soft(at(t, 0.76, 0.86))),
        P = [HAND, [4.7, r], [7, r], [9.4, r]],
        i = t < 0.4 ? 0 : t < 0.62 ? 1 : 2,
        T = [0.1, 0.4, 0.62, 0.84];
      const p = arc(P[i], P[i + 1], [1.5, 1.5, 0.8][i], at(t, T[i], T[i + 1]));
      return { b: [p[0], Math.max(p[1], r)], r, pose: t < 0.12 ? 'wind' : 'throw', ring: i && at(t, T[i], T[i] + 0.1) < 1 ? [P[i][0], 0.1, at(t, T[i], T[i] + 0.1)] : null }; // prettier-ignore
    },
  },
  rewind: {
    s: 2.8,
    still: 0.62,
    props: ['wall'],
    f(t) {
      const P = [HAND, [4.4, 3.4], [7.58, 2.6], [6.2, 1.2]],
        u = t < 0.45 ? at(t, 0.1, 0.45) : 1 - at(t, 0.52, 0.86);
      return { b: along(P, u), pose: t < 0.12 ? 'wind' : t > 0.5 ? 'steer' : 'throw', dash: t > 0.45 && t < 0.88 ? P : null }; // prettier-ignore
    },
  },
  volley: {
    foot: true, // no throw
    s: 2.4,
    still: 0.43,
    props: ['can'],
    f(t) {
      const foot = [2.5, 0.9];
      return t < 0.4
        ? { b: arc([6.4, 3.6], foot, 0.9, at(t, 0.02, 0.4)), pose: 'up' }
        : { b: arc(foot, CAN, 2.1, at(t, 0.4, 0.78)), pose: 'kick', ring: t < 0.52 ? [...foot, at(t, 0.4, 0.52)] : null }; // prettier-ignore
    },
  },
  ghost: {
    s: 2.4,
    still: 0.47,
    props: ['slab', 'can'],
    f(t) {
      const b = arc(HAND, CAN, 1.5, at(t, 0.1, 0.72));
      return { b, pose: t < 0.12 ? 'wind' : 'throw', ghost: Math.abs(b[0] - 5.35) < 0.9 };
    },
  },
  roller: {
    s: 2.8,
    still: 0.55,
    props: ['block'],
    f(t) {
      return { b: along([HAND, [5.98, 1.5], [5.98, 3.92], [9.6, 3.92]], at(t, 0.1, 0.86)), pose: t < 0.12 ? 'wind' : 'throw' }; // prettier-ignore
    },
  },
  pinball: {
    s: 2.6,
    still: 0.6,
    props: ['marks'],
    f(t) {
      const u = at(t, 0.1, 0.8);
      return { b: along([HAND, ...MARKS, [3.4, 0.6]], u), pose: t < 0.12 ? 'wind' : 'throw', hit: MARKS.filter((_, i) => u > [0.26, 0.5, 0.74][i]).length }; // prettier-ignore
    },
  },
  zip: {
    flown: 0.66,
    s: 2.6,
    still: 0.55,
    props: ['ledge'],
    f(t) {
      const top = [8.4, 2.46];
      if (t < 0.38) return { b: arc(HAND, top, 0.9, at(t, 0.1, 0.38)), pose: t < 0.12 ? 'wind' : 'throw' };
      const u = soft(at(t, 0.44, 0.66)),
        me = arc(ME, [7.1, 2.04], 0.7, u);
      return { b: top, me, pose: 'up', line: u < 1 ? [[me[0] + 0.7, me[1] + 2.1], top] : null };
    },
  },
  bubble: {
    s: 2.8,
    still: 0.5,
    props: ['can'],
    f(t) {
      const from = [5.4, 2.6],
        over = [CAN[0], 4.3];
      if (t < 0.28) return { b: arc(HAND, from, 0.8, at(t, 0.1, 0.28)), pose: t < 0.12 ? 'wind' : 'throw' };
      if (t < 0.68) {
        const u = soft(at(t, 0.28, 0.66));
        return { b: [lerp(from[0], over[0], u), lerp(from[1], over[1], u) + Math.sin(u * 9) * 0.12], bub: 0.95, pose: 'throw' }; // prettier-ignore
      }
      const d = at(t, 0.68, 0.8);
      return { b: [over[0], lerp(over[1], CAN[1], d * d)], pose: 'up', ring: d < 1 ? [...over, d] : null };
    },
  },
  wall: {
    s: 2.6,
    still: 0.52,
    props: ['can'],
    f(t) {
      const hit = [6.1, 2.7],
        can = [3.9, CAN[1]]; // it comes back to a can on this side
      return t < 0.42
        ? { b: arc(HAND, hit, 0.6, at(t, 0.1, 0.42)), pose: t < 0.12 ? 'wind' : 'throw', spring: at(t, 0.32, 0.4), can }
        : { b: arc(hit, can, 1.1, at(t, 0.42, 0.74)), pose: 'up', spring: t > 0.86 ? 0 : 1, give: Math.sin(at(t, 0.42, 0.6) * Math.PI) * 0.35, ring: t < 0.54 ? [...hit, at(t, 0.42, 0.54)] : null, can }; // prettier-ignore
    },
  },
};
Object.assign(MOVES, {
  portal: {
    s: 2.6,
    still: 0.52,
    props: ['can', 'holes'],
    f(t) {
      if (t < 0.42) {
        const u = at(t, 0.1, 0.4);
        return { b: arc(HAND, HOLES[0], 0.6, u), r: BALL * (1 - 0.5 * at(u, 0.88, 1)), hide: u === 1, pose: t < 0.12 ? 'wind' : 'throw', in: at(t, 0.38, 0.42) }; // prettier-ignore
      }
      const d = at(t, 0.46, 0.7);
      return { b: [CAN[0], lerp(HOLES[1][1], CAN[1], d * d)], hide: t < 0.46, cut: 0.46, pose: 'up', in: 1, ring: t < 0.6 ? [...HOLES[1], at(t, 0.44, 0.6)] : null }; // prettier-ignore
    },
  },
  anchor: {
    s: 3.2,
    still: 0.44,
    props: ['can', 'hook'],
    f(t) {
      const L = 2.8,
        on = (a) => [HOOK[0] + L * Math.sin(a), HOOK[1] - L * Math.cos(a)],
        A = [-0.62, 0.66, -0.5, 0.66], // there, back, and there again
        T = [0.26, 0.42, 0.56, 0.7];
      if (t < T[0]) return { b: arc(HAND, on(A[0]), 0.5, at(t, 0.08, T[0])), pose: t < 0.12 ? 'wind' : 'throw' };
      if (t < T[3]) {
        const i = t < T[1] ? 0 : t < T[2] ? 1 : 2,
          b = on(lerp(A[i], A[i + 1], soft(at(t, T[i], T[i + 1]))));
        return { b, line: [HOOK, b], pose: 'throw', ring: t < 0.34 ? [...HOOK, at(t, 0.26, 0.34)] : null };
      }
      return { b: arc(on(A[3]), CAN, 0.7, at(t, T[3], 0.86)), pose: 'up' };
    },
  },
});
Object.assign(MOVES, {
  corner: {
    s: 2.6,
    still: 0.6,
    props: ['can'],
    f(t) {
      // straight along, a right angle, straight down into the can
      const turn = [CAN[0], 4.3];
      return t < 0.5
        ? { b: arc(HAND, turn, 0.3, at(t, 0.1, 0.5)), pose: t < 0.12 ? 'wind' : 'throw' }
        : { b: arc(turn, CAN, 0, at(t, 0.5, 0.74)), pose: 'up', ring: t < 0.64 ? [...turn, at(t, 0.5, 0.64)] : null };
    },
  },
  echo: {
    s: 2.8,
    still: 0.5,
    props: ['can'],
    f(t) {
      const air = [5.2, 1.9];
      return t < 0.46
        ? { b: arc(HAND, air, 1.2, at(t, 0.1, 0.46)), pose: t < 0.12 ? 'wind' : 'throw' }
        : {
            b: arc(air, CAN, 1.9, at(t, 0.46, 0.8)),
            pose: 'up',
            floor: t < 0.78 ? [air[0], air[1] - BALL, at(t, 0.46, 0.78)] : null,
          };
    },
  },
});
/** in here, out there */
const HOLES = [
  [5.7, 2.1],
  [8.6, 4.75],
];
const HOOK = [5.5, 5.1];
const MARKS = [
  [5.2, 4.6],
  [8.9, 2.9],
  [6.2, 0.45],
];
export function demo(canvas, id, colour, look) {
  let g = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let m, col, who, t0, raf;
  const poly = (c, P) => {
      g.fillStyle = c;
      g.beginPath();
      P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
      g.fill();
    },
    box = (c, x, y, w, h) => poly(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), // prettier-ignore
    disc = (c, x, y, r) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    },
    limb = (c, w, ...P) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
      g.stroke();
    };
  /** a flat shape with an ink line round it: P in order, c its colour */
  const inked = (c, P, w = 0.13) => {
    g.lineWidth = w * 2;
    g.strokeStyle = C.ink;
    g.beginPath();
    P.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
    g.closePath();
    g.stroke();
    poly(c, P);
  };
  const block = (x, y, w, h, c, c2, lip) => {
    inked(c, [[x, y], [x + w, y], [x + w - 0.05, y + h], [x + 0.03, y + h + 0.05]]); // prettier-ignore
    poly(c2, [[x, y], [x + w, y], [x + w, y + h * 0.5], [x, y + h * 0.28]]); // prettier-ignore
    if (lip) box(lip, x, y + h - 0.22, w - 0.03, 0.24);
  };
  const PROP = {
    can(q) {
      const x = q.can ? q.can[0] - CAN[0] : 0;
      inked(C.can, [[7.95 + x, 0], [9.25 + x, 0], [9.4 + x, 1.12], [7.8 + x, 1.16]]); // prettier-ignore
      poly(C.can2, [[8.75 + x, 0], [9.25 + x, 0], [9.4 + x, 1.12], [8.9 + x, 1.12]]); // prettier-ignore
      poly(C.ink, [[7.98 + x, 1.12], [9.24 + x, 1.08], [9.16 + x, 0.9], [8.06 + x, 0.92]]); // prettier-ignore
      box(C.cream, 7.9 + x, 0.4, 1.4, 0.2);
    },
    wall() {
      block(8, 0, 2.4, 5.6, '#f2552c', '#d13048');
      for (const [x, y] of [[8.5, 1], [9.2, 1.7], [8.6, 3.6], [9.3, 4.3]]) box('#d13048', x, y, 0.62, 0.2); // prettier-ignore
    },
    slab(q) {
      g.globalAlpha = q.ghost ? 0.5 : 1;
      block(4.95, 0, 0.8, 4.5, '#b9a5e8', '#957dd6', C.gold);
      g.globalAlpha = 1;
    },
    block() {
      block(6.4, 0, 3.9, 3.5, '#ff8fc0', '#c4357f', C.gold);
      block(7.5, 0.9, 0.95, 1.35, C.gold, '#f29334');
    },
    ledge() {
      block(6.4, 0, 3.9, 2, '#8fe3cf', '#59bdbb', C.gold);
      block(8.3, 0, 0.95, 1.25, '#3f4bd1', '#2f2c9c');
    },
    /** two mooring posts, and the sign of the fish shop between them */
    posts() {
      for (const x of [3.6, 7.9]) {
        block(x, 0, 0.62, 1.95, '#f2552c', '#d13048');
        box(C.cream, x, 0.75, 0.6, 0.42);
        inked(C.gold, [[x - 0.14, 1.95], [x + 0.76, 1.95], [x + 0.66, 2.3], [x - 0.04, 2.3]]); // prettier-ignore
      }
      limb(C.ink, 0.14, [6.1, 5.7], [6.1, 4]);
      block(5.55, 2.75, 1.15, 1.45, '#3f4bd1', '#2f2c9c');
      disc(C.cream, 6.1, 3.5, 0.33);
      poly(C.cream, [[6.1, 3.5], [6.5, 3.02], [5.72, 3.02]]); // prettier-ignore
    },
    /** two holes with a painted rim: one standing up, one lying over the can */
    holes(q) {
      const oval = (c, [x, y], a, b) => {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x, y, a, b, 0, 0, 7);
        g.fill();
      };
      for (const [i, a, b] of [
        [0, 0.42, 1],
        [1, 1, 0.36],
      ]) {
        // prettier-ignore
        const k = i ? q.in || 0.25 : 1 + 0.12 * Math.sin((q.in || 0) * Math.PI);
        oval(C.ink, HOLES[i], a * k + 0.3, b * k + 0.3);
        oval(i ? C.gold : '#b9a5e8', HOLES[i], a * k + 0.18, b * k + 0.18);
        oval(C.ink, HOLES[i], a * k, b * k);
      }
    },
    hook() {
      disc(C.ink, ...HOOK, 0.42);
      disc(C.gold, ...HOOK, 0.3);
      disc(C.ink, ...HOOK, 0.12);
    },
    marks(q) {
      MARKS.forEach(([x, y], i) => {
        disc(C.ink, x, y, 0.76);
        disc(q.hit > i ? C.gold : C.mark, x, y, 0.63);
        disc(C.cream, x, y, 0.38);
        disc(C.ink, x, y, 0.14);
      });
    },
  };
  // from the side, looking to the right. x, y: the middle of the head
  const head = (x, y) => {
    const hair = who?.hair,
      long = hair && who.long > 0.3 ? who.long * 1.05 : 0,
      dome = (c, r, from, to, dx = 0, dy = 0) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x + dx, y + dy, r, from, to);
        g.fill();
      };
    // a lock down the back, a little wider than the neck, with its own colour at the end
    if (long) {
      poly(hair, [[x - 0.38, y + 0.1], [x + 0.08, y + 0.1], [x - 0.02, y - long * 0.8], [x - 0.3, y - long], [x - 0.46, y - long * 0.75]]); // prettier-ignore
      if (who.tip) poly(who.tip, [[x - 0.43, y - long * 0.55], [x + 0.01, y - long * 0.55], [x - 0.02, y - long * 0.8], [x - 0.3, y - long], [x - 0.46, y - long * 0.75]]); // prettier-ignore
    }
    disc(who?.skin || '#e0956b', x, y, 0.33);
    if (!who) return dome(C.ink, 0.35, 0.35, Math.PI + 0.25, -0.02, 0.06);
    if (hair) {
      dome(hair, 0.38, 0.45, Math.PI + 0.75, -0.04, 0.05);
      // in front of the ear
      if (long) poly(hair, [[x - 0.2, y + 0.2], [x + 0.06, y + 0.24], [x - 0.02, y - Math.min(long, 0.5)], [x - 0.24, y - Math.min(long, 0.6)]]); // prettier-ignore
    }
    const hat = who.hat;
    if (hat) {
      dome(hat.main, 0.39, 0.12, Math.PI + 0.12, -0.03, 0.1);
      // a peak in front or behind, or a turned-up edge all round
      if (hat.peak) limb(hat.edge, 0.1, [x + 0.2 * hat.peak, y + 0.17], [x + 0.62 * hat.peak, y + 0.13]);
      else limb(hat.edge, 0.13, [x - 0.36, y + 0.08], [x + 0.32, y + 0.17]);
    }
    if (who.phones) {
      g.strokeStyle = who.phones;
      g.lineWidth = 0.09;
      g.beginPath();
      g.arc(x - 0.04, y + 0.05, 0.42, 0.5, Math.PI * 0.95);
      g.stroke();
      disc(who.phones, x - 0.08, y - 0.02, 0.15);
    }
  };
  // the picture is one patch of paint with a dry end, and an ink patch under it
  const edge = (() => {
      const r = dice(40961),
        P = [[0.1, 5.55], [2.5, 5.68], [5, 5.6], [7.6, 5.7], [9.62, 5.62]]; // prettier-ignore
      // the fingers of the brush, from top to bottom
      let y = 5.62;
      for (const [h, out] of [
        [1.5, 9.84],
        [1.05, 9.6],
        [1.9, 9.9],
        [1.62, 9.66],
      ]) {
        // prettier-ignore
        for (let k = 0; k <= 5; k++) {
          const a = (k / 5 - 0.5) * Math.PI;
          P.push([out - 0.16 + 0.16 * Math.cos(a), y - h * (0.5 + 0.47 * Math.sin(a))]);
        }
        y -= h;
        P.push([out - 0.3 - r() * 0.12, y]);
      }
      return [...P, [7, -0.5], [4.6, -0.42], [2, -0.52], [0.14, -0.44], [0.02, 1.4], [0.12, 3.2]]; // prettier-ignore
    })(),
    patch = () => {
      g.beginPath();
      edge.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
      g.closePath();
    };
  /** the square at the bottom of the painted steps: the cat's wall, the steps, the last house. Painted once for every size */
  let town = null;
  const paintTown = (top) => {
    town = document.createElement('canvas');
    town.width = canvas.width;
    town.height = canvas.height;
    const live = g;
    g = town.getContext('2d');
    g.setTransform(live.getTransform());
    g.lineCap = g.lineJoin = 'round';
    box(C.sky, 0, -1, 10, top + 2);
    poly('#fff1d6', [[0, 4.9], [1.4, 5.3], [3.6, 5.1], [4.4, 4.7], [2, 4.5]]); // prettier-ignore
    // the last house, its window lit
    box('#e8447a', -0.2, 0, 1.1, 5.1);
    box('#c4357f', -0.2, 0, 1.1, 1.6);
    poly('#3f4bd1', [[-0.2, 5.05], [1.1, 4.85], [1.1, 5.15], [-0.2, 5.4]]); // prettier-ignore
    box(C.gold, 0.12, 2.9, 0.5, 1.1);
    // the steps: every front painted in two or three pieces, a pale edge on each, lower and narrower as they climb. A rail goes up with them
    const R = ['#f2552c', '#ffc24a', '#35a99c', '#e8447a', '#3f4bd1', '#8a3fa0'],
      r = dice(7177);
    let y = 0;
    for (let i = 0; y < 4.6; i++) {
      const h = 0.66 * 0.9 ** i + 0.06,
        a = 0.6 + i * 0.13,
        cut = a + (3.2 - a) * (0.25 + r() * 0.5);
      box(R[(i * 2) % 6], a, y, 3.2 - a, h);
      box(R[(i * 2 + 3 + (i % 3)) % 6], cut, y, 3.2 - cut, h);
      box('#fff1d6', a - 0.04, y + h - 0.13, 3.24 - a, 0.13);
      y += h;
    }
    limb('#4a2747', 0.1, [0.72, 0.2], [0.72, 1.7], [1.9, 5.6]);
    limb('#4a2747', 0.08, [1.28, 1.9], [1.28, 3.5]);
    // the cat on its wall
    const cat = drawn('mural', 5.8, 4.94);
    g.save();
    g.translate(3.15, 4.95);
    g.scale(1, -1);
    g.drawImage(cat, 0, 0, 6.95, 5.45);
    g.restore();
    box('#f3b98c', 3.05, 4.9, 7.2, 0.2);
    box('#4a2747', 3.05, -0.2, 0.14, 5.1);
    // evening lies over all of it, so whoever throws in front of it is the brightest thing there
    g.globalCompositeOperation = 'multiply';
    box('#a99fdc', 0, -1, 10, top + 2);
    poly('#8f86cf', [[3.1, 0], [10, 0], [10, 1.4], [3.1, 0.7]]); // prettier-ignore
    g.globalCompositeOperation = 'source-over';
    // the ground in the last light
    poly(C.floor, [[-0.1, 0.1], [4, 0.04], [10.1, 0.12], [10.1, -1], [-0.1, -1]]); // prettier-ignore
    poly(C.floor2, [[-0.1, -0.2], [5, -0.3], [10.1, -0.16], [10.1, -1], [-0.1, -1]]); // prettier-ignore
    g = live;
  };
  /** themselves: one picture out of the film of their own throw */
  const filmed = ([x, y], i) => {
    const F = who.film,
      h = F.tall * METRE,
      c = F.canvas.width / F.size;
    g.save();
    g.translate(x - h / 2, y + F.low * METRE + h);
    g.scale(1, -1);
    g.drawImage(F.canvas, (i % c) * F.size, Math.floor(i / c) * F.size, F.size, F.size, 0, 0, h, h);
    g.restore();
  };
  const person = ([x, y], pose) => {
    const s = pose === 'up' ? [[0.62, 2.5], [-0.35, 2.4]] : pose === 'wind' ? [[-0.6, 1.9], [0.5, 1.5]] : pose === 'kick' ? [[-0.6, 1.8], [0.55, 1.8]] : pose === 'steer' ? [[0.75, 1.75], [0.6, 1.35]] : [[0.7, 2.05], [-0.4, 1.1]], // prettier-ignore
      leg = pose === 'kick' ? [0.95, 0.75] : [0.28, 0];
    const legs = who?.legs || C.ink;
    limb(legs, 0.27, [x - 0.02, y + 1], [x - 0.3, y + 0.5], [x - 0.28, y + 0.1]);
    limb(
      legs,
      0.27,
      [x + 0.04, y + 1],
      [x + 0.32, y + (pose === 'kick' ? 0.85 : 0.52)],
      [x + leg[0], y + leg[1] + 0.1],
    );
    limb(col, 0.21, [x - 0.05, y + 1.6], [x + s[1][0], y + s[1][1]]);
    limb(col, 0.62, [x, y + 1.15], [x + 0.02, y + 1.55]);
    limb(col, 0.21, [x + 0.05, y + 1.6], [x + s[0][0], y + s[0][1]]);
    head(x + 0.06, y + 2.18);
  };
  const draw = (t) => {
    const W = canvas.clientWidth,
      H = canvas.clientHeight,
      dpr = Math.min(2, devicePixelRatio || 1);
    if (!W) return;
    if (canvas.width !== Math.round(W * dpr)) {
      town = null;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const k = canvas.width / 10;
    g.setTransform(k, 0, 0, -k, 0, canvas.height - k * 0.55);
    g.lineCap = g.lineJoin = 'round';
    const top = canvas.height / k;
    if (!town) paintTown(top);
    g.clearRect(0, -1, 10, top + 1);
    g.save();
    g.translate(0.09, -0.12);
    patch();
    g.fillStyle = C.ink;
    g.fill();
    g.restore();
    g.save();
    patch();
    g.clip();
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(town, 0, 0);
    g.restore();
    const q = m.f(t),
      size = q.r || BALL;
    for (const p of m.props || []) PROP[p](q);
    // where it has been: one stroke that thins out
    let last = q.b;
    for (let i = 1; i <= 12; i++) {
      const s = t - i * 0.012;
      if (s < 0 || (q.cut && s < q.cut)) break;
      const b = m.f(s).b;
      g.globalAlpha = 0.85;
      limb('#fff8e8', size * 1.25 * (1 - i / 13), last, b);
      g.globalAlpha = 1;
      last = b;
    }
    if (q.dash) {
      g.setLineDash([0.01, 0.42]);
      limb('#fff8e8', 0.22, ...q.dash);
      g.setLineDash([]);
    }
    if (q.line) limb(C.ink, 0.36, ...q.line), limb(C.gold, 0.18, ...q.line);
    if (q.spring) {
      // it shoots up out of the floor and gives where the ball lands
      const h = 4.4 * q.spring,
        o = q.give || 0;
      limb(C.ink, 0.76, [6.6, 0], [6.6 + o, h * 0.6], [6.6, h]);
      limb(C.gold, 0.5, [6.6, 0], [6.6 + o, h * 0.6], [6.6, h]);
      limb('#fff8e8', 0.12, [6.6, 0.2], [6.6 + o, h * 0.6], [6.6, h * 0.96]);
    }
    // their arm goes back before the picture starts, so the ball leaves the hand when it should
    const me = q.me || ME,
      F = who?.film,
      T = t * m.s + 0.14;
    let hand = 0;
    if (F) {
      const i = q.me
        ? t < (m.flown || 0)
          ? F.at(0.6)
          : F.rest
        : m.foot
          ? q.pose === 'kick'
            ? F.kick
            : F.rest
          : F.at(T);
      filmed(me, i);
      // until then it lies in it, and then it comes from there
      if (!m.foot && !q.me) {
        const u = at(T, 0.38, 0.56);
        hand = [lerp(me[0] + F.hands[i][0] * METRE, q.b[0], u), lerp(me[1] + F.hands[i][1] * METRE, q.b[1], u)];
      }
    } else person(me, q.pose);
    if (q.floor) {
      // a floor that is not there, ringing
      const [x, , u] = q.floor;
      let y = q.floor[1];
      for (const w of [0.9 + u * 0.5, 1.4 + u]) {
        g.globalAlpha = 1 - u * 0.8;
        limb(C.ink, 0.32, [x - w, y], [x + w, y]);
        limb(C.cream, 0.14, [x - w, y], [x + w, y]);
        y -= 0.34;
      }
      g.globalAlpha = 1;
    }
    for (const r of [q.ring, q.ring2])
      if (r) {
        g.globalAlpha = 1 - r[2] * 0.7;
        g.strokeStyle = '#ffd56b';
        g.lineWidth = 0.24 * (1.2 - r[2]);
        g.beginPath();
        g.arc(r[0], r[1], 0.35 + r[2] * 1.1, 0, 7);
        g.stroke();
        g.globalAlpha = 1;
      }
    const [x, y] = hand || q.b,
      r = size,
      roll = -x * 0.9; // striped like the one on the wall
    if (!q.ghost) disc(C.ink, x, y, r + 0.12);
    g.save();
    g.globalAlpha = q.ghost ? 0.7 : 1;
    disc(C.mark, x, y, r);
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.clip();
    g.translate(x, y);
    g.rotate(roll);
    box(C.cream, -r * 0.42, -r, r * 0.66, r * 2);
    box(C.gold, r * 0.24, -r, r * 0.4, r * 2);
    g.restore();
    disc('#ffffff', x - r * 0.34, y + r * 0.42, r * 0.17);
    if (q.bub) {
      g.globalAlpha = 0.35;
      disc('#fff8e8', x, y, q.bub);
      g.globalAlpha = 1;
      g.strokeStyle = '#fff8e8';
      g.lineWidth = 0.09;
      g.beginPath();
      g.arc(x, y, q.bub, 0, 7);
      g.stroke();
      disc('#fff8e8', x - 0.4, y + 0.45, 0.14);
    }
    g.restore();
  };
  const step = (now) => {
    if (!canvas.isConnected) return;
    t0 ??= now;
    draw((((now - t0) / 1000) % (m.s + 0.35)) / m.s > 1 ? 1 : (((now - t0) / 1000) % (m.s + 0.35)) / m.s);
    raf = requestAnimationFrame(step);
  };
  const D = {
    show(next, c, l) {
      who = l;
      m = MOVES[next] || MOVES.swap;
      col = c || col || '#f2552c';
      t0 = undefined;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(still ? () => draw(m.still) : step);
    },
    /** one moment of it, 0 to 1 */
    at: draw,
  };
  D.show(id, colour, look);
  return D;
}
