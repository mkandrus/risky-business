// The signature throws: how each of them throws when the next throw is their own move. By the id of the move (sim/signature.js), made for
// the person who has it. Drawn for the right hand; fit.js turns them round for left-handers.
//
// The simulation says when (p.sigOn) and the ball leaves at the usual tick and place, so these change nothing but the picture.
//   hold   the pose while the button is down      two    the left hand is on the ball as well, until it leaves
//   rest   what the left hand touches while holding: a name from SPOTS, or 'floor'
//   go     from letting go of the button to the end: whip, release at 0, follow-through, and a last pose that is held
//   idea   what it should look like as a black shape, in a few words
import { pose, Clip, mixPose, NC } from './pose.js';
import { LET_GO } from './poses.js';
const T = 0.0667, // from letting go of the button to the ball leaving, as in poses.js
  round = { curl: 0.5, point: 0.42, thumb: 0.5 },
  flat = { curl: 0.04, point: 0, thumb: 0 },
  open = { curl: 0.16, point: 0.08, thumb: 0.05 },
  fist = { curl: 0.95, point: 0.9, thumb: 0.7 },
  // the arm that has just thrown: straight out after the ball
  after = { shrug: 4, push: 22, fwd: 88, out: 8, twist: 18, elbow: 5, palm: 30, wrist: 40, ...open },
  mix = (a, b, k) => mixPose(new Float64Array(NC), a, b, k);
/**
 * hold: where it starts. let_: words for the moment the ball leaves, on LET_GO (whose arm is where the ball leaves).
 * snap: words for just after, on that. then: [time, pose] ... The last one is held until `end`
 */
const throwing = (hold, { half, let_, snap, then, end }) => {
  const l = pose(let_, LET_GO);
  return new Clip(
    [
      [-T, hold, { ease: 'go' }],
      [-0.034, half ? pose(half, mix(hold, l, 0.5)) : mix(hold, l, 0.5)],
      [0, l],
      [0.05, pose({ R: after, ...snap }, l)],
      ...then,
      [end, then[then.length - 1][1]],
    ],
    { late: { L: 0.012 } },
  );
};
/** both arms straight up, the ball between the hands */
const over = {
    shrug: 22,
    push: 6,
    fwd: 172,
    out: 4,
    twist: 0,
    elbow: 6,
    palm: 0,
    wrist: 4,
    curl: 0.34,
    point: 0.22,
    thumb: 0.32,
  },
  OVERHEAD = { R: over, L: over };
export const make = (o) => {
  o.go = throwing(o.hold, o);
  return o;
};
/**
 * how a small child throws, every time: a little pitcher. Side on, one knee up, the ball far out behind; then a big step, and the
 * whole body goes over the front leg. The ball goes past BESIDE the head (smallOf in sim/throw.js): these arms do not reach over it
 */
export const SMALL = make({
  easy: pose({
    hips: { down: 4, fwd: -3, turn: -34, tilt: -4 },
    chest: { bend: -4, turn: -10 },
    R: { shrug: 4, push: -8, fwd: 34, out: 82, twist: 0, elbow: 74, palm: 0, wrist: -16, ...round },
    L: { shrug: 4, push: 10, fwd: 62, out: 34, twist: 10, elbow: 40, palm: 0, wrist: 0, ...open },
    footL: { fwd: 14, out: 9, turn: 4, knee: 8, heel: 16 },
    footR: { fwd: -10, out: 10, turn: 40, knee: 8 },
  }),
  hold: pose({
    hips: { down: 4, fwd: -13, turn: -62, tilt: -14, lean: -6 },
    chest: { bend: -10, turn: -20, lean: -4 },
    head: { down: -2 },
    R: { shrug: 8, push: -10, fwd: 24, out: 96, twist: 0, elbow: 52, palm: 0, wrist: -30, ...round },
    L: { shrug: 8, push: 14, fwd: 74, out: 74, twist: 0, elbow: 10, palm: 0, wrist: 0, ...open },
    footL: { fwd: 24, out: 6, up: 34, turn: -10, knee: 10, heel: -6 },
    footR: { fwd: -10, out: 9, turn: 58, knee: 12 },
  }),
  let_: {
    hips: { down: 9, up: 0, fwd: 16, turn: 6, lean: 6, tilt: 8 },
    chest: { bend: -4, turn: 6, lean: 8 },
    head: { down: -4 },
    R: { shrug: 14, push: 4, fwd: 118, out: 56, twist: 0, elbow: 12, palm: 0, wrist: 0, ...round },
    L: { shrug: 4, push: -10, fwd: 6, out: 62, twist: 20, elbow: 84, palm: 0, wrist: 0, ...fist },
    footL: { fwd: 34, out: 10, up: 0, turn: 4, knee: 12, heel: 0 },
    footR: { fwd: -28, out: 10, up: 0, turn: 24, knee: 6, heel: 66 },
  },
  snap: {
    hips: { down: 11, fwd: 20, turn: 22, tilt: 20 },
    chest: { bend: 12, turn: 14 },
    R: { shrug: 8, push: 16, fwd: 84, out: 34, twist: 0, elbow: 10, palm: 10, wrist: 30, ...open },
  },
  then: [
    [
      0.18,
      pose({
        hips: { down: 13, fwd: 24, turn: 44, tilt: 34 },
        chest: { bend: 22, turn: 18 },
        head: { down: -14 },
        R: { shrug: 2, push: 18, fwd: 40, out: 4, twist: 20, elbow: 14, palm: 20, wrist: 20, ...open },
        L: { shrug: 6, push: -14, fwd: -34, out: 66, twist: 0, elbow: 30, palm: 0, wrist: 0, ...open },
        footL: { fwd: 32, out: 9, turn: 4, knee: 12 },
        footR: { fwd: -22, out: 14, up: 36, turn: 10, knee: 4, heel: 96 },
      }),
    ],
    [
      0.5,
      pose({
        hips: { down: 6, fwd: 26, turn: 14, tilt: 10 },
        chest: { bend: 8, turn: 4 },
        head: { down: -8 },
        arms: { shrug: 4, fwd: 24, out: 34, twist: 0, elbow: 62, palm: -30, ...open },
        footL: { fwd: 30, out: 11, turn: 8, knee: 10 },
        footR: { fwd: 28, out: 13, turn: 14, knee: 8, heel: 14 },
      }),
    ],
  ],
  end: 0.8,
});
/** both hands on the ball, up by the ear */
const cradle = { shrug: 3, push: 14, fwd: 58, out: 4, twist: 34, elbow: 104, palm: 0, wrist: 4, ...open };
/**
 * Everyday overhand throws of people who have their own, by their way of moving. soft: a toss is mostly the ordinary toss.
 * steady: thrown a football all his life. Feet set, ball by the ear, elbow high, and the arm comes down across the body
 * heavy: just as trained, but quick: both hands on the ball, a short step, a tight snap, and balanced again at once
 */
