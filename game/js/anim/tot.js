// How a baby gets about: a fast wobbly toddle with the arms up, a little sway when it stops, a surprised hop, slides and rolls on the
// tummy. A fall is a plop on the bottom, a moment of surprise, and then clapping. Never hurt, never crying.
//
// Centimetres for hips and feet are for legs of the shared length, as everywhere (rig.js measure().step makes them fit).
// OWN[way to move] is looked at by the animator wherever somebody may do a thing entirely their own way.
import { pose, Clip, C, mixPose } from './pose.js';
import { SIGNATURES, make } from './signatures.js';
import { STYLES, IDLES, TOUCH, SIMPLE, AWAIT } from './poses.js';
import { TAU, clamp, ease } from './math.js';
const { hips: H, chest: B } = C,
  open = { curl: 0.12, point: 0.06, thumb: 0 },
  round = { curl: 0.45, point: 0.4, thumb: 0.45 };
/** arms up like somebody on a rope */
const up = { shrug: 10, push: 0, fwd: 62, out: 84, twist: 0, elbow: 62, palm: 0, wrist: -14, ...open },
  BALANCE = pose({ arms: up }),
  ARM = Object.keys(up).flatMap((k) => [C.L[k], C.R[k]]);
const balance = (o, w) => {
  for (const i of ARM) o[i] += (BALANCE[i] - o[i]) * w;
};
/** slow wandering between -1 and 1 */
const drift = (t, n) => Math.sin(t * 2.1 + n * 1.7) * 0.6 + Math.sin(t * 3.7 + n * 4.1) * 0.4;
const belly = { hips: { down: 3, fwd: 5, tilt: 9 }, chest: { bend: -14 } },
  wide = { out: 15, turn: 18, knee: 10 };
const flung = (k) => ({ shrug: 14, push: 0, fwd: 88, out: 104 + k, twist: 0, elbow: 26, palm: 0, wrist: -26, ...open });
const starfish = pose({
  hips: { up: 5, tilt: -4 },
  chest: { bend: -10 },
  head: { down: -10 },
  arms: flung(0),
  footL: { out: 26, up: 22, fwd: 8, heel: 6, turn: 24, knee: 24 },
  footR: { out: 26, up: 22, fwd: 0, heel: 14, turn: 24, knee: 24 },
});
const reachDown = pose({
  hips: { up: 0, fwd: -4, tilt: 6 },
  chest: { bend: -2 },
  head: { down: 8 },
  arms: flung(-14),
  footL: { out: 18, up: 8, fwd: 8, heel: 0, turn: 16, knee: 14 },
  footR: { out: 18, up: 8, fwd: -2, heel: 8, turn: 16, knee: 14 },
});
/** flat on the tummy like a penguin, chin up, arms out in front */
const penguin = (k) =>
    pose({
      hips: { down: 76, fwd: -14, tilt: 86, lean: 5 * k },
      chest: { bend: -20, lean: -5 * k },
      head: { down: -6, tilt: 7 * k },
      L: { shrug: 10, push: 4, fwd: 150, out: 34 + 10 * k, twist: 0, elbow: 14, palm: 0, wrist: -30, ...open },
      R: { shrug: 10, push: 4, fwd: 150, out: 34 - 10 * k, twist: 0, elbow: 14, palm: 0, wrist: -30, ...open },
      footL: { out: 17, up: 16 + 7 * k, fwd: -96, heel: 104, knee: 10 },
      footR: { out: 17, up: 16 - 7 * k, fwd: -96, heel: 104, knee: 10 },
    }),
  ROCK = [penguin(-1), penguin(1)];
const SIT = {
    hips: { down: 82, fwd: -16, tilt: -6 },
    chest: { bend: 8 },
    feet: { fwd: 66, out: 24, up: 9, heel: -66, turn: 16, knee: 10 },
  },
  sit = (arms, more = {}) => pose({ ...SIT, arms, ...more }),
  floorHands = { shrug: 4, push: -4, fwd: -14, out: 44, twist: 0, elbow: 14, palm: 0, wrist: -40, ...open },
  clapArms = { shrug: 5, push: 12, fwd: 50, out: 12, twist: 24, elbow: 72, palm: -12, wrist: -6, ...open },
  /** getting up the way they do: hands on the floor, bottom first */
  bottomUp = pose({
    hips: { down: 26, fwd: -20, tilt: 78 },
    chest: { bend: 22 },
    head: { down: 10 },
    arms: { shrug: 6, push: 10, fwd: 84, out: 14, twist: 0, elbow: 10, palm: 0, wrist: -40, ...open },
    footL: { fwd: 4, ...wide },
    footR: { fwd: -8, ...wide },
  }),
  upright = pose({ ...belly, arms: flung(-20), footL: { fwd: 6, ...wide }, footR: { fwd: -6, ...wide } });
/** down on the bottom at t0, clapping, and up again. The clapping itself is in the hands (`claps` below) */
const plop = (t0, still, claps) => [
    [t0, sit(flung(0), { hips: { down: 85, fwd: -16, tilt: 4 }, head: { down: 8 } })],
    [t0 + 0.1, sit(flung(-10), { hips: { down: 76, fwd: -16, tilt: -10 }, head: { down: -6 } })],
    [t0 + 0.22, sit(floorHands)],
    [t0 + still, sit(floorHands, { head: { down: -4, tilt: 8 } })],
    [t0 + still + 0.16, sit(clapArms, { chest: { bend: 4, lean: 5 } })],
    [t0 + still + 0.16 + claps / 2, sit(clapArms, { chest: { bend: 10, lean: -6 } })],
    [t0 + still + 0.16 + claps, sit(clapArms, { chest: { bend: 4, lean: 4 } })],
  ],
  upAgain = (t) => [
    [t + 0.34, bottomUp],
    [t + 0.62, upright],
  ];
STYLES.tot = {
  bounce: 1.5,
  sway: 3.2,
  arms: 0.25,
  twist: 1.7,
  slouch: 0,
  chin: 0,
  stride: 1,
  poke: 0,
  light: 0.7,
  wide: 0.045,
};
TOUCH.tot = [null, null, null];
IDLES.tot = [
  // belly out, arms a little away from it
  pose({
    ...belly,
    head: { down: -6 },
    arms: { shrug: 4, push: -4, fwd: -4, out: 40, twist: 0, elbow: 34, palm: 0, wrist: -20, ...open },
    footL: { fwd: 3, ...wide },
    footR: { fwd: -3, ...wide },
  }),
  // both hands on the tummy
  pose({
    ...belly,
    head: { down: 12 },
    arms: { shrug: 2, push: 6, fwd: 16, out: 18, twist: 44, elbow: 88, palm: 10, wrist: 10, ...open },
    footL: { fwd: -3, ...wide },
    footR: { fwd: 4, ...wide },
  }),
  // a finger in the mouth
  pose({
    hips: { ...belly.hips, left: 4, lean: -6 },
    chest: { bend: -10, lean: 8 },
    head: { down: 4, tilt: 9 },
    L: {
      shrug: 6,
      push: 8,
      fwd: 44,
      out: 20,
      twist: 40,
      elbow: 128,
      palm: 0,
      wrist: 10,
      curl: 0.9,
      point: 0.1,
      thumb: 0.6,
    },
    R: { shrug: 2, push: -4, fwd: 0, out: 30, twist: 0, elbow: 30, wrist: -10, ...open },
    footL: { fwd: 0, ...wide },
    footR: { fwd: 6, out: 18, turn: 30, knee: 14 },
  }),
];
/** give! */
AWAIT.tot = pose({
  hips: { down: 6, fwd: 2, tilt: 10 },
  chest: { bend: -8 },
  head: { down: -12 },
  arms: { shrug: 14, push: 18, fwd: 104, out: 22, twist: 0, elbow: 12, palm: -40, wrist: -10, ...open },
  footL: { fwd: 4, ...wide },
  footR: { fwd: -4, ...wide },
});
SIMPLE.tot = { one: 0, away: 0, hug: 1, dip: 8, hop: 0, pose: AWAIT.tot };
/** both arms straight up */
const over = {
    shrug: 24,
    push: 6,
    fwd: 172,
    out: 14,
    twist: 0,
    elbow: 4,
    palm: 0,
    wrist: 4,
    curl: 0.34,
    point: 0.22,
    thumb: 0.32,
  },
  thrown = { shrug: 16, push: 14, fwd: 112, out: 66, twist: 0, elbow: 10, palm: 0, wrist: 24, ...open },
  // the body still turned, so that both hands bring the ball up beside the head, not over it. Then it swings round after the ball
  up_ = { shrug: 14, push: 10, fwd: 118, out: 8, twist: 0, elbow: 14, palm: -10, wrist: 6, ...round },
  off = {
    hips: { up: 9, down: 0, fwd: 3, turn: -36, lean: 0, tilt: -4 },
    chest: { bend: -10, turn: -28, lean: 0 },
    head: { down: -10 },
    R: up_,
    L: { ...up_, push: 18, out: -4 },
    footL: { fwd: 4, out: 18, up: 12, turn: 14, knee: 8, heel: 40 },
    footR: { fwd: -4, out: 18, up: 12, turn: 14, knee: 8, heel: 50 },
  };