export const USUAL = {
  heavy: make({
    soft: 1,
    easy: pose({
      hips: { down: 9, fwd: -2, turn: -30, tilt: 4 },
      chest: { bend: 4, turn: -12, lean: -2 },
      head: { down: 1 },
      R: { shrug: 3, push: 4, fwd: 62, out: 52, twist: 6, elbow: 126, palm: 0, wrist: -8, ...round },
      L: { ...cradle, out: 12 },
      footL: { fwd: 8, out: 21, turn: 14, knee: 14 },
      footR: { fwd: -14, out: 21, turn: 46, knee: 14, heel: 6 },
    }),
    hold: pose({
      hips: { down: 18, fwd: -8, left: -2, turn: -44, tilt: 6, lean: -3 },
      chest: { bend: 4, turn: -26, lean: -4 },
      head: { down: 2, tilt: -2 },
      R: { shrug: 8, push: -8, fwd: 88, out: 84, twist: 0, elbow: 112, palm: 0, wrist: -14, ...round },
      L: { ...cradle, shrug: 8, fwd: 78, out: 8, twist: 30, elbow: 98 },
      footL: { fwd: 14, out: 21, turn: 16, knee: 16, heel: 22 },
      footR: { fwd: -22, out: 21, turn: 62, knee: 20 },
    }),
    // a short quick step, the hands come apart only now
    half: {
      hips: { down: 15, fwd: 6, turn: 0, tilt: 6, lean: 0 },
      chest: { bend: -4, turn: -34, lean: 0 },
      R: { shrug: 11, push: -8, fwd: 132, out: 88, twist: 0, elbow: 116, palm: 0, wrist: -40, ...round },
      footL: { fwd: 32, out: 17, turn: 6, knee: 12 },
      footR: { fwd: -22, out: 20, turn: 40, knee: 6, heel: 34 },
    },
    let_: {
      hips: { down: 13, fwd: 16, left: 3, turn: 26, lean: 2, tilt: 9 },
      chest: { bend: 4, turn: 8, lean: 7 },
      head: { down: 1, tilt: 3 },
      L: { shrug: 3, push: -4, fwd: 18, out: 42, twist: 26, elbow: 118, palm: 0, ...fist },
      footL: { fwd: 32, out: 17, turn: 6, knee: 12 },
      footR: { fwd: -20, out: 18, turn: 22, knee: 0, heel: 58 },
    },
    snap: {
      hips: { down: 13, fwd: 20, left: 4, turn: 36, lean: 2, tilt: 14 },
      chest: { bend: 12, turn: 14, lean: 2 },
      R: { ...after, fwd: 72, out: 2, twist: 34, elbow: 12, palm: 48, wrist: 54 },
    },
    then: [
      [
        0.12,
        pose({
          hips: { down: 13, fwd: 24, left: 4, turn: 38, tilt: 17 },
          chest: { bend: 14, turn: 16 },
          head: { down: -5 },
          R: { shrug: 0, push: 24, fwd: 46, out: -4, twist: 40, elbow: 38, palm: 50, wrist: 30, ...open },
          L: { shrug: 3, push: -4, fwd: 6, out: 44, twist: 24, elbow: 108, ...fist },
          footL: { fwd: 32, out: 17, turn: 6, knee: 14 },
          footR: { fwd: 2, out: 19, up: 9, turn: 14, knee: 8, heel: 40 },
        }),
      ],
      [
        0.3,
        pose({
          hips: { down: 11, fwd: 27, turn: 8, tilt: 9 },
          chest: { bend: 7, turn: 4 },
          head: { down: -4 },
          R: { shrug: 1, push: 10, fwd: 30, out: 20, twist: 20, elbow: 70, ...round },
          L: { shrug: 1, push: 6, fwd: 22, out: 30, twist: 18, elbow: 78, ...round },
          footL: { fwd: 32, out: 22, turn: 12, knee: 14, heel: 8 },
          footR: { fwd: 24, out: 22, turn: 18, knee: 14, heel: 10 },
        }),
      ],
      [
        0.55,
        pose({
          hips: { down: 8, fwd: 26, tilt: 6 },
          chest: { bend: 6 },
          head: { down: -3 },
          arms: { shrug: 0, push: 6, fwd: 20, out: 32, twist: 14, elbow: 52, ...round },
          footL: { fwd: 32, out: 23, turn: 16, knee: 12 },
          footR: { fwd: 22, out: 23, turn: 20, knee: 12 },
        }),
      ],
    ],
    end: 0.75,
  }),
  steady: make({
    soft: 1,
    easy: pose({
      hips: { down: 6, fwd: -2, turn: -44, tilt: 0 },
      chest: { bend: 0, turn: -16, lean: -3 },
      head: { down: 1 },
      R: { shrug: 4, push: 0, fwd: 74, out: 66, twist: 0, elbow: 124, palm: 0, wrist: -10, ...round },
      L: cradle,
      footL: { fwd: 14, out: 14, turn: 20, knee: 10 },
      footR: { fwd: -16, out: 14, turn: 64, knee: 12 },
    }),
    hold: pose({
      hips: { down: 13, fwd: -11, left: -1, turn: -40, tilt: -2, lean: -6 },
      chest: { bend: -4, turn: -6, lean: -8 },
      head: { down: 2, tilt: -3 },
      R: { shrug: 8, push: -12, fwd: 88, out: 94, twist: 0, elbow: 118, palm: 0, wrist: -20, ...round },
      L: { shrug: 5, push: 12, fwd: 82, out: 40, twist: 16, elbow: 44, palm: 10, wrist: -6, ...open },
      footL: { fwd: 30, out: 13, turn: 24, knee: 10 },
      footR: { fwd: -30, out: 13, turn: 82, knee: 20 },
    }),
    // the hips open first, the elbow leads
    half: {
      hips: { down: 13, fwd: 2, turn: -6, tilt: 2, lean: 0 },
      chest: { bend: -12, turn: -40, lean: 0 },
      R: { shrug: 11, push: -10, fwd: 140, out: 100, twist: 0, elbow: 106, palm: 0, wrist: -40, ...round },
      footL: { fwd: 42, out: 11, turn: 6, knee: 8 },
      footR: { fwd: -30, out: 13, turn: 56, knee: 6, heel: 16 },
    },
    let_: {
      hips: { down: 10, fwd: 14, left: 2, turn: 22, lean: 3, tilt: 6 },
      chest: { bend: 2, turn: 8, lean: 9 },
      head: { down: 1, tilt: 3 },
      L: { shrug: 2, push: -6, fwd: 14, out: 44, twist: 26, elbow: 104, palm: 0, ...round },
      footL: { fwd: 42, out: 11, turn: 6, knee: 8 },
      footR: { fwd: -30, out: 13, turn: 34, knee: 0, heel: 40 },
    },
    snap: {
      hips: { down: 10, fwd: 19, left: 3, turn: 34, lean: 3, tilt: 13 },
      chest: { bend: 14, turn: 18, lean: 4 },
      R: { ...after, fwd: 86, out: 6, twist: 30, palm: 44, wrist: 46 },
    },
    then: [
      [
        0.18,
        pose({
          hips: { down: 11, fwd: 24, left: 4, turn: 46, lean: 1, tilt: 22 },
          chest: { bend: 20, turn: 24, lean: -2 },
          head: { down: -6 },
          R: { shrug: 0, push: 26, fwd: 46, out: -16, twist: 44, elbow: 14, palm: 50, wrist: 24, ...open },
          L: { shrug: 4, push: -12, fwd: -20, out: 40, twist: 26, elbow: 100, ...round },
          footL: { fwd: 42, out: 11, turn: 6, knee: 10 },
          footR: { fwd: -26, out: 12, up: 6, turn: 14, knee: 0, heel: 66 },
        }),
      ],
      [
        0.42,
        pose({
          hips: { down: 8, fwd: 28, left: 3, turn: 30, tilt: 14 },
          chest: { bend: 12, turn: 16 },
          head: { down: -5 },
          R: { shrug: 0, push: 20, fwd: 30, out: -8, twist: 40, elbow: 34, palm: 30, wrist: 10, ...open },
          L: { shrug: 1, push: -6, fwd: -4, out: 34, twist: 20, elbow: 70, ...round },
          footL: { fwd: 42, out: 12, turn: 10, knee: 10 },
          footR: { fwd: 10, out: 17, turn: 20, knee: 6 },
        }),
      ],
      [
        0.85,
        pose({
          hips: { down: 4, fwd: 26, turn: 4, tilt: 1 },
          chest: { bend: 2, turn: 0 },
          head: { down: -4 },
          arms: { shrug: 1, push: 2, fwd: 8, out: 28, twist: 14, elbow: 34, ...round },
          footL: { fwd: 40, out: 16, turn: 16, knee: 8 },
          footR: { fwd: 14, out: 19, turn: 22, knee: 8 },
        }),
      ],
    ],
    end: 1.1,
  }),
};
// Winding up, the ball stays on the thrower's right as seen from behind: the camera stands there, and the gauge takes the other side
export const SIGNATURES = {
  portal: make({
    idea: 'upright and sure: one finger draws a big circle in the air, the ball waits high behind on the other hand. Straight through the middle, and then the dust off both hands',
    // the finger goes round this, in metres on the body: where the middle is, how big, and how long the first time takes
    draws: { x: 0.17, y: 1.38, z: 0.42, r: 0.35, time: 0.75 },
    hold: pose({
      hips: { down: 4, fwd: -5, left: -3, turn: -30, lean: -2, tilt: -7 },
      chest: { bend: -9, turn: -14, lean: -4 },
      head: { down: -5 },
      L: {
        shrug: 8,
        push: 14,
        fwd: 92,
        out: 14,
        twist: 0,
        elbow: 14,
        palm: 0,
        wrist: 0,
        curl: 0.9,
        point: 0,
        thumb: 0.5,
      },
      R: { shrug: 6, push: -10, fwd: 34, out: 100, twist: 0, elbow: 38, palm: -50, wrist: -36, ...round },
      footL: { fwd: 22, out: 6, turn: 2, knee: 2 },
      footR: { fwd: -20, out: 9, turn: 58, knee: 4 },
    }),
    let_: {
      hips: { down: 5, fwd: 16, turn: 14, lean: 0, tilt: 0 },
      chest: { bend: -6, turn: 6, lean: 2 },
      head: { down: -4 },
      L: { shrug: 2, push: -8, fwd: 0, out: 66, twist: -10, elbow: 18, palm: -40, wrist: -30, ...flat },
      footL: { fwd: 28, out: 7, turn: 2, knee: 6 },
      footR: { fwd: -28, out: 8, turn: 34, knee: 2, heel: 50 },
    },
    snap: { hips: { down: 4, fwd: 22, turn: 24, tilt: 4 } },
    then: [
      [
        0.24,
        pose({
          hips: { down: 3, fwd: 24, turn: 28, lean: 0, tilt: 4 },
          chest: { bend: -8, turn: 8, lean: 0 },
          head: { down: -5 },
          R: { ...after, fwd: 100, out: 6, wrist: -10, ...flat },
          L: { shrug: 0, push: -10, fwd: -14, out: 58, twist: -10, elbow: 14, palm: -40, wrist: -34, ...flat },
          footL: { fwd: 28, out: 7, turn: 2, knee: 6 },
          footR: { fwd: -28, out: 8, turn: 20, knee: 2, heel: 66 },
        }),
      ],
      [
        0.62,
        pose({
          hips: { down: 1, fwd: 18, left: 3, turn: 4, lean: -3, tilt: -5 },
          chest: { bend: -2, turn: 0, lean: 4 },
          head: { down: 4, tilt: -5 },
          arms: { shrug: 2, push: 10, fwd: 46, out: 12, twist: 24, elbow: 84, palm: -12, wrist: 0, ...flat },
          footL: { fwd: 26, out: 8, turn: 10, knee: 4 },
          footR: { fwd: 8, out: 10, turn: 26, knee: 6 },
        }),
      ],
      [
        1.3,
        pose({
          hips: { down: 1, fwd: 18, left: 4, turn: 4, lean: -5, tilt: -6 },
          chest: { bend: -4, turn: 0, lean: 7 },
          head: { down: -5, tilt: -6 },
          arms: { shrug: 2, push: 10, fwd: 46, out: 12, twist: 24, elbow: 84, palm: -12, wrist: 0, ...flat },
          footL: { fwd: 26, out: 8, turn: 10, knee: 4 },
          footR: { fwd: 8, out: 10, turn: 26, knee: 6 },
        }),
      ],
      [
        1.55,
        pose({
          hips: { down: 1, fwd: 18, left: 4, turn: 4, lean: -5, tilt: -6 },
          chest: { bend: -6, turn: 0, lean: 6 },
          head: { down: -8, tilt: -4 },
          arms: { shrug: 0, push: 0, fwd: 16, out: 34, twist: -30, elbow: 40, palm: -50, wrist: -30, ...flat },
          footL: { fwd: 26, out: 8, turn: 10, knee: 4 },
          footR: { fwd: 8, out: 10, turn: 26, knee: 6 },
        }),
      ],
    ],
    dust: [0.62, 1.32],
    end: 1.9,
  }),
  steer: make({
    idea: 'a surfer: wide and low, both arms out along the board. Afterwards still on the board, one arm pointing the ball round',
    hold: pose({
      hips: { down: 27, fwd: -4, left: 0, turn: -36, lean: 3, tilt: 8 },
      chest: { bend: 8, turn: -8, lean: 12 },
      head: { down: 2, tilt: 8 },
      L: { shrug: 4, push: 2, fwd: 6, out: 92, twist: 0, elbow: 12, palm: 60, wrist: -18, ...flat },
      R: { shrug: 6, push: -8, fwd: 4, out: 108, twist: 0, elbow: 26, palm: -60, wrist: -20, ...round },
      footL: { fwd: 27, out: 30, turn: -4, knee: 24 },
      footR: { fwd: -27, out: 30, turn: 60, knee: 24 },
    }),
    let_: {
      hips: { down: 25, fwd: 13, left: 0, turn: -26, lean: 6, tilt: 2 },
      chest: { bend: 0, turn: 0, lean: 14 },
      L: { shrug: 4, push: 4, fwd: 16, out: 88, twist: 0, elbow: 8, palm: 60, wrist: -20, ...flat },
      footL: { fwd: 30, out: 26, turn: -8, knee: 24 },
      footR: { fwd: -30, out: 26, turn: 62, knee: 20 },
    },
    snap: { L: { fwd: -10, out: 88, elbow: 12, ...flat } },
    then: [
      [
        0.24,
        pose({
          hips: { down: 31, fwd: 6, left: 2, turn: 26, lean: -6, tilt: 14 },
          chest: { bend: 12, turn: 14, lean: -10 },
          head: { down: 0, tilt: -8 },
          R: { ...after, fwd: 84, out: 14, palm: 70, wrist: -8 },
          L: { shrug: 4, push: -6, fwd: -4, out: 104, twist: 0, elbow: 14, palm: 60, wrist: -22, ...flat },
          footL: { fwd: 31, out: 22, turn: 8, knee: 24 },
          footR: { fwd: -31, out: 22, turn: 60, knee: 20 },
        }),
      ],
      [
        0.62,
        pose({
          hips: { down: 27, fwd: 6, left: -4, turn: 22, lean: 8, tilt: 10 },
          chest: { bend: 8, turn: 12, lean: 14 },
          head: { down: 0, tilt: 9 },
          R: { ...after, fwd: 96, out: 26, palm: 70, wrist: -14 },
          L: { shrug: 4, push: -6, fwd: -4, out: 80, twist: 0, elbow: 14, palm: 60, wrist: -22, ...flat },
          footL: { fwd: 31, out: 22, turn: 8, knee: 24 },
          footR: { fwd: -31, out: 22, turn: 60, knee: 20 },
        }),
      ],
    ],
    end: 1.25,
  }),
  swap: make({
    idea: 'a dancer about to turn: on one toe, the other foot at the knee, one arm curved overhead, the ball out to the side. Ends in an arabesque',
    hold: pose({
      hips: { up: 4, fwd: 0, left: 4, turn: -20, lean: -8, tilt: -3 },
      chest: { bend: -9, turn: -10, lean: 18 },
      head: { down: -6, tilt: -10 },
      L: { shrug: 12, push: 2, fwd: 10, out: 152, twist: -10, elbow: 46, palm: 40, wrist: 30, ...flat },
      R: { shrug: 1, push: -6, fwd: 10, out: 84, twist: 0, elbow: 12, palm: -60, wrist: -20, ...round },
      footL: { fwd: 0, out: 1, turn: 24, heel: 52, knee: 4 },
      footR: { fwd: 6, out: 8, up: 44, turn: 78, heel: 62, knee: 86 },
    }),
    let_: {
      hips: { up: 3, fwd: 12, left: 4, turn: 10, lean: 0, tilt: -8 },
      chest: { bend: -8, turn: 4, lean: 6 },
      L: { shrug: 8, push: -12, fwd: -40, out: 70, twist: 0, elbow: 8, palm: 0, wrist: -20, ...flat },
      footL: { fwd: 3, out: 1, turn: 16, heel: 54, knee: 2 },
      footR: { fwd: 60, out: 12, up: 58, turn: 20, heel: 50, knee: 2 },
    },
    snap: { footR: { fwd: -46, out: 10, up: 44, turn: 26, heel: 104, knee: 14 } },
    then: [
      [
        0.28,
        pose({
          hips: { down: 1, fwd: 5, left: 4, turn: 22, lean: -6, tilt: 36 },
          chest: { bend: -14, turn: 6, lean: 4 },
          head: { down: -10, tilt: -6 },
          R: { ...after, fwd: 112, out: 6, palm: 60, wrist: -14, ...flat },
          L: { shrug: 8, push: -12, fwd: -30, out: 92, twist: 0, elbow: 10, palm: 50, wrist: -26, ...flat },
          footL: { fwd: 3, out: 1, turn: 16, heel: 26, knee: 2 },
          footR: { fwd: -76, out: 10, up: 66, turn: 14, heel: 118, knee: 4 },
        }),
      ],
      [
        0.7,
        pose({
          hips: { up: 1, fwd: 5, left: 4, turn: 20, lean: -7, tilt: 38 },
          chest: { bend: -18, turn: 6, lean: 6 },
          head: { down: -12, tilt: -8 },
          R: { ...after, fwd: 122, out: 6, palm: 60, wrist: -20, ...flat },
          L: { shrug: 8, push: -12, fwd: -26, out: 98, twist: 0, elbow: 10, palm: 50, wrist: -30, ...flat },
          footL: { fwd: 3, out: 1, turn: 16, heel: 36, knee: 2 },
          footR: { fwd: -76, out: 10, up: 72, turn: 14, heel: 122, knee: 4 },
        }),
      ],
    ],
    end: 1.15,
  }),
  freeze: make({
    idea: 'stopped dead in one long diagonal from the toes to the ball, the free hand flat out: stop. Afterwards a statue on its toes',
    hold: pose({
      hips: { down: 1, fwd: -10, left: -2, turn: -26, lean: -9, tilt: -22 },
      chest: { bend: -8, turn: -10, lean: -13 },
      head: { down: 6, tilt: -4 },
      R: { shrug: 16, push: -6, fwd: 178, out: 26, twist: 0, elbow: 3, palm: 30, wrist: -20, ...round, curl: 0.3 },
      L: { shrug: 4, push: 18, fwd: 88, out: 34, twist: 0, elbow: 2, palm: 10, wrist: -86, ...flat },
      footL: { fwd: 22, out: 7, turn: 4, heel: 58, knee: 0 },
      footR: { fwd: 14, out: 5, turn: 12, heel: 60, knee: 0 },
    }),
    let_: {
      hips: { up: 4, fwd: 20, turn: 4, lean: 0, tilt: 4 },
      chest: { bend: -8, turn: 6, lean: 4 },
      footL: { fwd: 22, out: 7, turn: 4, heel: 58, knee: 0 },
      footR: { fwd: 14, out: 5, turn: 12, heel: 60, knee: 0 },
      L: { shrug: 4, push: 16, fwd: 84, out: 10, twist: 0, elbow: 2, palm: 0, wrist: -80, ...flat },
    },
    snap: {},
    then: [
      [
        0.13,
        pose({
          hips: { up: 5, fwd: 32, turn: 6, lean: 0, tilt: 13 },
          chest: { bend: -5, turn: 8, lean: 0 },
          head: { down: 0, tilt: 0 },
          R: { ...after, fwd: 100, out: 2, twist: 0, elbow: 1, palm: 0, wrist: 0, curl: 0.9, point: 0, thumb: 0.5 },
          L: { shrug: 0, push: -10, fwd: -34, out: 10, twist: 10, elbow: 2, palm: 0, wrist: -50, ...flat },
          footL: { fwd: 22, out: 7, turn: 4, heel: 56, knee: 0 },
          footR: { fwd: 14, out: 5, turn: 12, heel: 60, knee: 0 },
        }),
      ],
    ],
    end: 1.05,
  }),
  giant: make({
    idea: 'fifty kilos: both hands on it far behind the head, bent back like a bow, the front leg off the ground. Afterwards staggering along behind it, arms hanging wide, then head up to watch it land',
    two: 1,
    // over the right shoulder: the camera stands on that side, on the other one the ball is out of the picture
    hold: pose({
      hips: { down: 15, fwd: 9, left: 4, turn: 14, lean: -12, tilt: -23 },
      chest: { bend: -26, turn: 8, lean: -16 },
      head: { down: -2, tilt: -8 },
      R: { shrug: 14, push: 2, fwd: 176, out: -4, twist: -4, elbow: 58, palm: 0, wrist: -34, ...round },
      L: { shrug: 24, push: 2, fwd: 178, out: 2, twist: -4, elbow: 40, palm: 0, wrist: -30, ...round },
      footL: { fwd: 50, out: 14, up: 26, turn: 6, knee: 10, heel: -26 },
      footR: { fwd: -7, out: 11, turn: 44, knee: 20 },
    }),
    let_: {
      hips: { down: 24, fwd: 24, turn: 6, lean: 0, tilt: -10 },
      chest: { bend: -18, turn: 4, lean: 6 },
      head: { down: -10 },
      L: { shrug: 16, push: 12, fwd: 142, out: 14, twist: 0, elbow: 14, palm: 0, wrist: -10, ...open },
      footL: { fwd: 52, out: 17, turn: 8, knee: 12 },
      footR: { fwd: -30, out: 15, turn: 20, knee: 4, heel: 62 },
    },
    snap: {
      hips: { down: 21, fwd: 30, turn: 6, tilt: 20 },
      chest: { bend: 22, turn: 2, lean: 2 },
      R: { ...after, out: 16 },
      L: { ...after, fwd: 84, out: 16 },
    },
    then: [
      // pulled along behind it: one step, and another
      [
        0.2,
        pose({
          hips: { down: 13, fwd: 46, turn: 0, lean: -6, tilt: 30 },
          chest: { bend: 12, turn: 0, lean: -4 },
          head: { down: -16 },
          arms: { shrug: -2, push: 14, fwd: 40, out: 36, twist: 0, elbow: 14, palm: 0, wrist: 14, ...open },
          footL: { fwd: 52, out: 19, turn: 12, knee: 14 },
          footR: { fwd: 14, out: 20, up: 22, turn: 14, knee: 14, heel: 60 },
        }),
      ],
      [
        0.42,
        pose({
          hips: { down: 18, fwd: 62, left: -6, turn: 4, lean: 8, tilt: 30 },
          chest: { bend: 22, turn: 0, lean: 8 },
          head: { down: -14 },
          arms: { shrug: 0, push: 8, fwd: 20, out: 54, twist: 0, elbow: 16, palm: 0, wrist: 10, ...open },
          footL: { fwd: 52, out: 20, turn: 16, knee: 14, heel: 14 },
          footR: { fwd: 84, out: 24, turn: 20, knee: 16 },
        }),
      ],
      // and now watch it come down
      [
        0.85,
        pose({
          hips: { down: 9, fwd: 66, left: 0, turn: 6, lean: 0, tilt: 0 },
          chest: { bend: -8, turn: 0, lean: 0 },
          head: { down: -20 },
          arms: { shrug: 0, push: -4, fwd: -4, out: 48, twist: -6, elbow: 14, palm: -20, wrist: -10, ...open },
          footL: { fwd: 52, out: 27, turn: 20, knee: 8 },
          footR: { fwd: 80, out: 27, turn: 22, knee: 8 },
        }),
      ],
    ],
    end: 1.6,
  }),
  rewind: make({
    idea: 'an old hand, wound right back: the ball far behind the head, chest open, the front foot lifting. Afterwards the hand draws the ball back on a string',
    hold: pose({
      hips: { down: 5, fwd: -12, left: -4, turn: -20, lean: -8, tilt: -8 },
      chest: { bend: -17, turn: -2, lean: -14 },
      head: { down: 2, tilt: -6 },
      R: { shrug: 8, push: -20, fwd: 92, out: 106, twist: 0, elbow: 48, palm: 0, wrist: -36, ...round },
      L: { shrug: 0, push: 4, fwd: 34, out: 50, twist: 6, elbow: 34, palm: 40, wrist: -10, ...open },
      footL: { fwd: 27, out: 6, up: 11, turn: 2, heel: -20, knee: 6 },
      footR: { fwd: -12, out: 7, turn: 74, knee: 10 },
    }),
    let_: {
      hips: { down: 11, fwd: 29, turn: 18, lean: 0, tilt: -14 },
      chest: { bend: -14, turn: 8, lean: 5 },
      L: { shrug: 0, push: -16, fwd: -62, out: 16, twist: 0, elbow: 4, palm: 0, wrist: -20, ...open },
      footL: { fwd: 34, out: 8, turn: 2, knee: 6 },
      footR: { fwd: -27, out: 6, turn: 20, knee: 0, heel: 72 },
    },
    snap: {},
    then: [
      [
        0.17,
        pose({
          hips: { down: 6, fwd: 15, turn: 16, tilt: 8 },
          chest: { bend: 6, turn: 14 },
          head: { down: 0 },
          R: { ...after, fwd: 96 },
          L: { shrug: 0, push: -12, fwd: -40, out: 12, twist: 48, elbow: 78, palm: 60, wrist: 10, ...round },
          footL: { fwd: 27, out: 6, turn: 4, knee: 4 },
          footR: { fwd: -14, out: 7, turn: 40, heel: 36 },
        }),
      ],
      [
        0.62,
        pose({
          hips: { down: 3, fwd: -2, left: -2, turn: -34, lean: -3, tilt: -5 },
          chest: { bend: -6, turn: -18, lean: -4 },
          head: { down: 3, tilt: -7 },
          R: {
            shrug: 5,
            push: -14,
            fwd: 28,
            out: 78,
            twist: 12,
            elbow: 118,
            palm: 10,
            wrist: 34,
            curl: 0.72,
            point: 0.5,
            thumb: 0.8,
          },
          L: { shrug: 0, push: -12, fwd: -40, out: 12, twist: 48, elbow: 78, palm: 60, wrist: 10, ...round },
          footL: { fwd: 25, out: 6, turn: 6, heel: -16, knee: 4 },
          footR: { fwd: -12, out: 7, turn: 52, knee: 6 },
        }),
      ],
    ],
    end: 1.2,
  }),
  volley: make({
    idea: 'a goal kick: the ball held out in both hands, one leg swung right back. Afterwards the leg goes up past the ears',
    two: 1,
    hold: pose({
      hips: { up: 0, fwd: 4, turn: -34, tilt: 24, lean: -3 },
      chest: { bend: -14, turn: -4, lean: 4 },
      head: { down: -6 },
      R: { shrug: 6, push: 16, fwd: 90, out: 14, twist: 8, elbow: 6, palm: -76, wrist: -8, ...round },
      L: { shrug: 6, push: 18, fwd: 92, out: -4, twist: 8, elbow: 6, palm: -76, wrist: -8, ...round },
      footL: { fwd: 5, out: 3, turn: 0, heel: 14, knee: 4 },
      footR: { fwd: -72, out: 24, up: 62, turn: 24, heel: 96, knee: 4 },
    }),
    // short arms do not get over the head: the body is turned, so that both hands bring the ball up beside it. And up comes the knee
    let_: {
      hips: { up: 9, fwd: 6, turn: -34, lean: 0, tilt: 2 },
      chest: { bend: -8, turn: -22, lean: 0 },
      head: { down: -8 },
      R: { shrug: 12, push: 8, fwd: 122, out: 10, twist: 0, elbow: 10, palm: -30, wrist: 0, ...round },
      L: { shrug: 12, push: 16, fwd: 118, out: 0, twist: 0, elbow: 10, palm: -30, wrist: 0, ...round },
      footL: { fwd: 6, out: 4, up: 9, turn: 6, heel: 62, knee: 4 },
      footR: { fwd: 14, out: 10, up: 52, turn: 8, heel: 40, knee: 6 },
    },
    snap: {
      hips: { up: 6, fwd: 6, turn: -8, tilt: -8 },
      chest: { bend: -4, turn: -8 },
      R: { shrug: 10, push: 0, fwd: 112, out: 62, twist: 0, elbow: 12, palm: 0, wrist: 10, ...open },
      L: { shrug: 10, push: 6, fwd: 108, out: 56, twist: 0, elbow: 12, palm: 0, wrist: 10, ...open },
      footR: { fwd: 50, out: 8, up: 60, turn: 4, heel: 24, knee: 2 },
    },
    then: [
      [
        0.17,
        pose({
          hips: { up: 2, fwd: 12, turn: 24, tilt: -24, lean: 4 },
          chest: { bend: 10, turn: -14, lean: 2 },
          head: { down: 8 },
          R: { shrug: 6, push: -16, fwd: -30, out: 74, twist: 0, elbow: 10, palm: 30, wrist: -20, ...flat },
          L: { shrug: 6, push: 10, fwd: 60, out: 76, twist: 0, elbow: 12, palm: 30, wrist: -20, ...flat },
          footL: { fwd: 6, out: 3, turn: 12, heel: 40, knee: 2 },
          footR: { fwd: 97, out: 4, up: 108, turn: 4, heel: -10, knee: 0 },
        }),
      ],
      [
        0.4,
        pose({
          hips: { up: 3, fwd: 12, turn: 28, tilt: -26, lean: 5 },
          chest: { bend: 12, turn: -16, lean: 2 },
          head: { down: 8 },
          R: { shrug: 8, push: -16, fwd: -34, out: 82, twist: 0, elbow: 10, palm: 30, wrist: -24, ...flat },
          L: { shrug: 8, push: 10, fwd: 60, out: 86, twist: 0, elbow: 12, palm: 30, wrist: -24, ...flat },
          footL: { fwd: 6, out: 3, turn: 12, heel: 46, knee: 2 },
          footR: { fwd: 95, out: 4, up: 114, turn: 4, heel: -14, knee: 0 },
        }),
      ],
      [
        0.8,
        pose({
          hips: { down: 12, fwd: 20, turn: 10, tilt: 8 },
          chest: { bend: 6 },
          head: { down: -8 },
          arms: { shrug: 10, push: 6, fwd: 150, out: 34, twist: 0, elbow: 22, palm: 0, wrist: 0, ...fist },
          footL: { fwd: 6, out: 14, turn: 14, knee: 14, heel: 20 },
          footR: { fwd: 36, out: 14, turn: 12, knee: 12 },
        }),
      ],
    ],
    end: 1.3,
  }),
  ghost: make({
    idea: 'a thief in a cartoon: a long high step on tiptoe, back round, arm up before the face, the ball hidden behind. Afterwards gone behind the cape',
    hold: pose({
      hips: { down: 9, fwd: -6, left: 2, turn: -10, lean: -2, tilt: 24 },
      chest: { bend: 30, turn: -8, lean: 2 },
      head: { down: 4, tilt: -4 },
      L: { shrug: 16, push: 18, fwd: 128, out: 22, twist: 40, elbow: 112, palm: 10, wrist: 40, ...flat, curl: 0.25 },
      R: { shrug: 2, push: -18, fwd: -52, out: 16, twist: 30, elbow: 74, palm: 30, wrist: 20, ...round },
      footL: { fwd: -12, out: 3, turn: 6, heel: 58, knee: 4 },
      footR: { fwd: 46, out: 7, up: 30, turn: 6, heel: -8, knee: 4 },
    }),
    let_: {
      hips: { down: 23, fwd: 14, turn: 14, lean: 0, tilt: 14 },
      chest: { bend: 16, turn: 6, lean: 8 },
      head: { tilt: 12 }, // out of the way of the arm that comes up beside it
      L: { shrug: 14, push: 16, fwd: 92, out: 34, twist: 74, elbow: 100, palm: 20, wrist: 30, ...flat },
      footL: { fwd: -26, out: 5, turn: 14, heel: 58, knee: 6 },
      footR: { fwd: 38, out: 8, turn: 6, heel: 0, knee: 8 },
    },
    snap: { footR: { fwd: 36, out: 8, up: 0, turn: 6, heel: 0, knee: 8 } },
    then: [
      [
        0.3,
        pose({
          hips: { down: 38, fwd: 2, left: -4, turn: 46, lean: 2, tilt: 30 },
          chest: { bend: 38, turn: 10, lean: -4 },
          head: { down: 10, tilt: 6 },
          R: { shrug: 18, push: 22, fwd: 100, out: 34, twist: 74, elbow: 96, palm: 20, wrist: 30, ...flat },
          L: { shrug: 4, push: -14, fwd: -46, out: 34, twist: 10, elbow: 14, palm: 30, wrist: -30, ...flat },
          footL: { fwd: -30, out: 10, turn: 26, heel: 56, knee: 10 },
          footR: { fwd: 34, out: 9, turn: 0, knee: 8 },
        }),
      ],
      [
        0.72,
        pose({
          hips: { down: 42, fwd: 0, left: -4, turn: 50, lean: 2, tilt: 30 },
          chest: { bend: 40, turn: 12, lean: -5 },
          head: { down: 4, tilt: 9 },
          R: { shrug: 20, push: 22, fwd: 106, out: 34, twist: 74, elbow: 100, palm: 20, wrist: 34, ...flat },
          L: { shrug: 4, push: -16, fwd: -54, out: 36, twist: 10, elbow: 10, palm: 30, wrist: -40, ...flat },
          footL: { fwd: -30, out: 10, turn: 26, heel: 58, knee: 10 },
          footR: { fwd: 34, out: 9, turn: 0, knee: 8 },
        }),
      ],
    ],
    end: 1.2,
  }),
  roller: make({
    idea: 'a bowler: down in a lunge, the ball swung up behind. Afterwards the arm high in front, the back leg slid across behind',
    hold: pose({
      hips: { down: 33, fwd: 4, turn: 6, lean: -7, tilt: 34 },
      chest: { bend: 12, turn: -4, lean: -4 },
      head: { down: -22 },
      R: { shrug: 4, push: -16, fwd: -82, out: 24, twist: 0, elbow: 3, palm: -30, wrist: 6, ...round },
      L: { shrug: 6, push: 4, fwd: 26, out: 82, twist: 0, elbow: 14, palm: 0, wrist: -24, ...flat },
      footL: { fwd: 26, out: 2, turn: 4, knee: 4 },
      footR: { fwd: -48, out: -26, turn: -10, heel: 58, knee: -12 },
    }),
    // the arm comes through underneath, straight as a pendulum
    half: { R: { shrug: 0, push: 0, fwd: 24, out: 8, twist: 0, elbow: 4, palm: -60, wrist: 6, ...round } },
    let_: {
      hips: { down: 31, fwd: 17, turn: 4, lean: -4, tilt: 4 },
      chest: { bend: -6, turn: 4, lean: 10 },
      head: { tilt: 12 }, // out of the way of the arm that comes up beside it
      L: { shrug: 6, push: -8, fwd: -10, out: 98, twist: 0, elbow: 6, palm: 0, wrist: -30, ...flat },
      footL: { fwd: 28, out: 2, turn: 4, knee: 4 },
      footR: { fwd: -52, out: -34, turn: -12, heel: 64, knee: -12 },
    },
    snap: { R: { ...after, fwd: 140, out: 4, palm: -60, wrist: 20 } },
    then: [
      [
        0.24,
        pose({
          hips: { down: 35, fwd: 12, turn: 14, lean: -6, tilt: 22 },
          chest: { bend: -2, turn: 12, lean: 2 },
          head: { down: -12 },
          R: { shrug: 14, push: 14, fwd: 164, out: 4, twist: 0, elbow: 6, palm: -60, wrist: 24, ...open },
          L: { shrug: 4, push: -10, fwd: -20, out: 80, twist: 0, elbow: 10, palm: 0, wrist: -28, ...flat },
          footL: { fwd: 26, out: 2, turn: 4, knee: 6 },
          footR: { fwd: -54, out: -40, turn: -14, heel: 66, knee: -14 },
        }),
      ],
      [
        0.7,
        pose({
          hips: { down: 33, fwd: 12, turn: 14, lean: -12, tilt: 20 },
          chest: { bend: -2, turn: 12, lean: -10 },
          head: { down: -10, tilt: -10 },
          R: { shrug: 14, push: 14, fwd: 158, out: 12, twist: 0, elbow: 20, palm: -60, wrist: 30, ...fist },
          L: { shrug: 4, push: -10, fwd: -20, out: 76, twist: 0, elbow: 10, palm: 0, wrist: -28, ...flat },
          footL: { fwd: 26, out: 2, turn: 4, knee: 6 },
          footR: { fwd: -54, out: -40, turn: -14, heel: 66, knee: -14 },
        }),
      ],
    ],
    end: 1.25,
  }),
  pinball: make({
    idea: 'a big man wound right round, one long arm straight out behind, the free arm drawn back like the plunger. Afterwards the plunger has gone home',
    hold: pose({
      hips: { down: 27, fwd: -10, turn: -28, lean: 0, tilt: 22 },
      chest: { bend: 22, turn: -10, lean: -4 },
      head: { down: 0 },
      R: { shrug: 0, push: -12, fwd: 0, out: 84, twist: 0, elbow: 2, palm: 70, wrist: 10, ...round },
      L: { shrug: 8, push: 10, fwd: 24, out: 84, twist: 10, elbow: 118, palm: 10, wrist: 0, ...fist },
      footL: { fwd: 32, out: 18, turn: -24, heel: 20, knee: 6 },
      footR: { fwd: -26, out: 22, turn: 74, knee: 24 },
    }),
    let_: {
      hips: { down: 24, fwd: 12, turn: 14, lean: 0, tilt: 8 },
      chest: { bend: 4, turn: 10, lean: 2 },
      L: { shrug: 8, push: -18, fwd: -34, out: 66, twist: 10, elbow: 104, ...fist },
      footL: { fwd: 16, out: 38, turn: 22, knee: 18 },
      footR: { fwd: -14, out: 36, turn: 34, knee: 14, heel: 10 },
    },
    snap: { hips: { down: 20, fwd: 16, turn: 38, tilt: 18 } },
    then: [
      [
        0.2,
        pose({
          hips: { down: 25, fwd: 18, turn: 34, lean: 2, tilt: 20 },
          chest: { bend: 12, turn: 26, lean: 4 },
          head: { down: -4, tilt: 6 },
          R: { shrug: 6, push: 24, fwd: 92, out: 34, twist: 6, elbow: 2, palm: 40, wrist: 4, ...fist },
          L: { shrug: 9, push: -18, fwd: -34, out: 66, twist: 4, elbow: 104, palm: 10, ...fist },
          footL: { fwd: 32, out: 18, turn: 10, knee: 18 },
          footR: { fwd: -28, out: 18, turn: 6, knee: 0, heel: 66 },
        }),
      ],
      [
        0.55,
        pose({
          hips: { down: 23, fwd: 16, turn: 30, lean: 2, tilt: 16 },
          chest: { bend: 8, turn: 24, lean: 3 },
          head: { down: -2, tilt: 8 },
          R: { shrug: 6, push: 24, fwd: 92, out: 34, twist: 6, elbow: 2, palm: 40, wrist: 4, ...fist },
          L: { shrug: 9, push: -18, fwd: -34, out: 66, twist: 4, elbow: 104, palm: 10, ...fist },
          footL: { fwd: 32, out: 18, turn: 10, knee: 18 },
          footR: { fwd: -28, out: 18, turn: 6, knee: 0, heel: 60 },
        }),
      ],
    ],
    end: 1.2,
  }),
  zip: make({
    idea: 'on the blocks: one hand on the floor, back flat, back leg long, the ball straight up behind. Afterwards one long line flying after it',
    rest: 'floor',
    hold: pose({
      hips: { down: 42, fwd: 0, turn: -6, tilt: 86 },
      chest: { bend: 24, turn: -16, lean: 0 },
      head: { down: -34 },
      L: { shrug: 0, push: 10, fwd: 100, out: 6, twist: 0, elbow: 4, palm: 60, wrist: -60, ...flat },
      R: { shrug: 6, push: -20, fwd: -92, out: 8, twist: 0, elbow: 4, palm: -20, wrist: 10, ...round },
      footL: { fwd: 12, out: 9, turn: 2, heel: 34, knee: 4 },
      footR: { fwd: -74, out: 9, turn: 4, heel: 66, knee: 0 },
    }),
    let_: {
      hips: { down: 17, fwd: 16, turn: 6, lean: 0, tilt: 38 },
      chest: { bend: -8, turn: 6, lean: 8 },
      head: { down: -14 },
      L: { shrug: 0, push: -14, fwd: -34, out: 14, twist: 0, elbow: 4, palm: 40, wrist: -10, ...flat },
      footL: { fwd: 14, out: 7, turn: 2, heel: 42, knee: 4 },
      footR: { fwd: -68, out: 8, up: 24, turn: 4, heel: 100, knee: 0 },
    },
    snap: {},
    then: [
      [
        0.19,
        pose({
          hips: { down: 9, fwd: 24, turn: 14, lean: -2, tilt: 50 },
          chest: { bend: 0, turn: 14, lean: -4 },
          head: { down: -22 },
          R: { shrug: 16, push: 16, fwd: 170, out: 6, twist: 0, elbow: 2, palm: 60, wrist: 0, ...flat },
          L: { shrug: 0, push: -16, fwd: -42, out: 14, twist: 0, elbow: 4, palm: 40, wrist: -10, ...flat },
          footL: { fwd: 14, out: 5, turn: 2, heel: 52, knee: 2 },
          footR: { fwd: -66, out: 7, up: 52, turn: 4, heel: 122, knee: 0 },
        }),
      ],
      [
        0.5,
        pose({
          hips: { down: 9, fwd: 24, turn: 14, lean: -2, tilt: 56 },
          chest: { bend: -4, turn: 14, lean: -4 },
          head: { down: -26 },
          R: { shrug: 16, push: 16, fwd: 174, out: 6, twist: 0, elbow: 2, palm: 60, wrist: 0, ...flat },
          L: { shrug: 0, push: -16, fwd: -46, out: 18, twist: 0, elbow: 4, palm: 40, wrist: -10, ...flat },
          footL: { fwd: 14, out: 5, turn: 2, heel: 54, knee: 2 },
          footR: { fwd: -62, out: 7, up: 62, turn: 4, heel: 126, knee: 0 },
        }),
      ],
    ],
    end: 0.95,
  }),
  bubble: make({
    idea: 'one long line from the back toe to an open palm with the ball on it, at arm’s length. Afterwards blown off the palms like a kiss',
    hold: pose({
      hips: { up: 1, fwd: 8, left: 5, turn: -30, lean: -6, tilt: 14 },
      chest: { bend: -10, turn: -12, lean: -4 },
      head: { down: -8, tilt: -8 },
      R: { shrug: 14, push: 18, fwd: 112, out: 14, twist: -6, elbow: 3, palm: -86, wrist: -44, ...open },
      L: { shrug: 2, push: -14, fwd: -40, out: 34, twist: 0, elbow: 8, palm: 40, wrist: -34, ...flat },
      footL: { fwd: 8, out: 0, turn: -20, heel: 34, knee: 0 },
      footR: { fwd: -62, out: -34, up: 26, turn: 34, heel: 100, knee: 0 },
    }),
    let_: {
      hips: { up: 0, fwd: 22, left: 4, turn: -8, lean: 0, tilt: 14 },
      chest: { bend: -8, turn: 0, lean: 4 },
      head: { down: -10 },
      L: { shrug: 4, push: 14, fwd: 84, out: 12, twist: 0, elbow: 14, palm: 90, wrist: -20, ...flat },
      footL: { fwd: 14, out: 2, turn: 6, heel: 44, knee: 0 },
      footR: { fwd: -58, out: 6, up: 22, turn: 12, heel: 98, knee: 0 },
    },
    snap: {},
    then: [
      [
        0.3,
        pose({
          hips: { down: 3, fwd: 2, left: 2, turn: 4, tilt: -4 },
          chest: { bend: -8, turn: 0 },
          head: { down: -4 },
          arms: { shrug: 9, push: 10, fwd: 46, out: 12, twist: 14, elbow: 118, palm: -90, wrist: -36, ...open },
          footL: { fwd: 9, out: 3, turn: 6, heel: 6, knee: 0 },
          footR: { fwd: -22, out: 6, turn: 14, heel: 40, knee: 2 },
        }),
      ],
      [
        0.62,
        pose({
          hips: { down: 1, fwd: 12, left: 3, turn: 4, tilt: 18, lean: -3 },
          chest: { bend: 10, turn: 0, lean: 2 },
          head: { down: -10, tilt: -6 },
          arms: { shrug: 9, push: 18, fwd: 66, out: 10, twist: 12, elbow: 74, palm: -90, wrist: -40, ...flat },
          footL: { fwd: 9, out: 3, turn: 6, heel: 26, knee: 0 },
          footR: { fwd: -46, out: 6, up: 24, turn: 8, heel: 100, knee: 0 },
        }),
      ],
    ],
    end: 1.25,
  }),
  wall: make({
    idea: 'a wall: feet far apart, chest square, one flat hand out to the side says stop, the other arm a right angle. Afterwards both palms hold it up',
    hold: pose({
      hips: { down: 13, fwd: 0, turn: 0, tilt: 0 },
      chest: { bend: -4, turn: -4 },
      head: { down: 2 },
      L: { shrug: 4, push: 4, fwd: 8, out: 90, twist: 0, elbow: 3, palm: -90, wrist: -84, ...flat },
      R: { shrug: 4, push: -10, fwd: 92, out: 92, twist: 0, elbow: 90, palm: 0, wrist: -10, ...round },
      footL: { fwd: 3, out: 45, turn: 24, knee: 4 },
      footR: { fwd: -3, out: 45, turn: 28, knee: 4 },
    }),
    let_: {
      hips: { down: 19, fwd: 8, left: 0, turn: 0, lean: 0, tilt: 6 },
      chest: { bend: 0, turn: 0, lean: 4 },
      L: { shrug: 6, push: 22, fwd: 90, out: 20, twist: 0, elbow: 4, palm: 0, wrist: -84, ...flat },
      footL: { fwd: 4, out: 47, turn: 26, knee: 8 },
      footR: { fwd: -4, out: 47, turn: 28, knee: 8 },
    },
    snap: {},
    then: [
      [
        0.2,
        pose({
          hips: { down: 21, fwd: 4, turn: 0, tilt: 14 },
          chest: { bend: 4 },
          head: { down: 4 },
          arms: { shrug: 6, push: 22, fwd: 92, out: 22, twist: 0, elbow: 6, palm: 0, wrist: -84, ...flat },
          footL: { fwd: 6, out: 45, turn: 26, knee: 10 },
          footR: { fwd: -6, out: 45, turn: 28, knee: 10 },
        }),
      ],
      [
        0.6,
        pose({
          hips: { down: 19, fwd: 0, turn: 0, tilt: 12 },
          chest: { bend: 4 },
          head: { down: 6 },
          arms: { shrug: 8, push: 20, fwd: 94, out: 24, twist: 0, elbow: 14, palm: 0, wrist: -84, ...flat },
          footL: { fwd: 6, out: 45, turn: 26, knee: 10 },
          footR: { fwd: -6, out: 45, turn: 28, knee: 10 },
        }),
      ],
    ],
    end: 1.2,
  }),
  corner: make({
    idea: 'all right angles: stood tall and side on, the ball arm square by the head, the other square out in front like a signpost. Afterwards both arms snap round to point the new way',
    hold: pose({
      hips: { down: 7, fwd: -3, turn: -40, lean: -2, tilt: -3 },
      chest: { bend: -3, turn: -12 },
      head: { down: 1 },
      L: { shrug: 2, push: 8, fwd: 90, out: 8, twist: 0, elbow: 4, palm: 0, wrist: 0, ...flat },
      R: { shrug: 6, push: -8, fwd: 90, out: 90, twist: 0, elbow: 92, palm: 0, wrist: 0, ...round },
      footL: { fwd: 24, out: 10, turn: -4, knee: 6 },
      footR: { fwd: -24, out: 10, turn: 80, knee: 10 },
    }),
    let_: {
      hips: { down: 9, fwd: 14, turn: 10, lean: 2, tilt: 7 },
      chest: { bend: 0, turn: 8, lean: 6 },
      L: { shrug: 2, push: -8, fwd: 0, out: 90, twist: 0, elbow: 90, palm: 0, wrist: 0, ...flat },
      footL: { fwd: 28, out: 10, turn: -4, knee: 14 },
      footR: { fwd: -28, out: 9, turn: 30, knee: 4, heel: 46 },
    },
    snap: { R: { ...after, fwd: 90, out: 6, wrist: 0, palm: 0, ...flat } },
    then: [
      [
        0.22,
        pose({
          hips: { down: 9, fwd: 18, turn: 4, tilt: 4 },
          chest: { bend: 0, turn: 0 },
          head: { down: -3, turn: -20 },
          L: { shrug: 4, push: 0, fwd: 0, out: 92, twist: 0, elbow: 4, palm: 0, wrist: 0, ...flat },
          R: { shrug: 4, push: 10, fwd: 90, out: 4, twist: 0, elbow: 4, palm: 0, wrist: 0, ...flat },
          footL: { fwd: 28, out: 14, turn: 6, knee: 14 },
          footR: { fwd: -14, out: 14, turn: 48, knee: 10 },
        }),
      ],
      [
        0.8,
        pose({
          hips: { down: 4, fwd: 18, turn: -4, tilt: 0 },
          chest: { bend: -4, turn: 0 },
          head: { down: -2, turn: -30, tilt: 4 },
          L: { shrug: 4, push: 0, fwd: 0, out: 92, twist: 0, elbow: 4, palm: 0, wrist: 0, ...flat },
          R: { shrug: 4, push: 10, fwd: 90, out: 4, twist: 0, elbow: 4, palm: 0, wrist: 0, ...flat },
          footL: { fwd: 26, out: 14, turn: 10, knee: 8 },
          footR: { fwd: 0, out: 14, turn: 34, knee: 8 },
        }),
      ],
    ],
    end: 1.2,
  }),
  echo: make({
    idea: 'calling across a valley: up on the front foot, the free hand cupped beside the mouth, the ball held back low and wide. Afterwards one hand to the ear, listening for it to come back',
    hold: pose({
      hips: { down: 3, fwd: -2, turn: -30, lean: -4, tilt: -6 },
      chest: { bend: -10, turn: -14, lean: -4 },
      head: { down: -9, tilt: -4 },
      L: {
        shrug: 8,
        push: 12,
        fwd: 66,
        out: 30,
        twist: 20,
        elbow: 128,
        palm: 0,
        wrist: 4,
        curl: 0.3,
        point: 0.2,
        thumb: 0.2,
      },
      R: { shrug: 2, push: -14, fwd: -16, out: 70, twist: 0, elbow: 26, palm: -40, wrist: -30, ...round },
      footL: { fwd: 20, out: 9, turn: 6, knee: 10 },
      footR: { fwd: -18, out: 10, turn: 46, knee: 6, heel: 24 },
    }),
    let_: {
      hips: { down: 6, fwd: 15, turn: 12, lean: 1, tilt: 8 },
      chest: { bend: -2, turn: 8, lean: 4 },
      head: { down: -3 },
      L: { shrug: 0, push: -10, fwd: -20, out: 40, twist: 10, elbow: 30, palm: 0, wrist: -10, ...open },
      footL: { fwd: 27, out: 9, turn: 4, knee: 12 },
      footR: { fwd: -27, out: 10, turn: 26, knee: 8, heel: 54 },
    },
    snap: {},
    then: [
      [
        0.24,
        pose({
          hips: { down: 9, fwd: 18, turn: 16, tilt: 14 },
          chest: { bend: 10, turn: 10 },
          head: { down: -6 },
          R: { shrug: 2, push: 12, fwd: 46, out: -6, twist: 30, elbow: 26, palm: 30, wrist: 30, ...open },
          L: { shrug: 4, push: -10, fwd: -26, out: 46, twist: 0, elbow: 24, palm: 0, wrist: -20, ...flat },
          footL: { fwd: 28, out: 9, turn: 4, knee: 16 },
          footR: { fwd: -26, out: 11, turn: 20, knee: 8, heel: 62 },
        }),
      ],
      [
        0.66,
        pose({
          hips: { down: 6, fwd: 14, left: 5, turn: 10, lean: 8, tilt: 6 },
          chest: { bend: 6, turn: 16, lean: 10 },
          head: { down: -2, turn: 26, tilt: 14 },
          L: {
            shrug: 8,
            push: -4,
            fwd: 34,
            out: 96,
            twist: 10,
            elbow: 138,
            palm: 0,
            wrist: 4,
            curl: 0.3,
            point: 0.18,
            thumb: 0.1,
          },
          R: { shrug: 2, push: -6, fwd: -6, out: 30, twist: 10, elbow: 30, palm: 0, wrist: -16, ...open },
          footL: { fwd: 26, out: 14, turn: 14, knee: 14 },
          footR: { fwd: -2, out: 14, turn: 26, knee: 10 },
        }),
      ],
    ],
    end: 1.5,
  }),
};