/** the head is too big to get the arms over: from the tummy, or from between the knees for a big one, up and off the ground with it */
const HEAVE = make({
  two: 1,
  easy: pose({
    hips: { down: 6, fwd: 2, tilt: 10 },
    chest: { bend: -2 },
    head: { down: 8 },
    arms: { shrug: 2, push: 12, fwd: 26, out: 12, twist: 20, elbow: 74, palm: -20, wrist: 6, ...round },
    footL: { fwd: 5, ...wide },
    footR: { fwd: -5, ...wide },
  }),
  // both hands beside the hip: in front of the belly nobody would see the ball from behind
  hold: pose({
    hips: { down: 22, fwd: -10, turn: -34, tilt: 18 },
    chest: { bend: 8, turn: -36 },
    head: { down: -4 },
    R: { shrug: -2, push: 0, fwd: 60, out: 34, twist: 8, elbow: 10, palm: -10, wrist: 6, ...round },
    L: { shrug: 0, push: 16, fwd: 60, out: -12, twist: 20, elbow: 30, palm: -10, wrist: 6, ...round },
    footL: { fwd: 6, ...wide, out: 21, knee: 24 },
    footR: { fwd: -6, ...wide, out: 21, knee: 24 },
  }),
  let_: off,
  snap: { hips: { up: 10, fwd: 8, turn: 4, tilt: 0 }, chest: { bend: -6, turn: 2 }, R: thrown, L: thrown },
  then: [
    [
      0.2,
      pose({
        hips: { down: 8, fwd: 10, tilt: 20 },
        chest: { bend: -6 },
        head: { down: -12 },
        arms: flung(-10),
        footL: { fwd: 12, ...wide },
        footR: { fwd: -10, ...wide },
      }),
    ],
    [0.5, upright],
  ],
  end: 0.8,
});
SIGNATURES.anchor = make({
  idea: 'round and round with the ball held out in both hands, let go, and down on the bottom. Then clapping',
  two: 1,
  // turned away from where it will go while the button is down, unwinding as it is let go, then once more round. Degrees and seconds
  twirl: { wound: 200, wind: 0.55, on: 360, time: 0.5 },
  hold: pose({
    hips: { down: 9, fwd: -7, tilt: -12 },
    chest: { bend: -10 },
    head: { down: -4 },
    arms: { shrug: 6, push: 14, fwd: 72, out: 6, twist: 0, elbow: 6, palm: 0, wrist: 0, ...round },
    footL: { fwd: 4, ...wide },
    footR: { fwd: -4, ...wide },
  }),
  let_: off,
  snap: { hips: { up: 8, fwd: 0, turn: 0, tilt: -6 }, chest: { bend: -10, turn: 0 }, R: thrown, L: thrown },
  then: [
    [
      0.16,
      pose({
        hips: { down: 4, tilt: -8 },
        chest: { bend: -8 },
        arms: flung(-6),
        footL: { fwd: 3, ...wide },
        footR: { fwd: -3, ...wide },
      }),
    ],
    [
      0.46,
      pose({
        hips: { down: 6, fwd: -8, tilt: -12 },
        chest: { bend: -10 },
        arms: flung(0),
        footL: { fwd: 6, ...wide },
        footR: { fwd: 0, ...wide },
      }),
    ],
    ...plop(0.66, 0.36, 1),
    ...upAgain(2.18),
  ],
  claps: [1.12, 2.18],
  end: 2.95,
});
export const OWN = {
  tot: {
    /** however fast it goes, the feet do what they do at this speed (m/s), and never more strides a second: the rest is longer leaps */
    pace: 2,
    strides: 5,
    /** feet lifted as high as the legs are long, put down flat, and never far behind */
    steps(g, leg, leap, v) {
      // at full speed a tick is already half a step of theirs: the foot has to leave before the leg runs out
      g.duty = Math.min(g.duty, (1.02 * leg - v / 60) / g.stride);
      g.slope[0][1] /= leap * 2.2;
      g.slope[5][1] /= leap;
      g.raise(leg * 1.15);
      g.land *= 0.45;
      g.peel *= 0.45;
      g.lead *= 1.35;
      for (const s of g.swing) s[3] *= 0.45;
      for (const s of g.slope) s[3] *= 0.45;
    },
    AIR: { leap: starfish, hop: starfish, float: starfish, tuck: starfish, drop: reachDown, flail: starfish },
    /** on the tummy, rocking a little */
    slide: (o, t) => mixPose(o, ROCK[0], ROCK[1], 0.5 + 0.5 * Math.sin(t * 11)),
    ROLL: new Clip([
      [
        0,
        pose({
          hips: { down: 30, fwd: 6, tilt: 44 },
          head: { down: -4 },
          arms: flung(0),
          footL: { fwd: -6, up: 4 },
          footR: { fwd: -30, up: 8, heel: 60 },
        }),
      ],
      [0.2, penguin(0)],
      [0.45, penguin(1)],
      [0.7, penguin(-0.6)],
      [0.88, bottomUp],
      [1, upright],
    ]),
    /** what the face does instead of being sad, hurt or smug */
    MOOD: { focus: 'neutral', sad: 'neutral', wince: 'wow', sleepy: 'neutral', smug: 'happy' },
    EMOTES: {
      bail: {
        clip: new Clip([[0, pose({})], [0.1, upright], ...plop(0.26, 0.5, 1.3), ...upAgain(2.2)], {
          late: { head: 0.03 },
        }),
        face: 'happy',
        hands: 'clap',
        claps: [0.9, 2.2],
        wow: 0.8, // until then the face is only surprised
      },
    },
    /** arms up, reeling. a: the animator, w: how much of it, hold: the ball is in the right hand */
    go(o, a, w, hold) {
      const t = a.t;
      balance(o, w);
      if (hold) {
        o[C.R.fwd] += (60 - o[C.R.fwd]) * w;
        o[C.R.out] += (62 - o[C.R.out]) * w;
        o[C.R.elbow] += (84 - o[C.R.elbow]) * w;
      }
      o[C.L.out] += drift(t * 2.6, 1) * 16 * w;
      o[C.R.out] += drift(t * 2.6, 4) * (hold ? 6 : 16) * w;
      // all of it rocks over the foot it stands on, like a penguin
      const rock = Math.cos(TAU * (a.feet.phase - 0.17));
      o[H.lean] = (rock * 11 + drift(t * 1.7, 7) * 7) * w;
      o[B.lean] = -drift(t * 1.7, 7) * 4 * w;
      o[C.head.tilt] = -rock * 5 * w;
      o[H.tilt] += (8 + drift(t * 1.3, 9) * 6) * w;
      o[B.bend] -= 12 * w;
      a.reel = Math.max(a.reel || 0, w * clamp(a.speed / 2));
    },
    /** come to a stop: the feet have, the rest has not quite. busy: the arms are doing something */
    sway(o, a, dt, busy) {
      const w = (a.reel = (a.reel || 0) * Math.exp(-1.15 * dt)) * (1 - ease(0.2, 1.2, a.speed));
      if (w < 0.02) return;
      o[H.lean] += Math.sin(a.t * 6.4) * 24 * w;
      o[H.left] += Math.sin(a.t * 6.4) * 14 * w;
      o[H.tilt] += Math.sin(a.t * 5.3 + 1) * 15 * w;
      o[B.lean] -= Math.sin(a.t * 6.4 - 0.6) * 10 * w;
      if (!busy) balance(o, clamp(w * 1.2));
    },
    /** every throw */
    throwing: HEAVE,
  },
};
